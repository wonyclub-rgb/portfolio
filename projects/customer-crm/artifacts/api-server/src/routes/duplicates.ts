import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, customersTable, duplicateLogsTable } from "@workspace/db";
import {
  ListDuplicatesResponse,
  MergeDuplicateParams,
  IgnoreDuplicateParams,
  RegisterDuplicateAsNewParams,
} from "@workspace/api-zod";
import { requireAuth, getOrgId } from "../lib/auth";
import { serializeDuplicate, serializeCustomer } from "../lib/crm/serialize";
import { findDuplicate } from "../lib/crm/dedup";
import { computeGrade } from "../lib/crm/grade";
import { createCustomerRecord } from "../lib/crm/customers";

const router: IRouter = Router();

router.use(requireAuth);

router.get("/duplicates", async (req, res): Promise<void> => {
  const orgId = getOrgId(req);
  const logs = await db
    .select()
    .from(duplicateLogsTable)
    .where(
      and(
        eq(duplicateLogsTable.organizationId, orgId),
        eq(duplicateLogsTable.status, "pending"),
      ),
    )
    .orderBy(desc(duplicateLogsTable.createdAt));

  const customers = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.organizationId, orgId));
  const byId = new Map(customers.map((c) => [c.id, c]));

  res.json(
    ListDuplicatesResponse.parse(
      logs.map((log) =>
        serializeDuplicate(
          log,
          log.existingCustomerId != null
            ? byId.get(log.existingCustomerId) ?? null
            : null,
        ),
      ),
    ),
  );
});

router.post("/duplicates/scan", async (req, res): Promise<void> => {
  const orgId = getOrgId(req);
  const customers = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.organizationId, orgId))
    .orderBy(customersTable.id);

  const existingLogs = await db
    .select()
    .from(duplicateLogsTable)
    .where(
      and(
        eq(duplicateLogsTable.organizationId, orgId),
        eq(duplicateLogsTable.status, "pending"),
      ),
    );
  const flagged = new Set(
    existingLogs
      .map((l) => l.newCustomerData.phone?.replace(/\D/g, ""))
      .filter(Boolean),
  );

  let found = 0;
  const seen: typeof customers = [];
  for (const c of customers) {
    const match = findDuplicate(
      { name: c.name, phone: c.phone, email: c.email },
      seen,
    );
    const normalized = c.phone.replace(/\D/g, "");
    if (match && !flagged.has(normalized)) {
      await db.insert(duplicateLogsTable).values({
        organizationId: orgId,
        existingCustomerId: match.customer.id,
        newCustomerData: {
          name: c.name,
          phone: c.phone,
          email: c.email,
          region: c.region,
          source: c.source,
          interestProduct: c.interestProduct,
          inquiryContent: c.inquiryContent,
          manager: c.manager,
          privacyConsent: c.privacyConsent,
          marketingConsent: c.marketingConsent,
        },
        duplicateReason: match.reason,
        status: "pending",
      });
      flagged.add(normalized);
      found += 1;
    }
    seen.push(c);
  }
  res.json({ found });
});

router.post("/duplicates/:id/merge", async (req, res): Promise<void> => {
  const params = MergeDuplicateParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const orgId = getOrgId(req);
  const [log] = await db
    .select()
    .from(duplicateLogsTable)
    .where(
      and(
        eq(duplicateLogsTable.id, params.data.id),
        eq(duplicateLogsTable.organizationId, orgId),
      ),
    );
  if (!log) {
    res.status(404).json({ error: "중복 항목을 찾을 수 없습니다." });
    return;
  }
  if (log.status !== "pending") {
    res.status(409).json({ error: "이미 처리된 중복 항목입니다." });
    return;
  }
  if (log.existingCustomerId != null) {
    const data = log.newCustomerData;
    const patch: Record<string, unknown> = {};
    if (data.email) patch.email = data.email;
    if (data.region) patch.region = data.region;
    if (data.source) patch.source = data.source;
    if (data.interestProduct) patch.interestProduct = data.interestProduct;
    if (data.inquiryContent) patch.inquiryContent = data.inquiryContent;
    if (data.manager) patch.manager = data.manager;
    if (data.privacyConsent != null) patch.privacyConsent = data.privacyConsent;
    if (data.marketingConsent != null)
      patch.marketingConsent = data.marketingConsent;
    if (Object.keys(patch).length) {
      await db
        .update(customersTable)
        .set(patch)
        .where(
          and(
            eq(customersTable.id, log.existingCustomerId),
            eq(customersTable.organizationId, orgId),
          ),
        );
    }
  }
  await db
    .update(duplicateLogsTable)
    .set({ status: "merged" })
    .where(
      and(
        eq(duplicateLogsTable.id, log.id),
        eq(duplicateLogsTable.organizationId, orgId),
      ),
    );
  res.json({ success: true });
});

router.post("/duplicates/:id/ignore", async (req, res): Promise<void> => {
  const params = IgnoreDuplicateParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const orgId = getOrgId(req);
  const result = await db
    .update(duplicateLogsTable)
    .set({ status: "ignored" })
    .where(
      and(
        eq(duplicateLogsTable.id, params.data.id),
        eq(duplicateLogsTable.organizationId, orgId),
        eq(duplicateLogsTable.status, "pending"),
      ),
    )
    .returning();
  if (result.length === 0) {
    res.status(409).json({ error: "이미 처리되었거나 존재하지 않는 항목입니다." });
    return;
  }
  res.json({ success: true });
});

router.post("/duplicates/:id/register", async (req, res): Promise<void> => {
  const params = RegisterDuplicateAsNewParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const orgId = getOrgId(req);
  const claimed = await db
    .update(duplicateLogsTable)
    .set({ status: "registered" })
    .where(
      and(
        eq(duplicateLogsTable.id, params.data.id),
        eq(duplicateLogsTable.organizationId, orgId),
        eq(duplicateLogsTable.status, "pending"),
      ),
    )
    .returning();
  const log = claimed[0];
  if (!log) {
    res.status(409).json({ error: "이미 처리되었거나 존재하지 않는 항목입니다." });
    return;
  }
  const data = log.newCustomerData;
  const created = await createCustomerRecord({
    organizationId: orgId,
    name: data.name ?? "이름없음",
    phone: data.phone ?? "",
    email: data.email ?? undefined,
    region: data.region ?? undefined,
    source: data.source ?? undefined,
    interestProduct: data.interestProduct ?? undefined,
    inquiryContent: data.inquiryContent ?? undefined,
    manager: data.manager ?? undefined,
    privacyConsent: data.privacyConsent ?? false,
    marketingConsent: data.marketingConsent ?? false,
  });
  const grade = computeGrade(created, 0);
  const [graded] = await db
    .update(customersTable)
    .set({ customerGrade: grade })
    .where(
      and(
        eq(customersTable.id, created.id),
        eq(customersTable.organizationId, orgId),
      ),
    )
    .returning();
  res.json(serializeCustomer(graded));
});

export default router;
