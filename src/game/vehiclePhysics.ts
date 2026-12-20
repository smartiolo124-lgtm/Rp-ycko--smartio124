import type { CarBodyType, CarConfiguration, CarModelSpec, OlxCarListing, OwnedCar } from './cars';
import type { FuelType, UsedCarEngineSpec, UsedCarModelDef } from './usedCars';

// ============================================================================
// REALISTIC GLOBAL VEHICLE POWERTRAIN, TRANSMISSION & LONGITUDINAL PHYSICS
// ============================================================================

export type EngineAspirationType =
  | 'petrol_na'
  | 'petrol_turbo'
  | 'diesel_na'
  | 'diesel_turbo'
  | 'hybrid'
  | 'electric';

export type GearboxCategory =
  | 'manual_5'
  | 'manual_6'
  | 'auto_old'
  | 'auto_modern'
  | 'dsg'
  | 'cvt'
  | 'ev_single';

export type DriveStyleMode = 'eco' | 'normal' | 'sport' | 'race';

export interface VehiclePhysicsSpec {
  id: string;
  brand: string;
  modelName: string;
  year: number;
  generation?: string;
  bodyType: CarBodyType;
  drive: 'FWD' | 'RWD' | 'AWD';
  hp: number; // KM (metric HP)
  torqueNm: number; // Peak Nm
  massKg: number; // Curb + nominal fluid/driver mass (kg)
  displacementCc: number;
  aspiration: EngineAspirationType;
  aspirationLabel: string;
  gearboxCategory: GearboxCategory;
  gearboxLabel: string;
  gearCount: number;
  gearRatios: number[];
  finalDriveRatio: number;
  wheelRadiusM: number;
  drivetrainEfficiency: number;
  tireGripCoeff: number;
  dragCoeffCdA: number;
  rollingResistCoeff: number;
  cgHeightM: number;
  wheelbaseM: number;
  staticDrivenAxleWeightRatio: number;
  idleRpm: number;
  peakTorqueRpm: number;
  peakPowerRpm: number;
  redlineRpm: number;
  shiftDelaySec: number;
  /** Electronic top-speed governor (null if unrestricted) */
  speedLimiterKmh: number | null;
  /** Mechanically & aerodynamically computed Vmax (km/h) */
  computedTopSpeedKmh: number;
  /** Simulated 0-100 km/h sprint time (seconds) */
  computedZeroToHundredSec: number;
  isElectric: boolean;
  isDiesel: boolean;
  isCommercialHeavy: boolean;
}

export interface VehicleDriveSimState {
  speedMs: number; // signed m/s (>0 forward, <0 reverse)
  rpm: number;
  gearNum: number; // 1..N (forward)
  shiftTimerSec: number; // remaining shift torque-cut window
  shiftFromGear: number;
  turboSpool: number; // 0..1 boost buildup for turbo engines
  wheelspinPct: number; // 0..1 traction slip ratio
  lastAccelMs2: number; // longitudinal accel (m/s^2) for weight transfer
  activeSpecKey: string;
}

export interface VehicleDriveControls {
  throttle: number; // 0..1
  brake: number; // 0..1
  handbrake?: boolean;
  selector: 'P' | 'R' | 'N' | 'D' | 'S';
  engineRunning: boolean;
  driveStyle: DriveStyleMode;
  shiftRpmFactor?: number;
  surfaceGripMult?: number; // 1.0 asphalt, ~0.75 dirt, ~0.55 grass
  surfaceDragMult?: number; // 1.0 asphalt, ~1.35 dirt, ~2.1 grass
  weatherGripMult?: number; // 1.0 dry, ~0.82 rain, ~0.55 snow/ice
  weatherBrakeMult?: number;
  fuelPowerMult?: number; // 1.0 standard, ~1.05 premium
  externalSpeedCapKmh?: number | null; // road/ISA/custom speed cap
}

export interface VehiclePhysicsInput {
  model?: Partial<CarModelSpec>;
  config?: Partial<CarConfiguration>;
  car?: Partial<OwnedCar>;
  listing?: Partial<OlxCarListing>;
  usedModel?: Partial<UsedCarModelDef>;
  usedEngine?: Partial<UsedCarEngineSpec>;
  year?: number;
  fuelType?: FuelType | string;
  gearbox?: string;
  hp?: number;
  torqueNm?: number;
  massKg?: number;
  displacementCc?: number;
  drive?: 'FWD' | 'RWD' | 'AWD';
  bodyType?: CarBodyType;
  aspiration?: EngineAspirationType;
  topSpeedKmh?: number;
  chipTuningStage?: 0 | 1 | 2 | 3;
  techPct?: number;
  tireHealthPct?: number;
  awdDisconnected?: boolean;
}

