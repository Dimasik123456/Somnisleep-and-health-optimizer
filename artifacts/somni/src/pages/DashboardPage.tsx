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

      if (!error && data) {
        setLogs(data);
      }
      setLoading(false);
    };

    fetchLogs();
  }, [user]);

  const { streak, avgSleep, latestLog, chartData } = useMemo(() => {
    if (!logs.length) return { streak: 0, avgSleep: 0, latestLog: null, chartData: [] };

    // Fake simple streak calculation for demo purposes
    const streak = logs.length;
    const avgSleep = logs.reduce((sum, log) => sum + log.sleep_hours, 0) / logs.length;
    const latestLog = logs[logs.length - 1];

    const chartData = logs.map(log => ({
      date: format(parseISO(log.date), 'MMM dd'),
      hours: log.sleep_hours
    }));

    return { streak, avgSleep, latestLog, chartData };
  }, [logs]);

  const tips = useMemo(() => {
    if (!latestLog) return ["Log your first sleep to get personalized tips."];
    
    const generatedTips = [];
    if (avgSleep > 0 && avgSleep < 7) {
      generatedTips.push({ icon: Brain, text: "You're averaging less than 7 hours. Try to get to bed 30 mins earlier." });
    }
    if (latestLog.quality < 6) {
      generatedTips.push({ icon: Zap, text: "Your recent sleep quality is low. Try the Relax breathing exercise." });
    }
    if (latestLog.coffees >= 3) {
      generatedTips.push({ icon: Coffee, text: "High caffeine may be affecting your sleep. Try stopping by 2 PM." });
    }
    if (latestLog.screen_time_min >= 60) {
      generatedTips.push({ icon: Smartphone, text: "Reducing screen time before bed can help you fall asleep faster." });
    }
    if (streak >= 7) {
      generatedTips.push({ icon: Award, text: "Amazing! You've logged 7 days in a row!" });
    }

    if (generatedTips.length === 0) {
      generatedTips.push({ icon: Moonagotchi, text: "Your sleep habits look great! Keep it up." });
    }

    return generatedTips;
  }, [latestLog, avgSleep, streak]);

  if (loading) {
    return <div className="flex justify-center items-center h-full pt-20"><Loader2 className="animate-spin text-primary w-8 h-8" /></div>;
  }

  return (
    <div className="pb-24 px-4 space-y-6 animate-in fade-in duration-500" data-testid="page-dashboard">
      
      <div className="flex flex-col items-center mt-6">
        <Moonagotchi 
          sleepHours={avgSleep || 7} 
          equippedAccessories={profile?.accessories || []} 
          size="lg" 
        />
        <h2 className="text-xl font-bold mt-4 text-white">
          {profile?.username ? `${profile.username}'s Moon` : 'Your Moon'}
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="glass-panel p-4 rounded-2xl flex flex-col items-center justify-center text-center">
          <span className="text-sm text-white/60 mb-1">{t('streak')}</span>
          <div className="text-3xl font-bold text-primary flex items-center gap-2">
            <Zap className="text-yellow-400 w-6 h-6" /> {streak}
          </div>
        </div>
        <div className="glass-panel p-4 rounded-2xl flex flex-col items-center justify-center text-center">
          <span className="text-sm text-white/60 mb-1">{t('avgSleep')}</span>
          <div className="text-3xl font-bold text-primary flex items-center gap-1">
            {avgSleep.toFixed(1)}<span className="text-lg text-white/80">h</span>
          </div>
        </div>
      </div>

      <div className="glass-panel p-4 rounded-3xl pt-6">
        <h3 className="text-lg font-bold mb-4 text-white ml-2">Last 7 Days</h3>
        <div className="h-[200px] w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="rgba(255,255,255,0.3)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="rgba(255,255,255,0.3)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(20,20,30,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: 'white' }}
                  itemStyle={{ color: 'hsl(var(--primary))' }}
                />
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <Area type="monotone" dataKey="hours" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorHours)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-white/40 text-sm">
              No data yet
            </div>
          )}
        </div>
      </div>

      <div className="glass-panel p-5 rounded-3xl">
        <h3 className="text-lg font-bold mb-4 text-white flex items-center gap-2">
          <Brain className="w-5 h-5 text-primary" />
          {t('smartTips')}
        </h3>
        <div className="space-y-4">
          {tips.map((tip, i) => (
            <div key={i} className="flex gap-3 items-start bg-white/5 p-3 rounded-xl">
              {tip.icon && <tip.icon className="w-5 h-5 text-primary shrink-0 mt-0.5" />}
              <p className="text-sm text-white/90 leading-relaxed">{tip.text}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
