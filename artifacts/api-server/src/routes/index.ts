import { Router, type IRouter } from "express";
import healthRouter from "./health";
import profilesRouter from "./profiles.js";
import sleepLogsRouter from "./sleepLogs.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/profiles", profilesRouter);
router.use("/sleep-logs", sleepLogsRouter);

export default router;
