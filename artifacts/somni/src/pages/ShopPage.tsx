import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/hooks/useLanguage';
import { Moonagotchi, type MoonSkin } from '@/components/Moonagotchi';
import { toast } from '@/hooks/use-toast';
import { Loader2, ShoppingBag } from 'lucide-react';
import { updateProfile } from '@/lib/api';
import confetti from 'canvas-confetti';

const MAX_EQUIPPED = 3;

const THEMES = [
  { id: 'Midnight', price: 0,   gradient: 'from-indigo-950 to-slate-900' },
  { id: 'Aurora',   price: 150, gradient: 'from-teal-900 to-cyan-950'    },
  { id: 'Nebula',   price: 200, gradient: 'from-fuchsia-900 to-purple-950'},
  { id: 'Solstice', price: 300, gradient: 'from-orange-950 to-amber-900'  },
];

const ACCESSORIES: { id: string; price: number; descEn: string; descUa: string }[] = [
  { id: 'Wizard Hat',    price: 80,  descEn: 'Cast cosmic spells',    descUa: 'Зоряний чаклун'       },
  { id: 'Sunglasses',   price: 60,  descEn: 'Too cool for daylight',  descUa: 'Стильні окуляри'      },
  { id: 'Crown',        price: 120, descEn: 'Rule the night sky',     descUa: 'Корона ночі'          },
  { id: 'Bow Tie',      price: 50,  descEn: 'Moonlight formal wear',  descUa: 'Вечірній краватка'    },
  { id: 'Halo',         price: 100, descEn: 'Heavenly sleep vibes',   descUa: 'Небесний відпочинок'  },
  { id: 'Shooting Star',price: 90,  descEn: 'A wish every night',     descUa: 'Зоряне бажання'      },
];

const SKINS: { id: MoonSkin; price: number; labelKey: string; descKey: string }[] = [
  { id: 'default', price: 0,   labelKey: 'skinDefault', descKey: 'skinDefaultDesc' },
  { id: 'cheese',  price: 75,  labelKey: 'skinCheese',  descKey: 'skinCheeseDesc'  },
  { id: 'galaxy',  price: 180, labelKey: 'skinGalaxy',  descKey: 'skinGalaxyDesc'  },
  { id: 'neon',    price: 150, labelKey: 'skinNeon',    descKey: 'skinNeonDesc'    },
];

function fireConfetti() {
  confetti({ particleCount: 90, spread: 75, origin: { y: 0.55 }, colors: ['#8b5cf6','#a78bfa','#c4b5fd','#fbbf24','#34d399','#f9a8d4'], startVelocity: 28, scalar: 0.95 });
}

