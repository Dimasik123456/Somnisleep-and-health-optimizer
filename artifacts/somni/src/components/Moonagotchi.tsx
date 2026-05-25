import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from '@/hooks/use-toast';

interface MoonagotchiProps {
  sleepHours: number;
  equippedAccessories: string[];
  size?: 'sm' | 'md' | 'lg';
}

const MOON_MESSAGES = [
  { title: '✨ Time to sleep!', description: 'Your moon is waiting for you~' },
  { title: '🌙 I love stars!', description: 'They twinkle just for you.' },
  { title: '💤 Sweet dreams!', description: 'Off to dreamland we go!' },
  { title: '🌟 You\'re amazing!', description: 'Keep logging those sleep hours!' },
  { title: '🫧 So cozy...', description: 'Nothing like a good night\'s rest.' },
  { title: '🪐 To the moon!', description: 'Your sleep streak is out of this world.' },
];

// Keyframe sequences for the bounce — expressed as arrays for framer-motion animate prop
const BOUNCE_Y = [0, -16, 0, -9, 0, -4, 0];
const BOUNCE_ROTATE = [0, -5, 5, -3, 3, -1, 0];

export function Moonagotchi({ sleepHours, equippedAccessories, size = 'md' }: MoonagotchiProps) {
  const [tick, setTick] = useState(0); // increment to re-trigger animation

  const sizeClasses = {
    sm: 'w-16 h-16',
    md: 'w-32 h-32',
    lg: 'w-48 h-48',
  };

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

  const handleTap = () => {
    setTick(t => t + 1);
    const msg = MOON_MESSAGES[Math.floor(Math.random() * MOON_MESSAGES.length)];
    toast({ title: msg.title, description: msg.description, duration: 2500 });
  };

  return (
    <motion.div
      key={tick}
      onClick={handleTap}
      className={`relative flex items-center justify-center ${sizeClasses[size]} cursor-pointer select-none`}
      whileTap={{ scale: 0.88 }}
      animate={tick > 0 ? { y: BOUNCE_Y, rotate: BOUNCE_ROTATE } : {}}
      transition={{ duration: 0.65, ease: 'easeInOut' }}
      data-testid="moonagotchi"
      style={{ touchAction: 'manipulation' }}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]">
        <defs>
          <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff" stopOpacity="1" />
            <stop offset="70%" stopColor="#e2e8f0" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0.8" />
          </radialGradient>
        </defs>

        {/* Moon Base */}
        <circle cx="50" cy="50" r="45" fill="url(#moonGlow)" />

        {/* Craters */}
        <circle cx="30" cy="30" r="8" fill="#94a3b8" opacity="0.3" />
        <circle cx="70" cy="40" r="12" fill="#94a3b8" opacity="0.2" />
        <circle cx="45" cy="75" r="6" fill="#94a3b8" opacity="0.3" />

        {/* Eyes */}
        {expression === 'exhausted' && (
          <g stroke="#334155" strokeWidth="2" strokeLinecap="round" fill="none">
            <path d="M 30 45 Q 35 48 40 45" />
            <path d="M 60 45 Q 65 48 70 45" />
          </g>
        )}
        {expression === 'sad' && (
          <g stroke="#334155" strokeWidth="3" strokeLinecap="round">
            <line x1="30" y1="45" x2="40" y2="45" />
            <line x1="60" y1="45" x2="70" y2="45" />
          </g>
        )}
        {expression === 'neutral' && (
          <g fill="#334155">
            <circle cx="35" cy="45" r="4" />
            <circle cx="65" cy="45" r="4" />
          </g>
        )}
        {expression === 'happy' && (
          <g stroke="#334155" strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M 30 45 Q 35 40 40 45" />
            <path d="M 60 45 Q 65 40 70 45" />
          </g>
        )}
        {expression === 'blissful' && (
          <g fill="#334155">
            <path d="M35 40 l3 8 l-6 0 z" transform="rotate(18 35 45)" />
            <path d="M65 40 l3 8 l-6 0 z" transform="rotate(-18 65 45)" />
          </g>
        )}

        {/* Mouth */}
        {expression === 'exhausted' && <path d="M 40 65 Q 50 55 60 65" stroke="#334155" strokeWidth="2" fill="none" strokeLinecap="round" />}
        {expression === 'sad' && <path d="M 42 62 Q 50 58 58 62" stroke="#334155" strokeWidth="2" fill="none" strokeLinecap="round" />}
        {expression === 'neutral' && <line x1="45" y1="60" x2="55" y2="60" stroke="#334155" strokeWidth="2" strokeLinecap="round" />}
        {expression === 'happy' && <path d="M 40 58 Q 50 68 60 58" stroke="#334155" strokeWidth="3" fill="none" strokeLinecap="round" />}
        {expression === 'blissful' && <path d="M 40 58 Q 50 70 60 58" stroke="#334155" strokeWidth="3" fill="none" strokeLinecap="round" />}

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
