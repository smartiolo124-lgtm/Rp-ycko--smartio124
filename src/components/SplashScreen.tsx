import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SkipForward } from 'lucide-react';

interface SplashScreenProps {
  durationMs?: number;
  onComplete: () => void;
}

const LOADING_MESSAGES = [
  'Przygotowywanie miasta i dróg...',
  'Wczytywanie dzielnic, szkół i budynków...',
  'Konfigurowanie pojazdów i ruchu ulicznego...',
  'Inicjowanie zapisów i ustawień...',
  'Gotowe do rozpoczęcia życia!',
];

export const SplashScreen: React.FC<SplashScreenProps> = ({
  durationMs = 6000,
  onComplete,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [progress, setProgress] = useState(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const completedRef = useRef(false);
  const holdTimerRef = useRef<number | null>(null);

  const finishImmediately = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setProgress(100);
    onCompleteRef.current();
  };

  useEffect(() => {
    completedRef.current = false;
    const startMs = Date.now();
    let rafId = 0;
    let reachedHundred = false;

    const completeAtHundred = () => {
      if (reachedHundred || completedRef.current) return;
      reachedHundred = true;
      setProgress(100);
      holdTimerRef.current = window.setTimeout(() => {
        holdTimerRef.current = null;
        if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current();
        }
      }, 320);
    };

    const updateProgress = () => {
      if (completedRef.current || reachedHundred) return;
      const elapsed = Date.now() - startMs;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        completeAtHundred();
      }
    };

    const tick = () => {
      updateProgress();
      if (!completedRef.current && !reachedHundred) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    // Fallback interval ensures progress reaches 100% even if rAF is throttled
    const fallbackInterval = window.setInterval(updateProgress, 120);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(fallbackInterval);
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
    };
  }, [durationMs]);

  const roundedPct = Math.min(100, Math.round(progress));
  const msgIdx =
    roundedPct >= 100
      ? LOADING_MESSAGES.length - 1
      : Math.min(
          LOADING_MESSAGES.length - 2,
          Math.floor((progress / 100) * (LOADING_MESSAGES.length - 1))
        );

  return (
    <div
      className="fixed inset-0 z-[2000] flex flex-col items-center justify-center bg-[#070b0a] text-slate-100 px-6 overflow-hidden select-none"
      role="status"
      aria-live="polite"
      aria-label="Ładowanie MY LIFE LAB"
    >
      {/* Subtle Emerald Atmospheric Radial Glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(16, 185, 129, 0.16) 0%, rgba(15, 23, 42, 0.08) 42%, rgba(7, 11, 10, 1) 78%)',
        }}
      />

      {/* Top-right Skip Button (available immediately) */}
      <div className="absolute top-5 right-5 z-10">
        <button
          type="button"
          onClick={finishImmediately}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/85 hover:bg-slate-800 hover:border-emerald-500/50 px-4 py-2 text-xs font-semibold text-slate-200 hover:text-white transition-colors cursor-pointer backdrop-blur-sm"
        >
          <span>Pomiń</span>
          <SkipForward className="w-3.5 h-3.5 text-emerald-400" />
        </button>
      </div>

      {/* Central Spinner + Brand Title */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex flex-col items-center text-center max-w-md w-full"
      >
        <div className="relative flex h-24 w-24 items-center justify-center mb-7">
          <div className="absolute inset-0 rounded-full border-2 border-slate-800/90" />
          <div
            className={`absolute inset-0 rounded-full border-2 border-transparent border-t-emerald-400 border-r-emerald-500/60 ${
              prefersReducedMotion || roundedPct >= 100 ? '' : 'animate-spin'
            } ${roundedPct >= 100 ? 'border-emerald-400' : ''}`}
            style={{ animationDuration: '1.15s' }}
          />
          <div className="font-display text-xl font-bold tracking-tight text-emerald-400">
            ML
          </div>
        </div>

        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[0.14em] text-white">
          MY LIFE LAB
        </h1>
        <p className="mt-2.5 text-xs sm:text-sm text-slate-400">
          {LOADING_MESSAGES[msgIdx]}
        </p>

        {/* Progress Bar */}
        <div className="mt-8 w-full max-w-sm space-y-2">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900 border border-slate-800">
            <div
              className="h-full origin-left rounded-full bg-gradient-to-r from-emerald-600 via-emerald-400 to-teal-300 will-change-transform"
              style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, progress / 100))})` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500">
            <span>Ładowanie świata</span>
            <span className="text-emerald-400 font-semibold">{roundedPct}%</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
