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
import { ensureCarKeyProfile, ensureTruckKeyProfile } from './carKeys';
import { awardSkillExperience } from './skillsExperience';
import { pickJudgeForCase, updateCaseRegistryStatus } from './justiceSystem';
import { isValidPesel } from './pesel';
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
  generateUsedTractorMarket,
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
  CompanyActiveDispatch,
  CompanyBonusPolicyTier,
  CompanyLedgerEntry,
  CompanyTripSettlementReport,
  DriverRankId,
  ItdInspectionCheckItem,
  ItdInspectionRecord,
  OwnedTrailer,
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
import { BankTransaction, CourtCaseRecord, SaveGame } from './types';
import type { OwnedCar } from './cars';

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

export function computeDriverRank(level: number): DriverRankId {
  if (level >= 6) return 'Mistrz Transportu';
  if (level >= 4) return 'Starszy Kierowca';
  if (level >= 3) return 'Kierowca Flotowy';
  if (level >= 2) return 'Młodszy Kierowca';
  return 'Stażysta';
}

export function normalizeAiDriverProfile(drv: AiCompanyDriver): AiCompanyDriver {
  const parts = (drv.fullName || 'Kierowca Flotowy').trim().split(/\s+/);
  const firstName = drv.firstName || parts[0] || 'Kierowca';
  const lastName = drv.lastName || parts.slice(1).join(' ') || 'Transportowy';
  const level = Math.max(1, drv.level ?? Math.max(1, Math.min(6, 1 + Math.floor((drv.experienceYears || 0) / 4))));
  const xpToNextLevel = drv.xpToNextLevel ?? Math.round(200 * Math.pow(1.35, level - 1));
  return {
    ...drv,
    firstName,
    lastName,
    pesel: drv.pesel || '90041505128',
    level,
    xp: drv.xp ?? 0,
    xpToNextLevel,
    rank: drv.rank || computeDriverRank(level),
    safetyRating: drv.safetyRating ?? clamp(Math.round((drv.skillRating || 75) + 2), 45, 99),
    cargoCareRating: drv.cargoCareRating ?? clamp(Math.round((drv.skillRating || 75) + 1), 45, 99),
    accruedSalaryPln: drv.accruedSalaryPln ?? 0,
    activeDispatchId: drv.activeDispatchId ?? null,
    currentLocationLabel: drv.currentLocationLabel || (drv.assignedTruckUid ? 'Baza firmy (Żerań-Logistyk)' : 'Oczekuje na przydział'),
    tripHistory: Array.isArray(drv.tripHistory) ? drv.tripHistory : [],
  };
}

export function awardAiDriverXp(
  drv: AiCompanyDriver,
  xpDelta: number
): { nextDriver: AiCompanyDriver; leveledUp: boolean; levelBefore: number; levelAfter: number } {
  const norm = normalizeAiDriverProfile(drv);
  const levelBefore = norm.level ?? 1;
  let level = levelBefore;
  let xp = (norm.xp ?? 0) + Math.max(0, Math.round(xpDelta));
  let xpToNext = norm.xpToNextLevel ?? 200;
  let skill = norm.skillRating;
  let eco = norm.ecoDrivingRating;
  let safety = norm.safetyRating ?? 78;
  let cargo = norm.cargoCareRating ?? 78;

  while (xp >= xpToNext && level < 12) {
    xp -= xpToNext;
    level += 1;
    xpToNext = Math.round(xpToNext * 1.32);
    skill = clamp(skill + 2, 1, 99);
    eco = clamp(eco + 2, 1, 99);
    safety = clamp(safety + 2, 1, 99);
    cargo = clamp(cargo + 2, 1, 99);
  }

  return {
    nextDriver: {
      ...norm,
      level,
      xp,
      xpToNextLevel: xpToNext,
      rank: computeDriverRank(level),
      skillRating: skill,
      ecoDrivingRating: eco,
      safetyRating: safety,
      cargoCareRating: cargo,
    },
    leveledUp: level > levelBefore,
    levelBefore,
    levelAfter: level,
  };
}

function createInitialDriverCandidates(currentDate: string): AiCompanyDriver[] {
  return AI_DRIVER_POOL_TEMPLATES.map((tpl, idx) =>
    normalizeAiDriverProfile({
      ...tpl,
      id: `cand_${idx}_${tpl.fullName.toLowerCase().replace(/[^a-z]/g, '').slice(0, 6)}`,
      hiredDate: currentDate,
      assignedTruckUid: null,
      totalOrdersCompleted: Math.floor(tpl.experienceYears * 45),
      totalRevenueGenerated: 0,
      status: 'idle_no_truck',
    })
  );
}

export function buildSyncedOwnedCarForTruck(
  truck: OwnedTruck,
  saveDate: string,
  attachedTrailer?: OwnedTrailer | null
): OwnedCar {
  const spec = getTruckSpecById(truck.specId);
  const paintHex = truck.paintHex || spec.accentHex || '#2563eb';
  const hasSemiTrailer = Boolean(!truck.isSoloRigidTruck && (attachedTrailer || truck.assignedTrailerUid || truck.hasTrailer));
  const trailerLabel = attachedTrailer
    ? `${attachedTrailer.name} (${attachedTrailer.type})`
    : truck.bodyTypeLabel || (truck.isSoloRigidTruck ? 'Zabudowa na ramie' : 'Ciągnik siodłowy');

  const car: OwnedCar = {
    id: truck.linkedOwnedCarId || `car-trk-${truck.uid}`,
    config: {
      brand: truck.brand === 'Iveco' ? 'IVECO' : truck.brand,
      modelId: truck.specId,
      modelName: truck.model,
      generation: String(truck.year),
      photoUrl: truck.exteriorImage || spec.exteriorImage,
      bodyType: 'boxy_suv',
      trimLevel: 2,
      trimName: truck.companyLiveryLabel || 'Flota Ciężarowa',
      engineId: truck.engineLabel || 'diesel_heavy',
      engineLabel: truck.engineLabel || `${truck.displacementL ?? 12.8} l Diesel (${truck.horsepower ?? spec.horsepower} KM)`,
      drive: 'RWD',
      hp: truck.horsepower ?? spec.horsepower,
      paintId: 'fleet_paint',
      paintName: 'Lakier flotowy',
      paintHex,
      paintMetalness: 0.45,
      paintRoughness: 0.35,
      wheelId: 'heavy_steel',
      wheelName: 'Koła ciężarowe 22.5"',
      wheelHex: '#94a3b8',
      wheelStyle: 'multispoke',
      blackPack: false,
      caliperId: 'std',
      caliperHex: '#475569',
      interiorId: 'truck_cab',
      interiorName: 'Kabina sypialna / dzienna',
      interiorHex: '#1e293b',
      interiorAccentHex: paintHex,
      fuelType: 'Diesel',
      displacementCc: Math.round((truck.displacementL ?? spec.displacementL) * 1000),
      massKg: truck.isSoloRigidTruck ? 11800 : hasSemiTrailer ? 34500 : 8200,
      gearbox: truck.gearbox || spec.gearbox,
      topSpeedKmh: 90,
      isTruckCatC: true,
      requiredLicenseCategory: truck.isSoloRigidTruck ? 'C' : 'CE',
      hasTrailer: hasSemiTrailer,
      truckBodyTypeLabel: trailerLabel,
      wheelbaseLabel: truck.wheelbaseLabel,
      cargoLengthM: truck.cargoLengthM,
      cargoWidthM: truck.cargoWidthM,
      cargoHeightM: truck.cargoHeightM,
      cargoVolumeM3: truck.cargoVolumeM3,
      payloadKg: truck.payloadKg,
      gvwKg: truck.isSoloRigidTruck ? 12000 : 40000,
    },
    year: truck.year,
    mileageKm: truck.mileageKm,
    purchasePrice: truck.purchasePrice,
    currentValue: truck.purchasePrice,
    monthlyUpkeep: truck.monthlyInsurance,
    acquiredDate: truck.purchaseDate || saveDate,
    source: truck.isUsedPurchase ? 'olx' : 'showroom',
    scenery: 'garage',
    plateNumber: truck.plate,
    fuelType: 'Diesel',
    gearbox: truck.gearbox || spec.gearbox,
    fuelPct: clamp(Math.round((truck.fuelLiters / Math.max(1, truck.fuelTankLiters)) * 100), 5, 100),
    techPct: clamp(Math.round(truck.conditionPct), 5, 100),
    cleanlinessPct: 92,
    doorsCount: 2,
    seatsCount: 2,
    ocPolicyActive: true,
    ocPaidUntilDate: addDaysISO(saveDate, 30),
    inspectionValidUntilDate: addDaysISO(saveDate, 365),
    acPolicyActive: true,
    acPaidUntilDate: addDaysISO(saveDate, 30),
    financingType: truck.purchaseType === 'leased' ? 'leasing' : truck.purchaseType === 'credit' ? 'credit' : 'cash',
    isRental: truck.purchaseType === 'rented',
    rentalContractId: truck.rentalMeta?.contractId,
    rentalEndDate: truck.rentalMeta?.endDate,
    rentalPortalName: truck.rentalMeta?.portalName,
    isTruckCatC: true,
    isSoloRigidTruck: Boolean(truck.isSoloRigidTruck),
    requiredLicenseCategory: truck.isSoloRigidTruck ? 'C' : 'CE',
    hasTrailer: hasSemiTrailer,
    truckBodyTypeLabel: trailerLabel,
    wheelbaseLabel: truck.wheelbaseLabel,
    cargoLengthM: truck.cargoLengthM,
    cargoWidthM: truck.cargoWidthM,
    cargoHeightM: truck.cargoHeightM,
    cargoVolumeM3: truck.cargoVolumeM3,
    payloadKg: truck.payloadKg,
    gvwKg: truck.isSoloRigidTruck ? 12000 : 40000,
    linkedTruckUid: truck.uid,
  };

  return ensureCarKeyProfile(car, {
    provenanceOverride: truck.purchaseType === 'rented' ? 'rental' : truck.purchaseType === 'leased' ? 'company' : 'owner',
    randomRoll: false,
  });
}

