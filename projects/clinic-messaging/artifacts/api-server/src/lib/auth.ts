import type { Request, Response, NextFunction } from "express";

export const COOKIE_NAME = "bas_session";

export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error(
      "SESSION_SECRET 환경변수가 설정되지 않았습니다. 쿠키 서명을 위해 반드시 필요합니다.",
    );
  }
  return secret;
}

export interface SessionUser {
  id: number;
  username: string;
  role: string;
}

/**
 * 서명된 쿠키에서 로그인 사용자 정보를 읽는다.
 */
export function getSessionUser(req: Request): SessionUser | null {
  const raw = req.signedCookies?.[COOKIE_NAME];
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (
      typeof parsed?.id === "number" &&
      typeof parsed?.username === "string"
    ) {
      return { id: parsed.id, username: parsed.username, role: parsed.role };
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * 관리자 인증 미들웨어. 비로그인 시 401 반환.
 */
export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const user = getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "인증이 필요합니다." });
    return;
  }
  (req as Request & { user?: SessionUser }).user = user;
  next();
}
