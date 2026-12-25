import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  FileSignature,
  FileText,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import {
  addDaysISO,
  addMonthsISO,
  diffDaysISO,
  formatPLN,
  formatShortDatePL,
} from '../../game/catalog';
import { getPlayerHealthInsuranceStatus } from '../../game/healthInsurance';
import {
  executeOlxOneMonthWorkPayout,
  getEmployerWorkScheduleRules,
  getOlxActiveEmployments,
  getOlxWorkDurationTier,
  getWorkMinigameLoyaltyBonus,
  isOlxEmploymentCashUnregistered,
  OLX_WORK_DURATION_TIERS,
  OlxActiveEmploymentOption,
  OlxWorkDurationMinutes,
  WORK_MINIGAME_BONUS_STEP,
} from '../../game/olxWorkShift';
import type { SaveGame } from '../../game/types';
import { Workplace2DShiftModal } from '../Workplace2DShiftModal';

interface PhoneWorkAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onOpenOlxJobs?: () => void;
}

type WorkTabId = 'overview' | 'schedule' | 'documents';

interface WorkDocumentPreview {
  title: string;
  docNumber: string;
  signedDate: string;
  employer: string;
  employeeName: string;
  employeePesel: string;
  position: string;
  contractType: string;
  payoutInfo: string;
  periodStart: string;
  periodEnd: string;
  scheduleInfo: string;
  noticePeriod: string;
  salaryLabel: string;
  signature: string;
}

function pad2(n: number): string {
  return String(Math.floor(n)).padStart(2, '0');
}

function clampWorkPeriodEnd(startDate: string, endDate: string): {
  clampedEnd: string;
  wasClampedMax: boolean;
  wasClampedMin: boolean;
} {
  const maxEnd = addMonthsISO(startDate, 1);
  if (!endDate || endDate < startDate) {
    return { clampedEnd: startDate, wasClampedMax: false, wasClampedMin: true };
  }
  if (endDate > maxEnd) {
    return { clampedEnd: maxEnd, wasClampedMax: true, wasClampedMin: false };
  }
  return { clampedEnd: endDate, wasClampedMax: false, wasClampedMin: false };
}

