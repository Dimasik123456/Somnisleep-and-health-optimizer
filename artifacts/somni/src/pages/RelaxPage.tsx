import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { useApp } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';
import { Play, Square, CloudRain, TreePine, Flame, Waves, CloudLightning, Coffee, HelpCircle, Brain, ChevronRight, RotateCcw } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { updateProfile } from '@/lib/api';

type Phase = 'inhale' | 'hold' | 'exhale';

const SOUND_DEFS = [
  { id: 'rain' as const,    icon: CloudRain,     key: 'rain',   freq: 400 },
  { id: 'forest' as const,  icon: TreePine,      key: 'forest', freq: 600 },
  { id: 'fire' as const,    icon: Flame,         key: 'fire',   freq: 200 },
  { id: 'ocean' as const,   icon: Waves,         key: 'ocean',  freq: 150 },
  { id: 'thunder' as const, icon: CloudLightning,key: 'thunder',freq: 100 },
  { id: 'cafe' as const,    icon: Coffee,        key: 'cafe',   freq: 800 },
];

// Bilingual stress test questions
const STRESS_QUESTIONS: {
  en: string; ua: string;
  options: { en: string; ua: string; score: number }[];
}[] = [
  {
    en: "How often do you feel stressed or overwhelmed?",
    ua: "Як часто ти відчуваєш стрес або навантаження?",
    options: [
      { en: "Rarely or never", ua: "Рідко або ніколи", score: 0 },
      { en: "Sometimes", ua: "Іноді", score: 1 },
      { en: "Very often", ua: "Дуже часто", score: 2 },
    ],
  },
  {
    en: "How well do you sleep at night?",
    ua: "Як добре ти спиш?",
    options: [
      { en: "Very well", ua: "Дуже добре", score: 0 },
      { en: "Okay-ish", ua: "Середньо", score: 1 },
      { en: "Poorly / restlessly", ua: "Погано / неспокійно", score: 2 },
    ],
  },
  {
    en: "How is your energy level throughout the day?",
    ua: "Який у тебе рівень енергії протягом дня?",
    options: [
      { en: "High & stable", ua: "Високий та стабільний", score: 0 },
      { en: "Ups and downs", ua: "Підйоми й спади", score: 1 },
      { en: "Low / exhausted", ua: "Низький / виснажений", score: 2 },
    ],
  },
  {
    en: "How often do you feel anxious or worried?",
    ua: "Як часто ти відчуваєш тривогу або переживання?",
    options: [
      { en: "Almost never", ua: "Майже ніколи", score: 0 },
      { en: "Sometimes", ua: "Час від часу", score: 1 },
      { en: "Very often", ua: "Дуже часто", score: 2 },
    ],
  },
  {
    en: "How do you usually cope with stress?",
    ua: "Як ти зазвичай справляєшся зі стресом?",
    options: [
      { en: "Exercise, meditation or nature", ua: "Спорт, медитація або природа", score: 0 },
      { en: "Talk to someone", ua: "Розмовляю з кимось", score: 1 },
      { en: "Scroll phone / avoid it", ua: "Гортаю телефон / уникаю", score: 2 },
    ],
  },
];

const STRESS_COIN_KEY = 'somni_stress_completed_';

function HelpButton({ title, body }: { title: string; body: string }) {
  return (
    <button type="button" onClick={() => toast({ title, description: body, duration: 5000 })}
      className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/10 hover:bg-primary/30 border border-white/15 text-white/50 hover:text-primary transition-all active:scale-90 shrink-0">
      <HelpCircle className="w-3.5 h-3.5" />
    </button>
  );
}

type StressLevel = 'low' | 'medium' | 'high';

function getStressResult(score: number, lang: 'en' | 'ua'): { level: StressLevel; emoji: string; label: string; tip: string } {
  if (score <= 3) return {
    level: 'low', emoji: '🟢',
    label: lang === 'ua' ? 'Низький стрес' : 'Low Stress',
    tip: lang === 'ua'
      ? 'Чудово! Твій рівень стресу низький. Продовжуй добре спати та відпочивати!'
      : 'Great! Your stress levels are low. Keep up the sleep habits and self-care!',
  };
  if (score <= 6) return {
    level: 'medium', emoji: '🟡',
    label: lang === 'ua' ? 'Помірний стрес' : 'Moderate Stress',
    tip: lang === 'ua'
      ? 'Є деяке навантаження. Спробуй дихання 4-7-8 вгорі та обмеж кофеїн після 14:00.'
      : 'Some stress detected. Try the 4-7-8 breathing above and limit caffeine after 2 PM.',
  };
  return {
    level: 'high', emoji: '🔴',
    label: lang === 'ua' ? 'Високий стрес' : 'High Stress',
    tip: lang === 'ua'
      ? 'Стрес досить високий. Намагайся встановити межі, веди щоденник і регулярно займайся спортом.'
      : 'Stress levels are high. Try setting boundaries, journaling daily, and getting regular exercise.',
  };
}

