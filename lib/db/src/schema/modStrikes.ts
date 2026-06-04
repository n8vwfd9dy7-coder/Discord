import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const modStrikesTable = pgTable("mod_strikes", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  discordId: text("discord_id").notNull(),
  reason: text("reason").notNull(),
  struckBy: text("struck_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ModStrike = typeof modStrikesTable.$inferSelect;
