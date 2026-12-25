import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Briefcase,
  Clock,
  Gamepad2,
  Gavel,
  Hammer,
  KeyRound,
  Landmark,
  Lock,
  MapPin,
  Radio,
  RefreshCw,
  Search,
  ShieldAlert,
  Siren,
  TrendingUp,
  Wifi,
} from 'lucide-react';
import {
  addMonthsISO,
  formatDatePL,
  formatGameTime,
  formatJobScheduleHours,
  formatPLN,
  getExactAge,
  getMonthEndISO,
  getPolishDayShortName,
  isJobWorkDay,
  JOBS_CATALOG,
} from '../game/catalog';
import {
  buyTheftSuitcase,
  calculateJobPayroll,
  canSuitcaseStealCar,
  executeScheduledWorkShift,
  formatLegalRemainingTime,
  generateRelayTheftTargets,
  getCriminalConvictionCount,
  getDuiMediaJobPenalty,
  getHideoutState,
  getHideoutTotalCapacity,
  getLegalState,
  getPlayerRelaySuitcaseTier,
  getSchoolFriendCarCrewState,
  getTheftSuitcaseSpec,
  hasCriminalConviction,
  hireForJob,
  isPlayerInPrison,
  performWorkMonth,
  quitCurrentJob,
  RelaySuitcaseTier,
  RelayTheftTarget,
  resolveRelayTheftBusted,
  resolveRelayTheftSuccess,
  THEFT_SUITCASE_CATALOG,
} from '../game/engine';
import { JobOffer, SaveGame } from '../game/types';
import { PhoneTransportMissionsPanel } from './phone/PhoneTransportMissionsPanel';
import {
  completeZabkaShift,
  generateInPostAvailableParcels,
  getInteractiveJobsState,
  getZabkaCurrentShiftPay,
  INPOST_MAX_PARCEL_PAY_PLN,
  INPOST_MIN_PARCEL_PAY_PLN,
  startInPostParcelRoute,
  ZABKA_REGULAR_SHIFT_PAY_PLN,
  ZABKA_TRIAL_SHIFT_PAY_PLN,
  ZABKA_TRIAL_SHIFTS_REQUIRED,
} from '../game/interactiveJobs';
import {
  evaluateJobShiftOutcome,
  getJobRankInfo,
  isJobBlockedByFiring,
  MAX_JOB_WARNINGS,
  requestJobPromotion,
} from '../game/jobCareerSystem';
import {
  calculateMonthlyWorkExpenses,
  evaluateJobHiring,
  getPlayerEducationProfile,
  getPlayerExperienceProfile,
  JobHiringEvaluation,
} from '../game/jobHiringAndExpenses';
import { Workplace2DResult } from '../game/workplace2dBlueprints';
import { Car2DThumbnail } from './Car2DViewer';
import { CareerHistoryPanel } from './CareerHistoryPanel';
import { EmployerOvertimePanel } from './EmployerOvertimePanel';
import { RelayTheftMinigameModal } from './RelayTheftMinigameModal';
import { Workplace2DShiftModal } from './Workplace2DShiftModal';

interface WorkViewProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
}

type ActiveWork2DLaunch =
  | { kind: 'month'; job: JobOffer }
  | { kind: 'daily_shift'; job: JobOffer }
  | { kind: 'zabka' }
  | { kind: 'inpost' };

