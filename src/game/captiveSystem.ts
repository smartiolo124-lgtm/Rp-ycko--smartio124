import { OwnedCar } from './cars';
import {
  buildOwnedCarFromTrafficDriver,
  clampNum,
  escalateHomicideForVehicleCrime,
  escalateLegalForCarjacking,
  MurderMethod,
  TrafficDriverProfile,
} from './carjackingSystem';
import { LivePedestrianNpc, SecludedLocationInfo } from './liveWorld';
import {
  DriverRobberyCrimeRecord,
  LifeEventItem,
  RestrainedCaptiveLocation,
  RestrainedCaptiveRecord,
  RestraintMode,
  SaveGame,
  StolenVehicleCrimeRecord,
} from './types';

function makeCaptiveUid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getRestraintLabel(mode: RestraintMode): string {
  if (mode === 'hands') return 'Ręce związane';
  if (mode === 'legs') return 'Nogi związane';
  return 'Ręce i nogi skrępowane';
}

export function getRestraintShortLabel(mode: RestraintMode): string {
  if (mode === 'hands') return '🤲 Ręce';
  if (mode === 'legs') return '🦵 Nogi';
  return '🔒 Ręce i nogi';
}

export function mergeRestraintModes(
  existing: RestraintMode | null | undefined,
  adding: RestraintMode
): RestraintMode {
  if (!existing) return adding;
  if (existing === 'hands_and_legs' || adding === 'hands_and_legs') return 'hands_and_legs';
  if ((existing === 'hands' && adding === 'legs') || (existing === 'legs' && adding === 'hands')) {
    return 'hands_and_legs';
  }
  return adding;
}

export function getCaptiveLocationLabel(
  location: RestrainedCaptiveLocation,
  homeLabel?: string
): string {
  if (location === 'backseat') return '💺 Z tyłu auta';
  if (location === 'trunk') return '🧳 W bagażniku';
  if (location === 'home') return `🏠 W domu (${homeLabel || 'Mieszkanie'})`;
  return '🚶 Prowadzona przy Tobie';
}

export function getAllCaptives(state: SaveGame): RestrainedCaptiveRecord[] {
  return state.restrainedCaptives || [];
}

export function getCaptivesInVehicle(state: SaveGame, carId: string | undefined): RestrainedCaptiveRecord[] {
  if (!carId) return [];
  return getAllCaptives(state).filter(
    (c) => c.vehicleCarId === carId && (c.location === 'backseat' || c.location === 'trunk')
  );
}

export function getCaptivesInHome(state: SaveGame, homePropertyId?: string): RestrainedCaptiveRecord[] {
  return getAllCaptives(state).filter(
    (c) => c.location === 'home' && (!homePropertyId || !c.homePropertyId || c.homePropertyId === homePropertyId)
  );
}

export function getEscortedCaptives(state: SaveGame): RestrainedCaptiveRecord[] {
  return getAllCaptives(state).filter((c) => c.location === 'escorting');
}

/**
 * Restrain a vehicle driver and place them in the backseat, trunk, or home while taking over the car
 * (if placed in backseat or trunk).
 */
