import {
  getExactAge,
  hydrateParentsVehicleSpec,
  PARENTS_VEHICLE_CATALOG_BY_WEALTH,
} from './catalog';
import {
  CITY_RESIDENTIAL_BUILDINGS,
  getHomeLayoutForBuildingId,
  PARENTS_HOME_ID,
  PARENTS_HOME_WORLD_LAYOUT,
  type HomeWorldLayout,
} from './liveWorld';
import { getPropertyById } from './realEstate';
import type {
  FamilyProfileState,
  FamilyPropertySpec,
  FamilyResidenceZone,
  FamilySiblingGender,
  FamilySiblingSpec,
  FamilyWealthTier,
  ParentBusinessSpec,
  ParentEmploymentStatus,
  ParentProfileSpec,
  ParentsVehicleSpec,
  ParentsWealthId,
  PropertyId,
  Rect,
  SaveGame,
} from './types';
import { WORLD_MOCKUP_BUILDINGS } from './worldRegionData';

// ============================================================================
// RANDOM FAMILY, RESIDENCE ACROSS WHOLE MAP, PARENTS' BUSINESSES & FLEET
// ============================================================================

export const PARENT_EMPLOYMENT_STATUS_LABELS: Record<ParentEmploymentStatus, string> = {
  company: 'Etat / Umowa o pracę',
  unemployed: 'Bezrobotny',
  casual: 'Prace dorywcze / Zlecenia',
  business_owner: 'Własna działalność / Firma',
};

export const FAMILY_WEALTH_TIER_META: Record<
  FamilyWealthTier,
  {
    label: string;
    shortLabel: string;
    description: string;
    legacyWealthId: ParentsWealthId;
    badgeClass: string;
    carCountRange: [number, number];
    savingsRange: [number, number];
    loanRange: [number, number];
  }
> = {
  biedna: {
    label: 'Biedna rodzina',
    shortLabel: 'Biedna',
    description: 'Skromne warunki domowe, ograniczone oszczędności i wysokie ryzyko napiętego budżetu.',
    legacyWealthId: 'niski',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    carCountRange: [0, 1],
    savingsRange: [400, 4500],
    loanRange: [0, 14000],
  },
  zadluzona: {
    label: 'Zadłużona rodzina',
    shortLabel: 'Zadłużona',
    description: 'Rodzina obciążona kredytami i ratami — wsparcie finansowe jest mocno ograniczone.',
    legacyWealthId: 'niski',
    badgeClass: 'bg-red-500/15 text-red-300 border-red-500/30',
    carCountRange: [0, 1],
    savingsRange: [150, 2800],
    loanRange: [28000, 145000],
  },
  przecietna: {
    label: 'Przeciętna rodzina',
    shortLabel: 'Przeciętna',
    description: 'Stabilna sytuacja klasy średniej — stałe dochody i realne szanse na drobne wsparcie.',
    legacyWealthId: 'sredni',
    badgeClass: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
    carCountRange: [1, 2],
    savingsRange: [14000, 62000],
    loanRange: [0, 42000],
  },
  dobra: {
    label: 'Dobra sytuacja finansowa',
    shortLabel: 'Dobra',
    description: 'Komfortowy budżet domowy, stabilne zarobki rodziców i zadbana flota rodzinna.',
    legacyWealthId: 'wysoki',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    carCountRange: [1, 2],
    savingsRange: [65000, 210000],
    loanRange: [0, 85000],
  },
  zamozna: {
    label: 'Zamożna rodzina',
    shortLabel: 'Zamożna',
    description: 'Wysoki standard życia, znaczne rezerwy finansowe i nowoczesne samochody pod domem.',
    legacyWealthId: 'bardzo_wysoki',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    carCountRange: [2, 3],
    savingsRange: [240000, 820000],
    loanRange: [0, 180000],
  },
  bardzo_bogata: {
    label: 'Bardzo bogata rodzina',
    shortLabel: 'Bardzo bogata',
    description: 'Majątek klasy premium, własne firmy rodzinne i luksusowe auta w garażu.',
    legacyWealthId: 'milionerzy',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    carCountRange: [2, 3],
    savingsRange: [950000, 4200000],
    loanRange: [0, 320000],
  },
};

export const FAMILY_RESIDENCE_ZONE_META: Record<
  FamilyResidenceZone,
  { label: string; shortLabel: string; description: string }
> = {
  centrum: {
    label: 'Centrum',
    shortLabel: 'Centrum',
    description: 'Śródmieście, kamienice i nowoczesne apartamentowce blisko urzędów i sklepów.',
  },
  miasto: {
    label: 'Miasto',
    shortLabel: 'Miasto',
    description: 'Miejskie osiedla mieszkaniowe i dzielnice z dobrym dojazdem komunikacją.',
  },
  przedmiescia: {
    label: 'Przedmieścia',
    shortLabel: 'Przedmieścia',
    description: 'Spokojne osiedla domów jednorodzinnych, szeregówek i willi na obrzeżu miasta.',
  },
  obrzeza: {
    label: 'Obrzeża',
    shortLabel: 'Obrzeża',
    description: 'Nadmorskie kurorty, okolice portowe oraz rozległe działki na skraju aglomeracji.',
  },
  wies: {
    label: 'Wieś',
    shortLabel: 'Wieś',
    description: 'Zabudowa wiejska, gospodarstwa rolne, podgórskie chaty i leśniczówki na terenie całego regionu.',
  },
};

interface ResidenceCandidate {
  buildingId: string;
  zone: FamilyResidenceZone;
  propertyTypeLabel: string;
  tiers: FamilyWealthTier[];
  areaRange: [number, number];
  roomsRange: [number, number];
  valueMult: number;
}

