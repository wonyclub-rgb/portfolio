import { Router, type IRouter } from "express";
import { db, settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateSettingsBody } from "@workspace/api-zod";

const router: IRouter = Router();

async function ensureSettings() {
  const [existing] = await db.select().from(settingsTable).limit(1);
  if (existing) return existing;
  const [created] = await db
    .insert(settingsTable)
    .values({
      companyName: "샘플코스메틱",
      logoText: "AI Cosmetic Lab",
      defaultProductType: "세럼",
      scoreThreshold: 70,
      weightSleep: 5,
      weightStress: 5,
      weightWater: 5,
      weightEnvironment: 5,
      manufacturingSteps: [
        "처방 확정",
        "원료 칭량",
        "수상 조제",
        "유상 조제",
        "유화/혼합",
        "냉각/안정화",
        "충전",
        "포장",
        "품질 검사",
        "출고",
      ],
      qualityCheckItems: [
        "pH 측정",
        "점도 확인",
        "색상 확인",
        "향취 확인",
        "사용감 평가",
        "안정성 평가",
      ],
    })
    .returning();
  return created;
}

function serialize(s: Awaited<ReturnType<typeof ensureSettings>>) {
  return { ...s, aiApiKeyConfigured: !!process.env.OPENAI_API_KEY };
}

router.get("/settings", async (_req, res) => {
  const settings = await ensureSettings();
  return res.json(serialize(settings));
});

router.put("/settings", async (req, res) => {
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "잘못된 설정 값입니다." });
  }
  const current = await ensureSettings();
  const [updated] = await db
    .update(settingsTable)
    .set(parsed.data)
    .where(eq(settingsTable.id, current.id))
    .returning();
  return res.json(serialize(updated));
});

export default router;
