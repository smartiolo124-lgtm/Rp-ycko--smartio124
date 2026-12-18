export type PhoneTier = 'budget' | 'midrange' | 'flagship' | 'ultra';
export type PhoneFrameStyle = 'thick-notch' | 'slim-punch' | 'ultra-island' | 'foldable';

export interface PhoneModel {
  id: string;
  brand: 'Xiaomi' | 'Redmi' | 'POCO' | 'Samsung' | 'Apple';
  name: string;
  tier: PhoneTier;
  tierLabel: string;
  price: number;
  frameStyle: PhoneFrameStyle;
  foldable: boolean;
  networkLabel: '4G' | '5G' | '5G+';
  ramGb: number;
  refreshHz: number;
  /** Simulated opening/rendering microlag in ms (0-3000 ms) */
  openLagMs: number;
  /** Scroll/heavy page load extra lag in ms */
  scrollLagMs: number;
  /** Battery endurance from 100% -> 0% while phone is actively open at 1x speed (minutes) */
  batteryLifeMinutes: number;
  /** Charging wattage (10W - 120W) */
  chargeWatts: number;
  /** Human-readable charging tier label */
  chargeLabel: string;
  /** Charging duration from 0% -> 100% at 1x speed (game minutes / seconds at 1x) */
  chargeSeconds: number;
  frameDescription: string;
  perfDescription: string;
  bezelColor: string;
}

export const DEFAULT_PHONE_ID = 'redmi_a3';
export const PHONE_CHARGE_SPEED_MULTIPLIER = 0.5;
export const PHONE_DRAIN_SPEED_MULTIPLIER = 1.5;
export const PHONE_STANDBY_DRAIN_RATIO = 0.125;

