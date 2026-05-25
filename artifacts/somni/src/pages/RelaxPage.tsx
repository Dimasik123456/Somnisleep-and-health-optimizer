import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { Button } from '@/components/ui/button';
import { Play, Square, CloudRain, TreePine, Flame, Waves, CloudLightning, Coffee, HelpCircle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

type Phase = 'inhale' | 'hold' | 'exhale';

const SOUND_DEFS = [
  { id: 'rain' as const, icon: CloudRain, key: 'rain', freq: 400 },
  { id: 'forest' as const, icon: TreePine, key: 'forest', freq: 600 },
  { id: 'fire' as const, icon: Flame, key: 'fire', freq: 200 },
  { id: 'ocean' as const, icon: Waves, key: 'ocean', freq: 150 },
  { id: 'thunder' as const, icon: CloudLightning, key: 'thunder', freq: 100 },
  { id: 'cafe' as const, icon: Coffee, key: 'cafe', freq: 800 },
];

function HelpButton({ title, body }: { title: string; body: string }) {
  return (
    <button
      type="button"
      aria-label={`Help: ${title}`}
      onClick={() => toast({ title, description: body, duration: 5000 })}
      className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/10 hover:bg-primary/30 border border-white/15 text-white/50 hover:text-primary transition-all active:scale-90 shrink-0"
    >
      <HelpCircle className="w-3.5 h-3.5" />
    </button>
  );
}

export default function RelaxPage() {
  const { t } = useLanguage();

  // Breathing state
  const [breathing, setBreathing] = useState(false);
  const [phase, setPhase] = useState<Phase>('inhale');
  const [timeLeft, setTimeLeft] = useState(4);

  // Audio state
  const [activeSounds, setActiveSounds] = useState<Record<string, boolean>>({});
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscillatorsRef = useRef<Record<string, OscillatorNode>>({});
  const gainsRef = useRef<Record<string, GainNode>>({});

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (breathing) {
      timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (phase === 'inhale') { setPhase('hold'); return 7; }
            if (phase === 'hold') { setPhase('exhale'); return 8; }
            if (phase === 'exhale') { setPhase('inhale'); return 4; }
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [breathing, phase]);

  const toggleBreathing = () => {
    if (!breathing) {
      setPhase('inhale');
      setTimeLeft(4);
    }
    setBreathing(!breathing);
  };

  const toggleSound = (soundId: string, freq: number) => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    const isActive = activeSounds[soundId];

    if (isActive) {
      if (oscillatorsRef.current[soundId]) {
        oscillatorsRef.current[soundId].stop();
        oscillatorsRef.current[soundId].disconnect();
        delete oscillatorsRef.current[soundId];
      }
      setActiveSounds(prev => ({ ...prev, [soundId]: false }));
    } else {
      const osc = audioCtxRef.current.createOscillator();
      const gain = audioCtxRef.current.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioCtxRef.current.currentTime);
      gain.gain.setValueAtTime(0.01, audioCtxRef.current.currentTime);
      gain.gain.linearRampToValueAtTime(0.1, audioCtxRef.current.currentTime + 2);

      osc.connect(gain);
      gain.connect(audioCtxRef.current.destination);
      osc.start();

      oscillatorsRef.current[soundId] = osc;
      gainsRef.current[soundId] = gain;

      setActiveSounds(prev => ({ ...prev, [soundId]: true }));
    }
  };

  useEffect(() => {
    return () => {
      Object.values(oscillatorsRef.current).forEach(osc => { try { osc.stop(); } catch {} });
      if (audioCtxRef.current?.state === 'running') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const getPhaseColor = () => {
    if (phase === 'inhale') return 'text-blue-400 shadow-[0_0_40px_rgba(96,165,250,0.5)]';
    if (phase === 'hold') return 'text-purple-400 shadow-[0_0_40px_rgba(167,139,250,0.5)]';
    return 'text-green-400 shadow-[0_0_40px_rgba(74,222,128,0.5)]';
  };

  const getPhaseText = () => {
    if (phase === 'inhale') return t('inhale');
    if (phase === 'hold') return t('hold');
    return t('exhale');
  };

  return (
    <div className="pb-24 px-4 pt-6 space-y-8 animate-in fade-in duration-500" data-testid="page-relax">

      {/* Breathing section */}
      <section className="glass-panel p-6 rounded-3xl flex flex-col items-center">
        <div className="flex items-center gap-2 mb-8">
          <h2 className="text-xl font-bold text-white">{t('breathing')}</h2>
          <HelpButton
            title="What is 4-7-8 Breathing?"
            body="Breathe in for 4 seconds → hold for 7 seconds → breathe out slowly for 8 seconds. This calms your nervous system and helps you fall asleep faster. Great for kids and adults alike!"
          />
        </div>

        <div className="relative w-48 h-48 flex items-center justify-center mb-8">
          <div
            className={`absolute inset-0 rounded-full border-2 border-white/20 transition-all duration-[4000ms] ease-in-out ${breathing ? getPhaseColor() : 'shadow-[0_0_20px_rgba(255,255,255,0.1)]'} ${breathing && phase === 'inhale' ? 'scale-150 opacity-50' : ''} ${breathing && phase === 'hold' ? 'scale-150 opacity-80' : ''} ${breathing && phase === 'exhale' ? 'scale-100 opacity-50 duration-[8000ms]' : ''}`}
          />
          <div className="relative z-10 flex flex-col items-center justify-center bg-background/50 backdrop-blur-sm w-32 h-32 rounded-full border border-white/10">
            {breathing ? (
              <>
                <span className="text-base font-medium text-white">{getPhaseText()}</span>
                <span className="text-4xl font-bold text-white mt-1">{timeLeft}</span>
              </>
            ) : (
              <span className="text-white/60 text-sm text-center leading-tight px-2">4-7-8<br/>Breathing</span>
            )}
          </div>
        </div>

        <Button
          onClick={toggleBreathing}
          className="w-full bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl h-12 text-base"
        >
          {breathing ? (
            <><Square className="w-5 h-5 mr-2" /> {t('stop')}</>
          ) : (
            <><Play className="w-5 h-5 mr-2 ml-1" /> {t('start')}</>
          )}
        </Button>
      </section>

      {/* Ambient sounds */}
      <section>
        <div className="flex items-center gap-2 mb-4 pl-2">
          <h2 className="text-xl font-bold text-white">{t('ambientSounds')}</h2>
          <HelpButton
            title="Ambient Sounds"
            body="Soft background sounds help your brain relax and block out noise. Pick one or mix a few! Great before bedtime or during a nap."
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {SOUND_DEFS.map(sound => {
            const isActive = activeSounds[sound.id];
            return (
              <button
                key={sound.id}
                onClick={() => toggleSound(sound.id, sound.freq)}
                className={`glass-panel p-4 rounded-2xl flex flex-col items-center justify-center gap-3 transition-all duration-300 ${isActive ? 'bg-primary/20 border-primary/50 shadow-[0_0_15px_rgba(139,92,246,0.3)]' : 'hover:bg-white/10'}`}
              >
                <div className={`p-3 rounded-full ${isActive ? 'bg-primary/30 animate-pulse' : 'bg-white/5'}`}>
                  <sound.icon className={`w-6 h-6 ${isActive ? 'text-primary' : 'text-white/70'}`} />
                </div>
                <span className={`text-sm font-medium ${isActive ? 'text-white' : 'text-white/70'}`}>
                  {t(sound.key as any)}
                </span>
              </button>
            );
          })}
        </div>
      </section>

    </div>
  );
}
