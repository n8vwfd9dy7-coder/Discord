import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, crewsTable, crewMembersTable, transactionsConfigTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

export const data = new SlashCommandBuilder()
  .setName("release")
  .setDescription("Release a player from your team (Owner/Captain only)")
  .addStringOption((opt) =>
    opt.setName("player").setDescription("Player's name / gamertag").setRequired(true),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply();

  const guildId = interaction.guildId;

  if (guildId) {
    const [cfg] = await db
      .select()
      .from(transactionsConfigTable)
      .where(eq(transactionsConfigTable.guildId, guildId))
      .limit(1);
    if (cfg?.locked) {
      await interaction.editReply("🔒 Transactions are currently locked. Releases are disabled.");
      return;
    }
  }

  const playerName = interaction.options.getString("player", true);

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
    await interaction.editReply("You must be a crew owner or captain to release players.");
    return;
  }

  const allMembers = await db.select().from(crewMembersTable).where(eq(crewMembersTable.crewId, activeCrew.id));

  const member = allMembers.find((m) => m.displayName.toLowerCase() === playerName.toLowerCase());

  if (!member) {
    await interaction.editReply(`No player named **${playerName}** found on **${activeCrew.name}**.`);
    return;
  }

  if (member.role === "owner") {
    await interaction.editReply("You cannot release the crew owner.");
    return;
  }

  await db.delete(crewMembersTable).where(eq(crewMembersTable.id, member.id));

  const newCount = allMembers.length - 1;

  const embed = scwEmbed()
    .setTitle("Player Released")
    .setColor(0xed4245)
    .setDescription(`**${playerName}** (<@${member.discordId}>) has been released from **${activeCrew.name}**`)
    .addFields(
      { name: "Released By", value: `<@${interaction.user.id}>` },
      { name: "Roster", value: `${newCount}/${activeCrew.maxSize}` },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
  if (guildId) {
    await postToLogChannel(interaction.client, guildId, "transactions", embed);
  }
}
