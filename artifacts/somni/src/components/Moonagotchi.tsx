import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/useLanguage';

export type MoonSkin = 'default' | 'cheese' | 'galaxy' | 'neon' | 'panda' | 'slime';
export type MoonFace = 'default' | 'countryball' | 'realistic' | 'anime';

interface MoonagotchiProps {
  sleepHours: number;
  equippedAccessories: string[];
  size?: 'sm' | 'md' | 'lg';
  skin?: MoonSkin;
  face?: MoonFace;
}

const MOON_MESSAGES = [
  { title: '✨ Time to sleep!', description: 'Your moon is waiting for you~' },
  { title: '🌙 I love stars!', description: 'They twinkle just for you.' },
  { title: '💤 Sweet dreams!', description: 'Off to dreamland we go!' },
  { title: '🌟 You\'re amazing!', description: 'Keep logging those sleep hours!' },
  { title: '🫧 So cozy...', description: 'Nothing like a good night\'s rest.' },
  { title: '🪐 To the moon!', description: 'Your sleep streak is out of this world.' },
];

const BOUNCE_Y      = [0, -16, 0, -9, 0, -4, 0];
const BOUNCE_ROTATE = [0, -5, 5, -3, 3, -1, 0];
const EGG_ROTATE    = [0, 60, 120, 180, 240, 300, 360];

const SKIN_STYLES: Record<MoonSkin, {
  bodyFill: string; craterFill: string; shadowColor: string;
}> = {
  default: { bodyFill: 'url(#moonGlow)',   craterFill: '#94a3b8', shadowColor: 'rgba(255,255,255,0.25)' },
  cheese:  { bodyFill: 'url(#cheeseGlow)', craterFill: '#b45309', shadowColor: 'rgba(251,191,36,0.45)'  },
  galaxy:  { bodyFill: 'url(#galaxyGlow)', craterFill: '#818cf8', shadowColor: 'rgba(99,102,241,0.55)'  },
  neon:    { bodyFill: 'url(#neonGlow)',   craterFill: '#0e7490', shadowColor: 'rgba(34,211,238,0.55)'  },
  panda:   { bodyFill: '#fafafa',          craterFill: '#475569', shadowColor: 'rgba(15,23,42,0.5)'     },
  slime:   { bodyFill: 'url(#slimeGlow)',  craterFill: '#15803d', shadowColor: 'rgba(34,197,94,0.55)'   },
};

