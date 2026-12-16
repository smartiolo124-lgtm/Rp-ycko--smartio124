import {
  addDaysISO,
  addYearsISO,
  calculateMonthlyInstallment,
  diffDaysISO,
  evaluateLicenseAgeEligibility,
  formatDatePL,
  formatPLN,
  getExactAge,
} from './catalog';
import { calculateLeasingQuote } from './carService';
import { ensureTruckKeyProfile } from './carKeys';
import { awardSkillExperience } from './skillsExperience';
import {
  AI_DRIVER_POOL_TEMPLATES,
  CAT_C_BODY_VARIANTS,
  COMPANY_BASE_TIERS,
  COMPANY_BONUS_POLICIES,
  COMPANY_FOUNDING_COST,
  COMPANY_MIN_KM,
  COMPANY_MIN_ORDERS,
  DIESEL_PRICE_PER_LITER,
  DRIVER_CARD_FEE,
  EU_TACHO_LIMITS,
  generateFreightBoard,
  generateUsedCatCTruckMarket,
  getOnTimeStreakTier,
  getTruckSpecById,
  MEDICAL_EXAM_PRICE,
  OnTimeStreakTier,
  PSYCH_EXAM_PRICE,
  TRAILER_SPECS,
  TRUCK_JOB_OFFERS,
  TRUCKING_COURSE_ORDER,
  TRUCKING_COURSES,
} from './truckingCatalog';
import {
  ActiveFreightOrder,
  AiCompanyDriver,
  CompanyBonusPolicyTier,
  CompanyLedgerEntry,
  ItdInspectionCheckItem,
  ItdInspectionRecord,
  OwnedTruck,
  TachographMode,
  TachographState,
  TachographWarning,
  TrailerTypeId,
  TruckBodyVariantSpec,
  TruckCourseProgress,
  TruckingCourseId,
  TruckingState,
  UsedTruckOffer,
} from './truckingTypes';
import { BankTransaction, SaveGame } from './types';

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function generateTruckPlate(): string {
  const prefixes = ['GD', 'GA', 'WA', 'PO', 'KR', 'DW', 'KT', 'ZS', 'EL', 'WE'];
  const p = prefixes[Math.floor(Math.random() * prefixes.length)];
  const num = Math.floor(10000 + Math.random() * 89999);
  const letters = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  const suffix = letters[Math.floor(Math.random() * letters.length)];
  return `${p} ${num}${suffix}`;
}

function createInitialCourses(): Record<TruckingCourseId, TruckCourseProgress> {
  const res = {} as Record<TruckingCourseId, TruckCourseProgress>;
  for (const id of TRUCKING_COURSE_ORDER) {
    res[id] = {
      courseId: id,
      enrolled: false,
      enrolledDate: null,
      completedLessons: 0,
      theoryPassed: false,
      theoryBestScorePct: 0,
      theoryAttempts: 0,
      practicalPassed: false,
      practicalBestScorePct: 0,
      practicalAttempts: 0,
      completedDate: null,
    };
  }
  return res;
}

function createInitialDriverCandidates(currentDate: string): AiCompanyDriver[] {
  return AI_DRIVER_POOL_TEMPLATES.map((tpl, idx) => ({
    ...tpl,
    id: `cand_${idx}_${tpl.fullName.toLowerCase().replace(/[^a-z]/g, '').slice(0, 6)}`,
    hiredDate: currentDate,
    assignedTruckUid: null,
    totalOrdersCompleted: Math.floor(tpl.experienceYears * 45),
    totalRevenueGenerated: 0,
    status: 'idle_no_truck',
  }));
}

export function createInitialTruckingState(save: SaveGame): TruckingState {
  const licenseNum = `PL/${save.birthDate.slice(2, 4)}${Math.floor(10000 + Math.random() * 89999)}/24`;
  return {
    credentials: {
      licenseNumber: licenseNum,
      hasCatC: false,
      catCIssuedDate: null,
      catCExpiresDate: null,
      hasCatCE: false,
      catCEIssuedDate: null,
      catCEExpiresDate: null,
      hasKod95: false,
      kod95IssuedDate: null,
      kod95ExpiresDate: null,
      hasDriverCard: false,
      driverCardNumber: null,
      driverCardIssuedDate: null,
      driverCardExpiresDate: null,
      hasAdr: false,
      adrIssuedDate: null,
      adrExpiresDate: null,
      hasMedicalExam: false,
      medicalExamDate: null,
      medicalExpiresDate: null,
      hasPsychExam: false,
      psychExamDate: null,
      psychExpiresDate: null,
    },
    courses: createInitialCourses(),
    tachograph: {
      cardInserted: false,
      mode: 'rest',
      currentSpeedKmh: 0,
      continuousDrivingMin: 0,
      breakAccumulatedMin: 0,
      splitBreakFirstPartDone: false,
      dailyDrivingMin: 0,
      dailyWorkMin: 0,
      currentRestBlockMin: 660,
      dailyRestMin: 660,
      extendedDaysUsedThisWeek: 0,
      weeklyDrivingMin: 0,
      previousWeekDrivingMin: 0,
      weeklyRestMin: 2700,
      weekStartDate: save.currentDate,
      lastTickDate: save.currentDate,
      activeInfringements: [],
      warnings: [],
      activityLog: [],
    },
    activeEmployment: null,
    employmentHistory: [],
    freightBoard: generateFreightBoard(save.currentDate, 10),
    freightBoardLastRefreshDate: save.currentDate,
    activeOrder: null,
    completedOrders: [],
    ownedTrucks: [],
    activeTruckUid: null,
    usedTruckMarket: generateUsedCatCTruckMarket(false),
    pendingInspection: null,
    inspectionHistory: [],
    finesHistory: [],
    totalDrivenKm: 0,
    experiencePoints: 0,
    onTimeStreak: 0,
    bestOnTimeStreak: 0,
    totalOnTimeOrders: 0,
    totalLateOrders: 0,
    economy: {
      totalSalaryAndOrdersIncome: 0,
      totalBonuses: 0,
      totalFuelSpent: 0,
      totalTollsSpent: 0,
      totalRepairsSpent: 0,
      totalFinesPaid: 0,
      totalLeasingPaid: 0,
      totalInsurancePaid: 0,
      totalTaxesPaid: 0,
    },
    ledger: [],
    company: {
      founded: false,
      name: '',
      foundedDate: null,
      baseLevel: 1,
      trailers: [],
      drivers: [],
      driverCandidates: createInitialDriverCandidates(save.currentDate),
      activeContractTitle: null,
      activeContractDailyBonus: 0,
      activeContractDaysLeft: 0,
      totalRevenue: 0,
      totalExpenses: 0,
      lastMonthlySettleMonth: null,
      bonusPolicyTier: 'standard',
      punctualityScorePct: 85,
      onTimeDeliveriesCount: 0,
      lateDeliveriesCount: 0,
      totalPunctualityBonusesPln: 0,
    },
    lastMonthlyBillingMonth: null,
  };
}

export function getTruckingState(save: SaveGame): TruckingState {
  if (save.trucking && save.trucking.credentials && save.trucking.tachograph) {
    const t = save.trucking;
    return {
      ...t,
      courses: { ...createInitialCourses(), ...(t.courses || {}) },
      freightBoard:
        Array.isArray(t.freightBoard) && t.freightBoard.length > 0
          ? t.freightBoard
          : generateFreightBoard(save.currentDate, 10),
      usedTruckMarket:
        Array.isArray(t.usedTruckMarket) && t.usedTruckMarket.length > 0
          ? t.usedTruckMarket
          : generateUsedCatCTruckMarket(false),
      onTimeStreak: t.onTimeStreak ?? 0,
      bestOnTimeStreak: t.bestOnTimeStreak ?? 0,
      totalOnTimeOrders: t.totalOnTimeOrders ?? 0,
      totalLateOrders: t.totalLateOrders ?? 0,
      company: {
        ...t.company,
        driverCandidates:
          Array.isArray(t.company?.driverCandidates) && t.company.driverCandidates.length > 0
            ? t.company.driverCandidates
            : createInitialDriverCandidates(save.currentDate),
        drivers: Array.isArray(t.company?.drivers) ? t.company.drivers : [],
        trailers: Array.isArray(t.company?.trailers) ? t.company.trailers : [],
        bonusPolicyTier: t.company?.bonusPolicyTier ?? 'standard',
        punctualityScorePct: t.company?.punctualityScorePct ?? 85,
        onTimeDeliveriesCount: t.company?.onTimeDeliveriesCount ?? 0,
        lateDeliveriesCount: t.company?.lateDeliveriesCount ?? 0,
        totalPunctualityBonusesPln: t.company?.totalPunctualityBonusesPln ?? 0,
      },
      ledger: Array.isArray(t.ledger) ? t.ledger : [],
      completedOrders: Array.isArray(t.completedOrders) ? t.completedOrders : [],
      inspectionHistory: Array.isArray(t.inspectionHistory) ? t.inspectionHistory : [],
      finesHistory: Array.isArray(t.finesHistory) ? t.finesHistory : [],
      employmentHistory: Array.isArray(t.employmentHistory) ? t.employmentHistory : [],
      ownedTrucks: Array.isArray(t.ownedTrucks)
        ? t.ownedTrucks.map((tr) => {
            const spec = getTruckSpecById(tr.specId);
            const fallbackVariant = spec.bodyVariants?.[0] ?? CAT_C_BODY_VARIANTS[tr.specId]?.[0];
            const baseTruck: OwnedTruck = {
              ...tr,
              horsepower: tr.horsepower ?? spec.horsepower,
              displacementL: tr.displacementL ?? spec.displacementL,
              engineLabel: tr.engineLabel ?? spec.engineLabel,
              gearbox: tr.gearbox ?? spec.gearbox,
              axleConfig: tr.axleConfig ?? spec.axleConfig,
              drivetrainLabel: tr.drivetrainLabel ?? spec.drivetrainLabel,
              dmcLabel: tr.dmcLabel ?? spec.dmcLabel,
              requiredLicenseCategory: tr.requiredLicenseCategory ?? spec.requiredLicenseCategory ?? 'CE',
              isSoloRigidTruck: tr.isSoloRigidTruck ?? Boolean(spec.isSoloRigidTruck),
              hasTrailer: tr.hasTrailer ?? (spec.hasTrailer !== false),
              exteriorImage: tr.exteriorImage ?? spec.exteriorImage,
              bodyType: tr.bodyType ?? fallbackVariant?.bodyType,
              bodyTypeLabel: tr.bodyTypeLabel ?? fallbackVariant?.bodyTypeLabel,
              wheelbaseLabel: tr.wheelbaseLabel ?? fallbackVariant?.wheelbaseLabel,
              cargoLengthM: tr.cargoLengthM ?? fallbackVariant?.cargoLengthM,
              cargoWidthM: tr.cargoWidthM ?? fallbackVariant?.cargoWidthM,
              cargoHeightM: tr.cargoHeightM ?? fallbackVariant?.cargoHeightM,
              cargoVolumeM3: tr.cargoVolumeM3 ?? fallbackVariant?.cargoVolumeM3,
              payloadKg: tr.payloadKg ?? fallbackVariant?.payloadKg,
            };
            return ensureTruckKeyProfile(baseTruck);
          })
        : [],
    };
  }
  return createInitialTruckingState(save);
}

// ============================================================================
// INTERNAL BANK / WALLET TRANSACTION HELPERS
// ============================================================================
function applyFinancialFlow(
  save: SaveGame,
  amount: number,
  title: string,
  counterparty: string,
  category: BankTransaction['category'],
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextState: SaveGame; error?: string } {
  const safeAmt = round2(amount);
  const curBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const curCash = round2(save.cashBalance || 0);

  if (safeAmt < 0) {
    const cost = Math.abs(safeAmt);
    if (method === 'cash') {
      if (curCash < cost) {
        return {
          ok: false,
          nextState: save,
          error: `Brak wystarczającej gotówki w portfelu (wymagane ${formatPLN(cost)}).`,
        };
      }
      return {
        ok: true,
        nextState: {
          ...save,
          cashBalance: round2(curCash - cost),
        },
      };
    }
    if (curBank < cost) {
      return {
        ok: false,
        nextState: save,
        error: `Brak wystarczających środków na koncie bankowym (wymagane ${formatPLN(cost)}).`,
      };
    }
  }

  if (method === 'cash' && safeAmt > 0) {
    return {
      ok: true,
      nextState: {
        ...save,
        cashBalance: round2(curCash + safeAmt),
      },
    };
  }

  const nextBank = round2(curBank + safeAmt);
  const tx: BankTransaction = {
    id: uid('tx_trk'),
    date: save.currentDate,
    title,
    counterparty,
    category,
    amount: safeAmt,
    balanceAfter: nextBank,
  };

  return {
    ok: true,
    nextState: {
      ...save,
      balance: nextBank,
      bankBalance: nextBank,
      transactions: [tx, ...(save.transactions || [])].slice(0, 400),
    },
  };
}

function appendLedger(
  t: TruckingState,
  date: string,
  type: 'income' | 'expense',
  category: CompanyLedgerEntry['category'],
  title: string,
  amountPln: number
): TruckingState {
  const amt = round2(Math.abs(amountPln));
  const entry: CompanyLedgerEntry = {
    id: uid('led'),
    date,
    type,
    category,
    title,
    amountPln: amt,
  };
  const eco = { ...t.economy };
  if (category === 'order' || category === 'salary' || category === 'ai_driver') {
    if (type === 'income') eco.totalSalaryAndOrdersIncome = round2(eco.totalSalaryAndOrdersIncome + amt);
  }
  if (category === 'bonus') eco.totalBonuses = round2(eco.totalBonuses + amt);
  if (category === 'fuel') eco.totalFuelSpent = round2(eco.totalFuelSpent + amt);
  if (category === 'tolls') eco.totalTollsSpent = round2(eco.totalTollsSpent + amt);
  if (category === 'repairs') eco.totalRepairsSpent = round2(eco.totalRepairsSpent + amt);
  if (category === 'fines') eco.totalFinesPaid = round2(eco.totalFinesPaid + amt);
  if (category === 'leasing') eco.totalLeasingPaid = round2(eco.totalLeasingPaid + amt);
  if (category === 'insurance') eco.totalInsurancePaid = round2(eco.totalInsurancePaid + amt);
  if (category === 'taxes') eco.totalTaxesPaid = round2(eco.totalTaxesPaid + amt);

  return {
    ...t,
    economy: eco,
    ledger: [entry, ...t.ledger].slice(0, 150),
  };
}

export function playerHasCatB(save: SaveGame): boolean {
  return Boolean(
    save.hasDrivingLicense ||
      save.mord?.documentB?.status === 'issued' ||
      save.mord?.earnedCategories?.includes('B')
  );
}

export function hasPlayerCatCLicense(save: SaveGame): boolean {
  return Boolean(
    save.trucking?.credentials?.hasCatC ||
      save.trucking?.credentials?.hasCatCE ||
      save.mord?.earnedCategories?.includes('C') ||
      save.mord?.earnedCategories?.includes('CE')
  );
}

export function hasPlayerCatCELicense(save: SaveGame): boolean {
  return Boolean(
    save.trucking?.credentials?.hasCatCE ||
      save.mord?.earnedCategories?.includes('CE')
  );
}

