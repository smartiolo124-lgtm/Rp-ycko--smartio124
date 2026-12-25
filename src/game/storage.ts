import {
  addDaysISO,
  clampTimeSpeed,
  hydrateParentsVehicleSpec,
  normalizeTimeMinutes,
  pickRandomParentsVehicle,
} from './catalog';
import { hydrateFamilyProfileForSave } from './familySystem';
import { isCharacterLockedDead } from './deathArchive';
import { normalizePlayerAppearance } from './characterAppearance';
import { normalizeDatingPortalState } from './datingPortal';
import { normalizeHiredServices } from './businessServices';
import { calculateMonthlyAcPremium, generateOlxListings, OwnedCar } from './cars';
import { ensureCarKeyProfile, normalizeCarKeySettings } from './carKeys';
import { generateMissingCommercialVanListings } from './usedCars';
import { getDefaultStockMap } from './motoCatalog';
import { generateMotoUsedListings } from './motoEngine';
import {
  AUTO_LOTS,
  generateUsedCarMarketForDate,
  type UsedCarMarketState,
} from './usedCarMarketSystem';
import {
  calculatePhoneMaxChargeCap,
  DEFAULT_PHONE_COLOR_ID,
  DEFAULT_PHONE_ID,
  getPhoneById,
  getPhoneColorById,
  PhoneColorId,
  PhoneDisplayScale,
  PhoneInsuranceTier,
} from './phones';
import {
  CLOTHING_SHOP_CATALOG,
  createInitialHideoutState,
  DEFAULT_OUTFIT_ID,
  DEFAULT_PROPERTY_ID,
  getZabkaItemById,
  HIDEOUTS_CATALOG,
  isFridgeStorableItem,
  isUnderBedStorableGear,
  MAX_FRIDGE_CAPACITY,
  MAX_UNDER_BED_GEAR_CAPACITY,
  PROPERTIES_CATALOG,
  WATCH_SHOP_CATALOG,
} from './realEstate';
import { getHealthAndWelfareState } from './healthWelfare';
import {
  ELECTRONICS_CATALOG,
  getPlayerPowerBankMaxCapacityPct,
  HOME_GYM_CATALOG,
  normalizeModularWardrobe,
} from './mallAndWardrobe';
import {
  ActiveDrivingSession,
  ActiveFreightRental,
  BackpackItemStack,
  BlikRequestRecord,
  CarLoanApplication,
  CarLoanApplicationStatus,
  CourtCaseRecord,
  CourtCaseSeverity,
  CourtDefensePlea,
  CourtEmotionalStance,
  CourtFine,
  DrivingBanRecord,
  DrivingControlLogEntry,
  HideoutId,
  HideoutState,
  HomeSearchSeizedItem,
  HomeSearchWarrantRecord,
  ImpoundedCarRecord,
  InstagramComment,
  InstagramDetailId,
  InstagramMotifId,
  InstagramPost,
  InstagramState,
  InternationalFreightStats,
  LegalState,
  LegalStatus,
  LegalVerdictRecord,
  LiveVehiclePosition,
  OutfitId,
  OwnedPhoneRecord,
  PendingVehicleOrder,
  PendingVehicleOrderStatus,
  PhoneChargeSource,
  PlayerLocationState,
  PlayerLocationZone,
  PlayerNewsArticle,
  PoliceInvestigation,
  PortfolioHolding,
  PretrialDetention,
  PrisonAppealRecord,
  PrisonAppealStatus,
  PrisonBehaviorId,
  PrisonDailyLogEntry,
  PrisonInmateId,
  PrisonInmateState,
  PrisonSentence,
  PrisonState,
  PropertyId,
  RealEstateState,
  RestrainedCaptiveLocation,
  RestrainedCaptiveRecord,
  RestraintMode,
  SmugglingBaronId,
  SmugglingOffer,
  SmugglingState,
  StreetSubstanceState,
  SuspendedSentenceRecord,
  WatchId,
  VerdictTabStatus,
  HappinessHistoryEntry,
  HappinessNotice,
  ParentCarPromiseState,
  ParentsVehicleSpec,
  PoliceTheftReport,
  StartingHappinessMood,
  VehicleTheftClaim,
  VehicleTheftPolicy,
  DriverRobberyCrimeRecord,
  StolenVehicleCrimeRecord,
  StolenVictimPhoneRecord,
  VictimRelativeContact,
  SaveGame,
  SaveSlotsStore,
  SkillDomainId,
  SlotId,
} from './types';
import type { TruckingState } from './truckingTypes';
import { getHappinessStageInfo } from './happiness';
import {
  createDefaultInstagramHandle,
  createInitialInstagramState,
} from './instagram';
import {
  computeSubstanceVisuals,
  createInitialSubstanceState,
  diffMonthsFloatISO,
  roundGrams,
} from './substances';
import { ensureUniqueProfilePesel, isValidPesel } from './pesel';
import {
  bik100ToScore850,
  createEmptyOverdraft,
  createInitialBankingState,
  score850ToBik100,
} from './bankingSystem';
import type { BankingSystemState, BankLoan } from './types';
import { normalizeCrimeSystemState } from './crimeActivation';

const STORAGE_KEY = 'kapital_zycia_slots_v1';

const EMPTY_STORE: SaveSlotsStore = {
  activeSlotId: null,
  slots: {
    1: null,
    2: null,
    3: null,
  },
};

export const CURRENT_CARS_CATALOG_VERSION = 2;

