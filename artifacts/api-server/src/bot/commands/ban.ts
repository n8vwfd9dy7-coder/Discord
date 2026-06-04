import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { isMod } from "../permissions";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

export const data = new SlashCommandBuilder()
  .setName("ban")
  .setDescription("Ban a member from the server (Mod+ only)")
  .addUserOption((opt) => opt.setName("user").setDescription("Member to ban").setRequired(true))
  .addStringOption((opt) => opt.setName("reason").setDescription("Reason for ban").setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You don't have permission to use this command.", ephemeral: true });
    return;
  }

  await interaction.deferReply();

  const target = interaction.options.getUser("user", true);
  const reason = interaction.options.getString("reason", true);
  const guild = interaction.guild;

  if (!guild) {
    await interaction.editReply("This command can only be used in a server.");
    return;
  }

  try {
    await guild.members.ban(target.id, { reason, deleteMessageSeconds: 0 });
  } catch {
    await interaction.editReply(`Failed to ban <@${target.id}>. Make sure I have the **Ban Members** permission.`);
    return;
  }

  const embed = scwEmbed()
    .setTitle("🔨 Member Banned")
    .setColor(0xed4245)
    .setDescription(`**${target.username}** (<@${target.id}>) has been banned from the server.`)
    .addFields(
      { name: "Reason", value: reason },
      { name: "Banned By", value: `<@${interaction.user.id}>` },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
  if (interaction.guildId) {
    await postToLogChannel(interaction.client, interaction.guildId, "moderation", embed);
  }
}
