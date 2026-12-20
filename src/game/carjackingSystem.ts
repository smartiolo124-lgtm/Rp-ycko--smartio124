import {
  calculateModelConfiguration,
  CarModelSpec,
  generatePolishPlate,
  IdlingShopTheftOrigin,
  OwnedCar,
  SHOWROOM_MODELS,
} from './cars';
import { ensureCarKeyProfile } from './carKeys';
import {
  getResolvedLiveLocations,
  LiveAtmKiosk,
  LiveTrafficCar,
  MC_DX,
  MC_DY,
  SecludedLocationInfo,
  Vec2,
} from './liveWorld';
import type { VehicleSeatId } from './hitchhikeAndSeatSystem';
import { getZabkaItemById } from './realEstate';
import {
  buildVehicleTheftRestitutionFine,
  pickJudgeForCase,
  updateCaseRegistryStatus,
} from './justiceSystem';
import { getSaveTotalMinutes } from './mordSystem';
import {
  CourtCaseRecord,
  DriverRobberyCrimeRecord,
  LegalState,
  LifeEventItem,
  PendingPoliceRobberyReport,
  RestraintMode,
  SaveGame,
  StolenVehicleCrimeRecord,
  StolenVictimPhoneRecord,
} from './types';

export type DriverPersonality =
  | 'scared'
  | 'submissive'
  | 'brave'
  | 'nervous'
  | 'aggressive'
  | 'reasonable';

export type DriverMoodExpression =
  | 'calm'
  | 'shocked'
  | 'terrified'
  | 'angry'
  | 'negotiating'
  | 'defiant'
  | 'fleeing';

export type MurderMethod = 'firearm' | 'knife' | 'beating';

export type CarjackingAction =
  | 'show_weapon'
  | 'press_weapon'
  | 'threaten_verbally'
  | 'pull_out_car'
  | 'demand_money'
  | 'demand_car'
  | 'order_exit'
  | 'let_drive_away'
  | 'demand_cash'
  | 'demand_blik'
  | 'text_family_blik'
  | 'kill_firearm'
  | 'kill_knife'
  | 'kill_beating'
  | 'cancel'
  | 'accept_negotiation';

export type CarjackingAnimationPhase =
  | 'approaching'
  | 'confronting'
  | 'handing_money'
  | 'driver_exiting'
  | 'driver_fleeing_foot'
  | 'driver_fleeing_car'
  | 'driver_resisting'
  | 'car_ready_to_enter';

export interface PlayerRobberyWeaponInfo {
  itemId: string;
  name: string;
  kind: 'knife' | 'firearm' | 'unarmed';
  icon: string;
  intimidationBonus: number;
  isEquipped: boolean;
  isLethalFirearm: boolean;
}

export interface PlayerWeaponCapabilities {
  lethalFirearm: PlayerRobberyWeaponInfo | null;
  gasPistol: PlayerRobberyWeaponInfo | null;
  knife: PlayerRobberyWeaponInfo | null;
  primary: PlayerRobberyWeaponInfo | null;
}

export const UNARMED_FISTS_WEAPON: PlayerRobberyWeaponInfo = {
  itemId: 'unarmed_fists',
  name: 'Gołe pięści (Pobicie)',
  kind: 'unarmed',
  icon: '🥊',
  intimidationBonus: 0.45,
  isEquipped: true,
  isLethalFirearm: false,
};

export interface TrafficDriverProfile {
  name: string;
  gender: 'male' | 'female';
  age: number;
  shirtHex: string;
  hairHex: string;
  skinHex: string;
  personality: DriverPersonality;
  personalityLabel: string;
  expression: DriverMoodExpression;
  brand: string;
  modelId: string;
  modelName: string;
  year: number;
  marketValue: number;
  plateNumber: string;
  paintHex: string;
  cashOnHand: number;
  bankBalancePln: number;
  onlineLoanMaxPln: number;
  phoneModel?: string;
  phoneValuePln?: number;
}

export interface ActiveCarjackingScene {
  carId: string;
  driver: TrafficDriverProfile;
  weapon: PlayerRobberyWeaponInfo;
  capabilities?: {
    lethalFirearmName: string | null;
    knifeName: string | null;
    hasGasPistolOnly: boolean;
  };
  phase: CarjackingAnimationPhase;
  phaseTimerSec: number;
  approachProgress: number; // 0..1
  driverExitProgress: number; // 0..1
  moneyHandoverProgress: number; // 0..1
  cashFlyingAmount: number;
  driverFootX: number;
  driverFootY: number;
  driverFootAngle: number;
  driverHandsUp: boolean;
  driverCallingPolice: boolean;
  driverDialogue: string;
  statusNote: string;
  witnessCount: number;
  witnessCallingPolice: boolean;
  witnessAlertX: number;
  witnessAlertY: number;
  moneyTaken: boolean;
  cashTaken?: boolean;
  blikDemanded?: boolean;
  familyBlikTexted?: boolean;
  driverRestraint?: RestraintMode | null;
  driverExited: boolean;
  carSurrendered: boolean;
  driverKilled?: boolean;
  killMethod?: MurderMethod | null;
  negotiationOfferedAmount: number | null;
  personalityRevealed: boolean;
  resolvedEnded: boolean;
  fearLevel: number; // 0..100 dynamic driver intimidation/compliance meter
  weaponShown: boolean;
  weaponPressed: boolean;
  threatenedVerbally: boolean;
  intimidationStepCount: number;
  driverPulledOut: boolean;
  victimDecisionTag: string;
  carX: number;
  carY: number;
  carAngle: number;
  carLength: number;
  carWidth: number;
}

export interface CarjackingActionEvaluation {
  nextPhase: CarjackingAnimationPhase;
  nextExpression: DriverMoodExpression;
  dialogue: string;
  statusNote: string;
  victimDecisionTag: string;
  fearDelta: number;
  cashGained: number;
  driverExits: boolean;
  driverPulledOut?: boolean;
  driverKilled?: boolean;
  killMethod?: MurderMethod;
  carSurrendered: boolean;
  driverFleesInCar: boolean;
  driverResists: boolean;
  playerEnergyLoss: number;
  playerStressGain: number;
  negotiationOffer: number | null;
  callsPoliceImmediately: boolean;
  revealPersonality: boolean;
  closeAfterDelaySec: number | null;
  marksWeaponShown?: boolean;
  marksWeaponPressed?: boolean;
  marksThreatened?: boolean;
}

const PERSONALITY_LABELS: Record<DriverPersonality, string> = {
  scared: 'Wystraszony',
  submissive: 'Uległy',
  brave: 'Pewny siebie',
  nervous: 'Nerwowy',
  aggressive: 'Wkurzony',
  reasonable: 'Rozsądny',
};

const DRIVER_MALE_FIRST_NAMES = [
  'Marek',
  'Tomasz',
  'Piotr',
  'Krzysztof',
  'Michał',
  'Paweł',
  'Jakub',
  'Łukasz',
  'Kamil',
  'Mateusz',
];

const DRIVER_FEMALE_FIRST_NAMES = [
  'Anna',
  'Karolina',
  'Magdalena',
  'Katarzyna',
  'Monika',
  'Agnieszka',
  'Natalia',
  'Marta',
];

const DRIVER_LAST_NAMES = [
  'Kowalski',
  'Nowak',
  'Wiśniewski',
  'Wójcik',
  'Kowalczyk',
  'Kamiński',
  'Lewandowski',
  'Zieliński',
  'Szymański',
  'Woźniak',
  'Dąbrowski',
  'Kozłowski',
  'Jankowski',
  'Mazur',
  'Kwiatkowski',
  'Krawczyk',
];

const DRIVER_SHIRTS = ['#1e293b', '#334155', '#0f766e', '#1d4ed8', '#7c2d12', '#4c1d95', '#3f6212', '#6b7280'];
const DRIVER_HAIRS = ['#1c1917', '#451a03', '#78350f', '#92400e', '#57534e', '#d6d3d1'];
const DRIVER_SKINS = ['#f5d0b5', '#efc1a0', '#e5b08d'];