export function commitRestrainedDriverToVehicleOrHome(
  state: SaveGame,
  params: {
    driver: TrafficDriverProfile;
    restraint: RestraintMode;
    location: 'backseat' | 'trunk' | 'home';
    cashTaken: boolean;
    driverBankBalancePln: number;
    onlineLoanTaken: boolean;
    phoneStolen: boolean;
    weaponName: string;
    secluded: SecludedLocationInfo;
    locationLabel: string;
    parkX: number;
    parkY: number;
    parkAngle: number;
    homePropertyId?: string;
    homeLabel?: string;
  }
): {
  nextState: SaveGame;
  stolenCar: OwnedCar;
  captive: RestrainedCaptiveRecord;
  reportedToPolice: boolean;
  wantedLevelAfter: number;
  message: string;
} {
  const {
    driver,
    restraint,
    location,
    cashTaken,
    driverBankBalancePln,
    onlineLoanTaken,
    phoneStolen,
    weaponName,
    secluded,
    locationLabel,
    parkX,
    parkY,
    parkAngle,
    homePropertyId,
    homeLabel,
  } = params;

  const stolenCarBase = buildOwnedCarFromTrafficDriver(driver, state.currentDate);
  const handsSecured = restraint === 'hands' || restraint === 'hands_and_legs' || phoneStolen || location === 'trunk';
  const witnesses = secluded.nearbyPedCount + Math.min(2, secluded.nearbyTrafficCount);
  const hasBalaclava = Boolean(state.equippedGear?.balaclavaId);

  // If hands are tied or they are locked in the trunk, victim CANNOT call 112 — only public witnesses report!
  const witnessReportChance =
    witnesses > 0
      ? clampNum((secluded.isNight ? 0.25 : 0.58) + witnesses * 0.15 - (hasBalaclava ? 0.18 : 0), 0.15, 0.95)
      : !handsSecured
        ? 0.55
        : !secluded.isSecluded && !secluded.isNight
          ? 0.22
          : 0.05;

  const reportedToPolice = Math.random() < witnessReportChance;

  const stolenCar: OwnedCar = {
    ...stolenCarBase,
    stolenReportedToPolice: reportedToPolice,
  };

  const captive: RestrainedCaptiveRecord = {
    id: makeCaptiveUid('cap_drv'),
    name: driver.name,
    age: driver.age,
    shirtHex: driver.shirtHex,
    hairHex: driver.hairHex,
    skinHex: driver.skinHex,
    restraint,
    location,
    vehicleCarId: location === 'backseat' || location === 'trunk' ? stolenCar.id : undefined,
    homePropertyId: location === 'home' ? homePropertyId : undefined,
    homeLabel: location === 'home' ? homeLabel : undefined,
    cashOnHand: driver.cashOnHand,
    cashTaken,
    bankBalancePln: driverBankBalancePln,
    onlineLoanMaxPln: driver.onlineLoanMaxPln,
    onlineLoanTaken,
    phoneStolen: phoneStolen || restraint !== 'legs',
    phoneModel: driver.phoneModel,
    phoneValuePln: driver.phoneValuePln,
    sourceBrand: driver.brand,
    sourceModelName: driver.modelName,
    sourcePlateNumber: driver.plateNumber,
    capturedDate: state.currentDate,
    capturedTimeMinutes: state.currentTimeMinutes,
  };

  let nextLegal = state.legal;
  let wantedLevelAfter = state.legal?.wantedLevel || 0;
  if (reportedToPolice) {
    const fine = clampNum(Math.round(14000 + driver.marketValue * 0.14), 14000, 80000);
    const prisonDays = clampNum(Math.round(1095 + driver.marketValue / 150), 1095, 3650);
    const legalRes = escalateLegalForCarjacking(state, {
      crimeTitle: `Pozbawienie wolności i porwanie: ${driver.name} [${driver.plateNumber}]`,
      crimeDesc: `Świadkowie zgłosili skrępowanie kierowcy (${getRestraintLabel(restraint)}) i umieszczenie go (${getCaptiveLocationLabel(location, homeLabel)}) przy użyciu: ${weaponName} w rejonie ${locationLabel}.`,
      estimatedFine: fine,
      estimatedPrisonDays: prisonDays,
      wantedDelta: 3,
      reportedImmediately: true,
      stolenPlate: driver.plateNumber,
      wasDaylight: !secluded.isNight,
      witnessesCount: Math.max(1, witnesses),
    });
    nextLegal = legalRes.nextLegal;
    wantedLevelAfter = legalRes.wantedLevelAfter;
  }

  const stolenRecord: StolenVehicleCrimeRecord = {
    id: makeCaptiveUid('stcar'),
    carId: stolenCar.id,
    date: state.currentDate,
    brand: driver.brand,
    modelName: driver.modelName,
    plateNumber: driver.plateNumber,
    estimatedValue: driver.marketValue,
    driverName: driver.name,
    storedInHideout: false,
    victimName: driver.name,
    method: 'forced_ride_phone_stolen',
  };

  const robberyRecord: DriverRobberyCrimeRecord = {
    id: makeCaptiveUid('rob_kid'),
    date: state.currentDate,
    type: 'kidnapping_restrained',
    victimName: driver.name,
    vehicleLabel: `${driver.brand} ${driver.modelName}`,
    plateNumber: driver.plateNumber,
    vehicleValue: driver.marketValue,
    cashStolen: 0,
    weaponUsed: weaponName,
    witnessesCount: witnesses,
    reportedToPolice,
    wantedLevelAfter,
    locationLabel: `${getRestraintLabel(restraint)} · ${getCaptiveLocationLabel(location, homeLabel)} · ${locationLabel}`,
  };

  const eventItem: LifeEventItem = {
    id: makeCaptiveUid('ev_kidnap'),
    date: state.currentDate,
    title: `🔗 Skrępowano i uprowadzono: ${driver.name} (${getCaptiveLocationLabel(location, homeLabel)})`,
    description: `Osoba została skrępowana (${getRestraintLabel(restraint)}) i umieszczona: ${getCaptiveLocationLabel(location, homeLabel)}. ${
      reportedToPolice
        ? 'Świadkowie lub ofiara wszczęli alarm 112.'
        : 'Ofiara obezwładniona — brak szybkiego zgłoszenia na policję!'
    }`,
    tone: reportedToPolice ? 'negative' : 'warning',
  };

  const nextState: SaveGame = {
    ...state,
    ownedCars: [stolenCar, ...(state.ownedCars || [])],
    selectedCarId: stolenCar.id,
    parkedVehiclePos: { x: parkX, y: parkY, angle: parkAngle },
    stolenCarsCount: (state.stolenCarsCount || 0) + 1,
    criminalRecordCount: (state.criminalRecordCount || 0) + (reportedToPolice ? 1 : 0),
    stress: clampNum((state.stress || 0) + (reportedToPolice ? 16 : 9), 0, 100),
    recentCrimeInStolenOrLoot: true,
    legal: nextLegal ?? state.legal,
    stolenVehicleRecords: [stolenRecord, ...(state.stolenVehicleRecords || [])].slice(0, 60),
    driverRobberyHistory: [robberyRecord, ...(state.driverRobberyHistory || [])].slice(0, 60),
    restrainedCaptives: [captive, ...(state.restrainedCaptives || [])].slice(0, 12),
    events: [eventItem, ...(state.events || [])].slice(0, 120),
  };

  const message = reportedToPolice
    ? `🔗 Skrępowano ${driver.name} (${getRestraintLabel(restraint)}) → ${getCaptiveLocationLabel(location, homeLabel)}! 🚨 Alarm 112 (${'★'.repeat(wantedLevelAfter)})!`
    : `🔗 Skrępowano ${driver.name} (${getRestraintLabel(restraint)}) → ${getCaptiveLocationLabel(location, homeLabel)}! Cisza na radiu 112.`;

  return {
    nextState,
    stolenCar,
    captive,
    reportedToPolice,
    wantedLevelAfter,
    message,
  };
}

