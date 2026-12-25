import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const nrankKeywordsTable = pgTable("nrank_keywords", {
  id: serial("id").primaryKey(),
  keyword: text("keyword").notNull(),
  category: text("category").notNull().default(""),
  targetRank: integer("target_rank").notNull().default(10),
  trackingCycle: text("tracking_cycle").notNull().default("매일"),
  memo: text("memo").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertNrankKeywordSchema = createInsertSchema(
  nrankKeywordsTable,
).omit({ id: true, createdAt: true });
export type InsertNrankKeyword = z.infer<typeof insertNrankKeywordSchema>;
export type NrankKeyword = typeof nrankKeywordsTable.$inferSelect;
