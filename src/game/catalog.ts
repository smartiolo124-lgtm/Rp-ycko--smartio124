import {
  AtmMachineSpec,
  CharacterStartPreferences,
  EducationBackgroundId,
  EducationBackgroundOption,
  FamilyRelationId,
  FamilyRelationOption,
  FriendsRelationId,
  FriendsRelationOption,
  JobOffer,
  LoanProduct,
  MarketAsset,
  ParentsVehicleSpec,
  ParentsWealthId,
  ParentsWealthOption,
  StartingHappinessMood,
} from './types';

export const STARTING_DATE = '2026-09-01';
export const DEFAULT_BIRTH_DATE = '2012-09-01';
export const JUNIOR_INVEST_LIMIT = 2000;

export const ATM_CATALOG: AtmMachineSpec[] = [
  {
    id: 'bank',
    name: 'Bankomat Bankowy (Darmowy)',
    subtitle: 'Darmowy · Limit 5 000 zł/dzień',
    feeRate: 0,
    feeLabel: '0%',
    dailyLimit: 5000,
    description: 'Wypłata bez prowizji, niski limit dzienny',
  },
  {
    id: 'network',
    name: 'Bankomat Sieciowy (Mała prowizja)',
    subtitle: 'Prowizja 2,5% · Limit 15 000 zł/dzień',
    feeRate: 0.025,
    feeLabel: '2,5%',
    dailyLimit: 15000,
    description: 'Niska prowizja 2,5%, wyższy limit wypłaty',
  },
  {
    id: 'express',
    name: 'Bankomat Ekspresowy (Duża prowizja)',
    subtitle: 'Prowizja 8% · Limit 25 000 zł/dzień',
    feeRate: 0.08,
    feeLabel: '8%',
    dailyLimit: 25000,
    description: 'Wysoka prowizja 8%, maksymalny limit gotówki od ręki',
  },
];

export const ASSETS_IMAGES = {
  parentsAvatar: '/src/assets/images/avatar_parents_polish_1796319848981.jpg',
  playerAvatar: '/assets/aistudio/IMG_c148a0c3-2972-4ea1-87a0-41a772520b36_9d65f727.jpg',
  casinoBanner: '/src/assets/images/banner_casino_table_1796319851446.jpg',
};

export const DEFAULT_START_PREFERENCES: CharacterStartPreferences = {
  education: 'podstawowe',
  familyRelation: 'normalne',
  parentsWealth: 'sredni',
  friendsRelation: 'wspierajacy',
};

export const EDUCATION_BACKGROUND_OPTIONS: EducationBackgroundOption[] = [
  {
    id: 'podstawowe',
    label: 'Szkoła podstawowa',
    shortLabel: 'Podstawowe',
    subtitle: 'Bez szkoły średniej — szybkie wejście w życie na własną rękę, niższa wiedza startowa.',
    minAge: 17,
    knowledgeBase: 14,
    gradesBase: 3.2,
    bikBonus: -20,
    salaryBonusPct: 0,
    isSchoolInProgressAt17: false,
  },
  {
    id: 'zawodowa',
    label: 'Szkoła branżowa / Zawodówka',
    shortLabel: 'Zawodówka',
    subtitle: 'Konkretny fach w ręku, praktyczne podejście i szybszy start w pracach fizycznych i usługach.',
    minAge: 17,
    knowledgeBase: 22,
    gradesBase: 3.8,
    bikBonus: 0,
    salaryBonusPct: 4,
    isSchoolInProgressAt17: true,
  },
  {
    id: 'technikum',
    label: 'Technikum',
    shortLabel: 'Technikum',
    subtitle: 'Połączenie zawodu z maturą — solidna wiedza techniczna i dobry bonus do wypłat.',
    minAge: 17,
    knowledgeBase: 32,
    gradesBase: 4.3,
    bikBonus: 15,
    salaryBonusPct: 7,
    isSchoolInProgressAt17: true,
  },
  {
    id: 'liceum',
    label: 'Liceum ogólnokształcące',
    shortLabel: 'Liceum',
    subtitle: 'Klasyczna ścieżka z maturą, mocne podstawy ogólne i dobre zaplecze pod finanse.',
    minAge: 17,
    knowledgeBase: 34,
    gradesBase: 4.5,
    bikBonus: 15,
    salaryBonusPct: 6,
    isSchoolInProgressAt17: true,
  },
  {
    id: 'studia_lic',
    label: 'Studia wyższe (Licencjat / Inżynier)',
    shortLabel: 'Studia (Lic./Inż.)',
    subtitle: 'Ukończony pierwszy stopień studiów — wysoka wiedza, lepsze zarobki na etacie (+12%).',
    minAge: 21,
    knowledgeBase: 54,
    gradesBase: 4.7,
    bikBonus: 35,
    salaryBonusPct: 12,
    isSchoolInProgressAt17: false,
  },
  {
    id: 'studia_mgr',
    label: 'Studia magisterskie / MBA',
    shortLabel: 'Magister / MBA',
    subtitle: 'Najwyższe wykształcenie, ekspercka wiedza startowa, wysoki BIK i premia +20% do etatu.',
    minAge: 23,
    knowledgeBase: 68,
    gradesBase: 5.0,
    bikBonus: 55,
    salaryBonusPct: 20,
    isSchoolInProgressAt17: false,
  },
];

export const FAMILY_RELATION_OPTIONS: FamilyRelationOption[] = [
  {
    id: 'brak_kontaktu',
    label: 'Zerwane / Brak kontaktu',
    shortLabel: 'Brak kontaktu',
    subtitle: 'Nie utrzymujesz kontaktu z rodzicami — brak pożyczek rodzinnych i wsparcia, pełna samodzielność.',
    trustBase: 10,
    stressDelta: 14,
    happinessDelta: -10,
    allowanceMult: 0,
    loanLimitMult: 0,
    allowsParentSupport: false,
  },
  {
    id: 'toksyczne',
    label: 'Złe / Konfliktowe',
    shortLabel: 'Konfliktowe',
    subtitle: 'Ciągłe kłótnie i brak zaufania — wyższy stres, symboliczne wsparcie i trudne rozmowy.',
    trustBase: 26,
    stressDelta: 10,
    happinessDelta: -6,
    allowanceMult: 0,
    loanLimitMult: 0.3,
    allowsParentSupport: true,
  },
  {
    id: 'chlodne',
    label: 'Chłodne / Zdystansowane',
    shortLabel: 'Chłodne',
    subtitle: 'Poprawny, ale oficjalny kontakt bez większego ciepła i z ograniczonym wsparciem.',
    trustBase: 48,
    stressDelta: 4,
    happinessDelta: -2,
    allowanceMult: 0,
    loanLimitMult: 0.65,
    allowsParentSupport: true,
  },
  {
    id: 'normalne',
    label: 'Normalne / Stabilne',
    shortLabel: 'Normalne',
    subtitle: 'Zdrowy dom rodzinny, rozsądne zasady i standardowe wsparcie na starcie.',
    trustBase: 66,
    stressDelta: 0,
    happinessDelta: 2,
    allowanceMult: 0,
    loanLimitMult: 1.0,
    allowsParentSupport: true,
  },
  {
    id: 'bliskie',
    label: 'Bardzo dobre / Wspierające',
    shortLabel: 'Bardzo dobre',
    subtitle: 'Rodzice stoją za Tobą murem — wysokie zaufanie i większy limit pomocy rodzinnej.',
    trustBase: 82,
    stressDelta: -4,
    happinessDelta: 6,
    allowanceMult: 0,
    loanLimitMult: 1.35,
    allowsParentSupport: true,
  },
  {
    id: 'wzorowe',
    label: 'Wzorowe / Oddana rodzina',
    shortLabel: 'Wzorowe',
    subtitle: 'Pełne zaufanie i ogromne oparcie psychiczne — maksymalne wsparcie rodziców na starcie.',
    trustBase: 94,
    stressDelta: -8,
    happinessDelta: 10,
    allowanceMult: 0,
    loanLimitMult: 1.75,
    allowsParentSupport: true,
  },
];

