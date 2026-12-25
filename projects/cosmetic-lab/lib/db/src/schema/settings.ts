import { pgTable, serial, text, integer, jsonb } from "drizzle-orm/pg-core";

export const settingsTable = pgTable("settings", {
  id: serial("id").primaryKey(),
  companyName: text("company_name"),
  logoText: text("logo_text"),
  defaultProductType: text("default_product_type"),
  scoreThreshold: integer("score_threshold"),
  weightSleep: integer("weight_sleep"),
  weightStress: integer("weight_stress"),
  weightWater: integer("weight_water"),
  weightEnvironment: integer("weight_environment"),
  manufacturingSteps: jsonb("manufacturing_steps")
    .$type<string[]>()
    .notNull()
    .default([]),
  qualityCheckItems: jsonb("quality_check_items")
    .$type<string[]>()
    .notNull()
    .default([]),
});

export type Settings = typeof settingsTable.$inferSelect;
export type InsertSettings = typeof settingsTable.$inferInsert;