const RESIDENCE_CANDIDATES: ResidenceCandidate[] = [
  // CENTRUM
  {
    buildingId: 'res_torun_flat',
    zone: 'centrum',
    propertyTypeLabel: 'Mieszkanie w kamienicy przy Rynku',
    tiers: ['biedna', 'zadluzona', 'przecietna', 'dobra'],
    areaRange: [44, 78],
    roomsRange: [2, 3],
    valueMult: 1.0,
  },
  {
    buildingId: 'res_east_apartments',
    zone: 'centrum',
    propertyTypeLabel: 'Apartament w Śródmieściu',
    tiers: ['dobra', 'zamozna', 'bardzo_bogata'],
    areaRange: [74, 128],
    roomsRange: [3, 4],
    valueMult: 1.15,
  },
  {
    buildingId: 'res_katowice_apt',
    zone: 'centrum',
    propertyTypeLabel: 'Apartament biznesowy w wieżowcu',
    tiers: ['dobra', 'zamozna', 'bardzo_bogata'],
    areaRange: [82, 145],
    roomsRange: [3, 5],
    valueMult: 1.2,
  },
  {
    buildingId: 'res_park_apartments_se',
    zone: 'centrum',
    propertyTypeLabel: 'Dwupoziomowy penthouse w Centrum',
    tiers: ['zamozna', 'bardzo_bogata'],
    areaRange: [135, 220],
    roomsRange: [4, 6],
    valueMult: 1.35,
  },

  // MIASTO
  {
    buildingId: 'res_dirty_block_west',
    zone: 'miasto',
    propertyTypeLabel: 'Mieszkanie w starym bloku z wielkiej płyty',
    tiers: ['biedna', 'zadluzona'],
    areaRange: [36, 52],
    roomsRange: [2, 2],
    valueMult: 0.88,
  },
  {
    buildingId: 'res_hospital_block',
    zone: 'miasto',
    propertyTypeLabel: 'Mieszkanie 2-pokojowe w bloku PRL',
    tiers: ['biedna', 'zadluzona', 'przecietna'],
    areaRange: [42, 58],
    roomsRange: [2, 3],
    valueMult: 0.95,
  },
  {
    buildingId: 'res_sunny_block_mid',
    zone: 'miasto',
    propertyTypeLabel: 'Mieszkanie w odnowionym bloku',
    tiers: ['zadluzona', 'przecietna'],
    areaRange: [45, 64],
    roomsRange: [2, 3],
    valueMult: 1.0,
  },
  {
    buildingId: 'res_osiedlowa_block',
    zone: 'miasto',
    propertyTypeLabel: 'Mieszkanie rodzinne na osiedlu',
    tiers: ['przecietna', 'dobra'],
    areaRange: [56, 76],
    roomsRange: [3, 3],
    valueMult: 1.0,
  },
  {
    buildingId: 'res_modern_block_east',
    zone: 'miasto',
    propertyTypeLabel: 'Nowoczesne mieszkanie deweloperskie',
    tiers: ['przecietna', 'dobra', 'zamozna'],
    areaRange: [64, 96],
    roomsRange: [3, 4],
    valueMult: 1.1,
  },
  {
    buildingId: 'res_east_city_residence',
    zone: 'miasto',
    propertyTypeLabel: 'Apartament Skyline w Nowym Mieście',
    tiers: ['zamozna', 'bardzo_bogata'],
    areaRange: [115, 185],
    roomsRange: [4, 5],
    valueMult: 1.25,
  },

  // PRZEDMIEŚCIA
  {
    buildingId: PARENTS_HOME_ID,
    zone: 'przedmiescia',
    propertyTypeLabel: 'Dom rodzinny z ogrodem',
    tiers: ['zadluzona', 'przecietna', 'dobra'],
    areaRange: [110, 155],
    roomsRange: [4, 5],
    valueMult: 1.0,
  },
  {
    buildingId: 'res_townhouses',
    zone: 'przedmiescia',
    propertyTypeLabel: 'Dom w zabudowie szeregowej',
    tiers: ['zadluzona', 'przecietna', 'dobra'],
    areaRange: [95, 130],
    roomsRange: [4, 5],
    valueMult: 1.0,
  },
  {
    buildingId: 'res_suburb_house',
    zone: 'przedmiescia',
    propertyTypeLabel: 'Dom jednorodzinny na przedmieściach',
    tiers: ['przecietna', 'dobra', 'zamozna'],
    areaRange: [125, 175],
    roomsRange: [4, 6],
    valueMult: 1.05,
  },
  {
    buildingId: 'res_garden_house',
    zone: 'przedmiescia',
    propertyTypeLabel: 'Dom jednorodzinny z dużym ogrodem',
    tiers: ['dobra', 'zamozna'],
    areaRange: [155, 220],
    roomsRange: [5, 6],
    valueMult: 1.12,
  },
  {
    buildingId: 'res_modern_barn',
    zone: 'przedmiescia',
    propertyTypeLabel: 'Nowoczesny dom typu stodoła',
    tiers: ['dobra', 'zamozna', 'bardzo_bogata'],
    areaRange: [180, 260],
    roomsRange: [5, 7],
    valueMult: 1.2,
  },
  {
    buildingId: 'res_villa_pool',
    zone: 'przedmiescia',
    propertyTypeLabel: 'Willa z basenem na przedmieściach',
    tiers: ['zamozna', 'bardzo_bogata'],
    areaRange: [240, 360],
    roomsRange: [6, 8],
    valueMult: 1.25,
  },
  {
    buildingId: 'res_east_city_villa',
    zone: 'przedmiescia',
    propertyTypeLabel: 'Rezydencja willowa z ochroną',
    tiers: ['bardzo_bogata'],
    areaRange: [320, 480],
    roomsRange: [7, 10],
    valueMult: 1.35,
  },

  // OBRZEŻA
  {
    buildingId: 'res_industrial_loft',
    zone: 'obrzeza',
    propertyTypeLabel: 'Mieszkanie w starej zabudowie przy porcie',
    tiers: ['biedna', 'zadluzona', 'przecietna'],
    areaRange: [48, 86],
    roomsRange: [2, 3],
    valueMult: 0.96,
  },
  {
    buildingId: 'res_hel_house',
    zone: 'obrzeza',
    propertyTypeLabel: 'Dom rybacki na obrzeżach wybrzeża',
    tiers: ['biedna', 'zadluzona', 'przecietna', 'dobra'],
    areaRange: [88, 138],
    roomsRange: [3, 5],
    valueMult: 1.0,
  },
  {
    buildingId: 'res_marina_apartments',
    zone: 'obrzeza',
    propertyTypeLabel: 'Apartament na obrzeżu mariny',
    tiers: ['dobra', 'zamozna'],
    areaRange: [84, 132],
    roomsRange: [3, 4],
    valueMult: 1.15,
  },
  {
    buildingId: 'res_ustka_villa',
    zone: 'obrzeza',
    propertyTypeLabel: 'Willa nadmorska na skraju miasta',
    tiers: ['zamozna', 'bardzo_bogata'],
    areaRange: [210, 310],
    roomsRange: [5, 7],
    valueMult: 1.25,
  },
  {
    buildingId: 'res_golden_cliff',
    zone: 'obrzeza',
    propertyTypeLabel: 'Rezydencja na klifie',
    tiers: ['zamozna', 'bardzo_bogata'],
    areaRange: [290, 440],
    roomsRange: [6, 9],
    valueMult: 1.35,
  },
  {
    buildingId: 'res_royal_palace',
    zone: 'obrzeza',
    propertyTypeLabel: 'Posiadłość pałacowa z parkiem',
    tiers: ['bardzo_bogata'],
    areaRange: [480, 760],
    roomsRange: [9, 14],
    valueMult: 1.5,
  },

  // WIEŚ
  {
    buildingId: 'res_sosnowa_cottage',
    zone: 'wies',
    propertyTypeLabel: 'Dom pod lasem na wsi',
    tiers: ['biedna', 'zadluzona', 'przecietna', 'dobra'],
    areaRange: [72, 128],
    roomsRange: [3, 5],
    valueMult: 0.94,
  },
  {
    buildingId: 'res_zlotopolice_farm',
    zone: 'wies',
    propertyTypeLabel: 'Gospodarstwo i dom wiejski',
    tiers: ['biedna', 'zadluzona', 'przecietna', 'dobra', 'zamozna'],
    areaRange: [105, 195],
    roomsRange: [4, 6],
    valueMult: 1.02,
  },
  {
    buildingId: 'res_gryfow_cottage',
    zone: 'wies',
    propertyTypeLabel: 'Dom podgórski na obrzeżu wsi',
    tiers: ['biedna', 'zadluzona', 'przecietna', 'dobra'],
    areaRange: [86, 142],
    roomsRange: [3, 5],
    valueMult: 1.0,
  },
  {
    buildingId: 'res_zakopane_chalet',
    zone: 'wies',
    propertyTypeLabel: 'Okazała rezydencja góralska',
    tiers: ['dobra', 'zamozna', 'bardzo_bogata'],
    areaRange: [195, 340],
    roomsRange: [5, 8],
    valueMult: 1.3,
  },
];

const FATHER_FIRST_NAMES = [
  'Marek', 'Tomasz', 'Piotr', 'Andrzej', 'Krzysztof', 'Grzegorz', 'Dariusz', 'Paweł',
  'Jacek', 'Marcin', 'Rafał', 'Łukasz', 'Mariusz', 'Sławomir', 'Wojciech', 'Robert',
  'Artur', 'Zbigniew', 'Adam', 'Jarosław', 'Michał', 'Maciej', 'Mirosław', 'Sebastian',
];

const MOTHER_FIRST_NAMES = [
  'Anna', 'Agnieszka', 'Katarzyna', 'Małgorzata', 'Magdalena', 'Joanna', 'Monika', 'Beata',
  'Ewa', 'Dorota', 'Barbara', 'Iwona', 'Renata', 'Sylwia', 'Edyta', 'Justyna',
  'Karolina', 'Marta', 'Izabela', 'Aleksandra', 'Bożena', 'Elżbieta', 'Aneta', 'Natalia',
];

