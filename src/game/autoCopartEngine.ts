import {
  calculateMonthlyAcPremium,
  type CarConfiguration,
  type OwnedCar,
} from './cars';
import { ensureCarKeyProfile } from './carKeys';
import { addDaysISO, addMonthsISO, formatPLN, getExactAge } from './catalog';
import { applyHappinessDelta } from './happiness';
import type { VehicleDamageState } from './roadAccidentSystem';
import type { BankTransaction, LifeEventItem, SaveGame } from './types';
import {
  AUTO_COPART_CATALOG,
  COPART_USD_TO_PLN,
  type CopartBrandCategory,
  type CopartCatalogVehicleDef,
} from './autoCopartCatalog';
import type {
  AccidentHistoryType,
  VehicleConditionGrade,
  VehicleFault,
} from './usedCars';

// ============================================================================
// 1. TYPES & CONSTANTS
// ============================================================================

export type CopartDamageZoneKey =
  | 'front'
  | 'rear'
  | 'leftSide'
  | 'rightSide'
  | 'roof'
  | 'undercarriage'
  | 'glass'
  | 'engine'
  | 'transmission'
  | 'suspension'
  | 'cooling'
  | 'electrical'
  | 'flood'
  | 'fire'
  | 'rollover';

export type CopartDamageSeverity = 'brak' | 'lekkie' | 'średnie' | 'ciężkie';

export interface CopartDamageZoneEntry {
  key: CopartDamageZoneKey;
  label: string;
  severity: CopartDamageSeverity;
  note: string;
}

export type CopartSrsElementKey =
  | 'driverAirbag'
  | 'passengerAirbag'
  | 'sideDriverAirbag'
  | 'sidePassengerAirbag'
  | 'curtainAirbags'
  | 'kneeAirbags'
  | 'beltPretensioners'
  | 'srsModule';

export type CopartSrsPhysicalStatus =
  | 'sprawny'
  | 'uszkodzony'
  | 'wystrzelony'
  | 'niewystrzelony'
  | 'nieaktywny'
  | 'nieznany';

export type CopartSrsControlStatus =
  | 'sprawny'
  | 'uszkodzony'
  | 'błąd obwodu'
  | 'nieaktywny'
  | 'nieznany';

export interface CopartSrsElementState {
  key: CopartSrsElementKey;
  label: string;
  physicalStatus: CopartSrsPhysicalStatus;
  controlStatus: CopartSrsControlStatus;
  note: string;
}

export type CopartTitleType =
  | 'Clean Title'
  | 'Salvage Title'
  | 'Rebuilt Title'
  | 'Non-Repairable / Parts Only'
  | 'Flood Salvage Certificate';

export type CopartAuctionType = 'no_reserve' | 'reserve' | 'buy_now_only';

export type CopartAuctionStatus =
  | 'live'
  | 'buy_now'
  | 'won'
  | 'lost'
  | 'ended_no_sale'
  | 'purchased_buy_now';

export interface CopartUsaLocation {
  id: string;
  label: string;
  state: string;
  exportPort: 'Newark, NJ' | 'Savannah, GA' | 'Houston, TX' | 'Los Angeles, CA';
  inlandTowPln: number;
  baseOceanDays: number;
}

export const COPART_USA_LOCATIONS: CopartUsaLocation[] = [
  { id: 'la_ca', label: 'Los Angeles, CA', state: 'CA', exportPort: 'Los Angeles, CA', inlandTowPln: 1450, baseOceanDays: 42 },
  { id: 'lv_nv', label: 'Las Vegas, NV', state: 'NV', exportPort: 'Los Angeles, CA', inlandTowPln: 2150, baseOceanDays: 42 },
  { id: 'phx_az', label: 'Phoenix, AZ', state: 'AZ', exportPort: 'Los Angeles, CA', inlandTowPln: 2550, baseOceanDays: 42 },
  { id: 'sea_wa', label: 'Seattle, WA', state: 'WA', exportPort: 'Los Angeles, CA', inlandTowPln: 3650, baseOceanDays: 44 },
  { id: 'mia_fl', label: 'Miami, FL', state: 'FL', exportPort: 'Savannah, GA', inlandTowPln: 2250, baseOceanDays: 29 },
  { id: 'tpa_fl', label: 'Tampa, FL', state: 'FL', exportPort: 'Savannah, GA', inlandTowPln: 1950, baseOceanDays: 29 },
  { id: 'atl_ga', label: 'Atlanta, GA', state: 'GA', exportPort: 'Savannah, GA', inlandTowPln: 1650, baseOceanDays: 28 },
  { id: 'hou_tx', label: 'Houston, TX', state: 'TX', exportPort: 'Houston, TX', inlandTowPln: 1250, baseOceanDays: 34 },
  { id: 'dal_tx', label: 'Dallas, TX', state: 'TX', exportPort: 'Houston, TX', inlandTowPln: 1900, baseOceanDays: 34 },
  { id: 'ewr_nj', label: 'Newark, NJ', state: 'NJ', exportPort: 'Newark, NJ', inlandTowPln: 1150, baseOceanDays: 24 },
  { id: 'chi_il', label: 'Chicago, IL', state: 'IL', exportPort: 'Newark, NJ', inlandTowPln: 2950, baseOceanDays: 27 },
  { id: 'dtw_mi', label: 'Detroit, MI', state: 'MI', exportPort: 'Newark, NJ', inlandTowPln: 2650, baseOceanDays: 27 },
];

export type CopartDestPort = 'Gdynia' | 'Bremerhaven' | 'Rotterdam';
export type CopartTransportMode = 'shared_container' | 'private_container' | 'roro';

export const COPART_DEST_PORTS: Array<{
  id: CopartDestPort;
  label: string;
  vatRate: number;
  freightAdjPln: number;
  deliveryPln: number;
  extraDays: number;
}> = [
  { id: 'Bremerhaven', label: 'Bremerhaven (DE) — VAT 19%', vatRate: 0.19, freightAdjPln: 0, deliveryPln: 2600, extraDays: 2 },
  { id: 'Rotterdam', label: 'Rotterdam (NL) — VAT 19% / 21%', vatRate: 0.19, freightAdjPln: 150, deliveryPln: 3100, extraDays: 3 },
  { id: 'Gdynia', label: 'Gdynia (PL) — VAT 23%', vatRate: 0.23, freightAdjPln: 950, deliveryPln: 1150, extraDays: 5 },
];

export const COPART_TRANSPORT_MODES: Array<{
  id: CopartTransportMode;
  label: string;
  baseFreightPln: number;
  daysAdj: number;
}> = [
  { id: 'shared_container', label: 'Kontener 40ft współdzielony', baseFreightPln: 5200, daysAdj: 3 },
  { id: 'private_container', label: 'Kontener prywatny 20ft (szybszy)', baseFreightPln: 8900, daysAdj: -2 },
  { id: 'roro', label: 'Ro-Ro (tylko Run & Drive)', baseFreightPln: 4400, daysAdj: 0 },
];

export interface CopartBidEntry {
  id: string;
  bidderName: string;
  isPlayer: boolean;
  amountPln: number;
  timestampLabel: string;
  wasAutoProxy?: boolean;
}

export interface CopartLotItem {
  id: string;
  catalogId: string;
  lotNumber: string;
  category: CopartBrandCategory;
  brand: string;
  model: string;
  version: string;
  year: number;
  vin: string;
  mileageKm: number;
  engineLabel: string;
  displacementCc: number;
  hp: number;
  fuel: CopartCatalogVehicleDef['fuel'];
  gearbox: string;
  drive: 'FWD' | 'RWD' | 'AWD';
  bodyType: CarConfiguration['bodyType'];
  paintName: string;
  paintHex: string;
  photoUrl: string;
  galleryPhotos: CopartCatalogVehicleDef['galleryPhotos'];
  location: CopartUsaLocation;
  titleType: CopartTitleType;
  ownersCount: number;
  hasKeys: boolean;
  keysNote: string;
  technicalGrade: VehicleConditionGrade;
  visualGrade: VehicleConditionGrade;
  runAndDrive: boolean;
  auctionType: CopartAuctionType;
  startingBidPln: number;
  currentBidPln: number;
  reservePricePln: number;
  buyNowPricePln: number;
  minBidIncrementPln: number;
  estimatedRetailPln: number;
  estimatedRepairCostPln: number;
  secondsRemaining: number;
  extendedCount: number;
  lastExtendedAtMs?: number;
  status: CopartAuctionStatus;
  watched: boolean;
  playerParticipated: boolean;
  maxPlayerBidPln?: number;
  bids: CopartBidEntry[];
  damages: CopartDamageZoneEntry[];
  srs: CopartSrsElementState[];
  sellerNote: string;
  damageSummary: string;
  srsSummary: string;
  serviceHistory: string[];
  linkedOwnedCarId?: string;
  finalPricePln?: number;
  endedDate?: string;
}

export type CopartImportStageId =
  | 'won'
  | 'paid'
  | 'yard_pickup'
  | 'to_us_port'
  | 'ocean_freight'
  | 'customs'
  | 'documents'
  | 'to_poland'
  | 'ready_pickup';

export const COPART_IMPORT_STAGES: Array<{
  id: CopartImportStageId;
  step: number;
  label: string;
  durationDays: number;
  paymentGroup?: 'auction_and_usa' | 'ocean' | 'customs' | 'delivery_docs';
}> = [
  { id: 'won', step: 1, label: 'Wygrana aukcja', durationDays: 0 },
  { id: 'paid', step: 2, label: 'Płatność', durationDays: 0, paymentGroup: 'auction_and_usa' },
  { id: 'yard_pickup', step: 3, label: 'Odbiór pojazdu z placu', durationDays: 2 },
  { id: 'to_us_port', step: 4, label: 'Transport do portu USA', durationDays: 4 },
  { id: 'ocean_freight', step: 5, label: 'Transport morski', durationDays: 22, paymentGroup: 'ocean' },
  { id: 'customs', step: 6, label: 'Odprawa celna', durationDays: 3, paymentGroup: 'customs' },
  { id: 'documents', step: 7, label: 'Dokumenty', durationDays: 2 },
  { id: 'to_poland', step: 8, label: 'Transport do Polski', durationDays: 3, paymentGroup: 'delivery_docs' },
  { id: 'ready_pickup', step: 9, label: 'Odbiór pojazdu', durationDays: 0 },
];