export const PARENTS_WEALTH_OPTIONS: ParentsWealthOption[] = [
  {
    id: 'zaden',
    label: 'Żaden (bieda / długi)',
    shortLabel: 'Żaden',
    subtitle: 'Rodzice nie mają oszczędności — startujesz całkowicie od zera, bez wsparcia finansowego.',
    startingCashBase: 0,
    allowanceBase: 0,
    maxFamilyLoanBase: 0,
  },
  {
    id: 'niski',
    label: 'Niski',
    shortLabel: 'Niski',
    subtitle: 'Skromny budżet domowy — symboliczna kwota na start i niewielki limit pożyczek rodzinnych.',
    startingCashBase: 180,
    allowanceBase: 0,
    maxFamilyLoanBase: 250,
  },
  {
    id: 'sredni',
    label: 'Średni',
    shortLabel: 'Średni',
    subtitle: 'Polska klasa średnia — przyzwoite oszczędności na początek i umiarkowany limit pomocy.',
    startingCashBase: 600,
    allowanceBase: 0,
    maxFamilyLoanBase: 600,
  },
  {
    id: 'wysoki',
    label: 'Wysoki',
    shortLabel: 'Wysoki',
    subtitle: 'Zamożny dom — spory kapitał startowy i łatwiejsza pożyczka od rodziny.',
    startingCashBase: 3500,
    allowanceBase: 0,
    maxFamilyLoanBase: 2500,
  },
  {
    id: 'bardzo_wysoki',
    label: 'Bardzo wysoki',
    shortLabel: 'Bardzo wysoki',
    subtitle: 'Rodzina przedsiębiorców / elita — mocna poduszka finansowa na start i duże wsparcie.',
    startingCashBase: 18000,
    allowanceBase: 0,
    maxFamilyLoanBase: 10000,
  },
  {
    id: 'milionerzy',
    label: 'Milionerzy / Fortuna',
    shortLabel: 'Milionerzy',
    subtitle: 'Rodzina dysponuje wielkim majątkiem — ogromny kapitał startowy i luksusowe zaplecze.',
    startingCashBase: 85000,
    allowanceBase: 0,
    maxFamilyLoanBase: 35000,
  },
];

export const FRIENDS_RELATION_OPTIONS: FriendsRelationOption[] = [
  {
    id: 'brak',
    label: 'Brak znajomych',
    shortLabel: 'Brak znajomych',
    subtitle: 'Idziesz przez życie jako samotny wilk — zero dramatów, ale brak BLIK-a od znajomych i samotne wyjścia.',
    hangoutHappinessMult: 0.5,
    hangoutStressDelta: -2,
    blikAllowed: false,
    initialFollowers: 14,
    happinessDelta: -6,
  },
  {
    id: 'zazdrosni',
    label: 'Zazdrośni / Fałszywi',
    shortLabel: 'Zazdrośni',
    subtitle: 'Komentują z przekąsem Twoje sukcesy i fury, spotkania potrafią podnosić stres, niechętnie pożyczają.',
    hangoutHappinessMult: 0.55,
    hangoutStressDelta: 6,
    blikAllowed: true,
    initialFollowers: 52,
    happinessDelta: -4,
  },
  {
    id: 'obojetni',
    label: 'Luźni / Znajomi z widzenia',
    shortLabel: 'Luźni',
    subtitle: 'Zwykli znajomi ze szkoły lub osiedla — bez głębokich więzi, neutralny klimat na spotkaniach.',
    hangoutHappinessMult: 0.9,
    hangoutStressDelta: 0,
    blikAllowed: true,
    initialFollowers: 75,
    happinessDelta: 0,
  },
  {
    id: 'wspierajacy',
    label: 'Zgrana paczka / Lojalni',
    shortLabel: 'Lojalna paczka',
    subtitle: 'Zawsze możesz na nich liczyć — wyjścia mocniej podbijają szczęście i skutecznie zbijają stres.',
    hangoutHappinessMult: 1.25,
    hangoutStressDelta: -4,
    blikAllowed: true,
    initialFollowers: 135,
    happinessDelta: 5,
  },
  {
    id: 'pelni_podziwu',
    label: 'Pełni podziwu / Inspirujesz ich',
    shortLabel: 'Pełni podziwu',
    subtitle: 'Podziwiają Twoje ambicje i styl — ogromny hype na Instagramie, bonus szczęścia i wsparcie ekipy.',
    hangoutHappinessMult: 1.45,
    hangoutStressDelta: -6,
    blikAllowed: true,
    initialFollowers: 260,
    happinessDelta: 8,
  },
];

export function getEducationOption(id?: EducationBackgroundId): EducationBackgroundOption {
  return EDUCATION_BACKGROUND_OPTIONS.find((e) => e.id === id) ?? EDUCATION_BACKGROUND_OPTIONS[3];
}

export function getFamilyRelationOption(id?: FamilyRelationId): FamilyRelationOption {
  return FAMILY_RELATION_OPTIONS.find((f) => f.id === id) ?? FAMILY_RELATION_OPTIONS[3];
}

export function getParentsWealthOption(id?: ParentsWealthId): ParentsWealthOption {
  return PARENTS_WEALTH_OPTIONS.find((w) => w.id === id) ?? PARENTS_WEALTH_OPTIONS[2];
}

export function getFriendsRelationOption(id?: FriendsRelationId): FriendsRelationOption {
  return FRIENDS_RELATION_OPTIONS.find((f) => f.id === id) ?? FRIENDS_RELATION_OPTIONS[3];
}

