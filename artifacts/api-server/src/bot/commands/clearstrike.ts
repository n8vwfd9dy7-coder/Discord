import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, crewsTable } from "@workspace/db";
import { ilike } from "drizzle-orm";
import { isMod } from "../permissions";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

export const data = new SlashCommandBuilder()
  .setName("clearstrike")
  .setDescription("Clear all strikes from a team (Mod+ only)")
  .addStringOption((opt) => opt.setName("crew").setDescription("Crew name").setRequired(true))
  .addStringOption((opt) => opt.setName("reason").setDescription("Reason for clearing strikes").setRequired(false));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You don't have permission to use this command.", ephemeral: true });
    return;
  }

  await interaction.deferReply();

  const crewName = interaction.options.getString("crew", true);
  const reason = interaction.options.getString("reason") ?? "No reason provided";

  const [crew] = await db.select().from(crewsTable).where(ilike(crewsTable.name, crewName)).limit(1);

  if (!crew) {
    await interaction.editReply(`No crew found named **${crewName}**.`);
    return;
  }

  const prevStrikes = crew.strikes;
  await db.update(crewsTable).set({ strikes: 0 }).where(ilike(crewsTable.name, crewName));

  const embed = scwEmbed()
    .setTitle("✅ Strikes Cleared")
    .setColor(0x57f287)
    .setDescription(`All strikes for **${crew.name}** have been cleared.`)
    .addFields(
      { name: "Strikes Cleared", value: `${prevStrikes} → 0` },
      { name: "Reason", value: reason },
      { name: "Cleared By", value: `<@${interaction.user.id}>` },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
  if (interaction.guildId) {
    await postToLogChannel(interaction.client, interaction.guildId, "moderation", embed);
  }
}
