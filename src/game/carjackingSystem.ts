import {
  calculateModelConfiguration,
  CarModelSpec,
  generatePolishPlate,
  OwnedCar,
  SHOWROOM_MODELS,
} from './cars';
import { ensureCarKeyProfile } from './carKeys';
import { LiveTrafficCar } from './liveWorld';
import { getZabkaItemById } from './realEstate';
import {
  buildVehicleTheftRestitutionFine,
  pickJudgeForCase,
  updateCaseRegistryStatus,
} from './justiceSystem';
import {
  CourtCaseRecord,
  DriverRobberyCrimeRecord,
  LegalState,
  LifeEventItem,
  SaveGame,
  StolenVehicleCrimeRecord,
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

export type CarjackingAction =
  | 'show_weapon'
  | 'press_weapon'
  | 'threaten_verbally'
  | 'pull_out_car'
  | 'demand_money'
  | 'demand_car'
  | 'order_exit'
  | 'let_drive_away'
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
  kind: 'knife' | 'firearm';
  icon: string;
  intimidationBonus: number;
  isEquipped: boolean;
}

export interface TrafficDriverProfile {
  name: string;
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
}

export interface ActiveCarjackingScene {
  carId: string;
  driver: TrafficDriverProfile;
  weapon: PlayerRobberyWeaponInfo;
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
  driverExited: boolean;
  carSurrendered: boolean;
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

const DRIVER_FIRST_NAMES = [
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

function clampNum(v: number, min: number, max: number): number {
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

/**
 * Checks whether the player possesses a knife or firearm bought in the game
 * (either currently equipped in Militaria gear or stored in backpack).
 */
export function getPlayerRobberyWeapon(state: SaveGame): PlayerRobberyWeaponInfo | null {
  const equippedWeaponId = state.equippedGear?.weaponId ?? null;
  if (equippedWeaponId) {
    const spec = getZabkaItemById(equippedWeaponId);
    if (spec && (spec.militariaSlot === 'knife' || spec.militariaSlot === 'gas_pistol')) {
      return {
        itemId: spec.id,
        name: spec.name,
        kind: spec.militariaSlot === 'gas_pistol' ? 'firearm' : 'knife',
        icon: spec.icon || (spec.militariaSlot === 'gas_pistol' ? '🔫' : '🔪'),
        intimidationBonus: spec.intimidationBonus || 0.85,
        isEquipped: true,
      };
    }
  }

  // Also check backpack so any bought knife or firearm works immediately
  const backpack = state.backpack || [];
  let best: PlayerRobberyWeaponInfo | null = null;
  for (const stack of backpack) {
    if (!stack || stack.quantity <= 0) continue;
    const spec = getZabkaItemById(stack.itemId);
    if (!spec) continue;
    if (spec.militariaSlot !== 'knife' && spec.militariaSlot !== 'gas_pistol') continue;
    const bonus = spec.intimidationBonus || 0.84;
    if (!best || bonus > best.intimidationBonus) {
      best = {
        itemId: spec.id,
        name: spec.name,
        kind: spec.militariaSlot === 'gas_pistol' ? 'firearm' : 'knife',
        icon: spec.icon || (spec.militariaSlot === 'gas_pistol' ? '🔫' : '🔪'),
        intimidationBonus: bonus,
        isEquipped: false,
      };
    }
  }
  return best;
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
  const firstName = pickOne(DRIVER_FIRST_NAMES);
  let lastName = pickOne(DRIVER_LAST_NAMES);
  if (firstName.endsWith('a') && lastName.endsWith('ski')) {
    lastName = `${lastName.slice(0, -1)}a`;
  }

  const marketValue = car.marketValue || 120000;
  const cashTierMult = marketValue >= 400000 ? 2.4 : marketValue >= 200000 ? 1.55 : 1.0;
  const cashOnHand = Math.round(((180 + Math.random() * 980) * cashTierMult) / 10) * 10;

  return {
    name: `${firstName} ${lastName}`,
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
  const weaponWord = isGun ? 'pistolet' : 'nóż';
  const currentFear = clampNum(scene.fearLevel ?? 25, 0, 100);
  const weaponPower =
    weapon.intimidationBonus + (isGun ? 0.1 : 0) + (hasBalaclava ? 0.05 : 0);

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
  // 5. DEMAND MONEY ("Zażądaj pieniędzy")
  // =========================================================================
  if (action === 'demand_money') {
    if (scene.moneyTaken) {
      return {
        nextPhase: 'confronting',
        nextExpression: 'terrified',
        victimDecisionTag: 'Pusty portfel',
        fearDelta: 0,
        dialogue: '„Przecież oddałem Ci już cały portfel! Nie mam przy sobie ani złotówki więcej!”',
        statusNote: 'Kierowca nie ma już przy sobie gotówki.',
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

    if (p === 'scared' || p === 'submissive' || currentFear >= 70) {
      return {
        nextPhase: 'handing_money',
        nextExpression: 'terrified',
        victimDecisionTag: 'Poddaje się · Oddaje portfel',
        fearDelta: 8,
        dialogue: `„Już, już! Bierz wszystko co mam w portfelu — ${driver.cashOnHand.toLocaleString('pl-PL')} zł! Tylko zostaw mnie w spokoju!”`,
        statusNote: `Kierowca oddaje ${driver.cashOnHand.toLocaleString('pl-PL')} zł gotówki.`,
        cashGained: driver.cashOnHand,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 6,
        negotiationOffer: null,
        callsPoliceImmediately: false,
        revealPersonality: true,
        closeAfterDelaySec: null,
      };
    }

    if (p === 'reasonable') {
      const offer = Math.max(120, Math.round((driver.cashOnHand * 0.85) / 10) * 10);
      return {
        nextPhase: 'handing_money',
        nextExpression: 'negotiating',
        victimDecisionTag: 'Rozsądny · Płaci dla spokoju',
        fearDelta: 5,
        dialogue: `„Słuchaj, nie warto robić awantury. Oddam Ci ${offer.toLocaleString('pl-PL')} zł gotówką, tylko schowaj broń.”`,
        statusNote: `Rozsądny kierowca przekazuje ${offer.toLocaleString('pl-PL')} zł, aby uniknąć eskalacji.`,
        cashGained: offer,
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
      };
    }

    if (p === 'nervous') {
      if (Math.random() < 0.42 && !isGun && currentFear < 55) {
        return {
          nextPhase: 'driver_fleeing_car',
          nextExpression: 'fleeing',
          victimDecisionTag: 'Nerwowy · Ucieka autem!',
          fearDelta: 10,
          dialogue: '„Nie! Nie dam rady... Muszę uciekać!” *wciska gaz do dechy*',
          statusNote: 'Nerwowy kierowca wpadł w panikę i ruszył z piskiem opon!',
          cashGained: 0,
          driverExits: false,
          carSurrendered: false,
          driverFleesInCar: true,
          driverResists: false,
          playerEnergyLoss: 0,
          playerStressGain: 8,
          negotiationOffer: null,
          callsPoliceImmediately: true,
          revealPersonality: true,
          closeAfterDelaySec: 1.5,
        };
      }
      const partial = Math.max(100, Math.round((driver.cashOnHand * 0.75) / 10) * 10);
      return {
        nextPhase: 'handing_money',
        nextExpression: 'terrified',
        victimDecisionTag: 'Nerwowy · Rzuca gotówkę',
        fearDelta: 12,
        dialogue: `„Trzymaj, bierz te ${partial.toLocaleString('pl-PL')} zł! Ręce mi się trzęsą, proszę odsuń się!”`,
        statusNote: `Nerwowy kierowca w pośpiechu rzuca ${partial.toLocaleString('pl-PL')} zł.`,
        cashGained: partial,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 7,
        negotiationOffer: null,
        callsPoliceImmediately: false,
        revealPersonality: true,
        closeAfterDelaySec: null,
      };
    }

    if (p === 'brave') {
      if ((isGun || scene.weaponPressed || currentFear >= 45) && Math.random() < 0.65) {
        const reluctantCash = Math.max(120, Math.round((driver.cashOnHand * 0.65) / 10) * 10);
        return {
          nextPhase: 'handing_money',
          nextExpression: 'defiant',
          victimDecisionTag: 'Pewny siebie · Niechętnie płaci',
          fearDelta: 10,
          dialogue: `„Tchórz z bronią... Masz ${reluctantCash.toLocaleString('pl-PL')} zł, ale zapamiętam Cię na długo!”`,
          statusNote: `Pewny siebie kierowca niechętnie oddał ${reluctantCash.toLocaleString('pl-PL')} zł pod groźbą broni.`,
          cashGained: reluctantCash,
          driverExits: false,
          carSurrendered: false,
          driverFleesInCar: false,
          driverResists: false,
          playerEnergyLoss: 0,
          playerStressGain: 9,
          negotiationOffer: null,
          callsPoliceImmediately: true,
          revealPersonality: true,
          closeAfterDelaySec: null,
        };
      }
      return {
        nextPhase: 'confronting',
        nextExpression: 'defiant',
        victimDecisionTag: 'Pewny siebie · Odmawia!',
        fearDelta: 4,
        dialogue: '„Nie dostaniesz ode mnie ani grosza! Ludzie wszystko widzą — przyłóż mocniej albo spadaj!”',
        statusNote: 'Pewny siebie kierowca odmawia współpracy — przyłóż broń albo wyrzuć go z auta!',
        cashGained: 0,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 7,
        negotiationOffer: null,
        callsPoliceImmediately: true,
        revealPersonality: true,
        closeAfterDelaySec: null,
      };
    }

    // Aggressive ("Wkurzony")
    return {
      nextPhase: 'driver_resisting',
      nextExpression: 'angry',
      victimDecisionTag: 'Wkurzony · Stawia opór!',
      fearDelta: 0,
      dialogue: '„Chcesz moich pieniędzy?! To masz!” *uderza drzwiami i odpycha Cię z impetem*',
      statusNote: 'Wkurzony kierowca stawił fizyczny opór i ruszył z miejsca!',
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

function buildOwnedCarFromTrafficDriver(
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

function escalateLegalForCarjacking(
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

  const quickPct = Math.round(40 + r1 * 4 + bonusPct); // 40% - 44% (+5% Kosa)
  const partsPct = Math.round(45 + r2 * 4 + bonusPct); // 45% - 49% (+5% Kosa)
  const exportPct = Math.round(50 + r3 * 6 + bonusPct); // 50% - 56% (+5% Kosa)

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

  const nextStoredCars = [car, ...(hideout.storedCars || [])];
  const eventItem: LifeEventItem = {
    id: makeUid('ev_dziupla_store'),
    date: state.currentDate,
    title: `Schowano auto w Dziupli: ${car.config.brand} ${car.config.modelName}`,
    description: `Wjechałeś pojazdem ${car.config.brand} ${car.config.modelName} [${car.plateNumber}] do Dziupli w porcie przemysłowym (w magazynie: ${nextStoredCars.length} szt., bez limitu). Gorące tablice zniknęły z ulic.`,
    tone: 'positive',
  };

  return {
    storedCar: car,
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
  const car =
    source === 'active_drive'
      ? (state.ownedCars || []).find((c) => c.id === carId)
      : (hideout.storedCars || []).find((c) => c.id === carId);

  if (!car) {
    return { nextState: state, error: 'Nie znaleziono pojazdu do sprzedaży w Dziupli.' };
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

