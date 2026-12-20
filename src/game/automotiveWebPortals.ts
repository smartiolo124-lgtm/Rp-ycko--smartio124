import { addDaysISO, formatPLN, getExactAge } from './catalog';
import { CarBodyType, CarConfiguration, OwnedCar } from './cars';
import { ensureCarKeyProfile, ensureTruckKeyProfile } from './carKeys';
import { isValidPesel } from './pesel';
import { TRUCK_MEDIA } from './truckingCatalog';
import { getTruckingState } from './truckingEngine';
import { OwnedTruck, TruckBodyTypeId, TruckBrand } from './truckingTypes';
import { BankTransaction, SaveGame } from './types';

export type AutomotivePortalKey =
  | '__autolokale__'
  | '__vanmarket__'
  | '__truckmarket__'
  | '__autogielda__'
  | '__premiummotors__'
  | '__sportrent__';

export const AUTOMOTIVE_PORTAL_URLS: Record<AutomotivePortalKey, string> = {
  __autolokale__: 'https://autolokale.pl/wynajem-pojazdow',
  __vanmarket__: 'https://vanmarket.pl/samochody-dostawcze',
  __truckmarket__: 'https://truckmarket.pl/rynek-ciezarowek',
  __autogielda__: 'https://autogielda.pl/ogloszenia-osobowe',
  __premiummotors__: 'https://premiummotors.pl/exclusive-showroom',
  __sportrent__: 'https://sportrent18.pl/supersamochody-od-18-lat',
};

export function isAutomotivePortalKey(val: string | null): val is AutomotivePortalKey {
  return Boolean(val && val in AUTOMOTIVE_PORTAL_URLS);
}

export type RequiredLicenseCat = 'B' | 'C' | 'CE';

export interface PortalRentalTerms {
  dailyRatePln: number;
  weeklyRatePln: number;
  monthlyRatePln: number;
  depositPln: number;
  dailyKmLimit: number;
  extraKmFeePln: number;
  minDriverAge: number;
  requiredLicense: RequiredLicenseCat;
}

export interface AutomotivePortalOffer {
  id: string;
  portalKey: AutomotivePortalKey;
  brand: string;
  model: string;
  generationOrVersion: string;
  category: string;
  condition: 'Nowy' | 'Używany';
  year: number;
  mileageKm: number;
  engineLabel: string;
  fuelType: 'Benzyna' | 'Diesel' | 'Hybryda' | 'Elektryczny';
  powerHp: number;
  gearbox: 'Automatyczna' | 'Manualna';
  drive: 'FWD' | 'RWD' | 'AWD';
  bodyType: CarBodyType;
  paintHex: string;
  paintName: string;
  photoUrl: string;
  locationCity: string;
  sellerName: string;
  techConditionPct: number;
  equipment: string[];
  description: string;
  // Purchase & Rental availability
  canBuy: boolean;
  purchasePricePln?: number;
  canRent: boolean;
  rentalTerms?: PortalRentalTerms;
  // Commercial / Van / Truck / Uber Passenger technical specs
  doorsCount?: number;
  seatsCount?: number;
  uberCompliant?: boolean;
  hasValidOc?: boolean;
  hasValidInspection?: boolean;
  isDeliveryVan?: boolean;
  isPassenger9Seater?: boolean;
  isTruckCatC?: boolean;
  isTractorCatCE?: boolean;
  gvwKg?: number;
  payloadKg?: number;
  cargoDimensionsLabel?: string;
  cargoVolumeM3?: number;
  truckBodyTypeLabel?: string;
}

export interface VehicleRentalContract {
  id: string;
  offerId: string;
  portalKey: AutomotivePortalKey;
  portalName: string;
  carId: string;
  brand: string;
  model: string;
  plateNumber: string;
  startDate: string;
  endDate: string;
  daysRented: number;
  rentalFeePaidPln: number;
  blockedDepositPln: number;
  totalKmLimit: number;
  extraKmFeePln: number;
  startMileageKm: number;
  startTechPct: number;
  requiredLicense: RequiredLicenseCat;
  status: 'active' | 'returned';
  returnedDate?: string;
  drivenKmTotal?: number;
  excessKmChargedPln?: number;
  damageFeeChargedPln?: number;
  depositRefundedPln?: number;
  endTechPct?: number;
  endCleanlinessPct?: number;
  depositOutcome?: 'full' | 'partial' | 'forfeited' | 'invoice';
  damageBillPln?: number;
  damageBillPaid?: boolean;
  damageBillPaidPln?: number;
  conditionSummary?: string;
  autoReturned?: boolean;
  disputeStatus?: 'none' | 'negotiated' | 'resolved';
  disputeAttempts?: number;
  disputeNotes?: string;
  agencyThreadId?: string;
  agencyName?: string;
  agencyPhone?: string;
  otherDriverDeclared?: boolean;
  employeePesel?: string | null;
  otherDriverSurchargePln?: number;
  linkedTruckUid?: string;
}

export interface PortalPurchaseRecord {
  id: string;
  offerId: string;
  portalKey: AutomotivePortalKey;
  portalName: string;
  carId: string;
  brand: string;
  model: string;
  year: number;
  pricePln: number;
  date: string;
  kind: 'buy' | 'sell';
}

export interface AutomotivePortalsState {
  activeRentals: VehicleRentalContract[];
  rentalHistory: VehicleRentalContract[];
  purchaseHistory: PortalPurchaseRecord[];
  purchasedOfferIds: string[];
}

export const PORTAL_META: Record<
  AutomotivePortalKey,
  {
    name: string;
    domain: string;
    tagline: string;
    accentColor: string;
    badgeText: string;
  }
> = {
  __autolokale__: {
    name: 'AutoLokale.pl',
    domain: 'autolokale.pl',
    tagline: 'Ogólnopolska wypożyczalnia aut osobowych, busów 9-os., dostawczych i sportowych 24/7',
    accentColor: '#0284c7',
    badgeText: 'WYNAJEM 24/7',
  },
  __vanmarket__: {
    name: 'VanMarket.pl',
    domain: 'vanmarket.pl',
    tagline: 'Największa giełda samochodów dostawczych, kurierskich i elektrycznych — zakup i wynajem',
    accentColor: '#ea580c',
    badgeText: 'DOSTAWCZE PRO',
  },
  __truckmarket__: {
    name: 'TruckMarket.pl',
    domain: 'truckmarket.pl',
    tagline: 'Europejski rynek pojazdów ciężarowych kat. C oraz ciągników siodłowych C+E — kupno, sprzedaż i wynajem',
    accentColor: '#1d4ed8',
    badgeText: 'HEAVY TRUCKS',
  },
  __autogielda__: {
    name: 'AutoGiełda.pl',
    domain: 'autogielda.pl',
    tagline: 'Polski serwis ogłoszeń motoryzacyjnych — sprawdzone samochody osobowe nowe i używane',
    accentColor: '#059669',
    badgeText: 'OGŁOSZENIA PL',
  },
  __premiummotors__: {
    name: 'Premium Motors',
    domain: 'premiummotors.pl',
    tagline: 'Ekskluzywny salon i broker supersamochodów, limuzyn VIP oraz aut kolekcjonerskich',
    accentColor: '#ca8a04',
    badgeText: 'LUXURY & VIP',
  },
  __sportrent__: {
    name: 'SportRent18.pl',
    domain: 'sportrent18.pl',
    tagline: 'Wypożyczalnia supersamochodów i aut sportowych już od 18 lat — brak limitu wieku 21+, wysoka kaucja i stawka',
    accentColor: '#e11d48',
    badgeText: 'SPORT OD 18 LAT',
  },
};

function makeRentalTerms(
  dailyRatePln: number,
  depositPln: number,
  dailyKmLimit: number,
  extraKmFeePln: number,
  minDriverAge: number,
  requiredLicense: RequiredLicenseCat = 'B'
): PortalRentalTerms {
  return {
    dailyRatePln,
    weeklyRatePln: Math.round(dailyRatePln * 6.1),
    monthlyRatePln: Math.round(dailyRatePln * 21.5),
    depositPln,
    dailyKmLimit,
    extraKmFeePln,
    minDriverAge,
    requiredLicense,
  };
}

// ============================================================================
// 1. PORTAL AUTOLOKALE.PL — WYNAJEM SAMOCHODÓW OSOBOWYCH I DOSTAWCZYCH
// ============================================================================
export const AUTOLOKALE_CATEGORIES = [
  'UBER',
  'Małe samochody miejskie',
  'Samochody rodzinne',
  'SUV-y',
  'Vany i samochody dostawcze',
  'Busy 9-osobowe',
  'Samochody premium',
  'Samochody sportowe',
] as const;

