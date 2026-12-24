import {
  calculateMonthlyAcPremium,
  type CarConfiguration,
  type OwnedCar,
} from './cars';
import { ensureCarKeyProfile } from './carKeys';
import { addMonthsISO, formatPLN, getExactAge } from './catalog';
import { applyHappinessDelta } from './happiness';
import { getPropertyById } from './realEstate';
import type {
  BankTransaction,
  LifeEventItem,
  SaveGame,
} from './types';
import {
  AUCTION_200_CATALOG,
  type AuctionCatalogVehicleDef,
  type AuctionCategoryId,
} from './usedAuction200Catalog';
import type {
  AccidentHistoryType,
  FuelType,
  VehicleConditionGrade,
  VehicleOriginType,
} from './usedCars';

export type AuctionDamageType =
  | 'Brak uszkodzeń'
  | 'Uderzenie przód'
  | 'Uderzenie tył'
  | 'Uderzenie bok lewy'
  | 'Uderzenie bok prawy'
  | 'Uszkodzony dach'
  | 'Zalanie'
  | 'Pożar'
  | 'Uszkodzenie mechaniczne'
  | 'Uszkodzenie zawieszenia'
  | 'Kradzież i odzyskanie'
  | 'Wandalizm';

export const ALL_AUCTION_DAMAGE_TYPES: AuctionDamageType[] = [
  'Brak uszkodzeń',
  'Uderzenie przód',
  'Uderzenie tył',
  'Uderzenie bok lewy',
  'Uderzenie bok prawy',
  'Uszkodzony dach',
  'Zalanie',
  'Pożar',
  'Uszkodzenie mechaniczne',
  'Uszkodzenie zawieszenia',
  'Kradzież i odzyskanie',
  'Wandalizm',
];

export type AirbagStatus = 'sprawna' | 'wystrzelona' | 'brak';
export type MultiAirbagStatus = 'sprawne' | 'wystrzelone' | 'brak';
export type SeatbeltStatus = 'sprawne' | 'zablokowane';
export type PretensionerStatus = 'sprawne' | 'aktywowane';
export type BodyStructureStatus = 'bez uszkodzeń' | 'naprawiana' | 'naruszona';
export type EngineAuctionStatus = 'sprawny' | 'uszkodzony' | 'nie odpala';
export type GearboxAuctionStatus = 'sprawna' | 'uszkodzona';
export type SuspensionAuctionStatus = 'sprawne' | 'uszkodzone';

export interface AuctionSafetyReport {
  driverAirbag: AirbagStatus;
  passengerAirbag: AirbagStatus;
  sideAirbags: MultiAirbagStatus;
  curtainAirbags: MultiAirbagStatus;
  seatbelts: SeatbeltStatus;
  beltPretensioners: PretensionerStatus;
  bodyStructure: BodyStructureStatus;
  engine: EngineAuctionStatus;
  gearbox: GearboxAuctionStatus;
  suspension: SuspensionAuctionStatus;
}

export type AuctionOriginCountry =
  | 'Polska'
  | 'Niemcy'
  | 'Francja'
  | 'Belgia'
  | 'Holandia'
  | 'USA'
  | 'Szwajcaria'
  | 'Włochy'
  | 'Japonia'
  | 'Szwecja';

export const ALL_AUCTION_ORIGIN_COUNTRIES: AuctionOriginCountry[] = [
  'Polska',
  'Niemcy',
  'Francja',
  'Belgia',
  'Holandia',
  'USA',
  'Szwajcaria',
  'Włochy',
  'Japonia',
  'Szwecja',
];

export type AuctionStatus =
  | 'active'
  | 'ending_soon'
  | 'ended_reserve_not_met'
  | 'won'
  | 'sold_buy_now';

export interface AuctionBidEntry {
  id: string;
  bidderName: string;
  isPlayer: boolean;
  amountPln: number;
  dateLabel: string;
}

export interface AuctionLotItem {
  id: string;
  num: number;
  catalogId: string;
  category: AuctionCategoryId;
  brand: string;
  model: string;
  variantsLabel: string;
  selectedVariant: string;
  equipmentTrim: string;
  productionDate: string; // MM/YYYY
  productionMonth: number;
  productionYear: number;
  firstRegistrationDate: string; // DD.MM.YYYY
  pricePln: number; // Base / Buy Now reference price
  buyNowPricePln: number;
  startingBidPln: number;
  currentBidPln: number;
  reservePricePln: number;
  minBidIncrementPln: number;
  canBid: boolean;
  canBuyNow: boolean;
  mileageKm: number;
  displacementCc: number;
  hp: number;
  fuelType: FuelType;
  gearbox: string;
  drive: 'FWD' | 'RWD' | 'AWD';
  bodyType: CarConfiguration['bodyType'];
  paintName: string;
  paintHex: string;
  photoUrl?: string;
  originCountry: AuctionOriginCountry;
  vin: string; // Guaranteed 17 chars
  plateNumber: string;
  ownersCount: number;
  keysCount: number;
  keysNote: string;
  documentsStatus: 'Komplet dokumentów' | 'Brak karty pojazdu' | 'Dowód rejestracyjny zatrzymany' | 'Dokumenty importowe (do akcyzy)' | 'Tytuł własności Salvage';
  serviceHistory: string;
  technicalCondition: VehicleConditionGrade;
  visualCondition: VehicleConditionGrade;
  damages: AuctionDamageType[];
  damageDescription: string;
  safety: AuctionSafetyReport;
  estimatedRepairCostPln: number;
  status: AuctionStatus;
  endsInLabel: string;
  bids: AuctionBidEntry[];
  watched: boolean;
  wonPricePln?: number;
  purchasedDate?: string;
}

export interface UsedAuctions200State {
  rotationSeed: string;
  generatedDate: string;
  lots: AuctionLotItem[];
}

const PAINT_PALETTE: Array<{ name: string; hex: string }> = [
  { name: 'Czarny metalik', hex: '#18181b' },
  { name: 'Srebrny metalik', hex: '#cbd5e1' },
  { name: 'Biały perłowy', hex: '#f8fafc' },
  { name: 'Szary grafitowy', hex: '#475569' },
  { name: 'Niebieski metalik', hex: '#1d4ed8' },
  { name: 'Czerwony wyścigowy', hex: '#dc2626' },
  { name: 'Zielony butelkowy', hex: '#14532d' },
  { name: 'Granatowy', hex: '#1e3a8a' },
  { name: 'Żółty sportowy', hex: '#eab308' },
  { name: 'Bordowy metalik', hex: '#7f1d1d' },
];

