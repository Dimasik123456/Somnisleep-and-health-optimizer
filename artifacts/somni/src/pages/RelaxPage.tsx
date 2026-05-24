import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { Button } from '@/components/ui/button';
import { Play, Square, CloudRain, TreePine, Flame, Waves, CloudLightning, Coffee } from 'lucide-react';

type Phase = 'inhale' | 'hold' | 'exhale';

const SOUND_DEFS = [
  { id: 'rain' as const, icon: CloudRain, key: 'rain', freq: 400 },
  { id: 'forest' as const, icon: TreePine, key: 'forest', freq: 600 },
  { id: 'fire' as const, icon: Flame, key: 'fire', freq: 200 },
  { id: 'ocean' as const, icon: Waves, key: 'ocean', freq: 150 },
  { id: 'thunder' as const, icon: CloudLightning, key: 'thunder', freq: 100 },
  { id: 'cafe' as const, icon: Coffee, key: 'cafe', freq: 800 },
];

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

  // Very rudimentary procedural audio for ambient sounds
  const toggleSound = (soundId: string, freq: number) => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    const isActive = activeSounds[soundId];
    
    if (isActive) {
      // Stop
      if (oscillatorsRef.current[soundId]) {
        oscillatorsRef.current[soundId].stop();
        oscillatorsRef.current[soundId].disconnect();
        delete oscillatorsRef.current[soundId];
      }
      setActiveSounds(prev => ({ ...prev, [soundId]: false }));
    } else {
      // Play
      const osc = audioCtxRef.current.createOscillator();
      const gain = audioCtxRef.current.createGain();
      
      // Makeshift relaxing tones (sine waves with LFO modulation could be better, but keeping it simple)
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioCtxRef.current.currentTime);
      
      // Gentle pulsing volume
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
      // Cleanup audio on unmount
      Object.values(oscillatorsRef.current).forEach(osc => osc.stop());
      if (audioCtxRef.current?.state === 'running') {
        audioCtxRef.current.close();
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
      
      <section className="glass-panel p-6 rounded-3xl flex flex-col items-center">
        <h2 className="text-xl font-bold mb-8 text-white">{t('breathing')}</h2>
        
        <div className="relative w-48 h-48 flex items-center justify-center mb-8">
          <div 
            className={`absolute inset-0 rounded-full border-2 border-white/20 transition-all duration-[4000ms] ease-in-out ${breathing ? getPhaseColor() : 'shadow-[0_0_20px_rgba(255,255,255,0.1)]'} ${breathing && phase === 'inhale' ? 'scale-150 opacity-50' : ''} ${breathing && phase === 'hold' ? 'scale-150 opacity-80' : ''} ${breathing && phase === 'exhale' ? 'scale-100 opacity-50 duration-[8000ms]' : ''}`}
          />
          <div className="relative z-10 flex flex-col items-center justify-center bg-background/50 backdrop-blur-sm w-32 h-32 rounded-full border border-white/10">
            {breathing ? (
              <>
                <span className="text-lg font-medium text-white">{getPhaseText()}</span>
                <span className="text-4xl font-bold text-white mt-1">{timeLeft}</span>
              </>
            ) : (
              <span className="text-white/60 text-sm">4-7-8</span>
            )}
          </div>
        </div>

        <Button 
          onClick={toggleBreathing}
          className="w-full bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl h-12"
        >
          {breathing ? (
            <><Square className="w-5 h-5 mr-2" /> {t('stop')}</>
          ) : (
            <><Play className="w-5 h-5 mr-2 ml-1" /> {t('start')}</>
          )}
        </Button>
      </section>

      <section>
        <h2 className="text-xl font-bold mb-4 text-white pl-2">{t('ambientSounds')}</h2>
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
