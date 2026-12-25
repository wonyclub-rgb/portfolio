import { Router, type IRouter } from "express";
import { db, qualityTestsTable, manufacturingOrdersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateQualityTestBody, UpdateQualityTestBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/quality-tests", async (_req, res) => {
  const rows = await db
    .select()
    .from(qualityTestsTable)
    .orderBy(desc(qualityTestsTable.id));
  const orders = await db.select().from(manufacturingOrdersTable);
  const orderById = new Map(orders.map((o) => [o.id, o.orderNumber]));
  return res.json(
    rows.map((r) => ({
      ...r,
      orderNumber: r.manufacturingOrderId
        ? (orderById.get(r.manufacturingOrderId) ?? null)
        : null,
    })),
  );
});

router.post("/quality-tests", async (req, res) => {
  const parsed = CreateQualityTestBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "품질 검사 정보가 올바르지 않습니다." });
  }
  const [created] = await db
    .insert(qualityTestsTable)
    .values(parsed.data)
    .returning();
  return res.status(201).json(created);
});

router.get("/quality-tests/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [row] = await db
    .select()
    .from(qualityTestsTable)
    .where(eq(qualityTestsTable.id, id));
  if (!row) return res.status(404).json({ error: "품질 검사를 찾을 수 없습니다." });
  return res.json(row);
});

router.patch("/quality-tests/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = UpdateQualityTestBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "품질 검사 정보가 올바르지 않습니다." });
  }
  const [updated] = await db
    .update(qualityTestsTable)
    .set(parsed.data)
    .where(eq(qualityTestsTable.id, id))
    .returning();
  if (!updated)
    return res.status(404).json({ error: "품질 검사를 찾을 수 없습니다." });
  return res.json(updated);
});

router.delete("/quality-tests/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(qualityTestsTable).where(eq(qualityTestsTable.id, id));
  return res.status(204).end();
});

export default router;
