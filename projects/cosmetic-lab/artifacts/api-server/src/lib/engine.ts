import type { Customer, Ingredient, Settings } from "@workspace/db";

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

type Dimensions = {
  moistureScore: number;
  soothingScore: number;
  elasticityScore: number;
  barrierScore: number;
  brighteningScore: number;
  troubleScore: number;
};

const BASE_BY_SKIN_TYPE: Record<string, Dimensions> = {
  건성: {
    moistureScore: 45,
    soothingScore: 65,
    elasticityScore: 60,
    barrierScore: 50,
    brighteningScore: 60,
    troubleScore: 70,
  },
  지성: {
    moistureScore: 70,
    soothingScore: 60,
    elasticityScore: 65,
    barrierScore: 65,
    brighteningScore: 60,
    troubleScore: 45,
  },
  복합성: {
    moistureScore: 58,
    soothingScore: 60,
    elasticityScore: 62,
    barrierScore: 60,
    brighteningScore: 60,
    troubleScore: 55,
  },
  민감성: {
    moistureScore: 55,
    soothingScore: 40,
    elasticityScore: 58,
    barrierScore: 42,
    brighteningScore: 58,
    troubleScore: 50,
  },
  중성: {
    moistureScore: 72,
    soothingScore: 72,
    elasticityScore: 72,
    barrierScore: 72,
    brighteningScore: 70,
    troubleScore: 72,
  },
};

const DEFAULT_BASE: Dimensions = {
  moistureScore: 62,
  soothingScore: 62,
  elasticityScore: 62,
  barrierScore: 62,
  brighteningScore: 62,
  troubleScore: 62,
};

const DIMENSION_LABELS: Record<keyof Dimensions, string> = {
  moistureScore: "보습",
  soothingScore: "진정",
  elasticityScore: "탄력",
  barrierScore: "피부 장벽",
  brighteningScore: "미백",
  troubleScore: "트러블 케어",
};

const CONCERN_EFFICACY: Record<keyof Dimensions, string> = {
  moistureScore: "보습",
  soothingScore: "진정",
  elasticityScore: "탄력",
  barrierScore: "장벽",
  brighteningScore: "미백",
  troubleScore: "트러블",
};

export type AnalysisResult = Dimensions & {
  overallScore: number;
  sensitivityWarning: boolean;
  lifestyleComment: string;
  recommendedProductType: string;
  engine: string;
};

