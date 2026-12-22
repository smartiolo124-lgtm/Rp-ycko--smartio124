import {
  diffDaysISO,
  formatPLN,
  getExactAge,
  getFamilyRelationOption,
  getParentsWealthOption,
  JOBS_CATALOG,
} from './catalog';
import { CarModelSpec, OlxCarListing, SHOWROOM_MODELS } from './cars';
import {
  borrowFamilyCar,
  getLoanCreditCapacity,
  getMaxFamilyLoanLimit,
  getParentSupportGiftCap,
  getTotalFamilyDebt,
  isPlayerInPrison,
  returnFamilyCarEarly,
} from './engine';
import { ParentMoneyOffer, ParentsVehicleSpec, SaveGame } from './types';
import { USED_CAR_MODELS, UsedCarModelDef } from './usedCars';
import { MOTO_CATALOG, MotoCatalogModel } from './motoCatalog';
import { PHONES_CATALOG, PhoneModel } from './phones';

export type ParentPresetCategoryId =
  | 'all'
  | 'loan'
  | 'gift'
  | 'family_car'
  | 'buy_car'
  | 'buy_phone'
  | 'buy_moto'
  | 'license'
  | 'how_are_you'
  | 'need_money'
  | 'daily';

export type PresetContactRole =
  | 'parent'
  | 'olx_seller'
  | 'dealer'
  | 'bank_advisor'
  | 'emergency_112'
  | 'random_number'
  | 'school_friend'
  | 'rental_agency';

export interface UsedCarChoice {
  key: string; // 'olx:<id>' or 'model:<id>'
  label: string;
  price: number;
  year: number;
  listingId?: string;
  usedModelId: string;
  isLiveOlx: boolean;
}

export interface PresetSelectionContext {
  amount: number;
  carKind: 'showroom' | 'used';
  showroomModelId: string;
  usedCarKey: string;
}

export interface PresetMessageDef {
  id: string;
  role: PresetContactRole;
  category?: ParentPresetCategoryId;
  badge: string;
  usesAmount?: boolean;
  usesCarKind?: 'showroom' | 'used';
  renderText: (ctx: {
    amount: number;
    showroomModel: CarModelSpec;
    usedCar: UsedCarChoice;
    listing?: OlxCarListing;
    parentVehicle?: ParentsVehicleSpec | null;
    loanCarDays?: number;
    phoneModel?: PhoneModel;
    motoModel?: MotoCatalogModel;
  }) => string;
}

export const PARENT_PRESET_CATEGORIES: Array<{ id: ParentPresetCategoryId; label: string }> = [
  { id: 'all', label: 'Wszystkie' },
  { id: 'buy_phone', label: 'Telefon' },
  { id: 'buy_moto', label: 'Motory / Skutery' },
  { id: 'license', label: 'Prawo jazdy' },
  { id: 'loan', label: 'Pożyczka' },
  { id: 'gift', label: 'Bez oddawania' },
  { id: 'family_car', label: 'Auto rodzinne' },
  { id: 'buy_car', label: 'Kupno auta' },
  { id: 'how_are_you', label: 'Jak się powodzi' },
  { id: 'need_money', label: 'Pomoc rodzicom' },
  { id: 'daily', label: 'Rozmowy' },
];

export function getUsedCarChoices(save: SaveGame): UsedCarChoice[] {
  const olxChoices: UsedCarChoice[] = (save.olxListings || [])
    .filter((l) => !l.isPlayerListing)
    .map((l) => ({
      key: `olx:${l.id}`,
      label: `${l.config.brand} ${l.config.modelName} (${l.year}) — OLX`,
      price: l.currentPrice,
      year: l.year,
      listingId: l.id,
      usedModelId: l.usedModelId || l.config.modelId,
      isLiveOlx: true,
    }));

  const modelChoices: UsedCarChoice[] = USED_CAR_MODELS.map((m: UsedCarModelDef) => {
    const midPrice = Math.round(((m.minPrice + m.maxPrice) / 2) / 100) * 100;
    const midYear = Math.round((m.yearFrom + m.yearTo) / 2);
    return {
      key: `model:${m.id}`,
      label: `${m.brand} ${m.modelName} (${midYear})`,
      price: midPrice,
      year: midYear,
      usedModelId: m.id,
      isLiveOlx: false,
    };
  });

  return [...olxChoices, ...modelChoices];
}

// ============================================================================
// 50 CURATED PARENT PRESETS + 17 PRESETS FOR OTHER CONTACTS = 67 PRESETS TOTAL
// ============================================================================

