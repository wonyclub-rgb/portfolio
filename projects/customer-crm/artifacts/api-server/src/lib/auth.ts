import type { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";

const COOKIE_NAME = "gsid";

const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: "lax" as const,
  signed: true,
  secure: process.env["NODE_ENV"] === "production",
  path: "/",
  maxAge: 1000 * 60 * 60 * 24 * 7,
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: number;
      username?: string;
      organizationId?: number;
    }
  }
}

export function setSession(res: Response, userId: number): void {
  res.cookie(COOKIE_NAME, String(userId), COOKIE_OPTS);
}

export function clearSession(res: Response): void {
  res.clearCookie(COOKIE_NAME, { path: "/" });
}

export function getSessionUserId(req: Request): number | null {
  const raw = req.signedCookies?.[COOKIE_NAME];
  if (!raw) return null;
  const id = parseInt(String(raw), 10);
  return Number.isNaN(id) ? null : id;
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const userId = getSessionUserId(req);
  if (userId == null) {
    res.status(401).json({ error: "인증이 필요합니다." });
    return;
  }
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId));
  if (!user) {
    res.status(401).json({ error: "인증이 필요합니다." });
    return;
  }
  req.userId = user.id;
  req.username = user.username;
  req.organizationId = user.organizationId;
  next();
}

export function getOrgId(req: Request): number {
  if (req.organizationId == null) {
    throw new Error("organizationId is not set on request");
  }
  return req.organizationId;
}
