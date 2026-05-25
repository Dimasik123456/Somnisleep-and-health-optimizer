import { Router, type IRouter } from "express";
import { eq, or, and, ilike, ne } from "drizzle-orm";
import { db, profilesTable, friendsTable } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth.js";

const router: IRouter = Router();

// ── Helpers ─────────────────────────────────────────────────────────────────

/** Fetch 7-day avg sleep stats for a list of user IDs */
async function fetchSleepStats(userIds: string[]): Promise<
  Record<string, { avg_hours: number; avg_quality: number; log_count: number }>
> {
  if (!userIds.length) return {};
  const rows = await db.$client.query<{
    user_id: string;
    avg_hours: string;
    avg_quality: string;
    log_count: string;
  }>(
    `SELECT
       user_id,
       COALESCE(AVG(sleep_hours::numeric), 0)::text AS avg_hours,
       COALESCE(AVG(quality::numeric), 0)::text AS avg_quality,
       COUNT(*)::text AS log_count
     FROM sleep_logs
     WHERE user_id = ANY($1)
       AND date >= CURRENT_DATE - INTERVAL '7 days'
     GROUP BY user_id`,
    [userIds]
  );
  const out: Record<string, { avg_hours: number; avg_quality: number; log_count: number }> = {};
  for (const r of rows.rows) {
    out[r.user_id] = {
      avg_hours: parseFloat(r.avg_hours),
      avg_quality: parseFloat(r.avg_quality),
      log_count: parseInt(r.log_count),
    };
  }
  return out;
}

// ── Search ───────────────────────────────────────────────────────────────────

// GET /api/friends/search?q=<username>
router.get("/search", requireAuth, async (req, res) => {
  const userId = (req as AuthRequest).userId;
  const q = String(req.query.q ?? "").trim();
  if (q.length < 2) {
    res.json([]);
    return;
  }
  try {
    // Search profiles excluding self
    const profiles = await db
      .select({
        id: profilesTable.id,
        username: profilesTable.username,
        level: profilesTable.level,
        xp: profilesTable.xp,
      })
      .from(profilesTable)
      .where(and(ne(profilesTable.id, userId), ilike(profilesTable.username, `%${q}%`)))
      .limit(10);

    // Get existing relationship statuses for results
    const ids = profiles.map((p) => p.id);
    if (!ids.length) { res.json([]); return; }

    const existing = await db
      .select()
      .from(friendsTable)
      .where(
        or(
          and(eq(friendsTable.requester_id, userId)),
          and(eq(friendsTable.addressee_id, userId))
        )
      );

    const relationMap: Record<string, "pending_sent" | "pending_received" | "accepted"> = {};
    for (const f of existing) {
      const otherId = f.requester_id === userId ? f.addressee_id : f.requester_id;
      if (!ids.includes(otherId)) continue;
      if (f.status === "accepted") relationMap[otherId] = "accepted";
      else if (f.status === "pending") {
        relationMap[otherId] = f.requester_id === userId ? "pending_sent" : "pending_received";
      }
    }

    res.json(profiles.map((p) => ({ ...p, relation: relationMap[p.id] ?? null })));
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

// ── Friend requests ───────────────────────────────────────────────────────────

// GET /api/friends/requests  — incoming pending requests
router.get("/requests", requireAuth, async (req, res) => {
  const userId = (req as AuthRequest).userId;
  try {
    const rows = await db.$client.query<{
      id: string;
      requester_id: string;
      username: string | null;
      level: number;
      created_at: string;
    }>(
      `SELECT f.id, f.requester_id, p.username, p.level, f.created_at
       FROM friends f
       JOIN profiles p ON p.id = f.requester_id
       WHERE f.addressee_id = $1 AND f.status = 'pending'
       ORDER BY f.created_at DESC`,
      [userId]
    );
    res.json(rows.rows);
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

// POST /api/friends/request  — send a friend request  { username }
router.post("/request", requireAuth, async (req, res) => {
  const userId = (req as AuthRequest).userId;
  const { username } = req.body as { username?: string };
  if (!username?.trim()) {
    res.status(400).json({ error: "username is required" });
    return;
  }
  try {
    // Find target profile
    const targets = await db
      .select({ id: profilesTable.id, username: profilesTable.username })
      .from(profilesTable)
      .where(and(ilike(profilesTable.username, username.trim()), ne(profilesTable.id, userId)))
      .limit(1);

    if (!targets.length) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    const target = targets[0];

    // Check existing relationship
    const exists = await db
      .select()
      .from(friendsTable)
      .where(
        or(
          and(eq(friendsTable.requester_id, userId), eq(friendsTable.addressee_id, target.id)),
          and(eq(friendsTable.requester_id, target.id), eq(friendsTable.addressee_id, userId))
        )
      )
      .limit(1);

    if (exists.length) {
      res.status(409).json({ error: "Friend request already exists" });
      return;
    }

    const rows = await db
      .insert(friendsTable)
      .values({ requester_id: userId, addressee_id: target.id, status: "pending" })
      .returning();

    res.status(201).json(rows[0]);
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

// PUT /api/friends/:id/accept
router.put("/:id/accept", requireAuth, async (req, res) => {
  const userId = (req as AuthRequest).userId;
  const { id } = req.params;
  try {
    const result = await db.$client.query<{ id: string }>(
      `UPDATE friends SET status = 'accepted'
       WHERE id = $1::uuid AND addressee_id = $2 AND status = 'pending'
       RETURNING id`,
      [id, userId]
    );
    if (!result.rowCount) {
      res.status(404).json({ error: "Request not found or not addressee" });
      return;
    }
    res.json({ ok: true, id: result.rows[0].id });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

// DELETE /api/friends/:id  — decline or unfriend
router.delete("/:id", requireAuth, async (req, res) => {
  const userId = (req as AuthRequest).userId;
  const { id } = req.params;
  try {
    const result = await db.$client.query(
      `DELETE FROM friends
       WHERE id = $1::uuid AND (requester_id = $2 OR addressee_id = $2)`,
      [id, userId]
    );
    if (!result.rowCount) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json({ ok: true });
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

// ── Friends list + leaderboard ───────────────────────────────────────────────

// GET /api/friends  — accepted friends with 7-day sleep stats
router.get("/", requireAuth, async (req, res) => {
  const userId = (req as AuthRequest).userId;
  try {
    // Find all accepted friendships
    const friendships = await db
      .select()
      .from(friendsTable)
      .where(
        and(
          or(eq(friendsTable.requester_id, userId), eq(friendsTable.addressee_id, userId)),
          eq(friendsTable.status, "accepted")
        )
      );

    const friendIds = friendships.map((f) =>
      f.requester_id === userId ? f.addressee_id : f.requester_id
    );

    if (!friendIds.length) { res.json([]); return; }

    // Use raw SQL for IN clause
    const profileRows = await db.$client.query<{
      id: string;
      username: string | null;
      level: number;
      xp: number;
      current_theme: string;
    }>(
      `SELECT id, username, level, xp, current_theme FROM profiles WHERE id = ANY($1)`,
      [friendIds]
    );

    const stats = await fetchSleepStats(friendIds);

    const result = profileRows.rows.map((p) => {
      const f = friendships.find(
        (fr) => fr.requester_id === p.id || fr.addressee_id === p.id
      );
      return {
        friendship_id: f?.id,
        id: p.id,
        username: p.username,
        level: p.level,
        xp: p.xp,
        current_theme: p.current_theme,
        ...(stats[p.id] ?? { avg_hours: 0, avg_quality: 0, log_count: 0 }),
      };
    });

    res.json(result);
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

export default router;
