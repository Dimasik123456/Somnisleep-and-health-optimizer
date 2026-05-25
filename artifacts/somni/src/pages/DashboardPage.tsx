import { useEffect, useState, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/hooks/useLanguage';
import { Moonagotchi, type MoonSkin } from '@/components/Moonagotchi';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format, subDays, parseISO } from 'date-fns';
import { Loader2, Zap, Brain, Coffee, Smartphone, Award, TrendingUp } from 'lucide-react';
import { getSleepLogs, parseSleepHours } from '@/lib/api';

function calcGrade(avgHours: number, avgQuality: number): { letter: string; color: string; glow: string; desc: string } {
  const score = (Math.min(avgHours, 9) / 9) * 50 + (avgQuality / 10) * 50;
  if (score >= 88) return { letter: 'A',  color: 'text-emerald-400', glow: 'shadow-[0_0_20px_rgba(52,211,153,0.4)]',  desc: 'Excellent!' };
  if (score >= 78) return { letter: 'B+', color: 'text-green-400',   glow: 'shadow-[0_0_20px_rgba(74,222,128,0.35)]', desc: 'Great sleep' };
  if (score >= 68) return { letter: 'B',  color: 'text-blue-300',    glow: 'shadow-[0_0_20px_rgba(147,197,253,0.35)]', desc: 'Good sleep' };
  if (score >= 55) return { letter: 'C',  color: 'text-yellow-400',  glow: 'shadow-[0_0_16px_rgba(250,204,21,0.3)]',  desc: 'Could improve' };
  if (score >= 42) return { letter: 'D',  color: 'text-orange-400',  glow: 'shadow-[0_0_16px_rgba(251,146,60,0.3)]',  desc: 'Needs work' };
  return           { letter: 'F',  color: 'text-red-400',    glow: 'shadow-[0_0_16px_rgba(248,113,113,0.3)]',  desc: 'Rest up!' };
}

