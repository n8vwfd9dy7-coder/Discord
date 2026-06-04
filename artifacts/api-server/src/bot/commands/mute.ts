import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { isMod } from "../permissions";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

export const data = new SlashCommandBuilder()
  .setName("mute")
  .setDescription("Timeout (mute) a member (Mod+ only)")
  .addUserOption((opt) => opt.setName("user").setDescription("Member to mute").setRequired(true))
  .addIntegerOption((opt) =>
    opt.setName("duration").setDescription("Duration in minutes").setRequired(true).setMinValue(1).setMaxValue(40320),
  )
  .addStringOption((opt) => opt.setName("reason").setDescription("Reason for mute").setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You don't have permission to use this command.", ephemeral: true });
    return;
  }

  await interaction.deferReply();

  const target = interaction.options.getUser("user", true);
  const durationMin = interaction.options.getInteger("duration", true);
  const reason = interaction.options.getString("reason", true);
  const guild = interaction.guild;

  if (!guild) {
    await interaction.editReply("This command can only be used in a server.");
    return;
  }

  try {
    const member = await guild.members.fetch(target.id);
    await member.timeout(durationMin * 60 * 1000, reason);
  } catch {
    await interaction.editReply(`Failed to mute <@${target.id}>. Make sure I have the **Moderate Members** permission.`);
    return;
  }

  const hours = Math.floor(durationMin / 60);
  const mins = durationMin % 60;
  const durationStr = hours > 0 ? `${hours}h ${mins > 0 ? `${mins}m` : ""}`.trim() : `${mins}m`;

  const embed = scwEmbed()
    .setTitle("🔇 Member Muted")
    .setColor(0xfaa61a)
    .setDescription(`<@${target.id}> has been muted.`)
    .addFields(
      { name: "Duration", value: durationStr },
      { name: "Reason", value: reason },
      { name: "Muted By", value: `<@${interaction.user.id}>` },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
  if (interaction.guildId) {
    await postToLogChannel(interaction.client, interaction.guildId, "moderation", embed);
  }
}
