import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, suspensionsTable } from "@workspace/db";
import { isMod } from "../permissions";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

export const data = new SlashCommandBuilder()
  .setName("suspend")
  .setDescription("Suspend a player (Mod+ only)")
  .addStringOption((opt) => opt.setName("player").setDescription("Player name / gamertag").setRequired(true))
  .addUserOption((opt) => opt.setName("user").setDescription("Player's Discord account").setRequired(true))
  .addStringOption((opt) => opt.setName("reason").setDescription("Reason for the suspension").setRequired(true))
  .addIntegerOption((opt) =>
    opt.setName("duration").setDescription("Duration in hours").setRequired(true).setMinValue(1),
  )
  .addNumberOption((opt) =>
    opt.setName("bail").setDescription("Bail amount in dollars (e.g. 15)").setRequired(false).setMinValue(0),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You need the Founder, Senior Mod, or Mod role.", ephemeral: true });
    return;
  }

  await interaction.deferReply();

  const playerName = interaction.options.getString("player", true);
  const target = interaction.options.getUser("user", true);
  const reason = interaction.options.getString("reason", true);
  const durationHours = interaction.options.getInteger("duration", true);
  const bail = interaction.options.getNumber("bail") ?? null;

  const expiresAt = new Date(Date.now() + durationHours * 60 * 60 * 1000);
  const daysUntilExpiry = Math.ceil(durationHours / 24);

  await db.insert(suspensionsTable).values({
    discordId: target.id,
    displayName: playerName,
    reason,
    suspendedByDiscordId: interaction.user.id,
    isActive: true,
  });

  const embed = scwEmbed()
    .setTitle("⚠️ Player Suspended")
    .setColor(0xed4245)
    .setDescription(`<@${target.id}> has been suspended.`)
    .addFields(
      { name: "Duration", value: `${durationHours} hour(s)` },
      { name: "Expires", value: `in ${daysUntilExpiry} day${daysUntilExpiry !== 1 ? "s" : ""}` },
      { name: "Bail Amount", value: bail !== null ? `$${bail}` : "None" },
      { name: "Reason", value: reason },
      { name: "Issued By", value: `<@${interaction.user.id}>` },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });

  if (interaction.guildId) {
    await postToLogChannel(interaction.client, interaction.guildId, "moderation", embed);
  }
}
