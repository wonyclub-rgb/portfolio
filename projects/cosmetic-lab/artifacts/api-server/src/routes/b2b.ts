import { Router, type IRouter } from "express";
import { db, b2bClientsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateB2bClientBody, UpdateB2bClientBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/b2b-clients", async (_req, res) => {
  const rows = await db
    .select()
    .from(b2bClientsTable)
    .orderBy(desc(b2bClientsTable.createdAt));
  return res.json(rows);
});

router.post("/b2b-clients", async (req, res) => {
  const parsed = CreateB2bClientBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "B2B 정보가 올바르지 않습니다." });
  }
  const [created] = await db
    .insert(b2bClientsTable)
    .values(parsed.data)
    .returning();
  return res.status(201).json(created);
});

router.get("/b2b-clients/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [row] = await db
    .select()
    .from(b2bClientsTable)
    .where(eq(b2bClientsTable.id, id));
  if (!row) return res.status(404).json({ error: "B2B 고객을 찾을 수 없습니다." });
  return res.json(row);
});

router.patch("/b2b-clients/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = UpdateB2bClientBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "B2B 정보가 올바르지 않습니다." });
  }
  const [updated] = await db
    .update(b2bClientsTable)
    .set(parsed.data)
    .where(eq(b2bClientsTable.id, id))
    .returning();
  if (!updated)
    return res.status(404).json({ error: "B2B 고객을 찾을 수 없습니다." });
  return res.json(updated);
});

router.delete("/b2b-clients/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(b2bClientsTable).where(eq(b2bClientsTable.id, id));
  return res.status(204).end();
});

export default router;
