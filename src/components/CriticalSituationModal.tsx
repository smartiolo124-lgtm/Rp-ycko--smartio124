import React, { useEffect, useRef } from 'react';
import { AlertTriangle, ArrowLeft, ArrowRight, Gauge, ShieldAlert } from 'lucide-react';
import { ActiveCriticalSituation } from '../game/trafficOffenses';

interface CriticalSituationModalProps {
  situation: ActiveCriticalSituation;
  onUpdateSituation: (next: ActiveCriticalSituation) => void;
  onRecovered: (sit: ActiveCriticalSituation) => void;
  onFailed: (sit: ActiveCriticalSituation) => void;
}

export const CriticalSituationModal: React.FC<CriticalSituationModalProps> = ({
  situation,
  onUpdateSituation,
  onRecovered,
  onFailed,
}) => {
  const sitRef = useRef<ActiveCriticalSituation>(situation);
  sitRef.current = situation;
  const finishedRef = useRef(false);

  const applySteerTap = (dir: 'left' | 'right') => {
    if (finishedRef.current) return;
    const cur = sitRef.current;
    const isCorrect = dir === cur.requiredDirection;
    const shift = dir === 'left' ? -24 : 24;
    const nextInstability = Math.max(-100, Math.min(100, cur.instabilityPct + shift));
    const nextRecovery = isCorrect
      ? Math.min(100, cur.recoveryPct + 16)
      : Math.max(0, cur.recoveryPct - 8);

    // Flip or adapt required direction toward center (0)
    const nextDir: 'left' | 'right' =
      nextInstability > 8 ? 'left' : nextInstability < -8 ? 'right' : Math.random() < 0.5 ? 'left' : 'right';

    const updated: ActiveCriticalSituation = {
      ...cur,
      instabilityPct: nextInstability,
      recoveryPct: nextRecovery,
      requiredDirection: nextDir,
    };
    sitRef.current = updated;
    onUpdateSituation(updated);

    if (nextRecovery >= 100 || (Math.abs(nextInstability) <= 14 && nextRecovery >= 76)) {
      finishedRef.current = true;
      onRecovered(updated);
    } else if (Math.abs(nextInstability) >= 97) {
      finishedRef.current = true;
      onFailed(updated);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        applySteerTap('left');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        applySteerTap('right');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Drift instability oscillation tick (0.5x slow-mo feel)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (finishedRef.current) return;
      const cur = sitRef.current;
      const driftSign = cur.instabilityPct >= 0 ? 1 : -1;
      const pushOut = driftSign * (2.6 + Math.min(2.2, cur.speedKmh / 65));
      const nextInstability = Math.max(-100, Math.min(100, cur.instabilityPct + pushOut));
      const nextElapsed = cur.elapsedSec + 0.08;
      const nextDir: 'left' | 'right' = nextInstability >= 0 ? 'left' : 'right';

      const updated: ActiveCriticalSituation = {
        ...cur,
        instabilityPct: nextInstability,
        elapsedSec: nextElapsed,
        requiredDirection: nextDir,
      };
      sitRef.current = updated;
      onUpdateSituation(updated);

      if (Math.abs(nextInstability) >= 96) {
        finishedRef.current = true;
        onFailed(updated);
      } else if (nextElapsed >= cur.maxDurationSec) {
        if (cur.recoveryPct >= 62 && Math.abs(nextInstability) < 60) {
          finishedRef.current = true;
          onRecovered(updated);
        } else {
          finishedRef.current = true;
          onFailed(updated);
        }
      }
    }, 80);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stabilityMarkerPct = Math.max(4, Math.min(96, 50 + situation.instabilityPct * 0.48));
  const timeRemainingPct = Math.max(
    0,
    Math.min(100, Math.round(((situation.maxDurationSec - situation.elapsedSec) / situation.maxDurationSec) * 100))
  );

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/65 backdrop-blur-[2px] p-3 sm:p-5 pointer-events-auto">
      <div className="w-full max-w-md rounded-2xl border border-rose-500/60 bg-slate-950/95 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-rose-950/60 border-b border-rose-500/30">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                Krytyczna sytuacja · Czas 0,5×
              </div>
              <h3 className="text-sm font-extrabold text-white leading-tight">
                {situation.scenarioTitle}
              </h3>
            </div>
          </div>
          <div className="text-right font-mono tabular-nums">
            <div className="text-sm font-black text-amber-300">{situation.speedKmh} km/h</div>
            <div className="text-[10px] text-slate-400">0,5× SLOW-MO</div>
          </div>
        </div>

        <div className="p-4 space-y-4">
          <p className="text-xs text-slate-200 leading-relaxed">
            {situation.scenarioDescription}
          </p>

          {/* Visual top-down car skid indicator */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-slate-400">Opanowanie poślizgu</span>
              <span className="font-bold text-emerald-400 tabular-nums">
                {Math.round(situation.recoveryPct)}%
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-75"
                style={{ width: `${Math.min(100, situation.recoveryPct)}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono pt-1">
              <span className="text-rose-300">Utrata toru (Lewo)</span>
              <span className="text-emerald-300 font-bold">OŚ RÓWNOWAGI</span>
              <span className="text-rose-300">Utrata toru (Prawo)</span>
            </div>
            <div className="relative h-7 rounded-lg bg-slate-950 border border-slate-700 overflow-hidden flex items-center">
              <div className="absolute inset-y-0 left-[36%] right-[36%] bg-emerald-500/20 border-x border-emerald-500/50" />
              <div
                className="absolute top-1 bottom-1 w-3 -ml-1.5 rounded bg-amber-400 shadow"
                style={{ left: `${stabilityMarkerPct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
              <span>{situation.carLabel}</span>
              <span className="inline-flex items-center gap-1">
                <Gauge className="w-3 h-3 text-amber-400" />
                Czas decyzji: <strong className="text-slate-200 tabular-nums">{timeRemainingPct}%</strong>
              </span>
            </div>
          </div>

          {/* Required Prompt Banner */}
          <div className="rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-2 text-center">
            <div className="text-[11px] font-bold text-amber-200 uppercase tracking-wide flex items-center justify-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
              Szybko klikaj lub naciskaj klawisz:
              <strong className="text-white">
                {situation.requiredDirection === 'left' ? 'W LEWO (← / A)' : 'W PRAWO (→ / D)'}
              </strong>
            </div>
          </div>

          {/* Touch + Keyboard Control Buttons >= 44px */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => applySteerTap('left')}
              className={`min-h-[54px] flex items-center justify-center gap-2 rounded-xl border text-sm font-black transition active:scale-[0.97] cursor-pointer ${
                situation.requiredDirection === 'left'
                  ? 'border-amber-300 bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/30'
                  : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
              }`}
            >
              <ArrowLeft className="w-5 h-5" />
              <span>W LEWO (A)</span>
            </button>

            <button
              type="button"
              onClick={() => applySteerTap('right')}
              className={`min-h-[54px] flex items-center justify-center gap-2 rounded-xl border text-sm font-black transition active:scale-[0.97] cursor-pointer ${
                situation.requiredDirection === 'right'
                  ? 'border-amber-300 bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/30'
                  : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
              }`}
            >
              <span>W PRAWO (D)</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
