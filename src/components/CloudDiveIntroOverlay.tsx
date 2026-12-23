import React, { useEffect, useMemo, useRef, useState } from 'react';

interface CloudDiveIntroOverlayProps {
  active: boolean;
  playerName?: string;
  durationMs?: number;
  onProgress?: (progress: number) => void;
  onComplete: () => void;
}

interface CloudBankSpec {
  id: string;
  topPct: number;
  leftPct: number;
  widthPx: number;
  heightPx: number;
  dir: 'left' | 'right';
  driftDistancePct: number;
  opacity: number;
  blurPx: number;
  delayMs: number;
}

export const CloudDiveIntroOverlay: React.FC<CloudDiveIntroOverlayProps> = ({
  active,
  playerName,
  durationMs = 2850,
  onProgress,
  onComplete,
}) => {
  const [progress, setProgress] = useState(0);
  const completedRef = useRef(false);
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const cloudBanks = useMemo<CloudBankSpec[]>(
    () => [
      { id: 'c1', topPct: -8, leftPct: -12, widthPx: 620, heightPx: 290, dir: 'left', driftDistancePct: 38, opacity: 0.92, blurPx: 14, delayMs: 0 },
      { id: 'c2', topPct: -4, leftPct: 48, widthPx: 680, heightPx: 310, dir: 'right', driftDistancePct: 42, opacity: 0.9, blurPx: 16, delayMs: 0 },
      { id: 'c3', topPct: 24, leftPct: -18, widthPx: 700, heightPx: 320, dir: 'left', driftDistancePct: 48, opacity: 0.88, blurPx: 18, delayMs: 0 },
      { id: 'c4', topPct: 28, leftPct: 52, widthPx: 640, heightPx: 280, dir: 'right', driftDistancePct: 44, opacity: 0.86, blurPx: 15, delayMs: 0 },
      { id: 'c5', topPct: 58, leftPct: -10, widthPx: 660, heightPx: 300, dir: 'left', driftDistancePct: 46, opacity: 0.9, blurPx: 17, delayMs: 0 },
      { id: 'c6', topPct: 62, leftPct: 42, widthPx: 720, heightPx: 330, dir: 'right', driftDistancePct: 46, opacity: 0.92, blurPx: 18, delayMs: 0 },
      { id: 'c7', topPct: 14, leftPct: 18, widthPx: 540, heightPx: 260, dir: 'left', driftDistancePct: 34, opacity: 0.78, blurPx: 20, delayMs: 0 },
      { id: 'c8', topPct: 44, leftPct: 20, widthPx: 580, heightPx: 270, dir: 'right', driftDistancePct: 36, opacity: 0.8, blurPx: 22, delayMs: 0 },
    ],
    []
  );

  useEffect(() => {
    if (!active) {
      completedRef.current = false;
      setProgress(0);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      completedRef.current = true;
      onProgressRef.current?.(1);
      onCompleteRef.current();
      return;
    }

    completedRef.current = false;
    setProgress(0);
    onProgressRef.current?.(0);

    const startTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      if (completedRef.current) return;
      const elapsed = now - startTs;
      const raw = Math.min(1, Math.max(0, elapsed / durationMs));
      setProgress(raw);
      onProgressRef.current?.(raw);

      if (raw >= 1) {
        completedRef.current = true;
        onCompleteRef.current();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [active, durationMs]);

  if (!active) return null;

  // Clouds stay dense at the very start, then sweep outwards and dissolve rapidly
  const partEase = 1 - Math.pow(1 - Math.min(1, progress * 1.15), 2.4);
  const overallFade =
    progress < 0.16
      ? 1
      : Math.max(0, 1 - Math.pow((progress - 0.16) / 0.84, 1.35));
  const altitudeMeters = Math.max(0, Math.round((1 - Math.pow(progress, 0.72)) * 2800));
  const skyWashOpacity = Math.max(0, 1 - Math.pow(progress, 0.85)) * 0.62;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[75] overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* High-altitude atmospheric sky haze */}
      <div
        className="absolute inset-0"
        style={{
          opacity: skyWashOpacity,
          background:
            'radial-gradient(circle at 50% 45%, rgba(226,242,255,0.52) 0%, rgba(16,32,48,0.72) 55%, rgba(5,10,16,0.92) 100%)',
        }}
      />

      {/* Drifting & parting cumulus cloud layers */}
      {cloudBanks.map((bank) => {
        const sign = bank.dir === 'left' ? -1 : 1;
        const shiftX = sign * partEase * bank.driftDistancePct;
        const scale = 1 + partEase * 0.48;
        const bankOpacity = Math.max(0, bank.opacity * overallFade);
        return (
          <div
            key={bank.id}
            className="absolute rounded-full will-change-transform"
            style={{
              top: `${bank.topPct}%`,
              left: `${bank.leftPct}%`,
              width: `${bank.widthPx}px`,
              height: `${bank.heightPx}px`,
              opacity: bankOpacity,
              filter: `blur(${bank.blurPx}px)`,
              transform: `translate3d(${shiftX}vw, ${(partEase - 0.1) * (bank.topPct < 35 ? -14 : 14)}vh, 0) scale(${scale})`,
              background:
                'radial-gradient(ellipse at 35% 40%, rgba(248,252,255,0.96) 0%, rgba(214,228,240,0.82) 38%, rgba(148,175,198,0.34) 68%, rgba(148,175,198,0) 100%)',
            }}
          />
        );
      })}

      {/* Subtle descent HUD readout */}
      <div
        className="absolute bottom-8 left-1/2 -translate-x-1/2 text-center transition-opacity duration-300"
        style={{ opacity: progress > 0.88 ? (1 - progress) / 0.12 : 1 }}
      >
        <div className="inline-flex flex-col items-center gap-1 rounded-xl border border-emerald-400/25 bg-[#070d12]/75 px-5 py-2.5 backdrop-blur-md shadow-2xl">
          <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-300">
            MY LIFE LAB
          </span>
          <span className="text-xs font-medium text-slate-100">
            {playerName ? `Zbliżanie do postaci: ${playerName}` : 'Zbliżanie z lotu ptaka...'}
          </span>
          <span className="font-mono text-[11px] tabular-nums text-slate-300">
            Wysokość: {altitudeMeters.toLocaleString('pl-PL')} m
          </span>
        </div>
      </div>
    </div>
  );
};