/**
 * Restrain a street pedestrian and place them either into an active car (backseat/trunk),
 * home, or escort them alongside the player.
 */
export function restrainPedestrianToLocation(
  state: SaveGame,
  params: {
    ped: LivePedestrianNpc;
    restraint: RestraintMode;
    location: RestrainedCaptiveLocation;
    vehicleCarId?: string;
    homePropertyId?: string;
    homeLabel?: string;
    secluded: SecludedLocationInfo;
    locationLabel: string;
    weaponName: string;
  }
): {
  nextState: SaveGame;
  captive: RestrainedCaptiveRecord;
  reportedToPolice: boolean;
  wantedLevelAfter: number;
  message: string;
} {
  const {
    ped,
    restraint,
    location,
    vehicleCarId,
    homePropertyId,
    homeLabel,
    secluded,
    locationLabel,
    weaponName,
  } = params;

  const cashOnHand = Math.round((120 + Math.random() * 880) / 10) * 10;
  const bankBalancePln = Math.max(800, Math.round(((1600 + Math.random() * 14000) / 50)) * 50);
  const onlineLoanMaxPln = Math.max(2500, Math.round(((3500 + Math.random() * 13500) / 500)) * 500);
  const phoneCatalog = ['iPhone 15', 'Samsung Galaxy S24', 'Xiaomi 14T', 'Samsung Galaxy A55'];
  const phoneModel = phoneCatalog[Math.floor(Math.random() * phoneCatalog.length)];

  const witnesses = Math.max(0, secluded.nearbyPedCount - 1) + Math.min(2, secluded.nearbyTrafficCount);
  const hasBalaclava = Boolean(state.equippedGear?.balaclavaId);
  const handsSecured = restraint === 'hands' || restraint === 'hands_and_legs' || location === 'trunk';

  const reportProb =
    witnesses > 0
      ? clampNum((secluded.isNight ? 0.25 : 0.55) + witnesses * 0.16 - (hasBalaclava ? 0.2 : 0), 0.14, 0.94)
      : !handsSecured
        ? 0.45
        : !secluded.isSecluded && !secluded.isNight
          ? 0.18
          : 0.04;
  const reportedToPolice = Math.random() < reportProb;

  const captive: RestrainedCaptiveRecord = {
    id: makeCaptiveUid('cap_ped'),
    name: ped.name,
    age: 23 + Math.floor(Math.random() * 35),
    shirtHex: ped.shirtHex,
    hairHex: '#1e293b',
    skinHex: ped.headHex,
    restraint,
    location,
    vehicleCarId: location === 'backseat' || location === 'trunk' ? vehicleCarId : undefined,
    homePropertyId: location === 'home' ? homePropertyId : undefined,
    homeLabel: location === 'home' ? homeLabel : undefined,
    cashOnHand,
    cashTaken: false,
    bankBalancePln,
    onlineLoanMaxPln,
    onlineLoanTaken: false,
    phoneStolen: restraint !== 'legs',
    phoneModel,
    phoneValuePln: 950,
    capturedDate: state.currentDate,
    capturedTimeMinutes: state.currentTimeMinutes,
  };

  let nextLegal = state.legal;
  let wantedLevelAfter = state.legal?.wantedLevel || 0;
  if (reportedToPolice) {
    const legalRes = escalateLegalForCarjacking(state, {
      crimeTitle: `Porwanie i skrępowanie przechodnia (${ped.name})`,
      crimeDesc: `Świadkowie zgłosili skrępowanie osoby (${getRestraintLabel(restraint)}) w rejonie ${locationLabel} — ${getCaptiveLocationLabel(location, homeLabel)}.`,
      estimatedFine: 16000,
      estimatedPrisonDays: 1200,
      wantedDelta: 2,
      reportedImmediately: true,
      wasDaylight: !secluded.isNight,
      witnessesCount: Math.max(1, witnesses),
    });
    nextLegal = legalRes.nextLegal;
    wantedLevelAfter = legalRes.wantedLevelAfter;
  }

  const robberyRecord: DriverRobberyCrimeRecord = {
    id: makeCaptiveUid('rob_ped'),
    date: state.currentDate,
    type: 'kidnapping_restrained',
    victimName: ped.name,
    plateNumber: '-',
    cashStolen: 0,
    weaponUsed: weaponName,
    witnessesCount: witnesses,
    reportedToPolice,
    wantedLevelAfter,
    locationLabel: `${getRestraintLabel(restraint)} · ${getCaptiveLocationLabel(location, homeLabel)} · ${locationLabel}`,
  };

  const eventItem: LifeEventItem = {
    id: makeCaptiveUid('ev_ped_kid'),
    date: state.currentDate,
    title: `🔗 Skrępowano osobę: ${ped.name}`,
    description: `Skrępowano ${ped.name} (${getRestraintLabel(restraint)}) → ${getCaptiveLocationLabel(location, homeLabel)}.`,
    tone: reportedToPolice ? 'negative' : 'warning',
  };

  const nextState: SaveGame = {
    ...state,
    criminalRecordCount: (state.criminalRecordCount || 0) + (reportedToPolice ? 1 : 0),
    stress: clampNum((state.stress || 0) + (reportedToPolice ? 14 : 7), 0, 100),
    legal: nextLegal ?? state.legal,
    driverRobberyHistory: [robberyRecord, ...(state.driverRobberyHistory || [])].slice(0, 60),
    restrainedCaptives: [captive, ...(state.restrainedCaptives || [])].slice(0, 12),
    events: [eventItem, ...(state.events || [])].slice(0, 120),
  };

  const message = reportedToPolice
    ? `🔗 Skrępowano ${ped.name} (${getRestraintLabel(restraint)}) → ${getCaptiveLocationLabel(location, homeLabel)}! 🚨 Świadkowie wezwali patrol (${'★'.repeat(wantedLevelAfter)})!`
    : `🔗 Skrępowano ${ped.name} (${getRestraintLabel(restraint)}) → ${getCaptiveLocationLabel(location, homeLabel)}.`;

  return {
    nextState,
    captive,
    reportedToPolice,
    wantedLevelAfter,
    message,
  };
}

