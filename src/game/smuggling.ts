import { OwnedCar, SHOWROOM_MODELS } from './cars';
import { SaveGame, SmugglingBaronId, SmugglingCarTier } from './types';

export interface SmugglingBaronSpec {
  id: SmugglingBaronId;
  alias: string;
  regionLabel: string;
  country: string;
  routeLabel: string;
  distanceKm: number;
  cargoLabel: string;
  greetingTagline: string;
  greedTolerance: number; // how much above initial offer they tolerate (e.g., 1.25 = +25%)
}

export const SMUGGLING_BARONS: SmugglingBaronSpec[] = [
  {
    id: 'waz',
    alias: 'Nieznajomy „Wąż”',
    regionLabel: 'Południowy Korytarz · Czechy',
    country: 'Czechy',
    routeLabel: 'Polska → Ostrava / Praga (Czechy)',
    distanceKm: 420,
    cargoLabel: 'Paczki syntetyków (hermetyczne)',
    greetingTagline: 'Szybki kurs za południową granicę. Zero zbędnych pytań, czysta gotówka do ręki po rozładunku.',
    greedTolerance: 1.22,
  },
  {
    id: 'korsarz',
    alias: 'Baron „Korsarz”',
    regionLabel: 'Zachodnia Autostrada · Niemcy',
    country: 'Niemcy',
    routeLabel: 'Polska → Berlin / Hamburg (Niemcy)',
    distanceKm: 610,
    cargoLabel: 'Kontrabanda pakowana próżniowo',
    greetingTagline: 'Potrzebuję pewnego kierowcy ze spłaconym autem lub wynajętym busem/furgonem. Płacę grubą gotówkę od ręki za przejazd.',
    greedTolerance: 1.28,
  },
  {
    id: 'el_toro',
    alias: 'Baron „El Toro”',
    regionLabel: 'Portowy Szlak · Holandia',
    country: 'Holandia',
    routeLabel: 'Polska → Rotterdam / Amsterdam (Holandia)',
    distanceKm: 1080,
    cargoLabel: 'Wysokiej jakości towar portowy',
    greetingTagline: 'Łatwe kilkadziesiąt lub kilkaset tysięcy w gotówce w jedną noc. Podstaw spłacone auto albo wynajętego busa i jedziemy.',
    greedTolerance: 1.32,
  },
  {
    id: 'szejk',
    alias: 'Baron „Szejk”',
    regionLabel: 'Korytarz Alpejski · Austria / Belgia',
    country: 'Belgia',
    routeLabel: 'Polska → Antwerpia (Belgia)',
    distanceKm: 1240,
    cargoLabel: 'Ekskluzywny ładunek specjalny',
    greetingTagline: 'Najwyższe stawki w Europie. Jeśli masz dostawczaka, dużego busa (nawet z wypożyczalni) albo spłacone auto, zgarniasz fortunę w gotówce.',
    greedTolerance: 1.35,
  },
];

export const SMUGGLING_MIN_PAYOUT_PLN = 15000;
export const SMUGGLING_MAX_PAYOUT_PLN = 250000;

export function getSmugglingBaronById(id: SmugglingBaronId): SmugglingBaronSpec {
  return SMUGGLING_BARONS.find((b) => b.id === id) ?? SMUGGLING_BARONS[0];
}

export interface CarSmugglingProfile {
  tier: SmugglingCarTier;
  maxKg: number;
  tierLabel: string;
  shortTierLabel: string;
}

const VAN_KEYWORDS = [
  'kangoo',
  'trafic',
  'transporter',
  'master',
  'ducato',
  'sprinter',
  'vito',
  'crafter',
  'caddy',
  'berlingo',
  'furgon',
  'boxer',
  'jumper',
  'transit',
  'proace',
  'verso',
  'vivaro',
  'daily',
  'tge',
  'etge',
  'h350',
  'pv5',
  'deliver',
  'dokker',
  'bus',
  'shuttle',
  'multivan',
  'caravelle',
  'tourneo',
];

export function getCarSmugglingProfile(car: OwnedCar): CarSmugglingProfile {
  const modelText = `${car.config.brand} ${car.config.modelName}`.toLowerCase();
  const showroomSpec = SHOWROOM_MODELS.find((m) => m.id === car.config.modelId);
  const isPassengerBus = Boolean(
    car.isPassengerVariant ||
      car.config?.isPassengerVariant ||
      (car.seatsCount ?? 0) >= 7 ||
      modelText.includes('verso') ||
      modelText.includes('9-os') ||
      modelText.includes('shuttle')
  );
  const isVan =
    showroomSpec?.series === 'utility' ||
    Boolean(car.isDeliveryVan || car.config?.isDeliveryVan) ||
    isPassengerBus ||
    VAN_KEYWORDS.some((kw) => modelText.includes(kw));

  const actualPayload =
    car.payloadKg ??
    car.config?.payloadKg ??
    showroomSpec?.payloadKg ??
    (isPassengerBus ? 920 : isVan ? 1200 : car.config?.bodyType === 'suv' ? 600 : 400);

  if (isVan || car.isTruckCatC || car.config?.isTruckCatC) {
    const capKg = Math.max(900, actualPayload);
    const labelPrefix = isPassengerBus ? 'Bus / Van' : 'Bus / Dostawczak';
    return {
      tier: 'van',
      maxKg: capKg,
      tierLabel: `${labelPrefix} (do ${capKg} kg)`,
      shortTierLabel: `${labelPrefix} · ${capKg} kg`,
    };
  }

  if (
    car.config.bodyType === 'suv' ||
    car.config.bodyType === 'boxy_suv' ||
    car.config.bodyType === 'sedan'
  ) {
    return {
      tier: 'medium',
      maxKg: Math.max(450, actualPayload),
      tierLabel: `Większe auto (do ${Math.max(450, actualPayload)} kg)`,
      shortTierLabel: `Większe · ${Math.max(450, actualPayload)} kg`,
    };
  }

  return {
    tier: 'small',
    maxKg: Math.max(200, actualPayload),
    tierLabel: `Małe auto (do ${Math.max(200, actualPayload)} kg)`,
    shortTierLabel: `Małe · ${Math.max(200, actualPayload)} kg`,
  };
}

