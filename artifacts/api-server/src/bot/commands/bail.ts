import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, suspensionsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { isMod } from "../permissions";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

export const data = new SlashCommandBuilder()
  .setName("bail")
  .setDescription("Remove a player's suspension early (Mod+ only)")
  .addStringOption((opt) => opt.setName("player").setDescription("Player name / gamertag").setRequired(true))
  .addUserOption((opt) => opt.setName("user").setDescription("Player's Discord account").setRequired(true))
  .addNumberOption((opt) =>
    opt.setName("bail").setDescription("Bail amount paid in dollars (e.g. 15)").setRequired(false).setMinValue(0),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You don't have permission to use this command.", ephemeral: true });
    return;
  }

  await interaction.deferReply();

  const playerName = interaction.options.getString("player", true);
  const target = interaction.options.getUser("user", true);
  const bail = interaction.options.getNumber("bail") ?? null;

  const [suspension] = await db
    .select()
    .from(suspensionsTable)
    .where(and(eq(suspensionsTable.discordId, target.id), eq(suspensionsTable.isActive, true)))
    .limit(1);

  if (!suspension) {
    await interaction.editReply(`No active suspension found for **${playerName}** (<@${target.id}>).`);
    return;
  }

  await db
    .update(suspensionsTable)
    .set({ isActive: false, liftedAt: new Date() })
    .where(eq(suspensionsTable.id, suspension.id));

  const embed = scwEmbed()
    .setTitle("✅ Suspension Removed (Bail Paid)")
    .setColor(0x57f287)
    .setDescription(`**${playerName}** (<@${target.id}>)'s suspension has been removed early via bail.`)
    .addFields(
      { name: "Bail Paid", value: bail !== null ? `$${bail}` : "N/A" },
      { name: "Removed By", value: `<@${interaction.user.id}>` },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });

  if (interaction.guildId) {
    await postToLogChannel(interaction.client, interaction.guildId, "moderation", embed);
  }
}