export function updateCaptiveRestraintInSave(
  state: SaveGame,
  captiveId: string,
  nextRestraint: RestraintMode
): { nextState: SaveGame; message: string } {
  const list = getAllCaptives(state);
  const target = list.find((c) => c.id === captiveId);
  if (!target) return { nextState: state, message: 'Nie znaleziono osoby.' };

  const updatedList = list.map((c) =>
    c.id === captiveId ? { ...c, restraint: nextRestraint } : c
  );
  return {
    nextState: {
      ...state,
      restrainedCaptives: updatedList,
    },
    message: `🔗 Zmieniono skrępowanie (${target.name}): ${getRestraintLabel(nextRestraint)}.`,
  };
}

export function moveCaptiveLocationInSave(
  state: SaveGame,
  captiveId: string,
  target: {
    location: RestrainedCaptiveLocation;
    vehicleCarId?: string;
    homePropertyId?: string;
    homeLabel?: string;
  }
): { nextState: SaveGame; error?: string; message: string } {
  const list = getAllCaptives(state);
  const cap = list.find((c) => c.id === captiveId);
  if (!cap) return { nextState: state, error: 'Nie znaleziono przetrzymywanej osoby.', message: '' };

  if (target.location === 'trunk' && target.vehicleCarId) {
    const countInTrunk = list.filter(
      (c) => c.id !== captiveId && c.vehicleCarId === target.vehicleCarId && c.location === 'trunk'
    ).length;
    if (countInTrunk >= 2) {
      return { nextState: state, error: 'Bagażnik jest pełny (maks. 2 osoby)!', message: '' };
    }
  }
  if (target.location === 'backseat' && target.vehicleCarId) {
    const countInBack = list.filter(
      (c) => c.id !== captiveId && c.vehicleCarId === target.vehicleCarId && c.location === 'backseat'
    ).length;
    if (countInBack >= 3) {
      return { nextState: state, error: 'Tylna kanapa jest pełna (maks. 3 osoby)!', message: '' };
    }
  }
  if (target.location === 'home') {
    const countAtHome = list.filter(
      (c) => c.id !== captiveId && c.location === 'home' && (!target.homePropertyId || c.homePropertyId === target.homePropertyId)
    ).length;
    if (countAtHome >= 4) {
      return { nextState: state, error: 'W tym mieszkaniu nie zmieści się więcej osób (maks. 4)!', message: '' };
    }
  }

  const updatedList = list.map((c) =>
    c.id === captiveId
      ? {
          ...c,
          location: target.location,
          vehicleCarId:
            target.location === 'backseat' || target.location === 'trunk'
              ? target.vehicleCarId
              : undefined,
          homePropertyId: target.location === 'home' ? target.homePropertyId : undefined,
          homeLabel: target.location === 'home' ? target.homeLabel : undefined,
        }
      : c
  );

  return {
    nextState: {
      ...state,
      restrainedCaptives: updatedList,
    },
    message: `📦 Przeniesiono ${cap.name} → ${getCaptiveLocationLabel(target.location, target.homeLabel)}.`,
  };
}

