/**
 * SMS 발송 서비스 (Mock)
 *
 * 현재는 실제 SMS 게이트웨이(예: NHN Cloud, 알리고, CoolSMS 등) 연동 없이
 * Mock 으로 동작합니다. 추후 실제 연동 시 sendSms 내부를 교체하세요.
 *
 * 실제 연동 시 고려사항 (추후 구현):
 *   - 발신번호 사전 등록(통신사 정책)
 *   - 단문(SMS)/장문(LMS) 분기 처리
 *   - API 키는 환경변수(SMS_API_KEY)로 관리
 *   - 발송 결과 코드 매핑 → message_logs.status 반영
 */

import type { SendResult } from "./kakaoService";

export interface SmsSendParams {
  to: string;
  content: string;
  apiKey?: string;
}

export async function sendSms(params: SmsSendParams): Promise<SendResult> {
  // TODO: 실제 SMS API 연동으로 교체
  void params;
  return {
    success: true,
    providerMessageId: `mock-sms-${Date.now()}`,
  };
}