// [maleSurname, femaleSurname]
const FAMILY_SURNAMES: Array<[string, string]> = [
  ['Michalik', 'Michalik'],
  ['Kowalski', 'Kowalska'],
  ['Nowak', 'Nowak'],
  ['Wiśniewski', 'Wiśniewska'],
  ['Zieliński', 'Zielińska'],
  ['Kamiński', 'Kamińska'],
  ['Wójcik', 'Wójcik'],
  ['Szymański', 'Szymańska'],
  ['Dąbrowski', 'Dąbrowska'],
  ['Kozłowski', 'Kozłowska'],
  ['Jankowski', 'Jankowska'],
  ['Mazur', 'Mazur'],
  ['Kwiatkowski', 'Kwiatkowska'],
  ['Grabowski', 'Grabowska'],
  ['Pawłowski', 'Pawłowska'],
  ['Malinowski', 'Malinowska'],
  ['Nowakowski', 'Nowakowska'],
  ['Olszewski', 'Olszewska'],
  ['Rutkowski', 'Rutkowska'],
  ['Ostrowski', 'Ostrowska'],
  ['Tomaszewski', 'Tomaszewska'],
  ['Kaczmarek', 'Kaczmarek'],
  ['Dudek', 'Dudek'],
  ['Wróbel', 'Wróbel'],
];

const PROFESSIONS_BY_STATUS: Record<
  ParentEmploymentStatus,
  {
    low: string[];
    mid: string[];
    high: string[];
  }
> = {
  unemployed: {
    low: ['Bezrobotny (szuka pracy)', 'Bezrobotny (zarejestrowany w PUP)', 'Bezrobotny (opieka nad domem)'],
    mid: ['Bezrobotny (przerwa zawodowa)', 'Bezrobotny (szuka etatu)'],
    high: ['Przerwa zawodowa / urlop naukowy'],
  },
  casual: {
    low: [
      'Prace dorywcze na budowie',
      'Sprzątanie dorywcze',
      'Rozładunek i magazyn (dniówki)',
      'Pomoc kuchenna na zlecenie',
      'Prace sezonowe w ogrodnictwie',
    ],
    mid: [
      'Zlecenia remontowo-wykończeniowe',
      'Kierowca na zlecenie',
      'Korepetycje i tłumaczenia dorywcze',
      'Opieka i pomoc domowa',
    ],
    high: ['Niezależny konsultant projektowy', 'Zlecenia doradcze B2B'],
  },
  company: {
    low: [
      'Kasjer-sprzedawca w markecie',
      'Pracownik produkcji',
      'Magazynier',
      'Portier / pracownik ochrony',
      'Kierowca dostawczy',
    ],
    mid: [
      'Technik utrzymania ruchu',
      'Księgowa',
      'Specjalista ds. logistyki',
      'Nauczycielka szkoły średniej',
      'Mechanik w serwisie',
      'Przedstawiciel handlowy',
      'Pielęgniarka oddziałowa',
      'Administrator biura',
    ],
    high: [
      'Dyrektor działu operacyjnego',
      'Architekt główny',
      'Radca prawny w kancelarii',
      'Kierownik projektu IT',
      'Lekarz specjalista',
      'Dyrektor finansowy (CFO)',
    ],
  },
  business_owner: {
    low: ['Właściciel małego punktu usługowego', 'Właściciel warzywniaka'],
    mid: [
      'Właściciel warsztatu samochodowego',
      'Właściciel sklepu lokalnego',
      'Właścicielka salonu fryzjersko-kosmetycznego',
      'Właściciel firmy remontowej',
      'Właściciel małej firmy transportowej',
    ],
    high: [
      'Właściciel spółki spedycyjnej',
      'Właścicielka biura rachunkowo-finansowego',
      'Właściciel sieci lokali gastronomicznych',
      'Prezes i właściciel firmy budowlanej',
      'Właściciel obiektu hotelowego',
    ],
  },
};

export interface MockupBuildingMetadata {
  buildingId: string;
  cityLabel: string;
  address: string;
  district: string;
  rect: Rect;
  walkPoint: { x: number; y: number };
  roofHex: string;
  accentHex: string;
  allowedIndustries: ParentBusinessSpec['industry'][];
}

const CITY_INFO_BY_MOCKUP_CITY: Record<
  string,
  { cityLabel: string; districtPrefix: string; streetPool: string[] }
> = {
  torun: {
    cityLabel: 'Stary Toruń',
    districtPrefix: 'Stary Toruń · Śródmieście',
    streetPool: ['ul. Szeroka', 'ul. Kopernika', 'Rynek Staromiejski', 'ul. Żeglarska', 'ul. Piernikarska'],
  },
  katowice: {
    cityLabel: 'Katowice-Południe',
    districtPrefix: 'Katowice · Strefa Biznesowa',
    streetPool: ['al. Korfantego', 'ul. Chorzowska', 'al. Spodka', 'ul. Przemysłowa', 'ul. Roździeńskiego'],
  },
  zakopane: {
    cityLabel: 'Zakopane-Podhale',
    districtPrefix: 'Zakopane · Podhale',
    streetPool: ['ul. Krupówki', 'ul. Kościeliska', 'ul. Tetmajera', 'ul. Chałubińskiego'],
  },
  gryfow: {
    cityLabel: 'Gryfów-Zdrój',
    districtPrefix: 'Gryfów-Zdrój · Centrum',
    streetPool: ['ul. Zdrojowa', 'Rynek Zdrojowy', 'ul. Kolejowa'],
  },
  gdansk: {
    cityLabel: 'Gdańsk-Port',
    districtPrefix: 'Gdańsk · Strefa Portowa',
    streetPool: ['ul. Oliwska', 'ul. Portowa'],
  },
  ustka: {
    cityLabel: 'Ustka-Morska',
    districtPrefix: 'Ustka · Promenada Nadmorska',
    streetPool: ['ul. Marynarki Polskiej', 'al. Nadmorska'],
  },
};

const INDUSTRIES_BY_MOCKUP_KIND: Record<string, ParentBusinessSpec['industry'][]> = {
  tenement: ['handel', 'gastronomia', 'uslugi', 'finanse_biuro'],
  tower: ['finanse_biuro', 'uslugi', 'transport'],
  factory: ['motoryzacja', 'budownictwo', 'transport'],
  warehouse: ['transport', 'budownictwo', 'handel'],
  port_crane: ['transport', 'budownictwo'],
  chalet: ['hotelarstwo', 'gastronomia', 'handel'],
};

export const PARENT_BUSINESS_BUILDING_SLOTS: MockupBuildingMetadata[] = WORLD_MOCKUP_BUILDINGS.map(
  (mb, idx) => {
    const cityInfo = CITY_INFO_BY_MOCKUP_CITY[mb.city] ?? {
      cityLabel: 'Miasto',
      districtPrefix: 'Dzielnica Handlowa',
      streetPool: ['ul. Główna'],
    };
    const street = cityInfo.streetPool[idx % cityInfo.streetPool.length];
    const num = 4 + ((idx * 3) % 44);
    return {
      buildingId: mb.id,
      cityLabel: cityInfo.cityLabel,
      address: `${street} ${num}, ${cityInfo.cityLabel}`,
      district: cityInfo.districtPrefix,
      rect: { ...mb.rect },
      walkPoint: {
        x: Math.round(mb.rect.x + mb.rect.w / 2),
        y: Math.round(mb.rect.y + mb.rect.h + 24),
      },
      roofHex: mb.roofHex,
      accentHex: mb.accentHex,
      allowedIndustries: INDUSTRIES_BY_MOCKUP_KIND[mb.kind] ?? ['uslugi', 'handel'],
    };
  }
);

const INDUSTRY_TEMPLATES: Record<
  ParentBusinessSpec['industry'],
  {
    industryLabel: string;
    icon: string;
    namePatterns: Array<(surname: string, city: string) => string>;
  }
