import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, warningsTable } from "@workspace/db";
import { and, eq, desc } from "drizzle-orm";
import { isMod } from "../permissions";
import { scwEmbed } from "../embed";

export const data = new SlashCommandBuilder()
  .setName("warns")
  .setDescription("View warnings for a member (Mod+ only)")
  .addUserOption((opt) => opt.setName("user").setDescription("Member to check").setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You don't have permission to use this command.", ephemeral: true });
    return;
  }

  await interaction.deferReply({ ephemeral: true });

  const target = interaction.options.getUser("user", true);
  const guildId = interaction.guildId;

  if (!guildId) {
    await interaction.editReply("This command can only be used in a server.");
    return;
  }

  const warnings = await db
    .select()
    .from(warningsTable)
    .where(and(eq(warningsTable.discordId, target.id), eq(warningsTable.guildId, guildId)))
    .orderBy(desc(warningsTable.createdAt));

  if (warnings.length === 0) {
    await interaction.editReply(`<@${target.id}> has no warnings.`);
    return;
  }

  const embed = scwEmbed()
    .setTitle(`Warnings — ${target.username}`)
    .setColor(0xfaa61a)
    .setDescription(`<@${target.id}> has **${warnings.length}** warning${warnings.length !== 1 ? "s" : ""}.`)
    .setTimestamp();

  for (const [i, w] of warnings.slice(0, 10).entries()) {
    embed.addFields({
      name: `#${i + 1} — <t:${Math.floor(w.createdAt.getTime() / 1000)}:d>`,
      value: `**Reason:** ${w.reason}\n**By:** <@${w.warnedBy}>`,
    });
  }

  await interaction.editReply({ embeds: [embed] });
}
