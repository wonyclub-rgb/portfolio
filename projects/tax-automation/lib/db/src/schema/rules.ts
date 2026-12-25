import { pgTable, serial, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const rulesTable = pgTable("journal_rules", {
  id: serial("id").primaryKey(),
  keyword: text("keyword").notNull(),
  account: text("account").notNull(),
  debitAccount: text("debit_account").notNull().default(""),
});

export const insertRuleSchema = createInsertSchema(rulesTable).omit({
  id: true,
});
export type InsertRule = z.infer<typeof insertRuleSchema>;
export type Rule = typeof rulesTable.$inferSelect;
