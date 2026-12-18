import { formatPLN } from './catalog';
import { applyHappinessDelta } from './happiness';
import { HIDING_ALLEYS, MC_DX, MC_DY } from './liveWorld';
import type {
  PlayerNewsArticle,
  PlayerSafeState,
  RobberyReportRecord,
  SafeTierId,
  SaveGame,
} from './types';

// ============================================================================
// 1. PURCHASABLE SAFES (VARIOUS CASH CAPACITIES — IMMUNE TO NIGHT MUGGINGS)
// ============================================================================

export interface SafeTierSpec {
  id: SafeTierId;
  name: string;
  classLabel: string;
  price: number;
  maxCashCapacity: number;
  icon: string;
  description: string;
  accentClass: string;
}

export const SAFE_CATALOG: SafeTierSpec[] = [
  {
    id: 'safe_mini',
    name: 'Sejf Domowy Mini',
    classLabel: 'Klasa S1',
    price: 1490,
    maxCashCapacity: 25_000,
    icon: '🔒',
    description: 'Kompaktowy stalowy sejf do szafy. Idealny na drobne oszczędności i bezpieczne schowanie gotówki na noc.',
    accentClass: 'border-slate-500/60',
  },
  {
    id: 'safe_medium',
    name: 'Sejf Pancerny Średni',
    classLabel: 'Klasa S2',
    price: 5900,
    maxCashCapacity: 100_000,
    icon: '🔐',
    description: 'Wzmocniona kaseta z zamkiem elektronicznym. Chroni gotówkę przed kradzieżą i nocnymi napadami.',
    accentClass: 'border-sky-500/60',
  },
  {
    id: 'safe_large',
    name: 'Duży Sejf Gabinetowy',
    classLabel: 'Klasa I',
    price: 22500,
    maxCashCapacity: 500_000,
    icon: '🛡️',
    description: 'Ciężki sejf wieloryglowy do mieszkania lub biura. Pomieści aż pół miliona złotych poza portfelem.',
    accentClass: 'border-emerald-500/60',
  },
  {
    id: 'safe_vault',
    name: 'Skarbiec Domowy Titan',
    classLabel: 'Klasa III',
    price: 79000,
    maxCashCapacity: 2_000_000,
    icon: '🏦',
    description: 'Najwyższy poziom zabezpieczenia pancerno-ogniotrwałego. Przechowaj do 2 000 000 zł w pełnym bezpieczeństwie.',
    accentClass: 'border-amber-500/70',
  },
];

export function getSafeSpecById(id: SafeTierId | null | undefined): SafeTierSpec | null {
  if (!id) return null;
  return SAFE_CATALOG.find((s) => s.id === id) ?? null;
}

export function getPlayerSafeState(save: SaveGame): PlayerSafeState {
  const s = save.safeState;
  return {
    ownedSafeId: s?.ownedSafeId ?? null,
    storedCash: Math.max(0, Math.round(s?.storedCash ?? 0)),
    purchasedAtDate: s?.purchasedAtDate,
  };
}

export function getOwnedSafeSpec(save: SaveGame): SafeTierSpec | null {
  return getSafeSpecById(getPlayerSafeState(save).ownedSafeId);
}

export function buyOrUpgradeSafe(
  save: SaveGame,
  safeId: SafeTierId,
  payMethod: 'bank' | 'cash'
): { nextState: SaveGame; message?: string; error?: string } {
  const target = getSafeSpecById(safeId);
  if (!target) return { nextState: save, error: 'Nie znaleziono wybranego sejfu.' };

  const curState = getPlayerSafeState(save);
  const curSpec = getSafeSpecById(curState.ownedSafeId);
  if (curSpec && curSpec.id === target.id) {
    return { nextState: save, error: `Posiadasz już ${target.name}.` };
  }
  if (curSpec && target.maxCashCapacity < curSpec.maxCashCapacity) {
    return { nextState: save, error: 'Masz już większy sejf o wyższej pojemności.' };
  }

  const price = target.price;
  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = save.cashBalance ?? 0;
  if (payMethod === 'bank' && bankBal < price) {
    return { nextState: save, error: `Za mało środków na koncie bankowym (potrzeba ${formatPLN(price)}).` };
  }
  if (payMethod === 'cash' && cashBal < price) {
    return { nextState: save, error: `Za mało gotówki w portfelu (potrzeba ${formatPLN(price)}).` };
  }

  const nextBank = payMethod === 'bank' ? bankBal - price : bankBal;
  const nextCash = payMethod === 'cash' ? cashBal - price : cashBal;

  const nextState: SaveGame = {
    ...save,
    balance: nextBank,
    bankBalance: nextBank,
    cashBalance: nextCash,
    safeState: {
      ownedSafeId: target.id,
      storedCash: Math.min(target.maxCashCapacity, curState.storedCash),
      purchasedAtDate: save.currentDate,
    },
    events: [
      {
        id: `evt_safe_buy_${Date.now()}`,
        date: save.currentDate,
        title: `${target.icon} Kupiono ${target.name}`,
        description: `Sejf ${target.classLabel} o pojemności do ${formatPLN(target.maxCashCapacity)} za ${formatPLN(price)}.`,
        tone: 'positive' as const,
        amount: -price,
      },
      ...(save.events || []),
    ].slice(0, 60),
  };

  return {
    nextState,
    message: curSpec
      ? `Ulepszono sejf do ${target.name} (do ${formatPLN(target.maxCashCapacity)}). Zawartość została przeniesiona!`
      : `Kupiono ${target.name}! Możesz teraz schować do ${formatPLN(target.maxCashCapacity)} gotówki.`,
  };
}

