import {
  db,
  organizationsTable,
  usersTable,
  customersTable,
  consultationsTable,
  tagsTable,
  customerTagsTable,
  uploadLogsTable,
  duplicateLogsTable,
  settingsTable,
} from "@workspace/db";
import { and, eq, sql } from "drizzle-orm";
import { logger } from "../logger";
import {
  defaultSettings,
  DEFAULT_SOURCES,
  DEFAULT_PRODUCTS,
  CONSULTATION_TYPES,
} from "./defaults";
import { computeGrade } from "./grade";
import { hashPassword } from "./password";

type OrgSeed = {
  name: string;
  slug: string;
  username: string;
  password: string;
  prefix: string;
  customerCount: number;
};

const ORGS: OrgSeed[] = [
  {
    name: "샘플상사 A",
    slug: "demo-a",
    username: "demo-a",
    password: "demo-a-1234",
    prefix: "SA",
    customerCount: 64,
  },
  {
    name: "샘플상사 B",
    slug: "demo-b",
    username: "demo-b",
    password: "demo-b-1234",
    prefix: "SB",
    customerCount: 45,
  },
];

const FAMILY = [
  "김", "이", "박", "최", "정", "강", "조", "윤", "장", "임",
  "한", "오", "서", "신", "권", "황", "안", "송", "전", "홍",
];
const GIVEN = [
  "민준", "서연", "도윤", "지우", "예준", "하은", "주원", "지유", "지호", "수아",
  "건우", "다은", "현우", "은서", "우진", "채원", "선우", "지아", "유준", "서윤",
  "정우", "하린", "준서", "윤서", "지훈", "다인", "민재", "수빈", "승현", "예원",
];
const REGIONS = [
  "서울 강남구", "서울 송파구", "서울 마포구", "경기 성남시", "경기 수원시",
  "경기 고양시", "인천 연수구", "부산 해운대구", "대구 수성구", "대전 유성구",
  "광주 서구", "울산 남구", "세종시", "경남 창원시", "충북 청주시",
];
const AGE_GROUPS = ["20대", "30대", "40대", "50대", "60대 이상"];
const GENDERS = ["남성", "여성"];
const JOBS = [
  "회사원", "자영업", "전문직", "공무원", "프리랜서", "주부", "학생", "사업가",
];
const MANAGERS = ["김상담", "이영업", "박매니저", "최컨설턴트", "정대리"];
const CONSULT_STATUSES = [
  "상담대기", "상담진행", "재상담예정", "견적전달", "계약검토", "계약완료", "보류", "실패",
];
const SALES_STAGES_SEED = [
  "신규문의", "상담대기", "1차상담", "견적전달", "계약검토", "계약완료", "보류", "실패",
];
const INQUIRIES = [
  "솔루션 도입 비용과 절차가 궁금합니다.",
  "무료 시연 가능한지 문의드립니다.",
  "기존 고객 데이터 이관이 가능한가요?",
  "월 구독형 요금제가 있는지 알고 싶습니다.",
  "타사 대비 차별점이 무엇인지 궁금합니다.",
  "도입 후 교육 지원이 되는지 문의합니다.",
  "계약 기간과 해지 조건을 알고 싶어요.",
  "맞춤형 기능 개발이 가능한지 문의드립니다.",
];
const RESPONSES = [
  "긍정적", "보통", "추가 검토 필요", "예산 부담", "경쟁사 비교 중", "매우 긍정적",
];
const NEXT_ACTIONS = [
  "견적서 발송", "재통화 예정", "방문 상담 일정 조율", "샘플 자료 발송",
  "계약서 검토 요청", "담당자 미팅 주선",
];
const RESULTS = ["진행", "보류", "성공", "재상담", "실패"];
const TAGS_SEED = [
  { name: "VIP", color: "#dc2626" },
  { name: "재방문", color: "#2563eb" },
  { name: "이벤트참여", color: "#7c3aed" },
  { name: "장기보류", color: "#6b7280" },
  { name: "추천고객", color: "#059669" },
  { name: "가격민감", color: "#d97706" },
  { name: "빠른결정", color: "#0891b2" },
  { name: "대기업", color: "#1e40af" },
  { name: "소상공인", color: "#65a30d" },
  { name: "경쟁사검토", color: "#db2777" },
  { name: "긴급", color: "#ea580c" },
  { name: "장기고객", color: "#4f46e5" },
];

function pick<T>(arr: T[], i: number): T {
  return arr[i % arr.length];
}
function rand<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
function pad(n: number): string {
  return String(n).padStart(2, "0");
}

async function seedOrg(orgDef: OrgSeed): Promise<number> {
  const [org] = await db
    .insert(organizationsTable)
    .values({ name: orgDef.name, slug: orgDef.slug })
    .returning();
  const orgId = org.id;

  // admin user for this organization
  await db.insert(usersTable).values({
    organizationId: orgId,
    username: orgDef.username,
    password: hashPassword(orgDef.password),
    role: "admin",
  });

  // settings (per-org company name + customer code prefix)
  const settings = defaultSettings();
  settings.companyName = orgDef.name;
  settings.customerCodePrefix = orgDef.prefix;
  await db
    .insert(settingsTable)
    .values(
      Object.entries(settings).map(([key, value]) => ({
        organizationId: orgId,
        key,
        value,
      })),
    );

  return seedOrgData({
    orgId,
    slug: orgDef.slug,
    prefix: orgDef.prefix,
    username: orgDef.username,
    customerCount: orgDef.customerCount,
  });
}

