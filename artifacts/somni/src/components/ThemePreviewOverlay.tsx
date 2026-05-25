import { useEffect, useRef, useMemo, useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';

// ── Types ────────────────────────────────────────────────────────────────────

export interface PreviewTheme {
  id: string;
  nameKey: string;
  styleKey: string;
  price: number;
  wallpaperClass: string;
  previewStyle: React.CSSProperties;
  accentColor: string;
}

interface Props {
  theme: PreviewTheme;
  isOwned: boolean;
  isEquipped: boolean;
  coins: number;
  onConfirm: () => Promise<void>;
  onClose: () => void;
  processing: boolean;
}

// ── Star config (mirrors StarBackground logic) ────────────────────────────────

interface StarConfig {
  count: number;
  color: string;
  sizeMax: number;
  opacityMax: number;
  square?: boolean;
}

function getStarConfig(theme: string): StarConfig {
  switch (theme) {
    case 'matrix':    return { count: 0,   color: '#00ff41', sizeMax: 1.5, opacityMax: 0.3  };
    case 'aurora':    return { count: 55,  color: '#5eead4', sizeMax: 1.8, opacityMax: 0.42 };
    case 'vaporwave': return { count: 45,  color: '#f9a8d4', sizeMax: 1.8, opacityMax: 0.55 };
    case 'nebula':    return { count: 130, color: '#c084fc', sizeMax: 2.5, opacityMax: 0.65 };
    case 'solstice':  return { count: 60,  color: '#fde68a', sizeMax: 2.0, opacityMax: 0.45 };
    case 'aero':      return { count: 70,  color: '#bae6fd', sizeMax: 1.5, opacityMax: 0.38 };
    case 'pixel8':    return { count: 80,  color: '#93c5fd', sizeMax: 2.0, opacityMax: 0.5, square: true };
    default:          return { count: 150, color: '#ffffff', sizeMax: 2.5, opacityMax: 0.6  };
  }
}

// ── Matrix rain (self-contained canvas) ──────────────────────────────────────

const MATRIX_CHARS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホ0123456789ABCDEF@#$%';

function MatrixRainCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const setSize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    setSize();
    window.addEventListener('resize', setSize);

    const COL_W = 16;
    let drops: number[] = [];
    const initDrops = () => {
      const cols = Math.floor(canvas.width / COL_W);
      drops = Array.from({ length: cols }, () => Math.random() * -80);
    };
    initDrops();
    window.addEventListener('resize', initDrops);

    let animId: number;
    let lastTs  = 0;

    const draw = (ts: number) => {
      animId = requestAnimationFrame(draw);
      if (ts - lastTs < 80) return;
      lastTs = ts;
      ctx.fillStyle = 'rgba(0, 8, 0, 0.13)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = '13px monospace';

      for (let i = 0; i < drops.length; i++) {
        const ch = MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
        const px = i * COL_W;
        const py = drops[i] * 18;
        if (py > 0) {
          const isBright = Math.random() > 0.65;
          ctx.fillStyle = isBright
            ? `rgba(180, 255, 180, ${0.7 + Math.random() * 0.3})`
            : `rgba(0, ${Math.floor(160 + Math.random() * 80)}, 50, ${0.5 + Math.random() * 0.35})`;
          ctx.fillText(ch, px, py);
        }
        if (py > canvas.height && Math.random() > 0.97) drops[i] = 0;
        drops[i] += 0.55;
      }
    };

    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', setSize);
      window.removeEventListener('resize', initDrops);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none', opacity: 0.78 }}
    />
  );
}

// ── Standalone star layer that takes a theme prop ─────────────────────────────

interface StarItem {
  id: number;
  x: number;
  y: number;
  size: number;
  duration: number;
  opacity: number;
}

