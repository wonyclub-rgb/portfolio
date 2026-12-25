import {
  pgTable,
  serial,
  text,
  integer,
  date,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const nrankRankRecordsTable = pgTable("nrank_rank_records", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  keywordId: integer("keyword_id"),
  trackingDate: date("tracking_date", { mode: "string" }).notNull(),
  currentRank: integer("current_rank"),
  previousRank: integer("previous_rank"),
  rankChange: integer("rank_change").notNull().default(0),
  reviewCount: integer("review_count").notNull().default(0),
  reviewIncrease: integer("review_increase").notNull().default(0),
  purchaseCount: integer("purchase_count").notNull().default(0),
  purchaseIncrease: integer("purchase_increase").notNull().default(0),
  price: integer("price").notNull().default(0),
  status: text("status").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertNrankRankRecordSchema = createInsertSchema(
  nrankRankRecordsTable,
).omit({ id: true, createdAt: true });
export type InsertNrankRankRecord = z.infer<
  typeof insertNrankRankRecordSchema
>;
export type NrankRankRecord = typeof nrankRankRecordsTable.$inferSelect;
