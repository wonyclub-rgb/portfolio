import { Router, type IRouter } from "express";
import {
  db,
  customersTable,
  transactionsTable,
  journalEntriesTable,
} from "@workspace/db";
import { sql, eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

const MINUTES_PER_TX = 3; // 거래 1건당 수작업 3분 기준

function currentMonth(): string {
  // Use the latest data month so the demo always shows populated KPIs.
  return "2026-05";
}

router.get("/dashboard/summary", requireAuth, async (_req, res) => {
  const month = currentMonth();

  const [{ count: customerCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(customersTable);

  const [{ count: monthlyTxCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(transactionsTable)
    .where(sql`to_char(${transactionsTable.txDate}, 'YYYY-MM') = ${month}`);

  const [{ count: autoJournalCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(journalEntriesTable);

  const [{ count: needsReviewCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(journalEntriesTable)
    .where(eq(journalEntriesTable.needsReview, true));

  const [{ vat: estimatedInputVat }] = await db
    .select({ vat: sql<number>`coalesce(sum(${journalEntriesTable.vat}),0)::int` })
    .from(journalEntriesTable)
    .where(sql`to_char(${journalEntriesTable.txDate}, 'YYYY-MM') = ${month}`);

  const savedMinutes = autoJournalCount * MINUTES_PER_TX;
  const automationRate =
    autoJournalCount > 0
      ? Math.round(
          ((autoJournalCount - needsReviewCount) / autoJournalCount) * 100,
        )
      : 0;

  res.json({
    customerCount,
    monthlyTxCount,
    autoJournalCount,
    needsReviewCount,
    estimatedInputVat,
    savedMinutes,
    automationRate,
  });
});

router.get("/dashboard/monthly-cost", requireAuth, async (_req, res) => {
  const rows = await db
    .select({
      month: sql<string>`to_char(${transactionsTable.txDate}, 'YYYY-MM')`,
      amount: sql<number>`coalesce(sum(${transactionsTable.amount}),0)::int`,
    })
    .from(transactionsTable)
    .groupBy(sql`to_char(${transactionsTable.txDate}, 'YYYY-MM')`)
    .orderBy(sql`to_char(${transactionsTable.txDate}, 'YYYY-MM')`);
  res.json(rows);
});

router.get("/dashboard/account-breakdown", requireAuth, async (_req, res) => {
  const rows = await db
    .select({
      account: journalEntriesTable.account,
      amount: sql<number>`coalesce(sum(${journalEntriesTable.supplyAmount}),0)::int`,
      count: sql<number>`count(*)::int`,
    })
    .from(journalEntriesTable)
    .groupBy(journalEntriesTable.account)
    .orderBy(sql`coalesce(sum(${journalEntriesTable.supplyAmount}),0) desc`);
  res.json(rows);
});

export default router;
