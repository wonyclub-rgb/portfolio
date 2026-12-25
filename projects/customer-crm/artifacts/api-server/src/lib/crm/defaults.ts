export const DEFAULT_SOURCES = [
  "홈페이지",
  "네이버 검색광고",
  "네이버 블로그",
  "인스타그램",
  "페이스북",
  "유튜브",
  "지인 소개",
  "전화 문의",
  "오프라인 행사",
  "기타",
];

export const DEFAULT_PRODUCTS = [
  "고객 DB 자동화 솔루션",
  "마케팅 대행 서비스",
  "기업 컨설팅",
  "교육 프로그램",
  "랜딩페이지 제작",
  "유지보수 서비스",
  "프리미엄 통합 패키지",
];

export const CONSULTATION_STATUSES = [
  "상담대기",
  "상담진행",
  "재상담예정",
  "견적전달",
  "계약검토",
  "계약완료",
  "보류",
  "실패",
];

export const SALES_STAGES = [
  "신규문의",
  "상담대기",
  "1차상담",
  "견적전달",
  "계약검토",
  "계약완료",
  "보류",
  "실패",
];

export const GRADES = ["A등급", "B등급", "C등급", "D등급", "보류"];

export const CONSULTATION_TYPES = [
  "전화",
  "문자",
  "카카오톡",
  "이메일",
  "방문",
  "온라인문의",
];

export const STAGE_PROBABILITY: Record<string, number> = {
  신규문의: 0.1,
  상담대기: 0.15,
  "1차상담": 0.3,
  견적전달: 0.5,
  계약검토: 0.75,
  계약완료: 1,
  보류: 0.05,
  실패: 0,
};

export const BASE_DEAL_VALUE = 3_000_000;

export function defaultSettings(): Record<string, string> {
  return {
    companyName: "샘플상사 A",
    customerCodePrefix: "SA",
    defaultManager: "김상담",
    privacyRetentionMonths: "36",
    sources: JSON.stringify(DEFAULT_SOURCES),
    products: JSON.stringify(DEFAULT_PRODUCTS),
    consultationStatuses: JSON.stringify(CONSULTATION_STATUSES),
    salesStages: JSON.stringify(SALES_STAGES),
  };
}
