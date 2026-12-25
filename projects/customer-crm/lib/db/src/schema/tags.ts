import { pgTable, serial, text, integer, unique } from "drizzle-orm/pg-core";

export const tagsTable = pgTable(
  "tags",
  {
    id: serial("id").primaryKey(),
    organizationId: integer("organization_id").notNull(),
    name: text("name").notNull(),
    color: text("color").notNull().default("#2563eb"),
  },
  (t) => ({
    orgNameUnique: unique("tags_org_name_unique").on(t.organizationId, t.name),
  }),
);

export const customerTagsTable = pgTable("customer_tags", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").notNull(),
  customerId: integer("customer_id").notNull(),
  tagId: integer("tag_id").notNull(),
});

export type Tag = typeof tagsTable.$inferSelect;
export type CustomerTag = typeof customerTagsTable.$inferSelect;
