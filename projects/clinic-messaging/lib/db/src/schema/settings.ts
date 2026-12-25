import { pgTable, serial, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settingsTable = pgTable("settings", {
  id: serial("id").primaryKey(),
  hospitalName: text("hospital_name").notNull().default(""),
  hospitalPhone: text("hospital_phone").notNull().default(""),
  hospitalAddress: text("hospital_address").notNull().default(""),
  openingHours: text("opening_hours").notNull().default(""),
  kakaoApiKey: text("kakao_api_key").notNull().default(""),
  smsApiKey: text("sms_api_key").notNull().default(""),
  pushEnabled: boolean("push_enabled").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertSettingsSchema = createInsertSchema(settingsTable).omit({
  id: true,
  updatedAt: true,
});
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Settings = typeof settingsTable.$inferSelect;
