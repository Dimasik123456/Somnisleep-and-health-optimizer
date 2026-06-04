import { useEffect, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/hooks/useLanguage';
import { Trophy, Star, Droplet, Coffee, Smartphone, Clock, Moon, CheckCircle2, Sparkles, Salad } from 'lucide-react';
import { getSleepLogs, getNutritionLogs, parseSleepHours, type SleepLog, type NutritionLog } from '@/lib/api';

// Считает максимальный стрик consecutive days из массива логов
function calcMaxStreak(logs: SleepLog[]): number {
  if (logs.length === 0) return 0;

  // Получаем уникальные даты и сортируем
  const dates = [...new Set(logs.map(l => l.date))].sort();

  let maxStreak = 1;
  let currentStreak = 1;

  for (let i = 1; i < dates.length; i++) {
    const prev = new Date(dates[i - 1]);
    const curr = new Date(dates[i]);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      currentStreak++;
      maxStreak = Math.max(maxStreak, currentStreak);
    } else {
      currentStreak = 1;
    }
  }

  return maxStreak;
}

export default function BadgesPage() {
  const { profile } = useApp();
  const { t, language } = useLanguage();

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

  const maxStreak = calcMaxStreak(logs);

  const hasFirstDream   = logs.length > 0;
  const has3DayStreak   = maxStreak >= 3;
  const hasWeekWarrior  = maxStreak >= 7;
  const hasEarlyBird    = logs.some(l => { const h = parseInt(l.bedtime?.split(':')[0] ?? '25'); return h >= 13 && h < 22; });
  const hasSleepChamp   = logs.some(l => parseSleepHours(l) >= 8 && l.quality >= 9);
  const hasNightOwl     = logs.some(l => { const h = parseInt(l.bedtime?.split(':')[0] ?? '12'); return h === 0 || h === 1 || h === 2 || h === 3; });
  const hasCaffeineFree = logs.some(l => l.coffees === 0);
  const hasScreenDetox  = logs.some(l => l.screen_time_min === 0);
  const hasLevel5       = (profile?.level || 1) >= 5;
  const hasHydrationHero = nutritionLogs.some(l => l.water_ml >= 2000);
  const hasCleanSlate    = nutritionLogs.some(l => !l.sweets_before_bed && !l.alcohol_before_bed);

  const BADGES = [
    { id: 'first',    icon: Moon,         name: t('badgeFirstDream'),    desc: t('badgeFirstDreamDesc'),  unlocked: hasFirstDream,      secret: false },
    { id: 'streak3',  icon: Star,         name: t('badge3Day'),          desc: t('badge3DayDesc'),        unlocked: has3DayStreak,      secret: false },
    { id: 'streak7',  icon: Trophy,       name: t('badgeWeek'),          desc: t('badgeWeekDesc'),        unlocked: hasWeekWarrior,     secret: false },
    { id: 'early',    icon: Clock,        name: t('badgeEarly'),         desc: t('badgeEarlyDesc'),       unlocked: hasEarlyBird,       secret: false },
    { id: 'champ',    icon: CheckCircle2, name: t('badgeChamp'),         desc: t('badgeChampDesc'),       unlocked: hasSleepChamp,      secret: false },
    { id: 'water',    icon: Droplet,      name: t('badgeHydro'),         desc: t('badgeHydroDesc'),       unlocked: nutritionLogs.some(l => l.water_ml >= 3000), secret: false },
    { id: 'owl',      icon: Moon,         name: t('badgeOwl'),           desc: t('badgeOwlDesc'),         unlocked: hasNightOwl,        secret: false },
    { id: 'nocaf',    icon: Coffee,       name: t('badgeNoCaf'),         desc: t('badgeNoCafDesc'),       unlocked: hasCaffeineFree,    secret: false },
    { id: 'noscreen', icon: Smartphone,   name: t('badgeNoScreen'),      desc: t('badgeNoScreenDesc'),    unlocked: hasScreenDetox,     secret: false },
    { id: 'lvl5',     icon: Trophy,       name: t('badgeLvl5'),          desc: t('badgeLvl5Desc'),        unlocked: hasLevel5,          secret: false },
    { id: 'hydrohero',icon: Droplet,      name: t('badgeHydroHero'),     desc: t('badgeHydroHeroDesc'),   unlocked: hasHydrationHero,   secret: false, color: 'blue' },
    { id: 'clean',    icon: Salad,        name: t('badgeCleanSlate'),    desc: t('badgeCleanSlateDesc'),  unlocked: hasCleanSlate,      secret: false, color: 'green' },
    { id: 'booper',   icon: Sparkles,     name: t('badgeMoonBooper'),    desc: t('badgeMoonBooperDesc'),  unlocked: moonBooperUnlocked, secret: true },
  ];

  const currentXp = profile?.xp || 0;
  const xpInCurrentLevel = currentXp % 500;
  const progressPercent = (xpInCurrentLevel / 500) * 100;
  const unlockedCount = BADGES.filter(b => b.unlocked).length;
  const visibleCount = BADGES.filter(b => !b.secret || b.unlocked).length;
  const level = profile?.level ?? 1;

  return (
    <div className="pb-4 px-4 pt-4 space-y-4 animate-in fade-in duration-500" data-testid="page-badges">

      {/* Gradient level hero card */}
      <div className="relative rounded-2xl overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-violet-700/70 via-purple-700/50 to-indigo-800/40" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(139,92,246,0.3),transparent_65%)]" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-violet-400/40 to-transparent" />

        <div className="relative p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-violet-200/60 uppercase tracking-widest mb-1">
                {language === 'ua' ? 'Рівень' : 'Level'}
              </p>
              <div className="text-5xl font-bold text-white leading-none">{level}</div>
            </div>
            <div className="text-right">
              <p className="text-xs text-violet-200/50 uppercase tracking-wide mb-1">
                {language === 'ua' ? 'Всього XP' : 'Total XP'}
              </p>
              <p className="text-2xl font-bold text-white">{currentXp}</p>
            </div>
          </div>

          {profile?.username && (
            <div className="mt-3 inline-flex items-center gap-1.5 bg-white/15 border border-white/20 rounded-xl px-3 py-1.5">
              <span className="text-xs font-bold text-white">{profile.username}</span>
            </div>
          )}

          {/* Streak indicator */}
          <div className="mt-3 flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-orange-500/15 border border-orange-500/25 rounded-xl px-3 py-1.5">
              <span className="text-sm">🔥</span>
              <span className="text-xs font-bold text-orange-300">
                {maxStreak} {language === 'ua' ? 'дн. поспіль' : 'day streak'}
              </span>
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            <div className="flex justify-between text-[10px] text-violet-200/50">
              <span>{xpInCurrentLevel} / 500 XP</span>
              <span>{language === 'ua' ? 'до рівня' : 'to level'} {level + 1}</span>
            </div>
            <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-white/80 rounded-full transition-all duration-700 shadow-[0_0_8px_rgba(255,255,255,0.5)]"
                style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Badges collection */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t('achievements')}</h2>
          <span className="text-xs text-white/25">{unlockedCount}/{visibleCount}</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {BADGES.map(badge => {
            const isGreen  = (badge as any).color === 'green';
            const isBlue   = (badge as any).color === 'blue';
            const isSecret = badge.secret;

            if (isSecret && !badge.unlocked) return null;

            return (
              <div key={badge.id} className={`relative bg-white/3 border rounded-2xl p-3.5 flex flex-col gap-2 transition-all duration-300 ${
                badge.unlocked
                  ? isSecret  ? 'border-yellow-400/40 bg-yellow-400/5 shadow-[0_0_14px_rgba(250,204,21,0.18)]'
                  : isGreen   ? 'border-green-400/35 bg-green-400/4 shadow-[0_0_10px_rgba(74,222,128,0.12)]'
                  : isBlue    ? 'border-blue-400/35 bg-blue-400/4 shadow-[0_0_10px_rgba(96,165,250,0.12)]'
                  : 'border-primary/35 bg-primary/5 shadow-[0_0_10px_rgba(139,92,246,0.12)]'
                  : 'border-white/6 opacity-40 grayscale'
              }`}>
                {isSecret && badge.unlocked && (
                  <span className="absolute top-2 right-2 text-[8px] font-bold text-yellow-400 bg-yellow-400/15 px-1.5 py-0.5 rounded-full border border-yellow-400/20 tracking-wide">SECRET</span>
                )}
                <div className={`p-2 rounded-xl w-fit ${
                  badge.unlocked
                    ? isSecret ? 'bg-yellow-400/20 text-yellow-400'
                    : isGreen  ? 'bg-green-400/20 text-green-400'
                    : isBlue   ? 'bg-blue-400/20 text-blue-400'
                    : 'bg-primary/20 text-primary'
                    : 'bg-white/6 text-white/30'
                }`}>
                  <badge.icon className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-xs leading-tight">{badge.name}</h3>
                  <p className="text-white/35 text-[10px] leading-snug mt-0.5">{badge.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
