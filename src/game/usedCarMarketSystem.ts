import {
  calculateModelConfiguration,
  calculateMonthlyAcPremium,
  getBrandCatalog,
  getDefaultDraftForModel,
  sanitizeDraftForModel,
  SHOWROOM_MODELS,
  type CarConfiguration,
  type CarModelSpec,
  type CarWheelSizeInch,
  type OwnedCar,
} from './cars';
import type { VehicleConditionGrade } from './usedCars';
import { ensureCarKeyProfile } from './carKeys';
import {
  addDaysISO,
  addMonthsISO,
  calculateMonthlyInstallment,
  formatPLN,
  getExactAge,
} from './catalog';
import { applyHappinessDelta } from './happiness';
import { getPropertyById } from './realEstate';
import type {
  BankLoan,
  BankTransaction,
  LifeEventItem,
  LiveVehiclePosition,
  SaveGame,
} from './types';

export type AutoLotId =
  | 'komis_centrum'
  | 'komis_przemyslowa'
  | 'komis_amber'
  | 'big_car_parking';

export interface AutoLotCarSlot {
  slotIndex: number;
  x: number;
  y: number;
  angle: number;
}

export interface AutoLotSpec {
  id: AutoLotId;
  name: string;
  shortName: string;
  districtLabel: string;
  subtitle: string;
  isPublicParkingLot: boolean;
  hasFinancingWebsite: boolean;
  websiteDomain: string;
  ownerName: string;
  rect: { x: number; y: number; w: number; h: number };
  officeRect: { x: number; y: number; w: number; h: number };
  walkPoint: { x: number; y: number };
  curbPoint: { x: number; y: number };
  customerParkSpot: LiveVehiclePosition;
  accentHex: string;
  carSlots: AutoLotCarSlot[];
}

const MC_DX = 9500;
const MC_DY = 9000;
const sRect = (x: number, y: number, w: number, h: number) => ({
  x: MC_DX + x,
  y: MC_DY + y,
  w,
  h,
});
const sPt = (x: number, y: number) => ({ x: MC_DX + x, y: MC_DY + y });

function buildKomisSlots(originX: number, originY: number): AutoLotCarSlot[] {
  // 2 clean rows of used display cars + plenty of walking aisle between rows and kiosk
  const slots: AutoLotCarSlot[] = [];
  for (let i = 0; i < 5; i += 1) {
    slots.push({
      slotIndex: slots.length,
      x: MC_DX + originX + 58 + i * 74,
      y: MC_DY + originY + 84,
      angle: Math.PI / 2,
    });
  }
  for (let i = 0; i < 4; i += 1) {
    slots.push({
      slotIndex: slots.length,
      x: MC_DX + originX + 78 + i * 82,
      y: MC_DY + originY + 236,
      angle: -Math.PI / 2,
    });
  }
  return slots;
}

function buildBigParkingSlots(originX: number, originY: number): AutoLotCarSlot[] {
  // 20 slots arranged across 2 broad rows with a central drive/walkway corridor
  const slots: AutoLotCarSlot[] = [];
  for (let i = 0; i < 10; i += 1) {
    slots.push({
      slotIndex: slots.length,
      x: MC_DX + originX + 95 + i * 96,
      y: MC_DY + originY + 115,
      angle: Math.PI / 2,
    });
  }
  for (let i = 0; i < 10; i += 1) {
    slots.push({
      slotIndex: slots.length,
      x: MC_DX + originX + 95 + i * 96,
      y: MC_DY + originY + 345,
      angle: -Math.PI / 2,
    });
  }
  return slots;
}

