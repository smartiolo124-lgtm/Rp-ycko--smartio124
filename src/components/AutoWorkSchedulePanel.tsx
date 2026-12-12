import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Play, RotateCcw, Square, X } from 'lucide-react';
import {
  addDaysISO,
  clampTimeSpeed,
  diffDaysISO,
  formatGameTime,
  formatShortDatePL,
  formatTimeSpeedLabel,
  JOBS_CATALOG,
} from '../game/catalog';
import { advanceGameMinutes } from '../game/engine';
import { getInteractiveJobsState } from '../game/interactiveJobs';
import { SaveGame } from '../game/types';

export type AutoWorkStepType = 'HOME_SLEEP' | 'WORK' | 'GAS_STATION' | 'CASINO';

interface AutoJobSpec {
  id: string;
  label: string;
  title: string;
  pay: number;
  hours: number;
  energyDelta: number;
  hungerDelta: number;
  fuelDelta: number;
}

interface LogEntry {
  id: string;
  text: string;
  tone: 'info' | 'ok' | 'warn';
}

export interface AutoWorkSchedulePanelProps {
  save: SaveGame;
  saveRef: React.MutableRefObject<SaveGame>;
  isOpen: boolean;
  onClose: () => void;
  onUpdateSave: (nextSave: SaveGame) => void;
  onSetTimeSpeed?: (speed: number) => void;
  autoWorkRunning: boolean;
  onAutoWorkRunningChange: (running: boolean) => void;
  onLiveProgressChange?: (info: { actionLabel: string; pct: number } | null) => void;
}

const SPEED_OPTIONS = [1, 2, 5, 10, 25] as const;

const DEFAULT_STEPS: AutoWorkStepType[] = [
  'HOME_SLEEP',
  'WORK',
  'GAS_STATION',
  'HOME_SLEEP',
];

const BUILTIN_JOBS: Record<string, AutoJobSpec> = {
  ZABKA: {
    id: 'ZABKA',
    label: 'Żabka (+210 PLN / 8h)',
    title: 'Praca: Żabka',
    pay: 210,
    hours: 8,
    energyDelta: -40,
    hungerDelta: 30,
    fuelDelta: -8,
  },
  STACJA: {
    id: 'STACJA',
    label: 'Stacja paliw (+220 PLN / 8h)',
    title: 'Praca: Stacja paliw',
    pay: 220,
    hours: 8,
    energyDelta: -38,
    hungerDelta: 25,
    fuelDelta: -6,
  },
  INPOST: {
    id: 'INPOST',
    label: 'Kurier InPost (+280 PLN / 8h)',
    title: 'Praca: Kurier InPost',
    pay: 280,
    hours: 8,
    energyDelta: -48,
    hungerDelta: 35,
    fuelDelta: -20,
  },
  MAGAZYN: {
    id: 'MAGAZYN',
    label: 'Magazyn (+240 PLN / 8h)',
    title: 'Praca: Magazyn',
    pay: 240,
    hours: 8,
    energyDelta: -45,
    hungerDelta: 32,
    fuelDelta: -10,
  },
};

