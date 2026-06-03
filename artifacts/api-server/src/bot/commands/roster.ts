import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { db, crewsTable, crewMembersTable } from "@workspace/db";
import { eq, ilike } from "drizzle-orm";
import { scwEmbed } from "../embed";

export const data = new SlashCommandBuilder()
  .setName("roster")
  .setDescription("Show a single crew's roster")
  .addStringOption((opt) =>
    opt.setName("crew").setDescription("Crew name").setRequired(true),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply();
  const crewName = interaction.options.getString("crew", true);

  const [crew] = await db
    .select()
    .from(crewsTable)
    .where(ilike(crewsTable.name, crewName))
    .limit(1);

  if (!crew) {
    await interaction.editReply(`No crew found with the name **${crewName}**.`);
    return;
  }

  const members = await db
    .select()
    .from(crewMembersTable)
    .where(eq(crewMembersTable.crewId, crew.id));

  const roleOrder = { owner: 0, captain: 1, player: 2 };
  members.sort(
    (a, b) =>
      (roleOrder[a.role as keyof typeof roleOrder] ?? 2) -
      (roleOrder[b.role as keyof typeof roleOrder] ?? 2),
  );

  const memberList =
    members.length > 0
      ? members
          .map((m) => {
            if (m.role === "owner") return `<@${m.discordId}> 👑 — Crew Owner`;
            if (m.role === "captain") return `<@${m.discordId}> — Captain`;
            return `<@${m.discordId}>`;
          })
          .join("\n")
      : "_No players yet_";

  const embed = scwEmbed()
    .setTitle(`${crew.name} Roster`)
    .setColor(0xfaa61a)
    .setDescription(memberList)
    .setFooter({ text: `${members.length}/${crew.maxSize} players • 👑 = Team Owner` })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}
