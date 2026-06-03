import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const crewsTable = pgTable("crews", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  ownerDiscordId: text("owner_discord_id").notNull(),
  captainDiscordId: text("captain_discord_id"),
  maxSize: integer("max_size").notNull().default(10),
  strikes: integer("strikes").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCrewSchema = createInsertSchema(crewsTable).omit({ id: true, createdAt: true });
export type InsertCrew = z.infer<typeof insertCrewSchema>;
export type Crew = typeof crewsTable.$inferSelect;
