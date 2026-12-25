import { pgTable, serial, text, integer, real } from "drizzle-orm/pg-core";

export const adCampaignsTable = pgTable("ad_campaigns", {
  id: serial("id").primaryKey(),
  advertiser: text("advertiser"),
  campaignName: text("campaign_name").notNull(),
  targetSkinConcern: text("target_skin_concern"),
  impressions: integer("impressions"),
  clicks: integer("clicks"),
  conversions: integer("conversions"),
  cpc: real("cpc"),
  cpm: real("cpm"),
  revenue: real("revenue"),
  status: text("status"),
});

export type AdCampaign = typeof adCampaignsTable.$inferSelect;
export type InsertAdCampaign = typeof adCampaignsTable.$inferInsert;