export function normalizeSaveGame(
  raw: SaveGame | null | undefined,
  extraOccupiedPesels?: ReadonlySet<string>
): SaveGame | null {
  if (!raw) return null;
  const needsCarWipe = (raw.carsCatalogVersion ?? 1) < CURRENT_CARS_CATALOG_VERSION;

  const rawThreads =
    raw.aiThreads && typeof raw.aiThreads === 'object' ? raw.aiThreads : {};
  const cleanedThreads = needsCarWipe
    ? Object.fromEntries(
        Object.entries(rawThreads).filter(
          ([, thread]) => thread && thread.role !== 'olx_seller' && thread.role !== 'dealer'
        )
      )
    : rawThreads;

  const safeDate = raw.currentDate || '2026-09-01';
  const existingOlx = Array.isArray(raw.olxListings) ? raw.olxListings : [];
  const playerOlx = existingOlx.filter((l) => l && l.isPlayerListing);
  const validNpcOlx = existingOlx.filter(
    (l) => l && !l.isPlayerListing && Boolean(l.photoUrl) && Boolean(l.technicalCondition)
  );
  const missingCommercialVans =
    validNpcOlx.length > 0
      ? generateMissingCommercialVanListings(validNpcOlx, safeDate, 2)
      : [];
  const normalizedOlx =
    validNpcOlx.length > 0
      ? [...playerOlx, ...validNpcOlx, ...missingCommercialVans]
      : [...playerOlx, ...generateOlxListings(safeDate, 15)];
  const legacyBtcAsset = Array.isArray(raw.market)
    ? raw.market.find((m) => m && m.symbol === 'BTC')
    : undefined;
  const legacyBtcHolding =
    raw.holdings && typeof raw.holdings === 'object' ? raw.holdings['BTC'] : undefined;
  const legacyBtcRefund =
    legacyBtcHolding && legacyBtcHolding.quantity > 0
      ? Math.round(
          legacyBtcHolding.quantity *
            (legacyBtcAsset?.currentPrice ?? legacyBtcHolding.avgCost ?? 285000) *
            100
        ) / 100
      : 0;
  const legacyCryptoCardRefund =
    raw.cryptoCard &&
    typeof raw.cryptoCard === 'object' &&
    typeof raw.cryptoCard.cryptoBalancePln === 'number' &&
    Number.isFinite(raw.cryptoCard.cryptoBalancePln) &&
    raw.cryptoCard.cryptoBalancePln > 0
      ? Math.round(raw.cryptoCard.cryptoBalancePln * 100) / 100
      : 0;

  const migratedBankBalance =
    Math.round(
      ((typeof raw.bankBalance === 'number' && Number.isFinite(raw.bankBalance)
        ? raw.bankBalance
        : typeof raw.balance === 'number' && Number.isFinite(raw.balance)
          ? raw.balance
          : 0) +
        legacyBtcRefund) *
        100
    ) / 100;
  const migratedCashBalance =
    Math.round(
      (Math.max(
        0,
        typeof raw.cashBalance === 'number' && Number.isFinite(raw.cashBalance)
          ? raw.cashBalance
          : 0
      ) +
        legacyCryptoCardRefund) *
        100
    ) / 100;
  const cleanedMarket = Array.isArray(raw.market)
    ? raw.market.filter((m) => m && m.symbol !== 'BTC')
    : raw.market;
  const cleanedHoldings: Record<string, PortfolioHolding> =
    raw.holdings && typeof raw.holdings === 'object'
      ? Object.fromEntries(Object.entries(raw.holdings).filter(([sym]) => sym !== 'BTC'))
      : {};
  const rawAtm = raw.atmDailyUsage;
  const normalizedAtm =
    rawAtm && typeof rawAtm === 'object' && rawAtm.date === safeDate
      ? {
          date: safeDate,
          bank: typeof rawAtm.bank === 'number' && rawAtm.bank >= 0 ? rawAtm.bank : 0,
          network: typeof rawAtm.network === 'number' && rawAtm.network >= 0 ? rawAtm.network : 0,
          express: typeof rawAtm.express === 'number' && rawAtm.express >= 0 ? rawAtm.express : 0,
        }
      : { date: safeDate, bank: 0, network: 0, express: 0 };

  const rawLegal = raw.legal as Partial<LegalState> | undefined;
  const normalizedFines: CourtFine[] = Array.isArray(rawLegal?.courtFines)
    ? rawLegal.courtFines
        .filter((f): f is CourtFine => Boolean(f && typeof f.id === 'string' && typeof f.amount === 'number'))
        .map((f) => ({
          id: f.id,
          reason: typeof f.reason === 'string' ? f.reason : 'Grzywna sądowa',
          amount: Math.max(0, Math.round(f.amount * 100) / 100),
          issuedDate: typeof f.issuedDate === 'string' ? f.issuedDate : safeDate,
          dueDate: typeof f.dueDate === 'string' ? f.dueDate : safeDate,
          paid: Boolean(f.paid),
          paidDate: typeof f.paidDate === 'string' ? f.paidDate : undefined,
          paymentMethod:
            f.paymentMethod === 'bank' ||
            f.paymentMethod === 'cash' ||
            f.paymentMethod === 'arrest_converted'
              ? f.paymentMethod
              : undefined,
          authority: typeof f.authority === 'string' ? f.authority : undefined,
          ticketNumber: typeof f.ticketNumber === 'string' ? f.ticketNumber : undefined,
          penaltyPoints:
            typeof f.penaltyPoints === 'number' && Number.isFinite(f.penaltyPoints)
              ? Math.max(0, Math.round(f.penaltyPoints))
              : undefined,
          location: typeof f.location === 'string' ? f.location : undefined,
          vehicleRestitutionPln:
            typeof f.vehicleRestitutionPln === 'number' && Number.isFinite(f.vehicleRestitutionPln)
              ? Math.max(0, Math.round(f.vehicleRestitutionPln))
              : undefined,
          finePenaltyPln:
            typeof f.finePenaltyPln === 'number' && Number.isFinite(f.finePenaltyPln)
              ? Math.max(0, Math.round(f.finePenaltyPln))
              : undefined,
        }))
    : [];

  const rawInv = rawLegal?.activeInvestigation;
  const normalizedInvestigation: PoliceInvestigation | null =
    rawInv && typeof rawInv === 'object' && typeof rawInv.remainingMinutes === 'number' && rawInv.remainingMinutes > 0
      ? {
          id: typeof rawInv.id === 'string' ? rawInv.id : 'inv_restored',
          crimeLabel: typeof rawInv.crimeLabel === 'string' ? rawInv.crimeLabel : 'Postępowanie wyjaśniające',
          startedDate: typeof rawInv.startedDate === 'string' ? rawInv.startedDate : safeDate,
          totalMinutes: Math.max(60, Math.round(rawInv.totalMinutes || rawInv.remainingMinutes)),
          remainingMinutes: Math.max(0, Math.round(rawInv.remainingMinutes)),
          identificationChance: Math.max(0.05, Math.min(0.95, Number(rawInv.identificationChance) || 0.4)),
          wasDaylight: Boolean(rawInv.wasDaylight),
          alarmTriggered: Boolean(rawInv.alarmTriggered),
          severity:
            rawInv.severity === 'homicide'
              ? 'homicide'
              : rawInv.severity === 'car_theft'
                ? 'car_theft'
                : 'break_in',
          estimatedFine: Math.max(500, Math.round(Number(rawInv.estimatedFine) || 1500)),
          estimatedPrisonDays: Math.max(5, Math.round(Number(rawInv.estimatedPrisonDays) || 14)),
          isFailedVehicleTheft: Boolean(rawInv.isFailedVehicleTheft),
          vehicleLabel: typeof rawInv.vehicleLabel === 'string' ? rawInv.vehicleLabel : undefined,
          vehicleValuePln:
            typeof rawInv.vehicleValuePln === 'number' && Number.isFinite(rawInv.vehicleValuePln)
              ? Math.max(0, Math.round(rawInv.vehicleValuePln))
              : undefined,
        }
      : null;

  const validAppealStatuses = new Set<PrisonAppealStatus>([
    'pending',
    'accepted_reduced',
    'accepted_released',
    'rejected',
  ]);
  const validSeverities = new Set<CourtCaseSeverity>([
    'break_in',
    'car_theft',
    'dui',
    'unpaid_fines',
    'no_license',
    'bike_robbery',
    'financial_crime',
    'drug_possession_small',
    'drug_possession_large',
    'homicide',
  ]);
  const rawPrison = rawLegal?.prisonSentence;
  const rawAppeal = rawPrison?.appeal;
  const normalizedAppeal: PrisonAppealRecord | null =
    rawAppeal && typeof rawAppeal === 'object' && typeof rawAppeal.filedDate === 'string'
      ? {
          mode: rawAppeal.mode === 'lawyer' ? 'lawyer' : 'self',
          filedDate: rawAppeal.filedDate,
          costPaid:
            typeof rawAppeal.costPaid === 'number' && Number.isFinite(rawAppeal.costPaid)
              ? Math.max(0, Math.round(rawAppeal.costPaid))
              : 0,
          successChance:
            typeof rawAppeal.successChance === 'number' && Number.isFinite(rawAppeal.successChance)
              ? Math.max(0.1, Math.min(0.9, rawAppeal.successChance))
              : 0.2,
          reviewTotalMinutes: Math.max(1440, Math.round(Number(rawAppeal.reviewTotalMinutes) || 2880)),
          reviewRemainingMinutes: Math.max(0, Math.round(Number(rawAppeal.reviewRemainingMinutes) || 0)),
          status: validAppealStatuses.has(rawAppeal.status) ? rawAppeal.status : 'pending',
          resolvedDate: typeof rawAppeal.resolvedDate === 'string' ? rawAppeal.resolvedDate : undefined,
          reductionPct:
            typeof rawAppeal.reductionPct === 'number' && Number.isFinite(rawAppeal.reductionPct)
              ? Math.max(0, Math.min(100, Math.round(rawAppeal.reductionPct)))
              : undefined,
          outcomeSummary:
            typeof rawAppeal.outcomeSummary === 'string' ? rawAppeal.outcomeSummary : undefined,
        }
      : null;

  const normalizedPrison: PrisonSentence | null =
    rawPrison && typeof rawPrison === 'object' && typeof rawPrison.remainingMinutes === 'number' && rawPrison.remainingMinutes > 0
      ? {
          reason: typeof rawPrison.reason === 'string' ? rawPrison.reason : 'Wyrok pozbawienia wolności',
          startedDate: typeof rawPrison.startedDate === 'string' ? rawPrison.startedDate : safeDate,
          totalMinutes: Math.max(1440, Math.round(rawPrison.totalMinutes || rawPrison.remainingMinutes)),
          remainingMinutes: Math.max(0, Math.round(rawPrison.remainingMinutes)),
          postReleaseFineAmount:
            typeof rawPrison.postReleaseFineAmount === 'number' && rawPrison.postReleaseFineAmount > 0
              ? Math.round(rawPrison.postReleaseFineAmount)
              : undefined,
          caseNumber: typeof rawPrison.caseNumber === 'string' ? rawPrison.caseNumber : undefined,
          defensePlea:
            rawPrison.defensePlea === 'guilty' ||
            rawPrison.defensePlea === 'not_guilty' ||
            rawPrison.defensePlea === 'refuse_testimony'
              ? rawPrison.defensePlea
              : undefined,
          emotionalStance:
            rawPrison.emotionalStance === 'remorseful' ||
            rawPrison.emotionalStance === 'crying' ||
            rawPrison.emotionalStance === 'sad' ||
            rawPrison.emotionalStance === 'cold'
              ? rawPrison.emotionalStance
              : undefined,
          voluntarySurrender: Boolean(rawPrison.voluntarySurrender),
          wasFirstOffender:
            typeof rawPrison.wasFirstOffender === 'boolean' ? rawPrison.wasFirstOffender : undefined,
          severity:
            rawPrison.severity && validSeverities.has(rawPrison.severity)
              ? rawPrison.severity
              : undefined,
          appeal: normalizedAppeal,
        }
      : null;

  const rawPretrial = rawLegal?.pretrialDetention;
  const normalizedPretrial: PretrialDetention | null =
    rawPretrial &&
    typeof rawPretrial === 'object' &&
    typeof rawPretrial.remainingMinutes === 'number' &&
    rawPretrial.remainingMinutes > 0
      ? {
          reason: typeof rawPretrial.reason === 'string' ? rawPretrial.reason : 'Zatrzymanie w areszcie śledczym',
          startedDate: typeof rawPretrial.startedDate === 'string' ? rawPretrial.startedDate : safeDate,
          totalMinutes: Math.max(4320, Math.round(rawPretrial.totalMinutes || rawPretrial.remainingMinutes)),
          remainingMinutes: Math.max(0, Math.round(rawPretrial.remainingMinutes)),
          baseVerdictDays: Math.max(5, Math.round(rawPretrial.baseVerdictDays || 14)),
          baseVerdictFine: Math.max(0, Math.round(rawPretrial.baseVerdictFine || 2000)),
          lawyerHired: Boolean(rawPretrial.lawyerHired),
          lawyerFee: Math.max(800, Math.round(rawPretrial.lawyerFee || 2500)),
          smugglingBaronId:
            rawPretrial.smugglingBaronId === 'el_toro' ||
            rawPretrial.smugglingBaronId === 'korsarz' ||
            rawPretrial.smugglingBaronId === 'waz' ||
            rawPretrial.smugglingBaronId === 'szejk'
              ? rawPretrial.smugglingBaronId
              : undefined,
          smugglingBaronAlias:
            typeof rawPretrial.smugglingBaronAlias === 'string'
              ? rawPretrial.smugglingBaronAlias
              : undefined,
          smugglingCargoKg:
            typeof rawPretrial.smugglingCargoKg === 'number' &&
            Number.isFinite(rawPretrial.smugglingCargoKg)
              ? Math.max(10, Math.round(rawPretrial.smugglingCargoKg))
              : undefined,
          cooperatedWithPolice: Boolean(rawPretrial.cooperatedWithPolice),
        }
      : null;

  const validVerdictStatuses = new Set<VerdictTabStatus>(['new', 'in_progress', 'completed']);
  const validOutcomes = new Set(['conviction', 'dismissed', 'acquitted', 'fine_only', 'suspended', 'parole']);
  const validPleas = new Set<CourtDefensePlea>(['guilty', 'not_guilty', 'refuse_testimony']);
  const validStances = new Set<CourtEmotionalStance>(['remorseful', 'crying', 'sad', 'cold']);

  const normalizedVerdicts: LegalVerdictRecord[] = Array.isArray(rawLegal?.verdicts)
    ? rawLegal.verdicts
        .filter((v): v is LegalVerdictRecord => Boolean(v && typeof v.id === 'string' && typeof v.reason === 'string'))
        .map((v) => {
          const outcomeType =
            typeof v.outcomeType === 'string' && validOutcomes.has(v.outcomeType)
              ? v.outcomeType
              : v.isConviction === false
                ? 'dismissed'
                : 'conviction';
          return {
            id: v.id,
            caseNumber: typeof v.caseNumber === 'string' ? v.caseNumber : `II K 101/${safeDate.slice(2, 4)}`,
            reason: v.reason,
            courtName: typeof v.courtName === 'string' ? v.courtName : 'Sąd Rejonowy — Wydział Karny',
            issuedDate: typeof v.issuedDate === 'string' ? v.issuedDate : safeDate,
            completedDate: typeof v.completedDate === 'string' ? v.completedDate : undefined,
            prisonDays: Math.max(0, Math.round(Number(v.prisonDays) || 0)),
            fineAmount:
              typeof v.fineAmount === 'number' && Number.isFinite(v.fineAmount) && v.fineAmount > 0
                ? Math.round(v.fineAmount)
                : undefined,
            status: validVerdictStatuses.has(v.status)
              ? v.status
              : normalizedPrison
                ? 'in_progress'
                : 'completed',
            isConviction:
              typeof v.isConviction === 'boolean'
                ? v.isConviction
                : outcomeType === 'conviction' || outcomeType === 'suspended' || outcomeType === 'parole',
            outcomeType,
            defensePlea:
              v.defensePlea && validPleas.has(v.defensePlea) ? v.defensePlea : undefined,
            emotionalStance:
              v.emotionalStance && validStances.has(v.emotionalStance)
                ? v.emotionalStance
                : undefined,
            probationDays:
              typeof v.probationDays === 'number' && Number.isFinite(v.probationDays) && v.probationDays > 0
                ? Math.round(v.probationDays)
                : undefined,
            probationLabel: typeof v.probationLabel === 'string' ? v.probationLabel : undefined,
            suspendedId: typeof v.suspendedId === 'string' ? v.suspendedId : undefined,
            revoked: Boolean(v.revoked),
            appealNote: typeof v.appealNote === 'string' ? v.appealNote : undefined,
          };
        })
    : [
        ...(normalizedPrison
          ? [
              {
                id: 'vrd_legacy_active',
                caseNumber: `II K 104/${(normalizedPrison.startedDate || safeDate).slice(2, 4)}`,
                reason: normalizedPrison.reason,
                courtName: 'Sąd Rejonowy — Wydział Karny',
                issuedDate: normalizedPrison.startedDate || safeDate,
                prisonDays: Math.max(1, Math.round(normalizedPrison.totalMinutes / 1440)),
                fineAmount: normalizedPrison.postReleaseFineAmount,
                status: 'in_progress' as const,
                isConviction: true,
                outcomeType: 'conviction' as const,
              },
            ]
          : []),
        ...((raw.jailMonthsServed || 0) > 0
          ? [
              {
                id: 'vrd_legacy_served',
                caseNumber: `II K 089/${safeDate.slice(2, 4)}`,
                reason: 'Prawomocny wyrok pozbawienia wolności (odbyty)',
                courtName: 'Sąd Rejonowy — Wydział Karny',
                issuedDate: typeof raw.lastJailReleaseDate === 'string' ? raw.lastJailReleaseDate : safeDate,
                completedDate: typeof raw.lastJailReleaseDate === 'string' ? raw.lastJailReleaseDate : safeDate,
                prisonDays: Math.max(15, Math.round((raw.jailMonthsServed || 1) * 30)),
                status: 'completed' as const,
                isConviction: true,
                outcomeType: 'conviction' as const,
              },
            ]
          : []),
      ];

  const normalizedCourtCases: CourtCaseRecord[] = Array.isArray(rawLegal?.pendingCourtCases)
    ? rawLegal.pendingCourtCases
        .filter((c): c is CourtCaseRecord => Boolean(c && typeof c.id === 'string' && Array.isArray(c.charges)))
        .map((c) => ({
          id: c.id,
          caseNumber: typeof c.caseNumber === 'string' ? c.caseNumber : `II K 402/${safeDate.slice(2, 4)}`,
          charges: c.charges.filter((ch): ch is string => typeof ch === 'string' && ch.length > 0),
          summary: typeof c.summary === 'string' ? c.summary : 'Postępowanie karne w Sądzie Rejonowym.',
          evidenceItems: Array.isArray(c.evidenceItems)
            ? c.evidenceItems.filter((e): e is string => typeof e === 'string')
            : ['Protokół zatrzymania policji'],
          evidenceStrength: c.evidenceStrength === 'weak' ? 'weak' : 'strong',
          severity: validSeverities.has(c.severity) ? c.severity : 'car_theft',
          filedDate: typeof c.filedDate === 'string' ? c.filedDate : safeDate,
          basePrisonDays: Math.max(5, Math.round(Number(c.basePrisonDays) || 14)),
          baseFineAmount: Math.max(1000, Math.round(Number(c.baseFineAmount) || 3000)),
          lawyerHired: Boolean(c.lawyerHired),
          voluntarySurrender: Boolean(c.voluntarySurrender),
          pleaDealBonusPct:
            typeof c.pleaDealBonusPct === 'number' && Number.isFinite(c.pleaDealBonusPct)
              ? Math.max(0, Math.min(100, Math.round(c.pleaDealBonusPct)))
              : c.voluntarySurrender
                ? 35
                : undefined,
          status: c.status === 'under_review' ? 'under_review' : 'awaiting_plea',
          selectedPlea:
            c.selectedPlea && validPleas.has(c.selectedPlea) ? c.selectedPlea : undefined,
          selectedStance:
            c.selectedStance && validStances.has(c.selectedStance) ? c.selectedStance : undefined,
          reviewTotalMinutes:
            typeof c.reviewTotalMinutes === 'number' && Number.isFinite(c.reviewTotalMinutes)
              ? Math.max(1440, Math.round(c.reviewTotalMinutes))
              : undefined,
          reviewRemainingMinutes:
            typeof c.reviewRemainingMinutes === 'number' && Number.isFinite(c.reviewRemainingMinutes)
              ? Math.max(0, Math.round(c.reviewRemainingMinutes))
              : undefined,
          isFirstDuiNoPrison: Boolean(c.isFirstDuiNoPrison),
          duiPromile:
            typeof c.duiPromile === 'number' && Number.isFinite(c.duiPromile)
              ? Math.max(0, Math.round(c.duiPromile * 100) / 100)
              : undefined,
          duiBanMonths:
            typeof c.duiBanMonths === 'number' && Number.isFinite(c.duiBanMonths)
              ? Math.max(0, Math.round(c.duiBanMonths))
              : undefined,
          duiCarLabel: typeof c.duiCarLabel === 'string' ? c.duiCarLabel : undefined,
          duiEquivalentValueFine:
            typeof c.duiEquivalentValueFine === 'number' && Number.isFinite(c.duiEquivalentValueFine)
              ? Math.max(0, Math.round(c.duiEquivalentValueFine))
              : undefined,
          duiOffenseLabel: typeof c.duiOffenseLabel === 'string' ? c.duiOffenseLabel : undefined,
        }))
    : [];

  const normalizedSuspended: SuspendedSentenceRecord[] = Array.isArray(rawLegal?.suspendedSentences)
    ? rawLegal.suspendedSentences
        .filter(
          (s): s is SuspendedSentenceRecord =>
            Boolean(s && typeof s.id === 'string' && typeof s.probationRemainingMinutes === 'number' && s.probationRemainingMinutes > 0)
        )
        .map((s) => ({
          id: s.id,
          verdictId: typeof s.verdictId === 'string' ? s.verdictId : s.id,
          caseNumber: typeof s.caseNumber === 'string' ? s.caseNumber : `II K 310/${safeDate.slice(2, 4)}`,
          reason: typeof s.reason === 'string' ? s.reason : 'Wyrok pozbawienia wolności w zawieszeniu',
          prisonDaysToServe: Math.max(15, Math.round(Number(s.prisonDaysToServe) || 90)),
          suspendedMonthsLabel:
            typeof s.suspendedMonthsLabel === 'string'
              ? s.suspendedMonthsLabel
              : '6 miesięcy pozbawienia wolności w zawieszeniu na 2 lata próby',
          probationTotalMinutes: Math.max(1440, Math.round(Number(s.probationTotalMinutes) || 365 * 1440)),
          probationRemainingMinutes: Math.max(1, Math.round(Number(s.probationRemainingMinutes))),
          startedDate: typeof s.startedDate === 'string' ? s.startedDate : safeDate,
          fineAmount:
            typeof s.fineAmount === 'number' && Number.isFinite(s.fineAmount) && s.fineAmount > 0
              ? Math.round(s.fineAmount)
              : undefined,
        }))
    : [];

  const rawWarrant = rawLegal?.activeHomeSearchWarrant;
  const validSeizedCategories = new Set<HomeSearchSeizedItem['category']>([
    'relay_suitcase',
    'militaria_gear',
    'stolen_parts',
    'stolen_car',
    'under_bed_cash',
  ]);
  const normalizedHomeSearchWarrant: HomeSearchWarrantRecord | null =
    rawWarrant && typeof rawWarrant === 'object' && typeof rawWarrant.id === 'string'
      ? {
          id: rawWarrant.id,
          warrantNumber:
            typeof rawWarrant.warrantNumber === 'string'
              ? rawWarrant.warrantNumber
              : `II Kp 401/${safeDate.slice(2, 4)}`,
          courtName:
            typeof rawWarrant.courtName === 'string'
              ? rawWarrant.courtName
              : 'Sąd Rejonowy — Wydział Karny',
          issuedDate:
            typeof rawWarrant.issuedDate === 'string' ? rawWarrant.issuedDate : safeDate,
          crimeLabel:
            typeof rawWarrant.crimeLabel === 'string'
              ? rawWarrant.crimeLabel
              : 'Podejrzenie kradzieży mienia',
          severity:
            rawWarrant.severity === 'homicide'
              ? 'homicide'
              : rawWarrant.severity === 'car_theft'
                ? 'car_theft'
                : 'break_in',
          estimatedFine: Math.max(500, Math.round(Number(rawWarrant.estimatedFine) || 2000)),
          estimatedPrisonDays: Math.max(5, Math.round(Number(rawWarrant.estimatedPrisonDays) || 14)),
          triggerBasis:
            rawWarrant.triggerBasis === 'recent_similar_conviction' ||
            rawWarrant.triggerBasis === 'both'
              ? rawWarrant.triggerBasis
              : 'high_suspicion',
          triggerReasons: Array.isArray(rawWarrant.triggerReasons)
            ? rawWarrant.triggerReasons.filter((r): r is string => typeof r === 'string')
            : ['Wysokie podejrzenie udziału w przestępstwie przeciwko mieniu'],
          phase: rawWarrant.phase === 'completed' ? 'completed' : 'warrant_presented',
          roomsChecked: Array.isArray(rawWarrant.roomsChecked)
            ? rawWarrant.roomsChecked.filter((r): r is string => typeof r === 'string')
            : undefined,
          seizedItems: Array.isArray(rawWarrant.seizedItems)
            ? rawWarrant.seizedItems
                .filter(
                  (it): it is HomeSearchSeizedItem =>
                    Boolean(it && typeof it.id === 'string' && typeof it.label === 'string')
                )
                .map((it) => ({
                  id: it.id,
                  category: validSeizedCategories.has(it.category) ? it.category : 'militaria_gear',
                  label: it.label,
                  locationFound:
                    typeof it.locationFound === 'string' ? it.locationFound : 'Mieszkanie',
                  evidenceWeight: it.evidenceWeight === 'high' ? 'high' : 'medium',
                  estimatedValue:
                    typeof it.estimatedValue === 'number' && Number.isFinite(it.estimatedValue)
                      ? Math.round(it.estimatedValue)
                      : undefined,
                }))
            : undefined,
          foundEvidence:
            typeof rawWarrant.foundEvidence === 'boolean' ? rawWarrant.foundEvidence : undefined,
          hideoutRemainedSafe:
            typeof rawWarrant.hideoutRemainedSafe === 'boolean'
              ? rawWarrant.hideoutRemainedSafe
              : undefined,
          resultingCaseNumber:
            typeof rawWarrant.resultingCaseNumber === 'string'
              ? rawWarrant.resultingCaseNumber
              : undefined,
          outcomeSummary:
            typeof rawWarrant.outcomeSummary === 'string'
              ? rawWarrant.outcomeSummary
              : undefined,
        }
      : null;

  const wantedByPolice = Boolean(rawLegal?.wantedByPolice);
  const hasUnpaidFines = normalizedFines.some((f) => !f.paid);
  const hasOverdueUnpaidFines = normalizedFines.some(
    (f) => !f.paid && typeof f.dueDate === 'string' && safeDate > f.dueDate
  );
  const derivedLegalStatus: LegalStatus =
    normalizedPrison || normalizedPretrial
      ? 'SKAZANY'
      : wantedByPolice || hasOverdueUnpaidFines
        ? 'POSZUKIWANY'
        : normalizedInvestigation ||
            normalizedCourtCases.length > 0 ||
            Boolean(normalizedHomeSearchWarrant && normalizedHomeSearchWarrant.phase === 'warrant_presented')
          ? 'PODEJRZANY'
          : hasUnpaidFines
            ? 'GRZYWNA_DO_ZAPLATY'
            : 'NIEPOSZUKIWANY';

  const normalizedLegal: LegalState = {
    status: derivedLegalStatus,
    wantedByPolice,
    wantedReason: typeof rawLegal?.wantedReason === 'string' ? rawLegal.wantedReason : null,
    wantedSeverity:
      rawLegal?.wantedSeverity === 'car_theft' ||
      rawLegal?.wantedSeverity === 'break_in' ||
      rawLegal?.wantedSeverity === 'homicide'
        ? rawLegal.wantedSeverity
        : null,
    wantedEstimatedFine: Math.max(0, Math.round(Number(rawLegal?.wantedEstimatedFine) || 0)),
    wantedEstimatedPrisonDays: Math.max(0, Math.round(Number(rawLegal?.wantedEstimatedPrisonDays) || 0)),
    activeInvestigation: normalizedInvestigation,
    activeHomeSearchWarrant: normalizedHomeSearchWarrant,
    lastHomeSearchWarrantDate:
      typeof rawLegal?.lastHomeSearchWarrantDate === 'string'
        ? rawLegal.lastHomeSearchWarrantDate
        : null,
    homeSearchHistoryCount:
      typeof rawLegal?.homeSearchHistoryCount === 'number' &&
      Number.isFinite(rawLegal.homeSearchHistoryCount)
        ? Math.max(0, Math.floor(rawLegal.homeSearchHistoryCount))
        : 0,
    pretrialDetention: normalizedPretrial,
    courtFines: normalizedFines,
    prisonSentence: normalizedPrison,
    verdicts: normalizedVerdicts,
    pendingCourtCases: normalizedCourtCases,
    suspendedSentences: normalizedSuspended,
    drivingBan: (() => {
      const rb = rawLegal?.drivingBan as Partial<DrivingBanRecord> | null | undefined;
      if (!rb || typeof rb !== 'object') return null;
      const lifetime = Boolean(rb.lifetime);
      const untilDate = !lifetime && typeof rb.untilDate === 'string' ? rb.untilDate : null;
      const stillActive = Boolean(rb.active) && (lifetime || !untilDate || safeDate < untilDate);
      return {
        active: stillActive,
        issuedDate: typeof rb.issuedDate === 'string' ? rb.issuedDate : safeDate,
        untilDate,
        lifetime,
        months:
          typeof rb.months === 'number' && Number.isFinite(rb.months)
            ? Math.max(1, Math.round(rb.months))
            : 12,
        reason:
          typeof rb.reason === 'string'
            ? rb.reason
            : 'Sądowy zakaz prowadzenia wszelkich pojazdów mechanicznych',
        caseNumber:
          typeof rb.caseNumber === 'string' ? rb.caseNumber : `II K 178/${safeDate.slice(2, 4)}`,
        promile:
          typeof rb.promile === 'number' && Number.isFinite(rb.promile)
            ? Math.max(0, Math.round(rb.promile * 100) / 100)
            : undefined,
      };
    })(),
    duiArrestsCount:
      typeof rawLegal?.duiArrestsCount === 'number' && Number.isFinite(rawLegal.duiArrestsCount)
        ? Math.max(0, Math.floor(rawLegal.duiArrestsCount))
        : 0,
    speedingRecidivismDates: Array.isArray(rawLegal?.speedingRecidivismDates)
      ? rawLegal.speedingRecidivismDates.filter((d): d is string => typeof d === 'string' && d.length >= 10).slice(0, 40)
      : [],
    licenseSuspensionUntilDate:
      typeof rawLegal?.licenseSuspensionUntilDate === 'string' && rawLegal.licenseSuspensionUntilDate > safeDate
        ? rawLegal.licenseSuspensionUntilDate
        : null,
    licenseSuspensionReason:
      typeof rawLegal?.licenseSuspensionUntilDate === 'string' &&
      rawLegal.licenseSuspensionUntilDate > safeDate &&
      typeof rawLegal?.licenseSuspensionReason === 'string'
        ? rawLegal.licenseSuspensionReason
        : null,
    lastLegalNotice:
      rawLegal?.lastLegalNotice &&
      typeof rawLegal.lastLegalNotice.text === 'string' &&
      !rawLegal.lastLegalNotice.text.includes('Sądowy zakaz prowadzenia i sprawa w mSĄD zostały anulowane')
        ? rawLegal.lastLegalNotice
        : null,
    pendingPoliceRobberyReports: Array.isArray(rawLegal?.pendingPoliceRobberyReports)
      ? rawLegal.pendingPoliceRobberyReports
          .filter(
            (r) =>
              r &&
              typeof r.id === 'string' &&
              typeof r.remainingMinutes === 'number' &&
              Number.isFinite(r.remainingMinutes) &&
              r.remainingMinutes > 0
          )
          .slice(0, 12)
      : [],
    pendingSpeedCameraTickets: Array.isArray(rawLegal?.pendingSpeedCameraTickets)
      ? rawLegal.pendingSpeedCameraTickets
          .filter(
            (t) =>
              t &&
              typeof t.id === 'string' &&
              typeof t.deliverOnDate === 'string' &&
              typeof t.speedKmh === 'number' &&
              typeof t.limitKmh === 'number'
          )
          .map((t) => ({
            id: t.id,
            cameraId: typeof t.cameraId === 'string' ? t.cameraId : 'cam_unknown',
            locationLabel: typeof t.locationLabel === 'string' ? t.locationLabel : 'Fotoradar CANARD',
            capturedDate: typeof t.capturedDate === 'string' ? t.capturedDate : safeDate,
            capturedTimeLabel: typeof t.capturedTimeLabel === 'string' ? t.capturedTimeLabel : '12:00',
            deliverOnDate: t.deliverOnDate,
            willArrive: typeof t.willArrive === 'boolean' ? t.willArrive : true,
            speedKmh: Math.max(20, Math.round(t.speedKmh)),
            limitKmh: Math.max(20, Math.round(t.limitKmh)),
            inBuiltUpArea: typeof t.inBuiltUpArea === 'boolean' ? t.inBuiltUpArea : t.limitKmh <= 60,
            carLabel: typeof t.carLabel === 'string' ? t.carLabel : 'Pojazd osobowy',
            plateNumber: typeof t.plateNumber === 'string' ? t.plateNumber : '',
            finePLN: Math.max(50, Math.round(Number(t.finePLN) || 100)),
            penaltyPoints: Math.max(1, Math.round(Number(t.penaltyPoints) || 1)),
          }))
          .slice(0, 40)
      : [],
    pendingRoadOffenses: Array.isArray(rawLegal?.pendingRoadOffenses)
      ? rawLegal.pendingRoadOffenses
          .filter(
            (o) =>
              o &&
              typeof o.id === 'string' &&
              typeof o.code === 'string' &&
              typeof o.label === 'string'
          )
          .slice(0, 12)
      : [],
  };

  const validPropertyIds = new Set<string>(PROPERTIES_CATALOG.map((p) => p.id));
  const rawRE = raw.realEstate as Partial<RealEstateState> | undefined;
  const safePropId: PropertyId =
    rawRE?.propertyId && validPropertyIds.has(rawRE.propertyId)
      ? (rawRE.propertyId as PropertyId)
      : DEFAULT_PROPERTY_ID;
  const normalizedOwnedProps: PropertyId[] = Array.isArray(rawRE?.ownedPropertyIds)
    ? Array.from(
        new Set(
          rawRE.ownedPropertyIds.filter(
            (id): id is PropertyId => typeof id === 'string' && validPropertyIds.has(id)
          )
        )
      )
    : [];
  const normalizedRealEstate: RealEstateState = {
    propertyId: safePropId,
    mode:
      rawRE?.mode === 'owned' && normalizedOwnedProps.includes(safePropId)
        ? 'owned'
        : 'rent',
    ownedPropertyIds: normalizedOwnedProps,
    evictionWarnings:
      typeof rawRE?.evictionWarnings === 'number' && rawRE.evictionWarnings > 0
        ? Math.round(rawRE.evictionWarnings)
        : 0,
    extraGarageSlots:
      typeof rawRE?.extraGarageSlots === 'number' && rawRE.extraGarageSlots > 0
        ? Math.round(rawRE.extraGarageSlots)
        : 0,
  };

  const mappedRawCars = needsCarWipe
    ? []
    : Array.isArray(raw.ownedCars)
      ? raw.ownedCars.map((c) => {
          const isPerf = c.config?.package === 'performance' || c.config?.package === 'sport';
          const computedAc = calculateMonthlyAcPremium(c.currentValue || c.purchasePrice || 15000, c.year || 2015, isPerf);
          const acPaidUntilDate =
            typeof c.acPaidUntilDate === 'string' && c.acPaidUntilDate.length >= 10
              ? c.acPaidUntilDate
              : c.isStolenUnregistered
                ? undefined
                : addDaysISO(safeDate, 30);
          const acPolicyActive =
            typeof c.acPolicyActive === 'boolean'
              ? c.acPolicyActive && (!acPaidUntilDate || safeDate <= acPaidUntilDate)
              : !c.isStolenUnregistered;
          const ocPaidUntilDate =
            typeof c.ocPaidUntilDate === 'string' && c.ocPaidUntilDate.length >= 10
              ? c.ocPaidUntilDate
              : acPaidUntilDate;
          const ocPolicyActive =
            typeof c.ocPolicyActive === 'boolean'
              ? c.ocPolicyActive && (!ocPaidUntilDate || safeDate <= ocPaidUntilDate)
              : acPolicyActive;
          const inspectionValidUntilDate =
            typeof c.inspectionValidUntilDate === 'string' && c.inspectionValidUntilDate.length >= 10
              ? c.inspectionValidUntilDate
              : c.isStolenUnregistered
                ? undefined
                : addDaysISO(safeDate, 180);
          return {
            ...c,
            fuelPct:
              typeof c.fuelPct === 'number' && Number.isFinite(c.fuelPct)
                ? Math.max(0, Math.min(100, Math.round(c.fuelPct * 10) / 10))
                : 100,
            fuelQuality: (c.fuelQuality === 'premium' ? 'premium' : 'standard') as 'standard' | 'premium',
            techPct:
              typeof c.techPct === 'number' && Number.isFinite(c.techPct)
                ? Math.max(10, Math.min(100, Math.round(c.techPct * 10) / 10))
                : 96,
            cleanlinessPct:
              typeof c.cleanlinessPct === 'number' && Number.isFinite(c.cleanlinessPct)
                ? Math.max(0, Math.min(100, Math.round(c.cleanlinessPct * 10) / 10))
                : 100,
            doorsCount:
              typeof c.doorsCount === 'number' && Number.isFinite(c.doorsCount)
                ? Math.max(2, Math.min(6, Math.round(c.doorsCount)))
                : undefined,
            seatsCount:
              typeof c.seatsCount === 'number' && Number.isFinite(c.seatsCount)
                ? Math.max(1, Math.min(9, Math.round(c.seatsCount)))
                : undefined,
            isStolenUnregistered: Boolean(c.isStolenUnregistered),
            stolenCarSearched: Boolean(c.stolenCarSearched),
            stolenSearchSummary:
              typeof c.stolenSearchSummary === 'string' ? c.stolenSearchSummary : undefined,
            stolenSearchCashFound:
              typeof c.stolenSearchCashFound === 'number' && Number.isFinite(c.stolenSearchCashFound)
                ? Math.max(0, Math.round(c.stolenSearchCashFound * 100) / 100)
                : undefined,
            stolenSearchHasDocs: Boolean(c.stolenSearchHasDocs),
            ocPolicyActive,
            ocPaidUntilDate,
            inspectionValidUntilDate,
            acPolicyActive,
            acPaidUntilDate,
            acMonthlyPremium:
              typeof c.acMonthlyPremium === 'number' && Number.isFinite(c.acMonthlyPremium) && c.acMonthlyPremium > 0
                ? Math.round(c.acMonthlyPremium)
                : computedAc,
            acAutoRenew: typeof c.acAutoRenew === 'boolean' ? c.acAutoRenew : !c.isStolenUnregistered,
            acTier: (
              c.acTier === 'comfort_plus' || c.acTier === 'vip_all_risk'
                ? c.acTier
                : 'standard'
            ) as 'standard' | 'comfort_plus' | 'vip_all_risk',
            financingType: (
              c.financingType === 'leasing' || c.financingType === 'credit'
                ? c.financingType
                : c.linkedLoanId
                  ? 'credit'
                  : 'cash'
            ) as 'cash' | 'credit' | 'leasing',
            creditDownPaymentPct:
              typeof c.creditDownPaymentPct === 'number' && Number.isFinite(c.creditDownPaymentPct)
                ? Math.max(5, Math.min(80, Math.round(c.creditDownPaymentPct)))
                : undefined,
            creditApr:
              typeof c.creditApr === 'number' && Number.isFinite(c.creditApr)
                ? Math.max(1, Math.min(50, Math.round(c.creditApr * 10) / 10))
                : undefined,
            leasingInterestPct:
              typeof c.leasingInterestPct === 'number' && Number.isFinite(c.leasingInterestPct)
                ? Math.max(1, Math.min(30, Math.round(c.leasingInterestPct * 10) / 10))
                : undefined,
            leasingMissedPayments:
              typeof c.leasingMissedPayments === 'number' && Number.isFinite(c.leasingMissedPayments)
                ? Math.max(0, Math.round(c.leasingMissedPayments))
                : 0,
            leasingPenaltyAccrued:
              typeof c.leasingPenaltyAccrued === 'number' && Number.isFinite(c.leasingPenaltyAccrued)
                ? Math.max(0, Math.round(c.leasingPenaltyAccrued * 100) / 100)
                : 0,
            immobilizedForNonPayment: Boolean(c.immobilizedForNonPayment),
            immobilizedReason: typeof c.immobilizedReason === 'string' ? c.immobilizedReason : undefined,
            repossessedByLessor: Boolean(c.repossessedByLessor),
            repossessedDate: typeof c.repossessedDate === 'string' ? c.repossessedDate : undefined,
            hasReplacementCar: Boolean(c.hasReplacementCar),
            confiscatedByPolice: Boolean(c.confiscatedByPolice),
            confiscatedDate: typeof c.confiscatedDate === 'string' ? c.confiscatedDate : undefined,
            confiscatedReason: typeof c.confiscatedReason === 'string' ? c.confiscatedReason : undefined,
            confiscatedPromile:
              typeof c.confiscatedPromile === 'number' && Number.isFinite(c.confiscatedPromile)
                ? Math.max(0, Math.round(c.confiscatedPromile * 100) / 100)
                : undefined,
            stashedCash:
              typeof c.stashedCash === 'number' && Number.isFinite(c.stashedCash)
                ? Math.max(0, Math.min(100000, Math.round(c.stashedCash * 100) / 100))
                : 0,
            vehicleStatus: (c.vehicleStatus === 'skradziony' ? 'skradziony' : 'active') as 'active' | 'skradziony',
            stolenDate: typeof c.stolenDate === 'string' ? c.stolenDate : undefined,
            stolenTimeMinutes:
              typeof c.stolenTimeMinutes === 'number' && Number.isFinite(c.stolenTimeMinutes)
                ? normalizeTimeMinutes(c.stolenTimeMinutes)
                : undefined,
            stolenLocation: typeof c.stolenLocation === 'string' ? c.stolenLocation : undefined,
            stolenReportedDate: typeof c.stolenReportedDate === 'string' ? c.stolenReportedDate : undefined,
            trunkItems: Array.isArray(c.trunkItems)
              ? c.trunkItems
                  .filter(
                    (it): it is BackpackItemStack =>
                      Boolean(
                        it &&
                          typeof it.itemId === 'string' &&
                          getZabkaItemById(it.itemId) &&
                          typeof it.quantity === 'number' &&
                          it.quantity > 0
                      )
                  )
                  .map((it) => ({
                    itemId: it.itemId,
                    quantity: Math.max(1, Math.floor(it.quantity)),
                    ...(typeof it.packUnitsLeft === 'number' ? { packUnitsLeft: Math.max(1, Math.floor(it.packUnitsLeft)) } : {}),
                    ...(it.purchasedPaymentMethod === 'cash' || it.purchasedPaymentMethod === 'bank'
                      ? { purchasedPaymentMethod: it.purchasedPaymentMethod }
                      : {}),
                  }))
              : [],
            hasAlarm:
              typeof c.hasAlarm === 'boolean'
                ? c.hasAlarm
                : Boolean(c.currentValue >= 35000 || c.year >= 2014),
            alarmArmed: typeof c.alarmArmed === 'boolean' ? c.alarmArmed : Boolean(c.keyProfile?.isLocked),
            hasImmobilizer:
              typeof c.hasImmobilizer === 'boolean'
                ? c.hasImmobilizer
                : Boolean(c.currentValue >= 8000 || c.year >= 2002),
            parkedAtZoneLabel: typeof c.parkedAtZoneLabel === 'string' ? c.parkedAtZoneLabel : undefined,
            parkedHasCctv: typeof c.parkedHasCctv === 'boolean' ? c.parkedHasCctv : undefined,
            parkedWellLit: typeof c.parkedWellLit === 'boolean' ? c.parkedWellLit : undefined,
            parkedPedestrianTraffic:
              c.parkedPedestrianTraffic === 'low' ||
              c.parkedPedestrianTraffic === 'medium' ||
              c.parkedPedestrianTraffic === 'high'
                ? c.parkedPedestrianTraffic
                : undefined,
            parkedSinceDate: typeof c.parkedSinceDate === 'string' ? c.parkedSinceDate : undefined,
            parkedSinceTotalMinutes:
              typeof c.parkedSinceTotalMinutes === 'number' && Number.isFinite(c.parkedSinceTotalMinutes)
                ? Math.max(0, Math.round(c.parkedSinceTotalMinutes))
                : undefined,
            parkedPos:
              c.parkedPos &&
              typeof c.parkedPos.x === 'number' &&
              Number.isFinite(c.parkedPos.x) &&
              typeof c.parkedPos.y === 'number' &&
              Number.isFinite(c.parkedPos.y)
                ? {
                    x: c.parkedPos.x,
                    y: c.parkedPos.y,
                    angle: typeof c.parkedPos.angle === 'number' && Number.isFinite(c.parkedPos.angle) ? c.parkedPos.angle : 0,
                    locationId: typeof c.parkedPos.locationId === 'string' ? c.parkedPos.locationId : undefined,
                  }
                : c.parkedPos === null
                  ? null
                  : undefined,
            keyStoredAtHome: Boolean(c.keyStoredAtHome),
          };
        }).map((c) => ensureCarKeyProfile(c))
      : [];

  const rawOwnedCars: OwnedCar[] = mappedRawCars.filter((c) => c.id !== 'car_rs5_kacper_1');

  const rawTruckSelectedValid =
    typeof raw.selectedCarId === 'string' &&
    raw.selectedCarId.startsWith('truck_key_') &&
    Array.isArray((raw.trucking as { ownedTrucks?: Array<{ uid?: string; assignedDriverId?: string | null }> } | undefined)?.ownedTrucks) &&
    Boolean(
      (raw.trucking as { ownedTrucks: Array<{ uid?: string; assignedDriverId?: string | null }> }).ownedTrucks.some(
        (tr) => tr && `truck_key_${tr.uid}` === raw.selectedCarId && !tr.assignedDriverId
      )
    );

  const normalizedSelectedCarId =
    rawTruckSelectedValid
      ? (raw.selectedCarId as string)
      : typeof raw.selectedCarId === 'string' &&
          rawOwnedCars.some(
            (c) =>
              c.id === raw.selectedCarId &&
              !c.confiscatedByPolice &&
              !c.repossessedByLessor &&
              c.vehicleStatus !== 'skradziony'
          )
        ? raw.selectedCarId
      : rawOwnedCars.find(
          (c) =>
            !c.confiscatedByPolice &&
            !c.repossessedByLessor &&
            !c.immobilizedForNonPayment &&
            c.vehicleStatus !== 'skradziony'
        )?.id ??
        rawOwnedCars.find(
          (c) => !c.confiscatedByPolice && !c.repossessedByLessor && c.vehicleStatus !== 'skradziony'
        )?.id ??
        null;

  const rawParkedPos = raw.parkedVehiclePos as Partial<LiveVehiclePosition> | null | undefined;
  const normalizedParkedPos: LiveVehiclePosition | null =
    rawParkedPos &&
    typeof rawParkedPos.x === 'number' &&
    Number.isFinite(rawParkedPos.x) &&
    typeof rawParkedPos.y === 'number' &&
    Number.isFinite(rawParkedPos.y)
      ? {
          x: rawParkedPos.x,
          y: rawParkedPos.y,
          angle: typeof rawParkedPos.angle === 'number' && Number.isFinite(rawParkedPos.angle) ? rawParkedPos.angle : 0,
          locationId: typeof rawParkedPos.locationId === 'string' ? rawParkedPos.locationId : undefined,
        }
      : null;

  const normalizedIntox =
    typeof raw.intoxicationLevel === 'number' && Number.isFinite(raw.intoxicationLevel)
      ? Math.max(0, Math.min(100, Math.round(raw.intoxicationLevel)))
      : 0;

  const normalizedRest =
    typeof raw.restLevel === 'number' && Number.isFinite(raw.restLevel)
      ? Math.max(0, Math.min(100, Math.round(raw.restLevel * 10) / 10))
      : 92;

  const normalizedAnxiety =
    typeof raw.anxietyLevel === 'number' && Number.isFinite(raw.anxietyLevel)
      ? Math.max(0, Math.min(100, Math.round(raw.anxietyLevel * 10) / 10))
      : 0;

  const normalizedLastWorkedShiftDate =
    typeof raw.lastWorkedShiftDate === 'string' && raw.lastWorkedShiftDate.length >= 10
      ? raw.lastWorkedShiftDate
      : null;

  const normalizedAccruedWorkPayNet =
    typeof raw.accruedWorkPayNet === 'number' && Number.isFinite(raw.accruedWorkPayNet)
      ? Math.max(0, Math.round(raw.accruedWorkPayNet * 100) / 100)
      : 0;

  const normalizedAccruedWorkShiftsCount =
    typeof raw.accruedWorkShiftsCount === 'number' && Number.isFinite(raw.accruedWorkShiftsCount)
      ? Math.max(0, Math.floor(raw.accruedWorkShiftsCount))
      : 0;

  const normalizedAccruedWorkJobId =
    typeof raw.accruedWorkJobId === 'string' && raw.accruedWorkJobId.length > 0
      ? raw.accruedWorkJobId
      : null;

  const normalizedLastSalaryPaidMonth =
    typeof raw.lastSalaryPaidMonth === 'string' && raw.lastSalaryPaidMonth.length >= 7
      ? raw.lastSalaryPaidMonth.slice(0, 7)
      : null;

  const rawInvItems = raw.inventory as Partial<SaveGame['inventory']> | undefined;
  const legacyInventory = {
    energol:
      typeof rawInvItems?.energol === 'number' && Number.isFinite(rawInvItems.energol)
        ? Math.max(0, Math.floor(rawInvItems.energol))
        : 1,
    coffee:
      typeof rawInvItems?.coffee === 'number' && Number.isFinite(rawInvItems.coffee)
        ? Math.max(0, Math.floor(rawInvItems.coffee))
        : 1,
    espresso:
      typeof rawInvItems?.espresso === 'number' && Number.isFinite(rawInvItems.espresso)
        ? Math.max(0, Math.floor(rawInvItems.espresso))
        : 0,
  };

  let normalizedBackpack: BackpackItemStack[] = [];
  if (Array.isArray(raw.backpack)) {
    const mergedMap = new Map<string, BackpackItemStack>();
    for (const entry of raw.backpack) {
      if (!entry || typeof entry.itemId !== 'string') continue;
      const spec = getZabkaItemById(entry.itemId);
      if (!spec) continue;
      const qty =
        typeof entry.quantity === 'number' && Number.isFinite(entry.quantity)
          ? Math.max(0, Math.floor(entry.quantity))
          : 0;
      if (qty <= 0) continue;
      const existing = mergedMap.get(spec.id);
      if (existing) {
        existing.quantity += qty;
        if (entry.purchasedPaymentMethod === 'bank') {
          existing.purchasedPaymentMethod = 'bank';
        }
      } else {
        const packUnits =
          spec.isPack
            ? typeof entry.packUnitsLeft === 'number' && Number.isFinite(entry.packUnitsLeft)
              ? Math.max(1, Math.min(spec.packSize || 20, Math.floor(entry.packUnitsLeft)))
              : spec.packSize || 20
            : undefined;
        mergedMap.set(spec.id, {
          itemId: spec.id,
          quantity: qty,
          ...(typeof packUnits === 'number' ? { packUnitsLeft: packUnits } : {}),
          ...(entry.purchasedPaymentMethod === 'cash' || entry.purchasedPaymentMethod === 'bank'
            ? { purchasedPaymentMethod: entry.purchasedPaymentMethod }
            : {}),
        });
      }
    }
    normalizedBackpack = Array.from(mergedMap.values());
  } else {
    if (legacyInventory.energol > 0) {
      normalizedBackpack.push({ itemId: 'energol', quantity: legacyInventory.energol });
    }
    if (legacyInventory.coffee > 0) {
      normalizedBackpack.push({ itemId: 'coffee', quantity: legacyInventory.coffee });
    }
    if (legacyInventory.espresso > 0) {
      normalizedBackpack.push({ itemId: 'espresso', quantity: legacyInventory.espresso });
    }
  }

  const countInBackpack = (id: string) =>
    normalizedBackpack.reduce((sum, s) => (s.itemId === id ? sum + s.quantity : sum), 0);
  const normalizedInventory = {
    energol: countInBackpack('energol'),
    coffee: countInBackpack('coffee'),
    espresso: countInBackpack('espresso'),
  };

  let normalizedFridgeItems: BackpackItemStack[] = [];
  if (Array.isArray(raw.fridgeItems)) {
    const fridgeMap = new Map<string, BackpackItemStack>();
    let runningFridgeCount = 0;
    for (const entry of raw.fridgeItems) {
      if (!entry || typeof entry.itemId !== 'string') continue;
      const spec = getZabkaItemById(entry.itemId);
      if (!spec || !isFridgeStorableItem(spec)) continue;
      const rawQty =
        typeof entry.quantity === 'number' && Number.isFinite(entry.quantity)
          ? Math.max(0, Math.floor(entry.quantity))
          : 0;
      const allowedQty = Math.min(rawQty, Math.max(0, MAX_FRIDGE_CAPACITY - runningFridgeCount));
      if (allowedQty <= 0) continue;
      runningFridgeCount += allowedQty;
      const existing = fridgeMap.get(spec.id);
      if (existing) {
        existing.quantity += allowedQty;
      } else {
        fridgeMap.set(spec.id, { itemId: spec.id, quantity: allowedQty });
      }
    }
    normalizedFridgeItems = Array.from(fridgeMap.values());
  }

  const normalizedUnderBedCash =
    typeof raw.underBedCash === 'number' && Number.isFinite(raw.underBedCash)
      ? Math.max(0, Math.round(raw.underBedCash * 100) / 100)
      : 0;

  const normalizedTableCash =
    typeof raw.tableCash === 'number' && Number.isFinite(raw.tableCash)
      ? Math.max(0, Math.round(raw.tableCash * 100) / 100)
      : 0;

  let normalizedUnderBedGear: BackpackItemStack[] = [];
  if (Array.isArray(raw.underBedGear)) {
    const bedGearMap = new Map<string, BackpackItemStack>();
    let runningBedGearCount = 0;
    for (const entry of raw.underBedGear) {
      if (!entry || typeof entry.itemId !== 'string') continue;
      const spec = getZabkaItemById(entry.itemId);
      if (!spec || !isUnderBedStorableGear(spec)) continue;
      const rawQty =
        typeof entry.quantity === 'number' && Number.isFinite(entry.quantity)
          ? Math.max(0, Math.floor(entry.quantity))
          : 0;
      const allowedQty = Math.min(rawQty, Math.max(0, MAX_UNDER_BED_GEAR_CAPACITY - runningBedGearCount));
      if (allowedQty <= 0) continue;
      runningBedGearCount += allowedQty;
      const existing = bedGearMap.get(spec.id);
      if (existing) {
        existing.quantity += allowedQty;
        if (entry.purchasedPaymentMethod === 'bank') {
          existing.purchasedPaymentMethod = 'bank';
        }
      } else {
        const packUnits =
          spec.isPack
            ? typeof entry.packUnitsLeft === 'number' && Number.isFinite(entry.packUnitsLeft)
              ? Math.max(1, Math.min(spec.packSize || 10, Math.floor(entry.packUnitsLeft)))
              : spec.packSize || 10
            : undefined;
        bedGearMap.set(spec.id, {
          itemId: spec.id,
          quantity: allowedQty,
          ...(typeof packUnits === 'number' ? { packUnitsLeft: packUnits } : {}),
          ...(entry.purchasedPaymentMethod === 'cash' || entry.purchasedPaymentMethod === 'bank'
            ? { purchasedPaymentMethod: entry.purchasedPaymentMethod }
            : {}),
        });
      }
    }
    normalizedUnderBedGear = Array.from(bedGearMap.values());
  }

  const normalizedHydration =
    typeof raw.hydrationSoberMinutes === 'number' && Number.isFinite(raw.hydrationSoberMinutes)
      ? Math.max(0, Math.round(raw.hydrationSoberMinutes))
      : 0;

  const rawEnergolDay = raw.dailyEnergolUsage;
  const normalizedDailyEnergol =
    rawEnergolDay && typeof rawEnergolDay === 'object' && rawEnergolDay.date === safeDate
      ? {
          date: safeDate,
          count:
            typeof rawEnergolDay.count === 'number' && Number.isFinite(rawEnergolDay.count)
              ? Math.max(0, Math.floor(rawEnergolDay.count))
              : 0,
        }
      : { date: safeDate, count: 0 };

  const rawDrive = raw.activeDrive as Partial<ActiveDrivingSession> | null | undefined;
  const isValidChopShopEscape =
    Boolean(rawDrive?.isChopShopEscape) &&
    Boolean(rawDrive?.stolenEscapeCar && typeof rawDrive.stolenEscapeCar.id === 'string');
  const normalizedActiveDrive: ActiveDrivingSession | null =
    rawDrive &&
    typeof rawDrive === 'object' &&
    rawDrive.isDriving &&
    typeof rawDrive.carId === 'string' &&
    (isValidChopShopEscape || rawOwnedCars.some((c) => c.id === rawDrive.carId))
      ? {
          isDriving: true,
          carId: rawDrive.carId,
          originLabel: typeof rawDrive.originLabel === 'string' ? rawDrive.originLabel : 'Miasto',
          destinationId: typeof rawDrive.destinationId === 'string' ? rawDrive.destinationId : 'home',
          destinationLabel: typeof rawDrive.destinationLabel === 'string' ? rawDrive.destinationLabel : 'Cel',
          walkPoint:
            rawDrive.walkPoint && typeof rawDrive.walkPoint.x === 'number' && typeof rawDrive.walkPoint.y === 'number'
              ? rawDrive.walkPoint
              : { x: 272, y: 350 },
          curbPoint:
            rawDrive.curbPoint && typeof rawDrive.curbPoint.x === 'number' && typeof rawDrive.curbPoint.y === 'number'
              ? rawDrive.curbPoint
              : { x: 272, y: 350 },
          carParkSpot:
            rawDrive.carParkSpot &&
            typeof rawDrive.carParkSpot.x === 'number' &&
            typeof rawDrive.carParkSpot.y === 'number'
              ? {
                  x: rawDrive.carParkSpot.x,
                  y: rawDrive.carParkSpot.y,
                  angle: typeof rawDrive.carParkSpot.angle === 'number' ? rawDrive.carParkSpot.angle : 0,
                }
              : { x: 562, y: 340, angle: 0 },
          progressPct:
            typeof rawDrive.progressPct === 'number' && Number.isFinite(rawDrive.progressPct)
              ? Math.max(0, Math.min(99.9, rawDrive.progressPct))
              : 0,
          totalDistanceKm:
            typeof rawDrive.totalDistanceKm === 'number' && rawDrive.totalDistanceKm > 0
              ? rawDrive.totalDistanceKm
              : 4.5,
          drivenKm: typeof rawDrive.drivenKm === 'number' ? Math.max(0, rawDrive.drivenKm) : 0,
          speedKmh: typeof rawDrive.speedKmh === 'number' ? Math.max(0, rawDrive.speedKmh) : 65,
          targetCruiseSpeedKmh:
            typeof rawDrive.targetCruiseSpeedKmh === 'number' && Number.isFinite(rawDrive.targetCruiseSpeedKmh)
              ? Math.max(20, Math.min(250, Math.round(rawDrive.targetCruiseSpeedKmh)))
              : rawDrive.driveStyle === 'calm'
                ? 50
                : rawDrive.driveStyle === 'nervous'
                  ? 100
                  : rawDrive.driveStyle === 'aggressive' || rawDrive.driveStyle === 'sport'
                    ? 130
                    : 80,
          autopilot: true,
          driveStyle:
            rawDrive.driveStyle === 'calm' ||
            rawDrive.driveStyle === 'nervous' ||
            rawDrive.driveStyle === 'aggressive' ||
            rawDrive.driveStyle === 'sport'
              ? rawDrive.driveStyle
              : 'normal',
          cameraMode: rawDrive.cameraMode === 'cockpit' ? 'cockpit' : 'topdown',
          isChopShopEscape: isValidChopShopEscape,
          stolenEscapeCar:
            isValidChopShopEscape && rawDrive.stolenEscapeCar
              ? ensureCarKeyProfile(rawDrive.stolenEscapeCar, { provenanceOverride: 'stolen_hotwired' })
              : undefined,
          chopShopPayout:
            typeof rawDrive.chopShopPayout === 'number' && Number.isFinite(rawDrive.chopShopPayout)
              ? Math.max(0, Math.round(rawDrive.chopShopPayout))
              : undefined,
          chopShopMarketValue:
            typeof rawDrive.chopShopMarketValue === 'number' && Number.isFinite(rawDrive.chopShopMarketValue)
              ? Math.max(0, Math.round(rawDrive.chopShopMarketValue))
              : undefined,
          chopShopWasNightWindow: Boolean(rawDrive.chopShopWasNightWindow),
          witnessReportedPlate: Boolean(rawDrive.witnessReportedPlate),
          pursuitActive: Boolean(rawDrive.pursuitActive),
          pursuitPoliceDistanceM:
            typeof rawDrive.pursuitPoliceDistanceM === 'number' && Number.isFinite(rawDrive.pursuitPoliceDistanceM)
              ? Math.max(0, Math.min(250, Math.round(rawDrive.pursuitPoliceDistanceM)))
              : undefined,
          pursuitEscapedOnce: Boolean(rawDrive.pursuitEscapedOnce),
        }
      : null;

  const normalizedFitness =
    typeof raw.fitnessLevel === 'number' && Number.isFinite(raw.fitnessLevel)
      ? Math.max(0, Math.min(100, Math.round(raw.fitnessLevel)))
      : 35;

  const rawPrisonObj = raw.prison as Partial<PrisonState> | undefined;
  const safePrisonBehavior: PrisonBehaviorId =
    rawPrisonObj?.behavior === 'friendly' ||
    rawPrisonObj?.behavior === 'serious' ||
    rawPrisonObj?.behavior === 'angry'
      ? rawPrisonObj.behavior
      : 'normal';
  const normInmate = (id: PrisonInmateId): PrisonInmateState => {
    const src = rawPrisonObj?.inmates?.[id];
    return {
      id,
      relation:
        typeof src?.relation === 'number' && Number.isFinite(src.relation)
          ? Math.max(-100, Math.min(100, Math.round(src.relation)))
          : 0,
      cooldownUntilTotalMin:
        typeof src?.cooldownUntilTotalMin === 'number' && Number.isFinite(src.cooldownUntilTotalMin)
          ? Math.max(0, Math.round(src.cooldownUntilTotalMin))
          : 0,
      perkUsedCount:
        typeof src?.perkUsedCount === 'number' && Number.isFinite(src.perkUsedCount)
          ? Math.max(0, Math.round(src.perkUsedCount))
          : 0,
    };
  };
  const normalizedInmates: Record<PrisonInmateId, PrisonInmateState> = {
    kosa: normInmate('kosa'),
    mlody: normInmate('mlody'),
    borys: normInmate('borys'),
    cichy: normInmate('cichy'),
  };
  const normalizedDailyLogs: PrisonDailyLogEntry[] = Array.isArray(rawPrisonObj?.dailyLogs)
    ? rawPrisonObj.dailyLogs
        .filter(
          (l): l is PrisonDailyLogEntry =>
            Boolean(l && typeof l.id === 'string' && typeof l.text === 'string')
        )
        .slice(0, 30)
    : [];
  const normalizedPrisonState: PrisonState = {
    behavior: safePrisonBehavior,
    inmates: normalizedInmates,
    dailyLogs: normalizedDailyLogs,
    kosaContactUnlocked:
      Boolean(rawPrisonObj?.kosaContactUnlocked) || normalizedInmates.kosa.relation >= 60,
    lastFatigueAutoAngryMin:
      typeof rawPrisonObj?.lastFatigueAutoAngryMin === 'number' &&
      Number.isFinite(rawPrisonObj.lastFatigueAutoAngryMin)
        ? rawPrisonObj.lastFatigueAutoAngryMin
        : undefined,
    goodBehavior:
      typeof rawPrisonObj?.goodBehavior === 'number' && Number.isFinite(rawPrisonObj.goodBehavior)
        ? Math.max(0, Math.min(100, Math.round(rawPrisonObj.goodBehavior)))
        : 50,
    disciplinaryInfractions:
      typeof rawPrisonObj?.disciplinaryInfractions === 'number' &&
      Number.isFinite(rawPrisonObj.disciplinaryInfractions)
        ? Math.max(0, Math.round(rawPrisonObj.disciplinaryInfractions))
        : 0,
    lastWorkDate: typeof rawPrisonObj?.lastWorkDate === 'string' ? rawPrisonObj.lastWorkDate : undefined,
    lastResocDate: typeof rawPrisonObj?.lastResocDate === 'string' ? rawPrisonObj.lastResocDate : undefined,
    lastParoleDeniedDate:
      typeof rawPrisonObj?.lastParoleDeniedDate === 'string'
        ? rawPrisonObj.lastParoleDeniedDate
        : undefined,
    regime:
      rawPrisonObj?.regime === 'zamkniety' ||
      rawPrisonObj?.regime === 'polotwarty' ||
      rawPrisonObj?.regime === 'otwarty'
        ? rawPrisonObj.regime
        : undefined,
    activePass:
      rawPrisonObj?.activePass && typeof rawPrisonObj.activePass.id === 'string'
        ? rawPrisonObj.activePass
        : null,
    passHistory: Array.isArray(rawPrisonObj?.passHistory)
      ? (() => {
          const seen = new Set<string>();
          return rawPrisonObj.passHistory
            .filter((entry) => {
              if (!entry || typeof entry.id !== 'string' || seen.has(entry.id)) return false;
              seen.add(entry.id);
              return true;
            })
            .slice(0, 30);
        })()
      : undefined,
    lastPassGrantedDate:
      typeof rawPrisonObj?.lastPassGrantedDate === 'string' ? rawPrisonObj.lastPassGrantedDate : null,
    passDaysUsedThisYear:
      typeof rawPrisonObj?.passDaysUsedThisYear === 'number' &&
      Number.isFinite(rawPrisonObj.passDaysUsedThisYear)
        ? Math.max(0, Math.round(rawPrisonObj.passDaysUsedThisYear))
        : undefined,
    passYearTracker:
      typeof rawPrisonObj?.passYearTracker === 'number' &&
      Number.isFinite(rawPrisonObj.passYearTracker)
        ? Math.round(rawPrisonObj.passYearTracker)
        : undefined,
    assignedCellNumber:
      rawPrisonObj?.assignedCellNumber === 1 ||
      rawPrisonObj?.assignedCellNumber === 2 ||
      rawPrisonObj?.assignedCellNumber === 3 ||
      rawPrisonObj?.assignedCellNumber === 4
        ? rawPrisonObj.assignedCellNumber
        : undefined,
    lastGuardCheckDate:
      typeof rawPrisonObj?.lastGuardCheckDate === 'string'
        ? rawPrisonObj.lastGuardCheckDate
        : undefined,
  };

  const normalizedCasinoBalance =
    typeof raw.casinoBalance === 'number' && Number.isFinite(raw.casinoBalance)
      ? Math.max(0, Math.round(raw.casinoBalance * 100) / 100)
      : 0;
  const normalizedCasinoCashWagerRequired =
    typeof raw.casinoCashWagerRequired === 'number' && Number.isFinite(raw.casinoCashWagerRequired)
      ? Math.max(0, Math.round(raw.casinoCashWagerRequired * 100) / 100)
      : 0;
  const normalizedCasinoCashWagerProgress =
    typeof raw.casinoCashWagerProgress === 'number' && Number.isFinite(raw.casinoCashWagerProgress)
      ? Math.max(0, Math.round(raw.casinoCashWagerProgress * 100) / 100)
      : 0;

  const normalizedCasinoHistory = Array.isArray(raw.casinoHistory)
    ? raw.casinoHistory
        .filter(
          (entry) =>
            Boolean(
              entry &&
                typeof entry.id === 'string' &&
                typeof entry.gameTitle === 'string' &&
                typeof entry.stake === 'number' &&
                Number.isFinite(entry.stake) &&
                typeof entry.payout === 'number' &&
                Number.isFinite(entry.payout)
            )
        )
        .slice(0, 200)
        .map((entry) => ({
          id: entry.id,
          gameTitle: entry.gameTitle,
          stake: Math.max(0, Math.round(entry.stake * 100) / 100),
          payout: Math.max(0, Math.round(entry.payout * 100) / 100),
          net:
            typeof entry.net === 'number' && Number.isFinite(entry.net)
              ? Math.round(entry.net * 100) / 100
              : Math.round((entry.payout - entry.stake) * 100) / 100,
          detail: typeof entry.detail === 'string' ? entry.detail : '',
          date: typeof entry.date === 'string' ? entry.date : safeDate,
          timeMinutes:
            typeof entry.timeMinutes === 'number' && Number.isFinite(entry.timeMinutes)
              ? Math.max(0, Math.min(1439, Math.round(entry.timeMinutes)))
              : 0,
          isWin: Boolean(entry.isWin),
        }))
    : [];

  const hasBackpackItem = (id: string | null | undefined) =>
    Boolean(id && normalizedBackpack.some((s) => s.itemId === id && s.quantity > 0));
  const rawGear = raw.equippedGear;
  const normalizedEquippedGear = {
    glovesId: hasBackpackItem(rawGear?.glovesId) ? rawGear!.glovesId : null,
    balaclavaId: hasBackpackItem(rawGear?.balaclavaId) ? rawGear!.balaclavaId : null,
    weaponId: hasBackpackItem(rawGear?.weaponId) ? rawGear!.weaponId : null,
  };

  const normalizedMilitariaPurchaseHistory = Array.isArray(raw.militariaPurchaseHistory)
    ? raw.militariaPurchaseHistory
        .filter(
          (r) =>
            Boolean(
              r &&
                typeof r.id === 'string' &&
                typeof r.itemId === 'string' &&
                (r.paymentMethod === 'cash' || r.paymentMethod === 'bank')
            )
        )
        .slice(0, 80)
    : [];

  const normalizedOwnedBikes = Array.isArray(raw.ownedBikes)
    ? raw.ownedBikes.filter((b) => Boolean(b && typeof b.id === 'string' && typeof b.modelId === 'string'))
    : [];
  const normalizedSelectedBikeId =
    typeof raw.selectedBikeId === 'string' && normalizedOwnedBikes.some((b) => b.id === raw.selectedBikeId)
      ? raw.selectedBikeId
      : normalizedOwnedBikes[0]?.id ?? null;

  const normalizedHideout: HideoutState = (() => {
    const rawH = raw.hideout;
    if (!rawH || typeof rawH !== 'object') return createInitialHideoutState();
    const validIds = new Set<string>(HIDEOUTS_CATALOG.map((h) => h.id));
    const ownedSet = new Set<HideoutId>();
    if (Array.isArray(rawH.ownedHideoutIds)) {
      for (const id of rawH.ownedHideoutIds) {
        if (typeof id === 'string' && validIds.has(id)) {
          ownedSet.add(id as HideoutId);
        }
      }
    }
    const ownedHideoutIds = Array.from(ownedSet);
    const activeHideoutId: HideoutId | null =
      typeof rawH.activeHideoutId === 'string' && ownedSet.has(rawH.activeHideoutId as HideoutId)
        ? (rawH.activeHideoutId as HideoutId)
        : ownedHideoutIds[ownedHideoutIds.length - 1] ?? null;
    const storedCash =
      typeof rawH.storedCash === 'number' && Number.isFinite(rawH.storedCash)
        ? Math.max(0, Math.round(rawH.storedCash * 100) / 100)
        : 0;
    const storedCars = Array.isArray(rawH.storedCars)
      ? rawH.storedCars
          .filter((c) => Boolean(c && typeof c.id === 'string' && c.config))
          .map((c) => ensureCarKeyProfile(c))
      : [];
    const storedBikes = Array.isArray(rawH.storedBikes)
      ? rawH.storedBikes.filter((b) => Boolean(b && typeof b.id === 'string' && typeof b.modelId === 'string'))
      : [];
    return {
      ownedHideoutIds,
      activeHideoutId,
      storedCash,
      storedCars,
      storedBikes,
    };
  })();

  const validCarLoanStatuses = new Set<CarLoanApplicationStatus>([
    'pending',
    'approved',
    'rejected',
    'completed',
    'cancelled',
  ]);
  const normalizedCarLoanApps: CarLoanApplication[] = Array.isArray(raw.carLoanApplications)
    ? raw.carLoanApplications
        .filter(
          (a): a is CarLoanApplication =>
            Boolean(
              a &&
                typeof a.id === 'string' &&
                typeof a.dealershipId === 'string' &&
                typeof a.modelId === 'string' &&
                typeof a.carPrice === 'number' &&
                Number.isFinite(a.carPrice) &&
                a.carPrice > 0
            )
        )
        .map((a) => ({
          id: a.id,
          dealershipId: a.dealershipId,
          brand: typeof a.brand === 'string' ? a.brand : 'Salon',
          modelId: a.modelId,
          modelName: typeof a.modelName === 'string' ? a.modelName : a.modelId,
          carPrice: Math.round(a.carPrice),
          submittedDate: typeof a.submittedDate === 'string' ? a.submittedDate : safeDate,
          waitDays:
            typeof a.waitDays === 'number' && Number.isFinite(a.waitDays)
              ? Math.max(1, Math.min(7, Math.round(a.waitDays)))
              : 4,
          decisionDate: typeof a.decisionDate === 'string' ? a.decisionDate : safeDate,
          status: validCarLoanStatuses.has(a.status) ? a.status : 'pending',
          approvedApr:
            typeof a.approvedApr === 'number' && Number.isFinite(a.approvedApr)
              ? Math.round(a.approvedApr * 10) / 10
              : undefined,
          decisionDateActual:
            typeof a.decisionDateActual === 'string' ? a.decisionDateActual : undefined,
          decisionReasons: Array.isArray(a.decisionReasons)
            ? a.decisionReasons.filter((r): r is string => typeof r === 'string')
            : undefined,
          creditSnapshot:
            a.creditSnapshot && typeof a.creditSnapshot === 'object'
              ? {
                  creditScore: Number(a.creditSnapshot.creditScore) || 600,
                  hasLegalJob: Boolean(a.creditSnapshot.hasLegalJob),
                  jobTitle:
                    typeof a.creditSnapshot.jobTitle === 'string'
                      ? a.creditSnapshot.jobTitle
                      : null,
                  activeBankLoansCount: Math.max(
                    0,
                    Math.round(Number(a.creditSnapshot.activeBankLoansCount) || 0)
                  ),
                  hasOverdueOrCollection: Boolean(a.creditSnapshot.hasOverdueOrCollection),
                  legalStatus: (
                    a.creditSnapshot.legalStatus === 'GRZYWNA_DO_ZAPLATY' ||
                    a.creditSnapshot.legalStatus === 'PODEJRZANY' ||
                    a.creditSnapshot.legalStatus === 'POSZUKIWANY' ||
                    a.creditSnapshot.legalStatus === 'SKAZANY'
                      ? a.creditSnapshot.legalStatus
                      : 'NIEPOSZUKIWANY'
                  ) as LegalStatus,
                  bankAccountBlocked: Boolean(a.creditSnapshot.bankAccountBlocked),
                }
              : undefined,
          parkSpot:
            a.parkSpot &&
            typeof a.parkSpot.x === 'number' &&
            Number.isFinite(a.parkSpot.x) &&
            typeof a.parkSpot.y === 'number' &&
            Number.isFinite(a.parkSpot.y)
              ? {
                  x: a.parkSpot.x,
                  y: a.parkSpot.y,
                  angle:
                    typeof a.parkSpot.angle === 'number' && Number.isFinite(a.parkSpot.angle)
                      ? a.parkSpot.angle
                      : 0,
                }
              : undefined,
        }))
        .slice(0, 30)
    : [];

  const validOrderStatuses = new Set<PendingVehicleOrderStatus>([
    'in_production',
    'ready_for_pickup',
    'delivered',
    'cancelled',
  ]);
  const normalizedPendingOrders: PendingVehicleOrder[] = Array.isArray(raw.pendingVehicleOrders)
    ? raw.pendingVehicleOrders
        .filter(
          (o): o is PendingVehicleOrder =>
            Boolean(o && typeof o.id === 'string' && typeof o.modelId === 'string' && o.draft)
        )
        .map((o) => ({
          ...o,
          leadTimeDays:
            typeof o.leadTimeDays === 'number' && Number.isFinite(o.leadTimeDays)
              ? Math.max(7, Math.min(180, Math.round(o.leadTimeDays)))
              : 30,
          status: validOrderStatuses.has(o.status) ? o.status : 'in_production',
        }))
        .slice(0, 30)
    : [];

  const rawUsedMarket = raw.usedCarMarket as UsedCarMarketState | undefined;
  const normalizedUsedMarket: UsedCarMarketState =
    rawUsedMarket &&
    typeof rawUsedMarket === 'object' &&
    rawUsedMarket.lots &&
    AUTO_LOTS.every((l) => Array.isArray(rawUsedMarket.lots[l.id]))
      ? {
          lastRefreshDate:
            typeof rawUsedMarket.lastRefreshDate === 'string'
              ? rawUsedMarket.lastRefreshDate
              : safeDate,
          lots: rawUsedMarket.lots,
        }
      : generateUsedCarMarketForDate(safeDate);

  const validBaronIds = new Set<SmugglingBaronId>(['el_toro', 'korsarz', 'waz', 'szejk']);
  const rawSmug = raw.smuggling as Partial<SmugglingState> | undefined;
  const normalizedSmuggling: SmugglingState = {
    offers: Array.isArray(rawSmug?.offers)
      ? rawSmug!.offers
          .filter(
            (o): o is SmugglingOffer =>
              Boolean(o && typeof o.id === 'string' && validBaronIds.has(o.baronId))
          )
          .slice(0, 16)
      : [],
    blockedBaronIds: Array.isArray(rawSmug?.blockedBaronIds)
      ? Array.from(
          new Set(
            rawSmug!.blockedBaronIds.filter((id): id is SmugglingBaronId =>
              validBaronIds.has(id)
            )
          )
        )
      : [],
    completedRunsCount:
      typeof rawSmug?.completedRunsCount === 'number' && Number.isFinite(rawSmug.completedRunsCount)
        ? Math.max(0, Math.floor(rawSmug.completedRunsCount))
        : 0,
    caughtRunsCount:
      typeof rawSmug?.caughtRunsCount === 'number' && Number.isFinite(rawSmug.caughtRunsCount)
        ? Math.max(0, Math.floor(rawSmug.caughtRunsCount))
        : 0,
    totalCashEarned:
      typeof rawSmug?.totalCashEarned === 'number' && Number.isFinite(rawSmug.totalCashEarned)
        ? Math.max(0, Math.round(rawSmug.totalCashEarned))
        : 0,
    activeRun:
      rawSmug?.activeRun &&
      typeof rawSmug.activeRun === 'object' &&
      typeof rawSmug.activeRun.offerId === 'string' &&
      validBaronIds.has(rawSmug.activeRun.baronId)
        ? rawSmug.activeRun
        : null,
    firstOfferEligibleDate:
      typeof rawSmug?.firstOfferEligibleDate === 'string' && rawSmug.firstOfferEligibleDate.length >= 10
        ? rawSmug.firstOfferEligibleDate
        : addDaysISO(raw.currentDate || '2026-09-01', 30 + Math.floor(Math.random() * 1796)),
  };

  const normalizedImpoundedCars: ImpoundedCarRecord[] = Array.isArray(raw.impoundedCars)
    ? raw.impoundedCars
        .filter(
          (r): r is ImpoundedCarRecord =>
            Boolean(r && typeof r.id === 'string' && r.car && typeof r.car.id === 'string')
        )
        .map((r) => ({
          id: r.id,
          car: r.car,
          impoundedDate: typeof r.impoundedDate === 'string' ? r.impoundedDate : safeDate,
          reason:
            typeof r.reason === 'string'
              ? r.reason
              : 'Zabezpieczenie dowodowe — przemyt narkotyków',
          releaseFee:
            typeof r.releaseFee === 'number' && Number.isFinite(r.releaseFee)
              ? Math.max(1500, Math.round(r.releaseFee))
              : 4500,
        }))
        .slice(0, 20)
    : [];

  const normalizedCriminalStressExp =
    typeof raw.criminalStressExperience === 'number' &&
    Number.isFinite(raw.criminalStressExperience)
      ? Math.max(0, Math.floor(raw.criminalStressExperience))
      : Math.max(0, Math.floor((raw.stolenCarsCount || 0) + normalizedSmuggling.completedRunsCount));

  const normalizedRelaySuitcaseTier: 'none' | 'budget_old' | 'mid_range' | 'universal_all' =
    raw.relaySuitcaseTier === 'budget_old' ||
    raw.relaySuitcaseTier === 'mid_range' ||
    raw.relaySuitcaseTier === 'universal_all'
      ? raw.relaySuitcaseTier
      : 'none';

  const rawPrefs = raw.startPreferences as Partial<import('./types').CharacterStartPreferences> | undefined;
  const normalizedStartPreferences: import('./types').CharacterStartPreferences = {
    education:
      rawPrefs?.education === 'podstawowe' ||
      rawPrefs?.education === 'zawodowa' ||
      rawPrefs?.education === 'technikum' ||
      rawPrefs?.education === 'liceum' ||
      rawPrefs?.education === 'studia_lic' ||
      rawPrefs?.education === 'studia_mgr'
        ? rawPrefs.education
        : 'liceum',
    familyRelation:
      rawPrefs?.familyRelation === 'brak_kontaktu' ||
      rawPrefs?.familyRelation === 'toksyczne' ||
      rawPrefs?.familyRelation === 'chlodne' ||
      rawPrefs?.familyRelation === 'normalne' ||
      rawPrefs?.familyRelation === 'bliskie' ||
      rawPrefs?.familyRelation === 'wzorowe'
        ? rawPrefs.familyRelation
        : 'normalne',
    parentsWealth:
      rawPrefs?.parentsWealth === 'zaden' ||
      rawPrefs?.parentsWealth === 'niski' ||
      rawPrefs?.parentsWealth === 'sredni' ||
      rawPrefs?.parentsWealth === 'wysoki' ||
      rawPrefs?.parentsWealth === 'bardzo_wysoki' ||
      rawPrefs?.parentsWealth === 'milionerzy'
        ? rawPrefs.parentsWealth
        : 'sredni',
    friendsRelation:
      rawPrefs?.friendsRelation === 'brak' ||
      rawPrefs?.friendsRelation === 'zazdrosni' ||
      rawPrefs?.friendsRelation === 'obojetni' ||
      rawPrefs?.friendsRelation === 'wspierajacy' ||
      rawPrefs?.friendsRelation === 'pelni_podziwu'
        ? rawPrefs.friendsRelation
        : 'wspierajacy',
    appearance: rawPrefs?.appearance ? normalizePlayerAppearance(rawPrefs.appearance) : undefined,
    autoDrivingLicenseEnabled: Boolean(rawPrefs?.autoDrivingLicenseEnabled),
    autoDrivingLicenseCategory:
      rawPrefs?.autoDrivingLicenseCategory === 'AM' ||
      rawPrefs?.autoDrivingLicenseCategory === 'A1' ||
      rawPrefs?.autoDrivingLicenseCategory === 'A2' ||
      rawPrefs?.autoDrivingLicenseCategory === 'A' ||
      rawPrefs?.autoDrivingLicenseCategory === 'B' ||
      rawPrefs?.autoDrivingLicenseCategory === 'C' ||
      rawPrefs?.autoDrivingLicenseCategory === 'CE' ||
      rawPrefs?.autoDrivingLicenseCategory === 'D'
        ? rawPrefs.autoDrivingLicenseCategory
        : 'B',
    startSchoolMode:
      rawPrefs?.startSchoolMode === 'later' ||
      rawPrefs?.startSchoolMode === 'enroll' ||
      rawPrefs?.startSchoolMode === 'graduated' ||
      rawPrefs?.startSchoolMode === 'skip'
        ? rawPrefs.startSchoolMode
        : undefined,
    startSchoolProgramId:
      typeof rawPrefs?.startSchoolProgramId === 'string' && rawPrefs.startSchoolProgramId.trim().length > 0
        ? rawPrefs.startSchoolProgramId
        : null,
  };

  const normalizedPlayerName =
    typeof raw.playerName === 'string' && raw.playerName.trim().length > 0
      ? raw.playerName
      : 'Kacper Michalik';
  const { pesel: resolvedPesel } = ensureUniqueProfilePesel(
    raw.pesel,
    raw.birthDate,
    normalizedPlayerName,
    extraOccupiedPesels
  );

  const hydratedFamily = hydrateFamilyProfileForSave({
    ...raw,
    playerName: normalizedPlayerName,
    pesel: resolvedPesel,
    startPreferences: normalizedStartPreferences,
  });

  const rawParentsVehicle: ParentsVehicleSpec =
    raw.parentsVehicle && typeof raw.parentsVehicle === 'object' && typeof raw.parentsVehicle.id === 'string'
      ? (raw.parentsVehicle as ParentsVehicleSpec)
      : rawPrefs?.parentsVehicle && typeof rawPrefs.parentsVehicle === 'object' && typeof rawPrefs.parentsVehicle.id === 'string'
        ? (rawPrefs.parentsVehicle as ParentsVehicleSpec)
        : hydratedFamily.parentsVehicles[0] ?? pickRandomParentsVehicle(normalizedStartPreferences.parentsWealth);
  const normalizedParentsVehicle: ParentsVehicleSpec = hydrateParentsVehicleSpec(
    rawParentsVehicle,
    normalizedStartPreferences.parentsWealth
  );

  let reconciledParentsVehicles: ParentsVehicleSpec[] =
    hydratedFamily.parentsVehicles.length > 0
      ? hydratedFamily.parentsVehicles
      : normalizedParentsVehicle.hasCar
        ? [normalizedParentsVehicle]
        : [];

  let reconciledOwnedCars = rawOwnedCars;
  let reconciledSelectedCarId = normalizedSelectedCarId;
  let finalParentsVehicle = normalizedParentsVehicle;
  const legacyLoaner = reconciledOwnedCars.find((c) => c.isFamilyLoaner);
  if (legacyLoaner) {
    const matchedParentCar =
      reconciledParentsVehicles.find(
        (pv) => pv.vehicleId === (legacyLoaner.parentsVehicleId || legacyLoaner.id)
      ) ?? finalParentsVehicle;
    if (!matchedParentCar.hasCar) {
      reconciledOwnedCars = reconciledOwnedCars.filter((c) => c.id !== legacyLoaner.id);
      if (reconciledSelectedCarId === legacyLoaner.id) {
        reconciledSelectedCarId =
          reconciledOwnedCars.find((c) => !c.confiscatedByPolice && c.vehicleStatus !== 'skradziony')?.id ?? null;
      }
    } else {
      const targetId = matchedParentCar.vehicleId || legacyLoaner.id;
      const needsSpecRepair =
        legacyLoaner.parentsVehicleId !== targetId ||
        legacyLoaner.config.brand !== matchedParentCar.brand ||
        legacyLoaner.config.modelName !== matchedParentCar.modelName;
      if (needsSpecRepair) {
        const repairedConfig = {
          ...legacyLoaner.config,
          brand: matchedParentCar.brand,
          modelId: matchedParentCar.catalogModelId || matchedParentCar.id,
          modelName: matchedParentCar.modelName,
          bodyType: matchedParentCar.carClass || legacyLoaner.config.bodyType,
          engineLabel: matchedParentCar.engineLabel || legacyLoaner.config.engineLabel,
          displacementCc: matchedParentCar.displacementCc ?? legacyLoaner.config.displacementCc,
          hp: matchedParentCar.hp ?? legacyLoaner.config.hp,
          baseStockHp: matchedParentCar.hp ?? legacyLoaner.config.baseStockHp,
          drive: matchedParentCar.drive || legacyLoaner.config.drive,
          fuelType: (matchedParentCar.fuelType as OwnedCar['fuelType']) || legacyLoaner.config.fuelType,
          paintName: matchedParentCar.paintName || legacyLoaner.config.paintName,
          paintHex: matchedParentCar.paintHex || legacyLoaner.config.paintHex,
          photoUrl: matchedParentCar.photoUrl || legacyLoaner.config.photoUrl,
        };
        const repairedLoaner = ensureCarKeyProfile(
          {
            ...legacyLoaner,
            id: targetId,
            parentsVehicleId: targetId,
            config: repairedConfig,
            year: matchedParentCar.year,
            plateNumber: matchedParentCar.plateNumber || legacyLoaner.plateNumber,
            fuelType: (matchedParentCar.fuelType as OwnedCar['fuelType']) || legacyLoaner.fuelType,
            displacementCc: matchedParentCar.displacementCc ?? legacyLoaner.displacementCc,
            gearbox: matchedParentCar.gearbox || legacyLoaner.gearbox,
            currentValue: matchedParentCar.estimatedValuePln,
            purchasePrice: matchedParentCar.estimatedValuePln,
            keyProfile: undefined,
          },
          { provenanceOverride: 'borrowed', randomRoll: true }
        );
        reconciledOwnedCars = reconciledOwnedCars.map((c) =>
          c.id === legacyLoaner.id ? repairedLoaner : c
        );
        if (reconciledSelectedCarId === legacyLoaner.id) {
          reconciledSelectedCarId = targetId;
        }
      }
      const activeLoaner = reconciledOwnedCars.find((c) => c.isFamilyLoaner);
      const syncedLoanerVehicle: ParentsVehicleSpec = {
        ...matchedParentCar,
        vehicleId: activeLoaner?.parentsVehicleId || activeLoaner?.id || matchedParentCar.vehicleId,
        mileageKm: activeLoaner?.mileageKm ?? matchedParentCar.mileageKm,
        fuelPct: activeLoaner?.fuelPct ?? matchedParentCar.fuelPct,
        techPct: activeLoaner?.techPct ?? matchedParentCar.techPct,
        keyProfile: activeLoaner?.keyProfile ?? matchedParentCar.keyProfile,
        vehicleStatus: activeLoaner?.vehicleStatus === 'skradziony' ? 'skradziony' : matchedParentCar.vehicleStatus,
        isLoanedToPlayer: activeLoaner?.vehicleStatus !== 'skradziony',
      };
      finalParentsVehicle = syncedLoanerVehicle;
      reconciledParentsVehicles = reconciledParentsVehicles.map((pv) =>
        pv.vehicleId === syncedLoanerVehicle.vehicleId ? syncedLoanerVehicle : pv
      );
    }
  } else {
    reconciledParentsVehicles = reconciledParentsVehicles.map((pv) =>
      pv.isLoanedToPlayer ? { ...pv, isLoanedToPlayer: false } : pv
    );
    if (finalParentsVehicle.hasCar && finalParentsVehicle.isLoanedToPlayer) {
      finalParentsVehicle = { ...finalParentsVehicle, isLoanedToPlayer: false };
    }
  }

  const normalizedParentCarPromise: ParentCarPromiseState | undefined =
    raw.parentCarPromise && typeof raw.parentCarPromise === 'object'
      ? {
          offered: Boolean(raw.parentCarPromise.offered),
          status:
            raw.parentCarPromise.status === 'active' ||
            raw.parentCarPromise.status === 'fulfilled' ||
            raw.parentCarPromise.status === 'missed'
              ? raw.parentCarPromise.status
              : 'none',
          speaker: raw.parentCarPromise.speaker === 'Mama' ? 'Mama' : 'Tata',
          speechText: typeof raw.parentCarPromise.speechText === 'string' ? raw.parentCarPromise.speechText : '',
          offeredDate: typeof raw.parentCarPromise.offeredDate === 'string' ? raw.parentCarPromise.offeredDate : null,
          requiredGrades:
            typeof raw.parentCarPromise.requiredGrades === 'number' && Number.isFinite(raw.parentCarPromise.requiredGrades)
              ? raw.parentCarPromise.requiredGrades
              : 4.0,
          requiredKnowledge:
            typeof raw.parentCarPromise.requiredKnowledge === 'number' && Number.isFinite(raw.parentCarPromise.requiredKnowledge)
              ? raw.parentCarPromise.requiredKnowledge
              : 50,
          promisedTierLabel:
            typeof raw.parentCarPromise.promisedTierLabel === 'string' ? raw.parentCarPromise.promisedTierLabel : '',
          rewardMode: raw.parentCarPromise.rewardMode === 'showroom' ? 'showroom' : 'used',
          rewardModelId:
            typeof raw.parentCarPromise.rewardModelId === 'string' ? raw.parentCarPromise.rewardModelId : 'used_vw_golf_5',
          rewardEstimatedPln:
            typeof raw.parentCarPromise.rewardEstimatedPln === 'number' && Number.isFinite(raw.parentCarPromise.rewardEstimatedPln)
              ? raw.parentCarPromise.rewardEstimatedPln
              : 0,
          fulfilledDate: typeof raw.parentCarPromise.fulfilledDate === 'string' ? raw.parentCarPromise.fulfilledDate : null,
          deliveredCarLabel:
            typeof raw.parentCarPromise.deliveredCarLabel === 'string' ? raw.parentCarPromise.deliveredCarLabel : null,
          noticePending: Boolean(raw.parentCarPromise.noticePending),
        }
      : undefined;

  const normalizedPoliceTheftReports: PoliceTheftReport[] = Array.isArray(raw.policeTheftReports)
    ? raw.policeTheftReports
        .filter((r): r is PoliceTheftReport => Boolean(r && typeof r.id === 'string' && typeof r.caseNumber === 'string'))
        .slice(0, 40)
    : [];

  const normalizedVehicleTheftPolicies: VehicleTheftPolicy[] = Array.isArray(raw.vehicleTheftPolicies)
    ? raw.vehicleTheftPolicies
        .filter((p): p is VehicleTheftPolicy => Boolean(p && typeof p.id === 'string' && typeof p.vehicleId === 'string'))
        .slice(0, 60)
    : [];

  const normalizedVehicleTheftClaims: VehicleTheftClaim[] = Array.isArray(raw.vehicleTheftClaims)
    ? raw.vehicleTheftClaims
        .filter((c): c is VehicleTheftClaim => Boolean(c && typeof c.id === 'string' && typeof c.policyId === 'string'))
        .slice(0, 60)
    : [];

  return {
    ...raw,
    playerName: normalizedPlayerName,
    appearance: normalizePlayerAppearance(raw.appearance ?? rawPrefs?.appearance),
    pesel: resolvedPesel,
    startPreferences: {
      ...normalizedStartPreferences,
      parentsVehicle: finalParentsVehicle,
    },
    familyProfile: hydratedFamily.familyProfile,
    parentsVehicle: finalParentsVehicle,
    parentsVehicles: reconciledParentsVehicles,
    policeTheftReports: normalizedPoliceTheftReports,
    vehicleTheftPolicies: normalizedVehicleTheftPolicies,
    vehicleTheftClaims: normalizedVehicleTheftClaims,
    crimeSystem: normalizeCrimeSystemState(raw.crimeSystem),
    parentCarPromise: normalizedParentCarPromise,
    hasCompletedPrimarySchool:
      typeof raw.hasCompletedPrimarySchool === 'boolean'
        ? raw.hasCompletedPrimarySchool
        : raw.schoolTypeId === 'primary'
          ? false
          : true,
    schoolEnrollmentPending: Boolean(raw.schoolEnrollmentPending),
    schoolRecruitmentFirstPromptDone:
      typeof raw.schoolRecruitmentFirstPromptDone === 'boolean'
        ? raw.schoolRecruitmentFirstPromptDone
        : !Boolean(raw.schoolEnrollmentPending),
    secondarySchoolTrack:
      raw.secondarySchoolTrack === 'zawodowka' ||
      raw.secondarySchoolTrack === 'technikum' ||
      raw.secondarySchoolTrack === 'liceum'
        ? raw.secondarySchoolTrack
        : null,
    secondarySchoolProgramId:
      typeof raw.secondarySchoolProgramId === 'string' ? raw.secondarySchoolProgramId : null,
    secondarySchoolProgramName:
      typeof raw.secondarySchoolProgramName === 'string' ? raw.secondarySchoolProgramName : null,
    secondarySchoolDurationYears:
      typeof raw.secondarySchoolDurationYears === 'number' && Number.isFinite(raw.secondarySchoolDurationYears)
        ? Math.max(3, Math.min(8, Math.round(raw.secondarySchoolDurationYears)))
        : raw.schoolTypeId === 'primary'
          ? 8
          : undefined,
    schoolSchedule:
      raw.schoolSchedule && typeof raw.schoolSchedule === 'object'
        ? {
            date: typeof raw.schoolSchedule.date === 'string' ? raw.schoolSchedule.date : safeDate,
            completedLessonIds: Array.isArray(raw.schoolSchedule.completedLessonIds)
              ? raw.schoolSchedule.completedLessonIds.filter((id): id is string => typeof id === 'string').slice(0, 5)
              : [],
            skippedLessonIds: Array.isArray(raw.schoolSchedule.skippedLessonIds)
              ? raw.schoolSchedule.skippedLessonIds.filter((id): id is string => typeof id === 'string').slice(0, 1)
              : [],
            friendTalkedIds: Array.isArray(raw.schoolSchedule.friendTalkedIds)
              ? raw.schoolSchedule.friendTalkedIds.filter((id): id is string => typeof id === 'string')
              : [],
            borrowedNotesBonus: Boolean(raw.schoolSchedule.borrowedNotesBonus),
            totalLessonsCompleted:
              typeof raw.schoolSchedule.totalLessonsCompleted === 'number' && Number.isFinite(raw.schoolSchedule.totalLessonsCompleted)
                ? Math.max(0, Math.floor(raw.schoolSchedule.totalLessonsCompleted))
                : 0,
            continuingAfter18: Boolean(raw.schoolSchedule.continuingAfter18),
          }
        : undefined,
    schoolSocial:
      raw.schoolSocial && typeof raw.schoolSocial === 'object'
        ? {
            peers: Array.isArray(raw.schoolSocial.peers)
              ? raw.schoolSocial.peers.filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
              : [],
            activePartnerId:
              typeof raw.schoolSocial.activePartnerId === 'string' ? raw.schoolSocial.activePartnerId : null,
            lastMeetDate:
              typeof raw.schoolSocial.lastMeetDate === 'string' ? raw.schoolSocial.lastMeetDate : undefined,
          }
        : undefined,
    relaySuitcaseTier: normalizedRelaySuitcaseTier,
    hasRelaySuitcasePro: normalizedRelaySuitcaseTier !== 'none',
    bankLoans: Array.isArray(raw.bankLoans)
      ? (raw.bankLoans as Partial<BankLoan>[])
          .filter((l): l is BankLoan => Boolean(l && typeof l.id === 'string' && typeof l.name === 'string'))
          .map((l) => ({
            ...l,
            principal: typeof l.principal === 'number' && Number.isFinite(l.principal) ? Math.max(0, l.principal) : 0,
            apr: typeof l.apr === 'number' && Number.isFinite(l.apr) ? Math.max(0, l.apr) : 12,
            monthlyInstallment:
              typeof l.monthlyInstallment === 'number' && Number.isFinite(l.monthlyInstallment)
                ? Math.max(0, l.monthlyInstallment)
                : 0,
            totalMonths: typeof l.totalMonths === 'number' && Number.isFinite(l.totalMonths) ? Math.max(1, Math.round(l.totalMonths)) : 12,
            remainingMonths:
              typeof l.remainingMonths === 'number' && Number.isFinite(l.remainingMonths)
                ? Math.max(0, Math.round(l.remainingMonths))
                : 0,
            remainingBalance:
              typeof l.remainingBalance === 'number' && Number.isFinite(l.remainingBalance)
                ? Math.max(0, l.remainingBalance)
                : 0,
            missedPayments:
              typeof l.missedPayments === 'number' && Number.isFinite(l.missedPayments)
                ? Math.max(0, Math.round(l.missedPayments))
                : 0,
            penaltyAccrued:
              typeof l.penaltyAccrued === 'number' && Number.isFinite(l.penaltyAccrued)
                ? Math.max(0, l.penaltyAccrued)
                : 0,
            status:
              l.status === 'paid' || l.status === 'overdue' || l.status === 'collection'
                ? l.status
                : 'active',
          }))
      : [],
    ...(() => {
      const base = createInitialBankingState(typeof raw.creditScore === 'number' ? raw.creditScore : 580);
      const rb = raw.banking as Partial<BankingSystemState> | undefined;
      if (!rb || typeof rb !== 'object') {
        return { banking: base };
      }
      const safeBik100 =
        typeof rb.bikScore === 'number' && Number.isFinite(rb.bikScore)
          ? Math.max(0, Math.min(100, Math.round(rb.bikScore)))
          : score850ToBik100(typeof raw.creditScore === 'number' ? raw.creditScore : 580);
      const normalizedBanking: BankingSystemState = {
        bikScore: safeBik100,
        bikHistory: Array.isArray(rb.bikHistory) ? rb.bikHistory.slice(0, 120) : [],
        creditApplications: Array.isArray(rb.creditApplications) ? rb.creditApplications.slice(0, 100) : [],
        repaymentHistory: Array.isArray(rb.repaymentHistory) ? rb.repaymentHistory.slice(0, 180) : [],
        collectionNotices: Array.isArray(rb.collectionNotices) ? rb.collectionNotices.slice(0, 80) : [],
        personalOverdraft:
          rb.personalOverdraft && typeof rb.personalOverdraft === 'object'
            ? { ...createEmptyOverdraft('personal'), ...rb.personalOverdraft }
            : createEmptyOverdraft('personal'),
        businessOverdraft:
          rb.businessOverdraft && typeof rb.businessOverdraft === 'object'
            ? { ...createEmptyOverdraft('business'), ...rb.businessOverdraft }
            : createEmptyOverdraft('business'),
        leasingContracts: Array.isArray(rb.leasingContracts) ? rb.leasingContracts.slice(0, 40) : [],
        insolvency:
          rb.insolvency && typeof rb.insolvency === 'object'
            ? {
                ...base.insolvency,
                ...rb.insolvency,
                seizedAssetsLog: Array.isArray(rb.insolvency.seizedAssetsLog)
                  ? rb.insolvency.seizedAssetsLog.slice(0, 30)
                  : [],
              }
            : base.insolvency,
        negotiationCache:
          rb.negotiationCache && typeof rb.negotiationCache === 'object' ? rb.negotiationCache : {},
      };
      const synced850 =
        typeof raw.creditScore === 'number' && Number.isFinite(raw.creditScore)
          ? raw.creditScore
          : bik100ToScore850(safeBik100);
      return {
        creditScore: synced850,
        banking: normalizedBanking,
      };
    })(),
    carLoanApplications: normalizedCarLoanApps,
    pendingVehicleOrders: normalizedPendingOrders,
    usedCarMarket: normalizedUsedMarket,
    smuggling: normalizedSmuggling,
    impoundedCars: normalizedImpoundedCars,
    criminalStressExperience: normalizedCriminalStressExp,
    balance: migratedBankBalance,
    bankBalance: migratedBankBalance,
    cashBalance: migratedCashBalance,
    market: cleanedMarket,
    holdings: cleanedHoldings,
    casinoBalance: normalizedCasinoBalance,
    casinoCashWagerRequired: normalizedCasinoCashWagerRequired,
    casinoCashWagerProgress: Math.min(normalizedCasinoCashWagerRequired, normalizedCasinoCashWagerProgress),
    casinoHistory: normalizedCasinoHistory,
    underBedCash: normalizedUnderBedCash,
    tableCash: normalizedTableCash,
    hideout: normalizedHideout,
    interactiveJobs: raw.interactiveJobs,
    careerHistory: Array.isArray(raw.careerHistory) ? raw.careerHistory : [],
    mord: raw.mord,
    bankAml: raw.bankAml,
    adulthoodHousing: raw.adulthoodHousing,
    trucking: (() => {
      const rt = raw.trucking as TruckingState | undefined;
      if (!rt || typeof rt !== 'object') return rt;
      return {
        ...rt,
        ownedTrucks: Array.isArray(rt.ownedTrucks)
          ? rt.ownedTrucks.map((tr) => ({
              ...tr,
              parkedPos:
                tr.parkedPos &&
                typeof tr.parkedPos.x === 'number' &&
                Number.isFinite(tr.parkedPos.x) &&
                typeof tr.parkedPos.y === 'number' &&
                Number.isFinite(tr.parkedPos.y)
                  ? {
                      x: tr.parkedPos.x,
                      y: tr.parkedPos.y,
                      angle:
                        typeof tr.parkedPos.angle === 'number' && Number.isFinite(tr.parkedPos.angle)
                          ? tr.parkedPos.angle
                          : 0,
                      locationId: typeof tr.parkedPos.locationId === 'string' ? tr.parkedPos.locationId : undefined,
                    }
                  : tr.parkedPos === null
                    ? null
                    : undefined,
              keyStoredAtHome: Boolean(tr.keyStoredAtHome),
              assignedTrailerUid: tr.assignedTrailerUid ?? null,
            }))
          : [],
        company: rt.company
          ? {
              ...rt.company,
              trailers: Array.isArray(rt.company.trailers)
                ? rt.company.trailers.map((tl) => ({
                    ...tl,
                    assignedTruckUid: tl.assignedTruckUid ?? null,
                    mileageKm: typeof tl.mileageKm === 'number' ? tl.mileageKm : 0,
                  }))
                : [],
              activeDispatches: Array.isArray(rt.company.activeDispatches)
                ? rt.company.activeDispatches
                : [],
              settlementReports: Array.isArray(rt.company.settlementReports)
                ? rt.company.settlementReports
                : [],
              unreadSettlementIds: Array.isArray(rt.company.unreadSettlementIds)
                ? rt.company.unreadSettlementIds
                : [],
              companyFreightBoard: Array.isArray(rt.company.companyFreightBoard)
                ? rt.company.companyFreightBoard
                : [],
            }
          : rt.company,
        liveTruckPositions:
          rt.liveTruckPositions && typeof rt.liveTruckPositions === 'object'
            ? rt.liveTruckPositions
            : {},
        livePlayerScenery:
          rt.livePlayerScenery && typeof rt.livePlayerScenery === 'object'
            ? rt.livePlayerScenery
            : null,
      };
    })(),
    business: (() => {
      const rb = raw.business;
      if (!rb || typeof rb !== 'object') return rb;
      return {
        ...rb,
        hiredServices: normalizeHiredServices((rb as { hiredServices?: unknown }).hiredServices),
        primaryReadinessOutcome:
          rb.primaryReadinessOutcome === 'prepared' ||
          rb.primaryReadinessOutcome === 'stumbling' ||
          rb.primaryReadinessOutcome === 'lucky_success'
            ? rb.primaryReadinessOutcome
            : undefined,
        primaryCompetenceAtStart:
          typeof rb.primaryCompetenceAtStart === 'number' && Number.isFinite(rb.primaryCompetenceAtStart)
            ? Math.max(0, Math.min(100, Math.round(rb.primaryCompetenceAtStart)))
            : undefined,
        ownedPlots: Array.isArray(rb.ownedPlots)
          ? rb.ownedPlots.map((p) => ({
              ...p,
              unpreparedOutcome:
                p.unpreparedOutcome === 'prepared' ||
                p.unpreparedOutcome === 'stumbling' ||
                p.unpreparedOutcome === 'lucky_success'
                  ? p.unpreparedOutcome
                  : undefined,
              competenceScoreAtStart:
                typeof p.competenceScoreAtStart === 'number' && Number.isFinite(p.competenceScoreAtStart)
                  ? Math.max(0, Math.min(100, Math.round(p.competenceScoreAtStart)))
                  : undefined,
              stumbleCount:
                typeof p.stumbleCount === 'number' && Number.isFinite(p.stumbleCount)
                  ? Math.max(0, Math.floor(p.stumbleCount))
                  : 0,
              lastStumbleDate: typeof p.lastStumbleDate === 'string' ? p.lastStumbleDate : null,
            }))
          : [],
      };
    })(),
    industryExperience: (() => {
      const validDomains: SkillDomainId[] = [
        'automotive',
        'gastronomy',
        'retail',
        'logistics',
        'agriculture',
        'it_digital',
        'management',
        'construction',
      ];
      const out: Partial<Record<SkillDomainId, number>> = {};
      const src = raw.industryExperience as Partial<Record<string, unknown>> | undefined;
      if (src && typeof src === 'object') {
        for (const d of validDomains) {
          const v = src[d];
          if (typeof v === 'number' && Number.isFinite(v)) {
            out[d] = Math.max(0, Math.min(100, Math.round(v * 10) / 10));
          }
        }
      }
      return out;
    })(),
    uberDriver: raw.uberDriver
      ? {
          ...raw.uberDriver,
          isOnline: typeof raw.uberDriver.isOnline === 'boolean' ? raw.uberDriver.isOnline : false,
          acceptanceRatePct:
            typeof raw.uberDriver.acceptanceRatePct === 'number' &&
            Number.isFinite(raw.uberDriver.acceptanceRatePct)
              ? Math.max(0, Math.min(100, Math.round(raw.uberDriver.acceptanceRatePct * 10) / 10))
              : 100,
          totalRidesAccepted:
            typeof raw.uberDriver.totalRidesAccepted === 'number' &&
            Number.isFinite(raw.uberDriver.totalRidesAccepted)
              ? Math.max(0, Math.round(raw.uberDriver.totalRidesAccepted))
              : raw.uberDriver.totalRidesCompleted || 0,
          totalRidesCancelled:
            typeof raw.uberDriver.totalRidesCancelled === 'number' &&
            Number.isFinite(raw.uberDriver.totalRidesCancelled)
              ? Math.max(0, Math.round(raw.uberDriver.totalRidesCancelled))
              : 0,
          medicalExamPassed: Boolean(raw.uberDriver.medicalExamPassed),
          psychExamPassed: Boolean(raw.uberDriver.psychExamPassed),
          taxiLicenseActive: Boolean(raw.uberDriver.taxiLicenseActive),
          accountVerifiedActive: Boolean(raw.uberDriver.accountVerifiedActive),
          cooperationMode:
            raw.uberDriver.cooperationMode === 'taxi_license' ||
            raw.uberDriver.cooperationMode === 'fleet_partner'
              ? raw.uberDriver.cooperationMode
              : 'none',
        }
      : undefined,
    automotivePortals: raw.automotivePortals,
    p2pCarRental: raw.p2pCarRental
      ? {
          offers: typeof raw.p2pCarRental.offers === 'object' && raw.p2pCarRental.offers ? raw.p2pCarRental.offers : {},
          inquiries: Array.isArray(raw.p2pCarRental.inquiries) ? raw.p2pCarRental.inquiries : [],
          activeRentals: Array.isArray(raw.p2pCarRental.activeRentals) ? raw.p2pCarRental.activeRentals : [],
          completedHistory: Array.isArray(raw.p2pCarRental.completedHistory) ? raw.p2pCarRental.completedHistory : [],
          totalEarningsAllTime:
            typeof raw.p2pCarRental.totalEarningsAllTime === 'number'
              ? Math.max(0, raw.p2pCarRental.totalEarningsAllTime)
              : 0,
        }
      : undefined,
    healthAndWelfare: getHealthAndWelfareState(raw),
    suspiciousBankDepositCount:
      typeof raw.suspiciousBankDepositCount === 'number' && Number.isFinite(raw.suspiciousBankDepositCount)
        ? Math.max(0, Math.floor(raw.suspiciousBankDepositCount))
        : 0,
    monthlyCashDepositsTotal:
      typeof raw.monthlyCashDepositsTotal === 'number' && Number.isFinite(raw.monthlyCashDepositsTotal)
        ? Math.max(0, Math.round(raw.monthlyCashDepositsTotal * 100) / 100)
        : 0,
    monthlyCashDepositsMonth:
      typeof raw.monthlyCashDepositsMonth === 'string' ? raw.monthlyCashDepositsMonth : safeDate.slice(0, 7),
    bankAccountBlockedUntilDate:
      typeof raw.bankAccountBlockedUntilDate === 'string' && raw.bankAccountBlockedUntilDate > safeDate
        ? raw.bankAccountBlockedUntilDate
        : null,
    bankAccountBlockReason:
      typeof raw.bankAccountBlockedUntilDate === 'string' &&
      raw.bankAccountBlockedUntilDate > safeDate &&
      typeof raw.bankAccountBlockReason === 'string'
        ? raw.bankAccountBlockReason
        : null,
    nbpNoDocDepositsRecentCount:
      typeof raw.nbpNoDocDepositsRecentCount === 'number' && Number.isFinite(raw.nbpNoDocDepositsRecentCount)
        ? Math.max(0, Math.floor(raw.nbpNoDocDepositsRecentCount))
        : 0,
    nbpNoDocDepositsRecentTotal:
      typeof raw.nbpNoDocDepositsRecentTotal === 'number' && Number.isFinite(raw.nbpNoDocDepositsRecentTotal)
        ? Math.max(0, Math.round(raw.nbpNoDocDepositsRecentTotal * 100) / 100)
        : 0,
    nbpNoDocLastDepositDate:
      typeof raw.nbpNoDocLastDepositDate === 'string' ? raw.nbpNoDocLastDepositDate : null,
    nbpAmlSuspicionLevel:
      typeof raw.nbpAmlSuspicionLevel === 'number' && Number.isFinite(raw.nbpAmlSuspicionLevel)
        ? Math.max(0, Math.min(100, Math.round(raw.nbpAmlSuspicionLevel)))
        : 0,
    militariaPurchaseHistory: normalizedMilitariaPurchaseHistory,
    equippedGear: normalizedEquippedGear,
    ...(() => {
      const validIds = new Set<string>(CLOTHING_SHOP_CATALOG.map((o) => o.id));
      const rawOwned = Array.isArray(raw.ownedOutfitIds) ? raw.ownedOutfitIds : [];
      const ownedSet = new Set<OutfitId>([DEFAULT_OUTFIT_ID]);
      for (const id of rawOwned) {
        if (typeof id === 'string' && validIds.has(id)) {
          ownedSet.add(id as OutfitId);
        }
      }
      const ownedOutfitIds = Array.from(ownedSet);
      const equippedOutfitId: OutfitId =
        typeof raw.equippedOutfitId === 'string' && ownedSet.has(raw.equippedOutfitId as OutfitId)
          ? (raw.equippedOutfitId as OutfitId)
          : DEFAULT_OUTFIT_ID;
      const outfitDisguiseUsedInvestigationId =
        typeof raw.outfitDisguiseUsedInvestigationId === 'string'
          ? raw.outfitDisguiseUsedInvestigationId
          : null;
      return {
        ownedOutfitIds,
        equippedOutfitId,
        outfitDisguiseUsedInvestigationId,
        modularWardrobe: normalizeModularWardrobe(
          raw.modularWardrobe,
          ownedOutfitIds,
          equippedOutfitId
        ),
      };
    })(),
    ...(() => {
      const validElec = new Set(ELECTRONICS_CATALOG.map((e) => e.id));
      const rawElec = raw.electronics;
      const ownedElec = Array.from(
        new Set(
          (Array.isArray(rawElec?.ownedIds) ? rawElec.ownedIds : []).filter(
            (id): id is string => typeof id === 'string' && validElec.has(id)
          )
        )
      );
      const maxPbCap = getPlayerPowerBankMaxCapacityPct(ownedElec);
      const pbCharge =
        typeof rawElec?.powerBankChargePct === 'number' && Number.isFinite(rawElec.powerBankChargePct)
          ? Math.max(0, Math.min(maxPbCap, Math.round(rawElec.powerBankChargePct)))
          : maxPbCap;

      const validGym = new Set(HOME_GYM_CATALOG.map((g) => g.id));
      const rawGym = raw.homeGym;
      const ownedGym = Array.from(
        new Set(
          (Array.isArray(rawGym?.ownedIds) ? rawGym.ownedIds : []).filter(
            (id): id is string => typeof id === 'string' && validGym.has(id)
          )
        )
      );

      const onlineOrders = Array.isArray(raw.onlineOrders)
        ? raw.onlineOrders.filter((o) => o && typeof o.id === 'string' && Array.isArray(o.items))
        : [];
      const forumComments = Array.isArray(raw.forumComments)
        ? raw.forumComments.filter((c) => c && typeof c.id === 'string' && typeof c.text === 'string')
        : [];
      const forumLikedIds = Array.isArray(raw.forumLikedIds)
        ? raw.forumLikedIds.filter((id): id is string => typeof id === 'string')
        : [];

      return {
        electronics: {
          ownedIds: ownedElec,
          powerBankChargePct: pbCharge,
          lastRemoteGigDate: typeof rawElec?.lastRemoteGigDate === 'string' ? rawElec.lastRemoteGigDate : null,
          remoteGigsToday: typeof rawElec?.remoteGigsToday === 'number' ? rawElec.remoteGigsToday : 0,
          spottedPhotosCount:
            typeof rawElec?.spottedPhotosCount === 'number' && Number.isFinite(rawElec.spottedPhotosCount)
              ? Math.max(0, Math.round(rawElec.spottedPhotosCount))
              : 0,
          spottedCarLog:
            rawElec?.spottedCarLog && typeof rawElec.spottedCarLog === 'object'
              ? (rawElec.spottedCarLog as Record<string, string>)
              : {},
        },
        homeGym: {
          ownedIds: ownedGym,
          totalHomeWorkouts: typeof rawGym?.totalHomeWorkouts === 'number' ? rawGym.totalHomeWorkouts : 0,
          lastWorkoutDate: typeof rawGym?.lastWorkoutDate === 'string' ? rawGym.lastWorkoutDate : null,
          workoutsToday: typeof rawGym?.workoutsToday === 'number' ? rawGym.workoutsToday : 0,
        },
        onlineOrders,
        forumComments,
        forumLikedIds,
      };
    })(),
    ...(() => {
      const validWatchIds = new Set<string>(WATCH_SHOP_CATALOG.map((w) => w.id));
      const rawOwnedW = Array.isArray(raw.ownedWatchIds) ? raw.ownedWatchIds : [];
      const ownedSet = new Set<WatchId>();
      for (const id of rawOwnedW) {
        if (typeof id === 'string' && validWatchIds.has(id)) {
          ownedSet.add(id as WatchId);
        }
      }
      const ownedWatchIds = Array.from(ownedSet);
      const equippedWatchId: WatchId | null =
        typeof raw.equippedWatchId === 'string' && ownedSet.has(raw.equippedWatchId as WatchId)
          ? (raw.equippedWatchId as WatchId)
          : null;
      return {
        ownedWatchIds,
        equippedWatchId,
      };
    })(),
    ownedBikes: normalizedOwnedBikes,
    selectedBikeId: normalizedSelectedBikeId,
    isRidingBikeInLive: Boolean(raw.isRidingBikeInLive) && Boolean(normalizedSelectedBikeId),
    workCommuteMode:
      raw.workCommuteMode === 'bike' && normalizedOwnedBikes.length > 0 ? 'bike' : 'walk',
    atmDailyUsage: normalizedAtm,
    blikRequests: Array.isArray(raw.blikRequests)
      ? (raw.blikRequests as Partial<BlikRequestRecord>[])
          .filter(
            (r): r is BlikRequestRecord =>
              Boolean(r && typeof r.id === 'string' && typeof r.senderName === 'string' && typeof r.amount === 'number')
          )
          .slice(0, 40)
          .map((r) => ({
            id: r.id,
            senderName: r.senderName,
            contactGroup: r.contactGroup === 'rodzice' ? 'rodzice' : 'znajomi',
            amount: Math.max(0, Math.round(r.amount * 100) / 100),
            remaining: Math.max(0, Math.round((typeof r.remaining === 'number' ? r.remaining : 0) * 100) / 100),
            reason: typeof r.reason === 'string' ? r.reason : 'Przelew BLIK',
            date: typeof r.date === 'string' ? r.date : safeDate,
            status: r.status === 'repaid' ? 'repaid' : r.status === 'rejected' ? 'rejected' : 'approved',
          }))
      : [],
    legal: normalizedLegal,
    hasDrivingLicense: Boolean(raw.hasDrivingLicense),
    drivingLicenseDate:
      typeof raw.drivingLicenseDate === 'string' ? raw.drivingLicenseDate : undefined,
    unlicensedStopsCount:
      typeof raw.unlicensedStopsCount === 'number' && Number.isFinite(raw.unlicensedStopsCount)
        ? Math.max(0, Math.floor(raw.unlicensedStopsCount))
        : 0,
    drivingControlHistory: Array.isArray(raw.drivingControlHistory)
      ? (raw.drivingControlHistory as DrivingControlLogEntry[])
          .filter(
            (e): e is DrivingControlLogEntry =>
              Boolean(e && typeof e.id === 'string' && typeof e.date === 'string' && typeof e.reason === 'string')
          )
          .slice(0, 50)
      : [],
    realEstate: normalizedRealEstate,
    selectedCarId: reconciledSelectedCarId,
    parkedVehiclePos: normalizedParkedPos,
    intoxicationLevel: normalizedIntox,
    hydrationSoberMinutes: normalizedHydration,
    restLevel: normalizedRest,
    anxietyLevel: normalizedAnxiety,
    lastWorkedShiftDate: normalizedLastWorkedShiftDate,
    accruedWorkPayNet: normalizedAccruedWorkPayNet,
    accruedWorkShiftsCount: normalizedAccruedWorkShiftsCount,
    accruedWorkJobId: normalizedAccruedWorkJobId,
    lastSalaryPaidMonth: normalizedLastSalaryPaidMonth,
    fitnessLevel: normalizedFitness,
    gymMembershipUntilDate:
      typeof raw.gymMembershipUntilDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.gymMembershipUntilDate)
        ? raw.gymMembershipUntilDate
        : null,
    prison: normalizedPrisonState,
    backpack: normalizedBackpack,
    strippedPartsInventory: Array.isArray(raw.strippedPartsInventory)
      ? raw.strippedPartsInventory.filter(
          (p) =>
            Boolean(
              p &&
                typeof p.id === 'string' &&
                typeof p.carLabel === 'string' &&
                typeof p.cashValue === 'number' &&
                Array.isArray(p.partsNames)
            )
        )
      : [],
    chopShopDeliveriesCount:
      typeof raw.chopShopDeliveriesCount === 'number' && Number.isFinite(raw.chopShopDeliveriesCount)
        ? Math.max(0, Math.floor(raw.chopShopDeliveriesCount))
        : 0,
    chopShopEarningsTotal:
      typeof raw.chopShopEarningsTotal === 'number' && Number.isFinite(raw.chopShopEarningsTotal)
        ? Math.max(0, Math.round(raw.chopShopEarningsTotal))
        : 0,
    strippedPartsTotalEarned:
      typeof raw.strippedPartsTotalEarned === 'number' && Number.isFinite(raw.strippedPartsTotalEarned)
        ? Math.max(0, Math.round(raw.strippedPartsTotalEarned))
        : 0,
    pursuitHistory: Array.isArray(raw.pursuitHistory)
      ? raw.pursuitHistory
          .filter((p) => Boolean(p && typeof p.id === 'string' && typeof p.carLabel === 'string'))
          .slice(0, 40)
      : [],
    fridgeItems: normalizedFridgeItems,
    underBedGear: normalizedUnderBedGear,
    inventory: normalizedInventory,
    dailyEnergolUsage: normalizedDailyEnergol,
    recentCrimeInStolenOrLoot: Boolean(raw.recentCrimeInStolenOrLoot),
    activeDrive: normalizedActiveDrive,
    currentTimeMinutes: normalizeTimeMinutes(raw.currentTimeMinutes),
    timeSpeed: clampTimeSpeed(raw.timeSpeed),
    carsCatalogVersion: CURRENT_CARS_CATALOG_VERSION,
    savingsBalance: typeof raw.savingsBalance === 'number' ? raw.savingsBalance : 0,
    activePhoneId: raw.activePhoneId || DEFAULT_PHONE_ID,
    phoneScale: (
      raw.phoneScale === 'normal' || raw.phoneScale === 'medium' || raw.phoneScale === 'compact'
        ? raw.phoneScale
        : 'normal'
    ) as PhoneDisplayScale,
    phoneWallpaper:
      typeof raw.phoneWallpaper === 'string' && raw.phoneWallpaper.trim().length > 0
        ? raw.phoneWallpaper
        : 'preset:blue_violet',
    installedPhoneApps: Array.isArray(raw.installedPhoneApps)
      ? Array.from(
          new Set(
            raw.installedPhoneApps.filter(
              (id): id is string => typeof id === 'string' && id.trim().length > 0
            )
          )
        )
      : [],
    ...(() => {
      const normalizedOwnedIds =
        Array.isArray(raw.ownedPhoneIds) && raw.ownedPhoneIds.length > 0
          ? Array.from(new Set(raw.ownedPhoneIds.filter((id): id is string => typeof id === 'string' && id.length > 0)))
          : [DEFAULT_PHONE_ID];
      const safeActiveId = raw.activePhoneId || normalizedOwnedIds[0] || DEFAULT_PHONE_ID;
      if (!normalizedOwnedIds.includes(safeActiveId)) {
        normalizedOwnedIds.push(safeActiveId);
      }

      const rawPhoneRecords = Array.isArray(raw.ownedPhones) ? raw.ownedPhones : [];
      const recordById = new Map<string, OwnedPhoneRecord>();

      for (const item of rawPhoneRecords) {
        if (!item || typeof item.phoneId !== 'string') continue;
        const model = getPhoneById(item.phoneId);
        const colorSpec = getPhoneColorById(item.colorId);
        const insuranceTier: PhoneInsuranceTier =
          item.insuranceTier === 'standard' || item.insuranceTier === 'premium'
            ? item.insuranceTier
            : 'brak';
        const batteryHealthPct =
          typeof item.batteryHealthPct === 'number' && Number.isFinite(item.batteryHealthPct)
            ? Math.max(50, Math.min(100, Math.round(item.batteryHealthPct * 100) / 100))
            : 100;
        const maxChargeCapPct =
          typeof item.maxChargeCapPct === 'number' && Number.isFinite(item.maxChargeCapPct)
            ? Math.max(70, Math.min(100, Math.round(item.maxChargeCapPct)))
            : calculatePhoneMaxChargeCap(batteryHealthPct);
        const screenBurnIn = Boolean(item.screenBurnIn);
        const screenBurnInSeverity = screenBurnIn
          ? typeof item.screenBurnInSeverity === 'number' && Number.isFinite(item.screenBurnInSeverity)
            ? Math.max(20, Math.min(100, Math.round(item.screenBurnInSeverity)))
            : 45
          : 0;
        recordById.set(model.id, {
          phoneId: model.id,
          colorId: colorSpec.id as PhoneColorId,
          insuranceTier,
          batteryHealthPct,
          maxChargeCapPct: batteryHealthPct >= 80 ? 100 : Math.min(maxChargeCapPct, calculatePhoneMaxChargeCap(batteryHealthPct)),
          screenBurnIn,
          screenBurnInSeverity,
          usageMinutes:
            typeof item.usageMinutes === 'number' && Number.isFinite(item.usageMinutes)
              ? Math.max(0, Math.round(item.usageMinutes))
              : 0,
          carChargeMinutes:
            typeof item.carChargeMinutes === 'number' && Number.isFinite(item.carChargeMinutes)
              ? Math.max(0, Math.round(item.carChargeMinutes))
              : 0,
          zeroDrainCount:
            typeof item.zeroDrainCount === 'number' && Number.isFinite(item.zeroDrainCount)
              ? Math.max(0, Math.round(item.zeroDrainCount))
              : 0,
          purchaseDate:
            typeof item.purchaseDate === 'string' && item.purchaseDate.length >= 10
              ? item.purchaseDate
              : raw.currentDate || '2026-09-01',
          purchasePricePaid:
            typeof item.purchasePricePaid === 'number' && Number.isFinite(item.purchasePricePaid)
              ? Math.max(0, Math.round(item.purchasePricePaid))
              : model.price + colorSpec.surcharge,
          standardClaimRejectedBattery: Boolean(item.standardClaimRejectedBattery),
          standardClaimRejectedScreen: Boolean(item.standardClaimRejectedScreen),
          lastClaimRejectionReason:
            typeof item.lastClaimRejectionReason === 'string'
              ? item.lastClaimRejectionReason
              : null,
        });
      }

      for (const pid of normalizedOwnedIds) {
        if (!recordById.has(pid)) {
          const model = getPhoneById(pid);
          recordById.set(pid, {
            phoneId: model.id,
            colorId: DEFAULT_PHONE_COLOR_ID,
            insuranceTier: 'brak',
            batteryHealthPct: 100,
            maxChargeCapPct: 100,
            screenBurnIn: false,
            screenBurnInSeverity: 0,
            usageMinutes: 0,
            carChargeMinutes: 0,
            zeroDrainCount: 0,
            purchaseDate: raw.currentDate || '2026-09-01',
            purchasePricePaid: model.price,
            standardClaimRejectedBattery: false,
            standardClaimRejectedScreen: false,
            lastClaimRejectionReason: null,
          });
        }
      }

      const normalizedOwnedPhones = Array.from(recordById.values());
      const activeRecord = recordById.get(safeActiveId) ?? normalizedOwnedPhones[0];
      const activeCapPct = activeRecord?.maxChargeCapPct ?? 100;

      const inZakladKarny =
        normalizedLegal.status === 'SKAZANY' &&
        Boolean(normalizedLegal.prisonSentence && normalizedLegal.prisonSentence.remainingMinutes > 0);
      const rawLoc = raw.playerLocation as Partial<PlayerLocationState> | undefined;
      let zone: PlayerLocationZone =
        rawLoc?.zone === 'dom' ||
        rawLoc?.zone === 'budynek' ||
        rawLoc?.zone === 'zewnatrz' ||
        rawLoc?.zone === 'auto' ||
        rawLoc?.zone === 'wiezienie'
          ? rawLoc.zone
          : 'dom';
      if (inZakladKarny) {
        zone = 'wiezienie';
      } else if (normalizedActiveDrive?.isDriving) {
        zone = 'auto';
      } else if (zone === 'wiezienie') {
        zone = 'dom';
      } else if (zone === 'auto' && rawOwnedCars.length === 0 && !normalizedActiveDrive?.isDriving) {
        zone = 'zewnatrz';
      }

      const defaultX = zone === 'wiezienie' ? 145 : zone === 'zewnatrz' || zone === 'budynek' ? 520 : 186;
      const defaultY = zone === 'wiezienie' ? 155 : zone === 'zewnatrz' || zone === 'budynek' ? 382 : 120;
      const normalizedLoc: PlayerLocationState = {
        zone,
        ...(typeof rawLoc?.label === 'string' && rawLoc.label.trim().length > 0
          ? { label: rawLoc.label.trim() }
          : {}),
        x:
          typeof rawLoc?.x === 'number' && Number.isFinite(rawLoc.x)
            ? Math.round(rawLoc.x)
            : defaultX,
        y:
          typeof rawLoc?.y === 'number' && Number.isFinite(rawLoc.y)
            ? Math.round(rawLoc.y)
            : defaultY,
      };

      const batteryPct =
        typeof raw.phoneBatteryPct === 'number' && Number.isFinite(raw.phoneBatteryPct)
          ? Math.max(0, Math.min(activeCapPct, Math.round(raw.phoneBatteryPct * 10000) / 10000))
          : activeCapPct;

      let chargeSource: PhoneChargeSource =
        raw.phoneChargeSource === 'dom' ||
        raw.phoneChargeSource === 'budynek' ||
        raw.phoneChargeSource === 'auto' ||
        raw.phoneChargeSource === 'brak'
          ? raw.phoneChargeSource
          : Boolean(raw.phoneCharging)
            ? zone === 'auto'
              ? 'auto'
              : zone === 'budynek'
                ? 'budynek'
                : 'dom'
            : 'brak';

      if (
        batteryPct >= activeCapPct - 0.05 ||
        zone === 'wiezienie' ||
        zone === 'zewnatrz' ||
        (chargeSource === 'dom' && zone !== 'dom') ||
        (chargeSource === 'budynek' && zone !== 'budynek') ||
        (chargeSource === 'auto' && zone !== 'auto')
      ) {
        chargeSource = 'brak';
      }

      return {
        ownedPhoneIds: normalizedOwnedIds,
        ownedPhones: normalizedOwnedPhones,
        playerLocation: normalizedLoc,
        phoneBatteryPct: batteryPct,
        phoneChargeSource: chargeSource,
        phoneCharging: chargeSource !== 'brak',
      };
    })(),
    ownedCars: reconciledOwnedCars,
    carKeySettings: normalizeCarKeySettings(raw.carKeySettings),
    mechanicOrders: Array.isArray(raw.mechanicOrders)
      ? raw.mechanicOrders
          .filter((o) => o && typeof o.id === 'string' && typeof o.carId === 'string')
          .slice(0, 30)
      : [],
    olxListings: needsCarWipe
      ? generateOlxListings(raw.currentDate || '2026-09-01', 15)
      : normalizedOlx,
    savedModelConfigs:
      raw.savedModelConfigs && typeof raw.savedModelConfigs === 'object'
        ? raw.savedModelConfigs
        : {},
    callHistory: Array.isArray(raw.callHistory) ? raw.callHistory : [],
    aiThreads: cleanedThreads,
    phoneNotes: Array.isArray(raw.phoneNotes)
      ? raw.phoneNotes
      : [
          {
            id: 'note_init',
            title: 'Plan finansowy',
            content: 'Oszczędzać na pierwszy samochód po 18-tce i nie wpaść w chwilówki.',
            updatedDate: raw.currentDate || '2026-09-01',
          },
        ],
    galleryPhotos: Array.isArray(raw.galleryPhotos) ? raw.galleryPhotos.slice(0, 50) : [],
    restrainedCaptives: Array.isArray(raw.restrainedCaptives)
      ? (raw.restrainedCaptives as Partial<RestrainedCaptiveRecord>[])
          .filter(
            (c): c is RestrainedCaptiveRecord =>
              Boolean(c && typeof c.id === 'string' && typeof c.name === 'string')
          )
          .map((c) => {
            const restraint: RestraintMode =
              c.restraint === 'hands' || c.restraint === 'legs' || c.restraint === 'hands_and_legs'
                ? c.restraint
                : 'hands_and_legs';
            const location: RestrainedCaptiveLocation =
              c.location === 'escorting' ||
              c.location === 'backseat' ||
              c.location === 'trunk' ||
              c.location === 'home'
                ? c.location
                : 'backseat';
            return {
              ...c,
              age: typeof c.age === 'number' && Number.isFinite(c.age) ? c.age : 32,
              shirtHex: typeof c.shirtHex === 'string' ? c.shirtHex : '#334155',
              hairHex: typeof c.hairHex === 'string' ? c.hairHex : '#1e293b',
              skinHex: typeof c.skinHex === 'string' ? c.skinHex : '#f1c27d',
              restraint,
              location,
              cashOnHand: typeof c.cashOnHand === 'number' && Number.isFinite(c.cashOnHand) ? Math.max(0, c.cashOnHand) : 0,
              cashTaken: Boolean(c.cashTaken),
              bankBalancePln:
                typeof c.bankBalancePln === 'number' && Number.isFinite(c.bankBalancePln)
                  ? Math.max(0, c.bankBalancePln)
                  : 0,
              onlineLoanMaxPln:
                typeof c.onlineLoanMaxPln === 'number' && Number.isFinite(c.onlineLoanMaxPln)
                  ? Math.max(0, c.onlineLoanMaxPln)
                  : 4000,
              onlineLoanTaken: Boolean(c.onlineLoanTaken),
              phoneStolen: Boolean(c.phoneStolen),
              capturedDate: typeof c.capturedDate === 'string' ? c.capturedDate : safeDate,
              capturedTimeMinutes:
                typeof c.capturedTimeMinutes === 'number' && Number.isFinite(c.capturedTimeMinutes)
                  ? normalizeTimeMinutes(c.capturedTimeMinutes)
                  : 720,
            };
          })
          .slice(0, 12)
      : [],
    murderCount:
      typeof raw.murderCount === 'number' && Number.isFinite(raw.murderCount)
        ? Math.max(0, Math.floor(raw.murderCount))
        : 0,
    newsArticles: Array.isArray(raw.newsArticles)
      ? (raw.newsArticles as Partial<PlayerNewsArticle>[])
          .filter(
            (a): a is PlayerNewsArticle =>
              Boolean(a && typeof a.id === 'string' && typeof a.title === 'string' && typeof a.body === 'string')
          )
          .map((a) => ({
            id: a.id,
            date: typeof a.date === 'string' ? a.date : safeDate,
            category: (
              a.category === 'police_dui' || a.category === 'court' ? a.category : 'general'
            ) as PlayerNewsArticle['category'],
            source: typeof a.source === 'string' ? a.source : 'Kronika Policyjna · Portal Miejski 24',
            title: a.title,
            body: a.body,
            promile:
              typeof a.promile === 'number' && Number.isFinite(a.promile)
                ? Math.max(0, Math.round(a.promile * 100) / 100)
                : undefined,
            carLabel: typeof a.carLabel === 'string' ? a.carLabel : undefined,
            urgent: Boolean(a.urgent),
          }))
          .slice(0, 30)
      : [],
    safeState:
      raw.safeState && typeof raw.safeState === 'object'
        ? {
            ownedSafeId:
              typeof (raw.safeState as { ownedSafeId?: unknown }).ownedSafeId === 'string'
                ? ((raw.safeState as { ownedSafeId: string }).ownedSafeId as SaveGame['safeState'] extends infer S
                    ? S extends { ownedSafeId: infer I }
                      ? I
                      : never
                    : never)
                : null,
            storedCash:
              typeof (raw.safeState as { storedCash?: unknown }).storedCash === 'number' &&
              Number.isFinite((raw.safeState as { storedCash: number }).storedCash)
                ? Math.max(0, Math.round((raw.safeState as { storedCash: number }).storedCash))
                : 0,
            purchasedAtDate:
              typeof (raw.safeState as { purchasedAtDate?: unknown }).purchasedAtDate === 'string'
                ? (raw.safeState as { purchasedAtDate: string }).purchasedAtDate
                : undefined,
          }
        : { ownedSafeId: null, storedCash: 0 },
    manufacturing:
      raw.manufacturing && typeof raw.manufacturing === 'object'
        ? {
            ...(raw.manufacturing as NonNullable<SaveGame['manufacturing']>),
            hiredServices: normalizeHiredServices(
              (raw.manufacturing as { hiredServices?: unknown }).hiredServices
            ),
          }
        : null,
    jobCareer:
      raw.jobCareer && typeof raw.jobCareer === 'object' && !Array.isArray(raw.jobCareer)
        ? (raw.jobCareer as SaveGame['jobCareer'])
        : {},
    wholesaleContraband: Array.isArray(raw.wholesaleContraband)
      ? (raw.wholesaleContraband as SaveGame['wholesaleContraband'])!.filter(
          (w) => w && typeof w.id === 'string' && typeof w.kg === 'number' && w.kg > 0
        )
      : [],
    borderCrossingStats:
      raw.borderCrossingStats && typeof raw.borderCrossingStats === 'object'
        ? (raw.borderCrossingStats as SaveGame['borderCrossingStats'])
        : undefined,
    robberyReports: Array.isArray(raw.robberyReports)
      ? (raw.robberyReports as SaveGame['robberyReports'])!.filter(
          (r) => r && typeof r.id === 'string' && typeof r.date === 'string'
        ).slice(0, 20)
      : [],
    psychoactive:
      raw.psychoactive && typeof raw.psychoactive === 'object'
        ? (raw.psychoactive as SaveGame['psychoactive'])
        : undefined,
    careerEnded:
      raw.careerEnded &&
      typeof raw.careerEnded === 'object' &&
      ['fatal_car_crash', 'murdered_in_robbery', 'substance_overdose', 'organ_failure', 'medical_complication'].includes(
        String((raw.careerEnded as { reason?: string }).reason)
      )
        ? (raw.careerEnded as SaveGame['careerEnded'])
        : null,
    happiness:
      typeof raw.happiness === 'number' && Number.isFinite(raw.happiness)
        ? Math.max(0, Math.min(100, Math.round(raw.happiness)))
        : 35,
    happinessStageLabel: (() => {
      const val =
        typeof raw.happiness === 'number' && Number.isFinite(raw.happiness)
          ? Math.max(0, Math.min(100, Math.round(raw.happiness)))
          : 35;
      return getHappinessStageInfo(val, raw.substances as StreetSubstanceState | undefined).displayLabel;
    })(),
    startingHappinessMood: (
      raw.startingHappinessMood === 'depressive' ||
      raw.startingHappinessMood === 'sad' ||
      raw.startingHappinessMood === 'moderate' ||
      raw.startingHappinessMood === 'neutral' ||
      raw.startingHappinessMood === 'improved' ||
      raw.startingHappinessMood === 'smiling' ||
      raw.startingHappinessMood === 'random'
        ? raw.startingHappinessMood
        : 'random'
    ) as StartingHappinessMood,
    happinessHistory: Array.isArray(raw.happinessHistory)
      ? (raw.happinessHistory as Partial<HappinessHistoryEntry>[])
          .filter(
            (e): e is HappinessHistoryEntry =>
              Boolean(e && typeof e.id === 'string' && typeof e.reason === 'string')
          )
          .slice(0, 20)
          .map((e) => ({
            id: e.id,
            date: typeof e.date === 'string' ? e.date : safeDate,
            delta: typeof e.delta === 'number' && Number.isFinite(e.delta) ? Math.round(e.delta) : 0,
            newValue:
              typeof e.newValue === 'number' && Number.isFinite(e.newValue)
                ? Math.max(0, Math.min(100, Math.round(e.newValue)))
                : 35,
            stageLabel: typeof e.stageLabel === 'string' ? e.stageLabel : 'Umiarkowany',
            stageEmoji: typeof e.stageEmoji === 'string' ? e.stageEmoji : '😐',
            reason: e.reason,
            synthetic: Boolean(e.synthetic),
          }))
      : [],
    lastHappinessNotice:
      raw.lastHappinessNotice &&
      typeof raw.lastHappinessNotice === 'object' &&
      typeof (raw.lastHappinessNotice as Partial<HappinessNotice>).id === 'string'
        ? (raw.lastHappinessNotice as HappinessNotice)
        : null,
    idleDaysCount:
      typeof raw.idleDaysCount === 'number' && Number.isFinite(raw.idleDaysCount)
        ? Math.max(0, Math.round(raw.idleDaysCount))
        : 0,
    lastMeaningfulActivityDate:
      typeof raw.lastMeaningfulActivityDate === 'string' ? raw.lastMeaningfulActivityDate : safeDate,
    instagramFollowerMilestonesClaimed: Array.isArray(raw.instagramFollowerMilestonesClaimed)
      ? raw.instagramFollowerMilestonesClaimed
          .filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
          .slice(0, 12)
      : [],
    substances: (() => {
      const base = createInitialSubstanceState();
      const rs = raw.substances as Partial<StreetSubstanceState> | undefined;
      if (!rs || typeof rs !== 'object') return base;
      const firstDate = typeof rs.firstPowderUseDate === 'string' ? rs.firstPowderUseDate : null;
      const months = firstDate ? diffMonthsFloatISO(firstDate, safeDate) : 0;
      const candidate: StreetSubstanceState = {
        backpack: {
          cannabisGrams: roundGrams(Number(rs.backpack?.cannabisGrams) || 0),
          whitePowderGrams: roundGrams(Number(rs.backpack?.whitePowderGrams) || 0),
        },
        underBedStash: {
          cannabisGrams: roundGrams(Number(rs.underBedStash?.cannabisGrams) || 0),
          whitePowderGrams: roundGrams(Number(rs.underBedStash?.whitePowderGrams) || 0),
        },
        cannabisPhaseMinutesLeft: Math.max(0, Math.round(Number(rs.cannabisPhaseMinutesLeft) || 0)),
        cannabisEuphoriaActive: Boolean(rs.cannabisEuphoriaActive),
        cannabisSessionGrams: roundGrams(Number(rs.cannabisSessionGrams) || 0),
        cannabisLastDoseMinutesAgo: Math.max(
          0,
          Math.min(9999, Math.round(Number(rs.cannabisLastDoseMinutesAgo) ?? 9999))
        ),
        powderPhaseMinutesLeft: Math.max(0, Math.round(Number(rs.powderPhaseMinutesLeft) || 0)),
        powderOverdoseActive: Boolean(rs.powderOverdoseActive),
        powderComedownMinutesLeft: Math.max(0, Math.round(Number(rs.powderComedownMinutesLeft) || 0)),
        powderRecentSessionGrams: roundGrams(Number(rs.powderRecentSessionGrams) || 0),
        powderLastDoseMinutesAgo: Math.max(
          0,
          Math.min(9999, Math.round(Number(rs.powderLastDoseMinutesAgo) ?? 9999))
        ),
        firstPowderUseDate: firstDate,
        monthsSinceFirstPowderUse: months,
        powderTotalGramsUsed: roundGrams(Number(rs.powderTotalGramsUsed) || 0),
        powderUsageMonthsCount: Math.max(0, Math.round(Number(rs.powderUsageMonthsCount) || 0)),
        powderTolerance: Math.max(0, Math.min(100, Number(rs.powderTolerance) || 0)),
        lastPowderUseDate: typeof rs.lastPowderUseDate === 'string' ? rs.lastPowderUseDate : null,
        abstinenceDays: Math.max(0, Math.round(Number(rs.abstinenceDays) || 0)),
        sceneryGrayscalePct: 0,
        sceneryContrastPct: 100,
        scenerySaturatePct: 100,
        wokeUpGroggyAndSad: Boolean(rs.wokeUpGroggyAndSad),
        wokeUpGroggyDate: typeof rs.wokeUpGroggyDate === 'string' ? rs.wokeUpGroggyDate : null,
        alleyDealsCount: Math.max(0, Math.round(Number(rs.alleyDealsCount) || 0)),
        lastAlleyDealDate: typeof rs.lastAlleyDealDate === 'string' ? rs.lastAlleyDealDate : null,
      };
      const vis = computeSubstanceVisuals(candidate, safeDate);
      return {
        ...candidate,
        sceneryGrayscalePct: vis.grayscalePct,
        sceneryContrastPct: vis.contrastPct,
        scenerySaturatePct: vis.saturatePct,
      };
    })(),
    instagram: (() => {
      const base = createInitialInstagramState(raw.playerName || 'Gracz');
      const rig = raw.instagram as Partial<InstagramState> | undefined;
      if (!rig || typeof rig !== 'object') return base;
      const validMotifs = new Set<InstagramMotifId>([
        'fast_cars',
        'cash',
        'luxury',
        'gambling_trading',
        'nightlife',
        'masked_dark',
        'fitness_chill',
      ]);
      const validDetails = new Set<InstagramDetailId>([
        'luxury_interior',
        'speed_200',
        'visible_plates',
        'night_drift_spot',
        'luxury_ebike',
        'cash_wads',
        'cash_bag',
        'balance_screen',
        'designer_shopping',
        'club_party',
        'masked_balaclava',
        'gym_physique',
      ]);
      const posts: InstagramPost[] = Array.isArray(rig.posts)
        ? rig.posts
            .filter(
              (p): p is InstagramPost =>
                Boolean(p && typeof p.id === 'string' && typeof p.imageDataUrl === 'string')
            )
            .slice(0, 24)
            .map((p) => ({
              id: p.id,
              imageDataUrl: p.imageDataUrl,
              source:
                p.source === 'external_upload' || p.source === 'game_gallery'
                  ? p.source
                  : 'game_snapshot',
              motifs: Array.isArray(p.motifs)
                ? p.motifs.filter((m): m is InstagramMotifId => validMotifs.has(m))
                : ['fitness_chill'],
              details: Array.isArray(p.details)
                ? p.details.filter((d): d is InstagramDetailId => validDetails.has(d))
                : [],
              faceVisibility: p.faceVisibility === 'face_hidden' ? 'face_hidden' : 'face_visible',
              timeOfDay: p.timeOfDay === 'night' ? 'night' : 'day',
              locationTag: typeof p.locationTag === 'string' ? p.locationTag : 'Centrum',
              caption: typeof p.caption === 'string' ? p.caption : '',
              hashtags: Array.isArray(p.hashtags)
                ? p.hashtags.filter((h): h is string => typeof h === 'string').slice(0, 12)
                : [],
              likesCount: Math.max(0, Math.round(Number(p.likesCount) || 0)),
              likedByMe: Boolean(p.likedByMe),
              comments: Array.isArray(p.comments)
                ? p.comments
                    .filter(
                      (c): c is InstagramComment =>
                        Boolean(c && typeof c.id === 'string' && typeof c.text === 'string')
                    )
                    .slice(0, 8)
                : [],
              createdDate: typeof p.createdDate === 'string' ? p.createdDate : safeDate,
              createdTimeMinutes:
                typeof p.createdTimeMinutes === 'number' && Number.isFinite(p.createdTimeMinutes)
                  ? normalizeTimeMinutes(p.createdTimeMinutes)
                  : 720,
              osintRiskDelta: Math.max(0, Math.round(Number(p.osintRiskDelta) || 0)),
              osintFlagSummary: typeof p.osintFlagSummary === 'string' ? p.osintFlagSummary : undefined,
            }))
        : [];
      return {
        handle:
          typeof rig.handle === 'string' && rig.handle.trim().length > 1
            ? rig.handle.trim()
            : createDefaultInstagramHandle(raw.playerName || 'Gracz'),
        bio: typeof rig.bio === 'string' ? rig.bio.slice(0, 140) : base.bio,
        avatarMode: rig.avatarMode === 'custom' && typeof rig.customAvatarDataUrl === 'string'
          ? 'custom'
          : 'character',
        customAvatarDataUrl:
          typeof rig.customAvatarDataUrl === 'string' ? rig.customAvatarDataUrl : null,
        followersCount: Math.max(10, Math.round(Number(rig.followersCount) || base.followersCount)),
        policeSurveillanceLevel: Math.max(
          0,
          Math.min(100, Math.round(Number(rig.policeSurveillanceLevel) || 0))
        ),
        osintNotes: Array.isArray(rig.osintNotes)
          ? rig.osintNotes.filter((n): n is string => typeof n === 'string').slice(0, 24)
          : [],
        posts,
      };
    })(),
    cryptoCard: undefined,
    judicialBanClearedV1: Boolean(raw.judicialBanClearedV1),
    schoolFriendCarCrew:
      raw.schoolFriendCarCrew && typeof raw.schoolFriendCarCrew === 'object'
        ? {
            unlocked: Boolean(raw.schoolFriendCarCrew.unlocked),
            active: Boolean(raw.schoolFriendCarCrew.active),
            triggeredDate:
              typeof raw.schoolFriendCarCrew.triggeredDate === 'string'
                ? raw.schoolFriendCarCrew.triggeredDate
                : undefined,
            triggeredCarLabel:
              typeof raw.schoolFriendCarCrew.triggeredCarLabel === 'string'
                ? raw.schoolFriendCarCrew.triggeredCarLabel
                : undefined,
            unreadOffer: Boolean(raw.schoolFriendCarCrew.unreadOffer),
            carsDeliveredCount:
              typeof raw.schoolFriendCarCrew.carsDeliveredCount === 'number' &&
              Number.isFinite(raw.schoolFriendCarCrew.carsDeliveredCount)
                ? Math.max(0, Math.round(raw.schoolFriendCarCrew.carsDeliveredCount))
                : 0,
            totalEarnedPln:
              typeof raw.schoolFriendCarCrew.totalEarnedPln === 'number' &&
              Number.isFinite(raw.schoolFriendCarCrew.totalEarnedPln)
                ? Math.max(0, Math.round(raw.schoolFriendCarCrew.totalEarnedPln * 100) / 100)
                : 0,
          }
        : undefined,
    motoCart: Array.isArray(raw.motoCart) ? raw.motoCart : [],
    motoOrders: Array.isArray(raw.motoOrders) ? raw.motoOrders : [],
    motoServiceOrders: Array.isArray(raw.motoServiceOrders) ? raw.motoServiceOrders : [],
    motoUsedListings:
      Array.isArray(raw.motoUsedListings) && raw.motoUsedListings.length > 0
        ? raw.motoUsedListings
        : generateMotoUsedListings(safeDate, 14),
    motoCenterStock:
      raw.motoCenterStock && typeof raw.motoCenterStock === 'object'
        ? { ...getDefaultStockMap(), ...raw.motoCenterStock }
        : getDefaultStockMap(),
    ownedMotoAccessories: Array.isArray(raw.ownedMotoAccessories)
      ? raw.ownedMotoAccessories.filter((x): x is string => typeof x === 'string')
      : [],
    activeFreightRental:
      raw.activeFreightRental &&
      typeof raw.activeFreightRental === 'object' &&
      typeof (raw.activeFreightRental as Partial<ActiveFreightRental>).vehicleId === 'string' &&
      typeof (raw.activeFreightRental as Partial<ActiveFreightRental>).expiresDate === 'string' &&
      (raw.activeFreightRental as Partial<ActiveFreightRental>).expiresDate! >= safeDate
        ? (raw.activeFreightRental as ActiveFreightRental)
        : null,
    internationalFreightStats:
      raw.internationalFreightStats && typeof raw.internationalFreightStats === 'object'
        ? {
            completedCount: Math.max(
              0,
              Math.round(Number((raw.internationalFreightStats as Partial<InternationalFreightStats>).completedCount) || 0)
            ),
            totalDistanceKm: Math.max(
              0,
              Math.round(Number((raw.internationalFreightStats as Partial<InternationalFreightStats>).totalDistanceKm) || 0)
            ),
            totalNetEarnedPln: Math.round(
              (Number((raw.internationalFreightStats as Partial<InternationalFreightStats>).totalNetEarnedPln) || 0) * 100
            ) / 100,
            totalFuelCostPln: Math.round(
              (Number((raw.internationalFreightStats as Partial<InternationalFreightStats>).totalFuelCostPln) || 0) * 100
            ) / 100,
            totalTollCostPln: Math.round(
              (Number((raw.internationalFreightStats as Partial<InternationalFreightStats>).totalTollCostPln) || 0) * 100
            ) / 100,
            totalRentalCostPln: Math.round(
              (Number((raw.internationalFreightStats as Partial<InternationalFreightStats>).totalRentalCostPln) || 0) * 100
            ) / 100,
            lastDeliveryDate:
              typeof (raw.internationalFreightStats as Partial<InternationalFreightStats>).lastDeliveryDate === 'string'
                ? (raw.internationalFreightStats as Partial<InternationalFreightStats>).lastDeliveryDate
                : undefined,
            recentDeliveries: Array.isArray(
              (raw.internationalFreightStats as Partial<InternationalFreightStats>).recentDeliveries
            )
              ? (raw.internationalFreightStats as InternationalFreightStats).recentDeliveries.slice(0, 20)
              : [],
          }
        : undefined,
    driverRobberyHistory: Array.isArray(raw.driverRobberyHistory)
      ? (raw.driverRobberyHistory as DriverRobberyCrimeRecord[])
          .filter((r) => Boolean(r && typeof r.id === 'string' && typeof r.plateNumber === 'string'))
          .slice(0, 60)
      : [],
    stolenVehicleRecords: Array.isArray(raw.stolenVehicleRecords)
      ? (raw.stolenVehicleRecords as StolenVehicleCrimeRecord[])
          .filter((r) => Boolean(r && typeof r.id === 'string' && typeof r.plateNumber === 'string'))
          .slice(0, 60)
      : [],
    stolenVictimPhones: Array.isArray(raw.stolenVictimPhones)
      ? (raw.stolenVictimPhones as Partial<StolenVictimPhoneRecord>[])
          .filter(
            (p): p is StolenVictimPhoneRecord =>
              Boolean(p && typeof p.id === 'string' && typeof p.victimName === 'string' && Array.isArray(p.relatives))
          )
          .slice(0, 30)
          .map((p) => ({
            id: p.id,
            victimName: p.victimName,
            phoneModel: typeof p.phoneModel === 'string' ? p.phoneModel : 'Smartfon ofiary',
            phoneValuePln: Math.max(200, Math.round(Number(p.phoneValuePln) || 650)),
            stolenDate: typeof p.stolenDate === 'string' ? p.stolenDate : safeDate,
            vehicleLabel: typeof p.vehicleLabel === 'string' ? p.vehicleLabel : 'Samochód',
            plateNumber: typeof p.plateNumber === 'string' ? p.plateNumber : '',
            policeTraceTriggered: Boolean(p.policeTraceTriggered),
            disposedStatus:
              p.disposedStatus === 'sold' || p.disposedStatus === 'discarded' ? p.disposedStatus : 'active',
            relatives: (p.relatives as Partial<VictimRelativeContact>[])
              .filter((r): r is VictimRelativeContact => Boolean(r && typeof r.id === 'string' && typeof r.name === 'string'))
              .slice(0, 5)
              .map((r) => ({
                id: r.id,
                name: r.name,
                relation: typeof r.relation === 'string' ? r.relation : 'Bliski',
                phoneHint: typeof r.phoneHint === 'string' ? r.phoneHint : '+48 5•• ••• •••',
                maxAmount: Math.max(100, Math.round(Number(r.maxAmount) || 500)),
                trustBias: Math.max(0.2, Math.min(0.95, Number(r.trustBias) || 0.65)),
                contacted: Boolean(r.contacted),
                status: r.status === 'accepted' || r.status === 'rejected' ? r.status : 'idle',
                requestedAmount: typeof r.requestedAmount === 'number' ? r.requestedAmount : undefined,
                receivedAmount: typeof r.receivedAmount === 'number' ? r.receivedAmount : undefined,
                pretextId: typeof r.pretextId === 'string' ? r.pretextId : undefined,
                sentText: typeof r.sentText === 'string' ? r.sentText : undefined,
                replyText: typeof r.replyText === 'string' ? r.replyText : undefined,
              })),
          }))
      : [],
    datingPortal: normalizeDatingPortalState(raw.datingPortal, raw as SaveGame),
  };
}

