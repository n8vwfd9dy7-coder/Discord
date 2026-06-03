import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const channelConfigTable = pgTable("channel_config", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  channelType: text("channel_type").notNull(),
  channelId: text("channel_id").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertChannelConfigSchema = createInsertSchema(channelConfigTable).omit({ id: true, updatedAt: true });
export type InsertChannelConfig = z.infer<typeof insertChannelConfigSchema>;
export type ChannelConfig = typeof channelConfigTable.$inferSelect;
