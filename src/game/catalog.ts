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
  autoDrivingLicenseEnabled: false,
  autoDrivingLicenseCategory: 'B',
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
      vehicleId: 'parents_veh_fabia_2004',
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
      engineLabel: '1.4 16V (75 KM)',
      displacementCc: 1390,
      hp: 75,
      fuelType: 'Benzyna',
      gearbox: 'Manualna 5-biegowa',
      drive: 'FWD',
      mileageKm: 238400,
      fuelPct: 74,
      techPct: 86,
      photoUrl: '/assets/aistudio/1796409283825_79cb92ce.jpg',
      catalogSource: 'used',
      catalogModelId: 'used_skoda_fabia_1',
      hasAlarm: false,
      hasImmobilizer: true,
      primaryOwnerRole: 'tata',
    },
    {
      id: 'parents_astra_2003',
      vehicleId: 'parents_veh_astra_2003',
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
      engineLabel: '1.6 16V (101 KM)',
      displacementCc: 1598,
      hp: 101,
      fuelType: 'Benzyna + LPG',
      gearbox: 'Manualna 5-biegowa',
      drive: 'FWD',
      mileageKm: 254100,
      fuelPct: 70,
      techPct: 84,
      photoUrl: '/assets/aistudio/1796409272142_ccf9d5be.jpg',
      catalogSource: 'used',
      catalogModelId: 'used_opel_astra_g',
      hasAlarm: false,
      hasImmobilizer: true,
      primaryOwnerRole: 'tata',
    },
    {
      id: 'parents_punto_2005',
      vehicleId: 'parents_veh_punto_2005',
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
      engineLabel: '1.2 8V Fire (60 KM)',
      displacementCc: 1242,
      hp: 60,
      fuelType: 'Benzyna',
      gearbox: 'Manualna 5-biegowa',
      drive: 'FWD',
      mileageKm: 214600,
      fuelPct: 76,
      techPct: 85,
      photoUrl: '/assets/aistudio/1796409268326_74a04343.jpg',
      catalogSource: 'used',
      catalogModelId: 'used_fiat_punto_1',
      hasAlarm: false,
      hasImmobilizer: false,
      primaryOwnerRole: 'mama',
    },
    {
      id: 'parents_clio_2006',
      vehicleId: 'parents_veh_clio_2006',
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
      engineLabel: '1.2 16V (75 KM)',
      displacementCc: 1149,
      hp: 75,
      fuelType: 'Benzyna',
      gearbox: 'Manualna 5-biegowa',
      drive: 'FWD',
      mileageKm: 196200,
      fuelPct: 78,
      techPct: 88,
      photoUrl: '/assets/aistudio/1796409276261_7d849ce4.jpg',
      catalogSource: 'used',
      catalogModelId: 'used_renault_clio_2',
      hasAlarm: false,
      hasImmobilizer: true,
      primaryOwnerRole: 'mama',
    },
  ],
  sredni: [
    {
      id: 'parents_corolla_2018',
      vehicleId: 'parents_veh_corolla_2018',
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
      engineLabel: '1.6 Valvematic (132 KM)',
      displacementCc: 1598,
      hp: 132,
      fuelType: 'Benzyna',
      gearbox: 'Manualna 6-biegowa',
      drive: 'FWD',
      mileageKm: 94200,
      fuelPct: 84,
      techPct: 95,
      photoUrl: '/assets/aistudio/1796596273515_ab0a4277.jpg',
      catalogSource: 'showroom',
      catalogModelId: 'toy_corolla_sedan',
      hasAlarm: true,
      hasImmobilizer: true,
      primaryOwnerRole: 'tata',
    },
    {
      id: 'parents_octavia_2017',
      vehicleId: 'parents_veh_octavia_2017',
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
      engineLabel: '1.4 TSI (150 KM)',
      displacementCc: 1395,
      hp: 150,
      fuelType: 'Benzyna',
      gearbox: 'Automatyczna DSG 7-biegowa',
      drive: 'FWD',
      mileageKm: 112500,
      fuelPct: 82,
      techPct: 94,
      photoUrl: '/assets/aistudio/1796409303905_9ccc9e83.jpg',
      catalogSource: 'used',
      catalogModelId: 'used_skoda_octavia_2',
      hasAlarm: true,
      hasImmobilizer: true,
      primaryOwnerRole: 'tata',
    },
    {
      id: 'parents_golf_2017',
      vehicleId: 'parents_veh_golf_2017',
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
      engineLabel: '1.4 TSI (125 KM)',
      displacementCc: 1395,
      hp: 125,
      fuelType: 'Benzyna',
      gearbox: 'Manualna 6-biegowa',
      drive: 'FWD',
      mileageKm: 108900,
      fuelPct: 80,
      techPct: 94,
      photoUrl: '/assets/aistudio/1796409287717_bb2f802e.jpg',
      catalogSource: 'showroom',
      catalogModelId: 'vw_golf_variant',
      hasAlarm: true,
      hasImmobilizer: true,
      primaryOwnerRole: 'mama',
    },
    {
      id: 'parents_tiguan_2019',
      vehicleId: 'parents_veh_tiguan_2019',
      hasCar: true,
      brand: 'Volkswagen',
      modelName: 'Tiguan 1.5 TSI',
      year: 2019,
      carClass: 'suv',
      paintHex: '#475569',
      paintName: 'Antracytowy',
      estimatedValuePln: 74000,
      label: 'Volkswagen Tiguan 1.5 TSI (2019)',
      note: 'Wygodny rodzinny SUV klasy średniej.',
      engineLabel: '1.5 TSI EVO (150 KM)',
      displacementCc: 1498,
      hp: 150,
      fuelType: 'Benzyna',
      gearbox: 'Automatyczna DSG 7-biegowa',
      drive: 'FWD',
      mileageKm: 78400,
      fuelPct: 85,
      techPct: 96,
      catalogSource: 'showroom',
      catalogModelId: 'vw_tiguan',
      hasAlarm: true,
      hasImmobilizer: true,
      primaryOwnerRole: 'mama',
    },
    {
      id: 'parents_austral_2023',
      vehicleId: 'parents_veh_austral_2023',
      hasCar: true,
      brand: 'Renault',
      modelName: 'Austral E-Tech Hybrid',
      year: 2023,
      carClass: 'suv',
      paintHex: '#1e3a8a',
      paintName: 'Niebieski Iron',
      estimatedValuePln: 96000,
      label: 'Renault Austral E-Tech Hybrid (2023)',
      note: 'Nowoczesny crossover rodzinny z niskim spalaniem w mieście.',
      engineLabel: '1.2 E-Tech Full Hybrid (200 KM)',
      displacementCc: 1199,
      hp: 200,
      fuelType: 'Hybryda HEV',
      gearbox: 'Automatyczna Multi-mode',
      drive: 'FWD',
      mileageKm: 42100,
      fuelPct: 86,
      techPct: 97,
      catalogSource: 'showroom',
      catalogModelId: 'ren_austral',
      hasAlarm: true,
      hasImmobilizer: true,
      primaryOwnerRole: 'mama',
    },
  ],
  wysoki: [
    {
      id: 'parents_q5_2022',
      vehicleId: 'parents_veh_q5_2022',
      hasCar: true,
      brand: 'Audi',
      modelName: 'Q5 40 TDI quattro',
      year: 2022,
      carClass: 'suv',
      paintHex: '#0f172a',
      paintName: 'Czarny Mythos',
      estimatedValuePln: 185000,
      label: 'Audi Q5 40 TDI quattro (2022)',
      note: 'Nowoczesny SUV klasy premium z wysokim pakietem bezpieczeństwa.',
      engineLabel: '2.0 TDI MHEV (204 KM)',
      displacementCc: 1968,
      hp: 204,
      fuelType: 'Diesel',
      gearbox: 'Automatyczna S tronic 7-biegowa',
      drive: 'AWD',
      mileageKm: 44600,
      fuelPct: 88,
      techPct: 98,
      catalogSource: 'showroom',
      catalogModelId: 'audi_q5',
      hasAlarm: true,
      hasImmobilizer: true,
      primaryOwnerRole: 'tata',
    },
    {
      id: 'parents_bmw3_2022',
      vehicleId: 'parents_veh_bmw3_2022',
      hasCar: true,
      brand: 'BMW',
      modelName: 'i4 eDrive40 M-Pakiet',
      year: 2023,
      carClass: 'sedan',
      paintHex: '#1e3a8a',
      paintName: 'Granatowy Tanzanite',
      estimatedValuePln: 179000,
      label: 'BMW i4 eDrive40 M-Pakiet (2023)',
      note: 'Dynamiczne gran coupe — rodzice dbają o wizerunek i komfort.',
      engineLabel: 'Napęd elektryczny eDrive40 (340 KM)',
      displacementCc: 0,
      hp: 340,
      fuelType: 'Elektryczny',
      gearbox: 'Automatyczna 1-biegowa',
      drive: 'RWD',
      mileageKm: 36200,
      fuelPct: 89,
      techPct: 98,
      catalogSource: 'showroom',
      catalogModelId: 'bmw_i4',
      hasAlarm: true,
      hasImmobilizer: true,
      primaryOwnerRole: 'tata',
    },
    {
      id: 'parents_a4_2021',
      vehicleId: 'parents_veh_a4_2021',
      hasCar: true,
      brand: 'Audi',
      modelName: 'A5 Sportback 40 TFSI',
      year: 2021,
      carClass: 'sedan',
      paintHex: '#cbd5e1',
      paintName: 'Srebrny Floret',
      estimatedValuePln: 146000,
      label: 'Audi A5 Sportback 40 TFSI (2021)',
      note: 'Zamożne auto rodzinne w pakiecie S-line.',
      engineLabel: '2.0 TFSI MHEV (204 KM)',
      displacementCc: 1984,
      hp: 204,
      fuelType: 'Benzyna MHEV',
      gearbox: 'Automatyczna S tronic 7-biegowa',
      drive: 'FWD',
      mileageKm: 56800,
      fuelPct: 84,
      techPct: 97,
      photoUrl: '/assets/aistudio/1796409328919_6feeae2d.jpg',
      catalogSource: 'showroom',
      catalogModelId: 'audi_a5',
      hasAlarm: true,
      hasImmobilizer: true,
      primaryOwnerRole: 'mama',
    },
    {
      id: 'parents_rav4_2023',
      vehicleId: 'parents_veh_rav4_2023',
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
      engineLabel: '2.5 Hybrid Dynamic Force (222 KM)',
      displacementCc: 2487,
      hp: 222,
      fuelType: 'Hybryda HEV',
      gearbox: 'Automatyczna e-CVT',
      drive: 'AWD',
      mileageKm: 31500,
      fuelPct: 90,
      techPct: 99,
      photoUrl: '/assets/aistudio/1796596300059_b228e9f3.jpg',
      catalogSource: 'showroom',
      catalogModelId: 'toy_rav4',
      hasAlarm: true,
      hasImmobilizer: true,
      primaryOwnerRole: 'mama',
    },
  ],
  bardzo_wysoki: [
    {
      id: 'parents_x5_2024',
      vehicleId: 'parents_veh_x5_2024',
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
      engineLabel: '3.0 R6 TwinPower Turbo (381 KM)',
      displacementCc: 2998,
      hp: 381,
      fuelType: 'Benzyna MHEV',
      gearbox: 'Automatyczna Steptronic 8-biegowa',
      drive: 'AWD',
      mileageKm: 19400,
      fuelPct: 92,
      techPct: 99,
      catalogSource: 'showroom',
      catalogModelId: 'bmw_x5',
      hasAlarm: true,
      hasImmobilizer: true,
      primaryOwnerRole: 'tata',
    },
    {
      id: 'parents_eklasa_2024',
      vehicleId: 'parents_veh_eklasa_2024',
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
      engineLabel: '3.0 R6 Turbo MHEV (381 KM)',
      displacementCc: 2999,
      hp: 381,
      fuelType: 'Benzyna MHEV',
      gearbox: 'Automatyczna 9G-TRONIC',
      drive: 'AWD',
      mileageKm: 17800,
      fuelPct: 91,
      techPct: 99,
      catalogSource: 'showroom',
      catalogModelId: 'mb_klasa_e',
      hasAlarm: true,
      hasImmobilizer: true,
      primaryOwnerRole: 'tata',
    },
    {
      id: 'parents_macan_2024',
      vehicleId: 'parents_veh_macan_2024',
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
      engineLabel: '2.9 V6 Biturbo (380 KM)',
      displacementCc: 2894,
      hp: 380,
      fuelType: 'Benzyna',
      gearbox: 'Automatyczna PDK 7-biegowa',
      drive: 'AWD',
      mileageKm: 15600,
      fuelPct: 90,
      techPct: 99,
      catalogSource: 'showroom',
      catalogModelId: 'por_macan',
      hasAlarm: true,
      hasImmobilizer: true,
      primaryOwnerRole: 'mama',
    },
  ],
  milionerzy: [
    {
      id: 'parents_cayenne_2025',
      vehicleId: 'parents_veh_cayenne_2025',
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
      engineLabel: '4.0 V8 Biturbo (659 KM)',
      displacementCc: 3996,
      hp: 659,
      fuelType: 'Benzyna',
      gearbox: 'Automatyczna Tiptronic S 8-biegowa',
      drive: 'AWD',
      mileageKm: 8200,
      fuelPct: 95,
      techPct: 100,
      catalogSource: 'showroom',
      catalogModelId: 'por_cayenne',
      hasAlarm: true,
      hasImmobilizer: true,
      primaryOwnerRole: 'tata',
    },
    {
      id: 'parents_sklasa_2025',
      vehicleId: 'parents_veh_sklasa_2025',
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
      engineLabel: '4.0 V8 Biturbo MHEV (503 KM)',
      displacementCc: 3982,
      hp: 503,
      fuelType: 'Benzyna MHEV',
      gearbox: 'Automatyczna 9G-TRONIC',
      drive: 'AWD',
      mileageKm: 6400,
      fuelPct: 96,
      techPct: 100,
      catalogSource: 'showroom',
      catalogModelId: 'mb_maybach_s',
      hasAlarm: true,
      hasImmobilizer: true,
      primaryOwnerRole: 'tata',
    },
    {
      id: 'parents_cullinan_2025',
      vehicleId: 'parents_veh_cullinan_2025',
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
      engineLabel: '6.75 V12 Biturbo (600 KM)',
      displacementCc: 6749,
      hp: 600,
      fuelType: 'Benzyna',
      gearbox: 'Automatyczna 8-biegowa Satellite Aided',
      drive: 'AWD',
      mileageKm: 4100,
      fuelPct: 97,
      techPct: 100,
      catalogSource: 'showroom',
      catalogModelId: 'rr_bb_cullinan',
      hasAlarm: true,
      hasImmobilizer: true,
      primaryOwnerRole: 'mama',
    },
  ],
};

