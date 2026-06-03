import { Client, TextChannel, EmbedBuilder } from "discord.js";
import { db, channelConfigTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";

export type ChannelType = "scores" | "transactions" | "moderation";

export async function postToLogChannel(
  client: Client,
  guildId: string,
  type: ChannelType,
  embed: EmbedBuilder,
): Promise<void> {
  const [config] = await db
    .select()
    .from(channelConfigTable)
    .where(and(eq(channelConfigTable.guildId, guildId), eq(channelConfigTable.channelType, type)))
    .limit(1);

  if (!config) return;

  const channel = await client.channels.fetch(config.channelId).catch(() => null);
  if (!channel || !(channel instanceof TextChannel)) return;

  await channel.send({ embeds: [embed] }).catch(() => null);
}
