import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { LoginBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/auth/login", async (req, res) => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "아이디와 비밀번호를 입력해 주세요." });
  }
  const { username, password } = parsed.data;
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, username));

  if (!user || user.password !== password) {
    return res
      .status(401)
      .json({ error: "아이디 또는 비밀번호가 올바르지 않습니다." });
  }

  return res.json({
    id: user.id,
    username: user.username,
    role: user.role,
    token: Buffer.from(`${user.id}:${user.username}:${Date.now()}`).toString(
      "base64",
    ),
  });
});

export default router;
