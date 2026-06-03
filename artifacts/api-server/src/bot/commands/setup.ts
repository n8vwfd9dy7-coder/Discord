import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";

export const data = new SlashCommandBuilder()
  .setName("setup")
  .setDescription("Manual setup guide (Server Owner only)");

export async function execute(interaction: ChatInputCommandInteraction) {
  if (interaction.guild?.ownerId !== interaction.user.id) {
    await interaction.reply({ content: "Only the server owner can use this command.", ephemeral: true });
    return;
  }

  const embed = new EmbedBuilder()
    .setTitle("⚙️ SCW Preseason — Setup Guide")
    .setColor(0x5865f2)
    .setDescription("Follow these steps to fully configure your SCW Preseason bot.")
    .addFields(
      {
        name: "Step 1 — Create Required Roles",
        value: [
          "Create the following roles in your server (exact names):",
          "• `Founder`",
          "• `Senior Mod`",
          "• `Mod`",
          "",
          "Users with any of these roles can use moderation commands.",
        ].join("\n"),
      },
      {
        name: "Step 2 — Enable Server Member Intent",
        value: [
          "In the Discord Developer Portal:",
          "1. Go to your app → **Bot**",
          "2. Enable **Server Members Intent**",
          "3. Enable **Message Content Intent**",
          "4. Save changes and restart the bot",
        ].join("\n"),
      },
      {
        name: "Step 3 — Bot Permissions",
        value: [
          "Make sure the bot has these permissions:",
          "• Manage Roles (for `/add-role`)",
          "• Send Messages",
          "• Embed Links",
          "• Add Reactions",
          "• Read Message History",
        ].join("\n"),
      },
      {
        name: "Step 4 — Create Your First Crew",
        value: "Use `/addteam [name] [owner] [captain] [strikes]` to create your first crew.",
      },
      {
        name: "Need Help?",
        value: "Use `/help` to see all commands sorted by permission level.",
      },
    )
    .setTimestamp();

  await interaction.reply({ embeds: [embed], ephemeral: true });
}
