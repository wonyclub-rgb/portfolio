import { Router, type IRouter } from "express";
import { db, messageTemplatesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateMessageTemplateBody,
  UpdateMessageTemplateBody,
  PreviewMessageTemplateBody,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { serializeMessageTemplate } from "../lib/serializers";
import { renderTemplate } from "../services/messageService";

const router: IRouter = Router();
router.use(requireAuth);

router.get("/message-templates", async (_req, res) => {
  const rows = await db
    .select()
    .from(messageTemplatesTable)
    .orderBy(desc(messageTemplatesTable.createdAt));
  res.json(rows.map(serializeMessageTemplate));
});

router.post("/message-templates", async (req, res) => {
  const parsed = CreateMessageTemplateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const d = parsed.data;
  const [row] = await db
    .insert(messageTemplatesTable)
    .values({
      templateName: d.templateName,
      messageType: d.messageType,
      channel: d.channel,
      content: d.content,
      isActive: d.isActive ?? true,
    })
    .returning();
  res.status(201).json(serializeMessageTemplate(row));
});

router.post("/message-templates/preview", async (req, res) => {
  const parsed = PreviewMessageTemplateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "content 가 필요합니다." });
    return;
  }
  const { content, patientId, appointmentId } = parsed.data;
  const preview = await renderTemplate(content, patientId, appointmentId);
  res.json({ preview });
});

router.get("/message-templates/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [row] = await db
    .select()
    .from(messageTemplatesTable)
    .where(eq(messageTemplatesTable.id, id));
  if (!row) {
    res.status(404).json({ error: "템플릿을 찾을 수 없습니다." });
    return;
  }
  res.json(serializeMessageTemplate(row));
});

router.patch("/message-templates/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = UpdateMessageTemplateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "입력값이 올바르지 않습니다." });
    return;
  }
  const d = parsed.data;
  const [row] = await db
    .update(messageTemplatesTable)
    .set({
      ...(d.templateName !== undefined ? { templateName: d.templateName } : {}),
      ...(d.messageType !== undefined ? { messageType: d.messageType } : {}),
      ...(d.channel !== undefined ? { channel: d.channel } : {}),
      ...(d.content !== undefined ? { content: d.content } : {}),
      ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
      updatedAt: new Date(),
    })
    .where(eq(messageTemplatesTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "템플릿을 찾을 수 없습니다." });
    return;
  }
  res.json(serializeMessageTemplate(row));
});

router.delete("/message-templates/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(messageTemplatesTable).where(eq(messageTemplatesTable.id, id));
  res.json({ ok: true });
});

export default router;
