import { useEffect, useState, useMemo } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { useApp } from '@/contexts/AppContext';
import { Droplets, Coffee, Smartphone, TrendingUp, TrendingDown, Save, Candy, Wine, Loader2, CheckCircle2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from 'recharts';
import { format, subDays, parseISO } from 'date-fns';
import { getNutritionLogs, createNutritionLog, type NutritionLog, updateProfile } from '@/lib/api';
import { toast } from '@/hooks/use-toast';

const NUTRITION_COIN_KEY = 'somni_nutrition_log_';

export default function NutritionPage() {
  const { t, language } = useLanguage();
  const { profile, refreshProfile } = useApp();
  const [tab, setTab] = useState<'log' | 'stats'>('log');
  const [logs, setLogs] = useState<NutritionLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Form state
  const today = format(new Date(), 'yyyy-MM-dd');
  const [waterMl, setWaterMl] = useState(2000);
  const [coffees, setCoffees] = useState(0);
  const [sweetsBeforeBed, setSweetsBeforeBed] = useState(false);
  const [alcoholBeforeBed, setAlcoholBeforeBed] = useState(false);
  const [notes, setNotes] = useState('');

  const todayKey = NUTRITION_COIN_KEY + today;

  const fetchLogs = async () => {
    try {
      const data = await getNutritionLogs();
      setLogs(data);
    } catch (e) {
      console.error('Failed to fetch nutrition logs:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLogs(); }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await createNutritionLog({
        date: today,
        water_ml: waterMl,
        coffees,
        sweets_before_bed: sweetsBeforeBed,
        alcohol_before_bed: alcoholBeforeBed,
        notes: notes.trim() || undefined,
      });
      // First nutrition log today → award 25 coins if not already awarded
      if (localStorage.getItem(todayKey) !== 'true' && profile) {
        try {
          await updateProfile({ moon_coins: profile.moon_coins + 25 });
          await refreshProfile();
          localStorage.setItem(todayKey, 'true');
          toast({ title: '🪙 +25 Moon Coins!', description: language === 'ua' ? 'За запис харчування!' : 'For logging your nutrition!', duration: 2500 });
        } catch { /* non-critical */ }
      }
      await fetchLogs();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      toast({ title: t('success'), description: language === 'ua' ? 'Харчування збережено!' : 'Nutrition logged!' });
    } catch (e: any) {
      toast({ title: t('error'), description: e.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  // Stats computed from nutrition_logs
  const stats = useMemo(() => {
    if (!logs.length) return null;
    const recent = logs.slice(0, 7);
    const avgWater = recent.reduce((s, l) => s + (l.water_ml || 0), 0) / recent.length;
    const avgCoffee = recent.reduce((s, l) => s + (l.coffees || 0), 0) / recent.length;
    const chartData = recent.slice().reverse().map(l => ({
      date: format(parseISO(l.date), 'MMM d'),
      water: Math.round((l.water_ml || 0) / 100) / 10,
      coffee: l.coffees || 0,
    }));
    return { avgWater, avgCoffee, chartData };
  }, [logs]);

  const waterOk = (stats?.avgWater ?? 0) >= 2000;
  const coffeeOk = (stats?.avgCoffee ?? 0) <= 2;

  // Toggle button helper
  const ToggleBtn = ({ label, active, onToggle, color }: { label: string; active: boolean; onToggle: () => void; color: string }) => (
    <button type="button" onClick={onToggle}
      className={`flex-1 py-2.5 rounded-xl text-xs font-semibold border transition-all active:scale-95 ${active ? `${color} text-white` : 'bg-white/5 border-white/10 text-white/50'}`}>
      {active ? '✓ ' : ''}{label}
    </button>
  );

  return (
    <div className="pb-4 px-4 pt-4 animate-in fade-in duration-500" data-testid="page-nutrition">

      {/* Tab switcher */}
      <div className="flex gap-2 mb-5 bg-white/5 rounded-2xl p-1 border border-white/8">
        {(['log', 'stats'] as const).map(tabId => (
          <button key={tabId} onClick={() => setTab(tabId)}
            className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all ${tab === tabId ? 'bg-primary text-white shadow-[0_0_12px_rgba(139,92,246,0.35)]' : 'text-white/50 hover:text-white/80'}`}>
            {tabId === 'log'
              ? (language === 'ua' ? '📝 Записати' : '📝 Log')
              : (language === 'ua' ? '📊 Статистика' : '📊 Stats')}
          </button>
        ))}
      </div>

      {/* ── LOG TAB ──────────────────────────────────────────────────────────── */}
      {tab === 'log' && (
        <div className="space-y-4">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-5">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Droplets className="w-4 h-4 text-primary" />
              {language === 'ua' ? 'Щоденний запис харчування' : 'Daily Nutrition Log'}
            </h2>

            {/* Water */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-xs text-white/60 flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5 text-blue-400" />
                  {language === 'ua' ? 'Вода' : 'Water'}
                </label>
                <span className="text-sm font-bold text-blue-400">{waterMl} ml</span>
              </div>
              <input type="range" min={0} max={5000} step={100} value={waterMl} onChange={e => setWaterMl(Number(e.target.value))}
                className="w-full h-2 bg-white/10 rounded-full appearance-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-blue-400 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer accent-blue-400" />
              <div className="flex justify-between text-[9px] text-white/25">
                <span>0 ml</span><span>2500 ml</span><span>5000 ml</span>
              </div>
            </div>

            {/* Coffees */}
            <div className="space-y-2">
              <label className="text-xs text-white/60 flex items-center gap-1.5">
                <Coffee className="w-3.5 h-3.5 text-amber-400" />
                {language === 'ua' ? 'Кофеїн (чашок)' : 'Caffeine (cups)'}
              </label>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => setCoffees(Math.max(0, coffees - 1))}
                  className="w-9 h-9 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-white font-bold text-lg leading-none transition-all active:scale-90">−</button>
                <span className="flex-1 text-center text-xl font-bold text-amber-400">{coffees} ☕</span>
                <button type="button" onClick={() => setCoffees(coffees + 1)}
                  className="w-9 h-9 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-white font-bold text-lg leading-none transition-all active:scale-90">+</button>
              </div>
            </div>

            {/* Sweets + Alcohol */}
            <div className="space-y-2">
              <label className="text-xs text-white/60">{language === 'ua' ? 'Перед сном вживали?' : 'Before bed habits?'}</label>
              <div className="flex gap-2">
                <ToggleBtn
                  label={language === 'ua' ? '🍬 Солодке' : '🍬 Sweets'}
                  active={sweetsBeforeBed}
                  onToggle={() => setSweetsBeforeBed(!sweetsBeforeBed)}
                  color="bg-pink-600/60 border-pink-500/50"
                />
                <ToggleBtn
                  label={language === 'ua' ? '🍷 Алкоголь' : '🍷 Alcohol'}
                  active={alcoholBeforeBed}
                  onToggle={() => setAlcoholBeforeBed(!alcoholBeforeBed)}
                  color="bg-red-700/60 border-red-500/50"
                />
              </div>
              {(sweetsBeforeBed || alcoholBeforeBed) && (
                <p className="text-[10px] text-red-300/70 leading-snug">
                  {language === 'ua' ? '⚠️ Солодке та алкоголь перед сном погіршують якість сну.' : '⚠️ Sweets and alcohol before bed reduce sleep quality.'}
                </p>
              )}
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <label className="text-xs text-white/50">{t('notes')} ({language === 'ua' ? 'необов\'язково' : 'optional'})</label>
              <textarea
                value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder={language === 'ua' ? 'Будь-які нотатки...' : 'Any notes...'}
                className="w-full bg-white/5 border border-white/10 text-white placeholder:text-white/20 focus:border-primary/40 focus:outline-none rounded-xl px-3 py-2 text-sm resize-none"
              />
            </div>

            <button type="button" onClick={handleSave} disabled={saving}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary hover:bg-primary/85 text-white text-sm font-semibold shadow-[0_0_16px_rgba(139,92,246,0.35)] transition-all active:scale-95 disabled:opacity-60">
              {saving
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : saved
                ? <CheckCircle2 className="w-4 h-4 text-green-300" />
                : <Save className="w-4 h-4" />}
              {saved
                ? (language === 'ua' ? 'Збережено!' : 'Saved!')
                : (language === 'ua' ? 'Зберегти запис' : 'Save Nutrition Log')}
            </button>
          </div>

          {/* Recent entries */}
          {logs.length > 0 && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
              <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">
                {language === 'ua' ? 'Останні записи' : 'Recent entries'}
              </h3>
              <div className="space-y-2">
                {logs.slice(0, 4).map(log => (
                  <div key={log.id} className="flex items-center justify-between text-xs">
                    <span className="text-white/40">{format(parseISO(log.date), 'MMM d')}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-blue-300">{(log.water_ml / 1000).toFixed(1)}L</span>
                      <span className="text-amber-300">{log.coffees} ☕</span>
                      {!log.sweets_before_bed && !log.alcohol_before_bed && <span className="text-green-400">✓</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── STATS TAB ────────────────────────────────────────────────────────── */}
      {tab === 'stats' && (
        <div className="space-y-4">
          {loading && <div className="flex justify-center pt-10"><Loader2 className="w-7 h-7 animate-spin text-primary" /></div>}

          {!loading && !stats && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 text-center">
              <Droplets className="w-10 h-10 text-primary/40 mx-auto mb-3" />
              <p className="text-white/40 text-sm">{language === 'ua' ? 'Немає записів — почни логувати харчування!' : 'No logs yet — start logging your nutrition!'}</p>
            </div>
          )}

          {!loading && stats && (
            <>
              {/* Summary cards */}
              <div className="space-y-2.5">
                {[
                  { icon: Droplets, label: t('avgWater'), value: `${(stats.avgWater / 1000).toFixed(1)}L`, ok: waterOk, color: 'text-blue-400', bg: waterOk ? 'bg-blue-400/10 border-blue-400/30' : 'bg-red-400/8 border-red-400/20' },
                  { icon: Coffee,   label: t('avgCoffee'), value: `${stats.avgCoffee.toFixed(1)} ☕`, ok: coffeeOk, color: 'text-amber-400', bg: coffeeOk ? 'bg-amber-400/10 border-amber-400/30' : 'bg-red-400/8 border-red-400/20' },
                ].map((card, i) => (
                  <div key={i} className={`flex items-center justify-between border rounded-2xl px-4 py-3.5 ${card.bg} backdrop-blur-md`}>
                    <div className="flex items-center gap-3">
                      <card.icon className={`w-5 h-5 ${card.color}`} />
                      <span className="text-xs text-white/60">{card.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-base font-bold ${card.color}`}>{card.value}</span>
                      {card.ok ? <TrendingUp className="w-3.5 h-3.5 text-green-400" /> : <TrendingDown className="w-3.5 h-3.5 text-red-400" />}
                    </div>
                  </div>
                ))}
              </div>

              {/* Water chart */}
              <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4">
                <h3 className="text-xs font-semibold text-white/50 mb-3 uppercase tracking-wider">Water (L)</h3>
                <div className="h-[140px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.chartData} margin={{ top: 5, right: 4, left: -22, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                      <XAxis dataKey="date" stroke="rgba(255,255,255,0.2)" fontSize={9} tickLine={false} axisLine={false} />
                      <YAxis stroke="rgba(255,255,255,0.2)" fontSize={9} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: 'rgba(13,11,20,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: 'white', fontSize: 11 }} />
                      <ReferenceLine y={2} stroke="rgba(96,165,250,0.4)" strokeDasharray="4 2" />
                      <Bar dataKey="water" fill="rgba(96,165,250,0.6)" radius={[4, 4, 0, 0]} name="Water (L)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Tips */}
              <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4">
                <h3 className="text-xs font-semibold text-white/50 mb-3 uppercase tracking-wider">{t('nutritionTip')}</h3>
                <div className="space-y-2">
                  {[
                    !waterOk && (language === 'ua' ? 'Намагайся пити щонайменше 2 літри води на день.' : 'Try to drink at least 2 litres of water per day.'),
                    !coffeeOk && (language === 'ua' ? 'Обмеж кофеїн до 1-2 чашок та уникай після 14:00.' : 'Limit caffeine to 1-2 cups and avoid it after 2 PM.'),
                    (waterOk && coffeeOk) && (language === 'ua' ? 'Відмінна гідрація та мало кофеїну — так тримати! 🌟' : 'Great hydration and low caffeine — keep it up! 🌟'),
                  ].filter(Boolean).map((tip, i) => (
                    <div key={i} className="flex gap-2.5 items-start bg-white/4 p-3 rounded-xl">
                      <TrendingUp className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <p className="text-xs text-white/70 leading-relaxed">{tip as string}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
