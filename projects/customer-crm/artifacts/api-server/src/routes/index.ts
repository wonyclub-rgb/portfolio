import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import customersRouter from "./customers";
import consultationsRouter from "./consultations";
import pipelineRouter from "./pipeline";
import tagsRouter from "./tags";
import duplicatesRouter from "./duplicates";
import uploadsRouter from "./uploads";
import dashboardRouter from "./dashboard";
import reportsRouter from "./reports";
import settingsRouter from "./settings";
import publicRouter from "./public";

const router: IRouter = Router();

router.use(healthRouter);
router.use(publicRouter);
router.use(authRouter);
router.use(customersRouter);
router.use(consultationsRouter);
router.use(pipelineRouter);
router.use(tagsRouter);
router.use(duplicatesRouter);
router.use(uploadsRouter);
router.use(dashboardRouter);
router.use(reportsRouter);
router.use(settingsRouter);

export default router;
