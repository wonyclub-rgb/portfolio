import { pgTable, serial, text, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settingsTable = pgTable("app_settings", {
  id: serial("id").primaryKey(),
  companyName: text("company_name").notNull().default("샘플 세무회계"),
  defaultCreditAccount: text("default_credit_account")
    .notNull()
    .default("미지급금"),
  vatIncluded: boolean("vat_included").notNull().default(true),
  confidenceThreshold: integer("confidence_threshold").notNull().default(80),
  apiKey: text("api_key").notNull().default(""),
});

export const insertSettingsSchema = createInsertSchema(settingsTable).omit({
  id: true,
});
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Settings = typeof settingsTable.$inferSelect;