export function analyzeCustomer(
  customer: Customer,
  settings: Settings | null,
): AnalysisResult {
  const base = customer.skinType
    ? (BASE_BY_SKIN_TYPE[customer.skinType] ?? DEFAULT_BASE)
    : DEFAULT_BASE;
  const d: Dimensions = { ...base };

  const wSleep = (settings?.weightSleep ?? 5) / 5;
  const wStress = (settings?.weightStress ?? 5) / 5;
  const wWater = (settings?.weightWater ?? 5) / 5;
  const wEnv = (settings?.weightEnvironment ?? 5) / 5;

  // Skin concerns lower the relevant dimensions
  const concerns = customer.skinConcerns ?? [];
  for (const c of concerns) {
    switch (c) {
      case "보습":
        d.moistureScore -= 18;
        break;
      case "진정":
        d.soothingScore -= 18;
        break;
      case "탄력":
        d.elasticityScore -= 18;
        break;
      case "주름":
        d.elasticityScore -= 15;
        d.brighteningScore -= 5;
        break;
      case "미백":
        d.brighteningScore -= 18;
        break;
      case "모공":
        d.troubleScore -= 10;
        d.soothingScore -= 5;
        break;
      case "트러블":
        d.troubleScore -= 18;
        break;
      case "피부 장벽":
      case "피부장벽":
        d.barrierScore -= 18;
        break;
    }
  }

  // Lifestyle adjustments
  const comments: string[] = [];
  const sleep = customer.sleepHours ?? 7;
  if (sleep < 6) {
    d.elasticityScore -= 10 * wSleep;
    d.soothingScore -= 6 * wSleep;
    comments.push(
      "수면 시간이 부족한 편으로 피부 탄력과 진정 케어에 신경 쓰는 것이 좋습니다.",
    );
  } else if (sleep >= 7) {
    d.elasticityScore += 4 * wSleep;
  }

  const stress = customer.stressLevel ?? "";
  if (stress.includes("높") || stress.includes("심")) {
    d.soothingScore -= 10 * wStress;
    d.troubleScore -= 8 * wStress;
    comments.push(
      "스트레스 수준이 높아 트러블과 민감 반응이 나타나기 쉬운 상태 경향입니다.",
    );
  } else if (stress.includes("낮")) {
    d.soothingScore += 3 * wStress;
  }

  const water = customer.waterIntake ?? "";
  if (water.includes("적") || water.includes("부족")) {
    d.moistureScore -= 10 * wWater;
    comments.push("수분 섭취가 적어 보습 관리가 특히 중요합니다.");
  } else if (water.includes("많") || water.includes("충분")) {
    d.moistureScore += 3 * wWater;
  }

  const outdoor = customer.outdoorActivity ?? "";
  if (outdoor.includes("많") || outdoor.includes("높")) {
    d.brighteningScore -= 8 * wEnv;
    d.barrierScore -= 5 * wEnv;
    comments.push(
      "야외 활동이 많아 자외선 및 외부 자극에 대한 장벽·미백 케어가 권장됩니다.",
    );
  }

  const env = customer.environmentFactors ?? [];
  for (const f of env) {
    if (f.includes("자외선")) {
      d.brighteningScore -= 7 * wEnv;
      d.barrierScore -= 3 * wEnv;
    } else if (f.includes("미세먼지") || f.includes("대기")) {
      d.troubleScore -= 7 * wEnv;
      d.barrierScore -= 4 * wEnv;
    } else if (f.includes("건조")) {
      d.moistureScore -= 8 * wEnv;
      d.barrierScore -= 4 * wEnv;
    } else if (f.includes("냉난방") || f.includes("실내")) {
      d.moistureScore -= 6 * wEnv;
    }
  }

  // Clamp all dimensions
  (Object.keys(d) as (keyof Dimensions)[]).forEach((k) => {
    d[k] = clamp(d[k]);
  });

  const overallScore = clamp(
    (d.moistureScore +
      d.soothingScore +
      d.elasticityScore +
      d.barrierScore +
      d.brighteningScore +
      d.troubleScore) /
      6,
  );

  const sensitivityWarning =
    customer.skinType === "민감성" ||
    (customer.sensitivity ?? "").includes("높") ||
    (customer.sensitivity ?? "").includes("매우") ||
    d.barrierScore < 45;

  // Lowest dimension drives recommended product type
  const sorted = (Object.keys(d) as (keyof Dimensions)[]).sort(
    (a, b) => d[a] - d[b],
  );
  const lowest = sorted[0];
  const productTypeMap: Record<keyof Dimensions, string> = {
    moistureScore: "크림",
    barrierScore: "크림",
    soothingScore: "세럼",
    troubleScore: "세럼",
    elasticityScore: "앰플",
    brighteningScore: "앰플",
  };
  const recommendedProductType =
    customer.preferredProductType?.trim() ||
    productTypeMap[lowest] ||
    settings?.defaultProductType ||
    "세럼";

  if (comments.length === 0) {
    comments.push(
      "전반적으로 균형 잡힌 피부 상태 경향으로, 현재 케어 루틴을 안정적으로 유지하는 것을 권장합니다.",
    );
  }
  comments.unshift(
    `현재 가장 케어가 필요한 영역은 '${DIMENSION_LABELS[lowest]}'입니다.`,
  );

  return {
    ...d,
    overallScore,
    sensitivityWarning,
    lifestyleComment: comments.join(" "),
    recommendedProductType,
    engine: process.env.OPENAI_API_KEY ? "AI + 규칙 기반 엔진" : "규칙 기반 엔진",
  };
}

export type FormulaResult = {
  formulaName: string;
  productType: string;
  mainIngredients: string[];
  subIngredients: string[];
  reason: string;
  suitabilityScore: number;
  stabilityScore: number;
  difficulty: string;
  estimatedCost: number;
  estimatedPrice: number;
  confidence: number;
  cautionNote: string;
};