const AUTOLOKALE_OFFERS: AutomotivePortalOffer[] = [
  // ---- KATEGORIA UBER (przewóz osób, min. rocznik 2005, 4/5 drzwi, 5 miejsc, OC + przegląd) ----
  {
    id: 'al-uber-octavia-2006',
    portalKey: '__autolokale__',
    brand: 'Skoda',
    model: 'Octavia II 1.9 TDI',
    generationOrVersion: 'Classic Fleet · Przewóz Osób TAXI/UBER',
    category: 'UBER',
    condition: 'Używany',
    year: 2006,
    mileageKm: 238000,
    engineLabel: '1.9 TDI 105 KM (oszczędny)',
    fuelType: 'Diesel',
    powerHp: 105,
    gearbox: 'Manualna',
    drive: 'FWD',
    bodyType: 'sedan',
    paintHex: '#cbd5e1',
    paintName: 'Brilliant Silver',
    photoUrl: '/assets/aistudio/1796409303905_9ccc9e83.jpg',
    locationCity: 'Metropolia Centralna · Baza Flotowa Uber',
    sellerName: 'AutoLokale UBER Fleet',
    techConditionPct: 91,
    doorsCount: 5,
    seatsCount: 5,
    uberCompliant: true,
    hasValidOc: true,
    hasValidInspection: true,
    equipment: [
      'Wpis TAXI w dowodzie',
      'Ważne OC Taxi/Uber + Przegląd',
      '5 drzwi · 5 miejsc',
      'Uchwyt na telefon + ładowarka USB',
    ],
    description:
      'Budżetowy samochód do przewozu osób spełniający wymogi UberX (rocznik 2006 >= 2005, 5 drzwi, 5 miejsc, aktualne OC i badanie techniczne).',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(89, 500, 380, 0.55, 18, 'B'),
  },
  {
    id: 'al-uber-prius-hybrid',
    portalKey: '__autolokale__',
    brand: 'Toyota',
    model: 'Prius Hybrid Uber Edition',
    generationOrVersion: '1.8 VVT-i Hybrid e-CVT · Przewóz Osób',
    category: 'UBER',
    condition: 'Używany',
    year: 2022,
    mileageKm: 76400,
    engineLabel: '1.8 Hybrid Synergy Drive',
    fuelType: 'Hybryda',
    powerHp: 122,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'hatchback',
    paintHex: '#f8fafc',
    paintName: 'Pure White',
    photoUrl: '/assets/aistudio/1796409280794_04b0ec14.jpg',
    locationCity: 'Metropolia Centralna · Dworzec / Centrum',
    sellerName: 'AutoLokale UBER Fleet',
    techConditionPct: 97,
    doorsCount: 5,
    seatsCount: 5,
    uberCompliant: true,
    hasValidOc: true,
    hasValidInspection: true,
    equipment: [
      'Licencja TAXI/UBER',
      'Spalanie 3,9 l/100 km w mieście',
      'Ważne OC + Przegląd TAXI',
      '5 drzwi · 5 miejsc · Kamera cofania',
    ],
    description:
      'Kultowa hybryda pod aplikacje przewozowe (UberX / Uber Comfort). Bardzo niskie spalanie paliwa opłacanego przez kierowcę.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(135, 850, 450, 0.65, 18, 'B'),
  },
  {
    id: 'al-uber-corolla-sedan',
    portalKey: '__autolokale__',
    brand: 'Toyota',
    model: 'Corolla Sedan 1.8 Hybrid',
    generationOrVersion: 'Comfort Tech e-CVT · Gotowa pod UberX/Comfort',
    category: 'UBER',
    condition: 'Nowy',
    year: 2024,
    mileageKm: 18500,
    engineLabel: '1.8 Hybrid 140 KM',
    fuelType: 'Hybryda',
    powerHp: 140,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'sedan',
    paintHex: '#e2e8f0',
    paintName: 'Pearl White',
    photoUrl: '/assets/aistudio/1796409299621_77dc2aaa.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'AutoLokale UBER Fleet',
    techConditionPct: 99,
    doorsCount: 4,
    seatsCount: 5,
    uberCompliant: true,
    hasValidOc: true,
    hasValidInspection: true,
    equipment: [
      'Homologacja TAXI + Wypis',
      'Ważne OC komunikacyjne + Przegląd',
      '4 drzwi · 5 miejsc',
      'Klimatyzacja 2-strefowa · Apple CarPlay',
    ],
    description:
      'Numer 1 wśród kierowców Uber w Polsce. Nowoczesny sedan spełniający normy UberX oraz Uber Comfort.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(149, 950, 500, 0.7, 18, 'B'),
  },
  {
    id: 'al-uber-superb-comfort',
    portalKey: '__autolokale__',
    brand: 'Skoda',
    model: 'Superb Liftback 2.0 TDI',
    generationOrVersion: 'Style DSG · Uber Comfort / Business',
    category: 'UBER',
    condition: 'Używany',
    year: 2023,
    mileageKm: 49000,
    engineLabel: '2.0 TDI 150 KM DSG',
    fuelType: 'Diesel',
    powerHp: 150,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'sedan',
    paintHex: '#1e293b',
    paintName: 'Black Magic Pearl',
    photoUrl: '/assets/aistudio/1796409289893_f3bd0973.jpg',
    locationCity: 'Metropolia Centralna · Lotnisko',
    sellerName: 'AutoLokale UBER Fleet',
    techConditionPct: 98,
    doorsCount: 5,
    seatsCount: 5,
    uberCompliant: true,
    hasValidOc: true,
    hasValidInspection: true,
    equipment: [
      'Klasa Uber Comfort (+35% stawki)',
      'Ogromna przestrzeń na nogi z tyłu',
      '5 drzwi · 5 miejsc · Aktualne OC i Przegląd',
      'Skórzane fotele podgrzewane',
    ],
    description:
      'Komfortowa limuzyna kwalifikująca się do wyższych stawek Uber Comfort i transferów lotniskowych.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(185, 1300, 500, 0.85, 18, 'B'),
  },
  {
    id: 'al-uber-eclass-black',
    portalKey: '__autolokale__',
    brand: 'Mercedes-Benz',
    model: 'Klasa E 220d Avantgarde',
    generationOrVersion: '9G-TRONIC · Uber Black & VIP',
    category: 'UBER',
    condition: 'Nowy',
    year: 2024,
    mileageKm: 22400,
    engineLabel: '2.0 CDI 197 KM Mild-Hybrid',
    fuelType: 'Diesel',
    powerHp: 197,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'sedan',
    paintHex: '#09090b',
    paintName: 'Obsidian Black',
    photoUrl: '/assets/aistudio/1796409326029_83be8425.jpg',
    locationCity: 'Metropolia Centralna · Strefa Biznes',
    sellerName: 'AutoLokale UBER Black Partner',
    techConditionPct: 100,
    doorsCount: 4,
    seatsCount: 5,
    uberCompliant: true,
    hasValidOc: true,
    hasValidInspection: true,
    equipment: [
      'Certyfikat Uber Black (+85% stawki)',
      'Skórzana tapicerka + oświetlenie Ambient',
      '4 drzwi · 5 miejsc · Pełne OC Taxi i Przegląd',
      'Automat 9G-TRONIC',
    ],
    description:
      'Reprezentacyjny Mercedes Klasy E przystosowany do przewozów VIP i kursów Uber Black z najwyższymi ocenami pasażerów.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(289, 2200, 450, 1.4, 18, 'B'),
  },
  {
    id: 'al-yaris-city',
    portalKey: '__autolokale__',
    brand: 'Toyota',
    model: 'Yaris Hybrid',
    generationOrVersion: '1.5 Hybrid Comfort',
    category: 'Małe samochody miejskie',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 14200,
    engineLabel: '1.5 Hybrid Dynamic Force',
    fuelType: 'Hybryda',
    powerHp: 116,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'hatchback',
    paintHex: '#e2e8f0',
    paintName: 'Platinum White',
    photoUrl: '/assets/aistudio/1796409280794_04b0ec14.jpg',
    locationCity: 'Metropolia Centralna · Lotnisko / Centrum',
    sellerName: 'AutoLokale Rent Fleet Sp. z o.o.',
    techConditionPct: 99,
    equipment: ['Kamera cofania', 'Apple CarPlay / Android Auto', 'Klimatyzacja automatyczna', 'Tempomat aktywny'],
    description: 'Ekonomiczny samochód miejski ze spalaniem 3.8 l/100 km. Idealny do codziennych dojazdów i pracy w mieście.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(139, 1000, 300, 0.85, 18, 'B'),
  },
  {
    id: 'al-clio-city',
    portalKey: '__autolokale__',
    brand: 'Renault',
    model: 'Clio TCe',
    generationOrVersion: '1.0 TCe Techno',
    category: 'Małe samochody miejskie',
    condition: 'Używany',
    year: 2024,
    mileageKm: 28400,
    engineLabel: '1.0 TCe Turbo',
    fuelType: 'Benzyna',
    powerHp: 90,
    gearbox: 'Manualna',
    drive: 'FWD',
    bodyType: 'hatchback',
    paintHex: '#2563eb',
    paintName: 'Iron Blue',
    photoUrl: '/assets/aistudio/1796409276261_7d849ce4.jpg',
    locationCity: 'Nowe Miasto Bursztynowe',
    sellerName: 'AutoLokale Rent Fleet Sp. z o.o.',
    techConditionPct: 96,
    equipment: ['Czujniki parkowania', 'Światła Full LED', 'Klimatyzacja', 'Bluetooth'],
    description: 'Zwinne i tanie w wynajmie auto miejskie dostępne od ręki z niską kaucją zwrotną.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(115, 800, 300, 0.75, 18, 'B'),
  },
  {
    id: 'al-octavia-family',
    portalKey: '__autolokale__',
    brand: 'Skoda',
    model: 'Octavia Combi',
    generationOrVersion: '2.0 TDI DSG Selection',
    category: 'Samochody rodzinne',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 19500,
    engineLabel: '2.0 TDI SCR',
    fuelType: 'Diesel',
    powerHp: 150,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'sedan',
    paintHex: '#475569',
    paintName: 'Graphite Grey',
    photoUrl: '/assets/aistudio/1796409303905_9ccc9e83.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'AutoLokale Rent Fleet Sp. z o.o.',
    techConditionPct: 98,
    equipment: ['Bagażnik 640L', 'Nawigacja Columbus', 'Podgrzewane fotele', 'Asystent pasa ruchu'],
    description: 'Przestronne kombi rodzinne i biznesowe z ogromnym zasięgiem na jednym baku.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(199, 1500, 400, 1.1, 19, 'B'),
  },
  {
    id: 'al-passat-family',
    portalKey: '__autolokale__',
    brand: 'Volkswagen',
    model: 'Passat Variant',
    generationOrVersion: '2.0 TDI Elegance DSG',
    category: 'Samochody rodzinne',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 16200,
    engineLabel: '2.0 TDI Evo',
    fuelType: 'Diesel',
    powerHp: 193,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'sedan',
    paintHex: '#1e293b',
    paintName: 'Deep Black Pearl',
    photoUrl: '/assets/aistudio/1796409289893_f3bd0973.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'AutoLokale Rent Fleet Sp. z o.o.',
    techConditionPct: 99,
    equipment: ['Fotele ErgoActive z masażem', 'Reflektory IQ.Light Matrix', 'Napęd 4Motion', 'Hak holowniczy'],
    description: 'Komfortowy samochód rodzinny klasy średniej na długie trasy autostradowe.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(239, 1800, 450, 1.25, 20, 'B'),
  },
  {
    id: 'al-x5-suv',
    portalKey: '__autolokale__',
    brand: 'BMW',
    model: 'X5 xDrive30d',
    generationOrVersion: 'G05 LCI M Pakiet',
    category: 'SUV-y',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 21000,
    engineLabel: '3.0 R6 TwinPower Turbo',
    fuelType: 'Diesel',
    powerHp: 298,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'suv',
    paintHex: '#0f172a',
    paintName: 'Carbon Black',
    photoUrl: '/assets/aistudio/1796409333200_c1b7b803.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'AutoLokale VIP & SUV Division',
    techConditionPct: 99,
    equipment: ['Zawieszenie pneumatyczne', 'Kamery 360°', 'Nagłośnienie Harman Kardon', 'Panorama dach'],
    description: 'Reprezentacyjny SUV z napędem xDrive łączący luksus z doskonałą dynamiką.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(480, 4000, 350, 2.2, 21, 'B'),
  },
  {
    id: 'al-ducato-van',
    portalKey: '__autolokale__',
    brand: 'Fiat',
    model: 'Ducato Maxi L4H2',
    generationOrVersion: '2.2 MultiJet3 180 KM',
    category: 'Vany i samochody dostawcze',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 34000,
    engineLabel: '2.2 MultiJet3 Diesel',
    fuelType: 'Diesel',
    powerHp: 180,
    gearbox: 'Manualna',
    drive: 'FWD',
    bodyType: 'boxy_suv',
    paintHex: '#f8fafc',
    paintName: 'Biały Cargo',
    photoUrl: '/assets/cars/van_fiat_ducato.jpg',
    locationCity: 'Metropolia Centralna · Baza Cargo',
    sellerName: 'AutoLokale Cargo & Van Rent',
    techConditionPct: 97,
    equipment: ['Przestrzeń ładunkowa 13 m³', 'Drzwi tylne 270°', 'Kamera cofania', 'Wzmocnione zawieszenie'],
    description: 'Duży furgon dostawczy na prawo jazdy kat. B (DMC 3500 kg). Gotowy do pracy kurierskiej i przeprowadzek.',
    canBuy: false,
    canRent: true,
    isDeliveryVan: true,
    gvwKg: 3500,
    payloadKg: 1380,
    cargoVolumeM3: 13.0,
    cargoDimensionsLabel: '3,70 × 1,87 × 1,93 m',
    rentalTerms: makeRentalTerms(260, 2000, 500, 1.15, 19, 'B'),
  },
  {
    id: 'al-proace-9os',
    portalKey: '__autolokale__',
    brand: 'Toyota',
    model: 'Proace Verso Long 9-os.',
    generationOrVersion: '2.0 D-4D VIP Shuttle 9-osobowy',
    category: 'Busy 9-osobowe',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 24500,
    engineLabel: '2.0 D-4D 177 KM',
    fuelType: 'Diesel',
    powerHp: 177,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'boxy_suv',
    paintHex: '#334155',
    paintName: 'Titanium Silver',
    photoUrl: '/assets/aistudio/1796865236643_b41276a6.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'AutoLokale Shuttle & Travel',
    techConditionPct: 99,
    equipment: ['9 pełnowymiarowych foteli', 'Klimatyzacja 3-strefowa', 'Drzwi przesuwne z obu stron', 'Przyciemniane szyby'],
    description: 'Komfortowy 9-osobowy bus na wyjazdy grupowe, transfery lotniskowe i dalekie trasy.',
    canBuy: false,
    canRent: true,
    isPassenger9Seater: true,
    rentalTerms: makeRentalTerms(320, 2500, 450, 1.4, 20, 'B'),
  },
  {
    id: 'al-sclass-premium',
    portalKey: '__autolokale__',
    brand: 'Mercedes-Benz',
    model: 'Klasa S 400d 4MATIC Long',
    generationOrVersion: 'AMG Line Executive',
    category: 'Samochody premium',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 11200,
    engineLabel: '3.0 R6 BiTurbo Diesel',
    fuelType: 'Diesel',
    powerHp: 330,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'sedan',
    paintHex: '#09090b',
    paintName: 'Obsidian Black Metallic',
    photoUrl: '/assets/aistudio/1796409326029_83be8425.jpg',
    locationCity: 'Metropolia Centralna · Strefa VIP',
    sellerName: 'AutoLokale Prestige Concierge',
    techConditionPct: 100,
    equipment: ['Fotele Executive z masażem gorącymi kamieniami', 'Nagłośnienie Burmester 4D', 'Skrętna tylna oś', 'Dociąganie drzwi'],
    description: 'Flagowa limuzyna zapewniająca najwyższy prestiż podczas spotkań biznesowych i kursów Uber Black.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(690, 6000, 300, 3.2, 21, 'B'),
  },
  {
    id: 'al-911-sport',
    portalKey: '__autolokale__',
    brand: 'Porsche',
    model: '911 Carrera 4S (992)',
    generationOrVersion: '3.0 Boxer BiTurbo PDK Sport Chrono',
    category: 'Samochody sportowe',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 8900,
    engineLabel: '3.0 B6 Twin-Turbo',
    fuelType: 'Benzyna',
    powerHp: 450,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'supercar',
    paintHex: '#dc2626',
    paintName: 'Guards Red',
    photoUrl: '/assets/aistudio/1796409331415_1fae0c10.jpg',
    locationCity: 'Metropolia Centralna · Salon Sport',
    sellerName: 'AutoLokale Exotic & Sport',
    techConditionPct: 100,
    equipment: ['Pakiet Sport Chrono', 'Sportowy układ wydechowy', 'Ceramiczne hamulce PCCB', 'Fotele kubełkowe Adaptive Plus'],
    description: 'Ikona motoryzacji sportowej. Przyspieszenie 0–100 km/h w 3,4 s i niesamowite wrażenia z jazdy.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(1190, 10000, 250, 4.5, 21, 'B'),
  },
  {
    id: 'al-audi-rs3-sportback',
    portalKey: '__autolokale__',
    brand: 'Audi',
    model: 'RS3 Sportback (8Y)',
    generationOrVersion: '2.5 TFSI R5 400 KM quattro S tronic',
    category: 'Samochody sportowe',
    condition: 'Nowy',
    year: 2024,
    mileageKm: 11400,
    engineLabel: '2.5 TFSI R5 Turbo',
    fuelType: 'Benzyna',
    powerHp: 400,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'hatchback',
    paintHex: '#64748b',
    paintName: 'Nardo Grey',
    photoUrl: '/assets/cars/rental_audi_rs3.jpg',
    locationCity: 'Metropolia Centralna · Strefa Sport',
    sellerName: 'AutoLokale Hot-Hatch & RS',
    techConditionPct: 99,
    equipment: ['Napęd quattro + RS Torque Rear', 'Wydech sportowy RS', 'Fotele kubełkowe skóra/alcantara', 'Matrix LED'],
    description: 'Kultowy 5-cylindrowy hot-hatch 400 KM (0–100 km/h w 3,8 s). Dostępny w wynajmie dobowym i weekendowym od 18 lat.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(650, 5000, 300, 2.8, 18, 'B'),
  },
  {
    id: 'al-amg-a35',
    portalKey: '__autolokale__',
    brand: 'Mercedes-AMG',
    model: 'A 35 4MATIC',
    generationOrVersion: '2.0 Turbo 306 KM AMG Night',
    category: 'Samochody sportowe',
    condition: 'Nowy',
    year: 2024,
    mileageKm: 14800,
    engineLabel: '2.0 R4 Turbo 4MATIC',
    fuelType: 'Benzyna',
    powerHp: 306,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'hatchback',
    paintHex: '#475569',
    paintName: 'Mountain Grey Metallic',
    photoUrl: '/assets/cars/rental_amg_a35.jpg',
    locationCity: 'Metropolia Centralna · Centrum',
    sellerName: 'AutoLokale Hot-Hatch & RS',
    techConditionPct: 99,
    equipment: ['Pakiet AMG Night', 'Kamery 360°', 'Zawieszenie AMG Ride Control', 'Nagłośnienie Burmester'],
    description: 'Zwinny i dynamiczny hot-hatch Mercedes-AMG z napędem na cztery koła 4MATIC. Idealny do miasta i szybkiej trasy.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(490, 4000, 320, 2.2, 18, 'B'),
  },
  {
    id: 'al-amg-a45s',
    portalKey: '__autolokale__',
    brand: 'Mercedes-AMG',
    model: 'A 45 S 4MATIC+',
    generationOrVersion: '2.0 Turbo 421 KM Aero Package',
    category: 'Samochody sportowe',
    condition: 'Nowy',
    year: 2024,
    mileageKm: 9200,
    engineLabel: '2.0 R4 Handcrafted Turbo',
    fuelType: 'Benzyna',
    powerHp: 421,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'hatchback',
    paintHex: '#eab308',
    paintName: 'Sun Yellow',
    photoUrl: '/assets/cars/rental_amg_a45s.jpg',
    locationCity: 'Metropolia Centralna · Salon Sport',
    sellerName: 'AutoLokale Hot-Hatch & RS',
    techConditionPct: 100,
    equipment: ['Pakiet aerodynamiczny AMG', 'Tryb Drift', 'Fotele AMG Performance', 'Kute felgi 19"'],
    description: 'Najmocniejszy seryjny 4-cylindrowy hot-hatch na świecie (421 KM, 0–100 km/h w 3,9 s). Gwarantowane emocje.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(720, 6000, 280, 3.1, 18, 'B'),
  },
  {
    id: 'al-vw-golf-8r',
    portalKey: '__autolokale__',
    brand: 'Volkswagen',
    model: 'Golf 8 R Performance',
    generationOrVersion: '2.0 TSI 333 KM 4Motion DSG',
    category: 'Samochody sportowe',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 6500,
    engineLabel: '2.0 TSI EA888 evo4',
    fuelType: 'Benzyna',
    powerHp: 333,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'hatchback',
    paintHex: '#1d4ed8',
    paintName: 'Lapiz Blue Metallic',
    photoUrl: '/assets/cars/rental_golf_8r.jpg',
    locationCity: 'Nowe Miasto Bursztynowe',
    sellerName: 'AutoLokale Hot-Hatch & RS',
    techConditionPct: 100,
    equipment: ['Wydech Akrapovič', 'Pakiet R-Performance (Vmax 270)', 'Napęd 4Motion z Torque Vectoring', 'DCC'],
    description: 'Uniwersalny hot-hatch na co dzień i na tor: 333 KM, DSG i świetna trakcja w każdych warunkach.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(460, 3500, 350, 2.0, 18, 'B'),
  },
  {
    id: 'al-bmw-m2-g87',
    portalKey: '__autolokale__',
    brand: 'BMW M',
    model: 'M2 (G87) Coupé',
    generationOrVersion: '3.0 R6 M TwinPower Turbo 480 KM',
    category: 'Samochody sportowe',
    condition: 'Nowy',
    year: 2024,
    mileageKm: 7800,
    engineLabel: '3.0 R6 S58 BiTurbo',
    fuelType: 'Benzyna',
    powerHp: 480,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'coupe',
    paintHex: '#38bdf8',
    paintName: 'Zandvoort Blue',
    photoUrl: '/assets/cars/rental_bmw_m2.jpg',
    locationCity: 'Metropolia Centralna · Salon Sport',
    sellerName: 'AutoLokale Exotic & Sport',
    techConditionPct: 99,
    equipment: ['Napęd na tył + aktywny dyferencjał M', 'Kubełki karbonowe M', 'Dach z włókna węglowego', 'M Drive Professional'],
    description: 'Czyste emocje w tylnonapędowym coupe BMW M. 480 KM z rzędowej szóstki S58 i rasowy wygląd.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(840, 7500, 260, 3.6, 18, 'B'),
  },
  {
    id: 'al-bmw-m3-touring',
    portalKey: '__autolokale__',
    brand: 'BMW M',
    model: 'M3 Touring (G81) Competition',
    generationOrVersion: '3.0 R6 M xDrive 530 KM',
    category: 'Samochody sportowe',
    condition: 'Nowy',
    year: 2024,
    mileageKm: 8300,
    engineLabel: '3.0 R6 S58 BiTurbo 530 KM',
    fuelType: 'Benzyna',
    powerHp: 530,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'sedan',
    paintHex: '#15803d',
    paintName: 'Isle of Man Green',
    photoUrl: '/assets/cars/rental_bmw_m3_touring.jpg',
    locationCity: 'Metropolia Centralna · Strefa VIP',
    sellerName: 'AutoLokale Prestige Concierge',
    techConditionPct: 100,
    equipment: ['Napęd M xDrive', 'Złote kute felgi 826M', 'Nagłośnienie Harman Kardon', 'Pojemny bagażnik 500L'],
    description: 'Super-kombi łączące praktyczność z osiągami supersamochodu (0–100 km/h w 3,6 s).',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(990, 9000, 280, 4.0, 18, 'B'),
  },
  {
    id: 'al-audi-rs6-avant',
    portalKey: '__autolokale__',
    brand: 'Audi',
    model: 'RS6 Avant Performance (C8)',
    generationOrVersion: '4.0 V8 TFSI 630 KM quattro',
    category: 'Samochody premium',
    condition: 'Nowy',
    year: 2024,
    mileageKm: 10100,
    engineLabel: '4.0 V8 BiTurbo TFSI',
    fuelType: 'Benzyna',
    powerHp: 630,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'sedan',
    paintHex: '#334155',
    paintName: 'Daytona Grey Metallic',
    photoUrl: '/assets/cars/rental_audi_rs6.jpg',
    locationCity: 'Metropolia Centralna · Strefa VIP',
    sellerName: 'AutoLokale Prestige Concierge',
    techConditionPct: 100,
    equipment: ['Hamulce ceramiczne RS', 'Wydech sportowy RS', 'Audio Bang & Olufsen 3D', 'Pneumatyka + skrętna oś'],
    description: 'Król autobahnów z 4-litrowym V8 o mocy 630 KM. Idealny na szybkie trasy biznesowe i wyjątkowe okazje.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(1390, 12000, 260, 5.2, 19, 'B'),
  },
  {
    id: 'al-cupra-formentor-vz5',
    portalKey: '__autolokale__',
    brand: 'Cupra',
    model: 'Formentor VZ5',
    generationOrVersion: '2.5 TSI R5 390 KM 4Drive',
    category: 'SUV-y',
    condition: 'Nowy',
    year: 2024,
    mileageKm: 12900,
    engineLabel: '2.5 TSI R5 Turbo (Audi Sport)',
    fuelType: 'Benzyna',
    powerHp: 390,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'suv',
    paintHex: '#1e3a5f',
    paintName: 'Petrol Blue Matte',
    photoUrl: '/assets/cars/rental_cupra_formentor.jpg',
    locationCity: 'Metropolia Centralna · Centrum',
    sellerName: 'AutoLokale Hot-Hatch & RS',
    techConditionPct: 98,
    equipment: ['Limitowana edycja z silnikiem 2.5 R5', 'Hamulce Akebono 6-tłoczkowe', 'Kubełki CUPBucket', 'Miedziane felgi 20"'],
    description: 'Drapieżny crossover coupe z tym samym 5-cylindrowym silnikiem co w Audi RS3. Świetny stosunek ceny do osiągów.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(580, 4500, 320, 2.5, 18, 'B'),
  },
  {
    id: 'al-amg-c63-se',
    portalKey: '__autolokale__',
    brand: 'Mercedes-AMG',
    model: 'C 63 S E Performance',
    generationOrVersion: '2.0 Turbo Hybrid 680 KM 4MATIC+',
    category: 'Samochody premium',
    condition: 'Nowy',
    year: 2024,
    mileageKm: 6100,
    engineLabel: '2.0 Turbo + e-Motor 680 KM',
    fuelType: 'Hybryda',
    powerHp: 680,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'sedan',
    paintHex: '#0f172a',
    paintName: 'Obsidian Black Metallic',
    photoUrl: '/assets/cars/rental_amg_c63.jpg',
    locationCity: 'Metropolia Centralna · Strefa VIP',
    sellerName: 'AutoLokale Exotic & Sport',
    techConditionPct: 100,
    equipment: ['680 KM / 1020 Nm', 'Skrętna tylna oś', 'Head-Up Display AMG', 'Burmester Surround 3D'],
    description: 'Hybrydowy sedan o mocy 680 KM z technologią F1 i napędem 4MATIC+. Potężny moment obrotowy od zera.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(1090, 9500, 260, 4.4, 19, 'B'),
  },
  {
    id: 'al-porsche-macan-gts',
    portalKey: '__autolokale__',
    brand: 'Porsche',
    model: 'Macan GTS',
    generationOrVersion: '2.9 V6 BiTurbo 440 KM PDK',
    category: 'SUV-y',
    condition: 'Nowy',
    year: 2024,
    mileageKm: 13200,
    engineLabel: '2.9 V6 Twin-Turbo',
    fuelType: 'Benzyna',
    powerHp: 440,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'suv',
    paintHex: '#b91c1c',
    paintName: 'Carmine Red',
    photoUrl: '/assets/cars/rental_porsche_macan_gts.jpg',
    locationCity: 'Metropolia Centralna · Salon Sport',
    sellerName: 'AutoLokale VIP & SUV Division',
    techConditionPct: 99,
    equipment: ['Pakiet Sport Chrono', 'Pneumatyka PASM GTS', 'Felgi 21" RS Spyder Design', 'Wydech sportowy Porsche'],
    description: 'Najbardziej sportowy kompaktowy SUV na rynku. Prowadzenie jak w coupe i komfort codziennej jazdy.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(790, 6500, 300, 3.3, 18, 'B'),
  },
];

// ============================================================================
// 2. PORTAL VANMARKET.PL — OGŁOSZENIA SAMOCHODÓW DOSTAWCZYCH (15 MAREK)
// ============================================================================
export const VANMARKET_BRANDS = [
  'Ford',
  'Mercedes-Benz',
  'Volkswagen',
  'Renault',
  'Peugeot',
  'Citroën',
  'Fiat',
  'Opel',
  'Iveco',
  'MAN',
  'Toyota',
  'Hyundai',
  'Kia',
  'Maxus',
  'Dacia',
] as const;

export const VANMARKET_CATEGORIES = [
  'Małe dostawczaki',
  'Średnie vany',
  'Duże furgony',
  'Elektryczne samochody dostawcze',
  'Samochody kurierskie',
] as const;

