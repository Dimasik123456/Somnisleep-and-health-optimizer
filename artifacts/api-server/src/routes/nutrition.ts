import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, nutritionLogsTable, insertNutritionLogSchema, profilesTable } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth.js";

const router: IRouter = Router();

// GET /api/nutrition-logs
router.get("/", requireAuth, async (req, res) => {
  const userId = (req as AuthRequest).userId;
  try {
    const rows = await db
      .select()
      .from(nutritionLogsTable)
      .where(eq(nutritionLogsTable.user_id, userId))
      .orderBy(desc(nutritionLogsTable.date))
      .limit(30);
    res.json(rows);
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

// POST /api/nutrition-logs
router.post("/", requireAuth, async (req, res) => {
  const userId = (req as AuthRequest).userId;
  try {
    const parsed = insertNutritionLogSchema.safeParse({ ...req.body, user_id: userId });
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const rows = await db
      .insert(nutritionLogsTable)
      .values(parsed.data)
      .returning();
    res.status(201).json(rows[0]);
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

export default router;
