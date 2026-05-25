import { useEffect, useRef, useMemo, useState } from 'react';
import { useApp } from '@/contexts/AppContext';

interface Star {
  id: number;
  x: number;
  y: number;
  size: number;
  duration: number;
  opacity: number;
}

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

// ── Matrix canvas rain ─────────────────────────────────────────────────────
const MATRIX_CHARS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホ0123456789ABCDEF@#$%';

function MatrixRain() {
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
      if (ts - lastTs < 80) return; // ~12 fps
      lastTs = ts;

      // Fading trail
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
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1,
        pointerEvents: 'none',
        opacity: 0.78,
      }}
    />
  );
}

// ── Main component ─────────────────────────────────────────────────────────
export function StarBackground() {
  const { profile } = useApp();
  const theme  = (profile?.current_theme ?? 'midnight').toLowerCase();
  const config = useMemo(() => getStarConfig(theme), [theme]);

  const [stars, setStars] = useState<Star[]>([]);

  useEffect(() => {
    const newStars = Array.from({ length: config.count }, (_, i) => ({
      id:       i,
      x:        Math.random() * 100,
      y:        Math.random() * 100,
      size:     Math.random() * (config.sizeMax - 0.5) + 0.5,
      duration: Math.random() * 3 + 2,
      opacity:  Math.random() * config.opacityMax + 0.08,
    }));
    setStars(newStars);
  }, [theme]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="stars-container">
        {stars.map(star => (
          <div
            key={star.id}
            className="star"
            style={{
              left:     `${star.x}%`,
              top:      `${star.y}%`,
              width:    `${star.size}px`,
              height:   `${star.size}px`,
              background:   config.color,
              borderRadius: config.square ? '1px' : '50%',
              '--twinkle-duration': `${star.duration}s`,
              '--star-opacity':     star.opacity,
            } as React.CSSProperties}
          />
        ))}
      </div>

      {/* Matrix theme: canvas-based falling character rain */}
      {theme === 'matrix' && <MatrixRain />}
    </>
  );
}
