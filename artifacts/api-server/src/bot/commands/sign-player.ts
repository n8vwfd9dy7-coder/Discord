import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, crewsTable, crewMembersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

export const data = new SlashCommandBuilder()
  .setName("sign-player")
  .setDescription("Sign a player to your crew (Crew Owner / Captain only)")
  .addStringOption((opt) =>
    opt.setName("player").setDescription("Player's name / gamertag").setRequired(true),
  )
  .addUserOption((opt) =>
    opt.setName("user").setDescription("Player's Discord account").setRequired(true),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply({ ephemeral: true });

  const playerName = interaction.options.getString("player", true);
  const target = interaction.options.getUser("user", true);

  const [crew] = await db
    .select()
    .from(crewsTable)
    .where(
      eq(crewsTable.ownerDiscordId, interaction.user.id),
    )
    .limit(1);

  const captainCrew = await db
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

  const activeCrew = crew ?? captainCrew[0]?.crew;

  if (!activeCrew) {
    await interaction.editReply("You must be a crew owner or captain to sign players.");
    return;
  }

  const members = await db
    .select()
    .from(crewMembersTable)
    .where(eq(crewMembersTable.crewId, activeCrew.id));

  if (members.length >= activeCrew.maxSize) {
    await interaction.editReply(`**${activeCrew.name}** is full (${members.length}/${activeCrew.maxSize}).`);
    return;
  }

  const alreadyOnTeam = members.find((m) => m.discordId === target.id);
  if (alreadyOnTeam) {
    await interaction.editReply(`<@${target.id}> is already on **${activeCrew.name}**.`);
    return;
  }

  await db.insert(crewMembersTable).values({
    crewId: activeCrew.id,
    discordId: target.id,
    displayName: playerName,
    role: "player",
  });

  await interaction.editReply(
    `✅ **${playerName}** (<@${target.id}>) has been signed to **${activeCrew.name}**. Roster: ${members.length + 1}/${activeCrew.maxSize}`,
  );
}