export const WorkView: React.FC<WorkViewProps> = ({ save, onUpdateSave }) => {
  const [selectedCategory, setSelectedCategory] = useState<
    'all' | 'dorywcza' | 'etat' | 'illegal_walizka' | 'career_history'
  >('all');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [scoutSeed, setScoutSeed] = useState<number>(0);
  const [activeHeistTarget, setActiveHeistTarget] = useState<RelayTheftTarget | null>(null);
  const [suitcasePayMethod, setSuitcasePayMethod] = useState<'bank' | 'cash'>('bank');
  const [active2DWork, setActive2DWork] = useState<ActiveWork2DLaunch | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState<string>('all');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const age = getExactAge(save.birthDate, save.currentDate);
  const nextMonthDate = addMonthsISO(save.currentDate, 1);
  const legalState = getLegalState(save);
  const inPrison = isPlayerInPrison(save);
  const prisonSentence = legalState.prisonSentence;
  const hasConviction = hasCriminalConviction(save);
  const convictionCount = getCriminalConvictionCount(save);
  const mediaPenalty = getDuiMediaJobPenalty(save);
  const ownedSuitcaseTier = getPlayerRelaySuitcaseTier(save);
  const ownedSuitcaseSpec = getTheftSuitcaseSpec(ownedSuitcaseTier);

  const educationProfile = useMemo(() => getPlayerEducationProfile(save), [save.schoolDiplomas, save.graduatedHighSchool, save.inSchool, save.knowledge]);
  const experienceProfile = useMemo(
    () => getPlayerExperienceProfile(save),
    [save.monthsWorkedTotal, save.completedWorkMinigames, save.careerHistory, save.interactiveJobs]
  );

  const sectorOptions = useMemo(() => {
    const set = new Set<string>();
    JOBS_CATALOG.forEach((j) => {
      if (j.sector) set.add(j.sector);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pl'));
  }, []);

  const etatJobs = useMemo(() => JOBS_CATALOG.filter((j) => j.category === 'etat'), []);
  const casualJobs = useMemo(() => JOBS_CATALOG.filter((j) => j.category === 'dorywcza'), []);

  const relayTargets = useMemo(
    () => generateRelayTheftTargets(save, scoutSeed),
    [save.currentDate, ownedSuitcaseTier, save.knowledge, scoutSeed]
  );

  const checkEligibility = (
    job: JobOffer
  ): { ok: boolean; blockedByRecord?: boolean; reason?: string; hiring: JobHiringEvaluation } => {
    const hiring = evaluateJobHiring(save, job);
    const firedInfo = isJobBlockedByFiring(save, job.id);
    if (firedInfo.blocked) {
      return {
        ok: false,
        reason: `🚪 Zwolniono Cię dyscyplinarnie (${firedInfo.reason}) — powrót możliwy po ${firedInfo.untilDate}.`,
        hiring,
      };
    }
    if (job.category === 'etat' && hasConviction) {
      return {
        ok: false,
        blockedByRecord: true,
        reason:
          '🚫 Brak zaświadczenia o niekaralności — figurujesz w rejestrze „Sprawdź swoje wyroki” (mObywatel). Nie możesz pracować na etacie.',
        hiring,
      };
    }
    if (job.category === 'etat' && mediaPenalty.hasScandal) {
      if (job.grossMonthly >= mediaPenalty.blockedGrossThreshold) {
        return {
          ok: false,
          blockedByRecord: true,
          reason: `📰 Artykuł w „Newsy” (jazda po alkoholu) obniżył reputację — brak dostępu do wysokopłatnych etatów (≥ ${formatPLN(mediaPenalty.blockedGrossThreshold)} brutto).`,
          hiring,
        };
      }
      const reqWithScandal = Math.min(100, job.minKnowledge + mediaPenalty.extraKnowledgeRequired);
      if (save.knowledge < reqWithScandal) {
        return {
          ok: false,
          reason: `📰 Obniżona reputacja po artykule w „Newsy” — wymagana Wiedza: ${reqWithScandal} pkt (masz ${save.knowledge})`,
          hiring,
        };
      }
    }
    if (inPrison) return { ok: false, reason: 'Odbywasz karę w więzieniu (SKAZANY)', hiring };
    if (age.years < job.minAge) return { ok: false, reason: `Wymagany wiek: ${job.minAge}+ lat`, hiring };
    if (job.minCreditScore && save.creditScore < job.minCreditScore) {
      return {
        ok: false,
        reason: `Wymagany BIK: ${job.minCreditScore} pkt (masz ${save.creditScore})`,
        hiring,
      };
    }
    if (!hiring.canApply || !hiring.willBeHired) {
      return {
        ok: false,
        reason: hiring.summaryHint,
        hiring,
      };
    }
    return { ok: true, hiring };
  };

  const matchesFilters = (job: JobOffer): boolean => {
    if (sectorFilter !== 'all' && (job.sector || 'Inne') !== sectorFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const hay = `${job.title} ${job.employer} ${job.sector || ''} ${job.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (onlyAvailable && !checkEligibility(job).ok) return false;
    return true;
  };

  const filteredEtatJobs = etatJobs.filter(matchesFilters);
  const filteredCasualJobs = casualJobs.filter(matchesFilters);

  const handleHireClick = (job: JobOffer) => {
    const res = hireForJob(save, job.id);
    if (res.error) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) {
      setNotice({ type: 'ok', text: res.message });
    }
  };

  const handleQuitClick = () => {
    const res = quitCurrentJob(save);
    onUpdateSave(res.nextState);
    setNotice({ type: 'ok', text: res.message });
  };

  const handleWorkClick = (job: JobOffer) => {
    const elig = checkEligibility(job);
    if (!elig.ok) {
      setNotice({ type: 'err', text: elig.reason || 'Nie spełniasz wymagań na to stanowisko.' });
      return;
    }
    setActive2DWork({ kind: 'month', job });
  };

  const handleFinish2DWork = (result: Workplace2DResult) => {
    if (!active2DWork) return;

    if (active2DWork.kind === 'month') {
      const { job } = active2DWork;
      const earnedTasks = result.quickSkipped ? 0 : Math.max(0, Math.floor(result.tasksCompleted || 0));
      const nextCompletedMinigames = Math.max(0, Math.floor(save.completedWorkMinigames ?? 0)) + earnedTasks;
      const res = performWorkMonth(save, job.id, undefined, {
        bonusPct: result.bonusPct,
        maxBonusPct: Math.max(25, Math.min(250, result.bonusPct + 5)),
        knowledgeBonus: result.knowledgeBonus,
        stressReliefPct: result.stressReliefPct,
        played2D: result.played2D,
      });
      if (res.error) {
        setNotice({ type: 'err', text: res.error });
        setActive2DWork(null);
        return;
      }
      const outcome = evaluateJobShiftOutcome(res.nextState, {
        jobId: job.id,
        jobTitle: job.title,
        employer: job.employer,
        category: job.category,
        grade: result.grade,
        bonusPct: result.bonusPct,
        isMonth: true,
      });
      onUpdateSave({
        ...outcome.nextState,
        completedWorkMinigames: nextCompletedMinigames,
      });
      const fallbackPayroll = calculateJobPayroll(save, job);
      const paid = res.finalNetPay ?? fallbackPayroll.netPay;
      const bonusPart =
        res.bonusPln && res.bonusPln > 0 ? ` (w tym premia 2D +${formatPLN(res.bonusPln)})` : '';
      const underTablePart =
        res.underTableCashPln && res.underTableCashPln > 0
          ? ` · 💵 „Pod stołem”: +${formatPLN(res.underTableCashPln)} gotówką`
          : '';
      const expensePart =
        res.monthlyExpenses && res.monthlyExpenses.totalPln > 0
          ? ` · 🧾 Drobne wydatki: -${formatPLN(res.monthlyExpenses.totalPln)} (${res.monthlyExpenses.items
              .map((i) => `${i.icon} ${i.amountPln} zł`)
              .join(', ')})`
          : '';
      const alertSuffix = outcome.alertText ? ` · ${outcome.alertText}` : '';
      setNotice({
        type: outcome.fired || outcome.warningAdded ? 'err' : 'ok',
        text: `Przepracowano 1 miesiąc jako „${job.title}” (${formatDatePL(save.currentDate)} → ${formatDatePL(res.nextState.currentDate)}). Wypłata netto: +${formatPLN(paid)}${bonusPart} (${
          job.category === 'dorywcza' ? 'gotówką do portfela' : 'przelewem na konto bankowe'
        })${underTablePart}${expensePart}.${alertSuffix}`,
      });
      setActive2DWork(null);
      return;
    }

    const earnedShiftMinigames = result.quickSkipped
      ? 0
      : Math.max(0, Math.floor(result.tasksCompleted || 0));
    const nextCompletedMinigames =
      Math.max(0, Math.floor(save.completedWorkMinigames ?? 0)) + earnedShiftMinigames;

    if (active2DWork.kind === 'daily_shift') {
      const { job } = active2DWork;
      const { nextState, shiftEvent } = executeScheduledWorkShift(save, job, {
        bonusPct: result.bonusPct,
        knowledgeBonus: result.knowledgeBonus,
        stressReliefPct: result.stressReliefPct,
        played2D: result.played2D,
      });
      const outcome = evaluateJobShiftOutcome(nextState, {
        jobId: job.id,
        jobTitle: job.title,
        employer: job.employer,
        category: job.category,
        grade: result.grade,
        bonusPct: result.bonusPct,
        isMonth: false,
      });
      onUpdateSave({
        ...outcome.nextState,
        completedWorkMinigames: nextCompletedMinigames,
      });
      const alertSuffix = outcome.alertText ? ` · ${outcome.alertText}` : '';
      setNotice({
        type: outcome.fired || outcome.warningAdded ? 'err' : 'ok',
        text: `Zmiana 2D w „${job.title}” zakończona (ocena ${result.grade === 'SKIP' ? 'STD' : result.grade})! Naliczono +${formatPLN(shiftEvent.payNet)} do wypłaty miesięcznej${
          shiftEvent.monthEndPayoutSent > 0
            ? ` — koniec miesiąca, wysłano wypłatę +${formatPLN(shiftEvent.monthEndPayoutSent)}!`
            : '.'
        }${alertSuffix}`,
      });
      setActive2DWork(null);
      return;
    }

    if (active2DWork.kind === 'zabka') {
      const res = completeZabkaShift(save, {
        storeId: zabkaStatus.storeId || 'zabka_centrum',
        storeName: zabkaStatus.storeName || 'Żabka',
        shiftType: 'day',
        payoutMethod: 'bank',
        bonusPct: result.bonusPct,
        knowledgeBonus: result.knowledgeBonus,
        stressReliefPct: result.stressReliefPct,
        played2D: result.played2D,
      });
      const outcome = evaluateJobShiftOutcome(res.nextState, {
        jobId: 'zabka_2d',
        jobTitle: 'Żabka',
        employer: zabkaStatus.storeName || 'Żabka Polska',
        category: 'dorywcza',
        grade: result.grade,
        bonusPct: result.bonusPct,
      });
      onUpdateSave({
        ...outcome.nextState,
        completedWorkMinigames: nextCompletedMinigames,
      });
      setNotice({
        type: outcome.fired || outcome.warningAdded ? 'err' : 'ok',
        text: `${res.message}${outcome.alertText ? ` · ${outcome.alertText}` : ''}`,
      });
      setActive2DWork(null);
      return;
    }

    if (active2DWork.kind === 'inpost') {
      const fresh = generateInPostAvailableParcels(Date.now()).filter((p) => p.zoneTag === 'Miasto').slice(0, 5);
      const res = startInPostParcelRoute(save, fresh, {
        bonusPct: result.bonusPct,
        knowledgeBonus: result.knowledgeBonus,
        played2D: result.played2D,
      });
      const outcome = evaluateJobShiftOutcome(res.nextState, {
        jobId: 'inpost_2d',
        jobTitle: 'Kurier InPost',
        employer: 'InPost Paczkomaty',
        category: 'dorywcza',
        grade: result.grade,
        bonusPct: result.bonusPct,
      });
      onUpdateSave({
        ...outcome.nextState,
        completedWorkMinigames: nextCompletedMinigames,
      });
      setNotice({
        type: outcome.fired || outcome.warningAdded ? 'err' : 'ok',
        text: `${res.message}${outcome.alertText ? ` · ${outcome.alertText}` : ''}`,
      });
      setActive2DWork(null);
    }
  };

  const handleBuySuitcase = (tier: Exclude<RelaySuitcaseTier, 'none'>) => {
    const res = buyTheftSuitcase(save, tier, suitcasePayMethod);
    if (res.error) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) {
      setNotice({ type: 'ok', text: res.message });
    }
  };

  const handleStartHeist = (target: RelayTheftTarget) => {
    if (inPrison) {
      setNotice({
        type: 'err',
        text: 'Odbywasz karę w więzieniu (SKAZANY) — akcje w terenie są zablokowane do wyjścia na wolność.',
      });
      return;
    }
    if (!canSuitcaseStealCar(ownedSuitcaseTier, target.marketValuePln)) {
      const reqSpec = getTheftSuitcaseSpec(target.requiredSuitcaseTier);
      setNotice({
        type: 'err',
        text: `Brak odpowiedniej walizki kradzieżowej! Ten samochód wymaga zakupu: ${reqSpec?.name ?? 'walizki kradzieżowej'} (${formatPLN(reqSpec?.price ?? 10000)}).`,
      });
      return;
    }
    if (save.energy < 18) {
      setNotice({
        type: 'err',
        text: 'Za mało Energii na nocną akcję (< 18). Odpocznij przed wyjściem w teren.',
      });
      return;
    }
    setActiveHeistTarget(target);
  };

  const handleHeistSuccess = (
    mode: 'sell_chop_shop' | 'keep_in_garage' | 'store_in_hideout' | 'school_friend_hideout'
  ) => {
    if (!activeHeistTarget) return;
    const res = resolveRelayTheftSuccess(save, activeHeistTarget, mode);
    if (res.error) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ type: 'ok', text: res.message });
    setActiveHeistTarget(null);
    setScoutSeed((s) => s + 1);
  };

  const handleHeistBusted = (choice: 'pay_hefty_fine' | 'serve_prison') => {
    if (!activeHeistTarget) return;
    const res = resolveRelayTheftBusted(save, activeHeistTarget, choice);
    onUpdateSave(res.nextState);
    setNotice({ type: 'err', text: res.message });
    setActiveHeistTarget(null);
    setScoutSeed((s) => s + 1);
  };

  const currentJob = JOBS_CATALOG.find((j) => j.id === save.currentJobId);

  const tierBadgeStyle: Record<1 | 2 | 3 | 4 | 5, string> = {
    1: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
    2: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30',
    3: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
    4: 'bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/30',
    5: 'bg-rose-500/20 text-rose-600 dark:text-rose-300 border-rose-500/40',
  };

  const interactiveJobs = getInteractiveJobsState(save);
  const zabkaStatus = interactiveJobs.zabka;
  const zabkaPay = getZabkaCurrentShiftPay(zabkaStatus);
  const inpostStatus = interactiveJobs.inpost;
  const inpostActiveCount = inpostStatus.activeParcels.length;
  const inpostDeliveredCount = inpostStatus.activeParcels.filter((p) => p.delivered).length;

  const handleRequestPromotion = (job: Pick<JobOffer, 'id' | 'title' | 'employer' | 'category'>) => {
    const res = requestJobPromotion(save, job);
    onUpdateSave(res.nextSave);
    setNotice({ type: res.ok ? 'ok' : 'err', text: res.message });
  };

  const renderCareerProgressBar = (
    jobMeta: Pick<JobOffer, 'id' | 'title' | 'employer' | 'category'>,
    isEmployedHere: boolean,
    darkModeOnly = false
  ) => {
    const info = getJobRankInfo(save, jobMeta.id, jobMeta.category);
    const raisePct = Math.round((info.payMultiplier - 1) * 100);
    const wrapClass = darkModeOnly
      ? 'rounded-lg border border-slate-700/80 bg-slate-900/90 p-2.5 text-[11px] space-y-1.5'
      : 'rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/55 p-2.5 text-[11px] space-y-1.5';
    return (
      <div className={wrapClass}>
        <div className="flex items-center justify-between gap-2">
          <span className={`font-bold truncate ${darkModeOnly ? 'text-slate-100' : 'text-slate-800 dark:text-slate-100'}`}>
            🏅 {info.rankTitle}{' '}
            {raisePct > 0 && (
              <span className="text-emerald-500 font-mono">+{raisePct}%</span>
            )}
          </span>
          {info.record.warnings > 0 && (
            <span className="shrink-0 rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] font-black text-rose-400">
              Nagany: {info.record.warnings}/{MAX_JOB_WARNINGS}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 rounded-full bg-slate-700/40 overflow-hidden">
            <div
              className={`h-full transition-all ${info.canRequestPromotion ? 'bg-emerald-500' : 'bg-sky-500'}`}
              style={{ width: `${info.progressPct}%` }}
            />
          </div>
          <span className="font-mono text-[10px] text-slate-400 shrink-0">
            {info.nextXpTarget !== null ? `${info.record.xp}/${info.nextXpTarget} XP` : 'MAX'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-slate-400 truncate">
            {info.nextRankTitle ? `Następny awans: ${info.nextRankTitle}` : 'Najwyższe stanowisko'}
          </span>
          {isEmployedHere && info.nextRankTitle && (
            <button
              type="button"
              onClick={() => handleRequestPromotion(jobMeta)}
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold shrink-0 cursor-pointer transition ${
                info.canRequestPromotion
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  : 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-300'
              }`}
            >
              <TrendingUp className="w-3 h-3" />
              Poproś o awans
            </button>
          )}
        </div>
      </div>
    );
  };

  const featuredInteractiveJobs = useMemo(
    () => [
      { id: 'kiosk_clerk', emoji: '📰', accent: 'border-blue-400/45', titleColor: 'text-blue-300', shortDesc: 'Prasa, bilety, Lotto i wydawanie reszty w okienku.' },
      { id: 'mcdonalds_crew', emoji: '🍔', accent: 'border-red-400/45', titleColor: 'text-amber-300', shortDesc: 'Grill, frytki, składanie burgerów, McDrive i czystość sali.' },
      { id: 'cleaner_service', emoji: '🧹', accent: 'border-teal-400/45', titleColor: 'text-teal-300', shortDesc: 'Mycie szyb i podłóg, segregacja odpadów i chemia.' },
      { id: 'security_guard', emoji: '🛡️', accent: 'border-sky-400/45', titleColor: 'text-sky-300', shortDesc: 'Monitoring CCTV, kontrola przepustek i obchód obiektu.' },
    ],
    []
  );

  return (
    <div className="space-y-8">
      {/* Interactive Live-World Jobs Showcase (Żabka & InPost) */}
      <section className="rounded-2xl border-2 border-emerald-500/35 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/60 p-5 text-slate-100 shadow-lg space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              📍 Nowe interaktywne prace w scenerii 2D
            </p>
            <h2 className="text-lg font-black tracking-tight text-white">
              Pracuj fizycznie na mapie: Żabka (wszystkie sklepy) & Kurier InPost (za miastem)
            </h2>
          </div>
          <span className="rounded-lg bg-white/10 px-3 py-1 text-xs font-bold text-slate-200">
            Wejdź do budynku w trybie Sceny 2D
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Żabka Interactive Job Card */}
          <div className="rounded-xl border border-emerald-500/40 bg-slate-950/75 p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600/25 text-xl">
                  🐸
                </span>
                <div>
                  <h3 className="text-sm font-black text-emerald-300">
                    Praca we wszystkich Żabkach
                  </h3>
                  <p className="text-xs text-slate-400">
                    Wejdź do dowolnej Żabki i kliknij „Zapytaj o pracę”
                  </p>
                </div>
              </div>
              <span
                className={`rounded-lg px-2.5 py-1 text-[11px] font-black ${
                  zabkaStatus.employed
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {zabkaStatus.employed ? 'Zatrudniony' : 'Nabór otwarty'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-900/90 p-2">
                <div className="text-[10px] text-slate-400">Okres próbny (5 zmian)</div>
                <div className="font-black text-amber-300">{ZABKA_TRIAL_SHIFT_PAY_PLN} zł / zmiana</div>
              </div>
              <div className="rounded-lg bg-slate-900/90 p-2">
                <div className="text-[10px] text-slate-400">Pełna stawka (dzień / noc)</div>
                <div className="font-black text-emerald-300">
                  {ZABKA_REGULAR_SHIFT_PAY_PLN} zł+ / zmiana
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {zabkaStatus.employed
                ? zabkaPay.isTrial
                  ? `✅ Pracujesz w ${zabkaStatus.storeName || 'Żabce'} · Okres próbny ${zabkaStatus.trialShiftsCompleted}/${ZABKA_TRIAL_SHIFTS_REQUIRED} zmian · Aktualna stawka: ${formatPLN(zabkaPay.shiftPayPln)} · Zarobiono łącznie: ${formatPLN(zabkaStatus.totalEarnedPln)}.`
                  : `⭐ Pełny etat w ${zabkaStatus.storeName || 'Żabce'} · Stawka: ${formatPLN(zabkaPay.shiftPayPln)}/zmianę · Przepracowano: ${zabkaStatus.totalShiftsCompleted} zmian · Zarobiono: ${formatPLN(zabkaStatus.totalEarnedPln)}.`
                : 'Większość kierowników przyjmuje od ręki (rzadko pytają o karalność). Możliwość wyboru zmiany dziennej lub nocnej oraz rozmów z szefem o podwyżkę, urlop i L4.'}
            </p>
            {renderCareerProgressBar(
              { id: 'zabka_2d', title: 'Żabka', employer: zabkaStatus.storeName || 'Żabka Polska', category: 'dorywcza' },
              zabkaStatus.employed,
              true
            )}
            {zabkaStatus.employed && !inPrison && (
              <button
                type="button"
                onClick={() => setActive2DWork({ kind: 'zabka' })}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-3.5 py-2 text-xs font-black text-slate-950 transition-colors cursor-pointer"
              >
                <Gamepad2 className="w-4 h-4" />
                Wejdź na zmianę 2D w Żabce ({formatPLN(zabkaPay.shiftPayPln)} + premia)
              </button>
            )}
          </div>

          {/* InPost Interactive Courier Card */}
          <div className="rounded-xl border border-yellow-400/45 bg-slate-950/75 p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-400/20 text-xl">
                  📦
                </span>
                <div>
                  <h3 className="text-sm font-black text-yellow-300">
                    Kurier Paczek · InPost (Za miastem)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Siedziba InPost przy trasie S8 za wschodnią granicą miasta
                  </p>
                </div>
              </div>
              <span
                className={`rounded-lg px-2.5 py-1 text-[11px] font-black ${
                  inpostStatus.employed
                    ? 'bg-yellow-400/20 text-yellow-300'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {inpostStatus.employed ? 'Aktywny kurier' : 'Bez karalności'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-900/90 p-2">
                <div className="text-[10px] text-slate-400">Stawka za paczkę</div>
                <div className="font-black text-yellow-300">
                  {INPOST_MIN_PARCEL_PAY_PLN}–{INPOST_MAX_PARCEL_PAY_PLN} zł / paczka
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/90 p-2">
                <div className="text-[10px] text-slate-400">Wypłata po trasie</div>
                <div className="font-black text-emerald-300">Przelew lub Gotówka</div>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {inpostStatus.employed
                ? inpostActiveCount > 0
                  ? `🚚 Aktywna trasa: ${inpostDeliveredCount}/${inpostActiveCount} paczek dostarczono. Jedź do żółtych pinezek na mapie 2D! Łącznie rozwieziono: ${inpostStatus.totalParcelsDelivered} szt. (${formatPLN(inpostStatus.totalEarnedPln)}).`
                  : `✅ Jesteś kurierem InPost · Rozwieziono łącznie: ${inpostStatus.totalParcelsDelivered} paczek · Zarobiono: ${formatPLN(inpostStatus.totalEarnedPln)}. Jedź do siedziby InPost za miastem lub rozpocznij załadunek 2D.`
                : 'Przeważnie zawsze przyjmują i nigdy nie pytają o karalność. Sam wybierasz paczki na taśmie, a żółte pinezki prowadzą Cię do każdego punktu dostawy.'}
            </p>
            {renderCareerProgressBar(
              { id: 'inpost_2d', title: 'Kurier InPost', employer: 'InPost Paczkomaty', category: 'dorywcza' },
              inpostStatus.employed,
              true
            )}
            {inpostStatus.employed && inpostActiveCount === 0 && !inPrison && (
              <button
                type="button"
                onClick={() => setActive2DWork({ kind: 'inpost' })}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-yellow-400 hover:bg-yellow-300 px-3.5 py-2 text-xs font-black text-slate-950 transition-colors cursor-pointer"
              >
                <Gamepad2 className="w-4 h-4" />
                Sortownia i załadunek 2D (5 paczek + premia)
              </button>
            )}
          </div>
        </div>

        {/* New Interactive 2D Jobs: Kiosk, McDonald's, Cleaner, Security Guard */}
        <div className="pt-2 border-t border-white/10 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-black text-white">
              ✨ Nowe interaktywne prace 2D: Kiosk, McDonald&apos;s, Sprzątaczka, Ochroniarz
            </h3>
            <span className="text-[11px] font-semibold text-emerald-300">
              Awanse (5 poziomów) · Nagany (3/3 = zwolnienie)
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {featuredInteractiveJobs.map((meta) => {
              const job = JOBS_CATALOG.find((j) => j.id === meta.id);
              if (!job) return null;
              const elig = checkEligibility(job);
              const isHere = save.currentJobId === job.id;
              return (
                <div
                  key={job.id}
                  className={`rounded-xl border ${meta.accent} bg-slate-950/80 p-3.5 flex flex-col justify-between gap-2.5`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-2xl">{meta.emoji}</span>
                      <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200">
                        {job.category === 'etat' ? 'Etat 18+' : 'Bez KRK'}
                      </span>
                    </div>
                    <h4 className={`text-xs font-black leading-snug ${meta.titleColor}`}>
                      {job.title}
                    </h4>
                    <p className="text-[11px] text-slate-400 leading-snug">{meta.shortDesc}</p>
                    {renderCareerProgressBar(job, isHere, true)}
                  </div>
                  {elig.ok ? (
                    <button
                      type="button"
                      onClick={() => handleWorkClick(job)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-white hover:bg-slate-200 text-slate-950 py-2 text-[11px] font-black cursor-pointer transition"
                    >
                      <Gamepad2 className="w-3.5 h-3.5" />
                      Zmiana 2D (+{formatPLN(calculateJobPayroll(save, job).netPay)})
                    </button>
                  ) : (
                    <div className="rounded-lg bg-slate-900/90 border border-slate-700 px-2.5 py-1.5 text-[10px] text-slate-400 leading-tight">
                      {elig.reason}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Work Summary Banner */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Rynek pracy, kariera i podziemie · Legalna praca przesuwa czas o +1 miesiąc, nocny skok
            na walizkę o +1 dzień
          </p>
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {currentJob
              ? `Obecne stanowisko: ${currentJob.title}`
              : 'Wybierz legalną pracę lub ryzykowną robotę na mieście'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Kliknięcie legalnej pracy przepracowuje pełny miesiąc (do{' '}
            <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {formatDatePL(nextMonthDate)}
            </span>
            ). W zakładce{' '}
            <strong className="text-amber-600 dark:text-amber-400">
              Kradzież na walizkę (Keyless)
            </strong>{' '}
            możesz zarobić duże pieniądze w jedną noc podczas mini-gry hakerskiej, ale wpadka grozi
            surową grzywną albo odsiadką w Zakładzie Karnym.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-slate-100 dark:border-slate-800 pt-4 lg:border-t-0 lg:pt-0 shrink-0 text-right">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Staż łączny</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {save.monthsWorkedTotal} mies.
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Premia stażowa</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              +{Math.min(30, save.monthsWorkedCurrentJob * 2)}%
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Twoja Wiedza</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {save.knowledge}/100
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Kartoteka KRK</p>
            <p
              className={`mt-1 font-mono text-lg font-semibold tabular-nums ${
                hasConviction
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {hasConviction
                ? `Karany (${convictionCount})`
                : 'Niekarany'}
            </p>
          </div>
        </div>
      </section>

      {/* Active Employment Schedule Card */}
      {currentJob && (
        <section className="rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-md bg-sky-600 text-white px-2 py-0.5 font-semibold">
                <Clock className="w-3 h-3" />
                Aktywny harmonogram pracy
              </span>
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                {formatJobScheduleHours(currentJob)} ({currentJob.shiftHours} godz. / zmiana)
              </span>
              <span className="text-slate-600 dark:text-slate-300">
                · {currentJob.workDaysLabel} (dziś: {getPolishDayShortName(save.currentDate)})
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {save.lastWorkedShiftDate === save.currentDate
                ? `✅ Dzisiejsza zmiana (${formatJobScheduleHours(currentJob)}) została już przepracowana.`
                : isJobWorkDay(currentJob, save.currentDate)
                  ? `Gdy zegar wybije ${formatGameTime(currentJob.shiftStartMinutes)}, automatycznie otworzy się tryb 2D Twojego miejsca pracy (${currentJob.shiftHours} godz., do +25% premii) z opcją szybkiej zmiany.`
                  : `Dziś (${getPolishDayShortName(save.currentDate)}) masz dzień wolny według grafiku (${currentJob.workDaysLabel}).`}
              <span className="block mt-1 text-emerald-700 dark:text-emerald-300 font-medium">
                💳 Wypłaty są wysyłane wyłącznie pod koniec miesiąca ({formatDatePL(getMonthEndISO(save.currentDate))}) — w tym mies. naliczono:{' '}
                <strong className="font-mono tabular-nums">
                  {formatPLN(save.accruedWorkPayNet || 0)}
                </strong>{' '}
                ({save.accruedWorkShiftsCount || 0} zmian).
              </span>
              {(save.restLevel ?? 92) < 45 || save.energy < 35 ? (
                <span className="block mt-1 font-semibold text-rose-600 dark:text-rose-400">
                  ⚠️ Jesteś zmęczony (Wypoczęcie {Math.round(save.restLevel ?? 92)}%) — pójście do pracy w takim stanie zwiększy Twoje lęki (obecnie {Math.round(save.anxietyLevel ?? 0)}%)!
                </span>
              ) : (save.anxietyLevel ?? 0) > 0 ? (
                <span className="block mt-1 text-violet-700 dark:text-violet-300">
                  Obecny poziom lęków: <strong className="font-mono">{Math.round(save.anxietyLevel ?? 0)}%</strong> (sen i odpoczynek obniżają lęki).
                </span>
              ) : null}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
            {!inPrison && save.lastWorkedShiftDate !== save.currentDate && (
              <button
                type="button"
                onClick={() => setActive2DWork({ kind: 'daily_shift', job: currentJob })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                Wejdź na zmianę 2D
              </button>
            )}
            <button
              type="button"
              onClick={handleQuitClick}
              className="rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 transition-colors cursor-pointer"
            >
              Zwolnij się
            </button>
          </div>
        </section>
      )}

      {currentJob && !inPrison && (
        <EmployerOvertimePanel
          save={save}
          job={currentJob}
          onUpdateSave={onUpdateSave}
          onNotice={setNotice}
        />
      )}

      {mediaPenalty.hasScandal && !hasConviction && (
        <section className="rounded-xl border border-amber-400/60 bg-amber-50 dark:bg-amber-950/35 p-4 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold">
              📰 Obniżona reputacja w mediach ({mediaPenalty.articlesCount}{' '}
              {mediaPenalty.articlesCount === 1 ? 'artykuł' : 'artykuły'} w „Newsy” o jeździe po alkoholu)
            </p>
            <p className="text-amber-800/90 dark:text-amber-200/85 leading-relaxed">
              Publikacja z kroniki policyjnej utrudnia znalezienie dobrze płatnej pracy na etacie:
              stanowiska powyżej {formatPLN(mediaPenalty.blockedGrossThreshold)} brutto są odrzucane przez działy HR, a pozostałe etaty wymagają +{mediaPenalty.extraKnowledgeRequired} pkt Wiedzy.
            </p>
          </div>
        </section>
      )}

      {/* Commute Mode Selector: Pieszo / Komunikacja vs Rower */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
            🚲 Środek dojazdu do pracy (Oszczędność energii i stresu)
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {(save.ownedBikes || []).length > 0
              ? `Posiadasz rower w rowerowni (${(save.ownedBikes || []).length} szt.). Dojazd rowerem jest darmowy (0 zł za paliwo), zmniejsza zużycie Energii o 20% i obniża Stres o -3 pkt.`
              : 'Kup rower w Sklepie Rowerowym na mapie „Na żywo”, aby odblokować darmowy dojazd rowerem (-20% zużycia Energii i -3 Stresu).'}
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 p-1 shrink-0">
          <button
            type="button"
            onClick={() => onUpdateSave({ ...save, workCommuteMode: 'walk' })}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              (save.workCommuteMode || 'walk') === 'walk'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            🚶 Pieszo / Komunikacja
          </button>
          <button
            type="button"
            disabled={(save.ownedBikes || []).length === 0}
            onClick={() => onUpdateSave({ ...save, workCommuteMode: 'bike' })}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              save.workCommuteMode === 'bike' && (save.ownedBikes || []).length > 0
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            🚲 Rower (-20% Energii · 0 zł)
          </button>
        </div>
      </section>

      {inPrison && prisonSentence && (
        <div className="rounded-xl border border-red-500/40 bg-red-950/20 dark:bg-red-950/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500/20 border border-red-500/40 text-red-500 dark:text-red-400">
              <Gavel className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-red-700 dark:text-red-300">
                SKAZANY — Odbywasz karę w Zakładzie Karnym
              </p>
              <p className="text-xs text-red-700/80 dark:text-red-200/80 mt-0.5">
                Powód: <strong>{prisonSentence.reason}</strong>. Legalna praca oraz zlecenia na
                mieście są zablokowane do zakończenia wyroku. Przewiń czas w zakładce CZAS lub
                kliknij pigułkę SKAZANY u góry.
              </p>
            </div>
          </div>
          <div className="shrink-0 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-right">
            <p className="text-[10px] uppercase tracking-wider text-red-600 dark:text-red-300 font-semibold">
              Pozostało do wyjścia
            </p>
            <p className="font-mono text-sm font-bold tabular-nums text-red-700 dark:text-red-200">
              {formatLegalRemainingTime(prisonSentence.remainingMinutes)}
            </p>
          </div>
        </div>
      )}

      {hasConviction && !inPrison && (
        <div className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/35 p-4 flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500/15 border border-red-500/30 text-red-600 dark:text-red-400">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-red-800 dark:text-red-300">
              Brak zaświadczenia o niekaralności (wpis w mObywatel → „Sprawdź swoje wyroki”)
            </p>
            <p className="text-xs text-red-700 dark:text-red-200/85 leading-relaxed">
              Figurujesz w Krajowym Rejestrze Karnym ({convictionCount}{' '}
              {convictionCount === 1 ? 'prawomocny wyrok' : 'prawomocne wyroki'}). Wszystkie oferty{' '}
              <strong>pracy na etacie</strong> pozostają trwale zablokowane. Nadal możesz legalnie
              zarabiać w sekcji <strong>Prace dorywcze / Bez weryfikacji niekaralności</strong>{' '}
              (wypłata gotówką do portfela).
            </p>
          </div>
        </div>
      )}

      {notice && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm font-medium ${
            notice.type === 'ok'
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
              : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Segmented Category Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
          {[
            { key: 'all' as const, label: 'Wszystkie oferty' },
            { key: 'etat' as const, label: 'Praca na etacie (18+)' },
            { key: 'dorywcza' as const, label: 'Prace dorywcze (Gotówka)' },
            { key: 'career_history' as const, label: 'Historia kariery i świadectwa' },
            {
              key: 'illegal_walizka' as const,
              label: 'Nielegalna: Kradzież na walizkę',
              highlight: true,
            },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSelectedCategory(tab.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                selectedCategory === tab.key
                  ? tab.highlight
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : tab.highlight
                  ? 'text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.highlight && <Radio className="w-3.5 h-3.5" />}
              {tab.label}
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Energia:{' '}
          <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {save.energy}/100
          </span>{' '}
          · Stres:{' '}
          <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {save.stress}/100
          </span>
          {save.stress >= 90 && (
            <span className="text-red-600 dark:text-red-400 font-medium">
              {' '}
              · Przemęczenie (-12% wypłaty)
            </span>
          )}
        </p>
      </div>

      {/* CAREER HISTORY & EMPLOYMENT CERTIFICATES ("HISTORIA KARIERY I ŚWIADECTWA PRACY") */}
      {(selectedCategory === 'career_history' || selectedCategory === 'all') && (
        <CareerHistoryPanel save={save} />
      )}

      {/* ILLEGAL WORK SECTION: KEYLESS RELAY CAR THEFT ("KRADZIEŻ SAMOCHODU NA WALIZKĘ") */}
      {(selectedCategory === 'illegal_walizka' || selectedCategory === 'all') && (
        <section className="rounded-2xl border border-amber-500/40 bg-slate-950 text-slate-100 p-5 sm:p-6 space-y-6 shadow-xl">
          {/* Top Dossier & Equipment Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-rose-500/20 border border-rose-500/40 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-rose-300">
                  <Siren className="w-3.5 h-3.5" /> Nielegalna Robota · Art. 279 KK
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-500/20 border border-amber-500/40 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                  <Wifi className="w-3.5 h-3.5" /> Metoda „Na Walizkę” (Keyless Relay Attack)
                </span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-black text-white">
                Nocne Zlecenia: Kradzież Samochodów na Walizkę
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 max-w-3xl leading-relaxed">
                Przechwytuj sygnał kluczyka z domu właściciela i odjeżdżaj autem do dziupli lub
                legalizuj je do własnego garażu.{' '}
                <strong className="text-slate-200">
                  Poziom trudności mini-gry zależy bezpośrednio od wartości rynkowej samochodu
                </strong>{' '}
                (droższe auta mają szyfrowanie UWB, węższe pasmo RF, więcej pakietów do złapania i
                szybszy alarm). Za wykrycie grozi{' '}
                <strong className="text-rose-400">
                  wysoka grzywna sądowa (14 000 – 280 000+ zł) albo odsiadka w więzieniu (1–5 mies.)
                </strong>
                .
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              {/* Active Suitcase Status Pill */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-1.5 min-w-[260px]">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-400 font-medium">Twoja walizka RF:</span>
                  <span
                    className={`font-mono font-bold px-2 py-0.5 rounded ${
                      ownedSuitcaseSpec
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-rose-500/15 text-rose-300 border border-rose-500/35'
                    }`}
                  >
                    {ownedSuitcaseSpec ? ownedSuitcaseSpec.shortName : 'Brak walizki'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  {ownedSuitcaseSpec
                    ? `Zakres: ${ownedSuitcaseSpec.targetLabel} · Działka: ${Math.round(ownedSuitcaseSpec.payoutRate * 100)}%.`
                    : 'Nie wynajmujesz już sprzętu — kup własną walizkę (10k / 50k / 150k zł) poniżej.'}
                </p>
              </div>

              <button
                type="button"
                disabled={relayTargets.length === 0}
                onClick={() => setScoutSeed((s) => s + 1)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-4 py-3 text-xs font-bold text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 text-amber-400" />
                Zrób zwiad nocny (Nowe cele)
              </button>
            </div>
          </div>

          {/* 3-Tier Purchasable Theft Suitcases Shop (10 000 zł / 50 000 zł / 150 000 zł) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display text-sm sm:text-base font-bold text-white">
                  Sklep Podziemny: Własne Walizki Kradzieżowe (3 klasy sprzętu)
                </h4>
                <p className="text-[11px] text-slate-400">
                  Kup walizkę dopasowaną do wartości aut. Wyższy model odblokowuje również wszystkie tańsze klasy i daje bonus przy włamaniach na mapie 2D.
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setSuitcasePayMethod('bank')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    suitcasePayMethod === 'bank'
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Konto ({formatPLN(save.balance)})
                </button>
                <button
                  type="button"
                  onClick={() => setSuitcasePayMethod('cash')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    suitcasePayMethod === 'cash'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Gotówka ({formatPLN(save.cashBalance || 0)})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {THEFT_SUITCASE_CATALOG.map((spec) => {
                const isExactOwned = ownedSuitcaseSpec?.id === spec.id;
                const isCoveredByHigher = Boolean(ownedSuitcaseSpec && ownedSuitcaseSpec.rank > spec.rank);
                const availableFunds = suitcasePayMethod === 'cash' ? save.cashBalance || 0 : save.balance;
                const canAfford = availableFunds >= spec.price;
                return (
                  <div
                    key={spec.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                      isExactOwned
                        ? 'border-emerald-500/70 bg-emerald-950/25'
                        : isCoveredByHigher
                          ? 'border-slate-800 bg-slate-900/50 opacity-80'
                          : spec.rank === 3
                            ? 'border-amber-500/50 bg-slate-900/90'
                            : 'border-slate-800 bg-slate-900/85'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-amber-300">
                          Poziom {spec.rank}/3
                        </span>
                        <span className="font-mono text-sm font-black text-white">
                          {formatPLN(spec.price)}
                        </span>
                      </div>
                      <h5 className="font-display text-sm font-bold text-white leading-snug">
                        {spec.name}
                      </h5>
                      <p className="text-[11px] font-semibold text-sky-300">{spec.targetLabel}</p>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{spec.description}</p>
                      <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-mono">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                          Działka: {Math.round(spec.payoutRate * 100)}%
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300">
                          Okno RF: +{spec.rfWindowBonus}%
                        </span>
                      </div>
                    </div>

                    {isExactOwned ? (
                      <div className="w-full rounded-lg border border-emerald-500/50 bg-emerald-500/15 px-3 py-2 text-center text-xs font-bold text-emerald-300">
                        ✓ Aktywnie posiadana
                      </div>
                    ) : isCoveredByHigher ? (
                      <div className="w-full rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-center text-xs font-semibold text-slate-400">
                        ✓ Objęte lepszą walizką
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford || inPrison}
                        onClick={() => handleBuySuitcase(spec.id)}
                        className={`w-full rounded-lg px-3 py-2 text-xs font-black transition-colors ${
                          canAfford && !inPrison
                            ? spec.rank === 3
                              ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 cursor-pointer'
                              : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {inPrison
                          ? 'Zablokowane w więzieniu'
                          : canAfford
                            ? `Kup za ${formatPLN(spec.price)} (${suitcasePayMethod === 'cash' ? 'Gotówka' : 'Konto'})`
                            : `Brak środków (${formatPLN(spec.price)})`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Underground Stats Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5">
              <span className="text-slate-400">Skradzione auta:</span>
              <p className="font-mono text-base font-bold text-white mt-0.5">
                {save.stolenCarsCount || 0} szt.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5">
              <span className="text-slate-400">Zarobek z dziupli:</span>
              <p className="font-mono text-base font-bold text-emerald-400 mt-0.5">
                {formatPLN(save.illegalEarningsTotal || 0)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5">
              <span className="text-slate-400">Wyroki skazujące (KRK):</span>
              <p className="font-mono text-base font-bold text-rose-400 mt-0.5">
                {convictionCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5">
              <span className="text-slate-400">Odsiedziane w więzieniu:</span>
              <p className="font-mono text-base font-bold text-amber-400 mt-0.5">
                {save.jailMonthsServed || 0} mies.
              </p>
            </div>
          </div>

          {/* Target Vehicles Grid (Sorted from Cheapest/Easiest to Most Expensive/Extreme) */}
          {relayTargets.length === 0 ? (
            <div className="rounded-xl border border-amber-500/30 bg-slate-900/80 p-6 sm:p-8 text-center space-y-2.5">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h4 className="font-display text-base font-bold text-white">
                Tymczasowo brak celów do kradzieży
              </h4>
              <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
                Wszystkie marki i modele samochodów zostały usunięte z gry. Zlecenia kradzieży na
                walizkę są tymczasowo wstrzymane i wrócą automatycznie po dodaniu nowych modeli
                pojazdów. Twój sprzęt RF, statystyki oraz kartoteka KRK pozostają zachowane.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {relayTargets.map((target) => {
                const { difficulty } = target;
                const reqSpec = getTheftSuitcaseSpec(target.requiredSuitcaseTier);
                const hasRequiredGear = canSuitcaseStealCar(ownedSuitcaseTier, target.marketValuePln);
                return (
                  <div
                    key={target.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition-colors ${
                      hasRequiredGear
                        ? 'border-slate-800 bg-slate-900/90 hover:border-amber-500/50'
                        : 'border-slate-800/80 bg-slate-900/60 opacity-90'
                    }`}
                  >
                    <div className="space-y-3">
                      {/* Top Row: Location & Difficulty Tier Badge */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 font-medium truncate">
                          <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          {target.district}
                        </span>
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border shrink-0 ${
                            tierBadgeStyle[difficulty.tier]
                          }`}
                        >
                          Trudność: {difficulty.label}
                        </span>
                      </div>

                      {/* 2D Car Preview + Model & Market Value */}
                      <div className="flex items-center gap-3.5">
                        <div className="w-28 h-20 rounded-lg bg-slate-950 border border-slate-800/90 p-1.5 flex items-center justify-center shrink-0">
                          <Car2DThumbnail config={target.config} className="w-full h-full" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-display text-base font-bold text-white truncate">
                            {target.config.brand} {target.config.modelName}
                          </h4>
                          <p className="text-xs text-slate-400 truncate">
                            Rocznik {target.year} · {target.config.trimName} · {target.config.hp} KM
                          </p>
                          <p className="mt-1 text-xs text-slate-300">
                            Wartość auta:{' '}
                            <span className="font-mono font-black text-white">
                              {formatPLN(target.marketValuePln)}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Security System & Required Suitcase */}
                      <div className="rounded-lg bg-slate-950/90 border border-slate-800/80 p-2.5 space-y-1.5 text-[11px]">
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Wymagana walizka:</span>
                          <span
                            className={`font-bold text-right truncate ${
                              hasRequiredGear ? 'text-emerald-400' : 'text-amber-300'
                            }`}
                          >
                            {reqSpec ? `${reqSpec.shortName} (${formatPLN(reqSpec.price)})` : 'Walizka'}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">System Keyless:</span>
                          <span className="text-sky-300 font-semibold text-right truncate">
                            {difficulty.securitySystemName}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Mini-gra RF (od ceny):</span>
                          <span className="font-mono text-slate-200">
                            {difficulty.packetsRequired} pakiety · okno {difficulty.targetWindowPct}% ·{' '}
                            {difficulty.timeLimitSec}s
                          </span>
                        </div>
                        <div className="flex justify-between pt-1 border-t border-slate-800/80">
                          <span className="text-emerald-400 font-semibold">Wypłata z dziupli:</span>
                          <span className="font-mono font-black text-emerald-400">
                            +{formatPLN(difficulty.chopShopPayout)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-rose-400 font-medium">Wpadka (Grzywna / Więzienie):</span>
                          <span className="font-mono font-bold text-rose-400">
                            -{formatPLN(difficulty.courtFineAmount)} lub {difficulty.jailSentenceMonths}{' '}
                            mies.
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={inPrison || !hasRequiredGear}
                      onClick={() => handleStartHeist(target)}
                      className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black shadow transition-colors ${
                        inPrison || !hasRequiredGear
                          ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                          : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                      }`}
                    >
                      {inPrison ? (
                        <>
                          <Lock className="w-4 h-4" />
                          Zablokowane w więzieniu (SKAZANY)
                        </>
                      ) : !hasRequiredGear ? (
                        <>
                          <Lock className="w-4 h-4 text-amber-400" />
                          Wymagana: {reqSpec?.shortName} ({formatPLN(reqSpec?.price ?? 10000)})
                        </>
                      ) : (
                        <>
                          <KeyRound className="w-4 h-4" />
                          Kradnij na walizkę (Mini-gra · +{formatPLN(difficulty.chopShopPayout)})
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* LEGAL JOB SECTIONS */}
      {selectedCategory !== 'illegal_walizka' && selectedCategory !== 'career_history' && (
        <div className="space-y-8">
          {/* Job Market Profile & Filters */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  🔎 Rynek pracy ({JOBS_CATALOG.length} ofert: {etatJobs.length} etatów · {casualJobs.length} dorywczych)
                </span>
                <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-200">
                  🎓 {educationProfile.shortLabel}
                </span>
                <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-200">
                  🧰 Doświadczenie: {experienceProfile.totalMonths} mies.
                </span>
                <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-200">
                  ⚡ Energia: {Math.round(save.energy)}%
                </span>
              </div>
              {(searchQuery || sectorFilter !== 'all' || onlyAvailable) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSectorFilter('all');
                    setOnlyAvailable(false);
                  }}
                  className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Wyczyść filtry
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
              <div className="relative md:col-span-6">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Szukaj stanowiska, firmy lub branży (np. kierowca, sklep, IT, magazyn)..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                />
              </div>
              <div className="md:col-span-3">
                <select
                  value={sectorFilter}
                  onChange={(e) => setSectorFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                >
                  <option value="all">Wszystkie branże ({JOBS_CATALOG.length})</option>
                  {sectorOptions.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-3">
                <button
                  type="button"
                  onClick={() => setOnlyAvailable((v) => !v)}
                  className={`w-full rounded-lg border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                    onlyAvailable
                      ? 'border-emerald-500 bg-emerald-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                  }`}
                >
                  {onlyAvailable ? '✓ Tylko dostępne dla mnie' : 'Pokaż tylko dostępne'}
                </button>
              </div>
            </div>
          </section>

          {/* SECTION 1: FULL-TIME JOBS (PRACA NA ETACIE) */}
          {(selectedCategory === 'all' || selectedCategory === 'etat') && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 dark:bg-slate-800 text-white">
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                      💼 Praca na etacie ({filteredEtatJobs.length}/{etatJobs.length})
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Umowa o pracę · Wypłata netto przelewem na konto bankowe · Zatrudnienie zależy od energii, doświadczenia i wykształcenia
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 self-start sm:self-center rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                    hasConviction
                      ? 'border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                      : 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {hasConviction ? (
                    <>
                      <Lock className="w-3.5 h-3.5 text-red-500" />
                      Zablokowane (Wpis w KRK)
                    </>
                  ) : (
                    'KRK czyste · Etat dostępny'
                  )}
                </span>
              </div>

              {filteredEtatJobs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Brak ofert etatowych spełniających wybrane filtry.
                </div>
              ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {filteredEtatJobs.map((job) => {
                  const eligibility = checkEligibility(job);
                  const previewState: SaveGame = {
                    ...save,
                    monthsWorkedCurrentJob:
                      save.currentJobId === job.id ? save.monthsWorkedCurrentJob + 1 : 1,
                  };
                  const payroll = calculateJobPayroll(previewState, job);
                  const estExpenses = calculateMonthlyWorkExpenses(save, job, {
                    commuteMode: save.workCommuteMode ?? 'walk',
                  });
                  const isCurrent = save.currentJobId === job.id && !hasConviction;

                  return (
                    <div
                      key={job.id}
                      className={`rounded-xl border bg-white dark:bg-slate-900 p-6 flex flex-col justify-between transition-colors ${
                        eligibility.blockedByRecord
                          ? 'border-red-200 dark:border-red-900/40 bg-slate-50/70 dark:bg-slate-900/70'
                          : isCurrent
                            ? 'border-slate-900 dark:border-slate-100'
                            : 'border-slate-200 dark:border-slate-800'
                      } ${!eligibility.ok && !eligibility.blockedByRecord ? 'opacity-80' : ''}`}
                    >
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Pełny etat (Umowa o pracę) · {job.employer}
                              {isCurrent ? ' · Aktualna' : ''}
                            </p>
                            <h4 className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                              {job.title}
                            </h4>
                          </div>
                          {eligibility.blockedByRecord ? (
                            <Lock className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                          ) : (
                            <Landmark className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                          )}
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {job.description}
                        </p>

                        {/* Transparent Payout & Schedule Preview Table */}
                        <div className="border-t border-b border-slate-100 dark:border-slate-800 py-3 space-y-1.5 text-xs">
                          <div className="flex justify-between items-center rounded-md bg-slate-50 dark:bg-slate-800/70 px-2.5 py-1.5 mb-1">
                            <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200">
                              <Clock className="w-3.5 h-3.5 text-sky-500" />
                              Harmonogram ({job.workDaysLabel})
                            </span>
                            <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                              {formatJobScheduleHours(job)} · po {job.shiftHours} godz.
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">
                              Naliczane za 1 zmianę (wypłata na koniec mies.)
                            </span>
                            <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-medium">
                              +{formatPLN(payroll.netPay / (job.workDays.length >= 6 ? 26 : job.workDays.length <= 2 ? 8 : 22))} / zmiana
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">
                              Brutto (z premią za wiedzę i staż)
                            </span>
                            <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                              {formatPLN(payroll.gross)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">
                              Podatki i składki ZUS
                            </span>
                            <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                              -{formatPLN(payroll.taxAndZus)}
                            </span>
                          </div>
                          {payroll.garnishment > 0 && (
                            <div className="flex justify-between text-red-700 dark:text-red-400 font-medium">
                              <span>Zajęcie komornicze (windykacja 25%)</span>
                              <span className="font-mono tabular-nums">
                                -{formatPLN(payroll.garnishment)}
                              </span>
                            </div>
                          )}
                          <div className="flex justify-between pt-1.5 border-t border-slate-100 dark:border-slate-800 font-semibold text-sm">
                            <span className="text-slate-900 dark:text-slate-100">
                              Wypłata netto na konto (mies.)
                            </span>
                            <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                              +{formatPLN(payroll.netPay)}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          {job.sector && <span className="font-semibold text-slate-700 dark:text-slate-300">{job.sector}</span>}
                          <span>Wiek: {job.minAge}+</span>
                          <span>Wiedza: {job.minKnowledge}+</span>
                          {job.minCreditScore && <span>BIK: {job.minCreditScore}+</span>}
                          <span>Energia: -{job.energyCost}</span>
                          <span>Stres: +{job.stressGain}</span>
                          <span>Rozwój: +{job.knowledgeGain} Wiedzy</span>
                        </div>

                        {/* Hiring factors & monthly expenses preview */}
                        <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-2.5 space-y-1.5 text-[11px]">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-bold text-slate-700 dark:text-slate-200">
                              Ocena rekrutacji:{' '}
                              <span
                                className={
                                  eligibility.hiring.hiringScorePct >= 70
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : eligibility.hiring.hiringScorePct >= 50
                                      ? 'text-amber-600 dark:text-amber-400'
                                      : 'text-rose-600 dark:text-rose-400'
                                }
                              >
                                {eligibility.hiring.hiringScorePct}%
                              </span>
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                              Wydatki/mies.: -{formatPLN(estExpenses.totalPln)}
                              {estExpenses.hasFuel ? ' ⛽' : ''}
                              {estExpenses.hasSmoking ? ' 🚬' : ''}
                              {estExpenses.hasAlcohol ? ' 🍺' : ''}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {eligibility.hiring.factors.map((f) => (
                              <span
                                key={f.key}
                                title={f.note}
                                className={`rounded px-1.5 py-0.5 font-medium ${
                                  f.impact === 'bonus'
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : f.impact === 'ok'
                                      ? 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                      : f.impact === 'warn'
                                        ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                }`}
                              >
                                {f.label}: {f.value}
                              </span>
                            ))}
                          </div>
                        </div>

                        {renderCareerProgressBar(job, isCurrent)}
                      </div>

                      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                        {eligibility.ok ? (
                          <>
                            {isCurrent ? (
                              <div className="flex items-center justify-between gap-2 rounded-lg border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 px-3 py-2 text-xs font-semibold text-sky-800 dark:text-sky-200">
                                <span>✓ Jesteś tu zatrudniony ({formatJobScheduleHours(job)})</span>
                                <button
                                  type="button"
                                  onClick={handleQuitClick}
                                  className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                                >
                                  Zwolnij się
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleHireClick(job)}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-sky-600/40 bg-sky-600 hover:bg-sky-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer"
                              >
                                <Briefcase className="w-4 h-4" />
                                Zatrudnij się ({formatJobScheduleHours(job)} · {job.shiftHours}h)
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleWorkClick(job)}
                              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-xs sm:text-sm font-semibold text-white dark:text-slate-900 hover:opacity-90 transition-opacity cursor-pointer"
                            >
                              <Gamepad2 className="w-4 h-4" />
                              Pracuj 2D (+1 mies. · +{formatPLN(payroll.netPay)} + do 25% premii)
                            </button>
                          </>
                        ) : eligibility.blockedByRecord ? (
                          <button
                            type="button"
                            disabled
                            className="inline-flex w-full items-start justify-center gap-2 rounded-lg border border-red-200 dark:border-red-900/50 bg-slate-100 dark:bg-slate-800/80 px-3.5 py-2.5 text-left text-xs font-medium text-slate-500 dark:text-slate-400 cursor-not-allowed"
                          >
                            <Lock className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                            <span>{eligibility.reason}</span>
                          </button>
                        ) : (
                          <div className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            {eligibility.reason}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              )}
            </section>
          )}

          {/* SECTION 2: CASUAL JOBS (PRACE DORYWCZE / BEZ WERYFIKACJI NIEKARALNOŚCI) */}
          {(selectedCategory === 'all' || selectedCategory === 'dorywcza') && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                    <Hammer className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                      🛠️ Prace dorywcze / Bez KRK ({filteredCasualJobs.length}/{casualJobs.length})
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Dniówki i zlecenia do ręki · Wypłata netto gotówką do portfela · Dostępne
                      również z wyrokiem
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-md border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                  <Banknote className="w-3.5 h-3.5" />
                  Bez sprawdzania KRK · Gotówka
                </span>
              </div>

              {filteredCasualJobs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Brak prac dorywczych spełniających wybrane filtry.
                </div>
              ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {filteredCasualJobs.map((job) => {
                  const eligibility = checkEligibility(job);
                  const previewState: SaveGame = {
                    ...save,
                    monthsWorkedCurrentJob:
                      save.currentJobId === job.id ? save.monthsWorkedCurrentJob + 1 : 1,
                  };
                  const payroll = calculateJobPayroll(previewState, job);
                  const estExpenses = calculateMonthlyWorkExpenses(save, job, {
                    commuteMode: save.workCommuteMode ?? 'walk',
                  });
                  const isCurrent = save.currentJobId === job.id;

                  return (
                    <div
                      key={job.id}
                      className={`rounded-xl border bg-white dark:bg-slate-900 p-6 flex flex-col justify-between transition-colors ${
                        isCurrent
                          ? 'border-emerald-600 dark:border-emerald-400'
                          : 'border-slate-200 dark:border-slate-800'
                      } ${!eligibility.ok ? 'opacity-80' : ''}`}
                    >
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Praca dorywcza (Bez KRK) · {job.employer}
                              {isCurrent ? ' · Aktualna' : ''}
                            </p>
                            <h4 className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                              {job.title}
                            </h4>
                          </div>
                          <Banknote className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {job.description}
                        </p>

                        {/* Transparent Payout & Schedule Preview Table */}
                        <div className="border-t border-b border-slate-100 dark:border-slate-800 py-3 space-y-1.5 text-xs">
                          <div className="flex justify-between items-center rounded-md bg-emerald-50/70 dark:bg-emerald-950/30 px-2.5 py-1.5 mb-1">
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-900 dark:text-emerald-200">
                              <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              Harmonogram ({job.workDaysLabel})
                            </span>
                            <span className="font-mono font-semibold tabular-nums text-emerald-900 dark:text-emerald-100">
                              {formatJobScheduleHours(job)} · po {job.shiftHours} godz.
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">
                              Naliczane za 1 zmianę (wypłata na koniec mies.)
                            </span>
                            <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-medium">
                              +{formatPLN(payroll.netPay / (job.workDays.length >= 6 ? 26 : job.workDays.length <= 2 ? 8 : 22))} / zmiana
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">
                              Brutto (z premią za wiedzę i staż)
                            </span>
                            <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                              {formatPLN(payroll.gross)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">
                              Potrącenia i koszty zlecenia
                            </span>
                            <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                              -{formatPLN(payroll.taxAndZus)}
                            </span>
                          </div>
                          <div className="flex justify-between pt-1.5 border-t border-slate-100 dark:border-slate-800 font-semibold text-sm">
                            <span className="text-slate-900 dark:text-slate-100">
                              Wypłata netto gotówką (mies.)
                            </span>
                            <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                              +{formatPLN(payroll.netPay)}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          {job.sector && <span className="font-semibold text-slate-700 dark:text-slate-300">{job.sector}</span>}
                          <span>Wiek: {job.minAge}+</span>
                          <span>Wiedza: {job.minKnowledge}+</span>
                          <span>Energia: -{job.energyCost}</span>
                          <span>Stres: +{job.stressGain}</span>
                          <span>Rozwój: +{job.knowledgeGain} Wiedzy</span>
                        </div>

                        <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-2.5 space-y-1.5 text-[11px]">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-bold text-slate-700 dark:text-slate-200">
                              Ocena rekrutacji:{' '}
                              <span
                                className={
                                  eligibility.hiring.hiringScorePct >= 70
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : eligibility.hiring.hiringScorePct >= 50
                                      ? 'text-amber-600 dark:text-amber-400'
                                      : 'text-rose-600 dark:text-rose-400'
                                }
                              >
                                {eligibility.hiring.hiringScorePct}%
                              </span>
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                              Wydatki/mies.: -{formatPLN(estExpenses.totalPln)}
                              {estExpenses.hasFuel ? ' ⛽' : ''}
                              {estExpenses.hasSmoking ? ' 🚬' : ''}
                              {estExpenses.hasAlcohol ? ' 🍺' : ''}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {eligibility.hiring.factors.map((f) => (
                              <span
                                key={f.key}
                                title={f.note}
                                className={`rounded px-1.5 py-0.5 font-medium ${
                                  f.impact === 'bonus'
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : f.impact === 'ok'
                                      ? 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                      : f.impact === 'warn'
                                        ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                }`}
                              >
                                {f.label}: {f.value}
                              </span>
                            ))}
                          </div>
                        </div>

                        {renderCareerProgressBar(job, isCurrent)}
                      </div>

                      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                        {eligibility.ok ? (
                          <>
                            {isCurrent ? (
                              <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                                <span>✓ Jesteś tu zatrudniony ({formatJobScheduleHours(job)})</span>
                                <button
                                  type="button"
                                  onClick={handleQuitClick}
                                  className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                                >
                                  Zwolnij się
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleHireClick(job)}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-sky-600/40 bg-sky-600 hover:bg-sky-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer"
                              >
                                <Briefcase className="w-4 h-4" />
                                Zatrudnij się ({formatJobScheduleHours(job)} · {job.shiftHours}h)
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleWorkClick(job)}
                              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer"
                            >
                              <Gamepad2 className="w-4 h-4" />
                              Pracuj 2D (+1 mies. · +{formatPLN(payroll.netPay)} + premia gotówką)
                            </button>
                          </>
                        ) : (
                          <div className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            {eligibility.reason}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* Interactive 2D Workplace Shift Modal for all 14 catalog jobs + Żabka & InPost */}
      {active2DWork && (() => {
        if (active2DWork.kind === 'zabka') {
          return (
            <Workplace2DShiftModal
              jobId="zabka_2d"
              customTitle="Żabka · Zmiana 2D"
              customEmployer={zabkaStatus.storeName || 'Sklep Żabka'}
              basePayPln={zabkaPay.shiftPayPln}
              payUnitLabel="za zmianę"
              scheduleLabel="06:00 → 14:00 (8 godz.)"
              onFinish={handleFinish2DWork}
              onCancel={() => setActive2DWork(null)}
            />
          );
        }
        if (active2DWork.kind === 'inpost') {
          return (
            <Workplace2DShiftModal
              jobId="inpost_2d"
              save={save}
              onUpdateSave={onUpdateSave}
              customTitle="InPost · Sortownia i Załadunek 2D"
              basePayPln={95}
              payUnitLabel="sortowanie i pakiet 5 paczek"
              postCompleteHint="Premia za sortowanie trafi od razu do portfela, a 5 paczek z miasta pojawi się jako żółte pinezki na mapie."
              onFinish={handleFinish2DWork}
              onCancel={() => setActive2DWork(null)}
            />
          );
        }
        const job = active2DWork.job;
        const previewState: SaveGame = {
          ...save,
          monthsWorkedCurrentJob:
            save.currentJobId === job.id ? save.monthsWorkedCurrentJob + 1 : 1,
        };
        const payroll = calculateJobPayroll(previewState, job);
        const workdays =
          job.workDays.length >= 6 ? 26 : job.workDays.length <= 2 ? 8 : 22;
        const basePay =
          active2DWork.kind === 'daily_shift'
            ? Math.round((payroll.netPay / workdays) * 100) / 100
            : payroll.netPay;

        return (
          <Workplace2DShiftModal
            jobId={job.id}
            save={save}
            onUpdateSave={onUpdateSave}
            customTitle={job.title}
            customEmployer={job.employer}
            basePayPln={basePay}
            payUnitLabel={active2DWork.kind === 'daily_shift' ? 'za zmianę' : 'za miesiąc'}
            scheduleLabel={`${formatJobScheduleHours(job)} (${job.shiftHours} godz.)`}
            postCompleteHint={
              active2DWork.kind === 'daily_shift'
                ? 'Zarobek za dzisiejszą zmianę zostanie dopisany do wypłaty na koniec miesiąca.'
                : job.category === 'dorywcza'
                  ? 'Pełna wypłata netto wraz z premią 2D trafi gotówką do portfela.'
                  : 'Pełna wypłata netto wraz z premią 2D zostanie przelana na konto bankowe.'
            }
            onFinish={handleFinish2DWork}
            onCancel={() => setActive2DWork(null)}
          />
        );
      })()}

      {/* Interactive Keyless Relay Minigame Modal */}
      {activeHeistTarget && (
        <RelayTheftMinigameModal
          target={activeHeistTarget}
          playerBalance={save.balance}
          hasSuitcasePro={ownedSuitcaseTier !== 'none'}
          suitcaseTier={ownedSuitcaseTier}
          hideoutCarSlotsFree={Math.max(
            0,
            getHideoutTotalCapacity(save).carSlots - getHideoutState(save).storedCars.length
          )}
          schoolFriendCrewUnlocked={getSchoolFriendCarCrewState(save).unlocked}
          onSuccessChooseReward={handleHeistSuccess}
          onBustedChoosePenalty={handleHeistBusted}
          onAbortBeforeStart={() => setActiveHeistTarget(null)}
        />
      )}
      {/* Separate illegal domestic & cross-border transport missions category */}
      <div className="mt-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <PhoneTransportMissionsPanel save={save} onUpdateSave={onUpdateSave} />
      </div>
    </div>
  );
};
