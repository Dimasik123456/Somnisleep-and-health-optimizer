import { useState, useCallback } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/hooks/useLanguage';
import { Moonagotchi, type MoonSkin, type MoonFace } from '@/components/Moonagotchi';
import { ThemePreviewOverlay, type PreviewTheme } from '@/components/ThemePreviewOverlay';
import { toast } from '@/hooks/use-toast';
import { Loader2, ShoppingBag, Eye } from 'lucide-react';
import { updateProfile } from '@/lib/api';
import confetti from 'canvas-confetti';

const MAX_EQUIPPED = 3;

const THEMES = [
  {
    id: 'midnight',
    nameKey: 'themeMidnight',
    styleKey: 'styleSpace',
    price: 0,
    wallpaperClass: 'theme-midnight',
    previewStyle: {
      background: 'radial-gradient(ellipse 70% 50% at 50% 20%, rgba(100,60,200,0.4) 0%, transparent 70%), linear-gradient(160deg, #060814 0%, #0a0e28 100%)',
    },
    accentColor: '#8b5cf6',
  },
  {
    id: 'aurora',
    nameKey: 'themeAurora',
    styleKey: 'styleNorthernLights',
    price: 150,
    wallpaperClass: 'theme-aurora',
    previewStyle: {
      background: 'linear-gradient(160deg, #020d08 0%, #03281a 50%, #02151a 100%)',
      boxShadow: 'inset 0 0 30px rgba(0,200,130,0.35)',
    },
    accentColor: '#00d4a0',
  },
  {
    id: 'pixel8',
    nameKey: 'themePixel8',
    styleKey: 'stylePixelArt',
    price: 200,
    wallpaperClass: 'theme-pixel8',
    previewStyle: {
      background: 'repeating-linear-gradient(0deg,rgba(0,0,0,0.25) 0px,rgba(0,0,0,0.25) 2px,transparent 2px,transparent 8px),repeating-linear-gradient(90deg,rgba(0,80,180,0.15) 0px,rgba(0,80,180,0.15) 16px,rgba(0,20,60,0.5) 16px,rgba(0,20,60,0.5) 32px)',
      backgroundColor: '#001040',
    },
    accentColor: '#38a8ff',
  },
  {
    id: 'aero',
    nameKey: 'themeAero',
    styleKey: 'styleAeroGlass',
    price: 250,
    wallpaperClass: 'theme-aero',
    previewStyle: {
      background: 'radial-gradient(ellipse 80% 70% at 40% 30%, rgba(120,180,255,0.7) 0%, rgba(60,120,220,0.3) 50%, transparent 80%), linear-gradient(160deg, #1a3a6e 0%, #071428 100%)',
    },
    accentColor: '#38beff',
  },
  {
    id: 'vaporwave',
    nameKey: 'themeVaporwave',
    styleKey: 'styleVaporwave',
    price: 280,
    wallpaperClass: 'theme-vaporwave',
    previewStyle: {
      background: 'linear-gradient(180deg, #1a0030 0%, #2d0050 25%, #ff2d78 50%, #c040f0 70%, #4000a0 100%)',
    },
    accentColor: '#ff40e0',
  },
  {
    id: 'matrix',
    nameKey: 'themeMatrix',
    styleKey: 'styleMatrix',
    price: 300,
    wallpaperClass: 'theme-matrix',
    previewStyle: {
      background: '#000d00',
      backgroundImage: 'repeating-linear-gradient(90deg,rgba(0,200,0,0.1) 0px,rgba(0,200,0,0.1) 1px,transparent 1px,transparent 18px),repeating-linear-gradient(180deg,rgba(0,255,0,0) 0%,rgba(0,220,0,0.2) 10%,rgba(0,255,0,0) 20%)',
    },
    accentColor: '#00e600',
  },
  {
    id: 'nebula',
    nameKey: 'themaNebula',
    styleKey: 'styleNebula',
    price: 200,
    wallpaperClass: 'theme-nebula',
    previewStyle: {
      background: 'radial-gradient(ellipse 70% 60% at 30% 40%, rgba(180,0,255,0.6) 0%, transparent 60%),radial-gradient(ellipse 60% 50% at 75% 60%, rgba(100,0,200,0.5) 0%, transparent 55%),linear-gradient(135deg, #0d0020 0%, #0a001a 100%)',
    },
    accentColor: '#c040ff',
  },
  {
    id: 'solstice',
    nameKey: 'themeSolstice',
    styleKey: 'styleSolarFlare',
    price: 300,
    wallpaperClass: 'theme-solstice',
    previewStyle: {
      background: 'radial-gradient(ellipse 80% 70% at 50% 10%, rgba(255,160,0,0.8) 0%, rgba(200,60,0,0.4) 40%, transparent 70%),linear-gradient(160deg, #1a0800 0%, #0f0500 100%)',
    },
    accentColor: '#ff8c00',
  },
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
  { id: 'panda',   price: 130, labelKey: 'skinPanda',   descKey: 'skinPandaDesc'   },
  { id: 'slime',   price: 160, labelKey: 'skinSlime',   descKey: 'skinSlimeDesc'   },
];

