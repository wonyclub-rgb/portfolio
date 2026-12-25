import {
  db,
  pool,
  usersTable,
  settingsTable,
  customersTable,
  ingredientsTable,
  formulasTable,
  productsTable,
  manufacturingOrdersTable,
  qualityTestsTable,
  b2bClientsTable,
  adCampaignsTable,
  skinAnalysesTable,
} from "@workspace/db";
import { analyzeCustomer, recommendFormula } from "./lib/engine";

const PRODUCT_TYPES = ["앰플", "크림", "세럼"] as const;

async function clearAll() {
  await db.delete(qualityTestsTable);
  await db.delete(manufacturingOrdersTable);
  await db.delete(productsTable);
  await db.delete(formulasTable);
  await db.delete(skinAnalysesTable);
  await db.delete(customersTable);
  await db.delete(ingredientsTable);
  await db.delete(adCampaignsTable);
  await db.delete(b2bClientsTable);
  await db.delete(settingsTable);
  await db.delete(usersTable);
}

async function seed() {
  await clearAll();

  await db.insert(usersTable).values([
    { username: "admin", password: "demo1234", role: "관리자" },
    { username: "user", password: "demo5678", role: "연구원" },
  ]);

  await db.insert(settingsTable).values({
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
  });

  // Ingredients
  const ingredientData = [
    {
      name: "히알루론산",
      efficacy: ["보습", "수분 장벽"],
      suitableSkinType: ["건성", "복합성", "민감성", "중성", "지성"],
      cautionSkinType: [],
      recommendedRatio: "1.0~2.0%",
      compatibleIngredients: ["판테놀", "세라마이드", "베타글루칸"],
      cautionIngredients: [],
      productTypes: ["앰플", "크림", "세럼"],
      unitCost: 3200,
      stockQuantity: 480,
    },
    {
      name: "나이아신아마이드",
      efficacy: ["미백", "피지 조절", "장벽"],
      suitableSkinType: ["지성", "복합성", "중성"],
      cautionSkinType: ["민감성"],
      recommendedRatio: "2.0~5.0%",
      compatibleIngredients: ["히알루론산", "아연PCA"],
      cautionIngredients: ["비타민C 원액"],
      productTypes: ["앰플", "세럼"],
      unitCost: 2800,
      stockQuantity: 360,
    },
    {
      name: "비타민C 유도체",
      efficacy: ["미백", "탄력", "항산화"],
      suitableSkinType: ["중성", "복합성", "지성"],
      cautionSkinType: ["민감성"],
      recommendedRatio: "1.0~3.0%",
      compatibleIngredients: ["비타민E", "페룰산"],
      cautionIngredients: ["레티놀"],
      productTypes: ["앰플", "세럼"],
      unitCost: 5400,
      stockQuantity: 210,
    },
    {
      name: "레티놀",
      efficacy: ["탄력", "주름 개선"],
      suitableSkinType: ["중성", "지성"],
      cautionSkinType: ["민감성", "건성"],
      recommendedRatio: "0.1~0.5%",
      compatibleIngredients: ["스쿠알란", "세라마이드"],
      cautionIngredients: ["비타민C 유도체", "AHA"],
      productTypes: ["앰플", "크림"],
      unitCost: 6800,
      stockQuantity: 150,
    },
    {
      name: "세라마이드",
      efficacy: ["장벽", "보습", "진정"],
      suitableSkinType: ["건성", "민감성", "복합성", "중성"],
      cautionSkinType: [],
      recommendedRatio: "0.5~1.5%",
      compatibleIngredients: ["히알루론산", "콜레스테롤", "판테놀"],
      cautionIngredients: [],
      productTypes: ["크림", "세럼"],
      unitCost: 4600,
      stockQuantity: 300,
    },
    {
      name: "판테놀",
      efficacy: ["진정", "보습", "장벽"],
      suitableSkinType: ["건성", "민감성", "복합성", "중성", "지성"],
      cautionSkinType: [],
      recommendedRatio: "1.0~3.0%",
      compatibleIngredients: ["히알루론산", "마데카소사이드", "세라마이드"],
      cautionIngredients: [],
      productTypes: ["앰플", "크림", "세럼"],
      unitCost: 2100,
      stockQuantity: 520,
    },
    {
      name: "마데카소사이드",
      efficacy: ["진정", "장벽", "재생"],
      suitableSkinType: ["민감성", "건성", "복합성"],
      cautionSkinType: [],
      recommendedRatio: "0.1~0.5%",
      compatibleIngredients: ["판테놀", "센텔라추출물"],
      cautionIngredients: [],
      productTypes: ["앰플", "크림", "세럼"],
      unitCost: 5200,
      stockQuantity: 240,
    },
    {
      name: "센텔라추출물",
      efficacy: ["진정", "트러블"],
      suitableSkinType: ["민감성", "지성", "복합성"],
      cautionSkinType: [],
      recommendedRatio: "1.0~5.0%",
      compatibleIngredients: ["마데카소사이드", "판테놀"],
      cautionIngredients: [],
      productTypes: ["세럼", "크림"],
      unitCost: 3000,
      stockQuantity: 410,
    },
    {
      name: "아데노신",
      efficacy: ["주름 개선", "탄력"],
      suitableSkinType: ["중성", "건성", "복합성", "민감성"],
      cautionSkinType: [],
      recommendedRatio: "0.04%",
      compatibleIngredients: ["펩타이드", "히알루론산"],
      cautionIngredients: [],
      productTypes: ["앰플", "크림", "세럼"],
      unitCost: 4100,
      stockQuantity: 280,
    },
    {
      name: "펩타이드 콤플렉스",
      efficacy: ["탄력", "주름 개선", "장벽"],
      suitableSkinType: ["중성", "건성", "복합성"],
      cautionSkinType: [],
      recommendedRatio: "2.0~5.0%",
      compatibleIngredients: ["아데노신", "히알루론산"],
      cautionIngredients: [],
      productTypes: ["앰플", "세럼"],
      unitCost: 7200,
      stockQuantity: 130,
    },
    {
      name: "아연PCA",
      efficacy: ["피지 조절", "트러블"],
      suitableSkinType: ["지성", "복합성"],
      cautionSkinType: ["건성"],
      recommendedRatio: "0.5~1.0%",
      compatibleIngredients: ["나이아신아마이드", "살리실산"],
      cautionIngredients: [],
      productTypes: ["세럼"],
      unitCost: 2600,
      stockQuantity: 320,
    },
    {
      name: "살리실산(BHA)",
      efficacy: ["트러블", "모공", "각질"],
      suitableSkinType: ["지성", "복합성"],
      cautionSkinType: ["민감성", "건성"],
      recommendedRatio: "0.5~2.0%",
      compatibleIngredients: ["아연PCA", "센텔라추출물"],
      cautionIngredients: ["레티놀"],
      productTypes: ["세럼"],
      unitCost: 2400,
      stockQuantity: 260,
    },
    {
      name: "녹차추출물",
      efficacy: ["항산화", "진정", "피지 조절"],
      suitableSkinType: ["지성", "복합성", "민감성", "중성"],
      cautionSkinType: [],
      recommendedRatio: "1.0~5.0%",
      compatibleIngredients: ["나이아신아마이드", "센텔라추출물"],
      cautionIngredients: [],
      productTypes: ["세럼", "크림"],
      unitCost: 1900,
      stockQuantity: 450,
    },
    {
      name: "베타글루칸",
      efficacy: ["진정", "보습", "장벽"],
      suitableSkinType: ["민감성", "건성", "복합성", "중성"],
      cautionSkinType: [],
      recommendedRatio: "0.1~1.0%",
      compatibleIngredients: ["히알루론산", "판테놀"],
      cautionIngredients: [],
      productTypes: ["앰플", "크림", "세럼"],
      unitCost: 3600,
      stockQuantity: 290,
    },
    {
      name: "스쿠알란",
      efficacy: ["보습", "장벽", "유연"],
      suitableSkinType: ["건성", "복합성", "민감성", "중성"],
      cautionSkinType: ["지성"],
      recommendedRatio: "2.0~10.0%",
      compatibleIngredients: ["세라마이드", "레티놀"],
      cautionIngredients: [],
      productTypes: ["크림"],
      unitCost: 3300,
      stockQuantity: 380,
    },
    {
      name: "알부틴",
      efficacy: ["미백", "잡티 케어"],
      suitableSkinType: ["중성", "복합성", "지성"],
      cautionSkinType: ["민감성"],
      recommendedRatio: "1.0~2.0%",
      compatibleIngredients: ["나이아신아마이드", "비타민C 유도체"],
      cautionIngredients: [],
      productTypes: ["앰플", "세럼"],
      unitCost: 4400,
      stockQuantity: 200,
    },
    {
      name: "콜라겐",
      efficacy: ["탄력", "보습"],
      suitableSkinType: ["건성", "중성", "복합성"],
      cautionSkinType: [],
      recommendedRatio: "1.0~3.0%",
      compatibleIngredients: ["펩타이드", "히알루론산"],
      cautionIngredients: [],
      productTypes: ["앰플", "크림"],
      unitCost: 4900,
      stockQuantity: 170,
    },
    {
      name: "비타민E",
      efficacy: ["항산화", "보습", "장벽"],
      suitableSkinType: ["건성", "중성", "복합성", "민감성"],
      cautionSkinType: [],
      recommendedRatio: "0.5~1.0%",
      compatibleIngredients: ["비타민C 유도체", "스쿠알란"],
      cautionIngredients: [],
      productTypes: ["크림", "세럼"],
      unitCost: 2200,
      stockQuantity: 340,
    },
    {
      name: "프로폴리스추출물",
      efficacy: ["진정", "영양", "장벽"],
      suitableSkinType: ["건성", "민감성", "중성"],
      cautionSkinType: [],
      recommendedRatio: "1.0~5.0%",
      compatibleIngredients: ["판테놀", "베타글루칸"],
      cautionIngredients: [],
      productTypes: ["앰플", "크림"],
      unitCost: 3800,
      stockQuantity: 220,
    },
    {
      name: "티트리오일",
      efficacy: ["트러블", "피지 조절"],
      suitableSkinType: ["지성", "복합성"],
      cautionSkinType: ["민감성", "건성"],
      recommendedRatio: "0.2~1.0%",
      compatibleIngredients: ["센텔라추출물", "아연PCA"],
      cautionIngredients: [],
      productTypes: ["세럼"],
      unitCost: 2700,
      stockQuantity: 300,
    },
    {
      name: "아미노산 콤플렉스",
      efficacy: ["보습", "장벽", "진정"],
      suitableSkinType: ["건성", "민감성", "복합성", "중성"],
      cautionSkinType: [],
      recommendedRatio: "1.0~3.0%",
      compatibleIngredients: ["히알루론산", "세라마이드"],
      cautionIngredients: [],
      productTypes: ["앰플", "크림", "세럼"],
      unitCost: 3100,
      stockQuantity: 260,
    },
    {
      name: "병풀추출물",
      efficacy: ["진정", "재생", "장벽"],
      suitableSkinType: ["민감성", "건성", "복합성", "지성"],
      cautionSkinType: [],
      recommendedRatio: "1.0~5.0%",
      compatibleIngredients: ["마데카소사이드", "판테놀"],
      cautionIngredients: [],
      productTypes: ["앰플", "크림", "세럼"],
      unitCost: 2900,
      stockQuantity: 400,
    },
  ];
  await db.insert(ingredientsTable).values(ingredientData);
  const ingredients = await db.select().from(ingredientsTable);

  // Customers
  const skinTypes = ["건성", "지성", "복합성", "민감성", "중성"];
  const ageGroups = ["10대", "20대", "30대", "40대", "50대 이상"];
  const allConcerns = ["보습", "진정", "탄력", "주름", "미백", "모공", "트러블", "피부 장벽"];
  const stressLevels = ["낮음", "보통", "높음"];
  const waterIntakes = ["적음", "보통", "많음"];
  const outdoorLevels = ["적음", "보통", "많음"];
  const makeupFreqs = ["거의 안함", "주 2-3회", "매일"];
  const envOptions = ["자외선", "미세먼지", "건조", "냉난방"];
  const names = [
    "김서연", "이지훈", "박민지", "최유나", "정해린", "강도윤", "윤서아", "장하준",
    "임채원", "한지민", "오세훈", "신예은", "권나라", "황태경", "안소희", "배준호",
    "송가은", "문지후", "조은서", "백현우", "유다인", "남궁민", "서지우", "홍수아",
  ];

  const pick = <T,>(arr: T[], i: number) => arr[i % arr.length];
  const pickConcerns = (i: number) => {
    const a = allConcerns[i % allConcerns.length];
    const b = allConcerns[(i + 3) % allConcerns.length];
    const c = allConcerns[(i + 5) % allConcerns.length];
    return [...new Set([a, b, c])];
  };
  const pickEnv = (i: number) => {
    const a = envOptions[i % envOptions.length];
    const b = envOptions[(i + 2) % envOptions.length];
    return [...new Set([a, b])];
  };

  const customerValues = names.map((name, i) => ({
    name,
    gender: i % 3 === 0 ? "남성" : "여성",
    ageGroup: pick(ageGroups, i),
    skinType: pick(skinTypes, i),
    skinConcerns: pickConcerns(i),
    sensitivity: pick(["낮음", "보통", "높음"], i),
    sleepHours: [5, 6, 7, 8][i % 4],
    stressLevel: pick(stressLevels, i),
    waterIntake: pick(waterIntakes, i),
    outdoorActivity: pick(outdoorLevels, i),
    makeupFrequency: pick(makeupFreqs, i),
    environmentFactors: pickEnv(i),
    preferredProductType: i % 4 === 0 ? pick([...PRODUCT_TYPES], i) : null,
    avoidIngredients: i % 6 === 0 ? "향료" : null,
    currentCosmetics: i % 2 === 0 ? "기초 3종 세트 사용 중" : "토너, 크림 사용",
    memo: i % 5 === 0 ? "민감 반응 이력 확인 필요" : null,
  }));
  await db.insert(customersTable).values(customerValues);
  const customers = await db.select().from(customersTable);

  const [settings] = await db.select().from(settingsTable).limit(1);

  // Analyses + formulas for first 14 customers
  const formulasCreated: { id: number; customerId: number; productType: string; mainIngredients: string[]; subIngredients: string[]; estimatedCost: number; estimatedPrice: number }[] = [];
  for (let i = 0; i < customers.length; i++) {
    const customer = customers[i];
    const analysis = analyzeCustomer(customer, settings ?? null);
    await db.insert(skinAnalysesTable).values({ customerId: customer.id, ...analysis });

    if (i < 14) {
      const f = recommendFormula(customer, analysis, ingredients, settings ?? null);
      const [created] = await db
        .insert(formulasTable)
        .values({ customerId: customer.id, ...f })
        .returning();
      formulasCreated.push({
        id: created.id,
        customerId: customer.id,
        productType: created.productType ?? "세럼",
        mainIngredients: created.mainIngredients,
        subIngredients: created.subIngredients,
        estimatedCost: created.estimatedCost ?? 0,
        estimatedPrice: created.estimatedPrice ?? 0,
      });
    }
  }

  // Products (from first 6 formulas)
  const conceptByType: Record<string, string> = {
    앰플: "고농축 집중 케어 앰플",
    크림: "데일리 보습 장벽 크림",
    세럼: "가벼운 데일리 기능성 세럼",
  };
  const textures = ["산뜻한 젤 타입", "촉촉한 에센스 타입", "부드러운 크림 타입"];
  const productStatuses = ["설계완료", "제조대기", "제조중", "양산"];
  const productsCreated: { id: number; customerId: number; productName: string; productType: string; mainIngredients: string[]; quantity: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const f = formulasCreated[i];
    const customer = customers.find((c) => c.id === f.customerId)!;
    const [created] = await db
      .insert(productsTable)
      .values({
        formulaId: f.id,
        customerId: f.customerId,
        productName: `${customer.name}님 맞춤 ${f.productType}`,
        concept: conceptByType[f.productType] ?? "맞춤형 기능성 제품",
        productType: f.productType,
        skinConcern: customer.skinConcerns[0] ?? "보습",
        keyFunction: customer.skinConcerns.slice(0, 2).join(", "),
        mainIngredients: f.mainIngredients,
        subIngredients: f.subIngredients,
        texture: pick(textures, i),
        usability: "흡수가 빠르고 사용감이 산뜻함",
        scent: i % 2 === 0 ? "무향" : "은은한 허브향",
        usageGuide: "세안 후 토너 다음 단계에서 적당량을 얼굴 전체에 도포하세요.",
        expectedCost: f.estimatedCost,
        expectedPrice: f.estimatedPrice,
        productionQuantity: [100, 200, 300, 500][i % 4],
        status: pick(productStatuses, i),
        memo: null,
      })
      .returning();
    productsCreated.push({
      id: created.id,
      customerId: f.customerId,
      productName: created.productName,
      productType: f.productType,
      mainIngredients: f.mainIngredients,
      quantity: created.productionQuantity ?? 100,
    });
  }

  // Manufacturing orders (12)
  const orderStatuses = [
    "처방 확정",
    "원료 칭량",
    "유화/혼합",
    "충전",
    "품질 검사",
    "출고",
  ];
  const workers = ["연구1팀 김연구", "생산팀 이생산", "연구2팀 박조제", "QC팀 최검사"];
  const ordersCreated: { id: number; orderNumber: string; productName: string; productType: string }[] = [];
  for (let i = 0; i < 12; i++) {
    const product = productsCreated[i % productsCreated.length];
    const d = new Date();
    d.setDate(d.getDate() - (12 - i) * 2);
    const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    const orderNumber = `MO-${ymd}-${1000 + i}`;
    const scheduled = new Date();
    scheduled.setDate(scheduled.getDate() + (i % 7));
    const [created] = await db
      .insert(manufacturingOrdersTable)
      .values({
        orderNumber,
        customerId: product.customerId,
        productId: product.id,
        productName: product.productName,
        productType: product.productType,
        batchSize: pick(["소량(1L)", "중량(10L)", "대량(50L)"], i),
        productionQuantity: [100, 200, 300, 500][i % 4],
        ingredientUsage: product.mainIngredients.map((name) => ({
          name,
          amount: `${(1 + (i % 3) * 0.5).toFixed(1)}%`,
        })),
        processSteps: settings?.manufacturingSteps ?? [],
        worker: pick(workers, i),
        scheduledDate: scheduled.toISOString().slice(0, 10),
        status: pick(orderStatuses, i),
        memo: null,
      })
      .returning();
    ordersCreated.push({
      id: created.id,
      orderNumber: created.orderNumber,
      productName: created.productName ?? "",
      productType: created.productType ?? "세럼",
    });
  }

  // Quality tests (10)
  const finalResults = ["통과", "보완필요", "통과", "통과", "검사중"];
  const stabilities = ["안정", "안정", "양호", "재검토"];
  for (let i = 0; i < 10; i++) {
    const order = ordersCreated[i];
    const d = new Date();
    d.setDate(d.getDate() - (10 - i));
    await db.insert(qualityTestsTable).values({
      manufacturingOrderId: order.id,
      prototypeName: `${order.productName} 시제품 #${i + 1}`,
      productType: order.productType,
      manufacturedDate: d.toISOString().slice(0, 10),
      ph: Number((5.0 + (i % 5) * 0.25).toFixed(2)),
      viscosity: pick(["1200 cP", "3500 cP", "8000 cP"], i),
      color: pick(["투명", "연한 노란빛", "유백색"], i),
      scent: i % 2 === 0 ? "무취" : "은은한 허브향",
      textureFeedback: pick(
        ["흡수가 빠르고 산뜻함", "촉촉하고 부드러움", "약간 무거운 사용감"],
        i,
      ),
      stabilityStatus: pick(stabilities, i),
      irritationWarning: i % 5 === 0,
      customerFeedback:
        i % 3 === 0 ? "사용감 만족, 재구매 의향 있음" : "보습력 우수, 발림성 좋음",
      improvementNote: i % 5 === 0 ? "향 강도 조정 및 점도 보완 검토" : null,
      finalResult: pick(finalResults, i),
    });
  }

  // B2B clients (6)
  const b2bData = [
    {
      companyName: "글로우랩 코스메틱",
      managerName: "정수민 팀장",
      phone: "02-1234-5678",
      email: "sumin@glowlab.co.kr",
      brandConcept: "비건 클린뷰티 스킨케어",
      targetCustomer: "20-30대 민감성 피부 여성",
      desiredProductType: "세럼",
      desiredFunction: "진정, 장벽 강화",
      expectedQuantity: 5000,
      consultationStatus: "상담중",
      proposedFormula: "센텔라+판테놀 진정 세럼",
      estimatedQuote: 18500000,
      memo: "친환경 용기 요청",
    },
    {
      companyName: "더마퓨어",
      managerName: "이강현 대표",
      phone: "031-222-3344",
      email: "kh.lee@dermapure.com",
      brandConcept: "더모 코스메틱 고기능 라인",
      targetCustomer: "30-40대 안티에이징 니즈 고객",
      desiredProductType: "앰플",
      desiredFunction: "탄력, 주름 개선",
      expectedQuantity: 3000,
      consultationStatus: "제안완료",
      proposedFormula: "펩타이드+레티놀 탄력 앰플",
      estimatedQuote: 24000000,
      memo: null,
    },
    {
      companyName: "뷰티온",
      managerName: "박지연 매니저",
      phone: "070-8888-1212",
      email: "jy.park@beautyon.kr",
      brandConcept: "데일리 보습 베이직",
      targetCustomer: "전 연령 건성 피부",
      desiredProductType: "크림",
      desiredFunction: "보습, 장벽",
      expectedQuantity: 8000,
      consultationStatus: "계약검토",
      proposedFormula: "세라마이드+히알루론산 보습 크림",
      estimatedQuote: 32000000,
      memo: "OEM 단가 협의 진행 중",
    },
    {
      companyName: "셀라인 코리아",
      managerName: "최우진 이사",
      phone: "02-555-7788",
      email: "wj.choi@cellline.co.kr",
      brandConcept: "프리미엄 미백 라인",
      targetCustomer: "30대 잡티/미백 고민 고객",
      desiredProductType: "세럼",
      desiredFunction: "미백, 항산화",
      expectedQuantity: 4000,
      consultationStatus: "신규",
      proposedFormula: null,
      estimatedQuote: null,
      memo: "초기 문의 단계",
    },
    {
      companyName: "퓨어밸런스",
      managerName: "한도경 팀장",
      phone: "032-345-6789",
      email: "dk.han@purebalance.com",
      brandConcept: "트러블 케어 전문 브랜드",
      targetCustomer: "10-20대 지성/트러블 피부",
      desiredProductType: "세럼",
      desiredFunction: "트러블, 피지 조절",
      expectedQuantity: 6000,
      consultationStatus: "계약완료",
      proposedFormula: "BHA+센텔라 트러블 세럼",
      estimatedQuote: 27500000,
      memo: "2차 발주 예정",
    },
    {
      companyName: "라보떼",
      managerName: "윤채영 대표",
      phone: "051-700-1234",
      email: "cy.yoon@labotte.kr",
      brandConcept: "자연주의 영양 케어",
      targetCustomer: "40대 이상 영양/탄력 고객",
      desiredProductType: "크림",
      desiredFunction: "영양, 탄력",
      expectedQuantity: 2500,
      consultationStatus: "상담중",
      proposedFormula: "프로폴리스+콜라겐 영양 크림",
      estimatedQuote: 15000000,
      memo: null,
    },
  ];
  await db.insert(b2bClientsTable).values(b2bData);

  // Ad campaigns (6)
  const adData = [
    {
      advertiser: "글로우랩 코스메틱",
      campaignName: "진정 세럼 봄 신제품 런칭",
      targetSkinConcern: "진정",
      impressions: 420000,
      clicks: 12600,
      conversions: 940,
      cpc: 320,
      cpm: 9600,
      revenue: 28200000,
      status: "진행중",
    },
    {
      advertiser: "더마퓨어",
      campaignName: "안티에이징 앰플 프로모션",
      targetSkinConcern: "주름",
      impressions: 310000,
      clicks: 8200,
      conversions: 610,
      cpc: 410,
      cpm: 10800,
      revenue: 21300000,
      status: "진행중",
    },
    {
      advertiser: "뷰티온",
      campaignName: "보습 크림 겨울 시즌 캠페인",
      targetSkinConcern: "보습",
      impressions: 560000,
      clicks: 15800,
      conversions: 1320,
      cpc: 280,
      cpm: 8200,
      revenue: 39600000,
      status: "종료",
    },
    {
      advertiser: "퓨어밸런스",
      campaignName: "트러블 세럼 타겟 광고",
      targetSkinConcern: "트러블",
      impressions: 280000,
      clicks: 9600,
      conversions: 820,
      cpc: 250,
      cpm: 7400,
      revenue: 18900000,
      status: "진행중",
    },
    {
      advertiser: "셀라인 코리아",
      campaignName: "미백 세럼 브랜드 인지도",
      targetSkinConcern: "미백",
      impressions: 350000,
      clicks: 7100,
      conversions: 430,
      cpc: 360,
      cpm: 9000,
      revenue: 12400000,
      status: "대기",
    },
    {
      advertiser: "라보떼",
      campaignName: "영양 크림 시니어 타겟",
      targetSkinConcern: "탄력",
      impressions: 190000,
      clicks: 5200,
      conversions: 360,
      cpc: 300,
      cpm: 8800,
      revenue: 9800000,
      status: "진행중",
    },
  ];
  await db.insert(adCampaignsTable).values(adData);

  console.log("Seed complete.");
}

seed()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error(err);
    await pool.end();
    process.exit(1);
  });
