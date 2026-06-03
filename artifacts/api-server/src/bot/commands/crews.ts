import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { db, crewsTable, crewMembersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export const data = new SlashCommandBuilder()
  .setName("crews")
  .setDescription("Show all crews and their rosters");

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply();

  const crews = await db.select().from(crewsTable).orderBy(crewsTable.name);

  if (crews.length === 0) {
    await interaction.editReply("No crews have been created yet.");
    return;
  }

  const embed = new EmbedBuilder()
    .setTitle("🏆 SCW Preseason — All Crews")
    .setColor(0x5865f2)
    .setTimestamp();

  for (const crew of crews) {
    const members = await db
      .select()
      .from(crewMembersTable)
      .where(eq(crewMembersTable.crewId, crew.id));

    const memberList =
      members.length > 0
        ? members.map((m) => `• ${m.displayName}${m.role === "captain" ? " (C)" : m.role === "owner" ? " (O)" : ""}`).join("\n")
        : "_Empty_";

    const strikes = crew.strikes > 0 ? ` ⚠️ ${crew.strikes} strike${crew.strikes > 1 ? "s" : ""}` : "";
    embed.addFields({
      name: `${crew.name}${strikes} — ${members.length}/${crew.maxSize}`,
      value: memberList,
      inline: true,
    });
  }

  await interaction.editReply({ embeds: [embed] });
}