export const PHONES_CATALOG: PhoneModel[] = [
  // 1. NAJTAŃSZE / BUDŻETOWE (1000-3000 ms, bateria 2-3 min (+50% zużycia), ładowanie 10W-15W: 180-240 s (-50% szybkości))
  {
    id: 'redmi_a3',
    brand: 'Redmi',
    name: 'Xiaomi Redmi A3',
    tier: 'budget',
    tierLabel: 'Budżetowy',
    price: 349,
    frameStyle: 'thick-notch',
    foldable: false,
    networkLabel: '4G',
    ramGb: 3,
    refreshHz: 60,
    openLagMs: 2800,
    scrollLagMs: 400,
    batteryLifeMinutes: 2,
    chargeWatts: 10,
    chargeLabel: 'Wolne (10W)',
    chargeSeconds: 240,
    frameDescription: 'Grube plastikowe ramki, szeroki podbródek i wcięcie typu łezka.',
    perfDescription: 'Silne mikrolagi (2,8 s), bardzo szybki spadek baterii (2 min) i wolne ładowanie 10W (240 s).',
    bezelColor: '#1e293b',
  },
  {
    id: 'poco_c65',
    brand: 'POCO',
    name: 'POCO C65',
    tier: 'budget',
    tierLabel: 'Budżetowy',
    price: 499,
    frameStyle: 'thick-notch',
    foldable: false,
    networkLabel: '4G',
    ramGb: 4,
    refreshHz: 60,
    openLagMs: 2000,
    scrollLagMs: 320,
    batteryLifeMinutes: 2.33,
    chargeWatts: 10,
    chargeLabel: 'Wolne (10W)',
    chargeSeconds: 210,
    frameDescription: 'Wyraźne ramki z łezką na aparat i matową obudową.',
    perfDescription: 'Zauważalne przycięcia (2 s) w przeglądarce i OLX, 2,3 min baterii oraz ładowanie 10W (210 s).',
    bezelColor: '#18181b',
  },
  {
    id: 'galaxy_a15',
    brand: 'Samsung',
    name: 'Samsung Galaxy A15',
    tier: 'budget',
    tierLabel: 'Budżetowy',
    price: 699,
    frameStyle: 'thick-notch',
    foldable: false,
    networkLabel: '4G',
    ramGb: 4,
    refreshHz: 90,
    openLagMs: 1200,
    scrollLagMs: 220,
    batteryLifeMinutes: 3,
    chargeWatts: 15,
    chargeLabel: 'Wolne (15W)',
    chargeSeconds: 180,
    frameDescription: 'Klasyczne grubsze ramki serii A i wycięcie Infinity-U.',
    perfDescription: 'Wyraźne opóźnienia (1,2 s) przy przełączaniu aplikacji, 3 min baterii i ładowanie 15W (180 s).',
    bezelColor: '#1e293b',
  },

  // 2. ŚREDNIA PÓŁKA (400-950 ms, bateria 8-13.3 min, ładowanie 25W-33W: 90-120 s)
  {
    id: 'redmi_note_14',
    brand: 'Redmi',
    name: 'Xiaomi Redmi Note 14',
    tier: 'midrange',
    tierLabel: 'Średnia półka',
    price: 1199,
    frameStyle: 'slim-punch',
    foldable: false,
    networkLabel: '5G',
    ramGb: 8,
    refreshHz: 120,
    openLagMs: 920,
    scrollLagMs: 180,
    batteryLifeMinutes: 8,
    chargeWatts: 25,
    chargeLabel: 'Standardowe (25W)',
    chargeSeconds: 120,
    frameDescription: 'Smuklejsze ramki i dyskretne oczko aparatu pośrodku.',
    perfDescription: 'Umiarkowane mikrolagi (920 ms), 8 min pracy na baterii i ładowanie 25W (120 s).',
    bezelColor: '#0f172a',
  },
  {
    id: 'galaxy_a36',
    brand: 'Samsung',
    name: 'Samsung Galaxy A36 5G',
    tier: 'midrange',
    tierLabel: 'Średnia półka',
    price: 1599,
    frameStyle: 'slim-punch',
    foldable: false,
    networkLabel: '5G',
    ramGb: 8,
    refreshHz: 120,
    openLagMs: 740,
    scrollLagMs: 140,
    batteryLifeMinutes: 10,
    chargeWatts: 25,
    chargeLabel: 'Standardowe (25W)',
    chargeSeconds: 108,
    frameDescription: 'Równe, cienkie ramki AMOLED i precyzyjne oczko kamery.',
    perfDescription: 'Dobra kultura pracy (740 ms), 10 min baterii i ładowanie 25W (108 s).',
    bezelColor: '#0f172a',
  },
  {
    id: 'galaxy_a56',
    brand: 'Samsung',
    name: 'Samsung Galaxy A56 5G',
    tier: 'midrange',
    tierLabel: 'Średnia półka',
    price: 2099,
    frameStyle: 'slim-punch',
    foldable: false,
    networkLabel: '5G',
    ramGb: 8,
    refreshHz: 120,
    openLagMs: 560,
    scrollLagMs: 100,
    batteryLifeMinutes: 12,
    chargeWatts: 33,
    chargeLabel: 'Standardowe (33W)',
    chargeSeconds: 96,
    frameDescription: 'Aluminiowa ramka, smukły ekran i centralne oczko.',
    perfDescription: 'Krótkie opóźnienia (560 ms), 12 min baterii i ładowanie 33W (96 s).',
    bezelColor: '#1e293b',
  },
  {
    id: 'iphone_17e',
    brand: 'Apple',
    name: 'iPhone 17e',
    tier: 'midrange',
    tierLabel: 'Średnia półka',
    price: 2899,
    frameStyle: 'slim-punch',
    foldable: false,
    networkLabel: '5G',
    ramGb: 8,
    refreshHz: 60,
    openLagMs: 420,
    scrollLagMs: 80,
    batteryLifeMinutes: 13.33,
    chargeWatts: 33,
    chargeLabel: 'Standardowe (33W)',
    chargeSeconds: 90,
    frameDescription: 'Smukła aluminiowa ramka i kompaktowe wycięcie u góry.',
    perfDescription: 'Sprawny średniak (420 ms), 13,3 min pracy na baterii i ładowanie 33W (90 s).',
    bezelColor: '#111827',
  },

  // 3. WYŻSZA PÓŁKA (150-350 ms, bateria 23.3-30 min, Fast Charge 65W: 40-60 s)
  {
    id: 'xiaomi_17_pro',
    brand: 'Xiaomi',
    name: 'Xiaomi 17 Pro',
    tier: 'flagship',
    tierLabel: 'Wyższa półka',
    price: 4299,
    frameStyle: 'ultra-island',
    foldable: false,
    networkLabel: '5G+',
    ramGb: 12,
    refreshHz: 120,
    openLagMs: 320,
    scrollLagMs: 60,
    batteryLifeMinutes: 23.33,
    chargeWatts: 65,
    chargeLabel: 'Fast Charge (65W)',
    chargeSeconds: 60,
    frameDescription: 'Ultracienkie symetryczne ramki z zaawansowaną wyspą powiadomień.',
    perfDescription: 'Minimalne opóźnienia (320 ms), 23,3 min pracy i Fast Charge 65W (60 s).',
    bezelColor: '#09090b',
  },
  {
    id: 'galaxy_s26',
    brand: 'Samsung',
    name: 'Samsung Galaxy S26',
    tier: 'flagship',
    tierLabel: 'Wyższa półka',
    price: 4499,
    frameStyle: 'ultra-island',
    foldable: false,
    networkLabel: '5G+',
    ramGb: 12,
    refreshHz: 120,
    openLagMs: 260,
    scrollLagMs: 50,
    batteryLifeMinutes: 25.33,
    chargeWatts: 65,
    chargeLabel: 'Fast Charge (65W)',
    chargeSeconds: 52,
    frameDescription: 'Ekran niemal bez ramek z pancernego aluminium Armor.',
    perfDescription: 'Wysoka szybkość 120 Hz (260 ms), 25,3 min baterii i Fast Charge 65W (52 s).',
    bezelColor: '#0f172a',
  },
  {
    id: 'iphone_18',
    brand: 'Apple',
    name: 'iPhone 18',
    tier: 'flagship',
    tierLabel: 'Wyższa półka',
    price: 4799,
    frameStyle: 'ultra-island',
    foldable: false,
    networkLabel: '5G+',
    ramGb: 12,
    refreshHz: 120,
    openLagMs: 200,
    scrollLagMs: 40,
    batteryLifeMinutes: 28,
    chargeWatts: 65,
    chargeLabel: 'Fast Charge (65W)',
    chargeSeconds: 46,
    frameDescription: 'Ultracienkie ramki ProMotion i interaktywna Dynamic Island.',
    perfDescription: 'Świetna płynność (200 ms), 28 min baterii i szybkie ładowanie 65W (46 s).',
    bezelColor: '#09090b',
  },
  {
    id: 'galaxy_s26_plus',
    brand: 'Samsung',
    name: 'Samsung Galaxy S26+',
    tier: 'flagship',
    tierLabel: 'Wyższa półka',
    price: 5199,
    frameStyle: 'ultra-island',
    foldable: false,
    networkLabel: '5G+',
    ramGb: 12,
    refreshHz: 120,
    openLagMs: 150,
    scrollLagMs: 30,
    batteryLifeMinutes: 30,
    chargeWatts: 65,
    chargeLabel: 'Fast Charge (65W)',
    chargeSeconds: 40,
    frameDescription: 'Duży, ultra-smukły ekran QHD+ z minimalnym obramowaniem.',
    perfDescription: 'Błyskawiczna praca (150 ms), 30 min baterii i Fast Charge 65W (40 s).',
    bezelColor: '#0f172a',
  },

  // 4. NAJNOWSZE I NAJDROŻSZE FLAGOWCE (0-100 ms, bateria 36.7-40 min, HyperCharge 100W-120W: 16-24 s)
  {
    id: 'xiaomi_18_pro_max',
    brand: 'Xiaomi',
    name: 'Xiaomi 18 Pro Max / Ultra',
    tier: 'ultra',
    tierLabel: 'Flagowiec Ultra',
    price: 6299,
    frameStyle: 'ultra-island',
    foldable: false,
    networkLabel: '5G+',
    ramGb: 16,
    refreshHz: 144,
    openLagMs: 90,
    scrollLagMs: 15,
    batteryLifeMinutes: 36.67,
    chargeWatts: 100,
    chargeLabel: 'Super Fast (100W)',
    chargeSeconds: 24,
    frameDescription: 'Ceramiczno-tytanowa ramka klasy Ultra i mikrowyspa ekranowa.',
    perfDescription: 'Niemal natychmiastowa reakcja (90 ms), 36,7 min baterii i Super Fast 100W (24 s).',
    bezelColor: '#1c1917',
  },
  {
    id: 'galaxy_s26_ultra',
    brand: 'Samsung',
    name: 'Samsung Galaxy S26 Ultra',
    tier: 'ultra',
    tierLabel: 'Flagowiec Ultra',
    price: 6499,
    frameStyle: 'ultra-island',
    foldable: false,
    networkLabel: '5G+',
    ramGb: 16,
    refreshHz: 120,
    openLagMs: 60,
    scrollLagMs: 10,
    batteryLifeMinutes: 38.67,
    chargeWatts: 100,
    chargeLabel: 'Super Fast (100W)',
    chargeSeconds: 22,
    frameDescription: 'Tytanowa, geometryczna bryła z bezramkowym ekranem antyrefleksyjnym.',
    perfDescription: 'Ultra-płynne działanie (60 ms), 38,7 min baterii i Super Fast 100W (22 s).',
    bezelColor: '#27272a',
  },
  {
    id: 'iphone_18_pro_max',
    brand: 'Apple',
    name: 'iPhone 18 Pro Max',
    tier: 'ultra',
    tierLabel: 'Flagowiec Ultra',
    price: 6999,
    frameStyle: 'ultra-island',
    foldable: false,
    networkLabel: '5G+',
    ramGb: 16,
    refreshHz: 120,
    openLagMs: 35,
    scrollLagMs: 0,
    batteryLifeMinutes: 40,
    chargeWatts: 110,
    chargeLabel: 'HyperCharge (110W)',
    chargeSeconds: 20,
    frameDescription: 'Szczotkowany tytan, najcieńsze ramki i nowa Dynamic Island.',
    perfDescription: 'Natychmiastowy start (35 ms), 40 min baterii i HyperCharge 110W (20 s).',
    bezelColor: '#292524',
  },
  {
    id: 'galaxy_z_fold8',
    brand: 'Samsung',
    name: 'Samsung Galaxy Z Fold8',
    tier: 'ultra',
    tierLabel: 'Flagowiec Ultra',
    price: 8499,
    frameStyle: 'foldable',
    foldable: true,
    networkLabel: '5G+',
    ramGb: 16,
    refreshHz: 120,
    openLagMs: 15,
    scrollLagMs: 0,
    batteryLifeMinutes: 40,
    chargeWatts: 120,
    chargeLabel: 'HyperCharge (120W)',
    chargeSeconds: 18,
    frameDescription: 'Składany ultra-flagowiec z opcją rozłożenia szerokiego ekranu!',
    perfDescription: 'Dwupanelowy ekran, 15 ms lag, 40 min baterii i HyperCharge 120W (18 s).',
    bezelColor: '#18181b',
  },
  {
    id: 'iphone_duo',
    brand: 'Apple',
    name: 'iPhone Duo (Fold)',
    tier: 'ultra',
    tierLabel: 'Flagowiec Ultra',
    price: 9499,
    frameStyle: 'foldable',
    foldable: true,
    networkLabel: '5G+',
    ramGb: 16,
    refreshHz: 120,
    openLagMs: 0,
    scrollLagMs: 0,
    batteryLifeMinutes: 40,
    chargeWatts: 120,
    chargeLabel: 'HyperCharge (120W)',
    chargeSeconds: 16,
    frameDescription: 'Tytanowy składak premium — przycisk rozkładania poszerza ekran.',
    perfDescription: 'Zerowe opóźnienia (0 ms), 40 min pracy na baterii i HyperCharge 120W (16 s).',
    bezelColor: '#1c1917',
  },
];

