import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, crewsTable, crewMembersTable, matchesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

export const data = new SlashCommandBuilder()
  .setName("score")
  .setDescription("Report a match result (Owner/Captain only)")
  .addStringOption((opt) => opt.setName("opponent").setDescription("Opposing team name").setRequired(true))
  .addIntegerOption((opt) => opt.setName("your_score").setDescription("Your team's score").setRequired(true).setMinValue(0))
  .addIntegerOption((opt) => opt.setName("their_score").setDescription("Opponent's score").setRequired(true).setMinValue(0))
  .addStringOption((opt) => opt.setName("notes").setDescription("Optional match notes").setRequired(false));

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply();

  const opponent = interaction.options.getString("opponent", true);
  const yourScore = interaction.options.getInteger("your_score", true);
  const theirScore = interaction.options.getInteger("their_score", true);
  const notes = interaction.options.getString("notes");

  const [ownedCrew] = await db
    .select()
    .from(crewsTable)
    .where(eq(crewsTable.ownerDiscordId, interaction.user.id))
    .limit(1);

  const captainCrewResult = await db
    .select({ crew: crewsTable })
    .from(crewMembersTable)
    .innerJoin(crewsTable, eq(crewMembersTable.crewId, crewsTable.id))
    .where(and(eq(crewMembersTable.discordId, interaction.user.id), eq(crewMembersTable.role, "captain")))
    .limit(1);

  const activeCrew = ownedCrew ?? captainCrewResult[0]?.crew;

  if (!activeCrew) {
    await interaction.editReply("You must be a crew owner or captain to report scores.");
    return;
  }

  await db.insert(matchesTable).values({
    team1Name: activeCrew.name,
    team1Score: yourScore,
    team2Name: opponent,
    team2Score: theirScore,
    submittedByDiscordId: interaction.user.id,
  });

  const result = yourScore > theirScore ? "Win 🏆" : yourScore < theirScore ? "Loss ❌" : "Draw 🤝";
  const color = yourScore > theirScore ? 0x57f287 : yourScore < theirScore ? 0xed4245 : 0xfaa61a;

  const embed = scwEmbed()
    .setTitle("📊 Match Result Reported")
    .setColor(color)
    .addFields(
      { name: "Your Team", value: activeCrew.name, inline: true },
      { name: "vs", value: opponent, inline: true },
      { name: "Score", value: `**${yourScore} – ${theirScore}**`, inline: true },
      { name: "Result", value: result },
      { name: "Reported By", value: `<@${interaction.user.id}>` },
    )
    .setTimestamp();

  if (notes) embed.addFields({ name: "Notes", value: notes });

  await interaction.editReply({ embeds: [embed] });
  if (interaction.guildId) {
    await postToLogChannel(interaction.client, interaction.guildId, "scores", embed);
  }
}
