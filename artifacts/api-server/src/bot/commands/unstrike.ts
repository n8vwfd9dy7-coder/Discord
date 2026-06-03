import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, crewsTable } from "@workspace/db";
import { ilike, sql } from "drizzle-orm";
import { isMod } from "../permissions";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

const MAX_STRIKES = 3;

export const data = new SlashCommandBuilder()
  .setName("unstrike")
  .setDescription("Remove the last strike from a crew (Mod+ only)")
  .addStringOption((opt) => opt.setName("crew").setDescription("Crew name").setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You need the Founder, Senior Mod, or Mod role.", ephemeral: true });
    return;
  }

  await interaction.deferReply();
  const crewName = interaction.options.getString("crew", true);

  const [crew] = await db.select().from(crewsTable).where(ilike(crewsTable.name, crewName)).limit(1);

  if (!crew) {
    await interaction.editReply(`No crew found named **${crewName}**.`);
    return;
  }

  if (crew.strikes === 0) {
    await interaction.editReply(`**${crew.name}** has no strikes to remove.`);
    return;
  }

  const [updated] = await db
    .update(crewsTable)
    .set({ strikes: sql`${crewsTable.strikes} - 1` })
    .where(ilike(crewsTable.name, crewName))
    .returning();

  const newStrikes = updated?.strikes ?? crew.strikes - 1;

  const embed = scwEmbed()
    .setTitle("✅ Strike Removed")
    .setColor(0x57f287)
    .addFields(
      { name: "Team", value: `**${crew.name}**` },
      { name: "Strikes", value: `${newStrikes}/${MAX_STRIKES}` },
      { name: "Removed By", value: `<@${interaction.user.id}>` },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });

  if (interaction.guildId) {
    await postToLogChannel(interaction.client, interaction.guildId, "moderation", embed);
  }
}