export function isCarFullyPaidOffOwned(
  save: SaveGame,
  car: OwnedCar
): { eligible: boolean; reason?: string } {
  if (car.confiscatedByPolice) {
    return {
      eligible: false,
      reason: 'Pojazd został zarekwirowany przez Policję (przepadek / dowód w sprawie) i jest trwale wyłączony z użytku.',
    };
  }
  if (car.isStolenUnregistered) {
    return {
      eligible: false,
      reason: 'Auto kradzione/niezarejestrowane — baron wymaga legalnego własnego auta albo pojazdu z wypożyczalni.',
    };
  }
  if (car.activeP2PRental?.status === 'active') {
    return {
      eligible: false,
      reason: 'Ten pojazd jest obecnie wynajęty innemu klientowi (AutoShare).',
    };
  }

  // Rented vehicles from automotive portals (e.g. AutoLokale / VanMarket Bus or Van) are explicitly allowed!
  const isRentedFromAgency =
    Boolean(car.isRental) ||
    Boolean(
      save.automotivePortals?.activeRentals?.some(
        (r) => r.carId === car.id && r.status === 'active'
      )
    );
  if (isRentedFromAgency) {
    return { eligible: true };
  }

  const activeLoans = (save.bankLoans || []).filter((l) => l.status !== 'paid');
  if (car.linkedLoanId) {
    const linked = activeLoans.find((l) => l.id === car.linkedLoanId);
    if (linked) {
      return {
        eligible: false,
        reason: `Auto w trakcie spłaty rat w mBanku (pozostało ${Math.round(linked.remainingBalance)} zł). Wymagana 100% własność bez kredytu lub auto z wypożyczalni.`,
      };
    }
  }

  // Fallback check for cars financed prior to linkedLoanId tracking
  const brandLower = car.config.brand.toLowerCase();
  const modelLower = car.config.modelName.toLowerCase();
  const matchingAutoLoan = activeLoans.find((l) => {
    const nameLower = l.name.toLowerCase();
    const isCarLoan = nameLower.includes('kredyt auto') || nameLower.includes('raty salon');
    return isCarLoan && nameLower.includes(brandLower) && nameLower.includes(modelLower);
  });
  if (matchingAutoLoan) {
    return {
      eligible: false,
      reason: `Na ten model ciąży aktywny kredyt (${matchingAutoLoan.name}). Spłać go w 100% lub użyj pojazdu wynajętego.`,
    };
  }

  return { eligible: true };
}

export interface StressBadgeInfo {
  level: number;
  status: 'calm' | 'tense' | 'stressed' | 'panic';
  label: string;
  barPct: number;
}

export function getStressBadge(stressRaw: number): StressBadgeInfo {
  const level = Math.max(0, Math.min(100, Math.round(stressRaw || 0)));
  if (level >= 85) {
    return { level, status: 'panic', label: 'Panika', barPct: level };
  }
  if (level >= 65) {
    return { level, status: 'stressed', label: 'Stres', barPct: level };
  }
  if (level >= 35) {
    return { level, status: 'tense', label: 'Napięty', barPct: level };
  }
  return { level, status: 'calm', label: 'Spokój', barPct: level };
}

/**
 * Computes realistic stress gain for thefts and drug smuggling runs:
 * - First 1-2 crimes/runs stress the player heavily (1.55x -> 1.30x -> 1.10x).
 * - With experience, the player hardens and stress gain drops down to ~42% of baseline.
 * - Drinking alcohol significantly dampens acute stress (up to -45% gain).
 */
export function computeCriminalStressDelta(
  baseStressGain: number,
  criminalStressExperience: number,
  intoxicationLevel: number
): number {
  const exp = Math.max(0, Math.floor(criminalStressExperience || 0));
  let experienceMultiplier = 1.55;
  if (exp === 1) experienceMultiplier = 1.3;
  else if (exp === 2) experienceMultiplier = 1.08;
  else if (exp === 3) experienceMultiplier = 0.88;
  else if (exp === 4) experienceMultiplier = 0.72;
  else if (exp === 5) experienceMultiplier = 0.58;
  else if (exp >= 6) experienceMultiplier = Math.max(0.42, 0.56 - (exp - 6) * 0.03);

  const intox = Math.max(0, Math.min(100, intoxicationLevel || 0));
  const alcoholDamping = intox > 0 ? 1 - Math.min(0.45, intox * 0.0075) : 1;

  return Math.max(3, Math.round(baseStressGain * experienceMultiplier * alcoholDamping));
}
