import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable, organizationsTable } from "@workspace/db";
import { LoginBody, LoginResponse, GetCurrentUserResponse } from "@workspace/api-zod";
import { setSession, clearSession, getSessionUserId } from "../lib/auth";
import { verifyPassword } from "../lib/crm/password";

const router: IRouter = Router();

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { username, password } = parsed.data;
  const [row] = await db
    .select({ user: usersTable, organization: organizationsTable })
    .from(usersTable)
    .innerJoin(
      organizationsTable,
      eq(usersTable.organizationId, organizationsTable.id),
    )
    .where(eq(usersTable.username, username));

  if (!row || !verifyPassword(password, row.user.password)) {
    res.status(401).json({ error: "아이디 또는 비밀번호가 올바르지 않습니다." });
    return;
  }

  setSession(res, row.user.id);
  res.json(
    LoginResponse.parse({
      id: row.user.id,
      username: row.user.username,
      role: row.user.role,
      organizationId: row.organization.id,
      organizationName: row.organization.name,
    }),
  );
});

router.post("/auth/logout", async (_req, res): Promise<void> => {
  clearSession(res);
  res.json({ success: true });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const userId = getSessionUserId(req);
  if (userId == null) {
    res.status(401).json({ error: "인증이 필요합니다." });
    return;
  }
  const [row] = await db
    .select({ user: usersTable, organization: organizationsTable })
    .from(usersTable)
    .innerJoin(
      organizationsTable,
      eq(usersTable.organizationId, organizationsTable.id),
    )
    .where(eq(usersTable.id, userId));
  if (!row) {
    res.status(401).json({ error: "인증이 필요합니다." });
    return;
  }
  res.json(
    GetCurrentUserResponse.parse({
      id: row.user.id,
      username: row.user.username,
      role: row.user.role,
      organizationId: row.organization.id,
      organizationName: row.organization.name,
    }),
  );
});

export default router;
