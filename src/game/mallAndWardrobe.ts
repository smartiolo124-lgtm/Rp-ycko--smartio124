import { formatPLN } from './catalog';
import { applyHappinessDelta } from './happiness';
import type {
  ModularClothingSlot,
  ModularClothingTier,
  ModularWardrobeState,
  OnlineOrderItem,
  OnlineOrderRecord,
  OutfitSpec,
  PlayerElectronicsState,
  PlayerHomeGymState,
  SaveGame,
} from './types';

// ============================================================================
// 1. MODULAR 3-SLOT WARDROBE CATALOG (TOPS / BOTTOMS / SHOES — 57 ITEMS)
//    From cheapest second-hand thrift pieces to ultra-luxury designer brands
// ============================================================================

export interface ModularClothingItem {
  id: string;
  slot: ModularClothingSlot;
  tier: ModularClothingTier;
  brand: string;
  name: string;
  shortName: string;
  conditionLabel: 'Używane' | 'Nowe';
  price: number;
  icon: string;
  primaryHex: string;
  accentHex: string;
  styleTag: string;
  description: string;
  prestigeBonus: number;
  jobInterviewBonus: number;
  courtBonus: number;
  nightStealthBonus: number;
  stressReliefBonus: number;
}

export const DEFAULT_TOP_ID = 'top_used_tshirt_grey';
export const DEFAULT_BOTTOM_ID = 'bot_used_joggers_basic';
export const DEFAULT_SHOE_ID = 'shoe_used_sneakers_basic';

export const MODULAR_CLOTHING_TIER_META: Record<
  ModularClothingTier,
  { label: string; shortLabel: string; accentClass: string }
> = {
  used: { label: 'Lumpeks / Używane', shortLabel: 'Używane', accentClass: 'text-amber-300' },
  budget: { label: 'Sieciówki / Budżetowe', shortLabel: 'Budżetowe', accentClass: 'text-slate-300' },
  branded: { label: 'Markowe & Streetwear', shortLabel: 'Markowe', accentClass: 'text-sky-300' },
  premium: { label: 'Premium & Biznes', shortLabel: 'Premium', accentClass: 'text-emerald-300' },
  luxury: { label: 'Luxury & Haute Couture', shortLabel: 'Luksusowe', accentClass: 'text-yellow-300' },
};

