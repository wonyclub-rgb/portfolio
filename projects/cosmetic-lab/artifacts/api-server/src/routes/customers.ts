import { Router, type IRouter } from "express";
import { db, customersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateCustomerBody, UpdateCustomerBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/customers", async (_req, res) => {
  const rows = await db
    .select()
    .from(customersTable)
    .orderBy(desc(customersTable.createdAt));
  return res.json(rows);
});

router.post("/customers", async (req, res) => {
  const parsed = CreateCustomerBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "고객 정보가 올바르지 않습니다." });
  }
  const [created] = await db
    .insert(customersTable)
    .values(parsed.data)
    .returning();
  return res.status(201).json(created);
});

router.get("/customers/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [row] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.id, id));
  if (!row) return res.status(404).json({ error: "고객을 찾을 수 없습니다." });
  return res.json(row);
});

router.patch("/customers/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = UpdateCustomerBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "고객 정보가 올바르지 않습니다." });
  }
  const [updated] = await db
    .update(customersTable)
    .set(parsed.data)
    .where(eq(customersTable.id, id))
    .returning();
  if (!updated) return res.status(404).json({ error: "고객을 찾을 수 없습니다." });
  return res.json(updated);
});

router.delete("/customers/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(customersTable).where(eq(customersTable.id, id));
  return res.status(204).end();
});

export default router;
