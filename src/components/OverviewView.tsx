import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  Calendar,
  Clock,
  FastForward,
  GraduationCap,
  HeartHandshake,
  Home,
  LogOut,
  MapPin,
  Rewind,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  clampTimeSpeed,
  formatDatePL,
  formatGameTime,
  formatJobScheduleHours,
  formatPLN,
  getEducationOption,
  getExactAge,
  getFamilyRelationOption,
  getFriendsRelationOption,
  getParentsWealthOption,
  JOBS_CATALOG,
} from '../game/catalog';
import {
  getGarageCapacity,
  getHideoutStoredCash,
  getMinRewindDate,
  getNetWorth,
  getPortfolioValue,
  getPropertyValue,
  getRealEstateState,
  getTableCash,
  getTotalBankDebt,
  getTotalCarStashedCash,
  getTotalFamilyDebt,
  performSchoolOrLifeAction,
  rewindDays,
  toggleContinueSchoolAfter18,
} from '../game/engine';
import {
  canReturnToParents,
  getAdulthoodHousingState,
  LIVING_STATUS_LABELS,
  returnToParentsHome,
} from '../game/adulthoodHousing';
import { getNormalizedSchoolSchedule, MAX_DAILY_LESSONS } from '../game/school';
import { getHappinessStageInfo } from '../game/happiness';
import { getAddictionBadgeInfo } from '../game/addiction';
import { getPropertyById } from '../game/realEstate';
import { ActiveTab, SaveGame } from '../game/types';

