import { useState, useMemo } from 'react';
import { Link } from 'wouter';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/hooks/useLanguage';
import { Moonagotchi, type MoonSkin, type MoonFace } from '@/components/Moonagotchi';
import { updateProfile } from '@/lib/api';
import { toast } from '@/hooks/use-toast';
import { Pencil, Check, X, Calendar, User2, Sparkles, Moon, Zap, Trash2, Code2, Loader2, Users, ChevronRight, Trophy } from 'lucide-react';

const DEV_EMAIL = 'dimaqwerty456@gmail.com';

function calcAge(dob: string): number | null {
  if (!dob) return null;
  const birth = new Date(dob);
  if (isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

function calcLevel(xp: number): number {
  return Math.max(1, Math.floor(xp / 500) + 1);
}

export default function ProfilePage() {
  const { profile, refreshProfile } = useApp();
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [devBusy, setDevBusy] = useState(false);

  const [draftUsername, setDraftUsername] = useState('');
  const [draftDob, setDraftDob] = useState('');
  const [draftGender, setDraftGender] = useState('');

  const isDevUser = user?.email === DEV_EMAIL;

  const startEdit = () => {
    setDraftUsername((profile?.username ?? '').replace(/^@/, ''));
    setDraftDob(profile?.date_of_birth ?? '');
    setDraftGender(profile?.gender ?? '');
    setEditing(true);
  };

  const cancelEdit = () => setEditing(false);

  const saveEdit = async () => {
    if (!draftUsername.trim()) {
      toast({ title: t('error'), description: t('usernameRequired'), variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        username: `@${draftUsername.trim().replace(/^@/, '')}`,
        date_of_birth: draftDob || null,
        gender: draftGender || null,
      });
      await refreshProfile();
      setEditing(false);
      toast({ title: t('success'), description: t('profileSaved') });
    } catch (e: any) {
      toast({ title: t('error'), description: e.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  // ── Developer Panel actions ─────────────────────────────────────────────────
  const handleCheatPoints = async () => {
    if (!profile) return;
    setDevBusy(true);
    try {
      const newXp = profile.xp + 500;
      await updateProfile({
        moon_coins: profile.moon_coins + 1000,
        xp: newXp,
        level: calcLevel(newXp),
      });
      await refreshProfile();
      toast({ title: '🎉 Cheat activated!', description: '+1000 🪙 +500 XP added', duration: 2500 });
    } catch (e: any) {
      toast({ title: t('error'), description: e.message, variant: 'destructive' });
    } finally {
      setDevBusy(false);
    }
  };

  const handleResetPoints = async () => {
    setDevBusy(true);
    try {
      await updateProfile({ moon_coins: 0, xp: 0, level: 1 });
      await refreshProfile();
      toast({ title: '🔄 Reset done', description: 'Coins, XP & Level reset to 0/1', duration: 2500 });
    } catch (e: any) {
      toast({ title: t('error'), description: e.message, variant: 'destructive' });
    } finally {
      setDevBusy(false);
    }
  };

  const age = useMemo(() => calcAge(profile?.date_of_birth ?? ''), [profile?.date_of_birth]);
  const skin = (profile?.current_skin as MoonSkin) ?? 'default';
  const face = (profile?.current_face as MoonFace) ?? 'default';
  const accessories = profile?.accessories ?? [];

  const GENDERS = [
    { id: 'male',   label: t('genderMale') },
    { id: 'female', label: t('genderFemale') },
    { id: 'other',  label: t('genderOther') },
  ];
  const genderLabel = GENDERS.find(g => g.id === profile?.gender)?.label ?? profile?.gender ?? '—';

  const StatChip = ({ icon: Icon, label, value }: { icon: any; label: string; value: string | number }) => (
    <div className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 flex flex-col gap-0.5">
      <div className="flex items-center gap-1.5 text-white/40">
        <Icon className="w-3 h-3" />
        <span className="text-[10px] font-medium uppercase tracking-wide">{label}</span>
      </div>
      <span className="text-white font-bold text-base">{value}</span>
    </div>
  );

  return (
    <div className="pb-4 pt-4 animate-in fade-in duration-500" data-testid="page-profile">

      {/* Avatar + name hero */}
      <div className="flex flex-col items-center px-4 pb-4">
        <div className="relative">
          <Moonagotchi sleepHours={7} equippedAccessories={accessories} skin={skin} face={face} size="lg" />
          {skin !== 'default' && (
            <span className="absolute -bottom-1 -right-1 text-xs bg-primary/80 border border-primary/40 text-white px-2 py-0.5 rounded-full font-semibold capitalize">
              {skin}
            </span>
          )}
        </div>

        <h1 className="text-xl font-bold text-white mt-4">{profile?.username ?? '—'}</h1>
        <div className="flex items-center gap-2 mt-2 flex-wrap justify-center">
          {age !== null && (
            <span className="text-xs text-white/50 bg-white/8 px-2.5 py-1 rounded-full border border-white/10">
              {age} {language === 'ua' ? 'рр.' : 'yrs'}
            </span>
          )}
          {profile?.gender && (
            <span className="text-xs text-white/50 bg-white/8 px-2.5 py-1 rounded-full border border-white/10 capitalize">{genderLabel}</span>
          )}
          <span className="text-xs text-primary/80 bg-primary/10 px-2.5 py-1 rounded-full border border-primary/20">
            {profile?.current_theme ?? 'Midnight'}
          </span>
        </div>

        {!editing && (
          <button
            onClick={startEdit}
            className="mt-4 flex items-center gap-2 bg-white/8 hover:bg-white/15 border border-white/10 text-white/70 hover:text-white text-xs font-medium px-4 py-2 rounded-xl transition-all active:scale-95"
          >
            <Pencil className="w-3.5 h-3.5" />
            {t('editProfile')}
          </button>
        )}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2 px-4 mb-4">
        <StatChip icon={Sparkles} label={t('xp')} value={profile?.xp ?? 0} />
        <StatChip icon={Moon} label={t('level')} value={profile?.level ?? 1} />
        <StatChip icon={User2} label="🪙" value={profile?.moon_coins ?? 0} />
      </div>

      {/* Friends & Badges entry */}
      <div className="px-4 mb-4 space-y-2">
        <Link
          href="/friends"
          className="flex items-center justify-between bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl px-4 py-3.5 transition-all active:scale-[0.98]"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center">
              <Users className="w-4 h-4 text-primary" />
            </div>
            <span className="text-sm font-semibold text-white">{t('friends')}</span>
          </div>
          <ChevronRight className="w-4 h-4 text-white/40" />
        </Link>
        <Link
          href="/badges"
          className="flex items-center justify-between bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl px-4 py-3.5 transition-all active:scale-[0.98]"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-yellow-400/20 border border-yellow-400/30 flex items-center justify-center">
              <Trophy className="w-4 h-4 text-yellow-400" />
            </div>
            <span className="text-sm font-semibold text-white">{language === 'ua' ? 'Бейджі' : 'Badges'}</span>
          </div>
          <ChevronRight className="w-4 h-4 text-white/40" />
        </Link>
      </div>

      {/* Edit form */}
      {editing && (
        <div className="px-4 space-y-4">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-4">
            <h3 className="text-sm font-semibold text-white/70">{t('editProfile')}</h3>
            <div className="space-y-1.5">
              <label className="text-xs text-white/50">{t('usernameLabel')}</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary font-bold text-sm pointer-events-none">@</span>
                <input
                  type="text"
                  value={draftUsername}
                  onChange={e => setDraftUsername(e.target.value.replace(/^@+/, ''))}
                  placeholder="moonwalker"
                  className="w-full bg-white/5 border border-white/15 text-white placeholder:text-white/20 focus:border-primary/50 focus:outline-none rounded-xl pl-8 pr-4 py-2.5 text-sm"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-white/50">{t('dateOfBirth')}</label>
              <input type="date" value={draftDob} onChange={e => setDraftDob(e.target.value)} max={new Date().toISOString().split('T')[0]}
                className="w-full bg-white/5 border border-white/15 text-white focus:border-primary/50 focus:outline-none rounded-xl px-4 py-2.5 text-sm [color-scheme:dark]" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-white/50">{t('gender')}</label>
              <div className="flex gap-2">
                {GENDERS.map(g => (
                  <button key={g.id} type="button" onClick={() => setDraftGender(draftGender === g.id ? '' : g.id)}
                    className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-all ${draftGender === g.id ? 'bg-primary/25 border-primary/50 text-primary' : 'bg-white/5 border-white/10 text-white/50 hover:bg-white/10'}`}>
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-3 pt-1">
              <button onClick={cancelEdit} disabled={saving}
                className="flex-1 py-2.5 rounded-xl text-xs font-semibold bg-white/8 hover:bg-white/15 border border-white/10 text-white/60 transition-all active:scale-95">
                <X className="w-3.5 h-3.5 inline mr-1.5" />{t('cancel')}
              </button>
              <button onClick={saveEdit} disabled={saving}
                className="flex-1 py-2.5 rounded-xl text-xs font-semibold bg-primary hover:bg-primary/85 text-white shadow-[0_0_12px_rgba(139,92,246,0.3)] transition-all active:scale-95 disabled:opacity-50">
                {saving ? <Loader2 className="w-3.5 h-3.5 inline animate-spin mr-1.5" /> : <Check className="w-3.5 h-3.5 inline mr-1.5" />}
                {t('save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile info (read-only) */}
      {!editing && (
        <div className="px-4 space-y-3">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t('profileInfo')}</h3>
            <div className="space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-xs text-white/40 flex items-center gap-1.5"><User2 className="w-3 h-3" />{t('usernameLabel')}</span>
                <span className="text-sm text-white font-medium">{profile?.username ?? '—'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-white/40 flex items-center gap-1.5"><Calendar className="w-3 h-3" />{t('dateOfBirth')}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-white font-medium">
                    {profile?.date_of_birth ? `${profile.date_of_birth}${age !== null ? ` (${age} ${language === 'ua' ? 'рр.' : 'yrs'})` : ''}` : '—'}
                  </span>
                  {age !== null && age < 18 && (
                    <span className="text-[10px] bg-primary/15 text-primary/70 border border-primary/25 px-2 py-0.5 rounded-full">
                      {language === 'ua' ? '👶 Режим до 18' : '👶 Under-18 mode'}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-white/40 flex items-center gap-1.5"><Sparkles className="w-3 h-3" />{t('gender')}</span>
                <span className="text-sm text-white font-medium capitalize">{genderLabel}</span>
              </div>
            </div>
          </div>

          {(profile?.owned_skins?.length ?? 0) > 1 && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
              <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">{t('moonSkins')}</h3>
              <div className="flex gap-2 flex-wrap">
                {(profile?.owned_skins ?? ['default']).map(s => (
                  <span key={s} className={`text-xs px-2.5 py-1 rounded-full border font-medium capitalize ${s === skin ? 'bg-primary/20 border-primary/40 text-primary' : 'bg-white/5 border-white/10 text-white/40'}`}>{s}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Developer Panel (only for dev email) ─────────────────────────────── */}
      {isDevUser && (
        <div className="px-4 mt-4">
          <div className="bg-red-950/40 border border-red-500/30 rounded-2xl p-4 space-y-4">
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-red-400" />
              <h3 className="text-sm font-bold text-red-400">
                {language === 'ua' ? 'Панель розробника' : 'Developer Panel'}
              </h3>
              <span className="text-[9px] bg-red-500/20 text-red-300 px-2 py-0.5 rounded-full font-mono border border-red-500/20">SECRET</span>
            </div>
            <p className="text-xs text-red-300/50">
              {language === 'ua' ? 'Лише для тестування. Не зловживай 😈' : 'For testing only. Do not abuse 😈'}
            </p>
            <div className="flex gap-3">
              <button
                disabled={devBusy || !profile}
                onClick={handleCheatPoints}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-500/40 text-emerald-300 transition-all active:scale-95 disabled:opacity-50"
              >
                <Zap className="w-3.5 h-3.5" />
                {language === 'ua' ? '+1000 🪙 +500 XP' : '+1000 🪙 +500 XP'}
              </button>
              <button
                disabled={devBusy || !profile}
                onClick={handleResetPoints}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold bg-red-600/20 hover:bg-red-600/40 border border-red-500/30 text-red-300 transition-all active:scale-95 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {language === 'ua' ? 'Скинути прогрес' : 'Reset Progress'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
