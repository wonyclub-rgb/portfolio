import { Router, type IRouter } from "express";
import {
  db,
  nrankKeywordsTable,
  nrankProductsTable,
  nrankRankRecordsTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateNrankKeywordBody,
  UpdateNrankKeywordBody,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { parseId } from "../lib/params";

const router: IRouter = Router();

type KeywordRow = typeof nrankKeywordsTable.$inferSelect;

function serialize(k: KeywordRow, productCount: number) {
  return {
    id: k.id,
    keyword: k.keyword,
    category: k.category,
    targetRank: k.targetRank,
    trackingCycle: k.trackingCycle,
    memo: k.memo,
    createdAt: k.createdAt.toISOString(),
    productCount,
  };
}

async function productCounts(): Promise<Map<number, number>> {
  const products = await db
    .select({ keywordId: nrankProductsTable.keywordId })
    .from(nrankProductsTable);
  const map = new Map<number, number>();
  for (const p of products) {
    if (p.keywordId === null) continue;
    map.set(p.keywordId, (map.get(p.keywordId) ?? 0) + 1);
  }
  return map;
}

router.get("/nrank/keywords", requireAuth, async (_req, res) => {
  const rows = await db
    .select()
    .from(nrankKeywordsTable)
    .orderBy(nrankKeywordsTable.id);
  const counts = await productCounts();
  res.json(rows.map((k) => serialize(k, counts.get(k.id) ?? 0)));
});

router.post("/nrank/keywords", requireAuth, async (req, res) => {
  const parsed = CreateNrankKeywordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const d = parsed.data;
  const [row] = await db
    .insert(nrankKeywordsTable)
    .values({
      keyword: d.keyword,
      category: d.category ?? "",
      targetRank: d.targetRank ?? 10,
      trackingCycle: d.trackingCycle ?? "매일",
      memo: d.memo ?? "",
    })
    .returning();
  res.status(201).json(serialize(row!, 0));
});

router.put("/nrank/keywords/:id", requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "잘못된 ID입니다." });
    return;
  }
  const parsed = UpdateNrankKeywordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const d = parsed.data;
  const set: Partial<typeof nrankKeywordsTable.$inferInsert> = {};
  if (d.keyword !== undefined) set.keyword = d.keyword;
  if (d.category !== undefined) set.category = d.category;
  if (d.targetRank !== undefined) set.targetRank = d.targetRank;
  if (d.trackingCycle !== undefined) set.trackingCycle = d.trackingCycle;
  if (d.memo !== undefined) set.memo = d.memo;
  const [row] = await db
    .update(nrankKeywordsTable)
    .set(set)
    .where(eq(nrankKeywordsTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "키워드를 찾을 수 없습니다." });
    return;
  }
  const counts = await productCounts();
  res.json(serialize(row, counts.get(row.id) ?? 0));
});

router.delete("/nrank/keywords/:id", requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "잘못된 ID입니다." });
    return;
  }
  // detach products and clean up their records' keyword reference
  await db
    .update(nrankProductsTable)
    .set({ keywordId: null })
    .where(eq(nrankProductsTable.keywordId, id));
  await db
    .delete(nrankRankRecordsTable)
    .where(eq(nrankRankRecordsTable.keywordId, id));
  await db.delete(nrankKeywordsTable).where(eq(nrankKeywordsTable.id, id));
  res.json({ ok: true });
});

export default router;
