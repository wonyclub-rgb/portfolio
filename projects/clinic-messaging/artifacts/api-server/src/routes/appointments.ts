import { Router, type IRouter } from "express";
import { db, appointmentsTable, patientsTable } from "@workspace/db";
import { eq, and, gte, lte, desc, asc } from "drizzle-orm";
import {
  CreateAppointmentBody,
  UpdateAppointmentBody,
  ListAppointmentsQueryParams,
  GetAppointmentCalendarQueryParams,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { serializeAppointment } from "../lib/serializers";
import { createAndSendLog, renderTemplate } from "../services/messageService";

const router: IRouter = Router();
router.use(requireAuth);

async function patientName(patientId: number): Promise<string> {
  const [p] = await db
    .select({ name: patientsTable.name })
    .from(patientsTable)
    .where(eq(patientsTable.id, patientId));
  return p?.name ?? "";
}

router.get("/appointments", async (req, res) => {
  const q = ListAppointmentsQueryParams.safeParse(req.query);
  const conditions = [];
  if (q.success && q.data.date) {
    // 날짜 필터는 한국 시간(KST, +09:00) 기준 하루로 해석한다.
    // 서버 타임존(보통 UTC)에 영향받지 않도록 오프셋을 명시해, 대시보드의
    // KST 하루 경계 계산과 동일한 날짜 집합을 보장한다.
    const start = new Date(`${q.data.date}T00:00:00.000+09:00`);
    const end = new Date(`${q.data.date}T23:59:59.999+09:00`);
    conditions.push(gte(appointmentsTable.appointmentDatetime, start));
    conditions.push(lte(appointmentsTable.appointmentDatetime, end));
  }
  if (q.success && q.data.status) {
    conditions.push(eq(appointmentsTable.status, q.data.status));
  }
  if (q.success && q.data.patientId) {
    conditions.push(eq(appointmentsTable.patientId, Number(q.data.patientId)));
  }

  const rows = await db
    .select({ appt: appointmentsTable, name: patientsTable.name })
    .from(appointmentsTable)
    .innerJoin(patientsTable, eq(appointmentsTable.patientId, patientsTable.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(appointmentsTable.appointmentDatetime));

  res.json(rows.map((r) => serializeAppointment(r.appt, r.name)));
});

router.get("/appointments/calendar", async (req, res) => {
  const q = GetAppointmentCalendarQueryParams.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ error: "month(YYYY-MM) 파라미터가 필요합니다." });
    return;
  }
  const [yearStr, monthStr] = q.data.month.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) {
    res.status(400).json({ error: "month 형식이 올바르지 않습니다. (YYYY-MM)" });
    return;
  }
  const start = new Date(year, month - 1, 1, 0, 0, 0);
  const end = new Date(year, month, 0, 23, 59, 59, 999);

  const rows = await db
    .select()
    .from(appointmentsTable)
    .where(
      and(
        gte(appointmentsTable.appointmentDatetime, start),
        lte(appointmentsTable.appointmentDatetime, end),
      ),
    );

  const byDate = new Map<
    string,
    {
      date: string;
      total: number;
      confirmedCount: number;
      changedCount: number;
      cancelledCount: number;
      completedCount: number;
      noshowCount: number;
    }
  >();

  for (const a of rows) {
    const d = new Date(a.appointmentDatetime);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const entry =
      byDate.get(key) ??
      {
        date: key,
        total: 0,
        confirmedCount: 0,
        changedCount: 0,
        cancelledCount: 0,
        completedCount: 0,
        noshowCount: 0,
      };
    entry.total += 1;
    if (a.status === "예약확정") entry.confirmedCount += 1;
    else if (a.status === "변경") entry.changedCount += 1;
    else if (a.status === "취소") entry.cancelledCount += 1;
    else if (a.status === "완료") entry.completedCount += 1;
    else if (a.status === "노쇼") entry.noshowCount += 1;
    byDate.set(key, entry);
  }

  res.json(Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date)));
});

router.post("/appointments", async (req, res) => {
  const parsed = CreateAppointmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const d = parsed.data;
  const [row] = await db
    .insert(appointmentsTable)
    .values({
      patientId: d.patientId,
      appointmentDatetime: new Date(d.appointmentDatetime),
      treatmentType: d.treatmentType,
      doctorName: d.doctorName,
      status: d.status,
      memo: d.memo ?? "",
    })
    .returning();

  // 예약 생성 시 예약 확정 알림 자동 발송 (Mock)
  const content = await renderTemplate(
    "{환자명}님, {예약일시} {진료유형} 예약이 확정되었습니다. {병원명}",
    row.patientId,
    row.id,
  );
  await createAndSendLog({
    patientId: row.patientId,
    appointmentId: row.id,
    messageType: "예약 확정 알림",
    channel: "카카오 알림톡",
    content,
  });

  res.status(201).json(serializeAppointment(row, await patientName(row.patientId)));
});

router.get("/appointments/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [row] = await db
    .select()
    .from(appointmentsTable)
    .where(eq(appointmentsTable.id, id));
  if (!row) {
    res.status(404).json({ error: "예약을 찾을 수 없습니다." });
    return;
  }
  res.json(serializeAppointment(row, await patientName(row.patientId)));
});

router.patch("/appointments/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = UpdateAppointmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const d = parsed.data;
  const [prev] = await db
    .select()
    .from(appointmentsTable)
    .where(eq(appointmentsTable.id, id));
  if (!prev) {
    res.status(404).json({ error: "예약을 찾을 수 없습니다." });
    return;
  }

  const [row] = await db
    .update(appointmentsTable)
    .set({
      ...(d.patientId !== undefined ? { patientId: d.patientId } : {}),
      ...(d.appointmentDatetime !== undefined
        ? { appointmentDatetime: new Date(d.appointmentDatetime) }
        : {}),
      ...(d.treatmentType !== undefined ? { treatmentType: d.treatmentType } : {}),
      ...(d.doctorName !== undefined ? { doctorName: d.doctorName } : {}),
      ...(d.status !== undefined ? { status: d.status } : {}),
      ...(d.memo !== undefined ? { memo: d.memo } : {}),
      updatedAt: new Date(),
    })
    .where(eq(appointmentsTable.id, id))
    .returning();

  // 상태 변경 시 안내 메시지 자동 발송 (Mock)
  if (d.status !== undefined && d.status !== prev.status) {
    if (d.status === "변경") {
      const content = await renderTemplate(
        "{환자명}님, 예약이 {예약일시} {진료유형}(으)로 변경되었습니다. {병원명}",
        row.patientId,
        row.id,
      );
      await createAndSendLog({
        patientId: row.patientId,
        appointmentId: row.id,
        messageType: "예약 변경 안내",
        channel: "카카오 알림톡",
        content,
      });
    } else if (d.status === "취소") {
      const content = await renderTemplate(
        "{환자명}님, {예약일시} {진료유형} 예약이 취소되었습니다. 문의: {병원전화번호}",
        row.patientId,
        row.id,
      );
      await createAndSendLog({
        patientId: row.patientId,
        appointmentId: row.id,
        messageType: "예약 취소 안내",
        channel: "카카오 알림톡",
        content,
      });
    }
  }

  res.json(serializeAppointment(row, await patientName(row.patientId)));
});

router.delete("/appointments/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(appointmentsTable).where(eq(appointmentsTable.id, id));
  res.json({ ok: true });
});

export default router;
