import { db } from "@workspace/db";
import {
  customersTable,
  transactionsTable,
  journalEntriesTable,
  historyTable,
  rulesTable,
  settingsTable,
  type Rule,
} from "@workspace/db";
import { BASE_RULES, computeJournal } from "./journalEngine";
import { logger } from "./logger";

interface SeedTx {
  merchant: string;
  amount: number;
  vat: number;
  card: string;
  cardUser: string;
  memo: string;
  txDate: string;
}

function tx(
  txDate: string,
  merchant: string,
  amount: number,
  vat: number,
  card: string,
  cardUser: string,
  memo: string,
): SeedTx {
  return { txDate, merchant, amount, vat, card, cardUser, memo };
}

// 고객사별 샘플 카드사용내역 (30건 이상)
const SAMPLE_TX: Record<string, SeedTx[]> = {
  "샘플소프트": [
    tx("2026-05-01", "쿠팡", 120000, 10909, "신한카드", "김대표", "사무용품"),
    tx("2026-05-02", "스타벅스", 18500, 1681, "국민카드", "이과장", "미팅"),
    tx("2026-05-03", "SK주유소", 85000, 7727, "현대카드", "박부장", "차량유류"),
    tx("2026-05-04", "네이버클라우드", 330000, 30000, "신한카드", "김대표", "서버비"),
    tx("2026-05-05", "배달의민족", 62000, 5636, "국민카드", "이과장", "야근식대"),
    tx("2026-05-08", "카페24", 55000, 5000, "신한카드", "김대표", "호스팅"),
    tx("2026-05-12", "SKT", 78000, 7090, "현대카드", "박부장", "통신요금"),
    tx("2026-05-15", "다이소", 23000, 2090, "국민카드", "이과장", "비품"),
    tx("2026-04-04", "네이버클라우드", 330000, 30000, "신한카드", "김대표", "서버비"),
    tx("2026-04-12", "SKT", 78000, 7090, "현대카드", "박부장", "통신요금"),
    tx("2026-04-20", "구글애즈", 250000, 22727, "신한카드", "김대표", "온라인광고"),
    tx("2026-03-04", "네이버클라우드", 330000, 30000, "신한카드", "김대표", "서버비"),
  ],
  "샘플마케팅": [
    tx("2026-05-02", "KTX", 47000, 4272, "삼성카드", "최팀장", "출장"),
    tx("2026-05-06", "오피스디포", 96000, 8727, "삼성카드", "최팀장", "사무용품"),
    tx("2026-05-09", "택시", 13200, 1200, "삼성카드", "정사원", "야근귀가"),
    tx("2026-05-11", "메타광고", 410000, 37272, "삼성카드", "최팀장", "SNS광고"),
    tx("2026-05-14", "스타벅스", 21000, 1909, "삼성카드", "정사원", "거래처미팅"),
    tx("2026-05-18", "KT", 66000, 6000, "삼성카드", "최팀장", "인터넷"),
    tx("2026-04-11", "메타광고", 380000, 34545, "삼성카드", "최팀장", "SNS광고"),
    tx("2026-04-18", "KT", 66000, 6000, "삼성카드", "최팀장", "인터넷"),
    tx("2026-03-18", "KT", 66000, 6000, "삼성카드", "최팀장", "인터넷"),
  ],
  "샘플전자": [
    tx("2026-05-03", "AWS", 540000, 49090, "롯데카드", "한이사", "클라우드"),
    tx("2026-05-07", "GS칼텍스주유소", 92000, 8363, "롯데카드", "오과장", "차량유류"),
    tx("2026-05-10", "특허법인", 1100000, 100000, "롯데카드", "한이사", "자문"),
    tx("2026-05-13", "쿠팡", 78000, 7090, "롯데카드", "오과장", "소모품"),
    tx("2026-05-17", "한국전력", 320000, 29090, "롯데카드", "한이사", "전기요금"),
    tx("2026-04-03", "AWS", 510000, 46363, "롯데카드", "한이사", "클라우드"),
    tx("2026-04-17", "한국전력", 310000, 28181, "롯데카드", "한이사", "전기요금"),
    tx("2026-03-03", "AWS", 498000, 45272, "롯데카드", "한이사", "클라우드"),
  ],
  "샘플의원": [
    tx("2026-05-04", "온누리약국", 45000, 4090, "하나카드", "원장", "의약품"),
    tx("2026-05-06", "다나의료기", 230000, 20909, "하나카드", "원장", "의료소모품"),
    tx("2026-05-09", "스타벅스", 16500, 1500, "하나카드", "실장", "직원간식"),
    tx("2026-05-12", "LGU+", 54000, 4909, "하나카드", "원장", "통신요금"),
    tx("2026-05-16", "세무사사무소", 220000, 20000, "하나카드", "원장", "기장료"),
    tx("2026-04-12", "LGU+", 54000, 4909, "하나카드", "원장", "통신요금"),
    tx("2026-03-12", "LGU+", 54000, 4909, "하나카드", "원장", "통신요금"),
  ],
};

