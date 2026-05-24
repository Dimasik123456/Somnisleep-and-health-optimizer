import { useState } from 'react';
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
import { Minus, Plus } from 'lucide-react';

export default function LogPage() {
  const { user } = useAuth();
  const { profile, refreshProfile } = useApp();
  const { t } = useLanguage();
  const [, setLocation] = useLocation();

  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [sleepHours, setSleepHours] = useState([7.5]);
  const [bedtime, setBedtime] = useState('22:30');
  const [wakeups, setWakeups] = useState(0);
  const [quality, setQuality] = useState([7]);
  const [mood, setMood] = useState('Good');
  const [stress, setStress] = useState([3]);
  const [water, setWater] = useState([2000]);
  const [coffees, setCoffees] = useState(1);
  const [screenTime, setScreenTime] = useState([30]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);

    try {
      // 1 — Insert the sleep log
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
        notes,
      });
      if (logError) throw logError;

      // 2 — Update XP/coins only if profile exists
      let earnedXp = 50;
      let earnedCoins = 5;
      if (sleepHours[0] >= 7) earnedXp += 20;
      if (quality[0] >= 8) { earnedXp += 10; earnedCoins += 10; }
      if (water[0] >= 2000) earnedXp += 10;

      if (profile) {
        const totalXp = profile.xp + earnedXp;
        const newLevel = Math.floor(totalXp / 500) + 1;
        const levelUpCoins = newLevel > profile.level ? 50 : 0;
        const totalCoins = profile.moon_coins + earnedCoins + levelUpCoins;

        const { error: profileError } = await supabase
          .from('profiles')
          .update({ xp: totalXp, level: newLevel, moon_coins: totalCoins })
          .eq('id', user.id);

        if (profileError) {
          console.error('Profile update error:', profileError.message);
        } else {
          await refreshProfile();
        }

        toast({
          title: t('success'),
          description: `+${earnedXp} XP  +${earnedCoins} 🪙${levelUpCoins > 0 ? `  🎉 Level Up! +${levelUpCoins} 🪙` : ''}`,
        });
      } else {
        toast({ title: t('success'), description: 'Sleep logged!' });
      }

      // Reset & navigate
      setLocation('/dashboard');
    } catch (error: any) {
      toast({
        title: t('error'),
        description: error.message || 'Failed to save log',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pb-4 animate-in fade-in duration-500" data-testid="page-log">
      <div className="flex justify-center py-4">
        <Moonagotchi
          sleepHours={sleepHours[0]}
          equippedAccessories={profile?.accessories ?? []}
          size="md"
        />
      </div>

      <form onSubmit={handleSubmit} className="px-4 space-y-5">

        {/* Date + Bedtime */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-white/60 text-xs">{t('date')}</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="bg-white/5 border-white/15 text-white rounded-xl h-10"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-white/60 text-xs">{t('bedtime')}</Label>
              <Input
                type="time"
                value={bedtime}
                onChange={(e) => setBedtime(e.target.value)}
                className="bg-white/5 border-white/15 text-white rounded-xl h-10"
                required
              />
            </div>
          </div>
        </div>

        {/* Sleep Hours */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
          <div className="flex justify-between items-center">
            <Label className="text-white/70 text-sm">{t('sleepHours')}</Label>
            <span className="text-primary font-bold text-lg">{sleepHours[0]}h</span>
          </div>
          <Slider value={sleepHours} onValueChange={setSleepHours} max={12} min={0.5} step={0.5} />
        </div>

        {/* Sleep Quality */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
          <div className="flex justify-between items-center">
            <Label className="text-white/70 text-sm">{t('sleepQuality')}</Label>
            <span className="text-primary font-bold text-lg">{quality[0]}/10</span>
          </div>
          <Slider value={quality} onValueChange={setQuality} max={10} min={1} step={1} />
        </div>

        {/* Mood + Wakeups */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-white/60 text-xs">{t('mood')}</Label>
              <Select value={mood} onValueChange={setMood}>
                <SelectTrigger className="bg-white/5 border-white/15 text-white rounded-xl h-10">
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
            <div className="space-y-1.5">
              <Label className="text-white/60 text-xs">{t('wakeups')}</Label>
              <Input
                type="number"
                min={0} max={10}
                value={wakeups}
                onChange={(e) => setWakeups(parseInt(e.target.value) || 0)}
                className="bg-white/5 border-white/15 text-white rounded-xl h-10"
              />
            </div>
          </div>
        </div>

        {/* Stress */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
          <div className="flex justify-between items-center">
            <Label className="text-white/70 text-sm">{t('stress')}</Label>
            <span className="text-primary font-bold text-lg">{stress[0]}/5</span>
          </div>
          <Slider value={stress} onValueChange={setStress} max={5} min={1} step={1} />
        </div>

        {/* Water */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
          <div className="flex justify-between items-center">
            <Label className="text-white/70 text-sm">{t('waterIntake')}</Label>
            <span className="text-primary font-bold text-lg">{water[0]} ml</span>
          </div>
          <Slider value={water} onValueChange={setWater} max={4000} min={0} step={250} />
        </div>

        {/* Screen time */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
          <div className="flex justify-between items-center">
            <Label className="text-white/70 text-sm">{t('screenTime')}</Label>
            <span className="text-primary font-bold text-lg">{screenTime[0]} {t('minutes')}</span>
          </div>
          <Slider value={screenTime} onValueChange={setScreenTime} max={180} min={0} step={5} />
        </div>

        {/* Coffees counter */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
          <Label className="text-white/70 text-sm block mb-3">{t('coffees')}</Label>
          <div className="flex items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => setCoffees(Math.max(0, coffees - 1))}
              className="w-10 h-10 rounded-full bg-white/10 border border-white/15 text-white flex items-center justify-center hover:bg-white/20 transition-all active:scale-90"
            >
              <Minus className="w-4 h-4" />
            </button>
            <div className="text-center">
              <span className="text-3xl font-bold text-white">{coffees}</span>
              <span className="text-sm text-white/40 ml-1">☕</span>
            </div>
            <button
              type="button"
              onClick={() => setCoffees(Math.min(10, coffees + 1))}
              className="w-10 h-10 rounded-full bg-white/10 border border-white/15 text-white flex items-center justify-center hover:bg-white/20 transition-all active:scale-90"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Notes */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1.5">
          <Label className="text-white/60 text-xs">{t('notes')}</Label>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="bg-white/5 border-white/15 text-white resize-none rounded-xl"
            rows={3}
            placeholder="Optional notes..."
          />
        </div>

        {/* Submit */}
        <Button
          type="submit"
          className="w-full h-12 text-base font-semibold bg-primary hover:bg-primary/85 text-white rounded-2xl shadow-[0_0_20px_rgba(139,92,246,0.45)] transition-all active:scale-95 active:shadow-none"
          disabled={saving}
        >
          {saving ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin inline-block" />
              {t('loading')}
            </span>
          ) : t('submitLog')}
        </Button>

      </form>
    </div>
  );
}
