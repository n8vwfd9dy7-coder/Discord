import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, warningsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { isMod } from "../permissions";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

export const data = new SlashCommandBuilder()
  .setName("clearwarn")
  .setDescription("Remove all warnings from a member (Mod+ only)")
  .addUserOption((opt) => opt.setName("user").setDescription("Member to clear warnings for").setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You don't have permission to use this command.", ephemeral: true });
    return;
  }

  await interaction.deferReply();

  const target = interaction.options.getUser("user", true);
  const guildId = interaction.guildId;

  if (!guildId) {
    await interaction.editReply("This command can only be used in a server.");
    return;
  }

  const deleted = await db
    .delete(warningsTable)
    .where(and(eq(warningsTable.discordId, target.id), eq(warningsTable.guildId, guildId)))
    .returning();

  const embed = scwEmbed()
    .setTitle("✅ Warnings Cleared")
    .setColor(0x57f287)
    .setDescription(`All warnings for <@${target.id}> have been cleared.`)
    .addFields(
      { name: "Warnings Removed", value: `${deleted.length}` },
      { name: "Cleared By", value: `<@${interaction.user.id}>` },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
  if (interaction.guildId) {
    await postToLogChannel(interaction.client, interaction.guildId, "moderation", embed);
  }
}
