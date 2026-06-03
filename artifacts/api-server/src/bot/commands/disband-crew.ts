import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, crewsTable } from "@workspace/db";
import { ilike } from "drizzle-orm";
import { isMod } from "../permissions";

export const data = new SlashCommandBuilder()
  .setName("disband-crew")
  .setDescription("Permanently delete a crew (Mod+ only)")
  .addStringOption((opt) => opt.setName("name").setDescription("Crew name").setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You need the Founder, Senior Mod, or Mod role.", ephemeral: true });
    return;
  }

  await interaction.deferReply({ ephemeral: true });
  const name = interaction.options.getString("name", true);

  const [crew] = await db.select().from(crewsTable).where(ilike(crewsTable.name, name)).limit(1);

  if (!crew) {
    await interaction.editReply(`No crew found named **${name}**.`);
    return;
  }

  await db.delete(crewsTable).where(ilike(crewsTable.name, name));

  await interaction.editReply(`✅ Crew **${crew.name}** has been permanently disbanded.`);
}
