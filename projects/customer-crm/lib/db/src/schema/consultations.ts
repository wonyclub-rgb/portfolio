import {
  pgTable,
  serial,
  text,
  integer,
  date,
  timestamp,
} from "drizzle-orm/pg-core";

export const consultationsTable = pgTable("consultations", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull(),
  customerId: integer("customer_id").notNull(),
  consultationDate: timestamp("consultation_date", { withTimezone: true })
    .notNull()
    .defaultNow(),
  consultant: text("consultant").notNull(),
  consultationType: text("consultation_type").notNull(),
  content: text("content").notNull(),
  customerResponse: text("customer_response"),
  nextAction: text("next_action"),
  nextContactDate: date("next_contact_date", { mode: "string" }),
  result: text("result"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Consultation = typeof consultationsTable.$inferSelect;
export type InsertConsultation = typeof consultationsTable.$inferInsert;
