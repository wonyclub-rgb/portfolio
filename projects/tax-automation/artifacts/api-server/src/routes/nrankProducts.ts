import { Router, type IRouter } from "express";
import {
  db,
  nrankProductsTable,
  nrankKeywordsTable,
  nrankRankRecordsTable,
} from "@workspace/db";
import { eq, and, asc } from "drizzle-orm";
import {
  CreateNrankProductBody,
  UpdateNrankProductBody,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { parseId } from "../lib/params";
import { latestRecordsFor, serializeProduct } from "../lib/nrankData";
import { isRanked } from "../lib/nrankEngine";

const router: IRouter = Router();

async function resolveKeywordId(
  keywordId: number | null | undefined,
  baseKeyword: string,
): Promise<number | null> {
  if (keywordId !== undefined && keywordId !== null) return keywordId;
  const [match] = await db
    .select()
    .from(nrankKeywordsTable)
    .where(eq(nrankKeywordsTable.keyword, baseKeyword));
  return match ? match.id : null;
}

router.get("/nrank/products", requireAuth, async (req, res) => {
  const conds = [];
  const keywordId = parseId(req.query["keywordId"]);
  if (keywordId !== null)
    conds.push(eq(nrankProductsTable.keywordId, keywordId));
  const category = req.query["category"];
  if (typeof category === "string" && category.length > 0)
    conds.push(eq(nrankProductsTable.category, category));

  const rows = await db
    .select()
    .from(nrankProductsTable)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(nrankProductsTable.id);
  const latest = await latestRecordsFor(rows.map((r) => r.id));
  res.json(rows.map((p) => serializeProduct(p, latest.get(p.id))));
});

router.post("/nrank/products", requireAuth, async (req, res) => {
  const parsed = CreateNrankProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const d = parsed.data;
  const keywordId = await resolveKeywordId(d.keywordId, d.baseKeyword);
  const values: typeof nrankProductsTable.$inferInsert = {
    productName: d.productName,
    sellerName: d.sellerName ?? "",
    productUrl: d.productUrl ?? "",
    productCode: d.productCode ?? "",
    category: d.category ?? "",
    baseKeyword: d.baseKeyword,
    keywordId,
    price: d.price ?? 0,
    memo: d.memo ?? "",
  };
  if (d.registeredDate) values.registeredDate = d.registeredDate;
  const [row] = await db
    .insert(nrankProductsTable)
    .values(values)
    .returning();
  res.status(201).json(serializeProduct(row!, undefined));
});

router.get("/nrank/products/:id", requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "잘못된 ID입니다." });
    return;
  }
  const [row] = await db
    .select()
    .from(nrankProductsTable)
    .where(eq(nrankProductsTable.id, id));
  if (!row) {
    res.status(404).json({ error: "상품을 찾을 수 없습니다." });
    return;
  }
  const latest = await latestRecordsFor([id]);
  res.json(serializeProduct(row, latest.get(id)));
});

router.put("/nrank/products/:id", requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "잘못된 ID입니다." });
    return;
  }
  const parsed = UpdateNrankProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const d = parsed.data;
  const set: Partial<typeof nrankProductsTable.$inferInsert> = {};
  if (d.productName !== undefined) set.productName = d.productName;
  if (d.sellerName !== undefined) set.sellerName = d.sellerName;
  if (d.productUrl !== undefined) set.productUrl = d.productUrl;
  if (d.productCode !== undefined) set.productCode = d.productCode;
  if (d.category !== undefined) set.category = d.category;
  if (d.baseKeyword !== undefined) set.baseKeyword = d.baseKeyword;
  if (d.price !== undefined) set.price = d.price;
  if (d.memo !== undefined) set.memo = d.memo;
  if (d.registeredDate !== undefined) set.registeredDate = d.registeredDate;
  if (d.keywordId !== undefined) {
    set.keywordId = d.keywordId;
  } else if (d.baseKeyword !== undefined) {
    set.keywordId = await resolveKeywordId(null, d.baseKeyword);
  }
  const [row] = await db
    .update(nrankProductsTable)
    .set(set)
    .where(eq(nrankProductsTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "상품을 찾을 수 없습니다." });
    return;
  }
  const latest = await latestRecordsFor([id]);
  res.json(serializeProduct(row, latest.get(id)));
});

router.delete("/nrank/products/:id", requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "잘못된 ID입니다." });
    return;
  }
  await db
    .delete(nrankRankRecordsTable)
    .where(eq(nrankRankRecordsTable.productId, id));
  await db.delete(nrankProductsTable).where(eq(nrankProductsTable.id, id));
  res.json({ ok: true });
});

router.get("/nrank/products/:id/detail", requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "잘못된 ID입니다." });
    return;
  }
  const [product] = await db
    .select()
    .from(nrankProductsTable)
    .where(eq(nrankProductsTable.id, id));
  if (!product) {
    res.status(404).json({ error: "상품을 찾을 수 없습니다." });
    return;
  }
  const records = await db
    .select()
    .from(nrankRankRecordsTable)
    .where(eq(nrankRankRecordsTable.productId, id))
    .orderBy(asc(nrankRankRecordsTable.trackingDate), asc(nrankRankRecordsTable.id));

  const latest = records.length ? records[records.length - 1] : undefined;

  let bestRank: number | null = null;
  let worstRank: number | null = null;
  let rankSum = 0;
  let rankN = 0;
  let totalReviewIncrease = 0;
  let totalPurchaseIncrease = 0;
  for (const r of records) {
    if (isRanked(r.currentRank)) {
      if (bestRank === null || r.currentRank < bestRank) bestRank = r.currentRank;
      if (worstRank === null || r.currentRank > worstRank) worstRank = r.currentRank;
      rankSum += r.currentRank;
      rankN += 1;
    }
    totalReviewIncrease += r.reviewIncrease;
    totalPurchaseIncrease += r.purchaseIncrease;
  }

  let keyword: typeof nrankKeywordsTable.$inferSelect | undefined;
  if (product.keywordId !== null) {
    [keyword] = await db
      .select()
      .from(nrankKeywordsTable)
      .where(eq(nrankKeywordsTable.id, product.keywordId));
  }
  const targetRank = keyword?.targetRank ?? 10;
  const currentRank = latest?.currentRank ?? null;

  res.json({
    product: serializeProduct(product, latest),
    bestRank,
    worstRank,
    avgRank: rankN ? Math.round((rankSum / rankN) * 10) / 10 : null,
    totalReviewIncrease,
    totalPurchaseIncrease,
    rankHistory: records.map((r) => ({
      date: r.trackingDate,
      rank: r.currentRank,
    })),
    reviewHistory: records.map((r) => ({
      date: r.trackingDate,
      value: r.reviewCount,
    })),
    purchaseHistory: records.map((r) => ({
      date: r.trackingDate,
      value: r.purchaseCount,
    })),
    priceHistory: records.map((r) => ({
      date: r.trackingDate,
      value: r.price,
    })),
    keywordRankings: [
      {
        keyword: product.baseKeyword,
        currentRank,
        targetRank,
        achieved: currentRank !== null && currentRank <= targetRank,
      },
    ],
  });
});

export default router;
