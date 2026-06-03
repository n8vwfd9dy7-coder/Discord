import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { db, crewsTable, matchesTable } from "@workspace/db";
import { eq, or, ilike } from "drizzle-orm";
import { isMod } from "../permissions";

export const data = new SlashCommandBuilder()
  .setName("league")
  .setDescription("Show league standings (Mod+ only)");

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You need the Founder, Senior Mod, or Mod role.", ephemeral: true });
    return;
  }

  await interaction.deferReply();

  const crews = await db.select().from(crewsTable);
  const matches = await db.select().from(matchesTable);

  type StandingEntry = { wins: number; losses: number; draws: number; points: number };
  const standings: Record<string, StandingEntry> = {};

  for (const crew of crews) {
    standings[crew.name] = { wins: 0, losses: 0, draws: 0, points: 0 };
  }

  for (const match of matches) {
    const t1 = match.team1Name;
    const t2 = match.team2Name;
    if (!standings[t1]) standings[t1] = { wins: 0, losses: 0, draws: 0, points: 0 };
    if (!standings[t2]) standings[t2] = { wins: 0, losses: 0, draws: 0, points: 0 };

    if (match.team1Score > match.team2Score) {
      standings[t1]!.wins++;
      standings[t1]!.points += 3;
      standings[t2]!.losses++;
    } else if (match.team2Score > match.team1Score) {
      standings[t2]!.wins++;
      standings[t2]!.points += 3;
      standings[t1]!.losses++;
    } else {
      standings[t1]!.draws++;
      standings[t1]!.points += 1;
      standings[t2]!.draws++;
      standings[t2]!.points += 1;
    }
  }

  const sorted = Object.entries(standings).sort((a, b) => b[1].points - a[1].points);

  if (sorted.length === 0) {
    await interaction.editReply("No crews or match results yet.");
    return;
  }

  const medals = ["🥇", "🥈", "🥉"];
  const rows = sorted.map(([name, s], i) => {
    const medal = medals[i] ?? `${i + 1}.`;
    const crewData = crews.find((c) => c.name === name);
    const strikes = crewData && crewData.strikes > 0 ? ` ⚠️${crewData.strikes}` : "";
    return `${medal} **${name}**${strikes} — ${s.wins}W ${s.draws}D ${s.losses}L | **${s.points} pts**`;
  });

  const embed = new EmbedBuilder()
    .setTitle("🏆 SCW Preseason — League Standings")
    .setColor(0xfaa61a)
    .setDescription(rows.join("\n"))
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}
