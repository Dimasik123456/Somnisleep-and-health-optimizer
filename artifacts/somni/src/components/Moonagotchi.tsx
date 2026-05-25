import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/useLanguage';

export type MoonSkin = 'default' | 'cheese' | 'galaxy' | 'neon';

interface MoonagotchiProps {
  sleepHours: number;
  equippedAccessories: string[];
  size?: 'sm' | 'md' | 'lg';
  skin?: MoonSkin;
}

const MOON_MESSAGES = [
  { title: '✨ Time to sleep!', description: 'Your moon is waiting for you~' },
  { title: '🌙 I love stars!', description: 'They twinkle just for you.' },
  { title: '💤 Sweet dreams!', description: 'Off to dreamland we go!' },
  { title: '🌟 You\'re amazing!', description: 'Keep logging those sleep hours!' },
  { title: '🫧 So cozy...', description: 'Nothing like a good night\'s rest.' },
  { title: '🪐 To the moon!', description: 'Your sleep streak is out of this world.' },
];

const BOUNCE_Y = [0, -16, 0, -9, 0, -4, 0];
const BOUNCE_ROTATE = [0, -5, 5, -3, 3, -1, 0];
const EGG_ROTATE = [0, 60, 120, 180, 240, 300, 360];

// Skin definitions
const SKIN_STYLES: Record<MoonSkin, {
  bodyFill: string;
  craterFill: string;
  glow: string;
  shadowColor: string;
}> = {
  default: {
    bodyFill: 'url(#moonGlow)',
    craterFill: '#94a3b8',
    glow: '',
    shadowColor: 'rgba(255,255,255,0.3)',
  },
  cheese: {
    bodyFill: 'url(#cheeseGlow)',
    craterFill: '#b45309',
    glow: '',
    shadowColor: 'rgba(251,191,36,0.5)',
  },
  galaxy: {
    bodyFill: 'url(#galaxyGlow)',
    craterFill: '#818cf8',
    glow: '',
    shadowColor: 'rgba(99,102,241,0.6)',
  },
  neon: {
    bodyFill: 'url(#neonGlow)',
    craterFill: '#0e7490',
    glow: '',
    shadowColor: 'rgba(34,211,238,0.6)',
  },
};

