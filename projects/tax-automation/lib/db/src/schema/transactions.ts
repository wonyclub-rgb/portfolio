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

export const transactionsTable = pgTable("transactions", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull(),
  txDate: date("tx_date", { mode: "string" }).notNull(),
  merchant: text("merchant").notNull(),
  amount: integer("amount").notNull().default(0),
  vat: integer("vat").notNull().default(0),
  card: text("card").notNull().default(""),
  cardUser: text("card_user").notNull().default(""),
  memo: text("memo").notNull().default(""),
  isRecurring: boolean("is_recurring").notNull().default(false),
  processed: boolean("processed").notNull().default(false),
  fileName: text("file_name").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertTransactionSchema = createInsertSchema(
  transactionsTable,
).omit({ id: true, createdAt: true });
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactionsTable.$inferSelect;
