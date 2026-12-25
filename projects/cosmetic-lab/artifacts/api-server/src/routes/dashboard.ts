import { Router, type IRouter } from "express";
import {
  db,
  customersTable,
  skinAnalysesTable,
  formulasTable,
  productsTable,
  manufacturingOrdersTable,
  qualityTestsTable,
  b2bClientsTable,
  adCampaignsTable,
} from "@workspace/db";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res) => {
  const customers = await db.select().from(customersTable);
  const analyses = await db.select().from(skinAnalysesTable);
  const formulas = await db.select().from(formulasTable);
  const products = await db.select().from(productsTable);
  const orders = await db.select().from(manufacturingOrdersTable);
  const quality = await db.select().from(qualityTestsTable);
  const b2b = await db.select().from(b2bClientsTable);
  const campaigns = await db.select().from(adCampaignsTable);

  const today = new Date().toDateString();
  const todayAnalyses = analyses.filter(
    (a) => new Date(a.createdAt).toDateString() === today,
  ).length;

  const countType = (type: string) =>
    products.filter((p) => p.productType === type).length +
    formulas.filter((f) => f.productType === type).length;

  const qualityPendingCount = quality.filter(
    (q) => !q.finalResult || q.finalResult === "보완필요" || q.finalResult === "검사중",
  ).length;

  const b2bRequestCount = b2b.filter(
    (c) => c.consultationStatus === "신규" || c.consultationStatus === "상담중",
  ).length;

  const productRevenue = products.reduce(
    (sum, p) => sum + (p.expectedPrice ?? 0) * (p.productionQuantity ?? 0),
    0,
  );
  const adRevenue = campaigns.reduce((sum, c) => sum + (c.revenue ?? 0), 0);
  const b2bRevenue = b2b.reduce((sum, c) => sum + (c.estimatedQuote ?? 0), 0);

  return res.json({
    totalCustomers: customers.length,
    todayAnalyses,
    totalFormulas: formulas.length,
    ampouleCount: countType("앰플"),
    creamCount: countType("크림"),
    serumCount: countType("세럼"),
    manufacturingOrderCount: orders.length,
    qualityPendingCount,
    b2bRequestCount,
    expectedRevenue: Math.round(productRevenue + adRevenue + b2bRevenue),
    repurchaseIntentCount: quality.filter(
      (q) => (q.customerFeedback ?? "").includes("재구매") || q.finalResult === "통과",
    ).length,
  });
});

router.get("/dashboard/charts", async (_req, res) => {
  const customers = await db.select().from(customersTable);
  const analyses = await db.select().from(skinAnalysesTable);
  const formulas = await db.select().from(formulasTable);
  const products = await db.select().from(productsTable);
  const quality = await db.select().from(qualityTestsTable);
  const campaigns = await db.select().from(adCampaignsTable);
  const b2b = await db.select().from(b2bClientsTable);

  // Skin concern distribution
  const concernCounts = new Map<string, number>();
  for (const c of customers) {
    for (const concern of c.skinConcerns ?? []) {
      concernCounts.set(concern, (concernCounts.get(concern) ?? 0) + 1);
    }
  }
  const skinConcernDistribution = [...concernCounts.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Product type ratio
  const typeCounts = new Map<string, number>();
  for (const p of [...products, ...formulas]) {
    const t = p.productType ?? "기타";
    typeCounts.set(t, (typeCounts.get(t) ?? 0) + 1);
  }
  const productTypeRatio = [...typeCounts.entries()].map(([name, value]) => ({
    name,
    value,
  }));

  // Monthly analyses (last 6 months)
  const monthlyAnalyses: { name: string; value: number }[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = `${d.getMonth() + 1}월`;
    const count = analyses.filter((a) => {
      const ad = new Date(a.createdAt);
      return (
        ad.getFullYear() === d.getFullYear() && ad.getMonth() === d.getMonth()
      );
    }).length;
    monthlyAnalyses.push({ name: label, value: count });
  }

  // Ingredient frequency
  const ingCounts = new Map<string, number>();
  for (const f of formulas) {
    for (const m of [...(f.mainIngredients ?? []), ...(f.subIngredients ?? [])]) {
      ingCounts.set(m, (ingCounts.get(m) ?? 0) + 1);
    }
  }
  const ingredientFrequency = [...ingCounts.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  // Satisfaction trend (avg overall score by month)
  const satisfactionTrend: { name: string; value: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = `${d.getMonth() + 1}월`;
    const monthAnalyses = analyses.filter((a) => {
      const ad = new Date(a.createdAt);
      return (
        ad.getFullYear() === d.getFullYear() && ad.getMonth() === d.getMonth()
      );
    });
    const avg = monthAnalyses.length
      ? Math.round(
          monthAnalyses.reduce((s, a) => s + a.overallScore, 0) /
            monthAnalyses.length,
        )
      : 0;
    satisfactionTrend.push({ name: label, value: avg });
  }

  // Revenue ratio: B2C(제품) vs B2B vs 광고
  const productRevenue = products.reduce(
    (sum, p) => sum + (p.expectedPrice ?? 0) * (p.productionQuantity ?? 0),
    0,
  );
  const b2bRevenue = b2b.reduce((sum, c) => sum + (c.estimatedQuote ?? 0), 0);
  const adRevenue = campaigns.reduce((sum, c) => sum + (c.revenue ?? 0), 0);
  const revenueRatio = [
    { name: "B2C 맞춤제품", value: Math.round(productRevenue) },
    { name: "B2B/OEM", value: Math.round(b2bRevenue) },
    { name: "광고/마케팅", value: Math.round(adRevenue) },
  ];

  void quality;

  return res.json({
    skinConcernDistribution,
    productTypeRatio,
    monthlyAnalyses,
    ingredientFrequency,
    satisfactionTrend,
    revenueRatio,
  });
});

export default router;
