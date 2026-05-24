-- ============================================================
-- Somni: Sleep & Health — Supabase Database Schema
-- Run this in Supabase → SQL Editor → New query
-- ============================================================

-- Profiles table (one row per user)
CREATE TABLE IF NOT EXISTS public.profiles (
  id           UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username     TEXT,
  xp           INTEGER     NOT NULL DEFAULT 0,
  level        INTEGER     NOT NULL DEFAULT 1,
  moon_coins   INTEGER     NOT NULL DEFAULT 0,
  current_theme TEXT       NOT NULL DEFAULT 'Midnight',
  accessories  TEXT[]      NOT NULL DEFAULT '{}',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Sleep logs table
CREATE TABLE IF NOT EXISTS public.sleep_logs (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date            DATE        NOT NULL,
  sleep_hours     NUMERIC     NOT NULL DEFAULT 7,
  bedtime         TEXT,
  wakeups         INTEGER     NOT NULL DEFAULT 0,
  quality         INTEGER     NOT NULL DEFAULT 5,
  mood            TEXT,
  stress          INTEGER     NOT NULL DEFAULT 3,
  water_ml        INTEGER     NOT NULL DEFAULT 0,
  coffees         INTEGER     NOT NULL DEFAULT 0,
  screen_time_min INTEGER     NOT NULL DEFAULT 0,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Row Level Security (each user can only see/edit their own data)
ALTER TABLE public.profiles    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sleep_logs  ENABLE ROW LEVEL SECURITY;

-- Profiles policies
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update" ON public.profiles;

CREATE POLICY "profiles_select" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_insert" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Sleep logs policies
DROP POLICY IF EXISTS "logs_select" ON public.sleep_logs;
DROP POLICY IF EXISTS "logs_insert" ON public.sleep_logs;
DROP POLICY IF EXISTS "logs_update" ON public.sleep_logs;
DROP POLICY IF EXISTS "logs_delete" ON public.sleep_logs;

CREATE POLICY "logs_select" ON public.sleep_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "logs_insert" ON public.sleep_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "logs_update" ON public.sleep_logs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "logs_delete" ON public.sleep_logs FOR DELETE USING (auth.uid() = user_id);