export const PARENT_MESSAGE_PRESETS: PresetMessageDef[] = [
  // --- 1. POŻYCZKA Z ODDANIEM (*ilość*) [7] ---
  {
    id: 'p_loan_general',
    role: 'parent',
    category: 'loan',
    badge: 'Pożyczka 30 dni',
    usesAmount: true,
    renderText: ({ amount }) =>
      `Cześć! Czy mogę pożyczyć ${formatPLN(amount)} na ważne wydatki? Oddam wszystko w ciągu 30 dni.`,
  },
  {
    id: 'p_loan_bills',
    role: 'parent',
    category: 'loan',
    badge: 'Na rachunki',
    usesAmount: true,
    renderText: ({ amount }) =>
      `Brakuje mi dokładnie ${formatPLN(amount)} na rachunki i codzienne zakupy — pożyczycie mi do wypłaty?`,
  },
  {
    id: 'p_loan_car_repair',
    role: 'parent',
    category: 'loan',
    badge: 'Na auto / AC',
    usesAmount: true,
    renderText: ({ amount }) =>
      `Mam nieplanowany wydatek na auto i ubezpieczenie. Czy mogę pożyczyć ${formatPLN(amount)} i zwrócić za miesiąc?`,
  },
  {
    id: 'p_loan_course',
    role: 'parent',
    category: 'loan',
    badge: 'Kurs / Rozwój',
    usesAmount: true,
    renderText: ({ amount }) =>
      `Chcę opłacić kurs i materiały do nauki, ale brakuje mi ${formatPLN(amount)}. Pożyczycie na 30 dni?`,
  },
  {
    id: 'p_loan_fast14',
    role: 'parent',
    category: 'loan',
    badge: 'Szybka 14 dni',
    usesAmount: true,
    renderText: ({ amount }) =>
      `Potrzebuję krótkiej pożyczki ${formatPLN(amount)} tylko na 14 dni. Oddam co do złotówki w terminie.`,
  },
  {
    id: 'p_loan_business',
    role: 'parent',
    category: 'loan',
    badge: 'Na biznes / start',
    usesAmount: true,
    renderText: ({ amount }) =>
      `Planuję rozwinąć swój mały biznes i potrzebuję ${formatPLN(amount)} na start. Zwrócę w ciągu 45 dni.`,
  },
  {
    id: 'p_loan_emergency',
    role: 'parent',
    category: 'loan',
    badge: 'Pilna sprawa',
    usesAmount: true,
    renderText: ({ amount }) =>
      `Wypadła mi pilna sytuacja — czy poratujecie mnie pożyczką ${formatPLN(amount)}? Zobowiązuję się oddać.`,
  },

  // --- 2. POŻYCZKA BEZ ODDAWANIA (*ilość*) [6] ---
  {
    id: 'p_gift_help',
    role: 'parent',
    category: 'gift',
    badge: 'Bez oddawania',
    usesAmount: true,
    renderText: ({ amount }) =>
      `Czy moglibyście poratować mnie kwotą ${formatPLN(amount)} bez oddawania? Bardzo by mi to teraz ułatwiło życie.`,
  },
  {
    id: 'p_gift_living',
    role: 'parent',
    category: 'gift',
    badge: 'Wsparcie na życie',
    usesAmount: true,
    renderText: ({ amount }) =>
      `Mam teraz cięższy okres finansowy — nie dam rady oddać, ale czy możecie dać mi ${formatPLN(amount)} wsparcia?`,
  },
  {
    id: 'p_gift_study',
    role: 'parent',
    category: 'gift',
    badge: 'Na naukę / start',
    usesAmount: true,
    renderText: ({ amount }) =>
      `Czy mogę poprosić o ${formatPLN(amount)} bezzwrotnej pomocy na rozwój i codzienne utrzymanie?`,
  },
  {
    id: 'p_gift_pocket',
    role: 'parent',
    category: 'gift',
    badge: 'Drobny zastrzyk',
    usesAmount: true,
    renderText: ({ amount }) =>
      `Dorzucilibyście mi ${formatPLN(amount)} w prezencie bez konieczności zwrotu? Z góry bardzo dziękuję!`,
  },
  {
    id: 'p_gift_clothes',
    role: 'parent',
    category: 'gift',
    badge: 'Zakupy / ubrania',
    usesAmount: true,
    renderText: ({ amount }) =>
      `Muszę uzupełnić podstawowe rzeczy i jedzenie — czy dostanę od Was ${formatPLN(amount)} bez zwrotu?`,
  },
  {
    id: 'p_gift_occasion',
    role: 'parent',
    category: 'gift',
    badge: 'Na realizację planu',
    usesAmount: true,
    renderText: ({ amount }) =>
      `Mam świetny cel, ale brakuje mi budżetu. Wspomożecie mnie bezzwrotnie kwotą ${formatPLN(amount)}?`,
  },

  // --- 3. POŻYCZENIE AUTA RODZINNEGO [5] ---
  {
    id: 'p_famcar_today',
    role: 'parent',
    category: 'family_car',
    badge: 'Na krótki termin',
    renderText: ({ parentVehicle, loanCarDays }) => {
      const carTxt = parentVehicle
        ? `${parentVehicle.brand} ${parentVehicle.modelName} (${parentVehicle.plateNumber})`
        : 'samochód rodzinny';
      const d = loanCarDays || 1;
      const dLabel = d === 1 ? '1 dzień' : `${d} dni`;
      return `Hej, czy mogę pożyczyć na ${dLabel} Wasze ${carTxt}? Muszę załatwić kilka ważnych spraw w mieście.`;
    },
  },
  {
    id: 'p_famcar_errands',
    role: 'parent',
    category: 'family_car',
    badge: 'Zakupy / dojazd',
    renderText: ({ parentVehicle, loanCarDays }) => {
      const carTxt = parentVehicle
        ? `${parentVehicle.brand} ${parentVehicle.modelName}`
        : 'auto rodzinne';
      const d = loanCarDays || 2;
      return `Czy pożyczycie mi ${carTxt} na ${d === 1 ? '1 dzień' : `${d} dni`} na zakupy i dojazd? Oddam z takim samym paliwem.`;
    },
  },
  {
    id: 'p_famcar_work',
    role: 'parent',
    category: 'family_car',
    badge: 'Do pracy / szkoły',
    renderText: ({ parentVehicle, loanCarDays }) => {
      const carTxt = parentVehicle
        ? `${parentVehicle.brand} ${parentVehicle.modelName}`
        : 'samochód rodzinny';
      const d = loanCarDays || 2;
      return `Autobus dziś nie pasuje — czy mogę wziąć ${carTxt} na ${d === 1 ? '1 dzień' : `${d} dni`} do pracy i na załatwienia?`;
    },
  },
  {
    id: 'p_famcar_evening',
    role: 'parent',
    category: 'family_car',
    badge: 'Pilny wyjazd',
    renderText: ({ parentVehicle, loanCarDays }) => {
      const carTxt = parentVehicle
        ? `${parentVehicle.brand} ${parentVehicle.modelName}`
        : 'auto rodzinne';
      const d = loanCarDays || 2;
      return `Potrzebuję pilnie podjechać w parę miejsc — przekażecie mi kluczyki do ${carTxt} na ${d === 1 ? '1 dzień' : `${d} dni`}?`;
    },
  },
  {
    id: 'p_famcar_return',
    role: 'parent',
    category: 'family_car',
    badge: 'Zwrot auta',
    renderText: () =>
      'Wróciłem bezpiecznie i odstawiam samochód na miejsce — oddaję kluczyki i dzięki za użyczenie!',
  },

  // --- 4. ZAKUP KONKRETNEGO NOWEGO AUTA Z SALONU [4] ---
  {
    id: 'p_buy_new_ask',
    role: 'parent',
    category: 'buy_car',
    badge: 'Nowe z salonu',
    usesCarKind: 'showroom',
    renderText: ({ showroomModel }) =>
      `Mamo / Tato, czy zgodzicie się kupić mi nowy samochód z salonu: ${showroomModel.brand} ${showroomModel.model} za ${formatPLN(showroomModel.basePrice)}?`,
  },
  {
    id: 'p_buy_new_dream',
    role: 'parent',
    category: 'buy_car',
    badge: 'Wymarzony salonowy',
    usesCarKind: 'showroom',
    renderText: ({ showroomModel }) =>
      `Od dawna marzę o nowym ${showroomModel.brand} ${showroomModel.model} (${formatPLN(showroomModel.basePrice)}). Kupilibyście mi to auto na start?`,
  },
  {
    id: 'p_buy_new_promise',
    role: 'parent',
    category: 'buy_car',
    badge: 'Salonowe za wyniki',
    usesCarKind: 'showroom',
    renderText: ({ showroomModel }) =>
      `Obiecuję dawać z siebie 100% w pracy i nauce — czy kupicie mi nowe ${showroomModel.brand} ${showroomModel.model} z salonu za ${formatPLN(showroomModel.basePrice)}?`,
  },
  {
    id: 'p_buy_new_safe',
    role: 'parent',
    category: 'buy_car',
    badge: 'Bezpieczne z salonu',
    usesCarKind: 'showroom',
    renderText: ({ showroomModel }) =>
      `Zależy mi na nowym, bezpiecznym aucie z gwarancją: ${showroomModel.brand} ${showroomModel.model} (${formatPLN(showroomModel.basePrice)}). Co Wy na to?`,
  },

  // --- 5. ZAKUP KONKRETNEGO UŻYWANEGO AUTA [4] ---
  {
    id: 'p_buy_used_ask',
    role: 'parent',
    category: 'buy_car',
    badge: 'Używane konkretne',
    usesCarKind: 'used',
    renderText: ({ usedCar }) =>
      `Znalazłem konkretne używane auto: ${usedCar.label} za ${formatPLN(usedCar.price)}. Czy zgodzicie się je dla mnie kupić?`,
  },
  {
    id: 'p_buy_used_first',
    role: 'parent',
    category: 'buy_car',
    badge: 'Pierwsze używane',
    usesCarKind: 'used',
    renderText: ({ usedCar }) =>
      `Na swoje pierwsze pewne auto wybrałem używane ${usedCar.label} w cenie ${formatPLN(usedCar.price)} — kupicie mi je?`,
  },
  {
    id: 'p_buy_used_sensible',
    role: 'parent',
    category: 'buy_car',
    badge: 'Rozsądna okazja',
    usesCarKind: 'used',
    renderText: ({ usedCar }) =>
      `Nie chcę naciągać na drogi salon — upatrzyłem używane ${usedCar.label} za ${formatPLN(usedCar.price)}. Pomożecie z zakupem?`,
  },
  {
    id: 'p_buy_used_checked',
    role: 'parent',
    category: 'buy_car',
    badge: 'Sprawdzony egzemplarz',
    usesCarKind: 'used',
    renderText: ({ usedCar }) =>
      `To używane ${usedCar.label} (${formatPLN(usedCar.price)}) wygląda bardzo sensownie. Zgodzicie się sfinansować zakup?`,
  },

  // --- 6. PYTANIA JAK SIĘ POWODZI [9] ---
  {
    id: 'p_how_home',
    role: 'parent',
    category: 'how_are_you',
    badge: 'Co w domu?',
    renderText: () => 'Hej! Jak się Wam ostatnio powodzi i co słychać w domu?',
  },
  {
    id: 'p_how_health',
    role: 'parent',
    category: 'how_are_you',
    badge: 'Zdrowie',
    renderText: () => 'Dawno nie pisaliśmy — jak zdrowie i samopoczucie u Was obojga?',
  },
  {
    id: 'p_how_work',
    role: 'parent',
    category: 'how_are_you',
    badge: 'Praca',
    renderText: () => 'Jak leci w pracy? Nie przemęczacie się ostatnio za bardzo?',
  },
  {
    id: 'p_how_finances',
    role: 'parent',
    category: 'how_are_you',
    badge: 'Sytuacja w domu',
    renderText: () => 'Jak idzie Wam w tym miesiącu z domowymi sprawami? Wszystko spokojnie?',
  },
  {
    id: 'p_how_weekend',
    role: 'parent',
    category: 'how_are_you',
    badge: 'Plany na weekend',
    renderText: () => 'Macie jakieś fajne plany na weekend albo wyjazd, żeby trochę odpocząć?',
  },
  {
    id: 'p_how_dinner',
    role: 'parent',
    category: 'how_are_you',
    badge: 'Wpadnę na obiad',
    renderText: () => 'Jak Wam mija dzień? Chętnie wpadnę niedługo na wspólny obiad i pogadamy na żywo.',
  },
  {
    id: 'p_how_family',
    role: 'parent',
    category: 'how_are_you',
    badge: 'Rodzina / znajomi',
    renderText: () => 'Co słychać u reszty rodziny i sąsiadów na naszym osiedlu?',
  },
  {
    id: 'p_how_mood',
    role: 'parent',
    category: 'how_are_you',
    badge: 'Nastrój',
    renderText: () => 'Jak humory dzisiaj? Chciałem po prostu sprawdzić czy wszystko u Was gra.',
  },
  {
    id: 'p_how_weather',
    role: 'parent',
    category: 'how_are_you',
    badge: 'Tydzień',
    renderText: () => 'U mnie sporo się dzieje, a jak Wam mija ten tydzień?',
  },

  // --- 7. CZY NIE POTRZEBUJĄ PIENIĘDZY / POMOC RODZICOM [6] ---
  {
    id: 'p_need_general',
    role: 'parent',
    category: 'need_money',
    badge: 'Pytanie o pomoc',
    renderText: () =>
      'Mamo / Tato, czy nie potrzebujecie może pieniędzy na rachunki, zakupy albo inne wydatki?',
  },
  {
    id: 'p_need_earned',
    role: 'parent',
    category: 'need_money',
    badge: 'Mogę wesprzeć',
    renderText: () =>
      'Trochę ostatnio odłożyłem — powiedzcie szczerze, czy nie brakuje Wam na coś gotówki w domu?',
  },
  {
    id: 'p_need_loan_back',
    role: 'parent',
    category: 'need_money',
    badge: 'Oferuję przelew',
    renderText: () =>
      'Gdybyście potrzebowali teraz pieniędzy albo szybkiego przelewu, to śmiało mówcie — chętnie pomogę.',
  },
  {
    id: 'p_need_send_amount',
    role: 'parent',
    category: 'need_money',
    badge: 'Przelej kwotę',
    usesAmount: true,
    renderText: ({ amount }) =>
      `Chcę się odwdzięczyć i Wam pomóc — czy przelać Wam teraz ${formatPLN(amount)} na domowe wydatki?`,
  },
  {
    id: 'p_need_500',
    role: 'parent',
    category: 'need_money',
    badge: 'Pomoc 500 zł',
    renderText: () =>
      'Odłożyłem trochę pieniędzy — przyjmiecie ode mnie 500 zł na zakupy lub rachunki?',
  },
  {
    id: 'p_need_2000',
    role: 'parent',
    category: 'need_money',
    badge: 'Pomoc 2 000 zł',
    renderText: () =>
      'Dobrze mi ostatnio idzie finansowo — czy przydadzą się Wam 2 000 zł wsparcia do domowego budżetu?',
  },

  // --- 8. CODZIENNE ROZMOWY (SZKOŁA, PRACA, FINANSE, PLANY) [9] ---
  {
    id: 'p_daily_school',
    role: 'parent',
    category: 'daily',
    badge: 'Szkoła i nauka',
    renderText: () => 'W szkole przykładam się teraz mocniej do lekcji i ocen, trzymajcie kciuki!',
  },
  {
    id: 'p_daily_work',
    role: 'parent',
    category: 'daily',
    badge: 'Praca',
    renderText: () => 'Staram się ciężko pracować i budować własną niezależność krok po kroku.',
  },
  {
    id: 'p_daily_saving',
    role: 'parent',
    category: 'daily',
    badge: 'Oszczędzanie',
    renderText: () => 'Ostatnio bardzo pilnuję wydatków w mBanku i odkładam na konto oszczędnościowe.',
  },
  {
    id: 'p_daily_business',
    role: 'parent',
    category: 'daily',
    badge: 'Pomysł na biznes',
    renderText: () => 'Zastanawiam się nad własną firmą mBiznes i inwestycją w lokal — co o tym sądzicie?',
  },
  {
    id: 'p_daily_license',
    role: 'parent',
    category: 'daily',
    badge: 'Prawo jazdy / auto',
    renderText: () => 'Myślę poważnie o własnym transporcie i jeździe po mieście — jakieś rady od Was?',
  },
  {
    id: 'p_daily_stress',
    role: 'parent',
    category: 'daily',
    badge: 'Stres i rada',
    renderText: () => 'Mam ostatnio sporo na głowie i trochę stresu — jak Wy sobie z tym radzicie?',
  },
  {
    id: 'p_daily_sorry',
    role: 'parent',
    category: 'daily',
    badge: 'Przeprosiny',
    renderText: () => 'Przepraszam za ostatnie zamieszanie i błędy, naprawdę chcę poprawić nasze relacje.',
  },
  {
    id: 'p_daily_thanks',
    role: 'parent',
    category: 'daily',
    badge: 'Podziękowanie',
    renderText: () => 'Dziękuję Wam za całe dotychczasowe wsparcie i zaufanie — doceniam to!',
  },
  {
    id: 'p_daily_plans',
    role: 'parent',
    category: 'daily',
    badge: 'Plany na przyszłość',
    renderText: () => 'Chcę dalej rozwijać swoje umiejętności i stabilnie planować przyszłość.',
  },

  // --- 9. FINANSOWANIE TELEFONU [6] ---
  {
    id: 'p_phone_broken',
    role: 'parent',
    category: 'buy_phone',
    badge: 'Nowy telefon (awaria)',
    renderText: ({ phoneModel }) => {
      const p = phoneModel || PHONES_CATALOG[0];
      return `Mamo / Tato, mój stary telefon coraz gorzej działa i bateria ledwo trzyma. Kupicie mi ${p.name} za ${formatPLN(p.price)}?`;
    },
  },
  {
    id: 'p_phone_study',
    role: 'parent',
    category: 'buy_phone',
    badge: 'Do szkoły / mObywatel',
    renderText: ({ phoneModel }) => {
      const p = phoneModel || PHONES_CATALOG[0];
      return `Potrzebuję sprawnego smartfona do szkoły, nauki i mObywatela. Sfinansujecie ${p.name} (${formatPLN(p.price)})?`;
    },
  },
  {
    id: 'p_phone_work',
    role: 'parent',
    category: 'buy_phone',
    badge: 'Do pracy i nawigacji',
    renderText: ({ phoneModel }) => {
      const p = phoneModel || PHONES_CATALOG[0];
      return `Telefon jest mi potrzebny do pracy i nawigacji w mieście. Czy zgodzicie się kupić ${p.name} za ${formatPLN(p.price)}?`;
    },
  },
  {
    id: 'p_phone_gift',
    role: 'parent',
    category: 'buy_phone',
    badge: 'Prezent za oceny',
    renderText: ({ phoneModel }) => {
      const p = phoneModel || PHONES_CATALOG[0];
      return `Obiecuję trzymać świetne oceny i pomagać w domu — kupicie mi ${p.name} (${formatPLN(p.price)})?`;
    },
  },
  {
    id: 'p_phone_half',
    role: 'parent',
    category: 'buy_phone',
    badge: 'Dofinansowanie 50%',
    renderText: ({ phoneModel }) => {
      const p = phoneModel || PHONES_CATALOG[0];
      const half = Math.round(p.price / 2);
      return `Odkładam na ${p.name} (${formatPLN(p.price)}) — dorzucicie mi połowę (${formatPLN(half)}), żebym nie musiał czekać miesiącami?`;
    },
  },
  {
    id: 'p_phone_upgrade',
    role: 'parent',
    category: 'buy_phone',
    badge: 'Wymiana modelu',
    renderText: ({ phoneModel }) => {
      const p = phoneModel || PHONES_CATALOG[0];
      return `Używałem obecnego telefonu naprawdę długo. Pomożecie mi przesiąść się na ${p.name} za ${formatPLN(p.price)}?`;
    },
  },

  // --- 10. MOTORY, SKUTERY I HULAJNOGI [7] ---
  {
    id: 'p_moto_ask',
    role: 'parent',
    category: 'buy_moto',
    badge: 'Kupno motocykla / skutera',
    renderText: ({ motoModel }) => {
      const m = motoModel || MOTO_CATALOG[0];
      const price = m.promoPrice ?? m.basePrice;
      return `Mamo / Tato, czy zgodzicie się kupić mi ${m.brand} ${m.modelName} za ${formatPLN(price)}?`;
    },
  },
  {
    id: 'p_moto_school',
    role: 'parent',
    category: 'buy_moto',
    badge: 'Dojazd do szkoły / pracy',
    renderText: ({ motoModel }) => {
      const m = motoModel || MOTO_CATALOG[0];
      const price = m.promoPrice ?? m.basePrice;
      return `Dojazd autobusem zajmuje mi mnóstwo czasu. Sfinansujecie ${m.brand} ${m.modelName} (${formatPLN(price)})?`;
    },
  },
  {
    id: 'p_moto_scooter',
    role: 'parent',
    category: 'buy_moto',
    badge: 'Tańsze niż auto',
    renderText: ({ motoModel }) => {
      const m = motoModel || MOTO_CATALOG[0];
      const price = m.promoPrice ?? m.basePrice;
      return `Zamiast od razu samochodu wolę coś małego i oszczędnego — kupicie mi ${m.brand} ${m.modelName} za ${formatPLN(price)}?`;
    },
  },
  {
    id: 'p_moto_safety',
    role: 'parent',
    category: 'buy_moto',
    badge: 'Obietnica bezpiecznej jazdy',
    renderText: ({ motoModel }) => {
      const m = motoModel || MOTO_CATALOG[0];
      const price = m.promoPrice ?? m.basePrice;
      return `Obiecuję zawsze jeździć w kasku, ochraniaczach i zgodnie z przepisami. Zgodzicie się na ${m.brand} ${m.modelName} (${formatPLN(price)})?`;
    },
  },
  {
    id: 'p_moto_grades',
    role: 'parent',
    category: 'buy_moto',
    badge: 'Za wyniki i pomoc',
    renderText: ({ motoModel }) => {
      const m = motoModel || MOTO_CATALOG[0];
      const price = m.promoPrice ?? m.basePrice;
      return `W zamian poprawię oceny i ogarnę sprawy w domu — pomożecie z zakupem ${m.brand} ${m.modelName} (${formatPLN(price)})?`;
    },
  },
  {
    id: 'p_moto_half',
    role: 'parent',
    category: 'buy_moto',
    badge: 'Dopłata 50% do sprzętu',
    renderText: ({ motoModel }) => {
      const m = motoModel || MOTO_CATALOG[0];
      const price = m.promoPrice ?? m.basePrice;
      const half = Math.round(price / 2);
      return `Zbieram na ${m.brand} ${m.modelName} (${formatPLN(price)}) — czy dorzucicie mi połowę kwoty (${formatPLN(half)}) bez oddawania?`;
    },
  },
  {
    id: 'p_moto_delivery',
    role: 'parent',
    category: 'buy_moto',
    badge: 'Do pracy / dostaw',
    renderText: ({ motoModel }) => {
      const m = motoModel || MOTO_CATALOG[0];
      const price = m.promoPrice ?? m.basePrice;
      return `Chcę sam na siebie zarabiać (np. dowóz jedzenia) i szybko się przemieszczać. Sfinansujecie ${m.brand} ${m.modelName} (${formatPLN(price)})?`;
    },
  },

  // --- 11. PRAWO JAZDY AM / A1 / A2 / B I WYPOSAŻENIE [10] ---
  {
    id: 'p_lic_am_perm',
    role: 'parent',
    category: 'license',
    badge: 'Zgoda na kat. AM',
    renderText: () =>
      'Mamo / Tato, czy pozwolicie mi zapisać się na prawo jazdy kat. AM (skuter / motorower 50 ccm)? Potrzebuję Waszej zgody!',
  },
  {
    id: 'p_lic_am_fund',
    role: 'parent',
    category: 'license',
    badge: 'Sfinansujecie AM (350 zł)?',
    renderText: () =>
      'Czy opłacicie mi kurs i egzamin na prawo jazdy kat. AM w MORD (350 zł)? Obiecuję jeździć bardzo ostrożnie!',
  },
  {
    id: 'p_lic_am_safe',
    role: 'parent',
    category: 'license',
    badge: 'AM + obietnica bezpieczeństwa',
    renderText: () =>
      'Nauczę się dokładnie przepisów, założę kask i nie będę szarżować — zgodzicie się na prawo jazdy kat. AM?',
  },
  {
    id: 'p_lic_a1_perm',
    role: 'parent',
    category: 'license',
    badge: 'Zgoda na kat. A1 (125 ccm)',
    renderText: () =>
      'Czy dacie zgodę na zrobienie prawa jazdy kat. A1 (motocykl 125 ccm)? To świetny krok do samodzielności!',
  },
  {
    id: 'p_lic_a1_fund',
    role: 'parent',
    category: 'license',
    badge: 'Sfinansujecie A1 (500 zł)?',
    renderText: () =>
      'Czy pomożecie mi opłacić badania i egzamin na prawo jazdy kat. A1 w MORD (500 zł)?',
  },
  {
    id: 'p_lic_a2_perm',
    role: 'parent',
    category: 'license',
    badge: 'Zgoda na kat. A2',
    renderText: () =>
      'Myślę poważnie o zrobieniu prawa jazdy kat. A2 na motocykl — czy popieracie ten pomysł i podpiszecie zgodę?',
  },
  {
    id: 'p_lic_b_perm',
    role: 'parent',
    category: 'license',
    badge: 'Zgoda na kat. B',
    renderText: () =>
      'Chcę wreszcie zapisać się na prawo jazdy kat. B w MORD — mogę liczyć na Wasze wsparcie i zgodę?',
  },
  {
    id: 'p_lic_b_fund',
    role: 'parent',
    category: 'license',
    badge: 'Dopłata do kat. B (1 500 zł)',
    renderText: () =>
      'Czy dołożycie się 1 500 zł do mojego kursu i egzaminu na prawo jazdy kat. B? Bardzo mi to ułatwi pracę i studia!',
  },
  {
    id: 'p_lic_helmet',
    role: 'parent',
    category: 'license',
    badge: 'Kask i ochraniacze (400 zł)',
    renderText: () =>
      'Chcę zadbać o bezpieczeństwo na skuterze/motocyklu — dołożycie mi 400 zł na porządny kask i rękawice?',
  },
  {
    id: 'p_lic_insurance',
    role: 'parent',
    category: 'license',
    badge: 'Pierwsze OC skutera (300 zł)',
    renderText: () =>
      'Czy pomożecie mi opłacić pierwsze ubezpieczenie OC na motorower/skuter (300 zł)?',
  },
];