function pickOne<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function clampNum(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function makeUid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function isCarjackableTrafficCar(car: LiveTrafficCar): boolean {
  if (car.abandonedForPlayer || car.fleeingAfterRobbery) return false;
  if (
    car.vehicleKind === 'police' ||
    car.vehicleKind === 'municipal' ||
    car.vehicleKind === 'semi_truck' ||
    car.vehicleKind === 'bus' ||
    car.vehicleKind === 'motorcycle'
  ) {
    return false;
  }
  return true;
}

function buildWeaponInfoFromSpec(
  itemId: string,
  isEquipped: boolean
): PlayerRobberyWeaponInfo | null {
  const spec = getZabkaItemById(itemId);
  if (!spec) return null;
  if (
    spec.militariaSlot !== 'knife' &&
    spec.militariaSlot !== 'gas_pistol' &&
    spec.militariaSlot !== 'lethal_firearm'
  ) {
    return null;
  }
  const isLethal = Boolean(spec.isLethalFirearm || spec.militariaSlot === 'lethal_firearm');
  const isGun = spec.militariaSlot === 'gas_pistol' || isLethal;
  return {
    itemId: spec.id,
    name: spec.name,
    kind: isGun ? 'firearm' : 'knife',
    icon: spec.icon || (isGun ? '🔫' : '🔪'),
    intimidationBonus: spec.intimidationBonus || (isLethal ? 0.96 : 0.85),
    isEquipped,
    isLethalFirearm: isLethal,
  };
}

/**
 * Inspects equipped weapon + backpack to determine all available attack capabilities:
 * real darknet firearm (`lethalFirearm`), legal gas pistol (`gasPistol`), knife (`knife`),
 * and the best/equipped primary weapon (`primary`).
 */
export function getPlayerWeaponCapabilities(state: SaveGame): PlayerWeaponCapabilities {
  let lethalFirearm: PlayerRobberyWeaponInfo | null = null;
  let gasPistol: PlayerRobberyWeaponInfo | null = null;
  let knife: PlayerRobberyWeaponInfo | null = null;
  let equippedInfo: PlayerRobberyWeaponInfo | null = null;

  const consider = (info: PlayerRobberyWeaponInfo | null) => {
    if (!info) return;
    if (info.isEquipped) equippedInfo = info;
    if (info.kind === 'knife') {
      if (!knife || info.isEquipped || info.intimidationBonus > knife.intimidationBonus) {
        knife = info;
      }
    } else if (info.isLethalFirearm) {
      if (!lethalFirearm || info.isEquipped || info.intimidationBonus > lethalFirearm.intimidationBonus) {
        lethalFirearm = info;
      }
    } else if (info.kind === 'firearm') {
      if (!gasPistol || info.isEquipped || info.intimidationBonus > gasPistol.intimidationBonus) {
        gasPistol = info;
      }
    }
  };

  const equippedWeaponId = state.equippedGear?.weaponId ?? null;
  if (equippedWeaponId) {
    consider(buildWeaponInfoFromSpec(equippedWeaponId, true));
  }

  for (const stack of state.backpack || []) {
    if (!stack || stack.quantity <= 0) continue;
    consider(buildWeaponInfoFromSpec(stack.itemId, stack.itemId === equippedWeaponId));
  }

  const primary = equippedInfo ?? lethalFirearm ?? gasPistol ?? knife;
  return { lethalFirearm, gasPistol, knife, primary };
}

/**
 * Checks whether the player possesses a knife or firearm bought in the game
 * (either currently equipped in Militaria / darknet gear or stored in backpack).
 */
export function getPlayerRobberyWeapon(state: SaveGame): PlayerRobberyWeaponInfo | null {
  return getPlayerWeaponCapabilities(state).primary;
}

/**
 * Maps an existing traffic car on the road to a real car model from SHOWROOM_MODELS
 * matching its body class, without creating any fictional vehicles.
 */
function pickRealModelForTrafficCar(car: LiveTrafficCar): CarModelSpec {
  const wantSport = car.carClass === 'sport' || car.vehicleKind === 'sport';
  const wantSuv = car.carClass === 'suv' || car.vehicleKind === 'suv' || car.vehicleKind === 'van';
  const wantCompact = car.carClass === 'compact';

  const filtered = SHOWROOM_MODELS.filter((m) => {
    const seg = `${m.segment} ${m.seriesLabel} ${m.model}`.toLowerCase();
    if (wantSport) {
      return (
        m.baseHp >= 280 ||
        seg.includes('sport') ||
        seg.includes('coupe') ||
        seg.includes('gt') ||
        seg.includes('amg') ||
        seg.includes('rs')
      );
    }
    if (wantSuv) {
      return (
        seg.includes('suv') ||
        seg.includes('crossover') ||
        seg.includes('gle') ||
        seg.includes('glc') ||
        seg.includes('x5') ||
        seg.includes('x3') ||
        seg.includes('q5') ||
        seg.includes('q7') ||
        seg.includes('urus') ||
        seg.includes('cayenne') ||
        seg.includes('rav4') ||
        seg.includes('tiguan')
      );
    }
    if (wantCompact) {
      return m.basePrice <= 230000;
    }
    return m.basePrice >= 130000 && m.basePrice <= 480000;
  });

  const pool = filtered.length > 0 ? filtered : SHOWROOM_MODELS;
  return pickOne(pool);
}

/**
 * Ensures the given LiveTrafficCar has a deterministic real brand, model, plate, year & market value.
 */
export function ensureTrafficCarVehicleIdentity(car: LiveTrafficCar): LiveTrafficCar {
  if (
    !car.abandonedForPlayer &&
    car.standingKind !== 'idling_unattended' &&
    car.hasDriverInside !== false &&
    !car.driverGender
  ) {
    car.driverGender = Math.random() < 0.45 ? 'female' : 'male';
  }
  if (car.modelId && car.brand && car.modelName && car.plateNumber && car.marketValue) {
    return car;
  }
  const model = pickRealModelForTrafficCar(car);
  const year = 2019 + Math.floor(Math.random() * 8); // 2019..2026
  const depreciation = Math.max(0.58, 1 - (2026 - year) * 0.065);
  const marketValue = Math.round((model.basePrice * depreciation) / 500) * 500;

  car.modelId = model.id;
  car.brand = model.brand;
  car.modelName = model.model;
  car.year = year;
  car.marketValue = Math.max(38000, marketValue);
  car.plateNumber = car.plateNumber || generatePolishPlate();
  return car;
}

export function createDriverProfileForTrafficCar(car: LiveTrafficCar): TrafficDriverProfile {
  ensureTrafficCarVehicleIdentity(car);

  const personalities: DriverPersonality[] = [
    'scared',
    'submissive',
    'brave',
    'nervous',
    'aggressive',
    'reasonable',
  ];
  const personality = pickOne(personalities);
  const gender: 'male' | 'female' =
    car.driverGender ?? (Math.random() < 0.45 ? 'female' : 'male');
  car.driverGender = gender;
  const firstName =
    gender === 'female'
      ? pickOne(DRIVER_FEMALE_FIRST_NAMES)
      : pickOne(DRIVER_MALE_FIRST_NAMES);
  let lastName = pickOne(DRIVER_LAST_NAMES);
  if (gender === 'female' && lastName.endsWith('ski')) {
    lastName = `${lastName.slice(0, -1)}a`;
  } else if (gender === 'female' && lastName.endsWith('cki')) {
    lastName = `${lastName.slice(0, -1)}a`;
  }

  const marketValue = car.marketValue || 120000;
  const cashTierMult = marketValue >= 400000 ? 2.4 : marketValue >= 200000 ? 1.55 : 1.0;
  const cashOnHand = Math.round(((180 + Math.random() * 980) * cashTierMult) / 10) * 10;
  const phoneCatalog = [
    { model: 'iPhone 16 Pro', value: 2250 },
    { model: 'iPhone 15', value: 1650 },
    { model: 'Samsung Galaxy S24', value: 1550 },
    { model: 'Xiaomi 14T', value: 980 },
    { model: 'Samsung Galaxy A55', value: 720 },
    { model: 'Motorola Edge 50', value: 640 },
  ];
  const pickedPhone =
    marketValue >= 260000
      ? pickOne(phoneCatalog.slice(0, 3))
      : pickOne(phoneCatalog.slice(2));

  const bankTierMult =
    marketValue >= 400000 ? 3.2 : marketValue >= 220000 ? 1.9 : marketValue >= 120000 ? 1.25 : 0.85;
  const lowBalanceRoll = Math.random();
  const rawBankBalance =
    lowBalanceRoll < 0.24
      ? (650 + Math.random() * 2400) * Math.min(1.5, bankTierMult)
      : (3200 + Math.random() * 14500) * bankTierMult;
  const bankBalancePln = Math.max(450, Math.round(rawBankBalance / 50) * 50);

  const rawLoanMax =
    (marketValue >= 320000 ? 12000 : marketValue >= 170000 ? 7500 : 4000) +
    Math.random() * (marketValue >= 250000 ? 16000 : 9500);
  const onlineLoanMaxPln = Math.max(2500, Math.min(30000, Math.round(rawLoanMax / 500) * 500));

  return {
    name: `${firstName} ${lastName}`,
    gender,
    age: 22 + Math.floor(Math.random() * 38),
    shirtHex: pickOne(DRIVER_SHIRTS),
    hairHex: pickOne(DRIVER_HAIRS),
    skinHex: pickOne(DRIVER_SKINS),
    personality,
    personalityLabel: PERSONALITY_LABELS[personality],
    expression: 'shocked',
    brand: car.brand || 'Volkswagen',
    modelId: car.modelId || SHOWROOM_MODELS[0].id,
    modelName: car.modelName || 'Passat',
    year: car.year || 2023,
    marketValue,
    plateNumber: car.plateNumber || generatePolishPlate(),
    paintHex: car.paintHex,
    cashOnHand,
    bankBalancePln,
    onlineLoanMaxPln,
    phoneModel: pickedPhone.model,
    phoneValuePln: pickedPhone.value,
  };
}

export function getInitialDriverDialogue(
  driver: TrafficDriverProfile,
  _weapon: PlayerRobberyWeaponInfo
): { dialogue: string; expression: DriverMoodExpression; initialFear: number; decisionTag: string } {
  switch (driver.personality) {
    case 'scared':
      return {
        expression: 'shocked',
        initialFear: 48,
        decisionTag: 'Zaskoczony',
        dialogue: '„Hej, dlaczego mnie zatrzymałeś?! Co się dzieje?! Proszę, odejdź od szyby!”',
      };
    case 'submissive':
      return {
        expression: 'calm',
        initialFear: 42,
        decisionTag: 'Ostrożny',
        dialogue: '„Stój, już hamuję... Coś się stało na drodze? Spokojnie, czego potrzebujesz?”',
      };
    case 'brave':
      return {
        expression: 'defiant',
        initialFear: 10,
        decisionTag: 'Pewny siebie',
        dialogue: '„Ej, koleś! Czego stoisz na środku jezdni?! Zejdź mi z drogi zanim wezwę patrol!”',
      };
    case 'nervous':
      return {
        expression: 'shocked',
        initialFear: 36,
        decisionTag: 'Spłoszony',
        dialogue: '„O rany, prawie w Ciebie wjechałem! Czemu podchodzisz do drzwi?! Ręce mi się trzęsą...”',
      };
    case 'aggressive':
      return {
        expression: 'angry',
        initialFear: 6,
        decisionTag: 'Wkurzony',
        dialogue: '„Pojebało Cię?! Włazisz mi pod maskę?! Spadaj stąd zanim wysiądę i Ci pokażę!”',
      };
    case 'reasonable':
      return {
        expression: 'negotiating',
        initialFear: 24,
        decisionTag: 'Opanowany',
        dialogue: '„Zatrzymałem się. O co chodzi? Jeśli to jakiś problem, możemy to spokojnie wyjaśnić.”',
      };
  }
}

/**
 * Evaluates NPC AI reaction based on driver personality, current fearLevel, weapon strength,
 * balaclava and chosen robbery action (show_weapon, press_weapon, threaten_verbally, pull_out_car,
 * order_exit, demand_car, demand_money, let_drive_away, cancel, accept_negotiation).
 */
export function evaluateDriverRobberyAction(params: {
  scene: ActiveCarjackingScene;
  action: CarjackingAction;
  hasBalaclava: boolean;
}): CarjackingActionEvaluation {
  const { scene, action, hasBalaclava } = params;
  const { driver, weapon } = scene;
  const p = driver.personality;
  const isGun = weapon.kind === 'firearm';
  const isUnarmed = weapon.kind === 'unarmed';
  const weaponWord = isGun ? 'pistolet' : isUnarmed ? 'pięści' : 'nóż';
  const currentFear = clampNum(scene.fearLevel ?? 25, 0, 100);
  const weaponPower =
    weapon.intimidationBonus + (isGun ? 0.1 : 0) + (hasBalaclava ? 0.05 : 0);

  // =========================================================================
  // -1. MURDER ACTIONS ("Zastrzel" / "Zadźgaj nożem" / "Pobij na śmierć")
  // =========================================================================
  if (action === 'kill_firearm' || action === 'kill_knife' || action === 'kill_beating') {
    const killMethod: MurderMethod =
      action === 'kill_firearm' ? 'firearm' : action === 'kill_knife' ? 'knife' : 'beating';
    const gunLabel = scene.capabilities?.lethalFirearmName || weapon.name;
    const knifeLabel = scene.capabilities?.knifeName || weapon.name;

    const dialogue =
      killMethod === 'firearm'
        ? `„NIE!! Nie strzel—” *HUK WYSTRZAŁU z ${gunLabel}! Kierowca osuwa się martwy na asfalt przy otwartych drzwiach.*`
        : killMethod === 'knife'
          ? `„AAA! Nie, błagam!” *kilka szybkich ciosów (${knifeLabel}) — kierowca upada na pobocze i przestaje dawać oznaki życia.*`
          : '„Zostaw mnie!!” *wyciągasz kierowcę z fotela i zadajesz brutalne ciosy aż ciało nieruchomieje na asfalcie.*';

    const statusNote =
      killMethod === 'firearm'
        ? `💀 Zastrzeliłeś kierowcę (${driver.name}) z ostrej broni palnej! Auto ma otwarte drzwi i klucz w stacyjce — wsiadaj i znikaj!`
        : killMethod === 'knife'
          ? `💀 Zabiłeś kierowcę (${driver.name}) nożem! Pojazd stoi wolny z kluczykiem w stacyjce.`
          : `💀 Pobiłeś kierowcę (${driver.name}) ze skutkiem śmiertelnym! Auto stoi wolne — wsiadaj i uciekaj!`;

    return {
      nextPhase: 'driver_exiting',
      nextExpression: 'terrified',
      victimDecisionTag:
        killMethod === 'firearm'
          ? '💀 Zastrzelony z broni palnej'
          : killMethod === 'knife'
            ? '💀 Zadźgany nożem'
            : '💀 Pobity na śmierć',
      fearDelta: 100,
      dialogue,
      statusNote,
      cashGained: 0,
      driverExits: true,
      driverPulledOut: true,
      driverKilled: true,
      killMethod,
      carSurrendered: true,
      driverFleesInCar: false,
      driverResists: false,
      playerEnergyLoss: killMethod === 'beating' ? 16 : 2,
      playerStressGain: killMethod === 'firearm' ? 22 : killMethod === 'knife' ? 25 : 24,
      negotiationOffer: null,
      callsPoliceImmediately: false,
      revealPersonality: true,
      closeAfterDelaySec: null,
    };
  }

  // =========================================================================
  // 0. CANCEL ("Odpuść") OR LET DRIVE AWAY ("Pozwól odjechać")
  // =========================================================================
  if (action === 'cancel' || action === 'let_drive_away') {
    const escalated = scene.weaponShown || scene.weaponPressed || scene.threatenedVerbally || scene.moneyTaken;
    const callsPolice = escalated
      ? scene.moneyTaken ||
        p === 'brave' ||
        p === 'aggressive' ||
        (p === 'nervous' && Math.random() < 0.72) ||
        Math.random() < 0.48
      : false;
    return {
      nextPhase: 'driver_fleeing_car',
      nextExpression: escalated ? 'fleeing' : 'calm',
      victimDecisionTag: callsPolice ? 'Odjeżdża i dzwoni na 112' : 'Odjeżdża w spokoju',
      fearDelta: -10,
      dialogue: !escalated
        ? '„Dobra, dziwna akcja... Jadę dalej.”'
        : action === 'let_drive_away'
          ? scene.moneyTaken
            ? '„Dzięki, już stąd znikam... Tylko nic mi nie rób!”'
            : '„Dobra, spadam stąd! Nie chcę żadnych kłopotów!”'
          : '„Wariat z bronią... Odjeżdżam natychmiast!”',
      statusNote: callsPolice
        ? 'Kierowca odjechał z piskiem opon i wybiera numer 112!'
        : escalated
          ? 'Odpuściłeś rozbój — kierowca pośpiesznie odjechał.'
          : 'Odszedłeś od pojazdu — kierowca ruszył dalej.',
      cashGained: 0,
      driverExits: false,
      carSurrendered: false,
      driverFleesInCar: true,
      driverResists: false,
      playerEnergyLoss: 0,
      playerStressGain: escalated ? 2 : 0,
      negotiationOffer: null,
      callsPoliceImmediately: callsPolice,
      revealPersonality: escalated,
      closeAfterDelaySec: 1.3,
    };
  }

  // =========================================================================
  // 1. SHOW WEAPON ("Pokaż nóż" / "Pokaż pistolet")
  // =========================================================================
  if (action === 'show_weapon') {
    const roll = Math.random();
    if (p === 'scared' || p === 'submissive') {
      if (roll < 0.35 && p === 'submissive') {
        return {
          nextPhase: 'driver_exiting',
          nextExpression: 'terrified',
          victimDecisionTag: 'Uległy · Od razu wysiada!',
          fearDelta: 42,
          dialogue: isGun
            ? '„O Boże, pistolet! Nie strzelaj — sam wysiadam, bierz auto i kluczyki!”'
            : '„O rany, masz nóż! Nie rób mi krzywdy, już wysiadam i zostawiam samochód!”',
          statusNote: 'Uległy kierowca na sam widok broni otwiera drzwi i oddaje auto!',
          cashGained: 0,
          driverExits: true,
          carSurrendered: true,
          driverFleesInCar: false,
          driverResists: false,
          playerEnergyLoss: 0,
          playerStressGain: 7,
          negotiationOffer: null,
          callsPoliceImmediately: false,
          revealPersonality: true,
          closeAfterDelaySec: null,
          marksWeaponShown: true,
        };
      }
      return {
        nextPhase: 'confronting',
        nextExpression: 'terrified',
        victimDecisionTag: p === 'scared' ? 'Wystraszony · Zamarł' : 'Uległy · Posłuszny',
        fearDelta: isGun ? 38 : 30,
        dialogue: isGun
          ? '„Jezu, to broń! Ręce mam na kierownicy, nie ruszam się — mów czego chcesz!”'
          : '„Błagam, schowaj ten nóż! Zrobię co każesz, tylko mnie nie dźgnij!”',
        statusNote: 'Kierowca jest wyraźnie przerażony — możesz kazać mu wysiąść, wyrzucić go z auta lub zażądać gotówki.',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 5,
        negotiationOffer: null,
        callsPoliceImmediately: false,
        revealPersonality: true,
        closeAfterDelaySec: null,
        marksWeaponShown: true,
      };
    }

    if (p === 'nervous') {
      if (roll < 0.32 && !isGun) {
        return {
          nextPhase: 'driver_fleeing_car',
          nextExpression: 'fleeing',
          victimDecisionTag: 'Nerwowy · Panika i ucieczka!',
          fearDelta: 25,
          dialogue: '„Nóż?! O nie, nie, nie!” *w panice wrzuca jedynkę i ucieka z piskiem opon*',
          statusNote: 'Nerwowy kierowca spanikował na widok ostrza i odjechał!',
          cashGained: 0,
          driverExits: false,
          carSurrendered: false,
          driverFleesInCar: true,
          driverResists: false,
          playerEnergyLoss: 0,
          playerStressGain: 7,
          negotiationOffer: null,
          callsPoliceImmediately: true,
          revealPersonality: true,
          closeAfterDelaySec: 1.5,
          marksWeaponShown: true,
        };
      }
      return {
        nextPhase: 'confronting',
        nextExpression: 'terrified',
        victimDecisionTag: 'Nerwowy · Panikuje',
        fearDelta: isGun ? 34 : 24,
        dialogue: `„O kurczę, ${weaponWord}... Silnik mi zgasł, ręce mi latają! Czego ode mnie chcesz?!”`,
        statusNote: 'Kierowca trzęsie się ze strachu. Działaj szybko zanim wpadnie na pomysł ucieczki!',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 6,
        negotiationOffer: null,
        callsPoliceImmediately: roll < 0.25,
        revealPersonality: true,
        closeAfterDelaySec: null,
        marksWeaponShown: true,
      };
    }

    if (p === 'reasonable') {
      const offer = Math.max(200, Math.round((driver.cashOnHand * 0.9) / 10) * 10);
      return {
        nextPhase: 'confronting',
        nextExpression: 'negotiating',
        victimDecisionTag: 'Rozsądny · Proponuje układ',
        fearDelta: isGun ? 28 : 20,
        dialogue: `„Widzę ${weaponWord}. Bez nerwów — mogę Ci dać ${offer.toLocaleString('pl-PL')} zł w gotówce i się rozchodzimy, zgoda?”`,
        statusNote: 'Rozsądny kierowca zachowuje zimną krew i próbuje wykupić się gotówką.',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 4,
        negotiationOffer: scene.moneyTaken ? null : offer,
        callsPoliceImmediately: false,
        revealPersonality: true,
        closeAfterDelaySec: null,
        marksWeaponShown: true,
      };
    }

    if (p === 'brave') {
      return {
        nextPhase: 'confronting',
        nextExpression: 'defiant',
        victimDecisionTag: isGun ? 'Pewny siebie · Zaskoczony' : 'Pewny siebie · Kpi z broni',
        fearDelta: isGun ? 24 : 12,
        dialogue: isGun
          ? '„Spluwa w biały dzień? Myślisz, że masz odwagę nacisnąć spust przy świadkach?”'
          : '„Haha, poważnie machasz mi tym nożykiem przed szybą?! Spadaj stąd, nie ruszasz mnie!”',
        statusNote: isGun
          ? 'Pewny siebie kierowca wciąż się stawia — wyceluj mocniej lub wyrzuć go z auta!'
          : 'Sam widok noża nie zrobił na nim wrażenia — przyłóż nóż, zacznij ostro grozić albo wyrzuć go z samochodu!',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 6,
        negotiationOffer: null,
        callsPoliceImmediately: roll < 0.4,
        revealPersonality: true,
        closeAfterDelaySec: null,
        marksWeaponShown: true,
      };
    }

    // Aggressive ("Wkurzony")
    return {
      nextPhase: 'confronting',
      nextExpression: 'angry',
      victimDecisionTag: 'Wkurzony · Grozi odwetem',
      fearDelta: isGun ? 20 : 8,
      dialogue: isGun
        ? '„Wyciągasz na mnie klamkę, śmieciu?! Jeszcze krok i pożałujesz, że tu podszedłeś!”'
        : '„Wyciągasz kosę?! Zaraz otworzę te drzwi tak, że wylecisz na chodnik, gnoju!”',
      statusNote: 'Wkurzony kierowca jest gotów stawić opór! Przyłóż broń mocno albo bądź gotów na szarpaninę.',
      cashGained: 0,
      driverExits: false,
      carSurrendered: false,
      driverFleesInCar: false,
      driverResists: false,
      playerEnergyLoss: 0,
      playerStressGain: 8,
      negotiationOffer: null,
      callsPoliceImmediately: roll < 0.35,
      revealPersonality: true,
      closeAfterDelaySec: null,
      marksWeaponShown: true,
    };
  }

  // =========================================================================
  // 2. PRESS WEAPON ("Przyłóż nóż" / "Wyceluj pistolet")
  // =========================================================================
  if (action === 'press_weapon') {
    const roll = Math.random();
    if (p === 'scared' || p === 'submissive') {
      if (roll < 0.58) {
        return {
          nextPhase: 'driver_exiting',
          nextExpression: 'terrified',
          victimDecisionTag: 'Załamany · Ucieka z auta!',
          fearDelta: 48,
          dialogue: isGun
            ? '„AAA! Zabierz tę lufę! Wysiadam, bierz wszystko, tylko mnie nie zabijaj!”'
            : '„NIE! Nie tnij mnie! Już otwieram drzwi, bierz ten samochód, błagam!”',
          statusNote: 'Kierowca kompletnie się załamał — otwiera drzwi i porzuca pojazd!',
          cashGained: 0,
          driverExits: true,
          carSurrendered: true,
          driverFleesInCar: false,
          driverResists: false,
          playerEnergyLoss: 0,
          playerStressGain: 10,
          negotiationOffer: null,
          callsPoliceImmediately: true,
          revealPersonality: true,
          closeAfterDelaySec: null,
          marksWeaponShown: true,
          marksWeaponPressed: true,
        };
      }
      return {
        nextPhase: 'confronting',
        nextExpression: 'terrified',
        victimDecisionTag: 'Sparaliżowany strachem',
        fearDelta: 45,
        dialogue: '„Nie ruszam się! Oddycham spokojnie... Bierz co chcesz, tylko zabierz to od mojej twarzy!”',
        statusNote: 'Kierowca jest całkowicie sparaliżowany — każ mu wysiąść albo wyrzuć go z samochodu!',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 9,
        negotiationOffer: null,
        callsPoliceImmediately: false,
        revealPersonality: true,
        closeAfterDelaySec: null,
        marksWeaponShown: true,
        marksWeaponPressed: true,
      };
    }

    if (p === 'reasonable') {
      return {
        nextPhase: 'confronting',
        nextExpression: 'terrified',
        victimDecisionTag: 'Rozsądny · Poddaje się presji',
        fearDelta: 40,
        dialogue: '„Dobra, dobra! Bez gwałtownych ruchów... Poddaję się, mów czy mam wysiadać czy oddać portfel.”',
        statusNote: 'Przyłóżenie broni przekonało rozsądnego kierowcę — teraz bez oporu wykona Twoje polecenie.',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 8,
        negotiationOffer: null,
        callsPoliceImmediately: false,
        revealPersonality: true,
        closeAfterDelaySec: null,
        marksWeaponShown: true,
        marksWeaponPressed: true,
      };
    }

    if (p === 'nervous') {
      if (roll < 0.36) {
        return {
          nextPhase: 'driver_exiting',
          nextExpression: 'terrified',
          victimDecisionTag: 'Nerwowy · Wyskakuje z wozu!',
          fearDelta: 44,
          dialogue: '„AAA!! Zostaw mnie!” *w panice odpina pas i wyskakuje na ulicę*',
          statusNote: 'Spanikowany kierowca sam wyskoczył z auta i ucieka pieszo!',
          cashGained: 0,
          driverExits: true,
          carSurrendered: true,
          driverFleesInCar: false,
          driverResists: false,
          playerEnergyLoss: 0,
          playerStressGain: 9,
          negotiationOffer: null,
          callsPoliceImmediately: true,
          revealPersonality: true,
          closeAfterDelaySec: null,
          marksWeaponShown: true,
          marksWeaponPressed: true,
        };
      }
      if (roll < 0.62) {
        return {
          nextPhase: 'driver_fleeing_car',
          nextExpression: 'fleeing',
          victimDecisionTag: 'Nerwowy · Wciska gaz!',
          fearDelta: 30,
          dialogue: '„NIE! Przepraszam!” *szarpie kierownicą i rusza z piskiem opon*',
          statusNote: 'Kierowca nie wytrzymał napięcia i wcisnął gaz do dechy!',
          cashGained: 0,
          driverExits: false,
          carSurrendered: false,
          driverFleesInCar: true,
          driverResists: false,
          playerEnergyLoss: 4,
          playerStressGain: 10,
          negotiationOffer: null,
          callsPoliceImmediately: true,
          revealPersonality: true,
          closeAfterDelaySec: 1.5,
          marksWeaponShown: true,
          marksWeaponPressed: true,
        };
      }
      return {
        nextPhase: 'confronting',
        nextExpression: 'terrified',
        victimDecisionTag: 'Nerwowy · Złamany strachem',
        fearDelta: 38,
        dialogue: '„Dobrze, nie strzelaj, nie tnij! Już puszczam kierownicę, co mam robić?!”',
        statusNote: 'Kierowca puścił kierownicę — każ mu wysiąść lub wyrzuć go z samochodu!',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 8,
        negotiationOffer: null,
        callsPoliceImmediately: false,
        revealPersonality: true,
        closeAfterDelaySec: null,
        marksWeaponShown: true,
        marksWeaponPressed: true,
      };
    }

    if (p === 'brave') {
      if (roll < (isGun ? 0.72 : 0.56)) {
        return {
          nextPhase: 'confronting',
          nextExpression: 'shocked',
          victimDecisionTag: 'Pewny siebie · Złamany!',
          fearDelta: isGun ? 46 : 36,
          dialogue: isGun
            ? '„Kurwa, spokojnie! Palec z dala od spustu... Widzę, że nie żartujesz.”'
            : '„Eej, ostrożnie z tym ostrzem przy szyi! Dobra, nie kozaczę już — mów czego chcesz.”',
          statusNote: 'Pewny siebie kierowca stracił rezon! Teraz możesz kazać mu wysiąść lub wyrzucić go z auta.',
          cashGained: 0,
          driverExits: false,
          carSurrendered: false,
          driverFleesInCar: false,
          driverResists: false,
          playerEnergyLoss: 0,
          playerStressGain: 9,
          negotiationOffer: null,
          callsPoliceImmediately: false,
          revealPersonality: true,
          closeAfterDelaySec: null,
          marksWeaponShown: true,
          marksWeaponPressed: true,
        };
      }
      return {
        nextPhase: 'driver_fleeing_car',
        nextExpression: 'defiant',
        victimDecisionTag: 'Pewny siebie · Ryzykuje ucieczkę!',
        fearDelta: 15,
        dialogue: '„Nie ze mną te numery!” *zatrzaskuje blokadę i wciska gaz*',
        statusNote: 'Pewny siebie kierowca zaryzykował i uciekł samochodem, dzwoniąc na 112!',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: true,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 10,
        negotiationOffer: null,
        callsPoliceImmediately: true,
        revealPersonality: true,
        closeAfterDelaySec: 1.5,
        marksWeaponShown: true,
        marksWeaponPressed: true,
      };
    }

    // Aggressive ("Wkurzony")
    if (roll < (isGun ? 0.58 : 0.38)) {
      return {
        nextPhase: 'confronting',
        nextExpression: 'angry',
        victimDecisionTag: 'Wkurzony · Cofa się przed bronią',
        fearDelta: isGun ? 42 : 30,
        dialogue: isGun
          ? '„Spokojnie z tą lufą, psycholu! Dobra, ręce mam w górze, ale zapamiętam ten ryj!”'
          : '„Tkniesz mnie tym ostrzem i pożałujesz... Dobra, bez ruchów, czego chcesz?!”',
        statusNote: 'Wkurzony kierowca wreszcie spuścił z tonu! Przejmij auto zanim odzyska odwagę.',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 11,
        negotiationOffer: null,
        callsPoliceImmediately: true,
        revealPersonality: true,
        closeAfterDelaySec: null,
        marksWeaponShown: true,
        marksWeaponPressed: true,
      };
    }

    return {
      nextPhase: 'driver_resisting',
      nextExpression: 'angry',
      victimDecisionTag: 'Wkurzony · Atakuje i ucieka!',
      fearDelta: 0,
      dialogue: '„Odsuń to ode mnie, skurwysynu!” *łapie za drzwi, uderza Cię w bark i daje po gazie*',
      statusNote: 'Wkurzony kierowca wpadł w szał, odepchnął Cię i uciekł z piskiem opon!',
      cashGained: 0,
      driverExits: false,
      carSurrendered: false,
      driverFleesInCar: true,
      driverResists: true,
      playerEnergyLoss: 12,
      playerStressGain: 14,
      negotiationOffer: null,
      callsPoliceImmediately: true,
      revealPersonality: true,
      closeAfterDelaySec: 1.7,
      marksWeaponShown: true,
      marksWeaponPressed: true,
    };
  }

  // =========================================================================
  // 3. THREATEN VERBALLY ("Zacznij grozić")
  // =========================================================================
  if (action === 'threaten_verbally') {
    const roll = Math.random();
    if (p === 'scared' || p === 'submissive') {
      return {
        nextPhase: 'confronting',
        nextExpression: 'terrified',
        victimDecisionTag: 'Wystraszony · Błaga o spokój',
        fearDelta: 26,
        dialogue: '„Proszę, nie krzycz! Zrobię wszystko, nie bij mnie, kluczyki są w stacyjce!”',
        statusNote: 'Twoje groźby złamały opór kierowcy — możesz kazać mu wysiąść lub wyrzucić go z auta!',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 5,
        negotiationOffer: null,
        callsPoliceImmediately: false,
        revealPersonality: true,
        closeAfterDelaySec: null,
        marksThreatened: true,
      };
    }

    if (p === 'nervous') {
      if (roll < 0.28) {
        return {
          nextPhase: 'driver_fleeing_car',
          nextExpression: 'fleeing',
          victimDecisionTag: 'Nerwowy · Ucieka w panice!',
          fearDelta: 20,
          dialogue: '„O Boże, to napad! Spadam stąd!” *szarpie auto i odjeżdża*',
          statusNote: 'Krzyki spłoszyły nerwowego kierowcę — uciekł i dzwoni na 112!',
          cashGained: 0,
          driverExits: false,
          carSurrendered: false,
          driverFleesInCar: true,
          driverResists: false,
          playerEnergyLoss: 0,
          playerStressGain: 6,
          negotiationOffer: null,
          callsPoliceImmediately: true,
          revealPersonality: true,
          closeAfterDelaySec: 1.5,
          marksThreatened: true,
        };
      }
      return {
        nextPhase: 'confronting',
        nextExpression: 'shocked',
        victimDecisionTag: 'Nerwowy · Trzęsie się',
        fearDelta: 24,
        dialogue: '„Dobra, dobra, nie drzyj się! Już się nie ruszam, tylko nie rób mi krzywdy!”',
        statusNote: 'Kierowca kuli się na fotelu — pokaż broń albo każ mu wysiąść.',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 5,
        negotiationOffer: null,
        callsPoliceImmediately: false,
        revealPersonality: true,
        closeAfterDelaySec: null,
        marksThreatened: true,
      };
    }

    if (p === 'reasonable') {
      const offer = Math.max(180, Math.round((driver.cashOnHand * 0.8) / 10) * 10);
      return {
        nextPhase: 'confronting',
        nextExpression: 'negotiating',
        victimDecisionTag: 'Rozsądny · Chce się dogadać',
        fearDelta: 18,
        dialogue: `„Spokojnie, krzyki tylko ściągną policję. Dam Ci ${offer.toLocaleString('pl-PL')} zł, weź je i odpuść.”`,
        statusNote: 'Rozsądny kierowca zachowuje spokój i negocjuje. Przyłóż broń, jeśli chcesz samochód.',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 4,
        negotiationOffer: scene.moneyTaken ? null : offer,
        callsPoliceImmediately: false,
        revealPersonality: true,
        closeAfterDelaySec: null,
        marksThreatened: true,
      };
    }

    if (p === 'brave') {
      return {
        nextPhase: 'confronting',
        nextExpression: 'defiant',
        victimDecisionTag: 'Pewny siebie · Nie daje się zastraszyć',
        fearDelta: 10,
        dialogue: '„Na mnie ten krzyk nie działa, koleżko. Masz coś mocniejszego czy tylko straszysz gębą?”',
        statusNote: 'Same groźby słowne to za mało na pewnego siebie kierowcę — pokaż lub przyłóż broń!',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 6,
        negotiationOffer: null,
        callsPoliceImmediately: roll < 0.3,
        revealPersonality: true,
        closeAfterDelaySec: null,
        marksThreatened: true,
      };
    }

    // Aggressive ("Wkurzony")
    return {
      nextPhase: 'confronting',
      nextExpression: 'angry',
      victimDecisionTag: 'Wkurzony · Pyskuje i grozi',
      fearDelta: 6,
      dialogue: '„Do kogo Ty tak drzesz mordę?! Zaraz wyjdę i sam Ci pokażę, kto tu będzie uciekał!”',
      statusNote: 'Słowne groźby tylko go rozwścieczyły — użyj broni albo przygotuj się na walkę!',
      cashGained: 0,
      driverExits: false,
      carSurrendered: false,
      driverFleesInCar: false,
      driverResists: false,
      playerEnergyLoss: 0,
      playerStressGain: 7,
      negotiationOffer: null,
      callsPoliceImmediately: roll < 0.25,
      revealPersonality: true,
      closeAfterDelaySec: null,
      marksThreatened: true,
    };
  }

  // =========================================================================
  // 4. ACCEPT NEGOTIATION
  // =========================================================================
  if (action === 'accept_negotiation' && scene.negotiationOfferedAmount && !scene.moneyTaken) {
    return {
      nextPhase: 'handing_money',
      nextExpression: 'negotiating',
      victimDecisionTag: 'Układ przyjęty · Przekazuje gotówkę',
      fearDelta: -5,
      dialogue: `„Mądra decyzja. Masz ${scene.negotiationOfferedAmount.toLocaleString('pl-PL')} zł w gotówce — weź je i pozwól mi odjechać.”`,
      statusNote: `Kierowca przekazuje uzgodnioną kwotę ${scene.negotiationOfferedAmount.toLocaleString('pl-PL')} zł.`,
      cashGained: scene.negotiationOfferedAmount,
      driverExits: false,
      carSurrendered: false,
      driverFleesInCar: false,
      driverResists: false,
      playerEnergyLoss: 0,
      playerStressGain: 5,
      negotiationOffer: null,
      callsPoliceImmediately: Math.random() < 0.55,
      revealPersonality: true,
      closeAfterDelaySec: null,
    };
  }

  // =========================================================================
  // 5. DEMAND CASH ("Zażądaj gotówki") OR DEMAND BLIK TRANSFER
  // =========================================================================
  if (action === 'demand_cash' || action === 'demand_blik') {
    const isBlik = action === 'demand_blik';
    if (isBlik && scene.blikDemanded) {
      return {
        nextPhase: 'confronting',
        nextExpression: 'terrified',
        victimDecisionTag: 'BLIK już wysłany',
        fearDelta: 0,
        dialogue: '„Przecież już wykonałem przelew BLIK na Twój numer! Moja aplikacja bankowa więcej nie puści!”',
        statusNote: 'Przelew BLIK od kierowcy został już zrealizowany.',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 1,
        negotiationOffer: null,
        callsPoliceImmediately: false,
        revealPersonality: true,
        closeAfterDelaySec: null,
      };
    }
    if (!isBlik && scene.cashTaken) {
      return {
        nextPhase: 'confronting',
        nextExpression: 'terrified',
        victimDecisionTag: 'Pusty portfel',
        fearDelta: 0,
        dialogue: '„Przecież oddałem Ci już cały portfel! Nie mam przy sobie ani złotówki w gotówce!”',
        statusNote: 'Kierowca nie ma już przy sobie gotówki w portfelu.',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 1,
        negotiationOffer: null,
        callsPoliceImmediately: false,
        revealPersonality: true,
        closeAfterDelaySec: null,
      };
    }

    const amount = isBlik
      ? Math.max(300, Math.round((driver.marketValue >= 250000 ? 1200 : 650) / 50) * 50)
      : driver.cashOnHand;

    return {
      nextPhase: 'handing_money',
      nextExpression: 'terrified',
      victimDecisionTag: isBlik ? 'Wpisuje kod BLIK w telefonie' : 'Oddaje gotówkę z portfela',
      fearDelta: isBlik ? 14 : 10,
      dialogue: isBlik
        ? `„O rany, BLIK...? Dobra, już generuję kod w aplikacji mobilnej na telefonie i dyktuję: dyktuję kod BLIK na ${amount.toLocaleString('pl-PL')} zł, tylko nie rób mi krzywdy!”`
        : `„Już, już! Masz całą gotówkę z portfela — ${amount.toLocaleString('pl-PL')} zł! Tylko mnie wypuść!”`,
      statusNote: isBlik
        ? `Kierowca podyktował kod BLIK i przelał ${amount.toLocaleString('pl-PL')} zł na Twoje konto!`
        : `Kierowca oddał ${amount.toLocaleString('pl-PL')} zł w gotówce.`,
      cashGained: amount,
      driverExits: false,
      carSurrendered: false,
      driverFleesInCar: false,
      driverResists: false,
      playerEnergyLoss: 0,
      playerStressGain: 6,
      negotiationOffer: null,
      callsPoliceImmediately: Math.random() < (isBlik ? 0.35 : 0.2),
      revealPersonality: true,
      closeAfterDelaySec: null,
    };
  }

  // =========================================================================
  // 6. TEXT FAMILY BLIK VIA STOLEN PHONE ("Napisz do bliskich o pilną gotówkę")
  // =========================================================================
  if (action === 'text_family_blik') {
    if (scene.familyBlikTexted) {
      return {
        nextPhase: 'confronting',
        nextExpression: 'terrified',
        victimDecisionTag: 'SMS do bliskich wysłany',
        fearDelta: 0,
        dialogue: '„Przecież już wysłałem rozpaczliwy SMS do żony z Twoim numerem BLIK! Ktoś zaraz odeśle przelew!”',
        statusNote: 'SMS z prośbą o pilny przelew BLIK został już wysłany z telefonu ofiary.',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 1,
        negotiationOffer: null,
        callsPoliceImmediately: false,
        revealPersonality: true,
        closeAfterDelaySec: null,
      };
    }

    const familyAmount = Math.max(500, Math.round((700 + Math.random() * 1800) / 100) * 100);
    return {
      nextPhase: 'handing_money',
      nextExpression: 'terrified',
      victimDecisionTag: 'Wysyła SMS do bliskich o pilną kasę',
      fearDelta: 16,
      dialogue: `„Piszę na Messengerze / SMS do bliskich z mojego telefonu: „Cześć kochanie, mam pilną stówkę do zapłaty w warsztacie, odeślij pilnie ${familyAmount.toLocaleString('pl-PL')} zł BLIKiem na ten numer!”... Już wysłane!”`,
      statusNote: `Bliski kierowcy odkmenił SMS i odesłał pilny przelew BLIK na kwotę ${familyAmount.toLocaleString('pl-PL')} zł!`,
      cashGained: familyAmount,
      driverExits: false,
      carSurrendered: false,
      driverFleesInCar: false,
      driverResists: false,
      playerEnergyLoss: 0,
      playerStressGain: 5,
      negotiationOffer: null,
      callsPoliceImmediately: Math.random() < 0.25,
      revealPersonality: true,
      closeAfterDelaySec: null,
    };
  }

  // =========================================================================
  // 6. PULL OUT OF CAR ("Wyrzuć z samochodu")
  // =========================================================================
  if (action === 'pull_out_car') {
    const pullSuccessChance = clampNum(
      (p === 'submissive'
        ? 0.96
        : p === 'scared'
          ? 0.92
          : p === 'nervous'
            ? 0.82
            : p === 'reasonable'
              ? 0.84
              : p === 'brave'
                ? 0.56
                : 0.44) +
        (currentFear / 100) * 0.28 +
        (scene.weaponPressed ? 0.16 : scene.weaponShown ? 0.08 : 0) +
        (isGun ? 0.08 : 0),
      0.25,
      0.98
    );

    if (Math.random() < pullSuccessChance) {
      const minorScuffle = p === 'aggressive' || p === 'brave';
      return {
        nextPhase: 'driver_exiting',
        nextExpression: 'terrified',
        victimDecisionTag: minorScuffle ? 'Wyrzucony siłą po szarpaninie!' : 'Wyrzucony na asfalt!',
        fearDelta: 35,
        dialogue: minorScuffle
          ? '„Aaa! Puszczaj mnie, draniu!!” *szarpiesz drzwi, wyciągasz kierowcę za kurtkę i rzucasz na asfalt*'
          : '„AA! Zostaw mnie, nie bij!” *otwierasz drzwi i jednym ruchem wyrzucasz kierowcę z fotela*',
        statusNote: minorScuffle
          ? 'Po krótkiej szarpaninie wyrzuciłeś kierowcę z samochodu! Silnik wciąż chodzi — wsiadaj!'
          : 'Wyrzuciłeś kierowcę z samochodu na asfalt! Pojazd jest otwarty i gotowy do odjazdu.',
        cashGained: 0,
        driverExits: true,
        driverPulledOut: true,
        carSurrendered: true,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: minorScuffle ? 8 : 3,
        playerStressGain: 13,
        negotiationOffer: null,
        callsPoliceImmediately: true,
        revealPersonality: true,
        closeAfterDelaySec: null,
      };
    }

    return {
      nextPhase: 'driver_resisting',
      nextExpression: 'angry',
      victimDecisionTag: 'Wkurzony · Odepchnął Cię i uciekł!',
      fearDelta: 0,
      dialogue: '„Łapy precz ode mnie!” *odpiera atak, zatrzaskuje drzwi i wciska gaz do dechy*',
      statusNote: 'Kierowca wyrwał się podczas próby wyciągnięcia z fotela, uderzył Cię i uciekł!',
      cashGained: 0,
      driverExits: false,
      carSurrendered: false,
      driverFleesInCar: true,
      driverResists: true,
      playerEnergyLoss: 14,
      playerStressGain: 15,
      negotiationOffer: null,
      callsPoliceImmediately: true,
      revealPersonality: true,
      closeAfterDelaySec: 1.7,
    };
  }

  // =========================================================================
  // 7. DEMAND CAR ("Zażądaj oddania samochodu") OR ORDER EXIT ("Każ mu wysiąść")
  // =========================================================================
  const isDemandCar = action === 'demand_car';
  const complianceBoost = currentFear / 100;

  if (
    p === 'submissive' ||
    (p === 'scared' && (weaponPower >= 0.85 || currentFear >= 55 || Math.random() < 0.84))
  ) {
    return {
      nextPhase: 'driver_exiting',
      nextExpression: 'terrified',
      victimDecisionTag: p === 'submissive' ? 'Uległy · Oddaje auto' : 'Wystraszony · Wysiada',
      fearDelta: 20,
      dialogue: isDemandCar
        ? '„Dobrze, dobrze! Bierz samochód, kluczyki są w stacyjce — już wysiadam z rękami w górze!”'
        : '„Już wysiadam! Nie rób mi nic, zostawiam auto włączone!”',
      statusNote: 'Kierowca poddaje się, otwiera drzwi i opuszcza pojazd.',
      cashGained: 0,
      driverExits: true,
      carSurrendered: true,
      driverFleesInCar: false,
      driverResists: false,
      playerEnergyLoss: 0,
      playerStressGain: 10,
      negotiationOffer: null,
      callsPoliceImmediately: true,
      revealPersonality: true,
      closeAfterDelaySec: null,
    };
  }

  if (p === 'scared') {
    return {
      nextPhase: 'driver_exiting',
      nextExpression: 'terrified',
      victimDecisionTag: 'Wystraszony · Ucieka pieszo',
      fearDelta: 22,
      dialogue: '„Błagam, zostaw mnie! Wysiadam, zabieraj ten samochód!”',
      statusNote: 'Wystraszony kierowca wysiada z podniesionymi rękami.',
      cashGained: 0,
      driverExits: true,
      carSurrendered: true,
      driverFleesInCar: false,
      driverResists: false,
      playerEnergyLoss: 0,
      playerStressGain: 10,
      negotiationOffer: null,
      callsPoliceImmediately: true,
      revealPersonality: true,
      closeAfterDelaySec: null,
    };
  }

  if (p === 'reasonable') {
    if (!scene.moneyTaken && !scene.negotiationOfferedAmount && isDemandCar && currentFear < 65) {
      const offer = Math.max(250, Math.round((driver.cashOnHand * 1.15) / 10) * 10);
      return {
        nextPhase: 'confronting',
        nextExpression: 'negotiating',
        victimDecisionTag: 'Rozsądny · Negocjuje gotówkę',
        fearDelta: 12,
        dialogue: `„Posłuchaj rozsądnie — ten ${driver.brand} ma GPS i policja namierzy go w 10 minut. Weź lepiej ${offer.toLocaleString('pl-PL')} zł w gotówce i zostaw mi wóz!”`,
        statusNote: 'Rozsądny kierowca proponuje układ: gotówka zamiast auta.',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 4,
        negotiationOffer: offer,
        callsPoliceImmediately: false,
        revealPersonality: true,
        closeAfterDelaySec: null,
      };
    }
    return {
      nextPhase: 'driver_exiting',
      nextExpression: 'terrified',
      victimDecisionTag: 'Rozsądny · Poddaje pojazd',
      fearDelta: 25,
      dialogue:
        '„Dobra, życie jest ważniejsze niż blacha... Wysiadam powoli, kluczyki zostają w środku.”',
      statusNote: 'Kierowca uznał, że opór nie ma sensu i oddaje samochód.',
      cashGained: 0,
      driverExits: true,
      carSurrendered: true,
      driverFleesInCar: false,
      driverResists: false,
      playerEnergyLoss: 0,
      playerStressGain: 11,
      negotiationOffer: null,
      callsPoliceImmediately: true,
      revealPersonality: true,
      closeAfterDelaySec: null,
    };
  }

  if (p === 'nervous') {
    const fleesInCar =
      Math.random() < clampNum((isGun ? 0.36 : 0.56) - complianceBoost * 0.25, 0.15, 0.65);
    if (fleesInCar) {
      return {
        nextPhase: 'driver_fleeing_car',
        nextExpression: 'fleeing',
        victimDecisionTag: 'Nerwowy · Ucieka autem!',
        fearDelta: 15,
        dialogue: '„O nie, nie wysiądę! Przepraszam!” *szarpie kierownicą i ucieka z piskiem opon*',
        statusNote: 'Nerwowy kierowca w panice wcisnął gaz i uciekł samochodem!',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: true,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 9,
        negotiationOffer: null,
        callsPoliceImmediately: true,
        revealPersonality: true,
        closeAfterDelaySec: 1.5,
      };
    }
    return {
      nextPhase: 'driver_exiting',
      nextExpression: 'terrified',
      victimDecisionTag: 'Nerwowy · Wyskakuje z auta',
      fearDelta: 25,
      dialogue: '„Jezu, dobrze, wysiadam! Nie rób mi nic, uciekam!”',
      statusNote: 'Spanikowany kierowca wyskoczył z auta i rzucił się do ucieczki!',
      cashGained: 0,
      driverExits: true,
      carSurrendered: true,
      driverFleesInCar: false,
      driverResists: false,
      playerEnergyLoss: 0,
      playerStressGain: 10,
      negotiationOffer: null,
      callsPoliceImmediately: true,
      revealPersonality: true,
      closeAfterDelaySec: null,
    };
  }

  if (p === 'brave') {
    const yieldsChance = clampNum(
      (isGun ? 0.45 : 0.22) +
        (scene.weaponPressed ? 0.35 : scene.weaponShown ? 0.12 : 0) +
        complianceBoost * 0.3,
      0.15,
      0.88
    );
    if (Math.random() < yieldsChance) {
      return {
        nextPhase: 'driver_exiting',
        nextExpression: 'defiant',
        victimDecisionTag: 'Pewny siebie · Wysiada niechętnie',
        fearDelta: 18,
        dialogue: '„Dobra, wysiadam... Ale masz na sobie kamery i mój opis, daleko nie zajedziesz!”',
        statusNote: 'Pewny siebie kierowca uległ pod presją i opuścił pojazd.',
        cashGained: 0,
        driverExits: true,
        carSurrendered: true,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 12,
        negotiationOffer: null,
        callsPoliceImmediately: true,
        revealPersonality: true,
        closeAfterDelaySec: null,
      };
    }
    return {
      nextPhase: 'driver_fleeing_car',
      nextExpression: 'defiant',
      victimDecisionTag: 'Pewny siebie · Blokuje drzwi i ucieka!',
      fearDelta: 0,
      dialogue: '„Po moim trupie oddam Ci ten samochód! Blokuję drzwi — widzimy się w sądzie!”',
      statusNote: 'Pewny siebie kierowca zablokował zamki, odmówił współpracy i odjechał!',
      cashGained: 0,
      driverExits: false,
      carSurrendered: false,
      driverFleesInCar: true,
      driverResists: false,
      playerEnergyLoss: 0,
      playerStressGain: 10,
      negotiationOffer: null,
      callsPoliceImmediately: true,
      revealPersonality: true,
      closeAfterDelaySec: 1.6,
    };
  }

  // Aggressive ("Wkurzony")
  const aggYieldChance = clampNum(
    (isGun ? 0.35 : 0.12) + (scene.weaponPressed ? 0.32 : 0) + complianceBoost * 0.25,
    0.1,
    0.78
  );
  if (Math.random() < aggYieldChance) {
    return {
      nextPhase: 'driver_exiting',
      nextExpression: 'angry',
      victimDecisionTag: 'Wkurzony · Oddaje auto wściekły',
      fearDelta: 16,
      dialogue: '„Masz farta, że trzymasz broń... Bierz to auto, ale policja dorwie Cię dziś wieczorem!”',
      statusNote: 'Wkurzony kierowca cofnął się przed bronią i wysiadł z pojazdu.',
      cashGained: 0,
      driverExits: true,
      carSurrendered: true,
      driverFleesInCar: false,
      driverResists: false,
      playerEnergyLoss: 0,
      playerStressGain: 14,
      negotiationOffer: null,
      callsPoliceImmediately: true,
      revealPersonality: true,
      closeAfterDelaySec: null,
    };
  }

  return {
    nextPhase: 'driver_resisting',
    nextExpression: 'angry',
    victimDecisionTag: 'Wkurzony · Stawia opór i ucieka!',
    fearDelta: 0,
    dialogue: '„Wynocha od mojego wozu!” *gwałtownie otwiera drzwi, uderza Cię i daje gazu*',
    statusNote: 'Wkurzony kierowca stawił opór — odniosłeś lekkie obrażenia, a auto odjechało!',
    cashGained: 0,
    driverExits: false,
    carSurrendered: false,
    driverFleesInCar: true,
    driverResists: true,
    playerEnergyLoss: 15,
    playerStressGain: 16,
    negotiationOffer: null,
    callsPoliceImmediately: true,
    revealPersonality: true,
    closeAfterDelaySec: 1.7,
  };
}

export function buildOwnedCarFromTrafficDriver(
  driver: TrafficDriverProfile,
  acquiredDate: string
): OwnedCar {
  const model =
    SHOWROOM_MODELS.find((m) => m.id === driver.modelId) ?? SHOWROOM_MODELS[0];
  const calc = calculateModelConfiguration(model);
  const config = {
    ...calc.config,
    paintHex: driver.paintHex || calc.config.paintHex,
  };
  return ensureCarKeyProfile(
    {
      id: makeUid('car_hijack'),
      config,
      year: driver.year,
      mileageKm: 8500 + Math.floor(Math.random() * 64000),
      purchasePrice: 0,
      currentValue: driver.marketValue,
      monthlyUpkeep: Math.max(380, calc.monthlyUpkeep),
      acquiredDate,
      source: 'olx',
      scenery: 'street',
      plateNumber: driver.plateNumber,
      fuelPct: 48 + Math.floor(Math.random() * 44),
      techPct: 84 + Math.floor(Math.random() * 14),
      isStolenUnregistered: true,
      stolenFromDriverName: driver.name,
      stolenReportedToPolice: true,
    },
    { provenanceOverride: 'stolen_hijacked_key', randomRoll: true }
  );
}

function deriveLegalStatusSimple(legal: LegalState): LegalState['status'] {
  if (legal.prisonSentence && legal.prisonSentence.remainingMinutes > 0) return 'SKAZANY';
  if (legal.wantedByPolice) return 'POSZUKIWANY';
  if (legal.activeInvestigation) return 'PODEJRZANY';
  return 'NIEPOSZUKIWANY';
}

function addDaysIsoLocal(dateIso: string, days: number): string {
  const [y, m, d] = (dateIso || '2026-09-01').split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 9) - 1, (d || 1) + days));
  return dt.toISOString().slice(0, 10);
}