export function depositCashToSafe(
  save: SaveGame,
  rawAmount: number
): { nextState: SaveGame; message?: string; error?: string } {
  const curState = getPlayerSafeState(save);
  const spec = getSafeSpecById(curState.ownedSafeId);
  if (!spec) {
    return { nextState: save, error: 'Najpierw kup sejf, aby przechować w nim gotówkę.' };
  }

  const amount = Math.floor(rawAmount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { nextState: save, error: 'Podaj poprawną kwotę wpłaty.' };
  }

  const cashBal = Math.max(0, Math.floor(save.cashBalance ?? 0));
  if (amount > cashBal) {
    return { nextState: save, error: `Nie masz tyle gotówki w portfelu (masz ${formatPLN(cashBal)}).` };
  }

  const freeSpace = Math.max(0, spec.maxCashCapacity - curState.storedCash);
  if (freeSpace <= 0) {
    return { nextState: save, error: `Sejf jest pełny (${formatPLN(spec.maxCashCapacity)}). Ulepsz go na większy!` };
  }
  const actual = Math.min(amount, freeSpace);

  const nextState: SaveGame = {
    ...save,
    cashBalance: cashBal - actual,
    safeState: {
      ...curState,
      storedCash: curState.storedCash + actual,
    },
  };
  return {
    nextState,
    message: `Schowano ${formatPLN(actual)} do sejfu (łącznie w sejfie: ${formatPLN(curState.storedCash + actual)}).`,
  };
}

export function withdrawCashFromSafe(
  save: SaveGame,
  rawAmount: number
): { nextState: SaveGame; message?: string; error?: string } {
  const curState = getPlayerSafeState(save);
  const spec = getSafeSpecById(curState.ownedSafeId);
  if (!spec) {
    return { nextState: save, error: 'Nie posiadasz sejfu.' };
  }

  const amount = Math.floor(rawAmount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { nextState: save, error: 'Podaj poprawną kwotę wypłaty.' };
  }
  if (amount > curState.storedCash) {
    return { nextState: save, error: `W sejfie jest tylko ${formatPLN(curState.storedCash)}.` };
  }

  const nextCash = Math.max(0, Math.floor(save.cashBalance ?? 0)) + amount;
  const nextState: SaveGame = {
    ...save,
    cashBalance: nextCash,
    safeState: {
      ...curState,
      storedCash: curState.storedCash - amount,
    },
  };
  return {
    nextState,
    message: `Wyjęto ${formatPLN(amount)} z sejfu do portfela.`,
  };
}

// ============================================================================
// 2. NIGHT MUGGING & DARK CITY ZONE DETECTION
// ============================================================================

export type RobberArchetype = 'opportunist' | 'street_thug' | 'dangerous_psycho';
export type MuggingWeapon = 'knife' | 'firearm';
export type MuggingAction = 'hand_over' | 'negotiate' | 'defend' | 'flee' | 'pepper_spray';

export interface ActiveMuggingEncounter {
  id: string;
  groupSize: number; // 1 = solo, 2-3 = group
  robberType: RobberArchetype;
  weapon: MuggingWeapon;
  locationLabel: string;
  robbersDesc: string;
  demandLine: string;
  cashAtRisk: number;
  isDarkAlley: boolean;
}

export interface MuggingDefenseFactors {
  fitnessLevel: number; // 0..100
  energyLevel: number; // 0..100
  homeGymCount: number;
  hasImpairment: boolean; // meds / alcohol / street substances / comedown
  impairmentReason: string | null;
  hasPepperSpray: boolean;
  pepperSprayItemId: string | null;
  pepperSprayLabel: string | null;
  pepperSprayConsumable: boolean;
  defenseChancePct: number;
  escapeChancePct: number;
  pepperSuccessPct: number;
  pepperEnragePct: number;
  negotiateChancePct: number;
}

export interface MuggingResolutionResult {
  nextState: SaveGame;
  outcomeKind:
    | 'paid_safe'
    | 'talked_down'
    | 'talked_partial'
    | 'defended_success'
    | 'escaped_success'
    | 'spray_repelled'
    | 'injured_robbed'
    | 'spray_enraged_injured'
    | 'killed';
  headline: string;
  description: string;
  cashLost: number;
  injured: boolean;
  fatal: boolean;
  reportCreated?: RobberyReportRecord;
}

function getEpochMinutes(dateIso: string, timeMinutes: number): number {
  const parsed = Date.parse(`${dateIso}T00:00:00Z`);
  const days = Number.isFinite(parsed) ? Math.floor(parsed / 86_400_000) : 20500;
  return days * 1440 + Math.max(0, Math.floor(timeMinutes || 0));
}