const GRAVITY = 9.81;
const AIR_DENSITY = 1.225;
const KM_PER_HOUR_TO_MS = 1 / 3.6;
const PS_TO_WATTS = 735.49875;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function parseYearFromText(text?: string): number | null {
  if (!text) return null;
  const matches = text.match(/(19[89]\d|20[0-3]\d)/g);
  if (!matches || matches.length === 0) return null;
  const nums = matches.map((m) => Number(m)).filter((n) => Number.isFinite(n));
  if (nums.length === 0) return null;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

function inferDisplacementCc(
  explicitCc: number | undefined,
  powertrainText: string,
  hp: number,
  isElectric: boolean
): number {
  if (typeof explicitCc === 'number' && explicitCc > 400) return Math.round(explicitCc);
  if (isElectric) return 0;

  const literMatch = powertrainText.match(/\b([0-6]\.\d)\b/);
  if (literMatch) {
    const liters = Number(literMatch[1]);
    if (liters >= 0.8 && liters <= 6.8) {
      return Math.round(liters * 1000);
    }
  }
  if (hp <= 72) return 1000;
  if (hp <= 95) return 1390;
  if (hp <= 135) return 1598;
  if (hp <= 220) return 1984;
  if (hp <= 360) return 2995;
  if (hp <= 620) return 3982;
  return 4395;
}

export function resolveAspiration(params: {
  explicit?: EngineAspirationType;
  fuelType?: string;
  powertrainText: string;
  hp: number;
  displacementCc: number;
  year: number;
  brand: string;
  modelName: string;
}): EngineAspirationType {
  if (params.explicit) return params.explicit;
  const f = (params.fuelType || '').toLowerCase();
  const pt = params.powertrainText.toLowerCase();
  const full = `${params.brand} ${params.modelName} ${pt}`.toLowerCase();

  if (
    f.includes('elektr') ||
    pt.includes('elektrycz') ||
    pt.includes('bev') ||
    /\b(e-tron|taycan|macan electric|eqe|eqs|eqa|eqb|eqc|eqt|eqv|id\.|ix|i4|i5|i7|i8|megane e-tech|scenic e-tech|r5 e-tech|ev3|ev6|ev9|pv5|et9|bz4x)\b/.test(
      full
    )
  ) {
    if (!pt.includes('hybrid') && !pt.includes('phev') && !pt.includes('tfsi') && !pt.includes('tdi')) {
      return 'electric';
    }
  }

  if (
    f.includes('hybryd') ||
    pt.includes('hybrid') ||
    pt.includes('phev') ||
    pt.includes('e-tech') ||
    pt.includes('e performance') ||
    pt.includes('e-hybrid') ||
    pt.includes('t-hybrid') ||
    pt.includes('e-motors') ||
    pt.includes('v12 plug-in') ||
    pt.includes('etsi') ||
    pt.includes('mhev')
  ) {
    // Full/PHEV/Performance hybrids get hybrid torque fill; mild eTSI acts like turbo petrol with gentle start assist
    if (pt.includes('etsi') || pt.includes('mhev')) {
      return 'petrol_turbo';
    }
    return 'hybrid';
  }

  const isDiesel =
    f.includes('diesel') ||
    /\b(tdi|cdi|dci|hdi|tdci|multijet|d-4d|sdi|crdi|bluetec|bluehdi|ecoblue|d\b|\d{3}d)\b/.test(pt);

  if (isDiesel) {
    if (pt.includes('sdi') || (params.year < 2002 && params.hp <= 75)) {
      return 'diesel_na';
    }
    return 'diesel_turbo';
  }

  // Naturally Aspirated vs Turbo Petrol
  const explicitTurbo =
    /\b(turbo|biturbo|twin-turbo|twinturbo|tsi|tfsi|tce|ecoboost|t-gdi|tgdi|compressor|kompressor|gti|r32|m3|m4|m5|m8|rs|amg|1\.8t|2\.0t|3\.0t|v6t|v8t|gt2|carrera)\b/.test(
      pt
    ) ||
    /\b(1\.8t|tfsi|tsi|tce|turbo|biturbo)\b/.test(full);

  if (explicitTurbo) {
    // Exception: Ferrari naturally aspirated V12s & Porsche GT3/GT3 RS 4.0 flat-6 NA!
    if (
      /\b(12cilindri|812|purosangue|daytona sp3|enzo|laferrari|gt3|911 gt3|huracan|huracán|aventador|v10|v12)\b/.test(
        full
      ) &&
      !pt.includes('turbo') &&
      !pt.includes('twin') &&
      !pt.includes('plug-in') &&
      !pt.includes('revuelto')
    ) {
      return 'petrol_na';
    }
    return 'petrol_turbo';
  }

  if (
    /\b(12cilindri|812|purosangue|daytona sp3|gt3|huracan|huracán|aventador|gallardo|r8 v10|v12|v10)\b/.test(
      full
    ) &&
    !pt.includes('turbo') &&
    !pt.includes('plug-in')
  ) {
    return 'petrol_na';
  }

  if (
    /\b(mpi|16v|vvt-i|vtec|fsi|sr|valvetronic|duratec|fire|i-vtec|dual vvt)\b/.test(pt) &&
    !pt.includes('tfsi') &&
    !pt.includes('tsi')
  ) {
    return 'petrol_na';
  }

  // Older/small-displacement non-turbo petrol (e.g. 1.0–2.4 < 2012 with <= 165 KM, or NA V6/V8 < 2013)
  const liters = Math.max(0.9, params.displacementCc / 1000);
  const hpPerLiter = params.hp / liters;
  if (params.year < 2011 && hpPerLiter < 82) {
    return 'petrol_na';
  }
  if (hpPerLiter < 76 && params.hp <= 260) {
    return 'petrol_na';
  }
  if (params.year >= 2014 || hpPerLiter >= 95) {
    return 'petrol_turbo';
  }
  return 'petrol_na';
}

export function resolveGearboxCategory(params: {
  gearboxText?: string;
  powertrainText: string;
  aspiration: EngineAspirationType;
  brand: string;
  modelName: string;
  year: number;
  hp: number;
  isDeliveryVan: boolean;
  isTruckCatC: boolean;
}): { category: GearboxCategory; label: string; gearCount: number } {
  if (params.aspiration === 'electric') {
    const full = `${params.brand} ${params.modelName}`.toLowerCase();
    if (full.includes('taycan') || full.includes('e-tron gt')) {
      return { category: 'dsg', label: 'Automatyczna 2-biegowa EV', gearCount: 2 };
    }
    return { category: 'ev_single', label: 'Jednobiegowa przekładnia EV', gearCount: 1 };
  }

  const g = (params.gearboxText || '').toLowerCase();
  const pt = params.powertrainText.toLowerCase();
  const brand = params.brand.toLowerCase();

  if (g.includes('ecvt') || g.includes('e-cvt') || g.includes('cvt') || g.includes('multitronic')) {
    return { category: 'cvt', label: params.gearboxText || 'Bezstopniowa e-CVT / CVT', gearCount: 6 };
  }

  if (
    g.includes('dsg') ||
    g.includes('s tronic') ||
    g.includes('s-tronic') ||
    g.includes('pdk') ||
    g.includes('dct') ||
    g.includes('edc') ||
    g.includes('7g-dct') ||
    g.includes('8g-dct') ||
    g.includes('f1') ||
    pt.includes('dsg') ||
    pt.includes('pdk') ||
    pt.includes('dct') ||
    pt.includes('s tronic') ||
    pt.includes('edc')
  ) {
    const gearCount =
      g.includes('8') || pt.includes('8') || brand.includes('ferrari') || brand.includes('porsche') || params.year >= 2020
        ? brand.includes('lamborghini') && params.hp < 700
          ? 7
          : params.hp >= 400 || params.year >= 2021
          ? 8
          : 7
        : 7;
    return {
      category: 'dsg',
      label: params.gearboxText || (brand.includes('porsche') ? `PDK ${gearCount}-biegowa` : `Dwusprzęgłowa ${gearCount}-biegowa`),
      gearCount,
    };
  }

  if (g.includes('manual')) {
    const is5 =
      g.includes('5-') ||
      g.includes('5 bieg') ||
      (params.hp < 115 && params.year <= 2012 && !g.includes('6'));
    return {
      category: is5 ? 'manual_5' : 'manual_6',
      label: params.gearboxText || (is5 ? 'Manualna 5-biegowa' : 'Manualna 6-biegowa'),
      gearCount: is5 ? 5 : 6,
    };
  }

  if (
    g.includes('auto') ||
    g.includes('tiptronic') ||
    g.includes('steptronic') ||
    g.includes('tronic') ||
    g.includes('mmt') ||
    g.includes('sensodrive') ||
    pt.includes('tiptronic') ||
    pt.includes('steptronic') ||
    pt.includes('9g') ||
    pt.includes('8g')
  ) {
    if (
      params.year < 2008 ||
      g.includes('4-bieg') ||
      g.includes('5-bieg') ||
      g.includes('mmt') ||
      g.includes('sensodrive')
    ) {
      const gears = g.includes('6') ? 6 : g.includes('5') ? 5 : 4;
      return {
        category: 'auto_old',
        label: params.gearboxText || `Automatyczna ${gears}-biegowa`,
        gearCount: gears,
      };
    }
    const gears = g.includes('9') || pt.includes('9g') ? 9 : g.includes('6') ? 6 : 8;
    return {
      category: 'auto_modern',
      label: params.gearboxText || `Automatyczna ${gears}-biegowa`,
      gearCount: gears,
    };
  }

  // Fallback inference when showroom CarModelSpec doesn't specify gearbox string explicitly
  if (params.isTruckCatC) {
    return { category: 'auto_modern', label: 'Zautomatyzowana 12-biegowa TipMatic', gearCount: 8 };
  }
  if (brand.includes('ferrari') || brand.includes('lamborghini')) {
    return { category: 'dsg', label: 'Dwusprzęgłowa DCT 8-biegowa', gearCount: 8 };
  }
  if (brand.includes('porsche')) {
    return { category: 'dsg', label: 'PDK 8-biegowa', gearCount: 8 };
  }
  if (brand.includes('maserati') || brand.includes('rolls-royce')) {
    return { category: 'auto_modern', label: 'Automatyczna ZF 8-biegowa', gearCount: 8 };
  }
  if (brand.includes('toyota') && params.aspiration === 'hybrid') {
    return { category: 'cvt', label: 'Automatyczna e-CVT', gearCount: 6 };
  }
  if ((brand === 'audi' || brand === 'volkswagen' || brand === 'renault' || brand === 'kia') && params.hp >= 170) {
    return {
      category: 'dsg',
      label: brand === 'audi' ? 'S tronic 7-biegowa' : 'Automatyczna DSG 7-biegowa',
      gearCount: 7,
    };
  }
  if (brand === 'bmw' || brand === 'mercedes-benz') {
    const gears = brand === 'mercedes-benz' && params.hp >= 150 ? 9 : 8;
    return {
      category: 'auto_modern',
      label: brand === 'bmw' ? 'Steptronic 8-biegowa' : `${gears}G-Tronic`,
      gearCount: gears,
    };
  }
  if (params.isDeliveryVan && params.hp <= 150) {
    return { category: 'manual_6', label: 'Manualna 6-biegowa', gearCount: 6 };
  }
  if (params.year <= 2009 && params.hp <= 115) {
    return { category: 'manual_5', label: 'Manualna 5-biegowa', gearCount: 5 };
  }
  if (params.year >= 2018 && params.hp >= 145) {
    return { category: 'auto_modern', label: 'Automatyczna 7/8-biegowa', gearCount: 7 };
  }
  return { category: 'manual_6', label: 'Manualna 6-biegowa', gearCount: 6 };
}

function inferMassKg(params: {
  explicitMassKg?: number;
  bodyType: CarBodyType;
  brand: string;
  modelName: string;
  segment: string;
  year: number;
  hp: number;
  drive: 'FWD' | 'RWD' | 'AWD';
  aspiration: EngineAspirationType;
  isDeliveryVan: boolean;
  isPassengerVariant: boolean;
  isTruckCatC: boolean;
  hasTrailer?: boolean;
  gvwKg?: number;
  extraIds: string[];
  installedModIds: string[];
}): number {
  if (typeof params.explicitMassKg === 'number' && params.explicitMassKg >= 650) {
    return Math.round(params.explicitMassKg);
  }

  const full = `${params.brand} ${params.modelName} ${params.segment}`.toLowerCase();
  let massKg = 1420;

  if (params.isTruckCatC) {
    massKg = params.hasTrailer ? 34500 : 11800;
  } else if (params.isDeliveryVan) {
    massKg = params.gvwKg && params.gvwKg > 3200 ? 2350 : 2080;
  } else if (params.isPassengerVariant) {
    massKg = 2120;
  } else if (
    /\b(yaris|clio|polo|fabia|corsa|punto|206|208|swift|aygo|c1|up!|picanto|sandero|r5|5 e-tech|twingo)\b/.test(
      full
    )
  ) {
    if (full.includes('gr yaris')) massKg = 1280;
    else if (full.includes('e-tech') || params.aspiration === 'electric') massKg = 1440;
    else if (params.year <= 2005) massKg = 940;
    else if (params.year <= 2012) massKg = 985;
    else if (params.year <= 2017) massKg = 1045;
    else massKg = 1135;
  } else if (
    /\b(golf|a3|seria 1|1er|klasa a|a-klasa|focus|astra|megane|mégane|corolla|octavia|leon|civic|ceed|i30)\b/.test(
      full
    )
  ) {
    if (params.year <= 2004) massKg = 1140 + (params.hp >= 130 ? 95 : 0); // Golf IV 1.4 = 1140 kg!
    else if (params.year <= 2011) massKg = 1245 + (params.hp >= 150 ? 90 : 0);
    else if (params.year <= 2019) massKg = 1320 + (params.drive === 'AWD' ? 120 : 0);
    else massKg = 1385 + (params.drive === 'AWD' ? 145 : 0);
  } else if (params.bodyType === 'supercar') {
    if (full.includes('revuelto') || full.includes('sf90')) massKg = 1710;
    else if (full.includes('f80') || full.includes('296') || full.includes('temerario') || full.includes('750s')) {
      massKg = 1520;
    } else if (full.includes('gt3') || full.includes('daytona sp3')) {
      massKg = 1445;
    } else if (full.includes('911')) {
      massKg = params.drive === 'AWD' ? 1615 : 1510;
    } else {
      massKg = 1540;
    }
  } else if (params.bodyType === 'coupe') {
    if (full.includes('rolls-royce') || full.includes('spectre')) massKg = 2890;
    else if (full.includes('gt') && full.includes('amg')) massKg = 1890;
    else if (full.includes('m2')) massKg = 1725;
    else if (full.includes('m4') || full.includes('m3')) massKg = 1730;
    else if (full.includes('911')) massKg = params.drive === 'AWD' ? 1595 : 1495;
    else if (full.includes('718') || full.includes('cayman') || full.includes('boxster') || full.includes('supra')) {
      massKg = 1420;
    } else if (full.includes('granturismo') || full.includes('roma') || full.includes('amalfi')) {
      massKg = 1690;
    } else {
      massKg = 1610;
    }
  } else if (params.bodyType === 'boxy_suv') {
    if (full.includes('cullinan')) massKg = 2660;
    else if (full.includes('g-klasa') || full.includes('g class') || full.includes('g63') || full.includes('eqg')) {
      massKg = 2540;
    } else if (full.includes('land cruiser')) {
      massKg = 2380;
    } else {
      massKg = 2280;
    }
  } else if (params.bodyType === 'suv') {
    if (full.includes('urus')) massKg = 2195;
    else if (full.includes('purosangue')) massKg = 2090;
    else if (full.includes('cayenne') || full.includes('x5') || full.includes('x6') || full.includes('x7') || full.includes('q7') || full.includes('q8') || full.includes('gle') || full.includes('gls') || full.includes('ev9')) {
      massKg = 2240;
    } else if (full.includes('macan') || full.includes('q5') || full.includes('x3') || full.includes('glc') || full.includes('rav4') || full.includes('tiguan')) {
      massKg = 1860;
    } else {
      massKg = 1620;
    }
  } else if (params.bodyType === 'hatchback') {
    massKg = params.year <= 2005 ? 1120 : params.year <= 2015 ? 1265 : 1360;
  } else {
    // Sedan / Kombi / Executive
    if (full.includes('phantom') || full.includes('ghost')) massKg = 2520;
    else if (full.includes('a8') || full.includes('klasa s') || full.includes('seria 7') || full.includes('panamera') || full.includes('taycan') || full.includes('quattroporte')) {
      massKg = 2120;
    } else if (full.includes('a6') || full.includes('seria 5') || full.includes('klasa e') || full.includes('ghibli')) {
      massKg = params.year <= 2004 ? 1580 : params.year <= 2011 ? 1765 : 1850;
    } else if (full.includes('a4') || full.includes('seria 3') || full.includes('klasa c') || full.includes('passat') || full.includes('camry') || full.includes('mondeo') || full.includes('superb')) {
      massKg = params.year <= 2008 ? 1440 : 1580;
    } else {
      massKg = params.year <= 2008 ? 1350 : 1510;
    }
  }

  // Powertrain / drivetrain / package mass adjustments
  if (params.aspiration === 'electric' && !params.isDeliveryVan && !full.includes('e-tech') && !full.includes('spectre')) {
    massKg += 290;
  } else if (params.aspiration === 'hybrid' && !full.includes('sf90') && !full.includes('revuelto') && !full.includes('yaris')) {
    massKg += 135;
  } else if (params.aspiration === 'diesel_turbo' && massKg < 1750) {
    massKg += 65;
  }

  if (
    params.drive === 'AWD' &&
    params.bodyType !== 'suv' &&
    params.bodyType !== 'boxy_suv' &&
    params.bodyType !== 'supercar' &&
    !full.includes('a6') &&
    !full.includes('m4') &&
    !full.includes('m3') &&
    !full.includes('m5') &&
    !full.includes('911')
  ) {
    massKg += 75;
  }

  // Lightweight / carbon packages reduce mass meaningfully
  const hasLightPack =
    params.extraIds.includes('lam_alleggerita') ||
    params.extraIds.includes('fer_assetto_fiorano') ||
    params.extraIds.includes('por_weissach') ||
    params.extraIds.includes('bmw_pkg_carbon');
  if (hasLightPack) {
    massKg = Math.round(massKg * 0.94);
  }
  if (params.installedModIds.includes('weight_reduction') || params.installedModIds.includes('aero_carbon')) {
    massKg = Math.round(massKg * 0.95);
  }

  // Add realistic ~75 kg driver & fluids baseline
  return Math.round(massKg + 75);
}

function inferPeakTorqueNm(params: {
  explicitTorqueNm?: number;
  hp: number;
  aspiration: EngineAspirationType;
  displacementCc: number;
  year: number;
  chipStage: 0 | 1 | 2 | 3;
}): number {
  if (typeof params.explicitTorqueNm === 'number' && params.explicitTorqueNm > 40) {
    const stageTorqueBoost =
      params.chipStage === 3 ? 1.46 : params.chipStage === 2 ? 1.32 : params.chipStage === 1 ? 1.18 : 1.0;
    return Math.round(params.explicitTorqueNm * stageTorqueBoost);
  }

  const liters = Math.max(0.9, params.displacementCc / 1000);
  let torque = params.hp * 1.35;

  if (params.aspiration === 'diesel_turbo') {
    // TDI/CDI/dCi/HDi make huge low-end torque (~2.05 to 2.35x HP figure in Nm)
    const ratio = params.hp >= 220 ? 2.18 : params.hp >= 140 ? 2.25 : 2.32;
    torque = Math.max(params.hp * ratio, liters * 175);
  } else if (params.aspiration === 'diesel_na') {
    torque = Math.max(params.hp * 1.9, liters * 68);
  } else if (params.aspiration === 'petrol_na') {
    // Golf IV 1.4 75 KM -> ~126 Nm; Yaris 1.0 68 KM -> ~93 Nm; Ferrari V12 830 KM -> ~692 Nm
    const baseFromCc = liters * (params.year >= 2014 ? 105 : 94);
    const baseFromHp = params.hp >= 500 ? params.hp * 0.86 : params.hp * 1.36;
    torque = Math.min(Math.max(baseFromCc, params.hp * 0.82), Math.max(baseFromCc * 1.12, baseFromHp));
  } else if (params.aspiration === 'petrol_turbo') {
    // Modern turbo petrol: ~1.30–1.55 Nm per HP (older 1.8T/2.0T pre-2008 ~1.40 Nm/HP)
    const ratio = params.hp >= 480 ? 1.23 : params.hp >= 250 ? 1.36 : params.year <= 2008 ? 1.42 : 1.56;
    torque = Math.max(params.hp * ratio, params.year <= 2008 ? params.hp * 1.35 : liters * 148);
  } else if (params.aspiration === 'hybrid') {
    torque = params.hp >= 800 ? params.hp * 0.96 : params.hp >= 650 ? params.hp * 1.05 : params.hp * 1.52;
  } else if (params.aspiration === 'electric') {
    torque = params.hp * 1.68;
  }

  // Tuning torque gain (turbos gain more torque than NA)
  if (params.chipStage > 0) {
    const turboLike =
      params.aspiration === 'petrol_turbo' ||
      params.aspiration === 'diesel_turbo' ||
      params.aspiration === 'hybrid';
    const mult = turboLike
      ? params.chipStage === 3
        ? 1.48
        : params.chipStage === 2
        ? 1.33
        : 1.2
      : params.chipStage === 3
      ? 1.22
      : params.chipStage === 2
      ? 1.14
      : 1.07;
    torque *= mult;
  }

  return Math.round(clamp(torque, 80, 1800));
}

function inferRpmProfile(params: {
  aspiration: EngineAspirationType;
  hp: number;
  displacementCc: number;
  brand: string;
  modelName: string;
  year: number;
}): { idleRpm: number; peakTorqueRpm: number; peakPowerRpm: number; redlineRpm: number } {
  const full = `${params.brand} ${params.modelName}`.toLowerCase();

  if (params.aspiration === 'electric') {
    return { idleRpm: 0, peakTorqueRpm: 1600, peakPowerRpm: 7600, redlineRpm: 14000 };
  }
  if (params.aspiration === 'diesel_turbo' || params.aspiration === 'diesel_na') {
    return {
      idleRpm: 760,
      peakTorqueRpm: params.aspiration === 'diesel_na' ? 2500 : 2100,
      peakPowerRpm: 4000,
      redlineRpm: params.year >= 2015 ? 4800 : 4600,
    };
  }
  if (params.aspiration === 'petrol_na') {
    if (
      params.brand.toLowerCase() === 'ferrari' ||
      params.brand.toLowerCase() === 'lamborghini' ||
      full.includes('gt3')
    ) {
      return { idleRpm: 960, peakTorqueRpm: 6750, peakPowerRpm: 8600, redlineRpm: 9200 };
    }
    if (params.hp <= 95) {
      // Yaris 1.0 / Golf IV 1.4 / Clio 1.2
      return { idleRpm: 800, peakTorqueRpm: 3800, peakPowerRpm: 5600, redlineRpm: 6400 };
    }
    return { idleRpm: 820, peakTorqueRpm: 4400, peakPowerRpm: 6200, redlineRpm: 7000 };
  }
  if (params.aspiration === 'hybrid') {
    if (params.hp >= 700) {
      return { idleRpm: 940, peakTorqueRpm: 4500, peakPowerRpm: 7800, redlineRpm: 8500 };
    }
    return { idleRpm: 780, peakTorqueRpm: 3600, peakPowerRpm: 5700, redlineRpm: 6400 };
  }
  // petrol_turbo
  if (params.hp >= 550) {
    return { idleRpm: 920, peakTorqueRpm: 4200, peakPowerRpm: 6900, redlineRpm: 7700 };
  }
  if (params.hp >= 300) {
    return { idleRpm: 880, peakTorqueRpm: 3600, peakPowerRpm: 6300, redlineRpm: 7200 };
  }
  return { idleRpm: 800, peakTorqueRpm: 2800, peakPowerRpm: 5500, redlineRpm: 6600 };
}

function inferCdA(params: {
  bodyType: CarBodyType;
  modelName: string;
  isDeliveryVan: boolean;
  isTruckCatC: boolean;
  hasTrailer?: boolean;
  year: number;
  hp: number;
  aeroKit: boolean;
}): number {
  const mLow = params.modelName.toLowerCase();
  let cda = 0.68;
  if (params.isTruckCatC) cda = params.hasTrailer ? 6.4 : 4.2;
  else if (params.isDeliveryVan) cda = 2.05;
  else if (params.bodyType === 'boxy_suv') cda = 1.18;
  else if (params.bodyType === 'suv') cda = 0.88;
  else if (params.bodyType === 'supercar') {
    // High-downforce wings/splitters (XX, GT3 RS, STO, F80, Revuelto) create real drag at 300+ km/h
    const highDownforce = /\b(xx|gt3|sto|svj|f80|competizione|pista|tributo)\b/.test(mLow);
    cda = highDownforce ? 1.18 : params.hp >= 900 ? 1.02 : 0.78;
  } else if (params.bodyType === 'coupe') cda = 0.63;
  else if (params.bodyType === 'sedan') cda = params.year >= 2016 ? 0.59 : 0.64;
  else cda = params.year >= 2016 ? 0.62 : 0.67;

  if (params.year < 2005 && !params.isTruckCatC && !params.isDeliveryVan) {
    cda *= 1.05;
  }
  if (params.aeroKit && params.bodyType !== 'supercar') {
    cda *= 0.97;
  }
  return cda;
}

function inferSpeedLimiterKmh(params: {
  explicitTopSpeedKmh?: number;
  brand: string;
  modelName: string;
  series?: string;
  bodyType: CarBodyType;
  hp: number;
  aspiration: EngineAspirationType;
  isDeliveryVan: boolean;
  isTruckCatC: boolean;
  chipStage: 0 | 1 | 2 | 3;
  extraIds: string[];
  installedModIds: string[];
}): number | null {
  if (typeof params.explicitTopSpeedKmh === 'number' && params.explicitTopSpeedKmh > 60) {
    return params.explicitTopSpeedKmh;
  }
  if (params.isTruckCatC) return 90;
  if (params.isDeliveryVan) {
    if (params.aspiration === 'electric') return 135;
    return 165;
  }
  // Chip tuning or track/Vmax modules remove or raise electronic limiters
  if (params.chipStage >= 1 || params.installedModIds.includes('chip_stage_1')) {
    return null;
  }

  const brand = params.brand.toLowerCase();
  const full = `${params.brand} ${params.modelName}`.toLowerCase();

  // Electric city cars/crossovers often have electronic governors around 150-210 km/h
  if (params.aspiration === 'electric') {
    if (full.includes('taycan') || full.includes('e-tron gt') || full.includes('spectre') || params.hp >= 500) {
      return 260;
    }
    if (params.hp <= 170) return 155;
    if (params.hp <= 260) return 180;
    return 210;
  }

  // Supercars & track Porsches are not artificially limited to 250 km/h
  if (
    brand.includes('ferrari') ||
    brand.includes('lamborghini') ||
    brand.includes('porsche') ||
    brand.includes('maserati') ||
    params.bodyType === 'supercar'
  ) {
    return null;
  }

  if (brand.includes('rolls-royce')) return 250;

  // German performance / executive cars factory-governed at 250 km/h (280-305 with Driver's / Carbon / Performance packs)
  if (
    brand.includes('audi') ||
    brand.includes('bmw') ||
    brand.includes('mercedes') ||
    brand.includes('volkswagen')
  ) {
    const hasHighVmaxPack =
      params.extraIds.includes('bmw_pkg_carbon') ||
      params.extraIds.includes('mb_amg_drivers') ||
      params.extraIds.includes('audi_rs_dynamic') ||
      full.includes('black series') ||
      full.includes('gt r') ||
      full.includes('csl');
    if (hasHighVmaxPack && params.hp >= 400) return 290;
    if (params.series === 'performance' && params.hp >= 580) return 280;
    if (params.hp >= 210) return 250;
  }

  return null;
}

function buildGearRatios(
  category: GearboxCategory,
  gearCount: number,
  aspiration: EngineAspirationType,
  isDeliveryVan: boolean
): { gearRatios: number[]; shiftDelaySec: number; drivetrainEfficiency: number } {
  if (category === 'ev_single') {
    return {
      gearRatios: [1.0],
      shiftDelaySec: 0,
      drivetrainEfficiency: 0.92,
    };
  }
  if (category === 'cvt') {
    return {
      gearRatios: [2.95, 2.02, 1.45, 1.08, 0.84, 0.68],
      shiftDelaySec: 0.02,
      drivetrainEfficiency: 0.86,
    };
  }
  if (category === 'manual_5') {
    const ratios = aspiration === 'diesel_turbo'
      ? [3.78, 2.06, 1.35, 0.97, 0.74]
      : [3.45, 1.96, 1.33, 1.02, 0.82];
    return {
      gearRatios: ratios,
      shiftDelaySec: 0.38,
      drivetrainEfficiency: 0.89,
    };
  }
  if (category === 'manual_6') {
    const ratios = isDeliveryVan
      ? [4.65, 2.68, 1.72, 1.21, 0.92, 0.74]
      : aspiration === 'diesel_turbo'
      ? [3.77, 2.09, 1.32, 0.94, 0.75, 0.62]
      : [3.62, 2.15, 1.45, 1.08, 0.86, 0.71];
    return {
      gearRatios: ratios,
      shiftDelaySec: 0.34,
      drivetrainEfficiency: 0.89,
    };
  }
  if (category === 'auto_old') {
    const ratios =
      gearCount >= 6
        ? [4.17, 2.34, 1.52, 1.14, 0.87, 0.69]
        : gearCount === 5
        ? [3.66, 2.0, 1.35, 1.0, 0.74]
        : [2.85, 1.55, 1.0, 0.72];
    return {
      gearRatios: ratios,
      shiftDelaySec: 0.48,
      drivetrainEfficiency: 0.84,
    };
  }
  if (category === 'dsg') {
    if (gearCount === 2) {
      return { gearRatios: [1.92, 1.0], shiftDelaySec: 0.09, drivetrainEfficiency: 0.91 };
    }
    if (gearCount >= 8) {
      return {
        gearRatios: [3.95, 2.48, 1.75, 1.31, 1.02, 0.82, 0.67, 0.56],
        shiftDelaySec: 0.085,
        drivetrainEfficiency: 0.9,
      };
    }
    return {
      gearRatios: [3.76, 2.27, 1.53, 1.12, 0.86, 0.69, 0.57],
      shiftDelaySec: 0.095,
      drivetrainEfficiency: 0.9,
    };
  }
  // auto_modern (ZF 8HP / 9G-Tronic / etc.)
  if (gearCount >= 9) {
    return {
      gearRatios: [5.35, 3.24, 2.25, 1.64, 1.21, 1.0, 0.86, 0.72, 0.6],
      shiftDelaySec: 0.17,
      drivetrainEfficiency: 0.88,
    };
  }
  if (gearCount <= 6) {
    return {
      gearRatios: [4.17, 2.34, 1.52, 1.14, 0.87, 0.69],
      shiftDelaySec: 0.21,
      drivetrainEfficiency: 0.87,
    };
  }
  return {
    gearRatios: [4.71, 3.14, 2.11, 1.67, 1.29, 1.0, 0.84, 0.67],
    shiftDelaySec: 0.16,
    drivetrainEfficiency: 0.88,
  };
}

/**
 * Computes raw curve shape (0..1) relative to peak torque before exact HP-consistency normalization.
 */
function rawTorqueShapeFactor(
  spec: Pick<VehiclePhysicsSpec, 'aspiration' | 'idleRpm' | 'peakTorqueRpm' | 'peakPowerRpm' | 'redlineRpm'>,
  rpm: number,
  turboSpool: number
): number {
  const r = clamp(rpm, Math.max(0, spec.idleRpm * 0.75), spec.redlineRpm);

  if (spec.aspiration === 'electric') {
    // Full torque from 0 up to base speed (~4400 RPM), then constant-power taper to 14,000 RPM
    const baseRpm = 4400;
    if (r <= baseRpm) return 1.0;
    const ratio = baseRpm / Math.max(baseRpm, r);
    return clamp(ratio * 1.04, 0.30, 1.0);
  }

  if (spec.aspiration === 'diesel_turbo') {
    // Steep turbo climb from 1100 -> 1750 RPM, flat massive plateau 1750..2750, steady drop above 3400 RPM
    const spool = clamp(0.42 + 0.58 * turboSpool, 0.42, 1.0);
    if (r < 1750) {
      const t = clamp((r - spec.idleRpm) / (1750 - spec.idleRpm), 0, 1);
      return (0.46 + 0.54 * Math.pow(t, 0.85)) * spool;
    }
    if (r <= 2750) return 1.0 * spool;
    const tail = clamp((r - 2750) / Math.max(900, spec.redlineRpm - 2750), 0, 1);
    return clamp((1.0 - 0.52 * Math.pow(tail, 1.15)) * spool, 0.38, 1.0);
  }

  if (spec.aspiration === 'diesel_na') {
    if (r < 2400) {
      const t = clamp((r - spec.idleRpm) / (2400 - spec.idleRpm), 0, 1);
      return 0.58 + 0.42 * t;
    }
    const tail = clamp((r - 2400) / Math.max(1000, spec.redlineRpm - 2400), 0, 1);
    return clamp(1.0 - 0.48 * tail, 0.42, 1.0);
  }

  if (spec.aspiration === 'petrol_turbo') {
    // Lag below 1750 RPM, flat plateau 2100..5200 RPM, gentle taper to redline
    const spool = clamp(0.45 + 0.55 * turboSpool, 0.45, 1.0);
    if (r < 2050) {
      const t = clamp((r - spec.idleRpm) / Math.max(600, 2050 - spec.idleRpm), 0, 1);
      return (0.44 + 0.56 * Math.pow(t, 0.9)) * spool;
    }
    if (r <= spec.peakPowerRpm * 0.78) {
      return 1.0 * spool;
    }
    const tail = clamp(
      (r - spec.peakPowerRpm * 0.78) / Math.max(800, spec.redlineRpm - spec.peakPowerRpm * 0.78),
      0,
      1
    );
    return clamp((1.0 - 0.28 * Math.pow(tail, 1.15)) * spool, 0.62, 1.0);
  }

  if (spec.aspiration === 'hybrid') {
    // E-motor low-end fill eliminates dead zone at low RPM
    if (r < spec.peakTorqueRpm) {
      const t = clamp((r - spec.idleRpm) / Math.max(700, spec.peakTorqueRpm - spec.idleRpm), 0, 1);
      return 0.86 + 0.14 * t;
    }
    const tail = clamp(
      (r - spec.peakTorqueRpm) / Math.max(900, spec.redlineRpm - spec.peakTorqueRpm),
      0,
      1
    );
    return clamp(1.0 - 0.22 * Math.pow(tail, 1.1), 0.72, 1.0);
  }

  // petrol_na: progressive build toward upper-mid RPM (e.g. 60% low, rising smoothly to 100% at peakTorqueRpm)
  if (r < spec.peakTorqueRpm) {
    const t = clamp((r - spec.idleRpm) / Math.max(800, spec.peakTorqueRpm - spec.idleRpm), 0, 1);
    return 0.60 + 0.40 * Math.pow(t, 0.88);
  }
  const tail = clamp(
    (r - spec.peakTorqueRpm) / Math.max(800, spec.redlineRpm - spec.peakTorqueRpm),
    0,
    1
  );
  return clamp(1.0 - 0.22 * Math.pow(tail, 1.25), 0.70, 1.0);
}

/**
 * Returns instantaneous engine flywheel torque (Nm) at a given RPM, throttle, and turbo spool,
 * calibrated so peak mechanical flywheel power accurately equals `spec.hp`.
 */
export function getEngineTorqueNmAtRpm(
  spec: VehiclePhysicsSpec,
  rpm: number,
  throttle: number,
  turboSpool = 1
): number {
  const shape = rawTorqueShapeFactor(spec, rpm, turboSpool);
  // Blend powerScale smoothly only above peakTorqueRpm so mid-range torque never exceeds spec.torqueNm,
  // while peakPowerRpm accurately hits spec.hp.
  const shapeAtPeakPower = rawTorqueShapeFactor(spec, spec.peakPowerRpm, 1);
  const theoreticalTorqueAtPeakPower = (spec.hp * 7023.5) / Math.max(1500, spec.peakPowerRpm);
  const rawPeakTorqueAtPowerRpm = spec.torqueNm * shapeAtPeakPower;
  const rawScale =
    rawPeakTorqueAtPowerRpm > 1
      ? clamp(theoreticalTorqueAtPeakPower / rawPeakTorqueAtPowerRpm, 0.75, 1.24)
      : 1.0;
  const highRpmBlend = clamp(
    (rpm - spec.peakTorqueRpm) / Math.max(600, spec.peakPowerRpm - spec.peakTorqueRpm),
    0,
    1
  );
  const powerScale = 1.0 + (rawScale - 1.0) * highRpmBlend;

  const fullLoadTorque = Math.min(spec.torqueNm * 1.02, spec.torqueNm * shape * powerScale);
  const th = clamp(throttle, 0, 1);
  if (th <= 0.02) {
    // Engine braking drag torque proportional to RPM
    const brakeFrac = spec.aspiration === 'electric' ? 0.12 : 0.16;
    return -spec.torqueNm * brakeFrac * clamp(rpm / spec.redlineRpm, 0.1, 1);
  }
  return fullLoadTorque * Math.pow(th, 0.92);
}

/**
 * Computes equilibrium top speed from real aero + rolling resistance + top gear redline + electronic governor.
 */
function computeEquilibriumTopSpeedKmh(spec: VehiclePhysicsSpec): number {
  const wheelWattsMax = spec.hp * PS_TO_WATTS * spec.drivetrainEfficiency;
  // Solve F_resist(v) * v = wheelWattsMax via binary search over 20..120 m/s
  let lo = 15;
  let hi = 130;
  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) * 0.5;
    const fAero = 0.5 * AIR_DENSITY * spec.dragCoeffCdA * mid * mid;
    const fRoll = spec.rollingResistCoeff * spec.massKg * GRAVITY;
    const reqWatts = (fAero + fRoll) * mid;
    if (reqWatts > wheelWattsMax) hi = mid;
    else lo = mid;
  }
  const aeroKmh = lo * 3.6;

  // Check redline speed in highest gear
  const minGearRatio = Math.min(...spec.gearRatios);
  const redlineRps = spec.redlineRpm / 60;
  const wheelRpsMax = redlineRps / (minGearRatio * spec.finalDriveRatio);
  const mechMaxKmh = wheelRpsMax * 2 * Math.PI * spec.wheelRadiusM * 3.6;

  let vmax = Math.min(aeroKmh, mechMaxKmh);
  if (spec.speedLimiterKmh !== null) {
    vmax = Math.min(vmax, spec.speedLimiterKmh);
  }
  return Math.round(clamp(vmax, 75, 415));
}