const BIDDER_ALIASES = [
  'Marek_Gdańsk',
  'Kuba_Turbo94',
  'AutoHandel_PL',
  'Piotr_Warszawa',
  'DriftKing_Kraków',
  'ClassicImport_DE',
  'SilesiaMotors',
  'Tomek_Poznań',
  'Michał_Łódź',
  'VIP_Garage_Wrocław',
  'Bartek_Szczecin',
  'Rafał_JDM',
];

const SERVICE_HISTORIES_CLEAN = [
  'Pełna książka serwisowa ASO, wszystkie przeglądy udokumentowane wpisami i fakturami.',
  'Regularny serwis olejowy co 10 tys. km, świeży rozrząd i hamulce z rachunkami.',
  'Raport CEPIK / CarVertical bez rozbieżności przebiegu, ostatni przegląd 4 tys. km temu.',
  'Komplet faktur z niezależnego serwisu specjalistycznego, auto zadbane i garażowane.',
];

const SERVICE_HISTORIES_MIXED = [
  'Częściowa historia serwisowa (ostatni wpis 3 lata temu), brak wpisów po szkodzie.',
  'Wydruk z zagranicznego przeglądu technicznego, brak papierowej książki serwisowej.',
  'Historia przerwana po szkodzie ubezpieczeniowej, dokumentacja zdjęciowa z aukcji.',
  'Podstawowa historia przeglądów okresowych, zalecany pełny pakiet startowy po zakupie.',
];

const VIN_CHARS = '0123456789ABCDEFGHJKLMNPRSTUVWXYZ'; // Excludes I, O, Q per ISO 3779