export type PhoneColorId =
  | 'midnight_black'
  | 'pearl_white'
  | 'space_gray'
  | 'pacific_blue'
  | 'alpine_green'
  | 'deep_purple'
  | 'crimson_edition'
  | 'gold_24k'
  | 'custom_holographic';

export type PhoneColorCategory = 'standard' | 'individual';

export type PhoneInsuranceTier = 'brak' | 'standard' | 'premium';

export type PhoneDisplayScale = 'normal' | 'medium' | 'compact';

export interface PhoneColorSpec {
  id: PhoneColorId;
  name: string;
  shortName: string;
  englishName: string;
  category: PhoneColorCategory;
  surcharge: number;
  swatchCss: string;
  backGradientCss: string;
  frameBgCss: string;
  frameBorderColor: string;
  frameGlowCss?: string;
  miniHeaderBg: string;
  miniBorderColor: string;
  cameraIslandBg: string;
  cameraRingColor: string;
  isLightBack: boolean;
  resaleColorRetention: number;
  tagline: string;
}

export const DEFAULT_PHONE_COLOR_ID: PhoneColorId = 'midnight_black';

export const PHONE_COLORS: PhoneColorSpec[] = [
  // Kolory standardowe (0 zł dopłaty)
  {
    id: 'midnight_black',
    name: 'Klasyczna Czerń',
    shortName: 'Midnight Black',
    englishName: 'Midnight Black',
    category: 'standard',
    surcharge: 0,
    swatchCss: 'linear-gradient(135deg, #1f2937 0%, #09090b 100%)',
    backGradientCss: 'linear-gradient(155deg, #27272a 0%, #111114 48%, #09090b 100%)',
    frameBgCss: '#18181b',
    frameBorderColor: '#3f3f46',
    miniHeaderBg: '#18181b',
    miniBorderColor: '#3f3f46',
    cameraIslandBg: '#09090b',
    cameraRingColor: '#52525b',
    isLightBack: false,
    resaleColorRetention: 0,
    tagline: 'Matowa czerń w cenie bazowej',
  },
  {
    id: 'pearl_white',
    name: 'Arktyczna Biel',
    shortName: 'Pearl White',
    englishName: 'Pearl White',
    category: 'standard',
    surcharge: 0,
    swatchCss: 'linear-gradient(135deg, #ffffff 0%, #e2e8f0 100%)',
    backGradientCss: 'linear-gradient(155deg, #ffffff 0%, #f1f5f9 52%, #e2e8f0 100%)',
    frameBgCss: '#e2e8f0',
    frameBorderColor: '#cbd5e1',
    miniHeaderBg: '#334155',
    miniBorderColor: '#cbd5e1',
    cameraIslandBg: '#f8fafc',
    cameraRingColor: '#94a3b8',
    isLightBack: true,
    resaleColorRetention: 0,
    tagline: 'Perłowe szkło w cenie bazowej',
  },
  {
    id: 'space_gray',
    name: 'Gwiezdna Szarość',
    shortName: 'Space Gray',
    englishName: 'Space Gray',
    category: 'standard',
    surcharge: 0,
    swatchCss: 'linear-gradient(135deg, #64748b 0%, #334155 100%)',
    backGradientCss: 'linear-gradient(155deg, #64748b 0%, #475569 50%, #334155 100%)',
    frameBgCss: '#334155',
    frameBorderColor: '#64748b',
    miniHeaderBg: '#334155',
    miniBorderColor: '#64748b',
    cameraIslandBg: '#1e293b',
    cameraRingColor: '#94a3b8',
    isLightBack: false,
    resaleColorRetention: 0,
    tagline: 'Satynowy grafit w cenie bazowej',
  },

  // Kolory indywidualne i limitowane (wyższa cena)
  {
    id: 'pacific_blue',
    name: 'Głęboki Granat',
    shortName: 'Pacific Blue',
    englishName: 'Pacific Blue',
    category: 'individual',
    surcharge: 150,
    swatchCss: 'linear-gradient(135deg, #0284c7 0%, #0c4a6e 100%)',
    backGradientCss: 'linear-gradient(155deg, #0369a1 0%, #075985 45%, #0c2d48 100%)',
    frameBgCss: '#0c4a6e',
    frameBorderColor: '#38bdf8',
    frameGlowCss: '0 0 24px rgba(56, 189, 248, 0.25)',
    miniHeaderBg: '#0c4a6e',
    miniBorderColor: '#38bdf8',
    cameraIslandBg: '#082f49',
    cameraRingColor: '#7dd3fc',
    isLightBack: false,
    resaleColorRetention: 0.72,
    tagline: 'Morski błękit · wariant indywidualny',
  },
  {
    id: 'alpine_green',
    name: 'Szmaragdowa Zieleń',
    shortName: 'Alpine Green',
    englishName: 'Alpine Green',
    category: 'individual',
    surcharge: 200,
    swatchCss: 'linear-gradient(135deg, #10b981 0%, #064e3b 100%)',
    backGradientCss: 'linear-gradient(155deg, #059669 0%, #065f46 50%, #022c22 100%)',
    frameBgCss: '#064e3b',
    frameBorderColor: '#34d399',
    frameGlowCss: '0 0 24px rgba(52, 211, 153, 0.25)',
    miniHeaderBg: '#064e3b',
    miniBorderColor: '#34d399',
    cameraIslandBg: '#022c22',
    cameraRingColor: '#6ee7b7',
    isLightBack: false,
    resaleColorRetention: 0.74,
    tagline: 'Głęboki alpejski szmaragd',
  },
  {
    id: 'deep_purple',
    name: 'Królewski Fiolet',
    shortName: 'Deep Purple',
    englishName: 'Deep Purple',
    category: 'individual',
    surcharge: 250,
    swatchCss: 'linear-gradient(135deg, #9333ea 0%, #3b0764 100%)',
    backGradientCss: 'linear-gradient(155deg, #7e22ce 0%, #581c87 50%, #2e1065 100%)',
    frameBgCss: '#3b0764',
    frameBorderColor: '#c084fc',
    frameGlowCss: '0 0 24px rgba(192, 132, 252, 0.28)',
    miniHeaderBg: '#3b0764',
    miniBorderColor: '#c084fc',
    cameraIslandBg: '#2e1065',
    cameraRingColor: '#d8b4fe',
    isLightBack: false,
    resaleColorRetention: 0.76,
    tagline: 'Aksamitny fiolet klasy Pro',
  },
  {
    id: 'crimson_edition',
    name: 'Limitowana Czerwień',
    shortName: 'Crimson Edition',
    englishName: 'Crimson Edition',
    category: 'individual',
    surcharge: 350,
    swatchCss: 'linear-gradient(135deg, #ef4444 0%, #7f1d1d 100%)',
    backGradientCss: 'linear-gradient(155deg, #dc2626 0%, #991b1b 52%, #450a0a 100%)',
    frameBgCss: '#7f1d1d',
    frameBorderColor: '#f87171',
    frameGlowCss: '0 0 26px rgba(248, 113, 113, 0.3)',
    miniHeaderBg: '#7f1d1d',
    miniBorderColor: '#f87171',
    cameraIslandBg: '#450a0a',
    cameraRingColor: '#fca5a5',
    isLightBack: false,
    resaleColorRetention: 0.8,
    tagline: 'Karmazynowa edycja limitowana',
  },
  {
    id: 'gold_24k',
    name: 'Złoty Tytan',
    shortName: '24K Gold Edition',
    englishName: '24K Gold Edition',
    category: 'individual',
    surcharge: 600,
    swatchCss: 'linear-gradient(135deg, #fef08a 0%, #d97706 55%, #92400e 100%)',
    backGradientCss: 'linear-gradient(155deg, #fde68a 0%, #eab308 38%, #b45309 78%, #78350f 100%)',
    frameBgCss: 'linear-gradient(145deg, #f59e0b 0%, #b45309 50%, #fcd34d 100%)',
    frameBorderColor: '#fde047',
    frameGlowCss: '0 0 30px rgba(250, 204, 21, 0.38)',
    miniHeaderBg: '#78350f',
    miniBorderColor: '#facc15',
    cameraIslandBg: '#78350f',
    cameraRingColor: '#fef08a',
    isLightBack: false,
    resaleColorRetention: 0.84,
    tagline: 'Szampański złoty tytan · ekskluzywny',
  },
  {
    id: 'custom_holographic',
    name: 'Kameleon Holograficzny',
    shortName: 'Custom Studio',
    englishName: 'Custom Studio',
    category: 'individual',
    surcharge: 800,
    swatchCss: 'linear-gradient(135deg, #22d3ee 0%, #a855f7 48%, #f43f5e 78%, #facc15 100%)',
    backGradientCss:
      'linear-gradient(145deg, #06b6d4 0%, #6366f1 28%, #c026d3 56%, #f43f5e 80%, #fbbf24 100%)',
    frameBgCss:
      'linear-gradient(135deg, #0891b2 0%, #7c3aed 35%, #db2777 70%, #eab308 100%)',
    frameBorderColor: '#e879f9',
    frameGlowCss: '0 0 34px rgba(192, 132, 252, 0.45)',
    miniHeaderBg: '#3b0764',
    miniBorderColor: '#e879f9',
    cameraIslandBg: 'rgba(15, 23, 42, 0.72)',
    cameraRingColor: '#67e8f9',
    isLightBack: false,
    resaleColorRetention: 0.88,
    tagline: 'Mieniący się gradient · Custom Studio',
  },
];