export const PhoneWorkApp: React.FC<PhoneWorkAppProps> = ({
  save,
  onUpdateSave,
  onOpenOlxJobs,
}) => {
  const latestSaveRef = useRef<SaveGame>(save);
  latestSaveRef.current = save;

  const activeEmployments = useMemo(() => getOlxActiveEmployments(save), [save]);
  const [selectedEmpKey, setSelectedEmpKey] = useState<string>('');
  const [activeTab, setActiveTab] = useState<WorkTabId>('overview');
  const [selectedDurationMin, setSelectedDurationMin] = useState<OlxWorkDurationMinutes>(2);
  const [launchingMinigameEmp, setLaunchingMinigameEmp] =
    useState<OlxActiveEmploymentOption | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [docPreview, setDocPreview] = useState<WorkDocumentPreview | null>(null);

  const activeEmp = useMemo(
    () =>
      activeEmployments.find((e) => e.key === selectedEmpKey) ??
      activeEmployments[0] ??
      null,
    [activeEmployments, selectedEmpKey]
  );

  const matchingContract = useMemo(() => {
    if (!activeEmp || !save.olxEmploymentContract) return null;
    if (
      activeEmp.catalogJob &&
      save.olxEmploymentContract.jobId === activeEmp.catalogJob.id
    ) {
      return save.olxEmploymentContract;
    }
    return null;
  }, [activeEmp, save.olxEmploymentContract]);

  const savedPeriod = activeEmp ? save.workSchedulePeriods?.[activeEmp.key] : undefined;

  const effectiveStartDate =
    savedPeriod?.startDate ||
    matchingContract?.workPeriodStartDate ||
    matchingContract?.signedAtDate ||
    save.currentDate;

  const effectiveEndDateRaw =
    savedPeriod?.endDate ||
    matchingContract?.workPeriodEndDate ||
    addMonthsISO(effectiveStartDate, 1);

  const effectiveEndDate = clampWorkPeriodEnd(
    effectiveStartDate,
    effectiveEndDateRaw
  ).clampedEnd;

  const scheduleRules = useMemo(
    () =>
      activeEmp?.catalogJob
        ? getEmployerWorkScheduleRules(activeEmp.catalogJob)
        : null,
    [activeEmp]
  );

  const defaultStartHour =
    savedPeriod?.startHour ??
    matchingContract?.workStartHour ??
    scheduleRules?.defaultStartHour ??
    8;
  const defaultEndHour =
    savedPeriod?.endHour ??
    matchingContract?.workEndHour ??
    scheduleRules?.defaultEndHour ??
    16;

  // Draft state for period / schedule editor
  const [draftStartDate, setDraftStartDate] = useState<string>(effectiveStartDate);
  const [draftEndDate, setDraftEndDate] = useState<string>(effectiveEndDate);
  const [draftStartHour, setDraftStartHour] = useState<number>(defaultStartHour);
  const [draftEndHour, setDraftEndHour] = useState<number>(defaultEndHour);
  const [scheduleWarning, setScheduleWarning] = useState<string | null>(null);

  useEffect(() => {
    setDraftStartDate(effectiveStartDate);
    setDraftEndDate(effectiveEndDate);
    setDraftStartHour(defaultStartHour);
    setDraftEndHour(defaultEndHour);
    setScheduleWarning(null);
  }, [
    activeEmp?.key,
    effectiveStartDate,
    effectiveEndDate,
    defaultStartHour,
    defaultEndHour,
  ]);

  const maxAllowedEndDate = useMemo(
    () => addMonthsISO(draftStartDate || save.currentDate, 1),
    [draftStartDate, save.currentDate]
  );

  const selectedDurationTier = getOlxWorkDurationTier(selectedDurationMin);
  const loyaltyBonus = getWorkMinigameLoyaltyBonus(save.completedWorkMinigames);

  const employmentDocs = useMemo(
    () =>
      (save.signedLegalDocuments ?? []).filter((d) => d.kind === 'employment_etat'),
    [save.signedLegalDocuments]
  );

  const handleStartDateChange = (nextStart: string) => {
    if (!nextStart) return;
    setDraftStartDate(nextStart);
    const { clampedEnd, wasClampedMax, wasClampedMin } = clampWorkPeriodEnd(
      nextStart,
      draftEndDate
    );
    if (wasClampedMax) {
      setDraftEndDate(clampedEnd);
      setScheduleWarning(
        `Skrócono datę końcową do ${formatShortDatePL(clampedEnd)} — maksymalny okres pracy to 1 miesiąc.`
      );
    } else if (wasClampedMin) {
      const nextOneMonth = addMonthsISO(nextStart, 1);
      setDraftEndDate(nextOneMonth);
      setScheduleWarning(null);
    } else {
      setScheduleWarning(null);
    }
  };

  const handleEndDateChange = (nextEnd: string) => {
    if (!nextEnd) return;
    const { clampedEnd, wasClampedMax, wasClampedMin } = clampWorkPeriodEnd(
      draftStartDate,
      nextEnd
    );
    setDraftEndDate(clampedEnd);
    if (wasClampedMax) {
      setScheduleWarning(
        `Nie można ustawić okresu dłuższego niż 1 miesiąc (maks. do ${formatShortDatePL(clampedEnd)}).`
      );
    } else if (wasClampedMin) {
      setScheduleWarning(
        'Data końcowa nie może być wcześniejsza niż data rozpoczęcia pracy.'
      );
    } else {
      setScheduleWarning(null);
    }
  };

  const handleQuickPresetDays = (days: number | 'month') => {
    const start = draftStartDate || save.currentDate;
    const nextEnd =
      days === 'month' ? addMonthsISO(start, 1) : addDaysISO(start, days);
    const { clampedEnd } = clampWorkPeriodEnd(start, nextEnd);
    setDraftEndDate(clampedEnd);
    setScheduleWarning(null);
  };

  const handleSaveSchedulePeriod = () => {
    if (!activeEmp) return;
    if (!draftStartDate || !draftEndDate) {
      setScheduleWarning('Wybierz prawidłową datę rozpoczęcia i zakończenia pracy.');
      return;
    }
    const maxEnd = addMonthsISO(draftStartDate, 1);
    if (draftEndDate < draftStartDate) {
      setScheduleWarning('Data „do kiedy” nie może być wcześniejsza niż „od kiedy”.');
      return;
    }
    if (draftEndDate > maxEnd) {
      setDraftEndDate(maxEnd);
      setScheduleWarning(
        `Maksymalny okres jednego harmonogramu to 1 miesiąc (do ${formatShortDatePL(maxEnd)}).`
      );
      return;
    }

    if (scheduleRules) {
      const hours = draftEndHour - draftStartHour;
      if (
        draftStartHour < scheduleRules.minStartHour ||
        draftEndHour > scheduleRules.maxEndHour ||
        hours < scheduleRules.minDailyHours ||
        hours > scheduleRules.maxDailyHours
      ) {
        setScheduleWarning(
          `Godziny muszą mieścić się w oknie pracodawcy (${scheduleRules.employerWindowLabel}) i wynosić ${scheduleRules.minDailyHours}–${scheduleRules.maxDailyHours} godz. dziennie.`
        );
        return;
      }
    }

    const latest = latestSaveRef.current;
    const nextPeriods = {
      ...(latest.workSchedulePeriods ?? {}),
      [activeEmp.key]: {
        startDate: draftStartDate,
        endDate: draftEndDate,
        startHour: scheduleRules ? draftStartHour : undefined,
        endHour: scheduleRules ? draftEndHour : undefined,
        updatedAtDate: latest.currentDate,
      },
    };

    const shouldSyncContract =
      Boolean(latest.olxEmploymentContract) &&
      activeEmp.catalogJob?.id === latest.olxEmploymentContract?.jobId;

    const nextContract =
      shouldSyncContract && latest.olxEmploymentContract
        ? {
            ...latest.olxEmploymentContract,
            workStartHour: scheduleRules
              ? draftStartHour
              : latest.olxEmploymentContract.workStartHour,
            workEndHour: scheduleRules
              ? draftEndHour
              : latest.olxEmploymentContract.workEndHour,
            dailyHours: scheduleRules
              ? Math.max(1, draftEndHour - draftStartHour)
              : latest.olxEmploymentContract.dailyHours,
            workPeriodStartDate: draftStartDate,
            workPeriodEndDate: draftEndDate,
          }
        : latest.olxEmploymentContract;

    const nextSave: SaveGame = {
      ...latest,
      workSchedulePeriods: nextPeriods,
      olxEmploymentContract: nextContract,
    };

    onUpdateSave(nextSave);
    setScheduleWarning(null);
    const daysCount = Math.max(1, diffDaysISO(draftStartDate, draftEndDate) + 1);
    setFeedback({
      ok: true,
      text: `Zapisano okres pracy: ${formatShortDatePL(draftStartDate)} – ${formatShortDatePL(draftEndDate)} (${daysCount} dni, maks. 1 mies.).`,
    });
  };

  if (activeEmployments.length === 0 || !activeEmp) {
    return (
      <div className="flex h-full flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 justify-center items-center text-center">
        <div className="h-14 w-14 rounded-2xl bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-300 flex items-center justify-center mb-3 border border-indigo-200 dark:border-indigo-800">
          <Briefcase className="w-7 h-7" />
        </div>
        <h2 className="text-sm font-black">Brak aktywnego zatrudnienia</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-[240px]">
          Aplikacja WORK jest aktywna, gdy masz podpisaną umowę o pracę, pracę dorywczą lub kontrakt.
        </p>
        {onOpenOlxJobs && (
          <button
            type="button"
            onClick={onOpenOlxJobs}
            className="mt-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            Szukaj pracy w OLX
          </button>
        )}
      </div>
    );
  }

  const isCashUnregistered = isOlxEmploymentCashUnregistered(activeEmp, save);
  const insurance = getPlayerHealthInsuranceStatus(save);
  const isBlackMarket =
    matchingContract?.contractType === 'na_czarno' ||
    (activeEmp.catalogJob &&
      save.olxEmploymentContract?.jobId === activeEmp.catalogJob.id &&
      save.olxEmploymentContract.contractType === 'na_czarno');
  const contractCategoryLabel =
    activeEmp.kind === 'zabka' || activeEmp.kind === 'inpost'
      ? 'Praca na mapie (gotówka nierejestrowana)'
      : activeEmp.kind === 'trucking'
        ? 'Kontrakt kierowcy C+E (przelew · leczenie 0 zł)'
        : activeEmp.kind === 'police'
          ? 'Służba w Policji (przelew · leczenie 0 zł)'
          : isBlackMarket
            ? `Praca NA CZARNO${activeEmp.catalogJob?.country ? ` (${activeEmp.catalogJob.country})` : ''} · brak ubezp.`
            : activeEmp.catalogJob?.isAbroad
              ? `Umowa o pracę (${activeEmp.catalogJob.country || 'Za granicą'}) · leczenie 0 zł`
              : activeEmp.catalogJob?.category === 'dorywcza'
                ? 'Praca dorywcza / zlecenie (gotówka)'
                : 'Umowa o pracę — pełny etat (NFZ 0 zł)';

  const payoutLabel = isCashUnregistered
    ? 'Gotówka do ręki (nierejestrowana przez bank)'
    : `Przelew bankowy (${matchingContract?.bankAccountIban || save.iban})`;

  const periodDaysCount = Math.max(
    1,
    diffDaysISO(effectiveStartDate, effectiveEndDate) + 1
  );
  const draftDaysCount = Math.max(
    1,
    diffDaysISO(draftStartDate || save.currentDate, draftEndDate || save.currentDate) + 1
  );

  const totalExtraPct = selectedDurationTier.totalExtraPct + loyaltyBonus.bonusPct;
  const estTotalPay = Math.round(
    activeEmp.baseMonthlyNetPln * (1 + totalExtraPct / 100)
  );

  const scheduleSummaryText = matchingContract
    ? `${matchingContract.shiftModeLabel} · ${pad2(matchingContract.workStartHour)}:00–${pad2(matchingContract.workEndHour)}:00 (${matchingContract.dailyHours}h/dzień)`
    : scheduleRules
      ? `${pad2(defaultStartHour)}:00–${pad2(defaultEndHour)}:00 (${Math.max(1, defaultEndHour - defaultStartHour)}h/dzień)`
      : activeEmp.scheduleLabel;

  const startHourOptions: number[] = [];
  if (scheduleRules) {
    for (
      let h = scheduleRules.minStartHour;
      h <= scheduleRules.maxEndHour - scheduleRules.minDailyHours;
      h++
    ) {
      startHourOptions.push(h);
    }
  }

  const endHourOptions: number[] = [];
  if (scheduleRules) {
    const minEnd = Math.min(
      scheduleRules.maxEndHour,
      draftStartHour + scheduleRules.minDailyHours
    );
    const maxEnd = Math.min(
      scheduleRules.maxEndHour,
      draftStartHour + scheduleRules.maxDailyHours
    );
    for (let h = minEnd; h <= maxEnd; h++) {
      endHourOptions.push(h);
    }
  }

  return (
    <div className="relative flex h-full flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden">
      {/* Header */}
      <div className="shrink-0 bg-gradient-to-r from-indigo-900 via-slate-900 to-slate-950 text-white px-3.5 pt-3 pb-2.5 border-b border-indigo-500/30 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500 text-white shadow">
              <Briefcase className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm font-black tracking-wide">
                  WORK
                </span>
                <span className="rounded bg-emerald-500/20 border border-emerald-400/40 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                  ZATRUDNIONY
                </span>
              </div>
              <p className="text-[10px] text-slate-300 truncate">
                {activeEmp.employer} · {activeEmp.title}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[9px] text-slate-400">Podstawa / mies.</div>
            <div className="font-mono text-xs font-black text-emerald-300 tabular-nums">
              {formatPLN(activeEmp.baseMonthlyNetPln)}
            </div>
          </div>
        </div>

        {/* Active job selector when player has >1 active job */}
        {activeEmployments.length > 1 && (
          <div className="flex gap-1 overflow-x-auto pb-0.5">
            {activeEmployments.map((emp) => (
              <button
                key={emp.key}
                type="button"
                onClick={() => {
                  setSelectedEmpKey(emp.key);
                  setFeedback(null);
                }}
                className={`rounded-lg px-2 py-1 text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  emp.key === activeEmp.key
                    ? 'bg-white text-slate-950 border-white'
                    : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
                }`}
              >
                {emp.employer}
              </button>
            ))}
          </div>
        )}

        {/* Navigation tabs */}
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/35 p-1 text-[10.5px] font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`rounded-lg py-1.5 flex items-center justify-center gap-1 cursor-pointer transition-colors ${
              activeTab === 'overview'
                ? 'bg-indigo-500 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Briefcase className="w-3 h-3" />
            <span>Praca</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('schedule')}
            className={`rounded-lg py-1.5 flex items-center justify-center gap-1 cursor-pointer transition-colors ${
              activeTab === 'schedule'
                ? 'bg-indigo-500 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <CalendarDays className="w-3 h-3" />
            <span>Grafik (od–do)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('documents')}
            className={`rounded-lg py-1.5 flex items-center justify-center gap-1 cursor-pointer transition-colors ${
              activeTab === 'documents'
                ? 'bg-indigo-500 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <FileText className="w-3 h-3" />
            <span>Dokumenty</span>
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {feedback && (
          <div
            className={`rounded-xl border px-3 py-2 text-[11px] flex items-start justify-between gap-2 ${
              feedback.ok
                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                : 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* TAB 1: EMPLOYMENT DATA + WORK MINIGAME */}
        {activeTab === 'overview' && (
          <div className="space-y-2.5">
            {/* Employment Summary Card */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Dane zatrudnienia
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9.5px] font-bold ${
                    isCashUnregistered
                      ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                      : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  {isCashUnregistered ? (
                    <Banknote className="w-3 h-3" />
                  ) : (
                    <CreditCard className="w-3 h-3" />
                  )}
                  {isCashUnregistered ? 'Gotówka (nierej.)' : 'Przelew bankowy'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-1.5 text-[11px]">
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-1">
                  <span className="text-slate-500 dark:text-slate-400">Stanowisko</span>
                  <span className="font-bold text-right">{activeEmp.title}</span>
                </div>
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-1">
                  <span className="text-slate-500 dark:text-slate-400">Pracodawca</span>
                  <span className="font-bold text-right">{activeEmp.employer}</span>
                </div>
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-1">
                  <span className="text-slate-500 dark:text-slate-400">Umowa / forma</span>
                  <span className="font-semibold text-right">{contractCategoryLabel}</span>
                </div>
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-1">
                  <span className="text-slate-500 dark:text-slate-400">Wypłata</span>
                  <span className="font-mono text-[10px] font-semibold text-right break-all">
                    {payoutLabel}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-1">
                  <span className="text-slate-500 dark:text-slate-400">Godziny / zmiany</span>
                  <span className="font-semibold text-right">{scheduleSummaryText}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Okres pracy (od–do)</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('schedule')}
                    className="inline-flex items-center gap-1 rounded-md bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-800 px-2 py-0.5 text-[10.5px] font-bold text-indigo-700 dark:text-indigo-300 hover:opacity-85 cursor-pointer"
                  >
                    <span>
                      {formatShortDatePL(effectiveStartDate)} →{' '}
                      {formatShortDatePL(effectiveEndDate)} ({periodDaysCount}d)
                    </span>
                    <span>✏️</span>
                  </button>
                </div>
                <div className="flex items-start justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-1">
                  <span className="text-slate-500 dark:text-slate-400">Ubezp. zdrowotne</span>
                  <span
                    className={`font-bold text-right ${
                      insurance.insured
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : insurance.isAbroadUninsured
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {insurance.insured ? '🛡️ Aktywne (0 zł)' : insurance.shortLabel}
                  </span>
                </div>
                {matchingContract?.noticePeriodLabel && (
                  <div className="flex items-start justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-1">
                    <span className="text-slate-500 dark:text-slate-400">
                      Wypowiedzenie
                    </span>
                    <span className="font-semibold text-right">
                      {matchingContract.noticePeriodLabel}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Loyalty Minigame Bonus Strip */}
            <div className="rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px] font-bold text-teal-900 dark:text-teal-200">
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  Bonus za minigierki (co {WORK_MINIGAME_BONUS_STEP} gier +5%)
                </span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400">
                  +{loyaltyBonus.bonusPct}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-teal-200/80 dark:bg-teal-900 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all"
                  style={{
                    width: `${(loyaltyBonus.progressInTier / WORK_MINIGAME_BONUS_STEP) * 100}%`,
                  }}
                />
              </div>
              <div className="flex justify-between text-[9.5px] text-teal-800 dark:text-teal-300">
                <span>Ukończone minigierki: {loyaltyBonus.completedCount}</span>
                <span>
                  Jeszcze {loyaltyBonus.remainingToNext} do +{loyaltyBonus.nextBonusPct}%
                </span>
              </div>
            </div>

            {/* Work Minigame Launcher */}
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-950/50 dark:to-slate-900 p-3 space-y-2.5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-black text-slate-900 dark:text-white">
                    Pracuj w minigrze (1 mies.)
                  </h3>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    {isCashUnregistered
                      ? 'Wypłata gotówką do ręki od razu po zmianie.'
                      : 'Wypłata przelewem na Twoje konto po ukończeniu.'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[9.5px] text-slate-500 dark:text-slate-400">
                    Szacowana wypłata
                  </div>
                  <div className="font-mono text-xs font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {formatPLN(estTotalPay)}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Clock className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    Czas minigierki:
                  </span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    {selectedDurationTier.description}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {OLX_WORK_DURATION_TIERS.map((tier) => {
                    const active = tier.minutes === selectedDurationMin;
                    return (
                      <button
                        key={tier.minutes}
                        type="button"
                        onClick={() => setSelectedDurationMin(tier.minutes)}
                        className={`rounded-lg border px-1 py-1.5 text-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-600 border-emerald-600 text-white font-bold shadow-xs'
                            : 'bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/60'
                        }`}
                      >
                        <div className="text-[10px] leading-tight">
                          {tier.minutes} min
                        </div>
                        <div
                          className={`text-[8px] leading-tight mt-0.5 ${
                            active
                              ? 'text-emerald-100'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {tier.minutes === 2 ? 'Podstawa' : `+${tier.totalExtraPct}%`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setLaunchingMinigameEmp(activeEmp)}
                className="w-full min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Uruchom minigierkę ({selectedDurationMin} min)</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: EDIT WORK PERIOD (OD KIEDY DO KIEDY, MAX 1 MIES.) */}
        {activeTab === 'schedule' && (
          <div className="space-y-2.5">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5 shadow-xs">
              <div>
                <h3 className="text-xs font-black flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  Okres pracy: od kiedy do kiedy pracować
                </h3>
                <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                  Możesz zaplanować dowolny zakres dat — maksymalnie 1 miesiąc od daty rozpoczęcia.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
                    Od kiedy pracować
                  </span>
                  <input
                    type="date"
                    value={draftStartDate}
                    onChange={(e) => handleStartDateChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1.5 text-[11px] font-mono font-semibold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
                    Do kiedy (maks. 1 mies.)
                  </span>
                  <input
                    type="date"
                    value={draftEndDate}
                    min={draftStartDate}
                    max={maxAllowedEndDate}
                    onChange={(e) => handleEndDateChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1.5 text-[11px] font-mono font-semibold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </label>
              </div>

              {/* Quick presets */}
              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={() => handleQuickPresetDays(6)}
                  className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 py-1 text-[10px] font-bold hover:bg-indigo-50 dark:hover:bg-indigo-950/50 cursor-pointer"
                >
                  1 tydzień
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickPresetDays(13)}
                  className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 py-1 text-[10px] font-bold hover:bg-indigo-50 dark:hover:bg-indigo-950/50 cursor-pointer"
                >
                  2 tygodnie
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickPresetDays('month')}
                  className="flex-1 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 py-1 text-[10px] font-bold hover:bg-indigo-100 dark:hover:bg-indigo-900/60 cursor-pointer"
                >
                  1 mies. (maks.)
                </button>
              </div>

              <div className="rounded-lg bg-slate-100 dark:bg-slate-800/80 px-2.5 py-2 flex items-center justify-between text-[10.5px]">
                <span className="text-slate-600 dark:text-slate-300">
                  Wybrany okres: <strong>{draftDaysCount} dni</strong>
                </span>
                <span className="font-mono text-[10px] text-indigo-700 dark:text-indigo-300">
                  Limit maks.: {formatShortDatePL(maxAllowedEndDate)}
                </span>
              </div>

              {/* Optional daily hours adjustment if catalogJob rules exist */}
              {scheduleRules && (
                <div className="border-t border-slate-200 dark:border-slate-800 pt-2.5 space-y-2">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      Godziny zmianowe (okno: {scheduleRules.employerWindowLabel})
                    </span>
                    <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                      {Math.max(0, draftEndHour - draftStartHour)}h / dzień
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-1">
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        Od godziny
                      </span>
                      <select
                        value={draftStartHour}
                        onChange={(e) => {
                          const s = Number(e.target.value);
                          setDraftStartHour(s);
                          const minE = Math.min(
                            scheduleRules.maxEndHour,
                            s + scheduleRules.minDailyHours
                          );
                          const maxE = Math.min(
                            scheduleRules.maxEndHour,
                            s + scheduleRules.maxDailyHours
                          );
                          if (draftEndHour < minE || draftEndHour > maxE) {
                            setDraftEndHour(minE);
                          }
                        }}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1.5 text-xs font-mono"
                      >
                        {startHourOptions.map((h) => (
                          <option key={h} value={h}>
                            {pad2(h)}:00
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        Do godziny (min. {scheduleRules.minDailyHours}h)
                      </span>
                      <select
                        value={draftEndHour}
                        onChange={(e) => setDraftEndHour(Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1.5 text-xs font-mono"
                      >
                        {endHourOptions.map((h) => (
                          <option key={h} value={h}>
                            {pad2(h)}:00 ({h - draftStartHour}h)
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              )}

              {scheduleWarning && (
                <div className="rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1.5 text-[10.5px] text-amber-800 dark:text-amber-200 flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{scheduleWarning}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleSaveSchedulePeriod}
                className="w-full min-h-[38px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Zapisz okres pracy</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: EMPLOYMENT DOCUMENTS */}
        {activeTab === 'documents' && (
          <div className="space-y-2.5">
            {/* Active contract / current employment certificate */}
            <div className="rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 p-3 space-y-2 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Aktywne warunki zatrudnienia
                  </div>
                  <div className="text-xs font-bold truncate mt-0.5">
                    {matchingContract
                      ? `Umowa o pracę — ${matchingContract.jobTitle}`
                      : `Karta zatrudnienia — ${activeEmp.title}`}
                  </div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    {activeEmp.employer} · Okres: {formatShortDatePL(effectiveStartDate)} –{' '}
                    {formatShortDatePL(effectiveEndDate)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDocPreview({
                      title: matchingContract
                        ? 'UMOWA O PRACĘ NA CZAS OKREŚLONY'
                        : 'ZAŚWIADCZENIE / WARUNKI ZATRUDNIENIA',
                      docNumber: matchingContract
                        ? `UOP/${matchingContract.signedAtDate.replace(/-/g, '').slice(2)}`
                        : `ZAT/${effectiveStartDate.replace(/-/g, '').slice(2)}`,
                      signedDate:
                        matchingContract?.signedAtDate || effectiveStartDate,
                      employer: activeEmp.employer,
                      employeeName:
                        matchingContract?.signerName || save.playerName,
                      employeePesel: save.pesel,
                      position: activeEmp.title,
                      contractType: contractCategoryLabel,
                      payoutInfo: payoutLabel,
                      periodStart: effectiveStartDate,
                      periodEnd: effectiveEndDate,
                      scheduleInfo: scheduleSummaryText,
                      noticePeriod:
                        matchingContract?.noticePeriodLabel ||
                        (isCashUnregistered
                          ? 'Rozliczenie zadaniowe (bez wypowiedzenia)'
                          : 'Zgodnie z Kodeksem Pracy (2 tyg. – 1 mies.)'),
                      salaryLabel: `${formatPLN(activeEmp.baseMonthlyNetPln)} netto / mies.`,
                      signature:
                        matchingContract?.signerName || save.playerName,
                    })
                  }
                  className="shrink-0 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1.5 text-[10.5px] font-bold text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3 h-3" />
                  Podgląd
                </button>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/70 px-2.5 py-2 text-[10px] text-slate-600 dark:text-slate-300 space-y-0.5">
                <div>
                  • Okres obowiązywania:{' '}
                  <strong>
                    {formatShortDatePL(effectiveStartDate)} –{' '}
                    {formatShortDatePL(effectiveEndDate)}
                  </strong>
                </div>
                <div>• Grafik: {scheduleSummaryText}</div>
                <div>• Rozliczenie: {payoutLabel}</div>
              </div>
            </div>

            {/* Signed legal employment documents history */}
            <div className="space-y-1.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-0.5">
                Podpisane umowy o pracę ({employmentDocs.length})
              </div>

              {employmentDocs.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-center text-[11px] text-slate-500 dark:text-slate-400">
                  Brak podpisanych dokumentów etatowych w archiwum — dla pracy dorywczej lub na mapie obowiązuje karta warunków powyżej.
                </div>
              ) : (
                employmentDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1.5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate flex items-center gap-1">
                          <FileSignature className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span className="truncate">{doc.title}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          {doc.counterparty} · podpisano {formatShortDatePL(doc.signedDate)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDocPreview({
                            title: 'UMOWA O PRACĘ — DOKUMENT ARCHIWALNY',
                            docNumber: doc.id.toUpperCase(),
                            signedDate: doc.signedDate,
                            employer: doc.counterparty,
                            employeeName: doc.signerName,
                            employeePesel: save.pesel,
                            position: doc.title.replace(/^Umowa o pracę — /, ''),
                            contractType: 'Umowa o pracę (etat)',
                            payoutInfo: doc.bankAccountIban
                              ? `Przelew bankowy (${doc.bankAccountIban})`
                              : `Przelew bankowy (${save.iban})`,
                            periodStart:
                              matchingContract?.jobTitle ===
                              doc.title.replace(/^Umowa o pracę — /, '')
                                ? effectiveStartDate
                                : doc.signedDate,
                            periodEnd:
                              matchingContract?.jobTitle ===
                              doc.title.replace(/^Umowa o pracę — /, '')
                                ? effectiveEndDate
                                : addMonthsISO(doc.signedDate, 1),
                            scheduleInfo: doc.summary,
                            noticePeriod:
                              matchingContract?.noticePeriodLabel ||
                              'Zgodnie z podpisaną umową',
                            salaryLabel: `${formatPLN(doc.amountPln)} netto / mies.`,
                            signature: doc.signerName,
                          })
                        }
                        className="shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[10px] font-bold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        Otwórz
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-600 dark:text-slate-300">
                      {doc.summary}
                    </p>
                    <div className="flex items-center justify-between text-[9.5px] text-slate-500 dark:text-slate-400 font-mono">
                      <span>{formatPLN(doc.amountPln)}</span>
                      <span>Podpis: {doc.signerName}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Document Full Preview Sheet */}
      {docPreview && (
        <div className="absolute inset-0 z-40 bg-slate-950/80 backdrop-blur-xs p-3 flex items-center justify-center">
          <div className="w-full max-h-full overflow-y-auto rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
              <div>
                <div className="text-[9.5px] font-mono text-slate-500 dark:text-slate-400">
                  Nr dok.: {docPreview.docNumber} · {formatShortDatePL(docPreview.signedDate)}
                </div>
                <h4 className="text-xs font-black tracking-tight">
                  {docPreview.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setDocPreview(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 text-[10.5px]">
              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/70 p-2 space-y-0.5">
                <div>
                  <strong>Pracodawca:</strong> {docPreview.employer}
                </div>
                <div>
                  <strong>Pracownik:</strong> {docPreview.employeeName} (PESEL:{' '}
                  <span className="font-mono">{docPreview.employeePesel}</span>)
                </div>
              </div>

              <div className="space-y-1 px-0.5">
                <div>
                  <strong>Stanowisko:</strong> {docPreview.position}
                </div>
                <div>
                  <strong>Rodzaj umowy:</strong> {docPreview.contractType}
                </div>
                <div>
                  <strong>Okres obowiązywania:</strong>{' '}
                  {formatShortDatePL(docPreview.periodStart)} –{' '}
                  {formatShortDatePL(docPreview.periodEnd)}
                </div>
                <div>
                  <strong>Wymiar i godziny pracy:</strong> {docPreview.scheduleInfo}
                </div>
                <div>
                  <strong>Wynagrodzenie:</strong> {docPreview.salaryLabel}
                </div>
                <div>
                  <strong>Kanał wypłaty:</strong>{' '}
                  <span className="font-mono text-[10px] break-all">
                    {docPreview.payoutInfo}
                  </span>
                </div>
                <div>
                  <strong>Okres wypowiedzenia:</strong> {docPreview.noticePeriod}
                </div>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-2 flex items-center justify-between text-[10px]">
                <span className="text-slate-500 dark:text-slate-400">
                  Podpis pracownika:
                </span>
                <span className="font-serif italic font-bold text-indigo-700 dark:text-indigo-300">
                  {docPreview.signature}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDocPreview(null)}
              className="w-full rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 py-2 text-xs font-bold cursor-pointer"
            >
              Zamknij dokument
            </button>
          </div>
        </div>
      )}

      {/* Embedded Workplace2DShiftModal for WORK app minigame */}
      {launchingMinigameEmp && (
        <Workplace2DShiftModal
          jobId={launchingMinigameEmp.workplace2dJobId}
          save={save}
          onUpdateSave={onUpdateSave}
          customTitle={`${launchingMinigameEmp.title} · Praca 1 mies.`}
          customEmployer={launchingMinigameEmp.employer}
          basePayPln={launchingMinigameEmp.baseMonthlyNetPln}
          payUnitLabel="za 1 mies."
          scheduleLabel={`${formatShortDatePL(effectiveStartDate)}–${formatShortDatePL(effectiveEndDate)} · ${scheduleSummaryText}`}
          allowCancel={true}
          durationChoiceEnabled={true}
          initialDurationMinutes={selectedDurationMin}
          onAutoBankTransfer={(result, selectedMinutes) => {
            const payoutRes = executeOlxOneMonthWorkPayout(
              latestSaveRef.current,
              launchingMinigameEmp,
              { selectedMinutes, result }
            );
            if (!payoutRes.error) {
              latestSaveRef.current = payoutRes.nextState;
              onUpdateSave(payoutRes.nextState);
              setFeedback({ ok: true, text: payoutRes.message });
            } else {
              setFeedback({ ok: false, text: payoutRes.error });
            }
            return {
              totalPaidPln: payoutRes.totalPaidPln,
              premiaPln: payoutRes.premiaPln,
              dodatkiPln: payoutRes.dodatkiPln,
              loyaltyBonusPct: payoutRes.loyaltyBonusPct,
              loyaltyBonusPln: payoutRes.loyaltyBonusPln,
              completedWorkMinigames: payoutRes.completedWorkMinigames,
              paidInCash: payoutRes.paidInCash,
              error: payoutRes.error,
            };
          }}
          onFinish={() => setLaunchingMinigameEmp(null)}
          onCancel={() => setLaunchingMinigameEmp(null)}
        />
      )}
    </div>
  );
};
