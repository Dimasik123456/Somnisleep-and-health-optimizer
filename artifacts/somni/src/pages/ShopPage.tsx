import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/hooks/useLanguage';
import { Moonagotchi } from '@/components/Moonagotchi';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

const THEMES = [
  { id: 'Midnight', price: 0, gradient: 'from-indigo-950 to-slate-900' },
  { id: 'Aurora',   price: 150, gradient: 'from-teal-900 to-cyan-950' },
  { id: 'Nebula',   price: 200, gradient: 'from-fuchsia-900 to-purple-950' },
  { id: 'Solstice', price: 300, gradient: 'from-orange-950 to-amber-900' },
];

const ACCESSORIES = [
  { id: 'Wizard Hat',    price: 80,  emoji: '🧙' },
  { id: 'Sunglasses',   price: 60,  emoji: '🕶️' },
  { id: 'Crown',        price: 120, emoji: '👑' },
  { id: 'Bow Tie',      price: 50,  emoji: '🎀' },
  { id: 'Halo',         price: 100, emoji: '😇' },
  { id: 'Shooting Star',price: 90,  emoji: '⭐' },
];

export default function ShopPage() {
  const { user } = useAuth();
  const { profile, refreshProfile } = useApp();
  const { t } = useLanguage();
  const [processing, setProcessing] = useState<string | null>(null);

  const accessories: string[] = profile?.accessories ?? [];
  const coins = profile?.moon_coins ?? 0;
  const currentTheme = profile?.current_theme ?? 'Midnight';

  const handleBuyOrEquipTheme = async (themeId: string, price: number) => {
    if (!user || !profile) {
      toast({ title: t('error'), description: 'Profile not loaded', variant: 'destructive' });
      return;
    }
    if (currentTheme === themeId) return;

    setProcessing(themeId);
    try {
      const isOwned = price === 0;
      if (!isOwned && coins < price) {
        throw new Error(t('notEnoughCoins'));
      }
      const update: Record<string, any> = { current_theme: themeId };
      if (!isOwned) update.moon_coins = coins - price;

      const { error } = await supabase.from('profiles').update(update).eq('id', user.id);
      if (error) throw error;

      await refreshProfile();
      toast({ title: t('success'), description: `${themeId} theme applied!` });
    } catch (error: any) {
      toast({ title: t('error'), description: error.message, variant: 'destructive' });
    } finally {
      setProcessing(null);
    }
  };

  const handleToggleAccessory = async (accId: string, price: number) => {
    if (!user || !profile) {
      toast({ title: t('error'), description: 'Profile not loaded', variant: 'destructive' });
      return;
    }

    setProcessing(accId);
    try {
      const owned = accessories.includes(accId);
      let newAccessories: string[];

      if (!owned) {
        if (coins < price) throw new Error(t('notEnoughCoins'));
        newAccessories = [...accessories, accId];
        const { error } = await supabase.from('profiles').update({
          moon_coins: coins - price,
          accessories: newAccessories,
        }).eq('id', user.id);
        if (error) throw error;
        toast({ title: t('success'), description: `${accId} purchased & equipped!` });
      } else {
        newAccessories = accessories.filter(a => a !== accId);
        const { error } = await supabase.from('profiles').update({
          accessories: newAccessories,
        }).eq('id', user.id);
        if (error) throw error;
        toast({ title: t('success'), description: `${accId} removed.` });
      }

      await refreshProfile();
    } catch (error: any) {
      toast({ title: t('error'), description: error.message, variant: 'destructive' });
    } finally {
      setProcessing(null);
    }
  };

  return (
    <div className="pb-4 px-4 pt-4 space-y-6 animate-in fade-in duration-500" data-testid="page-shop">

      {/* Moonagotchi + coins */}
      <div className="flex flex-col items-center">
        <Moonagotchi
          sleepHours={7}
          equippedAccessories={accessories}
          size="md"
        />
        <div className="mt-3 bg-white/8 border border-white/10 px-5 py-2 rounded-2xl flex items-center gap-2">
          <span className="text-yellow-400 text-lg">🪙</span>
          <span className="text-white font-bold text-lg">{coins}</span>
          <span className="text-white/40 text-xs">{t('moonCoins')}</span>
        </div>
      </div>

      {/* Themes */}
      <section>
        <h2 className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-3 pl-1">{t('themes')}</h2>
        <div className="grid grid-cols-2 gap-3">
          {THEMES.map(theme => {
            const isEquipped = currentTheme === theme.id;
            const isOwned = theme.price === 0 || isEquipped;
            const busy = processing === theme.id;

            return (
              <div
                key={theme.id}
                className={`bg-white/5 backdrop-blur-md border rounded-2xl p-3.5 flex flex-col items-center text-center transition-all ${
                  isEquipped ? 'border-primary/50 shadow-[0_0_14px_rgba(139,92,246,0.2)]' : 'border-white/8'
                }`}
              >
                <div className={`w-full h-14 rounded-xl mb-2.5 bg-gradient-to-br ${theme.gradient} border border-white/10`} />
                <span className="text-white text-sm font-semibold">{theme.id}</span>
                <span className="text-[10px] text-white/40 mb-3">
                  {theme.price === 0 ? t('free') : `🪙 ${theme.price}`}
                </span>
                <button
                  disabled={isEquipped || busy || !profile}
                  onClick={() => handleBuyOrEquipTheme(theme.id, theme.price)}
                  className={`w-full py-1.5 rounded-xl text-xs font-semibold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${
                    isEquipped
                      ? 'bg-white/10 text-white/60'
                      : 'bg-primary hover:bg-primary/85 text-white shadow-[0_0_12px_rgba(139,92,246,0.3)]'
                  }`}
                >
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : isEquipped ? t('equipped') : (isOwned ? t('equip') : t('buy'))}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Accessories */}
      <section>
        <h2 className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-3 pl-1">{t('accessories')}</h2>
        <div className="grid grid-cols-2 gap-3">
          {ACCESSORIES.map(acc => {
            const isOwned = accessories.includes(acc.id);
            const busy = processing === acc.id;

            return (
              <div
                key={acc.id}
                className={`bg-white/5 backdrop-blur-md border rounded-2xl p-3.5 flex flex-col items-center text-center transition-all ${
                  isOwned ? 'border-primary/35 bg-primary/6' : 'border-white/8'
                }`}
              >
                <div className="w-14 h-14 mb-2 flex items-center justify-center bg-white/5 rounded-xl text-3xl">
                  {acc.emoji}
                </div>
                <span className="text-white text-sm font-semibold">{acc.id}</span>
                <span className="text-[10px] text-white/40 mb-3">🪙 {acc.price}</span>

                <button
                  disabled={busy || !profile}
                  onClick={() => handleToggleAccessory(acc.id, acc.price)}
                  className={`w-full py-1.5 rounded-xl text-xs font-semibold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${
                    isOwned
                      ? 'bg-white/10 hover:bg-white/15 border border-white/15 text-white/70'
                      : 'bg-primary hover:bg-primary/85 text-white shadow-[0_0_12px_rgba(139,92,246,0.3)]'
                  }`}
                >
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : isOwned ? t('unequip') : t('buy')}
                </button>
              </div>
            );
          })}
        </div>
      </section>

    </div>
  );
}
