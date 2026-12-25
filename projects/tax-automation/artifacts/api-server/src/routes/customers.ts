import { Router, type IRouter } from "express";
import { db, customersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateCustomerBody, UpdateCustomerBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { parseId } from "../lib/params";

const router: IRouter = Router();

function serialize(c: typeof customersTable.$inferSelect) {
  return { ...c, createdAt: c.createdAt.toISOString() };
}

router.get("/customers", requireAuth, async (_req, res) => {
  const rows = await db.select().from(customersTable).orderBy(customersTable.id);
  res.json(rows.map(serialize));
});

router.post("/customers", requireAuth, async (req, res) => {
  const parsed = CreateCustomerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const [row] = await db
    .insert(customersTable)
    .values(parsed.data)
    .returning();
  res.status(201).json(serialize(row!));
});

router.get("/customers/:id", requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "잘못된 ID입니다." });
    return;
  }
  const [row] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.id, id));
  if (!row) {
    res.status(404).json({ error: "고객사를 찾을 수 없습니다." });
    return;
  }
  res.json(serialize(row));
});

router.put("/customers/:id", requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "잘못된 ID입니다." });
    return;
  }
  const parsed = UpdateCustomerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const [row] = await db
    .update(customersTable)
    .set(parsed.data)
    .where(eq(customersTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "고객사를 찾을 수 없습니다." });
    return;
  }
  res.json(serialize(row));
});

router.delete("/customers/:id", requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "잘못된 ID입니다." });
    return;
  }
  await db.delete(customersTable).where(eq(customersTable.id, id));
  res.json({ ok: true });
});

export default router;
