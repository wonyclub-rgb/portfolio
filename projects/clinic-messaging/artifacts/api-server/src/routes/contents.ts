import { Router, type IRouter } from "express";
import { db, healthContentsTable } from "@workspace/db";
import { eq, and, desc, ilike } from "drizzle-orm";
import {
  CreateHealthContentBody,
  UpdateHealthContentBody,
  ListHealthContentsQueryParams,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { serializeHealthContent } from "../lib/serializers";

const router: IRouter = Router();
router.use(requireAuth);

// 날짜만 들어온 경우(YYYY-MM-DD) KST 자정으로 해석한다. 그 외에는 그대로 파싱.
function parseCreatedAt(value: string | undefined): Date | null | undefined {
  if (value === undefined || value === "") return undefined;
  const isoSource = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T00:00:00+09:00`
    : value;
  const d = new Date(isoSource);
  return Number.isNaN(d.getTime()) ? null : d;
}

router.get("/health-contents", async (req, res) => {
  const q = ListHealthContentsQueryParams.safeParse(req.query);
  const conditions = [];
  if (q.success && q.data.search?.trim()) {
    conditions.push(ilike(healthContentsTable.title, `%${q.data.search.trim()}%`));
  }
  if (q.success && q.data.category?.trim()) {
    conditions.push(eq(healthContentsTable.category, q.data.category.trim()));
  }

  const rows = await db
    .select()
    .from(healthContentsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(healthContentsTable.createdAt));
  res.json(rows.map(serializeHealthContent));
});

router.post("/health-contents", async (req, res) => {
  const parsed = CreateHealthContentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const d = parsed.data;
  const createdAt = parseCreatedAt(d.createdAt);
  if (createdAt === null) {
    res.status(400).json({ error: "등록일 형식이 올바르지 않습니다." });
    return;
  }
  const [row] = await db
    .insert(healthContentsTable)
    .values({
      title: d.title,
      category: d.category,
      contentType: d.contentType,
      body: d.body,
      diseaseTags: d.diseaseTags ?? [],
      isActive: d.isActive ?? true,
      ...(createdAt ? { createdAt } : {}),
    })
    .returning();
  res.status(201).json(serializeHealthContent(row));
});

router.get("/health-contents/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [row] = await db
    .select()
    .from(healthContentsTable)
    .where(eq(healthContentsTable.id, id));
  if (!row) {
    res.status(404).json({ error: "콘텐츠를 찾을 수 없습니다." });
    return;
  }
  res.json(serializeHealthContent(row));
});

router.patch("/health-contents/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = UpdateHealthContentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const d = parsed.data;
  const createdAt = parseCreatedAt(d.createdAt);
  if (createdAt === null) {
    res.status(400).json({ error: "등록일 형식이 올바르지 않습니다." });
    return;
  }
  const [row] = await db
    .update(healthContentsTable)
    .set({
      ...(d.title !== undefined ? { title: d.title } : {}),
      ...(d.category !== undefined ? { category: d.category } : {}),
      ...(d.contentType !== undefined ? { contentType: d.contentType } : {}),
      ...(d.body !== undefined ? { body: d.body } : {}),
      ...(d.diseaseTags !== undefined ? { diseaseTags: d.diseaseTags } : {}),
      ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
      ...(createdAt ? { createdAt } : {}),
      updatedAt: new Date(),
    })
    .where(eq(healthContentsTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "콘텐츠를 찾을 수 없습니다." });
    return;
  }
  res.json(serializeHealthContent(row));
});

router.delete("/health-contents/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(healthContentsTable).where(eq(healthContentsTable.id, id));
  res.json({ ok: true });
});

export default router;
