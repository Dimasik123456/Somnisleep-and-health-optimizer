import { useState } from 'react';
import { useLocation } from 'wouter';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/hooks/useLanguage';
import { Moonagotchi, type MoonSkin, type MoonFace } from '@/components/Moonagotchi';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { Minus, Plus, Moon, Clock, Droplets, Coffee, Monitor, Sparkles, Lock, Loader2, AlertCircle } from 'lucide-react';
import { createSleepLog, updateProfile, apiFetch } from '@/lib/api';

const MOODS = [
  { value: 'Amazing', emoji: '🤩', color: 'text-yellow-400', bg: 'bg-yellow-400/20 border-yellow-400/50' },
  { value: 'Good',    emoji: '😊', color: 'text-green-400',  bg: 'bg-green-400/20 border-green-400/50'  },
  { value: 'Okay',    emoji: '😐', color: 'text-blue-300',   bg: 'bg-blue-300/15 border-blue-300/40'    },
  { value: 'Bad',     emoji: '😔', color: 'text-orange-400', bg: 'bg-orange-400/15 border-orange-400/40'},
  { value: 'Terrible',emoji: '😫', color: 'text-red-400',    bg: 'bg-red-400/15 border-red-400/40'      },
];

function qualityEmoji(q: number) {
  if (q >= 9) return '⭐';
  if (q >= 7) return '😊';
  if (q >= 5) return '😐';
  if (q >= 3) return '😴';
  return '💤';
}

function stressEmoji(s: number) {
  if (s === 1) return '😌';
  if (s === 2) return '🙂';
  if (s === 3) return '😐';
  if (s === 4) return '😟';
  return '😤';
}

function SliderRow({
  label, value, min, max, step, onChange,
  suffix, emoji, color,
}: {
  label: string; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void; suffix?: string; emoji?: string; color?: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-white/60">{label}</span>
        <div className="flex items-center gap-1.5">
          {emoji && <span className="text-base">{emoji}</span>}
          <span className={`text-base font-bold ${color ?? 'text-primary'}`}>
            {value}{suffix}
          </span>
        </div>
      </div>
      <div className="relative h-5 flex items-center">
        <div className="absolute inset-y-0 flex items-center w-full">
          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-primary/70 rounded-full" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <input
          type="range" min={min} max={max} step={step} value={value}
          onChange={e => onChange(Number(e.target.value))}
          className="absolute w-full opacity-0 h-full cursor-pointer z-10"
        />
        <div
          className="absolute w-4 h-4 rounded-full bg-primary border-2 border-white shadow-[0_0_8px_rgba(139,92,246,0.6)] pointer-events-none transition-all"
          style={{ left: `calc(${pct}% - 8px)` }}
        />
      </div>
    </div>
  );
}