export function extortCaptiveInSave(
  state: SaveGame,
  captiveId: string,
  action: 'take_cash' | 'demand_blik' | 'online_loan_blik' | 'steal_phone'
): {
  nextState: SaveGame;
  gainedPln: number;
  toBank: boolean;
  reportedToPolice: boolean;
  message: string;
} {
  const list = getAllCaptives(state);
  const cap = list.find((c) => c.id === captiveId);
  if (!cap) {
    return { nextState: state, gainedPln: 0, toBank: false, reportedToPolice: false, message: 'Brak osoby.' };
  }

  if (action === 'take_cash') {
    if (cap.cashTaken || cap.cashOnHand <= 0) {
      return { nextState: state, gainedPln: 0, toBank: false, reportedToPolice: false, message: 'Portfel tej osoby jest już pusty.' };
    }
    const gained = cap.cashOnHand;
    return {
      nextState: {
        ...state,
        cashBalance: Math.round(((state.cashBalance || 0) + gained) * 100) / 100,
        illegalEarningsTotal: Math.round(((state.illegalEarningsTotal || 0) + gained) * 100) / 100,
        restrainedCaptives: list.map((c) => (c.id === captiveId ? { ...c, cashTaken: true } : c)),
      },
      gainedPln: gained,
      toBank: false,
      reportedToPolice: false,
      message: `💵 Zabrano +${gained.toLocaleString('pl-PL')} zł w gotówce od ${cap.name}.`,
    };
  }

  if (action === 'steal_phone') {
    if (cap.phoneStolen) {
      return { nextState: state, gainedPln: 0, toBank: false, reportedToPolice: false, message: 'Telefon został już zabrany.' };
    }
    const phoneVal = Math.max(450, cap.phoneValuePln || 850);
    return {
      nextState: {
        ...state,
        cashBalance: Math.round(((state.cashBalance || 0) + phoneVal) * 100) / 100,
        illegalEarningsTotal: Math.round(((state.illegalEarningsTotal || 0) + phoneVal) * 100) / 100,
        restrainedCaptives: list.map((c) => (c.id === captiveId ? { ...c, phoneStolen: true } : c)),
      },
      gainedPln: phoneVal,
      toBank: false,
      reportedToPolice: false,
      message: `📱 Zabrano telefon (${cap.phoneModel || 'Smartfon'}) wart +${phoneVal.toLocaleString('pl-PL')} zł.`,
    };
  }

  if (action === 'demand_blik') {
    if (cap.bankBalancePln < 100) {
      return {
        nextState: state,
        gainedPln: 0,
        toBank: true,
        reportedToPolice: false,
        message: 'Konto tej osoby jest puste — możesz wymusić pożyczkę internetową!',
      };
    }
    const amount = Math.min(cap.bankBalancePln, Math.max(300, Math.round((cap.bankBalancePln * 0.45) / 50) * 50));
    const traceRisk = cap.location === 'home' ? 0.14 : 0.24;
    const reported = Math.random() < traceRisk;
    let nextLegal = state.legal;
    if (reported) {
      nextLegal = escalateLegalForCarjacking(state, {
        crimeTitle: `Wymuszony przelew BLIK (${amount.toLocaleString('pl-PL')} zł)`,
        crimeDesc: `Bank namierzył podejrzany przelew BLIK z konta uprowadzonej osoby (${cap.name}).`,
        estimatedFine: Math.max(5000, Math.round(amount * 0.5)),
        estimatedPrisonDays: 730,
        wantedDelta: 1,
        reportedImmediately: true,
        wasDaylight: false,
        witnessesCount: 1,
      }).nextLegal;
    }
    return {
      nextState: {
        ...state,
        bankBalance: Math.round(((state.bankBalance || 0) + amount) * 100) / 100,
        illegalEarningsTotal: Math.round(((state.illegalEarningsTotal || 0) + amount) * 100) / 100,
        legal: nextLegal,
        restrainedCaptives: list.map((c) =>
          c.id === captiveId ? { ...c, bankBalancePln: Math.max(0, c.bankBalancePln - amount) } : c
        ),
      },
      gainedPln: amount,
      toBank: true,
      reportedToPolice: reported,
      message: `💳 Wymuszono BLIK +${amount.toLocaleString('pl-PL')} zł od ${cap.name}${
        reported ? ' (🚨 bank oflagował przelew!)' : '!'
      }`,
    };
  }

  // online_loan_blik
  if (cap.onlineLoanTaken) {
    return {
      nextState: state,
      gainedPln: 0,
      toBank: true,
      reportedToPolice: false,
      message: 'Pożyczka internetowa dla tej osoby została już wykorzystana.',
    };
  }
  const loanAmt = Math.max(1500, cap.onlineLoanMaxPln);
  const reported = Math.random() < 0.22;
  let nextLegal = state.legal;
  if (reported) {
    nextLegal = escalateLegalForCarjacking(state, {
      crimeTitle: `Wymuszona pożyczka online (${loanAmt.toLocaleString('pl-PL')} zł)`,
      crimeDesc: `System antyfraudowy wykrył wymuszoną pożyczkę internetową na koncie ${cap.name}.`,
      estimatedFine: Math.max(6000, Math.round(loanAmt * 0.35)),
      estimatedPrisonDays: 900,
      wantedDelta: 2,
      reportedImmediately: true,
      wasDaylight: false,
      witnessesCount: 1,
    }).nextLegal;
  }
  return {
    nextState: {
      ...state,
      bankBalance: Math.round(((state.bankBalance || 0) + loanAmt) * 100) / 100,
      illegalEarningsTotal: Math.round(((state.illegalEarningsTotal || 0) + loanAmt) * 100) / 100,
      legal: nextLegal,
      restrainedCaptives: list.map((c) =>
        c.id === captiveId ? { ...c, onlineLoanTaken: true } : c
      ),
    },
    gainedPln: loanAmt,
    toBank: true,
    reportedToPolice: reported,
    message: `📱💸 Wymuszono pożyczkę online +${loanAmt.toLocaleString('pl-PL')} zł od ${cap.name}${
      reported ? ' (🚨 alert antyfraudowy!)' : '!'
    }`,
  };
}