export function escalateLegalForCarjacking(
  state: SaveGame,
  params: {
    crimeTitle: string;
    crimeDesc: string;
    estimatedFine: number;
    estimatedPrisonDays: number;
    wantedDelta: number;
    reportedImmediately: boolean;
    stolenPlate?: string;
    wasDaylight: boolean;
    witnessesCount: number;
    isFailedVehicleTheft?: boolean;
    victimVehicleLabel?: string;
    victimVehicleValue?: number;
  }
): {
  nextLegal: LegalState;
  wantedLevelAfter: number;
  reported: boolean;
  restitutionTotalPln: number;
} {
  const cur = state.legal;
  const hasBalaclava = Boolean(state.equippedGear?.balaclavaId);
  const reportProb = params.reportedImmediately
    ? 1.0
    : clampNum(
        (params.wasDaylight ? 0.55 : 0.3) +
          params.witnessesCount * 0.18 -
          (hasBalaclava ? 0.22 : 0),
        0.15,
        0.98
      );
  const reported = Math.random() < reportProb;

  const existingPlates = cur.wantedPlates || [];
  const nextPlates =
    params.stolenPlate && !existingPlates.includes(params.stolenPlate)
      ? [params.stolenPlate, ...existingPlates].slice(0, 12)
      : existingPlates;

  if (!reported && !params.stolenPlate) {
    return {
      nextLegal: cur,
      wantedLevelAfter: cur.wantedLevel || 0,
      reported: false,
      restitutionTotalPln: 0,
    };
  }

  const nextWantedLevel = clampNum((cur.wantedLevel || 0) + params.wantedDelta, 1, 5);
  const immediateId = !hasBalaclava || params.witnessesCount >= 2;
  const caseNumber = `II K ${100 + Math.floor(Math.random() * 880)}/26`;
  const assignedJudge = pickJudgeForCase(params.estimatedFine + state.currentTimeMinutes + params.witnessesCount * 23);
  const victimVehicleVal = Math.max(0, Math.round(params.victimVehicleValue || 0));
  const finePenalty = Math.max(500, Math.round(params.estimatedFine));
  const shouldBillFailedTheftRestitution =
    Boolean(params.isFailedVehicleTheft && victimVehicleVal > 0 && immediateId);
  const restitutionTotalPln = shouldBillFailedTheftRestitution
    ? victimVehicleVal + finePenalty
    : 0;
  const evidenceItems = [
    `Zeznanie poszkodowanego kierowcy (${params.crimeTitle})`,
    ...(params.witnessesCount > 0
      ? [`Zeznania ${params.witnessesCount} świadków zdarzenia (zgłoszenie 112)`]
      : []),
    ...(params.stolenPlate ? [`Komunikat ANPR dla skradzionych tablic: ${params.stolenPlate}`] : []),
    ...(hasBalaclava
      ? ['Monitoring miejski (sprawca w kominiarce — brak identyfikacji twarzy)']
      : ['Nagranie monitoringu + bezpośrednie rozpoznanie twarzy sprawcy']),
  ];

  const newCase: CourtCaseRecord = {
    id: makeUid('case_cj'),
    caseNumber,
    filedDate: state.currentDate,
    charges: [params.crimeTitle, 'Art. 280 § 2 KK — Rozbój z użyciem niebezpiecznego narzędzia'],
    summary: params.crimeDesc,
    severity: 'car_theft',
    status: 'awaiting_plea',
    proceedingStatus: 'PODEJRZANY',
    basePrisonDays: params.estimatedPrisonDays,
    baseFineAmount: params.estimatedFine,
    victimDamagesPln:
      params.isFailedVehicleTheft && victimVehicleVal > 0
        ? victimVehicleVal
        : params.estimatedFine,
    judgeProfile: assignedJudge,
    evidenceStrength: hasBalaclava ? 'weak' : 'strong',
    evidenceItems,
  };

  if (immediateId) {
    const restitutionFine = shouldBillFailedTheftRestitution
      ? buildVehicleTheftRestitutionFine({
          id: makeUid('fine_cj'),
          vehicleLabel: params.victimVehicleLabel || params.crimeTitle,
          vehicleValuePln: victimVehicleVal,
          finePenaltyPln: finePenalty,
          issuedDate: state.currentDate,
          dueDate: addDaysIsoLocal(state.currentDate, 14),
          ticketNumber: `KMP/${state.currentDate.slice(0, 4)}/${1000 + Math.floor(Math.random() * 8999)}`,
          authority: 'Sąd Rejonowy / Komenda Policji (Art. 46 § 1 KK + grzywna)',
          location: 'Zdarzenie drogowe / Próba kradzieży pojazdu',
        })
      : null;

    const nextRegistry = updateCaseRegistryStatus(
      cur.caseRegistry,
      caseNumber,
      'PODEJRZANY',
      state.currentDate,
      'Ustalenie podejrzanego po zgłoszeniu 112',
      !hasBalaclava
        ? `Poszkodowany i monitoring rozpoznali sprawcę (${params.crimeTitle}). Wszczął się pościg / poszukiwania.`
        : `Świadkowie (${params.witnessesCount}) przekazali rysopis podejrzanego w sprawie ${params.crimeTitle}.`,
      {
        title: params.crimeTitle,
        crimeCategory: 'Kradzież z rozbojem / napad na kierowcę',
        perpetratorKnown: true,
        evidenceSummary: evidenceItems,
        judgeName: assignedJudge.name,
        judgeStyle: assignedJudge.style,
      }
    );
    const updated: LegalState = {
      ...cur,
      wantedByPolice: true,
      wantedLevel: nextWantedLevel,
      wantedPlates: nextPlates,
      wantedReason: params.crimeTitle,
      wantedSeverity: 'car_theft',
      wantedEstimatedFine: Math.max(cur.wantedEstimatedFine || 0, params.estimatedFine),
      wantedEstimatedPrisonDays: Math.min(
        3650,
        Math.max(cur.wantedEstimatedPrisonDays || 0, params.estimatedPrisonDays)
      ),
      courtFines: restitutionFine
        ? [restitutionFine, ...(cur.courtFines || [])]
        : cur.courtFines,
      pendingCourtCases: [newCase, ...(cur.pendingCourtCases || [])],
      caseRegistry: nextRegistry,
      lastLegalNotice: {
        id: makeUid('ln'),
        text: restitutionFine
          ? `🚨 112: Rozpoznano Cię przy nieudanej kradzieży ${params.victimVehicleLabel}! Zasądzono zadośćuczynienie poszkodowanej (${victimVehicleVal.toLocaleString('pl-PL')} zł wartość auta) + karę grzywny (${finePenalty.toLocaleString('pl-PL')} zł) = ${restitutionTotalPln.toLocaleString('pl-PL')} zł (${'★'.repeat(nextWantedLevel)})`
          : params.stolenPlate
            ? `🚨 112: Zgłoszono rozbój i kradzież auta [${params.stolenPlate}]! Status: PODEJRZANY / POSZUKIWANY (${'★'.repeat(nextWantedLevel)})`
            : `🚨 112: Świadkowie zgłosili napad na kierowcę! Poziom poszukiwania: ${'★'.repeat(nextWantedLevel)}`,
        tone: 'danger',
        date: state.currentDate,
      },
    };
    return {
      nextLegal: { ...updated, status: deriveLegalStatusSimple(updated) },
      wantedLevelAfter: nextWantedLevel,
      reported: true,
      restitutionTotalPln,
    };
  }

  // Masked perpetrator with few witnesses -> unknown perpetrator investigation (NIEWYKRYTA / W_TRAKCIE_DOCHODZENIA)
  const invHours = 10 + Math.floor(Math.random() * 14);
  const hasGloves = Boolean(state.equippedGear?.glovesId);
  const invStatus = params.witnessesCount === 0 && hasGloves ? 'NIEWYKRYTA' : 'W_TRAKCIE_DOCHODZENIA';
  const nextRegistry = updateCaseRegistryStatus(
    cur.caseRegistry,
    caseNumber,
    invStatus,
    state.currentDate,
    'Zgłoszenie przestępstwa — sprawca nieznany',
    `Zdarzenie: ${params.crimeTitle}. Sprawca zamaskowany — policja nie ma rysopisu twarzy i prowadzi czynności operacyjne.`,
    {
      title: params.crimeTitle,
      crimeCategory: 'Rozbój / kradzież pojazdu — sprawca nieznany',
      perpetratorKnown: false,
      evidenceSummary: evidenceItems,
    }
  );
  const updated: LegalState = {
    ...cur,
    wantedLevel: Math.max(cur.wantedLevel || 0, params.stolenPlate ? 1 : 0),
    wantedPlates: nextPlates,
    caseRegistry: nextRegistry,
    activeInvestigation: cur.activeInvestigation ?? {
      id: makeUid('inv_cj'),
      crimeLabel: params.crimeTitle,
      startedDate: state.currentDate,
      totalMinutes: invHours * 60,
      remainingMinutes: invHours * 60,
      identificationChance: hasGloves ? 0.22 : 0.42,
      wasDaylight: params.wasDaylight,
      alarmTriggered: true,
      severity: 'car_theft',
      estimatedFine: params.estimatedFine,
      estimatedPrisonDays: params.estimatedPrisonDays,
      proceedingStatus: invStatus,
      perpetratorIdentified: false,
      hasWitnesses: params.witnessesCount > 0,
      hasCctvFootage: params.wasDaylight,
      hasFingerprints: !hasGloves,
      caseRegistryId: caseNumber,
      isFailedVehicleTheft: Boolean(params.isFailedVehicleTheft),
      vehicleLabel: params.victimVehicleLabel,
      vehicleValuePln: victimVehicleVal > 0 ? victimVehicleVal : undefined,
    },
    lastLegalNotice: {
      id: makeUid('ln'),
      text: params.stolenPlate
        ? `📡 Policja rozesłała komunikat ANPR za tablicami [${params.stolenPlate}] (sprawca nieznany — ${invStatus === 'NIEWYKRYTA' ? 'NIEWYKRYTA' : 'W TRAKCIE DOCHODZENIA'}).`
        : `🚔 Zgłoszono zdarzenie bez ustalonego sprawcy (${invStatus === 'NIEWYKRYTA' ? 'NIEWYKRYTA' : 'W TRAKCIE DOCHODZENIA'}).`,
      tone: 'warning',
      date: state.currentDate,
    },
  };
  return {
    nextLegal: { ...updated, status: deriveLegalStatusSimple(updated) },
    wantedLevelAfter: updated.wantedLevel || 0,
    reported: true,
    restitutionTotalPln: 0,
  };
}

