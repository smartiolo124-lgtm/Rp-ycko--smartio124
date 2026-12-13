import { addDaysISO, addMonthsISO, calculateMonthlyInstallment, formatPLN, getExactAge } from './catalog';
import { generatePolishPlate, OwnedCar } from './cars';
import { ensureCarKeyProfile } from './carKeys';
import {
  computeMotoConfigSpecs,
  getAvailableEngineSwapsForMoto,
  getDefaultStockMap,
  getMotoAccessoryById,
  getMotoModelById,
  MOTO_CATALOG,
  MOTO_SERVICE_CATALOG,
  MotoCatalogModel,
} from './motoCatalog';
import type { AccidentHistoryType, VehicleConditionGrade } from './usedCars';
import type {
  BankLoan,
  BankTransaction,
  MotoCartItem,
  MotoConfiguredBuild,
  MotoDeliveryMethod,
  MotoOrderRecord,
  MotoOrderStatus,
  MotoPaymentMethod,
  MotoServiceOrder,
  MotoServiceTypeId,
  MotoStoreSource,
  MotoUsedListing,
  OwnedMotoMetadata,
  SaveGame,
} from './types';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36).slice(-4)}`;
}

function generateMotoVin(brand: string, year: number): string {
  const prefix = brand
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .padEnd(3, 'M')
    .slice(0, 3);
  const chars = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';
  let middle = '';
  for (let i = 0; i < 6; i++) {
    middle += chars[Math.floor(Math.random() * chars.length)];
  }
  const yrCode = String(Math.max(0, year % 10));
  const serial = String(Math.floor(100000 + Math.random() * 899999));
  return `${prefix}${middle}${yrCode}P${serial}`.slice(0, 17);
}

export function isMotoVehicle(car: Pick<OwnedCar, 'motoSpec'> | null | undefined): boolean {
  return Boolean(car && car.motoSpec);
}

export function getMotoDeliverySpec(method: MotoDeliveryMethod): {
  label: string;
  feePln: number;
  etaMinutes: number;
  etaLabel: string;
} {
  if (method === 'pickup') {
    return {
      label: 'Odbiór osobisty w salonie MOTO CENTER',
      feePln: 0,
      etaMinutes: 0,
      etaLabel: 'Od razu w salonie',
    };
  }
  if (method === 'express') {
    return {
      label: 'Kurier Express (24h)',
      feePln: 39.99,
      etaMinutes: 24 * 60,
      etaLabel: '24 godziny',
    };
  }
  return {
    label: 'Kurier Standard (1–3 dni)',
    feePln: 19.99,
    etaMinutes: (1 + Math.floor(Math.random() * 3)) * 24 * 60,
    etaLabel: '1–3 dni robocze',
  };
}

function appendBankTxLocal(
  state: SaveGame,
  title: string,
  counterparty: string,
  amount: number
): SaveGame {
  const cleanAmount = round2(amount);
  const currentBank = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
  const nextBank = round2(currentBank + cleanAmount);
  const tx: BankTransaction = {
    id: uid('tx'),
    date: state.currentDate,
    title,
    counterparty,
    category: 'car',
    amount: cleanAmount,
    balanceAfter: nextBank,
  };
  return {
    ...state,
    balance: nextBank,
    bankBalance: nextBank,
    transactions: [tx, ...(state.transactions || [])].slice(0, 350),
  };
}

function appendEventLocal(
  state: SaveGame,
  title: string,
  description: string,
  tone: 'positive' | 'neutral' | 'warning' | 'negative',
  amount?: number
): SaveGame {
  return {
    ...state,
    events: [
      {
        id: uid('ev'),
        date: state.currentDate,
        title,
        description,
        tone,
        ...(typeof amount === 'number' ? { amount } : {}),
      },
      ...(state.events || []),
    ].slice(0, 120),
  };
}

function getStockForModel(state: SaveGame, model: MotoCatalogModel): number {
  const map = state.motoCenterStock;
  if (map && typeof map[model.id] === 'number') {
    return Math.max(0, map[model.id]);
  }
  return model.initialStock;
}

export function getMotoModelStock(state: SaveGame, modelId: string): number {
  const model = getMotoModelById(modelId);
  if (!model) return 0;
  return getStockForModel(state, model);
}

export function restockMotoDealershipIfEmpty(state: SaveGame): SaveGame {
  const base = state.motoCenterStock ? { ...state.motoCenterStock } : getDefaultStockMap();
  let changed = false;
  for (const m of MOTO_CATALOG) {
    if (typeof base[m.id] !== 'number' || base[m.id] <= 0) {
      base[m.id] = Math.max(2, Math.ceil(m.initialStock * 0.7));
      changed = true;
    }
  }
  return changed ? { ...state, motoCenterStock: base } : state;
}

function computeInstallmentApr(months: 3 | 6 | 12 | 24, creditScore: number): number {
  const base = months === 3 ? 6.9 : months === 6 ? 8.9 : months === 12 ? 10.9 : 12.9;
  const bikAdj = creditScore >= 720 ? -1.5 : creditScore < 580 ? 2.5 : 0;
  return round2(Math.max(4.9, base + bikAdj));
}

function checkInstallmentEligibility(state: SaveGame, totalPln: number): { ok: true } | { ok: false; error: string } {
  const age = getExactAge(state.birthDate, state.currentDate).years;
  if (age < 18) {
    return { ok: false, error: 'Zakup na raty wymaga ukończenia 18 lat.' };
  }
  if (
    typeof state.bankAccountBlockedUntilDate === 'string' &&
    state.bankAccountBlockedUntilDate > state.currentDate
  ) {
    return {
      ok: false,
      error: `Konto mBank jest tymczasowo zablokowane do ${state.bankAccountBlockedUntilDate}.`,
    };
  }
  if ((state.creditScore || 600) < 510) {
    return {
      ok: false,
      error: `Zbyt niski scoring BIK (${state.creditScore} pkt) do uruchomienia rat (min. 510 pkt).`,
    };
  }
  const activeLoans = (state.bankLoans || []).filter((l) => l.status !== 'paid');
  if (activeLoans.some((l) => l.status === 'collection')) {
    return { ok: false, error: 'Masz aktywną windykację — raty są zablokowane.' };
  }
  if (activeLoans.length >= 6) {
    return { ok: false, error: 'Posiadasz maksymalną liczbę aktywnych kredytów i rat (6).' };
  }
  const activeDebt = activeLoans.reduce((s, l) => s + l.remainingBalance + l.penaltyAccrued, 0);
  const maxAllowedTotal = Math.max(45000, (state.creditScore || 600) * 160);
  if (activeDebt + totalPln > maxAllowedTotal) {
    return {
      ok: false,
      error: `Przekroczona zdolność ratalna (${formatPLN(activeDebt + totalPln)} > limit ${formatPLN(maxAllowedTotal)}).`,
    };
  }
  return { ok: true };
}

export function buildOwnedCarFromMotoBuild(
  state: SaveGame,
  build: MotoConfiguredBuild,
  source: 'showroom' | 'olx',
  opts?: {
    mileageKm?: number;
    motohours?: number;
    batteryHealthPct?: number;
    technicalPct?: number;
    pricePaid?: number;
    paymentMethod?: MotoPaymentMethod;
    accidents?: 'Bezwypadkowy' | 'Po małym szlifie / przewrotce' | 'Naprawiany powypadkowy';
    ownersCount?: number;
    linkedLoanId?: string;
    loanMonths?: number;
    monthlyInstallment?: number;
  }
): OwnedCar {
  const model = getMotoModelById(build.modelId)!;
  const pricePaid = round2(opts?.pricePaid ?? build.totalPrice);
  const docs: string[] =
    model.category === 'escooter'
      ? ['Faktura VAT 23%', 'Deklaracja zgodności CE / UTO', 'Instrukcja PL i Karta Gwarancyjna']
      : build.canRegisterInPoland
        ? [
            'Faktura VAT 23%',
            `Świadectwo homologacji CoC (${build.homologationCategory})`,
            'Karta pojazdu + Dowód rejestracyjny PL',
            'Polisa OC (30 dni startowa)',
          ]
        : [
            'Faktura zakupu',
            'Książka serwisowa / Specyfikacja fabryczna',
            'Deklaracja pojazdu torowego / terenowego (BRAK homologacji drogowej)',
          ];

  const motoSpec: OwnedMotoMetadata = {
    modelId: model.id,
    storeSource: model.storeSource,
    motoCategory: model.category,
    isElectric: model.isElectric,
    displacementCc: build.displacementCc,
    strokeType: build.strokeType,
    hp: build.hp,
    kw: build.kw,
    torqueNm: build.torqueNm,
    topSpeedKmh: build.topSpeedKmh,
    fuelConsumptionLabel: build.fuelConsumptionLabel,
    weightKg: build.weightKg,
    hasHomologation: build.hasHomologation,
    homologationCategory: build.homologationCategory,
    canRegisterInPoland: build.canRegisterInPoland,
    requiredLicense: build.requiredLicense,
    documentsIssued: docs,
    evSpecs: model.evSpecs
      ? {
          ...model.evSpecs,
          hasHomologation: build.hasHomologation,
          homologationCategory: build.homologationCategory,
          canRegisterInPoland: build.canRegisterInPoland,
          topSpeedKmh: build.topSpeedKmh,
          weightKg: build.weightKg,
        }
      : undefined,
    colorName: build.colorName,
    colorHex: build.colorHex,
    equipmentPackIds: [...build.equipmentPackIds],
    equipmentPackNames: [...build.equipmentPackNames],
    batteryHealthPct: model.isElectric ? (opts?.batteryHealthPct ?? 100) : undefined,
    motohours: !model.isElectric && ['quad', 'cross_budget', 'motocross', 'enduro'].includes(model.category) ? (opts?.motohours ?? 0) : undefined,
    specsApproximate: build.specsApproximate,
    engineSwapHistory: [],
    lastServiceDate: state.currentDate,
    tireConditionPct: opts?.technicalPct ? Math.max(55, opts.technicalPct) : 100,
    brakeConditionPct: opts?.technicalPct ? Math.max(58, opts.technicalPct) : 100,
    oilConditionPct: model.isElectric ? undefined : opts?.technicalPct ? Math.max(55, opts.technicalPct) : 100,
    chargerFault: false,
  };

  const vin = generateMotoVin(model.brand, build.year);
  const plateNumber =
    model.category === 'escooter'
      ? 'UTO-PL'
      : build.canRegisterInPoland
        ? generatePolishPlate()
        : 'OFF-ROAD';

  const techPct = opts?.technicalPct ?? 100;
  const conditionGrade: VehicleConditionGrade =
    techPct >= 92 ? 'Bardzo dobry' : techPct >= 78 ? 'Dobry' : techPct >= 62 ? 'Przeciętny' : 'Słaby';

  return ensureCarKeyProfile(
    {
      id: uid('moto'),
      config: {
        brand: model.brand,
        modelId: model.id,
        modelName: model.modelName.replace(new RegExp(`^${model.brand}\\s+`, 'i'), ''),
        photoUrl: `/assets/moto/${model.id}.jpg`,
        bodyType: model.category === 'quad' ? 'boxy_suv' : 'coupe',
        trimLevel: 1,
        trimName: build.engineVariantLabel,
        engineId: build.engineVariantId || 'stock',
        engineLabel: build.engineVariantLabel,
        drive: model.category === 'quad' ? 'AWD' : 'RWD',
        hp: Math.max(1, Math.round(build.hp)),
        paintId: build.colorId,
        paintName: build.colorName,
        paintHex: build.colorHex,
        paintMetalness: 0.5,
        paintRoughness: 0.3,
        wheelId: 'stock',
        wheelHex: '#1f2937',
        wheelStyle: 'sport',
        blackPack: true,
        caliperId: 'std',
        caliperHex: '#dc2626',
        interiorId: 'moto',
        interiorHex: '#111827',
        interiorAccentHex: build.colorHex,
        fuelType: model.isElectric ? 'Elektryczny' : 'Benzyna',
        displacementCc: build.displacementCc,
      },
      year: build.year,
      mileageKm: opts?.mileageKm ?? 0,
      purchasePrice: pricePaid,
      currentValue: round2(pricePaid * (source === 'olx' ? 0.96 : 0.9)),
      monthlyUpkeep: model.isElectric ? (model.category === 'escooter' ? 15 : 45) : build.canRegisterInPoland ? 95 : 55,
      acquiredDate: state.currentDate,
      source,
      scenery: 'garage',
      plateNumber,
      vin,
      fuelType: model.isElectric ? 'Elektryczny' : 'Benzyna',
      displacementCc: build.displacementCc,
      gearbox: model.isElectric ? 'Bezstopniowa (Direct EV)' : model.category === 'quad' ? 'CVT / Manualna' : 'Manualna 6-bieg.',
      technicalCondition: conditionGrade,
      visualCondition: conditionGrade,
      ownersCount: opts?.ownersCount ?? 1,
      accidentHistory: (opts?.accidents === 'Po małym szlifie / przewrotce'
        ? 'Drobna kolizja'
        : opts?.accidents === 'Naprawiany powypadkowy'
          ? 'Naprawy blacharskie'
          : 'Bezwypadkowy') as AccidentHistoryType,
      equipment: [build.homologationCategory, ...build.equipmentPackNames],
      fuelPct: 100,
      techPct,
      cleanlinessPct: 100,
      ocPolicyActive: build.canRegisterInPoland,
      ocPaidUntilDate: build.canRegisterInPoland ? addMonthsISO(state.currentDate, 1) : undefined,
      inspectionValidUntilDate: build.canRegisterInPoland ? addMonthsISO(state.currentDate, 12) : undefined,
      financingType: opts?.paymentMethod === 'installments' ? 'credit' : 'cash',
      linkedLoanId: opts?.linkedLoanId,
      motoSpec,
    },
    { provenanceOverride: source === 'olx' ? 'used_owner' : 'owner', randomRoll: true }
  );
}

export function addMotoToCart(state: SaveGame, item: Omit<MotoCartItem, 'id'>): SaveGame {
  const prev = state.motoCart || [];
  const existingIdx = prev.findIndex(
    (c) =>
      c.kind === item.kind &&
      c.storeSource === item.storeSource &&
      (item.kind === 'accessory'
        ? c.accessoryId === item.accessoryId
        : c.modelId === item.modelId &&
          c.configSnapshot?.engineVariantId === item.configSnapshot?.engineVariantId &&
          c.configSnapshot?.colorId === item.configSnapshot?.colorId &&
          c.configSnapshot?.year === item.configSnapshot?.year &&
          JSON.stringify(c.configSnapshot?.equipmentPackIds || []) ===
            JSON.stringify(item.configSnapshot?.equipmentPackIds || []))
  );

  let nextCart: MotoCartItem[];
  if (existingIdx >= 0) {
    nextCart = prev.map((c, idx) =>
      idx === existingIdx ? { ...c, quantity: c.quantity + item.quantity } : c
    );
  } else {
    nextCart = [{ id: uid('mcart'), ...item }, ...prev];
  }
  return { ...state, motoCart: nextCart };
}

export function removeMotoFromCart(state: SaveGame, cartItemId: string): SaveGame {
  return {
    ...state,
    motoCart: (state.motoCart || []).filter((c) => c.id !== cartItemId),
  };
}

export function updateMotoCartQty(state: SaveGame, cartItemId: string, delta: number): SaveGame {
  const next = (state.motoCart || [])
    .map((c) => (c.id === cartItemId ? { ...c, quantity: c.quantity + delta } : c))
    .filter((c) => c.quantity > 0);
  return { ...state, motoCart: next };
}

export function checkoutMotoOrder(
  state: SaveGame,
  params: {
    storeSource: MotoStoreSource;
    items: MotoCartItem[];
    deliveryMethod: MotoDeliveryMethod;
    paymentMethod: MotoPaymentMethod;
    installmentMonths?: 3 | 6 | 12 | 24;
    clearStoreCart?: boolean;
  }
): { nextState: SaveGame; order?: MotoOrderRecord; error?: string; message?: string } {
  if (!params.items || params.items.length === 0) {
    return { nextState: state, error: 'Koszyk jest pusty.' };
  }
  if (params.storeSource === 'emobility' && params.paymentMethod === 'cash') {
    return {
      nextState: state,
      error: 'Sklep internetowy E-MOBILITY obsługuje wyłącznie przelew mBank lub raty online.',
    };
  }
  if (params.storeSource === 'emobility' && params.deliveryMethod === 'pickup') {
    return {
      nextState: state,
      error: 'E-MOBILITY jest sklepem wysyłkowym — wybierz dostawę kurierską Standard lub Express.',
    };
  }

  // Verify stock counts for vehicles
  const stockMap = state.motoCenterStock ? { ...state.motoCenterStock } : getDefaultStockMap();
  for (const item of params.items) {
    if (item.kind === 'vehicle' && item.modelId) {
      const model = getMotoModelById(item.modelId);
      if (!model) {
        return { nextState: state, error: `Nieznany model pojazdu: ${item.title}` };
      }
      const avail = typeof stockMap[model.id] === 'number' ? stockMap[model.id] : model.initialStock;
      if (avail < item.quantity) {
        return {
          nextState: state,
          error: `Brak wystarczającej ilości na stanie magazynowym dla ${model.modelName} (dostępne: ${avail} szt.).`,
        };
      }
      stockMap[model.id] = Math.max(0, avail - item.quantity);
    }
  }

  const subtotalPln = round2(params.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0));
  const deliverySpec = getMotoDeliverySpec(params.deliveryMethod);
  const totalPln = round2(subtotalPln + deliverySpec.feePln);
  const storeName = params.storeSource === 'emobility' ? 'E-MOBILITY (emobility.pl)' : 'MOTO CENTER (motocenter.pl)';

  let next: SaveGame = { ...state, motoCenterStock: stockMap };
  let linkedLoanId: string | undefined;
  let monthlyInstallment: number | undefined;

  if (params.paymentMethod === 'bank') {
    if (
      typeof next.bankAccountBlockedUntilDate === 'string' &&
      next.bankAccountBlockedUntilDate > next.currentDate
    ) {
      return { nextState: state, error: 'Konto mBank jest zablokowane. Zapłać gotówką w salonie lub wyjaśnij blokadę.' };
    }
    const bank = typeof next.bankBalance === 'number' ? next.bankBalance : next.balance;
    if (bank < totalPln) {
      return {
        nextState: state,
        error: `Za mało środków na koncie mBank (wymagane ${formatPLN(totalPln)}, dostępne ${formatPLN(bank)}).`,
      };
    }
    next = appendBankTxLocal(
      next,
      `Zakup w ${params.storeSource === 'emobility' ? 'E-MOBILITY' : 'MOTO CENTER'}`,
      storeName,
      -totalPln
    );
  } else if (params.paymentMethod === 'cash') {
    const cash = typeof next.cashBalance === 'number' ? next.cashBalance : 0;
    if (cash < totalPln) {
      return {
        nextState: state,
        error: `Za mało gotówki w portfelu (wymagane ${formatPLN(totalPln)}, masz ${formatPLN(cash)}).`,
      };
    }
    next = { ...next, cashBalance: round2(cash - totalPln) };
  } else {
    const months = params.installmentMonths || 12;
    const check = checkInstallmentEligibility(next, totalPln);
    if (!check.ok) {
      return { nextState: state, error: check.error };
    }
    const apr = computeInstallmentApr(months, next.creditScore || 600);
    monthlyInstallment = calculateMonthlyInstallment(totalPln, apr, months);
    linkedLoanId = uid('mloan');
    const newLoan: BankLoan = {
      id: linkedLoanId,
      productId: 'auto_cash',
      name: `Raty ${params.storeSource === 'emobility' ? 'E-MOBILITY' : 'MOTO CENTER'} (${months} mies.)`,
      lender: 'mBank Raty Moto',
      principal: totalPln,
      apr,
      monthlyInstallment,
      totalMonths: months,
      remainingMonths: months,
      remainingBalance: totalPln,
      startDate: next.currentDate,
      nextDueDate: addMonthsISO(next.currentDate, 1),
      missedPayments: 0,
      penaltyAccrued: 0,
      status: 'active',
    };
    next = { ...next, bankLoans: [...(next.bankLoans || []), newLoan] };
  }

  const orderedTotalMinutes = next.currentTimeMinutes || 480;
  const isImmediatePickup = params.deliveryMethod === 'pickup';
  const orderNumber = `${params.storeSource === 'emobility' ? 'EM' : 'MC'}-${Math.floor(100000 + Math.random() * 899999)}`;

  const order: MotoOrderRecord = {
    id: uid('mord'),
    orderNumber,
    storeSource: params.storeSource,
    storeName,
    items: params.items,
    subtotalPln,
    deliveryMethod: params.deliveryMethod,
    deliveryLabel: deliverySpec.label,
    deliveryFeePln: deliverySpec.feePln,
    totalPln,
    paymentMethod: params.paymentMethod,
    installmentMonths: params.paymentMethod === 'installments' ? (params.installmentMonths || 12) : undefined,
    monthlyInstallmentPln: monthlyInstallment,
    status: isImmediatePickup ? 'Dostarczone' : 'Opłacone',
    orderedDate: next.currentDate,
    orderedTotalMinutes,
    estimatedDeliveryTotalMinutes: deliverySpec.etaMinutes,
    deliveredDate: isImmediatePickup ? next.currentDate : undefined,
    vehiclesGranted: isImmediatePickup,
  };

  if (isImmediatePickup) {
    next = grantOrderAssetsToPlayer(next, order, linkedLoanId);
  }

  if (params.clearStoreCart) {
    next = {
      ...next,
      motoCart: (next.motoCart || []).filter((c) => c.storeSource !== params.storeSource),
    };
  }

  next = {
    ...next,
    motoOrders: [order, ...(next.motoOrders || [])].slice(0, 80),
  };

  next = appendEventLocal(
    next,
    isImmediatePickup ? `Odbiór w ${storeName}` : `Zamówienie ${orderNumber} w ${storeName}`,
    isImmediatePickup
      ? `Odebrałeś zamówienie o wartości ${formatPLN(totalPln)} — pojazdy czekają już w Twoim garażu!`
      : `Zamówienie ${orderNumber} (${formatPLN(totalPln)}) opłacone. Status: ${order.status} (${deliverySpec.etaLabel}).`,
    'positive',
    params.paymentMethod === 'installments' ? 0 : -totalPln
  );

  return {
    nextState: next,
    order,
    message: isImmediatePickup
      ? `Zakup zrealizowany! Pojazdy zostały zaparkowane w Twoim garażu (${orderNumber}).`
      : `Zamówienie ${orderNumber} przyjęte! Przesyłka (${deliverySpec.etaLabel}) dotrze automatycznie w trakcie upływu czasu.`,
  };
}

function grantOrderAssetsToPlayer(state: SaveGame, order: MotoOrderRecord, linkedLoanId?: string): SaveGame {
  let ownedCars = [...(state.ownedCars || [])];
  let ownedAccessories = [...(state.ownedMotoAccessories || [])];
  let firstAddedCarId: string | null = null;

  for (const item of order.items) {
    for (let q = 0; q < item.quantity; q++) {
      if (item.kind === 'accessory' && item.accessoryId) {
        if (!ownedAccessories.includes(item.accessoryId)) {
          ownedAccessories.push(item.accessoryId);
        }
      } else if (item.kind === 'vehicle' && item.modelId) {
        const model = getMotoModelById(item.modelId);
        if (!model) continue;
        const build = item.configSnapshot || computeMotoConfigSpecs(model);
        const owned = buildOwnedCarFromMotoBuild(state, build, 'showroom', {
          pricePaid: item.unitPrice,
          paymentMethod: order.paymentMethod,
          linkedLoanId,
        });
        ownedCars = [owned, ...ownedCars];
        if (!firstAddedCarId) firstAddedCarId = owned.id;
      }
    }
  }

  return {
    ...state,
    ownedCars,
    ownedMotoAccessories: ownedAccessories,
    selectedCarId: state.selectedCarId || firstAddedCarId,
  };
}

export function cancelMotoOrder(state: SaveGame, orderId: string): { nextState: SaveGame; error?: string; message?: string } {
  const order = (state.motoOrders || []).find((o) => o.id === orderId);
  if (!order) return { nextState: state, error: 'Nie znaleziono zamówienia.' };
  if (order.status === 'Wysłane' || order.status === 'Dostarczone' || order.status === 'Anulowane') {
    return {
      nextState: state,
      error: `Nie można anulować zamówienia o statusie: ${order.status}.`,
    };
  }

  let next: SaveGame = {
    ...state,
    motoOrders: (state.motoOrders || []).map((o) =>
      o.id === orderId ? { ...o, status: 'Anulowane' as MotoOrderStatus } : o
    ),
  };

  if (order.paymentMethod === 'bank' || order.paymentMethod === 'cash') {
    next = appendBankTxLocal(next, `Zwrot za anulowane zamówienie ${order.orderNumber}`, order.storeName, order.totalPln);
  }
  return {
    nextState: next,
    message: `Zamówienie ${order.orderNumber} anulowane. Zwrot ${formatPLN(order.totalPln)} zaksięgowany na mBank.`,
  };
}

export function generateMotoUsedListings(currentDate: string, count = 14): MotoUsedListing[] {
  const pool = MOTO_CATALOG.filter((m) => m.category !== 'escooter' || Math.random() < 0.35);
  const sellers = ['Kamil Moto', 'Piotr G.', 'Damian Racing', 'Marek_Enduro', 'Oskar K.', 'AutoMoto Komis Warszawa', 'Karol B.', 'Tomek Cross', 'Salon Moto-Used', 'Adrian S.'];
  const cities = ['Warszawa', 'Piaseczno', 'Pruszków', 'Radom', 'Łódź', 'Otwock', 'Legionowo', 'Wołomin'];
  const accidents: MotoUsedListing['accidentHistory'][] = [
    'Bezwypadkowy',
    'Bezwypadkowy',
    'Bezwypadkowy',
    'Po małym szlifie / przewrotce',
    'Naprawiany powypadkowy',
  ];

  const out: MotoUsedListing[] = [];
  for (let i = 0; i < count; i++) {
    const model = pool[Math.floor(Math.random() * pool.length)];
    const year = 2018 + Math.floor(Math.random() * 8); // 2018..2025
    const ageYrs = Math.max(1, 2026 - year);
    const engineOpts = model.engineOptions || [];
    const chosenEngine =
      engineOpts.length > 0 ? engineOpts[Math.floor(Math.random() * engineOpts.length)] : model.defaultEngine;
    const color = model.colors[Math.floor(Math.random() * model.colors.length)] || model.colors[0];

    const build = computeMotoConfigSpecs(model, {
      engineVariantId: chosenEngine?.id,
      colorId: color?.id,
      year,
    });

    const isOffroad = ['quad', 'cross_budget', 'motocross', 'enduro', 'electric_cross'].includes(model.category);
    const mileageKm =
      model.category === 'escooter'
        ? 350 + Math.floor(Math.random() * 2800)
        : isOffroad
          ? 600 + ageYrs * (400 + Math.floor(Math.random() * 700))
          : 2400 + ageYrs * (2200 + Math.floor(Math.random() * 3500));
    const motohours = isOffroad && !model.isElectric ? 28 + ageYrs * (18 + Math.floor(Math.random() * 26)) : undefined;
    const batteryHealthPct = model.isElectric ? clamp(100 - ageYrs * 3 - Math.floor(Math.random() * 7), 74, 98) : undefined;

    const accident = accidents[Math.floor(Math.random() * accidents.length)];
    const techScore = clamp(
      95 - ageYrs * 3 - (accident === 'Naprawiany powypadkowy' ? 14 : accident === 'Po małym szlifie / przewrotce' ? 6 : 0) - Math.floor(Math.random() * 10),
      52,
      98
    );
    const visualScore = clamp(techScore + Math.floor(Math.random() * 9) - 4, 48, 99);
    const conditionLabel: MotoUsedListing['conditionLabel'] =
      techScore >= 90
        ? 'Idealny'
        : techScore >= 80
          ? 'Bardzo dobry'
          : techScore >= 68
            ? 'Dobry'
            : 'Do regulacji / serwisu';

    const depreciation = Math.max(0.42, 0.9 - ageYrs * 0.065 - (accident === 'Naprawiany powypadkowy' ? 0.14 : 0));
    const askPrice = Math.max(850, Math.round((build.totalPrice * depreciation) / 50) * 50);
    const minPrice = Math.max(700, Math.round((askPrice * (0.84 + Math.random() * 0.08)) / 50) * 50);

    out.push({
      id: uid('mused'),
      modelId: model.id,
      storeSource: model.storeSource,
      motoCategory: model.category,
      title: `${model.modelName} (${year})`,
      brand: model.brand,
      year,
      isElectric: model.isElectric,
      displacementCc: build.displacementCc,
      strokeType: build.strokeType,
      hp: build.hp,
      kw: build.kw,
      mileageKm,
      motohours,
      batteryHealthPct,
      conditionLabel,
      technicalScorePct: techScore,
      visualScorePct: visualScore,
      ownersCount: Math.min(4, 1 + Math.floor(ageYrs / 2)),
      accidentHistory: accident,
      documentsStatus: build.canRegisterInPoland
        ? 'Dowód rej. PL + Karta pojazdu + Ważny przegląd i OC'
        : model.category === 'escooter'
          ? 'Dowód zakupu + Karta gwarancyjna'
          : 'Umowa kupna-sprzedaży + Faktura zakupu (pojazd terenowy bez homologacji)',
      hasHomologation: build.hasHomologation,
      homologationCategory: build.homologationCategory,
      canRegisterInPoland: build.canRegisterInPoland,
      requiredLicense: build.requiredLicense,
      colorName: build.colorName,
      colorHex: build.colorHex,
      originalPrice: askPrice,
      currentPrice: askPrice,
      minAcceptablePrice: minPrice,
      negotiatedRounds: 0,
      sellerName: sellers[Math.floor(Math.random() * sellers.length)],
      city: cities[Math.floor(Math.random() * cities.length)],
      postedDate: addDaysISO(currentDate, -Math.floor(Math.random() * 14)),
      description: `${model.modelName} z ${year} roku w kolorze ${build.colorName}. ${
        model.isElectric
          ? `Kondycja baterii SOH: ${batteryHealthPct}%. Ładowarka w komplecie.`
          : `${build.displacementCc} cm³ (${build.strokeType}), regularnie serwisowany${motohours ? `, ok. ${motohours} mth` : ''}.`
      } Stan: ${conditionLabel.toLowerCase()}, ${accident.toLowerCase()}.`,
    });
  }
  return out;
}

export function negotiateMotoUsedPrice(
  state: SaveGame,
  listingId: string,
  proposedPrice: number
): { nextState: SaveGame; accepted: boolean; reply: string } {
  const listings = state.motoUsedListings || [];
  const item = listings.find((l) => l.id === listingId);
  if (!item) return { nextState: state, accepted: false, reply: 'Ogłoszenie jest już nieaktualne.' };

  const cleanOffer = Math.round(proposedPrice);
  if (cleanOffer >= item.currentPrice) {
    return { nextState: state, accepted: true, reply: `Cena ${formatPLN(item.currentPrice)} jest już zaakceptowana — możesz kupić pojazd od razu!` };
  }
  if (item.negotiatedRounds >= 3) {
    return { nextState: state, accepted: false, reply: `Sprzedający ${item.sellerName}: „To już ostateczna cena ${formatPLN(item.currentPrice)}, niżej nie zejdę.”` };
  }

  let nextPrice = item.currentPrice;
  let accepted = false;
  let reply = '';

  if (cleanOffer >= item.minAcceptablePrice) {
    nextPrice = cleanOffer;
    accepted = true;
    reply = `Sprzedający ${item.sellerName}: „Zgoda! Możemy dobić targu za ${formatPLN(nextPrice)}. Kliknij Kup teraz.”`;
  } else if (cleanOffer >= item.minAcceptablePrice * 0.88) {
    nextPrice = Math.max(item.minAcceptablePrice, Math.round(((item.currentPrice + item.minAcceptablePrice) / 2) / 50) * 50);
    reply = `Sprzedający ${item.sellerName}: „Trochę za nisko, ale mogę zejść do ${formatPLN(nextPrice)}. Co Ty na to?”`;
  } else {
    reply = `Sprzedający ${item.sellerName}: „Bez żartów — za tyle nie oddam! Minimum rozważę okolice ${formatPLN(Math.round((item.minAcceptablePrice * 1.04) / 50) * 50)}.”`;
  }

  const nextState: SaveGame = {
    ...state,
    motoUsedListings: listings.map((l) =>
      l.id === listingId ? { ...l, currentPrice: nextPrice, negotiatedRounds: l.negotiatedRounds + 1 } : l
    ),
  };
  return { nextState, accepted, reply };
}

export function buyMotoUsedVehicle(
  state: SaveGame,
  listingId: string,
  paymentMethod: 'bank' | 'cash'
): { nextState: SaveGame; error?: string; message?: string } {
  const listings = state.motoUsedListings || [];
  const listing = listings.find((l) => l.id === listingId);
  if (!listing) return { nextState: state, error: 'To ogłoszenie nie jest już dostępne.' };

  const model = getMotoModelById(listing.modelId);
  if (!model) return { nextState: state, error: 'Błąd modelu pojazdu.' };

  const price = listing.currentPrice;
  let next = { ...state };
  if (paymentMethod === 'bank') {
    const bank = typeof next.bankBalance === 'number' ? next.bankBalance : next.balance;
    if (bank < price) return { nextState: state, error: `Za mało środków w mBank (brakuje ${formatPLN(price - bank)}).` };
    next = appendBankTxLocal(next, `Zakup używanego pojazdu: ${listing.title}`, listing.sellerName, -price);
  } else {
    const cash = typeof next.cashBalance === 'number' ? next.cashBalance : 0;
    if (cash < price) return { nextState: state, error: `Za mało gotówki (brakuje ${formatPLN(price - cash)}).` };
    next = { ...next, cashBalance: round2(cash - price) };
  }

  const baseBuild = computeMotoConfigSpecs(model, {
    colorId: model.colors.find((c) => c.name === listing.colorName)?.id || model.defaultColorId,
    year: listing.year,
    engineVariantId:
      model.engineOptions?.find((e) => e.displacementCc === listing.displacementCc)?.id ||
      model.defaultEngine?.id,
  });

  const owned = buildOwnedCarFromMotoBuild(next, baseBuild, 'olx', {
    mileageKm: listing.mileageKm,
    motohours: listing.motohours,
    batteryHealthPct: listing.batteryHealthPct,
    technicalPct: listing.technicalScorePct,
    pricePaid: price,
    paymentMethod,
    accidents: listing.accidentHistory,
    ownersCount: listing.ownersCount,
  });

  next = {
    ...next,
    ownedCars: [owned, ...(next.ownedCars || [])],
    motoUsedListings: listings.filter((l) => l.id !== listingId),
    selectedCarId: next.selectedCarId || owned.id,
  };

  next = appendEventLocal(
    next,
    `Zakup pojazdu używanego: ${listing.title}`,
    `Kupiłeś ${listing.title} od ${listing.sellerName} (${listing.city}) za ${formatPLN(price)}. Pojazd trafił do Garażu.`,
    'positive',
    -price
  );

  return {
    nextState: next,
    message: `Kupiłeś ${listing.title} za ${formatPLN(price)}! Pojazd czeka w Twoim Garażu.`,
  };
}

export function startMotoServiceOrder(
  state: SaveGame,
  params: {
    carId: string;
    serviceType: MotoServiceTypeId;
    paymentMethod: 'bank' | 'cash';
    swapTargetEngineId?: string;
  }
): { nextState: SaveGame; error?: string; message?: string } {
  const car = (state.ownedCars || []).find((c) => c.id === params.carId);
  if (!car || !car.motoSpec) {
    return { nextState: state, error: 'Wybierz motocykl, quad, cross lub hulajnogę z Garażu.' };
  }
  const activeForCar = (state.motoServiceOrders || []).some(
    (o) => o.carId === params.carId && o.status === 'in_progress'
  );
  if (activeForCar) {
    return { nextState: state, error: 'Ten pojazd jest już w trakcie obsługi w serwisie MOTO CENTER.' };
  }

  const svcSpec = MOTO_SERVICE_CATALOG.find((s) => s.id === params.serviceType);
  if (!svcSpec) return { nextState: state, error: 'Nieznana usługa serwisowa.' };
  if (svcSpec.appliesTo === 'ev' && !car.motoSpec.isElectric) {
    return { nextState: state, error: 'Ta usługa dotyczy wyłącznie pojazdów elektrycznych EV.' };
  }
  if (svcSpec.appliesTo === 'ice' && car.motoSpec.isElectric) {
    return { nextState: state, error: 'Ta usługa dotyczy wyłącznie pojazdów spalinowych.' };
  }

  let price = svcSpec.basePricePln;
  let swapData: Partial<MotoServiceOrder> = {};
  let serviceLabel = svcSpec.name;

  if (params.serviceType === 'engine_swap') {
    const swaps = getAvailableEngineSwapsForMoto(
      car.motoSpec.modelId,
      car.motoSpec.displacementCc,
      car.motoSpec.strokeType
    );
    const chosen = swaps.find((s) => s.option.id === params.swapTargetEngineId);
    if (!chosen) {
      return { nextState: state, error: 'Wybierz kompatybilny silnik z listy dostępnych jednostek dla tej ramy.' };
    }
    price = chosen.swapPricePln;
    serviceLabel = `Swap silnika -> ${chosen.option.label}`;
    swapData = {
      swapTargetEngineLabel: chosen.option.label,
      swapTargetCc: chosen.option.displacementCc,
      swapTargetStroke: chosen.option.strokeType,
      swapTargetHp: chosen.option.hp,
      swapTargetKw: chosen.option.kw,
      swapTargetTopSpeedKmh: chosen.option.topSpeedKmh,
      swapTargetHomologation: {
        hasHomologation: chosen.option.hasHomologation,
        category: chosen.option.homologationCategory,
        canRegister: chosen.option.canRegisterInPoland,
        license: chosen.option.requiredLicense,
      },
    };
  }

  let next = { ...state };
  if (params.paymentMethod === 'bank') {
    const bank = typeof next.bankBalance === 'number' ? next.bankBalance : next.balance;
    if (bank < price) return { nextState: state, error: `Za mało środków w mBank (wymagane ${formatPLN(price)}).` };
    next = appendBankTxLocal(next, `Serwis MOTO CENTER: ${serviceLabel}`, 'MOTO CENTER Serwis', -price);
  } else {
    const cash = typeof next.cashBalance === 'number' ? next.cashBalance : 0;
    if (cash < price) return { nextState: state, error: `Za mało gotówki (wymagane ${formatPLN(price)}).` };
    next = { ...next, cashBalance: round2(cash - price) };
  }

  const order: MotoServiceOrder = {
    id: uid('msvc'),
    carId: car.id,
    vehicleLabel: `${car.config.brand} ${car.config.modelName}`,
    serviceType: params.serviceType,
    serviceLabel,
    costPaid: price,
    durationMinutes: svcSpec.durationMinutes,
    remainingMinutes: svcSpec.durationMinutes,
    startedDate: next.currentDate,
    status: 'in_progress',
    ...swapData,
  };

  next = {
    ...next,
    motoServiceOrders: [order, ...(next.motoServiceOrders || [])].slice(0, 60),
  };

  return {
    nextState: next,
    message: `Zlecenie serwisowe „${serviceLabel}” przyjęte (${svcSpec.durationMinutes} min). Koszt: ${formatPLN(price)}.`,
  };
}

export function tickMotoOrdersAndServices(
  state: SaveGame,
  minutesElapsed: number
): { nextState: SaveGame; highlights: string[] } {
  if (minutesElapsed <= 0) return { nextState: state, highlights: [] };

  let next = state;
  const highlights: string[] = [];

  // 1. Advance online delivery statuses
  const prevOrders = state.motoOrders || [];
  if (prevOrders.length > 0) {
    let anyOrderChanged = false;
    const updatedOrders: MotoOrderRecord[] = [];
    for (const ord of prevOrders) {
      if (ord.status === 'Dostarczone' || ord.status === 'Anulowane') {
        updatedOrders.push(ord);
        continue;
      }
      const eta = Math.max(1, ord.estimatedDeliveryTotalMinutes || 1440);
      const nextRemaining = Math.max(0, (ord.estimatedDeliveryTotalMinutes || 0) - minutesElapsed);
      // Track elapsed progress via a lightweight remaining check: we compute elapsed fraction from eta
      // Store remaining minutes inside estimatedDeliveryTotalMinutes? Better: compute from orderedDate vs eta!
      // Wait: let's keep it deterministic using remaining countdown if we reduce remaining, or compare fraction:
      const prevFrac = 1 - clamp((ord.estimatedDeliveryTotalMinutes - minutesElapsed) / eta, 0, 1);
      // Wait: to avoid shrinking eta every tick, let's compute target total elapsed using orderedTotalMinutes + day diff!
      void nextRemaining;
      void prevFrac;

      // Clean deterministic calculation: how many total minutes have elapsed since order?
      const dayDiff = Math.max(0, Math.round((Date.parse(next.currentDate) - Date.parse(ord.orderedDate)) / 86400000));
      const elapsedSinceOrder = dayDiff * 1440 + (next.currentTimeMinutes || 0) - ord.orderedTotalMinutes;
      const frac = clamp(elapsedSinceOrder / eta, 0, 2);

      let nextStatus: MotoOrderStatus = ord.status;
      if (frac >= 1) {
        nextStatus = 'Dostarczone';
      } else if (frac >= 0.55) {
        nextStatus = 'Wysłane';
      } else if (frac >= 0.2) {
        nextStatus = 'Przygotowywane';
      }

      if (nextStatus !== ord.status) {
        anyOrderChanged = true;
        if (nextStatus === 'Dostarczone') {
          if (!ord.vehiclesGranted) {
            next = grantOrderAssetsToPlayer(next, ord);
            highlights.push(`📦 Dostarczono zamówienie ${ord.orderNumber} ze sklepu ${ord.storeName} — sprawdź Garaż!`);
          }
          updatedOrders.push({
            ...ord,
            status: 'Dostarczone',
            deliveredDate: next.currentDate,
            vehiclesGranted: true,
          });
        } else {
          updatedOrders.push({ ...ord, status: nextStatus });
        }
      } else {
        updatedOrders.push(ord);
      }
    }
    if (anyOrderChanged) {
      next = { ...next, motoOrders: updatedOrders };
    }
  }

  // 2. Advance active Moto Service & Engine Swap orders
  const prevServices = next.motoServiceOrders || [];
  if (prevServices.some((s) => s.status === 'in_progress')) {
    let ownedCars = [...(next.ownedCars || [])];
    const updatedServices: MotoServiceOrder[] = [];

    for (const svc of prevServices) {
      if (svc.status !== 'in_progress') {
        updatedServices.push(svc);
        continue;
      }
      const rem = Math.max(0, svc.remainingMinutes - minutesElapsed);
      if (rem > 0) {
        updatedServices.push({ ...svc, remainingMinutes: rem });
        continue;
      }

      // Service completed! Apply effects to vehicle
      ownedCars = ownedCars.map((car) => {
        if (car.id !== svc.carId || !car.motoSpec) return car;
        const ms = { ...car.motoSpec };
        let nextTech = car.techPct ?? 90;
        let nextInspect = car.inspectionValidUntilDate;
        let nextConfig = { ...car.config };
        let nextDisplacement = car.displacementCc;
        let nextPlate = car.plateNumber;
        let nextValue = car.currentValue;

        if (svc.serviceType === 'oil_filter') {
          ms.oilConditionPct = 100;
          nextTech = clamp(nextTech + 8, 0, 100);
        } else if (svc.serviceType === 'tires') {
          ms.tireConditionPct = 100;
          nextTech = clamp(nextTech + 10, 0, 100);
        } else if (svc.serviceType === 'brakes') {
          ms.brakeConditionPct = 100;
          nextTech = clamp(nextTech + 9, 0, 100);
        } else if (svc.serviceType === 'suspension') {
          nextTech = clamp(nextTech + 12, 0, 100);
        } else if (svc.serviceType === 'engine_overhaul') {
          ms.oilConditionPct = 100;
          nextTech = 100;
          ms.motohours = Math.max(0, Math.round((ms.motohours || 0) * 0.35));
        } else if (svc.serviceType === 'battery_replace') {
          ms.batteryHealthPct = 100;
          nextTech = clamp(nextTech + 12, 0, 100);
          nextValue = round2(nextValue * 1.1);
        } else if (svc.serviceType === 'charger_repair') {
          ms.chargerFault = false;
        } else if (svc.serviceType === 'diagnostics') {
          nextTech = clamp(nextTech + 4, 0, 100);
        } else if (svc.serviceType === 'tech_inspection') {
          nextInspect = addMonthsISO(next.currentDate, 12);
        } else if (svc.serviceType === 'engine_swap' && svc.swapTargetCc && svc.swapTargetHp) {
          const prevLabel = `${ms.displacementCc || 0} cm³ (${ms.strokeType || '4T'}, ${ms.hp} KM)`;
          const swapEntry = {
            id: uid('swap'),
            date: next.currentDate,
            fromLabel: prevLabel,
            toLabel: svc.swapTargetEngineLabel || `${svc.swapTargetCc} cm³`,
            fromCc: ms.displacementCc || 0,
            toCc: svc.swapTargetCc,
            fromHp: ms.hp,
            toHp: svc.swapTargetHp,
            costPaid: svc.costPaid,
            note: `Wpis w dokumentacji pojazdu: zmiana pojemności ${ms.displacementCc || '?'} -> ${svc.swapTargetCc} cm³`,
          };
          ms.engineSwapHistory = [swapEntry, ...(ms.engineSwapHistory || [])];
          ms.displacementCc = svc.swapTargetCc;
          ms.strokeType = svc.swapTargetStroke || ms.strokeType;
          ms.hp = svc.swapTargetHp;
          ms.kw = svc.swapTargetKw || Math.round((svc.swapTargetHp / 1.3596) * 10) / 10;
          ms.topSpeedKmh = svc.swapTargetTopSpeedKmh || ms.topSpeedKmh;
          if (svc.swapTargetHomologation) {
            ms.hasHomologation = svc.swapTargetHomologation.hasHomologation;
            ms.homologationCategory = svc.swapTargetHomologation.category;
            ms.canRegisterInPoland = svc.swapTargetHomologation.canRegister;
            ms.requiredLicense = svc.swapTargetHomologation.license;
            if (svc.swapTargetHomologation.canRegister && nextPlate === 'OFF-ROAD') {
              nextPlate = generatePolishPlate();
            }
          }
          ms.documentsIssued = [
            ...(ms.documentsIssued || []).filter((d) => !d.startsWith('Aktualizacja po swapie')),
            `Aktualizacja po swapie silnika: ${svc.swapTargetCc} cm³ (${ms.hp} KM · kat. ${ms.requiredLicense})`,
          ];
          nextDisplacement = svc.swapTargetCc;
          nextConfig = {
            ...nextConfig,
            hp: Math.round(svc.swapTargetHp),
            displacementCc: svc.swapTargetCc,
            trimName: svc.swapTargetEngineLabel || nextConfig.trimName,
            engineLabel: svc.swapTargetEngineLabel || nextConfig.engineLabel,
          };
          nextTech = 100;
          nextValue = round2(nextValue + svc.costPaid * 0.55);
        }

        ms.lastServiceDate = next.currentDate;
        return {
          ...car,
          config: nextConfig,
          displacementCc: nextDisplacement,
          plateNumber: nextPlate,
          techPct: nextTech,
          technicalCondition: (nextTech >= 92 ? 'Bardzo dobry' : nextTech >= 75 ? 'Dobry' : 'Przeciętny') as VehicleConditionGrade,
          inspectionValidUntilDate: nextInspect,
          currentValue: nextValue,
          motoSpec: ms,
        };
      });

      highlights.push(`🔧 Serwis MOTO CENTER zakończony: ${svc.vehicleLabel} — ${svc.serviceLabel}`);
      updatedServices.push({
        ...svc,
        remainingMinutes: 0,
        status: 'completed',
        completedDate: next.currentDate,
      });
    }

    next = {
      ...next,
      ownedCars,
      motoServiceOrders: updatedServices,
    };
  }

  return { nextState: next, highlights };
}