const LEGACY_PARENTS_VEHICLE_ALIASES: Record<string, ParentsVehicleSpec> = {
  parents_sportage_2019: {
    id: 'parents_sportage_2019',
    vehicleId: 'parents_veh_sportage_2019',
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
    engineLabel: '1.6 T-GDI (177 KM)',
    displacementCc: 1591,
    hp: 177,
    fuelType: 'Benzyna',
    gearbox: 'Automatyczna 7DCT',
    drive: 'AWD',
    mileageKm: 78400,
    fuelPct: 85,
    techPct: 96,
    photoUrl: '/assets/aistudio/1796596279066_81222fb0.jpg',
    catalogSource: 'showroom',
    catalogModelId: 'toy_corolla_cross',
    hasAlarm: true,
    hasImmobilizer: true,
    primaryOwnerRole: 'mama',
  },
  parents_xc60_2022: {
    id: 'parents_xc60_2022',
    vehicleId: 'parents_veh_xc60_2022',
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
    engineLabel: '2.0 B5 MHEV (250 KM)',
    displacementCc: 1969,
    hp: 250,
    fuelType: 'Benzyna MHEV',
    gearbox: 'Automatyczna Geartronic 8-biegowa',
    drive: 'AWD',
    mileageKm: 44600,
    fuelPct: 88,
    techPct: 98,
    photoUrl: '/assets/aistudio/1796409305132_8feeeeee.jpg',
    catalogSource: 'used',
    catalogModelId: 'used_volvo_s40',
    hasAlarm: true,
    hasImmobilizer: true,
    primaryOwnerRole: 'tata',
  },
};

