import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, crewsTable, crewMembersTable } from "@workspace/db";
import { eq, ilike, and } from "drizzle-orm";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

export const data = new SlashCommandBuilder()
  .setName("promote")
  .setDescription("Promote a user to captain of your crew (Crew Owner only)")
  .addUserOption((opt) =>
    opt.setName("user").setDescription("User to promote").setRequired(true),
  )
  .addStringOption((opt) =>
    opt.setName("crew").setDescription("Crew name").setRequired(true),
  );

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
    await interaction.editReply("You must be the crew owner to promote someone.");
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

  await db
    .update(crewMembersTable)
    .set({ role: "captain" })
    .where(and(eq(crewMembersTable.crewId, crew.id), eq(crewMembersTable.discordId, target.id)));

  await db.update(crewsTable).set({ captainDiscordId: target.id }).where(eq(crewsTable.id, crew.id));

  const embed = scwEmbed()
    .setTitle("Player Promoted")
    .setColor(0x5865f2)
    .setDescription(`<@${target.id}> has been given **Captain** in **${crew.name}**`)
    .addFields({ name: "Promoted By", value: `<@${interaction.user.id}>` })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });

  if (interaction.guildId) {
    await postToLogChannel(interaction.client, interaction.guildId, "transactions", embed);
  }
}
