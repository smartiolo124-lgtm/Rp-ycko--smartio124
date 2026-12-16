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
  LiveTrafficCar,
  MC_DX,
  MC_DY,
  SecludedLocationInfo,
  Vec2,
} from './liveWorld';
import type { VehicleSeatId } from './hitchhikeAndSeatSystem';
import { getZabkaItemById, MAX_BACKPACK_CAPACITY } from './realEstate';
import {
  buildVehicleTheftRestitutionFine,
  pickJudgeForCase,
  updateCaseRegistryStatus,
} from './justiceSystem';
import {
  BackpackItemStack,
  BankTransaction,
  CourtCaseRecord,
  DriverRobberyCrimeRecord,
  LegalState,
  LifeEventItem,
  PendingPoliceRobberyReport,
  SaveGame,
  StolenVehicleCrimeRecord,
  StolenVictimPhoneRecord,
  VictimRelativeContact,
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
  | 'demand_phone'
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
  bankBlikLimit?: number;
  bankAccountBalancePln?: number;
  bankLoanLimitPln?: number;
  atmDailyCashLimitPln?: number;
  phoneModel?: string;
  phoneValuePln?: number;
  relativesContacts?: VictimRelativeContact[];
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
  phoneTaken?: boolean;
  stolenPhoneRecordId?: string | null;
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
  delayedReportMinutes?: number | null;
  delayedReportReason?: string | null;
}

export interface CarjackingActionEvaluation {
  nextPhase: CarjackingAnimationPhase;
  nextExpression: DriverMoodExpression;
  dialogue: string;
  statusNote: string;
  victimDecisionTag: string;
  fearDelta: number;
  cashGained: number;
  takesVictimPhone?: boolean;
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

  const fullName = `${firstName} ${lastName}`;
  const bankBlikLimit = Math.round(((400 + Math.random() * 1450) * cashTierMult) / 50) * 50;
  const bankAccountBalancePln = Math.round(((1200 + Math.random() * 4800) * cashTierMult) / 100) * 100;
  const atmDailyCashLimitPln = Math.round(
    clampNum((1400 + Math.random() * 2600) * (cashTierMult >= 1.5 ? 1.4 : 1.0), 1200, 6500) / 50
  ) * 50;
  const bankLoanLimitPln = Math.round(((4000 + Math.random() * 11500) * cashTierMult) / 500) * 500;

