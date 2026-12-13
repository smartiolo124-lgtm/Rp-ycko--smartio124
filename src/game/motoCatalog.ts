import type {
  MotoConfiguredBuild,
  MotoEvTechSpecs,
  MotoLicenseCategory,
  MotoStoreSource,
  MotoStrokeType,
  MotoVehicleCategory,
} from './types';

export interface MotoEngineOption {
  id: string;
  label: string;
  displacementCc: number;
  strokeType: MotoStrokeType;
  hp: number;
  kw: number;
  torqueNm: number;
  topSpeedKmh: number;
  weightDeltaKg: number;
  fuelConsumptionLabel: string;
  priceOverridePln?: number;
  priceDeltaPln?: number;
  hasHomologation: boolean;
  homologationCategory: string;
  canRegisterInPoland: boolean;
  requiredLicense: MotoLicenseCategory;
  approximate: boolean;
}

export interface MotoColorOption {
  id: string;
  name: string;
  hex: string;
  accentHex: string;
  priceDelta: number;
}

export interface MotoEquipmentPack {
  id: string;
  name: string;
  description: string;
  price: number;
  categoryScope: 'all' | 'ev' | 'escooter' | 'ice' | 'offroad' | 'road';
  topSpeedBonusKmh?: number;
  weightDeltaKg?: number;
  enablesStreetHomologation?: boolean;
}

export interface MotoAccessorySpec {
  id: string;
  name: string;
  category: 'Kaski' | 'Rękawice' | 'Ochraniacze i kombinezony' | 'Zabezpieczenia' | 'Sakwy i kufry' | 'Ładowarki i akumulatory';
  storeScope: 'both' | 'emobility' | 'motocenter';
  price: number;
  promoPrice?: number;
  shortDesc: string;
  accentHex: string;
}

export interface MotoServiceSpec {
  id:
    | 'oil_filter'
    | 'tires'
    | 'engine_overhaul'
    | 'brakes'
    | 'suspension'
    | 'diagnostics'
    | 'battery_replace'
    | 'charger_repair'
    | 'tech_inspection'
    | 'engine_swap';
  name: string;
  description: string;
  basePricePln: number;
  durationMinutes: number;
  appliesTo: 'all' | 'ice' | 'ev';
}

export interface MotoCatalogModel {
  id: string;
  storeSource: MotoStoreSource;
  category: MotoVehicleCategory;
  categoryLabel: string;
  brand: string;
  modelName: string;
  basePrice: number;
  promoPrice?: number;
  promoTag?: string;
  isElectric: boolean;
  baseWeightKg: number;
  frameChassisGroup:
    | 'escooter_urban'
    | 'escooter_offroad'
    | 'ev_light_moto'
    | 'ev_full_mx'
    | 'moto_125'
    | 'moto_adv_mid'
    | 'moto_naked_sport'
    | 'moto_superbike'
    | 'quad_entry'
    | 'quad_utility'
    | 'cross_pit'
    | 'cross_full'
    | 'enduro_full';
  description: string;
  defaultColorId: string;
  colors: MotoColorOption[];
  evSpecs?: MotoEvTechSpecs;
  defaultEngine?: MotoEngineOption;
  engineOptions?: MotoEngineOption[];
  supportsDualStrokeToggle?: boolean;
  initialStock: number;
}

export const MOTO_COLORS_BY_ID: Record<string, MotoColorOption> = {
  obsidian_black: { id: 'obsidian_black', name: 'Czarny Mat / Obsidian', hex: '#1e293b', accentHex: '#64748b', priceDelta: 0 },
  titanium_silver: { id: 'titanium_silver', name: 'Tytanowy Srebrny', hex: '#94a3b8', accentHex: '#334155', priceDelta: 0 },
  racing_blue: { id: 'racing_blue', name: 'Yamaha Racing Blue', hex: '#1d4ed8', accentHex: '#0f172a', priceDelta: 450 },
  crimson_red: { id: 'crimson_red', name: 'Ducati / Honda Red', hex: '#dc2626', accentHex: '#18181b', priceDelta: 550 },
  ktm_orange: { id: 'ktm_orange', name: 'Factory Orange', hex: '#ea580c', accentHex: '#1e293b', priceDelta: 490 },
  kawasaki_lime: { id: 'kawasaki_lime', name: 'KRT Lime Green', hex: '#65a30d', accentHex: '#111827', priceDelta: 490 },
  pearl_white: { id: 'pearl_white', name: 'Alpejska Biel', hex: '#f1f5f9', accentHex: '#334155', priceDelta: 350 },
  desert_sand: { id: 'desert_sand', name: 'Pustynny Piasek', hex: '#b45309', accentHex: '#27272a', priceDelta: 590 },
  cyan_volt: { id: 'cyan_volt', name: 'Volt Cyan / Neon', hex: '#0891b2', accentHex: '#0f172a', priceDelta: 390 },
  forest_olive: { id: 'forest_olive', name: 'Oliwkowy Camo ATV', hex: '#3f6212', accentHex: '#1c1917', priceDelta: 400 },
};

const pickColors = (ids: string[]): MotoColorOption[] =>
  ids.map((id) => MOTO_COLORS_BY_ID[id]).filter(Boolean);

export const MOTO_EQUIPMENT_PACKS: MotoEquipmentPack[] = [
  {
    id: 'pack_street_homologation',
    name: 'Zestaw Homologacyjny Drogowy (L1e / L3e)',
    description: 'Lusterka, kierunkowskazy LED, stelaż tablicy, oświetlenie E-mark i karta homologacji CoC do rejestracji w Polsce.',
    price: 1650,
    categoryScope: 'offroad',
    enablesStreetHomologation: true,
    weightDeltaKg: 3,
  },
  {
    id: 'pack_ev_fast_charger',
    name: 'Ładowarka Szybka GaN 10A + Złącze BMS Pro',
    description: 'Skraca czas ładowania akumulatora o ok. 35% z ochroną termiczną ogniw.',
    price: 790,
    categoryScope: 'ev',
  },
  {
    id: 'pack_escooter_offroad_tires',
    name: 'Pakiet Opon Terenowych + Amortyzacja Hydro',
    description: 'Wzmacniane opony bezdętkowe oraz regulacja tłumienia pod wyboiste ścieżki.',
    price: 540,
    categoryScope: 'escooter',
    weightDeltaKg: 1.5,
  },
  {
    id: 'pack_abs_crash_bars',
    name: 'Gmole ochronne + Crash-pady + Osłona silnika',
    description: 'Stalowa klatka ochronna ramy, osłona chłodnicy i aluminiowa płyta pod silnik.',
    price: 1190,
    categoryScope: 'ice',
    weightDeltaKg: 4,
  },
  {
    id: 'pack_touring_cases',
    name: 'Pakiet Turystyczny: Kufry boczne + Szyba wysoka',
    description: 'Zestaw kufrów aluminiowych 64L, podgrzewane manetki i wysoka szyba turystyczna.',
    price: 2290,
    categoryScope: 'road',
    weightDeltaKg: 7,
  },
  {
    id: 'pack_exhaust_sport',
    name: 'Układ wydechowy Titanium Slip-On + Mapa ECU',
    description: 'Lżejszy tłumik tytanowy, basowe brzmienie i lepsza reakcja na gaz (+ok. 6 km/h).',
    price: 1990,
    categoryScope: 'ice',
    topSpeedBonusKmh: 6,
    weightDeltaKg: -2,
  },
  {
    id: 'pack_winch_led_atv',
    name: 'Wyciągarka 3000 lbs + Listwa LED + Hak T3b',
    description: 'Wciągarka z liną syntetyczną, belka LED dalekosiężna i zaczep do przyczepy.',
    price: 1850,
    categoryScope: 'offroad',
    weightDeltaKg: 9,
  },
];

export const MOTO_ACCESSORIES_CATALOG: MotoAccessorySpec[] = [
  {
    id: 'acc_helmet_integral',
    name: 'Kask Integralny Carbon ECE 22.06',
    category: 'Kaski',
    storeScope: 'both',
    price: 899,
    promoPrice: 749,
    shortDesc: 'Skorupa kompozytowa, blenda przeciwsłoneczna i Pinlock w zestawie.',
    accentHex: '#ef4444',
  },
  {
    id: 'acc_helmet_enduro',
    name: 'Kask Cross/Enduro MIPS + Gogle Iridium',
    category: 'Kaski',
    storeScope: 'both',
    price: 799,
    shortDesc: 'System ochrony rotacyjnej MIPS, daszek regulowany i gogle anty-fog.',
    accentHex: '#f97316',
  },
  {
    id: 'acc_gloves_kevlar',
    name: 'Rękawice Motocyklowe Skóra + Kevlar',
    category: 'Rękawice',
    storeScope: 'both',
    price: 279,
    shortDesc: 'Twarde ochraniacze kostek TPU i obsługa ekranu dotykowego telefonu.',
    accentHex: '#334155',
  },
  {
    id: 'acc_suit_cordura',
    name: 'Kombinezon / Zestaw Tekstylny Cordura 600D',
    category: 'Ochraniacze i kombinezony',
    storeScope: 'motocenter',
    price: 1499,
    promoPrice: 1249,
    shortDesc: 'Wypinana membrana przeciwdeszczowa i komplet protektorów Level 2.',
    accentHex: '#1d4ed8',
  },
  {
    id: 'acc_armor_jacket',
    name: 'Zbroja Cross / Buzer + Nakolanniki Zawiasowe',
    category: 'Ochraniacze i kombinezony',
    storeScope: 'both',
    price: 689,
    shortDesc: 'Lekka siatka z ochraniaczem pleców, klatki, barków oraz łokci.',
    accentHex: '#ea580c',
  },
  {
    id: 'acc_ulock_gps',
    name: 'U-Lock Hartowany 16mm + Lokalizator GPS Alarm',
    category: 'Zabezpieczenia',
    storeScope: 'both',
    price: 449,
    promoPrice: 369,
    shortDesc: 'Syrena 110 dB i powiadomienie na telefon w razie próby kradzieży.',
    accentHex: '#10b981',
  },
  {
    id: 'acc_chain_abus',
    name: 'Łańcuch Zabezpieczający 12mm + Kłódka Granit',
    category: 'Zabezpieczenia',
    storeScope: 'motocenter',
    price: 549,
    shortDesc: 'Stal hartowana odporna na nożyce i zamrażanie.',
    accentHex: '#475569',
  },
  {
    id: 'acc_topcase_48l',
    name: 'Kufer Centralny Aluminium 48L + Płyta Montażowa',
    category: 'Sakwy i kufry',
    storeScope: 'motocenter',
    price: 949,
    shortDesc: 'Mieści kask integralny, wodoszczelna uszczelka, zamek ze stali.',
    accentHex: '#64748b',
  },
  {
    id: 'acc_scooter_bag_ev',
    name: 'Torba Wodoodporna na Kierownicę 4L EVA',
    category: 'Sakwy i kufry',
    storeScope: 'emobility',
    price: 129,
    shortDesc: 'Szybki montaż do hulajnogi elektrycznej oraz crossa EV.',
    accentHex: '#06b6d4',
  },
  {
    id: 'acc_charger_72v_pro',
    name: 'Ładowarka Inteligentna 60V/72V 8A OLED',
    category: 'Ładowarki i akumulatory',
    storeScope: 'emobility',
    price: 599,
    promoPrice: 499,
    shortDesc: 'Regulacja prądu ładowania i funkcja trybu przechowywania 80%.',
    accentHex: '#0ea5e9',
  },
  {
    id: 'acc_battery_pack_ext',
    name: 'Dodatkowy Akumulator Zewnętrzny 48V 15Ah',
    category: 'Ładowarki i akumulatory',
    storeScope: 'emobility',
    price: 1390,
    shortDesc: 'Zwiększa zasięg wybranych hulajnóg i lekkich pojazdów EV o ~45%.',
    accentHex: '#22c55e',
  },
];

