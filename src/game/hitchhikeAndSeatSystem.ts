import type { OwnedCar } from './cars';
import { ensureTrafficCarVehicleIdentity } from './carjackingSystem';
import {
  getResolvedLiveLocations,
  type LiveCarClass,
  type LiveTrafficCar,
  type LiveTrafficVehicleKind,
  type Vec2,
} from './liveWorld';
import type { SaveGame } from './types';

export type VehicleSeatId =
  | 'driver'
  | 'front_right'
  | 'rear_left'
  | 'rear_center'
  | 'rear_right';

export interface VehicleSeatSpec {
  id: VehicleSeatId;
  label: string;
  shortLabel: string;
  row: 'front' | 'rear';
  col: 'left' | 'center' | 'right';
  isDriver: boolean;
  icon: string;
}

export interface HitchhikeDestinationOption {
  id: string;
  label: string;
  walkPoint: Vec2;
  curbPoint: Vec2;
  distanceKm: number;
  etaSec: number;
}

export interface HitchhikeOffer {
  carId: string;
  brand: string;
  modelName: string;
  plateNumber: string;
  paintHex: string;
  carClass: LiveCarClass;
  vehicleKind?: LiveTrafficVehicleKind;
  driverName: string;
  driverRole: string;
  greeting: string;
  seatsCount: number;
  doorsCount: number;
  destinations: HitchhikeDestinationOption[];
}

export function getOwnedCarSeatMetrics(car: OwnedCar | null | undefined): {
  seatsCount: number;
  doorsCount: number;
} {
  if (!car) return { seatsCount: 5, doorsCount: 5 };
  if (typeof car.seatsCount === 'number' && car.seatsCount >= 2) {
    return {
      seatsCount: car.seatsCount,
      doorsCount: typeof car.doorsCount === 'number' ? car.doorsCount : car.seatsCount <= 2 ? 2 : 5,
    };
  }
  const body = car.config?.bodyType;
  if (car.isTruckCatC || car.config?.isTruckCatC) {
    return { seatsCount: 2, doorsCount: 2 };
  }
  if (body === 'supercar') {
    return { seatsCount: 2, doorsCount: 2 };
  }
  if (body === 'coupe') {
    return { seatsCount: 4, doorsCount: 2 };
  }
  return { seatsCount: 5, doorsCount: 5 };
}

export function getTrafficCarSeatMetrics(car: LiveTrafficCar | null | undefined): {
  seatsCount: number;
  doorsCount: number;
} {
  if (!car) return { seatsCount: 5, doorsCount: 5 };
  if (car.vehicleKind === 'semi_truck') return { seatsCount: 2, doorsCount: 2 };
  if (car.vehicleKind === 'van') return { seatsCount: 3, doorsCount: 4 };
  if (car.carClass === 'sport') return { seatsCount: 2, doorsCount: 2 };
  return { seatsCount: 5, doorsCount: 5 };
}

export function getVehicleSeatLayout(opts: {
  seatsCount?: number;
  doorsCount?: number;
  carClass?: LiveCarClass;
  vehicleKind?: LiveTrafficVehicleKind;
}): VehicleSeatSpec[] {
  const isTruck = opts.vehicleKind === 'semi_truck';
  const rawSeats =
    typeof opts.seatsCount === 'number' && opts.seatsCount >= 2
      ? opts.seatsCount
      : isTruck || opts.carClass === 'sport'
        ? 2
        : opts.doorsCount === 2
          ? 4
          : 5;

  const seats: VehicleSeatSpec[] = [
    {
      id: 'driver',
      label: 'Fotel kierowcy (Przód Lewy)',
      shortLabel: 'Kierowca',
      row: 'front',
      col: 'left',
      isDriver: true,
      icon: '🛞',
    },
    {
      id: 'front_right',
      label: isTruck ? 'Fotel pasażera w kabinie (Przód Prawy)' : 'Przód Prawy (obok kierowcy)',
      shortLabel: 'Przód P',
      row: 'front',
      col: 'right',
      isDriver: false,
      icon: '💺',
    },
  ];

  if (rawSeats <= 2 || isTruck) {
    return seats;
  }

  if (rawSeats === 3) {
    // 3-seat cab/van: add middle seat in rear/bench representation
    seats.push({
      id: 'rear_center',
      label: 'Środkowe siedzenie pasażera',
      shortLabel: 'Środek',
      row: 'rear',
      col: 'center',
      isDriver: false,
      icon: '💺',
    });
    return seats;
  }

  seats.push(
    {
      id: 'rear_left',
      label: 'Tył Lewy (za kierowcą)',
      shortLabel: 'Tył L',
      row: 'rear',
      col: 'left',
      isDriver: false,
      icon: '🛋️',
    },
    {
      id: 'rear_right',
      label: 'Tył Prawy',
      shortLabel: 'Tył P',
      row: 'rear',
      col: 'right',
      isDriver: false,
      icon: '🛋️',
    }
  );

  if (rawSeats >= 5) {
    seats.splice(3, 0, {
      id: 'rear_center',
      label: 'Tył Środek (kanapa)',
      shortLabel: 'Tył Śr.',
      row: 'rear',
      col: 'center',
      isDriver: false,
      icon: '🛋️',
    });
  }

  return seats;
}