export const MODULAR_CLOTHING_CATALOG: ModularClothingItem[] = [
  // ===================== TOPS / BLUZY / KURTKI (21) =====================
  {
    id: 'top_used_tshirt_grey',
    slot: 'top',
    tier: 'used',
    brand: 'Szafa Startowa',
    name: 'Sprany T-shirt Podstawowy Szary',
    shortName: 'Sprany T-shirt',
    conditionLabel: 'Używane',
    price: 0,
    icon: '👕',
    primaryHex: '#cbd5e1',
    accentHex: '#94a3b8',
    styleTag: 'Startowy',
    description: 'Zwykła znoszona koszulka z szafy na początek — niczym się nie wyróżnia.',
    prestigeBonus: 0,
    jobInterviewBonus: 0,
    courtBonus: 0,
    nightStealthBonus: 0,
    stressReliefBonus: 0,
  },
  {
    id: 'top_used_hoodie_faded',
    slot: 'top',
    tier: 'used',
    brand: 'Lumpeks',
    name: 'Używana Bluza z Kapturem Wyblakła',
    shortName: 'Bluza z Lumpeksu',
    conditionLabel: 'Używane',
    price: 22,
    icon: '🧥',
    primaryHex: '#475569',
    accentHex: '#334155',
    styleTag: 'Second-hand',
    description: 'Ciepła, lekko sprana bluza kupiona na wagę w second-handzie za grosze.',
    prestigeBonus: 1,
    jobInterviewBonus: 0,
    courtBonus: 0,
    nightStealthBonus: 0.02,
    stressReliefBonus: 0.01,
  },
  {
    id: 'top_used_flannel',
    slot: 'top',
    tier: 'used',
    brand: 'Lumpeks Vintage',
    name: 'Używana Koszula Flanelowa w Kratę',
    shortName: 'Flanela Vintage',
    conditionLabel: 'Używane',
    price: 35,
    icon: '👔',
    primaryHex: '#991b1b',
    accentHex: '#1f2937',
    styleTag: 'Vintage / Luźny',
    description: 'Klasyczna używana flanela w kratę z lat 90., wygodna na co dzień.',
    prestigeBonus: 2,
    jobInterviewBonus: 0.01,
    courtBonus: 0,
    nightStealthBonus: 0,
    stressReliefBonus: 0.02,
  },
  {
    id: 'top_used_windbreaker',
    slot: 'top',
    tier: 'used',
    brand: 'Second-Hand 90s',
    name: 'Używana Wiatrówka Retro Ortalion',
    shortName: 'Wiatrówka Retro',
    conditionLabel: 'Używane',
    price: 49,
    icon: '🧥',
    primaryHex: '#1d4ed8',
    accentHex: '#facc15',
    styleTag: 'Retro / Osiedle',
    description: 'Lekka ortalionowa wiatrówka z drugiego obiegu — chroni od wiatru.',
    prestigeBonus: 3,
    jobInterviewBonus: 0,
    courtBonus: 0,
    nightStealthBonus: 0.01,
    stressReliefBonus: 0.02,
  },
  {
    id: 'top_used_zip_black',
    slot: 'top',
    tier: 'used',
    brand: 'Lumpeks Sport',
    name: 'Używana Czarna Bluza z Kapturem Zip',
    shortName: 'Czarna Bluza Używana',
    conditionLabel: 'Używane',
    price: 58,
    icon: '🖤',
    primaryHex: '#18181b',
    accentHex: '#27272a',
    styleTag: 'Nocny / Stealth',
    description: 'Matowa czarna bluza z kapturem z drugiego obiegu — dobrze kryje sylwetkę po zmroku.',
    prestigeBonus: 2,
    jobInterviewBonus: 0,
    courtBonus: 0,
    nightStealthBonus: 0.06,
    stressReliefBonus: 0.02,
  },
  {
    id: 'top_budget_hoodie_olive',
    slot: 'top',
    tier: 'budget',
    brand: 'BasicWear',
    name: 'Bluza Hoodie Bawełniana Oliwkowa',
    shortName: 'Hoodie Oliwkowe',
    conditionLabel: 'Nowe',
    price: 99,
    icon: '🧥',
    primaryHex: '#3f6212',
    accentHex: '#1a2e05',
    styleTag: 'Codzienny',
    description: 'Nowa, miękka bluza z kapturem z sieciówki w kolorze oliwkowym.',
    prestigeBonus: 5,
    jobInterviewBonus: 0.01,
    courtBonus: 0,
    nightStealthBonus: 0.02,
    stressReliefBonus: 0.04,
  },
  {
    id: 'top_budget_crewneck_navy',
    slot: 'top',
    tier: 'budget',
    brand: 'UrbanBasic',
    name: 'Bluza Crewneck Granatowa Klasyczna',
    shortName: 'Crewneck Granat',
    conditionLabel: 'Nowe',
    price: 129,
    icon: '👕',
    primaryHex: '#1e3a8a',
    accentHex: '#172554',
    styleTag: 'Schludny',
    description: 'Czysta granatowa bluza bez kaptura — wygląda dobrze na mieście i w pracy.',
    prestigeBonus: 7,
    jobInterviewBonus: 0.02,
    courtBonus: 0.01,
    nightStealthBonus: 0,
    stressReliefBonus: 0.04,
  },
  {
    id: 'top_budget_zip_charcoal',
    slot: 'top',
    tier: 'budget',
    brand: 'MetroLine',
    name: 'Rozpinana Bluza Grafitowa Heavy',
    shortName: 'Bluza Grafitowa',
    conditionLabel: 'Nowe',
    price: 169,
    icon: '🧥',
    primaryHex: '#27272a',
    accentHex: '#52525b',
    styleTag: 'Miejski',
    description: 'Gruba gramatura 380g i solidny metalowy suwak — wygodna bluza na chłodne wieczory.',
    prestigeBonus: 9,
    jobInterviewBonus: 0.01,
    courtBonus: 0,
    nightStealthBonus: 0.04,
    stressReliefBonus: 0.05,
  },
  {
    id: 'top_budget_bomber_street',
    slot: 'top',
    tier: 'budget',
    brand: 'StreetCraft',
    name: 'Kurtka Bomberka Miejska Khaki',
    shortName: 'Bomberka Miejska',
    conditionLabel: 'Nowe',
    price: 259,
    icon: '🧥',
    primaryHex: '#365314',
    accentHex: '#1c1917',
    styleTag: 'Streetwear',
    description: 'Lekka kurtka bomberka ze ściągaczami i kieszenią na rękawie.',
    prestigeBonus: 13,
    jobInterviewBonus: 0.02,
    courtBonus: 0,
    nightStealthBonus: 0.02,
    stressReliefBonus: 0.06,
  },
  {
    id: 'top_brand_adidas_hoodie',
    slot: 'top',
    tier: 'branded',
    brand: 'Adidas Originals',
    name: 'Adidas Originals Trefoil Hoodie',
    shortName: 'Adidas Hoodie',
    conditionLabel: 'Nowe',
    price: 389,
    icon: '🧥',
    primaryHex: '#0f172a',
    accentHex: '#f8fafc',
    styleTag: 'Sport Markowy',
    description: 'Kultowa markowa bluza z bawełny frotte i klasycznym logo na piersi.',
    prestigeBonus: 18,
    jobInterviewBonus: 0.02,
    courtBonus: 0,
    nightStealthBonus: 0.03,
    stressReliefBonus: 0.07,
  },
  {
    id: 'top_brand_nike_tech',
    slot: 'top',
    tier: 'branded',
    brand: 'Nike',
    name: 'Nike Tech Fleece Full-Zip Czarna',
    shortName: 'Nike Tech Fleece',
    conditionLabel: 'Nowe',
    price: 549,
    icon: '🖤',
    primaryHex: '#111827',
    accentHex: '#374151',
    styleTag: 'Techwear / Stealth',
    description: 'Lekka, matowa bluza Nike Tech Fleece z klejonymi kieszeniami — świetny wygląd i maskowanie w nocy.',
    prestigeBonus: 24,
    jobInterviewBonus: 0.02,
    courtBonus: 0,
    nightStealthBonus: 0.08,
    stressReliefBonus: 0.08,
  },
  {
    id: 'top_brand_tnf_fleece',
    slot: 'top',
    tier: 'branded',
    brand: 'The North Face',
    name: 'The North Face Nuptse & Polar Softshell',
    shortName: 'North Face Kurtka',
    conditionLabel: 'Nowe',
    price: 890,
    icon: '🏔️',
    primaryHex: '#18181b',
    accentHex: '#e2e8f0',
    styleTag: 'Outdoor / Street',
    description: 'Puchowy klasyk uliczny odporny na mróz i wiatr — wysoki komfort termiczny.',
    prestigeBonus: 30,
    jobInterviewBonus: 0.03,
    courtBonus: 0.01,
    nightStealthBonus: 0.04,
    stressReliefBonus: 0.09,
  },
  {
    id: 'top_brand_carhartt_jacket',
    slot: 'top',
    tier: 'branded',
    brand: 'Carhartt WIP',
    name: 'Carhartt WIP Detroit Work Jacket',
    shortName: 'Carhartt Detroit',
    conditionLabel: 'Nowe',
    price: 1090,
    icon: '🧥',
    primaryHex: '#78350f',
    accentHex: '#292524',
    styleTag: 'Workwear Premium',
    description: 'Grube płótno Dearborn Canvas i sztruksowy kołnierz — niezniszczalny klasyk.',
    prestigeBonus: 34,
    jobInterviewBonus: 0.03,
    courtBonus: 0.01,
    nightStealthBonus: 0.02,
    stressReliefBonus: 0.09,
  },
  {
    id: 'top_brand_ralph_halfzip',
    slot: 'top',
    tier: 'branded',
    brand: 'Polo Ralph Lauren',
    name: 'Polo Ralph Lauren Half-Zip Sweter',
    shortName: 'Ralph Lauren Half-Zip',
    conditionLabel: 'Nowe',
    price: 1290,
    icon: '🐎',
    primaryHex: '#1e3a5f',
    accentHex: '#f1f5f9',
    styleTag: 'Smart Casual',
    description: 'Elegancka bluza swetrowa na suwak pod szyją — budzi zaufanie w pracy i urzędach.',
    prestigeBonus: 40,
    jobInterviewBonus: 0.05,
    courtBonus: 0.04,
    nightStealthBonus: 0,
    stressReliefBonus: 0.08,
  },
  {
    id: 'top_prem_stone_island',
    slot: 'top',
    tier: 'premium',
    brand: 'Stone Island',
    name: 'Stone Island Compass Heavy Hoodie',
    shortName: 'Stone Island Hoodie',
    conditionLabel: 'Nowe',
    price: 2450,
    icon: '🧭',
    primaryHex: '#0f172a',
    accentHex: '#facc15',
    styleTag: 'Hype / Premium',
    description: 'Gruba włoska bawełna z charakterystyczną naszywką kompasu na rękawie.',
    prestigeBonus: 58,
    jobInterviewBonus: 0.04,
    courtBonus: 0.02,
    nightStealthBonus: 0.04,
    stressReliefBonus: 0.11,
  },
  {
    id: 'top_prem_blazer_navy',
    slot: 'top',
    tier: 'premium',
    brand: 'Hugo Boss Tailored',
    name: 'Marynarka Biznesowa Wełna + Biała Koszula',
    shortName: 'Marynarka Biznesowa',
    conditionLabel: 'Nowe',
    price: 3200,
    icon: '👔',
    primaryHex: '#172554',
    accentHex: '#f8fafc',
    styleTag: 'Biznes / Sąd & Etat',
    description: 'Idealnie skrojona granatowa marynarka z koszulą — silny bonus w pracy na etat i przed sądem mSĄD.',
    prestigeBonus: 66,
    jobInterviewBonus: 0.08,
    courtBonus: 0.09,
    nightStealthBonus: 0,
    stressReliefBonus: 0.09,
  },
  {
    id: 'top_prem_moncler_down',
    slot: 'top',
    tier: 'premium',
    brand: 'Moncler',
    name: 'Moncler Maya Lakierowana Puchówka',
    shortName: 'Moncler Maya',
    conditionLabel: 'Nowe',
    price: 6900,
    icon: '❄️',
    primaryHex: '#09090b',
    accentHex: '#ef4444',
    styleTag: 'Luxury Sport',
    description: 'Ikoniczna puchowa kurtka klasy premium — natychmiast podnosi status na mieście.',
    prestigeBonus: 92,
    jobInterviewBonus: 0.05,
    courtBonus: 0.04,
    nightStealthBonus: 0.02,
    stressReliefBonus: 0.13,
  },
  {
    id: 'top_lux_balenciaga_hoodie',
    slot: 'top',
    tier: 'luxury',
    brand: 'Balenciaga',
    name: 'Balenciaga Heavy Tape Oversize Hoodie',
    shortName: 'Balenciaga Hoodie',
    conditionLabel: 'Nowe',
    price: 11800,
    icon: '💎',
    primaryHex: '#18181b',
    accentHex: '#e4e4e7',
    styleTag: 'Designer Street',
    description: 'Ciężka designerska bluza oversize z francuskiego domu mody.',
    prestigeBonus: 120,
    jobInterviewBonus: 0.05,
    courtBonus: 0.03,
    nightStealthBonus: 0.04,
    stressReliefBonus: 0.16,
  },
  {
    id: 'top_lux_gucci_monogram',
    slot: 'top',
    tier: 'luxury',
    brand: 'Gucci',
    name: 'Gucci GG Jacquard Technical Jacket',
    shortName: 'Gucci GG Jacket',
    conditionLabel: 'Nowe',
    price: 19500,
    icon: '✨',
    primaryHex: '#451a03',
    accentHex: '#d97706',
    styleTag: 'Luxury Monogram',
    description: 'Żakardowa bluza-kurtka z monogramem i zielono-czerwonymi taśmami.',
    prestigeBonus: 155,
    jobInterviewBonus: 0.07,
    courtBonus: 0.06,
    nightStealthBonus: 0,
    stressReliefBonus: 0.18,
  },
  {
    id: 'top_lux_loro_cashmere',
    slot: 'top',
    tier: 'luxury',
    brand: 'Loro Piana',
    name: 'Loro Piana Baby Cashmere Old Money',
    shortName: 'Loro Piana Kaszmir',
    conditionLabel: 'Nowe',
    price: 36000,
    icon: '🥂',
    primaryHex: '#d6d3d1',
    accentHex: '#78716c',
    styleTag: 'Old Money / Elita',
    description: 'Dyskretny szczyt włoskiego luksusu — najwyższa klasa na spotkaniach VIP i w sądzie.',
    prestigeBonus: 195,
    jobInterviewBonus: 0.1,
    courtBonus: 0.11,
    nightStealthBonus: 0,
    stressReliefBonus: 0.2,
  },
  {
    id: 'top_lux_lv_imperial',
    slot: 'top',
    tier: 'luxury',
    brand: 'Louis Vuitton',
    name: 'Louis Vuitton Monogram Shearling VIP',
    shortName: 'LV Monogram VIP',
    conditionLabel: 'Nowe',
    price: 78000,
    icon: '👑',
    primaryHex: '#271a11',
    accentHex: '#f59e0b',
    styleTag: 'Haute Couture',
    description: 'Limitowana kurtka skórzana z tłoczonym monogramem i złotymi okuciami — aura milionera.',
    prestigeBonus: 255,
    jobInterviewBonus: 0.12,
    courtBonus: 0.12,
    nightStealthBonus: 0,
    stressReliefBonus: 0.24,
  },

  // ===================== BOTTOMS / SPODNIE (18) =====================
  {
    id: 'bot_used_joggers_basic',
    slot: 'bottom',
    tier: 'used',
    brand: 'Szafa Startowa',
    name: 'Zwykłe Spodnie Dresowe Znoszone',
    shortName: 'Stare Dresy',
    conditionLabel: 'Używane',
    price: 0,
    icon: '👖',
    primaryHex: '#334155',
    accentHex: '#1e293b',
    styleTag: 'Startowy',
    description: 'Podstawowe, lekko wypchane na kolanach dresy na start gry.',
    prestigeBonus: 0,
    jobInterviewBonus: 0,
    courtBonus: 0,
    nightStealthBonus: 0,
    stressReliefBonus: 0,
  },
  {
    id: 'bot_used_jeans_worn',
    slot: 'bottom',
    tier: 'used',
    brand: 'Lumpeks',
    name: 'Przetarte Jeansy z Second-Handu',
    shortName: 'Jeansy z Lumpeksu',
    conditionLabel: 'Używane',
    price: 24,
    icon: '👖',
    primaryHex: '#3b5998',
    accentHex: '#1e3a8a',
    styleTag: 'Second-hand',
    description: 'Używane jasnoniebieskie jeansy z drobnymi przetarciami na nogawkach.',
    prestigeBonus: 1,
    jobInterviewBonus: 0,
    courtBonus: 0,
    nightStealthBonus: 0,
    stressReliefBonus: 0.01,
  },
  {
    id: 'bot_used_cargo_khaki',
    slot: 'bottom',
    tier: 'used',
    brand: 'Lumpeks Militaria',
    name: 'Używane Bojówki Cargo Khaki',
    shortName: 'Bojówki Używane',
    conditionLabel: 'Używane',
    price: 38,
    icon: '🩳',
    primaryHex: '#4d5d3b',
    accentHex: '#2f3b23',
    styleTag: 'Użytkowy',
    description: 'Pojemne kieszenie i wytrzymały materiał z drugiego obiegu.',
    prestigeBonus: 2,
    jobInterviewBonus: 0,
    courtBonus: 0,
    nightStealthBonus: 0.02,
    stressReliefBonus: 0.01,
  },
  {
    id: 'bot_used_track_black',
    slot: 'bottom',
    tier: 'used',
    brand: 'Lumpeks Sport',
    name: 'Używane Czarne Spodnie Dresowe',
    shortName: 'Czarne Dresy Uż.',
    conditionLabel: 'Używane',
    price: 45,
    icon: '🖤',
    primaryHex: '#111318',
    accentHex: '#27272a',
    styleTag: 'Nocny',
    description: 'Ciemne używane joggery bez odblasków — dobre na wieczorne wyjścia.',
    prestigeBonus: 2,
    jobInterviewBonus: 0,
    courtBonus: 0,
    nightStealthBonus: 0.04,
    stressReliefBonus: 0.02,
  },
  {
    id: 'bot_budget_joggers_grey',
    slot: 'bottom',
    tier: 'budget',
    brand: 'BasicWear',
    name: 'Joggery Bawełniane Melanż Szare',
    shortName: 'Joggery Szare',
    conditionLabel: 'Nowe',
    price: 89,
    icon: '👖',
    primaryHex: '#64748b',
    accentHex: '#475569',
    styleTag: 'Wygodne',
    description: 'Nowe miękkie joggery z sieciówki ze ściągaczami przy kostkach.',
    prestigeBonus: 4,
    jobInterviewBonus: 0,
    courtBonus: 0,
    nightStealthBonus: 0,
    stressReliefBonus: 0.03,
  },
  {
    id: 'bot_budget_jeans_indigo',
    slot: 'bottom',
    tier: 'budget',
    brand: 'DenimBasic',
    name: 'Klasyczne Jeansy Slim Ciemny Granat',
    shortName: 'Jeansy Indigo',
    conditionLabel: 'Nowe',
    price: 139,
    icon: '👖',
    primaryHex: '#1e3a8a',
    accentHex: '#172554',
    styleTag: 'Uniwersalne',
    description: 'Schludne ciemne jeansy pasujące do każdej bluzy i kurtki.',
    prestigeBonus: 7,
    jobInterviewBonus: 0.02,
    courtBonus: 0.01,
    nightStealthBonus: 0.01,
    stressReliefBonus: 0.03,
  },
  {
    id: 'bot_budget_chinos_beige',
    slot: 'bottom',
    tier: 'budget',
    brand: 'UrbanBasic',
    name: 'Spodnie Chinosy Piaskowy Beż',
    shortName: 'Chinosy Beżowe',
    conditionLabel: 'Nowe',
    price: 169,
    icon: '👖',
    primaryHex: '#a89070',
    accentHex: '#786248',
    styleTag: 'Smart Casual',
    description: 'Eleganckie materiałowe chinosy świetne do pracy biurowej.',
    prestigeBonus: 9,
    jobInterviewBonus: 0.03,
    courtBonus: 0.02,
    nightStealthBonus: 0,
    stressReliefBonus: 0.03,
  },
  {
    id: 'bot_budget_cargo_black',
    slot: 'bottom',
    tier: 'budget',
    brand: 'StreetCraft',
    name: 'Spodnie Cargo Street Czarne Ripstop',
    shortName: 'Cargo Czarne',
    conditionLabel: 'Nowe',
    price: 219,
    icon: '👖',
    primaryHex: '#18181b',
    accentHex: '#3f3f46',
    styleTag: 'Streetwear',
    description: 'Modne czarne bojówki z trokami i kieszeniami bocznymi.',
    prestigeBonus: 11,
    jobInterviewBonus: 0.01,
    courtBonus: 0,
    nightStealthBonus: 0.04,
    stressReliefBonus: 0.04,
  },
  {
    id: 'bot_brand_levis_501',
    slot: 'bottom',
    tier: 'branded',
    brand: "Levi's",
    name: "Levi's 501 Original Selvedge Denim",
    shortName: "Levi's 501",
    conditionLabel: 'Nowe',
    price: 449,
    icon: '👖',
    primaryHex: '#1d4ed8',
    accentHex: '#1e3a8a',
    styleTag: 'Ikona Denim',
    description: 'Ponadczasowy gruby denim z prostą nogawką i skórzaną metką.',
    prestigeBonus: 18,
    jobInterviewBonus: 0.02,
    courtBonus: 0.02,
    nightStealthBonus: 0,
    stressReliefBonus: 0.05,
  },
  {
    id: 'bot_brand_nike_tech_pants',
    slot: 'bottom',
    tier: 'branded',
    brand: 'Nike',
    name: 'Nike Tech Fleece Joggers Czarne',
    shortName: 'Nike Tech Spodnie',
    conditionLabel: 'Nowe',
    price: 479,
    icon: '🖤',
    primaryHex: '#0f172a',
    accentHex: '#334155',
    styleTag: 'Techwear / Stealth',
    description: 'Dopasowane spodnie dresowe z długą kieszenią na suwak — lekkość i nocny kamuflaż.',
    prestigeBonus: 20,
    jobInterviewBonus: 0.01,
    courtBonus: 0,
    nightStealthBonus: 0.06,
    stressReliefBonus: 0.06,
  },
  {
    id: 'bot_brand_carhartt_carpenter',
    slot: 'bottom',
    tier: 'branded',
    brand: 'Carhartt WIP',
    name: 'Carhartt WIP Double Knee Carpenter',
    shortName: 'Carhartt Double Knee',
    conditionLabel: 'Nowe',
    price: 590,
    icon: '👖',
    primaryHex: '#57534e',
    accentHex: '#292524',
    styleTag: 'Street / Workwear',
    description: 'Szerokie, podwójnie wzmacniane spodnie uliczne w stylu skate/workwear.',
    prestigeBonus: 24,
    jobInterviewBonus: 0.01,
    courtBonus: 0,
    nightStealthBonus: 0.02,
    stressReliefBonus: 0.06,
  },
  {
    id: 'bot_brand_diesel_denim',
    slot: 'bottom',
    tier: 'branded',
    brand: 'Diesel',
    name: 'Diesel D-Rise Baggy Designer Jeans',
    shortName: 'Diesel D-Rise',
    conditionLabel: 'Nowe',
    price: 1290,
    icon: '👖',
    primaryHex: '#334155',
    accentHex: '#94a3b8',
    styleTag: 'Fashion Denim',
    description: 'Włoski designerski denim o nowoczesnym kroju.',
    prestigeBonus: 34,
    jobInterviewBonus: 0.02,
    courtBonus: 0.01,
    nightStealthBonus: 0.01,
    stressReliefBonus: 0.07,
  },
  {
    id: 'bot_prem_hugo_wool',
    slot: 'bottom',
    tier: 'premium',
    brand: 'Hugo Boss',
    name: 'Spodnie Garniturowe z Wełny Virgin',
    shortName: 'Spodnie Garniturowe',
    conditionLabel: 'Nowe',
    price: 1850,
    icon: '👔',
    primaryHex: '#1e293b',
    accentHex: '#0f172a',
    styleTag: 'Biznes / Sąd',
    description: 'Klasyczne spodnie w kant z wełny — podnoszą autorytet w pracy i sądzie mSĄD.',
    prestigeBonus: 46,
    jobInterviewBonus: 0.05,
    courtBonus: 0.06,
    nightStealthBonus: 0,
    stressReliefBonus: 0.06,
  },
  {
    id: 'bot_prem_amiri_jeans',
    slot: 'bottom',
    tier: 'premium',
    brand: 'Amiri',
    name: 'Amiri MX1 Leather-Patch Denim',
    shortName: 'Amiri MX1',
    conditionLabel: 'Nowe',
    price: 4900,
    icon: '💎',
    primaryHex: '#18181b',
    accentHex: '#52525b',
    styleTag: 'Luxury Street',
    description: 'Ręcznie wykańczane japońskie jeansy ze skórzanymi panelami z Los Angeles.',
    prestigeBonus: 72,
    jobInterviewBonus: 0.03,
    courtBonus: 0.02,
    nightStealthBonus: 0.03,
    stressReliefBonus: 0.09,
  },
  {
    id: 'bot_prem_zegna_tailored',
    slot: 'bottom',
    tier: 'premium',
    brand: 'Ermenegildo Zegna',
    name: 'Zegna Tailored Wełna Super 180s',
    shortName: 'Zegna Super 180s',
    conditionLabel: 'Nowe',
    price: 7400,
    icon: '🎩',
    primaryHex: '#1c1917',
    accentHex: '#44403c',
    styleTag: 'Elita Biznesowa',
    description: 'Włoskie spodnie z najszlachetniejszej wełny — perfekcyjne układanie materiału.',
    prestigeBonus: 90,
    jobInterviewBonus: 0.06,
    courtBonus: 0.07,
    nightStealthBonus: 0,
    stressReliefBonus: 0.1,
  },
  {
    id: 'bot_lux_rick_cargos',
    slot: 'bottom',
    tier: 'luxury',
    brand: 'Rick Owens',
    name: 'Rick Owens Bauhaus Technical Cargo',
    shortName: 'Rick Owens Cargo',
    conditionLabel: 'Nowe',
    price: 12800,
    icon: '🖤',
    primaryHex: '#09090b',
    accentHex: '#a1a1aa',
    styleTag: 'Avant-Garde',
    description: 'Awangardowe czarne spodnie z metalowymi zamkami Bauhaus.',
    prestigeBonus: 118,
    jobInterviewBonus: 0.04,
    courtBonus: 0.02,
    nightStealthBonus: 0.05,
    stressReliefBonus: 0.12,
  },
  {
    id: 'bot_lux_prada_nylon',
    slot: 'bottom',
    tier: 'luxury',
    brand: 'Prada',
    name: 'Prada Re-Nylon Technical Trousers',
    shortName: 'Prada Re-Nylon',
    conditionLabel: 'Nowe',
    price: 19500,
    icon: '✨',
    primaryHex: '#111827',
    accentHex: '#e2e8f0',
    styleTag: 'Milano Luxury',
    description: 'Techniczny luksusowy nylon z charakterystycznym emaliowanym trójkątem.',
    prestigeBonus: 145,
    jobInterviewBonus: 0.06,
    courtBonus: 0.05,
    nightStealthBonus: 0.03,
    stressReliefBonus: 0.14,
  },
  {
    id: 'bot_lux_brunello_cashmere',
    slot: 'bottom',
    tier: 'luxury',
    brand: 'Brunello Cucinelli',
    name: 'Brunello Cucinelli Kaszmir & Jedwab',
    shortName: 'Cucinelli Kaszmir',
    conditionLabel: 'Nowe',
    price: 42000,
    icon: '👑',
    primaryHex: '#44403c',
    accentHex: '#d6d3d1',
    styleTag: 'Imperial Old Money',
    description: 'Ręcznie szyte włoskie spodnie z kaszmiru i jedwabiu — najwyższy poziom klasy.',
    prestigeBonus: 190,
    jobInterviewBonus: 0.08,
    courtBonus: 0.09,
    nightStealthBonus: 0,
    stressReliefBonus: 0.16,
  },

  // ===================== SHOES / BUTY (18) =====================
  {
    id: 'shoe_used_sneakers_basic',
    slot: 'shoes',
    tier: 'used',
    brand: 'Szafa Startowa',
    name: 'Stare Tenisówki Codzienne',
    shortName: 'Stare Tenisówki',
    conditionLabel: 'Używane',
    price: 0,
    icon: '👟',
    primaryHex: '#64748b',
    accentHex: '#cbd5e1',
    styleTag: 'Startowe',
    description: 'Wysłużone tenisówki ze startowej szafy — przetarte podeszwy, ale jeszcze dają radę.',
    prestigeBonus: 0,
    jobInterviewBonus: 0,
    courtBonus: 0,
    nightStealthBonus: 0,
    stressReliefBonus: 0,
  },
  {
    id: 'shoe_used_canvas',
    slot: 'shoes',
    tier: 'used',
    brand: 'Lumpeks',
    name: 'Używane Trampki Płócienne Czarne',
    shortName: 'Trampki Używane',
    conditionLabel: 'Używane',
    price: 19,
    icon: '👟',
    primaryHex: '#18181b',
    accentHex: '#f1f5f9',
    styleTag: 'Second-hand',
    description: 'Tanie używane trampki z bazarku — lekkie i przewiewne.',
    prestigeBonus: 1,
    jobInterviewBonus: 0,
    courtBonus: 0,
    nightStealthBonus: 0.01,
    stressReliefBonus: 0.01,
  },
  {
    id: 'shoe_used_runners',
    slot: 'shoes',
    tier: 'used',
    brand: 'Lumpeks Sport',
    name: 'Znoszone Adidasy Biegowe',
    shortName: 'Biegówki Używane',
    conditionLabel: 'Używane',
    price: 39,
    icon: '👟',
    primaryHex: '#2563eb',
    accentHex: '#e2e8f0',
    styleTag: 'Sport Używany',
    description: 'Używane buty sportowe na miękkiej piance, dobre na długie spacery.',
    prestigeBonus: 2,
    jobInterviewBonus: 0,
    courtBonus: 0,
    nightStealthBonus: 0,
    stressReliefBonus: 0.02,
  },
  {
    id: 'shoe_used_boots_work',
    slot: 'shoes',
    tier: 'used',
    brand: 'Second-Hand Work',
    name: 'Używane Trapery Robocze Skórzane',
    shortName: 'Trapery Używane',
    conditionLabel: 'Używane',
    price: 55,
    icon: '🥾',
    primaryHex: '#713f12',
    accentHex: '#292524',
    styleTag: 'Robocze',
    description: 'Solidne znoszone buty za kostkę z grubą podeszwą.',
    prestigeBonus: 3,
    jobInterviewBonus: 0.01,
    courtBonus: 0,
    nightStealthBonus: 0,
    stressReliefBonus: 0.01,
  },
  {
    id: 'shoe_budget_white_court',
    slot: 'shoes',
    tier: 'budget',
    brand: 'BasicStep',
    name: 'Białe Sneakersy Miejskie Court',
    shortName: 'Białe Sneakersy',
    conditionLabel: 'Nowe',
    price: 119,
    icon: '👟',
    primaryHex: '#f8fafc',
    accentHex: '#cbd5e1',
    styleTag: 'Czysty Look',
    description: 'Świeże białe sneakersy z sieciówki pasujące do każdych spodni.',
    prestigeBonus: 6,
    jobInterviewBonus: 0.01,
    courtBonus: 0.01,
    nightStealthBonus: 0,
    stressReliefBonus: 0.03,
  },
  {
    id: 'shoe_budget_black_run',
    slot: 'shoes',
    tier: 'budget',
    brand: 'SprintBasic',
    name: 'Czarne Buty Sportowe Mesh',
    shortName: 'Czarne Sportowe',
    conditionLabel: 'Nowe',
    price: 149,
    icon: '👟',
    primaryHex: '#09090b',
    accentHex: '#27272a',
    styleTag: 'Ciche / Sport',
    description: 'Lekkie, całkowicie czarne buty na cichej podeszwie.',
    prestigeBonus: 7,
    jobInterviewBonus: 0,
    courtBonus: 0,
    nightStealthBonus: 0.03,
    stressReliefBonus: 0.03,
  },
  {
    id: 'shoe_budget_chelsea',
    slot: 'shoes',
    tier: 'budget',
    brand: 'MetroStep',
    name: 'Sztyblety Miejskie Czarne',
    shortName: 'Sztyblety Czarne',
    conditionLabel: 'Nowe',
    price: 229,
    icon: '👞',
    primaryHex: '#1c1917',
    accentHex: '#44403c',
    styleTag: 'Eleganckie',
    description: 'Schludne czarne sztyblety do chinosów lub garnituru.',
    prestigeBonus: 11,
    jobInterviewBonus: 0.02,
    courtBonus: 0.02,
    nightStealthBonus: 0,
    stressReliefBonus: 0.03,
  },
  {
    id: 'shoe_brand_adidas_campus',
    slot: 'shoes',
    tier: 'branded',
    brand: 'Adidas Originals',
    name: 'Adidas Campus 00s Szary Zamsz',
    shortName: 'Adidas Campus 00s',
    conditionLabel: 'Nowe',
    price: 490,
    icon: '👟',
    primaryHex: '#6b7280',
    accentHex: '#f8fafc',
    styleTag: 'Streetwear Hit',
    description: 'Szerokie sznurówki i miękki zamsz — najpopularniejsze buty na mieście.',
    prestigeBonus: 18,
    jobInterviewBonus: 0.01,
    courtBonus: 0,
    nightStealthBonus: 0,
    stressReliefBonus: 0.05,
  },
  {
    id: 'shoe_brand_af1_white',
    slot: 'shoes',
    tier: 'branded',
    brand: 'Nike',
    name: "Nike Air Force 1 '07 Triple White",
    shortName: 'Air Force 1',
    conditionLabel: 'Nowe',
    price: 539,
    icon: '👟',
    primaryHex: '#ffffff',
    accentHex: '#e2e8f0',
    styleTag: 'Klasyk',
    description: 'Ponadczasowe skórzane Air Force 1 — zawsze wyglądają świeżo.',
    prestigeBonus: 20,
    jobInterviewBonus: 0.02,
    courtBonus: 0.01,
    nightStealthBonus: 0,
    stressReliefBonus: 0.05,
  },
  {
    id: 'shoe_brand_nb_9060',
    slot: 'shoes',
    tier: 'branded',
    brand: 'New Balance',
    name: 'New Balance 9060 Sea Salt',
    shortName: 'New Balance 9060',
    conditionLabel: 'Nowe',
    price: 849,
    icon: '👟',
    primaryHex: '#d6d3d1',
    accentHex: '#475569',
    styleTag: 'Komfort Premium',
    description: 'Maksymalna amortyzacja i masywna futurystyczna bryła.',
    prestigeBonus: 26,
    jobInterviewBonus: 0.02,
    courtBonus: 0,
    nightStealthBonus: 0,
    stressReliefBonus: 0.07,
  },
  {
    id: 'shoe_brand_timberland',
    slot: 'shoes',
    tier: 'branded',
    brand: 'Timberland',
    name: 'Timberland 6-Inch Premium Wheat',
    shortName: 'Timberland 6-Inch',
    conditionLabel: 'Nowe',
    price: 990,
    icon: '🥾',
    primaryHex: '#b45309',
    accentHex: '#451a03',
    styleTag: 'Kultowe Trapery',
    description: 'Wodoodporny miodowy nubuk — ikona mody ulicznej na każdą pogodę.',
    prestigeBonus: 29,
    jobInterviewBonus: 0.02,
    courtBonus: 0.01,
    nightStealthBonus: 0,
    stressReliefBonus: 0.06,
  },
  {
    id: 'shoe_brand_jordan4',
    slot: 'shoes',
    tier: 'branded',
    brand: 'Jordan Brand',
    name: 'Air Jordan 4 Retro Bred Reimagined',
    shortName: 'Air Jordan 4',
    conditionLabel: 'Nowe',
    price: 1650,
    icon: '🏀',
    primaryHex: '#18181b',
    accentHex: '#dc2626',
    styleTag: 'Sneakerhead',
    description: 'Limitowane czarno-czerwone Jordany przyciągające wzrok znawców.',
    prestigeBonus: 42,
    jobInterviewBonus: 0.02,
    courtBonus: 0,
    nightStealthBonus: 0.02,
    stressReliefBonus: 0.08,
  },
  {
    id: 'shoe_prem_loake_oxford',
    slot: 'shoes',
    tier: 'premium',
    brand: 'Loake 1880',
    name: 'Skórzane Oksfordy Biznesowe Goodyear',
    shortName: 'Oksfordy Skórzane',
    conditionLabel: 'Nowe',
    price: 2150,
    icon: '👞',
    primaryHex: '#1c1917',
    accentHex: '#78350f',
    styleTag: 'Biznes / Sąd',
    description: 'Ręcznie szyte angielskie oksfordy z cielęcej skóry — idealne na rozprawę i rozmowę o pracę.',
    prestigeBonus: 48,
    jobInterviewBonus: 0.05,
    courtBonus: 0.06,
    nightStealthBonus: 0,
    stressReliefBonus: 0.06,
  },
  {
    id: 'shoe_prem_mcqueen',
    slot: 'shoes',
    tier: 'premium',
    brand: 'Alexander McQueen',
    name: 'Alexander McQueen Oversized Leather',
    shortName: 'McQueen Oversized',
    conditionLabel: 'Nowe',
    price: 3450,
    icon: '👟',
    primaryHex: '#f8fafc',
    accentHex: '#09090b',
    styleTag: 'Luxury Casual',
    description: 'Włoska skóra cielęca i podwyższona podeszwa — elegancki luksus na co dzień.',
    prestigeBonus: 64,
    jobInterviewBonus: 0.03,
    courtBonus: 0.03,
    nightStealthBonus: 0,
    stressReliefBonus: 0.08,
  },
  {
    id: 'shoe_prem_balenciaga_track',
    slot: 'shoes',
    tier: 'premium',
    brand: 'Balenciaga',
    name: 'Balenciaga Track / Triple S Czarne',
    shortName: 'Balenciaga Track',
    conditionLabel: 'Nowe',
    price: 5600,
    icon: '💎',
    primaryHex: '#09090b',
    accentHex: '#3f3f46',
    styleTag: 'High Fashion',
    description: 'Masywne wielowarstwowe sneakersy ze światowych wybiegów.',
    prestigeBonus: 82,
    jobInterviewBonus: 0.03,
    courtBonus: 0.02,
    nightStealthBonus: 0.02,
    stressReliefBonus: 0.09,
  },
  {
    id: 'shoe_lux_louboutin',
    slot: 'shoes',
    tier: 'luxury',
    brand: 'Christian Louboutin',
    name: 'Louboutin Red Sole Loafers VIP',
    shortName: 'Louboutin Red Sole',
    conditionLabel: 'Nowe',
    price: 9800,
    icon: '👞',
    primaryHex: '#09090b',
    accentHex: '#dc2626',
    styleTag: 'VIP / Czerwona Podeszwa',
    description: 'Czarny lakier i kultowa czerwona podeszwa — rozpoznawalny symbol bogactwa.',
    prestigeBonus: 112,
    jobInterviewBonus: 0.05,
    courtBonus: 0.06,
    nightStealthBonus: 0,
    stressReliefBonus: 0.11,
  },
  {
    id: 'shoe_lux_dior_b30',
    slot: 'shoes',
    tier: 'luxury',
    brand: 'Dior',
    name: 'Air Dior Low Collector Edition',
    shortName: 'Air Dior Collector',
    conditionLabel: 'Nowe',
    price: 26500,
    icon: '✨',
    primaryHex: '#e2e8f0',
    accentHex: '#1e3a8a',
    styleTag: 'Kolekcjonerskie',
    description: 'Włoska skóra i żakard Oblique z limitowanej numerowanej edycji.',
    prestigeBonus: 155,
    jobInterviewBonus: 0.05,
    courtBonus: 0.04,
    nightStealthBonus: 0,
    stressReliefBonus: 0.14,
  },
  {
    id: 'shoe_lux_berluti_bespoke',
    slot: 'shoes',
    tier: 'luxury',
    brand: 'Berluti Paris',
    name: 'Berluti Patina Bespoke Szyte na Miarę',
    shortName: 'Berluti Bespoke',
    conditionLabel: 'Nowe',
    price: 58000,
    icon: '👑',
    primaryHex: '#451a03',
    accentHex: '#f59e0b',
    styleTag: 'Imperial Bespoke',
    description: 'Ręcznie patynowane paryskie buty szyte na indywidualne kopyto — absolutny szczyt prestiżu.',
    prestigeBonus: 210,
    jobInterviewBonus: 0.08,
    courtBonus: 0.09,
    nightStealthBonus: 0,
    stressReliefBonus: 0.16,
  },
];

