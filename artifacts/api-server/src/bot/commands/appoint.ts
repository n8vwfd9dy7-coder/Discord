import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, crewsTable, crewMembersTable } from "@workspace/db";
import { eq, ilike, and } from "drizzle-orm";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

export const data = new SlashCommandBuilder()
  .setName("appoint")
  .setDescription("Appoint a new owner to your team (Owner only)")
  .addUserOption((opt) => opt.setName("user").setDescription("New owner to appoint").setRequired(true))
  .addStringOption((opt) => opt.setName("crew").setDescription("Your crew name").setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply();

  const target = interaction.options.getUser("user", true);
  const crewName = interaction.options.getString("crew", true);

  const [crew] = await db.select().from(crewsTable).where(ilike(crewsTable.name, crewName)).limit(1);

  if (!crew) {
    await interaction.editReply(`No crew found named **${crewName}**.`);
    return;
  }

  if (crew.ownerDiscordId !== interaction.user.id) {
    await interaction.editReply("You must be the crew owner to appoint a new owner.");
    return;
  }

  if (target.id === interaction.user.id) {
    await interaction.editReply("You are already the owner.");
    return;
  }

  await db.update(crewsTable).set({ ownerDiscordId: target.id }).where(eq(crewsTable.id, crew.id));
  await db.update(crewMembersTable).set({ role: "player" }).where(and(eq(crewMembersTable.crewId, crew.id), eq(crewMembersTable.discordId, interaction.user.id)));
  await db.update(crewMembersTable).set({ role: "owner" }).where(and(eq(crewMembersTable.crewId, crew.id), eq(crewMembersTable.discordId, target.id)));

  const embed = scwEmbed()
    .setTitle("New Owner Appointed")
    .setColor(0x5865f2)
    .setDescription(`<@${target.id}> is now the owner of **${crew.name}**`)
    .addFields({ name: "Appointed By", value: `<@${interaction.user.id}>` })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
  if (interaction.guildId) {
    await postToLogChannel(interaction.client, interaction.guildId, "transactions", embed);
  }
}
