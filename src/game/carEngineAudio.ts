import {
  getAudioChannelGain,
  getAudioSubchannelGain,
  getAudioVolumeSettings,
  subscribeAudioVolumeSettings,
  updateAudioVolumeSettings,
} from './audioSettings';
import { createPsyFilterInsert } from './psychoactiveAudio';
import type { OwnedCar } from './cars';

export type EngineSoundProfileId =
  | 'ev'
  | 'ev_city'
  | 'ev_mid'
  | 'ev_sport'
  | 'hybrid_ecvt'
  | 'hybrid_perf'
  | 'truck_diesel'
  | 'diesel'
  | 'diesel_small'
  | 'diesel_mid'
  | 'diesel_big'
  | 'diesel_v6_v8'
  | 'v8_supercar'
  | 'sport_turbo'
  | 'classic_i4'
  | 'petrol_small'
  | 'petrol_i4'
  | 'petrol_mid'
  | 'petrol_r5'
  | 'petrol_sport'
  | 'petrol_v6'
  | 'petrol_v8'
  | 'petrol_v10_v12'
  | 'moto_2t'
  | 'moto_4t'
  | 'moto_sport'
  | 'moto_ev';

export type PowertrainAudioCategory = 'ev' | 'hybrid' | 'diesel' | 'petrol' | 'moto';
export type CylinderWaveKind =
  | 'diesel'
  | 'i3_small'
  | 'i4'
  | 'r5'
  | 'b6_r6'
  | 'v6'
  | 'v8_cross'
  | 'v10_v12'
  | 'ev_rotor'
  | 'moto_2t';

export type ForcedInductionKind = 'none' | 'na' | 'turbo' | 'biturbo';

export interface VehicleAcousticProfile {
  id: EngineSoundProfileId;
  category: PowertrainAudioCategory;
  waveKind: CylinderWaveKind;
  cylinders: number;
  displacementCc: number;
  hp: number;
  year: number;
  forcedInduction: ForcedInductionKind;
  isLuxuryRefined: boolean;
  isExotic: boolean;
  isTruck: boolean;
  // Base ICE synthesis parameters
  baseHzMin: number;
  baseHzMax: number;
  subMix: number;
  harmRatio: number;
  harmMix: number;
  intakeNoiseMix: number;
  clatterMix: number; // Diesel injection knock 0..1
  turboWhistleMix: number;
  turboHissMix: number;
  filterBaseHz: number;
  filterSpanHz: number;
  driveShaperAmount: number;
  masterLevel: number;
  // Cabin damping & acoustic tuning
  cabinClosedCutoffMult: number;
  idleLopeAmount: number;
  crackleCapable: boolean;
  // EV / Hybrid electric drive parameters
  evBaseHz: number;
  evMaxHz: number;
  evHarmRatio: number;
  evInverterHzMin: number;
  evInverterHzMax: number;
  evMotorLevel: number;
  evSportPunch: number;
  avasGain: number;
  avasBaseHz: number;
  regenGain: number;
  // Hybrid ICE engagement thresholds
  hybridIceThrottleThreshold: number;
  hybridIceSpeedThresholdKmh: number;
}