type OrgDataParams = {
  orgId: number;
  slug: string;
  prefix: string;
  username: string;
  customerCount: number;
};

async function seedOrgData(orgDef: OrgDataParams): Promise<number> {
  const orgId = orgDef.orgId;

  // tags
  const insertedTags = await db
    .insert(tagsTable)
    .values(TAGS_SEED.map((t) => ({ ...t, organizationId: orgId })))
    .returning();

  // customers
  const now = new Date();
  const customerRows: (typeof customersTable.$inferInsert)[] = [];
  const COUNT = orgDef.customerCount;
  for (let i = 0; i < COUNT; i++) {
    const name = `${pick(FAMILY, i * 7 + 3)}${pick(GIVEN, i * 5 + 1)}`;
    const phone = `010-${pad(1000 + ((i * 37) % 9000)).slice(0, 4)}-${pad(
      1000 + ((i * 53) % 9000),
    ).slice(0, 4)}`;
    const monthsAgo = Math.floor((i / COUNT) * 6);
    const createdAt = new Date(
      now.getFullYear(),
      now.getMonth() - (5 - monthsAgo),
      1 + ((i * 3) % 27),
      9 + (i % 8),
      (i * 7) % 60,
    );
    const status = pick(CONSULT_STATUSES, i + (i % 3));
    const stage = pick(SALES_STAGES_SEED, i + (i % 4));
    const marketingConsent = i % 3 !== 0;
    customerRows.push({
      organizationId: orgId,
      customerCode: `${orgDef.prefix}${String(i + 1).padStart(5, "0")}`,
      name,
      phone,
      email: i % 6 === 0 ? null : `${orgDef.slug}.user${i + 1}@example.com`,
      region: pick(REGIONS, i * 2),
      ageGroup: pick(AGE_GROUPS, i),
      gender: pick(GENDERS, i),
      job: pick(JOBS, i * 3),
      source: pick(DEFAULT_SOURCES, i * 2 + 1),
      interestProduct: pick(DEFAULT_PRODUCTS, i + (i % 2)),
      inquiryContent: pick(INQUIRIES, i),
      consultationStatus: status,
      salesStage: stage,
      customerGrade: "D등급",
      privacyConsent: i % 7 !== 0,
      marketingConsent,
      manager: pick(MANAGERS, i),
      memo: i % 5 === 0 ? "재상담 희망 고객" : null,
      createdAt,
      updatedAt: createdAt,
    });
  }
  const insertedCustomers = await db
    .insert(customersTable)
    .values(customerRows)
    .returning();

  // consultations (multiple per customer for most)
  const consultRows: (typeof consultationsTable.$inferInsert)[] = [];
  const lastDates = new Map<number, string>();
  for (let i = 0; i < insertedCustomers.length; i++) {
    const c = insertedCustomers[i];
    const num = (i % 4) + 1; // 1..4 consultations
    for (let j = 0; j < num; j++) {
      const d = new Date(c.createdAt.getTime());
      d.setDate(d.getDate() + j * 4 + 1);
      d.setHours(10 + ((i + j) % 7), (j * 13) % 60);
      const isFuture = j === num - 1 && i % 3 === 0;
      const nextDate = new Date(now.getTime());
      nextDate.setDate(nextDate.getDate() + ((i % 5) - 1));
      const dateStr = d.toISOString().slice(0, 10);
      lastDates.set(c.id, dateStr);
      consultRows.push({
        organizationId: orgId,
        customerId: c.id,
        consultationDate: d,
        consultant: pick(MANAGERS, i + j),
        consultationType: pick(CONSULTATION_TYPES, i + j),
        content: pick(INQUIRIES, i + j) + " 관련 상담 진행.",
        customerResponse: rand(RESPONSES),
        nextAction: j === num - 1 ? rand(NEXT_ACTIONS) : null,
        nextContactDate: isFuture ? nextDate.toISOString().slice(0, 10) : null,
        result: pick(RESULTS, i + j),
      });
    }
  }
  await db.insert(consultationsTable).values(consultRows);

  // update lastConsultationDate + recompute grade
  const counts = new Map<number, number>();
  for (const r of consultRows)
    counts.set(r.customerId!, (counts.get(r.customerId!) ?? 0) + 1);
  for (const c of insertedCustomers) {
    const grade = computeGrade(c, counts.get(c.id) ?? 0);
    await db
      .update(customersTable)
      .set({
        customerGrade: grade,
        lastConsultationDate: lastDates.get(c.id) ?? null,
      })
      .where(sql`${customersTable.id} = ${c.id}`);
  }

  // customer tags (assign 0-3 tags per customer)
  const tagAssignments: (typeof customerTagsTable.$inferInsert)[] = [];
  for (let i = 0; i < insertedCustomers.length; i++) {
    const c = insertedCustomers[i];
    const numTags = i % 4;
    const used = new Set<number>();
    for (let j = 0; j < numTags; j++) {
      const tag = pick(insertedTags, i * 3 + j * 5);
      if (used.has(tag.id)) continue;
      used.add(tag.id);
      tagAssignments.push({
        organizationId: orgId,
        customerId: c.id,
        tagId: tag.id,
      });
    }
  }
  if (tagAssignments.length)
    await db.insert(customerTagsTable).values(tagAssignments);

  // duplicate logs — a few realistic suspected duplicates
  const dupSamples = insertedCustomers.slice(0, 6);
  const dupRows = dupSamples.map((c, idx) => ({
    organizationId: orgId,
    existingCustomerId: c.id,
    newCustomerData: {
      name: c.name,
      phone: c.phone,
      email: idx % 2 === 0 ? c.email : `dup${idx}@example.com`,
      region: pick(REGIONS, idx + 4),
      source: pick(DEFAULT_SOURCES, idx + 2),
      interestProduct: pick(DEFAULT_PRODUCTS, idx + 1),
      inquiryContent: pick(INQUIRIES, idx + 2),
      manager: pick(MANAGERS, idx),
      privacyConsent: true,
      marketingConsent: idx % 2 === 0,
    },
    duplicateReason: idx % 2 === 0 ? "연락처 일치" : "이름 + 연락처 뒷자리 일치",
    status: "pending",
  }));
  await db.insert(duplicateLogsTable).values(dupRows);

  // upload logs
  const uploadRows = [0, 1, 2, 3, 4, 5].map((k) => {
    const d = new Date(now.getTime());
    d.setDate(d.getDate() - k * 9);
    const totalCount = 20 + k * 7;
    const errorCount = k % 3;
    const duplicateCount = 2 + (k % 4);
    return {
      organizationId: orgId,
      fileName: `고객명단_2026${pad((k % 6) + 1)}.csv`,
      totalCount,
      successCount: totalCount - errorCount - duplicateCount,
      duplicateCount,
      errorCount,
      uploadedBy: orgDef.username,
      uploadedAt: d,
    };
  });
  await db.insert(uploadLogsTable).values(uploadRows);

  logger.info(
    { org: orgDef.slug, customers: insertedCustomers.length, consultations: consultRows.length },
    "Org seed completed",
  );
  return insertedCustomers.length;
}

