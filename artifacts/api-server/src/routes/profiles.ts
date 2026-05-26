import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, profilesTable, insertProfileSchema } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth.js";

const router: IRouter = Router();

// GET /api/profiles/me
router.get("/me", requireAuth, async (req, res) => {
  const userId = (req as AuthRequest).userId;
  try {
    const rows = await db
      .select()
      .from(profilesTable)
      .where(eq(profilesTable.id, userId));

    if (!rows.length) {
      res.status(404).json({ error: "Profile not found" });
      return;
    }
    res.json(rows[0]);
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

// POST /api/profiles  — create profile on first sign-up
router.post("/", requireAuth, async (req, res) => {
  const userId = (req as AuthRequest).userId;
  try {
    const parsed = insertProfileSchema.safeParse({ ...req.body, id: userId });
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const rows = await db
      .insert(profilesTable)
      .values(parsed.data)
      .onConflictDoNothing()
      .returning();

    if (!rows.length) {
      const existing = await db
        .select()
        .from(profilesTable)
        .where(eq(profilesTable.id, userId));
      res.json(existing[0]);
      return;
    }
    res.status(201).json(rows[0]);
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

// PUT /api/profiles/me  — update profile fields
router.put("/me", requireAuth, async (req, res) => {
  const userId = (req as AuthRequest).userId;
  const allowed = [
    "username",
    "xp",
    "level",
    "moon_coins",
    "current_theme",
    "accessories",
    "date_of_birth",
    "gender",
    "current_skin",
    "owned_skins",
    "current_face",
    "owned_faces",
    "owned_accessories",
    "owned_themes",
  ] as const;

  const updates: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in req.body) updates[key] = req.body[key];
  }

  if (!Object.keys(updates).length) {
    res.status(400).json({ error: "No valid fields to update" });
    return;
  }

  try {
    const rows = await db
      .update(profilesTable)
      .set(updates)
      .where(eq(profilesTable.id, userId))
      .returning();

    if (!rows.length) {
      res.status(404).json({ error: "Profile not found" });
      return;
    }
    res.json(rows[0]);
  } catch (e: any) {
    req.log.error(e);
    res.status(500).json({ error: e.message });
  }
});

export default router;