export default function LogPage() {
  const { profile, refreshProfile } = useApp();
  const { t, language } = useLanguage();
  const [, setLocation] = useLocation();

  const [date, setDate]           = useState(format(new Date(), 'yyyy-MM-dd'));
  const [sleepHours, setSleepHours] = useState(7.5);
  const [bedtime, setBedtime]     = useState('22:30');
  const [wakeups, setWakeups]     = useState(0);
  const [quality, setQuality]     = useState(7);
  const [mood, setMood]           = useState('Good');
  const [stress, setStress]       = useState(3);
  const [water, setWater]         = useState(2000);
  const [coffees, setCoffees]     = useState(1);
  const [screenTime, setScreenTime] = useState(30);
  const [notes, setNotes]         = useState('');
  const [saving, setSaving]       = useState(false);

  // Pre-sleep AI analysis
  const [aiAnalysis, setAiAnalysis]   = useState('');
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiAnalysisErr, setAiAnalysisErr] = useState('');

  const skin = (profile?.current_skin as MoonSkin) ?? 'default';
  const face = (profile?.current_face as MoonFace) ?? 'default';
  const userLevel = profile?.level ?? 1;
  const hasPreSleepPerk = userLevel >= 5;

  async function handlePreSleepAnalysis() {
    if (aiAnalyzing) return;
    setAiAnalyzing(true);
    setAiAnalysisErr('');
    setAiAnalysis('');
    try {
      const prompt =
        `Based on my current stats for tonight, give me a brief pre-sleep bed readiness analysis and 2-3 actionable tips to improve my sleep tonight: ` +
        `I plan to sleep ${sleepHours}h, going to bed at ${bedtime}. ` +
        `Stress level: ${stress}/5. Coffees today: ${coffees}. ` +
        `Screen time today: ${screenTime} min. Water intake: ${water} ml. ` +
        `Mood: ${mood}. Wakeups expected context: quality target ${quality}/10.`;

      const data = await apiFetch<{ response: string }>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ prompt }),
      });
      setAiAnalysis(data.response);
    } catch (e: any) {
      setAiAnalysisErr(e?.status === 429 ? t('aiQuotaError') : t('aiError'));
    } finally {
      setAiAnalyzing(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createSleepLog({
        date, sleep_hours: sleepHours, bedtime, wakeups, quality, mood,
        stress, water_ml: water, coffees, screen_time_min: screenTime,
        notes: notes || undefined,
      });

      if (profile) {
        const rewardKey = `somni_sleep_reward_${date}`;
        const alreadyRewarded = localStorage.getItem(rewardKey) === 'true';

        let earnedXp = 50;
        let earnedCoins = 5;
        if (sleepHours >= 7)  { earnedXp += 20; }
        if (quality >= 8)     { earnedXp += 10; earnedCoins += 10; }
        if (water >= 2000)    { earnedXp += 10; }

        if (alreadyRewarded) {
          earnedXp = 0;
          earnedCoins = 0;
        }

        const totalXp = profile.xp + earnedXp;
        const newLevel = Math.floor(totalXp / 500) + 1;
        const levelUpCoins = newLevel > profile.level ? 50 : 0;
        const totalCoins = profile.moon_coins + earnedCoins + levelUpCoins;

        try {
          await updateProfile({ xp: totalXp, level: newLevel, moon_coins: totalCoins });
          await refreshProfile();
          localStorage.setItem(rewardKey, 'true');
          toast({
            title: t('success'),
            description: earnedXp > 0
              ? `+${earnedXp} XP  +${earnedCoins} 🪙${levelUpCoins > 0 ? `  🎉 Level Up! +${levelUpCoins} 🪙` : ''}`
              : (language === 'ua' ? '✓ Запис оновлено' : '✓ Log updated'),
          });
        } catch {
          toast({ title: t('success'), description: 'Sleep logged!' });
        }
      } else {
        toast({ title: t('success'), description: 'Sleep logged!' });
      }

      setLocation('/dashboard');
    } catch (error: any) {
      const msg = error.message || 'Failed to save log';
      const isDuplicate = msg.includes('already have a sleep log') || error.status === 409;
      const isFuture = msg.includes('future dates') || error.status === 400;
      toast({
        title: t('error'),
        description: isDuplicate
          ? (language === 'ua' ? '⚠️ Ти вже зберіг запис за цей день!' : '⚠️ You already logged sleep for this date!')
          : isFuture
          ? (language === 'ua' ? '⚠️ Не можна додавати записи на майбутні дати!' : '⚠️ Cannot log sleep for future dates!')
          : msg,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const selectedMood = MOODS.find(m => m.value === mood) ?? MOODS[1];

  return (
    <div className="pb-4 animate-in fade-in duration-500" data-testid="page-log">

      {/* Hero — moon + big hours display */}
      <div className="flex flex-col items-center pt-4 pb-3 relative">
        <Moonagotchi sleepHours={sleepHours} equippedAccessories={profile?.accessories ?? []} skin={skin} face={face} size="md" />
        <div className="mt-3 text-center">
          <div className="text-5xl font-bold text-white tracking-tight leading-none">
            {sleepHours}<span className="text-2xl text-white/50 font-medium ml-1">h</span>
          </div>
          <p className="text-xs text-white/35 mt-1">{t('sleepHours')}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="px-4 space-y-3">

        {/* Date / Bedtime strip */}
        <div className="bg-white/4 border border-white/8 rounded-2xl p-3 flex gap-3">
          <div className="flex-1 space-y-1">
            <label className="text-[10px] font-medium text-white/40 uppercase tracking-wider flex items-center gap-1">
              <Moon className="w-2.5 h-2.5" />{t('date')}
            </label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)}
              max={format(new Date(), 'yyyy-MM-dd')}
              className="w-full bg-transparent text-white text-sm font-semibold focus:outline-none [color-scheme:dark]" />
          </div>
          <div className="w-px bg-white/8" />
          <div className="flex-1 space-y-1">
            <label className="text-[10px] font-medium text-white/40 uppercase tracking-wider flex items-center gap-1">
              <Clock className="w-2.5 h-2.5" />{t('bedtime')}
            </label>
            <input type="time" value={bedtime} onChange={e => setBedtime(e.target.value)}
              className="w-full bg-transparent text-white text-lg font-bold focus:outline-none [color-scheme:dark]" />
          </div>
        </div>

        {/* Sleep hours slider */}
        <div className="bg-white/4 border border-white/8 rounded-2xl p-4">
          <SliderRow
            label={t('sleepHours')} value={sleepHours} min={0.5} max={12} step={0.5}
            onChange={setSleepHours} suffix="h"
            emoji={sleepHours >= 8 ? '⭐' : sleepHours >= 6 ? '🌙' : '😴'}
            color="text-primary"
          />
        </div>

        {/* Quality + Stress */}
        <div className="bg-white/4 border border-white/8 rounded-2xl p-4 space-y-4">
          <SliderRow
            label={t('sleepQuality')} value={quality} min={1} max={10} step={1}
            onChange={setQuality} suffix="/10"
            emoji={qualityEmoji(quality)} color="text-violet-300"
          />
          <div className="w-full h-px bg-white/6" />
          <SliderRow
            label={t('stress')} value={stress} min={1} max={5} step={1}
            onChange={setStress} suffix="/5"
            emoji={stressEmoji(stress)} color="text-rose-300"
          />
        </div>

        {/* Mood emoji picker */}
        <div className="bg-white/4 border border-white/8 rounded-2xl p-4">
          <p className="text-xs font-medium text-white/40 mb-3 uppercase tracking-wider">{t('mood')}</p>
          <div className="flex gap-2">
            {MOODS.map(m => (
              <button key={m.value} type="button" onClick={() => setMood(m.value)}
                className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-xl border transition-all text-lg ${mood === m.value ? `${m.bg}` : 'border-white/8 bg-white/3 hover:bg-white/8'}`}>
                {m.emoji}
                {mood === m.value && (
                  <span className={`text-[9px] font-semibold ${m.color}`}>{m.value}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Wakeups + Coffees */}
        <div className="bg-white/4 border border-white/8 rounded-2xl p-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium text-white/40 mb-2.5 uppercase tracking-wider">{t('wakeups')}</p>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setWakeups(Math.max(0, wakeups - 1))}
                  className="w-8 h-8 rounded-lg bg-white/6 hover:bg-white/12 border border-white/8 text-white font-bold transition-all active:scale-90">−</button>
                <span className="flex-1 text-center text-xl font-bold text-white">{wakeups}</span>
                <button type="button" onClick={() => setWakeups(Math.min(10, wakeups + 1))}
                  className="w-8 h-8 rounded-lg bg-white/6 hover:bg-white/12 border border-white/8 text-white font-bold transition-all active:scale-90">+</button>
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-white/40 mb-2.5 uppercase tracking-wider flex items-center gap-1">
                <Coffee className="w-2.5 h-2.5" />{t('coffees')}
              </p>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setCoffees(Math.max(0, coffees - 1))}
                  className="w-8 h-8 rounded-lg bg-white/6 hover:bg-white/12 border border-white/8 text-white font-bold transition-all active:scale-90">−</button>
                <span className="flex-1 text-center text-xl font-bold text-white">{coffees} <span className="text-base">☕</span></span>
                <button type="button" onClick={() => setCoffees(Math.min(10, coffees + 1))}
                  className="w-8 h-8 rounded-lg bg-white/6 hover:bg-white/12 border border-white/8 text-white font-bold transition-all active:scale-90">+</button>
              </div>
            </div>
          </div>
        </div>

        {/* Water + Screen */}
        <div className="bg-white/4 border border-white/8 rounded-2xl p-4 space-y-4">
          <SliderRow
            label={t('waterIntake')} value={water} min={0} max={4000} step={250}
            onChange={setWater} suffix=" ml"
            emoji={water >= 2000 ? '💧' : '🫗'} color="text-sky-300"
          />
          <div className="w-full h-px bg-white/6" />
          <SliderRow
            label={t('screenTime')} value={screenTime} min={0} max={180} step={5}
            onChange={setScreenTime} suffix={` ${t('minutes')}`}
            emoji={screenTime <= 30 ? '📵' : screenTime <= 60 ? '📱' : '📺'} color="text-purple-300"
          />
        </div>

        {/* Notes */}
        <div className="bg-white/4 border border-white/8 rounded-2xl p-4">
          <p className="text-xs font-medium text-white/40 mb-2 uppercase tracking-wider">{t('notes')}</p>
          <Textarea value={notes} onChange={e => setNotes(e.target.value)}
            className="bg-white/3 border-white/10 text-white placeholder:text-white/20 resize-none rounded-xl text-sm"
            rows={2} placeholder="Optional notes..." />
        </div>

        {/* ✨ Pre-Sleep Analysis (Level 5 perk) */}
        {hasPreSleepPerk ? (
          <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-indigo-900/20 via-violet-900/10 to-purple-900/20 backdrop-blur-sm p-4 shadow-[0_0_24px_rgba(99,102,241,0.08)]">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white/90">{t('preSleepAnalysis')}</h3>
                  <p className="text-[10px] text-indigo-400/70 leading-none mt-0.5">Lv.5 · Gemini AI</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handlePreSleepAnalysis}
                disabled={aiAnalyzing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold transition-all active:scale-95 shadow-[0_0_12px_rgba(99,102,241,0.35)]"
              >
                {aiAnalyzing
                  ? <><Loader2 className="w-3 h-3 animate-spin" />{t('preSleepLoading')}</>
                  : <><Sparkles className="w-3 h-3" />{t('preSleepAnalyzeBtn')}</>
                }
              </button>
            </div>

            {/* Loading shimmer */}
            {aiAnalyzing && (
              <div className="space-y-2 animate-pulse mt-1">
                <div className="h-3 bg-white/8 rounded-full w-full" />
                <div className="h-3 bg-white/8 rounded-full w-5/6" />
                <div className="h-3 bg-white/8 rounded-full w-4/6" />
              </div>
            )}

            {/* Error */}
            {aiAnalysisErr && !aiAnalyzing && (
              <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/20 rounded-xl p-3 mt-1">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <p className="text-xs text-red-300/90">{aiAnalysisErr}</p>
              </div>
            )}

            {/* Analysis result */}
            {aiAnalysis && !aiAnalyzing && (
              <div className="animate-in fade-in slide-in-from-bottom-2 duration-400 mt-1">
                <div className="bg-white/4 border border-indigo-500/15 rounded-xl p-3.5">
                  <p className="text-sm text-white/80 leading-relaxed whitespace-pre-wrap">{aiAnalysis}</p>
                </div>
                <p className="text-[10px] text-white/20 mt-2 text-center">{t('aiDisclaimer')}</p>
              </div>
            )}

            {/* Empty hint */}
            {!aiAnalysis && !aiAnalyzing && !aiAnalysisErr && (
              <p className="text-[11px] text-white/30 leading-relaxed">{t('preSleepHint')}</p>
            )}
          </div>
        ) : (
          /* Locked state for level < 5 */
          <div className="rounded-2xl border border-white/8 bg-white/3 p-4 flex items-center gap-3 opacity-60">
            <div className="w-9 h-9 rounded-xl bg-white/6 border border-white/10 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-white/40" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white/50">{t('preSleepAnalysis')}</p>
              <p className="text-[11px] text-white/30 mt-0.5">{t('preSleepLevel')}</p>
            </div>
            <div className="ml-auto text-right">
              <span className="text-xs font-bold text-white/25">Lv.{userLevel}</span>
              <span className="text-[10px] text-white/20 block">/ 5</span>
            </div>
          </div>
        )}

        {/* Submit */}
        <Button type="submit" disabled={saving}
          className="w-full h-13 text-base font-bold bg-primary hover:bg-primary/85 text-white rounded-2xl shadow-[0_0_24px_rgba(139,92,246,0.45)] transition-all active:scale-95 active:shadow-none">
          {saving
            ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin inline-block" />{t('loading')}</span>
            : <span className="flex items-center gap-2">🌙 {t('submitLog')}</span>}
        </Button>

      </form>
    </div>
  );
}
