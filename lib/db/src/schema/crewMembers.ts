import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { crewsTable } from "./crews";

export const crewMembersTable = pgTable("crew_members", {
  id: serial("id").primaryKey(),
  crewId: integer("crew_id").notNull().references(() => crewsTable.id, { onDelete: "cascade" }),
  discordId: text("discord_id").notNull(),
  displayName: text("display_name").notNull(),
  role: text("role").notNull().default("player"),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCrewMemberSchema = createInsertSchema(crewMembersTable).omit({ id: true, joinedAt: true });
export type InsertCrewMember = z.infer<typeof insertCrewMemberSchema>;
export type CrewMember = typeof crewMembersTable.$inferSelect;