export function loadSlotsStore(): SaveSlotsStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY_STORE, slots: { 1: null, 2: null, 3: null } };
    const parsed = JSON.parse(raw) as Partial<SaveSlotsStore>;

    const assignedAcrossSlots = new Set<string>();
    let anyPeselMigrated = false;

    const normalizeSlotWithUniqueness = (slotRaw: SaveGame | null | undefined): SaveGame | null => {
      if (!slotRaw) return null;
      const hadValidUniquePesel =
        isValidPesel(slotRaw.pesel) && !assignedAcrossSlots.has(slotRaw.pesel);
      const hadUnassignedVehicleKeys =
        !slotRaw.carKeySettings ||
        (Array.isArray(slotRaw.ownedCars) && slotRaw.ownedCars.some((c) => !c?.keyProfile)) ||
        Boolean(slotRaw.hideout?.storedCars?.some((c) => !c?.keyProfile));
      const normalized = normalizeSaveGame(slotRaw, assignedAcrossSlots);
      if (normalized) {
        assignedAcrossSlots.add(normalized.pesel);
        if (!hadValidUniquePesel || normalized.pesel !== slotRaw.pesel || hadUnassignedVehicleKeys) {
          anyPeselMigrated = true;
        }
      }
      return normalized;
    };

    const store: SaveSlotsStore = {
      activeSlotId:
        parsed.activeSlotId === 1 || parsed.activeSlotId === 2 || parsed.activeSlotId === 3
          ? parsed.activeSlotId
          : null,
      slots: {
        1: normalizeSlotWithUniqueness(parsed.slots?.[1]),
        2: normalizeSlotWithUniqueness(parsed.slots?.[2]),
        3: normalizeSlotWithUniqueness(parsed.slots?.[3]),
      },
    };

    // Persist immediately if any legacy profile received its first permanent PESEL or car key profiles on load
    if (anyPeselMigrated) {
      persistSlotsStore(store);
    }

    return store;
  } catch {
    return { ...EMPTY_STORE, slots: { 1: null, 2: null, 3: null } };
  }
}