export const MODULAR_TOPS = MODULAR_CLOTHING_CATALOG.filter((i) => i.slot === 'top');
export const MODULAR_BOTTOMS = MODULAR_CLOTHING_CATALOG.filter((i) => i.slot === 'bottom');
export const MODULAR_SHOES = MODULAR_CLOTHING_CATALOG.filter((i) => i.slot === 'shoes');

export function getModularClothingItemById(id?: string | null): ModularClothingItem | null {
  if (!id) return null;
  return MODULAR_CLOTHING_CATALOG.find((item) => item.id === id) ?? null;
}

/** Migrates legacy preset OutfitIds into matching modular Top + Bottom + Shoes so older saves lose nothing. */
const LEGACY_OUTFIT_MIGRATION: Record<string, { top: string; bottom: string; shoes: string }> = {
  basic_tshirt: { top: DEFAULT_TOP_ID, bottom: DEFAULT_BOTTOM_ID, shoes: DEFAULT_SHOE_ID },
  tracksuit_black: {
    top: 'top_brand_nike_tech',
    bottom: 'bot_brand_nike_tech_pants',
    shoes: 'shoe_budget_black_run',
  },
  streetwear_bomber: {
    top: 'top_budget_bomber_street',
    bottom: 'bot_budget_jeans_indigo',
    shoes: 'shoe_budget_white_court',
  },
  leather_jacket: {
    top: 'top_brand_carhartt_jacket',
    bottom: 'bot_budget_cargo_black',
    shoes: 'shoe_brand_timberland',
  },
  suit_business: {
    top: 'top_prem_blazer_navy',
    bottom: 'bot_prem_hugo_wool',
    shoes: 'shoe_prem_loake_oxford',
  },
  luxury_designer: {
    top: 'top_prem_moncler_down',
    bottom: 'bot_prem_amiri_jeans',
    shoes: 'shoe_prem_mcqueen',
  },
  prestige_silk_polo: {
    top: 'top_brand_ralph_halfzip',
    bottom: 'bot_prem_zegna_tailored',
    shoes: 'shoe_prem_loake_oxford',
  },
  prestige_cashmere_blazer: {
    top: 'top_lux_loro_cashmere',
    bottom: 'bot_prem_zegna_tailored',
    shoes: 'shoe_lux_louboutin',
  },
  prestige_monogram_streetwear: {
    top: 'top_lux_balenciaga_hoodie',
    bottom: 'bot_lux_rick_cargos',
    shoes: 'shoe_prem_balenciaga_track',
  },
  prestige_bespoke_tuxedo: {
    top: 'top_lux_loro_cashmere',
    bottom: 'bot_lux_prada_nylon',
    shoes: 'shoe_lux_louboutin',
  },
  prestige_fur_shearling_vip: {
    top: 'top_lux_gucci_monogram',
    bottom: 'bot_lux_brunello_cashmere',
    shoes: 'shoe_lux_dior_b30',
  },
  prestige_royal_diamond_gala: {
    top: 'top_lux_lv_imperial',
    bottom: 'bot_lux_brunello_cashmere',
    shoes: 'shoe_lux_berluti_bespoke',
  },
};

