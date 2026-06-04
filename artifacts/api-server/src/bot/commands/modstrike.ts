import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, modStrikesTable } from "@workspace/db";
import { and, eq, count } from "drizzle-orm";
import { isMod } from "../permissions";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

const MAX_MOD_STRIKES = 3;

export const data = new SlashCommandBuilder()
  .setName("modstrike")
  .setDescription("Give a mod a strike — 3 strikes triggers an auto-alert (Mod+ only)")
  .addUserOption((opt) => opt.setName("user").setDescription("Mod to strike").setRequired(true))
  .addStringOption((opt) => opt.setName("reason").setDescription("Reason for the strike").setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You don't have permission to use this command.", ephemeral: true });
    return;
  }

  await interaction.deferReply();

  const target = interaction.options.getUser("user", true);
  const reason = interaction.options.getString("reason", true);
  const guildId = interaction.guildId;

  if (!guildId) {
    await interaction.editReply("This command can only be used in a server.");
    return;
  }

  await db.insert(modStrikesTable).values({ guildId, discordId: target.id, reason, struckBy: interaction.user.id });

  const [result] = await db
    .select({ total: count() })
    .from(modStrikesTable)
    .where(and(eq(modStrikesTable.discordId, target.id), eq(modStrikesTable.guildId, guildId)));

  const totalStrikes = Number(result?.total ?? 1);
  const atLimit = totalStrikes >= MAX_MOD_STRIKES;

  const description = atLimit
    ? `<@${target.id}> has reached **${MAX_MOD_STRIKES} strikes** and requires immediate review.`
    : `<@${target.id}> has been issued a mod strike.`;

  const embed = scwEmbed()
    .setTitle(atLimit ? "🚨 Mod Strike — Action Required" : "⚠️ Mod Strike")
    .setColor(atLimit ? 0xed4245 : 0xfaa61a)
    .setDescription(description)
    .addFields(
      { name: "Strikes", value: `${totalStrikes}/${MAX_MOD_STRIKES}` },
      { name: "Reason", value: reason },
      { name: "Issued By", value: `<@${interaction.user.id}>` },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
  if (interaction.guildId) {
    await postToLogChannel(interaction.client, interaction.guildId, "moderation", embed);
  }
}
