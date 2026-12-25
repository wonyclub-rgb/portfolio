import {
  pgTable,
  serial,
  text,
  integer,
  date,
  timestamp,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const nrankProductsTable = pgTable("nrank_products", {
  id: serial("id").primaryKey(),
  productName: text("product_name").notNull(),
  sellerName: text("seller_name").notNull().default(""),
  productUrl: text("product_url").notNull().default(""),
  productCode: text("product_code").notNull().default(""),
  category: text("category").notNull().default(""),
  baseKeyword: text("base_keyword").notNull().default(""),
  keywordId: integer("keyword_id"),
  price: integer("price").notNull().default(0),
  registeredDate: date("registered_date", { mode: "string" })
    .notNull()
    .default(sql`CURRENT_DATE`),
  memo: text("memo").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertNrankProductSchema = createInsertSchema(
  nrankProductsTable,
).omit({ id: true, createdAt: true });
export type InsertNrankProduct = z.infer<typeof insertNrankProductSchema>;
export type NrankProduct = typeof nrankProductsTable.$inferSelect;