function syncTruckIntoOwnedCars(save: SaveGame, truck: OwnedTruck, attachedTrailer?: OwnedTrailer | null): { nextSave: SaveGame; linkedCarId: string } {
  const existingCars = Array.isArray(save.ownedCars) ? save.ownedCars : [];
  const existingIdx = existingCars.findIndex(
    (c) => c.linkedTruckUid === truck.uid || (truck.linkedOwnedCarId && c.id === truck.linkedOwnedCarId)
  );
  const synced = buildSyncedOwnedCarForTruck(truck, save.currentDate, attachedTrailer);
  if (existingIdx >= 0) {
    const prev = existingCars[existingIdx];
    const updatedCar: OwnedCar = {
      ...prev,
      ...synced,
      id: prev.id,
      keyProfile: prev.keyProfile ?? synced.keyProfile,
    };
    const nextCars = existingCars.map((c, idx) => (idx === existingIdx ? updatedCar : c));
    return {
      nextSave: { ...save, ownedCars: nextCars },
      linkedCarId: updatedCar.id,
    };
  }
  return {
    nextSave: {
      ...save,
      ownedCars: [synced, ...existingCars],
      selectedCarId: save.selectedCarId || synced.id,
    },
    linkedCarId: synced.id,
  };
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
    usedTractorMarket: generateUsedTractorMarket(false),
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
      companyFreightBoard: generateFreightBoard(save.currentDate, 12),
      companyFreightBoardLastRefreshDate: save.currentDate,
      activeDispatches: [],
      settlementReports: [],
      unreadSettlementIds: [],
      companyColorHex: '#1d4ed8',
    },
    lastMonthlyBillingMonth: null,
    liveTruckPositions: {},
    livePlayerScenery: null,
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
          : generateFreightBoard(save.currentDate, 12),
      usedTruckMarket:
        Array.isArray(t.usedTruckMarket) && t.usedTruckMarket.length > 0
          ? t.usedTruckMarket
          : generateUsedCatCTruckMarket(false),
      usedTractorMarket:
        Array.isArray(t.usedTractorMarket) && t.usedTractorMarket.length > 0
          ? t.usedTractorMarket
          : generateUsedTractorMarket(false),
      onTimeStreak: t.onTimeStreak ?? 0,
      bestOnTimeStreak: t.bestOnTimeStreak ?? 0,
      totalOnTimeOrders: t.totalOnTimeOrders ?? 0,
      totalLateOrders: t.totalLateOrders ?? 0,
      company: {
        ...t.company,
        driverCandidates:
          Array.isArray(t.company?.driverCandidates) && t.company.driverCandidates.length > 0
            ? t.company.driverCandidates.map(normalizeAiDriverProfile)
            : createInitialDriverCandidates(save.currentDate),
        drivers: Array.isArray(t.company?.drivers)
          ? t.company.drivers.map(normalizeAiDriverProfile)
          : [],
        trailers: Array.isArray(t.company?.trailers) ? t.company.trailers : [],
        bonusPolicyTier: t.company?.bonusPolicyTier ?? 'standard',
        punctualityScorePct: t.company?.punctualityScorePct ?? 85,
        onTimeDeliveriesCount: t.company?.onTimeDeliveriesCount ?? 0,
        lateDeliveriesCount: t.company?.lateDeliveriesCount ?? 0,
        totalPunctualityBonusesPln: t.company?.totalPunctualityBonusesPln ?? 0,
        companyFreightBoard:
          Array.isArray(t.company?.companyFreightBoard) && t.company.companyFreightBoard.length > 0
            ? t.company.companyFreightBoard
            : generateFreightBoard(save.currentDate, 12),
        companyFreightBoardLastRefreshDate:
          t.company?.companyFreightBoardLastRefreshDate || save.currentDate,
        activeDispatches: Array.isArray(t.company?.activeDispatches)
          ? t.company.activeDispatches
          : [],
        settlementReports: Array.isArray(t.company?.settlementReports)
          ? t.company.settlementReports
          : [],
        unreadSettlementIds: Array.isArray(t.company?.unreadSettlementIds)
          ? t.company.unreadSettlementIds
          : [],
        companyColorHex: t.company?.companyColorHex || '#1d4ed8',
      },
      ledger: Array.isArray(t.ledger) ? t.ledger : [],
      completedOrders: Array.isArray(t.completedOrders) ? t.completedOrders : [],
      inspectionHistory: Array.isArray(t.inspectionHistory) ? t.inspectionHistory : [],
      finesHistory: Array.isArray(t.finesHistory) ? t.finesHistory : [],
      employmentHistory: Array.isArray(t.employmentHistory) ? t.employmentHistory : [],
      liveTruckPositions:
        t.liveTruckPositions && typeof t.liveTruckPositions === 'object' ? t.liveTruckPositions : {},
      livePlayerScenery:
        t.livePlayerScenery && typeof t.livePlayerScenery === 'object' ? t.livePlayerScenery : null,
      ownedTrucks: Array.isArray(t.ownedTrucks)
        ? t.ownedTrucks.map((tr) => {
            const spec = getTruckSpecById(tr.specId);
            const fallbackVariant = spec.bodyVariants?.[0] ?? CAT_C_BODY_VARIANTS[tr.specId]?.[0];
            const baseTruck: OwnedTruck = {
              ...tr,
              horsepower: tr.horsepower ?? spec.horsepower,
              displacementL: tr.displacementL ?? spec.displacementL,
              engineLabel: tr.engineLabel ?? spec.engineLabel,
              torqueNm: tr.torqueNm ?? spec.torqueNm,
              gearbox: tr.gearbox ?? spec.gearbox,
              axleConfig: tr.axleConfig ?? spec.axleConfig,
              drivetrainLabel: tr.drivetrainLabel ?? spec.drivetrainLabel,
              dmcLabel: tr.dmcLabel ?? spec.dmcLabel,
              fuelConsumptionLPer100Km: tr.fuelConsumptionLPer100Km ?? spec.fuelConsumptionLPer100Km,
              requiredLicenseCategory: tr.requiredLicenseCategory ?? spec.requiredLicenseCategory ?? 'CE',
              isSoloRigidTruck: tr.isSoloRigidTruck ?? Boolean(spec.isSoloRigidTruck),
              isTractorUnit: tr.isTractorUnit ?? !Boolean(tr.isSoloRigidTruck ?? spec.isSoloRigidTruck),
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
              assignedTrailerUid: tr.assignedTrailerUid ?? null,
              paintHex: tr.paintHex ?? spec.accentHex,
              liveStatus: tr.liveStatus ?? 'postoj',
              currentLocationLabel: tr.currentLocationLabel ?? 'Baza firmy (Żerań-Logistyk)',
              engineWearPct: tr.engineWearPct ?? Math.round(clamp(100 - tr.conditionPct, 5, 85)),
              clutchGearboxWearPct: tr.clutchGearboxWearPct ?? Math.round(clamp(100 - tr.conditionPct, 5, 85)),
              tireConditionPct: tr.tireConditionPct ?? Math.round(clamp(tr.conditionPct, 25, 100)),
              suspensionConditionPct: tr.suspensionConditionPct ?? Math.round(clamp(tr.conditionPct, 25, 100)),
              serviceHistory: Array.isArray(tr.serviceHistory) ? tr.serviceHistory : [],
              minorFaults: Array.isArray(tr.minorFaults) ? tr.minorFaults : [],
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
  liveOptions?: {
    speedOverrideKmh?: number;
    extraCargoDamagePct?: number;
    isDrivingTruckInScenery?: boolean;
    liveTruckLocationLabel?: string;
  }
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

    const sceneryDrivingActive =
      Boolean(liveOptions?.isDrivingTruckInScenery) &&
      (liveOptions?.speedOverrideKmh ?? 0) > 2;
    const tachoModeForTick: TachographMode =
      isDriving || sceneryDrivingActive
        ? 'driving'
        : t.tachograph.mode === 'driving'
          ? 'other_work'
          : t.tachograph.mode;
    const effectiveSpeedForTacho = sceneryDrivingActive
      ? Math.round(liveOptions?.speedOverrideKmh ?? speedKmh)
      : speedKmh;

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
        effectiveSpeedForTacho,
        isDriving || sceneryDrivingActive
          ? `Trasa: ${activeOrder.originCity} → ${activeOrder.destinationCity}`
          : undefined
      ),
    };
  } else {
    // No active freight order — sync live scenery truck driving or track rest/other_work
    const sceneryDrivingNow =
      Boolean(liveOptions?.isDrivingTruckInScenery) &&
      (liveOptions?.speedOverrideKmh ?? 0) > 2;
    const effectiveMode: TachographMode = sceneryDrivingNow
      ? 'driving'
      : liveOptions?.isDrivingTruckInScenery
        ? 'other_work'
        : t.tachograph.mode === 'driving'
          ? 'rest'
          : t.tachograph.mode;
    const liveSpd = sceneryDrivingNow ? Math.round(liveOptions?.speedOverrideKmh ?? 0) : 0;
    t = {
      ...t,
      tachograph: applyTachographMinutes(
        { ...t.tachograph, mode: effectiveMode },
        minutesAdded,
        save.currentDate,
        startTime,
        endTime,
        liveSpd,
        sceneryDrivingNow
          ? `Jazda w scenerii (${liveOptions?.liveTruckLocationLabel || 'miasto'})`
          : undefined
      ),
    };
  }

  // Real-time simulation for active company AI dispatches
  if (t.company.founded && Array.isArray(t.company.activeDispatches) && t.company.activeDispatches.length > 0) {
    const compStep = simulateCompanyDispatchesMinutes(
      { ...nextSave, trucking: t },
      minutesAdded
    );
    nextSave = compStep.nextState;
    t = getTruckingState(nextSave);
  }

  return {
    ...nextSave,
    trucking: t,
  };
}

export function triggerUndeclaredRentalCriminalCase(
  save: SaveGame,
  truck: OwnedTruck,
  driverName: string,
  incidentSummary: string,
  penaltyPln: number
): SaveGame {
  if (truck.rentalMeta?.criminalCaseFiled) return save;
  const seedNum = Date.now() + truck.uid.length * 97;
  const caseNumber = `II K ${Math.floor(120 + (seedNum % 860))}/${save.currentDate.slice(0, 4)}`;
  const judge = pickJudgeForCase(seedNum);
  const fineAmt = Math.max(4800, Math.round(penaltyPln * 1.45));
  const caseId = uid('court_rent');
  const newCase: CourtCaseRecord = {
    id: caseId,
    caseNumber,
    charges: [
      'Art. 286 § 1 KK w zw. z umową najmu ciężarówki — zatajenie powierzenia pojazdu osobie trzeciej (pracownikowi)',
      'Art. 177 § 1 KK / Art. 86 KW — doprowadzenie do kolizji drogowej pojazdem wypożyczalni bez autoryzacji kierowcy',
    ],
    summary: `Wynajęty pojazd ${truck.brand} ${truck.model} (${truck.plate}) prowadzony przez pracownika (${driverName}) brał udział w kolizji (${incidentSummary}). W umowie najmu nie zaznaczono opcji „Ktoś inny będzie korzystał z ciągnika/pojazdu” i nie podano numeru PESEL kierowcy. Wypożyczalnia złożyła zawiadomienie o przestępstwie i regres odszkodowawczy.`,
    evidenceItems: [
      `Umowa najmu ${truck.rentalMeta?.contractId || truck.uid} bez deklaracji innego kierowcy (+0% dopłaty)`,
      `Protokół Policji z kolizji kierowcy: ${driverName}`,
      `Zapis tachografu cyfrowego oraz dane GPS pojazdu ${truck.plate}`,
    ],
    evidenceStrength: 'strong',
    severity: 'financial_crime',
    filedDate: save.currentDate,
    basePrisonDays: 0,
    baseFineAmount: fineAmt,
    victimDamagesPln: Math.round(penaltyPln),
    status: 'awaiting_plea',
    proceedingStatus: 'OSKARZONY',
    judgeProfile: judge,
    prosecutorName: 'Prok. Tomasz Król (Prokuratura Rejonowa)',
  };

  let nextSave: SaveGame = {
    ...save,
    legal: {
      ...save.legal,
      pendingCourtCases: [newCase, ...(save.legal?.pendingCourtCases || [])],
      caseRegistry: updateCaseRegistryStatus(
        save.legal?.caseRegistry || [],
        caseNumber,
        'OSKARZONY',
        save.currentDate,
        'Wniesiono akt oskarżenia',
        newCase.summary,
        {
          title: 'Nieuprawnione udostępnienie wynajętej ciężarówki + kolizja pracownika',
          crimeCategory: 'Przestępstwo finansowe / drogowe',
          evidenceSummary: newCase.evidenceItems,
          judgeName: judge.name,
          judgeStyle: judge.style,
          prosecutorName: 'Prok. Tomasz Król (Prokuratura Rejonowa)',
        }
      ),
    },
    events: [
      {
        id: uid('ev_rent_case'),
        date: save.currentDate,
        title: `Sprawa karna ${caseNumber}: kolizja niezgłoszonym wynajętym TIR-em!`,
        description: `Pracownik ${driverName} spowodował szkodę w wynajętym pojeździe ${truck.brand} ${truck.model} (${truck.plate}) bez zaznaczenia opcji innego kierowcy. Sprawa trafiła do mSĄD (grzywna bazowa ${formatPLN(fineAmt)}).`,
        tone: 'negative' as const,
        amount: 0,
      },
      ...(save.events || []),
    ].slice(0, 120),
  };

  if (nextSave.trucking) {
    nextSave = {
      ...nextSave,
      trucking: {
        ...nextSave.trucking,
        ownedTrucks: nextSave.trucking.ownedTrucks.map((tr) =>
          tr.uid === truck.uid && tr.rentalMeta
            ? {
                ...tr,
                rentalMeta: {
                  ...tr.rentalMeta,
                  criminalCaseFiled: true,
                  criminalCaseNumber: caseNumber,
                },
              }
            : tr
        ),
      },
    };
  }
  return nextSave;
}

