import { Router, type IRouter } from "express";
import { LoginBody } from "@workspace/api-zod";
import { ADMIN_USER, SESSION_COOKIE, requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.post("/auth/login", (req, res) => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "잘못된 요청입니다." });
    return;
  }
  const { username, password } = parsed.data;
  if (username === ADMIN_USER.username && password === ADMIN_USER.password) {
    res.cookie(SESSION_COOKIE, ADMIN_USER.username, {
      signed: true,
      httpOnly: true,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24 * 7,
    });
    res.json({
      username: ADMIN_USER.username,
      name: ADMIN_USER.name,
      role: ADMIN_USER.role,
    });
    return;
  }
  res.status(401).json({ error: "아이디 또는 비밀번호가 올바르지 않습니다." });
});

router.post("/auth/logout", (_req, res) => {
  res.clearCookie(SESSION_COOKIE);
  res.json({ ok: true });
});

router.get("/auth/me", requireAuth, (_req, res) => {
  res.json({
    username: ADMIN_USER.username,
    name: ADMIN_USER.name,
    role: ADMIN_USER.role,
  });
});

export default router;