export function createDefaultModularWardrobe(): ModularWardrobeState {
  return {
    ownedTopIds: [DEFAULT_TOP_ID],
    ownedBottomIds: [DEFAULT_BOTTOM_ID],
    ownedShoeIds: [DEFAULT_SHOE_ID],
    equippedTopId: DEFAULT_TOP_ID,
    equippedBottomId: DEFAULT_BOTTOM_ID,
    equippedShoeId: DEFAULT_SHOE_ID,
  };
}

export function normalizeModularWardrobe(
  rawWardrobe?: Partial<ModularWardrobeState> | null,
  legacyOwnedOutfitIds?: string[] | null,
  legacyEquippedOutfitId?: string | null
): ModularWardrobeState {
  const validTops = new Set(MODULAR_TOPS.map((i) => i.id));
  const validBottoms = new Set(MODULAR_BOTTOMS.map((i) => i.id));
  const validShoes = new Set(MODULAR_SHOES.map((i) => i.id));

  const tops = new Set<string>([DEFAULT_TOP_ID]);
  const bottoms = new Set<string>([DEFAULT_BOTTOM_ID]);
  const shoes = new Set<string>([DEFAULT_SHOE_ID]);

  if (rawWardrobe) {
    for (const id of rawWardrobe.ownedTopIds ?? []) if (validTops.has(id)) tops.add(id);
    for (const id of rawWardrobe.ownedBottomIds ?? []) if (validBottoms.has(id)) bottoms.add(id);
    for (const id of rawWardrobe.ownedShoeIds ?? []) if (validShoes.has(id)) shoes.add(id);
  } else if (Array.isArray(legacyOwnedOutfitIds)) {
    for (const oldId of legacyOwnedOutfitIds) {
      const mapped = LEGACY_OUTFIT_MIGRATION[oldId];
      if (mapped) {
        tops.add(mapped.top);
        bottoms.add(mapped.bottom);
        shoes.add(mapped.shoes);
      }
    }
  }

  const legacyEq =
    !rawWardrobe && legacyEquippedOutfitId ? LEGACY_OUTFIT_MIGRATION[legacyEquippedOutfitId] : null;

  const equippedTopId =
    rawWardrobe?.equippedTopId && tops.has(rawWardrobe.equippedTopId)
      ? rawWardrobe.equippedTopId
      : legacyEq && tops.has(legacyEq.top)
        ? legacyEq.top
        : DEFAULT_TOP_ID;

  const equippedBottomId =
    rawWardrobe?.equippedBottomId && bottoms.has(rawWardrobe.equippedBottomId)
      ? rawWardrobe.equippedBottomId
      : legacyEq && bottoms.has(legacyEq.bottom)
        ? legacyEq.bottom
        : DEFAULT_BOTTOM_ID;

  const equippedShoeId =
    rawWardrobe?.equippedShoeId && shoes.has(rawWardrobe.equippedShoeId)
      ? rawWardrobe.equippedShoeId
      : legacyEq && shoes.has(legacyEq.shoes)
        ? legacyEq.shoes
        : DEFAULT_SHOE_ID;

  return {
    ownedTopIds: Array.from(tops),
    ownedBottomIds: Array.from(bottoms),
    ownedShoeIds: Array.from(shoes),
    equippedTopId,
    equippedBottomId,
    equippedShoeId,
  };
}

export function getPlayerModularWardrobe(state: SaveGame): ModularWardrobeState {
  return normalizeModularWardrobe(
    state.modularWardrobe,
    state.ownedOutfitIds as string[] | undefined,
    state.equippedOutfitId
  );
}

export function getEquippedClothingCombo(state: SaveGame): {
  top: ModularClothingItem;
  bottom: ModularClothingItem;
  shoes: ModularClothingItem;
  totalPrestige: number;
  jobInterviewBonus: number;
  courtBonus: number;
  nightStealthBonus: number;
  stressReliefBonus: number;
  styleSummary: string;
} {
  const w = getPlayerModularWardrobe(state);
  const top = getModularClothingItemById(w.equippedTopId) ?? MODULAR_TOPS[0];
  const bottom = getModularClothingItemById(w.equippedBottomId) ?? MODULAR_BOTTOMS[0];
  const shoes = getModularClothingItemById(w.equippedShoeId) ?? MODULAR_SHOES[0];

  const totalPrestige = top.prestigeBonus + bottom.prestigeBonus + shoes.prestigeBonus;
  const jobInterviewBonus = Math.min(
    0.26,
    +(top.jobInterviewBonus + bottom.jobInterviewBonus + shoes.jobInterviewBonus).toFixed(3)
  );
  const courtBonus = Math.min(
    0.26,
    +(top.courtBonus + bottom.courtBonus + shoes.courtBonus).toFixed(3)
  );
  const nightStealthBonus = Math.min(
    0.18,
    +(top.nightStealthBonus + bottom.nightStealthBonus + shoes.nightStealthBonus).toFixed(3)
  );
  const stressReliefBonus = Math.min(
    0.45,
    +(top.stressReliefBonus + bottom.stressReliefBonus + shoes.stressReliefBonus).toFixed(3)
  );

  const parts: string[] = [];
  if (totalPrestige > 0) parts.push(`+${totalPrestige} prestiżu`);
  if (jobInterviewBonus > 0) parts.push(`+${Math.round(jobInterviewBonus * 100)}% na etacie`);
  if (courtBonus > 0) parts.push(`+${Math.round(courtBonus * 100)}% w mSĄD`);
  if (nightStealthBonus > 0) parts.push(`-${Math.round(nightStealthBonus * 100)}% wykrycia w nocy`);
  if (stressReliefBonus > 0) parts.push(`-${Math.round(stressReliefBonus * 100)}% stresu`);

  return {
    top,
    bottom,
    shoes,
    totalPrestige,
    jobInterviewBonus,
    courtBonus,
    nightStealthBonus,
    stressReliefBonus,
    styleSummary: parts.length > 0 ? parts.join(' · ') : 'Podstawowy zestaw bez premii stylu',
  };
}

