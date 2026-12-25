import { Router, type IRouter } from "express";
import { and, eq } from "drizzle-orm";
import {
  db,
  customersTable,
  duplicateLogsTable,
  organizationsTable,
} from "@workspace/db";
import {
  SubmitPublicInquiryBody,
  SubmitPublicInquiryResponse,
  ListPublicOrganizationsResponse,
} from "@workspace/api-zod";
import { findDuplicate } from "../lib/crm/dedup";
import { createCustomerRecord } from "../lib/crm/customers";
import { getSetting } from "../lib/crm/settings";

const router: IRouter = Router();

router.get("/public/organizations", async (_req, res): Promise<void> => {
  const orgs = await db
    .select({ slug: organizationsTable.slug, name: organizationsTable.name })
    .from(organizationsTable)
    .orderBy(organizationsTable.id);
  res.json(ListPublicOrganizationsResponse.parse(orgs));
});

router.post("/public/inquiries", async (req, res): Promise<void> => {
  const parsed = SubmitPublicInquiryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  if (!data.privacyConsent) {
    res.status(400).json({ error: "개인정보 수집 및 이용 동의가 필요합니다." });
    return;
  }

  const [org] = await db
    .select()
    .from(organizationsTable)
    .where(eq(organizationsTable.slug, data.organizationSlug));
  if (!org) {
    res.status(404).json({ error: "선택한 회사를 찾을 수 없습니다." });
    return;
  }
  const orgId = org.id;

  const existing = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.organizationId, orgId));
  const match = findDuplicate(
    { name: data.name, phone: data.phone, email: data.email },
    existing,
  );

  if (match) {
    await db.insert(duplicateLogsTable).values({
      organizationId: orgId,
      existingCustomerId: match.customer.id,
      newCustomerData: {
        name: data.name,
        phone: data.phone,
        email: data.email,
        region: data.region,
        source: "홈페이지",
        interestProduct: data.interestProduct,
        inquiryContent: data.inquiryContent,
        privacyConsent: data.privacyConsent,
        marketingConsent: data.marketingConsent ?? false,
      },
      duplicateReason: match.reason,
      status: "pending",
    });
    res.json(
      SubmitPublicInquiryResponse.parse({
        success: true,
        duplicate: true,
        customerId: match.customer.id,
        message:
          "상담 신청이 접수되었습니다. 기존 문의 이력이 확인되어 담당자가 확인 후 연락드리겠습니다.",
      }),
    );
    return;
  }

  const defaultManager = (await getSetting(orgId, "defaultManager")) ?? null;
  const created = await createCustomerRecord({
    organizationId: orgId,
    name: data.name,
    phone: data.phone,
    email: data.email || undefined,
    region: data.region || undefined,
    source: "홈페이지",
    interestProduct: data.interestProduct || undefined,
    inquiryContent: data.inquiryContent || undefined,
    manager: defaultManager || undefined,
    privacyConsent: data.privacyConsent,
    marketingConsent: data.marketingConsent ?? false,
    consultationStatus: "상담대기",
    salesStage: "신규문의",
    customerGrade: "D등급",
  });

  res.json(
    SubmitPublicInquiryResponse.parse({
      success: true,
      duplicate: false,
      customerId: created.id,
      message: "상담 신청이 정상적으로 접수되었습니다. 담당자가 곧 연락드리겠습니다.",
    }),
  );
});

export default router;
