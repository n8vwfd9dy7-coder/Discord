import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { isMod } from "../permissions";

export const data = new SlashCommandBuilder()
  .setName("add-role")
  .setDescription("Assign a Discord role to a user (Mod+ only)")
  .addUserOption((opt) => opt.setName("user").setDescription("User to assign role to").setRequired(true))
  .addStringOption((opt) => opt.setName("role").setDescription("Role name").setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You need the Founder, Senior Mod, or Mod role.", ephemeral: true });
    return;
  }

  await interaction.deferReply({ ephemeral: true });

  const target = interaction.options.getUser("user", true);
  const roleName = interaction.options.getString("role", true);
  const guild = interaction.guild;

  if (!guild) {
    await interaction.editReply("This command must be used in a server.");
    return;
  }

  const role = guild.roles.cache.find((r) => r.name.toLowerCase() === roleName.toLowerCase());
  if (!role) {
    await interaction.editReply(`No role found named **${roleName}**.`);
    return;
  }

  const member = await guild.members.fetch(target.id).catch(() => null);
  if (!member) {
    await interaction.editReply(`Could not find <@${target.id}> in this server.`);
    return;
  }

  await member.roles.add(role);
  await interaction.editReply(`✅ Assigned role **${role.name}** to <@${target.id}>.`);
}