/** Synthesizes a legacy-compatible OutfitSpec from the 3 equipped modular pieces so all existing game mechanics automatically use the player's mix-and-match combo. */
export function buildCombinedOutfitSpecFromWardrobe(state: SaveGame): OutfitSpec {
  const combo = getEquippedClothingCombo(state);
  return {
    id: 'basic_tshirt',
    name: `${combo.top.shortName} + ${combo.bottom.shortName} + ${combo.shoes.shortName}`,
    shortName: `${combo.top.shortName} · ${combo.shoes.shortName}`,
    price: combo.top.price + combo.bottom.price + combo.shoes.price,
    icon: combo.top.icon,
    shopTier: combo.totalPrestige >= 120 ? 'prestige' : 'standard',
    styleTag: combo.top.styleTag,
    effectSummary: combo.styleSummary,
    description: `Góra: ${combo.top.name} · Dół: ${combo.bottom.name} · Buty: ${combo.shoes.name}`,
    nightStealthBonus: combo.nightStealthBonus,
    courtBonus: combo.courtBonus,
    jobInterviewBonus: combo.jobInterviewBonus,
    stressReliefBonus: combo.stressReliefBonus,
    prestigeBonus: combo.totalPrestige,
    topDownShirtHex: combo.top.primaryHex,
  };
}

export function isModularClothingOwned(state: SaveGame, itemId: string): boolean {
  const w = getPlayerModularWardrobe(state);
  return (
    w.ownedTopIds.includes(itemId) ||
    w.ownedBottomIds.includes(itemId) ||
    w.ownedShoeIds.includes(itemId)
  );
}

export function equipModularClothingItem(
  state: SaveGame,
  itemId: string
): { nextState: SaveGame; error?: string; message?: string } {
  const item = getModularClothingItemById(itemId);
  if (!item) return { nextState: state, error: 'Nie znaleziono wybranego elementu garderoby.' };

  const w = getPlayerModularWardrobe(state);
  const ownedList =
    item.slot === 'top'
      ? w.ownedTopIds
      : item.slot === 'bottom'
        ? w.ownedBottomIds
        : w.ownedShoeIds;

  if (!ownedList.includes(item.id)) {
    return { nextState: state, error: 'Nie masz jeszcze tego ubrania w szafie.' };
  }

  const nextWardrobe: ModularWardrobeState = {
    ...w,
    equippedTopId: item.slot === 'top' ? item.id : w.equippedTopId,
    equippedBottomId: item.slot === 'bottom' ? item.id : w.equippedBottomId,
    equippedShoeId: item.slot === 'shoes' ? item.id : w.equippedShoeId,
  };

  let nextState: SaveGame = {
    ...state,
    modularWardrobe: nextWardrobe,
  };

  // Changing outfit during an active investigation helps lower witness/CCTV identification once
  let disguiseNote = '';
  const activeInv = nextState.legal?.activeInvestigation;
  if (activeInv && nextState.outfitDisguiseUsedInvestigationId !== activeInv.id) {
    const nextChance = Math.max(0.05, Math.min(0.96, +(activeInv.identificationChance - 0.12).toFixed(2)));
    nextState = {
      ...nextState,
      outfitDisguiseUsedInvestigationId: activeInv.id,
      legal: {
        ...nextState.legal,
        activeInvestigation: {
          ...activeInv,
          identificationChance: nextChance,
        },
      },
    };
    disguiseNote = ' Zmiana ubioru utrudniła identyfikację (-12% szansy rozpoznania).';
  }

  return {
    nextState,
    message: `${item.icon} Założono: ${item.shortName}.${disguiseNote}`,
  };
}

// ============================================================================
// 2. ELECTRONICS CATALOG (POWERBANKS, LAPTOPS, DESKTOP PCs, ACCESSORIES)
// ============================================================================

export type ElectronicsCategory = 'powerbank' | 'laptop' | 'pc' | 'camera' | 'accessory';

export interface ElectronicsItemSpec {
  id: string;
  category: ElectronicsCategory;
  brand: string;
  name: string;
  shortName: string;
  price: number;
  icon: string;
  specsSummary: string;
  description: string;
  prestigeBonus: number;
  /** For powerbanks: total phone battery-% charge stored (e.g. 100 = 1 full charge, 300 = 3 full charges) */
  powerBankCapacityPct?: number;
  /** For laptops & PCs: tier 1..4 powering remote gig payouts & stress relief */
  computeTier?: number;
  remoteMinPay?: number;
  remoteMaxPay?: number;
  relaxStressDrop?: number;
  relaxHappinessGain?: number;
  /** Passive remote income multiplier (e.g., ergonomic desk) */
  remotePayBonusPct?: number;
  /** For cameras: car spotting & photography specs */
  cameraTier?: number;
  hasBuiltinFlash?: boolean;
  photoRewardMult?: number;
  photoZoomRangePx?: number;
}

export const ELECTRONICS_CATALOG: ElectronicsItemSpec[] = [
  {
    id: 'pb_compact_10k',
    category: 'powerbank',
    brand: 'Baseus',
    name: 'Powerbank Mini Pocket 10 000 mAh',
    shortName: 'Powerbank 10 000 mAh',
    price: 89,
    icon: '🔋',
    specsSummary: '10 000 mAh · 20W PD · 1 pełne ładowanie telefonu w trasie',
    description: 'Kompaktowy przenośny powerbank do kieszeni — ratuje rozładowany smartfon poza domem.',
    prestigeBonus: 1,
    powerBankCapacityPct: 100,
  },
  {
    id: 'pb_fast_20k',
    category: 'powerbank',
    brand: 'Xiaomi / Redmi',
    name: 'Powerbank FastCharge Pro 20 000 mAh',
    shortName: 'Powerbank 20 000 mAh',
    price: 179,
    icon: '⚡',
    specsSummary: '20 000 mAh · 33W USB-C · 2 pełne ładowania w trasie',
    description: 'Pojemny powerbank na długie zmiany kurierskie i trasy międzymiastowe.',
    prestigeBonus: 3,
    powerBankCapacityPct: 200,
  },
  {
    id: 'pb_pro_30k',
    category: 'powerbank',
    brand: 'Anker Prime',
    name: 'Powerbank Anker Prime 30 000 mAh 100W',
    shortName: 'Powerbank 30 000 mAh',
    price: 399,
    icon: '⚡',
    specsSummary: '30 000 mAh · 100W · ekran OLED · 3 pełne ładowania',
    description: 'Flagowy powerbank dużej mocy z cyfrowym wyświetlaczem i błyskawicznym ładowaniem.',
    prestigeBonus: 6,
    powerBankCapacityPct: 300,
  },
  {
    id: 'laptop_used_office',
    category: 'laptop',
    brand: 'Lenovo ThinkPad',
    name: 'Laptop Używany ThinkPad Biurowy 14"',
    shortName: 'ThinkPad Biurowy',
    price: 1190,
    icon: '💻',
    specsSummary: '16 GB RAM · SSD 512 GB · zlecenia zdalne 130–240 zł',
    description: 'Niezawodny poleasingowy laptop — odblokowuje pracę zdalną i rozrywkę w domu.',
    prestigeBonus: 4,
    computeTier: 1,
    remoteMinPay: 130,
    remoteMaxPay: 240,
    relaxStressDrop: 12,
    relaxHappinessGain: 7,
  },
  {
    id: 'laptop_ultrabook',
    category: 'laptop',
    brand: 'Apple / ZenBook',
    name: 'Ultrabook Air M-Series 14" Aluminiowy',
    shortName: 'Ultrabook Air 14"',
    price: 4190,
    icon: '💻',
    specsSummary: '24 GB RAM · ekran Retina · zlecenia 280–520 zł',
    description: 'Smukły, szybki laptop klasy biznesowej do zdalnych zleceń i finansów.',
    prestigeBonus: 12,
    computeTier: 2,
    remoteMinPay: 280,
    remoteMaxPay: 520,
    relaxStressDrop: 16,
    relaxHappinessGain: 10,
  },
  {
    id: 'laptop_gaming_pro',
    category: 'laptop',
    brand: 'ASUS ROG Strix',
    name: 'Laptop Gamingowy ROG RTX 4080 16" 240Hz',
    shortName: 'Laptop Gaming RTX',
    price: 9290,
    icon: '🎮',
    specsSummary: 'RTX 4080 · 32 GB RAM · zlecenia IT 480–860 zł · mocny relaks',
    description: 'Mobilna bestia do montażu, zleceń IT i wieczornego grania w najwyższych detalach.',
    prestigeBonus: 20,
    computeTier: 3,
    remoteMinPay: 480,
    remoteMaxPay: 860,
    relaxStressDrop: 22,
    relaxHappinessGain: 14,
  },
  {
    id: 'pc_home_budget',
    category: 'pc',
    brand: 'Komputronik Home',
    name: 'Komputer Stacjonarny PC Home Office + Monitor',
    shortName: 'PC Home Office',
    price: 2290,
    icon: '🖥️',
    specsSummary: 'Ryzen 5 · 16 GB · Monitor 24" · zlecenia 210–390 zł',
    description: 'Kompletny zestaw stacjonarny na biurko w domu: praca zdalna, filmy i internet.',
    prestigeBonus: 8,
    computeTier: 2,
    remoteMinPay: 210,
    remoteMaxPay: 390,
    relaxStressDrop: 15,
    relaxHappinessGain: 9,
  },
  {
    id: 'pc_gaming_rtx',
    category: 'pc',
    brand: 'Actina RGB Custom',
    name: 'Komputer Gamingowy PC RTX 4070 Ti + 165Hz',
    shortName: 'PC Gaming RTX',
    price: 6990,
    icon: '🖥️',
    specsSummary: 'RTX 4070 Ti · 32 GB DDR5 · zlecenia 440–790 zł · -24% stresu',
    description: 'Mocny zestaw gamingowy z szybkim monitorem 27" QHD — praca kreatywna i topowa rozrywka.',
    prestigeBonus: 18,
    computeTier: 3,
    remoteMinPay: 440,
    remoteMaxPay: 790,
    relaxStressDrop: 24,
    relaxHappinessGain: 15,
  },
  {
    id: 'pc_workstation_pro',
    category: 'pc',
    brand: 'Amber Studio Pro',
    name: 'Stacja Robocza PC RTX 5090 + Dual 4K OLED',
    shortName: 'Stacja PC Pro 4K',
    price: 18900,
    icon: '🚀',
    specsSummary: 'RTX 5090 · 128 GB RAM · Dual OLED · kontrakty 850–1550 zł',
    description: 'Absolutny top sprzętu komputerowego — wysokopłatne zlecenia technologiczne i maksymalny relaks.',
    prestigeBonus: 36,
    computeTier: 4,
    remoteMinPay: 850,
    remoteMaxPay: 1550,
    relaxStressDrop: 30,
    relaxHappinessGain: 20,
  },
  {
    id: 'acc_anc_headphones',
    category: 'accessory',
    brand: 'Sony / AirPods Max',
    name: 'Słuchawki Bezprzewodowe ANC Studio Pro',
    shortName: 'Słuchawki ANC Pro',
    price: 790,
    icon: '🎧',
    specsSummary: 'Aktywna redukcja hałasu · +4% humoru przy treningu i relaksie',
    description: 'Świetna izolacja od zgiełku miasta — umilają domowe treningi i sesje przy komputerze.',
    prestigeBonus: 8,
  },
  {
    id: 'acc_ergo_desk',
    category: 'accessory',
    brand: 'ErgoDesk VIP',
    name: 'Biurko Elektryczne + Fotel Ergonomiczny Pro',
    shortName: 'Biurko & Fotel Pro',
    price: 2490,
    icon: '🪑',
    specsSummary: '+20% wyższe zarobki ze zleceń zdalnych w domu · mniejsze zmęczenie',
    description: 'Profesjonalne stanowisko domowe z regulacją wysokości blatu i podparciem lędźwi.',
    prestigeBonus: 12,
    remotePayBonusPct: 0.2,
  },
  {
    id: 'cam_entry_dslr',
    category: 'camera',
    brand: 'Canon EOS',
    name: 'Lustrzanka Canon EOS 2000D + 18-55mm + Flash',
    shortName: 'Canon EOS 2000D',
    price: 1990,
    icon: '📷',
    specsSummary: '24 MP · wbudowana lampa błyskowa · zasięg 380 px · zdjęcia aut',
    description: 'Klasyczna lustrzanka dla początkującego car-spottera — odblokowuje fotografowanie sportowych aut w mieście (klawisz P) z opcjonalnym flashem.',
    prestigeBonus: 5,
    cameraTier: 1,
    hasBuiltinFlash: true,
    photoRewardMult: 1,
    photoZoomRangePx: 380,
  },
  {
    id: 'cam_mirrorless_pro',
    category: 'camera',
    brand: 'Sony Alpha',
    name: 'Bezlusterkowiec Sony A7 IV + 35mm f/1.4 + TTL Flash',
    shortName: 'Sony A7 IV Pro',
    price: 7490,
    icon: '📸',
    specsSummary: '33 MP Full-Frame · lampa TTL · zasięg 520 px · +40% premia',
    description: 'Szybki autofocus śledzący sportowe samochody w ruchu i mocna lampa błyskowa na nocne zloty i wyjazdy pod Kasyno Royal.',
    prestigeBonus: 15,
    cameraTier: 2,
    hasBuiltinFlash: true,
    photoRewardMult: 1.4,
    photoZoomRangePx: 520,
  },
  {
    id: 'cam_flagship_leica',
    category: 'camera',
    brand: 'Leica / Hasselblad',
    name: 'Zestaw VIP Leica Q3 + Flash Profoto A10',
    shortName: 'Leica Q3 VIP',
    price: 18500,
    icon: '🎥',
    specsSummary: '60 MP Summilux · flash studyjny · zasięg 680 px · +85% premia',
    description: 'Sprzęt topowych fotografów motorsportu — ostre jak brzytwa kadry supercarów w każdych warunkach oświetleniowych.',
    prestigeBonus: 32,
    cameraTier: 3,
    hasBuiltinFlash: true,
    photoRewardMult: 1.85,
    photoZoomRangePx: 680,
  },
];

