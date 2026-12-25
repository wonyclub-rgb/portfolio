import type {
  Customer,
  Consultation,
  Tag,
  UploadLog,
  DuplicateLog,
} from "@workspace/db";

function iso(value: Date | string | null | undefined): string {
  if (value == null) return new Date(0).toISOString();
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export function serializeCustomer(c: Customer) {
  return {
    id: c.id,
    customerCode: c.customerCode,
    name: c.name,
    phone: c.phone,
    email: c.email ?? null,
    region: c.region ?? null,
    ageGroup: c.ageGroup ?? null,
    gender: c.gender ?? null,
    job: c.job ?? null,
    source: c.source ?? null,
    interestProduct: c.interestProduct ?? null,
    inquiryContent: c.inquiryContent ?? null,
    customerGrade: c.customerGrade,
    consultationStatus: c.consultationStatus,
    salesStage: c.salesStage,
    privacyConsent: c.privacyConsent,
    marketingConsent: c.marketingConsent,
    manager: c.manager ?? null,
    memo: c.memo ?? null,
    lastConsultationDate: c.lastConsultationDate ?? null,
    createdAt: iso(c.createdAt),
    updatedAt: iso(c.updatedAt),
  };
}

export function serializeConsultation(
  c: Consultation,
  customerName?: string | null,
) {
  return {
    id: c.id,
    customerId: c.customerId,
    customerName: customerName ?? null,
    consultationDate: iso(c.consultationDate),
    consultant: c.consultant,
    consultationType: c.consultationType,
    content: c.content,
    customerResponse: c.customerResponse ?? null,
    nextAction: c.nextAction ?? null,
    nextContactDate: c.nextContactDate ?? null,
    result: c.result ?? null,
    createdAt: iso(c.createdAt),
  };
}

export function serializeTag(t: Tag, customerCount?: number) {
  return {
    id: t.id,
    name: t.name,
    color: t.color,
    ...(customerCount !== undefined ? { customerCount } : {}),
  };
}

export function serializeUploadLog(u: UploadLog) {
  return {
    id: u.id,
    fileName: u.fileName,
    totalCount: u.totalCount,
    successCount: u.successCount,
    duplicateCount: u.duplicateCount,
    errorCount: u.errorCount,
    uploadedAt: iso(u.uploadedAt),
    uploadedBy: u.uploadedBy ?? null,
  };
}

export function serializeDuplicate(
  d: DuplicateLog,
  existingCustomer?: Customer | null,
) {
  return {
    id: d.id,
    existingCustomer: existingCustomer
      ? serializeCustomer(existingCustomer)
      : undefined,
    candidate: {
      name: d.newCustomerData.name ?? null,
      phone: d.newCustomerData.phone ?? null,
      email: d.newCustomerData.email ?? null,
      region: d.newCustomerData.region ?? null,
      source: d.newCustomerData.source ?? null,
      interestProduct: d.newCustomerData.interestProduct ?? null,
      inquiryContent: d.newCustomerData.inquiryContent ?? null,
      manager: d.newCustomerData.manager ?? null,
      privacyConsent: d.newCustomerData.privacyConsent ?? null,
      marketingConsent: d.newCustomerData.marketingConsent ?? null,
    },
    duplicateReason: d.duplicateReason,
    status: d.status,
    createdAt: iso(d.createdAt),
  };
}
