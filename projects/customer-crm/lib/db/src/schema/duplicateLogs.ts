import {
  pgTable,
  serial,
  text,
  integer,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core";

export type DuplicateCandidateData = {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  region?: string | null;
  source?: string | null;
  interestProduct?: string | null;
  inquiryContent?: string | null;
  manager?: string | null;
  privacyConsent?: boolean | null;
  marketingConsent?: boolean | null;
};

export const duplicateLogsTable = pgTable("duplicate_logs", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull(),
  existingCustomerId: integer("existing_customer_id"),
  newCustomerData: jsonb("new_customer_data")
    .$type<DuplicateCandidateData>()
    .notNull(),
  duplicateReason: text("duplicate_reason").notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type DuplicateLog = typeof duplicateLogsTable.$inferSelect;