export function getSeatDisplayName(seatId: VehicleSeatId): string {
  switch (seatId) {
    case 'driver':
      return 'Fotel kierowcy (Przód Lewy)';
    case 'front_right':
      return 'Przód Prawy (obok kierowcy)';
    case 'rear_left':
      return 'Tył Lewy (za kierowcą)';
    case 'rear_center':
      return 'Tył Środek';
    case 'rear_right':
      return 'Tył Prawy';
  }
}

export function getFirstPassengerSeat(opts: {
  seatsCount?: number;
  doorsCount?: number;
  carClass?: LiveCarClass;
  vehicleKind?: LiveTrafficVehicleKind;
}): VehicleSeatId {
  const layout = getVehicleSeatLayout(opts);
  const pass = layout.find((s) => !s.isDriver);
  return pass ? pass.id : 'front_right';
}

export function normalizePassengerSeatForVehicle(
  desired: VehicleSeatId,
  opts: {
    seatsCount?: number;
    doorsCount?: number;
    carClass?: LiveCarClass;
    vehicleKind?: LiveTrafficVehicleKind;
    allowDriver: boolean;
  }
): VehicleSeatId {
  const layout = getVehicleSeatLayout(opts);
  const found = layout.find((s) => s.id === desired && (opts.allowDriver || !s.isDriver));
  if (found) return found.id;
  const fallback = layout.find((s) => opts.allowDriver || !s.isDriver);
  return fallback ? fallback.id : 'front_right';
}

/**
 * Evaluates whether a passing traffic car decides to stop for a hitchhiker.
 * Intentionally RARE (~4-13% base chance, even lower at night or in bad weather).
 */
export function evaluateHitchhikeStopChance(
  car: LiveTrafficCar,
  timeMinutes: number,
  isBadWeather: boolean
): { willStop: boolean; chancePct: number } {
  if (
    car.abandonedForPlayer ||
    car.fleeingAfterRobbery ||
    car.vehicleKind === 'police' ||
    car.vehicleKind === 'municipal' ||
    car.vehicleKind === 'bus' ||
    car.vehicleKind === 'motorcycle'
  ) {
    return { willStop: false, chancePct: 0 };
  }

  let baseChance = 0.085; // ~8.5% for regular passenger cars
  if (car.vehicleKind === 'semi_truck') {
    baseChance = 0.13; // ~13% truckers pick up hitchhikers slightly more often
  } else if (car.vehicleKind === 'van') {
    baseChance = 0.11; // ~11% vans
  } else if (car.carClass === 'sport') {
    baseChance = 0.04; // ~4% sport cars rarely stop
  }

  const normalizedMin = ((timeMinutes % 1440) + 1440) % 1440;
  const isNight = normalizedMin >= 22 * 60 || normalizedMin < 5 * 60;
  if (isNight) {
    baseChance *= 0.62;
  }
  if (isBadWeather) {
    baseChance *= 0.78;
  }

  const finalChance = Math.max(0.02, Math.min(0.16, baseChance));
  return {
    willStop: Math.random() < finalChance,
    chancePct: Math.round(finalChance * 100),
  };
}

