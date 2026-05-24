import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/hooks/useLanguage';
import { Trophy, Star, Droplet, Coffee, Smartphone, Clock, Moon, CheckCircle2 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

export default function BadgesPage() {
  const { user } = useAuth();
  const { profile } = useApp();
  const { t } = useLanguage();
  
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchLogs = async () => {
      const { data } = await supabase.from('sleep_logs').select('*').eq('user_id', user.id);
      if (data) setLogs(data);
      setLoading(false);
    };
    fetchLogs();
  }, [user]);

  // Compute badges
  const hasFirstDream = logs.length > 0;
  const has3DayStreak = logs.length >= 3; // Simplified for demo
  const hasWeekWarrior = logs.length >= 7; // Simplified
  const hasEarlyBird = logs.some(l => parseInt(l.bedtime.split(':')[0]) < 22 && parseInt(l.bedtime.split(':')[0]) > 12);
  const hasSleepChamp = logs.some(l => l.sleep_hours >= 8 && l.quality >= 9);
  const hasHydrationPro = logs.some(l => l.water_ml >= 3000);
  const hasNightOwl = logs.some(l => parseInt(l.bedtime.split(':')[0]) >= 0 && parseInt(l.bedtime.split(':')[0]) < 4);
  const hasCaffeineFree = logs.some(l => l.coffees === 0);
  const hasScreenDetox = logs.some(l => l.screen_time_min === 0);
  const hasLevel5 = (profile?.level || 1) >= 5;

  const BADGES = [
    { id: 'first', icon: Moon, name: "First Dream", desc: "Log your first sleep entry", unlocked: hasFirstDream },
    { id: 'streak3', icon: Star, name: "3-Day Streak", desc: "Log 3 days in a row", unlocked: has3DayStreak },
    { id: 'streak7', icon: Trophy, name: "Week Warrior", desc: "Log 7 days in a row", unlocked: hasWeekWarrior },
    { id: 'early', icon: Clock, name: "Early Bird", desc: "Bedtime before 10pm", unlocked: hasEarlyBird },
    { id: 'champ', icon: CheckCircle2, name: "Sleep Champion", desc: "8+ hours sleep quality 9+", unlocked: hasSleepChamp },
    { id: 'water', icon: Droplet, name: "Hydration Pro", desc: "3000ml water in one day", unlocked: hasHydrationPro },
    { id: 'owl', icon: Moon, name: "Night Owl", desc: "Log at midnight or later", unlocked: hasNightOwl },
    { id: 'nocaf', icon: Coffee, name: "Caffeine Free", desc: "A day with 0 coffees logged", unlocked: hasCaffeineFree },
    { id: 'noscreen', icon: Smartphone, name: "Screen Detox", desc: "0 screen time logged", unlocked: hasScreenDetox },
    { id: 'lvl5', icon: Trophy, name: "Level 5", desc: "Reach level 5", unlocked: hasLevel5 },
  ];

  const currentXp = profile?.xp || 0;
  const xpInCurrentLevel = currentXp % 500;
  const progressPercent = (xpInCurrentLevel / 500) * 100;

  return (
    <div className="pb-24 px-4 pt-6 space-y-8 animate-in fade-in duration-500" data-testid="page-badges">
      
      <section className="glass-panel p-6 rounded-3xl flex flex-col items-center text-center">
        <div className="w-20 h-20 rounded-full bg-primary/20 border-2 border-primary flex items-center justify-center mb-4 shadow-[0_0_20px_rgba(139,92,246,0.3)]">
          <span className="text-3xl font-bold text-white">{profile?.level || 1}</span>
        </div>
        <h2 className="text-xl font-bold text-white mb-2">{profile?.username || 'User'}</h2>
        
        <div className="w-full mt-4 space-y-2">
          <div className="flex justify-between text-sm text-white/80">
            <span>{currentXp} XP</span>
            <span>{Math.floor(currentXp/500)*500 + 500} XP</span>
          </div>
          <Progress value={progressPercent} className="h-3 bg-white/10" indicatorClassName="bg-primary shadow-[0_0_10px_rgba(139,92,246,0.8)]" />
          <p className="text-xs text-white/50 text-right mt-1">{500 - xpInCurrentLevel} XP to next level</p>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold mb-4 text-white pl-2">{t('achievements')}</h2>
        <div className="grid grid-cols-2 gap-3">
          {BADGES.map(badge => (
            <div 
              key={badge.id} 
              className={`glass-panel p-4 rounded-2xl flex flex-col gap-2 transition-all ${badge.unlocked ? 'border-primary/40 shadow-[0_0_15px_rgba(139,92,246,0.15)] bg-primary/10' : 'opacity-60 grayscale'}`}
            >
              <div className={`p-2 rounded-xl w-fit ${badge.unlocked ? 'bg-primary/20 text-primary' : 'bg-white/10 text-white/50'}`}>
                <badge.icon className="w-6 h-6" />
              </div>
              <h3 className="text-white font-bold text-sm leading-tight">{badge.name}</h3>
              <p className="text-white/60 text-xs leading-snug">{badge.desc}</p>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}