export interface CopartImportCostBreakdown {
  auctionPricePln: number;
  auctionFeePln: number;
  yardFeePln: number;
  usaInlandTowPln: number;
  oceanFreightPln: number;
  customsBrokerPln: number;
  dutyPln: number;
  vatPln: number;
  excisePln: number;
  polandDeliveryPln: number;
  documentsAndRegPln: number;
  totalImportCostsPln: number;
  grandTotalPln: number;
  estimatedTotalDays: number;
}

export interface CopartImportHistoryEntry {
  date: string;
  stage: CopartImportStageId;
  label: string;
  note: string;
}

export interface CopartImportOrder {
  id: string;
  lotId: string;
  lotNumber: string;
  ownedCarId: string;
  brand: string;
  model: string;
  version: string;
  year: number;
  vin: string;
  photoUrl: string;
  purchasePricePln: number;
  locationLabel: string;
  exportPort: string;
  destPort: CopartDestPort;
  transportMode: CopartTransportMode;
  runAndDrive: boolean;
  stage: CopartImportStageId;
  stageStartedDate: string;
  nextStageDate: string | null;
  estimatedDeliveryDate: string;
  costs: CopartImportCostBreakdown;
  paidGroups: {
    auction_and_usa: boolean;
    ocean: boolean;
    customs: boolean;
    delivery_docs: boolean;
  };
  delivered: boolean;
  history: CopartImportHistoryEntry[];
}

export interface CopartPurchaseRecord {
  id: string;
  lotId: string;
  lotNumber: string;
  brand: string;
  model: string;
  version: string;
  year: number;
  vin: string;
  date: string;
  type: 'auction_win' | 'buy_now';
  hammerPricePln: number;
  totalPaidPln: number;
  statusLabel: string;
}

export interface AutoCopartState {
  seed: string;
  generatedDate: string;
  lots: CopartLotItem[];
  importOrders: CopartImportOrder[];
  purchaseHistory: CopartPurchaseRecord[];
}

// ============================================================================
// 2. HELPERS
// ============================================================================

const PAINTS: Array<{ name: string; hex: string }> = [
  { name: 'Jet Black', hex: '#111827' },
  { name: 'Alpine White', hex: '#f8fafc' },
  { name: 'Graphite Metallic', hex: '#374151' },
  { name: 'Guards Red', hex: '#dc2626' },
  { name: 'Glacier Silver', hex: '#cbd5e1' },
  { name: 'Nardo Grey', hex: '#64748b' },
  { name: 'San Marino Blue', hex: '#1d4ed8' },
  { name: 'Midnight Blue', hex: '#1e3a8a' },
  { name: 'Emerald Green', hex: '#14532d' },
  { name: 'Sunset Orange', hex: '#c2410c' },
];

const NPC_BIDDERS = [
  'TexasAutoExports',
  'MiamiSalvagePro',
  'WarsawImportPL',
  'EuroCarBroker_DE',
  'ChicagoBidKing',
  'BalticMotors_GD',
  'AtlasAutoLLC',
  'KrakowGarageUSA',
  'FloridaFlipper88',
  'NJ_ContainerExport',
  'PoznanDriftImport',
  'HoustonWholesale',
];

const VIN_CHARS = '0123456789ABCDEFGHJKLMNPRSTUVWXYZ';