export const MOTO_SERVICE_CATALOG: MotoServiceSpec[] = [
  {
    id: 'oil_filter',
    name: 'Wymiana oleju + filtra i smarowanie napędu',
    description: 'Pełen serwis olejowy (Motul 10W-40 / 2T), filtr oleju, naciąg i smarowanie łańcucha.',
    basePricePln: 290,
    durationMinutes: 90,
    appliesTo: 'ice',
  },
  {
    id: 'tires',
    name: 'Wymiana opon + wyważanie kół',
    description: 'Nowe opony szosowe, kostka Enduro/MX lub wzmacniane bezdętkowe do hulajnogi EV.',
    basePricePln: 540,
    durationMinutes: 120,
    appliesTo: 'all',
  },
  {
    id: 'brakes',
    name: 'Serwis hamulców (klocki, tarcze, płyn DOT4)',
    description: 'Wymiana klocków przód/tył, odpowietrzenie układu i pomiar bicia tarcz.',
    basePricePln: 360,
    durationMinutes: 90,
    appliesTo: 'all',
  },
  {
    id: 'suspension',
    name: 'Regulacja i serwis zawieszenia USD / amortyzatora',
    description: 'Wymiana uszczelniaczy lag, oleju w przednim widelcu i ustawienie ugięcia SAG.',
    basePricePln: 620,
    durationMinutes: 180,
    appliesTo: 'all',
  },
  {
    id: 'diagnostics',
    name: 'Komputerowa diagnostyka ECU / BMS',
    description: 'Odczyt błędów wtrysku lub kontrolera EV, test ogniw baterii i aktualizacja map.',
    basePricePln: 190,
    durationMinutes: 45,
    appliesTo: 'all',
  },
  {
    id: 'engine_overhaul',
    name: 'Remont jednostki napędowej (tłok / zawory / rozrząd)',
    description: 'Regeneracja góry silnika, regulacja luzów zaworowych, uszczelki i dotarcie.',
    basePricePln: 1650,
    durationMinutes: 480,
    appliesTo: 'ice',
  },
  {
    id: 'battery_replace',
    name: 'Regeneracja / wymiana pakietu baterii EV',
    description: 'Przywrócenie kondycji baterii (SOH -> 100%) nowymi ogniwami 21700.',
    basePricePln: 1950,
    durationMinutes: 240,
    appliesTo: 'ev',
  },
  {
    id: 'charger_repair',
    name: 'Naprawa układu ładowania i portu BMS',
    description: 'Naprawa przetwornicy, gniazda ładowania oraz balanserów baterii.',
    basePricePln: 340,
    durationMinutes: 120,
    appliesTo: 'ev',
  },
  {
    id: 'tech_inspection',
    name: 'Okresowe badanie techniczne SKP (Motocykl / Quad / L1e)',
    description: 'Przedłużenie ważności przeglądu technicznego o 12 miesięcy (wymagane na drogach publicznych).',
    basePricePln: 99,
    durationMinutes: 45,
    appliesTo: 'all',
  },
  {
    id: 'engine_swap',
    name: 'Swap silnika (wymiana na mocniejszą lub mniejszą jednostkę)',
    description: 'Montaż fabrycznie dopasowanego silnika do danej ramy wraz z aktualizacją homologacji i dokumentacji.',
    basePricePln: 1400,
    durationMinutes: 360,
    appliesTo: 'ice',
  },
];

const mkEng = (
  id: string,
  cc: number,
  stroke: MotoStrokeType,
  hp: number,
  torqueNm: number,
  topSpeedKmh: number,
  fuelL: string,
  homologation: { has: boolean; cat: string; reg: boolean; lic: MotoLicenseCategory },
  priceOpts: { override?: number; delta?: number },
  approximate = true
): MotoEngineOption => ({
  id,
  label: `${cc} cm³ (${stroke}) · ok. ${hp} KM`,
  displacementCc: cc,
  strokeType: stroke,
  hp,
  kw: Math.round((hp / 1.3596) * 10) / 10,
  torqueNm,
  topSpeedKmh,
  weightDeltaKg: cc >= 650 ? 12 : cc >= 300 ? 4 : cc <= 110 ? -6 : 0,
  fuelConsumptionLabel: `${approximate ? 'ok. ' : ''}${fuelL} l / 100 km`,
  priceOverridePln: priceOpts.override,
  priceDeltaPln: priceOpts.delta,
  hasHomologation: homologation.has,
  homologationCategory: homologation.cat,
  canRegisterInPoland: homologation.reg,
  requiredLicense: homologation.lic,
  approximate,
});

// Shared budget quad displacement tier variants matching exact prompt guidance:
// 50 cc -> 3 499, 110 -> 4 499, 125 -> 5 499, 150 -> 6 499, 200 -> 7 999, 250 -> 8 999, 300 -> 10 999 zł
const BUDGET_QUAD_ENGINES: MotoEngineOption[] = [
  mkEng('q_50_4t', 50, '4T', 4, 4, 45, '2.2', { has: true, cat: 'L6e / AM', reg: true, lic: 'AM' }, { override: 3499 }),
  mkEng('q_110_4t', 110, '4T', 7, 7, 55, '2.8', { has: false, cat: 'Brak (Teren / Off-road)', reg: false, lic: 'Bez prawa jazdy (14+ / DDR)' }, { override: 4499 }),
  mkEng('q_125_4t', 125, '4T', 9, 9, 62, '3.1', { has: false, cat: 'Brak (Teren / Off-road)', reg: false, lic: 'Bez prawa jazdy (14+ / DDR)' }, { override: 5499 }),
  mkEng('q_150_4t', 150, '4T', 11, 11, 68, '3.5', { has: true, cat: 'L7e / B', reg: true, lic: 'B' }, { override: 6499 }),
  mkEng('q_200_4t', 200, '4T', 15, 14, 75, '4.0', { has: true, cat: 'T3b / L7e', reg: true, lic: 'B' }, { override: 7999 }, false),
  mkEng('q_250_4t', 250, '4T', 19, 18, 84, '4.5', { has: true, cat: 'T3b / L7e', reg: true, lic: 'B' }, { override: 8999 }),
  mkEng('q_300_4t', 300, '4T', 24, 22, 92, '5.1', { has: true, cat: 'T3b / L7e', reg: true, lic: 'B' }, { override: 10999 }),
];

const MOTO_125_ENGINES = (basePrice: number, baseHp: number): MotoEngineOption[] => [
  mkEng('m_50_2t', 50, '2T', 5, 5, 45, '2.6', { has: true, cat: 'L1e-B (Motorower)', reg: true, lic: 'AM' }, { override: Math.max(6999, basePrice - 2200) }),
  mkEng('m_125_4t', 125, '4T', baseHp, Math.round(baseHp * 0.9), 108 + baseHp, '2.4', { has: true, cat: 'L3e-A1', reg: true, lic: 'A1' }, { override: basePrice }, false),
  mkEng('m_250_4t', 250, '4T', Math.round(baseHp * 1.75), 21, 136, '3.2', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: basePrice + 3800 }),
];

