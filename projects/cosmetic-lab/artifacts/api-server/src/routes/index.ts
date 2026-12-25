import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import dashboardRouter from "./dashboard";
import customersRouter from "./customers";
import analysisRouter from "./analysis";
import ingredientsRouter from "./ingredients";
import formulasRouter from "./formulas";
import productsRouter from "./products";
import manufacturingRouter from "./manufacturing";
import qualityRouter from "./quality";
import reportsRouter from "./reports";
import b2bRouter from "./b2b";
import adsRouter from "./ads";
import settingsRouter from "./settings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(dashboardRouter);
router.use(customersRouter);
router.use(analysisRouter);
router.use(ingredientsRouter);
router.use(formulasRouter);
router.use(productsRouter);
router.use(manufacturingRouter);
router.use(qualityRouter);
router.use(reportsRouter);
router.use(b2bRouter);
router.use(adsRouter);
router.use(settingsRouter);

export default router;
