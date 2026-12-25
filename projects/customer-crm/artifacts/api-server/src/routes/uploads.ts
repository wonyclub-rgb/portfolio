import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, customersTable, uploadLogsTable, duplicateLogsTable } from "@workspace/db";
import {
  PreviewUploadBody,
  PreviewUploadResponse,
  CommitUploadBody,
  CommitUploadResponse,
  ListUploadLogsResponse,
} from "@workspace/api-zod";
import { requireAuth, getOrgId } from "../lib/auth";
import { serializeUploadLog } from "../lib/crm/serialize";
import { findDuplicate, normalizePhone } from "../lib/crm/dedup";
import { createCustomerRecord } from "../lib/crm/customers";

const router: IRouter = Router();

router.use(requireAuth);

function parseConsent(value: string | undefined): boolean {
  if (!value) return false;
  const v = value.trim().toLowerCase();
  return v === "y" || v === "yes" || v === "동의" || v === "true" || v === "o" || v === "1";
}

router.post("/uploads/preview", async (req, res): Promise<void> => {
  const parsed = PreviewUploadBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const orgId = getOrgId(req);
  const existing = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.organizationId, orgId));
  const seenPhones = new Set<string>();
  let newCount = 0;
  let duplicateCount = 0;
  let errorCount = 0;

  const rows = parsed.data.rows.map((row) => {
    if (!row.name?.trim() || !row.phone?.trim()) {
      errorCount += 1;
      return { row, status: "error", reason: "이름 또는 연락처 누락" };
    }
    const match = findDuplicate(
      { name: row.name, phone: row.phone, email: row.email },
      existing,
    );
    const normalized = normalizePhone(row.phone);
    if (match) {
      duplicateCount += 1;
      return { row, status: "duplicate", reason: `기존 고객과 ${match.reason}` };
    }
    if (seenPhones.has(normalized)) {
      duplicateCount += 1;
      return { row, status: "duplicate", reason: "파일 내 중복" };
    }
    seenPhones.add(normalized);
    newCount += 1;
    return { row, status: "new", reason: null };
  });

  res.json(
    PreviewUploadResponse.parse({
      rows,
      total: rows.length,
      newCount,
      duplicateCount,
      errorCount,
    }),
  );
});

router.post("/uploads/commit", async (req, res): Promise<void> => {
  const parsed = CommitUploadBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const orgId = getOrgId(req);
  const existing = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.organizationId, orgId));
  const seenPhones = new Set<string>();
  let successCount = 0;
  let duplicateCount = 0;
  let errorCount = 0;

  for (const row of parsed.data.rows) {
    if (!row.name?.trim() || !row.phone?.trim()) {
      errorCount += 1;
      continue;
    }
    const match = findDuplicate(
      { name: row.name, phone: row.phone, email: row.email },
      existing,
    );
    const normalized = normalizePhone(row.phone);
    if (match || seenPhones.has(normalized)) {
      duplicateCount += 1;
      await db.insert(duplicateLogsTable).values({
        organizationId: orgId,
        existingCustomerId: match ? match.customer.id : null,
        newCustomerData: {
          name: row.name,
          phone: row.phone,
          email: row.email,
          region: row.region,
          source: row.source,
          interestProduct: row.interestProduct,
          inquiryContent: row.inquiryContent,
          manager: row.manager,
          privacyConsent: parseConsent(row.privacyConsent),
          marketingConsent: parseConsent(row.marketingConsent),
        },
        duplicateReason: match ? match.reason : "파일 내 중복",
        status: "pending",
      });
      continue;
    }
    seenPhones.add(normalized);
    const created = await createCustomerRecord({
      organizationId: orgId,
      name: row.name,
      phone: row.phone,
      email: row.email || undefined,
      region: row.region || undefined,
      source: row.source || undefined,
      interestProduct: row.interestProduct || undefined,
      inquiryContent: row.inquiryContent || undefined,
      manager: row.manager || undefined,
      privacyConsent: parseConsent(row.privacyConsent),
      marketingConsent: parseConsent(row.marketingConsent),
      consultationStatus: "상담대기",
      salesStage: "신규문의",
    });
    existing.push(created);
    successCount += 1;
  }

  const total = parsed.data.rows.length;
  await db.insert(uploadLogsTable).values({
    organizationId: orgId,
    fileName: parsed.data.fileName ?? "upload.csv",
    totalCount: total,
    successCount,
    duplicateCount,
    errorCount,
    uploadedBy: req.username ?? "admin",
  });

  res.json(
    CommitUploadResponse.parse({
      total,
      successCount,
      duplicateCount,
      errorCount,
      message: `${successCount}건 신규 등록, ${duplicateCount}건 중복 제외, ${errorCount}건 오류`,
    }),
  );
});

router.get("/uploads/logs", async (req, res): Promise<void> => {
  const orgId = getOrgId(req);
  const rows = await db
    .select()
    .from(uploadLogsTable)
    .where(eq(uploadLogsTable.organizationId, orgId))
    .orderBy(desc(uploadLogsTable.uploadedAt));
  res.json(ListUploadLogsResponse.parse(rows.map(serializeUploadLog)));
});

export default router;
