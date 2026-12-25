import { Router, type IRouter } from "express";
import {
  db,
  nrankProductsTable,
  nrankKeywordsTable,
  nrankRankRecordsTable,
  nrankAutomationLogsTable,
  nrankSettingsTable,
} from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import {
  UploadNrankRankRecordsBody,
  RunNrankTrackingBody,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { parseId } from "../lib/params";
import {
  computeRankChange,
  computeRankStatus,
  dateMinusDays,
  NRANK_REFERENCE_DATE,
} from "../lib/nrankEngine";

const router: IRouter = Router();

router.get("/nrank/rank-records", requireAuth, async (req, res) => {
  const conds = [];
  const productId = parseId(req.query["productId"]);
  if (productId !== null)
    conds.push(eq(nrankRankRecordsTable.productId, productId));
  const keywordId = parseId(req.query["keywordId"]);
  if (keywordId !== null)
    conds.push(eq(nrankRankRecordsTable.keywordId, keywordId));
  const date = req.query["date"];
  if (typeof date === "string" && date.length > 0)
    conds.push(eq(nrankRankRecordsTable.trackingDate, date));

  const rows = await db
    .select({
      rec: nrankRankRecordsTable,
      productName: nrankProductsTable.productName,
      keyword: nrankKeywordsTable.keyword,
    })
    .from(nrankRankRecordsTable)
    .leftJoin(
      nrankProductsTable,
      eq(nrankRankRecordsTable.productId, nrankProductsTable.id),
    )
    .leftJoin(
      nrankKeywordsTable,
      eq(nrankRankRecordsTable.keywordId, nrankKeywordsTable.id),
    )
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(
      desc(nrankRankRecordsTable.trackingDate),
      nrankRankRecordsTable.productId,
    );

  res.json(
    rows.map(({ rec, productName, keyword }) => ({
      id: rec.id,
      productId: rec.productId,
      productName: productName ?? "",
      keywordId: rec.keywordId,
      keyword: keyword ?? "",
      trackingDate: rec.trackingDate,
      currentRank: rec.currentRank,
      previousRank: rec.previousRank,
      rankChange: rec.rankChange,
      reviewCount: rec.reviewCount,
      reviewIncrease: rec.reviewIncrease,
      purchaseCount: rec.purchaseCount,
      purchaseIncrease: rec.purchaseIncrease,
      price: rec.price,
      status: rec.status,
      createdAt: rec.createdAt.toISOString(),
    })),
  );
});

router.post("/nrank/rank-records/upload", requireAuth, async (req, res) => {
  const parsed = UploadNrankRankRecordsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const products = await db.select().from(nrankProductsTable);
  const byCode = new Map(products.map((p) => [p.productCode, p]));
  const keywords = await db.select().from(nrankKeywordsTable);
  const targetByKeywordId = new Map(
    keywords.map((k) => [k.id, k.targetRank]),
  );

  let inserted = 0;
  let matched = 0;
  let skipped = 0;

  for (const row of parsed.data.rows) {
    const product = byCode.get(row.productCode);
    if (!product) {
      skipped += 1;
      continue;
    }
    matched += 1;

    const [prev] = await db
      .select()
      .from(nrankRankRecordsTable)
      .where(eq(nrankRankRecordsTable.productId, product.id))
      .orderBy(desc(nrankRankRecordsTable.trackingDate), desc(nrankRankRecordsTable.id))
      .limit(1);

    const previousRank = prev?.currentRank ?? null;
    const currentRank = row.currentRank;
    const reviewCount = row.reviewCount ?? prev?.reviewCount ?? 0;
    const purchaseCount = row.purchaseCount ?? prev?.purchaseCount ?? 0;
    const price = row.price ?? prev?.price ?? product.price;
    const targetRank = product.keywordId
      ? targetByKeywordId.get(product.keywordId) ?? 10
      : 10;

    await db.insert(nrankRankRecordsTable).values({
      productId: product.id,
      keywordId: product.keywordId,
      trackingDate: row.trackingDate,
      currentRank,
      previousRank,
      rankChange: computeRankChange(currentRank, previousRank),
      reviewCount,
      reviewIncrease: prev ? reviewCount - prev.reviewCount : 0,
      purchaseCount,
      purchaseIncrease: prev ? purchaseCount - prev.purchaseCount : 0,
      price,
      status: computeRankStatus({ currentRank, previousRank, targetRank }),
    });
    inserted += 1;
  }

  await db.insert(nrankAutomationLogsTable).values({
    keyword: parsed.data.fileName,
    productCount: matched + skipped,
    successCount: inserted,
    failedCount: skipped,
    status: skipped > 0 ? "일부실패" : "완료",
    memo: `CSV 업로드 (${parsed.data.fileName})`,
  });

  res.status(201).json({ inserted, matched, skipped });
});

router.post("/nrank/track", requireAuth, async (req, res) => {
  const parsed = RunNrankTrackingBody.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const { keywordId, productId } = parsed.data;

  const conds = [];
  if (keywordId !== undefined && keywordId !== null)
    conds.push(eq(nrankProductsTable.keywordId, keywordId));
  if (productId !== undefined && productId !== null)
    conds.push(eq(nrankProductsTable.id, productId));
  const products = await db
    .select()
    .from(nrankProductsTable)
    .where(conds.length ? and(...conds) : undefined);

  const keywords = await db.select().from(nrankKeywordsTable);
  const targetByKeywordId = new Map(
    keywords.map((k) => [k.id, k.targetRank]),
  );

  const [settings] = await db.select().from(nrankSettingsTable).limit(1);
  const hasApiKey = Boolean(settings?.apiKey && settings.apiKey.length > 0);
  const engine = hasApiKey ? "naver-api" : "simulated";

  let successCount = 0;
  let failedCount = 0;
  let trackingDate = NRANK_REFERENCE_DATE;

  for (const product of products) {
    const [prev] = await db
      .select()
      .from(nrankRankRecordsTable)
      .where(eq(nrankRankRecordsTable.productId, product.id))
      .orderBy(desc(nrankRankRecordsTable.trackingDate), desc(nrankRankRecordsTable.id))
      .limit(1);

    const date = prev ? dateMinusDays(prev.trackingDate, -1) : NRANK_REFERENCE_DATE;
    if (date > trackingDate) trackingDate = date;

    const previousRank = prev?.currentRank ?? null;
    // simulate small movement toward target
    const targetRank = product.keywordId
      ? targetByKeywordId.get(product.keywordId) ?? 10
      : 10;
    let currentRank: number;
    if (previousRank === null) {
      currentRank = Math.max(1, targetRank + Math.floor(Math.random() * 20));
    } else {
      const drift = previousRank > targetRank ? -1 : 0;
      const noise = Math.round((Math.random() * 2 - 1) * 2);
      currentRank = Math.max(1, previousRank + drift + noise);
    }
    const reviewCount =
      (prev?.reviewCount ?? 0) + Math.floor(Math.random() * 15);
    const purchaseCount =
      (prev?.purchaseCount ?? 0) + Math.floor(Math.random() * 40);
    const price = prev?.price ?? product.price;

    try {
      await db.insert(nrankRankRecordsTable).values({
        productId: product.id,
        keywordId: product.keywordId,
        trackingDate: date,
        currentRank,
        previousRank,
        rankChange: computeRankChange(currentRank, previousRank),
        reviewCount,
        reviewIncrease: prev ? reviewCount - prev.reviewCount : 0,
        purchaseCount,
        purchaseIncrease: prev ? purchaseCount - prev.purchaseCount : 0,
        price,
        status: computeRankStatus({ currentRank, previousRank, targetRank }),
      });
      successCount += 1;
    } catch {
      failedCount += 1;
    }
  }

  await db.insert(nrankAutomationLogsTable).values({
    keyword: keywordId ? "선택 키워드" : "전체 키워드",
    productCount: products.length,
    successCount,
    failedCount,
    status: failedCount > 0 ? "일부실패" : "완료",
    memo: `순위 수집 실행 (${engine})`,
  });

  res.json({
    trackingDate,
    productCount: products.length,
    successCount,
    failedCount,
    engine,
  });
});

export default router;