export interface EngineAudioFrameInput {
  car: OwnedCar;
  engineRunning: boolean;
  speedKmh: number;
  rpm: number;
  maxRpm: number;
  gearbox: 'P' | 'R' | 'N' | 'D' | 'S';
  gearNum: number;
  throttle: number; // 0..1
  braking: boolean;
  driveStyle: 'eco' | 'normal' | 'sport';
  hasDriveModes: boolean;
  exhaustFlapsOpen: boolean;
  inCockpit: boolean;
  viewMode?: 'cockpit' | 'hood' | 'exterior';
  windowsOpen?: boolean;
  inTunnel?: boolean;
  inGarage?: boolean;
  engineTempC?: number; // 10..105 °C
  rainIntensity?: number; // 0..1
  radioActive?: boolean;
  externalVolumeMult?: number; // 0..1 attenuation when listening from outside the car
  skipStarterCrank?: boolean; // true when seamlessly transitioning from driving to parked idle
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function parseDisplacementCc(car: OwnedCar): number {
  const direct = car.displacementCc ?? car.config?.displacementCc ?? car.motoSpec?.displacementCc;
  if (typeof direct === 'number' && direct > 40) return direct;

  const lbl = (car.config?.engineLabel || '').toLowerCase();
  // Match e.g. "1.9 tdi", "13.0l", "2.0", "6.75"
  const m = lbl.match(/(\d+(?:[.,]\d+)?)\s*(?:l\b|tfsi|tsi|tdi|cdi|dci|hdi|jtd|tce|v6|v8|v10|v12|r5|r6|b6|hybrid|e-tech|bluehdi|multijet|ecoboost|skyactiv|d-4d|crdi|boxer|firefly|etech|e:hev|td\b|i\b)?/);
  if (m && m[1]) {
    const val = parseFloat(m[1].replace(',', '.'));
    if (!Number.isNaN(val)) {
      if (val >= 0.6 && val <= 16.5) return Math.round(val * 1000);
      if (val >= 45 && val <= 16500) return Math.round(val);
    }
  }
  const ccMatch = lbl.match(/(\d{3,4})\s*cc/);
  if (ccMatch && ccMatch[1]) {
    return parseInt(ccMatch[1], 10);
  }

  const hp = car.config?.hp || 120;
  if (car.isTruckCatC || car.config?.isTruckCatC) return hp >= 400 ? 12800 : 6900;
  if (hp >= 600) return 5200;
  if (hp >= 420) return 4000;
  if (hp >= 280) return 3000;
  if (hp >= 180) return 2000;
  if (hp >= 120) return 1500;
  return 1200;
}

export function resolveVehicleAcousticProfile(car: OwnedCar): VehicleAcousticProfile {
  const fuel = (car.fuelType || car.config?.fuelType || '').toLowerCase();
  const brand = (car.config?.brand || '').toLowerCase();
  const model = (car.config?.modelName || '').toLowerCase();
  const engineLbl = (car.config?.engineLabel || '').toLowerCase();
  const body = car.config?.bodyType;
  const year = car.year || 2018;
  const baseHp = car.config?.hp || car.motoSpec?.hp || 120;
  const chipStage = car.config?.chipTuningStage ?? 0;
  const exhaustStyle = car.config?.exhaustStyle || 'stock';
  const cc = parseDisplacementCc(car);
  const isTruck = Boolean(car.isTruckCatC || car.config?.isTruckCatC);
  const isVan = Boolean(car.isDeliveryVan || car.config?.isDeliveryVan);
  const isOldGen = year <= 2005;
  const isMidGen = year > 2005 && year <= 2015;
  const isModernGen = year >= 2016;
  const isLuxuryBrand =
    brand.includes('rolls') ||
    brand.includes('mercedes') ||
    brand.includes('bmw') ||
    brand.includes('audi') ||
    brand.includes('maserati');
  const isExoticBrand =
    brand.includes('ferrari') ||
    brand.includes('lamborghini') ||
    brand.includes('porsche') ||
    brand.includes('maserati') ||
    body === 'supercar';

  const exhaustBoost =
    exhaustStyle === 'titanium_quad'
      ? 1.28
      : exhaustStyle === 'performance'
        ? 1.24
        : exhaustStyle === 'sport'
          ? 1.15
          : exhaustStyle === 'sport_muffler'
            ? 1.1
            : exhaustStyle === 'tips'
              ? 1.04
              : 1.0;
  const chipBoost = 1 + chipStage * 0.08;
  const eraRefinement = isOldGen ? 1.14 : isMidGen ? 1.02 : 0.92;
  const closedCabinMult = brand.includes('rolls')
    ? 0.52
    : isLuxuryBrand
      ? 0.72
      : isModernGen
        ? 0.82
        : 0.96;

  // -------------------------------------------------------------------------
  // 0. MOTORCYCLES
  // -------------------------------------------------------------------------
  if (car.motoSpec) {
    const moto = car.motoSpec;
    if (moto.isElectric) {
      return {
        id: 'moto_ev',
        category: 'moto',
        waveKind: 'ev_rotor',
        cylinders: 1,
        displacementCc: 0,
        hp: moto.hp,
        year,
        forcedInduction: 'none',
        isLuxuryRefined: false,
        isExotic: false,
        isTruck: false,
        baseHzMin: 120,
        baseHzMax: 680,
        subMix: 0.08,
        harmRatio: 2.0,
        harmMix: 0.24,
        intakeNoiseMix: 0.1,
        clatterMix: 0,
        turboWhistleMix: 0,
        turboHissMix: 0,
        filterBaseHz: 520,
        filterSpanHz: 2400,
        driveShaperAmount: 0.06,
        masterLevel: 0.14,
        cabinClosedCutoffMult: 1.0,
        idleLopeAmount: 0,
        crackleCapable: false,
        evBaseHz: 115,
        evMaxHz: 760,
        evHarmRatio: 2.0,
        evInverterHzMin: 440,
        evInverterHzMax: 1700,
        evMotorLevel: 0.26,
        evSportPunch: moto.hp >= 40 ? 1.18 : 0.85,
        avasGain: 0.12,
        avasBaseHz: 270,
        regenGain: 0.2,
        hybridIceThrottleThreshold: 1,
        hybridIceSpeedThresholdKmh: 999,
      };
    }
    if (moto.strokeType === '2T') {
      return {
        id: 'moto_2t',
        category: 'moto',
        waveKind: 'moto_2t',
        cylinders: 1,
        displacementCc: cc,
        hp: moto.hp,
        year,
        forcedInduction: 'na',
        isLuxuryRefined: false,
        isExotic: false,
        isTruck: false,
        baseHzMin: 44,
        baseHzMax: 340,
        subMix: 0.18,
        harmRatio: 2.0,
        harmMix: 0.56,
        intakeNoiseMix: 0.26,
        clatterMix: 0.06,
        turboWhistleMix: 0,
        turboHissMix: 0,
        filterBaseHz: 460,
        filterSpanHz: 2200,
        driveShaperAmount: 0.44,
        masterLevel: 0.2,
        cabinClosedCutoffMult: 1.0,
        idleLopeAmount: 0.22,
        crackleCapable: true,
        evBaseHz: 0,
        evMaxHz: 0,
        evHarmRatio: 1,
        evInverterHzMin: 0,
        evInverterHzMax: 0,
        evMotorLevel: 0,
        evSportPunch: 0,
        avasGain: 0,
        avasBaseHz: 0,
        regenGain: 0,
        hybridIceThrottleThreshold: 0,
        hybridIceSpeedThresholdKmh: 0,
      };
    }
    const isSportMoto =
      (moto.motoCategory === 'motorcycle_brand' && (moto.hp >= 65 || cc >= 600)) ||
      moto.hp >= 75 ||
      cc >= 600;
    return {
      id: isSportMoto ? 'moto_sport' : 'moto_4t',
      category: 'moto',
      waveKind: isSportMoto ? 'i4' : 'i3_small',
      cylinders: isSportMoto ? 4 : 1,
      displacementCc: cc,
      hp: moto.hp,
      year,
      forcedInduction: 'na',
      isLuxuryRefined: false,
      isExotic: isSportMoto,
      isTruck: false,
      baseHzMin: isSportMoto ? 42 : 30,
      baseHzMax: isSportMoto ? 420 : 230,
      subMix: isSportMoto ? 0.36 : 0.44,
      harmRatio: isSportMoto ? 2.0 : 1.5,
      harmMix: isSportMoto ? 0.58 : 0.34,
      intakeNoiseMix: isSportMoto ? 0.28 : 0.2,
      clatterMix: 0,
      turboWhistleMix: 0,
      turboHissMix: 0,
      filterBaseHz: isSportMoto ? 440 : 300,
      filterSpanHz: isSportMoto ? 2600 : 1200,
      driveShaperAmount: isSportMoto ? 0.48 : 0.34,
      masterLevel: isSportMoto ? 0.22 : 0.19,
      cabinClosedCutoffMult: 1.0,
      idleLopeAmount: isSportMoto ? 0.12 : 0.18,
      crackleCapable: isSportMoto,
      evBaseHz: 0,
      evMaxHz: 0,
      evHarmRatio: 1,
      evInverterHzMin: 0,
      evInverterHzMax: 0,
      evMotorLevel: 0,
      evSportPunch: 0,
      avasGain: 0,
      avasBaseHz: 0,
      regenGain: 0,
      hybridIceThrottleThreshold: 0,
      hybridIceSpeedThresholdKmh: 0,
    };
  }

  // -------------------------------------------------------------------------
  // 1. ELECTRIC VEHICLES (BEV / FCEV)
  // -------------------------------------------------------------------------
  const explicitDieselLabel =
    fuel === 'diesel' ||
    /\b(tdi|cdi|dci|hdi|jtd|d-4d|crdi|multijet|ecoblue|bluehdi|diesel)\b/.test(engineLbl);
  const explicitHybridLabel =
    fuel === 'hybryda' ||
    /\b(hybrid|hybryd|e-tech|e:hev|phev|mgu-k|e-power|synergy|dynamic force|e-hybrid|revuelto|sf90|296)\b/.test(
      engineLbl
    );
  const isEvFuel =
    fuel === 'elektryczny' ||
    /\b(bev|fcev|elektryczn|ogniwa paliwowe|dual-motor bev|pbv drive|ev\b)\b/.test(engineLbl) ||
    (!explicitDieselLabel &&
      !explicitHybridLabel &&
      !engineLbl.includes('tfsi') &&
      !engineLbl.includes('tsi') &&
      (model.includes('e-tron') ||
        model.includes('taycan') ||
        model.includes('ev6') ||
        model.includes('ev9') ||
        model.includes('edeliver') ||
        model.includes('e-deliver') ||
        model.includes('etge') ||
        model.includes('spectre') ||
        model.includes('bz4x') ||
        model.includes('r5 e-tech') ||
        model.includes('megane e-tech') ||
        model.includes('scenic e-tech') ||
        model.includes('eqa') ||
        model.includes('eqb') ||
        model.includes('eqe') ||
        model.includes('eqs') ||
        model.includes('id.3') ||
        model.includes('id.4') ||
        model.includes('id.5') ||
        model.includes('id.7') ||
        /^i[3457x]\b/.test(model)));

  if (isEvFuel) {
    const isSportEv =
      baseHp >= 420 ||
      model.includes('taycan') ||
      model.includes('e-tron gt') ||
      model.includes('ev6 gt') ||
      model.includes('folgore') ||
      model.includes('amg') ||
      model.includes('m50') ||
      model.includes('m60') ||
      model.includes('m70') ||
      model.includes('rs ');
    const isRollsEv = brand.includes('rolls') || model.includes('spectre');
    const isMidEv = !isSportEv && (baseHp >= 210 || isLuxuryBrand);
    const id: EngineSoundProfileId = isSportEv ? 'ev_sport' : isMidEv ? 'ev_mid' : 'ev_city';
    const powerScale = clamp(0.75 + baseHp / 550, 0.75, 1.35);

    return {
      id,
      category: 'ev',
      waveKind: 'ev_rotor',
      cylinders: isSportEv ? 2 : 1,
      displacementCc: 0,
      hp: baseHp,
      year,
      forcedInduction: 'none',
      isLuxuryRefined: isLuxuryBrand,
      isExotic: isSportEv,
      isTruck,
      baseHzMin: 0,
      baseHzMax: 0,
      subMix: 0,
      harmRatio: 1,
      harmMix: 0,
      intakeNoiseMix: 0,
      clatterMix: 0,
      turboWhistleMix: 0,
      turboHissMix: 0,
      filterBaseHz: isSportEv ? 540 : 420,
      filterSpanHz: isSportEv ? 2400 : 1700,
      driveShaperAmount: isSportEv ? 0.08 : 0.03,
      masterLevel: isRollsEv ? 0.085 : isSportEv ? 0.165 : isMidEv ? 0.128 : 0.118,
      cabinClosedCutoffMult: isRollsEv ? 0.48 : closedCabinMult,
      idleLopeAmount: 0,
      crackleCapable: false,
      evBaseHz: isSportEv ? 88 : isMidEv ? 94 : 108,
      evMaxHz: isSportEv ? 620 : isMidEv ? 490 : 410,
      evHarmRatio: isSportEv ? 1.5 : 2.0,
      evInverterHzMin: isSportEv ? 360 : 420,
      evInverterHzMax: isSportEv ? 1550 : 1250,
      evMotorLevel: (isRollsEv ? 0.42 : isSportEv ? 1.15 : 0.85) * powerScale,
      evSportPunch: isSportEv ? 1.28 : isMidEv ? 0.92 : 0.72,
      avasGain: isRollsEv ? 0.1 : isVan ? 0.22 : 0.18,
      avasBaseHz: isSportEv ? 215 : isMidEv ? 245 : 272,
      regenGain: isSportEv ? 0.24 : 0.18,
      hybridIceThrottleThreshold: 1,
      hybridIceSpeedThresholdKmh: 999,
    };
  }

  // -------------------------------------------------------------------------
  // 2. HEAVY COMMERCIAL TRUCKS (Cat C Diesel)
  // -------------------------------------------------------------------------
  if (isTruck) {
    return {
      id: 'truck_diesel',
      category: 'diesel',
      waveKind: 'diesel',
      cylinders: cc >= 10000 ? 6 : 6,
      displacementCc: cc,
      hp: baseHp,
      year,
      forcedInduction: 'turbo',
      isLuxuryRefined: false,
      isExotic: false,
      isTruck: true,
      baseHzMin: 21,
      baseHzMax: 108,
      subMix: 0.82,
      harmRatio: 1.5,
      harmMix: 0.36,
      intakeNoiseMix: 0.44,
      clatterMix: 0.62 * eraRefinement,
      turboWhistleMix: 0.38 * chipBoost,
      turboHissMix: 0.34,
      filterBaseHz: 185,
      filterSpanHz: 520,
      driveShaperAmount: 0.44,
      masterLevel: 0.25,
      cabinClosedCutoffMult: 0.76,
      idleLopeAmount: 0.14,
      crackleCapable: false,
      evBaseHz: 0,
      evMaxHz: 0,
      evHarmRatio: 1,
      evInverterHzMin: 0,
      evInverterHzMax: 0,
      evMotorLevel: 0,
      evSportPunch: 0,
      avasGain: 0,
      avasBaseHz: 0,
      regenGain: 0,
      hybridIceThrottleThreshold: 0,
      hybridIceSpeedThresholdKmh: 0,
    };
  }

  // -------------------------------------------------------------------------
  // 3. HYBRID POWERTRAINS (HEV / PHEV / Performance Hybrids)
  // Note: Diesel MHEVs use the diesel profiles below (ICE stays primary).
  // -------------------------------------------------------------------------
  if (explicitHybridLabel && !explicitDieselLabel) {
    const isPerfHybrid =
      baseHp >= 320 ||
      isExoticBrand ||
      /\b(v6|v8|v10|v12|mgu-k|sf90|revuelto|296|e-hybrid|m hybrid|biturbo)\b/.test(
        `${model} ${engineLbl}`
      );
    const hasTurbo =
      /\b(turbo|biturbo|twin-turbo|t-gdi|tfsi|tsi|mgu-k|vc-turbo)\b/.test(engineLbl) ||
      isPerfHybrid;
    const isV6Plus = /\b(v6|v8|v10|v12)\b/.test(`${model} ${engineLbl}`);
    const isV8Plus = /\b(v8|v10|v12)\b/.test(`${model} ${engineLbl}`) || baseHp >= 650;

    return {
      id: isPerfHybrid ? 'hybrid_perf' : 'hybrid_ecvt',
      category: 'hybrid',
      waveKind: isV8Plus ? 'v8_cross' : isV6Plus ? 'v6' : 'i4',
      cylinders: isV8Plus ? 8 : isV6Plus ? 6 : 4,
      displacementCc: cc,
      hp: baseHp,
      year,
      forcedInduction: hasTurbo ? 'turbo' : 'na',
      isLuxuryRefined: isLuxuryBrand,
      isExotic: isExoticBrand,
      isTruck: false,
      baseHzMin: isV8Plus ? 38 : isV6Plus ? 36 : 32,
      baseHzMax: isV8Plus ? 310 : isV6Plus ? 255 : 196,
      subMix: isPerfHybrid ? 0.56 : 0.42,
      harmRatio: isV6Plus ? 1.5 : 2.0,
      harmMix: isPerfHybrid ? 0.48 : 0.24,
      intakeNoiseMix: isPerfHybrid ? 0.26 : 0.18,
      clatterMix: 0,
      turboWhistleMix: hasTurbo ? (isPerfHybrid ? 0.24 : 0.12) * chipBoost : 0,
      turboHissMix: hasTurbo ? 0.2 : 0,
      filterBaseHz: isPerfHybrid ? 340 : 250,
      filterSpanHz: isPerfHybrid ? 1750 : 840,
      driveShaperAmount: isPerfHybrid ? 0.5 : 0.22,
      masterLevel: isPerfHybrid ? 0.22 * exhaustBoost : 0.165,
      cabinClosedCutoffMult: closedCabinMult,
      idleLopeAmount: isPerfHybrid ? 0.1 : 0.04,
      crackleCapable: isPerfHybrid,
      evBaseHz: isPerfHybrid ? 86 : 96,
      evMaxHz: isPerfHybrid ? 520 : 390,
      evHarmRatio: isPerfHybrid ? 1.5 : 2.0,
      evInverterHzMin: 400,
      evInverterHzMax: isPerfHybrid ? 1420 : 1180,
      evMotorLevel: isPerfHybrid ? 0.95 : 0.72,
      evSportPunch: isPerfHybrid ? 1.15 : 0.75,
      avasGain: 0.16,
      avasBaseHz: isPerfHybrid ? 225 : 256,
      regenGain: 0.22,
      hybridIceThrottleThreshold: isPerfHybrid ? 0.24 : 0.36,
      hybridIceSpeedThresholdKmh: isPerfHybrid ? 54 : 42,
    };
  }

  // -------------------------------------------------------------------------
  // 4. DIESEL PASSENGER CARS & VANS (1.0–1.5, 1.6–2.0, 2.0–3.0, V6/V8)
  // -------------------------------------------------------------------------
  if (explicitDieselLabel) {
    const isV6V8Diesel =
      /\b(v6|v8)\b/.test(engineLbl) ||
      (cc >= 2950 && (brand.includes('audi') || brand.includes('mercedes') || brand.includes('porsche')));
    const isBiturbo = /\b(biturbo|twinturbo|bi-turbo|twin-turbo)\b/.test(engineLbl);

    if (isV6V8Diesel) {
      return {
        id: 'diesel_v6_v8',
        category: 'diesel',
        waveKind: 'diesel',
        cylinders: engineLbl.includes('v8') ? 8 : 6,
        displacementCc: Math.max(2967, cc),
        hp: baseHp,
        year,
        forcedInduction: isBiturbo ? 'biturbo' : 'turbo',
        isLuxuryRefined: isLuxuryBrand,
        isExotic: false,
        isTruck: false,
        baseHzMin: 26,
        baseHzMax: 152,
        subMix: 0.74,
        harmRatio: 1.5,
        harmMix: 0.36,
        intakeNoiseMix: 0.32,
        clatterMix: 0.36 * eraRefinement,
        turboWhistleMix: 0.26 * chipBoost,
        turboHissMix: 0.24,
        filterBaseHz: 215,
        filterSpanHz: 720,
        driveShaperAmount: 0.38,
        masterLevel: 0.215 * exhaustBoost,
        cabinClosedCutoffMult: closedCabinMult,
        idleLopeAmount: 0.08,
        crackleCapable: false,
        evBaseHz: 0,
        evMaxHz: 0,
        evHarmRatio: 1,
        evInverterHzMin: 0,
        evInverterHzMax: 0,
        evMotorLevel: 0,
        evSportPunch: 0,
        avasGain: 0,
        avasBaseHz: 0,
        regenGain: 0,
        hybridIceThrottleThreshold: 0,
        hybridIceSpeedThresholdKmh: 0,
      };
    }

    if (cc > 2050) {
      // 2.0–3.0L deeper, stronger diesel (2.2 MultiJet, 2.3 dCi, 2.5 CRDi, 3.0 R6 Diesel)
      const isR6 = /\b(r6|3\.0)\b/.test(engineLbl) || cc >= 2800;
      return {
        id: 'diesel_big',
        category: 'diesel',
        waveKind: 'diesel',
        cylinders: isR6 ? 6 : 4,
        displacementCc: cc,
        hp: baseHp,
        year,
        forcedInduction: isBiturbo ? 'biturbo' : 'turbo',
        isLuxuryRefined: isLuxuryBrand,
        isExotic: false,
        isTruck: false,
        baseHzMin: isR6 ? 27 : 29,
        baseHzMax: isR6 ? 162 : 168,
        subMix: 0.68,
        harmRatio: 1.5,
        harmMix: 0.32,
        intakeNoiseMix: 0.3,
        clatterMix: (isR6 ? 0.38 : 0.46) * eraRefinement,
        turboWhistleMix: (isBiturbo ? 0.3 : 0.25) * chipBoost,
        turboHissMix: 0.24,
        filterBaseHz: 225,
        filterSpanHz: 690,
        driveShaperAmount: 0.36,
        masterLevel: (isVan ? 0.215 : 0.205) * exhaustBoost,
        cabinClosedCutoffMult: isVan ? 0.88 : closedCabinMult,
        idleLopeAmount: 0.1,
        crackleCapable: false,
        evBaseHz: 0,
        evMaxHz: 0,
        evHarmRatio: 1,
        evInverterHzMin: 0,
        evInverterHzMax: 0,
        evMotorLevel: 0,
        evSportPunch: 0,
        avasGain: 0,
        avasBaseHz: 0,
        regenGain: 0,
        hybridIceThrottleThreshold: 0,
        hybridIceSpeedThresholdKmh: 0,
      };
    }

    if (cc >= 1550) {
      // 1.6–2.0L characteristic diesel clatter + clear turbo whistle (1.9 TDI, 2.0 TDI, 2.0 CDI)
      const oldPumpeDuse = year <= 2010 || engineLbl.includes('1.9 tdi');
      return {
        id: 'diesel_mid',
        category: 'diesel',
        waveKind: 'diesel',
        cylinders: 4,
        displacementCc: cc,
        hp: baseHp,
        year,
        forcedInduction: isBiturbo ? 'biturbo' : 'turbo',
        isLuxuryRefined: isLuxuryBrand,
        isExotic: false,
        isTruck: false,
        baseHzMin: 31,
        baseHzMax: 174,
        subMix: 0.58,
        harmRatio: 1.5,
        harmMix: 0.28,
        intakeNoiseMix: 0.28,
        clatterMix: (oldPumpeDuse ? 0.64 : 0.48) * eraRefinement,
        turboWhistleMix: (isBiturbo ? 0.3 : 0.25) * chipBoost,
        turboHissMix: 0.22,
        filterBaseHz: 240,
        filterSpanHz: 680,
        driveShaperAmount: 0.34,
        masterLevel: 0.195 * exhaustBoost,
        cabinClosedCutoffMult: closedCabinMult,
        idleLopeAmount: oldPumpeDuse ? 0.12 : 0.08,
        crackleCapable: false,
        evBaseHz: 0,
        evMaxHz: 0,
        evHarmRatio: 1,
        evInverterHzMin: 0,
        evInverterHzMax: 0,
        evMotorLevel: 0,
        evSportPunch: 0,
        avasGain: 0,
        avasBaseHz: 0,
        regenGain: 0,
        hybridIceThrottleThreshold: 0,
        hybridIceSpeedThresholdKmh: 0,
      };
    }

    // 1.0–1.5L Small Diesel: quiet, gentle klekot, calm polite operation
    return {
      id: 'diesel_small',
      category: 'diesel',
      waveKind: 'diesel',
      cylinders: cc <= 1250 ? 3 : 4,
      displacementCc: cc,
      hp: baseHp,
      year,
      forcedInduction: 'turbo',
      isLuxuryRefined: false,
      isExotic: false,
      isTruck: false,
      baseHzMin: 34,
      baseHzMax: 184,
      subMix: 0.42,
      harmRatio: 1.5,
      harmMix: 0.2,
      intakeNoiseMix: 0.2,
      clatterMix: 0.34 * eraRefinement,
      turboWhistleMix: 0.14 * chipBoost,
      turboHissMix: 0.14,
      filterBaseHz: 255,
      filterSpanHz: 620,
      driveShaperAmount: 0.24,
      masterLevel: 0.155 * exhaustBoost,
      cabinClosedCutoffMult: closedCabinMult,
      idleLopeAmount: 0.06,
      crackleCapable: false,
      evBaseHz: 0,
      evMaxHz: 0,
      evHarmRatio: 1,
      evInverterHzMin: 0,
      evInverterHzMax: 0,
      evMotorLevel: 0,
      evSportPunch: 0,
      avasGain: 0,
      avasBaseHz: 0,
      regenGain: 0,
      hybridIceThrottleThreshold: 0,
      hybridIceSpeedThresholdKmh: 0,
    };
  }

  // -------------------------------------------------------------------------
  // 5. PETROL / LPG ENGINES (1.0–1.4, 1.5–1.8, 2.0–2.5, R5, 3.0–4.0, V6, V8, V10/V12)
  // -------------------------------------------------------------------------
  const explicitlyNA =
    /\b(wolnoss|wolnossąc|vvt-i|mpi|skyactiv|vtec|4\.0 boxer|gt3|812|12cilindri|huracan|aventador|f12|458|6\.5 v12|5\.2 v10|4\.7 v8)\b/.test(
      `${model} ${engineLbl}`
    );
  const explicitlyBiturbo = /\b(biturbo|twin-turbo|twinturbo|bi-turbo)\b/.test(engineLbl);
  const explicitlyTurbo =
    explicitlyBiturbo ||
    /\b(turbo|tfsi|tsi|tce|ecoboost|t-gdi|twinpower|kompressor|488|f8|temerario|urus|gt2|911 turbo|e-ts|etsi)\b/.test(
      `${model} ${engineLbl}`
    ) ||
    chipStage > 0;
  const forcedInduction: ForcedInductionKind = explicitlyNA
    ? 'na'
    : explicitlyBiturbo
      ? 'biturbo'
      : explicitlyTurbo
        ? 'turbo'
        : cc <= 1600 && baseHp < 115
          ? 'na'
          : baseHp >= 200
            ? 'turbo'
            : 'na';

  const hasTurbo = forcedInduction === 'turbo' || forcedInduction === 'biturbo';

  // V10 / V12 (Ferrari 812, Lambo Huracan/Aventador/Revuelto, Audi R8, Rolls-Royce V12)
  if (
    /\b(v10|v12|w12)\b/.test(`${model} ${engineLbl}`) ||
    model.includes('812') ||
    model.includes('12cilindri') ||
    model.includes('huracan') ||
    model.includes('aventador') ||
    model.includes('phantom') ||
    model.includes('ghost') ||
    model.includes('cullinan')
  ) {
    const isRollsV12 = brand.includes('rolls');
    const isV10 = /\bv10\b/.test(`${model} ${engineLbl}`) || model.includes('huracan');
    return {
      id: 'petrol_v10_v12',
      category: 'petrol',
      waveKind: 'v10_v12',
      cylinders: isV10 ? 10 : 12,
      displacementCc: Math.max(5200, cc),
      hp: baseHp,
      year,
      forcedInduction: hasTurbo ? forcedInduction : 'na',
      isLuxuryRefined: isRollsV12,
      isExotic: !isRollsV12,
      isTruck: false,
      baseHzMin: isRollsV12 ? 32 : isV10 ? 48 : 52,
      baseHzMax: isRollsV12 ? 210 : isV10 ? 395 : 430,
      subMix: isRollsV12 ? 0.56 : 0.44,
      harmRatio: isV10 ? 1.5 : 2.0,
      harmMix: isRollsV12 ? 0.24 : 0.64,
      intakeNoiseMix: isRollsV12 ? 0.14 : 0.3,
      clatterMix: 0,
      turboWhistleMix: hasTurbo && !isRollsV12 ? 0.16 * chipBoost : 0,
      turboHissMix: hasTurbo && !isRollsV12 ? 0.18 : 0,
      filterBaseHz: isRollsV12 ? 240 : 460,
      filterSpanHz: isRollsV12 ? 780 : 2550,
      driveShaperAmount: isRollsV12 ? 0.18 : 0.56,
      masterLevel: (isRollsV12 ? 0.145 : 0.24) * exhaustBoost,
      cabinClosedCutoffMult: isRollsV12 ? 0.45 : closedCabinMult,
      idleLopeAmount: isRollsV12 ? 0.02 : 0.1,
      crackleCapable: !isRollsV12,
      evBaseHz: 0,
      evMaxHz: 0,
      evHarmRatio: 1,
      evInverterHzMin: 0,
      evInverterHzMax: 0,
      evMotorLevel: 0,
      evSportPunch: 0,
      avasGain: 0,
      avasBaseHz: 0,
      regenGain: 0,
      hybridIceThrottleThreshold: 0,
      hybridIceSpeedThresholdKmh: 0,
    };
  }

  // V8 (AMG 4.0 V8, BMW M5/M8 4.4 V8, Ferrari 458/488/F8, Maserati V8, Porsche Cayenne/Panamera V8, Urus)
  if (
    /\bv8\b/.test(`${model} ${engineLbl}`) ||
    model.includes('458') ||
    model.includes('488') ||
    model.includes('f8') ||
    model.includes('roma') ||
    model.includes('urus') ||
    model.includes('temerario') ||
    (brand.includes('ferrari') && baseHp >= 550) ||
    (baseHp >= 450 && !/\b(v6|b6|r6|boxer)\b/.test(engineLbl))
  ) {
    const isFlatPlane = brand.includes('ferrari') || brand.includes('lamborghini');
    return {
      id: 'petrol_v8',
      category: 'petrol',
      waveKind: isFlatPlane ? 'v10_v12' : 'v8_cross',
      cylinders: 8,
      displacementCc: Math.max(3900, cc),
      hp: baseHp,
      year,
      forcedInduction,
      isLuxuryRefined: isLuxuryBrand,
      isExotic: isExoticBrand,
      isTruck: false,
      baseHzMin: isFlatPlane ? 45 : 36,
      baseHzMax: isFlatPlane ? 360 : 285,
      subMix: isFlatPlane ? 0.46 : 0.68,
      harmRatio: isFlatPlane ? 2.0 : 1.5,
      harmMix: isFlatPlane ? 0.58 : 0.52,
      intakeNoiseMix: 0.26,
      clatterMix: 0,
      turboWhistleMix: hasTurbo ? (explicitlyBiturbo ? 0.22 : 0.16) * chipBoost : 0,
      turboHissMix: hasTurbo ? 0.2 : 0,
      filterBaseHz: isFlatPlane ? 410 : 340,
      filterSpanHz: isFlatPlane ? 2250 : 1780,
      driveShaperAmount: isFlatPlane ? 0.54 : 0.58,
      masterLevel: 0.235 * exhaustBoost,
      cabinClosedCutoffMult: closedCabinMult,
      idleLopeAmount: isFlatPlane ? 0.09 : 0.16,
      crackleCapable: true,
      evBaseHz: 0,
      evMaxHz: 0,
      evHarmRatio: 1,
      evInverterHzMin: 0,
      evInverterHzMax: 0,
      evMotorLevel: 0,
      evSportPunch: 0,
      avasGain: 0,
      avasBaseHz: 0,
      regenGain: 0,
      hybridIceThrottleThreshold: 0,
      hybridIceSpeedThresholdKmh: 0,
    };
  }

  // R5 2.5 TFSI (Audi RS3 / RS Q3 / TT RS)
  if (/\b(r5|2\.5 tfsi)\b/.test(engineLbl) || model.includes('rs3') || model.includes('rs 3') || model.includes('rs q3')) {
    return {
      id: 'petrol_r5',
      category: 'petrol',
      waveKind: 'r5',
      cylinders: 5,
      displacementCc: 2480,
      hp: baseHp,
      year,
      forcedInduction: 'turbo',
      isLuxuryRefined: true,
      isExotic: false,
      isTruck: false,
      baseHzMin: 36,
      baseHzMax: 278,
      subMix: 0.54,
      harmRatio: 1.25,
      harmMix: 0.52,
      intakeNoiseMix: 0.26,
      clatterMix: 0,
      turboWhistleMix: 0.28 * chipBoost,
      turboHissMix: 0.26,
      filterBaseHz: 340,
      filterSpanHz: 1620,
      driveShaperAmount: 0.48,
      masterLevel: 0.22 * exhaustBoost,
      cabinClosedCutoffMult: closedCabinMult,
      idleLopeAmount: 0.12,
      crackleCapable: true,
      evBaseHz: 0,
      evMaxHz: 0,
      evHarmRatio: 1,
      evInverterHzMin: 0,
      evInverterHzMax: 0,
      evMotorLevel: 0,
      evSportPunch: 0,
      avasGain: 0,
      avasBaseHz: 0,
      regenGain: 0,
      hybridIceThrottleThreshold: 0,
      hybridIceSpeedThresholdKmh: 0,
    };
  }

  // V6 (Audi S4/S5/RS4/RS5, Maserati Nettuno/V6, Porsche V6, BMW/MB V6)
  if (/\bv6\b/.test(`${model} ${engineLbl}`) || engineLbl.includes('nettuno')) {
    return {
      id: 'petrol_v6',
      category: 'petrol',
      waveKind: 'v6',
      cylinders: 6,
      displacementCc: Math.max(2900, cc),
      hp: baseHp,
      year,
      forcedInduction,
      isLuxuryRefined: isLuxuryBrand,
      isExotic: isExoticBrand,
      isTruck: false,
      baseHzMin: 36,
      baseHzMax: 274,
      subMix: 0.58,
      harmRatio: 1.5,
      harmMix: 0.48,
      intakeNoiseMix: 0.24,
      clatterMix: 0,
      turboWhistleMix: hasTurbo ? (explicitlyBiturbo ? 0.25 : 0.2) * chipBoost : 0,
      turboHissMix: hasTurbo ? 0.22 : 0,
      filterBaseHz: 330,
      filterSpanHz: 1650,
      driveShaperAmount: 0.46,
      masterLevel: 0.215 * exhaustBoost,
      cabinClosedCutoffMult: closedCabinMult,
      idleLopeAmount: 0.1,
      crackleCapable: baseHp >= 280,
      evBaseHz: 0,
      evMaxHz: 0,
      evHarmRatio: 1,
      evInverterHzMin: 0,
      evInverterHzMax: 0,
      evMotorLevel: 0,
      evSportPunch: 0,
      avasGain: 0,
      avasBaseHz: 0,
      regenGain: 0,
      hybridIceThrottleThreshold: 0,
      hybridIceSpeedThresholdKmh: 0,
    };
  }

  // 3.0–4.0L Sport / Boxer B6 / Inline-6 R6 (Porsche 911/718/GT3, BMW M3/M4/M340i, Supra)
  if (
    cc >= 2750 ||
    /\b(b6|r6|boxer|gt3|911)\b/.test(`${model} ${engineLbl}`) ||
    (brand.includes('porsche') && baseHp >= 290) ||
    (brand.includes('bmw') && baseHp >= 310)
  ) {
    const isBoxer = brand.includes('porsche') || /\b(b6|boxer|911|718|gt3|gt4)\b/.test(`${model} ${engineLbl}`);
    return {
      id: 'petrol_sport',
      category: 'petrol',
      waveKind: 'b6_r6',
      cylinders: 6,
      displacementCc: Math.max(2998, cc),
      hp: baseHp,
      year,
      forcedInduction,
      isLuxuryRefined: isLuxuryBrand,
      isExotic: isBoxer || baseHp >= 380,
      isTruck: false,
      baseHzMin: isBoxer ? 39 : 37,
      baseHzMax: isBoxer && forcedInduction === 'na' ? 335 : 295,
      subMix: 0.54,
      harmRatio: isBoxer ? 1.5 : 2.0,
      harmMix: 0.52,
      intakeNoiseMix: forcedInduction === 'na' ? 0.3 : 0.24,
      clatterMix: 0,
      turboWhistleMix: hasTurbo ? 0.24 * chipBoost : 0,
      turboHissMix: hasTurbo ? 0.22 : 0,
      filterBaseHz: 350,
      filterSpanHz: 1850,
      driveShaperAmount: 0.48,
      masterLevel: 0.22 * exhaustBoost,
      cabinClosedCutoffMult: closedCabinMult,
      idleLopeAmount: 0.1,
      crackleCapable: true,
      evBaseHz: 0,
      evMaxHz: 0,
      evHarmRatio: 1,
      evInverterHzMin: 0,
      evInverterHzMax: 0,
      evMotorLevel: 0,
      evSportPunch: 0,
      avasGain: 0,
      avasBaseHz: 0,
      regenGain: 0,
      hybridIceThrottleThreshold: 0,
      hybridIceSpeedThresholdKmh: 0,
    };
  }

  // 2.0–2.5L Expressive / Sporty 4-Cyl (2.0 TFSI, GTI, R, A45 AMG, 330i, GR Yaris, 2.0 Skyactiv)
  const isHotHatch =
    baseHp >= 205 ||
    /\b(gti|golf r|rs|amg|gr |type r|cupra|s3|clubsport|alpine|a110)\b/.test(`${model} ${engineLbl}`) ||
    (car.config?.trimLevel ?? 0) >= 2 ||
    chipStage > 0 ||
    exhaustStyle !== 'stock';

  if (cc >= 1900 || isHotHatch) {
    return {
      id: 'petrol_mid',
      category: 'petrol',
      waveKind: 'i4',
      cylinders: cc <= 1650 && model.includes('gr yaris') ? 3 : 4,
      displacementCc: cc,
      hp: baseHp,
      year,
      forcedInduction,
      isLuxuryRefined: isLuxuryBrand,
      isExotic: false,
      isTruck: false,
      baseHzMin: 35,
      baseHzMax: isHotHatch ? 258 : 224,
      subMix: isHotHatch ? 0.54 : 0.48,
      harmRatio: 2.0,
      harmMix: isHotHatch ? 0.44 : 0.32,
      intakeNoiseMix: 0.24,
      clatterMix: 0,
      turboWhistleMix: hasTurbo ? (isHotHatch ? 0.25 : 0.16) * chipBoost : 0,
      turboHissMix: hasTurbo ? 0.2 : 0,
      filterBaseHz: isHotHatch ? 310 : 275,
      filterSpanHz: isHotHatch ? 1420 : 1050,
      driveShaperAmount: isHotHatch ? 0.44 : 0.3,
      masterLevel: (isHotHatch ? 0.21 : 0.185) * exhaustBoost,
      cabinClosedCutoffMult: closedCabinMult,
      idleLopeAmount: isHotHatch ? 0.08 : 0.04,
      crackleCapable: isHotHatch,
      evBaseHz: 0,
      evMaxHz: 0,
      evHarmRatio: 1,
      evInverterHzMin: 0,
      evInverterHzMax: 0,
      evMotorLevel: 0,
      evSportPunch: 0,
      avasGain: 0,
      avasBaseHz: 0,
      regenGain: 0,
      hybridIceThrottleThreshold: 0,
      hybridIceSpeedThresholdKmh: 0,
    };
  }

  // 1.5–1.8L Characteristic 4-Cylinder Petrol
  if (cc >= 1450) {
    return {
      id: 'petrol_i4',
      category: 'petrol',
      waveKind: 'i4',
      cylinders: 4,
      displacementCc: cc,
      hp: baseHp,
      year,
      forcedInduction,
      isLuxuryRefined: isLuxuryBrand,
      isExotic: false,
      isTruck: false,
      baseHzMin: 34,
      baseHzMax: 215,
      subMix: 0.44,
      harmRatio: 2.0,
      harmMix: 0.28,
      intakeNoiseMix: 0.22,
      clatterMix: 0,
      turboWhistleMix: hasTurbo ? 0.13 * chipBoost : 0,
      turboHissMix: hasTurbo ? 0.14 : 0,
      filterBaseHz: 265,
      filterSpanHz: 900,
      driveShaperAmount: 0.26,
      masterLevel: 0.175 * exhaustBoost,
      cabinClosedCutoffMult: closedCabinMult,
      idleLopeAmount: 0.04,
      crackleCapable: false,
      evBaseHz: 0,
      evMaxHz: 0,
      evHarmRatio: 1,
      evInverterHzMin: 0,
      evInverterHzMax: 0,
      evMotorLevel: 0,
      evSportPunch: 0,
      avasGain: 0,
      avasBaseHz: 0,
      regenGain: 0,
      hybridIceThrottleThreshold: 0,
      hybridIceSpeedThresholdKmh: 0,
    };
  }

  // 1.0–1.4L Small Petrol: light, calm, relatively quiet (3-cyl 1.0 TSI/TCe or small 4-cyl)
  const isThreeCyl = cc <= 1250 && !engineLbl.includes('1.2 4-cyl');
  return {
    id: 'petrol_small',
    category: 'petrol',
    waveKind: isThreeCyl ? 'i3_small' : 'i4',
    cylinders: isThreeCyl ? 3 : 4,
    displacementCc: cc,
    hp: baseHp,
    year,
    forcedInduction,
    isLuxuryRefined: false,
    isExotic: false,
    isTruck: false,
    baseHzMin: isThreeCyl ? 36 : 33,
    baseHzMax: isThreeCyl ? 225 : 202,
    subMix: 0.34,
    harmRatio: isThreeCyl ? 1.5 : 2.0,
    harmMix: 0.22,
    intakeNoiseMix: 0.18,
    clatterMix: 0,
    turboWhistleMix: hasTurbo ? 0.1 * chipBoost : 0,
    turboHissMix: hasTurbo ? 0.1 : 0,
    filterBaseHz: 250,
    filterSpanHz: 780,
    driveShaperAmount: 0.2,
    masterLevel: 0.145 * exhaustBoost,
    cabinClosedCutoffMult: closedCabinMult,
    idleLopeAmount: isThreeCyl ? 0.06 : 0.03,
    crackleCapable: false,
    evBaseHz: 0,
    evMaxHz: 0,
    evHarmRatio: 1,
    evInverterHzMin: 0,
    evInverterHzMax: 0,
    evMotorLevel: 0,
    evSportPunch: 0,
    avasGain: 0,
    avasBaseHz: 0,
    regenGain: 0,
    hybridIceThrottleThreshold: 0,
    hybridIceSpeedThresholdKmh: 0,
  };
}

export function resolveEngineSoundProfile(car: OwnedCar): EngineSoundProfileId {
  return resolveVehicleAcousticProfile(car).id;
}

function makeWarmSaturationCurve(amount = 0.4): Float32Array<ArrayBuffer> {
  const n = 512;
  const buffer = new ArrayBuffer(n * 4);
  const curve = new Float32Array(buffer);
  const k = 1 + amount * 7.5;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    // Slight quadratic asymmetry enriches even-order engine harmonics
    curve[i] = Math.tanh((x + 0.08 * amount * x * x) * k);
  }
  return curve;
}