function hashStr(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function makeUid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function roundTo100(n: number): number {
  return Math.max(500, Math.round(n / 100) * 100);
}

function getVinYearChar(year: number): string {
  const map: Record<number, string> = {
    1986: 'G', 1987: 'H', 1988: 'J', 1989: 'K', 1990: 'L', 1991: 'M', 1992: 'N', 1993: 'P',
    1994: 'R', 1995: 'S', 1996: 'T', 1997: 'V', 1998: 'W', 1999: 'X', 2000: 'Y',
    2001: '1', 2002: '2', 2003: '3', 2004: '4', 2005: '5', 2006: '6', 2007: '7', 2008: '8', 2009: '9',
    2010: 'A', 2011: 'B', 2012: 'C', 2013: 'D', 2014: 'E', 2015: 'F', 2016: 'G', 2017: 'H',
    2018: 'J', 2019: 'K', 2020: 'L', 2021: 'M', 2022: 'N', 2023: 'P', 2024: 'R', 2025: 'S', 2026: 'T',
  };
  return map[year] ?? 'A';
}

function generateVin17(wmi: string, year: number, seed: number): string {
  const prefix = (wmi.replace(/[^A-Z0-9]/gi, '').toUpperCase() + 'ZZZ').slice(0, 3);
  let vds = '';
  let s = seed;
  for (let i = 0; i < 5; i += 1) {
    s = hashStr(`${s}:vds:${i}`);
    vds += VIN_CHARS[s % VIN_CHARS.length];
  }
  const checkDigit = VIN_CHARS[seed % 10]; // 0-9
  const yearChar = getVinYearChar(year);
  const plantChar = VIN_CHARS[(seed >>> 3) % VIN_CHARS.length];
  const serial = String(100000 + (seed % 899999)).slice(0, 6);
  return `${prefix}${vds}${checkDigit}${yearChar}${plantChar}${serial}`.slice(0, 17);
}

function generatePlateForCountry(country: AuctionOriginCountry, seed: number): string {
  const letters = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  const l = (off: number) => letters[(seed >>> (off % 17)) % letters.length];
  const num = (digits: number, off = 0) => {
    const mod = Math.pow(10, digits);
    return String(((seed + off * 7919) % (mod - Math.pow(10, digits - 1))) + Math.pow(10, digits - 1)).slice(0, digits);
  };
  switch (country) {
    case 'Polska': {
      const prefixes = ['WX', 'KR', 'GD', 'PO', 'DW', 'SK', 'LU', 'EL', 'ZS', 'BI', 'CT', 'OP'];
      return `${prefixes[seed % prefixes.length]} ${num(5, 1)}`;
    }
    case 'Niemcy': {
      const cities = ['M', 'B', 'S', 'HH', 'K', 'F', 'N', 'WOB'];
      return `${cities[seed % cities.length]}-${l(2)}${l(5)} ${num(3, 2)}`;
    }
    case 'Francja':
      return `${l(1)}${l(4)}-${num(3, 3)}-${l(7)}${l(9)}`;
    case 'Belgia':
      return `1-${l(2)}${l(5)}${l(8)}-${num(3, 4)}`;
    case 'Holandia':
      return `${l(1)}${l(3)}-${num(3, 5)}-${l(6)}`;
    case 'USA': {
      const states = ['CA', 'FL', 'TX', 'NY', 'IL', 'NV'];
      return `${states[seed % states.length]} ${num(1, 6)}${l(2)}${l(5)}${l(8)}${num(3, 7)}`;
    }
    case 'Szwajcaria': {
      const cantons = ['ZH', 'GE', 'BE', 'VD', 'BS', 'TI', 'LU'];
      return `${cantons[seed % cantons.length]} ${num(5, 8)}`;
    }
    case 'Włochy':
      return `${l(1)}${l(4)} ${num(3, 9)}${l(7)}${l(9)}`;
    case 'Japonia':
      return `JP-${num(2, 1)}-${num(4, 3)}`;
    case 'Szwecja':
      return `${l(1)}${l(4)}${l(7)} ${num(3, 10)}`;
    default:
      return `EU ${num(5, 1)}`;
  }
}

function mapOriginToVehicleOrigin(country: AuctionOriginCountry): VehicleOriginType {
  switch (country) {
    case 'Polska':
      return 'Polska (salon PL)';
    case 'Niemcy':
      return 'Import — Niemcy';
    case 'Francja':
      return 'Import — Francja';
    case 'Belgia':
      return 'Import — Belgia';
    case 'Holandia':
      return 'Import — Holandia';
    case 'Szwajcaria':
      return 'Import — Szwajcaria';
    case 'Włochy':
      return 'Import — Włochy';
    default:
      return 'Import — Niemcy';
  }
}

function pickOriginCountry(v: AuctionCatalogVehicleDef, seed: number): AuctionOriginCountry {
  const r = seed % 100;
  if (v.brand === 'Chevrolet' || v.brand === 'Dodge' || (v.brand === 'Ford' && v.model === 'Mustang')) {
    if (r < 55) return 'USA';
    if (r < 80) return 'Niemcy';
    return 'Polska';
  }
  if (['Toyota', 'Honda', 'Mazda', 'Nissan', 'Mitsubishi', 'Subaru', 'Lexus', 'Suzuki'].includes(v.brand)) {
    if (r < 28) return 'Japonia';
    if (r < 52) return 'Niemcy';
    if (r < 72) return 'Polska';
    if (r < 86) return 'Szwajcaria';
    return 'Holandia';
  }
  if (['Volvo', 'Saab'].includes(v.brand)) {
    if (r < 32) return 'Szwecja';
    if (r < 62) return 'Niemcy';
    if (r < 80) return 'Polska';
    return 'Belgia';
  }
  if (['Fiat', 'Abarth', 'Alfa Romeo'].includes(v.brand)) {
    if (r < 35) return 'Włochy';
    if (r < 65) return 'Polska';
    if (r < 85) return 'Niemcy';
    return 'Szwajcaria';
  }
  if (['Renault', 'Peugeot', 'Citroën'].includes(v.brand)) {
    if (r < 35) return 'Francja';
    if (r < 60) return 'Polska';
    if (r < 78) return 'Belgia';
    return 'Niemcy';
  }
  if (r < 24) return 'Polska';
  if (r < 52) return 'Niemcy';
  if (r < 66) return 'Szwajcaria';
  if (r < 76) return 'Belgia';
  if (r < 85) return 'Holandia';
  if (r < 92) return 'USA';
  return 'Francja';
}

function buildDamagesAndSafety(
  v: AuctionCatalogVehicleDef,
  origin: AuctionOriginCountry,
  seed: number
): {
  damages: AuctionDamageType[];
  damageDescription: string;
  safety: AuctionSafetyReport;
  techGrade: VehicleConditionGrade;
  visGrade: VehicleConditionGrade;
  repairCostPln: number;
  docsStatus: AuctionLotItem['documentsStatus'];
  priceFactor: number;
} {
  const isVeryOld = v.productionYear <= 1998;
  const roll = seed % 100;

  const baseSafety: AuctionSafetyReport = {
    driverAirbag: isVeryOld && v.productionYear <= 1992 ? 'brak' : 'sprawna',
    passengerAirbag: isVeryOld && v.productionYear <= 1994 ? 'brak' : 'sprawna',
    sideAirbags: v.productionYear < 2000 ? 'brak' : 'sprawne',
    curtainAirbags: v.productionYear < 2003 ? 'brak' : 'sprawne',
    seatbelts: 'sprawne',
    beltPretensioners: 'sprawne',
    bodyStructure: 'bez uszkodzeń',
    engine: 'sprawny',
    gearbox: 'sprawna',
    suspension: 'sprawne',
  };

  // ~48% clean no-damage lots, ~52% realistic auction damage combinations
  if (roll < 48) {
    const cleanDocs: AuctionLotItem['documentsStatus'] =
      origin === 'Polska' ? 'Komplet dokumentów' : roll < 38 ? 'Komplet dokumentów' : 'Dokumenty importowe (do akcyzy)';
    const repairedPast = roll % 11 === 0;
    if (repairedPast) baseSafety.bodyStructure = 'naprawiana';
    return {
      damages: ['Brak uszkodzeń'],
      damageDescription: repairedPast
        ? 'Brak bieżących uszkodzeń aukcyjnych. W historii pojazdu widoczna wcześniejsza drobna naprawa lakiernicza.'
        : 'Pojazd bez uszkodzeń aukcyjnych. Gotowy do jazdy, wszystkie poduszki i układy sprawne.',
      safety: baseSafety,
      techGrade: v.mileageKm < 90000 ? 'Idealny' : v.mileageKm < 170000 ? 'Bardzo dobry' : 'Dobry',
      visGrade: v.productionYear >= 2018 ? 'Bardzo dobry' : repairedPast ? 'Dobry' : 'Dobry',
      repairCostPln: 0,
      docsStatus: cleanDocs,
      priceFactor: 1.0,
    };
  }

  const damagePool: AuctionDamageType[] = [
    'Uderzenie przód',
    'Uderzenie tył',
    'Uderzenie bok lewy',
    'Uderzenie bok prawy',
    'Uszkodzony dach',
    'Zalanie',
    'Pożar',
    'Uszkodzenie mechaniczne',
    'Uszkodzenie zawieszenia',
    'Kradzież i odzyskanie',
    'Wandalizm',
  ];

  const primary = damagePool[(seed >>> 4) % damagePool.length];
  const damages: AuctionDamageType[] = [primary];

  // 30% chance of a realistic secondary damage
  if ((seed >>> 9) % 10 < 3) {
    if (primary === 'Uderzenie przód') damages.push('Uszkodzenie zawieszenia');
    else if (primary === 'Uderzenie bok lewy' || primary === 'Uderzenie bok prawy') {
      damages.push('Uszkodzenie zawieszenia');
    } else if (primary === 'Uszkodzony dach') {
      damages.push('Wandalizm');
    } else if (primary === 'Zalanie') {
      damages.push('Uszkodzenie mechaniczne');
    } else if (primary === 'Kradzież i odzyskanie') {
      damages.push('Wandalizm');
    }
  }

  let repairPct = 0.14;
  let priceFactor = 0.82;
  let techGrade: VehicleConditionGrade = 'Przeciętny';
  let visGrade: VehicleConditionGrade = 'Słaby';
  let docsStatus: AuctionLotItem['documentsStatus'] =
    origin === 'USA' ? 'Tytuł własności Salvage' : 'Komplet dokumentów';
  const descParts: string[] = [];
  const isSevereTech = (g: VehicleConditionGrade) => g === 'Bardzo zły' || g === 'Złom';

  for (const dmg of damages) {
    switch (dmg) {
      case 'Uderzenie przód':
        baseSafety.bodyStructure = (seed & 1) === 0 ? 'naruszona' : 'naprawiana';
        if (baseSafety.driverAirbag === 'sprawna') baseSafety.driverAirbag = 'wystrzelona';
        if (baseSafety.passengerAirbag === 'sprawna' && (seed % 3 !== 0)) baseSafety.passengerAirbag = 'wystrzelona';
        baseSafety.beltPretensioners = 'aktywowane';
        baseSafety.seatbelts = (seed % 2 === 0) ? 'zablokowane' : 'sprawne';
        if (seed % 3 === 0) baseSafety.engine = 'uszkodzony';
        repairPct += 0.19;
        priceFactor = Math.min(priceFactor, 0.68);
        techGrade = baseSafety.engine === 'uszkodzony' ? 'Słaby' : 'Przeciętny';
        visGrade = 'Bardzo zły';
        descParts.push('Uszkodzony pas przedni, zderzak, reflektory i maska. Wymagana weryfikacja chłodnic oraz geometrii.');
        break;
      case 'Uderzenie tył':
        baseSafety.bodyStructure = (seed % 3 === 0) ? 'naruszona' : 'naprawiana';
        repairPct += 0.12;
        priceFactor = Math.min(priceFactor, 0.78);
        visGrade = 'Słaby';
        techGrade = 'Dobry';
        descParts.push('Uszkodzona tylna klapa/zderzak oraz pas tylny. Napęd i silnik sprawne.');
        break;
      case 'Uderzenie bok lewy':
      case 'Uderzenie bok prawy':
        if (baseSafety.sideAirbags === 'sprawne') baseSafety.sideAirbags = 'wystrzelone';
        if (baseSafety.curtainAirbags === 'sprawne' && seed % 2 === 0) baseSafety.curtainAirbags = 'wystrzelone';
        baseSafety.beltPretensioners = 'aktywowane';
        baseSafety.bodyStructure = (seed % 2 === 0) ? 'naruszona' : 'naprawiana';
        repairPct += 0.15;
        priceFactor = Math.min(priceFactor, 0.73);
        visGrade = 'Słaby';
        descParts.push(`Szkoda boczna (${dmg.toLowerCase()}): wgniecione drzwi, próg lub błotnik.`);
        break;
      case 'Uszkodzony dach':
        baseSafety.bodyStructure = 'naruszona';
        if (baseSafety.curtainAirbags === 'sprawne') baseSafety.curtainAirbags = 'wystrzelone';
        if (baseSafety.sideAirbags === 'sprawne') baseSafety.sideAirbags = 'wystrzelone';
        baseSafety.seatbelts = 'zablokowane';
        baseSafety.beltPretensioners = 'aktywowane';
        repairPct += 0.24;
        priceFactor = Math.min(priceFactor, 0.56);
        visGrade = 'Złom';
        techGrade = 'Słaby';
        docsStatus = origin === 'USA' ? 'Tytuł własności Salvage' : 'Dowód rejestracyjny zatrzymany';
        descParts.push('Wgniecenie poszycia dachu i słupków — wysoki koszt naprawy blacharskiej.');
        break;
      case 'Zalanie':
        baseSafety.engine = seed % 2 === 0 ? 'nie odpala' : 'uszkodzony';
        baseSafety.gearbox = seed % 3 === 0 ? 'uszkodzona' : 'sprawna';
        repairPct += 0.28;
        priceFactor = Math.min(priceFactor, 0.52);
        techGrade = 'Bardzo zły';
        visGrade = 'Słaby';
        docsStatus = origin === 'USA' ? 'Tytuł własności Salvage' : 'Dokumenty importowe (do akcyzy)';
        descParts.push('Ślady wody we wnętrzu i instalacji elektrycznej. Wymagane pełne osuszenie i diagnostyka sterowników.');
        break;
      case 'Pożar':
        baseSafety.engine = 'nie odpala';
        baseSafety.gearbox = 'uszkodzona';
        baseSafety.bodyStructure = 'naruszona';
        repairPct += 0.35;
        priceFactor = Math.min(priceFactor, 0.42);
        techGrade = 'Złom';
        visGrade = 'Złom';
        docsStatus = 'Dowód rejestracyjny zatrzymany';
        descParts.push('Nadpalona komora silnika lub fragment wnętrza. Pojazd przeznaczony do gruntownej odbudowy.');
        break;
      case 'Uszkodzenie mechaniczne':
        baseSafety.engine = seed % 3 === 0 ? 'nie odpala' : 'uszkodzony';
        if (seed % 2 === 0) baseSafety.gearbox = 'uszkodzona';
        repairPct += 0.16;
        priceFactor = Math.min(priceFactor, 0.72);
        techGrade = baseSafety.engine === 'nie odpala' ? 'Bardzo zły' : 'Słaby';
        visGrade = 'Dobry';
        descParts.push('Usterka układu napędowego (silnik lub skrzynia wymaga naprawy/remontu).');
        break;
      case 'Uszkodzenie zawieszenia':
        baseSafety.suspension = 'uszkodzone';
        repairPct += 0.08;
        priceFactor = Math.min(priceFactor, 0.84);
        techGrade = isSevereTech(techGrade) ? techGrade : 'Przeciętny';
        descParts.push('Uszkodzone wahacze, amortyzator lub zwrotnica — auto wymaga lawety przed naprawą geometrii.');
        break;
      case 'Kradzież i odzyskanie':
        docsStatus = seed % 2 === 0 ? 'Brak karty pojazdu' : 'Komplet dokumentów';
        repairPct += 0.09;
        priceFactor = Math.min(priceFactor, 0.79);
        visGrade = 'Przeciętny';
        descParts.push('Pojazd odzyskany po kradzieży (brak części wyposażenia, ewentualne uszkodzenie stacyjki/zamka).');
        break;
      case 'Wandalizm':
        repairPct += 0.07;
        priceFactor = Math.min(priceFactor, 0.85);
        visGrade = 'Słaby';
        techGrade = isSevereTech(techGrade) ? techGrade : 'Dobry';
        descParts.push('Zarysowany lakier, zbita szyba lub drobne uszkodzenia tapicerki spowodowane wandalizmem.');
        break;
      default:
        break;
    }
  }

  const repairCostPln = roundTo100(Math.min(v.pricePln * 0.65, v.pricePln * repairPct));
  return {
    damages,
    damageDescription: descParts.join(' '),
    safety: baseSafety,
    techGrade,
    visGrade,
    repairCostPln,
    docsStatus,
    priceFactor,
  };
}

function generateFirstRegDate(prodMonth: number, prodYear: number, seed: number): string {
  let m = prodMonth + (seed % 4);
  let y = prodYear;
  if (m > 12) {
    m -= 12;
    y += 1;
  }
  const d = 1 + (seed % 26);
  return `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
}

function buildAuctionLot(
  def: AuctionCatalogVehicleDef,
  rotationSeed: string,
  currentDate: string
): AuctionLotItem {
  const seed = hashStr(`${def.id}:${rotationSeed}`);
  const originCountry = pickOriginCountry(def, seed);
  const paint = PAINT_PALETTE[(seed >>> 3) % PAINT_PALETTE.length];
  const selectedVariant = def.variants[(seed >>> 5) % def.variants.length] ?? def.variants[0];
  const vin = generateVin17(def.wmi, def.productionYear, seed);
  const plateNumber = generatePlateForCountry(originCountry, seed);

  const dmgInfo = buildDamagesAndSafety(def, originCountry, seed >>> 2);
  const isClean = dmgInfo.damages.length === 1 && dmgInfo.damages[0] === 'Brak uszkodzeń';

  const buyNowPricePln = roundTo100(def.pricePln * dmgInfo.priceFactor);
  const startingBidPln = roundTo100(buyNowPricePln * (0.58 + ((seed % 14) / 100)));
  const reservePricePln = roundTo100(buyNowPricePln * (0.86 + ((seed % 8) / 100)));
  const minBidIncrementPln =
    buyNowPricePln >= 500000 ? 5000 : buyNowPricePln >= 150000 ? 2500 : buyNowPricePln >= 40000 ? 1000 : 500;

  const hasInitialBids = (seed % 5) !== 0;
  const bids: AuctionBidEntry[] = [];
  let currentBidPln = startingBidPln;

  if (hasInitialBids) {
    const count = 1 + (seed % 3);
    for (let i = 0; i < count; i += 1) {
      const inc = minBidIncrementPln * (1 + ((seed + i) % 2));
      currentBidPln = Math.min(reservePricePln - (i === count - 1 && seed % 2 === 0 ? 0 : minBidIncrementPln), currentBidPln + inc);
      if (currentBidPln < startingBidPln) currentBidPln = startingBidPln;
      bids.push({
        id: `bid_init_${def.num}_${i}`,
        bidderName: BIDDER_ALIASES[(seed + i * 3) % BIDDER_ALIASES.length],
        isPlayer: false,
        amountPln: currentBidPln,
        dateLabel: currentDate,
      });
    }
    bids.reverse(); // newest first
  }

  const ownersCount =
    def.productionYear >= 2022 ? 1 : def.productionYear >= 2015 ? 1 + (seed % 3) : 2 + (seed % 4);
  const keysCount = isClean ? ((seed % 4) === 0 ? 1 : 2) : (seed % 3) === 0 ? 1 : 2;
  const keysNote =
    keysCount === 2
      ? '2 oryginalne kluczyki / piloty'
      : '1 kluczyk (brak zapasowego)';

  const serviceHistory = isClean
    ? SERVICE_HISTORIES_CLEAN[seed % SERVICE_HISTORIES_CLEAN.length]
    : SERVICE_HISTORIES_MIXED[seed % SERVICE_HISTORIES_MIXED.length];

  const endingSoon = (seed % 7) === 0;
  const hoursLeft = endingSoon ? 1 + (seed % 5) : 12 + (seed % 96);
  const endsInLabel = hoursLeft < 24 ? `${hoursLeft} godz.` : `${Math.floor(hoursLeft / 24)} dni ${hoursLeft % 24} godz.`;

  const equipmentTrim = `${def.brand} ${def.model} ${selectedVariant}`;

  return {
    id: `lot_${def.num}_${seed.toString(36).slice(0, 5)}`,
    num: def.num,
    catalogId: def.id,
    category: def.category,
    brand: def.brand,
    model: def.model,
    variantsLabel: def.variantsLabel,
    selectedVariant,
    equipmentTrim,
    productionDate: def.productionDate,
    productionMonth: def.productionMonth,
    productionYear: def.productionYear,
    firstRegistrationDate: generateFirstRegDate(def.productionMonth, def.productionYear, seed),
    pricePln: def.pricePln,
    buyNowPricePln,
    startingBidPln,
    currentBidPln,
    reservePricePln,
    minBidIncrementPln,
    canBid: true,
    canBuyNow: (seed % 10) !== 9, // 90% allow instant Buy Now, 10% auction-only
    mileageKm: def.mileageKm,
    displacementCc: def.defaultDisplacementCc,
    hp: def.defaultHp,
    fuelType: def.defaultFuel,
    gearbox: def.defaultGearbox,
    drive: def.defaultDrive,
    bodyType: def.bodyType,
    paintName: paint.name,
    paintHex: paint.hex,
    photoUrl: def.photoUrl,
    originCountry,
    vin,
    plateNumber,
    ownersCount,
    keysCount,
    keysNote,
    documentsStatus: dmgInfo.docsStatus,
    serviceHistory,
    technicalCondition: dmgInfo.techGrade,
    visualCondition: dmgInfo.visGrade,
    damages: dmgInfo.damages,
    damageDescription: dmgInfo.damageDescription,
    safety: dmgInfo.safety,
    estimatedRepairCostPln: dmgInfo.repairCostPln,
    status: endingSoon ? 'ending_soon' : 'active',
    endsInLabel,
    bids,
    watched: false,
  };
}

export function generateUsedAuctions200State(
  currentDate: string,
  rotationSeed = 'v1'
): UsedAuctions200State {
  const lots = AUCTION_200_CATALOG.map((def) => buildAuctionLot(def, rotationSeed, currentDate));
  return {
    rotationSeed,
    generatedDate: currentDate,
    lots,
  };
}

export function ensureUsedAuctions200State(save: SaveGame): UsedAuctions200State {
  if (
    save.usedAuctions200 &&
    Array.isArray(save.usedAuctions200.lots) &&
    save.usedAuctions200.lots.length === AUCTION_200_CATALOG.length
  ) {
    return save.usedAuctions200;
  }
  return generateUsedAuctions200State(save.currentDate || '2026-09-01', 'v1');
}

export function refreshAuctions200Market(save: SaveGame): { nextState: SaveGame; message: string } {
  const nextSeed = `rot_${Date.now().toString(36)}`;
  const nextAuctions = generateUsedAuctions200State(save.currentDate || '2026-09-01', nextSeed);
  return {
    nextState: {
      ...save,
      usedAuctions200: nextAuctions,
    },
    message: 'Odświeżono bazę 200 używanych pojazdów — nowe numery VIN, tablice, uszkodzenia i licytacje!',
  };
}

export function toggleAuctionWatchlist(save: SaveGame, lotId: string): SaveGame {
  const state = ensureUsedAuctions200State(save);
  return {
    ...save,
    usedAuctions200: {
      ...state,
      lots: state.lots.map((l) => (l.id === lotId ? { ...l, watched: !l.watched } : l)),
    },
  };
}

function checkGarageSpace(state: SaveGame): { ok: boolean; error?: string } {
  const re = state.realEstate;
  const prop = getPropertyById(re?.propertyId);
  const cap = Math.max(1, prop.garageSlots + Math.max(0, re?.extraGarageSlots || 0));
  const activeCount = (state.ownedCars || []).filter(
    (c) => !c.confiscatedByPolice && !c.motoSpec
  ).length;
  if (activeCount >= cap) {
    return {
      ok: false,
      error: `Brak wolnych miejsc w garażu (${activeCount}/${cap} dla „${prop.shortName}”). Zwolnij lub powiększ garaż.`,
    };
  }
  return { ok: true };
}

function debitBank(
  state: SaveGame,
  title: string,
  counterparty: string,
  amountAbs: number
): SaveGame {
  const amount = -round2(Math.abs(amountAbs));
  const curBank = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
  const nextBal = round2(curBank + amount);
  const tx: BankTransaction = {
    id: makeUid('tx'),
    date: state.currentDate,
    title,
    counterparty,
    category: 'car',
    amount,
    balanceAfter: nextBal,
  };
  return {
    ...state,
    balance: nextBal,
    bankBalance: nextBal,
    transactions: [tx, ...(state.transactions || [])].slice(0, 350),
  };
}

function pushEvent(state: SaveGame, ev: Omit<LifeEventItem, 'id'>): SaveGame {
  return {
    ...state,
    events: [{ id: makeUid('ev'), ...ev }, ...(state.events || [])].slice(0, 120),
  };
}

function computeTechPctFromLot(lot: AuctionLotItem): number {
  const isClean = lot.damages.length === 1 && lot.damages[0] === 'Brak uszkodzeń';
  if (isClean) {
    return lot.mileageKm < 80000 ? 96 : lot.mileageKm < 160000 ? 89 : 82;
  }
  if (lot.safety.engine === 'nie odpala') return 28;
  if (lot.safety.engine === 'uszkodzony' || lot.safety.gearbox === 'uszkodzona') return 48;
  if (lot.safety.bodyStructure === 'naruszona') return 54;
  return 68;
}

function mapAccidentHistoryFromLot(lot: AuctionLotItem): AccidentHistoryType {
  const isClean = lot.damages.length === 1 && lot.damages[0] === 'Brak uszkodzeń';
  if (isClean) return 'Bezwypadkowy';
  if (
    lot.damages.includes('Uszkodzony dach') ||
    lot.damages.includes('Pożar') ||
    lot.damages.includes('Zalanie') ||
    lot.safety.bodyStructure === 'naruszona'
  ) {
    return 'Poważny wypadek';
  }
  if (
    lot.damages.includes('Uderzenie przód') ||
    lot.damages.includes('Uderzenie tył') ||
    lot.damages.includes('Uderzenie bok lewy') ||
    lot.damages.includes('Uderzenie bok prawy')
  ) {
    return 'Naprawy blacharskie';
  }
  return 'Drobna kolizja';
}

function buildOwnedCarFromAuctionLot(
  lot: AuctionLotItem,
  state: SaveGame,
  paidPrice: number,
  paymentMethod: 'cash' | 'bank'
): OwnedCar {
  const isSport = lot.hp >= 250 || /GTI|RS|AMG|M3|M5|Type R|GT3|Turbo|Hellcat|Z06|Evolution|STI|LFA|Cupra/i.test(lot.equipmentTrim);
  const config: CarConfiguration = {
    brand: lot.brand,
    modelId: lot.catalogId,
    modelName: `${lot.model} (${lot.selectedVariant})`,
    generation: `Prod. ${lot.productionDate}`,
    photoUrl: lot.photoUrl,
    bodyType: lot.bodyType,
    trimLevel: isSport ? 2 : 1,
    trimName: lot.selectedVariant,
    engineId: `${lot.catalogId}_eng`,
    engineLabel: `${(lot.displacementCc / 1000).toFixed(1)}L ${lot.fuelType} (${lot.hp} KM)`,
    drive: lot.drive,
    hp: lot.hp,
    baseStockHp: lot.hp,
    paintId: 'auction_paint',
    paintName: lot.paintName,
    paintHex: lot.paintHex,
    paintMetalness: 0.45,
    paintRoughness: 0.25,
    wheelId: 'std',
    wheelHex: '#94a3b8',
    wheelStyle: isSport ? 'sport' : 'multispoke',
    blackPack: isSport,
    caliperId: 'std',
    caliperHex: isSport ? '#dc2626' : '#64748b',
    interiorId: 'std',
    interiorHex: '#1e293b',
    interiorAccentHex: '#475569',
    fuelType: lot.fuelType,
    displacementCc: lot.displacementCc,
    gearbox: lot.gearbox,
    package: isSport ? 'sport' : 'standard',
  };

  const techPct = computeTechPctFromLot(lot);
  const isClean = lot.damages.length === 1 && lot.damages[0] === 'Brak uszkodzeń';

  const owned: OwnedCar = {
    id: makeUid('car_auc'),
    config,
    year: lot.productionYear,
    mileageKm: lot.mileageKm,
    purchasePrice: paidPrice,
    currentValue: Math.round(lot.pricePln * (isClean ? 0.96 : 0.8)),
    monthlyUpkeep: Math.round(Math.max(180, lot.pricePln * 0.004)),
    acquiredDate: state.currentDate,
    source: 'komis',
    scenery: 'garage',
    plateNumber: lot.plateNumber,
    purchasedPaymentMethod: paymentMethod,
    fuelType: lot.fuelType,
    gearbox: lot.gearbox,
    technicalCondition: lot.technicalCondition,
    visualCondition: lot.visualCondition,
    ownersCount: lot.ownersCount + 1,
    accidentHistory: mapAccidentHistoryFromLot(lot),
    origin: mapOriginToVehicleOrigin(lot.originCountry),
    vin: lot.vin,
    estimatedRepairCost: lot.estimatedRepairCostPln,
    fuelPct: isClean ? 45 : 22,
    techPct,
    cleanlinessPct: isClean ? 88 : 52,
    isStolenUnregistered: false,
    acPolicyActive: false,
    acMonthlyPremium: calculateMonthlyAcPremium(lot.pricePln, lot.productionYear, isSport),
    ocPolicyActive: true,
    ocPaidUntilDate: addMonthsISO(state.currentDate, 1),
    displacementCc: lot.displacementCc,
    equipment: [
      `Aukcja #${lot.num} (${lot.originCountry})`,
      `I rej.: ${lot.firstRegistrationDate}`,
      `Kluczyki: ${lot.keysNote}`,
      `Dokumenty: ${lot.documentsStatus}`,
      `Uszkodzenia: ${lot.damages.join(', ')}`,
    ],
  };

  return ensureCarKeyProfile(owned, { provenanceOverride: 'owner', randomRoll: false });
}

