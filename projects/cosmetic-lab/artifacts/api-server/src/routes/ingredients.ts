import { Router, type IRouter } from "express";
import { db, ingredientsTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import { CreateIngredientBody, UpdateIngredientBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/ingredients", async (_req, res) => {
  const rows = await db
    .select()
    .from(ingredientsTable)
    .orderBy(asc(ingredientsTable.name));
  return res.json(rows);
});

router.post("/ingredients", async (req, res) => {
  const parsed = CreateIngredientBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "원료 정보가 올바르지 않습니다." });
  }
  const [created] = await db
    .insert(ingredientsTable)
    .values(parsed.data)
    .returning();
  return res.status(201).json(created);
});

router.get("/ingredients/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [row] = await db
    .select()
    .from(ingredientsTable)
    .where(eq(ingredientsTable.id, id));
  if (!row) return res.status(404).json({ error: "원료를 찾을 수 없습니다." });
  return res.json(row);
});

router.patch("/ingredients/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = UpdateIngredientBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "원료 정보가 올바르지 않습니다." });
  }
  const [updated] = await db
    .update(ingredientsTable)
    .set(parsed.data)
    .where(eq(ingredientsTable.id, id))
    .returning();
  if (!updated) return res.status(404).json({ error: "원료를 찾을 수 없습니다." });
  return res.json(updated);
});

router.delete("/ingredients/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(ingredientsTable).where(eq(ingredientsTable.id, id));
  return res.status(204).end();
});

export default router;