export const AUTO_LOTS: AutoLotSpec[] = [
  {
    id: 'komis_centrum',
    name: 'Auto Komis „Giełda Parkowa”',
    shortName: 'Komis Centrum',
    districtLabel: 'Śródmieście · ul. Parkowa',
    subtitle: 'Używane auta krajowe i poleasingowe · Gotówka i raty online 24h',
    isPublicParkingLot: false,
    hasFinancingWebsite: true,
    websiteDomain: 'komis-parkowa.pl',
    ownerName: 'Marek Kowalski',
    rect: sRect(1620, 1875, 520, 320),
    officeRect: sRect(2028, 1900, 96, 78),
    walkPoint: sPt(1975, 1930),
    curbPoint: sPt(1880, 1838),
    customerParkSpot: { x: MC_DX + 1656, y: MC_DY + 1852, angle: 0 },
    accentHex: '#0ea5e9',
    carSlots: buildKomisSlots(1620, 1875),
  },
  {
    id: 'komis_przemyslowa',
    name: 'Auto Komis „Moto-Pewniak”',
    shortName: 'Komis Przemysłowa',
    districtLabel: 'Strefa Przemysłowa · ul. Przemysłowa',
    subtitle: 'Sprawdzone auta osobowe i dostawcze · Sprzedaż za gotówkę i na raty',
    isPublicParkingLot: false,
    hasFinancingWebsite: true,
    websiteDomain: 'moto-pewniak.pl',
    ownerName: 'Tomasz Zieliński',
    rect: sRect(240, 2240, 520, 330),
    officeRect: sRect(648, 2470, 96, 78),
    walkPoint: sPt(596, 2505),
    curbPoint: sPt(500, 2602),
    customerParkSpot: { x: MC_DX + 320, y: MC_DY + 2592, angle: 0 },
    accentHex: '#f59e0b',
    carSlots: buildKomisSlots(240, 2240),
  },
  {
    id: 'komis_amber',
    name: 'Auto Komis „Amber Select”',
    shortName: 'Komis Nowe Miasto',
    districtLabel: 'Nowe Miasto Bursztynowe · Bulwar Amber',
    subtitle: 'Używane modele premium, SUV i hybrydy · Raty przez stronę bez wychodzenia',
    isPublicParkingLot: false,
    hasFinancingWebsite: true,
    websiteDomain: 'amber-select.pl',
    ownerName: 'Krzysztof Nowak',
    rect: sRect(22200, 1230, 520, 320),
    officeRect: sRect(22608, 1255, 96, 78),
    walkPoint: sPt(22555, 1295),
    curbPoint: sPt(22460, 1192),
    customerParkSpot: { x: MC_DX + 22245, y: MC_DY + 1202, angle: 0 },
    accentHex: '#10b981',
    carSlots: buildKomisSlots(22200, 1230),
  },
  {
    id: 'big_car_parking',
    name: 'Duży Parking Miejski „Aleja Moto Plac”',
    shortName: 'Duży Parking z Autami',
    districtLabel: 'Strefa Południowa · ul. Przemysłowa',
    subtitle: '20 zaparkowanych samochodów na placu · Oglądanie i wsiadanie do wnętrza za zgodą właściciela',
    isPublicParkingLot: true,
    hasFinancingWebsite: false,
    websiteDomain: 'aleja-motoplac.pl',
    ownerName: 'Pan Henryk (Ochrona Placu)',
    rect: sRect(1200, 2790, 1140, 460),
    officeRect: sRect(1218, 2808, 110, 74),
    walkPoint: sPt(1360, 2855),
    curbPoint: sPt(1770, 2755),
    customerParkSpot: { x: MC_DX + 1770, y: MC_DY + 3020, angle: 0 },
    accentHex: '#6366f1',
    carSlots: buildBigParkingSlots(1200, 2790),
  },
];

export type InteriorPermissionStatus = 'unasked' | 'granted' | 'denied';

export interface KomisLotVehicle {
  id: string;
  lotId: AutoLotId;
  slotIndex: number;
  x: number;
  y: number;
  angle: number;
  modelId: string;
  brand: string;
  modelName: string;
  config: CarConfiguration;
  year: number; // Always strictly older than 1 year (year <= currentYear - 2)
  monthsOld: number; // >= 14 months
  mileageKm: number; // Always strictly higher used mileage (>= 18 500 km)
  newReferencePricePln: number;
  cashPricePln: number;
  technicalCondition: VehicleConditionGrade;
  visualCondition: VehicleConditionGrade;
  fuelType: string;
  gearbox: string;
  vin: string;
  plateNumber: string;
  ownersCount: number;
  serviceNote: string;
  interiorSummary: string;
  dashboardCondition: string;
  scentNote: string;
  ownerName: string;
  ownerPhone: string;
  forSale: boolean;
  acceptsOnlineInstallments: boolean;
  permissionToSitStatus: InteriorPermissionStatus;
  ownerReplyText?: string;
  sold: boolean;
}

export interface UsedCarMarketState {
  lastRefreshDate: string;
  lots: Record<AutoLotId, KomisLotVehicle[]>;
}