export function Moonagotchi({ sleepHours, equippedAccessories, size = 'md', skin = 'default' }: MoonagotchiProps) {
  const { language } = useLanguage();
  const [tapCount, setTapCount] = useState(0);
  const [animKey, setAnimKey] = useState(0);
  const [isEgg, setIsEgg] = useState(false);

  const sizeClasses = { sm: 'w-16 h-16', md: 'w-32 h-32', lg: 'w-48 h-48' };

  let expression = 'neutral';
  if (sleepHours < 4) expression = 'exhausted';
  else if (sleepHours < 6) expression = 'sad';
  else if (sleepHours < 7) expression = 'neutral';
  else if (sleepHours <= 8.5) expression = 'happy';
  else expression = 'blissful';

  const hasHat = equippedAccessories.includes('Wizard Hat');
  const hasGlasses = equippedAccessories.includes('Sunglasses');
  const hasCrown = equippedAccessories.includes('Crown');
  const hasBowTie = equippedAccessories.includes('Bow Tie');
  const hasHalo = equippedAccessories.includes('Halo');
  const hasStar = equippedAccessories.includes('Shooting Star');

  const s = SKIN_STYLES[skin] ?? SKIN_STYLES.default;

  const handleTap = () => {
    const next = tapCount + 1;
    setTapCount(next);
    setAnimKey(k => k + 1);

    if (next % 7 === 0) {
      setIsEgg(true);
      localStorage.setItem('somni_moon_booper', 'true');
      toast({
        title: language === 'ua' ? '😠 Годі мене тицяти!' : '😠 Stop poking me!',
        description: language === 'ua' ? 'Я намагаюся спати!' : "I'm trying to sleep!",
        duration: 3500,
      });
      setTimeout(() => setIsEgg(false), 1100);
    } else {
      setIsEgg(false);
      const msg = MOON_MESSAGES[Math.floor(Math.random() * MOON_MESSAGES.length)];
      toast({ title: msg.title, description: msg.description, duration: 2500 });
    }
  };

  return (
    <motion.div
      key={animKey}
      onClick={handleTap}
      className={`relative flex items-center justify-center ${sizeClasses[size]} cursor-pointer select-none`}
      whileTap={{ scale: 0.88 }}
      animate={
        isEgg
          ? { rotate: EGG_ROTATE, y: [0, -12, 0] }
          : tapCount > 0
          ? { y: BOUNCE_Y, rotate: BOUNCE_ROTATE }
          : {}
      }
      transition={{ duration: isEgg ? 0.9 : 0.65, ease: 'easeInOut' }}
      data-testid="moonagotchi"
      style={{
        touchAction: 'manipulation',
        filter: `drop-shadow(0 0 15px ${s.shadowColor})`,
      }}
    >
      {/* Red tint overlay for Easter egg */}
      <AnimatePresence>
        {isEgg && (
          <motion.div
            key="egg-overlay"
            className="absolute inset-0 rounded-full pointer-events-none z-10"
            style={{ background: 'radial-gradient(circle, rgba(255,60,60,0.45) 0%, rgba(220,0,0,0.2) 70%, transparent 100%)', mixBlendMode: 'overlay' }}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [0.7, 1.15, 1.1, 0.9] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeInOut' }}
          />
        )}
      </AnimatePresence>

      <svg viewBox="0 0 100 100" className="w-full h-full">
        <defs>
          {/* Default: pearl white */}
          <radialGradient id="moonGlow" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#fff" stopOpacity="1" />
            <stop offset="70%" stopColor="#e2e8f0" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0.9" />
          </radialGradient>

          {/* Cheese: golden yellow */}
          <radialGradient id="cheeseGlow" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="1" />
            <stop offset="55%" stopColor="#f59e0b" stopOpacity="1" />
            <stop offset="100%" stopColor="#d97706" stopOpacity="1" />
          </radialGradient>

          {/* Galaxy: deep purple with shimmer */}
          <radialGradient id="galaxyGlow" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#818cf8" stopOpacity="1" />
            <stop offset="45%" stopColor="#4f46e5" stopOpacity="1" />
            <stop offset="100%" stopColor="#1e1b4b" stopOpacity="1" />
          </radialGradient>

          {/* Neon: cyan/mint */}
          <radialGradient id="neonGlow" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#a5f3fc" stopOpacity="1" />
            <stop offset="50%" stopColor="#22d3ee" stopOpacity="1" />
            <stop offset="100%" stopColor="#0e7490" stopOpacity="1" />
          </radialGradient>
        </defs>

        {/* Moon base */}
        <circle cx="50" cy="50" r="45" fill={isEgg ? '#ffb3b3' : s.bodyFill} />

        {/* Galaxy star speckles */}
        {skin === 'galaxy' && !isEgg && (
          <g fill="white" opacity="0.7">
            <circle cx="35" cy="25" r="1.2" />
            <circle cx="62" cy="30" r="0.8" />
            <circle cx="72" cy="55" r="1" />
            <circle cx="28" cy="58" r="0.9" />
            <circle cx="55" cy="70" r="1.1" />
            <circle cx="40" cy="72" r="0.7" />
            <circle cx="68" cy="68" r="0.8" />
          </g>
        )}

        {/* Neon ring effect */}
        {skin === 'neon' && !isEgg && (
          <circle cx="50" cy="50" r="43" fill="none" stroke="#67e8f9" strokeWidth="1.5" opacity="0.5" />
        )}

        {/* Craters */}
        <circle cx="30" cy="30" r="8" fill={s.craterFill} opacity="0.3" />
        <circle cx="70" cy="40" r="12" fill={s.craterFill} opacity="0.2" />
        <circle cx="45" cy="75" r="6" fill={s.craterFill} opacity="0.3" />

        {/* Face */}
        {isEgg && (
          <g stroke="#7f1d1d" strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M 28 42 L 40 46" />
            <path d="M 72 42 L 60 46" />
          </g>
        )}
        {!isEgg && expression === 'exhausted' && (
          <g stroke="#334155" strokeWidth="2" strokeLinecap="round" fill="none">
            <path d="M 30 45 Q 35 48 40 45" />
            <path d="M 60 45 Q 65 48 70 45" />
          </g>
        )}
        {!isEgg && expression === 'sad' && (
          <g stroke="#334155" strokeWidth="3" strokeLinecap="round">
            <line x1="30" y1="45" x2="40" y2="45" />
            <line x1="60" y1="45" x2="70" y2="45" />
          </g>
        )}
        {!isEgg && expression === 'neutral' && (
          <g fill="#334155">
            <circle cx="35" cy="45" r="4" />
            <circle cx="65" cy="45" r="4" />
          </g>
        )}
        {!isEgg && expression === 'happy' && (
          <g stroke="#334155" strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M 30 45 Q 35 40 40 45" />
            <path d="M 60 45 Q 65 40 70 45" />
          </g>
        )}
        {!isEgg && expression === 'blissful' && (
          <g fill="#334155">
            <path d="M35 40 l3 8 l-6 0 z" transform="rotate(18 35 45)" />
            <path d="M65 40 l3 8 l-6 0 z" transform="rotate(-18 65 45)" />
          </g>
        )}

        {/* Mouth */}
        {isEgg && <path d="M 40 65 Q 50 55 60 65" stroke="#7f1d1d" strokeWidth="3" fill="none" strokeLinecap="round" />}
        {!isEgg && expression === 'exhausted' && <path d="M 40 65 Q 50 55 60 65" stroke="#334155" strokeWidth="2" fill="none" strokeLinecap="round" />}
        {!isEgg && expression === 'sad' && <path d="M 42 62 Q 50 58 58 62" stroke="#334155" strokeWidth="2" fill="none" strokeLinecap="round" />}
        {!isEgg && expression === 'neutral' && <line x1="45" y1="60" x2="55" y2="60" stroke="#334155" strokeWidth="2" strokeLinecap="round" />}
        {!isEgg && expression === 'happy' && <path d="M 40 58 Q 50 68 60 58" stroke="#334155" strokeWidth="3" fill="none" strokeLinecap="round" />}
        {!isEgg && expression === 'blissful' && <path d="M 40 58 Q 50 70 60 58" stroke="#334155" strokeWidth="3" fill="none" strokeLinecap="round" />}

        {/* Accessories */}
        {hasHat && <path d="M 20 25 L 80 25 L 50 0 Z" fill="#6b21a8" />}
        {hasCrown && <path d="M 30 20 L 40 10 L 50 20 L 60 10 L 70 20 L 65 30 L 35 30 Z" fill="#fbbf24" />}
        {hasGlasses && (
          <g>
            <rect x="25" y="40" width="20" height="10" rx="2" fill="#1e293b" />
            <rect x="55" y="40" width="20" height="10" rx="2" fill="#1e293b" />
            <line x1="45" y1="45" x2="55" y2="45" stroke="#1e293b" strokeWidth="2" />
          </g>
        )}
        {hasBowTie && <path d="M 40 75 L 60 75 L 50 85 Z" fill="#ef4444" />}
        {hasHalo && <ellipse cx="50" cy="15" rx="25" ry="8" fill="none" stroke="#fef08a" strokeWidth="3" />}
      </svg>

      {hasStar && (
        <div className="absolute top-0 right-0 w-4 h-4 bg-yellow-300 rounded-full animate-pulse shadow-[0_0_10px_#fde047]" />
      )}

      {/* Fading tap hint */}
      <motion.div
        className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] text-white/25 whitespace-nowrap pointer-events-none"
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ delay: 3, duration: 1.5 }}
      >
        tap me ✨
      </motion.div>
    </motion.div>
  );
}
