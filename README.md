# 이승원 | 업무 자동화 포트폴리오

현장 업무를 분석해 웹 프로그램으로 만든 작업 모음입니다. 기획, 화면 설계, 기능 정의, 검수를 맡았고, 개발에는 AI 코딩 도구(Replit, Claude Code)를 활용했습니다.

> 이 저장소의 회사명, 고객, 환자, 거래내역은 모두 **가상 데이터**입니다. 고객사 정보와 운영 계정은 포함하지 않습니다.

## 프로젝트

| 프로젝트 | 해결한 문제 | 핵심 기능 |
|---|---|---|
| [세무 자동분개](projects/tax-automation) | 카드 내역을 사람이 하나씩 계정과목으로 나누는 일 | CSV 업로드, 규칙 기반 자동분개, 검토·확정, 월별 리포트 |
| [상품 순위 추적](projects/tax-automation/artifacts/nrank) | 쇼핑 노출 순위를 매일 손으로 확인하는 일 | 키워드·상품 관리, 순위 추이, 기간별 보고서 |
| [고객 CRM](projects/customer-crm) | 흩어진 상담 문의와 중복 고객 | 회사별 데이터 분리, 중복 정리, 등급, 영업 단계 관리 |
| [환자 커뮤니케이션](projects/clinic-messaging) | 예약 안내와 재연락에 드는 시간 | 예약 관리, 메시지 템플릿, 발송 이력, 환자용 모바일 화면 |
| [화장품 연구·제조 관리](projects/cosmetic-lab) | 분석, 처방, 제조, 품질 정보의 단절 | 규칙 기반 소재 추천, 제조 공정, 품질 검사, B2B 관리 |

## 화면

### 세무 자동분개
![자동분개](docs/tax-2.png)
![월별 리포트](docs/tax-3.png)

### 고객 CRM
![고객 관리](docs/crm-2.png)
![영업 파이프라인](docs/crm-3.png)

### 화장품 연구·제조 관리
![소재 추천](docs/cosmetic-2.png)
![제조 공정](docs/cosmetic-3.png)

### 환자 커뮤니케이션
![예약 캘린더](docs/clinic-3.png)

### 상품 순위 추적
![순위 보고서](docs/nrank-3.png)

## 기술

React, TypeScript, Vite, Express, PostgreSQL, Drizzle ORM, OpenAPI, Zod

## 현재 범위

- 자동분개와 소재 추천은 **규칙 기반**입니다. 생성형 AI를 호출하지 않습니다.
- 순위 추적의 순위, 리뷰, 구매 수는 **모의 수집** 값입니다. 네이버에서 실제로 수집하지 않습니다.
- 메시지 발송(카카오 알림톡, SMS, 푸시)은 **모의 발송**입니다.
- 화면의 자동화율, 절감 시간, 매출은 가상 데이터로 계산한 값입니다.

## 실행

Node.js, pnpm, PostgreSQL이 필요합니다. 프로젝트 폴더에서 실행합니다.

```bash
pnpm install
export DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/DB SESSION_SECRET=임의의_긴_값
pnpm --filter @workspace/db run push
PORT=8080 pnpm --filter @workspace/api-server run dev
# 다른 터미널
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/taxauto run dev
```

화면 이름: `taxauto`, `nrank`, `customer-crm`, `platform`, `cosmetic-lab`

샘플 데이터: 세무와 CRM은 첫 실행 때 자동 생성됩니다. 환자 커뮤니케이션은 `pnpm --filter @workspace/scripts run seed`, 화장품은 `pnpm --filter @workspace/api-server run seed`를 실행합니다.