/**
 * Records money stolen from a driver into SaveGame cash, crime history, events & police wanted system.
 */
export function resolveCarjackingMoneyTaken(
  state: SaveGame,
  params: {
    driver: TrafficDriverProfile;
    cashAmount: number;
    weaponName: string;
    witnessesCount: number;
    reportedImmediately: boolean;
    wasDaylight: boolean;
    locationLabel: string;
    stressDelta: number;
  }
): { nextState: SaveGame; message: string; reported: boolean; wantedLevelAfter: number } {
  const { driver, cashAmount, weaponName, witnessesCount, reportedImmediately, wasDaylight, locationLabel, stressDelta } = params;
  const fine = clampNum(Math.round(3500 + cashAmount * 1.8), 3500, 18000);
  const prisonDays = clampNum(Math.round(365 + cashAmount * 0.25), 365, 1460);

  const { nextLegal, wantedLevelAfter, reported } = escalateLegalForCarjacking(state, {
    crimeTitle: `Rozbój na kierowcy (${driver.brand} ${driver.modelName})`,
    crimeDesc: `Wymuszenie ${cashAmount.toLocaleString('pl-PL')} zł od kierowcy (${driver.name}) przy użyciu: ${weaponName} (${locationLabel}).`,
    estimatedFine: fine,
    estimatedPrisonDays: prisonDays,
    wantedDelta: witnessesCount >= 2 ? 2 : 1,
    reportedImmediately,
    wasDaylight,
    witnessesCount,
  });

  const record: DriverRobberyCrimeRecord = {
    id: makeUid('rob'),
    date: state.currentDate,
    type: 'money_robbed',
    victimName: driver.name,
    vehicleLabel: `${driver.brand} ${driver.modelName}`,
    plateNumber: driver.plateNumber,
    vehicleValue: driver.marketValue,
    cashStolen: cashAmount,
    weaponUsed: weaponName,
    witnessesCount,
    reportedToPolice: reported,
    wantedLevelAfter,
    locationLabel,
  };

  const eventItem: LifeEventItem = {
    id: makeUid('ev_rob'),
    date: state.currentDate,
    title: `Napad na kierowcę: +${cashAmount.toLocaleString('pl-PL')} zł`,
    description: `Zastraszyłeś kierowcę ${driver.brand} ${driver.modelName} [${driver.plateNumber}] (${driver.name}) przy użyciu ${weaponName}. Zdobyto ${cashAmount.toLocaleString('pl-PL')} zł gotówki. Świadków: ${witnessesCount}.`,
    tone: 'warning',
    amount: cashAmount,
  };

  const nextState: SaveGame = {
    ...state,
    cashBalance: (state.cashBalance || 0) + cashAmount,
    stress: clampNum((state.stress || 0) + stressDelta, 0, 100),
    illegalEarningsTotal: (state.illegalEarningsTotal || 0) + cashAmount,
    criminalRecordCount: (state.criminalRecordCount || 0) + 1,
    recentCrimeInStolenOrLoot: true,
    legal: nextLegal,
    driverRobberyHistory: [record, ...(state.driverRobberyHistory || [])].slice(0, 60),
    events: [eventItem, ...(state.events || [])].slice(0, 120),
  };

  return {
    nextState,
    reported,
    wantedLevelAfter,
    message: `💵 Zdobyto +${cashAmount.toLocaleString('pl-PL')} zł od kierowcy ${driver.brand} ${driver.modelName}!${
      reported ? ` 🚨 Zdarzenie zgłoszone na 112 (Poziom poszukiwania: ${wantedLevelAfter}/5).` : ''
    }`,
  };
}

/**
 * Records a hijacked vehicle as a real stolen OwnedCar, logs brand/model/plate/value in crime history,
 * and triggers ANPR plate tracking + police search.
 */
export function resolveCarjackingVehicleStolen(
  state: SaveGame,
  params: {
    driver: TrafficDriverProfile;
    weaponName: string;
    witnessesCount: number;
    wasDaylight: boolean;
    locationLabel: string;
    parkX: number;
    parkY: number;
    parkAngle: number;
    stressDelta: number;
  }
): {
  nextState: SaveGame;
  stolenCar: OwnedCar;
  message: string;
  wantedLevelAfter: number;
} {
  const { driver, weaponName, witnessesCount, wasDaylight, locationLabel, parkX, parkY, parkAngle, stressDelta } = params;
  const stolenCar = buildOwnedCarFromTrafficDriver(driver, state.currentDate);

  const fine = clampNum(Math.round(8000 + driver.marketValue * 0.12), 8000, 65000);
  const prisonDays = clampNum(Math.round(730 + driver.marketValue / 180), 730, 2920);

  const { nextLegal, wantedLevelAfter } = escalateLegalForCarjacking(state, {
    crimeTitle: `Kradzież samochodu z rozbojem: ${driver.brand} ${driver.modelName} [${driver.plateNumber}]`,
    crimeDesc: `Przejęcie pojazdu ${driver.brand} ${driver.modelName} (nr rej. ${driver.plateNumber}, wartość ${driver.marketValue.toLocaleString('pl-PL')} zł) od kierowcy ${driver.name} przy użyciu: ${weaponName}.`,
    estimatedFine: fine,
    estimatedPrisonDays: prisonDays,
    wantedDelta: driver.marketValue >= 250000 ? 3 : 2,
    reportedImmediately: true,
    stolenPlate: driver.plateNumber,
    wasDaylight,
    witnessesCount,
  });

  const stolenRecord: StolenVehicleCrimeRecord = {
    id: makeUid('stcar'),
    carId: stolenCar.id,
    date: state.currentDate,
    brand: driver.brand,
    modelName: driver.modelName,
    plateNumber: driver.plateNumber,
    estimatedValue: driver.marketValue,
    driverName: driver.name,
    storedInHideout: false,
    victimName: driver.name,
    method: 'carjacking',
  };

  const robberyRecord: DriverRobberyCrimeRecord = {
    id: makeUid('rob'),
    date: state.currentDate,
    type: 'car_stolen',
    victimName: driver.name,
    vehicleLabel: `${driver.brand} ${driver.modelName}`,
    plateNumber: driver.plateNumber,
    vehicleValue: driver.marketValue,
    cashStolen: 0,
    weaponUsed: weaponName,
    witnessesCount,
    reportedToPolice: true,
    wantedLevelAfter,
    locationLabel,
  };

  const eventItem: LifeEventItem = {
    id: makeUid('ev_hijack'),
    date: state.currentDate,
    title: `Skradziony samochód: ${driver.brand} ${driver.modelName} [${driver.plateNumber}]`,
    description: `Przejąłeś ${driver.brand} ${driver.modelName} (rocznik ${driver.year}, wartość ${driver.marketValue.toLocaleString('pl-PL')} zł, nr rej. ${driver.plateNumber}) od kierowcy ${driver.name}. Tablice zostały zgłoszone do systemu ANPR Policji!`,
    tone: 'negative',
  };

  const nextState: SaveGame = {
    ...state,
    ownedCars: [stolenCar, ...(state.ownedCars || [])],
    selectedCarId: stolenCar.id,
    parkedVehiclePos: { x: parkX, y: parkY, angle: parkAngle },
    stolenCarsCount: (state.stolenCarsCount || 0) + 1,
    criminalRecordCount: (state.criminalRecordCount || 0) + 1,
    stress: clampNum((state.stress || 0) + stressDelta, 0, 100),
    recentCrimeInStolenOrLoot: true,
    legal: nextLegal,
    stolenVehicleRecords: [stolenRecord, ...(state.stolenVehicleRecords || [])].slice(0, 60),
    driverRobberyHistory: [robberyRecord, ...(state.driverRobberyHistory || [])].slice(0, 60),
    events: [eventItem, ...(state.events || [])].slice(0, 120),
  };

  return {
    nextState,
    stolenCar,
    wantedLevelAfter,
    message: `🚗 Przejąłeś skradzione ${driver.brand} ${driver.modelName} [${driver.plateNumber}] (wartość ${driver.marketValue.toLocaleString('pl-PL')} zł)! 📡 Policja szuka tych tablic (${'★'.repeat(wantedLevelAfter)}).`,
  };
}

/**
 * Records an attempted robbery, driver resistance, or fleeing victim calling 112.
 */
export function resolveCarjackingIncidentReport(
  state: SaveGame,
  params: {
    driver: TrafficDriverProfile;
    weaponName: string;
    witnessesCount: number;
    wasDaylight: boolean;
    locationLabel: string;
    driverResisted: boolean;
    energyLoss: number;
    stressDelta: number;
    reportedImmediately: boolean;
  }
): {
  nextState: SaveGame;
  wantedLevelAfter: number;
  reported: boolean;
  restitutionTotalPln: number;
} {
  const {
    driver,
    weaponName,
    witnessesCount,
    wasDaylight,
    locationLabel,
    driverResisted,
    energyLoss,
    stressDelta,
    reportedImmediately,
  } = params;

  const { nextLegal, wantedLevelAfter, reported, restitutionTotalPln } =
    escalateLegalForCarjacking(state, {
      crimeTitle: `Usiłowanie kradzieży / rozboju na kierowcy (${driver.brand} ${driver.modelName})`,
      crimeDesc: driverResisted
        ? `Kierowca (${driver.name}) stawił opór podczas próby kradzieży auta (${weaponName}) na ${locationLabel} i wezwał policję.`
        : `Kierowca (${driver.name}) uciekł podczas próby kradzieży auta (${weaponName}) na ${locationLabel} i zgłosił sprawę na 112.`,
      estimatedFine: 4500,
      estimatedPrisonDays: 365,
      wantedDelta: 1,
      reportedImmediately,
      wasDaylight,
      witnessesCount,
      isFailedVehicleTheft: true,
      victimVehicleLabel: `${driver.brand} ${driver.modelName}`,
      victimVehicleValue: driver.marketValue,
    });

  const record: DriverRobberyCrimeRecord = {
    id: makeUid('rob'),
    date: state.currentDate,
    type: 'attempted_robbery',
    victimName: driver.name,
    vehicleLabel: `${driver.brand} ${driver.modelName}`,
    plateNumber: driver.plateNumber,
    vehicleValue: driver.marketValue,
    cashStolen: 0,
    weaponUsed: weaponName,
    witnessesCount,
    reportedToPolice: reported,
    wantedLevelAfter,
    locationLabel,
  };

  const restitutionSuffix =
    restitutionTotalPln > 0
      ? ` Rozpoznano Cię — zasądzono zadośćuczynienie poszkodowanej (wartość pojazdu ${driver.marketValue.toLocaleString(
          'pl-PL'
        )} zł + kara grzywny 4 500 zł = ${restitutionTotalPln.toLocaleString('pl-PL')} zł).`
      : '';

  const eventItem: LifeEventItem = {
    id: makeUid('ev_att'),
    date: state.currentDate,
    title: driverResisted
      ? `Opór kierowcy podczas napadu (${driver.brand} ${driver.modelName})`
      : `Zgłoszona próba kradzieży auta (${driver.brand} ${driver.modelName})`,
    description: driverResisted
      ? `Agresywny kierowca ${driver.name} odepchnął Cię i uciekł, wzywając policję (-${energyLoss}% Energii).${restitutionSuffix}`
      : `Kierowca ${driver.name} uciekł i powiadomił służby na 112 (świadków: ${witnessesCount}).${restitutionSuffix}`,
    tone: 'negative',
  };

  const nextState: SaveGame = {
    ...state,
    energy: clampNum((state.energy || 100) - energyLoss, 5, 100),
    stress: clampNum((state.stress || 0) + stressDelta, 0, 100),
    criminalRecordCount: (state.criminalRecordCount || 0) + (reported ? 1 : 0),
    legal: nextLegal,
    driverRobberyHistory: [record, ...(state.driverRobberyHistory || [])].slice(0, 60),
    events: [eventItem, ...(state.events || [])].slice(0, 120),
  };

  return { nextState, wantedLevelAfter, reported, restitutionTotalPln };
}

// ============================================================================
// DZIUPLA PASERÓW — REALNA JAZDA SKRADZIONYM AUTEM, PRZECHOWALNIA BEZ LIMITU & SKUP 40%+
// ============================================================================

export const DZIUPLA_DRIVE_IN_POS = { x: 3308, y: 678 } as const;
export const DZIUPLA_ROAD_EXIT_POS = { x: 3280, y: 668, angle: Math.PI } as const;
export const DZIUPLA_WALK_EXIT_POS = { x: 3335, y: 688 } as const;

export type DziuplaSaleChannel = 'quick_fence' | 'chop_parts' | 'export_buyer';

export interface DziuplaSaleQuote {
  channel: DziuplaSaleChannel;
  label: string;
  subtitle: string;
  icon: string;
  percent: number; // Always >= 40
  payout: number;
  stressDelta: number;
}

function hashCarQuoteSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

/**
 * Computes transparent 40%+ sale offers for a stolen car brought to the Dziupla.
 */
export function getDziuplaSaleQuotes(car: OwnedCar, kosaBonus = false): DziuplaSaleQuote[] {
  const baseVal = Math.max(8000, Math.round(car.currentValue || car.purchasePrice || 45000));
  const r1 = hashCarQuoteSeed(`${car.id}_${car.plateNumber}_q1`);
  const r2 = hashCarQuoteSeed(`${car.id}_${car.plateNumber}_q2`);
  const r3 = hashCarQuoteSeed(`${car.id}_${car.plateNumber}_q3`);
  const bonusPct = kosaBonus ? 5 : 0;

  const quickPct = Math.min(60, Math.round(30 + r1 * 8 + bonusPct)); // 30% - 38% (+5% Kosa, max 60%)
  const partsPct = Math.min(60, Math.round(39 + r2 * 9 + bonusPct)); // 39% - 48% (+5% Kosa, max 60%)
  const exportPct = Math.min(60, Math.round(49 + r3 * 9 + bonusPct)); // 49% - 58% (+5% Kosa, max 60%)

  const round10 = (v: number) => Math.max(3200, Math.round(v / 10) * 10);

  return [
    {
      channel: 'quick_fence',
      label: 'Szybki paser (gotówka od ręki)',
      subtitle: 'Natychmiastowe rozliczenie przy bramie dziupli — bez czekania i zbędnego ryzyka.',
      icon: '⚡',
      percent: quickPct,
      payout: round10((baseVal * quickPct) / 100),
      stressDelta: 1,
    },
    {
      channel: 'chop_parts',
      label: 'Rozbiórka na części w Dziupli',
      subtitle: 'Demontaż na silnik, skrzynię i elementy nadwozia — wyższy procent z wartości auta.',
      icon: '🔧',
      percent: partsPct,
      payout: round10((baseVal * partsPct) / 100),
      stressDelta: 3,
    },
    {
      channel: 'export_buyer',
      label: 'Przerzut kontenerem (Port / Eksport)',
      subtitle: 'Załadunek w porcie przemysłowym na wschodni lub zagraniczny rynek — najwyższa marża.',
      icon: '🚢',
      percent: exportPct,
      payout: round10((baseVal * exportPct) / 100),
      stressDelta: 5,
    },
  ];
}