let lastQuotaWarnAt = 0;

function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: number };
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014
  );
}

function removeLocalStorageKeysByPrefix(prefixes: string[], exactKeys: string[]): number {
  let removed = 0;
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || k === STORAGE_KEY) continue;
      if (exactKeys.includes(k) || prefixes.some((p) => k.startsWith(p))) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) {
      localStorage.removeItem(k);
      removed += 1;
    }
  } catch {
    // ignore storage iteration errors
  }
  return removed;
}

function compactSaveForQuota(save: SaveGame, level: 'light' | 'aggressive'): SaveGame {
  const isAggressive = level === 'aggressive';
  const rec = save as unknown as Record<string, unknown>;
  const clone: Record<string, unknown> = { ...rec };

  // Trim bulky chronological logs while preserving balances, inventory, vehicles, and progression
  const arrayCaps: Record<string, number> = isAggressive
    ? {
        transactions: 60,
        casinoHistory: 20,
        repaymentHistory: 30,
        bikHistory: 25,
        creditApplications: 15,
        collectionNotices: 15,
        militariaPurchaseHistory: 15,
        notifications: 20,
        events: 30,
        galleryPhotos: 5,
      }
    : {
        transactions: 150,
        casinoHistory: 50,
        repaymentHistory: 60,
        bikHistory: 40,
        creditApplications: 30,
        collectionNotices: 25,
        militariaPurchaseHistory: 30,
        notifications: 40,
        events: 60,
        galleryPhotos: 15,
      };

  for (const [key, maxLen] of Object.entries(arrayCaps)) {
    const val = clone[key];
    if (Array.isArray(val) && val.length > maxLen) {
      clone[key] = val.slice(0, maxLen);
    }
  }

  // Strip unused duplicate perspectivesGallery arrays and, aggressively, inline base64 slices on owned cars
  if (Array.isArray(clone.ownedCars)) {
    clone.ownedCars = clone.ownedCars.map((carRaw) => {
      if (!carRaw || typeof carRaw !== 'object') return carRaw;
      const car = { ...(carRaw as Record<string, unknown>) };
      delete car.perspectivesGallery;
      if (isAggressive) {
        delete car.customPerspectives;
        if (car.config && typeof car.config === 'object') {
          const cfg = { ...(car.config as Record<string, unknown>) };
          if (typeof cfg.photoUrl === 'string' && cfg.photoUrl.startsWith('data:image/') && cfg.photoUrl.length > 20000) {
            delete cfg.photoUrl;
          }
          car.config = cfg;
        }
      }
      return car;
    });
  }

  // Trim oversized inline base64 image URLs from gallery photos on aggressive compaction
  if (isAggressive && Array.isArray(clone.galleryPhotos)) {
    clone.galleryPhotos = clone.galleryPhotos.filter((p) => {
      if (!p || typeof p !== 'object') return false;
      const dataUrl = (p as { dataUrl?: unknown }).dataUrl;
      return !(typeof dataUrl === 'string' && dataUrl.startsWith('data:image/') && dataUrl.length > 40000);
    });
  }

  // Trim Instagram post media arrays so inline images never choke save slots
  if (clone.instagram && typeof clone.instagram === 'object') {
    const ig = { ...(clone.instagram as Record<string, unknown>) };
    if (Array.isArray(ig.posts)) {
      const maxPosts = isAggressive ? 8 : 16;
      ig.posts = ig.posts.slice(0, maxPosts).map((pRaw) => {
        if (!pRaw || typeof pRaw !== 'object') return pRaw;
        const p = { ...(pRaw as Record<string, unknown>) };
        if (
          isAggressive &&
          typeof p.imageDataUrl === 'string' &&
          p.imageDataUrl.startsWith('data:image/') &&
          p.imageDataUrl.length > 60000
        ) {
          p.imageDataUrl = '';
        }
        return p;
      });
    }
    clone.instagram = ig;
  }

  // Strip massive inline base64 custom phone wallpaper only on aggressive compaction
  if (
    isAggressive &&
    typeof clone.phoneWallpaper === 'string' &&
    clone.phoneWallpaper.startsWith('data:image/') &&
    clone.phoneWallpaper.length > 60000
  ) {
    clone.phoneWallpaper = 'default';
  }

  return clone as unknown as SaveGame;
}

