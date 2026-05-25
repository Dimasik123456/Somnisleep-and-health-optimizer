import { useState, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/hooks/useLanguage';
import { Moonagotchi, type MoonSkin } from '@/components/Moonagotchi';
import { updateProfile } from '@/lib/api';
import { toast } from '@/hooks/use-toast';
import { Pencil, Check, X, Calendar, User2, Sparkles, Moon, Coins } from 'lucide-react';
import { Loader2 } from 'lucide-react';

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

export default function ProfilePage() {
  const { profile, refreshProfile } = useApp();
  const { t, language } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [draftUsername, setDraftUsername] = useState('');
  const [draftDob, setDraftDob] = useState('');
  const [draftGender, setDraftGender] = useState('');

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

  const age = useMemo(() => calcAge(profile?.date_of_birth ?? ''), [profile?.date_of_birth]);
  const skin = (profile?.current_skin as MoonSkin) ?? 'default';
  const accessories = profile?.accessories ?? [];

  const GENDERS = [
    { id: 'male',   label: t('genderMale') },
    { id: 'female', label: t('genderFemale') },
    { id: 'other',  label: t('genderOther') },
  ];

  // Gender display label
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
          <Moonagotchi
            sleepHours={7}
            equippedAccessories={accessories}
            skin={skin}
            size="lg"
          />
          {/* Skin badge */}
          {skin !== 'default' && (
            <span className="absolute -bottom-1 -right-1 text-xs bg-primary/80 border border-primary/40 text-white px-2 py-0.5 rounded-full font-semibold capitalize">
              {skin}
            </span>
          )}
        </div>

        <h1 className="text-xl font-bold text-white mt-4">
          {profile?.username ?? '—'}
        </h1>

        <div className="flex items-center gap-3 mt-2 flex-wrap justify-center">
          {age !== null && (
            <span className="text-xs text-white/50 bg-white/8 px-2.5 py-1 rounded-full border border-white/10">
              {age} {language === 'ua' ? 'рр.' : 'yrs'}
            </span>
          )}
          {profile?.gender && (
            <span className="text-xs text-white/50 bg-white/8 px-2.5 py-1 rounded-full border border-white/10 capitalize">
              {genderLabel}
            </span>
          )}
          <span className="text-xs text-primary/80 bg-primary/10 px-2.5 py-1 rounded-full border border-primary/20">
            {profile?.current_theme ?? 'Midnight'}
          </span>
        </div>

        {/* Edit button */}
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

      {/* Edit form */}
      {editing && (
        <div className="px-4 space-y-4">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-4">
            <h3 className="text-sm font-semibold text-white/70">{t('editProfile')}</h3>

            {/* Username */}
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

            {/* Date of Birth */}
            <div className="space-y-1.5">
              <label className="text-xs text-white/50">{t('dateOfBirth')}</label>
              <input
                type="date"
                value={draftDob}
                onChange={e => setDraftDob(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className="w-full bg-white/5 border border-white/15 text-white focus:border-primary/50 focus:outline-none rounded-xl px-4 py-2.5 text-sm [color-scheme:dark]"
              />
            </div>

            {/* Gender */}
            <div className="space-y-1.5">
              <label className="text-xs text-white/50">{t('gender')}</label>
              <div className="flex gap-2">
                {GENDERS.map(g => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setDraftGender(draftGender === g.id ? '' : g.id)}
                    className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-all ${
                      draftGender === g.id
                        ? 'bg-primary/25 border-primary/50 text-primary'
                        : 'bg-white/5 border-white/10 text-white/50 hover:bg-white/10'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-1">
              <button
                onClick={cancelEdit}
                disabled={saving}
                className="flex-1 py-2.5 rounded-xl text-xs font-semibold bg-white/8 hover:bg-white/15 border border-white/10 text-white/60 transition-all active:scale-95"
              >
                <X className="w-3.5 h-3.5 inline mr-1.5" />
                {t('cancel')}
              </button>
              <button
                onClick={saveEdit}
                disabled={saving}
                className="flex-1 py-2.5 rounded-xl text-xs font-semibold bg-primary hover:bg-primary/85 text-white shadow-[0_0_12px_rgba(139,92,246,0.3)] transition-all active:scale-95 disabled:opacity-50"
              >
                {saving
                  ? <Loader2 className="w-3.5 h-3.5 inline animate-spin mr-1.5" />
                  : <Check className="w-3.5 h-3.5 inline mr-1.5" />
                }
                {t('save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Read-only info when not editing */}
      {!editing && (
        <div className="px-4 space-y-3">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t('profileInfo')}</h3>

            <div className="space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-xs text-white/40 flex items-center gap-1.5">
                  <User2 className="w-3 h-3" />
                  {t('usernameLabel')}
                </span>
                <span className="text-sm text-white font-medium">{profile?.username ?? '—'}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-xs text-white/40 flex items-center gap-1.5">
                  <Calendar className="w-3 h-3" />
                  {t('dateOfBirth')}
                </span>
                <span className="text-sm text-white font-medium">
                  {profile?.date_of_birth
                    ? `${profile.date_of_birth}${age !== null ? ` (${age} ${language === 'ua' ? 'рр.' : 'yrs'})` : ''}`
                    : '—'}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-xs text-white/40 flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3" />
                  {t('gender')}
                </span>
                <span className="text-sm text-white font-medium capitalize">{genderLabel}</span>
              </div>
            </div>
          </div>

          {/* Owned skins */}
          {(profile?.owned_skins?.length ?? 0) > 1 && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
              <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">{t('moonSkins')}</h3>
              <div className="flex gap-2 flex-wrap">
                {(profile?.owned_skins ?? ['default']).map(s => (
                  <span
                    key={s}
                    className={`text-xs px-2.5 py-1 rounded-full border font-medium capitalize ${
                      s === skin
                        ? 'bg-primary/20 border-primary/40 text-primary'
                        : 'bg-white/5 border-white/10 text-white/40'
                    }`}
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