function calibrateFinalDriveRatio(params: {
  gearRatios: number[];
  wheelRadiusM: number;
  peakPowerRpm: number;
  redlineRpm: number;
  hp: number;
  massKg: number;
  dragCoeffCdA: number;
  rollingResistCoeff: number;
  drivetrainEfficiency: number;
  aspiration: EngineAspirationType;
}): number {
  // Estimate unconstrained aerodynamic top speed so gearing reaches peak power cleanly near Vmax
  const wheelWatts = params.hp * PS_TO_WATTS * params.drivetrainEfficiency;
  let lo = 18;
  let hi = 128;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) * 0.5;
    const req = (0.5 * AIR_DENSITY * params.dragCoeffCdA * mid * mid + params.rollingResistCoeff * params.massKg * GRAVITY) * mid;
    if (req > wheelWatts) hi = mid;
    else lo = mid;
  }
  const estAeroVmaxMs = lo;

  // Use second-tallest gear (or tallest for 5-speed / EV) at ~95% redline to reach estAeroVmaxMs
  const sorted = [...params.gearRatios].sort((a, b) => a - b); // ascending: [tallest, ...]
  const topDriveGearRatio =
    sorted.length >= 7 ? sorted[1] : sorted[0];

  const targetRpmAtVmax =
    params.aspiration === 'electric'
      ? params.redlineRpm * 0.94
      : clamp(params.peakPowerRpm * 1.04, params.peakPowerRpm, params.redlineRpm * 0.95);
  const wheelRps = estAeroVmaxMs / (2 * Math.PI * params.wheelRadiusM);
  const rawFinalDrive = (targetRpmAtVmax / 60) / (wheelRps * topDriveGearRatio);

  if (params.aspiration === 'electric') {
    return clamp(Number(rawFinalDrive.toFixed(2)), 6.2, 13.8);
  }
  return clamp(Number(rawFinalDrive.toFixed(2)), 2.55, 4.95);
}