export function getElectronicsById(id: string): ElectronicsItemSpec | null {
  return ELECTRONICS_CATALOG.find((e) => e.id === id) ?? null;
}

export function getPlayerElectronics(state: SaveGame): PlayerElectronicsState {
  const valid = new Set(ELECTRONICS_CATALOG.map((e) => e.id));
  const raw = state.electronics;
  const ownedIds = Array.from(
    new Set((raw?.ownedIds ?? []).filter((id) => typeof id === 'string' && valid.has(id)))
  );
  const maxPbCap = getPlayerPowerBankMaxCapacityPct(ownedIds);
  const powerBankChargePct =
    typeof raw?.powerBankChargePct === 'number' && Number.isFinite(raw.powerBankChargePct)
      ? Math.max(0, Math.min(maxPbCap, Math.round(raw.powerBankChargePct)))
      : maxPbCap;

  return {
    ownedIds,
    powerBankChargePct,
    lastRemoteGigDate: raw?.lastRemoteGigDate ?? null,
    remoteGigsToday: raw?.remoteGigsToday ?? 0,
    spottedPhotosCount:
      typeof raw?.spottedPhotosCount === 'number' && Number.isFinite(raw.spottedPhotosCount)
        ? Math.max(0, Math.round(raw.spottedPhotosCount))
        : 0,
    spottedCarLog:
      raw?.spottedCarLog && typeof raw.spottedCarLog === 'object' ? raw.spottedCarLog : {},
  };
}

export function getPlayerPowerBankMaxCapacityPct(ownedIds: string[]): number {
  let maxCap = 0;
  for (const id of ownedIds) {
    const spec = getElectronicsById(id);
    if (spec?.powerBankCapacityPct && spec.powerBankCapacityPct > maxCap) {
      maxCap = spec.powerBankCapacityPct;
    }
  }
  return maxCap;
}

export function getBestPlayerComputer(state: SaveGame): ElectronicsItemSpec | null {
  const el = getPlayerElectronics(state);
  let best: ElectronicsItemSpec | null = null;
  for (const id of el.ownedIds) {
    const spec = getElectronicsById(id);
    if (spec && (spec.category === 'laptop' || spec.category === 'pc')) {
      if (!best || (spec.computeTier ?? 0) > (best.computeTier ?? 0)) {
        best = spec;
      }
    }
  }
  return best;
}

export function getElectronicsPrestigeBonus(state: SaveGame): number {
  const el = getPlayerElectronics(state);
  let sum = 0;
  for (const id of el.ownedIds) {
    sum += getElectronicsById(id)?.prestigeBonus ?? 0;
  }
  return sum;
}

export function getBestPlayerCamera(state: SaveGame): ElectronicsItemSpec | null {
  const el = getPlayerElectronics(state);
  let best: ElectronicsItemSpec | null = null;
  for (const id of el.ownedIds) {
    const spec = getElectronicsById(id);
    if (spec && spec.category === 'camera') {
      if (!best || (spec.cameraTier ?? 0) > (best.cameraTier ?? 0)) {
        best = spec;
      }
    }
  }
  return best;
}

export function hasPlayerCamera(state: SaveGame): boolean {
  return Boolean(getBestPlayerCamera(state));
}

// ============================================================================
// 3. HOME GYM EQUIPMENT CATALOG (OWN HOME GYM: PULL-UP BAR, DUMBBELLS, ETC.)
// ============================================================================

export interface HomeGymItemSpec {
  id: string;
  brand: string;
  name: string;
  shortName: string;
  price: number;
  icon: string;
  specsSummary: string;
  description: string;
  prestigeBonus: number;
  workoutTitle: string;
  durationMin: number;
  energyCost: number;
  minEnergyRequired: number;
  fitnessGain: number;
  stressDelta: number;
  happinessDelta: number;
  isRecovery?: boolean;
}

export const HOME_GYM_CATALOG: HomeGymItemSpec[] = [
  {
    id: 'gym_mat_bands',
    brand: 'HomeFit Basic',
    name: 'Mata Treningowa + Zestaw Gum Oporowych',
    shortName: 'Mata & Gumy',
    price: 129,
    icon: '🧘',
    specsSummary: 'Odblokowuje darmowy trening w domu: +3% formy, -8% stresu',
    description: 'Podstawowy zestaw do kalisteniki, pompek i rozciągania w pokoju.',
    prestigeBonus: 1,
    workoutTitle: 'Kalistenika i gumy oporowe',
    durationMin: 25,
    energyCost: 11,
    minEnergyRequired: 18,
    fitnessGain: 3,
    stressDelta: -8,
    happinessDelta: 4,
  },
  {
    id: 'gym_pullup_bar',
    brand: 'IronDoor Pro',
    name: 'Drążek Rozporowy do Podciągania + Uchwyty',
    shortName: 'Drążek do Podciągania',
    price: 179,
    icon: '🏋️',
    specsSummary: 'Montaż na futrynie/ścianie · +5% formy, -10% stresu',
    description: 'Solidny stalowy drążek wielochwytowy — buduje plecy, ramiona i brzuch za darmo w domu.',
    prestigeBonus: 2,
    workoutTitle: 'Podciąganie na drążku & Core',
    durationMin: 30,
    energyCost: 14,
    minEnergyRequired: 22,
    fitnessGain: 5,
    stressDelta: -10,
    happinessDelta: 6,
  },
  {
    id: 'gym_dumbbells_adj',
    brand: 'SteelGrip',
    name: 'Hantle Regulowane 2×24 kg + Stojak',
    shortName: 'Hantle 2×24 kg',
    price: 590,
    icon: '💪',
    specsSummary: 'Szybka regulacja ciężaru · +7% formy, -12% stresu',
    description: 'Kompaktowe hantle z regulacją ciężaru zastępujące cały stojak siłowni.',
    prestigeBonus: 5,
    workoutTitle: 'Trening siłowy z hantlami',
    durationMin: 40,
    energyCost: 18,
    minEnergyRequired: 26,
    fitnessGain: 7,
    stressDelta: -12,
    happinessDelta: 7,
  },
  {
    id: 'gym_bench_barbell',
    brand: 'Titan Home',
    name: 'Ławka Regulowana + Sztanga Olimpijska 100 kg',
    shortName: 'Ławka & Sztanga 100 kg',
    price: 1490,
    icon: '🏋️',
    specsSummary: 'Wyciskanie, przysiady, martwy ciąg · +10% formy, -14% stresu',
    description: 'Stabilna ławka ze skosem i gryf olimpijski z ogumowanymi talerzami.',
    prestigeBonus: 9,
    workoutTitle: 'Wyciskanie i siła (Ławka + Sztanga)',
    durationMin: 45,
    energyCost: 22,
    minEnergyRequired: 30,
    fitnessGain: 10,
    stressDelta: -14,
    happinessDelta: 9,
  },
  {
    id: 'gym_treadmill',
    brand: 'RunTech Pro',
    name: 'Bieżnia Elektryczna Składana 18 km/h',
    shortName: 'Bieżnia Elektryczna',
    price: 2790,
    icon: '🏃',
    specsSummary: 'Cardio & interwały w domu · +9% formy, -18% stresu, +11 humoru',
    description: 'Cicha bieżnia z automatycznym nachyleniem — spalasz stres bez wychodzenia na mróz.',
    prestigeBonus: 12,
    workoutTitle: 'Bieg interwałowy na bieżni',
    durationMin: 35,
    energyCost: 17,
    minEnergyRequired: 24,
    fitnessGain: 9,
    stressDelta: -18,
    happinessDelta: 11,
  },
  {
    id: 'gym_power_rack',
    brand: 'Amber Iron Elite',
    name: 'Klatka Power Rack + Wyciąg Górny/Dolny + 160 kg',
    shortName: 'Klatka Power Rack Pro',
    price: 5490,
    icon: '🔥',
    specsSummary: 'Kompletna prywatna siłownia · +14% formy, -17% stresu, +13 humoru',
    description: 'Pełnowymiarowa klatka treningowa z asekuracją, poręczami do dipów i wyciągiem linowym.',
    prestigeBonus: 18,
    workoutTitle: 'Full Body Pro (Klatka Power Rack)',
    durationMin: 55,
    energyCost: 26,
    minEnergyRequired: 34,
    fitnessGain: 14,
    stressDelta: -17,
    happinessDelta: 13,
  },
  {
    id: 'gym_recovery_sauna',
    brand: 'Nordic Spa Home',
    name: 'Domowa Mini Sauna Infrared & Regeneracja',
    shortName: 'Mini Sauna Infrared',
    price: 9900,
    icon: '🧖',
    specsSummary: 'Regeneracja w domu: +22% energii, -28% stresu, +16 humoru',
    description: 'Kompaktowa kabina na podczerwień — błyskawicznie regeneruje mięśnie i rozładowuje stres.',
    prestigeBonus: 24,
    workoutTitle: 'Sesja regeneracyjna Infrared SPA',
    durationMin: 30,
    energyCost: -22,
    minEnergyRequired: 0,
    fitnessGain: 1,
    stressDelta: -28,
    happinessDelta: 16,
    isRecovery: true,
  },
];

export function getHomeGymItemById(id: string): HomeGymItemSpec | null {
  return HOME_GYM_CATALOG.find((g) => g.id === id) ?? null;
}

export function getPlayerHomeGym(state: SaveGame): PlayerHomeGymState {
  const valid = new Set(HOME_GYM_CATALOG.map((g) => g.id));
  const raw = state.homeGym;
  const ownedIds = Array.from(
    new Set((raw?.ownedIds ?? []).filter((id) => typeof id === 'string' && valid.has(id)))
  );
  return {
    ownedIds,
    totalHomeWorkouts: raw?.totalHomeWorkouts ?? 0,
    lastWorkoutDate: raw?.lastWorkoutDate ?? null,
    workoutsToday: raw?.workoutsToday ?? 0,
  };
}

export function getHomeGymPrestigeBonus(state: SaveGame): number {
  const hg = getPlayerHomeGym(state);
  let sum = 0;
  for (const id of hg.ownedIds) {
    sum += getHomeGymItemById(id)?.prestigeBonus ?? 0;
  }
  return sum;
}

// ============================================================================
// 4. SHARED TIME & PAYMENT HELPERS + DIRECT PURCHASE / ONLINE ORDER DELIVERY
// ============================================================================

export function getGameAbsoluteMinutes(state: SaveGame): number {
  const parsedMs = Date.parse(`${state.currentDate}T00:00:00Z`);
  const dayIndex = Number.isFinite(parsedMs) ? Math.floor(parsedMs / 86400000) : 0;
  return dayIndex * 1440 + Math.floor(state.currentTimeMinutes || 0);
}

