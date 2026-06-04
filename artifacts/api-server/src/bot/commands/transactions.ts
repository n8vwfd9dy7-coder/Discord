import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, transactionsConfigTable } from "@workspace/db";
import { isMod } from "../permissions";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

export const data = new SlashCommandBuilder()
  .setName("transactions")
  .setDescription("Manage transaction lock status (Mod+ only)")
  .addSubcommand((sub) => sub.setName("lock").setDescription("Lock transactions — disables signings and releases"))
  .addSubcommand((sub) => sub.setName("unlock").setDescription("Unlock transactions — re-enables signings and releases"));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You don't have permission to use this command.", ephemeral: true });
    return;
  }

  await interaction.deferReply();

  const sub = interaction.options.getSubcommand();
  const guildId = interaction.guildId;

  if (!guildId) {
    await interaction.editReply("This command can only be used in a server.");
    return;
  }

  const locked = sub === "lock";

  await db
    .insert(transactionsConfigTable)
    .values({ guildId, locked })
    .onConflictDoUpdate({
      target: transactionsConfigTable.guildId,
      set: { locked, updatedAt: new Date() },
    });

  const embed = scwEmbed()
    .setTitle(locked ? "🔒 Transactions Locked" : "🔓 Transactions Unlocked")
    .setColor(locked ? 0xed4245 : 0x57f287)
    .setDescription(
      locked
        ? "Signings and releases are now **disabled**."
        : "Signings and releases are now **enabled**.",
    )
    .addFields({ name: "Updated By", value: `<@${interaction.user.id}>` })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
  if (interaction.guildId) {
    await postToLogChannel(interaction.client, interaction.guildId, "transactions", embed);
  }
}
