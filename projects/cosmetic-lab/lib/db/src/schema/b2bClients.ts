import {
  pgTable,
  serial,
  text,
  integer,
  real,
  timestamp,
} from "drizzle-orm/pg-core";

export const b2bClientsTable = pgTable("b2b_clients", {
  id: serial("id").primaryKey(),
  companyName: text("company_name").notNull(),
  managerName: text("manager_name"),
  phone: text("phone"),
  email: text("email"),
  brandConcept: text("brand_concept"),
  targetCustomer: text("target_customer"),
  desiredProductType: text("desired_product_type"),
  desiredFunction: text("desired_function"),
  expectedQuantity: integer("expected_quantity"),
  consultationStatus: text("consultation_status"),
  proposedFormula: text("proposed_formula"),
  estimatedQuote: real("estimated_quote"),
  memo: text("memo"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type B2bClient = typeof b2bClientsTable.$inferSelect;
export type InsertB2bClient = typeof b2bClientsTable.$inferInsert;