interface OverviewViewProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onAdvanceTime: (days: number, label: string) => void;
  onRewindTime?: (unit: 'day' | 'month', label: string) => void;
  onNavigate: (tab: ActiveTab) => void;
  onOpenBank?: () => void;
  onOpenRealEstate?: () => void;
  onOpenMoveOutModal?: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  save,
  onUpdateSave,
  onAdvanceTime,
  onRewindTime,
  onNavigate,
  onOpenBank,
  onOpenRealEstate,
  onOpenMoveOutModal,
}) => {
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const canRewindTime = !save.careerEnded && save.currentDate > getMinRewindDate(save);
  const handleRewind = (unit: 'day' | 'month', label: string) => {
    if (!canRewindTime) return;
    if (onRewindTime) {
      onRewindTime(unit, label);
    } else {
      onUpdateSave(rewindDays(save, unit, label));
    }
  };

  const age = getExactAge(save.birthDate, save.currentDate);
  const isAdult = age.years >= 18;
  const portfolioVal = getPortfolioValue(save);
  const propertyVal = getPropertyValue(save);
  const totalDebt = getTotalBankDebt(save) + getTotalFamilyDebt(save);
  const netWorth = getNetWorth(save);
  const activeJob = JOBS_CATALOG.find((j) => j.id === save.currentJobId);
  const eduOpt = getEducationOption(save.startPreferences?.education);
  const famOpt = getFamilyRelationOption(save.startPreferences?.familyRelation);
  const wealthOpt = getParentsWealthOption(save.startPreferences?.parentsWealth);
  const friendsOpt = getFriendsRelationOption(save.startPreferences?.friendsRelation);
  const realEstate = getRealEstateState(save);
  const ah = getAdulthoodHousingState(save);
  const activeProperty = getPropertyById(ah.activeRentalPropertyId || realEstate.propertyId);
  const garageCapacity = getGarageCapacity(save);
  const returnCheck = canReturnToParents(save);
  const monthlyHousingCost =
    ah.livingStatus === 'parents' || ah.livingStatus === 'homeless'
      ? 0
      : ah.livingStatus === 'owned'
        ? activeProperty.utilitiesMonthly
        : activeProperty.rentMonthly;

  const runAction = (action: 'study' | 'course' | 'rest' | 'chores') => {
    const res = performSchoolOrLifeAction(save, action);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ type: 'ok', text: res.message });
  };

  const handleToggleSchoolAfter18 = (enroll: boolean) => {
    const res = toggleContinueSchoolAfter18(save, enroll);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ type: 'ok', text: res.message });
  };

  const handleReturnToParents = () => {
    const res = returnToParentsHome(save);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.message });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ type: 'ok', text: res.message });
  };

  const schoolSched = getNormalizedSchoolSchedule(save);

  const moodInfo = getHappinessStageInfo(save.happiness, save.substances, save.arousalLevel);
  const anxietyVal = Math.round(typeof save.anxietyLevel === 'number' ? save.anxietyLevel : 0);
  const statRows = [
    { label: 'Energia', value: save.energy, max: 100, color: save.energy < 25 ? 'bg-red-600' : 'bg-emerald-600', unit: '/ 100' },
    {
      label: `Szczęście · ${moodInfo.emoji} ${moodInfo.displayLabel}`,
      value: moodInfo.value,
      max: 100,
      color: moodInfo.barClass,
      unit: '/ 100',
    },
    { label: 'Stres', value: save.stress, max: 100, color: save.stress > 75 ? 'bg-red-600' : save.stress > 45 ? 'bg-amber-500' : 'bg-slate-700', unit: '/ 100' },
    { label: 'Lęki', value: anxietyVal, max: 100, color: anxietyVal >= 60 ? 'bg-rose-600' : anxietyVal >= 25 ? 'bg-violet-500' : 'bg-slate-500', unit: '/ 100' },
    { label: 'Wiedza', value: save.knowledge, max: 100, color: 'bg-slate-900', unit: '/ 100' },
    { label: 'Zaufanie rodziców', value: save.trust, max: 100, color: save.trust < 35 ? 'bg-red-600' : 'bg-emerald-600', unit: '/ 100' },
  ];

  return (
    <div className="space-y-8">
      {/* Primary Financial & Life Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Saldo w Banku</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('live')}
                className="text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
              >
                NBP / Bankomaty
              </button>
              {onOpenBank && (
                <button
                  type="button"
                  onClick={onOpenBank}
                  className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  Bank
                </button>
              )}
            </div>
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatPLN(typeof save.bankBalance === 'number' ? save.bankBalance : save.balance)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Portfel: {formatPLN(save.cashBalance ?? 0)} · Dom: {formatPLN(monthlyHousingCost)}/m.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Majątek netto</p>
          <p className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${netWorth >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
            {formatPLN(netWorth)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {propertyVal > 0
              ? `Nieruch.: ${formatPLN(propertyVal)} · Pod łóżkiem: ${formatPLN(save.underBedCash || 0)}${getTableCash(save) > 0 ? ` · Na stole: ${formatPLN(getTableCash(save))}` : ''}${getTotalCarStashedCash(save) > 0 ? ` · W autach: ${formatPLN(getTotalCarStashedCash(save))}` : ''}${getHideoutStoredCash(save) > 0 ? ` · W dziupli: ${formatPLN(getHideoutStoredCash(save))}` : ''} · Długi: ${formatPLN(totalDebt)}`
              : `Giełda: ${formatPLN(portfolioVal)} · Pod łóżkiem: ${formatPLN(save.underBedCash || 0)}${getTableCash(save) > 0 ? ` · Na stole: ${formatPLN(getTableCash(save))}` : ''}${getTotalCarStashedCash(save) > 0 ? ` · W autach: ${formatPLN(getTotalCarStashedCash(save))}` : ''}${getHideoutStoredCash(save) > 0 ? ` · W dziupli: ${formatPLN(getHideoutStoredCash(save))}` : ''} · Długi: ${formatPLN(totalDebt)}`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Wiek i kalendarz</p>
          <p className="mt-2 font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {age.years} lat, {age.months} mies.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isAdult ? 'Pełnoletni · Wszystkie funkcje 18+ aktywne' : `Do 18. urodzin: ${age.daysUntil18} dni`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Edukacja / Praca</p>
          <p className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
            {save.schoolEnrollmentPending
              ? 'Po 8. klasie · wybierz szkołę'
              : save.inSchool
                ? save.schoolTypeId === 'primary'
                  ? `Szkoła Podstawowa (${save.schoolYear}/8 kl.)`
                  : save.secondarySchoolProgramName
                    ? `${save.secondarySchoolProgramName} (${save.schoolYear}/${save.secondarySchoolDurationYears ?? 4} kl.)`
                    : `${eduOpt.shortLabel} (${save.schoolYear}. kl.)`
                : activeJob
                  ? activeJob.title
                  : `${eduOpt.shortLabel} · Bez pracy`}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
            {save.schoolEnrollmentPending
              ? 'Podejdź do Szkoły na mapie Na żywo'
              : activeJob
                ? `${formatJobScheduleHours(activeJob)} (${activeJob.shiftHours}h · ${activeJob.workDaysLabel})`
                : save.inSchool
                  ? `Średnia ocen: ${save.grades.toFixed(2)} / 6.00${
                      save.parentCarPromise?.offered && save.parentCarPromise.status === 'active'
                        ? ` · Cel na auto: ${save.parentCarPromise.requiredGrades.toFixed(2)}`
                        : ''
                    }`
                  : `Scoring BIK: ${save.creditScore} / 850 pkt`}
          </p>
        </div>
      </div>

      {/* Time Skip Control Center */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Symulacja upływu czasu</p>
            <h2 className="mt-0.5 font-display text-xl font-semibold text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2">
                <Calendar className="w-5 h-5 text-slate-700 dark:text-slate-300" />
                {formatDatePL(save.currentDate)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                <Clock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                {formatGameTime(save.currentTimeMinutes)}
                <span
                  className={`ml-1 text-xs ${
                    clampTimeSpeed(save.timeSpeed) >= 6
                      ? 'text-amber-600 dark:text-amber-400'
                      : clampTimeSpeed(save.timeSpeed) >= 2
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {clampTimeSpeed(save.timeSpeed)}x
                </span>
              </span>
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Przeskakiwanie czasu aktualizuje kursy giełdowe, koszty życia, utrzymanie aut, raty kredytów oraz odświeża ogłoszenia OLX.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!canRewindTime}
              onClick={() => handleRewind('month', 'Cofnięcie czasu: -1 miesiąc')}
              title="Cofnij datę w grze o 1 miesiąc"
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/90 dark:bg-amber-950/40 px-3.5 py-2.5 text-sm font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Rewind className="w-4 h-4" />
              -1 miesiąc
            </button>
            <button
              type="button"
              disabled={!canRewindTime}
              onClick={() => handleRewind('day', 'Cofnięcie czasu: -1 dzień')}
              title="Cofnij datę w grze o 1 dzień"
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/90 dark:bg-amber-950/40 px-3.5 py-2.5 text-sm font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Rewind className="w-4 h-4" />
              -1 dzień
            </button>
            <button
              type="button"
              onClick={() => onAdvanceTime(1, 'Przeskok czasu: +1 dzień')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FastForward className="w-4 h-4" />
              +1 dzień
            </button>
            <button
              type="button"
              onClick={() => onAdvanceTime(7, 'Przeskok czasu: +7 dni')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FastForward className="w-4 h-4" />
              +7 dni
            </button>
            <button
              type="button"
              onClick={() => onAdvanceTime(30, 'Przeskok czasu: +1 miesiąc')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2.5 text-sm font-medium text-white dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FastForward className="w-4 h-4" />
              +1 miesiąc
            </button>
            <button
              type="button"
              onClick={() => onAdvanceTime(365, 'Przeskok czasu: +1 rok')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/70 dark:border-indigo-500/60 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FastForward className="w-4 h-4" />
              +1 rok
            </button>
          </div>
        </div>

        {/* Last Skip Summary */}
        {save.lastSummary && (
          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-800 dark:text-slate-200">
                Podsumowanie: {save.lastSummary.reasonLabel} ({formatDatePL(save.lastSummary.fromDate)} → {formatDatePL(save.lastSummary.toDate)})
              </span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  save.lastSummary.netCashChange >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                }`}
              >
                Bilans okresu: {formatPLN(save.lastSummary.netCashChange, true)}
              </span>
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-xs text-slate-600 dark:text-slate-400">
              {save.lastSummary.highlights.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-slate-400 select-none">—</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
              : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Main 2-column grid: Daily/School Actions + Character Stats & Feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Actions & Development */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {save.inSchool ? 'Szkoła i codzienność ucznia' : 'Rozwój osobisty i regeneracja'}
              </p>
              <h2 className="mt-0.5 font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                Aktywności dnia
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => runAction('study')}
                className="text-left rounded-lg border border-slate-200 dark:border-slate-800 p-4 hover:border-slate-400 dark:hover:border-slate-600 hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm text-slate-900 dark:text-slate-100">Nauka do sprawdzianu</span>
                  <BookOpen className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Podnosi Wiedzę (+4), średnią ocen (+0.22) i zaufanie (+2). Koszt: -18 Energii, +9 Stresu.
                </p>
              </button>

              <button
                type="button"
                onClick={() => runAction('course')}
                className="text-left rounded-lg border border-slate-200 dark:border-slate-800 p-4 hover:border-slate-400 dark:hover:border-slate-600 hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm text-slate-900 dark:text-slate-100">Korepetycje / Kurs online</span>
                  <GraduationCap className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Szybki rozwój: +8 Wiedzy, +0.35 oceny, +3 Zaufania. Koszt: 90,00 zł i -12 Energii.
                </p>
              </button>

              <button
                type="button"
                onClick={() => runAction('rest')}
                className="text-left rounded-lg border border-slate-200 dark:border-slate-800 p-4 hover:border-slate-400 dark:hover:border-slate-600 hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm text-slate-900 dark:text-slate-100">Odpoczynek i regeneracja</span>
                  <Sparkles className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Odzyskaj siły przed pracą lub nauką: +28 Energii i -22 Stresu. Bez opłat.
                </p>
              </button>

              <button
                type="button"
                onClick={() => runAction('chores')}
                className="text-left rounded-lg border border-slate-200 dark:border-slate-800 p-4 hover:border-slate-400 dark:hover:border-slate-600 hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm text-slate-900 dark:text-slate-100">Pomoc w obowiązkach domowych</span>
                  <HeartHandshake className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Buduje relacje z rodziną: +6 Zaufania rodziców, +25,00 zł gotówki do portfela, -10 Energii.
                </p>
              </button>
            </div>

            {/* Kampus Szkolny & Kontynuacja Szkoły po 18-tce */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                    Kampus Szkolny · Aleja Parkowa (Wschód)
                  </span>
                  <span className="font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
                    {save.inSchool
                      ? `Aktywna nauka (${schoolSched.completedLessonIds.length}/${MAX_DAILY_LESSONS} lekcji dziś)`
                      : 'Poza szkołą'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Duży budynek szkoły z parkingiem, znajomymi, interaktywnymi klasami i harmonogramem do 5 lekcji po 45 min (możesz pominąć 1 lekcję dziennie).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {isAdult && (
                  <button
                    type="button"
                    onClick={() => handleToggleSchoolAfter18(!save.inSchool)}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      save.inSchool
                        ? 'border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {save.inSchool ? 'Zakończ naukę (18+)' : 'Kontynuuj szkołę (18+)'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('live')}
                  className="rounded-lg bg-slate-900 dark:bg-slate-100 px-3 py-2 text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90 whitespace-nowrap cursor-pointer"
                >
                  Jedź do Szkoły
                </button>
              </div>
            </div>
          </div>

          {/* Adult Housing Selector (18+) or Age Gate Overview */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Status mieszkaniowy i odblokowania wiekowe</p>
                <h2 className="mt-0.5 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {isAdult ? 'Sytuacja mieszkaniowa (18+)' : 'Co odblokujesz w wieku 18 lat?'}
                </h2>
              </div>
              <Home className="w-5 h-5 text-slate-400" />
            </div>

            {isAdult ? (
              <div className="space-y-3">
                <div
                  className={`rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                    ah.livingStatus === 'homeless'
                      ? 'border-amber-400 bg-amber-50/75 dark:border-amber-700/80 dark:bg-amber-950/35'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {ah.livingStatus === 'homeless' ? (
                        <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      ) : (
                        <MapPin className="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400" />
                      )}
                      <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                        {LIVING_STATUS_LABELS[ah.livingStatus]}
                      </span>
                      {realEstate.evictionWarnings > 0 && ah.livingStatus === 'rented' && (
                        <span className="text-xs font-bold text-red-600 dark:text-red-400">
                          · Ostrzeżenie przed eksmisją ({realEstate.evictionWarnings}/2)
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      Adres: <strong className="font-medium">{ah.currentAddress}</strong>
                      {(ah.livingStatus === 'rented' || ah.livingStatus === 'owned') && (
                        <span className="text-slate-500 dark:text-slate-400">
                          {' '}· {activeProperty.shortName} ({activeProperty.district})
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                      {ah.livingStatus === 'parents'
                        ? 'Czynsz: 0,00 zł/mies. (darmowe mieszkanie w domu rodzinnym)'
                        : ah.livingStatus === 'homeless'
                          ? 'Koszt lokalu: 0,00 zł/mies. · Brak dostępu do domu (nocleg w aucie lub hotelu)'
                          : ah.livingStatus === 'owned'
                            ? `Media: ${formatPLN(activeProperty.utilitiesMonthly)}/mies. (0 zł czynszu)`
                            : `Czynsz najmu: ${formatPLN(monthlyHousingCost)}/mies.`}
                      {' · '}Garaż: {(save.ownedCars || []).length}/{garageCapacity} aut
                    </p>
                    {ah.livingStatus !== 'parents' && ah.livingStatus !== 'homeless' && !ah.kickedOutByParents && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Dom Rodziców (ul. Słoneczna 12) nadal stoi na mapie — możesz ich odwiedzać w „Na żywo”.
                      </p>
                    )}
                    {ah.kickedOutByParents && ah.livingStatus !== 'parents' && (
                      <p className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                        Rodzice wyrzucili Cię z domu — powrót możliwy po odbudowaniu zaufania do min. {returnCheck.requiredTrust}% (obecnie {Math.round(save.trust)}%).
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('live')}
                    className="rounded-lg bg-slate-900 dark:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {ah.livingStatus === 'homeless' ? 'Wejdź do „Na żywo”' : 'Zobacz dom w „Na żywo”'}
                  </button>
                </div>

                {/* Contextual adult housing actions */}
                <div className="flex flex-wrap gap-2.5">
                  {ah.livingStatus === 'parents' && onOpenMoveOutModal && (
                    <button
                      type="button"
                      onClick={onOpenMoveOutModal}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-900 bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      Wyprowadź się na swoje
                    </button>
                  )}

                  {onOpenRealEstate && (
                    <button
                      type="button"
                      onClick={onOpenRealEstate}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                        ah.livingStatus === 'homeless'
                          ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                          : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Building2 className="w-4 h-4" />
                      {ah.livingStatus === 'homeless'
                        ? 'Wynajmij lub kup mieszkanie (Domy.pl)'
                        : 'Przeglądaj oferty mieszkań i hoteli (Domy.pl)'}
                    </button>
                  )}

                  {ah.livingStatus !== 'parents' && (
                    <button
                      type="button"
                      onClick={handleReturnToParents}
                      disabled={!returnCheck.allowed}
                      title={returnCheck.reason || 'Wróć do domu rodzinnego'}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition ${
                        returnCheck.allowed
                          ? 'border-emerald-600/40 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-900/50 cursor-pointer'
                          : 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <RotateCcw className="w-4 h-4" />
                      {returnCheck.allowed
                        ? 'Wróć do domu rodziców (0 zł)'
                        : `Powrót do rodziców (wymagane ${returnCheck.requiredTrust}% zaufania)`}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
                <p>
                  Obecnie masz <strong className="text-slate-900 dark:text-slate-100">{age.years} lat</strong>. Pełnoetatowa praca, kredyty bankowe, zakupy aut z salonu i OLX, kryptowaluty, akcje wysokiego ryzyka oraz Kasyno odblokują się w dniu Twoich 18. urodzin (za <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">{age.daysUntil18} dni</span>).
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('garage')}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Oglądaj Salony Aut 3D
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('work')}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Sprawdź prace dorywcze
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('trading')}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Otwórz Konto Junior (ETF)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Character Stats & Recent Life Events */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">Statystyki postaci</h2>
            <div className="space-y-3.5">
              {statRows.map((row) => (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{row.label}</span>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {row.value} <span className="text-slate-400">{row.unit}</span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${row.color}`}
                      style={{ width: `${Math.max(2, Math.min(100, row.value))}%` }}
                    />
                  </div>
                </div>
              ))}

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">Średnia ocen szkolnych</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {save.grades.toFixed(2)} / 6.00
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">Wiarygodność BIK {isAdult ? '(aktywna)' : '(aktywna od 18 r.ż.)'}</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {save.creditScore} / 850 pkt
                </span>
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 dark:text-slate-400">Wykształcenie</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 text-right">{eduOpt.label}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 dark:text-slate-400">Relacje rodzinne</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 text-right">{famOpt.shortLabel}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 dark:text-slate-400">Status majątkowy rodziców</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 text-right">{wealthOpt.shortLabel}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 dark:text-slate-400">Relacje ze znajomymi</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 text-right">{friendsOpt.shortLabel}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Addiction Bar & Tip Card */}
          {(() => {
            const addInfo = getAddictionBadgeInfo(save);
            return (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <span>{addInfo.emoji}</span>
                    <span>Poziom uzależnienia: {addInfo.shortLabel}</span>
                  </span>
                  <span className={`font-mono font-bold tabular-nums ${addInfo.textClass}`}>
                    {addInfo.level}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${addInfo.barClass}`}
                    style={{ width: `${Math.max(addInfo.isAddicted ? 4 : 2, addInfo.level)}%` }}
                  />
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1">
                  <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <span>💡</span>
                    <span>{addInfo.hintTitle}</span>
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    {addInfo.hintText}
                  </p>
                  {addInfo.topSources.length > 0 && (
                    <div className="pt-2 flex flex-wrap gap-1.5">
                      {addInfo.topSources.map((src) => (
                        <span
                          key={src.key}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 py-0.5 text-[10px] text-slate-700 dark:text-slate-300 font-medium"
                        >
                          <span>{src.icon}</span>
                          <span>{src.label}:</span>
                          <strong className="font-mono">{src.points} pkt</strong>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">Dziennik wydarzeń</h2>
            {save.events.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">Brak zarejestrowanych wydarzeń życiowych.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto pr-1">
                {save.events.slice(0, 12).map((ev) => (
                  <div key={ev.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          ev.tone === 'positive'
                            ? 'text-emerald-800 dark:text-emerald-400'
                            : ev.tone === 'negative'
                              ? 'text-red-700 dark:text-red-400'
                              : ev.tone === 'warning'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {ev.title}
                      </span>
                      <span className="font-mono text-slate-400 tabular-nums shrink-0">{ev.date}</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{ev.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
