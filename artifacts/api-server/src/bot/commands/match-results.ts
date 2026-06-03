import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { db, crewsTable, matchesTable } from "@workspace/db";
import { eq, and, ilike } from "drizzle-orm";
import { crewMembersTable } from "@workspace/db";

export const data = new SlashCommandBuilder()
  .setName("match-results")
  .setDescription("Post a match result (Crew Owner / Captain only)")
  .addStringOption((opt) =>
    opt.setName("team1").setDescription("First team name").setRequired(true),
  )
  .addIntegerOption((opt) =>
    opt.setName("score1").setDescription("First team's score").setRequired(true).setMinValue(0),
  )
  .addStringOption((opt) =>
    opt.setName("team2").setDescription("Second team name").setRequired(true),
  )
  .addIntegerOption((opt) =>
    opt.setName("score2").setDescription("Second team's score").setRequired(true).setMinValue(0),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply();

  const team1 = interaction.options.getString("team1", true);
  const score1 = interaction.options.getInteger("score1", true);
  const team2 = interaction.options.getString("team2", true);
  const score2 = interaction.options.getInteger("score2", true);

  const ownedCrew = await db
    .select()
    .from(crewsTable)
    .where(eq(crewsTable.ownerDiscordId, interaction.user.id))
    .limit(1);

  const captainCrewResult = await db
    .select({ crew: crewsTable })
    .from(crewMembersTable)
    .innerJoin(crewsTable, eq(crewMembersTable.crewId, crewsTable.id))
    .where(
      and(
        eq(crewMembersTable.discordId, interaction.user.id),
        eq(crewMembersTable.role, "captain"),
      ),
    )
    .limit(1);

  const activeCrew = ownedCrew[0] ?? captainCrewResult[0]?.crew;

  if (!activeCrew) {
    await interaction.editReply("You must be a crew owner or captain to post match results.");
    return;
  }

  const crewNames = [team1.toLowerCase(), team2.toLowerCase()];
  const activeName = activeCrew.name.toLowerCase();
  if (!crewNames.includes(activeName)) {
    await interaction.editReply(`You can only post results for your own crew (**${activeCrew.name}**).`);
    return;
  }

  await db.insert(matchesTable).values({
    team1Name: team1,
    team1Score: score1,
    team2Name: team2,
    team2Score: score2,
    submittedByDiscordId: interaction.user.id,
  });

  const winner = score1 > score2 ? team1 : score2 > score1 ? team2 : null;
  const result = winner ? `🏆 **${winner}** wins!` : "🤝 It's a draw!";

  const embed = new EmbedBuilder()
    .setTitle("⚽ Match Result")
    .setColor(score1 === score2 ? 0xfaa61a : 0x57f287)
    .setDescription(result)
    .addFields(
      { name: team1, value: `**${score1}**`, inline: true },
      { name: "vs", value: "—", inline: true },
      { name: team2, value: `**${score2}**`, inline: true },
    )
    .setFooter({ text: `Submitted by ${interaction.user.tag}` })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}
