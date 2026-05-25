import { Router, type IRouter } from "express";
import healthRouter from "./health";
import profilesRouter from "./profiles.js";
import sleepLogsRouter from "./sleepLogs.js";
import friendsRouter from "./friends.js";
import nutritionRouter from "./nutrition.js";
import aiRouter from "./ai.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/profiles", profilesRouter);
router.use("/sleep-logs", sleepLogsRouter);
router.use("/friends", friendsRouter);
router.use("/nutrition-logs", nutritionRouter);
router.use("/ai", aiRouter);

export default router;
