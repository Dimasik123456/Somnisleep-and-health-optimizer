import React from 'react';

interface MoonagotchiProps {
  sleepHours: number;
  equippedAccessories: string[];
  size?: 'sm' | 'md' | 'lg';
}

export function Moonagotchi({ sleepHours, equippedAccessories, size = 'md' }: MoonagotchiProps) {
  const sizeClasses = {
    sm: 'w-16 h-16',
    md: 'w-32 h-32',
    lg: 'w-48 h-48'
  };

  // Determine expression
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

  return (
    <div className={`relative flex items-center justify-center ${sizeClasses[size]}`} data-testid="moonagotchi">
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
            <path d="M35 40 l3 8 l-6 0 z" transform="rotate(18 35 45)"/>
            <path d="M65 40 l3 8 l-6 0 z" transform="rotate(-18 65 45)"/>
          </g>
        )}

        {/* Mouth */}
        {expression === 'exhausted' && <path d="M 40 65 Q 50 55 60 65" stroke="#334155" strokeWidth="2" fill="none" strokeLinecap="round" />}
        {expression === 'sad' && <path d="M 42 62 Q 50 58 58 62" stroke="#334155" strokeWidth="2" fill="none" strokeLinecap="round" />}
        {expression === 'neutral' && <line x1="45" y1="60" x2="55" y2="60" stroke="#334155" strokeWidth="2" strokeLinecap="round" />}
        {expression === 'happy' && <path d="M 40 58 Q 50 68 60 58" stroke="#334155" strokeWidth="3" fill="none" strokeLinecap="round" />}
        {expression === 'blissful' && <path d="M 40 58 Q 50 70 60 58" stroke="#334155" strokeWidth="3" fill="none" strokeLinecap="round" />}

        {/* Accessories */}
        {hasHat && (
          <path d="M 20 25 L 80 25 L 50 0 Z" fill="#6b21a8" />
        )}
        {hasCrown && (
          <path d="M 30 20 L 40 10 L 50 20 L 60 10 L 70 20 L 65 30 L 35 30 Z" fill="#fbbf24" />
        )}
        {hasGlasses && (
          <g>
            <rect x="25" y="40" width="20" height="10" rx="2" fill="#1e293b" />
            <rect x="55" y="40" width="20" height="10" rx="2" fill="#1e293b" />
            <line x1="45" y1="45" x2="55" y2="45" stroke="#1e293b" strokeWidth="2" />
          </g>
        )}
        {hasBowTie && (
          <path d="M 40 75 L 60 75 L 50 85 Z" fill="#ef4444" />
        )}
        {hasHalo && (
          <ellipse cx="50" cy="15" rx="25" ry="8" fill="none" stroke="#fef08a" strokeWidth="3" />
        )}
      </svg>
      {hasStar && (
        <div className="absolute top-0 right-0 w-4 h-4 bg-yellow-300 rounded-full animate-pulse shadow-[0_0_10px_#fde047]" />
      )}
    </div>
  );
}