export function placeAuctionBid(
  save: SaveGame,
  lotId: string,
  bidAmountPln: number
): { nextState: SaveGame; ok: boolean; message: string } {
  const age = getExactAge(save.birthDate, save.currentDate).years;
  if (age < 18) {
    return {
      nextState: save,
      ok: false,
      message: 'Udział w licytacjach pojazdów wymaga ukończenia 18 lat.',
    };
  }

  const state = ensureUsedAuctions200State(save);
  const lot = state.lots.find((l) => l.id === lotId);
  if (!lot) {
    return { nextState: save, ok: false, message: 'Nie znaleziono tej aukcji.' };
  }
  if (lot.status !== 'active' && lot.status !== 'ending_soon') {
    return { nextState: save, ok: false, message: 'Ta licytacja została już zakończona.' };
  }
  if (!lot.canBid) {
    return { nextState: save, ok: false, message: 'Licytacja nie jest dostępna dla tego egzemplarza.' };
  }

  const roundedBid = Math.round(bidAmountPln);
  const minRequired = lot.bids.length === 0 ? lot.startingBidPln : lot.currentBidPln + lot.minBidIncrementPln;
  if (roundedBid < minRequired) {
    return {
      nextState: save,
      ok: false,
      message: `Minimalna oferta wynosi ${formatPLN(minRequired)} (krok +${formatPLN(lot.minBidIncrementPln)}).`,
    };
  }

  const availableFunds = Math.max(
    typeof save.bankBalance === 'number' ? save.bankBalance : save.balance,
    save.cashBalance || 0
  );
  if (availableFunds < roundedBid) {
    return {
      nextState: save,
      ok: false,
      message: `Brak wystarczających środków na koncie lub w gotówce (${formatPLN(roundedBid)}).`,
    };
  }

  const playerBid: AuctionBidEntry = {
    id: makeUid('bid'),
    bidderName: `${save.playerName || 'Ty'} (Twoja oferta)`,
    isPlayer: true,
    amountPln: roundedBid,
    dateLabel: save.currentDate,
  };

  let nextBids = [playerBid, ...lot.bids];
  let nextCurrent = roundedBid;
  let counterNote = '';

  // Slight realistic chance of competing auto-bidder if still below reserve
  const compRoll = hashStr(`${lot.id}:${roundedBid}:${nextBids.length}`) % 100;
  if (roundedBid < lot.reservePricePln && compRoll < 38) {
    const rivalAmount = Math.min(lot.reservePricePln, roundedBid + lot.minBidIncrementPln);
    if (rivalAmount > roundedBid && rivalAmount < lot.buyNowPricePln) {
      const rivalBid: AuctionBidEntry = {
        id: makeUid('bid_rival'),
        bidderName: BIDDER_ALIASES[compRoll % BIDDER_ALIASES.length],
        isPlayer: false,
        amountPln: rivalAmount,
        dateLabel: save.currentDate,
      };
      nextBids = [rivalBid, ...nextBids];
      nextCurrent = rivalAmount;
      counterNote = ` Przebił Cię ${rivalBid.bidderName}: ${formatPLN(rivalAmount)}.`;
    }
  }

  const reserveMet = nextCurrent >= lot.reservePricePln;
  const updatedLots = state.lots.map((l) =>
    l.id === lotId ? { ...l, currentBidPln: nextCurrent, bids: nextBids } : l
  );

  return {
    nextState: {
      ...save,
      usedAuctions200: { ...state, lots: updatedLots },
    },
    ok: true,
    message:
      counterNote
        ? `Złożono ofertę ${formatPLN(roundedBid)}.${counterNote}`
        : `Prowadzisz w licytacji kwotą ${formatPLN(roundedBid)}! ${reserveMet ? 'Cena minimalna osiągnięta.' : 'Uwaga: cena minimalna sprzedającego nie została jeszcze osiągnięta.'}`,
  };
}

