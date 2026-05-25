import { supabase } from '@/lib/supabase';

async function getAuthHeaders(): Promise<HeadersInit> {
  try {
    const result = await supabase.auth.getSession();
    const session = result?.data?.session ?? null;
    if (!session) throw new Error('Not authenticated');
    return {
      'Authorization': `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
    };
  } catch (e) {
    // Normalize Supabase internal errors (may not be Error instances) into proper Errors
    if (e instanceof Error) throw e;
    throw new Error(typeof e === 'string' ? e : 'Authentication failed');
  }
}

const API = '/api';

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { ...headers, ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const err = new Error(text || `API error ${res.status}`);
    (err as any).status = res.status;
    throw err;
  }
  // Await explicitly so JSON parse errors are caught inside apiFetch, not leaked as
  // unhandled rejections from the caller's perspective.
  return (await res.json()) as T;
}

// ── Profile ──────────────────────────────────────────────────────────────────

export interface Profile {
  id: string;
  username: string | null;
  xp: number;
  level: number;
  moon_coins: number;
  current_theme: string;
  accessories: string[];
  created_at: string;
}

export async function getProfile(): Promise<Profile> {
  return apiFetch<Profile>('/profiles/me');
}

export async function createProfile(data?: Partial<Omit<Profile, 'id' | 'created_at'>>): Promise<Profile> {
  return apiFetch<Profile>('/profiles', {
    method: 'POST',
    body: JSON.stringify(data ?? {}),
  });
}

export async function updateProfile(updates: Partial<Omit<Profile, 'id' | 'created_at'>>): Promise<Profile> {
  return apiFetch<Profile>('/profiles/me', {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
}

// ── Sleep Logs ───────────────────────────────────────────────────────────────

export interface SleepLog {
  id: string;
  user_id: string;
  date: string;
  sleep_hours: string | number; // numeric comes back as string from pg
  bedtime: string | null;
  wakeups: number;
  quality: number;
  mood: string | null;
  stress: number;
  water_ml: number;
  coffees: number;
  screen_time_min: number;
  notes: string | null;
  created_at: string;
}

/** Parse sleep_hours to a number regardless of whether pg returns it as a string */
export function parseSleepHours(log: SleepLog): number {
  return typeof log.sleep_hours === 'string' ? parseFloat(log.sleep_hours) : log.sleep_hours;
}

export async function getSleepLogs(fromDate?: string): Promise<SleepLog[]> {
  const qs = fromDate ? `?from=${encodeURIComponent(fromDate)}` : '';
  return apiFetch<SleepLog[]>(`/sleep-logs${qs}`);
}

export async function createSleepLog(data: {
  date: string;
  sleep_hours: number;
  bedtime?: string;
  wakeups?: number;
  quality?: number;
  mood?: string;
  stress?: number;
  water_ml?: number;
  coffees?: number;
  screen_time_min?: number;
  notes?: string;
}): Promise<SleepLog> {
  return apiFetch<SleepLog>('/sleep-logs', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
