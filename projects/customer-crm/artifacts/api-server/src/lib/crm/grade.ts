import type { Customer } from "@workspace/db";

/**
 * Automatic customer grading based on sales stage, consultation status, the
 * number of consultations, and marketing consent. Higher engagement and later
 * pipeline stages yield a better grade.
 */
export function computeGrade(
  customer: Pick<
    Customer,
    "salesStage" | "consultationStatus" | "marketingConsent"
  >,
  consultationCount: number,
): string {
  const { salesStage, consultationStatus } = customer;

  if (salesStage === "계약완료" || consultationStatus === "계약완료") {
    return "A등급";
  }
  if (salesStage === "보류" || salesStage === "실패") {
    return "보류";
  }
  if (
    salesStage === "계약검토" ||
    salesStage === "견적전달" ||
    consultationStatus === "계약검토" ||
    consultationStatus === "견적전달"
  ) {
    return "B등급";
  }
  if (
    salesStage === "1차상담" ||
    consultationStatus === "상담진행" ||
    consultationStatus === "재상담예정" ||
    consultationCount >= 2
  ) {
    return "C등급";
  }
  return "D등급";
}
