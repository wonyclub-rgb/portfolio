import type { Customer } from "@workspace/db";

export function normalizePhone(phone: string | null | undefined): string {
  return (phone ?? "").replace(/\D/g, "");
}

export type DuplicateMatch = {
  customer: Customer;
  reason: string;
};

/**
 * Detect whether a candidate matches an existing customer. Rules (in order):
 *  1. Exact phone match (after normalization)
 *  2. Exact email match (case-insensitive)
 *  3. Same name + last 4 digits of phone
 */
export function findDuplicate(
  candidate: { name?: string | null; phone?: string | null; email?: string | null },
  existing: Customer[],
): DuplicateMatch | null {
  const candPhone = normalizePhone(candidate.phone);
  const candEmail = (candidate.email ?? "").trim().toLowerCase();
  const candName = (candidate.name ?? "").trim();
  const candLast4 = candPhone.slice(-4);

  for (const c of existing) {
    const cPhone = normalizePhone(c.phone);
    if (candPhone && cPhone && candPhone === cPhone) {
      return { customer: c, reason: "연락처 일치" };
    }
  }
  for (const c of existing) {
    const cEmail = (c.email ?? "").trim().toLowerCase();
    if (candEmail && cEmail && candEmail === cEmail) {
      return { customer: c, reason: "이메일 일치" };
    }
  }
  for (const c of existing) {
    const cPhone = normalizePhone(c.phone);
    if (
      candName &&
      candLast4 &&
      candName === c.name.trim() &&
      candLast4 === cPhone.slice(-4)
    ) {
      return { customer: c, reason: "이름 + 연락처 뒷자리 일치" };
    }
  }
  return null;
}
