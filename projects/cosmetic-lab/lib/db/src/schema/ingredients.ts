import { pgTable, serial, text, integer, real, jsonb } from "drizzle-orm/pg-core";

export const ingredientsTable = pgTable("ingredients", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  efficacy: jsonb("efficacy").$type<string[]>().notNull().default([]),
  suitableSkinType: jsonb("suitable_skin_type")
    .$type<string[]>()
    .notNull()
    .default([]),
  cautionSkinType: jsonb("caution_skin_type")
    .$type<string[]>()
    .notNull()
    .default([]),
  recommendedRatio: text("recommended_ratio"),
  compatibleIngredients: jsonb("compatible_ingredients")
    .$type<string[]>()
    .notNull()
    .default([]),
  cautionIngredients: jsonb("caution_ingredients")
    .$type<string[]>()
    .notNull()
    .default([]),
  productTypes: jsonb("product_types").$type<string[]>().notNull().default([]),
  unitCost: real("unit_cost"),
  stockQuantity: integer("stock_quantity"),
});

export type Ingredient = typeof ingredientsTable.$inferSelect;
export type InsertIngredient = typeof ingredientsTable.$inferInsert;
