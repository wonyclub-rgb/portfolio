import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, customersTable, consultationsTable } from "@workspace/db";
import { GetReportsResponse } from "@workspace/api-zod";
import { requireAuth, getOrgId } from "../lib/auth";
import { countBy, monthlySeries } from "../lib/crm/aggregate";

const router: IRouter = Router();

router.use(requireAuth);

function rate(part: number, whole: number): number {
  if (whole === 0) return 0;
  return Math.round((part / whole) * 1000) / 10;
}

router.get("/reports", async (req, res): Promise<void> => {
  const orgId = getOrgId(req);
  const customers = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.organizationId, orgId));
  const consultations = await db
    .select({
      consultant: consultationsTable.consultant,
      result: consultationsTable.result,
    })
    .from(consultationsTable)
    .where(eq(consultationsTable.organizationId, orgId));

  const total = customers.length;
  const contractCompleted = customers.filter(
    (c) => c.salesStage === "계약완료",
  ).length;
  const consulted = customers.filter(
    (c) => c.consultationStatus !== "상담대기",
  ).length;

  // contracts by manager (계약완료 customers grouped by manager)
  const contractCustomers = customers.filter((c) => c.salesStage === "계약완료");

  res.json(
    GetReportsResponse.parse({
      monthlyNew: monthlySeries(customers, 6),
      bySource: countBy(customers, (c) => c.source),
      byProduct: countBy(customers, (c) => c.interestProduct),
      byGrade: countBy(customers, (c) => c.customerGrade),
      byStatus: countBy(customers, (c) => c.consultationStatus),
      byStage: countBy(customers, (c) => c.salesStage),
      contractCompletionRate: rate(contractCompleted, total),
      consultationConversionRate: rate(contractCompleted, consulted),
      marketingConsentRate: rate(
        customers.filter((c) => c.marketingConsent).length,
        total,
      ),
      privacyConsentRate: rate(
        customers.filter((c) => c.privacyConsent).length,
        total,
      ),
      byManagerConsultations: countBy(consultations, (c) => c.consultant),
      byManagerContracts: countBy(contractCustomers, (c) => c.manager),
    }),
  );
});

export default router;
