import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * 비밀번호 해시 유틸 (scrypt).
 * 데모용 로컬 인증을 위한 최소 구현입니다.
 * 실제 운영 시에는 검증된 인증 시스템 사용을 권장합니다.
 */

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = scryptSync(password, salt, 64);
  const keyBuffer = Buffer.from(key, "hex");
  if (keyBuffer.length !== derived.length) return false;
  return timingSafeEqual(keyBuffer, derived);
}