function createCylinderPeriodicWave(ctx: AudioContext, kind: CylinderWaveKind): PeriodicWave {
  // Harmonic amplitudes (index 1..12)
  let amps: number[];
  switch (kind) {
    case 'diesel':
      amps = [1.0, 0.72, 0.56, 0.42, 0.28, 0.18, 0.12, 0.08, 0.05];
      break;
    case 'i3_small':
      amps = [1.0, 0.44, 0.62, 0.28, 0.2, 0.12, 0.07];
      break;
    case 'i4':
      amps = [1.0, 0.68, 0.34, 0.25, 0.14, 0.09, 0.05];
      break;
    case 'r5':
      amps = [1.0, 0.58, 0.68, 0.36, 0.46, 0.2, 0.14, 0.08];
      break;
    case 'b6_r6':
      amps = [1.0, 0.54, 0.74, 0.3, 0.24, 0.16, 0.09, 0.05];
      break;
    case 'v6':
      amps = [1.0, 0.64, 0.66, 0.38, 0.26, 0.16, 0.1, 0.06];
      break;
    case 'v8_cross':
      // Deep cross-plane V8 firing order: dominant 1st/2nd order + lumpy odd/even burble harmonics
      amps = [1.0, 0.96, 0.62, 0.68, 0.34, 0.36, 0.2, 0.16, 0.09, 0.06];
      break;
    case 'v10_v12':
      amps = [1.0, 0.66, 0.82, 0.56, 0.44, 0.32, 0.22, 0.14, 0.08];
      break;
    case 'ev_rotor':
      amps = [1.0, 0.22, 0.08, 0.11, 0.04, 0.03];
      break;
    case 'moto_2t':
      amps = [1.0, 0.78, 0.64, 0.48, 0.36, 0.24, 0.16];
      break;
  }
  const real = new Float32Array(amps.length + 1);
  const imag = new Float32Array(amps.length + 1);
  for (let i = 0; i < amps.length; i++) {
    // Alternating phase components prevent harsh peaky clipping
    imag[i + 1] = amps[i] * (i % 3 === 1 ? 0.85 : 1.0);
    real[i + 1] = i % 2 === 1 ? amps[i] * 0.22 : 0;
  }
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

class CarEngineAudioEngine {
  private ctx: AudioContext | null = null;

  // Output & Cabin/Environment Bus
  private masterGain: GainNode | null = null;
  private cabinFilter: BiquadFilterNode | null = null;
  private dryGain: GainNode | null = null;
  private reverbDelayA: DelayNode | null = null;
  private reverbDelayB: DelayNode | null = null;
  private reverbFeedbackA: GainNode | null = null;
  private reverbFeedbackB: GainNode | null = null;
  private reverbDampFilter: BiquadFilterNode | null = null;
  private reverbWetGain: GainNode | null = null;

  // ICE Combustion Chain
  private iceOutGain: GainNode | null = null;
  private iceBodyFilter: BiquadFilterNode | null = null;
  private shaper: WaveShaperNode | null = null;
  private mainOsc: OscillatorNode | null = null;
  private mainGain: GainNode | null = null;
  private subOsc: OscillatorNode | null = null;
  private subGain: GainNode | null = null;
  private harmOsc: OscillatorNode | null = null;
  private harmGain: GainNode | null = null;
  private idleLopeOsc: OscillatorNode | null = null;
  private idleLopeGain: GainNode | null = null;
  private intakeNoiseSrc: AudioBufferSourceNode | null = null;
  private intakeFilter: BiquadFilterNode | null = null;
  private intakeGain: GainNode | null = null;

  // Diesel Clatter (Klekot) Chain
  private clatterNoiseSrc: AudioBufferSourceNode | null = null;
  private clatterFilter: BiquadFilterNode | null = null;
  private clatterVca: GainNode | null = null;
  private clatterPulseOsc: OscillatorNode | null = null;
  private clatterPulseGain: GainNode | null = null;

  // Secondary V8 Cross-Plane Burble / Exhaust Resonance Oscillator
  private v8BurbleOsc: OscillatorNode | null = null;
  private v8BurbleGain: GainNode | null = null;

  // Shared seamless noise buffer (reused for BOV, pops, cold-start bark)
  private noiseBufRef: AudioBuffer | null = null;

  // Turbocharger Chain (Primary + Secondary Biturbo Spool + Intake Hiss)
  private turboOsc: OscillatorNode | null = null;
  private turboOscGain: GainNode | null = null;
  private turboOsc2: OscillatorNode | null = null;
  private turboOsc2Gain: GainNode | null = null;
  private turboHissSrc: AudioBufferSourceNode | null = null;
  private turboHissFilter: BiquadFilterNode | null = null;
  private turboHissGain: GainNode | null = null;

  // Electric / Hybrid / Regen / AVAS Chain
  private evOutGain: GainNode | null = null;
  private evFilter: BiquadFilterNode | null = null;
  private evMotorOsc: OscillatorNode | null = null;
  private evMotorGain: GainNode | null = null;
  private evInverterOsc: OscillatorNode | null = null;
  private evInverterGain: GainNode | null = null;
  private evRegenOsc: OscillatorNode | null = null;
  private evRegenGain: GainNode | null = null;
  private avasOsc1: OscillatorNode | null = null;
  private avasOsc2: OscillatorNode | null = null;
  private avasGain: GainNode | null = null;

  // Road / Tire / Wind Chain
  private roadNoiseSrc: AudioBufferSourceNode | null = null;
  private roadNoiseFilter: BiquadFilterNode | null = null;
  private roadNoiseGain: GainNode | null = null;

  private waveCache = new Map<CylinderWaveKind, PeriodicWave>();

  private isInitialized = false;
  private activeCarId: string | null = null;
  private activeProfile: VehicleAcousticProfile | null = null;

  private lastGearNum = 1;
  private lastGearbox: string = 'D';
  private prevThrottle = 0;
  private prevBoost = 0;
  private lastSpeedKmh = 0;
  private lastRpm = 800;
  private lastPopTimeMs = 0;
  private lastUpshiftTimeMs = 0;
  private lastDownshiftTimeMs = 0;
  private lastBovTimeMs = 0;
  private lastEngineRunning = false;
  private shuttingDownUntilMs = 0;
  private starterBoostUntilMs = 0;

  // Hybrid state machine
  private hybridIceActive = false;
  private hybridIceSwitchCooldownUntilMs = 0;
  private hybridIceBlend = 0; // 0 = pure EV, 1 = ICE running

  // Interactive Garage & 3D Showroom acoustic preview state
  private showroomActive = false;
  private showroomCar: OwnedCar | null = null;
  private showroomPreset: EngineAudioPreviewPreset = 'auto';
  private showroomVenue: 'garage' | 'showroom' = 'garage';
  private showroomRpm = 0;
  private showroomMaxRpm = 7200;
  private showroomBoostBar = 0;
  private showroomThrottle = 0;
  private showroomHoldGas = false;
  private showroomBurstUntilMs = 0;
  private showroomBurstStrength = 1;
  private showroomRafId: number | null = null;
  private showroomLastFrameMs = 0;
  private showroomWarmTempC = 62;
  private showroomPhase: 'off' | 'starting' | 'idle' | 'revving' | 'bov_overrun' = 'off';
  private showroomPhaseUntilMs = 0;
  private showroomListeners = new Set<(snap: ShowroomAudioSnapshot) => void>();

  constructor() {
    subscribeAudioVolumeSettings((s) => {
      if (s.masterMuted || s.masterPct <= 0 || (s.engineMuted && s.ambientMuted)) {
        this.silenceNow();
      }
    });
  }

  public isMuted(): boolean {
    const s = getAudioVolumeSettings();
    return s.masterMuted || s.engineMuted;
  }

  public setMuted(muted: boolean): void {
    updateAudioVolumeSettings({ engineMuted: muted });
    if (muted) {
      this.silenceNow();
    }
  }

  public toggleMute(): boolean {
    const next = !this.isMuted();
    if (!next && getAudioVolumeSettings().masterMuted) {
      updateAudioVolumeSettings({ masterMuted: false, engineMuted: false });
    } else {
      this.setMuted(next);
    }
    return this.isMuted();
  }

  public isHybridIceActive(): boolean {
    return this.hybridIceActive;
  }

  private getWave(ctx: AudioContext, kind: CylinderWaveKind): PeriodicWave {
    let wave = this.waveCache.get(kind);
    if (!wave) {
      wave = createCylinderPeriodicWave(ctx, kind);
      this.waveCache.set(kind, wave);
    }
    return wave;
  }

  private createSeamlessNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = clamp((b0 + b1 + b2 + white * 0.18) * 0.58, -1, 1);
    }
    // Crossfade last 2048 samples with start so looping is 100% seamless
    const fade = Math.min(2048, Math.floor(len * 0.05));
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      data[len - fade + i] = data[len - fade + i] * (1 - t) + data[i] * t;
    }
    return buf;
  }

  private ensureGraph(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return false;

      if (!this.ctx) {
        this.ctx = new Ctx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.isInitialized) return true;

      const ctx = this.ctx;
      const now = ctx.currentTime;

      // Master output + cabin acoustic filter + lightweight dual-delay reverb bus
      this.masterGain = ctx.createGain();
      this.masterGain.gain.setValueAtTime(0, now);

      this.cabinFilter = ctx.createBiquadFilter();
      this.cabinFilter.type = 'lowpass';
      this.cabinFilter.frequency.setValueAtTime(1800, now);
      this.cabinFilter.Q.setValueAtTime(0.75, now);

      this.dryGain = ctx.createGain();
      this.dryGain.gain.setValueAtTime(1.0, now);

      // Lightweight dual early-reflection delay network (zero ConvolverNode CPU cost)
      this.reverbDampFilter = ctx.createBiquadFilter();
      this.reverbDampFilter.type = 'lowpass';
      this.reverbDampFilter.frequency.setValueAtTime(1650, now);

      this.reverbDelayA = ctx.createDelay(0.25);
      this.reverbDelayA.delayTime.setValueAtTime(0.043, now);
      this.reverbDelayB = ctx.createDelay(0.25);
      this.reverbDelayB.delayTime.setValueAtTime(0.079, now);

      this.reverbFeedbackA = ctx.createGain();
      this.reverbFeedbackA.gain.setValueAtTime(0.32, now);
      this.reverbFeedbackB = ctx.createGain();
      this.reverbFeedbackB.gain.setValueAtTime(0.3, now);

      this.reverbWetGain = ctx.createGain();
      this.reverbWetGain.gain.setValueAtTime(0, now);

      this.cabinFilter.connect(this.dryGain);
      this.dryGain.connect(this.masterGain);

      this.cabinFilter.connect(this.reverbDampFilter);
      this.reverbDampFilter.connect(this.reverbDelayA);
      this.reverbDampFilter.connect(this.reverbDelayB);
      this.reverbDelayA.connect(this.reverbFeedbackA);
      this.reverbFeedbackA.connect(this.reverbDelayB);
      this.reverbDelayB.connect(this.reverbFeedbackB);
      this.reverbFeedbackB.connect(this.reverbDelayA);
      this.reverbDelayA.connect(this.reverbWetGain);
      this.reverbDelayB.connect(this.reverbWetGain);
      this.reverbWetGain.connect(this.masterGain);

      const psyEngineIn = createPsyFilterInsert(ctx, ctx.destination);
      this.masterGain.connect(psyEngineIn);

      // -----------------------------------------------------------------------
      // ICE Combustion Core
      // -----------------------------------------------------------------------
      this.iceOutGain = ctx.createGain();
      this.iceOutGain.gain.setValueAtTime(1, now);

      this.iceBodyFilter = ctx.createBiquadFilter();
      this.iceBodyFilter.type = 'lowpass';
      this.iceBodyFilter.frequency.setValueAtTime(600, now);
      this.iceBodyFilter.Q.setValueAtTime(1.1, now);

      this.shaper = ctx.createWaveShaper();
      this.shaper.curve = makeWarmSaturationCurve(0.32);
      // 'none' keeps mobile Android CPU ultra-low with zero audible aliasing at low engine Hz
      this.shaper.oversample = 'none';

      this.shaper.connect(this.iceBodyFilter);
      this.iceBodyFilter.connect(this.iceOutGain);
      this.iceOutGain.connect(this.cabinFilter);

      this.mainOsc = ctx.createOscillator();
      this.mainOsc.setPeriodicWave(this.getWave(ctx, 'i4'));
      this.mainOsc.frequency.setValueAtTime(55, now);
      this.mainGain = ctx.createGain();
      this.mainGain.gain.setValueAtTime(0.45, now);
      this.mainOsc.connect(this.mainGain);
      this.mainGain.connect(this.shaper);
      this.mainOsc.start(now);

      this.subOsc = ctx.createOscillator();
      this.subOsc.type = 'triangle';
      this.subOsc.frequency.setValueAtTime(28, now);
      this.subGain = ctx.createGain();
      this.subGain.gain.setValueAtTime(0.45, now);
      this.subOsc.connect(this.subGain);
      this.subGain.connect(this.shaper);
      this.subOsc.start(now);

      this.harmOsc = ctx.createOscillator();
      this.harmOsc.setPeriodicWave(this.getWave(ctx, 'i4'));
      this.harmOsc.frequency.setValueAtTime(110, now);
      this.harmGain = ctx.createGain();
      this.harmGain.gain.setValueAtTime(0.24, now);
      this.harmOsc.connect(this.harmGain);
      this.harmGain.connect(this.shaper);
      this.harmOsc.start(now);

      // Subtle organic idle lope LFO
      this.idleLopeOsc = ctx.createOscillator();
      this.idleLopeOsc.type = 'sine';
      this.idleLopeOsc.frequency.setValueAtTime(4.2, now);
      this.idleLopeGain = ctx.createGain();
      this.idleLopeGain.gain.setValueAtTime(0.02, now);
      this.idleLopeOsc.connect(this.idleLopeGain);
      this.idleLopeGain.connect(this.mainGain.gain);
      this.idleLopeOsc.start(now);

      // Secondary cross-plane V8 burble & exhaust resonance oscillator
      this.v8BurbleOsc = ctx.createOscillator();
      this.v8BurbleOsc.setPeriodicWave(this.getWave(ctx, 'v8_cross'));
      this.v8BurbleOsc.frequency.setValueAtTime(39, now);
      this.v8BurbleGain = ctx.createGain();
      this.v8BurbleGain.gain.setValueAtTime(0, now);
      this.v8BurbleOsc.connect(this.v8BurbleGain);
      this.v8BurbleGain.connect(this.shaper);
      this.v8BurbleOsc.start(now);

      // Shared seamless 4s pink/brown noise buffer
      const noiseBuf = this.createSeamlessNoiseBuffer(ctx, 4);
      this.noiseBufRef = noiseBuf;

      this.intakeNoiseSrc = ctx.createBufferSource();
      this.intakeNoiseSrc.buffer = noiseBuf;
      this.intakeNoiseSrc.loop = true;
      this.intakeFilter = ctx.createBiquadFilter();
      this.intakeFilter.type = 'bandpass';
      this.intakeFilter.frequency.setValueAtTime(360, now);
      this.intakeFilter.Q.setValueAtTime(1.3, now);
      this.intakeGain = ctx.createGain();
      this.intakeGain.gain.setValueAtTime(0.14, now);
      this.intakeNoiseSrc.connect(this.intakeFilter);
      this.intakeFilter.connect(this.intakeGain);
      this.intakeGain.connect(this.shaper);
      this.intakeNoiseSrc.start(now);

      // -----------------------------------------------------------------------
      // Diesel Clatter (Klekot) Modulator
      // -----------------------------------------------------------------------
      this.clatterNoiseSrc = ctx.createBufferSource();
      this.clatterNoiseSrc.buffer = noiseBuf;
      this.clatterNoiseSrc.loop = true;
      this.clatterFilter = ctx.createBiquadFilter();
      this.clatterFilter.type = 'bandpass';
      this.clatterFilter.frequency.setValueAtTime(1950, now);
      this.clatterFilter.Q.setValueAtTime(2.3, now);
      this.clatterVca = ctx.createGain();
      this.clatterVca.gain.setValueAtTime(0, now);

      this.clatterPulseOsc = ctx.createOscillator();
      this.clatterPulseOsc.type = 'triangle';
      this.clatterPulseOsc.frequency.setValueAtTime(30, now);
      this.clatterPulseGain = ctx.createGain();
      this.clatterPulseGain.gain.setValueAtTime(0, now);
      this.clatterPulseOsc.connect(this.clatterPulseGain);
      this.clatterPulseGain.connect(this.clatterVca.gain);

      this.clatterNoiseSrc.connect(this.clatterFilter);
      this.clatterFilter.connect(this.clatterVca);
      this.clatterVca.connect(this.iceOutGain);
      this.clatterNoiseSrc.start(now);
      this.clatterPulseOsc.start(now);

      // -----------------------------------------------------------------------
      // Turbocharger (Spool Whistle + Intake Hiss)
      // -----------------------------------------------------------------------
      this.turboOsc = ctx.createOscillator();
      this.turboOsc.type = 'sine';
      this.turboOsc.frequency.setValueAtTime(1050, now);
      this.turboOscGain = ctx.createGain();
      this.turboOscGain.gain.setValueAtTime(0, now);
      this.turboOsc.connect(this.turboOscGain);
      this.turboOscGain.connect(this.cabinFilter);
      this.turboOsc.start(now);

      this.turboOsc2 = ctx.createOscillator();
      this.turboOsc2.type = 'triangle';
      this.turboOsc2.frequency.setValueAtTime(1580, now);
      this.turboOsc2Gain = ctx.createGain();
      this.turboOsc2Gain.gain.setValueAtTime(0, now);
      this.turboOsc2.connect(this.turboOsc2Gain);
      this.turboOsc2Gain.connect(this.cabinFilter);
      this.turboOsc2.start(now);

      this.turboHissSrc = ctx.createBufferSource();
      this.turboHissSrc.buffer = noiseBuf;
      this.turboHissSrc.loop = true;
      this.turboHissFilter = ctx.createBiquadFilter();
      this.turboHissFilter.type = 'bandpass';
      this.turboHissFilter.frequency.setValueAtTime(3100, now);
      this.turboHissFilter.Q.setValueAtTime(2.8, now);
      this.turboHissGain = ctx.createGain();
      this.turboHissGain.gain.setValueAtTime(0, now);
      this.turboHissSrc.connect(this.turboHissFilter);
      this.turboHissFilter.connect(this.turboHissGain);
      this.turboHissGain.connect(this.cabinFilter);
      this.turboHissSrc.start(now);

      // -----------------------------------------------------------------------
      // Electric / Hybrid / Regen / AVAS Chain
      // -----------------------------------------------------------------------
      this.evOutGain = ctx.createGain();
      this.evOutGain.gain.setValueAtTime(0, now);
      this.evFilter = ctx.createBiquadFilter();
      this.evFilter.type = 'lowpass';
      this.evFilter.frequency.setValueAtTime(1400, now);
      this.evFilter.Q.setValueAtTime(1.1, now);
      this.evFilter.connect(this.evOutGain);
      this.evOutGain.connect(this.cabinFilter);

      this.evMotorOsc = ctx.createOscillator();
      this.evMotorOsc.setPeriodicWave(this.getWave(ctx, 'ev_rotor'));
      this.evMotorOsc.frequency.setValueAtTime(95, now);
      this.evMotorGain = ctx.createGain();
      this.evMotorGain.gain.setValueAtTime(0.4, now);
      this.evMotorOsc.connect(this.evMotorGain);
      this.evMotorGain.connect(this.evFilter);
      this.evMotorOsc.start(now);

      this.evInverterOsc = ctx.createOscillator();
      this.evInverterOsc.type = 'sine';
      this.evInverterOsc.frequency.setValueAtTime(420, now);
      this.evInverterGain = ctx.createGain();
      this.evInverterGain.gain.setValueAtTime(0.08, now);
      this.evInverterOsc.connect(this.evInverterGain);
      this.evInverterGain.connect(this.evFilter);
      this.evInverterOsc.start(now);

      this.evRegenOsc = ctx.createOscillator();
      this.evRegenOsc.type = 'triangle';
      this.evRegenOsc.frequency.setValueAtTime(320, now);
      this.evRegenGain = ctx.createGain();
      this.evRegenGain.gain.setValueAtTime(0, now);
      this.evRegenOsc.connect(this.evRegenGain);
      this.evRegenGain.connect(this.evFilter);
      this.evRegenOsc.start(now);

      // AVAS pedestrian chord (active 0..30 km/h)
      this.avasOsc1 = ctx.createOscillator();
      this.avasOsc1.type = 'sine';
      this.avasOsc1.frequency.setValueAtTime(240, now);
      this.avasOsc2 = ctx.createOscillator();
      this.avasOsc2.type = 'sine';
      this.avasOsc2.frequency.setValueAtTime(360, now);
      this.avasGain = ctx.createGain();
      this.avasGain.gain.setValueAtTime(0, now);
      this.avasOsc1.connect(this.avasGain);
      this.avasOsc2.connect(this.avasGain);
      this.avasGain.connect(this.cabinFilter);
      this.avasOsc1.start(now);
      this.avasOsc2.start(now);

      // -----------------------------------------------------------------------
      // Road / Tire / Wind Noise
      // -----------------------------------------------------------------------
      this.roadNoiseSrc = ctx.createBufferSource();
      this.roadNoiseSrc.buffer = noiseBuf;
      this.roadNoiseSrc.loop = true;
      this.roadNoiseFilter = ctx.createBiquadFilter();
      this.roadNoiseFilter.type = 'lowpass';
      this.roadNoiseFilter.frequency.setValueAtTime(360, now);
      this.roadNoiseGain = ctx.createGain();
      this.roadNoiseGain.gain.setValueAtTime(0, now);
      this.roadNoiseSrc.connect(this.roadNoiseFilter);
      this.roadNoiseFilter.connect(this.roadNoiseGain);
      this.roadNoiseGain.connect(this.cabinFilter);
      this.roadNoiseSrc.start(now);

      this.isInitialized = true;
      return true;
    } catch {
      return false;
    }
  }

  public unlockFromGesture(): void {
    this.ensureGraph();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private applyProfileTopology(profile: VehicleAcousticProfile): void {
    if (!this.ctx) return;
    const wave = this.getWave(this.ctx, profile.waveKind);
    if (this.mainOsc) this.mainOsc.setPeriodicWave(wave);
    if (this.harmOsc) this.harmOsc.setPeriodicWave(wave);
    if (this.v8BurbleOsc) {
      this.v8BurbleOsc.setPeriodicWave(
        this.getWave(this.ctx, profile.cylinders >= 8 ? 'v8_cross' : profile.waveKind)
      );
    }
    if (this.shaper) this.shaper.curve = makeWarmSaturationCurve(profile.driveShaperAmount);
    if (this.idleLopeOsc) {
      this.idleLopeOsc.frequency.setValueAtTime(
        profile.category === 'diesel' ? 4.8 : profile.cylinders >= 8 ? 5.6 : 3.8,
        this.ctx.currentTime
      );
    }
  }

  public triggerStarterCrank(car?: OwnedCar, engineTempC = 85): void {
    const engineGain = getAudioChannelGain('engine');
    if (engineGain <= 0) return;
    if (!this.ensureGraph() || !this.ctx || !this.masterGain) return;

    const profile = car ? this.resolveProfileWithOverride(car) : this.activeProfile;
    if (!profile) return;

    this.shuttingDownUntilMs = 0;

    if (profile.category === 'ev' || profile.id === 'moto_ev') {
      // Clean EV READY power-on chime (zero starter crank)
      try {
        const now = this.ctx.currentTime;
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc1.type = 'sine';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(440, now);
        osc1.frequency.exponentialRampToValueAtTime(659, now + 0.16);
        osc2.frequency.setValueAtTime(660, now + 0.08);
        osc2.frequency.exponentialRampToValueAtTime(880, now + 0.24);
        g.gain.setValueAtTime(Math.max(0.0005, 0.042 * engineGain), now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc1.connect(g);
        osc2.connect(g);
        g.connect(this.ctx.destination);
        osc1.start(now);
        osc2.start(now + 0.08);
        osc1.stop(now + 0.31);
        osc2.stop(now + 0.31);
      } catch {
        // ignore
      }
      return;
    }

    if (profile.category === 'hybrid') {
      // Hybrids wake silently in EV READY unless cold (<44°C) or perf hybrid
      this.hybridIceActive = engineTempC < 44;
      this.hybridIceBlend = this.hybridIceActive ? 0.6 : 0;
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523, now);
        osc.frequency.setValueAtTime(659, now + 0.08);
        g.gain.setValueAtTime(Math.max(0.0005, 0.036 * engineGain), now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.21);
      } catch {
        // ignore
      }
      if (!this.hybridIceActive) return;
    }

    // ICE Starter Motor Crank (affected by cold temperature & diesel compression)
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const isDiesel = profile.category === 'diesel';
      const isCold = engineTempC < 42;
      const coldFactor = clamp((45 - engineTempC) / 35, 0, 1);

      const pulses = isDiesel ? (isCold ? 5 : 4) : isCold ? 4 : 3;
      const pulseStep = isDiesel ? 0.095 + coldFactor * 0.035 : 0.075 + coldFactor * 0.02;
      const startFreq = isDiesel
        ? profile.isTruck
          ? 42
          : 54
        : profile.cylinders >= 8
          ? 68
          : 78;

      for (let i = 0; i < pulses; i++) {
        const t = now + i * pulseStep;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(startFreq, t);
        osc.frequency.linearRampToValueAtTime(startFreq * 1.28, t + pulseStep * 0.72);
        g.gain.setValueAtTime(Math.max(0.0005, (isDiesel ? 0.062 : 0.048) * engineGain), t);
        g.gain.exponentialRampToValueAtTime(0.004, t + pulseStep * 0.88);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + pulseStep * 0.92);
      }

      // Post-crank ignition flare duration
      this.starterBoostUntilMs = performance.now() + pulses * pulseStep * 1000 + (isCold ? 950 : 450);
    } catch {
      // ignore
    }
  }

  private triggerHybridIceStart(profile: VehicleAcousticProfile): void {
    const engineGain = getAudioChannelGain('engine');
    if (engineGain <= 0 || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(profile.baseHzMin * 1.6, now);
      osc.frequency.exponentialRampToValueAtTime(profile.baseHzMin * 2.4, now + 0.14);
      g.gain.setValueAtTime(Math.max(0.0005, 0.03 * engineGain), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    } catch {
      // ignore
    }
  }

  public triggerEngineShutoff(car?: OwnedCar, engineTempC = 85): void {
    this.lastEngineRunning = false;
    this.prevThrottle = 0;
    this.prevBoost = 0;
    if (getAudioChannelGain('engine') <= 0) {
      this.silenceNow();
      return;
    }
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') {
      this.silenceNow();
      return;
    }

    const profile = car ? resolveVehicleAcousticProfile(car) : this.activeProfile;
    if (!profile) {
      this.silenceNow();
      return;
    }

    const now = this.ctx.currentTime;
    if (profile.category === 'ev' || profile.id === 'moto_ev' || (profile.category === 'hybrid' && !this.hybridIceActive)) {
      // Soft relay power-down for EV / Hybrid in EV mode
      this.hybridIceActive = false;
      this.hybridIceBlend = 0;
      this.shuttingDownUntilMs = performance.now() + 260;
      if (this.evMotorOsc) this.evMotorOsc.frequency.setTargetAtTime(48, now, 0.08);
      if (this.evInverterOsc) this.evInverterOsc.frequency.setTargetAtTime(180, now, 0.06);
      if (this.avasGain) this.avasGain.gain.setTargetAtTime(0, now, 0.04);
      this.masterGain.gain.setTargetAtTime(0, now + 0.03, 0.06);
      return;
    }

    // Realistic ICE rundown (flywheel spin-down + diesel compression shudder)
    const isDiesel = profile.category === 'diesel';
    const rundownSec = isDiesel ? 0.56 : profile.cylinders >= 8 ? 0.62 : 0.48;
    this.shuttingDownUntilMs = performance.now() + rundownSec * 1000;
    this.hybridIceActive = false;
    this.hybridIceBlend = 0;

    if (this.mainOsc) this.mainOsc.frequency.setTargetAtTime(14, now, rundownSec * 0.34);
    if (this.subOsc) this.subOsc.frequency.setTargetAtTime(9, now, rundownSec * 0.34);
    if (this.harmOsc) this.harmOsc.frequency.setTargetAtTime(24, now, rundownSec * 0.34);
    if (this.v8BurbleGain) this.v8BurbleGain.gain.setTargetAtTime(0, now, rundownSec * 0.25);
    if (this.turboOscGain) this.turboOscGain.gain.setTargetAtTime(0, now, 0.12);
    if (this.turboOsc2Gain) this.turboOsc2Gain.gain.setTargetAtTime(0, now, 0.1);
    if (this.turboHissGain) this.turboHissGain.gain.setTargetAtTime(0, now, 0.1);
    if (this.clatterPulseOsc) this.clatterPulseOsc.frequency.setTargetAtTime(11, now, rundownSec * 0.35);
    if (this.clatterVca && isDiesel) {
      // Brief compression shake before stopping
      this.clatterVca.gain.setTargetAtTime(engineTempC < 45 ? 0.18 : 0.12, now, 0.08);
    }
    this.masterGain.gain.setTargetAtTime(0, now + 0.06, rundownSec * 0.3);
  }

  private playUpshiftBrap(profile: VehicleAcousticProfile, sporty: boolean, flapsOpen: boolean): void {
    const engineSub = getAudioSubchannelGain('engine');
    if (engineSub <= 0 || getAudioChannelGain('master') <= 0) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const baseHz = profile.category === 'diesel' ? 95 : sporty || flapsOpen ? 172 : 122;
      osc.frequency.setValueAtTime(baseHz, now);
      osc.frequency.exponentialRampToValueAtTime(46, now + 0.078);
      const vol =
        (profile.category === 'diesel'
          ? 0.025
          : sporty || flapsOpen
            ? 0.075
            : 0.032) * engineSub;
      g.gain.setValueAtTime(Math.max(0.0005, vol), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(g);
      g.connect(this.cabinFilter ?? ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch {
      // ignore
    }
  }

  private playDownshiftBlip(profile: VehicleAcousticProfile, rpmRatio: number, flapsOpen: boolean): void {
    const engineSub = getAudioSubchannelGain('engine');
    if (engineSub <= 0 || getAudioChannelGain('master') <= 0) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.setPeriodicWave(this.getWave(ctx, profile.waveKind));
      const startHz = clamp(profile.baseHzMin + rpmRatio * 90, 48, 220);
      osc.frequency.setValueAtTime(startHz, now);
      osc.frequency.exponentialRampToValueAtTime(startHz * 1.48, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(startHz * 1.15, now + 0.2);
      g.gain.setValueAtTime(Math.max(0.0005, (flapsOpen ? 0.085 : 0.055) * engineSub), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      osc.connect(g);
      g.connect(this.cabinFilter ?? ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    } catch {
      // ignore
    }
  }

  private playTurboBovFlutter(profile: VehicleAcousticProfile, intensity: number): void {
    const engineSub = getAudioSubchannelGain('engine');
    if (engineSub <= 0 || getAudioChannelGain('master') <= 0) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const dest = this.cabinFilter ?? ctx.destination;
      const safeInt = clamp(intensity, 0.25, 1.45);
      const isBiturbo = profile.forcedInduction === 'biturbo';

      // 1. Pressurized Blow-Off Valve air release ("psshhhh") via swept bandpass noise
      if (this.noiseBufRef) {
        const whoosh = ctx.createBufferSource();
        whoosh.buffer = this.noiseBufRef;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.setValueAtTime(isBiturbo ? 2.1 : 1.7, now);
        bp.frequency.setValueAtTime(3900 + safeInt * 1650, now);
        bp.frequency.exponentialRampToValueAtTime(1250, now + 0.34);
        const wg = ctx.createGain();
        wg.gain.setValueAtTime(0.0005, now);
        wg.gain.linearRampToValueAtTime(Math.max(0.001, 0.115 * safeInt * engineSub), now + 0.022);
        wg.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
        whoosh.connect(bp);
        bp.connect(wg);
        wg.connect(dest);
        whoosh.start(now, Math.random() * 1.6, 0.38);
      }

      // 2. Compressor-surge impeller flutter ("stu-tu-tu-tu")
      const chirps = isBiturbo || profile.isExotic || profile.id === 'petrol_r5' ? 5 : 4;
      for (let i = 0; i < chirps; i++) {
        const t = now + i * (0.056 + i * 0.006);
        const decay = Math.pow(0.76, i);

        // Filtered noise puff for mechanical realism
        if (this.noiseBufRef) {
          const puff = ctx.createBufferSource();
          puff.buffer = this.noiseBufRef;
          const pbp = ctx.createBiquadFilter();
          pbp.type = 'bandpass';
          pbp.Q.setValueAtTime(4.2, t);
          const cf = (2400 - i * 260) * (0.92 + safeInt * 0.22);
          pbp.frequency.setValueAtTime(cf, t);
          pbp.frequency.exponentialRampToValueAtTime(cf * 0.68, t + 0.048);
          const pg = ctx.createGain();
          pg.gain.setValueAtTime(Math.max(0.0005, 0.068 * decay * safeInt * engineSub), t);
          pg.gain.exponentialRampToValueAtTime(0.0008, t + 0.054);
          puff.connect(pbp);
          pbp.connect(pg);
          pg.connect(dest);
          puff.start(t, (i * 0.31) % 2.4, 0.06);
        }

        // Harmonic impeller chirp
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = isBiturbo ? 'triangle' : 'sine';
        const f = (1950 - i * 210) * (0.9 + safeInt * 0.24);
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.62, t + 0.048);
        g.gain.setValueAtTime(
          Math.max(0.0005, 0.026 * decay * safeInt * engineSub),
          t
        );
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.052);
        osc.connect(g);
        g.connect(dest);
        osc.start(t);
        osc.stop(t + 0.056);
      }
    } catch {
      // ignore
    }
  }

  private playOverrunCrackle(intensity = 1): void {
    const engineSub = getAudioSubchannelGain('engine');
    if (engineSub <= 0 || getAudioChannelGain('master') <= 0) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const dest = this.cabinFilter ?? ctx.destination;
      const count = intensity > 1.15 ? 5 : 3;
      for (let i = 0; i < count; i++) {
        const delay = i * (0.058 + Math.random() * 0.055);
        const t = now + delay;
        const popScale = Math.max(0.45, 1 - i * 0.14) * Math.min(1.4, intensity);

        // Low exhaust combustion thump
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(145 + Math.random() * 75, t);
        osc.frequency.exponentialRampToValueAtTime(34, t + 0.068);
        g.gain.setValueAtTime(Math.max(0.0005, 0.075 * popScale * engineSub), t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.074);
        osc.connect(g);
        g.connect(dest);
        osc.start(t);
        osc.stop(t + 0.08);

        // Sharp unburned-fuel crackle snap (noise burst)
        if (this.noiseBufRef) {
          const snap = ctx.createBufferSource();
          snap.buffer = this.noiseBufRef;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.Q.setValueAtTime(1.5, t);
          bp.frequency.setValueAtTime(620 + Math.random() * 780, t);
          const sg = ctx.createGain();
          sg.gain.setValueAtTime(Math.max(0.0005, 0.11 * popScale * engineSub), t);
          sg.gain.exponentialRampToValueAtTime(0.001, t + 0.062);
          snap.connect(bp);
          bp.connect(sg);
          sg.connect(dest);
          snap.start(t, Math.random() * 2.2, 0.068);
        }
      }
    } catch {
      // ignore
    }
  }

  public update(input: EngineAudioFrameInput): void {
    const masterGainMult = getAudioChannelGain('master');
    const engineSubMult = getAudioSubchannelGain('engine');
    const ambientSubMult = getAudioSubchannelGain('ambient');
    if (masterGainMult <= 0 || (engineSubMult <= 0 && ambientSubMult <= 0)) {
      this.silenceNow();
      return;
    }
    if (!this.ensureGraph() || !this.ctx) return;

    const ctx = this.ctx;
    if (ctx.state !== 'running') {
      ctx.resume().catch(() => {});
      return;
    }

    const profile = this.resolveProfileWithOverride(input.car);
    if (
      this.activeCarId !== input.car.id ||
      !this.activeProfile ||
      this.activeProfile.id !== profile.id ||
      this.activeProfile.waveKind !== profile.waveKind ||
      this.activeProfile.forcedInduction !== profile.forcedInduction
    ) {
      this.activeCarId = input.car.id;
      this.activeProfile = profile;
      this.lastGearNum = input.gearNum;
      this.lastGearbox = input.gearbox;
      this.hybridIceActive = profile.category === 'hybrid' ? (input.engineTempC ?? 85) < 44 : profile.category !== 'ev';
      this.hybridIceBlend = this.hybridIceActive ? 1 : 0;
      this.applyProfileTopology(profile);
    }

    const now = ctx.currentTime;
    const nowMs = performance.now();
    const engineTempC = clamp(input.engineTempC ?? 86, 5, 108);

    if (!input.engineRunning) {
      if (this.lastEngineRunning) {
        this.triggerEngineShutoff(input.car, engineTempC);
        return;
      }
      if (nowMs < this.shuttingDownUntilMs) {
        return;
      }
      this.silenceNow();
      return;
    }

    this.shuttingDownUntilMs = 0;

    if (!this.lastEngineRunning) {
      this.lastEngineRunning = true;
      if (!input.skipStarterCrank) {
        this.triggerStarterCrank(input.car, engineTempC);
      }
    }

    const effectiveMode: 'eco' | 'normal' | 'sport' =
      input.gearbox === 'S'
        ? 'sport'
        : input.hasDriveModes
          ? input.driveStyle
          : 'normal';

    const isSport = effectiveMode === 'sport';
    const isEco = effectiveMode === 'eco';
    const flapsOpen = input.exhaustFlapsOpen && input.hasDriveModes;
    const throttle = clamp(input.throttle, 0, 1);
    const absSpeedKmh = Math.abs(input.speedKmh);

    const maxRpm = Math.max(4000, input.maxRpm || 7000);
    const rpmClamped = clamp(input.rpm, 0, maxRpm * 1.06);
    const rpmRatio = clamp(rpmClamped / maxRpm, 0, 1);
    const speedRatio = clamp(absSpeedKmh / 240, 0, 1);

    // Cold engine thermal state (0 = fully warmed >= 80°C, 1 = icy cold <= 20°C)
    const coldness = clamp((80 - engineTempC) / 60, 0, 1);
    const starterFlareActive = nowMs < this.starterBoostUntilMs;

    // -------------------------------------------------------------------------
    // Hybrid Powertrain EV <-> ICE State Machine
    // -------------------------------------------------------------------------
    if (profile.category === 'hybrid') {
      const wantIceOn =
        isSport ||
        engineTempC < 44 ||
        throttle > profile.hybridIceThrottleThreshold ||
        absSpeedKmh > profile.hybridIceSpeedThresholdKmh ||
        ((input.gearbox === 'P' || input.gearbox === 'N') && throttle > 0.14);

      const canTurnIceOff =
        !isSport &&
        engineTempC >= 48 &&
        throttle < Math.max(0.08, profile.hybridIceThrottleThreshold - 0.16) &&
        absSpeedKmh < Math.max(18, profile.hybridIceSpeedThresholdKmh - 12);

      if (!this.hybridIceActive && wantIceOn && nowMs > this.hybridIceSwitchCooldownUntilMs) {
        this.hybridIceActive = true;
        this.hybridIceSwitchCooldownUntilMs = nowMs + 1400;
        this.triggerHybridIceStart(profile);
      } else if (this.hybridIceActive && canTurnIceOff && nowMs > this.hybridIceSwitchCooldownUntilMs) {
        this.hybridIceActive = false;
        this.hybridIceSwitchCooldownUntilMs = nowMs + 1400;
      }

      const targetBlend = this.hybridIceActive ? 1 : 0;
      this.hybridIceBlend += (targetBlend - this.hybridIceBlend) * 0.085;
    } else if (profile.category === 'ev' || profile.id === 'moto_ev') {
      this.hybridIceActive = false;
      this.hybridIceBlend = 0;
    } else {
      this.hybridIceActive = true;
      this.hybridIceBlend = 1;
    }

    const iceActiveBlend = this.hybridIceBlend;
    const isPureEvAudio = profile.category === 'ev' || profile.id === 'moto_ev';
    const hasElectricComponent = isPureEvAudio || profile.category === 'hybrid';

    // -------------------------------------------------------------------------
    // Shift Events, Downshift Blips, Turbo BOV & Overrun Crackle
    // -------------------------------------------------------------------------
    if (!isPureEvAudio && iceActiveBlend > 0.45) {
      if (
        input.gearbox === this.lastGearbox &&
        (input.gearbox === 'D' || input.gearbox === 'S') &&
        input.gearNum > this.lastGearNum &&
        throttle > 0.2 &&
        nowMs - this.lastUpshiftTimeMs > 280
      ) {
        this.lastUpshiftTimeMs = nowMs;
        this.playUpshiftBrap(profile, isSport, flapsOpen);
      } else if (
        input.gearbox === this.lastGearbox &&
        (input.gearbox === 'D' || input.gearbox === 'S') &&
        input.gearNum < this.lastGearNum &&
        (isSport || flapsOpen) &&
        absSpeedKmh > 25 &&
        nowMs - this.lastDownshiftTimeMs > 340
      ) {
        this.lastDownshiftTimeMs = nowMs;
        this.playDownshiftBlip(profile, rpmRatio, flapsOpen);
      }

      // Overrun pops & bangs on high-RPM throttle lift-off for capable sport cars
      if (
        profile.crackleCapable &&
        this.prevThrottle > 0.36 &&
        throttle <= 0.05 &&
        rpmRatio > 0.52 &&
        (isSport || flapsOpen) &&
        nowMs - this.lastPopTimeMs > 460
      ) {
        this.lastPopTimeMs = nowMs;
        this.playOverrunCrackle(flapsOpen ? 1.25 : 0.9);
      }
    }

    // Turbo boost calculation & BOV flutter on lift-off
    const currentBoost =
      profile.turboWhistleMix > 0 && iceActiveBlend > 0.35
        ? clamp((rpmRatio - 0.19) * (0.28 + throttle * 0.96), 0, 1)
        : 0;
    if (
      profile.turboWhistleMix > 0 &&
      profile.category === 'petrol' &&
      this.prevBoost > 0.42 &&
      throttle <= 0.06 &&
      nowMs - this.lastBovTimeMs > 520
    ) {
      this.lastBovTimeMs = nowMs;
      this.playTurboBovFlutter(profile, this.prevBoost);
    }

    this.lastGearNum = input.gearNum;
    this.lastGearbox = input.gearbox;
    this.prevThrottle = throttle;
    this.prevBoost = currentBoost;

    // -------------------------------------------------------------------------
    // Acoustic View, Windows Damping & Garage/Tunnel Reverb
    // -------------------------------------------------------------------------
    const viewMode: 'cockpit' | 'hood' | 'exterior' =
      input.viewMode ?? (input.inCockpit ? 'cockpit' : 'exterior');
    const isInterior = viewMode === 'cockpit';
    const windowsOpen = Boolean(input.windowsOpen);
    const inTunnel = Boolean(input.inTunnel);
    const inGarage = Boolean(input.inGarage);
    const isEnclosed = inTunnel || inGarage;

    const smoothTc = 0.036;
    const modeGainMult = isSport ? 1.24 : isEco ? 0.76 : 1.0;
    const flapMult = flapsOpen ? 1.22 : 1.0;
    const radioDuck = input.radioActive ? 0.78 : 1.0;
    const techCondition = clamp(input.car.techPct ?? 100, 20, 100);
    const wearNoiseBoost = techCondition < 62 ? 1 + (62 - techCondition) / 90 : 1;

    // Cabin damping & exterior presence
    const externalVolumeMult = clamp(input.externalVolumeMult ?? 1, 0, 1);
    const viewPresence = isInterior ? (windowsOpen ? 1.06 : 0.92) : viewMode === 'hood' ? 1.02 : 0.88;
    const coldRoughness = 1 + coldness * (profile.category === 'diesel' ? 0.24 : 0.14);

    // -------------------------------------------------------------------------
    // 1. Update ICE Layers
    // -------------------------------------------------------------------------
    if (!isPureEvAudio && iceActiveBlend > 0.01) {
      const modePitchBoost = isSport ? 1.05 : isEco ? 0.94 : 1.0;
      const coldIdleBoost = starterFlareActive ? 1.22 : 1 + coldness * 0.09 * (1 - clamp(rpmRatio * 2.5, 0, 1));
      const mainHz =
        (profile.baseHzMin + Math.pow(rpmRatio, 0.91) * (profile.baseHzMax - profile.baseHzMin)) *
        modePitchBoost *
        coldIdleBoost;

      if (this.mainOsc && this.subOsc && this.harmOsc) {
        this.mainOsc.frequency.setTargetAtTime(Math.max(18, mainHz), now, smoothTc);
        this.subOsc.frequency.setTargetAtTime(Math.max(14, mainHz * 0.5), now, smoothTc);
        this.harmOsc.frequency.setTargetAtTime(
          Math.max(28, mainHz * profile.harmRatio),
          now,
          smoothTc
        );
      }
      if (this.v8BurbleOsc && this.v8BurbleGain) {
        if (profile.waveKind === 'v8_cross' || profile.cylinders >= 8) {
          // Slight cross-plane bank offset creates unmistakable lumpy V8 rumble & exhaust growl
          const bankRatio = profile.waveKind === 'v8_cross' ? 0.746 : 0.992;
          this.v8BurbleOsc.frequency.setTargetAtTime(Math.max(18, mainHz * bankRatio), now, smoothTc);
          const burbleLevel =
            (profile.waveKind === 'v8_cross' ? 0.34 : 0.16) *
            (flapsOpen || isSport ? 1.28 : 1.0) *
            (0.75 + throttle * 0.45);
          this.v8BurbleGain.gain.setTargetAtTime(burbleLevel, now, smoothTc);
        } else {
          this.v8BurbleGain.gain.setTargetAtTime(0, now, 0.05);
        }
      }

      const loadBoost = 1 + throttle * 0.48;
      if (this.mainGain && this.subGain && this.harmGain && this.intakeGain && this.iceOutGain) {
        this.mainGain.gain.setTargetAtTime(0.45 * loadBoost, now, smoothTc);
        this.subGain.gain.setTargetAtTime(
          profile.subMix * (flapsOpen || isSport ? 1.2 : 1.0) * (1 + throttle * 0.26),
          now,
          smoothTc
        );
        this.harmGain.gain.setTargetAtTime(
          profile.harmMix * (isSport ? 1.32 : isEco ? 0.68 : 1.0) * (0.72 + throttle * 0.52),
          now,
          smoothTc
        );
        this.intakeGain.gain.setTargetAtTime(
          profile.intakeNoiseMix * wearNoiseBoost * (0.45 + throttle * 0.78 + rpmRatio * 0.35),
          now,
          smoothTc
        );
        this.iceOutGain.gain.setTargetAtTime(iceActiveBlend * engineSubMult, now, 0.045);
      }

      if (this.idleLopeGain) {
        const idleOnly = 1 - clamp(rpmRatio * 3.2, 0, 1);
        this.idleLopeGain.gain.setTargetAtTime(
          profile.idleLopeAmount * idleOnly * coldRoughness,
          now,
          0.08
        );
      }

      if (this.intakeFilter) {
        this.intakeFilter.frequency.setTargetAtTime(
          240 + rpmRatio * 1250 + throttle * 520,
          now,
          smoothTc
        );
      }

      // Diesel Clatter (Klekot): loudest at cold start & idle, rhythmic firing pulse
      if (this.clatterVca && this.clatterPulseOsc && this.clatterPulseGain && this.clatterFilter) {
        if (profile.clatterMix > 0) {
          const coldClatterMult = 1 + coldness * 0.68;
          const clatterIdleWeight = 1.0 - rpmRatio * 0.34;
          const clatterLevel =
            profile.clatterMix *
            coldClatterMult *
            clatterIdleWeight *
            wearNoiseBoost *
            (0.68 + throttle * 0.35) *
            iceActiveBlend *
            engineSubMult;
          this.clatterFilter.frequency.setTargetAtTime(
            (profile.isTruck ? 1480 : 1920) + coldness * 420 + throttle * 260,
            now,
            0.05
          );
          this.clatterPulseOsc.frequency.setTargetAtTime(
            Math.max(18, mainHz * (profile.isTruck ? 0.9 : 1.0)),
            now,
            smoothTc
          );
          this.clatterVca.gain.setTargetAtTime(clatterLevel * 0.14, now, 0.04);
          this.clatterPulseGain.gain.setTargetAtTime(clatterLevel * 0.16, now, 0.04);
        } else {
          this.clatterVca.gain.setTargetAtTime(0, now, 0.04);
          this.clatterPulseGain.gain.setTargetAtTime(0, now, 0.04);
        }
      }

      // ICE Body Filter
      if (this.iceBodyFilter) {
        const modeFilterMult = isSport ? 1.4 : isEco ? 0.68 : 1.0;
        const flapFilterMult = flapsOpen ? 1.28 : 1.0;
        const coldFilterAdd = coldness * (profile.category === 'diesel' ? 140 : 190);
        const iceCutoff =
          (profile.filterBaseHz +
            coldFilterAdd +
            (rpmRatio * 0.72 + throttle * 0.28) * profile.filterSpanHz) *
          modeFilterMult *
          flapFilterMult;
        this.iceBodyFilter.frequency.setTargetAtTime(
          clamp(iceCutoff, 160, 5200),
          now,
          smoothTc
        );
        this.iceBodyFilter.Q.setTargetAtTime(
          isSport || flapsOpen ? 1.85 : 1.1,
          now,
          0.05
        );
      }

      // Turbocharger Whistle (Primary + Secondary Biturbo Spool) & Intake Hiss
      if (this.turboOsc && this.turboOscGain && this.turboHissFilter && this.turboHissGain) {
        if (profile.turboWhistleMix > 0) {
          const isBiturbo = profile.forcedInduction === 'biturbo';
          const turboSpool = Math.pow(currentBoost, 0.85) * (isSport ? 1.28 : 1.0);
          const turboHz = 960 + currentBoost * 2750 + rpmRatio * 1020;
          this.turboOsc.frequency.setTargetAtTime(turboHz, now, 0.055);
          this.turboOscGain.gain.setTargetAtTime(
            profile.turboWhistleMix * turboSpool * (isBiturbo ? 0.088 : 0.078) * iceActiveBlend * engineSubMult,
            now,
            0.055
          );
          if (this.turboOsc2 && this.turboOsc2Gain) {
            // Second harmonic turbine blade whistle — unmistakable twin-turbo spool depth
            const secondHz = isBiturbo ? turboHz * 1.49 : turboHz * 2.02;
            this.turboOsc2.frequency.setTargetAtTime(secondHz, now, 0.055);
            this.turboOsc2Gain.gain.setTargetAtTime(
              profile.turboWhistleMix *
                turboSpool *
                (isBiturbo ? 0.036 : 0.018) *
                iceActiveBlend *
                engineSubMult,
              now,
              0.055
            );
          }
          this.turboHissFilter.frequency.setTargetAtTime(
            2300 + currentBoost * 2150,
            now,
            0.055
          );
          this.turboHissGain.gain.setTargetAtTime(
            profile.turboHissMix * turboSpool * (isBiturbo ? 0.085 : 0.07) * iceActiveBlend * engineSubMult,
            now,
            0.055
          );
        } else {
          this.turboOscGain.gain.setTargetAtTime(0, now, 0.05);
          if (this.turboOsc2Gain) this.turboOsc2Gain.gain.setTargetAtTime(0, now, 0.05);
          this.turboHissGain.gain.setTargetAtTime(0, now, 0.05);
        }
      }
    } else {
      // Pure EV or Hybrid gliding silently in EV mode: mute ICE/clatter/turbo cleanly
      if (this.iceOutGain) this.iceOutGain.gain.setTargetAtTime(0, now, 0.045);
      if (this.v8BurbleGain) this.v8BurbleGain.gain.setTargetAtTime(0, now, 0.04);
      if (this.clatterVca) this.clatterVca.gain.setTargetAtTime(0, now, 0.04);
      if (this.clatterPulseGain) this.clatterPulseGain.gain.setTargetAtTime(0, now, 0.04);
      if (this.turboOscGain) this.turboOscGain.gain.setTargetAtTime(0, now, 0.04);
      if (this.turboOsc2Gain) this.turboOsc2Gain.gain.setTargetAtTime(0, now, 0.04);
      if (this.turboHissGain) this.turboHissGain.gain.setTargetAtTime(0, now, 0.04);
    }

    // -------------------------------------------------------------------------
    // 2. Update Electric Motor, Inverter, Regen & AVAS Layers
    // -------------------------------------------------------------------------
    if (hasElectricComponent && this.evOutGain && this.evMotorOsc && this.evMotorGain && this.evInverterOsc && this.evInverterGain && this.evRegenOsc && this.evRegenGain && this.evFilter && this.avasOsc1 && this.avasOsc2 && this.avasGain) {
      const evDriveWeight = isPureEvAudio ? 1.0 : clamp(1.0 - iceActiveBlend * 0.62, 0.38, 1.0);
      const evAccelLoad = throttle * (isSport ? 1.25 : 0.95);
      const isRegenActive =
        absSpeedKmh > 6 && (input.braking || (throttle < 0.04 && absSpeedKmh > 12));
      const decelRate = clamp((this.lastSpeedKmh - input.speedKmh) * 0.5, 0, 1);
      const regenIntensity = isRegenActive
        ? clamp((input.braking ? 0.65 : 0.3) + decelRate * 0.35, 0, 1) * clamp(absSpeedKmh / 40, 0.25, 1)
        : 0;

      // Motor whine rises linearly with wheel speed & load
      const motorHz =
        profile.evBaseHz +
        Math.pow(speedRatio, 0.85) * (profile.evMaxHz - profile.evBaseHz) * (isSport ? 1.08 : 1.0);
      this.evMotorOsc.frequency.setTargetAtTime(Math.max(40, motorHz), now, 0.04);
      const standbyHum = absSpeedKmh < 1.2 ? 0.09 : 0.28 + speedRatio * 0.55 + evAccelLoad * 0.42;
      this.evMotorGain.gain.setTargetAtTime(
        standbyHum * profile.evMotorLevel * profile.evSportPunch * 0.48,
        now,
        0.045
      );

      // Inverter PWM tone (subtle high-tech power electronics hum under torque)
      const invHz = profile.evInverterHzMin + speedRatio * (profile.evInverterHzMax - profile.evInverterHzMin);
      this.evInverterOsc.frequency.setTargetAtTime(invHz, now, 0.05);
      this.evInverterGain.gain.setTargetAtTime(
        (0.015 + evAccelLoad * 0.09 + regenIntensity * 0.06) * profile.evSportPunch,
        now,
        0.05
      );

      // Regenerative braking pitch
      this.evRegenOsc.frequency.setTargetAtTime(
        clamp(180 + speedRatio * 480, 140, 660),
        now,
        0.05
      );
      this.evRegenGain.gain.setTargetAtTime(
        regenIntensity * profile.regenGain * 0.28,
        now,
        0.05
      );

      // Filter brightness for EV powertrain
      this.evFilter.frequency.setTargetAtTime(
        clamp(profile.filterBaseHz + speedRatio * profile.filterSpanHz + evAccelLoad * 600, 320, 4200),
        now,
        0.045
      );

      // AVAS pedestrian warning (0.8 .. 30 km/h)
      if (absSpeedKmh >= 0.7 && absSpeedKmh <= 32 && (!profile.category || isPureEvAudio || !this.hybridIceActive)) {
        const avasEnv =
          absSpeedKmh < 4
            ? (absSpeedKmh - 0.7) / 3.3
            : absSpeedKmh > 22
              ? clamp((32 - absSpeedKmh) / 10, 0, 1)
              : 1;
        const speedNorm28 = clamp(absSpeedKmh / 28, 0, 1);
        const f1 = profile.avasBaseHz + speedNorm28 * 68;
        this.avasOsc1.frequency.setTargetAtTime(f1, now, 0.06);
        this.avasOsc2.frequency.setTargetAtTime(f1 * 1.498, now, 0.06);
        // AVAS is primarily heard outside / through open windows
        const avasCabinScale = isInterior && !windowsOpen ? 0.24 : 0.78;
        this.avasGain.gain.setTargetAtTime(
          avasEnv * profile.avasGain * avasCabinScale * 0.14 * engineSubMult,
          now,
          0.06
        );
      } else {
        this.avasGain.gain.setTargetAtTime(0, now, 0.06);
      }

      this.evOutGain.gain.setTargetAtTime(evDriveWeight * engineSubMult, now, 0.05);
    } else if (this.evOutGain && this.avasGain) {
      this.evOutGain.gain.setTargetAtTime(0, now, 0.04);
      this.avasGain.gain.setTargetAtTime(0, now, 0.04);
    }

    // -------------------------------------------------------------------------
    // 3. Road / Tire / Aerodynamic Wind & Rain Spray
    // -------------------------------------------------------------------------
    if (this.roadNoiseFilter && this.roadNoiseGain) {
      const rain = clamp(input.rainIntensity ?? 0, 0, 1);
      const speedFactor = Math.max(0, (absSpeedKmh - 14) / 185);
      const openWindowWindBoost = isInterior && windowsOpen ? 1.75 : isInterior ? 1.0 : 0.62;
      const wetRoadBoost = 1 + rain * 0.55;
      this.roadNoiseFilter.frequency.setTargetAtTime(
        210 + speedFactor * 980 + rain * 360 + (windowsOpen ? 450 : 0),
        now,
        0.08
      );
      this.roadNoiseGain.gain.setTargetAtTime(
        Math.min(0.28, speedFactor * 0.21 * openWindowWindBoost * wetRoadBoost) *
          ambientSubMult *
          externalVolumeMult,
        now,
        0.08
      );
    }

    // -------------------------------------------------------------------------
    // 4. Cabin Sound Damping (Closed vs Open Windows, Cockpit vs Exterior) & Reverb
    // -------------------------------------------------------------------------
    if (this.cabinFilter) {
      let cabinCutoffHz: number;
      if (isInterior) {
        if (windowsOpen) {
          cabinCutoffHz = 3600 + rpmRatio * 2200;
        } else {
          // Closed windows damp sharp treble & exterior harshness realistically
          const baseClosed = 1450 + rpmRatio * 1450 + throttle * 420;
          cabinCutoffHz = baseClosed * profile.cabinClosedCutoffMult;
        }
      } else if (viewMode === 'hood') {
        cabinCutoffHz = 3400 + rpmRatio * 2400;
      } else {
        // Exterior camera: full realistic exhaust projection (softly muffled when listening from afar)
        const distMuffle = 0.28 + 0.72 * Math.pow(externalVolumeMult, 0.55);
        cabinCutoffHz = (4200 + rpmRatio * 2800) * distMuffle;
      }
      this.cabinFilter.frequency.setTargetAtTime(
        clamp(cabinCutoffHz, 280, 7200),
        now,
        0.055
      );
    }

    if (this.reverbWetGain && this.reverbFeedbackA && this.reverbFeedbackB && this.reverbDampFilter) {
      if (isEnclosed) {
        const fb = inTunnel ? 0.44 : 0.34;
        const dampHz = inTunnel ? 1850 : 1450;
        const wetScale = isInterior && !windowsOpen ? 0.22 : 0.52;
        this.reverbFeedbackA.gain.setTargetAtTime(fb, now, 0.08);
        this.reverbFeedbackB.gain.setTargetAtTime(fb * 0.92, now, 0.08);
        this.reverbDampFilter.frequency.setTargetAtTime(dampHz, now, 0.08);
        this.reverbWetGain.gain.setTargetAtTime(wetScale, now, 0.08);
      } else {
        this.reverbFeedbackA.gain.setTargetAtTime(0.12, now, 0.12);
        this.reverbFeedbackB.gain.setTargetAtTime(0.1, now, 0.12);
        this.reverbWetGain.gain.setTargetAtTime(0, now, 0.1);
      }
    }

    // -------------------------------------------------------------------------
    // 5. Master Output Level
    // -------------------------------------------------------------------------
    if (this.masterGain) {
      let targetMaster: number;
      if (isPureEvAudio) {
        const evActivity = absSpeedKmh < 1.2 ? 0.26 : 0.42 + speedRatio * 0.5 + throttle * 0.35;
        targetMaster =
          profile.masterLevel *
          modeGainMult *
          viewPresence *
          radioDuck *
          evActivity;
      } else if (profile.category === 'hybrid') {
        const evOnlyActivity = absSpeedKmh < 1.2 ? 0.22 : 0.4 + speedRatio * 0.45 + throttle * 0.3;
        const iceActivity = 0.46 + rpmRatio * 0.4 + throttle * 0.34;
        const blendedActivity = evOnlyActivity * (1 - iceActiveBlend) + iceActivity * iceActiveBlend;
        targetMaster =
          profile.masterLevel *
          modeGainMult *
          flapMult *
          viewPresence *
          radioDuck *
          blendedActivity;
      } else {
        const coldIdlePresence = 1 + coldness * 0.12 * (1 - rpmRatio);
        targetMaster =
          profile.masterLevel *
          modeGainMult *
          flapMult *
          viewPresence *
          radioDuck *
          coldIdlePresence *
          (0.45 + rpmRatio * 0.4 + throttle * 0.35);
      }

      if (isEnclosed) {
        targetMaster *= isInterior && !windowsOpen ? 1.06 : 1.18;
      }

      this.masterGain.gain.setTargetAtTime(
        clamp(targetMaster * masterGainMult * externalVolumeMult, 0, 0.45),
        now,
        externalVolumeMult < 0.99 ? 0.09 : 0.045
      );
    }

    this.lastSpeedKmh = input.speedKmh;
    this.lastRpm = rpmClamped;
  }

  public silenceNow(): void {
    this.lastEngineRunning = false;
    this.prevThrottle = 0;
    this.prevBoost = 0;
    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.035);
      } catch {
        // ignore
      }
    }
  }

  public stop(): void {
    this.stopShowroomPreview(false);
    this.shuttingDownUntilMs = 0;
    this.hybridIceActive = false;
    this.hybridIceBlend = 0;
    this.silenceNow();
    this.activeCarId = null;
    this.activeProfile = null;
  }

  // ---------------------------------------------------------------------------
  // Garage & 3D Showroom Interactive Engine Sound Preview API
  // ---------------------------------------------------------------------------
  private resolveProfileWithOverride(car: OwnedCar): VehicleAcousticProfile {
    const base = resolveVehicleAcousticProfile(car);
    if (!this.showroomActive || this.showroomPreset === 'auto') {
      return base;
    }
    if (this.showroomPreset === 'v8_biturbo') {
      return {
        ...base,
        id: 'petrol_v8',
        category: 'petrol',
        waveKind: 'v8_cross',
        cylinders: 8,
        displacementCc: Math.max(3982, base.displacementCc),
        forcedInduction: 'biturbo',
        baseHzMin: 35,
        baseHzMax: 295,
        subMix: 0.78,
        harmRatio: 1.5,
        harmMix: 0.62,
        intakeNoiseMix: 0.32,
        clatterMix: 0,
        turboWhistleMix: 0.42,
        turboHissMix: 0.38,
        filterBaseHz: 370,
        filterSpanHz: 2150,
        driveShaperAmount: 0.66,
        masterLevel: 0.27,
        idleLopeAmount: 0.22,
        crackleCapable: true,
      };
    }
    if (this.showroomPreset === 'v8_na') {
      return {
        ...base,
        id: 'petrol_v8',
        category: 'petrol',
        waveKind: 'v8_cross',
        cylinders: 8,
        displacementCc: Math.max(4951, base.displacementCc),
        forcedInduction: 'na',
        baseHzMin: 34,
        baseHzMax: 308,
        subMix: 0.84,
        harmRatio: 1.5,
        harmMix: 0.68,
        intakeNoiseMix: 0.36,
        clatterMix: 0,
        turboWhistleMix: 0,
        turboHissMix: 0,
        filterBaseHz: 400,
        filterSpanHz: 2350,
        driveShaperAmount: 0.7,
        masterLevel: 0.275,
        idleLopeAmount: 0.26,
        crackleCapable: true,
      };
    }
    // turbo_sport
    return {
      ...base,
      id: base.cylinders >= 6 ? base.id : 'sport_turbo',
      category: 'petrol',
      waveKind: base.cylinders >= 6 ? base.waveKind : 'r5',
      forcedInduction: 'biturbo',
      turboWhistleMix: Math.max(0.46, base.turboWhistleMix),
      turboHissMix: Math.max(0.42, base.turboHissMix),
      driveShaperAmount: Math.max(0.56, base.driveShaperAmount),
      masterLevel: Math.max(0.25, base.masterLevel),
      crackleCapable: true,
    };
  }

  public subscribeShowroom(listener: (snap: ShowroomAudioSnapshot) => void): () => void {
    this.showroomListeners.add(listener);
    listener(this.getShowroomSnapshot());
    return () => {
      this.showroomListeners.delete(listener);
    };
  }

  public getShowroomSnapshot(): ShowroomAudioSnapshot {
    const profile =
      this.showroomCar ? this.resolveProfileWithOverride(this.showroomCar) : this.activeProfile;
    const isV8 = (profile?.cylinders ?? 0) >= 8 || profile?.waveKind === 'v8_cross';
    const hasTurbo =
      profile?.forcedInduction === 'turbo' ||
      profile?.forcedInduction === 'biturbo' ||
      (profile?.turboWhistleMix ?? 0) > 0;
    return {
      active: this.showroomActive,
      phase: this.showroomPhase,
      preset: this.showroomPreset,
      venue: this.showroomVenue,
      rpm: Math.round(this.showroomRpm),
      maxRpm: this.showroomMaxRpm,
      boostBar: Number(this.showroomBoostBar.toFixed(2)),
      throttle: Number(this.showroomThrottle.toFixed(2)),
      isV8,
      hasTurbo,
      isBiturbo: profile?.forcedInduction === 'biturbo',
      muted: this.isMuted(),
    };
  }

  private emitShowroomSnapshot(): void {
    if (this.showroomListeners.size === 0) return;
    const snap = this.getShowroomSnapshot();
    this.showroomListeners.forEach((fn) => fn(snap));
  }

  public setShowroomPreset(preset: EngineAudioPreviewPreset): void {
    this.showroomPreset = preset;
    if (this.showroomActive && this.showroomCar) {
      this.activeCarId = null; // force re-applying topology for immediate V8 / Turbo switch
      const prof = this.resolveProfileWithOverride(this.showroomCar);
      this.showroomMaxRpm = prof.waveKind === 'v10_v12' ? 8400 : prof.cylinders >= 8 ? 7200 : prof.category === 'diesel' ? 5200 : 6900;
      this.applyProfileTopology(prof);
    }
    this.emitShowroomSnapshot();
  }

  public startShowroomIdle(
    car: OwnedCar,
    preset: EngineAudioPreviewPreset = this.showroomPreset,
    venue: 'garage' | 'showroom' = 'garage'
  ): void {
    if (getAudioChannelGain('master') <= 0 || getAudioSubchannelGain('engine') <= 0) {
      updateAudioVolumeSettings({ masterMuted: false, engineMuted: false });
    }
    this.showroomPreset = preset;
    this.showroomVenue = venue;
    this.showroomCar = car;
    this.showroomActive = true;
    this.showroomHoldGas = false;
    this.showroomBurstUntilMs = 0;
    this.showroomWarmTempC = venue === 'garage' ? 48 : 72;

    if (!this.ensureGraph() || !this.ctx) {
      this.emitShowroomSnapshot();
      return;
    }
    const prof = this.resolveProfileWithOverride(car);
    this.showroomMaxRpm =
      prof.waveKind === 'v10_v12'
        ? 8400
        : prof.cylinders >= 8
          ? 7200
          : prof.category === 'diesel'
            ? 5200
            : 6900;
    this.activeCarId = null;
    this.lastEngineRunning = false;
    this.showroomRpm = prof.cylinders >= 8 ? 1480 : 1220;
    this.showroomBoostBar = 0;
    this.showroomThrottle = 0.08;
    this.showroomPhase = 'starting';
    this.showroomPhaseUntilMs = performance.now() + 950;
    this.showroomLastFrameMs = performance.now();

    // Realistic V8 cold-start exhaust bark on startup
    if (prof.category === 'petrol' && prof.cylinders >= 8) {
      this.playColdStartBark(prof);
    }
    this.ensureShowroomLoop();
    this.emitShowroomSnapshot();
  }

  private playColdStartBark(profile: VehicleAcousticProfile): void {
    const engineSub = getAudioSubchannelGain('engine');
    if (engineSub <= 0 || !this.ctx || !this.noiseBufRef) return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime + 0.22;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBufRef;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(profile.cylinders >= 8 ? 520 : 680, now);
      lp.frequency.exponentialRampToValueAtTime(190, now + 0.55);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(0.18 * engineSub, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      src.connect(lp);
      lp.connect(g);
      g.connect(this.cabinFilter ?? ctx.destination);
      src.start(now, 0.2, 0.62);
    } catch {
      // ignore
    }
  }

  public playShowroomRevBurst(
    car: OwnedCar,
    preset: EngineAudioPreviewPreset = this.showroomPreset,
    venue: 'garage' | 'showroom' = this.showroomVenue,
    strength = 1.0
  ): void {
    const alreadyRunning = this.showroomActive && this.showroomCar?.id === car.id;
    if (!alreadyRunning) {
      this.startShowroomIdle(car, preset, venue);
    } else {
      this.showroomPreset = preset;
      this.showroomVenue = venue;
    }
    const nowMs = performance.now();
    this.showroomBurstStrength = clamp(strength, 0.55, 1.0);
    // Start burst immediately after crank if cold-starting, otherwise right away
    this.showroomBurstUntilMs = nowMs + (alreadyRunning ? 1050 : 1450);
    this.showroomPhase = 'revving';
    this.ensureShowroomLoop();
    this.emitShowroomSnapshot();
  }

  public setShowroomHoldGas(
    active: boolean,
    car?: OwnedCar,
    preset?: EngineAudioPreviewPreset,
    venue?: 'garage' | 'showroom'
  ): void {
    if (active && car && (!this.showroomActive || this.showroomCar?.id !== car.id)) {
      this.startShowroomIdle(car, preset ?? this.showroomPreset, venue ?? this.showroomVenue);
    }
    this.showroomHoldGas = active;
    if (active) {
      this.showroomPhase = 'revving';
    }
    this.emitShowroomSnapshot();
  }

  public stopShowroomPreview(withRundown = true): void {
    if (this.showroomRafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.showroomRafId);
      this.showroomRafId = null;
    }
    if (!this.showroomActive) return;
    const car = this.showroomCar;
    this.showroomActive = false;
    this.showroomHoldGas = false;
    this.showroomBurstUntilMs = 0;
    this.showroomThrottle = 0;
    this.showroomBoostBar = 0;
    this.showroomRpm = 0;
    this.showroomPhase = 'off';
    if (withRundown && car) {
      this.triggerEngineShutoff(car, this.showroomWarmTempC);
    } else {
      this.silenceNow();
    }
    this.emitShowroomSnapshot();
  }

  private ensureShowroomLoop(): void {
    if (typeof window === 'undefined') return;
    if (this.showroomRafId !== null) return;
    this.showroomLastFrameMs = performance.now();
    const tick = () => {
      if (!this.showroomActive || !this.showroomCar) {
        this.showroomRafId = null;
        return;
      }
      const nowMs = performance.now();
      const dt = clamp((nowMs - this.showroomLastFrameMs) / 1000, 0.008, 0.08);
      this.showroomLastFrameMs = nowMs;

      const prof = this.resolveProfileWithOverride(this.showroomCar);
      const idleRpm = prof.cylinders >= 8 ? 690 : prof.category === 'diesel' ? 760 : 810;
      const inBurst = nowMs < this.showroomBurstUntilMs;
      const wantThrottle = this.showroomHoldGas
        ? 0.98
        : inBurst
          ? this.showroomBurstStrength
          : 0;

      // Smooth pedal response + flywheel inertia
      const thRate = wantThrottle > this.showroomThrottle ? 8.5 : 14;
      this.showroomThrottle += (wantThrottle - this.showroomThrottle) * Math.min(1, dt * thRate);

      const targetRpm =
        this.showroomPhase === 'starting' && nowMs < this.showroomPhaseUntilMs
          ? idleRpm + 780 * Math.max(0, (this.showroomPhaseUntilMs - nowMs) / 950)
          : idleRpm + this.showroomThrottle * (this.showroomMaxRpm * 0.94 - idleRpm);

      const rpmRate = targetRpm > this.showroomRpm ? 4.8 : 2.9;
      this.showroomRpm += (targetRpm - this.showroomRpm) * Math.min(1, dt * rpmRate);

      // Rev limiter bounce when holding full gas near redline
      if (this.showroomHoldGas && this.showroomRpm > this.showroomMaxRpm * 0.9) {
        this.showroomRpm -= Math.random() * 240;
      }

      const rpmRatio = clamp(this.showroomRpm / this.showroomMaxRpm, 0, 1);
      const hasTurbo =
        prof.forcedInduction === 'turbo' ||
        prof.forcedInduction === 'biturbo' ||
        prof.turboWhistleMix > 0;
      const maxBar = prof.forcedInduction === 'biturbo' ? 1.65 : prof.forcedInduction === 'turbo' ? 1.25 : 0;
      const targetBar = hasTurbo
        ? clamp((rpmRatio - 0.16) * (0.25 + this.showroomThrottle * 1.15), 0, 1) * maxBar
        : 0;
      const barRate = targetBar > this.showroomBoostBar ? 5.2 : 3.4;
      this.showroomBoostBar += (targetBar - this.showroomBoostBar) * Math.min(1, dt * barRate);

      // Phase tracking for live UI badge
      if (this.showroomPhase === 'starting' && nowMs >= this.showroomPhaseUntilMs) {
        this.showroomPhase = inBurst || this.showroomHoldGas ? 'revving' : 'idle';
      } else if (wantThrottle > 0.25) {
        this.showroomPhase = 'revving';
      } else if (this.showroomPhase === 'revving' && wantThrottle <= 0.05) {
        this.showroomPhase = 'bov_overrun';
        this.showroomPhaseUntilMs = nowMs + 750;
      } else if (this.showroomPhase === 'bov_overrun' && nowMs >= this.showroomPhaseUntilMs) {
        this.showroomPhase = 'idle';
      }

      this.update({
        car: this.showroomCar,
        speedKmh: 0,
        rpm: this.showroomRpm,
        maxRpm: this.showroomMaxRpm,
        throttle: this.showroomThrottle,
        braking: false,
        gearbox: 'N',
        gearNum: 1,
        engineRunning: true,
        driveStyle: 'sport',
        hasDriveModes: true,
        exhaustFlapsOpen: true,
        inCockpit: false,
        viewMode: 'exterior',
        windowsOpen: true,
        inGarage: true, // authentic concrete garage / glass 3D showroom early reflections
        engineTempC: this.showroomWarmTempC,
        skipStarterCrank: false,
        externalVolumeMult: this.showroomVenue === 'garage' ? 1.0 : 0.94,
      });

      this.emitShowroomSnapshot();
      this.showroomRafId = window.requestAnimationFrame(tick);
    };
    this.showroomRafId = window.requestAnimationFrame(tick);
  }
}

export type EngineAudioPreviewPreset = 'auto' | 'v8_biturbo' | 'v8_na' | 'turbo_sport';

export interface ShowroomAudioSnapshot {
  active: boolean;
  phase: 'off' | 'starting' | 'idle' | 'revving' | 'bov_overrun';
  preset: EngineAudioPreviewPreset;
  venue: 'garage' | 'showroom';
  rpm: number;
  maxRpm: number;
  boostBar: number;
  throttle: number;
  isV8: boolean;
  hasTurbo: boolean;
  isBiturbo: boolean;
  muted: boolean;
}

export const carEngineAudio = new CarEngineAudioEngine();