export function releaseOrKillCaptiveInSave(
  state: SaveGame,
  captiveId: string,
  mode: 'release' | 'kill_firearm' | 'kill_knife' | 'kill_beating',
  params: {
    secluded: SecludedLocationInfo;
    locationLabel: string;
    weaponName: string;
  }
): {
  nextState: SaveGame;
  reportedToPolice: boolean;
  wantedLevelAfter: number;
  message: string;
} {
  const list = getAllCaptives(state);
  const cap = list.find((c) => c.id === captiveId);
  if (!cap) {
    return { nextState: state, reportedToPolice: false, wantedLevelAfter: state.legal?.wantedLevel || 0, message: 'Brak osoby.' };
  }

  const remaining = list.filter((c) => c.id !== captiveId);

  if (mode === 'release') {
    const quickReportProb = cap.phoneStolen
      ? params.secluded.isSecluded
        ? 0.08
        : 0.28
      : params.secluded.isSecluded
        ? 0.45
        : 0.78;
    const reported = Math.random() < quickReportProb;
    let nextLegal = state.legal;
    let wantedAfter = state.legal?.wantedLevel || 0;
    if (reported) {
      const lr = escalateLegalForCarjacking(state, {
        crimeTitle: `Zgłoszenie uprowadzenia przez uwolnioną osobę (${cap.name})`,
        crimeDesc: `Uwolniona ofiara (${cap.name}) powiadomiła policję po opuszczeniu miejsca przetrzymywania (${params.locationLabel}).`,
        estimatedFine: 12000,
        estimatedPrisonDays: 900,
        wantedDelta: 2,
        reportedImmediately: true,
        wasDaylight: !params.secluded.isNight,
        witnessesCount: 1,
      });
      nextLegal = lr.nextLegal;
      wantedAfter = lr.wantedLevelAfter;
    }

    return {
      nextState: {
        ...state,
        legal: nextLegal,
        restrainedCaptives: remaining,
      },
      reportedToPolice: reported,
      wantedLevelAfter: wantedAfter,
      message: reported
        ? `🕊️ Rozwiązano i wypuszczono ${cap.name} — 🚨 po ucieczce powiadomiła policję (${'★'.repeat(wantedAfter)})!`
        : `🕊️ Rozwiązano i wypuszczono ${cap.name} (${params.locationLabel}) — zniknęła bez szybkiego zgłoszenia.`,
    };
  }

  const killMethod: MurderMethod =
    mode === 'kill_firearm' ? 'firearm' : mode === 'kill_knife' ? 'knife' : 'beating';
  const firstToken = cap.name.trim().split(/\s+/)[0] || '';
  const syntheticDriver: TrafficDriverProfile = {
    name: cap.name,
    gender: firstToken.endsWith('a') && firstToken !== 'Kuba' ? 'female' : 'male',
    age: cap.age,
    shirtHex: cap.shirtHex,
    hairHex: cap.hairHex,
    skinHex: cap.skinHex,
    personality: 'scared',
    personalityLabel: 'Przetrzymywany',
    expression: 'terrified',
    brand: cap.sourceBrand || 'Auto',
    modelId: 'captive',
    modelName: cap.sourceModelName || 'Osobowe',
    year: 2022,
    marketValue: 90000,
    plateNumber: cap.sourcePlateNumber || '-',
    paintHex: '#334155',
    cashOnHand: cap.cashOnHand,
    bankBalancePln: cap.bankBalancePln,
    onlineLoanMaxPln: cap.onlineLoanMaxPln,
    phoneModel: cap.phoneModel,
    phoneValuePln: cap.phoneValuePln,
  };

  const witnesses =
    cap.location === 'home'
      ? killMethod === 'firearm'
        ? 1
        : 0
      : params.secluded.nearbyPedCount + Math.min(2, params.secluded.nearbyTrafficCount);

  const homRes = escalateHomicideForVehicleCrime(state, {
    driver: syntheticDriver,
    killMethod,
    weaponName: params.weaponName,
    witnessesCount: witnesses,
    wasDaylight: !params.secluded.isNight,
    isSecluded: cap.location === 'home' ? killMethod !== 'firearm' : params.secluded.isSecluded,
    isNight: params.secluded.isNight,
    locationLabel: cap.location === 'home' ? cap.homeLabel || 'W mieszkaniu' : params.locationLabel,
  });

  const lootCash =
    (cap.cashTaken ? 0 : cap.cashOnHand) +
    (cap.phoneStolen ? 0 : Math.max(450, cap.phoneValuePln || 850));

  const verb =
    killMethod === 'firearm'
      ? 'Zastrzelono przetrzymywaną osobę'
      : killMethod === 'knife'
        ? 'Zadźgano przetrzymywaną osobę'
        : 'Pobito na śmierć przetrzymywaną osobę';

  const eventItem: LifeEventItem = {
    id: makeCaptiveUid('ev_cap_kill'),
    date: state.currentDate,
    title: `💀 ${verb}: ${cap.name}`,
    description: `${verb} (${cap.name}) w: ${
      cap.location === 'home' ? cap.homeLabel || 'Mieszkanie' : params.locationLabel
    }.`,
    tone: 'negative',
    amount: lootCash > 0 ? lootCash : undefined,
  };

  return {
    nextState: {
      ...state,
      cashBalance: Math.round(((state.cashBalance || 0) + lootCash) * 100) / 100,
      illegalEarningsTotal: Math.round(((state.illegalEarningsTotal || 0) + lootCash) * 100) / 100,
      murderCount: (state.murderCount || 0) + 1,
      criminalRecordCount: (state.criminalRecordCount || 0) + 1,
      stress: clampNum((state.stress || 0) + 20, 0, 100),
      legal: homRes.nextLegal,
      restrainedCaptives: remaining,
      events: [eventItem, ...(state.events || [])].slice(0, 120),
    },
    reportedToPolice: homRes.reportedToPolice,
    wantedLevelAfter: homRes.wantedLevelAfter,
    message: homRes.reportedToPolice
      ? `💀 ${verb} (${cap.name})! 🚨 Sąsiedzi / świadkowie zaalarmowali policję (${'★'.repeat(homRes.wantedLevelAfter)})!`
      : `💀 ${verb} (${cap.name}). Brak świadków — ciche wyeliminowanie.`,
  };
}
