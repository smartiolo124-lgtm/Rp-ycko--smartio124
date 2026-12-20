import { getZabkaItemById } from './realEstate';
import { OwnedCar } from './cars';
import { isCarInWorkshopQueue } from './carService';
import {
  getActiveHomeWorldLayout,
  getParentsHomeWorldLayout,
  getRoadZoneInfoAtPoint,
  LIVE_LOCATIONS,
  WORLD_PARKING_BAYS,
  WORLD_SPEED_CAMERAS,
} from './liveWorld';
import {
  BackpackItemStack,
  LiveVehiclePosition,
  PoliceTheftKind,
  PoliceTheftReport,
  SaveGame,
} from './types';

export const PLAYER_VEHICLE_THEFT_MIN_VALUE_PLN = 400_000;
export const PLAYER_VEHICLE_LOCKED_NIGHT_THEFT_CHANCE = 0.06;
const NIGHT_DURATION_MINUTES = 450; // 22:00 - 05:30

export interface VehicleParkingZoneContext {
  zoneLabel: string;
  wellLit: boolean;
  hasCctv: boolean;
  pedestrianTraffic: 'low' | 'medium' | 'high';
  isPrivateDriveway: boolean;
  isNight: boolean;
}

export interface VehicleTheftRiskAssessment {
  valueTier: 'low' | 'elevated' | 'high';
  isLuxuryOrSport: boolean;
  isLocked: boolean;
  trunkOpen: boolean;
  hasAlarm: boolean;
  hasImmobilizer: boolean;
  unattendedHours: number;
  wholeVehicleRiskPerHour: number;
  contentsRiskPerHour: number;
  zoneContext: VehicleParkingZoneContext;
}

