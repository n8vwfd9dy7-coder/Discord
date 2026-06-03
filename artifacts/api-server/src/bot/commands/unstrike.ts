import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, crewsTable } from "@workspace/db";
import { ilike, sql } from "drizzle-orm";
import { isMod } from "../permissions";

export const data = new SlashCommandBuilder()
  .setName("unstrike")
  .setDescription("Remove the last strike from a crew (Mod+ only)")
  .addStringOption((opt) => opt.setName("crew").setDescription("Crew name").setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You need the Founder, Senior Mod, or Mod role.", ephemeral: true });
    return;
  }

  await interaction.deferReply({ ephemeral: true });
  const crewName = interaction.options.getString("crew", true);

  const [crew] = await db.select().from(crewsTable).where(ilike(crewsTable.name, crewName)).limit(1);

  if (!crew) {
    await interaction.editReply(`No crew found named **${crewName}**.`);
    return;
  }

  if (crew.strikes === 0) {
    await interaction.editReply(`**${crew.name}** has no strikes to remove.`);
    return;
  }

  const [updated] = await db
    .update(crewsTable)
    .set({ strikes: sql`${crewsTable.strikes} - 1` })
    .where(ilike(crewsTable.name, crewName))
    .returning();

  await interaction.editReply(
    `✅ Removed a strike from **${crew.name}**. Strikes remaining: **${updated?.strikes ?? crew.strikes - 1}**`,
  );
}