function clampVal(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function fmtPLNAmount(v: number): string {
  const fixed = v.toFixed(2);
  const [intPart, decPart] = fixed.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formattedInt},${decPart} PLN`;
}

export const AutoWorkSchedulePanel: React.FC<AutoWorkSchedulePanelProps> = ({
  save,
  saveRef,
  isOpen,
  onClose,
  onUpdateSave,
  onSetTimeSpeed,
  autoWorkRunning,
  onAutoWorkRunningChange,
  onLiveProgressChange,
}) => {
  const [speed, setSpeed] = useState<number>(() => clampTimeSpeed(save.timeSpeed));
  const speedRef = useRef<number>(clampTimeSpeed(save.timeSpeed));
  speedRef.current = speed;

  useEffect(() => {
    const synced = clampTimeSpeed(save.timeSpeed);
    setSpeed(synced);
    speedRef.current = synced;
  }, [save.timeSpeed]);

  const [dateFrom, setDateFrom] = useState<string>(save.currentDate);
  const [dateTo, setDateTo] = useState<string>(() => addDaysISO(save.currentDate, 4));
  const [steps, setSteps] = useState<AutoWorkStepType[]>(DEFAULT_STEPS);
  const [addStepType, setAddStepType] = useState<AutoWorkStepType>('HOME_SLEEP');

  const interactiveJobs = useMemo(() => getInteractiveJobsState(save), [save]);
  const activeCatalogJob = useMemo(
    () => (save.currentJobId ? JOBS_CATALOG.find((j) => j.id === save.currentJobId) ?? null : null),
    [save.currentJobId]
  );

  const jobOptions = useMemo<AutoJobSpec[]>(() => {
    const list: AutoJobSpec[] = [];
    if (activeCatalogJob) {
      const workdays =
        activeCatalogJob.workDays.length >= 6 ? 26 : activeCatalogJob.workDays.length <= 2 ? 8 : 22;
      const netEst = Math.max(80, Math.round((activeCatalogJob.grossMonthly * 0.74) / workdays));
      list.push({
        id: `CATALOG:${activeCatalogJob.id}`,
        label: `${activeCatalogJob.title} (+${netEst} PLN / ${activeCatalogJob.shiftHours}h)`,
        title: `Praca: ${activeCatalogJob.title}`,
        pay: netEst,
        hours: activeCatalogJob.shiftHours,
        energyDelta: -Math.max(18, Math.round(activeCatalogJob.energyCost * 0.9)),
        hungerDelta: 28,
        fuelDelta: -8,
      });
    }
    list.push(
      BUILTIN_JOBS.ZABKA,
      BUILTIN_JOBS.STACJA,
      BUILTIN_JOBS.INPOST,
      BUILTIN_JOBS.MAGAZYN
    );
    return list;
  }, [activeCatalogJob]);

  const defaultJobId = useMemo(() => {
    if (activeCatalogJob) return `CATALOG:${activeCatalogJob.id}`;
    if (interactiveJobs.inpost.employed) return 'INPOST';
    return 'ZABKA';
  }, [activeCatalogJob, interactiveJobs.inpost.employed]);

  const [selectedJobId, setSelectedJobId] = useState<string>(defaultJobId);

  useEffect(() => {
    if (!jobOptions.some((j) => j.id === selectedJobId)) {
      setSelectedJobId(defaultJobId);
    }
  }, [defaultJobId, jobOptions, selectedJobId]);

  // Keep date range aligned with current game date when idle and user hasn't started a custom future run
  useEffect(() => {
    if (!autoWorkRunning && save.currentDate > dateFrom) {
      const spanDays = Math.max(0, diffDaysISO(dateFrom, dateTo));
      setDateFrom(save.currentDate);
      setDateTo(addDaysISO(save.currentDate, spanDays));
    }
  }, [autoWorkRunning, save.currentDate, dateFrom, dateTo]);

  const currentJob = useMemo(
    () => jobOptions.find((j) => j.id === selectedJobId) ?? BUILTIN_JOBS.ZABKA,
    [jobOptions, selectedJobId]
  );

  const [hunger, setHunger] = useState<number>(30);
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [stepPct, setStepPct] = useState<number>(0);
  const [liveActionText, setLiveActionText] = useState<string>('Oczekiwanie na start...');
  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: 'init',
      text: 'Wybierz zakres dat, ustaw kroki i użyj przyspieszacza czasu (1x–25x), aby zobaczyć pracę na żywo.',
      tone: 'info',
    },
  ]);

  const loopStateRef = useRef({
    running: false,
    stepIdx: 0,
    stepElapsedHours: 0,
    hunger: 30,
    startCash: 0,
    endDate: dateTo,
    steps: steps,
    job: currentJob,
  });

  loopStateRef.current.steps = steps;
  loopStateRef.current.job = currentJob;
  loopStateRef.current.endDate = dateTo;

  const onUpdateSaveRef = useRef(onUpdateSave);
  onUpdateSaveRef.current = onUpdateSave;
  const onRunningChangeRef = useRef(onAutoWorkRunningChange);
  onRunningChangeRef.current = onAutoWorkRunningChange;
  const onLiveProgressRef = useRef(onLiveProgressChange);
  onLiveProgressRef.current = onLiveProgressChange;

  const pushLog = (text: string, tone: LogEntry['tone'] = 'info') => {
    setLogs((prev) => [
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, text, tone },
      ...prev.slice(0, 39),
    ]);
  };

  const getStepMeta = (type: AutoWorkStepType, job: AutoJobSpec) => {
    if (type === 'HOME_SLEEP') {
      return {
        icon: '🏠',
        durationHours: 7,
        title: 'Dom → Sen',
        desc: '7h snu • Energia 100%',
      };
    }
    if (type === 'WORK') {
      return {
        icon: '💼',
        durationHours: job.hours,
        title: job.title,
        desc: `${job.hours}h zmiany • +${job.pay} PLN`,
      };
    }
    if (type === 'GAS_STATION') {
      return {
        icon: '⛽',
        durationHours: 1,
        title: 'Stacja paliw',
        desc: 'Tankowanie + hot-dog (~85 PLN)',
      };
    }
    return {
      icon: '🎰',
      durationHours: 1,
      title: 'Kasyno',
      desc: '1h gry • stawka 100 PLN',
    };
  };

  const rangeDays = useMemo(() => {
    if (!dateFrom || !dateTo) return 1;
    return Math.max(1, diffDaysISO(dateFrom, dateTo) + 1);
  }, [dateFrom, dateTo]);

  const activeCar = useMemo(() => {
    const usable = (save.ownedCars || []).filter((c) => !c.confiscatedByPolice);
    if (usable.length === 0) return null;
    return usable.find((c) => c.id === save.selectedCarId) ?? usable[0];
  }, [save.ownedCars, save.selectedCarId]);

  const currentFuelPct = activeCar
    ? Math.round(typeof activeCar.fuelPct === 'number' ? activeCar.fuelPct : 100)
    : 75;

  const stopAutoWork = (reasonMsg: string) => {
    loopStateRef.current.running = false;
    onRunningChangeRef.current(false);
    onLiveProgressRef.current?.(null);
    setStepPct(0);
    setLiveActionText('Zatrzymano harmonogram');
    const latestCash = saveRef.current.cashBalance ?? 0;
    const diff = round2(latestCash - loopStateRef.current.startCash);
    const diffText = `${diff >= 0 ? '+' : ''}${fmtPLNAmount(diff)}`;
    pushLog(`${reasonMsg} • Bilans: ${diffText}`, 'ok');
    if (onSetTimeSpeed) {
      onSetTimeSpeed(1);
    }
  };

  useEffect(() => {
    if (!autoWorkRunning) return;
    let lastTick = performance.now();

    const timer = window.setInterval(() => {
      if (!loopStateRef.current.running) return;
      const now = performance.now();
      const dtSec = Math.min(0.25, Math.max(0.02, (now - lastTick) / 1000));
      lastTick = now;

      const latestSave = saveRef.current;
      const activeSteps = loopStateRef.current.steps;
      if (!activeSteps.length) {
        stopAutoWork('⏹ Brak kroków w pętli');
        return;
      }

      const simHoursDelta = dtSec * 0.85 * speedRef.current;
      const deltaMinutes = Math.max(1, Math.round(simHoursDelta * 60));
      const idx = loopStateRef.current.stepIdx % activeSteps.length;
      const currentType = activeSteps[idx];
      const job = loopStateRef.current.job;
      const meta = getStepMeta(currentType, job);

      // Advance real game clock smoothly
      let nextSave = advanceGameMinutes(latestSave, deltaMinutes, {
        skipRestDecay: currentType === 'HOME_SLEEP',
      });

      // Check end date cutoff
      if (nextSave.currentDate > loopStateRef.current.endDate) {
        nextSave = {
          ...nextSave,
          currentDate: loopStateRef.current.endDate,
          currentTimeMinutes: 23 * 60 + 59,
        };
        onUpdateSaveRef.current(nextSave);
        stopAutoWork('✅ Koniec harmonogramu');
        return;
      }

      loopStateRef.current.stepElapsedHours += deltaMinutes / 60;
      const pct = Math.min(100, (loopStateRef.current.stepElapsedHours / meta.durationHours) * 100);

      if (loopStateRef.current.stepElapsedHours >= meta.durationHours) {
        const stamp = `${formatShortDatePL(nextSave.currentDate)} ${formatGameTime(nextSave.currentTimeMinutes)}`;
        const curCash = round2(nextSave.cashBalance ?? 0);
        const curRest = typeof nextSave.restLevel === 'number' ? nextSave.restLevel : 92;
        const usableCars = (nextSave.ownedCars || []).filter((c) => !c.confiscatedByPolice);
        const targetCar =
          usableCars.find((c) => c.id === nextSave.selectedCarId) ?? usableCars[0] ?? null;
        const curCarFuel = targetCar
          ? typeof targetCar.fuelPct === 'number'
            ? targetCar.fuelPct
            : 100
          : 75;

        if (currentType === 'HOME_SLEEP') {
          loopStateRef.current.hunger = clampVal(loopStateRef.current.hunger + 10, 0, 100);
          nextSave = {
            ...nextSave,
            energy: 100,
            restLevel: 100,
            stress: clampVal(Math.round(nextSave.stress - 12), 0, 100),
          };
          pushLog(`[${stamp}] 🏠 Dom → Sen: energia i wypoczęcie 100%.`, 'info');
        } else if (currentType === 'WORK') {
          const nextCash = round2(curCash + job.pay);
          const nextCarFuel = clampVal(round2(curCarFuel + job.fuelDelta), 0, 100);
          loopStateRef.current.hunger = clampVal(
            loopStateRef.current.hunger + job.hungerDelta,
            0,
            100
          );
          nextSave = {
            ...nextSave,
            cashBalance: nextCash,
            energy: clampVal(Math.round(nextSave.energy + job.energyDelta), 5, 100),
            restLevel: clampVal(round2(curRest + job.energyDelta * 0.6), 5, 100),
            lastWorkedShiftDate: nextSave.currentDate,
            lastMeaningfulActivityDate: nextSave.currentDate,
            ownedCars: targetCar
              ? (nextSave.ownedCars || []).map((c) =>
                  c.id === targetCar.id ? { ...c, fuelPct: nextCarFuel } : c
                )
              : nextSave.ownedCars,
          };
          pushLog(`[${stamp}] 💼 ${job.title}: +${job.pay} PLN`, 'ok');
        } else if (currentType === 'GAS_STATION') {
          const rawCost = targetCar
            ? Math.round((100 - curCarFuel) * 0.85) + 18
            : 18;
          const cost = Math.min(curCash, rawCost);
          loopStateRef.current.hunger = clampVal(loopStateRef.current.hunger - 30, 0, 100);
          nextSave = {
            ...nextSave,
            cashBalance: round2(curCash - cost),
            energy: clampVal(Math.round(nextSave.energy + 18), 0, 100),
            restLevel: clampVal(round2(curRest + 8), 0, 100),
            ownedCars: targetCar
              ? (nextSave.ownedCars || []).map((c) =>
                  c.id === targetCar.id ? { ...c, fuelPct: 100 } : c
                )
              : nextSave.ownedCars,
          };
          pushLog(
            `[${stamp}] ⛽ Stacja paliw: ${targetCar ? 'bak 100% + ' : ''}hot-dog (-${cost} PLN)`,
            'warn'
          );
        } else if (currentType === 'CASINO') {
          if (curCash >= 100) {
            const win = Math.random() > 0.5;
            const delta = win ? 120 : -100;
            nextSave = {
              ...nextSave,
              cashBalance: round2(curCash + delta),
              casinoWagered: round2((nextSave.casinoWagered || 0) + 100),
              casinoWon: round2((nextSave.casinoWon || 0) + (win ? 220 : 0)),
              casinoRounds: (nextSave.casinoRounds || 0) + 1,
            };
            pushLog(
              win
                ? `[${stamp}] 🎰 Kasyno: wygrana +120 PLN`
                : `[${stamp}] 🎰 Kasyno: przegrana -100 PLN`,
              win ? 'ok' : 'warn'
            );
          } else {
            pushLog(`[${stamp}] 🎰 Kasyno: brak 100 PLN w portfelu — pominięto.`, 'warn');
          }
        }

        loopStateRef.current.stepIdx += 1;
        loopStateRef.current.stepElapsedHours = 0;
        setStepIdx(loopStateRef.current.stepIdx);
        setHunger(Math.round(loopStateRef.current.hunger));
      }

      onUpdateSaveRef.current(nextSave);

      const actionStr = `${meta.icon} ${meta.title} (${Math.round(pct)}%)`;
      setStepPct(pct);
      setLiveActionText(actionStr);
      onLiveProgressRef.current?.({ actionLabel: actionStr, pct });
    }, 100);

    return () => window.clearInterval(timer);
  }, [autoWorkRunning, saveRef, onSetTimeSpeed]);

  const handleToggleStart = () => {
    if (autoWorkRunning) {
      stopAutoWork('⏹ Zatrzymano');
      return;
    }
    if (!dateFrom || !dateTo) return;
    if (dateTo < dateFrom) {
      pushLog('⚠️ Data końcowa jest wcześniejsza niż początkowa.', 'warn');
      return;
    }

    const curSave = saveRef.current;
    let initialSave = curSave;
    if (dateFrom > curSave.currentDate) {
      initialSave = {
        ...curSave,
        currentDate: dateFrom,
        currentTimeMinutes: 7 * 60,
      };
      onUpdateSave(initialSave);
    }

    loopStateRef.current = {
      running: true,
      stepIdx: 0,
      stepElapsedHours: 0,
      hunger: 30,
      startCash: initialSave.cashBalance ?? 0,
      endDate: dateTo,
      steps,
      job: currentJob,
    };
    setStepIdx(0);
    setStepPct(0);
    setHunger(30);
    setLogs([
      {
        id: `start-${Date.now()}`,
        text: `🚀 Start: ${formatShortDatePL(dateFrom)} → ${formatShortDatePL(dateTo)} (${speed}x)`,
        tone: 'info',
      },
    ]);
    onSetTimeSpeed?.(speed);
    onAutoWorkRunningChange(true);
  };

  const handleSelectSpeed = (mult: number) => {
    setSpeed(mult);
    speedRef.current = mult;
    onSetTimeSpeed?.(mult);
  };

  const moveStep = (idx: number, dir: -1 | 1) => {
    if (autoWorkRunning) return;
    const target = idx + dir;
    if (target < 0 || target >= steps.length) return;
    setSteps((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const removeStep = (idx: number) => {
    if (autoWorkRunning || steps.length <= 1) return;
    setSteps((prev) => prev.filter((_, i) => i !== idx));
  };

  const addStep = () => {
    if (autoWorkRunning) return;
    setSteps((prev) => [...prev, addStepType]);
  };

  const resetSteps = () => {
    if (autoWorkRunning) return;
    setSteps(DEFAULT_STEPS);
  };

  if (!isOpen) return null;

  return (
    <section
      aria-label="Panel Auto-Praca / Harmonogram dnia"
      className="pointer-events-auto mt-1.5 w-[min(88vw,215px)] max-h-[72vh] overflow-y-auto rounded-xl border border-sky-500/40 bg-[#111824]/98 p-2 text-slate-100 shadow-[0_12px_30px_rgba(0,0,0,0.7)] backdrop-blur-md space-y-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden text-[10px]"
    >
      {/* Top Header */}
      <div className="flex items-center justify-between gap-1">
        <div className="text-[11px] font-extrabold text-sky-100 flex items-center gap-1 min-w-0">
          <Calendar className="w-3 h-3 text-sky-400 shrink-0" />
          <span className="truncate">Auto-Praca</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-300 font-mono tabular-nums whitespace-nowrap">
            {formatShortDatePL(save.currentDate).slice(0, 5)} • {formatGameTime(save.currentTimeMinutes)}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij harmonogram"
            className="inline-flex items-center justify-center w-5 h-5 rounded border border-[#253449] bg-[#172131] text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Live Time Accelerator */}
      <div className="rounded-lg border border-[#253449] bg-[#172131] px-2 py-1.5 space-y-1">
        <div className="flex items-center justify-between gap-1 text-[9px] font-bold text-slate-400">
          <span>⏩ Czas:</span>
          <strong className="text-sky-400 font-mono tabular-nums">
            {formatTimeSpeedLabel(speed)}
          </strong>
        </div>
        <div className="grid grid-cols-5 gap-1">
          {SPEED_OPTIONS.map((mult) => {
            const active = speed === mult;
            return (
              <button
                key={mult}
                type="button"
                onClick={() => handleSelectSpeed(mult)}
                className={`rounded border py-0.5 px-0.5 text-[9.5px] font-extrabold font-mono tabular-nums transition-all cursor-pointer text-center ${
                  active
                    ? 'border-sky-500 bg-sky-500/25 text-sky-100'
                    : 'border-[#2a3b54] bg-[#0b111b] text-slate-400 hover:text-slate-200'
                }`}
              >
                {mult}x
              </button>
            );
          })}
        </div>
      </div>

      {/* Date Range OD - DO */}
      <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-[#253449] bg-[#172131] px-2 py-1.5">
        <div>
          <label
            htmlFor="autoWorkDateFrom"
            className="block text-[8.5px] font-bold text-slate-400 uppercase tracking-wide mb-0.5"
          >
            Od
          </label>
          <input
            id="autoWorkDateFrom"
            type="date"
            value={dateFrom}
            disabled={autoWorkRunning}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full rounded border border-[#2e405b] bg-[#0b111b] px-1.5 py-1 text-[9.5px] font-bold text-slate-100 focus:outline-none focus:border-sky-500 disabled:opacity-60"
          />
        </div>
        <div>
          <label
            htmlFor="autoWorkDateTo"
            className="block text-[8.5px] font-bold text-slate-400 uppercase tracking-wide mb-0.5"
          >
            Do
          </label>
          <input
            id="autoWorkDateTo"
            type="date"
            value={dateTo}
            disabled={autoWorkRunning}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full rounded border border-[#2e405b] bg-[#0b111b] px-1.5 py-1 text-[9.5px] font-bold text-slate-100 focus:outline-none focus:border-sky-500 disabled:opacity-60"
          />
        </div>
        <div className="col-span-2 flex items-center justify-between text-[9.5px] text-sky-200 pt-0.5 border-t border-[#253449]/65">
          <span className="text-slate-400">Trwanie:</span>
          <strong className="font-mono tabular-nums">{rangeDays}d</strong>
        </div>
      </div>

      {/* Job Selector */}
      <div className="flex items-center justify-between gap-1 rounded-lg border border-[#253449] bg-[#172131] px-2 py-1.5">
        <span className="text-[9.5px] font-bold text-slate-400 whitespace-nowrap">💼 Praca:</span>
        <select
          aria-label="Praca w grze"
          value={selectedJobId}
          disabled={autoWorkRunning}
          onChange={(e) => setSelectedJobId(e.target.value)}
          className="min-w-0 max-w-[125px] rounded border border-[#2e405b] bg-[#0b111b] px-1.5 py-1 text-[9.5px] font-extrabold text-emerald-400 focus:outline-none focus:border-sky-500 disabled:opacity-60 truncate"
        >
          {jobOptions.map((j) => (
            <option key={j.id} value={j.id}>
              {j.label}
            </option>
          ))}
        </select>
      </div>

      {/* Live Step Preview */}
      <div className="rounded-lg border border-emerald-500/35 bg-[#090d14]/90 px-2 py-1.5 space-y-1">
        <div className="flex items-center justify-between gap-1 text-[9.5px] font-extrabold">
          <span className="text-emerald-300 truncate">{liveActionText}</span>
          <span className="text-emerald-400 font-mono tabular-nums whitespace-nowrap">
            {fmtPLNAmount(save.cashBalance ?? 0).replace(' PLN', 'zł')}
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-[width] duration-100 linear"
            style={{ width: `${stepPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[9px] font-medium text-slate-400 font-mono tabular-nums">
          <span>⚡ {Math.round(save.energy)}%</span>
          <span>🍔 {Math.round(hunger)}%</span>
          <span>⛽ {currentFuelPct}%</span>
        </div>
      </div>

      {/* Loop Steps List */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[9.5px] font-bold text-slate-400">
          <span>KROKI:</span>
          <button
            type="button"
            disabled={autoWorkRunning}
            onClick={resetSteps}
            className="inline-flex items-center gap-0.5 rounded border border-sky-500/45 bg-sky-500/15 hover:bg-sky-500/25 px-1.5 py-0.5 text-[9px] font-extrabold text-sky-200 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-2 h-2" />
            Domyślna
          </button>
        </div>

        <div className="flex flex-col gap-1">
          {steps.map((type, idx) => {
            const meta = getStepMeta(type, currentJob);
            const isActive = autoWorkRunning && stepIdx % steps.length === idx;
            return (
              <div
                key={`${type}-${idx}`}
                className={`flex items-center justify-between gap-1 rounded-lg border px-1.5 py-1 transition-colors ${
                  isActive
                    ? 'border-emerald-500 bg-emerald-500/15'
                    : 'border-[#253449] bg-[#172131]'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="w-4 h-4 rounded bg-white/10 text-[9px] font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                    {idx + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-extrabold text-slate-100 truncate">
                      {meta.icon} {meta.title}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={autoWorkRunning || idx === 0}
                    onClick={() => moveStep(idx, -1)}
                    aria-label="Przesuń w górę"
                    className="w-5 h-5 rounded border border-white/15 bg-white/5 hover:bg-white/15 text-[9px] font-extrabold text-slate-200 cursor-pointer disabled:opacity-40"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={autoWorkRunning || idx === steps.length - 1}
                    onClick={() => moveStep(idx, 1)}
                    aria-label="Przesuń w dół"
                    className="w-5 h-5 rounded border border-white/15 bg-white/5 hover:bg-white/15 text-[9px] font-extrabold text-slate-200 cursor-pointer disabled:opacity-40"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    disabled={autoWorkRunning || steps.length <= 1}
                    onClick={() => removeStep(idx)}
                    aria-label="Usuń krok"
                    className="w-5 h-5 rounded border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/25 text-[9px] font-extrabold text-rose-300 cursor-pointer disabled:opacity-40"
                  >
                    ✕
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Step Row */}
      <div className="flex items-center gap-1">
        <select
          aria-label="Dodaj czynność do pętli"
          value={addStepType}
          disabled={autoWorkRunning}
          onChange={(e) => setAddStepType(e.target.value as AutoWorkStepType)}
          className="flex-1 min-w-0 rounded border border-[#2e405b] bg-[#0b111b] px-1.5 py-1 text-[9.5px] font-bold text-slate-100 focus:outline-none focus:border-sky-500 disabled:opacity-60 truncate"
        >
          <option value="HOME_SLEEP">🏠 Sen</option>
          <option value="WORK">💼 Praca</option>
          <option value="GAS_STATION">⛽ Stacja</option>
          <option value="CASINO">🎰 Kasyno</option>
        </select>
        <button
          type="button"
          disabled={autoWorkRunning}
          onClick={addStep}
          className="rounded border border-sky-500/50 bg-sky-500/20 hover:bg-sky-500/30 px-2 py-1 text-[9.5px] font-extrabold text-sky-200 whitespace-nowrap cursor-pointer disabled:opacity-50"
        >
          + Dodaj
        </button>
      </div>

      {/* Start / Stop Primary CTA */}
      <button
        type="button"
        onClick={handleToggleStart}
        className={`w-full rounded-lg py-2 px-2 text-[10.5px] font-black inline-flex items-center justify-center gap-1 transition-all cursor-pointer ${
          autoWorkRunning
            ? 'bg-gradient-to-br from-rose-500 to-red-700 text-white shadow'
            : 'bg-gradient-to-br from-emerald-500 to-emerald-600 text-emerald-950 shadow'
        }`}
      >
        {autoWorkRunning ? (
          <>
            <Square className="w-3 h-3 fill-current" />
            <span>ZATRZYMAJ</span>
          </>
        ) : (
          <>
            <Play className="w-3 h-3 fill-current" />
            <span>START</span>
          </>
        )}
      </button>

      {/* Mini Live Activity Log */}
      <div className="max-h-20 overflow-y-auto flex flex-col gap-1 text-[9px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {logs.map((entry) => (
          <div
            key={entry.id}
            className={`rounded border px-1.5 py-0.5 leading-snug ${
              entry.tone === 'ok'
                ? 'border-emerald-500/35 bg-emerald-950/35 text-emerald-100'
                : entry.tone === 'warn'
                  ? 'border-amber-500/35 bg-amber-950/35 text-amber-100'
                  : 'border-sky-500/30 bg-[#090d14]/75 text-sky-100'
            }`}
          >
            {entry.text}
          </div>
        ))}
      </div>
    </section>
  );
};
