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
    if (e instanceof Error) throw e;
    throw new Error(typeof e === 'string' ? e : 'Authentication failed');
  }
}

const API = '/api';

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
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
  date_of_birth: string | null;
  gender: string | null;
  current_skin: string;
  owned_skins: string[];
  current_face: string;
  owned_faces: string[];
  owned_accessories: string[];
  owned_themes: string[];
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
  sleep_hours: string | number;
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

// ── Nutrition Logs ────────────────────────────────────────────────────────────

export interface NutritionLog {
  id: string;
  user_id: string;
  date: string;
  water_ml: number;
  coffees: number;
  sweets_before_bed: boolean;
  alcohol_before_bed: boolean;
  notes: string | null;
  created_at: string;
}

export async function getNutritionLogs(): Promise<NutritionLog[]> {
  return apiFetch<NutritionLog[]>('/nutrition-logs');
}

export async function createNutritionLog(data: {
  date: string;
  water_ml: number;
  coffees: number;
  sweets_before_bed: boolean;
  alcohol_before_bed: boolean;
  notes?: string;
}): Promise<NutritionLog> {
  return apiFetch<NutritionLog>('/nutrition-logs', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ── Friends ──────────────────────────────────────────────────────────────────

export interface FriendProfile {
  friendship_id: string;
  id: string;
  username: string | null;
  level: number;
  xp: number;
  current_theme: string;
  avg_hours: number;
  avg_quality: number;
  log_count: number;
}

export interface FriendRequest {
  id: string;
  requester_id: string;
  username: string | null;
  level: number;
  created_at: string;
}

export interface UserSearchResult {
  id: string;
  username: string | null;
  level: number;
  xp: number;
  relation: 'pending_sent' | 'pending_received' | 'accepted' | null;
}

export async function searchUsers(q: string): Promise<UserSearchResult[]> {
  if (q.trim().length < 2) return [];
  return apiFetch<UserSearchResult[]>(`/friends/search?q=${encodeURIComponent(q.trim())}`);
}

export async function getFriends(): Promise<FriendProfile[]> {
  return apiFetch<FriendProfile[]>('/friends');
}

export async function getFriendRequests(): Promise<FriendRequest[]> {
  return apiFetch<FriendRequest[]>('/friends/requests');
}

export async function sendFriendRequest(username: string): Promise<unknown> {
  return apiFetch<unknown>('/friends/request', {
    method: 'POST',
    body: JSON.stringify({ username }),
  });
}

export async function acceptFriendRequest(id: string): Promise<unknown> {
  return apiFetch<unknown>(`/friends/${id}/accept`, { method: 'PUT' });
}

export async function removeFriend(id: string): Promise<unknown> {
  return apiFetch<unknown>(`/friends/${id}`, { method: 'DELETE' });
}
