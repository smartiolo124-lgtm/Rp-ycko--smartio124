import React, { useEffect, useRef, useState } from 'react';
import { gameAudio } from '../../game/audio';
import {
  computeRetestAlcoSensorReading,
  evaluateAlcoSensorReading,
} from '../../game/policeSystem';
import { PoliceBreathTestRecord } from '../../game/types';

interface AlcoSensorDeviceProps {
  intoxicationLevel: number;
  currentTimeMinutes: number;
  onAdvanceGameMinutes?: (minutes: number) => void;
  onResultReady: (records: PoliceBreathTestRecord[], highestPromile: number) => void;
  onRefuseBlow: () => void;
  onGoToStation: () => void;
}

function formatClock(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const AlcoSensorDevice: React.FC<AlcoSensorDeviceProps> = ({
  intoxicationLevel,
  currentTimeMinutes,
  onAdvanceGameMinutes,
  onResultReady,
  onRefuseBlow,
  onGoToStation,
}) => {
  const [phase, setPhase] = useState<
    | 'ready'
    | 'blowing_1'
    | 'result_1'
    | 'countdown_15m'
    | 'ready_2'
    | 'blowing_2'
    | 'complete'
  >('ready');

  const [displayDigits, setDisplayDigits] = useState<string>('0,00');
  const [ledColor, setLedColor] = useState<'off' | 'green' | 'red'>('off');
  const [records, setRecords] = useState<PoliceBreathTestRecord[]>([]);
  const [countdownSecondsLeft, setCountdownSecondsLeft] = useState(15 * 60);

  const timersRef = useRef<number[]>([]);
  const onAdvanceGameMinutesRef = useRef(onAdvanceGameMinutes);
  onAdvanceGameMinutesRef.current = onAdvanceGameMinutes;

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current.forEach((id) => window.clearInterval(id));
    };
  }, []);

  useEffect(() => {
    if (phase !== 'countdown_15m') return;
    if (countdownSecondsLeft <= 0) {
      onAdvanceGameMinutesRef.current?.(15);
      setPhase('ready_2');
      return;
    }
    const tickTimer = window.setTimeout(() => {
      setCountdownSecondsLeft((prev) => Math.max(0, prev - 180));
    }, 450);
    return () => window.clearTimeout(tickTimer);
  }, [phase, countdownSecondsLeft]);

  const runBlowAnimation = (
    targetPromile: number,
    led: 'green' | 'red',
    onFinish: () => void
  ) => {
    setLedColor('off');
    gameAudio.playBreathBlow(1950);

    let step = 0;
    const rollInterval = window.setInterval(() => {
      step += 1;
      const frac = Math.min(1, step / 14);
      const jitter = frac < 0.85 ? (Math.random() * 0.14 - 0.05) : 0;
      const val = Math.max(0, targetPromile * frac + jitter);
      setDisplayDigits(val.toFixed(2).replace('.', ','));
    }, 125);
    timersRef.current.push(rollInterval);

    const finishTimer = window.setTimeout(() => {
      window.clearInterval(rollInterval);
      setDisplayDigits(targetPromile.toFixed(2).replace('.', ','));
      setLedColor(led);
      gameAudio.playAlcoAnalyzeBeep(led === 'red');
      onFinish();
    }, 1900);
    timersRef.current.push(finishTimer);
  };

  const handleBlowFirst = () => {
    if (phase !== 'ready') return;
    setPhase('blowing_1');
    const res = evaluateAlcoSensorReading(intoxicationLevel);
    const firstRecord: PoliceBreathTestRecord = {
      measurementNumber: 1,
      timeLabel: formatClock(currentTimeMinutes),
      promile: res.promile,
      formatted: res.formatted,
      led: res.led,
      statusLabel: res.statusLabel,
    };

    runBlowAnimation(res.promile, res.led, () => {
      setRecords([firstRecord]);
      if (res.promile >= 0.2) {
        setPhase('result_1');
      } else {
        setPhase('complete');
        onResultReady([firstRecord], res.promile);
      }
    });
  };

  const handleStart15MinWait = () => {
    if (phase !== 'result_1') return;
    setCountdownSecondsLeft(15 * 60);
    setPhase('countdown_15m');
  };

  const handleBlowSecond = () => {
    if (phase !== 'ready_2') return;
    setPhase('blowing_2');
    const first = records[0];
    const retest = computeRetestAlcoSensorReading(first?.promile ?? 0.25, intoxicationLevel);
    const secondRecord: PoliceBreathTestRecord = {
      measurementNumber: 2,
      timeLabel: formatClock(currentTimeMinutes + 15),
      promile: retest.promile,
      formatted: retest.formatted,
      led: retest.led,
      statusLabel: retest.statusLabel,
    };

    runBlowAnimation(retest.promile, retest.led, () => {
      const updated = [first, secondRecord].filter(Boolean) as PoliceBreathTestRecord[];
      setRecords(updated);
      setPhase('complete');
      const highest = Math.max(...updated.map((r) => r.promile));
      onResultReady(updated, highest);
    });
  };

  const isBlowing = phase === 'blowing_1' || phase === 'blowing_2';
  const latest = records[records.length - 1];
  const minsLeft = Math.floor(countdownSecondsLeft / 60);
  const secsLeft = countdownSecondsLeft % 60;

  return (
    <div className="space-y-3 rounded-2xl border border-amber-500/35 bg-slate-950/85 p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
            Alkomat Bezustnikowy · AlcoSensor iBlow
          </p>
          <h4 className="text-sm font-bold text-white">
            Badanie zawartości alkoholu w wydychanym powietrzu
          </h4>
        </div>
        {latest && (
          <span
            className={`rounded-md px-2.5 py-1 text-xs font-extrabold tabular-nums ${
              latest.led === 'red'
                ? 'border border-rose-500/50 bg-rose-500/20 text-rose-300'
                : 'border border-emerald-500/50 bg-emerald-500/20 text-emerald-300'
            }`}
          >
            {latest.formatted}‰
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[190px_1fr] items-center">
        {/* Physical iBlow graphic with LCD + LED + airflow */}
        <div className="relative mx-auto flex h-72 w-44 items-center justify-center rounded-xl bg-white p-2 shadow-inner">
          <div className="relative h-full w-full">
            <img
              src="/assets/aistudio/Screenshot_20261213_234032_Allegro_dfcacb0c.jpg"
              alt="Alkomat AlcoSensor iBlow"
              className={`h-full w-full object-contain transition-transform duration-300 ${
                isBlowing ? 'scale-[1.03]' : ''
              }`}
            />

            {isBlowing && (
              <div className="pointer-events-none absolute left-[24%] top-[3%] right-[24%] h-[13%] flex items-center justify-center">
                <div className="h-full w-full animate-pulse rounded-full bg-sky-400/35 ring-2 ring-sky-400/60" />
                <span className="absolute text-[9px] font-black uppercase tracking-widest text-sky-900">
                  DMUCHANIE...
                </span>
              </div>
            )}

            <div className="pointer-events-none absolute left-[38.5%] top-[17.5%] w-[23%] h-[11%] flex flex-col items-center justify-center rounded bg-slate-950/90 px-0.5">
              <div
                className={`font-mono text-sm font-black leading-none tabular-nums ${
                  ledColor === 'red'
                    ? 'text-rose-400'
                    : ledColor === 'green'
                      ? 'text-emerald-400'
                      : isBlowing
                        ? 'text-sky-300'
                        : 'text-amber-300'
                }`}
              >
                {displayDigits}
              </div>
              <div className="mt-0.5 text-[7px] font-bold text-slate-400">‰ BAC</div>
            </div>

            <div
              className={`pointer-events-none absolute left-[47.5%] top-[39%] h-2.5 w-2.5 rounded-full transition-all ${
                ledColor === 'green'
                  ? 'bg-emerald-400 shadow-[0_0_10px_#22c55e]'
                  : ledColor === 'red'
                    ? 'animate-ping bg-rose-500 shadow-[0_0_12px_#ef4444]'
                    : isBlowing
                      ? 'animate-pulse bg-sky-400'
                      : 'bg-slate-600'
              }`}
            />
          </div>
        </div>

        {/* Controls & measurement log */}
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3 text-xs text-slate-200">
            {phase === 'ready' && (
              <p>
                Funkcjonariusz podsuwa ustnik bezkontaktowy AlcoSensor iBlow:
                <span className="mt-1 block italic text-slate-300">
                  „Proszę dmuchać równomiernie przez dwie sekundy aż do sygnału dźwiękowego.”
                </span>
              </p>
            )}
            {phase === 'blowing_1' && (
              <p className="font-semibold text-sky-300">
                Pobieranie próbki powietrza... Trwa analiza czujnika elektrochemicznego.
              </p>
            )}
            {phase === 'result_1' && latest && (
              <div className="space-y-2">
                <p className="font-bold text-rose-300">
                  Wykryto alkohol: {latest.formatted}‰ — {latest.statusLabel}.
                </p>
                <p className="text-slate-300">
                  Zgodnie z procedurą (zarządzenie KGP) wymagane jest odczekanie{' '}
                  <strong>15 minut czasu gry</strong> przed drugim badaniem weryfikacyjnym.
                </p>
                <button
                  type="button"
                  onClick={handleStart15MinWait}
                  className="w-full rounded-xl bg-amber-500 px-3 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-amber-400"
                >
                  Rozpocznij odliczanie 15 minut do II badania
                </button>
              </div>
            )}
            {phase === 'countdown_15m' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between font-bold text-amber-300">
                  <span>Oczekiwanie na II badanie (procedura 15 min)</span>
                  <span className="font-mono tabular-nums">
                    {String(minsLeft).padStart(2, '0')}:{String(secsLeft).padStart(2, '0')}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-amber-400 transition-all duration-300"
                    style={{ width: `${Math.round(((900 - countdownSecondsLeft) / 900) * 100)}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  Funkcjonariusz kontroluje stan kierowcy na poboczu, nie dopuszczając do spożycia płynów.
                </p>
              </div>
            )}
            {phase === 'ready_2' && (
              <div className="space-y-2">
                <p className="font-bold text-amber-300">
                  Minęło 15 minut. Urządzenie AlcoSensor gotowe do drugiego pomiaru weryfikacyjnego.
                </p>
                <button
                  type="button"
                  onClick={handleBlowSecond}
                  className="w-full rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-500"
                >
                  DMUCHAM — II badanie kontrolne
                </button>
              </div>
            )}
            {phase === 'blowing_2' && (
              <p className="font-semibold text-sky-300">
                Wykonywanie drugiego pomiaru kontrolnego po 15 minutach...
              </p>
            )}
            {phase === 'complete' && latest && (
              <p className={latest.led === 'red' ? 'font-bold text-rose-300' : 'font-bold text-emerald-300'}>
                {records.length === 2
                  ? 'Zakończono oba pomiary. Oba wyniki zostały zapisane w historii kontroli.'
                  : latest.statusLabel}
              </p>
            )}
          </div>

          {records.length > 0 && (
            <div className="space-y-1.5">
              {records.map((rec) => (
                <div
                  key={rec.measurementNumber}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs"
                >
                  <span className="text-slate-300">
                    Pomiar #{rec.measurementNumber} ({rec.timeLabel})
                  </span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      rec.led === 'red' ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {rec.formatted}‰
                  </span>
                </div>
              ))}
            </div>
          )}

          {phase === 'ready' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={handleBlowFirst}
                className="whitespace-nowrap rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-500"
              >
                DMUCHAM
              </button>
              <button
                type="button"
                onClick={onRefuseBlow}
                className="whitespace-nowrap rounded-xl border border-rose-500/50 bg-rose-500/15 px-3 py-2.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25"
              >
                NIE DMUCHAM
              </button>
              <button
                type="button"
                onClick={onGoToStation}
                className="whitespace-nowrap rounded-xl border border-sky-500/50 bg-sky-500/15 px-3 py-2.5 text-xs font-bold text-sky-200 transition hover:bg-sky-500/25"
              >
                JAZDA NA KOMENDĘ
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
