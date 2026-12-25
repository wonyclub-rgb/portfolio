import { Router, type IRouter } from "express";
import { and, eq } from "drizzle-orm";
import {
  db,
  customersTable,
  duplicateLogsTable,
  customerTagsTable,
  tagsTable,
} from "@workspace/db";
import {
  GetDashboardSummaryResponse,
  GetDashboardChartsResponse,
} from "@workspace/api-zod";
import { requireAuth, getOrgId } from "../lib/auth";
import { countBy, monthlySeries } from "../lib/crm/aggregate";

const router: IRouter = Router();

router.use(requireAuth);

router.get("/dashboard/summary", async (req, res): Promise<void> => {
  const orgId = getOrgId(req);
  const customers = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.organizationId, orgId));
  const dupes = await db
    .select()
    .from(duplicateLogsTable)
    .where(
      and(
        eq(duplicateLogsTable.organizationId, orgId),
        eq(duplicateLogsTable.status, "pending"),
      ),
    );

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const monthStr = todayStr.slice(0, 7);

  const summary = {
    totalCustomers: customers.length,
    newToday: customers.filter(
      (c) => c.createdAt.toISOString().slice(0, 10) === todayStr,
    ).length,
    newThisMonth: customers.filter(
      (c) => c.createdAt.toISOString().slice(0, 7) === monthStr,
    ).length,
    duplicateSuspects: dupes.length,
    waitingConsultation: customers.filter(
      (c) => c.consultationStatus === "상담대기",
    ).length,
    completedConsultation: customers.filter((c) =>
      ["계약완료", "계약검토", "견적전달", "상담진행"].includes(
        c.consultationStatus,
      ),
    ).length,
    highContractLikelihood: customers.filter((c) =>
      ["A등급", "B등급"].includes(c.customerGrade),
    ).length,
    contractCompleted: customers.filter((c) => c.salesStage === "계약완료")
      .length,
    privacyConsented: customers.filter((c) => c.privacyConsent).length,
    notConsented: customers.filter((c) => !c.privacyConsent).length,
  };

  res.json(GetDashboardSummaryResponse.parse(summary));
});

router.get("/dashboard/charts", async (req, res): Promise<void> => {
  const orgId = getOrgId(req);
  const customers = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.organizationId, orgId));

  const tagRows = await db
    .select({ name: tagsTable.name })
    .from(customerTagsTable)
    .innerJoin(tagsTable, eq(customerTagsTable.tagId, tagsTable.id))
    .where(eq(customerTagsTable.organizationId, orgId));

  res.json(
    GetDashboardChartsResponse.parse({
      monthlyNew: monthlySeries(customers, 6),
      bySource: countBy(customers, (c) => c.source),
      byProduct: countBy(customers, (c) => c.interestProduct),
      byStage: countBy(customers, (c) => c.salesStage),
      byStatus: countBy(customers, (c) => c.consultationStatus),
      byTag: countBy(tagRows, (t) => t.name),
    }),
  );
});

export default router;
