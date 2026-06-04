import { useEffect, useState, useMemo } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { useApp } from '@/contexts/AppContext';
import { Droplets, Coffee, TrendingUp, TrendingDown, Save, Loader2, CheckCircle2, Flame, Dumbbell, Wheat, ChevronDown, ChevronUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine, Legend } from 'recharts';
import { format, parseISO } from 'date-fns';
import { getNutritionLogs, createNutritionLog, type NutritionLog, updateProfile } from '@/lib/api';
import { toast } from '@/hooks/use-toast';

const NUTRITION_COIN_KEY = 'somni_nutrition_log_';
const KBZHU_GOALS_KEY = 'somni_kbzhu_goals';
const KBZHU_DATA_KEY = 'somni_macros_';

interface MacroGoals {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
}

interface MacroEntry {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
}

const DEFAULT_GOALS: MacroGoals = { calories: 2000, protein: 50, fat: 70, carbs: 260 };

function loadGoals(): MacroGoals {
  try {
    const raw = localStorage.getItem(KBZHU_GOALS_KEY);
    if (raw) return { ...DEFAULT_GOALS, ...JSON.parse(raw) };
  } catch {}
  return { ...DEFAULT_GOALS };
}

function loadMacrosForDate(date: string): MacroEntry {
  try {
    const raw = localStorage.getItem(KBZHU_DATA_KEY + date);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { calories: 0, protein: 0, fat: 0, carbs: 0 };
}

function saveMacrosForDate(date: string, entry: MacroEntry) {
  localStorage.setItem(KBZHU_DATA_KEY + date, JSON.stringify(entry));
}

const SLEEP_FOODS = [
  { emoji: '🍌', en: 'Banana',       ua: 'Банан',            tipEn: 'Rich in magnesium & potassium — relaxes muscles for better sleep.',       tipUa: 'Багато магнію та калію — розслаблює м\'язи перед сном.' },
  { emoji: '🥛', en: 'Warm milk',    ua: 'Тепле молоко',     tipEn: 'Contains tryptophan & melatonin — classic sleep aid.',                      tipUa: 'Триптофан і мелатонін — класичний засіб для засинання.' },
  { emoji: '🍒', en: 'Cherries',     ua: 'Вишня',            tipEn: 'One of the few natural sources of melatonin.',                              tipUa: 'Одне з небагатьох природних джерел мелатоніну.' },
  { emoji: '🌼', en: 'Chamomile',    ua: 'Ромашка',          tipEn: 'Apigenin binds to brain receptors that promote calmness & sleepiness.',     tipUa: 'Апігенін діє на мозкові рецептори — заспокоює та сприяє сну.' },
  { emoji: '🌰', en: 'Almonds',      ua: 'Мигдаль',          tipEn: 'High in magnesium — helps reduce stress hormones before bed.',              tipUa: 'Багато магнію — знижує рівень стресових гормонів перед сном.' },
  { emoji: '🍵', en: 'Herbal tea',   ua: 'Трав\'яний чай',   tipEn: 'Caffeine-free warmth signals to your body it\'s time to wind down.',        tipUa: 'Тепло без кофеїну — сигнал тілу, що час відпочивати.' },
  { emoji: '🫐', en: 'Blueberries',  ua: 'Чорниця',          tipEn: 'Antioxidants reduce stress & inflammation that can disrupt sleep.',         tipUa: 'Антиоксиданти знижують стрес та запалення, що заважають сну.' },
  { emoji: '🍠', en: 'Sweet potato', ua: 'Батат',            tipEn: 'Complex carbs & potassium help relax muscles and stabilise blood sugar.',   tipUa: 'Складні вуглеводи та калій — розслаблюють м\'язи та стабілізують цукор.' },
];

function MacroProgressBar({ value, goal, color }: { value: number; goal: number; color: string }) {
  const pct = Math.min(100, goal > 0 ? (value / goal) * 100 : 0);
  const over = value > goal * 1.1;
  return (
    <div className="w-full h-1.5 bg-white/8 rounded-full overflow-hidden mt-1.5">
      <div
        className={`h-full rounded-full transition-all duration-500 ${over ? 'bg-red-400/70' : color}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function NutritionPage() {
  const { t, language } = useLanguage();
  const { profile, refreshProfile } = useApp();
  const [tab, setTab] = useState<'log' | 'stats'>('log');
  const [logs, setLogs] = useState<NutritionLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const today = format(new Date(), 'yyyy-MM-dd');
  const [waterMl, setWaterMl] = useState(2000);
  const [coffees, setCoffees] = useState(0);
  const [sweetsBeforeBed, setSweetsBeforeBed] = useState(false);
  const [alcoholBeforeBed, setAlcoholBeforeBed] = useState(false);
  const [notes, setNotes] = useState('');
  const [selectedFoods, setSelectedFoods] = useState<Set<number>>(new Set());
  const todayKey = NUTRITION_COIN_KEY + today;

  // КБЖУ state
  const [macros, setMacros] = useState<MacroEntry>(() => loadMacrosForDate(today));
  const [goals, setGoals] = useState<MacroGoals>(() => loadGoals());
  const [editingGoals, setEditingGoals] = useState(false);
  const [draftGoals, setDraftGoals] = useState<MacroGoals>(() => loadGoals());

  const toggleFood = (i: number) => {
    const food = SLEEP_FOODS[i];
    setSelectedFoods(prev => {
      const next = new Set(prev);
      if (next.has(i)) {
        next.delete(i);
      } else {
        next.add(i);
        toast({
          title: `${food.emoji} ${language === 'ua' ? food.ua : food.en}`,
          description: language === 'ua' ? food.tipUa : food.tipEn,
          duration: 4000,
        });
      }
      return next;
    });
  };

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
      await createNutritionLog({ date: today, water_ml: waterMl, coffees, sweets_before_bed: sweetsBeforeBed, alcohol_before_bed: alcoholBeforeBed, notes: notes.trim() || undefined });
      saveMacrosForDate(today, macros);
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

  const handleSaveGoals = () => {
    setGoals({ ...draftGoals });
    localStorage.setItem(KBZHU_GOALS_KEY, JSON.stringify(draftGoals));
    setEditingGoals(false);
  };

  const setMacroField = (field: keyof MacroEntry, val: string) => {
    const num = Math.max(0, Number(val) || 0);
    setMacros(prev => ({ ...prev, [field]: num }));
  };

  const stats = useMemo(() => {
    if (!logs.length) return null;
    const recent = logs.slice(0, 7);
    const avgWater  = recent.reduce((s, l) => s + (l.water_ml  || 0), 0) / recent.length;
    const avgCoffee = recent.reduce((s, l) => s + (l.coffees   || 0), 0) / recent.length;
    const chartData = recent.slice().reverse().map(l => ({
      date: format(parseISO(l.date), 'MMM d'),
      water: Math.round((l.water_ml || 0) / 100) / 10,
      coffee: l.coffees || 0,
    }));
    return { avgWater, avgCoffee, chartData };
  }, [logs]);

  // Build 7-day macro chart from the last 7 logged entry dates (not fixed calendar days)
  const macroChartData = useMemo(() => {
    const entries = logs.slice(0, 7).slice().reverse();
    return entries.map(log => {
      const entry = loadMacrosForDate(log.date);
      return {
        date: format(parseISO(log.date), 'MMM d'),
        [t('kbzhuCalories')]: entry.calories,
        [t('kbzhuProtein')]: entry.protein,
        [t('kbzhuFat')]: entry.fat,
        [t('kbzhuCarbs')]: entry.carbs,
      };
    });
  }, [logs, language]);

  // Latest macro entry: use most recent logged date (from API), not hardcoded today
  const lastMacros = useMemo(() => {
    const latestDate = logs[0]?.date ?? today;
    return loadMacrosForDate(latestDate);
  }, [logs]);

  const waterOk  = (stats?.avgWater  ?? 0) >= 2000;
  const coffeeOk = (stats?.avgCoffee ?? 0) <= 2;

  // Macro tips logic
  const calOverThreshold = lastMacros.calories > goals.calories * 1.25;
  const calUnderThreshold = lastMacros.calories > 0 && lastMacros.calories < goals.calories * 0.65;
  const fatHighThreshold = lastMacros.fat > goals.fat * 1.4;
  const macrosLogged = lastMacros.calories > 0 || lastMacros.protein > 0 || lastMacros.fat > 0 || lastMacros.carbs > 0;
  const macroOnTarget = macrosLogged && !calOverThreshold && !calUnderThreshold && !fatHighThreshold;

  const macroFields: { key: keyof MacroEntry; label: string; icon: React.ReactNode; unit: string; color: string; barColor: string }[] = [
    { key: 'calories', label: t('kbzhuCalories'), icon: <Flame className="w-3.5 h-3.5 text-orange-400" />, unit: t('kbzhuKcal'), color: 'text-orange-400', barColor: 'bg-orange-400/60' },
    { key: 'protein',  label: t('kbzhuProtein'),  icon: <Dumbbell className="w-3.5 h-3.5 text-blue-400" />, unit: 'g', color: 'text-blue-400', barColor: 'bg-blue-400/60' },
    { key: 'fat',      label: t('kbzhuFat'),      icon: <Droplets className="w-3.5 h-3.5 text-yellow-400" />, unit: 'g', color: 'text-yellow-400', barColor: 'bg-yellow-400/60' },
    { key: 'carbs',    label: t('kbzhuCarbs'),    icon: <Wheat className="w-3.5 h-3.5 text-green-400" />, unit: 'g', color: 'text-green-400', barColor: 'bg-green-400/60' },
  ];

  const goalFields: { key: keyof MacroGoals; label: string; unit: string }[] = [
    { key: 'calories', label: t('kbzhuCalories'), unit: t('kbzhuKcal') },
    { key: 'protein',  label: t('kbzhuProtein'),  unit: 'g' },
    { key: 'fat',      label: t('kbzhuFat'),      unit: 'g' },
    { key: 'carbs',    label: t('kbzhuCarbs'),    unit: 'g' },
  ];

  return (
    <div className="pb-4 px-4 pt-4 animate-in fade-in duration-500" data-testid="page-nutrition">

      {/* Tab switcher */}
      <div className="flex gap-1.5 mb-4 bg-white/4 rounded-2xl p-1 border border-white/6">
        {(['log', 'stats'] as const).map(tabId => (
          <button key={tabId} onClick={() => setTab(tabId)}
            className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all ${tab === tabId ? 'bg-primary text-white shadow-[0_0_14px_rgba(139,92,246,0.4)]' : 'text-white/40 hover:text-white/70'}`}>
            {tabId === 'log' ? (language === 'ua' ? '📝 Записати' : '📝 Log') : (language === 'ua' ? '📊 Статистика' : '📊 Stats')}
          </button>
        ))}
      </div>

      {/* ── LOG TAB ──────────────────────────────────────────── */}
      {tab === 'log' && (
        <div className="space-y-3">

          {/* Water slider */}
          <div className="bg-white/4 border border-white/8 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-sky-400" />
                <span className="text-xs font-medium text-white/60">{language === 'ua' ? 'Вода' : 'Water'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`text-base font-bold ${waterMl >= 2000 ? 'text-sky-400' : 'text-white/60'}`}>{waterMl} ml</span>
                {waterMl >= 2000 && <span className="text-sm">💧</span>}
              </div>
            </div>
            <div className="relative h-5 flex items-center">
              <div className="absolute w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-sky-500/70 rounded-full transition-all" style={{ width: `${(waterMl / 5000) * 100}%` }} />
              </div>
              <input type="range" min={0} max={5000} step={100} value={waterMl} onChange={e => setWaterMl(Number(e.target.value))}
                className="absolute w-full opacity-0 h-full cursor-pointer z-10" />
              <div className="absolute w-4 h-4 rounded-full bg-sky-400 border-2 border-white shadow-[0_0_8px_rgba(56,189,248,0.6)] pointer-events-none"
                style={{ left: `calc(${(waterMl / 5000) * 100}% - 8px)` }} />
            </div>
            <div className="flex justify-between text-[9px] text-white/20">
              <span>0</span><span>2500 ml ✓</span><span>5000 ml</span>
            </div>
          </div>

          {/* Caffeine counter — hidden for under-18 */}
          {(() => {
            const dob = profile?.date_of_birth;
            let age: number | null = null;
            if (dob) {
              const birth = new Date(dob);
              const today = new Date();
              age = today.getFullYear() - birth.getFullYear();
              const m = today.getMonth() - birth.getMonth();
              if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
            }
            const isMinor = age !== null && age < 18;
            if (isMinor) return null;
            return (
              <div className="bg-white/4 border border-white/8 rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Coffee className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-medium text-white/60">{language === 'ua' ? 'Кофеїн (чашок)' : 'Caffeine (cups)'}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => setCoffees(Math.max(0, coffees - 1))}
                      className="w-8 h-8 rounded-lg bg-white/6 hover:bg-white/12 border border-white/8 text-white font-bold text-lg leading-none transition-all active:scale-90">−</button>
                    <span className="text-xl font-bold text-amber-400 min-w-[2rem] text-center">{coffees} ☕</span>
                    <button type="button" onClick={() => setCoffees(coffees + 1)}
                      className="w-8 h-8 rounded-lg bg-white/6 hover:bg-white/12 border border-white/8 text-white font-bold text-lg leading-none transition-all active:scale-90">+</button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ── КБЖУ Macro Tracker ── */}
          <div className="bg-white/4 border border-white/8 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-white/40 uppercase tracking-wider">🥗 {t('kbzhuTitle')}</p>
              <button
                type="button"
                onClick={() => {
                  setDraftGoals({ ...goals });
                  setEditingGoals(v => !v);
                }}
                className="flex items-center gap-1 text-[10px] text-primary/70 hover:text-primary transition-colors"
              >
                {editingGoals ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                {t('kbzhuEditGoals')}
              </button>
            </div>

            {/* Goals editor */}
            {editingGoals && (
              <div className="bg-white/4 border border-white/8 rounded-xl p-3 space-y-2 animate-in slide-in-from-top-2 duration-200">
                <p className="text-[10px] text-white/30 font-medium uppercase tracking-wider">{t('kbzhuGoals')}</p>
                <div className="grid grid-cols-2 gap-2">
                  {goalFields.map(f => (
                    <div key={f.key} className="space-y-1">
                      <label className="text-[10px] text-white/40">{f.label} ({f.unit})</label>
                      <input
                        type="number"
                        min={0}
                        value={draftGoals[f.key]}
                        onChange={e => setDraftGoals(prev => ({ ...prev, [f.key]: Math.max(0, Number(e.target.value) || 0) }))}
                        className="w-full bg-white/6 border border-white/10 rounded-lg px-2 py-1.5 text-white text-xs focus:border-primary/40 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={handleSaveGoals}
                    className="flex-1 py-1.5 rounded-lg bg-primary/80 hover:bg-primary text-white text-xs font-semibold transition-all active:scale-95">
                    {t('kbzhuSaveGoals')}
                  </button>
                  <button type="button" onClick={() => setEditingGoals(false)}
                    className="flex-1 py-1.5 rounded-lg bg-white/6 hover:bg-white/10 text-white/50 text-xs font-semibold transition-all active:scale-95">
                    {t('kbzhuCancelGoals')}
                  </button>
                </div>
              </div>
            )}

            {/* 2×2 macro input grid */}
            <div className="grid grid-cols-2 gap-2">
              {macroFields.map(field => {
                const val = macros[field.key];
                const goal = goals[field.key];
                const pctText = goal > 0 ? `${Math.round((val / goal) * 100)}%` : '—';
                const over = val > goal * 1.1;
                return (
                  <div key={field.key} className="bg-white/3 border border-white/6 rounded-xl p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      {field.icon}
                      <span className="text-[10px] text-white/40 font-medium">{field.label}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        value={val || ''}
                        placeholder="0"
                        onChange={e => setMacroField(field.key, e.target.value)}
                        className="w-full bg-transparent text-base font-bold text-white focus:outline-none placeholder:text-white/15"
                      />
                      <span className="text-[10px] text-white/25 shrink-0">{field.unit}</span>
                    </div>
                    <MacroProgressBar value={val} goal={goal} color={field.barColor} />
                    <div className="flex justify-between items-center">
                      <span className={`text-[9px] font-semibold ${over ? 'text-red-400' : 'text-white/25'}`}>{pctText}</span>
                      <span className="text-[9px] text-white/20">{t('kbzhuGoalLabel')} {goal}{field.unit === t('kbzhuKcal') ? '' : ''} {field.unit}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Before bed toggles — age-adaptive */}
          {(() => {
            const dob = profile?.date_of_birth;
            let age: number | null = null;
            if (dob) {
              const birth = new Date(dob);
              const today = new Date();
              age = today.getFullYear() - birth.getFullYear();
              const m = today.getMonth() - birth.getMonth();
              if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
            }
            const isMinor = age !== null && age < 18;

            const toggleItems = isMinor
              ? [
                  { label: language === 'ua' ? '🍬 Солодке' : '🍬 Sweets', active: sweetsBeforeBed, toggle: () => setSweetsBeforeBed(!sweetsBeforeBed), activeClass: 'bg-pink-600/50 border-pink-500/50 text-pink-200' },
                  { label: language === 'ua' ? '🎮 Гаджети' : '🎮 Gadgets', active: alcoholBeforeBed, toggle: () => setAlcoholBeforeBed(!alcoholBeforeBed), activeClass: 'bg-blue-700/50 border-blue-500/50 text-blue-200' },
                ]
              : [
                  { label: language === 'ua' ? '🍬 Солодке' : '🍬 Sweets', active: sweetsBeforeBed, toggle: () => setSweetsBeforeBed(!sweetsBeforeBed), activeClass: 'bg-pink-600/50 border-pink-500/50 text-pink-200' },
                  { label: language === 'ua' ? '🍷 Алкоголь' : '🍷 Alcohol', active: alcoholBeforeBed, toggle: () => setAlcoholBeforeBed(!alcoholBeforeBed), activeClass: 'bg-red-700/50 border-red-500/50 text-red-200' },
                ];

            return (
              <div className="bg-white/4 border border-white/8 rounded-2xl p-4 space-y-3">
                <p className="text-xs font-medium text-white/40 uppercase tracking-wider">
                  {language === 'ua' ? 'Перед сном' : 'Before bed'}
                </p>
                {isMinor && age !== null && (
                  <p className="text-[10px] text-primary/50 -mt-1">
                    {language === 'ua' ? `👤 Режим до 18 (${age} рр.)` : `👤 Under-18 mode (${age} yrs)`}
                  </p>
                )}
                <div className="flex gap-2">
                  {toggleItems.map((item, i) => (
                    <button key={i} type="button" onClick={item.toggle}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-semibold border transition-all active:scale-95 ${item.active ? item.activeClass : 'bg-white/3 border-white/8 text-white/40 hover:bg-white/8'}`}>
                      {item.label}
                    </button>
                  ))}
                </div>
                {(sweetsBeforeBed || alcoholBeforeBed) && (
                  <p className="text-[10px] text-red-300/60 leading-snug">
                    {language === 'ua' ? '⚠️ Це може знизити якість сну.' : '⚠️ This may reduce your sleep quality.'}
                  </p>
                )}
              </div>
            );
          })()}

          {/* Foods good for sleep */}
          <div className="bg-white/4 border border-white/8 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-white/40 uppercase tracking-wider">
                {language === 'ua' ? '🌙 Їжа для кращого сну' : '🌙 Foods for better sleep'}
              </p>
              {selectedFoods.size > 0 && (
                <span className="text-[10px] text-green-400 font-semibold">
                  {selectedFoods.size} {language === 'ua' ? 'обрано ✓' : 'selected ✓'}
                </span>
              )}
            </div>
            <p className="text-[10px] text-white/25 mb-3 -mt-1">
              {language === 'ua' ? 'Натисни, щоб відмітити — і дізнатись чому це корисно' : 'Tap to mark as eaten — and learn why it helps'}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {SLEEP_FOODS.map((food, i) => {
                const isOn = selectedFoods.has(i);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => toggleFood(i)}
                    className={`flex flex-col items-center gap-1 rounded-xl py-2.5 px-1 border transition-all active:scale-90 ${
                      isOn
                        ? 'bg-green-500/20 border-green-400/50 shadow-[0_0_10px_rgba(74,222,128,0.2)]'
                        : 'bg-white/3 border-white/6 hover:bg-white/8 hover:border-white/15'
                    }`}
                  >
                    <span className="text-xl">{food.emoji}</span>
                    <span className={`text-[9px] text-center leading-tight transition-colors ${isOn ? 'text-green-300' : 'text-white/35'}`}>
                      {language === 'ua' ? food.ua : food.en}
                    </span>
                    {isOn && <span className="text-[8px] text-green-400">✓</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div className="bg-white/4 border border-white/8 rounded-2xl p-4 space-y-2">
            <p className="text-xs font-medium text-white/40 uppercase tracking-wider">{t('notes')}</p>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
              placeholder={language === 'ua' ? 'Будь-які нотатки...' : 'Any notes...'}
              className="w-full bg-white/3 border border-white/8 text-white placeholder:text-white/15 focus:border-primary/40 focus:outline-none rounded-xl px-3 py-2 text-sm resize-none" />
          </div>

          {/* Save */}
          <button type="button" onClick={handleSave} disabled={saving}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-primary hover:bg-primary/85 text-white text-sm font-bold shadow-[0_0_20px_rgba(139,92,246,0.4)] transition-all active:scale-95 disabled:opacity-60">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <CheckCircle2 className="w-4 h-4 text-green-300" /> : <Save className="w-4 h-4" />}
            {saved ? (language === 'ua' ? '✓ Збережено!' : '✓ Saved!') : (language === 'ua' ? 'Зберегти запис' : 'Save Nutrition Log')}
          </button>

          {/* Recent log list */}
          {logs.length > 0 && (
            <div className="bg-white/4 border border-white/8 rounded-2xl p-4">
              <p className="text-xs font-medium text-white/40 uppercase tracking-wider mb-3">
                {language === 'ua' ? 'Останні записи' : 'Recent entries'}
              </p>
              <div className="space-y-2">
                {logs.slice(0, 4).map(log => (
                  <div key={log.id} className="flex items-center justify-between text-xs py-1.5 border-b border-white/4 last:border-0">
                    <span className="text-white/30">{format(parseISO(log.date), 'MMM d')}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-sky-300">{(log.water_ml / 1000).toFixed(1)}L 💧</span>
                      <span className="text-amber-300">{log.coffees} ☕</span>
                      {!log.sweets_before_bed && !log.alcohol_before_bed && <span className="text-green-400 text-xs">✓ Clean</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── STATS TAB ────────────────────────────────────────── */}
      {tab === 'stats' && (
        <div className="space-y-3">
          {loading && <div className="flex justify-center pt-10"><Loader2 className="w-7 h-7 animate-spin text-primary" /></div>}

          {!loading && !stats && (
            <div className="bg-white/4 border border-white/8 rounded-2xl p-6 text-center">
              <Droplets className="w-10 h-10 text-primary/30 mx-auto mb-3" />
              <p className="text-white/30 text-sm">{language === 'ua' ? 'Ще немає записів — почни логувати!' : 'No logs yet — start logging your nutrition!'}</p>
            </div>
          )}

          {!loading && stats && (
            <>
              <div className="space-y-2">
                {[
                  { icon: Droplets, label: t('avgWater'), value: `${(stats.avgWater/1000).toFixed(1)}L`, ok: waterOk,  color: 'text-sky-400',   bg: waterOk  ? 'bg-sky-400/8 border-sky-400/25'   : 'bg-red-400/6 border-red-400/18' },
                  { icon: Coffee,   label: t('avgCoffee'),value: `${stats.avgCoffee.toFixed(1)} ☕`,      ok: coffeeOk, color: 'text-amber-400', bg: coffeeOk ? 'bg-amber-400/8 border-amber-400/25': 'bg-red-400/6 border-red-400/18' },
                ].map((card, i) => (
                  <div key={i} className={`flex items-center justify-between border rounded-2xl px-4 py-3.5 ${card.bg} backdrop-blur-md`}>
                    <div className="flex items-center gap-3">
                      <card.icon className={`w-4.5 h-4.5 ${card.color}`} />
                      <span className="text-xs text-white/50">{card.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-base font-bold ${card.color}`}>{card.value}</span>
                      {card.ok ? <TrendingUp className="w-3.5 h-3.5 text-green-400" /> : <TrendingDown className="w-3.5 h-3.5 text-red-400" />}
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white/4 border border-white/8 rounded-2xl p-4">
                <p className="text-xs font-semibold text-white/40 mb-3 uppercase tracking-wider">Water (L)</p>
                <div className="h-[140px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.chartData} margin={{ top: 5, right: 4, left: -22, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                      <XAxis dataKey="date" stroke="rgba(255,255,255,0.15)" fontSize={9} tickLine={false} axisLine={false} />
                      <YAxis stroke="rgba(255,255,255,0.15)" fontSize={9} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: 'rgba(8,10,24,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px', color: 'white', fontSize: 11 }} />
                      <ReferenceLine y={2} stroke="rgba(56,189,248,0.35)" strokeDasharray="4 2" />
                      <Bar dataKey="water" fill="rgba(56,189,248,0.55)" radius={[4,4,0,0]} name="Water (L)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 7-day macro chart */}
              <div className="bg-white/4 border border-white/8 rounded-2xl p-4">
                <p className="text-xs font-semibold text-white/40 mb-3 uppercase tracking-wider">🥗 {t('kbzhu7DayChart')}</p>
                <div className="h-[160px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={macroChartData} margin={{ top: 5, right: 4, left: -22, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                      <XAxis dataKey="date" stroke="rgba(255,255,255,0.15)" fontSize={9} tickLine={false} axisLine={false} />
                      <YAxis stroke="rgba(255,255,255,0.15)" fontSize={9} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: 'rgba(8,10,24,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px', color: 'white', fontSize: 11 }}
                      />
                      <Legend wrapperStyle={{ fontSize: 9, color: 'rgba(255,255,255,0.4)', paddingTop: 6 }} />
                      <Bar dataKey={t('kbzhuCalories')} stackId="a" fill="rgba(251,146,60,0.6)"  radius={[0,0,0,0]} />
                      <Bar dataKey={t('kbzhuProtein')}  stackId="a" fill="rgba(96,165,250,0.6)"  radius={[0,0,0,0]} />
                      <Bar dataKey={t('kbzhuFat')}      stackId="a" fill="rgba(250,204,21,0.6)"  radius={[0,0,0,0]} />
                      <Bar dataKey={t('kbzhuCarbs')}    stackId="a" fill="rgba(74,222,128,0.6)"  radius={[4,4,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Tips */}
              <div className="bg-white/4 border border-white/8 rounded-2xl p-4">
                <p className="text-xs font-semibold text-white/40 mb-3 uppercase tracking-wider">{t('nutritionTip')}</p>
                <div className="space-y-2">
                  {[
                    !waterOk  && (language === 'ua' ? 'Намагайся пити щонайменше 2 л води на день.' : 'Try to drink at least 2 litres of water per day.'),
                    !coffeeOk && (language === 'ua' ? 'Обмеж кофеїн до 1-2 чашок, уникай після 14:00.' : 'Limit caffeine to 1-2 cups and avoid after 2 PM.'),
                    calOverThreshold  && t('kbzhuTipOverCalories'),
                    calUnderThreshold && t('kbzhuTipUnderCalories'),
                    fatHighThreshold  && t('kbzhuTipHighFat'),
                    (waterOk && coffeeOk && macroOnTarget) && (language === 'ua' ? '🌟 Чудова гідрація та збалансований КБЖУ — так тримати!' : '🌟 Great hydration, low caffeine & balanced macros — keep it up!'),
                    (waterOk && coffeeOk && !macrosLogged) && (language === 'ua' ? '🌟 Чудова гідрація та мало кофеїну — так тримати!' : '🌟 Great hydration and low caffeine — keep it up!'),
                  ].filter(Boolean).map((tip, i) => (
                    <div key={i} className="flex gap-2.5 items-start bg-white/3 p-3 rounded-xl border border-white/5">
                      <TrendingUp className="w-3.5 h-3.5 text-primary/60 shrink-0 mt-0.5" />
                      <p className="text-xs text-white/60 leading-relaxed">{tip as string}</p>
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
