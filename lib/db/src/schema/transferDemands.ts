import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { crewsTable } from "./crews";

export const transferDemandsTable = pgTable("transfer_demands", {
  id: serial("id").primaryKey(),
  discordId: text("discord_id").notNull(),
  displayName: text("display_name").notNull(),
  targetCrewId: integer("target_crew_id").notNull().references(() => crewsTable.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertTransferDemandSchema = createInsertSchema(transferDemandsTable).omit({ id: true, createdAt: true });
export type InsertTransferDemand = z.infer<typeof insertTransferDemandSchema>;
export type TransferDemand = typeof transferDemandsTable.$inferSelect;
