import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const uploadLogsTable = pgTable("upload_logs", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull(),
  fileName: text("file_name").notNull(),
  totalCount: integer("total_count").notNull(),
  successCount: integer("success_count").notNull(),
  duplicateCount: integer("duplicate_count").notNull(),
  errorCount: integer("error_count").notNull(),
  uploadedBy: text("uploaded_by"),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type UploadLog = typeof uploadLogsTable.$inferSelect;
