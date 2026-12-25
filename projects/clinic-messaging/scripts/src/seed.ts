import { scryptSync, randomBytes } from "node:crypto";
import { sql } from "drizzle-orm";
import {
  db,
  pool,
  usersTable,
  patientsTable,
  appointmentsTable,
  messageTemplatesTable,
  healthContentsTable,
  messageLogsTable,
  settingsTable,
} from "@workspace/db";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function at(daysFromToday: number, hour: number, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function main() {
  console.log("기존 데이터 삭제 중... (시퀀스 초기화)");
  await db.execute(
    sql`TRUNCATE TABLE ${messageLogsTable}, ${appointmentsTable}, ${patientsTable}, ${messageTemplatesTable}, ${healthContentsTable}, ${settingsTable}, ${usersTable} RESTART IDENTITY CASCADE`,
  );

  console.log("관리자 계정 생성...");
  await db.insert(usersTable).values({
    username: "admin",
    passwordHash: hashPassword("demo1234"),
    role: "admin",
  });

  console.log("병원 설정 생성...");
  await db.insert(settingsTable).values({
    hospitalName: "샘플의원",
    hospitalPhone: "031-000-0000",
    hospitalAddress: "서울특별시 샘플구 샘플로 000",
    openingHours: "평일 09:00~18:00 / 토요일 09:00~13:00 (일요일·공휴일 휴진)",
    kakaoApiKey: "",
    smsApiKey: "",
    pushEnabled: true,
  });

  console.log("환자 생성...");
  const regDate = new Date("2025-05-18T09:00:00");
  const patients = await db
    .insert(patientsTable)
    .values([
      {
        name: "김민수",
        phone: "010-1234-5678",
        birthDate: "1979-03-12",
        gender: "남",
        diseaseTags: ["두통", "약복용"],
        memo: "만성 편두통, 정기 약처방 환자",
        createdAt: regDate,
        updatedAt: regDate,
      },
      {
        name: "박지연",
        phone: "010-2345-6789",
        birthDate: "1990-07-21",
        gender: "여",
        diseaseTags: ["어지럼증", "주사치료"],
        memo: "이석증 의심, 주기적 주사치료 진행 중",
        createdAt: regDate,
        updatedAt: regDate,
      },
      {
        name: "이성호",
        phone: "010-3456-7890",
        birthDate: "1965-11-02",
        gender: "남",
        diseaseTags: ["목통증", "허리통증", "신경통"],
        memo: "경추·요추 신경통, 물리치료 병행",
        createdAt: regDate,
        updatedAt: regDate,
      },
      {
        name: "최은아",
        phone: "010-4567-8901",
        birthDate: "1985-01-30",
        gender: "여",
        diseaseTags: ["두통", "신경통"],
        memo: "긴장성 두통, 스트레스성 증상",
        createdAt: regDate,
        updatedAt: regDate,
      },
    ])
    .returning();

  const [kim, park, lee, choi] = patients;

  console.log("예약 생성...");
  await db.insert(appointmentsTable).values([
    // 오늘 2건
    {
      patientId: kim.id,
      appointmentDatetime: at(0, 10, 0),
      treatmentType: "약처방",
      doctorName: "이재홍",
      status: "예약확정",
      memo: "편두통 약 재처방",
    },
    {
      patientId: park.id,
      appointmentDatetime: at(0, 14, 30),
      treatmentType: "주사치료",
      doctorName: "이재홍",
      status: "예약확정",
      memo: "어지럼증 주사",
    },
    // 내일 2건
    {
      patientId: lee.id,
      appointmentDatetime: at(1, 9, 30),
      treatmentType: "물리치료",
      doctorName: "이재홍",
      status: "예약확정",
      memo: "경추 물리치료",
    },
    {
      patientId: choi.id,
      appointmentDatetime: at(1, 16, 0),
      treatmentType: "진료",
      doctorName: "이재홍",
      status: "예약확정",
      memo: "두통 경과 확인",
    },
    // 이번 주 추가
    {
      patientId: kim.id,
      appointmentDatetime: at(3, 11, 0),
      treatmentType: "진료",
      doctorName: "이재홍",
      status: "예약확정",
      memo: "",
    },
    {
      patientId: park.id,
      appointmentDatetime: at(4, 15, 0),
      treatmentType: "주사치료",
      doctorName: "이재홍",
      status: "변경",
      memo: "시간 변경됨",
    },
    {
      patientId: lee.id,
      appointmentDatetime: at(5, 10, 30),
      treatmentType: "물리치료",
      doctorName: "이재홍",
      status: "예약확정",
      memo: "",
    },
    {
      patientId: choi.id,
      appointmentDatetime: at(6, 13, 30),
      treatmentType: "진료",
      doctorName: "이재홍",
      status: "예약확정",
      memo: "",
    },
    // 지난 기록 (완료/노쇼)
    {
      patientId: kim.id,
      appointmentDatetime: at(-3, 10, 0),
      treatmentType: "진료",
      doctorName: "이재홍",
      status: "완료",
      memo: "",
    },
    {
      patientId: choi.id,
      appointmentDatetime: at(-2, 16, 0),
      treatmentType: "진료",
      doctorName: "이재홍",
      status: "노쇼",
      memo: "미방문",
    },
  ]);

  console.log("메시지 템플릿 생성...");
  await db.insert(messageTemplatesTable).values([
    {
      templateName: "예약 확정 안내",
      messageType: "예약 확정 알림",
      channel: "카카오 알림톡",
      content:
        "{환자명}님, {예약일시} {진료유형} 예약이 확정되었습니다. {병원명}",
      isActive: true,
    },
    {
      templateName: "하루 전 리마인드",
      messageType: "하루 전 리마인드",
      channel: "카카오 알림톡",
      content:
        "{환자명}님, 내일 {예약일시} {진료유형} 예약이 예정되어 있습니다. {병원명} {병원전화번호}",
      isActive: true,
    },
    {
      templateName: "당일 리마인드",
      messageType: "당일 리마인드",
      channel: "SMS",
      content: "{환자명}님, 오늘 {예약일시} {진료유형} 예약이 있습니다. {병원명}",
      isActive: true,
    },
    {
      templateName: "예약 변경 안내",
      messageType: "예약 변경 안내",
      channel: "카카오 알림톡",
      content:
        "{환자명}님, 예약이 {예약일시} {진료유형}(으)로 변경되었습니다. {병원명}",
      isActive: true,
    },
    {
      templateName: "예약 취소 안내",
      messageType: "예약 취소 안내",
      channel: "카카오 알림톡",
      content:
        "{환자명}님, {예약일시} {진료유형} 예약이 취소되었습니다. 문의: {병원전화번호}",
      isActive: true,
    },
    {
      templateName: "노쇼 안내",
      messageType: "노쇼 안내",
      channel: "SMS",
      content:
        "{환자명}님, 예약하신 진료에 방문하지 않으셨습니다. 재예약은 {병원전화번호}로 연락주세요.",
      isActive: true,
    },
    {
      templateName: "건강 콘텐츠 발송",
      messageType: "건강정보",
      channel: "푸시알림",
      content: "{환자명}님께 맞춤 건강정보가 도착했습니다. 앱에서 확인하세요.",
      isActive: true,
    },
    {
      templateName: "복약 안내",
      messageType: "복약 안내",
      channel: "SMS",
      content:
        "{환자명}님, 처방받으신 약을 잊지 말고 복용해주세요. 문의: {병원전화번호}",
      isActive: false,
    },
  ]);

  console.log("건강 콘텐츠 생성...");
  await db.insert(healthContentsTable).values([
    {
      title: "편두통, 이렇게 관리하세요",
      category: "질환정보",
      contentType: "글",
      body: "편두통은 충분한 수면과 규칙적인 식사, 스트레스 관리로 빈도를 줄일 수 있습니다. 카페인 과다 섭취를 피하고, 통증 일기를 작성하면 유발 요인을 파악하는 데 도움이 됩니다.",
      diseaseTags: ["두통"],
      isActive: true,
    },
    {
      title: "어지럼증이 생겼을 때 대처법",
      category: "생활습관",
      contentType: "글",
      body: "갑작스러운 어지럼증이 나타나면 안전한 곳에 앉거나 누워 안정을 취하세요. 머리 위치를 천천히 바꾸고, 증상이 반복되면 이석증 등 원인 진단을 받는 것이 좋습니다.",
      diseaseTags: ["어지럼증"],
      isActive: true,
    },
    {
      title: "목·허리 통증 예방 스트레칭",
      category: "운동",
      contentType: "영상",
      body: "장시간 앉아 일하는 분들을 위한 목·허리 스트레칭 가이드입니다. 1시간마다 일어나 가볍게 목을 돌리고 허리를 펴주는 습관이 신경통 예방에 도움이 됩니다.",
      diseaseTags: ["목통증", "허리통증", "신경통"],
      isActive: true,
    },
    {
      title: "신경통 완화를 위한 생활 수칙",
      category: "질환정보",
      contentType: "글",
      body: "신경통은 바른 자세와 적절한 운동, 충분한 휴식으로 증상을 완화할 수 있습니다. 무리한 자세를 피하고 보온에 신경 쓰는 것이 중요합니다.",
      diseaseTags: ["신경통", "허리통증"],
      isActive: true,
    },
    {
      title: "올바른 복약 습관 안내",
      category: "복약정보",
      contentType: "글",
      body: "처방받은 약은 정해진 시간에 꾸준히 복용해야 효과가 있습니다. 임의로 복용을 중단하지 마시고, 부작용이 의심되면 반드시 의료진과 상담하세요.",
      diseaseTags: ["약복용", "두통"],
      isActive: true,
    },
  ]);

  console.log("발송 로그 샘플 생성...");
  const appts = await db.select().from(appointmentsTable);
  const patientNameById = new Map(patients.map((p) => [p.id, p.name]));
  function logTime(hour: number, minute = 0): Date {
    const d = new Date("2025-05-17T00:00:00");
    d.setHours(hour, minute, 0, 0);
    return d;
  }
  const sampleLogs: (typeof messageLogsTable.$inferInsert)[] = [];

  // 예약 확정 알림 (모든 예약)
  appts.forEach((a, idx) => {
    const name = patientNameById.get(a.patientId) ?? "환자";
    sampleLogs.push({
      patientId: a.patientId,
      appointmentId: a.id,
      messageType: "예약 확정 알림",
      channel: idx % 2 === 0 ? "카카오 알림톡" : "SMS",
      content: `${name}님, ${a.treatmentType} 예약이 확정되었습니다. 샘플의원`,
      status: "성공",
      isRead: idx < 4,
      sentAt: logTime(9, idx),
      createdAt: logTime(9, idx),
    });
  });

  // 하루 전 리마인드 (다가오는 예약 일부)
  const upcoming = appts.filter((a) => ["예약확정", "변경"].includes(a.status));
  upcoming.slice(0, 4).forEach((a, idx) => {
    const name = patientNameById.get(a.patientId) ?? "환자";
    const failed = idx === 3;
    sampleLogs.push({
      patientId: a.patientId,
      appointmentId: a.id,
      messageType: "하루 전 리마인드",
      channel: "카카오 알림톡",
      content: `${name}님, 내일 ${a.treatmentType} 예약이 예정되어 있습니다. 샘플의원 031-000-0000`,
      status: failed ? "실패" : "성공",
      isRead: false,
      sentAt: failed ? null : logTime(11, idx),
      createdAt: logTime(11, idx),
    });
  });

  // 맞춤 건강정보 푸시 (전체 환자)
  patients.forEach((p, idx) => {
    const pending = idx === 3;
    sampleLogs.push({
      patientId: p.id,
      messageType: "건강정보",
      channel: "푸시알림",
      content: `${p.name}님께 맞춤 건강정보가 도착했습니다. 앱에서 확인하세요.`,
      status: pending ? "대기" : "성공",
      isRead: idx < 2,
      sentAt: pending ? null : logTime(14, idx),
      createdAt: logTime(14, idx),
    });
  });

  await db.insert(messageLogsTable).values(sampleLogs);

  console.log("시드 완료!");
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
