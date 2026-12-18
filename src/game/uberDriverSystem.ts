import { addDaysISO, formatPLN, getExactAge } from './catalog';
import { OwnedCar } from './cars';
import { awardSkillExperience } from './skillsExperience';
import { BankTransaction, SaveGame } from './types';
import {
  getResolvedLiveLocations,
  buildRoadDrivePath,
  LiveLocationId,
  LiveLocationSpec,
  MC_DX,
  MC_DY,
  Vec2,
} from './liveWorld';

export type UberServiceTier = 'UberX' | 'Uber Comfort' | 'Uber Black';

export type UberMapRegionId =
  | 'main_city'
  | 'new_city'
  | 'villages'
  | 'torun_slask'
  | 'coast'
  | 'mountains';

export interface UberMapAddress {
  id: LiveLocationId;
  name: string;
  shortName: string;
  streetAddress: string;
  districtLabel: string;
  regionId: UberMapRegionId;
  icon: string;
  x: number;
  y: number;
  curbX: number;
  curbY: number;
  carParkX: number;
  carParkY: number;
  carParkAngle: number;
}

export interface UberPassengerOrder {
  id: string;
  passengerName: string;
  passengerRating: number;
  passengerNote?: string;
  avatarColorHex: string;
  shirtHex: string;
  serviceTier: UberServiceTier;
  pickupLocationId: LiveLocationId;
  pickupName: string;
  pickupAddress: string;
  pickupX: number;
  pickupY: number;
  dropoffLocationId: LiveLocationId;
  dropoffName: string;
  dropoffAddress: string;
  dropoffX: number;
  dropoffY: number;
  routeWaypoints: Vec2[];
  distanceKm: number;
  estimatedMinutes: number;
  estimatedFarePln: number;
  expectedTipPln: number;
  isNightRide?: boolean;
}

export interface ActiveUberDriverRide extends UberPassengerOrder {
  stage: 'to_pickup' | 'to_dropoff';
  startedAtTimeMinutes: number;
  startedDate: string;
  pickedUpAtTimeMinutes?: number;
}

export interface UberCompletedRideRecord {
  id: string;
  date: string;
  timeLabel: string;
  passengerName: string;
  serviceTier: UberServiceTier;
  pickupName: string;
  pickupAddress: string;
  dropoffName: string;
  dropoffAddress: string;
  distanceKm: number;
  durationMin: number;
  baseFarePln: number;
  tipPln: number;
  partnerCommissionPln?: number;
  totalEarnedPln: number;
  ratingReceived: number;
  carCleanlinessAtRide?: number;
  dirtyCarPenaltyApplied?: boolean;
  isNightRide?: boolean;
}

export interface UberShiftSummary {
  ridesCompleted: number;
  earnedPln: number;
  startedDate: string;
  startedTimeLabel: string;
}

export interface UberEndedShiftSummary {
  ridesCompleted: number;
  earnedPln: number;
  endedDate: string;
  endedTimeLabel: string;
  acceptanceRatePct: number;
  driverRating: number;
}

export type UberCooperationMode = 'none' | 'taxi_license' | 'fleet_partner';

export interface UberFleetPartner {
  id: string;
  name: string;
  commissionPct: number;
  badge: string;
  description: string;
}

export const UBER_FLEET_PARTNERS: UberFleetPartner[] = [
  {
    id: 'ecodrive_partner',
    name: 'EcoDrive Partner Polska',
    commissionPct: 10,
    badge: 'Najniższa prowizja (10%)',
    description:
      'Rozliczenie B2C bez zakładania działalności. Prowizja partnera 10% od stawki bazowej kursu, szybkie wypłaty na konto mBank.',
  },
  {
    id: 'flota_centralna',
    name: 'Flota Centralna Partner',
    commissionPct: 12,
    badge: 'Polecany w Metropolii',
    description:
      'Pełny pakiet dokumentów TAXI podpięty pod flotę, rozliczenie po każdym kursie prosto na konto bankowe (prowizja 12%).',
  },
  {
    id: 'mb_flota_24',
    name: 'MB-Flota 24h Express',
    commissionPct: 14,
    badge: 'Wsparcie 24/7 (dzień i noc)',
    description:
      'Całodobowa opieka dyspozytora i priorytetowe wsparcie na nocnych zmianach (prowizja 14%).',
  },
];

export interface UberDriverState {
  isOnline: boolean;
  availableOrders: UberPassengerOrder[];
  activeRide: ActiveUberDriverRide | null;
  history: UberCompletedRideRecord[];
  totalRidesCompleted: number;
  totalEarnedPln: number;
  totalTipsPln: number;
  totalDrivenKm: number;
  driverRating: number;
  acceptanceRatePct?: number;
  totalRidesAccepted?: number;
  totalRidesCancelled?: number;
  // Driver qualification & verification
  medicalExamPassed?: boolean;
  medicalExamDate?: string;
  medicalExamValidUntilDate?: string;
  psychExamPassed?: boolean;
  psychExamDate?: string;
  psychExamValidUntilDate?: string;
  cooperationMode?: UberCooperationMode;
  taxiLicenseActive?: boolean;
  taxiLicenseNumber?: string;
  taxiLicenseIssuedDate?: string;
  fleetPartnerId?: string | null;
  fleetPartnerName?: string | null;
  fleetPartnerCommissionPct?: number;
  accountVerifiedActive?: boolean;
  verifiedDate?: string;
  // Day / Night & Work Shift tracking
  shiftPreference?: 'both' | 'day' | 'night';
  currentShift?: UberShiftSummary | null;
  lastEndedShift?: UberEndedShiftSummary | null;
  // Bridge from Uber Drive Web Portal
  onboardingStatus?: 'pending_review' | 'action_required' | 'approved';
  onboardingApplicationNumber?: string;
  onboardingCity?: string;
  onboardingVehicleLabel?: string;
}

export interface UberCarEligibilityResult {
  hasCar: boolean;
  eligible: boolean;
  year: number;
  doors: number;
  seats: number;
  fuelPct: number;
  techPct: number;
  cleanlinessPct: number;
  ocValid: boolean;
  inspectionValid: boolean;
  checks: {
    legalOk: boolean;
    passengerTypeOk: boolean;
    yearOk: boolean;
    doorsOk: boolean;
    seatsOk: boolean;
    ocOk: boolean;
    inspectionOk: boolean;
    conditionOk: boolean;
  };
  reasons: string[];
}

export interface UberDriverQualificationStatus {
  hasLicenseB: boolean;
  isAdult: boolean;
  medicalOk: boolean;
  psychOk: boolean;
  hasCooperationAuth: boolean;
  cooperationLabel: string;
  carCheck: UberCarEligibilityResult;
  allDriverDocsMet: boolean;
  allRequirementsMet: boolean;
  isAccountVerified: boolean;
  isActiveDriver: boolean;
  canAcceptOrdersNow: boolean;
  statusBadgeLabel: string;
  blockingReasons: string[];
}

const PASSENGER_PROFILES: Array<{
  name: string;
  rating: number;
  avatarColorHex: string;
  shirtHex: string;
  note?: string;
}> = [
  { name: 'Kamil W.', rating: 4.95, avatarColorHex: '#38bdf8', shirtHex: '#0284c7', note: 'Stoję przy krawężniku przed wejściem.' },
  { name: 'Aleksandra N.', rating: 4.98, avatarColorHex: '#f472b6', shirtHex: '#db2777', note: 'Proszę o płynną jazdę, śpieszę się na spotkanie.' },
  { name: 'Piotr K.', rating: 4.87, avatarColorHex: '#34d399', shirtHex: '#059669', note: 'Mam małą torbę podręczną.' },
  { name: 'Zuzanna M.', rating: 4.92, avatarColorHex: '#a78bfa', shirtHex: '#7c3aed' },
  { name: 'Tomasz B.', rating: 4.84, avatarColorHex: '#fbbf24', shirtHex: '#d97706', note: 'Czekam przy głównym wjeździe.' },
  { name: 'Maja S.', rating: 4.99, avatarColorHex: '#fb7185', shirtHex: '#e11d48', note: 'Dziękuję za szybki przyjazd!' },
  { name: 'Dawid L.', rating: 4.89, avatarColorHex: '#60a5fa', shirtHex: '#2563eb' },
  { name: 'Karolina P.', rating: 4.96, avatarColorHex: '#2dd4bf', shirtHex: '#0d9488', note: 'Będę machać przy chodniku.' },
  { name: 'Michał R.', rating: 4.91, avatarColorHex: '#f97316', shirtHex: '#ea580c' },
  { name: 'Natalia G.', rating: 4.97, avatarColorHex: '#e879f9', shirtHex: '#c026d3', note: 'Jadę prosto pod wskazany adres.' },
  { name: 'Bartosz Z.', rating: 4.82, avatarColorHex: '#4ade80', shirtHex: '#16a34a' },
  { name: 'Weronika C.', rating: 4.94, avatarColorHex: '#818cf8', shirtHex: '#4f46e5', note: 'Stoję obok parkingu.' },
  { name: 'Jakub T.', rating: 4.90, avatarColorHex: '#facc15', shirtHex: '#ca8a04' },
  { name: 'Magdalena J.', rating: 4.99, avatarColorHex: '#38bdf8', shirtHex: '#0369a1' },
];

