import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, crewsTable, crewMembersTable } from "@workspace/db";
import { eq, ilike } from "drizzle-orm";
import { isMod } from "../permissions";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

export const data = new SlashCommandBuilder()
  .setName("disband-crew")
  .setDescription("Permanently delete a crew (Mod+ only)")
  .addStringOption((opt) => opt.setName("name").setDescription("Crew name").setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You need the Founder, Senior Mod, or Mod role.", ephemeral: true });
    return;
  }

  await interaction.deferReply();

  const name = interaction.options.getString("name", true);

  const [crew] = await db.select().from(crewsTable).where(ilike(crewsTable.name, name)).limit(1);

  if (!crew) {
    await interaction.editReply(`No crew found named **${name}**.`);
    return;
  }

  const members = await db.select().from(crewMembersTable).where(eq(crewMembersTable.crewId, crew.id));
  const playerCount = members.length;

  await db.delete(crewsTable).where(eq(crewsTable.id, crew.id));

  const embed = scwEmbed()
    .setTitle("Team Disbanded")
    .setColor(0xed4245)
    .setDescription(`**${crew.name}** has been disbanded.`)
    .addFields(
      { name: "Disbanded By", value: `<@${interaction.user.id}>` },
      { name: "Players Released", value: `${playerCount}` },
      { name: "Role", value: "Deleted" },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });

  if (interaction.guildId) {
    await postToLogChannel(interaction.client, interaction.guildId, "transactions", embed);
  }
}
