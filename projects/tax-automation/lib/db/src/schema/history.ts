import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const historyTable = pgTable("processing_history", {
  id: serial("id").primaryKey(),
  processedAt: timestamp("processed_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  customerName: text("customer_name").notNull().default(""),
  fileName: text("file_name").notNull().default(""),
  txCount: integer("tx_count").notNull().default(0),
  successCount: integer("success_count").notNull().default(0),
  reviewCount: integer("review_count").notNull().default(0),
  manager: text("manager").notNull().default(""),
  status: text("status").notNull().default("완료"),
});

export const insertHistorySchema = createInsertSchema(historyTable).omit({
  id: true,
  processedAt: true,
});
export type InsertHistory = z.infer<typeof insertHistorySchema>;
export type History = typeof historyTable.$inferSelect;