function getSafeHideoutBase(state: SaveGame) {
  return (
    state.hideout ?? {
      ownedHideoutIds: [],
      activeHideoutId: null,
      storedCash: 0,
      storedCars: [],
      storedBikes: [],
    }
  );
}

/**
 * Stores a driven/owned stolen car inside the Dziupla warehouse WITHOUT any slot limit
 * and without forcing a prior real-estate purchase.
 */
export function storeCarInDziuplaUnlimited(
  state: SaveGame,
  carId: string
): { nextState: SaveGame; storedCar?: OwnedCar; error?: string; message?: string } {
  const cars = state.ownedCars || [];
  const car = cars.find((c) => c.id === carId);
  if (!car) {
    return { nextState: state, error: 'Nie znaleziono wskazanego pojazdu.' };
  }
  if (car.confiscatedByPolice) {
    return {
      nextState: state,
      error: 'Pojazd zarekwirowany przez Policję nie może trafić do dziupli.',
    };
  }

  const hideout = getSafeHideoutBase(state);
  const remainingCars = cars.filter((c) => c.id !== carId);
  const nextSelectedCarId =
    state.selectedCarId === carId
      ? remainingCars.find((c) => !c.confiscatedByPolice)?.id ?? null
      : state.selectedCarId;

  const legal = state.legal;
  const curWanted = Math.max(0, legal?.wantedLevel || 0);
  const cooledWanted = curWanted > 0 ? curWanted - 1 : 0;
  const nextWantedPlates = (legal?.wantedPlates || []).filter(
    (p: string) => p.toUpperCase() !== (car.plateNumber || '').toUpperCase()
  );

  const nextLegal: LegalState | undefined = legal
    ? {
        ...legal,
        wantedLevel: cooledWanted,
        wantedByPolice: cooledWanted > 0,
        wantedReason: cooledWanted > 0 ? legal.wantedReason : null,
        wantedPlates: nextWantedPlates,
      }
    : undefined;

  const updatedRecords = (state.stolenVehicleRecords || []).map((rec) =>
    rec.carId === car.id || rec.plateNumber === car.plateNumber
      ? { ...rec, storedInHideout: true }
      : rec
  );

  const storedCarPayload: OwnedCar = car.idlingShopTheftOrigin
    ? { ...car, idlingShopTheftOrigin: undefined }
    : car;
  const nextStoredCars = [storedCarPayload, ...(hideout.storedCars || [])];
  const eventItem: LifeEventItem = {
    id: makeUid('ev_dziupla_store'),
    date: state.currentDate,
    title: `Schowano auto w Dziupli: ${car.config.brand} ${car.config.modelName}`,
    description: `Wjechałeś pojazdem ${car.config.brand} ${car.config.modelName} [${car.plateNumber}] do Dziupli w porcie przemysłowym (w magazynie: ${nextStoredCars.length} szt., bez limitu). Gorące tablice zniknęły z ulic.`,
    tone: 'positive',
  };

  return {
    storedCar: storedCarPayload,
    nextState: {
      ...state,
      ownedCars: remainingCars,
      selectedCarId: nextSelectedCarId,
      hideout: {
        ...hideout,
        storedCars: nextStoredCars,
      },
      legal: nextLegal ?? state.legal,
      stolenVehicleRecords: updatedRecords,
      events: [eventItem, ...(state.events || [])].slice(0, 120),
    },
    message: `🏚️ Ukryto ${car.config.brand} ${car.config.modelName} [${car.plateNumber}] w Dziupli (łącznie w magazynie: ${nextStoredCars.length} szt. · bez limitu)!`,
  };
}

/**
 * Pulls any stored car from the Dziupla straight onto the road outside the gate so the player can drive it immediately.
 */
export function retrieveCarFromDziuplaToDrive(
  state: SaveGame,
  carId: string
): { nextState: SaveGame; car?: OwnedCar; error?: string; message?: string } {
  const hideout = getSafeHideoutBase(state);
  const car = (hideout.storedCars || []).find((c) => c.id === carId);
  if (!car) {
    return { nextState: state, error: 'Nie znaleziono pojazdu w magazynie Dziupli.' };
  }

  const remainingStored = (hideout.storedCars || []).filter((c) => c.id !== carId);
  const nextOwnedCars = [car, ...(state.ownedCars || []).filter((c) => c.id !== carId)];

  const updatedRecords = (state.stolenVehicleRecords || []).map((rec) =>
    rec.carId === car.id || rec.plateNumber === car.plateNumber
      ? { ...rec, storedInHideout: false }
      : rec
  );

  return {
    car,
    nextState: {
      ...state,
      ownedCars: nextOwnedCars,
      selectedCarId: car.id,
      parkedVehiclePos: {
        x: DZIUPLA_ROAD_EXIT_POS.x,
        y: DZIUPLA_ROAD_EXIT_POS.y,
        angle: DZIUPLA_ROAD_EXIT_POS.angle,
      },
      hideout: {
        ...hideout,
        storedCars: remainingStored,
      },
      stolenVehicleRecords: updatedRecords,
    },
    message: `🚗 Wyprowadzono ${car.config.brand} ${car.config.modelName} [${car.plateNumber}] z Dziupli na drogę!`,
  };
}

/**
 * Sells a stolen car at the Dziupla for ~40%+ of its market value (either straight from arrival or from unlimited storage).
 */
export function sellCarAtDziuplaFence(
  state: SaveGame,
  carId: string,
  channel: DziuplaSaleChannel,
  source: 'active_drive' | 'stored_dziupla'
): {
  nextState: SaveGame;
  payout?: number;
  percent?: number;
  carLabel?: string;
  error?: string;
  message?: string;
} {
  const hideout = getSafeHideoutBase(state);
  if (!hideout.ownedHideoutIds || hideout.ownedHideoutIds.length === 0) {
    return {
      nextState: state,
      error: 'Aby sprzedać skradziony pojazd, musisz najpierw posiadać własny garaż (Dziuplę poza miastem).',
    };
  }
  const car =
    source === 'active_drive'
      ? (state.ownedCars || []).find((c) => c.id === carId)
      : (hideout.storedCars || []).find((c) => c.id === carId);

  if (!car) {
    return { nextState: state, error: 'Nie znaleziono pojazdu do sprzedaży w Dziupli.' };
  }
  if (car.sharedPartnerProfileId && !car.partnerSaleApproved) {
    return {
      nextState: state,
      error: `🔒 To samochód partnera/partnerki (${car.sharedPartnerName || 'Blisko.pl'}). Najpierw poproś o zgodę na sprzedaż w Blisko.pl.`,
    };
  }

  const kosaBonus = Boolean(state.prison?.kosaContactUnlocked);
  const quotes = getDziuplaSaleQuotes(car, kosaBonus);
  const chosen = quotes.find((q) => q.channel === channel) ?? quotes[0];
  const payout = chosen.payout;
  const stashedCash = Math.max(0, Math.round((car.stashedCash || 0) * 100) / 100);
  const totalCashGain = Math.round((payout + stashedCash) * 100) / 100;

  const remainingOwned =
    source === 'active_drive'
      ? (state.ownedCars || []).filter((c) => c.id !== carId)
      : state.ownedCars || [];
  const remainingStored =
    source === 'stored_dziupla'
      ? (hideout.storedCars || []).filter((c) => c.id !== carId)
      : hideout.storedCars || [];

  const nextSelectedCarId =
    source === 'active_drive' && state.selectedCarId === carId
      ? remainingOwned.find((c) => !c.confiscatedByPolice)?.id ?? null
      : state.selectedCarId;

  const legal = state.legal;
  const curWanted = Math.max(0, legal?.wantedLevel || 0);
  const cooledWanted = curWanted > 0 ? curWanted - 1 : 0;
  const nextWantedPlates = (legal?.wantedPlates || []).filter(
    (p: string) => p.toUpperCase() !== (car.plateNumber || '').toUpperCase()
  );
  const nextLegal: LegalState | undefined = legal
    ? {
        ...legal,
        wantedLevel: cooledWanted,
        wantedByPolice: cooledWanted > 0,
        wantedReason: cooledWanted > 0 ? legal.wantedReason : null,
        wantedPlates: nextWantedPlates,
      }
    : undefined;

  const carLabel = `${car.config.brand} ${car.config.modelName}`;
  const eventItem: LifeEventItem = {
    id: makeUid('ev_dziupla_sell'),
    date: state.currentDate,
    title: `Sprzedaż auta w Dziupli (${chosen.percent}%): ${carLabel}`,
    description: `Sprzedano ${carLabel} [${car.plateNumber}] przez „${chosen.label}” za +${payout.toLocaleString('pl-PL')} PLN (${chosen.percent}% wartości rynkowej ${Math.round(car.currentValue).toLocaleString('pl-PL')} PLN). Gotówka trafiła prosto do Twojego portfela.`,
    tone: 'positive',
    amount: payout,
  };

  return {
    payout,
    percent: chosen.percent,
    carLabel,
    nextState: {
      ...state,
      cashBalance: Math.round(((state.cashBalance || 0) + totalCashGain) * 100) / 100,
      illegalEarningsTotal: Math.round(((state.illegalEarningsTotal || 0) + payout) * 100) / 100,
      chopShopEarningsTotal: Math.round(((state.chopShopEarningsTotal || 0) + payout) * 100) / 100,
      stress: clampNum((state.stress || 0) + chosen.stressDelta, 0, 100),
      happiness: clampNum((state.happiness ?? 70) + (payout >= 40000 ? 12 : 7), 0, 100),
      ownedCars: remainingOwned,
      selectedCarId: nextSelectedCarId,
      hideout: {
        ...hideout,
        storedCars: remainingStored,
      },
      legal: nextLegal ?? state.legal,
      events: [eventItem, ...(state.events || [])].slice(0, 120),
    },
    message: `💵 Sprzedano ${carLabel} [${car.plateNumber}] w Dziupli za +${payout.toLocaleString('pl-PL')} PLN (${chosen.percent}% wartości auta)!${
      stashedCash > 0 ? ` (+${stashedCash.toLocaleString('pl-PL')} PLN wyjęte ze schowka auta)` : ''
    }`,
  };
}

// ============================================================================
// STANDING SHOP CARS (IDLING UNATTENDED THEFT & ARMED FRONT-SEAT FORCED RIDE)
// ============================================================================

export type ForcedRideDrivingStyle = 'calm' | 'normal' | 'dynamic' | 'reckless';

export interface ForcedRideDrivingStyleMeta {
  id: ForcedRideDrivingStyle;
  label: string;
  shortLabel: string;
  icon: string;
  speedPxPerSec: number;
  displayKmh: number;
  policeAttentionWeight: number;
  desc: string;
}

export const FORCED_RIDE_DRIVING_STYLES: ForcedRideDrivingStyleMeta[] = [
  {
    id: 'calm',
    label: 'Spokojna jazda',
    shortLabel: 'Spokojna',
    icon: '🐢',
    speedPxPerSec: 128,
    displayKmh: 48,
    policeAttentionWeight: 0.15,
    desc: 'Przepisowo i cicho (~48 km/h) — nie przyciąga uwagi patroli.',
  },
  {
    id: 'normal',
    label: 'Normalna jazda',
    shortLabel: 'Normalna',
    icon: '🚘',
    speedPxPerSec: 188,
    displayKmh: 72,
    policeAttentionWeight: 0.45,
    desc: 'Płynna jazda (~72 km/h) w normalnym tempie.',
  },
  {
    id: 'dynamic',
    label: 'Dynamiczna jazda',
    shortLabel: 'Dynamiczna',
    icon: '🔥',
    speedPxPerSec: 278,
    displayKmh: 114,
    policeAttentionWeight: 1.0,
    desc: 'Szybkie wyprzedzanie (~114 km/h) — kierowca przyspiesza ze strachu.',
  },
  {
    id: 'reckless',
    label: 'Na pełnym gazie',
    shortLabel: 'Ostra',
    icon: '⚡',
    speedPxPerSec: 356,
    displayKmh: 148,
    policeAttentionWeight: 1.75,
    desc: 'Maksymalny gaz (~148 km/h) — szybka ucieczka, wysokie ryzyko patrolu w mieście.',
  },
];

export function getForcedRideStyleMeta(style: ForcedRideDrivingStyle): ForcedRideDrivingStyleMeta {
  return FORCED_RIDE_DRIVING_STYLES.find((s) => s.id === style) ?? FORCED_RIDE_DRIVING_STYLES[1];
}

export interface ForcedRideDestinationOption {
  id: string;
  label: string;
  shortLabel: string;
  category: 'secluded_forest' | 'secluded_village' | 'city_address' | 'hideout' | 'atm';
  icon: string;
  pos: Vec2;
  subtitle: string;
  atmMeta?: {
    id: string;
    machineId: string;
    name: string;
    dailyLimit: number;
    feeRate: number;
    feeLabel: string;
    locationLabel: string;
  };
}

export function getForcedRideDestinations(
  save: SaveGame,
  streetAtms: LiveAtmKiosk[] = []
): ForcedRideDestinationOption[] {
  const secludedSpots: ForcedRideDestinationOption[] = [
    {
      id: 'sec_forest_sosnowa',
      label: 'Głęboki Las Sosnowy (Droga leśna)',
      shortLabel: 'Las Sosnowy',
      category: 'secluded_forest',
      icon: '🌲',
      pos: { x: 28236, y: 29936 },
      subtitle: 'Ciemny las przy DW-400 · brak zabudowań i kamer',
    },
    {
      id: 'sec_forest_pogorze',
      label: 'Leśna Polana Pogórza (ok. DW-305)',
      shortLabel: 'Las Pogórza',
      category: 'secluded_forest',
      icon: '🌲',
      pos: { x: 14180, y: 6350 },
      subtitle: 'Gęsty zagajnik za miastem · doskonała osłona w nocy',
    },
    {
      id: 'sec_village_far_lipowa',
      label: 'Wieś daleko poza domami (Polna Lipowa)',
      shortLabel: 'Pola za Lipową',
      category: 'secluded_village',
      icon: '🌾',
      pos: { x: MC_DX + 10540, y: MC_DY + 1960 },
      subtitle: 'Pusta droga polna daleko od chałup we Wsi Lipowej',
    },
    {
      id: 'sec_village_far_zlotopolice',
      label: 'Samotna droga za Złotopolicami',
      shortLabel: 'Za Złotopolicami',
      category: 'secluded_village',
      icon: '🌾',
      pos: { x: 18650, y: 27664 },
      subtitle: 'Ustronne rozdroże daleko poza domami wiejskimi',
    },
    {
      id: 'sec_forest_wschod',
      label: 'Ciemny Bór Wschodni (DW-400)',
      shortLabel: 'Bór Wschodni',
      category: 'secluded_forest',
      icon: '🌲',
      pos: { x: 37650, y: 31772 },
      subtitle: 'Głębokie lasy na wschodzie · znikomy ruch',
    },
  ];

  const dziuplaSpot: ForcedRideDestinationOption = {
    id: 'dest_dziupla_area',
    label: 'Okolice Dziupli Paserów (Port)',
    shortLabel: 'Okolice Dziupli',
    category: 'hideout',
    icon: '🏚️',
    pos: { x: DZIUPLA_ROAD_EXIT_POS.x, y: DZIUPLA_ROAD_EXIT_POS.y },
    subtitle: 'Strefa przemysłowa przy porcie i Dziupli',
  };

  const atmSpots: ForcedRideDestinationOption[] = streetAtms.map((atm) => ({
    id: `atm_${atm.id}`,
    label: `${atm.name} — ${atm.locationLabel}`,
    shortLabel: `Bankomat: ${atm.locationLabel}`,
    category: 'atm',
    icon: '🏧',
    pos: { x: atm.x, y: atm.y },
    subtitle: `Limit wypłaty: ${atm.dailyLimit.toLocaleString('pl-PL')} zł · ${atm.feeLabel}`,
    atmMeta: {
      id: atm.id,
      machineId: atm.machineId,
      name: atm.name,
      dailyLimit: atm.dailyLimit,
      feeRate: atm.feeRate,
      feeLabel: atm.feeLabel,
      locationLabel: atm.locationLabel,
    },
  }));

  const citySpots: ForcedRideDestinationOption[] = getResolvedLiveLocations(save)
    .filter((loc) => loc.id !== 'prison_complex')
    .map((loc) => ({
      id: `loc_${loc.id}`,
      label: loc.name,
      shortLabel: loc.shortName,
      category: 'city_address',
      icon: loc.icon || '📍',
      pos: { x: loc.curbPoint.x, y: loc.curbPoint.y },
      subtitle: loc.category === 'home' ? 'Twój adres zamieszkania' : 'Adres na mapie miasta / regionu',
    }));

  return [...secludedSpots, dziuplaSpot, ...atmSpots, ...citySpots];
}

export interface ActiveForcedRideState {
  carId: string;
  seatId: VehicleSeatId;
  driver: TrafficDriverProfile;
  weapon: PlayerRobberyWeaponInfo;
  capabilities?: {
    lethalFirearmName: string | null;
    knifeName: string | null;
    hasGasPistolOnly: boolean;
  };
  phase: 'choosing_address' | 'driving' | 'arrived' | 'driver_ejected';
  destination: ForcedRideDestinationOption | null;
  drivingStyle: ForcedRideDrivingStyle;
  waypoints: Vec2[];
  driverDialogue: string;
  fearLevel: number;
  phoneStolen: boolean;
  stolenPhoneValuePln: number;
  distanceDrivenPx: number;
  cashTaken: boolean;
  blikDemanded: boolean;
  familyBlikTexted: boolean;
  bankBalanceAsked: boolean;
  driverBankBalancePln: number;
  atmWithdrawnTotalPln: number;
  onlineLoanTaken: boolean;
  onlineLoanTakenPln: number;
  driverRestraint?: RestraintMode | null;
  driverPlacement?: 'front_seat' | 'backseat' | 'trunk' | 'home';
  driverKilled?: boolean;
  killMethod?: MurderMethod | null;
  ejectionSummary: {
    reportedToPolice: boolean;
    cleanEscapeChancePct: number;
    message: string;
    carSurrendered: boolean;
  } | null;
}

export function computeForcedRideStealthMetrics(params: {
  secluded: SecludedLocationInfo;
  phoneStolen: boolean;
  hasBalaclava: boolean;
  drivingStyle: ForcedRideDrivingStyle;
}): {
  cleanEscapeChance: number;
  cleanEscapePct: number;
  fastReportRiskPct: number;
  summaryReason: string;
} {
  const { secluded, phoneStolen, hasBalaclava, drivingStyle } = params;

  let cleanChance = 0.24;

  // Terrain bonus: forest or far outside village houses
  if (secluded.inForest) {
    cleanChance += 0.34;
  } else if (secluded.farOutsideVillageHouses) {
    cleanChance += 0.28;
  } else if (secluded.terrainKind === 'open_rural') {
    cleanChance += 0.14;
  } else {
    cleanChance -= 0.18;
  }

  // Phone theft blocks victim's immediate 112 call
  if (phoneStolen) {
    cleanChance += 0.26;
  } else {
    cleanChance -= 0.25;
  }

  // Night & low traffic bonus (core mechanic requested by player)
  if (secluded.isNight) {
    cleanChance += 0.16;
  } else if (secluded.isDuskOrNight) {
    cleanChance += 0.08;
  } else {
    cleanChance -= 0.1;
  }

  if (secluded.isLowTraffic) {
    cleanChance += 0.12;
  } else {
    cleanChance -= Math.min(0.28, secluded.nearbyTrafficCount * 0.05 + secluded.nearbyPedCount * 0.08);
  }

  if (hasBalaclava) {
    cleanChance += 0.06;
  }

  if (drivingStyle === 'reckless' && !secluded.isSecluded) {
    cleanChance -= 0.08;
  }

  const clamped = clampNum(cleanChance, 0.05, 0.96);
  const cleanEscapePct = Math.round(clamped * 100);
  const fastReportRiskPct = 100 - cleanEscapePct;

  const reasons: string[] = [];
  if (secluded.inForest) reasons.push('las');
  else if (secluded.farOutsideVillageHouses) reasons.push('wieś daleko poza domami');
  if (secluded.isNight) reasons.push('noc');
  if (secluded.isLowTraffic) reasons.push('mały ruch');
  if (phoneStolen) reasons.push('skradziony telefon kierowcy');

  const summaryReason =
    reasons.length > 0
      ? `Atuty: ${reasons.join(' + ')}`
      : 'Teren zabudowany / świadkowie / kierowca ma telefon';

  return {
    cleanEscapeChance: clamped,
    cleanEscapePct,
    fastReportRiskPct,
    summaryReason,
  };
}