function executeAuctionPurchase(
  save: SaveGame,
  lot: AuctionLotItem,
  pricePln: number,
  paymentMethod: 'bank' | 'cash',
  finalStatus: 'won' | 'sold_buy_now'
): { nextState: SaveGame; ok: boolean; message: string; carId?: string } {
  const age = getExactAge(save.birthDate, save.currentDate).years;
  if (age < 18) {
    return {
      nextState: save,
      ok: false,
      message: 'Zakup pojazdu wymaga ukończenia 18 lat.',
    };
  }

  const garageCheck = checkGarageSpace(save);
  if (!garageCheck.ok) {
    return {
      nextState: save,
      ok: false,
      message: garageCheck.error || 'Brak miejsca w garażu.',
    };
  }

  const curBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const curCash = round2(save.cashBalance || 0);
  let next = save;

  if (paymentMethod === 'cash') {
    if (curCash < pricePln) {
      return {
        nextState: save,
        ok: false,
        message: `Za mało gotówki w portfelu (potrzeba ${formatPLN(pricePln)}, masz ${formatPLN(curCash)}).`,
      };
    }
    next = { ...next, cashBalance: round2(curCash - pricePln) };
  } else {
    if (
      typeof save.bankAccountBlockedUntilDate === 'string' &&
      save.bankAccountBlockedUntilDate > save.currentDate
    ) {
      return {
        nextState: save,
        ok: false,
        message: `Konto mBank jest zablokowane do ${save.bankAccountBlockedUntilDate}. Zapłać gotówką.`,
      };
    }
    if (curBank < pricePln) {
      return {
        nextState: save,
        ok: false,
        message: `Za mało środków na koncie mBank (potrzeba ${formatPLN(pricePln)}, masz ${formatPLN(curBank)}).`,
      };
    }
    next = debitBank(
      next,
      `${finalStatus === 'won' ? 'Wygrana aukcja' : 'Kup teraz'} (#${lot.num}): ${lot.brand} ${lot.model} ${lot.selectedVariant}`,
      'Aukcje200.pl',
      pricePln
    );
  }

  const ownedCar = buildOwnedCarFromAuctionLot(lot, next, pricePln, paymentMethod);
  const auctions = ensureUsedAuctions200State(next);
  const updatedLots = auctions.lots.map((l) =>
    l.id === lot.id
      ? {
          ...l,
          status: finalStatus,
          canBid: false,
          canBuyNow: false,
          wonPricePln: pricePln,
          purchasedDate: next.currentDate,
        }
      : l
  );

  next = {
    ...next,
    usedAuctions200: { ...auctions, lots: updatedLots },
    ownedCars: [ownedCar, ...(next.ownedCars || [])],
    selectedCarId: ownedCar.id,
  };

  next = applyHappinessDelta(
    next,
    finalStatus === 'won' ? 16 : 12,
    `${finalStatus === 'won' ? 'Wygrana licytacja' : 'Zakup na aukcji'}: ${lot.brand} ${lot.model} (${lot.selectedVariant})`,
    { notify: true, markActive: true }
  );

  next = pushEvent(next, {
    date: next.currentDate,
    title: `${finalStatus === 'won' ? 'Wygrana aukcja' : 'Kup teraz'}: ${lot.brand} ${lot.model}`,
    description: `Nabyto #${lot.num} ${lot.equipmentTrim} (${lot.productionDate}, VIN: ${lot.vin}, pochodzenie: ${lot.originCountry}) za ${formatPLN(pricePln)}.`,
    tone: 'positive',
    amount: -pricePln,
  });

  return {
    nextState: next,
    ok: true,
    carId: ownedCar.id,
    message: `${finalStatus === 'won' ? 'Gratulacje! Wygrałeś aukcję' : 'Kupiono natychmiast'}: ${lot.brand} ${lot.model} (${lot.selectedVariant}) za ${formatPLN(pricePln)}. Pojazd trafił do Twojego garażu!`,
  };
}

