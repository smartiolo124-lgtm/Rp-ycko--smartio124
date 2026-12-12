import React, { useEffect, useState } from 'react';
import { AlertTriangle, Briefcase, CheckCircle2, Clock, Moon, Zap } from 'lucide-react';
import { formatDatePL, formatGameTime, formatPLN } from '../game/catalog';
import { WorkShiftOverlayEvent } from '../game/types';

interface WorkShiftBlackoutOverlayProps {
  event: WorkShiftOverlayEvent;
  onComplete: () => void;
}

export const WorkShiftBlackoutOverlay: React.FC<WorkShiftBlackoutOverlayProps> = ({
  event,
  onComplete,
}) => {
  const [progress, setProgress] = useState<number>(0);

  useEffect(() => {
    setProgress(0);
    const durationMs = 2200;
    const startTs = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const ratio = Math.min(1, (now - startTs) / durationMs);
      setProgress(ratio);
      if (ratio < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [event.id]);

  const isDone = progress >= 1;
  const totalShiftMinutes = Math.round(event.shiftHours * 60);
  const currentAnimatedMinutes =
    (event.startMinutes + Math.round(totalShiftMinutes * progress)) % 1440;

  const startLabel = formatGameTime(event.startMinutes);
  const endLabel = formatGameTime(event.endMinutes);
  const liveClockLabel = isDone ? endLabel : formatGameTime(currentAnimatedMinutes);

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#04060b] text-slate-100 flex items-center justify-center p-4 overflow-y-auto select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Zmiana w pracy"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-800/90 bg-slate-950/95 shadow-2xl p-5 sm:p-6 space-y-5">
        {/* Top status header */}
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Briefcase className="w-4 h-4 text-sky-400" />
            <span>{isDone ? 'Zmiana zakończona' : 'W pracy · Zmiana w toku'}</span>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500">
            {formatDatePL(event.date)}
          </span>
        </div>

        {/* Job identity */}
        <div className="space-y-1">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
            {event.jobTitle}
          </h2>
          <p className="text-xs text-slate-400">
            {event.employer} · {event.category === 'etat' ? 'Umowa o pracę (Etat)' : 'Praca dorywcza'}
          </p>
        </div>

        {/* Big Shift Hours Display */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 text-center space-y-2.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
            <Clock className="w-3.5 h-3.5 text-sky-400" />
            <span>Czas pracy na zmianie</span>
          </div>

          <div className="font-mono text-3xl sm:text-4xl font-bold tracking-tight tabular-nums text-white">
            {startLabel} <span className="text-slate-500 font-normal">→</span> {endLabel}
          </div>

          <p className="text-xs text-slate-300">
            Pracowałeś od <strong className="font-mono text-white">{startLabel}</strong> do{' '}
            <strong className="font-mono text-white">{endLabel}</strong> (
            <strong className="text-sky-300">{event.shiftHours} godz.</strong>)
          </p>

          {/* Animated clock & progress bar */}
          <div className="pt-1 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
              <span>Zegar zmiany: {liveClockLabel}</span>
              <span>{Math.round(progress * 100)}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-[width] duration-75 ${
                  event.wasTired ? 'bg-amber-500' : 'bg-sky-500'
                }`}
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Fatigue / Anxiety Warning or Calm Info */}
        {event.wasTired ? (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-3.5 space-y-2">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs font-bold text-rose-200">
                  {event.wasSeverelyTired
                    ? 'Poszedłeś do pracy skrajnie wyczerpany — silny wzrost lęków!'
                    : 'Poszedłeś do pracy zmęczony — nasiliły się lęki!'}
                </p>
                <p className="text-[11px] text-rose-200/80 leading-relaxed">
                  Przy wejściu na zmianę miałeś tylko{' '}
                  <strong className="font-mono text-white">{event.restBeforeShift}%</strong>{' '}
                  wypoczęcia. Brak snu przed pracą zwiększył poziom lęków i stresu.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 text-xs font-mono tabular-nums">
              <div className="rounded-lg bg-slate-950/70 border border-rose-500/30 px-2.5 py-1.5">
                <span className="block text-[10px] font-sans text-rose-300/80">Lęki</span>
                <span className="font-bold text-rose-300">
                  {event.anxietyBefore}% → {event.anxietyAfter}% (+{event.anxietyGain}%)
                </span>
              </div>
              <div className="rounded-lg bg-slate-950/70 border border-amber-500/30 px-2.5 py-1.5">
                <span className="block text-[10px] font-sans text-amber-300/80">Stres</span>
                <span className="font-bold text-amber-300">
                  {event.stressBefore}% → {event.stressAfter}% (+{event.stressGain}%)
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/25 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Rozpocząłeś zmianę wypoczęty ({event.restBeforeShift}% sił) — brak wzrostu lęków.
            </span>
          </div>
        )}

        {/* Shift Accrual & Stats Summary */}
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <p className="text-[11px] text-slate-400">
              Naliczono za zmianę
            </p>
            <p className="mt-1 font-mono text-base font-bold tabular-nums text-emerald-400">
              +{formatPLN(event.payNet)}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-400">
              Do wypłaty pod koniec mies.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <p className="text-[11px] text-slate-400 inline-flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-400" />
              Wypoczęcie po pracy
            </p>
            <p
              className={`mt-1 font-mono text-base font-bold tabular-nums ${
                event.restAfterShift < 40 ? 'text-rose-400' : 'text-slate-100'
              }`}
            >
              {event.restBeforeShift}% → {event.restAfterShift}%
            </p>
          </div>
        </div>

        {/* End-of-Month Payroll Status */}
        {event.monthEndPayoutSent > 0 ? (
          <div className="rounded-xl border border-emerald-500/50 bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-100 space-y-0.5">
            <p className="font-bold text-emerald-300">
              Koniec miesiąca — wysłano wypłatę: +{formatPLN(event.monthEndPayoutSent)}
            </p>
            <p className="text-[11px] text-emerald-200/85">
              {event.category === 'dorywcza'
                ? `Gotówka za ${event.accruedShiftsCount} zmian trafiła do Twojego portfela.`
                : `Przelew netto za ${event.accruedShiftsCount} zmian został zaksięgowany na koncie bankowym.`}
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-sky-500/30 bg-sky-950/25 px-3.5 py-2.5 text-xs text-sky-100 space-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sky-200/90">Naliczono w tym miesiącu ({event.accruedShiftsCount} zm.):</span>
              <span className="font-mono font-bold tabular-nums text-emerald-300">
                {formatPLN(event.accruedTotalAfterShift)}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Wypłata zostanie wysłana pod koniec miesiąca ({formatDatePL(event.monthEndDate)}).
            </p>
          </div>
        )}

        {/* Action Button */}
        <div className="pt-1 flex items-center justify-end gap-2">
          {!isDone ? (
            <button
              type="button"
              onClick={() => setProgress(1)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors cursor-pointer"
            >
              <Moon className="w-4 h-4 text-slate-400" />
              Pomiń animację zmiany
            </button>
          ) : (
            <button
              type="button"
              onClick={onComplete}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 px-4 py-3 text-sm font-semibold text-slate-950 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Zakończ zmianę i wróć ({endLabel})
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
