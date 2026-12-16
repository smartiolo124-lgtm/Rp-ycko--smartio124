import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  GripHorizontal,
  Play,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  X,
} from 'lucide-react';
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
import { getInteractiveJobsState, getZabkaCurrentShiftPay } from '../game/interactiveJobs';
import { awardSkillExperience, getJobSkillDomainWeights } from '../game/skillsExperience';
import { BankTransaction, SaveGame } from '../game/types';

export type AutoWorkStepType =
  | 'HOME_SLEEP'
  | 'WORK'
  | 'GAS_STATION'
  | 'SUBSTANCES'
  | 'CASINO';

interface AutoJobSpec {
  id: string;
  label: string;
  title: string;
  employer: string;
  badge?: string;
  isEmployed: boolean;
  pay: number;
  hours: number;
  energyDelta: number;
  hungerDelta: number;
  fuelDelta: number;
  sourceKind: 'catalog' | 'zabka_emp' | 'inpost_emp' | 'business' | 'freelance';
  payoutDest: 'bank' | 'cash';
}

interface CustomExpenseEntry {
  id: string;
  label: string;
  amount: number;
  enabled: boolean;
}

interface LogEntry {
  id: string;
  text: string;
  tone: 'info' | 'ok' | 'warn';
}

type PanelTab = 'plan' | 'expenses' | 'efficiency';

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
  boundsRef?: React.RefObject<HTMLDivElement | null>;
}

const SPEED_OPTIONS = [1, 5, 25, 100, 500, 1000] as const;

const DEFAULT_STEPS: AutoWorkStepType[] = [
  'HOME_SLEEP',
  'WORK',
  'GAS_STATION',
  'HOME_SLEEP',
];

const BUILTIN_JOBS: Record<string, AutoJobSpec> = {
  ZABKA: {
    id: 'ZABKA',
    label: 'Żabka dorywczo (+210 zł / 8h)',
    title: 'Żabka (dorywczo)',
    employer: 'Sklep Żabka',
    isEmployed: false,
    pay: 210,
    hours: 8,
    energyDelta: -40,
    hungerDelta: 30,
    fuelDelta: -8,
    sourceKind: 'freelance',
    payoutDest: 'cash',
  },
  STACJA: {
    id: 'STACJA',
    label: 'Stacja paliw (+220 zł / 8h)',
    title: 'Stacja paliw',
    employer: 'Orlen / Stacja',
    isEmployed: false,
    pay: 220,
    hours: 8,
    energyDelta: -38,
    hungerDelta: 25,
    fuelDelta: -6,
    sourceKind: 'freelance',
    payoutDest: 'cash',
  },
  INPOST: {
    id: 'INPOST',
    label: 'Kurier dorywczy (+280 zł / 8h)',
    title: 'Kurier InPost',
    employer: 'InPost',
    isEmployed: false,
    pay: 280,
    hours: 8,
    energyDelta: -48,
    hungerDelta: 35,
    fuelDelta: -20,
    sourceKind: 'freelance',
    payoutDest: 'cash',
  },
  MAGAZYN: {
    id: 'MAGAZYN',
    label: 'Magazyn (+240 zł / 8h)',
    title: 'Magazyn logistyczny',
    employer: 'Centrum Logistyczne',
    isEmployed: false,
    pay: 240,
    hours: 8,
    energyDelta: -45,
    hungerDelta: 32,
    fuelDelta: -10,
    sourceKind: 'freelance',
    payoutDest: 'cash',
  },
};

