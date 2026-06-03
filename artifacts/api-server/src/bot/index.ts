import {
  Client,
  GatewayIntentBits,
  Collection,
  ChatInputCommandInteraction,
  REST,
  Routes,
  type RESTPostAPIApplicationCommandsJSONBody,
} from "discord.js";
import { logger } from "../lib/logger";

import * as help from "./commands/help";
import * as crews from "./commands/crews";
import * as roster from "./commands/roster";
import * as demand from "./commands/demand";
import * as promote from "./commands/promote";
import * as signPlayer from "./commands/sign-player";
import * as releasePlayer from "./commands/release-player";
import * as matchResults from "./commands/match-results";
import * as league from "./commands/league";
import * as addteam from "./commands/addteam";
import * as disbandCrew from "./commands/disband-crew";
import * as setCrewSize from "./commands/set-crew-size";
import * as addRole from "./commands/add-role";
import * as strike from "./commands/strike";
import * as unstrike from "./commands/unstrike";
import * as suspend from "./commands/suspend";
import * as bail from "./commands/bail";
import * as setup from "./commands/setup";
import * as setChannel from "./commands/set-channel";

type Command = {
  data: { name: string; toJSON: () => RESTPostAPIApplicationCommandsJSONBody };
  execute: (interaction: ChatInputCommandInteraction) => Promise<void>;
};

const ALL_COMMANDS: Command[] = [
  help,
  crews,
  roster,
  demand,
  promote,
  signPlayer,
  releasePlayer,
  matchResults,
  league,
  addteam,
  disbandCrew,
  setCrewSize,
  addRole,
  strike,
  unstrike,
  suspend,
  bail,
  setup,
  setChannel,
];

const commands = new Collection<string, Command>();
for (const cmd of ALL_COMMANDS) {
  commands.set(cmd.data.name, cmd);
}

async function registerCommands(token: string, clientId: string) {
  const rest = new REST().setToken(token);
  const body = ALL_COMMANDS.map((c) => c.data.toJSON());

  try {
    await rest.put(Routes.applicationCommands(clientId), { body });
    logger.info({ count: body.length }, "Slash commands registered globally");
  } catch (err) {
    logger.error({ err }, "Failed to register slash commands");
  }
}

export function startBot() {
  const token = process.env["DISCORD_BOT_TOKEN"];
  const clientId = process.env["DISCORD_CLIENT_ID"];

  if (!token) {
    logger.error("DISCORD_BOT_TOKEN is not set — bot will not start");
    return;
  }
  if (!clientId) {
    logger.error("DISCORD_CLIENT_ID is not set — bot will not start");
    return;
  }

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessages,
    ],
  });

  client.once("ready", async (c) => {
    logger.info({ tag: c.user.tag }, "Discord bot ready");
    await registerCommands(token, clientId);
  });

  client.on("interactionCreate", async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    const command = commands.get(interaction.commandName);
    if (!command) return;

    try {
      await command.execute(interaction);
    } catch (err) {
      logger.error({ err, command: interaction.commandName }, "Command error");
      const msg = { content: "An error occurred while running this command.", ephemeral: true };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(msg).catch(() => null);
      } else {
        await interaction.reply(msg).catch(() => null);
      }
    }
  });

  client.login(token).catch((err) => {
    logger.error({ err }, "Failed to log in to Discord");
  });
}
