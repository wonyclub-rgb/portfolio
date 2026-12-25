import { pgTable, serial, text, integer, real, boolean } from "drizzle-orm/pg-core";

export const qualityTestsTable = pgTable("quality_tests", {
  id: serial("id").primaryKey(),
  manufacturingOrderId: integer("manufacturing_order_id"),
  prototypeName: text("prototype_name").notNull(),
  productType: text("product_type"),
  manufacturedDate: text("manufactured_date"),
  ph: real("ph"),
  viscosity: text("viscosity"),
  color: text("color"),
  scent: text("scent"),
  textureFeedback: text("texture_feedback"),
  stabilityStatus: text("stability_status"),
  irritationWarning: boolean("irritation_warning").notNull().default(false),
  customerFeedback: text("customer_feedback"),
  improvementNote: text("improvement_note"),
  finalResult: text("final_result"),
});

export type QualityTest = typeof qualityTestsTable.$inferSelect;
export type InsertQualityTest = typeof qualityTestsTable.$inferInsert;
