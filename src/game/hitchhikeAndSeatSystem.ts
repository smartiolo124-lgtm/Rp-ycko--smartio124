import type { OwnedCar } from './cars';
import type {
  LiveCarClass,
  LiveTrafficCar,
  LiveTrafficVehicleKind,
} from './liveWorld';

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