function findParentsVehicleCatalogTemplate(id?: string): ParentsVehicleSpec | undefined {
  if (!id) return undefined;
  for (const list of Object.values(PARENTS_VEHICLE_CATALOG_BY_WEALTH)) {
    const found = list.find((v) => v.id === id);
    if (found) return found;
  }
  return LEGACY_PARENTS_VEHICLE_ALIASES[id];
}

function buildDeterministicParentPlate(seedId: string): string {
  let h = 2166136261;
  for (let i = 0; i < seedId.length; i++) {
    h ^= seedId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const letters = 'ACEFGHJKLMNPRSTUVWXY';
  const c1 = letters[Math.abs(h) % letters.length];
  const c2 = letters[Math.abs(h >> 5) % letters.length];
  const num = String(10000 + (Math.abs(h >> 9) % 89999));
  return `WA ${num}${c1}${c2}`.slice(0, 8);
}

export function hydrateParentsVehicleSpec(
  pv?: ParentsVehicleSpec | null,
  wealthId: ParentsWealthId = 'sredni'
): ParentsVehicleSpec {
  if (!pv || pv.hasCar === false) {
    return {
      ...PARENTS_VEHICLE_CATALOG_BY_WEALTH.zaden[0],
      hasCar: false,
      isLoanedToPlayer: false,
    };
  }

  const tmpl = findParentsVehicleCatalogTemplate(pv.id);
  const resolvedId = pv.id || tmpl?.id || `parents_custom_${wealthId}`;
  const resolvedVehicleId = pv.vehicleId || tmpl?.vehicleId || `parents_veh_${resolvedId}`;
  const estimatedVal =
    typeof pv.estimatedValuePln === 'number' && pv.estimatedValuePln > 0
      ? pv.estimatedValuePln
      : tmpl?.estimatedValuePln || 45000;

  return {
    ...(tmpl ?? {}),
    ...pv,
    id: resolvedId,
    vehicleId: resolvedVehicleId,
    hasCar: true,
    brand: pv.brand || tmpl?.brand || 'Toyota',
    modelName: pv.modelName || tmpl?.modelName || 'Corolla 1.6 Sedan',
    year: typeof pv.year === 'number' && pv.year > 1950 ? pv.year : tmpl?.year || 2018,
    carClass: pv.carClass || tmpl?.carClass || 'sedan',
    paintHex: pv.paintHex || tmpl?.paintHex || '#e2e8f0',
    paintName: pv.paintName || tmpl?.paintName || 'Srebrny',
    estimatedValuePln: estimatedVal,
    label: pv.label || tmpl?.label || `${pv.brand} ${pv.modelName} (${pv.year})`,
    note: pv.note || tmpl?.note || 'Samochód rodzinny rodziców.',
    plateNumber: pv.plateNumber || buildDeterministicParentPlate(resolvedVehicleId),
    engineLabel: pv.engineLabel || tmpl?.engineLabel || '1.6 Benzyna (120 KM)',
    displacementCc: pv.displacementCc ?? tmpl?.displacementCc ?? 1598,
    hp: pv.hp ?? tmpl?.hp ?? 120,
    fuelType: pv.fuelType || tmpl?.fuelType || 'Benzyna',
    gearbox: pv.gearbox || tmpl?.gearbox || 'Manualna 6-biegowa',
    drive: pv.drive || tmpl?.drive || 'FWD',
    mileageKm: typeof pv.mileageKm === 'number' && Number.isFinite(pv.mileageKm) ? pv.mileageKm : tmpl?.mileageKm ?? 95000,
    fuelPct: typeof pv.fuelPct === 'number' && Number.isFinite(pv.fuelPct) ? pv.fuelPct : tmpl?.fuelPct ?? 82,
    techPct: typeof pv.techPct === 'number' && Number.isFinite(pv.techPct) ? pv.techPct : tmpl?.techPct ?? 94,
    photoUrl: pv.photoUrl ?? tmpl?.photoUrl,
    catalogSource: pv.catalogSource ?? tmpl?.catalogSource,
    catalogModelId: pv.catalogModelId ?? tmpl?.catalogModelId,
    keyProfile: pv.keyProfile,
    isLoanedToPlayer: Boolean(pv.isLoanedToPlayer),
    vehicleStatus: pv.vehicleStatus === 'skradziony' ? 'skradziony' : 'active',
    stolenDate: typeof pv.stolenDate === 'string' ? pv.stolenDate : undefined,
    stolenLocation: typeof pv.stolenLocation === 'string' ? pv.stolenLocation : undefined,
    hasAlarm: typeof pv.hasAlarm === 'boolean' ? pv.hasAlarm : tmpl?.hasAlarm ?? estimatedVal >= 35000,
    hasImmobilizer: typeof pv.hasImmobilizer === 'boolean' ? pv.hasImmobilizer : tmpl?.hasImmobilizer ?? estimatedVal >= 6000,
    primaryOwnerRole: pv.primaryOwnerRole === 'mama' ? 'mama' : pv.primaryOwnerRole === 'tata' ? 'tata' : tmpl?.primaryOwnerRole ?? 'tata',
  };
}

export function pickRandomParentsVehicle(wealthId: ParentsWealthId): ParentsVehicleSpec {
  const pool = PARENTS_VEHICLE_CATALOG_BY_WEALTH[wealthId] ?? PARENTS_VEHICLE_CATALOG_BY_WEALTH.sredni;
  return hydrateParentsVehicleSpec({ ...pool[Math.floor(Math.random() * pool.length)] }, wealthId);
}

export function getDefaultParentsVehicleForWealth(wealthId: ParentsWealthId): ParentsVehicleSpec {
  const pool = PARENTS_VEHICLE_CATALOG_BY_WEALTH[wealthId] ?? PARENTS_VEHICLE_CATALOG_BY_WEALTH.sredni;
  return hydrateParentsVehicleSpec({ ...pool[0] }, wealthId);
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

export function generateRandomPolishName(gender?: 'male' | 'female'): {
  firstName: string;
  lastName: string;
} {
  const isFemale = gender ? gender === 'female' : Math.random() < 0.45;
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
    id: 'mechanic_etat',
    title: 'Mechanik samochodowy',
    employer: 'AutoSerwis Naprawczy Sp. z o.o.',
    category: 'etat',
    minAge: 18,
    minKnowledge: 15,
    grossMonthly: 5400,
    energyCost: 30,
    stressGain: 15,
    knowledgeGain: 3,
    shiftStartMinutes: 7 * 60, // 07:00
    shiftHours: 8, // 07:00–15:00
    workDays: [1, 2, 3, 4, 5],
    workDaysLabel: 'Pn–Pt',
    description: 'Praca na podnośniku, diagnostyka usterek, wymiana rozrządów i hamulców. Buduje cenne doświadczenie pod własny warsztat.',
  },
  {
    id: 'gastro_cook',
    title: 'Kucharz / Piekarz',
    employer: 'Piekarnia & Bistro Miejskie',
    category: 'etat',
    minAge: 18,
    minKnowledge: 10,
    grossMonthly: 4550,
    energyCost: 28,
    stressGain: 16,
    knowledgeGain: 2,
    shiftStartMinutes: 6 * 60, // 06:00
    shiftHours: 8, // 06:00–14:00
    workDays: [1, 2, 3, 4, 5, 6],
    workDaysLabel: 'Pn–Sob',
    description: 'Wypiek pieczywa, przygotowanie dań i logistyka kuchni pod okiem szefa. Praktyka przed otwarciem własnej gastronomii.',
  },
  {
    id: 'farm_worker',
    title: 'Pracownik gospodarstwa rolnego',
    employer: 'Agro-Farma Dolina',
    category: 'etat',
    minAge: 18,
    minKnowledge: 5,
    grossMonthly: 4400,
    energyCost: 31,
    stressGain: 12,
    knowledgeGain: 2,
    shiftStartMinutes: 6 * 60, // 06:00
    shiftHours: 8, // 06:00–14:00
    workDays: [1, 2, 3, 4, 5, 6],
    workDaysLabel: 'Pn–Sob',
    description: 'Praca przy hodowli bydła, sadzie i maszynach rolniczych. Daje praktykę przed własnym gospodarstwem.',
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
  {
    id: 'kiosk_clerk',
    title: 'Sprzedawca w kiosku (Prasa & Lotto)',
    employer: 'Kiosk Ruchu Centrum',
    category: 'dorywcza',
    minAge: 16,
    minKnowledge: 5,
    grossMonthly: 1850,
    energyCost: 22,
    stressGain: 12,
    knowledgeGain: 1,
    shiftStartMinutes: 6 * 60 + 30,
    shiftHours: 7,
    workDays: [1, 2, 3, 4, 5, 6],
    workDaysLabel: 'Pn–Sob',
    description: 'Sprzedaż gazet, biletów ZTM, zdrapek i napojów oraz poranne przyjęcie prasy. Możliwość awansu na menadżera punktu!',
  },
  {
    id: 'mcdonalds_crew',
    title: "Pracownik restauracji McDonald's",
    employer: "McDonald's · Galeria & McDrive",
    category: 'dorywcza',
    minAge: 16,
    minKnowledge: 5,
    grossMonthly: 2450,
    energyCost: 30,
    stressGain: 19,
    knowledgeGain: 2,
    shiftStartMinutes: 11 * 60,
    shiftHours: 8,
    workDays: [1, 2, 3, 4, 5, 6, 0],
    workDaysLabel: 'Elastyczny grafik',
    description: 'Szybkie tempo przy grillu, frytkach, składaniu burgerów i obsłudze kasy/McDrive. Ścieżka awansu aż do Kierownika Restauracji!',
  },
  {
    id: 'cleaner_service',
    title: 'Sprzątaczka / Serwis sprzątający',
    employer: 'CzystoPro Facility Services',
    category: 'dorywcza',
    minAge: 16,
    minKnowledge: 0,
    grossMonthly: 1950,
    energyCost: 27,
    stressGain: 11,
    knowledgeGain: 1,
    shiftStartMinutes: 16 * 60,
    shiftHours: 6,
    workDays: [1, 2, 3, 4, 5, 6],
    workDaysLabel: 'Pn–Sob',
    description: 'Mycie podłóg i przeszkleń, odkurzanie biur oraz segregacja odpadów. Bez weryfikacji KRK, jasna ścieżka awansu na Brygadzistę i Kierownika.',
  },
  {
    id: 'security_guard',
    title: 'Ochroniarz obiektu i monitoringu CCTV',
    employer: 'Sentinel Ochrona Sp. z o.o.',
    category: 'etat',
    minAge: 18,
    minKnowledge: 15,
    grossMonthly: 4750,
    energyCost: 24,
    stressGain: 16,
    knowledgeGain: 2,
    shiftStartMinutes: 20 * 60,
    shiftHours: 8,
    workDays: [1, 2, 3, 4, 5, 6],
    workDaysLabel: 'Zmiany nocne/dzienne',
    description: 'Kontrola przepustek, obchód budynku i podgląd kamer CCTV. Wymaga niekaralności — możliwość awansu na Szefa Ochrony!',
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

export const addDaysIso = addDaysISO;
export const addMonthsIso = addMonthsISO;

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

export type DrivingLicenseCategoryCode = 'AM' | 'A1' | 'A2' | 'A' | 'B' | 'C' | 'CE' | 'D';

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
      'Motorowery (do 50 cm³ / 45 km/h) i czterokołowce lekkie. Egzamin teoretyczny + plac manewrowy WORD (od 13 lat i 9 mies.).',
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
      'Motocykle o pojemności skokowej do 125 cm³ (moc do 11 kW). Teoria + plac manewrowy WORD (od 15 lat i 9 mies.).',
    minAgeYears: 16,
    earlyExamMonths: LICENSE_EARLY_ENROLL_MONTHS,
    prerequisiteCategory: null,
  },
  A2: {
    code: 'A2',
    shortLabel: 'Kat. A2',
    displayCode: 'A2',
    title: 'Kategoria A2',
    vehicleLabel: 'Motocykle średnie do 35 kW',
    description:
      'Motocykle o mocy do 35 kW (do 48 KM). Wymagany zdany egzamin teoretyczny i praktyczny WORD (od 17 lat i 9 mies.).',
    minAgeYears: 18,
    earlyExamMonths: LICENSE_EARLY_ENROLL_MONTHS,
    prerequisiteCategory: null,
  },
  A: {
    code: 'A',
    shortLabel: 'Kat. A',
    displayCode: 'A',
    title: 'Kategoria A',
    vehicleLabel: 'Wszystkie motocykle bez limitu mocy',
    description:
      'Motocykle bez ograniczeń pojemności i mocy (od 24 lat; podejście do egzaminu od 23 lat i 9 mies.).',
    minAgeYears: 24,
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
      'Samochody osobowe i busy do 3,5 t DMC. Egzamin państwowy (teoria + praktyka) dostępny od 17 lat i 9 mies.; dokument aktywuje się w 18. urodziny.',
    minAgeYears: 18,
    earlyExamMonths: LICENSE_EARLY_ENROLL_MONTHS,
    prerequisiteCategory: null,
  },
  C: {
    code: 'C',
    shortLabel: 'Kat. C',
    displayCode: 'C',
    title: 'Kategoria C',
    vehicleLabel: 'Ciężarówka powyżej 3,5 t (rozłączona)',
    description:
      'Samochody ciężarowe powyżej 3,5 t DMC (pojazd ciężarowy bez naczepy, wymaga kat. B). Wymagający i drogi egzamin na placu WORD: łuk, górka, parkowanie skośne oraz dokowanie pod rampę (od 18 lat).',
    minAgeYears: 18,
    earlyExamMonths: 0,
    prerequisiteCategory: 'B',
  },
  CE: {
    code: 'CE',
    shortLabel: 'Kat. C+E',
    displayCode: 'C+E',
    title: 'Kategoria C+E',
    vehicleLabel: 'Ciągnik siodłowy z naczepą',
    description:
      'Zestawy członowe do 40 t (wymaga kat. C). Wymagający i drogi egzamin na placu WORD: sprzęganie ciągnika z naczepą, łuk, parkowanie zestawem oraz cofanie z naczepą pod rampę (od 18 lat).',
    minAgeYears: 18,
    earlyExamMonths: 0,
    prerequisiteCategory: 'C',
  },
  D: {
    code: 'D',
    shortLabel: 'Kat. D',
    displayCode: 'D',
    title: 'Kategoria D',
    vehicleLabel: 'Autobusy i przewóz osób',
    description:
      'Autobusy przeznaczone do przewozu osób (wymaga kat. B). Teoria + praktyka WORD dostępne od 23 lat i 9 mies.',
    minAgeYears: 24,
    earlyExamMonths: LICENSE_EARLY_ENROLL_MONTHS,
    prerequisiteCategory: 'B',
  },
};

export const DRIVING_LICENSE_CATEGORY_ORDER: DrivingLicenseCategoryCode[] = [
  'AM',
  'A1',
  'A2',
  'A',
  'B',
  'C',
  'CE',
  'D',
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

export { getZabkaItemById } from './realEstate';


