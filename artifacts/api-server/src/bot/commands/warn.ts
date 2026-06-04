import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, warningsTable } from "@workspace/db";
import { isMod } from "../permissions";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

export const data = new SlashCommandBuilder()
  .setName("warn")
  .setDescription("Warn a member — they will receive a DM (Mod+ only)")
  .addUserOption((opt) => opt.setName("user").setDescription("Member to warn").setRequired(true))
  .addStringOption((opt) => opt.setName("reason").setDescription("Reason for warning").setRequired(true));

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

  await db.insert(warningsTable).values({ guildId, discordId: target.id, reason, warnedBy: interaction.user.id });

  try {
    await target.send(
      `⚠️ You have received a warning in **${interaction.guild?.name ?? "the server"}**.\n**Reason:** ${reason}`,
    );
  } catch {
    // DMs disabled — silently continue
  }

  const embed = scwEmbed()
    .setTitle("⚠️ Member Warned")
    .setColor(0xfaa61a)
    .setDescription(`<@${target.id}> has received a warning.`)
    .addFields(
      { name: "Reason", value: reason },
      { name: "Warned By", value: `<@${interaction.user.id}>` },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
  if (interaction.guildId) {
    await postToLogChannel(interaction.client, interaction.guildId, "moderation", embed);
  }
}
