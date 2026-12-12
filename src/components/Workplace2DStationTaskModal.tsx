import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Hand, X } from 'lucide-react';
import { gameAudio } from '../game/audio';
import { WorkplaceStation } from '../game/workplace2dBlueprints';

interface Workplace2DStationTaskModalProps {
  station: WorkplaceStation;
  accentColor: string;
  onComplete: (mistakes: number) => void;
  onCancel: () => void;
}

export const Workplace2DStationTaskModal: React.FC<Workplace2DStationTaskModalProps> = ({
  station,
  accentColor,
  onComplete,
  onCancel,
}) => {
  const { task } = station;
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [done, setDone] = useState(false);

  // ---- SEQUENCE state ----
  const shuffledSteps = useMemo(() => {
    if (task.kind !== 'sequence') return [];
    const arr = [...task.steps];
    // Deterministic-feeling shuffle that guarantees order differs from exact 0..n-1
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    if (arr.every((s, idx) => s.id === task.steps[idx].id) && arr.length > 1) {
      [arr[0], arr[1]] = [arr[1], arr[0]];
    }
    return arr;
  }, [task]);
  const [seqIndex, setSeqIndex] = useState(0);

  // ---- CHOICE state ----
  const shuffledOptions = useMemo(() => {
    if (task.kind !== 'choice') return [];
    const arr = [...task.options];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [task]);

  // ---- SORT ITEMS state ----
  const [sortIdx, setSortIdx] = useState(0);

  // ---- CLEAN SPOTS state ----
  const [spots, setSpots] = useState<{ id: number; x: number; y: number; size: number; cleaned: boolean }[]>(() => {
    if (task.kind !== 'clean_spots') return [];
    return Array.from({ length: task.spotCount }).map((_, idx) => ({
      id: idx,
      x: 14 + ((idx * 29 + 11) % 72),
      y: 18 + ((idx * 37 + 13) % 64),
      size: 40 + (idx % 3) * 8,
      cleaned: false,
    }));
  });

  // ---- TIMING BAR state ----
  const [barPos, setBarPos] = useState(10);
  const barDirRef = useRef(1);
  const barPosRef = useRef(10);
  const [hits, setHits] = useState(0);
  const [zoneStart, setZoneStart] = useState(38);

  // ---- HOLD ACTION state ----
  const [holdPct, setHoldPct] = useState(0);
  const holdingRef = useRef(false);

  const finishWithDelay = (finalMistakes: number, msg: string) => {
    if (done) return;
    setDone(true);
    setFeedback({ tone: 'ok', text: msg });
    gameAudio.playTaskComplete();
    window.setTimeout(() => {
      onComplete(finalMistakes);
    }, 520);
  };

  // Timing bar RAF loop
  useEffect(() => {
    if (task.kind !== 'timing_bar' || done) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const step = dt * 88 * task.speed;
      let next = barPosRef.current + barDirRef.current * step;
      if (next >= 96) {
        next = 96;
        barDirRef.current = -1;
      } else if (next <= 4) {
        next = 4;
        barDirRef.current = 1;
      }
      barPosRef.current = next;
      setBarPos(next);
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [task, done]);

  // Hold action RAF loop
  useEffect(() => {
    if (task.kind !== 'hold_action' || done) return;
    let raf = 0;
    let last = performance.now();
    let pct = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (holdingRef.current) {
        pct = Math.min(100, pct + (dt * 1000 / task.durationMs) * 100);
        setHoldPct(pct);
        if (pct >= 100) {
          holdingRef.current = false;
          finishWithDelay(mistakes, 'Zadanie wykonane precyzyjnie!');
          return;
        }
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [task, done, mistakes]);

  // Keyboard shortcut (Space / Enter) for timing_bar
  useEffect(() => {
    if (task.kind !== 'timing_bar' || done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleTimingTrigger();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleSequenceClick = (stepId: string) => {
    if (task.kind !== 'sequence' || done) return;
    const expected = task.steps[seqIndex];
    if (expected && expected.id === stepId) {
      gameAudio.playScanBeep();
      const nextIdx = seqIndex + 1;
      setSeqIndex(nextIdx);
      setFeedback({ tone: 'ok', text: `Krok ${nextIdx}/${task.steps.length}: ${expected.label}` });
      if (nextIdx >= task.steps.length) {
        finishWithDelay(mistakes, 'Wszystkie etapy wykonane w idealnej kolejności!');
      }
    } else {
      gameAudio.playError();
      setMistakes((m) => m + 1);
      setFeedback({ tone: 'err', text: `Zła kolejność! Najpierw: ${expected?.label ?? 'poprzedni krok'}` });
    }
  };

  const handleChoiceClick = (option: { id: string; label: string; correct: boolean; feedback: string }) => {
    if (done) return;
    if (option.correct) {
      finishWithDelay(mistakes, option.feedback);
    } else {
      gameAudio.playError();
      setMistakes((m) => m + 1);
      setFeedback({ tone: 'err', text: `${option.feedback} Spróbuj ponownie.` });
    }
  };

  const handleSortPick = (binId: string) => {
    if (task.kind !== 'sort_items' || done) return;
    const current = task.items[sortIdx];
    if (!current) return;
    if (current.targetBinId === binId) {
      gameAudio.playScanBeep();
      const next = sortIdx + 1;
      if (next >= task.items.length) {
        setSortIdx(next);
        finishWithDelay(mistakes, 'Wszystkie elementy poprawnie przypisane!');
      } else {
        setSortIdx(next);
        setFeedback({ tone: 'ok', text: `Dobrze! Pozostało: ${task.items.length - next}` });
      }
    } else {
      gameAudio.playError();
      setMistakes((m) => m + 1);
      setFeedback({ tone: 'err', text: `Zła kategoria dla: ${current.label}. Wybierz inną strefę.` });
    }
  };

  const handleSpotClick = (spotId: number) => {
    if (task.kind !== 'clean_spots' || done) return;
    gameAudio.playScanBeep();
    setSpots((prev) => {
      const next = prev.map((s) => (s.id === spotId ? { ...s, cleaned: true } : s));
      const remaining = next.filter((s) => !s.cleaned).length;
      if (remaining === 0) {
        finishWithDelay(mistakes, 'Stanowisko idealnie wyczyszczone i gotowe!');
      } else {
        setFeedback({ tone: 'ok', text: `Pozostało punktów: ${remaining}` });
      }
      return next;
    });
  };

  const handleTimingTrigger = () => {
    if (task.kind !== 'timing_bar' || done) return;
    const pos = barPosRef.current;
    const inZone = pos >= zoneStart && pos <= zoneStart + task.zoneWidthPct;
    if (inZone) {
      gameAudio.playScanBeep();
      const nextHits = hits + 1;
      setHits(nextHits);
      setZoneStart(18 + Math.floor(Math.random() * (68 - task.zoneWidthPct)));
      if (nextHits >= task.hitsRequired) {
        finishWithDelay(mistakes, 'Perfekcyjne wyczucie czasu!');
      } else {
        setFeedback({ tone: 'ok', text: `Trafienie ${nextHits}/${task.hitsRequired}!` });
      }
    } else {
      gameAudio.playError();
      setMistakes((m) => m + 1);
      setFeedback({ tone: 'err', text: 'Poza zieloną strefą — spróbuj trafić w środek paska!' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-[160] flex items-start sm:items-center justify-center bg-slate-950/75 p-3 sm:p-4 overflow-y-auto backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={station.label}
    >
      <div className="my-auto w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-3.5 bg-slate-950/70">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl border border-slate-700 bg-slate-900"
              style={{ boxShadow: `0 0 0 1px ${accentColor}44` }}
            >
              {station.emoji}
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-white truncate">
                {station.shortLabel}
              </h3>
              <p className="text-xs text-slate-400 truncate">{task.prompt}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Zamknij stanowisko"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Body */}
        <div className="p-5 space-y-4">
          {/* SEQUENCE */}
          {task.kind === 'sequence' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{task.hint}</span>
                <span className="font-mono tabular-nums text-emerald-400 font-semibold">
                  {seqIndex}/{task.steps.length}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {shuffledSteps.map((step) => {
                  const completedIdx = task.steps.findIndex((s) => s.id === step.id);
                  const isDoneStep = completedIdx < seqIndex;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      disabled={isDoneStep || done}
                      onClick={() => handleSequenceClick(step.id)}
                      className={`min-h-[48px] flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                        isDoneStep
                          ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-300'
                          : 'border-slate-700 bg-slate-800/80 text-slate-100 hover:border-slate-500 hover:bg-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span className="text-lg">{step.emoji}</span>
                        <span>{step.label}</span>
                      </span>
                      {isDoneStep && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* CHOICE */}
          {task.kind === 'choice' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-700 bg-slate-950/75 p-4 text-sm leading-relaxed text-slate-200">
                {task.scenario}
              </div>
              <div className="grid grid-cols-1 gap-2">
                {shuffledOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={done}
                    onClick={() => handleChoiceClick(opt)}
                    className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 hover:border-slate-500 px-4 py-3 text-left text-sm font-medium text-slate-100 transition-colors cursor-pointer"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* SORT ITEMS */}
          {task.kind === 'sort_items' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Wybierz właściwą kategorię dla elementu</span>
                <span className="font-mono tabular-nums text-emerald-400 font-semibold">
                  {Math.min(sortIdx, task.items.length)}/{task.items.length}
                </span>
              </div>
              {task.items[sortIdx] ? (
                <div className="rounded-xl border border-slate-700 bg-slate-950/80 p-5 text-center space-y-2">
                  <div className="text-3xl">{task.items[sortIdx].emoji}</div>
                  <div className="font-display text-base font-bold text-white">
                    {task.items[sortIdx].label}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-5 text-center text-sm font-semibold text-emerald-300">
                  Wszystko posortowane!
                </div>
              )}
              <div
                className={`grid gap-2.5 ${
                  task.bins.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'
                }`}
              >
                {task.bins.map((bin) => (
                  <button
                    key={bin.id}
                    type="button"
                    disabled={done || !task.items[sortIdx]}
                    onClick={() => handleSortPick(bin.id)}
                    className="min-h-[52px] rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-3 text-xs sm:text-sm font-bold text-white transition-colors cursor-pointer"
                    style={{ borderColor: `${bin.color}88` }}
                  >
                    {bin.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* CLEAN SPOTS */}
          {task.kind === 'clean_spots' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{task.surfaceLabel}</span>
                <span className="font-mono tabular-nums text-emerald-400 font-semibold">
                  {spots.filter((s) => s.cleaned).length}/{spots.length}
                </span>
              </div>
              <div
                className="relative h-52 w-full rounded-xl border border-slate-700 overflow-hidden select-none"
                style={{ backgroundColor: task.surfaceColor }}
              >
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.12),transparent_60%)] pointer-events-none" />
                {spots.map((spot) =>
                  spot.cleaned ? null : (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => handleSpotClick(spot.id)}
                      aria-label={task.actionVerb}
                      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/60 shadow-lg flex items-center justify-center text-xs font-bold text-slate-950 transition-transform hover:scale-110 active:scale-90 cursor-pointer"
                      style={{
                        left: `${spot.x}%`,
                        top: `${spot.y}%`,
                        width: `${Math.max(44, spot.size)}px`,
                        height: `${Math.max(44, spot.size)}px`,
                        backgroundColor: task.spotColor,
                      }}
                    >
                      ✦
                    </button>
                  )
                )}
              </div>
              <p className="text-xs text-center text-slate-400">
                Kliknij lub dotknij wszystkie punkty, aby wykonać: {task.actionVerb.toLowerCase()}.
              </p>
            </div>
          )}

          {/* TIMING BAR */}
          {task.kind === 'timing_bar' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{task.targetLabel}</span>
                <span className="font-mono tabular-nums text-emerald-400 font-semibold">
                  {hits}/{task.hitsRequired}
                </span>
              </div>
              <div className="relative h-12 w-full rounded-xl border border-slate-700 bg-slate-950 overflow-hidden">
                {/* Green target zone */}
                <div
                  className="absolute top-0 bottom-0 bg-emerald-500/35 border-x-2 border-emerald-400"
                  style={{
                    left: `${zoneStart}%`,
                    width: `${task.zoneWidthPct}%`,
                  }}
                />
                {/* Moving indicator */}
                <div
                  className="absolute top-1 bottom-1 w-2.5 -ml-1.25 rounded-full bg-white shadow-md"
                  style={{ left: `${barPos}%` }}
                />
              </div>
              <button
                type="button"
                disabled={done}
                onClick={handleTimingTrigger}
                className="w-full min-h-[52px] rounded-xl bg-emerald-500 hover:bg-emerald-400 px-5 py-3 text-sm font-black text-slate-950 transition-colors cursor-pointer"
              >
                ZATWIERDŹ TERAZ [SPACJA]
              </button>
            </div>
          )}

          {/* HOLD ACTION */}
          {task.kind === 'hold_action' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-400">
                  <span>Postęp pracy na stanowisku</span>
                  <span className="text-emerald-400 font-bold">{Math.round(holdPct)}%</span>
                </div>
                <div className="h-3.5 w-full rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-[width] duration-75"
                    style={{ width: `${Math.round(holdPct)}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={done}
                onPointerDown={() => {
                  holdingRef.current = true;
                }}
                onPointerUp={() => {
                  holdingRef.current = false;
                }}
                onPointerLeave={() => {
                  holdingRef.current = false;
                }}
                onPointerCancel={() => {
                  holdingRef.current = false;
                }}
                className="w-full min-h-[56px] inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 active:bg-emerald-500 px-5 py-3.5 text-sm font-black text-slate-950 select-none touch-none cursor-pointer transition-colors"
              >
                <Hand className="w-4 h-4" />
                {task.actionLabel}
              </button>
              <p className="text-center text-xs text-slate-400">
                Przytrzymaj przycisk myszą lub palcem do 100%.
              </p>
            </div>
          )}

          {/* Feedback banner */}
          {feedback && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                feedback.tone === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-950/40 text-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
