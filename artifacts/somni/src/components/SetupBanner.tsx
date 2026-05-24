import { useState } from 'react';
import { Database, Copy, CheckCheck, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';

const SQL = `-- Run this in: Supabase → SQL Editor → New query

CREATE TABLE IF NOT EXISTS public.profiles (
  id           UUID    PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username     TEXT,
  xp           INTEGER NOT NULL DEFAULT 0,
  level        INTEGER NOT NULL DEFAULT 1,
  moon_coins   INTEGER NOT NULL DEFAULT 0,
  current_theme TEXT   NOT NULL DEFAULT 'Midnight',
  accessories  TEXT[]  NOT NULL DEFAULT '{}',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.sleep_logs (
  id              UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID    NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date            DATE    NOT NULL,
  sleep_hours     NUMERIC NOT NULL DEFAULT 7,
  bedtime         TEXT,
  wakeups         INTEGER NOT NULL DEFAULT 0,
  quality         INTEGER NOT NULL DEFAULT 5,
  mood            TEXT,
  stress          INTEGER NOT NULL DEFAULT 3,
  water_ml        INTEGER NOT NULL DEFAULT 0,
  coffees         INTEGER NOT NULL DEFAULT 0,
  screen_time_min INTEGER NOT NULL DEFAULT 0,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sleep_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "p_sel" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "p_ins" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "p_upd" ON public.profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "l_sel" ON public.sleep_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "l_ins" ON public.sleep_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "l_upd" ON public.sleep_logs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "l_del" ON public.sleep_logs FOR DELETE USING (auth.uid() = user_id);`;

export function SetupBanner() {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(SQL);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="mx-3 mt-3 rounded-2xl border border-amber-400/30 bg-amber-400/8 backdrop-blur-md overflow-hidden">
      {/* Header row */}
      <div className="flex items-center gap-2.5 px-4 py-3">
        <Database className="w-4 h-4 text-amber-400 shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-amber-300 leading-tight">Database setup required</p>
          <p className="text-[10px] text-amber-400/60 leading-tight mt-0.5">Create tables in Supabase SQL Editor to unlock all features</p>
        </div>
        <button
          onClick={() => setExpanded(v => !v)}
          className="text-amber-400/70 hover:text-amber-300 transition-colors p-1"
        >
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {/* Expandable SQL block */}
      {expanded && (
        <div className="border-t border-amber-400/20 px-3 pb-3">
          <pre className="mt-3 text-[9px] text-amber-200/70 bg-black/30 rounded-xl p-3 overflow-x-auto whitespace-pre font-mono leading-relaxed max-h-40 overflow-y-auto">
            {SQL}
          </pre>
          <div className="flex gap-2 mt-2.5">
            <button
              onClick={handleCopy}
              className="flex-1 flex items-center justify-center gap-1.5 bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 text-xs font-medium rounded-xl py-2 transition-all active:scale-95"
            >
              {copied
                ? <><CheckCheck className="w-3.5 h-3.5" /> Copied!</>
                : <><Copy className="w-3.5 h-3.5" /> Copy SQL</>}
            </button>
            <a
              href="https://supabase.com/dashboard"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 text-xs font-medium rounded-xl py-2 transition-all active:scale-95"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Supabase
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
