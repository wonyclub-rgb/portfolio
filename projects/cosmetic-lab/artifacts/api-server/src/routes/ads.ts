import { Router, type IRouter } from "express";
import { db, adCampaignsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateAdCampaignBody, UpdateAdCampaignBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/ad-campaigns", async (_req, res) => {
  const rows = await db
    .select()
    .from(adCampaignsTable)
    .orderBy(desc(adCampaignsTable.id));
  return res.json(rows);
});

router.post("/ad-campaigns", async (req, res) => {
  const parsed = CreateAdCampaignBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "캠페인 정보가 올바르지 않습니다." });
  }
  const [created] = await db
    .insert(adCampaignsTable)
    .values(parsed.data)
    .returning();
  return res.status(201).json(created);
});

router.get("/ad-campaigns/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [row] = await db
    .select()
    .from(adCampaignsTable)
    .where(eq(adCampaignsTable.id, id));
  if (!row) return res.status(404).json({ error: "캠페인을 찾을 수 없습니다." });
  return res.json(row);
});

router.patch("/ad-campaigns/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = UpdateAdCampaignBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "캠페인 정보가 올바르지 않습니다." });
  }
  const [updated] = await db
    .update(adCampaignsTable)
    .set(parsed.data)
    .where(eq(adCampaignsTable.id, id))
    .returning();
  if (!updated) return res.status(404).json({ error: "캠페인을 찾을 수 없습니다." });
  return res.json(updated);
});

router.delete("/ad-campaigns/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(adCampaignsTable).where(eq(adCampaignsTable.id, id));
  return res.status(204).end();
});

export default router;
