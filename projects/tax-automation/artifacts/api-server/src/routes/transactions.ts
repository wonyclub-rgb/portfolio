import { Router, type IRouter } from "express";
import { db, transactionsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { UploadTransactionsBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { parseId } from "../lib/params";

const router: IRouter = Router();

router.get("/transactions", requireAuth, async (req, res) => {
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
  if (customerId) conditions.push(eq(transactionsTable.customerId, customerId));
  if (month)
    conditions.push(sql`to_char(${transactionsTable.txDate}, 'YYYY-MM') = ${month}`);

  const rows = await db
    .select()
    .from(transactionsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(transactionsTable.txDate);

  res.json(rows);
});

router.post("/transactions/upload", requireAuth, async (req, res) => {
  const parsed = UploadTransactionsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "업로드 데이터가 올바르지 않습니다." });
    return;
  }
  const { customerId, fileName, rows } = parsed.data;

  // recurring detection: merchant already exists for this customer, or appears
  // 2+ times within the uploaded batch.
  const existing = await db
    .select({ merchant: transactionsTable.merchant })
    .from(transactionsTable)
    .where(eq(transactionsTable.customerId, customerId));
  const existingMerchants = new Set(existing.map((e) => e.merchant));

  const batchCounts = new Map<string, number>();
  for (const r of rows) {
    batchCounts.set(r.merchant, (batchCounts.get(r.merchant) ?? 0) + 1);
  }

  let recurringDetected = 0;
  const toInsert = rows.map((r) => {
    const amount = r.amount ?? 0;
    const vat = r.vat ?? 0;
    const isRecurring =
      existingMerchants.has(r.merchant) ||
      (batchCounts.get(r.merchant) ?? 0) >= 2;
    if (isRecurring) recurringDetected += 1;
    return {
      customerId,
      txDate: r.txDate,
      merchant: r.merchant,
      amount,
      vat,
      card: r.card ?? "",
      cardUser: r.cardUser ?? "",
      memo: r.memo ?? "",
      isRecurring,
      processed: false,
      fileName,
    };
  });

  if (toInsert.length > 0) {
    await db.insert(transactionsTable).values(toInsert);
  }

  res.status(201).json({ inserted: toInsert.length, recurringDetected });
});

export default router;