function clampVal(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function fmtPLNShort(v: number): string {
  return `${Math.round(v).toLocaleString('pl-PL')} zł`;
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
  boundsRef,
}) => {
  const panelRef = useRef<HTMLElement | null>(null);
  const [panelPos, setPanelPos] = useState<{ x: number; y: number }>({ x: 10, y: 38 });
  const [isDragging, setIsDragging] = useState(false);
  const dragMetaRef = useRef<{
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<PanelTab>('plan');
  const [isMinimized, setIsMinimized] = useState(false);

  const [speed, setSpeed] = useState<number>(() => clampTimeSpeed(save.timeSpeed));
  const [customSpeedDraft, setCustomSpeedDraft] = useState<string>(() =>
    String(clampTimeSpeed(save.timeSpeed))
  );
  const speedRef = useRef<number>(clampTimeSpeed(save.timeSpeed));
  speedRef.current = speed;

  useEffect(() => {
    const synced = clampTimeSpeed(save.timeSpeed);
    setSpeed(synced);
    setCustomSpeedDraft(String(synced));
    speedRef.current = synced;
  }, [save.timeSpeed]);

  const clampPositionToBounds = (rawX: number, rawY: number) => {
    const parentEl = boundsRef?.current ?? (panelRef.current?.offsetParent as HTMLElement | null);
    const panelEl = panelRef.current;
    const maxW = parentEl ? parentEl.clientWidth : window.innerWidth;
    const maxH = parentEl ? parentEl.clientHeight : window.innerHeight;
    const pW = panelEl ? panelEl.offsetWidth : 244;
    const pH = panelEl ? panelEl.offsetHeight : 280;
    return {
      x: Math.max(6, Math.min(Math.max(6, maxW - pW - 6), Math.round(rawX))),
      y: Math.max(6, Math.min(Math.max(6, maxH - pH - 6), Math.round(rawY))),
    };
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleResize = () => {
      setPanelPos((prev) => clampPositionToBounds(prev.x, prev.y));
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isOpen, isMinimized, activeTab]);

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (e: PointerEvent) => {
      const dm = dragMetaRef.current;
      if (!dm) return;
      const dx = e.clientX - dm.startClientX;
      const dy = e.clientY - dm.startClientY;
      setPanelPos(clampPositionToBounds(dm.origX + dx, dm.origY + dy));
    };
    const handleEnd = () => {
      dragMetaRef.current = null;
      setIsDragging(false);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
    };
  }, [isDragging]);

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    e.stopPropagation();
    dragMetaRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: panelPos.x,
      origY: panelPos.y,
    };
    setIsDragging(true);
  };

  const [dateFrom, setDateFrom] = useState<string>(save.currentDate);
  const [dateTo, setDateTo] = useState<string>(() => addDaysISO(save.currentDate, 4));
  const [steps, setSteps] = useState<AutoWorkStepType[]>(DEFAULT_STEPS);
  const [addStepType, setAddStepType] = useState<AutoWorkStepType>('HOME_SLEEP');

  // Expenses ("Wydatki (na co) np. Na alkohol, używki") + Custom Fields
  const [alcoholEnabled, setAlcoholEnabled] = useState<boolean>(false);
  const [alcoholCost, setAlcoholCost] = useState<number>(28);
  const [stimulantsEnabled, setStimulantsEnabled] = useState<boolean>(false);
  const [stimulantsCost, setStimulantsCost] = useState<number>(32);
  const [foodEnabled, setFoodEnabled] = useState<boolean>(true);
  const [foodCost, setFoodCost] = useState<number>(35);
  const [transportEnabled, setTransportEnabled] = useState<boolean>(false);
  const [transportCost, setTransportCost] = useState<number>(20);
  const [customExpenses, setCustomExpenses] = useState<CustomExpenseEntry[]>([]);
  const [newExpLabel, setNewExpLabel] = useState<string>('');
  const [newExpAmount, setNewExpAmount] = useState<string>('25');

  // Custom Variables & Efficiency Controls ("własne pole albo zmienne do wpisania, efektywność itp.")
  const [customEffModifierPct, setCustomEffModifierPct] = useState<number>(0);
  const [customHourlyRatePln, setCustomHourlyRatePln] = useState<number>(0);
  const [savingsGoalPln, setSavingsGoalPln] = useState<number>(5000);
  const [customVarName, setCustomVarName] = useState<string>('Premia / cel');
  const [customVarValue, setCustomVarValue] = useState<string>('0');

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
        label: `${activeCatalogJob.title} (+${netEst} zł / ${activeCatalogJob.shiftHours}h)`,
        title: activeCatalogJob.title,
        employer: activeCatalogJob.employer,
        badge: activeCatalogJob.category === 'etat' ? 'ETAT' : 'DORYWCZA',
        isEmployed: true,
        pay: netEst,
        hours: activeCatalogJob.shiftHours,
        energyDelta: -Math.max(18, Math.round(activeCatalogJob.energyCost * 0.9)),
        hungerDelta: 28,
        fuelDelta: -8,
        sourceKind: 'catalog',
        payoutDest: activeCatalogJob.category === 'etat' ? 'bank' : 'cash',
      });
    }
    if (interactiveJobs.zabka.employed) {
      const zabkaPay = getZabkaCurrentShiftPay(interactiveJobs.zabka);
      list.push({
        id: 'ZABKA_EMPLOYED',
        label: `Żabka: ${interactiveJobs.zabka.storeName || 'Kasjer'} (+${zabkaPay.shiftPayPln} zł / 8h)`,
        title: 'Kasjer Żabka',
        employer: interactiveJobs.zabka.storeName || 'Żabka',
        badge: zabkaPay.isTrial ? 'PRÓBNY' : 'ETAT ŻABKA',
        isEmployed: true,
        pay: zabkaPay.shiftPayPln,
        hours: 8,
        energyDelta: -38,
        hungerDelta: 28,
        fuelDelta: -6,
        sourceKind: 'zabka_emp',
        payoutDest: 'bank',
      });
    }
    if (interactiveJobs.inpost.employed) {
      list.push({
        id: 'INPOST_EMPLOYED',
        label: 'Kurier InPost (+280 zł / 8h)',
        title: 'Kurier InPost',
        employer: 'Oddział InPost',
        badge: 'KURIER',
        isEmployed: true,
        pay: 280,
        hours: 8,
        energyDelta: -46,
        hungerDelta: 34,
        fuelDelta: -18,
        sourceKind: 'inpost_emp',
        payoutDest: 'bank',
      });
    }
    if (save.business?.status === 'active') {
      const plotsCount = save.business.ownedPlots?.length || 0;
      const dailyBiz = Math.max(240, 260 + plotsCount * 145);
      list.push({
        id: 'BUSINESS_ACTIVE',
        label: `Firma: ${save.business.companyName} (+${dailyBiz} zł / 8h)`,
        title: save.business.companyName,
        employer: 'Własna firma (mBiznes)',
        badge: 'FIRMA',
        isEmployed: true,
        pay: dailyBiz,
        hours: 8,
        energyDelta: -36,
        hungerDelta: 24,
        fuelDelta: -8,
        sourceKind: 'business',
        payoutDest: 'bank',
      });
    }

    list.push(
      BUILTIN_JOBS.ZABKA,
      BUILTIN_JOBS.STACJA,
      BUILTIN_JOBS.INPOST,
      BUILTIN_JOBS.MAGAZYN
    );
    return list;
  }, [activeCatalogJob, interactiveJobs, save.business]);

  const employedJobs = useMemo(
    () => jobOptions.filter((j) => j.isEmployed),
    [jobOptions]
  );

  const defaultJobId = useMemo(() => {
    if (employedJobs[0]) return employedJobs[0].id;
    return 'ZABKA';
  }, [employedJobs]);

  const [selectedJobId, setSelectedJobId] = useState<string>(defaultJobId);
  const prevEmployedKeyRef = useRef<string>('');

  useEffect(() => {
    const key = employedJobs.map((j) => j.id).join('|');
    if (key && key !== prevEmployedKeyRef.current) {
      prevEmployedKeyRef.current = key;
      setSelectedJobId(employedJobs[0].id);
      return;
    }
    if (!jobOptions.some((j) => j.id === selectedJobId)) {
      setSelectedJobId(defaultJobId);
    }
  }, [defaultJobId, employedJobs, jobOptions, selectedJobId]);

  useEffect(() => {
    if (!autoWorkRunning && save.currentDate > dateFrom) {
      const spanDays = Math.max(0, diffDaysISO(dateFrom, dateTo));
      setDateFrom(save.currentDate);
      setDateTo(addDaysISO(save.currentDate, spanDays));
    }
  }, [autoWorkRunning, save.currentDate, dateFrom, dateTo]);

  const currentJob = useMemo(
    () => jobOptions.find((j) => j.id === selectedJobId) ?? employedJobs[0] ?? BUILTIN_JOBS.ZABKA,
    [jobOptions, selectedJobId, employedJobs]
  );

  const [hunger, setHunger] = useState<number>(30);
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [stepPct, setStepPct] = useState<number>(0);
  const [liveActionText, setLiveActionText] = useState<string>('Gotowy do startu');
  const [runStats, setRunStats] = useState<{
    earned: number;
    spent: number;
    alcoholSpent: number;
    stimulantsSpent: number;
    customSpent: number;
    shiftsDone: number;
  }>({
    earned: 0,
    spent: 0,
    alcoholSpent: 0,
    stimulantsSpent: 0,
    customSpent: 0,
    shiftsDone: 0,
  });
  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: 'init',
      text: 'Ustaw prędkość (1x–1000x), wydatki i kliknij START.',
      tone: 'info',
    },
  ]);

  // Live daily expenses total
  const dailyExpensesBreakdown = useMemo(() => {
    const alcohol = alcoholEnabled ? Math.max(0, Math.round(alcoholCost)) : 0;
    const stimulants = stimulantsEnabled ? Math.max(0, Math.round(stimulantsCost)) : 0;
    const food = foodEnabled ? Math.max(0, Math.round(foodCost)) : 0;
    const transport = transportEnabled ? Math.max(0, Math.round(transportCost)) : 0;
    const customTotal = customExpenses
      .filter((e) => e.enabled)
      .reduce((sum, e) => sum + Math.max(0, Math.round(e.amount)), 0);
    const total = alcohol + stimulants + food + transport + customTotal;
    return { alcohol, stimulants, food, transport, customTotal, total };
  }, [
    alcoholEnabled,
    alcoholCost,
    stimulantsEnabled,
    stimulantsCost,
    foodEnabled,
    foodCost,
    transportEnabled,
    transportCost,
    customExpenses,
  ]);

  // Live efficiency calculation (35% .. 140%)
  const efficiencyPct = useMemo(() => {
    const energyFactor = clampVal(((save.energy ?? 80) - 50) * 0.25, -18, 14);
    const restVal = typeof save.restLevel === 'number' ? save.restLevel : 85;
    const restFactor = clampVal((restVal - 55) * 0.18, -12, 10);
    const stressFactor = -clampVal(((save.stress ?? 15) - 25) * 0.28, 0, 20);
    const foodBonus = foodEnabled ? 8 : -7;
    const alcoholPenalty = alcoholEnabled ? -clampVal(Math.round(alcoholCost * 0.32), 6, 22) : 0;
    const stimEffect = stimulantsEnabled ? -4 : 0;
    const raw =
      100 +
      energyFactor +
      restFactor +
      stressFactor +
      foodBonus +
      alcoholPenalty +
      stimEffect +
      customEffModifierPct;
    return Math.round(clampVal(raw, 35, 140));
  }, [
    save.energy,
    save.restLevel,
    save.stress,
    foodEnabled,
    alcoholEnabled,
    alcoholCost,
    stimulantsEnabled,
    customEffModifierPct,
  ]);

  const effectiveJobPay = useMemo(() => {
    const basePay =
      customHourlyRatePln > 0
        ? Math.round(customHourlyRatePln * currentJob.hours)
        : currentJob.pay;
    return Math.max(20, Math.round(basePay * (efficiencyPct / 100)));
  }, [customHourlyRatePln, currentJob.hours, currentJob.pay, efficiencyPct]);

  const projectedNetPerDay = useMemo(() => {
    const workCount = Math.max(1, steps.filter((s) => s === 'WORK').length);
    const totalHours = steps.reduce((sum, s) => {
      if (s === 'HOME_SLEEP') return sum + 7;
      if (s === 'WORK') return sum + currentJob.hours;
      return sum + 1;
    }, 0);
    const cyclesPerDay = Math.max(0.5, 24 / Math.max(1, totalHours));
    const grossDay = Math.round(workCount * effectiveJobPay * cyclesPerDay);
    return {
      grossDay,
      netDay: grossDay - dailyExpensesBreakdown.total,
    };
  }, [steps, currentJob.hours, effectiveJobPay, dailyExpensesBreakdown.total]);

  const loopStateRef = useRef({
    running: false,
    stepIdx: 0,
    stepElapsedHours: 0,
    hunger: 30,
    startCash: 0,
    startBank: 0,
    endDate: dateTo,
    lastExpenseDate: '',
    steps,
    job: currentJob,
    efficiencyPct,
    effectiveJobPay,
    expenses: dailyExpensesBreakdown,
    customExpenses,
    alcoholEnabled,
    stimulantsEnabled,
    foodEnabled,
    earned: 0,
    spent: 0,
    alcoholSpent: 0,
    stimulantsSpent: 0,
    customSpent: 0,
    shiftsDone: 0,
  });

  loopStateRef.current.steps = steps;
  loopStateRef.current.job = currentJob;
  loopStateRef.current.endDate = dateTo;
  loopStateRef.current.efficiencyPct = efficiencyPct;
  loopStateRef.current.effectiveJobPay = effectiveJobPay;
  loopStateRef.current.expenses = dailyExpensesBreakdown;
  loopStateRef.current.customExpenses = customExpenses;
  loopStateRef.current.alcoholEnabled = alcoholEnabled;
  loopStateRef.current.stimulantsEnabled = stimulantsEnabled;
  loopStateRef.current.foodEnabled = foodEnabled;

  const onUpdateSaveRef = useRef(onUpdateSave);
  onUpdateSaveRef.current = onUpdateSave;
  const onRunningChangeRef = useRef(onAutoWorkRunningChange);
  onRunningChangeRef.current = onAutoWorkRunningChange;
  const onLiveProgressRef = useRef(onLiveProgressChange);
  onLiveProgressRef.current = onLiveProgressChange;

  const pushLog = (text: string, tone: LogEntry['tone'] = 'info') => {
    setLogs((prev) => [
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, text, tone },
      ...prev.slice(0, 35),
    ]);
  };

  const getStepMeta = (type: AutoWorkStepType, job: AutoJobSpec, payPreview: number) => {
    if (type === 'HOME_SLEEP') {
      return { icon: '🏠', durationHours: 7, title: 'Sen (7h)' };
    }
    if (type === 'WORK') {
      return { icon: '💼', durationHours: job.hours, title: `${job.title} (+${payPreview} zł)` };
    }
    if (type === 'GAS_STATION') {
      return { icon: '⛽', durationHours: 1, title: 'Stacja / Tankowanie' };
    }
    if (type === 'SUBSTANCES') {
      return { icon: '🍺', durationHours: 1, title: 'Alkohol / Używki' };
    }
    return { icon: '🎰', durationHours: 1, title: 'Kasyno (100 zł)' };
  };

  const rangeDays = useMemo(() => {
    if (!dateFrom || !dateTo) return 1;
    return Math.max(1, diffDaysISO(dateFrom, dateTo) + 1);
  }, [dateFrom, dateTo]);

  const stopAutoWork = (reasonMsg: string) => {
    loopStateRef.current.running = false;
    onRunningChangeRef.current(false);
    onLiveProgressRef.current?.(null);
    setStepPct(0);
    setLiveActionText('Zatrzymano');
    const latestCash = saveRef.current.cashBalance ?? 0;
    const latestBank = saveRef.current.bankBalance ?? saveRef.current.balance ?? 0;
    const diff = round2(
      latestCash + latestBank - (loopStateRef.current.startCash + loopStateRef.current.startBank)
    );
    pushLog(`${reasonMsg} • Bilans łączny: ${diff >= 0 ? '+' : ''}${fmtPLNShort(diff)}`, 'ok');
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

      const activeSteps = loopStateRef.current.steps;
      if (!activeSteps.length) {
        stopAutoWork('⏹ Brak kroków');
        return;
      }

      let nextSave = saveRef.current;
      let remainingMinutes = Math.max(1, Math.round(dtSec * 0.85 * speedRef.current * 60));
      let safetyIter = 0;
      let reachedEnd = false;

      while (remainingMinutes > 0 && safetyIter < 48) {
        safetyIter += 1;
        const idx = loopStateRef.current.stepIdx % activeSteps.length;
        const currentType = activeSteps[idx];
        const job = loopStateRef.current.job;
        const meta = getStepMeta(currentType, job, loopStateRef.current.effectiveJobPay);
        const minsLeft = Math.max(
          1,
          Math.round((meta.durationHours - loopStateRef.current.stepElapsedHours) * 60)
        );
        const sliceMinutes = Math.min(remainingMinutes, minsLeft);

        nextSave = advanceGameMinutes(nextSave, sliceMinutes, {
          skipRestDecay: currentType === 'HOME_SLEEP',
        });
        remainingMinutes -= sliceMinutes;

        // Deduct configured daily expenses once whenever day changes
        if (nextSave.currentDate !== loopStateRef.current.lastExpenseDate) {
          loopStateRef.current.lastExpenseDate = nextSave.currentDate;
          const exp = loopStateRef.current.expenses;
          if (exp.total > 0) {
            const curCash = round2(nextSave.cashBalance ?? 0);
            const curBank = round2(nextSave.bankBalance ?? nextSave.balance ?? 0);
            const paidFromCash = Math.min(curCash, exp.total);
            const remainingForCard = Math.max(0, round2(exp.total - paidFromCash));
            const paidFromBank = Math.min(curBank, remainingForCard);
            const paid = round2(paidFromCash + paidFromBank);
            const ratio = exp.total > 0 ? paid / exp.total : 0;
            const alcPaid = Math.round(exp.alcohol * ratio);
            const stimPaid = Math.round(exp.stimulants * ratio);
            const custPaid = Math.round(exp.customTotal * ratio);
            loopStateRef.current.spent = round2(loopStateRef.current.spent + paid);
            loopStateRef.current.alcoholSpent = round2(
              loopStateRef.current.alcoholSpent + alcPaid
            );
            loopStateRef.current.stimulantsSpent = round2(
              loopStateRef.current.stimulantsSpent + stimPaid
            );
            loopStateRef.current.customSpent = round2(
              loopStateRef.current.customSpent + custPaid
            );

            let nextIntox = nextSave.intoxicationLevel || 0;
            let nextStress = nextSave.stress || 0;
            if (loopStateRef.current.alcoholEnabled) {
              nextIntox = clampVal(nextIntox + 8, 0, 100);
              nextStress = clampVal(nextStress - 4, 0, 100);
            }
            if (loopStateRef.current.stimulantsEnabled) {
              nextStress = clampVal(nextStress + 2, 0, 100);
            }
            if (loopStateRef.current.foodEnabled) {
              loopStateRef.current.hunger = clampVal(loopStateRef.current.hunger - 22, 0, 100);
            }

            const nextBankAfterExp = round2(curBank - paidFromBank);
            let nextTransactionsExp = nextSave.transactions || [];
            if (paidFromBank > 0) {
              const expTx: BankTransaction = {
                id: `tx-auto-exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                date: nextSave.currentDate,
                title: 'Harmonogram dnia: płatność kartą za wydatki',
                counterparty: 'Rozliczenie dzienne',
                category: 'living',
                amount: -paidFromBank,
                balanceAfter: nextBankAfterExp,
              };
              nextTransactionsExp = [expTx, ...nextTransactionsExp].slice(0, 200);
            }

            nextSave = {
              ...nextSave,
              cashBalance: round2(curCash - paidFromCash),
              bankBalance: nextBankAfterExp,
              balance: nextBankAfterExp,
              transactions: nextTransactionsExp,
              intoxicationLevel: nextIntox,
              stress: nextStress,
            };

            const parts: string[] = [];
            if (alcPaid > 0) parts.push(`🍺 -${alcPaid}zł`);
            if (stimPaid > 0) parts.push(`🚬 -${stimPaid}zł`);
            if (exp.food > 0) parts.push(`🍔 -${Math.round(exp.food * ratio)}zł`);
            if (exp.transport > 0) parts.push(`🚌 -${Math.round(exp.transport * ratio)}zł`);
            if (custPaid > 0) parts.push(`✏️ -${custPaid}zł`);
            if (parts.length > 0 && safetyIter <= 2) {
              pushLog(
                `[${formatShortDatePL(nextSave.currentDate).slice(0, 5)}] Wydatki: ${parts.join(', ')}`,
                'warn'
              );
            }
          }
        }

        if (nextSave.currentDate > loopStateRef.current.endDate) {
          nextSave = {
            ...nextSave,
            currentDate: loopStateRef.current.endDate,
            currentTimeMinutes: 23 * 60 + 59,
          };
          reachedEnd = true;
          break;
        }

        loopStateRef.current.stepElapsedHours += sliceMinutes / 60;
        if (loopStateRef.current.stepElapsedHours >= meta.durationHours - 0.001) {
          const stamp = `${formatShortDatePL(nextSave.currentDate).slice(0, 5)} ${formatGameTime(nextSave.currentTimeMinutes)}`;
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
              stress: clampVal(Math.round((nextSave.stress || 0) - 12), 0, 100),
              intoxicationLevel: clampVal((nextSave.intoxicationLevel || 0) - 15, 0, 100),
            };
            if (safetyIter <= 2) pushLog(`[${stamp}] 🏠 Sen: 100% energii`, 'info');
          } else if (currentType === 'WORK') {
            const earnedShift = loopStateRef.current.effectiveJobPay;
            const nextCarFuel = clampVal(round2(curCarFuel + job.fuelDelta), 0, 100);
            loopStateRef.current.earned = round2(loopStateRef.current.earned + earnedShift);
            loopStateRef.current.shiftsDone += 1;
            loopStateRef.current.hunger = clampVal(
              loopStateRef.current.hunger + job.hungerDelta,
              0,
              100
            );
            const curBank = round2(nextSave.bankBalance ?? nextSave.balance ?? 0);
            const paysToBank = job.payoutDest === 'bank';
            const nextBank = paysToBank ? round2(curBank + earnedShift) : curBank;
            const nextCash = paysToBank ? curCash : round2(curCash + earnedShift);
            const salaryTx: BankTransaction | null = paysToBank
              ? {
                  id: `tx-auto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  date: nextSave.currentDate,
                  title: `Wypłata z pracy (${job.title})`,
                  counterparty: job.employer,
                  category: 'salary',
                  amount: earnedShift,
                  balanceAfter: nextBank,
                }
              : null;
            nextSave = {
              ...nextSave,
              bankBalance: nextBank,
              balance: nextBank,
              cashBalance: nextCash,
              transactions: salaryTx
                ? [salaryTx, ...(nextSave.transactions || [])].slice(0, 200)
                : nextSave.transactions,
              energy: clampVal(Math.round((nextSave.energy || 80) + job.energyDelta), 5, 100),
              restLevel: clampVal(round2(curRest + job.energyDelta * 0.6), 5, 100),
              lastWorkedShiftDate: nextSave.currentDate,
              lastMeaningfulActivityDate: nextSave.currentDate,
              ownedCars: targetCar
                ? (nextSave.ownedCars || []).map((c) =>
                    c.id === targetCar.id ? { ...c, fuelPct: nextCarFuel } : c
                  )
                : nextSave.ownedCars,
            };
            const domainXp =
              job.sourceKind === 'zabka_emp' || job.id === 'ZABKA'
                ? { retail: 1.8, management: 0.3 }
                : job.sourceKind === 'inpost_emp' || job.id === 'INPOST'
                  ? { logistics: 1.8, management: 0.3 }
                  : job.sourceKind === 'business'
                    ? { management: 1.5 }
                    : job.id.startsWith('CATALOG:')
                      ? getJobSkillDomainWeights(job.id.replace('CATALOG:', ''))
                      : job.id === 'STACJA'
                        ? { retail: 1.2, automotive: 0.8 }
                        : { logistics: 1.5, construction: 0.5 };
            nextSave = awardSkillExperience(nextSave, domainXp);
            if (safetyIter <= 2) {
              pushLog(
                `[${stamp}] ${paysToBank ? '💳' : '💵'} ${job.title}: +${earnedShift} zł ${paysToBank ? 'na konto' : 'gotówką'} (${loopStateRef.current.efficiencyPct}%)`,
                'ok'
              );
            }
          } else if (currentType === 'GAS_STATION') {
            const rawCost = targetCar ? Math.round((100 - curCarFuel) * 0.85) + 18 : 18;
            const curBank = round2(nextSave.bankBalance ?? nextSave.balance ?? 0);
            const paidCash = Math.min(curCash, rawCost);
            const paidBank = Math.min(curBank, Math.max(0, round2(rawCost - paidCash)));
            const cost = round2(paidCash + paidBank);
            loopStateRef.current.spent = round2(loopStateRef.current.spent + cost);
            loopStateRef.current.hunger = clampVal(loopStateRef.current.hunger - 30, 0, 100);
            const nextBankFuel = round2(curBank - paidBank);
            const fuelTx: BankTransaction | null =
              paidBank > 0
                ? {
                    id: `tx-auto-fuel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    date: nextSave.currentDate,
                    title: 'Tankowanie / Stacja (karta)',
                    counterparty: 'Stacja Paliw',
                    category: 'car',
                    amount: -paidBank,
                    balanceAfter: nextBankFuel,
                  }
                : null;
            nextSave = {
              ...nextSave,
              cashBalance: round2(curCash - paidCash),
              bankBalance: nextBankFuel,
              balance: nextBankFuel,
              transactions: fuelTx
                ? [fuelTx, ...(nextSave.transactions || [])].slice(0, 200)
                : nextSave.transactions,
              energy: clampVal(Math.round((nextSave.energy || 70) + 18), 0, 100),
              restLevel: clampVal(round2(curRest + 8), 0, 100),
              ownedCars: targetCar
                ? (nextSave.ownedCars || []).map((c) =>
                    c.id === targetCar.id ? { ...c, fuelPct: 100 } : c
                  )
                : nextSave.ownedCars,
            };
            if (safetyIter <= 2) pushLog(`[${stamp}] ⛽ Stacja: -${cost} zł`, 'warn');
          } else if (currentType === 'SUBSTANCES') {
            const cost = Math.min(
              curCash,
              (loopStateRef.current.alcoholEnabled ? alcoholCost : 25) +
                (loopStateRef.current.stimulantsEnabled ? stimulantsCost : 20)
            );
            loopStateRef.current.spent = round2(loopStateRef.current.spent + cost);
            loopStateRef.current.alcoholSpent = round2(loopStateRef.current.alcoholSpent + cost);
            nextSave = {
              ...nextSave,
              cashBalance: round2(curCash - cost),
              stress: clampVal((nextSave.stress || 0) - 10, 0, 100),
              intoxicationLevel: clampVal((nextSave.intoxicationLevel || 0) + 18, 0, 100),
            };
            if (safetyIter <= 2) pushLog(`[${stamp}] 🍺 Alkohol/Używki: -${cost} zł`, 'warn');
          } else if (currentType === 'CASINO') {
            if (curCash >= 100) {
              const win = Math.random() > 0.5;
              const delta = win ? 120 : -100;
              if (win) loopStateRef.current.earned = round2(loopStateRef.current.earned + 120);
              else loopStateRef.current.spent = round2(loopStateRef.current.spent + 100);
              nextSave = {
                ...nextSave,
                cashBalance: round2(curCash + delta),
                casinoWagered: round2((nextSave.casinoWagered || 0) + 100),
                casinoWon: round2((nextSave.casinoWon || 0) + (win ? 220 : 0)),
                casinoRounds: (nextSave.casinoRounds || 0) + 1,
              };
              if (safetyIter <= 2) {
                pushLog(`[${stamp}] 🎰 Kasyno: ${win ? '+120' : '-100'} zł`, win ? 'ok' : 'warn');
              }
            }
          }

          loopStateRef.current.stepIdx += 1;
          loopStateRef.current.stepElapsedHours = 0;
        }
      }

      onUpdateSaveRef.current(nextSave);
      setStepIdx(loopStateRef.current.stepIdx);
      setHunger(Math.round(loopStateRef.current.hunger));
      setRunStats({
        earned: loopStateRef.current.earned,
        spent: loopStateRef.current.spent,
        alcoholSpent: loopStateRef.current.alcoholSpent,
        stimulantsSpent: loopStateRef.current.stimulantsSpent,
        customSpent: loopStateRef.current.customSpent,
        shiftsDone: loopStateRef.current.shiftsDone,
      });

      if (reachedEnd) {
        stopAutoWork('✅ Koniec harmonogramu');
        return;
      }

      const activeIdx = loopStateRef.current.stepIdx % activeSteps.length;
      const activeMeta = getStepMeta(
        activeSteps[activeIdx],
        loopStateRef.current.job,
        loopStateRef.current.effectiveJobPay
      );
      const pct = Math.min(
        100,
        (loopStateRef.current.stepElapsedHours / activeMeta.durationHours) * 100
      );
      const actionStr = `${activeMeta.icon} ${activeMeta.title} (${Math.round(pct)}%)`;
      setStepPct(pct);
      setLiveActionText(actionStr);
      onLiveProgressRef.current?.({ actionLabel: actionStr, pct });
    }, 100);

    return () => window.clearInterval(timer);
  }, [autoWorkRunning, saveRef, alcoholCost, stimulantsCost]);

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
      ...loopStateRef.current,
      running: true,
      stepIdx: 0,
      stepElapsedHours: 0,
      hunger: 30,
      startCash: initialSave.cashBalance ?? 0,
      startBank: initialSave.bankBalance ?? initialSave.balance ?? 0,
      endDate: dateTo,
      lastExpenseDate: initialSave.currentDate,
      earned: 0,
      spent: 0,
      alcoholSpent: 0,
      stimulantsSpent: 0,
      customSpent: 0,
      shiftsDone: 0,
    };
    setStepIdx(0);
    setStepPct(0);
    setHunger(30);
    setRunStats({
      earned: 0,
      spent: 0,
      alcoholSpent: 0,
      stimulantsSpent: 0,
      customSpent: 0,
      shiftsDone: 0,
    });
    setLogs([
      {
        id: `start-${Date.now()}`,
        text: `🚀 Start ${formatShortDatePL(dateFrom).slice(0, 5)}→${formatShortDatePL(dateTo).slice(0, 5)} (${speed}x)`,
        tone: 'info',
      },
    ]);
    onSetTimeSpeed?.(speed);
    onAutoWorkRunningChange(true);
  };

  const handleSelectSpeed = (mult: number) => {
    const safe = clampTimeSpeed(mult);
    setSpeed(safe);
    setCustomSpeedDraft(String(safe));
    speedRef.current = safe;
    onSetTimeSpeed?.(safe);
  };

  const handleCustomSpeedBlur = () => {
    const parsed = Number(customSpeedDraft);
    const clean = Number.isFinite(parsed) && parsed > 0 ? clampTimeSpeed(parsed) : speed;
    handleSelectSpeed(clean);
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

  const handleAddCustomExpense = () => {
    const label = newExpLabel.trim();
    const amt = Math.max(1, Math.min(50000, Math.round(Number(newExpAmount) || 0)));
    if (!label || amt <= 0) return;
    setCustomExpenses((prev) => [
      ...prev,
      { id: `cexp_${Date.now().toString(36)}`, label, amount: amt, enabled: true },
    ]);
    setNewExpLabel('');
    setNewExpAmount('25');
  };

  if (!isOpen) return null;

  const totalLiquidBalance = (save.bankBalance ?? save.balance ?? 0) + (save.cashBalance ?? 0);
  const goalProgressPct =
    savingsGoalPln > 0
      ? Math.min(100, Math.max(0, Math.round((totalLiquidBalance / savingsGoalPln) * 100)))
      : 0;
  const daysToGoal =
    projectedNetPerDay.netDay > 0 && totalLiquidBalance < savingsGoalPln
      ? Math.ceil((savingsGoalPln - totalLiquidBalance) / projectedNetPerDay.netDay)
      : null;

  return (
    <section
      ref={panelRef}
      aria-label="Panel Auto-Praca / Harmonogram dnia"
      style={{ left: panelPos.x, top: panelPos.y }}
      className={`pointer-events-auto absolute z-35 w-[min(90vw,246px)] max-h-[60vh] flex flex-col rounded-xl border bg-[#0f1622]/96 text-slate-100 shadow-[0_12px_28px_rgba(0,0,0,0.75)] backdrop-blur-md text-[10px] transition-shadow ${
        isDragging ? 'border-sky-400 shadow-sky-500/25' : 'border-sky-500/45'
      }`}
    >
      {/* Draggable Header Bar */}
      <div
        onPointerDown={handleHeaderPointerDown}
        onDoubleClick={() => setPanelPos({ x: 10, y: 38 })}
        title="Przeciągnij, aby przesunąć okno po mapie (2× klik = reset pozycji)"
        className="flex items-center justify-between gap-1 px-2 py-1.5 border-b border-[#223146] bg-[#131d2d]/95 rounded-t-xl cursor-grab active:cursor-grabbing select-none touch-none shrink-0"
      >
        <div className="flex items-center gap-1 min-w-0 font-extrabold text-[10.5px] text-sky-100">
          <GripHorizontal className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <Calendar className="w-3 h-3 text-sky-300 shrink-0" />
          <span className="truncate">Harmonogram</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-1.5 py-0.5 text-[8.5px] font-extrabold text-emerald-300 font-mono tabular-nums whitespace-nowrap">
            {formatShortDatePL(save.currentDate).slice(0, 5)} {formatGameTime(save.currentTimeMinutes)}
          </span>
          <button
            type="button"
            onClick={() => setIsMinimized((v) => !v)}
            aria-label={isMinimized ? 'Rozwiń panel' : 'Zwiń panel'}
            className="inline-flex items-center justify-center w-4.5 h-4.5 rounded border border-[#253449] bg-[#172131] text-slate-300 hover:text-white cursor-pointer text-[10px] font-bold"
          >
            {isMinimized ? '+' : '−'}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij harmonogram"
            className="inline-flex items-center justify-center w-4.5 h-4.5 rounded border border-[#253449] bg-[#172131] text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-2.5 h-2.5" />
          </button>
        </div>
      </div>

      {/* Compact Body */}
      {!isMinimized && (
        <div className="p-1.5 space-y-1.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {/* Speed Accelerator up to x1000 */}
          <div className="rounded-lg border border-[#253449] bg-[#151f2e] px-1.5 py-1 space-y-1">
            <div className="flex items-center justify-between gap-1 text-[9px]">
              <span className="font-bold text-slate-400">⏩ Czas (do x1000):</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={customSpeedDraft}
                  onChange={(e) => {
                    setCustomSpeedDraft(e.target.value);
                    const v = Number(e.target.value);
                    if (e.target.value !== '' && Number.isFinite(v) && v >= 1 && v <= 1000) {
                      const c = clampTimeSpeed(v);
                      setSpeed(c);
                      speedRef.current = c;
                      onSetTimeSpeed?.(c);
                    }
                  }}
                  onBlur={handleCustomSpeedBlur}
                  aria-label="Własna prędkość czasu do 1000x"
                  className="w-11 rounded border border-[#2e405b] bg-[#0b111b] px-1 py-[1px] text-right font-mono text-[9.5px] font-bold text-sky-300 focus:outline-none focus:border-sky-400"
                />
                <span className="text-[9px] font-extrabold text-sky-400 font-mono">
                  {formatTimeSpeedLabel(speed)}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-6 gap-0.5">
              {SPEED_OPTIONS.map((mult) => {
                const active = speed === mult;
                return (
                  <button
                    key={mult}
                    type="button"
                    onClick={() => handleSelectSpeed(mult)}
                    className={`rounded border py-0.5 text-[8.5px] font-extrabold font-mono tabular-nums cursor-pointer text-center ${
                      active
                        ? 'border-sky-400 bg-sky-500/30 text-white'
                        : 'border-[#2a3b54] bg-[#0b111b] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {mult}x
                  </button>
                );
              })}
            </div>
          </div>

          {/* Employed Job Rubric ("wyświetlaj daną pracę w rubryce") */}
          <div className="rounded-lg border border-[#253449] bg-[#151f2e] px-1.5 py-1 space-y-1">
            <div className="flex items-center justify-between gap-1 text-[9px]">
              <span className="font-bold text-slate-400">💼 Praca:</span>
              {currentJob.isEmployed ? (
                <span className="rounded bg-emerald-500/20 border border-emerald-500/40 px-1 py-[1px] text-[8px] font-black text-emerald-300 truncate max-w-[140px]">
                  {currentJob.badge || 'ZATRUDNIONY'} · {currentJob.title}
                </span>
              ) : (
                <span className="rounded bg-slate-800 border border-slate-700 px-1 py-[1px] text-[8px] font-bold text-slate-400">
                  Bez etatu (zlecenie)
                </span>
              )}
            </div>
            <select
              aria-label="Praca w rubryce harmonogramu"
              value={selectedJobId}
              disabled={autoWorkRunning}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="w-full rounded border border-[#2e405b] bg-[#0b111b] px-1.5 py-0.5 text-[9.5px] font-extrabold text-emerald-300 focus:outline-none focus:border-sky-500 disabled:opacity-60 truncate"
            >
              {employedJobs.length > 0 && (
                <optgroup label="Aktywne zatrudnienie">
                  {employedJobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      ✓ {j.label}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label={employedJobs.length > 0 ? 'Inne zlecenia' : 'Prace dorywcze'}>
                {jobOptions
                  .filter((j) => !j.isEmployed)
                  .map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.label}
                    </option>
                  ))}
              </optgroup>
            </select>
            <div className="flex items-center justify-between text-[8px] font-bold text-slate-400 px-0.5">
              <span>Wypłata za zmianę:</span>
              <span className={currentJob.payoutDest === 'bank' ? 'text-sky-300' : 'text-amber-300'}>
                {currentJob.payoutDest === 'bank' ? '💳 Przelew na konto mBank' : '💵 Gotówka do ręki'}
              </span>
            </div>
          </div>

          {/* Compact Live Metrics Bar (Efficiency + Cash + Progress) */}
          <div className="rounded-lg border border-emerald-500/35 bg-[#090d14]/90 px-1.5 py-1 space-y-1">
            <div className="flex items-center justify-between gap-1 text-[9px] font-bold">
              <span className="text-emerald-300 truncate">{liveActionText}</span>
              <span className="text-emerald-400 font-mono tabular-nums whitespace-nowrap">
                {currentJob.payoutDest === 'bank'
                  ? `💳 ${fmtPLNShort(save.bankBalance ?? save.balance ?? 0)}`
                  : `💵 ${fmtPLNShort(save.cashBalance ?? 0)}`}
              </span>
            </div>
            <div className="w-full h-1 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-[width] duration-100 linear"
                style={{ width: `${stepPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[8.5px] font-mono tabular-nums text-slate-300">
              <span>⚡{Math.round(save.energy)}%</span>
              <span
                className={
                  efficiencyPct >= 100
                    ? 'text-emerald-400 font-bold'
                    : efficiencyPct >= 75
                      ? 'text-amber-300 font-bold'
                      : 'text-rose-400 font-bold'
                }
              >
                📊 Efekt. {efficiencyPct}%
              </span>
              <span className="text-rose-300">💸-{dailyExpensesBreakdown.total}zł/d</span>
            </div>
          </div>

          {/* Micro Tabs: Plan | Wydatki | Efektywność */}
          <div className="grid grid-cols-3 gap-0.5 rounded-lg bg-[#0b111b] p-0.5 border border-[#223146]">
            {(
              [
                { id: 'plan', label: '📋 Plan' },
                { id: 'expenses', label: '💸 Wydatki' },
                { id: 'efficiency', label: '📊 Efekt.' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`rounded py-0.5 text-[9px] font-bold cursor-pointer transition-colors ${
                  activeTab === t.id
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* TAB 1: PLAN */}
          {activeTab === 'plan' && (
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#253449] bg-[#151f2e] px-1.5 py-1">
                <div>
                  <label className="block text-[8px] font-bold text-slate-400 uppercase">
                    Od ({rangeDays}d)
                  </label>
                  <input
                    type="date"
                    value={dateFrom}
                    disabled={autoWorkRunning}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-full rounded border border-[#2e405b] bg-[#0b111b] px-1 py-0.5 text-[9px] font-bold text-slate-100 disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-[8px] font-bold text-slate-400 uppercase">Do</label>
                  <input
                    type="date"
                    value={dateTo}
                    disabled={autoWorkRunning}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-full rounded border border-[#2e405b] bg-[#0b111b] px-1 py-0.5 text-[9px] font-bold text-slate-100 disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[8.5px] font-bold text-slate-400">
                  <span>KROKI PĘTLI ({steps.length}):</span>
                  <button
                    type="button"
                    disabled={autoWorkRunning}
                    onClick={resetSteps}
                    className="inline-flex items-center gap-0.5 text-sky-300 hover:text-sky-200 cursor-pointer disabled:opacity-45"
                  >
                    <RotateCcw className="w-2.5 h-2.5" /> Reset
                  </button>
                </div>
                <div className="max-h-24 overflow-y-auto space-y-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {steps.map((type, idx) => {
                    const meta = getStepMeta(type, currentJob, effectiveJobPay);
                    const isActive = autoWorkRunning && stepIdx % steps.length === idx;
                    return (
                      <div
                        key={`${type}-${idx}`}
                        className={`flex items-center justify-between gap-1 rounded border px-1.5 py-0.5 ${
                          isActive
                            ? 'border-emerald-500 bg-emerald-500/15'
                            : 'border-[#253449] bg-[#151f2e]'
                        }`}
                      >
                        <span className="text-[9px] font-bold text-slate-100 truncate">
                          {idx + 1}. {meta.icon} {meta.title}
                        </span>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={autoWorkRunning || idx === 0}
                            onClick={() => moveStep(idx, -1)}
                            className="w-4 h-4 rounded bg-white/5 hover:bg-white/15 text-[8px] disabled:opacity-35 cursor-pointer"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            disabled={autoWorkRunning || idx === steps.length - 1}
                            onClick={() => moveStep(idx, 1)}
                            className="w-4 h-4 rounded bg-white/5 hover:bg-white/15 text-[8px] disabled:opacity-35 cursor-pointer"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            disabled={autoWorkRunning || steps.length <= 1}
                            onClick={() => removeStep(idx)}
                            className="w-4 h-4 rounded bg-rose-500/15 text-rose-300 text-[8px] disabled:opacity-35 cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-1">
                <select
                  aria-label="Dodaj krok"
                  value={addStepType}
                  disabled={autoWorkRunning}
                  onChange={(e) => setAddStepType(e.target.value as AutoWorkStepType)}
                  className="flex-1 min-w-0 rounded border border-[#2e405b] bg-[#0b111b] px-1 py-0.5 text-[9px] font-bold text-slate-100"
                >
                  <option value="HOME_SLEEP">🏠 Sen (7h)</option>
                  <option value="WORK">💼 Praca ({currentJob.hours}h)</option>
                  <option value="GAS_STATION">⛽ Stacja</option>
                  <option value="SUBSTANCES">🍺 Alkohol / Używki</option>
                  <option value="CASINO">🎰 Kasyno</option>
                </select>
                <button
                  type="button"
                  disabled={autoWorkRunning}
                  onClick={addStep}
                  className="rounded border border-sky-500/50 bg-sky-500/20 px-2 py-0.5 text-[9px] font-extrabold text-sky-200 cursor-pointer disabled:opacity-45"
                >
                  +
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: EXPENSES ("Wydatki (na co) np. Na alkohol używki + własne pole") */}
          {activeTab === 'expenses' && (
            <div className="space-y-1 rounded-lg border border-[#253449] bg-[#151f2e] p-1.5">
              <div className="flex items-center justify-between text-[9px] font-bold text-slate-300">
                <span>Wydatki dzienne (na co):</span>
                <span className="text-rose-300 font-mono">-{dailyExpensesBreakdown.total} zł/d</span>
              </div>

              {[
                {
                  key: 'alc',
                  label: '🍺 Alkohol',
                  enabled: alcoholEnabled,
                  setEnabled: setAlcoholEnabled,
                  cost: alcoholCost,
                  setCost: setAlcoholCost,
                },
                {
                  key: 'stim',
                  label: '🚬 Używki / Energ.',
                  enabled: stimulantsEnabled,
                  setEnabled: setStimulantsEnabled,
                  cost: stimulantsCost,
                  setCost: setStimulantsCost,
                },
                {
                  key: 'food',
                  label: '🍔 Jedzenie',
                  enabled: foodEnabled,
                  setEnabled: setFoodEnabled,
                  cost: foodCost,
                  setCost: setFoodCost,
                },
                {
                  key: 'tr',
                  label: '🚌 Transport',
                  enabled: transportEnabled,
                  setEnabled: setTransportEnabled,
                  cost: transportCost,
                  setCost: setTransportCost,
                },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-1 text-[9px]">
                  <label className="inline-flex items-center gap-1 text-slate-200 cursor-pointer truncate">
                    <input
                      type="checkbox"
                      checked={item.enabled}
                      onChange={(e) => item.setEnabled(e.target.checked)}
                      className="accent-sky-500"
                    />
                    <span className="truncate">{item.label}</span>
                  </label>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <input
                      type="number"
                      min={0}
                      max={5000}
                      value={item.cost}
                      onChange={(e) => item.setCost(Math.max(0, Math.round(Number(e.target.value) || 0)))}
                      className="w-11 rounded border border-[#2e405b] bg-[#0b111b] px-1 py-[1px] text-right font-mono text-[9px] text-white"
                    />
                    <span className="text-[8.5px] text-slate-400">zł</span>
                  </div>
                </div>
              ))}

              {/* Custom expense list */}
              {customExpenses.map((ce) => (
                <div key={ce.id} className="flex items-center justify-between gap-1 text-[9px] bg-[#0b111b]/70 rounded px-1 py-0.5">
                  <label className="inline-flex items-center gap-1 text-amber-200 cursor-pointer truncate">
                    <input
                      type="checkbox"
                      checked={ce.enabled}
                      onChange={(e) =>
                        setCustomExpenses((prev) =>
                          prev.map((x) => (x.id === ce.id ? { ...x, enabled: e.target.checked } : x))
                        )
                      }
                      className="accent-amber-500"
                    />
                    <span className="truncate">✏️ {ce.label}</span>
                  </label>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="font-mono text-amber-300">{ce.amount} zł</span>
                    <button
                      type="button"
                      onClick={() =>
                        setCustomExpenses((prev) => prev.filter((x) => x.id !== ce.id))
                      }
                      className="text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>
              ))}

              {/* Custom Expense Input Field */}
              <div className="pt-1 border-t border-[#253449] space-y-1">
                <div className="text-[8.5px] font-bold text-sky-300">Własny wydatek / pole:</div>
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    placeholder="Np. Siłownia / Kawa"
                    value={newExpLabel}
                    onChange={(e) => setNewExpLabel(e.target.value)}
                    className="flex-1 min-w-0 rounded border border-[#2e405b] bg-[#0b111b] px-1.5 py-0.5 text-[9px] text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    max={50000}
                    value={newExpAmount}
                    onChange={(e) => setNewExpAmount(e.target.value)}
                    className="w-11 rounded border border-[#2e405b] bg-[#0b111b] px-1 py-0.5 text-right font-mono text-[9px] text-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomExpense}
                    className="rounded border border-emerald-500/50 bg-emerald-600/30 hover:bg-emerald-600/50 px-1.5 py-0.5 text-emerald-200 cursor-pointer"
                    title="Dodaj własny wydatek"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: EFFICIENCY & CUSTOM VARIABLES */}
          {activeTab === 'efficiency' && (
            <div className="space-y-1.5 rounded-lg border border-[#253449] bg-[#151f2e] p-1.5">
              <div className="flex items-center justify-between text-[9px]">
                <span className="font-bold text-slate-300">Efektywność pracy:</span>
                <span className="font-mono font-black text-emerald-400">{efficiencyPct}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full ${
                    efficiencyPct >= 100
                      ? 'bg-emerald-500'
                      : efficiencyPct >= 75
                        ? 'bg-amber-400'
                        : 'bg-rose-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.round((efficiencyPct / 140) * 100))}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-1 text-[8.5px] bg-[#0b111b]/80 rounded p-1">
                <div className="text-slate-400">Zmiana ({currentJob.hours}h):</div>
                <div className="text-right font-mono font-bold text-emerald-300">
                  +{effectiveJobPay} zł
                </div>
                <div className="text-slate-400">Netto / dzień:</div>
                <div
                  className={`text-right font-mono font-bold ${
                    projectedNetPerDay.netDay >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {projectedNetPerDay.netDay >= 0 ? '+' : ''}
                  {projectedNetPerDay.netDay} zł
                </div>
                <div className="text-slate-400">Głód / Alkohol:</div>
                <div className="text-right font-mono text-amber-200">
                  🍔{hunger}% · 🍺{Math.round(save.intoxicationLevel || 0)}%
                </div>
              </div>

              {/* Editable Custom Variables */}
              <div className="space-y-1 pt-0.5 border-t border-[#253449] text-[9px]">
                <div className="font-bold text-sky-300 text-[8.5px]">Własne zmienne:</div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-slate-300 truncate">Premia efekt. (%):</span>
                  <input
                    type="number"
                    min={-50}
                    max={50}
                    value={customEffModifierPct}
                    onChange={(e) =>
                      setCustomEffModifierPct(clampVal(Math.round(Number(e.target.value) || 0), -50, 50))
                    }
                    className="w-12 rounded border border-[#2e405b] bg-[#0b111b] px-1 py-[1px] text-right font-mono text-white"
                  />
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-slate-300 truncate">Stawka (zł/h, 0=etat):</span>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    value={customHourlyRatePln}
                    onChange={(e) =>
                      setCustomHourlyRatePln(Math.max(0, Math.round(Number(e.target.value) || 0)))
                    }
                    className="w-12 rounded border border-[#2e405b] bg-[#0b111b] px-1 py-[1px] text-right font-mono text-white"
                  />
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-slate-300 truncate">Cel oszczędn. (zł):</span>
                  <input
                    type="number"
                    min={0}
                    max={1000000}
                    step={500}
                    value={savingsGoalPln}
                    onChange={(e) =>
                      setSavingsGoalPln(Math.max(0, Math.round(Number(e.target.value) || 0)))
                    }
                    className="w-16 rounded border border-[#2e405b] bg-[#0b111b] px-1 py-[1px] text-right font-mono text-white"
                  />
                </div>
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={customVarName}
                    onChange={(e) => setCustomVarName(e.target.value)}
                    placeholder="Nazwa zmiennej"
                    className="flex-1 min-w-0 rounded border border-[#2e405b] bg-[#0b111b] px-1 py-[1px] text-[8.5px] text-slate-200"
                  />
                  <input
                    type="text"
                    value={customVarValue}
                    onChange={(e) => setCustomVarValue(e.target.value)}
                    placeholder="Wartość"
                    className="w-12 rounded border border-[#2e405b] bg-[#0b111b] px-1 py-[1px] text-right font-mono text-[8.5px] text-sky-300"
                  />
                </div>
                {savingsGoalPln > 0 && (
                  <div className="text-[8.5px] text-slate-400 flex items-center justify-between pt-0.5">
                    <span>Cel: {goalProgressPct}%</span>
                    <span>{daysToGoal ? `~${daysToGoal}d do celu` : 'Osiągnięty / brak'}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Start / Stop CTA */}
          <button
            type="button"
            onClick={handleToggleStart}
            className={`w-full rounded-lg py-1.5 px-2 text-[10px] font-black inline-flex items-center justify-center gap-1 cursor-pointer ${
              autoWorkRunning
                ? 'bg-gradient-to-br from-rose-500 to-red-700 text-white shadow'
                : 'bg-gradient-to-br from-emerald-500 to-emerald-600 text-emerald-950 shadow'
            }`}
          >
            {autoWorkRunning ? (
              <>
                <Square className="w-3 h-3 fill-current" />
                <span>STOP ({runStats.shiftsDone} zm.)</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3 fill-current" />
                <span>START ({speed}x)</span>
              </>
            )}
          </button>

          {/* Compact Run Summary / Live Log */}
          {(runStats.earned > 0 || runStats.spent > 0) && (
            <div className="flex items-center justify-between text-[8.5px] font-mono px-1 text-slate-300">
              <span className="text-emerald-400">+{Math.round(runStats.earned)} zł</span>
              <span className="text-rose-400">-{Math.round(runStats.spent)} zł</span>
              {(runStats.alcoholSpent > 0 || runStats.stimulantsSpent > 0) && (
                <span className="text-amber-300">
                  🍺-{Math.round(runStats.alcoholSpent + runStats.stimulantsSpent)}zł
                </span>
              )}
            </div>
          )}
          <div className="max-h-14 overflow-y-auto flex flex-col gap-0.5 text-[8.5px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {logs.slice(0, 6).map((entry) => (
              <div
                key={entry.id}
                className={`rounded border px-1.5 py-0.5 leading-tight ${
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
        </div>
      )}
    </section>
  );
};