export const PARENTS_VEHICLE_CATALOG_BY_WEALTH: Record<ParentsWealthId, ParentsVehicleSpec[]> = {
  zaden: [
    {
      id: 'parents_none',
      hasCar: false,
      brand: 'Brak',
      modelName: 'samochodu',
      year: 0,
      carClass: 'hatchback',
      paintHex: '#64748b',
      paintName: 'Brak',
      estimatedValuePln: 0,
      label: 'Brak samochodu (komunikacja i pieszo)',
      note: 'Rodzice nie posiadają własnego auta ze względu na trudną sytuację materialną.',
    },
  ],
  niski: [
    {
      id: 'parents_fabia_2004',
      hasCar: true,
      brand: 'Skoda',
      modelName: 'Fabia I 1.4',
      year: 2004,
      carClass: 'hatchback',
      paintHex: '#b91c1c',
      paintName: 'Wiśniowy',
      estimatedValuePln: 6800,
      label: 'Skoda Fabia I 1.4 (2004)',
      note: 'Skromne, oszczędne auto na dojazdy do pracy i zakupy.',
    },
    {
      id: 'parents_astra_2003',
      hasCar: true,
      brand: 'Opel',
      modelName: 'Astra G Classic',
      year: 2003,
      carClass: 'hatchback',
      paintHex: '#64748b',
      paintName: 'Srebrnoszary',
      estimatedValuePln: 6200,
      label: 'Opel Astra G Classic (2003)',
      note: 'Prosty, wysłużony hatchback utrzymywany niskim kosztem.',
    },
    {
      id: 'parents_punto_2005',
      hasCar: true,
      brand: 'Fiat',
      modelName: 'Punto II 1.2',
      year: 2005,
      carClass: 'hatchback',
      paintHex: '#2563eb',
      paintName: 'Niebieski',
      estimatedValuePln: 5900,
      label: 'Fiat Punto II 1.2 (2005)',
      note: 'Małe miejskie auto rodziców — bez wygód, ale zawsze dowiezie na miejsce.',
    },
    {
      id: 'parents_clio_2006',
      hasCar: true,
      brand: 'Renault',
      modelName: 'Clio II 1.2',
      year: 2006,
      carClass: 'hatchback',
      paintHex: '#475569',
      paintName: 'Grafitowy',
      estimatedValuePln: 7400,
      label: 'Renault Clio II 1.2 (2006)',
      note: 'Kompaktowe auto z podstawowym wyposażeniem na co dzień.',
    },
  ],
  sredni: [
    {
      id: 'parents_corolla_2018',
      hasCar: true,
      brand: 'Toyota',
      modelName: 'Corolla 1.6 Sedan',
      year: 2018,
      carClass: 'sedan',
      paintHex: '#e2e8f0',
      paintName: 'Perłowy Srebrny',
      estimatedValuePln: 58000,
      label: 'Toyota Corolla 1.6 Sedan (2018)',
      note: 'Niezawodny rodzinny sedan klasy średniej — zadbany i regularnie serwisowany.',
    },
    {
      id: 'parents_octavia_2017',
      hasCar: true,
      brand: 'Skoda',
      modelName: 'Octavia III 1.4 TSI',
      year: 2017,
      carClass: 'sedan',
      paintHex: '#0284c7',
      paintName: 'Błękitny Metalik',
      estimatedValuePln: 54000,
      label: 'Skoda Octavia III 1.4 TSI (2017)',
      note: 'Przestronne rodzinne auto na wyjazdy i codzienne obowiązki.',
    },
    {
      id: 'parents_golf_2017',
      hasCar: true,
      brand: 'Volkswagen',
      modelName: 'Golf VII Variant',
      year: 2017,
      carClass: 'hatchback',
      paintHex: '#334155',
      paintName: 'Stalowy Szary',
      estimatedValuePln: 52000,
      label: 'Volkswagen Golf VII Variant (2017)',
      note: 'Solidny niemiecki kompakt rodzinny z niskim spalaniem.',
    },
    {
      id: 'parents_sportage_2019',
      hasCar: true,
      brand: 'Kia',
      modelName: 'Sportage 1.6 T-GDI',
      year: 2019,
      carClass: 'suv',
      paintHex: '#475569',
      paintName: 'Antracytowy',
      estimatedValuePln: 69000,
      label: 'Kia Sportage 1.6 T-GDI (2019)',
      note: 'Wygodny rodzinny SUV klasy średniej.',
    },
  ],
  wysoki: [
    {
      id: 'parents_xc60_2022',
      hasCar: true,
      brand: 'Volvo',
      modelName: 'XC60 B5 AWD',
      year: 2022,
      carClass: 'suv',
      paintHex: '#0f172a',
      paintName: 'Czarny Onyx',
      estimatedValuePln: 175000,
      label: 'Volvo XC60 B5 AWD (2022)',
      note: 'Nowoczesny SUV klasy premium z wysokim pakietem bezpieczeństwa.',
    },
    {
      id: 'parents_bmw3_2022',
      hasCar: true,
      brand: 'BMW',
      modelName: 'Seria 3 320d xDrive',
      year: 2022,
      carClass: 'sedan',
      paintHex: '#1e3a8a',
      paintName: 'Granatowy Tanzanite',
      estimatedValuePln: 158000,
      label: 'BMW Seria 3 320d xDrive (2022)',
      note: 'Dynamiczna limuzyna biznesowa — rodzice dbają o wizerunek i komfort.',
    },
    {
      id: 'parents_a4_2021',
      hasCar: true,
      brand: 'Audi',
      modelName: 'A4 Avant 40 TFSI',
      year: 2021,
      carClass: 'sedan',
      paintHex: '#cbd5e1',
      paintName: 'Srebrny Floret',
      estimatedValuePln: 146000,
      label: 'Audi A4 Avant 40 TFSI (2021)',
      note: 'Zamożne auto rodzinne w pakiecie S-line.',
    },
    {
      id: 'parents_rav4_2023',
      hasCar: true,
      brand: 'Toyota',
      modelName: 'RAV4 Hybrid Executive',
      year: 2023,
      carClass: 'suv',
      paintHex: '#1e293b',
      paintName: 'Ciemnogranatowy',
      estimatedValuePln: 168000,
      label: 'Toyota RAV4 Hybrid Executive (2023)',
      note: 'Przestronny hybrydowy SUV w topowej wersji wyposażenia.',
    },
  ],
  bardzo_wysoki: [
    {
      id: 'parents_x5_2024',
      hasCar: true,
      brand: 'BMW',
      modelName: 'X5 xDrive40i M-Pakiet',
      year: 2024,
      carClass: 'suv',
      paintHex: '#09090b',
      paintName: 'Czarny Szafir',
      estimatedValuePln: 390000,
      label: 'BMW X5 xDrive40i M-Pakiet (2024)',
      note: 'Luksusowy SUV przedsiębiorców z pełnym wyposażeniem.',
    },
    {
      id: 'parents_eklasa_2024',
      hasCar: true,
      brand: 'Mercedes-Benz',
      modelName: 'Klasa E 450 4MATIC',
      year: 2024,
      carClass: 'sedan',
      paintHex: '#334155',
      paintName: 'Grafitowy Selenit',
      estimatedValuePln: 365000,
      label: 'Mercedes-Benz Klasa E 450 4MATIC (2024)',
      note: 'Prestiżowa limuzyna najwyższej klasy biznesowej.',
    },
    {
      id: 'parents_macan_2024',
      hasCar: true,
      brand: 'Porsche',
      modelName: 'Macan S',
      year: 2024,
      carClass: 'suv',
      paintHex: '#7f1d1d',
      paintName: 'Bordowy Carmine',
      estimatedValuePln: 410000,
      label: 'Porsche Macan S (2024)',
      note: 'Sportowy SUV klasy luksusowej — od razu przyciąga wzrok sąsiadów.',
    },
  ],
  milionerzy: [
    {
      id: 'parents_cayenne_2025',
      hasCar: true,
      brand: 'Porsche',
      modelName: 'Cayenne Turbo GT',
      year: 2025,
      carClass: 'suv',
      paintHex: '#09090b',
      paintName: 'Czarny Jet',
      estimatedValuePln: 890000,
      label: 'Porsche Cayenne Turbo GT (2025)',
      note: 'Flagowy, superszybki SUV z najdroższej półki.',
    },
    {
      id: 'parents_sklasa_2025',
      hasCar: true,
      brand: 'Mercedes-Benz',
      modelName: 'Klasa S 580 Maybach',
      year: 2025,
      carClass: 'sedan',
      paintHex: '#18181b',
      paintName: 'Obsydianowy Czarny',
      estimatedValuePln: 980000,
      label: 'Mercedes-Benz Klasa S 580 Maybach (2025)',
      note: 'Limuzyna miliarderów zapewniająca pełen komfort i prestiż.',
    },
    {
      id: 'parents_cullinan_2025',
      hasCar: true,
      brand: 'Rolls-Royce',
      modelName: 'Cullinan Black Badge',
      year: 2025,
      carClass: 'boxy_suv',
      paintHex: '#1e1b4b',
      paintName: 'Nocny Granat',
      estimatedValuePln: 1750000,
      label: 'Rolls-Royce Cullinan Black Badge (2025)',
      note: 'Absolutny szczyt luksusu motoryzacyjnego pod domem rodzinnym.',
    },
  ],
};

export function pickRandomParentsVehicle(wealthId: ParentsWealthId): ParentsVehicleSpec {
  const pool = PARENTS_VEHICLE_CATALOG_BY_WEALTH[wealthId] ?? PARENTS_VEHICLE_CATALOG_BY_WEALTH.sredni;
  return { ...pool[Math.floor(Math.random() * pool.length)] };
}

export function getDefaultParentsVehicleForWealth(wealthId: ParentsWealthId): ParentsVehicleSpec {
  const pool = PARENTS_VEHICLE_CATALOG_BY_WEALTH[wealthId] ?? PARENTS_VEHICLE_CATALOG_BY_WEALTH.sredni;
  return { ...pool[0] };
}

const CONCRETE_STARTING_MOOD_POOL: Exclude<StartingHappinessMood, 'random'>[] = [
  'depressive',
  'sad',
  'moderate',
  'neutral',
  'improved',
  'smiling',
];