const VANMARKET_OFFERS: AutomotivePortalOffer[] = [
  {
    id: 'vm-ford-transit',
    portalKey: '__vanmarket__',
    brand: 'Ford',
    model: 'Transit L3H2',
    generationOrVersion: '2.0 EcoBlue 170 KM Heavy Duty',
    category: 'Duże furgony',
    condition: 'Używany',
    year: 2022,
    mileageKm: 118000,
    engineLabel: '2.0 EcoBlue Diesel',
    fuelType: 'Diesel',
    powerHp: 170,
    gearbox: 'Manualna',
    drive: 'RWD',
    bodyType: 'boxy_suv',
    paintHex: '#f8fafc',
    paintName: 'Frozen White',
    photoUrl: '/assets/cars/van_ford_transit.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'VanMarket Autoryzowany Dealer Flotowy',
    techConditionPct: 93,
    equipment: ['Paka 11,5 m³', 'Podgrzewana przednia szyba Quickclear', 'Tempomat', 'Czujniki parkowania przód/tył'],
    description: 'Sprawdzony furgon w świetnym stanie technicznym. Dostępny w zakupie gotówkowym oraz wynajmie krótko- i długoterminowym.',
    canBuy: true,
    purchasePricePln: 98500,
    canRent: true,
    isDeliveryVan: true,
    gvwKg: 3500,
    payloadKg: 1320,
    cargoVolumeM3: 11.5,
    cargoDimensionsLabel: '3,49 × 1,78 × 1,88 m',
    rentalTerms: makeRentalTerms(230, 1800, 450, 1.1, 18, 'B'),
  },
  {
    id: 'vm-mb-sprinter',
    portalKey: '__vanmarket__',
    brand: 'Mercedes-Benz',
    model: 'Sprinter 317 CDI',
    generationOrVersion: 'L3H2 PRO 9G-TRONIC Kurier Edition',
    category: 'Samochody kurierskie',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 40,
    engineLabel: '2.0 CDI OM654',
    fuelType: 'Diesel',
    powerHp: 170,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'boxy_suv',
    paintHex: '#e2e8f0',
    paintName: 'Arctic White',
    photoUrl: '/assets/cars/van_mb_sprinter.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Mercedes-Benz Van ProCenter',
    techConditionPct: 100,
    equipment: ['Zabudowa kurierska z półkami składanymi', 'System MBUX 10,25"', 'Kamera 360°', 'Fotel pneumatyczny kierowcy'],
    description: 'Wzorzec w branży kurierskiej. Fabrycznie nowy Sprinter z zabudową regałową pod paczki InPost i przesyłki ekspresowe.',
    canBuy: true,
    purchasePricePln: 194000,
    canRent: true,
    isDeliveryVan: true,
    gvwKg: 3500,
    payloadKg: 1290,
    cargoVolumeM3: 14.0,
    cargoDimensionsLabel: '4,30 × 1,78 × 1,94 m',
    rentalTerms: makeRentalTerms(310, 2500, 550, 1.3, 19, 'B'),
  },
  {
    id: 'vm-vw-crafter',
    portalKey: '__vanmarket__',
    brand: 'Volkswagen',
    model: 'Crafter 35 Furgon',
    generationOrVersion: '2.0 TDI 177 KM L4H3 Maxi',
    category: 'Duże furgony',
    condition: 'Używany',
    year: 2021,
    mileageKm: 146000,
    engineLabel: '2.0 TDI BiTurbo',
    fuelType: 'Diesel',
    powerHp: 177,
    gearbox: 'Manualna',
    drive: 'FWD',
    bodyType: 'boxy_suv',
    paintHex: '#ffffff',
    paintName: 'Candy White',
    photoUrl: '/assets/cars/van_vw_crafter.jpg',
    locationCity: 'Stary Toruń',
    sellerName: 'Kujawy Van-Import Sp. z o.o.',
    techConditionPct: 91,
    equipment: ['Przestrzeń ładunkowa 14,4 m³', 'Fotel ergoComfort', 'Asystent bocznego wiatru', 'LED'],
    description: 'Bardzo pojemny furgon L4H3 po pełnym serwisie rozrządu i układu hamulcowego.',
    canBuy: true,
    purchasePricePln: 104000,
    canRent: true,
    isDeliveryVan: true,
    gvwKg: 3500,
    payloadKg: 1250,
    cargoVolumeM3: 14.4,
    cargoDimensionsLabel: '4,30 × 1,83 × 1,96 m',
    rentalTerms: makeRentalTerms(245, 2000, 500, 1.15, 19, 'B'),
  },
  {
    id: 'vm-renault-master',
    portalKey: '__vanmarket__',
    brand: 'Renault',
    model: 'Master L3H2 Pack Clim',
    generationOrVersion: '2.3 dCi TwinTurbo 165 KM',
    category: 'Samochody kurierskie',
    condition: 'Używany',
    year: 2020,
    mileageKm: 178000,
    engineLabel: '2.3 dCi TwinTurbo',
    fuelType: 'Diesel',
    powerHp: 165,
    gearbox: 'Manualna',
    drive: 'FWD',
    bodyType: 'boxy_suv',
    paintHex: '#f1f5f9',
    paintName: 'Glacier White',
    photoUrl: '/assets/cars/van_renault_master.jpg',
    locationCity: 'Katowice-Południe',
    sellerName: 'Silesia Dostawcze Centrum',
    techConditionPct: 89,
    equipment: ['Paka wyłożona sklejką wodoodporną', 'Klimatyzacja', 'Tempomat', 'Zbiornik paliwa 105L'],
    description: 'Najpopularniejszy samochód dostawczy na polskich drogach. Bardzo niskie koszty utrzymania.',
    canBuy: true,
    purchasePricePln: 74900,
    canRent: true,
    isDeliveryVan: true,
    gvwKg: 3500,
    payloadKg: 1420,
    cargoVolumeM3: 13.0,
    cargoDimensionsLabel: '3,73 × 1,76 × 1,89 m',
    rentalTerms: makeRentalTerms(195, 1500, 500, 0.95, 18, 'B'),
  },
  {
    id: 'vm-peugeot-boxer',
    portalKey: '__vanmarket__',
    brand: 'Peugeot',
    model: 'Boxer Furgon PRO',
    generationOrVersion: '2.2 BlueHDi 165 KM L3H2',
    category: 'Duże furgony',
    condition: 'Używany',
    year: 2022,
    mileageKm: 96000,
    engineLabel: '2.2 BlueHDi',
    fuelType: 'Diesel',
    powerHp: 165,
    gearbox: 'Manualna',
    drive: 'FWD',
    bodyType: 'boxy_suv',
    paintHex: '#e2e8f0',
    paintName: 'Blanc Banquise',
    photoUrl: '/assets/cars/van_peugeot_boxer.jpg',
    locationCity: 'Nowe Miasto Bursztynowe',
    sellerName: 'Auto-Flota Polska',
    techConditionPct: 94,
    equipment: ['Kamera cofania', 'Drzwi 270 stopni', 'Klimatyzacja', 'Zawieszenie dwupiórowe'],
    description: 'Zadbany Peugeot Boxer z kompletną historią serwisową ASO.',
    canBuy: true,
    purchasePricePln: 89000,
    canRent: true,
    isDeliveryVan: true,
    gvwKg: 3500,
    payloadKg: 1410,
    cargoVolumeM3: 13.0,
    cargoDimensionsLabel: '3,70 × 1,87 × 1,93 m',
    rentalTerms: makeRentalTerms(210, 1600, 450, 1.0, 18, 'B'),
  },
  {
    id: 'vm-citroen-berlingo',
    portalKey: '__vanmarket__',
    brand: 'Citroën',
    model: 'Berlingo Van M',
    generationOrVersion: '1.5 BlueHDi 130 KM Worker',
    category: 'Małe dostawczaki',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 15,
    engineLabel: '1.5 BlueHDi',
    fuelType: 'Diesel',
    powerHp: 130,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'boxy_suv',
    paintHex: '#cbd5e1',
    paintName: 'Platinium Grey',
    photoUrl: '/assets/aistudio/1796865235136_afec6ff4.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Citroën Professional Polska',
    techConditionPct: 100,
    equipment: ['Kabina Extenso 3-miejscowa', 'Ładowność 950 kg', 'Grip Control', 'Czujniki parkowania'],
    description: 'Zwrotny mały dostawczak idealny do szybkich dostaw miejskich i serwisowych.',
    canBuy: true,
    purchasePricePln: 96000,
    canRent: true,
    isDeliveryVan: true,
    gvwKg: 2370,
    payloadKg: 950,
    cargoVolumeM3: 3.8,
    cargoDimensionsLabel: '1,81 × 1,23 × 1,20 m',
    rentalTerms: makeRentalTerms(160, 1200, 400, 0.85, 18, 'B'),
  },
  {
    id: 'vm-fiat-ducato',
    portalKey: '__vanmarket__',
    brand: 'Fiat',
    model: 'Ducato Furgon L4H3',
    generationOrVersion: '2.2 MultiJet3 180 KM Maxi',
    category: 'Duże furgony',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 25,
    engineLabel: '2.2 MultiJet3',
    fuelType: 'Diesel',
    powerHp: 180,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'boxy_suv',
    paintHex: '#ffffff',
    paintName: 'Biały Ducato',
    photoUrl: '/assets/cars/van_fiat_ducato.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Fiat Professional Salon Centralny',
    techConditionPct: 100,
    equipment: ['Kubatura 17 m³', 'Automat 9-biegowy', 'Światła Full LED', 'Cyfrowe zegary'],
    description: 'Największy wariant kubaturowy L4H3 z nową automatyczną skrzynią biegów.',
    canBuy: true,
    purchasePricePln: 162000,
    canRent: true,
    isDeliveryVan: true,
    gvwKg: 3500,
    payloadKg: 1280,
    cargoVolumeM3: 17.0,
    cargoDimensionsLabel: '4,07 × 1,87 × 2,17 m',
    rentalTerms: makeRentalTerms(275, 2200, 500, 1.2, 18, 'B'),
  },
  {
    id: 'vm-opel-vivaro',
    portalKey: '__vanmarket__',
    brand: 'Opel',
    model: 'Vivaro Furgon Long',
    generationOrVersion: '2.0 Turbo D 145 KM',
    category: 'Średnie vany',
    condition: 'Używany',
    year: 2023,
    mileageKm: 54000,
    engineLabel: '2.0 Turbo D',
    fuelType: 'Diesel',
    powerHp: 145,
    gearbox: 'Manualna',
    drive: 'FWD',
    bodyType: 'boxy_suv',
    paintHex: '#94a3b8',
    paintName: 'Quartz Silver',
    photoUrl: '/assets/aistudio/1796865236643_b41276a6.jpg',
    locationCity: 'Gdańsk-Port',
    sellerName: 'Baltic Van Center',
    techConditionPct: 95,
    equipment: ['System FlexCargo', 'Mieści 3 europalety', 'Drzwi przesuwne', 'Klimatyzacja'],
    description: 'Uniwersalny średni van, który bez problemu wjeżdża na parkingi podziemne (wysokość 1,90 m).',
    canBuy: true,
    purchasePricePln: 108000,
    canRent: true,
    isDeliveryVan: true,
    gvwKg: 3100,
    payloadKg: 1350,
    cargoVolumeM3: 6.1,
    cargoDimensionsLabel: '2,86 × 1,63 × 1,40 m',
    rentalTerms: makeRentalTerms(215, 1600, 450, 1.0, 18, 'B'),
  },
  {
    id: 'vm-iveco-daily',
    portalKey: '__vanmarket__',
    brand: 'Iveco',
    model: 'Daily 35S18 Hi-Matic',
    generationOrVersion: '3.0 HPI 180 KM L4H2 Rama kratownicowa',
    category: 'Duże furgony',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 50,
    engineLabel: '3.0 F1C HPI Diesel',
    fuelType: 'Diesel',
    powerHp: 180,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'boxy_suv',
    paintHex: '#f8fafc',
    paintName: 'Biały Polar',
    photoUrl: '/assets/cars/van_iveco_daily.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'IVECO Poland Autoryzowany Punkt',
    techConditionPct: 100,
    equipment: ['Skrzynia automatyczna Hi-Matic 8HP', 'Konstrukcja ramowa', 'Kubatura 16 m³', 'Uciąg na haku 3,5 t'],
    description: 'Pancerny samochód dostawczy na ramie z legendarnym silnikiem 3.0 HPI.',
    canBuy: true,
    purchasePricePln: 188000,
    canRent: true,
    isDeliveryVan: true,
    gvwKg: 3500,
    payloadKg: 1340,
    cargoVolumeM3: 16.0,
    cargoDimensionsLabel: '4,68 × 1,80 × 1,90 m',
    rentalTerms: makeRentalTerms(295, 2400, 550, 1.25, 19, 'B'),
  },
  {
    id: 'vm-man-etge',
    portalKey: '__vanmarket__',
    brand: 'MAN',
    model: 'eTGE 3.140 Electric',
    generationOrVersion: 'L3H2 100 kW Zero Emission',
    category: 'Elektryczne samochody dostawcze',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 10,
    engineLabel: 'Napęd elektryczny 136 KM',
    fuelType: 'Elektryczny',
    powerHp: 136,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'boxy_suv',
    paintHex: '#f8fafc',
    paintName: 'Pure White EV',
    photoUrl: '/assets/aistudio/1796865252241_b439d728.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'MAN Truck & Bus Polska',
    techConditionPct: 100,
    equipment: ['Szybkie ładowanie CCS', 'Wjazd do Stref Czystego Transportu', 'Kamera cofania', 'Nawigacja MAN Media Van'],
    description: 'W pełni elektryczny furgon MAN eTGE o pojemności 11,3 m³ stworzony do logistyki miejskiej.',
    canBuy: true,
    purchasePricePln: 260000,
    canRent: true,
    isDeliveryVan: true,
    gvwKg: 3500,
    payloadKg: 950,
    cargoVolumeM3: 11.3,
    cargoDimensionsLabel: '3,45 × 1,83 × 1,72 m',
    rentalTerms: makeRentalTerms(340, 2800, 350, 1.35, 19, 'B'),
  },
  {
    id: 'vm-toyota-proace-max',
    portalKey: '__vanmarket__',
    brand: 'Toyota',
    model: 'Proace Max L3H2',
    generationOrVersion: '2.2 D-4D 180 KM Professional',
    category: 'Samochody kurierskie',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 15,
    engineLabel: '2.2 D-4D Turbo',
    fuelType: 'Diesel',
    powerHp: 180,
    gearbox: 'Manualna',
    drive: 'FWD',
    bodyType: 'boxy_suv',
    paintHex: '#ffffff',
    paintName: 'Ice White',
    photoUrl: '/assets/aistudio/1796865238632_293f2ad6.jpg',
    locationCity: 'Nowe Miasto Bursztynowe',
    sellerName: 'Toyota Professional Bursztyn',
    techConditionPct: 100,
    equipment: ['Gwarancja PRO 3 lata / 1 000 000 km', 'Paka 13 m³', 'System Toyota Safety Sense', 'Kamera HD'],
    description: 'Najnowszy ciężki furgon w gamie Toyota Professional do intensywnej pracy kurierskiej.',
    canBuy: true,
    purchasePricePln: 165000,
    canRent: true,
    isDeliveryVan: true,
    gvwKg: 3500,
    payloadKg: 1400,
    cargoVolumeM3: 13.0,
    cargoDimensionsLabel: '3,70 × 1,87 × 1,93 m',
    rentalTerms: makeRentalTerms(265, 2100, 500, 1.15, 18, 'B'),
  },
  {
    id: 'vm-hyundai-h350',
    portalKey: '__vanmarket__',
    brand: 'Hyundai',
    model: 'H350 Cargo L3H2',
    generationOrVersion: '2.5 CRDi 170 KM',
    category: 'Średnie vany',
    condition: 'Używany',
    year: 2020,
    mileageKm: 152000,
    engineLabel: '2.5 CRDi Diesel',
    fuelType: 'Diesel',
    powerHp: 170,
    gearbox: 'Manualna',
    drive: 'RWD',
    bodyType: 'boxy_suv',
    paintHex: '#cbd5e1',
    paintName: 'Sleek Silver',
    photoUrl: '/assets/aistudio/1796865222163_40a8fbda.jpg',
    locationCity: 'Katowice-Południe',
    sellerName: 'Auto-Komis Śląsk Van',
    techConditionPct: 88,
    equipment: ['Napęd na tył', 'Paka 12,9 m³', 'Klimatyzacja', 'Czujniki parkowania'],
    description: 'Solidny dostawczak z dynamicznym silnikiem 2.5 CRDi w bardzo atrakcyjnej cenie.',
    canBuy: true,
    purchasePricePln: 68500,
    canRent: true,
    isDeliveryVan: true,
    gvwKg: 3500,
    payloadKg: 1320,
    cargoVolumeM3: 12.9,
    cargoDimensionsLabel: '3,78 × 1,79 × 1,95 m',
    rentalTerms: makeRentalTerms(185, 1400, 450, 0.9, 18, 'B'),
  },
  {
    id: 'vm-kia-pv5',
    portalKey: '__vanmarket__',
    brand: 'Kia',
    model: 'PV5 Cargo Electric',
    generationOrVersion: 'PBV e-Platform Long Range',
    category: 'Elektryczne samochody dostawcze',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 5,
    engineLabel: 'EV PBV Drive 163 KM',
    fuelType: 'Elektryczny',
    powerHp: 163,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'boxy_suv',
    paintHex: '#f1f5f9',
    paintName: 'Clear White PBV',
    photoUrl: '/assets/aistudio/1796865230800_10bcd87d.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Kia PBV Business Center',
    techConditionPct: 100,
    equipment: ['Niski próg załadunku 419 mm', 'Funkcja V2L 230V na pace', 'Zasięg 400 km WLTP', 'Cyfrowy klucz'],
    description: 'Futurystyczny van elektryczny Kia PV5 Cargo zaprojektowany specjalnie dla kurierów i logistyki.',
    canBuy: true,
    purchasePricePln: 155000,
    canRent: true,
    isDeliveryVan: true,
    gvwKg: 2950,
    payloadKg: 850,
    cargoVolumeM3: 5.0,
    cargoDimensionsLabel: '2,25 × 1,52 × 1,45 m',
    rentalTerms: makeRentalTerms(235, 1900, 400, 1.05, 18, 'B'),
  },
  {
    id: 'vm-maxus-deliver9',
    portalKey: '__vanmarket__',
    brand: 'Maxus',
    model: 'eDeliver 9 L3H2',
    generationOrVersion: '204 KM Bateria 88 kWh',
    category: 'Elektryczne samochody dostawcze',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 20,
    engineLabel: 'EV 150 kW (204 KM)',
    fuelType: 'Elektryczny',
    powerHp: 204,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'boxy_suv',
    paintHex: '#ffffff',
    paintName: 'Blanc Maxus',
    photoUrl: '/assets/aistudio/1796865224857_45d7419f.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Maxus Polska Vans',
    techConditionPct: 100,
    equipment: ['Bateria LFP 88 kWh', 'Paka 11 m³', 'Kamera cofania', 'Ekran dotykowy 10"'],
    description: 'Duży elektryczny samochód dostawczy o świetnym stosunku ceny do możliwości przewozowych.',
    canBuy: true,
    purchasePricePln: 245000,
    canRent: true,
    isDeliveryVan: true,
    gvwKg: 3500,
    payloadKg: 1040,
    cargoVolumeM3: 11.0,
    cargoDimensionsLabel: '3,41 × 1,80 × 1,79 m',
    rentalTerms: makeRentalTerms(315, 2500, 400, 1.25, 19, 'B'),
  },
  {
    id: 'vm-dacia-dokker',
    portalKey: '__vanmarket__',
    brand: 'Dacia',
    model: 'Dokker Van Express',
    generationOrVersion: '1.5 Blue dCi 95 KM Confort',
    category: 'Małe dostawczaki',
    condition: 'Używany',
    year: 2020,
    mileageKm: 138000,
    engineLabel: '1.5 dCi Diesel',
    fuelType: 'Diesel',
    powerHp: 95,
    gearbox: 'Manualna',
    drive: 'FWD',
    bodyType: 'boxy_suv',
    paintHex: '#f8fafc',
    paintName: 'Biały Alpejski',
    photoUrl: '/assets/aistudio/1796865217274_9f2742f4.jpg',
    locationCity: 'Wieś Lipowa',
    sellerName: 'Auto-Handel Dolina',
    techConditionPct: 90,
    equipment: ['Spalanie 4,4 l/100 km', 'Drzwi boczne przesuwne', 'Klimatyzacja', 'Radio Bluetooth'],
    description: 'Najtańszy w zakupie i utrzymaniu mały samochód dostawczy na start działalności lub pracy kurierskiej.',
    canBuy: true,
    purchasePricePln: 36900,
    canRent: true,
    isDeliveryVan: true,
    gvwKg: 1950,
    payloadKg: 750,
    cargoVolumeM3: 3.3,
    cargoDimensionsLabel: '1,90 × 1,17 × 1,27 m',
    rentalTerms: makeRentalTerms(110, 750, 400, 0.65, 18, 'B'),
  },
];

// ============================================================================
// 3. PORTAL TRUCKMARKET.PL — RYNEK SAMOCHODÓW CIĘŻAROWYCH (KAT. C ORAZ C+E)
// ============================================================================
export const TRUCKMARKET_BRANDS = [
  'MAN',
  'Mercedes-Benz',
  'Volvo',
  'Scania',
  'DAF',
  'Iveco',
  'Renault Trucks',
  'Ford Trucks',
] as const;

export const TRUCKMARKET_CATEGORIES = [
  'Ciężarówki na kategorię C',
  'Ciągniki siodłowe na kategorię C+E',
  'Samochody z kontenerem',
  'Chłodnie',
  'Plandeki',
  'Wywrotki',
  'Ciężarówki używane',
  'Ciężarówki nowe',
] as const;