export const PHONE_SCALE_OPTIONS: Array<{
  id: PhoneDisplayScale;
  label: string;
  pctLabel: string;
  scale: number;
  desc: string;
}> = [
  {
    id: 'normal',
    label: 'Standardowy',
    pctLabel: '100%',
    scale: 1,
    desc: 'Pełny rozmiar smartfona',
  },
  {
    id: 'medium',
    label: 'Pomniejszony',
    pctLabel: '86%',
    scale: 0.86,
    desc: 'Więcej widocznej mapy w tle',
  },
  {
    id: 'compact',
    label: 'Kompaktowy',
    pctLabel: '74%',
    scale: 0.74,
    desc: 'Maksymalnie kompaktowy na stałe',
  },
];

export function getPhoneColorById(id?: string): PhoneColorSpec {
  return PHONE_COLORS.find((c) => c.id === id) ?? PHONE_COLORS[0];
}

export function getPhoneScaleFactor(scale?: PhoneDisplayScale): number {
  const found = PHONE_SCALE_OPTIONS.find((s) => s.id === scale);
  return found ? found.scale : 1;
}

export interface PhoneInsuranceOption {
  tier: PhoneInsuranceTier;
  name: string;
  shortLabel: string;
  ratePct: number;
  price: number;
  summary: string;
  riskNote: string;
}

