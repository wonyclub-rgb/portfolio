import {
  db,
  appointmentsTable,
  messageLogsTable,
  messageTemplatesTable,
} from "@workspace/db";
import { and, eq, gte, lt, inArray } from "drizzle-orm";
import { createAndSendLog, renderTemplate } from "./messageService";

/**
 * 발송 스케줄러 서비스
 *
 * 현재는 cron 자동 실행 대신 관리자 화면의 버튼 클릭으로 수동 실행됩니다.
 * 추후 node-cron 등으로 아래 함수들을 주기 실행하도록 확장할 수 있습니다.
 *
 * 예 (추후 구현):
 *   cron.schedule("0 10 * * *", generateDayBeforeReminders); // 매일 10시 하루 전 리마인드
 *   cron.schedule("0 8 * * *", generateDayOfReminders);      // 매일 8시 당일 리마인드
 */

const ACTIVE_STATUSES = ["예약확정", "변경"];

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(d: Date, days: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}

async function getActiveTemplate(messageType: string) {
  const [tpl] = await db
    .select()
    .from(messageTemplatesTable)
    .where(
      and(
        eq(messageTemplatesTable.messageType, messageType),
        eq(messageTemplatesTable.isActive, true),
      ),
    )
    .limit(1);
  return tpl;
}

async function logExists(appointmentId: number, messageType: string) {
  const [existing] = await db
    .select({ id: messageLogsTable.id })
    .from(messageLogsTable)
    .where(
      and(
        eq(messageLogsTable.appointmentId, appointmentId),
        eq(messageLogsTable.messageType, messageType),
      ),
    )
    .limit(1);
  return Boolean(existing);
}

async function generateRemindersForRange(
  messageType: string,
  rangeStart: Date,
  rangeEnd: Date,
  defaultContent: string,
): Promise<number> {
  const appts = await db
    .select()
    .from(appointmentsTable)
    .where(
      and(
        gte(appointmentsTable.appointmentDatetime, rangeStart),
        lt(appointmentsTable.appointmentDatetime, rangeEnd),
        inArray(appointmentsTable.status, ACTIVE_STATUSES),
      ),
    );

  const tpl = await getActiveTemplate(messageType);
  const channel = tpl?.channel ?? "카카오 알림톡";

  let created = 0;
  for (const appt of appts) {
    if (await logExists(appt.id, messageType)) continue;
    const rawContent = tpl?.content ?? defaultContent;
    const content = await renderTemplate(rawContent, appt.patientId, appt.id);
    await createAndSendLog({
      patientId: appt.patientId,
      appointmentId: appt.id,
      messageType,
      channel,
      content,
    });
    created += 1;
  }
  return created;
}

export async function generateDayBeforeReminders(): Promise<number> {
  const tomorrow = startOfDay(addDays(new Date(), 1));
  const dayAfter = addDays(tomorrow, 1);
  return generateRemindersForRange(
    "하루 전 리마인드",
    tomorrow,
    dayAfter,
    "{환자명}님, 내일 {예약일시} {진료유형} 예약이 예정되어 있습니다. {병원명}",
  );
}

export async function generateDayOfReminders(): Promise<number> {
  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1);
  return generateRemindersForRange(
    "당일 리마인드",
    today,
    tomorrow,
    "{환자명}님, 오늘 {예약일시} {진료유형} 예약이 있습니다. {병원명}",
  );
}

/**
 * 미발송(대기)/실패 알림을 재처리하여 Mock 발송 성공 처리한다.
 */
export async function retryFailedMessages(): Promise<number> {
  const pending = await db
    .select()
    .from(messageLogsTable)
    .where(inArray(messageLogsTable.status, ["대기", "실패"]));

  let processed = 0;
  for (const log of pending) {
    await db
      .update(messageLogsTable)
      .set({ status: "성공", sentAt: new Date() })
      .where(eq(messageLogsTable.id, log.id));
    processed += 1;
  }
  return processed;
}