export const UBER_REGION_LABELS: Record<UberMapRegionId | 'all', string> = {
  all: 'Wszystkie lokalizacje',
  main_city: 'Metropolia Centralna',
  new_city: 'Nowe Miasto Bursztynowe',
  villages: 'Wsie i Dolina Rolnicza',
  torun_slask: 'Stary Toruń i Katowice',
  coast: 'Wybrzeże Bałtyckie',
  mountains: 'Góry (Karkonosze i Tatry)',
};

export const UBER_COSTS = {
  medicalExamPln: 250,
  psychExamPln: 300,
  taxiLicensePln: 450,
  carWashPln: 45,
  ocRenewalPln: 240,
  techInspectionPln: 99,
};

export function isUberNightTime(timeMinutes?: number): boolean {
  const mins = ((timeMinutes ?? 540) % 1440 + 1440) % 1440;
  return mins >= 22 * 60 || mins < 5 * 60;
}

export function formatTimeClock(timeMinutes?: number): string {
  const mins = ((Math.round(timeMinutes ?? 540) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function inferCarDoorsAndSeats(car: OwnedCar): { doors: number; seats: number } {
  const modelHay = `${car.config.brand} ${car.config.modelName} ${car.config.generation || ''}`.toLowerCase();
  const isTwoDoorModel =
    car.config.bodyType === 'supercar' ||
    car.config.bodyType === 'coupe' ||
    /\b(911|r8|gt-r|huracan|aventador|f8|roma|296|720s|765lt|artura|supra|mx-5|z4|m4|tt|corvette|chiron|veyron|mustang|camaro|challenger|sl63)\b/.test(
      modelHay
    );

  const defaultDoors = isTwoDoorModel
    ? 2
    : car.config.bodyType === 'sedan'
      ? 4
      : 5;

  const defaultSeats = car.config.isPassengerVariant || car.isPassengerVariant
    ? 9
    : car.isDeliveryVan || car.isTruckCatC
      ? 3
      : car.config.bodyType === 'supercar'
        ? 2
        : isTwoDoorModel
          ? 2
          : 5;

  return {
    doors: typeof car.doorsCount === 'number' ? car.doorsCount : defaultDoors,
    seats: typeof car.seatsCount === 'number' ? car.seatsCount : defaultSeats,
  };
}

export function evaluateCarUberEligibility(
  car: OwnedCar | null | undefined,
  currentDate: string
): UberCarEligibilityResult {
  if (!car) {
    return {
      hasCar: false,
      eligible: false,
      year: 0,
      doors: 0,
      seats: 0,
      fuelPct: 0,
      techPct: 0,
      cleanlinessPct: 0,
      ocValid: false,
      inspectionValid: false,
      checks: {
        legalOk: false,
        passengerTypeOk: false,
        yearOk: false,
        doorsOk: false,
        seatsOk: false,
        ocOk: false,
        inspectionOk: false,
        conditionOk: false,
      },
      reasons: ['Brak aktywnego pojazdu w garażu (kup auto osobowe lub wynajmij w AutoLokale -> kategoria UBER).'],
    };
  }

  const { doors, seats } = inferCarDoorsAndSeats(car);
  const fuelPct = Math.round(car.fuelPct ?? 100);
  const techPct = Math.round(car.techPct ?? 100);
  const cleanlinessPct = Math.round(car.cleanlinessPct ?? 100);

  const legalOk = !car.isStolenUnregistered && !car.confiscatedByPolice;
  const passengerTypeOk = !car.isTruckCatC && !(car.isDeliveryVan && !car.isPassengerVariant);
  const yearOk = car.year >= 2005;
  const doorsOk = doors >= 4;
  const seatsOk = seats >= 5;

  const ocPaidDate = car.ocPaidUntilDate ?? car.acPaidUntilDate;
  const ocValid =
    Boolean(car.ocPolicyActive ?? car.acPolicyActive) &&
    (!ocPaidDate || ocPaidDate >= currentDate) &&
    legalOk;
  const inspectionValid =
    Boolean(car.inspectionValidUntilDate && car.inspectionValidUntilDate >= currentDate) &&
    legalOk;
  const conditionOk = techPct >= 45;

  const reasons: string[] = [];
  if (car.confiscatedByPolice) {
    reasons.push('Pojazd jest zarekwirowany przez Policję.');
  } else if (car.isStolenUnregistered) {
    reasons.push('Pojazd niezarejestrowany / kradziony — brak dokumentów dopuszczających do przewozu osób.');
  }
  if (!passengerTypeOk) {
    reasons.push('Pojazd ciężarowy / furgon dostawczy nie spełnia wymogów przewozu osób.');
  }
  if (!yearOk) {
    reasons.push(`Rocznik pojazdu (${car.year}) jest starszy niż wymagane minimum 2005.`);
  }
  if (!doorsOk) {
    reasons.push(`Pojazd ma ${doors} drzwi (wymagane min. 4 drzwi dla pasażerów).`);
  }
  if (!seatsOk) {
    reasons.push(`Pojazd ma ${seats} miejsca (wymagane min. 5 miejsc siedzących).`);
  }
  if (!ocValid) {
    reasons.push('Brak ważnego ubezpieczenia OC komunikacyjnego.');
  }
  if (!inspectionValid) {
    reasons.push('Brak ważnego przeglądu technicznego pojazdu.');
  }
  if (!conditionOk) {
    reasons.push(`Stan techniczny auta wynosi ${techPct}% (wymagane min. 45% — wykonaj naprawę).`);
  }

  return {
    hasCar: true,
    eligible:
      legalOk &&
      passengerTypeOk &&
      yearOk &&
      doorsOk &&
      seatsOk &&
      ocValid &&
      inspectionValid &&
      conditionOk,
    year: car.year,
    doors,
    seats,
    fuelPct,
    techPct,
    cleanlinessPct,
    ocValid,
    inspectionValid,
    checks: {
      legalOk,
      passengerTypeOk,
      yearOk,
      doorsOk,
      seatsOk,
      ocOk: ocValid,
      inspectionOk: inspectionValid,
      conditionOk,
    },
    reasons,
  };
}

export function getActivePlayerUberCar(save: SaveGame): OwnedCar | null {
  if (!Array.isArray(save.ownedCars) || save.ownedCars.length === 0) return null;
  if (save.selectedCarId) {
    const selected = save.ownedCars.find((c) => c.id === save.selectedCarId);
    if (selected && !selected.confiscatedByPolice) return selected;
  }
  const eligibleCar = save.ownedCars.find(
    (c) => !c.confiscatedByPolice && evaluateCarUberEligibility(c, save.currentDate).eligible
  );
  if (eligibleCar) return eligibleCar;
  const usableCar = save.ownedCars.find((c) => !c.confiscatedByPolice);
  return usableCar || save.ownedCars[0] || null;
}

export function getUberDriverQualificationStatus(save: SaveGame): UberDriverQualificationStatus {
  const uber = ensureUberDriverState(save);
  const activeCar = getActivePlayerUberCar(save);
  const carCheck = evaluateCarUberEligibility(activeCar, save.currentDate);

  const earned = save.mord?.earnedCategories || [];
  const hasLicenseB = Boolean(save.hasDrivingLicense) || earned.includes('B');
  const isAdult = getExactAge(save.birthDate, save.currentDate).years >= 18;

  const medicalOk =
    Boolean(uber.medicalExamPassed) &&
    (!uber.medicalExamValidUntilDate || uber.medicalExamValidUntilDate >= save.currentDate);
  const psychOk =
    Boolean(uber.psychExamPassed) &&
    (!uber.psychExamValidUntilDate || uber.psychExamValidUntilDate >= save.currentDate);

  const hasTaxiLicense = uber.cooperationMode === 'taxi_license' && Boolean(uber.taxiLicenseActive);
  const hasFleetPartner = uber.cooperationMode === 'fleet_partner' && Boolean(uber.fleetPartnerId);
  const hasCooperationAuth = hasTaxiLicense || hasFleetPartner;

  const cooperationLabel = hasTaxiLicense
    ? `Licencja TAXI (${uber.taxiLicenseNumber || 'AKTYWNA'} · 0% prowizji partnera)`
    : hasFleetPartner
      ? `Partner flotowy: ${uber.fleetPartnerName || 'Flota'} (${uber.fleetPartnerCommissionPct ?? 12}% prowizji)`
      : 'Brak licencji TAXI i partnera flotowego';

  const allDriverDocsMet = hasLicenseB && isAdult && medicalOk && psychOk && hasCooperationAuth;
  const allRequirementsMet = allDriverDocsMet && carCheck.eligible;
  const isAccountVerified = Boolean(uber.accountVerifiedActive);
  const isActiveDriver = isAccountVerified && allDriverDocsMet;
  const canAcceptOrdersNow = isActiveDriver && carCheck.eligible && Boolean(uber.isOnline);

  const blockingReasons: string[] = [];
  if (!isAdult) blockingReasons.push('Wymagane ukończone 18 lat.');
  if (!hasLicenseB) blockingReasons.push('Wymagane prawo jazdy kategorii B (zdaj w MORD).');
  if (!medicalOk) blockingReasons.push('Wykonaj ważne badania lekarskie kierowcy.');
  if (!psychOk) blockingReasons.push('Wykonaj ważne badania psychologiczne (psychotesty).');
  if (!hasCooperationAuth) {
    blockingReasons.push('Uzyskaj licencję TAXI lub dołącz do partnera flotowego.');
  }
  blockingReasons.push(...carCheck.reasons);
  if (allRequirementsMet && !isAccountVerified) {
    blockingReasons.push('Zatwierdź weryfikację, aby otrzymać status aktywnego kierowcy.');
  } else if (isActiveDriver && carCheck.eligible && !uber.isOnline) {
    blockingReasons.push('Jesteś w trybie OFFLINE — przełącz dostępność na ONLINE, aby przyjmować kursy.');
  }

  let statusBadgeLabel = 'WYMAGA WERYFIKACJI';
  if (isActiveDriver && !carCheck.eligible) {
    statusBadgeLabel = 'AUTO NIESPEŁNIA WYMOGÓW';
  } else if (isActiveDriver && !uber.isOnline) {
    statusBadgeLabel = 'OFFLINE · POZA PRACĄ';
  } else if (canAcceptOrdersNow) {
    statusBadgeLabel = 'AKTYWNY KIEROWCA · ONLINE';
  }

  return {
    hasLicenseB,
    isAdult,
    medicalOk,
    psychOk,
    hasCooperationAuth,
    cooperationLabel,
    carCheck,
    allDriverDocsMet,
    allRequirementsMet,
    isAccountVerified,
    isActiveDriver,
    canAcceptOrdersNow,
    statusBadgeLabel,
    blockingReasons,
  };
}

function deductPlayerFunds(
  save: SaveGame,
  amountPln: number,
  method: 'bank' | 'cash',
  txTitle: string,
  counterparty: string
): { ok: true; nextSave: SaveGame } | { ok: false; error: string } {
  const cost = Math.max(0, Math.round(amountPln * 100) / 100);
  if (cost === 0) return { ok: true, nextSave: save };

  const curBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const curCash = save.cashBalance ?? 0;

  if (method === 'cash') {
    if (curCash < cost) {
      return { ok: false, error: `Brak gotówki (wymagane ${formatPLN(cost)}, masz ${formatPLN(curCash)}).` };
    }
    const nextCash = Math.round((curCash - cost) * 100) / 100;
    return {
      ok: true,
      nextSave: {
        ...save,
        cashBalance: nextCash,
        balance: curBank + nextCash,
      },
    };
  }

  if (curBank < cost) {
    return { ok: false, error: `Brak środków na koncie bankowym (wymagane ${formatPLN(cost)}, saldo ${formatPLN(curBank)}).` };
  }

  const nextBank = Math.round((curBank - cost) * 100) / 100;
  const tx: BankTransaction = {
    id: `tx-uber-op-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    date: save.currentDate,
    title: txTitle,
    counterparty,
    category: 'car',
    amount: -cost,
    balanceAfter: nextBank,
  };

  return {
    ok: true,
    nextSave: {
      ...save,
      bankBalance: nextBank,
      balance: nextBank + curCash,
      transactions: [tx, ...save.transactions].slice(0, 100),
    },
  };
}

export function performUberMedicalExam(
  save: SaveGame,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextSave: SaveGame; message: string } {
  const uber = ensureUberDriverState(save);
  if (
    uber.medicalExamPassed &&
    uber.medicalExamValidUntilDate &&
    uber.medicalExamValidUntilDate >= save.currentDate
  ) {
    return { ok: true, nextSave: save, message: 'Posiadasz już aktualne badania lekarskie.' };
  }
  const age = getExactAge(save.birthDate, save.currentDate).years;
  if (age < 18) {
    return { ok: false, nextSave: save, message: 'Badania kierowcy taxi/Uber wymagają ukończonych 18 lat.' };
  }
  const paid = deductPlayerFunds(
    save,
    UBER_COSTS.medicalExamPln,
    method,
    'Badania lekarskie kierowcy przewozu osób (Uber/TAXI)',
    'Centrum Medycyny Pracy'
  );
  if (!paid.ok) {
    return { ok: false, nextSave: save, message: paid.error };
  }

  const validUntil = addDaysISO(save.currentDate, 365);
  const message = `Pomyślnie wykonano badania lekarskie kierowcy (ważne do ${validUntil}). Opłacono ${formatPLN(UBER_COSTS.medicalExamPln)}.`;
  return {
    ok: true,
    nextSave: {
      ...paid.nextSave,
      uberDriver: {
        ...uber,
        medicalExamPassed: true,
        medicalExamDate: save.currentDate,
        medicalExamValidUntilDate: validUntil,
      },
      events: [
        {
          id: `ev-uber-med-${Date.now()}`,
          date: save.currentDate,
          title: 'Badania lekarskie kierowcy UBER zaliczone',
          description: message,
          tone: 'positive' as const,
          amount: -UBER_COSTS.medicalExamPln,
        },
        ...paid.nextSave.events,
      ].slice(0, 50),
    },
    message,
  };
}

export function performUberPsychExam(
  save: SaveGame,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextSave: SaveGame; message: string } {
  const uber = ensureUberDriverState(save);
  if (
    uber.psychExamPassed &&
    uber.psychExamValidUntilDate &&
    uber.psychExamValidUntilDate >= save.currentDate
  ) {
    return { ok: true, nextSave: save, message: 'Posiadasz już aktualne badania psychologiczne.' };
  }
  const age = getExactAge(save.birthDate, save.currentDate).years;
  if (age < 18) {
    return { ok: false, nextSave: save, message: 'Badania psychologiczne wymagają ukończonych 18 lat.' };
  }
  const paid = deductPlayerFunds(
    save,
    UBER_COSTS.psychExamPln,
    method,
    'Badania psychologiczne (psychotesty) kierowcy Uber/TAXI',
    'Pracownia Psychotechniczna'
  );
  if (!paid.ok) {
    return { ok: false, nextSave: save, message: paid.error };
  }

  const validUntil = addDaysISO(save.currentDate, 365);
  const message = `Zaliczono badania psychologiczne (psychotesty ważne do ${validUntil}). Opłacono ${formatPLN(UBER_COSTS.psychExamPln)}.`;
  return {
    ok: true,
    nextSave: {
      ...paid.nextSave,
      uberDriver: {
        ...uber,
        psychExamPassed: true,
        psychExamDate: save.currentDate,
        psychExamValidUntilDate: validUntil,
      },
      events: [
        {
          id: `ev-uber-psych-${Date.now()}`,
          date: save.currentDate,
          title: 'Badania psychologiczne UBER zaliczone',
          description: message,
          tone: 'positive' as const,
          amount: -UBER_COSTS.psychExamPln,
        },
        ...paid.nextSave.events,
      ].slice(0, 50),
    },
    message,
  };
}

export function obtainUberTaxiLicense(
  save: SaveGame,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextSave: SaveGame; message: string } {
  const uber = ensureUberDriverState(save);
  const earned = save.mord?.earnedCategories || [];
  const hasLicenseB = Boolean(save.hasDrivingLicense) || earned.includes('B');
  if (!hasLicenseB) {
    return { ok: false, nextSave: save, message: 'Do uzyskania licencji TAXI wymagane jest prawo jazdy kat. B.' };
  }
  if (!uber.medicalExamPassed || !uber.psychExamPassed) {
    return {
      ok: false,
      nextSave: save,
      message: 'Najpierw wykonaj badania lekarskie i badania psychologiczne kierowcy.',
    };
  }

  const paid = deductPlayerFunds(
    save,
    UBER_COSTS.taxiLicensePln,
    method,
    'Wydanie licencji TAXI i wypisu na przewóz osób',
    'Urząd Miasta — Wydział Komunikacji'
  );
  if (!paid.ok) {
    return { ok: false, nextSave: save, message: paid.error };
  }

  const licenseNumber = `TAXI-PL-${Math.floor(10000 + Math.random() * 89999)}`;
  const message = `Uzyskano własną licencję TAXI (${licenseNumber})! Jeździsz z 0% prowizji partnera flotowego.`;
  return {
    ok: true,
    nextSave: {
      ...paid.nextSave,
      uberDriver: {
        ...uber,
        cooperationMode: 'taxi_license',
        taxiLicenseActive: true,
        taxiLicenseNumber: licenseNumber,
        taxiLicenseIssuedDate: save.currentDate,
        fleetPartnerId: null,
        fleetPartnerName: null,
        fleetPartnerCommissionPct: 0,
      },
      events: [
        {
          id: `ev-uber-taxi-${Date.now()}`,
          date: save.currentDate,
          title: `Uzyskano licencję TAXI (${licenseNumber})`,
          description: message,
          tone: 'positive' as const,
          amount: -UBER_COSTS.taxiLicensePln,
        },
        ...paid.nextSave.events,
      ].slice(0, 50),
    },
    message,
  };
}

export function joinUberFleetPartner(
  save: SaveGame,
  partnerId: string
): { ok: boolean; nextSave: SaveGame; message: string } {
  const uber = ensureUberDriverState(save);
  const partner = UBER_FLEET_PARTNERS.find((p) => p.id === partnerId);
  if (!partner) {
    return { ok: false, nextSave: save, message: 'Nie znaleziono wybranego partnera flotowego.' };
  }
  const message = `Dołączono do partnera flotowego ${partner.name} (prowizja ${partner.commissionPct}% od stawki bazowej kursu, wypłaty prosto na konto mBank).`;
  return {
    ok: true,
    nextSave: {
      ...save,
      uberDriver: {
        ...uber,
        cooperationMode: 'fleet_partner',
        fleetPartnerId: partner.id,
        fleetPartnerName: partner.name,
        fleetPartnerCommissionPct: partner.commissionPct,
      },
      events: [
        {
          id: `ev-uber-partner-${Date.now()}`,
          date: save.currentDate,
          title: `Umowa z partnerem: ${partner.name}`,
          description: message,
          tone: 'positive' as const,
        },
        ...save.events,
      ].slice(0, 50),
    },
    message,
  };
}

export function verifyAndActivateUberDriver(save: SaveGame): {
  ok: boolean;
  nextSave: SaveGame;
  message: string;
} {
  const qual = getUberDriverQualificationStatus(save);
  const uber = ensureUberDriverState(save);

  const missingSteps: string[] = [];
  if (!qual.isAdult) missingSteps.push('wiek 18+');
  if (!qual.hasLicenseB) missingSteps.push('prawo jazdy kat. B');
  if (!qual.medicalOk) missingSteps.push('badania lekarskie');
  if (!qual.psychOk) missingSteps.push('badania psychologiczne');
  if (!qual.hasCooperationAuth) missingSteps.push('licencja TAXI lub partner flotowy');
  if (!qual.carCheck.eligible) {
    missingSteps.push(...qual.carCheck.reasons);
  }

  if (missingSteps.length > 0) {
    return {
      ok: false,
      nextSave: save,
      message: `Weryfikacja odrzucona. Braki: ${missingSteps.join(' · ')}`,
    };
  }

  const nowTime = formatTimeClock(save.currentTimeMinutes);
  const message =
    'Pozytywna weryfikacja zakończona! Otrzymałeś status AKTYWNEGO KIEROWCY UBER i możesz przyjmować zlecenia pasażerów w dzień i w nocy.';

  return {
    ok: true,
    nextSave: {
      ...save,
      uberDriver: {
        ...uber,
        accountVerifiedActive: true,
        verifiedDate: save.currentDate,
        isOnline: true,
        onboardingStatus: uber.onboardingStatus || 'approved',
        currentShift: uber.currentShift || {
          ridesCompleted: 0,
          earnedPln: 0,
          startedDate: save.currentDate,
          startedTimeLabel: nowTime,
        },
      },
      events: [
        {
          id: `ev-uber-verified-${Date.now()}`,
          date: save.currentDate,
          title: 'Status: Aktywny Kierowca Uber!',
          description: message,
          tone: 'positive' as const,
        },
        ...save.events,
      ].slice(0, 50),
    },
    message,
  };
}

export function syncUberPortalApprovalToSave(
  save: SaveGame,
  portalApp: {
    applicationNumber: string;
    status: 'pending_review' | 'action_required' | 'approved';
    city: string;
    cooperationType?: 'jdg' | 'fleet_partner';
    partnerCode?: string;
    vehicleMake: string;
    vehicleModel: string;
    vehiclePlate: string;
  }
): SaveGame {
  const currentUber = ensureUberDriverState(save);
  const vehicleLabel = `${portalApp.vehicleMake} ${portalApp.vehicleModel} (${portalApp.vehiclePlate})`;

  if (portalApp.status !== 'approved') {
    if (
      currentUber.onboardingStatus === portalApp.status &&
      currentUber.onboardingApplicationNumber === portalApp.applicationNumber &&
      currentUber.onboardingVehicleLabel === vehicleLabel
    ) {
      return save;
    }
    return {
      ...save,
      uberDriver: {
        ...currentUber,
        onboardingStatus: portalApp.status,
        onboardingApplicationNumber: portalApp.applicationNumber,
        onboardingCity: portalApp.city,
        onboardingVehicleLabel: vehicleLabel,
      },
    };
  }

  const validUntil = addDaysISO(save.currentDate, 365);
  const activeCar = getActivePlayerUberCar(save);
  const carEligible = evaluateCarUberEligibility(activeCar, save.currentDate).eligible;
  const nowTime = formatTimeClock(save.currentTimeMinutes);

  const isJdg = portalApp.cooperationType === 'jdg';
  const matchedPartner =
    UBER_FLEET_PARTNERS.find(
      (p) =>
        portalApp.partnerCode &&
        (p.id.toLowerCase() === portalApp.partnerCode.toLowerCase() ||
          p.name.toLowerCase().includes(portalApp.partnerCode.toLowerCase()))
    ) || UBER_FLEET_PARTNERS[0];

  const nextCooperationMode: UberCooperationMode =
    currentUber.cooperationMode && currentUber.cooperationMode !== 'none'
      ? currentUber.cooperationMode
      : isJdg
        ? 'taxi_license'
        : 'fleet_partner';

  const nextTaxiLicenseActive =
    nextCooperationMode === 'taxi_license' ? true : Boolean(currentUber.taxiLicenseActive);
  const nextTaxiLicenseNumber =
    nextCooperationMode === 'taxi_license'
      ? currentUber.taxiLicenseNumber || `TAXI-PL-${Math.floor(10000 + Math.random() * 89999)}`
      : currentUber.taxiLicenseNumber;

  const nextFleetId =
    nextCooperationMode === 'fleet_partner'
      ? currentUber.fleetPartnerId || matchedPartner.id
      : null;
  const nextFleetName =
    nextCooperationMode === 'fleet_partner'
      ? currentUber.fleetPartnerName || matchedPartner.name
      : null;
  const nextFleetComm =
    nextCooperationMode === 'fleet_partner'
      ? currentUber.fleetPartnerCommissionPct ?? matchedPartner.commissionPct
      : 0;

  if (
    currentUber.onboardingStatus === 'approved' &&
    currentUber.onboardingApplicationNumber === portalApp.applicationNumber &&
    currentUber.accountVerifiedActive &&
    currentUber.medicalExamPassed &&
    currentUber.psychExamPassed &&
    currentUber.cooperationMode !== 'none'
  ) {
    return save;
  }

  return {
    ...save,
    uberDriver: {
      ...currentUber,
      onboardingStatus: 'approved',
      onboardingApplicationNumber: portalApp.applicationNumber,
      onboardingCity: portalApp.city,
      onboardingVehicleLabel: vehicleLabel,
      medicalExamPassed: true,
      medicalExamDate: currentUber.medicalExamDate || save.currentDate,
      medicalExamValidUntilDate: currentUber.medicalExamValidUntilDate || validUntil,
      psychExamPassed: true,
      psychExamDate: currentUber.psychExamDate || save.currentDate,
      psychExamValidUntilDate: currentUber.psychExamValidUntilDate || validUntil,
      cooperationMode: nextCooperationMode,
      taxiLicenseActive: nextTaxiLicenseActive,
      taxiLicenseNumber: nextTaxiLicenseNumber,
      taxiLicenseIssuedDate:
        nextCooperationMode === 'taxi_license'
          ? currentUber.taxiLicenseIssuedDate || save.currentDate
          : currentUber.taxiLicenseIssuedDate,
      fleetPartnerId: nextFleetId,
      fleetPartnerName: nextFleetName,
      fleetPartnerCommissionPct: nextFleetComm,
      accountVerifiedActive: true,
      verifiedDate: currentUber.verifiedDate || save.currentDate,
      isOnline: carEligible ? true : Boolean(currentUber.isOnline),
      currentShift:
        carEligible && !currentUber.currentShift
          ? {
              ridesCompleted: 0,
              earnedPln: 0,
              startedDate: save.currentDate,
              startedTimeLabel: nowTime,
            }
          : currentUber.currentShift,
    },
  };
}

export function setUberDriverOnlineStatus(
  save: SaveGame,
  online: boolean
): { ok: boolean; nextSave: SaveGame; message: string } {
  const uber = ensureUberDriverState(save);
  const qual = getUberDriverQualificationStatus(save);

  if (online) {
    if (!qual.isAccountVerified) {
      return {
        ok: false,
        nextSave: save,
        message: 'Najpierw przejdź weryfikację kierowcy (badania, licencja/partner i auto), aby przejść w tryb ONLINE.',
      };
    }
    if (!qual.carCheck.eligible) {
      return {
        ok: false,
        nextSave: save,
        message: `Aktywny pojazd nie spełnia wymogów Uber: ${qual.carCheck.reasons[0] || 'sprawdź stan auta.'}`,
      };
    }
    const nowTime = formatTimeClock(save.currentTimeMinutes);
    return {
      ok: true,
      nextSave: {
        ...save,
        uberDriver: {
          ...uber,
          isOnline: true,
          currentShift: uber.currentShift || {
            ridesCompleted: 0,
            earnedPln: 0,
            startedDate: save.currentDate,
            startedTimeLabel: nowTime,
          },
        },
      },
      message: 'Jesteś ONLINE — gotowy do przyjmowania zleceń pasażerów.',
    };
  }

  return {
    ok: true,
    nextSave: {
      ...save,
      uberDriver: {
        ...uber,
        isOnline: false,
      },
    },
    message: 'Wyłączono dostępność (OFFLINE). Nowe zlecenia nie będą przypisywane.',
  };
}

export function endUberDriverWorkShift(save: SaveGame): {
  ok: boolean;
  nextSave: SaveGame;
  message: string;
} {
  const uber = ensureUberDriverState(save);
  if (uber.activeRide) {
    return {
      ok: false,
      nextSave: save,
      message: 'Zakończ lub anuluj bieżący kurs pasażera przed zakończeniem pracy.',
    };
  }

  const nowTime = formatTimeClock(save.currentTimeMinutes);
  const shiftRides = uber.currentShift?.ridesCompleted ?? 0;
  const shiftEarned = uber.currentShift?.earnedPln ?? 0;
  const endedSummary: UberEndedShiftSummary = {
    ridesCompleted: shiftRides,
    earnedPln: shiftEarned,
    endedDate: save.currentDate,
    endedTimeLabel: nowTime,
    acceptanceRatePct: uber.acceptanceRatePct ?? 100,
    driverRating: uber.driverRating,
  };

  const message = `Zakończono zmianę o ${nowTime} (OFFLINE). Kursy na zmianie: ${shiftRides}, zarobek na konto: +${formatPLN(shiftEarned)}.`;

  return {
    ok: true,
    nextSave: {
      ...save,
      uberDriver: {
        ...uber,
        isOnline: false,
        currentShift: null,
        lastEndedShift: endedSummary,
      },
      events: [
        {
          id: `ev-uber-endshift-${Date.now()}`,
          date: save.currentDate,
          title: 'Zakończono pracę jako kierowca Uber',
          description: message,
          tone: 'neutral' as const,
        },
        ...save.events,
      ].slice(0, 50),
    },
    message,
  };
}

export function washUberCar(
  save: SaveGame,
  carId: string,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextSave: SaveGame; message: string } {
  const car = save.ownedCars.find((c) => c.id === carId);
  if (!car) return { ok: false, nextSave: save, message: 'Nie znaleziono pojazdu.' };
  if (car.confiscatedByPolice) {
    return { ok: false, nextSave: save, message: 'Pojazd jest zarekwirowany przez Policję.' };
  }
  if ((car.cleanlinessPct ?? 100) >= 99) {
    return { ok: true, nextSave: save, message: 'Samochód jest już idealnie czysty (100%).' };
  }

  const paid = deductPlayerFunds(
    save,
    UBER_COSTS.carWashPln,
    method,
    `Myjnia i odkurzanie wnętrza — ${car.config.brand} ${car.config.modelName}`,
    'AutoMyjnia Błysk 24/7'
  );
  if (!paid.ok) {
    return { ok: false, nextSave: save, message: paid.error };
  }

  return {
    ok: true,
    nextSave: {
      ...paid.nextSave,
      ownedCars: paid.nextSave.ownedCars.map((c) =>
        c.id === carId ? { ...c, cleanlinessPct: 100 } : c
      ),
    },
    message: `Umyto i odświeżono wnętrze ${car.config.brand} ${car.config.modelName} (100% czystości) za ${formatPLN(UBER_COSTS.carWashPln)}.`,
  };
}

export function renewUberCarOc(
  save: SaveGame,
  carId: string,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextSave: SaveGame; message: string } {
  const car = save.ownedCars.find((c) => c.id === carId);
  if (!car) return { ok: false, nextSave: save, message: 'Nie znaleziono pojazdu.' };
  if (car.isStolenUnregistered || car.confiscatedByPolice) {
    return { ok: false, nextSave: save, message: 'Nie można wykupić polisy OC dla tego pojazdu.' };
  }

  const cost = UBER_COSTS.ocRenewalPln;
  const paid = deductPlayerFunds(
    save,
    cost,
    method,
    `Polisa OC TAXI/Uber (30 dni) — ${car.config.brand} ${car.config.modelName} (${car.plateNumber})`,
    'PZU / Warta Komunikacja'
  );
  if (!paid.ok) {
    return { ok: false, nextSave: save, message: paid.error };
  }

  const validUntil = addDaysISO(save.currentDate, 30);
  return {
    ok: true,
    nextSave: {
      ...paid.nextSave,
      ownedCars: paid.nextSave.ownedCars.map((c) =>
        c.id === carId ? { ...c, ocPolicyActive: true, ocPaidUntilDate: validUntil } : c
      ),
    },
    message: `Opłacono obowiązkowe OC dla ${car.config.brand} ${car.config.modelName} (ważne do ${validUntil}) za ${formatPLN(cost)}.`,
  };
}

export function performUberCarInspection(
  save: SaveGame,
  carId: string,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextSave: SaveGame; message: string } {
  const car = save.ownedCars.find((c) => c.id === carId);
  if (!car) return { ok: false, nextSave: save, message: 'Nie znaleziono pojazdu.' };
  if (car.isStolenUnregistered || car.confiscatedByPolice) {
    return { ok: false, nextSave: save, message: 'Pojazd nie posiada ważnych dokumentów dopuszczających do badania.' };
  }
  if ((car.techPct ?? 100) < 45) {
    return {
      ok: false,
      nextSave: save,
      message: `Badanie techniczne negatywne! Stan techniczny auta to ${Math.round(car.techPct ?? 0)}% — najpierw napraw pojazd w warsztacie.`,
    };
  }

  const paid = deductPlayerFunds(
    save,
    UBER_COSTS.techInspectionPln,
    method,
    `Okresowy przegląd techniczny SKP (TAXI/Uber) — ${car.config.brand} ${car.config.modelName}`,
    'Stacja Kontroli Pojazdów (SKP)'
  );
  if (!paid.ok) {
    return { ok: false, nextSave: save, message: paid.error };
  }

  const validUntil = addDaysISO(save.currentDate, 365);
  return {
    ok: true,
    nextSave: {
      ...paid.nextSave,
      ownedCars: paid.nextSave.ownedCars.map((c) =>
        c.id === carId ? { ...c, inspectionValidUntilDate: validUntil } : c
      ),
    },
    message: `Przegląd techniczny zaliczony pozytywnie (ważny do ${validUntil})! Koszt: ${formatPLN(UBER_COSTS.techInspectionPln)}.`,
  };
}

export function refuelUberCarByPlayer(
  save: SaveGame,
  carId: string,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextSave: SaveGame; message: string } {
  const car = save.ownedCars.find((c) => c.id === carId);
  if (!car) return { ok: false, nextSave: save, message: 'Nie znaleziono pojazdu.' };
  if (car.confiscatedByPolice) {
    return { ok: false, nextSave: save, message: 'Pojazd jest zarekwirowany przez Policję.' };
  }
  const curFuel = car.fuelPct ?? 100;
  if (curFuel >= 99) {
    return { ok: true, nextSave: save, message: 'Bak paliwa jest już pełny (100%).' };
  }
  const liters = Math.max(2, Math.round((100 - curFuel) * 0.55));
  const pricePerL = car.fuelQuality === 'premium' ? 7.89 : 6.59;
  const cost = Math.max(15, Math.round(liters * pricePerL));
  const paid = deductPlayerFunds(
    save,
    cost,
    method,
    `Tankowanie paliwa (${liters} L) — ${car.config.brand} ${car.config.modelName}`,
    'Stacja Paliw ORLEN'
  );
  if (!paid.ok) {
    return { ok: false, nextSave: save, message: paid.error };
  }
  return {
    ok: true,
    nextSave: {
      ...paid.nextSave,
      ownedCars: paid.nextSave.ownedCars.map((c) =>
        c.id === carId ? { ...c, fuelPct: 100 } : c
      ),
    },
    message: `Zatankowano ${car.config.brand} ${car.config.modelName} do 100% (${liters} L za ${formatPLN(cost)}).`,
  };
}

export function repairUberCarByPlayer(
  save: SaveGame,
  carId: string,
  method: 'bank' | 'cash' = 'bank'
): { ok: boolean; nextSave: SaveGame; message: string } {
  const car = save.ownedCars.find((c) => c.id === carId);
  if (!car) return { ok: false, nextSave: save, message: 'Nie znaleziono pojazdu.' };
  if (car.confiscatedByPolice) {
    return { ok: false, nextSave: save, message: 'Pojazd jest zarekwirowany przez Policję.' };
  }
  const curTech = car.techPct ?? 100;
  if (curTech >= 99 && (!car.faults || car.faults.length === 0)) {
    return { ok: true, nextSave: save, message: 'Stan techniczny pojazdu wynosi już 100%.' };
  }
  const missing = Math.max(1, 100 - curTech);
  const cost = Math.max(120, Math.round(missing * 26));
  const paid = deductPlayerFunds(
    save,
    cost,
    method,
    `Naprawa warsztatowa i serwis — ${car.config.brand} ${car.config.modelName}`,
    'Warsztat Mechaniczny AutoSerwis'
  );
  if (!paid.ok) {
    return { ok: false, nextSave: save, message: paid.error };
  }
  return {
    ok: true,
    nextSave: {
      ...paid.nextSave,
      ownedCars: paid.nextSave.ownedCars.map((c) =>
        c.id === carId ? { ...c, techPct: 100, faults: [] } : c
      ),
    },
    message: `Naprawiono pojazd ${car.config.brand} ${car.config.modelName} do 100% sprawności za ${formatPLN(cost)}.`,
  };
}

function classifyLocationAddress(spec: LiveLocationSpec): {
  regionId: UberMapRegionId;
  districtLabel: string;
  streetAddress: string;
} {
  const id = spec.id;
  const x = spec.curbPoint.x;
  const y = spec.curbPoint.y;

  if (id.startsWith('ustka_')) {
    return {
      regionId: 'coast',
      districtLabel: 'Ustka-Morska · Wybrzeże',
      streetAddress: `ul. Nadmorska ${Math.max(1, Math.round((x % 900) / 15))}, Ustka-Morska`,
    };
  }
  if (id.startsWith('gdansk_')) {
    return {
      regionId: 'coast',
      districtLabel: 'Gdańsk-Port · Trójmiasto',
      streetAddress: `ul. Długie Pobrzeże ${Math.max(2, Math.round((x % 800) / 14))}, Gdańsk-Port`,
    };
  }
  if (id.startsWith('hel_')) {
    return {
      regionId: 'coast',
      districtLabel: 'Hel-Bursztyn · Półwysep',
      streetAddress: `ul. Bałtycka ${Math.max(1, Math.round((x % 700) / 16))}, Hel-Bursztyn`,
    };
  }
  if (id.startsWith('gryfow_')) {
    return {
      regionId: 'mountains',
      districtLabel: 'Gryfów-Zdrój · Karkonosze',
      streetAddress: `ul. Górska ${Math.max(1, Math.round((x % 600) / 12))}, Gryfów-Zdrój`,
    };
  }
  if (id.startsWith('zakopane_')) {
    return {
      regionId: 'mountains',
      districtLabel: 'Zakopane-Podhale · Tatry',
      streetAddress: `ul. Krupówki ${Math.max(1, Math.round((x % 950) / 15))}, Zakopane-Podhale`,
    };
  }
  if (id.startsWith('torun_')) {
    return {
      regionId: 'torun_slask',
      districtLabel: 'Stary Toruń · Starówka',
      streetAddress: `ul. Szeroka ${Math.max(1, Math.round((x % 700) / 15))}, Stary Toruń`,
    };
  }
  if (id.startsWith('katowice_')) {
    return {
      regionId: 'torun_slask',
      districtLabel: 'Katowice-Południe · Śląsk',
      streetAddress: `al. Korfantego ${Math.max(2, Math.round((x % 900) / 12))}, Katowice-Południe`,
    };
  }
  if (id.startsWith('v1_')) {
    return {
      regionId: 'villages',
      districtLabel: 'Wieś Lipowa · Dolina Rolnicza',
      streetAddress: `ul. Lipowa ${Math.max(1, Math.round((x % 500) / 18))}, Wieś Lipowa`,
    };
  }
  if (id.startsWith('v2_')) {
    return {
      regionId: 'villages',
      districtLabel: 'Osada Brzozówka · Wschód',
      streetAddress: `ul. Brzozowa ${Math.max(1, Math.round((x % 500) / 18))}, Brzozówka`,
    };
  }
  if (id.startsWith('v3_')) {
    return {
      regionId: 'villages',
      districtLabel: 'Wieś Słoneczna · Południe',
      streetAddress: `ul. Słoneczna ${Math.max(1, Math.round((x % 500) / 18))}, Wieś Słoneczna`,
    };
  }
  if (id.startsWith('nc_')) {
    return {
      regionId: 'new_city',
      districtLabel: 'Nowe Miasto Bursztynowe',
      streetAddress: `al. Bursztynowa ${Math.max(1, Math.round((x % 1200) / 18))}, Nowe Miasto`,
    };
  }

  const relY = y - MC_DY;
  const relX = x - MC_DX;
  let streetName = 'al. Centralna';
  if (Math.abs(relY - 580) < 260) {
    streetName = 'ul. Północna';
  } else if (Math.abs(relY - 1150) < 280) {
    streetName = 'al. Główna';
  } else if (Math.abs(relY - 1720) < 280) {
    streetName = 'ul. Południowa';
  } else if (Math.abs(relY - 2350) < 350) {
    streetName = 'ul. Przemysłowa';
  } else if (relX < 900) {
    streetName = 'ul. Zachodnia';
  } else if (relX > 2600) {
    streetName = 'al. Wschodnia';
  }

  const number = Math.max(1, Math.round(Math.abs(relX) / 38));
  return {
    regionId: 'main_city',
    districtLabel: 'Metropolia Centralna',
    streetAddress: `${streetName} ${number}, Metropolia Centralna`,
  };
}

export function getRealMapAddresses(save?: SaveGame | null): UberMapAddress[] {
  const specs = getResolvedLiveLocations(save);
  return specs.map((spec) => {
    const meta = classifyLocationAddress(spec);
    return {
      id: spec.id,
      name: spec.name,
      shortName: spec.shortName,
      streetAddress: meta.streetAddress,
      districtLabel: meta.districtLabel,
      regionId: meta.regionId,
      icon: spec.icon,
      x: spec.carParkSpot.x,
      y: spec.carParkSpot.y,
      curbX: spec.curbPoint.x,
      curbY: spec.curbPoint.y,
      carParkX: spec.carParkSpot.x,
      carParkY: spec.carParkSpot.y,
      carParkAngle: spec.carParkSpot.angle,
    };
  });
}

export function findNearestMapAddress(
  pos: Vec2,
  addresses: UberMapAddress[]
): UberMapAddress {
  if (addresses.length === 0) {
    throw new Error('Brak adresów na mapie');
  }
  let best = addresses[0];
  let bestDist = Infinity;
  for (const addr of addresses) {
    const d = Math.hypot(addr.x - pos.x, addr.y - pos.y);
    if (d < bestDist) {
      bestDist = d;
      best = addr;
    }
  }
  return best;
}

export function calculateRoadRouteMetrics(
  from: Vec2,
  to: Vec2,
  tier: UberServiceTier = 'UberX',
  isNight = false
): {
  waypoints: Vec2[];
  distanceKm: number;
  estimatedMinutes: number;
  estimatedFarePln: number;
  expectedTipPln: number;
} {
  const waypoints = buildRoadDrivePath(from, to);
  let totalWorldUnits = 0;
  let prev = from;
  for (const pt of waypoints) {
    totalWorldUnits += Math.hypot(pt.x - prev.x, pt.y - prev.y);
    prev = pt;
  }
  if (totalWorldUnits < 10) {
    totalWorldUnits = Math.hypot(to.x - from.x, to.y - from.y);
  }

  const rawKm = totalWorldUnits / 1000;
  const distanceKm = Math.max(0.5, Math.round(rawKm * 10) / 10);
  const estimatedMinutes = Math.max(2, Math.round(distanceKm * 1.45 + 1.5));

  const tierMultiplier =
    tier === 'Uber Black' ? 1.85 : tier === 'Uber Comfort' ? 1.35 : 1.0;
  const nightMultiplier = isNight ? 1.2 : 1.0;

  const rawFare =
    (12 + distanceKm * 5.4 + estimatedMinutes * 1.15) * tierMultiplier * nightMultiplier;
  const estimatedFarePln = Math.max(16, Math.round(rawFare));

  const expectedTipPln = Math.max(
    4,
    Math.round(estimatedFarePln * (tier === 'Uber Black' ? 0.18 : 0.12))
  );

  return {
    waypoints,
    distanceKm,
    estimatedMinutes,
    estimatedFarePln,
    expectedTipPln,
  };
}

export function createCustomAddressUberOrder(
  save: SaveGame,
  pickupAddr: UberMapAddress,
  dropoffAddr: UberMapAddress,
  tier: UberServiceTier = 'UberX',
  seedIndex = 0
): UberPassengerOrder {
  const profile =
    PASSENGER_PROFILES[
      Math.abs(
        seedIndex +
          pickupAddr.id.length * 3 +
          dropoffAddr.id.length * 7 +
          Math.floor((save.currentTimeMinutes || 480) / 5)
      ) % PASSENGER_PROFILES.length
    ];

  const isNight = isUberNightTime(save.currentTimeMinutes);
  const pickupPt = { x: pickupAddr.x, y: pickupAddr.y };
  const dropoffPt = { x: dropoffAddr.x, y: dropoffAddr.y };
  const metrics = calculateRoadRouteMetrics(pickupPt, dropoffPt, tier, isNight);

  return {
    id: `uber-custom-${pickupAddr.id}-${dropoffAddr.id}-${Date.now()}`,
    passengerName: profile.name,
    passengerRating: profile.rating,
    passengerNote: isNight
      ? `${profile.note ? profile.note + ' ' : ''}(Kurs nocny +20%)`
      : profile.note,
    avatarColorHex: profile.avatarColorHex,
    shirtHex: profile.shirtHex,
    serviceTier: tier,
    pickupLocationId: pickupAddr.id,
    pickupName: pickupAddr.name,
    pickupAddress: pickupAddr.streetAddress,
    pickupX: pickupAddr.x,
    pickupY: pickupAddr.y,
    dropoffLocationId: dropoffAddr.id,
    dropoffName: dropoffAddr.name,
    dropoffAddress: dropoffAddr.streetAddress,
    dropoffX: dropoffAddr.x,
    dropoffY: dropoffAddr.y,
    routeWaypoints: metrics.waypoints,
    distanceKm: metrics.distanceKm,
    estimatedMinutes: metrics.estimatedMinutes,
    estimatedFarePln: metrics.estimatedFarePln,
    expectedTipPln: metrics.expectedTipPln,
    isNightRide: isNight,
  };
}

export function generateUberPassengerOrders(
  save: SaveGame,
  count = 7
): UberPassengerOrder[] {
  const allAddresses = getRealMapAddresses(save);
  if (allAddresses.length < 2) return [];

  const mainCityAddresses = allAddresses.filter((a) => a.regionId === 'main_city');
  const otherAddresses = allAddresses.filter((a) => a.regionId !== 'main_city');

  const orders: UberPassengerOrder[] = [];
  const tiers: UberServiceTier[] = ['UberX', 'UberX', 'Uber Comfort', 'UberX', 'Uber Black'];
  const isNightNow = isUberNightTime(save.currentTimeMinutes);

  for (let i = 0; i < count; i++) {
    const poolFrom =
      i < 4 && mainCityAddresses.length >= 4 ? mainCityAddresses : allAddresses;
    const poolTo =
      i < 3 && mainCityAddresses.length >= 4
        ? mainCityAddresses
        : i === 4 && otherAddresses.length > 0
          ? otherAddresses
          : allAddresses;

    const pickup = poolFrom[Math.floor(Math.random() * poolFrom.length)];
    let dropoff = poolTo[Math.floor(Math.random() * poolTo.length)];
    let guard = 0;
    while (dropoff.id === pickup.id && guard < 25) {
      dropoff = allAddresses[Math.floor(Math.random() * allAddresses.length)];
      guard++;
    }
    if (dropoff.id === pickup.id) {
      const fallback = allAddresses.find((a) => a.id !== pickup.id);
      if (fallback) dropoff = fallback;
    }

    const profile =
      PASSENGER_PROFILES[
        (i * 3 + Math.floor(Math.random() * PASSENGER_PROFILES.length)) %
          PASSENGER_PROFILES.length
      ];
    const tier = tiers[i % tiers.length];
    const metrics = calculateRoadRouteMetrics(
      { x: pickup.x, y: pickup.y },
      { x: dropoff.x, y: dropoff.y },
      tier,
      isNightNow
    );

    orders.push({
      id: `uber-ord-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      passengerName: profile.name,
      passengerRating: profile.rating,
      passengerNote: isNightNow
        ? `${profile.note ? profile.note + ' ' : ''}(Taryfa nocna +20%)`
        : profile.note,
      avatarColorHex: profile.avatarColorHex,
      shirtHex: profile.shirtHex,
      serviceTier: tier,
      pickupLocationId: pickup.id,
      pickupName: pickup.name,
      pickupAddress: pickup.streetAddress,
      pickupX: pickup.x,
      pickupY: pickup.y,
      dropoffLocationId: dropoff.id,
      dropoffName: dropoff.name,
      dropoffAddress: dropoff.streetAddress,
      dropoffX: dropoff.x,
      dropoffY: dropoff.y,
      routeWaypoints: metrics.waypoints,
      distanceKm: metrics.distanceKm,
      estimatedMinutes: metrics.estimatedMinutes,
      estimatedFarePln: metrics.estimatedFarePln,
      expectedTipPln: metrics.expectedTipPln,
      isNightRide: isNightNow,
    });
  }

  return orders;
}

export function createInitialUberDriverState(save?: SaveGame): UberDriverState {
  return {
    isOnline: false,
    availableOrders: save ? generateUberPassengerOrders(save, 7) : [],
    activeRide: null,
    history: [],
    totalRidesCompleted: 0,
    totalEarnedPln: 0,
    totalTipsPln: 0,
    totalDrivenKm: 0,
    driverRating: 4.96,
    acceptanceRatePct: 100,
    totalRidesAccepted: 0,
    totalRidesCancelled: 0,
    medicalExamPassed: false,
    psychExamPassed: false,
    cooperationMode: 'none',
    taxiLicenseActive: false,
    accountVerifiedActive: false,
    shiftPreference: 'both',
    currentShift: null,
    lastEndedShift: null,
  };
}

export function ensureUberDriverState(save: SaveGame): UberDriverState {
  if (!save.uberDriver) {
    return createInitialUberDriverState(save);
  }
  const st = save.uberDriver;
  const availableOrders =
    Array.isArray(st.availableOrders) && st.availableOrders.length > 0
      ? st.availableOrders
      : generateUberPassengerOrders(save, 7);

  return {
    ...st,
    availableOrders,
    history: Array.isArray(st.history) ? st.history : [],
    acceptanceRatePct:
      typeof st.acceptanceRatePct === 'number' && Number.isFinite(st.acceptanceRatePct)
        ? Math.max(0, Math.min(100, st.acceptanceRatePct))
        : 100,
    totalRidesAccepted: st.totalRidesAccepted ?? st.totalRidesCompleted ?? 0,
    totalRidesCancelled: st.totalRidesCancelled ?? 0,
  };
}

export function startUberDriverRide(
  save: SaveGame,
  order: UberPassengerOrder,
  playerPos?: Vec2
): { nextSave: SaveGame; started: boolean; message: string } {
  const currentUber = ensureUberDriverState(save);
  const qual = getUberDriverQualificationStatus(save);

  if (!qual.isAccountVerified) {
    return {
      nextSave: save,
      started: false,
      message: `Nie masz jeszcze statusu aktywnego kierowcy! Braki: ${qual.blockingReasons.join(' · ')}`,
    };
  }
  if (!qual.allDriverDocsMet) {
    return {
      nextSave: save,
      started: false,
      message: `Brak aktualnych uprawnień kierowcy: ${qual.blockingReasons.join(' · ')}`,
    };
  }
  if (!qual.carCheck.eligible) {
    return {
      nextSave: save,
      started: false,
      message: `Pojazd nie spełnia wymogów Uber: ${qual.carCheck.reasons.join(' ')}`,
    };
  }
  if (!currentUber.isOnline) {
    return {
      nextSave: save,
      started: false,
      message: 'Jesteś obecnie OFFLINE. Włącz dostępność kierowcy (ONLINE), aby przyjąć kurs.',
    };
  }
  if (qual.carCheck.fuelPct < 5) {
    return {
      nextSave: save,
      started: false,
      message: `Za mało paliwa (${qual.carCheck.fuelPct}%)! Zatankuj pojazd przed przyjęciem kursu.`,
    };
  }

  const origin: Vec2 = playerPos ?? {
    x: MC_DX + 650,
    y: MC_DY + 960,
  };

  const toPickupWaypoints = buildRoadDrivePath(origin, {
    x: order.pickupX,
    y: order.pickupY,
  });

  const activeRide: ActiveUberDriverRide = {
    ...order,
    routeWaypoints: toPickupWaypoints,
    stage: 'to_pickup',
    startedAtTimeMinutes: save.currentTimeMinutes ?? 540,
    startedDate: save.currentDate,
  };

  const nextUber: UberDriverState = {
    ...currentUber,
    isOnline: true,
    activeRide,
    totalRidesAccepted: (currentUber.totalRidesAccepted ?? 0) + 1,
    availableOrders: currentUber.availableOrders.filter((o) => o.id !== order.id),
    currentShift: currentUber.currentShift || {
      ridesCompleted: 0,
      earnedPln: 0,
      startedDate: save.currentDate,
      startedTimeLabel: formatTimeClock(save.currentTimeMinutes),
    },
  };

  const message = `Rozpoczęto kurs Uber (${order.serviceTier})! Pasażer ${order.passengerName} czeka w lokalizacji: ${order.pickupName} (${order.pickupAddress}). Trasa GPS została wyznaczona na mapie.`;

  return {
    nextSave: {
      ...save,
      uberDriver: nextUber,
      events: [
        {
          id: `ev-uber-start-${Date.now()}`,
          date: save.currentDate,
          title: `Rozpoczęto kurs ${order.serviceTier}`,
          description: message,
          tone: 'neutral' as const,
        },
        ...save.events,
      ].slice(0, 50),
    },
    started: true,
    message,
  };
}

export function pickupUberPassenger(
  save: SaveGame,
  currentPos?: Vec2
): { nextSave: SaveGame; message: string } {
  const currentUber = ensureUberDriverState(save);
  const active = currentUber.activeRide;
  if (!active) {
    return { nextSave: save, message: 'Brak aktywnego kursu Uber.' };
  }

  const fromPt: Vec2 = currentPos ?? {
    x: active.pickupX,
    y: active.pickupY,
  };
  const toDropoffWaypoints = buildRoadDrivePath(fromPt, {
    x: active.dropoffX,
    y: active.dropoffY,
  });

  const updatedRide: ActiveUberDriverRide = {
    ...active,
    stage: 'to_dropoff',
    pickedUpAtTimeMinutes: save.currentTimeMinutes ?? active.startedAtTimeMinutes,
    routeWaypoints: toDropoffWaypoints,
  };

  const message = `Pasażer ${active.passengerName} wsiadł do samochodu! Jedź wyznaczoną trasą po drogach do celu: ${active.dropoffName} (${active.dropoffAddress}).`;

  return {
    nextSave: {
      ...save,
      uberDriver: {
        ...currentUber,
        activeRide: updatedRide,
      },
      events: [
        {
          id: `ev-uber-pickup-${Date.now()}`,
          date: save.currentDate,
          title: `Odebrano pasażera: ${active.passengerName}`,
          description: message,
          tone: 'neutral' as const,
        },
        ...save.events,
      ].slice(0, 50),
    },
    message,
  };
}

export function completeUberDriverRide(
  save: SaveGame
): {
  nextSave: SaveGame;
  record: UberCompletedRideRecord | null;
  message: string;
} {
  const currentUber = ensureUberDriverState(save);
  const active = currentUber.activeRide;
  if (!active) {
    return {
      nextSave: save,
      record: null,
      message: 'Brak aktywnego kursu Uber do zakończenia.',
    };
  }

  const activeCar = getActivePlayerUberCar(save);
  const cleanlinessAtRide = Math.round(activeCar?.cleanlinessPct ?? 100);
  const techAtRide = Math.round(activeCar?.techPct ?? 100);
  const isNight = Boolean(active.isNightRide || isUberNightTime(save.currentTimeMinutes));

  // Dynamic passenger rating (1.0 - 5.0 stars), lowered significantly by dirty or worn vehicle
  let rawRating = 4.9 + Math.random() * 0.1; // 4.9 - 5.0 when pristine
  let dirtyCarPenaltyApplied = false;

  if (cleanlinessAtRide < 20) {
    rawRating -= 2.4 + Math.random() * 0.9; // ~1.6 - 2.6★
    dirtyCarPenaltyApplied = true;
  } else if (cleanlinessAtRide < 40) {
    rawRating -= 1.4 + Math.random() * 0.7; // ~2.9 - 3.6★
    dirtyCarPenaltyApplied = true;
  } else if (cleanlinessAtRide < 60) {
    rawRating -= 0.7 + Math.random() * 0.5; // ~3.8 - 4.3★
    dirtyCarPenaltyApplied = true;
  } else if (cleanlinessAtRide < 78) {
    rawRating -= 0.2 + Math.random() * 0.25; // ~4.5 - 4.8★
  }

  if (techAtRide < 65) {
    rawRating -= 0.4 + Math.random() * 0.4;
  }

  const ratingReceived = Math.max(1.0, Math.min(5.0, Math.round(rawRating * 10) / 10));

  const baseFarePln = active.estimatedFarePln;
  const partnerCommissionPct =
    currentUber.cooperationMode === 'fleet_partner'
      ? currentUber.fleetPartnerCommissionPct ?? 12
      : 0;
  const partnerCommissionPln = Math.round(baseFarePln * (partnerCommissionPct / 100));

  const rawTip = Math.max(0, active.expectedTipPln + (Math.floor(Math.random() * 7) - 1));
  const tipPln =
    cleanlinessAtRide < 30 ? 0 : cleanlinessAtRide < 60 ? Math.floor(rawTip * 0.4) : rawTip;

  const totalEarnedPln = Math.max(10, baseFarePln - partnerCommissionPln + tipPln);

  const currentMins = save.currentTimeMinutes ?? 540;
  const rawElapsedMins =
    currentMins >= active.startedAtTimeMinutes
      ? currentMins - active.startedAtTimeMinutes
      : 1440 - active.startedAtTimeMinutes + currentMins;
  const elapsedGameMins = Math.max(active.estimatedMinutes, rawElapsedMins);

  const timeLabel = formatTimeClock(currentMins);

  const record: UberCompletedRideRecord = {
    id: `uber-done-${Date.now()}`,
    date: save.currentDate,
    timeLabel,
    passengerName: active.passengerName,
    serviceTier: active.serviceTier,
    pickupName: active.pickupName,
    pickupAddress: active.pickupAddress,
    dropoffName: active.dropoffName,
    dropoffAddress: active.dropoffAddress,
    distanceKm: active.distanceKm,
    durationMin: elapsedGameMins,
    baseFarePln,
    tipPln,
    partnerCommissionPln: partnerCommissionPln > 0 ? partnerCommissionPln : undefined,
    totalEarnedPln,
    ratingReceived,
    carCleanlinessAtRide: cleanlinessAtRide,
    dirtyCarPenaltyApplied,
    isNightRide: isNight,
  };

  const curBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const nextBankBalance = Math.round((curBank + totalEarnedPln) * 100) / 100;
  const nextBalance = nextBankBalance + (save.cashBalance ?? 0);

  const tx: BankTransaction = {
    id: `tx-uber-${Date.now()}`,
    date: save.currentDate,
    title: `Kurs ${active.serviceTier}${isNight ? ' (Noc)' : ''}: ${active.pickupName} → ${active.dropoffName} (${active.passengerName}${
      tipPln > 0 ? ` +${tipPln} zł napiwku` : ''
    }${partnerCommissionPln > 0 ? `, prowizja partnera -${partnerCommissionPln} zł` : ''})`,
    amount: totalEarnedPln,
    balanceAfter: nextBankBalance,
    category: 'salary',
    counterparty:
      currentUber.cooperationMode === 'fleet_partner' && currentUber.fleetPartnerName
        ? `Uber / ${currentUber.fleetPartnerName}`
        : 'Uber Driver Polska Sp. z o.o.',
  };

  // Degrade active player car: mileage, fuel, slight tech wear, and car dirt (cleanlinessPct)
  const activeCarId = activeCar?.id;
  const updatedCars = save.ownedCars.map((car) => {
    if (car.id !== activeCarId) return car;
    const prevFuel = car.fuelPct ?? 100;
    const prevTech = car.techPct ?? 100;
    const prevClean = car.cleanlinessPct ?? 100;
    const fuelBurn = Math.max(
      1.2,
      Math.round(active.distanceKm * (car.fuelQuality === 'premium' ? 1.05 : 1.45) * 10) / 10
    );
    const techWear = Math.max(0.2, Math.round((active.distanceKm * 0.08 + 0.25) * 10) / 10);
    const dirtLoss = Math.round(4 + Math.min(8, active.distanceKm * 0.55) + (isNight ? 1.5 : 0));
    return {
      ...car,
      mileageKm: Math.round((car.mileageKm + active.distanceKm) * 10) / 10,
      fuelPct: Math.max(0, Math.min(100, Math.round((prevFuel - fuelBurn) * 10) / 10)),
      techPct: Math.max(15, Math.min(100, Math.round((prevTech - techWear) * 10) / 10)),
      cleanlinessPct: Math.max(0, Math.min(100, prevClean - dirtLoss)),
    };
  });

  const prevCount = currentUber.totalRidesCompleted;
  const nextRating =
    Math.round(
      ((currentUber.driverRating * Math.max(1, prevCount) + ratingReceived) /
        (Math.max(1, prevCount) + 1)) *
        100
    ) / 100;

  const prevAcceptance = currentUber.acceptanceRatePct ?? 100;
  const nextAcceptance = Math.min(100, Math.round((prevAcceptance + 1.5) * 10) / 10);

  const refreshedOrders =
    currentUber.availableOrders.length < 5
      ? generateUberPassengerOrders(save, 7)
      : currentUber.availableOrders;

  const prevShift = currentUber.currentShift || {
    ridesCompleted: 0,
    earnedPln: 0,
    startedDate: save.currentDate,
    startedTimeLabel: timeLabel,
  };

  const nextUber: UberDriverState = {
    ...currentUber,
    activeRide: null,
    availableOrders: refreshedOrders,
    history: [record, ...currentUber.history].slice(0, 60),
    totalRidesCompleted: currentUber.totalRidesCompleted + 1,
    totalEarnedPln: currentUber.totalEarnedPln + totalEarnedPln,
    totalTipsPln: currentUber.totalTipsPln + tipPln,
    totalDrivenKm:
      Math.round((currentUber.totalDrivenKm + active.distanceKm) * 10) / 10,
    driverRating: nextRating,
    acceptanceRatePct: nextAcceptance,
    currentShift: {
      ...prevShift,
      ridesCompleted: prevShift.ridesCompleted + 1,
      earnedPln: prevShift.earnedPln + totalEarnedPln,
    },
  };

  const dirtyNote = dirtyCarPenaltyApplied
    ? ` Uwaga: brudne auto (${cleanlinessAtRide}%) obniżyło ocenę pasażera do ★${ratingReceived.toFixed(1)} — odwiedź myjnię!`
    : ` Ocena pasażera: ★${ratingReceived.toFixed(1)}.`;

  const message = `Ukończono kurs Uber (${active.pickupName} → ${active.dropoffName}, ${active.distanceKm.toFixed(1)} km)! Wpływ na konto bankowe: +${totalEarnedPln} PLN${
    partnerCommissionPln > 0 ? ` (po prowizji partnera -${partnerCommissionPln} zł)` : ''
  }.${dirtyNote}`;

  const nextWithSave = awardSkillExperience(
    {
      ...save,
      balance: nextBalance,
      bankBalance: nextBankBalance,
      ownedCars: updatedCars,
      uberDriver: nextUber,
      transactions: [tx, ...save.transactions].slice(0, 100),
      events: [
        {
          id: `ev-uber-done-${Date.now()}`,
          date: save.currentDate,
          title: `Kurs Uber +${totalEarnedPln} PLN (★${ratingReceived.toFixed(1)})`,
          description: message,
          tone: dirtyCarPenaltyApplied ? ('warning' as const) : ('positive' as const),
          amount: totalEarnedPln,
        },
        ...save.events,
      ].slice(0, 50),
    },
    { automotive: 1.1, retail: 0.6 }
  );

  return {
    nextSave: nextWithSave,
    record,
    message,
  };
}

export function cancelUberDriverRide(save: SaveGame): SaveGame {
  const currentUber = ensureUberDriverState(save);
  if (!currentUber.activeRide) return save;
  const cancelledName = currentUber.activeRide.passengerName;
  const prevAcceptance = currentUber.acceptanceRatePct ?? 100;
  const nextAcceptance = Math.max(5, Math.round((prevAcceptance - 6) * 10) / 10);

  return {
    ...save,
    uberDriver: {
      ...currentUber,
      activeRide: null,
      totalRidesCancelled: (currentUber.totalRidesCancelled ?? 0) + 1,
      acceptanceRatePct: nextAcceptance,
    },
    events: [
      {
        id: `ev-uber-cancel-${Date.now()}`,
        date: save.currentDate,
        title: `Anulowano kurs Uber (Akceptacja: ${nextAcceptance}%)`,
        description: `Anulowano kurs dla pasażera ${cancelledName}. Wskaźnik akceptacji spadł z ${prevAcceptance}% do ${nextAcceptance}%.`,
        tone: 'warning' as const,
      },
      ...save.events,
    ].slice(0, 50),
  };
}
