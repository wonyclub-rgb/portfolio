import { Router, type IRouter } from "express";
import { db, historyTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.get("/history", requireAuth, async (_req, res) => {
  const rows = await db
    .select()
    .from(historyTable)
    .orderBy(desc(historyTable.processedAt));
  res.json(
    rows.map((r) => ({ ...r, processedAt: r.processedAt.toISOString() })),
  );
});

export default router;
