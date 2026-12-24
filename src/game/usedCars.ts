import { CarBodyType, CarConfiguration, OlxCarListing, computeCargoVolumeM3, formatCargoDimensionsLabel } from './cars';
import { resolveVehiclePhysicsSpec } from './vehiclePhysics';

export type UsedCarTier = 1 | 2 | 3 | 4 | 5;

export type VehicleConditionGrade =
  | 'Złom'
  | 'Bardzo zły'
  | 'Słaby'
  | 'Przeciętny'
  | 'Dobry'
  | 'Bardzo dobry'
  | 'Idealny';

export type FuelType = 'Benzyna' | 'Diesel' | 'Benzyna + LPG' | 'Hybryda' | 'Elektryczny';

export type AccidentHistoryType =
  | 'Bezwypadkowy'
  | 'Drobna kolizja'
  | 'Naprawy blacharskie'
  | 'Poważny wypadek';

export type VehicleOriginType =
  | 'Polska (salon PL)'
  | 'Import — Niemcy'
  | 'Import — Francja'
  | 'Import — Szwajcaria'
  | 'Import — Belgia'
  | 'Import — Holandia'
  | 'Import — Włochy'
  | 'Import — USA';

export interface VehicleFault {
  id: string;
  area: 'Silnik' | 'Zawieszenie' | 'Hamulce' | 'Skrzynia / Sprzęgło' | 'Blacharka / Lakier' | 'Elektryka' | 'Wnętrze';
  description: string;
  severity: 'niska' | 'średnia' | 'wysoka';
  repairCost: number;
}

export interface VinMileageRecord {
  year: number;
  mileageKm: number;
  note: string;
}

export interface VinReportData {
  vin: string;
  trueAccidentHistory: AccidentHistoryType;
  accidentEvents: string[];
  origin: VehicleOriginType;
  ownersCount: number;
  mileageDiscrepancyKm: number;
  mileageTimeline: VinMileageRecord[];
  stolenOrEncumbered: boolean;
  summary: string;
}

export interface MechanicReportData {
  trueTechnicalCondition: VehicleConditionGrade;
  trueVisualCondition: VehicleConditionGrade;
  faults: VehicleFault[];
  estimatedRepairCost: number;
  mechanicVerdict: string;
  recommendedOfferPrice: number;
}

export interface UsedCarEngineSpec {
  label: string;
  displacementCc: number;
  hp: number;
  torqueNm?: number;
  fuels: FuelType[];
  gearboxes: string[];
  tierScore: number; // 0..1 relative desirability within this model
}

export interface DeliveryVanCargoVariant {
  code: string;
  gvwKg: number;
  payloadKg: number;
  cargoVolumeM3: number;
  cargoLengthM?: number;
  cargoWidthM?: number;
  cargoHeightM?: number;
  cargoSpecsApproximate?: boolean;
  catalogVolumeNote?: string;
  wheelbaseLabel?: string;
  truckBodyTypeLabel?: string;
}

export interface UsedCarModelDef {
  id: string;
  tier: UsedCarTier;
  tierLabel: string;
  brand: string;
  modelName: string;
  generation: string;
  photoUrl: string;
  bodyType: CarBodyType;
  drive: 'FWD' | 'RWD' | 'AWD';
  allowedDrives?: Array<'FWD' | 'RWD' | 'AWD'>;
  isDeliveryVan?: boolean;
  isPassengerVariant?: boolean;
  includeInVanMarket?: boolean;
  isTruckCatC?: boolean;
  requiredLicenseCategory?: 'C' | 'CE';
  hasTrailer?: boolean;
  cargoSpecsApproximate?: boolean;
  cargoVariants?: DeliveryVanCargoVariant[];
  minPrice: number;
  maxPrice: number;
  yearFrom: number;
  yearTo: number;
  monthlyUpkeepBase: number;
  wmiPrefix: string;
  engines: UsedCarEngineSpec[];
  equipmentPool: string[];
  baseEquipment: string[];
}

export const USED_CAR_TIERS: Array<{ id: UsedCarTier; label: string; shortLabel: string }> = [
  { id: 1, label: '1. Najtańsze auta na start', shortLabel: 'Na start (1–8 tys.)' },
  { id: 2, label: '2. Tanie miejskie i kompaktowe', shortLabel: 'Miejskie (3–15 tys.)' },
  { id: 3, label: '3. Klasa średnia i popularne', shortLabel: 'Klasa średnia (5–22 tys.)' },
  { id: 4, label: '4. Lepsze auta i klasa premium', shortLabel: 'Premium (7–32 tys.)' },
  { id: 5, label: '5. Droższe samochody premium', shortLabel: 'Top Premium (20–130 tys.)' },
];

export const CONDITION_GRADES_ORDER: VehicleConditionGrade[] = [
  'Złom',
  'Bardzo zły',
  'Słaby',
  'Przeciętny',
  'Dobry',
  'Bardzo dobry',
  'Idealny',
];

export function getConditionScore(grade: VehicleConditionGrade): number {
  const idx = CONDITION_GRADES_ORDER.indexOf(grade);
  return idx >= 0 ? idx / 6 : 0.5;
}

const BODY_COLORS: Array<{ name: string; hex: string }> = [
  { name: 'Srebrny metalik', hex: '#cbd5e1' },
  { name: 'Czarny metalik', hex: '#18181b' },
  { name: 'Biały', hex: '#f8fafc' },
  { name: 'Szary grafitowy', hex: '#475569' },
  { name: 'Granatowy metalik', hex: '#1e3a8a' },
  { name: 'Niebieski metalik', hex: '#2563eb' },
  { name: 'Czerwony', hex: '#dc2626' },
  { name: 'Bordowy metalik', hex: '#7f1d1d' },
  { name: 'Zielony butelkowy', hex: '#14532d' },
  { name: 'Beżowy / Szampański', hex: '#d6c7a1' },
  { name: 'Złoty metalik', hex: '#ca8a04' },
];

const EQUIP_TIER_1_BASE = ['Radio FM / kasetowe', 'Immobilizer', 'Ogrzewana tylna szyba'];
const EQUIP_TIER_1_POOL = [
  'Wspomaganie kierownicy',
  'Centralny zamek',
  'Elektryczne szyby przednie',
  'Poduszka powietrzna kierowcy',
  'Radio CD / AUX',
  'Szyberdach ręczny',
  'Alarm',
  'Światła przeciwmgielne',
  'Składana tylna kanapa',
];

const EQUIP_TIER_2_BASE = ['ABS', 'Wspomaganie kierownicy', 'Centralny zamek', 'Poduszki powietrzne'];
const EQUIP_TIER_2_POOL = [
  'Klimatyzacja manualna',
  'Elektryczne szyby przednie',
  'Elektryczne lusterka',
  'Radio CD / MP3',
  'Komputer pokładowy',
  'ISOFIX',
  'Alufelgi 15"',
  'Halogeny przeciwmgielne',
  'Kierownica wielofunkcyjna',
  'Podgrzewane lusterka',
];

const EQUIP_TIER_3_BASE = ['ABS / ESP', 'Klimatyzacja', 'Elektryczne szyby i lusterka', 'Komputer pokładowy'];
const EQUIP_TIER_3_POOL = [
  'Klimatyzacja automatyczna 2-strefowa',
  'Tempomat',
  'Czujniki parkowania tył',
  'Podgrzewane fotele przednie',
  'Alufelgi 16"',
  'Radio CD / Bluetooth',
  'Czujnik deszczu i zmierzchu',
  'Kierownica skórzana wielofunkcyjna',
  'Światła ksenonowe',
  'ISOFIX',
  'Przyciemniane szyby',
  'Relingi / Hak holowniczy',
];

const EQUIP_TIER_4_BASE = [
  'ABS / ESP / Kontrola trakcji',
  'Klimatyzacja automatyczna 2-strefowa',
  'Komputer pokładowy',
  'Alufelgi',
  'Tempomat',
];
const EQUIP_TIER_4_POOL = [
  'Tapicerka skórzana',
  'Reflektory Bi-Xenon',
  'Nawigacja GPS',
  'Czujniki parkowania przód + tył',
  'Podgrzewane fotele',
  'Elektryczna regulacja foteli',
  'Bluetooth / zestaw głośnomówiący',
  'Szyberdach elektryczny',
  'Pakiet sportowy',
  'Audio Hi-Fi',
  'Czujnik deszczu i zmierzchu',
  'Lusterka fotochromatyczne',
];

const EQUIP_TIER_5_BASE = [
  'Klimatyzacja automatyczna 2/4-strefowa',
  'Nawigacja GPS i Bluetooth',
  'Czujniki parkowania przód + tył',
  'Tapicerka skórzana',
  'Reflektory Bi-Xenon / LED',
];
const EQUIP_TIER_5_POOL = [
  'Reflektory Matrix LED / Adaptive LED',
  'Zawieszenie pneumatyczne',
  'Kamera cofania / Kamery 360°',
  'Wirtualny kokpit / Head-Up Display',
  'Aktywny tempomat (ACC)',
  'Fotele wentylowane z pamięcią i masażem',
  'Nagłośnienie Premium (BOSE / Harman Kardon / Bang & Olufsen)',
  'Dach panoramiczny',
  'Dociąganie drzwi (Soft-Close)',
  'Keyless Go / Dostęp bezkluczykowy',
  'Asystent pasa ruchu i martwego pola',
  'Elektryczna klapa bagażnika',
  'Pakiet S-Line / M-Pakiet / AMG',
];

const VAN_BODY_COLORS: Array<{ name: string; hex: string }> = [
  { name: 'Biały arktyczny', hex: '#f8fafc' },
  { name: 'Biały arktyczny', hex: '#f8fafc' },
  { name: 'Srebrny metalik', hex: '#cbd5e1' },
  { name: 'Szary grafitowy', hex: '#475569' },
  { name: 'Granatowy flotowy', hex: '#1e3a8a' },
  { name: 'Czarny', hex: '#18181b' },
];

const EQUIP_VAN_BASE = [
  'ABS / ESP / Asystent bocznego wiatru',
  'Przegroda przestrzeni ładunkowej',
  'Centralny zamek z pilotem',
  'Wspomaganie kierownicy',
];

const EQUIP_VAN_POOL = [
  'Klimatyzacja manualna',
  'Klimatyzacja automatyczna Climatronic',
  'Tempomat z ogranicznikiem prędkości',
  'Kamera cofania + czujniki parkowania tył',
  'Drzwi tylne otwierane 270°',
  'Fotel kierowcy amortyzowany (ErgoActive / pneumatyczny)',
  'Zabudowa przestrzeni ładunkowej sklejką + listwy mocujące',
  'Hak holowniczy (2800 / 3500 kg)',
  'Oświetlenie LED przestrzeni ładunkowej',
  'Radio Bluetooth / Apple CarPlay / Android Auto',
  'Webasto / Ogrzewanie postojowe',
  'Podgrzewana szyba przednia i lusterka',
  'Kierownica wielofunkcyjna',
  'Reflektory LED do jazdy dziennej',
];