export function recommendFormula(
  customer: Customer,
  analysis: AnalysisResult,
  ingredients: Ingredient[],
  settings: Settings | null,
): FormulaResult {
  const dims: (keyof Dimensions)[] = [
    "moistureScore",
    "soothingScore",
    "elasticityScore",
    "barrierScore",
    "brighteningScore",
    "troubleScore",
  ];
  const sorted = [...dims].sort((a, b) => analysis[a] - analysis[b]);
  const targetDims = sorted.slice(0, 3);

  const skinType = customer.skinType ?? "";
  const avoid = (customer.avoidIngredients ?? "")
    .split(/[,，\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const isUsable = (ing: Ingredient) => {
    if (avoid.some((a) => ing.name.includes(a))) return false;
    if (skinType && (ing.cautionSkinType ?? []).includes(skinType)) return false;
    return true;
  };

  const pickForDim = (dim: keyof Dimensions): Ingredient | undefined => {
    const keyword = CONCERN_EFFICACY[dim];
    const candidates = ingredients
      .filter(isUsable)
      .filter((ing) =>
        (ing.efficacy ?? []).some((e) => e.includes(keyword)),
      )
      .sort((a, b) => {
        const aFit = skinType && (a.suitableSkinType ?? []).includes(skinType) ? 1 : 0;
        const bFit = skinType && (b.suitableSkinType ?? []).includes(skinType) ? 1 : 0;
        if (aFit !== bFit) return bFit - aFit;
        return (b.stockQuantity ?? 0) - (a.stockQuantity ?? 0);
      });
    return candidates[0];
  };

  const mainSet = new Map<string, Ingredient>();
  for (const dim of targetDims) {
    const ing = pickForDim(dim);
    if (ing && !mainSet.has(ing.name)) mainSet.set(ing.name, ing);
  }
  // Ensure at least 2 main ingredients
  if (mainSet.size < 2) {
    for (const ing of ingredients.filter(isUsable)) {
      if (!mainSet.has(ing.name)) mainSet.set(ing.name, ing);
      if (mainSet.size >= 2) break;
    }
  }
  const mainIngredients = [...mainSet.values()];

  // Sub ingredients: compatible with mains, base/texture helpers
  const subSet = new Map<string, Ingredient>();
  const compatibleNames = new Set<string>();
  for (const ing of mainIngredients) {
    for (const c of ing.compatibleIngredients ?? []) compatibleNames.add(c);
  }
  for (const ing of ingredients.filter(isUsable)) {
    if (mainSet.has(ing.name)) continue;
    if (compatibleNames.has(ing.name)) subSet.set(ing.name, ing);
    if (subSet.size >= 2) break;
  }
  if (subSet.size < 2) {
    for (const ing of ingredients.filter(isUsable)) {
      if (mainSet.has(ing.name) || subSet.has(ing.name)) continue;
      subSet.set(ing.name, ing);
      if (subSet.size >= 2) break;
    }
  }
  const subIngredients = [...subSet.values()];

  // Stability: penalize caution pairs across all chosen ingredients
  const all = [...mainIngredients, ...subIngredients];
  let cautionPairs = 0;
  for (const a of all) {
    for (const b of all) {
      if (a.name === b.name) continue;
      if ((a.cautionIngredients ?? []).includes(b.name)) cautionPairs += 1;
    }
  }
  const stabilityScore = clamp(95 - cautionPairs * 12);

  // Suitability: how well chosen ingredients fit the skin type
  const fitCount = all.filter(
    (ing) => skinType && (ing.suitableSkinType ?? []).includes(skinType),
  ).length;
  const suitabilityScore = clamp(
    62 + (all.length ? (fitCount / all.length) * 30 : 0) + (analysis.sensitivityWarning ? -6 : 4),
  );

  // Data completeness drives confidence
  const filled = [
    customer.skinType,
    customer.skinConcerns?.length,
    customer.sleepHours,
    customer.stressLevel,
    customer.waterIntake,
    customer.outdoorActivity,
    customer.environmentFactors?.length,
  ].filter(Boolean).length;
  const confidence = clamp(60 + filled * 5);

  const estimatedCost = Math.round(
    all.reduce((sum, ing) => sum + (ing.unitCost ?? 1500), 0) * 1.4,
  );
  const margin = analysis.recommendedProductType === "앰플" ? 4.2 : 3.4;
  const estimatedPrice = Math.round((estimatedCost * margin) / 100) * 100;

  const difficulty =
    all.length >= 5 || cautionPairs > 0
      ? "상"
      : all.length >= 4
        ? "중"
        : "하";

  const productType =
    analysis.recommendedProductType ||
    customer.preferredProductType ||
    settings?.defaultProductType ||
    "세럼";

  const targetLabels = targetDims.map((dl) => DIMENSION_LABELS[dl]);
  const formulaName = `${customer.name ?? "고객"}님 맞춤 ${targetLabels[0]} 집중 ${productType}`;

  const reason = `피부 분석 결과 ${targetLabels.join(", ")} 영역의 케어 우선순위가 높게 나타났습니다. ${mainIngredients
    .map((m) => `'${m.name}'`)
    .join(", ")}을(를) 주요 소재로 구성하여 해당 고민에 집중하고, ${subIngredients
    .map((s) => `'${s.name}'`)
    .join(", ")}으로 사용감과 안정성을 보완했습니다. ${skinType ? `${skinType} 피부 타입` : "피부 타입"}에 적합한 조합으로 설계되었습니다.`;

  const cautions: string[] = [];
  if (analysis.sensitivityWarning)
    cautions.push("민감 반응 경향이 있어 첩포(패치) 테스트 후 사용을 권장합니다.");
  if (cautionPairs > 0)
    cautions.push("일부 소재 간 배합 안정성 검토가 필요합니다. 제형 안정화 테스트를 진행하세요.");
  if (avoid.length > 0)
    cautions.push(`고객 회피 성분(${avoid.join(", ")})은 배합에서 제외했습니다.`);
  if (cautions.length === 0)
    cautions.push("표준 사용 기준 내에서 안정적인 조합입니다.");

  return {
    formulaName,
    productType,
    mainIngredients: mainIngredients.map((m) => m.name),
    subIngredients: subIngredients.map((s) => s.name),
    reason,
    suitabilityScore,
    stabilityScore,
    difficulty,
    estimatedCost,
    estimatedPrice,
    confidence,
    cautionNote: cautions.join(" "),
  };
}
