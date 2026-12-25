import type { Request, Response, NextFunction } from "express";

export const ADMIN_USER = {
  username: "admin",
  password: "demo1234",
  name: "관리자",
  role: "admin",
};

export const SESSION_COOKIE = "taxauto_session";

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const session = req.signedCookies?.[SESSION_COOKIE];
  if (session === ADMIN_USER.username) {
    next();
    return;
  }
  res.status(401).json({ error: "인증이 필요합니다." });
}
