import { SlashCommandBuilder, ChatInputCommandInteraction, ChannelType } from "discord.js";
import { db, channelConfigTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { isMod } from "../permissions";
import { scwEmbed } from "../embed";

export const data = new SlashCommandBuilder()
  .setName("set-channel")
  .setDescription("Set a channel for bot log output (Mod+ only)")
  .addStringOption((opt) =>
    opt
      .setName("type")
      .setDescription("Which log type to configure")
      .setRequired(true)
      .addChoices(
        { name: "Scores (match results)", value: "scores" },
        { name: "Transactions (signs, releases, disbands, demands, promotes)", value: "transactions" },
        { name: "Moderation (strikes, suspensions, bails)", value: "moderation" },
      ),
  )
  .addChannelOption((opt) =>
    opt
      .setName("channel")
      .setDescription("The channel to post logs to")
      .addChannelTypes(ChannelType.GuildText)
      .setRequired(true),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You need a Mod+ role to use this command.", ephemeral: true });
    return;
  }

  const guildId = interaction.guildId;
  if (!guildId) {
    await interaction.reply({ content: "This command must be used in a server.", ephemeral: true });
    return;
  }

  await interaction.deferReply({ ephemeral: true });

  const type = interaction.options.getString("type", true) as "scores" | "transactions" | "moderation";
  const channel = interaction.options.getChannel("channel", true);

  await db
    .delete(channelConfigTable)
    .where(and(eq(channelConfigTable.guildId, guildId), eq(channelConfigTable.channelType, type)));

  await db.insert(channelConfigTable).values({
    guildId,
    channelType: type,
    channelId: channel.id,
  });

  const typeLabel = type === "scores" ? "Scores" : type === "transactions" ? "Transactions" : "Moderation";

  const embed = scwEmbed()
    .setTitle("✅ Channel Configured")
    .setColor(0x57f287)
    .addFields(
      { name: "Type", value: typeLabel },
      { name: "Channel", value: `<#${channel.id}>` },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}