function formatClock(totalMinutes: number): string {
  const wrapped = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(wrapped / 60)).padStart(2, '0');
  const mm = String(wrapped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function isNightHourForMugging(timeMinutes: number, nightFactor = 0): boolean {
  const hour = (((Math.floor(timeMinutes) % 1440) + 1440) % 1440) / 60;
  return hour >= 22 || hour < 5 || nightFactor >= 0.58;
}

/**
 * Checks whether coordinates (x, y) are inside a dark/sketchy city area suitable for a rare night mugging.
 */
export function evaluateDarkCityZone(x: number, y: number): {
  isDark: boolean;
  isAlley: boolean;
  label: string;
} {
  // 1. Inside or right next to any named dark back-alley
  for (const alley of HIDING_ALLEYS) {
    const r = alley.rect;
    if (x >= r.x - 85 && x <= r.x + r.w + 85 && y >= r.y - 85 && y <= r.y + r.h + 85) {
      return { isDark: true, isAlley: true, label: alley.name };
    }
  }

  // Convert to main-city relative coordinates (MC_DX / MC_DY offset)
  const rx = x - MC_DX;
  const ry = y - MC_DY;

  // Old concrete blocks / sketchy west district
  if (rx >= -150 && rx <= 820 && ry >= 1100 && ry <= 2200) {
    return { isDark: true, isAlley: false, label: 'Ciemne podwórko przy Starym Blokowisku' };
  }
  // Port / container docks & chop shop area
  if (rx >= 2900 && rx <= 4100 && ry >= 880 && ry <= 1450) {
    return { isDark: true, isAlley: false, label: 'Nieoświetlony rejon Portu i Kontenerów' };
  }
  // Park edges at night
  if (rx >= 2850 && rx <= 3550 && ry >= -40 && ry <= 480) {
    return { isDark: true, isAlley: false, label: 'Ciemna alejka przy Parku Miejskim' };
  }
  // Dark side streets south of far south boulevard
  if (rx >= 100 && rx <= 5400 && ry >= 1750 && ry <= 2600) {
    return { isDark: true, isAlley: false, label: 'Boczna ciemna uliczka na obrzeżach' };
  }

  return { isDark: false, isAlley: false, label: 'Miasto' };
}

export function getPepperSprayInfo(save: SaveGame): {
  hasPepperSpray: boolean;
  itemId: string | null;
  label: string | null;
  consumable: boolean;
} {
  const backpack = save.backpack || [];
  const handSpray = backpack.find((b) => b.itemId === 'pepper_spray_hand' && b.quantity > 0);
  if (handSpray) {
    return {
      hasPepperSpray: true,
      itemId: 'pepper_spray_hand',
      label: 'Ręczny gaz pieprzowy (50 ml)',
      consumable: true,
    };
  }
  const gasPistolIds = ['pistol_gas_compact', 'pistol_revolver_magnum', 'pistol_glock17_pak'];
  const eqGas = save.equippedGear?.weaponId;
  if (eqGas && gasPistolIds.includes(eqGas)) {
    return {
      hasPepperSpray: true,
      itemId: eqGas,
      label: 'Pistolet gazowy / pieprzowy',
      consumable: false,
    };
  }
  const bpGas = backpack.find((b) => gasPistolIds.includes(b.itemId) && b.quantity > 0);
  if (bpGas) {
    return {
      hasPepperSpray: true,
      itemId: bpGas.itemId,
      label: 'Pistolet gazowy / pieprzowy',
      consumable: false,
    };
  }
  return {
    hasPepperSpray: false,
    itemId: null,
    label: null,
    consumable: false,
  };
}

export function getSubstanceOrMedImpairment(save: SaveGame): {
  impaired: boolean;
  reason: string | null;
} {
  if ((save.intoxicationLevel ?? 0) >= 18) {
    return { impaired: true, reason: 'Alkohol we krwi osłabia refleks' };
  }
  const sub = save.substances;
  if (sub) {
    const hasActiveDrug =
      (sub.cannabisPhaseMinutesLeft ?? 0) > 0 ||
      Boolean(sub.cannabisEuphoriaActive) ||
      (sub.powderPhaseMinutesLeft ?? 0) > 0 ||
      Boolean(sub.powderOverdoseActive);
    const hasComedown =
      (sub.powderComedownMinutesLeft ?? 0) > 0 || Boolean(sub.wokeUpGroggyAndSad);
    if (hasActiveDrug) {
      return { impaired: true, reason: 'Działanie używek / leków obniża sprawność' };
    }
    if (hasComedown) {
      return { impaired: true, reason: 'Zjazd / skutki uboczne osłabiają organizm' };
    }
  }
  // Check if player recently took heavy painkillers/sedatives
  const recentMedEvent = (save.events || []).slice(0, 6).find(
    (e) =>
      e.date === save.currentDate &&
      /lek|ibuprofen|apap|tabletk|uspokaj|ketoprofen|benzo|syrop/i.test(`${e.title} ${e.description}`)
  );
  if (recentMedEvent) {
    return { impaired: true, reason: 'Przyjęte leki spowalniają czas reakcji' };
  }
  return { impaired: false, reason: null };
}

export function computeMuggingDefenseFactors(
  save: SaveGame,
  enc: ActiveMuggingEncounter
): MuggingDefenseFactors {
  const fitness = Math.max(0, Math.min(100, Math.round(save.fitnessLevel ?? 30)));
  const energy = Math.max(0, Math.min(100, Math.round(save.energy ?? 50)));
  const homeGymCount = (save.homeGym?.ownedIds || []).length;
  const imp = getSubstanceOrMedImpairment(save);
  const spray = getPepperSprayInfo(save);

  const groupPenalty = enc.groupSize >= 3 ? 28 : enc.groupSize === 2 ? 16 : 0;
  const weaponPenalty = enc.weapon === 'firearm' ? 24 : 9;
  const psychoPenalty =
    enc.robberType === 'dangerous_psycho' ? 18 : enc.robberType === 'street_thug' ? 7 : 0;
  const impairmentPenalty = imp.impaired ? 26 : 0;
  const lowEnergyPenalty = energy < 35 ? 24 : energy < 60 ? 10 : 0;

  const gymBonus = Math.min(34, Math.round(fitness * 0.34) + homeGymCount * 2);

  // Defense (hand-to-hand / disarm)
  const defenseChancePct = Math.max(
    6,
    Math.min(
      88,
      28 + gymBonus + Math.round((energy - 50) * 0.35) - groupPenalty - weaponPenalty - psychoPenalty - impairmentPenalty - lowEnergyPenalty
    )
  );

  // Escape / sprint away
  const escapeChancePct = Math.max(
    10,
    Math.min(
      92,
      44 + Math.round(fitness * 0.38) + Math.round((energy - 40) * 0.4) - (enc.groupSize - 1) * 10 - (enc.weapon === 'firearm' ? 18 : 4) - impairmentPenalty - lowEnergyPenalty
    )
  );

  // Pepper spray: can repel OR enrage the robber(s)!
  const pepperBase = spray.consumable ? 56 : 64;
  const pepperSuccessPct = spray.hasPepperSpray
    ? Math.max(
        22,
        Math.min(
          84,
          pepperBase - (enc.groupSize - 1) * 12 - (enc.robberType === 'dangerous_psycho' ? 16 : 0) - (imp.impaired ? 15 : 0)
        )
      )
    : 0;
  const pepperEnragePct = spray.hasPepperSpray ? 100 - pepperSuccessPct : 0;

  // Careful talking / negotiation
  const negotiateChancePct = Math.max(
    10,
    Math.min(
      76,
      (enc.robberType === 'opportunist' ? 66 : enc.robberType === 'street_thug' ? 38 : 16) -
        (enc.groupSize - 1) * 8 -
        (imp.impaired ? 12 : 0)
    )
  );

  return {
    fitnessLevel: fitness,
    energyLevel: energy,
    homeGymCount,
    hasImpairment: imp.impaired,
    impairmentReason: imp.reason,
    hasPepperSpray: spray.hasPepperSpray,
    pepperSprayItemId: spray.itemId,
    pepperSprayLabel: spray.label,
    pepperSprayConsumable: spray.consumable,
    defenseChancePct,
    escapeChancePct,
    pepperSuccessPct,
    pepperEnragePct,
    negotiateChancePct,
  };
}

export function createNightMuggingEncounter(
  save: SaveGame,
  locationLabel: string,
  isDarkAlley: boolean
): ActiveMuggingEncounter {
  const rollGroup = Math.random();
  const groupSize = rollGroup < 0.56 ? 1 : rollGroup < 0.86 ? 2 : 3;

  const rollType = Math.random();
  const robberType: RobberArchetype =
    rollType < 0.34 ? 'opportunist' : rollType < 0.78 ? 'street_thug' : 'dangerous_psycho';

  const firearmChance = robberType === 'dangerous_psycho' ? 0.52 : groupSize >= 2 ? 0.32 : 0.16;
  const weapon: MuggingWeapon = Math.random() < firearmChance ? 'firearm' : 'knife';

  const cash = Math.max(0, Math.floor(save.cashBalance ?? 0));
  const cashAtRisk = cash;

  const robbersDesc =
    groupSize === 1
      ? weapon === 'firearm'
        ? 'Zamaskowany napastnik z bronią palną'
        : 'Zakapturzony mężczyzna z nożem sprężynowym'
      : groupSize === 2
        ? weapon === 'firearm'
          ? 'Dwóch uzbrojonych napastników (broń palna)'
          : 'Dwóch mężczyzn w kapturach z nożami'
        : weapon === 'firearm'
          ? 'Grupa 3 uzbrojonych bandytów (broń palna)'
          : 'Grupa 3 agresywnych mężczyzn z nożami';

  const demandLine =
    robberType === 'dangerous_psycho'
      ? weapon === 'firearm'
        ? '„Stój, ani drgnij! Cała gotówka na ziemię, bo nie wyjdziesz stąd żywy!”'
        : '„Dawaj cały hajs z portfela, kurwa! Jeden głupi ruch i zostajesz tu na zawsze!”'
      : groupSize >= 2
        ? '„Nie szarp się, jest nas więcej. Wyciągaj całą gotówkę i idź swoją drogą.”'
        : '„Ej, stój! Pokaż co masz w portfelu. Oddaj pieniądze, to nic ci się nie stanie.”';

  return {
    id: `mug_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    groupSize,
    robberType,
    weapon,
    locationLabel,
    robbersDesc,
    demandLine,
    cashAtRisk,
    isDarkAlley,
  };
}

function appendNewsArticle(save: SaveGame, article: Omit<PlayerNewsArticle, 'id'>): PlayerNewsArticle[] {
  const newArt: PlayerNewsArticle = {
    id: `news_rob_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    ...article,
  };
  return [newArt, ...(save.newsArticles || [])].slice(0, 30);
}

function createRobberyRecord(
  save: SaveGame,
  enc: ActiveMuggingEncounter,
  cashStolen: number,
  playerInjured: boolean
): RobberyReportRecord {
  return {
    id: `rob_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    date: save.currentDate,
    timeMinutes: save.currentTimeMinutes,
    locationLabel: enc.locationLabel,
    groupSize: enc.groupSize,
    weaponUsed: enc.weapon,
    robbersDesc: enc.robbersDesc,
    cashStolen,
    playerInjured,
    reportedToPolice: false,
    status: 'unreported',
  };
}

function makeMurderCareerEnded(
  save: SaveGame,
  enc: ActiveMuggingEncounter,
  summary: string
): NonNullable<SaveGame['careerEnded']> {
  return {
    reason: 'murdered_in_robbery',
    date: save.currentDate,
    timeMinutes: save.currentTimeMinutes,
    speedKmh: 0,
    carLabel: '',
    locationLabel: enc.locationLabel,
    hadSeatbelt: false,
    killerDesc: enc.robbersDesc,
    summary,
  };
}

export function resolveMuggingAction(
  save: SaveGame,
  enc: ActiveMuggingEncounter,
  action: MuggingAction
): MuggingResolutionResult {
  const factors = computeMuggingDefenseFactors(save, enc);
  const currentCash = Math.max(0, Math.floor(save.cashBalance ?? 0));

  const consumeSprayIfNeeded = (baseSave: SaveGame): SaveGame => {
    if (action !== 'pepper_spray' || !factors.pepperSprayConsumable || !factors.pepperSprayItemId) {
      return baseSave;
    }
    const nextBp = (baseSave.backpack || [])
      .map((s) =>
        s.itemId === factors.pepperSprayItemId
          ? { ...s, quantity: Math.max(0, s.quantity - 1) }
          : s
      )
      .filter((s) => s.quantity > 0);
    return { ...baseSave, backpack: nextBp };
  };

  // --- 1. HAND OVER CASH ---
  if (action === 'hand_over') {
    const lost = currentCash;
    const report = createRobberyRecord(save, enc, lost, false);
    const hapSave = applyHappinessDelta(save, -14, 'Nocny napad rabunkowy');
    const next: SaveGame = {
      ...save,
      cashBalance: 0,
      stress: Math.min(100, (save.stress ?? 0) + 28),
      energy: Math.max(5, (save.energy ?? 50) - 8),
      happiness: hapSave.happiness,
      robberyReports: [report, ...(save.robberyReports || [])].slice(0, 20),
      newsArticles: appendNewsArticle(save, {
        date: save.currentDate,
        category: 'general',
        source: 'Kronika Miejska 24',
        title: `Nocny napad rabunkowy: ${enc.locationLabel}`,
        body: `W godzinach nocnych (${formatClock(save.currentTimeMinutes)}) w rejonie „${enc.locationLabel}” doszło do rozboju (${enc.robbersDesc.toLowerCase()}). Pokrzywdzony stracił ${formatPLN(lost)}. Policja apeluje o niechodzenie samotnie z dużą gotówką po zmroku.`,
        urgent: lost >= 2000,
      }),
      events: [
        {
          id: `evt_mug_pay_${Date.now()}`,
          date: save.currentDate,
          title: `🚨 Nocny napad (${enc.locationLabel})`,
          description: `Oddałeś ${formatPLN(lost)} gotówki, aby uniknąć obrażeń. Możesz zgłosić kradzież na 112 lub na komendzie.`,
          tone: 'negative' as const,
          amount: -lost,
        },
        ...(save.events || []),
      ].slice(0, 60),
    };
    return {
      nextState: next,
      outcomeKind: 'paid_safe',
      headline: 'Oddałeś gotówkę — uszedłeś z życiem',
      description: `Napastnicy zabrali ${formatPLN(lost)} z portfela i zniknęli w ciemności. Możesz zgłosić napad na policję (telefon 112 lub osobiście na Komendzie).`,
      cashLost: lost,
      injured: false,
      fatal: false,
      reportCreated: report,
    };
  }

  // --- 2. NEGOTIATE / TALK CAREFULLY ---
  if (action === 'negotiate') {
    const roll = Math.random() * 100;
    if (roll < factors.negotiateChancePct) {
      if (enc.robberType === 'opportunist' && Math.random() < 0.45) {
        const next: SaveGame = {
          ...save,
          stress: Math.min(100, (save.stress ?? 0) + 12),
          events: [
            {
              id: `evt_mug_talk_ok_${Date.now()}`,
              date: save.currentDate,
              title: `🗣️ Nocny napad (${enc.locationLabel})`,
              description: 'Spokojną rozmową przekonałeś rabusia, żeby odpuścił. Zachowałeś całą gotówkę!',
              tone: 'positive' as const,
            },
            ...(save.events || []),
          ].slice(0, 60),
        };
        return {
          nextState: next,
          outcomeKind: 'talked_down',
          headline: 'Udało się dogadać bez strat',
          description: 'Zachowałeś zimną krew i spokojnym tonem ostudziłeś sytuację. Napastnik uznał, że nie warto ryzykować i odszedł.',
          cashLost: 0,
          injured: false,
          fatal: false,
        };
      }
      const lost = Math.round(currentCash * 0.35);
      const report = createRobberyRecord(save, enc, lost, false);
      const next: SaveGame = {
        ...save,
        cashBalance: Math.max(0, currentCash - lost),
        stress: Math.min(100, (save.stress ?? 0) + 18),
        robberyReports: [report, ...(save.robberyReports || [])].slice(0, 20),
        newsArticles: appendNewsArticle(save, {
          date: save.currentDate,
          category: 'general',
          source: 'Kronika Miejska 24',
          title: `Wymuszenie w nocy (${enc.locationLabel})`,
          body: `Mieszkaniec miasta został zatrzymany w nocy przez ${enc.groupSize === 1 ? 'napastnika' : 'grupę napastników'} (${enc.locationLabel}). Zdołał oddać jedynie część gotówki (${formatPLN(lost)}) i bezpiecznie się oddalić.`,
        }),
        events: [
          {
            id: `evt_mug_talk_part_${Date.now()}`,
            date: save.currentDate,
            title: `🗣️ Nocny napad (${enc.locationLabel})`,
            description: `Wynegocjowałeś oddanie tylko części kwoty (${formatPLN(lost)}).`,
            tone: 'warning' as const,
            amount: -lost,
          },
          ...(save.events || []),
        ].slice(0, 60),
      };
      return {
        nextState: next,
        outcomeKind: 'talked_partial',
        headline: 'Dogadałeś się — oddałeś tylko część gotówki',
        description: `Udało się złagodzić agresję. Oddałeś ${formatPLN(lost)} i zachowałeś resztę (${formatPLN(Math.max(0, currentCash - lost))}).`,
        cashLost: lost,
        injured: false,
        fatal: false,
        reportCreated: report,
      };
    }

    // Wrong robber — escalated!
    const fatalChance =
      enc.robberType === 'dangerous_psycho'
        ? enc.weapon === 'firearm'
          ? 0.42
          : 0.28
        : enc.weapon === 'firearm'
          ? 0.18
          : 0.09;
    if (Math.random() < fatalChance) {
      const summary = `Podczas nocnego napadu w rejonie „${enc.locationLabel}” próba rozmowy rozwścieczyła napastnika (${enc.robbersDesc}). ${enc.weapon === 'firearm' ? 'Padł strzał z bliskiej odległości.' : 'Napastnik zadał śmiertelny cios nożem.'} ${save.playerName} zmarł(a) na miejscu.`;
      return {
        nextState: {
          ...save,
          cashBalance: 0,
          careerEnded: makeMurderCareerEnded(save, enc, summary),
        },
        outcomeKind: 'killed',
        headline: '☠️ Nie żyjesz — napad zakończył się tragicznie',
        description: summary,
        cashLost: currentCash,
        injured: true,
        fatal: true,
      };
    }

    const report = createRobberyRecord(save, enc, currentCash, true);
    const hapSave = applyHappinessDelta(save, -24, 'Brutalny napad nocą');
    const next: SaveGame = {
      ...save,
      cashBalance: 0,
      energy: Math.max(5, (save.energy ?? 50) - 38),
      restLevel: Math.max(5, (save.restLevel ?? 50) - 26),
      stress: Math.min(100, (save.stress ?? 0) + 46),
      happiness: hapSave.happiness,
      robberyReports: [report, ...(save.robberyReports || [])].slice(0, 20),
      newsArticles: appendNewsArticle(save, {
        date: save.currentDate,
        category: 'general',
        source: 'Kronika Policyjna 24',
        title: `Brutalny napad nocą w rejonie „${enc.locationLabel}”`,
        body: `O godzinie ${formatClock(save.currentTimeMinutes)} doszło do brutalnego rozboju z użyciem ${enc.weapon === 'firearm' ? 'broni palnej' : 'noża'}. Pokrzywdzony został ranny i stracił ${formatPLN(currentCash)}.`,
        urgent: true,
      }),
      events: [
        {
          id: `evt_mug_hurt_${Date.now()}`,
          date: save.currentDate,
          title: `🩸 Brutalny napad (${enc.locationLabel})`,
          description: `Rozmowa rozwścieczyła napastników. Zostałeś ranny i straciłeś ${formatPLN(currentCash)}!`,
          tone: 'negative' as const,
          amount: -currentCash,
        },
        ...(save.events || []),
      ].slice(0, 60),
    };
    return {
      nextState: next,
      outcomeKind: 'injured_robbed',
      headline: 'Napastnik wpadł w szał — zostałeś ranny!',
      description: `Twoje słowa nie spodobały się złodziejowi. Otrzymałeś cios, straciłeś ${formatPLN(currentCash)} gotówki oraz sporo energii. Zgłoś napad na policję!`,
      cashLost: currentCash,
      injured: true,
      fatal: false,
      reportCreated: report,
    };
  }

  // --- 3. DEFEND YOURSELF ---
  if (action === 'defend') {
    const roll = Math.random() * 100;
    if (roll < factors.defenseChancePct) {
      const hapSave = applyHappinessDelta(save, 8, 'Skuteczna samoobrona');
      const next: SaveGame = {
        ...save,
        energy: Math.max(8, (save.energy ?? 50) - 18),
        fitnessLevel: Math.min(100, (save.fitnessLevel ?? 30) + 1),
        stress: Math.min(100, (save.stress ?? 0) + 16),
        happiness: hapSave.happiness,
        events: [
          {
            id: `evt_mug_def_ok_${Date.now()}`,
            date: save.currentDate,
            title: `💪 Obrona udana (${enc.locationLabel})`,
            description: 'Obroniłeś się podczas nocnego napadu! Trening na siłowni się opłacił — cała gotówka została w portfelu.',
            tone: 'positive' as const,
          },
          ...(save.events || []),
        ].slice(0, 60),
      };
      return {
        nextState: next,
        outcomeKind: 'defended_success',
        headline: '💪 Skutecznie się obroniłeś!',
        description: `Szybka reakcja i dobra kondycja z siłowni zaskoczyły napastników (${enc.robbersDesc}). Wycofali się w ciemność, a Twoje ${formatPLN(currentCash)} zostało przy Tobie!`,
        cashLost: 0,
        injured: false,
        fatal: false,
      };
    }

    const fatalChance =
      enc.weapon === 'firearm'
        ? enc.groupSize >= 2
          ? 0.48
          : 0.34
        : enc.robberType === 'dangerous_psycho'
          ? 0.3
          : 0.14;
    if (Math.random() < fatalChance) {
      const summary = `Podczas próby obrony w trakcie nocnego napadu (${enc.locationLabel}) ${enc.robbersDesc.toLowerCase()} okazał(li) się silniejsi. ${enc.weapon === 'firearm' ? 'Napastnik użył broni palnej.' : 'Zostałeś śmiertelnie ugodzony nożem.'} ${save.playerName} nie przeżył(a) ataku.`;
      return {
        nextState: {
          ...save,
          cashBalance: 0,
          careerEnded: makeMurderCareerEnded(save, enc, summary),
        },
        outcomeKind: 'killed',
        headline: '☠️ Nie żyjesz — obrona zakończyła się śmiercią',
        description: summary,
        cashLost: currentCash,
        injured: true,
        fatal: true,
      };
    }

    const report = createRobberyRecord(save, enc, currentCash, true);
    const hapSave = applyHappinessDelta(save, -25, 'Pobicie podczas napadu');
    const next: SaveGame = {
      ...save,
      cashBalance: 0,
      energy: Math.max(5, (save.energy ?? 50) - 44),
      restLevel: Math.max(5, (save.restLevel ?? 50) - 30),
      stress: Math.min(100, (save.stress ?? 0) + 48),
      happiness: hapSave.happiness,
      robberyReports: [report, ...(save.robberyReports || [])].slice(0, 20),
      newsArticles: appendNewsArticle(save, {
        date: save.currentDate,
        category: 'general',
        source: 'Kronika Policyjna 24',
        title: `Pobicie i rozbój nocą — ${enc.locationLabel}`,
        body: `Do szpitala trafił mężczyzna pobity podczas próby obrony przed napadem rabunkowym (${enc.locationLabel}). Sprawcy zabrali ${formatPLN(currentCash)}.`,
        urgent: true,
      }),
      events: [
        {
          id: `evt_mug_def_fail_${Date.now()}`,
          date: save.currentDate,
          title: `🩸 Nieudana obrona (${enc.locationLabel})`,
          description: `Zostałeś pobity i straciłeś ${formatPLN(currentCash)}.`,
          tone: 'negative' as const,
          amount: -currentCash,
        },
        ...(save.events || []),
      ].slice(0, 60),
    };
    return {
      nextState: next,
      outcomeKind: 'injured_robbed',
      headline: 'Obrona nie powiodła się — zostałeś pobity',
      description: `Przewaga napastników była zbyt duża. Zostałeś poważnie poturbowany i okradziony z ${formatPLN(currentCash)}. Zgłoś sprawę na policję!`,
      cashLost: currentCash,
      injured: true,
      fatal: false,
      reportCreated: report,
    };
  }

  // --- 4. FLEE / RUN AWAY ---
  if (action === 'flee') {
    const roll = Math.random() * 100;
    if (roll < factors.escapeChancePct) {
      const next: SaveGame = {
        ...save,
        energy: Math.max(5, (save.energy ?? 50) - 22),
        stress: Math.min(100, (save.stress ?? 0) + 18),
        events: [
          {
            id: `evt_mug_flee_ok_${Date.now()}`,
            date: save.currentDate,
            title: `🏃 Udana ucieczka (${enc.locationLabel})`,
            description: `Uciekłeś przed nocnym napadem! Cała gotówka (${formatPLN(currentCash)}) bezpieczna.`,
            tone: 'positive' as const,
          },
          ...(save.events || []),
        ].slice(0, 60),
      };
      return {
        nextState: next,
        outcomeKind: 'escaped_success',
        headline: '🏃 Udało Ci się uciec!',
        description: `Wyrwałeś się do przodu i zgubiłeś pościg w ciemnych uliczkach. Zachowałeś wszystkie ${formatPLN(currentCash)}!`,
        cashLost: 0,
        injured: false,
        fatal: false,
      };
    }

    const fatalChance = enc.weapon === 'firearm' ? 0.32 : enc.robberType === 'dangerous_psycho' ? 0.2 : 0.08;
    if (Math.random() < fatalChance) {
      const summary = `Podczas próby ucieczki w rejonie „${enc.locationLabel}” napastnik (${enc.robbersDesc}) ${enc.weapon === 'firearm' ? 'oddał strzał w plecy' : 'dopadł Cię i ugodził nożem'}. ${save.playerName} zginął(ęła) na miejscu.`;
      return {
        nextState: {
          ...save,
          cashBalance: 0,
          careerEnded: makeMurderCareerEnded(save, enc, summary),
        },
        outcomeKind: 'killed',
        headline: '☠️ Nie żyjesz — nie udało się uciec',
        description: summary,
        cashLost: currentCash,
        injured: true,
        fatal: true,
      };
    }

    const report = createRobberyRecord(save, enc, currentCash, true);
    const hapSave = applyHappinessDelta(save, -20, 'Napad podczas ucieczki');
    const next: SaveGame = {
      ...save,
      cashBalance: 0,
      energy: Math.max(5, (save.energy ?? 50) - 36),
      stress: Math.min(100, (save.stress ?? 0) + 40),
      happiness: hapSave.happiness,
      robberyReports: [report, ...(save.robberyReports || [])].slice(0, 20),
      newsArticles: appendNewsArticle(save, {
        date: save.currentDate,
        category: 'general',
        source: 'Kronika Policyjna 24',
        title: `Pościg i rozbój w nocy (${enc.locationLabel})`,
        body: `Ofiara napadu próbowała uciekać, lecz została powalona przez sprawców (${enc.robbersDesc.toLowerCase()}). Skradziono ${formatPLN(currentCash)}.`,
        urgent: true,
      }),
      events: [
        {
          id: `evt_mug_flee_fail_${Date.now()}`,
          date: save.currentDate,
          title: `🩸 Złapany podczas ucieczki (${enc.locationLabel})`,
          description: `Zostałeś poturbowany i straciłeś ${formatPLN(currentCash)}.`,
          tone: 'negative' as const,
          amount: -currentCash,
        },
        ...(save.events || []),
      ].slice(0, 60),
    };
    return {
      nextState: next,
      outcomeKind: 'injured_robbed',
      headline: 'Dopadli Cię podczas ucieczki',
      description: `Brakło Ci tchu i sił. Napastnicy powalili Cię na ziemię, poturbowali i zabrali ${formatPLN(currentCash)}.`,
      cashLost: currentCash,
      injured: true,
      fatal: false,
      reportCreated: report,
    };
  }

  // --- 5. PEPPER SPRAY ---
  const afterSpray = consumeSprayIfNeeded(save);
  const sprayRoll = Math.random() * 100;
  if (sprayRoll < factors.pepperSuccessPct) {
    const hapSave = applyHappinessDelta(afterSpray, 6, 'Odpędzenie napastników gazem');
    const next: SaveGame = {
      ...afterSpray,
      energy: Math.max(8, (afterSpray.energy ?? 50) - 10),
      stress: Math.min(100, (afterSpray.stress ?? 0) + 14),
      happiness: hapSave.happiness,
      events: [
        {
          id: `evt_mug_spray_ok_${Date.now()}`,
          date: save.currentDate,
          title: `🧴 Gaz pieprzowy skuteczny (${enc.locationLabel})`,
          description: 'Napastnicy oślepli i uciekli — cała gotówka ocalona!',
          tone: 'positive' as const,
        },
        ...(afterSpray.events || []),
      ].slice(0, 60),
    };
    return {
      nextState: next,
      outcomeKind: 'spray_repelled',
      headline: '🧴 Gaz pieprzowy zadziałał!',
      description: `Chmura gazu pieprzowego trafiła w oczy napastnika${enc.groupSize > 1 ? 'ów' : ''}! Zaczęli krzyczeć i uciekli w panice. Zachowałeś wszystkie ${formatPLN(currentCash)}!`,
      cashLost: 0,
      injured: false,
      fatal: false,
    };
  }

  // Spray backfired / enraged them!
  const fatalEnrageChance =
    enc.weapon === 'firearm' ? 0.36 : enc.robberType === 'dangerous_psycho' ? 0.32 : 0.14;
  if (Math.random() < fatalEnrageChance) {
    const summary = `Użycie gazu pieprzowego tylko jeszcze bardziej rozwścieczyło napastnika (${enc.robbersDesc}) w rejonie „${enc.locationLabel}”. ${enc.weapon === 'firearm' ? 'Oślepiony na chwilę bandyta oddał strzał w Twoją stronę.' : 'Rozwścieczony rzucił się z nożem.'} ${save.playerName} zmarł(a) w wyniku odniesionych ran.`;
    return {
      nextState: {
        ...afterSpray,
        cashBalance: 0,
        careerEnded: makeMurderCareerEnded(save, enc, summary),
      },
      outcomeKind: 'killed',
      headline: '☠️ Gaz rozzłościł napastników — nie żyjesz',
      description: summary,
      cashLost: currentCash,
      injured: true,
      fatal: true,
    };
  }

  const report = createRobberyRecord(afterSpray, enc, currentCash, true);
  const hapSave = applyHappinessDelta(afterSpray, -26, 'Napastnicy rozzłoszczeni gazem');
  const next: SaveGame = {
    ...afterSpray,
    cashBalance: 0,
    energy: Math.max(5, (afterSpray.energy ?? 50) - 42),
    restLevel: Math.max(5, (afterSpray.restLevel ?? 50) - 28),
    stress: Math.min(100, (afterSpray.stress ?? 0) + 52),
    happiness: hapSave.happiness,
    robberyReports: [report, ...(afterSpray.robberyReports || [])].slice(0, 20),
    newsArticles: appendNewsArticle(afterSpray, {
      date: save.currentDate,
      category: 'general',
      source: 'Kronika Policyjna 24',
      title: `Gaz pieprzowy nie powstrzymał sprawców (${enc.locationLabel})`,
      body: `Ofiara nocnego napadu użyła gazu pieprzowego, lecz to tylko rozwścieczyło agresorów (${enc.robbersDesc.toLowerCase()}). Pokrzywdzony został ranny i okradziony z ${formatPLN(currentCash)}.`,
      urgent: true,
    }),
    events: [
      {
        id: `evt_mug_spray_fail_${Date.now()}`,
        date: save.currentDate,
        title: `🩸 Gaz rozzłościł napastników (${enc.locationLabel})`,
        description: `Zostałeś ranny i straciłeś ${formatPLN(currentCash)}.`,
        tone: 'negative' as const,
        amount: -currentCash,
      },
      ...(afterSpray.events || []),
    ].slice(0, 60),
  };
  return {
    nextState: next,
    outcomeKind: 'spray_enraged_injured',
    headline: '⚠️ Gaz pieprzowy jeszcze bardziej ich wkurzył!',
    description: `Wiatr zniósł strumień gazu albo osłonił oczy — napastnicy wpadli w furię! Zostałeś mocno pobity i straciłeś ${formatPLN(currentCash)}. Zgłoś sprawę na policję!`,
    cashLost: currentCash,
    injured: true,
    fatal: false,
    reportCreated: report,
  };
}

// ============================================================================
// 3. POLICE REPORTING (112 / KOMENDA) & INVESTIGATION PROGRESSION + NEWS
// ============================================================================

export function reportRobberyToPolice(
  save: SaveGame,
  reportId: string,
  channel: 'telefon_112' | 'komisariat'
): { nextState: SaveGame; message?: string; error?: string } {
  const reports = save.robberyReports || [];
  const idx = reports.findIndex((r) => r.id === reportId);
  if (idx === -1) {
    return { nextState: save, error: 'Nie znaleziono zdarzenia napadu do zgłoszenia.' };
  }
  const target = reports[idx];
  if (target.reportedToPolice) {
    return { nextState: save, error: 'Ten napad został już zgłoszony na policję.' };
  }

  const caseNum = `KR-${save.currentDate.slice(0, 4)}/${String(100 + Math.floor(Math.random() * 899))}`;
  const nowEpoch = getEpochMinutes(save.currentDate, save.currentTimeMinutes);
  const daysToResolve = 1 + Math.floor(Math.random() * 3); // 1–3 in-game days
  const updated: RobberyReportRecord = {
    ...target,
    reportedToPolice: true,
    reportedChannel: channel,
    reportedAtDate: save.currentDate,
    reportedAtTimeMinutes: save.currentTimeMinutes,
    caseNumber: caseNum,
    status: 'poszukiwania',
    resolveAfterEpochMinutes: nowEpoch + daysToResolve * 1440,
  };
  const nextReports = [...reports];
  nextReports[idx] = updated;

  const channelLabel = channel === 'telefon_112' ? 'numer alarmowy 112' : 'Komendę Miejską Policji';
  const nextState: SaveGame = {
    ...save,
    robberyReports: nextReports,
    newsArticles: appendNewsArticle(save, {
      date: save.currentDate,
      category: 'general',
      source: 'Kronika Policyjna · Portal Miejski 24',
      title: `Policja wszczyna poszukiwania po napadzie (${caseNum})`,
      body: `Funkcjonariusze przyjęli zgłoszenie przez ${channelLabel} dotyczące nocnego rozboju w rejonie „${target.locationLabel}” (${target.robbersDesc.toLowerCase()}, skradziono ${formatPLN(target.cashStolen)}). Policja przegląda monitoring i szuka sprawców.`,
      urgent: true,
    }),
    events: [
      {
        id: `evt_rob_rep_${Date.now()}`,
        date: save.currentDate,
        title: `🚓 Zgłoszono nocny napad (${caseNum})`,
        description: `Zgłoszenie przez ${channelLabel} przyjęte. Policja rozpoczęła poszukiwania sprawców!`,
        tone: 'neutral' as const,
      },
      ...(save.events || []),
    ].slice(0, 60),
  };

  return {
    nextState,
    message: `Policja przyjęła zgłoszenie (${caseNum}) i rozpoczęła poszukiwania przestępcy. Sprawdzaj Newsy!`,
  };
}

/**
 * Advances active police searches for reported street robberies when in-game time moves forward.
 */
export function advanceRobberyInvestigations(save: SaveGame): SaveGame {
  const reports = save.robberyReports;
  if (!reports || reports.length === 0) return save;

  const nowEpoch = getEpochMinutes(save.currentDate, save.currentTimeMinutes);
  let changed = false;
  let extraBankRecovered = 0;
  const newArticles: PlayerNewsArticle[] = [];
  const newEvents: SaveGame['events'] = [];

  const nextReports = reports.map((r) => {
    if (
      r.status !== 'poszukiwania' ||
      typeof r.resolveAfterEpochMinutes !== 'number' ||
      nowEpoch < r.resolveAfterEpochMinutes
    ) {
      return r;
    }
    changed = true;
    const catchChance = r.playerInjured ? 0.65 : r.reportedChannel === 'komisariat' ? 0.58 : 0.48;
    const caught = Math.random() < catchChance;

    if (caught) {
      const recoverRatio = 0.4 + Math.random() * 0.6;
      const recovered = Math.round((r.cashStolen * recoverRatio) / 10) * 10;
      extraBankRecovered += recovered;
      newArticles.push({
        id: `news_rob_caught_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
        date: save.currentDate,
        category: 'general',
        source: 'Kronika Policyjna · Portal Miejski 24',
        title: `ZATRZYMANO sprawcę nocnego napadu! (${r.caseNumber || 'KR'})`,
        body: `Kryminalni zatrzymali podejrzanego o nocny rozbój w rejonie „${r.locationLabel}”. Dzięki monitoringowi udało się odzyskać ${formatPLN(recovered)} ze skradzionej gotówki, która wraca do pokrzywdzonego.`,
        urgent: true,
      });
      newEvents.push({
        id: `evt_rob_caught_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
        date: save.currentDate,
        title: `✅ Zatrzymano sprawcę napadu (${r.caseNumber || ''})`,
        description: `Policja odzyskała ${formatPLN(recovered)} na Twoje konto bankowe.`,
        tone: 'positive',
        amount: recovered,
      });
      return {
        ...r,
        status: 'zatrzymano_sprawce' as const,
        cashRecovered: recovered,
        resolutionNote: `Sprawca zatrzymany. Odzyskano ${formatPLN(recovered)} na konto bankowe.`,
      };
    }

    newArticles.push({
      id: `news_rob_cold_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
      date: save.currentDate,
      category: 'general',
      source: 'Kronika Policyjna 24',
      title: `Poszukiwania po napadzie bez przełomu (${r.caseNumber || 'KR'})`,
      body: `Mimo analizy nagrań z okolic „${r.locationLabel}” policji na razie nie udało się ustalić tożsamości sprawców. Postępowanie zostało umorzone z powodu niewykrycia.`,
    });
    newEvents.push({
      id: `evt_rob_cold_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
      date: save.currentDate,
      title: `📁 Postępowanie umorzone (${r.caseNumber || ''})`,
      description: 'Policji nie udało się ustalić sprawców nocnego napadu.',
      tone: 'warning',
    });
    return {
      ...r,
      status: 'umorzono' as const,
      resolutionNote: 'Nie udało się ustalić tożsamości sprawców z powodu braku świadków i słabego oświetlenia.',
    };
  });

  if (!changed) return save;

  const nextBank = (typeof save.bankBalance === 'number' ? save.bankBalance : save.balance) + extraBankRecovered;
  return {
    ...save,
    balance: nextBank,
    bankBalance: nextBank,
    robberyReports: nextReports,
    newsArticles: [...newArticles, ...(save.newsArticles || [])].slice(0, 30),
    events: [...newEvents, ...(save.events || [])].slice(0, 60),
  };
}