export function getPhoneInsuranceOptions(phone: PhoneModel, colorSurcharge = 0): PhoneInsuranceOption[] {
  const baseForInsurance = phone.price + Math.max(0, colorSurcharge);
  const standardPct =
    phone.tier === 'budget'
      ? 15
      : phone.tier === 'midrange'
        ? 18
        : phone.tier === 'flagship'
          ? 22
          : 25;
  const premiumPct =
    phone.tier === 'budget'
      ? 49
      : phone.tier === 'midrange'
        ? 54
        : phone.tier === 'flagship'
          ? 60
          : 65;

  const standardPrice = Math.round((baseForInsurance * (standardPct / 100)) / 5) * 5;
  const premiumPrice = Math.round((baseForInsurance * (premiumPct / 100)) / 5) * 5;

  return [
    {
      tier: 'brak',
      name: 'Brak ubezpieczenia',
      shortLabel: 'Brak ochrony',
      ratePct: 0,
      price: 0,
      summary: 'Przyszłe przebarwienia ekranu i wymiana baterii wyłącznie na własny koszt w Serwisie GSM.',
      riskNote: '0 zł przy zakupie · pełny koszt ewentualnych napraw.',
    },
    {
      tier: 'standard',
      name: 'Ubezpieczenie Standardowe',
      shortLabel: 'Standardowe',
      ratePct: standardPct,
      price: standardPrice,
      summary:
        'Obejmuje przebarwienia matrycy oraz wymianę zużytej baterii (<80% kondycji / brak ładowania do 100%).',
      riskNote:
        'Brak 100% gwarancji — ok. 45% szansy, że ubezpieczyciel odrzuci reklamację jako „zużycie eksploatacyjne” lub „winę użytkownika”.',
    },
    {
      tier: 'premium',
      name: 'Ubezpieczenie Premium',
      shortLabel: 'Premium 100%',
      ratePct: premiumPct,
      price: premiumPrice,
      summary:
        'Pełna ochrona ekranu (przebarwienia) i baterii (wymiana na 100% kondycji) z bezwarunkową Gwarancją Serwisu.',
      riskNote:
        '100% akceptacji zgłoszeń za 0 zł — serwis nigdy nie odrzuca reklamacji.',
    },
  ];
}