const FACES: { id: MoonFace; price: number; labelKey: string; descKey: string }[] = [
  { id: 'default',     price: 0,   labelKey: 'faceDefault',     descKey: 'faceDefaultDesc'     },
  { id: 'countryball', price: 100, labelKey: 'faceCountryball', descKey: 'faceCountryballDesc' },
  { id: 'realistic',   price: 120, labelKey: 'faceRealistic',   descKey: 'faceRealisticDesc'   },
  { id: 'anime',       price: 150, labelKey: 'faceAnime',       descKey: 'faceAnimeDesc'       },
];

type ShopTab = 'skins' | 'faces' | 'themes' | 'accessories';

function fireConfetti() {
  confetti({ particleCount: 90, spread: 75, origin: { y: 0.55 }, colors: ['#8b5cf6','#a78bfa','#c4b5fd','#fbbf24','#34d399','#f9a8d4'], startVelocity: 28, scalar: 0.95 });
}

export default function ShopPage() {
  const { profile, refreshProfile } = useApp();
  const { t, language } = useLanguage();
  const [processing, setProcessing] = useState<string | null>(null);
  const [previewTheme, setPreviewTheme] = useState<PreviewTheme | null>(null);
  const [activeTab, setActiveTab] = useState<ShopTab>('skins');

  const equipped:      string[]  = profile?.accessories       ?? [];
  const owned:         string[]  = profile?.owned_accessories ?? [];
  const coins                    = profile?.moon_coins        ?? 0;
  const currentTheme             = (profile?.current_theme    ?? 'midnight').toLowerCase();
  const currentSkin: MoonSkin    = (profile?.current_skin as MoonSkin) ?? 'default';
  const ownedSkins:  string[]    = profile?.owned_skins       ?? ['default'];
  const currentFace: MoonFace    = (profile?.current_face as MoonFace) ?? 'default';
  const ownedFaces:  string[]    = profile?.owned_faces       ?? ['default'];
  const ownedThemes: string[]    = profile?.owned_themes      ?? ['midnight'];

  const slotsUsed = equipped.length;

  // ── Theme handlers ──────────────────────────────────────────────────────────
  // Returns true on success, false on failure (so preview confirm can be transactional)
  const handleBuyOrEquipTheme = async (themeId: string, price: number): Promise<boolean> => {
    if (!profile || currentTheme === themeId) return false;
    setProcessing(themeId);
    try {
      const isOwned = ownedThemes.includes(themeId) || price === 0;
      const update: Record<string, unknown> = { current_theme: themeId };
      if (!isOwned) {
        if (coins < price) throw new Error(t('notEnoughCoins'));
        update.moon_coins  = coins - price;
        update.owned_themes = [...ownedThemes, themeId];
      }
      await updateProfile(update);
      await refreshProfile();
      if (!isOwned) fireConfetti();
      toast({ title: t('themeApplied') });
      return true;
    } catch (e: any) {
      toast({ title: t('error'), description: e.message, variant: 'destructive' });
      return false;
    } finally { setProcessing(null); }
  };

  // ── Preview confirm (called from overlay's Apply/Buy button) ────────────────
  // Throws on failure so the overlay can keep confirmedRef=false and restore the old theme
  const handleConfirmPreview = useCallback(async () => {
    if (!previewTheme) return;
    const success = await handleBuyOrEquipTheme(previewTheme.id, previewTheme.price);
    if (success) {
      setPreviewTheme(null);
    } else {
      throw new Error('theme_apply_failed');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewTheme]);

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

  // ── Face handler ─────────────────────────────────────────────────────────────
  const handleFace = async (faceId: MoonFace, price: number) => {
    if (!profile || currentFace === faceId) return;
    setProcessing(`face:${faceId}`);
    try {
      const isOwned = ownedFaces.includes(faceId) || price === 0;
      const update: Record<string, unknown> = { current_face: faceId };
      if (!isOwned) {
        if (coins < price) throw new Error(t('notEnoughCoins'));
        update.moon_coins  = coins - price;
        update.owned_faces = [...ownedFaces, faceId];
      }
      await updateProfile(update);
      await refreshProfile();
      if (!isOwned) fireConfetti();
      toast({ title: t('success'), description: `${faceId} face equipped!` });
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
    <>
    {/* Full-screen theme preview overlay */}
    {previewTheme && (
      <ThemePreviewOverlay
        theme={previewTheme}
        isOwned={ownedThemes.includes(previewTheme.id) || previewTheme.price === 0}
        isEquipped={currentTheme === previewTheme.id}
        coins={coins}
        processing={processing === previewTheme.id}
        onConfirm={handleConfirmPreview}
        onClose={() => setPreviewTheme(null)}
      />
    )}
    <div className="pb-4 px-4 pt-4 space-y-5 animate-in fade-in duration-500" data-testid="page-shop">

      {/* Preview moon + coins */}
      <div className="flex flex-col items-center">
        <Moonagotchi sleepHours={7} equippedAccessories={equipped} skin={currentSkin} face={currentFace} size="md" />
        <div className="mt-5 bg-white/6 border border-white/10 px-5 py-2 rounded-2xl flex items-center gap-2">
          <span className="text-yellow-400 text-lg">🪙</span>
          <span className="text-white font-bold text-lg">{coins}</span>
          <span className="text-white/40 text-sm">{t('moonCoins')}</span>
        </div>
      </div>

      {/* ── Category Tabs ──────────────────────────────── */}
      <div className="flex gap-1.5 p-1 bg-white/5 border border-white/10 rounded-2xl">
        {([
          { id: 'skins',       label: t('moonSkins') },
          { id: 'faces',       label: t('faces') },
          { id: 'themes',      label: t('themes') },
          { id: 'accessories', label: t('accessories') },
        ] as { id: ShopTab; label: string }[]).map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all active:scale-95 ${
              activeTab === tab.id
                ? 'bg-primary text-white shadow-[0_0_12px_rgba(139,92,246,0.35)]'
                : 'text-white/55 hover:text-white hover:bg-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Moon Skins ───────────────────────────────── */}
      {activeTab === 'skins' && (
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
                  <Moonagotchi sleepHours={7} equippedAccessories={[]} skin={skin.id} face={currentFace} size="sm" />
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
      )}

      {/* ── Faces ─────────────────────────────────────── */}
      {activeTab === 'faces' && (
      <section>
        <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">{t('faces')}</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {FACES.map(face => {
            const isEquipped = currentFace === face.id;
            const isOwned    = ownedFaces.includes(face.id) || face.price === 0;
            const busy       = processing === `face:${face.id}`;
            return (
              <div key={face.id} className={`bg-white/4 border rounded-2xl p-3 flex flex-col items-center text-center transition-all ${isEquipped ? 'border-primary/45 shadow-[0_0_14px_rgba(139,92,246,0.2)]' : 'border-white/7'}`}>
                <div className="w-14 h-14 mb-2 pointer-events-none">
                  <Moonagotchi sleepHours={7} equippedAccessories={[]} skin={currentSkin} face={face.id} size="sm" />
                </div>
                <span className="text-white text-sm font-semibold">{t(face.labelKey as any)}</span>
                <span className="text-[10px] text-white/50 mb-1">{t(face.descKey as any)}</span>
                <span className="text-[10px] text-white/35 mb-3">{face.price === 0 ? t('free') : `🪙 ${face.price}`}</span>
                <button disabled={isEquipped || busy || !profile} onClick={() => handleFace(face.id, face.price)}
                  className={`w-full py-2 rounded-xl text-xs font-semibold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${isEquipped ? 'bg-white/8 text-white/50' : 'bg-primary hover:bg-primary/85 text-white shadow-[0_0_12px_rgba(139,92,246,0.3)]'}`}>
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto"/> : isEquipped ? t('equipped') : isOwned ? t('equip') : t('buy')}
                </button>
              </div>
            );
          })}
        </div>
      </section>
      )}

      {/* ── Themes ───────────────────────────────────── */}
      {activeTab === 'themes' && (
      <section>
        <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">{t('themes')}</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {THEMES.map(theme => {
            const isEquipped = currentTheme === theme.id;
            const isOwned    = ownedThemes.includes(theme.id) || theme.price === 0;
            const busy       = processing === theme.id;
            return (
              <div key={theme.id} className={`bg-white/4 border rounded-2xl p-3 flex flex-col items-center text-center transition-all ${isEquipped ? 'border-primary/45 shadow-[0_0_18px_rgba(139,92,246,0.25)]' : isOwned ? 'border-white/15' : 'border-white/7'}`}>
                {/* Wallpaper thumbnail — tapping opens full-screen preview */}
                <button
                  className="w-full h-14 rounded-xl mb-2.5 border border-white/10 overflow-hidden relative group focus:outline-none"
                  style={theme.previewStyle}
                  onClick={() => setPreviewTheme(theme)}
                  aria-label={`Preview ${theme.id} theme`}
                >
                  {isEquipped && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-[10px] font-bold text-white/90 bg-black/30 backdrop-blur-sm px-2 py-0.5 rounded-full">✓</span>
                    </div>
                  )}
                  {/* Eye icon hint on hover */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity bg-black/30 backdrop-blur-[1px]">
                    <Eye className="w-4 h-4 text-white drop-shadow" />
                  </div>
                </button>

                {/* Name + style badge */}
                <span className="text-white text-sm font-semibold leading-tight">{t(theme.nameKey as any)}</span>
                <span
                  className="text-[10px] font-medium px-2 py-0.5 rounded-full mt-1 mb-2"
                  style={{ color: theme.accentColor, background: `${theme.accentColor}22`, border: `1px solid ${theme.accentColor}44` }}
                >
                  {t(theme.styleKey as any)}
                </span>
                <span className={`text-[10px] mb-2 ${isOwned && theme.price > 0 ? 'text-green-400' : 'text-white/35'}`}>
                  {theme.price === 0 ? t('free') : isOwned ? (language === 'ua' ? '✓ Куплено' : '✓ Owned') : `🪙 ${theme.price}`}
                </span>

                {/* Preview button */}
                <button
                  onClick={() => setPreviewTheme(theme)}
                  className="w-full py-1.5 rounded-xl text-[10px] font-semibold mb-1.5 flex items-center justify-center gap-1 bg-white/6 hover:bg-white/12 border border-white/10 text-white/60 hover:text-white transition-all active:scale-95"
                >
                  <Eye className="w-3 h-3" />
                  {t('previewTheme')}
                </button>

                <button disabled={isEquipped || busy || !profile} onClick={() => handleBuyOrEquipTheme(theme.id, theme.price)}
                  className={`w-full py-2 rounded-xl text-xs font-semibold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${isEquipped ? 'bg-white/8 text-white/50' : isOwned ? 'bg-white/10 hover:bg-white/18 border border-white/15 text-white' : 'bg-primary hover:bg-primary/85 text-white shadow-[0_0_12px_rgba(139,92,246,0.3)]'}`}>
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto"/> : isEquipped ? t('equipped') : isOwned ? t('equip') : t('buy')}
                </button>
              </div>
            );
          })}
        </div>
      </section>
      )}

      {/* ── Accessories ──────────────────────────────── */}
      {activeTab === 'accessories' && (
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
                  <Moonagotchi sleepHours={7} equippedAccessories={[acc.id]} skin={currentSkin} face={currentFace} size="sm" />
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
      )}

    </div>
    </>
  );
}
