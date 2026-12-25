import { Router, type IRouter } from "express";
import {
  db,
  patientsTable,
  appointmentsTable,
  messageLogsTable,
  healthContentsTable,
  settingsTable,
} from "@workspace/db";
import { eq, and, gte, desc, inArray } from "drizzle-orm";
import {
  serializePatient,
  serializeAppointment,
  serializeHealthContent,
  serializeMessageLog,
} from "../lib/serializers";

const router: IRouter = Router();

// 환자용 모바일 웹은 데모 목적상 별도 인증 없이 환자 id 로 접근한다.
router.get("/mobile/patients/:id/home", async (req, res) => {
  const id = Number(req.params.id);
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.id, id));
  if (!patient) {
    res.status(404).json({ error: "환자를 찾을 수 없습니다." });
    return;
  }

  const now = new Date();
  const [nextAppt] = await db
    .select()
    .from(appointmentsTable)
    .where(
      and(
        eq(appointmentsTable.patientId, id),
        gte(appointmentsTable.appointmentDatetime, now),
        inArray(appointmentsTable.status, ["예약확정", "변경"]),
      ),
    )
    .orderBy(appointmentsTable.appointmentDatetime)
    .limit(1);

  const [latestLog] = await db
    .select()
    .from(messageLogsTable)
    .where(eq(messageLogsTable.patientId, id))
    .orderBy(desc(messageLogsTable.createdAt))
    .limit(1);

  const allContents = await db
    .select()
    .from(healthContentsTable)
    .where(eq(healthContentsTable.isActive, true))
    .orderBy(desc(healthContentsTable.createdAt));

  const tags = new Set(patient.diseaseTags);
  const matched = allContents.filter((c) =>
    c.diseaseTags.some((t: string) => tags.has(t)),
  );
  const recentContents = (matched.length ? matched : allContents).slice(0, 5);

  res.json({
    patient: serializePatient(patient),
    nextAppointment: nextAppt
      ? serializeAppointment(nextAppt, patient.name)
      : null,
    todayMessage: latestLog ? latestLog.content : null,
    recentContents: recentContents.map(serializeHealthContent),
  });
});

router.get("/mobile/patients/:id/appointments", async (req, res) => {
  const id = Number(req.params.id);
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.id, id));
  if (!patient) {
    res.status(404).json({ error: "환자를 찾을 수 없습니다." });
    return;
  }
  const rows = await db
    .select()
    .from(appointmentsTable)
    .where(eq(appointmentsTable.patientId, id))
    .orderBy(desc(appointmentsTable.appointmentDatetime));
  res.json(rows.map((a) => serializeAppointment(a, patient.name)));
});

router.get("/mobile/patients/:id/contents", async (req, res) => {
  const id = Number(req.params.id);
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.id, id));
  if (!patient) {
    res.status(404).json({ error: "환자를 찾을 수 없습니다." });
    return;
  }
  const allContents = await db
    .select()
    .from(healthContentsTable)
    .where(eq(healthContentsTable.isActive, true))
    .orderBy(desc(healthContentsTable.createdAt));
  const tags = new Set(patient.diseaseTags);
  const matched = allContents.filter((c) =>
    c.diseaseTags.some((t: string) => tags.has(t)),
  );
  const result = matched.length ? matched : allContents;
  res.json(result.map(serializeHealthContent));
});

router.get("/mobile/patients/:id/notifications", async (req, res) => {
  const id = Number(req.params.id);
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.id, id));
  if (!patient) {
    res.status(404).json({ error: "환자를 찾을 수 없습니다." });
    return;
  }
  const rows = await db
    .select()
    .from(messageLogsTable)
    .where(eq(messageLogsTable.patientId, id))
    .orderBy(desc(messageLogsTable.createdAt));
  res.json(rows.map((l) => serializeMessageLog(l, patient.name)));
});

router.get("/mobile/info", async (_req, res) => {
  const [settings] = await db.select().from(settingsTable).limit(1);
  if (!settings) {
    res.status(404).json({ error: "병원 정보를 찾을 수 없습니다." });
    return;
  }
  res.json({
    hospitalName: settings.hospitalName,
    hospitalPhone: settings.hospitalPhone,
    hospitalAddress: settings.hospitalAddress,
    openingHours: settings.openingHours,
    pushEnabled: settings.pushEnabled,
  });
});

export default router;