export const USED_CAR_MODELS: UsedCarModelDef[] = [
  // =========================================================================
  // 1. NAJTAŃSZE AUTA NA START (1–10)
  // =========================================================================
  {
    id: 'used_daewoo_tico',
    tier: 1,
    tierLabel: 'Najtańsze auta na start',
    brand: 'Daewoo',
    modelName: 'Tico',
    generation: 'I (1991–2001)',
    photoUrl: '/assets/aistudio/1796409254944_d417d856.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 1500,
    maxPrice: 6000,
    yearFrom: 1994,
    yearTo: 2001,
    monthlyUpkeepBase: 260,
    wmiPrefix: 'KLA',
    engines: [
      { label: '0.8 6V (41 KM)', displacementCc: 796, hp: 41, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.5 },
    ],
    baseEquipment: EQUIP_TIER_1_BASE,
    equipmentPool: ['Centralny zamek', 'Radio CD / AUX', 'Alarm', 'Składana tylna kanapa', 'Elektryczne szyby przednie'],
  },
  {
    id: 'used_fiat_seicento',
    tier: 1,
    tierLabel: 'Najtańsze auta na start',
    brand: 'Fiat',
    modelName: 'Seicento',
    generation: '187 (1998–2010)',
    photoUrl: '/assets/aistudio/1796409256185_a422ca41.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 1500,
    maxPrice: 7000,
    yearFrom: 1998,
    yearTo: 2009,
    monthlyUpkeepBase: 270,
    wmiPrefix: 'ZFA',
    engines: [
      { label: '0.9 i.e. (39 KM)', displacementCc: 899, hp: 39, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.35 },
      { label: '1.1 FIRE (54 KM)', displacementCc: 1108, hp: 54, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.85 },
    ],
    baseEquipment: EQUIP_TIER_1_BASE,
    equipmentPool: EQUIP_TIER_1_POOL,
  },
  {
    id: 'used_fiat_cinquecento',
    tier: 1,
    tierLabel: 'Najtańsze auta na start',
    brand: 'Fiat',
    modelName: 'Cinquecento',
    generation: '170 (1991–1998)',
    photoUrl: '/assets/aistudio/1796409257590_e4494bfd.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 1000,
    maxPrice: 5500,
    yearFrom: 1992,
    yearTo: 1998,
    monthlyUpkeepBase: 250,
    wmiPrefix: 'ZFA',
    engines: [
      { label: '0.7 (30 KM)', displacementCc: 704, hp: 30, fuels: ['Benzyna'], gearboxes: ['Manualna 4-biegowa'], tierScore: 0.2 },
      { label: '0.9 (39 KM)', displacementCc: 899, hp: 39, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.5 },
      { label: '1.1 Sporting (54 KM)', displacementCc: 1108, hp: 54, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.95 },
    ],
    baseEquipment: EQUIP_TIER_1_BASE,
    equipmentPool: ['Szyberdach ręczny', 'Centralny zamek', 'Elektryczne szyby przednie', 'Radio CD / AUX', 'Światła przeciwmgielne'],
  },
  {
    id: 'used_daewoo_matiz',
    tier: 1,
    tierLabel: 'Najtańsze auta na start',
    brand: 'Daewoo',
    modelName: 'Matiz',
    generation: 'M100 / M150 (1998–2007)',
    photoUrl: '/assets/aistudio/1796409258883_e3850d9f.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 2000,
    maxPrice: 8000,
    yearFrom: 1998,
    yearTo: 2007,
    monthlyUpkeepBase: 280,
    wmiPrefix: 'KLA',
    engines: [
      { label: '0.8 (51 KM)', displacementCc: 796, hp: 51, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.45 },
      { label: '1.0 (64 KM)', displacementCc: 995, hp: 64, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.85 },
    ],
    baseEquipment: EQUIP_TIER_1_BASE,
    equipmentPool: [...EQUIP_TIER_1_POOL, 'Klimatyzacja manualna'],
  },
  {
    id: 'used_fiat_uno',
    tier: 1,
    tierLabel: 'Najtańsze auta na start',
    brand: 'Fiat',
    modelName: 'Uno',
    generation: '146 (1989–2002)',
    photoUrl: '/assets/aistudio/1796409262913_e1eb0612.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 1500,
    maxPrice: 7000,
    yearFrom: 1992,
    yearTo: 2002,
    monthlyUpkeepBase: 270,
    wmiPrefix: 'ZFA',
    engines: [
      { label: '1.0 FIRE (45 KM)', displacementCc: 999, hp: 45, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.5 },
      { label: '1.1 i.e. (50 KM)', displacementCc: 1108, hp: 50, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.65 },
      { label: '1.4 i.e. (70 KM)', displacementCc: 1372, hp: 70, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.85 },
    ],
    baseEquipment: EQUIP_TIER_1_BASE,
    equipmentPool: EQUIP_TIER_1_POOL,
  },
  {
    id: 'used_opel_corsa_b',
    tier: 1,
    tierLabel: 'Najtańsze auta na start',
    brand: 'Opel',
    modelName: 'Corsa B',
    generation: 'B (1993–2000)',
    photoUrl: '/assets/aistudio/1796409264341_1121fcd9.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 1000,
    maxPrice: 6000,
    yearFrom: 1993,
    yearTo: 2000,
    monthlyUpkeepBase: 280,
    wmiPrefix: 'W0L',
    engines: [
      { label: '1.0 12V (54 KM)', displacementCc: 973, hp: 54, fuels: ['Benzyna'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.35 },
      { label: '1.2 8V / 16V (65 KM)', displacementCc: 1199, hp: 65, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.65 },
      { label: '1.4 16V (90 KM)', displacementCc: 1389, hp: 90, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna 4-biegowa'], tierScore: 0.9 },
      { label: '1.5 TD (67 KM)', displacementCc: 1488, hp: 67, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.6 },
    ],
    baseEquipment: EQUIP_TIER_1_BASE,
    equipmentPool: [...EQUIP_TIER_1_POOL, 'ABS'],
  },
  {
    id: 'used_renault_twingo_1',
    tier: 1,
    tierLabel: 'Najtańsze auta na start',
    brand: 'Renault',
    modelName: 'Twingo I',
    generation: 'I (1993–2007)',
    photoUrl: '/assets/aistudio/1796409265718_20136da4.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 2000,
    maxPrice: 8000,
    yearFrom: 1995,
    yearTo: 2007,
    monthlyUpkeepBase: 280,
    wmiPrefix: 'VF1',
    engines: [
      { label: '1.2 8V (58 KM)', displacementCc: 1149, hp: 58, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.5 },
      { label: '1.2 16V (75 KM)', displacementCc: 1149, hp: 75, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna Quickshift'], tierScore: 0.9 },
    ],
    baseEquipment: EQUIP_TIER_1_BASE,
    equipmentPool: [...EQUIP_TIER_1_POOL, 'Dach materiałowy otwierany', 'Klimatyzacja manualna', 'ABS'],
  },
  {
    id: 'used_skoda_felicia',
    tier: 1,
    tierLabel: 'Najtańsze auta na start',
    brand: 'Skoda',
    modelName: 'Felicia',
    generation: 'I (1994–2001)',
    photoUrl: '/assets/aistudio/1796409267010_0c607865.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 1500,
    maxPrice: 7000,
    yearFrom: 1995,
    yearTo: 2001,
    monthlyUpkeepBase: 270,
    wmiPrefix: 'TMB',
    engines: [
      { label: '1.3 MPI (68 KM)', displacementCc: 1289, hp: 68, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.55 },
      { label: '1.6 MPI (75 KM)', displacementCc: 1598, hp: 75, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.85 },
      { label: '1.9 D (64 KM)', displacementCc: 1896, hp: 64, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.5 },
    ],
    baseEquipment: EQUIP_TIER_1_BASE,
    equipmentPool: [...EQUIP_TIER_1_POOL, 'ABS'],
  },
  {
    id: 'used_fiat_punto_1',
    tier: 1,
    tierLabel: 'Najtańsze auta na start',
    brand: 'Fiat',
    modelName: 'Punto I',
    generation: '176 (1993–1999)',
    photoUrl: '/assets/aistudio/1796409268326_74a04343.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 1500,
    maxPrice: 6500,
    yearFrom: 1993,
    yearTo: 1999,
    monthlyUpkeepBase: 280,
    wmiPrefix: 'ZFA',
    engines: [
      { label: '1.1 55 (54 KM)', displacementCc: 1108, hp: 54, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.45 },
      { label: '1.2 60 (60 KM)', displacementCc: 1242, hp: 60, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.65 },
      { label: '1.2 16V (86 KM)', displacementCc: 1242, hp: 86, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.9 },
      { label: '1.7 TD (70 KM)', displacementCc: 1698, hp: 70, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.5 },
    ],
    baseEquipment: EQUIP_TIER_1_BASE,
    equipmentPool: [...EQUIP_TIER_1_POOL, 'ABS'],
  },
  {
    id: 'used_vw_polo_3',
    tier: 1,
    tierLabel: 'Najtańsze auta na start',
    brand: 'Volkswagen',
    modelName: 'Polo III',
    generation: '6N / 6N2 (1994–2001)',
    photoUrl: '/assets/aistudio/1796409269592_d9dd5b0b.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 1500,
    maxPrice: 7500,
    yearFrom: 1995,
    yearTo: 2001,
    monthlyUpkeepBase: 290,
    wmiPrefix: 'WVW',
    engines: [
      { label: '1.0 MPI (50 KM)', displacementCc: 999, hp: 50, fuels: ['Benzyna'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.35 },
      { label: '1.4 MPI (60 KM)', displacementCc: 1390, hp: 60, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.65 },
      { label: '1.4 16V (75 KM)', displacementCc: 1390, hp: 75, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna 4-biegowa'], tierScore: 0.85 },
      { label: '1.9 SDI (64 KM)', displacementCc: 1896, hp: 64, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.7 },
    ],
    baseEquipment: EQUIP_TIER_1_BASE,
    equipmentPool: [...EQUIP_TIER_1_POOL, 'ABS', 'Klimatyzacja manualna'],
  },

  // =========================================================================
  // 2. TANIE SAMOCHODY MIEJSKIE I KOMPAKTOWE (11–20)
  // =========================================================================
  {
    id: 'used_opel_astra_g',
    tier: 2,
    tierLabel: 'Tanie miejskie i kompaktowe',
    brand: 'Opel',
    modelName: 'Astra G',
    generation: 'G (1998–2009)',
    photoUrl: '/assets/aistudio/1796409272142_ccf9d5be.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 3000,
    maxPrice: 10000,
    yearFrom: 1998,
    yearTo: 2008,
    monthlyUpkeepBase: 360,
    wmiPrefix: 'W0L',
    engines: [
      { label: '1.4 16V (90 KM)', displacementCc: 1389, hp: 90, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.5 },
      { label: '1.6 8V (84 KM)', displacementCc: 1598, hp: 84, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.7 },
      { label: '1.6 16V (101 KM)', displacementCc: 1598, hp: 101, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna 4-biegowa'], tierScore: 0.75 },
      { label: '1.8 16V (125 KM)', displacementCc: 1796, hp: 125, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.9 },
      { label: '1.7 DTI (75 KM)', displacementCc: 1686, hp: 75, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.55 },
    ],
    baseEquipment: EQUIP_TIER_2_BASE,
    equipmentPool: EQUIP_TIER_2_POOL,
  },
  {
    id: 'used_vw_golf_4',
    tier: 2,
    tierLabel: 'Tanie miejskie i kompaktowe',
    brand: 'Volkswagen',
    modelName: 'Golf IV',
    generation: 'IV (1997–2003)',
    photoUrl: '/assets/aistudio/1796409273428_cd448089.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 3000,
    maxPrice: 12000,
    yearFrom: 1998,
    yearTo: 2003,
    monthlyUpkeepBase: 380,
    wmiPrefix: 'WVW',
    engines: [
      { label: '1.4 16V (75 KM)', displacementCc: 1390, hp: 75, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.35 },
      { label: '1.6 SR (101 KM)', displacementCc: 1595, hp: 101, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna 4-biegowa'], tierScore: 0.7 },
      { label: '1.8T (150 KM)', displacementCc: 1781, hp: 150, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.95 },
      { label: '1.9 TDI (90 KM)', displacementCc: 1896, hp: 90, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.75 },
      { label: '1.9 TDI (110 KM)', displacementCc: 1896, hp: 110, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.85 },
      { label: '1.9 TDI (130 KM)', displacementCc: 1896, hp: 130, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.95 },
    ],
    baseEquipment: EQUIP_TIER_2_BASE,
    equipmentPool: [...EQUIP_TIER_2_POOL, 'Klimatyzacja automatyczna Climatronic', 'Podgrzewane fotele'],
  },
  {
    id: 'used_ford_fiesta',
    tier: 2,
    tierLabel: 'Tanie miejskie i kompaktowe',
    brand: 'Ford',
    modelName: 'Fiesta',
    generation: 'Mk6 (2002–2008)',
    photoUrl: '/assets/aistudio/1796409274973_c7d6de2c.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 4000,
    maxPrice: 12000,
    yearFrom: 2002,
    yearTo: 2008,
    monthlyUpkeepBase: 350,
    wmiPrefix: 'WF0',
    engines: [
      { label: '1.25 Duratec (75 KM)', displacementCc: 1242, hp: 75, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.65 },
      { label: '1.4 Duratec (80 KM)', displacementCc: 1388, hp: 80, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna Durashift'], tierScore: 0.75 },
      { label: '1.6 Duratec (100 KM)', displacementCc: 1596, hp: 100, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.9 },
      { label: '1.4 TDCi (68 KM)', displacementCc: 1399, hp: 68, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.55 },
    ],
    baseEquipment: EQUIP_TIER_2_BASE,
    equipmentPool: [...EQUIP_TIER_2_POOL, 'Podgrzewana przednia szyba'],
  },
  {
    id: 'used_renault_clio_2',
    tier: 2,
    tierLabel: 'Tanie miejskie i kompaktowe',
    brand: 'Renault',
    modelName: 'Clio II',
    generation: 'II (1998–2005)',
    photoUrl: '/assets/aistudio/1796409276261_7d849ce4.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 3000,
    maxPrice: 9000,
    yearFrom: 1999,
    yearTo: 2005,
    monthlyUpkeepBase: 340,
    wmiPrefix: 'VF1',
    engines: [
      { label: '1.2 8V (58 KM)', displacementCc: 1149, hp: 58, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.45 },
      { label: '1.2 16V (75 KM)', displacementCc: 1149, hp: 75, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.75 },
      { label: '1.4 16V (98 KM)', displacementCc: 1390, hp: 98, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna 4-biegowa'], tierScore: 0.85 },
      { label: '1.5 dCi (65 KM)', displacementCc: 1461, hp: 65, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.55 },
    ],
    baseEquipment: EQUIP_TIER_2_BASE,
    equipmentPool: EQUIP_TIER_2_POOL,
  },
  {
    id: 'used_peugeot_206',
    tier: 2,
    tierLabel: 'Tanie miejskie i kompaktowe',
    brand: 'Peugeot',
    modelName: '206',
    generation: 'I (1998–2009)',
    photoUrl: '/assets/aistudio/1796409278056_7f142fd5.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 3000,
    maxPrice: 10000,
    yearFrom: 1999,
    yearTo: 2008,
    monthlyUpkeepBase: 340,
    wmiPrefix: 'VF3',
    engines: [
      { label: '1.1 (60 KM)', displacementCc: 1124, hp: 60, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.45 },
      { label: '1.4 (75 KM)', displacementCc: 1360, hp: 75, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.7 },
      { label: '1.6 16V (109 KM)', displacementCc: 1587, hp: 109, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna'], tierScore: 0.9 },
      { label: '1.4 HDi (68 KM)', displacementCc: 1398, hp: 68, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.6 },
      { label: '2.0 HDi (90 KM)', displacementCc: 1997, hp: 90, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.8 },
    ],
    baseEquipment: EQUIP_TIER_2_BASE,
    equipmentPool: EQUIP_TIER_2_POOL,
  },
  {
    id: 'used_citroen_c3',
    tier: 2,
    tierLabel: 'Tanie miejskie i kompaktowe',
    brand: 'Citroen',
    modelName: 'C3',
    generation: 'I (2002–2009)',
    photoUrl: '/assets/aistudio/1796409279350_0042b819.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 5000,
    maxPrice: 13000,
    yearFrom: 2002,
    yearTo: 2009,
    monthlyUpkeepBase: 350,
    wmiPrefix: 'VF7',
    engines: [
      { label: '1.1 (60 KM)', displacementCc: 1124, hp: 60, fuels: ['Benzyna'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.4 },
      { label: '1.4 (73 KM)', displacementCc: 1360, hp: 73, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.7 },
      { label: '1.4 16V (88 KM)', displacementCc: 1360, hp: 88, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna SensoDrive'], tierScore: 0.8 },
      { label: '1.4 HDi (68 KM)', displacementCc: 1398, hp: 68, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.65 },
    ],
    baseEquipment: EQUIP_TIER_2_BASE,
    equipmentPool: [...EQUIP_TIER_2_POOL, 'Czujniki parkowania tył', 'Tempomat'],
  },
  {
    id: 'used_toyota_yaris',
    tier: 2,
    tierLabel: 'Tanie miejskie i kompaktowe',
    brand: 'Toyota',
    modelName: 'Yaris',
    generation: 'I / II (2001–2011)',
    photoUrl: '/assets/aistudio/1796409280794_04b0ec14.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 5000,
    maxPrice: 15000,
    yearFrom: 2002,
    yearTo: 2011,
    monthlyUpkeepBase: 340,
    wmiPrefix: 'JTD',
    engines: [
      { label: '1.0 VVT-i (68 KM)', displacementCc: 998, hp: 68, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.55 },
      { label: '1.3 VVT-i (87 KM)', displacementCc: 1296, hp: 87, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna MMT'], tierScore: 0.85 },
      { label: '1.33 Dual VVT-i (101 KM)', displacementCc: 1329, hp: 101, fuels: ['Benzyna'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.95 },
      { label: '1.4 D-4D (90 KM)', displacementCc: 1364, hp: 90, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.8 },
    ],
    baseEquipment: EQUIP_TIER_2_BASE,
    equipmentPool: EQUIP_TIER_2_POOL,
  },
  {
    id: 'used_honda_civic_7',
    tier: 2,
    tierLabel: 'Tanie miejskie i kompaktowe',
    brand: 'Honda',
    modelName: 'Civic VII',
    generation: 'VII (2001–2005)',
    photoUrl: '/assets/aistudio/1796409282017_5b2e94e7.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 5000,
    maxPrice: 15000,
    yearFrom: 2001,
    yearTo: 2005,
    monthlyUpkeepBase: 380,
    wmiPrefix: 'SHH',
    engines: [
      { label: '1.4 iS (90 KM)', displacementCc: 1396, hp: 90, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.6 },
      { label: '1.6 VTEC (110 KM)', displacementCc: 1590, hp: 110, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna 4-biegowa'], tierScore: 0.85 },
      { label: '2.0 i-VTEC Type-S (160 KM)', displacementCc: 1998, hp: 160, fuels: ['Benzyna'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.98 },
      { label: '1.7 CTDi (100 KM)', displacementCc: 1686, hp: 100, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.5 },
    ],
    baseEquipment: EQUIP_TIER_2_BASE,
    equipmentPool: [...EQUIP_TIER_2_POOL, 'Klimatyzacja automatyczna', 'Szyberdach elektryczny'],
  },
  {
    id: 'used_skoda_fabia_1',
    tier: 2,
    tierLabel: 'Tanie miejskie i kompaktowe',
    brand: 'Skoda',
    modelName: 'Fabia I',
    generation: 'I (1999–2007)',
    photoUrl: '/assets/aistudio/1796409283825_79cb92ce.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 4000,
    maxPrice: 11000,
    yearFrom: 2000,
    yearTo: 2007,
    monthlyUpkeepBase: 340,
    wmiPrefix: 'TMB',
    engines: [
      { label: '1.2 HTP (64 KM)', displacementCc: 1198, hp: 64, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.4 },
      { label: '1.4 MPI (68 KM)', displacementCc: 1397, hp: 68, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.65 },
      { label: '1.4 16V (75 KM)', displacementCc: 1390, hp: 75, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna'], tierScore: 0.8 },
      { label: '1.9 SDI (64 KM)', displacementCc: 1896, hp: 64, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.7 },
      { label: '1.9 TDI (101 KM)', displacementCc: 1896, hp: 101, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.9 },
    ],
    baseEquipment: EQUIP_TIER_2_BASE,
    equipmentPool: EQUIP_TIER_2_POOL,
  },
  {
    id: 'used_fiat_panda_2',
    tier: 2,
    tierLabel: 'Tanie miejskie i kompaktowe',
    brand: 'Fiat',
    modelName: 'Panda II',
    generation: '169 (2003–2012)',
    photoUrl: '/assets/aistudio/1796409285093_ce54a262.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 4000,
    maxPrice: 12000,
    yearFrom: 2003,
    yearTo: 2012,
    monthlyUpkeepBase: 320,
    wmiPrefix: 'ZFA',
    engines: [
      { label: '1.1 FIRE (54 KM)', displacementCc: 1108, hp: 54, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.5 },
      { label: '1.2 FIRE (60 KM)', displacementCc: 1242, hp: 60, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna Dualogic'], tierScore: 0.75 },
      { label: '1.2 FIRE (69 KM)', displacementCc: 1242, hp: 69, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.85 },
      { label: '1.3 MultiJet (70 KM)', displacementCc: 1248, hp: 70, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.7 },
    ],
    baseEquipment: EQUIP_TIER_2_BASE,
    equipmentPool: [...EQUIP_TIER_2_POOL, 'Wspomaganie City', 'Relingi dachowe'],
  },

  // =========================================================================
  // 3. KLASA ŚREDNIA I POPULARNE UŻYWANE AUTA (21–30)
  // =========================================================================
  {
    id: 'used_vw_golf_5',
    tier: 3,
    tierLabel: 'Klasa średnia i popularne',
    brand: 'Volkswagen',
    modelName: 'Golf V',
    generation: 'V (2003–2008)',
    photoUrl: '/assets/aistudio/1796409287717_bb2f802e.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 6000,
    maxPrice: 16000,
    yearFrom: 2003,
    yearTo: 2008,
    monthlyUpkeepBase: 430,
    wmiPrefix: 'WVW',
    engines: [
      { label: '1.4 MPI (80 KM)', displacementCc: 1390, hp: 80, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.45 },
      { label: '1.6 MPI (102 KM)', displacementCc: 1595, hp: 102, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna Tiptronic'], tierScore: 0.8 },
      { label: '1.4 TSI (122 KM)', displacementCc: 1390, hp: 122, fuels: ['Benzyna'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna DSG'], tierScore: 0.7 },
      { label: '1.9 TDI (105 KM)', displacementCc: 1896, hp: 105, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna DSG'], tierScore: 0.9 },
      { label: '2.0 TDI (140 KM)', displacementCc: 1968, hp: 140, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna DSG'], tierScore: 0.85 },
    ],
    baseEquipment: EQUIP_TIER_3_BASE,
    equipmentPool: EQUIP_TIER_3_POOL,
  },
  {
    id: 'used_vw_passat_b6',
    tier: 3,
    tierLabel: 'Klasa średnia i popularne',
    brand: 'Volkswagen',
    modelName: 'Passat B6',
    generation: 'B6 (2005–2010)',
    photoUrl: '/assets/aistudio/1796409289893_f3bd0973.jpg',
    bodyType: 'sedan',
    drive: 'FWD',
    minPrice: 5000,
    maxPrice: 15000,
    yearFrom: 2005,
    yearTo: 2010,
    monthlyUpkeepBase: 470,
    wmiPrefix: 'WVW',
    engines: [
      { label: '1.6 MPI (102 KM)', displacementCc: 1595, hp: 102, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.6 },
      { label: '2.0 FSI (150 KM)', displacementCc: 1984, hp: 150, fuels: ['Benzyna'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Tiptronic'], tierScore: 0.7 },
      { label: '1.8 TSI (160 KM)', displacementCc: 1798, hp: 160, fuels: ['Benzyna'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna DSG'], tierScore: 0.75 },
      { label: '1.9 TDI (105 KM)', displacementCc: 1896, hp: 105, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.85 },
      { label: '2.0 TDI CR (140 KM)', displacementCc: 1968, hp: 140, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna DSG'], tierScore: 0.92 },
    ],
    baseEquipment: EQUIP_TIER_3_BASE,
    equipmentPool: EQUIP_TIER_3_POOL,
  },
  {
    id: 'used_opel_astra_h',
    tier: 3,
    tierLabel: 'Klasa średnia i popularne',
    brand: 'Opel',
    modelName: 'Astra H',
    generation: 'H (2004–2010)',
    photoUrl: '/assets/aistudio/1796409291335_70044e3c.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 5000,
    maxPrice: 14000,
    yearFrom: 2004,
    yearTo: 2010,
    monthlyUpkeepBase: 420,
    wmiPrefix: 'W0L',
    engines: [
      { label: '1.4 16V (90 KM)', displacementCc: 1364, hp: 90, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.5 },
      { label: '1.6 16V (115 KM)', displacementCc: 1598, hp: 115, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.8 },
      { label: '1.8 16V (140 KM)', displacementCc: 1796, hp: 140, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna 4-biegowa'], tierScore: 0.9 },
      { label: '1.7 CDTI (110 KM)', displacementCc: 1686, hp: 110, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.7 },
      { label: '1.9 CDTI (120 KM)', displacementCc: 1910, hp: 120, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.82 },
    ],
    baseEquipment: EQUIP_TIER_3_BASE,
    equipmentPool: EQUIP_TIER_3_POOL,
  },
  {
    id: 'used_ford_focus_2',
    tier: 3,
    tierLabel: 'Klasa średnia i popularne',
    brand: 'Ford',
    modelName: 'Focus II',
    generation: 'II (2004–2011)',
    photoUrl: '/assets/aistudio/1796409296509_a8906d42.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 5000,
    maxPrice: 14000,
    yearFrom: 2004,
    yearTo: 2011,
    monthlyUpkeepBase: 420,
    wmiPrefix: 'WF0',
    engines: [
      { label: '1.6 Duratec (100 KM)', displacementCc: 1596, hp: 100, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna 4-biegowa'], tierScore: 0.75 },
      { label: '1.8 Duratec (125 KM)', displacementCc: 1798, hp: 125, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.8 },
      { label: '2.0 Duratec (145 KM)', displacementCc: 1999, hp: 145, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.92 },
      { label: '1.6 TDCi (109 KM)', displacementCc: 1560, hp: 109, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.65 },
      { label: '2.0 TDCi (136 KM)', displacementCc: 1997, hp: 136, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna PowerShift'], tierScore: 0.85 },
    ],
    baseEquipment: EQUIP_TIER_3_BASE,
    equipmentPool: [...EQUIP_TIER_3_POOL, 'Podgrzewana przednia szyba'],
  },
  {
    id: 'used_renault_megane_3',
    tier: 3,
    tierLabel: 'Klasa średnia i popularne',
    brand: 'Renault',
    modelName: 'Megane III',
    generation: 'III (2008–2016)',
    photoUrl: '/assets/aistudio/1796409298335_43184e75.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 8000,
    maxPrice: 20000,
    yearFrom: 2008,
    yearTo: 2016,
    monthlyUpkeepBase: 430,
    wmiPrefix: 'VF1',
    engines: [
      { label: '1.6 16V (110 KM)', displacementCc: 1598, hp: 110, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.8 },
      { label: '1.4 TCe (130 KM)', displacementCc: 1397, hp: 130, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.85 },
      { label: '1.5 dCi (110 KM)', displacementCc: 1461, hp: 110, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna EDC'], tierScore: 0.82 },
      { label: '1.9 dCi (130 KM)', displacementCc: 1870, hp: 130, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.78 },
    ],
    baseEquipment: EQUIP_TIER_3_BASE,
    equipmentPool: [...EQUIP_TIER_3_POOL, 'Karta Hands Free'],
  },
  {
    id: 'used_toyota_corolla',
    tier: 3,
    tierLabel: 'Klasa średnia i popularne',
    brand: 'Toyota',
    modelName: 'Corolla',
    generation: 'E150 (2006–2013)',
    photoUrl: '/assets/aistudio/1796409299621_77dc2aaa.jpg',
    bodyType: 'sedan',
    drive: 'FWD',
    minPrice: 8000,
    maxPrice: 22000,
    yearFrom: 2007,
    yearTo: 2013,
    monthlyUpkeepBase: 420,
    wmiPrefix: 'JTD',
    engines: [
      { label: '1.4 VVT-i (97 KM)', displacementCc: 1398, hp: 97, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.55 },
      { label: '1.6 Valvematic (132 KM)', displacementCc: 1598, hp: 132, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna'], tierScore: 0.95 },
      { label: '1.4 D-4D (90 KM)', displacementCc: 1364, hp: 90, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.72 },
      { label: '2.0 D-4D (126 KM)', displacementCc: 1998, hp: 126, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.78 },
    ],
    baseEquipment: EQUIP_TIER_3_BASE,
    equipmentPool: EQUIP_TIER_3_POOL,
  },
  {
    id: 'used_honda_accord_7',
    tier: 3,
    tierLabel: 'Klasa średnia i popularne',
    brand: 'Honda',
    modelName: 'Accord VII',
    generation: 'VII (2002–2008)',
    photoUrl: '/assets/aistudio/1796409301450_ff450939.jpg',
    bodyType: 'sedan',
    drive: 'FWD',
    minPrice: 8000,
    maxPrice: 20000,
    yearFrom: 2003,
    yearTo: 2008,
    monthlyUpkeepBase: 480,
    wmiPrefix: 'JHM',
    engines: [
      { label: '2.0 i-VTEC (155 KM)', displacementCc: 1998, hp: 155, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna 5-biegowa'], tierScore: 0.85 },
      { label: '2.4 i-VTEC Type-S (190 KM)', displacementCc: 2354, hp: 190, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna 5-biegowa'], tierScore: 0.98 },
      { label: '2.2 i-CTDi (140 KM)', displacementCc: 2204, hp: 140, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.72 },
    ],
    baseEquipment: EQUIP_TIER_3_BASE,
    equipmentPool: [...EQUIP_TIER_3_POOL, 'Tapicerka półskórzana', 'Audio Premium'],
  },
  {
    id: 'used_mazda_3',
    tier: 3,
    tierLabel: 'Klasa średnia i popularne',
    brand: 'Mazda',
    modelName: '3',
    generation: 'BK / BL (2004–2013)',
    photoUrl: '/assets/aistudio/1796409302667_0c696236.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 7000,
    maxPrice: 18000,
    yearFrom: 2005,
    yearTo: 2013,
    monthlyUpkeepBase: 430,
    wmiPrefix: 'JMZ',
    engines: [
      { label: '1.6 MZR (105 KM)', displacementCc: 1598, hp: 105, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna'], tierScore: 0.7 },
      { label: '2.0 MZR (150 KM)', displacementCc: 1999, hp: 150, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna'], tierScore: 0.95 },
      { label: '1.6 MZ-CD (109 KM)', displacementCc: 1560, hp: 109, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.6 },
    ],
    baseEquipment: EQUIP_TIER_3_BASE,
    equipmentPool: [...EQUIP_TIER_3_POOL, 'Nagłośnienie BOSE'],
  },
  {
    id: 'used_skoda_octavia_2',
    tier: 3,
    tierLabel: 'Klasa średnia i popularne',
    brand: 'Skoda',
    modelName: 'Octavia II',
    generation: 'II (2004–2013)',
    photoUrl: '/assets/aistudio/1796409303905_9ccc9e83.jpg',
    bodyType: 'sedan',
    drive: 'FWD',
    minPrice: 7000,
    maxPrice: 18000,
    yearFrom: 2004,
    yearTo: 2013,
    monthlyUpkeepBase: 420,
    wmiPrefix: 'TMB',
    engines: [
      { label: '1.6 MPI (102 KM)', displacementCc: 1595, hp: 102, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.75 },
      { label: '1.4 TSI (122 KM)', displacementCc: 1390, hp: 122, fuels: ['Benzyna'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna DSG'], tierScore: 0.72 },
      { label: '1.9 TDI (105 KM)', displacementCc: 1896, hp: 105, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna DSG'], tierScore: 0.88 },
      { label: '2.0 TDI (140 KM)', displacementCc: 1968, hp: 140, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna DSG'], tierScore: 0.9 },
    ],
    baseEquipment: EQUIP_TIER_3_BASE,
    equipmentPool: EQUIP_TIER_3_POOL,
  },
  {
    id: 'used_volvo_s40',
    tier: 3,
    tierLabel: 'Klasa średnia i popularne',
    brand: 'Volvo',
    modelName: 'S40',
    generation: 'II (2004–2012)',
    photoUrl: '/assets/aistudio/1796409305132_8feeeeee.jpg',
    bodyType: 'sedan',
    drive: 'FWD',
    minPrice: 7000,
    maxPrice: 18000,
    yearFrom: 2004,
    yearTo: 2012,
    monthlyUpkeepBase: 480,
    wmiPrefix: 'YV1',
    engines: [
      { label: '1.8 (125 KM)', displacementCc: 1798, hp: 125, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.65 },
      { label: '2.4 R5 (140 KM)', displacementCc: 2435, hp: 140, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna Geartronic'], tierScore: 0.88 },
      { label: '2.4i R5 (170 KM)', displacementCc: 2435, hp: 170, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna Geartronic'], tierScore: 0.95 },
      { label: '1.6D (109 KM)', displacementCc: 1560, hp: 109, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.6 },
      { label: '2.0D (136 KM)', displacementCc: 1997, hp: 136, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna PowerShift'], tierScore: 0.82 },
    ],
    baseEquipment: EQUIP_TIER_3_BASE,
    equipmentPool: [...EQUIP_TIER_3_POOL, 'Tapicerka skórzana', 'System bezpieczeństwa SIPS'],
  },

  // =========================================================================
  // 4. LEPSZE SAMOCHODY I KLASA PREMIUM (31–40)
  // =========================================================================
  {
    id: 'used_bmw_1_e87',
    tier: 4,
    tierLabel: 'Lepsze auta i klasa premium',
    brand: 'BMW',
    modelName: 'Seria 1 E87',
    generation: 'E87 (2004–2011)',
    photoUrl: '/assets/aistudio/1796409307205_9b37999b.jpg',
    bodyType: 'hatchback',
    drive: 'RWD',
    minPrice: 8000,
    maxPrice: 19000,
    yearFrom: 2004,
    yearTo: 2011,
    monthlyUpkeepBase: 540,
    wmiPrefix: 'WBA',
    engines: [
      { label: '116i 1.6 (115 KM)', displacementCc: 1596, hp: 115, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.45 },
      { label: '118i 2.0 (143 KM)', displacementCc: 1995, hp: 143, fuels: ['Benzyna'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Steptronic'], tierScore: 0.7 },
      { label: '118d 2.0 (143 KM)', displacementCc: 1995, hp: 143, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Steptronic'], tierScore: 0.8 },
      { label: '120d 2.0 (177 KM)', displacementCc: 1995, hp: 177, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Steptronic'], tierScore: 0.92 },
    ],
    baseEquipment: EQUIP_TIER_4_BASE,
    equipmentPool: EQUIP_TIER_4_POOL,
  },
  {
    id: 'used_bmw_3_e90',
    tier: 4,
    tierLabel: 'Lepsze auta i klasa premium',
    brand: 'BMW',
    modelName: 'Seria 3 E90',
    generation: 'E90 (2005–2011)',
    photoUrl: '/assets/aistudio/1796409308533_f3b8f3ac.jpg',
    bodyType: 'sedan',
    drive: 'RWD',
    minPrice: 10000,
    maxPrice: 25000,
    yearFrom: 2005,
    yearTo: 2011,
    monthlyUpkeepBase: 610,
    wmiPrefix: 'WBA',
    engines: [
      { label: '318i 2.0 (143 KM)', displacementCc: 1995, hp: 143, fuels: ['Benzyna'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Steptronic'], tierScore: 0.55 },
      { label: '320i 2.0 (150 KM)', displacementCc: 1995, hp: 150, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Steptronic'], tierScore: 0.65 },
      { label: '325i 3.0 R6 (218 KM)', displacementCc: 2996, hp: 218, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Steptronic'], tierScore: 0.95 },
      { label: '320d 2.0 (177 KM)', displacementCc: 1995, hp: 177, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Steptronic'], tierScore: 0.85 },
      { label: '330d 3.0 R6 (245 KM)', displacementCc: 2993, hp: 245, fuels: ['Diesel'], gearboxes: ['Automatyczna Steptronic', 'Manualna 6-biegowa'], tierScore: 0.98 },
    ],
    baseEquipment: EQUIP_TIER_4_BASE,
    equipmentPool: EQUIP_TIER_4_POOL,
  },
  {
    id: 'used_bmw_5_e60',
    tier: 4,
    tierLabel: 'Lepsze auta i klasa premium',
    brand: 'BMW',
    modelName: 'Seria 5 E60',
    generation: 'E60 (2003–2010)',
    photoUrl: '/assets/aistudio/1796409309865_9ccdfe7d.jpg',
    bodyType: 'sedan',
    drive: 'RWD',
    minPrice: 9000,
    maxPrice: 24000,
    yearFrom: 2003,
    yearTo: 2010,
    monthlyUpkeepBase: 690,
    wmiPrefix: 'WBA',
    engines: [
      { label: '520i 2.2 R6 (170 KM)', displacementCc: 2171, hp: 170, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Steptronic'], tierScore: 0.65 },
      { label: '525i 2.5 R6 (218 KM)', displacementCc: 2497, hp: 218, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Automatyczna Steptronic', 'Manualna 6-biegowa'], tierScore: 0.82 },
      { label: '530i 3.0 R6 (258 KM)', displacementCc: 2996, hp: 258, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Automatyczna Steptronic', 'Manualna 6-biegowa'], tierScore: 0.95 },
      { label: '520d 2.0 (177 KM)', displacementCc: 1995, hp: 177, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Steptronic'], tierScore: 0.72 },
      { label: '530d 3.0 R6 (235 KM)', displacementCc: 2993, hp: 235, fuels: ['Diesel'], gearboxes: ['Automatyczna Steptronic'], tierScore: 0.96 },
    ],
    baseEquipment: EQUIP_TIER_4_BASE,
    equipmentPool: [...EQUIP_TIER_4_POOL, 'System iDrive', 'Head-Up Display'],
  },
  {
    id: 'used_mercedes_a_w169',
    tier: 4,
    tierLabel: 'Lepsze auta i klasa premium',
    brand: 'Mercedes-Benz',
    modelName: 'Klasa A W169',
    generation: 'W169 (2004–2012)',
    photoUrl: '/assets/aistudio/1796409311116_dcbcf419.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 7000,
    maxPrice: 15000,
    yearFrom: 2004,
    yearTo: 2012,
    monthlyUpkeepBase: 480,
    wmiPrefix: 'WDD',
    engines: [
      { label: 'A150 1.5 (95 KM)', displacementCc: 1498, hp: 95, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna Autotronic CVT'], tierScore: 0.55 },
      { label: 'A170 1.7 (116 KM)', displacementCc: 1699, hp: 116, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna Autotronic CVT'], tierScore: 0.8 },
      { label: 'A200 2.0 (136 KM)', displacementCc: 2034, hp: 136, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna Autotronic CVT'], tierScore: 0.9 },
      { label: 'A180 CDI 2.0 (109 KM)', displacementCc: 1991, hp: 109, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Autotronic CVT'], tierScore: 0.78 },
    ],
    baseEquipment: EQUIP_TIER_4_BASE,
    equipmentPool: EQUIP_TIER_4_POOL,
  },
  {
    id: 'used_mercedes_c_w204',
    tier: 4,
    tierLabel: 'Lepsze auta i klasa premium',
    brand: 'Mercedes-Benz',
    modelName: 'Klasa C W204',
    generation: 'W204 (2007–2014)',
    photoUrl: '/assets/aistudio/1796409312860_4b163998.jpg',
    bodyType: 'sedan',
    drive: 'RWD',
    minPrice: 14000,
    maxPrice: 32000,
    yearFrom: 2007,
    yearTo: 2014,
    monthlyUpkeepBase: 640,
    wmiPrefix: 'WDD',
    engines: [
      { label: 'C180 Kompressor 1.8 (156 KM)', displacementCc: 1796, hp: 156, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna 5G-Tronic'], tierScore: 0.72 },
      { label: 'C200 CGI 1.8 (184 KM)', displacementCc: 1796, hp: 184, fuels: ['Benzyna'], gearboxes: ['Automatyczna 7G-Tronic', 'Manualna 6-biegowa'], tierScore: 0.85 },
      { label: 'C200 CDI 2.1 (136 KM)', displacementCc: 2143, hp: 136, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna 7G-Tronic'], tierScore: 0.75 },
      { label: 'C220 CDI 2.1 (170 KM)', displacementCc: 2143, hp: 170, fuels: ['Diesel'], gearboxes: ['Automatyczna 7G-Tronic', 'Manualna 6-biegowa'], tierScore: 0.94 },
    ],
    baseEquipment: EQUIP_TIER_4_BASE,
    equipmentPool: [...EQUIP_TIER_4_POOL, 'Pakiet Avantgarde / AMG Line'],
  },
  {
    id: 'used_mercedes_e_w211',
    tier: 4,
    tierLabel: 'Lepsze auta i klasa premium',
    brand: 'Mercedes-Benz',
    modelName: 'Klasa E W211',
    generation: 'W211 (2002–2009)',
    photoUrl: '/assets/aistudio/1796409314341_3f2d933c.jpg',
    bodyType: 'sedan',
    drive: 'RWD',
    minPrice: 9000,
    maxPrice: 22000,
    yearFrom: 2003,
    yearTo: 2009,
    monthlyUpkeepBase: 670,
    wmiPrefix: 'WDB',
    engines: [
      { label: 'E200 Kompressor 1.8 (184 KM)', displacementCc: 1796, hp: 184, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Automatyczna 5G-Tronic', 'Manualna 6-biegowa'], tierScore: 0.75 },
      { label: 'E320 3.2 V6 (224 KM)', displacementCc: 3199, hp: 224, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Automatyczna 5G-Tronic'], tierScore: 0.88 },
      { label: 'E220 CDI 2.1 (170 KM)', displacementCc: 2148, hp: 170, fuels: ['Diesel'], gearboxes: ['Automatyczna 5G-Tronic', 'Manualna 6-biegowa'], tierScore: 0.86 },
      { label: 'E320 CDI 3.0 V6 (224 KM)', displacementCc: 2987, hp: 224, fuels: ['Diesel'], gearboxes: ['Automatyczna 7G-Tronic'], tierScore: 0.96 },
    ],
    baseEquipment: EQUIP_TIER_4_BASE,
    equipmentPool: [...EQUIP_TIER_4_POOL, 'Zawieszenie Airmatic', 'Wykończenie drewniane'],
  },
  {
    id: 'used_audi_a3_8p',
    tier: 4,
    tierLabel: 'Lepsze auta i klasa premium',
    brand: 'Audi',
    modelName: 'A3 8P',
    generation: '8P (2003–2012)',
    photoUrl: '/assets/aistudio/1796409315812_6b4fbfb9.jpg',
    bodyType: 'hatchback',
    drive: 'FWD',
    minPrice: 9000,
    maxPrice: 22000,
    yearFrom: 2004,
    yearTo: 2012,
    monthlyUpkeepBase: 510,
    wmiPrefix: 'WAU',
    engines: [
      { label: '1.6 MPI (102 KM)', displacementCc: 1595, hp: 102, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.65 },
      { label: '1.4 TFSI (125 KM)', displacementCc: 1390, hp: 125, fuels: ['Benzyna'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna S tronic'], tierScore: 0.72 },
      { label: '2.0 TFSI (200 KM)', displacementCc: 1984, hp: 200, fuels: ['Benzyna'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna S tronic'], tierScore: 0.95 },
      { label: '1.9 TDI (105 KM)', displacementCc: 1896, hp: 105, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.85 },
      { label: '2.0 TDI CR (140 KM)', displacementCc: 1968, hp: 140, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna S tronic'], tierScore: 0.9 },
    ],
    baseEquipment: EQUIP_TIER_4_BASE,
    equipmentPool: [...EQUIP_TIER_4_POOL, 'Pakiet S-Line'],
  },
  {
    id: 'used_audi_a4_b7',
    tier: 4,
    tierLabel: 'Lepsze auta i klasa premium',
    brand: 'Audi',
    modelName: 'A4 B7',
    generation: 'B7 (2004–2008)',
    photoUrl: '/assets/aistudio/1796409317050_99244033.jpg',
    bodyType: 'sedan',
    drive: 'FWD',
    minPrice: 8000,
    maxPrice: 18000,
    yearFrom: 2004,
    yearTo: 2008,
    monthlyUpkeepBase: 560,
    wmiPrefix: 'WAU',
    engines: [
      { label: '1.8T (163 KM)', displacementCc: 1781, hp: 163, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa', 'Automatyczna Multitronic'], tierScore: 0.9 },
      { label: '2.0 ALT (130 KM)', displacementCc: 1984, hp: 130, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.55 },
      { label: '1.9 TDI (115 KM)', displacementCc: 1896, hp: 115, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.82 },
      { label: '2.0 TDI (140 KM)', displacementCc: 1968, hp: 140, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Multitronic'], tierScore: 0.78 },
      { label: '3.0 TDI V6 quattro (233 KM)', displacementCc: 2967, hp: 233, fuels: ['Diesel'], gearboxes: ['Automatyczna Tiptronic', 'Manualna 6-biegowa'], tierScore: 0.96 },
    ],
    baseEquipment: EQUIP_TIER_4_BASE,
    equipmentPool: [...EQUIP_TIER_4_POOL, 'Pakiet S-Line'],
  },
  {
    id: 'used_audi_a6_c6',
    tier: 4,
    tierLabel: 'Lepsze auta i klasa premium',
    brand: 'Audi',
    modelName: 'A6 C6',
    generation: 'C6 (2004–2011)',
    photoUrl: '/assets/aistudio/1796409318708_304ce272.jpg',
    bodyType: 'sedan',
    drive: 'AWD',
    minPrice: 9000,
    maxPrice: 22000,
    yearFrom: 2004,
    yearTo: 2011,
    monthlyUpkeepBase: 680,
    wmiPrefix: 'WAU',
    engines: [
      { label: '2.4 V6 (177 KM)', displacementCc: 2393, hp: 177, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Multitronic'], tierScore: 0.72 },
      { label: '2.0 TFSI (170 KM)', displacementCc: 1984, hp: 170, fuels: ['Benzyna'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Multitronic'], tierScore: 0.68 },
      { label: '2.0 TDI (170 KM)', displacementCc: 1968, hp: 170, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Multitronic'], tierScore: 0.82 },
      { label: '2.7 TDI V6 (190 KM)', displacementCc: 2698, hp: 190, fuels: ['Diesel'], gearboxes: ['Automatyczna Tiptronic', 'Manualna 6-biegowa'], tierScore: 0.85 },
      { label: '3.0 TDI V6 quattro (240 KM)', displacementCc: 2967, hp: 240, fuels: ['Diesel'], gearboxes: ['Automatyczna Tiptronic'], tierScore: 0.96 },
    ],
    baseEquipment: EQUIP_TIER_4_BASE,
    equipmentPool: [...EQUIP_TIER_4_POOL, 'System MMI', 'Nagłośnienie BOSE'],
  },
  {
    id: 'used_lexus_is250',
    tier: 4,
    tierLabel: 'Lepsze auta i klasa premium',
    brand: 'Lexus',
    modelName: 'IS 250',
    generation: 'XE20 (2005–2013)',
    photoUrl: '/assets/aistudio/1796409319915_bc4b4594.jpg',
    bodyType: 'sedan',
    drive: 'RWD',
    minPrice: 17000,
    maxPrice: 32000,
    yearFrom: 2006,
    yearTo: 2013,
    monthlyUpkeepBase: 620,
    wmiPrefix: 'JTH',
    engines: [
      { label: '2.5 V6 (208 KM)', displacementCc: 2499, hp: 208, fuels: ['Benzyna'], gearboxes: ['Automatyczna 6-biegowa', 'Manualna 6-biegowa'], tierScore: 0.9 },
    ],
    baseEquipment: [...EQUIP_TIER_4_BASE, 'Dostęp bezkluczykowy Smart Key'],
    equipmentPool: [...EQUIP_TIER_4_POOL, 'Nagłośnienie Mark Levinson', 'Wentylowane fotele', 'Kamera cofania'],
  },

  // =========================================================================
  // 5. DROŻSZE SAMOCHODY PREMIUM (41–50)
  // =========================================================================
  {
    id: 'used_bmw_5_f10',
    tier: 5,
    tierLabel: 'Droższe samochody premium',
    brand: 'BMW',
    modelName: 'Seria 5 F10',
    generation: 'F10 (2010–2017)',
    photoUrl: '/assets/aistudio/1796409321461_00c5e88c.jpg',
    bodyType: 'sedan',
    drive: 'RWD',
    minPrice: 25000,
    maxPrice: 55000,
    yearFrom: 2010,
    yearTo: 2017,
    monthlyUpkeepBase: 860,
    wmiPrefix: 'WBA',
    engines: [
      { label: '520i 2.0 (184 KM)', displacementCc: 1997, hp: 184, fuels: ['Benzyna'], gearboxes: ['Automatyczna ZF 8HP', 'Manualna 6-biegowa'], tierScore: 0.65 },
      { label: '528i 2.0 (245 KM)', displacementCc: 1997, hp: 245, fuels: ['Benzyna'], gearboxes: ['Automatyczna ZF 8HP'], tierScore: 0.8 },
      { label: '535i 3.0 R6 (306 KM)', displacementCc: 2979, hp: 306, fuels: ['Benzyna'], gearboxes: ['Automatyczna ZF 8HP'], tierScore: 0.96 },
      { label: '520d 2.0 (190 KM)', displacementCc: 1995, hp: 190, fuels: ['Diesel'], gearboxes: ['Automatyczna ZF 8HP', 'Manualna 6-biegowa'], tierScore: 0.82 },
      { label: '530d 3.0 R6 (258 KM)', displacementCc: 2993, hp: 258, fuels: ['Diesel'], gearboxes: ['Automatyczna ZF 8HP'], tierScore: 0.98 },
    ],
    baseEquipment: EQUIP_TIER_5_BASE,
    equipmentPool: EQUIP_TIER_5_POOL,
  },
  {
    id: 'used_bmw_7_f01',
    tier: 5,
    tierLabel: 'Droższe samochody premium',
    brand: 'BMW',
    modelName: 'Seria 7 F01',
    generation: 'F01 (2008–2015)',
    photoUrl: '/assets/aistudio/1796409322660_d875b18b.jpg',
    bodyType: 'sedan',
    drive: 'RWD',
    minPrice: 25000,
    maxPrice: 55000,
    yearFrom: 2009,
    yearTo: 2015,
    monthlyUpkeepBase: 1120,
    wmiPrefix: 'WBA',
    engines: [
      { label: '740i 3.0 R6 (326 KM)', displacementCc: 2979, hp: 326, fuels: ['Benzyna'], gearboxes: ['Automatyczna Steptronic'], tierScore: 0.88 },
      { label: '750i 4.4 V8 (407 KM)', displacementCc: 4395, hp: 407, fuels: ['Benzyna'], gearboxes: ['Automatyczna Steptronic'], tierScore: 0.82 },
      { label: '730d 3.0 R6 (258 KM)', displacementCc: 2993, hp: 258, fuels: ['Diesel'], gearboxes: ['Automatyczna Steptronic'], tierScore: 0.95 },
      { label: '740d 3.0 R6 (313 KM)', displacementCc: 2993, hp: 313, fuels: ['Diesel'], gearboxes: ['Automatyczna Steptronic'], tierScore: 0.98 },
    ],
    baseEquipment: EQUIP_TIER_5_BASE,
    equipmentPool: EQUIP_TIER_5_POOL,
  },
  {
    id: 'used_mercedes_e_w212',
    tier: 5,
    tierLabel: 'Droższe samochody premium',
    brand: 'Mercedes-Benz',
    modelName: 'Klasa E W212',
    generation: 'W212 (2009–2016)',
    photoUrl: '/assets/aistudio/1796409324540_18d058c7.jpg',
    bodyType: 'sedan',
    drive: 'RWD',
    minPrice: 25000,
    maxPrice: 55000,
    yearFrom: 2009,
    yearTo: 2016,
    monthlyUpkeepBase: 860,
    wmiPrefix: 'WDD',
    engines: [
      { label: 'E200 CGI 2.0 (184 KM)', displacementCc: 1991, hp: 184, fuels: ['Benzyna'], gearboxes: ['Automatyczna 7G-Tronic', 'Manualna 6-biegowa'], tierScore: 0.72 },
      { label: 'E350 3.5 V6 (306 KM)', displacementCc: 3498, hp: 306, fuels: ['Benzyna'], gearboxes: ['Automatyczna 7G-Tronic'], tierScore: 0.94 },
      { label: 'E220 CDI 2.1 (170 KM)', displacementCc: 2143, hp: 170, fuels: ['Diesel'], gearboxes: ['Automatyczna 7G-Tronic', 'Manualna 6-biegowa'], tierScore: 0.85 },
      { label: 'E250 CDI 2.1 (204 KM)', displacementCc: 2143, hp: 204, fuels: ['Diesel'], gearboxes: ['Automatyczna 7G-Tronic'], tierScore: 0.9 },
      { label: 'E350 CDI 3.0 V6 (258 KM)', displacementCc: 2987, hp: 258, fuels: ['Diesel'], gearboxes: ['Automatyczna 7G-Tronic'], tierScore: 0.98 },
    ],
    baseEquipment: EQUIP_TIER_5_BASE,
    equipmentPool: EQUIP_TIER_5_POOL,
  },
  {
    id: 'used_mercedes_s_w221',
    tier: 5,
    tierLabel: 'Droższe samochody premium',
    brand: 'Mercedes-Benz',
    modelName: 'Klasa S W221',
    generation: 'W221 (2005–2013)',
    photoUrl: '/assets/aistudio/1796409326029_83be8425.jpg',
    bodyType: 'sedan',
    drive: 'RWD',
    minPrice: 22000,
    maxPrice: 50000,
    yearFrom: 2006,
    yearTo: 2013,
    monthlyUpkeepBase: 1180,
    wmiPrefix: 'WDD',
    engines: [
      { label: 'S350 3.5 V6 (272 KM)', displacementCc: 3498, hp: 272, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Automatyczna 7G-Tronic'], tierScore: 0.82 },
      { label: 'S500 5.5 V8 (388 KM)', displacementCc: 5461, hp: 388, fuels: ['Benzyna', 'Benzyna + LPG'], gearboxes: ['Automatyczna 7G-Tronic'], tierScore: 0.96 },
      { label: 'S350 CDI 3.0 V6 (258 KM)', displacementCc: 2987, hp: 258, fuels: ['Diesel'], gearboxes: ['Automatyczna 7G-Tronic'], tierScore: 0.94 },
      { label: 'S400 Hybrid 3.5 V6 (299 KM)', displacementCc: 3498, hp: 299, fuels: ['Hybryda'], gearboxes: ['Automatyczna 7G-Tronic'], tierScore: 0.78 },
    ],
    baseEquipment: EQUIP_TIER_5_BASE,
    equipmentPool: EQUIP_TIER_5_POOL,
  },
  {
    id: 'used_audi_a5_8t',
    tier: 5,
    tierLabel: 'Droższe samochody premium',
    brand: 'Audi',
    modelName: 'A5 8T',
    generation: '8T (2007–2016)',
    photoUrl: '/assets/aistudio/1796409327725_cb7dc943.jpg',
    bodyType: 'coupe',
    drive: 'AWD',
    minPrice: 20000,
    maxPrice: 40000,
    yearFrom: 2008,
    yearTo: 2016,
    monthlyUpkeepBase: 760,
    wmiPrefix: 'WAU',
    engines: [
      { label: '1.8 TFSI (170 KM)', displacementCc: 1798, hp: 170, fuels: ['Benzyna'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Multitronic'], tierScore: 0.68 },
      { label: '2.0 TFSI quattro (225 KM)', displacementCc: 1984, hp: 225, fuels: ['Benzyna'], gearboxes: ['Automatyczna S tronic', 'Manualna 6-biegowa'], tierScore: 0.9 },
      { label: '2.0 TDI (177 KM)', displacementCc: 1968, hp: 177, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna S tronic'], tierScore: 0.85 },
      { label: '3.0 TDI V6 quattro (245 KM)', displacementCc: 2967, hp: 245, fuels: ['Diesel'], gearboxes: ['Automatyczna S tronic'], tierScore: 0.98 },
    ],
    baseEquipment: EQUIP_TIER_5_BASE,
    equipmentPool: EQUIP_TIER_5_POOL,
  },
  {
    id: 'used_audi_a6_c7',
    tier: 5,
    tierLabel: 'Droższe samochody premium',
    brand: 'Audi',
    modelName: 'A6 C7',
    generation: 'C7 (2011–2018)',
    photoUrl: '/assets/aistudio/1796409328919_6feeae2d.jpg',
    bodyType: 'sedan',
    drive: 'AWD',
    minPrice: 25000,
    maxPrice: 55000,
    yearFrom: 2011,
    yearTo: 2018,
    monthlyUpkeepBase: 890,
    wmiPrefix: 'WAU',
    engines: [
      { label: '2.0 TFSI (252 KM)', displacementCc: 1984, hp: 252, fuels: ['Benzyna'], gearboxes: ['Automatyczna S tronic'], tierScore: 0.82 },
      { label: '3.0 TFSI V6 quattro (333 KM)', displacementCc: 2995, hp: 333, fuels: ['Benzyna'], gearboxes: ['Automatyczna S tronic'], tierScore: 0.96 },
      { label: '2.0 TDI ultra (190 KM)', displacementCc: 1968, hp: 190, fuels: ['Diesel'], gearboxes: ['Automatyczna S tronic', 'Manualna 6-biegowa'], tierScore: 0.84 },
      { label: '3.0 TDI V6 quattro (272 KM)', displacementCc: 2967, hp: 272, fuels: ['Diesel'], gearboxes: ['Automatyczna S tronic'], tierScore: 0.98 },
    ],
    baseEquipment: EQUIP_TIER_5_BASE,
    equipmentPool: EQUIP_TIER_5_POOL,
  },
  {
    id: 'used_audi_a7_c7',
    tier: 5,
    tierLabel: 'Droższe samochody premium',
    brand: 'Audi',
    modelName: 'A7 C7',
    generation: 'C7 (2010–2018)',
    photoUrl: '/assets/aistudio/1796409330227_ae62048c.jpg',
    bodyType: 'coupe',
    drive: 'AWD',
    minPrice: 35000,
    maxPrice: 65000,
    yearFrom: 2011,
    yearTo: 2018,
    monthlyUpkeepBase: 980,
    wmiPrefix: 'WAU',
    engines: [
      { label: '2.8 FSI V6 quattro (204 KM)', displacementCc: 2773, hp: 204, fuels: ['Benzyna'], gearboxes: ['Automatyczna S tronic'], tierScore: 0.7 },
      { label: '3.0 TFSI V6 quattro (333 KM)', displacementCc: 2995, hp: 333, fuels: ['Benzyna'], gearboxes: ['Automatyczna S tronic'], tierScore: 0.95 },
      { label: '3.0 TDI V6 quattro (245 KM)', displacementCc: 2967, hp: 245, fuels: ['Diesel'], gearboxes: ['Automatyczna S tronic'], tierScore: 0.88 },
      { label: '3.0 TDI BiTurbo V6 (320 KM)', displacementCc: 2967, hp: 320, fuels: ['Diesel'], gearboxes: ['Automatyczna Tiptronic'], tierScore: 0.99 },
    ],
    baseEquipment: EQUIP_TIER_5_BASE,
    equipmentPool: EQUIP_TIER_5_POOL,
  },
  {
    id: 'used_porsche_cayenne_958',
    tier: 5,
    tierLabel: 'Droższe samochody premium',
    brand: 'Porsche',
    modelName: 'Cayenne 958',
    generation: '958 (2010–2017)',
    photoUrl: '/assets/aistudio/1796409331415_1fae0c10.jpg',
    bodyType: 'suv',
    drive: 'AWD',
    minPrice: 35000,
    maxPrice: 85000,
    yearFrom: 2010,
    yearTo: 2017,
    monthlyUpkeepBase: 1380,
    wmiPrefix: 'WP1',
    engines: [
      { label: '3.6 V6 (300 KM)', displacementCc: 3598, hp: 300, fuels: ['Benzyna'], gearboxes: ['Automatyczna Tiptronic S'], tierScore: 0.75 },
      { label: '4.8 V8 S (400 KM)', displacementCc: 4806, hp: 400, fuels: ['Benzyna'], gearboxes: ['Automatyczna Tiptronic S'], tierScore: 0.9 },
      { label: '4.8 V8 Turbo (500 KM)', displacementCc: 4806, hp: 500, fuels: ['Benzyna'], gearboxes: ['Automatyczna Tiptronic S'], tierScore: 1.0 },
      { label: '3.0 V6 Diesel (262 KM)', displacementCc: 2967, hp: 262, fuels: ['Diesel'], gearboxes: ['Automatyczna Tiptronic S'], tierScore: 0.88 },
      { label: '3.0 S E-Hybrid (416 KM)', displacementCc: 2995, hp: 416, fuels: ['Hybryda'], gearboxes: ['Automatyczna Tiptronic S'], tierScore: 0.92 },
    ],
    baseEquipment: EQUIP_TIER_5_BASE,
    equipmentPool: EQUIP_TIER_5_POOL,
  },
  {
    id: 'used_bmw_x5_f15',
    tier: 5,
    tierLabel: 'Droższe samochody premium',
    brand: 'BMW',
    modelName: 'X5 F15',
    generation: 'F15 (2013–2018)',
    photoUrl: '/assets/aistudio/1796409333200_c1b7b803.jpg',
    bodyType: 'suv',
    drive: 'AWD',
    minPrice: 50000,
    maxPrice: 100000,
    yearFrom: 2013,
    yearTo: 2018,
    monthlyUpkeepBase: 1290,
    wmiPrefix: 'WBA',
    engines: [
      { label: 'xDrive35i 3.0 R6 (306 KM)', displacementCc: 2979, hp: 306, fuels: ['Benzyna'], gearboxes: ['Automatyczna ZF 8HP'], tierScore: 0.88 },
      { label: 'xDrive25d 2.0 (231 KM)', displacementCc: 1995, hp: 231, fuels: ['Diesel'], gearboxes: ['Automatyczna ZF 8HP'], tierScore: 0.72 },
      { label: 'xDrive30d 3.0 R6 (258 KM)', displacementCc: 2993, hp: 258, fuels: ['Diesel'], gearboxes: ['Automatyczna ZF 8HP'], tierScore: 0.94 },
      { label: 'xDrive40d 3.0 R6 (313 KM)', displacementCc: 2993, hp: 313, fuels: ['Diesel'], gearboxes: ['Automatyczna ZF 8HP'], tierScore: 0.98 },
      { label: 'xDrive40e 2.0 (313 KM)', displacementCc: 1997, hp: 313, fuels: ['Hybryda'], gearboxes: ['Automatyczna ZF 8HP'], tierScore: 0.86 },
    ],
    baseEquipment: EQUIP_TIER_5_BASE,
    equipmentPool: EQUIP_TIER_5_POOL,
  },
  {
    id: 'used_audi_q7_4m',
    tier: 5,
    tierLabel: 'Droższe samochody premium',
    brand: 'Audi',
    modelName: 'Q7 4M',
    generation: '4M (2015–2024)',
    photoUrl: '/assets/aistudio/1796409334419_9ff6aa09.jpg',
    bodyType: 'suv',
    drive: 'AWD',
    minPrice: 65000,
    maxPrice: 130000,
    yearFrom: 2015,
    yearTo: 2022,
    monthlyUpkeepBase: 1450,
    wmiPrefix: 'WAU',
    engines: [
      { label: '3.0 TFSI V6 quattro (333 KM)', displacementCc: 2995, hp: 333, fuels: ['Benzyna'], gearboxes: ['Automatyczna Tiptronic 8-biegowa'], tierScore: 0.9 },
      { label: '3.0 TDI V6 quattro (218 KM)', displacementCc: 2967, hp: 218, fuels: ['Diesel'], gearboxes: ['Automatyczna Tiptronic 8-biegowa'], tierScore: 0.75 },
      { label: '3.0 TDI V6 quattro (272 KM)', displacementCc: 2967, hp: 272, fuels: ['Diesel'], gearboxes: ['Automatyczna Tiptronic 8-biegowa'], tierScore: 0.94 },
      { label: '50 TDI V6 quattro (286 KM)', displacementCc: 2967, hp: 286, fuels: ['Diesel'], gearboxes: ['Automatyczna Tiptronic 8-biegowa'], tierScore: 0.98 },
      { label: '3.0 TDI e-tron quattro (373 KM)', displacementCc: 2967, hp: 373, fuels: ['Hybryda'], gearboxes: ['Automatyczna Tiptronic 8-biegowa'], tierScore: 0.95 },
    ],
    baseEquipment: EQUIP_TIER_5_BASE,
    equipmentPool: EQUIP_TIER_5_POOL,
  },
  {
    id: 'used_vw_transporter_t5',
    tier: 2,
    tierLabel: 'Budżetowe auta użytkowe / dostawcze',
    brand: 'Volkswagen',
    modelName: 'Transporter T5 Furgon',
    generation: 'T5 (2005–2015)',
    photoUrl: '/assets/aistudio/1796409334419_9ff6aa09.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    minPrice: 22000,
    maxPrice: 44000,
    yearFrom: 2006,
    yearTo: 2014,
    monthlyUpkeepBase: 640,
    wmiPrefix: 'WV1',
    engines: [
      { label: '1.9 TDI (102 KM)', displacementCc: 1896, hp: 102, fuels: ['Diesel'], gearboxes: ['Manualna 5-biegowa'], tierScore: 0.72 },
      { label: '2.0 TDI (140 KM)', displacementCc: 1968, hp: 140, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.88 },
    ],
    baseEquipment: EQUIP_TIER_2_BASE,
    equipmentPool: EQUIP_TIER_2_POOL,
  },
  {
    id: 'used_renault_master_3',
    tier: 3,
    tierLabel: 'Dostawcze busy transportowe',
    brand: 'Renault',
    modelName: 'Master III Furgon L2H2',
    generation: 'III (2011–2021)',
    photoUrl: '/assets/aistudio/1796409334419_9ff6aa09.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    minPrice: 32000,
    maxPrice: 68000,
    yearFrom: 2012,
    yearTo: 2020,
    monthlyUpkeepBase: 760,
    wmiPrefix: 'VF1',
    engines: [
      { label: '2.3 dCi (125 KM)', displacementCc: 2299, hp: 125, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.78 },
      { label: '2.3 dCi TwinTurbo (165 KM)', displacementCc: 2299, hp: 165, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.92 },
    ],
    baseEquipment: EQUIP_TIER_3_BASE,
    equipmentPool: EQUIP_TIER_3_POOL,
  },
  {
    id: 'used_fiat_ducato_250',
    tier: 2,
    tierLabel: 'Budżetowe auta użytkowe / dostawcze',
    brand: 'Fiat',
    modelName: 'Ducato Furgon 2.3 MultiJet',
    generation: 'X250 (2008–2017)',
    photoUrl: '/assets/aistudio/1796409334419_9ff6aa09.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    minPrice: 19500,
    maxPrice: 39000,
    yearFrom: 2008,
    yearTo: 2016,
    monthlyUpkeepBase: 610,
    wmiPrefix: 'ZFA',
    engines: [
      { label: '2.3 MultiJet (130 KM)', displacementCc: 2287, hp: 130, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.85 },
      { label: '3.0 MultiJet (177 KM)', displacementCc: 2999, hp: 177, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.95 },
    ],
    baseEquipment: EQUIP_TIER_2_BASE,
    equipmentPool: EQUIP_TIER_2_POOL,
  },
  // =========================================================================
  // 8 MODELI SAMOCHODÓW DOSTAWCZYCH NA OLX (2012–2023)
  // =========================================================================
  {
    id: 'used_van_ford_transit',
    tier: 5,
    tierLabel: 'Samochody dostawcze (Furgony 3,5 t)',
    brand: 'Ford',
    modelName: 'Transit',
    generation: 'V363 Furgon (2013–2023)',
    photoUrl: '/assets/cars/van_ford_transit.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    allowedDrives: ['FWD', 'RWD', 'AWD'],
    isDeliveryVan: true,
    cargoVariants: [
      { code: 'L2H2', gvwKg: 3300, payloadKg: 1180, cargoVolumeM3: 10.0 },
      { code: 'L3H2', gvwKg: 3500, payloadKg: 1340, cargoVolumeM3: 11.5 },
      { code: 'L3H3', gvwKg: 3500, payloadKg: 1270, cargoVolumeM3: 13.0 },
      { code: 'L4H3', gvwKg: 3500, payloadKg: 1150, cargoVolumeM3: 15.1 },
    ],
    minPrice: 36000,
    maxPrice: 126000,
    yearFrom: 2013,
    yearTo: 2023,
    monthlyUpkeepBase: 860,
    wmiPrefix: 'WF0',
    engines: [
      { label: '2.2 TDCi (125 KM)', displacementCc: 2198, hp: 125, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.45 },
      { label: '2.2 TDCi (155 KM)', displacementCc: 2198, hp: 155, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.65 },
      { label: '2.0 EcoBlue (130 KM)', displacementCc: 1995, hp: 130, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.78 },
      { label: '2.0 EcoBlue (170 KM)', displacementCc: 1995, hp: 170, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna 6-biegowa SelectShift'], tierScore: 0.96 },
    ],
    baseEquipment: EQUIP_VAN_BASE,
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_mb_sprinter',
    tier: 5,
    tierLabel: 'Samochody dostawcze (Furgony 3,5 t)',
    brand: 'Mercedes-Benz',
    modelName: 'Sprinter',
    generation: 'W906 / W907 Furgon (2012–2023)',
    photoUrl: '/assets/cars/van_mb_sprinter.jpg',
    bodyType: 'boxy_suv',
    drive: 'RWD',
    allowedDrives: ['RWD', 'FWD', 'AWD'],
    isDeliveryVan: true,
    cargoVariants: [
      { code: '314/316 L2H2', gvwKg: 3500, payloadKg: 1280, cargoVolumeM3: 10.5 },
      { code: '316/317 L3H2', gvwKg: 3500, payloadKg: 1210, cargoVolumeM3: 14.0 },
      { code: '319 L4H2 Extra Long', gvwKg: 3500, payloadKg: 1120, cargoVolumeM3: 15.5 },
    ],
    minPrice: 44000,
    maxPrice: 158000,
    yearFrom: 2012,
    yearTo: 2023,
    monthlyUpkeepBase: 980,
    wmiPrefix: 'WDB',
    engines: [
      { label: '2.1 CDI (143 KM)', displacementCc: 2143, hp: 143, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.52 },
      { label: '2.1 CDI (163 KM)', displacementCc: 2143, hp: 163, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna 7G-Tronic Plus'], tierScore: 0.74 },
      { label: '2.0 CDI (170 KM)', displacementCc: 1950, hp: 170, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna 9G-Tronic'], tierScore: 0.88 },
      { label: '3.0 V6 CDI (190 KM)', displacementCc: 2987, hp: 190, fuels: ['Diesel'], gearboxes: ['Automatyczna 7G-Tronic Plus'], tierScore: 1.0 },
    ],
    baseEquipment: EQUIP_VAN_BASE,
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_man_tge',
    tier: 5,
    tierLabel: 'Samochody dostawcze (Furgony 3,5 t)',
    brand: 'MAN',
    modelName: 'TGE',
    generation: 'Furgon 3.140 / 3.180 (2017–2024)',
    photoUrl: '/assets/aistudio/1796865250736_7860c5ec.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    allowedDrives: ['FWD', 'RWD', 'AWD'],
    isDeliveryVan: true,
    cargoVariants: [
      {
        code: 'L3H2',
        gvwKg: 3500,
        payloadKg: 1380,
        cargoLengthM: 3.45,
        cargoWidthM: 1.83,
        cargoHeightM: 1.72,
        cargoVolumeM3: 10.86,
        catalogVolumeNote: 'ok. 11,3 m³ wg katalogu',
      },
      {
        code: 'L3H3',
        gvwKg: 3500,
        payloadKg: 1320,
        cargoLengthM: 3.45,
        cargoWidthM: 1.83,
        cargoHeightM: 1.96,
        cargoVolumeM3: 12.37,
      },
      {
        code: 'L4H3',
        gvwKg: 3500,
        payloadKg: 1210,
        cargoLengthM: 4.30,
        cargoWidthM: 1.83,
        cargoHeightM: 1.96,
        cargoVolumeM3: 15.42,
        catalogVolumeNote: 'ok. 14,4 m³ przestrzeni użytkowej',
      },
    ],
    minPrice: 68000,
    maxPrice: 158000,
    yearFrom: 2017,
    yearTo: 2024,
    monthlyUpkeepBase: 940,
    wmiPrefix: 'WMA',
    engines: [
      { label: '2.0 TDI (140 KM)', displacementCc: 1968, hp: 140, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.65 },
      { label: '2.0 TDI (177 KM)', displacementCc: 1968, hp: 177, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna 8-biegowa'], tierScore: 0.96 },
    ],
    baseEquipment: EQUIP_VAN_BASE,
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_iveco_daily',
    tier: 5,
    tierLabel: 'Samochody dostawcze (Furgony 3,5 t)',
    brand: 'IVECO',
    modelName: 'Daily',
    generation: 'VI / VII 35S Furgon (2012–2023)',
    photoUrl: '/assets/cars/van_iveco_daily.jpg',
    bodyType: 'boxy_suv',
    drive: 'RWD',
    allowedDrives: ['RWD'],
    isDeliveryVan: true,
    cargoVariants: [
      { code: '35S14 L2H2', gvwKg: 3500, payloadKg: 1240, cargoVolumeM3: 12.0 },
      { code: '35S16 L3H2', gvwKg: 3500, payloadKg: 1180, cargoVolumeM3: 16.0 },
      { code: '35S18/21 L4H3 Maxi', gvwKg: 3500, payloadKg: 1090, cargoVolumeM3: 18.0 },
    ],
    minPrice: 38000,
    maxPrice: 148000,
    yearFrom: 2012,
    yearTo: 2023,
    monthlyUpkeepBase: 920,
    wmiPrefix: 'ZCF',
    engines: [
      { label: '2.3 HPI (136 KM)', displacementCc: 2287, hp: 136, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.50 },
      { label: '2.3 HPT (156 KM)', displacementCc: 2287, hp: 156, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Hi-Matic 8-biegowa'], tierScore: 0.72 },
      { label: '3.0 HPI (180 KM)', displacementCc: 2998, hp: 180, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna Hi-Matic 8-biegowa'], tierScore: 0.90 },
      { label: '3.0 HPT (207 KM)', displacementCc: 2998, hp: 207, fuels: ['Diesel'], gearboxes: ['Automatyczna Hi-Matic 8-biegowa'], tierScore: 1.0 },
    ],
    baseEquipment: EQUIP_VAN_BASE,
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_fiat_ducato',
    tier: 4,
    tierLabel: 'Samochody dostawcze (Furgony 3,5 t)',
    brand: 'Fiat',
    modelName: 'Ducato',
    generation: 'X250 / X290 Furgon (2012–2023)',
    photoUrl: '/assets/cars/van_fiat_ducato.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    allowedDrives: ['FWD'],
    isDeliveryVan: true,
    cargoVariants: [
      { code: 'L2H2', gvwKg: 3500, payloadKg: 1410, cargoVolumeM3: 11.5 },
      { code: 'L3H2', gvwKg: 3500, payloadKg: 1350, cargoVolumeM3: 13.0 },
      { code: 'L4H2 Maxi', gvwKg: 3500, payloadKg: 1270, cargoVolumeM3: 15.0 },
      { code: 'L4H3 Maxi', gvwKg: 3500, payloadKg: 1210, cargoVolumeM3: 17.0 },
    ],
    minPrice: 31000,
    maxPrice: 118000,
    yearFrom: 2012,
    yearTo: 2023,
    monthlyUpkeepBase: 790,
    wmiPrefix: 'ZFA',
    engines: [
      { label: '2.3 MultiJet (130 KM)', displacementCc: 2287, hp: 130, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.50 },
      { label: '2.3 MultiJet II (150 KM)', displacementCc: 2287, hp: 150, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.72 },
      { label: '2.2 MultiJet3 (140 KM)', displacementCc: 2184, hp: 140, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna 9-biegowa'], tierScore: 0.80 },
      { label: '2.2 MultiJet3 (180 KM)', displacementCc: 2184, hp: 180, fuels: ['Diesel'], gearboxes: ['Automatyczna 9-biegowa'], tierScore: 0.96 },
      { label: '3.0 MultiJet (177 KM)', displacementCc: 2999, hp: 177, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.90 },
    ],
    baseEquipment: EQUIP_VAN_BASE,
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_peugeot_boxer',
    tier: 4,
    tierLabel: 'Samochody dostawcze (Furgony 3,5 t)',
    brand: 'Peugeot',
    modelName: 'Boxer',
    generation: 'II FL Furgon (2012–2023)',
    photoUrl: '/assets/cars/van_peugeot_boxer.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    allowedDrives: ['FWD'],
    isDeliveryVan: true,
    cargoVariants: [
      { code: '335 L2H2', gvwKg: 3500, payloadKg: 1420, cargoVolumeM3: 11.5 },
      { code: '335 L3H2', gvwKg: 3500, payloadKg: 1360, cargoVolumeM3: 13.0 },
      { code: '435 L4H2', gvwKg: 3500, payloadKg: 1280, cargoVolumeM3: 15.0 },
      { code: '435 L4H3', gvwKg: 3500, payloadKg: 1220, cargoVolumeM3: 17.0 },
    ],
    minPrice: 29500,
    maxPrice: 112000,
    yearFrom: 2012,
    yearTo: 2023,
    monthlyUpkeepBase: 770,
    wmiPrefix: 'VF3',
    engines: [
      { label: '2.2 HDi (130 KM)', displacementCc: 2198, hp: 130, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.50 },
      { label: '2.2 HDi (150 KM)', displacementCc: 2198, hp: 150, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.72 },
      { label: '2.0 BlueHDi (163 KM)', displacementCc: 1997, hp: 163, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.85 },
      { label: '2.2 BlueHDi (165 KM)', displacementCc: 2179, hp: 165, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.94 },
    ],
    baseEquipment: EQUIP_VAN_BASE,
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_renault_master',
    tier: 4,
    tierLabel: 'Samochody dostawcze (Furgony 3,5 t)',
    brand: 'Renault',
    modelName: 'Master',
    generation: 'III / FL Furgon (2012–2023)',
    photoUrl: '/assets/cars/van_renault_master.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    allowedDrives: ['FWD', 'RWD'],
    isDeliveryVan: true,
    cargoVariants: [
      { code: 'L2H2', gvwKg: 3500, payloadKg: 1390, cargoVolumeM3: 10.8 },
      { code: 'L3H2', gvwKg: 3500, payloadKg: 1320, cargoVolumeM3: 13.0 },
      { code: 'L3H3', gvwKg: 3500, payloadKg: 1260, cargoVolumeM3: 14.8 },
      { code: 'L4H3 RWD Bliźniak', gvwKg: 3500, payloadKg: 1140, cargoVolumeM3: 17.0 },
    ],
    minPrice: 32500,
    maxPrice: 122000,
    yearFrom: 2012,
    yearTo: 2023,
    monthlyUpkeepBase: 810,
    wmiPrefix: 'VF1',
    engines: [
      { label: '2.3 dCi (135 KM)', displacementCc: 2299, hp: 135, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.52 },
      { label: '2.3 dCi (150 KM)', displacementCc: 2299, hp: 150, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.72 },
      { label: '2.3 dCi TwinTurbo (165 KM)', displacementCc: 2299, hp: 165, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Zautomatyzowana Quickshift 6'], tierScore: 0.86 },
      { label: '2.3 dCi TwinTurbo (180 KM)', displacementCc: 2299, hp: 180, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Zautomatyzowana Quickshift 6'], tierScore: 0.96 },
    ],
    baseEquipment: EQUIP_VAN_BASE,
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_vw_crafter',
    tier: 5,
    tierLabel: 'Samochody dostawcze (Furgony 3,5 t)',
    brand: 'Volkswagen',
    modelName: 'Crafter',
    generation: 'I / II (SY/SZ) Furgon (2012–2023)',
    photoUrl: '/assets/cars/van_vw_crafter.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    allowedDrives: ['FWD', 'RWD', 'AWD'],
    isDeliveryVan: true,
    cargoVariants: [
      { code: 'L3H2', gvwKg: 3500, payloadKg: 1340, cargoVolumeM3: 11.3 },
      { code: 'L4H3', gvwKg: 3500, payloadKg: 1210, cargoVolumeM3: 14.4 },
      { code: 'L5H3 Maxi', gvwKg: 3500, payloadKg: 1100, cargoVolumeM3: 16.4 },
    ],
    minPrice: 39000,
    maxPrice: 152000,
    yearFrom: 2012,
    yearTo: 2023,
    monthlyUpkeepBase: 930,
    wmiPrefix: 'WV1',
    engines: [
      { label: '2.0 TDI (136 KM)', displacementCc: 1968, hp: 136, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.50 },
      { label: '2.0 BiTDI (163 KM)', displacementCc: 1968, hp: 163, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.70 },
      { label: '2.0 TDI (140 KM)', displacementCc: 1968, hp: 140, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.80 },
      { label: '2.0 TDI (177 KM)', displacementCc: 1968, hp: 177, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna 8-biegowa'], tierScore: 0.98 },
    ],
    baseEquipment: EQUIP_VAN_BASE,
    equipmentPool: EQUIP_VAN_POOL,
  },
  // =========================================================================
  // NOWE MODELE DOSTAWCZE & PBV NA OLX (MAN eTGE, TOYOTA, KIA, MAXUS)
  // =========================================================================
  {
    id: 'used_van_man_etge',
    tier: 5,
    tierLabel: 'Samochody dostawcze (Elektryczne)',
    brand: 'MAN',
    modelName: 'eTGE',
    generation: 'Elektryczny Furgon L3H2 (2019–2024)',
    photoUrl: '/assets/aistudio/1796865252241_b439d728.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    isDeliveryVan: true,
    cargoVariants: [
      {
        code: 'L3H2 Electric',
        gvwKg: 3500,
        payloadKg: 1000,
        cargoLengthM: 3.45,
        cargoWidthM: 1.83,
        cargoHeightM: 1.72,
        cargoVolumeM3: 10.86,
        catalogVolumeNote: 'ok. 11,3 m³ wg katalogu',
      },
    ],
    minPrice: 92000,
    maxPrice: 178000,
    yearFrom: 2019,
    yearTo: 2024,
    monthlyUpkeepBase: 790,
    wmiPrefix: 'WMA',
    engines: [
      { label: 'Elektryczny 100 kW (136 KM) 35,8 kWh', displacementCc: 0, hp: 136, fuels: ['Elektryczny'], gearboxes: ['Automatyczna 1-biegowa EV'], tierScore: 0.85 },
    ],
    baseEquipment: [...EQUIP_VAN_BASE, 'Ładowarka pokładowa AC/DC CCS2'],
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_toyota_proace_city',
    tier: 4,
    tierLabel: 'Samochody dostawcze (Kompaktowe)',
    brand: 'Toyota',
    modelName: 'Proace City',
    generation: 'Furgon 1.5 D-4D (2020–2024)',
    photoUrl: '/assets/aistudio/1796865235136_afec6ff4.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    isDeliveryVan: true,
    cargoVariants: [
      {
        code: 'Standard',
        gvwKg: 2370,
        payloadKg: 980,
        cargoLengthM: 1.82,
        cargoWidthM: 1.23,
        cargoHeightM: 1.20,
        cargoVolumeM3: 2.69,
        catalogVolumeNote: 'ok. 3,3 m³ ze Smart Cargo',
      },
      {
        code: 'Long',
        gvwKg: 2400,
        payloadKg: 960,
        cargoLengthM: 2.17,
        cargoWidthM: 1.23,
        cargoHeightM: 1.20,
        cargoVolumeM3: 3.20,
        catalogVolumeNote: 'ok. 4,3 m³ ze Smart Cargo',
      },
    ],
    minPrice: 44000,
    maxPrice: 79000,
    yearFrom: 2020,
    yearTo: 2024,
    monthlyUpkeepBase: 640,
    wmiPrefix: 'YAR',
    engines: [
      { label: '1.5 D-4D (102 KM)', displacementCc: 1499, hp: 102, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.65 },
      { label: '1.5 D-4D (130 KM)', displacementCc: 1499, hp: 130, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna 8-biegowa'], tierScore: 0.92 },
    ],
    baseEquipment: EQUIP_VAN_BASE,
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_toyota_proace_city_ev',
    tier: 4,
    tierLabel: 'Samochody dostawcze (Elektryczne)',
    brand: 'Toyota',
    modelName: 'Proace City Electric',
    generation: 'Elektryczny Furgon 50 kWh (2021–2024)',
    photoUrl: '/assets/aistudio/1796865241114_72522507.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    isDeliveryVan: true,
    cargoVariants: [
      {
        code: 'Standard Electric',
        gvwKg: 2400,
        payloadKg: 780,
        cargoLengthM: 1.82,
        cargoWidthM: 1.23,
        cargoHeightM: 1.20,
        cargoVolumeM3: 2.69,
        catalogVolumeNote: 'ok. 3,3 m³ ze Smart Cargo',
      },
      {
        code: 'Long Electric',
        gvwKg: 2440,
        payloadKg: 750,
        cargoLengthM: 2.17,
        cargoWidthM: 1.23,
        cargoHeightM: 1.20,
        cargoVolumeM3: 3.20,
        catalogVolumeNote: 'ok. 4,3 m³ ze Smart Cargo',
      },
    ],
    minPrice: 66000,
    maxPrice: 114000,
    yearFrom: 2021,
    yearTo: 2024,
    monthlyUpkeepBase: 510,
    wmiPrefix: 'YAR',
    engines: [
      { label: 'Elektryczny 100 kW (136 KM) 50 kWh', displacementCc: 0, hp: 136, fuels: ['Elektryczny'], gearboxes: ['Automatyczna 1-biegowa EV'], tierScore: 0.88 },
    ],
    baseEquipment: [...EQUIP_VAN_BASE, 'Ładowanie DC 100 kW + kabel Type 2'],
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_toyota_proace',
    tier: 4,
    tierLabel: 'Samochody dostawcze (Średnie)',
    brand: 'Toyota',
    modelName: 'Proace',
    generation: 'Furgon Medium / Long (2017–2024)',
    photoUrl: '/assets/aistudio/1796865236643_b41276a6.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    isDeliveryVan: true,
    cargoVariants: [
      {
        code: 'Medium',
        gvwKg: 3100,
        payloadKg: 1350,
        cargoLengthM: 2.51,
        cargoWidthM: 1.63,
        cargoHeightM: 1.40,
        cargoVolumeM3: 5.73,
        catalogVolumeNote: 'ok. 5,3 m³ wg producenta',
      },
      {
        code: 'Long',
        gvwKg: 3100,
        payloadKg: 1320,
        cargoLengthM: 2.86,
        cargoWidthM: 1.63,
        cargoHeightM: 1.40,
        cargoVolumeM3: 6.53,
        catalogVolumeNote: 'ok. 6,1 m³ wg producenta',
      },
    ],
    minPrice: 54000,
    maxPrice: 112000,
    yearFrom: 2017,
    yearTo: 2024,
    monthlyUpkeepBase: 790,
    wmiPrefix: 'YAR',
    engines: [
      { label: '1.5 D-4D (120 KM)', displacementCc: 1499, hp: 120, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.6 },
      { label: '2.0 D-4D (145 KM)', displacementCc: 1997, hp: 145, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.85 },
      { label: '2.0 D-4D (177 KM)', displacementCc: 1997, hp: 177, fuels: ['Diesel'], gearboxes: ['Automatyczna 8-biegowa'], tierScore: 0.96 },
    ],
    baseEquipment: EQUIP_VAN_BASE,
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_toyota_proace_ev',
    tier: 5,
    tierLabel: 'Samochody dostawcze (Elektryczne)',
    brand: 'Toyota',
    modelName: 'Proace Electric',
    generation: 'Elektryczny Furgon 75 kWh (2021–2024)',
    photoUrl: '/assets/aistudio/1796865242543_b2976b7e.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    isDeliveryVan: true,
    cargoVariants: [
      {
        code: 'Medium Electric',
        gvwKg: 3100,
        payloadKg: 1050,
        cargoLengthM: 2.51,
        cargoWidthM: 1.63,
        cargoHeightM: 1.40,
        cargoVolumeM3: 5.73,
        catalogVolumeNote: 'ok. 5,3 m³ wg producenta',
      },
      {
        code: 'Long Electric',
        gvwKg: 3100,
        payloadKg: 1020,
        cargoLengthM: 2.86,
        cargoWidthM: 1.63,
        cargoHeightM: 1.40,
        cargoVolumeM3: 6.53,
        catalogVolumeNote: 'ok. 6,1 m³ wg producenta',
      },
    ],
    minPrice: 89000,
    maxPrice: 152000,
    yearFrom: 2021,
    yearTo: 2024,
    monthlyUpkeepBase: 640,
    wmiPrefix: 'YAR',
    engines: [
      { label: 'Elektryczny 100 kW (136 KM) 75 kWh', displacementCc: 0, hp: 136, fuels: ['Elektryczny'], gearboxes: ['Automatyczna 1-biegowa EV'], tierScore: 0.9 },
    ],
    baseEquipment: [...EQUIP_VAN_BASE, 'Bateria 75 kWh + ładowanie DC 100 kW'],
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_toyota_proace_max',
    tier: 5,
    tierLabel: 'Samochody dostawcze (Furgony 3,5 t)',
    brand: 'Toyota',
    modelName: 'Proace Max',
    generation: 'Duży Furgon HD (2024–2025)',
    photoUrl: '/assets/aistudio/1796865238632_293f2ad6.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    isDeliveryVan: true,
    cargoSpecsApproximate: true,
    cargoVariants: [
      {
        code: 'L2H1',
        gvwKg: 3500,
        payloadKg: 1460,
        cargoLengthM: 3.12,
        cargoWidthM: 1.87,
        cargoHeightM: 1.66,
        cargoVolumeM3: 9.68,
        cargoSpecsApproximate: true,
        catalogVolumeNote: 'ok. 10 m³ wg katalogu',
      },
      {
        code: 'L3H2',
        gvwKg: 3500,
        payloadKg: 1390,
        cargoLengthM: 3.70,
        cargoWidthM: 1.87,
        cargoHeightM: 1.93,
        cargoVolumeM3: 13.35,
        cargoSpecsApproximate: true,
        catalogVolumeNote: 'ok. 13 m³ wg katalogu',
      },
      {
        code: 'L4H3',
        gvwKg: 3500,
        payloadKg: 1310,
        cargoLengthM: 4.07,
        cargoWidthM: 1.87,
        cargoHeightM: 2.17,
        cargoVolumeM3: 16.52,
        cargoSpecsApproximate: true,
        catalogVolumeNote: 'ok. 17 m³ wg katalogu',
      },
    ],
    minPrice: 118000,
    maxPrice: 152000,
    yearFrom: 2024,
    yearTo: 2025,
    monthlyUpkeepBase: 920,
    wmiPrefix: 'YAR',
    engines: [
      { label: '2.2 D-4D (140 KM)', displacementCc: 2184, hp: 140, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.72 },
      { label: '2.2 D-4D (180 KM)', displacementCc: 2184, hp: 180, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa', 'Automatyczna 8-biegowa'], tierScore: 0.95 },
    ],
    baseEquipment: EQUIP_VAN_BASE,
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_toyota_proace_max_ev',
    tier: 5,
    tierLabel: 'Samochody dostawcze (Elektryczne)',
    brand: 'Toyota',
    modelName: 'Proace Max Electric',
    generation: 'Duży Elektryczny Furgon 110 kWh (2024–2025)',
    photoUrl: '/assets/aistudio/1796865244958_4f487142.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    isDeliveryVan: true,
    cargoSpecsApproximate: true,
    cargoVariants: [
      {
        code: 'L2H1 Electric',
        gvwKg: 3500,
        payloadKg: 1120,
        cargoLengthM: 3.12,
        cargoWidthM: 1.87,
        cargoHeightM: 1.66,
        cargoVolumeM3: 9.68,
        cargoSpecsApproximate: true,
        catalogVolumeNote: 'ok. 10 m³ wg katalogu',
      },
      {
        code: 'L3H2 Electric',
        gvwKg: 3500,
        payloadKg: 1060,
        cargoLengthM: 3.70,
        cargoWidthM: 1.87,
        cargoHeightM: 1.93,
        cargoVolumeM3: 13.35,
        cargoSpecsApproximate: true,
        catalogVolumeNote: 'ok. 13 m³ wg katalogu',
      },
      {
        code: 'L4H3 Electric',
        gvwKg: 3500,
        payloadKg: 980,
        cargoLengthM: 4.07,
        cargoWidthM: 1.87,
        cargoHeightM: 2.17,
        cargoVolumeM3: 16.52,
        cargoSpecsApproximate: true,
        catalogVolumeNote: 'ok. 17 m³ wg katalogu',
      },
    ],
    minPrice: 168000,
    maxPrice: 219000,
    yearFrom: 2024,
    yearTo: 2025,
    monthlyUpkeepBase: 790,
    wmiPrefix: 'YAR',
    engines: [
      { label: 'Elektryczny 200 kW (272 KM) 110 kWh', displacementCc: 0, hp: 272, fuels: ['Elektryczny'], gearboxes: ['Automatyczna 1-biegowa EV'], tierScore: 0.96 },
    ],
    baseEquipment: [...EQUIP_VAN_BASE, 'Bateria 110 kWh + szybkie ładowanie 150 kW'],
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_kia_pv5_cargo',
    tier: 5,
    tierLabel: 'Samochody dostawcze (Elektryczne)',
    brand: 'Kia',
    modelName: 'PV5 Cargo',
    generation: 'Elektryczny PBV Cargo (2025)',
    photoUrl: '/assets/aistudio/1796865230800_10bcd87d.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    isDeliveryVan: true,
    cargoSpecsApproximate: true,
    cargoVariants: [
      {
        code: 'Cargo Electric',
        gvwKg: 2650,
        payloadKg: 790,
        cargoLengthM: 2.25,
        cargoWidthM: 1.57,
        cargoHeightM: 1.52,
        cargoVolumeM3: 5.37,
        cargoSpecsApproximate: true,
        catalogVolumeNote: 'ok. 4,4 m³ przestrzeni użytecznej',
      },
    ],
    minPrice: 105000,
    maxPrice: 126000,
    yearFrom: 2025,
    yearTo: 2025,
    monthlyUpkeepBase: 640,
    wmiPrefix: 'KNA',
    engines: [
      { label: 'Elektryczny 120 kW (163 KM) E-GMP.S', displacementCc: 0, hp: 163, fuels: ['Elektryczny'], gearboxes: ['Automatyczna 1-biegowa EV'], tierScore: 0.92 },
    ],
    baseEquipment: [...EQUIP_VAN_BASE, 'System V2L 230 V', 'Kokpit PBV 12,9"'],
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_kia_pv5_passenger',
    tier: 5,
    tierLabel: 'Elektryczne vany osobowe (PBV)',
    brand: 'Kia',
    modelName: 'PV5 Passenger',
    generation: 'Wersja Osobowa EV (2025)',
    photoUrl: '/assets/aistudio/1796865232451_dd5fab7d.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    isDeliveryVan: false,
    isPassengerVariant: true,
    includeInVanMarket: true,
    minPrice: 124000,
    maxPrice: 146000,
    yearFrom: 2025,
    yearTo: 2025,
    monthlyUpkeepBase: 720,
    wmiPrefix: 'KNA',
    engines: [
      { label: 'Elektryczny 120 kW (163 KM) E-GMP.S', displacementCc: 0, hp: 163, fuels: ['Elektryczny'], gearboxes: ['Automatyczna 1-biegowa EV'], tierScore: 0.92 },
    ],
    baseEquipment: ['ABS / ESP / ADAS L2', '5 miejsc pasażerskich (wersja osobowa)', 'Klimatyzacja 2-strefowa', 'System V2L 230 V'],
    equipmentPool: ['Kamery 360°', 'Podgrzewane fotele i kierownica', 'Dach panoramiczny', 'Przesuwne drzwi z obu stron'],
  },
  {
    id: 'used_van_maxus_deliver_3',
    tier: 4,
    tierLabel: 'Samochody dostawcze (Elektryczne)',
    brand: 'Maxus',
    modelName: 'Deliver 3',
    generation: 'Elektryczny SWB 50 kWh (2020–2024)',
    photoUrl: '/assets/aistudio/1796865217274_9f2742f4.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    isDeliveryVan: true,
    cargoSpecsApproximate: true,
    cargoVariants: [
      {
        code: 'Cargo SWB Electric',
        gvwKg: 2550,
        payloadKg: 905,
        cargoLengthM: 2.18,
        cargoWidthM: 1.66,
        cargoHeightM: 1.33,
        cargoVolumeM3: 4.81,
        cargoSpecsApproximate: true,
        catalogVolumeNote: 'ok. 4,8 m³ wg katalogu',
      },
    ],
    minPrice: 59000,
    maxPrice: 96000,
    yearFrom: 2020,
    yearTo: 2024,
    monthlyUpkeepBase: 610,
    wmiPrefix: 'LSF',
    engines: [
      { label: 'Elektryczny 90 kW (122 KM) 50 kWh', displacementCc: 0, hp: 122, fuels: ['Elektryczny'], gearboxes: ['Automatyczna 1-biegowa EV'], tierScore: 0.85 },
    ],
    baseEquipment: [...EQUIP_VAN_BASE, 'Ładowanie DC CCS2'],
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_maxus_deliver_5',
    tier: 5,
    tierLabel: 'Samochody dostawcze (Elektryczne)',
    brand: 'Maxus',
    modelName: 'Deliver 5',
    generation: 'Średni Furgon Elektryczny 64 kWh (2024–2025)',
    photoUrl: '/assets/aistudio/1796865220192_e5a66e89.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    isDeliveryVan: true,
    cargoSpecsApproximate: true,
    cargoVariants: [
      {
        code: 'Średni Furgon Electric',
        gvwKg: 3000,
        payloadKg: 1200,
        cargoVolumeM3: 6.6,
        cargoSpecsApproximate: true,
        catalogVolumeNote: 'Wymiary orientacyjne (ok. 6,6 m³)',
      },
    ],
    minPrice: 109000,
    maxPrice: 136000,
    yearFrom: 2024,
    yearTo: 2025,
    monthlyUpkeepBase: 690,
    wmiPrefix: 'LSF',
    engines: [
      { label: 'Elektryczny 120 kW (163 KM) 64 kWh', displacementCc: 0, hp: 163, fuels: ['Elektryczny'], gearboxes: ['Automatyczna 1-biegowa EV'], tierScore: 0.9 },
    ],
    baseEquipment: [...EQUIP_VAN_BASE, 'Bateria 64 kWh + ładowanie DC 70 kW'],
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_maxus_deliver_7',
    tier: 5,
    tierLabel: 'Samochody dostawcze (Średnie)',
    brand: 'Maxus',
    modelName: 'Deliver 7',
    generation: 'Furgon 2.0 D20 Diesel (2023–2025)',
    photoUrl: '/assets/aistudio/1796865222163_40a8fbda.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    isDeliveryVan: true,
    cargoSpecsApproximate: true,
    cargoVariants: [
      {
        code: 'L2H1',
        gvwKg: 3300,
        payloadKg: 1290,
        cargoLengthM: 2.91,
        cargoWidthM: 1.80,
        cargoHeightM: 1.42,
        cargoVolumeM3: 7.44,
        cargoSpecsApproximate: true,
        catalogVolumeNote: 'ok. 6,7–9,0 m³ zależnie od wersji',
      },
    ],
    minPrice: 108000,
    maxPrice: 141000,
    yearFrom: 2023,
    yearTo: 2025,
    monthlyUpkeepBase: 880,
    wmiPrefix: 'LSF',
    engines: [
      { label: '2.0 D20 Diesel (148 KM)', displacementCc: 1996, hp: 148, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.88 },
    ],
    baseEquipment: EQUIP_VAN_BASE,
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_maxus_deliver_9',
    tier: 5,
    tierLabel: 'Samochody dostawcze (Furgony 3,5 t)',
    brand: 'Maxus',
    modelName: 'Deliver 9',
    generation: 'Duży Furgon L3H2 / L3H3 (2021–2025)',
    photoUrl: '/assets/aistudio/1796865224857_45d7419f.jpg',
    bodyType: 'boxy_suv',
    drive: 'RWD',
    isDeliveryVan: true,
    cargoSpecsApproximate: true,
    cargoVariants: [
      {
        code: 'L3H2',
        gvwKg: 3500,
        payloadKg: 1360,
        cargoLengthM: 3.41,
        cargoWidthM: 1.80,
        cargoHeightM: 1.80,
        cargoVolumeM3: 11.05,
        cargoSpecsApproximate: true,
        catalogVolumeNote: 'ok. 11,0 m³ wg producenta',
      },
      {
        code: 'L3H3',
        gvwKg: 3500,
        payloadKg: 1300,
        cargoLengthM: 3.41,
        cargoWidthM: 1.80,
        cargoHeightM: 2.05,
        cargoVolumeM3: 12.58,
        cargoSpecsApproximate: true,
        catalogVolumeNote: 'ok. 12,3 m³ wg producenta',
      },
    ],
    minPrice: 89000,
    maxPrice: 158000,
    yearFrom: 2021,
    yearTo: 2025,
    monthlyUpkeepBase: 940,
    wmiPrefix: 'LSF',
    engines: [
      { label: '2.0 TDI Diesel (150 KM)', displacementCc: 1996, hp: 150, fuels: ['Diesel'], gearboxes: ['Manualna 6-biegowa'], tierScore: 0.86 },
    ],
    baseEquipment: EQUIP_VAN_BASE,
    equipmentPool: EQUIP_VAN_POOL,
  },
  {
    id: 'used_van_maxus_edeliver_9',
    tier: 5,
    tierLabel: 'Samochody dostawcze (Elektryczne)',
    brand: 'Maxus',
    modelName: 'eDeliver 9',
    generation: 'Duży Elektryczny Furgon 88,5 kWh (2021–2025)',
    photoUrl: '/assets/aistudio/1796865224857_45d7419f.jpg',
    bodyType: 'boxy_suv',
    drive: 'FWD',
    isDeliveryVan: true,
    cargoSpecsApproximate: true,
    cargoVariants: [
      {
        code: 'L3H2 Electric',
        gvwKg: 3500,
        payloadKg: 1040,
        cargoLengthM: 3.41,
        cargoWidthM: 1.80,
        cargoHeightM: 1.80,
        cargoVolumeM3: 11.05,
        cargoSpecsApproximate: true,
        catalogVolumeNote: 'ok. 11,0 m³ wg producenta',
      },
      {
        code: 'L3H3 Electric',
        gvwKg: 3500,
        payloadKg: 980,
        cargoLengthM: 3.41,
        cargoWidthM: 1.80,
        cargoHeightM: 2.05,
        cargoVolumeM3: 12.58,
        cargoSpecsApproximate: true,
        catalogVolumeNote: 'ok. 12,3 m³ wg producenta',
      },
    ],
    minPrice: 119000,
    maxPrice: 208000,
    yearFrom: 2021,
    yearTo: 2025,
    monthlyUpkeepBase: 760,
    wmiPrefix: 'LSF',
    engines: [
      { label: 'Elektryczny 150 kW (204 KM) 88,5 kWh', displacementCc: 0, hp: 204, fuels: ['Elektryczny'], gearboxes: ['Automatyczna 1-biegowa EV'], tierScore: 0.94 },
    ],
    baseEquipment: [...EQUIP_VAN_BASE, 'Bateria 88,5 kWh + ładowanie DC 80 kW'],
    equipmentPool: EQUIP_VAN_POOL,
  },

  // --- UŻYWANE CIĘŻARÓWKI KAT. C (SOLÓWKI BEZ NACZEPY, 12 000 KG DMC) ---
  {
    id: 'used_truck_mb_atego_1224',
    tier: 5,
    tierLabel: 'Ciężarówki kat. C (bez naczepy)',
    brand: 'Mercedes-Benz',
    modelName: 'Atego 1224',
    generation: '12 t DMC · Solówka kat. C (bez naczepy)',
    photoUrl: '/assets/aistudio/1796867162792_d9635ebf.jpg',
    bodyType: 'boxy_suv',
    drive: 'RWD',
    isTruckCatC: true,
    requiredLicenseCategory: 'C',
    hasTrailer: false,
    cargoVariants: [
      {
        code: 'Kontener',
        truckBodyTypeLabel: 'Kontener',
        wheelbaseLabel: '4760 mm',
        gvwKg: 12000,
        payloadKg: 5590,
        cargoLengthM: 7.16,
        cargoWidthM: 2.47,
        cargoHeightM: 2.39,
        cargoVolumeM3: 42.27,
      },
      {
        code: 'Plandeka',
        truckBodyTypeLabel: 'Plandeka',
        wheelbaseLabel: '5360 mm',
        gvwKg: 12000,
        payloadKg: 5730,
        cargoLengthM: 7.68,
        cargoWidthM: 2.48,
        cargoHeightM: 2.60,
        cargoVolumeM3: 49.52,
      },
      {
        code: 'Chłodnia',
        truckBodyTypeLabel: 'Chłodnia',
        wheelbaseLabel: '4760 mm',
        gvwKg: 12000,
        payloadKg: 4990,
        cargoLengthM: 7.02,
        cargoWidthM: 2.42,
        cargoHeightM: 2.31,
        cargoVolumeM3: 39.24,
      },
      {
        code: 'Skrzynia otwarta',
        truckBodyTypeLabel: 'Skrzynia otwarta',
        wheelbaseLabel: '4160 mm',
        gvwKg: 12000,
        payloadKg: 6180,
        cargoLengthM: 6.38,
        cargoWidthM: 2.45,
        cargoHeightM: 0.75,
        cargoVolumeM3: 11.72,
      },
    ],
    minPrice: 72000,
    maxPrice: 148000,
    yearFrom: 2013,
    yearTo: 2021,
    monthlyUpkeepBase: 1150,
    wmiPrefix: 'WDB',
    engines: [
      {
        label: '7.7 l Diesel (OM 936 · 238 KM)',
        displacementCc: 7698,
        hp: 238,
        fuels: ['Diesel'],
        gearboxes: ['PowerShift 3 (automatyczna)'],
        tierScore: 0.9,
      },
    ],
    baseEquipment: [
      'Tachograf cyfrowy',
      'Hamulec silnikowy / retarder',
      'Winda załadunkowa 1500 kg',
      'Fotel kierowcy pneumatyczny',
      'Klimatyzacja kabinowa',
    ],
    equipmentPool: [
      'Kamera cofania',
      'Ogrzewanie postojowe Webasto',
      'Tempomat',
      'Spojler dachowy kabiny',
      'Pneumatyczne zawieszenie osi tylnej',
      'Halogeny i światła dzienne LED',
    ],
  },
  {
    id: 'used_truck_man_tgl_12220',
    tier: 5,
    tierLabel: 'Ciężarówki kat. C (bez naczepy)',
    brand: 'MAN',
    modelName: 'TGL 12.220',
    generation: '12 t DMC · Solówka kat. C (bez naczepy)',
    photoUrl: '/assets/aistudio/1796867164667_3ea1d7b1.jpg',
    bodyType: 'boxy_suv',
    drive: 'RWD',
    isTruckCatC: true,
    requiredLicenseCategory: 'C',
    hasTrailer: false,
    cargoVariants: [
      {
        code: 'Kontener',
        truckBodyTypeLabel: 'Kontener',
        wheelbaseLabel: '4500 mm',
        gvwKg: 12000,
        payloadKg: 5650,
        cargoLengthM: 6.88,
        cargoWidthM: 2.46,
        cargoHeightM: 2.36,
        cargoVolumeM3: 39.94,
      },
      {
        code: 'Plandeka',
        truckBodyTypeLabel: 'Plandeka',
        wheelbaseLabel: '4850 mm',
        gvwKg: 12000,
        payloadKg: 5810,
        cargoLengthM: 7.28,
        cargoWidthM: 2.48,
        cargoHeightM: 2.58,
        cargoVolumeM3: 46.58,
      },
      {
        code: 'Chłodnia',
        truckBodyTypeLabel: 'Chłodnia',
        wheelbaseLabel: '4500 mm',
        gvwKg: 12000,
        payloadKg: 5040,
        cargoLengthM: 6.75,
        cargoWidthM: 2.41,
        cargoHeightM: 2.28,
        cargoVolumeM3: 37.09,
      },
      {
        code: 'Skrzynia otwarta',
        truckBodyTypeLabel: 'Skrzynia otwarta',
        wheelbaseLabel: '3900 mm',
        gvwKg: 12000,
        payloadKg: 6240,
        cargoLengthM: 6.08,
        cargoWidthM: 2.44,
        cargoHeightM: 0.72,
        cargoVolumeM3: 10.68,
      },
    ],
    minPrice: 58000,
    maxPrice: 118000,
    yearFrom: 2012,
    yearTo: 2020,
    monthlyUpkeepBase: 1080,
    wmiPrefix: 'WMA',
    engines: [
      {
        label: '4.6 l Diesel (D0834 · 220 KM)',
        displacementCc: 4580,
        hp: 220,
        fuels: ['Diesel'],
        gearboxes: ['MAN TipMatic (automatyczna)', 'Manualna 6-biegowa'],
        tierScore: 0.84,
      },
    ],
    baseEquipment: [
      'Tachograf cyfrowy',
      'Hamulce pneumatyczne z ABS/EBS',
      'Fotel kierowcy komfortowy',
      'Klimatyzacja',
      'Lusterka szerokokątne podgrzewane',
    ],
    equipmentPool: [
      'Winda załadunkowa BÄR 1500 kg',
      'Ogrzewanie postojowe Eberspächer',
      'Tempomat',
      'Kabina z leżanką',
      'Blokada mechanizmu różnicowego',
    ],
  },
  {
    id: 'used_truck_iveco_eurocargo_120e22',
    tier: 5,
    tierLabel: 'Ciężarówki kat. C (bez naczepy)',
    brand: 'Iveco',
    modelName: 'Eurocargo 120E22',
    generation: '12 t DMC · Solówka kat. C (bez naczepy)',
    photoUrl: '/assets/aistudio/1796867166474_6ffa8822.jpg',
    bodyType: 'boxy_suv',
    drive: 'RWD',
    isTruckCatC: true,
    requiredLicenseCategory: 'C',
    hasTrailer: false,
    cargoVariants: [
      {
        code: 'Kontener',
        truckBodyTypeLabel: 'Kontener',
        wheelbaseLabel: '4455 mm',
        gvwKg: 12000,
        payloadKg: 5540,
        cargoLengthM: 6.96,
        cargoWidthM: 2.47,
        cargoHeightM: 2.38,
        cargoVolumeM3: 40.91,
      },
      {
        code: 'Plandeka',
        truckBodyTypeLabel: 'Plandeka',
        wheelbaseLabel: '4815 mm',
        gvwKg: 12000,
        payloadKg: 5690,
        cargoLengthM: 7.42,
        cargoWidthM: 2.48,
        cargoHeightM: 2.56,
        cargoVolumeM3: 47.11,
      },
      {
        code: 'Chłodnia',
        truckBodyTypeLabel: 'Chłodnia',
        wheelbaseLabel: '4455 mm',
        gvwKg: 12000,
        payloadKg: 4960,
        cargoLengthM: 6.84,
        cargoWidthM: 2.42,
        cargoHeightM: 2.30,
        cargoVolumeM3: 38.07,
      },
      {
        code: 'Skrzynia otwarta',
        truckBodyTypeLabel: 'Skrzynia otwarta',
        wheelbaseLabel: '3850 mm',
        gvwKg: 12000,
        payloadKg: 6120,
        cargoLengthM: 6.15,
        cargoWidthM: 2.45,
        cargoHeightM: 0.76,
        cargoVolumeM3: 11.45,
      },
    ],
    minPrice: 66000,
    maxPrice: 129000,
    yearFrom: 2013,
    yearTo: 2021,
    monthlyUpkeepBase: 1090,
    wmiPrefix: 'ZCF',
    engines: [
      {
        label: '6.7 l Diesel (Tector 7 · 220 KM)',
        displacementCc: 6728,
        hp: 220,
        fuels: ['Diesel'],
        gearboxes: ['Eurotronic (automatyczna)', 'Manualna 6-biegowa'],
        tierScore: 0.87,
      },
    ],
    baseEquipment: [
      'Tachograf cyfrowy',
      'Fotel kierowcy pneumatyczny',
      'Klimatyzacja',
      'ABS / ASR / ESP',
      'Listwy mocowania ładunku',
    ],
    equipmentPool: [
      'Winda załadunkowa Dhollandia',
      'Pneumatyczne zawieszenie tylne',
      'Kamera cofania',
      'Tempomat',
      'Owiewki kabiny',
    ],
  },
];

// ============================================================================
// REALISTIC RANDOM HELPERS
// ============================================================================
const POLISH_CITIES = [
  'Warszawa', 'Kraków', 'Wrocław', 'Gdańsk', 'Poznań', 'Katowice', 'Łódź',
  'Szczecin', 'Lublin', 'Bydgoszcz', 'Rzeszów', 'Białystok', 'Radom', 'Kielce', 'Toruń',
];

const SELLER_FIRST = [
  'Marek', 'Tomasz', 'Piotr', 'Krzysztof', 'Paweł', 'Michał', 'Łukasz', 'Dawid',
  'Kamil', 'Marcin', 'Rafał', 'Anna', 'Katarzyna', 'Magdalena', 'Agnieszka', 'Grzegorz',
];
const SELLER_LAST_INIT = ['K.', 'W.', 'M.', 'S.', 'Z.', 'B.', 'N.', 'D.', 'P.', 'R.', 'L.', 'G.'];

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function weightedPick<T>(items: Array<{ value: T; weight: number }>): T {
  const total = items.reduce((s, i) => s + i.weight, 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item.value;
  }
  return items[items.length - 1].value;
}

function generateVin(wmi: string, year: number): string {
  const chars = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';
  let body = '';
  for (let i = 0; i < 6; i++) body += chars[Math.floor(Math.random() * chars.length)];
  const yearCode = chars[(year - 1980) % chars.length];
  const serial = String(randInt(100000, 999999));
  return `${wmi}${body}${yearCode}A${serial}`.slice(0, 17);
}

function generatePhone(): string {
  return `+48 ${randInt(500, 799)} ${randInt(100, 999)} ${randInt(100, 999)}`;
}

// 4 mileage tiers weighted by vehicle age (low 50–120k is genuinely rare for older cars)
function rollMileageKm(carAgeYears: number): number {
  let weights: Array<{ value: [number, number]; weight: number }>;
  if (carAgeYears >= 22) {
    weights = [
      { value: [50000, 120000], weight: 4 },
      { value: [120000, 250000], weight: 28 },
      { value: [250000, 350000], weight: 40 },
      { value: [350000, 500000], weight: 28 },
    ];
  } else if (carAgeYears >= 15) {
    weights = [
      { value: [50000, 120000], weight: 7 },
      { value: [120000, 250000], weight: 38 },
      { value: [250000, 350000], weight: 37 },
      { value: [350000, 500000], weight: 18 },
    ];
  } else if (carAgeYears >= 9) {
    weights = [
      { value: [50000, 120000], weight: 15 },
      { value: [120000, 250000], weight: 52 },
      { value: [250000, 350000], weight: 25 },
      { value: [350000, 500000], weight: 8 },
    ];
  } else {
    weights = [
      { value: [50000, 120000], weight: 30 },
      { value: [120000, 250000], weight: 54 },
      { value: [250000, 350000], weight: 13 },
      { value: [350000, 500000], weight: 3 },
    ];
  }
  const [lo, hi] = weightedPick(weights);
  return Math.round(randInt(lo, hi) / 500) * 500;
}

function rollConditionPair(carAgeYears: number, mileageKm: number): {
  technical: VehicleConditionGrade;
  visual: VehicleConditionGrade;
} {
  // Base distribution influenced by age & mileage
  const wear = Math.min(1, carAgeYears / 30 * 0.55 + (mileageKm / 500000) * 0.45);
  const techWeights: Array<{ value: VehicleConditionGrade; weight: number }> = [
    { value: 'Złom', weight: wear > 0.55 ? 8 : 3 },
    { value: 'Bardzo zły', weight: wear > 0.5 ? 12 : 6 },
    { value: 'Słaby', weight: 16 },
    { value: 'Przeciętny', weight: 25 },
    { value: 'Dobry', weight: 24 },
    { value: 'Bardzo dobry', weight: wear < 0.5 ? 18 : 11 },
    { value: 'Idealny', weight: wear < 0.4 ? 10 : 4 },
  ];
  const technical = weightedPick(techWeights);
  const techIdx = CONDITION_GRADES_ORDER.indexOf(technical);

  // Visual condition is independent with soft realistic correlation (±2 grades)
  const visWeights: Array<{ value: VehicleConditionGrade; weight: number }> = CONDITION_GRADES_ORDER.map(
    (grade, idx) => {
      const dist = Math.abs(idx - techIdx);
      const weight = dist === 0 ? 34 : dist === 1 ? 26 : dist === 2 ? 12 : 4;
      return { value: grade, weight };
    }
  );
  const visual = weightedPick(visWeights);
  return { technical, visual };
}

function buildFaultsForConditions(
  tier: UsedCarTier,
  tech: VehicleConditionGrade,
  vis: VehicleConditionGrade,
  isElectric = false,
  isTruckCatC = false
): VehicleFault[] {
  const tierMult = isTruckCatC
    ? 2.75
    : tier === 1
    ? 0.55
    : tier === 2
    ? 0.78
    : tier === 3
    ? 1.0
    : tier === 4
    ? 1.45
    : 2.35;
  const techIdx = CONDITION_GRADES_ORDER.indexOf(tech);
  const visIdx = CONDITION_GRADES_ORDER.indexOf(vis);
  const faults: VehicleFault[] = [];

  const techPool: Array<Omit<VehicleFault, 'id'>> = isTruckCatC
    ? [
        { area: 'Hamulce', description: 'Zużyte tarcze i klocki hamulcowe tylnej osi (12 t DMC)', severity: 'wysoka', repairCost: 3400 },
        { area: 'Zawieszenie', description: 'Nieszczelność miecha i zaworu pneumatycznego zawieszenia', severity: 'średnia', repairCost: 2300 },
        { area: 'Silnik', description: 'Czujnik NOx i filtr DPF wymagają regeneracji lub wymiany', severity: 'wysoka', repairCost: 3900 },
        { area: 'Skrzynia / Sprzęgło', description: 'Zużyte sprzęgło / siłownik zmiany biegów', severity: 'wysoka', repairCost: 4200 },
        { area: 'Elektryka', description: 'Błąd układu AdBlue / instalacja windy załadunkowej', severity: 'średnia', repairCost: 2100 },
        { area: 'Zawieszenie', description: 'Luz na drążku kierowniczym i amortyzatory kabiny', severity: 'średnia', repairCost: 2450 },
      ]
    : isElectric
    ? [
        { area: 'Elektryka', description: 'Spadek pojemności baterii HV i potrzeba balansu ogniw', severity: 'wysoka', repairCost: Math.round(2400 * tierMult) },
        { area: 'Elektryka', description: 'Usterka gniazda ładowania Type 2 / CCS lub ładowarki pokładowej', severity: 'średnia', repairCost: Math.round(1350 * tierMult) },
        { area: 'Zawieszenie', description: 'Luzy w przednim zawieszeniu (wahacze, łączniki stabilizatora)', severity: 'średnia', repairCost: Math.round(1150 * tierMult) },
        { area: 'Hamulce', description: 'Skorodowane tarcze i klocki hamulcowe od rekuperacji', severity: 'średnia', repairCost: Math.round(850 * tierMult) },
        { area: 'Elektryka', description: 'Niesprawna pompa ciepła / układ chłodzenia falownika', severity: 'średnia', repairCost: Math.round(1450 * tierMult) },
        { area: 'Zawieszenie', description: 'Wylane tylne amortyzatory i pęknięta sprężyna', severity: 'średnia', repairCost: Math.round(980 * tierMult) },
      ]
    : [
        { area: 'Silnik', description: 'Wyciek oleju z pokrywy zaworów i uszczelniaczy', severity: 'średnia', repairCost: Math.round(950 * tierMult) },
        { area: 'Silnik', description: 'Nierówna praca na zimnym silniku — układ zapłonowy / wtryskiwacze', severity: 'wysoka', repairCost: Math.round(2100 * tierMult) },
        { area: 'Zawieszenie', description: 'Luzy w przednim zawieszeniu (wahacze, łączniki stabilizatora)', severity: 'średnia', repairCost: Math.round(1150 * tierMult) },
        { area: 'Hamulce', description: 'Zużyte tarcze i klocki hamulcowe na przedniej osi', severity: 'średnia', repairCost: Math.round(850 * tierMult) },
        { area: 'Skrzynia / Sprzęgło', description: 'Ślizgające się sprzęgło / zużyte koło dwumasowe', severity: 'wysoka', repairCost: Math.round(2400 * tierMult) },
        { area: 'Elektryka', description: 'Błąd sondy lambda oraz niesprawna klimatyzacja', severity: 'niska', repairCost: Math.round(700 * tierMult) },
        { area: 'Silnik', description: 'Rozrząd kwalifikuje się do natychmiastowej wymiany', severity: 'wysoka', repairCost: Math.round(1600 * tierMult) },
        { area: 'Zawieszenie', description: 'Wylane tylne amortyzatory i pęknięta sprężyna', severity: 'średnia', repairCost: Math.round(980 * tierMult) },
      ];

  const visPool: Array<Omit<VehicleFault, 'id'>> = isTruckCatC
    ? [
        { area: 'Blacharka / Lakier', description: 'Ogniska korozji na ramie pomocniczej i drzwiach zabudowy', severity: 'średnia', repairCost: 2200 },
        { area: 'Blacharka / Lakier', description: 'Otarcia narożników zderzaka oraz uszczelki drzwi kontenera', severity: 'niska', repairCost: 1350 },
        { area: 'Wnętrze', description: 'Przetarta tapicerka fotela kierowcy i pęknięty plastik stopnia', severity: 'niska', repairCost: 950 },
      ]
    : [
        { area: 'Blacharka / Lakier', description: 'Widoczna korozja progów oraz tylnych nadkoli', severity: 'wysoka', repairCost: Math.round(1800 * tierMult) },
        { area: 'Blacharka / Lakier', description: 'Rysy parkingowe na zderzakach i przetarcie na błotniku', severity: 'niska', repairCost: Math.round(650 * tierMult) },
        { area: 'Blacharka / Lakier', description: 'Łuszczący się lakier bezbarwny na masce i dachu', severity: 'średnia', repairCost: Math.round(1250 * tierMult) },
        { area: 'Wnętrze', description: 'Przetarty fotel kierowcy i odklejająca się podsufitka', severity: 'niska', repairCost: Math.round(550 * tierMult) },
      ];

  const techCount = techIdx === 0 ? 4 : techIdx === 1 ? 3 : techIdx === 2 ? 2 : techIdx === 3 ? 1 : 0;
  const visCount = visIdx <= 1 ? 2 : visIdx <= 3 ? 1 : 0;

  const shuffledTech = [...techPool].sort(() => Math.random() - 0.5).slice(0, techCount);
  const shuffledVis = [...visPool].sort(() => Math.random() - 0.5).slice(0, visCount);

  [...shuffledTech, ...shuffledVis].forEach((f, i) => {
    faults.push({
      id: `fault_${i}_${Math.floor(Math.random() * 9999)}`,
      ...f,
      repairCost: Math.max(250, Math.round(f.repairCost / 50) * 50),
    });
  });

  return faults;
}

export function getVinCheckPrice(tier: UsedCarTier): number {
  return tier === 1 ? 59 : tier === 2 ? 79 : tier === 3 ? 99 : tier === 4 ? 129 : 149;
}

export function getMechanicInspectionPrice(tier: UsedCarTier): number {
  return tier === 1 ? 199 : tier === 2 ? 249 : tier === 3 ? 299 : tier === 4 ? 399 : 499;
}

function mapLegacyCondition(tech: VehicleConditionGrade): OlxCarListing['condition'] {
  if (tech === 'Idealny') return 'Idealny';
  if (tech === 'Bardzo dobry') return 'Bardzo dobry';
  if (tech === 'Dobry') return 'Dobry';
  return 'Do drobnych poprawek';
}

export interface GenerateUsedListingOptions {
  yearOverride?: number;
  mileageKmOverride?: number;
  engineIdx?: number;
  cargoVariantIdx?: number;
  conditionOverride?: {
    technical: VehicleConditionGrade;
    visual: VehicleConditionGrade;
  };
  priceOverride?: number;
}

function rollCommercialMileageKm(carAgeYears: number, isElectric = false): number {
  const annualKm = isElectric ? randInt(16000, 32000) : randInt(24000, 48000);
  const minKm = isElectric ? 12000 : 45000;
  const maxKm = isElectric ? 240000 : 485000;
  const raw = Math.min(maxKm, Math.max(minKm, carAgeYears * annualKm + randInt(-10000, 16000)));
  return Math.round(raw / 500) * 500;
}

export function generateSingleUsedCarListing(
  model: UsedCarModelDef,
  currentDate: string,
  options?: GenerateUsedListingOptions
): OlxCarListing {
  const currentYear = Number((currentDate || '2026-09-01').slice(0, 4)) || 2026;
  const maxYear = Math.max(model.yearFrom, Math.min(model.yearTo, currentYear - 1));
  const year = options?.yearOverride
    ? Math.max(model.yearFrom, Math.min(maxYear, options.yearOverride))
    : randInt(model.yearFrom, maxYear);
  const carAgeYears = Math.max(1, currentYear - year);

  const engine =
    typeof options?.engineIdx === 'number' && model.engines[options.engineIdx]
      ? model.engines[options.engineIdx]
      : pick(model.engines);
  const fuel = pick(engine.fuels);
  const isElectric = fuel === 'Elektryczny';
  const gearbox = pick(engine.gearboxes);
  const drive = model.allowedDrives?.length ? pick(model.allowedDrives) : model.drive;
  const cargoVariant = model.cargoVariants?.length
    ? model.cargoVariants[
        typeof options?.cargoVariantIdx === 'number'
          ? options.cargoVariantIdx % model.cargoVariants.length
          : Math.floor(Math.random() * model.cargoVariants.length)
      ]
    : undefined;
  const color = model.isDeliveryVan || model.isPassengerVariant || model.isTruckCatC ? pick(VAN_BODY_COLORS) : pick(BODY_COLORS);
  const mileageKm =
    typeof options?.mileageKmOverride === 'number'
      ? Math.round(options.mileageKmOverride / 500) * 500
      : model.isTruckCatC
      ? Math.round(randInt(290000, 660000) / 5000) * 5000
      : model.isDeliveryVan || model.isPassengerVariant
      ? rollCommercialMileageKm(carAgeYears, isElectric)
      : rollMileageKm(carAgeYears);
  const { technical, visual } = options?.conditionOverride ?? rollConditionPair(carAgeYears, mileageKm);

  const origin: VehicleOriginType = weightedPick([
    { value: 'Polska (salon PL)', weight: model.isDeliveryVan || model.isTruckCatC ? 52 : model.tier <= 2 ? 46 : 36 },
    { value: 'Import — Niemcy', weight: 30 },
    { value: 'Import — Francja', weight: 10 },
    { value: 'Import — Szwajcaria', weight: 6 },
    { value: 'Import — Belgia', weight: 6 },
    { value: 'Import — Holandia', weight: 6 },
    { value: 'Import — Włochy', weight: 5 },
  ]);

  const ownersCount = Math.max(
    1,
    Math.min(7, Math.round(1 + (carAgeYears / (model.isDeliveryVan || model.isTruckCatC ? 5 : 6)) * (0.55 + Math.random() * 0.8)))
  );

  const trueAccidentHistory: AccidentHistoryType = weightedPick([
    { value: 'Bezwypadkowy', weight: technical === 'Złom' ? 20 : 52 },
    { value: 'Drobna kolizja', weight: 24 },
    { value: 'Naprawy blacharskie', weight: 16 },
    { value: 'Poważny wypadek', weight: technical === 'Złom' || technical === 'Bardzo zły' ? 22 : 8 },
  ]);

  // Seller might slightly polish declared history if accident occurred
  const declaredAccidentHistory: AccidentHistoryType =
    trueAccidentHistory === 'Poważny wypadek' && Math.random() < 0.45
      ? 'Naprawy blacharskie'
      : trueAccidentHistory === 'Drobna kolizja' && Math.random() < 0.35
      ? 'Bezwypadkowy'
      : trueAccidentHistory;

  // Equipment list: base + random subset of valid model pool
  const extraEquipCount = randInt(2, Math.min(6, model.equipmentPool.length));
  const chosenExtras = [...model.equipmentPool]
    .sort(() => Math.random() - 0.5)
    .slice(0, extraEquipCount);
  const equipment = Array.from(new Set([...model.baseEquipment, ...chosenExtras]));

  // Multi-factor logical pricing strictly inside [minPrice, maxPrice]
  const yearSpan = Math.max(1, model.yearTo - model.yearFrom);
  const yearScore = (year - model.yearFrom) / yearSpan;
  const mileageScore = model.isTruckCatC
    ? Math.max(0, Math.min(1, 1 - (mileageKm - 260000) / 480000))
    : Math.max(0, Math.min(1, 1 - (mileageKm - 50000) / 450000));
  const techScore = getConditionScore(technical);
  const visScore = getConditionScore(visual);
  const equipScore = extraEquipCount / Math.max(1, Math.min(6, model.equipmentPool.length));
  const historyScore =
    trueAccidentHistory === 'Bezwypadkowy'
      ? 1.0
      : trueAccidentHistory === 'Drobna kolizja'
      ? 0.72
      : trueAccidentHistory === 'Naprawy blacharskie'
      ? 0.48
      : 0.15;
  const originBonus = origin === 'Polska (salon PL)' ? 0.04 : 0;

  const rawQuality =
    yearScore * (model.isDeliveryVan || model.isTruckCatC ? 0.24 : 0.16) +
    mileageScore * (model.isDeliveryVan || model.isTruckCatC ? 0.20 : 0.18) +
    techScore * 0.24 +
    visScore * 0.12 +
    engine.tierScore * 0.09 +
    equipScore * 0.06 +
    historyScore * 0.09 +
    originBonus +
    (Math.random() * 0.08 - 0.04);

  const clampedQuality = Math.max(0, Math.min(1, rawQuality));
  const rawPrice = model.minPrice + clampedQuality * (model.maxPrice - model.minPrice);
  const step = model.maxPrice >= 25000 ? 500 : 100;
  const roundedPrice = Math.round(rawPrice / step) * step;
  const finalPrice =
    typeof options?.priceOverride === 'number'
      ? options.priceOverride
      : Math.max(model.minPrice, Math.min(model.maxPrice, roundedPrice));

  const minAcceptablePrice = Math.max(
    model.minPrice,
    Math.round((finalPrice * (0.86 + Math.random() * 0.07)) / 100) * 100
  );

  const faults = buildFaultsForConditions(model.tier, technical, visual, isElectric, Boolean(model.isTruckCatC));
  const estimatedRepairCost = faults.reduce((sum, f) => sum + f.repairCost, 0);

  // VIN report data
  const vin = generateVin(model.wmiPrefix, year);
  const hasRollback =
    origin !== 'Polska (salon PL)' && carAgeYears >= 8 && mileageKm < 260000 && Math.random() < 0.22;
  const mileageDiscrepancyKm = hasRollback ? randInt(45, 130) * 1000 : 0;
  const accidentEvents: string[] = [];
  if (trueAccidentHistory === 'Drobna kolizja') {
    accidentEvents.push(`${randInt(Math.max(year + 1, currentYear - 6), currentYear - 1)} r. — szkoda parkingowa / zderzak i lampa (~${(randInt(18, 45) * 100).toLocaleString('pl-PL')} zł)`);
  } else if (trueAccidentHistory === 'Naprawy blacharskie') {
    accidentEvents.push(`${randInt(Math.max(year + 1, currentYear - 7), currentYear - 1)} r. — naprawa blacharsko-lakiernicza boku pojazdu (~${(randInt(50, 120) * 100).toLocaleString('pl-PL')} zł)`);
  } else if (trueAccidentHistory === 'Poważny wypadek') {
    accidentEvents.push(`${randInt(Math.max(year + 1, currentYear - 7), currentYear - 2)} r. — poważna kolizja drogowa, ingerencja w pas przedni / podłużnicę (szkoda całkowita w bazie ubezpieczyciela)`);
  }

  const timelineYears = [
    Math.max(year + 2, currentYear - 6),
    Math.max(year + 3, currentYear - 4),
    Math.max(year + 4, currentYear - 2),
    currentYear,
  ].filter((y, idx, arr) => y <= currentYear && arr.indexOf(y) === idx);

  const mileageTimeline: VinMileageRecord[] = timelineYears.map((y, idx) => {
    const ratio = (idx + 1) / timelineYears.length;
    const km =
      idx === timelineYears.length - 1
        ? mileageKm
        : Math.round((mileageKm * (0.45 + 0.5 * ratio) + (hasRollback && idx === 1 ? mileageDiscrepancyKm : 0)) / 500) * 500;
    return {
      year: y,
      mileageKm: km,
      note: idx === timelineYears.length - 1 ? 'Aktualny odczyt z ogłoszenia' : 'Badanie techniczne (CEPiK / ASO)',
    };
  });

  const vinReport: VinReportData = {
    vin,
    trueAccidentHistory,
    accidentEvents,
    origin,
    ownersCount,
    mileageDiscrepancyKm,
    mileageTimeline,
    stolenOrEncumbered: false,
    summary:
      trueAccidentHistory === 'Bezwypadkowy' && !hasRollback
        ? 'Brak odnotowanych szkód komunikacyjnych i korekt licznika. Pojazd czysty w bazach CEPiK oraz europejskich rejestrach.'
        : hasRollback
        ? `UWAGA: Wykryto rozbieżność licznika ok. +${mileageDiscrepancyKm.toLocaleString('pl-PL')} km! Historia szkodowa: ${trueAccidentHistory}.`
        : `Wykryto wpis w historii szkodowej (${trueAccidentHistory}). Przebieg spójny z przeglądami okresowymi.`,
  };

  const mechanicReport: MechanicReportData = {
    trueTechnicalCondition: technical,
    trueVisualCondition: visual,
    faults,
    estimatedRepairCost,
    mechanicVerdict:
      faults.length === 0
        ? 'Egzemplarz bardzo zadbany — brak pilnych usterek mechanicznych i blacharskich. Gotowy do pracy bez wkładu.'
        : estimatedRepairCost > finalPrice * 0.35
        ? `Uwaga! Pojazd wymaga sporego wkładu (${estimatedRepairCost.toLocaleString('pl-PL')} zł). Mocny argument do dużej negocjacji ceny!`
        : `Wykryto ${faults.length} ${faults.length === 1 ? 'usterkę' : faults.length < 5 ? 'usterki' : 'usterek'}. Po usunięciu (${estimatedRepairCost.toLocaleString('pl-PL')} zł) pojazd będzie w pełni sprawny.`,
    recommendedOfferPrice: Math.max(
      model.minPrice,
      Math.round((finalPrice - Math.min(finalPrice * 0.2, estimatedRepairCost * 0.6)) / 100) * 100
    ),
  };

  const sellerName = `${pick(SELLER_FIRST)} ${pick(SELLER_LAST_INIT)}`;
  const city = pick(POLISH_CITIES);
  const serviceHistory =
    origin === 'Polska (salon PL)'
      ? `Salon Polska · ${ownersCount} wł. · ${declaredAccidentHistory}`
      : `${origin} · ${ownersCount} wł. · ${declaredAccidentHistory}`;

  const displayModelName = model.isTruckCatC
    ? model.modelName
    : cargoVariant
    ? `${model.modelName} ${cargoVariant.code}`
    : model.modelName;

  const computedCargoVol = cargoVariant
    ? computeCargoVolumeM3(
        cargoVariant.cargoLengthM,
        cargoVariant.cargoWidthM,
        cargoVariant.cargoHeightM,
        cargoVariant.cargoVolumeM3
      )
    : undefined;
  const cargoApproximate = Boolean(
    cargoVariant?.cargoSpecsApproximate ?? model.cargoSpecsApproximate
  );

  const descSnippets = model.isTruckCatC && cargoVariant
    ? [
        `Sprzedam ciężarówkę solówkę kat. C (bez naczepy) ${model.brand} ${model.modelName} (${year}) — ${engine.label}, napęd 4x2, skrzynia: ${gearbox}.`,
        `DMC: 12 000 kg (wymagane prawo jazdy kat. C), ładowność ${cargoVariant.payloadKg.toLocaleString('pl-PL')} kg, zabudowa: ${cargoVariant.truckBodyTypeLabel || cargoVariant.code} (rozstaw osi ${cargoVariant.wheelbaseLabel || '4760 mm'}), wymiary paki: ${formatCargoDimensionsLabel({ cargoLengthM: cargoVariant.cargoLengthM, cargoWidthM: cargoVariant.cargoWidthM, cargoHeightM: cargoVariant.cargoHeightM, cargoSpecsApproximate: cargoApproximate })}, pojemność ${(computedCargoVol ?? cargoVariant.cargoVolumeM3).toFixed(2).replace('.', ',')} m³.`,
        `Przebieg ${mileageKm.toLocaleString('pl-PL')} km, kolor: ${color.name}. ${technical === 'Bardzo dobry' || technical === 'Idealny' ? 'Pojazd w bardzo dobrym stanie technicznym, gotowy do tras.' : 'Stan adekwatny do przebiegu, sprawny w eksploatacji.'}`,
      ]
    : model.isPassengerVariant
    ? [
        `Sprzedam elektryczny van osobowy ${model.brand} ${displayModelName} (${year}) — napęd ${fuel}, ${engine.label}, skrzynia: ${gearbox}.`,
        'Uwaga: jest to wersja osobowa (pasażerska) — nie traktować jako standardowego furgonu dostawczego.',
        `Przebieg ${mileageKm.toLocaleString('pl-PL')} km, kolor: ${color.name}.`,
      ]
    : model.isDeliveryVan && cargoVariant
    ? [
        `Sprzedam samochód dostawczy ${model.brand} ${displayModelName} (${year}) — napęd: ${fuel} (${engine.label}), napęd ${drive}, skrzynia: ${gearbox}.`,
        `DMC: ${cargoVariant.gvwKg.toLocaleString('pl-PL')} kg (kat. B), ładowność ${cargoVariant.payloadKg.toLocaleString('pl-PL')} kg, paka: ${formatCargoDimensionsLabel({ cargoLengthM: cargoVariant.cargoLengthM, cargoWidthM: cargoVariant.cargoWidthM, cargoHeightM: cargoVariant.cargoHeightM, cargoSpecsApproximate: cargoApproximate })}, pojemność ${cargoApproximate ? '~' : ''}${(computedCargoVol ?? cargoVariant.cargoVolumeM3).toFixed(2).replace('.', ',')} m³.`,
        `Przebieg ${mileageKm.toLocaleString('pl-PL')} km, kolor: ${color.name}.`,
        technical === 'Idealny' || technical === 'Bardzo dobry'
          ? 'Auto flotowe serwisowane na bieżąco, paka zadbana, gotowe do natychmiastowej pracy w trasie.'
          : technical === 'Dobry' || technical === 'Przeciętny'
          ? 'Auto sprawne mechanicznie, normalne ślady eksploatacji kurierskiej / budowlanej adekwatne do przebiegu.'
          : 'Cena mocno obniżona ze względu na zużycie eksploatacyjne — wymaga serwisu lub poprawek przed trasą.',
      ]
    : [
        `${model.brand} ${model.modelName} (${year}) z silnikiem ${engine.label}, paliwo: ${fuel}, skrzynia: ${gearbox}.`,
        `Przebieg ${mileageKm.toLocaleString('pl-PL')} km, kolor: ${color.name}.`,
        technical === 'Idealny' || technical === 'Bardzo dobry'
          ? 'Auto zadbane, regularnie serwisowane, w pełni sprawne i gotowe do jazdy.'
          : technical === 'Dobry' || technical === 'Przeciętny'
          ? 'Samochód sprawny na co dzień, normalne ślady użytkowania adekwatne do wieku.'
          : 'Cena mocno obniżona ze względu na stan — wymaga wizyty u mechanika lub na projekt.',
        'Zapraszam na oględziny, możliwa rozsądna negocjacja na miejscu lub w wiadomości.',
      ];

  const config: CarConfiguration = {
    brand: model.brand,
    modelId: model.id,
    modelName: displayModelName,
    generation: model.generation,
    photoUrl: model.photoUrl,
    bodyType: model.bodyType,
    trimLevel: model.tier >= 4 ? 2 : 1,
    trimName: model.isTruckCatC && cargoVariant
      ? `${cargoVariant.truckBodyTypeLabel || cargoVariant.code} · Kat. C (bez naczepy) · ${engine.label}`
      : cargoVariant
      ? `${cargoVariant.code} · ${engine.label} · ${gearbox}`
      : `${engine.label} · ${gearbox}`,
    engineId: `${model.id}_eng`,
    engineLabel: engine.label,
    drive,
    hp: engine.hp,
    paintId: `used_paint_${color.hex}`,
    paintName: color.name,
    paintHex: color.hex,
    paintMetalness: 0.5,
    paintRoughness: 0.3,
    wheelId: 'used_std',
    wheelName: model.isTruckCatC
      ? 'Koła ciężarowe 19.5" 265/70 R19.5 (4x2)'
      : model.isDeliveryVan
      ? 'Stalowe felgi wzmocnione 16" C'
      : model.tier >= 4
      ? 'Alufelgi fabryczne'
      : 'Felgi standardowe',
    wheelSizeInch: model.isTruckCatC ? 19.5 : model.isDeliveryVan ? 16 : model.tier >= 5 ? 19 : model.tier === 4 ? 17 : model.tier === 3 ? 16 : 15,
    wheelHex: '#cbd5e1',
    wheelStyle: 'classic',
    blackPack: false,
    caliperId: 'std',
    caliperHex: '#64748b',
    interiorId: 'used_int',
    interiorName: model.isTruckCatC
      ? 'Kabina dzienna kierowcy kat. C + tachograf cyfrowy'
      : model.isDeliveryVan
      ? 'Tapicerka materiałowa robocza (3 miejsca)'
      : model.tier >= 4
      ? 'Tapicerka skórzana / premium'
      : 'Tapicerka materiałowa',
    interiorHex: '#1f2329',
    interiorAccentHex: '#475569',
    interiorMaterial: model.isDeliveryVan || model.isTruckCatC ? 'cloth' : model.tier >= 4 ? 'leather' : 'cloth',
    extraNames: equipment,
    fuelType: fuel,
    displacementCc: engine.displacementCc,
    isDeliveryVan: Boolean(model.isDeliveryVan),
    isPassengerVariant: Boolean(model.isPassengerVariant),
    isTruckCatC: Boolean(model.isTruckCatC),
    requiredLicenseCategory: model.isTruckCatC ? 'C' : undefined,
    hasTrailer: model.isTruckCatC ? false : undefined,
    truckBodyTypeLabel: cargoVariant?.truckBodyTypeLabel,
    wheelbaseLabel: cargoVariant?.wheelbaseLabel,
    cargoVariant: cargoVariant?.code,
    cargoLengthM: cargoVariant?.cargoLengthM,
    cargoWidthM: cargoVariant?.cargoWidthM,
    cargoHeightM: cargoVariant?.cargoHeightM,
    cargoVolumeM3: computedCargoVol,
    cargoSpecsApproximate: cargoApproximate,
    cargoCatalogVolumeNote: cargoVariant?.catalogVolumeNote,
    gvwKg: cargoVariant?.gvwKg,
    payloadKg: cargoVariant?.payloadKg,
    gearbox,
  };

  const resolvedPhysics = resolveVehiclePhysicsSpec({
    config,
    usedModel: model,
    usedEngine: engine,
    year,
    fuelType: fuel,
    gearbox,
  });
  config.torqueNm = resolvedPhysics.torqueNm;
  config.massKg = resolvedPhysics.massKg;
  config.topSpeedKmh = resolvedPhysics.computedTopSpeedKmh;
  config.redlineRpm = resolvedPhysics.redlineRpm;
  config.aspiration = resolvedPhysics.aspiration;

  const payRoll = Math.random();
  const sellerPaymentMethod: OlxCarListing['sellerPaymentMethod'] =
    model.isTruckCatC
      ? 'bank_transfer'
      : payRoll < 0.8
      ? 'cash_only'
      : payRoll < 0.92
      ? 'bank_transfer'
      : 'card';

  return {
    id: `olx_${model.id}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    config,
    year,
    mileageKm,
    condition: mapLegacyCondition(technical),
    serviceHistory,
    city,
    sellerName: model.isTruckCatC ? `${sellerName} (Komis Ciężarówek)` : sellerName,
    sellerPhone: generatePhone(),
    sellerPaymentMethod,
    originalPrice: finalPrice,
    currentPrice: finalPrice,
    minAcceptablePrice,
    description: descSnippets.join(' '),
    monthlyUpkeep: Math.round(model.monthlyUpkeepBase * (0.9 + Math.random() * 0.25)),
    postedDate: currentDate,
    isPlayerListing: false,
    // Extended realistic used-car market fields
    usedModelId: model.id,
    tier: model.tier,
    generation: model.generation,
    photoUrl: model.photoUrl,
    displacementCc: engine.displacementCc,
    fuelType: fuel,
    gearbox,
    bodyColor: color.name,
    bodyColorHex: color.hex,
    equipment,
    technicalCondition: technical,
    visualCondition: visual,
    ownersCount,
    accidentHistory: declaredAccidentHistory,
    origin,
    vin,
    vinCheckPrice: getVinCheckPrice(model.tier),
    mechanicCheckPrice: getMechanicInspectionPrice(model.tier),
    vinChecked: false,
    mechanicInspected: false,
    vinReport,
    mechanicReport,
    isDeliveryVan: Boolean(model.isDeliveryVan),
    isPassengerVariant: Boolean(model.isPassengerVariant),
    isTruckCatC: Boolean(model.isTruckCatC),
    requiredLicenseCategory: model.isTruckCatC ? 'C' : undefined,
    hasTrailer: model.isTruckCatC ? false : undefined,
    truckBodyTypeLabel: cargoVariant?.truckBodyTypeLabel,
    wheelbaseLabel: cargoVariant?.wheelbaseLabel,
    gvwKg: cargoVariant?.gvwKg,
    payloadKg: cargoVariant?.payloadKg,
    cargoVolumeM3: computedCargoVol,
    cargoLengthM: cargoVariant?.cargoLengthM,
    cargoWidthM: cargoVariant?.cargoWidthM,
    cargoHeightM: cargoVariant?.cargoHeightM,
    cargoSpecsApproximate: cargoApproximate,
    cargoCatalogVolumeNote: cargoVariant?.catalogVolumeNote,
    cargoVariant: cargoVariant?.code,
  };
}

/**
 * Generates used Category C solo rigid truck listings (12 000 kg DMC, bez naczepy).
 * When `initialExact = true`, emits the exact 3 specified models/prices/mileages/conditions.
 */
export function generateUsedTruckOlxListings(
  currentDate: string,
  initialExact = false
): OlxCarListing[] {
  const truckModels = USED_CAR_MODELS.filter((m) => m.isTruckCatC);
  if (initialExact) {
    const presets: Array<{
      id: string;
      year: number;
      mileageKm: number;
      price: number;
      grade: VehicleConditionGrade;
    }> = [
      { id: 'used_truck_mb_atego_1224', year: 2016, mileageKm: 420000, price: 105000, grade: 'Dobry' },
      { id: 'used_truck_man_tgl_12220', year: 2015, mileageKm: 560000, price: 89000, grade: 'Dobry' },
      { id: 'used_truck_iveco_eurocargo_120e22', year: 2017, mileageKm: 490000, price: 99000, grade: 'Bardzo dobry' },
    ];
    return presets
      .map((p) => {
        const model = truckModels.find((m) => m.id === p.id);
        if (!model) return null;
        return generateSingleUsedCarListing(model, currentDate, {
          yearOverride: p.year,
          mileageKmOverride: p.mileageKm,
          priceOverride: p.price,
          cargoVariantIdx: 0, // Kontener
          conditionOverride: { technical: p.grade, visual: p.grade },
        });
      })
      .filter((x): x is OlxCarListing => Boolean(x));
  }

  const results: OlxCarListing[] = [];
  for (const model of truckModels) {
    for (let i = 0; i < 2; i += 1) {
      results.push(
        generateSingleUsedCarListing(model, currentDate, {
          cargoVariantIdx: Math.floor(Math.random() * (model.cargoVariants?.length || 1)),
        })
      );
    }
  }
  return results;
}

/**
 * Generates `offersPerModel` varied used offers for each of the 8 delivery van models
 * spanning different years, mileages, engines, gearboxes, body sizes, and wear states.
 */
export function generateDeliveryVanMarketListings(
  currentDate: string,
  offersPerModel = 2
): OlxCarListing[] {
  const vanModels = USED_CAR_MODELS.filter((m) => !m.isTruckCatC && (m.isDeliveryVan || m.includeInVanMarket));
  const currentYear = Number((currentDate || '2026-09-01').slice(0, 4)) || 2026;
  const results: OlxCarListing[] = [];

  for (const model of vanModels) {
    const maxYear = Math.max(model.yearFrom, Math.min(model.yearTo, currentYear - 1));
    const span = Math.max(0, maxYear - model.yearFrom);

    for (let i = 0; i < offersPerModel; i += 1) {
      // Spread age bands across offers: early/workhorse, mid-age fleet, newer low-wear unit
      const fracLo = i / offersPerModel;
      const fracHi = (i + 1) / offersPerModel;
      const bandYearLo = Math.round(model.yearFrom + span * fracLo);
      const bandYearHi = Math.max(bandYearLo, Math.round(model.yearFrom + span * fracHi));
      const pickedYear = randInt(bandYearLo, bandYearHi);
      const engineIdx = (i + randInt(0, model.engines.length - 1)) % model.engines.length;
      const cargoVariantIdx = model.cargoVariants?.length ? i % model.cargoVariants.length : undefined;

      results.push(
        generateSingleUsedCarListing(model, currentDate, {
          yearOverride: pickedYear,
          engineIdx,
          cargoVariantIdx,
        })
      );
    }
  }

  return results;
}

/**
 * Ensures older saves receive offers for any newly added commercial / EV van / Kat. C truck models
 * without wiping existing listings.
 */
export function generateMissingCommercialVanListings(
  existingListings: OlxCarListing[],
  currentDate: string,
  offersPerMissingModel = 2
): OlxCarListing[] {
  const existingModelIds = new Set(
    existingListings.map((l) => l.usedModelId || l.config?.modelId).filter(Boolean)
  );
  const missingModels = USED_CAR_MODELS.filter(
    (m) => !m.isTruckCatC && (m.isDeliveryVan || m.includeInVanMarket) && !existingModelIds.has(m.id)
  );
  const currentYear = Number((currentDate || '2026-09-01').slice(0, 4)) || 2026;
  const added: OlxCarListing[] = [];
  for (const model of missingModels) {
    const maxYear = Math.max(model.yearFrom, Math.min(model.yearTo, currentYear - 1));
    const span = Math.max(0, maxYear - model.yearFrom);
    for (let i = 0; i < offersPerMissingModel; i += 1) {
      const bandYear = Math.round(model.yearFrom + (span * i) / offersPerMissingModel);
      const cargoVariantIdx = model.cargoVariants?.length ? i % model.cargoVariants.length : undefined;
      added.push(
        generateSingleUsedCarListing(model, currentDate, {
          yearOverride: bandYear,
          engineIdx: i % model.engines.length,
          cargoVariantIdx,
        })
      );
    }
  }

  const hasCatCTrucks = existingListings.some(
    (l) => l.isTruckCatC || USED_CAR_MODELS.some((m) => m.isTruckCatC && m.id === (l.usedModelId || l.config?.modelId))
  );
  if (!hasCatCTrucks) {
    added.push(...generateUsedTruckOlxListings(currentDate, true));
  }

  return added;
}

/**
 * Generates `count` unique passenger used car listings (default 15) distributed across all 5 tiers
 * PLUS varied used offers across all commercial/EV van models and Category C solo trucks.
 */
export function generateRealisticUsedMarket(
  currentDate: string,
  count = 15,
  randomizeTrucks = false
): OlxCarListing[] {
  const passengerModels = USED_CAR_MODELS.filter((m) => !m.isDeliveryVan && !m.includeInVanMarket && !m.isTruckCatC);
  const byTier: Record<UsedCarTier, UsedCarModelDef[]> = {
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
  };
  for (const m of passengerModels) {
    byTier[m.tier].push(m);
  }

  // Pick 3 unique passenger models from each of the 5 tiers -> 15 diverse unique passenger cars!
  const perTier = Math.max(1, Math.floor(count / 5));
  const selectedModels: UsedCarModelDef[] = [];
  ([1, 2, 3, 4, 5] as UsedCarTier[]).forEach((tier) => {
    const shuffled = [...byTier[tier]].sort(() => Math.random() - 0.5);
    selectedModels.push(...shuffled.slice(0, perTier));
  });

  // Fill any remainder if count is not divisible by 5
  if (selectedModels.length < count) {
    const usedIds = new Set(selectedModels.map((m) => m.id));
    const remaining = passengerModels.filter((m) => !usedIds.has(m.id)).sort(() => Math.random() - 0.5);
    selectedModels.push(...remaining.slice(0, count - selectedModels.length));
  }

  const passengerListings = selectedModels
    .slice(0, count)
    .map((m) => generateSingleUsedCarListing(m, currentDate));
  const deliveryVanListings = generateDeliveryVanMarketListings(currentDate, 3);
  const truckCatCListings = generateUsedTruckOlxListings(currentDate, !randomizeTrucks);

  return [...passengerListings, ...deliveryVanListings, ...truckCatCListings].sort(
    (a, b) => a.currentPrice - b.currentPrice
  );
}

export function getUsedModelById(id?: string): UsedCarModelDef | undefined {
  if (!id) return undefined;
  return USED_CAR_MODELS.find((m) => m.id === id);
}
