import {
  pgTable,
  serial,
  text,
  integer,
  real,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core";

export const productsTable = pgTable("products", {
  id: serial("id").primaryKey(),
  formulaId: integer("formula_id"),
  customerId: integer("customer_id"),
  productName: text("product_name").notNull(),
  concept: text("concept"),
  productType: text("product_type"),
  skinConcern: text("skin_concern"),
  keyFunction: text("key_function"),
  mainIngredients: jsonb("main_ingredients")
    .$type<string[]>()
    .notNull()
    .default([]),
  subIngredients: jsonb("sub_ingredients")
    .$type<string[]>()
    .notNull()
    .default([]),
  texture: text("texture"),
  usability: text("usability"),
  scent: text("scent"),
  usageGuide: text("usage_guide"),
  expectedCost: real("expected_cost"),
  expectedPrice: real("expected_price"),
  productionQuantity: integer("production_quantity"),
  status: text("status"),
  memo: text("memo"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Product = typeof productsTable.$inferSelect;
export type InsertProduct = typeof productsTable.$inferInsert;
