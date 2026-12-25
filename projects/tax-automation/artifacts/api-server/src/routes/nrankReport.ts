import { Router, type IRouter } from "express";
import {
  db,
  nrankKeywordsTable,
  nrankProductsTable,
  nrankRankRecordsTable,
} from "@workspace/db";
import { eq, and, gte, lte, asc } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { parseId } from "../lib/params";
import { dateMinusDays, isRanked } from "../lib/nrankEngine";

const router: IRouter = Router();

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

interface RowAgg {
  productId: number;
  productName: string;
  keyword: string;
  startRank: number | null;
  endRank: number | null;
  bestRank: number | null;
  rankChange: number;
  reviewIncrease: number;
  purchaseIncrease: number;
  targetRank: number;
  achieved: boolean;
}

router.get("/nrank/report", requireAuth, async (req, res) => {
  const days = (() => {
    const n = Number(req.query["days"]);
    return Number.isInteger(n) && n > 0 && n <= 365 ? n : 30;
  })();
  const keywordId = parseId(req.query["keywordId"]);

  // latest tracking date overall = toDate
  const allDates = await db
    .select({ d: nrankRankRecordsTable.trackingDate })
    .from(nrankRankRecordsTable);
  let toDate: string | null = null;
  for (const r of allDates) {
    if (toDate === null || r.d > toDate) toDate = r.d;
  }
  if (toDate === null) {
    res.json({
      days,
      fromDate: "",
      toDate: "",
      avgRank: null,
      bestRank: null,
      worstRank: null,
      rankImprovement: 0,
      totalReviewIncrease: 0,
      totalPurchaseIncrease: 0,
      goalAchievedCount: 0,
      summary: "추적 데이터가 아직 없습니다. 상품을 등록하고 순위 수집을 실행해 주세요.",
      rows: [],
    });
    return;
  }
  const fromDate = dateMinusDays(toDate, days - 1);

  const keywords = await db.select().from(nrankKeywordsTable);
  const targetByKeywordId = new Map(keywords.map((k) => [k.id, k.targetRank]));
  const nameByKeywordId = new Map(keywords.map((k) => [k.id, k.keyword]));

  const productConds = [];
  if (keywordId !== null)
    productConds.push(eq(nrankProductsTable.keywordId, keywordId));
  const products = await db
    .select()
    .from(nrankProductsTable)
    .where(productConds.length ? and(...productConds) : undefined)
    .orderBy(nrankProductsTable.id);

  const records = await db
    .select()
    .from(nrankRankRecordsTable)
    .where(
      and(
        gte(nrankRankRecordsTable.trackingDate, fromDate),
        lte(nrankRankRecordsTable.trackingDate, toDate),
      ),
    )
    .orderBy(asc(nrankRankRecordsTable.trackingDate), asc(nrankRankRecordsTable.id));

  const recByProduct = new Map<number, typeof records>();
  for (const r of records) {
    const list = recByProduct.get(r.productId) ?? [];
    list.push(r);
    recByProduct.set(r.productId, list);
  }

  const rows: RowAgg[] = [];
  let aggRankSum = 0;
  let aggRankN = 0;
  let aggBest: number | null = null;
  let aggWorst: number | null = null;
  let rankImprovement = 0;
  let totalReviewIncrease = 0;
  let totalPurchaseIncrease = 0;
  let goalAchievedCount = 0;

  for (const p of products) {
    const list = recByProduct.get(p.id) ?? [];
    if (list.length === 0) continue;
    const first = list[0]!;
    const last = list[list.length - 1]!;
    const targetRank = p.keywordId
      ? targetByKeywordId.get(p.keywordId) ?? 10
      : 10;
    const keyword = p.keywordId
      ? nameByKeywordId.get(p.keywordId) ?? p.baseKeyword
      : p.baseKeyword;

    let best: number | null = null;
    for (const r of list) {
      if (isRanked(r.currentRank)) {
        if (best === null || r.currentRank < best) best = r.currentRank;
        if (aggBest === null || r.currentRank < aggBest) aggBest = r.currentRank;
        if (aggWorst === null || r.currentRank > aggWorst)
          aggWorst = r.currentRank;
        aggRankSum += r.currentRank;
        aggRankN += 1;
      }
    }

    const startRank = first.currentRank;
    const endRank = last.currentRank;
    const rankChange =
      startRank !== null && endRank !== null ? startRank - endRank : 0;
    const reviewIncrease = last.reviewCount - first.reviewCount;
    const purchaseIncrease = last.purchaseCount - first.purchaseCount;
    const achieved = endRank !== null && endRank <= targetRank;

    rankImprovement += rankChange;
    totalReviewIncrease += reviewIncrease;
    totalPurchaseIncrease += purchaseIncrease;
    if (achieved) goalAchievedCount += 1;

    rows.push({
      productId: p.id,
      productName: p.productName,
      keyword,
      startRank,
      endRank,
      bestRank: best,
      rankChange,
      reviewIncrease,
      purchaseIncrease,
      targetRank,
      achieved,
    });
  }

  const avgRank = aggRankN ? round1(aggRankSum / aggRankN) : null;

  // auto marketing summary
  const best = [...rows].sort((a, b) => b.rankChange - a.rankChange)[0];
  const summaryParts: string[] = [];
  summaryParts.push(
    `${fromDate} ~ ${toDate} (${days}일간) ${rows.length}개 상품을 추적했습니다.`,
  );
  if (avgRank !== null) {
    summaryParts.push(`기간 평균 노출 순위는 ${avgRank}위입니다.`);
  }
  if (rankImprovement > 0) {
    summaryParts.push(
      `전체 상품의 순위가 합산 ${rankImprovement}계단 상승했습니다.`,
    );
  } else if (rankImprovement < 0) {
    summaryParts.push(
      `전체 상품의 순위가 합산 ${Math.abs(rankImprovement)}계단 하락했습니다. 키워드 노출 강화가 필요합니다.`,
    );
  } else {
    summaryParts.push("전체 순위는 큰 변동 없이 유지되었습니다.");
  }
  summaryParts.push(
    `리뷰는 ${totalReviewIncrease.toLocaleString("ko-KR")}건, 구매는 ${totalPurchaseIncrease.toLocaleString("ko-KR")}건 증가했습니다.`,
  );
  if (best && best.rankChange > 0) {
    summaryParts.push(
      `가장 큰 성과를 낸 상품은 '${best.productName}'(으)로 ${best.rankChange}계단 상승했습니다.`,
    );
  }
  summaryParts.push(
    `목표 순위를 달성한 상품은 ${goalAchievedCount}개입니다.`,
  );

  res.json({
    days,
    fromDate,
    toDate,
    avgRank,
    bestRank: aggBest,
    worstRank: aggWorst,
    rankImprovement,
    totalReviewIncrease,
    totalPurchaseIncrease,
    goalAchievedCount,
    summary: summaryParts.join(" "),
    rows,
  });
});

export default router;