export function randomizeStartProfileSetup(): {
  familyRelation: FamilyRelationId;
  parentsWealth: ParentsWealthId;
  parentsVehicle: ParentsVehicleSpec;
  friendsRelation: FriendsRelationId;
  startingMood: Exclude<StartingHappinessMood, 'random'>;
  preferences: CharacterStartPreferences;
} {
  const fam = FAMILY_RELATION_OPTIONS[Math.floor(Math.random() * FAMILY_RELATION_OPTIONS.length)];
  const wealth = PARENTS_WEALTH_OPTIONS[Math.floor(Math.random() * PARENTS_WEALTH_OPTIONS.length)];
  const friends = FRIENDS_RELATION_OPTIONS[Math.floor(Math.random() * FRIENDS_RELATION_OPTIONS.length)];
  const parentsVehicle = pickRandomParentsVehicle(wealth.id);
  const startingMood =
    CONCRETE_STARTING_MOOD_POOL[Math.floor(Math.random() * CONCRETE_STARTING_MOOD_POOL.length)];

  return {
    familyRelation: fam.id,
    parentsWealth: wealth.id,
    parentsVehicle,
    friendsRelation: friends.id,
    startingMood,
    preferences: {
      education: 'podstawowe',
      familyRelation: fam.id,
      parentsWealth: wealth.id,
      friendsRelation: friends.id,
      parentsVehicle,
    },
  };
}

export function computeStartingPreview(
  startingAge: number,
  prefs: CharacterStartPreferences
): {
  safeAge: number;
  startingCash: number;
  baseAllowance: number;
  startingKnowledge: number;
  startingTrust: number;
  startingGrades: number;
  startingStress: number;
  startingCreditScore: number;
  maxFamilyLoan: number;
  inSchool: boolean;
  schoolYear: number;
  graduatedHighSchool: boolean;
} {
  const safeAge = Math.max(14, Math.min(45, Math.round(startingAge || 14)));
  const edu = getEducationOption(prefs.education);
  const fam = getFamilyRelationOption(prefs.familyRelation);
  const wealth = getParentsWealthOption(prefs.parentsWealth);

  const isTeenPost8th = safeAge <= 14;
  const inSchool = isTeenPost8th ? false : safeAge <= 18 && edu.isSchoolInProgressAt17;
  const schoolYear = isTeenPost8th ? 0 : safeAge === 17 ? 3 : 4;
  const graduatedHighSchool =
    !isTeenPost8th &&
    (edu.id === 'studia_lic' ||
      edu.id === 'studia_mgr' ||
      ((edu.id === 'liceum' || edu.id === 'technikum') && safeAge >= 19));

  // Starting cash: parents wealth contribution scaled by family relationship + personal savings accumulated by age
  const parentCashMult = fam.allowsParentSupport
    ? fam.id === 'toksyczne'
      ? 0.25
      : fam.id === 'chlodne'
        ? 0.55
        : fam.id === 'normalne'
          ? 1.0
          : fam.id === 'bliskie'
            ? 1.25
            : 1.5
    : 0;

  const ownAgeSavings =
    safeAge <= 14
      ? 80
      : safeAge <= 17
        ? 120
        : safeAge === 18
          ? 450
          : Math.round((safeAge - 18) * (edu.id === 'studia_mgr' ? 1200 : edu.id === 'studia_lic' ? 950 : 650));

  const teenWealthScale = isTeenPost8th ? 0.5 : 1.0;
  const parentGiftCash = Math.round(wealth.startingCashBase * parentCashMult * teenWealthScale);
  const startingCash =
    wealth.id === 'zaden' && !fam.allowsParentSupport
      ? Math.max(0, safeAge >= 19 ? Math.round(ownAgeSavings * 0.4) : 0)
      : Math.max(0, parentGiftCash + (wealth.id === 'zaden' ? Math.round(ownAgeSavings * 0.35) : ownAgeSavings));

  const baseAllowance = 0;

  const ageKnowledgeBonus = isTeenPost8th ? 4 : Math.min(24, Math.max(0, safeAge - 17) * 2);
  const startingKnowledge = Math.max(
    8,
    Math.min(92, (isTeenPost8th ? 16 : edu.knowledgeBase) + ageKnowledgeBonus)
  );
  const startingTrust = Math.max(5, Math.min(100, fam.trustBase));
  const startingGrades = isTeenPost8th ? 4.0 : edu.gradesBase;
  const startingStress = Math.max(6, Math.min(60, 14 + fam.stressDelta));
  const startingCreditScore = Math.max(
    520,
    Math.min(780, 620 + (isTeenPost8th ? 0 : edu.bikBonus) + (safeAge >= 25 ? 20 : 0))
  );

  const maxFamilyLoan =
    !fam.allowsParentSupport || wealth.maxFamilyLoanBase <= 0
      ? 0
      : Math.max(50, Math.round(wealth.maxFamilyLoanBase * fam.loanLimitMult * (0.4 + startingTrust / 140)));

  return {
    safeAge,
    startingCash,
    baseAllowance,
    startingKnowledge,
    startingTrust,
    startingGrades,
    startingStress,
    startingCreditScore,
    maxFamilyLoan,
    inSchool,
    schoolYear,
    graduatedHighSchool,
  };
}

const RANDOM_MALE_FIRST_NAMES = [
  'Jakub', 'Szymon', 'Filip', 'Mikołaj', 'Wojciech', 'Adam', 'Mateusz', 'Bartosz',
  'Michał', 'Krzysztof', 'Dawid', 'Dominik', 'Patryk', 'Oskar', 'Igor', 'Nikodem',
  'Tymon', 'Marcel', 'Wiktor', 'Jan', 'Tomasz', 'Maciej', 'Hubert', 'Kamil',
  'Sebastian', 'Adrian', 'Daniel', 'Piotr', 'Łukasz', 'Antoni', 'Leon', 'Franciszek',
];

const RANDOM_FEMALE_FIRST_NAMES = [
  'Zuzanna', 'Julia', 'Maja', 'Hanna', 'Oliwia', 'Zofia', 'Lena', 'Amelia',
  'Wiktoria', 'Alicja', 'Natalia', 'Karolina', 'Aleksandra', 'Emilia', 'Laura', 'Pola',
  'Nadia', 'Klaudia', 'Weronika', 'Martyna', 'Kinga', 'Patrycja', 'Gabriela', 'Paulina',
  'Dominika', 'Milena', 'Iga', 'Antonina', 'Helena', 'Klarysa', 'Katarzyna', 'Anna',
];

// [maleForm, femaleForm]
const RANDOM_POLISH_SURNAMES: Array<[string, string]> = [
  ['Nowak', 'Nowak'],
  ['Kowalski', 'Kowalska'],
  ['Wiśniewski', 'Wiśniewska'],
  ['Wójcik', 'Wójcik'],
  ['Kowalczyk', 'Kowalczyk'],
  ['Kamiński', 'Kamińska'],
  ['Lewandowski', 'Lewandowska'],
  ['Zieliński', 'Zielińska'],
  ['Szymański', 'Szymańska'],
  ['Woźniak', 'Woźniak'],
  ['Dąbrowski', 'Dąbrowska'],
  ['Kozłowski', 'Kozłowska'],
  ['Jankowski', 'Jankowska'],
  ['Mazur', 'Mazur'],
  ['Kwiatkowski', 'Kwiatkowska'],
  ['Krawczyk', 'Krawczyk'],
  ['Kaczmarek', 'Kaczmarek'],
  ['Piotrowski', 'Piotrowska'],
  ['Grabowski', 'Grabowska'],
  ['Zając', 'Zając'],
  ['Pawłowski', 'Pawłowska'],
  ['Król', 'Król'],
  ['Wieczorek', 'Wieczorek'],
  ['Jabłoński', 'Jabłońska'],
  ['Wróbel', 'Wróbel'],
  ['Nowakowski', 'Nowakowska'],
  ['Majewski', 'Majewska'],
  ['Olszewski', 'Olszewska'],
  ['Stępień', 'Stępień'],
  ['Malinowski', 'Malinowska'],
  ['Jaworski', 'Jaworska'],
  ['Adamczyk', 'Adamczyk'],
  ['Dudek', 'Dudek'],
  ['Nowicki', 'Nowicka'],
  ['Pawlak', 'Pawlak'],
  ['Górski', 'Górska'],
  ['Witkowski', 'Witkowska'],
  ['Walczak', 'Walczak'],
  ['Sikora', 'Sikora'],
  ['Baran', 'Baran'],
  ['Rutkowski', 'Rutkowska'],
  ['Szewczyk', 'Szewczyk'],
  ['Ostrowski', 'Ostrowska'],
  ['Tomaszewski', 'Tomaszewska'],
];

