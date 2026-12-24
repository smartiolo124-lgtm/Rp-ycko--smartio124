import type { LiveCarClass } from './liveWorld';
import type { VehicleSeatId } from './hitchhikeAndSeatSystem';

export type UberRiderTierId =
  | 'uberx'
  | 'comfort'
  | 'pet'
  | 'xl'
  | 'green'
  | 'black';

export interface UberRiderTierSpec {
  id: UberRiderTierId;
  name: string;
  tagline: string;
  seats: number;
  multiplier: number;
  baseFeePln: number;
  perKmPln: number;
  minFarePln: number;
  /** Displayed realistic ETA in minutes (short wait) */
  displayEtaMin: number;
  /** Actual in-world spawn distance along nearest road corridor in px (short real-time arrival!) */
  spawnDistPx: number;
  /** Cruise speed bonus/multiplier for the arriving driver */
  speedMultiplier: number;
  carClass: LiveCarClass;
  carLength: number;
  carWidth: number;
  windowTintPct: number;
  paintHexes: string[];
  carModels: string[];
  driverRatingRange: [number, number];
  supportsQuietMode?: boolean;
  supportsPetMode?: boolean;
}

export const UBER_RIDER_TIERS: UberRiderTierSpec[] = [
  {
    id: 'uberx',
    name: 'UberX',
    tagline: 'Codzienne, przystępne przejazdy',
    seats: 4,
    multiplier: 1.0,
    baseFeePln: 7,
    perKmPln: 2.9,
    minFarePln: 12,
    displayEtaMin: 1,
    spawnDistPx: 175,
    speedMultiplier: 1.15,
    carClass: 'sedan',
    carLength: 74,
    carWidth: 34,
    windowTintPct: 28,
    paintHexes: ['#e2e8f0', '#64748b', '#1e3a8a', '#991b1b', '#f8fafc'],
    carModels: [
      'Toyota Corolla',
      'Škoda Octavia',
      'Volkswagen Golf VIII',
      'Hyundai i30',
      'Kia Ceed',
    ],
    driverRatingRange: [4.76, 4.95],
  },
  {
    id: 'green',
    name: 'Uber Green',
    tagline: 'Auta elektryczne i hybrydy plug-in',
    seats: 4,
    multiplier: 1.08,
    baseFeePln: 7.5,
    perKmPln: 3.1,
    minFarePln: 13,
    displayEtaMin: 2,
    spawnDistPx: 200,
    speedMultiplier: 1.12,
    carClass: 'compact',
    carLength: 72,
    carWidth: 34,
    windowTintPct: 35,
    paintHexes: ['#f8fafc', '#065f46', '#0f766e', '#d1fae5'],
    carModels: [
      'Toyota Prius Hybrid',
      'Tesla Model 3',
      'Kia Niro EV',
      'Hyundai Ioniq 5',
    ],
    driverRatingRange: [4.82, 4.98],
  },
  {
    id: 'pet',
    name: 'Uber Pet',
    tagline: 'Podróż z psem lub kotem',
    seats: 4,
    multiplier: 1.25,
    baseFeePln: 10,
    perKmPln: 3.45,
    minFarePln: 16,
    displayEtaMin: 2,
    spawnDistPx: 215,
    speedMultiplier: 1.1,
    carClass: 'sedan',
    carLength: 76,
    carWidth: 35,
    windowTintPct: 30,
    paintHexes: ['#cbd5e1', '#334155', '#3f6212', '#92400e'],
    carModels: [
      'Škoda Octavia Combi',
      'Volkswagen Passat Variant',
      'Toyota Corolla Touring',
      'Dacia Jogger',
    ],
    driverRatingRange: [4.84, 4.99],
    supportsPetMode: true,
  },
  {
    id: 'comfort',
    name: 'Uber Comfort',
    tagline: 'Nowsze auta, więcej miejsca, cicha jazda',
    seats: 4,
    multiplier: 1.32,
    baseFeePln: 10.5,
    perKmPln: 3.7,
    minFarePln: 18,
    displayEtaMin: 2,
    spawnDistPx: 225,
    speedMultiplier: 1.12,
    carClass: 'sedan',
    carLength: 80,
    carWidth: 36,
    windowTintPct: 55,
    paintHexes: ['#1e293b', '#334155', '#475569', '#0f172a'],
    carModels: [
      'Škoda Superb',
      'Toyota Camry',
      'Mazda 6',
      'BMW Seria 3',
      'Audi A4',
    ],
    driverRatingRange: [4.88, 4.99],
    supportsQuietMode: true,
  },
  {
    id: 'xl',
    name: 'Uber XL',
    tagline: 'Przestronny SUV lub van do 6 osób',
    seats: 6,
    multiplier: 1.55,
    baseFeePln: 13,
    perKmPln: 4.35,
    minFarePln: 22,
    displayEtaMin: 3,
    spawnDistPx: 255,
    speedMultiplier: 1.06,
    carClass: 'suv',
    carLength: 84,
    carWidth: 40,
    windowTintPct: 60,
    paintHexes: ['#1f2937', '#334155', '#44403c', '#0f172a'],
    carModels: [
      'Mercedes-Benz Klasa V',
      'Volkswagen Multivan',
      'Toyota Highlander',
      'Hyundai Santa Fe',
    ],
    driverRatingRange: [4.85, 4.98],
  },
  {
    id: 'black',
    name: 'Uber Black',
    tagline: 'Klasa biznes i doświadczeni kierowcy VIP',
    seats: 4,
    multiplier: 1.95,
    baseFeePln: 19,
    perKmPln: 5.5,
    minFarePln: 34,
    displayEtaMin: 3,
    spawnDistPx: 270,
    speedMultiplier: 1.1,
    carClass: 'sedan',
    carLength: 84,
    carWidth: 38,
    windowTintPct: 78,
    paintHexes: ['#09090b', '#0f172a', '#18181b'],
    carModels: [
      'Mercedes-Benz Klasa E',
      'BMW Seria 5',
      'Audi A6',
      'Lexus ES 300h',
    ],
    driverRatingRange: [4.93, 5.0],
    supportsQuietMode: true,
  },
];

