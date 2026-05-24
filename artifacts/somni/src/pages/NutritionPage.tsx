import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/hooks/useLanguage';
import { Droplets, Coffee, Smartphone, TrendingUp, TrendingDown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from 'recharts';
import { format, subDays, parseISO } from 'date-fns';
import { Loader2 } from 'lucide-react';

export default function NutritionPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchLogs = async () => {
      const sevenDaysAgo = format(subDays(new Date(), 7), 'yyyy-MM-dd');
      const { data } = await supabase
        .from('sleep_logs')
        .select('date, water_ml, coffees, screen_time_min')
        .eq('user_id', user.id)
        .gte('date', sevenDaysAgo)
        .order('date', { ascending: true });
      if (data) setLogs(data);
      setLoading(false);
    };
    fetchLogs();
  }, [user]);

  const stats = useMemo(() => {
    if (!logs.length) return null;
    const avgWater = logs.reduce((s, l) => s + (l.water_ml || 0), 0) / logs.length;
    const avgCoffee = logs.reduce((s, l) => s + (l.coffees || 0), 0) / logs.length;
    const avgScreen = logs.reduce((s, l) => s + (l.screen_time_min || 0), 0) / logs.length;
    const chartData = logs.map(l => ({
      date: format(parseISO(l.date), 'MMM d'),
      water: Math.round((l.water_ml || 0) / 100) / 10,
      coffee: l.coffees || 0,
      screen: l.screen_time_min || 0,
    }));
    return { avgWater, avgCoffee, avgScreen, chartData };
  }, [logs]);

  if (loading) {
    return <div className="flex justify-center items-center pt-20"><Loader2 className="animate-spin text-primary w-8 h-8" /></div>;
  }

  if (!stats) {
    return (
      <div className="pb-4 px-4 pt-4 animate-in fade-in duration-500" data-testid="page-nutrition">
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 text-center">
          <Droplets className="w-10 h-10 text-primary/40 mx-auto mb-3" />
          <p className="text-white/40 text-sm">{t('noLogsYet')}</p>
        </div>
      </div>
    );
  }

  const waterOk = stats.avgWater >= 2000;
  const coffeeOk = stats.avgCoffee <= 2;
  const screenOk = stats.avgScreen <= 60;

  const summaryCards = [
    {
      icon: Droplets,
      label: t('avgWater'),
      value: `${(stats.avgWater / 1000).toFixed(1)}L`,
      ok: waterOk,
      color: 'text-blue-400',
      bg: waterOk ? 'bg-blue-400/10 border-blue-400/30' : 'bg-red-400/8 border-red-400/20',
    },
    {
      icon: Coffee,
      label: t('avgCoffee'),
      value: `${stats.avgCoffee.toFixed(1)} ☕`,
      ok: coffeeOk,
      color: 'text-amber-400',
      bg: coffeeOk ? 'bg-amber-400/10 border-amber-400/30' : 'bg-red-400/8 border-red-400/20',
    },
    {
      icon: Smartphone,
      label: t('avgScreen'),
      value: `${Math.round(stats.avgScreen)} ${t('minutes')}`,
      ok: screenOk,
      color: 'text-purple-400',
      bg: screenOk ? 'bg-purple-400/10 border-purple-400/30' : 'bg-red-400/8 border-red-400/20',
    },
  ];

  const nutritionTips: string[] = [];
  if (!waterOk) nutritionTips.push("Try to drink at least 2 litres of water per day for better sleep.");
  if (!coffeeOk) nutritionTips.push("Limit caffeine to 1-2 cups and avoid it after 2 PM.");
  if (!screenOk) nutritionTips.push("Keep screen time before bed under 60 minutes to improve sleep quality.");
  if (nutritionTips.length === 0) nutritionTips.push("Great hydration and low caffeine — your routine supports healthy sleep!");

  return (
    <div className="pb-4 px-4 pt-4 space-y-5 animate-in fade-in duration-500" data-testid="page-nutrition">

      <h2 className="text-base font-bold text-white flex items-center gap-2">
        <Droplets className="w-5 h-5 text-primary" />
        {t('dailyNutrition')}
      </h2>

      {/* Summary cards */}
      <div className="space-y-2.5">
        {summaryCards.map((card, i) => (
          <div key={i} className={`flex items-center justify-between border rounded-2xl px-4 py-3.5 ${card.bg} backdrop-blur-md`}>
            <div className="flex items-center gap-3">
              <card.icon className={`w-5 h-5 ${card.color}`} />
              <span className="text-xs text-white/60">{card.label}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-base font-bold ${card.color}`}>{card.value}</span>
              {card.ok
                ? <TrendingUp className="w-3.5 h-3.5 text-green-400" />
                : <TrendingDown className="w-3.5 h-3.5 text-red-400" />}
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
              <Tooltip
                contentStyle={{ backgroundColor: 'rgba(13,11,20,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: 'white', fontSize: 11 }}
              />
              <ReferenceLine y={2} stroke="rgba(96,165,250,0.4)" strokeDasharray="4 2" />
              <Bar dataKey="water" fill="rgba(96,165,250,0.6)" radius={[4, 4, 0, 0]} name="Water (L)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Screen time chart */}
      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4">
        <h3 className="text-xs font-semibold text-white/50 mb-3 uppercase tracking-wider">Screen Time (min)</h3>
        <div className="h-[140px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.chartData} margin={{ top: 5, right: 4, left: -22, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="date" stroke="rgba(255,255,255,0.2)" fontSize={9} tickLine={false} axisLine={false} />
              <YAxis stroke="rgba(255,255,255,0.2)" fontSize={9} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: 'rgba(13,11,20,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: 'white', fontSize: 11 }}
              />
              <ReferenceLine y={60} stroke="rgba(167,139,250,0.4)" strokeDasharray="4 2" />
              <Bar dataKey="screen" fill="rgba(167,139,250,0.6)" radius={[4, 4, 0, 0]} name="Screen (min)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tips */}
      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4">
        <h3 className="text-xs font-semibold text-white/50 mb-3 uppercase tracking-wider">{t('nutritionTip')}</h3>
        <div className="space-y-2">
          {nutritionTips.map((tip, i) => (
            <div key={i} className="flex gap-2.5 items-start bg-white/4 p-3 rounded-xl">
              <TrendingUp className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <p className="text-xs text-white/70 leading-relaxed">{tip}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