export default function DashboardPage() {
  const { profile } = useApp();
  const { t, language } = useLanguage();
  const [logs, setLogs] = useState<Awaited<ReturnType<typeof getSleepLogs>>>([]);
  const [loading, setLoading] = useState(true);

  const skin = (profile?.current_skin as MoonSkin) ?? 'default';

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const sevenDaysAgo = format(subDays(new Date(), 7), 'yyyy-MM-dd');
        const data = await getSleepLogs(sevenDaysAgo);
        setLogs(data);
      } catch (e) {
        console.error('Failed to fetch logs:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  const { streak, avgSleep, avgQuality, latestLog, chartData } = useMemo(() => {
    if (!logs.length) return { streak: 0, avgSleep: 0, avgQuality: 5, latestLog: null, chartData: [] };
    const streak = logs.length;
    const avgSleep = logs.reduce((sum, log) => sum + parseSleepHours(log), 0) / logs.length;
    const avgQuality = logs.reduce((sum, log) => sum + log.quality, 0) / logs.length;
    const latestLog = logs[logs.length - 1];
    const chartData = logs.map(log => ({
      date: format(parseISO(log.date), 'MMM d'),
      hours: parseSleepHours(log),
      quality: log.quality,
    }));
    return { streak, avgSleep, avgQuality, latestLog, chartData };
  }, [logs]);

  const tips = useMemo(() => {
    if (!latestLog) return [{ icon: Brain, text: "Log your first sleep to get personalized tips." }];
    const generated: { icon: any; text: string }[] = [];
    if (avgSleep > 0 && avgSleep < 7) generated.push({ icon: Brain, text: language === 'ua' ? 'Ти спиш менше 7 годин. Спробуй лягати на 30 хв раніше.' : "You're averaging less than 7 hours. Try to get to bed 30 mins earlier." });
    if (latestLog.quality < 6) generated.push({ icon: Zap, text: language === 'ua' ? 'Низька якість сну. Спробуй дихання 4-7-8 у вкладці Релакс.' : "Your recent sleep quality is low. Try the Relax breathing exercise." });
    if (latestLog.coffees >= 3) generated.push({ icon: Coffee, text: language === 'ua' ? 'Забагато кофеїну. Зупиняйся о 14:00.' : "High caffeine may be affecting your sleep. Try stopping by 2 PM." });
    if (latestLog.screen_time_min >= 60) generated.push({ icon: Smartphone, text: language === 'ua' ? 'Менше екранів перед сном — краще засинання.' : "Reducing screen time before bed can help you fall asleep faster." });
    if (streak >= 7) generated.push({ icon: Award, text: language === 'ua' ? '🎉 7 днів поспіль! Так тримати!' : "Amazing! You've logged 7 days in a row!" });
    if (generated.length === 0) generated.push({ icon: TrendingUp, text: language === 'ua' ? '🌟 Чудовий режим сну! Продовжуй у тому ж дусі.' : "🌟 Your sleep habits look great! Keep it up." });
    return generated;
  }, [latestLog, avgSleep, streak, language]);

  if (loading) {
    return <div className="flex justify-center items-center pt-20"><Loader2 className="animate-spin text-primary w-8 h-8" /></div>;
  }

  const grade = calcGrade(avgSleep, avgQuality);

  return (
    <div className="pb-4 px-4 space-y-4 animate-in fade-in duration-500 pt-4" data-testid="page-dashboard">

      {/* Moonagotchi hero */}
      <div className="flex flex-col items-center pt-1">
        <Moonagotchi sleepHours={avgSleep || 7} equippedAccessories={profile?.accessories || []} skin={skin} size="lg" />
        <h2 className="text-base font-semibold mt-3 text-white/70">
          {profile?.username ? `${profile.username}'s ${t('yourMoon')}` : t('yourMoon')}
        </h2>
      </div>

      {/* Streak + Avg + Grade row */}
      <div className="grid grid-cols-3 gap-2.5">
        {/* Streak */}
        <div className="bg-white/4 border border-white/8 rounded-2xl p-3.5 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] text-white/40 uppercase tracking-wide mb-1">{t('streak')}</span>
          <div className="flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-yellow-400" />
            <span className="text-2xl font-bold text-white">{streak}</span>
          </div>
          <span className="text-[9px] text-white/25 mt-0.5">{t('days')}</span>
        </div>

        {/* Avg sleep */}
        <div className="bg-white/4 border border-white/8 rounded-2xl p-3.5 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] text-white/40 uppercase tracking-wide mb-1">{t('avgSleep')}</span>
          <div className="flex items-end gap-0.5 leading-none">
            <span className="text-2xl font-bold text-primary">{avgSleep.toFixed(1)}</span>
            <span className="text-xs text-white/40 mb-0.5">h</span>
          </div>
          <span className="text-[9px] text-white/25 mt-0.5">{t('hours')}</span>
        </div>

        {/* Sleep grade */}
        <div className={`bg-white/4 border border-white/8 rounded-2xl p-3.5 flex flex-col items-center justify-center text-center ${logs.length ? grade.glow : ''}`}>
          <span className="text-[10px] text-white/40 uppercase tracking-wide mb-1">
            {language === 'ua' ? 'Оцінка' : 'Grade'}
          </span>
          <span className={`text-2xl font-bold ${logs.length ? grade.color : 'text-white/30'}`}>
            {logs.length ? grade.letter : '—'}
          </span>
          <span className={`text-[9px] mt-0.5 ${logs.length ? grade.color + '/70' : 'text-white/25'}`}>
            {logs.length ? grade.desc : 'No data'}
          </span>
        </div>
      </div>

      {/* Last night snapshot */}
      {latestLog && (
        <div className="bg-white/4 border border-white/8 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider">
              {language === 'ua' ? 'Минула ніч' : 'Last night'}
            </h3>
            <span className="text-[10px] text-white/30">{format(parseISO(latestLog.date), 'MMM d')}</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: language === 'ua' ? 'Сон' : 'Sleep',    value: `${parseSleepHours(latestLog).toFixed(1)}h`, color: 'text-primary' },
              { label: language === 'ua' ? 'Якість' : 'Quality', value: `${latestLog.quality}/10`,  color: 'text-violet-300' },
              { label: language === 'ua' ? 'Стрес' : 'Stress',  value: `${latestLog.stress}/5`,     color: 'text-rose-300' },
              { label: language === 'ua' ? 'Вода' : 'Water',    value: `${(latestLog.water_ml/1000).toFixed(1)}L`, color: 'text-sky-300' },
            ].map((s, i) => (
              <div key={i} className="flex flex-col items-center text-center bg-white/3 rounded-xl py-2">
                <span className={`text-sm font-bold ${s.color}`}>{s.value}</span>
                <span className="text-[9px] text-white/30 mt-0.5">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7-day chart */}
      <div className="bg-white/4 border border-white/8 rounded-2xl p-4">
        <h3 className="text-xs font-semibold mb-3 text-white/50 uppercase tracking-wider">{t('last7Days')}</h3>
        <div className="h-[160px] w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 4, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="hsl(258 75% 60%)" stopOpacity={0.6} />
                    <stop offset="95%" stopColor="hsl(258 75% 60%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="rgba(255,255,255,0.15)" fontSize={9} tickLine={false} axisLine={false} />
                <YAxis stroke="rgba(255,255,255,0.15)" fontSize={9} tickLine={false} axisLine={false} domain={[0, 12]} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'rgba(8,10,24,0.95)', border: '1px solid rgba(139,92,246,0.25)', borderRadius: '12px', color: 'white', fontSize: 11 }}
                  itemStyle={{ color: 'hsl(258 75% 70%)' }}
                />
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <Area type="monotone" dataKey="hours" stroke="hsl(258 75% 60%)" strokeWidth={2} fillOpacity={1} fill="url(#colorHours)"
                  dot={{ fill: 'hsl(258 75% 65%)', r: 3, strokeWidth: 0 }} name={language === 'ua' ? 'Годин' : 'Hours'} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-white/25 text-sm">{t('noDataYet')}</div>
          )}
        </div>
      </div>

      {/* Smart tips */}
      <div className="bg-white/4 border border-white/8 rounded-2xl p-4">
        <h3 className="text-xs font-semibold mb-3 text-white/50 flex items-center gap-2 uppercase tracking-wider">
          <Brain className="w-3.5 h-3.5 text-primary" />
          {t('smartTips')}
        </h3>
        <div className="space-y-2">
          {tips.map((tip, i) => (
            <div key={i} className="flex gap-3 items-start bg-white/3 p-3 rounded-xl border border-white/5">
              <tip.icon className="w-4 h-4 text-primary/70 shrink-0 mt-0.5" />
              <p className="text-xs text-white/70 leading-relaxed">{tip.text}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