> = {
  gastronomia: {
    industryLabel: 'Gastronomia i restauracje',
    icon: '🍽️',
    namePatterns: [
      (s, c) => `Bistro „U ${s}a” · ${c}`,
      (s) => `Pizzeria & Kuchnia Domowa ${s}`,
      (_s, c) => `Karczma Smaku · ${c}`,
    ],
  },
  handel: {
    industryLabel: 'Handel detaliczny i hurt',
    icon: '🛍️',
    namePatterns: [
      (s) => `Delikatesy & Market ${s}`,
      (s, c) => `Centrum Handlowe ${s} (${c})`,
      (s) => `Hurtownia Wielobranżowa ${s}-Handel`,
    ],
  },
  transport: {
    industryLabel: 'Transport i spedycja',
    icon: '🚚',
    namePatterns: [
      (s) => `${s}-Trans Spedycja`,
      (s) => `EuroLogistyka ${s} Sp. z o.o.`,
      (s, c) => `Baza Transportowa ${s} · ${c}`,
    ],
  },
  uslugi: {
    industryLabel: 'Usługi specjalistyczne',
    icon: '🧰',
    namePatterns: [
      (s) => `Studio Usługowe ${s}`,
      (s, c) => `Centrum Serwisowe ${s} · ${c}`,
      (s) => `Pracownia Urody & Usług ${s}`,
    ],
  },
  motoryzacja: {
    industryLabel: 'Motoryzacja i serwis',
    icon: '🔧',
    namePatterns: [
      (s) => `Auto-Serwis & Diagnostyka ${s}`,
      (s) => `Warsztat Mechaniczny ${s}-Garage`,
      (s, c) => `Centrum Motoryzacyjne ${s} (${c})`,
    ],
  },
  finanse_biuro: {
    industryLabel: 'Finanse, prawo i księgowość',
    icon: '🏢',
    namePatterns: [
      (s) => `Kancelaria & Biuro Rachunkowe ${s}`,
      (s) => `${s} Capital Consulting`,
      (s, c) => `Centrum Doradztwa ${s} · ${c}`,
    ],
  },
  budownictwo: {
    industryLabel: 'Budownictwo i materiały',
    icon: '🏗️',
    namePatterns: [
      (s) => `Przedsiębiorstwo Budowlane ${s}-Bud`,
      (s) => `Skład Budowlany & Remonty ${s}`,
      (s, c) => `Inwest-Bud ${s} · ${c}`,
    ],
  },
  hotelarstwo: {
    industryLabel: 'Hotelarstwo i turystyka',
    icon: '🏨',
    namePatterns: [
      (s, c) => `Pensjonat „Willa ${s}” · ${c}`,
      (s, c) => `Apartamenty Wypoczynkowe ${s} (${c})`,
      (_s, c) => `Gościniec & Pokoje Gościnne · ${c}`,
    ],
  },
};

function makePrng(seedInput?: number | string): () => number {
  if (typeof seedInput === 'undefined') {
    return () => Math.random();
  }
  let h = 2166136261;
  const str = String(seedInput);
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = (h >>> 0) || 135792468;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function randBetween(rng: () => number, min: number, max: number): number {
  return Math.round(min + rng() * Math.max(0, max - min));
}

function pickOne<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.min(items.length - 1, Math.floor(rng() * items.length))];
}

function normalizeConditionLabel(pct: number): FamilyPropertySpec['conditionLabel'] {
  if (pct < 42) return 'do remontu';
  if (pct < 64) return 'przeciętny';
  if (pct < 82) return 'dobry';
  if (pct < 93) return 'bardzo dobry';
  return 'luksusowy';
}

function pickUniquePolishPlate(rng: () => number, usedPlates: Set<string>): string {
  const prefixes = ['WA', 'WT', 'SK', 'GD', 'KR', 'PO', 'KT', 'GA', 'NO', 'LU'];
  const chars = 'ACEFGHJKLMNPRSTUVWXY';
  for (let i = 0; i < 40; i++) {
    const p = pickOne(rng, prefixes);
    const d = String(randBetween(rng, 1000, 9999));
    const c1 = chars[Math.floor(rng() * chars.length)];
    const c2 = chars[Math.floor(rng() * chars.length)];
    const plate = `${p} ${d}${c1}${c2}`;
    if (!usedPlates.has(plate)) {
      usedPlates.add(plate);
      return plate;
    }
  }
  return `WA ${randBetween(rng, 10000, 99999)}`;
}

export function mapParentsWealthIdToFamilyTier(wealthId?: ParentsWealthId): FamilyWealthTier {
  switch (wealthId) {
    case 'zaden':
      return 'biedna';
    case 'niski':
      return 'zadluzona';
    case 'sredni':
      return 'przecietna';
    case 'wysoki':
      return 'dobra';
    case 'bardzo_wysoki':
      return 'zamozna';
    case 'milionerzy':
      return 'bardzo_bogata';
    default:
      return 'przecietna';
  }
}

export function rollFamilyWealthTier(rng: () => number): FamilyWealthTier {
  const r = rng();
  if (r < 0.14) return 'biedna';
  if (r < 0.28) return 'zadluzona';
  if (r < 0.56) return 'przecietna';
  if (r < 0.78) return 'dobra';
  if (r < 0.92) return 'zamozna';
  return 'bardzo_bogata';
}

export function rollFamilyResidenceZone(rng: () => number): FamilyResidenceZone {
  const zones: FamilyResidenceZone[] = ['centrum', 'miasto', 'przedmiescia', 'obrzeza', 'wies'];
  return pickOne(rng, zones);
}

function buildParentEmploymentForTier(
  rng: () => number,
  tier: FamilyWealthTier,
  role: 'mama' | 'tata'
): ParentEmploymentStatus {
  const r = rng();
  if (tier === 'biedna') {
    if (r < 0.34) return 'unemployed';
    if (r < 0.70) return 'casual';
    if (r < 0.95) return 'company';
    return 'business_owner';
  }
  if (tier === 'zadluzona') {
    if (r < 0.22) return 'unemployed';
    if (r < 0.50) return 'casual';
    if (r < 0.80) return 'company';
    return 'business_owner';
  }
  if (tier === 'przecietna') {
    if (r < 0.08) return 'unemployed';
    if (r < 0.22) return 'casual';
    if (r < 0.76) return 'company';
    return 'business_owner';
  }
  if (tier === 'dobra') {
    if (r < 0.05) return 'casual';
    if (r < 0.62) return 'company';
    return 'business_owner';
  }
  if (tier === 'zamozna') {
    if (r < (role === 'tata' ? 0.38 : 0.48)) return 'company';
    return 'business_owner';
  }
  // bardzo_bogata
  if (r < 0.30) return 'company';
  return 'business_owner';
}