export const MOTO_CATALOG: MotoCatalogModel[] = [
  // =========================================================================
  // E-MOBILITY (www.emobility.pl) — 11 HULAJNÓG ELEKTRYCZNYCH
  // =========================================================================
  {
    id: 'xiaomi_4_lite',
    storeSource: 'emobility',
    category: 'escooter',
    categoryLabel: 'Hulajnoga elektryczna',
    brand: 'Xiaomi',
    modelName: 'Xiaomi Scooter 4 Lite',
    basePrice: 1499,
    isElectric: true,
    baseWeightKg: 15.6,
    frameChassisGroup: 'escooter_urban',
    description: 'Lekka hulajnoga miejska do codziennych dojazdów. Składana konstrukcja i intuicyjny panel LED.',
    defaultColorId: 'obsidian_black',
    colors: pickColors(['obsidian_black', 'titanium_silver']),
    initialStock: 14,
    evSpecs: {
      nominalPowerW: 300,
      peakPowerW: 600,
      batteryVoltageV: 36,
      batteryCapacityWh: 187,
      rangeKm: 20,
      topSpeedKmh: 20,
      chargingTimeHours: '4.5 godz.',
      weightKg: 15.6,
      driveType: 'Silnik bezszczotkowy w kole przednim (FWD)',
      homologationCategory: 'Hulajnoga UTO (PoRD art. 2 pkt 47b)',
      hasHomologation: true,
      canRegisterInPoland: false,
      requiredLicense: 'Bez prawa jazdy (14+ / DDR)',
    },
  },
  {
    id: 'xiaomi_4',
    storeSource: 'emobility',
    category: 'escooter',
    categoryLabel: 'Hulajnoga elektryczna',
    brand: 'Xiaomi',
    modelName: 'Xiaomi Scooter 4',
    basePrice: 1899,
    promoPrice: 1749,
    promoTag: 'Bestseller Miasto',
    isElectric: true,
    baseWeightKg: 17.2,
    frameChassisGroup: 'escooter_urban',
    description: 'Popularna hulajnoga na 10-calowych oponach z wyższym zasięgiem i hamulcem tarczowym.',
    defaultColorId: 'obsidian_black',
    colors: pickColors(['obsidian_black', 'titanium_silver']),
    initialStock: 11,
    evSpecs: {
      nominalPowerW: 300,
      peakPowerW: 600,
      batteryVoltageV: 36,
      batteryCapacityWh: 275,
      rangeKm: 35,
      topSpeedKmh: 20,
      chargingTimeHours: '5 godz.',
      weightKg: 17.2,
      driveType: 'Napęd na przednie koło + E-ABS',
      homologationCategory: 'Hulajnoga UTO (zgodna z PL)',
      hasHomologation: true,
      canRegisterInPoland: false,
      requiredLicense: 'Bez prawa jazdy (14+ / DDR)',
    },
  },
  {
    id: 'xiaomi_4_pro',
    storeSource: 'emobility',
    category: 'escooter',
    categoryLabel: 'Hulajnoga elektryczna',
    brand: 'Xiaomi',
    modelName: 'Xiaomi Scooter 4 Pro',
    basePrice: 2499,
    isElectric: true,
    baseWeightKg: 17.0,
    frameChassisGroup: 'escooter_urban',
    description: 'Wzmocniona rama aluminiowa, opony samouszczelniające DuraGel i bateria 446 Wh.',
    defaultColorId: 'obsidian_black',
    colors: pickColors(['obsidian_black', 'crimson_red']),
    initialStock: 8,
    evSpecs: {
      nominalPowerW: 350,
      peakPowerW: 700,
      batteryVoltageV: 42,
      batteryCapacityWh: 446,
      rangeKm: 55,
      topSpeedKmh: 20,
      chargingTimeHours: '6.5 godz.',
      weightKg: 17.0,
      driveType: 'Napęd bezpośredni na koło (DuraGel 10")',
      homologationCategory: 'Hulajnoga UTO (zgodna z PL)',
      hasHomologation: true,
      canRegisterInPoland: false,
      requiredLicense: 'Bez prawa jazdy (14+ / DDR)',
    },
  },
  {
    id: 'segway_e2_plus',
    storeSource: 'emobility',
    category: 'escooter',
    categoryLabel: 'Hulajnoga elektryczna',
    brand: 'Segway',
    modelName: 'Segway Ninebot E2 Plus',
    basePrice: 1699,
    isElectric: true,
    baseWeightKg: 14.4,
    frameChassisGroup: 'escooter_urban',
    description: 'Nowoczesna hulajnoga z deską surfing-style, bezobsługowymi oponami Hollow i wodoodpornością IPX4.',
    defaultColorId: 'obsidian_black',
    colors: pickColors(['obsidian_black', 'ktm_orange']),
    initialStock: 10,
    evSpecs: {
      nominalPowerW: 300,
      peakPowerW: 500,
      batteryVoltageV: 21.6,
      batteryCapacityWh: 220,
      rangeKm: 25,
      topSpeedKmh: 20,
      chargingTimeHours: '7.5 godz.',
      weightKg: 14.4,
      driveType: 'Silnik piastowy FWD',
      homologationCategory: 'Hulajnoga UTO (zgodna z PL)',
      hasHomologation: true,
      canRegisterInPoland: false,
      requiredLicense: 'Bez prawa jazdy (14+ / DDR)',
    },
  },
  {
    id: 'segway_f2',
    storeSource: 'emobility',
    category: 'escooter',
    categoryLabel: 'Hulajnoga elektryczna',
    brand: 'Segway',
    modelName: 'Segway Ninebot F2',
    basePrice: 2299,
    isElectric: true,
    baseWeightKg: 17.2,
    frameChassisGroup: 'escooter_urban',
    description: 'Wyposażona w kierunkowskazy, system kontroli trakcji TCS i aplikację Apple Find My.',
    defaultColorId: 'obsidian_black',
    colors: pickColors(['obsidian_black', 'titanium_silver']),
    initialStock: 9,
    evSpecs: {
      nominalPowerW: 400,
      peakPowerW: 800,
      batteryVoltageV: 36,
      batteryCapacityWh: 367,
      rangeKm: 40,
      topSpeedKmh: 20,
      chargingTimeHours: '6.5 godz.',
      weightKg: 17.2,
      driveType: 'Silnik tylny RWD + TCS',
      homologationCategory: 'Hulajnoga UTO (zgodna z PL)',
      hasHomologation: true,
      canRegisterInPoland: false,
      requiredLicense: 'Bez prawa jazdy (14+ / DDR)',
    },
  },
  {
    id: 'kukirin_g2',
    storeSource: 'emobility',
    category: 'escooter',
    categoryLabel: 'Hulajnoga elektryczna',
    brand: 'Kukirin',
    modelName: 'Kukirin G2',
    basePrice: 3499,
    promoPrice: 3199,
    promoTag: '-300 zł',
    isElectric: true,
    baseWeightKg: 26.0,
    frameChassisGroup: 'escooter_offroad',
    description: 'Mocna hulajnoga terenowo-miejska z amortyzacją wahaczową i dotykowym kokpitem.',
    defaultColorId: 'obsidian_black',
    colors: pickColors(['obsidian_black', 'ktm_orange']),
    initialStock: 7,
    evSpecs: {
      nominalPowerW: 800,
      peakPowerW: 1200,
      batteryVoltageV: 48,
      batteryCapacityWh: 720,
      rangeKm: 55,
      topSpeedKmh: 45,
      chargingTimeHours: '8 godz.',
      weightKg: 26.0,
      driveType: 'Silnik tylny RWD + zawieszenie wahaczowe',
      homologationCategory: 'Poza UTO (masa >20 kg / Vmax >20 km/h · tryb prywatny/teren)',
      hasHomologation: false,
      canRegisterInPoland: false,
      requiredLicense: 'AM',
    },
  },
  {
    id: 'kukirin_g2_max',
    storeSource: 'emobility',
    category: 'escooter',
    categoryLabel: 'Hulajnoga elektryczna',
    brand: 'Kukirin',
    modelName: 'Kukirin G2 Max',
    basePrice: 4499,
    isElectric: true,
    baseWeightKg: 31.0,
    frameChassisGroup: 'escooter_offroad',
    description: 'Dalekosiężna hulajnoga z baterią 20 Ah, odpinanym siodełkiem w zestawie i dużymi kołami 10".',
    defaultColorId: 'obsidian_black',
    colors: pickColors(['obsidian_black', 'ktm_orange']),
    initialStock: 6,
    evSpecs: {
      nominalPowerW: 1000,
      peakPowerW: 1400,
      batteryVoltageV: 48,
      batteryCapacityWh: 960,
      rangeKm: 80,
      topSpeedKmh: 55,
      chargingTimeHours: '10 godz.',
      weightKg: 31.0,
      driveType: 'Mocny silnik tylny RWD 1000W',
      homologationCategory: 'Teren / prywatny (brak homologacji UTO >20 km/h)',
      hasHomologation: false,
      canRegisterInPoland: false,
      requiredLicense: 'AM',
    },
  },
  {
    id: 'kukirin_g3_pro',
    storeSource: 'emobility',
    category: 'escooter',
    categoryLabel: 'Hulajnoga elektryczna',
    brand: 'Kukirin',
    modelName: 'Kukirin G3 Pro',
    basePrice: 6499,
    isElectric: true,
    baseWeightKg: 39.6,
    frameChassisGroup: 'escooter_offroad',
    description: 'Dwa silniki po 1200W każdy, hydrauliczne hamulce tarczowe i wyjmowana bateria 52V.',
    defaultColorId: 'obsidian_black',
    colors: pickColors(['obsidian_black', 'ktm_orange']),
    initialStock: 5,
    evSpecs: {
      nominalPowerW: 2400,
      peakPowerW: 3200,
      batteryVoltageV: 52,
      batteryCapacityWh: 1206,
      rangeKm: 80,
      topSpeedKmh: 65,
      chargingTimeHours: '6 godz. (dual port)',
      weightKg: 39.6,
      driveType: 'Napęd 2x2 AWD (2 × 1200W)',
      homologationCategory: 'Sport / Off-road (wymaga trybu 20 km/h na terenie zamk.)',
      hasHomologation: false,
      canRegisterInPoland: false,
      requiredLicense: 'A1',
    },
  },
  {
    id: 'kukirin_g4',
    storeSource: 'emobility',
    category: 'escooter',
    categoryLabel: 'Hulajnoga elektryczna',
    brand: 'Kukirin',
    modelName: 'Kukirin G4',
    basePrice: 7499,
    promoPrice: 6999,
    promoTag: 'Okazja EV',
    isElectric: true,
    baseWeightKg: 37.0,
    frameChassisGroup: 'escooter_offroad',
    description: 'Agresywna stylistyka, szerokie koła 11" typu vacuum oraz mocny silnik 2000W 60V.',
    defaultColorId: 'obsidian_black',
    colors: pickColors(['obsidian_black', 'ktm_orange', 'cyan_volt']),
    initialStock: 4,
    evSpecs: {
      nominalPowerW: 2000,
      peakPowerW: 2800,
      batteryVoltageV: 60,
      batteryCapacityWh: 1200,
      rangeKm: 75,
      topSpeedKmh: 70,
      chargingTimeHours: '10 godz.',
      weightKg: 37.0,
      driveType: 'Silnik piastowy RWD 2000W 60V',
      homologationCategory: 'Tor / Teren prywatny (brak homologacji drogowej)',
      hasHomologation: false,
      canRegisterInPoland: false,
      requiredLicense: 'A1',
    },
  },
  {
    id: 'dualtron_victor',
    storeSource: 'emobility',
    category: 'escooter',
    categoryLabel: 'Hulajnoga elektryczna',
    brand: 'Dualtron',
    modelName: 'Dualtron Victor',
    basePrice: 8999,
    isElectric: true,
    baseWeightKg: 32.0,
    frameChassisGroup: 'escooter_offroad',
    description: 'Koreańska legenda od Minimotors z ogniwami LG/Samsung, wyświetlaczem EY4 i hamulcami Zoom.',
    defaultColorId: 'obsidian_black',
    colors: pickColors(['obsidian_black', 'cyan_volt']),
    initialStock: 4,
    evSpecs: {
      nominalPowerW: 2600,
      peakPowerW: 4000,
      batteryVoltageV: 60,
      batteryCapacityWh: 1800,
      rangeKm: 90,
      topSpeedKmh: 80,
      chargingTimeHours: '8 godz.',
      weightKg: 32.0,
      driveType: 'Podwójny napęd 2x2 AWD (Minimotors)',
      homologationCategory: 'Sport / Off-road (bez homologacji drogowej)',
      hasHomologation: false,
      canRegisterInPoland: false,
      requiredLicense: 'A1',
    },
  },
  {
    id: 'dualtron_thunder_3',
    storeSource: 'emobility',
    category: 'escooter',
    categoryLabel: 'Hulajnoga elektryczna',
    brand: 'Dualtron',
    modelName: 'Dualtron Thunder 3',
    basePrice: 16999,
    isElectric: true,
    baseWeightKg: 51.0,
    frameChassisGroup: 'escooter_offroad',
    description: 'Hiper-hulajnoga 72V o mocy szczytowej 10 800 W, amortyzator skrętu w standardzie i zasięg do 125 km.',
    defaultColorId: 'obsidian_black',
    colors: pickColors(['obsidian_black', 'cyan_volt', 'crimson_red']),
    initialStock: 2,
    evSpecs: {
      nominalPowerW: 5000,
      peakPowerW: 10800,
      batteryVoltageV: 72,
      batteryCapacityWh: 2880,
      rangeKm: 125,
      topSpeedKmh: 100,
      chargingTimeHours: '10 godz.',
      weightKg: 51.0,
      driveType: 'Napęd 2x2 AWD Dual Hub + kontrolery 100A',
      homologationCategory: 'Ekstremalna / Tor zamknięty (brak homologacji PL)',
      hasHomologation: false,
      canRegisterInPoland: false,
      requiredLicense: 'A2',
    },
  },

  // =========================================================================
  // E-MOBILITY — 6 ELEKTRYCZNYCH MOTOCYKLI I CROSSÓW
  // =========================================================================
  {
    id: 'surron_light_bee_x',
    storeSource: 'emobility',
    category: 'electric_cross',
    categoryLabel: 'Elektryczny cross / motocykl',
    brand: 'Sur-Ron',
    modelName: 'Sur-Ron Light Bee X',
    basePrice: 19999,
    promoPrice: 18999,
    promoTag: '-1 000 zł',
    isElectric: true,
    baseWeightKg: 57,
    frameChassisGroup: 'ev_light_moto',
    description: 'Najpopularniejszy lekki cross elektryczny. Kuta rama aluminiowa, niska masa i błyskawiczny moment.',
    defaultColorId: 'obsidian_black',
    colors: pickColors(['obsidian_black', 'cyan_volt', 'crimson_red', 'kawasaki_lime']),
    initialStock: 6,
    evSpecs: {
      nominalPowerW: 3000,
      peakPowerW: 6000,
      batteryVoltageV: 60,
      batteryCapacityWh: 2400,
      rangeKm: 75,
      topSpeedKmh: 75,
      chargingTimeHours: '3.5 godz.',
      weightKg: 57,
      driveType: 'Silnik centralny PMSM + pasek i łańcuch 420',
      homologationCategory: 'L1e-B (opcja rejestracji na AM/B) lub Off-road',
      hasHomologation: true,
      canRegisterInPoland: true,
      requiredLicense: 'AM',
    },
  },
  {
    id: 'surron_ultra_bee',
    storeSource: 'emobility',
    category: 'electric_cross',
    categoryLabel: 'Elektryczny cross / motocykl',
    brand: 'Sur-Ron',
    modelName: 'Sur-Ron Ultra Bee',
    basePrice: 29999,
    isElectric: true,
    baseWeightKg: 85,
    frameChassisGroup: 'ev_full_mx',
    description: 'Średniej wielkości enduro elektryczne 12.5 kW z kontrolą trakcji SRTC i pełnowymiarowymi kołami.',
    defaultColorId: 'kawasaki_lime',
    colors: pickColors(['kawasaki_lime', 'obsidian_black', 'pearl_white']),
    initialStock: 4,
    evSpecs: {
      nominalPowerW: 6000,
      peakPowerW: 12500,
      batteryVoltageV: 74,
      batteryCapacityWh: 4070,
      rangeKm: 140,
      topSpeedKmh: 90,
      chargingTimeHours: '4 godz.',
      weightKg: 85,
      driveType: 'Napęd centralny PMSM + kontrola trakcji SRTC',
      homologationCategory: 'L3e-A1 (Homologacja drogowa PL 125cc eqv.)',
      hasHomologation: true,
      canRegisterInPoland: true,
      requiredLicense: 'A1',
    },
  },
  {
    id: 'talaria_sting_r',
    storeSource: 'emobility',
    category: 'electric_cross',
    categoryLabel: 'Elektryczny cross / motocykl',
    brand: 'Talaria',
    modelName: 'Talaria Sting R',
    basePrice: 21999,
    isElectric: true,
    baseWeightKg: 66,
    frameChassisGroup: 'ev_light_moto',
    description: 'Przekładnia olejowa zamiast paska, bateria 45Ah LG i moc szczytowa 8 kW (wersja MX4).',
    defaultColorId: 'obsidian_black',
    colors: pickColors(['obsidian_black', 'racing_blue', 'crimson_red']),
    initialStock: 5,
    evSpecs: {
      nominalPowerW: 4000,
      peakPowerW: 8000,
      batteryVoltageV: 60,
      batteryCapacityWh: 2700,
      rangeKm: 85,
      topSpeedKmh: 85,
      chargingTimeHours: '4 godz.',
      weightKg: 66,
      driveType: 'Przekładnia zębata w kąpieli olejowej + łańcuch',
      homologationCategory: 'L1e-B (wersja drogowa 45 km/h / odblok. teren)',
      hasHomologation: true,
      canRegisterInPoland: true,
      requiredLicense: 'AM',
    },
  },
  {
    id: 'talaria_dragon',
    storeSource: 'emobility',
    category: 'electric_cross',
    categoryLabel: 'Elektryczny cross / motocykl',
    brand: 'Talaria',
    modelName: 'Talaria Dragon',
    basePrice: 34999,
    isElectric: true,
    baseWeightKg: 103,
    frameChassisGroup: 'ev_full_mx',
    description: 'Potężna maszyna MX o mocy szczytowej 20.5 kW (ok. 28 KM), wyczynowym zawieszeniu i ramie kutej.',
    defaultColorId: 'obsidian_black',
    colors: pickColors(['obsidian_black', 'ktm_orange']),
    initialStock: 2,
    evSpecs: {
      nominalPowerW: 9000,
      peakPowerW: 20500,
      batteryVoltageV: 88,
      batteryCapacityWh: 4600,
      rangeKm: 110,
      topSpeedKmh: 110,
      chargingTimeHours: '3.5 godz.',
      weightKg: 103,
      driveType: 'Przekładnia wzmocniona + łańcuch 520 MX',
      homologationCategory: 'Brak homologacji (Wyłącznie tor / off-road)',
      hasHomologation: false,
      canRegisterInPoland: false,
      requiredLicense: 'A1',
    },
  },
  {
    id: 'eride_pro_ss',
    storeSource: 'emobility',
    category: 'electric_cross',
    categoryLabel: 'Elektryczny cross / motocykl',
    brand: 'E Ride',
    modelName: 'E Ride Pro SS',
    basePrice: 27999,
    promoPrice: 26499,
    promoTag: '72V Beast',
    isElectric: true,
    baseWeightKg: 63,
    frameChassisGroup: 'ev_light_moto',
    description: 'Instalacja 72V w lekkim nadwoziu, 12 kW mocy szczytowej i przyspieszenie 0–50 km/h w 2.3 s.',
    defaultColorId: 'obsidian_black',
    colors: pickColors(['obsidian_black', 'cyan_volt']),
    initialStock: 4,
    evSpecs: {
      nominalPowerW: 5000,
      peakPowerW: 12000,
      batteryVoltageV: 72,
      batteryCapacityWh: 2880,
      rangeKm: 90,
      topSpeedKmh: 97,
      chargingTimeHours: '3.5 godz.',
      weightKg: 63,
      driveType: 'Napęd centralny 72V + koło 19"/19"',
      homologationCategory: 'Brak homologacji drogowej (tryb teren / prywatny)',
      hasHomologation: false,
      canRegisterInPoland: false,
      requiredLicense: 'A1',
    },
  },
  {
    id: 'stark_varg',
    storeSource: 'emobility',
    category: 'electric_cross',
    categoryLabel: 'Elektryczny cross / motocykl',
    brand: 'Stark Future',
    modelName: 'Stark VARG',
    basePrice: 49999,
    isElectric: true,
    baseWeightKg: 118,
    frameChassisGroup: 'ev_full_mx',
    description: 'Najmocniejszy motocykl motocrossowy na świecie — aż 80 KM mocy szczytowej z programowalnymi mapami w telefonie.',
    defaultColorId: 'crimson_red',
    colors: pickColors(['crimson_red', 'pearl_white', 'obsidian_black']),
    initialStock: 2,
    evSpecs: {
      nominalPowerW: 25000,
      peakPowerW: 59000,
      batteryVoltageV: 360,
      batteryCapacityWh: 6500,
      rangeKm: 95,
      topSpeedKmh: 135,
      chargingTimeHours: '2 godz.',
      weightKg: 118,
      driveType: 'Silnik z włókna węglowego 360V + łańcuch 520',
      homologationCategory: 'Brak homologacji (Wyczynowy Motocross / Tor)',
      hasHomologation: false,
      canRegisterInPoland: false,
      requiredLicense: 'A2',
    },
  },

  // =========================================================================
  // MOTO CENTER — 8 MOTOCYKLI BUDŻETOWYCH I CHIŃSKICH
  // =========================================================================
  {
    id: 'zontes_zt125_u',
    storeSource: 'motocenter',
    category: 'motorcycle_budget',
    categoryLabel: 'Motocykl budżetowy / 125',
    brand: 'Zontes',
    modelName: 'Zontes ZT125-U',
    basePrice: 13999,
    isElectric: false,
    baseWeightKg: 148,
    frameChassisGroup: 'moto_125',
    description: 'Nowoczesny naked 125 cm³ z bezkluczykowym dostępem, LED-ami i pełnym ABS Bosch.',
    defaultColorId: 'obsidian_black',
    colors: pickColors(['obsidian_black', 'racing_blue', 'crimson_red']),
    initialStock: 5,
    defaultEngine: mkEng('zt125', 125, '4T', 14, 13, 114, '2.3', { has: true, cat: 'L3e-A1 (Kat. A1 / B 3 lata)', reg: true, lic: 'A1' }, { override: 13999 }, false),
    engineOptions: MOTO_125_ENGINES(13999, 14),
    supportsDualStrokeToggle: true,
  },
  {
    id: 'junak_rx_one_125',
    storeSource: 'motocenter',
    category: 'motorcycle_budget',
    categoryLabel: 'Motocykl budżetowy / 125',
    brand: 'Junak',
    modelName: 'Junak RX One 125',
    basePrice: 12999,
    promoPrice: 11999,
    promoTag: 'Z kuframi',
    isElectric: false,
    baseWeightKg: 158,
    frameChassisGroup: 'moto_125',
    description: 'Turystyczny Adventure 125 z kuframi w serii, gmolami i wysoką pozycją za kierownicą.',
    defaultColorId: 'racing_blue',
    colors: pickColors(['racing_blue', 'pearl_white', 'obsidian_black']),
    initialStock: 6,
    defaultEngine: mkEng('rx125', 125, '4T', 11, 10, 105, '2.5', { has: true, cat: 'L3e-A1 (Kat. A1 / B 3 lata)', reg: true, lic: 'A1' }, { override: 12999 }, false),
    engineOptions: MOTO_125_ENGINES(12999, 11),
  },
  {
    id: 'romet_adv_125',
    storeSource: 'motocenter',
    category: 'motorcycle_budget',
    categoryLabel: 'Motocykl budżetowy / 125',
    brand: 'Romet',
    modelName: 'Romet ADV 125',
    basePrice: 10999,
    isElectric: false,
    baseWeightKg: 145,
    frameChassisGroup: 'moto_125',
    description: 'Prosty i dzielny motocykl na polskie drogi powiatowe oraz szutry.',
    defaultColorId: 'titanium_silver',
    colors: pickColors(['titanium_silver', 'obsidian_black']),
    initialStock: 7,
    defaultEngine: mkEng('romet125', 125, '4T', 10, 9, 98, '2.4', { has: true, cat: 'L3e-A1 (Kat. A1 / B 3 lata)', reg: true, lic: 'A1' }, { override: 10999 }, false),
    engineOptions: MOTO_125_ENGINES(10999, 10),
  },
  {
    id: 'barton_gt_125',
    storeSource: 'motocenter',
    category: 'motorcycle_budget',
    categoryLabel: 'Motocykl budżetowy / 125',
    brand: 'Barton',
    modelName: 'Barton GT 125',
    basePrice: 9999,
    isElectric: false,
    baseWeightKg: 142,
    frameChassisGroup: 'moto_125',
    description: 'Najbardziej przystępny cenowo crossover 125 cm³ z wtryskiem EFI i pełnymi zegarami.',
    defaultColorId: 'crimson_red',
    colors: pickColors(['crimson_red', 'obsidian_black', 'pearl_white']),
    initialStock: 8,
    defaultEngine: mkEng('barton125', 125, '4T', 11, 10, 102, '2.3', { has: true, cat: 'L3e-A1 (Kat. A1 / B 3 lata)', reg: true, lic: 'A1' }, { override: 9999 }, false),
    engineOptions: MOTO_125_ENGINES(9999, 11),
  },
  {
    id: 'kove_450_rally',
    storeSource: 'motocenter',
    category: 'motorcycle_budget',
    categoryLabel: 'Motocykl Adventure / Rally',
    brand: 'Kove',
    modelName: 'Kove 450 Rally',
    basePrice: 32999,
    isElectric: false,
    baseWeightKg: 155,
    frameChassisGroup: 'moto_adv_mid',
    description: 'Lekki motocykl rajdowy inspirowany Dakarem, z dużym prześwitem i dwoma zbiornikami paliwa.',
    defaultColorId: 'pearl_white',
    colors: pickColors(['pearl_white', 'crimson_red']),
    initialStock: 3,
    defaultEngine: mkEng('kove450', 449, '4T', 42, 39, 170, '4.3', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 32999 }, false),
    engineOptions: [
      mkEng('kove300', 300, '4T', 30, 27, 148, '3.6', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 28999 }),
      mkEng('kove450', 449, '4T', 42, 39, 170, '4.3', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 32999 }, false),
      mkEng('kove500', 500, '4T', 51, 46, 178, '4.6', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 35499 }),
    ],
  },
  {
    id: 'cfmoto_450mt',
    storeSource: 'motocenter',
    category: 'motorcycle_budget',
    categoryLabel: 'Motocykl Adventure',
    brand: 'CFMOTO',
    modelName: 'CFMOTO 450MT',
    basePrice: 29999,
    promoPrice: 28499,
    promoTag: 'Hit ADV A2',
    isElectric: false,
    baseWeightKg: 185,
    frameChassisGroup: 'moto_adv_mid',
    description: 'Dwucylindrowe adventure na kołach 21"/18" z zawieszeniem KYB i wyłączanym ABS na tył.',
    defaultColorId: 'cyan_volt',
    colors: pickColors(['cyan_volt', 'titanium_silver', 'obsidian_black']),
    initialStock: 5,
    defaultEngine: mkEng('cf450mt', 449, '4T', 42, 42, 165, '4.1', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 29999 }, false),
    engineOptions: [
      mkEng('cf300mt', 300, '4T', 29, 25, 142, '3.4', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 24999 }),
      mkEng('cf450mt', 449, '4T', 42, 42, 165, '4.1', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 29999 }, false),
      mkEng('cf650mt_v', 650, '4T', 61, 56, 185, '4.9', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 33999 }),
    ],
  },
  {
    id: 'cfmoto_650mt',
    storeSource: 'motocenter',
    category: 'motorcycle_budget',
    categoryLabel: 'Motocykl Turystyczny',
    brand: 'CFMOTO',
    modelName: 'CFMOTO 650MT',
    basePrice: 36999,
    isElectric: false,
    baseWeightKg: 218,
    frameChassisGroup: 'moto_adv_mid',
    description: 'Szosowy turystyk z dwucylindrową jednostką 649 cm³ i kompletem kufrów Shad w opcji.',
    defaultColorId: 'racing_blue',
    colors: pickColors(['racing_blue', 'pearl_white', 'obsidian_black']),
    initialStock: 4,
    defaultEngine: mkEng('cf650mt', 649, '4T', 56, 54, 182, '4.8', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 36999 }, false),
    engineOptions: [
      mkEng('cf500mt', 500, '4T', 47, 45, 170, '4.3', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 32999 }),
      mkEng('cf650mt', 649, '4T', 56, 54, 182, '4.8', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 36999 }, false),
      mkEng('cf700mt', 700, '4T', 67, 60, 195, '5.1', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 39499 }),
    ],
  },
  {
    id: 'benelli_trk_502',
    storeSource: 'motocenter',
    category: 'motorcycle_budget',
    categoryLabel: 'Motocykl Adventure',
    brand: 'Benelli',
    modelName: 'Benelli TRK 502',
    basePrice: 27999,
    isElectric: false,
    baseWeightKg: 235,
    frameChassisGroup: 'moto_adv_mid',
    description: 'Włosko-chiński bestseller turystyczny idealnie mieszczący się w limicie 47 KM na kategorię A2.',
    defaultColorId: 'pearl_white',
    colors: pickColors(['pearl_white', 'titanium_silver', 'crimson_red']),
    initialStock: 5,
    defaultEngine: mkEng('trk502', 500, '4T', 47, 46, 170, '4.2', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 27999 }, false),
    engineOptions: [
      mkEng('trk250', 250, '4T', 26, 21, 138, '3.2', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 21999 }),
      mkEng('trk502', 500, '4T', 47, 46, 170, '4.2', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 27999 }, false),
      mkEng('trk700', 700, '4T', 70, 70, 192, '5.0', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 33999 }),
    ],
  },

  // =========================================================================
  // MOTO CENTER — 12 MOTOCYKLI MARKOWYCH
  // =========================================================================
  {
    id: 'yamaha_mt_125',
    storeSource: 'motocenter',
    category: 'motorcycle_brand',
    categoryLabel: 'Motocykl Naked 125',
    brand: 'Yamaha',
    modelName: 'Yamaha MT-125',
    basePrice: 25999,
    isElectric: false,
    baseWeightKg: 142,
    frameChassisGroup: 'moto_125',
    description: 'Hyper Naked z technologią zmiennych faz rozrządu VVA, widelcem USD 41 mm i sprzęgłem antyhoppingowym.',
    defaultColorId: 'cyan_volt',
    colors: pickColors(['cyan_volt', 'racing_blue', 'obsidian_black']),
    initialStock: 4,
    defaultEngine: mkEng('mt125', 125, '4T', 15, 11.5, 122, '2.1', { has: true, cat: 'L3e-A1 (Kat. A1 / B 3 lata)', reg: true, lic: 'A1' }, { override: 25999 }, false),
    engineOptions: MOTO_125_ENGINES(25999, 15),
  },
  {
    id: 'yamaha_mt_07',
    storeSource: 'motocenter',
    category: 'motorcycle_brand',
    categoryLabel: 'Motocykl Hyper Naked',
    brand: 'Yamaha',
    modelName: 'Yamaha MT-07',
    basePrice: 39999,
    promoPrice: 37999,
    promoTag: 'Bestseller',
    isElectric: false,
    baseWeightKg: 184,
    frameChassisGroup: 'moto_naked_sport',
    description: 'Legendarny dwucylindrowy silnik CP2 o niesamowitym momencie obrotowym od niskich obrotów.',
    defaultColorId: 'racing_blue',
    colors: pickColors(['racing_blue', 'obsidian_black', 'cyan_volt']),
    initialStock: 4,
    defaultEngine: mkEng('mt07', 689, '4T', 73, 67, 214, '4.3', { has: true, cat: 'L3e-A (opcja A2 35kW)', reg: true, lic: 'A' }, { override: 39999 }, false),
    engineOptions: [
      mkEng('mt_450', 450, '4T', 47, 43, 178, '3.6', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 34999 }),
      mkEng('mt07', 689, '4T', 73, 67, 214, '4.3', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 39999 }, false),
      mkEng('mt_900', 900, '4T', 119, 93, 238, '5.2', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 48999 }),
    ],
  },
  {
    id: 'yamaha_r7',
    storeSource: 'motocenter',
    category: 'motorcycle_brand',
    categoryLabel: 'Motocykl Supersport',
    brand: 'Yamaha',
    modelName: 'Yamaha R7',
    basePrice: 49999,
    isElectric: false,
    baseWeightKg: 188,
    frameChassisGroup: 'moto_naked_sport',
    description: 'Smukły sportowy motocykl z pełną owiewką R-Series, zawieszeniem KYB i hamulcami radialnymi.',
    defaultColorId: 'racing_blue',
    colors: pickColors(['racing_blue', 'obsidian_black', 'pearl_white']),
    initialStock: 3,
    defaultEngine: mkEng('r7', 689, '4T', 73, 67, 226, '4.4', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 49999 }, false),
    engineOptions: [
      mkEng('r7_400', 400, '4T', 46, 39, 185, '3.6', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 41999 }),
      mkEng('r7', 689, '4T', 73, 67, 226, '4.4', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 49999 }, false),
      mkEng('r7_1000', 1000, '4T', 195, 112, 299, '6.8', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 74999 }),
    ],
  },
  {
    id: 'honda_cb125r',
    storeSource: 'motocenter',
    category: 'motorcycle_brand',
    categoryLabel: 'Motocykl Neo Sports Cafe 125',
    brand: 'Honda',
    modelName: 'Honda CB125R',
    basePrice: 22999,
    isElectric: false,
    baseWeightKg: 130,
    frameChassisGroup: 'moto_125',
    description: 'Stylowy naked klasy 125 cm³ z widelcem Showa SFF-BP i bezkonkurencyjną jakością wykonania.',
    defaultColorId: 'crimson_red',
    colors: pickColors(['crimson_red', 'obsidian_black', 'racing_blue']),
    initialStock: 5,
    defaultEngine: mkEng('cb125r', 125, '4T', 15, 11.6, 120, '2.1', { has: true, cat: 'L3e-A1 (Kat. A1 / B 3 lata)', reg: true, lic: 'A1' }, { override: 22999 }, false),
    engineOptions: MOTO_125_ENGINES(22999, 15),
  },
  {
    id: 'honda_cb650r',
    storeSource: 'motocenter',
    category: 'motorcycle_brand',
    categoryLabel: 'Motocykl Four-Cylinder Naked',
    brand: 'Honda',
    modelName: 'Honda CB650R',
    basePrice: 42999,
    isElectric: false,
    baseWeightKg: 205,
    frameChassisGroup: 'moto_naked_sport',
    description: 'Jeden z ostatnich czterocylindrowych rzędowych nakedów w klasie średniej — aż 95 KM i opcja E-Clutch.',
    defaultColorId: 'crimson_red',
    colors: pickColors(['crimson_red', 'obsidian_black', 'forest_olive']),
    initialStock: 3,
    defaultEngine: mkEng('cb650r', 649, '4T', 95, 63, 228, '4.9', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 42999 }, false),
    engineOptions: [
      mkEng('cb500', 500, '4T', 47, 43, 182, '3.6', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 35999 }),
      mkEng('cb650r', 649, '4T', 95, 63, 228, '4.9', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 42999 }, false),
      mkEng('cb1000', 1000, '4T', 145, 104, 260, '6.1', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 58999 }),
    ],
  },
  {
    id: 'kawasaki_ninja_400',
    storeSource: 'motocenter',
    category: 'motorcycle_brand',
    categoryLabel: 'Motocykl Sportowy A2',
    brand: 'Kawasaki',
    modelName: 'Kawasaki Ninja 400',
    basePrice: 29999,
    isElectric: false,
    baseWeightKg: 168,
    frameChassisGroup: 'moto_naked_sport',
    description: 'Król kategorii A2 — lekki, precyzyjny w zakrętach i bardzo dynamiczny rzędowy dwucylindrowiec.',
    defaultColorId: 'kawasaki_lime',
    colors: pickColors(['kawasaki_lime', 'obsidian_black', 'pearl_white']),
    initialStock: 5,
    defaultEngine: mkEng('ninja400', 399, '4T', 45, 37, 191, '3.8', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 29999 }, false),
    engineOptions: [
      mkEng('ninja250', 250, '4T', 34, 23, 165, '3.2', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 24999 }),
      mkEng('ninja400', 399, '4T', 45, 37, 191, '3.8', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 29999 }, false),
      mkEng('ninja650', 650, '4T', 68, 64, 212, '4.5', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 37999 }),
    ],
  },
  {
    id: 'kawasaki_z900',
    storeSource: 'motocenter',
    category: 'motorcycle_brand',
    categoryLabel: 'Motocykl Supernaked',
    brand: 'Kawasaki',
    modelName: 'Kawasaki Z900',
    basePrice: 47999,
    promoPrice: 44999,
    promoTag: '-3 000 zł',
    isElectric: false,
    baseWeightKg: 212,
    frameChassisGroup: 'moto_superbike',
    description: 'Potężny czterocylindrowy rzędowy streetfighter 948 cm³ o mocy 125 KM z kontrolą trakcji KTRC.',
    defaultColorId: 'kawasaki_lime',
    colors: pickColors(['kawasaki_lime', 'obsidian_black', 'crimson_red']),
    initialStock: 3,
    defaultEngine: mkEng('z900', 948, '4T', 125, 99, 248, '5.7', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 47999 }, false),
    engineOptions: [
      mkEng('z650_v', 650, '4T', 68, 64, 210, '4.4', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 37999 }),
      mkEng('z900', 948, '4T', 125, 99, 248, '5.7', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 47999 }, false),
      mkEng('z1000_v', 1000, '4T', 142, 111, 262, '6.2', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 54999 }),
    ],
  },
  {
    id: 'ktm_duke_390',
    storeSource: 'motocenter',
    category: 'motorcycle_brand',
    categoryLabel: 'Motocykl Naked A2',
    brand: 'KTM',
    modelName: 'KTM Duke 390',
    basePrice: 29999,
    isElectric: false,
    baseWeightKg: 165,
    frameChassisGroup: 'moto_naked_sport',
    description: 'Corner Rocket z Cornering ABS, Quickshifterem+ i niezwykle ostrym prowadzeniem w mieście.',
    defaultColorId: 'ktm_orange',
    colors: pickColors(['ktm_orange', 'racing_blue', 'obsidian_black']),
    initialStock: 5,
    defaultEngine: mkEng('duke390', 399, '4T', 45, 39, 178, '3.4', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 29999 }, false),
    engineOptions: [
      mkEng('duke250', 250, '4T', 31, 25, 148, '3.0', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 24999 }),
      mkEng('duke390', 399, '4T', 45, 39, 178, '3.4', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 29999 }, false),
      mkEng('duke790_v', 700, '4T', 95, 87, 224, '4.8', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 43999 }),
    ],
  },
  {
    id: 'ktm_690_smc_r',
    storeSource: 'motocenter',
    category: 'motorcycle_brand',
    categoryLabel: 'Motocykl Supermoto',
    brand: 'KTM',
    modelName: 'KTM 690 SMC R',
    basePrice: 49999,
    isElectric: false,
    baseWeightKg: 147,
    frameChassisGroup: 'moto_naked_sport',
    description: 'Bezkompromisowe Supermoto z najmocniejszym seryjnym singlem LC4 (74 KM przy zaledwie 147 kg!).',
    defaultColorId: 'ktm_orange',
    colors: pickColors(['ktm_orange', 'obsidian_black']),
    initialStock: 2,
    defaultEngine: mkEng('smc690', 693, '4T', 74, 73.5, 200, '4.5', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 49999 }, false),
    engineOptions: [
      mkEng('smc450', 450, '4T', 52, 46, 175, '4.1', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 42999 }),
      mkEng('smc690', 693, '4T', 74, 73.5, 200, '4.5', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 49999 }, false),
    ],
  },
  {
    id: 'bmw_f_900_r',
    storeSource: 'motocenter',
    category: 'motorcycle_brand',
    categoryLabel: 'Motocykl Roadster Premium',
    brand: 'BMW Motorrad',
    modelName: 'BMW F 900 R',
    basePrice: 49999,
    isElectric: false,
    baseWeightKg: 211,
    frameChassisGroup: 'moto_superbike',
    description: 'Dynamiczny roadster klasy wyższej z reflektorem adaptacyjnym LED, ekranem TFT 6.5" i 105 KM.',
    defaultColorId: 'racing_blue',
    colors: pickColors(['racing_blue', 'crimson_red', 'obsidian_black']),
    initialStock: 3,
    defaultEngine: mkEng('f900r', 895, '4T', 105, 92, 224, '4.7', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 49999 }, false),
    engineOptions: [
      mkEng('f900r', 895, '4T', 105, 92, 224, '4.7', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 49999 }, false),
      mkEng('f1000r', 1000, '4T', 165, 114, 265, '6.2', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 69999 }),
      mkEng('f1200r', 1200, '4T', 145, 143, 245, '5.4', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 76999 }),
    ],
  },
  {
    id: 'suzuki_gsx_8r',
    storeSource: 'motocenter',
    category: 'motorcycle_brand',
    categoryLabel: 'Motocykl Sportowo-Turystyczny',
    brand: 'Suzuki',
    modelName: 'Suzuki GSX-8R',
    basePrice: 43999,
    isElectric: false,
    baseWeightKg: 205,
    frameChassisGroup: 'moto_naked_sport',
    description: 'Komfortowy sport na co dzień z dwukierunkowym Quickshifterem i silnikiem twin 270° o mocy 83 KM.',
    defaultColorId: 'racing_blue',
    colors: pickColors(['racing_blue', 'titanium_silver', 'obsidian_black']),
    initialStock: 3,
    defaultEngine: mkEng('gsx8r', 776, '4T', 83, 78, 218, '4.2', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 43999 }, false),
    engineOptions: [
      mkEng('gsx500', 500, '4T', 47, 45, 184, '3.6', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 35999 }),
      mkEng('gsx8r', 776, '4T', 83, 78, 218, '4.2', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 43999 }, false),
      mkEng('gsx1000', 1000, '4T', 152, 106, 262, '6.0', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 59999 }),
    ],
  },
  {
    id: 'ducati_panigale_v2',
    storeSource: 'motocenter',
    category: 'motorcycle_brand',
    categoryLabel: 'Superbike Włoski',
    brand: 'Ducati',
    modelName: 'Ducati Panigale V2',
    basePrice: 75999,
    isElectric: false,
    baseWeightKg: 179,
    frameChassisGroup: 'moto_superbike',
    description: 'Ikona z Bolonii — jednostronny wahacz, elektronika torowa IMU i rasowe V2 o mocy 120 KM.',
    defaultColorId: 'crimson_red',
    colors: pickColors(['crimson_red', 'pearl_white', 'obsidian_black']),
    initialStock: 2,
    defaultEngine: mkEng('pani_v2', 890, '4T', 120, 93, 265, '5.9', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 75999 }, false),
    engineOptions: [
      mkEng('pani_v2', 890, '4T', 120, 93, 265, '5.9', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 75999 }, false),
      mkEng('pani_v2_1000', 1000, '4T', 165, 112, 286, '6.6', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 89999 }),
      mkEng('pani_1200', 1200, '4T', 208, 123, 299, '7.4', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 109999 }),
    ],
  },

  // =========================================================================
  // MOTO CENTER — 10 QUADÓW ATV
  // =========================================================================
  {
    id: 'bashan_200',
    storeSource: 'motocenter',
    category: 'quad',
    categoryLabel: 'Quad Sport / Budżetowy',
    brand: 'Bashan',
    modelName: 'Bashan 200',
    basePrice: 7999,
    promoPrice: 7499,
    promoTag: '-500 zł',
    isElectric: false,
    baseWeightKg: 168,
    frameChassisGroup: 'quad_entry',
    description: 'Kultowy sportowy quad rekreacyjny w atrakcyjnej cenie, z możliwością konfiguracji pojemności 50–300 cm³.',
    defaultColorId: 'crimson_red',
    colors: pickColors(['crimson_red', 'obsidian_black', 'racing_blue', 'kawasaki_lime']),
    initialStock: 7,
    defaultEngine: BUDGET_QUAD_ENGINES[4],
    engineOptions: BUDGET_QUAD_ENGINES,
  },
  {
    id: 'kayo_au180',
    storeSource: 'motocenter',
    category: 'quad',
    categoryLabel: 'Quad Rekreacyjny',
    brand: 'Kayo',
    modelName: 'Kayo AU180',
    basePrice: 8999,
    isElectric: false,
    baseWeightKg: 175,
    frameChassisGroup: 'quad_entry',
    description: 'Solidny quad przeprawowo-rekreacyjny z automatyczną skrzynią CVT + bieg wsteczny.',
    defaultColorId: 'ktm_orange',
    colors: pickColors(['ktm_orange', 'forest_olive', 'obsidian_black']),
    initialStock: 6,
    defaultEngine: mkEng('au180', 180, '4T', 12, 12, 68, '3.6', { has: false, cat: 'Brak (Teren / Off-road)', reg: false, lic: 'Bez prawa jazdy (14+ / DDR)' }, { override: 8999 }, false),
    engineOptions: [
      ...BUDGET_QUAD_ENGINES.slice(0, 4),
      mkEng('au180', 180, '4T', 12, 12, 68, '3.6', { has: false, cat: 'Brak (Teren / Off-road)', reg: false, lic: 'Bez prawa jazdy (14+ / DDR)' }, { override: 8999 }, false),
      ...BUDGET_QUAD_ENGINES.slice(5),
    ],
  },
  {
    id: 'cfmoto_cforce_450',
    storeSource: 'motocenter',
    category: 'quad',
    categoryLabel: 'Quad Przeprawowy 4x4',
    brand: 'CFMOTO',
    modelName: 'CFMOTO CFORCE 450',
    basePrice: 24999,
    isElectric: false,
    baseWeightKg: 356,
    frameChassisGroup: 'quad_utility',
    description: 'Niezawodny quad przeprawowy 4x4 z blokadą dyferencjału, homologacją T3b i wciągarką.',
    defaultColorId: 'ktm_orange',
    colors: pickColors(['ktm_orange', 'forest_olive', 'obsidian_black']),
    initialStock: 4,
    defaultEngine: mkEng('cf450', 400, '4T', 31, 31, 90, '6.4', { has: true, cat: 'T3b (Ciągnik rolniczy · Kat. B)', reg: true, lic: 'B' }, { override: 24999 }, false),
    engineOptions: [
      mkEng('cf450', 450, '4T', 31, 31, 90, '6.4', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 24999 }, false),
      mkEng('cf500_u', 500, '4T', 38, 43, 96, '7.1', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 28999 }),
    ],
  },
  {
    id: 'cfmoto_cforce_520',
    storeSource: 'motocenter',
    category: 'quad',
    categoryLabel: 'Quad Przeprawowy 4x4',
    brand: 'CFMOTO',
    modelName: 'CFMOTO CFORCE 520',
    basePrice: 29999,
    promoPrice: 28499,
    promoTag: 'Promocja 4x4',
    isElectric: false,
    baseWeightKg: 365,
    frameChassisGroup: 'quad_utility',
    description: 'Wspomaganie kierownicy EPS, wtrysk Bosch EFI oraz napęd 2WD/4WD idealny w ciężki teren.',
    defaultColorId: 'crimson_red',
    colors: pickColors(['crimson_red', 'forest_olive', 'titanium_silver']),
    initialStock: 4,
    defaultEngine: mkEng('cf520', 495, '4T', 38, 44, 96, '7.2', { has: true, cat: 'T3b / L7e (Kat. B)', reg: true, lic: 'B' }, { override: 29999 }, false),
    engineOptions: [
      mkEng('cf520', 500, '4T', 38, 44, 96, '7.2', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 29999 }, false),
      mkEng('cf520_625', 625, '4T', 45, 51, 102, '7.8', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 33999 }),
    ],
  },
  {
    id: 'cfmoto_cforce_625',
    storeSource: 'motocenter',
    category: 'quad',
    categoryLabel: 'Quad Przeprawowy 4x4',
    brand: 'CFMOTO',
    modelName: 'CFMOTO CFORCE 625',
    basePrice: 34999,
    isElectric: false,
    baseWeightKg: 395,
    frameChassisGroup: 'quad_utility',
    description: 'Dwumiejscowy długi wariant Touring z niezależnym zawieszeniem i dużym momentem.',
    defaultColorId: 'titanium_silver',
    colors: pickColors(['titanium_silver', 'racing_blue', 'forest_olive']),
    initialStock: 3,
    defaultEngine: mkEng('cf625', 580, '4T', 45, 51, 104, '7.9', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 34999 }, false),
    engineOptions: [
      mkEng('cf625', 625, '4T', 45, 51, 104, '7.9', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 34999 }, false),
      mkEng('cf700_u', 700, '4T', 52, 58, 109, '8.5', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 39499 }),
    ],
  },
  {
    id: 'yamaha_grizzly_700',
    storeSource: 'motocenter',
    category: 'quad',
    categoryLabel: 'Quad Przeprawowy Premium',
    brand: 'Yamaha',
    modelName: 'Yamaha Grizzly 700',
    basePrice: 49999,
    isElectric: false,
    baseWeightKg: 314,
    frameChassisGroup: 'quad_utility',
    description: 'Najwytrzymalszy japoński quad przeprawowy ze słynną przekładnią Ultramatic i napędem On-Command.',
    defaultColorId: 'forest_olive',
    colors: pickColors(['forest_olive', 'racing_blue', 'desert_sand']),
    initialStock: 3,
    defaultEngine: mkEng('grizzly700', 686, '4T', 50, 61, 106, '8.2', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 49999 }, false),
    engineOptions: [
      mkEng('grizzly700', 700, '4T', 50, 61, 106, '8.2', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 49999 }, false),
      mkEng('grizzly850', 850, '4T', 68, 76, 116, '9.1', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 56999 }),
    ],
  },
  {
    id: 'suzuki_kingquad_750',
    storeSource: 'motocenter',
    category: 'quad',
    categoryLabel: 'Quad Przeprawowy 4x4',
    brand: 'Suzuki',
    modelName: 'Suzuki KingQuad 750',
    basePrice: 44999,
    isElectric: false,
    baseWeightKg: 329,
    frameChassisGroup: 'quad_utility',
    description: 'Niezawodny wół roboczy z blokadą przedniego dyfra i wzmocnionymi bagażnikami.',
    defaultColorId: 'crimson_red',
    colors: pickColors(['crimson_red', 'forest_olive', 'obsidian_black']),
    initialStock: 3,
    defaultEngine: mkEng('kq750', 722, '4T', 50, 58, 105, '8.3', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 44999 }, false),
    engineOptions: [
      mkEng('kq750', 700, '4T', 50, 58, 105, '8.3', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 44999 }, false),
      mkEng('kq850', 850, '4T', 66, 74, 114, '9.0', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 51999 }),
    ],
  },
  {
    id: 'canam_outlander_700',
    storeSource: 'motocenter',
    category: 'quad',
    categoryLabel: 'Quad Premium 4x4',
    brand: 'Can-Am',
    modelName: 'Can-Am Outlander 700',
    basePrice: 49999,
    isElectric: false,
    baseWeightKg: 368,
    frameChassisGroup: 'quad_utility',
    description: 'Nowa generacja platformy Rotax z hamowaniem silnikiem i systemem szybkiego montażu LinQ.',
    defaultColorId: 'desert_sand',
    colors: pickColors(['desert_sand', 'forest_olive', 'obsidian_black']),
    initialStock: 3,
    defaultEngine: mkEng('canam700', 650, '4T', 50, 56, 108, '8.0', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 49999 }, false),
    engineOptions: [
      mkEng('canam700', 700, '4T', 50, 56, 108, '8.0', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 49999 }, false),
      mkEng('canam850', 850, '4T', 78, 82, 120, '9.4', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 58999 }),
    ],
  },
  {
    id: 'canam_outlander_1000r',
    storeSource: 'motocenter',
    category: 'quad',
    categoryLabel: 'Hiper-Quad V-Twin 101 KM',
    brand: 'Can-Am',
    modelName: 'Can-Am Outlander 1000R',
    basePrice: 69999,
    isElectric: false,
    baseWeightKg: 412,
    frameChassisGroup: 'quad_utility',
    description: 'Potężne V-Twin Rotax 999 cm³ generujące aż 101 KM z wyczynowymi amortyzatorami Fox Podium.',
    defaultColorId: 'ktm_orange',
    colors: pickColors(['ktm_orange', 'obsidian_black', 'crimson_red']),
    initialStock: 2,
    defaultEngine: mkEng('canam1000r', 999, '4T', 101, 94, 130, '10.8', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 69999 }, false),
    engineOptions: [
      mkEng('canam850_v', 850, '4T', 78, 82, 120, '9.4', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 61999 }),
      mkEng('canam1000r', 1000, '4T', 101, 94, 130, '10.8', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 69999 }, false),
    ],
  },
  {
    id: 'polaris_sportsman_850',
    storeSource: 'motocenter',
    category: 'quad',
    categoryLabel: 'Quad V-Twin 4x4',
    brand: 'Polaris',
    modelName: 'Polaris Sportsman 850',
    basePrice: 59999,
    isElectric: false,
    baseWeightKg: 355,
    frameChassisGroup: 'quad_utility',
    description: 'Amerykański dwucylindrowy mocarz z automatycznym napędem AWD True On-Demand i uciągiem 680 kg.',
    defaultColorId: 'titanium_silver',
    colors: pickColors(['titanium_silver', 'racing_blue', 'obsidian_black']),
    initialStock: 2,
    defaultEngine: mkEng('polaris850', 850, '4T', 78, 80, 122, '9.6', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 59999 }, false),
    engineOptions: [
      mkEng('polaris850', 850, '4T', 78, 80, 122, '9.6', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 59999 }, false),
      mkEng('polaris1000', 1000, '4T', 90, 89, 128, '10.5', { has: true, cat: 'T3b (Kat. B)', reg: true, lic: 'B' }, { override: 67999 }),
    ],
  },

  // =========================================================================
  // MOTO CENTER — 5 CROSSÓW BUDŻETOWYCH
  // =========================================================================
  {
    id: 'kayo_t2_230',
    storeSource: 'motocenter',
    category: 'cross_budget',
    categoryLabel: 'Cross budżetowy',
    brand: 'Kayo',
    modelName: 'Kayo T2 230',
    basePrice: 7999,
    promoPrice: 7499,
    promoTag: 'Polecany start',
    isElectric: false,
    baseWeightKg: 108,
    frameChassisGroup: 'cross_pit',
    description: 'Niezawodny chłodzony powietrzem cross w rozmiarze 21"/18" — idealny do lasu i na pola.',
    defaultColorId: 'ktm_orange',
    colors: pickColors(['ktm_orange', 'pearl_white']),
    initialStock: 6,
    defaultEngine: mkEng('t2_230', 223, '4T', 16, 17, 98, '3.3', { has: false, cat: 'Brak (Tor / Teren)', reg: false, lic: 'A1' }, { override: 7999 }, false),
    engineOptions: [
      mkEng('t2_140', 140, '4T', 12, 11, 82, '2.7', { has: false, cat: 'Brak (Tor / Teren)', reg: false, lic: 'Bez prawa jazdy (14+ / DDR)' }, { override: 6499 }),
      mkEng('t2_230', 223, '4T', 16, 17, 98, '3.3', { has: false, cat: 'Brak (Tor / Teren)', reg: false, lic: 'A1' }, { override: 7999 }, false),
      mkEng('t2_250', 250, '4T', 21, 19, 108, '3.7', { has: false, cat: 'Brak (Tor / Teren)', reg: false, lic: 'A1' }, { override: 8999 }),
    ],
  },
  {
    id: 'kayo_k2_250',
    storeSource: 'motocenter',
    category: 'cross_budget',
    categoryLabel: 'Cross budżetowy',
    brand: 'Kayo',
    modelName: 'Kayo K2 250',
    basePrice: 9499,
    isElectric: false,
    baseWeightKg: 112,
    frameChassisGroup: 'cross_pit',
    description: 'Wyższe zawieszenie KKE i silnik Zongshen 250 cm³ z rozrusznikiem elektrycznym i kopniakiem.',
    defaultColorId: 'ktm_orange',
    colors: pickColors(['ktm_orange', 'crimson_red']),
    initialStock: 5,
    defaultEngine: mkEng('k2_250', 250, '4T', 20, 19, 106, '3.6', { has: false, cat: 'Brak (Tor / Teren)', reg: false, lic: 'A1' }, { override: 9499 }, false),
    engineOptions: [
      mkEng('k2_150', 150, '4T', 13, 12, 86, '2.8', { has: false, cat: 'Brak (Tor / Teren)', reg: false, lic: 'Bez prawa jazdy (14+ / DDR)' }, { override: 7999 }),
      mkEng('k2_250', 250, '4T', 20, 19, 106, '3.6', { has: false, cat: 'Brak (Tor / Teren)', reg: false, lic: 'A1' }, { override: 9499 }, false),
      mkEng('k2_300', 300, '4T', 26, 24, 118, '4.1', { has: false, cat: 'Brak (Tor / Teren)', reg: false, lic: 'A2' }, { override: 10999 }),
    ],
  },
  {
    id: 'mrf_140_rc',
    storeSource: 'motocenter',
    category: 'cross_budget',
    categoryLabel: 'Pit Bike / Cross',
    brand: 'MRF',
    modelName: 'MRF 140 RC',
    basePrice: 5499,
    isElectric: false,
    baseWeightKg: 73,
    frameChassisGroup: 'cross_pit',
    description: 'Najpopularniejszy Pit Bike wyścigowy z chłodnicą oleju i wzmocnioną ramą pod ostre skoki.',
    defaultColorId: 'crimson_red',
    colors: pickColors(['crimson_red', 'kawasaki_lime', 'obsidian_black']),
    initialStock: 9,
    defaultEngine: mkEng('mrf140', 140, '4T', 12, 10, 82, '2.5', { has: false, cat: 'Brak (Tor / Pit Bike)', reg: false, lic: 'Bez prawa jazdy (14+ / DDR)' }, { override: 5499 }, false),
    engineOptions: [
      mkEng('mrf50', 50, '4T', 4, 4, 45, '1.8', { has: false, cat: 'Brak (Tor / Pit Bike)', reg: false, lic: 'Bez prawa jazdy (14+ / DDR)' }, { override: 3999 }),
      mkEng('mrf85', 85, '2T', 16, 12, 78, '3.2', { has: false, cat: 'Brak (Tor / Pit Bike)', reg: false, lic: 'Bez prawa jazdy (14+ / DDR)' }, { override: 5199 }),
      mkEng('mrf140', 140, '4T', 12, 10, 82, '2.5', { has: false, cat: 'Brak (Tor / Pit Bike)', reg: false, lic: 'Bez prawa jazdy (14+ / DDR)' }, { override: 5499 }, false),
      mkEng('mrf150', 150, '4T', 14, 12, 88, '2.8', { has: false, cat: 'Brak (Tor / Pit Bike)', reg: false, lic: 'Bez prawa jazdy (14+ / DDR)' }, { override: 6299 }),
    ],
    supportsDualStrokeToggle: true,
  },
  {
    id: 'ycf_bigy_150',
    storeSource: 'motocenter',
    category: 'cross_budget',
    categoryLabel: 'Cross Średni / Pit Bike',
    brand: 'YCF',
    modelName: 'YCF Bigy 150',
    basePrice: 7499,
    isElectric: false,
    baseWeightKg: 84,
    frameChassisGroup: 'cross_pit',
    description: 'Francuski projekt ramy Bigy na kołach 17"/14" — bardzo poręczny i odporny na trudny teren.',
    defaultColorId: 'racing_blue',
    colors: pickColors(['racing_blue', 'ktm_orange']),
    initialStock: 6,
    defaultEngine: mkEng('ycf150', 150, '4T', 12, 11, 86, '2.7', { has: false, cat: 'Brak (Tor / Teren)', reg: false, lic: 'Bez prawa jazdy (14+ / DDR)' }, { override: 7499 }, false),
    engineOptions: [
      mkEng('ycf125', 125, '4T', 10, 9, 76, '2.4', { has: false, cat: 'Brak (Tor / Teren)', reg: false, lic: 'Bez prawa jazdy (14+ / DDR)' }, { override: 6499 }),
      mkEng('ycf150', 150, '4T', 12, 11, 86, '2.7', { has: false, cat: 'Brak (Tor / Teren)', reg: false, lic: 'Bez prawa jazdy (14+ / DDR)' }, { override: 7499 }, false),
    ],
  },
  {
    id: 'bse_j1_250',
    storeSource: 'motocenter',
    category: 'cross_budget',
    categoryLabel: 'Cross budżetowy',
    brand: 'BSE',
    modelName: 'BSE J1 250',
    basePrice: 8999,
    isElectric: false,
    baseWeightKg: 114,
    frameChassisGroup: 'cross_pit',
    description: 'Pełnowymiarowa crossówka na kołach 21"/18" ze sportowym wydechem i osłoną silnika.',
    defaultColorId: 'crimson_red',
    colors: pickColors(['crimson_red', 'kawasaki_lime', 'obsidian_black']),
    initialStock: 5,
    defaultEngine: mkEng('bse250', 250, '4T', 20, 19, 105, '3.6', { has: false, cat: 'Brak (Tor / Teren)', reg: false, lic: 'A1' }, { override: 8999 }, false),
    engineOptions: [
      mkEng('bse150', 150, '4T', 13, 11, 86, '2.8', { has: false, cat: 'Brak (Tor / Teren)', reg: false, lic: 'Bez prawa jazdy (14+ / DDR)' }, { override: 7499 }),
      mkEng('bse250', 250, '4T', 20, 19, 105, '3.6', { has: false, cat: 'Brak (Tor / Teren)', reg: false, lic: 'A1' }, { override: 8999 }, false),
    ],
  },

  // =========================================================================
  // MOTO CENTER — 7 MARKOWYCH MOTOCYKLI MOTOCROSSOWYCH
  // =========================================================================
  {
    id: 'ktm_250_sxf',
    storeSource: 'motocenter',
    category: 'motocross',
    categoryLabel: 'Motocross Wyczynowy',
    brand: 'KTM',
    modelName: 'KTM 250 SX-F',
    basePrice: 43999,
    isElectric: false,
    baseWeightKg: 101,
    frameChassisGroup: 'cross_full',
    description: 'Fabryczna maszyna MX2 o wadze zaledwie 101 kg, z zawieszeniem WP XACT i kontrolą startu.',
    defaultColorId: 'ktm_orange',
    colors: pickColors(['ktm_orange', 'pearl_white']),
    initialStock: 3,
    defaultEngine: mkEng('ktm250sxf', 250, '4T', 45, 29, 134, '5.2', { has: false, cat: 'Brak (Tor Motocross / Wyczynowy)', reg: false, lic: 'A2' }, { override: 43999 }, false),
    engineOptions: [
      mkEng('ktm125sx_2t', 125, '2T', 38, 22, 124, '5.8', { has: false, cat: 'Brak (Tor MX · 2T)', reg: false, lic: 'A1' }, { override: 38999 }),
      mkEng('ktm250sx_2t', 250, '2T', 52, 42, 138, '6.5', { has: false, cat: 'Brak (Tor MX · 2T)', reg: false, lic: 'A2' }, { override: 44999 }),
      mkEng('ktm250sxf', 250, '4T', 45, 29, 134, '5.2', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A2' }, { override: 43999 }, false),
      mkEng('ktm350sxf', 350, '4T', 55, 39, 142, '5.7', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A' }, { override: 46999 }),
      mkEng('ktm450sxf_v', 450, '4T', 60, 48, 148, '6.4', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A' }, { override: 49999 }),
    ],
    supportsDualStrokeToggle: true,
  },
  {
    id: 'ktm_450_sxf',
    storeSource: 'motocenter',
    category: 'motocross',
    categoryLabel: 'Motocross Królewska MXGP',
    brand: 'KTM',
    modelName: 'KTM 450 SX-F',
    basePrice: 49999,
    isElectric: false,
    baseWeightKg: 102.6,
    frameChassisGroup: 'cross_full',
    description: 'Potężny 60-konny wyczynowy motocross klasy MX1 z tytanowymi zaworami i Quickshifterem.',
    defaultColorId: 'ktm_orange',
    colors: pickColors(['ktm_orange', 'obsidian_black']),
    initialStock: 2,
    defaultEngine: mkEng('ktm450sxf', 450, '4T', 60, 48, 148, '6.4', { has: false, cat: 'Brak (Tor MXGP)', reg: false, lic: 'A' }, { override: 49999 }, false),
    engineOptions: [
      mkEng('ktm300sx_2t', 300, '2T', 57, 46, 142, '6.9', { has: false, cat: 'Brak (Tor MX · 2T)', reg: false, lic: 'A' }, { override: 46999 }),
      mkEng('ktm350_v', 350, '4T', 55, 39, 142, '5.7', { has: false, cat: 'Brak (Tor MX)', reg: false, lic: 'A' }, { override: 46999 }),
      mkEng('ktm450sxf', 450, '4T', 60, 48, 148, '6.4', { has: false, cat: 'Brak (Tor MXGP)', reg: false, lic: 'A' }, { override: 49999 }, false),
    ],
    supportsDualStrokeToggle: true,
  },
  {
    id: 'yamaha_yz250f',
    storeSource: 'motocenter',
    category: 'motocross',
    categoryLabel: 'Motocross Wyczynowy',
    brand: 'Yamaha',
    modelName: 'Yamaha YZ250F',
    basePrice: 39999,
    promoPrice: 38499,
    promoTag: '-1 500 zł',
    isElectric: false,
    baseWeightKg: 105,
    frameChassisGroup: 'cross_full',
    description: 'Słynna odwrócona głowica cylindra, zawieszenie KYB AOS i aplikacja Power Tuner w smartfonie.',
    defaultColorId: 'racing_blue',
    colors: pickColors(['racing_blue', 'pearl_white']),
    initialStock: 4,
    defaultEngine: mkEng('yz250f', 250, '4T', 42, 28, 131, '5.0', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A2' }, { override: 39999 }, false),
    engineOptions: [
      mkEng('yz125_2t', 125, '2T', 36, 21, 121, '5.5', { has: false, cat: 'Brak (Tor MX · 2T)', reg: false, lic: 'A1' }, { override: 35999 }),
      mkEng('yz250_2t', 250, '2T', 49, 40, 135, '6.3', { has: false, cat: 'Brak (Tor MX · 2T)', reg: false, lic: 'A2' }, { override: 38999 }),
      mkEng('yz250f', 250, '4T', 42, 28, 131, '5.0', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A2' }, { override: 39999 }, false),
      mkEng('yz450f', 450, '4T', 58, 46, 145, '6.2', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A' }, { override: 44999 }),
    ],
    supportsDualStrokeToggle: true,
  },
  {
    id: 'honda_crf250r',
    storeSource: 'motocenter',
    category: 'motocross',
    categoryLabel: 'Motocross Wyczynowy',
    brand: 'Honda',
    modelName: 'Honda CRF250R',
    basePrice: 39999,
    isElectric: false,
    baseWeightKg: 104,
    frameChassisGroup: 'cross_full',
    description: 'Czerwona precyzja — niezwykle wyważona rama z linii HRC i trzy mapy zapłonu.',
    defaultColorId: 'crimson_red',
    colors: pickColors(['crimson_red']),
    initialStock: 3,
    defaultEngine: mkEng('crf250r', 250, '4T', 42, 28, 130, '5.1', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A2' }, { override: 39999 }, false),
    engineOptions: [
      mkEng('crf250r', 250, '4T', 42, 28, 130, '5.1', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A2' }, { override: 39999 }, false),
      mkEng('crf450r', 450, '4T', 57, 46, 146, '6.3', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A' }, { override: 45999 }),
    ],
  },
  {
    id: 'kawasaki_kx250',
    storeSource: 'motocenter',
    category: 'motocross',
    categoryLabel: 'Motocross Wyczynowy',
    brand: 'Kawasaki',
    modelName: 'Kawasaki KX250',
    basePrice: 38999,
    isElectric: false,
    baseWeightKg: 107,
    frameChassisGroup: 'cross_full',
    description: 'Mocne średnie i wysokie obroty, hydrauliczne sprzęgło i system Launch Control.',
    defaultColorId: 'kawasaki_lime',
    colors: pickColors(['kawasaki_lime']),
    initialStock: 4,
    defaultEngine: mkEng('kx250', 250, '4T', 43, 28, 132, '5.1', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A2' }, { override: 38999 }, false),
    engineOptions: [
      mkEng('kx250', 250, '4T', 43, 28, 132, '5.1', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A2' }, { override: 38999 }, false),
      mkEng('kx450', 450, '4T', 58, 47, 146, '6.3', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A' }, { override: 44999 }),
    ],
  },
  {
    id: 'husqvarna_fc_250',
    storeSource: 'motocenter',
    category: 'motocross',
    categoryLabel: 'Motocross Wyczynowy',
    brand: 'Husqvarna',
    modelName: 'Husqvarna FC 250',
    basePrice: 44999,
    isElectric: false,
    baseWeightKg: 101,
    frameChassisGroup: 'cross_full',
    description: 'Szwedzko-austriacka precyzja z poliamidowym stelażem pomocniczym i osprzętem Brembo.',
    defaultColorId: 'pearl_white',
    colors: pickColors(['pearl_white', 'racing_blue']),
    initialStock: 3,
    defaultEngine: mkEng('fc250', 250, '4T', 45, 29, 134, '5.2', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A2' }, { override: 44999 }, false),
    engineOptions: [
      mkEng('tc125_2t', 125, '2T', 38, 22, 124, '5.8', { has: false, cat: 'Brak (Tor MX · 2T)', reg: false, lic: 'A1' }, { override: 39999 }),
      mkEng('fc250', 250, '4T', 45, 29, 134, '5.2', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A2' }, { override: 44999 }, false),
      mkEng('fc350', 350, '4T', 55, 39, 142, '5.7', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A' }, { override: 47999 }),
      mkEng('fc450', 450, '4T', 60, 48, 148, '6.4', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A' }, { override: 50999 }),
    ],
    supportsDualStrokeToggle: true,
  },
  {
    id: 'gasgas_mc_250f',
    storeSource: 'motocenter',
    category: 'motocross',
    categoryLabel: 'Motocross Wyczynowy',
    brand: 'GasGas',
    modelName: 'GasGas MC 250F',
    basePrice: 39999,
    isElectric: false,
    baseWeightKg: 101.5,
    frameChassisGroup: 'cross_full',
    description: 'Czerwony charakter motocrossu — bardzo zwinny i przewidywalny na bandach i hopach.',
    defaultColorId: 'crimson_red',
    colors: pickColors(['crimson_red']),
    initialStock: 3,
    defaultEngine: mkEng('mc250f', 250, '4T', 45, 29, 133, '5.2', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A2' }, { override: 39999 }, false),
    engineOptions: [
      mkEng('mc125_2t', 125, '2T', 37, 22, 123, '5.7', { has: false, cat: 'Brak (Tor MX · 2T)', reg: false, lic: 'A1' }, { override: 35999 }),
      mkEng('mc250f', 250, '4T', 45, 29, 133, '5.2', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A2' }, { override: 39999 }, false),
      mkEng('mc450f', 450, '4T', 59, 47, 147, '6.3', { has: false, cat: 'Brak (Tor Motocross)', reg: false, lic: 'A' }, { override: 46999 }),
    ],
    supportsDualStrokeToggle: true,
  },

  // =========================================================================
  // MOTO CENTER — 4 MOTOCYKLE ENDURO (Z HOMOLOGACJĄ)
  // =========================================================================
  {
    id: 'ktm_300_exc',
    storeSource: 'motocenter',
    category: 'enduro',
    categoryLabel: 'Enduro 2T (Homologacja)',
    brand: 'KTM',
    modelName: 'KTM 300 EXC',
    basePrice: 35999,
    promoPrice: 34499,
    promoTag: 'Król Hard Enduro',
    isElectric: false,
    baseWeightKg: 104.6,
    frameChassisGroup: 'enduro_full',
    description: 'Niezrównany dwusuw z wtryskiem TBI i zawieszeniem WP XPLOR/XACT — absolutny lider hard enduro.',
    defaultColorId: 'ktm_orange',
    colors: pickColors(['ktm_orange', 'obsidian_black']),
    initialStock: 3,
    defaultEngine: mkEng('exc300', 293, '2T', 52, 46, 136, '6.1', { has: true, cat: 'L3e-A2 / Hard Enduro', reg: true, lic: 'A2' }, { override: 35999 }, false),
    engineOptions: [
      mkEng('exc125_2t', 125, '2T', 34, 21, 120, '5.2', { has: true, cat: 'L3e-A1 (w dokumentach)', reg: true, lic: 'A1' }, { override: 31999 }),
      mkEng('exc250_2t', 250, '2T', 46, 40, 130, '5.7', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 34499 }),
      mkEng('exc300', 300, '2T', 52, 46, 136, '6.1', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 35999 }, false),
      mkEng('exc350_4t', 350, '4T', 47, 36, 138, '4.8', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 42999 }),
    ],
    supportsDualStrokeToggle: true,
  },
  {
    id: 'ktm_350_excf',
    storeSource: 'motocenter',
    category: 'enduro',
    categoryLabel: 'Enduro 4T (Homologacja)',
    brand: 'KTM',
    modelName: 'KTM 350 EXC-F',
    basePrice: 43999,
    isElectric: false,
    baseWeightKg: 106,
    frameChassisGroup: 'enduro_full',
    description: 'Złoty środek enduro — lekkość 250-tki i moment obrotowy bliski 450-tce. Pełna homologacja drogowa.',
    defaultColorId: 'ktm_orange',
    colors: pickColors(['ktm_orange', 'pearl_white']),
    initialStock: 3,
    defaultEngine: mkEng('exc350f', 350, '4T', 47, 36, 140, '4.6', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 43999 }, false),
    engineOptions: [
      mkEng('exc250f', 250, '4T', 39, 27, 130, '4.2', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 40999 }),
      mkEng('exc350f', 350, '4T', 47, 36, 140, '4.6', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 43999 }, false),
      mkEng('exc450f', 450, '4T', 57, 45, 148, '5.4', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 47999 }),
    ],
    supportsDualStrokeToggle: true,
  },
  {
    id: 'honda_crf300l',
    storeSource: 'motocenter',
    category: 'enduro',
    categoryLabel: 'Dual-Sport Enduro (Homologacja)',
    brand: 'Honda',
    modelName: 'Honda CRF300L',
    basePrice: 25999,
    isElectric: false,
    baseWeightKg: 142,
    frameChassisGroup: 'enduro_full',
    description: 'Najbardziej uniwersalny lekki dual-sport z długimi interwałami serwisowymi i niskim spalaniem.',
    defaultColorId: 'crimson_red',
    colors: pickColors(['crimson_red', 'titanium_silver']),
    initialStock: 5,
    defaultEngine: mkEng('crf300l', 286, '4T', 27, 26.6, 132, '3.1', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 25999 }, false),
    engineOptions: [
      mkEng('crf250l', 250, '4T', 24, 22, 124, '2.9', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 23999 }),
      mkEng('crf300l', 300, '4T', 27, 26.6, 132, '3.1', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 25999 }, false),
    ],
  },
  {
    id: 'yamaha_wr250f',
    storeSource: 'motocenter',
    category: 'enduro',
    categoryLabel: 'Enduro Wyczynowe (Homologacja)',
    brand: 'Yamaha',
    modelName: 'Yamaha WR250F',
    basePrice: 39999,
    isElectric: false,
    baseWeightKg: 115,
    frameChassisGroup: 'enduro_full',
    description: 'Wyczynowe enduro oparte na YZ250F z 6-biegową skrzynią szeroko-stopniową i oświetleniem drogowym.',
    defaultColorId: 'racing_blue',
    colors: pickColors(['racing_blue']),
    initialStock: 3,
    defaultEngine: mkEng('wr250f', 250, '4T', 39, 27, 133, '4.3', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 39999 }, false),
    engineOptions: [
      mkEng('wr250f', 250, '4T', 39, 27, 133, '4.3', { has: true, cat: 'L3e-A2', reg: true, lic: 'A2' }, { override: 39999 }, false),
      mkEng('wr450f', 450, '4T', 56, 44, 146, '5.3', { has: true, cat: 'L3e-A', reg: true, lic: 'A' }, { override: 44999 }),
    ],
  },
];

export function getMotoModelById(modelId: string | undefined | null): MotoCatalogModel | undefined {
  if (!modelId) return undefined;
  return MOTO_CATALOG.find((m) => m.id === modelId);
}

export function getMotoAccessoryById(accId: string | undefined | null): MotoAccessorySpec | undefined {
  if (!accId) return undefined;
  return MOTO_ACCESSORIES_CATALOG.find((a) => a.id === accId);
}

export function getMotoModelsByStore(store: MotoStoreSource): MotoCatalogModel[] {
  return MOTO_CATALOG.filter((m) => m.storeSource === store);
}

export function getDefaultStockMap(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const m of MOTO_CATALOG) {
    out[m.id] = m.initialStock;
  }
  return out;
}

export function getApplicablePacksForModel(model: MotoCatalogModel): MotoEquipmentPack[] {
  return MOTO_EQUIPMENT_PACKS.filter((p) => {
    if (p.categoryScope === 'all') return true;
    if (p.categoryScope === 'ev') return model.isElectric;
    if (p.categoryScope === 'escooter') return model.category === 'escooter';
    if (p.categoryScope === 'ice') return !model.isElectric;
    if (p.categoryScope === 'road') return model.category === 'motorcycle_budget' || model.category === 'motorcycle_brand';
    if (p.categoryScope === 'offroad') {
      if (p.enablesStreetHomologation) {
        const baseHom = model.isElectric ? Boolean(model.evSpecs?.hasHomologation) : Boolean(model.defaultEngine?.hasHomologation);
        return !baseHom && model.category !== 'escooter';
      }
      return model.category === 'quad';
    }
    return false;
  });
}

export function computeMotoConfigSpecs(
  model: MotoCatalogModel,
  opts?: {
    engineVariantId?: string;
    colorId?: string;
    year?: number;
    equipmentPackIds?: string[];
  }
): MotoConfiguredBuild {
  const effectiveBase = model.promoPrice ?? model.basePrice;
  const color =
    model.colors.find((c) => c.id === opts?.colorId) ||
    model.colors.find((c) => c.id === model.defaultColorId) ||
    model.colors[0] ||
    MOTO_COLORS_BY_ID.obsidian_black;
  const year = opts?.year ?? 2026;
  const yearDelta = year === 2025 ? -Math.round(effectiveBase * 0.05) : year === 2024 ? -Math.round(effectiveBase * 0.1) : 0;

  const packIds = (opts?.equipmentPackIds || []).filter((id) =>
    getApplicablePacksForModel(model).some((p) => p.id === id)
  );
  const packs = packIds
    .map((id) => MOTO_EQUIPMENT_PACKS.find((p) => p.id === id))
    .filter((p): p is MotoEquipmentPack => Boolean(p));

  const packsPrice = packs.reduce((sum, p) => sum + p.price, 0);
  const packSpeedBonus = packs.reduce((sum, p) => sum + (p.topSpeedBonusKmh || 0), 0);
  const packWeightDelta = packs.reduce((sum, p) => sum + (p.weightDeltaKg || 0), 0);
  const grantsStreetHomologation = packs.some((p) => p.enablesStreetHomologation);

  if (model.isElectric && model.evSpecs) {
    const ev = model.evSpecs;
    const hp = Math.round((ev.peakPowerW / 735.5) * 10) / 10;
    const kw = Math.round((ev.peakPowerW / 1000) * 10) / 10;
    const torqueNm = Math.max(12, Math.round(ev.peakPowerW / 140));
    const hasHom = ev.hasHomologation || grantsStreetHomologation;
    const homCat = grantsStreetHomologation && !ev.hasHomologation ? 'L1e-B / L3e (zestaw homologacyjny)' : ev.homologationCategory;
    const canReg = ev.canRegisterInPoland || (grantsStreetHomologation && model.category !== 'escooter');
    const totalPrice = Math.max(999, effectiveBase + yearDelta + color.priceDelta + packsPrice);

    return {
      modelId: model.id,
      storeSource: model.storeSource,
      engineVariantId: 'ev_stock',
      engineVariantLabel: `${ev.nominalPowerW}W nom. / ${ev.peakPowerW}W max (${ev.batteryVoltageV}V)`,
      colorId: color.id,
      colorName: color.name,
      colorHex: color.hex,
      year,
      equipmentPackIds: packIds,
      equipmentPackNames: packs.map((p) => p.name),
      hp,
      kw,
      torqueNm,
      topSpeedKmh: ev.topSpeedKmh + packSpeedBonus,
      weightKg: Math.round((ev.weightKg + packWeightDelta) * 10) / 10,
      fuelConsumptionLabel: `ok. ${(ev.batteryCapacityWh / Math.max(15, ev.rangeKm) / 10).toFixed(1)} kWh / 100 km`,
      hasHomologation: hasHom,
      homologationCategory: homCat,
      canRegisterInPoland: canReg,
      requiredLicense: ev.requiredLicense,
      totalPrice,
      specsApproximate: false,
    };
  }

  const enginePool = model.engineOptions && model.engineOptions.length > 0 ? model.engineOptions : model.defaultEngine ? [model.defaultEngine] : [];
  const chosenEngine =
    enginePool.find((e) => e.id === opts?.engineVariantId) ||
    model.defaultEngine ||
    enginePool[0] ||
    mkEng('fallback', 125, '4T', 11, 10, 100, '2.5', { has: true, cat: 'L3e-A1', reg: true, lic: 'A1' }, { override: effectiveBase });

  const engineBasePrice =
    chosenEngine.priceOverridePln !== undefined
      ? chosenEngine.id === model.defaultEngine?.id && model.promoPrice
        ? model.promoPrice
        : chosenEngine.priceOverridePln
      : effectiveBase + (chosenEngine.priceDeltaPln || 0);

  const hasHom = chosenEngine.hasHomologation || grantsStreetHomologation;
  const homCat =
    grantsStreetHomologation && !chosenEngine.hasHomologation
      ? chosenEngine.displacementCc <= 50
        ? 'L1e-B (zestaw drogowy)'
        : 'L3e (zestaw homologacyjny)'
      : chosenEngine.homologationCategory;
  const canReg = chosenEngine.canRegisterInPoland || grantsStreetHomologation;
  const totalPrice = Math.max(1999, engineBasePrice + yearDelta + color.priceDelta + packsPrice);

  return {
    modelId: model.id,
    storeSource: model.storeSource,
    displacementCc: chosenEngine.displacementCc,
    strokeType: chosenEngine.strokeType,
    engineVariantId: chosenEngine.id,
    engineVariantLabel: chosenEngine.label,
    colorId: color.id,
    colorName: color.name,
    colorHex: color.hex,
    year,
    equipmentPackIds: packIds,
    equipmentPackNames: packs.map((p) => p.name),
    hp: chosenEngine.hp,
    kw: chosenEngine.kw,
    torqueNm: chosenEngine.torqueNm,
    topSpeedKmh: chosenEngine.topSpeedKmh + packSpeedBonus,
    weightKg: Math.max(45, Math.round((model.baseWeightKg + chosenEngine.weightDeltaKg + packWeightDelta) * 10) / 10),
    fuelConsumptionLabel: chosenEngine.fuelConsumptionLabel,
    hasHomologation: hasHom,
    homologationCategory: homCat,
    canRegisterInPoland: canReg,
    requiredLicense: chosenEngine.requiredLicense,
    totalPrice,
    specsApproximate: chosenEngine.approximate,
  };
}

export function getAvailableEngineSwapsForMoto(
  modelId: string,
  currentCc?: number,
  currentStroke?: MotoStrokeType
): Array<{ option: MotoEngineOption; swapPricePln: number }> {
  const model = getMotoModelById(modelId);
  if (!model || model.isElectric || !model.engineOptions) return [];
  return model.engineOptions
    .filter((opt) => !(opt.displacementCc === currentCc && opt.strokeType === currentStroke))
    .map((opt) => ({
      option: opt,
      swapPricePln: Math.max(1100, Math.round(950 + opt.displacementCc * 2.8 + opt.hp * 22)),
    }));
}