export default function ShopPage() {
  const { profile, refreshProfile } = useApp();
  const { t, language } = useLanguage();
  const [processing, setProcessing] = useState<string | null>(null);

  const equipped:      string[]  = profile?.accessories       ?? [];
  const owned:         string[]  = profile?.owned_accessories ?? [];
  const coins                    = profile?.moon_coins        ?? 0;
  const currentTheme             = profile?.current_theme     ?? 'Midnight';
  const currentSkin: MoonSkin    = (profile?.current_skin as MoonSkin) ?? 'default';
  const ownedSkins:  string[]    = profile?.owned_skins       ?? ['default'];

  const slotsUsed = equipped.length;

  // ── Theme handlers ──────────────────────────────────────────────────────────
  const handleTheme = async (themeId: string, price: number) => {
    if (!profile || currentTheme === themeId) return;
    setProcessing(themeId);
    try {
      if (price > 0 && coins < price) throw new Error(t('notEnoughCoins'));
      const update: Record<string, unknown> = { current_theme: themeId };
      if (price > 0) update.moon_coins = coins - price;
      await updateProfile(update);
      await refreshProfile();
      if (price > 0) fireConfetti();
      toast({ title: t('themeApplied') });
    } catch (e: any) {
      toast({ title: t('error'), description: e.message, variant: 'destructive' });
    } finally { setProcessing(null); }
  };

  // ── Accessory handlers ──────────────────────────────────────────────────────
  const handleBuyAccessory = async (accId: string, price: number) => {
    if (!profile) return;
    setProcessing(accId);
    try {
      if (coins < price) throw new Error(t('notEnoughCoins'));
      const newOwned     = [...owned, accId];
      const newEquipped  = slotsUsed < MAX_EQUIPPED ? [...equipped, accId] : equipped;
      await updateProfile({ moon_coins: coins - price, owned_accessories: newOwned, accessories: newEquipped });
      await refreshProfile();
      fireConfetti();
      const autoEquipped = slotsUsed < MAX_EQUIPPED;
      toast({
        title: '🎉 ' + t('success'),
        description: autoEquipped
          ? (language === 'ua' ? `${accId} куплено та надіто!` : `${accId} bought & equipped!`)
          : (language === 'ua' ? `${accId} куплено! Звільни слот, щоб надіти.` : `${accId} bought! Free a slot to equip.`),
      });
    } catch (e: any) {
      toast({ title: t('error'), description: e.message, variant: 'destructive' });
    } finally { setProcessing(null); }
  };

  const handleEquip = async (accId: string) => {
    if (!profile) return;
    if (slotsUsed >= MAX_EQUIPPED) {
      toast({ title: language === 'ua' ? '🚫 Усі слоти зайняті' : '🚫 All slots full', description: language === 'ua' ? 'Зніми один аксесуар, щоб надіти інший.' : 'Unequip one accessory to equip another.', variant: 'destructive' });
      return;
    }
    setProcessing(accId);
    try {
      await updateProfile({ accessories: [...equipped, accId] });
      await refreshProfile();
      toast({ title: t('success'), description: language === 'ua' ? `${accId} надіто!` : `${accId} equipped!` });
    } catch (e: any) {
      toast({ title: t('error'), description: e.message, variant: 'destructive' });
    } finally { setProcessing(null); }
  };

  const handleUnequip = async (accId: string) => {
    if (!profile) return;
    setProcessing(accId);
    try {
      await updateProfile({ accessories: equipped.filter(a => a !== accId) });
      await refreshProfile();
      toast({ title: t('success'), description: language === 'ua' ? `${accId} знято.` : `${accId} unequipped.` });
    } catch (e: any) {
      toast({ title: t('error'), description: e.message, variant: 'destructive' });
    } finally { setProcessing(null); }
  };

  // ── Skin handler ─────────────────────────────────────────────────────────────
  const handleSkin = async (skinId: MoonSkin, price: number) => {
    if (!profile || currentSkin === skinId) return;
    setProcessing(skinId);
    try {
      const isOwned = ownedSkins.includes(skinId) || price === 0;
      const update: Record<string, unknown> = { current_skin: skinId };
      if (!isOwned) {
        if (coins < price) throw new Error(t('notEnoughCoins'));
        update.moon_coins  = coins - price;
        update.owned_skins = [...ownedSkins, skinId];
      }
      await updateProfile(update);
      await refreshProfile();
      if (!isOwned) fireConfetti();
      toast({ title: t('success'), description: `${skinId} skin equipped!` });
    } catch (e: any) {
      toast({ title: t('error'), description: e.message, variant: 'destructive' });
    } finally { setProcessing(null); }
  };

  return (
    <div className="pb-4 px-4 pt-4 space-y-5 animate-in fade-in duration-500" data-testid="page-shop">

      {/* Preview moon + coins */}
      <div className="flex flex-col items-center">
        <Moonagotchi sleepHours={7} equippedAccessories={equipped} skin={currentSkin} size="md" />
        <div className="mt-5 bg-white/6 border border-white/10 px-5 py-2 rounded-2xl flex items-center gap-2">
          <span className="text-yellow-400 text-lg">🪙</span>
          <span className="text-white font-bold text-lg">{coins}</span>
          <span className="text-white/40 text-sm">{t('moonCoins')}</span>
        </div>
      </div>

      {/* ── Moon Skins ───────────────────────────────── */}
      <section>
        <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">{t('moonSkins')}</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {SKINS.map(skin => {
            const isEquipped = currentSkin === skin.id;
            const isOwned    = ownedSkins.includes(skin.id) || skin.price === 0;
            const busy       = processing === skin.id;
            return (
              <div key={skin.id} className={`bg-white/4 border rounded-2xl p-3 flex flex-col items-center text-center transition-all ${isEquipped ? 'border-primary/45 shadow-[0_0_14px_rgba(139,92,246,0.2)]' : 'border-white/7'}`}>
                <div className="w-14 h-14 mb-2 pointer-events-none">
                  <Moonagotchi sleepHours={7} equippedAccessories={[]} skin={skin.id} size="sm" />
                </div>
                <span className="text-white text-sm font-semibold">{t(skin.labelKey as any)}</span>
                <span className="text-[10px] text-white/35 mb-3">{skin.price === 0 ? t('free') : `🪙 ${skin.price}`}</span>
                <button disabled={isEquipped || busy || !profile} onClick={() => handleSkin(skin.id, skin.price)}
                  className={`w-full py-2 rounded-xl text-xs font-semibold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${isEquipped ? 'bg-white/8 text-white/50' : 'bg-primary hover:bg-primary/85 text-white shadow-[0_0_12px_rgba(139,92,246,0.3)]'}`}>
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto"/> : isEquipped ? t('equipped') : isOwned ? t('equip') : t('buy')}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Themes ───────────────────────────────────── */}
      <section>
        <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">{t('themes')}</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {THEMES.map(theme => {
            const isEquipped = currentTheme === theme.id;
            const isOwned    = theme.price === 0 || isEquipped;
            const busy       = processing === theme.id;
            return (
              <div key={theme.id} className={`bg-white/4 border rounded-2xl p-3 flex flex-col items-center text-center transition-all ${isEquipped ? 'border-primary/45 shadow-[0_0_14px_rgba(139,92,246,0.2)]' : 'border-white/7'}`}>
                <div className={`w-full h-12 rounded-xl mb-2.5 bg-gradient-to-br ${theme.gradient} border border-white/8`} />
                <span className="text-white text-sm font-semibold">{theme.id}</span>
                <span className="text-[10px] text-white/35 mb-3">{theme.price === 0 ? t('free') : `🪙 ${theme.price}`}</span>
                <button disabled={isEquipped || busy || !profile} onClick={() => handleTheme(theme.id, theme.price)}
                  className={`w-full py-2 rounded-xl text-xs font-semibold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${isEquipped ? 'bg-white/8 text-white/50' : 'bg-primary hover:bg-primary/85 text-white shadow-[0_0_12px_rgba(139,92,246,0.3)]'}`}>
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto"/> : isEquipped ? t('equipped') : isOwned ? t('equip') : t('buy')}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Accessories ──────────────────────────────── */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t('accessories')}</h2>
          <span className="text-[10px] text-white/30">{slotsUsed}/{MAX_EQUIPPED} {language === 'ua' ? 'слоти' : 'slots'}</span>
        </div>

        {/* Slot indicators */}
        <div className="flex gap-2 mb-4">
          {Array.from({ length: MAX_EQUIPPED }).map((_, i) => {
            const acc = equipped[i];
            return (
              <div key={i} className={`flex-1 h-10 rounded-xl border flex items-center justify-center text-xs transition-all ${
                acc
                  ? 'bg-primary/15 border-primary/40 text-white font-medium shadow-[0_0_8px_rgba(139,92,246,0.2)]'
                  : 'bg-white/3 border-white/8 text-white/20 border-dashed'
              }`}>
                {acc ? (
                  <span className="text-[10px] px-1 truncate">{acc.split(' ')[0]}</span>
                ) : (
                  <ShoppingBag className="w-3.5 h-3.5" />
                )}
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {ACCESSORIES.map(acc => {
            const isOwned    = owned.includes(acc.id);
            const isEquipped = equipped.includes(acc.id);
            const isFull     = slotsUsed >= MAX_EQUIPPED && !isEquipped;
            const busy       = processing === acc.id;

            return (
              <div key={acc.id} className={`bg-white/4 border rounded-2xl p-3 flex flex-col items-center text-center transition-all ${
                isEquipped ? 'border-primary/45 shadow-[0_0_12px_rgba(139,92,246,0.18)]'
                : isOwned  ? 'border-white/15'
                : 'border-white/7'
              }`}>
                {/* Mini moon preview with only this accessory */}
                <div className="w-14 h-14 mb-2 pointer-events-none">
                  <Moonagotchi sleepHours={7} equippedAccessories={[acc.id]} skin={currentSkin} size="sm" />
                </div>

                <span className="text-white text-xs font-semibold leading-tight">{acc.id}</span>
                <span className="text-[9px] text-white/35 mb-1">{language === 'ua' ? acc.descUa : acc.descEn}</span>
                <span className={`text-[10px] font-semibold mb-2.5 ${isOwned ? 'text-green-400' : 'text-yellow-400'}`}>
                  {isOwned ? (language === 'ua' ? '✓ Куплено' : '✓ Owned') : `🪙 ${acc.price}`}
                </span>

                {/* Action button(s) */}
                {!isOwned && (
                  <button disabled={busy || !profile} onClick={() => handleBuyAccessory(acc.id, acc.price)}
                    className="w-full py-2 rounded-xl text-xs font-semibold bg-primary hover:bg-primary/85 text-white shadow-[0_0_10px_rgba(139,92,246,0.3)] transition-all active:scale-95 disabled:opacity-50">
                    {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto"/> : `${t('buy')} 🪙${acc.price}`}
                  </button>
                )}

                {isOwned && !isEquipped && (
                  <button disabled={busy || !profile || isFull} onClick={() => handleEquip(acc.id)}
                    className={`w-full py-2 rounded-xl text-xs font-semibold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${
                      isFull
                        ? 'bg-white/6 border border-white/10 text-white/30'
                        : 'bg-white/10 hover:bg-white/18 border border-white/15 text-white'
                    }`}>
                    {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto"/>
                      : isFull ? (language === 'ua' ? '🚫 Слоти' : '🚫 Full') : t('equip')}
                  </button>
                )}

                {isOwned && isEquipped && (
                  <button disabled={busy || !profile} onClick={() => handleUnequip(acc.id)}
                    className="w-full py-2 rounded-xl text-xs font-semibold bg-primary/20 hover:bg-primary/30 border border-primary/40 text-primary transition-all active:scale-95 disabled:opacity-50">
                    {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto"/> : t('unequip')}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

    </div>
  );
}
