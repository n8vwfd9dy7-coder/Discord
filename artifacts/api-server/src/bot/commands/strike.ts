import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, crewsTable } from "@workspace/db";
import { ilike, sql } from "drizzle-orm";
import { isMod } from "../permissions";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

const MAX_STRIKES = 3;

export const data = new SlashCommandBuilder()
  .setName("strike")
  .setDescription("Issue a strike to a crew (Mod+ only)")
  .addStringOption((opt) => opt.setName("crew").setDescription("Crew name").setRequired(true))
  .addStringOption((opt) => opt.setName("reason").setDescription("Reason for the strike").setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You don't have permission to use this command.", ephemeral: true });
    return;
  }

  await interaction.deferReply();

  const crewName = interaction.options.getString("crew", true);
  const reason = interaction.options.getString("reason", true);

  const [crew] = await db.select().from(crewsTable).where(ilike(crewsTable.name, crewName)).limit(1);

  if (!crew) {
    await interaction.editReply(`No crew found named **${crewName}**.`);
    return;
  }

  const [updated] = await db
    .update(crewsTable)
    .set({ strikes: sql`${crewsTable.strikes} + 1` })
    .where(ilike(crewsTable.name, crewName))
    .returning();

  const newStrikes = updated?.strikes ?? crew.strikes + 1;

  const embed = scwEmbed()
    .setTitle("⚠️ Team Strike")
    .setColor(0xfaa61a)
    .addFields(
      { name: "Team", value: `**${crew.name}**` },
      { name: "Strikes", value: `${newStrikes}/${MAX_STRIKES}` },
      { name: "Reason", value: reason },
      { name: "Issued By", value: `<@${interaction.user.id}>` },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });

  if (interaction.guildId) {
    await postToLogChannel(interaction.client, interaction.guildId, "moderation", embed);
  }
}
