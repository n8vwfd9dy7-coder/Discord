import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, crewsTable, crewMembersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { scwEmbed } from "../embed";

export const data = new SlashCommandBuilder()
  .setName("crews")
  .setDescription("Show all crews and their owners");

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply();

  const crews = await db.select().from(crewsTable).orderBy(crewsTable.name);

  if (crews.length === 0) {
    await interaction.editReply("No crews have been created yet.");
    return;
  }

  const lines: string[] = [];
  for (const crew of crews) {
    const strikes = crew.strikes > 0 ? ` ⚠️` : "";
    lines.push(`**${crew.name}**${strikes} — <@${crew.ownerDiscordId}>`);
  }

  const embed = scwEmbed()
    .setTitle(`SCW Crew List (${crews.length})`)
    .setColor(0x5865f2)
    .setDescription(lines.join("\n"))
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}
