import { Router, type IRouter } from "express";
import { db, formulasTable, customersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateFormulaBody, UpdateFormulaBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/formulas", async (_req, res) => {
  const rows = await db
    .select()
    .from(formulasTable)
    .orderBy(desc(formulasTable.createdAt));
  const customers = await db.select().from(customersTable);
  const nameById = new Map(customers.map((c) => [c.id, c.name]));
  return res.json(
    rows.map((r) => ({
      ...r,
      customerName: r.customerId ? (nameById.get(r.customerId) ?? null) : null,
    })),
  );
});

router.post("/formulas", async (req, res) => {
  const parsed = CreateFormulaBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "조합 정보가 올바르지 않습니다." });
  }
  const [created] = await db
    .insert(formulasTable)
    .values(parsed.data)
    .returning();
  return res.status(201).json(created);
});

router.get("/formulas/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [row] = await db
    .select()
    .from(formulasTable)
    .where(eq(formulasTable.id, id));
  if (!row) return res.status(404).json({ error: "조합을 찾을 수 없습니다." });
  return res.json(row);
});

router.patch("/formulas/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = UpdateFormulaBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "조합 정보가 올바르지 않습니다." });
  }
  const [updated] = await db
    .update(formulasTable)
    .set(parsed.data)
    .where(eq(formulasTable.id, id))
    .returning();
  if (!updated) return res.status(404).json({ error: "조합을 찾을 수 없습니다." });
  return res.json(updated);
});

router.delete("/formulas/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(formulasTable).where(eq(formulasTable.id, id));
  return res.status(204).end();
});

export default router;
