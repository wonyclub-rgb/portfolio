import {
  pgTable,
  serial,
  text,
  integer,
  real,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core";

export const formulasTable = pgTable("formulas", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id"),
  formulaName: text("formula_name").notNull(),
  productType: text("product_type"),
  mainIngredients: jsonb("main_ingredients")
    .$type<string[]>()
    .notNull()
    .default([]),
  subIngredients: jsonb("sub_ingredients")
    .$type<string[]>()
    .notNull()
    .default([]),
  reason: text("reason"),
  suitabilityScore: integer("suitability_score").notNull().default(0),
  stabilityScore: integer("stability_score").notNull().default(0),
  difficulty: text("difficulty"),
  estimatedCost: real("estimated_cost"),
  estimatedPrice: real("estimated_price"),
  confidence: integer("confidence").notNull().default(0),
  cautionNote: text("caution_note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Formula = typeof formulasTable.$inferSelect;
export type InsertFormula = typeof formulasTable.$inferInsert;