export function createInitialVehicleDriveSimState(spec: VehiclePhysicsSpec): VehicleDriveSimState {
  return {
    speedMs: 0,
    rpm: spec.idleRpm,
    gearNum: 1,
    shiftTimerSec: 0,
    shiftFromGear: 1,
    turboSpool: spec.aspiration === 'petrol_turbo' || spec.aspiration === 'diesel_turbo' ? 0.15 : 1,
    wheelspinPct: 0,
    lastAccelMs2: 0,
    activeSpecKey: `${spec.id}_${spec.hp}_${spec.torqueNm}_${spec.massKg}_${spec.gearboxCategory}_${spec.drive}`,
  };
}

/**
 * Single physical simulation step (`dt` in seconds).
 * Drives both live gameplay (`LiveSceneView`, `DrivingSceneAI`) AND deterministic 0–100 km/h sprint calculation.
 */
export function stepVehicleLongitudinalPhysics(
  state: VehicleDriveSimState,
  spec: VehiclePhysicsSpec,
  controls: VehicleDriveControls,
  rawDt: number
): void {
  const dt = clamp(rawDt, 0.001, 0.05);
  const specKey = `${spec.id}_${spec.hp}_${spec.torqueNm}_${spec.massKg}_${spec.gearboxCategory}_${spec.drive}`;
  if (state.activeSpecKey !== specKey) {
    state.activeSpecKey = specKey;
    state.gearNum = clamp(state.gearNum, 1, spec.gearCount);
    state.rpm = clamp(state.rpm, spec.idleRpm, spec.redlineRpm);
  }

  const surfGrip = controls.surfaceGripMult ?? 1.0;
  const surfDrag = controls.surfaceDragMult ?? 1.0;
  const wxGrip = controls.weatherGripMult ?? 1.0;
  const wxBrake = controls.weatherBrakeMult ?? 1.0;
  const fuelMult = controls.fuelPowerMult ?? 1.0;

  const throttle = controls.engineRunning ? clamp(controls.throttle, 0, 1) : 0;
  const brake = clamp(controls.brake, 0, 1);

  const styleThrottleCurve =
    controls.driveStyle === 'eco'
      ? 0.78
      : controls.driveStyle === 'normal'
      ? 0.94
      : controls.driveStyle === 'sport'
      ? 1.04
      : 1.08;
  const effectiveThrottle = clamp(throttle * styleThrottleCurve, 0, 1);

  // Turbo spool dynamics (petrol_turbo lags slightly at low RPM, diesel spools briskly)
  if (spec.aspiration === 'petrol_turbo' || spec.aspiration === 'diesel_turbo') {
    const rpmSpoolFloor = spec.aspiration === 'diesel_turbo' ? 1250 : 1550;
    const rpmSpoolCeiling = spec.aspiration === 'diesel_turbo' ? 2100 : 2700;
    const rpmFactor = clamp((state.rpm - rpmSpoolFloor) / (rpmSpoolCeiling - rpmSpoolFloor), 0.1, 1);
    const targetSpool = effectiveThrottle > 0.08 ? clamp(0.25 + 0.75 * effectiveThrottle * rpmFactor, 0.15, 1) : 0.08;
    const spoolRate = targetSpool > state.turboSpool ? (spec.aspiration === 'diesel_turbo' ? 4.8 : 3.4) : 2.8;
    state.turboSpool += (targetSpool - state.turboSpool) * Math.min(1, dt * spoolRate);
  } else {
    state.turboSpool = 1.0;
  }

  // Stationary / Park / Neutral / Engine-off handling
  if (!controls.engineRunning || controls.selector === 'P' || controls.selector === 'N') {
    const targetRpm = !controls.engineRunning
      ? 0
      : controls.selector === 'N' || controls.selector === 'P'
      ? spec.idleRpm + effectiveThrottle * (spec.redlineRpm * 0.9 - spec.idleRpm)
      : spec.idleRpm;
    const rpmRate = !controls.engineRunning ? 7.5 : effectiveThrottle > 0.05 ? 8.5 : 5.0;
    state.rpm += (targetRpm - state.rpm) * Math.min(1, dt * rpmRate);

    const fAero = 0.5 * AIR_DENSITY * spec.dragCoeffCdA * state.speedMs * Math.abs(state.speedMs) * surfDrag;
    const fRoll = spec.rollingResistCoeff * spec.massKg * GRAVITY * surfDrag;
    const fBrake = (controls.handbrake || controls.selector === 'P' ? 1.0 : brake) * spec.massKg * 9.8 * wxBrake;
    const decelSign = state.speedMs >= 0 ? -1 : 1;
    const totalResist = Math.abs(fAero) + fRoll + fBrake;
    const dv = (decelSign * totalResist * dt) / spec.massKg;
    if (Math.abs(state.speedMs) <= Math.abs(dv)) {
      state.speedMs = 0;
      state.lastAccelMs2 = 0;
    } else {
      state.speedMs += dv;
      state.lastAccelMs2 = dv / dt;
    }
    state.wheelspinPct = 0;
    state.shiftTimerSec = 0;
    return;
  }

  // Reverse gear (R)
  if (controls.selector === 'R') {
    const revMaxMs = spec.isCommercialHeavy ? 7.2 : 9.8; // ~26..35 km/h reverse
    const revRatio = spec.gearRatios[0] * 1.05;
    if (brake > 0.05 || controls.handbrake) {
      const fBrake = (controls.handbrake ? 1.0 : brake) * spec.massKg * 9.6 * wxBrake;
      const decelSign = state.speedMs <= 0 ? 1 : -1;
      const dv = (decelSign * fBrake * dt) / spec.massKg;
      if (Math.abs(state.speedMs) <= Math.abs(dv)) state.speedMs = 0;
      else state.speedMs += dv;
    } else if (state.speedMs > 0.3) {
      const fBrake = spec.massKg * 8.5 * wxBrake;
      state.speedMs = Math.max(0, state.speedMs - (fBrake * dt) / spec.massKg);
    } else if (effectiveThrottle > 0.02 && Math.abs(state.speedMs) < revMaxMs) {
      const revTorque = getEngineTorqueNmAtRpm(spec, state.rpm, effectiveThrottle, state.turboSpool) * 0.72;
      const wheelF = (revTorque * revRatio * spec.finalDriveRatio * spec.drivetrainEfficiency) / spec.wheelRadiusM;
      const accel = Math.min(4.8, wheelF / spec.massKg);
      state.speedMs = Math.max(-revMaxMs, state.speedMs - accel * dt);
    } else {
      const coast = (0.85 * surfDrag + 0.5) * dt;
      if (Math.abs(state.speedMs) <= coast) state.speedMs = 0;
      else state.speedMs -= Math.sign(state.speedMs) * coast;
    }
    const targetRevRpm = spec.idleRpm + (Math.abs(state.speedMs) / revMaxMs) * (spec.redlineRpm * 0.52) + effectiveThrottle * 520;
    state.rpm += (targetRevRpm - state.rpm) * Math.min(1, dt * 8.5);
    state.gearNum = 1;
    state.wheelspinPct = 0;
    return;
  }

  // Forward gears (D / S)
  // If rolling backward in D, brake smoothly to 0 first
  if (state.speedMs < -0.25 && effectiveThrottle > 0.02) {
    state.speedMs = Math.min(0, state.speedMs + 9.2 * wxBrake * dt);
    state.rpm += (spec.idleRpm + 350 - state.rpm) * Math.min(1, dt * 8);
    return;
  }

  const speedFwd = Math.max(0, state.speedMs);
  const currentGearIdx = clamp(state.gearNum - 1, 0, spec.gearRatios.length - 1);
  const currentRatio = spec.gearRatios[currentGearIdx];
  const totalRatio = currentRatio * spec.finalDriveRatio;

  // Compute wheel-coupled engine RPM
  const wheelRpm = (speedFwd / (2 * Math.PI * spec.wheelRadiusM)) * 60;
  const mechanicalRpm = wheelRpm * totalRatio;

  // Determine upshift/downshift RPM thresholds from drive style & gearbox
  const shiftFactor =
    typeof controls.shiftRpmFactor === 'number'
      ? clamp(controls.shiftRpmFactor, 0.44, 0.96)
      : controls.driveStyle === 'eco'
      ? 0.48
      : controls.driveStyle === 'normal'
      ? 0.64
      : controls.driveStyle === 'sport'
      ? 0.86
      : 0.95;

  // Under heavy/full throttle, even Comfort/Eco kicks down and revs higher
  const throttleDemandFactor =
    effectiveThrottle > 0.85
      ? Math.max(shiftFactor, 0.90)
      : effectiveThrottle > 0.55
      ? Math.max(shiftFactor, 0.72)
      : shiftFactor;

  const upshiftRpm =
    spec.aspiration === 'electric'
      ? spec.redlineRpm * 0.92
      : clamp(
          spec.idleRpm + (spec.redlineRpm - spec.idleRpm) * throttleDemandFactor,
          spec.isDiesel ? 2250 : 2500,
          spec.redlineRpm * 0.965
        );
  const downshiftRpm =
    spec.aspiration === 'electric'
      ? spec.redlineRpm * 0.35
      : effectiveThrottle > 0.72
      ? spec.isDiesel
        ? 2500
        : 3600
      : spec.isDiesel
      ? 1300
      : 1650;

  // Handle shift timer countdown
  if (state.shiftTimerSec > 0) {
    state.shiftTimerSec = Math.max(0, state.shiftTimerSec - dt);
  } else if (spec.gearCount > 1 && spec.gearboxCategory !== 'cvt') {
    // Upshift check
    if (state.gearNum < spec.gearCount && mechanicalRpm >= upshiftRpm && effectiveThrottle > 0.04) {
      state.shiftFromGear = state.gearNum;
      state.gearNum += 1;
      state.shiftTimerSec = spec.shiftDelaySec * (controls.driveStyle === 'race' || controls.driveStyle === 'sport' ? 0.78 : 1.0);
    } else if (state.gearNum > 1 && mechanicalRpm < downshiftRpm) {
      // Only downshift if lower gear stays below 86% redline
      const lowerRatio = spec.gearRatios[state.gearNum - 2] * spec.finalDriveRatio;
      const rpmInLower = wheelRpm * lowerRatio;
      if (rpmInLower < spec.redlineRpm * 0.86) {
        state.shiftFromGear = state.gearNum;
        state.gearNum -= 1;
        state.shiftTimerSec = spec.shiftDelaySec * 0.65;
      }
    }
  }

  const activeGearIdx = clamp(state.gearNum - 1, 0, spec.gearRatios.length - 1);
  const activeRatio =
    spec.gearboxCategory === 'cvt'
      ? clamp(
          ((spec.idleRpm + (spec.redlineRpm - spec.idleRpm) * clamp(effectiveThrottle * 0.88 + 0.12, 0.15, 0.92)) / 60) /
            Math.max(0.8, wheelRpm / 60) /
            spec.finalDriveRatio,
          Math.min(...spec.gearRatios),
          Math.max(...spec.gearRatios)
        )
      : spec.gearRatios[activeGearIdx];
  const activeTotalRatio = activeRatio * spec.finalDriveRatio;

  // Torque converter / clutch slip at low launch speed (< ~18 km/h) so launch builds smoothly without stalling
  const mechRpmActive = wheelRpm * activeTotalRatio;
  const launchSlipBlend = clamp(speedFwd / 5.5, 0, 1);
  const launchStallRpm =
    spec.idleRpm +
    effectiveThrottle * (spec.isDiesel ? 1350 : spec.aspiration === 'electric' ? 900 : 1950);
  const coupledTargetRpm =
    spec.aspiration === 'electric'
      ? clamp(mechRpmActive, 0, spec.redlineRpm)
      : clamp(Math.max(mechRpmActive, launchStallRpm * (1 - launchSlipBlend) + mechRpmActive * launchSlipBlend), spec.idleRpm, spec.redlineRpm);

  // During a gear shift, RPM smoothly drops (upshift) or blips (downshift) toward the new gear's ratio!
  const rpmLerpRate =
    state.shiftTimerSec > 0
      ? spec.gearboxCategory === 'dsg'
        ? 22
        : 12.5
      : 16;
  state.rpm += (coupledTargetRpm - state.rpm) * Math.min(1, dt * rpmLerpRate);

  // Effective engine torque & wheel drive force
  const shiftTorqueCut = state.shiftTimerSec > 0 ? (spec.gearboxCategory === 'dsg' ? 0.25 : 0.0) : 1.0;

  // Speed limiter & redline soft-cut
  const hardLimitKmh = (() => {
    const caps: number[] = [spec.computedTopSpeedKmh + 4];
    if (spec.speedLimiterKmh !== null) caps.push(spec.speedLimiterKmh);
    if (typeof controls.externalSpeedCapKmh === 'number' && controls.externalSpeedCapKmh > 0) {
      caps.push(controls.externalSpeedCapKmh);
    }
    return Math.min(...caps);
  })();
  const speedKmhNow = speedFwd * 3.6;
  const limiterMult =
    speedKmhNow >= hardLimitKmh
      ? 0
      : speedKmhNow > hardLimitKmh - 5
      ? clamp((hardLimitKmh - speedKmhNow) / 5, 0, 1)
      : 1.0;
  const redlineCut =
    state.rpm >= spec.redlineRpm * 0.99 && state.gearNum >= spec.gearCount ? 0 : 1.0;

  const engineTorqueNm =
    getEngineTorqueNmAtRpm(spec, state.rpm, effectiveThrottle, state.turboSpool) *
    fuelMult *
    shiftTorqueCut *
    limiterMult *
    redlineCut;

  // Torque converter multiplication at very low launch speeds in automatic cars
  const converterMult =
    (spec.gearboxCategory === 'auto_old' || spec.gearboxCategory === 'auto_modern') &&
    speedFwd < 4.5 &&
    effectiveThrottle > 0.2
      ? 1.0 + (1 - speedFwd / 4.5) * 0.35
      : 1.0;

  let rawWheelForceN =
    (engineTorqueNm * converterMult * activeTotalRatio * spec.drivetrainEfficiency) / spec.wheelRadiusM;

  // Traction & longitudinal weight transfer
  if (rawWheelForceN > 0) {
    const weightTransferN =
      spec.massKg * clamp(state.lastAccelMs2, -6, 12) * (spec.cgHeightM / spec.wheelbaseM);
    let drivenNormalLoadN: number;
    if (spec.drive === 'AWD') {
      drivenNormalLoadN = spec.massKg * GRAVITY;
    } else if (spec.drive === 'FWD') {
      drivenNormalLoadN = Math.max(
        spec.massKg * GRAVITY * 0.28,
        spec.massKg * GRAVITY * spec.staticDrivenAxleWeightRatio - weightTransferN
      );
    } else {
      drivenNormalLoadN = Math.min(
        spec.massKg * GRAVITY * 0.85,
        spec.massKg * GRAVITY * spec.staticDrivenAxleWeightRatio + weightTransferN
      );
    }
    const maxTractionN = drivenNormalLoadN * spec.tireGripCoeff * surfGrip * wxGrip;
    if (rawWheelForceN > maxTractionN) {
      const excessRatio = (rawWheelForceN - maxTractionN) / Math.max(1, maxTractionN);
      state.wheelspinPct = clamp(excessRatio * 0.65, 0, 1);
      // Traction control keeps 92-96% of peak tire limit except under heavy slip
      rawWheelForceN = maxTractionN * (1 - Math.min(0.12, excessRatio * 0.08));
    } else {
      state.wheelspinPct = Math.max(0, state.wheelspinPct - dt * 4.5);
    }
  } else {
    state.wheelspinPct = 0;
  }

  // Resistive forces: Aerodynamic drag + Rolling resistance + Hydraulic brakes + Speed cap gentle bleed
  const fAeroN = 0.5 * AIR_DENSITY * spec.dragCoeffCdA * speedFwd * speedFwd * surfDrag;
  const fRollN = speedFwd > 0.05 ? spec.rollingResistCoeff * spec.massKg * GRAVITY * surfDrag : 0;
  const fBrakeN =
    (controls.handbrake ? 1.0 : brake) *
    spec.massKg *
    (spec.bodyType === 'supercar' || spec.hp >= 400 ? 11.4 : 9.4) *
    wxBrake *
    (speedFwd > 0.05 ? 1 : 0);

  // If over external speed cap (e.g. off-road grass cap or custom cruise limit), smoothly bleed excess speed
  const overCapBleedN =
    speedKmhNow > hardLimitKmh + 1.5
      ? spec.massKg * clamp((speedKmhNow - hardLimitKmh) * 0.28, 1.5, 8.5)
      : 0;

  // Accounting for ~5% rotational inertia of wheels/flywheel in 1st/2nd gear
  const effectiveInertialMass = spec.massKg * (1 + 0.045 * clamp(activeRatio / 3.5, 0.2, 1.2));
  const netForceN = rawWheelForceN - fAeroN - fRollN - fBrakeN - overCapBleedN;
  const accelMs2 = netForceN / effectiveInertialMass;

  const nextSpeed = speedFwd + accelMs2 * dt;
  if (nextSpeed <= 0 && (brake > 0.05 || controls.handbrake || effectiveThrottle <= 0.02)) {
    state.speedMs = 0;
    state.lastAccelMs2 = 0;
  } else {
    state.speedMs = Math.max(0, nextSpeed);
    state.lastAccelMs2 = accelMs2;
  }
}

