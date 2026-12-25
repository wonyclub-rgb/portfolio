import { Router, type IRouter } from "express";
import {
  db,
  transactionsTable,
  journalEntriesTable,
  rulesTable,
  settingsTable,
  customersTable,
  historyTable,
  type Rule,
} from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import {
  UpdateJournalEntryBody,
  AnalyzeTransactionsBody,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { parseId } from "../lib/params";
import { computeJournal } from "../lib/journalEngine";

const router: IRouter = Router();

async function loadSettings() {
  const [s] = await db.select().from(settingsTable).limit(1);
  return (
    s ?? {
      defaultCreditAccount: "미지급금",
      vatIncluded: true,
      confidenceThreshold: 80,
      apiKey: "",
    }
  );
}

router.get("/journal", requireAuth, async (req, res) => {
  const customerId =
    req.query.customerId !== undefined
      ? (parseId(req.query.customerId) ?? undefined)
      : undefined;
  if (req.query.customerId !== undefined && customerId === undefined) {
    res.status(400).json({ error: "잘못된 고객사 ID입니다." });
    return;
  }
  const month =
    typeof req.query.month === "string" ? req.query.month : undefined;

  const conditions = [];
  if (customerId)
    conditions.push(eq(journalEntriesTable.customerId, customerId));
  if (month)
    conditions.push(
      sql`to_char(${journalEntriesTable.txDate}, 'YYYY-MM') = ${month}`,
    );

  const rows = await db
    .select()
    .from(journalEntriesTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(journalEntriesTable.txDate);

  res.json(rows);
});

router.post("/journal/analyze", requireAuth, async (req, res) => {
  const parsed = AnalyzeTransactionsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "잘못된 요청입니다." });
    return;
  }
  const { customerId } = parsed.data;

  const settings = await loadSettings();
  const rules = (await db.select().from(rulesTable)) as Rule[];

  const unprocessed = await db
    .select()
    .from(transactionsTable)
    .where(
      and(
        eq(transactionsTable.customerId, customerId),
        eq(transactionsTable.processed, false),
      ),
    );

  let analyzed = 0;
  let needsReview = 0;
  let recurring = 0;

  for (const tx of unprocessed) {
    const comp = computeJournal(
      { merchant: tx.merchant, memo: tx.memo, amount: tx.amount, vat: tx.vat },
      {
        rules,
        defaultCreditAccount: settings.defaultCreditAccount,
        vatIncluded: settings.vatIncluded,
        confidenceThreshold: settings.confidenceThreshold,
        isRecurring: tx.isRecurring,
      },
    );

    await db
      .insert(journalEntriesTable)
      .values({
        transactionId: tx.id,
        customerId: tx.customerId,
        txDate: tx.txDate,
        merchant: tx.merchant,
        amount: tx.amount,
        account: comp.account,
        description: comp.description,
        supplyAmount: comp.supplyAmount,
        vat: comp.vat,
        totalAmount: comp.totalAmount,
        debitAccount: comp.debitAccount,
        creditAccount: comp.creditAccount,
        confidence: comp.confidence,
        needsReview: comp.needsReview,
        isRecurring: tx.isRecurring,
        status: comp.needsReview ? "검토필요" : "분개완료",
      })
      .onConflictDoNothing({ target: journalEntriesTable.transactionId });

    await db
      .update(transactionsTable)
      .set({ processed: true })
      .where(eq(transactionsTable.id, tx.id));

    analyzed += 1;
    if (comp.needsReview) needsReview += 1;
    if (tx.isRecurring) recurring += 1;
  }

  if (analyzed > 0) {
    const [customer] = await db
      .select()
      .from(customersTable)
      .where(eq(customersTable.id, customerId));
    const fileName = unprocessed[0]?.fileName || "업로드파일.csv";
    await db.insert(historyTable).values({
      customerName: customer?.name ?? "알 수 없음",
      fileName,
      txCount: analyzed,
      successCount: analyzed - needsReview,
      reviewCount: needsReview,
      manager: customer?.manager ?? "관리자",
      status: "완료",
    });
  }

  const engine = settings.apiKey ? "openai" : "rule";
  res.json({ analyzed, needsReview, recurring, engine });
});

router.put("/journal/:id", requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "잘못된 ID입니다." });
    return;
  }
  const parsed = UpdateJournalEntryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const update: Record<string, unknown> = {};
  if (parsed.data.account !== undefined) {
    update.account = parsed.data.account;
    update.debitAccount = parsed.data.account;
    // manual correction -> mark reviewed
    update.needsReview = false;
  }
  if (parsed.data.description !== undefined)
    update.description = parsed.data.description;
  if (parsed.data.creditAccount !== undefined)
    update.creditAccount = parsed.data.creditAccount;

  if (Object.keys(update).length === 0) {
    res.status(400).json({ error: "수정할 항목이 없습니다." });
    return;
  }

  const [row] = await db
    .update(journalEntriesTable)
    .set(update)
    .where(eq(journalEntriesTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "분개 내역을 찾을 수 없습니다." });
    return;
  }
  res.json(row);
});

router.post("/journal/:id/confirm", requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "잘못된 ID입니다." });
    return;
  }
  const [row] = await db
    .update(journalEntriesTable)
    .set({ status: "확정완료", needsReview: false })
    .where(eq(journalEntriesTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "분개 내역을 찾을 수 없습니다." });
    return;
  }
  res.json(row);
});

export default router;
