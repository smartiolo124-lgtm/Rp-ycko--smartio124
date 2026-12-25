import React, { useEffect, useRef, useState } from 'react';
import { getGeneralSettings, subscribeGeneralSettings } from '../game/generalSettings';

/**
 * Compact, zero-overhead top-left FPS counter overlay.
 * Only schedules requestAnimationFrame while enabled in General Settings.
 */
export const FpsOverlay: React.FC = () => {
  const [enabled, setEnabled] = useState<boolean>(() => getGeneralSettings().showFpsCounter);
  const badgeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return subscribeGeneralSettings((next) => {
      setEnabled(next.showFpsCounter);
    });
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let rafId = 0;
    let frameCount = 0;
    let lastSampleTime = performance.now();

    const tick = (now: number) => {
      frameCount += 1;
      const elapsed = now - lastSampleTime;
      if (elapsed >= 450) {
        const fps = Math.max(1, Math.round((frameCount * 1000) / elapsed));
        frameCount = 0;
        lastSampleTime = now;
        const el = badgeRef.current;
        if (el) {
          el.textContent = `${fps} FPS`;
          if (fps >= 50) {
            el.style.color = '#34d399';
          } else if (fps >= 30) {
            el.style.color = '#fcd34d';
          } else {
            el.style.color = '#fb7185';
          }
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={badgeRef}
      data-ui-no-scale="true"
      aria-hidden="true"
      className="fixed top-1.5 left-1.5 z-[1600] pointer-events-none select-none rounded bg-slate-950/65 backdrop-blur-sm border border-slate-700/50 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none tabular-nums text-emerald-400 shadow-sm"
    >
      -- FPS
    </div>
  );
};