const ZERO_TO_HUNDRED_CACHE = new Map<string, number>();

/**
 * Deterministic 0–100 km/h sprint simulator running the exact longitudinal vehicle physics loop.
 */
export function simulateZeroToHundredSec(spec: VehiclePhysicsSpec): number {
  const key = `${spec.hp}_${spec.torqueNm}_${spec.massKg}_${spec.aspiration}_${spec.gearboxCategory}_${spec.drive}_${spec.dragCoeffCdA.toFixed(2)}_${spec.tireGripCoeff.toFixed(2)}`;
  const cached = ZERO_TO_HUNDRED_CACHE.get(key);
  if (cached !== undefined) return cached;

  const targetMs = 100 * KM_PER_HOUR_TO_MS; // 27.7778 m/s
  if (spec.computedTopSpeedKmh < 101) {
    // Extremely heavy/slow vehicles that barely reach 100
    const res = 29.5;
    ZERO_TO_HUNDRED_CACHE.set(key, res);
    return res;
  }

  const state = createInitialVehicleDriveSimState(spec);
  // Pre-build slight launch revs for realistic timed sprint
  state.rpm = spec.aspiration === 'electric' ? 0 : Math.min(spec.redlineRpm * 0.45, spec.idleRpm + 1400);
  if (spec.aspiration === 'petrol_turbo') state.turboSpool = 0.55;

  const dt = 0.02;
  let elapsed = 0;
  while (elapsed < 38 && state.speedMs < targetMs) {
    stepVehicleLongitudinalPhysics(
      state,
      spec,
      {
        throttle: 1.0,
        brake: 0,
        selector: 'S',
        engineRunning: true,
        driveStyle: 'sport',
        shiftRpmFactor: 0.92,
      },
      dt
    );
    elapsed += dt;
  }

  const rounded = Math.round(clamp(elapsed, 1.9, 35.0) * 10) / 10;
  ZERO_TO_HUNDRED_CACHE.set(key, rounded);
  return rounded;
}

