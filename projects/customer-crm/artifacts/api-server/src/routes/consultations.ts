import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, consultationsTable, customersTable } from "@workspace/db";
import {
  ListConsultationsQueryParams,
  ListConsultationsResponse,
  CreateConsultationBody,
  UpdateConsultationParams,
  UpdateConsultationBody,
  UpdateConsultationResponse,
} from "@workspace/api-zod";
import { requireAuth, getOrgId } from "../lib/auth";
import { serializeConsultation } from "../lib/crm/serialize";

const router: IRouter = Router();

router.use(requireAuth);

router.get("/consultations", async (req, res): Promise<void> => {
  const parsed = ListConsultationsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const orgId = getOrgId(req);
  const scope = parsed.data.scope ?? "all";

  const rows = await db
    .select({
      consultation: consultationsTable,
      customerName: customersTable.name,
    })
    .from(consultationsTable)
    .leftJoin(
      customersTable,
      eq(consultationsTable.customerId, customersTable.id),
    )
    .where(eq(consultationsTable.organizationId, orgId))
    .orderBy(desc(consultationsTable.consultationDate));

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);

  let filtered = rows;
  if (scope === "today") {
    filtered = rows.filter((r) => r.consultation.nextContactDate === todayStr);
  } else if (scope === "upcoming") {
    filtered = rows.filter(
      (r) =>
        r.consultation.nextContactDate != null &&
        r.consultation.nextContactDate >= todayStr,
    );
  }

  res.json(
    ListConsultationsResponse.parse(
      filtered.map((r) =>
        serializeConsultation(r.consultation, r.customerName),
      ),
    ),
  );
});

router.post("/consultations", async (req, res): Promise<void> => {
  const parsed = CreateConsultationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const orgId = getOrgId(req);
  const data = parsed.data;
  const [customer] = await db
    .select()
    .from(customersTable)
    .where(
      and(
        eq(customersTable.id, data.customerId),
        eq(customersTable.organizationId, orgId),
      ),
    );
  if (!customer) {
    res.status(404).json({ error: "고객을 찾을 수 없습니다." });
    return;
  }

  const [created] = await db
    .insert(consultationsTable)
    .values({
      organizationId: orgId,
      customerId: data.customerId,
      consultationDate: new Date(data.consultationDate),
      consultant: data.consultant,
      consultationType: data.consultationType,
      content: data.content,
      customerResponse: data.customerResponse,
      nextAction: data.nextAction,
      nextContactDate: data.nextContactDate,
      result: data.result,
    })
    .returning();

  await db
    .update(customersTable)
    .set({
      lastConsultationDate: new Date(data.consultationDate)
        .toISOString()
        .slice(0, 10),
    })
    .where(
      and(
        eq(customersTable.id, data.customerId),
        eq(customersTable.organizationId, orgId),
      ),
    );

  res
    .status(201)
    .json(
      UpdateConsultationResponse.parse(
        serializeConsultation(created, customer.name),
      ),
    );
});

router.patch("/consultations/:id", async (req, res): Promise<void> => {
  const params = UpdateConsultationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateConsultationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const orgId = getOrgId(req);
  const data = parsed.data;
  const [updated] = await db
    .update(consultationsTable)
    .set({
      ...(data.consultationDate
        ? { consultationDate: new Date(data.consultationDate) }
        : {}),
      ...(data.consultant !== undefined ? { consultant: data.consultant } : {}),
      ...(data.consultationType !== undefined
        ? { consultationType: data.consultationType }
        : {}),
      ...(data.content !== undefined ? { content: data.content } : {}),
      ...(data.customerResponse !== undefined
        ? { customerResponse: data.customerResponse }
        : {}),
      ...(data.nextAction !== undefined ? { nextAction: data.nextAction } : {}),
      ...(data.nextContactDate !== undefined
        ? { nextContactDate: data.nextContactDate }
        : {}),
      ...(data.result !== undefined ? { result: data.result } : {}),
    })
    .where(
      and(
        eq(consultationsTable.id, params.data.id),
        eq(consultationsTable.organizationId, orgId),
      ),
    )
    .returning();
  if (!updated) {
    res.status(404).json({ error: "상담 내역을 찾을 수 없습니다." });
    return;
  }
  res.json(UpdateConsultationResponse.parse(serializeConsultation(updated)));
});

export default router;
