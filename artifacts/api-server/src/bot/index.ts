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
import * as roster from "./commands/roster";
import * as demand from "./commands/demand";
import * as appoint from "./commands/appoint";
import * as crew from "./commands/crew";
import * as promote from "./commands/promote";
import * as demote from "./commands/demote";
import * as release from "./commands/release";
import * as score from "./commands/score";
import * as addteam from "./commands/addteam";
import * as disband from "./commands/disband";
import * as strike from "./commands/strike";
import * as clearstrike from "./commands/clearstrike";
import * as suspend from "./commands/suspend";
import * as bail from "./commands/bail";
import * as warn from "./commands/warn";
import * as warns from "./commands/warns";
import * as clearwarn from "./commands/clearwarn";
import * as modstrike from "./commands/modstrike";
import * as mute from "./commands/mute";
import * as kick from "./commands/kick";
import * as ban from "./commands/ban";
import * as roleall from "./commands/roleall";
import * as transactions from "./commands/transactions";
import * as sign from "./commands/sign";
import * as setup from "./commands/setup";

type Command = {
  data: { name: string; toJSON: () => RESTPostAPIApplicationCommandsJSONBody };
  execute: (interaction: ChatInputCommandInteraction) => Promise<void>;
};

const ALL_COMMANDS: Command[] = [
  help,
  roster,
  demand,
  appoint,
  crew,
  promote,
  demote,
  release,
  score,
  addteam,
  disband,
  strike,
  clearstrike,
  suspend,
  bail,
  warn,
  warns,
  clearwarn,
  modstrike,
  mute,
  kick,
  ban,
  roleall,
  transactions,
  sign,
  setup,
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