  return {
    name: fullName,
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
    bankBlikLimit,
    bankAccountBalancePln,
    bankLoanLimitPln,
    atmDailyCashLimitPln,
    phoneModel: pickedPhone.model,
    phoneValuePln: pickedPhone.value,
    relativesContacts: generateVictimRelativesForDriver(fullName, marketValue),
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
    const escalated =
      scene.weaponShown ||
      scene.weaponPressed ||
      scene.threatenedVerbally ||
      scene.moneyTaken ||
      Boolean(scene.phoneTaken);
    const callsPolice = escalated
      ? scene.phoneTaken
        ? scene.witnessCallingPolice && Math.random() < 0.35
        : scene.moneyTaken ||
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
  // 5b. DEMAND PHONE ("Zabierz telefon ofiary")
  // =========================================================================
  if (action === 'demand_phone') {
    const phoneModel = driver.phoneModel || 'smartfon';
    if (scene.phoneTaken) {
      return {
        nextPhase: 'confronting',
        nextExpression: 'terrified',
        victimDecisionTag: 'Telefon już zabrany',
        fearDelta: 0,
        dialogue: '„Oddałem Ci już telefon! Nie mam przy sobie drugiego aparatu!”',
        statusNote: 'Zabrałeś już telefon kierowcy — otwórz go, aby napisać do bliskich o pilny BLIK.',
        cashGained: 0,
        takesVictimPhone: false,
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

    if (p === 'scared' || p === 'submissive' || p === 'reasonable' || currentFear >= 62) {
      return {
        nextPhase: 'confronting',
        nextExpression: 'terrified',
        victimDecisionTag: 'Oddaje odblokowany smartfon!',
        fearDelta: 8,
        dialogue: `„Masz mój ${phoneModel}, jest odblokowany! Tylko nie niszcz mi go i zostaw mnie w spokoju!”`,
        statusNote: `Zabrałeś ${phoneModel} kierowcy! Możesz napisać z niego do bliskich ofiary o pilny przelew BLIK.`,
        cashGained: 0,
        takesVictimPhone: true,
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

    if (p === 'nervous') {
      if (!isGun && currentFear < 50 && Math.random() < 0.35) {
        return {
          nextPhase: 'driver_fleeing_car',
          nextExpression: 'fleeing',
          victimDecisionTag: 'Nerwowy · Ucieka autem!',
          fearDelta: 10,
          dialogue: '„Nie oddam telefonu! Tam mam wszystko!” *wciska gaz i ucieka*',
          statusNote: 'Nerwowy kierowca przestraszył się utraty telefonu i uciekł samochodem!',
          cashGained: 0,
          takesVictimPhone: false,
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
      return {
        nextPhase: 'confronting',
        nextExpression: 'terrified',
        victimDecisionTag: 'Nerwowy · Rzuca telefon!',
        fearDelta: 10,
        dialogue: `„Trzymaj ten ${phoneModel}, tylko odsuń broń! Ręce mi się trzęsą...”`,
        statusNote: `Nerwowy kierowca rzucił Ci ${phoneModel}! Możesz z niego napisać do jego bliskich.`,
        cashGained: 0,
        takesVictimPhone: true,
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
      if ((isGun || scene.weaponPressed || currentFear >= 45) && Math.random() < 0.68) {
        return {
          nextPhase: 'confronting',
          nextExpression: 'defiant',
          victimDecisionTag: 'Pewny siebie · Oddaje telefon',
          fearDelta: 9,
          dialogue: `„Dobra, bierz ten ${phoneModel}, mam w nim lokalizator i tak Cię namierzą!”`,
          statusNote: `Zabrałeś ${phoneModel} kierowcy! Napisz szybko do bliskich albo sprzedaj aparat paserowi.`,
          cashGained: 0,
          takesVictimPhone: true,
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
        };
      }
      return {
        nextPhase: 'confronting',
        nextExpression: 'defiant',
        victimDecisionTag: 'Pewny siebie · Odmawia!',
        fearDelta: 4,
        dialogue: '„Telefonu Ci nie oddam, bez szans! Przyłóż mocniej albo spadaj!”',
        statusNote: 'Pewny siebie kierowca trzyma telefon w kieszeni — przyłóż broń mocniej!',
        cashGained: 0,
        takesVictimPhone: false,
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
    if ((isGun || scene.weaponPressed) && currentFear >= 50 && Math.random() < 0.55) {
      return {
        nextPhase: 'confronting',
        nextExpression: 'angry',
        victimDecisionTag: 'Wkurzony · Rzuca smartfon',
        fearDelta: 8,
        dialogue: `„Masz ten ${phoneModel} i dław się nim, gnoju! Ale zapamiętam Twoją twarz!”`,
        statusNote: `Wkurzony kierowca rzucił Ci ${phoneModel}! Możesz z niego wyłudzić pilny BLIK od bliskich.`,
        cashGained: 0,
        takesVictimPhone: true,
        driverExits: false,
        carSurrendered: false,
        driverFleesInCar: false,
        driverResists: false,
        playerEnergyLoss: 0,
        playerStressGain: 10,
        negotiationOffer: null,
        callsPoliceImmediately: false,
        revealPersonality: true,
        closeAfterDelaySec: null,
      };
    }
    return {
      nextPhase: 'driver_resisting',
      nextExpression: 'angry',
      victimDecisionTag: 'Wkurzony · Odepchnął Cię i ucieka!',
      fearDelta: 0,
      dialogue: '„Łapy precz od mojej kieszeni!” *szarpie drzwiami i daje po gazie*',
      statusNote: 'Wkurzony kierowca nie oddał telefonu, odepchnął Cię i odjechał!',
      cashGained: 0,
      takesVictimPhone: false,
      driverExits: false,
      carSurrendered: false,
      driverFleesInCar: true,
      driverResists: true,
      playerEnergyLoss: 11,
      playerStressGain: 13,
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
  acquiredDate: string,
  options?: { reportedToPolice?: boolean }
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
      stolenReportedToPolice: options?.reportedToPolice ?? true,
    },
    { provenanceOverride: 'stolen_hijacked_key', randomRoll: true }
  );
}

export interface RobberyPoliceReportDelayResult {
  isDelayed: boolean;
  delayMinutes: number;
  nearestBuildingMeters: number;
  terrainShort: string;
  reasonLabel: string;
}

/**
 * Computes how long it takes a driver thrown out of their car in a forest or field
 * far from buildings to reach civilization / phone signal and report the robbery-theft (112).
 */
export function computeRobberyPoliceReportDelay(params: {
  secluded: SecludedLocationInfo;
  phoneStolen: boolean;
  witnessCount: number;
}): RobberyPoliceReportDelayResult {
  const { secluded, phoneStolen, witnessCount } = params;
  const nearestBuildingMeters = Math.max(10, Math.round(secluded.nearestHouseDist / 4.2));
  const terrainShort = secluded.inForest
    ? 'las z dala od budynków'
    : secluded.farOutsideVillageHouses
      ? 'pole / wieś daleko od domów'
      : secluded.terrainKind === 'open_rural' && secluded.nearestHouseDist >= 320
        ? 'pole z dala od zabudowań'
        : 'teren zabudowany';

  const isFarFromBuildings =
    Boolean(secluded.isForestOrFieldFarFromBuildings) ||
    secluded.inForest ||
    secluded.farOutsideVillageHouses ||
    (secluded.terrainKind === 'open_rural' && secluded.nearestHouseDist >= 320);

  const hasImmediateBystanders =
    secluded.nearbyPedCount >= 2 || (!secluded.isLowTraffic && witnessCount >= 2);

  if (!isFarFromBuildings || hasImmediateBystanders) {
    return {
      isDelayed: false,
      delayMinutes: 0,
      nearestBuildingMeters,
      terrainShort,
      reasonLabel: hasImmediateBystanders
        ? 'Świadkowie w pobliżu dzwonią na 112 natychmiast'
        : 'Blisko budynków — zgłoszenie natychmiastowe',
    };
  }

  const distFactor = clampNum((secluded.nearestHouseDist - 260) / 35, 2, 48);
  const baseTerrainMin = secluded.inForest ? 22 : secluded.farOutsideVillageHouses ? 16 : 11;

  let delayMinutes = 0;
  if (phoneStolen) {
    let raw =
      baseTerrainMin +
      distFactor * 1.35 +
      24 +
      (secluded.isNight ? 14 : secluded.isDuskOrNight ? 6 : 0) +
      (secluded.isLowTraffic ? 10 : 0);
    if (witnessCount === 1) {
      raw *= 0.72;
    }
    delayMinutes = Math.round(clampNum(raw, 28, 140));
  } else {
    let raw =
      (secluded.inForest ? 10 : 6) +
      distFactor * 0.35 +
      (secluded.isNight ? 4 : 0) +
      (secluded.isLowTraffic ? 3 : 0);
    if (witnessCount === 1) {
      raw *= 0.7;
    }
    delayMinutes = Math.round(clampNum(raw, 6, 32));
  }

  const reasonLabel = `${terrainShort} (~${nearestBuildingMeters} m do budynków)${
    phoneStolen ? ' · bez telefonu (musi dojść pieszo)' : ' · słaby zasięg / ucieczka pieszo'
  }`;

  return {
    isDelayed: true,
    delayMinutes,
    nearestBuildingMeters,
    terrainShort,
    reasonLabel,
  };
}

function queuePendingCarjackingReport(
  state: SaveGame,
  input: Omit<PendingPoliceRobberyReport, 'id' | 'createdDate' | 'remainingMinutes'>
): { nextLegal: LegalState; pendingReport: PendingPoliceRobberyReport } {
  const cur = state.legal;
  const pendingReport: PendingPoliceRobberyReport = {
    ...input,
    id: makeUid('pend_rob'),
    createdDate: state.currentDate,
    remainingMinutes: Math.max(1, Math.round(input.totalDelayMinutes)),
  };
  const nextPending = [pendingReport, ...(cur.pendingPoliceRobberyReports || [])].slice(0, 12);
  const nextLegal: LegalState = {
    ...cur,
    pendingPoliceRobberyReports: nextPending,
  };
  return { nextLegal, pendingReport };
}

/**
 * Advances countdown timers for victims thrown out in forests/fields far from buildings.
 * When remainingMinutes hits 0, the victim reaches buildings/signal and files the 112 robbery-theft report.
 */
export function advancePendingCarjackingReports(
  state: SaveGame,
  elapsedMinutes: number
): {
  nextState: SaveGame;
  newlyReported: PendingPoliceRobberyReport[];
  highlight?: string;
} {
  const pending = state.legal?.pendingPoliceRobberyReports || [];
  if (pending.length === 0 || elapsedMinutes <= 0) {
    return { nextState: state, newlyReported: [] };
  }

  const stillPending: PendingPoliceRobberyReport[] = [];
  const dueReports: PendingPoliceRobberyReport[] = [];

  for (const rep of pending) {
    const nextRem = Math.max(0, rep.remainingMinutes - elapsedMinutes);
    if (nextRem > 0) {
      stillPending.push({ ...rep, remainingMinutes: nextRem });
    } else {
      dueReports.push({ ...rep, remainingMinutes: 0 });
    }
  }

  if (dueReports.length === 0) {
    return {
      nextState: {
        ...state,
        legal: {
          ...state.legal,
          pendingPoliceRobberyReports: stillPending,
        },
      },
      newlyReported: [],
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

  for (const rep of dueReports) {
    const carStillOwned = Boolean(
      rep.carId &&
        (workingState.ownedCars || []).some(
          (c) => c.id === rep.carId && !c.confiscatedByPolice
        )
    );

    const legalRes = escalateLegalForCarjacking(workingState, {
      crimeTitle: rep.crimeTitle,
      crimeDesc: rep.crimeDesc,
      estimatedFine: rep.estimatedFine,
      estimatedPrisonDays: rep.estimatedPrisonDays,
      wantedDelta: rep.wantedDelta,
      reportedImmediately: true,
      stolenPlate: carStillOwned ? rep.stolenPlate : undefined,
      wasDaylight: rep.wasDaylight,
      witnessesCount: rep.witnessesCount,
    });

    const nextOwnedCars = rep.carId
      ? (workingState.ownedCars || []).map((c) =>
          c.id === rep.carId ? { ...c, stolenReportedToPolice: true } : c
        )
      : workingState.ownedCars;

    const nextHistory = rep.robberyRecordId
      ? (workingState.driverRobberyHistory || []).map((rec) =>
          rec.id === rep.robberyRecordId
            ? {
                ...rec,
                reportedToPolice: true,
                wantedLevelAfter: legalRes.wantedLevelAfter,
              }
            : rec
        )
      : workingState.driverRobberyHistory;

    const newEvent: LifeEventItem = {
      id: makeUid('ev_pend_112'),
      date: workingState.currentDate,
      title: `🚨 112: Zgłoszono kradzież z rozbojem (${rep.vehicleLabel})`,
      description: `Kierowca ${rep.victimName}, którego wyrzuciłeś (${rep.terrainLabel}, ${rep.locationLabel}), po ~${rep.totalDelayMinutes} min dotarł do zabudowań / zasięgu i powiadomił policję o kradzieży z rozbojem!${
        rep.stolenPlate
          ? carStillOwned
            ? ` Tablice [${rep.stolenPlate}] trafiły do systemu ANPR.`
            : ` Pojazd [${rep.stolenPlate}] został wcześniej ukryty lub zbyty w Dziupli.`
          : ''
      }`,
      tone: 'negative',
    };

    workingState = {
      ...workingState,
      ownedCars: nextOwnedCars,
      legal: {
        ...legalRes.nextLegal,
        pendingPoliceRobberyReports: stillPending,
      },
      driverRobberyHistory: nextHistory,
      events: [newEvent, ...(workingState.events || [])].slice(0, 120),
    };

    highlight = `🚨 Po ~${rep.totalDelayMinutes} min kierowca ${rep.victimName} dotarł do zabudowań i zgłosił kradzież z rozbojem na 112 (${rep.vehicleLabel})!`;
  }

  return {
    nextState: workingState,
    newlyReported: dueReports,
    highlight,
  };
}

/**
 * Queues a delayed robbery report when the player throws a driver out in a forest/field
 * far from buildings via roadside confrontation and walks away without taking the car.
 */
export function queueStandaloneDelayedDriverRobberyReport(
  state: SaveGame,
  params: {
    driver: TrafficDriverProfile;
    weaponName: string;
    secluded: SecludedLocationInfo;
    phoneStolen: boolean;
    witnessesCount: number;
    locationLabel: string;
  }
): {
  nextState: SaveGame;
  delayMinutes: number;
  message: string;
} {
  const { driver, weaponName, secluded, phoneStolen, witnessesCount, locationLabel } = params;
  const delayInfo = computeRobberyPoliceReportDelay({
    secluded,
    phoneStolen,
    witnessCount: witnessesCount,
  });
  const delayMinutes = Math.max(6, delayInfo.delayMinutes);
  const robberyRecordId = makeUid('rob');

  const { nextLegal } = queuePendingCarjackingReport(state, {
    totalDelayMinutes: delayMinutes,
    crimeTitle: `Rozbój i wyrzucenie kierowcy z auta: ${driver.brand} ${driver.modelName} [${driver.plateNumber}]`,
    crimeDesc: `Wyrzucono kierowcę (${driver.name}) z pojazdu w terenie niezabudowanym (${secluded.terrainLabel} · ${locationLabel}) przy użyciu: ${weaponName}. Kierowca dotarł do zabudowań po ~${delayMinutes} min i zgłosił kradzież z rozbojem.`,
    estimatedFine: 6500,
    estimatedPrisonDays: 540,
    wantedDelta: 2,
    stolenPlate: undefined,
    robberyRecordId,
    wasDaylight: !secluded.isNight,
    witnessesCount,
    locationLabel,
    terrainLabel: secluded.terrainLabel,
    victimName: driver.name,
    vehicleLabel: `${driver.brand} ${driver.modelName}`,
    phoneStolen,
  });

  const record: DriverRobberyCrimeRecord = {
    id: robberyRecordId,
    date: state.currentDate,
    type: 'driver_ejected_secluded',
    victimName: driver.name,
    vehicleLabel: `${driver.brand} ${driver.modelName}`,
    plateNumber: driver.plateNumber,
    vehicleValue: driver.marketValue,
    cashStolen: 0,
    weaponUsed: weaponName,
    witnessesCount,
    reportedToPolice: false,
    wantedLevelAfter: state.legal?.wantedLevel || 0,
    locationLabel: `${secluded.terrainLabel} · ${locationLabel}`,
    reportDelayMinutes: delayMinutes,
  };

  const eventItem: LifeEventItem = {
    id: makeUid('ev_rob_delay'),
    date: state.currentDate,
    title: `Wyrzucono kierowcę z dala od budynków (${delayInfo.terrainShort})`,
    description: `Wyrzuciłeś kierowcę (${driver.name}) w terenie: ${secluded.terrainLabel} (~${delayInfo.nearestBuildingMeters} m do budynków). Czas powiadomienia policji o kradzieży z rozbojem: ~${delayMinutes} min.`,
    tone: 'warning',
  };

  const nextState: SaveGame = {
    ...state,
    criminalRecordCount: (state.criminalRecordCount || 0) + 1,
    legal: nextLegal,
    driverRobberyHistory: [record, ...(state.driverRobberyHistory || [])].slice(0, 60),
    events: [eventItem, ...(state.events || [])].slice(0, 120),
  };

  return {
    nextState,
    delayMinutes,
    message: `⏱️ Kierowca wyrzucony z dala od zabudowań (${delayInfo.terrainShort}) — zgłosi rozbój na policję za ok. ${delayMinutes} min!`,
  };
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
    secluded?: SecludedLocationInfo;
    phoneStolen?: boolean;
  }
): {
  nextState: SaveGame;
  stolenCar: OwnedCar;
  message: string;
  wantedLevelAfter: number;
  reportedToPolice: boolean;
  delayedReportMinutes: number;
} {
  const {
    driver,
    weaponName,
    witnessesCount,
    wasDaylight,
    locationLabel,
    parkX,
    parkY,
    parkAngle,
    stressDelta,
    secluded,
    phoneStolen,
  } = params;

  const delayInfo = secluded
    ? computeRobberyPoliceReportDelay({
        secluded,
        phoneStolen: Boolean(phoneStolen),
        witnessCount: witnessesCount,
      })
    : null;

  const isDelayed = Boolean(delayInfo?.isDelayed && delayInfo.delayMinutes > 0);
  const stolenCar = buildOwnedCarFromTrafficDriver(driver, state.currentDate, {
    reportedToPolice: !isDelayed,
  });

  const fine = clampNum(Math.round(8000 + driver.marketValue * 0.12), 8000, 65000);
  const prisonDays = clampNum(Math.round(730 + driver.marketValue / 180), 730, 2920);
  const wantedDelta = driver.marketValue >= 250000 ? 3 : 2;
  const robberyRecordId = makeUid('rob');

  let nextLegal: LegalState = state.legal;
  let wantedLevelAfter = state.legal?.wantedLevel || 0;

  if (isDelayed && delayInfo && secluded) {
    const queued = queuePendingCarjackingReport(state, {
      totalDelayMinutes: delayInfo.delayMinutes,
      crimeTitle: `Kradzież samochodu z rozbojem: ${driver.brand} ${driver.modelName} [${driver.plateNumber}]`,
      crimeDesc: `Przejęcie pojazdu ${driver.brand} ${driver.modelName} (nr rej. ${driver.plateNumber}, wartość ${driver.marketValue.toLocaleString('pl-PL')} zł) od kierowcy ${driver.name} wyrzuconego w terenie niezabudowanym (${secluded.terrainLabel} · ${locationLabel}) przy użyciu: ${weaponName}.`,
      estimatedFine: fine,
      estimatedPrisonDays: prisonDays,
      wantedDelta,
      stolenPlate: driver.plateNumber,
      carId: stolenCar.id,
      robberyRecordId,
      wasDaylight,
      witnessesCount,
      locationLabel,
      terrainLabel: secluded.terrainLabel,
      victimName: driver.name,
      vehicleLabel: `${driver.brand} ${driver.modelName}`,
      phoneStolen: Boolean(phoneStolen),
    });
    nextLegal = queued.nextLegal;
  } else {
    const escalated = escalateLegalForCarjacking(state, {
      crimeTitle: `Kradzież samochodu z rozbojem: ${driver.brand} ${driver.modelName} [${driver.plateNumber}]`,
      crimeDesc: `Przejęcie pojazdu ${driver.brand} ${driver.modelName} (nr rej. ${driver.plateNumber}, wartość ${driver.marketValue.toLocaleString('pl-PL')} zł) od kierowcy ${driver.name} przy użyciu: ${weaponName}.`,
      estimatedFine: fine,
      estimatedPrisonDays: prisonDays,
      wantedDelta,
      reportedImmediately: true,
      stolenPlate: driver.plateNumber,
      wasDaylight,
      witnessesCount,
    });
    nextLegal = escalated.nextLegal;
    wantedLevelAfter = escalated.wantedLevelAfter;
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
    method: 'carjacking',
  };

  const robberyRecord: DriverRobberyCrimeRecord = {
    id: robberyRecordId,
    date: state.currentDate,
    type: 'car_stolen',
    victimName: driver.name,
    vehicleLabel: `${driver.brand} ${driver.modelName}`,
    plateNumber: driver.plateNumber,
    vehicleValue: driver.marketValue,
    cashStolen: 0,
    weaponUsed: weaponName,
    witnessesCount,
    reportedToPolice: !isDelayed,
    wantedLevelAfter,
    locationLabel: secluded ? `${secluded.terrainLabel} · ${locationLabel}` : locationLabel,
    reportDelayMinutes: isDelayed && delayInfo ? delayInfo.delayMinutes : undefined,
  };

  const eventItem: LifeEventItem = {
    id: makeUid('ev_hijack'),
    date: state.currentDate,
    title: isDelayed
      ? `Przejęto auto z dala od zabudowań: ${driver.brand} ${driver.modelName} [${driver.plateNumber}]`
      : `Skradziony samochód: ${driver.brand} ${driver.modelName} [${driver.plateNumber}]`,
    description:
      isDelayed && delayInfo
        ? `Wyrzuciłeś kierowcę ${driver.name} i przejąłeś ${driver.brand} ${driver.modelName} [${driver.plateNumber}] (${delayInfo.reasonLabel}). Czas powiadomienia policji o kradzieży z rozbojem: ~${delayInfo.delayMinutes} min!`
        : `Przejąłeś ${driver.brand} ${driver.modelName} (rocznik ${driver.year}, wartość ${driver.marketValue.toLocaleString('pl-PL')} zł, nr rej. ${driver.plateNumber}) od kierowcy ${driver.name}. Tablice zostały zgłoszone do systemu ANPR Policji!`,
    tone: isDelayed ? 'warning' : 'negative',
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
    reportedToPolice: !isDelayed,
    delayedReportMinutes: isDelayed && delayInfo ? delayInfo.delayMinutes : 0,
    message:
      isDelayed && delayInfo
        ? `🚗 Przejąłeś ${driver.brand} ${driver.modelName} [${driver.plateNumber}] (${delayInfo.terrainShort})! ⏱️ Kierowca powiadomi policję o kradzieży z rozbojem za ok. ${delayInfo.delayMinutes} min — uciekaj do Dziupli!`
        : `🚗 Przejąłeś skradzione ${driver.brand} ${driver.modelName} [${driver.plateNumber}] (wartość ${driver.marketValue.toLocaleString('pl-PL')} zł)! 📡 Policja szuka tych tablic (${'★'.repeat(wantedLevelAfter)}).`,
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
  const bonusPct = (kosaBonus ? 5 : 0) + (car.stolenSearchHasDocs ? 2 : 0);

  const quickPct = Math.round(40 + r1 * 4 + bonusPct); // 40% - 44% (+5% Kosa, +2% dokumenty)
  const partsPct = Math.round(45 + r2 * 4 + bonusPct); // 45% - 49% (+5% Kosa, +2% dokumenty)
  const exportPct = Math.round(50 + r3 * 6 + bonusPct); // 50% - 56% (+5% Kosa, +2% dokumenty)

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
  category: 'secluded_forest' | 'secluded_village' | 'bank_atm' | 'city_address' | 'hideout';
  icon: string;
  pos: Vec2;
  subtitle: string;
  isBankBranch?: boolean;
  isAtm?: boolean;
}

export function getForcedRideDestinations(save: SaveGame): ForcedRideDestinationOption[] {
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

  const bankAtmSpots: ForcedRideDestinationOption[] = [
    {
      id: 'bank_mbank_branch',
      label: 'Oddział mBank & Bankomat 24/7 (Centrum)',
      shortLabel: 'Oddział mBank',
      category: 'bank_atm',
      icon: '🏦',
      pos: { x: MC_DX + 2785, y: MC_DY + 346 },
      subtitle: 'Placówka bankowa i bankomat · wypłata gotówki lub szybka pożyczka',
      isBankBranch: true,
      isAtm: true,
    },
    {
      id: 'bank_nbp_district',
      label: 'Dzielnica Bankowa / Okolice NBP',
      shortLabel: 'Placówka NBP',
      category: 'bank_atm',
      icon: '🏛️',
      pos: { x: MC_DX + 4445, y: MC_DY + 342 },
      subtitle: 'Oddział bankowy przy Alei Głównej · wysokie kwoty pożyczek i wypłat',
      isBankBranch: true,
      isAtm: true,
    },
    {
      id: 'atm_orlen_247',
      label: 'Bankomat 24/7 przy Stacji ORLEN',
      shortLabel: 'Bankomat ORLEN',
      category: 'bank_atm',
      icon: '🏧',
      pos: { x: MC_DX + 2197, y: MC_DY + 336 },
      subtitle: 'Całodobowy bankomat przy trasie · szybka wypłata gotówki z karty',
      isBankBranch: false,
      isAtm: true,
    },
    {
      id: 'atm_casino_royal',
      label: 'Bankomat Ekspresowy (Kasyno Royal / Bulwar)',
      shortLabel: 'Bankomat Royal',
      category: 'bank_atm',
      icon: '🏧',
      pos: { x: MC_DX + 2980, y: MC_DY + 666 },
      subtitle: 'Bankomat wysokich wypłat w strefie nocnej',
      isBankBranch: false,
      isAtm: true,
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

  return [...secludedSpots, ...bankAtmSpots, dziuplaSpot, ...citySpots];
}

export interface ActiveForcedRideState {
  carId: string;
  seatId: VehicleSeatId;
  driver: TrafficDriverProfile;
  weapon: PlayerRobberyWeaponInfo;
  phase: 'choosing_address' | 'driving' | 'arrived' | 'driver_ejected';
  destination: ForcedRideDestinationOption | null;
  drivingStyle: ForcedRideDrivingStyle;
  waypoints: Vec2[];
  driverDialogue: string;
  fearLevel: number;
  phoneStolen: boolean;
  stolenPhoneValuePln: number;
  stolenPhoneRecordId?: string | null;
  cashDemanded?: boolean;
  blikDemanded?: boolean;
  cashGained?: number;
  blikGained?: number;
  bankCashWithdrawn?: boolean;
  bankCashGained?: number;
  bankLoanTaken?: boolean;
  bankLoanGained?: number;
  distanceDrivenPx: number;
  ejectionSummary: {
    reportedToPolice: boolean;
    delayedReportMinutes?: number | null;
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

/**
 * Stealing an unattended idling car parked outside a shop ("Auto odpalone — ktoś wszedł do sklepu").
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
  message: string;
} {
  ensureTrafficCarVehicleIdentity(params.car);
  const driver = createDriverProfileForTrafficCar(params.car);
  const stolenCar = buildOwnedCarFromTrafficDriver(driver, state.currentDate);
  const hasBalaclava = Boolean(state.equippedGear?.balaclavaId);
  const witnesses = params.secluded.nearbyPedCount + Math.min(2, params.secluded.nearbyTrafficCount);

  // Night + low traffic strongly lowers immediate detection when driver is inside shop
  let reportProb = 0.56;
  if (params.secluded.isNight) reportProb -= 0.28;
  else if (params.secluded.isDuskOrNight) reportProb -= 0.14;
  if (params.secluded.isLowTraffic) reportProb -= 0.18;
  if (hasBalaclava) reportProb -= 0.12;
  reportProb += witnesses * 0.14;
  reportProb = clampNum(reportProb, 0.08, 0.92);

  const reported = Math.random() < reportProb;
  const locationLabel = params.buildingName || 'Parking pod sklepem';

  let nextLegal = state.legal;
  let wantedLevelAfter = state.legal?.wantedLevel || 0;

  const stolenRecordId = makeUid('stcar');
  const robberyRecordId = makeUid('rob');
  const eventId = makeUid('ev_idle_theft');
  const entryWantedDelta = driver.marketValue >= 220000 ? 2 : 1;

  if (reported) {
    const fine = clampNum(Math.round(5500 + driver.marketValue * 0.09), 5500, 48000);
    const prisonDays = clampNum(Math.round(365 + driver.marketValue / 260), 365, 1825);
    const legalRes = escalateLegalForCarjacking(state, {
      crimeTitle: `Kradzież odpalonego auta spod sklepu (${locationLabel}): ${driver.brand} ${driver.modelName} [${driver.plateNumber}]`,
      crimeDesc: `Pociągnięto za klamkę odpalonego auta stojącego pod ${locationLabel} i odjechano zanim kierowca wyszedł ze sklepu. Świadkowie lub właściciel zgłosili kradzież na 112.`,
      estimatedFine: fine,
      estimatedPrisonDays: prisonDays,
      wantedDelta: entryWantedDelta,
      reportedImmediately: true,
      stolenPlate: driver.plateNumber,
      wasDaylight: !params.secluded.isNight,
      witnessesCount: Math.max(1, witnesses),
    });
    nextLegal = legalRes.nextLegal;
    wantedLevelAfter = legalRes.wantedLevelAfter;
  }

  const prevLatestCaseNumber = state.legal?.pendingCourtCases?.[0]?.caseNumber;
  const newLatestCaseNumber = nextLegal?.pendingCourtCases?.[0]?.caseNumber;
  const entryCaseNumber =
    reported && newLatestCaseNumber && newLatestCaseNumber !== prevLatestCaseNumber
      ? newLatestCaseNumber
      : undefined;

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
    reportedOnEntry: reported,
    entryCaseNumber,
    entryWantedDelta: reported ? entryWantedDelta : 0,
  };

  const stolenCarWithOrigin: OwnedCar = {
    ...stolenCar,
    stolenReportedToPolice: reported,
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
    reportedToPolice: reported,
    wantedLevelAfter,
    locationLabel,
  };

  const eventItem: LifeEventItem = {
    id: eventId,
    date: state.currentDate,
    title: `Odjechano odpalonym autem spod ${locationLabel}: ${driver.brand} ${driver.modelName}`,
    description: reported
      ? `Pociągnąłeś za klamkę i odjechałeś odpalonym ${driver.brand} ${driver.modelName} [${driver.plateNumber}]. Właściciel wybiegł ze sklepu lub świadkowie zadzwonili na 112!`
      : `Pociągnąłeś za klamkę i cicho odjechałeś odpalonym ${driver.brand} ${driver.modelName} [${driver.plateNumber}] zanim właściciel wyszedł ze sklepu (${params.secluded.isNight ? 'noc · ' : ''}${params.secluded.isLowTraffic ? 'mały ruch' : 'brak szybkiego zgłoszenia'}).`,
    tone: reported ? 'negative' : 'warning',
  };

  const nextState: SaveGame = {
    ...state,
    ownedCars: [stolenCarWithOrigin, ...(state.ownedCars || [])],
    selectedCarId: stolenCarWithOrigin.id,
    parkedVehiclePos: { x: params.parkX, y: params.parkY, angle: params.parkAngle },
    stolenCarsCount: (state.stolenCarsCount || 0) + 1,
    criminalRecordCount: (state.criminalRecordCount || 0) + (reported ? 1 : 0),
    stress: clampNum((state.stress || 0) + (reported ? 10 : 5), 0, 100),
    recentCrimeInStolenOrLoot: true,
    legal: nextLegal ?? state.legal,
    stolenVehicleRecords: [stolenRecord, ...(state.stolenVehicleRecords || [])].slice(0, 60),
    driverRobberyHistory: [robberyRecord, ...(state.driverRobberyHistory || [])].slice(0, 60),
    events: [eventItem, ...(state.events || [])].slice(0, 120),
  };

  return {
    nextState,
    stolenCar: stolenCarWithOrigin,
    reportedToPolice: reported,
    wantedLevelAfter,
    message: reported
      ? `🔑 Odjechałeś odpalonym ${driver.brand} ${driver.modelName} [${driver.plateNumber}] spod ${locationLabel}! 🚨 Ktoś zauważył i zadzwonił na 112 (${'★'.repeat(wantedLevelAfter)}).`
      : `🔑 Cicho odjechałeś odpalonym ${driver.brand} ${driver.modelName} [${driver.plateNumber}] spod ${locationLabel} — nikt nie zdążył zgłosić na 112!`,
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
    const updatedLegal: LegalState = {
      ...curLegal,
      wantedByPolice: nextWantedLevel > 0,
      wantedLevel: nextWantedLevel,
      wantedPlates: nextWantedPlates,
      pendingCourtCases: nextPendingCases,
      caseRegistry: nextRegistry,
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
    existingStolenPhoneId?: string | null;
    locationLabel: string;
    parkX: number;
    parkY: number;
    parkAngle: number;
  }
): {
  nextState: SaveGame;
  stolenCar: OwnedCar;
  reportedToPolice: boolean;
  delayedReportMinutes: number;
  wantedLevelAfter: number;
  cleanEscapeChancePct: number;
  phoneValueGained: number;
  stolenPhoneRecord: StolenVictimPhoneRecord | null;
  message: string;
} {
  const {
    driver,
    weaponName,
    secluded,
    drivingStyle,
    stealPhoneNow,
    existingStolenPhoneId,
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

  const witnesses = secluded.nearbyPedCount + Math.min(2, secluded.nearbyTrafficCount);
  const delayInfo = computeRobberyPoliceReportDelay({
    secluded,
    phoneStolen: stealPhoneNow,
    witnessCount: witnesses,
  });

  const isDelayed = delayInfo.isDelayed && delayInfo.delayMinutes > 0;
  // If far from buildings (forest/field), report is queued with delayMinutes instead of instant 112.
  // In urban / near buildings, keep immediate stealth roll.
  const reported = isDelayed ? false : Math.random() >= stealth.cleanEscapeChance;
  const stolenCar = buildOwnedCarFromTrafficDriver(driver, state.currentDate, {
    reportedToPolice: reported,
  });
  const phoneValueGained = stealPhoneNow ? Math.max(450, driver.phoneValuePln || 850) : 0;

  let nextLegal = state.legal;
  let wantedLevelAfter = state.legal?.wantedLevel || 0;
  const robberyRecordId = makeUid('rob');
  const fine = clampNum(Math.round(9000 + driver.marketValue * 0.13), 9000, 70000);
  const prisonDays = clampNum(Math.round(730 + driver.marketValue / 170), 730, 2920);
  const wantedDelta = driver.marketValue >= 240000 ? 3 : 2;

  if (isDelayed) {
    const queued = queuePendingCarjackingReport(state, {
      totalDelayMinutes: delayInfo.delayMinutes,
      crimeTitle: `Kradzież z rozbojem (uprowadzenie kierowcy): ${driver.brand} ${driver.modelName} [${driver.plateNumber}]`,
      crimeDesc: `Wyrzucono kierowcę (${driver.name}) z pojazdu w terenie niezabudowanym (${secluded.terrainLabel} · ${locationLabel}) przy użyciu ${weaponName}${
        stealPhoneNow ? ' i zabrano mu telefon' : ''
      }. Po ~${delayInfo.delayMinutes} min pieszej ucieczki powiadomił policję o kradzieży z rozbojem.`,
      estimatedFine: fine,
      estimatedPrisonDays: prisonDays,
      wantedDelta,
      stolenPlate: driver.plateNumber,
      carId: stolenCar.id,
      robberyRecordId,
      wasDaylight: !secluded.isNight,
      witnessesCount: witnesses,
      locationLabel,
      terrainLabel: secluded.terrainLabel,
      victimName: driver.name,
      vehicleLabel: `${driver.brand} ${driver.modelName}`,
      phoneStolen: stealPhoneNow,
    });
    nextLegal = queued.nextLegal;
  } else if (reported) {
    const legalRes = escalateLegalForCarjacking(state, {
      crimeTitle: `Uprowadzenie kierowcy i zabór auta: ${driver.brand} ${driver.modelName} [${driver.plateNumber}]`,
      crimeDesc: `Sterroryzowano kierowcę (${driver.name}) bronią (${weaponName}) z fotela pasażera w rejonie ${locationLabel}${
        stealPhoneNow ? ' i zabrano mu telefon' : ''
      }. Zgłoszenie trafiło na 112.`,
      estimatedFine: fine,
      estimatedPrisonDays: prisonDays,
      wantedDelta,
      reportedImmediately: true,
      stolenPlate: driver.plateNumber,
      wasDaylight: !secluded.isNight,
      witnessesCount: witnesses,
    });
    nextLegal = legalRes.nextLegal;
    wantedLevelAfter = legalRes.wantedLevelAfter;
  }

  let updatedStolenPhones = state.stolenVictimPhones || [];
  let createdOrExistingPhone: StolenVictimPhoneRecord | null = null;
  if (stealPhoneNow) {
    const foundExisting = existingStolenPhoneId
      ? updatedStolenPhones.find((p) => p.id === existingStolenPhoneId) ?? null
      : null;
    if (foundExisting) {
      createdOrExistingPhone = foundExisting;
    } else {
      const reg = registerStolenVictimPhone(state, { driver });
      updatedStolenPhones = reg.nextState.stolenVictimPhones || updatedStolenPhones;
      createdOrExistingPhone = reg.phoneRecord;
    }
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
    id: robberyRecordId,
    date: state.currentDate,
    type: stealPhoneNow ? 'forced_ride_car_and_phone' : 'forced_ride_car',
    victimName: driver.name,
    vehicleLabel: `${driver.brand} ${driver.modelName}`,
    plateNumber: driver.plateNumber,
    vehicleValue: driver.marketValue,
    cashStolen: 0,
    weaponUsed: weaponName,
    witnessesCount: witnesses,
    reportedToPolice: reported,
    wantedLevelAfter,
    locationLabel: `${secluded.terrainLabel} · ${locationLabel}`,
    reportDelayMinutes: isDelayed ? delayInfo.delayMinutes : undefined,
  };

  const phoneName = driver.phoneModel || 'Smartfon kierowcy';
  const eventItem: LifeEventItem = {
    id: makeUid('ev_forced_ride'),
    date: state.currentDate,
    title: isDelayed
      ? `Wyrzucono kierowcę z dala od zabudowań (${delayInfo.terrainShort}) — zgłoszenie za ~${delayInfo.delayMinutes} min`
      : reported
        ? `Przymusowy kurs i zabór auta (${driver.brand} ${driver.modelName}) — Zgłoszono 112`
        : `Cicha akcja (${secluded.inForest ? 'Las' : secluded.farOutsideVillageHouses ? 'Pole / wieś poza domami' : 'Ustronie'}): ${driver.brand} ${driver.modelName}`,
    description: `Kazałeś kierowcy (${driver.name}) opuścić pojazd (${secluded.terrainLabel}${
      secluded.isNight ? ', noc' : ''
    }${secluded.isLowTraffic ? ', mały ruch' : ''}).${
      stealPhoneNow
        ? ` Zabrano telefon (${phoneName}, wart ok. ${phoneValueGained} zł — możesz napisać do bliskich lub sprzedać go później).`
        : ' Kierowca zachował telefon.'
    } ${
      isDelayed
        ? `Najbliższe budynki są ok. ${delayInfo.nearestBuildingMeters} m stąd — powiadomienie policji o kradzieży z rozbojem nastąpi za ok. ${delayInfo.delayMinutes} min!`
        : reported
          ? `Zgłoszenie na 112 poszło natychmiast (${'★'.repeat(wantedLevelAfter)}).`
          : `Brak szybkiego zgłoszenia na policję (${stealth.cleanEscapePct}% osłony)!`
    }`,
    tone: reported ? 'negative' : 'warning',
  };

  const nextState: SaveGame = {
    ...state,
    ownedCars: [stolenCar, ...(state.ownedCars || [])],
    selectedCarId: stolenCar.id,
    parkedVehiclePos: { x: parkX, y: parkY, angle: parkAngle },
    stolenCarsCount: (state.stolenCarsCount || 0) + 1,
    criminalRecordCount: (state.criminalRecordCount || 0) + 1,
    stress: clampNum((state.stress || 0) + (reported ? 14 : 7), 0, 100),
    recentCrimeInStolenOrLoot: true,
    legal: nextLegal ?? state.legal,
    stolenVictimPhones: updatedStolenPhones,
    stolenVehicleRecords: [stolenRecord, ...(state.stolenVehicleRecords || [])].slice(0, 60),
    driverRobberyHistory: [robberyRecord, ...(state.driverRobberyHistory || [])].slice(0, 60),
    events: [eventItem, ...(state.events || [])].slice(0, 120),
  };

  const phoneNote = stealPhoneNow
    ? ` 📱 Zabrano telefon (${phoneName}, wart ok. ${phoneValueGained.toLocaleString('pl-PL')} zł) — możesz napisać do bliskich o pilny BLIK lub sprzedać aparat!`
    : ' ⚠️ Kierowca został z telefonem!';

  const message = isDelayed
    ? `🌲 Kierowca wyrzucony z dala od budynków (${delayInfo.terrainShort}, ~${delayInfo.nearestBuildingMeters} m do zabudowań).${phoneNote} ⏱️ Powiadomienie policji o kradzieży z rozbojem za ok. ${delayInfo.delayMinutes} min — przesiądź się i uciekaj do Dziupli!`
    : reported
      ? `🚨 Kierowca wysiadł i poszło zgłoszenie na 112 (${'★'.repeat(wantedLevelAfter)})!${phoneNote} Przejmij kierownicę i uciekaj!`
      : `🌲 Kierowca wysiadł w ustronnym miejscu (${stealth.cleanEscapePct}% czystej ucieczki).${phoneNote} Brak szybkiego zgłoszenia na policję — przesiądź się za kierownicę!`;

  return {
    nextState,
    stolenCar,
    reportedToPolice: reported,
    delayedReportMinutes: isDelayed ? delayInfo.delayMinutes : 0,
    wantedLevelAfter,
    cleanEscapeChancePct: stealth.cleanEscapePct,
    phoneValueGained,
    stolenPhoneRecord: createdOrExistingPhone,
    message,
  };
}

// ============================================================================
// DRIVER CASH / BLIK REQUESTS & STOLEN VICTIM PHONE RELATIVES SCAM SYSTEM
// ============================================================================

function randomPhoneDigits(len: number): string {
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += Math.floor(Math.random() * 10).toString();
  }
  return out;
}

export function generateVictimRelativesForDriver(
  driverName: string,
  marketValue: number
): VictimRelativeContact[] {
  const parts = driverName.trim().split(/\s+/);
  const lastName = parts[1] || 'Kowalski';
  const maleLast = lastName.endsWith('a') ? `${lastName.slice(0, -1)}i` : lastName;
  const femaleLast = lastName.endsWith('i') ? `${lastName.slice(0, -1)}a` : lastName;
  const tierMult = marketValue >= 350000 ? 1.85 : marketValue >= 180000 ? 1.35 : 1.0;

  const momNames = ['Halina', 'Barbara', 'Krystyna', 'Beata', 'Grażyna', 'Danuta', 'Ewa'];
  const partnerPool = [
    { name: `Magda ${femaleLast}`, rel: 'Żona / Partnerka' },
    { name: `Karolina ${femaleLast}`, rel: 'Narzeczona' },
    { name: `Marcin ${maleLast}`, rel: 'Mąż / Partner' },
    { name: `Kasia ${femaleLast}`, rel: 'Żona' },
  ];
  const siblingPool = [
    { name: `Patryk ${maleLast}`, rel: 'Brat' },
    { name: `Łukasz ${maleLast}`, rel: 'Brat' },
    { name: `Ania ${femaleLast}`, rel: 'Siostra' },
    { name: `Wujek Mirek`, rel: 'Wujek' },
  ];

  const pickedMom = pickOne(momNames);
  const pickedPartner = pickOne(partnerPool);
  const pickedSibling = pickOne(siblingPool);

  return [
    {
      id: makeUid('rel'),
      name: `Mama (${pickedMom})`,
      relation: 'Mama',
      phoneHint: `+48 5${randomPhoneDigits(2)} ••• ${randomPhoneDigits(3)}`,
      maxAmount: Math.round((800 * tierMult) / 50) * 50,
      trustBias: 0.84,
      contacted: false,
      status: 'idle',
    },
    {
      id: makeUid('rel'),
      name: pickedPartner.name,
      relation: pickedPartner.rel,
      phoneHint: `+48 6${randomPhoneDigits(2)} ••• ${randomPhoneDigits(3)}`,
      maxAmount: Math.round((1300 * tierMult) / 50) * 50,
      trustBias: 0.72,
      contacted: false,
      status: 'idle',
    },
    {
      id: makeUid('rel'),
      name: pickedSibling.name,
      relation: pickedSibling.rel,
      phoneHint: `+48 7${randomPhoneDigits(2)} ••• ${randomPhoneDigits(3)}`,
      maxAmount: Math.round((550 * tierMult) / 50) * 50,
      trustBias: 0.58,
      contacted: false,
      status: 'idle',
    },
  ];
}

export function registerStolenVictimPhone(
  state: SaveGame,
  params: {
    driver: TrafficDriverProfile;
    announceEvent?: boolean;
  }
): {
  nextState: SaveGame;
  phoneRecord: StolenVictimPhoneRecord;
} {
  const { driver, announceEvent = true } = params;
  const phoneModel = driver.phoneModel || 'Smartfon kierowcy';
  const phoneValuePln = Math.max(450, driver.phoneValuePln || 850);
  const relatives =
    driver.relativesContacts && driver.relativesContacts.length > 0
      ? driver.relativesContacts
      : generateVictimRelativesForDriver(driver.name, driver.marketValue);

  const phoneRecord: StolenVictimPhoneRecord = {
    id: makeUid('vphone'),
    victimName: driver.name,
    phoneModel,
    phoneValuePln,
    stolenDate: state.currentDate,
    vehicleLabel: `${driver.brand} ${driver.modelName}`,
    plateNumber: driver.plateNumber,
    relatives,
    policeTraceTriggered: false,
    disposedStatus: 'active',
  };

  const eventItem: LifeEventItem = {
    id: makeUid('ev_vphone'),
    date: state.currentDate,
    title: `Zabrano telefon ofiary: ${phoneModel}`,
    description: `Masz przy sobie telefon kierowcy ${driver.name} (${phoneModel}, wart ok. ${phoneValuePln.toLocaleString('pl-PL')} zł). W kontaktach są bliscy ofiary.`,
    tone: 'warning',
  };

  const nextState: SaveGame = {
    ...state,
    stolenVictimPhones: [phoneRecord, ...(state.stolenVictimPhones || [])].slice(0, 30),
    events: announceEvent
      ? [eventItem, ...(state.events || [])].slice(0, 120)
      : state.events,
  };

  return { nextState, phoneRecord };
}

export function resolveDriverMoneyRequest(
  state: SaveGame,
  params: {
    mode: 'peaceful_ask' | 'forced_demand';
    method: 'cash' | 'blik';
    requestedAmount: number;
    driver: TrafficDriverProfile;
    locationLabel: string;
    weaponName?: string;
    fearLevel?: number;
    witnessesCount?: number;
    wasDaylight?: boolean;
    phoneStolen?: boolean;
  }
): {
  nextState: SaveGame;
  accepted: boolean;
  grantedAmount: number;
  shouldEjectPlayer: boolean;
  reportedToPolice: boolean;
  driverDialogue: string;
  message: string;
  error?: string;
} {
  const {
    mode,
    method,
    requestedAmount,
    driver,
    locationLabel,
    weaponName = 'Zastraszenie',
    fearLevel = 65,
    witnessesCount = 1,
    wasDaylight = true,
    phoneStolen = false,
  } = params;

  const cleanReq = Math.max(20, Math.min(5000, Math.round(requestedAmount)));

  if (method === 'blik' && phoneStolen) {
    return {
      nextState: state,
      accepted: false,
      grantedAmount: 0,
      shouldEjectPlayer: false,
      reportedToPolice: false,
      driverDialogue: '„Przecież zabrałeś mi telefon! Nie mam z czego puścić Ci BLIKa!”',
      message: 'Kierowca nie ma już swojego telefonu — nie zrobi przelewu BLIK!',
      error: 'Kierowca nie ma już swojego telefonu — przelew BLIK niemożliwy!',
    };
  }

  const p = driver.personality;
  const maxCashAvail = Math.max(40, driver.cashOnHand || 250);
  const maxBlikAvail = Math.max(250, driver.bankBlikLimit || 900);

  if (mode === 'peaceful_ask') {
    let baseAccept = 0.45;
    if (p === 'scared' || p === 'submissive') baseAccept = 0.72;
    else if (p === 'reasonable') baseAccept = 0.58;
    else if (p === 'nervous') baseAccept = 0.42;
    else if (p === 'brave') baseAccept = 0.2;
    else if (p === 'aggressive') baseAccept = 0.06;

    const amountPenalty =
      cleanReq <= 50
        ? 0.14
        : cleanReq <= 100
          ? 0.04
          : cleanReq <= 250
            ? -0.14
            : cleanReq <= 500
              ? -0.28
              : -0.45;
    const methodAdj = method === 'blik' ? -0.05 : 0.03;
    const chance = clampNum(baseAccept + amountPenalty + methodAdj, 0.03, 0.9);
    const accepted = Math.random() < chance;

    if (!accepted) {
      const ejectPlayer =
        p === 'aggressive' || (p === 'brave' && cleanReq >= 250) || (cleanReq >= 500 && Math.random() < 0.45);
      const dialogue = ejectPlayer
        ? `„Co Ty sobie myślisz, ${cleanReq} zł?! Wyłaź z mojego auta w tej chwili, zanim wezwę patrol!”`
        : p === 'reasonable'
          ? `„Przykro mi, ale nie rozdaję tak po prostu ${cleanReq} zł nieznajomym. Mogę Cię tylko podwieźć kawałek.”`
          : `„Słuchaj, sam ledwo wiążę koniec z końcem — nie wyślę Ci ${cleanReq} zł.”`;

      return {
        nextState: {
          ...state,
          stress: clampNum((state.stress || 0) + (ejectPlayer ? 4 : 2), 0, 100),
        },
        accepted: false,
        grantedAmount: 0,
        shouldEjectPlayer: ejectPlayer,
        reportedToPolice: false,
        driverDialogue: dialogue,
        message: ejectPlayer
          ? `🚪 Kierowca (${driver.name}) wściekł się na prośbę o ${cleanReq} zł i kazał Ci wysiąść z auta!`
          : `💬 Kierowca (${driver.name}) odmówił prośby o ${cleanReq} zł.`,
      };
    }

    const grantedAmount =
      method === 'cash'
        ? Math.min(cleanReq, maxCashAvail)
        : Math.min(cleanReq, maxBlikAvail);

    if (method === 'cash') {
      const ev: LifeEventItem = {
        id: makeUid('ev_ask_cash'),
        date: state.currentDate,
        title: `Wsparcie od kierowcy (gotówka): +${grantedAmount.toLocaleString('pl-PL')} zł`,
        description: `Zagadałeś kierowcę ${driver.name} w aucie ${driver.brand} ${driver.modelName} i poratował Cię gotówką (+${grantedAmount.toLocaleString('pl-PL')} zł).`,
        tone: 'positive',
        amount: grantedAmount,
      };
      return {
        nextState: {
          ...state,
          cashBalance: Math.round(((state.cashBalance || 0) + grantedAmount) * 100) / 100,
          happiness: clampNum((state.happiness ?? 70) + 3, 0, 100),
          events: [ev, ...(state.events || [])].slice(0, 120),
        },
        accepted: true,
        grantedAmount,
        shouldEjectPlayer: false,
        reportedToPolice: false,
        driverDialogue:
          grantedAmount < cleanReq
            ? `„Nie mam całych ${cleanReq} zł przy sobie, ale trzymaj ${grantedAmount} zł w gotówce — powinno pomóc.”`
            : `„Dobra, widzę że jesteś w potrzebie. Masz tu ${grantedAmount} zł w gotówce, powodzenia.”`,
        message: `💵 Kierowca (${driver.name}) dał Ci +${grantedAmount.toLocaleString('pl-PL')} zł w gotówce!`,
      };
    }

    // Peaceful BLIK transfer
    const nextBank = Math.round(((state.bankBalance || 0) + grantedAmount) * 100) / 100;
    const tx: BankTransaction = {
      id: makeUid('tx_drv_blik'),
      date: state.currentDate,
      title: `BLIK na telefon od kierowcy (${driver.brand})`,
      counterparty: driver.name,
      category: 'event',
      amount: grantedAmount,
      balanceAfter: nextBank,
    };
    const ev: LifeEventItem = {
      id: makeUid('ev_ask_blik'),
      date: state.currentDate,
      title: `Przelew BLIK od kierowcy: +${grantedAmount.toLocaleString('pl-PL')} zł`,
      description: `Poprosiłeś kierowcę ${driver.name} w aucie ${driver.brand} ${driver.modelName} o szybkiego BLIKa. Na konto mBank wpłynęło +${grantedAmount.toLocaleString('pl-PL')} zł.`,
      tone: 'positive',
      amount: grantedAmount,
    };
    return {
      nextState: {
        ...state,
        bankBalance: nextBank,
        balance: nextBank,
        happiness: clampNum((state.happiness ?? 70) + 3, 0, 100),
        transactions: [tx, ...(state.transactions || [])].slice(0, 160),
        events: [ev, ...(state.events || [])].slice(0, 120),
      },
      accepted: true,
      grantedAmount,
      shouldEjectPlayer: false,
      reportedToPolice: false,
      driverDialogue:
        grantedAmount < cleanReq
          ? `„Limit mam ustawiony niżej, ale puszczam Ci BLIKiem ${grantedAmount} zł na numer — już poszło.”`
          : `„Jasne, podaj numer. Już wysłałem Ci ${grantedAmount} zł BLIKiem na telefon!”`,
      message: `📲 Kierowca (${driver.name}) wysłał Ci +${grantedAmount.toLocaleString('pl-PL')} zł BLIKiem na konto mBank!`,
    };
  }

  // FORCED DEMAND (Armed passenger inside the vehicle)
  const fearBoost = clampNum(fearLevel / 100, 0.25, 1.0);
  let forcedCompliance = 0.88;
  if (p === 'brave') forcedCompliance = 0.54 + fearBoost * 0.3;
  else if (p === 'aggressive') forcedCompliance = 0.42 + fearBoost * 0.34;
  else if (p === 'nervous') forcedCompliance = 0.78 + fearBoost * 0.16;

  if (Math.random() > clampNum(forcedCompliance, 0.35, 0.97)) {
    return {
      nextState: {
        ...state,
        stress: clampNum((state.stress || 0) + 6, 0, 100),
      },
      accepted: false,
      grantedAmount: 0,
      shouldEjectPlayer: false,
      reportedToPolice: false,
      driverDialogue:
        method === 'blik'
          ? '„Nie pamiętam PINu ze stresu, ręce mi latają! Nie puszczę tego BLIKa!”'
          : '„Nie dam rady sięgnąć po portfel jak patrzysz na mnie z tym sprzętem!”',
      message: `⚠️ Kierowca (${driver.name}) spanikował i nie przekazał pieniędzy — spróbuj ponownie lub zmień żądanie.`,
    };
  }

  const grantedAmount =
    method === 'cash'
      ? Math.min(cleanReq, maxCashAvail)
      : Math.min(cleanReq, maxBlikAvail);

  const reportedImmediately =
    method === 'blik'
      ? Math.random() < 0.36 // BLIK leaves an electronic bank trail if victim later flags it
      : Math.random() < 0.14;

  const { nextLegal, wantedLevelAfter, reported } = escalateLegalForCarjacking(state, {
    crimeTitle:
      method === 'blik'
        ? `Wymuszenie przelewu BLIK w pojeździe (${driver.brand} ${driver.modelName})`
        : `Wymuszenie gotówki w pojeździe (${driver.brand} ${driver.modelName})`,
    crimeDesc: `Wymuszenie ${grantedAmount.toLocaleString('pl-PL')} zł (${method === 'blik' ? 'przelew BLIK' : 'gotówka'}) od kierowcy ${driver.name} przy użyciu: ${weaponName} (${locationLabel}).`,
    estimatedFine: clampNum(Math.round(4000 + grantedAmount * 2), 4000, 22000),
    estimatedPrisonDays: clampNum(Math.round(365 + grantedAmount * 0.3), 365, 1460),
    wantedDelta: method === 'blik' ? 2 : 1,
    reportedImmediately,
    wasDaylight,
    witnessesCount,
  });

  const robberyRecord: DriverRobberyCrimeRecord = {
    id: makeUid('rob'),
    date: state.currentDate,
    type: method === 'blik' ? 'forced_ride_blik' : 'forced_ride_cash',
    victimName: driver.name,
    vehicleLabel: `${driver.brand} ${driver.modelName}`,
    plateNumber: driver.plateNumber,
    vehicleValue: driver.marketValue,
    cashStolen: grantedAmount,
    weaponUsed: weaponName,
    witnessesCount,
    reportedToPolice: reported,
    wantedLevelAfter,
    locationLabel,
  };

  if (method === 'cash') {
    const ev: LifeEventItem = {
      id: makeUid('ev_f_cash'),
      date: state.currentDate,
      title: `Wymuszona gotówka w aucie: +${grantedAmount.toLocaleString('pl-PL')} zł`,
      description: `Zmusiłeś kierowcę ${driver.name} (${driver.brand} ${driver.modelName}) do oddania ${grantedAmount.toLocaleString('pl-PL')} zł w gotówce.`,
      tone: 'warning',
      amount: grantedAmount,
    };
    return {
      nextState: {
        ...state,
        cashBalance: Math.round(((state.cashBalance || 0) + grantedAmount) * 100) / 100,
        illegalEarningsTotal: Math.round(((state.illegalEarningsTotal || 0) + grantedAmount) * 100) / 100,
        stress: clampNum((state.stress || 0) + 5, 0, 100),
        criminalRecordCount: (state.criminalRecordCount || 0) + (reported ? 1 : 0),
        recentCrimeInStolenOrLoot: true,
        legal: nextLegal,
        driverRobberyHistory: [robberyRecord, ...(state.driverRobberyHistory || [])].slice(0, 60),
        events: [ev, ...(state.events || [])].slice(0, 120),
      },
      accepted: true,
      grantedAmount,
      shouldEjectPlayer: false,
      reportedToPolice: reported,
      driverDialogue: `„Masz cały mój portfel — ${grantedAmount} zł! Tylko odłóż ${weaponName.toLowerCase()}!”`,
      message: `💵 Wymuszono +${grantedAmount.toLocaleString('pl-PL')} zł w gotówce od kierowcy!${
        reported ? ` 🚨 Zgłoszono patrolom (${wantedLevelAfter}/5)!` : ''
      }`,
    };
  }

  // Forced BLIK
  const nextBank = Math.round(((state.bankBalance || 0) + grantedAmount) * 100) / 100;
  const tx: BankTransaction = {
    id: makeUid('tx_f_blik'),
    date: state.currentDate,
    title: `Przelew BLIK (zastraszenie kierowcy)`,
    counterparty: driver.name,
    category: 'event',
    amount: grantedAmount,
    balanceAfter: nextBank,
    flaggedSuspicious: true,
    suspicionReason: 'Nagły przelew BLIK z konta osoby trzeciej bez wcześniejszej historii kontaktów.',
  };
  const ev: LifeEventItem = {
    id: makeUid('ev_f_blik'),
    date: state.currentDate,
    title: `Wymuszony przelew BLIK: +${grantedAmount.toLocaleString('pl-PL')} zł`,
    description: `Zmusiłeś kierowcę ${driver.name} do wysłania +${grantedAmount.toLocaleString('pl-PL')} zł BLIKiem na Twoje konto mBank (ślad bankowy podnosi ryzyko AML/Policji).`,
    tone: 'warning',
    amount: grantedAmount,
  };

  return {
    nextState: {
      ...state,
      bankBalance: nextBank,
      balance: nextBank,
      illegalEarningsTotal: Math.round(((state.illegalEarningsTotal || 0) + grantedAmount) * 100) / 100,
      nbpAmlSuspicionLevel: clampNum((state.nbpAmlSuspicionLevel || 0) + 12, 0, 100),
      stress: clampNum((state.stress || 0) + 6, 0, 100),
      criminalRecordCount: (state.criminalRecordCount || 0) + (reported ? 1 : 0),
      recentCrimeInStolenOrLoot: true,
      legal: nextLegal,
      transactions: [tx, ...(state.transactions || [])].slice(0, 160),
      driverRobberyHistory: [robberyRecord, ...(state.driverRobberyHistory || [])].slice(0, 60),
      events: [ev, ...(state.events || [])].slice(0, 120),
    },
    accepted: true,
    grantedAmount,
    shouldEjectPlayer: false,
    reportedToPolice: reported,
    driverDialogue: `„Wpisałem kod, wysłałem Ci ${grantedAmount} zł BLIKiem! Zostaw mnie już!”`,
    message: `📲 Wymuszono przelew BLIK +${grantedAmount.toLocaleString('pl-PL')} zł na konto mBank!${
      reported ? ` 🚨 Ślad bankowy wywołał alert (${wantedLevelAfter}/5)!` : ' ⚠️ Uwaga: przelew zostawił ślad AML w banku.'
    }`,
  };
}

export interface UrgentPhonePretextOption {
  id: 'breakdown' | 'wallet_lost' | 'police_fine' | 'emergency';
  label: string;
  icon: string;
  buildMessage: (params: { victimFirstName: string; vehicleLabel: string; amount: number }) => string;
}

export const URGENT_PHONE_PRETEXTS: UrgentPhonePretextOption[] = [
  {
    id: 'breakdown',
    label: 'Awaria auta i laweta',
    icon: '🚗',
    buildMessage: ({ vehicleLabel, amount }) =>
      `Hej, zepsuło mi się auto (${vehicleLabel}) na trasie! Laweta chce ${amount} zł od ręki, a terminal nie przyjmuje mojej karty. Wyślesz mi proszę pilnie BLIKiem? Oddam wieczorem!`,
  },
  {
    id: 'wallet_lost',
    label: 'Zgubiony portfel',
    icon: '👛',
    buildMessage: ({ amount }) =>
      `Pilne!! Zgubiłem portfel z dokumentami i kartą, stoję daleko od domu. Potrzebuję na szybko ${amount} zł BLIKiem żeby zapłacić i wrócić, proszę przelej jak najszybciej!`,
  },
  {
    id: 'police_fine',
    label: 'Pilny mandat / kaucja',
    icon: '🚔',
    buildMessage: ({ amount }) =>
      `Słuchaj, zatrzymała mnie kontrola drogowa, muszę zapłacić od ręki ${amount} zł bo inaczej odholują mi samochód na parking policyjny. Proszę puść szybki przelew BLIK!`,
  },
  {
    id: 'emergency',
    label: 'Nagła sytuacja / leki',
    icon: '🏥',
    buildMessage: ({ amount }) =>
      `Hej, mam nagłą sytuację i potrzebuję pilnie ${amount} zł na już, bank zablokował mi aplikację. Przelej proszę BLIKiem na telefon, oddam jak tylko wrócę do domu!`,
  },
];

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
  receivedAmount: number;
  policeTraceTriggered: boolean;
  replyText: string;
  message: string;
  error?: string;
} {
  const phones = state.stolenVictimPhones || [];
  const phone = phones.find((p) => p.id === params.phoneId);
  if (!phone) {
    return {
      nextState: state,
      accepted: false,
      receivedAmount: 0,
      policeTraceTriggered: false,
      replyText: '',
      message: 'Nie znaleziono skradzionego telefonu.',
      error: 'Nie znaleziono skradzionego telefonu.',
    };
  }
  if (phone.disposedStatus !== 'active') {
    return {
      nextState: state,
      accepted: false,
      receivedAmount: 0,
      policeTraceTriggered: false,
      replyText: '',
      message: 'Ten telefon został już sprzedany lub wyrzucony.',
      error: 'Ten telefon nie jest już aktywny.',
    };
  }
  const relative = phone.relatives.find((r) => r.id === params.relativeId);
  if (!relative) {
    return {
      nextState: state,
      accepted: false,
      receivedAmount: 0,
      policeTraceTriggered: false,
      replyText: '',
      message: 'Nie znaleziono kontaktu.',
      error: 'Nie znaleziono wskazanego kontaktu.',
    };
  }
  if (relative.contacted) {
    return {
      nextState: state,
      accepted: false,
      receivedAmount: 0,
      policeTraceTriggered: false,
      replyText: relative.replyText || '',
      message: 'Do tej osoby wiadomość została już wysłana.',
      error: 'Już wysłano prośbę do tej osoby.',
    };
  }

  const cleanReq = Math.max(50, Math.min(4000, Math.round(params.requestedAmount)));
  const pretext =
    URGENT_PHONE_PRETEXTS.find((p) => p.id === params.pretextId) ?? URGENT_PHONE_PRETEXTS[0];
  const victimFirstName = phone.victimName.split(/\s+/)[0] || phone.victimName;
  const sentText =
    params.customMessage && params.customMessage.trim().length > 4
      ? params.customMessage.trim().slice(0, 260)
      : pretext.buildMessage({
          victimFirstName,
          vehicleLabel: phone.vehicleLabel,
          amount: cleanReq,
        });

  const ratio = cleanReq / Math.max(200, relative.maxAmount);
  const alreadyAcceptedCount = phone.relatives.filter((r) => r.status === 'accepted').length;
  // Slightly harder to scam a second/third relative because family talks
  const chainPenalty = alreadyAcceptedCount * 0.14;
  let acceptProb = relative.trustBias - chainPenalty;
  if (ratio > 1.0 && ratio <= 1.45) acceptProb -= 0.18;
  else if (ratio > 1.45) acceptProb -= 0.48;
  acceptProb = clampNum(acceptProb, 0.08, 0.92);

  const accepted = Math.random() < acceptProb;

  if (!accepted) {
    const traceRisk = clampNum(0.18 + (ratio > 1.3 ? 0.18 : 0) + alreadyAcceptedCount * 0.12, 0.15, 0.58);
    const triggeredTrace = Math.random() < traceRisk;
    const replyText = triggeredTrace
      ? `„Co Ty wypisujesz?! To nie brzmi jak ${victimFirstName}! Dzwonię na Twój stary numer i zgłaszam na policję!”`
      : `„Sory, nie mogę teraz przelać ${cleanReq} zł — zadzwoń do mnie normalnie i pogadajmy, bo to wygląda podejrzanie.”`;

    let nextLegal = state.legal;
    if (triggeredTrace) {
      const legalRes = escalateLegalForCarjacking(state, {
        crimeTitle: `Podejrzenie podszywania się pod ${phone.victimName} (skradziony telefon)`,
        crimeDesc: `${relative.name} nabrał podejrzeń po wiadomości z żądaniem ${cleanReq} zł z telefonu ${phone.phoneModel} i zawiadomił policję.`,
        estimatedFine: 5000,
        estimatedPrisonDays: 365,
        wantedDelta: 1,
        reportedImmediately: true,
        wasDaylight: true,
        witnessesCount: 1,
      });
      nextLegal = legalRes.nextLegal;
    }

    const updatedPhones = phones.map((p) =>
      p.id !== phone.id
        ? p
        : {
            ...p,
            policeTraceTriggered: p.policeTraceTriggered || triggeredTrace,
            relatives: p.relatives.map((r) =>
              r.id !== relative.id
                ? r
                : {
                    ...r,
                    contacted: true,
                    status: 'rejected' as const,
                    requestedAmount: cleanReq,
                    receivedAmount: 0,
                    pretextId: params.pretextId,
                    sentText,
                    replyText,
                  }
            ),
          }
    );

    const ev: LifeEventItem = {
      id: makeUid('ev_vphone_rej'),
      date: state.currentDate,
      title: `Odmowa od ${relative.name} (tel. ${phone.victimName})`,
      description: triggeredTrace
        ? `${relative.name} nie uwierzył w SMSa o ${cleanReq} zł i powiadomił policję!`
        : `${relative.name} odmówił wysłania ${cleanReq} zł BLIKiem.`,
      tone: triggeredTrace ? 'negative' : 'warning',
    };

    return {
      nextState: {
        ...state,
        stress: clampNum((state.stress || 0) + (triggeredTrace ? 10 : 3), 0, 100),
        legal: nextLegal,
        stolenVictimPhones: updatedPhones,
        events: [ev, ...(state.events || [])].slice(0, 120),
      },
      accepted: false,
      receivedAmount: 0,
      policeTraceTriggered: triggeredTrace,
      replyText,
      message: triggeredTrace
        ? `🚨 ${relative.name} przejrzał podstęp i zawiadomił policję! Lepiej pozbądź się tego telefonu!`
        : `❌ ${relative.name} odmówił przelewu. Spróbuj napisać do innego bliskiego lub sprzedaj telefon.`,
    };
  }

  // Accepted! Partial if requested exceeded relative.maxAmount
  const receivedAmount =
    cleanReq > relative.maxAmount
      ? Math.max(100, Math.round((relative.maxAmount * (0.8 + Math.random() * 0.2)) / 50) * 50)
      : cleanReq;

  const replyText =
    receivedAmount < cleanReq
      ? `„Jejku, nie miałem całych ${cleanReq} zł na koncie, ale puściłem Ci od razu BLIKiem ${receivedAmount} zł! Daj znać jak będziesz bezpieczny!”`
      : `„Boże, trzymaj się! Już puściłem Ci pilny przelew BLIK na ${receivedAmount} zł! Odezwij się potem!”`;

  const traceChance = clampNum(
    (receivedAmount >= 1200 ? 0.28 : 0.12) + alreadyAcceptedCount * 0.18,
    0.1,
    0.65
  );
  const triggeredTrace = Math.random() < traceChance;

  let nextLegal = state.legal;
  if (triggeredTrace) {
    const legalRes = escalateLegalForCarjacking(state, {
      crimeTitle: `Ślad BLIK ze skradzionego telefonu (${phone.victimName})`,
      crimeDesc: `Przelew ${receivedAmount.toLocaleString('pl-PL')} zł od ${relative.name} na konto gracza powiązano ze skradzionym smartfonem ${phone.phoneModel}.`,
      estimatedFine: clampNum(Math.round(4500 + receivedAmount * 1.5), 4500, 20000),
      estimatedPrisonDays: 540,
      wantedDelta: 1,
      reportedImmediately: true,
      wasDaylight: true,
      witnessesCount: 1,
    });
    nextLegal = legalRes.nextLegal;
  }

  const nextBank = Math.round(((state.bankBalance || 0) + receivedAmount) * 100) / 100;
  const tx: BankTransaction = {
    id: makeUid('tx_vphone_blik'),
    date: state.currentDate,
    title: `BLIK pilna pomoc (tel. ${victimFirstName})`,
    counterparty: `${relative.name} (${relative.relation})`,
    category: 'event',
    amount: receivedAmount,
    balanceAfter: nextBank,
    flaggedSuspicious: receivedAmount >= 900 || alreadyAcceptedCount >= 1,
    suspicionReason:
      receivedAmount >= 900 || alreadyAcceptedCount >= 1
        ? 'Przelew BLIK z niepowiązanego kręgu rodzinnego po incydencie ze skradzionym urządzeniem.'
        : undefined,
  };

  const updatedPhones = phones.map((p) =>
    p.id !== phone.id
      ? p
      : {
          ...p,
          policeTraceTriggered: p.policeTraceTriggered || triggeredTrace,
          relatives: p.relatives.map((r) =>
            r.id !== relative.id
              ? r
              : {
                  ...r,
                  contacted: true,
                  status: 'accepted' as const,
                  requestedAmount: cleanReq,
                  receivedAmount,
                  pretextId: params.pretextId,
                  sentText,
                  replyText,
                }
          ),
        }
  );

  const ev: LifeEventItem = {
    id: makeUid('ev_vphone_ok'),
    date: state.currentDate,
    title: `Wyłudzony przelew BLIK od bliskich ofiary: +${receivedAmount.toLocaleString('pl-PL')} zł`,
    description: `Z telefonu ${phone.victimName} napisałeś do ${relative.name} (${relative.relation}). Wpłynęło +${receivedAmount.toLocaleString('pl-PL')} zł na konto mBank.${
      triggeredTrace ? ' Uwaga: namierzanie SIM/BLIK podniosło zainteresowanie policji!' : ''
    }`,
    tone: 'warning',
    amount: receivedAmount,
  };

  return {
    nextState: {
      ...state,
      bankBalance: nextBank,
      balance: nextBank,
      illegalEarningsTotal: Math.round(((state.illegalEarningsTotal || 0) + receivedAmount) * 100) / 100,
      nbpAmlSuspicionLevel: clampNum((state.nbpAmlSuspicionLevel || 0) + (receivedAmount >= 1000 ? 14 : 7), 0, 100),
      stress: clampNum((state.stress || 0) + 6, 0, 100),
      recentCrimeInStolenOrLoot: true,
      legal: nextLegal,
      stolenVictimPhones: updatedPhones,
      transactions: [tx, ...(state.transactions || [])].slice(0, 160),
      events: [ev, ...(state.events || [])].slice(0, 120),
    },
    accepted: true,
    receivedAmount,
    policeTraceTriggered: triggeredTrace,
    replyText,
    message: `📲 ${relative.name} wysłał +${receivedAmount.toLocaleString('pl-PL')} zł BLIKiem na Twoje konto mBank!${
      triggeredTrace ? ' 🚨 Przelew wywołał ślad policyjny — rozważ wyrzucenie lub sprzedaż telefonu!' : ''
    }`,
  };
}

export function resolveStolenVictimPhoneDisposal(
  state: SaveGame,
  phoneId: string,
  action: 'sell' | 'discard'
): {
  nextState: SaveGame;
  cashGained: number;
  message: string;
  error?: string;
} {
  const phones = state.stolenVictimPhones || [];
  const phone = phones.find((p) => p.id === phoneId);
  if (!phone || phone.disposedStatus !== 'active') {
    return {
      nextState: state,
      cashGained: 0,
      message: 'Ten telefon nie jest już dostępny.',
      error: 'Telefon został już sprzedany lub wyrzucony.',
    };
  }

  const updatedPhones = phones.map((p) =>
    p.id === phoneId
      ? { ...p, disposedStatus: action === 'sell' ? ('sold' as const) : ('discarded' as const) }
      : p
  );

  if (action === 'sell') {
    const payout = Math.max(250, phone.phoneValuePln);
    const ev: LifeEventItem = {
      id: makeUid('ev_vphone_sell'),
      date: state.currentDate,
      title: `Sprzedano telefon ofiary (${phone.phoneModel}): +${payout.toLocaleString('pl-PL')} zł`,
      description: `Oddałeś skradziony smartfon ${phone.phoneModel} (po ${phone.victimName}) paserowi GSM za +${payout.toLocaleString('pl-PL')} zł gotówki.`,
      tone: 'positive',
      amount: payout,
    };
    return {
      nextState: {
        ...state,
        cashBalance: Math.round(((state.cashBalance || 0) + payout) * 100) / 100,
        illegalEarningsTotal: Math.round(((state.illegalEarningsTotal || 0) + payout) * 100) / 100,
        stolenVictimPhones: updatedPhones,
        events: [ev, ...(state.events || [])].slice(0, 120),
      },
      cashGained: payout,
      message: `💵 Sprzedano ${phone.phoneModel} paserowi GSM za +${payout.toLocaleString('pl-PL')} zł w gotówce!`,
    };
  }

  // Discard evidence
  const ev: LifeEventItem = {
    id: makeUid('ev_vphone_drop'),
    date: state.currentDate,
    title: `Wyrzucono telefon ofiary (${phone.phoneModel})`,
    description: `Pozbyłeś się skradzionego telefonu ${phone.phoneModel} (${phone.victimName}), przerywając namierzanie karty SIM.`,
    tone: 'neutral',
  };
  return {
    nextState: {
      ...state,
      stress: clampNum((state.stress || 0) - 4, 0, 100),
      stolenVictimPhones: updatedPhones,
      events: [ev, ...(state.events || [])].slice(0, 120),
    },
    cashGained: 0,
    message: `🗑️ Wyrzuciłeś ${phone.phoneModel} do studzienki — karta SIM nie nadaje już sygnału.`,
  };
}

// ============================================================================
// FORCED RIDE BANK / ATM EXTORTION (CASH WITHDRAWAL & FORCED LOAN)
// ============================================================================

export function findNearbyForcedRideBankSpot(
  pos: Vec2,
  destinations: ForcedRideDestinationOption[],
  maxDistPx = 360
): ForcedRideDestinationOption | null {
  const bankSpots = destinations.filter((d) => d.category === 'bank_atm');
  let best: ForcedRideDestinationOption | null = null;
  let bestDist = Infinity;
  for (const spot of bankSpots) {
    const d = Math.hypot(spot.pos.x - pos.x, spot.pos.y - pos.y);
    if (d <= maxDistPx && d < bestDist) {
      best = spot;
      bestDist = d;
    }
  }
  return best;
}

export function resolveForcedRideBankCoercion(
  state: SaveGame,
  params: {
    action: 'withdraw_cash' | 'take_loan';
    driver: TrafficDriverProfile;
    weaponName: string;
    fearLevel: number;
    bankSpot: ForcedRideDestinationOption | null;
    isNight: boolean;
    witnessesCount: number;
    phoneStolen: boolean;
    locationLabel: string;
  }
): {
  nextState: SaveGame;
  accepted: boolean;
  driverFledAtBank: boolean;
  cashGained: number;
  reportedToPolice: boolean;
  wantedLevelAfter: number;
  driverDialogue: string;
  message: string;
  error?: string;
} {
  const {
    action,
    driver,
    weaponName,
    fearLevel,
    bankSpot,
    isNight,
    witnessesCount,
    phoneStolen,
    locationLabel,
  } = params;

  if (!bankSpot) {
    return {
      nextState: state,
      accepted: false,
      driverFledAtBank: false,
      cashGained: 0,
      reportedToPolice: false,
      wantedLevelAfter: state.legal?.wantedLevel || 0,
      driverDialogue: '„Musimy najpierw podjechać pod bank albo bankomat!”',
      message: 'Każ kierowcy podjechać pod oddział banku lub bankomat, zanim wymusisz wypłatę lub pożyczkę.',
      error: 'Najpierw podjedź pod bank lub bankomat.',
    };
  }

  if (action === 'take_loan' && !bankSpot.isBankBranch && phoneStolen) {
    return {
      nextState: state,
      accepted: false,
      driverFledAtBank: false,
      cashGained: 0,
      reportedToPolice: false,
      wantedLevelAfter: state.legal?.wantedLevel || 0,
      driverDialogue: '„Przy samym bankomacie bez mojego telefonu nie wezmę pożyczki! Jedźmy pod oddział banku!”',
      message: 'Zabrałeś kierowcy telefon — aby wziąć pożyczkę w kasie, każ mu jechać pod Oddział mBank lub NBP.',
      error: 'Bez telefonu kierowcy pożyczka wymaga oddziału banku (mBank / NBP).',
    };
  }

  const hasBalaclava = Boolean(state.equippedGear?.balaclavaId);
  const p = driver.personality;
  const fearBoost = clampNum(fearLevel / 100, 0.2, 1.0);

  // Small risk at a bank/ATM that a brave/aggressive driver alerts security or runs away
  let panicAlertChance = 0.04;
  if (p === 'aggressive') panicAlertChance = 0.24 - fearBoost * 0.1;
  else if (p === 'brave') panicAlertChance = 0.18 - fearBoost * 0.08;
  else if (p === 'nervous') panicAlertChance = 0.09;
  if (bankSpot.isBankBranch && !isNight) panicAlertChance += 0.06;
  if (action === 'take_loan') panicAlertChance += 0.04;
  if (hasBalaclava) panicAlertChance -= 0.04;
  panicAlertChance = clampNum(panicAlertChance, 0.02, 0.34);

  if (Math.random() < panicAlertChance) {
    const { nextLegal, wantedLevelAfter } = escalateLegalForCarjacking(state, {
      crimeTitle: `Próba wymuszenia ${action === 'take_loan' ? 'pożyczki bankowej' : 'wypłaty z bankomatu'} (${bankSpot.shortLabel})`,
      crimeDesc: `Zastraszony kierowca (${driver.name}) podjechał pod ${bankSpot.shortLabel}, ale podniósł alarm przed kamerami i ochroną!`,
      estimatedFine: 8500,
      estimatedPrisonDays: 730,
      wantedDelta: 2,
      reportedImmediately: true,
      wasDaylight: !isNight,
      witnessesCount: Math.max(2, witnessesCount),
    });

    const robberyRecord: DriverRobberyCrimeRecord = {
      id: makeUid('rob'),
      date: state.currentDate,
      type: action === 'take_loan' ? 'forced_bank_loan_failed' : 'forced_atm_cash_failed',
      victimName: driver.name,
      vehicleLabel: `${driver.brand} ${driver.modelName}`,
      plateNumber: driver.plateNumber,
      vehicleValue: driver.marketValue,
      cashStolen: 0,
      weaponUsed: weaponName,
      witnessesCount: Math.max(2, witnessesCount),
      reportedToPolice: true,
      wantedLevelAfter,
      locationLabel: `${bankSpot.shortLabel} · ${locationLabel}`,
    };

    const ev: LifeEventItem = {
      id: makeUid('ev_bank_alarm'),
      date: state.currentDate,
      title: `🚨 Alarm pod bankiem (${bankSpot.shortLabel})!`,
      description: `Kierowca ${driver.name} wykorzystał zamieszanie pod ${bankSpot.shortLabel}, wezwał ochronę i uciekł do środka! Kamery nagrały zdarzenie.`,
      tone: 'negative',
    };

    return {
      nextState: {
        ...state,
        stress: clampNum((state.stress || 0) + 14, 0, 100),
        criminalRecordCount: (state.criminalRecordCount || 0) + 1,
        legal: nextLegal,
        driverRobberyHistory: [robberyRecord, ...(state.driverRobberyHistory || [])].slice(0, 60),
        events: [ev, ...(state.events || [])].slice(0, 120),
      },
      accepted: false,
      driverFledAtBank: true,
      cashGained: 0,
      reportedToPolice: true,
      wantedLevelAfter,
      driverDialogue: '„Ochrona! Pomocy, ten człowiek ma broń!!” *kierowca wybiega wprost do budynku*',
      message: `🚨 Kierowca (${driver.name}) podniósł alarm pod ${bankSpot.shortLabel} i uciekł do środka! Policja jedzie (${'★'.repeat(wantedLevelAfter)})!`,
    };
  }

  const tierMult = driver.marketValue >= 380000 ? 1.9 : driver.marketValue >= 200000 ? 1.4 : 1.0;
  const rawBalance = driver.bankAccountBalancePln ?? Math.round((2400 + Math.random() * 4800) * tierMult);
  const rawAtmLimit = driver.atmDailyCashLimitPln ?? Math.round((1600 + Math.random() * 2400) * Math.min(1.5, tierMult));
  const rawLoanLimit = driver.bankLoanLimitPln ?? Math.round((5000 + Math.random() * 11000) * tierMult);

  let cashGained = 0;
  if (action === 'withdraw_cash') {
    const maxPossible = Math.max(600, Math.min(rawBalance, rawAtmLimit));
    const pct = 0.72 + Math.random() * 0.28;
    cashGained = Math.max(500, Math.round((maxPossible * pct) / 50) * 50);
  } else {
    const branchMult = bankSpot.isBankBranch ? 1.15 : 0.65;
    const pct = 0.68 + Math.random() * 0.32;
    cashGained = Math.max(2500, Math.round((rawLoanLimit * branchMult * pct) / 100) * 100);
  }

  // ATM/Bank CCTV and loan paperwork carry risk of triggering an alert
  const reportProb = clampNum(
    (action === 'take_loan' ? 0.56 : 0.34) +
      (isNight ? -0.14 : 0.14) +
      (hasBalaclava ? -0.14 : 0.1) +
      (bankSpot.isBankBranch ? 0.08 : -0.04),
    0.15,
    0.88
  );
  const reportedImmediately = Math.random() < reportProb;

  const { nextLegal, wantedLevelAfter, reported } = escalateLegalForCarjacking(state, {
    crimeTitle:
      action === 'take_loan'
        ? `Wymuszenie pożyczki bankowej (${bankSpot.shortLabel})`
        : `Wymuszenie wypłaty gotówki z bankomatu (${bankSpot.shortLabel})`,
    crimeDesc:
      action === 'take_loan'
        ? `Zmuszono kierowcę (${driver.name}) pod groźbą (${weaponName}) do zaciągnięcia pożyczki i wypłaty ${cashGained.toLocaleString('pl-PL')} zł w gotówce (${bankSpot.label}).`
        : `Zmuszono kierowcę (${driver.name}) pod groźbą (${weaponName}) do wypłaty ${cashGained.toLocaleString('pl-PL')} zł z bankomatu (${bankSpot.label}).`,
    estimatedFine: clampNum(Math.round(5000 + cashGained * 1.4), 5000, 45000),
    estimatedPrisonDays: clampNum(Math.round(540 + cashGained * 0.08), 540, 2190),
    wantedDelta: action === 'take_loan' ? 2 : 1,
    reportedImmediately,
    wasDaylight: !isNight,
    witnessesCount: Math.max(1, witnessesCount),
  });

  const robberyRecord: DriverRobberyCrimeRecord = {
    id: makeUid('rob'),
    date: state.currentDate,
    type: action === 'take_loan' ? 'forced_bank_loan' : 'forced_atm_cash',
    victimName: driver.name,
    vehicleLabel: `${driver.brand} ${driver.modelName}`,
    plateNumber: driver.plateNumber,
    vehicleValue: driver.marketValue,
    cashStolen: cashGained,
    weaponUsed: weaponName,
    witnessesCount: Math.max(1, witnessesCount),
    reportedToPolice: reported,
    wantedLevelAfter,
    locationLabel: `${bankSpot.shortLabel} · ${locationLabel}`,
  };

  const ev: LifeEventItem = {
    id: makeUid(action === 'take_loan' ? 'ev_bank_loan' : 'ev_atm_cash'),
    date: state.currentDate,
    title:
      action === 'take_loan'
        ? `Wymuszona pożyczka pod bankiem: +${cashGained.toLocaleString('pl-PL')} zł`
        : `Wymuszona wypłata z bankomatu: +${cashGained.toLocaleString('pl-PL')} zł`,
    description:
      action === 'take_loan'
        ? `Pod ${bankSpot.shortLabel} zmusiłeś ${driver.name} do wzięcia szybkiej pożyczki i oddania +${cashGained.toLocaleString('pl-PL')} zł w gotówce.${
            reported ? ' Monitoring / system bankowy uruchomił alert policyjny!' : ''
          }`
        : `Pod ${bankSpot.shortLabel} zmusiłeś ${driver.name} do wypłaty +${cashGained.toLocaleString('pl-PL')} zł gotówki z bankomatu.${
            reported ? ' Kamery bankomatu zgłosiły zdarzenie na policję!' : ''
          }`,
    tone: 'warning',
    amount: cashGained,
  };

  const driverDialogue =
    action === 'take_loan'
      ? bankSpot.isBankBranch
        ? `„Wziąłem ekspresowy kredyt gotówkowy w okienku... Masz całe ${cashGained.toLocaleString('pl-PL')} zł w kopercie! Odjedźmy stąd zanim sprawdzą kamery!”`
        : `„Zatwierdziłem pożyczkę w aplikacji i wypłaciłem w bankomacie ${cashGained.toLocaleString('pl-PL')} zł! Bierz wszystko i ruszajmy!”`
      : `„Wypłaciłem z bankomatu wszystko do limitu karty — ${cashGained.toLocaleString('pl-PL')} zł w banknotach! Proszę, odjedźmy już spod kamer!”`;

  return {
    nextState: {
      ...state,
      cashBalance: Math.round(((state.cashBalance || 0) + cashGained) * 100) / 100,
      illegalEarningsTotal: Math.round(((state.illegalEarningsTotal || 0) + cashGained) * 100) / 100,
      stress: clampNum((state.stress || 0) + (action === 'take_loan' ? 10 : 7), 0, 100),
      criminalRecordCount: (state.criminalRecordCount || 0) + 1,
      recentCrimeInStolenOrLoot: true,
      legal: nextLegal,
      driverRobberyHistory: [robberyRecord, ...(state.driverRobberyHistory || [])].slice(0, 60),
      events: [ev, ...(state.events || [])].slice(0, 120),
    },
    accepted: true,
    driverFledAtBank: false,
    cashGained,
    reportedToPolice: reported,
    wantedLevelAfter,
    driverDialogue,
    message:
      action === 'take_loan'
        ? `🏦 Wymuszono pożyczkę i wypłatę +${cashGained.toLocaleString('pl-PL')} zł w gotówce pod ${bankSpot.shortLabel}!${
            reported ? ` 🚨 Alert bankowy / CCTV (${wantedLevelAfter}/5)!` : ' ⚠️ Jedź szybko w ustronne miejsce lub do Dziupli!'
          }`
        : `🏧 Kierowca wypłacił z bankomatu +${cashGained.toLocaleString('pl-PL')} zł i oddał Ci gotówkę!${
            reported ? ` 🚨 Kamery bankomatu wezwały patrol (${wantedLevelAfter}/5)!` : ''
          }`,
  };
}

// ============================================================================
// STOLEN VEHICLE INTERIOR & TRUNK SEARCH (WHILE DRIVING A STOLEN CAR)
// ============================================================================

export interface StolenCarSearchResult {
  nextState: SaveGame;
  carLabel: string;
  plateNumber: string;
  cashFound: number;
  valuablesCashFound: number;
  valuablesLabel: string | null;
  totalCashGained: number;
  itemsAdded: Array<{ itemId: string; name: string; icon: string; quantity: number }>;
  itemsSkippedFullBackpack: number;
  foundDocuments: boolean;
  foundGpsTracker: boolean;
  compartments: {
    glovebox: string;
    cabin: string;
    trunk: string;
  };
  summaryMessage: string;
  error?: string;
}

export function resolveStolenCarSearch(
  state: SaveGame,
  carId: string
): StolenCarSearchResult {
  const car = (state.ownedCars || []).find((c) => c.id === carId);
  if (!car) {
    return {
      nextState: state,
      carLabel: '',
      plateNumber: '',
      cashFound: 0,
      valuablesCashFound: 0,
      valuablesLabel: null,
      totalCashGained: 0,
      itemsAdded: [],
      itemsSkippedFullBackpack: 0,
      foundDocuments: false,
      foundGpsTracker: false,
      compartments: { glovebox: '', cabin: '', trunk: '' },
      summaryMessage: 'Nie znaleziono pojazdu.',
      error: 'Nie znaleziono prowadzonego pojazdu.',
    };
  }
  if (!car.isStolenUnregistered) {
    return {
      nextState: state,
      carLabel: `${car.config.brand} ${car.config.modelName}`,
      plateNumber: car.plateNumber,
      cashFound: 0,
      valuablesCashFound: 0,
      valuablesLabel: null,
      totalCashGained: 0,
      itemsAdded: [],
      itemsSkippedFullBackpack: 0,
      foundDocuments: false,
      foundGpsTracker: false,
      compartments: { glovebox: '', cabin: '', trunk: '' },
      summaryMessage: 'Ten pojazd należy do Ciebie.',
      error: 'Przeszukiwanie łupu dotyczy skradzionych pojazdów.',
    };
  }
  if (car.stolenCarSearched) {
    return {
      nextState: state,
      carLabel: `${car.config.brand} ${car.config.modelName}`,
      plateNumber: car.plateNumber,
      cashFound: car.stolenSearchCashFound || 0,
      valuablesCashFound: 0,
      valuablesLabel: null,
      totalCashGained: car.stolenSearchCashFound || 0,
      itemsAdded: [],
      itemsSkippedFullBackpack: 0,
      foundDocuments: Boolean(car.stolenSearchHasDocs),
      foundGpsTracker: false,
      compartments: {
        glovebox: car.stolenSearchSummary || 'Schowek został już sprawdzony.',
        cabin: 'Kabina i kieszenie drzwi sprawdzone wcześniej.',
        trunk: 'Bagażnik pusty — wszystko zostało już zabrane.',
      },
      summaryMessage: car.stolenSearchSummary || 'Ten skradziony pojazd został już dokładnie przeszukany.',
      error: 'Ten skradziony pojazd został już przeszukany.',
    };
  }

  const carLabel = `${car.config.brand} ${car.config.modelName}`;
  const val = Math.max(25000, car.currentValue || 90000);
  const tierMult = val >= 350000 ? 2.2 : val >= 180000 ? 1.45 : 1.0;

  // 1. Glovebox & center console: cash envelope + optional registration docs + optional GPS tracker warning
  const existingStash = Math.max(0, Math.round((car.stashedCash || 0) * 100) / 100);
  const gloveCashRoll =
    Math.random() < 0.85
      ? Math.round(((90 + Math.random() * 680) * tierMult) / 10) * 10
      : 0;
  const cashFound = Math.round((gloveCashRoll + existingStash) * 100) / 100;
  const foundDocuments = Math.random() < 0.58;
  const foundGpsTracker = Math.random() < 0.18;

  const gloveParts: string[] = [];
  if (cashFound > 0) {
    gloveParts.push(`koperta / drobne z podłokietnika (+${cashFound.toLocaleString('pl-PL')} zł)`);
  }
  if (foundDocuments) {
    gloveParts.push('dowód rejestracyjny i karta pojazdu (+2% wartości w Dziupli)');
  }
  if (foundGpsTracker) {
    gloveParts.push('⚠️ ukryty nadajnik GPS pod deską (jedź prosto do Dziupli!)');
  }
  const gloveboxText =
    gloveParts.length > 0
      ? `Znaleziono: ${gloveParts.join(', ')}.`
      : 'Schowek pusty — tylko instrukcja obsługi i kwity z myjni.';

  // 2. Cabin / under seats: useful backpack items
  const candidatePool: Array<{ id: string; weight: number }> = [
    { id: 'energol', weight: 20 },
    { id: 'coffee', weight: 16 },
    { id: 'water_still', weight: 18 },
    { id: 'cigarettes_classic', weight: 14 },
    { id: 'hotdog', weight: 10 },
    { id: 'gloves_work', weight: 10 },
    { id: 'gloves_leather', weight: 7 },
    { id: 'balaclava_neck_gaiter', weight: 6 },
    { id: 'knife_swiss', weight: 7 },
    { id: 'knife_folder_edc', weight: 4 },
  ];

  const pickedItemIds: string[] = [];
  const itemRollCount = Math.random() < 0.35 ? 2 : Math.random() < 0.78 ? 1 : 0;
  for (let i = 0; i < itemRollCount; i++) {
    const totalW = candidatePool.reduce((s, c) => s + c.weight, 0);
    let r = Math.random() * totalW;
    for (const cand of candidatePool) {
      r -= cand.weight;
      if (r <= 0) {
        pickedItemIds.push(cand.id);
        break;
      }
    }
  }

  const curBackpack: BackpackItemStack[] = (state.backpack || []).map((s) => ({ ...s }));
  let currentCap = curBackpack.reduce((sum, s) => sum + (s.quantity || 0), 0);
  const itemsAdded: Array<{ itemId: string; name: string; icon: string; quantity: number }> = [];
  let itemsSkippedFullBackpack = 0;

  for (const itemId of pickedItemIds) {
    const spec = getZabkaItemById(itemId);
    if (!spec) continue;
    if (currentCap + 1 > MAX_BACKPACK_CAPACITY) {
      itemsSkippedFullBackpack += 1;
      continue;
    }
    const existing = curBackpack.find((s) => s.itemId === itemId);
    if (existing) {
      existing.quantity += 1;
    } else {
      curBackpack.push({ itemId, quantity: 1 });
    }
    currentCap += 1;
    const addedRow = itemsAdded.find((a) => a.itemId === itemId);
    if (addedRow) {
      addedRow.quantity += 1;
    } else {
      itemsAdded.push({
        itemId,
        name: spec.name,
        icon: spec.icon || '📦',
        quantity: 1,
      });
    }
  }

  const cabinText =
    itemsAdded.length > 0
      ? `Zabrano do Plecaka: ${itemsAdded.map((it) => `${it.icon} ${it.name} ×${it.quantity}`).join(', ')}${
          itemsSkippedFullBackpack > 0 ? ` (${itemsSkippedFullBackpack} szt. nie zmieściło się w plecaku)` : ''
        }.`
      : itemsSkippedFullBackpack > 0
        ? 'Pod fotelami leżały drobiazgi, ale Twój plecak jest pełny!'
        : 'Pod fotelami i w kieszeniach drzwi tylko paragony i ładowarka.';

  // 3. Trunk: valuables / sports bag / electronics
  let valuablesCashFound = 0;
  let valuablesLabel: string | null = null;
  if (Math.random() < 0.62) {
    const trunkFinds = [
      { label: 'Torba sportowa z gotówką w kieszeni', min: 220, max: 1150 },
      { label: 'Markowy zegarek / okulary i elektronika w etui', min: 260, max: 980 },
      { label: 'Walizka narzędziowa / sprzęt audio do spieniężenia', min: 180, max: 760 },
      { label: 'Kasetka / koperta z gotówką pod matą bagażnika', min: 350, max: 1650 },
    ];
    const pickedTrunk = pickOne(trunkFinds);
    valuablesLabel = pickedTrunk.label;
    valuablesCashFound =
      Math.round(
        ((pickedTrunk.min + Math.random() * (pickedTrunk.max - pickedTrunk.min)) *
          Math.min(1.8, tierMult)) /
          10
      ) * 10;
  }

  const trunkText =
    valuablesCashFound > 0 && valuablesLabel
      ? `W bagażniku: ${valuablesLabel} (+${valuablesCashFound.toLocaleString('pl-PL')} zł).`
      : 'Bagażnik pusty — tylko trójkąt ostrzegawczy, gaśnica i koło zapasowe.';

  const totalCashGained = Math.round((cashFound + valuablesCashFound) * 100) / 100;

  const summaryBits: string[] = [];
  if (totalCashGained > 0) {
    summaryBits.push(`+${totalCashGained.toLocaleString('pl-PL')} zł gotówki`);
  }
  if (itemsAdded.length > 0) {
    summaryBits.push(itemsAdded.map((i) => `${i.icon} ${i.name}`).join(', '));
  }
  if (foundDocuments) {
    summaryBits.push('komplet dokumentów (+2% w Dziupli)');
  }
  if (foundGpsTracker) {
    summaryBits.push('wykryto nadajnik GPS');
  }
  const summaryShort =
    summaryBits.length > 0
      ? `Przeszukano ${carLabel}: ${summaryBits.join(' · ')}.`
      : `Przeszukano ${carLabel} — brak wartościowego łupu w środku.`;

  const updatedCars = (state.ownedCars || []).map((c) =>
    c.id === carId
      ? {
          ...c,
          stashedCash: 0,
          stolenCarSearched: true,
          stolenSearchSummary: summaryShort,
          stolenSearchCashFound: totalCashGained,
          stolenSearchHasDocs: foundDocuments,
        }
      : c
  );

  const ev: LifeEventItem = {
    id: makeUid('ev_car_search'),
    date: state.currentDate,
    title:
      totalCashGained > 0
        ? `Przeszukano skradzione auto (${carLabel}): +${totalCashGained.toLocaleString('pl-PL')} zł`
        : `Przeszukano skradzione auto (${carLabel})`,
    description: `${gloveboxText} ${cabinText} ${trunkText}`,
    tone: totalCashGained > 0 || itemsAdded.length > 0 ? 'positive' : 'neutral',
    ...(totalCashGained > 0 ? { amount: totalCashGained } : {}),
  };

  return {
    nextState: {
      ...state,
      cashBalance: Math.round(((state.cashBalance || 0) + totalCashGained) * 100) / 100,
      illegalEarningsTotal: Math.round(((state.illegalEarningsTotal || 0) + totalCashGained) * 100) / 100,
      stress: clampNum((state.stress || 0) + (foundGpsTracker ? 6 : 2) - (foundDocuments ? 2 : 0), 0, 100),
      backpack: curBackpack,
      ownedCars: updatedCars,
      events: [ev, ...(state.events || [])].slice(0, 120),
    },
    carLabel,
    plateNumber: car.plateNumber,
    cashFound,
    valuablesCashFound,
    valuablesLabel,
    totalCashGained,
    itemsAdded,
    itemsSkippedFullBackpack,
    foundDocuments,
    foundGpsTracker,
    compartments: {
      glovebox: gloveboxText,
      cabin: cabinText,
      trunk: trunkText,
    },
    summaryMessage: summaryShort,
  };
}




