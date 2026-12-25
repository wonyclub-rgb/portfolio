import {
  pgTable,
  serial,
  text,
  boolean,
  date,
  timestamp,
  integer,
} from "drizzle-orm/pg-core";

export const customersTable = pgTable("customers", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull(),
  customerCode: text("customer_code").notNull(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  region: text("region"),
  ageGroup: text("age_group"),
  gender: text("gender"),
  job: text("job"),
  source: text("source"),
  interestProduct: text("interest_product"),
  inquiryContent: text("inquiry_content"),
  customerGrade: text("customer_grade").notNull().default("C등급"),
  consultationStatus: text("consultation_status").notNull().default("상담대기"),
  salesStage: text("sales_stage").notNull().default("신규문의"),
  privacyConsent: boolean("privacy_consent").notNull().default(false),
  marketingConsent: boolean("marketing_consent").notNull().default(false),
  manager: text("manager"),
  memo: text("memo"),
  lastConsultationDate: date("last_consultation_date", { mode: "string" }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type Customer = typeof customersTable.$inferSelect;
export type InsertCustomer = typeof customersTable.$inferInsert;
