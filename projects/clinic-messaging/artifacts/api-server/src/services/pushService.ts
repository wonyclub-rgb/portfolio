/**
 * 푸시알림 발송 서비스 (Mock)
 *
 * 현재는 실제 푸시(FCM/APNs/웹푸시) 연동 없이 Mock 으로 동작합니다.
 * 추후 실제 연동 시 sendPush 내부를 교체하세요.
 *
 * 실제 연동 시 고려사항 (추후 구현):
 *   - 디바이스 토큰 수집/저장 (환자 앱 설치 시)
 *   - FCM 서버 키 또는 웹푸시 VAPID 키 관리(환경변수)
 *   - 설정의 push_enabled 값에 따라 발송 여부 결정
 */

import type { SendResult } from "./kakaoService";

export interface PushSendParams {
  to: string; // 디바이스 토큰 또는 환자 식별자
  content: string;
  enabled?: boolean;
}

export async function sendPush(params: PushSendParams): Promise<SendResult> {
  // TODO: 실제 푸시 API 연동으로 교체
  if (params.enabled === false) {
    return { success: false, error: "푸시알림이 비활성화되어 있습니다." };
  }
  return {
    success: true,
    providerMessageId: `mock-push-${Date.now()}`,
  };
}