const HITCHHIKE_DRIVERS: Array<{
  name: string;
  role: string;
  greetings: string[];
}> = [
  {
    name: 'Pan Marek',
    role: 'Kierowca zawodowy',
    greetings: [
      '„Wsiadaj młody, podrzucę Cię po drodze! Wybierz sobie miejsce.”',
      '„Jadę akurat tamtędy, wskakuj do środka.”',
    ],
  },
  {
    name: 'Kasia',
    role: 'Studentka z okolic',
    greetings: [
      '„Hej! Mam wolne miejsce w aucie, dokąd podjechać?”',
      '„Zatrzymałam się na chwilę — wskakuj, mam akurat po drodze!”',
    ],
  },
  {
    name: 'Pan Tomasz',
    role: 'Przedstawiciel handlowy',
    greetings: [
      '„Dobry dzień! Śmiało, siadaj gdzie Ci wygodnie i ruszamy.”',
      '„Jadę dalej trasą, mogę Cię podrzucić za darmo.”',
    ],
  },
  {
    name: 'Pani Anna',
    role: 'Mieszkanka miasta',
    greetings: [
      '„Zimno stać przy drodze, wsiadaj! Gdzie Cię wysadzić?”',
      '„Akurat wracam z zakupów, mogę kawałek podwieźć.”',
    ],
  },
  {
    name: 'Kuba',
    role: 'Kierowca w trasie',
    greetings: [
      '„Siema! Rzadko biorę autostopowiczów, ale masz szczęście. Gdzie lecimy?”',
      '„Wskakuj do środka, wybierz fotel i jedziemy!”',
    ],
  },
];

export function createHitchhikeOffer(
  car: LiveTrafficCar,
  playerX: number,
  playerY: number,
  save: SaveGame
): HitchhikeOffer {
  ensureTrafficCarVehicleIdentity(car);
  const metrics = getTrafficCarSeatMetrics(car);
  const persona = HITCHHIKE_DRIVERS[Math.floor(Math.random() * HITCHHIKE_DRIVERS.length)];
  const greeting = persona.greetings[Math.floor(Math.random() * persona.greetings.length)];

  const allLocs = getResolvedLiveLocations(save).filter(
    (loc) =>
      loc.id !== 'parents_home' &&
      Math.hypot(loc.walkPoint.x - playerX, loc.walkPoint.y - playerY) >= 650
  );

  // Pick up to 4 varied destinations (one near-ish, two medium, one far)
  const sorted = [...allLocs].sort(
    (a, b) =>
      Math.hypot(a.walkPoint.x - playerX, a.walkPoint.y - playerY) -
      Math.hypot(b.walkPoint.x - playerX, b.walkPoint.y - playerY)
  );

  const picked: typeof sorted = [];
  if (sorted.length <= 4) {
    picked.push(...sorted);
  } else {
    const q1 = sorted.slice(0, Math.max(1, Math.floor(sorted.length * 0.3)));
    const q2 = sorted.slice(
      Math.floor(sorted.length * 0.3),
      Math.max(2, Math.floor(sorted.length * 0.7))
    );
    const q3 = sorted.slice(Math.floor(sorted.length * 0.7));
    const pickRandom = <T,>(arr: T[]): T | null =>
      arr.length > 0 ? arr[Math.floor(Math.random() * arr.length)] : null;
    const candidates = [
      pickRandom(q1),
      pickRandom(q2),
      pickRandom(q2.filter((x) => !picked.includes(x))),
      pickRandom(q3),
    ];
    for (const c of candidates) {
      if (c && !picked.some((p) => p.id === c.id)) {
        picked.push(c);
      }
    }
    while (picked.length < 4 && sorted.length > picked.length) {
      const extra = sorted[Math.floor(Math.random() * sorted.length)];
      if (!picked.some((p) => p.id === extra.id)) picked.push(extra);
    }
  }

  const destinations: HitchhikeDestinationOption[] = picked.map((loc) => {
    const pxDist = Math.hypot(loc.curbPoint.x - playerX, loc.curbPoint.y - playerY);
    const distanceKm = Math.max(0.6, Math.round((pxDist / 420) * 10) / 10);
    const etaSec = Math.max(4, Math.round(pxDist / 290));
    return {
      id: loc.id,
      label: loc.name,
      walkPoint: { ...loc.walkPoint },
      curbPoint: { ...loc.curbPoint },
      distanceKm,
      etaSec,
    };
  });

  return {
    carId: car.id,
    brand: car.brand || 'Samochód',
    modelName: car.modelName || 'Osobowy',
    plateNumber: car.plateNumber || 'PO 4812X',
    paintHex: car.paintHex,
    carClass: car.carClass,
    vehicleKind: car.vehicleKind,
    driverName:
      car.vehicleKind === 'semi_truck' ? 'Pan Zbyszek (TIR)' : persona.name,
    driverRole:
      car.vehicleKind === 'semi_truck' ? 'Kierowca zestawu 40t' : persona.role,
    greeting,
    seatsCount: metrics.seatsCount,
    doorsCount: metrics.doorsCount,
    destinations,
  };
}