const PRIVATE_OWNER_NAMES = [
  'Michał Wiśniewski',
  'Anna Wójcik',
  'Piotr Kamiński',
  'Karolina Lewandowska',
  'Łukasz Dąbrowski',
  'Magdalena Mazur',
  'Sebastian Kaczmarek',
  'Patryk Jankowski',
  'Natalia Piotrowska',
  'Dawid Grabowski',
  'Wojciech Pawłowski',
  'Alicja Michalska',
];

const KOMIS_SERVICE_NOTES = [
  'Książka serwisowa ASO, świeżo po wymianie oleju i filtrów.',
  'Udokumentowany przebieg CEPIK, dwa oryginalne kluczyki, opony całoroczne.',
  'Krajowy z polskiego salonu, bezwypadkowy lakier fabryczny, faktura VAT marża.',
  'Po dużym przeglądzie przy 90 tys. km — nowe tarcze i klocki hamulcowe.',
  'Auto zadbane mechanicznie, regularny serwis olejowy co 12 tys. km.',
];

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function clampNum(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function makeUid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function pushEvent(state: SaveGame, ev: Omit<LifeEventItem, 'id'>): SaveGame {
  return {
    ...state,
    events: [{ id: makeUid('ev'), ...ev }, ...(state.events || [])].slice(0, 120),
  };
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

function generateLotVehicle(
  lot: AutoLotSpec,
  slot: AutoLotCarSlot,
  currentYear: number,
  seedSalt: string,
  modelPool: CarModelSpec[]
): KomisLotVehicle {
  const seed = hashSeed(`${lot.id}:${slot.slotIndex}:${seedSalt}`);
  const model = modelPool[seed % modelPool.length];
  const catalog = getBrandCatalog(model.brand);
  const baseDraft = getDefaultDraftForModel(model);

  const safePaints = catalog.paints.filter((p) => !p.allowCustomHue);
  const pickedPaint = safePaints[(seed >>> 2) % safePaints.length] ?? catalog.paints[0];
  const wheelSizes: CarWheelSizeInch[] =
    model.allowedWheelSizes.length > 0 ? model.allowedWheelSizes : [18];
  const pickedWheelSize = wheelSizes[(seed >>> 6) % wheelSizes.length];
  const pickedPattern =
    model.allowedWheelPatterns.length > 0
      ? model.allowedWheelPatterns[(seed >>> 8) % model.allowedWheelPatterns.length]
      : baseDraft.wheelPatternId;
  const pickedFinish =
    model.allowedWheelFinishes.length > 0
      ? model.allowedWheelFinishes[(seed >>> 10) % model.allowedWheelFinishes.length]
      : baseDraft.wheelFinishId;
  const pickedUpholstery =
    model.allowedUpholsteryIds.length > 0
      ? model.allowedUpholsteryIds[(seed >>> 12) % model.allowedUpholsteryIds.length]
      : baseDraft.upholsteryId;

  const draft = sanitizeDraftForModel(model, {
    ...baseDraft,
    paintId: pickedPaint.id,
    wheelSizeInch: pickedWheelSize,
    wheelPatternId: pickedPattern,
    wheelFinishId: pickedFinish,
    upholsteryId: pickedUpholstery,
    extraIds:
      model.allowedExtraIds.length > 0
        ? [model.allowedExtraIds[(seed >>> 14) % model.allowedExtraIds.length]]
        : [],
    safetyPackageIds: [],
  });

  const calc = calculateModelConfiguration(model, draft);

  // Enforce strictly > 1 year old (min 2 calendar years older -> >= 14 months)
  const ageYears = 2 + ((seed >>> 5) % 8); // 2..9 years old
  const year = Math.max(2014, currentYear - ageYears);
  const monthsOld = ageYears * 12 + 2 + ((seed >>> 3) % 9); // >= 26 months old, strictly > 12 months

  // Enforce realistic high used mileage (>= 18 500 km, up to ~235 000 km)
  const annualKm = 13500 + ((seed >>> 7) % 14500);
  const rawMileage = Math.round((ageYears * annualKm + ((seed >>> 9) % 14000)) / 100) * 100;
  const mileageKm = clampNum(Math.max(18500, rawMileage), 18500, 238000);

  // Depreciated price by age + mileage
  const ageDep = Math.pow(0.89, ageYears);
  const kmDep = Math.max(0.55, 1 - mileageKm / 480000);
  const rawPrice = Math.round((calc.totalPrice * ageDep * kmDep) / 100) * 100;
  const cashPricePln = Math.max(19900, rawPrice);

  const techGrade: VehicleConditionGrade =
    mileageKm < 65000 ? 'Bardzo dobry' : mileageKm < 145000 ? 'Dobry' : 'Przeciętny';
  const visGrade: VehicleConditionGrade =
    ageYears <= 4 ? 'Bardzo dobry' : 'Dobry';

  const ownerName = lot.isPublicParkingLot
    ? PRIVATE_OWNER_NAMES[(seed >>> 3) % PRIVATE_OWNER_NAMES.length]
    : lot.ownerName;

  const isForSale = !lot.isPublicParkingLot || seed % 3 !== 0; // On big parking, ~2/3 owners open to talk/sale, 1/3 just parked privately

  const platePrefix = ['WZ', 'KR', 'GD', 'PO', 'DW', 'WW', 'SK', 'LU'][seed % 8];
  const plateNum = String(10000 + ((seed >>> 4) % 89999)).slice(0, 5);
  const vinSuffix = String(100000 + ((seed >>> 2) % 899999));

  return {
    id: `lotveh_${lot.id}_${slot.slotIndex}_${seed % 99999}`,
    lotId: lot.id,
    slotIndex: slot.slotIndex,
    x: slot.x,
    y: slot.y,
    angle: slot.angle,
    modelId: model.id,
    brand: model.brand,
    modelName: model.model,
    config: calc.config,
    year,
    monthsOld,
    mileageKm,
    newReferencePricePln: calc.totalPrice,
    cashPricePln,
    technicalCondition: techGrade,
    visualCondition: visGrade,
    fuelType: model.fuelType || model.powertrain,
    gearbox: model.gearbox || 'Automatyczna',
    vin: `WAU${model.brand.slice(0, 2).toUpperCase()}${year}${vinSuffix}`,
    plateNumber: `${platePrefix} ${plateNum}`,
    ownersCount: ageYears <= 3 ? 1 : 1 + (seed % 2),
    serviceNote: KOMIS_SERVICE_NOTES[seed % KOMIS_SERVICE_NOTES.length],
    interiorSummary: `${calc.config.interiorName} · ${mileageKm < 90000 ? 'tapicerka bez przetarć' : 'widoczne delikatne ślady codziennej jazdy'}`,
    dashboardCondition: `Licznik ${mileageKm.toLocaleString('pl-PL')} km · brak błędów na desce rozdzielczej`,
    scentNote: ageYears <= 4 ? 'Zadbane, zapach neutralny (auto po detailingu)' : 'Naturalne zużycie wnętrza adekwatne do wieku',
    ownerName,
    ownerPhone: `+48 5${(seed % 8) + 1}${String(1000000 + (seed % 8999999)).slice(0, 7)}`,
    forSale: isForSale,
    acceptsOnlineInstallments: !lot.isPublicParkingLot,
    permissionToSitStatus: 'unasked',
    sold: false,
  };
}

export function generateUsedCarMarketForDate(
  currentDate: string,
  salt = 'init'
): UsedCarMarketState {
  const currentYear = Number(currentDate.slice(0, 4)) || 2026;
  const passengerOrMixed = SHOWROOM_MODELS.filter((m) => !m.isDeliveryVan);
  const fullPool = SHOWROOM_MODELS;

  const lots = {} as Record<AutoLotId, KomisLotVehicle[]>;
  for (const lot of AUTO_LOTS) {
    const pool =
      lot.id === 'komis_przemyslowa'
        ? fullPool
        : lot.id === 'komis_amber'
          ? fullPool.filter((m) => m.basePrice >= 135000)
          : passengerOrMixed;
    const activePool = pool.length > 0 ? pool : SHOWROOM_MODELS;
    lots[lot.id] = lot.carSlots.map((slot) =>
      generateLotVehicle(lot, slot, currentYear, `${currentDate.slice(0, 7)}_${salt}`, activePool)
    );
  }

  return {
    lastRefreshDate: currentDate,
    lots,
  };
}

export function ensureUsedCarMarketState(state: SaveGame): UsedCarMarketState {
  if (
    state.usedCarMarket &&
    state.usedCarMarket.lots &&
    AUTO_LOTS.every((l) => Array.isArray(state.usedCarMarket!.lots[l.id]))
  ) {
    return state.usedCarMarket;
  }
  return generateUsedCarMarketForDate(state.currentDate || '2026-09-01');
}

export function refreshUsedCarMarket(state: SaveGame): { nextState: SaveGame; message: string } {
  const market = generateUsedCarMarketForDate(
    state.currentDate,
    `${Date.now().toString(36)}`
  );
  return {
    nextState: {
      ...state,
      usedCarMarket: market,
    },
    message: 'Zaktualizowano ofertę samochodów używanych we wszystkich 3 komisach oraz na dużym parkingu.',
  };
}

/**
 * Player asks the vehicle owner / dealer for permission to enter and sit inside the vehicle.
 */
export function askOwnerPermissionToSitInside(
  state: SaveGame,
  lotId: AutoLotId,
  vehicleId: string
): {
  nextState: SaveGame;
  allowed: boolean;
  reply: string;
} {
  const market = ensureUsedCarMarketState(state);
  const lot = AUTO_LOTS.find((l) => l.id === lotId);
  const cars = market.lots[lotId] || [];
  const target = cars.find((c) => c.id === vehicleId);
  if (!lot || !target || target.sold) {
    return {
      nextState: state,
      allowed: false,
      reply: 'Ten pojazd nie jest już dostępny na placu.',
    };
  }

  if (target.permissionToSitStatus === 'granted') {
    return {
      nextState: { ...state, usedCarMarket: market },
      allowed: true,
      reply: target.ownerReplyText || `${target.ownerName}: „Otwarte, śmiało — proszę usiąść w środku i obejrzeć kokpit.”`,
    };
  }

  if ((state.intoxicationLevel || 0) >= 30) {
    const reply = `${target.ownerName}: „Przepraszam, ale czuć alkohol — w takim stanie nie wpuszczę Pana/Pani do wnętrza samochodu.”`;
    const nextLots = {
      ...market.lots,
      [lotId]: cars.map((c) =>
        c.id === vehicleId ? { ...c, permissionToSitStatus: 'denied' as const, ownerReplyText: reply } : c
      ),
    };
    return {
      nextState: { ...state, usedCarMarket: { ...market, lots: nextLots } },
      allowed: false,
      reply,
    };
  }

  // At komisy, dealer grants entry (~95% unless vehicle super-rare).
  // At big public parking, private owners say yes ~75% of the time and decline ~25% of the time.
  const h = hashSeed(`${target.id}:${state.currentDate}:${lotId}`);
  const deniedPrivate = lot.isPublicParkingLot && h % 4 === 0;

  if (deniedPrivate) {
    const reply = `${target.ownerName}: „Wybacz, mam w środku prywatne rzeczy i zaraz odjeżdżam — możesz obejrzeć z zewnątrz, ale bez wsiadania.”`;
    const nextLots = {
      ...market.lots,
      [lotId]: cars.map((c) =>
        c.id === vehicleId ? { ...c, permissionToSitStatus: 'denied' as const, ownerReplyText: reply } : c
      ),
    };
    return {
      nextState: { ...state, usedCarMarket: { ...market, lots: nextLots } },
      allowed: false,
      reply,
    };
  }

  const reply = lot.isPublicParkingLot
    ? `${target.ownerName}: „Jasne, otwieram z pilota — proszę śmiało wsiąść do środka i zobaczyć wnętrze oraz przebieg na zegarach!”`
    : `${target.ownerName}: „Proszę bardzo, kluczyk w stacyjce — można usiąść za kierownicą, sprawdzić fotele i ekran multimedialny.”`;

  const nextLots = {
    ...market.lots,
    [lotId]: cars.map((c) =>
      c.id === vehicleId ? { ...c, permissionToSitStatus: 'granted' as const, ownerReplyText: reply } : c
    ),
  };

  return {
    nextState: { ...state, usedCarMarket: { ...market, lots: nextLots } },
    allowed: true,
    reply,
  };
}

function buildOwnedUsedKomisCar(
  vehicle: KomisLotVehicle,
  state: SaveGame,
  financingType: 'cash' | 'credit',
  paymentMethod: 'cash' | 'bank',
  linkedLoanId?: string
): OwnedCar {
  const acPrem = calculateMonthlyAcPremium(
    vehicle.cashPricePln,
    vehicle.year,
    vehicle.config.package === 'performance' || vehicle.config.package === 'sport'
  );

  const car: OwnedCar = {
    id: makeUid('car'),
    config: {
      ...vehicle.config,
      baseStockHp: vehicle.config.baseStockHp ?? vehicle.config.hp,
    },
    year: vehicle.year,
    mileageKm: vehicle.mileageKm,
    purchasePrice: vehicle.cashPricePln,
    currentValue: Math.round(vehicle.cashPricePln * 0.96),
    monthlyUpkeep: Math.round(Math.max(180, vehicle.cashPricePln * 0.0045)),
    acquiredDate: state.currentDate,
    source: 'komis',
    scenery: 'garage',
    plateNumber: vehicle.plateNumber,
    purchasedPaymentMethod: paymentMethod,
    fuelType: vehicle.config.fuelType,
    gearbox: vehicle.gearbox,
    technicalCondition: vehicle.technicalCondition,
    visualCondition: vehicle.visualCondition,
    ownersCount: vehicle.ownersCount + 1,
    accidentHistory: 'Bezwypadkowy',
    origin: 'Polska (salon PL)',
    vin: vehicle.vin,
    fuelPct: 55,
    techPct: vehicle.mileageKm < 80000 ? 94 : vehicle.mileageKm < 150000 ? 87 : 80,
    cleanlinessPct: 92,
    isStolenUnregistered: false,
    acPolicyActive: true,
    acPaidUntilDate: addMonthsISO(state.currentDate, 1),
    acMonthlyPremium: acPrem,
    acAutoRenew: true,
    acTier: 'standard',
    financingType,
    linkedLoanId,
    displacementCc: vehicle.config.displacementCc,
    isDeliveryVan: vehicle.config.isDeliveryVan,
    isPassengerVariant: vehicle.config.isPassengerVariant,
    cargoVariant: vehicle.config.cargoVariant,
    cargoLengthM: vehicle.config.cargoLengthM,
    cargoWidthM: vehicle.config.cargoWidthM,
    cargoHeightM: vehicle.config.cargoHeightM,
    cargoVolumeM3: vehicle.config.cargoVolumeM3,
    cargoSpecsApproximate: vehicle.config.cargoSpecsApproximate,
    cargoCatalogVolumeNote: vehicle.config.cargoCatalogVolumeNote,
    gvwKg: vehicle.config.gvwKg,
    payloadKg: vehicle.config.payloadKg,
  };

  return ensureCarKeyProfile(car, { provenanceOverride: 'owner', randomRoll: true });
}

/**
 * Direct purchase at a komis (or willing private lot owner) via physical CASH or BANK transfer.
 */
export function buyKomisVehicleCash(
  state: SaveGame,
  lotId: AutoLotId,
  vehicleId: string,
  method: 'cash' | 'bank',
  parkPos?: LiveVehiclePosition
): { nextState: SaveGame; error?: string; message?: string; carId?: string } {
  const age = getExactAge(state.birthDate, state.currentDate).years;
  if (age < 18) {
    return {
      nextState: state,
      error: 'Zakup i rejestracja pojazdu w komisie wymaga ukończenia 18 lat.',
    };
  }

  const lot = AUTO_LOTS.find((l) => l.id === lotId);
  const market = ensureUsedCarMarketState(state);
  const lotCars = market.lots[lotId] || [];
  const vehicle = lotCars.find((v) => v.id === vehicleId);
  if (!lot || !vehicle || vehicle.sold) {
    return { nextState: state, error: 'Ten samochód został już sprzedany.' };
  }
  if (!vehicle.forSale) {
    return {
      nextState: state,
      error: `Właściciel (${vehicle.ownerName}) tylko zaparkował ten samochód na placu i nie wystawił go na sprzedaż.`,
    };
  }

  const garageCheck = checkGarageSpace(state);
  if (!garageCheck.ok) {
    return { nextState: state, error: garageCheck.error };
  }

  const price = vehicle.cashPricePln;
  const curBank = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
  const curCash = round2(state.cashBalance || 0);

  let next = state;
  if (method === 'cash') {
    if (curCash < price) {
      return {
        nextState: state,
        error: `Brak wystarczającej gotówki w portfelu (potrzeba ${formatPLN(price)}, masz ${formatPLN(curCash)}).`,
      };
    }
    next = { ...next, cashBalance: round2(curCash - price) };
  } else {
    if (
      typeof state.bankAccountBlockedUntilDate === 'string' &&
      state.bankAccountBlockedUntilDate > state.currentDate
    ) {
      return {
        nextState: state,
        error: `Konto mBank jest zablokowane do ${state.bankAccountBlockedUntilDate}. Zapłać gotówką albo odblokuj rachunek.`,
      };
    }
    if (curBank < price) {
      return {
        nextState: state,
        error: `Brak wystarczających środków na koncie mBank (potrzeba ${formatPLN(price)}, masz ${formatPLN(curBank)}).`,
      };
    }
    next = debitBank(
      next,
      `Zakup auta używanego (${lot.shortName}): ${vehicle.brand} ${vehicle.modelName}`,
      lot.name,
      price
    );
  }

  const ownedCar = buildOwnedUsedKomisCar(vehicle, next, 'cash', method);

  const nextLots = {
    ...market.lots,
    [lotId]: lotCars.map((v) => (v.id === vehicleId ? { ...v, sold: true } : v)),
  };

  next = {
    ...next,
    usedCarMarket: { ...market, lots: nextLots },
    ownedCars: [ownedCar, ...(next.ownedCars || [])],
    selectedCarId: ownedCar.id,
    parkedVehiclePos: parkPos ?? { x: vehicle.x, y: vehicle.y, angle: vehicle.angle },
    stress: Math.max(0, (next.stress || 0) - 10),
  };

  next = applyHappinessDelta(
    next,
    14,
    `Zakup auta używanego: ${vehicle.brand} ${vehicle.modelName} (${vehicle.year})`,
    { notify: true, markActive: true }
  );

  next = pushEvent(next, {
    date: next.currentDate,
    title: `Kupiono w komisie: ${vehicle.brand} ${vehicle.modelName} (${vehicle.year})`,
    description: `Zakup używanego pojazdu (${vehicle.mileageKm.toLocaleString('pl-PL')} km, ${method === 'cash' ? 'gotówka' : 'przelew'}) w ${lot.name} za ${formatPLN(price)}.`,
    tone: 'positive',
    amount: -price,
  });

  return {
    nextState: next,
    carId: ownedCar.id,
    message: `Kupiono ${vehicle.brand} ${vehicle.modelName} (${vehicle.year}, ${vehicle.mileageKm.toLocaleString('pl-PL')} km) za ${formatPLN(price)} (${method === 'cash' ? 'gotówka' : 'przelew'})!`,
  };
}

/**
 * Online installment purchase through the komis website ("raty przez stronę").
 */
export function submitKomisOnlineInstallments(
  state: SaveGame,
  lotId: AutoLotId,
  vehicleId: string,
  options: {
    downPaymentPct: number; // 5..60
    termMonths: 12 | 24 | 36 | 48;
    downPaymentMethod: 'cash' | 'bank';
    parkPos?: LiveVehiclePosition;
  }
): { nextState: SaveGame; error?: string; message?: string; carId?: string } {
  const age = getExactAge(state.birthDate, state.currentDate).years;
  if (age < 18) {
    return {
      nextState: state,
      error: 'Zakup na raty przez stronę wymaga ukończenia 18 lat.',
    };
  }

  const lot = AUTO_LOTS.find((l) => l.id === lotId);
  const market = ensureUsedCarMarketState(state);
  const lotCars = market.lots[lotId] || [];
  const vehicle = lotCars.find((v) => v.id === vehicleId);
  if (!lot || !vehicle || vehicle.sold) {
    return { nextState: state, error: 'Ten samochód nie jest już dostępny w ofercie komisu.' };
  }
  if (!lot.hasFinancingWebsite || !vehicle.acceptsOnlineInstallments) {
    return {
      nextState: state,
      error: 'Ten pojazd nie obsługuje zakupu ratalnego przez stronę — możliwy jest tylko zakup gotówką od właściciela.',
    };
  }

  if (
    typeof state.bankAccountBlockedUntilDate === 'string' &&
    state.bankAccountBlockedUntilDate > state.currentDate &&
    options.downPaymentMethod === 'bank'
  ) {
    return {
      nextState: state,
      error: `Konto mBank jest zablokowane do ${state.bankAccountBlockedUntilDate}. Wybierz wpłatę własną gotówką.`,
    };
  }

  const bikScore = state.creditScore || 0;
  const hasOverdue = (state.bankLoans || []).some(
    (l) => l.status === 'overdue' || l.status === 'collection'
  );
  if (hasOverdue) {
    return {
      nextState: state,
      error: 'Wniosek ratalny odrzucony online: posiadasz zaległości lub windykację na aktywnych kredytach.',
    };
  }
  const safeDownPct = clampNum(Math.round(options.downPaymentPct), 5, 60);
  if (bikScore < 430 && safeDownPct < 30) {
    return {
      nextState: state,
      error: `Niski scoring BIK (${bikScore} pkt). System ratalny przez stronę wymaga min. 430 pkt BIK lub min. 30% wpłaty własnej.`,
    };
  }

  const garageCheck = checkGarageSpace(state);
  if (!garageCheck.ok) {
    return { nextState: state, error: garageCheck.error };
  }

  const price = vehicle.cashPricePln;
  const downPayment = Math.round((price * safeDownPct) / 100);
  const financed = Math.max(1000, price - downPayment);
  const apr = bikScore >= 680 ? 9.9 : bikScore >= 540 ? 11.9 : 13.9;
  const monthly = calculateMonthlyInstallment(financed, apr, options.termMonths);

  const curBank = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
  const curCash = round2(state.cashBalance || 0);

  let next = state;
  if (options.downPaymentMethod === 'cash') {
    if (curCash < downPayment) {
      return {
        nextState: state,
        error: `Za mało gotówki na wpłatę własną ${safeDownPct}% (${formatPLN(downPayment)}, masz ${formatPLN(curCash)}).`,
      };
    }
    next = { ...next, cashBalance: round2(curCash - downPayment) };
  } else {
    if (curBank < downPayment) {
      return {
        nextState: state,
        error: `Za mało środków na koncie mBank na wpłatę własną ${safeDownPct}% (${formatPLN(downPayment)}, masz ${formatPLN(curBank)}).`,
      };
    }
    next = debitBank(
      next,
      `Wpłata własna (${safeDownPct}%) — Raty online (${lot.websiteDomain}): ${vehicle.brand} ${vehicle.modelName}`,
      `${lot.name} (Raty Online)`,
      downPayment
    );
  }

  const loanId = makeUid('komisloan');
  const loan: BankLoan = {
    id: loanId,
    productId: 'consumer_plus',
    name: `Raty Komis Online (${lot.websiteDomain}): ${vehicle.brand} ${vehicle.modelName}`,
    lender: `${lot.websiteDomain} Finance`,
    principal: financed,
    apr,
    monthlyInstallment: monthly,
    totalMonths: options.termMonths,
    remainingMonths: options.termMonths,
    remainingBalance: financed,
    startDate: state.currentDate,
    nextDueDate: addMonthsISO(state.currentDate, 1),
    missedPayments: 0,
    penaltyAccrued: 0,
    status: 'active',
    downPaymentAmount: downPayment,
  };

  const ownedCar = buildOwnedUsedKomisCar(
    vehicle,
    next,
    'credit',
    options.downPaymentMethod,
    loanId
  );

  const nextLots = {
    ...market.lots,
    [lotId]: lotCars.map((v) => (v.id === vehicleId ? { ...v, sold: true } : v)),
  };

  next = {
    ...next,
    usedCarMarket: { ...market, lots: nextLots },
    bankLoans: [loan, ...(next.bankLoans || [])],
    ownedCars: [ownedCar, ...(next.ownedCars || [])],
    selectedCarId: ownedCar.id,
    parkedVehiclePos: options.parkPos ?? { x: vehicle.x, y: vehicle.y, angle: vehicle.angle },
    stress: Math.max(0, (next.stress || 0) - 8),
  };

  next = applyHappinessDelta(
    next,
    14,
    `Zakup auta w komisie na raty online: ${vehicle.brand} ${vehicle.modelName}`,
    { notify: true, markActive: true }
  );

  next = pushEvent(next, {
    date: next.currentDate,
    title: `Raty przez stronę (${lot.websiteDomain}): ${vehicle.brand} ${vehicle.modelName}`,
    description: `Podpisano umowę ratalną online (wpłata ${formatPLN(downPayment)}, ${options.termMonths} rat po ${formatPLN(monthly)}/mies., RRSO ${apr}%). Auto ${vehicle.year} (${vehicle.mileageKm.toLocaleString('pl-PL')} km) odebrane z komisu!`,
    tone: 'positive',
    amount: -downPayment,
  });

  return {
    nextState: next,
    carId: ownedCar.id,
    message: `Uruchomiono raty przez ${lot.websiteDomain}! Wpłata: ${formatPLN(downPayment)}, rata: ${formatPLN(monthly)}/mies. × ${options.termMonths} mies. Odebrano ${vehicle.brand} ${vehicle.modelName} (${vehicle.year})!`,
  };
}
