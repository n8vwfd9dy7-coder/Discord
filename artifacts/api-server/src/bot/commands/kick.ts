import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { isMod } from "../permissions";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

export const data = new SlashCommandBuilder()
  .setName("kick")
  .setDescription("Kick a member from the server (Mod+ only)")
  .addUserOption((opt) => opt.setName("user").setDescription("Member to kick").setRequired(true))
  .addStringOption((opt) => opt.setName("reason").setDescription("Reason for kick").setRequired(true));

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
    await guild.members.kick(target.id, reason);
  } catch {
    await interaction.editReply(`Failed to kick <@${target.id}>. Make sure I have the **Kick Members** permission.`);
    return;
  }

  const embed = scwEmbed()
    .setTitle("👢 Member Kicked")
    .setColor(0xfaa61a)
    .setDescription(`**${target.username}** (<@${target.id}>) has been kicked from the server.`)
    .addFields(
      { name: "Reason", value: reason },
      { name: "Kicked By", value: `<@${interaction.user.id}>` },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
  if (interaction.guildId) {
    await postToLogChannel(interaction.client, interaction.guildId, "moderation", embed);
  }
}
