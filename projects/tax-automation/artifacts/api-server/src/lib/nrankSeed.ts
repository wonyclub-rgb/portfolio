import { db } from "@workspace/db";
import {
  nrankKeywordsTable,
  nrankProductsTable,
  nrankRankRecordsTable,
  nrankAutomationLogsTable,
  nrankSettingsTable,
} from "@workspace/db";
import { logger } from "./logger";
import {
  NRANK_REFERENCE_DATE,
  computeRankChange,
  computeRankStatus,
  dateMinusDays,
} from "./nrankEngine";

const DAYS = 30;

interface SeedKeyword {
  keyword: string;
  category: string;
  targetRank: number;
  memo: string;
}

interface SeedProduct {
  keywordIndex: number;
  productName: string;
  sellerName: string;
  productCode: string;
  price: number;
  startRank: number;
  endRank: number;
  reviewBase: number;
  reviewDaily: number;
  purchaseBase: number;
  purchaseDaily: number;
  memo: string;
}

const KEYWORDS: SeedKeyword[] = [
  { keyword: "무선이어폰", category: "전자기기", targetRank: 5, memo: "주력 카테고리" },
  { keyword: "캠핑의자", category: "캠핑/레저", targetRank: 10, memo: "" },
  { keyword: "강아지사료", category: "반려동물", targetRank: 8, memo: "재구매율 높음" },
  { keyword: "비타민C", category: "건강식품", targetRank: 5, memo: "" },
  { keyword: "텀블러", category: "주방용품", targetRank: 10, memo: "" },
  { keyword: "요가매트", category: "스포츠", targetRank: 7, memo: "" },
  { keyword: "핸드크림", category: "뷰티", targetRank: 5, memo: "시즌 상품" },
  { keyword: "블루투스키보드", category: "컴퓨터", targetRank: 10, memo: "" },
];