function compactStoreForQuota(store: SaveSlotsStore, level: 'light' | 'aggressive'): SaveSlotsStore {
  const nextSlots: Record<SlotId, SaveGame | null> = { 1: null, 2: null, 3: null };
  for (const sid of [1, 2, 3] as SlotId[]) {
    const slot = store.slots[sid];
    if (!slot) {
      nextSlots[sid] = null;
      continue;
    }
    // Compact inactive slots more strictly when hitting storage limits
    const slotLevel = level === 'aggressive' || sid !== store.activeSlotId ? level : 'light';
    nextSlots[sid] = compactSaveForQuota(slot, slotLevel);
  }
  return {
    activeSlotId: store.activeSlotId,
    slots: nextSlots,
  };
}

export function persistSlotsStore(store: SaveSlotsStore): void {
  const tryWrite = (payload: SaveSlotsStore): boolean => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  };

  try {
    tryWrite(store);
    lastQuotaWarnAt = 0;
    return;
  } catch (err) {
    if (!isQuotaExceededError(err)) {
      console.error('Failed to persist save slots to localStorage:', err);
      return;
    }
  }

  // Stage 1: Evict redundant localStorage caches (vehicle photo backups are already in IndexedDB)
  removeLocalStorageKeysByPrefix(['zs_veh_photo_bak_v1__'], ['moto_wiki_photo_cache_v1']);
  try {
    tryWrite(store);
    lastQuotaWarnAt = 0;
    return;
  } catch (err) {
    if (!isQuotaExceededError(err)) return;
  }

  // Stage 2: Evict bulky imported car perspective caches (kept in memory)
  removeLocalStorageKeysByPrefix(
    [],
    ['kz_car_imported_perspective_boards_v2', 'kz_car_custom_perspectives_gallery_v2']
  );
  try {
    tryWrite(store);
    lastQuotaWarnAt = 0;
    return;
  } catch (err) {
    if (!isQuotaExceededError(err)) return;
  }

  // Stage 3: Write a lightly compacted clone (never mutates live React state)
  try {
    tryWrite(compactStoreForQuota(store, 'light'));
    lastQuotaWarnAt = 0;
    return;
  } catch (err) {
    if (!isQuotaExceededError(err)) return;
  }

  // Stage 4: Write an aggressively compacted clone stripping oversized inline images & old logs
  try {
    tryWrite(compactStoreForQuota(store, 'aggressive'));
    lastQuotaWarnAt = 0;
    return;
  } catch (err) {
    const now = Date.now();
    if (now - lastQuotaWarnAt > 30000) {
      lastQuotaWarnAt = now;
      console.warn('localStorage quota exceeded even after cleanup and compaction; save deferred.', err);
    }
  }
}

