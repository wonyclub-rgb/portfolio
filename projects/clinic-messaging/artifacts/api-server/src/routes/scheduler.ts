import { Router, type IRouter } from "express";
import { requireAuth } from "../lib/auth";
import {
  generateDayBeforeReminders,
  generateDayOfReminders,
  retryFailedMessages,
} from "../services/schedulerService";

const router: IRouter = Router();
router.use(requireAuth);

router.post("/scheduler/day-before-reminders", async (_req, res) => {
  const created = await generateDayBeforeReminders();
  res.json({
    created,
    message: `내일 예약 ${created}건에 대한 리마인드를 발송했습니다.`,
  });
});

router.post("/scheduler/day-of-reminders", async (_req, res) => {
  const created = await generateDayOfReminders();
  res.json({
    created,
    message: `오늘 예약 ${created}건에 대한 리마인드를 발송했습니다.`,
  });
});

router.post("/scheduler/retry-failed", async (_req, res) => {
  const created = await retryFailedMessages();
  res.json({
    created,
    message: `미발송/실패 알림 ${created}건을 재발송했습니다.`,
  });
});

export default router;
