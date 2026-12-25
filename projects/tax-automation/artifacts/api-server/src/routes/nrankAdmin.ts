import { Router, type IRouter } from "express";
import {
  db,
  nrankAutomationLogsTable,
  nrankSettingsTable,
  nrankKeywordsTable,
  nrankProductsTable,
  nrankRankRecordsTable,
} from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { UpdateNrankSettingsBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { seedNrankIfEmpty } from "../lib/nrankSeed";

const router: IRouter = Router();

router.get("/nrank/automation-logs", requireAuth, async (_req, res) => {
  const rows = await db
    .select()
    .from(nrankAutomationLogsTable)
    .orderBy(desc(nrankAutomationLogsTable.executedAt));
  res.json(
    rows.map((l) => ({
      id: l.id,
      executedAt: l.executedAt.toISOString(),
      keyword: l.keyword,
      productCount: l.productCount,
      successCount: l.successCount,
      failedCount: l.failedCount,
      status: l.status,
      memo: l.memo,
    })),
  );
});

async function ensureSettingsRow() {
  const [s] = await db.select().from(nrankSettingsTable).limit(1);
  if (s) return s;
  const [created] = await db.insert(nrankSettingsTable).values({}).returning();
  return created!;
}

function serializeSettings(s: typeof nrankSettingsTable.$inferSelect) {
  return {
    companyName: s.companyName,
    defaultTargetRank: s.defaultTargetRank,
    trackingCycle: s.trackingCycle,
    rankOutThreshold: s.rankOutThreshold,
    autoTracking: s.autoTracking,
    hasApiKey: Boolean(s.apiKey && s.apiKey.length > 0),
  };
}

router.get("/nrank/settings", requireAuth, async (_req, res) => {
  const s = await ensureSettingsRow();
  res.json(serializeSettings(s));
});

router.put("/nrank/settings", requireAuth, async (req, res) => {
  const parsed = UpdateNrankSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const d = parsed.data;
  const current = await ensureSettingsRow();
  const set: Partial<typeof nrankSettingsTable.$inferInsert> = {};
  if (d.companyName !== undefined) set.companyName = d.companyName;
  if (d.defaultTargetRank !== undefined)
    set.defaultTargetRank = d.defaultTargetRank;
  if (d.trackingCycle !== undefined) set.trackingCycle = d.trackingCycle;
  if (d.rankOutThreshold !== undefined)
    set.rankOutThreshold = d.rankOutThreshold;
  if (d.autoTracking !== undefined) set.autoTracking = d.autoTracking;
  if (d.apiKey !== undefined) set.apiKey = d.apiKey;
  const [updated] = await db
    .update(nrankSettingsTable)
    .set(set)
    .where(eq(nrankSettingsTable.id, current.id))
    .returning();
  res.json(serializeSettings(updated!));
});

router.post("/nrank/reset", requireAuth, async (_req, res) => {
  await db.delete(nrankRankRecordsTable);
  await db.delete(nrankAutomationLogsTable);
  await db.delete(nrankProductsTable);
  await db.delete(nrankKeywordsTable);
  await db.delete(nrankSettingsTable);
  await seedNrankIfEmpty();
  res.json({ ok: true });
});

export default router;