export const OTHER_CONTACT_PRESETS: Record<Exclude<PresetContactRole, 'parent'>, PresetMessageDef[]> = {
  olx_seller: [
    {
      id: 'olx_available',
      role: 'olx_seller',
      badge: 'Dostępność',
      renderText: () => 'Dzień dobry, czy ogłoszenie jest nadal aktualne i auto jest bezwypadkowe?',
    },
    {
      id: 'olx_service',
      role: 'olx_seller',
      badge: 'Serwis i stan',
      renderText: () => 'Kiedy był ostatni serwis olejowy i w jakim stanie jest zawieszenie, silnik oraz blacharka?',
    },
    {
      id: 'olx_vin_check',
      role: 'olx_seller',
      badge: 'Korekta / VIN',
      renderText: ({ listing }) =>
        listing?.vinChecked && listing.vinReport && listing.vinReport.mileageDiscrepancyKm > 0
          ? `W raporcie VIN wyszła korekta licznika (+${listing.vinReport.mileageDiscrepancyKm.toLocaleString('pl-PL')} km). Zejdzie Pan/Pani wyraźnie z ceny?`
          : 'Czy udostępnia Pan/Pani pełną historię VIN i zgadza się na sprawdzenie u mechanika?',
    },
    {
      id: 'olx_haggle_10',
      role: 'olx_seller',
      badge: 'Negocjacja -10%',
      renderText: ({ listing }) =>
        listing
          ? `Jestem zdecydowany na zakup — czy zejdzie Pan/Pani z ceny do ${formatPLN(Math.round((listing.currentPrice * 0.9) / 100) * 100)}?`
          : 'Czy cena podlega negocjacji przy szybkim odbiorze?',
    },
    {
      id: 'olx_haggle_mechanic',
      role: 'olx_seller',
      badge: 'Po raporcie / -16%',
      renderText: ({ listing }) =>
        listing?.mechanicInspected && listing.mechanicReport && listing.mechanicReport.estimatedRepairCost > 0
          ? `Mechanik wycenił usterki na ${formatPLN(listing.mechanicReport.estimatedRepairCost)}. Proponuję uczciwą kwotę ${formatPLN(listing.mechanicReport.recommendedOfferPrice)}.`
          : listing
            ? `Płacę od ręki jeszcze dziś, ale moja maksymalna oferta to ${formatPLN(Math.round((listing.currentPrice * 0.85) / 100) * 100)}. Zgoda?`
            : 'Jaka jest ostateczna cena przy płatności od ręki?',
    },
    {
      id: 'olx_payment_method',
      role: 'olx_seller',
      badge: 'Forma płatności',
      renderText: () => 'Jaką formę płatności Pan/Pani akceptuje (gotówka, przelew mBank, karta)?',
    },
  ],
  school_friend: [
    {
      id: 'kapi_accept',
      role: 'school_friend',
      badge: 'Akceptuję układ',
      renderText: () => 'Wchodzę w to! Ja otwieram auta na mieście, a Ty odwozisz je prosto do dziupli.',
    },
    {
      id: 'kapi_cut',
      role: 'school_friend',
      badge: 'Podział 80/20',
      renderText: () => 'Jak dokładnie dzielimy hajs z dziupli i ile bierzesz prowizji za przewóz?',
    },
    {
      id: 'kapi_ready',
      role: 'school_friend',
      badge: 'Gotowość',
      renderText: () => 'Bądź w pogotowiu pod telefonem, zaraz ruszam na miasto po kolejną furę!',
    },
    {
      id: 'kapi_safety',
      role: 'school_friend',
      badge: 'Ryzyko policji',
      renderText: () => 'Czy na pewno z Tobą ryzyko wpadki z policją jest o połowę mniejsze?',
    },
  ],
  bank_advisor: [
    {
      id: 'bank_capacity',
      role: 'bank_advisor',
      badge: 'Zdolność kredytowa',
      renderText: () => 'Dzień dobry, jaką mam aktualnie maksymalną zdolność kredytową w mBanku?',
    },
    {
      id: 'bank_bik',
      role: 'bank_advisor',
      badge: 'Jak poprawić BIK',
      renderText: () => 'Jak mogę najszybciej podnieść swój scoring BIK i odblokować wyższe limity?',
    },
    {
      id: 'bank_car_loan',
      role: 'bank_advisor',
      badge: 'Kredyt na auto',
      renderText: () => 'Czy przy moim wieku i zarobkach dostanę teraz finansowanie na samochód z salonu?',
    },
    {
      id: 'bank_mbiznes',
      role: 'bank_advisor',
      badge: 'Konto mBiznes',
      renderText: () => 'Jak założyć własną firmę mBiznes i podpisać dokumenty w oddziale banku?',
    },
  ],
  dealer: [
    {
      id: 'dealer_stock',
      role: 'dealer',
      badge: 'Auta od ręki',
      renderText: () => 'Dzień dobry, jakie nowe modele macie aktualnie dostępne w salonie od ręki?',
    },
    {
      id: 'dealer_finance',
      role: 'dealer',
      badge: 'Raty / 20% wpłaty',
      renderText: () => 'Jakie są warunki zakupu nowego auta na raty i ile wynosi wymagana wpłata własna?',
    },
    {
      id: 'dealer_visit',
      role: 'dealer',
      badge: 'Oględziny',
      renderText: () => 'Czy mogę dziś przyjechać do salonu obejrzeć auta w trybie na żywo i skonfigurować model?',
    },
  ],
  emergency_112: [
    {
      id: 'e112_voluntary_surrender',
      role: 'emergency_112',
      badge: 'Dobrowolne zgłoszenie (POSZUKIWANY)',
      renderText: () =>
        'Dzień dobry, jestem osobą poszukiwaną przez policję. Chcę się dobrowolnie zgłosić i złożyć wyjaśnienia — podaję swoją lokalizację i czekam na patrol.',
    },
    {
      id: 'e112_report_robbery',
      role: 'emergency_112',
      badge: 'Zgłoszenie napadu / kradzieży gotówki',
      renderText: () =>
        'Halo 112! Chcę zgłosić nocny napad rabunkowy — zostałem zatrzymany w ciemnej okolicy i okradziony z gotówki. Proszę o wszczęcie poszukiwań sprawców!',
    },
    {
      id: 'e112_accidental',
      role: 'emergency_112',
      badge: 'Pomyłka',
      renderText: () => 'Przepraszam, przypadkiem wybrałem numer 112 w kieszeni — wszystko w porządku.',
    },
    {
      id: 'e112_info',
      role: 'emergency_112',
      badge: 'Informacja',
      renderText: () => 'Dzień dobry, dzwonię kontrolnie — nie ma żadnego zagrożenia, do widzenia.',
    },
  ],
  random_number: [
    {
      id: 'rand_hello',
      role: 'random_number',
      badge: 'Powitanie',
      renderText: () => 'Halo? Kto mówi? Oddzwaniam pod ten numer.',
    },
    {
      id: 'rand_wrong',
      role: 'random_number',
      badge: 'Pomyłka',
      renderText: () => 'Przepraszam, chyba wybrałem zły numer telefonu. Miłego dnia!',
    },
  ],
  rental_agency: [
    {
      id: 'rental_preexisting',
      role: 'rental_agency',
      badge: 'Wcześniejsze rysy',
      renderText: () =>
        'Nie zgadzam się z potrąceniem! Część z tych śladów zużycia i rys była na pojeździe jeszcze przed rozpoczęciem wynajmu.',
    },
    {
      id: 'rental_overcharged',
      role: 'rental_agency',
      badge: 'Zawyżona wycena',
      renderText: () =>
        'Kwota potrącenia z kaucji lub wycena naprawy jest mocno zawyżona! Proszę o ponowną kalkulację kosztorysu.',
    },
    {
      id: 'rental_compromise',
      role: 'rental_agency',
      badge: 'Propozycja ugody',
      renderText: () =>
        'Rozumiem uwagi ze zwrotu, ale proszę o polubowną ugodę — częściowy zwrot zatrzymanej kaucji lub obniżenie rachunku.',
    },
    {
      id: 'rental_photos',
      role: 'rental_agency',
      badge: 'Dowody / Protokół',
      renderText: () =>
        'Proszę o przedstawienie protokołu zdawczo-odbiorczego i dokumentacji zdjęciowej potwierdzającej taką wycenę.',
    },
    {
      id: 'rental_accept',
      role: 'rental_agency',
      badge: 'Akceptuję rozliczenie',
      renderText: () => 'Dobrze, przyjmuję rozliczenie końcowe i zamykam sprawę zwrotu.',
    },
  ],
};

