import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { db, crewsTable, transferDemandsTable } from "@workspace/db";
import { ilike } from "drizzle-orm";

export const data = new SlashCommandBuilder()
  .setName("demand")
  .setDescription("Submit a transfer demand to join a crew")
  .addStringOption((opt) =>
    opt.setName("player").setDescription("Your player name / gamertag").setRequired(true),
  )
  .addStringOption((opt) =>
    opt.setName("crew").setDescription("The crew you want to join").setRequired(true),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply({ ephemeral: true });

  const playerName = interaction.options.getString("player", true);
  const crewName = interaction.options.getString("crew", true);

  const [crew] = await db
    .select()
    .from(crewsTable)
    .where(ilike(crewsTable.name, crewName))
    .limit(1);

  if (!crew) {
    await interaction.editReply(`No crew found named **${crewName}**. Use \`/crews\` to see all crews.`);
    return;
  }

  await db.insert(transferDemandsTable).values({
    discordId: interaction.user.id,
    displayName: playerName,
    targetCrewId: crew.id,
  });

  const embed = new EmbedBuilder()
    .setTitle("📋 Transfer Demand Submitted")
    .setColor(0x5865f2)
    .addFields(
      { name: "Player", value: playerName, inline: true },
      { name: "Target Crew", value: crew.name, inline: true },
    )
    .setDescription(`Your transfer demand has been submitted. The crew owner or captain will review it.`)
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}
