import { Router, type IRouter } from "express";
import { db, manufacturingOrdersTable, customersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateManufacturingOrderBody,
  UpdateManufacturingOrderBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function genOrderNumber() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate(),
  ).padStart(2, "0")}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `MO-${ymd}-${rand}`;
}

router.get("/manufacturing-orders", async (_req, res) => {
  const rows = await db
    .select()
    .from(manufacturingOrdersTable)
    .orderBy(desc(manufacturingOrdersTable.createdAt));
  const customers = await db.select().from(customersTable);
  const nameById = new Map(customers.map((c) => [c.id, c.name]));
  return res.json(
    rows.map((r) => ({
      ...r,
      customerName: r.customerId ? (nameById.get(r.customerId) ?? null) : null,
    })),
  );
});

router.post("/manufacturing-orders", async (req, res) => {
  const parsed = CreateManufacturingOrderBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "제조 지시 정보가 올바르지 않습니다." });
  }
  const [created] = await db
    .insert(manufacturingOrdersTable)
    .values({
      ...parsed.data,
      orderNumber: genOrderNumber(),
      status: parsed.data.status ?? "처방 확정",
    })
    .returning();
  return res.status(201).json(created);
});

router.get("/manufacturing-orders/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [row] = await db
    .select()
    .from(manufacturingOrdersTable)
    .where(eq(manufacturingOrdersTable.id, id));
  if (!row) return res.status(404).json({ error: "제조 지시를 찾을 수 없습니다." });
  return res.json(row);
});

router.patch("/manufacturing-orders/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = UpdateManufacturingOrderBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "제조 지시 정보가 올바르지 않습니다." });
  }
  const [updated] = await db
    .update(manufacturingOrdersTable)
    .set(parsed.data)
    .where(eq(manufacturingOrdersTable.id, id))
    .returning();
  if (!updated)
    return res.status(404).json({ error: "제조 지시를 찾을 수 없습니다." });
  return res.json(updated);
});

router.delete("/manufacturing-orders/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db
    .delete(manufacturingOrdersTable)
    .where(eq(manufacturingOrdersTable.id, id));
  return res.status(204).end();
});

export default router;
