import {
  addMonthsISO,
  diffDaysISO,
  formatJobScheduleHours,
  formatPLN,
  JOBS_CATALOG,
} from './catalog';
import { recordCareerEarnings } from './careerHistory';
import {
  advanceDays,
  appendTransaction,
  calculateJobPayroll,
  performWorkMonth,
} from './engine';
import { applyHappinessDelta } from './happiness';
import { calculateInsuredMedicalCost } from './healthInsurance';
import { getInteractiveJobsState, getZabkaCurrentShiftPay } from './interactiveJobs';
import { getPoliceSystemState, POLICE_RANK_LADDER } from './policeSystem';
import type { JobOffer, SaveGame } from './types';
import type { Workplace2DJobId, Workplace2DResult } from './workplace2dBlueprints';

export type OlxWorkDurationMinutes = 2 | 3 | 4 | 5 | 6;

export interface OlxWorkDurationTier {
  minutes: OlxWorkDurationMinutes;
  seconds: number;
  label: string;
  badgeText: string;
  timeBonusPct: number;
  allowancesPct: number;
  totalExtraPct: number;
  knowledgeBonus: number;
  description: string;
}

export const OLX_WORK_DURATION_TIERS: OlxWorkDurationTier[] = [
  {
    minutes: 2,
    seconds: 120,
    label: '2 minuty',
    badgeText: 'Podstawa',
    timeBonusPct: 0,
    allowancesPct: 0,
    totalExtraPct: 0,
    knowledgeBonus: 0,
    description: 'Podstawowe wynagrodzenie (100% stawki)',
  },
  {
    minutes: 3,
    seconds: 180,
    label: '3 minuty',
    badgeText: '+15%',
    timeBonusPct: 10,
    allowancesPct: 5,
    totalExtraPct: 15,
    knowledgeBonus: 1,
    description: 'Podstawa + premia (+10%) + dodatek (+5%)',
  },
  {
    minutes: 4,
    seconds: 240,
    label: '4 minuty',
    badgeText: '+26%',
    timeBonusPct: 16,
    allowancesPct: 10,
    totalExtraPct: 26,
    knowledgeBonus: 2,
    description: 'Podstawa + premia (+16%) + dodatki (+10%)',
  },
  {
    minutes: 5,
    seconds: 300,
    label: '5 minut',
    badgeText: '+38%',
    timeBonusPct: 23,
    allowancesPct: 15,
    totalExtraPct: 38,
    knowledgeBonus: 2,
    description: 'Podstawa + premia (+23%) + dodatki (+15%)',
  },
  {
    minutes: 6,
    seconds: 360,
    label: '6 minut',
    badgeText: '+50%',
    timeBonusPct: 30,
    allowancesPct: 20,
    totalExtraPct: 50,
    knowledgeBonus: 3,
    description: 'Podstawa + pełna premia (+30%) + dodatki (+20%)',
  },
];

export function getOlxWorkDurationTier(minutes: number): OlxWorkDurationTier {
  return (
    OLX_WORK_DURATION_TIERS.find((t) => t.minutes === minutes) ??
    OLX_WORK_DURATION_TIERS[0]
  );
}

export const WORK_MINIGAME_BONUS_STEP = 10;
export const WORK_MINIGAME_BONUS_PCT_PER_STEP = 5;

export interface WorkMinigameLoyaltyBonus {
  completedCount: number;
  tiersUnlocked: number;
  bonusPct: number;
  progressInTier: number;
  remainingToNext: number;
  nextBonusPct: number;
}

export function getWorkMinigameLoyaltyBonus(completedCountRaw?: number): WorkMinigameLoyaltyBonus {
  const completedCount = Math.max(0, Math.floor(completedCountRaw ?? 0));
  const tiersUnlocked = Math.floor(completedCount / WORK_MINIGAME_BONUS_STEP);
  const bonusPct = tiersUnlocked * WORK_MINIGAME_BONUS_PCT_PER_STEP;
  const progressInTier = completedCount % WORK_MINIGAME_BONUS_STEP;
  const remainingToNext = WORK_MINIGAME_BONUS_STEP - progressInTier;
  return {
    completedCount,
    tiersUnlocked,
    bonusPct,
    progressInTier,
    remainingToNext,
    nextBonusPct: bonusPct + WORK_MINIGAME_BONUS_PCT_PER_STEP,
  };
}

