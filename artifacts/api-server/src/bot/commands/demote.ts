import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, crewsTable, crewMembersTable } from "@workspace/db";
import { eq, ilike, and } from "drizzle-orm";
import { isMod } from "../permissions";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

export const data = new SlashCommandBuilder()
  .setName("demote")
  .setDescription("Remove a captain role from a player (Owner or Mod+ only)")
  .addUserOption((opt) => opt.setName("user").setDescription("Player to demote").setRequired(true))
  .addStringOption((opt) => opt.setName("crew").setDescription("Crew name").setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply();

  const target = interaction.options.getUser("user", true);
  const crewName = interaction.options.getString("crew", true);

  const [crew] = await db.select().from(crewsTable).where(ilike(crewsTable.name, crewName)).limit(1);

  if (!crew) {
    await interaction.editReply(`No crew found named **${crewName}**.`);
    return;
  }

  const isOwner = crew.ownerDiscordId === interaction.user.id;
  if (!isOwner && !isMod(interaction)) {
    await interaction.editReply("You must be the crew owner or a mod to demote someone.");
    return;
  }

  const [member] = await db
    .select()
    .from(crewMembersTable)
    .where(and(eq(crewMembersTable.crewId, crew.id), eq(crewMembersTable.discordId, target.id)))
    .limit(1);

  if (!member) {
    await interaction.editReply(`<@${target.id}> is not on **${crew.name}**.`);
    return;
  }

  if (member.role === "owner") {
    await interaction.editReply("You cannot demote the crew owner. Use `/appoint` to transfer ownership first.");
    return;
  }

  if (member.role === "player") {
    await interaction.editReply(`<@${target.id}> is already a regular player.`);
    return;
  }

  await db
    .update(crewMembersTable)
    .set({ role: "player" })
    .where(and(eq(crewMembersTable.crewId, crew.id), eq(crewMembersTable.discordId, target.id)));

  if (crew.captainDiscordId === target.id) {
    await db.update(crewsTable).set({ captainDiscordId: null }).where(eq(crewsTable.id, crew.id));
  }

  const embed = scwEmbed()
    .setTitle("Player Demoted")
    .setColor(0xed4245)
    .setDescription(`<@${target.id}> has been demoted to player in **${crew.name}**`)
    .addFields({ name: "Demoted By", value: `<@${interaction.user.id}>` })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
  if (interaction.guildId) {
    await postToLogChannel(interaction.client, interaction.guildId, "transactions", embed);
  }
}