const TRUCKMARKET_OFFERS: AutomotivePortalOffer[] = [
  {
    id: 'tm-mb-atego-new',
    portalKey: '__truckmarket__',
    brand: 'Mercedes-Benz',
    model: 'Atego 1224 Kontener',
    generationOrVersion: '7.7L OM936 238 KM Euro 6e (2025)',
    category: 'Ciężarówki na kategorię C',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 50,
    engineLabel: '7.7L R6 Diesel OM936',
    fuelType: 'Diesel',
    powerHp: 238,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'boxy_suv',
    paintHex: '#f8fafc',
    paintName: 'Arctic White',
    photoUrl: TRUCK_MEDIA.catcAtegoNew,
    locationCity: 'Metropolia Centralna · Truck Center',
    sellerName: 'Mercedes-Benz Trucks Polska',
    techConditionPct: 100,
    equipment: ['Zabudowa kontenerowa 18 europalet', 'Winda załadowcza Dhollandia 1500 kg', 'PowerShift 3', 'Pneumatyka tył'],
    description: 'Fabrycznie nowe podwozie dystrybucyjne Mercedes-Benz Atego 1224 (DMC 12 000 kg) na prawo jazdy kategorii C.',
    canBuy: true,
    purchasePricePln: 390000,
    canRent: true,
    isTruckCatC: true,
    gvwKg: 12000,
    payloadKg: 5800,
    cargoVolumeM3: 44.0,
    cargoDimensionsLabel: '7,20 × 2,48 × 2,50 m',
    truckBodyTypeLabel: 'Kontener z windą',
    rentalTerms: makeRentalTerms(590, 5000, 600, 2.2, 21, 'C'),
  },
  {
    id: 'tm-man-tgl-new',
    portalKey: '__truckmarket__',
    brand: 'MAN',
    model: 'TGL 12.250 Kontener',
    generationOrVersion: '6.9L D0836 250 KM TipMatic (2025)',
    category: 'Samochody z kontenerem',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 35,
    engineLabel: '6.9L R6 Diesel D0836',
    fuelType: 'Diesel',
    powerHp: 250,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'boxy_suv',
    paintHex: '#ffffff',
    paintName: 'MAN Pure White',
    photoUrl: TRUCK_MEDIA.catcManNew,
    locationCity: 'Metropolia Centralna',
    sellerName: 'MAN Truck & Bus Polska',
    techConditionPct: 100,
    equipment: ['Skrzynia MAN TipMatic', 'Zabudowa kontener', 'Asystent pasa ruchu LDW', 'Klimatyzacja Climatronic'],
    description: 'Nowy MAN TGL 12.250 (DMC 12t) na kategorię C — niezawodna ciężarówka dystrybucyjna.',
    canBuy: true,
    purchasePricePln: 410000,
    canRent: true,
    isTruckCatC: true,
    gvwKg: 12000,
    payloadKg: 5750,
    cargoVolumeM3: 45.0,
    cargoDimensionsLabel: '7,30 × 2,48 × 2,50 m',
    truckBodyTypeLabel: 'Kontener',
    rentalTerms: makeRentalTerms(620, 5000, 600, 2.3, 21, 'C'),
  },
  {
    id: 'tm-iveco-eurocargo-new',
    portalKey: '__truckmarket__',
    brand: 'Iveco',
    model: 'Eurocargo ML120E25 Chłodnia',
    generationOrVersion: '6.7L Tector 7 250 KM Frigoblock',
    category: 'Chłodnie',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 40,
    engineLabel: '6.7L Tector 7 Diesel',
    fuelType: 'Diesel',
    powerHp: 250,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'boxy_suv',
    paintHex: '#f8fafc',
    paintName: 'Biały Polar',
    photoUrl: TRUCK_MEDIA.catcIvecoNew,
    locationCity: 'Nowe Miasto Bursztynowe',
    sellerName: 'IVECO Heavy & Medium Trucks',
    techConditionPct: 100,
    equipment: ['Izoterma z agregatem Thermo King -25°C', 'Rejestrator temperatury ATP', 'Winda załadowcza', 'Kabina dzienna'],
    description: 'Nowa ciężarówka chłodnia na kategorię C do przewozu żywności, leków i ładunków w kontrolowanej temperaturze.',
    canBuy: true,
    purchasePricePln: 380000,
    canRent: true,
    isTruckCatC: true,
    gvwKg: 12000,
    payloadKg: 5400,
    cargoVolumeM3: 41.0,
    cargoDimensionsLabel: '7,10 × 2,46 × 2,35 m',
    truckBodyTypeLabel: 'Chłodnia ATP',
    rentalTerms: makeRentalTerms(610, 5000, 600, 2.2, 21, 'C'),
  },
  {
    id: 'tm-mb-atego-used',
    portalKey: '__truckmarket__',
    brand: 'Mercedes-Benz',
    model: 'Atego 1224 (2016)',
    generationOrVersion: '7.7L 238 KM 4x2 Kontener',
    category: 'Ciężarówki używane',
    condition: 'Używany',
    year: 2016,
    mileageKm: 420000,
    engineLabel: '7.7L Diesel Euro 6',
    fuelType: 'Diesel',
    powerHp: 238,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'boxy_suv',
    paintHex: '#f1f5f9',
    paintName: 'Biały Flotowy',
    photoUrl: TRUCK_MEDIA.catcAtegoUsed,
    locationCity: 'Stary Toruń',
    sellerName: 'EuroTruck Giełda Toruń',
    techConditionPct: 84,
    equipment: ['Kontener z windą', 'DMC 12 000 kg', 'Tachograf cyfrowy', 'Opony 80%'],
    description: 'Używana ciężarówka Mercedes-Benz Atego 1224 na kategorię C w dobrym stanie technicznym, gotowa do pracy.',
    canBuy: true,
    purchasePricePln: 105000,
    canRent: true,
    isTruckCatC: true,
    gvwKg: 12000,
    payloadKg: 5700,
    cargoVolumeM3: 43.0,
    cargoDimensionsLabel: '7,20 × 2,47 × 2,45 m',
    truckBodyTypeLabel: 'Kontener',
    rentalTerms: makeRentalTerms(360, 3000, 550, 1.6, 21, 'C'),
  },
  {
    id: 'tm-man-tgl-used',
    portalKey: '__truckmarket__',
    brand: 'MAN',
    model: 'TGL 12.220 Plandeka (2015)',
    generationOrVersion: '4.6L 220 KM Firanka 18 palet',
    category: 'Plandeki',
    condition: 'Używany',
    year: 2015,
    mileageKm: 560000,
    engineLabel: '4.6L D0834 Diesel',
    fuelType: 'Diesel',
    powerHp: 220,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'boxy_suv',
    paintHex: '#e2e8f0',
    paintName: 'Biały / Niebieska plandeka',
    photoUrl: TRUCK_MEDIA.catcManUsed,
    locationCity: 'Katowice-Południe',
    sellerName: 'Trans-Komis Śląsk',
    techConditionPct: 81,
    equipment: ['Zabudowa plandeka z suwanym dachem Edscha', 'Kabina sypialna z leżanką', 'Webasto', 'DMC 12 000 kg'],
    description: 'Przystępna cenowo ciężarówka z plandeką typu firanka na kategorię C.',
    canBuy: true,
    purchasePricePln: 89000,
    canRent: true,
    isTruckCatC: true,
    gvwKg: 12000,
    payloadKg: 6100,
    cargoVolumeM3: 46.0,
    cargoDimensionsLabel: '7,40 × 2,48 × 2,55 m',
    truckBodyTypeLabel: 'Plandeka firanka',
    rentalTerms: makeRentalTerms(320, 2500, 550, 1.5, 21, 'C'),
  },
  {
    id: 'tm-iveco-used-tipper',
    portalKey: '__truckmarket__',
    brand: 'Iveco',
    model: 'Eurocargo 120E22 Wywrotka',
    generationOrVersion: '3-stronna wywrotka Meiller Kipper',
    category: 'Wywrotki',
    condition: 'Używany',
    year: 2016,
    mileageKm: 390000,
    engineLabel: '6.7L Tector 220 KM',
    fuelType: 'Diesel',
    powerHp: 220,
    gearbox: 'Manualna',
    drive: 'RWD',
    bodyType: 'boxy_suv',
    paintHex: '#f8fafc',
    paintName: 'Biały Budowlany',
    photoUrl: TRUCK_MEDIA.catcIvecoUsed,
    locationCity: 'Gryfów-Zdrój',
    sellerName: 'Karkonosze Bud-Trans',
    techConditionPct: 83,
    equipment: ['Zabudowa wywrotka 3-stronna Meiller', 'Blokada mostu', 'Hydraulika siłowa', 'DMC 12 000 kg'],
    description: 'Wytrzymała ciężarówka wywrotka na kategorię C do transportu kruszywa, materiałów budowlanych i palet.',
    canBuy: true,
    purchasePricePln: 96000,
    canRent: true,
    isTruckCatC: true,
    gvwKg: 12000,
    payloadKg: 6200,
    cargoVolumeM3: 14.0,
    cargoDimensionsLabel: '4,60 × 2,35 × 1,30 m',
    truckBodyTypeLabel: 'Wywrotka 3-stronna',
    rentalTerms: makeRentalTerms(350, 2800, 500, 1.6, 21, 'C'),
  },
  {
    id: 'tm-scania-r500-ce',
    portalKey: '__truckmarket__',
    brand: 'Scania',
    model: 'R 500 A4x2NA Highline',
    generationOrVersion: '13.0L DC13 500 KM Opticruise Retarder',
    category: 'Ciągniki siodłowe na kategorię C+E',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 120,
    engineLabel: '13.0L DC13 500 KM Euro 6',
    fuelType: 'Diesel',
    powerHp: 500,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'boxy_suv',
    paintHex: '#1e3a8a',
    paintName: 'Sapphire Blue Metallic',
    photoUrl: TRUCK_MEDIA.scaniaR500Ext,
    locationCity: 'Metropolia Centralna · Baza TIR',
    sellerName: 'Scania Polska S.A.',
    techConditionPct: 100,
    equipment: ['Retarder R4100D', 'Zbiorniki 1200L', 'Klimatyzacja postojowa', 'Kabina sypialna Highline'],
    description: 'Flagowy ciągnik siodłowy dalekobieżny na prawo jazdy kat. C+E. Najniższe zużycie paliwa na trasach międzynarodowych.',
    canBuy: true,
    purchasePricePln: 540000,
    canRent: true,
    isTruckCatC: true,
    isTractorCatCE: true,
    gvwKg: 40000,
    payloadKg: 24000,
    truckBodyTypeLabel: 'Ciągnik siodłowy 4x2 (C+E)',
    rentalTerms: makeRentalTerms(780, 7500, 800, 2.8, 21, 'CE'),
  },
  {
    id: 'tm-volvo-fh500-ce',
    portalKey: '__truckmarket__',
    brand: 'Volvo',
    model: 'FH 500 Globetrotter XL',
    generationOrVersion: 'I-Save D13TC Turbo Compound',
    category: 'Ciągniki siodłowe na kategorię C+E',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 80,
    engineLabel: '12.8L D13K500 I-Save',
    fuelType: 'Diesel',
    powerHp: 500,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'boxy_suv',
    paintHex: '#0f172a',
    paintName: 'Midnight Black',
    photoUrl: TRUCK_MEDIA.volvoExt,
    locationCity: 'Metropolia Centralna',
    sellerName: 'Volvo Trucks Polska',
    techConditionPct: 100,
    equipment: ['Skrzynia I-Shift', 'Aktywny układ kierowniczy VDS', 'Hamulec silnikowy VEB+', 'Kabina Globetrotter XL'],
    description: 'Nowoczesny ciągnik siodłowy Volvo FH 500 I-Save na kategorię C+E.',
    canBuy: true,
    purchasePricePln: 535000,
    canRent: true,
    isTruckCatC: true,
    isTractorCatCE: true,
    gvwKg: 40000,
    payloadKg: 24000,
    truckBodyTypeLabel: 'Ciągnik siodłowy 4x2 (C+E)',
    rentalTerms: makeRentalTerms(760, 7500, 800, 2.75, 21, 'CE'),
  },
  {
    id: 'tm-daf-xgplus-ce',
    portalKey: '__truckmarket__',
    brand: 'DAF',
    model: 'XG+ 530 FT',
    generationOrVersion: 'PACCAR MX-13 530 KM TraXon',
    category: 'Ciężarówki nowe',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 60,
    engineLabel: '12.9L PACCAR MX-13',
    fuelType: 'Diesel',
    powerHp: 530,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'boxy_suv',
    paintHex: '#d97706',
    paintName: 'Tuscan Yellow Metallic',
    photoUrl: TRUCK_MEDIA.dafXgPlusExt,
    locationCity: 'Nowe Miasto Bursztynowe',
    sellerName: 'DAF Trucks Polska Dealer',
    techConditionPct: 100,
    equipment: ['Kamery DAF Digital Vision zamiast lusterek', 'Największa kabina na rynku 12,5 m³', 'Intarder ZF', 'Fotel Xtra Leather'],
    description: 'Ciągnik siodłowy nowej generacji DAF XG+ 530 z ogromną kabiną sypialną.',
    canBuy: true,
    purchasePricePln: 525000,
    canRent: true,
    isTruckCatC: true,
    isTractorCatCE: true,
    gvwKg: 40000,
    payloadKg: 24000,
    truckBodyTypeLabel: 'Ciągnik siodłowy 4x2 (C+E)',
    rentalTerms: makeRentalTerms(740, 7000, 800, 2.7, 21, 'CE'),
  },
  {
    id: 'tm-renault-t-high',
    portalKey: '__truckmarket__',
    brand: 'Renault Trucks',
    model: 'T High 480 Turbo Compound',
    generationOrVersion: 'DE13 TC 480 KM Optidriver',
    category: 'Ciągniki siodłowe na kategorię C+E',
    condition: 'Używany',
    year: 2022,
    mileageKm: 245000,
    engineLabel: '12.8L DE13 Turbo Compound',
    fuelType: 'Diesel',
    powerHp: 480,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'boxy_suv',
    paintHex: '#dc2626',
    paintName: 'Crimson Red Fleet',
    photoUrl: TRUCK_MEDIA.euroFleetExt,
    locationCity: 'Gdańsk-Port',
    sellerName: 'Port Truck Logistics Gdańsk',
    techConditionPct: 91,
    equipment: ['Płaska podłoga w kabinie T High', 'Optibrake+', 'Lodówka 40L', '2 zbiorniki paliwa 1150L'],
    description: 'Zadbany ciągnik siodłowy po kontrakcie serwisowym z płaską podłogą w kabinie.',
    canBuy: true,
    purchasePricePln: 265000,
    canRent: true,
    isTruckCatC: true,
    isTractorCatCE: true,
    gvwKg: 40000,
    payloadKg: 24000,
    truckBodyTypeLabel: 'Ciągnik siodłowy (C+E)',
    rentalTerms: makeRentalTerms(520, 4800, 750, 2.2, 21, 'CE'),
  },
  {
    id: 'tm-ford-fmax',
    portalKey: '__truckmarket__',
    brand: 'Ford Trucks',
    model: 'F-MAX 500 MegaCab',
    generationOrVersion: '12.7L Ecotorq 500 KM ZF TraXon',
    category: 'Ciężarówki używane',
    condition: 'Używany',
    year: 2021,
    mileageKm: 280000,
    engineLabel: '12.7L Ecotorq Euro 6',
    fuelType: 'Diesel',
    powerHp: 500,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'boxy_suv',
    paintHex: '#1d4ed8',
    paintName: 'Ocean Blue',
    photoUrl: TRUCK_MEDIA.dafXdExt,
    locationCity: 'Katowice-Południe',
    sellerName: 'Ford Trucks Silesia',
    techConditionPct: 89,
    equipment: ['Skrzynia ZF TraXon 12-biegowa', 'Tempomat predykcyjny MaxCruise', 'Ogrzewanie postojowe', 'Kabina MegaCab'],
    description: 'Zdobywca tytułu International Truck of the Year — świetna relacja ceny do mocy 500 KM.',
    canBuy: true,
    purchasePricePln: 219000,
    canRent: true,
    isTruckCatC: true,
    isTractorCatCE: true,
    gvwKg: 40000,
    payloadKg: 24000,
    truckBodyTypeLabel: 'Ciągnik siodłowy (C+E)',
    rentalTerms: makeRentalTerms(460, 4200, 750, 2.0, 21, 'CE'),
  },
];

// ============================================================================
// 4. PORTAL AUTOGIEŁDA.PL — OGŁOSZENIA ZWYKŁYCH SAMOCHODÓW OSOBOWYCH (17 MAREK)
// ============================================================================
export const AUTOGIELDA_BRANDS = [
  'Volkswagen',
  'Audi',
  'BMW',
  'Mercedes-Benz',
  'Ford',
  'Opel',
  'Renault',
  'Peugeot',
  'Toyota',
  'Skoda',
  'Hyundai',
  'Kia',
  'Fiat',
  'Volvo',
  'Mazda',
  'Honda',
  'Nissan',
] as const;

export const AUTOGIELDA_CATEGORIES = [
  'Małe miejskie',
  'Kompaktowe',
  'Sedany',
  'Kombi',
  'Hatchbacki',
  'SUV-y',
  'Crossovery',
  'Minivany',
] as const;

const AUTOGIELDA_OFFERS: AutomotivePortalOffer[] = [
  {
    id: 'ag-vw-golf8',
    portalKey: '__autogielda__',
    brand: 'Volkswagen',
    model: 'Golf VIII 1.5 eTSI',
    generationOrVersion: 'Style DSG7 Mild-Hybrid',
    category: 'Kompaktowe',
    condition: 'Używany',
    year: 2022,
    mileageKm: 52000,
    engineLabel: '1.5 eTSI 150 KM',
    fuelType: 'Benzyna',
    powerHp: 150,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'hatchback',
    paintHex: '#334155',
    paintName: 'Dolphin Grey Metallic',
    photoUrl: '/assets/aistudio/1796409287717_bb2f802e.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Piotr (Oferta prywatna · 1 właściciel)',
    techConditionPct: 95,
    equipment: ['Digital Cockpit Pro', 'Reflektory IQ.Light LED', 'Klimatyzacja 3-strefowa', ' Kamera cofania'],
    description: 'Kupiony w polskim salonie, bezwypadkowy, serwisowany w ASO VW. Świetny do codziennej jazdy i pracy w Uberze.',
    canBuy: true,
    purchasePricePln: 92900,
    canRent: false,
  },
  {
    id: 'ag-audi-a4-b9',
    portalKey: '__autogielda__',
    brand: 'Audi',
    model: 'A4 Avant 40 TDI quattro',
    generationOrVersion: 'B9 Lift S-Line S-Tronic',
    category: 'Kombi',
    condition: 'Używany',
    year: 2021,
    mileageKm: 114000,
    engineLabel: '2.0 TDI 204 KM quattro',
    fuelType: 'Diesel',
    powerHp: 204,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'sedan',
    paintHex: '#1e293b',
    paintName: 'Mythos Black',
    photoUrl: '/assets/aistudio/1796409317050_99244033.jpg',
    locationCity: 'Nowe Miasto Bursztynowe',
    sellerName: 'AutoSelect Komis Gwarantowany',
    techConditionPct: 92,
    equipment: ['Napęd quattro', 'Virtual Cockpit', 'Pakiet S-Line zewnętrzny i wewnętrzny', 'Elektryczna klapa bagażnika'],
    description: 'Dynamiczne i oszczędne kombi z napędem 4x4 quattro.',
    canBuy: true,
    purchasePricePln: 118500,
    canRent: false,
  },
  {
    id: 'ag-bmw-320i',
    portalKey: '__autogielda__',
    brand: 'BMW',
    model: 'Seria 3 320i xDrive',
    generationOrVersion: 'G20 M Sport',
    category: 'Sedany',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 15,
    engineLabel: '2.0 TwinPower Turbo',
    fuelType: 'Benzyna',
    powerHp: 184,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'sedan',
    paintHex: '#1d4ed8',
    paintName: 'Portimao Blue',
    photoUrl: '/assets/aistudio/1796409308533_f3b8f3ac.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Dealer BMW Centrum (Od ręki ze stoku)',
    techConditionPct: 100,
    equipment: ['Zakrzywiony ekran BMW Curved Display', 'Pakiet sportowy M', 'Asystent parkowania', 'Fotele sportowe Alcantara'],
    description: 'Fabrycznie nowe BMW Serii 3 dostępne od ręki z rabatem flotowym.',
    canBuy: true,
    purchasePricePln: 214000,
    canRent: false,
  },
  {
    id: 'ag-mb-c200',
    portalKey: '__autogielda__',
    brand: 'Mercedes-Benz',
    model: 'Klasa C 200d W205',
    generationOrVersion: 'Avantgarde 9G-Tronic',
    category: 'Sedany',
    condition: 'Używany',
    year: 2019,
    mileageKm: 139000,
    engineLabel: '1.6/2.0 CDI 160 KM',
    fuelType: 'Diesel',
    powerHp: 160,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'sedan',
    paintHex: '#475569',
    paintName: 'Selenite Grey',
    photoUrl: '/assets/aistudio/1796409312860_4b163998.jpg',
    locationCity: 'Stary Toruń',
    sellerName: 'Marek (Ogłoszenie prywatne)',
    techConditionPct: 90,
    equipment: ['Reflektory LED High Performance', 'Skrzynia 9G-Tronic', 'Oświetlenie Ambient', 'Nawigacja'],
    description: 'Elegancki sedan klasy średniej idealny również do kursów Uber Comfort.',
    canBuy: true,
    purchasePricePln: 96000,
    canRent: false,
  },
  {
    id: 'ag-ford-focus',
    portalKey: '__autogielda__',
    brand: 'Ford',
    model: 'Focus Mk4 ST-Line',
    generationOrVersion: '1.5 EcoBoost 150 KM',
    category: 'Hatchbacki',
    condition: 'Używany',
    year: 2020,
    mileageKm: 84000,
    engineLabel: '1.5 EcoBoost',
    fuelType: 'Benzyna',
    powerHp: 150,
    gearbox: 'Manualna',
    drive: 'FWD',
    bodyType: 'hatchback',
    paintHex: '#2563eb',
    paintName: 'Desert Island Blue',
    photoUrl: '/assets/aistudio/1796409296509_a8906d42.jpg',
    locationCity: 'Katowice-Południe',
    sellerName: 'AutoGiełda Partner Śląsk',
    techConditionPct: 91,
    equipment: ['Pakiet ST-Line', 'Podgrzewana szyba i kierownica', 'System SYNC3', 'Alufelgi 17"'],
    description: 'Świetnie prowadzący się hatchback z bogatym wyposażeniem ST-Line.',
    canBuy: true,
    purchasePricePln: 64900,
    canRent: false,
  },
  {
    id: 'ag-opel-astra',
    portalKey: '__autogielda__',
    brand: 'Opel',
    model: 'Astra K 1.4 Turbo',
    generationOrVersion: 'Dynamic 150 KM',
    category: 'Kompaktowe',
    condition: 'Używany',
    year: 2018,
    mileageKm: 128000,
    engineLabel: '1.4 Turbo Ecotec',
    fuelType: 'Benzyna',
    powerHp: 150,
    gearbox: 'Manualna',
    drive: 'FWD',
    bodyType: 'hatchback',
    paintHex: '#64748b',
    paintName: 'Sovereign Silver',
    photoUrl: '/assets/aistudio/1796409291335_70044e3c.jpg',
    locationCity: 'Wieś Lipowa',
    sellerName: 'Krzysztof (Oferta prywatna)',
    techConditionPct: 89,
    equipment: ['Fotele AGR', 'Klimatyzacja dwustrefowa', 'Czujniki parkowania', 'Tempomat'],
    description: 'Zadbana Astra K z dynamicznym i trwałym silnikiem 1.4 Turbo 150 KM.',
    canBuy: true,
    purchasePricePln: 44500,
    canRent: false,
  },
  {
    id: 'ag-renault-captur',
    portalKey: '__autogielda__',
    brand: 'Renault',
    model: 'Captur II E-Tech',
    generationOrVersion: '1.6 E-Tech Hybrid 145 KM',
    category: 'Crossovery',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 10,
    engineLabel: '1.6 E-Tech Full Hybrid',
    fuelType: 'Hybryda',
    powerHp: 145,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'suv',
    paintHex: '#ea580c',
    paintName: 'Atacama Orange / Czarny dach',
    photoUrl: '/assets/aistudio/1796409298335_43184e75.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Autoryzowany Dealer Renault',
    techConditionPct: 100,
    equipment: ['Nadwozie dwukolorowe', 'System multimedialny OpenR Link', 'Kamera cofania', 'Przesuwna tylna kanapa'],
    description: 'Nowy miejski crossover z pełnym napędem hybrydowym.',
    canBuy: true,
    purchasePricePln: 122900,
    canRent: false,
  },
  {
    id: 'ag-peugeot-5008',
    portalKey: '__autogielda__',
    brand: 'Peugeot',
    model: '5008 2.0 BlueHDi 7-os.',
    generationOrVersion: 'Allure Pack EAT8 (7 miejsc)',
    category: 'Minivany',
    condition: 'Używany',
    year: 2021,
    mileageKm: 98000,
    engineLabel: '2.0 BlueHDi 180 KM',
    fuelType: 'Diesel',
    powerHp: 180,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'suv',
    paintHex: '#0f766e',
    paintName: 'Emerald Crystal',
    photoUrl: '/assets/aistudio/1796409278056_7f142fd5.jpg',
    locationCity: 'Nowe Miasto Bursztynowe',
    sellerName: 'RodzinneAuta.pl',
    techConditionPct: 93,
    equipment: ['7 niezależnych foteli', 'i-Cockpit 12,3"', 'Skrzynia automatyczna EAT8', 'Stoliki w oparciach'],
    description: 'Rodzinny 7-osobowy samochód łączący zalety minivana i nowoczesnego SUV-a.',
    canBuy: true,
    purchasePricePln: 109000,
    canRent: false,
  },
  {
    id: 'ag-toyota-corolla',
    portalKey: '__autogielda__',
    brand: 'Toyota',
    model: 'Corolla Sedan 1.8 Hybrid',
    generationOrVersion: 'Comfort Tech e-CVT (5. generacja hybrydy)',
    category: 'Sedany',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 5,
    engineLabel: '1.8 Hybrid 140 KM',
    fuelType: 'Hybryda',
    powerHp: 140,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'sedan',
    paintHex: '#e2e8f0',
    paintName: 'Pearl White',
    photoUrl: '/assets/aistudio/1796409299621_77dc2aaa.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Salon Toyota Centralna',
    techConditionPct: 100,
    equipment: ['Spalanie w mieście 4,1 l/100 km', 'Cyfrowe zegary 12,3"', 'Toyota T-Mate', 'Podgrzewane fotele'],
    description: 'Najchętniej kupowany samochód w Polsce i absolutny hit dla kierowców Ubera.',
    canBuy: true,
    purchasePricePln: 126900,
    canRent: false,
  },
  {
    id: 'ag-skoda-fabia',
    portalKey: '__autogielda__',
    brand: 'Skoda',
    model: 'Fabia IV 1.0 TSI',
    generationOrVersion: 'Ambition 110 KM',
    category: 'Małe miejskie',
    condition: 'Używany',
    year: 2023,
    mileageKm: 31000,
    engineLabel: '1.0 TSI 110 KM',
    fuelType: 'Benzyna',
    powerHp: 110,
    gearbox: 'Manualna',
    drive: 'FWD',
    bodyType: 'hatchback',
    paintHex: '#0284c7',
    paintName: 'Race Blue',
    photoUrl: '/assets/aistudio/1796409283825_79cb92ce.jpg',
    locationCity: 'Ustka-Morska',
    sellerName: 'Anna (Oferta prywatna)',
    techConditionPct: 97,
    equipment: ['Reflektory LED', 'SmartLink bezprzewodowy', 'Czujniki parkowania', '6-biegowa skrzynia'],
    description: 'Prawie nowa Skoda Fabia z polskiego salonu z minimalnym przebiegiem.',
    canBuy: true,
    purchasePricePln: 66500,
    canRent: false,
  },
  {
    id: 'ag-hyundai-tucson',
    portalKey: '__autogielda__',
    brand: 'Hyundai',
    model: 'Tucson 1.6 T-GDI HEV',
    generationOrVersion: 'Executive Hybrid 230 KM',
    category: 'SUV-y',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 10,
    engineLabel: '1.6 T-GDI Hybrid',
    fuelType: 'Hybryda',
    powerHp: 230,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'suv',
    paintHex: '#334155',
    paintName: 'Amazon Grey',
    photoUrl: '/assets/aistudio/1796409334419_9ff6aa09.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Hyundai Motor Punkt Dealerski',
    techConditionPct: 100,
    equipment: ['5 lat gwarancji bez limitu km', 'Światła Parametric Hidden Lights', 'Kamery 360°', 'Wentylowane fotele'],
    description: 'Bestsellerowy SUV z mocnym napędem hybrydowym 230 KM.',
    canBuy: true,
    purchasePricePln: 168900,
    canRent: false,
  },
  {
    id: 'ag-kia-sportage',
    portalKey: '__autogielda__',
    brand: 'Kia',
    model: 'Sportage V 1.6 T-GDI',
    generationOrVersion: 'Business Line DCT7',
    category: 'SUV-y',
    condition: 'Używany',
    year: 2023,
    mileageKm: 29500,
    engineLabel: '1.6 T-GDI 150 KM mHEV',
    fuelType: 'Benzyna',
    powerHp: 150,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'suv',
    paintHex: '#15803d',
    paintName: 'Experience Green',
    photoUrl: '/assets/aistudio/1796409333200_c1b7b803.jpg',
    locationCity: 'Gdańsk-Port',
    sellerName: 'Baltic Auto Salon Używane',
    techConditionPct: 97,
    equipment: ['Zakrzywiony ekran 2x12,3"', 'Reflektory Matrix LED', 'Na gwarancji fabrycznej 7 lat', 'Asystent jazdy autostradowej'],
    description: 'Nowoczesny SUV na gwarancji producenta, stan jak z salonu.',
    canBuy: true,
    purchasePricePln: 129000,
    canRent: false,
  },
  {
    id: 'ag-fiat-panda',
    portalKey: '__autogielda__',
    brand: 'Fiat',
    model: 'Panda City Life',
    generationOrVersion: '1.0 Mild Hybrid 70 KM',
    category: 'Małe miejskie',
    condition: 'Używany',
    year: 2021,
    mileageKm: 48000,
    engineLabel: '1.0 FireFly Hybrid',
    fuelType: 'Hybryda',
    powerHp: 70,
    gearbox: 'Manualna',
    drive: 'FWD',
    bodyType: 'hatchback',
    paintHex: '#f8fafc',
    paintName: 'Bianco Gelato',
    photoUrl: '/assets/aistudio/1796409285093_ce54a262.jpg',
    locationCity: 'Brzozówka',
    sellerName: 'Tomasz (Oferta prywatna)',
    techConditionPct: 94,
    equipment: ['Wspomaganie kierownicy Dualdrive CITY', 'Klimatyzacja', 'Radio Uconnect', 'Niskie koszty OC'],
    description: 'Proste, niezawodne i bardzo tanie w eksploatacji auto miejskie.',
    canBuy: true,
    purchasePricePln: 34900,
    canRent: false,
  },
  {
    id: 'ag-volvo-xc60',
    portalKey: '__autogielda__',
    brand: 'Volvo',
    model: 'XC60 B4 AWD Diesel',
    generationOrVersion: 'Inscription Geartronic',
    category: 'SUV-y',
    condition: 'Używany',
    year: 2021,
    mileageKm: 88000,
    engineLabel: '2.0 B4 Mild-Hybrid 197 KM',
    fuelType: 'Diesel',
    powerHp: 197,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'suv',
    paintHex: '#1e293b',
    paintName: 'Denim Blue Metallic',
    photoUrl: '/assets/aistudio/1796409305132_8feeeeee.jpg',
    locationCity: 'Zakopane-Podhale',
    sellerName: 'Nordic Cars Polska',
    techConditionPct: 94,
    equipment: ['Skóra Nappa wentylowana', 'System Pilot Assist', 'Kryształowa dźwignia Orrefors', 'Napęd AWD'],
    description: 'Najbezpieczniejszy skandynawski SUV w topowej wersji Inscription.',
    canBuy: true,
    purchasePricePln: 164000,
    canRent: false,
  },
  {
    id: 'ag-mazda-3',
    portalKey: '__autogielda__',
    brand: 'Mazda',
    model: '3 Hatchback e-Skyactiv X',
    generationOrVersion: '2.0 186 KM Hikari',
    category: 'Hatchbacki',
    condition: 'Używany',
    year: 2022,
    mileageKm: 41000,
    engineLabel: '2.0 e-Skyactiv X',
    fuelType: 'Benzyna',
    powerHp: 186,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'hatchback',
    paintHex: '#b91c1c',
    paintName: 'Soul Red Crystal',
    photoUrl: '/assets/aistudio/1796409302667_0c696236.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Dawid (Oferta prywatna)',
    techConditionPct: 96,
    equipment: ['Nagłośnienie BOSE 12 głośników', 'Wyświetlacz Head-Up na szybie', 'Lakier Soul Red Crystal', 'Matrycowe LED'],
    description: 'Przepiękna Mazda 3 z wolnossącym silnikiem 2.0 186 KM w kultowym czerwonym kolorze.',
    canBuy: true,
    purchasePricePln: 102000,
    canRent: false,
  },
  {
    id: 'ag-honda-civic',
    portalKey: '__autogielda__',
    brand: 'Honda',
    model: 'Civic XI e:HEV Sport',
    generationOrVersion: '2.0 i-MMD Hybrid 184 KM',
    category: 'Kompaktowe',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 10,
    engineLabel: '2.0 e:HEV Hybrid',
    fuelType: 'Hybryda',
    powerHp: 184,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'hatchback',
    paintHex: '#2563eb',
    paintName: 'Boost Blue Pearl',
    photoUrl: '/assets/aistudio/1796409282017_5b2e94e7.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Honda Plaza Salon',
    techConditionPct: 100,
    equipment: ['Układ hybrydowy 184 KM / 315 Nm', 'Pakiet Honda SENSING', 'Czarne felgi 18" Sport', 'Ładowarka indukcyjna'],
    description: 'Nowa Honda Civic e:HEV łącząca sportowe osiągi (0–100 km/h w 7,8 s) ze spalaniem poniżej 5 l/100 km.',
    canBuy: true,
    purchasePricePln: 159900,
    canRent: false,
  },
  {
    id: 'ag-nissan-qashqai',
    portalKey: '__autogielda__',
    brand: 'Nissan',
    model: 'Qashqai III e-POWER',
    generationOrVersion: '190 KM Tekna',
    category: 'Crossovery',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 15,
    engineLabel: '1.5 VC-Turbo e-POWER 190 KM',
    fuelType: 'Hybryda',
    powerHp: 190,
    gearbox: 'Automatyczna',
    drive: 'FWD',
    bodyType: 'suv',
    paintHex: '#475569',
    paintName: 'Ceramic Grey',
    photoUrl: '/assets/aistudio/1796409334419_9ff6aa09.jpg',
    locationCity: 'Nowe Miasto Bursztynowe',
    sellerName: 'Nissan Autoryzowany Dealer',
    techConditionPct: 100,
    equipment: ['Napęd kół w 100% silnikiem elektrycznym e-POWER', 'Szklany dach panoramiczny', 'ProPILOT Assist', 'Head-Up Display'],
    description: 'Innowacyjny crossover napędzany silnikiem elektrycznym, dla którego prąd wytwarza generator benzynowy.',
    canBuy: true,
    purchasePricePln: 162500,
    canRent: false,
  },
];