export function generateRandomPolishName(): { firstName: string; lastName: string } {
  const isFemale = Math.random() < 0.45;
  const firstPool = isFemale ? RANDOM_FEMALE_FIRST_NAMES : RANDOM_MALE_FIRST_NAMES;
  const firstName = firstPool[Math.floor(Math.random() * firstPool.length)];
  const surnamePair = RANDOM_POLISH_SURNAMES[Math.floor(Math.random() * RANDOM_POLISH_SURNAMES.length)];
  const lastName = isFemale ? surnamePair[1] : surnamePair[0];
  return { firstName, lastName };
}

export const JOBS_CATALOG: JobOffer[] = [
  {
    id: 'flyers',
    title: 'Roznoszenie ulotek i plakatów',
    employer: 'Lokalna Agencja Promo',
    category: 'dorywcza',
    minAge: 15,
    minKnowledge: 0,
    grossMonthly: 720,
    energyCost: 22,
    stressGain: 10,
    knowledgeGain: 1,
    shiftStartMinutes: 15 * 60, // 15:00
    shiftHours: 4, // 15:00–19:00
    workDays: [1, 2, 3, 4, 5],
    workDaysLabel: 'Pn–Pt',
    description: 'Prosta praca na zlecenie do ręki. Niskie stawki w gotówce, brak wymogu niekaralności.',
  },
  {
    id: 'car_wash',
    title: 'Myjnia samochodowa',
    employer: 'AutoBłysk Ręczna',
    category: 'dorywcza',
    minAge: 16,
    minKnowledge: 0,
    grossMonthly: 1120,
    energyCost: 26,
    stressGain: 12,
    knowledgeGain: 1,
    shiftStartMinutes: 14 * 60, // 14:00
    shiftHours: 5, // 14:00–19:00
    workDays: [1, 2, 3, 4, 5, 6],
    workDaysLabel: 'Pn–Sob',
    description: 'Mycie aut, odkurzanie i detailing podstawowy. Wypłata gotówką do portfela bez sprawdzania KRK.',
  },
  {
    id: 'cafe_helper',
    title: 'Pomoc w kawiarni (weekendy)',
    employer: 'Kawiarnia Poranna',
    category: 'dorywcza',
    minAge: 16,
    minKnowledge: 20,
    grossMonthly: 1280,
    energyCost: 25,
    stressGain: 13,
    knowledgeGain: 2,
    shiftStartMinutes: 9 * 60, // 09:00
    shiftHours: 6, // 09:00–15:00
    workDays: [0, 6],
    workDaysLabel: 'Sob–Nd',
    description: 'Obsługa stolików i zaplecza w weekendy. Dniówka i napiwki wypłacane do ręki w gotówce.',
  },
  {
    id: 'tutor',
    title: 'Korepetytor szkolny',
    employer: 'Działalność nierejestrowana',
    category: 'dorywcza',
    minAge: 15,
    minKnowledge: 45,
    grossMonthly: 1600,
    energyCost: 18,
    stressGain: 12,
    knowledgeGain: 4,
    shiftStartMinutes: 16 * 60, // 16:00
    shiftHours: 3, // 16:00–19:00
    workDays: [1, 2, 3, 4, 5],
    workDaysLabel: 'Pn–Pt',
    description: 'Udzielanie korepetycji z matematyki i angielskiego. Rozliczenie gotówkowe bezpośrednio po lekcjach.',
  },
  {
    id: 'warehouse_casual',
    title: 'Magazyn i rozładunek',
    employer: 'Hala Logistyczna (dniówki)',
    category: 'dorywcza',
    minAge: 17,
    minKnowledge: 5,
    grossMonthly: 1720,
    energyCost: 30,
    stressGain: 15,
    knowledgeGain: 1,
    shiftStartMinutes: 6 * 60, // 06:00
    shiftHours: 8, // 06:00–14:00
    workDays: [1, 2, 3, 4, 5, 6],
    workDaysLabel: 'Pn–Sob',
    description: 'Rozładunek palet, sortowanie paczek i prace fizyczne. Płatne gotówką bez zaświadczenia o niekaralności.',
  },
  {
    id: 'construction_helper',
    title: 'Praca pomocnicza na budowie',
    employer: 'Brygada Remont-Bud',
    category: 'dorywcza',
    minAge: 17,
    minKnowledge: 10,
    grossMonthly: 2150,
    energyCost: 34,
    stressGain: 16,
    knowledgeGain: 2,
    shiftStartMinutes: 7 * 60, // 07:00
    shiftHours: 10, // 07:00–17:00
    workDays: [1, 2, 3, 4, 5],
    workDaysLabel: 'Pn–Pt',
    description: 'Prace porządkowe i pomoc przy remontach. Wypłata do ręki w gotówce — dostępne także po wyroku.',
  },
  {
    id: 'freelance_media',
    title: 'Freelancer — montaż i grafika',
    employer: 'Zlecenia lokalne i online',
    category: 'dorywcza',
    minAge: 16,
    minKnowledge: 62,
    grossMonthly: 2350,
    energyCost: 24,
    stressGain: 16,
    knowledgeGain: 5,
    shiftStartMinutes: 17 * 60, // 17:00
    shiftHours: 5, // 17:00–22:00
    workDays: [1, 2, 3, 4, 5],
    workDaysLabel: 'Pn–Pt',
    description: 'Tworzenie krótkich filmów i miniatur na zlecenie. Szybkie rozliczenie dorywcze do portfela.',
  },
  {
    id: 'shop_clerk',
    title: 'Sprzedawca',
    employer: 'Market Centrum S.A.',
    category: 'etat',
    minAge: 18,
    minKnowledge: 5,
    grossMonthly: 4100,
    energyCost: 26,
    stressGain: 14,
    knowledgeGain: 1,
    shiftStartMinutes: 7 * 60, // 07:00
    shiftHours: 8, // 07:00–15:00
    workDays: [1, 2, 3, 4, 5, 6],
    workDaysLabel: 'Pn–Sob',
    description: 'Stabilna praca na pełny etat w sklepie stacjonarnym. Wymaga czystej kartoteki KRK w mObywatelu.',
  },
  {
    id: 'company_driver',
    title: 'Kierowca firmowy',
    employer: 'ExpressKurier Flota Sp. z o.o.',
    category: 'etat',
    minAge: 18,
    minKnowledge: 12,
    grossMonthly: 4650,
    energyCost: 28,
    stressGain: 17,
    knowledgeGain: 2,
    shiftStartMinutes: 6 * 60, // 06:00
    shiftHours: 9, // 06:00–15:00
    workDays: [1, 2, 3, 4, 5],
    workDaysLabel: 'Pn–Pt',
    description: 'Rozwóz towarów autem służbowym na etacie. Wymagane zaświadczenie o niekaralności z KRK.',
  },
  {
    id: 'logistics',
    title: 'Specjalista ds. Logistyki',
    employer: 'PolTrans Sp. z o.o.',
    category: 'etat',
    minAge: 18,
    minKnowledge: 22,
    grossMonthly: 5100,
    energyCost: 28,
    stressGain: 16,
    knowledgeGain: 2,
    shiftStartMinutes: 8 * 60, // 08:00
    shiftHours: 8, // 08:00–16:00
    workDays: [1, 2, 3, 4, 5],
    workDaysLabel: 'Pn–Pt',
    description: 'Pełny etat przy koordynacji transportu i floty. Pewna pensja przelewem na konto i umowa o pracę.',
  },
  {
    id: 'customer_ops',
    title: 'Pracownik biurowy / Specjalista',
    employer: 'Nordic FinOps',
    category: 'etat',
    minAge: 18,
    minKnowledge: 42,
    grossMonthly: 5600,
    energyCost: 24,
    stressGain: 15,
    knowledgeGain: 3,
    shiftStartMinutes: 9 * 60, // 09:00
    shiftHours: 8, // 09:00–17:00
    workDays: [1, 2, 3, 4, 5],
    workDaysLabel: 'Pn–Pt',
    description: 'Praca biurowa na umowę o pracę z jasną ścieżką awansu. Wymagana niekaralność w rejestrze KRK.',
  },
  {
    id: 'financial_analyst',
    title: 'Junior Analityk Finansowy',
    employer: 'Warsaw Capital Partners',
    category: 'etat',
    minAge: 18,
    minKnowledge: 66,
    grossMonthly: 7600,
    energyCost: 26,
    stressGain: 20,
    knowledgeGain: 5,
    shiftStartMinutes: 8 * 60 + 30, // 08:30
    shiftHours: 9, // 08:30–17:30
    workDays: [1, 2, 3, 4, 5],
    workDaysLabel: 'Pn–Pt',
    description: 'Analiza sprawozdań i modeli finansowych w instytucji nadzorowanej (wymagana czysta karta KRK).',
  },
  {
    id: 'software_dev',
    title: 'Programista Full-Stack',
    employer: 'Baltic Cloud Systems',
    category: 'etat',
    minAge: 18,
    minKnowledge: 82,
    grossMonthly: 11800,
    energyCost: 25,
    stressGain: 18,
    knowledgeGain: 5,
    shiftStartMinutes: 10 * 60, // 10:00
    shiftHours: 8, // 10:00–18:00
    workDays: [1, 2, 3, 4, 5],
    workDaysLabel: 'Pn–Pt',
    description: 'Wysokopłatna praca w IT na etacie. Wymaga solidnej wiedzy technicznej oraz niekaralności.',
  },
  {
    id: 'investment_director',
    title: 'Menadżer / Dyrektor Inwestycyjny',
    employer: 'Vistula Private Wealth',
    category: 'etat',
    minAge: 20,
    minKnowledge: 92,
    minCreditScore: 680,
    grossMonthly: 17500,
    energyCost: 28,
    stressGain: 24,
    knowledgeGain: 4,
    shiftStartMinutes: 8 * 60, // 08:00
    shiftHours: 10, // 08:00–18:00
    workDays: [1, 2, 3, 4, 5],
    workDaysLabel: 'Pn–Pt',
    description: 'Zarządzanie zespołem i kapitałem klientów. Wymaga wysokiej wiarygodności, BIK i czystego KRK.',
  },
];

