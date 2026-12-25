import type { Rule, Transaction } from "@workspace/db";

export interface JournalComputation {
  account: string;
  description: string;
  supplyAmount: number;
  vat: number;
  totalAmount: number;
  debitAccount: string;
  creditAccount: string;
  confidence: number;
  needsReview: boolean;
}

// Base rule set used to seed the database (가맹점 키워드 → 계정과목).
export const BASE_RULES: { keyword: string; account: string }[] = [
  { keyword: "쿠팡", account: "소모품비" },
  { keyword: "다이소", account: "소모품비" },
  { keyword: "오피스디포", account: "소모품비" },
  { keyword: "스타벅스", account: "복리후생비" },
  { keyword: "카페", account: "복리후생비" },
  { keyword: "음식점", account: "복리후생비" },
  { keyword: "식당", account: "복리후생비" },
  { keyword: "배달의민족", account: "복리후생비" },
  { keyword: "주유소", account: "차량유지비" },
  { keyword: "충전소", account: "차량유지비" },
  { keyword: "하이패스", account: "차량유지비" },
  { keyword: "네이버클라우드", account: "지급수수료" },
  { keyword: "AWS", account: "지급수수료" },
  { keyword: "Google Cloud", account: "지급수수료" },
  { keyword: "카페24", account: "지급수수료" },
  { keyword: "병원", account: "복리후생비" },
  { keyword: "약국", account: "복리후생비" },
  { keyword: "호텔", account: "여비교통비" },
  { keyword: "KTX", account: "여비교통비" },
  { keyword: "항공", account: "여비교통비" },
  { keyword: "택시", account: "여비교통비" },
  { keyword: "광고", account: "광고선전비" },
  { keyword: "메타", account: "광고선전비" },
  { keyword: "구글애즈", account: "광고선전비" },
  { keyword: "네이버광고", account: "광고선전비" },
  { keyword: "SKT", account: "통신비" },
  { keyword: "KT", account: "통신비" },
  { keyword: "LGU+", account: "통신비" },
  { keyword: "통신", account: "통신비" },
  { keyword: "전기", account: "수도광열비" },
  { keyword: "수도", account: "수도광열비" },
  { keyword: "가스", account: "수도광열비" },
  { keyword: "세무사", account: "지급수수료" },
  { keyword: "노무사", account: "지급수수료" },
  { keyword: "변호사", account: "지급수수료" },
  { keyword: "특허법인", account: "지급수수료" },
];

function matchRule(
  text: string,
  rules: Rule[],
): { account: string; debitAccount: string } | null {
  const lower = text.toLowerCase();
  for (const r of rules) {
    if (!r.keyword) continue;
    if (lower.includes(r.keyword.toLowerCase())) {
      return {
        account: r.account,
        debitAccount: r.debitAccount || r.account,
      };
    }
  }
  return null;
}

interface EngineOptions {
  rules: Rule[];
  defaultCreditAccount: string;
  vatIncluded: boolean;
  confidenceThreshold: number;
  isRecurring: boolean;
}

/**
 * Rule-based auto-journal engine. Computes the recommended account, supply
 * amount / VAT split, debit & credit accounts, confidence and review flag for a
 * single card transaction. When an OpenAI API key is configured the same
 * deterministic output is produced — the engine is structured so an AI provider
 * could be plugged in here, but rule-based inference keeps the demo reliable.
 */
export function computeJournal(
  tx: Pick<Transaction, "merchant" | "memo" | "amount" | "vat">,
  opts: EngineOptions,
): JournalComputation {
  const total = tx.amount;
  let vat = tx.vat;
  if (!vat || vat <= 0) {
    // VAT 별도 계산: 합계의 1/11 (부가세 포함 거래 가정)
    vat = opts.vatIncluded ? Math.round(total / 11) : 0;
  }
  const supplyAmount = total - vat;

  const matched = matchRule(`${tx.merchant} ${tx.memo}`, opts.rules);
  const account = matched?.account ?? "미분류";
  const debitAccount = matched?.debitAccount ?? "미분류";

  let confidence: number;
  if (matched) {
    confidence = opts.isRecurring ? 97 : 91;
  } else {
    confidence = 52;
  }

  const needsReview = !matched || confidence < opts.confidenceThreshold;

  const description = tx.memo
    ? `${tx.merchant} - ${tx.memo}`
    : `${tx.merchant} 카드사용`;

  return {
    account,
    description,
    supplyAmount,
    vat,
    totalAmount: total,
    debitAccount,
    creditAccount: opts.defaultCreditAccount,
    confidence,
    needsReview,
  };
}
