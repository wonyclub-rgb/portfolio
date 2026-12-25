import { Router, type IRouter } from "express";
import { db, settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateSettingsBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { serializeSettings } from "../lib/serializers";

const router: IRouter = Router();
router.use(requireAuth);

async function getOrCreateSettings() {
  const [existing] = await db.select().from(settingsTable).limit(1);
  if (existing) return existing;
  const [created] = await db.insert(settingsTable).values({}).returning();
  return created;
}

router.get("/settings", async (_req, res) => {
  const row = await getOrCreateSettings();
  res.json(serializeSettings(row));
});

router.patch("/settings", async (req, res) => {
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const d = parsed.data;
  const current = await getOrCreateSettings();
  const [row] = await db
    .update(settingsTable)
    .set({
      ...(d.hospitalName !== undefined ? { hospitalName: d.hospitalName } : {}),
      ...(d.hospitalPhone !== undefined ? { hospitalPhone: d.hospitalPhone } : {}),
      ...(d.hospitalAddress !== undefined
        ? { hospitalAddress: d.hospitalAddress }
        : {}),
      ...(d.openingHours !== undefined ? { openingHours: d.openingHours } : {}),
      ...(d.kakaoApiKey !== undefined && d.kakaoApiKey !== ""
        ? { kakaoApiKey: d.kakaoApiKey }
        : {}),
      ...(d.smsApiKey !== undefined && d.smsApiKey !== ""
        ? { smsApiKey: d.smsApiKey }
        : {}),
      ...(d.pushEnabled !== undefined ? { pushEnabled: d.pushEnabled } : {}),
      updatedAt: new Date(),
    })
    .where(eq(settingsTable.id, current.id))
    .returning();
  res.json(serializeSettings(row));
});

export default router;
