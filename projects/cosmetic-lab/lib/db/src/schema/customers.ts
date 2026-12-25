import {
  pgTable,
  serial,
  text,
  integer,
  real,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core";

export const customersTable = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  gender: text("gender"),
  ageGroup: text("age_group"),
  skinType: text("skin_type"),
  skinConcerns: jsonb("skin_concerns").$type<string[]>().notNull().default([]),
  sensitivity: text("sensitivity"),
  sleepHours: real("sleep_hours"),
  stressLevel: text("stress_level"),
  waterIntake: text("water_intake"),
  outdoorActivity: text("outdoor_activity"),
  makeupFrequency: text("makeup_frequency"),
  environmentFactors: jsonb("environment_factors")
    .$type<string[]>()
    .notNull()
    .default([]),
  preferredProductType: text("preferred_product_type"),
  avoidIngredients: text("avoid_ingredients"),
  currentCosmetics: text("current_cosmetics"),
  memo: text("memo"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Customer = typeof customersTable.$inferSelect;
export type InsertCustomer = typeof customersTable.$inferInsert;
