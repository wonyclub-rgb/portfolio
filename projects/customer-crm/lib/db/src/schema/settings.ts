import { pgTable, serial, text, integer, unique } from "drizzle-orm/pg-core";

export const settingsTable = pgTable(
  "settings",
  {
    id: serial("id").primaryKey(),
    organizationId: integer("organization_id").notNull(),
    key: text("key").notNull(),
    value: text("value").notNull(),
  },
  (t) => ({
    orgKeyUnique: unique("settings_org_key_unique").on(t.organizationId, t.key),
  }),
);

export type Setting = typeof settingsTable.$inferSelect;