const CUSTOMERS = [
  {
    name: "샘플소프트",
    businessNumber: "000-00-00000",
    ceo: "김대표",
    industry: "소프트웨어 개발",
    manager: "이세무",
    contact: "02-0000-1234",
    memo: "본사 고객, 매월 정기 기장",
  },
  {
    name: "샘플마케팅",
    businessNumber: "000-00-00000",
    ceo: "최대표",
    industry: "마케팅 대행",
    manager: "박세무",
    contact: "02-0000-5678",
    memo: "광고비 비중 높음",
  },
  {
    name: "샘플전자",
    businessNumber: "000-00-00000",
    ceo: "한대표",
    industry: "전자부품 제조",
    manager: "이세무",
    contact: "02-0000-2211",
    memo: "수출 기업, 클라우드 비용 다수",
  },
  {
    name: "샘플의원",
    businessNumber: "000-00-00000",
    ceo: "정원장",
    industry: "의료업",
    manager: "박세무",
    contact: "02-0000-7788",
    memo: "병의원 고객",
  },
];

export async function seedIfEmpty(): Promise<void> {
  const existing = await db.select().from(customersTable).limit(1);
  if (existing.length > 0) {
    return;
  }

  logger.info("Seeding sample data...");

  // settings
  await db.insert(settingsTable).values({});

  // rules
  await db.insert(rulesTable).values(
    BASE_RULES.map((r) => ({
      keyword: r.keyword,
      account: r.account,
      debitAccount: r.account,
    })),
  );
  const rules = (await db.select().from(rulesTable)) as Rule[];

  for (const c of CUSTOMERS) {
    const [customer] = await db
      .insert(customersTable)
      .values(c)
      .returning();
    if (!customer) continue;

    const rows = SAMPLE_TX[c.name] ?? [];

    // recurring detection by merchant
    const counts = new Map<string, number>();
    for (const r of rows) {
      counts.set(r.merchant, (counts.get(r.merchant) ?? 0) + 1);
    }

    // Seed ~60% of transactions as already processed (with journal entries),
    // leaving the rest unprocessed so the demo upload/analyze flow has work.
    let idx = 0;
    let success = 0;
    let review = 0;
    for (const r of rows) {
      const isRecurring = (counts.get(r.merchant) ?? 0) >= 2;
      const processFirst = idx < Math.ceil(rows.length * 0.6);
      const [inserted] = await db
        .insert(transactionsTable)
        .values({
          customerId: customer.id,
          txDate: r.txDate,
          merchant: r.merchant,
          amount: r.amount,
          vat: r.vat,
          card: r.card,
          cardUser: r.cardUser,
          memo: r.memo,
          isRecurring,
          processed: processFirst,
          fileName: "초기샘플데이터.csv",
        })
        .returning();
      if (!inserted) continue;

      if (processFirst) {
        const comp = computeJournal(
          { merchant: r.merchant, memo: r.memo, amount: r.amount, vat: r.vat },
          {
            rules,
            defaultCreditAccount: "미지급금",
            vatIncluded: true,
            confidenceThreshold: 80,
            isRecurring,
          },
        );
        // mark some confirmed for variety
        const confirmed = idx % 3 !== 0 && !comp.needsReview;
        if (comp.needsReview) review += 1;
        else success += 1;
        await db.insert(journalEntriesTable).values({
          transactionId: inserted.id,
          customerId: customer.id,
          txDate: r.txDate,
          merchant: r.merchant,
          amount: r.amount,
          account: comp.account,
          description: comp.description,
          supplyAmount: comp.supplyAmount,
          vat: comp.vat,
          totalAmount: comp.totalAmount,
          debitAccount: comp.debitAccount,
          creditAccount: comp.creditAccount,
          confidence: comp.confidence,
          needsReview: comp.needsReview,
          isRecurring,
          status: comp.needsReview
            ? "검토필요"
            : confirmed
              ? "확정완료"
              : "분개완료",
        });
      }
      idx += 1;
    }

    const processedCount = Math.ceil(rows.length * 0.6);
    if (processedCount > 0) {
      await db.insert(historyTable).values({
        customerName: c.name,
        fileName: "초기샘플데이터.csv",
        txCount: processedCount,
        successCount: success,
        reviewCount: review,
        manager: c.manager,
        status: "완료",
      });
    }
  }

  logger.info("Sample data seeded.");
}
