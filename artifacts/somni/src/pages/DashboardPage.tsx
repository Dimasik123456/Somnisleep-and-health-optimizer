import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/hooks/useLanguage';
import { Moonagotchi } from '@/components/Moonagotchi';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format, subDays, parseISO } from 'date-fns';
import { Loader2, Zap, Brain, Coffee, Smartphone, Award } from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuth();
  const { profile } = useApp();
  const { t } = useLanguage();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchLogs = async () => {
      const sevenDaysAgo = format(subDays(new Date(), 7), 'yyyy-MM-dd');
      const { data, error } = await supabase
        .from('sleep_logs')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', sevenDaysAgo)
        .order('date', { ascending: true });
      if (!error && data) setLogs(data);
      setLoading(false);
    };
    fetchLogs();
  }, [user]);

  const { streak, avgSleep, latestLog, chartData } = useMemo(() => {
    if (!logs.length) return { streak: 0, avgSleep: 0, latestLog: null, chartData: [] };
    const streak = logs.length;
    const avgSleep = logs.reduce((sum, log) => sum + log.sleep_hours, 0) / logs.length;
    const latestLog = logs[logs.length - 1];
    const chartData = logs.map(log => ({
      date: format(parseISO(log.date), 'MMM d'),
      hours: log.sleep_hours,
    }));
    return { streak, avgSleep, latestLog, chartData };
  }, [logs]);

  const tips = useMemo(() => {
    if (!latestLog) return [{ icon: Brain, text: "Log your first sleep to get personalized tips." }];
    const generated: { icon: any; text: string }[] = [];
    if (avgSleep > 0 && avgSleep < 7) generated.push({ icon: Brain, text: "You're averaging less than 7 hours. Try to get to bed 30 mins earlier." });
    if (latestLog.quality < 6) generated.push({ icon: Zap, text: "Your recent sleep quality is low. Try the Relax breathing exercise." });
    if (latestLog.coffees >= 3) generated.push({ icon: Coffee, text: "High caffeine may be affecting your sleep. Try stopping by 2 PM." });
    if (latestLog.screen_time_min >= 60) generated.push({ icon: Smartphone, text: "Reducing screen time before bed can help you fall asleep faster." });
    if (streak >= 7) generated.push({ icon: Award, text: "Amazing! You've logged 7 days in a row!" });
    if (generated.length === 0) generated.push({ icon: Award, text: "Your sleep habits look great! Keep it up." });
    return generated;
  }, [latestLog, avgSleep, streak]);

  if (loading) {
    return (
      <div className="flex justify-center items-center pt-20">
        <Loader2 className="animate-spin text-primary w-8 h-8" />
      </div>
    );
  }

  return (
    <div className="pb-4 px-4 space-y-5 animate-in fade-in duration-500 pt-4" data-testid="page-dashboard">

      <div className="flex flex-col items-center pt-2">
        <Moonagotchi
          sleepHours={avgSleep || 7}
          equippedAccessories={profile?.accessories || []}
          size="lg"
        />
        <h2 className="text-lg font-bold mt-3 text-white">
          {profile?.username ? `${profile.username}'s ${t('yourMoon')}` : t('yourMoon')}
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex flex-col items-center justify-center text-center">
          <span className="text-xs text-white/50 mb-1">{t('streak')}</span>
          <div className="text-3xl font-bold text-primary flex items-center gap-1.5">
            <Zap className="text-yellow-400 w-5 h-5" />
            {streak}
          </div>
          <span className="text-[10px] text-white/30 mt-0.5">{t('days')}</span>
        </div>
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex flex-col items-center justify-center text-center">
          <span className="text-xs text-white/50 mb-1">{t('avgSleep')}</span>
          <div className="text-3xl font-bold text-primary flex items-end gap-0.5">
            {avgSleep.toFixed(1)}
            <span className="text-base text-white/60 mb-0.5">{t('hours')}</span>
          </div>
        </div>
      </div>

      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4">
        <h3 className="text-sm font-semibold mb-3 text-white/80">{t('last7Days')}</h3>
        <div className="h-[180px] w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 4, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(262 83% 58%)" stopOpacity={0.7} />
                    <stop offset="95%" stopColor="hsl(262 83% 58%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="rgba(255,255,255,0.2)" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="rgba(255,255,255,0.2)" fontSize={10} tickLine={false} axisLine={false} domain={[0, 12]} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'rgba(13,11,20,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: 'white', fontSize: 12 }}
                  itemStyle={{ color: 'hsl(262 83% 58%)' }}
                />
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <Area type="monotone" dataKey="hours" stroke="hsl(262 83% 58%)" strokeWidth={2} fillOpacity={1} fill="url(#colorHours)" dot={{ fill: 'hsl(262 83% 58%)', r: 3, strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-white/30 text-sm">
              {t('noDataYet')}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4">
        <h3 className="text-sm font-semibold mb-3 text-white/80 flex items-center gap-2">
          <Brain className="w-4 h-4 text-primary" />
          {t('smartTips')}
        </h3>
        <div className="space-y-2.5">
          {tips.map((tip, i) => (
            <div key={i} className="flex gap-3 items-start bg-white/4 p-3 rounded-xl">
              <tip.icon className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <p className="text-xs text-white/80 leading-relaxed">{tip.text}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