export function getPhoneInsuranceOption(
  phone: PhoneModel,
  tier: PhoneInsuranceTier,
  colorSurcharge = 0
): PhoneInsuranceOption {
  const list = getPhoneInsuranceOptions(phone, colorSurcharge);
  return list.find((o) => o.tier === tier) ?? list[0];
}

export function calculatePhoneMaxChargeCap(batteryHealthPct: number): number {
  const clamped = Math.max(50, Math.min(100, Math.round(batteryHealthPct)));
  if (clamped >= 80) return 100;
  // Below 80% health, phone stops charging to 100% and locks around 72%–85%
  return Math.max(72, Math.min(85, Math.round(clamped + 6)));
}

export function calculatePhoneServiceCosts(phone: PhoneModel): {
  batteryCost: number;
  screenCost: number;
} {
  const batteryCost = Math.max(
    140,
    Math.round((phone.price * 0.11 + 80) / 10) * 10
  );
  const screenCost = Math.max(
    240,
    Math.round((phone.price * 0.26 + 110) / 10) * 10
  );
  return { batteryCost, screenCost };
}

export function calculatePhoneResaleValue(
  phone: PhoneModel,
  opts: {
    colorId: PhoneColorId;
    batteryHealthPct: number;
    screenBurnIn: boolean;
    insuranceTier?: PhoneInsuranceTier;
  }
): {
  resaleValue: number;
  colorBonus: number;
} {
  const color = getPhoneColorById(opts.colorId);
  const baseUsed = phone.price * 0.56;
  const colorBonus = Math.round(color.surcharge * color.resaleColorRetention);
  const healthFactor =
    opts.batteryHealthPct >= 90
      ? 1.0
      : opts.batteryHealthPct >= 80
        ? 0.92
        : 0.78;
  const screenFactor = opts.screenBurnIn ? 0.8 : 1.0;
  const insuranceFactor = opts.insuranceTier === 'premium' ? 1.06 : 1.0;
  const rawTotal = (baseUsed + colorBonus) * healthFactor * screenFactor * insuranceFactor;
  const resaleValue = Math.max(90, Math.round(rawTotal / 10) * 10);
  return { resaleValue, colorBonus };
}