export interface PresetEvaluationResult {
  senderName: string;
  replyText: string;
  nextStatePatch?: Partial<SaveGame>;
  trustDelta?: number;
  offer?: ParentMoneyOffer;
  negotiatedPrice?: number;
  feedbackToast?: string;
}

function getPreferredParentName(activeContactName: string): 'Mama' | 'Tata' {
  return activeContactName.startsWith('Tata') ? 'Tata' : 'Mama';
}

function evaluateShowroomBudgetForWealth(wealthId: string, trust: number, hasJob: boolean, grades: number): number {
  const trustBonus = trust >= 85 ? 1.25 : trust >= 65 ? 1.0 : 0.7;
  const meritBonus = (hasJob ? 1.15 : 1.0) * (grades >= 4.5 ? 1.15 : 1.0);
  const baseByWealth: Record<string, number> = {
    zaden: 0,
    niski: 0,
    sredni: 95_000,
    wysoki: 220_000,
    bardzo_wysoki: 480_000,
    milionerzy: 1_800_000,
  };
  return Math.round((baseByWealth[wealthId] ?? 0) * trustBonus * meritBonus);
}

function evaluateUsedCarBudgetForWealth(wealthId: string, trust: number, hasJob: boolean): number {
  const trustBonus = trust >= 80 ? 1.25 : trust >= 55 ? 1.0 : 0.7;
  const jobBonus = hasJob ? 1.15 : 1.0;
  const baseByWealth: Record<string, number> = {
    zaden: 0,
    niski: 7_500,
    sredni: 28_000,
    wysoki: 75_000,
    bardzo_wysoki: 180_000,
    milionerzy: 450_000,
  };
  return Math.round((baseByWealth[wealthId] ?? 0) * trustBonus * jobBonus);
}

