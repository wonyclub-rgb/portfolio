import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const nrankAutomationLogsTable = pgTable("nrank_automation_logs", {
  id: serial("id").primaryKey(),
  executedAt: timestamp("executed_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  keyword: text("keyword").notNull().default(""),
  productCount: integer("product_count").notNull().default(0),
  successCount: integer("success_count").notNull().default(0),
  failedCount: integer("failed_count").notNull().default(0),
  status: text("status").notNull().default("완료"),
  memo: text("memo").notNull().default(""),
});

export const insertNrankAutomationLogSchema = createInsertSchema(
  nrankAutomationLogsTable,
).omit({ id: true, executedAt: true });
export type InsertNrankAutomationLog = z.infer<
  typeof insertNrankAutomationLogSchema
>;
export type NrankAutomationLog = typeof nrankAutomationLogsTable.$inferSelect;
