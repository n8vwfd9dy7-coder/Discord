import { pgTable, serial, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const suspensionsTable = pgTable("suspensions", {
  id: serial("id").primaryKey(),
  discordId: text("discord_id").notNull(),
  displayName: text("display_name").notNull(),
  reason: text("reason").notNull(),
  suspendedByDiscordId: text("suspended_by_discord_id").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  liftedAt: timestamp("lifted_at", { withTimezone: true }),
});

export const insertSuspensionSchema = createInsertSchema(suspensionsTable).omit({ id: true, createdAt: true, liftedAt: true });
export type InsertSuspension = z.infer<typeof insertSuspensionSchema>;
export type Suspension = typeof suspensionsTable.$inferSelect;
