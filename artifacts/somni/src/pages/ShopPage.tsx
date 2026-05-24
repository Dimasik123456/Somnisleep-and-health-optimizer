import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/hooks/useLanguage';
import { Moonagotchi } from '@/components/Moonagotchi';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { Lock, Unlock } from 'lucide-react';

const THEMES = [
  { id: 'Midnight', price: 0, color: 'bg-indigo-950' },
  { id: 'Aurora', price: 150, color: 'bg-teal-900' },
  { id: 'Nebula', price: 200, color: 'bg-fuchsia-900' },
  { id: 'Solstice', price: 300, color: 'bg-orange-950' },
];

const ACCESSORIES = [
  { id: 'Wizard Hat', price: 80 },
  { id: 'Sunglasses', price: 60 },
  { id: 'Crown', price: 120 },
  { id: 'Bow Tie', price: 50 },
  { id: 'Halo', price: 100 },
  { id: 'Shooting Star', price: 90 },
];

export default function ShopPage() {
  const { user } = useAuth();
  const { profile, refreshProfile } = useApp();
  const { t } = useLanguage();
  const [processing, setProcessing] = useState(false);

  const handleBuyOrEquipTheme = async (themeId: string, price: number) => {
    if (!user || !profile) return;
    
    // Assume user owns default
    const ownsTheme = price === 0 || profile.current_theme === themeId; // Simplified logic, ideally track purchased themes in array

    if (profile.current_theme === themeId) return; // already equipped

    setProcessing(true);
    try {
      if (!ownsTheme) {
        if (profile.moon_coins < price) {
          throw new Error("Not enough Moon Coins!");
        }
        
        // Buy and equip
        const { error } = await supabase.from('profiles').update({
          moon_coins: profile.moon_coins - price,
          current_theme: themeId
        }).eq('id', user.id);
        if (error) throw error;
        
        toast({ title: t('success'), description: `Purchased and equipped ${themeId} theme!` });
      } else {
        // Just equip
        const { error } = await supabase.from('profiles').update({
          current_theme: themeId
        }).eq('id', user.id);
        if (error) throw error;
        
        toast({ title: t('success'), description: `Equipped ${themeId} theme!` });
      }
      
      await refreshProfile();
    } catch (error: any) {
      toast({ title: t('error'), description: error.message, variant: 'destructive' });
    } finally {
      setProcessing(false);
    }
  };

  const handleBuyOrEquipAccessory = async (accId: string, price: number) => {
    if (!user || !profile) return;
    
    const ownsAccessory = profile.accessories.includes(accId);
    
    setProcessing(true);
    try {
      if (!ownsAccessory) {
        if (profile.moon_coins < price) {
          throw new Error("Not enough Moon Coins!");
        }
        
        const newAccessories = [...profile.accessories, accId];
        const { error } = await supabase.from('profiles').update({
          moon_coins: profile.moon_coins - price,
          accessories: newAccessories
        }).eq('id', user.id);
        
        if (error) throw error;
        toast({ title: t('success'), description: `Purchased ${accId}!` });
      } else {
        // Toggle equip
        const newAccessories = profile.accessories.filter(a => a !== accId); // unequip
        // If we want to allow equipping multiple, we could just remove it. 
        // For simplicity, tapping an owned item unequips it.
        const { error } = await supabase.from('profiles').update({
          accessories: newAccessories
        }).eq('id', user.id);
        
        if (error) throw error;
        toast({ title: t('success'), description: `Unequipped ${accId}` });
      }
      
      await refreshProfile();
    } catch (error: any) {
      toast({ title: t('error'), description: error.message, variant: 'destructive' });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="pb-24 px-4 pt-6 space-y-8 animate-in fade-in duration-500" data-testid="page-shop">
      
      <div className="flex flex-col items-center mb-6">
        <Moonagotchi 
          sleepHours={7} 
          equippedAccessories={profile?.accessories || []} 
          size="lg" 
        />
        <div className="mt-4 glass-panel px-6 py-2 rounded-full flex items-center gap-2">
          <span className="text-yellow-400 font-bold text-xl">🪙</span>
          <span className="text-white font-bold text-lg">{profile?.moon_coins || 0}</span>
        </div>
      </div>

      <section>
        <h2 className="text-xl font-bold mb-4 text-white pl-2">{t('themes')}</h2>
        <div className="grid grid-cols-2 gap-3">
          {THEMES.map(theme => {
            const isEquipped = profile?.current_theme === theme.id;
            // Simplified ownership check
            const isOwned = theme.price === 0 || profile?.current_theme === theme.id; 
            
            return (
              <div key={theme.id} className={`glass-panel p-4 rounded-2xl flex flex-col items-center text-center ${isEquipped ? 'border-primary/50 shadow-[0_0_15px_rgba(139,92,246,0.2)]' : ''}`}>
                <div className={`w-full h-16 rounded-xl mb-3 ${theme.color} border border-white/20`} />
                <span className="text-white font-medium mb-1">{theme.id}</span>
                <span className="text-xs text-white/60 mb-3">{theme.price === 0 ? t('free') : `🪙 ${theme.price}`}</span>
                
                <Button 
                  size="sm"
                  variant={isEquipped ? 'secondary' : 'default'}
                  className={`w-full ${isEquipped ? 'bg-white/10 text-white' : ''}`}
                  disabled={isEquipped || processing}
                  onClick={() => handleBuyOrEquipTheme(theme.id, theme.price)}
                >
                  {isEquipped ? t('equipped') : (isOwned ? t('equip') : t('buy'))}
                </Button>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold mb-4 text-white pl-2">{t('accessories')}</h2>
        <div className="grid grid-cols-2 gap-3">
          {ACCESSORIES.map(acc => {
            const isOwned = profile?.accessories.includes(acc.id);
            
            return (
              <div key={acc.id} className={`glass-panel p-4 rounded-2xl flex flex-col items-center text-center ${isOwned ? 'border-primary/30' : ''}`}>
                <div className="w-16 h-16 mb-2 relative flex items-center justify-center bg-white/5 rounded-xl">
                  {/* Miniature preview */}
                  <div className="scale-50 transform origin-center">
                    <Moonagotchi sleepHours={7} equippedAccessories={[acc.id]} size="md" />
                  </div>
                </div>
                <span className="text-white font-medium text-sm mb-1">{acc.id}</span>
                <span className="text-xs text-white/60 mb-3">🪙 {acc.price}</span>
                
                <Button 
                  size="sm"
                  variant={isOwned ? 'outline' : 'default'}
                  className="w-full text-xs"
                  disabled={processing}
                  onClick={() => handleBuyOrEquipAccessory(acc.id, acc.price)}
                >
                  {isOwned ? t('unequip') : t('buy')}
                </Button>
              </div>
            );
          })}
        </div>
      </section>

    </div>
  );
}