// ============================================================================
// 5. PORTAL PREMIUM MOTORS — EKSKLUZYWNE SAMOCHODY PREMIUM I SPORTOWE (13 MAREK)
// ============================================================================
export const PREMIUMMOTORS_BRANDS = [
  'Porsche',
  'Ferrari',
  'Lamborghini',
  'McLaren',
  'Aston Martin',
  'Bentley',
  'Rolls-Royce',
  'Mercedes-AMG',
  'BMW M',
  'Audi RS',
  'Maserati',
  'Lexus',
  'Range Rover',
] as const;

export const PREMIUMMOTORS_CATEGORIES = [
  'Sportowe',
  'Superauta',
  'Luksusowe limuzyny',
  'Luksusowe SUV-y',
  'Samochody kolekcjonerskie',
] as const;

const PREMIUMMOTORS_OFFERS: AutomotivePortalOffer[] = [
  {
    id: 'pm-porsche-gt3rs',
    portalKey: '__premiummotors__',
    brand: 'Porsche',
    model: '911 GT3 RS (992)',
    generationOrVersion: '4.0 Flat-6 Weissach Package',
    category: 'Superauta',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 450,
    engineLabel: '4.0 Boxer Wolnossący 9000 obr./min',
    fuelType: 'Benzyna',
    powerHp: 525,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'supercar',
    paintHex: '#e2e8f0',
    paintName: 'Ice Grey Metallic / Pyro Red',
    photoUrl: '/assets/aistudio/1796409331415_1fae0c10.jpg',
    locationCity: 'Metropolia Centralna · Salon VIP',
    sellerName: 'Premium Motors Exclusive Boutique',
    techConditionPct: 100,
    equipment: ['Pakiet Weissach Carbon', 'Aktywna aerodynamika DRS', 'Klatka bezpieczeństwa z karbonu', 'Hamulce PCCB'],
    description: 'Torowy potwór z homologacją drogową i aktywnym skrzydłem DRS. Limitowana alokacja kolekcjonerska.',
    canBuy: true,
    purchasePricePln: 1690000,
    canRent: true,
    rentalTerms: makeRentalTerms(2800, 25000, 200, 9.5, 23, 'B'),
  },
  {
    id: 'pm-ferrari-296gtb',
    portalKey: '__premiummotors__',
    brand: 'Ferrari',
    model: '296 GTB Assetto Fiorano',
    generationOrVersion: '3.0 V6 Twin-Turbo Plug-in Hybrid 830 KM',
    category: 'Superauta',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 320,
    engineLabel: '3.0 V6 120° BiTurbo + MGU-K',
    fuelType: 'Hybryda',
    powerHp: 830,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'supercar',
    paintHex: '#dc2626',
    paintName: 'Rosso Corsa',
    photoUrl: '/assets/aistudio/1796409330227_ae62048c.jpg',
    locationCity: 'Metropolia Centralna · Salon VIP',
    sellerName: 'Premium Motors Maranello Division',
    techConditionPct: 100,
    equipment: ['Pakiet torowy Assetto Fiorano', 'Amortyzatory Multimatic', 'Fotele karbonowe Daytona', 'Wyświetlacz pasażera'],
    description: 'Arcydzieło z Maranello o mocy 830 KM. Przyspieszenie 0–100 km/h w 2,9 s, 0–200 km/h w 7,3 s.',
    canBuy: true,
    purchasePricePln: 1980000,
    canRent: true,
    rentalTerms: makeRentalTerms(3600, 35000, 180, 12.0, 25, 'B'),
  },
  {
    id: 'pm-lambo-revuelto',
    portalKey: '__premiummotors__',
    brand: 'Lamborghini',
    model: 'Revuelto V12 HPEV',
    generationOrVersion: '6.5 V12 Atmospheric + 3 Silniki Elektryczne',
    category: 'Samochody kolekcjonerskie',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 180,
    engineLabel: '6.5 V12 Wolnossący HPEV 1015 KM',
    fuelType: 'Hybryda',
    powerHp: 1015,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'supercar',
    paintHex: '#f97316',
    paintName: 'Arancio Apodis',
    photoUrl: '/assets/aistudio/1796409330227_ae62048c.jpg',
    locationCity: 'Metropolia Centralna · Salon VIP',
    sellerName: 'Premium Motors Sant’Agata Exclusive',
    techConditionPct: 100,
    equipment: ['Wolnossące V12 kręcące się do 9500 obr./min', 'Drzwi unoszone do góry (Scissor Doors)', 'Monokok w 100% z włókna węglowego', '1015 KM mocy systemowej'],
    description: 'Następca Aventadora o mocy przekraczającej 1000 KM. Jeden z najbardziej pożądanych supersamochodów na świecie.',
    canBuy: true,
    purchasePricePln: 3250000,
    canRent: true,
    rentalTerms: makeRentalTerms(5200, 50000, 150, 18.0, 25, 'B'),
  },
  {
    id: 'pm-mclaren-750s',
    portalKey: '__premiummotors__',
    brand: 'McLaren',
    model: '750S Spider',
    generationOrVersion: '4.0 V8 Twin-Turbo Carbon Monocage II',
    category: 'Superauta',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 510,
    engineLabel: '4.0 V8 Twin-Turbo M840T',
    fuelType: 'Benzyna',
    powerHp: 750,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'supercar',
    paintHex: '#eab308',
    paintName: 'Papaya Spark',
    photoUrl: '/assets/aistudio/1796409327725_cb7dc943.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Premium Motors UK Supercars',
    techConditionPct: 100,
    equipment: ['Zawieszenie hydrauliczne Proactive Chassis Control III', 'Centralny wydech ze stali Inconel', 'Podnoszenie przedniej osi w 4 sekundy', 'Nagłośnienie Bowers & Wilkins'],
    description: 'Ultralekki brytyjski supersamochód z elektrohydraulicznym układem kierowniczym o niezrównanej precyzji.',
    canBuy: true,
    purchasePricePln: 1890000,
    canRent: true,
    rentalTerms: makeRentalTerms(3400, 30000, 180, 11.5, 24, 'B'),
  },
  {
    id: 'pm-aston-db12',
    portalKey: '__premiummotors__',
    brand: 'Aston Martin',
    model: 'DB12 Super Tourer',
    generationOrVersion: '4.0 V8 Twin-Turbo 680 KM',
    category: 'Sportowe',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 640,
    engineLabel: '4.0 V8 BiTurbo Hand-Built',
    fuelType: 'Benzyna',
    powerHp: 680,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'coupe',
    paintHex: '#065f46',
    paintName: 'Aston Martin Racing Green',
    photoUrl: '/assets/aistudio/1796409327725_cb7dc943.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Premium Motors Gaydon Bespoke',
    techConditionPct: 100,
    equipment: ['Ręcznie szyta skóra Bridge of Weir', 'Hamulce karbonowo-ceramiczne', 'Audio Bowers & Wilkins 1170W', 'Elektroniczny dyferencjał E-Diff'],
    description: 'Pierwszy na świecie Super Tourer łączący arystokratyczną elegancję z brutalną mocą 680 KM.',
    canBuy: true,
    purchasePricePln: 1490000,
    canRent: true,
    rentalTerms: makeRentalTerms(2500, 22000, 220, 8.5, 23, 'B'),
  },
  {
    id: 'pm-bentley-continental',
    portalKey: '__premiummotors__',
    brand: 'Bentley',
    model: 'Continental GT Speed',
    generationOrVersion: 'Ultra Performance Hybrid V8 782 KM First Edition',
    category: 'Luksusowe limuzyny',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 290,
    engineLabel: '4.0 V8 Twin-Turbo Hybrid 782 KM / 1000 Nm',
    fuelType: 'Hybryda',
    powerHp: 782,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'coupe',
    paintHex: '#1e293b',
    paintName: 'Onyx Black / Mulliner Spec',
    photoUrl: '/assets/aistudio/1796409326029_83be8425.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Premium Motors Crewe Luxury',
    techConditionPct: 100,
    equipment: ['Obrotowy wyświetlacz Bentley Rotating Display', 'Nagłośnienie Naim for Bentley 2200W', 'Pikowana skóra Mulliner Diamond', 'Aktywna stabilizacja przechyłów 48V'],
    description: 'Najmocniejszy drogowy Bentley w historii — 782 KM i 1000 Nm momentu obrotowego w absolutnej ciszy.',
    canBuy: true,
    purchasePricePln: 1750000,
    canRent: true,
    rentalTerms: makeRentalTerms(2900, 26000, 250, 9.0, 23, 'B'),
  },
  {
    id: 'pm-rolls-cullinan',
    portalKey: '__premiummotors__',
    brand: 'Rolls-Royce',
    model: 'Cullinan Series II Black Badge',
    generationOrVersion: '6.75 V12 Twin-Turbo 600 KM Bespoke',
    category: 'Samochody kolekcjonerskie',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 110,
    engineLabel: '6.75L V12 Twin-Turbo',
    fuelType: 'Benzyna',
    powerHp: 600,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'suv',
    paintHex: '#09090b',
    paintName: 'Black Diamond / Mandarin Interior',
    photoUrl: '/assets/aistudio/1796409326029_83be8425.jpg',
    locationCity: 'Metropolia Centralna · Strefa Królewska',
    sellerName: 'Premium Motors Goodwood Bespoke',
    techConditionPct: 100,
    equipment: ['Podsufitka gwieździsta Shooting Star Headliner', 'Statuetka Spirit of Ecstasy z czarnego chromu', 'Drzwi otwierane pod wiatr z parasolami w słupkach', 'Zawieszenie Magic Carpet Ride'],
    description: 'Szczyt motoryzacyjnego luksusu i prestiżu. Ręcznie budowany Rolls-Royce Cullinan Black Badge.',
    canBuy: true,
    purchasePricePln: 2850000,
    canRent: true,
    rentalTerms: makeRentalTerms(4500, 45000, 200, 15.0, 25, 'B'),
  },
  {
    id: 'pm-amg-g63',
    portalKey: '__premiummotors__',
    brand: 'Mercedes-AMG',
    model: 'G 63 AMG Grand Edition',
    generationOrVersion: '4.0 V8 BiTurbo 585 KM Manufaktur',
    category: 'Luksusowe SUV-y',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 400,
    engineLabel: '4.0 V8 BiTurbo Handcrafted AMG',
    fuelType: 'Benzyna',
    powerHp: 585,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'boxy_suv',
    paintHex: '#18181b',
    paintName: 'Manufaktur Night Black Magno (Mat) / Gold',
    photoUrl: '/assets/aistudio/1796409333200_c1b7b803.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Premium Motors Affalterbach Performance',
    techConditionPct: 100,
    equipment: ['Boczne wydechy AMG Performance', '3 blokady dyferencjałów 100%', 'Złote akcenty Grand Edition i kute felgi 22"', 'Wnętrze Manufaktur Nappa'],
    description: 'Kultowa Gelenda w limitowanej edycji Grand Edition z matowym lakierem Magno i silnikiem V8 BiTurbo.',
    canBuy: true,
    purchasePricePln: 1320000,
    canRent: true,
    rentalTerms: makeRentalTerms(2200, 20000, 250, 7.5, 22, 'B'),
  },
  {
    id: 'pm-bmwm-m5cs',
    portalKey: '__premiummotors__',
    brand: 'BMW M',
    model: 'M5 Touring G99 M Hybrid',
    generationOrVersion: '4.4 V8 M TwinPower Turbo + eDrive 727 KM',
    category: 'Sportowe',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 250,
    engineLabel: '4.4 V8 M Hybrid 727 KM / 1000 Nm',
    fuelType: 'Hybryda',
    powerHp: 727,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'sedan',
    paintHex: '#14532d',
    paintName: 'Isle of Man Green Metallic',
    photoUrl: '/assets/aistudio/1796409309865_9ccdfe7d.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Premium Motors M Town',
    techConditionPct: 100,
    equipment: ['Napęd M xDrive z trybem 2WD Drift', 'Kubełkowe fotele M Carbon', 'Hamulce M Carbon Ceramic', 'Pakiet M Driver (305 km/h)'],
    description: 'Bezkompromisowe super-kombi o mocy 727 KM.',
    canBuy: true,
    purchasePricePln: 765000,
    canRent: true,
    rentalTerms: makeRentalTerms(1350, 12000, 280, 5.0, 21, 'B'),
  },
  {
    id: 'pm-audirs-rs6-gt',
    portalKey: '__premiummotors__',
    brand: 'Audi RS',
    model: 'RS 6 Avant GT (Limitowany 1 z 660)',
    generationOrVersion: '4.0 TFSI V8 BiTurbo 630 KM',
    category: 'Samochody kolekcjonerskie',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 90,
    engineLabel: '4.0 V8 TFSI BiTurbo 630 KM',
    fuelType: 'Benzyna',
    powerHp: 630,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'sedan',
    paintHex: '#f8fafc',
    paintName: 'Arkona White / Barwy Audi 90 Quattro IMSA GTO',
    photoUrl: '/assets/aistudio/1796409328919_6feeae2d.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Premium Motors Audi Sport Collector',
    techConditionPct: 100,
    equipment: ['Maska i błotniki z włókna węglowego', 'Regulowane zawieszenie gwintowane RS', 'Numerowany egzemplarz 1/660 na świecie', 'Białe felgi 22" Avus'],
    description: 'Najbardziej ekstremalne i kolekcjonerskie wcielenie Audi RS 6 w historii.',
    canBuy: true,
    purchasePricePln: 1180000,
    canRent: true,
    rentalTerms: makeRentalTerms(1950, 18000, 250, 6.8, 22, 'B'),
  },
  {
    id: 'pm-maserati-mc20',
    portalKey: '__premiummotors__',
    brand: 'Maserati',
    model: 'MC20 Cielo PrimaSerie',
    generationOrVersion: '3.0 V6 Nettuno 630 KM',
    category: 'Superauta',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 340,
    engineLabel: '3.0 V6 Twin-Turbo Nettuno F1 Tech',
    fuelType: 'Benzyna',
    powerHp: 630,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'supercar',
    paintHex: '#38bdf8',
    paintName: 'Acquamarina Fuoriserie',
    photoUrl: '/assets/aistudio/1796409330227_ae62048c.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Premium Motors Modena Italia',
    techConditionPct: 100,
    equipment: ['Drzwi motylkowe (Butterfly Doors)', 'Szklany dach elektrochromatyczny PDLC', 'Silnik Nettuno z komorą wstępnego spalania F1', 'Audio Sonus faber'],
    description: 'Włoski supersamochód z drzwiami otwieranymi do góry i technologią silnika prosto z Formuły 1.',
    canBuy: true,
    purchasePricePln: 1580000,
    canRent: true,
    rentalTerms: makeRentalTerms(2750, 25000, 200, 9.2, 23, 'B'),
  },
  {
    id: 'pm-lexus-lc500',
    portalKey: '__premiummotors__',
    brand: 'Lexus',
    model: 'LC 500 Ultimate Edition V8',
    generationOrVersion: '5.0 V8 Wolnossący 477 KM DirectShift-10',
    category: 'Sportowe',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 180,
    engineLabel: '5.0 V8 2UR-GSE Wolnossący',
    fuelType: 'Benzyna',
    powerHp: 477,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'coupe',
    paintHex: '#f8fafc',
    paintName: 'Hakugin Matte White / Kachi-Blue Interior',
    photoUrl: '/assets/aistudio/1796409330227_ae62048c.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Premium Motors Omotenashi Lounge',
    techConditionPct: 100,
    equipment: ['Ostatnie wolnossące japońskie V8 5.0', 'Nagłośnienie Mark Levinson Reference', 'Lotki aerodynamiczne Canards', 'Ręczne wykończenie mistrzów Takumi'],
    description: 'Pożegnalna edycja Ultimate Edition legendarnego coupe Lexus LC 500 z wolnossącym silnikiem V8.',
    canBuy: true,
    purchasePricePln: 745000,
    canRent: true,
    rentalTerms: makeRentalTerms(1290, 11000, 280, 4.8, 21, 'B'),
  },
  {
    id: 'pm-rangerover-sv',
    portalKey: '__premiummotors__',
    brand: 'Range Rover',
    model: 'Autobiography SV LWB V8',
    generationOrVersion: '4.4 V8 Twin-Turbo 615 KM Long Wheelbase',
    category: 'Luksusowe SUV-y',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 290,
    engineLabel: '4.4 V8 Twin-Turbo 615 KM',
    fuelType: 'Benzyna',
    powerHp: 615,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'suv',
    paintHex: '#44403c',
    paintName: 'Sunrise Copper Satin',
    photoUrl: '/assets/aistudio/1796409334419_9ff6aa09.jpg',
    locationCity: 'Metropolia Centralna',
    sellerName: 'Premium Motors SV Bespoke',
    techConditionPct: 100,
    equipment: ['4-miejscowa kabina SV Signature Suite z elektrycznym stolikiem i chłodziarką na szampana', 'Ceramiczne wykończenie elementów', 'Aktywna redukcja hałasu w zagłówkach', '615 KM'],
    description: 'Najbardziej luksusowy Range Rover w historii z przedłużonym rozstawem osi LWB i pakietem SV Bespoke.',
    canBuy: true,
    purchasePricePln: 1390000,
    canRent: true,
    rentalTerms: makeRentalTerms(2350, 21000, 250, 7.8, 22, 'B'),
  },
];