function buildParentProfile(
  rng: () => number,
  role: 'mama' | 'tata',
  surnameMale: string,
  surnameFemale: string,
  tier: FamilyWealthTier,
  playerAge: number
): ParentProfileSpec {
  const firstName =
    role === 'tata' ? pickOne(rng, FATHER_FIRST_NAMES) : pickOne(rng, MOTHER_FIRST_NAMES);
  const lastName = role === 'tata' ? surnameMale : surnameFemale;
  const age = Math.max(36, Math.min(72, playerAge + randBetween(rng, 22, 33)));
  const employmentStatus = buildParentEmploymentForTier(rng, tier, role);

  const bracket: 'low' | 'mid' | 'high' =
    tier === 'biedna' || tier === 'zadluzona'
      ? 'low'
      : tier === 'przecietna' || tier === 'dobra'
        ? 'mid'
        : 'high';
  const profPool = PROFESSIONS_BY_STATUS[employmentStatus][bracket];
  const profession = pickOne(rng, profPool);

  let monthlySalaryPln = 0;
  if (employmentStatus === 'unemployed') {
    monthlySalaryPln = rng() < 0.35 ? randBetween(rng, 900, 1450) : 0;
  } else if (employmentStatus === 'casual') {
    monthlySalaryPln =
      bracket === 'low'
        ? randBetween(rng, 1900, 3200)
        : bracket === 'mid'
          ? randBetween(rng, 3200, 5600)
          : randBetween(rng, 6800, 12500);
  } else if (employmentStatus === 'company') {
    monthlySalaryPln =
      tier === 'biedna'
        ? randBetween(rng, 3300, 4400)
        : tier === 'zadluzona'
          ? randBetween(rng, 3800, 5800)
          : tier === 'przecietna'
            ? randBetween(rng, 5200, 8400)
            : tier === 'dobra'
              ? randBetween(rng, 8500, 15500)
              : tier === 'zamozna'
                ? randBetween(rng, 16000, 32000)
                : randBetween(rng, 28000, 68000);
  } else {
    // business_owner income computed around firm metrics too
    monthlySalaryPln =
      tier === 'biedna'
        ? randBetween(rng, 3400, 5200)
        : tier === 'zadluzona'
          ? randBetween(rng, 4200, 7500)
          : tier === 'przecietna'
            ? randBetween(rng, 6500, 11500)
            : tier === 'dobra'
              ? randBetween(rng, 12500, 24000)
              : tier === 'zamozna'
                ? randBetween(rng, 26000, 58000)
                : randBetween(rng, 62000, 185000);
  }

  const savingsBase =
    tier === 'biedna'
      ? randBetween(rng, 100, 2500)
      : tier === 'zadluzona'
        ? randBetween(rng, 50, 1800)
        : tier === 'przecietna'
          ? randBetween(rng, 6000, 34000)
          : tier === 'dobra'
            ? randBetween(rng, 28000, 115000)
            : tier === 'zamozna'
              ? randBetween(rng, 120000, 440000)
              : randBetween(rng, 450000, 2200000);

  const loanDebtPln =
    tier === 'zadluzona'
      ? randBetween(rng, 18000, 82000)
      : tier === 'biedna'
        ? (rng() < 0.45 ? randBetween(rng, 2500, 12000) : 0)
        : tier === 'przecietna'
          ? (rng() < 0.35 ? randBetween(rng, 5000, 26000) : 0)
          : rng() < 0.25
            ? randBetween(rng, 15000, 95000)
            : 0;

  const monthlyExpensesPln = Math.round(
    Math.max(
      1100,
      monthlySalaryPln * (tier === 'zadluzona' ? 0.88 : tier === 'biedna' ? 0.84 : 0.48) +
        loanDebtPln * 0.025
    )
  );

  // Schedule for availability checks when borrowing cars
  const shiftPresets =
    employmentStatus === 'unemployed'
      ? { start: 0, end: 0, days: [] as number[] }
      : employmentStatus === 'casual'
        ? { start: 8 * 60, end: 15 * 60, days: [1, 3, 5, 6] }
        : {
            start: role === 'tata' ? 7 * 60 + 30 : 8 * 60 + 30,
            end: role === 'tata' ? 16 * 60 + 30 : 17 * 60,
            days: [1, 2, 3, 4, 5],
          };

  const employerOrCompanyName =
    employmentStatus === 'unemployed'
      ? 'Brak zatrudnienia'
      : employmentStatus === 'casual'
        ? 'Zlecenia i prace dorywcze'
        : employmentStatus === 'business_owner'
          ? 'Własna działalność gospodarcza'
          : (tier === 'zamozna' || tier === 'bardzo_bogata' ? 'Korporacja / Spółka' : 'Przedsiębiorstwo lokalne');

  return {
    role,
    firstName,
    lastName,
    fullName: `${firstName} ${lastName}`,
    age,
    profession,
    occupation: profession,
    employmentStatus,
    employerName: employerOrCompanyName,
    employerOrCompanyName,
    monthlySalaryNet: monthlySalaryPln,
    monthlySalaryPln,
    savingsPln: savingsBase,
    loanDebtPln,
    monthlyExpensesPln,
    workStartMinutes: shiftPresets.start,
    workEndMinutes: shiftPresets.end,
    workDays: shiftPresets.days,
  };
}

const SIBLING_MALE_NAMES = [
  'Kacper', 'Mateusz', 'Szymon', 'Filip', 'Oskar', 'Jakub', 'Wiktor', 'Mikołaj', 'Patryk', 'Dawid', 'Nikodem', 'Hubert',
];

const SIBLING_FEMALE_NAMES = [
  'Julia', 'Wiktoria', 'Zuzanna', 'Oliwia', 'Natalia', 'Maja', 'Amelia', 'Hanna', 'Alicja', 'Martyna', 'Kinga', 'Laura',
];

function buildFamilySiblings(
  rng: () => number,
  surnameMale: string,
  surnameFemale: string,
  playerAge: number,
  playerName?: string
): FamilySiblingSpec[] {
  const roll = rng();
  const count = roll < 0.22 ? 0 : roll < 0.7 ? 1 : 2;
  if (count === 0) return [];

  const playerFirst = (playerName || '').trim().split(/\s+/)[0]?.toLowerCase() ?? '';
  const usedNames = new Set<string>([playerFirst]);
  const siblings: FamilySiblingSpec[] = [];

  for (let i = 0; i < count; i += 1) {
    const gender: FamilySiblingGender = rng() < 0.52 ? 'siostra' : 'brat';
    const namePool = (gender === 'siostra' ? SIBLING_FEMALE_NAMES : SIBLING_MALE_NAMES).filter(
      (n) => !usedNames.has(n.toLowerCase())
    );
    const firstName =
      namePool.length > 0
        ? pickOne(rng, namePool)
        : gender === 'siostra'
          ? 'Zosia'
          : 'Tomek';
    usedNames.add(firstName.toLowerCase());

    // Prefer an older driving sibling (18-25) when i === 0 & player is underage so ride-sharing is often unlocked
    let age: number;
    if (playerAge < 18 && i === 0 && rng() < 0.65) {
      age = Math.round(randBetween(rng, 18, 25));
    } else if (playerAge < 15) {
      age = rng() < 0.45 ? Math.round(randBetween(rng, 18, 24)) : Math.round(randBetween(rng, 6, 16));
    } else {
      const minA = Math.max(7, playerAge - 6);
      const maxA = Math.min(34, playerAge + 8);
      age = Math.round(randBetween(rng, minA, maxA));
    }
    if (age === playerAge) age = playerAge < 22 ? age + 2 : age - 2;

    const hasDrivingLicense = age >= 18 && rng() < 0.88;
    const occupation =
      age < 15
        ? gender === 'siostra'
          ? 'Uczennica szkoły podstawowej'
          : 'Uczeń szkoły podstawowej'
        : age <= 18
          ? gender === 'siostra'
            ? 'Licealistka / Technikum'
            : 'Uczeń szkoły średniej'
          : age <= 24
            ? gender === 'siostra'
              ? 'Studentka i praca dorywcza'
              : 'Student i praca dorywcza'
            : gender === 'siostra'
              ? 'Praca na etacie'
              : 'Kierowca / Praca na etacie';

    siblings.push({
      id: `sib_${i + 1}_${firstName.toLowerCase()}`,
      gender,
      relationLabel: gender === 'siostra' ? 'Siostra' : 'Brat',
      firstName,
      lastName: gender === 'siostra' ? surnameFemale : surnameMale,
      age,
      occupation,
      hasDrivingLicense,
      relationshipWarmth: Math.round(randBetween(rng, 52, 92)),
    });
  }

  return siblings;
}

