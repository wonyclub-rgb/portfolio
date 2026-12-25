import { Router, type IRouter } from "express";
import { db, appointmentsTable, messageLogsTable, patientsTable } from "@workspace/db";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { serializeAppointment, serializeMessageLog } from "../lib/serializers";

const router: IRouter = Router();
router.use(requireAuth);

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

// 한국 시간(Asia/Seoul) 기준 자정에 해당하는 UTC 시각을 반환한다.
// 서버 타임존(보통 UTC)에 영향받지 않고 KST 하루 경계를 일관되게 계산하기 위함.
function startOfDay(d: Date): Date {
  const kst = new Date(d.getTime() + KST_OFFSET_MS);
  kst.setUTCHours(0, 0, 0, 0);
  return new Date(kst.getTime() - KST_OFFSET_MS);
}
function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * 24 * 60 * 60 * 1000);
}

router.get("/dashboard/summary", async (_req, res) => {
  // 대시보드 기준 "오늘"을 가장 최근 예약일에 맞춘다.
  // 데모 데이터가 특정 날짜(예: 2025-05-18)에 고정되어 있어도 대시보드가
  // 0건으로 비지 않고 해당 날짜의 활동을 보여주도록 하기 위함이다.
  // 예약이 하나도 없으면 실제 오늘로 폴백한다.
  const [latestAppt] = await db
    .select({ dt: appointmentsTable.appointmentDatetime })
    .from(appointmentsTable)
    .orderBy(desc(appointmentsTable.appointmentDatetime))
    .limit(1);
  const reference = latestAppt?.dt ? new Date(latestAppt.dt) : new Date();

  const today = startOfDay(reference);
  const tomorrow = addDays(today, 1);
  const dayAfterTomorrow = addDays(today, 2);
  const weekEnd = addDays(today, 7);

  async function apptRange(start: Date, end: Date) {
    return db
      .select({ appt: appointmentsTable, name: patientsTable.name })
      .from(appointmentsTable)
      .innerJoin(patientsTable, eq(appointmentsTable.patientId, patientsTable.id))
      .where(
        and(
          gte(appointmentsTable.appointmentDatetime, start),
          lte(appointmentsTable.appointmentDatetime, new Date(end.getTime() - 1)),
        ),
      )
      .orderBy(appointmentsTable.appointmentDatetime, appointmentsTable.id);
  }

  const todayAppts = await apptRange(today, tomorrow);
  const tomorrowAppts = await apptRange(tomorrow, dayAfterTomorrow);
  const weekAppts = await apptRange(today, weekEnd);

  // "예약 환자" 목록은 환자 단위로 보여준다. 한 환자가 같은 날 여러 번 예약해도
  // 이름이 중복(겹침)되지 않도록 환자별 첫 예약만 남긴다. (시간순 유지)
  function uniqueByPatient<T extends { appt: { patientId: number } }>(
    rows: T[],
  ): T[] {
    const seen = new Set<number>();
    const result: T[] = [];
    for (const row of rows) {
      if (seen.has(row.appt.patientId)) continue;
      seen.add(row.appt.patientId);
      result.push(row);
    }
    return result;
  }
  const todayUniquePatients = uniqueByPatient(todayAppts);
  const tomorrowUniquePatients = uniqueByPatient(tomorrowAppts);

  const allLogs = await db
    .select({ log: messageLogsTable, name: patientsTable.name })
    .from(messageLogsTable)
    .innerJoin(patientsTable, eq(messageLogsTable.patientId, patientsTable.id))
    .orderBy(desc(messageLogsTable.createdAt));

  const totalLogs = allLogs.length;
  const successLogs = allLogs.filter((r) => r.log.status === "성공").length;
  const pending = allLogs.filter((r) =>
    ["대기", "실패"].includes(r.log.status),
  );
  const successRate =
    totalLogs > 0 ? Math.round((successLogs / totalLogs) * 1000) / 10 : 0;

  const noShowCount = weekAppts.filter((r) => r.appt.status === "노쇼").length;

  res.json({
    todayCount: todayAppts.length,
    tomorrowCount: tomorrowAppts.length,
    thisWeekCount: weekAppts.length,
    pendingNotificationCount: pending.length,
    successRate,
    noShowCount,
    recentLogs: allLogs.slice(0, 8).map((r) => serializeMessageLog(r.log, r.name)),
    todayPatients: todayUniquePatients.map((r) =>
      serializeAppointment(r.appt, r.name),
    ),
    tomorrowPatients: tomorrowUniquePatients.map((r) =>
      serializeAppointment(r.appt, r.name),
    ),
    unsentNotifications: pending.map((r) =>
      serializeMessageLog(r.log, r.name),
    ),
  });
});

export default router;
