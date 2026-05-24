import { useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { RotateCcw, AlarmClock } from 'lucide-react';

function addMinutes(timeStr: string, mins: number): string {
  const [hStr, mStr] = timeStr.split(':');
  const totalMins = parseInt(hStr) * 60 + parseInt(mStr) - mins;
  const clamped = ((totalMins % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60).toString().padStart(2, '0');
  const m = (clamped % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
}

function formatTime(t: string): string {
  const [h, m] = t.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${m.toString().padStart(2, '0')} ${period}`;
}

export default function CyclesPage() {
  const { t } = useLanguage();
  const [wakeTime, setWakeTime] = useState('07:00');
  const [calculated, setCalculated] = useState(false);

  // 90 min cycles + 14 min fall asleep offset
  const FALL_ASLEEP = 14;
  const CYCLE = 90;

  const bedtimes = [
    { label: t('cycles6'), cycles: 6, time: addMinutes(wakeTime, FALL_ASLEEP + CYCLE * 6) },
    { label: t('cycles5'), cycles: 5, time: addMinutes(wakeTime, FALL_ASLEEP + CYCLE * 5) },
    { label: t('cycles4'), cycles: 4, time: addMinutes(wakeTime, FALL_ASLEEP + CYCLE * 4) },
  ];

  const qualityColors = ['text-green-400', 'text-blue-400', 'text-yellow-400'];
  const qualityBg = ['bg-green-400/10 border-green-400/30', 'bg-blue-400/10 border-blue-400/30', 'bg-yellow-400/10 border-yellow-400/30'];

  return (
    <div className="pb-4 px-4 pt-4 space-y-5 animate-in fade-in duration-500" data-testid="page-cycles">

      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <RotateCcw className="w-5 h-5 text-primary" />
          <h2 className="text-base font-bold text-white">{t('cycles')}</h2>
        </div>

        <div className="space-y-3">
          <label className="text-xs text-white/60">{t('wakeUpAt')}</label>
          <input
            type="time"
            value={wakeTime}
            onChange={(e) => { setWakeTime(e.target.value); setCalculated(false); }}
            className="w-full bg-white/5 border border-white/15 text-white rounded-xl px-4 py-3 text-lg font-bold text-center focus:outline-none focus:border-primary/60 transition-colors"
            data-testid="input-waketime"
          />
          <button
            onClick={() => setCalculated(true)}
            className="w-full bg-primary hover:bg-primary/85 text-white rounded-xl py-3 font-semibold text-sm transition-all shadow-[0_0_15px_rgba(139,92,246,0.3)] active:scale-95"
            data-testid="button-calc-cycles"
          >
            {t('calcCycles')}
          </button>
        </div>
      </div>

      {calculated && (
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-5 animate-in fade-in slide-in-from-bottom-4 duration-400">
          <h3 className="text-sm font-semibold text-white/70 mb-1">{t('goodBedtimes')}</h3>
          <p className="text-[10px] text-white/35 mb-4">{t('sleepCyclesInfo')}</p>

          <div className="space-y-3">
            {bedtimes.map((b, i) => (
              <div key={i} className={`flex items-center justify-between border rounded-xl px-4 py-3.5 ${qualityBg[i]}`}>
                <div>
                  <span className={`text-2xl font-bold ${qualityColors[i]}`}>{formatTime(b.time)}</span>
                  <p className="text-[10px] text-white/40 mt-0.5">{b.label}</p>
                </div>
                <div className={`flex items-center gap-1 ${qualityColors[i]}`}>
                  {Array.from({ length: b.cycles }).map((_, j) => (
                    <div key={j} className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 bg-white/3 rounded-xl p-3 flex items-start gap-2">
            <AlarmClock className="w-4 h-4 text-primary/60 shrink-0 mt-0.5" />
            <p className="text-[10px] text-white/40 leading-relaxed">
              Waking up between sleep cycles leaves you feeling more refreshed. The green option gives the most sleep.
            </p>
          </div>
        </div>
      )}

      {/* Visual cycle diagram */}
      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4">
        <h3 className="text-xs font-semibold text-white/50 mb-3 uppercase tracking-wider">Sleep Cycle Pattern</h3>
        <div className="flex items-end gap-1 h-16 w-full">
          {[0.3, 0.7, 1, 0.6, 0.9, 1, 0.5, 0.8, 1, 0.4, 0.7, 0.95].map((v, i) => (
            <div
              key={i}
              className="flex-1 rounded-t-sm bg-gradient-to-t from-primary/70 to-primary/20 transition-all"
              style={{ height: `${v * 100}%` }}
            />
          ))}
        </div>
        <div className="flex justify-between text-[9px] text-white/25 mt-1">
          <span>Light</span>
          <span>Deep</span>
          <span>REM</span>
          <span>Light</span>
        </div>
      </div>

    </div>
  );
}
