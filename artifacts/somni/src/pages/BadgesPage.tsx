import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/hooks/useLanguage';
import { Trophy, Star, Droplet, Coffee, Smartphone, Clock, Moon, CheckCircle2 } from 'lucide-react';

export default function BadgesPage() {
  const { user } = useAuth();
  const { profile } = useApp();
  const { t } = useLanguage();

  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchLogs = async () => {
      const { data } = await supabase.from('sleep_logs').select('*').eq('user_id', user.id);
      if (data) setLogs(data);
      setLoading(false);
    };
    fetchLogs();
  }, [user]);

  const hasFirstDream = logs.length > 0;
  const has3DayStreak = logs.length >= 3;
  const hasWeekWarrior = logs.length >= 7;
  const hasEarlyBird = logs.some(l => {
    const h = parseInt(l.bedtime?.split(':')[0] ?? '25');
    return h >= 13 && h < 22;
  });
  const hasSleepChamp = logs.some(l => l.sleep_hours >= 8 && l.quality >= 9);
  const hasHydrationPro = logs.some(l => l.water_ml >= 3000);
  const hasNightOwl = logs.some(l => {
    const h = parseInt(l.bedtime?.split(':')[0] ?? '12');
    return h === 0 || h === 1 || h === 2 || h === 3;
  });
  const hasCaffeineFree = logs.some(l => l.coffees === 0);
  const hasScreenDetox = logs.some(l => l.screen_time_min === 0);
  const hasLevel5 = (profile?.level || 1) >= 5;

  const BADGES = [
    { id: 'first', icon: Moon, name: t('badgeFirstDream'), desc: t('badgeFirstDreamDesc'), unlocked: hasFirstDream },
    { id: 'streak3', icon: Star, name: t('badge3Day'), desc: t('badge3DayDesc'), unlocked: has3DayStreak },
    { id: 'streak7', icon: Trophy, name: t('badgeWeek'), desc: t('badgeWeekDesc'), unlocked: hasWeekWarrior },
    { id: 'early', icon: Clock, name: t('badgeEarly'), desc: t('badgeEarlyDesc'), unlocked: hasEarlyBird },
    { id: 'champ', icon: CheckCircle2, name: t('badgeChamp'), desc: t('badgeChampDesc'), unlocked: hasSleepChamp },
    { id: 'water', icon: Droplet, name: t('badgeHydro'), desc: t('badgeHydroDesc'), unlocked: hasHydrationPro },
    { id: 'owl', icon: Moon, name: t('badgeOwl'), desc: t('badgeOwlDesc'), unlocked: hasNightOwl },
    { id: 'nocaf', icon: Coffee, name: t('badgeNoCaf'), desc: t('badgeNoCafDesc'), unlocked: hasCaffeineFree },
    { id: 'noscreen', icon: Smartphone, name: t('badgeNoScreen'), desc: t('badgeNoScreenDesc'), unlocked: hasScreenDetox },
    { id: 'lvl5', icon: Trophy, name: t('badgeLvl5'), desc: t('badgeLvl5Desc'), unlocked: hasLevel5 },
  ];

  const currentXp = profile?.xp || 0;
  const xpInCurrentLevel = currentXp % 500;
  const progressPercent = (xpInCurrentLevel / 500) * 100;

  return (
    <div className="pb-4 px-4 pt-4 space-y-5 animate-in fade-in duration-500" data-testid="page-badges">

      {/* Profile card */}
      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-5 flex flex-col items-center text-center">
        <div className="w-16 h-16 rounded-full bg-primary/20 border-2 border-primary/60 flex items-center justify-center mb-3 shadow-[0_0_20px_rgba(139,92,246,0.3)]">
          <span className="text-2xl font-bold text-white">{profile?.level || 1}</span>
        </div>
        <h2 className="text-base font-bold text-white">{profile?.username || 'User'}</h2>
        <span className="text-xs text-white/40 mt-0.5">{t('level')} {profile?.level || 1}</span>

        <div className="w-full mt-4 space-y-1.5">
          <div className="flex justify-between text-xs text-white/50">
            <span>{currentXp} {t('xp')}</span>
            <span>{Math.floor(currentXp / 500) * 500 + 500} {t('xp')}</span>
          </div>
          <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-700 shadow-[0_0_8px_rgba(139,92,246,0.8)]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="text-[10px] text-white/30 text-right">
            {500 - xpInCurrentLevel} {t('xp')} {t('toNextLevel')}
          </p>
        </div>
      </div>

      {/* Badges grid */}
      <div>
        <h2 className="text-sm font-semibold mb-3 text-white/70 pl-1">{t('achievements')}</h2>
        <div className="grid grid-cols-2 gap-3">
          {BADGES.map(badge => (
            <div
              key={badge.id}
              className={`bg-white/5 backdrop-blur-md border rounded-2xl p-3.5 flex flex-col gap-2 transition-all ${
                badge.unlocked
                  ? 'border-primary/40 shadow-[0_0_12px_rgba(139,92,246,0.15)] bg-primary/8'
                  : 'border-white/8 opacity-45 grayscale'
              }`}
            >
              <div className={`p-2 rounded-xl w-fit ${badge.unlocked ? 'bg-primary/20 text-primary' : 'bg-white/8 text-white/40'}`}>
                <badge.icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-xs leading-tight">{badge.name}</h3>
                <p className="text-white/45 text-[10px] leading-snug mt-0.5">{badge.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
