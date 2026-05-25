import { useEffect, useState, useMemo, useCallback } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/hooks/useLanguage';
import { toast } from '@/hooks/use-toast';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Cell, LabelList,
} from 'recharts';
import {
  Search, UserPlus, Users, Bell, Trophy, Loader2,
  CheckCircle, XCircle, UserMinus, Moon,
} from 'lucide-react';
import {
  getFriends, getFriendRequests, searchUsers, sendFriendRequest,
  acceptFriendRequest, removeFriend, getSleepLogs, parseSleepHours,
  type FriendProfile, type FriendRequest, type UserSearchResult,
} from '@/lib/api';
import { format, subDays } from 'date-fns';

type Tab = 'friends' | 'requests' | 'leaderboard';

function barColor(hours: number) {
  if (hours >= 7) return '#4ade80';
  if (hours >= 6) return '#facc15';
  return '#f87171';
}

function SleepBar({ hours, max = 10 }: { hours: number; max?: number }) {
  const pct = Math.min((hours / max) * 100, 100);
  return (
    <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${pct}%`, backgroundColor: barColor(hours) }}
      />
    </div>
  );
}

// ── Search result card ────────────────────────────────────────────────────────
function SearchCard({
  result,
  onAdd,
  busy,
}: {
  result: UserSearchResult;
  onAdd: (username: string) => void;
  busy: boolean;
}) {
  const { t } = useLanguage();
  const name = result.username ?? '???';

  return (
    <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-2xl px-4 py-3">
      <div className="w-9 h-9 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-base font-bold text-primary shrink-0">
        {name[0]?.toUpperCase() ?? '?'}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-white truncate">{name}</p>
        <p className="text-xs text-white/40">Lv.{result.level}</p>
      </div>
      {result.relation === 'accepted' && (
        <span className="text-xs text-green-400 font-medium">✓ Friends</span>
      )}
      {result.relation === 'pending_sent' && (
        <span className="text-xs text-white/40">{t('requestSent')}</span>
      )}
      {result.relation === 'pending_received' && (
        <span className="text-xs text-yellow-400">Requested you</span>
      )}
      {!result.relation && (
        <button
          onClick={() => onAdd(name)}
          disabled={busy}
          className="flex items-center gap-1.5 bg-primary hover:bg-primary/85 text-white text-xs font-semibold px-3 py-1.5 rounded-xl transition-all active:scale-95 disabled:opacity-50"
        >
          {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <UserPlus className="w-3 h-3" />}
          {t('addFriend')}
        </button>
      )}
    </div>
  );
}

// ── Friend card ───────────────────────────────────────────────────────────────
function FriendCard({
  friend,
  onRemove,
  busy,
}: {
  friend: FriendProfile;
  onRemove: (id: string) => void;
  busy: boolean;
}) {
  const { t } = useLanguage();
  const name = friend.username ?? '???';
  const hours = friend.avg_hours;

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-lg font-bold text-primary shrink-0">
          {name[0]?.toUpperCase() ?? '?'}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-white truncate">{name}</p>
          <p className="text-xs text-white/40">Lv.{friend.level} · {friend.log_count} logs this week</p>
        </div>
        <button
          onClick={() => onRemove(friend.friendship_id)}
          disabled={busy}
          title={t('unfriend')}
          className="p-1.5 rounded-xl text-white/30 hover:text-red-400 hover:bg-red-400/10 transition-all active:scale-90 disabled:opacity-40"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserMinus className="w-4 h-4" />}
        </button>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs text-white/50">
          <span>{t('avgSleep')}</span>
          <span style={{ color: barColor(hours) }} className="font-semibold">
            {hours.toFixed(1)}h
          </span>
        </div>
        <SleepBar hours={hours} />
      </div>

      <div className="grid grid-cols-2 gap-2 pt-0.5">
        <div className="bg-white/5 rounded-xl px-3 py-2 text-center">
          <p className="text-[10px] text-white/40">Quality</p>
          <p className="text-sm font-bold text-white">{friend.avg_quality.toFixed(1)}<span className="text-white/30 text-[10px]">/10</span></p>
        </div>
        <div className="bg-white/5 rounded-xl px-3 py-2 text-center">
          <p className="text-[10px] text-white/40">XP</p>
          <p className="text-sm font-bold text-primary">{friend.xp.toLocaleString()}</p>
        </div>
      </div>
    </div>
  );
}

// ── Request card ──────────────────────────────────────────────────────────────
function RequestCard({
  req,
  onAccept,
  onDecline,
  busy,
}: {
  req: FriendRequest;
  onAccept: (id: string) => void;
  onDecline: (id: string) => void;
  busy: boolean;
}) {
  const { t } = useLanguage();
  const name = req.username ?? '???';

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 flex items-center gap-3">
      <div className="w-9 h-9 rounded-full bg-yellow-400/20 border border-yellow-400/30 flex items-center justify-center text-base font-bold text-yellow-400 shrink-0">
        {name[0]?.toUpperCase() ?? '?'}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-white truncate">{name}</p>
        <p className="text-xs text-white/40">Lv.{req.level} · wants to be friends</p>
      </div>
      <div className="flex gap-2 shrink-0">
        <button
          onClick={() => onAccept(req.id)}
          disabled={busy}
          className="p-1.5 rounded-xl bg-green-400/15 hover:bg-green-400/25 text-green-400 transition-all active:scale-90 disabled:opacity-40"
          title={t('accept')}
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
        </button>
        <button
          onClick={() => onDecline(req.id)}
          disabled={busy}
          className="p-1.5 rounded-xl bg-red-400/15 hover:bg-red-400/25 text-red-400 transition-all active:scale-90 disabled:opacity-40"
          title={t('decline')}
        >
          <XCircle className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function FriendsPage() {
  const { profile } = useApp();
  const { t } = useLanguage();

  const [tab, setTab] = useState<Tab>('friends');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [friends, setFriends] = useState<FriendProfile[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [myAvgHours, setMyAvgHours] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Load friends + requests + my own stats
  const loadData = useCallback(async () => {
    try {
      const [friendsData, requestsData, myLogs] = await Promise.all([
        getFriends(),
        getFriendRequests(),
        getSleepLogs(format(subDays(new Date(), 7), 'yyyy-MM-dd')),
      ]);
      setFriends(friendsData);
      setRequests(requestsData);
      if (myLogs.length) {
        const avg = myLogs.reduce((s, l) => s + parseSleepHours(l), 0) / myLogs.length;
        setMyAvgHours(avg);
      }
    } catch (e) {
      console.error('FriendsPage load error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData().catch(console.error);
  }, [loadData]);

  // Debounced search
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const results = await searchUsers(searchQuery);
        setSearchResults(results);
      } catch {
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleAdd = async (username: string) => {
    setBusyId(username);
    try {
      await sendFriendRequest(username);
      toast({ title: t('friendAdded'), description: `Request sent to @${username}` });
      setSearchResults(prev =>
        prev.map(r => r.username === username ? { ...r, relation: 'pending_sent' as const } : r)
      );
    } catch (e: any) {
      toast({ title: t('error'), description: e.message, variant: 'destructive' });
    } finally {
      setBusyId(null);
    }
  };

  const handleAccept = async (id: string) => {
    setBusyId(id);
    try {
      await acceptFriendRequest(id);
      toast({ title: t('friendAccepted') });
      await loadData();
    } catch (e: any) {
      toast({ title: t('error'), description: e.message, variant: 'destructive' });
    } finally {
      setBusyId(null);
    }
  };

  const handleDecline = async (id: string) => {
    setBusyId(id);
    try {
      await removeFriend(id);
      setRequests(prev => prev.filter(r => r.id !== id));
    } catch (e: any) {
      toast({ title: t('error'), description: e.message, variant: 'destructive' });
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveFriend = async (friendshipId: string) => {
    setBusyId(friendshipId);
    try {
      await removeFriend(friendshipId);
      toast({ title: t('friendRemoved') });
      setFriends(prev => prev.filter(f => f.friendship_id !== friendshipId));
    } catch (e: any) {
      toast({ title: t('error'), description: e.message, variant: 'destructive' });
    } finally {
      setBusyId(null);
    }
  };

  // Leaderboard data: me + all friends sorted desc
  const leaderboardData = useMemo(() => {
    const me = {
      name: profile?.username ? `${profile.username} ⭐` : `${t('youLabel')} ⭐`,
      hours: parseFloat(myAvgHours.toFixed(1)),
      isMe: true,
    };
    const friendsRows = friends.map(f => ({
      name: f.username ?? '???',
      hours: parseFloat(f.avg_hours.toFixed(1)),
      isMe: false,
    }));
    return [me, ...friendsRows].sort((a, b) => b.hours - a.hours);
  }, [friends, myAvgHours, profile, t]);

  const tabs: { id: Tab; icon: typeof Users; label: string; badge?: number }[] = [
    { id: 'friends', icon: Users, label: t('friendsTab'), badge: friends.length },
    { id: 'requests', icon: Bell, label: t('requests'), badge: requests.length || undefined },
    { id: 'leaderboard', icon: Trophy, label: t('leaderboard') },
  ];

  return (
    <div className="pb-4 pt-4 animate-in fade-in duration-500" data-testid="page-friends">

      {/* Search bar */}
      <div className="px-4 mb-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={t('searchFriends')}
            className="w-full bg-white/5 border border-white/10 rounded-2xl pl-10 pr-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-primary/50 transition-colors"
          />
          {searchLoading && (
            <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 animate-spin" />
          )}
        </div>

        {/* Search results dropdown */}
        {searchQuery.trim().length >= 2 && (
          <div className="mt-2 space-y-2">
            {searchResults.length === 0 && !searchLoading && (
              <p className="text-center text-sm text-white/30 py-2">No users found</p>
            )}
            {searchResults.map(r => (
              <SearchCard
                key={r.id}
                result={r}
                onAdd={handleAdd}
                busy={busyId === r.username}
              />
            ))}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 px-4 mb-4">
        {tabs.map(({ id, icon: Icon, label, badge }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all relative ${
              tab === id
                ? 'bg-primary/20 text-primary border border-primary/30'
                : 'bg-white/5 text-white/40 border border-white/8 hover:bg-white/10'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
            {badge != null && badge > 0 && (
              <span className={`ml-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                id === 'requests' ? 'bg-yellow-400 text-black' : 'bg-white/15 text-white/60'
              }`}>
                {badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center pt-16">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : (
        <div className="px-4 space-y-3">

          {/* Friends tab */}
          {tab === 'friends' && (
            <>
              {friends.length === 0 ? (
                <div className="flex flex-col items-center py-16 text-center">
                  <Moon className="w-12 h-12 text-white/10 mb-4" />
                  <p className="text-white/30 text-sm leading-relaxed">{t('noFriendsYet')}</p>
                </div>
              ) : (
                friends.map(f => (
                  <FriendCard
                    key={f.id}
                    friend={f}
                    onRemove={handleRemoveFriend}
                    busy={busyId === f.friendship_id}
                  />
                ))
              )}
            </>
          )}

          {/* Requests tab */}
          {tab === 'requests' && (
            <>
              {requests.length === 0 ? (
                <div className="flex flex-col items-center py-16 text-center">
                  <Bell className="w-12 h-12 text-white/10 mb-4" />
                  <p className="text-white/30 text-sm">{t('noPendingRequests')}</p>
                </div>
              ) : (
                requests.map(r => (
                  <RequestCard
                    key={r.id}
                    req={r}
                    onAccept={handleAccept}
                    onDecline={handleDecline}
                    busy={busyId === r.id}
                  />
                ))
              )}
            </>
          )}

          {/* Leaderboard tab */}
          {tab === 'leaderboard' && (
            <div className="space-y-4">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                <h3 className="text-sm font-semibold text-white/70 mb-4 flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-yellow-400" />
                  {t('sleepLeaderboard')}
                </h3>

                {leaderboardData.length <= 1 && friends.length === 0 ? (
                  <p className="text-center text-white/30 text-sm py-8">{t('noFriendsYet')}</p>
                ) : (
                  <div className="h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={leaderboardData}
                        margin={{ top: 20, right: 8, left: -20, bottom: 0 }}
                        barSize={32}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                        <XAxis
                          dataKey="name"
                          stroke="rgba(255,255,255,0.2)"
                          fontSize={10}
                          tickLine={false}
                          axisLine={false}
                          interval={0}
                          tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 10 }}
                        />
                        <YAxis
                          stroke="rgba(255,255,255,0.2)"
                          fontSize={10}
                          tickLine={false}
                          axisLine={false}
                          domain={[0, 10]}
                          tickCount={6}
                        />
                        <Tooltip
                          cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                          contentStyle={{
                            backgroundColor: 'rgba(13,11,20,0.95)',
                            border: '1px solid rgba(255,255,255,0.1)',
                            borderRadius: '12px',
                            color: 'white',
                            fontSize: 12,
                          }}
                          formatter={(val: number) => [`${val}h`, t('avgHours')]}
                        />
                        <Bar dataKey="hours" radius={[6, 6, 0, 0]}>
                          <LabelList
                            dataKey="hours"
                            position="top"
                            style={{ fill: 'rgba(255,255,255,0.5)', fontSize: 10 }}
                            formatter={(v: number) => `${v}h`}
                          />
                          {leaderboardData.map((entry, i) => (
                            <Cell
                              key={`cell-${i}`}
                              fill={entry.isMe ? 'hsl(262 83% 58%)' : barColor(entry.hours)}
                              fillOpacity={entry.isMe ? 1 : 0.75}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Ranked list */}
              <div className="space-y-2">
                {leaderboardData.map((entry, i) => (
                  <div
                    key={entry.name}
                    className={`flex items-center gap-3 rounded-2xl px-4 py-3 border ${
                      entry.isMe
                        ? 'bg-primary/10 border-primary/30'
                        : 'bg-white/5 border-white/8'
                    }`}
                  >
                    <span className={`text-base font-bold w-6 text-center ${
                      i === 0 ? 'text-yellow-400' : i === 1 ? 'text-slate-300' : i === 2 ? 'text-amber-600' : 'text-white/30'
                    }`}>
                      {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}`}
                    </span>
                    <span className={`flex-1 text-sm font-semibold truncate ${entry.isMe ? 'text-primary' : 'text-white'}`}>
                      {entry.name}
                    </span>
                    <span
                      className="text-sm font-bold"
                      style={{ color: entry.isMe ? 'hsl(262 83% 70%)' : barColor(entry.hours) }}
                    >
                      {entry.hours}h
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
