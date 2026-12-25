import { Router, type IRouter } from "express";
import { and, eq } from "drizzle-orm";
import { db, customersTable, consultationsTable } from "@workspace/db";
import {
  GetPipelineResponse,
  UpdateCustomerStageParams,
  UpdateCustomerStageBody,
  UpdateCustomerStageResponse,
} from "@workspace/api-zod";
import { requireAuth, getOrgId } from "../lib/auth";
import { serializeCustomer } from "../lib/crm/serialize";
import { computeGrade } from "../lib/crm/grade";
import {
  SALES_STAGES,
  STAGE_PROBABILITY,
  BASE_DEAL_VALUE,
} from "../lib/crm/defaults";

const router: IRouter = Router();

router.use(requireAuth);

router.get("/pipeline", async (req, res): Promise<void> => {
  const orgId = getOrgId(req);
  const rows = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.organizationId, orgId));
  const stages = SALES_STAGES.map((stage) => {
    const customers = rows.filter((c) => c.salesStage === stage);
    const probability = STAGE_PROBABILITY[stage] ?? 0;
    const estimatedRevenue = Math.round(
      customers.length * BASE_DEAL_VALUE * probability,
    );
    return {
      stage,
      count: customers.length,
      estimatedRevenue,
      customers: customers.map(serializeCustomer),
    };
  });
  res.json(GetPipelineResponse.parse(stages));
});

router.patch("/customers/:id/stage", async (req, res): Promise<void> => {
  const params = UpdateCustomerStageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateCustomerStageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const orgId = getOrgId(req);
  const [customer] = await db
    .update(customersTable)
    .set({ salesStage: parsed.data.salesStage })
    .where(
      and(
        eq(customersTable.id, params.data.id),
        eq(customersTable.organizationId, orgId),
      ),
    )
    .returning();
  if (!customer) {
    res.status(404).json({ error: "고객을 찾을 수 없습니다." });
    return;
  }
  const counts = await db
    .select({ id: consultationsTable.id })
    .from(consultationsTable)
    .where(
      and(
        eq(consultationsTable.customerId, customer.id),
        eq(consultationsTable.organizationId, orgId),
      ),
    );
  const grade = computeGrade(customer, counts.length);
  const [graded] = await db
    .update(customersTable)
    .set({ customerGrade: grade })
    .where(
      and(
        eq(customersTable.id, customer.id),
        eq(customersTable.organizationId, orgId),
      ),
    )
    .returning();
  res.json(UpdateCustomerStageResponse.parse(serializeCustomer(graded)));
});

export default router;