export function getUberRiderTier(id: UberRiderTierId): UberRiderTierSpec {
  return UBER_RIDER_TIERS.find((t) => t.id === id) ?? UBER_RIDER_TIERS[0];
}

export function calculateUberTierFare(
  distancePx: number,
  tierId: UberRiderTierId
): number {
  const tier = getUberRiderTier(tierId);
  const clampedPx = Math.max(80, Math.min(26000, distancePx));
  // Smooth distance mapping so local city rides stay affordable (~12–55 PLN for UberX)
  // while cross-region rides scale realistically up to ~420 PLN.
  const localRatio = Math.min(clampedPx, 2400) / 2400;
  const extraKm = Math.max(0, (clampedPx - 2400) / 1000);
  const rawBase =
    tier.baseFeePln + localRatio * 34 * tier.multiplier + extraKm * tier.perKmPln * 3.1;
  return Math.max(tier.minFarePln, Math.min(440, Math.round(rawBase)));
}

export interface AssignedUberDriver {
  name: string;
  rating: number;
  tripsCount: number;
  carModel: string;
  paintHex: string;
  plateNumber: string;
  carClass: LiveCarClass;
  carLength: number;
  carWidth: number;
  windowTintPct: number;
}

const DRIVER_NAMES = [
  'Piotr K.',
  'Tomasz W.',
  'Marek N.',
  'Kamil Z.',
  'Łukasz D.',
  'Damian S.',
  'Jakub M.',
  'Paweł R.',
  'Anna B.',
  'Karolina P.',
  'Michał G.',
  'Rafał C.',
];

const PLATE_PREFIXES = ['WI', 'WA', 'WB', 'KR', 'PO', 'GD', 'LU', 'DW'];

