import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import customersRouter from "./customers";
import transactionsRouter from "./transactions";
import journalRouter from "./journal";
import dashboardRouter from "./dashboard";
import reportsRouter from "./reports";
import historyRouter from "./history";
import settingsRouter from "./settings";
import nrankKeywordsRouter from "./nrankKeywords";
import nrankProductsRouter from "./nrankProducts";
import nrankTrackingRouter from "./nrankTracking";
import nrankDashboardRouter from "./nrankDashboard";
import nrankReportRouter from "./nrankReport";
import nrankAdminRouter from "./nrankAdmin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(customersRouter);
router.use(transactionsRouter);
router.use(journalRouter);
router.use(dashboardRouter);
router.use(reportsRouter);
router.use(historyRouter);
router.use(settingsRouter);
router.use(nrankKeywordsRouter);
router.use(nrankProductsRouter);
router.use(nrankTrackingRouter);
router.use(nrankDashboardRouter);
router.use(nrankReportRouter);
router.use(nrankAdminRouter);

export default router;
