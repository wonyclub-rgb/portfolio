import {
  pgTable,
  serial,
  text,
  integer,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core";

export type IngredientUsage = { name: string; amount: string };

export const manufacturingOrdersTable = pgTable("manufacturing_orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull(),
  customerId: integer("customer_id"),
  productId: integer("product_id"),
  productName: text("product_name"),
  productType: text("product_type"),
  batchSize: text("batch_size"),
  productionQuantity: integer("production_quantity"),
  ingredientUsage: jsonb("ingredient_usage")
    .$type<IngredientUsage[]>()
    .notNull()
    .default([]),
  processSteps: jsonb("process_steps").$type<string[]>().notNull().default([]),
  worker: text("worker"),
  scheduledDate: text("scheduled_date"),
  status: text("status"),
  memo: text("memo"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type ManufacturingOrder = typeof manufacturingOrdersTable.$inferSelect;
export type InsertManufacturingOrder =
  typeof manufacturingOrdersTable.$inferInsert;
