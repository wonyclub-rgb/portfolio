import { pgTable, serial, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const healthContentsTable = pgTable("health_contents", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  contentType: text("content_type").notNull(),
  body: text("body").notNull(),
  diseaseTags: text("disease_tags").array().notNull().default([]),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertHealthContentSchema = createInsertSchema(
  healthContentsTable,
).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertHealthContent = z.infer<typeof insertHealthContentSchema>;
export type HealthContent = typeof healthContentsTable.$inferSelect;
