import { pgTable, text, integer, numeric, timestamp, uuid, date, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

// ── Profiles ────────────────────────────────────────────────────────────────

export const profilesTable = pgTable("profiles", {
  id:             text("id").primaryKey(),
  username:       text("username"),
  xp:             integer("xp").notNull().default(0),
  level:          integer("level").notNull().default(1),
  moon_coins:     integer("moon_coins").notNull().default(0),
  current_theme:  text("current_theme").notNull().default("Midnight"),
  accessories:    text("accessories").array().notNull().default([]),
  owned_accessories: text("owned_accessories").array().notNull().default([]),
  date_of_birth:  text("date_of_birth"),
  gender:         text("gender"),
  current_skin:   text("current_skin").notNull().default("default"),
  owned_skins:    text("owned_skins").array().notNull().default(["default"]),
  current_face:   text("current_face").notNull().default("default"),
  owned_faces:    text("owned_faces").array().notNull().default(["default"]),
  owned_themes:   text("owned_themes").array().notNull().default(["midnight"]),
  created_at:     timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertProfileSchema = createInsertSchema(profilesTable);
export const selectProfileSchema = createSelectSchema(profilesTable);
export type InsertProfile = z.infer<typeof insertProfileSchema>;
export type Profile = typeof profilesTable.$inferSelect;

// ── Sleep Logs ───────────────────────────────────────────────────────────────

export const sleepLogsTable = pgTable("sleep_logs", {
  id:              uuid("id").primaryKey().defaultRandom(),
  user_id:         text("user_id").notNull().references(() => profilesTable.id, { onDelete: "cascade" }),
  date:            date("date").notNull(),
  sleep_hours:     numeric("sleep_hours").notNull().default("7"),
  bedtime:         text("bedtime"),
  wakeups:         integer("wakeups").notNull().default(0),
  quality:         integer("quality").notNull().default(5),
  mood:            text("mood"),
  stress:          integer("stress").notNull().default(3),
  water_ml:        integer("water_ml").notNull().default(0),
  coffees:         integer("coffees").notNull().default(0),
  screen_time_min: integer("screen_time_min").notNull().default(0),
  notes:           text("notes"),
  created_at:      timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSleepLogSchema = createInsertSchema(sleepLogsTable).omit({ id: true, created_at: true });
export const selectSleepLogSchema = createSelectSchema(sleepLogsTable);
export type InsertSleepLog = z.infer<typeof insertSleepLogSchema>;
export type SleepLog = typeof sleepLogsTable.$inferSelect;

// ── Nutrition Logs ────────────────────────────────────────────────────────────

export const nutritionLogsTable = pgTable("nutrition_logs", {
  id:                uuid("id").primaryKey().defaultRandom(),
  user_id:           text("user_id").notNull().references(() => profilesTable.id, { onDelete: "cascade" }),
  date:              date("date").notNull(),
  water_ml:          integer("water_ml").notNull().default(0),
  coffees:           integer("coffees").notNull().default(0),
  sweets_before_bed: boolean("sweets_before_bed").notNull().default(false),
  alcohol_before_bed:boolean("alcohol_before_bed").notNull().default(false),
  notes:             text("notes"),
  created_at:        timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertNutritionLogSchema = createInsertSchema(nutritionLogsTable).omit({ id: true, created_at: true });
export const selectNutritionLogSchema = createSelectSchema(nutritionLogsTable);
export type InsertNutritionLog = z.infer<typeof insertNutritionLogSchema>;
export type NutritionLog = typeof nutritionLogsTable.$inferSelect;

// ── Friends ──────────────────────────────────────────────────────────────────

export const friendsTable = pgTable("friends", {
  id:           uuid("id").primaryKey().defaultRandom(),
  requester_id: text("requester_id").notNull().references(() => profilesTable.id, { onDelete: "cascade" }),
  addressee_id: text("addressee_id").notNull().references(() => profilesTable.id, { onDelete: "cascade" }),
  status:       text("status").notNull().default("pending"),
  created_at:   timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertFriendSchema = createInsertSchema(friendsTable).omit({ id: true, created_at: true });
export const selectFriendSchema = createSelectSchema(friendsTable);
export type InsertFriend = z.infer<typeof insertFriendSchema>;
export type Friend = typeof friendsTable.$inferSelect;