function formatClockMinutes24(totalMinutes: number): string {
  const dayMin = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(dayMin / 60)).padStart(2, '0');
  const mm = String(dayMin % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export interface IdlingOwnerDiscoveryAlert {
  carId: string;
  brandModel: string;
  plateNumber: string;
  buildingName: string;
  delayMinutes: number;
  wantedLevelAfter: number;
  message: string;
}

/**
 * Stealing an unattended idling car parked outside a shop ("Auto odpalone — ktoś wszedł do sklepu").
 * Sets a randomized 1..20 in-game minute delay before the owner realizes the car is gone and calls the police.
 */
export function resolveUnattendedIdlingCarTheft(
  state: SaveGame,
  params: {
    car: LiveTrafficCar;
    buildingName: string;
    secluded: SecludedLocationInfo;
    parkX: number;
    parkY: number;
    parkAngle: number;
  }
): {
  nextState: SaveGame;
  stolenCar: OwnedCar;
  reportedToPolice: boolean;
  wantedLevelAfter: number;
  ownerNoticeDelayMinutes: number;
  ownerNoticeDueClock: string;
  message: string;
} {
  ensureTrafficCarVehicleIdentity(params.car);
  const driver = createDriverProfileForTrafficCar(params.car);
  const stolenCar = buildOwnedCarFromTrafficDriver(driver, state.currentDate);
  const witnesses = params.secluded.nearbyPedCount + Math.min(2, params.secluded.nearbyTrafficCount);

  const ownerNoticeDelayMinutes = 1 + Math.floor(Math.random() * 20);
  const nowTotalMin = getSaveTotalMinutes(state.currentDate, state.currentTimeMinutes);
  const ownerNoticeDueTotalMinutes = nowTotalMin + ownerNoticeDelayMinutes;
  const ownerNoticeDueClock = formatClockMinutes24(ownerNoticeDueTotalMinutes);

  const reported = false;
  const locationLabel = params.buildingName || 'Parking pod sklepem';
  const wantedLevelAfter = state.legal?.wantedLevel || 0;

  const stolenRecordId = makeUid('stcar');
  const robberyRecordId = makeUid('rob');
  const eventId = makeUid('ev_idle_theft');

  const idlingOrigin: IdlingShopTheftOrigin = {
    spotId: params.car.standingSpotId,
    buildingName: locationLabel,
    driverName: driver.name,
    modelId: driver.modelId,
    brand: driver.brand,
    modelName: driver.modelName,
    plateNumber: driver.plateNumber,
    year: driver.year,
    marketValue: driver.marketValue,
    paintHex: driver.paintHex,
    carClass: params.car.carClass,
    vehicleKind: params.car.vehicleKind,
    length: params.car.length,
    width: params.car.width,
    originX: params.parkX,
    originY: params.parkY,
    originAngle: params.parkAngle,
    previousSelectedCarId: state.selectedCarId ?? null,
    previousParkedVehiclePos: state.parkedVehiclePos ? { ...state.parkedVehiclePos } : null,
    previousRecentCrimeInStolenOrLoot: Boolean(state.recentCrimeInStolenOrLoot),
    stolenRecordId,
    robberyRecordId,
    eventId,
    reportedOnEntry: false,
    entryWantedDelta: 0,
    ownerNoticeDelayMinutes,
    ownerNoticeDueTotalMinutes,
    ownerNoticeDueClock,
    ownerNoticeTriggered: false,
    wasDaylightOnTheft: !params.secluded.isNight,
    witnessesOnTheft: witnesses,
  };

  const stolenCarWithOrigin: OwnedCar = {
    ...stolenCar,
    stolenReportedToPolice: false,
    idlingShopTheftOrigin: idlingOrigin,
  };

  const stolenRecord: StolenVehicleCrimeRecord = {
    id: stolenRecordId,
    carId: stolenCarWithOrigin.id,
    date: state.currentDate,
    brand: driver.brand,
    modelName: driver.modelName,
    plateNumber: driver.plateNumber,
    estimatedValue: driver.marketValue,
    driverName: driver.name,
    storedInHideout: false,
    victimName: driver.name,
    method: 'idling_shop_car',
  };

  const robberyRecord: DriverRobberyCrimeRecord = {
    id: robberyRecordId,
    date: state.currentDate,
    type: 'idling_car_theft',
    victimName: driver.name,
    vehicleLabel: `${driver.brand} ${driver.modelName}`,
    plateNumber: driver.plateNumber,
    vehicleValue: driver.marketValue,
    cashStolen: 0,
    weaponUsed: 'Kradzież na stacyjce (auto odpalone)',
    witnessesCount: witnesses,
    reportedToPolice: false,
    wantedLevelAfter,
    locationLabel,
  };

  const eventItem: LifeEventItem = {
    id: eventId,
    date: state.currentDate,
    title: `Odjechano odpalonym autem spod ${locationLabel}: ${driver.brand} ${driver.modelName}`,
    description: `Pociągnąłeś za klamkę i odjechałeś odpalonym ${driver.brand} ${driver.modelName} [${driver.plateNumber}] zanim właściciel wyszedł ze sklepu. Zorientuje się za ok. ${ownerNoticeDelayMinutes} min (ok. ${ownerNoticeDueClock}) i wtedy zadzwoni na 112.`,
    tone: 'warning',
  };

  const nextState: SaveGame = {
    ...state,
    ownedCars: [stolenCarWithOrigin, ...(state.ownedCars || [])],
    selectedCarId: stolenCarWithOrigin.id,
    parkedVehiclePos: { x: params.parkX, y: params.parkY, angle: params.parkAngle },
    stolenCarsCount: (state.stolenCarsCount || 0) + 1,
    stress: clampNum((state.stress || 0) + 5, 0, 100),
    recentCrimeInStolenOrLoot: true,
    stolenVehicleRecords: [stolenRecord, ...(state.stolenVehicleRecords || [])].slice(0, 60),
    driverRobberyHistory: [robberyRecord, ...(state.driverRobberyHistory || [])].slice(0, 60),
    events: [eventItem, ...(state.events || [])].slice(0, 120),
  };

  return {
    nextState,
    stolenCar: stolenCarWithOrigin,
    reportedToPolice: reported,
    wantedLevelAfter,
    ownerNoticeDelayMinutes,
    ownerNoticeDueClock,
    message: `🔑 Odjechałeś odpalonym ${driver.brand} ${driver.modelName} [${driver.plateNumber}] spod ${locationLabel}! ⏳ Właściciel jest w środku — za ok. ${ownerNoticeDelayMinutes} min (ok. ${ownerNoticeDueClock}) zorientuje się i zadzwoni na policję.`,
  };
}

/**
 * Checks whether any stolen unattended idling car's 1..20 minute owner-discovery timer has elapsed.
 * When elapsed, the owner discovers the missing vehicle, calls 112, and the police search begins.
 */
export function syncIdlingTheftOwnerDiscoveryTimer(state: SaveGame): {
  changed: boolean;
  nextState: SaveGame;
  alerts: IdlingOwnerDiscoveryAlert[];
} {
  const ownedCars = state.ownedCars || [];
  if (ownedCars.length === 0) {
    return { changed: false, nextState: state, alerts: [] };
  }

  const nowTotal = getSaveTotalMinutes(state.currentDate, state.currentTimeMinutes);
  const hasDueCar = ownedCars.some((car) => {
    const origin = car.idlingShopTheftOrigin;
    return Boolean(
      origin &&
        typeof origin.ownerNoticeDueTotalMinutes === 'number' &&
        !origin.ownerNoticeTriggered &&
        !car.stolenReportedToPolice &&
        nowTotal >= origin.ownerNoticeDueTotalMinutes
    );
  });

  if (!hasDueCar) {
    return { changed: false, nextState: state, alerts: [] };
  }

  let workingState = state;
  const updatedOwnedCars: OwnedCar[] = [];
  const alerts: IdlingOwnerDiscoveryAlert[] = [];

  for (const car of ownedCars) {
    const origin = car.idlingShopTheftOrigin;
    const isDue = Boolean(
      origin &&
        typeof origin.ownerNoticeDueTotalMinutes === 'number' &&
        !origin.ownerNoticeTriggered &&
        !car.stolenReportedToPolice &&
        nowTotal >= origin.ownerNoticeDueTotalMinutes
    );

    if (!isDue || !origin) {
      updatedOwnedCars.push(car);
      continue;
    }

    const delayMin = origin.ownerNoticeDelayMinutes ?? 10;
    const fine = clampNum(Math.round(5500 + origin.marketValue * 0.09), 5500, 48000);
    const prisonDays = clampNum(Math.round(365 + origin.marketValue / 260), 365, 1825);
    const entryWantedDelta = origin.marketValue >= 220000 ? 2 : 1;

    const prevRegistryNumbers = new Set(
      (workingState.legal?.caseRegistry || []).map((c) => c.caseNumber)
    );
    const legalRes = escalateLegalForCarjacking(workingState, {
      crimeTitle: `Kradzież odpalonego auta spod ${origin.buildingName}: ${origin.brand} ${origin.modelName} [${origin.plateNumber}]`,
      crimeDesc: `Po ok. ${delayMin} min właściciel (${origin.driverName}) wyszedł z ${origin.buildingName}, zorientował się, że nie ma jego auta ${origin.brand} ${origin.modelName} [${origin.plateNumber}] i zadzwonił na 112. Policja rozpoczęła poszukiwania pojazdu.`,
      estimatedFine: fine,
      estimatedPrisonDays: prisonDays,
      wantedDelta: entryWantedDelta,
      reportedImmediately: true,
      stolenPlate: origin.plateNumber,
      wasDaylight: origin.wasDaylightOnTheft ?? true,
      witnessesCount: origin.witnessesOnTheft ?? 0,
    });

    const nextLegal = legalRes.nextLegal;
    const newCaseEntry = (nextLegal.caseRegistry || []).find(
      (c) => !prevRegistryNumbers.has(c.caseNumber)
    );
    const entryCaseNumber =
      newCaseEntry?.caseNumber ??
      nextLegal.pendingCourtCases?.[0]?.caseNumber ??
      origin.entryCaseNumber;

    const noticeEvent: LifeEventItem = {
      id: makeUid('ev_idle_police'),
      date: workingState.currentDate,
      title: `🚨 112: Właściciel zgłosił kradzież ${origin.brand} ${origin.modelName} [${origin.plateNumber}]`,
      description: `${origin.driverName} wyszedł z ${origin.buildingName} po ${delayMin} min, zauważył brak odpalonego auta i zadzwonił na policję. Rozpoczęto poszukiwania pojazdu [${origin.plateNumber}].`,
      tone: 'negative',
    };

    const updatedHistory = (workingState.driverRobberyHistory || []).map((rec) =>
      rec.id === origin.robberyRecordId
        ? {
            ...rec,
            reportedToPolice: true,
            wantedLevelAfter: legalRes.wantedLevelAfter,
          }
        : rec
    );

    workingState = {
      ...workingState,
      criminalRecordCount:
        (workingState.criminalRecordCount || 0) + (nextLegal.wantedByPolice ? 1 : 0),
      stress: clampNum((workingState.stress || 0) + 6, 0, 100),
      legal: nextLegal,
      driverRobberyHistory: updatedHistory,
      events: [noticeEvent, ...(workingState.events || [])].slice(0, 120),
    };

    updatedOwnedCars.push({
      ...car,
      stolenReportedToPolice: true,
      idlingShopTheftOrigin: {
        ...origin,
        ownerNoticeTriggered: true,
        reportedOnEntry: true,
        entryCaseNumber,
        entryWantedDelta: nextLegal.wantedByPolice ? entryWantedDelta : 0,
      },
    });

    const alertMsg = `🚨 Właściciel (${origin.driverName}) po ${delayMin} min wyszedł z ${origin.buildingName}, zauważył brak ${origin.brand} ${origin.modelName} [${origin.plateNumber}] i zadzwonił na 112! Rozpoczyna się szukanie pojazdu!`;
    alerts.push({
      carId: car.id,
      brandModel: `${origin.brand} ${origin.modelName}`,
      plateNumber: origin.plateNumber,
      buildingName: origin.buildingName,
      delayMinutes: delayMin,
      wantedLevelAfter: legalRes.wantedLevelAfter,
      message: alertMsg,
    });
  }

  return {
    changed: true,
    nextState: {
      ...workingState,
      ownedCars: updatedOwnedCars,
    },
    alerts,
  };
}

/**
 * Cancels an idling shop-car theft after boarding, returning the key & vehicle to its owner/spot
 * and reverting the theft registration and entry alert.
 */
export function cancelUnattendedIdlingCarTheft(
  state: SaveGame,
  params: {
    carId: string;
    previousLegal?: LegalState;
  }
): {
  nextState: SaveGame;
  restoredOrigin: IdlingShopTheftOrigin | null;
  returnedCarBrandModel: string;
  message: string;
} {
  const owned = state.ownedCars || [];
  const targetCar = owned.find((c) => c.id === params.carId);
  const origin = targetCar?.idlingShopTheftOrigin ?? null;

  if (!targetCar || !origin) {
    return {
      nextState: state,
      restoredOrigin: null,
      returnedCarBrandModel: targetCar
        ? `${targetCar.config.brand} ${targetCar.config.modelName}`
        : '',
      message: 'Tego pojazdu nie można zwrócić jako anulowanej kradzieży ze stacyjki.',
    };
  }

  const remainingCars = owned.filter((c) => c.id !== params.carId);
  const restoredSelectedCarId =
    origin.previousSelectedCarId &&
    remainingCars.some((c) => c.id === origin.previousSelectedCarId)
      ? origin.previousSelectedCarId
      : remainingCars[0]?.id ?? null;

  const restoredParkedVehiclePos =
    remainingCars.length > 0 ? origin.previousParkedVehiclePos : null;

  let nextLegal = params.previousLegal ?? state.legal;
  if (!params.previousLegal && origin.reportedOnEntry && state.legal) {
    const curLegal = state.legal;
    const nextWantedPlates = (curLegal.wantedPlates || []).filter(
      (p) => p !== origin.plateNumber
    );
    const nextPendingCases = origin.entryCaseNumber
      ? (curLegal.pendingCourtCases || []).filter(
          (c) => c.caseNumber !== origin.entryCaseNumber
        )
      : curLegal.pendingCourtCases;
    const nextRegistry = origin.entryCaseNumber
      ? (curLegal.caseRegistry || []).filter(
          (c) => c.caseNumber !== origin.entryCaseNumber
        )
      : curLegal.caseRegistry;
    const nextWantedLevel = Math.max(
      0,
      (curLegal.wantedLevel || 0) - (origin.entryWantedDelta || 1)
    );
    const nextActiveInv =
      origin.entryCaseNumber &&
      curLegal.activeInvestigation?.caseRegistryId === origin.entryCaseNumber
        ? null
        : curLegal.activeInvestigation;
    const updatedLegal: LegalState = {
      ...curLegal,
      wantedByPolice: nextWantedLevel > 0,
      wantedLevel: nextWantedLevel,
      wantedPlates: nextWantedPlates,
      pendingCourtCases: nextPendingCases,
      caseRegistry: nextRegistry,
      activeInvestigation: nextActiveInv,
      lastLegalNotice: nextWantedLevel === 0 ? null : curLegal.lastLegalNotice,
    };
    nextLegal = {
      ...updatedLegal,
      status: deriveLegalStatusSimple(updatedLegal),
    };
  }

  const returnEvent: LifeEventItem = {
    id: makeUid('ev_idle_cancel'),
    date: state.currentDate,
    title: `Anulowano kradzież i zwrócono kluczyk: ${origin.brand} ${origin.modelName}`,
    description: `Wysiadłeś z odpalonego auta ${origin.brand} ${origin.modelName} [${origin.plateNumber}] pod ${origin.buildingName}, oddałeś kluczyk właścicielowi i wycofałeś się z kradzieży.`,
    tone: 'positive',
  };

  const nextEvents = [
    returnEvent,
    ...(state.events || []).filter((ev) => ev.id !== origin.eventId),
  ].slice(0, 120);

  const nextState: SaveGame = {
    ...state,
    ownedCars: remainingCars,
    selectedCarId: restoredSelectedCarId,
    parkedVehiclePos: restoredParkedVehiclePos,
    stolenCarsCount: Math.max(0, (state.stolenCarsCount || 0) - 1),
    criminalRecordCount: origin.reportedOnEntry
      ? Math.max(0, (state.criminalRecordCount || 0) - 1)
      : state.criminalRecordCount,
    stress: clampNum(
      (state.stress || 0) - (origin.reportedOnEntry ? 10 : 5),
      0,
      100
    ),
    recentCrimeInStolenOrLoot: origin.previousRecentCrimeInStolenOrLoot,
    legal: nextLegal,
    stolenVehicleRecords: (state.stolenVehicleRecords || []).filter(
      (r) => r.id !== origin.stolenRecordId
    ),
    driverRobberyHistory: (state.driverRobberyHistory || []).filter(
      (r) => r.id !== origin.robberyRecordId
    ),
    events: nextEvents,
  };

  return {
    nextState,
    restoredOrigin: origin,
    returnedCarBrandModel: `${origin.brand} ${origin.modelName}`,
    message: `🔑 Anulowano kradzież — wysiadłeś z ${origin.brand} ${origin.modelName} [${origin.plateNumber}] i zwróciłeś kluczyk właścicielowi.`,
  };
}

/**
 * Resolves ordering the terrified driver out of the car during an armed forced ride,
 * optionally stealing their phone in a secluded forest / far village (with Night + Low Traffic bonus).
 */
export function resolveForcedRideDriverEjection(
  state: SaveGame,
  params: {
    driver: TrafficDriverProfile;
    weaponName: string;
    secluded: SecludedLocationInfo;
    drivingStyle: ForcedRideDrivingStyle;
    stealPhoneNow: boolean;
    locationLabel: string;
    parkX: number;
    parkY: number;
    parkAngle: number;
  }
): {
  nextState: SaveGame;
  stolenCar: OwnedCar;
  reportedToPolice: boolean;
  wantedLevelAfter: number;
  cleanEscapeChancePct: number;
  phoneValueGained: number;
  message: string;
} {
  const {
    driver,
    weaponName,
    secluded,
    drivingStyle,
    stealPhoneNow,
    locationLabel,
    parkX,
    parkY,
    parkAngle,
  } = params;

  const hasBalaclava = Boolean(state.equippedGear?.balaclavaId);
  const stealth = computeForcedRideStealthMetrics({
    secluded,
    phoneStolen: stealPhoneNow,
    hasBalaclava,
    drivingStyle,
  });

  // Roll whether 112 report happens quickly (night + low traffic + secluded + stolen phone heavily suppresses immediate report)
  const reported = Math.random() >= stealth.cleanEscapeChance;
  const stolenCar = buildOwnedCarFromTrafficDriver(driver, state.currentDate);
  const phoneValueGained = stealPhoneNow ? Math.max(450, driver.phoneValuePln || 850) : 0;
  const witnesses = secluded.nearbyPedCount + Math.min(2, secluded.nearbyTrafficCount);

  let nextLegal = state.legal;
  let wantedLevelAfter = state.legal?.wantedLevel || 0;

  if (reported) {
    const fine = clampNum(Math.round(9000 + driver.marketValue * 0.13), 9000, 70000);
    const prisonDays = clampNum(Math.round(730 + driver.marketValue / 170), 730, 2920);
    const legalRes = escalateLegalForCarjacking(state, {
      crimeTitle: `Uprowadzenie kierowcy i zabór auta: ${driver.brand} ${driver.modelName} [${driver.plateNumber}]`,
      crimeDesc: `Sterroryzowano kierowcę (${driver.name}) bronią (${weaponName}) z fotela pasażera w rejonie ${locationLabel}${
        stealPhoneNow ? ' i zabrano mu telefon' : ''
      }. Zgłoszenie trafiło na 112.`,
      estimatedFine: fine,
      estimatedPrisonDays: prisonDays,
      wantedDelta: driver.marketValue >= 240000 ? 3 : 2,
      reportedImmediately: true,
      stolenPlate: driver.plateNumber,
      wasDaylight: !secluded.isNight,
      witnessesCount: Math.max(1, witnesses),
    });
    nextLegal = legalRes.nextLegal;
    wantedLevelAfter = legalRes.wantedLevelAfter;
  }

  const stolenRecord: StolenVehicleCrimeRecord = {
    id: makeUid('stcar'),
    carId: stolenCar.id,
    date: state.currentDate,
    brand: driver.brand,
    modelName: driver.modelName,
    plateNumber: driver.plateNumber,
    estimatedValue: driver.marketValue,
    driverName: driver.name,
    storedInHideout: false,
    victimName: driver.name,
    method: stealPhoneNow ? 'forced_ride_phone_stolen' : 'forced_ride',
  };

  const robberyRecord: DriverRobberyCrimeRecord = {
    id: makeUid('rob'),
    date: state.currentDate,
    type: stealPhoneNow ? 'forced_ride_car_and_phone' : 'forced_ride_car',
    victimName: driver.name,
    vehicleLabel: `${driver.brand} ${driver.modelName}`,
    plateNumber: driver.plateNumber,
    vehicleValue: driver.marketValue,
    cashStolen: phoneValueGained,
    weaponUsed: weaponName,
    witnessesCount: witnesses,
    reportedToPolice: reported,
    wantedLevelAfter,
    locationLabel: `${secluded.terrainLabel} · ${locationLabel}`,
  };

  const phoneName = driver.phoneModel || 'Smartfon kierowcy';
  const eventItem: LifeEventItem = {
    id: makeUid('ev_forced_ride'),
    date: state.currentDate,
    title: reported
      ? `Przymusowy kurs i zabór auta (${driver.brand} ${driver.modelName}) — Zgłoszono 112`
      : `Cicha akcja (${secluded.inForest ? 'Las' : secluded.farOutsideVillageHouses ? 'Wieś poza domami' : 'Ustronie'}): ${driver.brand} ${driver.modelName}`,
    description: `Kazałeś kierowcy (${driver.name}) opuścić pojazd (${secluded.terrainLabel}${
      secluded.isNight ? ', noc' : ''
    }${secluded.isLowTraffic ? ', mały ruch' : ''}).${
      stealPhoneNow ? ` Zabrano telefon (${phoneName}, wart ${phoneValueGained} zł).` : ' Kierowca zachował telefon.'
    } ${
      reported
        ? `Zgłoszenie na 112 poszło natychmiast (${'★'.repeat(wantedLevelAfter)}).`
        : `Brak szybkiego zgłoszenia na policję (${stealth.cleanEscapePct}% osłony)!`
    }`,
    tone: reported ? 'negative' : 'warning',
    amount: phoneValueGained > 0 ? phoneValueGained : undefined,
  };

  const nextState: SaveGame = {
    ...state,
    cashBalance: Math.round(((state.cashBalance || 0) + phoneValueGained) * 100) / 100,
    illegalEarningsTotal: Math.round(((state.illegalEarningsTotal || 0) + phoneValueGained) * 100) / 100,
    ownedCars: [stolenCar, ...(state.ownedCars || [])],
    selectedCarId: stolenCar.id,
    parkedVehiclePos: { x: parkX, y: parkY, angle: parkAngle },
    stolenCarsCount: (state.stolenCarsCount || 0) + 1,
    criminalRecordCount: (state.criminalRecordCount || 0) + (reported ? 1 : 0),
    stress: clampNum((state.stress || 0) + (reported ? 14 : 7), 0, 100),
    recentCrimeInStolenOrLoot: true,
    legal: nextLegal ?? state.legal,
    stolenVehicleRecords: [stolenRecord, ...(state.stolenVehicleRecords || [])].slice(0, 60),
    driverRobberyHistory: [robberyRecord, ...(state.driverRobberyHistory || [])].slice(0, 60),
    events: [eventItem, ...(state.events || [])].slice(0, 120),
  };

  const phoneNote = stealPhoneNow
    ? ` 📱 Zabrano telefon (${phoneName}, +${phoneValueGained.toLocaleString('pl-PL')} zł).`
    : ' ⚠️ Kierowca został z telefonem!';

  const message = reported
    ? `🚨 Kierowca wysiadł i poszło zgłoszenie na 112 (${'★'.repeat(wantedLevelAfter)})!${phoneNote} Przejmij kierownicę i uciekaj!`
    : `🌲 Kierowca wysiadł w ustronnym miejscu (${stealth.cleanEscapePct}% czystej ucieczki).${phoneNote} Brak szybkiego zgłoszenia na policję — przesiądź się za kierownicę!`;

  return {
    nextState,
    stolenCar,
    reportedToPolice: reported,
    wantedLevelAfter,
    cleanEscapeChancePct: stealth.cleanEscapePct,
    phoneValueGained,
    message,
  };
}

export function escalateHomicideForVehicleCrime(
  state: SaveGame,
  params: {
    driver: TrafficDriverProfile;
    killMethod: MurderMethod;
    weaponName: string;
    witnessesCount: number;
    wasDaylight: boolean;
    isSecluded: boolean;
    isNight: boolean;
    locationLabel: string;
  }
): {
  nextLegal: LegalState;
  reportedToPolice: boolean;
  wantedLevelAfter: number;
} {
  const cur = state.legal;
  const hasBalaclava = Boolean(state.equippedGear?.balaclavaId);
  const hasGloves = Boolean(state.equippedGear?.glovesId);
  const isGunshot = params.killMethod === 'firearm';

  // Dead driver CANNOT call 112. Police respond immediately ONLY if witnesses hear/see it or daytime gunshot in public
  const gunshotWitnessFactor = isGunshot ? (params.isSecluded ? 0.22 : 0.78) : 0;
  const reportedImmediately =
    params.witnessesCount > 0 ||
    (!params.isSecluded && (params.wasDaylight || isGunshot)) ||
    Math.random() < gunshotWitnessFactor;

  const methodTitle =
    params.killMethod === 'firearm'
      ? 'Zabójstwo kierowcy z broni palnej'
      : params.killMethod === 'knife'
        ? 'Zabójstwo kierowcy nożem'
        : 'Śmiertelne pobicie kierowcy';

  const articleCharge =
    params.killMethod === 'beating'
      ? 'Art. 156 § 3 KK — Spowodowanie ciężkiego uszczerbku ze skutkiem śmiertelnym'
      : 'Art. 148 § 1 KK — Zabójstwo podczas zaboru pojazdu';

  const crimeTitle = `${methodTitle}: ${params.driver.brand} ${params.driver.modelName} [${params.driver.plateNumber}]`;
  const crimeDesc = `${methodTitle} (${params.driver.name}) przy użyciu: ${params.weaponName} w rejonie ${params.locationLabel}.`;

  const estimatedFine = clampNum(Math.round(25000 + params.driver.marketValue * 0.2), 25000, 110000);
  const estimatedPrisonDays = params.killMethod === 'beating' ? 4380 : 9125; // 12 or 25 years
  const existingPlates = cur.wantedPlates || [];
  const nextPlates =
    reportedImmediately && !existingPlates.includes(params.driver.plateNumber)
      ? [params.driver.plateNumber, ...existingPlates].slice(0, 12)
      : existingPlates;

  if (!reportedImmediately && params.isSecluded) {
    // No witnesses, secluded spot, driver killed before calling 112 -> cold case / hidden until found
    const invHours = 28 + Math.floor(Math.random() * 24);
    const caseNumber = `II K ${200 + Math.floor(Math.random() * 780)}/26`;
    const nextRegistry = updateCaseRegistryStatus(
      cur.caseRegistry,
      caseNumber,
      'W_TRAKCIE_DOCHODZENIA',
      state.currentDate,
      'Brak bezpośrednich świadków na ustroniu',
      `Ofiara (${params.driver.name}) pozbawiona życia w odludnym miejscu (${params.locationLabel}). Brak natychmiastowego zgłoszenia 112.`,
      {
        title: crimeTitle,
        crimeCategory: 'Zabójstwo / kradzież pojazdu — sprawca nieznany',
        perpetratorKnown: false,
        evidenceSummary: [
          hasBalaclava ? 'Brak świadków z rozpoznaniem twarzy' : 'Możliwe ślady biologiczne na miejscu',
          hasGloves ? 'Brak odcisków palców na pojeździe' : 'Odciski palców wokół auta',
        ],
      }
    );
    const updated: LegalState = {
      ...cur,
      caseRegistry: nextRegistry,
      activeInvestigation: cur.activeInvestigation ?? {
        id: makeUid('inv_hom'),
        crimeLabel: crimeTitle,
        startedDate: state.currentDate,
        totalMinutes: invHours * 60,
        remainingMinutes: invHours * 60,
        identificationChance: hasGloves && hasBalaclava ? 0.12 : 0.34,
        wasDaylight: params.wasDaylight,
        alarmTriggered: false,
        severity: 'homicide',
        estimatedFine,
        estimatedPrisonDays,
        proceedingStatus: 'W_TRAKCIE_DOCHODZENIA',
        perpetratorIdentified: false,
        hasWitnesses: false,
        hasCctvFootage: false,
        hasFingerprints: !hasGloves,
        caseRegistryId: caseNumber,
      },
      lastLegalNotice: {
        id: makeUid('ln_hom'),
        text: `💀 Brak świadków na miejscu (${params.locationLabel}) — ofiara nie wezwała 112. Zniknij z okolicy zanim ciało zostanie odnalezione.`,
        tone: 'warning',
        date: state.currentDate,
      },
    };
    return {
      nextLegal: { ...updated, status: deriveLegalStatusSimple(updated) },
      reportedToPolice: false,
      wantedLevelAfter: cur.wantedLevel || 0,
    };
  }

  const immediateId = !hasBalaclava || params.witnessesCount >= 2;
  const wantedDelta = isGunshot ? 4 : 3;
  const nextWantedLevel = clampNum((cur.wantedLevel || 0) + wantedDelta, 3, 5);
  const caseNumber = `II K ${200 + Math.floor(Math.random() * 780)}/26`;
  const assignedJudge = pickJudgeForCase(estimatedFine + state.currentTimeMinutes);

  const evidenceItems = [
    crimeDesc,
    ...(params.witnessesCount > 0
      ? [`Świadkowie zdarzenia (${params.witnessesCount}) wezwali patrol i przekazali kierunek ucieczki`]
      : ['Służby namierzyły huk wystrzału / zgłoszenie alarmowe 112']),
    `Komunikat ANPR dla skradzionego pojazdu [${params.driver.plateNumber}]`,
    ...(hasBalaclava
      ? ['Sprawca był zamaskowany — trwa policyjna obława i analiza balistyki/śladów']
      : ['⚠️ Świadkowie / monitoring wskazali dokładny rysopis sprawcy']),
  ];

  const newCase: CourtCaseRecord = {
    id: makeUid('case_hom'),
    caseNumber,
    filedDate: state.currentDate,
    charges: [crimeTitle, articleCharge],
    summary: crimeDesc,
    severity: 'homicide',
    status: 'awaiting_plea',
    proceedingStatus: immediateId ? 'PODEJRZANY' : 'W_TRAKCIE_DOCHODZENIA',
    basePrisonDays: estimatedPrisonDays,
    baseFineAmount: estimatedFine,
    victimDamagesPln: params.driver.marketValue + 50000,
    judgeProfile: assignedJudge,
    evidenceStrength: immediateId ? 'strong' : 'weak',
    evidenceItems,
  };

  if (immediateId) {
    const nextRegistry = updateCaseRegistryStatus(
      cur.caseRegistry,
      caseNumber,
      'PODEJRZANY',
      state.currentDate,
      'Obława za zabójstwo i kradzież pojazdu',
      `Pościg policyjny wysokiego priorytetu (${articleCharge}).`,
      {
        title: crimeTitle,
        crimeCategory: articleCharge,
        perpetratorKnown: true,
        evidenceSummary: evidenceItems,
        judgeName: assignedJudge.name,
        judgeStyle: assignedJudge.style,
      }
    );
    const updated: LegalState = {
      ...cur,
      wantedByPolice: true,
      wantedLevel: nextWantedLevel,
      wantedPlates: nextPlates,
      wantedReason: crimeTitle,
      wantedSeverity: 'homicide',
      wantedEstimatedFine: Math.max(cur.wantedEstimatedFine || 0, estimatedFine),
      wantedEstimatedPrisonDays: Math.max(cur.wantedEstimatedPrisonDays || 0, estimatedPrisonDays),
      pendingCourtCases: [newCase, ...(cur.pendingCourtCases || [])],
      caseRegistry: nextRegistry,
      lastLegalNotice: {
        id: makeUid('ln_hom'),
        text: `🚨 OBŁAWA 112 (${'★'.repeat(nextWantedLevel)}): ${methodTitle}! Policja szuka sprawcy i auta [${params.driver.plateNumber}]!`,
        tone: 'danger',
        date: state.currentDate,
      },
    };
    return {
      nextLegal: { ...updated, status: deriveLegalStatusSimple(updated) },
      reportedToPolice: true,
      wantedLevelAfter: nextWantedLevel,
    };
  }

  // Masked with witness/gunshot -> active urgent investigation + ANPR alert on plates
  const invHours = 8 + Math.floor(Math.random() * 10);
  const nextRegistry = updateCaseRegistryStatus(
    cur.caseRegistry,
    caseNumber,
    'W_TRAKCIE_DOCHODZENIA',
    state.currentDate,
    'Zgłoszenie 112 — sprawca zamaskowany',
    `Świadkowie zgłosili zdarzenie i podali numery auta [${params.driver.plateNumber}]. Policja szuka samochodu i ustala tożsamość sprawcy.`,
    {
      title: crimeTitle,
      crimeCategory: `${articleCharge} — sprawca nieznany`,
      perpetratorKnown: false,
      evidenceSummary: evidenceItems,
    }
  );
  const updated: LegalState = {
    ...cur,
    wantedLevel: Math.max(cur.wantedLevel || 0, 2),
    wantedPlates: nextPlates,
    wantedSeverity: 'homicide',
    caseRegistry: nextRegistry,
    activeInvestigation: cur.activeInvestigation ?? {
      id: makeUid('inv_hom'),
      crimeLabel: crimeTitle,
      startedDate: state.currentDate,
      totalMinutes: invHours * 60,
      remainingMinutes: invHours * 60,
      identificationChance: hasGloves ? 0.25 : 0.52,
      wasDaylight: params.wasDaylight,
      alarmTriggered: true,
      severity: 'homicide',
      estimatedFine,
      estimatedPrisonDays,
      proceedingStatus: 'W_TRAKCIE_DOCHODZENIA',
      perpetratorIdentified: false,
      hasWitnesses: params.witnessesCount > 0,
      hasCctvFootage: params.wasDaylight,
      hasFingerprints: !hasGloves,
      caseRegistryId: caseNumber,
    },
    lastLegalNotice: {
      id: makeUid('ln_hom'),
      text: `📡 Pilny komunikat ANPR [${params.driver.plateNumber}]: zgłoszono zabójstwo na drodze (sprawca w kominiarce).`,
      tone: 'danger',
      date: state.currentDate,
    },
  };
  return {
    nextLegal: { ...updated, status: deriveLegalStatusSimple(updated) },
    reportedToPolice: true,
    wantedLevelAfter: updated.wantedLevel || 2,
  };
}

/**
 * Commits murdering the driver during roadside carjacking or forced ride:
 * increments murderCount, awards dead victim's remaining cash & phone value, prepares stolenCar
 * for seamless boarding without a dead driver calling 112.
 */
export function resolveVehicleDriverMurder(
  state: SaveGame,
  params: {
    driver: TrafficDriverProfile;
    killMethod: MurderMethod;
    weaponName: string;
    secluded: SecludedLocationInfo;
    witnessesCount: number;
    locationLabel: string;
    parkX: number;
    parkY: number;
    parkAngle: number;
    alreadyLootedCash: boolean;
    alreadyStolePhone: boolean;
    source: 'carjacking' | 'forced_ride';
  }
): {
  nextState: SaveGame;
  stolenCar: OwnedCar;
  reportedToPolice: boolean;
  wantedLevelAfter: number;
  cashAndLootGained: number;
  message: string;
} {
  const {
    driver,
    killMethod,
    weaponName,
    secluded,
    witnessesCount,
    locationLabel,
    parkX,
    parkY,
    parkAngle,
    alreadyLootedCash,
    alreadyStolePhone,
    source,
  } = params;

  const wasDaylight = !secluded.isNight;
  const totalWitnesses = Math.max(
    witnessesCount,
    secluded.nearbyPedCount + Math.min(2, secluded.nearbyTrafficCount)
  );

  const { nextLegal, reportedToPolice, wantedLevelAfter } = escalateHomicideForVehicleCrime(state, {
    driver,
    killMethod,
    weaponName,
    witnessesCount: totalWitnesses,
    wasDaylight,
    isSecluded: secluded.isSecluded,
    isNight: secluded.isNight,
    locationLabel,
  });

  const stolenCarBase = buildOwnedCarFromTrafficDriver(driver, state.currentDate);
  const stolenCar: OwnedCar = {
    ...stolenCarBase,
    stolenReportedToPolice: reportedToPolice,
  };

  const walletLoot = alreadyLootedCash ? 0 : driver.cashOnHand;
  const phoneLoot = alreadyStolePhone ? 0 : Math.max(450, driver.phoneValuePln || 850);
  const cashAndLootGained = walletLoot + phoneLoot;
  const energyLoss = killMethod === 'beating' ? 16 : 2;
  const stressGain = killMethod === 'firearm' ? 22 : killMethod === 'knife' ? 25 : 24;

  const stolenRecord: StolenVehicleCrimeRecord = {
    id: makeUid('stcar'),
    carId: stolenCar.id,
    date: state.currentDate,
    brand: driver.brand,
    modelName: driver.modelName,
    plateNumber: driver.plateNumber,
    estimatedValue: driver.marketValue,
    driverName: driver.name,
    storedInHideout: false,
    victimName: driver.name,
    method: source === 'forced_ride' ? 'forced_ride_phone_stolen' : 'carjacking',
  };

  const robberyRecord: DriverRobberyCrimeRecord = {
    id: makeUid('rob'),
    date: state.currentDate,
    type: source === 'forced_ride' ? 'forced_ride_car_and_phone' : 'car_stolen',
    victimName: driver.name,
    vehicleLabel: `${driver.brand} ${driver.modelName}`,
    plateNumber: driver.plateNumber,
    vehicleValue: driver.marketValue,
    cashStolen: cashAndLootGained,
    weaponUsed: weaponName,
    witnessesCount: totalWitnesses,
    reportedToPolice,
    wantedLevelAfter,
    locationLabel: `${secluded.terrainLabel} · ${locationLabel}`,
  };

  const methodVerb =
    killMethod === 'firearm'
      ? 'Zastrzelono kierowcę'
      : killMethod === 'knife'
        ? 'Zadźgano kierowcę nożem'
        : 'Pobito kierowcę na śmierć';

  const eventItem: LifeEventItem = {
    id: makeUid('ev_murder_car'),
    date: state.currentDate,
    title: `💀 ${methodVerb} (${driver.brand} ${driver.modelName})`,
    description: `${methodVerb} (${driver.name}) przy użyciu: ${weaponName} w rejonie ${locationLabel}. Zabrano ${cashAndLootGained.toLocaleString('pl-PL')} zł z portfela/telefonu i przejęto pojazd [${driver.plateNumber}]. ${
      reportedToPolice ? 'Świadkowie / huk zaalarmowali 112.' : 'Brak świadków — ofiara nie zdążyła wezwać policji.'
    }`,
    tone: 'negative',
    amount: cashAndLootGained > 0 ? cashAndLootGained : undefined,
  };

  const nextState: SaveGame = {
    ...state,
    cashBalance: Math.round(((state.cashBalance || 0) + cashAndLootGained) * 100) / 100,
    illegalEarningsTotal: Math.round(((state.illegalEarningsTotal || 0) + cashAndLootGained) * 100) / 100,
    energy: clampNum((state.energy || 100) - energyLoss, 5, 100),
    stress: clampNum((state.stress || 0) + stressGain, 0, 100),
    ownedCars: [stolenCar, ...(state.ownedCars || [])],
    selectedCarId: stolenCar.id,
    parkedVehiclePos: { x: parkX, y: parkY, angle: parkAngle },
    stolenCarsCount: (state.stolenCarsCount || 0) + 1,
    criminalRecordCount: (state.criminalRecordCount || 0) + 1,
    murderCount: (state.murderCount || 0) + 1,
    recentCrimeInStolenOrLoot: true,
    legal: nextLegal,
    stolenVehicleRecords: [stolenRecord, ...(state.stolenVehicleRecords || [])].slice(0, 60),
    driverRobberyHistory: [robberyRecord, ...(state.driverRobberyHistory || [])].slice(0, 60),
    events: [eventItem, ...(state.events || [])].slice(0, 120),
  };

  const lootText =
    cashAndLootGained > 0
      ? ` (+${cashAndLootGained.toLocaleString('pl-PL')} zł z portfela i telefonu)`
      : '';
  const message = reportedToPolice
    ? `💀 ${methodVerb}${lootText}! 🚨 Huk/świadkowie zaalarmowali policję (${'★'.repeat(wantedLevelAfter)}) — bierz kierownicę i uciekaj!`
    : `💀 ${methodVerb}${lootText}! 🌑 Ofiara nie żyje i brak świadków na miejscu — możesz cicho odjechać autem [${driver.plateNumber}].`;

  return {
    nextState,
    stolenCar,
    reportedToPolice,
    wantedLevelAfter,
    cashAndLootGained,
    message,
  };
}

/**
 * Forces the seated victim driver to withdraw available funds from their bank account at an ATM.
 */
export function resolveForcedRideAtmWithdrawal(
  state: SaveGame,
  params: {
    driver: TrafficDriverProfile;
    availableBankPln: number;
    atmName: string;
    atmLocation: string;
    atmDailyLimit: number;
    secluded: SecludedLocationInfo;
    weaponName: string;
  }
): {
  nextState: SaveGame;
  withdrawnAmount: number;
  remainingBankPln: number;
  reportedToPolice: boolean;
  wantedLevelAfter: number;
  driverDialogue: string;
  message: string;
} {
  const {
    driver,
    availableBankPln,
    atmName,
    atmLocation,
    atmDailyLimit,
    secluded,
    weaponName,
  } = params;

  const cleanBank = Math.max(0, Math.floor(availableBankPln));
  if (cleanBank < 50) {
    return {
      nextState: state,
      withdrawnAmount: 0,
      remainingBankPln: cleanBank,
      reportedToPolice: false,
      wantedLevelAfter: state.legal?.wantedLevel || 0,
      driverDialogue:
        '„Na koncie zostało już prawie zero! Bankomat nie wyda ani grosza — weź pożyczkę internetową w telefonie!”',
      message: '🏧 Konto kierowcy przy bankomacie jest puste. Możesz wymusić pożyczkę internetową!',
    };
  }

  const rawCap = Math.min(cleanBank, Math.max(500, atmDailyLimit));
  const withdrawnAmount = rawCap >= 50 ? Math.floor(rawCap / 50) * 50 : rawCap;
  const remainingBankPln = Math.max(0, cleanBank - withdrawnAmount);

  const hasBalaclava = Boolean(state.equippedGear?.balaclavaId);
  const witnesses = secluded.nearbyPedCount + Math.min(2, secluded.nearbyTrafficCount);
  const cctvSpotRisk = hasBalaclava
    ? secluded.isNight
      ? 0.14
      : 0.28
    : secluded.isNight
      ? 0.42
      : 0.66;
  const witnessBoost = Math.min(0.24, witnesses * 0.08);
  const reportedToPolice = Math.random() < clampNum(cctvSpotRisk + witnessBoost, 0.1, 0.92);

  let nextLegal = state.legal;
  let wantedLevelAfter = state.legal?.wantedLevel || 0;
  if (reportedToPolice) {
    const fine = clampNum(Math.round(4000 + withdrawnAmount * 0.28), 4000, 35000);
    const prisonDays = clampNum(Math.round(365 + withdrawnAmount / 35), 365, 1825);
    const legalRes = escalateLegalForCarjacking(state, {
      crimeTitle: `Wymuszenie wypłaty z bankomatu (${atmLocation})`,
      crimeDesc: `Kamery bankomatu ${atmName} (${atmLocation}) i świadkowie zarejestrowali zmuszenie kierowcy (${driver.name}) do wypłaty ${withdrawnAmount.toLocaleString('pl-PL')} zł.`,
      estimatedFine: fine,
      estimatedPrisonDays: prisonDays,
      wantedDelta: 2,
      reportedImmediately: true,
      stolenPlate: driver.plateNumber,
      wasDaylight: !secluded.isNight,
      witnessesCount: Math.max(1, witnesses),
    });
    nextLegal = legalRes.nextLegal;
    wantedLevelAfter = legalRes.wantedLevelAfter;
  }

  const robberyRecord: DriverRobberyCrimeRecord = {
    id: makeUid('rob_atm'),
    date: state.currentDate,
    type: 'atm_coerced_withdrawal',
    victimName: driver.name,
    vehicleLabel: `${driver.brand} ${driver.modelName}`,
    plateNumber: driver.plateNumber,
    vehicleValue: driver.marketValue,
    cashStolen: withdrawnAmount,
    weaponUsed: weaponName,
    witnessesCount: witnesses,
    reportedToPolice,
    wantedLevelAfter,
    locationLabel: `${atmName} · ${atmLocation}`,
  };

  const eventItem: LifeEventItem = {
    id: makeUid('ev_forced_atm'),
    date: state.currentDate,
    title: `🏧 Wypłata z bankomatu pod przymusem: +${withdrawnAmount.toLocaleString('pl-PL')} zł`,
    description: `Zmuszono kierowcę (${driver.name}) do wypłaty ${withdrawnAmount.toLocaleString('pl-PL')} zł w ${atmName} (${atmLocation}).${
      reportedToPolice ? ' Monitoring / świadkowie zaalarmowali policję.' : ' Monitoring nie rozpoznał sprawcy na miejscu.'
    }`,
    tone: reportedToPolice ? 'warning' : 'positive',
    amount: withdrawnAmount,
  };

  const nextState: SaveGame = {
    ...state,
    cashBalance: Math.round(((state.cashBalance || 0) + withdrawnAmount) * 100) / 100,
    illegalEarningsTotal: Math.round(((state.illegalEarningsTotal || 0) + withdrawnAmount) * 100) / 100,
    criminalRecordCount: (state.criminalRecordCount || 0) + (reportedToPolice ? 1 : 0),
    stress: clampNum((state.stress || 0) + (reportedToPolice ? 11 : 6), 0, 100),
    legal: nextLegal ?? state.legal,
    driverRobberyHistory: [robberyRecord, ...(state.driverRobberyHistory || [])].slice(0, 60),
    events: [eventItem, ...(state.events || [])].slice(0, 120),
  };

  const driverDialogue =
    remainingBankPln > 0
      ? `„Wypłaciłem ${withdrawnAmount.toLocaleString('pl-PL')} zł — bankomat miał limit! Na koncie zostało jeszcze ${remainingBankPln.toLocaleString('pl-PL')} zł, możemy podjechać do innego bankomatu.”`
      : `„Proszę, ${withdrawnAmount.toLocaleString('pl-PL')} zł w gotówce prosto z bankomatu! Wyczyściłeś mi konto do zera!”`;

  const message = reportedToPolice
    ? `🏧 Wypłacono +${withdrawnAmount.toLocaleString('pl-PL')} zł w gotówce (${atmLocation})! 🚨 Kamera / świadkowie wezwali patrol (${'★'.repeat(wantedLevelAfter)})!`
    : `🏧 Wypłacono +${withdrawnAmount.toLocaleString('pl-PL')} zł w gotówce z ${atmName} (${atmLocation})! Czysta gotówka w kieszeni.`;

  return {
    nextState,
    withdrawnAmount,
    remainingBankPln,
    reportedToPolice,
    wantedLevelAfter,
    driverDialogue,
    message,
  };
}

/**
 * Forces the seated victim driver to apply for an instant online loan ("pożyczka internetowa / chwilówka")
 * on their phone, depositing funds onto their bank account (or transferring directly via BLIK).
 */
export function resolveForcedRideOnlineLoan(
  state: SaveGame,
  params: {
    driver: TrafficDriverProfile;
    loanAmountPln: number;
    payoutMode: 'driver_bank' | 'direct_blik';
    phoneStolen: boolean;
    secluded: SecludedLocationInfo;
    locationLabel: string;
    weaponName: string;
  }
): {
  nextState: SaveGame;
  loanAmountPln: number;
  directPayoutPln: number;
  addedToDriverBankPln: number;
  reportedToPolice: boolean;
  wantedLevelAfter: number;
  driverDialogue: string;
  message: string;
} {
  const {
    driver,
    loanAmountPln,
    payoutMode,
    phoneStolen,
    secluded,
    locationLabel,
    weaponName,
  } = params;

  const cleanLoan = Math.max(1500, Math.round(loanAmountPln / 500) * 500);
  const directPayoutPln = payoutMode === 'direct_blik' ? cleanLoan : 0;
  const addedToDriverBankPln = payoutMode === 'driver_bank' ? cleanLoan : 0;

  // Direct BLIK transfer leaves a bank trace, while crediting the victim's own account and going to an ATM is cleaner
  const alertChance = payoutMode === 'direct_blik' ? (phoneStolen ? 0.24 : 0.38) : phoneStolen ? 0.08 : 0.14;
  const reportedToPolice = Math.random() < alertChance;
  const witnesses = secluded.nearbyPedCount + Math.min(2, secluded.nearbyTrafficCount);

  let nextLegal = state.legal;
  let wantedLevelAfter = state.legal?.wantedLevel || 0;
  if (reportedToPolice) {
    const fine = clampNum(Math.round(5000 + cleanLoan * 0.3), 5000, 42000);
    const prisonDays = clampNum(Math.round(540 + cleanLoan / 25), 540, 2190);
    const legalRes = escalateLegalForCarjacking(state, {
      crimeTitle: `Wymuszenie pożyczki internetowej (${cleanLoan.toLocaleString('pl-PL')} zł)`,
      crimeDesc: `System antyfraudowy banku ofiary (${driver.name}) oflagował podejrzaną szybką pożyczkę internetową na ${cleanLoan.toLocaleString('pl-PL')} zł w rejonie ${locationLabel}.`,
      estimatedFine: fine,
      estimatedPrisonDays: prisonDays,
      wantedDelta: payoutMode === 'direct_blik' ? 2 : 1,
      reportedImmediately: true,
      stolenPlate: driver.plateNumber,
      wasDaylight: !secluded.isNight,
      witnessesCount: Math.max(1, witnesses),
    });
    nextLegal = legalRes.nextLegal;
    wantedLevelAfter = legalRes.wantedLevelAfter;
  }

  const robberyRecord: DriverRobberyCrimeRecord = {
    id: makeUid('rob_loan'),
    date: state.currentDate,
    type: 'online_loan_coercion',
    victimName: driver.name,
    vehicleLabel: `${driver.brand} ${driver.modelName}`,
    plateNumber: driver.plateNumber,
    vehicleValue: driver.marketValue,
    cashStolen: directPayoutPln,
    weaponUsed: weaponName,
    witnessesCount: witnesses,
    reportedToPolice,
    wantedLevelAfter,
    locationLabel: `${payoutMode === 'direct_blik' ? 'Pożyczka + BLIK' : 'Pożyczka na konto'} · ${locationLabel}`,
  };

  const eventItem: LifeEventItem = {
    id: makeUid('ev_forced_loan'),
    date: state.currentDate,
    title:
      payoutMode === 'direct_blik'
        ? `📱💸 Pożyczka internetowa + przelew BLIK: +${cleanLoan.toLocaleString('pl-PL')} zł`
        : `📱🏦 Wymuszona pożyczka internetowa na konto kierowcy: +${cleanLoan.toLocaleString('pl-PL')} zł`,
    description:
      payoutMode === 'direct_blik'
        ? `Kierowca (${driver.name}) zatwierdził szybką pożyczkę online i natychmiast przelał ${cleanLoan.toLocaleString('pl-PL')} zł na Twoje konto.`
        : `Kierowca (${driver.name}) złożył wniosek o błyskawiczną pożyczkę internetową (+${cleanLoan.toLocaleString('pl-PL')} zł na koncie — do wypłaty w bankomacie).`,
    tone: reportedToPolice ? 'warning' : 'positive',
    amount: directPayoutPln > 0 ? directPayoutPln : undefined,
  };

  const nextState: SaveGame = {
    ...state,
    bankBalance:
      payoutMode === 'direct_blik'
        ? Math.round(((state.bankBalance || 0) + directPayoutPln) * 100) / 100
        : state.bankBalance,
    illegalEarningsTotal:
      Math.round(((state.illegalEarningsTotal || 0) + directPayoutPln) * 100) / 100,
    criminalRecordCount: (state.criminalRecordCount || 0) + (reportedToPolice ? 1 : 0),
    stress: clampNum((state.stress || 0) + (payoutMode === 'direct_blik' ? 9 : 6), 0, 100),
    legal: nextLegal ?? state.legal,
    driverRobberyHistory: [robberyRecord, ...(state.driverRobberyHistory || [])].slice(0, 60),
    events: [eventItem, ...(state.events || [])].slice(0, 120),
  };

  const driverDialogue =
    payoutMode === 'direct_blik'
      ? `„Zatwierdziłem pożyczkę online w aplikacji i od razu przelałem Ci ${cleanLoan.toLocaleString('pl-PL')} zł BLIKiem... Jestem zadłużony po uszy, błagam, puść mnie!”`
      : `„Wniosek o pożyczkę internetową przeszedł od ręki! Na moim koncie pojawiło się właśnie +${cleanLoan.toLocaleString('pl-PL')} zł — jedźmy pod bankomat, to Ci wypłacę!”`;

  const message =
    payoutMode === 'direct_blik'
      ? `📱💸 Pożyczka internetowa (+${cleanLoan.toLocaleString('pl-PL')} zł) przelana prosto na Twoje konto bankowe!${
          reportedToPolice ? ` 🚨 System antyfraudowy powiadomił służby (${'★'.repeat(wantedLevelAfter)})!` : ''
        }`
      : `📱🏦 Pożyczka internetowa (+${cleanLoan.toLocaleString('pl-PL')} zł) trafiła na konto kierowcy! Podjedź do bankomatu, aby wypłacić gotówkę.`;

  return {
    nextState,
    loanAmountPln: cleanLoan,
    directPayoutPln,
    addedToDriverBankPln,
    reportedToPolice,
    wantedLevelAfter,
    driverDialogue,
    message,
  };
}

export interface StolenCarSearchResult {
  totalCashGained: number;
  foundDocuments: boolean;
  foundGpsTracker: boolean;
  compartments: {
    glovebox: string;
    cabin: string;
    trunk: string;
  };
}

export interface UrgentPhonePretextOption {
  id: 'breakdown' | 'accident' | 'fine' | 'hospital';
  icon: string;
  label: string;
  buildMessage: (params: {
    victimFirstName: string;
    vehicleLabel: string;
    amount: number;
  }) => string;
}

export const URGENT_PHONE_PRETEXTS: UrgentPhonePretextOption[] = [
  {
    id: 'breakdown',
    icon: '🔧',
    label: 'Awaria auta w trasie',
    buildMessage: ({ victimFirstName, vehicleLabel, amount }) =>
      `Hej, tu ${victimFirstName}. Padło mi ${vehicleLabel} na trasie pod miastem, laweta/mechanik chce ${amount.toLocaleString('pl-PL')} zł na już, a karta mi nie przechodzi. Przelej proszę BLIKiem, oddam jak wrócę!`,
  },
  {
    id: 'fine',
    icon: '🚓',
    label: 'Pilny mandat / kaucja',
    buildMessage: ({ victimFirstName, vehicleLabel, amount }) =>
      `Słuchaj, zatrzymała mnie drogówka w ${vehicleLabel}, muszę opłacić ${amount.toLocaleString('pl-PL')} zł na miejscu, bo inaczej odholują auto. Wyślij proszę BLIKiem, wyjaśnię wszystko w domu!`,
  },
  {
    id: 'accident',
    icon: '💥',
    label: 'Stłuczka bez policji',
    buildMessage: ({ victimFirstName, vehicleLabel, amount }) =>
      `Miałem lekką stłuczkę (${vehicleLabel}), dogadałem się z drugim kierowcą bez policji i zniżek, ale brakuje mi ${amount.toLocaleString('pl-PL')} zł gotówką/BLIKiem. Pomóż proszę teraz!`,
  },
  {
    id: 'hospital',
    icon: '🏥',
    label: 'Nagły wydatek medyczny',
    buildMessage: ({ victimFirstName, amount }) =>
      `Cześć, to ja (${victimFirstName}). Pilna sprawa, jestem w przychodni prywatnej i muszę szybko dopłacić ${amount.toLocaleString('pl-PL')} zł za badania, bateria mi pada. Podeślij BLIK, proszę!`,
  },
];

export function advancePendingCarjackingReports(
  state: SaveGame,
  elapsedMinutes: number
): { nextState: SaveGame; highlight?: string } {
  const pending = state.legal?.pendingPoliceRobberyReports || [];
  if (pending.length === 0 || elapsedMinutes <= 0) {
    return { nextState: state };
  }

  const stillPending: PendingPoliceRobberyReport[] = [];
  const triggered: PendingPoliceRobberyReport[] = [];

  for (const rep of pending) {
    const rem = Math.max(0, (rep.remainingMinutes || 0) - elapsedMinutes);
    if (rem > 0) {
      stillPending.push({ ...rep, remainingMinutes: rem });
    } else {
      triggered.push(rep);
    }
  }

  if (triggered.length === 0) {
    return {
      nextState: {
        ...state,
        legal: {
          ...state.legal,
          pendingPoliceRobberyReports: stillPending,
        },
      },
    };
  }

  let workingState: SaveGame = {
    ...state,
    legal: {
      ...state.legal,
      pendingPoliceRobberyReports: stillPending,
    },
  };
  let highlight: string | undefined;

  for (const rep of triggered) {
    const legalRes = escalateLegalForCarjacking(workingState, {
      crimeTitle: rep.crimeTitle,
      crimeDesc: rep.crimeDesc,
      estimatedFine: rep.estimatedFine,
      estimatedPrisonDays: rep.estimatedPrisonDays,
      wantedDelta: rep.wantedDelta ?? 2,
      reportedImmediately: true,
      stolenPlate: rep.stolenPlate,
      wasDaylight: rep.wasDaylight ?? true,
      witnessesCount: rep.witnessesCount ?? 1,
      isFailedVehicleTheft: rep.isFailedVehicleTheft,
      victimVehicleLabel: rep.victimVehicleLabel,
      victimVehicleValue: rep.victimVehicleValue,
    });
    workingState = {
      ...workingState,
      criminalRecordCount: (workingState.criminalRecordCount || 0) + (legalRes.reported ? 1 : 0),
      legal: {
        ...legalRes.nextLegal,
        pendingPoliceRobberyReports: stillPending,
      },
    };
    if (!highlight && legalRes.reported) {
      highlight = `🚨 Poszkodowany dotarł do zabudowań i zgłosił napad na 112 (${rep.crimeTitle})!`;
    }
  }

  return { nextState: workingState, highlight };
}

export function sendUrgentMoneyRequestFromVictimPhone(
  state: SaveGame,
  params: {
    phoneId: string;
    relativeId: string;
    requestedAmount: number;
    pretextId: UrgentPhonePretextOption['id'];
    customMessage?: string;
  }
): {
  nextState: SaveGame;
  accepted: boolean;
  policeTraceTriggered: boolean;
  message: string;
  error?: string;
} {
  const phones = state.stolenVictimPhones || [];
  const phoneIdx = phones.findIndex((p) => p.id === params.phoneId);
  if (phoneIdx < 0) {
    return {
      nextState: state,
      accepted: false,
      policeTraceTriggered: false,
      message: '',
      error: 'Nie znaleziono wybranego telefonu ofiary.',
    };
  }
  const phone = phones[phoneIdx];
  if (phone.disposedStatus !== 'active') {
    return {
      nextState: state,
      accepted: false,
      policeTraceTriggered: false,
      message: '',
      error: 'Ten telefon został już sprzedany lub wyrzucony.',
    };
  }

  const relIdx = phone.relatives.findIndex((r) => r.id === params.relativeId);
  if (relIdx < 0) {
    return {
      nextState: state,
      accepted: false,
      policeTraceTriggered: false,
      message: '',
      error: 'Nie wybrano kontaktu z książki adresowej.',
    };
  }
  const rel = phone.relatives[relIdx];
  if (rel.contacted) {
    return {
      nextState: state,
      accepted: false,
      policeTraceTriggered: false,
      message: '',
      error: `Do kontaktu ${rel.name} wysłano już wiadomość.`,
    };
  }

  const cleanAmount = clampNum(Math.round(params.requestedAmount || 200), 50, 4000);
  const pretext =
    URGENT_PHONE_PRETEXTS.find((p) => p.id === params.pretextId) ?? URGENT_PHONE_PRETEXTS[0];
  const victimFirst = phone.victimName.split(/\s+/)[0] || phone.victimName;
  const sentText =
    (params.customMessage || '').trim() ||
    pretext.buildMessage({
      victimFirstName: victimFirst,
      vehicleLabel: phone.vehicleLabel,
      amount: cleanAmount,
    });

  const priorAttempts = phone.relatives.filter((r) => r.contacted).length;
  const ratio = cleanAmount / Math.max(100, rel.maxAmount);
  const successProb = clampNum(
    rel.trustBias - Math.max(0, ratio - 0.85) * 0.55 - priorAttempts * 0.14 - (phone.policeTraceTriggered ? 0.2 : 0),
    0.08,
    0.92
  );
  const accepted = Math.random() < successProb;
  const receivedAmount = accepted ? cleanAmount : 0;

  // Higher amounts and repeated SMS increase risk of SIM/police trace
  const traceProb = clampNum(
    (accepted ? 0.12 : 0.34) + priorAttempts * 0.16 + Math.max(0, ratio - 1) * 0.25,
    0.08,
    0.85
  );
  const newlyTraced = !phone.policeTraceTriggered && Math.random() < traceProb;
  const policeTraceTriggered = phone.policeTraceTriggered || newlyTraced;

  const replyText = accepted
    ? `Już puszczam ${receivedAmount.toLocaleString('pl-PL')} zł BLIKiem, uważaj na siebie i odezwij się jak wrócisz!`
    : newlyTraced
      ? `To nie brzmi jak Ty... Dzwonię do Ciebie i zgłaszam podejrzenie kradzieży telefonu na policję!`
      : `Przykro mi, nie mam teraz tyle na koncie ani jak wysłać BLIKiem.`;

  const updatedRelatives = phone.relatives.map((r, idx) =>
    idx === relIdx
      ? {
          ...r,
          contacted: true,
          status: (accepted ? 'accepted' : 'rejected') as 'accepted' | 'rejected',
          requestedAmount: cleanAmount,
          receivedAmount,
          pretextId: params.pretextId,
          sentText,
          replyText,
        }
      : r
  );

  const updatedPhone: StolenVictimPhoneRecord = {
    ...phone,
    policeTraceTriggered,
    relatives: updatedRelatives,
  };
  const nextPhones = phones.map((p, idx) => (idx === phoneIdx ? updatedPhone : p));

  let nextLegal = state.legal;
  if (newlyTraced) {
    const legalRes = escalateLegalForCarjacking(state, {
      crimeTitle: `Oszustwo BLIK ze skradzionego telefonu (${phone.victimName})`,
      crimeDesc: `Bliska osoba ofiary (${rel.name}) powiadomiła służby po podejrzanym SMS-ie ze skradzionego aparatu ${phone.phoneModel}. Namierzanie BTS/SIM aktywne.`,
      estimatedFine: 3800 + Math.round(cleanAmount * 0.5),
      estimatedPrisonDays: 365,
      wantedDelta: 1,
      reportedImmediately: true,
      stolenPlate: phone.plateNumber || undefined,
      wasDaylight: true,
      witnessesCount: 1,
    });
    nextLegal = legalRes.nextLegal;
  }

  const eventItem: LifeEventItem = {
    id: makeUid('ev_vphone_sms'),
    date: state.currentDate,
    title: accepted
      ? `📱💸 Wyłudzenie BLIK z telefonu ofiary: +${receivedAmount.toLocaleString('pl-PL')} zł`
      : `📱❌ Odmowa przelewu BLIK (${rel.name})`,
    description: accepted
      ? `${rel.name} (${rel.relation} ofiary ${phone.victimName}) wysłał(a) ${receivedAmount.toLocaleString('pl-PL')} zł BLIKiem.${
          newlyTraced ? ' Operator i policja namierzyły aktywną kartę SIM!' : ''
        }`
      : `${rel.name} odmówił(a) przelewu na ${cleanAmount.toLocaleString('pl-PL')} zł.${
          newlyTraced ? ' Zgłoszono kradzież aparatu na policję!' : ''
        }`,
    tone: newlyTraced ? 'negative' : accepted ? 'positive' : 'warning',
    amount: receivedAmount > 0 ? receivedAmount : undefined,
  };

  const nextBank = Math.round(((state.bankBalance || 0) + receivedAmount) * 100) / 100;
  const nextState: SaveGame = {
    ...state,
    bankBalance: nextBank,
    balance: nextBank,
    illegalEarningsTotal: Math.round(((state.illegalEarningsTotal || 0) + receivedAmount) * 100) / 100,
    criminalRecordCount: (state.criminalRecordCount || 0) + (newlyTraced ? 1 : 0),
    stress: clampNum((state.stress || 0) + (newlyTraced ? 8 : 3), 0, 100),
    legal: nextLegal,
    stolenVictimPhones: nextPhones,
    events: [eventItem, ...(state.events || [])].slice(0, 120),
  };

  const message = accepted
    ? `💸 ${rel.name} wysłał(a) +${receivedAmount.toLocaleString('pl-PL')} zł BLIKiem na mBank!${
        newlyTraced ? ' 🚨 Uwaga: wykryto ślad logowania SIM!' : ''
      }`
    : newlyTraced
      ? `🚨 ${rel.name} nabrał(a) podejrzeń i zgłosił(a) kradzież telefonu na policję!`
      : `💬 ${rel.name} odmówił(a) wysłania pieniędzy.`;

  return {
    nextState,
    accepted,
    policeTraceTriggered: newlyTraced,
    message,
  };
}

export function resolveStolenVictimPhoneDisposal(
  state: SaveGame,
  phoneId: string,
  action: 'sell' | 'discard'
): {
  nextState: SaveGame;
  message: string;
  error?: string;
} {
  const phones = state.stolenVictimPhones || [];
  const phone = phones.find((p) => p.id === phoneId);
  if (!phone) {
    return {
      nextState: state,
      message: '',
      error: 'Nie znaleziono wskazanego telefonu.',
    };
  }
  if (phone.disposedStatus !== 'active') {
    return {
      nextState: state,
      message: '',
      error: 'Ten telefon nie jest już aktywny w ekwipunku.',
    };
  }

  const nextStatus: StolenVictimPhoneRecord['disposedStatus'] =
    action === 'sell' ? 'sold' : 'discarded';
  const gainedCash = action === 'sell' ? Math.max(150, Math.round(phone.phoneValuePln || 500)) : 0;
  const nextPhones = phones.map((p) =>
    p.id === phoneId ? { ...p, disposedStatus: nextStatus } : p
  );

  const eventItem: LifeEventItem = {
    id: makeUid('ev_vphone_disp'),
    date: state.currentDate,
    title:
      action === 'sell'
        ? `📱💵 Sprzedano telefon ofiary paserowi: +${gainedCash.toLocaleString('pl-PL')} zł`
        : `🗑️ Zniszczono i wyrzucono telefon ofiary (${phone.phoneModel})`,
    description:
      action === 'sell'
        ? `Paser GSM odkupił ${phone.phoneModel} (${phone.victimName}) na części za ${gainedCash.toLocaleString('pl-PL')} zł w gotówce.`
        : `Wyjęto kartę SIM i wyrzucono ${phone.phoneModel} do studzienki/kosza, usuwając ślad lokalizacji.`,
    tone: action === 'sell' ? 'positive' : 'neutral',
    amount: gainedCash > 0 ? gainedCash : undefined,
  };

  const nextState: SaveGame = {
    ...state,
    cashBalance: Math.round(((state.cashBalance || 0) + gainedCash) * 100) / 100,
    illegalEarningsTotal: Math.round(((state.illegalEarningsTotal || 0) + gainedCash) * 100) / 100,
    stolenVictimPhones: nextPhones,
    events: [eventItem, ...(state.events || [])].slice(0, 120),
  };

  return {
    nextState,
    message:
      action === 'sell'
        ? `💵 Sprzedano ${phone.phoneModel} w skupie GSM za +${gainedCash.toLocaleString('pl-PL')} zł w gotówce!`
        : `🗑️ Wyrzucono ${phone.phoneModel} — karta SIM i ślad lokalizacji zniknęły.`,
  };
}





