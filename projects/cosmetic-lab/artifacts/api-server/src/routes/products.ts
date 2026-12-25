import { Router, type IRouter } from "express";
import { db, productsTable, customersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateProductBody, UpdateProductBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/products", async (_req, res) => {
  const rows = await db
    .select()
    .from(productsTable)
    .orderBy(desc(productsTable.createdAt));
  const customers = await db.select().from(customersTable);
  const nameById = new Map(customers.map((c) => [c.id, c.name]));
  return res.json(
    rows.map((r) => ({
      ...r,
      customerName: r.customerId ? (nameById.get(r.customerId) ?? null) : null,
    })),
  );
});

router.post("/products", async (req, res) => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "제품 정보가 올바르지 않습니다." });
  }
  const [created] = await db.insert(productsTable).values(parsed.data).returning();
  return res.status(201).json(created);
});

router.get("/products/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [row] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, id));
  if (!row) return res.status(404).json({ error: "제품을 찾을 수 없습니다." });
  return res.json(row);
});

router.patch("/products/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "제품 정보가 올바르지 않습니다." });
  }
  const [updated] = await db
    .update(productsTable)
    .set(parsed.data)
    .where(eq(productsTable.id, id))
    .returning();
  if (!updated) return res.status(404).json({ error: "제품을 찾을 수 없습니다." });
  return res.json(updated);
});

router.delete("/products/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(productsTable).where(eq(productsTable.id, id));
  return res.status(204).end();
});

export default router;
