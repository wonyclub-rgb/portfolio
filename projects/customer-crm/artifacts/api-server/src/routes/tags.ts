import { Router, type IRouter } from "express";
import { eq, sql, and } from "drizzle-orm";
import { db, tagsTable, customerTagsTable, customersTable } from "@workspace/db";
import {
  ListTagsResponse,
  CreateTagBody,
  DeleteTagParams,
  AssignTagParams,
  AssignTagBody,
  UnassignTagParams,
} from "@workspace/api-zod";
import { requireAuth, getOrgId } from "../lib/auth";
import { serializeTag } from "../lib/crm/serialize";

const router: IRouter = Router();

router.use(requireAuth);

router.get("/tags", async (req, res): Promise<void> => {
  const orgId = getOrgId(req);
  const rows = await db
    .select({
      tag: tagsTable,
      count: sql<number>`count(${customerTagsTable.id})`.mapWith(Number),
    })
    .from(tagsTable)
    .leftJoin(customerTagsTable, eq(customerTagsTable.tagId, tagsTable.id))
    .where(eq(tagsTable.organizationId, orgId))
    .groupBy(tagsTable.id)
    .orderBy(tagsTable.id);
  res.json(
    ListTagsResponse.parse(rows.map((r) => serializeTag(r.tag, r.count))),
  );
});

router.post("/tags", async (req, res): Promise<void> => {
  const parsed = CreateTagBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const orgId = getOrgId(req);
  const [created] = await db
    .insert(tagsTable)
    .values({
      organizationId: orgId,
      name: parsed.data.name,
      color: parsed.data.color,
    })
    .returning();
  res.status(201).json(serializeTag(created, 0));
});

router.delete("/tags/:id", async (req, res): Promise<void> => {
  const params = DeleteTagParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const orgId = getOrgId(req);
  const [tag] = await db
    .select()
    .from(tagsTable)
    .where(and(eq(tagsTable.id, params.data.id), eq(tagsTable.organizationId, orgId)));
  if (!tag) {
    res.status(404).json({ error: "태그를 찾을 수 없습니다." });
    return;
  }
  await db
    .delete(customerTagsTable)
    .where(
      and(
        eq(customerTagsTable.tagId, params.data.id),
        eq(customerTagsTable.organizationId, orgId),
      ),
    );
  await db
    .delete(tagsTable)
    .where(and(eq(tagsTable.id, params.data.id), eq(tagsTable.organizationId, orgId)));
  res.json({ success: true });
});

router.post("/customers/:id/tags", async (req, res): Promise<void> => {
  const params = AssignTagParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = AssignTagBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const orgId = getOrgId(req);
  // verify both customer and tag belong to this organization
  const [customer] = await db
    .select({ id: customersTable.id })
    .from(customersTable)
    .where(
      and(
        eq(customersTable.id, params.data.id),
        eq(customersTable.organizationId, orgId),
      ),
    );
  const [tag] = await db
    .select({ id: tagsTable.id })
    .from(tagsTable)
    .where(
      and(
        eq(tagsTable.id, parsed.data.tagId),
        eq(tagsTable.organizationId, orgId),
      ),
    );
  if (!customer || !tag) {
    res.status(404).json({ error: "고객 또는 태그를 찾을 수 없습니다." });
    return;
  }
  const [existing] = await db
    .select()
    .from(customerTagsTable)
    .where(
      and(
        eq(customerTagsTable.customerId, params.data.id),
        eq(customerTagsTable.tagId, parsed.data.tagId),
        eq(customerTagsTable.organizationId, orgId),
      ),
    );
  if (!existing) {
    await db.insert(customerTagsTable).values({
      organizationId: orgId,
      customerId: params.data.id,
      tagId: parsed.data.tagId,
    });
  }
  res.json({ success: true });
});

router.delete("/customers/:id/tags/:tagId", async (req, res): Promise<void> => {
  const params = UnassignTagParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const orgId = getOrgId(req);
  await db
    .delete(customerTagsTable)
    .where(
      and(
        eq(customerTagsTable.customerId, params.data.id),
        eq(customerTagsTable.tagId, params.data.tagId),
        eq(customerTagsTable.organizationId, orgId),
      ),
    );
  res.json({ success: true });
});

export default router;
