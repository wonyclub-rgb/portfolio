import { Router, type IRouter } from "express";
import {
  db,
  patientsTable,
  appointmentsTable,
  messageLogsTable,
  healthContentsTable,
} from "@workspace/db";
import { eq, desc, ilike, or, and } from "drizzle-orm";
import {
  CreatePatientBody,
  UpdatePatientBody,
  ListPatientsQueryParams,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import {
  serializePatient,
  serializeAppointment,
  serializeMessageLog,
  serializeHealthContent,
} from "../lib/serializers";

const router: IRouter = Router();
router.use(requireAuth);

router.get("/patients", async (req, res) => {
  const q = ListPatientsQueryParams.safeParse(req.query);
  const search = q.success ? q.data.search?.trim() : undefined;

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(patientsTable.name, `%${search}%`),
        ilike(patientsTable.phone, `%${search}%`),
      ),
    );
  }

  const rows = await db
    .select()
    .from(patientsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(patientsTable.createdAt));

  res.json(rows.map(serializePatient));
});

router.post("/patients", async (req, res) => {
  const parsed = CreatePatientBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const d = parsed.data;
  const [row] = await db
    .insert(patientsTable)
    .values({
      name: d.name,
      phone: d.phone,
      birthDate: d.birthDate,
      gender: d.gender,
      diseaseTags: d.diseaseTags ?? [],
      memo: d.memo ?? "",
    })
    .returning();
  res.status(201).json(serializePatient(row));
});

router.get("/patients/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.id, id));
  if (!patient) {
    res.status(404).json({ error: "환자를 찾을 수 없습니다." });
    return;
  }

  const appts = await db
    .select()
    .from(appointmentsTable)
    .where(eq(appointmentsTable.patientId, id))
    .orderBy(desc(appointmentsTable.appointmentDatetime));

  const logs = await db
    .select()
    .from(messageLogsTable)
    .where(eq(messageLogsTable.patientId, id))
    .orderBy(desc(messageLogsTable.createdAt));

  const allContents = await db
    .select()
    .from(healthContentsTable)
    .where(eq(healthContentsTable.isActive, true));

  const tags = new Set(patient.diseaseTags);
  const recommended = allContents
    .filter((c) => c.diseaseTags.some((t: string) => tags.has(t)))
    .slice(0, 5);

  res.json({
    patient: serializePatient(patient),
    appointments: appts.map((a) => serializeAppointment(a, patient.name)),
    messageLogs: logs.map((l) => serializeMessageLog(l, patient.name)),
    recommendedContents: recommended.map(serializeHealthContent),
  });
});

router.patch("/patients/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = UpdatePatientBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const d = parsed.data;

  let createdAtDate: Date | undefined;
  if (d.createdAt !== undefined && d.createdAt !== "") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.createdAt)) {
      res.status(400).json({ error: "등록일 형식이 올바르지 않습니다 (YYYY-MM-DD)." });
      return;
    }
    // 한국 시간(KST, +09:00) 자정 기준으로 저장해 날짜 표시가 밀리지 않도록 함
    const parsedDate = new Date(`${d.createdAt}T00:00:00+09:00`);
    if (Number.isNaN(parsedDate.getTime())) {
      res.status(400).json({ error: "등록일이 유효한 날짜가 아닙니다." });
      return;
    }
    createdAtDate = parsedDate;
  }

  const [row] = await db
    .update(patientsTable)
    .set({
      ...(d.name !== undefined ? { name: d.name } : {}),
      ...(d.phone !== undefined ? { phone: d.phone } : {}),
      ...(d.birthDate !== undefined ? { birthDate: d.birthDate } : {}),
      ...(d.gender !== undefined ? { gender: d.gender } : {}),
      ...(d.diseaseTags !== undefined ? { diseaseTags: d.diseaseTags } : {}),
      ...(d.memo !== undefined ? { memo: d.memo } : {}),
      ...(createdAtDate !== undefined ? { createdAt: createdAtDate } : {}),
      updatedAt: new Date(),
    })
    .where(eq(patientsTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "환자를 찾을 수 없습니다." });
    return;
  }
  res.json(serializePatient(row));
});

router.delete("/patients/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(patientsTable).where(eq(patientsTable.id, id));
  res.json({ ok: true });
});

export default router;
