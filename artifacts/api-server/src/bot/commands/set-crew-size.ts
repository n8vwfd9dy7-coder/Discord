import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, crewsTable } from "@workspace/db";
import { ilike } from "drizzle-orm";
import { isMod } from "../permissions";

export const data = new SlashCommandBuilder()
  .setName("set-crew-size")
  .setDescription("Set the max roster size for a crew (Mod+ only)")
  .addStringOption((opt) => opt.setName("crew").setDescription("Crew name").setRequired(true))
  .addIntegerOption((opt) => opt.setName("size").setDescription("Max roster size (1–10)").setRequired(true).setMinValue(1).setMaxValue(10));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You need the Founder, Senior Mod, or Mod role.", ephemeral: true });
    return;
  }

  await interaction.deferReply({ ephemeral: true });
  const crewName = interaction.options.getString("crew", true);
  const size = interaction.options.getInteger("size", true);

  const [crew] = await db.select().from(crewsTable).where(ilike(crewsTable.name, crewName)).limit(1);

  if (!crew) {
    await interaction.editReply(`No crew found named **${crewName}**.`);
    return;
  }

  await db.update(crewsTable).set({ maxSize: size }).where(ilike(crewsTable.name, crewName));

  await interaction.editReply(`✅ **${crew.name}** max roster size set to **${size}**.`);
}
