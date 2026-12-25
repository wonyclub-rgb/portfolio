/**
 * 카카오 알림톡 발송 서비스 (Mock)
 *
 * 현재는 실제 카카오 비즈메시지 / 알림톡 API 연동 없이 Mock 으로 동작합니다.
 * 추후 실제 연동 시 아래 sendKakao 함수 내부를 실제 API 호출로 교체하세요.
 *
 * 실제 연동 예시 (추후 구현):
 *   - 카카오 알림톡 발신 프로필(sender key) 발급
 *   - 사전 승인된 템플릿 코드 사용
 *   - API 키는 환경변수(KAKAO_API_KEY)로 관리
 *   - 발송 결과(성공/실패/대체발송)를 message_logs 에 반영
 */

export interface SendResult {
  success: boolean;
  providerMessageId?: string;
  error?: string;
}

export interface KakaoSendParams {
  to: string; // 수신자 연락처
  content: string; // 메시지 본문
  apiKey?: string; // 카카오 알림톡 API 키 (추후 사용)
}

export async function sendKakao(params: KakaoSendParams): Promise<SendResult> {
  // TODO: 실제 카카오 알림톡 API 연동으로 교체
  // const res = await fetch("https://kakaoapi.example/v2/sender/send", { ... });
  void params;
  return {
    success: true,
    providerMessageId: `mock-kakao-${Date.now()}`,
  };
}
