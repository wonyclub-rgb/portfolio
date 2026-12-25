import { Router, type IRouter } from "express";
import {
  db,
  nrankKeywordsTable,
  nrankProductsTable,
  nrankRankRecordsTable,
} from "@workspace/db";
import { requireAuth } from "../lib/auth";
import { latestRecordsFor } from "../lib/nrankData";
import { isRanked } from "../lib/nrankEngine";

const router: IRouter = Router();

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

router.get("/nrank/dashboard/summary", requireAuth, async (_req, res) => {
  const keywords = await db.select().from(nrankKeywordsTable);
  const products = await db.select().from(nrankProductsTable);
  const latest = await latestRecordsFor(products.map((p) => p.id));

  let latestDate: string | null = null;
  for (const r of latest.values()) {
    if (latestDate === null || r.trackingDate > latestDate)
      latestDate = r.trackingDate;
  }

  let rankUpCount = 0;
  let rankDownCount = 0;
  let maintainCount = 0;
  let goalAchievedCount = 0;
  let top10Count = 0;
  let reviewIncreaseCount = 0;
  let purchaseIncreaseCount = 0;
  let trackedTodayCount = 0;
  let rankSum = 0;
  let rankN = 0;

  for (const p of products) {
    const r = latest.get(p.id);
    if (!r) continue;
    if (r.status === "상승") rankUpCount += 1;
    else if (r.status === "하락") rankDownCount += 1;
    else if (r.status === "유지") maintainCount += 1;
    if (r.status === "목표달성") goalAchievedCount += 1;
    if (isRanked(r.currentRank) && r.currentRank <= 10) top10Count += 1;
    if (isRanked(r.currentRank)) {
      rankSum += r.currentRank;
      rankN += 1;
    }
    if (latestDate !== null && r.trackingDate === latestDate) {
      trackedTodayCount += 1;
      reviewIncreaseCount += r.reviewIncrease;
      purchaseIncreaseCount += r.purchaseIncrease;
    }
  }

  res.json({
    keywordCount: keywords.length,
    productCount: products.length,
    trackedTodayCount,
    rankUpCount,
    rankDownCount,
    maintainCount,
    reviewIncreaseCount,
    purchaseIncreaseCount,
    goalAchievedCount,
    top10Count,
    avgRank: rankN ? round1(rankSum / rankN) : null,
    lastTrackedAt: latestDate,
  });
});

router.get("/nrank/dashboard/avg-rank-trend", requireAuth, async (_req, res) => {
  const rows = await db.select().from(nrankRankRecordsTable);
  const byDate = new Map<string, { sum: number; n: number }>();
  for (const r of rows) {
    if (!isRanked(r.currentRank)) continue;
    const e = byDate.get(r.trackingDate) ?? { sum: 0, n: 0 };
    e.sum += r.currentRank;
    e.n += 1;
    byDate.set(r.trackingDate, e);
  }
  const points = [...byDate.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([date, e]) => ({ date, avgRank: round1(e.sum / e.n) }));
  res.json(points);
});

router.get("/nrank/dashboard/keyword-top10", requireAuth, async (_req, res) => {
  const keywords = await db.select().from(nrankKeywordsTable);
  const products = await db.select().from(nrankProductsTable);
  const latest = await latestRecordsFor(products.map((p) => p.id));

  const points = keywords.map((k) => {
    const kwProducts = products.filter((p) => p.keywordId === k.id);
    let top10 = 0;
    for (const p of kwProducts) {
      const r = latest.get(p.id);
      if (r && isRanked(r.currentRank) && r.currentRank <= 10) top10 += 1;
    }
    return {
      keyword: k.keyword,
      top10Count: top10,
      productCount: kwProducts.length,
    };
  });
  res.json(points);
});

router.get("/nrank/dashboard/review-trend", requireAuth, async (_req, res) => {
  const rows = await db.select().from(nrankRankRecordsTable);
  const byDate = new Map<string, number>();
  for (const r of rows) {
    byDate.set(r.trackingDate, (byDate.get(r.trackingDate) ?? 0) + r.reviewCount);
  }
  const points = [...byDate.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([date, value]) => ({ date, value }));
  res.json(points);
});

router.get("/nrank/dashboard/purchase-trend", requireAuth, async (_req, res) => {
  const rows = await db.select().from(nrankRankRecordsTable);
  const byDate = new Map<string, number>();
  for (const r of rows) {
    byDate.set(
      r.trackingDate,
      (byDate.get(r.trackingDate) ?? 0) + r.purchaseCount,
    );
  }
  const points = [...byDate.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([date, value]) => ({ date, value }));
  res.json(points);
});

router.get(
  "/nrank/dashboard/rank-change-ratio",
  requireAuth,
  async (_req, res) => {
    const products = await db.select().from(nrankProductsTable);
    const latest = await latestRecordsFor(products.map((p) => p.id));
    const counts = new Map<string, number>();
    for (const r of latest.values()) {
      const s = r.status || "순위권외";
      counts.set(s, (counts.get(s) ?? 0) + 1);
    }
    const order = ["상승", "하락", "유지", "목표달성", "신규진입", "순위권외"];
    const points = order
      .filter((s) => counts.has(s))
      .map((status) => ({ status, count: counts.get(status)! }));
    res.json(points);
  },
);

export default router;