export async function resetOrg(orgId: number): Promise<void> {
  const [org] = await db
    .select()
    .from(organizationsTable)
    .where(eq(organizationsTable.id, orgId));
  if (!org) return;

  const def = ORGS.find((o) => o.slug === org.slug);
  const [prefixRow] = await db
    .select()
    .from(settingsTable)
    .where(
      and(
        eq(settingsTable.organizationId, orgId),
        eq(settingsTable.key, "customerCodePrefix"),
      ),
    );
  const prefix = prefixRow?.value ?? def?.prefix ?? "SA";

  // delete this org's data only (keep the org, its admin user, and settings)
  await db
    .delete(consultationsTable)
    .where(eq(consultationsTable.organizationId, orgId));
  await db
    .delete(customerTagsTable)
    .where(eq(customerTagsTable.organizationId, orgId));
  await db
    .delete(duplicateLogsTable)
    .where(eq(duplicateLogsTable.organizationId, orgId));
  await db
    .delete(uploadLogsTable)
    .where(eq(uploadLogsTable.organizationId, orgId));
  await db
    .delete(customersTable)
    .where(eq(customersTable.organizationId, orgId));
  await db.delete(tagsTable).where(eq(tagsTable.organizationId, orgId));

  await seedOrgData({
    orgId,
    slug: org.slug,
    prefix,
    username: def?.username ?? org.slug,
    customerCount: def?.customerCount ?? 50,
  });

  logger.info({ org: org.slug }, "Org reset completed");
}

export async function runSeed(
  opts: { reset?: boolean } = {},
): Promise<{ seeded: boolean }> {
  if (opts.reset) {
    await db.execute(
      sql`TRUNCATE TABLE ${consultationsTable}, ${customerTagsTable}, ${duplicateLogsTable}, ${uploadLogsTable}, ${customersTable}, ${tagsTable}, ${settingsTable}, ${usersTable}, ${organizationsTable} RESTART IDENTITY CASCADE`,
    );
  }

  const existingOrgs = await db.select().from(organizationsTable);
  if (existingOrgs.length > 0 && !opts.reset) {
    return { seeded: false };
  }

  let total = 0;
  for (const orgDef of ORGS) {
    total += await seedOrg(orgDef);
  }

  logger.info({ organizations: ORGS.length, customers: total }, "Seed completed");
  return { seeded: true };
}

export async function ensureSeeded(): Promise<void> {
  try {
    await runSeed();
  } catch (err) {
    logger.error({ err }, "Seed failed");
  }
}