export const LOAN_PRODUCTS: LoanProduct[] = [
  {
    id: 'overdraft',
    name: 'Limit odnawialny w koncie',
    lender: 'Bank Polski Online',
    description: 'Elastyczna linia kredytowa na niespodziewane wydatki z krótkim lub średnim okresem spłaty.',
    minAmount: 500,
    maxAmount: 15000,
    apr: 18.5,
    termOptions: [3, 6, 9, 12],
    minCreditScore: 480,
    requiresFullTimeJob: false,
    riskNote: 'Brak spłaty raty powoduje naliczenie odsetek karnych i spadek scoringu BIK.',
  },
  {
    id: 'payday_fast',
    name: 'Ekspresowa Chwilówka 24h',
    lender: 'SzybkaKasa Finanse',
    description: 'Pożyczka pozabankowa dostępna od ręki nawet przy niskim scoringu BIK. Bardzo wysokie RRSO!',
    minAmount: 500,
    maxAmount: 25000,
    apr: 68.0,
    termOptions: [2, 3, 4, 6],
    minCreditScore: 300,
    requiresFullTimeJob: false,
    riskNote: 'Uwaga: ekstremalny koszt odsetkowy (RRSO 68%). Łatwo wpaść w spiralę zadłużenia.',
  },
  {
    id: 'cash_standard',
    name: 'Pożyczka Gotówkowa Standard',
    lender: 'Bank Polski Online',
    description: 'Klasyczna pożyczka ratalna na rozwój, zakupy, auto lub większe cele osobiste.',
    minAmount: 2000,
    maxAmount: 60000,
    apr: 14.9,
    termOptions: [6, 12, 18, 24, 36],
    minCreditScore: 560,
    requiresFullTimeJob: false,
    riskNote: 'Wymaga umiarkowanej wiarygodności kredytowej (BIK min. 560 pkt).',
  },
  {
    id: 'private_lender',
    name: 'Pożyczka Pozabankowa Premium',
    lender: 'CapitalFast Finanse',
    description: 'Duża pożyczka ratalna bez wymogu pełnego etatu — wysoki limit do 100 000 zł kosztem wyższego RRSO.',
    minAmount: 5000,
    maxAmount: 100000,
    apr: 44.5,
    termOptions: [6, 12, 18, 24],
    minCreditScore: 340,
    requiresFullTimeJob: false,
    riskNote: 'Brak wymogu etatu, akceptacja od 340 BIK, ale wysokie RRSO (44.5%) obciąża budżet.',
  },
  {
    id: 'auto_cash',
    name: 'Kredyt Gotówkowy Moto & Cele Dowolne',
    lender: 'mBank Finanse',
    description: 'Wysokie finansowanie do 120 000 zł na dowolny cel bez zabezpieczenia na pojeździe.',
    minAmount: 5000,
    maxAmount: 120000,
    apr: 12.9,
    termOptions: [12, 24, 36, 48],
    minCreditScore: 600,
    requiresFullTimeJob: false,
    riskNote: 'Wymaga dobrej historii BIK (min. 600 pkt) i terminowej obsługi wcześniejszych zobowiązań.',
  },
  {
    id: 'consumer_plus',
    name: 'Kredyt Konsumpcyjny Plus',
    lender: 'Vistula Bank S.A.',
    description: 'Preferencyjne oprocentowanie dla osób z dobrą historią kredytową i stałym zatrudnieniem.',
    minAmount: 10000,
    maxAmount: 150000,
    apr: 11.8,
    termOptions: [12, 24, 36, 48, 60],
    minCreditScore: 660,
    requiresFullTimeJob: true,
    riskNote: 'Wymaga aktywnego zatrudnienia na pełny etat (18+) oraz BIK min. 660 pkt.',
  },
  {
    id: 'consolidation',
    name: 'Kredyt Konsolidacyjny Komfort',
    lender: 'Vistula Bank S.A.',
    description: 'Długoterminowy kredyt do 250 000 zł na spłatę droższych chwilówek lub duże inwestycje życiowe.',
    minAmount: 20000,
    maxAmount: 250000,
    apr: 10.9,
    termOptions: [24, 36, 48, 60, 72],
    minCreditScore: 630,
    requiresFullTimeJob: true,
    riskNote: 'Wymaga etatu oraz scoringu BIK min. 630 pkt. Rozłożenie na 72 mies. obniża miesięczną ratę.',
  },
  {
    id: 'business_vip',
    name: 'Kredyt VIP Private Banking',
    lender: 'mBank Private Banking',
    description: 'Ekskluzywna linia gotówkowa do pół miliona złotych dla klientów o wysokiej wiarygodności.',
    minAmount: 30000,
    maxAmount: 500000,
    apr: 9.6,
    termOptions: [24, 36, 48, 60, 84],
    minCreditScore: 700,
    requiresFullTimeJob: true,
    riskNote: 'Wymaga wysokiego scoringu BIK (700+ pkt) i czystej karty w KRK.',
  },
  {
    id: 'mortgage_flex',
    name: 'Pożyczka Hipoteczna Max',
    lender: 'Bank Polski Hipoteczny',
    description: 'Najwyższa kwota na rynku — nawet 1 000 000 zł z niskim oprocentowaniem i spłatą do 10 lat.',
    minAmount: 50000,
    maxAmount: 1000000,
    apr: 8.4,
    termOptions: [36, 60, 84, 120],
    minCreditScore: 720,
    requiresFullTimeJob: true,
    riskNote: 'Produkt długoterminowy (do 120 mies.). Wymaga BIK min. 720 pkt i pełnego etatu.',
  },
];

