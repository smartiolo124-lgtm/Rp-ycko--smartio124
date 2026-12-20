import {
  calculateModelConfiguration,
  calculateMonthlyAcPremium,
  generatePolishPlate,
  getBrandCatalog,
  getDefaultDraftForModel,
  sanitizeDraftForModel,
  SHOWROOM_MODELS,
  type CarConfiguration,
  type CarModelSpec,
  type CarWheelSizeInch,
  type OwnedCar,
  type SavedModelDraftConfig,
} from './cars';
import { ensureCarKeyProfile } from './carKeys';
import { buildInitialCarWarranty } from './carService';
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
  LeasingContract,
  LifeEventItem,
  LiveVehiclePosition,
  PendingVehicleOrder,
  SaveGame,
} from './types';

export interface ShowroomInStockUnit {
  unitId: string;
  vinPreview: string;
  label: string;
  draft: SavedModelDraftConfig;
  totalPricePln: number;
  badgeNote: string;
}

export interface DealershipModelAvailability {
  modelId: string;
  hasInStockUnits: boolean;
  inStockUnits: ShowroomInStockUnit[];
  factoryLeadTimeDays: number;
  factoryLeadTimeLabel: string;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function clampNum(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function makeUid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function isoDateToEpochDays(iso: string): number {
  const ts = Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
  return Number.isFinite(ts) ? Math.floor(ts / 86400000) : 20600;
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

function creditBank(
  state: SaveGame,
  title: string,
  counterparty: string,
  amountAbs: number
): SaveGame {
  const amount = round2(Math.abs(amountAbs));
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
      error: `Brak wolnych miejsc w garażu (${activeCount}/${cap} dla „${prop.shortName}”). Wynajmij/kup większy dom lub garaż przed odbiorem auta.`,
    };
  }
  return { ok: true };
}

/**
 * Formats factory production & delivery lead time cleanly in Polish (strictly 7..180 days).
 */
export function formatLeadTimeLabel(days: number): string {
  const safeDays = clampNum(Math.round(days), 7, 180);
  if (safeDays <= 10) return `${safeDays} dni (~1 tydzień)`;
  if (safeDays < 28) {
    const weeks = Math.max(2, Math.round(safeDays / 7));
    return `${safeDays} dni (~${weeks} tyg.)`;
  }
  const months = Math.max(1, Math.min(6, Math.round(safeDays / 30)));
  if (months === 1) return `${safeDays} dni (~1 miesiąc)`;
  if (months >= 2 && months <= 4) return `${safeDays} dni (~${months} miesiące)`;
  return `${safeDays} dni (~${months} miesięcy)`;
}

/**
 * Computes realistic factory production lead time (strictly 7..180 days = 1 week to 6 months).
 * Bespoke paint, luxury segments, Porsche/high-performance trims, and electric powertrains
 * take noticeably longer than basic city/compact models.
 */
export function calculateFactoryOrderLeadTimeDays(
  model: CarModelSpec,
  draft?: SavedModelDraftConfig
): number {
  const catalog = getBrandCatalog(model.brand);
  const resolvedDraft = sanitizeDraftForModel(model, draft ?? getDefaultDraftForModel(model));
  const resolvedCfg = calculateModelConfiguration(model, resolvedDraft).config;
  const paint = catalog.paints.find((p) => p.id === resolvedDraft.paintId);

  let baseDays = 21;
  if (model.brand === 'Porsche' || model.segment === 'Supersamochód') {
    baseDays = 108;
  } else if (model.basePrice >= 420000 || model.series === 'performance') {
    baseDays = 82;
  } else if (model.basePrice >= 240000 || model.isDeliveryVan) {
    baseDays = 54;
  } else if (model.powertrain.includes('EV') || model.fuelType === 'Elektryczny') {
    baseDays = 46;
  } else if (model.basePrice >= 135000) {
    baseDays = 29;
  } else {
    baseDays = 16;
  }

  if (resolvedCfg.trimLevel === 3) baseDays += 22;
  else if (resolvedCfg.trimLevel === 2) baseDays += 11;

  if (paint?.allowCustomHue || paint?.isMatte) {
    baseDays += 28;
  } else if ((paint?.price ?? 0) > 4000) {
    baseDays += 9;
  }

  if (resolvedDraft.extraIds.length >= 4) baseDays += 12;
  if ((resolvedDraft.safetyPackageIds?.length ?? 0) >= 2) baseDays += 6;

  // Small deterministic variance per model/spec (-6..+14 days), clamped strictly to [7, 180]
  const jitter = (hashString(`${model.id}:${resolvedDraft.paintId}:${resolvedCfg.trimLevel}`) % 21) - 6;
  return clampNum(baseDays + jitter, 7, 180);
}

/**
 * Checks whether a player's configured draft matches a specific ready floor unit in the dealership.
 */
export function doesDraftMatchInStockUnit(
  model: CarModelSpec,
  draft: SavedModelDraftConfig,
  unit: ShowroomInStockUnit
): boolean {
  const a = sanitizeDraftForModel(model, draft);
  const b = sanitizeDraftForModel(model, unit.draft);
  if (a.paintId !== b.paintId) return false;
  if ((a.customPaintHue ?? null) !== (b.customPaintHue ?? null)) return false;
  if (a.wheelSizeInch !== b.wheelSizeInch) return false;
  if (a.wheelPatternId !== b.wheelPatternId) return false;
  if (a.wheelFinishId !== b.wheelFinishId) return false;
  if (a.upholsteryId !== b.upholsteryId) return false;
  if ((a.cargoVariantIndex ?? 0) !== (b.cargoVariantIndex ?? 0)) return false;
  const aExtras = [...a.extraIds].sort().join(',');
  const bExtras = [...b.extraIds].sort().join(',');
  if (aExtras !== bExtras) return false;
  const aSafe = [...(a.safetyPackageIds || [])].sort().join(',');
  const bSafe = [...(b.safetyPackageIds || [])].sort().join(',');
  return aSafe === bSafe;
}

/**
 * Determines which showroom models are currently available ON THE SPOT ("od ręki")
 * vs ONLY BY FACTORY ORDER ("na zamówienie: 1 tydzień – 6 miesięcy").
 * Roughly ~45% of popular models and ~28% of high-end/performance models rotate into
 * immediate floor stock every 14 days, ensuring NOT every new model is available on the spot.
 */
export function getDealershipStockStatus(
  model: CarModelSpec,
  save: Pick<SaveGame, 'currentDate'>,
  dealershipId = 'showroom'
): DealershipModelAvailability {
  const period = Math.floor(isoDateToEpochDays(save.currentDate || '2026-09-01') / 14);
  const seed = hashString(`${dealershipId}:${model.id}:${period}`);
  const catalog = getBrandCatalog(model.brand);
  const baseDraft = getDefaultDraftForModel(model);

  const stockThreshold =
    model.brand === 'Porsche' || model.basePrice >= 420000
      ? 28
      : model.series === 'performance' || model.basePrice >= 260000
        ? 36
        : 56;

  const hasInStock = seed % 100 < stockThreshold;
  const factoryLeadTimeDays = calculateFactoryOrderLeadTimeDays(model, baseDraft);
  const factoryLeadTimeLabel = formatLeadTimeLabel(factoryLeadTimeDays);

  if (!hasInStock) {
    return {
      modelId: model.id,
      hasInStockUnits: false,
      inStockUnits: [],
      factoryLeadTimeDays,
      factoryLeadTimeLabel,
    };
  }

  const unitCount = seed % 11 === 0 ? 2 : 1;
  const inStockUnits: ShowroomInStockUnit[] = [];

  for (let idx = 0; idx < unitCount; idx += 1) {
    const uSeed = hashString(`${model.id}:${period}:${idx}`);
    const safePaints = catalog.paints.filter((p) => !p.allowCustomHue && !p.isMatte);
    const paintPool = safePaints.length > 0 ? safePaints : catalog.paints;
    const pickedPaint = paintPool[uSeed % paintPool.length];

    const wheelSizes: CarWheelSizeInch[] =
      model.allowedWheelSizes.length > 0 ? model.allowedWheelSizes : [18];
    const pickedWheelSize = wheelSizes[(uSeed >>> 3) % wheelSizes.length];
    const patterns = model.allowedWheelPatterns;
    const pickedPattern =
      patterns.length > 0 ? patterns[(uSeed >>> 5) % patterns.length] : baseDraft.wheelPatternId;
    const finishes = model.allowedWheelFinishes;
    const pickedFinish =
      finishes.length > 0 ? finishes[(uSeed >>> 7) % finishes.length] : baseDraft.wheelFinishId;
    const upholsteries = model.allowedUpholsteryIds;
    const pickedUpholstery =
      upholsteries.length > 0
        ? upholsteries[(uSeed >>> 9) % upholsteries.length]
        : baseDraft.upholsteryId;

    const stockDraft = sanitizeDraftForModel(model, {
      ...baseDraft,
      paintId: pickedPaint.id,
      wheelSizeInch: pickedWheelSize,
      wheelPatternId: pickedPattern,
      wheelFinishId: pickedFinish,
      upholsteryId: pickedUpholstery,
      extraIds:
        idx === 1 && model.allowedExtraIds.length > 0
          ? [model.allowedExtraIds[uSeed % model.allowedExtraIds.length]]
          : [],
      safetyPackageIds: idx === 1 ? ['safety_city'] : [],
    });

    const calc = calculateModelConfiguration(model, stockDraft);
    const vinSuffix = String(100000 + (uSeed % 899999));

    inStockUnits.push({
      unitId: `stock_${model.id}_${period}_${idx}`,
      vinPreview: `WVW${model.brand.slice(0, 2).toUpperCase()}${vinSuffix}`,
      label: `Plac salonu #${idx + 1} · ${calc.config.trimName} · ${calc.config.paintName}`,
      draft: stockDraft,
      totalPricePln: calc.totalPrice,
      badgeNote: idx === 0 ? 'Egzemplarz z ekspozycji — odbiór natychmiast' : 'Plac dealerski — odbiór od ręki',
    });
  }

  return {
    modelId: model.id,
    hasInStockUnits: inStockUnits.length > 0,
    inStockUnits,
    factoryLeadTimeDays,
    factoryLeadTimeLabel,
  };
}

export function getActivePendingVehicleOrders(state: SaveGame): PendingVehicleOrder[] {
  return (state.pendingVehicleOrders || []).filter(
    (o) => o.status === 'in_production' || o.status === 'ready_for_pickup'
  );
}

/**
 * Places a custom or out-of-stock factory order with realistic delivery delay (7..180 days).
 */
export function placeFactoryVehicleOrder(
  state: SaveGame,
  params: {
    dealershipId: string;
    model: CarModelSpec;
    draft: SavedModelDraftConfig;
    configOverride?: CarConfiguration;
    priceOverridePln?: number;
    paymentMode: 'bank' | 'cash' | 'mixed_card_cash' | 'salon_finance' | 'leasing';
    cashSharePct?: number;
    loanTermMonths?: number;
    leasingInitialPct?: number;
    leasingTermMonths?: 24 | 36 | 48;
    parkSpot?: LiveVehiclePosition;
  }
): {
  nextState: SaveGame;
  error?: string;
  message?: string;
  order?: PendingVehicleOrder;
} {
  const age = getExactAge(state.birthDate, state.currentDate).years;
  if (age < 18) {
    return {
      nextState: state,
      error: 'Zamawianie nowego pojazdu do produkcji wymaga ukończenia 18 lat.',
    };
  }

  if (
    params.paymentMode !== 'cash' &&
    typeof state.bankAccountBlockedUntilDate === 'string' &&
    state.bankAccountBlockedUntilDate > state.currentDate
  ) {
    return {
      nextState: state,
      error: `Konto mBank jest zablokowane do ${state.bankAccountBlockedUntilDate}.`,
    };
  }

  const activeOrders = (state.pendingVehicleOrders || []).filter(
    (o) => o.status === 'in_production' || o.status === 'ready_for_pickup'
  );
  if (activeOrders.length >= 6) {
    return {
      nextState: state,
      error: 'Możesz mieć maksymalnie 6 aktywnych zamówień fabrycznych jednocześnie. Odbierz gotowe auta lub anuluj zamówienie.',
    };
  }

  const resolvedDraft = sanitizeDraftForModel(params.model, params.draft);
  const calc = calculateModelConfiguration(params.model, resolvedDraft);
  const finalConfig = params.configOverride ?? calc.config;
  const price =
    typeof params.priceOverridePln === 'number' && params.priceOverridePln > 0
      ? Math.round(params.priceOverridePln)
      : calc.totalPrice;
  const leadTimeDays = calculateFactoryOrderLeadTimeDays(params.model, resolvedDraft);
  const deliveryDate = addDaysISO(state.currentDate, leadTimeDays);

  const curBank = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
  const curCash = round2(state.cashBalance || 0);

  let next = state;
  let amountPaidPln = 0;
  let financedPrincipalPln: number | undefined;
  let loanTermMonths: number | undefined;
  let monthlyPaymentPln: number | undefined;
  let linkedLoanId: string | undefined;
  let linkedLeasingId: string | undefined;

  if (params.paymentMode === 'cash') {
    if (curCash < price) {
      return {
        nextState: state,
        error: `Za mało gotówki w portfelu (potrzeba ${formatPLN(price)}, masz ${formatPLN(curCash)}).`,
      };
    }
    next = { ...next, cashBalance: round2(curCash - price) };
    amountPaidPln = price;
  } else if (params.paymentMode === 'mixed_card_cash') {
    const safeCashPct = clampNum(Math.round(params.cashSharePct ?? 15), 0, 25);
    const cashPart = round2((price * safeCashPct) / 100);
    const bankPart = round2(price - cashPart);
    if (cashPart > curCash) {
      return {
        nextState: state,
        error: `Za mało gotówki na część gotówkową (${formatPLN(cashPart)}, masz ${formatPLN(curCash)}).`,
      };
    }
    if (bankPart > curBank) {
      return {
        nextState: state,
        error: `Za mało środków na koncie mBank (${formatPLN(bankPart)}, masz ${formatPLN(curBank)}).`,
      };
    }
    if (cashPart > 0) {
      next = { ...next, cashBalance: round2(curCash - cashPart) };
    }
    if (bankPart > 0) {
      next = debitBank(
        next,
        `Zamówienie fabryczne (karta + gotówka): ${params.model.brand} ${params.model.model}`,
        `Salon ${params.model.brand}`,
        bankPart
      );
    }
    amountPaidPln = price;
  } else if (params.paymentMode === 'salon_finance') {
    const minBik = 460;
    if ((state.creditScore || 0) < minBik) {
      return {
        nextState: state,
        error: `Finansowanie zamówienia w salonie wymaga min. ${minBik} pkt BIK (masz ${state.creditScore}).`,
      };
    }
    const downPayment = Math.round(price * 0.2);
    const financed = Math.max(0, price - downPayment);
    const term = params.loanTermMonths || 36;
    if (curBank < downPayment) {
      return {
        nextState: state,
        error: `Brak środków na wpłatę własną 20% (${formatPLN(downPayment)}).`,
      };
    }
    const monthly = calculateMonthlyInstallment(financed, 10.9, term);
    const loanId = makeUid('ordloan');
    const newLoan: BankLoan = {
      id: loanId,
      productId: 'consumer_plus',
      name: `Zamówienie Salon: ${params.model.brand} ${params.model.model}`,
      lender: `Salon ${params.model.brand} Finance`,
      principal: financed,
      apr: 10.9,
      monthlyInstallment: monthly,
      totalMonths: term,
      remainingMonths: term,
      remainingBalance: financed,
      startDate: state.currentDate,
      nextDueDate: addMonthsISO(state.currentDate, 1),
      missedPayments: 0,
      penaltyAccrued: 0,
      status: 'active',
    };
    next = debitBank(
      next,
      `Zaliczka 20% na zamówienie fabryczne: ${params.model.brand} ${params.model.model}`,
      `Salon ${params.model.brand}`,
      downPayment
    );
    next = {
      ...next,
      bankLoans: [newLoan, ...(next.bankLoans || [])],
    };
    amountPaidPln = downPayment;
    financedPrincipalPln = financed;
    loanTermMonths = term;
    monthlyPaymentPln = monthly;
    linkedLoanId = loanId;
  } else if (params.paymentMode === 'leasing') {
    const initialPct = clampNum(Math.round(params.leasingInitialPct ?? 10), 5, 45);
    const term = params.leasingTermMonths ?? 36;
    const initialFee = Math.round((price * initialPct) / 100);
    const buyoutPln = Math.round(price * 0.2);
    const financed = Math.max(0, price - initialFee - buyoutPln);
    const monthly = calculateMonthlyInstallment(financed, 8.9, term);
    if (curBank < initialFee) {
      return {
        nextState: state,
        error: `Za mało środków na opłatę inicjalną leasingu (${formatPLN(initialFee)}).`,
      };
    }
    const leasingId = makeUid('ordlease');
    const contract: LeasingContract = {
      id: leasingId,
      kind: 'car',
      bankId: 'mbank',
      lessorName: `Leasing ${params.model.brand}`,
      assetName: `${params.model.brand} ${params.model.model}`,
      scope: 'personal',
      assetValuePln: price,
      downPaymentPln: initialFee,
      financedAmountPln: financed,
      monthlyPaymentPln: monthly,
      buyoutPricePln: buyoutPln,
      apr: 8.9,
      totalMonths: term,
      remainingMonths: term,
      remainingDebtPln: financed,
      startDate: state.currentDate,
      nextDueDate: addMonthsISO(state.currentDate, 1),
      missedPayments: 0,
      penaltyAccrued: 0,
      status: 'active',
    };
    next = debitBank(
      next,
      `Opłata wstępna leasingu (zamówienie): ${params.model.brand} ${params.model.model}`,
      `Leasing ${params.model.brand}`,
      initialFee
    );
    next = {
      ...next,
      banking: next.banking
        ? {
            ...next.banking,
            leasingContracts: [contract, ...(next.banking.leasingContracts || [])],
          }
        : next.banking,
    };
    amountPaidPln = initialFee;
    financedPrincipalPln = financed;
    loanTermMonths = term;
    monthlyPaymentPln = monthly;
    linkedLeasingId = leasingId;
  } else {
    if (curBank < price) {
      return {
        nextState: state,
        error: `Brak wystarczających środków na koncie mBank (potrzeba ${formatPLN(price)}, masz ${formatPLN(curBank)}).`,
      };
    }
    next = debitBank(
      next,
      `Zamówienie fabryczne w salonie: ${params.model.brand} ${params.model.model}`,
      `Salon ${params.model.brand}`,
      price
    );
    amountPaidPln = price;
  }

  const order: PendingVehicleOrder = {
    id: makeUid('vehord'),
    dealershipId: params.dealershipId,
    brand: params.model.brand,
    modelId: params.model.id,
    modelName: params.model.model,
    orderedDate: state.currentDate,
    leadTimeDays,
    deliveryDate,
    status: 'in_production',
    paymentMode: params.paymentMode,
    totalPricePln: price,
    amountPaidPln,
    financedPrincipalPln,
    loanTermMonths,
    monthlyPaymentPln,
    linkedLoanId,
    linkedLeasingId,
    draft: resolvedDraft,
    configOverride: params.configOverride ? finalConfig : undefined,
    parkSpot: params.parkSpot,
  };

  next = {
    ...next,
    pendingVehicleOrders: [order, ...(next.pendingVehicleOrders || [])].slice(0, 30),
  };

  next = pushEvent(next, {
    date: next.currentDate,
    title: `Zamówiono auto do produkcji: ${params.model.brand} ${params.model.model}`,
    description: `Salon ${params.model.brand} przyjął zamówienie (${finalConfig.trimName}, ${finalConfig.paintName}). Szacowany czas oczekiwania: ${formatLeadTimeLabel(leadTimeDays)} (odbiór: ${deliveryDate}).`,
    tone: 'positive',
    amount: -amountPaidPln,
  });

  return {
    nextState: next,
    order,
    message: `Zamówiono ${params.model.brand} ${params.model.model} do produkcji! Czas oczekiwania: ${formatLeadTimeLabel(leadTimeDays)} (odbiór od ${deliveryDate}).`,
  };
}

/**
 * Daily simulation hook executed in advanceDays: transitions orders once deliveryDate arrives.
 */
export function processPendingVehicleOrdersForDate(
  state: SaveGame,
  nextDate: string
): { nextState: SaveGame; highlights: string[] } {
  const orders = state.pendingVehicleOrders || [];
  if (orders.length === 0) return { nextState: state, highlights: [] };

  let changed = false;
  const highlights: string[] = [];
  let next = state;

  const updatedOrders = orders.map((order): PendingVehicleOrder => {
    if (order.status === 'in_production' && nextDate >= order.deliveryDate) {
      changed = true;
      highlights.push(
        `Dostawa z fabryki: ${order.brand} ${order.modelName} czeka na odbiór w salonie!`
      );
      next = pushEvent(next, {
        date: nextDate,
        title: `Auto gotowe do odbioru: ${order.brand} ${order.modelName}`,
        description: `Twoje zamówienie złożone ${order.orderedDate} dotarło z fabryki do Salonu ${order.brand}. Wejdź do salonu lub Garażu i Salonów, aby odebrać pojazd.`,
        tone: 'positive',
      });
      return {
        ...order,
        status: 'ready_for_pickup',
      };
    }
    return order;
  });

  if (!changed) return { nextState: state, highlights: [] };
  return {
    nextState: {
      ...next,
      pendingVehicleOrders: updatedOrders,
    },
    highlights,
  };
}

/**
 * Delivers a ready-for-pickup factory order into player's ownedCars & live parking spot.
 */
export function pickupReadyVehicleOrder(
  state: SaveGame,
  orderId: string,
  parkPos?: LiveVehiclePosition
): { nextState: SaveGame; error?: string; message?: string; carId?: string } {
  const orders = state.pendingVehicleOrders || [];
  const order = orders.find((o) => o.id === orderId);
  if (!order) {
    return { nextState: state, error: 'Nie znaleziono wskazanego zamówienia.' };
  }
  if (order.status !== 'ready_for_pickup') {
    return {
      nextState: state,
      error: `Ten pojazd nie jest jeszcze gotowy do odbioru (planowana dostawa: ${order.deliveryDate}).`,
    };
  }

  const garageCheck = checkGarageSpace(state);
  if (!garageCheck.ok) {
    return { nextState: state, error: garageCheck.error };
  }

  const model = SHOWROOM_MODELS.find((m) => m.id === order.modelId);
  if (!model) {
    return { nextState: state, error: 'Model z zamówienia nie istnieje już w bazie pojazdów.' };
  }

  const calc = calculateModelConfiguration(model, order.draft);
  const resolvedConfig = order.configOverride ?? calc.config;
  const year = Number(state.currentDate.slice(0, 4)) || 2026;
  const acPrem = calculateMonthlyAcPremium(
    Math.round(order.totalPricePln * 0.94),
    year,
    resolvedConfig.package === 'performance' || resolvedConfig.package === 'sport'
  );

  const carId = makeUid('car');
  const newCar: OwnedCar = {
    id: carId,
    config: {
      ...resolvedConfig,
      baseStockHp: resolvedConfig.baseStockHp ?? resolvedConfig.hp,
    },
    year,
    mileageKm: 5,
    purchasePrice: order.totalPricePln,
    currentValue: Math.round(order.totalPricePln * 0.94),
    monthlyUpkeep: calc.monthlyUpkeep,
    acquiredDate: state.currentDate,
    source: 'showroom',
    scenery: 'garage',
    plateNumber: generatePolishPlate(),
    fuelPct: 100,
    techPct: 100,
    cleanlinessPct: 100,
    isStolenUnregistered: false,
    acPolicyActive: true,
    acPaidUntilDate: addMonthsISO(state.currentDate, 1),
    acMonthlyPremium: acPrem,
    acAutoRenew: true,
    acTier: 'standard',
    financingType:
      order.paymentMode === 'leasing'
        ? 'leasing'
        : order.paymentMode === 'salon_finance'
          ? 'credit'
          : 'cash',
    linkedLoanId: order.linkedLoanId,
    leasingMonthly: order.paymentMode === 'leasing' ? order.monthlyPaymentPln : undefined,
    leasingTotalMonths: order.paymentMode === 'leasing' ? order.loanTermMonths : undefined,
    leasingMonthsLeft: order.paymentMode === 'leasing' ? order.loanTermMonths : undefined,
    warranty: buildInitialCarWarranty(model.brand, state.currentDate, resolvedConfig.extraIds),
    fuelType: resolvedConfig.fuelType,
    gearbox: model.gearbox,
    displacementCc: resolvedConfig.displacementCc,
    isDeliveryVan: resolvedConfig.isDeliveryVan,
    isPassengerVariant: resolvedConfig.isPassengerVariant,
    cargoVariant: resolvedConfig.cargoVariant,
    cargoLengthM: resolvedConfig.cargoLengthM,
    cargoWidthM: resolvedConfig.cargoWidthM,
    cargoHeightM: resolvedConfig.cargoHeightM,
    cargoVolumeM3: resolvedConfig.cargoVolumeM3,
    cargoSpecsApproximate: resolvedConfig.cargoSpecsApproximate,
    cargoCatalogVolumeNote: resolvedConfig.cargoCatalogVolumeNote,
    gvwKg: resolvedConfig.gvwKg,
    payloadKg: resolvedConfig.payloadKg,
  };

  const withKey = ensureCarKeyProfile(newCar, { provenanceOverride: 'owner', randomRoll: true });

  const updatedOrders = orders.map((o) =>
    o.id === orderId
      ? {
          ...o,
          status: 'delivered' as const,
          deliveredDate: state.currentDate,
          deliveredCarId: withKey.id,
        }
      : o
  );

  let next: SaveGame = {
    ...state,
    pendingVehicleOrders: updatedOrders,
    ownedCars: [withKey, ...(state.ownedCars || [])],
    selectedCarId: withKey.id,
    parkedVehiclePos: parkPos ?? order.parkSpot ?? state.parkedVehiclePos ?? null,
    stress: Math.max(0, (state.stress || 0) - 14),
  };

  next = applyHappinessDelta(next, 22, `Odbiór zamówionego auta: ${order.brand} ${order.modelName}`, {
    notify: true,
    markActive: true,
  });

  next = pushEvent(next, {
    date: state.currentDate,
    title: `Odebrano z produkcji: ${order.brand} ${order.modelName}`,
    description: `Odebrałeś fabrycznie nowe ${order.brand} ${order.modelName} (${withKey.plateNumber}). Auto jest gotowe do jazdy!`,
    tone: 'positive',
  });

  return {
    nextState: next,
    carId: withKey.id,
    message: `Odebrano zamówione ${order.brand} ${order.modelName} (${withKey.plateNumber})!`,
  };
}

/**
 * Cancels a factory order in production and refunds 95% of deposit/paid cash back to bank.
 */
export function cancelPendingVehicleOrder(
  state: SaveGame,
  orderId: string
): { nextState: SaveGame; error?: string; message?: string } {
  const orders = state.pendingVehicleOrders || [];
  const order = orders.find((o) => o.id === orderId);
  if (!order) {
    return { nextState: state, error: 'Nie znaleziono zamówienia.' };
  }
  if (order.status === 'delivered' || order.status === 'cancelled') {
    return { nextState: state, error: 'Tego zamówienia nie można już anulować.' };
  }

  const refund = Math.round(order.amountPaidPln * 0.95);
  let next = creditBank(
    state,
    `Zwrot zaliczki po anulowaniu zamówienia: ${order.brand} ${order.modelName}`,
    `Salon ${order.brand}`,
    refund
  );

  if (order.linkedLoanId) {
    next = {
      ...next,
      bankLoans: (next.bankLoans || []).map((l) =>
        l.id === order.linkedLoanId ? { ...l, status: 'paid' as const, remainingBalance: 0 } : l
      ),
    };
  }
  if (order.linkedLeasingId && next.banking) {
    next = {
      ...next,
      banking: {
        ...next.banking,
        leasingContracts: (next.banking.leasingContracts || []).map((c) =>
          c.id === order.linkedLeasingId ? { ...c, status: 'bought_out' as const, remainingDebtPln: 0 } : c
        ),
      },
    };
  }

  next = {
    ...next,
    pendingVehicleOrders: orders.map((o) =>
      o.id === orderId ? { ...o, status: 'cancelled' as const } : o
    ),
  };

  next = pushEvent(next, {
    date: state.currentDate,
    title: `Anulowano zamówienie: ${order.brand} ${order.modelName}`,
    description: `Salon zwrócił ${formatPLN(refund)} (95% wpłaconej kwoty po potrąceniu kosztów manipulacyjnych).`,
    tone: 'neutral',
    amount: refund,
  });

  return {
    nextState: next,
    message: `Anulowano zamówienie ${order.brand} ${order.modelName}. Zwrócono ${formatPLN(refund)} na konto mBank.`,
  };
}
