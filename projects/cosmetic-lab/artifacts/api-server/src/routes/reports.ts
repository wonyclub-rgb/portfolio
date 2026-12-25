import { Router, type IRouter } from "express";
import {
  db,
  customersTable,
  skinAnalysesTable,
  formulasTable,
  productsTable,
  manufacturingOrdersTable,
} from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router: IRouter = Router();

function buildLifestyleTips(
  customer: { sleepHours: number | null; stressLevel: string | null; waterIntake: string | null; outdoorActivity: string | null; environmentFactors: string[] | null },
): string[] {
  const tips: string[] = [];
  if ((customer.sleepHours ?? 7) < 6)
    tips.push("하루 7시간 이상의 충분한 수면으로 피부 회복과 탄력 관리를 도와주세요.");
  if ((customer.stressLevel ?? "").includes("높"))
    tips.push("규칙적인 휴식과 스트레스 관리로 트러블 및 민감 반응을 완화하세요.");
  if ((customer.waterIntake ?? "").includes("적") || (customer.waterIntake ?? "").includes("부족"))
    tips.push("하루 1.5~2L의 수분 섭취로 피부 보습 밸런스를 유지하세요.");
  if ((customer.outdoorActivity ?? "").includes("많"))
    tips.push("야외 활동 시 자외선 차단제를 꼼꼼히 사용해 피부 장벽을 보호하세요.");
  if ((customer.environmentFactors ?? []).some((f) => f.includes("미세먼지")))
    tips.push("외출 후 이중 세안으로 미세먼지 잔여물을 깨끗이 제거하세요.");
  if ((customer.environmentFactors ?? []).some((f) => f.includes("건조") || f.includes("냉난방")))
    tips.push("건조한 실내 환경에서는 가습과 수분 미스트로 보습을 보완하세요.");
  if (tips.length === 0)
    tips.push("현재의 건강한 생활 습관을 유지하며 꾸준한 기초 케어를 이어가세요.");
  return tips;
}

router.get("/customers/:id/report", async (req, res) => {
  const id = Number(req.params.id);
  const [customer] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.id, id));
  if (!customer) return res.status(404).json({ error: "고객을 찾을 수 없습니다." });

  const [analysis] = await db
    .select()
    .from(skinAnalysesTable)
    .where(eq(skinAnalysesTable.customerId, id))
    .orderBy(desc(skinAnalysesTable.createdAt))
    .limit(1);

  const formulas = await db
    .select()
    .from(formulasTable)
    .where(eq(formulasTable.customerId, id))
    .orderBy(desc(formulasTable.createdAt));

  const products = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.customerId, id))
    .orderBy(desc(productsTable.createdAt));

  const orders = await db
    .select()
    .from(manufacturingOrdersTable)
    .where(eq(manufacturingOrdersTable.customerId, id))
    .orderBy(desc(manufacturingOrdersTable.createdAt));

  return res.json({
    customer,
    analysis: analysis ? { ...analysis, customerName: customer.name } : null,
    formulas: formulas.map((f) => ({ ...f, customerName: customer.name })),
    products: products.map((p) => ({ ...p, customerName: customer.name })),
    manufacturingOrders: orders.map((o) => ({
      ...o,
      customerName: customer.name,
    })),
    lifestyleTips: buildLifestyleTips(customer),
  });
});

export default router;