const SPEC_CACHE = new Map<string, VehiclePhysicsSpec>();

/**
 * Globally resolves complete realistic physics parameters for ANY showroom model,
 * used car listing, owned car, or raw configuration — including future models.
 */
export function resolveVehiclePhysicsSpec(input: VehiclePhysicsInput): VehiclePhysicsSpec {
  const cfg = input.config ?? input.car?.config ?? input.listing?.config;
  const model = input.model;
  const usedModel = input.usedModel;
  const usedEng = input.usedEngine;

  const brand = cfg?.brand ?? model?.brand ?? usedModel?.brand ?? 'Samochód';
  const modelName = cfg?.modelName ?? model?.model ?? usedModel?.modelName ?? 'Standard';
  const segment = model?.segment ?? usedModel?.tierLabel ?? '';
  const generation = cfg?.generation ?? input.listing?.generation ?? usedModel?.generation;
  const year =
    input.year ??
    input.car?.year ??
    input.listing?.year ??
    parseYearFromText(generation) ??
    2025;

  const bodyType: CarBodyType =
    input.bodyType ?? cfg?.bodyType ?? model?.bodyType ?? usedModel?.bodyType ?? 'sedan';
  const rawDrive: 'FWD' | 'RWD' | 'AWD' =
    input.drive ?? cfg?.drive ?? model?.drive ?? usedModel?.drive ?? 'FWD';
  const drive: 'FWD' | 'RWD' | 'AWD' =
    input.awdDisconnected ?? input.car?.awdDisconnected
      ? 'RWD'
      : rawDrive;

  const chipStage: 0 | 1 | 2 | 3 =
    input.chipTuningStage ?? cfg?.chipTuningStage ?? 0;

  const rawHp =
    input.hp ??
    cfg?.hp ??
    usedEng?.hp ??
    model?.baseHp ??
    130;

  // Apply realistic wear degradation if car technical condition is poor (<75%)
  const techPct = input.techPct ?? input.car?.techPct ?? 100;
  const tireHealthPct = input.tireHealthPct ?? input.car?.tireHealthPct ?? 100;
  const conditionPowerFactor = techPct < 75 ? clamp(0.76 + (techPct / 75) * 0.24, 0.72, 1.0) : 1.0;
  const hp = Math.round(clamp(rawHp * conditionPowerFactor, 45, 1600));

  const fuelType =
    input.fuelType ??
    input.car?.fuelType ??
    input.listing?.fuelType ??
    cfg?.fuelType ??
    model?.fuelType ??
    (usedEng?.fuels?.[0] ?? '');

  const powertrainText = `${cfg?.engineLabel ?? usedEng?.label ?? model?.powertrain ?? ''} ${modelName} ${segment}`;
  const isDeliveryVan = Boolean(
    cfg?.isDeliveryVan ?? model?.isDeliveryVan ?? usedModel?.isDeliveryVan
  );
  const isPassengerVariant = Boolean(
    cfg?.isPassengerVariant ?? model?.isPassengerVariant ?? usedModel?.isPassengerVariant
  );
  const isTruckCatC = Boolean(
    cfg?.isTruckCatC ?? input.car?.isTruckCatC ?? usedModel?.isTruckCatC
  );
  const hasTrailer = Boolean(cfg?.hasTrailer ?? input.car?.hasTrailer);

  const gearboxText =
    input.gearbox ??
    cfg?.gearbox ??
    input.car?.gearbox ??
    input.listing?.gearbox ??
    model?.gearbox ??
    usedEng?.gearboxes?.[0];

  const extraIds = cfg?.extraIds ?? [];
  const installedModIds = cfg?.installedModIds ?? [];
  const gvwKg = cfg?.gvwKg ?? input.car?.gvwKg ?? input.listing?.gvwKg ?? model?.gvwKg;
  const explicitMassKg = input.massKg ?? cfg?.massKg ?? model?.massKg;
  const explicitTorqueNm = input.torqueNm ?? cfg?.torqueNm ?? model?.torqueNm ?? usedEng?.torqueNm;
  const explicitTopSpeed = input.topSpeedKmh ?? cfg?.topSpeedKmh ?? model?.topSpeedKmh;
  const explicitRedline = cfg?.redlineRpm ?? model?.redlineRpm;

  const garageTuning = input.car?.garageTuning;
  const cacheKey = [
    brand,
    modelName,
    year,
    generation || '',
    bodyType,
    drive,
    hp,
    explicitTorqueNm ?? '',
    explicitMassKg ?? '',
    explicitTopSpeed ?? '',
    explicitRedline ?? '',
    fuelType,
    powertrainText,
    gearboxText || '',
    chipStage,
    Math.round(tireHealthPct),
    isDeliveryVan ? 1 : 0,
    isTruckCatC ? 1 : 0,
    hasTrailer ? 1 : 0,
    extraIds.join(','),
    installedModIds.join(','),
    gvwKg ?? '',
    garageTuning ? `${garageTuning.gripBonus}:${garageTuning.suspensionHandlingBonus}:${garageTuning.vmaxUnlocked ? 1 : 0}` : '',
  ].join('|');

  const cached = SPEC_CACHE.get(cacheKey);
  if (cached) return cached;

  const preliminaryIsElectric =
    String(fuelType).toLowerCase().includes('elektr') ||
    powertrainText.toLowerCase().includes('elektrycz');

  const displacementCc = inferDisplacementCc(
    input.displacementCc ?? cfg?.displacementCc ?? usedEng?.displacementCc ?? model?.displacementCc,
    powertrainText,
    hp,
    preliminaryIsElectric
  );

  const aspiration = resolveAspiration({
    explicit: input.aspiration ?? cfg?.aspiration ?? model?.aspiration,
    fuelType: String(fuelType || ''),
    powertrainText,
    hp,
    displacementCc,
    year,
    brand,
    modelName,
  });

  const isElectric = aspiration === 'electric';
  const isDiesel = aspiration === 'diesel_turbo' || aspiration === 'diesel_na';

  const aspirationLabel =
    aspiration === 'electric'
      ? 'Elektryczny BEV'
      : aspiration === 'hybrid'
      ? 'Hybryda'
      : aspiration === 'diesel_turbo'
      ? 'Diesel Turbo'
      : aspiration === 'diesel_na'
      ? 'Diesel wolnossący'
      : aspiration === 'petrol_turbo'
      ? 'Benzyna Turbo'
      : 'Benzyna wolnossąca';

  const { category: gearboxCategory, label: gearboxLabel, gearCount } = resolveGearboxCategory({
    gearboxText,
    powertrainText,
    aspiration,
    brand,
    modelName,
    year,
    hp,
    isDeliveryVan,
    isTruckCatC,
  });

  const massKg = inferMassKg({
    explicitMassKg,
    bodyType,
    brand,
    modelName,
    segment,
    year,
    hp,
    drive,
    aspiration,
    isDeliveryVan,
    isPassengerVariant,
    isTruckCatC,
    hasTrailer,
    gvwKg,
    extraIds,
    installedModIds,
  });

  const torqueNm = Math.round(
    inferPeakTorqueNm({
      explicitTorqueNm,
      hp,
      aspiration,
      displacementCc,
      year,
      chipStage,
    }) * conditionPowerFactor
  );

  const rpmProf = inferRpmProfile({
    aspiration,
    hp,
    displacementCc,
    brand,
    modelName,
    year,
  });
  const redlineRpm = explicitRedline ?? rpmProf.redlineRpm;

  const aeroKit = Boolean(cfg?.aeroBodyKit || extraIds.includes('fer_assetto_fiorano') || extraIds.includes('lam_alleggerita'));
  const dragCoeffCdA = inferCdA({
    bodyType,
    modelName,
    isDeliveryVan,
    isTruckCatC,
    hasTrailer,
    year,
    hp,
    aeroKit,
  });

  const rollingResistCoeff = isTruckCatC
    ? 0.0085
    : bodyType === 'supercar'
    ? 0.0135
    : isDeliveryVan
    ? 0.0125
    : 0.0115;

  const wheelSizeInch = cfg?.wheelSizeInch ?? (bodyType === 'supercar' ? 20 : hp <= 95 ? 15 : 17);
  const wheelRadiusM = clamp(
    isTruckCatC ? 0.51 : bodyType === 'suv' || bodyType === 'boxy_suv' ? 0.37 : 0.305 + (wheelSizeInch - 15) * 0.006,
    0.295,
    0.52
  );

  // Tire grip affected by tire health + vehicle sportiness / Cup 2R / performance tire mods
  const baseTireGrip =
    bodyType === 'supercar' ||
    extraIds.includes('fer_assetto_fiorano') ||
    installedModIds.includes('tires_semi_slick')
      ? 1.24
      : hp >= 340 || model?.series === 'performance'
      ? 1.12
      : hp >= 180
      ? 1.03
      : isTruckCatC || isDeliveryVan
      ? 0.88
      : 0.96;
  const tireHealthFactor = clamp(0.62 + (tireHealthPct / 100) * 0.38, 0.62, 1.0);
  const garageGripBonus = garageTuning
    ? clamp((garageTuning.gripBonus || 0) + (garageTuning.suspensionHandlingBonus || 0) * 0.65, -0.08, 0.35)
    : 0;
  const tireGripCoeff = Number(((baseTireGrip + garageGripBonus) * tireHealthFactor).toFixed(2));

  const { gearRatios, shiftDelaySec, drivetrainEfficiency } = buildGearRatios(
    gearboxCategory,
    gearCount,
    aspiration,
    isDeliveryVan || isTruckCatC
  );

  const finalDriveRatio = calibrateFinalDriveRatio({
    gearRatios,
    wheelRadiusM,
    peakPowerRpm: rpmProf.peakPowerRpm,
    redlineRpm,
    hp,
    massKg,
    dragCoeffCdA,
    rollingResistCoeff,
    drivetrainEfficiency,
    aspiration,
  });

  const rawSpeedLimiterKmh = inferSpeedLimiterKmh({
    explicitTopSpeedKmh: explicitTopSpeed,
    brand,
    modelName,
    series: model?.series,
    bodyType,
    hp,
    aspiration,
    isDeliveryVan,
    isTruckCatC,
    chipStage,
    extraIds,
    installedModIds,
  });
  const speedLimiterKmh = garageTuning?.vmaxUnlocked ? null : rawSpeedLimiterKmh;

  const staticDrivenAxleWeightRatio =
    drive === 'AWD'
      ? 1.0
      : drive === 'FWD'
      ? 0.62
      : bodyType === 'supercar' || brand.toLowerCase() === 'porsche'
      ? 0.58
      : 0.49;

  const cgHeightM =
    isTruckCatC
      ? 1.05
      : bodyType === 'boxy_suv' || isDeliveryVan
      ? 0.72
      : bodyType === 'suv'
      ? 0.63
      : bodyType === 'supercar'
      ? 0.43
      : 0.51;

  const wheelbaseM =
    isTruckCatC ? 4.7 : isDeliveryVan ? 3.55 : bodyType === 'hatchback' ? 2.62 : 2.82;

  const partialSpec: VehiclePhysicsSpec = {
    id: cfg?.modelId ?? model?.id ?? usedModel?.id ?? `${brand}_${modelName}`,
    brand,
    modelName,
    year,
    generation,
    bodyType,
    drive,
    hp,
    torqueNm,
    massKg,
    displacementCc,
    aspiration,
    aspirationLabel,
    gearboxCategory,
    gearboxLabel,
    gearCount,
    gearRatios,
    finalDriveRatio,
    wheelRadiusM,
    drivetrainEfficiency,
    tireGripCoeff,
    dragCoeffCdA,
    rollingResistCoeff,
    cgHeightM,
    wheelbaseM,
    staticDrivenAxleWeightRatio,
    idleRpm: rpmProf.idleRpm,
    peakTorqueRpm: rpmProf.peakTorqueRpm,
    peakPowerRpm: rpmProf.peakPowerRpm,
    redlineRpm,
    shiftDelaySec,
    speedLimiterKmh,
    computedTopSpeedKmh: 0,
    computedZeroToHundredSec: 0,
    isElectric,
    isDiesel,
    isCommercialHeavy: isTruckCatC || isDeliveryVan,
  };

  partialSpec.computedTopSpeedKmh = computeEquilibriumTopSpeedKmh(partialSpec);
  partialSpec.computedZeroToHundredSec = simulateZeroToHundredSec(partialSpec);

  if (SPEC_CACHE.size > 800) {
    SPEC_CACHE.clear();
  }
  SPEC_CACHE.set(cacheKey, partialSpec);
  return partialSpec;
}
