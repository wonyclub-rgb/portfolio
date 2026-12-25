import { Router, type IRouter } from "express";
import {
  db,
  customersTable,
  skinAnalysesTable,
  formulasTable,
  ingredientsTable,
  settingsTable,
} from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { analyzeCustomer, recommendFormula } from "../lib/engine";

const router: IRouter = Router();

async function getSettings() {
  const [s] = await db.select().from(settingsTable).limit(1);
  return s ?? null;
}

function withCustomerName<T extends { customerId: number | null }>(
  row: T,
  name: string | null,
): T & { customerName: string | null } {
  return { ...row, customerName: name };
}

router.get("/analyses", async (_req, res) => {
  const rows = await db
    .select()
    .from(skinAnalysesTable)
    .orderBy(desc(skinAnalysesTable.createdAt));
  const customers = await db.select().from(customersTable);
  const nameById = new Map(customers.map((c) => [c.id, c.name]));
  return res.json(rows.map((r) => withCustomerName(r, nameById.get(r.customerId) ?? null)));
});

router.post("/customers/:id/analyze", async (req, res) => {
  const id = Number(req.params.id);
  const [customer] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.id, id));
  if (!customer) return res.status(404).json({ error: "고객을 찾을 수 없습니다." });

  const settings = await getSettings();
  const result = analyzeCustomer(customer, settings);
  const [created] = await db
    .insert(skinAnalysesTable)
    .values({ customerId: id, ...result })
    .returning();
  return res.status(201).json(withCustomerName(created, customer.name));
});

router.get("/customers/:id/analysis", async (req, res) => {
  const id = Number(req.params.id);
  const [latest] = await db
    .select()
    .from(skinAnalysesTable)
    .where(eq(skinAnalysesTable.customerId, id))
    .orderBy(desc(skinAnalysesTable.createdAt))
    .limit(1);
  if (!latest)
    return res.status(404).json({ error: "분석 결과가 아직 없습니다." });
  const [customer] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.id, id));
  return res.json(withCustomerName(latest, customer?.name ?? null));
});

router.post("/customers/:id/recommend", async (req, res) => {
  const id = Number(req.params.id);
  const [customer] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.id, id));
  if (!customer) return res.status(404).json({ error: "고객을 찾을 수 없습니다." });

  const settings = await getSettings();
  let [analysis] = await db
    .select()
    .from(skinAnalysesTable)
    .where(eq(skinAnalysesTable.customerId, id))
    .orderBy(desc(skinAnalysesTable.createdAt))
    .limit(1);

  let analysisResult;
  if (analysis) {
    analysisResult = analysis;
  } else {
    analysisResult = analyzeCustomer(customer, settings);
    [analysis] = await db
      .insert(skinAnalysesTable)
      .values({ customerId: id, ...analysisResult })
      .returning();
  }

  const ingredients = await db.select().from(ingredientsTable);
  const formula = recommendFormula(
    customer,
    {
      moistureScore: analysisResult.moistureScore,
      soothingScore: analysisResult.soothingScore,
      elasticityScore: analysisResult.elasticityScore,
      barrierScore: analysisResult.barrierScore,
      brighteningScore: analysisResult.brighteningScore,
      troubleScore: analysisResult.troubleScore,
      overallScore: analysisResult.overallScore,
      sensitivityWarning: analysisResult.sensitivityWarning,
      lifestyleComment: analysisResult.lifestyleComment ?? "",
      recommendedProductType: analysisResult.recommendedProductType ?? "세럼",
      engine: analysisResult.engine ?? "규칙 기반 엔진",
    },
    ingredients,
    settings,
  );

  const [created] = await db
    .insert(formulasTable)
    .values({ customerId: id, ...formula })
    .returning();
  return res.status(201).json(withCustomerName(created, customer.name));
});

export default router;