export function evaluatePresetPhoneMessage(
  save: SaveGame,
  params: {
    preset: PresetMessageDef;
    contactRole: PresetContactRole;
    contactName: string;
    listing?: OlxCarListing;
    amount: number;
    showroomModel: CarModelSpec;
    usedCar: UsedCarChoice;
    parentVehicleId?: string;
    loanCarDays?: number;
    phoneModel?: PhoneModel;
    motoModel?: MotoCatalogModel;
  }
): PresetEvaluationResult {
  const { preset, contactRole, contactName, listing, amount, showroomModel, usedCar } = params;
  const cleanAmount = Math.max(20, Math.round(Number.isFinite(amount) ? amount : 100));
  const age = getExactAge(save.birthDate, save.currentDate).years;
  const fam = getFamilyRelationOption(save.startPreferences?.familyRelation);
  const wealth = getParentsWealthOption(save.startPreferences?.parentsWealth);
  const activeJob = JOBS_CATALOG.find((j) => j.id === save.currentJobId);
  const hasEtatJob = activeJob?.category === 'etat';
  const parentSender = getPreferredParentName(contactName);
  const overdueFam = save.familyLoans.some((l) => !l.repaid && l.overdue);
  const inPrison = isPlayerInPrison(save);

  // ---------------- PARENT MESSAGES (100% DETERMINISTIC, ZERO AI) ----------------
  if (contactRole === 'parent') {
    if (!fam.allowsParentSupport) {
      return {
        senderName: parentSender,
        replyText:
          'Nie utrzymujemy ze sobą kontaktu i od dawna żyjesz na własny rachunek. Nie licz na nasze wsparcie ani przysługi.',
      };
    }

    // 1. Repayable loan with custom amount (*ilość*)
    if (preset.category === 'loan') {
      const maxLoan = getMaxFamilyLoanLimit(save);
      const activeLoans = save.familyLoans.filter((l) => !l.repaid);
      const famDebt = getTotalFamilyDebt(save);

      if (wealth.maxFamilyLoanBase <= 0) {
        return {
          senderName: parentSender,
          replyText:
            'Przykro nam kochanie, ale sami ledwo wiążemy koniec z końcem — nie mamy wolnych pieniędzy na pożyczkę.',
        };
      }
      if (inPrison) {
        return {
          senderName: parentSender,
          replyText: 'Dopóki masz problemy z prawem i wyrok, nie przelejemy większych pieniędzy.',
        };
      }
      if (overdueFam) {
        return {
          senderName: parentSender,
          replyText:
            'Masz u nas przeterminowaną pożyczkę! Oddaj najpierw stary dług w mBanku lub zakładce Rodzice, zanim poprosisz o nową kwotę.',
        };
      }
      if (activeLoans.length >= 2) {
        return {
          senderName: parentSender,
          replyText:
            'Spłacasz już 2 nasze pożyczki naraz. Ureguluj przynajmniej jedną z nich, to porozmawiamy o kolejnej.',
        };
      }
      if (save.trust < 25) {
        return {
          senderName: parentSender,
          replyText:
            `Nasze zaufanie jest zbyt niskie (${save.trust}/100). Popraw relacje i spłacaj terminowo, a wtedy pożyczymy.`,
        };
      }
      if (cleanAmount + famDebt > maxLoan) {
        const possible = Math.max(0, Math.floor((maxLoan - famDebt) / 10) * 10);
        if (possible >= 50) {
          const reason = preset.id.includes('bills')
            ? 'Rachunki i życie'
            : preset.id.includes('car')
              ? 'Auto i ubezpieczenie'
              : preset.id.includes('course')
                ? 'Kurs i nauka'
                : 'Pożyczka rodzinna';
          const dueDays = preset.id === 'p_loan_fast14' ? 14 : preset.id === 'p_loan_business' ? 45 : 30;
          return {
            senderName: parentSender,
            replyText: `${formatPLN(cleanAmount)} to dla nas teraz za dużo przy Twoim limicie (${formatPLN(maxLoan)}). Ale możemy pożyczyć Ci ${formatPLN(possible)} na ${dueDays} dni — pasuje?`,
            offer: {
              type: 'loan',
              amount: possible,
              reason,
              dueDays,
            },
          };
        }
        return {
          senderName: parentSender,
          replyText: `Przy obecnym zaufaniu (${save.trust}/100) i statusie domu maksymalnie możemy pożyczyć łącznie ${formatPLN(maxLoan)}.`,
        };
      }

      const reason = preset.id.includes('bills')
        ? 'Rachunki i utrzymanie'
        : preset.id.includes('car')
          ? 'Wydatki na auto'
          : preset.id.includes('course')
            ? 'Kurs i edukacja'
            : preset.id.includes('business')
              ? 'Start biznesu'
              : 'Wydatki własne';
      const dueDays = preset.id === 'p_loan_fast14' ? 14 : preset.id === 'p_loan_business' ? 45 : 30;

      return {
        senderName: parentSender,
        replyText: `Dobrze, możemy Ci zaufać. Przesyłam propozycję pożyczki ${formatPLN(cleanAmount)} ze zwrotem w ${dueDays} dni — kliknij Przyjmij, a przelew trafi na konto.`,
        offer: {
          type: 'loan',
          amount: cleanAmount,
          reason,
          dueDays,
        },
      };
    }

    // 2. Non-repayable loan / support ("pożyczenie bez oddawania")
    if (preset.category === 'gift') {
      const cap = getParentSupportGiftCap(save);
      if (wealth.id === 'zaden' || cap <= 0) {
        return {
          senderName: parentSender,
          replyText: 'Niestety nie mamy możliwości rozdać pieniędzy bez zwrotu — sami pilnujemy każdej złotówki.',
        };
      }
      if (overdueFam || inPrison) {
        return {
          senderName: parentSender,
          replyText: 'Najpierw wyprostuj swoje zaległości i sprawy — na darmowe wsparcie nie ma teraz zgody.',
        };
      }
      if (save.trust < 35) {
        return {
          senderName: parentSender,
          replyText: `Przy obecnym zaufaniu (${save.trust}/100) nie rozdamy gotówki bez oddawania. Może zwykła pożyczka?`,
        };
      }
      if (save.lastParentGiftDate && diffDaysISO(save.lastParentGiftDate, save.currentDate) < 7) {
        const daysLeft = 7 - diffDaysISO(save.lastParentGiftDate, save.currentDate);
        return {
          senderName: parentSender,
          replyText: `Dopiero co daliśmy Ci pieniądze bez zwrotu! Musisz radzić sobie sam — kolejna pomoc najwcześniej za ${daysLeft} dni.`,
        };
      }
      if (cleanAmount > cap) {
        const counterOffer = Math.max(50, Math.round((cap * 0.85) / 10) * 10);
        return {
          senderName: parentSender,
          replyText: `${formatPLN(cleanAmount)} bez oddawania to zdecydowanie za dużo jak na jednorazowy prezent. Możemy Ci podarować maksymalnie ${formatPLN(counterOffer)} — przyjmujesz?`,
          offer: {
            type: 'gift',
            amount: counterOffer,
            reason: 'Bezzwrotne wsparcie od rodziców',
            dueDays: 0,
          },
        };
      }

      return {
        senderName: parentSender,
        replyText: `W porządku, wiemy że czasem bywa ciężko. Przekazujemy Ci ${formatPLN(cleanAmount)} bez konieczności oddawania — wykorzystaj to mądrze!`,
        offer: {
          type: 'gift',
          amount: cleanAmount,
          reason: 'Wsparcie bez oddawania',
          dueDays: 0,
        },
      };
    }

    // 3. Borrowing the family car
    if (preset.category === 'family_car') {
      if (preset.id === 'p_famcar_return') {
        const res = returnFamilyCarEarly(save);
        return {
          senderName: parentSender,
          replyText: res.ok
            ? `Super, dzięki że odstawiłeś auto w całości! Zawsze jak będziesz potrzebował na ważną sprawę, pisz śmiało. (+2 zaufania)`
            : 'Nie masz teraz naszego samochodu, ale miło że pamiętasz o zasadach!',
          nextStatePatch: res.ok
            ? {
                ownedCars: res.nextState.ownedCars,
                selectedCarId: res.nextState.selectedCarId,
                trust: res.nextState.trust,
                parentsVehicle: res.nextState.parentsVehicle,
                startPreferences: res.nextState.startPreferences,
              }
            : undefined,
          feedbackToast: res.feedback,
        };
      }

      const existingLoaner = (save.ownedCars || []).find(
        (c) => c.isFamilyLoaner && c.vehicleStatus !== 'skradziony'
      );
      if (existingLoaner) {
        return {
          senderName: parentSender,
          replyText: `Przecież masz już pod ręką nasze ${existingLoaner.config.brand} ${existingLoaner.config.modelName} (ważne do ${existingLoaner.familyLoanerDueDate})! Najpierw je zwróć, jak skończysz jeździć.`,
        };
      }

      const requestedDays = Math.max(1, Math.min(5, Math.round(params.loanCarDays || 2)));
      // Dry-run check via borrowFamilyCar on current save to decide whether to grant or explain refusal
      const checkRes = borrowFamilyCar(save, parentSender, params.parentVehicleId, requestedDays);
      if (!checkRes.ok) {
        return {
          senderName: parentSender,
          replyText: checkRes.feedback,
        };
      }

      return {
        senderName: parentSender,
        replyText: `Jasne, kluczyki do ${checkRes.carLabel} (${checkRes.plateNumber}) są gotowe. Ustaliliśmy zwrot za ${requestedDays === 1 ? '1 dzień' : `${requestedDays} dni`} (do ${checkRes.dueDate}) — kliknij poniżej, żeby odebrać kluczyk.`,
        offer: {
          type: 'family_car_loan',
          amount: 0,
          reason: `Auto rodzinne na ${requestedDays === 1 ? '1 dzień' : `${requestedDays} dni`} (${checkRes.carLabel} · ${checkRes.plateNumber})`,
          dueDays: requestedDays,
          vehicleId: checkRes.vehicleId,
          carLabel: checkRes.carLabel,
          dueDate: checkRes.dueDate,
        },
      };
    }

    // 4. Buying a SPECIFIC new showroom car OR SPECIFIC used car
    if (preset.category === 'buy_car') {
      if (age < 18 || !save.hasDrivingLicense) {
        return {
          senderName: parentSender,
          replyText:
            age < 18
              ? 'Masz dopiero poniżej 18 lat — najpierw dorośnij i zdaj egzamin na prawo jazdy, zanim kupimy Ci samochód!'
              : 'Nie masz jeszcze zdanego prawa jazdy kat. B! Najpierw zdaj prawko, dopiero potem porozmawiamy o zakupie auta.',
        };
      }
      if (inPrison || overdueFam) {
        return {
          senderName: parentSender,
          replyText: 'Przy obecnych problemach i zaległościach nie ma mowy o kupowaniu Ci samochodu.',
        };
      }
      if (save.lastParentCarGiftDate && diffDaysISO(save.lastParentCarGiftDate, save.currentDate) < 90) {
        const left = 90 - diffDaysISO(save.lastParentCarGiftDate, save.currentDate);
        return {
          senderName: parentSender,
          replyText: `Dopiero co kupiliśmy Ci samochód! Nie będziemy sponsorować nowej fury co chwilę — ewentualna rozmowa najwcześniej za ${left} dni.`,
        };
      }

      if (preset.usesCarKind === 'showroom') {
        const maxBudget = evaluateShowroomBudgetForWealth(wealth.id, save.trust, Boolean(activeJob), save.grades);
        if (maxBudget <= 0) {
          return {
            senderName: parentSender,
            replyText: `Nowe ${showroomModel.brand} ${showroomModel.model} za ${formatPLN(showroomModel.basePrice)} jest zupełnie poza naszym zasięgiem finansowym — przy tym budżecie możemy co najwyżej pomyśleć o tanim używanym.`,
          };
        }
        if (save.trust < 55) {
          return {
            senderName: parentSender,
            replyText: `Zakup auta z salonu wymaga dużego zaufania (min. 55 pkt, a masz ${save.trust}). Popracuj nad relacjami i ocenami.`,
          };
        }
        if (showroomModel.basePrice > maxBudget) {
          return {
            senderName: parentSender,
            replyText: `${showroomModel.brand} ${showroomModel.model} za ${formatPLN(showroomModel.basePrice)} jest za drogie jak na nasze możliwości (nasz górny limit na nowe auto to ok. ${formatPLN(maxBudget)}). Wybierz skromniejszy model albo używane.`,
          };
        }
        if ((save.ownedCars || []).filter((c) => !c.isFamilyLoaner).length >= 3 && wealth.id !== 'milionerzy') {
          return {
            senderName: parentSender,
            replyText: 'Masz już sporo samochodów w garażu! Naprawdę nie potrzebujesz kolejnego auta z salonu na nasz koszt.',
          };
        }

        return {
          senderName: parentSender,
          replyText: `Dobrze, przemyśleliśmy to i cieszymy się, że możemy Cię wesprzeć! Kupujemy dla Ciebie nowe ${showroomModel.brand} ${showroomModel.model} z salonu (${formatPLN(showroomModel.basePrice)}) — odbierz kluczyki poniżej!`,
          offer: {
            type: 'car_showroom',
            amount: showroomModel.basePrice,
            reason: `Nowe ${showroomModel.brand} ${showroomModel.model} z salonu`,
            dueDays: 0,
            carModelId: showroomModel.id,
            carLabel: `${showroomModel.brand} ${showroomModel.model}`,
          },
        };
      } else {
        // Used car request
        const maxBudget = evaluateUsedCarBudgetForWealth(wealth.id, save.trust, Boolean(activeJob));
        if (maxBudget <= 0) {
          return {
            senderName: parentSender,
            replyText: `Niestety przy naszej sytuacji (${wealth.shortLabel}) nie stać nas na kupno auta za ${formatPLN(usedCar.price)}.`,
          };
        }
        if (save.trust < 42) {
          return {
            senderName: parentSender,
            replyText: `Twoje zaufanie (${save.trust}/100) jest za niskie, żebyśmy wydali pieniądze na samochód używany.`,
          };
        }
        if (usedCar.price > maxBudget) {
          return {
            senderName: parentSender,
            replyText: `Używane ${usedCar.label} za ${formatPLN(usedCar.price)} przekracza nasz budżet (możemy przeznaczyć do ok. ${formatPLN(maxBudget)}). Poszukaj tańszego egzemplarza!`,
          };
        }

        return {
          senderName: parentSender,
          replyText: `Rozsądny wybór! Zgadzamy się kupić dla Ciebie używane ${usedCar.label} za ${formatPLN(usedCar.price)}. Kliknij Odbierz, a dopniemy formalności i auto trafi do garażu.`,
          offer: {
            type: 'car_used',
            amount: usedCar.price,
            reason: `Używane ${usedCar.label}`,
            dueDays: 0,
            carModelId: usedCar.usedModelId,
            listingId: usedCar.listingId,
            carLabel: usedCar.label,
          },
        };
      }
    }

    // 4b. Buying or co-financing a SPECIFIC smartphone
    if (preset.category === 'buy_phone') {
      const phone = params.phoneModel || PHONES_CATALOG[0];
      const maxPhoneBudgetByWealth: Record<string, number> = {
        zaden: 0,
        niski: 900,
        sredni: 2500,
        wysoki: 5500,
        bardzo_wysoki: 12000,
        milionerzy: 25000,
      };
      const baseMax = maxPhoneBudgetByWealth[wealth.id] ?? 1500;
      const effectiveMax = Math.round(
        baseMax * (save.trust >= 75 ? 1.25 : save.trust >= 50 ? 1.0 : 0.65)
      );

      if (inPrison || overdueFam) {
        return {
          senderName: parentSender,
          replyText: 'Najpierw ureguluj zaległości i wyprostuj swoje sprawy — na nowy telefon nie ma teraz zgody.',
        };
      }
      if (save.lastParentPhoneGiftDate && diffDaysISO(save.lastParentPhoneGiftDate, save.currentDate) < 30) {
        const left = 30 - diffDaysISO(save.lastParentPhoneGiftDate, save.currentDate);
        return {
          senderName: parentSender,
          replyText: `Dopiero co kupiliśmy Ci nowy telefon! Nie wymieniamy smartfona co chwilę — wróć do tematu za ${left} dni.`,
        };
      }
      if (preset.id === 'p_phone_half') {
        const half = Math.max(100, Math.round(phone.price / 2));
        if (effectiveMax <= 0 || half > effectiveMax) {
          return {
            senderName: parentSender,
            replyText: `Nawet połowa ceny ${phone.name} (${formatPLN(half)}) to teraz dla nas za dużo przy naszym budżecie.`,
          };
        }
        return {
          senderName: parentSender,
          replyText: `Doceniamy, że sam też odkładasz! Możemy dorzucić ${formatPLN(half)} na ${phone.name} bez oddawania.`,
          offer: {
            type: 'gift',
            amount: half,
            reason: `Dopłata 50% do telefonu ${phone.name}`,
            dueDays: 0,
          },
        };
      }
      if (save.trust < 35) {
        return {
          senderName: parentSender,
          replyText: `Zaufanie (${save.trust}/100) jest za niskie na taki prezent. Pokaż, że można na Ciebie liczyć.`,
        };
      }
      if (effectiveMax <= 0 || phone.price > effectiveMax) {
        return {
          senderName: parentSender,
          replyText: `${phone.name} za ${formatPLN(phone.price)} przekracza nasz budżet (możemy wydać do ok. ${formatPLN(effectiveMax)}). Wybierz tańszy model albo poproś o dopłatę 50%.`,
        };
      }
      return {
        senderName: parentSender,
        replyText: `W porządku, telefon przyda się do szkoły, pracy i kontaktu z nami. Kupujemy Ci ${phone.name} (${formatPLN(phone.price)}) — kliknij Odbierz poniżej!`,
        offer: {
          type: 'phone_gift',
          amount: phone.price,
          reason: `Nowy smartfon: ${phone.name}`,
          dueDays: 0,
          phoneId: phone.id,
          phoneLabel: phone.name,
        },
      };
    }

    // 4c. Buying or co-financing a SPECIFIC motorcycle / moped / scooter
    if (preset.category === 'buy_moto') {
      const moto = params.motoModel || MOTO_CATALOG[0];
      const motoPrice = moto.promoPrice ?? moto.basePrice;
      const motoLabel = `${moto.brand} ${moto.modelName}`;
      const maxMotoBudgetByWealth: Record<string, number> = {
        zaden: 0,
        niski: 2500,
        sredni: 11000,
        wysoki: 28000,
        bardzo_wysoki: 65000,
        milionerzy: 180000,
      };
      const baseMax = maxMotoBudgetByWealth[wealth.id] ?? 6000;
      const effectiveMax = Math.round(
        baseMax * (save.trust >= 75 ? 1.25 : save.trust >= 50 ? 1.0 : 0.7) * (save.grades >= 4.2 ? 1.15 : 1.0)
      );

      if (inPrison || overdueFam) {
        return {
          senderName: parentSender,
          replyText: 'Przy zaległościach i problemach z prawem nie kupimy Ci skutera ani motocykla.',
        };
      }
      if (save.lastParentMotoGiftDate && diffDaysISO(save.lastParentMotoGiftDate, save.currentDate) < 60) {
        const left = 60 - diffDaysISO(save.lastParentMotoGiftDate, save.currentDate);
        return {
          senderName: parentSender,
          replyText: `Dopiero co sfinansowaliśmy Ci jednoślad! Kolejny zakup najwcześniej za ${left} dni.`,
        };
      }
      if (age < 13 && moto.category !== 'escooter') {
        return {
          senderName: parentSender,
          replyText: 'Jesteś jeszcze za młody na motorower albo motocykl — na ten moment wchodzi w grę co najwyżej hulajnoga.',
        };
      }
      if (preset.id === 'p_moto_half') {
        const half = Math.max(200, Math.round(motoPrice / 2));
        if (effectiveMax <= 0 || half > effectiveMax) {
          return {
            senderName: parentSender,
            replyText: `Nawet połowa za ${motoLabel} (${formatPLN(half)}) jest teraz ponad nasze możliwości.`,
          };
        }
        return {
          senderName: parentSender,
          replyText: `Świetnie, że zbierasz sam! Dorzucimy ${formatPLN(half)} na ${motoLabel} bez oddawania.`,
          offer: {
            type: 'gift',
            amount: half,
            reason: `Dopłata 50% do ${motoLabel}`,
            dueDays: 0,
          },
        };
      }
      if (save.trust < 40) {
        return {
          senderName: parentSender,
          replyText: `Nie damy zgody ani pieniędzy na jednoślad przy zaufaniu ${save.trust}/100. Musimy wiedzieć, że będziesz jeździć odpowiedzialnie.`,
        };
      }
      if (effectiveMax <= 0 || motoPrice > effectiveMax) {
        return {
          senderName: parentSender,
          replyText: `${motoLabel} za ${formatPLN(motoPrice)} jest za drogi jak na nasz budżet (limit ok. ${formatPLN(effectiveMax)}). Wybierz skromniejszy skuter albo hulajnogę.`,
        };
      }
      return {
        senderName: parentSender,
        replyText: `Zgoda — pod warunkiem, że zawsze zakładasz kask i jeździsz z głową! Kupujemy ${motoLabel} za ${formatPLN(motoPrice)}. Kliknij Odbierz poniżej.`,
        offer: {
          type: 'moto_gift',
          amount: motoPrice,
          reason: `Prezent od rodziców: ${motoLabel}`,
          dueDays: 0,
          motoModelId: moto.id,
          motoLabel,
        },
      };
    }

    // 4d. Driver's license permissions (AM / A1 / A2 / B), courses & safety gear
    if (preset.category === 'license') {
      if (preset.id === 'p_lic_helmet' || preset.id === 'p_lic_insurance') {
        const amt = preset.id === 'p_lic_helmet' ? 400 : 300;
        const reason =
          preset.id === 'p_lic_helmet'
            ? 'Kask i ochraniacze na skuter/motocykl'
            : 'Pierwsze OC na motorower/skuter';
        if (wealth.id === 'zaden' || save.trust < 30) {
          return {
            senderName: parentSender,
            replyText:
              wealth.id === 'zaden'
                ? 'Sami ledwo spinamy rachunki — musisz odłożyć te pieniądze z własnej pracy.'
                : 'Popraw zaufanie i oceny, to wtedy dołożymy się do wyposażenia i OC.',
          };
        }
        return {
          senderName: parentSender,
          replyText:
            preset.id === 'p_lic_helmet'
              ? `Bezpieczeństwo to podstawa! Przekazujemy ${formatPLN(amt)} na dobry kask i rękawice.`
              : `Jasne, ważne żeby wszystko było legalnie ubezpieczone. Dorzucamy ${formatPLN(amt)} na OC.`,
          offer: {
            type: 'gift',
            amount: amt,
            reason,
            dueDays: 0,
          },
        };
      }

      const category: 'AM' | 'A1' | 'A2' | 'B' = preset.id.includes('_am_')
        ? 'AM'
        : preset.id.includes('_a1_')
          ? 'A1'
          : preset.id.includes('_a2_')
            ? 'A2'
            : 'B';
      const minAgeMap: Record<'AM' | 'A1' | 'A2' | 'B', number> = {
        AM: 14,
        A1: 16,
        A2: 18,
        B: 18,
      };
      const fundAmount =
        preset.id === 'p_lic_am_fund'
          ? 350
          : preset.id === 'p_lic_a1_fund'
            ? 500
            : preset.id === 'p_lic_b_fund'
              ? 1500
              : 0;
      const minTrust = category === 'AM' || category === 'A1' ? 40 : 35;

      if (inPrison) {
        return {
          senderName: parentSender,
          replyText: 'Dopóki masz problemy z prawem, nie podpiszemy zgody ani nie zapłacimy za kurs.',
        };
      }
      if (age < minAgeMap[category] - 1) {
        return {
          senderName: parentSender,
          replyText: `Na kat. ${category} trzeba mieć minimum ${minAgeMap[category]} lat (teraz masz ${age}). Poczekaj jeszcze trochę i wrócimy do tematu!`,
        };
      }
      if (save.trust < minTrust) {
        return {
          senderName: parentSender,
          replyText: `Żebyśmy się zgodzili na kat. ${category}, musimy widzieć większą odpowiedzialność (min. ${minTrust} pkt zaufania, masz ${save.trust}).`,
        };
      }
      if (fundAmount > 0 && wealth.id === 'zaden') {
        return {
          senderName: parentSender,
          replyText: `Zgodę na kat. ${category} jak najbardziej dajemy, ale niestety nie mamy ${formatPLN(fundAmount)} na opłacenie egzaminu.`,
          offer: {
            type: 'license_permission',
            amount: 0,
            reason: `Zgoda rodziców na prawo jazdy kat. ${category}`,
            dueDays: 0,
            licenseCategory: category,
          },
        };
      }
      if (fundAmount > 0 && wealth.id === 'niski' && fundAmount >= 1000) {
        const partial = 500;
        return {
          senderName: parentSender,
          replyText: `Wspieramy Cię w zrobieniu kat. ${category}! Nie damy rady opłacić całości, ale dołożymy ${formatPLN(partial)} do kursu.`,
          offer: {
            type: 'license_permission',
            amount: partial,
            reason: `Zgoda + dopłata do prawa jazdy kat. ${category}`,
            dueDays: 0,
            licenseCategory: category,
          },
        };
      }
      return {
        senderName: parentSender,
        replyText:
          fundAmount > 0
            ? `Jasne, podpisujemy zgodę na kat. ${category} i dokładamy ${formatPLN(fundAmount)} na kurs i egzamin w MORD! Kliknij poniżej, żeby zatwierdzić.`
            : `Mamy do Ciebie zaufanie — zgadzamy się na prawo jazdy kat. ${category}! Tylko pamiętaj o kasku i rozsądnej jeździe.`,
        offer: {
          type: 'license_permission',
          amount: fundAmount,
          reason:
            fundAmount > 0
              ? `Zgoda i finansowanie prawa jazdy kat. ${category}`
              : `Zgoda rodziców na prawo jazdy kat. ${category}`,
          dueDays: 0,
          licenseCategory: category,
        },
      };
    }

    // 5. Asking how parents are doing
    if (preset.category === 'how_are_you') {
      const canGainTrust =
        !save.lastParentCheckinTrustDate ||
        diffDaysISO(save.lastParentCheckinTrustDate, save.currentDate) >= 3;
      const trustBoost = canGainTrust ? 2 : 0;

      const replyByWealth: Record<string, string> = {
        zaden: 'Dzięki, że pytasz. Jest ciężko z opłatami, ale trzymamy się razem i jakoś ciągniemy do pierwszego.',
        niski: 'U nas spokojnie, choć rachunki rosną. W pracy dużo zmian, ale dajemy radę i cieszymy się, że piszesz.',
        sredni: 'Wszystko w porządku! Praca leci swoim rytmem, w domu spokój — wpadnij kiedyś na obiad.',
        wysoki: 'Świetnie! Ostatnio trochę odpoczęliśmy, w firmie wszystko spina się wzorowo. Dbaj o siebie!',
        bardzo_wysoki: 'U nas bardzo dobrze, właśnie zamykamy udany kwartał i planujemy wyjazd. Miło, że pamiętasz o nas.',
        milionerzy: 'Znakomicie! Interesy idą świetnie, a my właśnie wróciliśmy z krótkiego wypoczynku. Czekamy na dobre wieści od Ciebie!',
      };

      const specificSuffix =
        preset.id === 'p_how_health'
          ? ' Zdrowie dopisuje, choć czasem przydałoby się więcej snu.'
          : preset.id === 'p_how_dinner'
            ? ' Wpadaj w weekend, zawsze mamy dla Ciebie ciepły talerz!'
            : preset.id === 'p_how_weekend'
              ? ' Planujemy trochę odpocząć i nadrobić domowe zaległości.'
              : '';

      return {
        senderName: parentSender,
        replyText: `${replyByWealth[wealth.id] ?? replyByWealth.sredni}${specificSuffix}${trustBoost > 0 ? ' (+2 zaufania)' : ''}`,
        trustDelta: trustBoost,
        nextStatePatch: canGainTrust ? { lastParentCheckinTrustDate: save.currentDate } : undefined,
      };
    }

    // 6. Asking if parents need money / offering help
    if (preset.category === 'need_money') {
      const proposedOfferAmt =
        preset.id === 'p_need_500' ? 500 : preset.id === 'p_need_2000' ? 2000 : preset.usesAmount ? cleanAmount : 500;
      const parentsNeedIt = wealth.id === 'zaden' || wealth.id === 'niski' || wealth.id === 'sredni';

      if (preset.usesAmount || preset.id === 'p_need_500' || preset.id === 'p_need_2000') {
        if (wealth.id === 'wysoki' || wealth.id === 'bardzo_wysoki' || wealth.id === 'milionerzy') {
          return {
            senderName: parentSender,
            replyText: `Wzruszyłeś nas, dziękujemy za ten gest! My mamy wystarczające zabezpieczenie — zatrzymaj te ${formatPLN(proposedOfferAmt)} na własny rozwój i inwestycje.`,
            trustDelta: 3,
          };
        }
        return {
          senderName: parentSender,
          replyText: `Naprawdę doceniamy Twoją pomoc! Przy obecnych rachunkach ${formatPLN(proposedOfferAmt)} bardzo nas teraz odciąży — jeśli chcesz, zatwierdź przelew poniżej.`,
          offer: {
            type: 'help_parents',
            amount: proposedOfferAmt,
            reason: `Wsparcie dla rodziców (${parentSender})`,
            dueDays: 0,
          },
        };
      }

      if (parentsNeedIt) {
        const suggestAmt = wealth.id === 'zaden' ? 1000 : wealth.id === 'niski' ? 600 : 400;
        return {
          senderName: parentSender,
          replyText:
            wealth.id === 'zaden' || wealth.id === 'niski'
              ? `Szczerze mówiąc rachunki dały nam w tym miesiącu w kość... Gdybyś mógł dorzucić choćby ${formatPLN(suggestAmt)}, bardzo byś nam pomógł.`
              : `Jakoś wiążemy koniec z końcem, choć miło, że pytasz! Gdybyś chciał kiedyś dorzucić ${formatPLN(suggestAmt)} na wspólne rachunki, na pewno się ucieszymy.`,
          offer: {
            type: 'help_parents',
            amount: suggestAmt,
            reason: `Pomoc z domowymi rachunkami (${parentSender})`,
            dueDays: 0,
          },
        };
      }

      return {
        senderName: parentSender,
        replyText:
          'Nie, kochanie — u nas pod kątem finansów jest wszystko pod pełną kontrolą. Bardzo doceniamy, że o tym pomyślałeś! (+2 zaufania)',
        trustDelta: 2,
      };
    }

    // 7. Daily conversations (school, job, saving, business, apology, thanks)
    let dailyReply = 'Trzymamy za Ciebie kciuki! Odzywaj się częściej i pamiętaj o rozsądnych decyzjach finansowych.';
    let dailyTrust = 0;

    if (preset.id === 'p_daily_school') {
      dailyReply =
        save.grades >= 4.2
          ? `Świetnie sobie radzisz — średnia ${save.grades.toFixed(2)} napawa nas dumą! Tak trzymaj.`
          : `Widzimy średnią (${save.grades.toFixed(2)}), warto jeszcze trochę przysiąść do nauki — wierzymy w Ciebie!`;
    } else if (preset.id === 'p_daily_work') {
      dailyReply = activeJob
        ? `Cieszy nas Twoje podejście w pracy (${activeJob.title}).${hasEtatJob ? ' Etat buduje też dobrą zdolność w mBanku!' : ''}`
        : 'Świetne nastawienie! Rozejrzyj się za pracą na etacie albo dorabiaj uczciwie, a budżet szybko ruszy.';
    } else if (preset.id === 'p_daily_saving') {
      const sav = save.savingsBalance || 0;
      dailyReply =
        sav >= 5000
          ? `Brawo, odłożone ${formatPLN(sav)} na oszczędnościach to już konkretna poduszka bezpieczeństwa!`
          : 'Odkładanie nawet małych kwot co tydzień daje ogromny spokój w przyszłości. Dobry kierunek!';
    } else if (preset.id === 'p_daily_business') {
      dailyReply =
        save.business?.status === 'active'
          ? `Widzimy, że „${save.business.companyName}” już działa — pilnuj kosztów ZUS i rozwijaj lokale na mapie!`
          : 'Własna firma mBiznes to super pomysł, tylko pamiętaj o podatkach, ZUS-ie i solidnym zapasie gotówki na start.';
    } else if (preset.id === 'p_daily_license') {
      dailyReply = save.hasDrivingLicense
        ? 'Masz już prawko kat. B — zawsze zapinaj pasy, nie wsiadaj po alkoholu i pilnuj obowiązkowego AC!'
        : 'Koniecznie zapisz się na egzamin na prawo jazdy — bez niego ani rusz po własne lub rodzinne auto.';
    } else if (preset.id === 'p_daily_stress') {
      dailyReply =
        'Zwolnij na chwilę, wyśpij się i nie podejmuj nerwowych ruchów finansowych. Z każdej sytuacji jest wyjście.';
    } else if (preset.id === 'p_daily_sorry') {
      dailyTrust = save.trust < 70 ? 2 : 0;
      dailyReply =
        'Doceniamy, że potrafisz przeprosić. Najważniejsze to pokazać to czynami i spokojną głową. (+2 zaufania)';
    } else if (preset.id === 'p_daily_thanks') {
      dailyTrust = save.trust < 80 ? 1 : 0;
      dailyReply = 'Zawsze możesz na nas liczyć, gdy działasz uczciwie i rozsądnie.';
    }

    return {
      senderName: parentSender,
      replyText: dailyReply,
      trustDelta: dailyTrust,
    };
  }

  // ---------------- OLX SELLER (DETERMINISTIC NEGOTIATION WITHOUT AI) ----------------
  if (contactRole === 'olx_seller' && listing) {
    if (preset.id === 'olx_available') {
      return {
        senderName: contactName,
        replyText: `Tak, ${listing.config.brand} ${listing.config.modelName} (${listing.year}, ${listing.mileageKm.toLocaleString('pl-PL')} km) jest nadal aktualne. Deklarowany stan: ${listing.condition}, historia: ${listing.accidentHistory || 'brak uwag'}. Zapraszam w zakładce OLX!`,
      };
    }
    if (preset.id === 'olx_service') {
      return {
        senderName: contactName,
        replyText: `${listing.description} Ostatnie przeglądy na bieżąco, dokumenty i historia z ${listing.city} do wglądu na miejscu.`,
      };
    }
    if (preset.id === 'olx_payment_method') {
      const m = listing.sellerPaymentMethod;
      const label =
        m === 'cash_only'
          ? 'wyłącznie gotówkę przy odbiorze (wypłać w bankomacie)'
          : m === 'card'
            ? 'płatność kartą mBank albo przelewem'
            : 'bezpieczny przelew 100% w mBanku';
      return {
        senderName: contactName,
        replyText: `Dla tego ogłoszenia preferuję ${label}. Cena obecnie: ${formatPLN(listing.currentPrice)}.`,
      };
    }

    // Price negotiations
    const minAcc = listing.minAcceptablePrice;
    const isVinIssue = Boolean(listing.vinChecked && listing.vinReport && listing.vinReport.mileageDiscrepancyKm > 0);
    const isMechIssue = Boolean(listing.mechanicInspected && listing.mechanicReport && listing.mechanicReport.estimatedRepairCost > 0);

    let targetOffer = Math.round((listing.currentPrice * 0.9) / 100) * 100;
    if (preset.id === 'olx_vin_check' && isVinIssue) {
      targetOffer = Math.round((listing.currentPrice * 0.84) / 100) * 100;
    } else if (preset.id === 'olx_haggle_mechanic') {
      targetOffer =
        isMechIssue && listing.mechanicReport
          ? listing.mechanicReport.recommendedOfferPrice
          : Math.round((listing.currentPrice * 0.85) / 100) * 100;
    }

    const effectiveMin = isVinIssue || isMechIssue ? Math.round(minAcc * 0.94) : minAcc;

    if (listing.currentPrice <= effectiveMin + 150) {
      return {
        senderName: contactName,
        replyText: `Cena ${formatPLN(listing.currentPrice)} jest już maksymalnie obniżona i ostateczna. Niżej naprawdę nie zejdę.`,
      };
    }

    if (targetOffer >= effectiveMin) {
      return {
        senderName: contactName,
        replyText: `Dobrze, przekonałeś mnie — opuszczam cenę w ogłoszeniu OLX do ${formatPLN(targetOffer)}. Możesz klikać zakup w aplikacji OLX!`,
        negotiatedPrice: targetOffer,
      };
    }

    const counter = Math.max(effectiveMin, Math.round((listing.currentPrice * 0.93) / 100) * 100);
    if (counter < listing.currentPrice) {
      return {
        senderName: contactName,
        replyText: `${formatPLN(targetOffer)} to za mało, ale mogę zejść od ręki do ${formatPLN(counter)}. Zaktualizowałem już cenę na OLX.`,
        negotiatedPrice: counter,
      };
    }

    return {
      senderName: contactName,
      replyText: `Niestety na ten moment nie zejdę poniżej ${formatPLN(listing.currentPrice)}.`,
    };
  }

  // ---------------- BANK ADVISOR ----------------
  if (contactRole === 'bank_advisor') {
    const cap = getLoanCreditCapacity(save);
    if (preset.id === 'bank_capacity') {
      return {
        senderName: contactName,
        replyText: `Twój obecny wolny limit kredytowy w mBanku to ${formatPLN(cap.remainingCapacity)} (łączna zdolność ${formatPLN(cap.maxTotalCreditCapacity)}). ${cap.growthHint}`,
      };
    }
    if (preset.id === 'bank_bik') {
      return {
        senderName: contactName,
        replyText: `Masz obecnie ${save.creditScore} pkt BIK. Najszybciej podniesiesz go terminowo spłacając raty, utrzymując umowę o pracę na etacie oraz unikając windykacji.`,
      };
    }
    if (preset.id === 'bank_car_loan') {
      return {
        senderName: contactName,
        replyText:
          age < 18
            ? 'Finansowanie pojazdu jest dostępne dopiero od 18 roku życia.'
            : `Do kredytu salonowego wymagana jest wpłata własna 20%, odpowiedni BIK oraz dostępna zdolność (obecnie ${formatPLN(cap.remainingCapacity)}).`,
      };
    }
    return {
      senderName: contactName,
      replyText:
        'Aby założyć firmę, otwórz aplikację mBank -> „Stwórz mBiznes”, złóż wniosek, a potem podejdź do placówki mBank na mapie podpisać 7 dokumentów.',
    };
  }

  // ---------------- SALON AUT PREMIUM ----------------
  if (contactRole === 'dealer') {
    if (preset.id === 'dealer_stock') {
      return {
        senderName: contactName,
        replyText: `Mamy obecnie ${SHOWROOM_MODELS.length} modeli z 11 marek (m.in. Toyota, Renault, VW, BMW, Audi, Mercedes, Porsche, Ferrari). Pełny katalog sprawdzisz w przeglądarce lub salonie na mapie.`,
      };
    }
    if (preset.id === 'dealer_finance') {
      return {
        senderName: contactName,
        replyText:
          'Standardowe raty salonowe wymagają 20% wpłaty własnej gotówką/z konta oraz odpowiedniej zdolności kredytowej i scoringu BIK w mBanku.',
      };
    }
    return {
      senderName: contactName,
      replyText:
        'Zapraszamy! W zakładce „Na żywo” podjedź lub podejdź pod salon samochodowy, gdzie obejrzysz wszystkie modele, zdjęcia i warunki finansowania.',
    };
  }

  // ---------------- 112 / RANDOM NUMBER ----------------
  if (contactRole === 'emergency_112') {
    if (preset.id === 'e112_voluntary_surrender') {
      return {
        senderName: contactName,
        replyText:
          'Operator 112: Zgłoszenie dobrowolnego stawiennictwa zostało przyjęte. Patrol odebrał wyjaśnienia bez użycia siły, list gończy został zdjęty, a do akt w mSĄD dopisano okoliczność łagodzącą (+35% do ugody).',
      };
    }
    if (preset.id === 'e112_report_robbery') {
      return {
        senderName: contactName,
        replyText:
          'Operator 112: Przyjęliśmy zgłoszenie nocnego napadu rabunkowego. Patrol kryminalny rozpoczął poszukiwania sprawców i zabezpiecza monitoring — śledź komunikaty w aplikacji Newsy.',
      };
    }
    return {
      senderName: contactName,
      replyText: 'Numer alarmowy 112: Zgłoszenie odnotowane jako omyłkowe połączenie. Prosimy blokować ekran w kieszeni.',
    };
  }

  if (contactRole === 'random_number') {
    return {
      senderName: contactName,
      replyText:
        preset.id === 'rand_wrong'
          ? 'Nie ma sprawy, każdemu się zdarza pomyłka. Miłego dnia!'
          : 'Halo, chyba ma Pan zły numer — nikogo takiego tu nie ma. Pozdrawiam.',
    };
  }

  return {
    senderName: contactName,
    replyText: 'Odebrano wiadomość.',
  };
}