export function Moonagotchi({ sleepHours, equippedAccessories, size = 'md', skin = 'default', face = 'default' }: MoonagotchiProps) {
  const { language } = useLanguage();
  const [tapCount, setTapCount]   = useState(0);
  const [animKey, setAnimKey]     = useState(0);
  const [isEgg, setIsEgg]         = useState(false);

  const sizeClasses = { sm: 'w-16 h-16', md: 'w-32 h-32', lg: 'w-48 h-48' };

  let expression = 'neutral';
  if (sleepHours < 4)       expression = 'exhausted';
  else if (sleepHours < 6)  expression = 'sad';
  else if (sleepHours < 7)  expression = 'neutral';
  else if (sleepHours <= 8.5) expression = 'happy';
  else                      expression = 'blissful';

  const hasHat     = equippedAccessories.includes('Wizard Hat');
  const hasGlasses = equippedAccessories.includes('Sunglasses');
  const hasCrown   = equippedAccessories.includes('Crown');
  const hasBowTie  = equippedAccessories.includes('Bow Tie');
  const hasHalo    = equippedAccessories.includes('Halo');
  const hasStar    = equippedAccessories.includes('Shooting Star');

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
      style={{ touchAction: 'manipulation', filter: `drop-shadow(0 0 14px ${s.shadowColor})` }}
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

      <svg viewBox="0 0 100 100" className="w-full h-full" style={{ overflow: 'visible' }}>
        <defs>
          {/* Moon skins */}
          <radialGradient id="moonGlow" cx="35%" cy="35%" r="65%">
            <stop offset="0%"   stopColor="#fff"     stopOpacity="1"   />
            <stop offset="70%"  stopColor="#e2e8f0"  stopOpacity="0.95"/>
            <stop offset="100%" stopColor="#cbd5e1"  stopOpacity="0.9" />
          </radialGradient>
          <radialGradient id="cheeseGlow" cx="35%" cy="30%" r="70%">
            <stop offset="0%"   stopColor="#fde68a" stopOpacity="1"/>
            <stop offset="55%"  stopColor="#f59e0b" stopOpacity="1"/>
            <stop offset="100%" stopColor="#d97706" stopOpacity="1"/>
          </radialGradient>
          <radialGradient id="galaxyGlow" cx="35%" cy="35%" r="65%">
            <stop offset="0%"   stopColor="#818cf8" stopOpacity="1"/>
            <stop offset="45%"  stopColor="#4f46e5" stopOpacity="1"/>
            <stop offset="100%" stopColor="#1e1b4b" stopOpacity="1"/>
          </radialGradient>
          <radialGradient id="neonGlow" cx="35%" cy="35%" r="65%">
            <stop offset="0%"   stopColor="#a5f3fc" stopOpacity="1"/>
            <stop offset="50%"  stopColor="#22d3ee" stopOpacity="1"/>
            <stop offset="100%" stopColor="#0e7490" stopOpacity="1"/>
          </radialGradient>
          <radialGradient id="slimeGlow" cx="35%" cy="35%" r="70%">
            <stop offset="0%"   stopColor="#bbf7d0" stopOpacity="1"/>
            <stop offset="55%"  stopColor="#4ade80" stopOpacity="1"/>
            <stop offset="100%" stopColor="#15803d" stopOpacity="1"/>
          </radialGradient>

          {/* Wizard Hat */}
          <linearGradient id="hatBodyGrad" x1="0.5" y1="0" x2="0.5" y2="1">
            <stop offset="0%"   stopColor="#7c3aed"/>
            <stop offset="100%" stopColor="#2e1065"/>
          </linearGradient>
          <linearGradient id="hatBrimGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#6d28d9"/>
            <stop offset="100%" stopColor="#3b0764"/>
          </linearGradient>

          {/* Crown */}
          <linearGradient id="crownGrad" x1="0.5" y1="0" x2="0.5" y2="1">
            <stop offset="0%"   stopColor="#fef08a"/>
            <stop offset="60%"  stopColor="#f59e0b"/>
            <stop offset="100%" stopColor="#b45309"/>
          </linearGradient>
          <linearGradient id="crownBaseGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#fbbf24"/>
            <stop offset="100%" stopColor="#92400e"/>
          </linearGradient>

          {/* Bow Tie */}
          <linearGradient id="bowtieGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%"   stopColor="#be185d"/>
            <stop offset="100%" stopColor="#7c3aed"/>
          </linearGradient>

          {/* Halo */}
          <linearGradient id="haloGrad" x1="0" y1="0.5" x2="1" y2="0.5">
            <stop offset="0%"   stopColor="#fef08a"/>
            <stop offset="50%"  stopColor="#fbbf24"/>
            <stop offset="100%" stopColor="#fef08a"/>
          </linearGradient>

          {/* Shooting Star trail */}
          <linearGradient id="starTrailGrad" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#fde68a" stopOpacity="0.9"/>
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0"/>
          </linearGradient>
        </defs>

        {/* ── Moon body ───────────────────────────────── */}
        <circle cx="50" cy="50" r="45" fill={isEgg ? '#ffb3b3' : s.bodyFill} />

        {/* PANDA: black eye patches */}
        {skin === 'panda' && !isEgg && (
          <g fill="#0f172a">
            <ellipse cx="35" cy="45" rx="9" ry="10" />
            <ellipse cx="65" cy="45" rx="9" ry="10" />
            <ellipse cx="50" cy="22" rx="6" ry="4" opacity="0.85" />
            <ellipse cx="30" cy="22" rx="5.5" ry="4" opacity="0.85" />
            <ellipse cx="70" cy="22" rx="5.5" ry="4" opacity="0.85" />
          </g>
        )}

        {/* SLIME: drip + shine */}
        {skin === 'slime' && !isEgg && (
          <g>
            <ellipse cx="40" cy="92" rx="5" ry="3.5" fill="url(#slimeGlow)" />
            <ellipse cx="62" cy="94" rx="3" ry="2" fill="url(#slimeGlow)" />
            <ellipse cx="38" cy="28" rx="7" ry="4" fill="white" opacity="0.35" transform="rotate(-25 38 28)" />
          </g>
        )}

        {/* Galaxy star speckles */}
        {skin === 'galaxy' && !isEgg && (
          <g fill="white" opacity="0.7">
            <circle cx="35" cy="25" r="1.2"/><circle cx="62" cy="30" r="0.8"/>
            <circle cx="72" cy="55" r="1"/><circle cx="28" cy="58" r="0.9"/>
            <circle cx="55" cy="70" r="1.1"/><circle cx="40" cy="72" r="0.7"/>
            <circle cx="68" cy="68" r="0.8"/>
          </g>
        )}
        {skin === 'neon' && !isEgg && (
          <circle cx="50" cy="50" r="43" fill="none" stroke="#67e8f9" strokeWidth="1.5" opacity="0.5"/>
        )}

        {/* Craters */}
        <circle cx="30" cy="30" r="8"  fill={s.craterFill} opacity="0.28"/>
        <circle cx="70" cy="40" r="12" fill={s.craterFill} opacity="0.18"/>
        <circle cx="45" cy="75" r="6"  fill={s.craterFill} opacity="0.28"/>

        {/* ── Face ────────────────────────────────────── */}
        {isEgg && (
          <g stroke="#7f1d1d" strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M 28 42 L 40 46"/><path d="M 72 42 L 60 46"/>
          </g>
        )}
        {/* COUNTRYBALL FACE: big white eyes with expression-specific pupils */}
        {!isEgg && face === 'countryball' && (
          <g>
            {/* Eye whites */}
            <ellipse cx="36" cy="46" rx="9" ry="11" fill="white" stroke="#0a0a0a" strokeWidth="2.5"/>
            <ellipse cx="64" cy="46" rx="9" ry="11" fill="white" stroke="#0a0a0a" strokeWidth="2.5"/>

            {/* exhausted — heavy droopy lids */}
            {expression === 'exhausted' && (
              <g>
                <path d="M 27.3 49 A 9 11 0 0 0 44.7 49 Z" fill="#0a0a0a"/>
                <path d="M 55.3 49 A 9 11 0 0 0 72.7 49 Z" fill="#0a0a0a"/>
              </g>
            )}

            {/* sad — blue tears */}
            {expression === 'sad' && (
              <g>
                <ellipse cx="34" cy="59" rx="1.5" ry="3" fill="#93c5fd"/>
                <ellipse cx="62" cy="59" rx="1.5" ry="3" fill="#93c5fd"/>
              </g>
            )}

            {/* happy — arched eyebrows */}
            {expression === 'happy' && (
              <g>
                <path d="M 28 36 Q 36 31 44 36" stroke="#0a0a0a" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
                <path d="M 56 36 Q 64 31 72 36" stroke="#0a0a0a" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
              </g>
            )}

            {/* blissful — gold 4-point star pupils */}
            {expression === 'blissful' && (
              <g>
                <path d="M36 41 L37.5 44.5 L41 46 L37.5 47.5 L36 51 L34.5 47.5 L31 46 L34.5 44.5 Z" fill="#fbbf24" stroke="#0a0a0a" strokeWidth="0.5"/>
                <path d="M64 41 L65.5 44.5 L69 46 L65.5 47.5 L64 51 L62.5 47.5 L59 46 L62.5 44.5 Z" fill="#fbbf24" stroke="#0a0a0a" strokeWidth="0.5"/>
                <circle cx="45" cy="37" r="1.3" fill="#fbbf24"/>
                <circle cx="73" cy="37" r="1.3" fill="#fbbf24"/>
                <circle cx="27" cy="37" r="0.9" fill="#fbbf24"/>
                <circle cx="55" cy="37" r="0.9" fill="#fbbf24"/>
              </g>
            )}
          </g>
        )}
        {!isEgg && face === 'default' && expression === 'exhausted' && (
          <g stroke="#334155" strokeWidth="2" strokeLinecap="round" fill="none">
            <path d="M 30 45 Q 35 48 40 45"/><path d="M 60 45 Q 65 48 70 45"/>
          </g>
        )}
        {!isEgg && face === 'default' && expression === 'sad' && (
          <g stroke="#334155" strokeWidth="3" strokeLinecap="round">
            <line x1="30" y1="45" x2="40" y2="45"/><line x1="60" y1="45" x2="70" y2="45"/>
          </g>
        )}
        {!isEgg && face === 'default' && expression === 'neutral' && (
          <g fill="#334155">
            <circle cx="35" cy="45" r="4"/><circle cx="65" cy="45" r="4"/>
          </g>
        )}
        {!isEgg && face === 'default' && expression === 'happy' && (
          <g stroke="#334155" strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M 30 45 Q 35 40 40 45"/><path d="M 60 45 Q 65 40 70 45"/>
          </g>
        )}
        {!isEgg && face === 'default' && expression === 'blissful' && (
          <g fill="#334155">
            <path d="M35 40 l3 8 l-6 0 z" transform="rotate(18 35 45)"/>
            <path d="M65 40 l3 8 l-6 0 z" transform="rotate(-18 65 45)"/>
          </g>
        )}

        {/* ── REALISTIC FACE ─────────────────────────── */}
        {!isEgg && face === 'realistic' && (
          <g>
            {/* blissful — closed squinting happy eyes */}
            {expression === 'blissful' && (
              <g strokeLinecap="round" fill="none">
                <path d="M 24 47 Q 35 40 46 47" stroke="#1a1a2e" strokeWidth="2.5"/>
                <path d="M 26 49 Q 35 53 44 49" stroke="#1a1a2e" strokeWidth="1.5"/>
                <line x1="24" y1="47" x2="21" y2="45" stroke="#1a1a2e" strokeWidth="1"/>
                <line x1="46" y1="47" x2="49" y2="45" stroke="#1a1a2e" strokeWidth="1"/>
                <path d="M 54 47 Q 65 40 76 47" stroke="#1a1a2e" strokeWidth="2.5"/>
                <path d="M 56 49 Q 65 53 74 49" stroke="#1a1a2e" strokeWidth="1.5"/>
                <line x1="54" y1="47" x2="51" y2="45" stroke="#1a1a2e" strokeWidth="1"/>
                <line x1="76" y1="47" x2="79" y2="45" stroke="#1a1a2e" strokeWidth="1"/>
              </g>
            )}
            {/* exhausted — heavy droopy lid */}
            {expression === 'exhausted' && (
              <g>
                <ellipse cx="35" cy="46" rx="11" ry="7" fill="white" stroke="#1a1a2e" strokeWidth="1.5"/>
                <circle cx="35" cy="51" r="4"   fill="#7c5c2e"/>
                <circle cx="35" cy="51" r="2"   fill="#0f0f0f"/>
                <path d="M 24 49 Q 35 44 46 49" stroke="#1a1a2e" strokeWidth="5" fill="none" strokeLinecap="round"/>
                <line x1="30" y1="45" x2="28" y2="42" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="35" y1="44" x2="35" y2="41" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="40" y1="45" x2="42" y2="42" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <ellipse cx="65" cy="46" rx="11" ry="7" fill="white" stroke="#1a1a2e" strokeWidth="1.5"/>
                <circle cx="65" cy="51" r="4"   fill="#7c5c2e"/>
                <circle cx="65" cy="51" r="2"   fill="#0f0f0f"/>
                <path d="M 54 49 Q 65 44 76 49" stroke="#1a1a2e" strokeWidth="5" fill="none" strokeLinecap="round"/>
                <line x1="60" y1="45" x2="58" y2="42" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="65" y1="44" x2="65" y2="41" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="70" y1="45" x2="72" y2="42" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
              </g>
            )}
            {/* sad — iris down + lashes + tear */}
            {expression === 'sad' && (
              <g>
                <ellipse cx="35" cy="46" rx="11" ry="7" fill="white" stroke="#1a1a2e" strokeWidth="1.5"/>
                <circle cx="35" cy="48" r="5"   fill="#7c5c2e"/>
                <circle cx="35" cy="48" r="2.5" fill="#0f0f0f"/>
                <circle cx="37" cy="46" r="1.2" fill="white"/>
                <path d="M 24 43 Q 35 39 46 43" stroke="#1a1a2e" strokeWidth="2" fill="none" strokeLinecap="round"/>
                <line x1="27" y1="41" x2="25" y2="38" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="31" y1="39" x2="30" y2="36" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="35" y1="39" x2="35" y2="36" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="39" y1="39" x2="40" y2="36" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="43" y1="41" x2="45" y2="38" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <ellipse cx="32" cy="57" rx="1.5" ry="3" fill="#93c5fd"/>
                <ellipse cx="65" cy="46" rx="11" ry="7" fill="white" stroke="#1a1a2e" strokeWidth="1.5"/>
                <circle cx="65" cy="48" r="5"   fill="#7c5c2e"/>
                <circle cx="65" cy="48" r="2.5" fill="#0f0f0f"/>
                <circle cx="67" cy="46" r="1.2" fill="white"/>
                <path d="M 54 43 Q 65 39 76 43" stroke="#1a1a2e" strokeWidth="2" fill="none" strokeLinecap="round"/>
                <line x1="57" y1="41" x2="55" y2="38" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="61" y1="39" x2="60" y2="36" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="65" y1="39" x2="65" y2="36" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="69" y1="39" x2="70" y2="36" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="73" y1="41" x2="75" y2="38" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <ellipse cx="62" cy="57" rx="1.5" ry="3" fill="#93c5fd"/>
              </g>
            )}
            {/* neutral — iris centered */}
            {expression === 'neutral' && (
              <g>
                <ellipse cx="35" cy="46" rx="11" ry="7" fill="white" stroke="#1a1a2e" strokeWidth="1.5"/>
                <circle cx="35" cy="46" r="5"   fill="#7c5c2e"/>
                <circle cx="35" cy="46" r="2.5" fill="#0f0f0f"/>
                <circle cx="37" cy="44" r="1.3" fill="white"/>
                <path d="M 24 43 Q 35 38 46 43" stroke="#1a1a2e" strokeWidth="2" fill="none" strokeLinecap="round"/>
                <line x1="27" y1="41" x2="25" y2="38" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="31" y1="39" x2="30" y2="36" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="35" y1="39" x2="35" y2="36" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="39" y1="39" x2="40" y2="36" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="43" y1="41" x2="45" y2="38" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <ellipse cx="65" cy="46" rx="11" ry="7" fill="white" stroke="#1a1a2e" strokeWidth="1.5"/>
                <circle cx="65" cy="46" r="5"   fill="#7c5c2e"/>
                <circle cx="65" cy="46" r="2.5" fill="#0f0f0f"/>
                <circle cx="67" cy="44" r="1.3" fill="white"/>
                <path d="M 54 43 Q 65 38 76 43" stroke="#1a1a2e" strokeWidth="2" fill="none" strokeLinecap="round"/>
                <line x1="57" y1="41" x2="55" y2="38" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="61" y1="39" x2="60" y2="36" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="65" y1="39" x2="65" y2="36" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="69" y1="39" x2="70" y2="36" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="73" y1="41" x2="75" y2="38" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
              </g>
            )}
            {/* happy — iris up + arched eyebrows */}
            {expression === 'happy' && (
              <g>
                <ellipse cx="35" cy="46" rx="11" ry="7" fill="white" stroke="#1a1a2e" strokeWidth="1.5"/>
                <circle cx="35" cy="44" r="5"   fill="#7c5c2e"/>
                <circle cx="35" cy="44" r="2.5" fill="#0f0f0f"/>
                <circle cx="37" cy="42" r="1.3" fill="white"/>
                <path d="M 24 42 Q 35 36 46 42" stroke="#1a1a2e" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
                <line x1="27" y1="40" x2="25" y2="37" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="31" y1="38" x2="30" y2="35" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="35" y1="38" x2="35" y2="35" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="39" y1="38" x2="40" y2="35" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="43" y1="40" x2="45" y2="37" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <path d="M 25 34 Q 35 29 45 34" stroke="#1a1a2e" strokeWidth="2" fill="none" strokeLinecap="round"/>
                <ellipse cx="65" cy="46" rx="11" ry="7" fill="white" stroke="#1a1a2e" strokeWidth="1.5"/>
                <circle cx="65" cy="44" r="5"   fill="#7c5c2e"/>
                <circle cx="65" cy="44" r="2.5" fill="#0f0f0f"/>
                <circle cx="67" cy="42" r="1.3" fill="white"/>
                <path d="M 54 42 Q 65 36 76 42" stroke="#1a1a2e" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
                <line x1="57" y1="40" x2="55" y2="37" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="61" y1="38" x2="60" y2="35" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="65" y1="38" x2="65" y2="35" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="69" y1="38" x2="70" y2="35" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <line x1="73" y1="40" x2="75" y2="37" stroke="#1a1a2e" strokeWidth="1.3" strokeLinecap="round"/>
                <path d="M 55 34 Q 65 29 75 34" stroke="#1a1a2e" strokeWidth="2" fill="none" strokeLinecap="round"/>
              </g>
            )}
          </g>
        )}

        {/* ── ANIME FACE ──────────────────────────────── */}
        {!isEgg && face === 'anime' && (
          <g>
            {/* blissful — curved closed eyes + pink blush */}
            {expression === 'blissful' && (
              <g>
                <path d="M 27 46 Q 36 38 45 46" stroke="#111" strokeWidth="3" fill="none" strokeLinecap="round"/>
                <path d="M 55 46 Q 64 38 73 46" stroke="#111" strokeWidth="3" fill="none" strokeLinecap="round"/>
                <rect x="24" y="50" width="14" height="4" rx="2" fill="#f9a8d4" opacity="0.55"/>
                <rect x="62" y="50" width="14" height="4" rx="2" fill="#f9a8d4" opacity="0.55"/>
              </g>
            )}
            {/* exhausted — heavy half-lid, small iris */}
            {expression === 'exhausted' && (
              <g>
                <ellipse cx="36" cy="46" rx="9" ry="11" fill="white" stroke="#111" strokeWidth="2"/>
                <ellipse cx="36" cy="48" rx="7.5" ry="7" fill="#6d28d9"/>
                <ellipse cx="35" cy="44" rx="4"   ry="2.5" fill="#a78bfa" opacity="0.5"/>
                <ellipse cx="36" cy="49" rx="4"   ry="4"   fill="#0a0a0a"/>
                <ellipse cx="33" cy="44" rx="2.2" ry="1.5" fill="white" opacity="0.9"/>
                <path d="M 27 47 Q 36 40 45 47" stroke="#111" strokeWidth="6" fill="none" strokeLinecap="round"/>
                <path d="M 27 52 Q 36 56 45 52" stroke="#333" strokeWidth="1" fill="none" strokeLinecap="round"/>
                <ellipse cx="64" cy="46" rx="9" ry="11" fill="white" stroke="#111" strokeWidth="2"/>
                <ellipse cx="64" cy="48" rx="7.5" ry="7" fill="#6d28d9"/>
                <ellipse cx="63" cy="44" rx="4"   ry="2.5" fill="#a78bfa" opacity="0.5"/>
                <ellipse cx="64" cy="49" rx="4"   ry="4"   fill="#0a0a0a"/>
                <ellipse cx="61" cy="44" rx="2.2" ry="1.5" fill="white" opacity="0.9"/>
                <path d="M 55 47 Q 64 40 73 47" stroke="#111" strokeWidth="6" fill="none" strokeLinecap="round"/>
                <path d="M 55 52 Q 64 56 73 52" stroke="#333" strokeWidth="1" fill="none" strokeLinecap="round"/>
              </g>
            )}
            {/* sad — full eyes + large anime teardrops */}
            {expression === 'sad' && (
              <g>
                <ellipse cx="36" cy="46" rx="9" ry="11" fill="white" stroke="#111" strokeWidth="2"/>
                <ellipse cx="36" cy="47" rx="7.5" ry="9" fill="#6d28d9"/>
                <ellipse cx="35" cy="42" rx="5"   ry="3"  fill="#a78bfa" opacity="0.55"/>
                <ellipse cx="36" cy="48" rx="4"   ry="5"  fill="#0a0a0a"/>
                <ellipse cx="33" cy="41" rx="2.5" ry="1.8" fill="white" opacity="0.95"/>
                <circle  cx="39" cy="44" r="1.3"            fill="white" opacity="0.8"/>
                <path d="M 27 40 Q 36 34 45 40" stroke="#111" strokeWidth="3" fill="none" strokeLinecap="round"/>
                <path d="M 27 52 Q 36 56 45 52" stroke="#333" strokeWidth="1" fill="none" strokeLinecap="round"/>
                <path d="M 33 57 Q 30 66 35 68 Q 40 66 37 57 Z" fill="#bfdbfe" opacity="0.9"/>
                <ellipse cx="64" cy="46" rx="9" ry="11" fill="white" stroke="#111" strokeWidth="2"/>
                <ellipse cx="64" cy="47" rx="7.5" ry="9" fill="#6d28d9"/>
                <ellipse cx="63" cy="42" rx="5"   ry="3"  fill="#a78bfa" opacity="0.55"/>
                <ellipse cx="64" cy="48" rx="4"   ry="5"  fill="#0a0a0a"/>
                <ellipse cx="61" cy="41" rx="2.5" ry="1.8" fill="white" opacity="0.95"/>
                <circle  cx="67" cy="44" r="1.3"            fill="white" opacity="0.8"/>
                <path d="M 55 40 Q 64 34 73 40" stroke="#111" strokeWidth="3" fill="none" strokeLinecap="round"/>
                <path d="M 55 52 Q 64 56 73 52" stroke="#333" strokeWidth="1" fill="none" strokeLinecap="round"/>
                <path d="M 61 57 Q 58 66 63 68 Q 68 66 65 57 Z" fill="#bfdbfe" opacity="0.9"/>
              </g>
            )}
            {/* neutral — full sparkly anime eyes */}
            {expression === 'neutral' && (
              <g>
                <ellipse cx="36" cy="46" rx="9" ry="11" fill="white" stroke="#111" strokeWidth="2"/>
                <ellipse cx="36" cy="47" rx="7.5" ry="9" fill="#6d28d9"/>
                <ellipse cx="35" cy="42" rx="5"   ry="3"  fill="#a78bfa" opacity="0.55"/>
                <ellipse cx="36" cy="48" rx="4"   ry="5"  fill="#0a0a0a"/>
                <ellipse cx="33" cy="41" rx="2.5" ry="1.8" fill="white" opacity="0.95"/>
                <circle  cx="39" cy="44" r="1.3"            fill="white" opacity="0.8"/>
                <path d="M 27 40 Q 36 34 45 40" stroke="#111" strokeWidth="3" fill="none" strokeLinecap="round"/>
                <path d="M 27 52 Q 36 56 45 52" stroke="#333" strokeWidth="1" fill="none" strokeLinecap="round"/>
                <ellipse cx="64" cy="46" rx="9" ry="11" fill="white" stroke="#111" strokeWidth="2"/>
                <ellipse cx="64" cy="47" rx="7.5" ry="9" fill="#6d28d9"/>
                <ellipse cx="63" cy="42" rx="5"   ry="3"  fill="#a78bfa" opacity="0.55"/>
                <ellipse cx="64" cy="48" rx="4"   ry="5"  fill="#0a0a0a"/>
                <ellipse cx="61" cy="41" rx="2.5" ry="1.8" fill="white" opacity="0.95"/>
                <circle  cx="67" cy="44" r="1.3"            fill="white" opacity="0.8"/>
                <path d="M 55 40 Q 64 34 73 40" stroke="#111" strokeWidth="3" fill="none" strokeLinecap="round"/>
                <path d="M 55 52 Q 64 56 73 52" stroke="#333" strokeWidth="1" fill="none" strokeLinecap="round"/>
              </g>
            )}
            {/* happy — lifted lids + extra sparkle lines */}
            {expression === 'happy' && (
              <g>
                <ellipse cx="36" cy="46" rx="9" ry="11" fill="white" stroke="#111" strokeWidth="2"/>
                <ellipse cx="36" cy="47" rx="7.5" ry="9" fill="#6d28d9"/>
                <ellipse cx="35" cy="42" rx="5"   ry="3"  fill="#a78bfa" opacity="0.55"/>
                <ellipse cx="36" cy="48" rx="4"   ry="5"  fill="#0a0a0a"/>
                <ellipse cx="33" cy="40" rx="2.5" ry="1.8" fill="white" opacity="0.95"/>
                <circle  cx="39" cy="43" r="1.3"            fill="white" opacity="0.8"/>
                <path d="M 27 38 Q 36 32 45 38" stroke="#111" strokeWidth="3" fill="none" strokeLinecap="round"/>
                <path d="M 27 52 Q 36 56 45 52" stroke="#333" strokeWidth="1" fill="none" strokeLinecap="round"/>
                <line x1="46" y1="39" x2="49" y2="36" stroke="#a78bfa" strokeWidth="1.5" strokeLinecap="round"/>
                <line x1="46" y1="42" x2="50" y2="42" stroke="#a78bfa" strokeWidth="1.5" strokeLinecap="round"/>
                <ellipse cx="64" cy="46" rx="9" ry="11" fill="white" stroke="#111" strokeWidth="2"/>
                <ellipse cx="64" cy="47" rx="7.5" ry="9" fill="#6d28d9"/>
                <ellipse cx="63" cy="42" rx="5"   ry="3"  fill="#a78bfa" opacity="0.55"/>
                <ellipse cx="64" cy="48" rx="4"   ry="5"  fill="#0a0a0a"/>
                <ellipse cx="61" cy="40" rx="2.5" ry="1.8" fill="white" opacity="0.95"/>
                <circle  cx="67" cy="43" r="1.3"            fill="white" opacity="0.8"/>
                <path d="M 55 38 Q 64 32 73 38" stroke="#111" strokeWidth="3" fill="none" strokeLinecap="round"/>
                <path d="M 55 52 Q 64 56 73 52" stroke="#333" strokeWidth="1" fill="none" strokeLinecap="round"/>
                <line x1="74" y1="39" x2="77" y2="36" stroke="#a78bfa" strokeWidth="1.5" strokeLinecap="round"/>
                <line x1="74" y1="42" x2="78" y2="42" stroke="#a78bfa" strokeWidth="1.5" strokeLinecap="round"/>
              </g>
            )}
          </g>
        )}

        {/* Mouth — hidden for countryball face */}
        {isEgg          && <path d="M 40 65 Q 50 55 60 65" stroke="#7f1d1d" strokeWidth="3" fill="none" strokeLinecap="round"/>}
        {!isEgg && face === 'default' && expression === 'exhausted' && <path d="M 40 65 Q 50 55 60 65" stroke="#334155" strokeWidth="2" fill="none" strokeLinecap="round"/>}
        {!isEgg && face === 'default' && expression === 'sad'       && <path d="M 42 62 Q 50 58 58 62" stroke="#334155" strokeWidth="2" fill="none" strokeLinecap="round"/>}
        {!isEgg && face === 'default' && expression === 'neutral'   && <line x1="45" y1="60" x2="55" y2="60" stroke="#334155" strokeWidth="2" strokeLinecap="round"/>}
        {!isEgg && face === 'default' && expression === 'happy'     && <path d="M 40 58 Q 50 68 60 58" stroke="#334155" strokeWidth="3" fill="none" strokeLinecap="round"/>}
        {!isEgg && face === 'default' && expression === 'blissful'  && <path d="M 40 58 Q 50 70 60 58" stroke="#334155" strokeWidth="3" fill="none" strokeLinecap="round"/>}

        {/* ── Accessories ─────────────────────────────── */}

        {/* HALO — rendered first so hat can sit on top */}
        {hasHalo && !isEgg && (
          <g>
            <ellipse cx="50" cy="9" rx="25" ry="7"   fill="none" stroke="#fbbf24"        strokeWidth="6"   opacity="0.15"/>
            <ellipse cx="50" cy="9" rx="24" ry="6.5" fill="none" stroke="#fde68a"        strokeWidth="3"   opacity="0.3"/>
            <ellipse cx="50" cy="9" rx="23" ry="6"   fill="none" stroke="url(#haloGrad)" strokeWidth="2.5"/>
            <ellipse cx="50" cy="9" rx="21" ry="5"   fill="none" stroke="white"          strokeWidth="0.7" opacity="0.4"/>
            <circle cx="27" cy="9"  r="1.2" fill="#fef08a" opacity="0.9"/>
            <circle cx="73" cy="9"  r="1.2" fill="#fef08a" opacity="0.9"/>
            <circle cx="35" cy="4"  r="0.9" fill="#fde68a" opacity="0.75"/>
            <circle cx="65" cy="4"  r="0.9" fill="#fde68a" opacity="0.75"/>
            <circle cx="50" cy="3"  r="0.8" fill="#fef08a" opacity="0.6"/>
          </g>
        )}

        {/* WIZARD HAT */}
        {hasHat && !isEgg && (
          <g>
            {/* Drop shadow */}
            <ellipse cx="51" cy="19" rx="29" ry="5" fill="#1e0a4a" opacity="0.35"/>
            {/* Brim */}
            <ellipse cx="50" cy="17" rx="29" ry="5" fill="url(#hatBrimGrad)"/>
            {/* Hat body */}
            <path d="M 22 17 Q 34 7 50 0 Q 66 7 78 17 Z" fill="url(#hatBodyGrad)"/>
            {/* Hat band */}
            <path d="M 28 17 Q 50 14 72 17 L 70 13 Q 50 11 30 13 Z" fill="#7c3aed" opacity="0.55"/>
            {/* Stars on hat */}
            <circle cx="38" cy="11" r="1.4" fill="#fde68a" opacity="0.95"/>
            <circle cx="62" cy="13" r="1.0" fill="#fde68a" opacity="0.85"/>
            <circle cx="50" cy="6"  r="1.2" fill="#c4b5fd" opacity="0.9"/>
            <circle cx="55" cy="9"  r="0.7" fill="#fde68a" opacity="0.7"/>
            {/* Small sparkle on tip */}
            <line x1="50" y1="-1" x2="50" y2="1" stroke="#c4b5fd" strokeWidth="1" opacity="0.8"/>
            <line x1="48.5" y1="0" x2="51.5" y2="0" stroke="#c4b5fd" strokeWidth="1" opacity="0.8"/>
          </g>
        )}

        {/* CROWN */}
        {hasCrown && !isEgg && (
          <g>
            {/* Crown shadow */}
            <path d="M 31 24 L 37 11 L 44 21 L 50 7 L 56 21 L 63 11 L 69 24 Z" fill="#451a03" opacity="0.3" transform="translate(1,2)"/>
            {/* Crown body */}
            <path d="M 30 24 L 36 10 L 43 20 L 50 6 L 57 20 L 64 10 L 70 24 Z" fill="url(#crownGrad)"/>
            {/* Crown highlight */}
            <path d="M 30 24 L 36 10 L 40 17 L 50 6 L 60 17 L 64 10 L 70 24 L 68 24 L 63 12 L 56 22 L 50 8 L 44 22 L 37 12 L 32 24 Z" fill="white" opacity="0.12"/>
            {/* Crown base band */}
            <rect x="29" y="22.5" width="42" height="6" rx="2" fill="url(#crownBaseGrad)"/>
            <rect x="29" y="22.5" width="42" height="3" rx="2" fill="white" opacity="0.08"/>
            {/* Gems at peaks */}
            <circle cx="36" cy="10.5" r="2.2" fill="#f43f5e"/>
            <circle cx="50" cy="6.5"  r="2.5" fill="#a78bfa"/>
            <circle cx="64" cy="10.5" r="2.2" fill="#38bdf8"/>
            <circle cx="43" cy="20.5" r="1.5" fill="#34d399"/>
            <circle cx="57" cy="20.5" r="1.5" fill="#fb923c"/>
            {/* Gem shine dots */}
            <circle cx="35.2" cy="9.8"  r="0.7" fill="white" opacity="0.6"/>
            <circle cx="49.2" cy="5.8"  r="0.8" fill="white" opacity="0.6"/>
            <circle cx="63.2" cy="9.8"  r="0.7" fill="white" opacity="0.6"/>
          </g>
        )}

        {/* SUNGLASSES */}
        {hasGlasses && !isEgg && (
          <g>
            {/* Left lens */}
            <ellipse cx="34" cy="45" rx="11" ry="7.5" fill="#0a0520"   opacity="0.92"/>
            <ellipse cx="34" cy="45" rx="10.5" ry="7"  fill="#2d1b69"  opacity="0.5"/>
            <ellipse cx="34" cy="45" rx="11"   ry="7.5" fill="none" stroke="#7c3aed" strokeWidth="2"/>
            {/* Right lens */}
            <ellipse cx="66" cy="45" rx="11"   ry="7.5" fill="#0a0520"  opacity="0.92"/>
            <ellipse cx="66" cy="45" rx="10.5" ry="7"   fill="#2d1b69"  opacity="0.5"/>
            <ellipse cx="66" cy="45" rx="11"   ry="7.5"  fill="none" stroke="#7c3aed" strokeWidth="2"/>
            {/* Curved bridge */}
            <path d="M 45 43 Q 50 41.5 55 43" stroke="#7c3aed" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
            {/* Temple arms */}
            <line x1="23" y1="42.5" x2="18" y2="41.5" stroke="#7c3aed" strokeWidth="1.6" strokeLinecap="round"/>
            <line x1="77" y1="42.5" x2="82" y2="41.5" stroke="#7c3aed" strokeWidth="1.6" strokeLinecap="round"/>
            {/* Lens highlights */}
            <ellipse cx="29.5" cy="41.5" rx="3.5" ry="2" fill="white" opacity="0.22"/>
            <ellipse cx="61.5" cy="41.5" rx="3.5" ry="2" fill="white" opacity="0.22"/>
            {/* Tiny bottom rim glow */}
            <ellipse cx="34" cy="50.5" rx="8"   ry="2" fill="#7c3aed" opacity="0.18"/>
            <ellipse cx="66" cy="50.5" rx="8"   ry="2" fill="#7c3aed" opacity="0.18"/>
          </g>
        )}

        {/* BOW TIE */}
        {hasBowTie && !isEgg && (
          <g>
            {/* Left wing */}
            <path d="M 50 76 L 29 69 Q 24 76 29 83 L 50 76 Z" fill="url(#bowtieGrad)"/>
            <path d="M 50 76 L 33 71 Q 30 75 33 80 L 50 76 Z" fill="white" opacity="0.13"/>
            {/* Right wing */}
            <path d="M 50 76 L 71 69 Q 76 76 71 83 L 50 76 Z" fill="url(#bowtieGrad)"/>
            <path d="M 50 76 L 67 71 Q 70 75 67 80 L 50 76 Z" fill="white" opacity="0.13"/>
            {/* Center knot */}
            <ellipse cx="50" cy="76" rx="4.5" ry="5.5" fill="url(#bowtieGrad)"/>
            <ellipse cx="50" cy="75" rx="2.5" ry="2"   fill="white"             opacity="0.18"/>
          </g>
        )}

        {/* SHOOTING STAR */}
        {hasStar && !isEgg && (
          <g>
            {/* Comet trail */}
            <path d="M 82 8 Q 72 16 60 27" stroke="url(#starTrailGrad)" strokeWidth="4" fill="none" strokeLinecap="round"/>
            <path d="M 82 8 Q 73 15 62 25" stroke="white"               strokeWidth="1" fill="none" strokeLinecap="round" opacity="0.35"/>
            {/* Trail sparkle dots */}
            <circle cx="75" cy="13" r="1.6" fill="#fde68a" opacity="0.9"/>
            <circle cx="68" cy="19" r="1.1" fill="#fde68a" opacity="0.65"/>
            <circle cx="62" cy="25" r="0.8" fill="#fde68a" opacity="0.4"/>
            {/* 5-pointed star body */}
            <path d="M 82 3 L 83.5 7.2 L 88 7.2 L 84.5 9.8 L 86 14 L 82 11.5 L 78 14 L 79.5 9.8 L 76 7.2 L 80.5 7.2 Z" fill="#fde68a"/>
            {/* Star glow */}
            <circle cx="82" cy="8"  r="6"   fill="#fbbf24" opacity="0.18"/>
            <circle cx="82" cy="8"  r="2"   fill="white"   opacity="0.75"/>
            {/* 4-point sparkle cross on star */}
            <line x1="82" y1="1"  x2="82" y2="3"   stroke="#fef9c3" strokeWidth="1" opacity="0.8"/>
            <line x1="79" y1="8"  x2="77" y2="8"   stroke="#fef9c3" strokeWidth="1" opacity="0.6"/>
            <line x1="85" y1="8"  x2="87" y2="8"   stroke="#fef9c3" strokeWidth="1" opacity="0.6"/>
          </g>
        )}
      </svg>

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