function simulateCompanyDispatchesMinutes(
  save: SaveGame,
  minutesAdded: number
): { nextState: SaveGame; completedReports: CompanyTripSettlementReport[]; highlights: string[] } {
  let t = getTruckingState(save);
  const dispatches = [...(t.company.activeDispatches || [])];
  if (dispatches.length === 0) {
    return { nextState: save, completedReports: [], highlights: [] };
  }

  let workingSave = save;
  const baseSpec =
    COMPANY_BASE_TIERS.find((b) => b.level === t.company.baseLevel) || COMPANY_BASE_TIERS[0];
  const policyTier: CompanyBonusPolicyTier = t.company.bonusPolicyTier ?? 'standard';
  const policySpec = COMPANY_BONUS_POLICIES[policyTier];

  let trucks = [...t.ownedTrucks];
  let trailers = [...t.company.trailers];
  let drivers = [...t.company.drivers.map(normalizeAiDriverProfile)];
  let companyPunctuality = t.company.punctualityScorePct ?? 85;
  let totalRev = t.company.totalRevenue;
  let totalExp = t.company.totalExpenses;
  let onTimeCnt = t.company.onTimeDeliveriesCount ?? 0;
  let lateCnt = t.company.lateDeliveriesCount ?? 0;
  let bonusSum = t.company.totalPunctualityBonusesPln ?? 0;

  const remainingDispatches: CompanyActiveDispatch[] = [];
  const completedReports: CompanyTripSettlementReport[] = [];
  const highlights: string[] = [];

  for (const rawD of dispatches) {
    if (rawD.isPlayerSelfOrder) {
      remainingDispatches.push(rawD);
      continue;
    }

    let d = { ...rawD, elapsedMinutes: rawD.elapsedMinutes + minutesAdded };
    const tIdx = trucks.findIndex((tr) => tr.uid === d.truckUid);
    const dIdx = drivers.findIndex((dr) => dr.id === d.driverId);
    const trk = tIdx >= 0 ? trucks[tIdx] : null;
    const drv = dIdx >= 0 ? drivers[dIdx] : null;
    const trlIdx = d.trailerUid ? trailers.findIndex((tl) => tl.uid === d.trailerUid) : -1;
    const trl = trlIdx >= 0 ? trailers[trlIdx] : null;

    if (!trk || !drv) continue;

    const hourlyWage = drv.monthlySalaryPln / 176;
    let remMin = minutesAdded;

    // 1. Loading phase
    if (d.phase === 'loading' && remMin > 0) {
      const used = Math.min(remMin, d.loadingMinutesLeft);
      d.loadingMinutesLeft = Math.max(0, d.loadingMinutesLeft - used);
      d.accruedDriverWagePln = round2(d.accruedDriverWagePln + hourlyWage * (used / 60));
      d.currentLocationLabel = `Załadunek: ${d.order.originCity}`;
      d.currentSpeedKmh = 0;
      remMin -= used;
      if (d.loadingMinutesLeft <= 0) {
        d.phase = 'en_route';
      }
    }

    // 2. Breakdown repair phase
    if (d.phase === 'breakdown' && remMin > 0) {
      const used = Math.min(remMin, d.breakdownMinutesLeft);
      d.breakdownMinutesLeft = Math.max(0, d.breakdownMinutesLeft - used);
      d.accruedDriverWagePln = round2(d.accruedDriverWagePln + hourlyWage * (used / 60));
      d.currentSpeedKmh = 0;
      d.currentLocationLabel = `Postój awaryjny (ok. ${Math.round(d.progressKm)} km)`;
      remMin -= used;
      if (d.breakdownMinutesLeft <= 0) {
        d.phase = 'en_route';
      }
    }

    // 3. En-route driving phase
    if (d.phase === 'en_route' && remMin > 0) {
      const skillBonusSpeed = ((drv.skillRating || 75) - 65) * 0.25 + ((drv.level || 1) - 1) * 1.4;
      const condPenaltySpeed = trk.conditionPct < 45 ? -14 : trk.conditionPct < 70 ? -5 : 0;
      const driveSpeed = clamp(Math.round(74 + skillBonusSpeed + condPenaltySpeed), 52, 88);
      d.currentSpeedKmh = driveSpeed;
      const maxKmStep = (driveSpeed / 60) * remMin;
      const kmLeft = Math.max(0, d.totalDistanceKm - d.progressKm);
      const kmMoved = Math.min(kmLeft, maxKmStep);
      const drivingMinutesUsed = driveSpeed > 0 ? (kmMoved / driveSpeed) * 60 : remMin;

      d.progressKm = round2(d.progressKm + kmMoved);
      d.accruedDriverWagePln = round2(
        d.accruedDriverWagePln + hourlyWage * (drivingMinutesUsed / 60)
      );

      const spec = getTruckSpecById(trk.specId);
      const ecoSave = 1 - ((drv.ecoDrivingRating || 75) / 100) * 0.16;
      const liters = round2((kmMoved / 100) * spec.fuelConsumptionLPer100Km * ecoSave);
      d.fuelUsedLiters = round2(d.fuelUsedLiters + liters);
      d.fuelCostPln = round2(d.fuelCostPln + liters * DIESEL_PRICE_PER_LITER);
      d.tollsPaidPln = round2(
        d.order.estimatedTollPln * (d.progressKm / Math.max(1, d.totalDistanceKm))
      );

      let condLoss = kmMoved * 0.011;
      let trlCondLoss = kmMoved * 0.008;

      // Random roadside incidents weighted by XP/safety, condition, and employee rental risk
      const isRentedByEmp = trk.purchaseType === 'rented';
      const longRentRisk =
        isRentedByEmp && (trk.rentalMeta?.daysRented ?? 0) >= 7 ? 1.85 : isRentedByEmp ? 1.35 : 1.0;
      const safetyProtect = clamp(1.3 - ((drv.safetyRating || 75) / 100) * 0.85 - ((drv.level || 1) - 1) * 0.05, 0.28, 1.35);
      const condRisk = trk.conditionPct < 55 ? 2.1 : trk.conditionPct < 75 ? 1.35 : 0.85;
      const incidentProb = Math.min(0.28, (kmMoved / 620) * safetyProtect * condRisk * longRentRisk);

      if (kmMoved > 8 && Math.random() < incidentProb && d.incidents.length < 2) {
        const roll = Math.random();
        if (roll < 0.45 && isRentedByEmp) {
          // Scuff / scratch on rented truck
          const scuffFee = Math.round(650 + Math.random() * 1450);
          d.repairCostPln = round2(d.repairCostPln + scuffFee);
          condLoss += 4.5;
          d.incidents.push(`Otarcie / zarysowanie wynajętego ciągnika (-${formatPLN(scuffFee)})`);
          if (trk.rentalMeta) {
            trucks[tIdx] = {
              ...trucks[tIdx],
              rentalMeta: {
                ...trk.rentalMeta,
                accumulatedWearPenaltyPln: round2(trk.rentalMeta.accumulatedWearPenaltyPln + scuffFee),
                scuffIncidents: trk.rentalMeta.scuffIncidents + 1,
              },
            };
          }
        } else if (roll < 0.78) {
          // Mechanical breakdown
          const repCost = Math.round(
            (1100 + Math.random() * 2400) * (1 - baseSpec.repairDiscountPct / 100)
          );
          d.repairCostPln = round2(d.repairCostPln + repCost);
          d.phase = 'breakdown';
          d.breakdownMinutesLeft = Math.round(40 + Math.random() * 65);
          d.currentSpeedKmh = 0;
          condLoss += 8;
          d.incidents.push(`Awaria techniczna w trasie — serwis mobilny (-${formatPLN(repCost)})`);
          if (trk.rentalMeta) {
            trucks[tIdx] = {
              ...trucks[tIdx],
              rentalMeta: {
                ...trk.rentalMeta,
                accumulatedWearPenaltyPln: round2(trk.rentalMeta.accumulatedWearPenaltyPln + repCost * 0.4),
                breakdownCount: trk.rentalMeta.breakdownCount + 1,
              },
            };
          }
        } else {
          // Collision / accident
          const crashRepair = Math.round(
            (3200 + Math.random() * 5200) * (1 - baseSpec.repairDiscountPct / 100)
          );
          const dmgPct = round2(4 + Math.random() * 12);
          d.repairCostPln = round2(d.repairCostPln + crashRepair);
          d.cargoDamagePct = clamp(round2(d.cargoDamagePct + dmgPct), 0, 100);
          condLoss += 14;
          trlCondLoss += 9;
          const incText = `Kolizja drogowa w trasie (${d.order.originCity}–${d.order.destinationCity}, szkody -${formatPLN(crashRepair)})`;
          d.incidents.push(incText);
          if (isRentedByEmp && trk.rentalMeta && !trk.rentalMeta.otherDriverDeclared) {
            workingSave = triggerUndeclaredRentalCriminalCase(
              workingSave,
              trucks[tIdx],
              drv.fullName,
              incText,
              crashRepair
            );
            highlights.push(
              `PILNE: Kolizja niezgłoszonym wynajętym TIR-em (${trucks[tIdx].plate}) — sprawa karna w mSĄD!`
            );
          }
        }
      }

      trucks[tIdx] = {
        ...trucks[tIdx],
        mileageKm: round2(trucks[tIdx].mileageKm + kmMoved),
        fuelLiters: round2(Math.max(15, trucks[tIdx].fuelLiters - liters)),
        conditionPct: clamp(round2(trucks[tIdx].conditionPct - condLoss), 10, 100),
      };
      if (trlIdx >= 0 && trl) {
        trailers[trlIdx] = {
          ...trl,
          mileageKm: round2((trl.mileageKm ?? 0) + kmMoved),
          conditionPct: clamp(round2(trl.conditionPct - trlCondLoss), 12, 100),
        };
      }

      const pctDone = Math.min(100, Math.round((d.progressKm / Math.max(1, d.totalDistanceKm)) * 100));
      d.currentLocationLabel = `W trasie: ${d.order.originCity} → ${d.order.destinationCity} (${pctDone}%)`;
      remMin = Math.max(0, remMin - drivingMinutesUsed);

      if (d.progressKm >= d.totalDistanceKm && d.phase === 'en_route') {
        d.phase = 'unloading';
        d.currentSpeedKmh = 0;
        d.currentLocationLabel = `Rozładunek: ${d.order.destinationCity}`;
      }
    }

    // 4. Unloading phase
    if (d.phase === 'unloading' && remMin > 0) {
      const used = Math.min(remMin, d.unloadingMinutesLeft);
      d.unloadingMinutesLeft = Math.max(0, d.unloadingMinutesLeft - used);
      d.accruedDriverWagePln = round2(d.accruedDriverWagePln + hourlyWage * (used / 60));
      d.currentSpeedKmh = 0;
      d.currentLocationLabel = `Rozładunek: ${d.order.destinationCity}`;
      remMin -= used;
      if (d.unloadingMinutesLeft <= 0) {
        d.phase = 'returning';
        d.currentLocationLabel = `Powrót do bazy z ${d.order.destinationCity}`;
      }
    }

    // 5. Returning to base phase
    if (d.phase === 'returning' && remMin > 0) {
      const returnRatePctPerMin = 100 / Math.max(25, Math.min(110, d.totalDistanceKm * 0.18));
      const pctStep = returnRatePctPerMin * remMin;
      d.returningProgressPct = Math.min(100, round2(d.returningProgressPct + pctStep));
      d.accruedDriverWagePln = round2(d.accruedDriverWagePln + hourlyWage * (remMin / 60) * 0.6);
      d.currentSpeedKmh = 76;
      d.currentLocationLabel = `Powrót do bazy (${Math.round(d.returningProgressPct)}%)`;
    }

    if (d.phase === 'returning' && d.returningProgressPct >= 100) {
      // Finalize order & produce detailed settlement report!
      const elapsedHours = d.elapsedMinutes / 60;
      const onTime = elapsedHours <= d.order.deadlineHours * 1.05;
      const contractMult = 1 + baseSpec.contractBonusPct / 100;
      const grossRevenuePln = round2(d.order.payoutPln * contractMult);
      const jitBoostPct = companyPunctuality >= 90 ? 6 : 0;
      const punctualityBonusPln = onTime
        ? round2(grossRevenuePln * ((policySpec.clientBonusPct + jitBoostPct) / 100) + d.order.onTimeBonusPln * 0.35)
        : 0;
      const driverBonus = onTime ? policySpec.driverBonusPerOnTimePln : 0;
      const driverWagePln = round2(Math.max(180, d.accruedDriverWagePln) + driverBonus);

      const delayPenaltyPln = onTime ? 0 : round2(grossRevenuePln * 0.12);
      const cargoDamagePenaltyPln = round2(grossRevenuePln * (d.cargoDamagePct / 100) * 0.7);
      const delayAndCargoPenaltyPln = round2(delayPenaltyPln + cargoDamagePenaltyPln);

      const fuelCostPln = round2(d.fuelCostPln);
      const tollCostPln = round2(d.order.estimatedTollPln);
      const repairAndDamageCostPln = round2(d.repairCostPln);
      const taxableBase = Math.max(0, grossRevenuePln + punctualityBonusPln - fuelCostPln - tollCostPln - repairAndDamageCostPln);
      const taxAndCompanyFeesPln = round2(Math.max(120, taxableBase * 0.12));

      const netProfitPln = round2(
        grossRevenuePln +
          punctualityBonusPln -
          fuelCostPln -
          tollCostPln -
          driverWagePln -
          taxAndCompanyFeesPln -
          repairAndDamageCostPln -
          delayAndCargoPenaltyPln
      );

      // XP gain for driver
      const baseXp = Math.round(d.totalDistanceKm * 0.22 + 35);
      const bonusXp = (onTime ? 25 : 5) + (d.cargoDamagePct <= 1 ? 15 : 0) + (d.incidents.length === 0 ? 15 : 0);
      const xpEarned = Math.max(25, baseXp + bonusXp);
      const xpRes = awardAiDriverXp(drv, xpEarned);

      const histEntry = {
        id: uid('drvh'),
        date: workingSave.currentDate,
        orderId: d.order.id,
        route: `${d.order.originCity} → ${d.order.destinationCity}`,
        cargoLabel: d.order.cargoLabel,
        distanceKm: d.totalDistanceKm,
        grossRevenuePln: round2(grossRevenuePln + punctualityBonusPln),
        netProfitPln,
        xpEarned,
        onTime,
        incidentSummary: d.incidents.length > 0 ? d.incidents.join('; ') : null,
      };

      drivers[dIdx] = {
        ...xpRes.nextDriver,
        activeDispatchId: null,
        status: 'resting',
        currentLocationLabel: 'Baza firmy (Żerań-Logistyk)',
        accruedSalaryPln: round2((drv.accruedSalaryPln ?? 0) + driverWagePln),
        totalOrdersCompleted: drv.totalOrdersCompleted + 1,
        onTimeOrders: (drv.onTimeOrders ?? 0) + (onTime ? 1 : 0),
        lateOrders: (drv.lateOrders ?? 0) + (onTime ? 0 : 1),
        lastDeliveryOnTime: onTime,
        totalRevenueGenerated: round2(drv.totalRevenueGenerated + netProfitPln),
        tripHistory: [histEntry, ...(xpRes.nextDriver.tripHistory || [])].slice(0, 40),
      };

      trucks[tIdx] = {
        ...trucks[tIdx],
        liveStatus: 'postoj',
        currentLocationLabel: 'Baza firmy (Żerań-Logistyk)',
      };

      companyPunctuality = clamp(round2(companyPunctuality + (onTime ? 1.1 : -2.6)), 40, 100);
      if (onTime) onTimeCnt += 1;
      else lateCnt += 1;
      bonusSum = round2(bonusSum + punctualityBonusPln);
      totalRev = round2(totalRev + grossRevenuePln + punctualityBonusPln);
      totalExp = round2(
        totalExp + fuelCostPln + tollCostPln + driverWagePln + taxAndCompanyFeesPln + repairAndDamageCostPln + delayAndCargoPenaltyPln
      );

      const report: CompanyTripSettlementReport = {
        id: uid('rep'),
        date: workingSave.currentDate,
        timeLabel: `${String(Math.floor(workingSave.currentTimeMinutes / 60)).padStart(2, '0')}:${String(workingSave.currentTimeMinutes % 60).padStart(2, '0')}`,
        orderId: d.order.id,
        dispatchId: d.id,
        route: `${d.order.originCity} → ${d.order.destinationCity}`,
        scope: d.order.scope || 'krajowe',
        cargoLabel: d.order.cargoLabel,
        distanceKm: d.totalDistanceKm,
        driverId: drv.id,
        driverName: drv.fullName,
        isPlayerDriven: false,
        truckUid: trk.uid,
        truckName: d.truckName,
        trailerName: d.trailerName,
        grossRevenuePln,
        punctualityBonusPln,
        fuelCostPln,
        tollCostPln,
        driverWagePln,
        taxAndCompanyFeesPln,
        repairAndDamageCostPln,
        delayAndCargoPenaltyPln,
        netProfitPln,
        driverXpEarned: xpEarned,
        driverLevelBefore: xpRes.levelBefore,
        driverLevelAfter: xpRes.levelAfter,
        onTime,
        cargoDamagePct: d.cargoDamagePct,
        incidents: d.incidents,
        summaryNote: xpRes.leveledUp
          ? `Kierowca ${drv.fullName} awansował na poziom ${xpRes.levelAfter} (${xpRes.nextDriver.rank})!`
          : onTime
            ? `Kurs dostarczony terminowo przez ${drv.fullName}.`
            : `Kurs ukończony z opóźnieniem (${Math.round(elapsedHours)}h / limit ${d.order.deadlineHours}h).`,
      };
      completedReports.push(report);

      // Settle net cash flow on bank account directly
      const cashDelta = round2(
        grossRevenuePln +
          punctualityBonusPln -
          fuelCostPln -
          tollCostPln -
          driverWagePln -
          taxAndCompanyFeesPln -
          repairAndDamageCostPln -
          delayAndCargoPenaltyPln
      );
      const curBank = typeof workingSave.bankBalance === 'number' ? workingSave.bankBalance : workingSave.balance;
      const nextBank = round2(curBank + cashDelta);
      workingSave = {
        ...workingSave,
        balance: nextBank,
        bankBalance: nextBank,
        transactions: [
          {
            id: uid('tx_disp'),
            date: workingSave.currentDate,
            title: `Rozliczenie kursu (${d.order.originCity} → ${d.order.destinationCity} · ${drv.fullName})`,
            counterparty: d.order.clientCompany,
            category: 'salary' as const,
            amount: cashDelta,
            balanceAfter: nextBank,
          },
          ...(workingSave.transactions || []),
        ].slice(0, 400),
      };

      t = appendLedger(t, workingSave.currentDate, 'income', 'order', `Zlecenie firmy: ${report.route} (${drv.fullName})`, grossRevenuePln + punctualityBonusPln);
      t = appendLedger(t, workingSave.currentDate, 'expense', 'fuel', `Paliwo (${d.fuelUsedLiters.toFixed(0)} L · ${trk.plate})`, fuelCostPln);
      t = appendLedger(t, workingSave.currentDate, 'expense', 'tolls', `Opłaty drogowe (${report.route})`, tollCostPln);
      t = appendLedger(t, workingSave.currentDate, 'expense', 'salary', `Wynagrodzenie trasy: ${drv.fullName}`, driverWagePln);
      t = appendLedger(t, workingSave.currentDate, 'expense', 'taxes', `Podatek i opłaty firmowe (${report.route})`, taxAndCompanyFeesPln);
      if (repairAndDamageCostPln > 0) {
        t = appendLedger(t, workingSave.currentDate, 'expense', 'repairs', `Naprawy i szkody w trasie (${trk.plate})`, repairAndDamageCostPln);
      }
      if (delayAndCargoPenaltyPln > 0) {
        t = appendLedger(t, workingSave.currentDate, 'expense', 'fines', `Kary umowne / uszkodzenie ładunku`, delayAndCargoPenaltyPln);
      }

      highlights.push(
        `Rozliczono kurs ${report.route} (${drv.fullName}): czysty zysk ${formatPLN(netProfitPln)}, +${xpEarned} XP.`
      );
    } else {
      // Still active
      trucks[tIdx] = {
        ...trucks[tIdx],
        liveStatus:
          d.phase === 'loading'
            ? 'zaladunek'
            : d.phase === 'unloading'
              ? 'rozladunek'
              : d.phase === 'breakdown'
                ? 'awaria'
                : d.phase === 'returning'
                  ? 'powrot_do_bazy'
                  : 'w_trasie',
        currentLocationLabel: d.currentLocationLabel,
      };
      drivers[dIdx] = {
        ...drivers[dIdx],
        status: 'active_route',
        activeDispatchId: d.id,
        currentLocationLabel: d.currentLocationLabel,
      };
      remainingDispatches.push(d);
    }
  }

  t = {
    ...t,
    ownedTrucks: trucks,
    company: {
      ...t.company,
      drivers,
      trailers,
      activeDispatches: remainingDispatches,
      settlementReports: [...completedReports, ...(t.company.settlementReports || [])].slice(0, 80),
      unreadSettlementIds: [
        ...completedReports.map((r) => r.id),
        ...(t.company.unreadSettlementIds || []),
      ].slice(0, 40),
      punctualityScorePct: companyPunctuality,
      onTimeDeliveriesCount: onTimeCnt,
      lateDeliveriesCount: lateCnt,
      totalPunctualityBonusesPln: bonusSum,
      totalRevenue: totalRev,
      totalExpenses: totalExp,
    },
  };

  return {
    nextState: { ...workingSave, trucking: t },
    completedReports,
    highlights,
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

  // 1. Refresh freight boards every 2 days
  if (diffDaysISO(t.freightBoardLastRefreshDate, nextDate) >= 2) {
    t = {
      ...t,
      freightBoard: generateFreightBoard(nextDate, 12),
      freightBoardLastRefreshDate: nextDate,
    };
  }
  if (diffDaysISO(t.company.companyFreightBoardLastRefreshDate || nextDate, nextDate) >= 2) {
    t = {
      ...t,
      company: {
        ...t.company,
        companyFreightBoard: generateFreightBoard(nextDate, 12),
        companyFreightBoardLastRefreshDate: nextDate,
      },
    };
  }

  // 2A. Advance active real-time company dispatches across 24h when sleeping/skipping days
  if (t.company.founded && (t.company.activeDispatches?.length ?? 0) > 0) {
    const stepRes = simulateCompanyDispatchesMinutes({ ...workingSave, trucking: t }, 1440);
    workingSave = stepRes.nextState;
    t = getTruckingState(workingSave);
    for (const h of stepRes.highlights) highlights.push(h);
  }

  // 2B. Process expired rented trucks
  const expiredRentals = t.ownedTrucks.filter(
    (tr) => tr.purchaseType === 'rented' && tr.rentalMeta?.endDate && diffDaysISO(tr.rentalMeta.endDate, nextDate) >= 0
  );
  if (expiredRentals.length > 0) {
    const expiredUids = new Set(expiredRentals.map((r) => r.uid));
    let totalRefund = 0;
    for (const r of expiredRentals) {
      const wearPenalty = Math.round(r.rentalMeta?.accumulatedWearPenaltyPln ?? 0);
      if (wearPenalty > 0) {
        totalRefund -= wearPenalty;
        highlights.push(
          `Zwrot wynajętego ciągnika ${r.brand} ${r.model} (${r.plate}): potrącono ${formatPLN(wearPenalty)} za szkody/otarcia z okresu najmu.`
        );
      } else {
        highlights.push(`Zakończono wynajem pojazdu ${r.brand} ${r.model} (${r.plate}).`);
      }
    }
    t = {
      ...t,
      ownedTrucks: t.ownedTrucks.filter((tr) => !expiredUids.has(tr.uid)),
      activeTruckUid: t.activeTruckUid && expiredUids.has(t.activeTruckUid) ? null : t.activeTruckUid,
      company: {
        ...t.company,
        drivers: t.company.drivers.map((d) =>
          d.assignedTruckUid && expiredUids.has(d.assignedTruckUid)
            ? { ...d, assignedTruckUid: null, status: 'idle_no_truck' as const, currentLocationLabel: 'Brak pojazdu — przypisz nową ciężarówkę' }
            : d
        ),
        activeDispatches: (t.company.activeDispatches || []).filter((ad) => !expiredUids.has(ad.truckUid)),
      },
    };
    const expiredCarIds = new Set(expiredRentals.map((r) => r.linkedOwnedCarId).filter(Boolean) as string[]);
    if (expiredCarIds.size > 0 && Array.isArray(workingSave.ownedCars)) {
      workingSave = {
        ...workingSave,
        ownedCars: workingSave.ownedCars.filter((c) => !expiredCarIds.has(c.id)),
        selectedCarId: workingSave.selectedCarId && expiredCarIds.has(workingSave.selectedCarId) ? null : workingSave.selectedCarId,
      };
    }
    if (totalRefund !== 0) {
      const fin = applyFinancialFlow(
        workingSave,
        totalRefund,
        `Rozliczenie końcowe wynajmu ciężarówek (szkody/zużycie)`,
        'Wynajem Floty Ciężarowej PL',
        'car',
        'bank'
      );
      workingSave = fin.nextState;
    }
  }

  // 2C. Company AI Drivers daily contract bonus & passive fallback for idle assigned drivers without explicit dispatches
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
    const activeDispatchDriverIds = new Set(
      (t.company.activeDispatches || []).map((ad) => ad.driverId).filter(Boolean) as string[]
    );

    const updatedDrivers = t.company.drivers.map((rawDrv) => {
      const drv = normalizeAiDriverProfile(rawDrv);
      if (activeDispatchDriverIds.has(drv.id)) {
        return drv;
      }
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
      // Small chance an unassigned-to-dispatch resting driver takes a spontaneous short regional shuttling run
      if (Math.random() < 0.25) {
        const km = Math.round(180 + (drv.skillRating / 100) * 180);
        const rate = drv.hasAdr ? 6.9 : 5.4;
        const contractMult = 1 + baseSpec.contractBonusPct / 100;
        const gross = round2(km * rate * contractMult);
        const ecoSave = 1 - (drv.ecoDrivingRating / 100) * 0.14;
        const costs = round2(km * 2.15 * ecoSave);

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
          companyPunctuality = clamp(round2(companyPunctuality + 0.6), 40, 100);
        } else {
          lateAdds += 1;
          routeLatePenalty = round2(gross * 0.08);
          companyPunctuality = clamp(round2(companyPunctuality - 2.0), 40, 100);
        }

        dailyCompanyGross = round2(dailyCompanyGross + gross - routeLatePenalty);
        dailyPunctualityBonusGross = round2(dailyPunctualityBonusGross + routePunctualityBonus);
        dailyDriverBonusPayout = round2(dailyDriverBonusPayout + driverBonus);
        dailyFuelAndToll = round2(dailyFuelAndToll + costs);
        const burnedLiters = round2((km / 100) * (truck.fuelConsumptionLPer100Km ?? 27.5) * ecoSave);
        t.ownedTrucks[truckIdx] = {
          ...truck,
          mileageKm: round2(truck.mileageKm + km),
          fuelLiters: Math.max(25, round2(truck.fuelLiters - burnedLiters)),
          conditionPct: clamp(round2(truck.conditionPct - 1.1), 5, 100),
          engineWearPct: clamp(round2((truck.engineWearPct ?? 15) + 0.35), 0, 100),
          clutchGearboxWearPct: clamp(round2((truck.clutchGearboxWearPct ?? 15) + 0.4), 0, 100),
          tireConditionPct: clamp(round2((truck.tireConditionPct ?? 85) - 0.65), 10, 100),
          suspensionConditionPct: clamp(round2((truck.suspensionConditionPct ?? 85) - 0.3), 10, 100),
        };
        const routeNetContribution = round2(gross + routePunctualityBonus - routeLatePenalty - driverBonus - costs);
        const xpGain = awardAiDriverXp(drv, 35);
        return {
          ...xpGain.nextDriver,
          status: 'resting' as const,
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
        `Kontrakty & wahadła dzienne floty — ${t.company.name}`,
        `${t.company.name} · Rozliczenie floty`,
        'salary',
        'bank'
      );
      workingSave = fin.nextState;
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

  let playerReport: CompanyTripSettlementReport | null = null;
  if (isOwnTruck && t.company.founded) {
    const fuelCostEst = round2(ord.fuelUsedLiters * DIESEL_PRICE_PER_LITER);
    const playerNetProfit = round2(baseShare + totalBonus - fuelCostEst - tollDeduction - taxDeduction - latePenalty - damagePenalty);
    playerReport = {
      id: uid('rep_pl'),
      date: save.currentDate,
      timeLabel: `${String(Math.floor(save.currentTimeMinutes / 60)).padStart(2, '0')}:${String(save.currentTimeMinutes % 60).padStart(2, '0')}`,
      orderId: ord.id,
      dispatchId: ord.id,
      route: `${ord.originCity} → ${ord.destinationCity}`,
      scope: ord.scope || 'krajowe',
      cargoLabel: ord.cargoLabel,
      distanceKm: ord.distanceKm,
      driverId: null,
      driverName: `${save.playerName || 'Właściciel Firmy'} (Gracz)`,
      isPlayerDriven: true,
      truckUid: ord.truckUid || '',
      truckName: ord.truckName,
      trailerName: ord.trailerLabel,
      grossRevenuePln: baseShare,
      punctualityBonusPln: totalBonus,
      fuelCostPln: fuelCostEst,
      tollCostPln: tollDeduction,
      driverWagePln: 0,
      taxAndCompanyFeesPln: taxDeduction,
      repairAndDamageCostPln: 0,
      delayAndCargoPenaltyPln: round2(latePenalty + damagePenalty),
      netProfitPln: playerNetProfit,
      driverXpEarned:
        Math.round(ord.distanceKm * 0.25) +
        (onTime ? 40 + (isExpress ? 25 : 0) + (isPerfectQuality ? 15 : 0) : 10),
      driverLevelBefore: 1,
      driverLevelAfter: 1,
      onTime,
      cargoDamagePct: ord.cargoDamagePct,
      incidents: [],
      summaryNote: onTime ? 'Zlecenie własne wykonane terminowo!' : 'Zlecenie własne dostarczone z opóźnieniem.',
    };
  }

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
            settlementReports: playerReport
              ? [playerReport, ...(t.company.settlementReports || [])].slice(0, 80)
              : t.company.settlementReports,
            unreadSettlementIds: playerReport
              ? [playerReport.id, ...(t.company.unreadSettlementIds || [])].slice(0, 40)
              : t.company.unreadSettlementIds,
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
    assignedTrailerUid: null,
    paintHex: t.company.companyColorHex || spec.accentHex || '#2563eb',
    companyLiveryLabel: t.company.founded ? t.company.name : undefined,
    liveStatus: 'postoj',
    currentLocationLabel: 'Baza firmy (Żerań-Logistyk)',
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

  const newTruckWithKeyBase = ensureTruckKeyProfile(newTruck, {
    provenanceOverride: mode === 'lease' ? 'company' : 'owner',
    randomRoll: true,
  });
  const syncedCarRes = syncTruckIntoOwnedCars(fin.nextState, newTruckWithKeyBase, null);
  const newTruckWithKey: OwnedTruck = {
    ...newTruckWithKeyBase,
    linkedOwnedCarId: syncedCarRes.linkedCarId,
  };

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
      ? clamp((syncedCarRes.nextSave.creditScore ?? 650) - 8, 300, 850)
      : syncedCarRes.nextSave.creditScore;

  const brandLabel = spec.brand === 'Iveco' ? 'IVECO' : spec.brand;
  const successMessage =
    mode === 'buy'
      ? `Kupiono ${brandLabel} ${spec.model}${variantTag} (${newTruck.plate}) za ${formatPLN(effectivePrice)}! Pojazd trafił do Twojego garażu i na plac firmy.`
      : mode === 'credit'
        ? `Kupiono na kredyt ${brandLabel} ${spec.model}${variantTag} (${newTruck.plate}) — wpłata ${formatPLN(upfrontCost)}, rata ${formatPLN(creditQuote.monthlyInstallment)}/mies. × ${creditQuote.termMonths} mies. Pojazd trafił do garażu i floty!`
        : `Wyleasingowano ${brandLabel} ${spec.model}${variantTag} (${newTruck.plate}) — wpłata ${formatPLN(upfrontCost)}, rata ${formatPLN(leaseQuote.monthlyLeasePln)}/mies. × ${leaseQuote.termMonths} mies. Pojazd trafił do garażu i floty!`;

  return {
    ok: true,
    nextState: {
      ...syncedCarRes.nextSave,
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
    bodyType: offer.bodyVariant?.bodyType,
    bodyTypeLabel: offer.bodyVariant?.bodyTypeLabel,
    wheelbaseLabel: offer.bodyVariant?.wheelbaseLabel,
    cargoLengthM: offer.bodyVariant?.cargoLengthM,
    cargoWidthM: offer.bodyVariant?.cargoWidthM,
    cargoHeightM: offer.bodyVariant?.cargoHeightM,
    cargoVolumeM3: offer.bodyVariant?.cargoVolumeM3,
    payloadKg: offer.bodyVariant?.payloadKg,
    exteriorImage: offer.exteriorImage,
  };

  const newTruckWithKeyBase = ensureTruckKeyProfile(newTruck, {
    provenanceOverride: mode === 'lease' ? 'company' : 'used_owner',
    randomRoll: true,
  });
  const syncedCarRes = syncTruckIntoOwnedCars(fin.nextState, newTruckWithKeyBase, null);
  const newTruckWithKey: OwnedTruck = {
    ...newTruckWithKeyBase,
    linkedOwnedCarId: syncedCarRes.linkedCarId,
  };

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
    `Komis kat. C: ${offer.brand === 'Iveco' ? 'IVECO' : offer.brand} ${offer.model} (${offer.year}, ${offer.bodyVariant?.bodyTypeLabel || 'Kontener'})`,
    upfrontCost
  );

  const brandLabel = offer.brand === 'Iveco' ? 'IVECO' : offer.brand;
  return {
    ok: true,
    nextState: {
      ...syncedCarRes.nextSave,
      creditScore:
        mode === 'credit'
          ? clamp((syncedCarRes.nextSave.creditScore ?? 650) - 8, 300, 850)
          : syncedCarRes.nextSave.creditScore,
      trucking: nextT,
    },
    message: `Zakupiono używaną ciężarówkę kat. C: ${brandLabel} ${offer.model} ${offer.year} (${newTruck.plate}, ${offer.bodyVariant?.bodyTypeLabel || 'Kontener'}, stan ${offer.trueConditionPct}%).`,
  };
}

// ============================================================================
// KOMIS UŻYWANYCH CIĄGNIKÓW SIODŁOWYCH (10 MODELI · KAT. C+E)
// ============================================================================
export function refreshUsedTractorMarket(save: SaveGame): SaveGame {
  const t = getTruckingState(save);
  return {
    ...save,
    trucking: {
      ...t,
      usedTractorMarket: generateUsedTractorMarket(true),
    },
  };
}

export function inspectUsedTractor(
  save: SaveGame,
  offerId: string,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const market = t.usedTractorMarket || [];
  const offer = market.find((o) => o.id === offerId);
  if (!offer) return { ok: false, nextState: save, message: 'Nie znaleziono ogłoszenia ciągnika w komisie.' };
  if (offer.inspected) {
    return { ok: false, nextState: save, message: 'Ten ciągnik przeszedł już pełną diagnostykę przedzakupową.' };
  }

  const fin = applyFinancialFlow(
    save,
    -offer.inspectionFeePln,
    `Diagnostyka ciągnika: ${offer.brand} ${offer.model} (${offer.year})`,
    `${offer.sellerName} · Serwis TIR / SKP`,
    'car',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków na przegląd.' };

  const updatedMarket: UsedTruckOffer[] = market.map((o) =>
    o.id === offerId ? { ...o, inspected: true } : o
  );
  const faultsInfo =
    offer.faults.length > 0
      ? `Usterki (${offer.faults.length}, szac. naprawa ${formatPLN(offer.estimatedRepairCost)}): ${offer.faults.join('; ')}`
      : 'Brak wykrytych usterek — bardzo dobry stan mechaniczny!';

  return {
    ok: true,
    nextState: {
      ...fin.nextState,
      trucking: {
        ...t,
        usedTractorMarket: updatedMarket,
      },
    },
    message: `Diagnostyka zakończona (${offer.trueConditionPct}% — ${offer.trueConditionLabel}, silnik zuż. ${offer.engineWearPct ?? 0}%, sprzęgło ${offer.clutchGearboxWearPct ?? 0}%, opony ${offer.tireConditionPct ?? 100}%). ${faultsInfo}`,
  };
}

export function buyUsedTractor(
  save: SaveGame,
  offerId: string,
  mode: 'buy' | 'credit' | 'lease',
  method: 'bank' | 'cash' = 'bank',
  options?: {
    downPaymentPct?: number;
    termMonths?: 24 | 36 | 48 | 60;
    useGrossPrice?: boolean;
  }
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const market = t.usedTractorMarket || [];
  const offer = market.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, nextState: save, message: 'Ten ciągnik siodłowy nie jest już dostępny w komisie.' };
  }

  const age = getExactAge(save.birthDate, save.currentDate).years;
  if (age < 18) {
    return { ok: false, nextState: save, message: 'Zakup lub finansowanie ciągnika wymagają ukończenia 18 lat.' };
  }

  const maxSlots = t.company.founded
    ? (COMPANY_BASE_TIERS.find((b) => b.level === t.company.baseLevel)?.maxTrucks ?? 3)
    : 3;
  if (t.ownedTrucks.length >= maxSlots) {
    return {
      ok: false,
      nextState: save,
      message: t.company.founded
        ? `Osiągnięto limit floty na bazie (${maxSlots} pojazdów). Rozbuduj bazę w zakładce „Moja firma”.`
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
      return { ok: false, nextState: save, message: 'Odmowa kredytu: wymagany scoring BIK min. 460 pkt.' };
    }
  }

  const baseNetPrice = offer.priceNet ?? offer.price;
  const grossPrice = offer.priceGross ?? Math.round(baseNetPrice * 1.23);
  const transactionPrice = options?.useGrossPrice ? grossPrice : baseNetPrice;

  const spec = getTruckSpecById(offer.baseSpecId);
  const creditQuote = calculateTruckCreditQuote(spec, options?.downPaymentPct, options?.termMonths, transactionPrice);
  const leaseTerm: 24 | 36 | 48 =
    options?.termMonths === 24 || options?.termMonths === 36 || options?.termMonths === 48
      ? options.termMonths
      : 48;
  const leaseQuote = calculateTruckLeasingQuote(spec, options?.downPaymentPct, leaseTerm, transactionPrice);

  const upfrontCost =
    mode === 'buy'
      ? transactionPrice
      : mode === 'credit'
        ? creditQuote.downPaymentPln
        : leaseQuote.initialFeePln;

  const finLabel =
    mode === 'buy'
      ? 'Zakup używanego ciągnika'
      : mode === 'credit'
        ? 'Kredyt na używany ciągnik'
        : 'Leasing używanego ciągnika';

  const fin = applyFinancialFlow(
    save,
    -upfrontCost,
    `${finLabel}: ${offer.brand} ${offer.model} (${offer.year})`,
    `${offer.sellerName} (${offer.city})`,
    'car',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków.' };

  const tankCap = offer.fuelTankLiters ?? spec.fuelTankLiters;
  const newTruck: OwnedTruck = {
    uid: uid('trk'),
    specId: offer.baseSpecId,
    brand: offer.brand,
    model: offer.model,
    plate: generateTruckPlate(),
    year: offer.year,
    purchaseType: mode === 'buy' ? 'owned' : mode === 'credit' ? 'credit' : 'leased',
    purchaseDate: save.currentDate,
    purchasePrice: transactionPrice,
    priceNet: baseNetPrice,
    priceGross: grossPrice,
    mileageKm: offer.mileageKm,
    conditionPct: offer.trueConditionPct,
    fuelLiters: Math.round(tankCap * 0.42),
    fuelTankLiters: tankCap,
    fuelConsumptionLPer100Km: offer.fuelConsumptionLPer100Km ?? spec.fuelConsumptionLPer100Km,
    curbWeightKg: offer.curbWeightKg ?? 8000,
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
    torqueNm: offer.torqueNm ?? spec.torqueNm,
    euroNorm: offer.euroNorm ?? 'Euro 6',
    gearbox: offer.gearbox,
    axleConfig: offer.axleConfig,
    drivetrainLabel: offer.drivetrainLabel,
    dmcLabel: offer.dmcLabel,
    monthlyInsurance: spec.monthlyInsurance,
    assignedDriverId: null,
    requiredLicenseCategory: 'CE',
    isSoloRigidTruck: false,
    isTractorUnit: true,
    hasTrailer: false,
    isUsedPurchase: true,
    engineWearPct: offer.engineWearPct ?? Math.round(100 - offer.trueConditionPct),
    clutchGearboxWearPct: offer.clutchGearboxWearPct ?? Math.round(100 - offer.trueConditionPct),
    tireConditionPct: offer.tireConditionPct ?? offer.trueConditionPct,
    suspensionConditionPct: offer.suspensionConditionPct ?? offer.trueConditionPct,
    serviceHistory: offer.serviceHistory ? [...offer.serviceHistory] : [],
    minorFaults: offer.faults ? [...offer.faults] : [],
    bodyTypeLabel: offer.cabType || 'Ciągnik siodłowy 4x2',
    exteriorImage: offer.exteriorImage,
    paintHex: spec.accentHex || '#f8fafc',
  };

  const newTruckWithKeyBase = ensureTruckKeyProfile(newTruck, {
    provenanceOverride: mode === 'lease' ? 'company' : 'used_owner',
    randomRoll: true,
  });
  const syncedCarRes = syncTruckIntoOwnedCars(fin.nextState, newTruckWithKeyBase, null);
  const newTruckWithKey: OwnedTruck = {
    ...newTruckWithKeyBase,
    linkedOwnedCarId: syncedCarRes.linkedCarId,
  };

  let nextT: TruckingState = {
    ...t,
    ownedTrucks: [...t.ownedTrucks, newTruckWithKey],
    activeTruckUid: t.activeTruckUid || newTruckWithKey.uid,
    usedTractorMarket: market.filter((o) => o.id !== offerId),
  };
  nextT = appendLedger(
    nextT,
    save.currentDate,
    'expense',
    mode === 'buy' ? 'purchase' : 'leasing',
    `Komis ciągników C+E: ${offer.brand === 'Iveco' ? 'IVECO' : offer.brand} ${offer.model} (${offer.year})`,
    upfrontCost
  );

  const brandLabel = offer.brand === 'Iveco' ? 'IVECO' : offer.brand;
  return {
    ok: true,
    nextState: {
      ...syncedCarRes.nextSave,
      creditScore:
        mode === 'credit'
          ? clamp((syncedCarRes.nextSave.creditScore ?? 650) - 8, 300, 850)
          : syncedCarRes.nextSave.creditScore,
      trucking: nextT,
    },
    message: `Zakupiono ciągnik siodłowy: ${brandLabel} ${offer.model} ${offer.year} (${newTruck.plate}, ${offer.mileageKm.toLocaleString('pl-PL')} km, stan ${offer.trueConditionPct}%). Pojazd trafił do garażu firmy i jest gotowy do jazdy w scenerii.`,
  };
}

export function calculateTruckTireReplacementCost(tr: OwnedTruck): number {
  const tirePct = tr.tireConditionPct ?? 80;
  if (tirePct >= 95) return 0;
  // Zestaw 6 opon 315/70 R22.5 dla ciągnika 4x2 (lub lżejszych dla solówki)
  const baseFullSetCost = tr.isSoloRigidTruck ? 6800 : 10800;
  const wearFrac = Math.max(0.25, (100 - tirePct) / 100);
  return Math.round((baseFullSetCost * wearFrac) / 100) * 100;
}

export function replaceTruckTires(
  save: SaveGame,
  truckUid: string,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const tr = t.ownedTrucks.find((x) => x.uid === truckUid);
  if (!tr) return { ok: false, nextState: save, message: 'Nie znaleziono pojazdu.' };
  const cost = calculateTruckTireReplacementCost(tr);
  if (cost <= 0) {
    return { ok: false, nextState: save, message: 'Opony są już w świetnym stanie (95–100%).' };
  }

  const fin = applyFinancialFlow(
    save,
    -cost,
    `Wymiana kompletu opon (4x2) — ${tr.brand} ${tr.model} (${tr.plate})`,
    'Serwis Opon Ciężarowych TIR',
    'car',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków na wymianę opon.' };

  const historyLine = `${save.currentDate} (${Math.round(tr.mileageKm).toLocaleString('pl-PL')} km): Wymiana kompletu opon 22.5"`;
  let nextT: TruckingState = {
    ...t,
    ownedTrucks: t.ownedTrucks.map((x) =>
      x.uid === truckUid
        ? {
            ...x,
            tireConditionPct: 100,
            conditionPct: clamp(Math.round(x.conditionPct + 4), 5, 100),
            serviceHistory: [historyLine, ...(x.serviceHistory || [])].slice(0, 12),
          }
        : x
    ),
  };
  nextT = appendLedger(nextT, save.currentDate, 'expense', 'repairs', `Wymiana opon ${tr.brand} ${tr.plate}`, cost);

  return {
    ok: true,
    nextState: { ...fin.nextState, trucking: nextT },
    message: `Wymieniono opony w ${tr.brand === 'Iveco' ? 'IVECO' : tr.brand} ${tr.model} (${tr.plate}) za ${formatPLN(cost)}. Stan bieżnika: 100%.`,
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
  const hasFaults = (tr.minorFaults?.length ?? 0) > 0;
  if (wear < 2 && !hasFaults) return 0;
  const discountPct = t.company.founded
    ? (COMPANY_BASE_TIERS.find((b) => b.level === t.company.baseLevel)?.repairDiscountPct ?? 0)
    : 0;
  const perPctRate = tr.isSoloRigidTruck ? 195 : 215;
  const severitySurcharge = tr.conditionPct < 55 ? 1800 : 550;
  const mileageWearSurcharge = tr.mileageKm > 350000 ? Math.round(((tr.mileageKm - 350000) / 1000) * 6.5) : 0;
  const faultSurcharge = (tr.minorFaults?.length ?? 0) * 1400;
  const rawCost = Math.round(wear * perPctRate + severitySurcharge + mileageWearSurcharge + faultSurcharge);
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
  if ((t.company.activeDispatches || []).some((ad) => ad.truckUid === truckUid)) {
    return { ok: false, nextState: save, message: 'Nie możesz sprzedać ciężarówki w trakcie aktywnego kursu pracownika.' };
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
  const updatedTrailers = (t.company.trailers || []).map((tl) =>
    tl.assignedTruckUid === truckUid ? { ...tl, assignedTruckUid: null } : tl
  );
  const nextLivePositions = { ...(t.liveTruckPositions || {}) };
  delete nextLivePositions[truckUid];

  const nextT: TruckingState = {
    ...t,
    ownedTrucks: remainingTrucks,
    activeTruckUid: t.activeTruckUid === truckUid ? remainingTrucks[0]?.uid ?? null : t.activeTruckUid,
    liveTruckPositions: nextLivePositions,
    company: { ...t.company, drivers: updatedDrivers, trailers: updatedTrailers },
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
  const tr = t.ownedTrucks.find((x) => x.uid === truckUid);
  if (!tr) return save;
  const trailer = tr.assignedTrailerUid
    ? t.company.trailers.find((tl) => tl.uid === tr.assignedTrailerUid) ?? null
    : null;
  const synced = syncTruckIntoOwnedCars(
    {
      ...save,
      trucking: { ...t, activeTruckUid: truckUid },
    },
    tr,
    trailer
  );
  const linkedCar = (synced.nextSave.ownedCars || []).find(
    (c) => c.id === synced.linkedCarId && !c.confiscatedByPolice
  );
  const finalTrucks = getTruckingState(synced.nextSave).ownedTrucks.map((x) =>
    x.uid === truckUid ? { ...x, linkedOwnedCarId: synced.linkedCarId } : x
  );
  return {
    ...synced.nextSave,
    selectedCarId: linkedCar ? linkedCar.id : synced.nextSave.selectedCarId,
    trucking: {
      ...getTruckingState(synced.nextSave),
      activeTruckUid: truckUid,
      ownedTrucks: finalTrucks,
    },
  };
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

  const nextOwnedCars = Array.isArray(fin.nextState.ownedCars)
    ? fin.nextState.ownedCars.map((c) =>
        c.id === tr.linkedOwnedCarId || c.linkedTruckUid === truckUid
          ? { ...c, fuelPct: 100 }
          : c
      )
    : fin.nextState.ownedCars;

  return {
    ok: true,
    nextState: { ...fin.nextState, ownedCars: nextOwnedCars, trucking: nextT },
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

  const historyLine = `${save.currentDate} (${Math.round(tr.mileageKm).toLocaleString('pl-PL')} km): Pełny serwis ASO / naprawa usterek`;
  let nextT: TruckingState = {
    ...t,
    ownedTrucks: t.ownedTrucks.map((x) =>
      x.uid === truckUid
        ? {
            ...x,
            conditionPct: 100,
            engineWearPct: Math.max(4, Math.round((x.engineWearPct ?? 12) * 0.35)),
            clutchGearboxWearPct: Math.max(4, Math.round((x.clutchGearboxWearPct ?? 12) * 0.25)),
            suspensionConditionPct: 100,
            minorFaults: [],
            lastServicedDate: save.currentDate,
            serviceHistory: [historyLine, ...(x.serviceHistory || [])].slice(0, 12),
          }
        : x
    ),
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
    message: `Wykonano pełny serwis ${tr.brand === 'Iveco' ? 'IVECO' : tr.brand} ${tr.plate} (stan: 100%, usunięto usterki) za ${formatPLN(cost)}${discountPct > 0 ? ` (rabat bazy -${discountPct}%)` : ''}.`,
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
          plate: generateTruckPlate(),
          assignedTruckUid: null,
          mileageKm: 0,
          colorHex: trailerType === 'reefer' ? '#f8fafc' : trailerType === 'tanker' ? '#cbd5e1' : trailerType === 'tipper' ? '#d97706' : '#e2e8f0',
          lastServicedDate: save.currentDate,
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
    message: `Kupiono naczepę: ${spec.name} za ${formatPLN(spec.buyPrice)}. Przypisz ją do wybranego ciągnika siodłowego!`,
  };
}

export function assignTrailerToTruck(
  save: SaveGame,
  trailerUid: string,
  truckUid: string | null
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const trl = t.company.trailers.find((x) => x.uid === trailerUid);
  if (!trl) return { ok: false, nextState: save, message: 'Nie znaleziono naczepy.' };
  if (truckUid) {
    const trk = t.ownedTrucks.find((x) => x.uid === truckUid);
    if (!trk) return { ok: false, nextState: save, message: 'Nie znaleziono ciężarówki.' };
    if (trk.isSoloRigidTruck) {
      return {
        ok: false,
        nextState: save,
        message: 'Ciężarówka sztywna (solówka kat. C) nie posiada siodła — wybierz ciągnik siodłowy kat. C+E.',
      };
    }
    if ((t.company.activeDispatches || []).some((ad) => ad.truckUid === truckUid)) {
      return { ok: false, nextState: save, message: 'Nie można przepiąć naczepy, gdy pojazd jest w trasie.' };
    }
  }

  const nextTrailers = t.company.trailers.map((item) => {
    if (item.uid === trailerUid) return { ...item, assignedTruckUid: truckUid };
    if (truckUid && item.assignedTruckUid === truckUid) return { ...item, assignedTruckUid: null };
    return item;
  });
  const nextTrucks = t.ownedTrucks.map((trk) => {
    if (trk.assignedTrailerUid === trailerUid && trk.uid !== truckUid) {
      return { ...trk, assignedTrailerUid: null };
    }
    if (truckUid && trk.uid === truckUid) {
      return { ...trk, assignedTrailerUid: trailerUid, hasTrailer: true };
    }
    return trk;
  });

  let nextSave: SaveGame = {
    ...save,
    trucking: {
      ...t,
      ownedTrucks: nextTrucks,
      company: { ...t.company, trailers: nextTrailers },
    },
  };
  if (truckUid) {
    const updatedTrk = nextTrucks.find((x) => x.uid === truckUid);
    const updatedTrl = nextTrailers.find((x) => x.uid === trailerUid);
    if (updatedTrk) {
      nextSave = syncTruckIntoOwnedCars(nextSave, updatedTrk, updatedTrl ?? null).nextSave;
    }
  }

  return {
    ok: true,
    nextState: nextSave,
    message: truckUid
      ? `Przypisano naczepę ${trl.name} do ciągnika.`
      : `Odpięto naczepę ${trl.name} na plac bazy.`,
  };
}

export function calculateTrailerRepairCost(save: SaveGame, trailer: OwnedTrailer): number {
  const t = getTruckingState(save);
  const wear = Math.max(0, 100 - trailer.conditionPct);
  if (wear < 2) return 0;
  const discountPct = t.company.founded
    ? (COMPANY_BASE_TIERS.find((b) => b.level === t.company.baseLevel)?.repairDiscountPct ?? 0)
    : 0;
  return Math.round((wear * 115 + 320) * (1 - discountPct / 100));
}

export function serviceCompanyTrailer(
  save: SaveGame,
  trailerUid: string,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const trl = t.company.trailers.find((x) => x.uid === trailerUid);
  if (!trl) return { ok: false, nextState: save, message: 'Nie znaleziono naczepy.' };
  const cost = calculateTrailerRepairCost(save, trl);
  if (cost <= 0) return { ok: false, nextState: save, message: 'Naczepa jest w idealnym stanie technicznym (100%).' };
  const fin = applyFinancialFlow(
    save,
    -cost,
    `Serwis i przegląd naczepy: ${trl.name} (${trl.plate || ''})`,
    'Serwis Naczep TIR PL',
    'car',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków.' };

  let nextT: TruckingState = {
    ...t,
    company: {
      ...t.company,
      trailers: t.company.trailers.map((x) =>
        x.uid === trailerUid ? { ...x, conditionPct: 100, lastServicedDate: save.currentDate } : x
      ),
      totalExpenses: round2(t.company.totalExpenses + cost),
    },
  };
  nextT = appendLedger(nextT, save.currentDate, 'expense', 'repairs', `Serwis naczepy: ${trl.name}`, cost);
  return {
    ok: true,
    nextState: { ...fin.nextState, trucking: nextT },
    message: `Wykonano pełny przegląd naczepy ${trl.name} (100%) za ${formatPLN(cost)}.`,
  };
}

export function sellCompanyTrailer(
  save: SaveGame,
  trailerUid: string
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const trl = t.company.trailers.find((x) => x.uid === trailerUid);
  if (!trl) return { ok: false, nextState: save, message: 'Nie znaleziono naczepy.' };
  if ((t.company.activeDispatches || []).some((ad) => ad.trailerUid === trailerUid)) {
    return { ok: false, nextState: save, message: 'Nie można sprzedać naczepy, która realizuje aktywne zlecenie.' };
  }
  const resale = Math.round(trl.purchasePrice * clamp(0.45 + (trl.conditionPct / 100) * 0.36, 0.4, 0.81));
  const fin = applyFinancialFlow(
    save,
    resale,
    `Sprzedaż naczepy: ${trl.name} (${trl.plate || ''})`,
    'Rynek Naczep Ciężarowych PL',
    'car',
    'bank'
  );
  const nextTrucks = t.ownedTrucks.map((trk) =>
    trk.assignedTrailerUid === trailerUid ? { ...trk, assignedTrailerUid: null } : trk
  );
  let nextT: TruckingState = {
    ...t,
    ownedTrucks: nextTrucks,
    company: {
      ...t.company,
      trailers: t.company.trailers.filter((x) => x.uid !== trailerUid),
    },
  };
  nextT = appendLedger(nextT, save.currentDate, 'income', 'order', `Sprzedaż naczepy ${trl.name}`, resale);
  return {
    ok: true,
    nextState: { ...fin.nextState, trucking: nextT },
    message: `Sprzedano naczepę ${trl.name} za ${formatPLN(resale)}.`,
  };
}

export function calculateCompanyTruckRentalQuote(
  spec: ReturnType<typeof getTruckSpecById>,
  days: number,
  otherDriverDeclared: boolean
) {
  const safeDays = clamp(Math.round(days), 1, 90);
  const dailyRatePln = Math.max(380, Math.round(spec.leaseMonthlyRate / 18));
  const baseRentalPln = dailyRatePln * safeDays;
  const surchargePln = otherDriverDeclared ? Math.round(baseRentalPln * 0.5) : 0;
  const depositPln = Math.min(18000, Math.round(spec.price * 0.025));
  const totalUpfrontPln = baseRentalPln + surchargePln + depositPln;
  return {
    days: safeDays,
    dailyRatePln,
    baseRentalPln,
    surchargePln,
    surchargePct: otherDriverDeclared ? 50 : 0,
    depositPln,
    totalUpfrontPln,
  };
}

export function rentCompanyTruck(
  save: SaveGame,
  specId: string,
  days: number,
  method: 'bank' | 'cash' = 'bank',
  options?: {
    forEmployee?: boolean;
    otherDriverDeclared?: boolean;
    employeePesel?: string;
    driverId?: string | null;
    bodyVariantId?: string;
  }
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const spec = getTruckSpecById(specId);
  const age = getExactAge(save.birthDate, save.currentDate).years;
  if (age < 18) {
    return { ok: false, nextState: save, message: 'Wynajem ciężarówki wymaga ukończenia 18 lat.' };
  }
  const maxSlots = t.company.founded
    ? (COMPANY_BASE_TIERS.find((b) => b.level === t.company.baseLevel)?.maxTrucks ?? 3)
    : 3;
  if (t.ownedTrucks.length >= maxSlots) {
    return {
      ok: false,
      nextState: save,
      message: `Osiągnięto limit floty (${maxSlots} pojazdów). Rozbuduj bazę lub zwolnij miejsce.`,
    };
  }

  const otherDriverDeclared = Boolean(options?.otherDriverDeclared);
  const cleanPesel = (options?.employeePesel || '').trim();
  if (otherDriverDeclared && !isValidPesel(cleanPesel)) {
    return {
      ok: false,
      nextState: save,
      message: 'Zaznaczono opcję „Ktoś inny będzie korzystał z ciągnika/pojazdu” — musisz wpisać poprawny 11-cyfrowy numer PESEL pracownika!',
    };
  }

  const quote = calculateCompanyTruckRentalQuote(spec, days, otherDriverDeclared);
  const fin = applyFinancialFlow(
    save,
    -quote.totalUpfrontPln,
    `Wynajem ciężarówki (${quote.days} dni${otherDriverDeclared ? ' · +50% inny kierowca' : ''}): ${spec.brand} ${spec.model}`,
    'TruckRent Fleet Polska',
    'car',
    method
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków.' };

  const selectedVariant = spec.bodyVariants?.length
    ? spec.bodyVariants.find((v) => v.id === options?.bodyVariantId) || spec.bodyVariants[0]
    : undefined;
  const endDate = addDaysISO(save.currentDate, quote.days);
  const assignedDrv = options?.driverId
    ? t.company.drivers.find((d) => d.id === options.driverId)
    : null;

  const baseTruck: OwnedTruck = {
    uid: uid('trk_rent'),
    specId: spec.id,
    brand: spec.brand,
    model: spec.model,
    plate: generateTruckPlate(),
    year: spec.year,
    purchaseType: 'rented',
    purchaseDate: save.currentDate,
    purchasePrice: spec.price,
    mileageKm: spec.initialMileageKm + 25000,
    conditionPct: 96,
    fuelLiters: spec.fuelTankLiters,
    fuelTankLiters: spec.fuelTankLiters,
    leaseMonthlyPayment: 0,
    leaseMonthsRemaining: 0,
    rentalMeta: {
      contractId: uid('rcnt'),
      startDate: save.currentDate,
      endDate,
      daysRented: quote.days,
      dailyRatePln: quote.dailyRatePln,
      baseRentalCostPln: quote.baseRentalPln,
      otherDriverSurchargePct: quote.surchargePct,
      totalPaidPln: quote.totalUpfrontPln,
      otherDriverDeclared,
      employeePesel: otherDriverDeclared ? cleanPesel : null,
      assignedEmployeeName: assignedDrv?.fullName ?? null,
      portalName: 'TruckRent Fleet Polska',
      accumulatedWearPenaltyPln: 0,
      scuffIncidents: 0,
      breakdownCount: 0,
    },
    horsepower: spec.horsepower,
    displacementL: spec.displacementL,
    engineLabel: spec.engineLabel,
    gearbox: spec.gearbox,
    axleConfig: spec.axleConfig,
    drivetrainLabel: spec.drivetrainLabel,
    dmcLabel: spec.dmcLabel,
    monthlyInsurance: 0,
    assignedDriverId: assignedDrv ? assignedDrv.id : null,
    assignedTrailerUid: null,
    paintHex: t.company.companyColorHex || spec.accentHex || '#2563eb',
    companyLiveryLabel: t.company.founded ? t.company.name : undefined,
    liveStatus: 'postoj',
    currentLocationLabel: 'Baza firmy (Żerań-Logistyk)',
    requiredLicenseCategory: spec.requiredLicenseCategory ?? 'CE',
    isSoloRigidTruck: Boolean(spec.isSoloRigidTruck),
    hasTrailer: spec.hasTrailer !== false,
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

  const truckWithKey = ensureTruckKeyProfile(baseTruck, { provenanceOverride: 'rental', randomRoll: true });
  const syncedCarRes = syncTruckIntoOwnedCars(fin.nextState, truckWithKey, null);
  const finalTruck: OwnedTruck = { ...truckWithKey, linkedOwnedCarId: syncedCarRes.linkedCarId };

  const updatedDrivers = assignedDrv
    ? t.company.drivers.map((d) =>
        d.id === assignedDrv.id
          ? { ...d, assignedTruckUid: finalTruck.uid, status: 'resting' as const }
          : d
      )
    : t.company.drivers;
  const updatedOldTrucks = assignedDrv
    ? t.ownedTrucks.map((ot) =>
        ot.assignedDriverId === assignedDrv.id ? { ...ot, assignedDriverId: null } : ot
      )
    : t.ownedTrucks;

  let nextT: TruckingState = {
    ...t,
    ownedTrucks: [...updatedOldTrucks, finalTruck],
    activeTruckUid: t.activeTruckUid || finalTruck.uid,
    company: {
      ...t.company,
      drivers: updatedDrivers,
      totalExpenses: round2(t.company.totalExpenses + quote.baseRentalPln + quote.surchargePln),
    },
  };
  nextT = appendLedger(
    nextT,
    save.currentDate,
    'expense',
    'leasing',
    `Wynajem ${spec.brand} ${spec.model} na ${quote.days} dni${otherDriverDeclared ? ' (+50% kierowca)' : ''}`,
    quote.totalUpfrontPln
  );

  return {
    ok: true,
    nextState: { ...syncedCarRes.nextSave, trucking: nextT },
    message: `Wynajęto ${spec.brand} ${spec.model} (${finalTruck.plate}) do ${endDate} za ${formatPLN(quote.totalUpfrontPln)}${otherDriverDeclared ? ` (zgłoszono PESEL pracownika: ${cleanPesel}, doliczono +50%)` : ' (UWAGA: brak zgłoszenia innego kierowcy — kolizja pracownika grozi sprawą karną!)'}.`,
  };
}

export function updateCompanyTruckStyle(
  save: SaveGame,
  truckUid: string,
  paintHex: string,
  companyLiveryLabel?: string
): SaveGame {
  const t = getTruckingState(save);
  const nextTrucks = t.ownedTrucks.map((tr) =>
    tr.uid === truckUid
      ? {
          ...tr,
          paintHex,
          companyLiveryLabel: companyLiveryLabel !== undefined ? companyLiveryLabel : tr.companyLiveryLabel,
        }
      : tr
  );
  let nextSave: SaveGame = {
    ...save,
    trucking: { ...t, ownedTrucks: nextTrucks },
  };
  const updated = nextTrucks.find((x) => x.uid === truckUid);
  if (updated) {
    const trl = t.company.trailers.find((tl) => tl.uid === updated.assignedTrailerUid) ?? null;
    nextSave = syncTruckIntoOwnedCars(nextSave, updated, trl).nextSave;
  }
  return nextSave;
}

export function refreshCompanyFreightBoard(save: SaveGame): SaveGame {
  const t = getTruckingState(save);
  return {
    ...save,
    trucking: {
      ...t,
      company: {
        ...t.company,
        companyFreightBoard: generateFreightBoard(save.currentDate, 12),
        companyFreightBoardLastRefreshDate: save.currentDate,
      },
    },
  };
}

export function dispatchCompanyOrderToDriver(
  save: SaveGame,
  orderId: string,
  driverId: string
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (!t.company.founded) {
    return { ok: false, nextState: save, message: 'Najpierw załóż własną firmę transportową.' };
  }
  if (t.ownedTrucks.length === 0) {
    return {
      ok: false,
      nextState: save,
      message: 'Firma nie posiada żadnej ciężarówki! Kup, wyleasinguj lub wynajmij minimum 1 ciężarówkę.',
    };
  }
  const board = t.company.companyFreightBoard || [];
  const order = board.find((o) => o.id === orderId);
  if (!order) return { ok: false, nextState: save, message: 'To zlecenie nie jest już dostępne.' };

  const drv = t.company.drivers.find((d) => d.id === driverId);
  if (!drv) return { ok: false, nextState: save, message: 'Nie znaleziono kierowcy.' };
  if ((t.company.activeDispatches || []).some((ad) => ad.driverId === driverId)) {
    return { ok: false, nextState: save, message: `${drv.fullName} realizuje już inne aktywne zlecenie.` };
  }
  if (!drv.assignedTruckUid) {
    return {
      ok: false,
      nextState: save,
      message: `${drv.fullName} nie ma przypisanej żadnej ciężarówki! Przypisz mu pojazd w sekcji Załoga.`,
    };
  }

  const trk = t.ownedTrucks.find((tr) => tr.uid === drv.assignedTruckUid);
  if (!trk) {
    return { ok: false, nextState: save, message: 'Przypisana ciężarówka nie istnieje we flocie.' };
  }
  if (trk.conditionPct < 15) {
    return {
      ok: false,
      nextState: save,
      message: `Pojazd ${trk.brand} ${trk.plate} ma uszkodzenia (stan ${Math.round(trk.conditionPct)}%). Najpierw wykonaj serwis!`,
    };
  }
  if (trk.fuelLiters < 20) {
    return {
      ok: false,
      nextState: save,
      message: `Pojazd ${trk.brand} ${trk.plate} ma pusty bak (${Math.round(trk.fuelLiters)} L). Zatankuj przed trasą!`,
    };
  }
  if (order.requiresCatCE && !drv.hasCatCE) {
    return { ok: false, nextState: save, message: `${drv.fullName} nie ma uprawnień kat. C+E.` };
  }
  if (order.requiresAdr && !drv.hasAdr) {
    return { ok: false, nextState: save, message: `${drv.fullName} nie posiada uprawnień ADR do tego ładunku.` };
  }
  if (order.requiresCatCE && trk.isSoloRigidTruck) {
    return {
      ok: false,
      nextState: save,
      message: `Pojazd ${trk.brand} ${trk.model} to solówka kat. C — to zlecenie wymaga ciągnika C+E z naczepą (${order.trailerLabel}).`,
    };
  }

  let trailer: OwnedTrailer | null = null;
  if (!trk.isSoloRigidTruck && order.requiresCatCE) {
    trailer = t.company.trailers.find((tl) => tl.uid === trk.assignedTrailerUid) ?? null;
    if (!trailer) {
      return {
        ok: false,
        nextState: save,
        message: `Ciągnik ${trk.brand} ${trk.plate} nie ma przypisanej naczepy! Kup i przypnij naczepę (${TRAILER_SPECS[order.trailerType].name}).`,
      };
    }
    if (trailer.type !== order.trailerType) {
      return {
        ok: false,
        nextState: save,
        message: `Niezgodna naczepa: przypięto „${trailer.name}”, a zlecenie wymaga „${TRAILER_SPECS[order.trailerType].name}”.`,
      };
    }
    if (trailer.conditionPct < 15) {
      return {
        ok: false,
        nextState: save,
        message: `Naczepa ${trailer.name} wymaga serwisu (stan ${Math.round(trailer.conditionPct)}%) przed wyruszeniem w trasę.`,
      };
    }
  }

  const dispatch: CompanyActiveDispatch = {
    id: uid('disp'),
    order,
    driverId: drv.id,
    driverName: drv.fullName,
    truckUid: trk.uid,
    truckName: `${trk.brand} ${trk.model} (${trk.plate})`,
    trailerUid: trailer ? trailer.uid : null,
    trailerName: trailer ? trailer.name : null,
    isPlayerSelfOrder: false,
    phase: 'loading',
    progressKm: 0,
    totalDistanceKm: order.distanceKm,
    loadingMinutesLeft: 25,
    unloadingMinutesLeft: 20,
    breakdownMinutesLeft: 0,
    returningProgressPct: 0,
    elapsedMinutes: 0,
    currentSpeedKmh: 0,
    currentLocationLabel: `Załadunek: ${order.originCity}`,
    worldX: 2440,
    worldY: 2652,
    angle: 0,
    incidents: [],
    fuelUsedLiters: 0,
    fuelCostPln: 0,
    tollsPaidPln: 0,
    repairCostPln: 0,
    delayPenaltyPln: 0,
    cargoDamagePct: 0,
    cargoDamagePenaltyPln: 0,
    accruedDriverWagePln: 0,
    startedDate: save.currentDate,
    startedTimeMinutes: save.currentTimeMinutes,
  };

  return {
    ok: true,
    nextState: {
      ...save,
      trucking: {
        ...t,
        ownedTrucks: t.ownedTrucks.map((x) =>
          x.uid === trk.uid
            ? { ...x, liveStatus: 'zaladunek', currentLocationLabel: dispatch.currentLocationLabel }
            : x
        ),
        company: {
          ...t.company,
          companyFreightBoard: board.filter((o) => o.id !== orderId),
          activeDispatches: [dispatch, ...(t.company.activeDispatches || [])],
          drivers: t.company.drivers.map((d) =>
            d.id === drv.id
              ? {
                  ...d,
                  status: 'active_route',
                  activeDispatchId: dispatch.id,
                  currentLocationLabel: dispatch.currentLocationLabel,
                }
              : d
          ),
        },
      },
    },
    message: `Przydzielono kurs ${order.originCity} → ${order.destinationCity} kierowcy ${drv.fullName} (${trk.brand} ${trk.plate}). Ciężarówka rozpoczęła załadunek i wyjeżdża na trasę!`,
  };
}

export function acceptCompanyOrderForPlayer(
  save: SaveGame,
  orderId: string
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (!t.company.founded) {
    return { ok: false, nextState: save, message: 'Najpierw załóż własną firmę transportową.' };
  }
  if (t.activeOrder) {
    return { ok: false, nextState: save, message: 'Masz już aktywne zlecenie za kierownicą!' };
  }
  const board = t.company.companyFreightBoard || [];
  const order = board.find((o) => o.id === orderId);
  if (!order) return { ok: false, nextState: save, message: 'To zlecenie nie jest już dostępne.' };

  const hasCatC = hasPlayerCatCLicense(save);
  const hasCatCE = hasPlayerCatCELicense(save);
  if (!hasCatC) return { ok: false, nextState: save, message: 'Wymagane prawo jazdy kat. C.' };
  if (order.requiresCatCE && !hasCatCE) {
    return { ok: false, nextState: save, message: 'Wymagane prawo jazdy kat. C+E.' };
  }
  if (order.requiresAdr && !t.credentials.hasAdr) {
    return { ok: false, nextState: save, message: 'Wymagane uprawnienia ADR.' };
  }

  const ownTruck =
    t.ownedTrucks.find((tr) => tr.uid === t.activeTruckUid && !tr.assignedDriverId) ||
    t.ownedTrucks.find((tr) => !tr.assignedDriverId) ||
    t.ownedTrucks.find((tr) => tr.uid === t.activeTruckUid) ||
    null;

  if (!ownTruck) {
    return { ok: false, nextState: save, message: 'Musisz mieć wolną ciężarówkę we flocie firmy, aby wykonać zlecenie osobiście.' };
  }
  if (ownTruck.isSoloRigidTruck && order.requiresCatCE) {
    return {
      ok: false,
      nextState: save,
      message: 'Wybrana solówka kat. C nie może obsłużyć naczepy C+E. Przesiądź się do ciągnika siodłowego.',
    };
  }
  if (!ownTruck.isSoloRigidTruck && order.requiresCatCE) {
    const trl = t.company.trailers.find((tl) => tl.uid === ownTruck.assignedTrailerUid);
    if (!trl || trl.type !== order.trailerType) {
      return {
        ok: false,
        nextState: save,
        message: `Przypnij do ciągnika ${ownTruck.plate} pasującą naczepę: ${TRAILER_SPECS[order.trailerType].name}.`,
      };
    }
  }

  const activeOrder: ActiveFreightOrder = {
    ...order,
    isCompanyJobOrder: true,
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
    truckUid: ownTruck.uid,
    truckName: `${ownTruck.brand} ${ownTruck.model} (${ownTruck.plate})`,
    inspectionsThisTrip: 0,
  };

  return {
    ok: true,
    nextState: {
      ...save,
      trucking: {
        ...t,
        activeOrder,
        ownedTrucks: t.ownedTrucks.map((x) =>
          x.uid === ownTruck.uid
            ? { ...x, liveStatus: 'w_trasie', currentLocationLabel: `${order.originCity} → ${order.destinationCity}` }
            : x
        ),
        company: {
          ...t.company,
          companyFreightBoard: board.filter((o) => o.id !== orderId),
        },
      },
    },
    message: `Przyjąłeś zlecenie firmowe do osobistej realizacji: ${order.originCity} → ${order.destinationCity} (${ownTruck.brand} ${ownTruck.plate}).`,
  };
}

export function promoteAiDriver(
  save: SaveGame,
  driverId: string
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  const drv = t.company.drivers.find((d) => d.id === driverId);
  if (!drv) return { ok: false, nextState: save, message: 'Nie znaleziono kierowcy.' };
  const norm = normalizeAiDriverProfile(drv);
  const curLvl = norm.level ?? 1;
  if (curLvl >= 10) {
    return { ok: false, nextState: save, message: `${norm.fullName} osiągnął już najwyższy poziom awansu!` };
  }
  const promotionCost = 1200 + curLvl * 450;
  const fin = applyFinancialFlow(
    save,
    -promotionCost,
    `Szkolenie i awans kierowcy: ${norm.fullName}`,
    `${t.company.name} · Kadry`,
    'living',
    'bank'
  );
  if (!fin.ok) return { ok: false, nextState: save, message: fin.error || 'Brak środków.' };

  const nextLvl = curLvl + 1;
  const nextRank = computeDriverRank(nextLvl);
  const newSalary = Math.round(norm.monthlySalaryPln * 1.08);
  const promoted: AiCompanyDriver = {
    ...norm,
    level: nextLvl,
    xp: 0,
    xpToNextLevel: Math.round((norm.xpToNextLevel ?? 200) * 1.32),
    rank: nextRank,
    skillRating: clamp(norm.skillRating + 4, 1, 99),
    ecoDrivingRating: clamp(norm.ecoDrivingRating + 3, 1, 99),
    safetyRating: clamp((norm.safetyRating ?? 78) + 4, 1, 99),
    cargoCareRating: clamp((norm.cargoCareRating ?? 78) + 4, 1, 99),
    monthlySalaryPln: newSalary,
  };

  let nextT: TruckingState = {
    ...t,
    company: {
      ...t.company,
      drivers: t.company.drivers.map((d) => (d.id === driverId ? promoted : d)),
      totalExpenses: round2(t.company.totalExpenses + promotionCost),
    },
  };
  nextT = appendLedger(nextT, save.currentDate, 'expense', 'salary', `Awans i szkolenie: ${norm.fullName} → ${nextRank}`, promotionCost);

  return {
    ok: true,
    nextState: { ...fin.nextState, trucking: nextT },
    message: `Awansowano kierowcę ${norm.fullName} na poziom ${nextLvl} (${nextRank})! Nowa pensja: ${formatPLN(newSalary)}/mies.`,
  };
}

export function markAllSettlementReportsRead(save: SaveGame): SaveGame {
  const t = getTruckingState(save);
  return {
    ...save,
    trucking: {
      ...t,
      company: {
        ...t.company,
        unreadSettlementIds: [],
      },
    },
  };
}

export function hireAiDriver(
  save: SaveGame,
  candidateId: string,
  preferredTruckUid?: string
): { ok: boolean; nextState: SaveGame; message: string } {
  const t = getTruckingState(save);
  if (!t.company.founded) return { ok: false, nextState: save, message: 'Najpierw załóż firmę transportową.' };
  if (t.ownedTrucks.length === 0) {
    return {
      ok: false,
      nextState: save,
      message: 'Aby zatrudnić kierowcę, firma musi posiadać minimum 1 ciężarówkę (kupioną, w leasingu lub wynajętą)!',
    };
  }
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

  // Every hired driver MUST have an available unassigned vehicle
  const freeTruck = preferredTruckUid
    ? t.ownedTrucks.find((tr) => tr.uid === preferredTruckUid && !tr.assignedDriverId)
    : t.ownedTrucks.find((tr) => !tr.assignedDriverId);
  if (!freeTruck) {
    return {
      ok: false,
      nextState: save,
      message: 'Każdy zatrudniony kierowca musi mieć przypisaną wolną ciężarówkę! Kup, wyleasinguj lub wynajmij kolejny pojazd dla nowego pracownika.',
    };
  }

  const hired: AiCompanyDriver = normalizeAiDriverProfile({
    ...cand,
    id: uid('aidrv'),
    hiredDate: save.currentDate,
    assignedTruckUid: freeTruck.uid,
    currentLocationLabel: 'Baza firmy (Żerań-Logistyk)',
    status: 'resting',
  });

  const nextTrucks = t.ownedTrucks.map((tr) =>
    tr.uid === freeTruck.uid
      ? {
          ...tr,
          assignedDriverId: hired.id,
          rentalMeta: tr.rentalMeta
            ? { ...tr.rentalMeta, assignedEmployeeName: hired.fullName }
            : tr.rentalMeta,
        }
      : tr
  );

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
    message: `Zatrudniono kierowcę: ${hired.fullName} (PESEL: ${hired.pesel}) i przypisano pojazd ${freeTruck.brand} ${freeTruck.plate}!`,
  };
}

export function fireAiDriver(save: SaveGame, driverId: string): SaveGame {
  const t = getTruckingState(save);
  return {
    ...save,
    trucking: {
      ...t,
      ownedTrucks: t.ownedTrucks.map((tr) =>
        tr.assignedDriverId === driverId ? { ...tr, assignedDriverId: null, liveStatus: 'postoj' } : tr
      ),
      company: {
        ...t.company,
        activeDispatches: (t.company.activeDispatches || []).filter((ad) => ad.driverId !== driverId),
        drivers: t.company.drivers.filter((d) => d.id !== driverId),
      },
    },
  };
}

export function updateAiDriverSalary(save: SaveGame, driverId: string, newSalaryPln: number): SaveGame {
  const t = getTruckingState(save);
  const safeSal = clamp(Math.round(newSalaryPln), 5500, 25000);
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
  if ((t.company.activeDispatches || []).some((ad) => ad.driverId === driverId)) {
    return { ok: false, nextState: save, message: 'Kierowca jest obecnie w trakcie aktywnego kursu.' };
  }
  if (truckUid) {
    const truck = t.ownedTrucks.find((tr) => tr.uid === truckUid);
    if (!truck) return { ok: false, nextState: save, message: 'Nie znaleziono pojazdu.' };
    if (truck.assignedDriverId && truck.assignedDriverId !== driverId) {
      return { ok: false, nextState: save, message: 'Ta ciężarówka jest już przypisana do innego kierowcy.' };
    }
  }
  const drv = t.company.drivers.find((d) => d.id === driverId);
  const nextTrucks = t.ownedTrucks.map((tr) => {
    if (tr.assignedDriverId === driverId && tr.uid !== truckUid) {
      return { ...tr, assignedDriverId: null };
    }
    if (truckUid && tr.uid === truckUid) {
      return {
        ...tr,
        assignedDriverId: driverId,
        rentalMeta: tr.rentalMeta
          ? { ...tr.rentalMeta, assignedEmployeeName: drv?.fullName ?? null }
          : tr.rentalMeta,
      };
    }
    return tr;
  });
  const nextDrivers = t.company.drivers.map((d) =>
    d.id === driverId
      ? {
          ...d,
          assignedTruckUid: truckUid,
          status: truckUid ? ('resting' as const) : ('idle_no_truck' as const),
          currentLocationLabel: truckUid ? 'Baza firmy (Żerań-Logistyk)' : 'Brak przypisanego pojazdu',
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
    message: truckUid ? 'Przypisano kierowcę do ciężarówki — gotowy do zleceń!' : 'Odpięto kierowcę od ciężarówki.',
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
