import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, suspensionsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { isMod } from "../permissions";

export const data = new SlashCommandBuilder()
  .setName("bail")
  .setDescription("Lift a player's suspension (Mod+ only)")
  .addStringOption((opt) => opt.setName("player").setDescription("Player name / gamertag").setRequired(true))
  .addUserOption((opt) => opt.setName("user").setDescription("Player's Discord account").setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You need the Founder, Senior Mod, or Mod role.", ephemeral: true });
    return;
  }

  await interaction.deferReply({ ephemeral: true });

  const playerName = interaction.options.getString("player", true);
  const target = interaction.options.getUser("user", true);

  const [suspension] = await db
    .select()
    .from(suspensionsTable)
    .where(and(eq(suspensionsTable.discordId, target.id), eq(suspensionsTable.isActive, true)))
    .limit(1);

  if (!suspension) {
    await interaction.editReply(`No active suspension found for **${playerName}** (<@${target.id}>).`);
    return;
  }

  await db
    .update(suspensionsTable)
    .set({ isActive: false, liftedAt: new Date() })
    .where(eq(suspensionsTable.id, suspension.id));

  await interaction.editReply(
    `✅ Suspension lifted for **${playerName}** (<@${target.id}>).`,
  );
}