export function formatMinutesHHMM(totalMin: number): string {
  const safe = Math.max(0, Math.round(totalMin));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`;
}

// ============================================================================
// 1. DRIVING SCHOOL: MEDICAL, PSYCH, COURSES, LESSONS, EXAMS & DRIVER CARD
// ============================================================================
export function performTruckMedicalExam(
  save: SaveGame,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const fin = applyFinancialFlow(
    save,
    -MEDICAL_EXAM_PRICE,
    'Badania lekarskie kierowcy zawodowego (kat. C/C+E)',
    'Medycyna Pracy · Przychodnia Transportowa',
    'education',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków.' };

  const expires = addYearsISO(save.currentDate, 5);
  const nextT: TruckingState = {
    ...t,
    credentials: {
      ...t.credentials,
      hasMedicalExam: true,
      medicalExamDate: save.currentDate,
      medicalExpiresDate: expires,
    },
  };
  return {
    ok: true,
    nextState: { ...fin.nextState, trucking: nextT },
    message: `Badania lekarskie zaliczone! Orzeczenie ważne do ${expires}.`,
  };
}

export function performTruckPsychExam(
  save: SaveGame,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const fin = applyFinancialFlow(
    save,
    -PSYCH_EXAM_PRICE,
    'Badania psychologiczne (psychotesty dla kierowców)',
    'Pracownia Psychologii Transportu',
    'education',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków.' };

  const expires = addYearsISO(save.currentDate, 5);
  const nextT: TruckingState = {
    ...t,
    credentials: {
      ...t.credentials,
      hasPsychExam: true,
      psychExamDate: save.currentDate,
      psychExpiresDate: expires,
    },
  };
  return {
    ok: true,
    nextState: { ...fin.nextState, trucking: nextT },
    message: `Psychotesty zaliczone pozytywnie! Ważność do ${expires}.`,
  };
}

export function checkCoursePrerequisites(
  save: SaveGame,
  courseId: TruckingCourseId
): { ok: boolean; missing: string[] } {
  const spec = TRUCKING_COURSES[courseId];
  const t = getTruckingState(save);
  const ageCheck = evaluateLicenseAgeEligibility(save.birthDate, save.currentDate, spec.minAge);
  const missing: string[] = [];

  if (!ageCheck.canEnrollAndTakeExam) {
    missing.push(
      `Wiek do zapisu: min. ${ageCheck.enrollMinAgeLabel} (3 mies. przed ukończeniem ${spec.minAge} lat — od ${formatDatePL(ageCheck.enrollEligibleDate)}; masz ${ageCheck.currentAgeLabel})`
    );
  }
  if (spec.requiresCatB && !playerHasCatB(save)) {
    missing.push('Prawo jazdy kat. B (zdaj i odbierz w MORD)');
  }
  if (spec.requiresMedical && !t.credentials.hasMedicalExam) {
    missing.push('Aktualne badania lekarskie');
  }
  if (spec.requiresPsych && !t.credentials.hasPsychExam) {
    missing.push('Aktualne badania psychologiczne (psychotesty)');
  }
  for (const pre of spec.prerequisiteCourseIds) {
    const preSpec = TRUCKING_COURSES[pre];
    const hasPre =
      (pre === 'cat_c' && t.credentials.hasCatC) ||
      (pre === 'cat_ce' && t.credentials.hasCatCE) ||
      (pre === 'kod_95' && t.credentials.hasKod95) ||
      (pre === 'adr' && t.credentials.hasAdr);
    if (!hasPre) {
      missing.push(`Odebrane uprawnienia: ${preSpec.shortTitle}`);
    }
  }
  return { ok: missing.length === 0, missing };
}

export function enrollTruckingCourse(
  save: SaveGame,
  courseId: TruckingCourseId,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const spec = TRUCKING_COURSES[courseId];
  const prog = t.courses[courseId];

  if (prog.enrolled) {
    return { ok: false, nextState: save, message: `Jesteś już zapisany na kurs ${spec.shortTitle}.` };
  }
  const pre = checkCoursePrerequisites(save, courseId);
  if (!pre.ok) {
    return {
      ok: false,
      nextState: save,
      message: `Brakujące wymagania: ${pre.missing.join(', ')}.`,
    };
  }

  const fin = applyFinancialFlow(
    save,
    -spec.price,
    `Kurs nauki jazdy: ${spec.title}`,
    'OSK Transport-Pro · Szkoła Jazdy Ciężarówką',
    'education',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków.' };

  const nextT: TruckingState = {
    ...t,
    courses: {
      ...t.courses,
      [courseId]: {
        ...prog,
        enrolled: true,
        enrolledDate: save.currentDate,
      },
    },
  };
  return {
    ok: true,
    nextState: { ...fin.nextState, trucking: nextT },
    message: `Zapisano na kurs ${spec.shortTitle} (${formatPLN(spec.price)}). Ukończ lekcje i zdaj egzaminy, aby uzyskać uprawnienia.`,
  };
}

export function completeCourseLesson(
  save: SaveGame,
  courseId: TruckingCourseId
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const spec = TRUCKING_COURSES[courseId];
  const prog = t.courses[courseId];

  if (!prog.enrolled) {
    return { ok: false, nextState: save, message: 'Najpierw zapisz się na ten kurs.' };
  }
  if (prog.completedLessons >= spec.totalTheoryLessons) {
    return { ok: false, nextState: save, message: 'Wszystkie lekcje teoretyczne tego kursu zostały już ukończone.' };
  }

  const nextCount = prog.completedLessons + 1;
  const nextT: TruckingState = {
    ...t,
    courses: {
      ...t.courses,
      [courseId]: {
        ...prog,
        completedLessons: nextCount,
      },
    },
    experiencePoints: t.experiencePoints + 15,
  };
  return {
    ok: true,
    nextState: {
      ...save,
      knowledge: clamp((save.knowledge || 50) + 1, 0, 100),
      energy: clamp((save.energy || 80) - 4, 0, 100),
      trucking: nextT,
    },
    message: `Ukończono lekcję ${nextCount}/${spec.totalTheoryLessons} kursu ${spec.shortTitle}.`,
  };
}

function maybeGrantCourseCredential(
  save: SaveGame,
  t: TruckingState,
  courseId: TruckingCourseId
): { nextT: TruckingState; granted: boolean; blockedByMinAge?: boolean; fullMinAgeDate?: string } {
  const prog = t.courses[courseId];
  if (!prog.practicalPassed) {
    return { nextT: t, granted: false };
  }
  const spec = TRUCKING_COURSES[courseId];
  const ageCheck = evaluateLicenseAgeEligibility(save.birthDate, save.currentDate, spec.minAge);
  if (!ageCheck.canPickupDocument) {
    return {
      nextT: t,
      granted: false,
      blockedByMinAge: true,
      fullMinAgeDate: ageCheck.fullMinAgeDate,
    };
  }
  const exp = addYearsISO(save.currentDate, spec.validityYears);
  const cred = { ...t.credentials };
  let newlyGranted = false;

  if (courseId === 'cat_c' && !cred.hasCatC) {
    cred.hasCatC = true;
    cred.catCIssuedDate = save.currentDate;
    cred.catCExpiresDate = exp;
    newlyGranted = true;
  } else if (courseId === 'cat_ce' && !cred.hasCatCE) {
    cred.hasCatCE = true;
    cred.catCEIssuedDate = save.currentDate;
    cred.catCEExpiresDate = exp;
    newlyGranted = true;
  } else if (courseId === 'kod_95' && !cred.hasKod95) {
    cred.hasKod95 = true;
    cred.kod95IssuedDate = save.currentDate;
    cred.kod95ExpiresDate = exp;
    newlyGranted = true;
  } else if (courseId === 'adr' && !cred.hasAdr) {
    cred.hasAdr = true;
    cred.adrIssuedDate = save.currentDate;
    cred.adrExpiresDate = exp;
    newlyGranted = true;
  }

  return {
    granted: newlyGranted,
    nextT: {
      ...t,
      credentials: cred,
      experiencePoints: t.experiencePoints + (newlyGranted ? 120 : 0),
      courses: {
        ...t.courses,
        [courseId]: {
          ...prog,
          completedDate: prog.completedDate || save.currentDate,
        },
      },
    },
  };
}

export function collectTruckingCourseCredential(
  save: SaveGame,
  courseId: TruckingCourseId
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const spec = TRUCKING_COURSES[courseId];
  const prog = t.courses[courseId];

  if (!prog.practicalPassed) {
    return {
      ok: false,
      nextState: save,
      message: `Najpierw zdaj egzamin praktyczny na placu manewrowym kursu ${spec.shortTitle}.`,
    };
  }

  const ageCheck = evaluateLicenseAgeEligibility(save.birthDate, save.currentDate, spec.minAge);
  if (!ageCheck.canPickupDocument) {
    return {
      ok: false,
      nextState: save,
      message: `Odbiór uprawnień ${spec.shortTitle} wymaga ukończenia pełnych ${spec.minAge} lat (możliwy od ${formatDatePL(ageCheck.fullMinAgeDate)}, pozostało ${ageCheck.daysUntilFullAge} dni). Twój obecny wiek: ${ageCheck.currentAgeLabel}.`,
    };
  }

  const grantRes = maybeGrantCourseCredential(save, t, courseId);
  if (!grantRes.granted) {
    return {
      ok: false,
      nextState: save,
      message: `Uprawnienia ${spec.shortTitle} są już aktywne na Twoim koncie kierowcy.`,
    };
  }

  const nextSave: SaveGame = {
    ...save,
    trucking: grantRes.nextT,
    events: [
      {
        id: uid('ev_trk_cred'),
        date: save.currentDate,
        title: `Odebrano uprawnienia zawodowe: ${spec.shortTitle}`,
        description: `Po osiągnięciu wymaganego wieku (${spec.minAge} lat) wydano oficjalne uprawnienia ${spec.title}.`,
        tone: 'positive' as const,
      },
      ...(save.events || []),
    ].slice(0, 120),
  };

  return {
    ok: true,
    nextState: nextSave,
    message: `Odebrano oficjalne uprawnienia: ${spec.shortTitle}!`,
  };
}

export function submitCourseTheoryExam(
  save: SaveGame,
  courseId: TruckingCourseId,
  selectedIndices: number[],
  payMethod: 'bank' | 'cash' = 'bank',
  drawnQuestions?: { id: string; correctIndex: number }[]
): { ok: boolean; passed: boolean; scorePct: number; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const spec = TRUCKING_COURSES[courseId];
  const prog = t.courses[courseId];

  if (!prog.enrolled) {
    return { ok: false, passed: false, scorePct: 0, nextState: save, message: 'Najpierw zapisz się na ten kurs.' };
  }
  if (prog.completedLessons < spec.totalTheoryLessons) {
    return {
      ok: false,
      passed: false,
      scorePct: 0,
      nextState: save,
      message: `Ukończ wszystkie lekcje teoretyczne (${prog.completedLessons}/${spec.totalTheoryLessons}) przed podejściem do egzaminu.`,
    };
  }

  let workingSave = save;
  // First attempt is included in course tuition; retakes cost retakeExamFee
  if (prog.theoryAttempts > 0 && !prog.theoryPassed) {
    const fin = applyFinancialFlow(
      save,
      -spec.retakeExamFee,
      `Opłata za poprawkowy egzamin teoretyczny (${spec.shortTitle})`,
      'Ośrodek Egzaminacyjny · OSK Transport',
      'education',
      payMethod
    );
    if (!fin.ok) {
      return { ok: false, passed: false, scorePct: 0, nextState: save, message: fin.error || 'Brak środków na poprawkę.' };
    }
    workingSave = fin.nextState;
  }

  const questionsToGrade = drawnQuestions && drawnQuestions.length > 0 ? drawnQuestions : spec.theoryQuestions;
  const totalQ = questionsToGrade.length;
  let correct = 0;
  questionsToGrade.forEach((q, idx) => {
    if (selectedIndices[idx] === q.correctIndex) correct++;
  });
  const scorePct = Math.round((correct / totalQ) * 100);
  const passed = scorePct >= spec.theoryPassPct;

  let nextT: TruckingState = {
    ...t,
    courses: {
      ...t.courses,
      [courseId]: {
        ...prog,
        theoryAttempts: prog.theoryAttempts + 1,
        theoryBestScorePct: Math.max(prog.theoryBestScorePct, scorePct),
        theoryPassed: prog.theoryPassed || passed,
      },
    },
  };

  const grantRes = maybeGrantCourseCredential(workingSave, nextT, courseId);
  nextT = grantRes.nextT;

  return {
    ok: true,
    passed,
    scorePct,
    nextState: { ...workingSave, trucking: nextT },
    message: passed
      ? grantRes.granted
        ? `Egzamin teoretyczny ZDANY (${scorePct}%)! Zdobyłeś oficjalne uprawnienia: ${spec.shortTitle}!`
        : `Egzamin teoretyczny ZDANY (${scorePct}% — ${correct}/${totalQ})! Teraz podejdź do egzaminu praktycznego na placu manewrowym.`
      : `Egzamin teoretyczny NIEZDANY (${scorePct}%, wymagane ${spec.theoryPassPct}%). Możesz podejść ponownie za ${formatPLN(spec.retakeExamFee)}.`,
  };
}

export function submitCoursePracticalExam(
  save: SaveGame,
  courseId: TruckingCourseId,
  selectedOptionIndices: number[],
  payMethod: 'bank' | 'cash' = 'bank',
  drawnTasks?: { id: string; options: { label: string; isCorrect: boolean }[] }[]
): { ok: boolean; passed: boolean; scorePct: number; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const spec = TRUCKING_COURSES[courseId];
  const prog = t.courses[courseId];

  if (!prog.enrolled) {
    return { ok: false, passed: false, scorePct: 0, nextState: save, message: 'Najpierw zapisz się na ten kurs.' };
  }

  let workingSave = save;
  if (prog.practicalAttempts > 0 && !prog.practicalPassed) {
    const fin = applyFinancialFlow(
      save,
      -spec.retakeExamFee,
      `Opłata za poprawkowy egzamin praktyczny (${spec.shortTitle})`,
      'Ośrodek Egzaminacyjny · OSK Transport',
      'education',
      payMethod
    );
    if (!fin.ok) {
      return { ok: false, passed: false, scorePct: 0, nextState: save, message: fin.error || 'Brak środków na poprawkę.' };
    }
    workingSave = fin.nextState;
  }

  const tasksToGrade = drawnTasks && drawnTasks.length > 0 ? drawnTasks : spec.practicalTasks;
  const totalTasks = tasksToGrade.length;
  let correct = 0;
  tasksToGrade.forEach((task, idx) => {
    const chosen = task.options[selectedOptionIndices[idx]];
    if (chosen?.isCorrect) correct++;
  });
  const scorePct = Math.round((correct / totalTasks) * 100);
  const passed = scorePct >= spec.practicalPassPct;

  let nextT: TruckingState = {
    ...t,
    courses: {
      ...t.courses,
      [courseId]: {
        ...prog,
        practicalAttempts: prog.practicalAttempts + 1,
        practicalBestScorePct: Math.max(prog.practicalBestScorePct, scorePct),
        practicalPassed: prog.practicalPassed || passed,
      },
    },
  };

  const grantRes = maybeGrantCourseCredential(workingSave, nextT, courseId);
  nextT = grantRes.nextT;

  let nextSave: SaveGame = { ...workingSave, trucking: nextT };
  if (grantRes.granted) {
    nextSave = {
      ...nextSave,
      events: [
        {
          id: uid('ev_trk_cred'),
          date: save.currentDate,
          title: `Uzyskano uprawnienia zawodowe: ${spec.shortTitle}`,
          description: `Pomyślnie zdałeś egzamin na placu manewrowym kursu ${spec.title}. Dokument zapisano w profilu kierowcy.`,
          tone: 'positive' as const,
        },
        ...(nextSave.events || []),
      ].slice(0, 120),
    };
  }

  return {
    ok: true,
    passed,
    scorePct,
    nextState: nextSave,
    message: passed
      ? grantRes.blockedByMinAge && grantRes.fullMinAgeDate
        ? `Egzamin praktyczny ZDANY (${scorePct}%)! Zgodnie z przepisami odbiór uprawnień ${spec.shortTitle} będzie możliwy po ukończeniu pełnych ${spec.minAge} lat (od ${formatDatePL(grantRes.fullMinAgeDate)}).`
        : `Egzamin praktyczny ZDANY (${scorePct}%)! Przyznano oficjalne uprawnienia: ${spec.shortTitle}.`
      : `Egzamin praktyczny NIEZDANY (${scorePct}%, wymagane ${spec.practicalPassPct}%). Możesz podejść ponownie za ${formatPLN(spec.retakeExamFee)}.`,
  };
}

export function orderDriverCard(
  save: SaveGame,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (t.credentials.hasDriverCard) {
    return { ok: false, nextState: save, message: 'Posiadasz już ważną Kartę Kierowcy.' };
  }
  if (!t.credentials.hasCatC) {
    return { ok: false, nextState: save, message: 'Do wyrobienia Karty Kierowcy wymagane jest prawo jazdy kat. C.' };
  }
  const fin = applyFinancialFlow(
    save,
    -DRIVER_CARD_FEE,
    'Wniosek o wydanie Karty Kierowcy do tachografu cyfrowego',
    'PWPW S.A. · System Tachografów',
    'education',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków.' };

  const cardNum = `PL000${Math.floor(10000000 + Math.random() * 89999999)}000`;
  const expires = addYearsISO(save.currentDate, 5);
  const nextT: TruckingState = {
    ...t,
    credentials: {
      ...t.credentials,
      hasDriverCard: true,
      driverCardNumber: cardNum,
      driverCardIssuedDate: save.currentDate,
      driverCardExpiresDate: expires,
    },
    tachograph: {
      ...t.tachograph,
      cardInserted: true,
    },
  };
  return {
    ok: true,
    nextState: { ...fin.nextState, trucking: nextT },
    message: `Wydano Kartę Kierowcy nr ${cardNum} (ważna do ${expires}) i umieszczono ją w slocie tachografu.`,
  };
}

// ============================================================================
// 2. EU 561/2006 DIGITAL TACHOGRAPH ENGINE (REAL GAME SIMULATION TIME)
// ============================================================================
function evaluateTachoInfringements(
  tacho: TachographState,
  date: string,
  timeMinutes: number
): TachographState {
  const infringements: string[] = [];
  const newWarnings: TachographWarning[] = [...tacho.warnings];

  const pushWarn = (
    code: TachographWarning['code'],
    severity: 'warning' | 'violation',
    message: string
  ) => {
    const already = newWarnings[0]?.code === code && newWarnings[0]?.date === date;
    if (!already) {
      newWarnings.unshift({
        id: uid('tw'),
        date,
        timeMinutes,
        code,
        severity,
        message,
      });
    }
  };

  if (tacho.mode === 'driving' && !tacho.cardInserted) {
    infringements.push('Jazda bez włożonej Karty Kierowcy w tachografie!');
    pushWarn('NO_CARD', 'violation', 'Jazda bez karty kierowcy — ciężkie naruszenie ITD (2 000 zł).');
  }

  if (tacho.continuousDrivingMin > EU_TACHO_LIMITS.CONTINUOUS_DRIVE_MAX_MIN) {
    const over = Math.round(tacho.continuousDrivingMin - EU_TACHO_LIMITS.CONTINUOUS_DRIVE_MAX_MIN);
    infringements.push(`Przekroczony czas jazdy ciągłej 4h30m o ${over} min!`);
    pushWarn('CONTINUOUS_45H', 'violation', `Przekroczono 4,5h jazdy ciągłej o ${over} min — wymagana pauza 45 min!`);
  } else if (tacho.continuousDrivingMin >= EU_TACHO_LIMITS.CONTINUOUS_DRIVE_MAX_MIN - 30) {
    pushWarn('CONTINUOUS_45H', 'warning', 'Zbliżasz się do 4h30m ciągłej jazdy — zaplanuj 45 min przerwy.');
  }

  const dailyLimit =
    tacho.extendedDaysUsedThisWeek < EU_TACHO_LIMITS.MAX_EXTENDED_DAYS_PER_WEEK
      ? EU_TACHO_LIMITS.DAILY_DRIVE_EXT_MIN
      : EU_TACHO_LIMITS.DAILY_DRIVE_STD_MIN;

  if (tacho.dailyDrivingMin > dailyLimit) {
    const over = Math.round(tacho.dailyDrivingMin - dailyLimit);
    infringements.push(`Przekroczony dzienny limit jazdy (${dailyLimit / 60}h) o ${over} min!`);
    pushWarn('DAILY_9H_10H', 'violation', `Przekroczono dzienny limit jazdy o ${over} min.`);
  }

  if (tacho.weeklyDrivingMin > EU_TACHO_LIMITS.WEEKLY_DRIVE_MAX_MIN) {
    infringements.push('Przekroczony tygodniowy limit jazdy 56h!');
    pushWarn('WEEKLY_56H', 'violation', 'Przekroczono tygodniowy limit 56 godzin jazdy.');
  }

  if (tacho.weeklyDrivingMin + tacho.previousWeekDrivingMin > EU_TACHO_LIMITS.BIWEEKLY_DRIVE_MAX_MIN) {
    infringements.push('Przekroczony dwutygodniowy limit jazdy 90h!');
    pushWarn('BIWEEKLY_90H', 'violation', 'Przekroczono dwutygodniowy limit 90 godzin jazdy.');
  }

  return {
    ...tacho,
    activeInfringements: infringements,
    warnings: newWarnings.slice(0, 30),
  };
}

export function toggleTachographCard(save: SaveGame): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (!t.credentials.hasDriverCard) {
    return { ok: false, nextState: save, message: 'Nie posiadasz jeszcze Karty Kierowcy! Wyrób ją w zakładce „Moje uprawnienia”.' };
  }
  const nextInserted = !t.tachograph.cardInserted;
  const nextTacho = evaluateTachoInfringements(
    { ...t.tachograph, cardInserted: nextInserted },
    save.currentDate,
    save.currentTimeMinutes
  );
  return {
    ok: true,
    nextState: { ...save, trucking: { ...t, tachograph: nextTacho } },
    message: nextInserted
      ? `Włożono Kartę Kierowcy (${t.credentials.driverCardNumber}) do slotu 1 tachografu.`
      : 'Wyjęto Kartę Kierowcy z tachografu.',
  };
}

export function setTachographMode(
  save: SaveGame,
  mode: TachographMode
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const modeLabels: Record<TachographMode, string> = {
    driving: 'Jazda',
    other_work: 'Inna praca',
    availability: 'Dyspozycyjność',
    rest: 'Odpoczynek',
  };
  let nextOrder = t.activeOrder;
  if (nextOrder && mode !== 'driving' && nextOrder.isDrivingNow) {
    nextOrder = { ...nextOrder, isDrivingNow: false };
  }
  const nextTacho = evaluateTachoInfringements(
    {
      ...t.tachograph,
      mode,
      currentSpeedKmh: mode === 'driving' ? Math.max(t.tachograph.currentSpeedKmh, 78) : 0,
    },
    save.currentDate,
    save.currentTimeMinutes
  );
  return {
    ok: true,
    nextState: {
      ...save,
      trucking: {
        ...t,
        tachograph: nextTacho,
        activeOrder: nextOrder,
      },
    },
    message: `Przełączono tryb tachografu na: ${modeLabels[mode]}.`,
  };
}

export function applyTachographMinutes(
  tacho: TachographState,
  minutes: number,
  date: string,
  startTimeMin: number,
  endTimeMin: number,
  speedKmh: number,
  note?: string
): TachographState {
  if (minutes <= 0) return tacho;
  let next = { ...tacho };

  if (next.mode === 'driving') {
    const prevDaily = next.dailyDrivingMin;
    next.continuousDrivingMin = round2(next.continuousDrivingMin + minutes);
    next.dailyDrivingMin = round2(next.dailyDrivingMin + minutes);
    next.dailyWorkMin = round2(next.dailyWorkMin + minutes);
    next.weeklyDrivingMin = round2(next.weeklyDrivingMin + minutes);
    next.currentRestBlockMin = 0;
    next.currentSpeedKmh = speedKmh;
    // Track crossing 9h into 10h extended driving day
    if (prevDaily <= EU_TACHO_LIMITS.DAILY_DRIVE_STD_MIN && next.dailyDrivingMin > EU_TACHO_LIMITS.DAILY_DRIVE_STD_MIN) {
      next.extendedDaysUsedThisWeek = next.extendedDaysUsedThisWeek + 1;
    }
  } else if (next.mode === 'other_work') {
    next.dailyWorkMin = round2(next.dailyWorkMin + minutes);
    next.currentRestBlockMin = 0;
    next.currentSpeedKmh = 0;
  } else if (next.mode === 'availability') {
    next.currentSpeedKmh = 0;
    // Availability doesn't count as driving, doesn't break split rest
  } else {
    // REST MODE (Odpoczynek)
    next.currentSpeedKmh = 0;
    next.currentRestBlockMin = round2(next.currentRestBlockMin + minutes);
    next.dailyRestMin = round2(next.dailyRestMin + minutes);
    next.weeklyRestMin = round2(next.weeklyRestMin + minutes);
    next.breakAccumulatedMin = round2(next.breakAccumulatedMin + minutes);

    // EU 561/2006 break rules: 45 min continuous OR 15 min + 30 min split resets 4.5h driving block!
    if (next.currentRestBlockMin >= EU_TACHO_LIMITS.REQUIRED_BREAK_MIN) {
      next.continuousDrivingMin = 0;
      next.breakAccumulatedMin = 0;
      next.splitBreakFirstPartDone = false;
    } else if (
      next.splitBreakFirstPartDone &&
      next.currentRestBlockMin >= EU_TACHO_LIMITS.SPLIT_BREAK_PART2_MIN
    ) {
      next.continuousDrivingMin = 0;
      next.breakAccumulatedMin = 0;
      next.splitBreakFirstPartDone = false;
    } else if (
      !next.splitBreakFirstPartDone &&
      next.currentRestBlockMin >= EU_TACHO_LIMITS.SPLIT_BREAK_PART1_MIN
    ) {
      next.splitBreakFirstPartDone = true;
    }

    // EU Daily Rest (>= 9h reduced / 11h regular) resets daily driving counter
    if (next.currentRestBlockMin >= EU_TACHO_LIMITS.DAILY_REST_REDUCED_MIN) {
      next.dailyDrivingMin = 0;
      next.dailyWorkMin = 0;
    }
    // EU Weekly Rest (>= 24h) refreshes weekly rest compliance
    if (next.currentRestBlockMin >= EU_TACHO_LIMITS.WEEKLY_REST_REDUCED_MIN) {
      next.dailyDrivingMin = 0;
      next.dailyWorkMin = 0;
      next.continuousDrivingMin = 0;
    }
  }

  // Merge consecutive identical mode log entries or append new entry
  const log = [...next.activityLog];
  const last = log[0];
  if (last && last.date === date && last.mode === next.mode && (!note || last.note === note)) {
    log[0] = {
      ...last,
      endTimeMinutes: endTimeMin,
      durationMinutes: round2(last.durationMinutes + minutes),
    };
  } else {
    log.unshift({
      id: uid('tlog'),
      date,
      startTimeMinutes: startTimeMin,
      endTimeMinutes: endTimeMin,
      durationMinutes: round2(minutes),
      mode: next.mode,
      note:
        note ||
        (next.mode === 'driving'
          ? 'Prowadzenie pojazdu ciężarowego'
          : next.mode === 'other_work'
            ? 'Załadunek / czynności służbowe'
            : next.mode === 'availability'
              ? 'Oczekiwanie / dyspozycyjność'
              : 'Odpoczynek / przerwa'),
    });
  }
  next.activityLog = log.slice(0, 60);
  next.lastTickDate = date;

  return evaluateTachoInfringements(next, date, endTimeMin);
}

// ============================================================================
// 3. REAL-TIME SIMULATION TICK HOOKS (CALLED BY advanceGameMinutes & advanceDays)
// ============================================================================
export function tickTruckingMinutes(
  save: SaveGame,
  minutesAdded: number,
  liveOptions?: { speedOverrideKmh?: number; extraCargoDamagePct?: number }
): SaveGame {
  if (!save.trucking || minutesAdded <= 0) return save;
  let t = getTruckingState(save);
  const startTime = save.currentTimeMinutes;
  const endTime = (startTime + minutesAdded) % 1440;

  // Check weekly rollover (every 7 days)
  if (diffDaysISO(t.tachograph.weekStartDate, save.currentDate) >= 7) {
    t = {
      ...t,
      tachograph: {
        ...t.tachograph,
        previousWeekDrivingMin: t.tachograph.weeklyDrivingMin,
        weeklyDrivingMin: 0,
        extendedDaysUsedThisWeek: 0,
        weeklyRestMin: 0,
        weekStartDate: save.currentDate,
      },
    };
  }

  let nextSave = save;
  let activeOrder = t.activeOrder;
  let ownedTrucks = [...t.ownedTrucks];
  let totalDrivenKm = t.totalDrivenKm;
  let pendingInspection = t.pendingInspection;

  // Active freight order progression while driving
  if (activeOrder) {
    const nextElapsed = activeOrder.elapsedMinutes + minutesAdded;
    let nextDist = activeOrder.distanceCompletedKm;
    let isDriving = activeOrder.isDrivingNow && !pendingInspection;
    let fuelUsed = activeOrder.fuelUsedLiters;
    let damagePct = clamp(
      round2(activeOrder.cargoDamagePct + Math.max(0, liveOptions?.extraCargoDamagePct ?? 0)),
      0,
      100
    );
    let reeferTemp = activeOrder.reeferCurrentTempC;
    let speedKmh = 0;

    // Reefer temperature physics (drifts toward ambient +18C if unit off!)
    if (activeOrder.reeferTargetTempC !== null) {
      const curTemp = reeferTemp ?? activeOrder.reeferTargetTempC;
      if (activeOrder.reeferUnitOn) {
        const diff = activeOrder.reeferTargetTempC - curTemp;
        reeferTemp = round2(curTemp + clamp(diff, -0.4 * minutesAdded, 0.4 * minutesAdded));
      } else {
        reeferTemp = round2(Math.min(20, curTemp + 0.14 * minutesAdded));
        if (Math.abs(reeferTemp - activeOrder.reeferTargetTempC) > 4) {
          damagePct = clamp(round2(damagePct + 0.18 * minutesAdded), 0, 100);
        }
      }
    }

    if (isDriving && nextDist < activeOrder.distanceKm) {
      const orderTruckUid = activeOrder.truckUid;
      const playerTruckIdx = orderTruckUid
        ? ownedTrucks.findIndex((tr) => tr.uid === orderTruckUid)
        : -1;
      const playerTruck = playerTruckIdx >= 0 ? ownedTrucks[playerTruckIdx] : null;
      const spec = playerTruck ? getTruckSpecById(playerTruck.specId) : null;

      // Stop if owned truck out of fuel or broken down
      if (playerTruck && playerTruck.fuelLiters <= 1) {
        isDriving = false;
      } else if (playerTruck && playerTruck.conditionPct <= 5) {
        isDriving = false;
      } else if (liveOptions?.speedOverrideKmh !== undefined && liveOptions.speedOverrideKmh <= 0.5) {
        // Vehicle stopped temporarily in live scenario (shoulder/traffic light)
        speedKmh = 0;
      } else {
        const baseSpeed = playerTruck
          ? playerTruck.conditionPct < 45
            ? 64
            : 82
          : 78;
        speedKmh =
          liveOptions?.speedOverrideKmh !== undefined
            ? clamp(liveOptions.speedOverrideKmh, 0, 95)
            : baseSpeed;
        const kmStep = round2((speedKmh / 60) * minutesAdded);
        const actualKm = Math.min(activeOrder.distanceKm - nextDist, kmStep);
        nextDist = round2(nextDist + actualKm);
        totalDrivenKm = round2(totalDrivenKm + actualKm);

        // Fuel consumption
        const consLPer100 = spec ? spec.fuelConsumptionLPer100Km : 28.5;
        const litersBurned = round2((actualKm / 100) * consLPer100);
        fuelUsed = round2(fuelUsed + litersBurned);

        if (playerTruck && playerTruckIdx >= 0) {
          ownedTrucks[playerTruckIdx] = {
            ...playerTruck,
            mileageKm: round2(playerTruck.mileageKm + actualKm),
            fuelLiters: round2(Math.max(0, playerTruck.fuelLiters - litersBurned)),
            conditionPct: clamp(round2(playerTruck.conditionPct - actualKm * 0.012), 0, 100),
          };
        }

        // Unsecured cargo causes cargo damage over distance
        if (!activeOrder.cargoSecured) {
          damagePct = clamp(round2(damagePct + actualKm * 0.11), 0, 100);
        }

        // Auto-pause when destination reached
        if (nextDist >= activeOrder.distanceKm) {
          isDriving = false;
          speedKmh = 0;
        }

        // Random ITD / Police roadside inspection (~1.2% chance per ~25 km, max 2 per trip)
        if (
          isDriving &&
          !pendingInspection &&
          activeOrder.inspectionsThisTrip < 2 &&
          nextDist > 25 &&
          nextDist < activeOrder.distanceKm - 15
        ) {
          const checkProb = Math.min(0.12, (actualKm / 520));
          if (Math.random() < checkProb) {
            isDriving = false;
            speedKmh = 0;
            activeOrder = {
              ...activeOrder,
              elapsedMinutes: nextElapsed,
              distanceCompletedKm: nextDist,
              isDrivingNow: false,
              fuelUsedLiters: fuelUsed,
              cargoDamagePct: damagePct,
              reeferCurrentTempC: reeferTemp,
              inspectionsThisTrip: activeOrder.inspectionsThisTrip + 1,
            };
            const preState: SaveGame = {
              ...nextSave,
              trucking: {
                ...t,
                ownedTrucks,
                totalDrivenKm,
                activeOrder,
                tachograph: applyTachographMinutes(
                  { ...t.tachograph, mode: 'driving' },
                  minutesAdded,
                  save.currentDate,
                  startTime,
                  endTime,
                  baseSpeed,
                  `Trasa: ${activeOrder.originCity} → ${activeOrder.destinationCity}`
                ),
              },
            };
            const insp = buildRoadsideInspection(
              preState,
              Math.random() < 0.72 ? 'ITD' : 'Policja Drogowa'
            );
            return {
              ...preState,
              trucking: {
                ...preState.trucking!,
                pendingInspection: insp,
                tachograph: {
                  ...preState.trucking!.tachograph,
                  mode: 'other_work',
                  currentSpeedKmh: 0,
                },
              },
            };
          }
        }
      }
    }

    activeOrder = {
      ...activeOrder,
      elapsedMinutes: nextElapsed,
      distanceCompletedKm: nextDist,
      isDrivingNow: isDriving,
      fuelUsedLiters: fuelUsed,
      cargoDamagePct: damagePct,
      reeferCurrentTempC: reeferTemp,
    };

    const tachoModeForTick: TachographMode = isDriving
      ? 'driving'
      : t.tachograph.mode === 'driving'
        ? 'other_work'
        : t.tachograph.mode;

    t = {
      ...t,
      activeOrder,
      ownedTrucks,
      totalDrivenKm,
      tachograph: applyTachographMinutes(
        { ...t.tachograph, mode: tachoModeForTick },
        minutesAdded,
        save.currentDate,
        startTime,
        endTime,
        speedKmh,
        isDriving ? `Trasa: ${activeOrder.originCity} → ${activeOrder.destinationCity}` : undefined
      ),
    };
  } else {
    // No active freight order — still track real simulation time in tachograph (usually rest/other_work)
    const effectiveMode: TachographMode =
      t.tachograph.mode === 'driving' ? 'rest' : t.tachograph.mode;
    t = {
      ...t,
      tachograph: applyTachographMinutes(
        { ...t.tachograph, mode: effectiveMode },
        minutesAdded,
        save.currentDate,
        startTime,
        endTime,
        0
      ),
    };
  }

  return {
    ...nextSave,
    trucking: t,
  };
}

export function tickTruckingDaily(
  save: SaveGame,
  nextDate: string
): { nextState: SaveGame; highlights: string[] } {
  if (!save.trucking) return { nextState: save, highlights: [] };
  let t = getTruckingState(save);
  let workingSave = save;
  const highlights: string[] = [];

  // 1. Refresh freight board every 2 days
  if (diffDaysISO(t.freightBoardLastRefreshDate, nextDate) >= 2) {
    t = {
      ...t,
      freightBoard: generateFreightBoard(nextDate, 10),
      freightBoardLastRefreshDate: nextDate,
    };
  }

  // 2. Company AI Drivers daily revenue & punctuality bonus simulation
  if (t.company.founded && t.company.drivers.length > 0) {
    const baseSpec =
      COMPANY_BASE_TIERS.find((b) => b.level === t.company.baseLevel) || COMPANY_BASE_TIERS[0];
    const policyTier: CompanyBonusPolicyTier = t.company.bonusPolicyTier ?? 'standard';
    const policySpec = COMPANY_BONUS_POLICIES[policyTier];
    let companyPunctuality = t.company.punctualityScorePct ?? 85;
    let onTimeAdds = 0;
    let lateAdds = 0;
    let dailyCompanyGross = 0;
    let dailyPunctualityBonusGross = 0;
    let dailyDriverBonusPayout = 0;
    let dailyFuelAndToll = 0;

    const updatedDrivers = t.company.drivers.map((drv) => {
      if (!drv.assignedTruckUid) {
        return { ...drv, status: 'idle_no_truck' as const };
      }
      const truckIdx = t.ownedTrucks.findIndex((tr) => tr.uid === drv.assignedTruckUid);
      if (truckIdx < 0) {
        return { ...drv, assignedTruckUid: null, status: 'idle_no_truck' as const };
      }
      const truck = t.ownedTrucks[truckIdx];
      if (truck.conditionPct < 15) {
        return { ...drv, status: 'resting' as const };
      }
      // 65% chance per day driver completes a route
      if (Math.random() < 0.65) {
        const km = Math.round(320 + (drv.skillRating / 100) * 340);
        const rate = drv.hasAdr ? 6.9 : 5.4;
        const contractMult = 1 + baseSpec.contractBonusPct / 100;
        const gross = round2(km * rate * contractMult);
        const ecoSave = 1 - (drv.ecoDrivingRating / 100) * 0.14;
        const costs = round2(km * 2.15 * ecoSave);

        // Evaluate punctuality of AI driver delivery
        const onTimeChance = clamp(
          0.54 +
            (drv.skillRating / 100) * 0.24 +
            (truck.conditionPct / 100) * 0.08 +
            policySpec.punctualityChanceBoostPct / 100,
          0.45,
          0.98
        );
        const isOnTime = Math.random() < onTimeChance;

        let routePunctualityBonus = 0;
        let routeLatePenalty = 0;
        let driverBonus = 0;
        if (isOnTime) {
          onTimeAdds += 1;
          const jitBoostPct = companyPunctuality >= 90 ? 6 : 0;
          routePunctualityBonus = round2(
            gross * ((policySpec.clientBonusPct + jitBoostPct) / 100)
          );
          driverBonus = policySpec.driverBonusPerOnTimePln;
          companyPunctuality = clamp(round2(companyPunctuality + 0.8), 40, 100);
        } else {
          lateAdds += 1;
          routeLatePenalty = round2(gross * 0.08);
          companyPunctuality = clamp(round2(companyPunctuality - 2.4), 40, 100);
        }

        dailyCompanyGross = round2(dailyCompanyGross + gross - routeLatePenalty);
        dailyPunctualityBonusGross = round2(dailyPunctualityBonusGross + routePunctualityBonus);
        dailyDriverBonusPayout = round2(dailyDriverBonusPayout + driverBonus);
        dailyFuelAndToll = round2(dailyFuelAndToll + costs);
        t.ownedTrucks[truckIdx] = {
          ...truck,
          mileageKm: round2(truck.mileageKm + km),
          conditionPct: clamp(round2(truck.conditionPct - 1.4), 5, 100),
        };
        const routeNetContribution = round2(gross + routePunctualityBonus - routeLatePenalty - driverBonus - costs);
        return {
          ...drv,
          status: 'active_route' as const,
          totalOrdersCompleted: drv.totalOrdersCompleted + 1,
          onTimeOrders: (drv.onTimeOrders ?? 0) + (isOnTime ? 1 : 0),
          lateOrders: (drv.lateOrders ?? 0) + (isOnTime ? 0 : 1),
          lastDeliveryOnTime: isOnTime,
          totalRevenueGenerated: round2(drv.totalRevenueGenerated + routeNetContribution),
        };
      }
      return { ...drv, status: 'resting' as const };
    });

    let contractBonus = 0;
    let nextContractDays = t.company.activeContractDaysLeft;
    let nextContractTitle = t.company.activeContractTitle;
    if (nextContractTitle && nextContractDays > 0) {
      contractBonus = t.company.activeContractDailyBonus;
      nextContractDays -= 1;
      if (nextContractDays <= 0) {
        nextContractTitle = null;
      }
    }

    const totalAiCosts = round2(dailyFuelAndToll + dailyDriverBonusPayout);
    const dailyNet = round2(dailyCompanyGross + dailyPunctualityBonusGross + contractBonus - totalAiCosts);
    t = {
      ...t,
      company: {
        ...t.company,
        drivers: updatedDrivers,
        activeContractTitle: nextContractTitle,
        activeContractDaysLeft: nextContractDays,
        punctualityScorePct: companyPunctuality,
        onTimeDeliveriesCount: (t.company.onTimeDeliveriesCount ?? 0) + onTimeAdds,
        lateDeliveriesCount: (t.company.lateDeliveriesCount ?? 0) + lateAdds,
        totalPunctualityBonusesPln: round2(
          (t.company.totalPunctualityBonusesPln ?? 0) + dailyPunctualityBonusGross
        ),
        totalRevenue: round2(
          t.company.totalRevenue + dailyCompanyGross + dailyPunctualityBonusGross + contractBonus
        ),
        totalExpenses: round2(t.company.totalExpenses + totalAiCosts),
      },
    };
    if (dailyNet !== 0) {
      const fin = applyFinancialFlow(
        workingSave,
        dailyNet,
        `Zysk dzienny floty AI — ${t.company.name}`,
        `${t.company.name} · Rozliczenie floty`,
        'salary',
        'bank'
      );
      workingSave = fin.nextState;
      const baseAiNet = round2(dailyCompanyGross + contractBonus - totalAiCosts);
      t = appendLedger(
        t,
        nextDate,
        baseAiNet >= 0 ? 'income' : 'expense',
        'ai_driver',
        `Trasy kierowców AI (frachty ${formatPLN(dailyCompanyGross + contractBonus)}, koszty/premie załogi -${formatPLN(totalAiCosts)})`,
        Math.abs(baseAiNet)
      );
      if (dailyPunctualityBonusGross > 0) {
        t = appendLedger(
          t,
          nextDate,
          'income',
          'bonus',
          `Premie terminowe floty AI (${onTimeAdds} dostaw na czas)`,
          dailyPunctualityBonusGross
        );
      }
    }
  }

  // 3. Monthly billing on 1st of month (employer salary, truck leasing, insurance, AI driver payroll, transport tax)
  const dayNum = Number(nextDate.split('-')[2]);
  const monthKey = nextDate.slice(0, 7);
  if (dayNum === 1 && t.lastMonthlyBillingMonth !== monthKey) {
    t = { ...t, lastMonthlyBillingMonth: monthKey };

    // A. Employer monthly base salary + monthly punctuality bonus if employed as truck driver
    if (t.activeEmployment) {
      const emp = t.activeEmployment;
      const salary = emp.monthlySalaryNet;
      const mOrders = emp.monthlyOrdersCount ?? 0;
      const mOnTime = emp.monthlyOnTimeCount ?? 0;
      const punctualityRate = mOrders >= 2 ? mOnTime / mOrders : 0;
      const monthlyBonusPct =
        mOrders >= 2 && punctualityRate >= 1
          ? 0.2
          : mOrders >= 2 && punctualityRate >= 0.85
            ? 0.12
            : 0;
      const monthlyPunctualityBonus = monthlyBonusPct > 0 ? round2(salary * monthlyBonusPct) : 0;
      const totalSalaryPayout = round2(salary + monthlyPunctualityBonus);

      const fin = applyFinancialFlow(
        workingSave,
        totalSalaryPayout,
        monthlyPunctualityBonus > 0
          ? `Pensja + bonus terminowości (${Math.round(monthlyBonusPct * 100)}%) — ${emp.companyName}`
          : `Pensja kierowcy ciężarówki — ${emp.companyName}`,
        emp.companyName,
        'salary',
        'bank'
      );
      workingSave = fin.nextState;
      t = {
        ...t,
        activeEmployment: {
          ...emp,
          monthlyOrdersCount: 0,
          monthlyOnTimeCount: 0,
          totalEarnedInJob: round2(emp.totalEarnedInJob + totalSalaryPayout),
          totalPunctualityBonusesEarned: round2(
            (emp.totalPunctualityBonusesEarned ?? 0) + monthlyPunctualityBonus
          ),
        },
      };
      t = appendLedger(t, nextDate, 'income', 'salary', `Wynagrodzenie zasadnicze (${emp.companyName})`, salary);
      if (monthlyPunctualityBonus > 0) {
        t = appendLedger(
          t,
          nextDate,
          'income',
          'bonus',
          `Bonus miesięczny za terminowość (${mOnTime}/${mOrders} na czas · ${emp.companyName})`,
          monthlyPunctualityBonus
        );
        highlights.push(
          `Wypłata + bonus terminowości (${emp.companyName}): +${formatPLN(salary)} + ${formatPLN(monthlyPunctualityBonus)}!`
        );
      } else {
        highlights.push(`Wypłata transportowa (${emp.companyName}): +${formatPLN(salary)}.`);
      }
    }

    // B. Leasing, Credit & Insurance for owned/credited/leased trucks
    if (t.ownedTrucks.length > 0) {
      let totalLease = 0;
      let totalCredit = 0;
      let totalIns = 0;
      const updatedTrucks = t.ownedTrucks.map((tr) => {
        totalIns += tr.monthlyInsurance;
        if (tr.purchaseType === 'leased' && tr.leaseMonthsRemaining > 0) {
          totalLease += tr.leaseMonthlyPayment;
          const rem = tr.leaseMonthsRemaining - 1;
          return {
            ...tr,
            leaseMonthsRemaining: rem,
            purchaseType: rem <= 0 ? ('owned' as const) : ('leased' as const),
          };
        }
        if (tr.purchaseType === 'credit' && (tr.creditMonthsRemaining ?? 0) > 0) {
          const payment = tr.creditMonthlyPayment ?? 0;
          totalCredit += payment;
          const rem = (tr.creditMonthsRemaining ?? 1) - 1;
          const nextPrincipal =
            rem <= 0
              ? 0
              : Math.max(0, round2((tr.creditRemainingPrincipal ?? payment * rem) * (rem / (rem + 1))));
          return {
            ...tr,
            creditMonthsRemaining: rem,
            creditRemainingPrincipal: nextPrincipal,
            purchaseType: rem <= 0 ? ('owned' as const) : ('credit' as const),
          };
        }
        return tr;
      });
      t = { ...t, ownedTrucks: updatedTrucks };

      if (totalLease > 0) {
        const curBank = typeof workingSave.bankBalance === 'number' ? workingSave.bankBalance : workingSave.balance;
        const nextBank = round2(curBank - totalLease);
        workingSave = {
          ...workingSave,
          balance: nextBank,
          bankBalance: nextBank,
          transactions: [
            {
              id: uid('tx_lease'),
              date: nextDate,
              title: `Rata leasingowa floty ciężarówek (${monthKey})`,
              counterparty: 'Europejski Fundusz Leasingowy',
              category: 'living' as const,
              amount: -totalLease,
              balanceAfter: nextBank,
            },
            ...(workingSave.transactions || []),
          ].slice(0, 400),
        };
        t = appendLedger(t, nextDate, 'expense', 'leasing', `Raty leasingowe ciężarówek (${monthKey})`, totalLease);
        highlights.push(`Leasing ciężarówek: -${formatPLN(totalLease)}.`);
      }

      if (totalCredit > 0) {
        const curBank = typeof workingSave.bankBalance === 'number' ? workingSave.bankBalance : workingSave.balance;
        const nextBank = round2(curBank - totalCredit);
        workingSave = {
          ...workingSave,
          balance: nextBank,
          bankBalance: nextBank,
          transactions: [
            {
              id: uid('tx_tcredit'),
              date: nextDate,
              title: `Rata kredytu na ciężarówki (${monthKey})`,
              counterparty: 'Bank Finansowania Floty PL',
              category: 'living' as const,
              amount: -totalCredit,
              balanceAfter: nextBank,
            },
            ...(workingSave.transactions || []),
          ].slice(0, 400),
        };
        t = appendLedger(t, nextDate, 'expense', 'leasing', `Raty kredytu na ciężarówki (${monthKey})`, totalCredit);
        highlights.push(`Kredyt na ciężarówki: -${formatPLN(totalCredit)}.`);
      }

      if (totalIns > 0) {
        const curBank = typeof workingSave.bankBalance === 'number' ? workingSave.bankBalance : workingSave.balance;
        const nextBank = round2(curBank - totalIns);
        workingSave = {
          ...workingSave,
          balance: nextBank,
          bankBalance: nextBank,
          transactions: [
            {
              id: uid('tx_ins'),
              date: nextDate,
              title: `Ubezpieczenie OC/AC/OCP ciężarówek (${monthKey})`,
              counterparty: 'PZU Transport & Cargo',
              category: 'living' as const,
              amount: -totalIns,
              balanceAfter: nextBank,
            },
            ...(workingSave.transactions || []),
          ].slice(0, 400),
        };
        t = appendLedger(t, nextDate, 'expense', 'insurance', `Ubezpieczenie floty OC/AC/OCP (${monthKey})`, totalIns);
      }
    }

    // C. Company AI driver payroll & monthly flat transport tax
    if (t.company.founded && t.company.drivers.length > 0) {
      const payroll = round2(t.company.drivers.reduce((acc, d) => acc + d.monthlySalaryPln, 0));
      const tax = round2(Math.max(450, payroll * 0.12));
      const curBank = typeof workingSave.bankBalance === 'number' ? workingSave.bankBalance : workingSave.balance;
      const nextBank = round2(curBank - payroll - tax);
      workingSave = {
        ...workingSave,
        balance: nextBank,
        bankBalance: nextBank,
        transactions: [
          {
            id: uid('tx_pay_ai'),
            date: nextDate,
            title: `Wypłaty kierowców AI + ZUS/Podatek — ${t.company.name}`,
            counterparty: `${t.company.name} · Kadry & Urząd Skarbowy`,
            category: 'living' as const,
            amount: -(payroll + tax),
            balanceAfter: nextBank,
          },
          ...(workingSave.transactions || []),
        ].slice(0, 400),
      };
      t = {
        ...t,
        company: {
          ...t.company,
          totalExpenses: round2(t.company.totalExpenses + payroll + tax),
          lastMonthlySettleMonth: monthKey,
        },
      };
      t = appendLedger(t, nextDate, 'expense', 'salary', `Wynagrodzenia kierowców AI (${t.company.drivers.length} os.)`, payroll);
      t = appendLedger(t, nextDate, 'expense', 'taxes', `Podatki transportowe i ZUS (${monthKey})`, tax);
      highlights.push(`Koszty firmy ${t.company.name} (płace AI + podatki): -${formatPLN(payroll + tax)}.`);
    }
  }

  return {
    nextState: { ...workingSave, trucking: t },
    highlights,
  };
}

// ============================================================================
// 4. EMPLOYMENT SYSTEM (APPLY / RESIGN)
// ============================================================================
export function checkJobOfferRequirements(
  save: SaveGame,
  offerId: string
): { ok: boolean; missing: string[] } {
  const offer = TRUCK_JOB_OFFERS.find((o) => o.id === offerId);
  if (!offer) return { ok: false, missing: ['Nieznana oferta'] };
  const t = getTruckingState(save);
  const missing: string[] = [];

  if (offer.requiredCatC && !hasPlayerCatCLicense(save)) missing.push('Prawo jazdy kat. C');
  if (offer.requiredCatCE && !hasPlayerCatCELicense(save)) missing.push('Prawo jazdy kat. C+E');
  if (offer.requiredKod95 && !t.credentials.hasKod95) missing.push('Kod 95 (Kwalifikacja zawodowa)');
  if (offer.requiredDriverCard && !t.credentials.hasDriverCard) missing.push('Karta Kierowcy');
  if (offer.requiredAdr && !t.credentials.hasAdr) missing.push('Uprawnienia ADR');
  return { ok: missing.length === 0, missing };
}

export function applyForTruckJob(
  save: SaveGame,
  offerId: string
): { ok: boolean; nextState: SaveGame; message: string } {
  const offer = TRUCK_JOB_OFFERS.find((o) => o.id === offerId);
  if (!offer) return { ok: false, nextState: save, message: 'Nie znaleziono tej oferty pracy.' };

  const req = checkJobOfferRequirements(save, offerId);
  if (!req.ok) {
    return {
      ok: false,
      nextState: save,
      message: `Brak wymaganych uprawnień: ${req.missing.join(', ')}.`,
    };
  }

  const t = getTruckingState(save);
  const history = [...t.employmentHistory];
  if (t.activeEmployment) {
    history.unshift({
      id: uid('emph'),
      companyName: t.activeEmployment.companyName,
      roleTitle: t.activeEmployment.roleTitle,
      startDate: t.activeEmployment.hiredDate,
      endDate: save.currentDate,
      completedOrders: t.activeEmployment.completedOrdersInJob,
      totalEarned: t.activeEmployment.totalEarnedInJob,
      reason: 'Zmiana pracodawcy',
    });
  }

  const nextT: TruckingState = {
    ...t,
    activeEmployment: {
      offerId: offer.id,
      companyName: offer.companyName,
      roleId: offer.roleId,
      roleTitle: offer.roleTitle,
      truckModelName: offer.truckModelName,
      monthlySalaryNet: offer.monthlySalaryNet,
      perOrderBonusPct: offer.perOrderBonusPct,
      hiredDate: save.currentDate,
      completedOrdersInJob: 0,
      totalEarnedInJob: 0,
      onTimeOrdersInJob: 0,
      lateOrdersInJob: 0,
      onTimeStreakInJob: 0,
      monthlyOrdersCount: 0,
      monthlyOnTimeCount: 0,
      totalPunctualityBonusesEarned: 0,
    },
    employmentHistory: history.slice(0, 40),
  };

  return {
    ok: true,
    nextState: { ...save, trucking: nextT },
    message: `Zatrudniono w ${offer.companyName} na stanowisku: ${offer.roleTitle} (${formatPLN(offer.monthlySalaryNet)}/mies. + ${offer.perOrderBonusPct}% premii za kurs na czas + bonus miesięczny za terminowość)! Przydzielono pojazd: ${offer.truckModelName}.`,
  };
}

export function resignTruckJob(save: SaveGame): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (!t.activeEmployment) {
    return { ok: false, nextState: save, message: 'Nie jesteś obecnie zatrudniony w firmie transportowej.' };
  }
  const prev = t.activeEmployment;
  const nextT: TruckingState = {
    ...t,
    activeEmployment: null,
    employmentHistory: [
      {
        id: uid('emph'),
        companyName: prev.companyName,
        roleTitle: prev.roleTitle,
        startDate: prev.hiredDate,
        endDate: save.currentDate,
        completedOrders: prev.completedOrdersInJob,
        totalEarned: prev.totalEarnedInJob,
        reason: 'Rezygnacja pracownika',
      },
      ...t.employmentHistory,
    ].slice(0, 40),
  };
  return {
    ok: true,
    nextState: { ...save, trucking: nextT },
    message: `Zakończono współpracę z ${prev.companyName}. Historia zatrudnienia została zapisana.`,
  };
}

// ============================================================================
// 5. FREIGHT EXCHANGE & ACTIVE HAUL OPERATIONS
// ============================================================================
export function refreshFreightExchange(save: SaveGame): SaveGame {
  const t = getTruckingState(save);
  return {
    ...save,
    trucking: {
      ...t,
      freightBoard: generateFreightBoard(save.currentDate, 10),
      freightBoardLastRefreshDate: save.currentDate,
    },
  };
}

export function acceptFreightOrder(
  save: SaveGame,
  orderId: string
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (t.activeOrder) {
    return { ok: false, nextState: save, message: 'Masz już aktywne zlecenie! Najpierw je dostarcz lub anuluj.' };
  }
  const order = t.freightBoard.find((o) => o.id === orderId);
  if (!order) return { ok: false, nextState: save, message: 'To zlecenie nie jest już dostępne.' };

  // Validate driver credentials (accept both OSK trucking credentials and MORD earnedCategories)
  const hasCatC = hasPlayerCatCLicense(save);
  const hasCatCE = hasPlayerCatCELicense(save);

  if (!hasCatC) {
    return { ok: false, nextState: save, message: 'Do realizacji zleceń ciężarowych wymagane jest prawo jazdy kat. C.' };
  }
  if (!t.credentials.hasKod95) {
    return { ok: false, nextState: save, message: 'Do zarobkowego przewozu rzeczy wymagany jest Kod 95.' };
  }
  if (order.requiresCatCE && !hasCatCE) {
    return { ok: false, nextState: save, message: 'To zlecenie wymaga zestawu z naczepą — zdobądź kategorię C+E!' };
  }
  if (order.requiresAdr && !t.credentials.hasAdr) {
    return { ok: false, nextState: save, message: 'Ten ładunek wymaga ważnych uprawnień ADR!' };
  }

  // Must have either own active truck OR an employer's assigned truck
  const ownTruck =
    t.ownedTrucks.find((tr) => tr.uid === t.activeTruckUid) ||
    t.ownedTrucks.find((tr) => !tr.assignedDriverId) ||
    null;

  if (!ownTruck && !t.activeEmployment) {
    return {
      ok: false,
      nextState: save,
      message: 'Nie masz pojazdu! Zatrudnij się w firmie transportowej (zakładka Oferty pracy) albo kup/wyleasinguj własną ciężarówkę.',
    };
  }

  if (ownTruck?.isSoloRigidTruck && order.requiresCatCE) {
    return {
      ok: false,
      nextState: save,
      message: 'Ciężarówka solówka kat. C (bez naczepy) nie może realizować zleceń z naczepą kat. C+E. Wybierz zlecenie dla solówki kat. C lub przesiądź się do ciągnika z naczepą.',
    };
  }

  const activeOrder: ActiveFreightOrder = {
    ...order,
    acceptedDate: save.currentDate,
    acceptedTimeMinutes: save.currentTimeMinutes,
    elapsedMinutes: 0,
    distanceCompletedKm: 0,
    isDrivingNow: false,
    cargoSecured: false,
    cmrVerified: false,
    reeferUnitOn: order.reeferTargetTempC !== null,
    reeferCurrentTempC: order.reeferTargetTempC,
    cargoDamagePct: 0,
    fuelUsedLiters: 0,
    tollsPaidPln: 0,
    truckUid: ownTruck ? ownTruck.uid : null,
    truckName: ownTruck
      ? `${ownTruck.brand} ${ownTruck.model} (${ownTruck.plate})`
      : `${t.activeEmployment!.truckModelName} (służbowy)`,
    inspectionsThisTrip: 0,
  };

  const nextT: TruckingState = {
    ...t,
    activeOrder,
    freightBoard: t.freightBoard.filter((o) => o.id !== orderId),
    tachograph: {
      ...t.tachograph,
      mode: 'other_work',
      currentSpeedKmh: 0,
    },
  };

  return {
    ok: true,
    nextState: { ...save, trucking: nextT },
    message: `Przyjęto zlecenie: ${order.originCity} → ${order.destinationCity} (${order.cargoLabel}). Zabezpiecz ładunek, sprawdź CMR i ruszaj w trasę!`,
  };
}

export function secureActiveOrderCargo(save: SaveGame): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (!t.activeOrder) return { ok: false, nextState: save, message: 'Brak aktywnego zlecenia.' };
  if (t.activeOrder.cargoSecured) return { ok: false, nextState: save, message: 'Ładunek jest już prawidłowo zabezpieczony pasami i matami.' };

  const nextT: TruckingState = {
    ...t,
    activeOrder: { ...t.activeOrder, cargoSecured: true },
    tachograph: applyTachographMinutes(
      { ...t.tachograph, mode: 'other_work' },
      10,
      save.currentDate,
      save.currentTimeMinutes,
      (save.currentTimeMinutes + 10) % 1440,
      0,
      'Zabezpieczanie ładunku pasami EN 12195-2'
    ),
  };
  return {
    ok: true,
    nextState: { ...save, trucking: nextT },
    message: 'Ładunek został profesjonalnie spięty pasami i zabezpieczony przed przesuwaniem (0% ryzyka szkód w trasie).',
  };
}

export function verifyActiveOrderCmr(save: SaveGame): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (!t.activeOrder) return { ok: false, nextState: save, message: 'Brak aktywnego zlecenia.' };
  if (t.activeOrder.cmrVerified) return { ok: false, nextState: save, message: 'Dokumenty przewozowe CMR są już sprawdzone i podbite.' };

  return {
    ok: true,
    nextState: {
      ...save,
      trucking: {
        ...t,
        activeOrder: { ...t.activeOrder, cmrVerified: true },
      },
    },
    message: 'List przewozowy CMR zweryfikowany i podpisany — pełna zgodność na wypadek kontroli ITD.',
  };
}

export function toggleActiveOrderReefer(save: SaveGame): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (!t.activeOrder || t.activeOrder.reeferTargetTempC === null) {
    return { ok: false, nextState: save, message: 'Ten ładunek nie wymaga chłodni.' };
  }
  const nextOn = !t.activeOrder.reeferUnitOn;
  return {
    ok: true,
    nextState: {
      ...save,
      trucking: {
        ...t,
        activeOrder: {
          ...t.activeOrder,
          reeferUnitOn: nextOn,
          reeferCurrentTempC: nextOn
            ? t.activeOrder.reeferTargetTempC
            : t.activeOrder.reeferCurrentTempC,
        },
      },
    },
    message: nextOn
      ? `Agregat chłodniczy włączony i skalibrowany na ${t.activeOrder.reeferTargetTempC}°C.`
      : 'Wyłączono agregat chłodniczy! Uwaga: wzrost temperatury uszkodzi towar.',
  };
}

export function toggleActiveOrderDriving(save: SaveGame): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (!t.activeOrder) return { ok: false, nextState: save, message: 'Brak aktywnego zlecenia.' };
  if (t.pendingInspection) {
    return { ok: false, nextState: save, message: 'Trwa kontrola drogowa ITD/Policji! Zakończ kontrolę przed dalszą jazdą.' };
  }
  if (t.activeOrder.distanceCompletedKm >= t.activeOrder.distanceKm) {
    return { ok: false, nextState: save, message: 'Dotarłeś już na miejsce rozładunku — potwierdź dostawę!' };
  }

  const nextDriving = !t.activeOrder.isDrivingNow;
  if (nextDriving && t.activeOrder.truckUid) {
    const tr = t.ownedTrucks.find((x) => x.uid === t.activeOrder!.truckUid);
    if (tr?.isSoloRigidTruck && !hasPlayerCatCLicense(save)) {
      return { ok: false, nextState: save, message: 'Brak prawa jazdy kategorii C! Zdobądź kat. C, aby prowadzić ciężarówkę powyżej 3,5 t.' };
    }
    if (tr && !tr.isSoloRigidTruck && t.activeOrder.requiresCatCE && !hasPlayerCatCELicense(save)) {
      return { ok: false, nextState: save, message: 'Brak prawa jazdy kategorii C+E do jazdy zestawem z naczepą!' };
    }
    if (tr && tr.fuelLiters <= 2) {
      return { ok: false, nextState: save, message: 'Brak paliwa w zbiorniku! Zatankuj ciężarówkę przed ruszeniem.' };
    }
    if (tr && tr.conditionPct <= 8) {
      return { ok: false, nextState: save, message: 'Ciężarówka jest uszkodzona! Wykonaj serwis przed wyjazdem.' };
    }
  }

  const nextTacho = evaluateTachoInfringements(
    {
      ...t.tachograph,
      mode: nextDriving ? 'driving' : 'other_work',
      currentSpeedKmh: nextDriving ? 80 : 0,
    },
    save.currentDate,
    save.currentTimeMinutes
  );

  return {
    ok: true,
    nextState: {
      ...save,
      trucking: {
        ...t,
        activeOrder: { ...t.activeOrder, isDrivingNow: nextDriving },
        tachograph: nextTacho,
      },
    },
    message: nextDriving
      ? 'Ruszyłeś w trasę! Tachograf automatycznie rejestruje czas jazdy w czasie rzeczywistym gry.'
      : 'Zatrzymałeś zestaw na parkingu (tachograf: Inna praca — możesz przełączyć na Odpoczynek).',
  };
}

export interface DeliveryBonusBreakdown {
  onTime: boolean;
  isExpress: boolean;
  isPerfectQuality: boolean;
  hasCompanyJitBonus: boolean;
  isOwnTruck: boolean;
  elapsedHours: number;
  timeReservePct: number;
  baseShare: number;
  baseOnTimeBonus: number;
  expressBonus: number;
  qualityBonus: number;
  streakAtDelivery: number;
  streakTier: OnTimeStreakTier;
  streakBonus: number;
  jobBonus: number;
  companyJitBonus: number;
  totalBonus: number;
  latePenalty: number;
  damagePenalty: number;
  tollDeduction: number;
  taxDeduction: number;
  netPayout: number;
}

export function calculateDeliveryBonusPreview(
  save: SaveGame,
  ord: ActiveFreightOrder
): DeliveryBonusBreakdown {
  const t = getTruckingState(save);
  const elapsedHours = ord.elapsedMinutes / 60;
  const onTime = elapsedHours <= ord.deadlineHours;
  const timeReservePct =
    ord.deadlineHours > 0
      ? Math.round(((ord.deadlineHours - elapsedHours) / ord.deadlineHours) * 100)
      : 0;
  const isExpress = onTime && elapsedHours <= ord.deadlineHours * 0.75;
  const isPerfectQuality =
    onTime && ord.cargoDamagePct <= 0.5 && ord.cargoSecured && ord.cmrVerified;

  const isOwnTruck = Boolean(ord.truckUid);
  const baseShare = isOwnTruck ? ord.payoutPln : round2(ord.payoutPln * 0.38);

  const baseOnTimeBonus = onTime ? ord.onTimeBonusPln : 0;
  const expressBonus = isExpress ? round2(ord.payoutPln * 0.1) : 0;
  const qualityBonus = isPerfectQuality ? round2(ord.payoutPln * 0.06) : 0;

  const streakAtDelivery = onTime ? (t.onTimeStreak ?? 0) + 1 : 0;
  const streakTier = getOnTimeStreakTier(streakAtDelivery);
  const streakBonus =
    onTime && streakTier.bonusPct > 0
      ? round2(baseOnTimeBonus * (streakTier.bonusPct / 100))
      : 0;

  // Employer per-order bonus now rewards punctual delivery!
  const jobBonus =
    t.activeEmployment && onTime
      ? round2(ord.payoutPln * (t.activeEmployment.perOrderBonusPct / 100))
      : 0;

  const hasCompanyJitBonus =
    isOwnTruck &&
    t.company.founded &&
    (t.company.punctualityScorePct ?? 85) >= 90 &&
    onTime;
  const companyJitBonus = hasCompanyJitBonus ? round2(ord.payoutPln * 0.1) : 0;

  const totalBonus = round2(
    baseOnTimeBonus + expressBonus + qualityBonus + streakBonus + jobBonus + companyJitBonus
  );

  const latePenalty = onTime ? 0 : round2(ord.payoutPln * 0.22);
  const damagePenalty = round2(ord.payoutPln * (ord.cargoDamagePct / 100) * 0.75);
  const tollDeduction = isOwnTruck ? ord.estimatedTollPln : 0;
  const grossPayout = Math.max(
    0,
    round2(baseShare + totalBonus - latePenalty - damagePenalty)
  );
  const taxDeduction = isOwnTruck ? round2(grossPayout * 0.12) : 0;
  const netPayout = Math.max(0, round2(grossPayout - tollDeduction - taxDeduction));

  return {
    onTime,
    isExpress,
    isPerfectQuality,
    hasCompanyJitBonus,
    isOwnTruck,
    elapsedHours,
    timeReservePct,
    baseShare,
    baseOnTimeBonus,
    expressBonus,
    qualityBonus,
    streakAtDelivery,
    streakTier,
    streakBonus,
    jobBonus,
    companyJitBonus,
    totalBonus,
    latePenalty,
    damagePenalty,
    tollDeduction,
    taxDeduction,
    netPayout,
  };
}

export function completeActiveOrderDelivery(
  save: SaveGame
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const ord = t.activeOrder;
  if (!ord) return { ok: false, nextState: save, message: 'Brak aktywnego zlecenia.' };
  if (ord.distanceCompletedKm < ord.distanceKm) {
    return {
      ok: false,
      nextState: save,
      message: `Do rozładunku pozostało jeszcze ${Math.ceil(ord.distanceKm - ord.distanceCompletedKm)} km.`,
    };
  }
  if (t.pendingInspection) {
    return { ok: false, nextState: save, message: 'Najpierw zakończ trwającą kontrolę drogową ITD/Policji.' };
  }

  const calc = calculateDeliveryBonusPreview(save, ord);
  const {
    onTime,
    isExpress,
    isPerfectQuality,
    isOwnTruck,
    baseShare,
    baseOnTimeBonus,
    expressBonus,
    qualityBonus,
    streakAtDelivery,
    streakBonus,
    jobBonus,
    companyJitBonus,
    totalBonus,
    latePenalty,
    damagePenalty,
    tollDeduction,
    taxDeduction,
    netPayout,
  } = calc;

  const fin = applyFinancialFlow(
    save,
    netPayout,
    `Rozliczenie zlecenia transportowego: ${ord.originCity} → ${ord.destinationCity}`,
    ord.clientCompany,
    'salary',
    'bank'
  );

  const nextBestStreak = Math.max(t.bestOnTimeStreak ?? 0, streakAtDelivery);
  const curCompanyScore = t.company.punctualityScorePct ?? 85;
  const nextCompanyScore =
    isOwnTruck && t.company.founded
      ? clamp(round2(curCompanyScore + (onTime ? (isExpress ? 2.2 : 1.4) : -4.0)), 40, 100)
      : curCompanyScore;

  let nextT: TruckingState = {
    ...t,
    activeOrder: null,
    onTimeStreak: streakAtDelivery,
    bestOnTimeStreak: nextBestStreak,
    totalOnTimeOrders: (t.totalOnTimeOrders ?? 0) + (onTime ? 1 : 0),
    totalLateOrders: (t.totalLateOrders ?? 0) + (onTime ? 0 : 1),
    experiencePoints:
      t.experiencePoints +
      Math.round(ord.distanceKm * 0.25) +
      (onTime ? 40 + (isExpress ? 25 : 0) + (isPerfectQuality ? 15 : 0) : 10),
    activeEmployment: t.activeEmployment
      ? {
          ...t.activeEmployment,
          completedOrdersInJob: t.activeEmployment.completedOrdersInJob + 1,
          totalEarnedInJob: round2(t.activeEmployment.totalEarnedInJob + netPayout),
          onTimeOrdersInJob: (t.activeEmployment.onTimeOrdersInJob ?? 0) + (onTime ? 1 : 0),
          lateOrdersInJob: (t.activeEmployment.lateOrdersInJob ?? 0) + (onTime ? 0 : 1),
          onTimeStreakInJob: onTime ? (t.activeEmployment.onTimeStreakInJob ?? 0) + 1 : 0,
          monthlyOrdersCount: (t.activeEmployment.monthlyOrdersCount ?? 0) + 1,
          monthlyOnTimeCount: (t.activeEmployment.monthlyOnTimeCount ?? 0) + (onTime ? 1 : 0),
          totalPunctualityBonusesEarned: round2(
            (t.activeEmployment.totalPunctualityBonusesEarned ?? 0) + totalBonus
          ),
        }
      : null,
    company:
      isOwnTruck && t.company.founded
        ? {
            ...t.company,
            punctualityScorePct: nextCompanyScore,
            onTimeDeliveriesCount: (t.company.onTimeDeliveriesCount ?? 0) + (onTime ? 1 : 0),
            lateDeliveriesCount: (t.company.lateDeliveriesCount ?? 0) + (onTime ? 0 : 1),
            totalPunctualityBonusesPln: round2(
              (t.company.totalPunctualityBonusesPln ?? 0) +
                baseOnTimeBonus +
                expressBonus +
                qualityBonus +
                streakBonus +
                companyJitBonus
            ),
            totalRevenue: round2(t.company.totalRevenue + baseShare + totalBonus),
          }
        : t.company,
    completedOrders: [
      {
        id: uid('comp'),
        date: save.currentDate,
        clientCompany: ord.clientCompany,
        route: `${ord.originCity} → ${ord.destinationCity}`,
        cargoLabel: ord.cargoLabel,
        distanceKm: ord.distanceKm,
        basePayout: baseShare,
        bonusPayout: totalBonus,
        expressBonus,
        qualityBonus,
        streakBonus,
        streakAtDelivery,
        deductions: round2(latePenalty + damagePenalty + tollDeduction + taxDeduction),
        netPayout,
        onTime,
        damagePct: ord.cargoDamagePct,
        vehicleName: ord.truckName,
      },
      ...t.completedOrders,
    ].slice(0, 120),
    tachograph: {
      ...t.tachograph,
      mode: 'other_work',
      currentSpeedKmh: 0,
    },
  };

  nextT = appendLedger(
    nextT,
    save.currentDate,
    'income',
    'order',
    `Fracht: ${ord.originCity} → ${ord.destinationCity} (${ord.cargoLabel})`,
    baseShare
  );
  if (totalBonus > 0) {
    const tags: string[] = [];
    if (baseOnTimeBonus > 0) tags.push('termin');
    if (expressBonus > 0) tags.push('ekspres');
    if (qualityBonus > 0) tags.push('bez szkód');
    if (streakBonus > 0) tags.push(`seria ×${streakAtDelivery}`);
    if (jobBonus > 0) tags.push('premia firmowa');
    if (companyJitBonus > 0) tags.push('JIT firmy');
    nextT = appendLedger(
      nextT,
      save.currentDate,
      'income',
      'bonus',
      `Premie za terminowość (${tags.join(', ')} · ${ord.clientCompany})`,
      totalBonus
    );
  }
  if (tollDeduction > 0) {
    nextT = appendLedger(nextT, save.currentDate, 'expense', 'tolls', `Opłaty drogowe e-TOLL / autostrady`, tollDeduction);
  }
  if (taxDeduction > 0) {
    nextT = appendLedger(nextT, save.currentDate, 'expense', 'taxes', `Podatek od zlecenia transportowego (12%)`, taxDeduction);
  }

  const nextWithXp = awardSkillExperience(
    {
      ...fin.nextState,
      trucking: nextT,
      happiness: clamp((fin.nextState.happiness ?? 65) + (onTime ? 4 : -2), 0, 100),
    },
    {
      logistics: Math.max(1.5, Math.min(4.5, ord.distanceKm / 120)),
      management: isOwnTruck ? 0.8 : 0.3,
    }
  );

  const bonusSummary =
    onTime && totalBonus > 0
      ? `terminowo · premie i bonusy: +${formatPLN(totalBonus)}${isExpress ? ' (Ekspres!)' : ''}${streakAtDelivery >= 3 ? ` (Seria ${streakAtDelivery})` : ''}`
      : 'opóźnienie -22% oraz utrata premii terminowej';

  return {
    ok: true,
    nextState: nextWithXp,
    message: `Dostawa potwierdzona! Przelano na konto ${formatPLN(netPayout)} (${bonusSummary}).`,
  };
}

export function cancelActiveOrder(save: SaveGame): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (!t.activeOrder) return { ok: false, nextState: save, message: 'Brak aktywnego zlecenia.' };
  const penalty = 350;
  const curBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const nextBank = round2(Math.max(0, curBank - penalty));
  let nextT: TruckingState = {
    ...t,
    activeOrder: null,
    pendingInspection: null,
    tachograph: { ...t.tachograph, mode: 'rest', currentSpeedKmh: 0 },
  };
  nextT = appendLedger(nextT, save.currentDate, 'expense', 'fines', 'Kara umowna za anulowanie zlecenia transportowego', penalty);
  return {
    ok: true,
    nextState: {
      ...save,
      balance: nextBank,
      bankBalance: nextBank,
      trucking: nextT,
    },
    message: `Anulowano zlecenie transportowe (kara umowna -${formatPLN(penalty)}).`,
  };
}

// ============================================================================
// 6. ROADSIDE ITD & POLICE INSPECTIONS
// ============================================================================
export function buildRoadsideInspection(
  save: SaveGame,
  agency: 'ITD' | 'Policja Drogowa' = 'ITD'
): ItdInspectionRecord {
  const t = getTruckingState(save);
  const ord = t.activeOrder;
  const cred = t.credentials;
  const tacho = t.tachograph;
  const activeTruck =
    (ord?.truckUid ? t.ownedTrucks.find((x) => x.uid === ord.truckUid) : null) ||
    t.ownedTrucks.find((x) => x.uid === t.activeTruckUid) ||
    null;

  const checks: ItdInspectionCheckItem[] = [];

  // 1. Prawo jazdy (B / C / C+E)
  const hasCatC = hasPlayerCatCLicense(save);
  const hasCatCE = hasPlayerCatCELicense(save);
  const licenseOk = hasCatC && (!ord?.requiresCatCE || hasCatCE);
  checks.push({
    label: 'Prawo jazdy i kategorie uprawnień',
    passed: licenseOk,
    detail: licenseOk
      ? `Ważne (${hasCatCE ? 'B, C, C+E' : 'B, C'})`
      : 'Brak wymaganej kategorii prawa jazdy!',
    finePln: licenseOk ? 0 : 1500,
  });

  // 2. Karta kierowcy & Kod 95
  const cardOk = cred.hasDriverCard && cred.hasKod95 && tacho.cardInserted;
  checks.push({
    label: 'Karta kierowcy i Kod 95',
    passed: cardOk,
    detail: cardOk
      ? `Karta ${cred.driverCardNumber} w slocie 1 · Kod 95 ważny`
      : !cred.hasDriverCard
        ? 'Brak wyrobionej Karty Kierowcy!'
        : !tacho.cardInserted
          ? 'Karta Kierowcy nie jest włożona do tachografu!'
          : 'Brak ważnego wpisu Kod 95!',
    finePln: cardOk ? 0 : 2000,
  });

  // 3. Tachograf — czas jazdy (4.5h / 9-10h / 56h / 90h)
  const driveOk =
    tacho.continuousDrivingMin <= EU_TACHO_LIMITS.CONTINUOUS_DRIVE_MAX_MIN &&
    tacho.dailyDrivingMin <= EU_TACHO_LIMITS.DAILY_DRIVE_EXT_MIN &&
    tacho.weeklyDrivingMin <= EU_TACHO_LIMITS.WEEKLY_DRIVE_MAX_MIN;
  checks.push({
    label: 'Tachograf — normy czasu jazdy UE',
    passed: driveOk,
    detail: driveOk
      ? `Jazda ciągła ${formatMinutesHHMM(tacho.continuousDrivingMin)} / 04h30m · Dzień ${formatMinutesHHMM(tacho.dailyDrivingMin)}`
      : `Wykryto przekroczenie norm czasu jazdy (${formatMinutesHHMM(tacho.continuousDrivingMin)} ciągłej / ${formatMinutesHHMM(tacho.dailyDrivingMin)} dziennej)!`,
    finePln: driveOk ? 0 : 1200,
  });

  // 4. Czas odpoczynku
  const restOk = tacho.activeInfringements.length === 0;
  checks.push({
    label: 'Wymagane przerwy i odpoczynki',
    passed: restOk,
    detail: restOk
      ? `Odpoczynek dzienny ${formatMinutesHHMM(tacho.dailyRestMin)} · Brak naruszeń`
      : 'Nieodebrana wymagana przerwa lub odpoczynek na karcie!',
    finePln: restOk ? 0 : 800,
  });

  // 5. Stan techniczny pojazdu
  const techPct = activeTruck ? Math.round(activeTruck.conditionPct) : 92;
  const techOk = techPct >= 55;
  checks.push({
    label: 'Stan techniczny pojazdu',
    passed: techOk,
    detail: techOk
      ? `Sprawny (${techPct}%) — hamulce, opony i oświetlenie bez uwag`
      : `Usterki techniczne (${techPct}%) — wymagany pilny serwis!`,
    finePln: techOk ? 0 : 900,
  });

  // 6. Dokumenty przewozowe (CMR)
  const cmrOk = !ord || ord.cmrVerified;
  checks.push({
    label: 'Dokumenty przewozowe (List CMR)',
    passed: cmrOk,
    detail: !ord
      ? 'Przejazd bez ładunku (brak wymogu CMR)'
      : cmrOk
        ? `List CMR poprawny — ${ord.clientCompany}`
        : 'Brak zweryfikowanego i podpisanego listu przewozowego CMR!',
    finePln: cmrOk ? 0 : 600,
  });

  // 7. Zabezpieczenie ładunku (i temp. chłodni)
  const cargoOk = !ord || (ord.cargoSecured && (ord.reeferTargetTempC === null || ord.reeferUnitOn));
  checks.push({
    label: 'Zabezpieczenie ładunku / agregat chłodniczy',
    passed: cargoOk,
    detail: !ord
      ? 'Brak ładunku'
      : cargoOk
        ? 'Ładunek zabezpieczony pasami EN 12195-2, parametry w normie'
        : !ord.cargoSecured
          ? 'Ładunek niezabezpieczony pasami transportowymi!'
          : 'Wyłączony agregat w naczepie chłodniczej!',
    finePln: cargoOk ? 0 : 1000,
  });

  // 8. Uprawnienia ADR (jeśli wymagane)
  if (ord?.requiresAdr) {
    const adrOk = cred.hasAdr;
    checks.push({
      label: 'Uprawnienia i wyposażenie ADR',
      passed: adrOk,
      detail: adrOk
        ? `Zaświadczenie ADR ważne do ${cred.adrExpiresDate}`
        : 'Przewóz towarów niebezpiecznych bez uprawnień ADR!',
      finePln: adrOk ? 0 : 3000,
    });
  }

  const totalFinePln = checks.reduce((s, c) => s + c.finePln, 0);
  const mandatoryRestMinutes = !driveOk ? 45 : 0;
  const locations = [
    'MOP Autostrada A1 (Punkt Kontroli ITD)',
    'Droga Ekspresowa S7 — Zatoka Kontrolna',
    'Obwodnica Nowego Miasta Bursztynowego',
    'Węzeł Autostradowy A2 — Waga ITD',
    'Przejście Graniczne Świecko / A4',
  ];

  return {
    id: uid('itd'),
    date: save.currentDate,
    timeMinutes: save.currentTimeMinutes,
    agency,
    location: locations[Math.floor(Math.random() * locations.length)],
    checks,
    totalFinePln,
    finePaid: totalFinePln === 0,
    mandatoryRestMinutes,
    summary:
      totalFinePln === 0
        ? `Kontrola ${agency} zakończona bez zastrzeżeń — wszystkie dokumenty, tachograf i ładunek w normie.`
        : `Kontrola ${agency} wykazała nieprawidłowości. Nałożono mandat karny: ${formatPLN(totalFinePln)}.`,
  };
}

export function triggerManualRoadsideInspection(
  save: SaveGame,
  agency: 'ITD' | 'Policja Drogowa' = 'ITD'
): SaveGame {
  const t = getTruckingState(save);
  const insp = buildRoadsideInspection(save, agency);
  return {
    ...save,
    trucking: {
      ...t,
      pendingInspection: insp,
      activeOrder: t.activeOrder ? { ...t.activeOrder, isDrivingNow: false } : null,
      tachograph: { ...t.tachograph, mode: 'other_work', currentSpeedKmh: 0 },
    },
  };
}

export function resolveRoadsideInspection(
  save: SaveGame,
  payNow: boolean,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const insp = t.pendingInspection;
  if (!insp) return { ok: false, nextState: save, message: 'Brak aktywnej kontroli drogowej.' };

  let workingSave = save;
  let paid = insp.totalFinePln === 0;
  let nextT = { ...t };

  if (insp.totalFinePln > 0 && payNow) {
    const fin = applyFinancialFlow(
      workingSave,
      -insp.totalFinePln,
      `Mandat drogowy ${insp.agency} (${insp.location})`,
      insp.agency,
      'event',
      method
    );
    if (fin.ok) {
      workingSave = fin.nextState;
      paid = true;
      nextT = appendLedger(nextT, save.currentDate, 'expense', 'fines', `Mandat ${insp.agency} (${insp.location})`, insp.totalFinePln);
    }
  }

  const finishedRecord: ItdInspectionRecord = {
    ...insp,
    finePaid: paid,
  };

  const finesHistory = [...nextT.finesHistory];
  if (insp.totalFinePln > 0) {
    const failedReasons = insp.checks
      .filter((c) => !c.passed)
      .map((c) => c.label)
      .join(', ');
    finesHistory.unshift({
      id: uid('fine'),
      date: insp.date,
      agency: insp.agency,
      reason: failedReasons || 'Naruszenie przepisów transportowych',
      amountPln: insp.totalFinePln,
      paid,
    });
  }

  nextT = {
    ...nextT,
    pendingInspection: null,
    inspectionHistory: [finishedRecord, ...nextT.inspectionHistory].slice(0, 60),
    finesHistory: finesHistory.slice(0, 60),
  };

  return {
    ok: true,
    nextState: { ...workingSave, trucking: nextT },
    message:
      insp.totalFinePln === 0
        ? `Kontrola ${insp.agency} zakończona pomyślnie (0 zł mandatu). Szerokiej drogi!`
        : paid
          ? `Opłacono mandat ${insp.agency} (${formatPLN(insp.totalFinePln)}) i zakończono kontrolę.`
          : `Zakończono kontrolę ${insp.agency}. Nieopłacony mandat (${formatPLN(insp.totalFinePln)}) zapisano w zakładce Kontrole ITD.`,
  };
}

export function payUnpaidTruckingFine(
  save: SaveGame,
  fineId: string,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const fine = t.finesHistory.find((f) => f.id === fineId);
  if (!fine || fine.paid) return { ok: false, nextState: save, message: 'Ten mandat został już opłacony.' };

  const fin = applyFinancialFlow(
    save,
    -fine.amountPln,
    `Opłata zaległego mandatu ${fine.agency}: ${fine.reason}`,
    fine.agency,
    'event',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków.' };

  let nextT: TruckingState = {
    ...t,
    finesHistory: t.finesHistory.map((f) => (f.id === fineId ? { ...f, paid: true } : f)),
  };
  nextT = appendLedger(nextT, save.currentDate, 'expense', 'fines', `Spłata mandatu ${fine.agency}`, fine.amountPln);

  return {
    ok: true,
    nextState: { ...fin.nextState, trucking: nextT },
    message: `Opłacono mandat ${fine.agency} w wysokości ${formatPLN(fine.amountPln)}.`,
  };
}

// ============================================================================
// 7. TRUCK DEALERSHIP: BUY (CASH/BANK), CREDIT, LEASE, PAYOFF, SELL, SERVICE, REFUEL
// ============================================================================
export function calculateTruckCreditQuote(
  spec: ReturnType<typeof getTruckSpecById>,
  downPaymentPct?: number,
  termMonths?: 24 | 36 | 48 | 60,
  priceOverride?: number
) {
  const effectivePrice = priceOverride ?? spec.price;
  const safeDownPct = clamp(Math.round(downPaymentPct ?? Math.round(spec.creditDownPaymentPct * 100)), 10, 50);
  const safeTerm = termMonths ?? spec.creditDefaultMonths ?? 48;
  const downPaymentPln = Math.round((effectivePrice * safeDownPct) / 100);
  const financedPrincipal = Math.max(10000, effectivePrice - downPaymentPln);
  const monthlyInstallment = calculateMonthlyInstallment(financedPrincipal, spec.creditAprPct || 9.2, safeTerm);
  const totalCreditSumPln = downPaymentPln + monthlyInstallment * safeTerm;
  return {
    downPaymentPct: safeDownPct,
    downPaymentPln,
    financedPrincipal,
    termMonths: safeTerm,
    aprPct: spec.creditAprPct || 9.2,
    monthlyInstallment,
    totalCreditSumPln,
  };
}

export function calculateTruckLeasingQuote(
  spec: ReturnType<typeof getTruckSpecById>,
  initialFeePct?: number,
  termMonths?: 24 | 36 | 48,
  priceOverride?: number
) {
  const effectivePrice = priceOverride ?? spec.price;
  const safeInitPct = clamp(Math.round(initialFeePct ?? Math.round(spec.leaseDownPaymentPct * 100)), 10, 40);
  const safeTerm = termMonths ?? spec.leaseMonths ?? 48;
  return calculateLeasingQuote(effectivePrice, safeInitPct, safeTerm, 15);
}

export function buyOrLeaseTruck(
  save: SaveGame,
  specId: string,
  mode: 'buy' | 'credit' | 'lease',
  method: 'bank' | 'cash' = 'bank',
  options?: {
    downPaymentPct?: number;
    termMonths?: 24 | 36 | 48 | 60;
    bodyVariantId?: string;
  }
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const spec = getTruckSpecById(specId);
  const age = getExactAge(save.birthDate, save.currentDate).years;
  if (age < 18) {
    return { ok: false, nextState: save, message: 'Zakup, kredyt lub leasing ciężarówki wymagają ukończenia 18 lat.' };
  }

  const maxSlots = t.company.founded
    ? (COMPANY_BASE_TIERS.find((b) => b.level === t.company.baseLevel)?.maxTrucks ?? 3)
    : 3;
  if (t.ownedTrucks.length >= maxSlots) {
    return {
      ok: false,
      nextState: save,
      message: t.company.founded
        ? `Osiągnięto limit floty na bazie (${maxSlots} ciężarówek). Rozbuduj bazę w zakładce „Moja firma”.`
        : 'Bez własnej firmy możesz posiadać maks. 3 prywatne ciężarówki w garażu. Załóż firmę transportową, aby powiększyć flotę!',
    };
  }

  const hasDefaultedLoan = (save.bankLoans || []).some(
    (l) => l.status === 'collection' || l.status === 'overdue'
  );
  if (mode === 'credit') {
    if (hasDefaultedLoan) {
      return {
        ok: false,
        nextState: save,
        message: 'Odmowa kredytu: posiadasz zaległy kredyt lub sprawę w windykacji. Ureguluj zaległości w banku.',
      };
    }
    if ((save.creditScore || 0) < 460) {
      return {
        ok: false,
        nextState: save,
        message: `Odmowa kredytu na ciężarówkę: wymagany scoring BIK min. 460 pkt (Twój wynik: ${save.creditScore}).`,
      };
    }
  }

  const selectedVariant: TruckBodyVariantSpec | undefined = spec.bodyVariants?.length
    ? spec.bodyVariants.find((v) => v.id === options?.bodyVariantId) || spec.bodyVariants[0]
    : undefined;
  const effectivePrice = Math.max(20000, spec.price + (selectedVariant?.priceDeltaPln ?? 0));

  const creditQuote = calculateTruckCreditQuote(
    spec,
    options?.downPaymentPct,
    options?.termMonths,
    effectivePrice
  );
  const leaseTerm: 24 | 36 | 48 =
    options?.termMonths === 24 || options?.termMonths === 36 || options?.termMonths === 48
      ? options.termMonths
      : spec.leaseMonths;
  const leaseQuote = calculateTruckLeasingQuote(spec, options?.downPaymentPct, leaseTerm, effectivePrice);

  const upfrontCost =
    mode === 'buy'
      ? effectivePrice
      : mode === 'credit'
        ? creditQuote.downPaymentPln
        : leaseQuote.initialFeePln;

  const variantTag = selectedVariant ? ` · ${selectedVariant.bodyTypeLabel}` : '';
  const txTitle =
    mode === 'buy'
      ? `Zakup ciężarówki (${method === 'cash' ? 'gotówka' : 'przelew'}): ${spec.brand} ${spec.model}${variantTag}`
      : mode === 'credit'
        ? `Kredyt na ciężarówkę (wpłata własna ${creditQuote.downPaymentPct}%): ${spec.brand} ${spec.model}${variantTag}`
        : `Leasing ciężarówki (opłata wstępna ${leaseQuote.initialFeePct}%): ${spec.brand} ${spec.model}${variantTag}`;

  const fin = applyFinancialFlow(
    save,
    -upfrontCost,
    txTitle,
    `Salon Ciężarówek · ${spec.brand === 'Iveco' ? 'IVECO' : spec.brand} Polska`,
    'car',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków.' };

  const newTruck: OwnedTruck = {
    uid: uid('trk'),
    specId: spec.id,
    brand: spec.brand,
    model: spec.model,
    plate: generateTruckPlate(),
    year: spec.year,
    purchaseType: mode === 'buy' ? 'owned' : mode === 'credit' ? 'credit' : 'leased',
    purchaseDate: save.currentDate,
    purchasePrice: effectivePrice,
    mileageKm: spec.initialMileageKm,
    conditionPct: 100,
    fuelLiters: spec.fuelTankLiters,
    fuelTankLiters: spec.fuelTankLiters,
    leaseMonthlyPayment: mode === 'lease' ? leaseQuote.monthlyLeasePln : 0,
    leaseMonthsRemaining: mode === 'lease' ? leaseQuote.termMonths : 0,
    creditMonthlyPayment: mode === 'credit' ? creditQuote.monthlyInstallment : 0,
    creditMonthsRemaining: mode === 'credit' ? creditQuote.termMonths : 0,
    creditTotalMonths: mode === 'credit' ? creditQuote.termMonths : 0,
    creditRemainingPrincipal: mode === 'credit' ? creditQuote.financedPrincipal : 0,
    creditAprPct: mode === 'credit' ? creditQuote.aprPct : 0,
    horsepower: spec.horsepower,
    displacementL: spec.displacementL,
    engineLabel: spec.engineLabel,
    gearbox: spec.gearbox,
    axleConfig: spec.axleConfig,
    drivetrainLabel: spec.drivetrainLabel,
    dmcLabel: spec.dmcLabel,
    monthlyInsurance: spec.monthlyInsurance,
    assignedDriverId: null,
    requiredLicenseCategory: spec.requiredLicenseCategory ?? 'CE',
    isSoloRigidTruck: Boolean(spec.isSoloRigidTruck),
    hasTrailer: spec.hasTrailer !== false,
    isUsedPurchase: false,
    bodyType: selectedVariant?.bodyType,
    bodyTypeLabel: selectedVariant?.bodyTypeLabel,
    wheelbaseLabel: selectedVariant?.wheelbaseLabel,
    cargoLengthM: selectedVariant?.cargoLengthM,
    cargoWidthM: selectedVariant?.cargoWidthM,
    cargoHeightM: selectedVariant?.cargoHeightM,
    cargoVolumeM3: selectedVariant?.cargoVolumeM3,
    payloadKg: selectedVariant?.payloadKg,
    exteriorImage: spec.exteriorImage,
  };

  const newTruckWithKey = ensureTruckKeyProfile(newTruck, {
    provenanceOverride: mode === 'lease' ? 'company' : 'owner',
    randomRoll: true,
  });

  let nextT: TruckingState = {
    ...t,
    ownedTrucks: [...t.ownedTrucks, newTruckWithKey],
    activeTruckUid: t.activeTruckUid || newTruckWithKey.uid,
  };
  nextT = appendLedger(
    nextT,
    save.currentDate,
    'expense',
    mode === 'buy' ? 'purchase' : 'leasing',
    `${mode === 'buy' ? 'Zakup' : mode === 'credit' ? 'Kredyt (wkład własny)' : 'Leasing (wpłata)'} ${spec.brand === 'Iveco' ? 'IVECO' : spec.brand} ${spec.model}${variantTag}`,
    upfrontCost
  );

  const nextCreditScore =
    mode === 'credit'
      ? clamp((fin.nextState.creditScore ?? 650) - 8, 300, 850)
      : fin.nextState.creditScore;

  const brandLabel = spec.brand === 'Iveco' ? 'IVECO' : spec.brand;
  const successMessage =
    mode === 'buy'
      ? `Kupiono ${brandLabel} ${spec.model}${variantTag} (${newTruck.plate}) za ${formatPLN(effectivePrice)}! Pojazd trafił do Twojego garażu.`
      : mode === 'credit'
        ? `Kupiono na kredyt ${brandLabel} ${spec.model}${variantTag} (${newTruck.plate}) — wpłata ${formatPLN(upfrontCost)}, rata ${formatPLN(creditQuote.monthlyInstallment)}/mies. × ${creditQuote.termMonths} mies. Pojazd trafił do garażu!`
        : `Wyleasingowano ${brandLabel} ${spec.model}${variantTag} (${newTruck.plate}) — wpłata ${formatPLN(upfrontCost)}, rata ${formatPLN(leaseQuote.monthlyLeasePln)}/mies. × ${leaseQuote.termMonths} mies. Pojazd trafił do garażu!`;

  return {
    ok: true,
    nextState: {
      ...fin.nextState,
      creditScore: nextCreditScore,
      trucking: nextT,
    },
    message: successMessage,
  };
}

export function refreshUsedCatCTruckMarket(save: SaveGame): SaveGame {
  const t = getTruckingState(save);
  return {
    ...save,
    trucking: {
      ...t,
      usedTruckMarket: generateUsedCatCTruckMarket(true),
    },
  };
}

export function inspectUsedCatCTruck(
  save: SaveGame,
  offerId: string,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const market = t.usedTruckMarket || [];
  const offer = market.find((o) => o.id === offerId);
  if (!offer) return { ok: false, nextState: save, message: 'Nie znaleziono ogłoszenia w komisie.' };
  if (offer.inspected) {
    return { ok: false, nextState: save, message: 'Ten pojazd przeszedł już przegląd diagnostyczny przed zakupem.' };
  }

  const fin = applyFinancialFlow(
    save,
    -offer.inspectionFeePln,
    `Diagnostyka przedzakupowa ciężarówki: ${offer.brand} ${offer.model} (${offer.year})`,
    `${offer.sellerName} · Stacja Kontroli Pojazdów`,
    'car',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków na przegląd.' };

  const updatedMarket: UsedTruckOffer[] = market.map((o) =>
    o.id === offerId ? { ...o, inspected: true } : o
  );
  const faultsInfo =
    offer.faults.length > 0
      ? `Wykryte usterki (${offer.faults.length}, szac. naprawa ${formatPLN(offer.estimatedRepairCost)}): ${offer.faults.join('; ')}`
      : 'Brak ukrytych usterek — stan techniczny potwierdzony!';

  return {
    ok: true,
    nextState: {
      ...fin.nextState,
      trucking: {
        ...t,
        usedTruckMarket: updatedMarket,
      },
    },
    message: `Przegląd zakończony (${offer.trueConditionPct}% — ${offer.trueConditionLabel}). ${faultsInfo}`,
  };
}

export function buyUsedCatCTruck(
  save: SaveGame,
  offerId: string,
  mode: 'buy' | 'credit' | 'lease',
  method: 'bank' | 'cash' = 'bank',
  options?: {
    downPaymentPct?: number;
    termMonths?: 24 | 36 | 48 | 60;
  }
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const market = t.usedTruckMarket || [];
  const offer = market.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, nextState: save, message: 'Ta używana ciężarówka nie jest już dostępna w komisie.' };
  }

  const age = getExactAge(save.birthDate, save.currentDate).years;
  if (age < 18) {
    return { ok: false, nextState: save, message: 'Zakup lub finansowanie ciężarówki wymagają ukończenia 18 lat.' };
  }

  const maxSlots = t.company.founded
    ? (COMPANY_BASE_TIERS.find((b) => b.level === t.company.baseLevel)?.maxTrucks ?? 3)
    : 3;
  if (t.ownedTrucks.length >= maxSlots) {
    return {
      ok: false,
      nextState: save,
      message: t.company.founded
        ? `Osiągnięto limit floty na bazie (${maxSlots} ciężarówek). Rozbuduj bazę w zakładce „Moja firma”.`
        : 'Bez własnej firmy możesz posiadać maks. 3 prywatne ciężarówki w garażu.',
    };
  }

  const hasDefaultedLoan = (save.bankLoans || []).some(
    (l) => l.status === 'collection' || l.status === 'overdue'
  );
  if (mode === 'credit') {
    if (hasDefaultedLoan) {
      return { ok: false, nextState: save, message: 'Odmowa kredytu: posiadasz zaległy kredyt lub sprawę w windykacji.' };
    }
    if ((save.creditScore || 0) < 460) {
      return { ok: false, nextState: save, message: `Odmowa kredytu: wymagany scoring BIK min. 460 pkt.` };
    }
  }

  const spec = getTruckSpecById(offer.baseSpecId);
  const creditQuote = calculateTruckCreditQuote(spec, options?.downPaymentPct, options?.termMonths, offer.price);
  const leaseTerm: 24 | 36 | 48 =
    options?.termMonths === 24 || options?.termMonths === 36 || options?.termMonths === 48
      ? options.termMonths
      : 36;
  const leaseQuote = calculateTruckLeasingQuote(spec, options?.downPaymentPct, leaseTerm, offer.price);

  const upfrontCost =
    mode === 'buy'
      ? offer.price
      : mode === 'credit'
        ? creditQuote.downPaymentPln
        : leaseQuote.initialFeePln;

  const fin = applyFinancialFlow(
    save,
    -upfrontCost,
    `${mode === 'buy' ? 'Zakup używanej ciężarówki' : mode === 'credit' ? 'Kredyt na używaną ciężarówkę' : 'Leasing używanej ciężarówki'}: ${offer.brand} ${offer.model} (${offer.year})`,
    `${offer.sellerName} (${offer.city})`,
    'car',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków.' };

  const newTruck: OwnedTruck = {
    uid: uid('trk'),
    specId: offer.baseSpecId,
    brand: offer.brand,
    model: offer.model,
    plate: generateTruckPlate(),
    year: offer.year,
    purchaseType: mode === 'buy' ? 'owned' : mode === 'credit' ? 'credit' : 'leased',
    purchaseDate: save.currentDate,
    purchasePrice: offer.price,
    mileageKm: offer.mileageKm,
    conditionPct: offer.trueConditionPct,
    fuelLiters: 210,
    fuelTankLiters: spec.fuelTankLiters,
    leaseMonthlyPayment: mode === 'lease' ? leaseQuote.monthlyLeasePln : 0,
    leaseMonthsRemaining: mode === 'lease' ? leaseQuote.termMonths : 0,
    creditMonthlyPayment: mode === 'credit' ? creditQuote.monthlyInstallment : 0,
    creditMonthsRemaining: mode === 'credit' ? creditQuote.termMonths : 0,
    creditTotalMonths: mode === 'credit' ? creditQuote.termMonths : 0,
    creditRemainingPrincipal: mode === 'credit' ? creditQuote.financedPrincipal : 0,
    creditAprPct: mode === 'credit' ? creditQuote.aprPct : 0,
    horsepower: offer.horsepower,
    displacementL: offer.displacementL,
    engineLabel: offer.engineLabel,
    gearbox: offer.gearbox,
    axleConfig: offer.axleConfig,
    drivetrainLabel: offer.drivetrainLabel,
    dmcLabel: offer.dmcLabel,
    monthlyInsurance: spec.monthlyInsurance,
    assignedDriverId: null,
    requiredLicenseCategory: 'C',
    isSoloRigidTruck: true,
    hasTrailer: false,
    isUsedPurchase: true,
    bodyType: offer.bodyVariant.bodyType,
    bodyTypeLabel: offer.bodyVariant.bodyTypeLabel,
    wheelbaseLabel: offer.bodyVariant.wheelbaseLabel,
    cargoLengthM: offer.bodyVariant.cargoLengthM,
    cargoWidthM: offer.bodyVariant.cargoWidthM,
    cargoHeightM: offer.bodyVariant.cargoHeightM,
    cargoVolumeM3: offer.bodyVariant.cargoVolumeM3,
    payloadKg: offer.bodyVariant.payloadKg,
    exteriorImage: offer.exteriorImage,
  };

  const newTruckWithKey = ensureTruckKeyProfile(newTruck, {
    provenanceOverride: mode === 'lease' ? 'company' : 'used_owner',
    randomRoll: true,
  });

  let nextT: TruckingState = {
    ...t,
    ownedTrucks: [...t.ownedTrucks, newTruckWithKey],
    activeTruckUid: t.activeTruckUid || newTruckWithKey.uid,
    usedTruckMarket: market.filter((o) => o.id !== offerId),
  };
  nextT = appendLedger(
    nextT,
    save.currentDate,
    'expense',
    mode === 'buy' ? 'purchase' : 'leasing',
    `Komis kat. C: ${offer.brand === 'Iveco' ? 'IVECO' : offer.brand} ${offer.model} (${offer.year}, ${offer.bodyVariant.bodyTypeLabel})`,
    upfrontCost
  );

  const brandLabel = offer.brand === 'Iveco' ? 'IVECO' : offer.brand;
  return {
    ok: true,
    nextState: {
      ...fin.nextState,
      creditScore:
        mode === 'credit'
          ? clamp((fin.nextState.creditScore ?? 650) - 8, 300, 850)
          : fin.nextState.creditScore,
      trucking: nextT,
    },
    message: `Zakupiono używaną ciężarówkę kat. C: ${brandLabel} ${offer.model} ${offer.year} (${newTruck.plate}, ${offer.bodyVariant.bodyTypeLabel}, stan ${offer.trueConditionPct}%).`,
  };
}

export function payoffTruckFinancing(
  save: SaveGame,
  truckUid: string,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const tr = t.ownedTrucks.find((x) => x.uid === truckUid);
  if (!tr) return { ok: false, nextState: save, message: 'Nie znaleziono ciężarówki.' };
  if (tr.purchaseType === 'owned') {
    return { ok: false, nextState: save, message: 'Ten pojazd jest już w pełni Twoją własnością.' };
  }

  const payoffCost =
    tr.purchaseType === 'credit'
      ? Math.max(5000, Math.round(tr.creditRemainingPrincipal ?? (tr.creditMonthlyPayment ?? 0) * (tr.creditMonthsRemaining ?? 1)))
      : Math.max(10000, Math.round((tr.leaseMonthlyPayment * Math.max(0, tr.leaseMonthsRemaining) * 0.78) + tr.purchasePrice * 0.15));

  const fin = applyFinancialFlow(
    save,
    -payoffCost,
    `Wcześniejsza spłata / wykup ciężarówki: ${tr.brand} ${tr.model} (${tr.plate})`,
    tr.purchaseType === 'credit' ? 'Bank Finansowania Floty PL' : 'Europejski Fundusz Leasingowy',
    'car',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków.' };

  let nextT: TruckingState = {
    ...t,
    ownedTrucks: t.ownedTrucks.map((x) =>
      x.uid === truckUid
        ? {
            ...x,
            purchaseType: 'owned' as const,
            leaseMonthlyPayment: 0,
            leaseMonthsRemaining: 0,
            creditMonthlyPayment: 0,
            creditMonthsRemaining: 0,
            creditRemainingPrincipal: 0,
          }
        : x
    ),
  };
  nextT = appendLedger(
    nextT,
    save.currentDate,
    'expense',
    'leasing',
    `Wykup / spłata całkowita ${tr.brand} ${tr.model}`,
    payoffCost
  );

  return {
    ok: true,
    nextState: {
      ...fin.nextState,
      creditScore: clamp((fin.nextState.creditScore ?? 650) + 12, 300, 850),
      trucking: nextT,
    },
    message: `Spłacono pozostałe zobowiązanie za ${formatPLN(payoffCost)}. ${tr.brand === 'Iveco' ? 'IVECO' : tr.brand} ${tr.model} jest teraz w 100% Twoją własnością!`,
  };
}

export function calculateOwnedTruckResaleValue(tr: OwnedTruck): {
  grossResale: number;
  netResale: number;
} {
  const condFactor = clamp(0.28 + (tr.conditionPct / 100) * 0.56, 0.25, 0.88);
  const mileageFactor = clamp(1 - Math.max(0, tr.mileageKm - 100000) / 1800000, 0.62, 1);
  const grossResale = Math.round(tr.purchasePrice * condFactor * mileageFactor);
  const netResale =
    tr.purchaseType === 'leased'
      ? Math.max(15000, Math.round(tr.purchasePrice * 0.12))
      : tr.purchaseType === 'credit'
        ? Math.max(0, grossResale - Math.round(tr.creditRemainingPrincipal ?? 0))
        : grossResale;
  return { grossResale, netResale };
}

export function calculateOwnedTruckRepairCost(save: SaveGame, tr: OwnedTruck): number {
  const t = getTruckingState(save);
  const wear = Math.max(0, 100 - tr.conditionPct);
  if (wear < 2) return 0;
  const discountPct = t.company.founded
    ? (COMPANY_BASE_TIERS.find((b) => b.level === t.company.baseLevel)?.repairDiscountPct ?? 0)
    : 0;
  const perPctRate = tr.isSoloRigidTruck ? 195 : 185;
  const severitySurcharge = tr.conditionPct < 55 ? 1400 : 450;
  const mileageWearSurcharge = tr.mileageKm > 350000 ? Math.round(((tr.mileageKm - 350000) / 1000) * 6) : 0;
  const rawCost = Math.round(wear * perPctRate + severitySurcharge + mileageWearSurcharge);
  return Math.round(rawCost * (1 - discountPct / 100));
}

export function sellOwnedTruck(
  save: SaveGame,
  truckUid: string
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const tr = t.ownedTrucks.find((x) => x.uid === truckUid);
  if (!tr) return { ok: false, nextState: save, message: 'Nie znaleziono pojazdu.' };
  if (t.activeOrder?.truckUid === truckUid) {
    return { ok: false, nextState: save, message: 'Nie możesz sprzedać ciężarówki podczas trwającego zlecenia.' };
  }

  const { netResale: resaleValue } = calculateOwnedTruckResaleValue(tr);

  const fin = applyFinancialFlow(
    save,
    resaleValue,
    `${tr.purchaseType === 'leased' ? 'Cesja leasingu' : tr.purchaseType === 'credit' ? 'Sprzedaż ciężarówki ze spłatą kredytu' : 'Sprzedaż ciężarówki'}: ${tr.brand} ${tr.model} (${tr.plate})`,
    'Komis Pojazdów Ciężarowych PL',
    'car',
    'bank'
  );

  const remainingTrucks = t.ownedTrucks.filter((x) => x.uid !== truckUid);
  const updatedDrivers = t.company.drivers.map((d) =>
    d.assignedTruckUid === truckUid ? { ...d, assignedTruckUid: null, status: 'idle_no_truck' as const } : d
  );

  const nextT: TruckingState = {
    ...t,
    ownedTrucks: remainingTrucks,
    activeTruckUid: t.activeTruckUid === truckUid ? remainingTrucks[0]?.uid ?? null : t.activeTruckUid,
    company: { ...t.company, drivers: updatedDrivers },
  };

  let nextOwnedCars = fin.nextState.ownedCars;
  let nextSelectedCarId = fin.nextState.selectedCarId;
  if (tr.linkedOwnedCarId && Array.isArray(nextOwnedCars)) {
    nextOwnedCars = nextOwnedCars.filter((c) => c.id !== tr.linkedOwnedCarId);
    if (nextSelectedCarId === tr.linkedOwnedCarId) {
      nextSelectedCarId = nextOwnedCars[0]?.id ?? null;
    }
  }

  return {
    ok: true,
    nextState: {
      ...fin.nextState,
      ownedCars: nextOwnedCars,
      selectedCarId: nextSelectedCarId,
      trucking: nextT,
    },
    message: `Sprzedano / rozliczono ${tr.brand === 'Iveco' ? 'IVECO' : tr.brand} ${tr.model} (${tr.plate}) — rozliczenie netto ${formatPLN(resaleValue)}.`,
  };
}

export function setActivePlayerTruck(save: SaveGame, truckUid: string): SaveGame {
  const t = getTruckingState(save);
  if (!t.ownedTrucks.some((tr) => tr.uid === truckUid)) return save;
  return { ...save, trucking: { ...t, activeTruckUid: truckUid } };
}

export function refuelOwnedTruck(
  save: SaveGame,
  truckUid: string,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const tr = t.ownedTrucks.find((x) => x.uid === truckUid);
  if (!tr) return { ok: false, nextState: save, message: 'Nie znaleziono pojazdu.' };
  const missingLiters = Math.max(0, round2(tr.fuelTankLiters - tr.fuelLiters));
  if (missingLiters < 5) return { ok: false, nextState: save, message: 'Zbiornik paliwa jest już pełny.' };

  const cost = round2(missingLiters * DIESEL_PRICE_PER_LITER);
  const fin = applyFinancialFlow(
    save,
    -cost,
    `Tankowanie ON (${Math.round(missingLiters)} L) — ${tr.brand} ${tr.plate}`,
    'Stacja Paliw TIR · Diesel',
    'car',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków na paliwo.' };

  let nextT: TruckingState = {
    ...t,
    ownedTrucks: t.ownedTrucks.map((x) =>
      x.uid === truckUid ? { ...x, fuelLiters: x.fuelTankLiters } : x
    ),
  };
  nextT = appendLedger(nextT, save.currentDate, 'expense', 'fuel', `Tankowanie ON ${Math.round(missingLiters)} L (${tr.plate})`, cost);

  return {
    ok: true,
    nextState: { ...fin.nextState, trucking: nextT },
    message: `Zatankowano ${Math.round(missingLiters)} L oleju napędowego za ${formatPLN(cost)}.`,
  };
}

export function serviceOwnedTruck(
  save: SaveGame,
  truckUid: string,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const tr = t.ownedTrucks.find((x) => x.uid === truckUid);
  if (!tr) return { ok: false, nextState: save, message: 'Nie znaleziono pojazdu.' };
  const wear = Math.max(0, 100 - tr.conditionPct);
  if (wear < 2) return { ok: false, nextState: save, message: 'Ciężarówka jest w idealnym stanie technicznym (100%).' };

  const discountPct = t.company.founded
    ? (COMPANY_BASE_TIERS.find((b) => b.level === t.company.baseLevel)?.repairDiscountPct ?? 0)
    : 0;
  const cost = calculateOwnedTruckRepairCost(save, tr);

  const fin = applyFinancialFlow(
    save,
    -cost,
    `Serwis i przegląd techniczny — ${tr.brand} ${tr.model} (${tr.plate})`,
    `ASO ${tr.brand === 'Iveco' ? 'IVECO' : tr.brand} Truck Service`,
    'car',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków na serwis.' };

  let nextT: TruckingState = {
    ...t,
    ownedTrucks: t.ownedTrucks.map((x) => (x.uid === truckUid ? { ...x, conditionPct: 100 } : x)),
  };
  nextT = appendLedger(nextT, save.currentDate, 'expense', 'repairs', `Serwis ${tr.brand} ${tr.plate}`, cost);

  const nextOwnedCars =
    tr.linkedOwnedCarId && Array.isArray(fin.nextState.ownedCars)
      ? fin.nextState.ownedCars.map((c) =>
          c.id === tr.linkedOwnedCarId ? { ...c, techPct: 100, defects: [], paintCondition: 95 } : c
        )
      : fin.nextState.ownedCars;

  return {
    ok: true,
    nextState: { ...fin.nextState, ownedCars: nextOwnedCars, trucking: nextT },
    message: `Wykonano pełny serwis ${tr.brand === 'Iveco' ? 'IVECO' : tr.brand} ${tr.plate} (stan: 100%) za ${formatPLN(cost)}${discountPct > 0 ? ` (rabat bazy -${discountPct}%)` : ''}.`,
  };
}

// ============================================================================
// 8. OWN TRANSPORT COMPANY (FOUND, BASE, TRAILERS, AI DRIVERS, CONTRACTS)
// ============================================================================
export function canFoundTransportCompany(save: SaveGame): { ok: boolean; reasons: string[] } {
  const t = getTruckingState(save);
  const reasons: string[] = [];
  if (t.company.founded) return { ok: false, reasons: ['Posiadasz już własną firmę transportową.'] };
  if (!t.credentials.hasCatC) reasons.push('Wymagane prawo jazdy kat. C');
  if (t.completedOrders.length < COMPANY_MIN_ORDERS && t.totalDrivenKm < COMPANY_MIN_KM) {
    reasons.push(
      `Wymagane doświadczenie: min. ${COMPANY_MIN_ORDERS} zrealizowane zlecenia lub ${COMPANY_MIN_KM} km za kierownicą (obecnie ${t.completedOrders.length} zleceń / ${Math.round(t.totalDrivenKm)} km)`
    );
  }
  return { ok: reasons.length === 0, reasons };
}

export function foundTransportCompany(
  save: SaveGame,
  companyName: string,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextState: SaveGame; message: string } {
  const cleanName = companyName.trim();
  if (cleanName.length < 3) {
    return { ok: false, nextState: save, message: 'Nazwa firmy musi mieć co najmniej 3 znaki.' };
  }
  const check = canFoundTransportCompany(save);
  if (!check.ok) return { ok: false, nextState: save, message: check.reasons.join(' · ') };

  const fin = applyFinancialFlow(
    save,
    -COMPANY_FOUNDING_COST,
    `Rejestracja firmy transportowej i licencja wspólnotowa — ${cleanName}`,
    'GITD / CEIDG · Licencja Transportowa',
    'living',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków.' };

  const t = getTruckingState(save);
  let nextT: TruckingState = {
    ...t,
    company: {
      ...t.company,
      founded: true,
      name: cleanName,
      foundedDate: save.currentDate,
      baseLevel: 1,
      totalExpenses: round2(t.company.totalExpenses + COMPANY_FOUNDING_COST),
    },
  };
  nextT = appendLedger(nextT, save.currentDate, 'expense', 'purchase', `Założenie firmy: ${cleanName}`, COMPANY_FOUNDING_COST);

  return {
    ok: true,
    nextState: {
      ...fin.nextState,
      trucking: nextT,
      events: [
        {
          id: uid('ev_comp_trk'),
          date: save.currentDate,
          title: `Założono firmę transportową: ${cleanName}`,
          description: `Uzyskałeś licencję przewoźnika drogowego i otworzyłeś własną bazę transportową!`,
          tone: 'positive' as const,
          amount: -COMPANY_FOUNDING_COST,
        },
        ...(fin.nextState.events || []),
      ].slice(0, 120),
    },
    message: `Gratulacje! Firma transportowa „${cleanName}” została zarejestrowana! Możesz teraz kupować flotę, naczepy i zatrudniać kierowców AI.`,
  };
}

export function upgradeCompanyBase(
  save: SaveGame,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (!t.company.founded) return { ok: false, nextState: save, message: 'Najpierw załóż własną firmę transportową.' };
  if (t.company.baseLevel >= 3) return { ok: false, nextState: save, message: 'Twoja baza ma już maksymalny poziom (Centrum Logistyczne EU).' };

  const nextLevel = (t.company.baseLevel + 1) as 2 | 3;
  const spec = COMPANY_BASE_TIERS.find((b) => b.level === nextLevel)!;
  const fin = applyFinancialFlow(
    save,
    -spec.upgradeCost,
    `Rozbudowa bazy transportowej: ${spec.name}`,
    'Generalny Wykonawca Budowlany',
    'living',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków.' };

  let nextT: TruckingState = {
    ...t,
    company: {
      ...t.company,
      baseLevel: nextLevel,
      totalExpenses: round2(t.company.totalExpenses + spec.upgradeCost),
    },
  };
  nextT = appendLedger(nextT, save.currentDate, 'expense', 'purchase', `Rozbudowa bazy: ${spec.name}`, spec.upgradeCost);

  return {
    ok: true,
    nextState: { ...fin.nextState, trucking: nextT },
    message: `Rozbudowano bazę do poziomu ${nextLevel}: ${spec.name}!`,
  };
}

export function buyCompanyTrailer(
  save: SaveGame,
  trailerType: TrailerTypeId,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (!t.company.founded) return { ok: false, nextState: save, message: 'Zakup naczep dostępny po założeniu własnej firmy.' };
  const spec = TRAILER_SPECS[trailerType];
  const fin = applyFinancialFlow(
    save,
    -spec.buyPrice,
    `Zakup naczepy: ${spec.name}`,
    'Schmitz Cargobull / Wielton PL',
    'car',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków.' };

  let nextT: TruckingState = {
    ...t,
    company: {
      ...t.company,
      trailers: [
        ...t.company.trailers,
        {
          uid: uid('trl'),
          type: trailerType,
          name: spec.name,
          purchaseDate: save.currentDate,
          purchasePrice: spec.buyPrice,
          conditionPct: 100,
        },
      ],
      totalExpenses: round2(t.company.totalExpenses + spec.buyPrice),
    },
  };
  nextT = appendLedger(nextT, save.currentDate, 'expense', 'purchase', `Zakup naczepy: ${spec.name}`, spec.buyPrice);

  return {
    ok: true,
    nextState: { ...fin.nextState, trucking: nextT },
    message: `Kupiono naczepę: ${spec.name} za ${formatPLN(spec.buyPrice)}.`,
  };
}

export function hireAiDriver(
  save: SaveGame,
  candidateId: string
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (!t.company.founded) return { ok: false, nextState: save, message: 'Najpierw załóż firmę transportową.' };
  const baseSpec = COMPANY_BASE_TIERS.find((b) => b.level === t.company.baseLevel)!;
  if (t.company.drivers.length >= baseSpec.maxDrivers) {
    return {
      ok: false,
      nextState: save,
      message: `Osiągnięto limit kierowców AI (${baseSpec.maxDrivers}). Rozbuduj bazę!`,
    };
  }
  const cand = t.company.driverCandidates.find((c) => c.id === candidateId);
  if (!cand) return { ok: false, nextState: save, message: 'Kandydat nie jest już dostępny.' };

  // Auto-assign to a free truck if one exists
  const freeTruck = t.ownedTrucks.find((tr) => !tr.assignedDriverId && tr.uid !== t.activeTruckUid);
  const hired: AiCompanyDriver = {
    ...cand,
    id: uid('aidrv'),
    hiredDate: save.currentDate,
    assignedTruckUid: freeTruck ? freeTruck.uid : null,
    status: freeTruck ? 'active_route' : 'idle_no_truck',
  };

  const nextTrucks = freeTruck
    ? t.ownedTrucks.map((tr) => (tr.uid === freeTruck.uid ? { ...tr, assignedDriverId: hired.id } : tr))
    : t.ownedTrucks;

  return {
    ok: true,
    nextState: {
      ...save,
      trucking: {
        ...t,
        ownedTrucks: nextTrucks,
        company: {
          ...t.company,
          drivers: [...t.company.drivers, hired],
          driverCandidates: t.company.driverCandidates.filter((c) => c.id !== candidateId),
        },
      },
    },
    message: freeTruck
      ? `Zatrudniono kierowcę AI: ${hired.fullName} i przydzielono mu ${freeTruck.brand} ${freeTruck.plate}!`
      : `Zatrudniono kierowcę AI: ${hired.fullName}. Przydziel mu wolną ciężarówkę, aby zaczął zarabiać.`,
  };
}

export function fireAiDriver(save: SaveGame, driverId: string): SaveGame {
  const t = getTruckingState(save);
  return {
    ...save,
    trucking: {
      ...t,
      ownedTrucks: t.ownedTrucks.map((tr) =>
        tr.assignedDriverId === driverId ? { ...tr, assignedDriverId: null } : tr
      ),
      company: {
        ...t.company,
        drivers: t.company.drivers.filter((d) => d.id !== driverId),
      },
    },
  };
}

export function updateAiDriverSalary(save: SaveGame, driverId: string, newSalaryPln: number): SaveGame {
  const t = getTruckingState(save);
  const safeSal = clamp(Math.round(newSalaryPln), 5500, 22000);
  return {
    ...save,
    trucking: {
      ...t,
      company: {
        ...t.company,
        drivers: t.company.drivers.map((d) =>
          d.id === driverId ? { ...d, monthlySalaryPln: safeSal } : d
        ),
      },
    },
  };
}

export function assignAiDriverToTruck(
  save: SaveGame,
  driverId: string,
  truckUid: string | null
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (truckUid) {
    const truck = t.ownedTrucks.find((tr) => tr.uid === truckUid);
    if (!truck) return { ok: false, nextState: save, message: 'Nie znaleziono pojazdu.' };
    if (truck.assignedDriverId && truck.assignedDriverId !== driverId) {
      return { ok: false, nextState: save, message: 'Ta ciężarówka jest już przypisana do innego kierowcy.' };
    }
  }
  const nextTrucks = t.ownedTrucks.map((tr) => {
    if (tr.assignedDriverId === driverId && tr.uid !== truckUid) {
      return { ...tr, assignedDriverId: null };
    }
    if (truckUid && tr.uid === truckUid) {
      return { ...tr, assignedDriverId: driverId };
    }
    return tr;
  });
  const nextDrivers = t.company.drivers.map((d) =>
    d.id === driverId
      ? {
          ...d,
          assignedTruckUid: truckUid,
          status: truckUid ? ('active_route' as const) : ('idle_no_truck' as const),
        }
      : d
  );

  return {
    ok: true,
    nextState: {
      ...save,
      trucking: {
        ...t,
        ownedTrucks: nextTrucks,
        company: { ...t.company, drivers: nextDrivers },
      },
    },
    message: truckUid ? 'Przypisano kierowcę AI do ciężarówki — rozpoczął realizację tras!' : 'Odpięto kierowcę od ciężarówki.',
  };
}

export function signCompanyContract(
  save: SaveGame,
  title: string,
  dailyBonus: number,
  days: number
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (!t.company.founded) return { ok: false, nextState: save, message: 'Najpierw załóż firmę transportową.' };
  if (t.company.drivers.filter((d) => d.assignedTruckUid).length === 0) {
    return { ok: false, nextState: save, message: 'Potrzebujesz co najmniej 1 aktywnego kierowcy AI z przydzieloną ciężarówką.' };
  }
  return {
    ok: true,
    nextState: {
      ...save,
      trucking: {
        ...t,
        company: {
          ...t.company,
          activeContractTitle: title,
          activeContractDailyBonus: dailyBonus,
          activeContractDaysLeft: days,
        },
      },
    },
    message: `Podpisano kontrakt spedycyjny „${title}” (+${formatPLN(dailyBonus)}/dzień przez ${days} dni).`,
  };
}

export function setCompanyBonusPolicyTier(
  save: SaveGame,
  tier: CompanyBonusPolicyTier
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (!t.company.founded) {
    return { ok: false, nextState: save, message: 'Najpierw załóż własną firmę transportową.' };
  }
  const spec = COMPANY_BONUS_POLICIES[tier];
  return {
    ok: true,
    nextState: {
      ...save,
      trucking: {
        ...t,
        company: {
          ...t.company,
          bonusPolicyTier: tier,
        },
      },
    },
    message: `Zmieniono politykę premii za terminowość firmy na: ${spec.title}.`,
  };
}

export function simulateTachographRest(
  save: SaveGame,
  restMinutes: number,
  label: string
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const startMin = save.currentTimeMinutes;
  const totalMin = startMin + restMinutes;
  const daysDelta = Math.floor(totalMin / 1440);
  const nextMin = totalMin % 1440;
  const nextDate = daysDelta > 0 ? addDaysISO(save.currentDate, daysDelta) : save.currentDate;

  const nextTacho = applyTachographMinutes(
    { ...t.tachograph, mode: 'rest' },
    restMinutes,
    nextDate,
    startMin,
    nextMin,
    0,
    label
  );

  const nextOrder = t.activeOrder
    ? {
        ...t.activeOrder,
        isDrivingNow: false,
        elapsedMinutes: t.activeOrder.elapsedMinutes + restMinutes,
      }
    : null;

  return {
    ok: true,
    nextState: {
      ...save,
      currentDate: nextDate,
      currentTimeMinutes: nextMin,
      energy: clamp(round2((save.energy || 70) + (restMinutes >= 540 ? 45 : 15)), 0, 100),
      restLevel: clamp(round2((save.restLevel ?? 80) + (restMinutes >= 540 ? 55 : 18)), 0, 100),
      stress: clamp(round2((save.stress || 20) - (restMinutes >= 540 ? 15 : 5)), 0, 100),
      trucking: {
        ...t,
        activeOrder: nextOrder,
        tachograph: nextTacho,
      },
    },
    message: `Odebrano ${label} (${formatMinutesHHMM(restMinutes)}). Tachograf zaktualizowany zgodnie z normą UE 561/2006.`,
  };
}