// ============================================================================
// 6. PORTAL SPORTRENT18.PL — AUTA SPORTOWE I SUPERAUTA JUŻ OD 18 LAT (WYSOKA KAUCJA I WYNAJEM)
// ============================================================================
export const SPORTRENT_CATEGORIES = [
  'Supersamochody',
  'Coupe & Sport',
  'Hyper Sedan / GT',
] as const;

const SPORTRENT_OFFERS: AutomotivePortalOffer[] = [
  {
    id: 'sr18-porsche-gt3rs',
    portalKey: '__sportrent__',
    brand: 'Porsche',
    model: '911 GT3 RS (992)',
    generationOrVersion: '4.0 Boxer Wolnossący 525 KM · Pakiet Weissach',
    category: 'Supersamochody',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 840,
    engineLabel: '4.0 H6 9000 obr./min PDK',
    fuelType: 'Benzyna',
    powerHp: 525,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'supercar',
    paintHex: '#dc2626',
    paintName: 'Carmine Red / Carbon Weissach',
    photoUrl: '/assets/aistudio/1796409331415_1fae0c10.jpg',
    locationCity: 'Metropolia Centralna · Strefa SportRent 18+',
    sellerName: 'SportRent18.pl · Young Driver Exotics',
    techConditionPct: 100,
    doorsCount: 2,
    seatsCount: 2,
    hasValidOc: true,
    hasValidInspection: true,
    equipment: ['Dostępne już od 18 lat (kat. B)', 'Aktywne skrzydło DRS', 'Hamulce PCCB', 'Fotele kubełkowe Carbon'],
    description: 'Ekstremalne Porsche 911 GT3 RS dostępne dla młodych kierowców od 18 roku życia. Z powodu wieku wymagana podwyższona kaucja i stawka dobowa.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(3600, 35000, 200, 12.0, 18, 'B'),
  },
  {
    id: 'sr18-ferrari-296',
    portalKey: '__sportrent__',
    brand: 'Ferrari',
    model: '296 GTB Maranello Spec',
    generationOrVersion: '3.0 V6 Twin-Turbo Hybrid 830 KM',
    category: 'Supersamochody',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 520,
    engineLabel: '3.0 V6 BiTurbo + e-Motor 830 KM',
    fuelType: 'Hybryda',
    powerHp: 830,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'supercar',
    paintHex: '#ef4444',
    paintName: 'Rosso Scuderia',
    photoUrl: '/assets/aistudio/1796409330227_ae62048c.jpg',
    locationCity: 'Metropolia Centralna · Strefa SportRent 18+',
    sellerName: 'SportRent18.pl · Exotics Fleet',
    techConditionPct: 100,
    doorsCount: 2,
    seatsCount: 2,
    hasValidOc: true,
    hasValidInspection: true,
    equipment: ['Wynajem bez limitu 21+ (od 18 lat)', '0-100 km/h w 2,9 s', 'Kierownica Manettino z LED', 'Karbonowe wnętrze'],
    description: 'Włoskie superauto 830 KM z natychmiastowym odbiorem od 18 lat przy wysokiej kaucji zabezpieczającej.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(4900, 55000, 180, 16.0, 18, 'B'),
  },
  {
    id: 'sr18-lambo-huracan',
    portalKey: '__sportrent__',
    brand: 'Lamborghini',
    model: 'Huracán STO V10',
    generationOrVersion: '5.2 V10 Wolnossący 640 KM Super Trofeo',
    category: 'Supersamochody',
    condition: 'Nowy',
    year: 2024,
    mileageKm: 1450,
    engineLabel: '5.2 V10 Atmospheric 640 KM',
    fuelType: 'Benzyna',
    powerHp: 640,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'supercar',
    paintHex: '#0284c7',
    paintName: 'Blu Laufey / Arancio California',
    photoUrl: '/assets/aistudio/1796409330227_ae62048c.jpg',
    locationCity: 'Metropolia Centralna · Strefa SportRent 18+',
    sellerName: 'SportRent18.pl · Exotics Fleet',
    techConditionPct: 99,
    doorsCount: 2,
    seatsCount: 2,
    hasValidOc: true,
    hasValidInspection: true,
    equipment: ['Dostępne już od 18 lat', 'Wolnossące V10 8500 RPM', 'Cofango z włókna węglowego', 'Telemetria torowa'],
    description: 'Bezkompromisowe Lamborghini Huracán STO dla kierowców od 18 roku życia. Wysoka stawka najmu i wysoka kaucja zwrotna.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(5400, 60000, 160, 18.0, 18, 'B'),
  },
  {
    id: 'sr18-mclaren-750s',
    portalKey: '__sportrent__',
    brand: 'McLaren',
    model: '750S Coupe',
    generationOrVersion: '4.0 V8 Twin-Turbo 750 KM',
    category: 'Supersamochody',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 610,
    engineLabel: '4.0 V8 BiTurbo 750 KM',
    fuelType: 'Benzyna',
    powerHp: 750,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'supercar',
    paintHex: '#f59e0b',
    paintName: 'Papaya Spark',
    photoUrl: '/assets/aistudio/1796409327725_cb7dc943.jpg',
    locationCity: 'Metropolia Centralna · Strefa SportRent 18+',
    sellerName: 'SportRent18.pl · UK Supercars',
    techConditionPct: 100,
    doorsCount: 2,
    seatsCount: 2,
    hasValidOc: true,
    hasValidInspection: true,
    equipment: ['Wynajem od 18 lat (kat. B)', 'Drzwi motylkowe Dihedral', 'Wydech tytanowy', 'Monokok z karbonu'],
    description: 'Ultralekki McLaren 750S bez wymogu ukończenia 21 lat. Pełne AC torowe w cenie podwyższonej stawki najmu.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(4600, 48000, 180, 15.0, 18, 'B'),
  },
  {
    id: 'sr18-audi-r8-v10',
    portalKey: '__sportrent__',
    brand: 'Audi',
    model: 'R8 V10 Performance quattro',
    generationOrVersion: '5.2 FSI V10 620 KM Final Edition',
    category: 'Coupe & Sport',
    condition: 'Używany',
    year: 2023,
    mileageKm: 11200,
    engineLabel: '5.2 V10 FSI 620 KM S tronic',
    fuelType: 'Benzyna',
    powerHp: 620,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'supercar',
    paintHex: '#18181b',
    paintName: 'Mythos Black Metallic',
    photoUrl: '/assets/aistudio/1796409328919_6feeae2d.jpg',
    locationCity: 'Metropolia Centralna · Strefa SportRent 18+',
    sellerName: 'SportRent18.pl · Quattro Club',
    techConditionPct: 98,
    doorsCount: 2,
    seatsCount: 2,
    hasValidOc: true,
    hasValidInspection: true,
    equipment: ['Od 18 lat (bez limitu 21+)', 'Napęd quattro', 'Wydech sportowy Audi Sport', 'Kubełki skóra/alcantara'],
    description: 'Kultowe Audi R8 V10 z napędem quattro — świetna trakcja nawet dla 18-latka. Wysoka kaucja zwrotna.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(2950, 30000, 220, 9.5, 18, 'B'),
  },
  {
    id: 'sr18-bmw-m4-csl',
    portalKey: '__sportrent__',
    brand: 'BMW M',
    model: 'M4 CSL Competition',
    generationOrVersion: '3.0 R6 M TwinPower Turbo 550 KM',
    category: 'Coupe & Sport',
    condition: 'Nowy',
    year: 2024,
    mileageKm: 4200,
    engineLabel: '3.0 I6 BiTurbo 550 KM',
    fuelType: 'Benzyna',
    powerHp: 550,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'coupe',
    paintHex: '#14532d',
    paintName: 'Frozen Brooklyn / Isle Green',
    photoUrl: '/assets/aistudio/1796409309865_9ccdfe7d.jpg',
    locationCity: 'Metropolia Centralna · Strefa SportRent 18+',
    sellerName: 'SportRent18.pl · M Track Fleet',
    techConditionPct: 99,
    doorsCount: 2,
    seatsCount: 4,
    hasValidOc: true,
    hasValidInspection: true,
    equipment: ['Od 18 lat (kat. B)', 'M Drift Analyzer', 'Karbonowy dach i maska', 'Laserowe reflektory Yellow DRL'],
    description: 'Limitowane BMW M4 CSL o mocy 550 KM dostępne od 18 roku życia. Duża kaucja i wyższa stawka dobowa.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(2450, 24000, 250, 8.0, 18, 'B'),
  },
  {
    id: 'sr18-amg-gt63se',
    portalKey: '__sportrent__',
    brand: 'Mercedes-AMG',
    model: 'GT 63 S E Performance',
    generationOrVersion: '4.0 V8 BiTurbo Hybrid 843 KM',
    category: 'Hyper Sedan / GT',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 1900,
    engineLabel: '4.0 V8 BiTurbo + e-Drive 843 KM',
    fuelType: 'Hybryda',
    powerHp: 843,
    gearbox: 'Automatyczna',
    drive: 'AWD',
    bodyType: 'sedan',
    paintHex: '#334155',
    paintName: 'Selenite Grey Magno',
    photoUrl: '/assets/aistudio/1796409312860_4b163998.jpg',
    locationCity: 'Metropolia Centralna · Strefa SportRent 18+',
    sellerName: 'SportRent18.pl · Affalterbach Garage',
    techConditionPct: 100,
    doorsCount: 4,
    seatsCount: 4,
    hasValidOc: true,
    hasValidInspection: true,
    equipment: ['Wynajem od 18 lat', '843 KM / 1400 Nm', '4MATIC+ z trybem Drift', 'Hamulce ceramiczne AMG'],
    description: '4-drzwiowe super-GT o mocy 843 KM do wynajęcia od 18 lat przy wysokiej kaucji i stawce dobowej.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(3300, 34000, 240, 10.5, 18, 'B'),
  },
  {
    id: 'sr18-aston-vantage',
    portalKey: '__sportrent__',
    brand: 'Aston Martin',
    model: 'Vantage V8 F1 Edition',
    generationOrVersion: '4.0 V8 Twin-Turbo 665 KM',
    category: 'Coupe & Sport',
    condition: 'Nowy',
    year: 2025,
    mileageKm: 980,
    engineLabel: '4.0 V8 BiTurbo 665 KM',
    fuelType: 'Benzyna',
    powerHp: 665,
    gearbox: 'Automatyczna',
    drive: 'RWD',
    bodyType: 'coupe',
    paintHex: '#065f46',
    paintName: 'Aston Racing Green',
    photoUrl: '/assets/aistudio/1796409327725_cb7dc943.jpg',
    locationCity: 'Metropolia Centralna · Strefa SportRent 18+',
    sellerName: 'SportRent18.pl · British Exotics',
    techConditionPct: 100,
    doorsCount: 2,
    seatsCount: 2,
    hasValidOc: true,
    hasValidInspection: true,
    equipment: ['Dostępne od 18 lat', 'Rozkład masy 50:50', 'Aktywny wydech V8', 'Fotele Sport Plus'],
    description: 'Brytyjskie V8 o brutalnym brzmieniu i mocy 665 KM dostępne od 18 lat bez wymogu 21+.',
    canBuy: false,
    canRent: true,
    rentalTerms: makeRentalTerms(3100, 32000, 220, 9.8, 18, 'B'),
  },
];

export const ALL_PORTAL_OFFERS: AutomotivePortalOffer[] = [
  ...AUTOLOKALE_OFFERS,
  ...VANMARKET_OFFERS,
  ...TRUCKMARKET_OFFERS,
  ...AUTOGIELDA_OFFERS,
  ...PREMIUMMOTORS_OFFERS,
  ...SPORTRENT_OFFERS,
];

export function getOffersForPortal(portalKey: AutomotivePortalKey): AutomotivePortalOffer[] {
  return ALL_PORTAL_OFFERS.filter((o) => o.portalKey === portalKey);
}

export function ensureAutomotivePortalsState(save: SaveGame): AutomotivePortalsState {
  const raw = save.automotivePortals;
  if (!raw) {
    return {
      activeRentals: [],
      rentalHistory: [],
      purchaseHistory: [],
      purchasedOfferIds: [],
    };
  }
  return {
    activeRentals: Array.isArray(raw.activeRentals) ? raw.activeRentals : [],
    rentalHistory: Array.isArray(raw.rentalHistory) ? raw.rentalHistory : [],
    purchaseHistory: Array.isArray(raw.purchaseHistory) ? raw.purchaseHistory : [],
    purchasedOfferIds: Array.isArray(raw.purchasedOfferIds) ? raw.purchasedOfferIds : [],
  };
}

export function hasRequiredDrivingLicense(
  save: SaveGame,
  required: RequiredLicenseCat
): boolean {
  const earned = save.mord?.earnedCategories || [];
  const hasB = Boolean(save.hasDrivingLicense) || earned.includes('B');
  const hasC = earned.includes('C') || earned.includes('CE');
  const hasCE = earned.includes('CE');

  if (required === 'CE') return hasCE;
  if (required === 'C') return hasC;
  return hasB;
}

export function calculateRentalCostForDays(
  terms: PortalRentalTerms,
  days: number
): { rentalFeePln: number; rateNote: string } {
  const d = Math.max(1, Math.round(days));
  if (d >= 30) {
    const months = Math.floor(d / 30);
    const remDays = d % 30;
    const fee = months * terms.monthlyRatePln + remDays * Math.round(terms.dailyRatePln * 0.72);
    return {
      rentalFeePln: fee,
      rateNote: `Stawka miesięczna (${formatPLN(terms.monthlyRatePln)}/mies.)`,
    };
  }
  if (d >= 7) {
    const weeks = Math.floor(d / 7);
    const remDays = d % 7;
    const fee = weeks * terms.weeklyRatePln + remDays * Math.round(terms.dailyRatePln * 0.88);
    return {
      rentalFeePln: fee,
      rateNote: `Stawka tygodniowa (${formatPLN(terms.weeklyRatePln)}/tydz.)`,
    };
  }
  return {
    rentalFeePln: d * terms.dailyRatePln,
    rateNote: `Stawka dobowa (${formatPLN(terms.dailyRatePln)}/doba)`,
  };
}

function buildOwnedCarFromPortalOffer(
  offer: AutomotivePortalOffer,
  save: SaveGame,
  options: { isRental: boolean; rentalContractId?: string; rentalEndDate?: string }
): OwnedCar {
  const platePrefix =
    offer.portalKey === '__sportrent__'
      ? 'WS'
      : offer.portalKey === '__autolokale__'
      ? 'WR'
      : offer.portalKey === '__premiummotors__'
      ? 'W0'
      : offer.portalKey === '__truckmarket__'
      ? 'WT'
      : 'WA';
  const plateNum = `${platePrefix} ${Math.floor(10000 + Math.random() * 89999)}`;

  const config: CarConfiguration = {
    brand: offer.brand,
    modelId: offer.id,
    modelName: `${offer.model}${options.isRental ? ' (Wynajem)' : ''}`,
    generation: offer.generationOrVersion,
    photoUrl: offer.photoUrl,
    bodyType: offer.bodyType,
    trimLevel: offer.portalKey === '__premiummotors__' ? 3 : 2,
    trimName: offer.generationOrVersion,
    engineId: offer.id,
    engineLabel: offer.engineLabel,
    drive: offer.drive,
    hp: offer.powerHp,
    baseStockHp: offer.powerHp,
    paintId: 'portal_paint',
    paintName: offer.paintName,
    paintHex: offer.paintHex,
    paintMetalness: 0.75,
    paintRoughness: 0.25,
    wheelId: 'portal_wheel',
    wheelName: 'Alufelgi fabryczne',
    wheelHex: '#cbd5e1',
    wheelStyle: offer.portalKey === '__premiummotors__' ? 'sport' : 'multispoke',
    blackPack: offer.portalKey === '__premiummotors__',
    caliperId: 'std',
    caliperHex: offer.portalKey === '__premiummotors__' ? '#ef4444' : '#64748b',
    interiorId: 'std',
    interiorName: offer.portalKey === '__premiummotors__' ? 'Skóra Nappa Exclusive' : 'Tapicerka komfortowa',
    interiorHex: '#1e293b',
    interiorAccentHex: '#38bdf8',
    fuelType: offer.fuelType,
    isDeliveryVan: Boolean(offer.isDeliveryVan),
    isPassengerVariant: Boolean(offer.isPassenger9Seater),
    cargoVolumeM3: offer.cargoVolumeM3,
    cargoCatalogVolumeNote: offer.cargoDimensionsLabel,
    gvwKg: offer.gvwKg,
    payloadKg: offer.payloadKg,
    isTruckCatC: Boolean(offer.isTruckCatC),
    requiredLicenseCategory: offer.isTruckCatC ? 'C' : undefined,
    hasTrailer: Boolean(offer.isTractorCatCE),
    truckBodyTypeLabel: offer.truckBodyTypeLabel,
  };

  const baseValue = offer.purchasePricePln || (offer.rentalTerms ? offer.rentalTerms.dailyRatePln * 380 : 95000);

  const inferredDoors =
    typeof offer.doorsCount === 'number'
      ? offer.doorsCount
      : offer.bodyType === 'supercar' || offer.bodyType === 'coupe'
        ? 2
        : offer.bodyType === 'sedan'
          ? 4
          : 5;
  const inferredSeats =
    typeof offer.seatsCount === 'number'
      ? offer.seatsCount
      : offer.isPassenger9Seater
        ? 9
        : offer.isDeliveryVan
          ? 3
          : offer.bodyType === 'supercar'
            ? 2
            : 5;

  const built: OwnedCar = {
    id: `car-portal-${offer.id}-${Date.now()}`,
    config,
    year: offer.year,
    mileageKm: offer.mileageKm,
    purchasePrice: options.isRental ? 0 : baseValue,
    currentValue: options.isRental ? 0 : baseValue,
    monthlyUpkeep: options.isRental ? 0 : Math.round(baseValue * 0.008),
    acquiredDate: save.currentDate,
    source: offer.condition === 'Nowy' ? 'showroom' : 'olx',
    scenery: 'garage',
    plateNumber: plateNum,
    fuelType: offer.fuelType,
    gearbox: offer.gearbox,
    equipment: offer.equipment,
    fuelPct: 100,
    fuelQuality: offer.portalKey === '__premiummotors__' ? 'premium' : 'standard',
    techPct: offer.techConditionPct,
    cleanlinessPct: 100,
    doorsCount: inferredDoors,
    seatsCount: inferredSeats,
    ocPolicyActive: true,
    ocPaidUntilDate: options.rentalEndDate || addDaysISO(save.currentDate, 30),
    inspectionValidUntilDate: addDaysISO(save.currentDate, 365),
    acPolicyActive: true,
    acPaidUntilDate: options.rentalEndDate || addDaysISO(save.currentDate, 30),
    isDeliveryVan: Boolean(offer.isDeliveryVan),
    isPassengerVariant: Boolean(offer.isPassenger9Seater),
    gvwKg: offer.gvwKg,
    payloadKg: offer.payloadKg,
    cargoVolumeM3: offer.cargoVolumeM3,
    cargoCatalogVolumeNote: offer.cargoDimensionsLabel,
    isTruckCatC: Boolean(offer.isTruckCatC),
    requiredLicenseCategory: offer.isTruckCatC ? 'C' : undefined,
    hasTrailer: Boolean(offer.isTractorCatCE),
    truckBodyTypeLabel: offer.truckBodyTypeLabel,
    isRental: options.isRental,
    rentalContractId: options.rentalContractId,
    rentalEndDate: options.rentalEndDate,
    rentalPortalName: options.isRental ? PORTAL_META[offer.portalKey].name : undefined,
  };
  return ensureCarKeyProfile(built, {
    provenanceOverride: options.isRental ? 'rental' : offer.condition === 'Nowy' ? 'owner' : 'used_owner',
    randomRoll: true,
  });
}

export function isOwnedCarRental(
  save: SaveGame,
  carOrId?: OwnedCar | string | null
): boolean {
  if (!carOrId) return false;
  const car =
    typeof carOrId === 'string'
      ? (save.ownedCars || []).find((c) => c.id === carOrId)
      : carOrId;
  if (car?.isRental) return true;
  const targetId = typeof carOrId === 'string' ? carOrId : carOrId.id;
  return Boolean(
    save.automotivePortals?.activeRentals?.some(
      (r) => r.carId === targetId && r.status === 'active'
    )
  );
}

function mapPortalTruckBrand(rawBrand: string): TruckBrand {
  const b = rawBrand.toLowerCase();
  if (b.includes('scania')) return 'Scania';
  if (b.includes('volvo')) return 'Volvo';
  if (b.includes('mercedes')) return 'Mercedes-Benz';
  if (b.includes('daf')) return 'DAF';
  if (b.includes('man')) return 'MAN';
  if (b.includes('renault')) return 'Renault Trucks';
  if (b.includes('iveco')) return 'Iveco';
  return 'MAN';
}

function mapPortalOfferToSpecId(offer: AutomotivePortalOffer): string {
  const full = `${offer.brand} ${offer.model}`.toLowerCase();
  if (offer.isTractorCatCE) {
    if (full.includes('scania')) return 'scania_r500';
    if (full.includes('volvo')) return 'volvo_fh500';
    if (full.includes('daf')) return 'daf_xg_plus';
    if (full.includes('renault')) return 'renault_t_high';
    return 'mercedes_actros_1848';
  }
  if (full.includes('atego')) return 'catc_atego_new';
  if (full.includes('man')) return 'catc_man_tgl';
  return 'catc_iveco_eurocargo';
}

function inferPortalTruckBodyType(offer: AutomotivePortalOffer): TruckBodyTypeId | undefined {
  if (offer.isTractorCatCE) return undefined;
  const lbl = `${offer.truckBodyTypeLabel || ''} ${offer.model} ${offer.category}`.toLowerCase();
  if (lbl.includes('wywrotk')) return 'wywrotka';
  if (lbl.includes('chłod') || lbl.includes('chlod')) return 'chlodnia';
  if (lbl.includes('plandek') || lbl.includes('firank')) return 'plandeka';
  if (lbl.includes('skrzyn')) return 'skrzynia';
  return 'kontener';
}

