import { useEffect, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/hooks/useLanguage';
import { Trophy, Star, Droplet, Coffee, Smartphone, Clock, Moon, CheckCircle2, Sparkles, Salad } from 'lucide-react';
import { getSleepLogs, getNutritionLogs, parseSleepHours, type SleepLog, type NutritionLog } from '@/lib/api';

export default function BadgesPage() {
  const { profile } = useApp();
  const { t } = useLanguage();

  const [logs, setLogs] = useState<SleepLog[]>([]);
  const [nutritionLogs, setNutritionLogs] = useState<NutritionLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [moonBooperUnlocked, setMoonBooperUnlocked] = useState(false);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [sleepData, nutData] = await Promise.all([getSleepLogs(), getNutritionLogs()]);
        setLogs(sleepData);
        setNutritionLogs(nutData);
      } catch (e) {
        console.error('Failed to fetch logs:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
    setMoonBooperUnlocked(localStorage.getItem('somni_moon_booper') === 'true');
  }, []);

  // Sleep badges
  const hasFirstDream   = logs.length > 0;
  const has3DayStreak   = logs.length >= 3;
  const hasWeekWarrior  = logs.length >= 7;
  const hasEarlyBird    = logs.some(l => { const h = parseInt(l.bedtime?.split(':')[0] ?? '25'); return h >= 13 && h < 22; });
  const hasSleepChamp   = logs.some(l => parseSleepHours(l) >= 8 && l.quality >= 9);
  const hasNightOwl     = logs.some(l => { const h = parseInt(l.bedtime?.split(':')[0] ?? '12'); return h === 0 || h === 1 || h === 2 || h === 3; });
  const hasCaffeineFree = logs.some(l => l.coffees === 0);
  const hasScreenDetox  = logs.some(l => l.screen_time_min === 0);
  const hasLevel5       = (profile?.level || 1) >= 5;

  // Nutrition badges
  const hasHydrationHero = nutritionLogs.some(l => l.water_ml >= 2000);
  const hasCleanSlate    = nutritionLogs.some(l => !l.sweets_before_bed && !l.alcohol_before_bed);

  const BADGES = [
    { id: 'first',    icon: Moon,         name: t('badgeFirstDream'),   desc: t('badgeFirstDreamDesc'),  unlocked: hasFirstDream,     secret: false },
    { id: 'streak3',  icon: Star,         name: t('badge3Day'),         desc: t('badge3DayDesc'),        unlocked: has3DayStreak,     secret: false },
    { id: 'streak7',  icon: Trophy,       name: t('badgeWeek'),         desc: t('badgeWeekDesc'),        unlocked: hasWeekWarrior,    secret: false },
    { id: 'early',    icon: Clock,        name: t('badgeEarly'),        desc: t('badgeEarlyDesc'),       unlocked: hasEarlyBird,      secret: false },
    { id: 'champ',    icon: CheckCircle2, name: t('badgeChamp'),        desc: t('badgeChampDesc'),       unlocked: hasSleepChamp,     secret: false },
    { id: 'water',    icon: Droplet,      name: t('badgeHydro'),        desc: t('badgeHydroDesc'),       unlocked: nutritionLogs.some(l => l.water_ml >= 3000), secret: false },
    { id: 'owl',      icon: Moon,         name: t('badgeOwl'),          desc: t('badgeOwlDesc'),         unlocked: hasNightOwl,       secret: false },
    { id: 'nocaf',    icon: Coffee,       name: t('badgeNoCaf'),        desc: t('badgeNoCafDesc'),       unlocked: hasCaffeineFree,   secret: false },
    { id: 'noscreen', icon: Smartphone,   name: t('badgeNoScreen'),     desc: t('badgeNoScreenDesc'),    unlocked: hasScreenDetox,    secret: false },
    { id: 'lvl5',     icon: Trophy,       name: t('badgeLvl5'),         desc: t('badgeLvl5Desc'),        unlocked: hasLevel5,         secret: false },
    { id: 'hydrohero',icon: Droplet,      name: t('badgeHydroHero'),    desc: t('badgeHydroHeroDesc'),   unlocked: hasHydrationHero,  secret: false, color: 'blue' },
    { id: 'clean',    icon: Salad,        name: t('badgeCleanSlate'),   desc: t('badgeCleanSlateDesc'),  unlocked: hasCleanSlate,     secret: false, color: 'green' },
    { id: 'booper',   icon: Sparkles,     name: t('badgeMoonBooper'),   desc: t('badgeMoonBooperDesc'),  unlocked: moonBooperUnlocked, secret: true },
  ];

  const currentXp = profile?.xp || 0;
  const xpInCurrentLevel = currentXp % 500;
  const progressPercent = (xpInCurrentLevel / 500) * 100;
  const unlockedCount = BADGES.filter(b => b.unlocked).length;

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
            <div className="h-full bg-primary rounded-full transition-all duration-700 shadow-[0_0_8px_rgba(139,92,246,0.8)]" style={{ width: `${progressPercent}%` }} />
          </div>
          <p className="text-[10px] text-white/30 text-right">{500 - xpInCurrentLevel} {t('xp')} {t('toNextLevel')}</p>
        </div>
      </div>

      {/* Badges grid */}
      <div>
        <div className="flex items-center justify-between mb-3 pl-1">
          <h2 className="text-sm font-semibold text-white/70">{t('achievements')}</h2>
          <span className="text-xs text-white/35">{unlockedCount}/{BADGES.length}</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {BADGES.map(badge => {
            const isGreen  = (badge as any).color === 'green';
            const isBlue   = (badge as any).color === 'blue';
            const isSecret = badge.secret;
            return (
              <div key={badge.id} className={`relative bg-white/5 backdrop-blur-md border rounded-2xl p-3.5 flex flex-col gap-2 transition-all ${
                badge.unlocked
                  ? isSecret  ? 'border-yellow-400/50 shadow-[0_0_16px_rgba(250,204,21,0.2)] bg-yellow-400/5'
                  : isGreen   ? 'border-green-400/40 shadow-[0_0_12px_rgba(74,222,128,0.15)] bg-green-400/5'
                  : isBlue    ? 'border-blue-400/40 shadow-[0_0_12px_rgba(96,165,250,0.15)] bg-blue-400/5'
                  : 'border-primary/40 shadow-[0_0_12px_rgba(139,92,246,0.15)] bg-primary/8'
                  : 'border-white/8 opacity-45 grayscale'
              }`}>
                {isSecret && badge.unlocked && (
                  <span className="absolute top-2 right-2 text-[9px] font-bold text-yellow-400 bg-yellow-400/15 px-1.5 py-0.5 rounded-full">SECRET</span>
                )}
                <div className={`p-2 rounded-xl w-fit ${
                  badge.unlocked
                    ? isSecret ? 'bg-yellow-400/20 text-yellow-400'
                    : isGreen  ? 'bg-green-400/20 text-green-400'
                    : isBlue   ? 'bg-blue-400/20 text-blue-400'
                    : 'bg-primary/20 text-primary'
                    : 'bg-white/8 text-white/40'
                }`}>
                  <badge.icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-xs leading-tight">{badge.name}</h3>
                  <p className="text-white/45 text-[10px] leading-snug mt-0.5">{badge.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