function buildInitialHistory(startDate: string, endPrice: number, volatility: number, drift: number): { date: string; price: number }[] {
  const points: { date: string; price: number }[] = [];
  const baseDate = new Date(`${startDate}T00:00:00Z`);
  // Generate 24 past daily points deterministically-ish leading into endPrice
  const raw: number[] = [1];
  for (let i = 1; i < 24; i++) {
    const pseudo = Math.sin(i * 1.7 + endPrice * 0.13) * 0.6 + Math.cos(i * 0.9 + volatility * 100) * 0.4;
    const step = 1 + drift / 365 + pseudo * volatility * 1.15;
    raw.push(Math.max(0.2, raw[i - 1] * step));
  }
  const scale = endPrice / raw[raw.length - 1];
  for (let i = 0; i < 24; i++) {
    const d = new Date(baseDate.getTime() - (23 - i) * 86400000);
    const iso = d.toISOString().slice(0, 10);
    points.push({
      date: iso,
      price: Number((raw[i] * scale).toFixed(2)),
    });
  }
  return points;
}

export function createInitialMarket(startDate: string = STARTING_DATE): MarketAsset[] {
  const specs: Array<Omit<MarketAsset, 'previousPrice' | 'history'>> = [
    {
      symbol: 'PL10Y',
      name: 'Obligacje Skarbowe EDO',
      category: 'Obligacje',
      description: 'Bezpieczne obligacje indeksowane inflacją. Niska zmienność, stały spokojny wzrost.',
      currentPrice: 100.0,
      dailyVolatility: 0.0018,
      annualDrift: 0.062,
      juniorAllowed: true,
    },
    {
      symbol: 'SPY',
      name: 'ETF S&P 500 Global',
      category: 'ETF',
      description: 'Szeroki koszyk 500 największych spółek amerykańskich. Solidna baza portfela.',
      currentPrice: 540.0,
      dailyVolatility: 0.0095,
      annualDrift: 0.095,
      juniorAllowed: true,
    },
    {
      symbol: 'PKN',
      name: 'Orlen Energy S.A.',
      category: 'Akcje',
      description: 'Polski koncern multienergetyczny z GPW. Umiarkowane wahania i cykle surowcowe.',
      currentPrice: 64.5,
      dailyVolatility: 0.017,
      annualDrift: 0.07,
      juniorAllowed: false,
    },
    {
      symbol: 'CDR',
      name: 'CD Projekt Tech',
      category: 'Akcje',
      description: 'Polski producent gier AAA. Duże ruchy przed premierami i raportami.',
      currentPrice: 172.0,
      dailyVolatility: 0.026,
      annualDrift: 0.11,
      juniorAllowed: false,
    },
    {
      symbol: 'NVAI',
      name: 'NovaAI Semiconductors',
      category: 'Akcje',
      description: 'Globalny lider układów obliczeniowych AI. Wysoki potencjał wzrostu i ostre korekty.',
      currentPrice: 485.0,
      dailyVolatility: 0.031,
      annualDrift: 0.16,
      juniorAllowed: false,
    },
    {
      symbol: 'SOL',
      name: 'Solana Network',
      category: 'Krypto',
      description: 'Szybki blockchain wysokiego ryzyka. Potrafi rosnąć lub spadać o dziesiątki procent.',
      currentPrice: 640.0,
      dailyVolatility: 0.058,
      annualDrift: 0.14,
      juniorAllowed: false,
    },
  ];

  return specs.map((s) => {
    const history = buildInitialHistory(startDate, s.currentPrice, s.dailyVolatility, s.annualDrift);
    const prev = history.length >= 2 ? history[history.length - 2].price : s.currentPrice;
    return {
      ...s,
      previousPrice: prev,
      history,
    };
  });
}

