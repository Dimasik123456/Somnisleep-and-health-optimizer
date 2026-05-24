import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/hooks/useLanguage';
import { Moonagotchi } from '@/components/Moonagotchi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';

export default function LogPage() {
  const { user } = useAuth();
  const { profile, refreshProfile } = useApp();
  const { t } = useLanguage();
  const [, setLocation] = useLocation();

  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [sleepHours, setSleepHours] = useState([7.5]);
  const [bedtime, setBedtime] = useState('22:30');
  const [wakeups, setWakeups] = useState(0);
  const [quality, setQuality] = useState([8]);
  const [mood, setMood] = useState('Good');
  const [stress, setStress] = useState([2]);
  const [water, setWater] = useState([2000]);
  const [coffees, setCoffees] = useState(1);
  const [screenTime, setScreenTime] = useState([30]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;
    setSaving(true);

    try {
      // Calculate XP and Coins
      let earnedXp = 50;
      let earnedCoins = 5;

      if (sleepHours[0] >= 7) earnedXp += 20;
      if (quality[0] >= 8) {
        earnedXp += 10;
        earnedCoins += 10;
      }
      if (water[0] >= 2000) earnedXp += 10;

      const totalXp = profile.xp + earnedXp;
      const newLevel = Math.floor(totalXp / 500) + 1;
      
      let levelUpCoins = 0;
      if (newLevel > profile.level) {
        levelUpCoins = 50;
      }

      const totalCoins = profile.moon_coins + earnedCoins + levelUpCoins;

      // Insert log
      const { error: logError } = await supabase.from('sleep_logs').insert({
        user_id: user.id,
        date,
        sleep_hours: sleepHours[0],
        bedtime,
        wakeups,
        quality: quality[0],
        mood,
        stress: stress[0],
        water_ml: water[0],
        coffees,
        screen_time_min: screenTime[0],
        notes
      });

      if (logError) throw logError;

      // Update profile
      const { error: profileError } = await supabase.from('profiles')
        .update({
          xp: totalXp,
          level: newLevel,
          moon_coins: totalCoins
        })
        .eq('id', user.id);

      if (profileError) throw profileError;

      await refreshProfile();

      toast({
        title: t('success'),
        description: `Logged! +${earnedXp} XP, +${earnedCoins} Coins${levelUpCoins > 0 ? ` (+${levelUpCoins} Level Up Bonus!)` : ''}`,
      });

      setLocation('/dashboard');

    } catch (error: any) {
      toast({
        title: t('error'),
        description: error.message || "Failed to save log",
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pb-24 animate-in fade-in duration-500" data-testid="page-log">
      <div className="flex justify-center mb-6">
        <Moonagotchi 
          sleepHours={sleepHours[0]} 
          equippedAccessories={profile?.accessories || []} 
          size="lg" 
        />
      </div>

      <div className="glass-panel p-6 rounded-3xl mx-4 mb-4">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-white/80">Date</Label>
              <Input 
                type="date" 
                value={date} 
                onChange={(e) => setDate(e.target.value)}
                className="bg-white/5 border-white/20 text-white"
                required
              />
            </div>
            <div className="space-y-2">
              <Label className="text-white/80">{t('bedtime')}</Label>
              <Input 
                type="time" 
                value={bedtime} 
                onChange={(e) => setBedtime(e.target.value)}
                className="bg-white/5 border-white/20 text-white"
                required
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between">
              <Label className="text-white/80">{t('sleepHours')}</Label>
              <span className="text-primary font-bold">{sleepHours[0]}h</span>
            </div>
            <Slider 
              value={sleepHours} 
              onValueChange={setSleepHours} 
              max={12} 
              step={0.5} 
              className="py-2"
            />
          </div>

          <div className="space-y-4">
            <div className="flex justify-between">
              <Label className="text-white/80">{t('sleepQuality')} (1-10)</Label>
              <span className="text-primary font-bold">{quality[0]}</span>
            </div>
            <Slider 
              value={quality} 
              onValueChange={setQuality} 
              max={10} 
              min={1}
              step={1} 
              className="py-2"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-white/80">{t('mood')}</Label>
              <Select value={mood} onValueChange={setMood}>
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Amazing">{t('amazing')}</SelectItem>
                  <SelectItem value="Good">{t('good')}</SelectItem>
                  <SelectItem value="Okay">{t('okay')}</SelectItem>
                  <SelectItem value="Bad">{t('bad')}</SelectItem>
                  <SelectItem value="Terrible">{t('terrible')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-white/80">{t('wakeups')}</Label>
              <Input 
                type="number" 
                min={0} max={10}
                value={wakeups} 
                onChange={(e) => setWakeups(parseInt(e.target.value) || 0)}
                className="bg-white/5 border-white/20 text-white"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between">
              <Label className="text-white/80">{t('stress')}</Label>
              <span className="text-primary font-bold">{stress[0]}/5</span>
            </div>
            <Slider 
              value={stress} 
              onValueChange={setStress} 
              max={5} 
              min={1}
              step={1} 
              className="py-2"
            />
          </div>

          <div className="space-y-4">
            <div className="flex justify-between">
              <Label className="text-white/80">{t('waterIntake')}</Label>
              <span className="text-primary font-bold">{water[0]} ml</span>
            </div>
            <Slider 
              value={water} 
              onValueChange={setWater} 
              max={4000} 
              min={0}
              step={250} 
              className="py-2"
            />
          </div>

          <div className="space-y-4">
            <div className="flex justify-between">
              <Label className="text-white/80">{t('screenTime')}</Label>
              <span className="text-primary font-bold">{screenTime[0]} min</span>
            </div>
            <Slider 
              value={screenTime} 
              onValueChange={setScreenTime} 
              max={180} 
              min={0}
              step={10} 
              className="py-2"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-white/80">{t('coffees')}</Label>
            <div className="flex items-center gap-4">
              <Button type="button" variant="outline" size="icon" onClick={() => setCoffees(Math.max(0, coffees - 1))} className="bg-white/5 border-white/20 text-white hover:bg-white/10">-</Button>
              <span className="text-xl font-bold w-8 text-center text-white">{coffees}</span>
              <Button type="button" variant="outline" size="icon" onClick={() => setCoffees(Math.min(8, coffees + 1))} className="bg-white/5 border-white/20 text-white hover:bg-white/10">+</Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-white/80">{t('notes')}</Label>
            <Textarea 
              value={notes} 
              onChange={(e) => setNotes(e.target.value)}
              className="bg-white/5 border-white/20 text-white resize-none"
              rows={3}
            />
          </div>

          <Button 
            type="submit" 
            className="w-full bg-primary hover:bg-primary/80 text-white shadow-[0_0_15px_rgba(139,92,246,0.5)] h-12 text-lg"
            disabled={saving}
          >
            {saving ? t('loading') : t('submitLog')}
          </Button>

        </form>
      </div>
    </div>
  );
}