function StressTest() {
  const { profile, refreshProfile } = useApp();
  const { language } = useLanguage();
  const lang = language as 'en' | 'ua';
  const [step, setStep] = useState(0); // 0 = intro, 1-5 = questions, 6 = result
  const [answers, setAnswers] = useState<number[]>([]);

  const todayKey = STRESS_COIN_KEY + new Date().toISOString().slice(0, 10);
  const alreadyRewarded = localStorage.getItem(todayKey) === 'true';

  const handleAnswer = async (score: number) => {
    const newAnswers = [...answers, score];
    setAnswers(newAnswers);
    if (newAnswers.length === STRESS_QUESTIONS.length) {
      setStep(6); // show result
      const total = newAnswers.reduce((a, b) => a + b, 0);
      // Award coins if not already rewarded today
      if (!alreadyRewarded && profile) {
        try {
          await updateProfile({ moon_coins: profile.moon_coins + 50 });
          await refreshProfile();
          localStorage.setItem(todayKey, 'true');
          toast({ title: '🪙 +50 Moon Coins!', description: lang === 'ua' ? 'Нагорода за завершення тесту!' : 'Reward for completing the stress test!', duration: 3000 });
        } catch { /* non-critical */ }
      }
    } else {
      setStep(step + 1);
    }
  };

  const reset = () => { setStep(0); setAnswers([]); };

  const totalScore = answers.reduce((a, b) => a + b, 0);
  const result = step === 6 ? getStressResult(totalScore, lang) : null;

  // Intro
  if (step === 0) {
    return (
      <div className="flex flex-col items-center text-center p-4 gap-4">
        <div className="w-14 h-14 rounded-2xl bg-primary/20 border border-primary/30 flex items-center justify-center">
          <Brain className="w-7 h-7 text-primary" />
        </div>
        <div>
          <h3 className="text-base font-bold text-white">{lang === 'ua' ? 'Тест на стрес' : 'Stress Test'}</h3>
          <p className="text-xs text-white/50 mt-1 leading-relaxed">
            {lang === 'ua' ? '5 швидких запитань • отримай результат та 50 🪙' : '5 quick questions • get a score & 50 🪙'}
          </p>
        </div>
        <button onClick={() => setStep(1)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary hover:bg-primary/85 text-white text-sm font-semibold shadow-[0_0_16px_rgba(139,92,246,0.35)] transition-all active:scale-95">
          {lang === 'ua' ? 'Розпочати тест' : 'Start the test'}
          <ChevronRight className="w-4 h-4" />
        </button>
        {alreadyRewarded && (
          <p className="text-[10px] text-white/30">
            {lang === 'ua' ? 'Монети вже отримано сьогодні' : 'Coins already earned today'}
          </p>
        )}
      </div>
    );
  }

  // Result
  if (step === 6 && result) {
    return (
      <div className="flex flex-col gap-4 p-4">
        <div className="text-center">
          <div className="text-4xl mb-2">{result.emoji}</div>
          <h3 className="text-base font-bold text-white">{result.label}</h3>
          <p className="text-xs text-white/40 mt-1">{lang === 'ua' ? 'Результат' : 'Score'}: {totalScore}/10</p>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-xl p-3.5">
          <p className="text-xs text-white/70 leading-relaxed">{result.tip}</p>
        </div>
        <button onClick={reset} className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-white/60 text-xs font-semibold transition-all active:scale-95">
          <RotateCcw className="w-3.5 h-3.5" />
          {lang === 'ua' ? 'Пройти знову' : 'Retake test'}
        </button>
      </div>
    );
  }

  // Question (steps 1-5)
  const qIdx = step - 1;
  const q = STRESS_QUESTIONS[qIdx];
  const progress = (qIdx / STRESS_QUESTIONS.length) * 100;

  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Progress */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-[10px] text-white/40">
          <span>{lang === 'ua' ? `Питання ${step} з ${STRESS_QUESTIONS.length}` : `Question ${step} of ${STRESS_QUESTIONS.length}`}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Question */}
      <p className="text-sm font-semibold text-white leading-snug">{lang === 'ua' ? q.ua : q.en}</p>

      {/* Options */}
      <div className="flex flex-col gap-2">
        {q.options.map((opt, i) => (
          <button key={i} onClick={() => handleAnswer(opt.score)}
            className="w-full text-left py-3 px-4 rounded-xl bg-white/5 hover:bg-primary/20 hover:border-primary/40 border border-white/10 text-sm text-white/80 hover:text-white transition-all active:scale-98 font-medium">
            {lang === 'ua' ? opt.ua : opt.en}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function RelaxPage() {
  const { t } = useLanguage();

  const [breathing, setBreathing] = useState(false);
  const [phase, setPhase] = useState<Phase>('inhale');
  const [timeLeft, setTimeLeft] = useState(4);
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
    if (!breathing) { setPhase('inhale'); setTimeLeft(4); }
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
      if (audioCtxRef.current?.state === 'running') audioCtxRef.current.close().catch(() => {});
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

      {/* Breathing */}
      <section className="glass-panel p-6 rounded-3xl flex flex-col items-center">
        <div className="flex items-center gap-2 mb-8">
          <h2 className="text-xl font-bold text-white">{t('breathing')}</h2>
          <HelpButton title="What is 4-7-8 Breathing?" body="Breathe in for 4 seconds → hold for 7 seconds → breathe out slowly for 8 seconds. This calms your nervous system and helps you fall asleep faster." />
        </div>
        <div className="relative w-48 h-48 flex items-center justify-center mb-8">
          <div className={`absolute inset-0 rounded-full border-2 border-white/20 transition-all duration-[4000ms] ease-in-out ${breathing ? getPhaseColor() : 'shadow-[0_0_20px_rgba(255,255,255,0.1)]'} ${breathing && phase === 'inhale' ? 'scale-150 opacity-50' : ''} ${breathing && phase === 'hold' ? 'scale-150 opacity-80' : ''} ${breathing && phase === 'exhale' ? 'scale-100 opacity-50 duration-[8000ms]' : ''}`} />
          <div className="relative z-10 flex flex-col items-center justify-center bg-background/50 backdrop-blur-sm w-32 h-32 rounded-full border border-white/10">
            {breathing ? (
              <><span className="text-base font-medium text-white">{getPhaseText()}</span><span className="text-4xl font-bold text-white mt-1">{timeLeft}</span></>
            ) : (
              <span className="text-white/60 text-sm text-center leading-tight px-2">4-7-8<br />Breathing</span>
            )}
          </div>
        </div>
        <Button onClick={toggleBreathing} className="w-full bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl h-12 text-base">
          {breathing ? <><Square className="w-5 h-5 mr-2" />{t('stop')}</> : <><Play className="w-5 h-5 mr-2 ml-1" />{t('start')}</>}
        </Button>
      </section>

      {/* Stress Test */}
      <section className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl overflow-hidden">
        <StressTest />
      </section>

      {/* Ambient sounds */}
      <section>
        <div className="flex items-center gap-2 mb-4 pl-2">
          <h2 className="text-xl font-bold text-white">{t('ambientSounds')}</h2>
          <HelpButton title="Ambient Sounds" body="Soft background sounds help your brain relax and block out noise. Pick one or mix a few!" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {SOUND_DEFS.map(sound => {
            const isActive = activeSounds[sound.id];
            return (
              <button key={sound.id} onClick={() => toggleSound(sound.id, sound.freq)}
                className={`glass-panel p-4 rounded-2xl flex flex-col items-center justify-center gap-3 transition-all duration-300 ${isActive ? 'bg-primary/20 border-primary/50 shadow-[0_0_15px_rgba(139,92,246,0.3)]' : 'hover:bg-white/10'}`}>
                <div className={`p-3 rounded-full ${isActive ? 'bg-primary/30 animate-pulse' : 'bg-white/5'}`}>
                  <sound.icon className={`w-6 h-6 ${isActive ? 'text-primary' : 'text-white/70'}`} />
                </div>
                <span className={`text-sm font-medium ${isActive ? 'text-white' : 'text-white/70'}`}>{t(sound.key as any)}</span>
              </button>
            );
          })}
        </div>
      </section>

    </div>
  );
}
