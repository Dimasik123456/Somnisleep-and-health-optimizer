import { useEffect, useState, useMemo, useRef } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/hooks/useLanguage';
import { Moonagotchi, type MoonSkin, type MoonFace } from '@/components/Moonagotchi';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format, subDays, parseISO } from 'date-fns';
import { Loader2, Zap, Brain, Coffee, Smartphone, Award, TrendingUp, Sparkles, Send, AlertCircle } from 'lucide-react';
import { getSleepLogs, parseSleepHours, apiFetch } from '@/lib/api';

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

  // AI chat state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const skin = (profile?.current_skin as MoonSkin) ?? 'default';
  const face = (profile?.current_face as MoonFace) ?? 'default';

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
    const seen = new Set<string>();
    const chartData = [...logs].reverse().filter(log => {
      if (seen.has(log.date)) return false;
      seen.add(log.date);
      return true;
    }).reverse().map(log => ({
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

  async function handleAskAI() {
    if (!aiPrompt.trim() || aiLoading) return;
    setAiLoading(true);
    setAiError('');
    setAiResponse('');
    try {
      const body: Record<string, unknown> = { prompt: aiPrompt.trim() };
      if (logs.length) {
        body.context = {
          avgSleep,
          avgQuality,
          streak,
          latestMood: latestLog?.mood,
          latestStress: latestLog?.stress,
        };
      }
      const data = await apiFetch<{ response: string }>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setAiResponse(data.response);
      setAiPrompt('');
      if (textareaRef.current) textareaRef.current.style.height = 'auto';
    } catch (e: any) {
      setAiError(e?.status === 429 ? t('aiQuotaError') : t('aiError'));
    } finally {
      setAiLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleAskAI();
    }
  }

  function autoResize(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setAiPrompt(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  }

  if (loading) {
    return <div className="flex justify-center items-center pt-20"><Loader2 className="animate-spin text-primary w-8 h-8" /></div>;
  }

  const grade = calcGrade(avgSleep, avgQuality);

  return (
    <div className="pb-4 px-4 space-y-4 animate-in fade-in duration-500 pt-4" data-testid="page-dashboard">

      {/* Moonagotchi hero */}
      <div className="flex flex-col items-center pt-1">
        <Moonagotchi sleepHours={avgSleep || 7} equippedAccessories={profile?.accessories || []} skin={skin} face={face} size="lg" />
        <h2 className="text-base font-semibold mt-3 text-white/70">
          {profile?.username ? `${profile.username}'s ${t('yourMoon')}` : t('yourMoon')}
        </h2>
      </div>

      {/* Streak + Avg + Grade row */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-white/4 border border-white/8 rounded-2xl p-3.5 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] text-white/40 uppercase tracking-wide mb-1">{t('streak')}</span>
          <div className="flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-yellow-400" />
            <span className="text-2xl font-bold text-white">{streak}</span>
          </div>
          <span className="text-[9px] text-white/25 mt-0.5">{t('days')}</span>
        </div>

        <div className="bg-white/4 border border-white/8 rounded-2xl p-3.5 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] text-white/40 uppercase tracking-wide mb-1">{t('avgSleep')}</span>
          <div className="flex items-end gap-0.5 leading-none">
            <span className="text-2xl font-bold text-primary">{avgSleep.toFixed(1)}</span>
            <span className="text-xs text-white/40 mb-0.5">h</span>
          </div>
          <span className="text-[9px] text-white/25 mt-0.5">{t('hours')}</span>
        </div>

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

      {/* ✨ Ask AI Somni */}
      <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-900/20 via-purple-900/10 to-indigo-900/20 backdrop-blur-sm p-4 shadow-[0_0_30px_rgba(139,92,246,0.08)]">
        {/* Header */}
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-xl bg-violet-500/20 flex items-center justify-center border border-violet-500/25">
            <Sparkles className="w-3.5 h-3.5 text-violet-300" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white/90">{t('aiSomni')}</h3>
            <p className="text-[10px] text-white/35 leading-none mt-0.5">Gemini · Secure</p>
          </div>
        </div>

        {/* Input area */}
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={aiPrompt}
            onChange={autoResize}
            onKeyDown={handleKeyDown}
            placeholder={t('aiPlaceholder')}
            disabled={aiLoading}
            maxLength={500}
            rows={2}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-3 pr-12 text-sm text-white/90 placeholder:text-white/25 resize-none focus:outline-none focus:border-violet-500/40 focus:bg-white/7 transition-all duration-200 leading-relaxed disabled:opacity-50"
            style={{ minHeight: '64px' }}
          />
          <button
            onClick={handleAskAI}
            disabled={!aiPrompt.trim() || aiLoading}
            className="absolute right-2.5 bottom-2.5 w-8 h-8 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all duration-200 active:scale-95 shadow-[0_0_12px_rgba(139,92,246,0.4)]"
            aria-label={t('aiAsk')}
          >
            {aiLoading
              ? <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
              : <Send className="w-3.5 h-3.5 text-white" />
            }
          </button>
        </div>

        {/* Character counter */}
        {aiPrompt.length > 350 && (
          <p className="text-[10px] text-white/25 text-right mt-1">{aiPrompt.length}/500</p>
        )}

        {/* Loading shimmer */}
        {aiLoading && (
          <div className="mt-3 space-y-2 animate-pulse">
            <div className="h-3 bg-white/8 rounded-full w-full" />
            <div className="h-3 bg-white/8 rounded-full w-5/6" />
            <div className="h-3 bg-white/8 rounded-full w-4/6" />
          </div>
        )}

        {/* Error state */}
        {aiError && !aiLoading && (
          <div className="mt-3 flex items-start gap-2 bg-red-500/10 border border-red-500/20 rounded-xl p-3">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <p className="text-xs text-red-300/90">{aiError}</p>
          </div>
        )}

        {/* AI Response */}
        {aiResponse && !aiLoading && (
          <div className="mt-3 animate-in fade-in slide-in-from-bottom-2 duration-400">
            <div className="bg-white/4 border border-violet-500/15 rounded-xl p-3.5">
              <div className="flex items-center gap-1.5 mb-2">
                <Sparkles className="w-3 h-3 text-violet-400" />
                <span className="text-[10px] font-medium text-violet-300/80 uppercase tracking-wider">Somni AI</span>
              </div>
              <p className="text-sm text-white/80 leading-relaxed whitespace-pre-wrap">{aiResponse}</p>
            </div>
            <p className="text-[10px] text-white/20 mt-2 text-center leading-relaxed px-2">
              {t('aiDisclaimer')}
            </p>
          </div>
        )}

        {/* Empty state hint (no response yet, not loading) */}
        {!aiResponse && !aiLoading && !aiError && (
          <p className="text-[11px] text-white/25 mt-2.5 leading-relaxed">{t('aiEmpty')}</p>
        )}
      </div>

    </div>
  );
}
