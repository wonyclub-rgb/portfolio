import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";

export const skinAnalysesTable = pgTable("skin_analyses", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull(),
  overallScore: integer("overall_score").notNull().default(0),
  moistureScore: integer("moisture_score").notNull().default(0),
  soothingScore: integer("soothing_score").notNull().default(0),
  elasticityScore: integer("elasticity_score").notNull().default(0),
  barrierScore: integer("barrier_score").notNull().default(0),
  brighteningScore: integer("brightening_score").notNull().default(0),
  troubleScore: integer("trouble_score").notNull().default(0),
  sensitivityWarning: boolean("sensitivity_warning").notNull().default(false),
  lifestyleComment: text("lifestyle_comment"),
  recommendedProductType: text("recommended_product_type"),
  engine: text("engine"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type SkinAnalysis = typeof skinAnalysesTable.$inferSelect;
export type InsertSkinAnalysis = typeof skinAnalysesTable.$inferInsert;