export function generateUberDriverForTier(
  tierId: UberRiderTierId,
  seed: number = Date.now()
): AssignedUberDriver {
  const tier = getUberRiderTier(tierId);
  const h = Math.abs(Math.floor(seed));
  const name = DRIVER_NAMES[h % DRIVER_NAMES.length];
  const carModel = tier.carModels[(h >> 3) % tier.carModels.length];
  const paintHex = tier.paintHexes[(h >> 5) % tier.paintHexes.length];
  const [minR, maxR] = tier.driverRatingRange;
  const rating =
    Math.round((minR + (((h >> 2) % 100) / 100) * (maxR - minR)) * 100) / 100;
  const tripsCount = 320 + ((h >> 4) % 4800);
  const prefix = PLATE_PREFIXES[(h >> 6) % PLATE_PREFIXES.length];
  const numPart = 10000 + ((h * 37) % 89999);
  const plateNumber = `${prefix} ${numPart}`;
  return {
    name,
    rating,
    tripsCount,
    carModel,
    paintHex,
    plateNumber,
    carClass: tier.carClass,
    carLength: tier.carLength,
    carWidth: tier.carWidth,
    windowTintPct: tier.windowTintPct,
  };
}

export interface UberPhoneOrderRequest {
  destId: string;
  destLabel: string;
  walkPoint: { x: number; y: number };
  curbPoint: { x: number; y: number };
  carParkSpot: { x: number; y: number; angle: number };
  tierId: UberRiderTierId;
  payMethod: 'bank' | 'cash';
  seatId: VehicleSeatId;
  farePln: number;
  quietRide: boolean;
  petOnBoard: boolean;
  driver: AssignedUberDriver;
  minimizePhoneAfterOrder?: boolean;
}

export interface LiveUberRideStatusSnapshot {
  active: boolean;
  phase: 'pickup' | 'boarding' | 'driving' | 'dropoff' | 'leaving' | 'idle';
  destLabel: string;
  tierId: UberRiderTierId;
  tierName: string;
  driverName: string;
  driverRating: number;
  carModel: string;
  plateNumber: string;
  paintHex: string;
  farePln: number;
  payMethod: 'bank' | 'cash';
  etaSeconds: number;
  distanceRemainingPx: number;
  totalTripDistPx: number;
  carX: number;
  carY: number;
  carAngle: number;
  playerX: number;
  playerY: number;
  quietRide: boolean;
  petOnBoard: boolean;
}

type OrderListener = (req: UberPhoneOrderRequest) => void;
type CancelListener = () => void;
type StatusListener = (status: LiveUberRideStatusSnapshot | null) => void;

const orderListeners = new Set<OrderListener>();
const cancelListeners = new Set<CancelListener>();
const statusListeners = new Set<StatusListener>();
let latestStatus: LiveUberRideStatusSnapshot | null = null;

export function dispatchUberPhoneOrder(req: UberPhoneOrderRequest): boolean {
  if (orderListeners.size === 0) return false;
  orderListeners.forEach((cb) => cb(req));
  return true;
}

export function subscribeUberPhoneOrders(cb: OrderListener): () => void {
  orderListeners.add(cb);
  return () => {
    orderListeners.delete(cb);
  };
}

export function dispatchUberPhoneCancel(): void {
  cancelListeners.forEach((cb) => cb());
}

export function subscribeUberPhoneCancels(cb: CancelListener): () => void {
  cancelListeners.add(cb);
  return () => {
    cancelListeners.delete(cb);
  };
}

export function publishLiveUberRideStatus(
  status: LiveUberRideStatusSnapshot | null
): void {
  latestStatus = status;
  statusListeners.forEach((cb) => cb(status));
}

export function getLiveUberRideStatus(): LiveUberRideStatusSnapshot | null {
  return latestStatus;
}

export function subscribeLiveUberRideStatus(cb: StatusListener): () => void {
  statusListeners.add(cb);
  cb(latestStatus);
  return () => {
    statusListeners.delete(cb);
  };
}
