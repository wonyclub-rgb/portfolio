import { Router, type IRouter } from "express";
import { db, settingsTable, rulesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateRuleBody, UpdateSettingsBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { parseId } from "../lib/params";

const router: IRouter = Router();

async function ensureSettingsRow() {
  const [s] = await db.select().from(settingsTable).limit(1);
  if (s) return s;
  const [created] = await db.insert(settingsTable).values({}).returning();
  return created!;
}

function serializeSettings(s: typeof settingsTable.$inferSelect) {
  return {
    companyName: s.companyName,
    defaultCreditAccount: s.defaultCreditAccount,
    vatIncluded: s.vatIncluded,
    confidenceThreshold: s.confidenceThreshold,
    hasApiKey: Boolean(s.apiKey && s.apiKey.length > 0),
  };
}

router.get("/settings", requireAuth, async (_req, res) => {
  const s = await ensureSettingsRow();
  res.json(serializeSettings(s));
});

router.put("/settings", requireAuth, async (req, res) => {
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const current = await ensureSettingsRow();
  const [updated] = await db
    .update(settingsTable)
    .set(parsed.data)
    .where(eq(settingsTable.id, current.id))
    .returning();
  res.json(serializeSettings(updated!));
});

router.get("/rules", requireAuth, async (_req, res) => {
  const rows = await db.select().from(rulesTable).orderBy(rulesTable.id);
  res.json(rows);
});

router.post("/rules", requireAuth, async (req, res) => {
  const parsed = CreateRuleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const [row] = await db
    .insert(rulesTable)
    .values({
      keyword: parsed.data.keyword,
      account: parsed.data.account,
      debitAccount: parsed.data.debitAccount || parsed.data.account,
    })
    .returning();
  res.status(201).json(row);
});

router.delete("/rules/:id", requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: "잘못된 ID입니다." });
    return;
  }
  await db.delete(rulesTable).where(eq(rulesTable.id, id));
  res.json({ ok: true });
});

export default router;