function PreviewStarLayer({ themeId }: { themeId: string }) {
  const config = useMemo(() => getStarConfig(themeId), [themeId]);
  const [stars, setStars] = useState<StarItem[]>([]);

  useEffect(() => {
    setStars(
      Array.from({ length: config.count }, (_, i) => ({
        id:       i,
        x:        Math.random() * 100,
        y:        Math.random() * 100,
        size:     Math.random() * (config.sizeMax - 0.5) + 0.5,
        duration: Math.random() * 3 + 2,
        opacity:  Math.random() * config.opacityMax + 0.08,
      }))
    );
  }, [themeId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div
        className="stars-container"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 0,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        {stars.map(star => (
          <div
            key={star.id}
            className="star"
            style={{
              left:         `${star.x}%`,
              top:          `${star.y}%`,
              width:        `${star.size}px`,
              height:       `${star.size}px`,
              background:   config.color,
              borderRadius: config.square ? '1px' : '50%',
              '--twinkle-duration': `${star.duration}s`,
              '--star-opacity':     star.opacity,
            } as React.CSSProperties}
          />
        ))}
      </div>
      {themeId === 'matrix' && <MatrixRainCanvas />}
    </>
  );
}

// ── Theme config for applying body classes temporarily ────────────────────────

const THEME_CONFIG: Record<string, { primary: string; bodyClass: string }> = {
  midnight:  { primary: '258 75% 60%',  bodyClass: 'theme-midnight'  },
  aurora:    { primary: '165 90% 42%',  bodyClass: 'theme-aurora'    },
  pixel8:    { primary: '210 100% 56%', bodyClass: 'theme-pixel8'    },
  aero:      { primary: '205 100% 50%', bodyClass: 'theme-aero'      },
  vaporwave: { primary: '300 100% 60%', bodyClass: 'theme-vaporwave' },
  matrix:    { primary: '120 100% 40%', bodyClass: 'theme-matrix'    },
  nebula:    { primary: '290 85% 58%',  bodyClass: 'theme-nebula'    },
  solstice:  { primary: '30 100% 50%',  bodyClass: 'theme-solstice'  },
};

const ALL_THEME_CLASSES = Object.values(THEME_CONFIG).map(c => c.bodyClass);

// ── Main overlay component ────────────────────────────────────────────────────

export function ThemePreviewOverlay({ theme, isOwned, isEquipped, coins, onConfirm, onClose, processing }: Props) {
  const { t } = useLanguage();
  const canAfford = coins >= theme.price;

  // Track whether the user confirmed so cleanup knows NOT to restore the old theme
  const confirmedRef = useRef(false);

  // Temporarily swap the body theme class so the global CSS animations render correctly.
  // On cancel/dismiss: restore previous classes. On confirm: skip restoration so the
  // newly applied theme (set by AppContext.applyTheme inside handleBuyOrEquipTheme) persists.
  useEffect(() => {
    const previousClasses = ALL_THEME_CLASSES.filter(cls => document.body.classList.contains(cls));
    const previousPrimary = document.documentElement.style.getPropertyValue('--primary');

    const cfg = THEME_CONFIG[theme.id];
    ALL_THEME_CLASSES.forEach(cls => document.body.classList.remove(cls));
    if (cfg) {
      document.documentElement.style.setProperty('--primary', cfg.primary);
      document.body.classList.add(cfg.bodyClass);
    }

    return () => {
      // Only restore the previous theme if the user dismissed (not confirmed).
      // When confirmed, AppContext.applyTheme() already set the new theme — restoring
      // here would override it and make the UI flash back to the old theme.
      if (!confirmedRef.current) {
        ALL_THEME_CLASSES.forEach(cls => document.body.classList.remove(cls));
        previousClasses.forEach(cls => document.body.classList.add(cls));
        if (previousPrimary) {
          document.documentElement.style.setProperty('--primary', previousPrimary);
        } else {
          document.documentElement.style.removeProperty('--primary');
        }
      }
    };
  }, [theme.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Close on Escape key — route through handleClose so history entry is popped
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (window.history.state?.previewOverlay) {
          window.history.back(); // popstate fires → onClose()
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Push a history entry so the hardware back button (mobile) dismisses the overlay.
  // When the user taps our own Close/X button we pop it manually before calling onClose.
  useEffect(() => {
    window.history.pushState({ previewOverlay: true }, '');
    const onPopState = () => onClose();
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [onClose]);

  // Wrap onClose so we pop our history entry when closing via button (not back-button)
  const handleClose = () => {
    if (window.history.state?.previewOverlay) {
      window.history.back();
    } else {
      onClose();
    }
  };

  // Mark confirmed only AFTER onConfirm() resolves successfully.
  // If onConfirm throws (buy/equip failed), confirmedRef stays false so the
  // cleanup effect will restore the previous theme body class on close.
  const handleConfirm = async () => {
    try {
      await onConfirm();
      confirmedRef.current = true;
      // onConfirm calls setPreviewTheme(null) on success → unmounts this overlay
    } catch {
      // Purchase/equip failed — overlay stays open; old theme restored on dismiss
    }
  };

  const confirmLabel = isEquipped
    ? t('equipped')
    : isOwned
    ? t('applyTheme')
    : t('buyAndApplyTheme');

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col"
      style={{ animation: 'previewFadeIn 0.22s ease' }}
    >
      {/* Full-screen themed background */}
      <div className="absolute inset-0" style={{ background: 'hsl(var(--background))' }} />

      {/* Star/particle layer (theme-aware CSS animations render via the body class we set) */}
      <PreviewStarLayer themeId={theme.id} />

      {/* Tap-outside backdrop — sits above background, below content */}
      <button
        aria-label="Close preview"
        onClick={handleClose}
        className="absolute inset-0 z-10 cursor-default"
        style={{ background: 'transparent' }}
      />

      {/* Header bar */}
      <div className="relative z-20 flex items-center justify-between px-4 pt-10 pb-4 pointer-events-none">
        <div className="pointer-events-auto">
          <span
            className="text-xs font-semibold px-2.5 py-1 rounded-full uppercase tracking-wide"
            style={{
              color: theme.accentColor,
              background: `${theme.accentColor}22`,
              border: `1px solid ${theme.accentColor}55`,
            }}
          >
            {t(theme.styleKey as any)}
          </span>
        </div>
        <button
          onClick={handleClose}
          className="pointer-events-auto w-9 h-9 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-white/70 hover:text-white hover:bg-black/50 transition-all active:scale-90"
          aria-label="Close preview"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Centre label */}
      <div className="relative z-20 flex-1 flex flex-col items-center justify-center gap-2 pointer-events-none">
        <span className="text-white/20 text-xs uppercase tracking-widest">
          {t('previewTheme')}
        </span>
        <h2 className="text-white text-2xl font-bold drop-shadow-lg">
          {t(theme.nameKey as any)}
        </h2>
        {!isOwned && (
          <span className="text-yellow-400 font-semibold text-sm mt-1">
            🪙 {theme.price}
          </span>
        )}
        {isOwned && !isEquipped && (
          <span className="text-green-400 text-sm font-medium mt-1">✓ {t('equip')}</span>
        )}
        {isEquipped && (
          <span
            className="text-xs font-bold px-3 py-1 rounded-full mt-1"
            style={{ color: theme.accentColor, background: `${theme.accentColor}22`, border: `1px solid ${theme.accentColor}44` }}
          >
            ✓ {t('equipped')}
          </span>
        )}
      </div>

      {/* Bottom action bar */}
      <div className="relative z-20 px-5 pb-10 flex flex-col gap-3 pointer-events-none">
        {/* Coin warning */}
        {!isOwned && !canAfford && (
          <p className="text-center text-xs text-red-400/90 font-medium">
            {t('notEnoughCoins')}
          </p>
        )}

        {/* Confirm button */}
        <button
          disabled={isEquipped || processing || (!isOwned && !canAfford)}
          onClick={handleConfirm}
          className="pointer-events-auto w-full py-3.5 rounded-2xl text-sm font-bold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          style={
            isEquipped
              ? { background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.5)' }
              : { background: theme.accentColor, color: '#000', boxShadow: `0 0 24px ${theme.accentColor}66` }
          }
        >
          {processing
            ? <Loader2 className="w-4 h-4 animate-spin mx-auto" />
            : confirmLabel}
        </button>

        {/* Close button */}
        <button
          onClick={handleClose}
          className="pointer-events-auto w-full py-3 rounded-2xl text-sm font-semibold bg-white/8 hover:bg-white/14 border border-white/12 text-white/70 hover:text-white transition-all active:scale-95"
        >
          {t('closePreview')}
        </button>
      </div>

      <style>{`
        @keyframes previewFadeIn {
          from { opacity: 0; transform: scale(1.03); }
          to   { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}