// Formatting utilities (Polish locale)
export function formatPLN(value: number, showSign = false): string {
  const abs = Math.abs(value);
  const formatted = abs.toLocaleString('pl-PL', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (value < 0) return `-${formatted} zł`;
  if (showSign && value > 0) return `+${formatted} zł`;
  return `${formatted} zł`;
}

const POLISH_MONTHS_GENITIVE = [
  'stycznia',
  'lutego',
  'marca',
  'kwietnia',
  'maja',
  'czerwca',
  'lipca',
  'sierpnia',
  'września',
  'października',
  'listopada',
  'grudnia',
];

export function formatDatePL(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${d} ${POLISH_MONTHS_GENITIVE[m - 1]} ${y}`;
}

export const DEFAULT_GAME_TIME_MINUTES = 14 * 60 + 20; // 14:20
export const MIN_TIME_SPEED = 0.1;
export const MAX_TIME_SPEED = 1000;
export const TIME_SPEED_PRESETS = [0.1, 0.5, 1, 2, 5, 15, 50, 150] as const;

export function normalizeTimeMinutes(minutes: unknown): number {
  if (typeof minutes !== 'number' || !Number.isFinite(minutes)) {
    return DEFAULT_GAME_TIME_MINUTES;
  }
  const intMin = Math.floor(minutes);
  return ((intMin % 1440) + 1440) % 1440;
}

export function clampTimeSpeed(speed: unknown): number {
  if (typeof speed !== 'number' || !Number.isFinite(speed)) {
    return 1;
  }
  if (speed <= 0.3) {
    return 0.1;
  }
  if (speed <= 0.75) {
    return 0.5;
  }
  return Math.max(1, Math.min(MAX_TIME_SPEED, Math.round(speed)));
}

export function formatTimeSpeedLabel(speed: number): string {
  const safe = clampTimeSpeed(speed);
  if (safe < 1) {
    return `${String(safe).replace('.', ',')}x`;
  }
  return `${safe}x`;
}

export function formatGameTime(minutes: number): string {
  const safe = normalizeTimeMinutes(minutes);
  const hh = Math.floor(safe / 60);
  const mm = safe % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function formatShortDatePL(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
}

const POLISH_WEEKDAYS = [
  'niedziela',
  'poniedziałek',
  'wtorek',
  'środa',
  'czwartek',
  'piątek',
  'sobota',
];

export function formatWeekdayPL(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return '';
  const dt = new Date(Date.UTC(y, m - 1, d));
  return POLISH_WEEKDAYS[dt.getUTCDay()] ?? '';
}

export function addDaysISO(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function addMonthsISO(isoDate: string, months: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  const day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + months);
  if (d.getUTCDate() !== day) {
    d.setUTCDate(0);
  }
  return d.toISOString().slice(0, 10);
}

export function addYearsISO(isoDate: string, years: number): string {
  return addMonthsISO(isoDate, years * 12);
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  const a = new Date(`${fromISO}T00:00:00Z`).getTime();
  const b = new Date(`${toISO}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

export function getExactAge(birthDate: string, currentDate: string): {
  years: number;
  months: number;
  days: number;
  daysUntil18: number;
} {
  const [by, bm, bd] = birthDate.split('-').map(Number);
  const [cy, cm, cd] = currentDate.split('-').map(Number);

  let years = cy - by;
  let months = cm - bm;
  let days = cd - bd;

  if (days < 0) {
    months -= 1;
    const prevMonthLastDay = new Date(Date.UTC(cy, cm - 1, 0)).getUTCDate();
    days += prevMonthLastDay;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const eighteenthISO = `${by + 18}-${String(bm).padStart(2, '0')}-${String(bd).padStart(2, '0')}`;
  const daysUntil18 = Math.max(0, diffDaysISO(currentDate, eighteenthISO));

  return { years, months, days, daysUntil18 };
}

export type DrivingLicenseCategoryCode = 'AM' | 'A1' | 'B' | 'C' | 'CE';

export interface DrivingLicenseCategorySpec {
  code: DrivingLicenseCategoryCode;
  shortLabel: string;
  displayCode: string;
  title: string;
  vehicleLabel: string;
  description: string;
  minAgeYears: number;
  earlyExamMonths: number;
  prerequisiteCategory: DrivingLicenseCategoryCode | null;
}

export const LICENSE_EARLY_ENROLL_MONTHS = 3;

export const DRIVING_LICENSE_CATEGORIES: Record<
  DrivingLicenseCategoryCode,
  DrivingLicenseCategorySpec
> = {
  AM: {
    code: 'AM',
    shortLabel: 'Kat. AM',
    displayCode: 'AM',
    title: 'Kategoria AM',
    vehicleLabel: 'Motorowery i czterokołowce lekkie',
    description:
      'Motorowery (do 50 cm³ / 45 km/h) i czterokołowce lekkie. Bez testów teoretycznych — wyłącznie plac manewrowy WORD.',
    minAgeYears: 14,
    earlyExamMonths: LICENSE_EARLY_ENROLL_MONTHS,
    prerequisiteCategory: null,
  },
  A1: {
    code: 'A1',
    shortLabel: 'Kat. A1',
    displayCode: 'A1',
    title: 'Kategoria A1',
    vehicleLabel: 'Motocykle do 125 cm³',
    description:
      'Motocykle o pojemności skokowej do 125 cm³ (moc do 11 kW) i trójkołowce do 15 kW. Wyłącznie plac manewrowy WORD.',
    minAgeYears: 16,
    earlyExamMonths: LICENSE_EARLY_ENROLL_MONTHS,
    prerequisiteCategory: null,
  },
  B: {
    code: 'B',
    shortLabel: 'Kat. B',
    displayCode: 'B',
    title: 'Kategoria B',
    vehicleLabel: 'Samochód osobowy do 3,5 t',
    description:
      'Samochody osobowe do 3,5 t DMC. Egzamin obejmuje wyłącznie jazdę po łuku na placu manewrowym WORD (przodem i tyłem).',
    minAgeYears: 18,
    earlyExamMonths: LICENSE_EARLY_ENROLL_MONTHS,
    prerequisiteCategory: null,
  },
  C: {
    code: 'C',
    shortLabel: 'Kat. C',
    displayCode: 'C',
    title: 'Kategoria C',
    vehicleLabel: 'Ciężarówka powyżej 3,5 t',
    description:
      'Samochody ciężarowe powyżej 3,5 t DMC (wymaga kat. B). Egzamin obejmuje łuk oraz zadania manewrowe na placu WORD.',
    minAgeYears: 21,
    earlyExamMonths: LICENSE_EARLY_ENROLL_MONTHS,
    prerequisiteCategory: 'B',
  },
  CE: {
    code: 'CE',
    shortLabel: 'Kat. C+E',
    displayCode: 'C+E',
    title: 'Kategoria C+E',
    vehicleLabel: 'Ciągnik siodłowy z naczepą',
    description:
      'Zestawy członowe do 40 t (wymaga kat. C). Egzamin obejmuje sprzęganie naczepy, łuk oraz manewry na placu WORD.',
    minAgeYears: 21,
    earlyExamMonths: LICENSE_EARLY_ENROLL_MONTHS,
    prerequisiteCategory: 'C',
  },
};

export const DRIVING_LICENSE_CATEGORY_ORDER: DrivingLicenseCategoryCode[] = [
  'AM',
  'A1',
  'B',
  'C',
  'CE',
];

export function formatLicenseCategoryCode(code: DrivingLicenseCategoryCode): string {
  return DRIVING_LICENSE_CATEGORIES[code]?.displayCode ?? code;
}

export function formatExactAgePL(birthDate: string, currentDate: string): string {
  const age = getExactAge(birthDate, currentDate);
  const yearsWord =
    age.years === 1 ? 'rok' : age.years % 10 >= 2 && age.years % 10 <= 4 && (age.years % 100 < 10 || age.years % 100 >= 20) ? 'lata' : 'lat';
  if (age.months > 0) {
    return `${age.years} ${yearsWord} i ${age.months} mies.`;
  }
  return `${age.years} ${yearsWord}`;
}

export interface LicenseAgeEligibility {
  minAgeYears: number;
  earlyExamMonths: number;
  currentAge: ReturnType<typeof getExactAge>;
  currentAgeLabel: string;
  enrollMinAgeLabel: string;
  fullMinAgeDate: string;
  enrollEligibleDate: string;
  canEnrollAndTakeExam: boolean;
  canPickupDocument: boolean;
  isInEarlyWindow: boolean;
  daysUntilEnroll: number;
  daysUntilFullAge: number;
}

/**
 * Global driving license age validation:
 * - Course enrollment & state exam allowed `earlyMonths` (default 3 months) before `minAgeYears`.
 * - Finished document pickup requires reaching full `minAgeYears`.
 */
export function evaluateLicenseAgeEligibility(
  birthDate: string,
  currentDate: string,
  minAgeYears: number,
  earlyMonths = LICENSE_EARLY_ENROLL_MONTHS
): LicenseAgeEligibility {
  const safeBirth = /^\d{4}-\d{2}-\d{2}$/.test(birthDate) ? birthDate : DEFAULT_BIRTH_DATE;
  const safeCurrent = /^\d{4}-\d{2}-\d{2}$/.test(currentDate) ? currentDate : STARTING_DATE;
  const currentAge = getExactAge(safeBirth, safeCurrent);
  const fullMinAgeDate = addYearsISO(safeBirth, minAgeYears);
  const enrollEligibleDate =
    earlyMonths > 0 ? addMonthsISO(fullMinAgeDate, -earlyMonths) : fullMinAgeDate;

  const canEnrollAndTakeExam = safeCurrent >= enrollEligibleDate;
  const canPickupDocument = safeCurrent >= fullMinAgeDate;
  const isInEarlyWindow = canEnrollAndTakeExam && !canPickupDocument;
  const daysUntilEnroll = Math.max(0, diffDaysISO(safeCurrent, enrollEligibleDate));
  const daysUntilFullAge = Math.max(0, diffDaysISO(safeCurrent, fullMinAgeDate));

  const enrollMinAgeLabel =
    earlyMonths === 3
      ? `${minAgeYears - 1} lat i 9 miesięcy`
      : earlyMonths > 0
        ? `${minAgeYears} lat minus ${earlyMonths} mies.`
        : `${minAgeYears} lat`;

  return {
    minAgeYears,
    earlyExamMonths: earlyMonths,
    currentAge,
    currentAgeLabel: formatExactAgePL(safeBirth, safeCurrent),
    enrollMinAgeLabel,
    fullMinAgeDate,
    enrollEligibleDate,
    canEnrollAndTakeExam,
    canPickupDocument,
    isInEarlyWindow,
    daysUntilEnroll,
    daysUntilFullAge,
  };
}

export function generatePolishIBAN(): string {
  const randDigits = (len: number) =>
    Array.from({ length: len }, () => Math.floor(Math.random() * 10)).join('');
  return `PL ${randDigits(2)} 1140 2004 0000 ${randDigits(4)} ${randDigits(4)} ${randDigits(4)}`;
}

export function calculateMonthlyInstallment(principal: number, apr: number, months: number): number {
  const monthlyRate = apr / 100 / 12;
  if (monthlyRate <= 0) return Number((principal / months).toFixed(2));
  const factor = Math.pow(1 + monthlyRate, months);
  return Number(((principal * monthlyRate * factor) / (factor - 1)).toFixed(2));
}

export function getJobShiftEndMinutes(job: Pick<JobOffer, 'shiftStartMinutes' | 'shiftHours'>): number {
  return (job.shiftStartMinutes + Math.round(job.shiftHours * 60)) % 1440;
}

export function formatJobScheduleHours(job: Pick<JobOffer, 'shiftStartMinutes' | 'shiftHours'>): string {
  const start = formatGameTime(job.shiftStartMinutes);
  const end = formatGameTime(getJobShiftEndMinutes(job));
  return `${start} – ${end}`;
}

export function getIsoDayOfWeek(isoDate: string): number {
  const d = new Date(`${isoDate}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? 1 : d.getUTCDay();
}

export function isJobWorkDay(job: Pick<JobOffer, 'workDays'>, isoDate: string): boolean {
  return job.workDays.includes(getIsoDayOfWeek(isoDate));
}

export function getPolishDayShortName(isoDate: string): string {
  const names = ['Nd', 'Pn', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob'];
  return names[getIsoDayOfWeek(isoDate)] ?? 'Pn';
}

export function getMonthEndISO(isoDate: string): string {
  const [yStr, mStr] = isoDate.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) return isoDate;
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${yStr}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
}

export function isLastDayOfMonth(isoDate: string): boolean {
  return isoDate === getMonthEndISO(isoDate);
}


