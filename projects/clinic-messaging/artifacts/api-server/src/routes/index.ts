import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import dashboardRouter from "./dashboard";
import patientsRouter from "./patients";
import appointmentsRouter from "./appointments";
import templatesRouter from "./templates";
import contentsRouter from "./contents";
import logsRouter from "./logs";
import schedulerRouter from "./scheduler";
import settingsRouter from "./settings";
import mobileRouter from "./mobile";

const router: IRouter = Router();

// 공개(비인증) 라우터를 먼저 등록한다.
// 보호 라우터는 router.use(requireAuth) 가 통과하는 모든 요청에 적용되므로,
// 공개 라우터(헬스체크/로그인/환자 모바일)는 반드시 그 앞에 위치해야 한다.
router.use(healthRouter);
router.use(authRouter);
router.use(mobileRouter);

// 인증이 필요한 관리자 라우터
router.use(dashboardRouter);
router.use(patientsRouter);
router.use(appointmentsRouter);
router.use(templatesRouter);
router.use(contentsRouter);
router.use(logsRouter);
router.use(schedulerRouter);
router.use(settingsRouter);

export default router;
