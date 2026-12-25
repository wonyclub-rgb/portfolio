import { Router, type IRouter } from "express";
import { db, journalEntriesTable } from "@workspace/db";
import { sql, and, eq, type SQL } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { parseId } from "../lib/params";

const router: IRouter = Router();

const MINUTES_PER_TX = 3;

router.get("/reports/monthly", requireAuth, async (req, res) => {
  const customerId =
    req.query.customerId !== undefined
      ? (parseId(req.query.customerId) ?? undefined)
      : undefined;
  if (req.query.customerId !== undefined && customerId === undefined) {
    res.status(400).json({ error: "잘못된 고객사 ID입니다." });
    return;
  }
  const month =
    typeof req.query.month === "string" && req.query.month
      ? req.query.month
      : "2026-05";

  const conditions: SQL[] = [
    sql`to_char(${journalEntriesTable.txDate}, 'YYYY-MM') = ${month}`,
  ];
  if (customerId)
    conditions.push(eq(journalEntriesTable.customerId, customerId));
  const where = and(...conditions);

  const [totals] = await db
    .select({
      totalAmount: sql<number>`coalesce(sum(${journalEntriesTable.totalAmount}),0)::int`,
      totalSupply: sql<number>`coalesce(sum(${journalEntriesTable.supplyAmount}),0)::int`,
      totalVat: sql<number>`coalesce(sum(${journalEntriesTable.vat}),0)::int`,
      total: sql<number>`count(*)::int`,
      reviewCount: sql<number>`coalesce(sum(case when ${journalEntriesTable.needsReview} then 1 else 0 end),0)::int`,
      confirmedCount: sql<number>`coalesce(sum(case when ${journalEntriesTable.status} = '확정완료' then 1 else 0 end),0)::int`,
    })
    .from(journalEntriesTable)
    .where(where);

  const accounts = await db
    .select({
      account: journalEntriesTable.account,
      amount: sql<number>`coalesce(sum(${journalEntriesTable.supplyAmount}),0)::int`,
      count: sql<number>`count(*)::int`,
    })
    .from(journalEntriesTable)
    .where(where)
    .groupBy(journalEntriesTable.account)
    .orderBy(sql`coalesce(sum(${journalEntriesTable.supplyAmount}),0) desc`);

  const total = totals?.total ?? 0;
  const reviewCount = totals?.reviewCount ?? 0;
  const automationRate =
    total > 0 ? Math.round(((total - reviewCount) / total) * 100) : 0;

  res.json({
    month,
    totalAmount: totals?.totalAmount ?? 0,
    totalSupply: totals?.totalSupply ?? 0,
    totalVat: totals?.totalVat ?? 0,
    reviewCount,
    confirmedCount: totals?.confirmedCount ?? 0,
    automationRate,
    savedMinutes: total * MINUTES_PER_TX,
    accounts,
  });
});

export default router;