export function getPhoneById(id: string): PhoneModel {
  return PHONES_CATALOG.find((p) => p.id === id) ?? PHONES_CATALOG[0];
}

export function formatPhoneBatteryMinutes(minutes: number): string {
  const rounded = Math.round(minutes * 10) / 10;
  if (Math.abs(rounded - Math.round(rounded)) < 0.05) {
    return `${Math.round(rounded)} min`;
  }
  return `${rounded.toLocaleString('pl-PL', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} min`;
}

export function formatPhoneChargeGameTime(gameMinutes: number): string {
  const mins = Math.max(1, Math.round(gameMinutes));
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hrs} godz. ${rem} min gry` : `${hrs} godz. gry`;
  }
  return `${mins} min gry`;
}

export function getPhonePowerRatesPerGameMinute(phone: PhoneModel): {
  activeDrainPerGameMin: number;
  minimizedDrainPerGameMin: number;
  standbyDrainPerGameMin: number;
  chargePerGameMin: number;
  carChargePerGameMin: number;
} {
  const activeDrainPerGameMin = 100 / Math.max(40, phone.batteryLifeMinutes * 60);
  const minimizedDrainPerGameMin = activeDrainPerGameMin;
  const standbyDrainPerGameMin = activeDrainPerGameMin * PHONE_STANDBY_DRAIN_RATIO;
  const chargePerGameMin = 100 / Math.max(10, phone.chargeSeconds);
  const carChargePerGameMin = Math.min(chargePerGameMin * 0.72, 100 / 48);
  return {
    activeDrainPerGameMin,
    minimizedDrainPerGameMin,
    standbyDrainPerGameMin,
    chargePerGameMin,
    carChargePerGameMin,
  };
}

export function computePhoneBatteryStep(
  phone: PhoneModel,
  deltaGameMinutes: number,
  opts: {
    batteryPct: number;
    isCharging: boolean;
    chargeSource?: 'dom' | 'budynek' | 'auto' | 'brak';
    isOpen: boolean;
    isMinimized?: boolean;
    maxChargeCapPct?: number;
  }
): { nextPct: number; nextCharging: boolean } {
  const safeDelta = Math.max(0, deltaGameMinutes);
  const capPct = Math.max(50, Math.min(100, opts.maxChargeCapPct ?? 100));
  const clampedStart = Math.max(0, Math.min(capPct, opts.batteryPct));
  const activeSource = opts.chargeSource ?? (opts.isCharging ? 'dom' : 'brak');
  const shouldCharge = activeSource !== 'brak' && Boolean(opts.isCharging);

  if (safeDelta === 0) {
    return {
      nextPct: clampedStart,
      nextCharging: shouldCharge && clampedStart < capPct - 0.05,
    };
  }

  const rates = getPhonePowerRatesPerGameMinute(phone);

  if (shouldCharge) {
    const baseChargeRate = activeSource === 'auto' ? rates.carChargePerGameMin : rates.chargePerGameMin;
    const effectiveChargeRate = opts.isOpen
      ? Math.max(baseChargeRate * 0.45, baseChargeRate - rates.activeDrainPerGameMin * 0.35)
      : baseChargeRate;
    const rawNext = Math.min(capPct, clampedStart + effectiveChargeRate * safeDelta);
    const completed = rawNext >= capPct - 0.05;
    const rounded = completed ? capPct : Math.round(rawNext * 10000) / 10000;
    return {
      nextPct: rounded,
      nextCharging: !completed,
    };
  }

  // Degraded battery also drains slightly faster as capacity shrinks
  const drainHealthPenalty = capPct < 100 ? 1 + (100 - capPct) * 0.012 : 1;
  const drainRate =
    (opts.isOpen
      ? opts.isMinimized
        ? rates.minimizedDrainPerGameMin
        : rates.activeDrainPerGameMin
      : rates.standbyDrainPerGameMin) * drainHealthPenalty;
  const rawNext = Math.max(0, clampedStart - drainRate * safeDelta);
  const rounded = rawNext <= 0.001 ? 0 : Math.round(rawNext * 10000) / 10000;
  return {
    nextPct: rounded,
    nextCharging: false,
  };
}

export function pickRandomStarterPhone(maxPricePln = 3500): {
  phone: PhoneModel;
  colorId: PhoneColorId;
} {
  const eligibleModels = PHONES_CATALOG.filter((p) => p.price <= maxPricePln);
  const pool = eligibleModels.length > 0 ? eligibleModels : PHONES_CATALOG.slice(0, 1);
  const phone = pool[Math.floor(Math.random() * pool.length)] ?? pool[0];

  const standardColors = PHONE_COLORS.filter((c) => c.surcharge === 0);
  const colorPool = standardColors.length > 0 ? standardColors : PHONE_COLORS;
  const colorSpec = colorPool[Math.floor(Math.random() * colorPool.length)];

  return {
    phone,
    colorId: colorSpec ? colorSpec.id : DEFAULT_PHONE_COLOR_ID,
  };
}