const PRODUCTS: SeedProduct[] = [
  { keywordIndex: 0, productName: "사운드코어 무선이어폰 P40", sellerName: "앤커공식스토어", productCode: "NV1001", price: 79000, startRank: 28, endRank: 4, reviewBase: 1200, reviewDaily: 18, purchaseBase: 8000, purchaseDaily: 60, memo: "" },
  { keywordIndex: 0, productName: "버즈프로 블루투스이어폰", sellerName: "디지털마트", productCode: "NV1002", price: 65000, startRank: 15, endRank: 9, reviewBase: 800, reviewDaily: 10, purchaseBase: 5000, purchaseDaily: 35, memo: "" },
  { keywordIndex: 0, productName: "큐어유 노이즈캔슬링 이어폰", sellerName: "큐어유", productCode: "NV1003", price: 42000, startRank: 60, endRank: 45, reviewBase: 300, reviewDaily: 5, purchaseBase: 1500, purchaseDaily: 12, memo: "신규 입점" },
  { keywordIndex: 1, productName: "헬리녹스 체어원", sellerName: "헬리녹스", productCode: "NV2001", price: 119000, startRank: 12, endRank: 6, reviewBase: 2200, reviewDaily: 14, purchaseBase: 9000, purchaseDaily: 40, memo: "" },
  { keywordIndex: 1, productName: "코베아 릴렉스체어", sellerName: "코베아몰", productCode: "NV2002", price: 89000, startRank: 40, endRank: 11, reviewBase: 700, reviewDaily: 9, purchaseBase: 3000, purchaseDaily: 22, memo: "" },
  { keywordIndex: 1, productName: "네이처하이크 폴딩체어", sellerName: "캠핑맘", productCode: "NV2003", price: 39000, startRank: 70, endRank: 25, reviewBase: 450, reviewDaily: 8, purchaseBase: 1800, purchaseDaily: 15, memo: "" },
  { keywordIndex: 2, productName: "오리젠 오리지널 사료 2kg", sellerName: "펫프렌즈", productCode: "NV3001", price: 38000, startRank: 9, endRank: 3, reviewBase: 3100, reviewDaily: 20, purchaseBase: 12000, purchaseDaily: 70, memo: "베스트셀러" },
  { keywordIndex: 2, productName: "로얄캐닌 미니 어덜트", sellerName: "로얄펫", productCode: "NV3002", price: 29000, startRank: 22, endRank: 14, reviewBase: 1500, reviewDaily: 12, purchaseBase: 6000, purchaseDaily: 30, memo: "" },
  { keywordIndex: 2, productName: "지위픽 에어드라이 사료", sellerName: "멍냥마트", productCode: "NV3003", price: 56000, startRank: 50, endRank: 35, reviewBase: 600, reviewDaily: 6, purchaseBase: 2200, purchaseDaily: 14, memo: "" },
  { keywordIndex: 3, productName: "고려은단 비타민C 1000", sellerName: "고려은단", productCode: "NV4001", price: 21900, startRank: 7, endRank: 2, reviewBase: 5200, reviewDaily: 30, purchaseBase: 20000, purchaseDaily: 90, memo: "최상위 노출" },
  { keywordIndex: 3, productName: "솔가 비타민C 1000mg", sellerName: "아이허브샵", productCode: "NV4002", price: 34000, startRank: 18, endRank: 8, reviewBase: 1900, reviewDaily: 14, purchaseBase: 7000, purchaseDaily: 35, memo: "" },
  { keywordIndex: 3, productName: "내추럴플러스 비타민C", sellerName: "헬스플러스", productCode: "NV4003", price: 15900, startRank: 45, endRank: 30, reviewBase: 700, reviewDaily: 7, purchaseBase: 2500, purchaseDaily: 16, memo: "" },
  { keywordIndex: 4, productName: "스탠리 퀜처 H2.0 940ml", sellerName: "스탠리코리아", productCode: "NV5001", price: 49000, startRank: 16, endRank: 5, reviewBase: 2800, reviewDaily: 22, purchaseBase: 11000, purchaseDaily: 55, memo: "품절 임박" },
  { keywordIndex: 4, productName: "스타벅스 SS 텀블러", sellerName: "스타벅스몰", productCode: "NV5002", price: 32000, startRank: 30, endRank: 13, reviewBase: 1100, reviewDaily: 10, purchaseBase: 4500, purchaseDaily: 25, memo: "" },
  { keywordIndex: 4, productName: "써모스 진공 텀블러 500ml", sellerName: "써모스공식", productCode: "NV5003", price: 28000, startRank: 65, endRank: 40, reviewBase: 500, reviewDaily: 6, purchaseBase: 2000, purchaseDaily: 13, memo: "" },
  { keywordIndex: 5, productName: "리복 요가매트 7mm", sellerName: "리복스포츠", productCode: "NV6001", price: 35000, startRank: 11, endRank: 4, reviewBase: 1600, reviewDaily: 13, purchaseBase: 6500, purchaseDaily: 30, memo: "" },
  { keywordIndex: 5, productName: "매트랩 NBR 요가매트", sellerName: "매트랩", productCode: "NV6002", price: 18000, startRank: 25, endRank: 9, reviewBase: 900, reviewDaily: 9, purchaseBase: 3500, purchaseDaily: 20, memo: "" },
  { keywordIndex: 5, productName: "맨두카 프로 요가매트", sellerName: "요가일상", productCode: "NV6003", price: 98000, startRank: 80, endRank: 55, reviewBase: 400, reviewDaily: 4, purchaseBase: 1200, purchaseDaily: 8, memo: "" },
  { keywordIndex: 6, productName: "록시땅 시어버터 핸드크림", sellerName: "록시땅공식", productCode: "NV7001", price: 23000, startRank: 8, endRank: 3, reviewBase: 4100, reviewDaily: 24, purchaseBase: 16000, purchaseDaily: 75, memo: "선물 수요 증가" },
  { keywordIndex: 6, productName: "이솝 레저렉션 핸드밤", sellerName: "이솝코리아", productCode: "NV7002", price: 41000, startRank: 19, endRank: 7, reviewBase: 1700, reviewDaily: 13, purchaseBase: 6800, purchaseDaily: 33, memo: "" },
  { keywordIndex: 6, productName: "아토팜 판테놀 핸드크림", sellerName: "아토팜몰", productCode: "NV7003", price: 12000, startRank: 55, endRank: 38, reviewBase: 600, reviewDaily: 6, purchaseBase: 2300, purchaseDaily: 15, memo: "" },
  { keywordIndex: 7, productName: "로지텍 K380 키보드", sellerName: "로지텍코리아", productCode: "NV8001", price: 39000, startRank: 14, endRank: 6, reviewBase: 2400, reviewDaily: 18, purchaseBase: 9500, purchaseDaily: 45, memo: "" },
  { keywordIndex: 7, productName: "앱코 블루투스 기계식", sellerName: "앱코몰", productCode: "NV8002", price: 59000, startRank: 35, endRank: 16, reviewBase: 800, reviewDaily: 8, purchaseBase: 3200, purchaseDaily: 20, memo: "" },
  { keywordIndex: 7, productName: "키크론 K3 로우프로파일", sellerName: "키보드랩", productCode: "NV8003", price: 89000, startRank: 120, endRank: 60, reviewBase: 350, reviewDaily: 5, purchaseBase: 1100, purchaseDaily: 9, memo: "광고 집행 시작" },
];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function seedNrankIfEmpty(): Promise<void> {
  const existing = await db.select().from(nrankKeywordsTable).limit(1);
  if (existing.length > 0) return;

  logger.info("Seeding N-Rank sample data...");

  await db.insert(nrankSettingsTable).values({});

  // keywords
  const keywordIds: number[] = [];
  for (const k of KEYWORDS) {
    const [row] = await db
      .insert(nrankKeywordsTable)
      .values({
        keyword: k.keyword,
        category: k.category,
        targetRank: k.targetRank,
        trackingCycle: "매일",
        memo: k.memo,
      })
      .returning();
    keywordIds.push(row!.id);
  }

  // dates oldest -> newest
  const dates: string[] = [];
  for (let i = DAYS - 1; i >= 0; i--) {
    dates.push(dateMinusDays(NRANK_REFERENCE_DATE, i));
  }

  type RankRow = typeof nrankRankRecordsTable.$inferInsert;
  const allRecords: RankRow[] = [];

  for (let pi = 0; pi < PRODUCTS.length; pi++) {
    const p = PRODUCTS[pi]!;
    const kw = KEYWORDS[p.keywordIndex]!;
    const keywordId = keywordIds[p.keywordIndex]!;
    const rng = mulberry32(pi * 101 + 7);

    const registeredDate = dateMinusDays(NRANK_REFERENCE_DATE, 45 + pi);

    const [product] = await db
      .insert(nrankProductsTable)
      .values({
        productName: p.productName,
        sellerName: p.sellerName,
        productUrl: `https://shopping.naver.com/product/${p.productCode}`,
        productCode: p.productCode,
        category: kw.category,
        baseKeyword: kw.keyword,
        keywordId,
        price: p.price,
        registeredDate,
        memo: p.memo,
      })
      .returning();

    let prevRank: number | null = null;
    let reviewCount = p.reviewBase;
    let purchaseCount = p.purchaseBase;
    let prevReview: number | null = null;
    let prevPurchase: number | null = null;

    for (let d = 0; d < DAYS; d++) {
      const t = d / (DAYS - 1);
      const baseRank = Math.round(p.startRank + (p.endRank - p.startRank) * t);
      const noise = Math.round((rng() * 2 - 1) * 2);
      const currentRank = Math.max(1, baseRank + noise);

      if (d > 0) {
        reviewCount += Math.round(p.reviewDaily * (0.6 + rng() * 0.9));
        purchaseCount += Math.round(p.purchaseDaily * (0.6 + rng() * 0.9));
      }

      // a couple of products drop price in the final week
      let price = p.price;
      if (pi % 5 === 0 && d >= DAYS - 7) {
        price = Math.round((p.price * 0.9) / 100) * 100;
      }

      const reviewIncrease = prevReview === null ? 0 : reviewCount - prevReview;
      const purchaseIncrease =
        prevPurchase === null ? 0 : purchaseCount - prevPurchase;
      const rankChange = computeRankChange(currentRank, prevRank);
      const status = computeRankStatus({
        currentRank,
        previousRank: prevRank,
        targetRank: kw.targetRank,
      });

      allRecords.push({
        productId: product!.id,
        keywordId,
        trackingDate: dates[d]!,
        currentRank,
        previousRank: prevRank,
        rankChange,
        reviewCount,
        reviewIncrease,
        purchaseCount,
        purchaseIncrease,
        price,
        status,
      });

      prevRank = currentRank;
      prevReview = reviewCount;
      prevPurchase = purchaseCount;
    }
  }

  // insert rank records in chunks
  for (let i = 0; i < allRecords.length; i += 200) {
    await db.insert(nrankRankRecordsTable).values(allRecords.slice(i, i + 200));
  }

  // automation logs (every ~3 days)
  for (let d = DAYS - 1; d >= 0; d -= 3) {
    const dateStr = dates[d]!;
    const executedAt = new Date(`${dateStr}T09:00:00Z`);
    const failed = d % 9 === 0 ? 1 : 0;
    await db.insert(nrankAutomationLogsTable).values({
      executedAt,
      keyword: "전체 키워드",
      productCount: PRODUCTS.length,
      successCount: PRODUCTS.length - failed,
      failedCount: failed,
      status: failed > 0 ? "일부실패" : "완료",
      memo: failed > 0 ? "일부 상품 수집 실패 (재시도 권장)" : "정상 수집 완료",
    });
  }

  logger.info("N-Rank sample data seeded.");
}
