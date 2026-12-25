import { Router, type IRouter } from "express";
import { and, desc, eq, gte, ilike, lte, type SQL } from "drizzle-orm";
import {
  db,
  customersTable,
  consultationsTable,
  tagsTable,
  customerTagsTable,
} from "@workspace/db";
import {
  ListCustomersQueryParams,
  ListCustomersResponse,
  ListCustomersResponseItem,
  CreateCustomerBody,
  GetCustomerParams,
  GetCustomerResponse,
  UpdateCustomerParams,
  UpdateCustomerBody,
  UpdateCustomerResponse,
  DeleteCustomerParams,
  RecomputeCustomerGradeParams,
} from "@workspace/api-zod";
import { requireAuth, getOrgId } from "../lib/auth";
import {
  serializeCustomer,
  serializeConsultation,
  serializeTag,
} from "../lib/crm/serialize";
import { computeGrade } from "../lib/crm/grade";
import { createCustomerRecord } from "../lib/crm/customers";

const router: IRouter = Router();

router.use(requireAuth);

router.get("/customers", async (req, res): Promise<void> => {
  const parsed = ListCustomersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const orgId = getOrgId(req);
  const q = parsed.data;
  const conditions: SQL[] = [eq(customersTable.organizationId, orgId)];

  if (q.name) conditions.push(ilike(customersTable.name, `%${q.name}%`));
  if (q.phone) conditions.push(ilike(customersTable.phone, `%${q.phone}%`));
  if (q.source) conditions.push(eq(customersTable.source, q.source));
  if (q.interestProduct)
    conditions.push(eq(customersTable.interestProduct, q.interestProduct));
  if (q.grade) conditions.push(eq(customersTable.customerGrade, q.grade));
  if (q.consultationStatus)
    conditions.push(eq(customersTable.consultationStatus, q.consultationStatus));
  if (q.salesStage)
    conditions.push(eq(customersTable.salesStage, q.salesStage));
  if (q.privacyConsent === "true")
    conditions.push(eq(customersTable.privacyConsent, true));
  if (q.privacyConsent === "false")
    conditions.push(eq(customersTable.privacyConsent, false));
  if (q.startDate)
    conditions.push(gte(customersTable.createdAt, new Date(q.startDate)));
  if (q.endDate) {
    const end = new Date(q.endDate);
    end.setHours(23, 59, 59, 999);
    conditions.push(lte(customersTable.createdAt, end));
  }

  const rows = await db
    .select()
    .from(customersTable)
    .where(and(...conditions))
    .orderBy(desc(customersTable.createdAt));

  res.json(ListCustomersResponse.parse(rows.map(serializeCustomer)));
});

router.post("/customers", async (req, res): Promise<void> => {
  const parsed = CreateCustomerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const orgId = getOrgId(req);
  const created = await createCustomerRecord({
    ...parsed.data,
    organizationId: orgId,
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
  res.status(201).json(ListCustomersResponseItem.parse(serializeCustomer(graded)));
});

router.get("/customers/:id", async (req, res): Promise<void> => {
  const params = GetCustomerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const orgId = getOrgId(req);
  const [customer] = await db
    .select()
    .from(customersTable)
    .where(
      and(
        eq(customersTable.id, params.data.id),
        eq(customersTable.organizationId, orgId),
      ),
    );
  if (!customer) {
    res.status(404).json({ error: "고객을 찾을 수 없습니다." });
    return;
  }
  const consultations = await db
    .select()
    .from(consultationsTable)
    .where(
      and(
        eq(consultationsTable.customerId, customer.id),
        eq(consultationsTable.organizationId, orgId),
      ),
    )
    .orderBy(desc(consultationsTable.consultationDate));
  const tagRows = await db
    .select({ tag: tagsTable })
    .from(customerTagsTable)
    .innerJoin(tagsTable, eq(customerTagsTable.tagId, tagsTable.id))
    .where(
      and(
        eq(customerTagsTable.customerId, customer.id),
        eq(customerTagsTable.organizationId, orgId),
      ),
    );

  res.json(
    GetCustomerResponse.parse({
      customer: serializeCustomer(customer),
      consultations: consultations.map((c) =>
        serializeConsultation(c, customer.name),
      ),
      tags: tagRows.map((r) => serializeTag(r.tag)),
    }),
  );
});

router.patch("/customers/:id", async (req, res): Promise<void> => {
  const params = UpdateCustomerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateCustomerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const orgId = getOrgId(req);
  const [updated] = await db
    .update(customersTable)
    .set(parsed.data)
    .where(
      and(
        eq(customersTable.id, params.data.id),
        eq(customersTable.organizationId, orgId),
      ),
    )
    .returning();
  if (!updated) {
    res.status(404).json({ error: "고객을 찾을 수 없습니다." });
    return;
  }
  res.json(UpdateCustomerResponse.parse(serializeCustomer(updated)));
});

router.delete("/customers/:id", async (req, res): Promise<void> => {
  const params = DeleteCustomerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const orgId = getOrgId(req);
  const [existing] = await db
    .select()
    .from(customersTable)
    .where(
      and(
        eq(customersTable.id, params.data.id),
        eq(customersTable.organizationId, orgId),
      ),
    );
  if (!existing) {
    res.status(404).json({ error: "고객을 찾을 수 없습니다." });
    return;
  }
  await db
    .delete(consultationsTable)
    .where(
      and(
        eq(consultationsTable.customerId, existing.id),
        eq(consultationsTable.organizationId, orgId),
      ),
    );
  await db
    .delete(customerTagsTable)
    .where(
      and(
        eq(customerTagsTable.customerId, existing.id),
        eq(customerTagsTable.organizationId, orgId),
      ),
    );
  await db
    .delete(customersTable)
    .where(
      and(
        eq(customersTable.id, existing.id),
        eq(customersTable.organizationId, orgId),
      ),
    );
  res.json({ success: true });
});

router.post("/customers/:id/recompute-grade", async (req, res): Promise<void> => {
  const params = RecomputeCustomerGradeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const orgId = getOrgId(req);
  const [customer] = await db
    .select()
    .from(customersTable)
    .where(
      and(
        eq(customersTable.id, params.data.id),
        eq(customersTable.organizationId, orgId),
      ),
    );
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
  const [updated] = await db
    .update(customersTable)
    .set({ customerGrade: grade })
    .where(
      and(
        eq(customersTable.id, customer.id),
        eq(customersTable.organizationId, orgId),
      ),
    )
    .returning();
  res.json(UpdateCustomerResponse.parse(serializeCustomer(updated)));
});

export default router;