function buildParentBusiness(
  rng: () => number,
  parent: ParentProfileSpec,
  surnameMale: string,
  tier: FamilyWealthTier,
  occupiedBuildingIds: Set<string>
): ParentBusinessSpec | null {
  if (parent.employmentStatus !== 'business_owner') return null;

  const available = PARENT_BUSINESS_BUILDING_SLOTS.filter(
    (b) => !occupiedBuildingIds.has(b.buildingId)
  );
  if (available.length === 0) return null;

  // Prefer building that fits parent's profession text if possible
  const profLower = parent.profession.toLowerCase();
  const preferredIndustry: ParentBusinessSpec['industry'] | null =
    profLower.includes('warsztat') || profLower.includes('moto')
      ? 'motoryzacja'
      : profLower.includes('sklep') || profLower.includes('warzywniak')
        ? 'handel'
        : profLower.includes('gastronom') || profLower.includes('restaur')
          ? 'gastronomia'
          : profLower.includes('spedyc') || profLower.includes('transport')
            ? 'transport'
            : profLower.includes('budow') || profLower.includes('remont')
              ? 'budownictwo'
              : profLower.includes('rachunk') || profLower.includes('finans')
                ? 'finanse_biuro'
                : profLower.includes('hotel')
                  ? 'hotelarstwo'
                  : null;

  const matchingPreferred = preferredIndustry
    ? available.filter((b) => b.allowedIndustries.includes(preferredIndustry))
    : [];
  const chosenSlot =
    matchingPreferred.length > 0 ? pickOne(rng, matchingPreferred) : pickOne(rng, available);

  occupiedBuildingIds.add(chosenSlot.buildingId);

  const industry: ParentBusinessSpec['industry'] =
    preferredIndustry && chosenSlot.allowedIndustries.includes(preferredIndustry)
      ? preferredIndustry
      : pickOne(rng, chosenSlot.allowedIndustries);

  const tmpl = INDUSTRY_TEMPLATES[industry];
  const nameFn = pickOne(rng, tmpl.namePatterns);
  const name = nameFn(surnameMale, chosenSlot.cityLabel);

  const ownerMonthlyIncomePln = Math.max(3800, parent.monthlySalaryPln ?? parent.monthlySalaryNet ?? 4500);
  const marginRatio = tier === 'bardzo_bogata' ? 0.24 : tier === 'zamozna' ? 0.22 : 0.18;
  const monthlyRevenuePln = Math.round(ownerMonthlyIncomePln / marginRatio);
  const monthlyCostsPln = Math.max(2500, monthlyRevenuePln - ownerMonthlyIncomePln);
  const employeesCount =
    tier === 'biedna' || tier === 'zadluzona'
      ? randBetween(rng, 1, 3)
      : tier === 'przecietna'
        ? randBetween(rng, 2, 6)
        : tier === 'dobra'
          ? randBetween(rng, 5, 14)
          : tier === 'zamozna'
            ? randBetween(rng, 12, 32)
            : randBetween(rng, 28, 85);

  return {
    id: `pbus_${parent.role}_${chosenSlot.buildingId}`,
    ownerRole: parent.role,
    ownerName: `${parent.firstName} ${parent.lastName}`,
    name,
    industry,
    industryLabel: tmpl.industryLabel,
    icon: tmpl.icon,
    buildingId: chosenSlot.buildingId,
    buildingLabel: chosenSlot.address,
    address: chosenSlot.address,
    district: chosenSlot.district,
    rect: { ...chosenSlot.rect },
    walkPoint: { ...chosenSlot.walkPoint },
    monthlyRevenuePln,
    monthlyCostsPln,
    ownerMonthlyIncomePln,
    employeesCount,
    roofHex: chosenSlot.roofHex,
    accentHex: chosenSlot.accentHex,
  };
}

function pickResidenceForZoneAndTier(
  rng: () => number,
  zone: FamilyResidenceZone,
  tier: FamilyWealthTier
): ResidenceCandidate {
  const zoneMatches = RESIDENCE_CANDIDATES.filter((c) => c.zone === zone);
  const exactMatches = zoneMatches.filter((c) => c.tiers.includes(tier));
  if (exactMatches.length > 0) return pickOne(rng, exactMatches);
  if (zoneMatches.length > 0) return pickOne(rng, zoneMatches);
  return RESIDENCE_CANDIDATES[0];
}

function buildFamilyProperty(
  rng: () => number,
  zone: FamilyResidenceZone,
  tier: FamilyWealthTier,
  fixedBuildingId?: string
): FamilyPropertySpec {
  const candidate =
    (fixedBuildingId
      ? RESIDENCE_CANDIDATES.find((c) => c.buildingId === fixedBuildingId)
      : undefined) ?? pickResidenceForZoneAndTier(rng, zone, tier);

  const layout =
    candidate.buildingId === PARENTS_HOME_ID
      ? PARENTS_HOME_WORLD_LAYOUT
      : getHomeLayoutForBuildingId(candidate.buildingId) ?? PARENTS_HOME_WORLD_LAYOUT;

  const propSpec = layout.propertyId ? getPropertyById(layout.propertyId) : null;
  const areaSqm = randBetween(rng, candidate.areaRange[0], candidate.areaRange[1]);
  const roomsCount = randBetween(rng, candidate.roomsRange[0], candidate.roomsRange[1]);

  const conditionPct =
    tier === 'biedna'
      ? randBetween(rng, 32, 62)
      : tier === 'zadluzona'
        ? randBetween(rng, 45, 76)
        : tier === 'przecietna'
          ? randBetween(rng, 68, 86)
          : tier === 'dobra'
            ? randBetween(rng, 78, 92)
            : tier === 'zamozna'
              ? randBetween(rng, 88, 97)
              : randBetween(rng, 94, 100);

  const baseValue = propSpec?.buyPrice ?? 520000;
  const tierFactor =
    tier === 'biedna'
      ? 0.78
      : tier === 'zadluzona'
        ? 0.9
        : tier === 'przecietna'
          ? 1.0
          : tier === 'dobra'
            ? 1.08
            : tier === 'zamozna'
              ? 1.18
              : 1.32;
  const marketValuePln = Math.round(
    (baseValue * candidate.valueMult * tierFactor * (0.94 + rng() * 0.14)) / 1000
  ) * 1000;

  const hasMortgage =
    tier === 'zadluzona'
      ? true
      : tier === 'przecietna' || tier === 'dobra'
        ? rng() < 0.45
        : tier === 'zamozna'
          ? rng() < 0.28
          : false;

  const mortgageRemainingPln = hasMortgage
    ? Math.round((marketValuePln * (tier === 'zadluzona' ? 0.68 : 0.35 + rng() * 0.2)) / 1000) * 1000
    : 0;
  const monthlyMortgagePln = hasMortgage ? Math.max(950, Math.round(mortgageRemainingPln * 0.0068)) : 0;
  const monthlyMaintenancePln = Math.max(
    480,
    Math.round(areaSqm * (tier === 'bardzo_bogata' ? 14 : tier === 'zamozna' ? 11 : 8.5))
  );

  return {
    buildingId: layout.buildingId,
    propertyTypeLabel: candidate.propertyTypeLabel,
    address: layout.address,
    district: layout.district,
    zone: candidate.zone,
    areaSqm,
    roomsCount,
    conditionLabel: normalizeConditionLabel(conditionPct),
    conditionPct,
    marketValuePln,
    hasMortgage,
    mortgageRemainingPln,
    monthlyMortgagePln,
    monthlyMaintenancePln,
  };
}

export function rollParentsFleetForTier(
  tier: FamilyWealthTier,
  rngInput?: () => number,
  forcedCount?: number
): ParentsVehicleSpec[] {
  const rng = rngInput ?? (() => Math.random());
  const meta = FAMILY_WEALTH_TIER_META[tier];
  const [minC, maxC] = meta.carCountRange;
  const targetCount =
    typeof forcedCount === 'number'
      ? Math.max(0, Math.min(3, forcedCount))
      : randBetween(rng, minC, maxC);

  if (targetCount <= 0) return [];

  const wealthPools: Record<FamilyWealthTier, ParentsWealthId[]> = {
    biedna: ['niski'],
    zadluzona: ['niski', 'sredni'],
    przecietna: ['sredni', 'niski'],
    dobra: ['wysoki', 'sredni'],
    zamozna: ['bardzo_wysoki', 'wysoki'],
    bardzo_bogata: ['milionerzy', 'bardzo_wysoki'],
  };

  const candidates: ParentsVehicleSpec[] = [];
  for (const wId of wealthPools[tier]) {
    candidates.push(...(PARENTS_VEHICLE_CATALOG_BY_WEALTH[wId] ?? []));
  }
  const usedIds = new Set<string>();
  const usedPlates = new Set<string>();
  const fleet: ParentsVehicleSpec[] = [];

  for (let i = 0; i < targetCount && candidates.length > 0; i++) {
    const unused = candidates.filter((c) => !usedIds.has(c.id));
    const pool = unused.length > 0 ? unused : candidates;
    const tmpl = pickOne(rng, pool);
    usedIds.add(tmpl.id);
    const uid = `parents_veh_${tmpl.id}_${i + 1}_${Math.floor(rng() * 8999 + 1000)}`;
    const plate = pickUniquePolishPlate(rng, usedPlates);
    const ownerRole: 'tata' | 'mama' = i === 0 ? 'tata' : i === 1 ? 'mama' : rng() < 0.5 ? 'tata' : 'mama';
    const hydrated = hydrateParentsVehicleSpec(
      {
        ...tmpl,
        vehicleId: uid,
        plateNumber: plate,
        primaryOwnerRole: ownerRole,
        mileageKm: Math.max(1200, Math.round((tmpl.mileageKm ?? 65000) * (0.85 + rng() * 0.35))),
        fuelPct: randBetween(rng, 58, 96),
        techPct: randBetween(rng, Math.max(76, (tmpl.techPct ?? 92) - 6), 100),
        vehicleStatus: 'active',
        isLoanedToPlayer: false,
      },
      meta.legacyWealthId
    );
    fleet.push(hydrated);
  }

  return fleet;
}