function isBankBlockedSimple(state: SaveGame): { blocked: boolean; reason?: string } {
  const until = state.bankAccountBlockedUntilDate;
  if (until && state.currentDate < until) {
    return { blocked: true, reason: state.bankAccountBlockReason || `blokada do ${until}` };
  }
  return { blocked: false };
}

function chargePlayerPayment(
  state: SaveGame,
  amount: number,
  method: 'cash' | 'bank',
  txTitle: string,
  counterparty: string
): { nextState: SaveGame; error?: string } {
  if (amount <= 0) return { nextState: state };
  const cleanAmt = Math.round(amount * 100) / 100;

  if (method === 'bank') {
    const block = isBankBlockedSimple(state);
    if (block.blocked) {
      return {
        nextState: state,
        error: `Konto w mBanku jest zablokowane (${block.reason}). Zapłać gotówką z portfela.`,
      };
    }
    const curBank = state.bankBalance ?? state.balance ?? 0;
    if (curBank < cleanAmt) {
      return {
        nextState: state,
        error: `Brak środków na koncie mBank (potrzeba ${formatPLN(cleanAmt)}, masz ${formatPLN(curBank)}).`,
      };
    }
    const nextBank = Math.round((curBank - cleanAmt) * 100) / 100;
    const txId = `tx_mall_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    return {
      nextState: {
        ...state,
        bankBalance: nextBank,
        balance: nextBank,
        transactions: [
          {
            id: txId,
            date: state.currentDate,
            title: txTitle,
            counterparty,
            category: 'living' as const,
            amount: -cleanAmt,
            balanceAfter: nextBank,
          },
          ...(state.transactions || []),
        ].slice(0, 200),
      },
    };
  }

  if ((state.cashBalance || 0) < cleanAmt) {
    return {
      nextState: state,
      error: `Brak gotówki w portfelu (potrzeba ${formatPLN(cleanAmt)}, masz ${formatPLN(state.cashBalance || 0)}).`,
    };
  }
  return {
    nextState: {
      ...state,
      cashBalance: Math.round(((state.cashBalance || 0) - cleanAmt) * 100) / 100,
    },
  };
}

function grantPurchasedItemToPlayer(
  state: SaveGame,
  kind: OnlineOrderItem['kind'],
  itemId: string,
  autoEquipClothing: boolean
): SaveGame {
  if (kind === 'clothing') {
    const item = getModularClothingItemById(itemId);
    if (!item) return state;
    const w = getPlayerModularWardrobe(state);
    const nextWardrobe: ModularWardrobeState = {
      ownedTopIds:
        item.slot === 'top' && !w.ownedTopIds.includes(item.id)
          ? [...w.ownedTopIds, item.id]
          : w.ownedTopIds,
      ownedBottomIds:
        item.slot === 'bottom' && !w.ownedBottomIds.includes(item.id)
          ? [...w.ownedBottomIds, item.id]
          : w.ownedBottomIds,
      ownedShoeIds:
        item.slot === 'shoes' && !w.ownedShoeIds.includes(item.id)
          ? [...w.ownedShoeIds, item.id]
          : w.ownedShoeIds,
      equippedTopId: autoEquipClothing && item.slot === 'top' ? item.id : w.equippedTopId,
      equippedBottomId: autoEquipClothing && item.slot === 'bottom' ? item.id : w.equippedBottomId,
      equippedShoeId: autoEquipClothing && item.slot === 'shoes' ? item.id : w.equippedShoeId,
    };
    return { ...state, modularWardrobe: nextWardrobe };
  }

  if (kind === 'electronics') {
    const spec = getElectronicsById(itemId);
    if (!spec) return state;
    const el = getPlayerElectronics(state);
    const nextOwned = el.ownedIds.includes(spec.id) ? el.ownedIds : [...el.ownedIds, spec.id];
    const nextMaxCap = getPlayerPowerBankMaxCapacityPct(nextOwned);
    const nextCharge = spec.powerBankCapacityPct
      ? Math.min(nextMaxCap, Math.max(el.powerBankChargePct, spec.powerBankCapacityPct))
      : el.powerBankChargePct;
    return {
      ...state,
      electronics: {
        ...el,
        ownedIds: nextOwned,
        powerBankChargePct: nextCharge,
      },
    };
  }

  const gymSpec = getHomeGymItemById(itemId);
  if (!gymSpec) return state;
  const hg = getPlayerHomeGym(state);
  const nextOwned = hg.ownedIds.includes(gymSpec.id) ? hg.ownedIds : [...hg.ownedIds, gymSpec.id];
  return {
    ...state,
    homeGym: {
      ...hg,
      ownedIds: nextOwned,
    },
  };
}

/** Instant in-store purchase (Galeria Amber Mall or city clothing shops). */
export function buyItemInStore(
  state: SaveGame,
  kind: OnlineOrderItem['kind'],
  itemId: string,
  method: 'cash' | 'bank',
  storeName: string
): { nextState: SaveGame; error?: string; message?: string } {
  let price = 0;
  let itemName = '';
  let icon = '🛍️';
  let alreadyOwned = false;

  if (kind === 'clothing') {
    const item = getModularClothingItemById(itemId);
    if (!item) return { nextState: state, error: 'Nie znaleziono produktu.' };
    price = item.price;
    itemName = item.shortName;
    icon = item.icon;
    alreadyOwned = isModularClothingOwned(state, item.id);
  } else if (kind === 'electronics') {
    const spec = getElectronicsById(itemId);
    if (!spec) return { nextState: state, error: 'Nie znaleziono urządzenia.' };
    price = spec.price;
    itemName = spec.shortName;
    icon = spec.icon;
    alreadyOwned = getPlayerElectronics(state).ownedIds.includes(spec.id);
  } else {
    const gymSpec = getHomeGymItemById(itemId);
    if (!gymSpec) return { nextState: state, error: 'Nie znaleziono sprzętu sportowego.' };
    price = gymSpec.price;
    itemName = gymSpec.shortName;
    icon = gymSpec.icon;
    alreadyOwned = getPlayerHomeGym(state).ownedIds.includes(gymSpec.id);
  }

  if (alreadyOwned) {
    return { nextState: state, error: `Posiadasz już: ${itemName}.` };
  }

  const paid = chargePlayerPayment(
    state,
    price,
    method,
    `Zakup: ${itemName}`,
    `${storeName} (${method === 'bank' ? 'BLIK / mBank' : 'Gotówka'})`
  );
  if (paid.error) return { nextState: state, error: paid.error };

  let nextState = grantPurchasedItemToPlayer(paid.nextState, kind, itemId, true);
  const happyBoost = price >= 10000 ? 18 : price >= 2000 ? 12 : price >= 400 ? 7 : 4;
  nextState = applyHappinessDelta(nextState, happyBoost, `Zakup w ${storeName}: ${itemName}`, {
    notify: true,
    markActive: true,
  });

  nextState = {
    ...nextState,
    events: [
      {
        id: `ev_buy_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        date: state.currentDate,
        title: `${icon} Kupiono: ${itemName}`,
        description: `Zakup w ${storeName} za ${formatPLN(price)} (${method === 'bank' ? 'mBank / BLIK' : 'gotówka'}).`,
        tone: 'positive' as const,
      },
      ...(nextState.events || []),
    ].slice(0, 140),
  };

  const extraHint =
    kind === 'clothing'
      ? ' Od razu założono!'
      : kind === 'home_gym'
        ? ' Sprzęt gotowy w Twojej domowej siłowni!'
        : kind === 'electronics' && getElectronicsById(itemId)?.category === 'powerbank'
          ? ' Powerbank naładowany i gotowy przy pasku telefonu!'
          : kind === 'electronics' && getElectronicsById(itemId)?.category === 'camera'
            ? ' Aparat gotowy w scenerii — kliknij „Aparat” lub wciśnij klawisz P, aby fotografować sportowe auta!'
            : ' Sprzęt czeka na biurku w Twoim domu!';

  return {
    nextState,
    message: `${icon} Kupiono ${itemName} za ${formatPLN(price)}.${extraHint}`,
  };
}

/** Online store order with home delivery pickup! */
export function placeOnlineStoreOrder(
  state: SaveGame,
  kind: OnlineOrderItem['kind'],
  itemId: string,
  method: 'cash' | 'bank',
  storeName: string,
  storeKey: string,
  expressDelivery = false
): { nextState: SaveGame; error?: string; message?: string; order?: OnlineOrderRecord } {
  let price = 0;
  let itemName = '';
  let icon = '📦';
  let alreadyOwned = false;

  if (kind === 'clothing') {
    const item = getModularClothingItemById(itemId);
    if (!item) return { nextState: state, error: 'Nie znaleziono produktu.' };
    price = item.price;
    itemName = item.shortName;
    icon = item.icon;
    alreadyOwned = isModularClothingOwned(state, item.id);
  } else if (kind === 'electronics') {
    const spec = getElectronicsById(itemId);
    if (!spec) return { nextState: state, error: 'Nie znaleziono urządzenia.' };
    price = spec.price;
    itemName = spec.shortName;
    icon = spec.icon;
    alreadyOwned = getPlayerElectronics(state).ownedIds.includes(spec.id);
  } else {
    const gymSpec = getHomeGymItemById(itemId);
    if (!gymSpec) return { nextState: state, error: 'Nie znaleziono sprzętu.' };
    price = gymSpec.price;
    itemName = gymSpec.shortName;
    icon = gymSpec.icon;
    alreadyOwned = getPlayerHomeGym(state).ownedIds.includes(gymSpec.id);
  }

  if (alreadyOwned) {
    return { nextState: state, error: `Posiadasz już: ${itemName}.` };
  }

  const existingOrders = state.onlineOrders ?? [];
  const alreadyOrdered = existingOrders.some(
    (o) => !o.pickedUp && o.items.some((i) => i.kind === kind && i.itemId === itemId)
  );
  if (alreadyOrdered) {
    return {
      nextState: state,
      error: `Ten produkt (${itemName}) jest już zamówiony i czeka na dostawę do domu.`,
    };
  }

  const deliveryFee = expressDelivery ? 19 : price >= 250 ? 0 : 14.99;
  const totalPaid = Math.round((price + deliveryFee) * 100) / 100;

  const paid = chargePlayerPayment(
    state,
    totalPaid,
    method,
    `Zamówienie online (${storeName}): ${itemName}`,
    `${storeName} · Dostawa do domu`
  );
  if (paid.error) return { nextState: state, error: paid.error };

  const nowAbs = getGameAbsoluteMinutes(state);
  const etaMin = expressDelivery ? 5 : 20;
  const order: OnlineOrderRecord = {
    id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    storeName,
    storeKey,
    items: [{ kind, itemId, name: itemName, price }],
    totalPaid,
    deliveryFee,
    orderedDate: state.currentDate,
    orderedTotalMinutes: nowAbs,
    deliverAtTotalMinutes: nowAbs + etaMin,
    pickedUp: false,
  };

  const nextState: SaveGame = {
    ...paid.nextState,
    onlineOrders: [order, ...existingOrders].slice(0, 40),
    events: [
      {
        id: `ev_ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        date: state.currentDate,
        title: `📦 Zamówienie online: ${itemName}`,
        description: `Zamówiono w ${storeName} za ${formatPLN(totalPaid)}. Paczka dotrze pod Twój dom za ~${etaMin} min czasu gry — odbierz ją w domu!`,
        tone: 'neutral' as const,
      },
      ...(paid.nextState.events || []),
    ].slice(0, 140),
  };

  return {
    nextState,
    order,
    message: `${icon} Zamówiono ${itemName} (${formatPLN(totalPaid)}). Dostawa pod dom za ~${etaMin} min czasu gry — odbierz paczkę w domu!`,
  };
}

export function getOnlineOrderStatusSummary(state: SaveGame): {
  readyAtHome: OnlineOrderRecord[];
  inTransit: OnlineOrderRecord[];
  pickedUp: OnlineOrderRecord[];
} {
  const nowAbs = getGameAbsoluteMinutes(state);
  const all = state.onlineOrders ?? [];
  const readyAtHome: OnlineOrderRecord[] = [];
  const inTransit: OnlineOrderRecord[] = [];
  const pickedUp: OnlineOrderRecord[] = [];

  for (const ord of all) {
    if (ord.pickedUp) {
      pickedUp.push(ord);
    } else if (nowAbs >= ord.deliverAtTotalMinutes) {
      readyAtHome.push(ord);
    } else {
      inTransit.push(ord);
    }
  }
  return { readyAtHome, inTransit, pickedUp };
}

export function pickupHomeOnlineOrders(
  state: SaveGame,
  orderId?: string
): { nextState: SaveGame; count: number; error?: string; message?: string } {
  const { readyAtHome } = getOnlineOrderStatusSummary(state);
  const targetOrders = orderId
    ? readyAtHome.filter((o) => o.id === orderId)
    : readyAtHome;

  if (targetOrders.length === 0) {
    return {
      nextState: state,
      count: 0,
      error: 'Brak paczek gotowych do odbioru w domu.',
    };
  }

  const pickedIds = new Set(targetOrders.map((o) => o.id));
  let nextState: SaveGame = { ...state };
  const unpackedNames: string[] = [];

  let hasClothing = false;
  for (const ord of targetOrders) {
    for (const item of ord.items) {
      if (item.kind === 'clothing') hasClothing = true;
      nextState = grantPurchasedItemToPlayer(nextState, item.kind, item.itemId, true);
      unpackedNames.push(item.name);
    }
  }

  nextState = {
    ...nextState,
    onlineOrders: (state.onlineOrders ?? []).map((o) =>
      pickedIds.has(o.id) ? { ...o, pickedUp: true } : o
    ),
  };

  nextState = applyHappinessDelta(
    nextState,
    Math.min(14, 4 + targetOrders.length * 3),
    `Odebrano przesyłkę w domu (${unpackedNames.join(', ')})`,
    { notify: true, markActive: true }
  );

  nextState = {
    ...nextState,
    events: [
      {
        id: `ev_pkg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        date: state.currentDate,
        title: `📦 Odebrano paczki w domu (${targetOrders.length})`,
        description: `Rozpakowano: ${unpackedNames.join(', ')}.${hasClothing ? ' Nowe ubrania od razu założono!' : ' Przedmioty są już dostępne w szafie i w domu.'}`,
        tone: 'positive' as const,
      },
      ...(nextState.events || []),
    ].slice(0, 140),
  };

  return {
    nextState,
    count: targetOrders.length,
    message: `📦 Odebrano i rozpakowano: ${unpackedNames.join(', ')}!${hasClothing ? ' Od razu założono!' : ''}`,
  };
}

