import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, crewsTable } from "@workspace/db";
import { eq, ilike } from "drizzle-orm";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

export const data = new SlashCommandBuilder()
  .setName("crew")
  .setDescription("Crew management commands")
  .addSubcommand((sub) =>
    sub
      .setName("rename")
      .setDescription("Rename your crew (Owner/Captain only)")
      .addStringOption((opt) => opt.setName("current").setDescription("Current crew name").setRequired(true))
      .addStringOption((opt) => opt.setName("new_name").setDescription("New crew name").setRequired(true)),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  const sub = interaction.options.getSubcommand();

  if (sub === "rename") {
    await interaction.deferReply();

    const currentName = interaction.options.getString("current", true);
    const newName = interaction.options.getString("new_name", true).trim();

    const [crew] = await db.select().from(crewsTable).where(ilike(crewsTable.name, currentName)).limit(1);

    if (!crew) {
      await interaction.editReply(`No crew found named **${currentName}**.`);
      return;
    }

    const isOwner = crew.ownerDiscordId === interaction.user.id;
    const isCaptain = crew.captainDiscordId === interaction.user.id;

    if (!isOwner && !isCaptain) {
      await interaction.editReply("You must be the crew owner or captain to rename your crew.");
      return;
    }

    await db.update(crewsTable).set({ name: newName }).where(eq(crewsTable.id, crew.id));

    const embed = scwEmbed()
      .setTitle("Crew Renamed")
      .setColor(0x5865f2)
      .addFields(
        { name: "Old Name", value: crew.name },
        { name: "New Name", value: newName },
        { name: "Renamed By", value: `<@${interaction.user.id}>` },
      )
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
    if (interaction.guildId) {
      await postToLogChannel(interaction.client, interaction.guildId, "transactions", embed);
    }
  }
}
