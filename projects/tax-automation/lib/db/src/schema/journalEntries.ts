import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  date,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const journalEntriesTable = pgTable("journal_entries", {
  id: serial("id").primaryKey(),
  transactionId: integer("transaction_id").notNull().unique(),
  customerId: integer("customer_id").notNull(),
  txDate: date("tx_date", { mode: "string" }).notNull(),
  merchant: text("merchant").notNull(),
  amount: integer("amount").notNull().default(0),
  account: text("account").notNull().default(""),
  description: text("description").notNull().default(""),
  supplyAmount: integer("supply_amount").notNull().default(0),
  vat: integer("vat").notNull().default(0),
  totalAmount: integer("total_amount").notNull().default(0),
  debitAccount: text("debit_account").notNull().default(""),
  creditAccount: text("credit_account").notNull().default(""),
  confidence: integer("confidence").notNull().default(0),
  needsReview: boolean("needs_review").notNull().default(false),
  isRecurring: boolean("is_recurring").notNull().default(false),
  status: text("status").notNull().default("분개완료"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertJournalEntrySchema = createInsertSchema(
  journalEntriesTable,
).omit({ id: true, createdAt: true });
export type InsertJournalEntry = z.infer<typeof insertJournalEntrySchema>;
export type JournalEntry = typeof journalEntriesTable.$inferSelect;
