import type {
  Patient,
  Appointment,
  MessageTemplate,
  HealthContent,
  MessageLog,
  Settings,
} from "@workspace/db";

function iso(d: Date | null | undefined): string {
  return d ? new Date(d).toISOString() : "";
}

export function serializePatient(p: Patient) {
  return {
    id: p.id,
    name: p.name,
    phone: p.phone,
    birthDate: p.birthDate,
    gender: p.gender,
    diseaseTags: p.diseaseTags,
    memo: p.memo,
    createdAt: iso(p.createdAt),
    updatedAt: iso(p.updatedAt),
  };
}

export function serializeAppointment(a: Appointment, patientName: string) {
  return {
    id: a.id,
    patientId: a.patientId,
    patientName,
    appointmentDatetime: iso(a.appointmentDatetime),
    treatmentType: a.treatmentType,
    doctorName: a.doctorName,
    status: a.status,
    memo: a.memo,
    createdAt: iso(a.createdAt),
    updatedAt: iso(a.updatedAt),
  };
}

export function serializeMessageTemplate(t: MessageTemplate) {
  return {
    id: t.id,
    templateName: t.templateName,
    messageType: t.messageType,
    channel: t.channel,
    content: t.content,
    isActive: t.isActive,
    createdAt: iso(t.createdAt),
    updatedAt: iso(t.updatedAt),
  };
}

export function serializeHealthContent(c: HealthContent) {
  return {
    id: c.id,
    title: c.title,
    category: c.category,
    contentType: c.contentType,
    body: c.body,
    diseaseTags: c.diseaseTags,
    isActive: c.isActive,
    createdAt: iso(c.createdAt),
    updatedAt: iso(c.updatedAt),
  };
}

export function serializeMessageLog(l: MessageLog, patientName: string) {
  return {
    id: l.id,
    patientId: l.patientId,
    patientName,
    appointmentId: l.appointmentId ?? null,
    messageType: l.messageType,
    channel: l.channel,
    content: l.content,
    status: l.status,
    isRead: l.isRead,
    sentAt: l.sentAt ? iso(l.sentAt) : null,
    createdAt: iso(l.createdAt),
  };
}

function maskKey(key: string): string {
  if (!key) return "";
  if (key.length <= 4) return "****";
  return `${"*".repeat(Math.max(4, key.length - 4))}${key.slice(-4)}`;
}

export function serializeSettings(s: Settings) {
  return {
    id: s.id,
    hospitalName: s.hospitalName,
    hospitalPhone: s.hospitalPhone,
    hospitalAddress: s.hospitalAddress,
    openingHours: s.openingHours,
    kakaoApiKey: maskKey(s.kakaoApiKey),
    smsApiKey: maskKey(s.smsApiKey),
    pushEnabled: s.pushEnabled,
    updatedAt: iso(s.updatedAt),
  };
}
