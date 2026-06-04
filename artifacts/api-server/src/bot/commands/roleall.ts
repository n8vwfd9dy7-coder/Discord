import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { isMod } from "../permissions";
import { scwEmbed } from "../embed";

export const data = new SlashCommandBuilder()
  .setName("roleall")
  .setDescription("Assign a role to every member in the server (Mod+ only)")
  .addRoleOption((opt) => opt.setName("role").setDescription("Role to assign").setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You don't have permission to use this command.", ephemeral: true });
    return;
  }

  await interaction.deferReply();

  const role = interaction.options.getRole("role", true);
  const guild = interaction.guild;

  if (!guild) {
    await interaction.editReply("This command can only be used in a server.");
    return;
  }

  await interaction.editReply(`⏳ Assigning **${role.name}** to all members — this may take a moment...`);

  try {
    const members = await guild.members.fetch();
    let count = 0;
    for (const [, member] of members) {
      if (!member.roles.cache.has(role.id)) {
        await member.roles.add(role.id).catch(() => null);
        count++;
      }
    }

    const embed = scwEmbed()
      .setTitle("✅ Role Assigned to All")
      .setColor(0x57f287)
      .setDescription(`<@&${role.id}> has been assigned to all server members.`)
      .addFields(
        { name: "Members Updated", value: `${count}` },
        { name: "Assigned By", value: `<@${interaction.user.id}>` },
      )
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
  } catch {
    await interaction.editReply(
      "Failed to assign roles. Make sure I have the **Manage Roles** permission and my role is above the target role.",
    );
  }
}
