import { Router, type IRouter } from "express";
import { db, messageLogsTable, patientsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import {
  ListMessageLogsQueryParams,
  CreateMessageLogBody,
  UpdateMessageLogBody,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { serializeMessageLog } from "../lib/serializers";

const router: IRouter = Router();
router.use(requireAuth);

async function patientName(patientId: number): Promise<string> {
  const [p] = await db
    .select({ name: patientsTable.name })
    .from(patientsTable)
    .where(eq(patientsTable.id, patientId));
  return p?.name ?? "";
}

router.get("/message-logs", async (req, res) => {
  const q = ListMessageLogsQueryParams.safeParse(req.query);
  const conditions = [];
  if (q.success && q.data.status?.trim()) {
    conditions.push(eq(messageLogsTable.status, q.data.status.trim()));
  }
  if (q.success && q.data.patientId !== undefined) {
    conditions.push(eq(messageLogsTable.patientId, q.data.patientId));
  }
  if (q.success && q.data.appointmentId !== undefined) {
    conditions.push(eq(messageLogsTable.appointmentId, q.data.appointmentId));
  }

  const rows = await db
    .select({ log: messageLogsTable, name: patientsTable.name })
    .from(messageLogsTable)
    .innerJoin(patientsTable, eq(messageLogsTable.patientId, patientsTable.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(messageLogsTable.createdAt));

  res.json(rows.map((r) => serializeMessageLog(r.log, r.name)));
});

router.post("/message-logs", async (req, res) => {
  const parsed = CreateMessageLogBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const d = parsed.data;
  const [row] = await db
    .insert(messageLogsTable)
    .values({
      patientId: d.patientId,
      appointmentId: d.appointmentId ?? null,
      messageType: d.messageType,
      channel: d.channel,
      content: d.content,
      status: d.status,
      isRead: d.isRead ?? false,
      sentAt: d.sentAt ? new Date(d.sentAt) : null,
    })
    .returning();
  res.status(201).json(serializeMessageLog(row, await patientName(row.patientId)));
});

router.patch("/message-logs/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = UpdateMessageLogBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const d = parsed.data;
  const [row] = await db
    .update(messageLogsTable)
    .set({
      ...(d.patientId !== undefined ? { patientId: d.patientId } : {}),
      ...(d.appointmentId !== undefined
        ? { appointmentId: d.appointmentId }
        : {}),
      ...(d.messageType !== undefined ? { messageType: d.messageType } : {}),
      ...(d.channel !== undefined ? { channel: d.channel } : {}),
      ...(d.content !== undefined ? { content: d.content } : {}),
      ...(d.status !== undefined ? { status: d.status } : {}),
      ...(d.isRead !== undefined ? { isRead: d.isRead } : {}),
      ...(d.sentAt !== undefined
        ? { sentAt: d.sentAt ? new Date(d.sentAt) : null }
        : {}),
    })
    .where(eq(messageLogsTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "로그를 찾을 수 없습니다." });
    return;
  }
  res.json(serializeMessageLog(row, await patientName(row.patientId)));
});

router.delete("/message-logs/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(messageLogsTable).where(eq(messageLogsTable.id, id));
  res.json({ ok: true });
});

router.patch("/message-logs/:id/read", async (req, res) => {
  const id = Number(req.params.id);
  const [row] = await db
    .update(messageLogsTable)
    .set({ isRead: true })
    .where(eq(messageLogsTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "로그를 찾을 수 없습니다." });
    return;
  }
  res.json({ ok: true });
});

export default router;