export function exportSlotToJson(save: SaveGame): string {
  return JSON.stringify(save, null, 2);
}

export function parseImportedSlotJson(rawJson: string, targetSlotId: SlotId): { save?: SaveGame; error?: string } {
  try {
    const data = JSON.parse(rawJson) as Partial<SaveGame>;
    if (
      !data ||
      typeof data.playerName !== 'string' ||
      (typeof data.bankBalance !== 'number' && typeof data.balance !== 'number') ||
      typeof data.currentDate !== 'string' ||
      typeof data.birthDate !== 'string' ||
      !Array.isArray(data.transactions) ||
      !Array.isArray(data.market)
    ) {
      return { error: 'Plik JSON nie ma poprawnego formatu zapisu gry MY LIFE LAB.' };
    }

    const deadLock = isCharacterLockedDead(data.pesel, data.playerName, data.createdAt);
    if (deadLock) {
      return {
        error: `ZGON jest trwały: postać ${deadLock.playerName} zmarła dnia ${deadLock.deathDate} (${deadLock.causeLabel}). Nie można przywrócić kopii zapasowej.`,
      };
    }

    const otherSlotPesels = new Set<string>();
    try {
      const existingRaw = localStorage.getItem(STORAGE_KEY);
      if (existingRaw) {
        const existingStore = JSON.parse(existingRaw) as Partial<SaveSlotsStore>;
        for (const sid of [1, 2, 3] as SlotId[]) {
          if (sid === targetSlotId) continue;
          const otherPesel = existingStore.slots?.[sid]?.pesel;
          if (isValidPesel(otherPesel)) {
            otherSlotPesels.add(otherPesel);
          }
        }
      }
    } catch {
      // Ignore storage read error
    }

    const normalized = normalizeSaveGame(
      {
        ...(data as SaveGame),
        slotId: targetSlotId,
        lastSavedAt: new Date().toISOString(),
      },
      otherSlotPesels
    );
    return normalized ? { save: normalized } : { error: 'Nie udało się znormalizować zapisu.' };
  } catch {
    return { error: 'Nie udało się odczytać pliku JSON. Sprawdź poprawność pliku.' };
  }
}