export interface OlxActiveEmploymentOption {
  key: string;
  kind: 'catalog' | 'zabka' | 'inpost' | 'trucking' | 'police';
  title: string;
  employer: string;
  workplace2dJobId: Workplace2DJobId;
  baseMonthlyNetPln: number;
  scheduleLabel: string;
  catalogJob?: JobOffer;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function getOlxActiveEmployments(save: SaveGame): OlxActiveEmploymentOption[] {
  const result: OlxActiveEmploymentOption[] = [];

  if (save.currentJobId) {
    const job = JOBS_CATALOG.find((j) => j.id === save.currentJobId);
    if (job) {
      const payroll = calculateJobPayroll(save, job);
      result.push({
        key: `catalog:${job.id}`,
        kind: 'catalog',
        title: job.title,
        employer: job.employer,
        workplace2dJobId: job.id as Workplace2DJobId,
        baseMonthlyNetPln: payroll.netPay,
        scheduleLabel: `${job.workDaysLabel} · ${formatJobScheduleHours(job)} (${job.shiftHours}h)`,
        catalogJob: job,
      });
    }
  }

  const interactiveJobs = getInteractiveJobsState(save);
  if (interactiveJobs.zabka.employed) {
    const zabkaPay = getZabkaCurrentShiftPay(interactiveJobs.zabka);
    result.push({
      key: 'zabka',
      kind: 'zabka',
      title: 'Kasjer / Sprzedawca',
      employer: interactiveJobs.zabka.storeName || 'Żabka Polska',
      workplace2dJobId: 'zabka_2d',
      baseMonthlyNetPln: round2(zabkaPay.shiftPayPln * 22),
      scheduleLabel: 'Pełny miesiąc zmian (22 zmiany) · praca na mapie',
    });
  }

  if (interactiveJobs.inpost.employed) {
    result.push({
      key: 'inpost',
      kind: 'inpost',
      title: 'Kurier Paczkomatów',
      employer: 'InPost Sortownia',
      workplace2dJobId: 'inpost_2d',
      baseMonthlyNetPln: 4200,
      scheduleLabel: 'Pełny miesiąc kursów i sortowania paczek',
    });
  }

  if (save.trucking?.activeEmployment) {
    const emp = save.trucking.activeEmployment;
    result.push({
      key: `trucking:${emp.offerId}`,
      kind: 'trucking',
      title: emp.roleTitle || 'Kierowca kat. C+E',
      employer: emp.companyName,
      workplace2dJobId: 'company_driver',
      baseMonthlyNetPln: emp.monthlySalaryNet,
      scheduleLabel: 'Etaty transportowe · przewozy krajowe/UE',
    });
  }

  const policeState = getPoliceSystemState(save);
  if (policeState.career.enrolled) {
    const rankSpec =
      POLICE_RANK_LADDER.find((r) => r.id === policeState.career.rankId) ??
      POLICE_RANK_LADDER[1];
    result.push({
      key: 'police',
      kind: 'police',
      title: `${rankSpec.label} (Policja)`,
      employer: 'Komenda Miejska Policji',
      workplace2dJobId: 'security_guard',
      baseMonthlyNetPln: round2(rankSpec.dailyPayPln * 22),
      scheduleLabel: 'Służba patrolowa i interwencyjna (22 służby)',
    });
  }

  return result;
}

export interface EmployerWorkScheduleRules {
  supportsShifts: boolean;
  allowWeekends?: boolean;
  isAbroad?: boolean;
  allowedShiftModes: Array<{
    id: 'single' | 'two_shift' | 'three_shift' | 'fixed';
    label: string;
    description: string;
  }>;
  minStartHour: number;
  maxEndHour: number;
  minDailyHours: number;
  maxDailyHours: number;
  defaultStartHour: number;
  defaultEndHour: number;
  employerWindowLabel: string;
  noticePeriodOptions: string[];
}

export function getEmployerWorkScheduleRules(job: JobOffer): EmployerWorkScheduleRules {
  const lowerTitle = `${job.title} ${job.employer}`.toLowerCase();
  const isShiftHeavy =
    lowerTitle.includes('magazyn') ||
    lowerTitle.includes('produkc') ||
    lowerTitle.includes('fabryk') ||
    lowerTitle.includes('ochron') ||
    lowerTitle.includes('szpital') ||
    lowerTitle.includes('pielęg') ||
    lowerTitle.includes('sklep') ||
    lowerTitle.includes('kasjer') ||
    lowerTitle.includes('kierowc') ||
    lowerTitle.includes('kucharz') ||
    lowerTitle.includes('hotel') ||
    lowerTitle.includes('mechanik') ||
    lowerTitle.includes('logisty') ||
    job.shiftStartMinutes < 420 ||
    job.shiftHours >= 8;

  const isAbroadJob = Boolean(job.isAbroad);
  const startH = Math.max(
    isAbroadJob ? 5 : 6,
    Math.min(12, Math.floor((job.shiftStartMinutes ?? 480) / 60))
  );
  const baseHours = Math.max(6, Math.min(isAbroadJob ? 12 : 10, Math.round(job.shiftHours || 8)));
  const minDailyHours = Math.max(6, Math.min(8, baseHours));
  const maxDailyHours = isAbroadJob
    ? Math.max(14, job.maxDailyHours ?? 14)
    : Math.min(12, Math.max(baseHours + 2, 10));
  const minStartHour = isAbroadJob ? 5 : isShiftHeavy ? 6 : Math.max(7, startH - 1);
  const maxEndHour = isAbroadJob ? 23 : isShiftHeavy ? 22 : 20;
  const defaultStartHour = Math.max(minStartHour, Math.min(maxEndHour - minDailyHours, startH));
  const defaultEndHour = Math.min(maxEndHour, defaultStartHour + (isAbroadJob ? Math.min(baseHours, maxDailyHours) : minDailyHours));

  const allowedShiftModes: EmployerWorkScheduleRules['allowedShiftModes'] = isShiftHeavy
    ? [
        { id: 'single', label: '1 zmiana (dzienna)', description: isAbroadJob ? 'Stała zmiana dzienna (możliwe do 14h i weekendy)' : 'Stała zmiana dzienna w oknie pracodawcy' },
        { id: 'two_shift', label: '2 zmiany (poranna / popołudniowa)', description: 'Rotacja co tydzień rano i po południu' },
        { id: 'three_shift', label: '3 zmiany (system ciągły)', description: 'Poranna, popołudniowa i nocna (+20% dodatek nocny)' },
      ]
    : [
        { id: 'fixed', label: 'Stałe godziny (bez zmianówki)', description: 'Praca w stałych godzinach biurowych' },
        { id: 'single', label: '1 zmiana (elastyczny start)', description: 'Elastyczny początek dnia w ustalonym oknie' },
      ];

  return {
    supportsShifts: isShiftHeavy,
    allowWeekends: Boolean(job.allowWeekends || job.isAbroad),
    isAbroad: isAbroadJob,
    allowedShiftModes,
    minStartHour,
    maxEndHour,
    minDailyHours,
    maxDailyHours,
    defaultStartHour,
    defaultEndHour,
    employerWindowLabel: `${String(minStartHour).padStart(2, '0')}:00–${String(maxEndHour).padStart(2, '0')}:00`,
    noticePeriodOptions: isAbroadJob
      ? [
          '1 tydzień (praca kontraktowa za granicą)',
          '2 tygodnie (standardowy okres wypowiedzenia)',
          '1 miesiąc (kontrakt długoterminowy)',
        ]
      : [
          '2 tygodnie (okres próbny / do 6 mies.)',
          '1 miesiąc (standardowy okres wypowiedzenia)',
          '3 miesiące (staż powyżej 3 lat / stanowisko kluczowe)',
        ],
  };
}

export function isOlxEmploymentCashUnregistered(
  emp: OlxActiveEmploymentOption,
  save?: SaveGame
): boolean {
  if (emp.kind === 'zabka' || emp.kind === 'inpost') return true;
  if (emp.kind === 'catalog') {
    if (
      save?.olxEmploymentContract &&
      emp.catalogJob &&
      save.olxEmploymentContract.jobId === emp.catalogJob.id &&
      save.olxEmploymentContract.contractType === 'na_czarno'
    ) {
      return true;
    }
    if (emp.catalogJob?.category === 'dorywcza') return true;
  }
  return false;
}

export interface OlxOneMonthPayoutSummary {
  nextState: SaveGame;
  basePayPln: number;
  premiaPln: number;
  dodatkiPln: number;
  loyaltyBonusPct: number;
  loyaltyBonusPln: number;
  completedWorkMinigames: number;
  totalPaidPln: number;
  paidInCash: boolean;
  message: string;
  error?: string;
}

export function executeOlxOneMonthWorkPayout(
  save: SaveGame,
  emp: OlxActiveEmploymentOption,
  params: {
    selectedMinutes: OlxWorkDurationMinutes;
    result: Workplace2DResult;
  }
): OlxOneMonthPayoutSummary {
  const tier = getOlxWorkDurationTier(params.selectedMinutes);
  const completedFullTimer = !params.result.quickSkipped;
  const earnedMinigames = completedFullTimer ? Math.max(0, Math.floor(params.result.tasksCompleted || 0)) : 0;
  const prevMinigames = Math.max(0, Math.floor(save.completedWorkMinigames ?? 0));
  const nextMinigames = prevMinigames + earnedMinigames;
  const loyalty = getWorkMinigameLoyaltyBonus(nextMinigames);
  const prevLoyalty = getWorkMinigameLoyaltyBonus(prevMinigames);
  const unlockedNewLoyaltyTier = loyalty.tiersUnlocked > prevLoyalty.tiersUnlocked;
  const paidInCash = isOlxEmploymentCashUnregistered(emp, save);

  const effectiveTimeBonusPct = completedFullTimer ? tier.timeBonusPct : 0;
  const effectiveAllowancesPct = completedFullTimer ? tier.allowancesPct : 0;
  const effectiveLoyaltyBonusPct = completedFullTimer ? loyalty.bonusPct : 0;
  const effectiveTotalExtraPct =
    effectiveTimeBonusPct + effectiveAllowancesPct + effectiveLoyaltyBonusPct;

  if (emp.kind === 'catalog' && emp.catalogJob) {
    const job = emp.catalogJob;
    const basePayroll = calculateJobPayroll(save, job);
    const res = performWorkMonth(save, job.id, undefined, {
      bonusPct: effectiveTotalExtraPct,
      maxBonusPct: Math.max(60, Math.min(250, effectiveTotalExtraPct + 10)),
      forceBankTransfer: !paidInCash,
      knowledgeBonus: (params.result.knowledgeBonus || 0) + (completedFullTimer ? tier.knowledgeBonus : 0),
      stressReliefPct: params.result.stressReliefPct,
      played2D: params.result.played2D,
      payoutLabelNote: `OLX Praca 1 mies. (${tier.label}${effectiveLoyaltyBonusPct > 0 ? `, bonus minigierek +${effectiveLoyaltyBonusPct}%` : ''})`,
    });

    if (res.error) {
      return {
        nextState: save,
        basePayPln: basePayroll.netPay,
        premiaPln: 0,
        dodatkiPln: 0,
        loyaltyBonusPct: 0,
        loyaltyBonusPln: 0,
        completedWorkMinigames: prevMinigames,
        totalPaidPln: 0,
        paidInCash,
        message: res.error,
        error: res.error,
      };
    }

    const totalPaid = res.finalNetPay ?? basePayroll.netPay;
    const premiaPln = round2((basePayroll.netPay * effectiveTimeBonusPct) / 100);
    const loyaltyBonusPln = round2((basePayroll.netPay * effectiveLoyaltyBonusPct) / 100);
    const dodatkiPln = round2(Math.max(0, totalPaid - basePayroll.netPay - premiaPln - loyaltyBonusPln));

    let updatedNextState: SaveGame = {
      ...res.nextState,
      completedWorkMinigames: nextMinigames,
    };

    // Optional workplace injury event (especially for 12–14h abroad / construction shifts)
    let workInjuryNote = '';
    const isAbroad = Boolean(job.isAbroad);
    const activeHours =
      save.olxEmploymentContract?.jobId === job.id && save.olxEmploymentContract.dailyHours
        ? save.olxEmploymentContract.dailyHours
        : job.shiftHours;
    const injuryChance = isAbroad
      ? activeHours >= 12
        ? 0.16
        : 0.1
      : activeHours >= 12
        ? 0.08
        : 0.04;
    if (Math.random() < injuryChance) {
      const severity: 'minor' | 'moderate' | 'severe' =
        Math.random() < 0.25 ? 'severe' : Math.random() < 0.6 ? 'moderate' : 'minor';
      const baseInjuryCost = severity === 'severe' ? 6000 : severity === 'moderate' ? 3200 : 1400;
      const billed = calculateInsuredMedicalCost(updatedNextState, baseInjuryCost, {
        isWorkInjury: true,
        severity,
      });
      if (billed.coveredByInsurance) {
        workInjuryNote = ` 🏥 Uraz w pracy (${job.country || 'Polska'}): leczenie pokryte z umowy — 0 zł!`;
      } else if (billed.costPln > 0) {
        const payCash = Math.min(updatedNextState.cashBalance || 0, billed.costPln);
        const remBank = round2(billed.costPln - payCash);
        updatedNextState = {
          ...updatedNextState,
          cashBalance: round2((updatedNextState.cashBalance || 0) - payCash),
        };
        if (remBank > 0) {
          updatedNextState = appendTransaction(updatedNextState, {
            date: updatedNextState.currentDate,
            title: `Rachunek za leczenie urazu w pracy (${billed.insurance.isAbroadUninsured ? `NA CZARNO · ${job.country || 'za granicą'}` : 'brak NFZ'})`,
            counterparty: isAbroad ? `Szpital (${job.country || 'UE'})` : 'Szpital Miejski',
            category: 'living',
            amount: -remBank,
          });
        }
        workInjuryNote = ` 🚨 Uraz w pracy (${billed.insurance.isAbroadUninsured ? 'BRAK UBEZPIECZENIA — na czarno!' : 'brak NFZ'}): ogromny koszt leczenia -${formatPLN(billed.costPln)}!`;
      }
    }

    const loyaltyNote =
      effectiveLoyaltyBonusPct > 0
        ? ` + bonus za minigierki +${effectiveLoyaltyBonusPct}% (+${formatPLN(loyaltyBonusPln)})`
        : '';
    const tierNote = unlockedNewLoyaltyTier
      ? ` 🎉 Osiągnięto próg ${loyalty.tiersUnlocked * WORK_MINIGAME_BONUS_STEP} minigierek!`
      : '';
    const payDestLabel = paidInCash
      ? 'Wypłacono w gotówce do ręki — na czarno (nierejestrowane przez bank)'
      : `Przelano wynagrodzenie na konto bankowe (${save.olxEmploymentContract?.bankAccountIban || save.iban})`;

    const overtimeNote =
      res.underTableCashPln && res.underTableCashPln > 0
        ? ` 💵 „Pod stołem” (nadgodziny/weekendy w gotówce): +${formatPLN(res.underTableCashPln)}.`
        : '';
    const expensesNote =
      res.monthlyExpenses && res.monthlyExpenses.totalPln > 0
        ? ` 🧾 Drobne wydatki w miesiącu: -${formatPLN(res.monthlyExpenses.totalPln)} (${res.monthlyExpenses.items.map((i) => `${i.icon} ${i.amountPln} zł`).join(', ')}).`
        : '';

    return {
      nextState: updatedNextState,
      basePayPln: basePayroll.netPay,
      premiaPln,
      dodatkiPln,
      loyaltyBonusPct: effectiveLoyaltyBonusPct,
      loyaltyBonusPln,
      completedWorkMinigames: nextMinigames,
      totalPaidPln: totalPaid + (res.underTableCashPln || 0),
      paidInCash,
      message: `${payDestLabel} (${emp.employer} · 1 mies., ${tier.label}): +${formatPLN(totalPaid)}${
        effectiveTotalExtraPct > 0
          ? ` (podstawa ${formatPLN(basePayroll.netPay)} + premia ${formatPLN(premiaPln)} + dodatki ${formatPLN(dodatkiPln)}${loyaltyNote})`
          : ' (podstawowe wynagrodzenie)'
      }.${overtimeNote}${expensesNote}${workInjuryNote}${tierNote}`,
    };
  }

  // Non-catalog employers (Żabka, InPost = cash unregistered; Transport, Policja = bank transfer)
  const basePayPln = round2(emp.baseMonthlyNetPln);
  const premiaPln = round2((basePayPln * effectiveTimeBonusPct) / 100);
  const dodatkiPln = round2((basePayPln * effectiveAllowancesPct) / 100);
  const loyaltyBonusPln = round2((basePayPln * effectiveLoyaltyBonusPct) / 100);
  const totalPaidPln = round2(basePayPln + premiaPln + dodatkiPln + loyaltyBonusPln);

  const targetDate = addMonthsISO(save.currentDate, 1);
  const daysToAdvance = Math.max(28, diffDaysISO(save.currentDate, targetDate));

  let workingState = advanceDays(
    save,
    daysToAdvance,
    `Praca 1 mies.: ${emp.employer} (${tier.label})`,
    {
      skipMonthlySalary: true,
      skipIdlePenalty: true,
    }
  );

  if (paidInCash) {
    // Casual/additional OLX job: strictly CASH, NOT registered in bank transaction history!
    workingState = {
      ...workingState,
      cashBalance: round2((workingState.cashBalance || 0) + totalPaidPln),
    };
  } else {
    workingState = appendTransaction(workingState, {
      date: workingState.currentDate,
      title: `Przelew wynagrodzenia 1 mies. — ${emp.title} (${tier.label}${
        effectiveTotalExtraPct > 0 ? `, +${effectiveTotalExtraPct}% premia i dodatki` : ', podstawa'
      })`,
      counterparty: emp.employer,
      category: 'salary',
      amount: totalPaidPln,
    });
  }

  workingState = {
    ...workingState,
    monthsWorkedTotal: (workingState.monthsWorkedTotal ?? 0) + 1,
    completedWorkMinigames: nextMinigames,
    energy: Math.max(10, Math.min(100, (workingState.energy ?? 75) - 24)),
    restLevel: Math.max(15, Math.min(100, round2((workingState.restLevel ?? 90) - 22))),
    stress: Math.max(0, Math.min(100, Math.round((workingState.stress ?? 20) + 6))),
    knowledge: Math.max(
      0,
      Math.min(
        100,
        (workingState.knowledge ?? 0) +
          1 +
          (completedFullTimer ? tier.knowledgeBonus : 0)
      )
    ),
    lastWorkedShiftDate: workingState.currentDate,
  };

  workingState = applyHappinessDelta(
    workingState,
    totalPaidPln >= 6000 ? 9 : 6,
    `Przelew z pracy 1 mies. (${emp.employer}: +${formatPLN(totalPaidPln)})`,
    { notify: true, markActive: true }
  );

  workingState = recordCareerEarnings(workingState, {
    jobId: emp.key,
    title: emp.title,
    employer: emp.employer,
    employmentType: emp.kind === 'police' ? 'police' : emp.kind === 'trucking' ? 'etat' : 'dorywcza',
    contractLabel: `OLX Praca 1 mies. (${emp.employer})`,
    date: save.currentDate,
    netPln: totalPaidPln,
    grossPln: round2(totalPaidPln / 0.74),
    addMonths: 1,
    addShifts: 22,
    monthlyNetPln: basePayPln,
  });

  if (workingState.lastSummary) {
    workingState = {
      ...workingState,
      lastSummary: {
        ...workingState.lastSummary,
        netCashChange: round2(workingState.lastSummary.netCashChange + totalPaidPln),
        highlights: [
          `Przelew wynagrodzenia na konto (${emp.employer} · 1 mies.): +${formatPLN(totalPaidPln)}.`,
          ...workingState.lastSummary.highlights,
        ].slice(0, 6),
      },
    };
  }

  const loyaltyNote =
    effectiveLoyaltyBonusPct > 0
      ? ` + bonus za minigierki +${effectiveLoyaltyBonusPct}% (+${formatPLN(loyaltyBonusPln)})`
      : '';
  const tierNote = unlockedNewLoyaltyTier
    ? ` 🎉 Osiągnięto próg ${loyalty.tiersUnlocked * WORK_MINIGAME_BONUS_STEP} minigierek!`
    : '';

  const payDestLabel = paidInCash
    ? 'Wypłacono w gotówce do ręki — nierejestrowane przez bank'
    : 'Przelano wynagrodzenie na konto bankowe';

  return {
    nextState: workingState,
    basePayPln,
    premiaPln,
    dodatkiPln,
    loyaltyBonusPct: effectiveLoyaltyBonusPct,
    loyaltyBonusPln,
    completedWorkMinigames: nextMinigames,
    totalPaidPln,
    paidInCash,
    message: `${payDestLabel} (${emp.employer} · 1 mies., ${tier.label}): +${formatPLN(totalPaidPln)}${
      effectiveTotalExtraPct > 0
        ? ` (podstawa ${formatPLN(basePayPln)} + premia ${formatPLN(premiaPln)} + dodatki ${formatPLN(dodatkiPln)}${loyaltyNote})`
        : ' (podstawowe wynagrodzenie)'
    }.${tierNote}`,
  };
}