export function rentPortalVehicle(
  save: SaveGame,
  offer: AutomotivePortalOffer,
  days: number,
  options?: {
    otherDriverDeclared?: boolean;
    employeePesel?: string;
    assignToDriverId?: string | null;
  }
): { nextSave: SaveGame; error?: string; message?: string } {
  if (!offer.canRent || !offer.rentalTerms) {
    return { nextSave: save, error: 'Ten pojazd nie jest dostępny w ofercie wynajmu.' };
  }

  const state = ensureAutomotivePortalsState(save);
  if (state.activeRentals.some((r) => r.offerId === offer.id && r.status === 'active')) {
    return { nextSave: save, error: 'Ten egzemplarz jest już aktualnie przez Ciebie wynajmowany.' };
  }

  const terms = offer.rentalTerms;
  const playerAgeYears = getExactAge(save.birthDate, save.currentDate).years;
  if (playerAgeYears < terms.minDriverAge) {
    return {
      nextSave: save,
      error: `Wymagany wiek kierowcy dla tego pojazdu to minimum ${terms.minDriverAge} lat (Twój wiek: ${playerAgeYears} lat).`,
    };
  }

  const isCompanyTruckOffer = Boolean(offer.isTruckCatC || offer.isTractorCatCE);
  const otherDriverDeclared = Boolean(isCompanyTruckOffer && options?.otherDriverDeclared);
  const cleanPesel = (options?.employeePesel || '').trim();
  if (otherDriverDeclared && !isValidPesel(cleanPesel)) {
    return {
      nextSave: save,
      error: 'Zaznaczono opcję „Ktoś inny będzie korzystał z ciągnika/pojazdu” — wpisz poprawny 11-cyfrowy PESEL pracownika!',
    };
  }

  if (!otherDriverDeclared && !hasRequiredDrivingLicense(save, terms.requiredLicense)) {
    return {
      nextSave: save,
      error: `Brak wymaganych uprawnień! Aby wynająć ten pojazd, musisz posiadać prawo jazdy kategorii ${
        terms.requiredLicense === 'CE' ? 'C+E' : terms.requiredLicense
      } (zdaj egzamin w MORD).`,
    };
  }

  const d = Math.max(1, Math.min(90, Math.round(days)));
  const { rentalFeePln: baseRentalFeePln } = calculateRentalCostForDays(terms, d);
  const otherDriverSurchargePln = otherDriverDeclared ? Math.round(baseRentalFeePln * 0.5) : 0;
  const rentalFeePln = baseRentalFeePln + otherDriverSurchargePln;
  const totalUpfrontPln = rentalFeePln + terms.depositPln;

  const currentBank = save.bankBalance ?? save.balance;
  if (currentBank < totalUpfrontPln) {
    return {
      nextSave: save,
      error: `Niewystarczające środki na koncie bankowym! Wymagane ${formatPLN(totalUpfrontPln)} (opłata za ${d} dni: ${formatPLN(rentalFeePln)} + kaucja zwrotna: ${formatPLN(terms.depositPln)}). Twoje saldo: ${formatPLN(currentBank)}.`,
    };
  }

  const endDate = addDaysISO(save.currentDate, d);
  const contractId = `rent-${offer.id}-${Date.now()}`;
  const rentedCarBase = buildOwnedCarFromPortalOffer(offer, save, {
    isRental: true,
    rentalContractId: contractId,
    rentalEndDate: endDate,
  });

  const portalMeta = PORTAL_META[offer.portalKey];

  let nextTrucking = save.trucking;
  let linkedTruckUid: string | undefined;
  let finalRentedCar = rentedCarBase;

  if (isCompanyTruckOffer) {
    const t = getTruckingState(save);
    const trkUid = `trk_prent_${Date.now().toString(36)}`;
    linkedTruckUid = trkUid;
    finalRentedCar = { ...rentedCarBase, linkedTruckUid: trkUid };
    const assignedDrv = options?.assignToDriverId
      ? t.company.drivers.find((drv) => drv.id === options.assignToDriverId)
      : null;

    const syncedTruckBase: OwnedTruck = {
      uid: trkUid,
      specId: mapPortalOfferToSpecId(offer),
      brand: mapPortalTruckBrand(offer.brand),
      model: offer.model,
      plate: finalRentedCar.plateNumber,
      year: offer.year,
      purchaseType: 'rented',
      purchaseDate: save.currentDate,
      purchasePrice: offer.purchasePricePln || terms.dailyRatePln * 380,
      mileageKm: offer.mileageKm,
      conditionPct: offer.techConditionPct,
      fuelLiters: offer.isTractorCatCE ? 1100 : 280,
      fuelTankLiters: offer.isTractorCatCE ? 1100 : 280,
      leaseMonthlyPayment: 0,
      leaseMonthsRemaining: 0,
      rentalMeta: {
        contractId,
        startDate: save.currentDate,
        endDate,
        daysRented: d,
        dailyRatePln: terms.dailyRatePln,
        baseRentalCostPln: baseRentalFeePln,
        otherDriverSurchargePct: otherDriverDeclared ? 50 : 0,
        totalPaidPln: totalUpfrontPln,
        otherDriverDeclared,
        employeePesel: otherDriverDeclared ? cleanPesel : null,
        assignedEmployeeName: assignedDrv?.fullName ?? null,
        portalName: portalMeta.name,
        accumulatedWearPenaltyPln: 0,
        scuffIncidents: 0,
        breakdownCount: 0,
      },
      horsepower: offer.powerHp,
      displacementL: offer.isTractorCatCE ? 12.8 : 6.7,
      engineLabel: offer.engineLabel,
      gearbox: offer.gearbox,
      axleConfig: '4x2',
      drivetrainLabel: '4x2',
      dmcLabel: offer.isTractorCatCE ? '40 000 kg (C+E)' : '12 000 kg (C)',
      monthlyInsurance: 0,
      assignedDriverId: assignedDrv ? assignedDrv.id : null,
      assignedTrailerUid: null,
      paintHex: t.company.companyColorHex || offer.paintHex || '#2563eb',
      companyLiveryLabel: t.company.founded ? t.company.name : undefined,
      liveStatus: 'postoj',
      currentLocationLabel: 'Baza firmy (Żerań-Logistyk)',
      requiredLicenseCategory: offer.isTractorCatCE ? 'CE' : 'C',
      isSoloRigidTruck: !offer.isTractorCatCE,
      hasTrailer: Boolean(offer.isTractorCatCE),
      bodyType: inferPortalTruckBodyType(offer),
      bodyTypeLabel: offer.truckBodyTypeLabel,
      cargoVolumeM3: offer.cargoVolumeM3,
      payloadKg: offer.payloadKg,
      exteriorImage: offer.photoUrl,
      linkedOwnedCarId: finalRentedCar.id,
    };

    const syncedTruck = ensureTruckKeyProfile(syncedTruckBase, { provenanceOverride: 'rental', randomRoll: true });
    const updatedDrivers = assignedDrv
      ? t.company.drivers.map((drv) =>
          drv.id === assignedDrv.id
            ? { ...drv, assignedTruckUid: trkUid, status: 'resting' as const }
            : drv
        )
      : t.company.drivers;

    nextTrucking = {
      ...t,
      ownedTrucks: [...t.ownedTrucks, syncedTruck],
      activeTruckUid: t.activeTruckUid || trkUid,
      company: {
        ...t.company,
        drivers: updatedDrivers,
      },
    };
  }

  const contract: VehicleRentalContract = {
    id: contractId,
    offerId: offer.id,
    portalKey: offer.portalKey,
    portalName: portalMeta.name,
    carId: finalRentedCar.id,
    brand: offer.brand,
    model: offer.model,
    plateNumber: finalRentedCar.plateNumber,
    startDate: save.currentDate,
    endDate,
    daysRented: d,
    rentalFeePaidPln: rentalFeePln,
    blockedDepositPln: terms.depositPln,
    totalKmLimit: terms.dailyKmLimit * d,
    extraKmFeePln: terms.extraKmFeePln,
    startMileageKm: finalRentedCar.mileageKm,
    startTechPct: finalRentedCar.techPct ?? 100,
    requiredLicense: terms.requiredLicense,
    status: 'active',
    otherDriverDeclared,
    employeePesel: otherDriverDeclared ? cleanPesel : null,
    otherDriverSurchargePln,
    linkedTruckUid,
  };

  const nextBankBalance = currentBank - totalUpfrontPln;
  const nextBalance = nextBankBalance + (save.cashBalance ?? 0);

  const tx: BankTransaction = {
    id: `tx-rent-${Date.now()}`,
    date: save.currentDate,
    title: `Wynajem pojazdu (${portalMeta.name}): ${offer.brand} ${offer.model} na ${d} dni${otherDriverDeclared ? ' (+50% inny kierowca)' : ''} + blokada kaucji ${formatPLN(terms.depositPln)}`,
    counterparty: portalMeta.name,
    category: 'car',
    amount: -totalUpfrontPln,
    balanceAfter: nextBankBalance,
  };

  const message = `Wynajęto ${offer.brand} ${offer.model} na ${d} dni (zwrot do ${endDate})! Pobrano ${formatPLN(rentalFeePln)}${otherDriverDeclared ? ` (w tym +50% za innego kierowcę, PESEL ${cleanPesel})` : ''} oraz zablokowano kaucję zwrotną ${formatPLN(terms.depositPln)}. Pojazd dodano do garażu${isCompanyTruckOffer ? ' i floty transportowej' : ''}.`;

  return {
    nextSave: {
      ...save,
      balance: nextBalance,
      bankBalance: nextBankBalance,
      ownedCars: [finalRentedCar, ...save.ownedCars],
      selectedCarId: finalRentedCar.id,
      trucking: nextTrucking,
      automotivePortals: {
        ...state,
        activeRentals: [contract, ...state.activeRentals],
      },
      transactions: [tx, ...save.transactions].slice(0, 100),
      events: [
        {
          id: `ev-rent-${Date.now()}`,
          date: save.currentDate,
          title: `Wynajęto ${offer.brand} ${offer.model} (${portalMeta.name})`,
          description: message,
          tone: 'positive' as const,
          amount: -totalUpfrontPln,
        },
        ...save.events,
      ].slice(0, 50),
    },
    message,
  };
}

function getAgencyContactForPortal(portalKey: AutomotivePortalKey): {
  agencyName: string;
  agencyPhone: string;
} {
  const meta = PORTAL_META[portalKey];
  const phoneMap: Record<AutomotivePortalKey, string> = {
    __sportrent__: '+48 22 911 18 18',
    __premiummotors__: '+48 22 880 09 00',
    __truckmarket__: '+48 22 640 12 00',
    __vanmarket__: '+48 22 530 24 00',
    __autolokale__: '+48 22 770 40 20',
    __autogielda__: '+48 22 410 30 10',
  };
  return {
    agencyName: `${meta.name} · Rozliczenie Kaucji`,
    agencyPhone: phoneMap[portalKey] ?? '+48 22 770 40 20',
  };
}

export function returnRentedVehicle(
  save: SaveGame,
  contractId: string,
  options?: { autoReturned?: boolean }
): { nextSave: SaveGame; error?: string; message?: string; contract?: VehicleRentalContract } {
  const state = ensureAutomotivePortalsState(save);
  const contract = state.activeRentals.find((r) => r.id === contractId);
  if (!contract) {
    return { nextSave: save, error: 'Nie znaleziono aktywnej umowy wynajmu.' };
  }

  const carInGarage = save.ownedCars.find((c) => c.id === contract.carId);
  const currentMileage = carInGarage ? carInGarage.mileageKm : contract.startMileageKm;
  const currentTech = Math.max(0, Math.min(100, carInGarage ? (carInGarage.techPct ?? contract.startTechPct) : contract.startTechPct));
  const currentClean = Math.max(0, Math.min(100, carInGarage ? (carInGarage.cleanlinessPct ?? 100) : 100));
  const faultsCount = carInGarage?.faults?.length ?? 0;

  const drivenKm = Math.max(0, Math.round((currentMileage - contract.startMileageKm) * 10) / 10);
  const excessKm = Math.max(0, drivenKm - contract.totalKmLimit);
  const excessKmFeePln = Math.round(excessKm * contract.extraKmFeePln);

  const fuelPct = carInGarage ? (carInGarage.fuelPct ?? 100) : 100;
  const isUnrefueled = fuelPct < 90;
  const fuelPenaltyPln = isUnrefueled ? Math.round((90 - fuelPct) * 22) : 0;

  const techDrop = Math.max(0, contract.startTechPct - currentTech);
  const isWorseCondition20 = techDrop >= 20 || currentTech < (contract.startTechPct - 20);
  const deposit = contract.blockedDepositPln;

  let depositOutcome: 'full' | 'partial' | 'forfeited' = 'full';
  let damageFeePln = 0;
  let depositRefundedPln = deposit;
  let damageBillPln = 0;
  let conditionSummary = 'Stan wzorowy — zwrot 100% kaucji';

  if (isWorseCondition20) {
    depositOutcome = 'partial';
    const dropRatio = Math.min(0.85, Math.max(0.25, (techDrop / 100) * 1.5 + (faultsCount * 0.15)));
    damageFeePln = Math.min(deposit, Math.round((deposit * dropRatio) / 10) * 10);
    const totalDeduction = damageFeePln + excessKmFeePln + fuelPenaltyPln;
    if (totalDeduction >= deposit) {
      depositRefundedPln = 0;
      depositOutcome = 'forfeited';
      conditionSummary = `Stan gorszy o ponad 20% (spadek o ${Math.round(techDrop)}%) — kaucja zatrzymana`;
    } else {
      depositRefundedPln = Math.max(0, deposit - totalDeduction);
      conditionSummary = `Stan pogorszony o ${Math.round(techDrop)}% — potrącono część kaucji (${formatPLN(totalDeduction)})`;
    }
  } else if (fuelPenaltyPln > 0 || excessKmFeePln > 0) {
    depositOutcome = 'partial';
    const totalDeduction = fuelPenaltyPln + excessKmFeePln;
    if (totalDeduction >= deposit) {
      depositRefundedPln = 0;
      depositOutcome = 'forfeited';
      conditionSummary = 'Dopłaty za paliwo / nadmiarowe km pochłonęły kaucję';
    } else {
      depositRefundedPln = Math.max(0, deposit - totalDeduction);
      conditionSummary = isUnrefueled
        ? `Pojazd niezatankowany (paliwo ${Math.round(fuelPct)}%) — potrącono koszt paliwa (${formatPLN(fuelPenaltyPln)})`
        : 'Zwrot pomniejszony o nadmiarowe kilometry';
    }
  } else {
    depositOutcome = 'full';
    depositRefundedPln = deposit;
    conditionSummary = 'Stan wzorowy / zatankowany — zwrot pełnej kaucji';
  }

  const currentBank = save.bankBalance ?? save.balance;
  const nextBankBalance = Math.max(0, currentBank + depositRefundedPln);
  const nextBalance = nextBankBalance + (save.cashBalance ?? 0);

  const { agencyName, agencyPhone } = getAgencyContactForPortal(contract.portalKey);
  const threadId = `rental_${contract.id}`;

  const completedContract: VehicleRentalContract = {
    ...contract,
    status: 'returned',
    returnedDate: save.currentDate,
    drivenKmTotal: drivenKm,
    excessKmChargedPln: excessKmFeePln,
    damageFeeChargedPln: damageFeePln,
    depositRefundedPln,
    endTechPct: Math.round(currentTech),
    endCleanlinessPct: Math.round(currentClean),
    depositOutcome,
    damageBillPln,
    damageBillPaid: damageBillPln === 0,
    damageBillPaidPln: 0,
    conditionSummary,
    autoReturned: Boolean(options?.autoReturned),
    disputeStatus: 'none',
    disputeAttempts: 0,
    agencyThreadId: threadId,
    agencyName,
    agencyPhone,
  };

  const remainingCars = save.ownedCars.filter((c) => c.id !== contract.carId);
  const nextSelectedCarId =
    save.selectedCarId === contract.carId
      ? remainingCars[0]?.id ?? null
      : save.selectedCarId;

  const autoLabel = options?.autoReturned ? ' (automatyczny zwrot po zakończeniu umowy)' : ' (wcześniejszy zwrot)';
  const withheldTotal = Math.max(0, deposit - depositRefundedPln);

  const smsText =
    depositOutcome === 'full'
      ? `Dzień dobry! Odbiór pojazdu ${contract.brand} ${contract.model} (${contract.plateNumber})${autoLabel} zakończony pomyślnie. Przebieg: ${drivenKm.toFixed(1)}/${contract.totalKmLimit} km, stan techniczny: ${Math.round(currentTech)}%. Zwróciliśmy 100% kaucji (${formatPLN(depositRefundedPln)}) na Twoje konto mBank!`
      : depositOutcome === 'partial'
      ? `Rozliczenie zwrotu ${contract.brand} ${contract.model} (${contract.plateNumber})${autoLabel}: stan po zwrocie to ${Math.round(currentTech)}% (start ${contract.startTechPct}%), czystość ${Math.round(currentClean)}%, dystans ${drivenKm.toFixed(1)}/${contract.totalKmLimit} km. Ze względu na pogorszony stan / nadmiar km potrącono ${formatPLN(withheldTotal)} — na konto wróciło ${formatPLN(depositRefundedPln)} z ${formatPLN(deposit)}. Jeśli nie zgadzasz się z wyceną, odpisz lub zadzwoń do nas.`
      : depositOutcome === 'forfeited'
      ? `UWAGA — rozliczenie zwrotu ${contract.brand} ${contract.model} (${contract.plateNumber})${autoLabel}: stan techniczny spadł do ${Math.round(currentTech)}% (start ${contract.startTechPct}%, usterki: ${faultsCount}). Z powodu dużych szkód cała kaucja ${formatPLN(deposit)} została zatrzymana (zwrot: 0 zł). Możesz podjąć dyskusję tutaj lub telefonicznie.`
      : `PILNE — RACHUNEK ZA SZKODY: Pojazd ${contract.brand} ${contract.model} (${contract.plateNumber})${autoLabel} wrócił w tragicznym stanie (${Math.round(currentTech)}%, usterki: ${faultsCount}). Kaucja ${formatPLN(deposit)} przepadła w całości (0 zł zwrotu), a dodatkowo wystawiono rachunek naprawczy na kwotę ${formatPLN(damageBillPln)}. Opłać rachunek poniżej lub zgłoś reklamację w rozmowie z rzeczoznawcą.`;

  const existingThreads = save.aiThreads || {};
  const nextThread = {
    id: threadId,
    contactName: agencyName,
    phoneNumber: agencyPhone,
    role: 'rental_agency' as const,
    rentalContractId: contract.id,
    unread: true,
    messages: [
      {
        id: `msg-rent-${Date.now()}`,
        sender: 'ai' as const,
        senderName: agencyName,
        text: smsText,
        date: save.currentDate,
        actionBillContractId: damageBillPln > 0 ? contract.id : undefined,
      },
    ],
  };

  const nextThreads = {
    ...existingThreads,
    [threadId]: nextThread,
  };

  const callSummary =
    depositOutcome === 'full'
      ? `SMS & Telefon: Zwrot ${contract.brand} ${contract.model} — pełny zwrot kaucji ${formatPLN(depositRefundedPln)}.`
      : `Połączenie przychodzące: Rozliczenie kaucji (${contract.brand} ${contract.model}) — zwrócono ${formatPLN(depositRefundedPln)} z ${formatPLN(deposit)}.`;

  const callRec = {
    id: `call-rent-${Date.now()}`,
    contactId: threadId,
    contactName: agencyName,
    phoneNumber: agencyPhone,
    role: 'rental_agency' as const,
    date: save.currentDate,
    summary: callSummary,
    rentalContractId: contract.id,
    isIncoming: true,
  };

  const txList =
    depositRefundedPln > 0
      ? [
          {
            id: `tx-rent-ret-${Date.now()}`,
            date: save.currentDate,
            title: `Zwrot kaucji (${contract.portalName}): ${contract.brand} ${contract.model} — ${
              depositOutcome === 'full' ? 'pełne 100%' : `zwrócono ${formatPLN(depositRefundedPln)} z ${formatPLN(deposit)}`
            }`,
            counterparty: contract.portalName,
            category: 'car' as const,
            amount: depositRefundedPln,
            balanceAfter: nextBankBalance,
          },
          ...save.transactions,
        ].slice(0, 100)
      : save.transactions;

  const message =
    depositOutcome === 'full'
      ? `Zwrócono ${contract.brand} ${contract.model}${autoLabel}. Stan wzorowy — zwrócono 100% kaucji (${formatPLN(depositRefundedPln)}) i wysłano SMS potwierdzający.`
      : depositOutcome === 'partial'
      ? `Zwrócono ${contract.brand} ${contract.model}${autoLabel}. Ze względu na gorszy stan zwrócono część kaucji (${formatPLN(depositRefundedPln)} z ${formatPLN(deposit)}). Sprawdź SMS lub zadzwoń, jeśli chcesz dyskutować.`
      : depositOutcome === 'forfeited'
      ? `Zwrócono ${contract.brand} ${contract.model}${autoLabel}. Z uwagi na duży spadek stanu (${Math.round(currentTech)}%) kaucja ${formatPLN(deposit)} nie została zwrócona. Wysłano SMS / powiadomienie z możliwością dyskusji.`
      : `Zwrócono ${contract.brand} ${contract.model}${autoLabel} w tragicznym stanie (${Math.round(currentTech)}%)! Kaucja przepadła (0 zł) i wystawiono rachunek do zapłaty: ${formatPLN(damageBillPln)}. Sprawdź telefon!`;

  const nextTruckingAfterReturn = (() => {
    if (!save.trucking) return save.trucking;
    const removedIds = new Set(
      save.trucking.ownedTrucks
        .filter((tr) => tr.linkedOwnedCarId === contract.carId || (contract.linkedTruckUid && tr.uid === contract.linkedTruckUid))
        .map((tr) => tr.uid)
    );
    if (removedIds.size === 0) return save.trucking;
    const remTrucks = save.trucking.ownedTrucks.filter((tr) => !removedIds.has(tr.uid));
    return {
      ...save.trucking,
      ownedTrucks: remTrucks,
      activeTruckUid: save.trucking.activeTruckUid && removedIds.has(save.trucking.activeTruckUid)
        ? remTrucks[0]?.uid ?? null
        : save.trucking.activeTruckUid,
      company: {
        ...save.trucking.company,
        drivers: (save.trucking.company.drivers || []).map((drv) =>
          drv.assignedTruckUid && removedIds.has(drv.assignedTruckUid)
            ? { ...drv, assignedTruckUid: null, status: 'idle_no_truck' as const }
            : drv
        ),
        trailers: (save.trucking.company.trailers || []).map((tl) =>
          tl.assignedTruckUid && removedIds.has(tl.assignedTruckUid)
            ? { ...tl, assignedTruckUid: null }
            : tl
        ),
      },
    };
  })();

  return {
    nextSave: {
      ...save,
      balance: nextBalance,
      bankBalance: nextBankBalance,
      ownedCars: remainingCars,
      selectedCarId: nextSelectedCarId,
      trucking: nextTruckingAfterReturn,
      aiThreads: nextThreads,
      callHistory: [callRec, ...(save.callHistory || [])].slice(0, 30),
      automotivePortals: {
        ...state,
        activeRentals: state.activeRentals.filter((r) => r.id !== contractId),
        rentalHistory: [completedContract, ...state.rentalHistory].slice(0, 60),
      },
      transactions: txList,
      events: [
        {
          id: `ev-rent-return-${Date.now()}`,
          date: save.currentDate,
          title: `Zwrot z wynajmu: ${contract.brand} ${contract.model}`,
          description: message,
          tone: (depositOutcome === 'full' ? 'positive' : 'warning') as 'positive' | 'warning',
          amount: depositRefundedPln > 0 ? depositRefundedPln : undefined,
        },
        ...save.events,
      ].slice(0, 50),
    },
    message,
    contract: completedContract,
  };
}

