# Customer CRM

**고객 DB 자동화 CRM**입니다. 상담 문의를 자동으로 데이터베이스화하고, 중복을 정리하며, 고객 등급·상담 이력·영업 단계를 한 곳에서 관리합니다. 화면은 모두 한국어로 제공됩니다.

여러 회사가 하나의 시스템을 함께 쓰는 **멀티테넌트** 구조입니다. 회사별로 로그인 계정과 데이터(고객·상담·태그·설정 등)가 완전히 분리되어, 한 회사 계정으로는 다른 회사의 데이터를 조회·수정할 수 없습니다. 기본 제공 회사는 **샘플상사 A**(고객코드 접두사 `SA`)와 **샘플상사 B**(접두사 `SB`)입니다.

## 주요 기능

- **회사별 로그인** — 회사마다 독립된 계정과 데이터(서명된 쿠키 세션)
  - 샘플상사 A: `demo-a / demo-a-1234`
  - 샘플상사 B: `demo-b / demo-b-1234`
- **대시보드** — 핵심 지표 카드와 차트(월별 신규, 유입경로/관심상품/영업단계/상담상태/태그 분포)
- **고객 관리** — 검색·필터 가능한 고객 데이터 테이블, 등급/상태 색상 뱃지, 상세 보기/수정
- **고객 등록** — 수동 등록, 공개 상담 신청 폼(`/register`, 신청 회사 선택), CSV/엑셀 일괄 등록(미리보기 → 커밋)
- **자동 중복 제거** — 연락처 → 이메일 → 이름+연락처 뒷자리 순으로 중복 탐지, 병합/무시/신규등록 처리
- **등급·태그** — 영업단계·상담상태·상담횟수 기반 자동 등급(A~D/보류), 태그 생성·할당
- **상담 이력 타임라인** — 고객별 상담 기록, 전체/오늘/예정 상담 조회
- **영업 파이프라인** — 단계별 칸반, 단계 변경 시 예상 매출 자동 계산
- **리포트** — 전환율, 동의율, 담당자별 실적 등
- **CSV 내보내기** — 고객 목록 다운로드
- **설정** — 회사 정보, 고객코드 접두사, 유입경로/상품 등 옵션, 데이터 백업/초기화
- **개인정보 동의 기반** — 개인정보·마케팅 수신 동의 관리

## 실행

```bash
# API 서버 (포트는 워크플로가 주입)
pnpm --filter @workspace/api-server run dev

# 프런트엔드
pnpm --filter @workspace/customer-crm run dev

# 전체 타입체크
pnpm run typecheck

# DB 스키마 반영 (개발 전용)
pnpm --filter @workspace/db run push

# OpenAPI 코드젠 (훅 + Zod 스키마 재생성)
pnpm --filter @workspace/api-spec run codegen
```

API 서버는 최초 기동 시 데이터가 없으면 두 회사 각각의 데모 데이터(샘플상사 A: 고객 64명/상담 160건, 샘플상사 B: 고객 45명/상담 111건, 회사별 태그·업로드 로그·중복 의심 데이터 포함)를 자동으로 시드합니다. 설정 화면의 데이터 초기화는 로그인한 회사의 데이터만 초기화합니다.

## 스택

- pnpm 워크스페이스(모노레포), Node.js 24, TypeScript 5.9
- 프런트엔드: React + Vite, wouter, TanStack Query, Recharts, papaparse, shadcn/ui
- 백엔드: Express 5, 서명된 쿠키 세션(`cookie-parser`)
- DB: PostgreSQL + Drizzle ORM (스펙의 SQLite 대체)
- 검증: Zod (`zod/v4`), `drizzle-zod`
- API 계약: OpenAPI → Orval 코드젠(React Query 훅 + Zod 스키마)

## 구조

- `lib/api-spec/openapi.yaml` — API 계약(진실의 원천)
- `lib/db/src/schema/*` — Drizzle 스키마(organizations, users, customers, consultations, tags, customer_tags, upload_logs, duplicate_logs, settings — 회사 데이터 테이블은 모두 `organization_id` 보유)
- `artifacts/api-server/src/routes/*` — API 라우트
- `artifacts/api-server/src/lib/crm/*` — 도메인 로직(등급, 중복탐지, 시드, 집계 등)
- `artifacts/customer-crm/src/pages/*` — 한국어 UI 페이지

## 로그인

- 샘플상사 A: 아이디 `demo-a` / 비밀번호 `demo-a-1234`
- 샘플상사 B: 아이디 `demo-b` / 비밀번호 `demo-b-1234`