export interface GenerateFamilyProfileOptions {
  wealthTier?: FamilyWealthTier;
  legacyWealthId?: ParentsWealthId;
  zone?: FamilyResidenceZone;
  playerAge?: number;
  playerName?: string;
  seed?: number | string;
  occupiedBuildingIds?: string[];
  existingPrimaryVehicle?: ParentsVehicleSpec;
}

export function generateRandomFamilyProfile(
  options: GenerateFamilyProfileOptions = {}
): {
  familyProfile: FamilyProfileState;
  parentsVehicles: ParentsVehicleSpec[];
  primaryParentsVehicle: ParentsVehicleSpec;
} {
  const rng = makePrng(options.seed);
  const tier =
    options.wealthTier ??
    (options.legacyWealthId ? mapParentsWealthIdToFamilyTier(options.legacyWealthId) : rollFamilyWealthTier(rng));
  const zone = options.zone ?? rollFamilyResidenceZone(rng);
  const playerAge = typeof options.playerAge === 'number' && Number.isFinite(options.playerAge) ? options.playerAge : 14;

  // Try to align surname with player's surname if supplied, otherwise random Polish surname
  let surnamePair = pickOne(rng, FAMILY_SURNAMES);
  const playerParts = (options.playerName || '').trim().split(/\s+/);
  if (playerParts.length >= 2) {
    const rawLast = playerParts[playerParts.length - 1];
    const matched = FAMILY_SURNAMES.find(
      ([m, f]) => m.toLowerCase() === rawLast.toLowerCase() || f.toLowerCase() === rawLast.toLowerCase()
    );
    if (matched) {
      surnamePair = matched;
    } else if (rawLast.length >= 3) {
      const femaleForm = rawLast.endsWith('ski') || rawLast.endsWith('cki') || rawLast.endsWith('dzki')
        ? `${rawLast.slice(0, -1)}a`
        : rawLast;
      const maleForm = rawLast.endsWith('ska') || rawLast.endsWith('cka') || rawLast.endsWith('dzka')
        ? `${rawLast.slice(0, -1)}i`
        : rawLast;
      surnamePair = [maleForm, femaleForm];
    }
  }

  const tata = buildParentProfile(rng, 'tata', surnamePair[0], surnamePair[1], tier, playerAge);
  const mama = buildParentProfile(rng, 'mama', surnamePair[0], surnamePair[1], tier, playerAge);
  const siblings = buildFamilySiblings(rng, surnamePair[0], surnamePair[1], playerAge, options.playerName);

  const tierMeta = FAMILY_WEALTH_TIER_META[tier];
  const residence = buildFamilyProperty(rng, zone, tier);

  const occupiedBuildings = new Set<string>([
    residence.buildingId,
    ...(options.occupiedBuildingIds ?? []),
  ]);

  const businesses: ParentBusinessSpec[] = [];
  const dadBus = buildParentBusiness(rng, tata, surnamePair[0], tier, occupiedBuildings);
  if (dadBus) businesses.push(dadBus);
  const momBus = buildParentBusiness(rng, mama, surnamePair[0], tier, occupiedBuildings);
  if (momBus) businesses.push(momBus);

  const totalHouseholdIncomePln = (tata.monthlySalaryPln ?? 0) + (mama.monthlySalaryPln ?? 0);
  const householdSavingsPln =
    (tata.savingsPln ?? 0) +
    (mama.savingsPln ?? 0) +
    randBetween(rng, tierMeta.savingsRange[0], tierMeta.savingsRange[1]) * 0.25;
  const householdDebtPln =
    (tata.loanDebtPln ?? 0) + (mama.loanDebtPln ?? 0) + residence.mortgageRemainingPln;
  const totalMonthlyExpensesPln =
    (tata.monthlyExpensesPln ?? 0) +
    (mama.monthlyExpensesPln ?? 0) +
    residence.monthlyMortgagePln +
    (residence.monthlyMaintenancePln ?? 0);

  let parentsVehicles: ParentsVehicleSpec[] = [];
  if (options.existingPrimaryVehicle) {
    if (options.existingPrimaryVehicle.hasCar) {
      parentsVehicles = [hydrateParentsVehicleSpec(options.existingPrimaryVehicle, tierMeta.legacyWealthId)];
    }
  } else {
    parentsVehicles = rollParentsFleetForTier(tier, rng);
  }

  const primaryParentsVehicle: ParentsVehicleSpec =
    parentsVehicles[0] ??
    hydrateParentsVehicleSpec(PARENTS_VEHICLE_CATALOG_BY_WEALTH.zaden[0], tierMeta.legacyWealthId);

  const familyProfile: FamilyProfileState = {
    surname: surnamePair[0],
    wealthTier: tier,
    wealthTierLabel: tierMeta.label,
    mappedParentsWealth: tierMeta.legacyWealthId,
    legacyWealthId: tierMeta.legacyWealthId,
    residenceZone: residence.zone,
    householdSavingsPln: Math.round(householdSavingsPln),
    householdDebtPln: Math.round(householdDebtPln),
    totalMonthlyIncomePln: Math.round(totalHouseholdIncomePln),
    totalMonthlyExpensesPln: Math.round(totalMonthlyExpensesPln),
    familySavingsPln: Math.round(householdSavingsPln),
    familyDebtPln: Math.round(householdDebtPln),
    monthlyExpensesPln: Math.round(totalMonthlyExpensesPln),
    monthlyNetIncomePln: Math.round(totalHouseholdIncomePln),
    mother: mama,
    father: tata,
    mama,
    tata,
    siblings,
    residence,
    businesses,
  };

  return {
    familyProfile,
    parentsVehicles,
    primaryParentsVehicle,
  };
}

/**
 * Deterministically hydrates a valid FamilyProfileState for legacy saves that predate the random family system.
 * Never re-rolls an existing familyProfile!
 */
