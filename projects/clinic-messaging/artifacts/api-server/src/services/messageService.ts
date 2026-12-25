import { db, patientsTable, settingsTable, appointmentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { sendKakao, type SendResult } from "./kakaoService";
import { sendSms } from "./smsService";
import { sendPush } from "./pushService";
import { messageLogsTable } from "@workspace/db";

/**
 * 발송 채널에 따라 Mock 발송을 수행한다.
 * 추후 실제 API 연동 시 각 service 내부만 교체하면 된다.
 */
export async function dispatchByChannel(
  channel: string,
  to: string,
  content: string,
): Promise<SendResult> {
  if (channel === "카카오 알림톡") {
    return sendKakao({ to, content });
  }
  if (channel === "SMS") {
    return sendSms({ to, content });
  }
  if (channel === "푸시알림") {
    return sendPush({ to, content });
  }
  return sendSms({ to, content });
}

export interface CreateLogParams {
  patientId: number;
  appointmentId?: number | null;
  messageType: string;
  channel: string;
  content: string;
}

/**
 * 메시지 로그를 생성하고 Mock 발송 처리한다.
 * 발송 성공 시 status='성공', sentAt=now 로 기록한다.
 */
export async function createAndSendLog(params: CreateLogParams) {
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.id, params.patientId));

  const to = patient?.phone ?? "";
  const result = await dispatchByChannel(params.channel, to, params.content);

  const [log] = await db
    .insert(messageLogsTable)
    .values({
      patientId: params.patientId,
      appointmentId: params.appointmentId ?? null,
      messageType: params.messageType,
      channel: params.channel,
      content: params.content,
      status: result.success ? "성공" : "실패",
      sentAt: result.success ? new Date() : null,
    })
    .returning();

  return log;
}

const VARIABLE_DEFAULTS = {
  병원명: "샘플의원",
  병원전화번호: "031-000-0000",
  병원주소: "서울특별시 샘플구",
};

/**
 * 템플릿 변수 치환. {환자명} {예약일시} {진료유형} {병원명} {병원전화번호} {병원주소}
 */
export async function renderTemplate(
  content: string,
  patientId?: number | null,
  appointmentId?: number | null,
): Promise<string> {
  const [settings] = await db.select().from(settingsTable).limit(1);

  let patientName = "환자";
  let appointmentDatetime = "예약일시";
  let treatmentType = "진료";

  if (patientId) {
    const [patient] = await db
      .select()
      .from(patientsTable)
      .where(eq(patientsTable.id, patientId));
    if (patient) patientName = patient.name;
  }

  if (appointmentId) {
    const [appt] = await db
      .select()
      .from(appointmentsTable)
      .where(eq(appointmentsTable.id, appointmentId));
    if (appt) {
      appointmentDatetime = formatKoreanDatetime(appt.appointmentDatetime);
      treatmentType = appt.treatmentType;
      if (!patientId) {
        const [p] = await db
          .select()
          .from(patientsTable)
          .where(eq(patientsTable.id, appt.patientId));
        if (p) patientName = p.name;
      }
    }
  }

  const map: Record<string, string> = {
    환자명: patientName,
    예약일시: appointmentDatetime,
    진료유형: treatmentType,
    병원명: settings?.hospitalName || VARIABLE_DEFAULTS.병원명,
    병원전화번호: settings?.hospitalPhone || VARIABLE_DEFAULTS.병원전화번호,
    병원주소: settings?.hospitalAddress || VARIABLE_DEFAULTS.병원주소,
  };

  return content.replace(/\{([^}]+)\}/g, (full, key: string) => {
    const trimmed = key.trim();
    return trimmed in map ? map[trimmed]! : full;
  });
}

export function formatKoreanDatetime(date: Date): string {
  // 서버는 UTC로 동작할 수 있으므로 한국시간(KST, UTC+9)으로 변환해 포맷한다.
  const d = new Date(date);
  const kst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
  const yyyy = kst.getUTCFullYear();
  const mm = String(kst.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(kst.getUTCDate()).padStart(2, "0");
  const hh = String(kst.getUTCHours()).padStart(2, "0");
  const min = String(kst.getUTCMinutes()).padStart(2, "0");
  return `${yyyy}년 ${mm}월 ${dd}일 ${hh}:${min}`;
}
