import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { db, suspensionsTable } from "@workspace/db";
import { isMod } from "../permissions";

export const data = new SlashCommandBuilder()
  .setName("suspend")
  .setDescription("Suspend a player (Mod+ only)")
  .addStringOption((opt) => opt.setName("player").setDescription("Player name / gamertag").setRequired(true))
  .addUserOption((opt) => opt.setName("user").setDescription("Player's Discord account").setRequired(true))
  .addStringOption((opt) => opt.setName("reason").setDescription("Reason for the suspension").setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You need the Founder, Senior Mod, or Mod role.", ephemeral: true });
    return;
  }

  await interaction.deferReply();

  const playerName = interaction.options.getString("player", true);
  const target = interaction.options.getUser("user", true);
  const reason = interaction.options.getString("reason", true);

  await db.insert(suspensionsTable).values({
    discordId: target.id,
    displayName: playerName,
    reason,
    suspendedByDiscordId: interaction.user.id,
    isActive: true,
  });

  const embed = new EmbedBuilder()
    .setTitle("🚫 Player Suspended")
    .setColor(0xed4245)
    .addFields(
      { name: "Player", value: `${playerName} (<@${target.id}>)`, inline: true },
      { name: "Reason", value: reason },
    )
    .setFooter({ text: `Suspended by ${interaction.user.tag}` })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}
