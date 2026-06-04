import { pgTable, serial, text, boolean, timestamp } from "drizzle-orm/pg-core";

export const transactionsConfigTable = pgTable("transactions_config", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id").notNull().unique(),
  locked: boolean("locked").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type TransactionsConfig = typeof transactionsConfigTable.$inferSelect;
