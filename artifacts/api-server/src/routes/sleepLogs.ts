import { Router, type IRouter } from "express";
import { eq, gte, desc, and } from "drizzle-orm";
import { db, sleepLogsTable, insertSleepLogSchema } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth.js";

const router: IRouter = Router();

// GET /api/sleep-logs?from=YYYY-MM-DD
router.get("/", requireAuth, async (req, res) => {
  const userId = (req as AuthRequest).userId;
  const fromDate = req.query.from as string | undefined;

  try {
    let query = db
      .select()
      .from(sleepLogsTable)
      .where(eq(sleepLogsTable.user_id, userId))
      .$dynamic();

    if (fromDate) {
      query = query.where(gte(sleepLogsTable.date, fromDate));
    }

    const rows = await query.orderBy(sleepLogsTable.date);
    res.json(rows);
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

// POST /api/sleep-logs
router.post("/", requireAuth, async (req, res) => {
  const userId = (req as AuthRequest).userId;
  try {
    const body = { ...req.body, user_id: userId };
    if (typeof body.sleep_hours === "number") body.sleep_hours = String(body.sleep_hours);

    // ── Block future dates ──────────────────────────────────────
    const today = new Date().toISOString().split("T")[0];
    if (body.date && body.date > today) {
      res.status(400).json({ error: "Cannot log sleep for future dates." });
      return;
    }

    // ── Block duplicate entries for same day ────────────────────
    const existing = await db
      .select({ id: sleepLogsTable.id })
      .from(sleepLogsTable)
      .where(
        and(
          eq(sleepLogsTable.user_id, userId),
          eq(sleepLogsTable.date, body.date)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      res.status(409).json({ error: "You already have a sleep log for this date." });
      return;
    }

    const parsed = insertSleepLogSchema.safeParse(body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const rows = await db
      .insert(sleepLogsTable)
      .values(parsed.data)
      .returning();

    res.status(201).json(rows[0]);
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

export default router;