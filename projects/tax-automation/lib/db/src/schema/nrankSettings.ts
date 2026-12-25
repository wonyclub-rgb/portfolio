import { pgTable, serial, text, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const nrankSettingsTable = pgTable("nrank_settings", {
  id: serial("id").primaryKey(),
  companyName: text("company_name").notNull().default("N-Rank Tracker"),
  defaultTargetRank: integer("default_target_rank").notNull().default(10),
  trackingCycle: text("tracking_cycle").notNull().default("매일"),
  rankOutThreshold: integer("rank_out_threshold").notNull().default(100),
  autoTracking: boolean("auto_tracking").notNull().default(true),
  apiKey: text("api_key").notNull().default(""),
});

export const insertNrankSettingsSchema = createInsertSchema(
  nrankSettingsTable,
).omit({ id: true });
export type InsertNrankSettings = z.infer<typeof insertNrankSettingsSchema>;
export type NrankSettings = typeof nrankSettingsTable.$inferSelect;