export function settleImpoundedRentalContract(
  save: SaveGame,
  carId: string,
  reasonText: string
): { nextSave: SaveGame; forfeitedDepositPln: number } {
  const state = ensureAutomotivePortalsState(save);
  const contract = state.activeRentals.find((r) => r.carId === carId && r.status === 'active');
  if (!contract) {
    return { nextSave: save, forfeitedDepositPln: 0 };
  }

  const { agencyName, agencyPhone } = getAgencyContactForPortal(contract.portalKey);
  const threadId = `rental_${contract.id}`;
  const forfeitedDepositPln = contract.blockedDepositPln;

  const completedContract: VehicleRentalContract = {
    ...contract,
    status: 'returned',
    returnedDate: save.currentDate,
    depositRefundedPln: 0,
    depositOutcome: 'forfeited',
    damageBillPln: 0,
    damageBillPaid: true,
    damageBillPaidPln: 0,
    conditionSummary: reasonText,
    autoReturned: false,
    disputeStatus: 'none',
    disputeAttempts: 0,
    agencyThreadId: threadId,
    agencyName,
    agencyPhone,
  };

  const smsText = `PILNE — ZATRZYMANIE WYNAJĘTEGO POJAZDU: Otrzymaliśmy zawiadomienie od Policji / Straży Granicznej w sprawie ${contract.brand} ${contract.model} (${contract.plateNumber}). ${reasonText} Umowa wynajmu zostaje rozwiązana w trybie natychmiastowym, a zablokowana kaucja (${formatPLN(forfeitedDepositPln)}) przepada w całości.`;

  const existingThreads = save.aiThreads || {};
  const nextThreads = {
    ...existingThreads,
    [threadId]: {
      id: threadId,
      contactName: agencyName,
      phoneNumber: agencyPhone,
      role: 'rental_agency' as const,
      rentalContractId: contract.id,
      unread: true,
      messages: [
        {
          id: `msg-rent-seized-${Date.now()}`,
          sender: 'ai' as const,
          senderName: agencyName,
          text: smsText,
          date: save.currentDate,
        },
      ],
    },
  };

  return {
    nextSave: {
      ...save,
      aiThreads: nextThreads,
      automotivePortals: {
        ...state,
        activeRentals: state.activeRentals.filter((r) => r.id !== contract.id),
        rentalHistory: [completedContract, ...state.rentalHistory].slice(0, 60),
      },
    },
    forfeitedDepositPln,
  };
}

export function processExpiredVehicleRentals(
  save: SaveGame
): { nextSave: SaveGame; returnedContracts: VehicleRentalContract[] } {
  const portals = ensureAutomotivePortalsState(save);
  const expired = portals.activeRentals.filter(
    (r) => r.status === 'active' && save.currentDate >= r.endDate
  );
  if (expired.length === 0) {
    return { nextSave: save, returnedContracts: [] };
  }
  let working = save;
  const returnedContracts: VehicleRentalContract[] = [];
  for (const contract of expired) {
    const res = returnRentedVehicle(working, contract.id, { autoReturned: true });
    working = res.nextSave;
    if (res.contract) {
      returnedContracts.push(res.contract);
    }
  }
  return { nextSave: working, returnedContracts };
}

export function payRentalDamageBill(
  save: SaveGame,
  contractId: string,
  payMethod: 'bank' | 'cash' = 'bank'
): { nextSave: SaveGame; error?: string; message?: string } {
  const portals = ensureAutomotivePortalsState(save);
  const contract = portals.rentalHistory.find((c) => c.id === contractId);
  if (!contract) {
    return { nextSave: save, error: 'Nie znaleziono rozliczenia wynajmu.' };
  }
  const due = Math.max(0, contract.damageBillPln ?? 0);
  if (due <= 0 || contract.damageBillPaid) {
    return { nextSave: save, error: 'Ten rachunek został już opłacony lub wynosi 0 zł.' };
  }

  let nextBank = save.bankBalance ?? save.balance;
  let nextCash = save.cashBalance ?? 0;
  if (payMethod === 'cash') {
    if (nextCash < due) {
      return { nextSave: save, error: `Brak gotówki w portfelu na opłacenie rachunku (${formatPLN(due)}).` };
    }
    nextCash = Math.round((nextCash - due) * 100) / 100;
  } else {
    if (nextBank < due) {
      return { nextSave: save, error: `Brak środków na koncie mBank na opłacenie rachunku (${formatPLN(due)}).` };
    }
    nextBank = Math.round((nextBank - due) * 100) / 100;
  }
  const nextTotal = nextBank + nextCash;

  const updatedHistory = portals.rentalHistory.map((c) =>
    c.id === contractId
      ? {
          ...c,
          damageBillPaid: true,
          damageBillPaidPln: due,
          disputeStatus: 'resolved' as const,
        }
      : c
  );

  const txList =
    payMethod === 'bank'
      ? [
          {
            id: `tx-rent-bill-${Date.now()}`,
            date: save.currentDate,
            title: `Opłacenie rachunku za szkody (${contract.portalName}): ${contract.brand} ${contract.model}`,
            counterparty: contract.portalName,
            category: 'car' as const,
            amount: -due,
            balanceAfter: nextBank,
          },
          ...save.transactions,
        ].slice(0, 100)
      : save.transactions;

  const threadId = contract.agencyThreadId || `rental_${contract.id}`;
  const agencyName = contract.agencyName || `${contract.portalName} · Rozliczenie Kaucji`;
  const existingThreads = save.aiThreads || {};
  const targetThread = existingThreads[threadId];
  const confirmMsg = {
    id: `msg-bill-paid-${Date.now()}`,
    sender: 'ai' as const,
    senderName: agencyName,
    text: `Potwierdzamy zaksięgowanie wpłaty ${formatPLN(due)} za szkody w pojeździe ${contract.brand} ${contract.model}. Sprawa została definitywnie zamknięta.`,
    date: save.currentDate,
  };
  const nextThreads = targetThread
    ? {
        ...existingThreads,
        [threadId]: {
          ...targetThread,
          unread: false,
          messages: [...targetThread.messages, confirmMsg].slice(-40),
        },
      }
    : existingThreads;

  return {
    nextSave: {
      ...save,
      balance: nextTotal,
      bankBalance: nextBank,
      cashBalance: nextCash,
      aiThreads: nextThreads,
      automotivePortals: {
        ...portals,
        rentalHistory: updatedHistory,
      },
      transactions: txList,
      events: [
        {
          id: `ev-rent-bill-paid-${Date.now()}`,
          date: save.currentDate,
          title: `Opłacono rachunek za szkody (${contract.brand} ${contract.model})`,
          description: `Uregulowano rachunek ${formatPLN(due)} dla ${contract.portalName}.`,
          tone: 'neutral' as const,
          amount: -due,
        },
        ...save.events,
      ].slice(0, 50),
    },
    message: `Opłacono rachunek za uszkodzenia (${formatPLN(due)}) dla ${contract.portalName}.`,
  };
}

export function evaluateRentalDisputeReply(
  save: SaveGame,
  contractId: string,
  presetId: string
): {
  nextSave: SaveGame;
  replyText: string;
  senderName: string;
  feedbackToast?: string;
} {
  const portals = ensureAutomotivePortalsState(save);
  const contract = portals.rentalHistory.find((c) => c.id === contractId);
  if (!contract) {
    return {
      nextSave: save,
      senderName: 'Dział Zwrotów',
      replyText: 'Nie znaleziono tej umowy w archiwum rozliczeń.',
    };
  }

  const agencyName = contract.agencyName || `${contract.portalName} · Rozliczenie Kaucji`;
  const attempts = contract.disputeAttempts ?? 0;

  if (presetId === 'rental_accept') {
    const updatedHistory = portals.rentalHistory.map((c) =>
      c.id === contractId ? { ...c, disputeStatus: 'resolved' as const } : c
    );
    return {
      nextSave: {
        ...save,
        automotivePortals: { ...portals, rentalHistory: updatedHistory },
      },
      senderName: agencyName,
      replyText:
        contract.damageBillPln && !contract.damageBillPaid
          ? `Dziękujemy za przyjęcie protokołu. Prosimy o opłacenie pozostałego rachunku ${formatPLN(contract.damageBillPln)} przyciskiem powyżej, aby zamknąć sprawę.`
          : 'Dziękujemy za zakończenie procedury zwrotu! Zapraszamy ponownie na kolejne wynajmy.',
    };
  }

  if (contract.depositOutcome === 'full') {
    return {
      nextSave: save,
      senderName: agencyName,
      replyText: `W tej umowie zwróciliśmy już pełne 100% kaucji (${formatPLN(contract.blockedDepositPln)}) na Twoje konto mBank bez żadnych potrąceń.`,
    };
  }

  if (contract.disputeStatus === 'resolved' || attempts >= 2) {
    return {
      nextSave: save,
      senderName: agencyName,
      replyText:
        'Komisja rzeczoznawców rozpatrzyła już Twoje odwołanie i podtrzymuje ostateczne rozliczenie na podstawie zdjęć z wydania oraz odczytu telemetrii.',
    };
  }

  const endTech = contract.endTechPct ?? 100;
  const startTech = contract.startTechPct ?? 100;
  const currentBank = save.bankBalance ?? save.balance;

  // Case A: Tragic condition invoice
  if ((contract.damageBillPln ?? 0) > 0 && !contract.damageBillPaid) {
    const oldBill = contract.damageBillPln ?? 0;
    if (endTech < 15 && presetId === 'rental_preexisting') {
      const updatedHistory = portals.rentalHistory.map((c) =>
        c.id === contractId
          ? {
              ...c,
              disputeAttempts: attempts + 1,
              disputeStatus: (attempts + 1 >= 2 ? 'resolved' : 'negotiated') as 'negotiated' | 'resolved',
            }
          : c
      );
      return {
        nextSave: {
          ...save,
          automotivePortals: { ...portals, rentalHistory: updatedHistory },
        },
        senderName: agencyName,
        replyText: `Niestety protokół wydania jasno potwierdza stan ${startTech}% przy odbiorze auta. Przy obecnym stanie ${endTech}% nie możemy uznać szkód za wcześniejsze. Spróbuj zaproponować ugodę lub rabat na części zamienne!`,
      };
    }

    const discountPct =
      presetId === 'rental_compromise'
        ? 0.35
        : presetId === 'rental_overcharged'
          ? 0.28
          : 0.2;
    const savedPln = Math.max(250, Math.round((oldBill * discountPct) / 50) * 50);
    const newBill = Math.max(500, oldBill - savedPln);

    const updatedHistory = portals.rentalHistory.map((c) =>
      c.id === contractId
        ? {
            ...c,
            damageBillPln: newBill,
            disputeAttempts: attempts + 1,
            disputeStatus: (attempts + 1 >= 2 ? 'resolved' : 'negotiated') as 'negotiated' | 'resolved',
            disputeNotes: `Obniżono rachunek o ${formatPLN(savedPln)} po dyskusji z rzeczoznawcą`,
          }
        : c
    );

    return {
      nextSave: {
        ...save,
        automotivePortals: { ...portals, rentalHistory: updatedHistory },
      },
      senderName: agencyName,
      replyText: `Po ponownej weryfikacji kosztorysu z naszym warsztatem zgodziliśmy się zastosować tańsze zamienniki OEM i obniżyć roboczogodziny. Twój rachunek spada z ${formatPLN(oldBill)} do ${formatPLN(newBill)} (-${formatPLN(savedPln)}). Możesz go opłacić przyciskiem na karcie rozliczenia.`,
      feedbackToast: `Wynegocjowano obniżkę rachunku o ${formatPLN(savedPln)}! Nowa kwota: ${formatPLN(newBill)}.`,
    };
  }

  // Case B: Partial or forfeited deposit
  const currentRefunded = contract.depositRefundedPln ?? 0;
  const withheld = Math.max(0, contract.blockedDepositPln - currentRefunded);
  if (withheld <= 0) {
    return {
      nextSave: save,
      senderName: agencyName,
      replyText: 'Cała kaucja została już rozliczona na Twoją korzyść.',
    };
  }

  const severityFactor = endTech < 40 ? 0.22 : endTech < 70 ? 0.38 : 0.52;
  const argBonus =
    presetId === 'rental_compromise'
      ? 1.15
      : presetId === 'rental_overcharged'
        ? 1.05
        : presetId === 'rental_preexisting'
          ? 0.95
          : 0.9;
  const recoveryPct = Math.min(0.65, severityFactor * argBonus);
  const recoveryPln = Math.min(withheld, Math.max(100, Math.round((withheld * recoveryPct) / 10) * 10));

  const nextBankBalance = currentBank + recoveryPln;
  const nextBalance = nextBankBalance + (save.cashBalance ?? 0);
  const nextRefundedTotal = currentRefunded + recoveryPln;

  const updatedHistory = portals.rentalHistory.map((c) =>
    c.id === contractId
      ? {
          ...c,
          depositRefundedPln: nextRefundedTotal,
          depositOutcome: (nextRefundedTotal >= c.blockedDepositPln ? 'full' : 'partial') as 'full' | 'partial',
          disputeAttempts: attempts + 1,
          disputeStatus: (attempts + 1 >= 2 ? 'resolved' : 'negotiated') as 'negotiated' | 'resolved',
          disputeNotes: `Zwrócono dodatkowo ${formatPLN(recoveryPln)} kaucji po dyskusji`,
        }
      : c
  );

  const tx: BankTransaction = {
    id: `tx-rent-disp-${Date.now()}`,
    date: save.currentDate,
    title: `Korekta zwrotu kaucji po reklamacji (${contract.portalName}): ${contract.brand} ${contract.model}`,
    counterparty: contract.portalName,
    category: 'car',
    amount: recoveryPln,
    balanceAfter: nextBankBalance,
  };

  return {
    nextSave: {
      ...save,
      balance: nextBalance,
      bankBalance: nextBankBalance,
      automotivePortals: { ...portals, rentalHistory: updatedHistory },
      transactions: [tx, ...save.transactions].slice(0, 100),
    },
    senderName: agencyName,
    replyText: `Rozpatrzyliśmy Twoje argumenty i zestawiliśmy je ze zdjęciami z wydania (stan: ${endTech}% vs ${startTech}%). Uznajemy reklamację częściowo — zwalniamy dodatkowo ${formatPLN(recoveryPln)} z zatrzymanej kaucji prosto na Twoje konto mBank (łącznie odzyskane: ${formatPLN(nextRefundedTotal)} z ${formatPLN(contract.blockedDepositPln)}).`,
    feedbackToast: `Reklamacja uznana częściowo! Odzyskano +${formatPLN(recoveryPln)} z kaucji na konto.`,
  };
}

export function buyPortalVehicle(
  save: SaveGame,
  offer: AutomotivePortalOffer,
  paymentMethod: 'bank' | 'cash' = 'cash'
): { nextSave: SaveGame; error?: string; message?: string } {
  if (!offer.canBuy || typeof offer.purchasePricePln !== 'number') {
    return { nextSave: save, error: 'Ten pojazd jest dostępny wyłącznie w systemie wynajmu.' };
  }

  const state = ensureAutomotivePortalsState(save);
  if (offer.condition === 'Używany' && state.purchasedOfferIds.includes(offer.id)) {
    return { nextSave: save, error: 'To ogłoszenie zostało już przez Ciebie kupione.' };
  }

  const price = offer.purchasePricePln;
  const currentBank = save.bankBalance ?? save.balance;
  const currentCash = save.cashBalance ?? 0;

  if (paymentMethod === 'bank' && currentBank < price) {
    return {
      nextSave: save,
      error: `Niewystarczające środki na koncie bankowym! Cena pojazdu: ${formatPLN(price)}, dostępne saldo mBank: ${formatPLN(currentBank)}.`,
    };
  }
  if (paymentMethod === 'cash' && currentCash < price) {
    return {
      nextSave: save,
      error: `Niewystarczająca ilość gotówki w portfelu! Cena pojazdu: ${formatPLN(price)}, dostępna gotówka: ${formatPLN(currentCash)}.`,
    };
  }

  const boughtCar = buildOwnedCarFromPortalOffer(offer, save, { isRental: false });
  boughtCar.purchasedPaymentMethod = paymentMethod;

  const portalMeta = PORTAL_META[offer.portalKey];

  let nextBankBalance = currentBank;
  let nextCashBalance = currentCash;
  let txs: BankTransaction[] = save.transactions || [];

  if (paymentMethod === 'bank') {
    nextBankBalance = currentBank - price;
    const tx: BankTransaction = {
      id: `tx-portal-buy-${Date.now()}`,
      date: save.currentDate,
      title: `Zakup pojazdu (${portalMeta.name}) - Przelew: ${offer.brand} ${offer.model} (${offer.year})`,
      counterparty: `${portalMeta.name} · ${offer.sellerName}`,
      category: 'car',
      amount: -price,
      balanceAfter: nextBankBalance,
    };
    txs = [tx, ...txs];
  } else {
    nextCashBalance = currentCash - price;
  }

  const nextBalance = nextBankBalance + nextCashBalance;

  const purchaseRecord: PortalPurchaseRecord = {
    id: `pur-${offer.id}-${Date.now()}`,
    offerId: offer.id,
    portalKey: offer.portalKey,
    portalName: portalMeta.name,
    carId: boughtCar.id,
    brand: offer.brand,
    model: offer.model,
    year: offer.year,
    pricePln: price,
    date: save.currentDate,
    kind: 'buy',
  };

  const paymentLabel = paymentMethod === 'bank' ? 'przelewem z mBanku' : 'gotówką';
  const message = `Kupiono ${offer.brand} ${offer.model} (${offer.year}) na portalu ${portalMeta.name} za ${formatPLN(price)} (${paymentLabel})! Pojazd został zarejestrowany (${boughtCar.plateNumber}) i zaparkowany w Twoim garażu.`;

  return {
    nextSave: {
      ...save,
      balance: nextBalance,
      bankBalance: nextBankBalance,
      cashBalance: nextCashBalance,
      ownedCars: [boughtCar, ...save.ownedCars],
      selectedCarId: boughtCar.id,
      automotivePortals: {
        ...state,
        purchaseHistory: [purchaseRecord, ...state.purchaseHistory].slice(0, 80),
        purchasedOfferIds:
          offer.condition === 'Używany'
            ? [...state.purchasedOfferIds, offer.id]
            : state.purchasedOfferIds,
      },
      transactions: txs.slice(0, 100),
      events: [
        {
          id: `ev-portal-buy-${Date.now()}`,
          date: save.currentDate,
          title: `Kupiono ${offer.brand} ${offer.model} (${portalMeta.name})`,
          description: message,
          tone: 'positive' as const,
          amount: -price,
        },
        ...save.events,
      ].slice(0, 50),
    },
    message,
  };
}


export function sellPlayerTruckOnPortal(
  save: SaveGame,
  carId: string
): { nextSave: SaveGame; error?: string; message?: string } {
  const state = ensureAutomotivePortalsState(save);
  const car = save.ownedCars.find((c) => c.id === carId);
  if (!car) {
    return { nextSave: save, error: 'Nie znaleziono wybranego pojazdu w garażu.' };
  }

  if (isOwnedCarRental(save, car)) {
    return {
      nextSave: save,
      error: 'Nie możesz sprzedać wynajętego pojazdu! Użyj opcji „Zwróć pojazd szybciej”.',
    };
  }

  const techFactor = Math.max(0.5, (car.techPct ?? 95) / 100);
  const baseVal = car.currentValue || car.purchasePrice || 120000;
  const salePricePln = Math.max(15000, Math.round(baseVal * 0.88 * techFactor));

  const currentBank = save.bankBalance ?? save.balance;
  const nextBankBalance = currentBank + salePricePln;
  const nextBalance = nextBankBalance + (save.cashBalance ?? 0);

  const remainingCars = save.ownedCars.filter((c) => c.id !== carId);
  const nextSelectedCarId =
    save.selectedCarId === carId ? remainingCars[0]?.id ?? null : save.selectedCarId;

  const tx: BankTransaction = {
    id: `tx-truckmarket-sell-${Date.now()}`,
    date: save.currentDate,
    title: `Sprzedaż pojazdu na TruckMarket.pl: ${car.config.brand} ${car.config.modelName} (${car.plateNumber})`,
    counterparty: 'TruckMarket.pl — Skup i Giełda Ciężarówek',
    category: 'car',
    amount: salePricePln,
    balanceAfter: nextBankBalance,
  };

  const sellRecord: PortalPurchaseRecord = {
    id: `sell-${car.id}-${Date.now()}`,
    offerId: car.id,
    portalKey: '__truckmarket__',
    portalName: 'TruckMarket.pl',
    carId: car.id,
    brand: car.config.brand,
    model: car.config.modelName,
    year: car.year,
    pricePln: salePricePln,
    date: save.currentDate,
    kind: 'sell',
  };

  const message = `Sprzedano ${car.config.brand} ${car.config.modelName} (${car.plateNumber}) na portalu TruckMarket.pl za ${formatPLN(salePricePln)}! Środki wpłynęły na Twoje konto mBank.`;

  return {
    nextSave: {
      ...save,
      balance: nextBalance,
      bankBalance: nextBankBalance,
      ownedCars: remainingCars,
      selectedCarId: nextSelectedCarId,
      automotivePortals: {
        ...state,
        purchaseHistory: [sellRecord, ...state.purchaseHistory].slice(0, 80),
      },
      transactions: [tx, ...save.transactions].slice(0, 100),
      events: [
        {
          id: `ev-truckmarket-sell-${Date.now()}`,
          date: save.currentDate,
          title: `Sprzedano pojazd na TruckMarket.pl (+${formatPLN(salePricePln)})`,
          description: message,
          tone: 'positive' as const,
          amount: salePricePln,
        },
        ...save.events,
      ].slice(0, 50),
    },
    message,
  };
}