export function hydrateFamilyProfileForSave(save: Partial<SaveGame>): {
  familyProfile: FamilyProfileState;
  parentsVehicles: ParentsVehicleSpec[];
  primaryParentsVehicle: ParentsVehicleSpec;
} {
  const wealthId = save.startPreferences?.parentsWealth ?? 'sredni';
  const legacyExistingVehicles: ParentsVehicleSpec[] = Array.isArray(save.parentsVehicles)
    ? save.parentsVehicles.filter((v) => v && typeof v.id === 'string' && v.hasCar !== false).map((v) => hydrateParentsVehicleSpec(v, wealthId))
    : save.parentsVehicle && save.parentsVehicle.hasCar
      ? [hydrateParentsVehicleSpec(save.parentsVehicle, wealthId)]
      : [];

  if (
    save.familyProfile &&
    typeof save.familyProfile === 'object' &&
    save.familyProfile.mama &&
    save.familyProfile.tata &&
    save.familyProfile.residence
  ) {
    const fp = save.familyProfile;
    const safeTier: FamilyWealthTier = FAMILY_WEALTH_TIER_META[fp.wealthTier] ? fp.wealthTier : mapParentsWealthIdToFamilyTier(wealthId);
    const safeZone: FamilyResidenceZone = fp.residenceZone && FAMILY_RESIDENCE_ZONE_META[fp.residenceZone] ? fp.residenceZone : 'przedmiescia';
    // Deduplicate business buildingIds 1-to-1
    const usedBizBuildings = new Set<string>([fp.residence.buildingId]);
    const safeBusinesses: ParentBusinessSpec[] = [];
    if (Array.isArray(fp.businesses)) {
      for (const b of fp.businesses) {
        if (!b || typeof b.buildingId !== 'string' || usedBizBuildings.has(b.buildingId)) continue;
        if (!b.rect || b.rect.x < 0 || b.rect.y < 0 || b.rect.x + b.rect.w > 45000 || b.rect.y + b.rect.h > 45000) continue;
        usedBizBuildings.add(b.buildingId);
        safeBusinesses.push(b);
      }
    }
    const primary =
      legacyExistingVehicles[0] ??
      hydrateParentsVehicleSpec(PARENTS_VEHICLE_CATALOG_BY_WEALTH.zaden[0], wealthId);
    let siblings: FamilySiblingSpec[] = Array.isArray(fp.siblings) ? fp.siblings : [];
    if (!Array.isArray(fp.siblings)) {
      const playerAge =
        save.birthDate && save.currentDate ? getExactAge(save.birthDate, save.currentDate).years : 14;
      const sibRng = makePrng(`${save.pesel || fp.surname || save.playerName || 'sib'}_hydration`);
      siblings = buildFamilySiblings(
        sibRng,
        fp.tata?.lastName || fp.surname || 'Kowalski',
        fp.mama?.lastName || fp.surname || 'Kowalska',
        playerAge,
        save.playerName
      );
    }
    return {
      familyProfile: {
        ...fp,
        wealthTier: safeTier,
        residenceZone: safeZone,
        siblings,
        businesses: safeBusinesses,
      },
      parentsVehicles: legacyExistingVehicles,
      primaryParentsVehicle: primary,
    };
  }

  // Legacy save without familyProfile: deterministically synthesize from PESEL/playerName & PARENTS_HOME_ID
  const playerAge =
    save.birthDate && save.currentDate ? getExactAge(save.birthDate, save.currentDate).years : 17;
  const generated = generateRandomFamilyProfile({
    legacyWealthId: wealthId,
    zone: 'przedmiescia',
    playerAge,
    playerName: save.playerName,
    seed: save.pesel || save.playerName || 'legacy_family_seed',
    existingPrimaryVehicle: legacyExistingVehicles[0] ?? save.parentsVehicle,
  });

  // Preserve original ul. Słoneczna 12 residence on legacy saves so saved player positions never break
  const rng = makePrng(`${save.pesel || 'legacy'}_prop`);
  const legacyRes = buildFamilyProperty(rng, 'przedmiescia', generated.familyProfile.wealthTier, PARENTS_HOME_ID);

  return {
    familyProfile: {
      ...generated.familyProfile,
      residenceZone: 'przedmiescia',
      residence: legacyRes,
    },
    parentsVehicles: legacyExistingVehicles,
    primaryParentsVehicle:
      legacyExistingVehicles[0] ??
      hydrateParentsVehicleSpec(save.parentsVehicle ?? generated.primaryParentsVehicle, wealthId),
  };
}

export function getParentsHomeLayout(save?: Partial<SaveGame> | null): HomeWorldLayout {
  const bId = save?.familyProfile?.residence?.buildingId;
  if (bId && bId !== PARENTS_HOME_ID) {
    const layout = getHomeLayoutForBuildingId(bId);
    if (layout) {
      return {
        ...layout,
        isParentsHome: true,
        shortName: `🏡 Dom Rodziców (${save?.familyProfile?.residence?.zone ? FAMILY_RESIDENCE_ZONE_META[save.familyProfile.residence.zone].shortLabel : 'Rodzina'})`,
        name: `Dom Rodziców · ${save?.familyProfile?.residence?.address || layout.address}`,
      };
    }
  }
  return PARENTS_HOME_WORLD_LAYOUT;
}

export function getParentsHomeFormattedAddress(save?: Partial<SaveGame> | null): string {
  const res = save?.familyProfile?.residence;
  if (res?.address) {
    return `Dom rodzinny · ${res.address}`;
  }
  return `Dom rodzinny · ${PARENTS_HOME_WORLD_LAYOUT.address}`;
}

export function getParentsAvailableVehicles(save?: Partial<SaveGame> | null): ParentsVehicleSpec[] {
  if (Array.isArray(save?.parentsVehicles) && save.parentsVehicles.length > 0) {
    return save.parentsVehicles.filter((v) => v && v.hasCar);
  }
  if (save?.parentsVehicle?.hasCar) {
    return [save.parentsVehicle];
  }
  return [];
}

export function getParentsParkingSpotsForSave(save?: Partial<SaveGame> | null): Array<{
  vehicle: ParentsVehicleSpec;
  x: number;
  y: number;
  angle: number;
}> {
  const layout = getParentsHomeLayout(save);
  const vehicles = getParentsAvailableVehicles(save).filter(
    (v) => v.hasCar && !v.isLoanedToPlayer && v.vehicleStatus !== 'skradziony'
  );
  const baseSpot = layout.drivewaySpot;
  return vehicles.map((vehicle, index) => {
    const offsetX =
      layout.buildingId === PARENTS_HOME_ID
        ? 70 + index * 56
        : (index + 1) * 58;
    return {
      vehicle,
      x: baseSpot.x + offsetX,
      y: baseSpot.y,
      angle: baseSpot.angle,
    };
  });
}

export function getParentBusinessAtPoint(
  save: Partial<SaveGame> | null | undefined,
  x: number,
  y: number
): ParentBusinessSpec | null {
  const businesses = save?.familyProfile?.businesses;
  if (!Array.isArray(businesses)) return null;
  for (const b of businesses) {
    if (
      x >= b.rect.x &&
      x <= b.rect.x + b.rect.w &&
      y >= b.rect.y &&
      y <= b.rect.y + b.rect.h
    ) {
      return b;
    }
  }
  return null;
}

export function getParentBusinessByBuildingId(
  save: Partial<SaveGame> | null | undefined,
  buildingId: string
): ParentBusinessSpec | null {
  const businesses = save?.familyProfile?.businesses;
  if (!Array.isArray(businesses)) return null;
  return businesses.find((b) => b.buildingId === buildingId) ?? null;
}

export interface FamilyRideDriverOption {
  id: string;
  role: 'mama' | 'tata' | 'siostra' | 'brat';
  label: string;
  shortLabel: string;
  fullName: string;
  age: number;
  canDrive: boolean;
  unavailableReason?: string;
}

export function getAllFamilySiblings(save?: Partial<SaveGame> | null): FamilySiblingSpec[] {
  return Array.isArray(save?.familyProfile?.siblings) ? save!.familyProfile!.siblings! : [];
}

export function getEligibleFamilyRideDrivers(save?: Partial<SaveGame> | null): FamilyRideDriverOption[] {
  const fp = save?.familyProfile;
  if (!fp) return [];
  const noContact = save?.startPreferences?.familyRelation === 'brak_kontaktu';
  const drivers: FamilyRideDriverOption[] = [];

  if (fp.mama) {
    drivers.push({
      id: 'mama',
      role: 'mama',
      label: `👩 Mama (${fp.mama.firstName})`,
      shortLabel: `Mama (${fp.mama.firstName})`,
      fullName: fp.mama.fullName || `${fp.mama.firstName} ${fp.mama.lastName}`,
      age: fp.mama.age,
      canDrive: !noContact,
      unavailableReason: noContact ? 'Brak kontaktu z rodziną' : undefined,
    });
  }

  if (fp.tata) {
    drivers.push({
      id: 'tata',
      role: 'tata',
      label: `👨 Tata (${fp.tata.firstName})`,
      shortLabel: `Tata (${fp.tata.firstName})`,
      fullName: fp.tata.fullName || `${fp.tata.firstName} ${fp.tata.lastName}`,
      age: fp.tata.age,
      canDrive: !noContact,
      unavailableReason: noContact ? 'Brak kontaktu z rodziną' : undefined,
    });
  }

  const siblings = Array.isArray(fp.siblings) ? fp.siblings : [];
  for (const sib of siblings) {
    const canDrive = !noContact && sib.age >= 18 && sib.hasDrivingLicense;
    const unavailableReason = noContact
      ? 'Brak kontaktu z rodziną'
      : sib.age < 18
        ? `${sib.relationLabel} ma ${sib.age} lat — za młody(a) na prawo jazdy`
        : !sib.hasDrivingLicense
          ? `${sib.relationLabel} nie posiada prawa jazdy`
          : undefined;
    drivers.push({
      id: sib.id,
      role: sib.gender,
      label: `${sib.gender === 'siostra' ? '👧 Siostra' : '🧑 Brat'} (${sib.firstName}, ${sib.age} l.)`,
      shortLabel: `${sib.relationLabel} (${sib.firstName})`,
      fullName: `${sib.firstName} ${sib.lastName}`,
      age: sib.age,
      canDrive,
      unavailableReason,
    });
  }

  return drivers;
}