export function buyAuctionNow(
  save: SaveGame,
  lotId: string,
  paymentMethod: 'bank' | 'cash'
): { nextState: SaveGame; ok: boolean; message: string; carId?: string } {
  const state = ensureUsedAuctions200State(save);
  const lot = state.lots.find((l) => l.id === lotId);
  if (!lot) {
    return { nextState: save, ok: false, message: 'Nie znaleziono ogłoszenia aukcyjnego.' };
  }
  if (lot.status !== 'active' && lot.status !== 'ending_soon') {
    return { nextState: save, ok: false, message: 'Ten pojazd został już sprzedany.' };
  }
  if (!lot.canBuyNow) {
    return { nextState: save, ok: false, message: 'Ten egzemplarz dostępny jest wyłącznie w licytacji.' };
  }
  return executeAuctionPurchase(save, lot, lot.buyNowPricePln, paymentMethod, 'sold_buy_now');
}

export function finalizeAuctionLot(
  save: SaveGame,
  lotId: string,
  paymentMethod: 'bank' | 'cash'
): { nextState: SaveGame; ok: boolean; message: string; carId?: string } {
  const state = ensureUsedAuctions200State(save);
  const lot = state.lots.find((l) => l.id === lotId);
  if (!lot) {
    return { nextState: save, ok: false, message: 'Nie znaleziono aukcji.' };
  }
  if (lot.status !== 'active' && lot.status !== 'ending_soon') {
    return { nextState: save, ok: false, message: 'Aukcja jest już rozstrzygnięta.' };
  }
  const topBid = lot.bids[0];
  if (!topBid || !topBid.isPlayer) {
    return {
      nextState: save,
      ok: false,
      message: 'Nie prowadzisz aktualnie w tej licytacji. Złóż wyższą ofertę.',
    };
  }
  if (lot.currentBidPln < lot.reservePricePln) {
    return {
      nextState: save,
      ok: false,
      message: `Cena minimalna sprzedającego nie została osiągnięta (Twoja oferta: ${formatPLN(lot.currentBidPln)}). Podnieś stawkę lub użyj „Kup teraz”.`,
    };
  }
  return executeAuctionPurchase(save, lot, lot.currentBidPln, paymentMethod, 'won');
}

export function formatAuctionStatusLabel(status: AuctionStatus): string {
  switch (status) {
    case 'active':
      return 'Aktywna';
    case 'ending_soon':
      return 'Kończy się';
    case 'ended_reserve_not_met':
      return 'Zakończona (min. nieosiągnięta)';
    case 'won':
      return 'Wygrana przez Ciebie';
    case 'sold_buy_now':
      return 'Kupiona (Kup teraz)';
  }
}

export function isLotDamaged(lot: AuctionLotItem): boolean {
  return !(lot.damages.length === 1 && lot.damages[0] === 'Brak uszkodzeń');
}