function hashStr(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function roundTo50(n: number): number {
  return Math.max(200, Math.round(n / 50) * 50);
}

function roundTo100(n: number): number {
  return Math.max(500, Math.round(n / 100) * 100);
}

function generateVin(wmi: string, year: number, seed: number): string {
  const yearMap: Record<number, string> = {
    1995: 'S', 1996: 'T', 1997: 'V', 1998: 'W', 1999: 'X', 2000: 'Y',
    2001: '1', 2002: '2', 2003: '3', 2004: '4', 2005: '5', 2006: '6', 2007: '7', 2008: '8', 2009: '9',
    2010: 'A', 2011: 'B', 2012: 'C', 2013: 'D', 2014: 'E', 2015: 'F', 2016: 'G', 2017: 'H',
    2018: 'J', 2019: 'K', 2020: 'L', 2021: 'M', 2022: 'N', 2023: 'P', 2024: 'R', 2025: 'S',
  };
  const prefix = (wmi || '1FA').toUpperCase().replace(/[^A-Z0-9]/g, 'X').slice(0, 3).padEnd(3, 'X');
  let out = prefix;
  for (let i = 0; i < 6; i += 1) {
    out += VIN_CHARS[(seed + i * 31 + (seed >>> (i + 2))) % VIN_CHARS.length];
  }
  out += yearMap[year] || 'M';
  out += VIN_CHARS[(seed + 77) % VIN_CHARS.length];
  out += String(100000 + (seed % 899999));
  return out.slice(0, 17);
}

// ============================================================================
// 3. DAMAGE & SRS GENERATOR
// ============================================================================

const DAMAGE_ZONE_LABELS: Record<CopartDamageZoneKey, string> = {
  front: 'Przód',
  rear: 'Tył',
  leftSide: 'Lewy bok',
  rightSide: 'Prawy bok',
  roof: 'Dach',
  undercarriage: 'Podwozie',
  glass: 'Szyby',
  engine: 'Silnik',
  transmission: 'Skrzynia biegów',
  suspension: 'Zawieszenie',
  cooling: 'Układ chłodzenia',
  electrical: 'Instalacja elektryczna',
  flood: 'Zalanie',
  fire: 'Pożar',
  rollover: 'Dachowanie',
};

function createEmptyDamages(): Record<CopartDamageZoneKey, CopartDamageZoneEntry> {
  const keys = Object.keys(DAMAGE_ZONE_LABELS) as CopartDamageZoneKey[];
  const out = {} as Record<CopartDamageZoneKey, CopartDamageZoneEntry>;
  for (const k of keys) {
    out[k] = { key: k, label: DAMAGE_ZONE_LABELS[k], severity: 'brak', note: 'Bez widocznych uszkodzeń' };
  }
  return out;
}

function createCleanSrs(year: number): Record<CopartSrsElementKey, CopartSrsElementState> {
  const hasKnee = year >= 2010;
  const hasCurtains = year >= 2003;
  const hasSide = year >= 1999;
  return {
    driverAirbag: {
      key: 'driverAirbag',
      label: 'Poduszka kierowcy',
      physicalStatus: 'sprawny',
      controlStatus: 'sprawny',
      note: 'Nienaruszona, brak błędów rezystancji.',
    },
    passengerAirbag: {
      key: 'passengerAirbag',
      label: 'Poduszka pasażera',
      physicalStatus: 'sprawny',
      controlStatus: 'sprawny',
      note: 'Deska cała, obwód prawidłowy.',
    },
    sideDriverAirbag: {
      key: 'sideDriverAirbag',
      label: 'Boczna poduszka kierowcy',
      physicalStatus: hasSide ? 'sprawny' : 'nieaktywny',
      controlStatus: hasSide ? 'sprawny' : 'nieaktywny',
      note: hasSide ? 'Fotel bez uszkodzeń, ciągłość OK.' : 'Brak wyposażenia fabrycznego w tym roczniku.',
    },
    sidePassengerAirbag: {
      key: 'sidePassengerAirbag',
      label: 'Boczna poduszka pasażera',
      physicalStatus: hasSide ? 'sprawny' : 'nieaktywny',
      controlStatus: hasSide ? 'sprawny' : 'nieaktywny',
      note: hasSide ? 'Fotel bez uszkodzeń, ciągłość OK.' : 'Brak wyposażenia fabrycznego w tym roczniku.',
    },
    curtainAirbags: {
      key: 'curtainAirbags',
      label: 'Kurtyny powietrzne',
      physicalStatus: hasCurtains ? 'sprawny' : 'nieaktywny',
      controlStatus: hasCurtains ? 'sprawny' : 'nieaktywny',
      note: hasCurtains ? 'Podsufitka nienaruszona, czujniki OK.' : 'Brak kurtyn fabrycznych w tym roczniku.',
    },
    kneeAirbags: {
      key: 'kneeAirbags',
      label: 'Poduszki kolanowe',
      physicalStatus: hasKnee ? 'sprawny' : 'nieaktywny',
      controlStatus: hasKnee ? 'sprawny' : 'nieaktywny',
      note: hasKnee ? 'Osłona kolan cała, sterowanie OK.' : 'Brak w specyfikacji tego rocznika.',
    },
    beltPretensioners: {
      key: 'beltPretensioners',
      label: 'Napinacze pasów',
      physicalStatus: 'sprawny',
      controlStatus: 'sprawny',
      note: 'Pasy zwijają się płynnie, brak wystrzału.',
    },
    srsModule: {
      key: 'srsModule',
      label: 'Sterownik SRS',
      physicalStatus: 'sprawny',
      controlStatus: 'sprawny',
      note: 'Brak zapisanego Crash Data.',
    },
  };
}

function buildDamageAndSrsProfile(
  def: CopartCatalogVehicleDef,
  seed: number
): {
  damages: CopartDamageZoneEntry[];
  srs: CopartSrsElementState[];
  titleType: CopartTitleType;
  technicalGrade: VehicleConditionGrade;
  visualGrade: VehicleConditionGrade;
  runAndDrive: boolean;
  estimatedRepairCostPln: number;
  damageSummary: string;
  srsSummary: string;
  sellerNote: string;
  priceMultiplier: number;
} {
  const dmg = createEmptyDamages();
  const srs = createCleanSrs(def.year);

  const roll = seed % 100;
  let titleType: CopartTitleType = 'Salvage Title';
  let technicalGrade: VehicleConditionGrade = 'Dobry';
  let visualGrade: VehicleConditionGrade = 'Przeciętny';
  let priceMultiplier = 1.0;
  let repairPct = 0.05;
  let sellerNote = 'Pojazd z ubezpieczalni USA. Sprzedaż w stanie „AS-IS” bez gwarancji.';

  const setDmg = (key: CopartDamageZoneKey, severity: CopartDamageSeverity, note: string) => {
    dmg[key] = { ...dmg[key], severity, note };
  };

  if (roll < 16) {
    // 16% Clean / repo / minor cosmetic
    titleType = roll % 2 === 0 ? 'Clean Title' : 'Rebuilt Title';
    technicalGrade = 'Bardzo dobry';
    visualGrade = roll % 3 === 0 ? 'Bardzo dobry' : 'Dobry';
    priceMultiplier = 1.18;
    repairPct = 0.04;
    if (roll % 3 === 1) {
      setDmg('glass', 'lekkie', 'Drobny odprysk na przedniej szybie.');
    } else if (roll % 3 === 2) {
      setDmg('rear', 'lekkie', 'Otarcie tylnego zderzaka parkingowe.');
    }
    sellerNote = 'Odbiór bankowy / flota lub minimalna szkoda kosmetyczna. Auto pali i jeździ.';
  } else if (roll < 38) {
    // Front hit (light to heavy)
    const heavy = seed % 3 === 0;
    setDmg('front', heavy ? 'ciężkie' : 'średnie', heavy ? 'Zgnieciony zderzak, pas przedni, maska i reflektory.' : 'Uszkodzony zderzak, lewy reflektor i róg maski.');
    setDmg('cooling', heavy ? 'ciężkie' : 'średnie', heavy ? 'Rozbite chłodnice wody i klimatyzacji, wyciek płynu.' : 'Pęknięty wentylator lub lekko wgnieciony intercooler.');
    if (heavy) {
      setDmg('glass', 'średnie', 'Pęknięta szyba czołowa od strony pasażera.');
      setDmg('suspension', 'średnie', 'Przesunięty wahacz przedni.');
      setDmg('engine', 'lekkie', 'Osprzęt silnika naruszony, możliwy problem z rozruchem.');
      srs.driverAirbag = { ...srs.driverAirbag, physicalStatus: 'wystrzelony', controlStatus: 'błąd obwodu', note: 'Poduszka kierowcy wystrzelona w kolizji czołowej.' };
      srs.passengerAirbag = { ...srs.passengerAirbag, physicalStatus: 'wystrzelony', controlStatus: 'błąd obwodu', note: 'Uszkodzona deska rozdzielcza po wystrzale.' };
      if (srs.kneeAirbags.physicalStatus !== 'nieaktywny') {
        srs.kneeAirbags = { ...srs.kneeAirbags, physicalStatus: 'wystrzelony', controlStatus: 'błąd obwodu', note: 'Wystrzelona osłona kolanowa kierowcy.' };
      }
      srs.beltPretensioners = { ...srs.beltPretensioners, physicalStatus: 'wystrzelony', controlStatus: 'błąd obwodu', note: 'Pasy zablokowane po kolizji.' };
      srs.srsModule = { ...srs.srsModule, physicalStatus: 'uszkodzony', controlStatus: 'błąd obwodu', note: 'Zapisane Crash Data — wymaga wymiany/resetu.' };
      technicalGrade = 'Słaby';
      visualGrade = 'Bardzo zły';
      priceMultiplier = 0.72;
      repairPct = 0.28;
    } else {
      srs.driverAirbag = { ...srs.driverAirbag, physicalStatus: 'niewystrzelony', controlStatus: 'błąd obwodu', note: 'Poduszka fizycznie cała, ale wykryto błąd czujnika uderzeniowego.' };
      srs.srsModule = { ...srs.srsModule, physicalStatus: 'sprawny', controlStatus: 'błąd obwodu', note: 'Aktywna kontrolka SRS (czujnik przód).' };
      technicalGrade = 'Przeciętny';
      visualGrade = 'Słaby';
      priceMultiplier = 0.88;
      repairPct = 0.16;
    }
    sellerNote = heavy ? 'Poważna kolizja przodu — zalecany transport lawetą z placu.' : 'Lekkie/średnie uderzenie przodem, bardzo dobra baza do odbudowy.';
  } else if (roll < 56) {
    // Side hit (left or right)
    const isLeft = seed % 2 === 0;
    const sideKey: CopartDamageZoneKey = isLeft ? 'leftSide' : 'rightSide';
    const heavy = seed % 4 === 0;
    setDmg(sideKey, heavy ? 'ciężkie' : 'średnie', isLeft ? 'Wgniecione drzwi kierowcy i tylny błotnik.' : 'Uszkodzone drzwi pasażera, próg i błotnik.');
    setDmg('glass', 'lekkie', isLeft ? 'Rozbita boczna szyba drzwi kierowcy.' : 'Uszkodzone lusterko i szyba boczna.');
    if (heavy) {
      setDmg('suspension', 'średnie', 'Wygięta felga i wahacz po stronie uderzenia.');
      setDmg('undercarriage', 'lekkie', 'Zarysowanie osłon podwozia i progu.');
      if (srs.sideDriverAirbag.physicalStatus !== 'nieaktywny') {
        const sKey: CopartSrsElementKey = isLeft ? 'sideDriverAirbag' : 'sidePassengerAirbag';
        srs[sKey] = { ...srs[sKey], physicalStatus: 'wystrzelony', controlStatus: 'błąd obwodu', note: 'Wystrzał bocznej poduszki w fotelu.' };
      }
      if (srs.curtainAirbags.physicalStatus !== 'nieaktywny') {
        srs.curtainAirbags = { ...srs.curtainAirbags, physicalStatus: 'wystrzelony', controlStatus: 'błąd obwodu', note: 'Wystrzelona kurtyna po stronie uderzenia.' };
      }
      srs.beltPretensioners = { ...srs.beltPretensioners, physicalStatus: 'wystrzelony', controlStatus: 'błąd obwodu', note: 'Napinacz odpalony po kolizji bocznej.' };
      srs.srsModule = { ...srs.srsModule, physicalStatus: 'sprawny', controlStatus: 'błąd obwodu', note: 'Zapisane zdarzenie boczne (Crash Data).' };
      technicalGrade = 'Przeciętny';
      visualGrade = 'Bardzo zły';
      priceMultiplier = 0.78;
      repairPct = 0.23;
    } else {
      srs.srsModule = { ...srs.srsModule, physicalStatus: 'sprawny', controlStatus: 'sprawny', note: 'Brak błędów po lekkim otarciu boku.' };
      technicalGrade = 'Dobry';
      visualGrade = 'Słaby';
      priceMultiplier = 0.92;
      repairPct = 0.13;
    }
    sellerNote = `Szkoda boczna (${isLeft ? 'lewy bok' : 'prawy bok'}). Wnętrze kompletne.`;
  } else if (roll < 70) {
    // Rear hit
    setDmg('rear', 'średnie', 'Wgnieciona klapa bagażnika, zderzak i pas tylny.');
    setDmg('glass', 'lekkie', 'Pęknięta tylna szyba.');
    if (seed % 3 === 0) {
      setDmg('undercarriage', 'lekkie', 'Wygięty końcowy układ wydechowy.');
      srs.beltPretensioners = { ...srs.beltPretensioners, physicalStatus: 'niewystrzelony', controlStatus: 'nieznany', note: 'Wymaga diagnostyki po uderzeniu w tył.' };
    }
    technicalGrade = 'Dobry';
    visualGrade = 'Słaby';
    priceMultiplier = 0.9;
    repairPct = 0.14;
    sellerNote = 'Uderzenie tylne — przód, silnik i komora bez śladów kolizji.';
  } else if (roll < 80) {
    // Mechanical / Transmission / Electrical
    const mechType = seed % 3;
    if (mechType === 0) {
      setDmg('engine', 'ciężkie', 'Usterka silnika (zatarcie lub brak kompresji — nie odpala).');
      technicalGrade = 'Bardzo zły';
      visualGrade = 'Dobry';
      repairPct = 0.26;
      priceMultiplier = 0.68;
      sellerNote = 'Uszkodzenie mechaniczne jednostki napędowej. Nadwozie bardzo ładne.';
    } else if (mechType === 1) {
      setDmg('transmission', 'ciężkie', 'Uszkodzona skrzynia biegów (szarpie / tryb awaryjny).');
      technicalGrade = 'Słaby';
      visualGrade = 'Bardzo dobry';
      repairPct = 0.21;
      priceMultiplier = 0.76;
      sellerNote = 'Problem z przeniesieniem napędu, silnik odpala równo.';
    } else {
      setDmg('electrical', 'średnie', 'Usterka wiązki CAN / modułów komfortu, rozładowany układ.');
      srs.srsModule = { ...srs.srsModule, physicalStatus: 'nieznany', controlStatus: 'nieznany', note: 'Brak komunikacji ze sterownikiem SRS (problem zasilania).' };
      srs.driverAirbag = { ...srs.driverAirbag, physicalStatus: 'niewystrzelony', controlStatus: 'nieznany', note: 'Wizualnie nienaruszona, brak odczytu OBD.' };
      technicalGrade = 'Słaby';
      visualGrade = 'Dobry';
      repairPct = 0.17;
      priceMultiplier = 0.8;
      sellerNote = 'Szkoda elektryczna / brak rozruchu bez boostera.';
    }
  } else if (roll < 88) {
    // Flood
    titleType = 'Flood Salvage Certificate';
    setDmg('flood', 'ciężkie', 'Ślady wody w kabinie do wysokości progów / foteli.');
    setDmg('electrical', 'ciężkie', 'Zawilgocone sterowniki podłogowe i złącza.');
    setDmg('undercarriage', 'lekkie', 'Naloty korozji powierzchniowej.');
    srs.srsModule = { ...srs.srsModule, physicalStatus: 'uszkodzony', controlStatus: 'uszkodzony', note: 'Moduł SRS zalany — wymaga bezwzględnej wymiany.' };
    srs.driverAirbag = { ...srs.driverAirbag, physicalStatus: 'niewystrzelony', controlStatus: 'nieaktywny', note: 'Nie wystrzeliła, ale układ nieaktywny przez zalany sterownik.' };
    srs.passengerAirbag = { ...srs.passengerAirbag, physicalStatus: 'niewystrzelony', controlStatus: 'nieaktywny', note: 'Brak aktywnego nadzoru sterownika SRS.' };
    technicalGrade = 'Bardzo zły';
    visualGrade = 'Przeciętny';
    priceMultiplier = 0.58;
    repairPct = 0.34;
    sellerNote = 'Pojazd po zalaniu (Flood). Zakaz uruchamiania silnika przed osuszeniem elektryki.';
  } else if (roll < 95) {
    // Rollover / Roof
    setDmg('rollover', 'ciężkie', 'Przewrócenie pojazdu — odkształcone słupki i dach.');
    setDmg('roof', 'ciężkie', 'Mocno wgnieciony dach i rama szyby.');
    setDmg('glass', 'ciężkie', 'Rozbita szyba przednia oraz szyby boczne.');
    setDmg('leftSide', 'średnie', 'Wgniecenia na lewym boku i błotnikach.');
    setDmg('rightSide', 'średnie', 'Otarcia i wgnioty po prawej stronie.');
    if (srs.curtainAirbags.physicalStatus !== 'nieaktywny') {
      srs.curtainAirbags = { ...srs.curtainAirbags, physicalStatus: 'wystrzelony', controlStatus: 'błąd obwodu', note: 'Obie kurtyny boczne wystrzelone.' };
    }
    srs.driverAirbag = { ...srs.driverAirbag, physicalStatus: 'wystrzelony', controlStatus: 'błąd obwodu', note: 'Poduszka kierowcy wystrzelona.' };
    srs.beltPretensioners = { ...srs.beltPretensioners, physicalStatus: 'wystrzelony', controlStatus: 'błąd obwodu', note: 'Zablokowane napinacze.' };
    srs.srsModule = { ...srs.srsModule, physicalStatus: 'uszkodzony', controlStatus: 'błąd obwodu', note: 'Aktywne Crash Data (rollover).' };
    titleType = 'Non-Repairable / Parts Only';
    technicalGrade = 'Złom';
    visualGrade = 'Złom';
    priceMultiplier = 0.45;
    repairPct = 0.48;
    sellerNote = 'Szkoda całkowita (dachowanie). Idealny dawca silnika i podzespołów.';
  } else {
    // Fire
    titleType = 'Non-Repairable / Parts Only';
    setDmg('fire', 'ciężkie', 'Nadpalona komora silnika lub tylna część nadwozia.');
    setDmg('engine', 'ciężkie', 'Uszkodzona wiązka i plastikowe elementy silnika.');
    setDmg('electrical', 'ciężkie', 'Przepalona główna instalacja elektryczna.');
    setDmg('front', 'średnie', 'Odparzony lakier na masce i błotnikach.');
    srs.srsModule = { ...srs.srsModule, physicalStatus: 'nieznany', controlStatus: 'uszkodzony', note: 'Brak odczytu z powodu uszkodzenia wiązki.' };
    srs.driverAirbag = { ...srs.driverAirbag, physicalStatus: 'nieznany', controlStatus: 'nieaktywny', note: 'Nieznany stan wewnętrzny po temperaturze.' };
    technicalGrade = 'Złom';
    visualGrade = 'Złom';
    priceMultiplier = 0.38;
    repairPct = 0.55;
    sellerNote = 'Pojazd po pożarze — sprzedawany wyłącznie jako obiekt do odbudowy/części.';
  }

  const damages = Object.values(dmg);
  const srsList = Object.values(srs);
  const activeDamages = damages.filter((d) => d.severity !== 'brak');
  const deployedSrs = srsList.filter((s) => s.physicalStatus === 'wystrzelony' || s.physicalStatus === 'uszkodzony');
  const srsErrors = srsList.filter((s) => s.controlStatus === 'błąd obwodu' || s.controlStatus === 'uszkodzony');

  const runAndDrive =
    dmg.engine.severity !== 'ciężkie' &&
    dmg.transmission.severity !== 'ciężkie' &&
    dmg.flood.severity === 'brak' &&
    dmg.fire.severity === 'brak' &&
    dmg.rollover.severity === 'brak' &&
    dmg.suspension.severity !== 'ciężkie' &&
    !(dmg.front.severity === 'ciężkie' && dmg.cooling.severity === 'ciężkie');

  const estimatedRepairCostPln =
    activeDamages.length === 0
      ? 0
      : roundTo100(Math.max(2500, def.startingBidPln * 1.45 * repairPct));

  const damageSummary =
    activeDamages.length === 0
      ? 'Minimalne ślady użytkowania / brak poważnych uszkodzeń'
      : activeDamages.map((d) => `${d.label} (${d.severity})`).join(', ');

  const srsSummary =
    deployedSrs.length === 0 && srsErrors.length === 0
      ? 'SRS sprawny — brak wystrzałów i błędów'
      : `Wystrzelone/uszkodzone: ${deployedSrs.length} · Błędy obwodu: ${srsErrors.length}`;

  return {
    damages,
    srs: srsList,
    titleType,
    technicalGrade,
    visualGrade,
    runAndDrive,
    estimatedRepairCostPln,
    damageSummary,
    srsSummary,
    sellerNote,
    priceMultiplier,
  };
}

// ============================================================================
// 4. IMPORT COST CALCULATOR (11 EXACT ITEMS)
// ============================================================================

export function calculateCopartImportCosts(params: {
  auctionPricePln: number;
  displacementCc: number;
  fuel: CopartCatalogVehicleDef['fuel'];
  location: CopartUsaLocation;
  destPort: CopartDestPort;
  transportMode: CopartTransportMode;
}): CopartImportCostBreakdown {
  const { auctionPricePln, displacementCc, fuel, location, destPort, transportMode } = params;
  const portDef = COPART_DEST_PORTS.find((p) => p.id === destPort) || COPART_DEST_PORTS[0];
  const modeDef = COPART_TRANSPORT_MODES.find((m) => m.id === transportMode) || COPART_TRANSPORT_MODES[0];

  // Realistic Copart tiered buyer fee (~6–12% capped/tiered)
  const auctionFeePln = roundTo50(Math.max(1400, auctionPricePln * 0.085 + 650));
  const yardFeePln = 680; // Gate + Environmental + Title handling
  const usaInlandTowPln = location.inlandTowPln;
  const oceanFreightPln = roundTo50(modeDef.baseFreightPln + portDef.freightAdjPln);
  const customsBrokerPln = 1650;

  // CIF value for duty & VAT = auction price + auction fee + yard fee + USA tow + ocean freight
  const cifValuePln = auctionPricePln + auctionFeePln + yardFeePln + usaInlandTowPln + oceanFreightPln;
  const dutyPln = roundTo50(cifValuePln * 0.10);
  const vatPln = roundTo50((cifValuePln + dutyPln) * portDef.vatRate);

  // Polish excise tax (Akcyza)
  let exciseRate = 0.031;
  if (fuel === 'Elektryczny' || displacementCc <= 0) exciseRate = 0;
  else if (fuel === 'Hybryda') exciseRate = displacementCc > 2000 ? 0.093 : 0.0155;
  else if (displacementCc > 2000) exciseRate = 0.186;
  const excisePln = roundTo50(auctionPricePln * exciseRate);

  const polandDeliveryPln = portDef.deliveryPln;
  const documentsAndRegPln = 1450; // Tłumaczenia przysięgłe, przegląd, WK, tablice

  const totalImportCostsPln = round2(
    auctionFeePln +
      yardFeePln +
      usaInlandTowPln +
      oceanFreightPln +
      customsBrokerPln +
      dutyPln +
      vatPln +
      excisePln +
      polandDeliveryPln +
      documentsAndRegPln
  );

  const estimatedTotalDays = Math.max(
    18,
    location.baseOceanDays + portDef.extraDays + modeDef.daysAdj
  );

  return {
    auctionPricePln: round2(auctionPricePln),
    auctionFeePln,
    yardFeePln,
    usaInlandTowPln,
    oceanFreightPln,
    customsBrokerPln,
    dutyPln,
    vatPln,
    excisePln,
    polandDeliveryPln,
    documentsAndRegPln,
    totalImportCostsPln,
    grandTotalPln: round2(auctionPricePln + totalImportCostsPln),
    estimatedTotalDays,
  };
}

// ============================================================================
// 5. STATE GENERATION & INIT
// ============================================================================

function buildCopartLot(
  def: CopartCatalogVehicleDef,
  seedKey: string,
  currentDate: string
): CopartLotItem {
  const seed = hashStr(`${seedKey}:${def.id}:${def.year}:${def.startingBidUsd}`);
  const location = COPART_USA_LOCATIONS[seed % COPART_USA_LOCATIONS.length];
  const paint = PAINTS[(seed >>> 3) % PAINTS.length];
  const vin = generateVin(def.wmi, def.year, seed);
  const lotNumber = String(38000000 + (seed % 59999999));

  const dmgProfile = buildDamageAndSrsProfile(def, seed);
  const ownersCount = 1 + (seed % 4);
  const hasKeys = dmgProfile.titleType !== 'Non-Repairable / Parts Only' ? (seed % 10 !== 0) : (seed % 3 === 0);
  const keysNote = hasKeys
    ? seed % 3 === 0
      ? '1 oryginalny kluczyk (pilot)'
      : '2 kluczyki w zestawie'
    : 'BRAK KLUCZYKÓW (konieczne dorobienie / kodowanie)';

  const startingBidPln = def.startingBidPln;
  const minBidIncrementPln =
    startingBidPln >= 120000 ? 2500 : startingBidPln >= 60000 ? 1500 : startingBidPln >= 25000 ? 1000 : 500;

  const auctionRoll = (seed >>> 7) % 10;
  const auctionType: CopartAuctionType =
    auctionRoll < 2 ? 'buy_now_only' : auctionRoll < 6 ? 'no_reserve' : 'reserve';

  const buyNowPricePln = roundTo100(
    startingBidPln * (auctionType === 'buy_now_only' ? 1.18 : 1.48) * Math.max(0.85, dmgProfile.priceMultiplier)
  );
  const reservePricePln =
    auctionType === 'reserve'
      ? roundTo100(Math.min(buyNowPricePln - minBidIncrementPln * 2, startingBidPln * 1.24))
      : startingBidPln;

  const initialBidsCount = auctionType === 'buy_now_only' ? 0 : (seed % 4);
  const bids: CopartBidEntry[] = [];
  let currentBidPln = startingBidPln;
  for (let i = 0; i < initialBidsCount; i += 1) {
    currentBidPln = startingBidPln + minBidIncrementPln * (i + 1);
    bids.unshift({
      id: `bid_${def.num}_${i}_${seed % 999}`,
      bidderName: NPC_BIDDERS[(seed + i * 5) % NPC_BIDDERS.length],
      isPlayer: false,
      amountPln: currentBidPln,
      timestampLabel: currentDate,
    });
  }

  // Mix of short live timers so player immediately sees live urgency + longer timers
  const timerBuckets = [42, 75, 110, 165, 240, 360, 540, 900];
  const secondsRemaining = auctionType === 'buy_now_only' ? 0 : timerBuckets[(seed + def.num) % timerBuckets.length];

  const estimatedRetailPln = roundTo100(startingBidPln * 1.85);
  const serviceHistory: string[] = [
    `Raport Carfax/AutoCheck: ${ownersCount} ${ownersCount === 1 ? 'właściciel' : 'właścicieli'} w USA (${location.state}).`,
    `Przebieg zweryfikowany przy przyjęciu na plac: ${def.mileageKm.toLocaleString('pl-PL')} km (${Math.round(def.mileageKm / 1.609).toLocaleString('en-US')} mi).`,
    dmgProfile.runAndDrive
      ? 'Test placowy Copart: pojazd odpala, wchodzi na bieg i porusza się o własnych siłach (Run & Drive).'
      : 'Test placowy Copart: brak statusu Run & Drive (wymagany wózek widłowy / laweta).',
  ];

  return {
    id: `lot_${def.num}`,
    catalogId: def.id,
    lotNumber,
    category: def.category,
    brand: def.brand,
    model: def.model,
    version: def.version,
    year: def.year,
    vin,
    mileageKm: def.mileageKm,
    engineLabel: def.engineLabel,
    displacementCc: def.displacementCc,
    hp: def.hp,
    fuel: def.fuel,
    gearbox: def.gearbox,
    drive: def.drive,
    bodyType: def.bodyType,
    paintName: paint.name,
    paintHex: paint.hex,
    photoUrl: def.photoUrl,
    galleryPhotos: def.galleryPhotos,
    location,
    titleType: dmgProfile.titleType,
    ownersCount,
    hasKeys,
    keysNote,
    technicalGrade: dmgProfile.technicalGrade,
    visualGrade: dmgProfile.visualGrade,
    runAndDrive: dmgProfile.runAndDrive,
    auctionType,
    startingBidPln,
    currentBidPln,
    reservePricePln,
    buyNowPricePln,
    minBidIncrementPln,
    estimatedRetailPln,
    estimatedRepairCostPln: dmgProfile.estimatedRepairCostPln,
    secondsRemaining,
    extendedCount: 0,
    status: auctionType === 'buy_now_only' ? 'buy_now' : 'live',
    watched: false,
    playerParticipated: false,
    bids,
    damages: dmgProfile.damages,
    srs: dmgProfile.srs,
    sellerNote: dmgProfile.sellerNote,
    damageSummary: dmgProfile.damageSummary,
    srsSummary: dmgProfile.srsSummary,
    serviceHistory,
  };
}

export function generateAutoCopartState(
  currentDate: string,
  seed = 'copart_v1'
): AutoCopartState {
  return {
    seed,
    generatedDate: currentDate,
    lots: AUTO_COPART_CATALOG.map((def) => buildCopartLot(def, seed, currentDate)),
    importOrders: [],
    purchaseHistory: [],
  };
}

export function ensureAutoCopartState(save: SaveGame): AutoCopartState {
  if (
    save.autoCopart &&
    Array.isArray(save.autoCopart.lots) &&
    save.autoCopart.lots.length === AUTO_COPART_CATALOG.length
  ) {
    return save.autoCopart;
  }
  return generateAutoCopartState(save.currentDate || '2026-09-01', 'copart_v1');
}

export function toggleCopartWatchlist(save: SaveGame, lotId: string): SaveGame {
  const st = ensureAutoCopartState(save);
  return {
    ...save,
    autoCopart: {
      ...st,
      lots: st.lots.map((l) => (l.id === lotId ? { ...l, watched: !l.watched } : l)),
    },
  };
}

// ============================================================================
// 6. BANK & OWNED CAR CONVERSION (PRESERVING ALL DAMAGES — NO AUTO REPAIR!)
// ============================================================================

function debitBank(
  state: SaveGame,
  title: string,
  counterparty: string,
  amountAbs: number
): { ok: boolean; nextState: SaveGame; error?: string } {
  if (
    typeof state.bankAccountBlockedUntilDate === 'string' &&
    state.bankAccountBlockedUntilDate > state.currentDate
  ) {
    return {
      ok: false,
      nextState: state,
      error: `Konto mBank jest zablokowane do ${state.bankAccountBlockedUntilDate}.`,
    };
  }
  const curBank = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
  const need = round2(Math.abs(amountAbs));
  if (curBank < need) {
    return {
      ok: false,
      nextState: state,
      error: `Brak wystarczających środków na koncie mBank (wymagane ${formatPLN(need)}, dostępne ${formatPLN(curBank)}).`,
    };
  }
  const nextBal = round2(curBank - need);
  const tx: BankTransaction = {
    id: uid('tx_cp'),
    date: state.currentDate,
    title,
    counterparty,
    category: 'car',
    amount: -need,
    balanceAfter: nextBal,
  };
  return {
    ok: true,
    nextState: {
      ...state,
      balance: nextBal,
      bankBalance: nextBal,
      transactions: [tx, ...(state.transactions || [])].slice(0, 350),
    },
  };
}

function pushEvent(state: SaveGame, ev: Omit<LifeEventItem, 'id'>): SaveGame {
  return {
    ...state,
    events: [{ id: uid('ev_cp'), ...ev }, ...(state.events || [])].slice(0, 120),
  };
}

function mapCopartDamageToVehicleDamageState(lot: CopartLotItem): VehicleDamageState {
  const sevPct = (s: CopartDamageSeverity): number =>
    s === 'ciężkie' ? 75 : s === 'średnie' ? 42 : s === 'lekkie' ? 18 : 0;
  const get = (k: CopartDamageZoneKey): CopartDamageSeverity =>
    lot.damages.find((d) => d.key === k)?.severity || 'brak';

  const left = sevPct(get('leftSide'));
  const right = sevPct(get('rightSide'));
  const sideCrush = Math.max(left, right);
  const rolledOver = get('rollover') !== 'brak' || get('roof') === 'ciężkie';
  const engineDisabled =
    get('engine') === 'ciężkie' ||
    get('transmission') === 'ciężkie' ||
    get('flood') !== 'brak' ||
    get('fire') !== 'brak';
  const wheelsDamaged = get('suspension') !== 'brak' || get('undercarriage') === 'ciężkie';
  const windowsBroken = get('glass') !== 'brak' || rolledOver;
  const bodyDeformed =
    get('front') === 'ciężkie' ||
    get('rear') === 'ciężkie' ||
    sideCrush >= 42 ||
    rolledOver;

  return {
    frontCrushPct: sevPct(get('front')),
    rearCrushPct: sevPct(get('rear')),
    sideCrushPct: sideCrush,
    sideHitSide: left >= right ? 'left' : 'right',
    impactSeed: hashStr(lot.vin),
    engineDisabled,
    wheelsDamaged,
    windowsBroken,
    bodyDeformed,
    rolledOver,
    immobilized: !lot.runAndDrive || engineDisabled || rolledOver,
    offRoad: false,
    needsFireBrigade: false,
    lastCrashDate: lot.endedDate,
    lastCrashSummary: `AUTO COPART Lot #${lot.lotNumber}: ${lot.damageSummary}`,
  };
}

function mapCopartDamagesToFaults(lot: CopartLotItem): VehicleFault[] {
  const faults: VehicleFault[] = [];
  const active = lot.damages.filter((d) => d.severity !== 'brak');
  const perFaultCost =
    active.length > 0 ? roundTo50(lot.estimatedRepairCostPln / Math.max(1, active.length)) : 0;

  for (const d of active) {
    let area: VehicleFault['area'] = 'Blacharka / Lakier';
    if (d.key === 'engine' || d.key === 'cooling') area = 'Silnik';
    else if (d.key === 'transmission') area = 'Skrzynia / Sprzęgło';
    else if (d.key === 'suspension' || d.key === 'undercarriage') area = 'Zawieszenie';
    else if (d.key === 'electrical' || d.key === 'flood') area = 'Elektryka';
    else if (d.key === 'glass') area = 'Wnętrze';

    faults.push({
      id: `cp_f_${lot.lotNumber}_${d.key}`,
      area,
      description: `[USA Copart] ${d.label} (${d.severity}): ${d.note}`,
      severity: d.severity === 'ciężkie' ? 'wysoka' : d.severity === 'średnie' ? 'średnia' : 'niska',
      repairCost: Math.max(600, perFaultCost),
    });
  }

  const badSrs = lot.srs.filter(
    (s) => s.physicalStatus === 'wystrzelony' || s.physicalStatus === 'uszkodzony' || s.controlStatus === 'błąd obwodu'
  );
  if (badSrs.length > 0) {
    faults.push({
      id: `cp_f_${lot.lotNumber}_srs`,
      area: 'Elektryka',
      description: `[SRS] Uszkodzenia poduszek / sterownika (${badSrs.length} elem.): ${badSrs.map((s) => s.label).slice(0, 3).join(', ')}`,
      severity: 'wysoka',
      repairCost: Math.max(1800, badSrs.length * 1400),
    });
  }
  return faults;
}

function buildOwnedCarFromCopartLot(
  lot: CopartLotItem,
  state: SaveGame,
  paidPricePln: number,
  orderId: string
): OwnedCar {
  const isSport =
    lot.hp >= 300 ||
    /M3|M2|AMG|RS|911|Cayman|Supra|Mustang|Challenger|Camaro|Huracan|STI|S2000/i.test(`${lot.model} ${lot.version}`);
  const damageState = mapCopartDamageToVehicleDamageState(lot);
  const faults = mapCopartDamagesToFaults(lot);
  const severeCount = lot.damages.filter((d) => d.severity === 'ciężkie').length;
  const medCount = lot.damages.filter((d) => d.severity === 'średnie').length;
  const techPct = Math.max(
    18,
    Math.min(
      96,
      94 - severeCount * 22 - medCount * 10 - (lot.runAndDrive ? 0 : 18)
    )
  );
  const accidentHistory: AccidentHistoryType =
    severeCount > 0 ? 'Poważny wypadek' : medCount > 0 ? 'Naprawy blacharskie' : faults.length > 0 ? 'Drobna kolizja' : 'Bezwypadkowy';

  const config: CarConfiguration = {
    brand: lot.brand,
    modelId: lot.catalogId,
    modelName: `${lot.model} (${lot.version})`,
    generation: `USA ${lot.year}`,
    photoUrl: lot.photoUrl,
    bodyType: lot.bodyType,
    trimLevel: isSport ? 2 : 1,
    trimName: lot.version,
    engineId: `${lot.catalogId}_eng`,
    engineLabel: `${lot.engineLabel} (${lot.hp} KM)`,
    drive: lot.drive,
    hp: lot.hp,
    baseStockHp: lot.hp,
    paintId: 'copart_paint',
    paintName: lot.paintName,
    paintHex: lot.paintHex,
    paintMetalness: 0.45,
    paintRoughness: 0.28,
    wheelId: 'std',
    wheelHex: '#94a3b8',
    wheelStyle: isSport ? 'sport' : 'multispoke',
    blackPack: isSport,
    caliperId: 'std',
    caliperHex: isSport ? '#dc2626' : '#64748b',
    interiorId: 'std',
    interiorHex: '#18181b',
    interiorAccentHex: '#dc2626',
    fuelType: lot.fuel,
    displacementCc: lot.displacementCc,
    gearbox: lot.gearbox,
    package: isSport ? 'sport' : 'standard',
  };

  const owned: OwnedCar = {
    id: uid('car_cp'),
    config,
    year: lot.year,
    mileageKm: lot.mileageKm,
    purchasePrice: paidPricePln,
    currentValue: Math.max(4000, Math.round(lot.estimatedRetailPln * (techPct / 115))),
    monthlyUpkeep: Math.round(Math.max(180, lot.estimatedRetailPln * 0.003)),
    acquiredDate: state.currentDate,
    source: 'komis',
    scenery: 'garage',
    plateNumber: `${lot.location.state} CP-${lot.lotNumber.slice(-4)}`,
    purchasedPaymentMethod: 'bank',
    fuelType: lot.fuel,
    gearbox: lot.gearbox,
    technicalCondition: lot.technicalGrade,
    visualCondition: lot.visualGrade,
    ownersCount: lot.ownersCount + 1,
    accidentHistory,
    origin: 'Import — USA',
    vin: lot.vin,
    faults,
    estimatedRepairCost: lot.estimatedRepairCostPln,
    damageState,
    fuelPct: lot.runAndDrive ? 35 : 15,
    techPct,
    cleanlinessPct: 48,
    isStolenUnregistered: false,
    acPolicyActive: false,
    acMonthlyPremium: calculateMonthlyAcPremium(lot.estimatedRetailPln, lot.year, isSport),
    ocPolicyActive: false,
    ocPaidUntilDate: addMonthsISO(state.currentDate, 0),
    displacementCc: lot.displacementCc,
    equipment: [
      `AUTO COPART Lot #${lot.lotNumber}`,
      `Plac USA: ${lot.location.label}`,
      `Dokumenty: ${lot.titleType}`,
      `Run & Drive: ${lot.runAndDrive ? 'TAK' : 'NIE'}`,
      `SRS: ${lot.srsSummary}`,
    ],
    copartImport: {
      lotNumber: lot.lotNumber,
      orderId,
      status: 'awaiting_import',
      runAndDrive: lot.runAndDrive,
      titleDoc: lot.titleType,
      usaLocation: lot.location.label,
      srsSummary: lot.srsSummary,
      damageSummary: lot.damageSummary,
    },
  };

  return ensureCarKeyProfile(owned, {
    provenanceOverride: 'owner',
    randomRoll: false,
  });
}

function finalizeWonLotIntoImport(
  save: SaveGame,
  lot: CopartLotItem,
  finalPricePln: number,
  winType: 'auction_win' | 'buy_now'
): SaveGame {
  const st = ensureAutoCopartState(save);
  const orderId = uid('imp_cp');
  const destPort: CopartDestPort = 'Bremerhaven';
  const transportMode: CopartTransportMode = lot.runAndDrive ? 'roro' : 'shared_container';
  const costs = calculateCopartImportCosts({
    auctionPricePln: finalPricePln,
    displacementCc: lot.displacementCc,
    fuel: lot.fuel,
    location: lot.location,
    destPort,
    transportMode,
  });

  const ownedCar = buildOwnedCarFromCopartLot(lot, save, finalPricePln, orderId);
  const order: CopartImportOrder = {
    id: orderId,
    lotId: lot.id,
    lotNumber: lot.lotNumber,
    ownedCarId: ownedCar.id,
    brand: lot.brand,
    model: lot.model,
    version: lot.version,
    year: lot.year,
    vin: lot.vin,
    photoUrl: lot.photoUrl,
    purchasePricePln: finalPricePln,
    locationLabel: lot.location.label,
    exportPort: lot.location.exportPort,
    destPort,
    transportMode,
    runAndDrive: lot.runAndDrive,
    stage: 'won',
    stageStartedDate: save.currentDate,
    nextStageDate: null,
    estimatedDeliveryDate: addDaysISO(save.currentDate, costs.estimatedTotalDays),
    costs,
    paidGroups: {
      auction_and_usa: false,
      ocean: false,
      customs: false,
      delivery_docs: false,
    },
    delivered: false,
    history: [
      {
        date: save.currentDate,
        stage: 'won',
        label: 'Wygrana aukcja',
        note: `${winType === 'buy_now' ? 'Zakupiono przez Kup Teraz' : 'Wygrano licytację'} za ${formatPLN(finalPricePln)} ($${Math.round(finalPricePln / COPART_USD_TO_PLN).toLocaleString('en-US')}). Opłać pojazd i transport po USA, aby uruchomić odbiór z placu.`,
      },
    ],
  };

  const purchase: CopartPurchaseRecord = {
    id: uid('pch_cp'),
    lotId: lot.id,
    lotNumber: lot.lotNumber,
    brand: lot.brand,
    model: lot.model,
    version: lot.version,
    year: lot.year,
    vin: lot.vin,
    date: save.currentDate,
    type: winType,
    hammerPricePln: finalPricePln,
    totalPaidPln: 0,
    statusLabel: 'Oczekuje na płatność (Import)',
  };

  const nextLots = st.lots.map((l) =>
    l.id === lot.id
      ? {
          ...l,
          status: (winType === 'buy_now' ? 'purchased_buy_now' : 'won') as CopartAuctionStatus,
          currentBidPln: finalPricePln,
          finalPricePln,
          secondsRemaining: 0,
          linkedOwnedCarId: ownedCar.id,
          endedDate: save.currentDate,
        }
      : l
  );

  let next: SaveGame = {
    ...save,
    autoCopart: {
      ...st,
      lots: nextLots,
      importOrders: [order, ...st.importOrders],
      purchaseHistory: [purchase, ...st.purchaseHistory],
    },
    ownedCars: [ownedCar, ...(save.ownedCars || [])],
  };

  next = applyHappinessDelta(
    next,
    14,
    `AUTO COPART: ${winType === 'buy_now' ? 'Kupiono' : 'Wygrano'} ${lot.brand} ${lot.model} (${lot.year})`,
    { notify: true, markActive: true }
  );

  next = pushEvent(next, {
    date: save.currentDate,
    title: `AUTO COPART — ${winType === 'buy_now' ? 'Kup Teraz' : 'Wygrana aukcja'}`,
    description: `${lot.brand} ${lot.model} ${lot.version} (${lot.year}, Lot #${lot.lotNumber}) za ${formatPLN(finalPricePln)}. Pojazd czeka w zakładce Import i w Moich pojazdach.`,
    tone: 'positive',
  });

  return next;
}

// ============================================================================
// 7. BIDDING, PROXY MAX, ANTI-SNIPE (+15s) & NPC COMPETITION
// ============================================================================

export function placeCopartBid(
  save: SaveGame,
  lotId: string,
  amountPln: number,
  maxProxyBidPln?: number
): { nextState: SaveGame; ok: boolean; message: string; extended?: boolean } {
  const age = getExactAge(save.birthDate, save.currentDate).years;
  if (age < 18) {
    return { nextState: save, ok: false, message: 'Udział w aukcjach AUTO COPART wymaga ukończenia 18 lat.' };
  }

  const st = ensureAutoCopartState(save);
  const lot = st.lots.find((l) => l.id === lotId);
  if (!lot) return { nextState: save, ok: false, message: 'Nie znaleziono tej aukcji.' };
  if (lot.status !== 'live') return { nextState: save, ok: false, message: 'Ta aukcja nie jest już aktywna.' };

  const roundedBid = Math.round(amountPln);
  const minRequired = lot.bids.length === 0 ? lot.startingBidPln : lot.currentBidPln + lot.minBidIncrementPln;
  if (roundedBid < minRequired) {
    return {
      nextState: save,
      ok: false,
      message: `Minimalna oferta to ${formatPLN(minRequired)} (krok +${formatPLN(lot.minBidIncrementPln)}).`,
    };
  }

  const curBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  if (curBank < roundedBid) {
    return {
      nextState: save,
      ok: false,
      message: `Za mało środków na koncie mBank (oferta ${formatPLN(roundedBid)}, saldo ${formatPLN(curBank)}).`,
    };
  }

  const nextMax = maxProxyBidPln && maxProxyBidPln >= roundedBid ? Math.round(maxProxyBidPln) : lot.maxPlayerBidPln;

  const entry: CopartBidEntry = {
    id: uid('bid_cp'),
    bidderName: `${save.playerName || 'Gracz'} (Ty)`,
    isPlayer: true,
    amountPln: roundedBid,
    timestampLabel: save.currentDate,
  };

  let extended = false;
  let nextSeconds = lot.secondsRemaining;
  let nextExtendedCount = lot.extendedCount;
  if (lot.secondsRemaining <= 10) {
    nextSeconds = lot.secondsRemaining + 15;
    nextExtendedCount += 1;
    extended = true;
  }

  const nextLots = st.lots.map((l) =>
    l.id === lotId
      ? {
          ...l,
          currentBidPln: roundedBid,
          bids: [entry, ...l.bids].slice(0, 30),
          playerParticipated: true,
          maxPlayerBidPln: nextMax,
          secondsRemaining: nextSeconds,
          extendedCount: nextExtendedCount,
          lastExtendedAtMs: extended ? Date.now() : l.lastExtendedAtMs,
        }
      : l
  );

  return {
    nextState: { ...save, autoCopart: { ...st, lots: nextLots } },
    ok: true,
    extended,
    message: `Złożono ofertę ${formatPLN(roundedBid)}${nextMax && nextMax > roundedBid ? ` (max auto-oferta: ${formatPLN(nextMax)})` : ''}.${extended ? ' +15 s przedłużenia czasu (Anti-Snipe)!' : ''}`,
  };
}

export function buyCopartNow(
  save: SaveGame,
  lotId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const age = getExactAge(save.birthDate, save.currentDate).years;
  if (age < 18) {
    return { nextState: save, ok: false, message: 'Zakup pojazdu wymaga ukończenia 18 lat.' };
  }
  const st = ensureAutoCopartState(save);
  const lot = st.lots.find((l) => l.id === lotId);
  if (!lot) return { nextState: save, ok: false, message: 'Nie znaleziono pojazdu.' };
  if (lot.status !== 'live' && lot.status !== 'buy_now') {
    return { nextState: save, ok: false, message: 'Ten pojazd został już sprzedany lub zakończono licytację.' };
  }

  const curBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  if (curBank < lot.buyNowPricePln) {
    return {
      nextState: save,
      ok: false,
      message: `Brak środków na koncie mBank do Kup Teraz (${formatPLN(lot.buyNowPricePln)}).`,
    };
  }

  const next = finalizeWonLotIntoImport(save, lot, lot.buyNowPricePln, 'buy_now');
  return {
    nextState: next,
    ok: true,
    message: `Kupiono ${lot.brand} ${lot.model} (${lot.year}) za ${formatPLN(lot.buyNowPricePln)}! Przejdź do zakładki „Import”, aby opłacić pojazd i zlecić transport.`,
  };
}

export function tickLiveCopartAuctions(
  save: SaveGame,
  elapsedSeconds = 1
): { nextState: SaveGame; alerts: string[] } {
  const st = ensureAutoCopartState(save);
  let changed = false;
  const alerts: string[] = [];
  let workingSave = save;
  const updatedLots: CopartLotItem[] = [];

  for (const lot of st.lots) {
    if (lot.status !== 'live') {
      updatedLots.push(lot);
      continue;
    }

    changed = true;
    let nextSec = Math.max(0, lot.secondsRemaining - elapsedSeconds);
    let nextBids = lot.bids;
    let nextCurrent = lot.currentBidPln;
    let nextExtended = lot.extendedCount;
    let lastExt = lot.lastExtendedAtMs;

    // NPC auto-bidder simulation when player leads or randomly on active lots
    const topBid = nextBids[0];
    const shouldNpcTry =
      nextSec > 0 &&
      lot.currentBidPln < lot.buyNowPricePln * 0.92 &&
      (topBid?.isPlayer ? Math.random() < 0.08 : Math.random() < 0.015);

    if (shouldNpcTry) {
      const npcCap = Math.round(lot.startingBidPln * (1.18 + ((hashStr(lot.vin) % 28) / 100)));
      const npcOffer = nextCurrent + lot.minBidIncrementPln;
      if (npcOffer <= npcCap && npcOffer < lot.buyNowPricePln) {
        const npcEntry: CopartBidEntry = {
          id: uid('bid_npc'),
          bidderName: NPC_BIDDERS[Math.floor(Math.random() * NPC_BIDDERS.length)],
          isPlayer: false,
          amountPln: npcOffer,
          timestampLabel: save.currentDate,
        };
        nextBids = [npcEntry, ...nextBids].slice(0, 30);
        nextCurrent = npcOffer;

        if (nextSec <= 10) {
          nextSec += 15;
          nextExtended += 1;
          lastExt = Date.now();
          alerts.push(`Lot #${lot.lotNumber} (${lot.brand} ${lot.model}): przebicie! +15 s Anti-Snipe.`);
        }

        // Player proxy auto-bid response!
        const curBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
        if (
          lot.maxPlayerBidPln &&
          lot.maxPlayerBidPln >= nextCurrent + lot.minBidIncrementPln &&
          curBank >= nextCurrent + lot.minBidIncrementPln
        ) {
          const proxyOffer = Math.min(lot.maxPlayerBidPln, nextCurrent + lot.minBidIncrementPln);
          const proxyEntry: CopartBidEntry = {
            id: uid('bid_prx'),
            bidderName: `${save.playerName || 'Gracz'} (Auto-oferta)`,
            isPlayer: true,
            amountPln: proxyOffer,
            timestampLabel: save.currentDate,
            wasAutoProxy: true,
          };
          nextBids = [proxyEntry, ...nextBids].slice(0, 30);
          nextCurrent = proxyOffer;
          if (nextSec <= 10) {
            nextSec += 15;
            nextExtended += 1;
            lastExt = Date.now();
          }
        } else if (topBid?.isPlayer) {
          alerts.push(`Przebito Twoją ofertę na ${lot.brand} ${lot.model} (${formatPLN(nextCurrent)})!`);
        }
      }
    }

    if (nextSec <= 0) {
      const winner = nextBids[0];
      const reserveMet = lot.auctionType === 'no_reserve' || nextCurrent >= lot.reservePricePln;
      if (winner?.isPlayer && reserveMet) {
        workingSave = finalizeWonLotIntoImport(workingSave, { ...lot, currentBidPln: nextCurrent, bids: nextBids }, nextCurrent, 'auction_win');
        const wonLot = ensureAutoCopartState(workingSave).lots.find((x) => x.id === lot.id);
        updatedLots.push(wonLot || { ...lot, status: 'won', secondsRemaining: 0, finalPricePln: nextCurrent });
        alerts.push(`WYGRANA! ${lot.brand} ${lot.model} za ${formatPLN(nextCurrent)}.`);
      } else if (winner && !winner.isPlayer && reserveMet) {
        updatedLots.push({
          ...lot,
          bids: nextBids,
          currentBidPln: nextCurrent,
          secondsRemaining: 0,
          status: 'lost',
          finalPricePln: nextCurrent,
          endedDate: save.currentDate,
        });
        if (lot.playerParticipated) {
          alerts.push(`Przegrana aukcja: ${lot.brand} ${lot.model} sprzedano za ${formatPLN(nextCurrent)}.`);
        }
      } else {
        updatedLots.push({
          ...lot,
          bids: nextBids,
          currentBidPln: nextCurrent,
          secondsRemaining: 0,
          status: 'ended_no_sale',
          endedDate: save.currentDate,
        });
        if (lot.playerParticipated) {
          alerts.push(`Aukcja ${lot.brand} ${lot.model} zakończona bez sprzedaży (cena minimalna nieosiągnięta).`);
        }
      }
    } else {
      updatedLots.push({
        ...lot,
        bids: nextBids,
        currentBidPln: nextCurrent,
        secondsRemaining: nextSec,
        extendedCount: nextExtended,
        lastExtendedAtMs: lastExt,
      });
    }
  }

  if (!changed) return { nextState: save, alerts: [] };

  const baseCopart = ensureAutoCopartState(workingSave);
  return {
    nextState: {
      ...workingSave,
      autoCopart: {
        ...baseCopart,
        lots: updatedLots,
      },
    },
    alerts,
  };
}

export function relistCopartLot(
  save: SaveGame,
  lotId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureAutoCopartState(save);
  const lot = st.lots.find((l) => l.id === lotId);
  if (!lot) return { nextState: save, ok: false, message: 'Nie znaleziono ogłoszenia.' };
  if (lot.status === 'live' || lot.status === 'won' || lot.status === 'purchased_buy_now') {
    return { nextState: save, ok: false, message: 'Ten pojazd nie wymaga ponownego wystawienia.' };
  }

  const nextLot: CopartLotItem = {
    ...lot,
    lotNumber: String(Number(lot.lotNumber) + 17),
    currentBidPln: lot.startingBidPln,
    bids: [],
    secondsRemaining: 120,
    extendedCount: 0,
    status: 'live',
    playerParticipated: false,
    maxPlayerBidPln: undefined,
    finalPricePln: undefined,
    endedDate: undefined,
  };

  return {
    nextState: {
      ...save,
      autoCopart: {
        ...st,
        lots: st.lots.map((l) => (l.id === lotId ? nextLot : l)),
      },
    },
    ok: true,
    message: `Pojazd ${lot.brand} ${lot.model} ponownie wystawiony na żywo (Lot #${nextLot.lotNumber}, czas: 2:00).`,
  };
}

// ============================================================================
// 8. 9-STAGE IMPORT PIPELINE & GAME CLOCK INTEGRATION
// ============================================================================

export function updateCopartImportOptions(
  save: SaveGame,
  orderId: string,
  destPort: CopartDestPort,
  transportMode: CopartTransportMode
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureAutoCopartState(save);
  const order = st.importOrders.find((o) => o.id === orderId);
  if (!order) return { nextState: save, ok: false, message: 'Nie znaleziono zlecenia importu.' };
  if (order.paidGroups.ocean) {
    return { nextState: save, ok: false, message: 'Nie można zmienić portu ani transportu po opłaceniu frachtu morskiego.' };
  }
  const lot = st.lots.find((l) => l.id === order.lotId);
  if (!lot) return { nextState: save, ok: false, message: 'Nie znaleziono powiązanego pojazdu.' };
  if (transportMode === 'roro' && !lot.runAndDrive) {
    return { nextState: save, ok: false, message: 'Transport Ro-Ro wymaga statusu Run & Drive. Wybierz kontener.' };
  }

  const nextCosts = calculateCopartImportCosts({
    auctionPricePln: order.purchasePricePln,
    displacementCc: lot.displacementCc,
    fuel: lot.fuel,
    location: lot.location,
    destPort,
    transportMode,
  });

  const nextOrders = st.importOrders.map((o) =>
    o.id === orderId
      ? {
          ...o,
          destPort,
          transportMode,
          costs: nextCosts,
          estimatedDeliveryDate: addDaysISO(o.stageStartedDate, nextCosts.estimatedTotalDays),
        }
      : o
  );

  return {
    nextState: { ...save, autoCopart: { ...st, importOrders: nextOrders } },
    ok: true,
    message: `Zaktualizowano trasę: ${destPort} · ${COPART_TRANSPORT_MODES.find((m) => m.id === transportMode)?.label}.`,
  };
}

export function getImportStagePaymentAmount(order: CopartImportOrder): {
  group: 'auction_and_usa' | 'ocean' | 'customs' | 'delivery_docs' | null;
  amountPln: number;
  label: string;
} {
  if (order.stage === 'won' && !order.paidGroups.auction_and_usa) {
    return {
      group: 'auction_and_usa',
      amountPln: round2(
        order.costs.auctionPricePln +
          order.costs.auctionFeePln +
          order.costs.yardFeePln +
          order.costs.usaInlandTowPln
      ),
      label: 'Opłać pojazd + prowizję + plac + transport po USA',
    };
  }
  if (order.stage === 'to_us_port' && !order.paidGroups.ocean) {
    return {
      group: 'ocean',
      amountPln: order.costs.oceanFreightPln,
      label: `Opłać transport morski do portu ${order.destPort}`,
    };
  }
  if (order.stage === 'ocean_freight' && !order.paidGroups.customs) {
    return {
      group: 'customs',
      amountPln: round2(
        order.costs.customsBrokerPln +
          order.costs.dutyPln +
          order.costs.vatPln +
          order.costs.excisePln
      ),
      label: 'Opłać odprawę celną (agent + cło + VAT + akcyza)',
    };
  }
  if (order.stage === 'documents' && !order.paidGroups.delivery_docs) {
    return {
      group: 'delivery_docs',
      amountPln: round2(order.costs.polandDeliveryPln + order.costs.documentsAndRegPln),
      label: 'Opłać dokumenty, rejestrację i transport do domu',
    };
  }
  return { group: null, amountPln: 0, label: '' };
}

export function payCopartImportMilestone(
  save: SaveGame,
  orderId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureAutoCopartState(save);
  const order = st.importOrders.find((o) => o.id === orderId);
  if (!order) return { nextState: save, ok: false, message: 'Nie znaleziono zamówienia importowego.' };

  const due = getImportStagePaymentAmount(order);
  if (!due.group) {
    return { nextState: save, ok: false, message: 'Obecny etap nie wymaga płatności — poczekaj na postęp transportu.' };
  }

  const paid = debitBank(
    save,
    `AUTO COPART Import (${order.brand} ${order.model}): ${due.label}`,
    'AUTO COPART Logistics',
    due.amountPln
  );
  if (!paid.ok) {
    return { nextState: save, ok: false, message: paid.error || 'Brak środków na koncie.' };
  }

  let nextStage: CopartImportStageId = order.stage;
  let nextStageDate: string | null = order.nextStageDate;
  const noteParts: string[] = [`Opłacono ${formatPLN(due.amountPln)}.`];

  if (due.group === 'auction_and_usa') {
    nextStage = 'paid';
    nextStageDate = addDaysISO(save.currentDate, 2);
    noteParts.push('Uruchomiono zlecenie odbioru pojazdu z placu USA.');
  } else if (due.group === 'ocean') {
    nextStage = 'ocean_freight';
    nextStageDate = addDaysISO(save.currentDate, Math.max(14, order.costs.estimatedTotalDays - 14));
    noteParts.push(`Pojazd załadowany na statek do portu ${order.destPort}.`);
  } else if (due.group === 'customs') {
    nextStage = 'customs';
    nextStageDate = addDaysISO(save.currentDate, 3);
    noteParts.push('Rozpoczęto odprawę celną i rozliczenie podatków.');
  } else if (due.group === 'delivery_docs') {
    nextStage = 'to_poland';
    nextStageDate = addDaysISO(save.currentDate, 3);
    noteParts.push('Zlecono transport lawetą pod Twój adres w Polsce.');
  }

  const stageObj = COPART_IMPORT_STAGES.find((s) => s.id === nextStage)!;
  const nextOrders = st.importOrders.map((o) =>
    o.id === orderId
      ? {
          ...o,
          stage: nextStage,
          stageStartedDate: save.currentDate,
          nextStageDate,
          paidGroups: { ...o.paidGroups, [due.group!]: true },
          history: [
            {
              date: save.currentDate,
              stage: nextStage,
              label: stageObj.label,
              note: noteParts.join(' '),
            },
            ...o.history,
          ],
        }
      : o
  );

  const nextPurchases = st.purchaseHistory.map((p) =>
    p.lotId === order.lotId
      ? {
          ...p,
          totalPaidPln: round2(p.totalPaidPln + due.amountPln),
          statusLabel: stageObj.label,
        }
      : p
  );

  return {
    nextState: {
      ...paid.nextState,
      autoCopart: {
        ...st,
        importOrders: nextOrders,
        purchaseHistory: nextPurchases,
      },
    },
    ok: true,
    message: `Płatność przyjęta (${formatPLN(due.amountPln)}). Status: ${stageObj.label}.`,
  };
}

export function completeCopartVehiclePickup(
  save: SaveGame,
  orderId: string
): { nextState: SaveGame; ok: boolean; message: string } {
  const st = ensureAutoCopartState(save);
  const order = st.importOrders.find((o) => o.id === orderId);
  if (!order) return { nextState: save, ok: false, message: 'Nie znaleziono zamówienia.' };
  if (order.stage !== 'ready_pickup') {
    return { nextState: save, ok: false, message: 'Pojazd nie jest jeszcze gotowy do odbioru.' };
  }
  if (order.delivered) {
    return { nextState: save, ok: false, message: 'Pojazd został już odebrany do garażu.' };
  }

  // IMPORTANT: Preserves ALL exact damages, SRS status, faults, techPct — ZERO auto repair!
  const nextOwnedCars = (save.ownedCars || []).map((car) =>
    car.id === order.ownedCarId && car.copartImport
      ? {
          ...car,
          copartImport: { ...car.copartImport, status: 'delivered' as const },
        }
      : car
  );

  const nextOrders = st.importOrders.map((o) =>
    o.id === orderId
      ? {
          ...o,
          delivered: true,
          history: [
            {
              date: save.currentDate,
              stage: 'ready_pickup' as const,
              label: 'Odebrano do garażu',
              note: 'Pojazd dostarczony z zachowaniem pełnego stanu technicznego i wszystkich uszkodzeń.',
            },
            ...o.history,
          ],
        }
      : o
  );

  const nextPurchases = st.purchaseHistory.map((p) =>
    p.lotId === order.lotId ? { ...p, statusLabel: 'Dostarczono do garażu' } : p
  );

  let next: SaveGame = {
    ...save,
    ownedCars: nextOwnedCars,
    selectedCarId: order.ownedCarId,
    autoCopart: {
      ...st,
      importOrders: nextOrders,
      purchaseHistory: nextPurchases,
    },
  };

  next = pushEvent(next, {
    date: save.currentDate,
    title: `AUTO COPART: Odebrano ${order.brand} ${order.model}`,
    description: `Pojazd z USA (Lot #${order.lotNumber}) trafił do garażu. Wszystkie uszkodzenia zostały zachowane — napraw go w warsztacie lub garażu.`,
    tone: 'positive',
  });

  return {
    nextState: next,
    ok: true,
    message: `${order.brand} ${order.model} (${order.year}) trafił do Twojego garażu! Uszkodzenia nie zostały automatycznie naprawione — możesz naprawić auto w warsztacie.`,
  };
}

/**
 * Called automatically from advanceDays() in engine.ts as game days progress.
 */
export function processAutoCopartImportsForDate(
  state: SaveGame,
  nextDate: string
): { nextState: SaveGame; highlights: string[] } {
  const st = state.autoCopart;
  if (!st || !st.importOrders.length) return { nextState: state, highlights: [] };

  let changed = false;
  const highlights: string[] = [];

  const nextOrders = st.importOrders.map((order) => {
    if (order.delivered || !order.nextStageDate || nextDate < order.nextStageDate) {
      return order;
    }

    let nextStage: CopartImportStageId = order.stage;
    let nextDueDate: string | null = null;
    let note = '';

    if (order.stage === 'paid') {
      nextStage = 'yard_pickup';
      nextDueDate = addDaysISO(nextDate, 3);
      note = `Laweta odebrała pojazd z placu ${order.locationLabel}.`;
    } else if (order.stage === 'yard_pickup') {
      nextStage = 'to_us_port';
      nextDueDate = null; // Gated by ocean freight payment!
      note = `Pojazd dotarł do portu ${order.exportPort}. Opłać transport morski, aby wypłynął do ${order.destPort}.`;
    } else if (order.stage === 'ocean_freight') {
      nextStage = 'customs';
      nextDueDate = addDaysISO(nextDate, 2);
      note = `Kontener / statek dopłynął do portu ${order.destPort}. Oczekuje na odprawę celną.`;
    } else if (order.stage === 'customs') {
      nextStage = 'documents';
      nextDueDate = null; // Gated by Poland delivery + documents payment!
      note = 'Odprawa celna zakończona. Opłać dokumenty i transport pod adres w Polsce.';
    } else if (order.stage === 'to_poland') {
      nextStage = 'ready_pickup';
      nextDueDate = null;
      note = 'Pojazd jest na miejscu! Kliknij „Odbierz pojazd”, aby przenieść go do garażu.';
    } else {
      return order;
    }

    changed = true;
    const stageLabel = COPART_IMPORT_STAGES.find((s) => s.id === nextStage)?.label || nextStage;
    highlights.push(`AUTO COPART (${order.brand} ${order.model}): ${stageLabel}.`);

    return {
      ...order,
      stage: nextStage,
      stageStartedDate: nextDate,
      nextStageDate: nextDueDate,
      history: [{ date: nextDate, stage: nextStage, label: stageLabel, note }, ...order.history],
    };
  });

  if (!changed) return { nextState: state, highlights: [] };

  return {
    nextState: {
      ...state,
      autoCopart: { ...st, importOrders: nextOrders },
    },
    highlights,
  };
}