function addDaysLocalISO(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function diffDaysLocalISO(fromIso: string, toIso: string): number {
  const a = Date.parse(`${fromIso}T00:00:00Z`);
  const b = Date.parse(`${toIso}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.max(0, Math.round((b - a) / 86400000));
}

export function formatTimeMinutesClock(timeMinutes: number): string {
  const m = ((Math.floor(timeMinutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function isLuxuryOrSportCar(car: OwnedCar): boolean {
  const bt = (car.config?.bodyType || '').toLowerCase();
  const brand = (car.config?.brand || '').toLowerCase();
  const hp = car.config?.hp || 120;
  const val = car.currentValue || 0;
  if (bt === 'supercar' || bt === 'coupe') return true;
  if (
    brand.includes('porsche') ||
    brand.includes('ferrari') ||
    brand.includes('lamborghini') ||
    brand.includes('maserati') ||
    brand.includes('rolls') ||
    brand.includes('bentley') ||
    brand.includes('aston')
  ) {
    return true;
  }
  return hp >= 300 || val >= 180000;
}

export function computeVehicleParkingZoneContext(
  save: SaveGame,
  pos: Pick<LiveVehiclePosition, 'x' | 'y' | 'locationId'> | null | undefined
): VehicleParkingZoneContext {
  const fallbackPos = pos ?? { x: 1850, y: 2150 };
  const roadInfo = getRoadZoneInfoAtPoint(fallbackPos.x, fallbackPos.y);
  const timeMin = ((Math.floor(save.currentTimeMinutes || 0) % 1440) + 1440) % 1440;
  const isNight = timeMin >= 1320 || timeMin < 330; // 22:00 - 05:30

  const activeHome = getActiveHomeWorldLayout(save);
  const parentsHome = getParentsHomeWorldLayout(save);
  const nearActiveDriveway =
    Math.hypot(fallbackPos.x - activeHome.drivewaySpot.x, fallbackPos.y - activeHome.drivewaySpot.y) < 120;
  const nearParentsDriveway =
    Math.hypot(fallbackPos.x - parentsHome.drivewaySpot.x, fallbackPos.y - parentsHome.drivewaySpot.y) < 120;
  const isPrivateDriveway = nearActiveDriveway || nearParentsDriveway;

  const nearestCameraDist = WORLD_SPEED_CAMERAS.reduce(
    (best, cam) => Math.min(best, Math.hypot(fallbackPos.x - cam.x, fallbackPos.y - cam.y)),
    Infinity
  );
  const guardedLocIds = new Set(['bank', 'police_station', 'casino', 'hospital', 'urzad_miasta', 'mord', 'dealer_audi', 'dealer_mercedes', 'dealer_bmw']);
  const nearGuardedLoc = LIVE_LOCATIONS.some(
    (loc) =>
      guardedLocIds.has(loc.id) &&
      Math.hypot(fallbackPos.x - loc.carParkSpot.x, fallbackPos.y - loc.carParkSpot.y) < 260
  );
  const nearLitBay = WORLD_PARKING_BAYS.some(
    (bay) =>
      fallbackPos.x >= bay.x - 40 &&
      fallbackPos.x <= bay.x + bay.w + 40 &&
      fallbackPos.y >= bay.y - 40 &&
      fallbackPos.y <= bay.y + bay.h + 40
  );

  const inUrbanCore = roadInfo.inBuiltUpArea || nearLitBay || nearGuardedLoc;
  const isRemoteRural =
    !inUrbanCore &&
    (roadInfo.zoneId === 'countryside' ||
      roadInfo.zoneId === 'small_town' ||
      !roadInfo.inBuiltUpArea);

  const wellLit = isPrivateDriveway || inUrbanCore || nearLitBay || !isNight;
  const hasCctv = nearGuardedLoc || nearestCameraDist < 340;
  const pedestrianTraffic: 'low' | 'medium' | 'high' = isNight
    ? inUrbanCore
      ? 'low'
      : 'low'
    : nearGuardedLoc || (roadInfo.inBuiltUpArea && nearLitBay)
      ? 'high'
      : isRemoteRural
        ? 'low'
        : 'medium';

  return {
    zoneLabel: isPrivateDriveway
      ? nearParentsDriveway
        ? `Podjazd rodzinny (${parentsHome.address})`
        : `Podjazd przy domu (${activeHome.address})`
      : roadInfo.roadName || 'Miasto',
    wellLit,
    hasCctv,
    pedestrianTraffic,
    isPrivateDriveway,
    isNight,
  };
}

export function evaluateParkedVehicleTheftRisk(
  save: SaveGame,
  car: OwnedCar,
  pos: Pick<LiveVehiclePosition, 'x' | 'y' | 'locationId'> | null | undefined,
  currentTotalMinutes: number
): VehicleTheftRiskAssessment {
  const zoneContext = computeVehicleParkingZoneContext(save, pos);
  const val = Math.max(0, car.currentValue || car.purchasePrice || 0);
  const valueTier: 'low' | 'elevated' | 'high' =
    val <= PLAYER_VEHICLE_THEFT_MIN_VALUE_PLN ? 'low' : 'high';
  const isLux = isLuxuryOrSportCar(car);

  const isLocked = Boolean(car.keyProfile?.isLocked);
  const trunkOpen = Boolean(car.keyProfile?.trunkOpen);
  const hasAlarm = Boolean(car.hasAlarm);
  const hasImmobilizer = Boolean(car.hasImmobilizer);

  const parkedSince =
    typeof car.parkedSinceTotalMinutes === 'number'
      ? car.parkedSinceTotalMinutes
      : currentTotalMinutes;
  const unattendedHours = Math.max(0.25, (currentTotalMinutes - parkedSince) / 60);

  // Vehicles safely parked inside a garage have strictly 0% theft risk
  if (car.parkedInGarageId) {
    return {
      valueTier: 'low',
      isLuxuryOrSport: isLux,
      isLocked: true,
      trunkOpen: false,
      hasAlarm,
      hasImmobilizer,
      unattendedHours,
      wholeVehicleRiskPerHour: 0,
      contentsRiskPerHour: 0,
      zoneContext: {
        ...zoneContext,
        zoneLabel: 'Zamknięty garaż (0% ryzyka)',
        wellLit: true,
        hasCctv: true,
        isPrivateDriveway: true,
      },
    };
  }

  // Only vehicles strictly worth MORE than 400 000 PLN can be stolen
  if (val <= PLAYER_VEHICLE_THEFT_MIN_VALUE_PLN) {
    return {
      valueTier: 'low',
      isLuxuryOrSport: isLux,
      isLocked,
      trunkOpen,
      hasAlarm,
      hasImmobilizer,
      unattendedHours,
      wholeVehicleRiskPerHour: 0,
      contentsRiskPerHour: 0,
      zoneContext,
    };
  }

  const isSecuredLocked = isLocked && !trunkOpen;

  if (isSecuredLocked) {
    // Locked vehicle > 400k PLN, out of range at night: exact 6% chance per night (0% during daytime)
    const perHourFromNight = zoneContext.isNight
      ? 1 - Math.pow(1 - PLAYER_VEHICLE_LOCKED_NIGHT_THEFT_CHANCE, 1 / (NIGHT_DURATION_MINUTES / 60))
      : 0;
    return {
      valueTier,
      isLuxuryOrSport: isLux,
      isLocked,
      trunkOpen,
      hasAlarm,
      hasImmobilizer,
      unattendedHours,
      wholeVehicleRiskPerHour: perHourFromNight,
      contentsRiskPerHour: 0,
      zoneContext,
    };
  }

  // Unlocked (or trunk left open) vehicle > 400k PLN
  let baseWhole = 0.048;
  if (isLux) {
    baseWhole *= 1.55;
  }

  const baseContents =
    0.032 +
    ((car.stashedCash || 0) > 1000 ? 0.018 : 0) +
    ((car.trunkItems?.length || 0) > 0 ? 0.015 : 0);

  // Day/Night & Lighting & CCTV & Pedestrians
  const nightMult = zoneContext.isNight ? 1.85 : 0.72;
  const lightMult = zoneContext.wellLit ? 0.8 : 1.55;
  const cctvMult = zoneContext.hasCctv ? 0.45 : 1.15;
  const pedWholeMult =
    zoneContext.pedestrianTraffic === 'high'
      ? 0.62
      : zoneContext.pedestrianTraffic === 'medium'
        ? 0.95
        : 1.38;
  const pedContentsMult =
    zoneContext.pedestrianTraffic === 'high'
      ? 1.2
      : zoneContext.pedestrianTraffic === 'medium'
        ? 0.95
        : 1.15;
  const drivewayMult = zoneContext.isPrivateDriveway ? 0.42 : 1.0;
  const durationMult = 1 + Math.min(1.85, unattendedHours / 14);

  const lockWholeMult = isLocked ? 0.25 : 1.0; // trunkOpen is true here
  const alarmMult = hasAlarm && car.alarmArmed !== false ? 0.48 : 1.0;
  const immobMult = hasImmobilizer ? 0.65 : 1.0;

  const wholeVehicleRiskPerHour = Math.min(
    0.45,
    baseWhole *
      nightMult *
      lightMult *
      cctvMult *
      pedWholeMult *
      drivewayMult *
      durationMult *
      lockWholeMult *
      alarmMult *
      immobMult
  );

  const contentsRiskPerHour = Math.min(
    0.55,
    baseContents *
      nightMult *
      lightMult *
      cctvMult *
      pedContentsMult *
      drivewayMult *
      durationMult *
      (hasAlarm && car.alarmArmed !== false ? 0.6 : 1.0)
  );

  return {
    valueTier,
    isLuxuryOrSport: isLux,
    isLocked,
    trunkOpen,
    hasAlarm,
    hasImmobilizer,
    unattendedHours,
    wholeVehicleRiskPerHour,
    contentsRiskPerHour,
    zoneContext,
  };
}

function summarizeTrunkItems(items: BackpackItemStack[] | undefined): { summary: string; count: number } {
  if (!Array.isArray(items) || items.length === 0) return { summary: '', count: 0 };
  let count = 0;
  const parts: string[] = [];
  for (const stack of items) {
    if (stack.quantity <= 0) continue;
    count += stack.quantity;
    const spec = getZabkaItemById(stack.itemId);
    parts.push(`${spec?.name || stack.itemId} ×${stack.quantity}`);
  }
  return { summary: parts.join(', '), count };
}

export function getTotalGameMinutesForSave(save: SaveGame): number {
  const daysEpoch = Math.floor(Date.parse(`${save.currentDate}T00:00:00Z`) / 86400000);
  const safeDays = Number.isFinite(daysEpoch) ? daysEpoch : 20500;
  return safeDays * 1440 + Math.max(0, Math.floor(save.currentTimeMinutes || 0));
}

/**
 * Simulates passive theft risk for parked, unattended vehicles when player is away.
 * IMPORTANT: Never emits automatic notifications/events when unwitnessed —
 * the player discovers missing vehicle/cash/items on their own!
 */
export function tickParkedVehicleThefts(
  state: SaveGame,
  minutesElapsed: number,
  options?: { playerWitnessing?: boolean }
): SaveGame {
  if (minutesElapsed <= 0) return state;
  if (state.activeDrive?.isDriving || state.playerLocation?.zone === 'auto') {
    return state;
  }
  const usable = (state.ownedCars || []).filter(
    (c) =>
      !c.parkedInGarageId &&
      !c.confiscatedByPolice &&
      c.vehicleStatus !== 'skradziony' &&
      !c.isRental &&
      c.activeP2PRental?.status !== 'active' &&
      !isCarInWorkshopQueue(state, c.id)
  );
  if (usable.length === 0) return state;

  const targetCar = usable.find((c) => c.id === state.selectedCarId) ?? usable[0];
  if (!targetCar) return state;

  // Hard rule: vehicles worth 400 000 PLN or less are NEVER stolen
  const targetCarValue = Math.max(0, targetCar.currentValue || targetCar.purchasePrice || 0);
  if (targetCarValue <= PLAYER_VEHICLE_THEFT_MIN_VALUE_PLN) {
    return state;
  }

  const fallbackHome = getActiveHomeWorldLayout(state);
  const carPos = state.parkedVehiclePos ?? fallbackHome.drivewaySpot;

  // Player standing nearby in exterior deters thieves (out-of-range check)
  if (
    options?.playerWitnessing ||
    (state.playerLocation?.zone === 'zewnatrz' &&
      typeof state.playerLocation.x === 'number' &&
      typeof state.playerLocation.y === 'number' &&
      Math.hypot(state.playerLocation.x - carPos.x, state.playerLocation.y - carPos.y) < 130)
  ) {
    return state;
  }

  const nowTotalMins = getTotalGameMinutesForSave(state);
  const prevParkedTotal =
    typeof targetCar.parkedSinceTotalMinutes === 'number'
      ? targetCar.parkedSinceTotalMinutes
      : nowTotalMins - minutesElapsed;

  const hoursStep = Math.min(24, minutesElapsed / 60);
  // Require at least 20 mins unattended before opportunistic thieves strike
  if (nowTotalMins - prevParkedTotal < 20 && minutesElapsed < 20) {
    return state;
  }

  const risk = evaluateParkedVehicleTheftRisk(
    state,
    { ...targetCar, parkedSinceTotalMinutes: prevParkedTotal },
    carPos,
    nowTotalMins
  );

  const isSecuredLocked = risk.isLocked && !risk.trunkOpen;
  let pWhole = 0;

  if (isSecuredLocked) {
    // Locked vehicle > 400 000 PLN, out of range: exact 6% chance per night (0% daytime)
    const coversNight = risk.zoneContext.isNight || minutesElapsed >= NIGHT_DURATION_MINUTES;
    if (!coversNight) return state;
    const nightFraction = Math.min(1, minutesElapsed / NIGHT_DURATION_MINUTES);
    pWhole = 1 - Math.pow(1 - PLAYER_VEHICLE_LOCKED_NIGHT_THEFT_CHANCE, nightFraction);
  } else {
    // Unlocked (or trunk left open) vehicle > 400 000 PLN
    pWhole = 1 - Math.pow(Math.max(0.01, 1 - risk.wholeVehicleRiskPerHour), hoursStep);
  }

  const hasContentsToSteal =
    !isSecuredLocked &&
    ((targetCar.stashedCash || 0) > 0 || (targetCar.trunkItems || []).some((s) => s.quantity > 0));
  const pContents = hasContentsToSteal
    ? 1 - Math.pow(Math.max(0.01, 1 - risk.contentsRiskPerHour), hoursStep)
    : 0;

  const rollWhole = Math.random();
  const rollContents = Math.random();

  if (rollWhole < pWhole) {
    // Whole vehicle stolen silently! Disappears from map, stays in owner data with status 'skradziony'
    const clockStr = formatTimeMinutesClock(state.currentTimeMinutes || 0);
    const locationStr = `${risk.zoneContext.zoneLabel} (${clockStr})`;
    const nextOwnedCars = (state.ownedCars || []).map((c) => {
      if (c.id !== targetCar.id) return c;
      return {
        ...c,
        vehicleStatus: 'skradziony' as const,
        stolenDate: state.currentDate,
        stolenTimeMinutes: Math.floor(state.currentTimeMinutes || 0),
        stolenLocation: locationStr,
        stolenWasLocked: risk.isLocked && !risk.trunkOpen,
        parkedAtZoneLabel: risk.zoneContext.zoneLabel,
        parkedHasCctv: risk.zoneContext.hasCctv,
        parkedWellLit: risk.zoneContext.wellLit,
        parkedPedestrianTraffic: risk.zoneContext.pedestrianTraffic,
      };
    });

    const nextSelected =
      nextOwnedCars.find(
        (c) => c.id !== targetCar.id && !c.confiscatedByPolice && c.vehicleStatus !== 'skradziony'
      )?.id ?? null;

    // Sync parentsVehicles if it was a family loaner
    let nextParentsFleet = state.parentsVehicles;
    let nextParentsPrimary = state.parentsVehicle;
    if (targetCar.isFamilyLoaner) {
      const pVehId = targetCar.parentsVehicleId || targetCar.id;
      if (Array.isArray(state.parentsVehicles)) {
        nextParentsFleet = state.parentsVehicles.map((pv) =>
          (pv.vehicleId || `parents_veh_${pv.id}`) === pVehId || pv.id === pVehId
            ? {
                ...pv,
                vehicleStatus: 'skradziony' as const,
                stolenDate: state.currentDate,
                stolenLocation: locationStr,
                isLoanedToPlayer: false,
              }
            : pv
        );
      }
      if (nextParentsPrimary?.hasCar) {
        const primId = nextParentsPrimary.vehicleId || `parents_veh_${nextParentsPrimary.id}`;
        if (primId === pVehId || nextParentsPrimary.id === pVehId) {
          nextParentsPrimary = {
            ...nextParentsPrimary,
            vehicleStatus: 'skradziony',
            stolenDate: state.currentDate,
            stolenLocation: locationStr,
            isLoanedToPlayer: false,
          };
        }
      }
    }

    return {
      ...state,
      ownedCars: nextOwnedCars,
      selectedCarId: nextSelected,
      parkedVehiclePos: null,
      ...(nextParentsFleet ? { parentsVehicles: nextParentsFleet } : {}),
      ...(nextParentsPrimary ? { parentsVehicle: nextParentsPrimary } : {}),
      startPreferences:
        nextParentsPrimary && state.startPreferences
          ? { ...state.startPreferences, parentsVehicle: nextParentsPrimary }
          : state.startPreferences,
    };
  }

  if (hasContentsToSteal && rollContents < pContents) {
    // Contents stolen silently (cash from glovebox and/or items from trunk)
    const stolenCash = Math.max(0, Math.round((targetCar.stashedCash || 0) * 100) / 100);
    const trunkSummary = summarizeTrunkItems(targetCar.trunkItems);
    const clockStr = formatTimeMinutesClock(state.currentTimeMinutes || 0);
    const locationStr = `${risk.zoneContext.zoneLabel} (${clockStr})`;

    const nextOwnedCars = (state.ownedCars || []).map((c) => {
      if (c.id !== targetCar.id) return c;
      return {
        ...c,
        stashedCash: 0,
        trunkItems: [],
        lastContentsTheft: {
          date: state.currentDate,
          timeMinutes: Math.floor(state.currentTimeMinutes || 0),
          location: locationStr,
          stolenCashPln: stolenCash,
          stolenItemsSummary: trunkSummary.summary,
          stolenItemsCount: trunkSummary.count,
          wasLocked: risk.isLocked && !risk.trunkOpen,
        },
      };
    });

    return {
      ...state,
      ownedCars: nextOwnedCars,
    };
  }

  return state;
}

export interface SubmitPoliceTheftReportInput {
  reportChannel: 'komisariat' | 'telefon_mobywatel';
  theftKind: PoliceTheftKind;
  vehicleId?: string;
  brand: string;
  modelName: string;
  plateNumber: string;
  colorName: string;
  incidentLocation: string;
  incidentTimeLabel: string;
  stolenDescription: string;
  stolenCashPln?: number;
  stolenVehicleValuePln?: number;
  stolenItemsCount?: number;
}

export function submitPoliceTheftReport(
  state: SaveGame,
  input: SubmitPoliceTheftReportInput
): { nextState: SaveGame; report?: PoliceTheftReport; error?: string; message?: string } {
  if (!input.brand.trim() || !input.modelName.trim()) {
    return { nextState: state, error: 'Podaj markę i model pojazdu.' };
  }
  if (!input.incidentLocation.trim()) {
    return { nextState: state, error: 'Podaj miejsce kradzieży.' };
  }
  const isWholeVehicle = input.theftKind === 'whole_vehicle' || input.theftKind === 'caly_pojazd';
  if (!input.stolenDescription.trim() && !isWholeVehicle) {
    return { nextState: state, error: 'Opisz skradzione mienie (gotówka / przedmioty).' };
  }

  const existing = Array.isArray(state.policeTheftReports) ? state.policeTheftReports : [];
  if (
    input.vehicleId &&
    isWholeVehicle &&
    existing.some((r) => r.vehicleId === input.vehicleId && (r.theftKind === 'whole_vehicle' || r.theftKind === 'caly_pojazd') && (r.status === 'przyjete' || r.status === 'w_toku'))
  ) {
    return { nextState: state, error: 'Sprawa kradzieży tego pojazdu jest już zarejestrowana na Policji.' };
  }

  const matchedCar = input.vehicleId
    ? (state.ownedCars || []).find((c) => c.id === input.vehicleId)
    : undefined;

  const year = state.currentDate.slice(0, 4) || '2026';
  const seq = String(existing.length + 101).padStart(4, '0');
  const caseNumber = `KMP/KRADZ/${year}/${seq}`;

  const resolveDays = 4 + Math.floor(Math.random() * 6); // 4-9 days
  const expectedResolveDate = addDaysLocalISO(state.currentDate, resolveDays);

  // Realistic non-guaranteed recovery probability
  let recoveryChance = isWholeVehicle ? 0.24 : 0.14;
  if (matchedCar?.parkedHasCctv) recoveryChance += 0.12;
  if (matchedCar?.hasImmobilizer) recoveryChance += 0.06;
  if (matchedCar?.stolenDate === state.currentDate) recoveryChance += 0.08;
  recoveryChance = Math.min(0.48, recoveryChance);

  const report: PoliceTheftReport = {
    id: `theft_rep_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    caseNumber,
    reportChannel: input.reportChannel,
    filedDate: state.currentDate,
    filedTimeMinutes: Math.floor(state.currentTimeMinutes || 0),
    theftKind: input.theftKind,
    vehicleId: input.vehicleId,
    brand: input.brand.trim(),
    modelName: input.modelName.trim(),
    plateNumber: (input.plateNumber || 'BRAK TABLIC').trim().toUpperCase(),
    colorName: (input.colorName || 'Nieznany').trim(),
    incidentLocation: input.incidentLocation.trim(),
    incidentTimeLabel: input.incidentTimeLabel.trim() || formatTimeMinutesClock(state.currentTimeMinutes || 0),
    stolenDescription:
      input.stolenDescription.trim() ||
      `Pojazd ${input.brand.trim()} ${input.modelName.trim()} (${input.plateNumber.trim().toUpperCase()})`,
    stolenCashPln: Math.max(0, input.stolenCashPln ?? matchedCar?.lastContentsTheft?.stolenCashPln ?? 0),
    stolenVehicleValuePln: Math.max(0, input.stolenVehicleValuePln ?? matchedCar?.currentValue ?? 0),
    stolenItemsCount: Math.max(0, input.stolenItemsCount ?? matchedCar?.lastContentsTheft?.stolenItemsCount ?? 0),
    status: 'przyjete',
    statusNote: 'Zawiadomienie przyjęte. Trwa rejestracja w systemie KSIP i rozesłanie komunikatu do patroli.',
    lastUpdatedDate: state.currentDate,
    expectedResolveDate,
    recoveryChance,
    recoveredProcessed: false,
  };

  const nextOwnedCars = (state.ownedCars || []).map((c) =>
    c.id === input.vehicleId ? { ...c, stolenReportedDate: state.currentDate } : c
  );

  return {
    nextState: {
      ...state,
      ownedCars: nextOwnedCars,
      policeTheftReports: [report, ...existing],
    },
    report,
    message: `Przyjęto zawiadomienie o kradzieży. Numer sprawy: ${caseNumber}. Policja nie gwarantuje odzyskania mienia.`,
  };
}

/**
 * Advances active police theft reports during daily simulation.
 */
export function tickPoliceTheftReports(
  state: SaveGame,
  currentDate: string
): { nextState: SaveGame; highlights: string[] } {
  const reports = Array.isArray(state.policeTheftReports) ? state.policeTheftReports : [];
  if (reports.length === 0) return { nextState: state, highlights: [] };

  let changed = false;
  let nextOwnedCars = state.ownedCars;
  let nextParentsFleet = state.parentsVehicles;
  let nextParentsPrimary = state.parentsVehicle;
  const highlights: string[] = [];

  const updatedReports = reports.map((rep) => {
    if (rep.status === 'nieodnaleziono' || rep.status === 'odnaleziono') return rep;

    const daysSinceFiled = diffDaysLocalISO(rep.filedDate, currentDate);
    if (rep.status === 'przyjete' && daysSinceFiled >= 1) {
      changed = true;
      return {
        ...rep,
        status: 'w_toku' as const,
        lastUpdatedDate: currentDate,
        statusNote:
          'Sprawa w toku — wydział kryminalny analizuje zapisy monitoringu miejskiego i patrole sprawdzają strefy postoju.',
      };
    }

    if (rep.status === 'w_toku' && currentDate >= rep.expectedResolveDate) {
      changed = true;
      const recovered = Math.random() < rep.recoveryChance;
      if (recovered && !rep.recoveredProcessed) {
        if (rep.vehicleId && (rep.theftKind === 'whole_vehicle' || rep.theftKind === 'cash_and_items')) {
          const homeSpot = getActiveHomeWorldLayout(state).drivewaySpot;
          nextOwnedCars = (nextOwnedCars || []).map((c) => {
            if (c.id !== rep.vehicleId) return c;
            return {
              ...c,
              vehicleStatus: 'active' as const,
              techPct: Math.max(45, (c.techPct ?? 95) - 12),
              fuelPct: Math.max(8, Math.round((c.fuelPct ?? 60) * 0.4)),
            };
          });
          // Sync family loaner back if applicable
          const recoveredCar = (nextOwnedCars || []).find((c) => c.id === rep.vehicleId);
          if (recoveredCar?.isFamilyLoaner) {
            const pId = recoveredCar.parentsVehicleId || recoveredCar.id;
            if (Array.isArray(nextParentsFleet)) {
              nextParentsFleet = nextParentsFleet.map((pv) =>
                (pv.vehicleId || `parents_veh_${pv.id}`) === pId || pv.id === pId
                  ? { ...pv, vehicleStatus: 'active' as const }
                  : pv
              );
            }
            if (nextParentsPrimary?.hasCar) {
              const primId = nextParentsPrimary.vehicleId || `parents_veh_${nextParentsPrimary.id}`;
              if (primId === pId || nextParentsPrimary.id === pId) {
                nextParentsPrimary = { ...nextParentsPrimary, vehicleStatus: 'active' };
              }
            }
          }
          if (!state.parkedVehiclePos && homeSpot) {
            // parked pos handled at return
          }
        }
        highlights.push(
          `🚓 KMP (${rep.caseNumber}): Odnaleziono skradziony obiekt (${rep.brand} ${rep.modelName})!`
        );
        return {
          ...rep,
          status: 'odnaleziono' as const,
          lastUpdatedDate: currentDate,
          recoveredProcessed: true,
          statusNote:
            rep.theftKind === 'whole_vehicle'
              ? 'Patrol odnalazł pojazd na parkingu na obrzeżach miasta. Samochód wrócił do dyspozycji właściciela.'
              : 'Część skradzionego mienia została zabezpieczona podczas kontroli drogowej.',
        };
      }

      highlights.push(
        `📋 KMP (${rep.caseNumber}): Dochodzenie w sprawie ${rep.brand} ${rep.modelName} umorzone (nie odnaleziono sprawców).`
      );
      return {
        ...rep,
        status: 'nieodnaleziono' as const,
        lastUpdatedDate: currentDate,
        recoveredProcessed: true,
        statusNote:
          'Postępowanie zakończone z powodu niewykrycia sprawców. Sprawę można wykorzystać jako podstawę do likwidacji szkody z polisy kradzieżowej.',
      };
    }

    return rep;
  });

  if (!changed) return { nextState: state, highlights: [] };

  let nextState: SaveGame = {
    ...state,
    ownedCars: nextOwnedCars,
    policeTheftReports: updatedReports,
    ...(nextParentsFleet ? { parentsVehicles: nextParentsFleet } : {}),
    ...(nextParentsPrimary ? { parentsVehicle: nextParentsPrimary } : {}),
  };

  if (!nextState.selectedCarId) {
    const recoveredActive = (nextOwnedCars || []).find(
      (c) => !c.confiscatedByPolice && c.vehicleStatus !== 'skradziony'
    );
    if (recoveredActive) {
      nextState = {
        ...nextState,
        selectedCarId: recoveredActive.id,
        parkedVehiclePos: nextState.parkedVehiclePos ?? getActiveHomeWorldLayout(nextState).drivewaySpot,
      };
    }
  }

  return { nextState, highlights };
}