// ============================================================================
// 5. POWERBANK USAGE, HOME GYM WORKOUTS & HOME PC/LAPTOP ACTIVITIES
// ============================================================================

export function usePortablePowerBank(
  state: SaveGame,
  maxPhoneCapPct = 100
): { nextState: SaveGame; error?: string; message?: string } {
  const el = getPlayerElectronics(state);
  const maxPbCap = getPlayerPowerBankMaxCapacityPct(el.ownedIds);
  if (maxPbCap <= 0) {
    return {
      nextState: state,
      error: 'Nie posiadasz powerbanku. Kup go w Galerii Amber Mall lub na ElectroNet.pl.',
    };
  }
  if (el.powerBankChargePct <= 0) {
    return {
      nextState: state,
      error: 'Powerbank jest rozładowany (0%). Naładuj go w domu przy biurku lub gniazdku.',
    };
  }

  const curBattery = Math.max(0, Math.min(maxPhoneCapPct, Math.round(state.phoneBatteryPct ?? maxPhoneCapPct)));
  const needed = Math.max(0, maxPhoneCapPct - curBattery);
  if (needed <= 1) {
    return { nextState: state, error: 'Bateria telefonu jest już pełna.' };
  }

  const transfer = Math.min(needed, el.powerBankChargePct, 65);
  const nextBattery = Math.min(maxPhoneCapPct, curBattery + transfer);
  const nextPbCharge = Math.max(0, el.powerBankChargePct - transfer);

  const nextState: SaveGame = {
    ...state,
    phoneBatteryPct: nextBattery,
    electronics: {
      ...el,
      powerBankChargePct: nextPbCharge,
    },
  };

  return {
    nextState,
    message: `⚡ Powerbank doładował telefon o +${transfer}% (bateria: ${nextBattery}%, zapas powerbanku: ${nextPbCharge}%).`,
  };
}

export function rechargePowerBankAtHome(
  state: SaveGame
): { nextState: SaveGame; error?: string; message?: string } {
  const el = getPlayerElectronics(state);
  const maxPbCap = getPlayerPowerBankMaxCapacityPct(el.ownedIds);
  if (maxPbCap <= 0) {
    return { nextState: state, error: 'Nie posiadasz powerbanku.' };
  }
  if (el.powerBankChargePct >= maxPbCap) {
    return { nextState: state, message: 'Powerbank jest już w pełni naładowany.' };
  }
  return {
    nextState: {
      ...state,
      electronics: {
        ...el,
        powerBankChargePct: maxPbCap,
      },
    },
    message: `🔋 Naładowano powerbank w domu do 100% (zapas ${maxPbCap}% baterii telefonu).`,
  };
}

export function performHomeGymSession(
  state: SaveGame,
  equipmentId: string
): { nextState: SaveGame; error?: string; message?: string } {
  const hg = getPlayerHomeGym(state);
  if (!hg.ownedIds.includes(equipmentId)) {
    return { nextState: state, error: 'Nie masz tego sprzętu w domowej siłowni.' };
  }
  const spec = getHomeGymItemById(equipmentId);
  if (!spec) return { nextState: state, error: 'Nieznany sprzęt treningowy.' };

  const curEnergy = Math.round(state.energy ?? 80);
  if (!spec.isRecovery && curEnergy < spec.minEnergyRequired) {
    return {
      nextState: state,
      error: `Za mało energii na ten trening (wymagane min. ${spec.minEnergyRequired}%, masz ${curEnergy}%). Odpocznij lub zjedz coś z lodówki.`,
    };
  }

  const sameDay = hg.lastWorkoutDate === state.currentDate;
  const workoutsToday = sameDay ? hg.workoutsToday ?? 0 : 0;
  if (!spec.isRecovery && workoutsToday >= 3) {
    return {
      nextState: state,
      error: 'Dziś wykonałeś już 3 pełne treningi w domu — mięśnie potrzebują regeneracji do jutra.',
    };
  }

  const hasAnc = getPlayerElectronics(state).ownedIds.includes('acc_anc_headphones');
  const prevFit = Math.round(state.fitnessLevel ?? 35);
  const newFit = Math.max(0, Math.min(100, prevFit + spec.fitnessGain));
  const nextEnergy = Math.max(0, Math.min(100, curEnergy - spec.energyCost));
  const nextStress = Math.max(0, Math.min(100, Math.round((state.stress ?? 20) + spec.stressDelta)));
  const extraHappy = hasAnc ? 4 : 0;
  const rawMin = (state.currentTimeMinutes || 0) + spec.durationMin;

  let nextState: SaveGame = {
    ...state,
    currentTimeMinutes: rawMin % 1440,
    fitnessLevel: newFit,
    energy: nextEnergy,
    stress: nextStress,
    homeGym: {
      ...hg,
      totalHomeWorkouts: hg.totalHomeWorkouts + 1,
      lastWorkoutDate: state.currentDate,
      workoutsToday: spec.isRecovery ? workoutsToday : workoutsToday + 1,
    },
  };

  nextState = applyHappinessDelta(
    nextState,
    spec.happinessDelta + extraHappy,
    `Domowa siłownia: ${spec.workoutTitle}`,
    { notify: true, markActive: true }
  );

  nextState = {
    ...nextState,
    events: [
      {
        id: `ev_hgym_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        date: state.currentDate,
        title: `${spec.icon} Domowa Siłownia: ${spec.workoutTitle}`,
        description: `Darmowy trening w domu (${spec.durationMin} min). Forma: ${prevFit}% → ${newFit}%, stres ${spec.stressDelta}%.`,
        tone: 'positive' as const,
      },
      ...(nextState.events || []),
    ].slice(0, 140),
  };

  return {
    nextState,
    message: `${spec.icon} ${spec.workoutTitle} ukończone! Forma: ${prevFit}% → ${newFit}% · Stres ${spec.stressDelta}%${hasAnc ? ' (bonus słuchawek ANC!)' : ''}.`,
  };
}

export function performHomeComputerActivity(
  state: SaveGame,
  mode: 'remote_gig' | 'relax_gaming' | 'study_skill'
): { nextState: SaveGame; error?: string; message?: string } {
  const bestComp = getBestPlayerComputer(state);
  if (!bestComp) {
    return {
      nextState: state,
      error: 'Nie masz jeszcze laptopa ani komputera PC. Kup go w Galerii Amber Mall lub na ElectroNet.pl.',
    };
  }
  const el = getPlayerElectronics(state);
  const curEnergy = Math.round(state.energy ?? 80);
  const hasDeskBonus = el.ownedIds.includes('acc_ergo_desk');
  const hasAnc = el.ownedIds.includes('acc_anc_headphones');

  if (mode === 'remote_gig') {
    const sameDay = el.lastRemoteGigDate === state.currentDate;
    const gigsToday = sameDay ? el.remoteGigsToday ?? 0 : 0;
    if (gigsToday >= 3) {
      return {
        nextState: state,
        error: 'Wykorzystałeś już dzienny limit 3 zleceń zdalnych. Wróć jutro po kolejne oferty.',
      };
    }
    if (curEnergy < 22) {
      return {
        nextState: state,
        error: 'Jesteś zbyt zmęczony na zlecenie zdalne (wymagane min. 22% energii).',
      };
    }

    const minPay = bestComp.remoteMinPay ?? 140;
    const maxPay = bestComp.remoteMaxPay ?? 260;
    const basePay = Math.round(minPay + Math.random() * (maxPay - minPay));
    const payout = Math.round(basePay * (hasDeskBonus ? 1.2 : 1));
    const energyCost = hasDeskBonus ? 14 : 18;
    const rawMin = (state.currentTimeMinutes || 0) + 55;

    const curBank = state.bankBalance ?? state.balance ?? 0;
    const nextBank = Math.round((curBank + payout) * 100) / 100;
    let nextState: SaveGame = {
      ...state,
      currentTimeMinutes: rawMin % 1440,
      energy: Math.max(0, curEnergy - energyCost),
      stress: Math.min(100, Math.round((state.stress ?? 20) + 6)),
      bankBalance: nextBank,
      balance: nextBank,
      transactions: [
        {
          id: `tx_gig_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          date: state.currentDate,
          title: `Zlecenie zdalne (${bestComp.shortName})`,
          counterparty: 'Klient Online · Przelew mBank',
          category: 'salary' as const,
          amount: payout,
          balanceAfter: nextBank,
        },
        ...(state.transactions || []),
      ].slice(0, 200),
      electronics: {
        ...el,
        lastRemoteGigDate: state.currentDate,
        remoteGigsToday: gigsToday + 1,
      },
      events: [
        {
          id: `ev_gig_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          date: state.currentDate,
          title: `💻 Zlecenie zdalne (+${formatPLN(payout)})`,
          description: `Ukończono zlecenie online na ${bestComp.shortName}${hasDeskBonus ? ' (+20% bonus biurka Ergo)' : ''}. Przelew trafił na mBank.`,
          tone: 'positive' as const,
        },
        ...(state.events || []),
      ].slice(0, 140),
    };

    nextState = applyHappinessDelta(nextState, 5, 'Ukończono zlecenie zdalne w domu', {
      notify: false,
      markActive: true,
    });

    return {
      nextState,
      message: `💻 Zlecenie zdalne wykonane! Wpłynęło +${formatPLN(payout)} na konto mBank (${gigsToday + 1}/3 dziś).`,
    };
  }

  if (mode === 'study_skill') {
    if (curEnergy < 18) {
      return { nextState: state, error: 'Za mało energii na kurs online (min. 18%).' };
    }
    const rawMin = (state.currentTimeMinutes || 0) + 45;
    const prevStress = Math.round(state.stress ?? 20);
    const knowledgeGain = (bestComp.computeTier ?? 1) * 2;
    let nextState: SaveGame = {
      ...state,
      currentTimeMinutes: rawMin % 1440,
      energy: Math.max(0, curEnergy - 12),
      stress: Math.max(0, prevStress - 5),
      knowledge: Math.min(100, (state.knowledge ?? 50) + knowledgeGain),
    };
    nextState = applyHappinessDelta(nextState, 6, `Kurs online na ${bestComp.shortName}`, {
      notify: true,
      markActive: true,
    });
    return {
      nextState,
      message: `📚 Ukończono kurs online na ${bestComp.shortName}! Wiedza +${knowledgeGain}, stres -5%.`,
    };
  }

  // mode === 'relax_gaming'
  const rawMin = (state.currentTimeMinutes || 0) + 40;
  const stressDrop = (bestComp.relaxStressDrop ?? 14) + (hasAnc ? 5 : 0);
  const happyGain = (bestComp.relaxHappinessGain ?? 9) + (hasAnc ? 4 : 0);
  let nextState: SaveGame = {
    ...state,
    currentTimeMinutes: rawMin % 1440,
    energy: Math.max(0, curEnergy - 6),
    stress: Math.max(0, Math.round((state.stress ?? 20) - stressDrop)),
  };
  nextState = applyHappinessDelta(nextState, happyGain, `Relaks przy ${bestComp.shortName}`, {
    notify: true,
    markActive: true,
  });
  return {
    nextState,
    message: `🎮 Sesja relaksu na ${bestComp.shortName}! Stres -${stressDrop}%, humor +${happyGain}%.`,
  };
}
