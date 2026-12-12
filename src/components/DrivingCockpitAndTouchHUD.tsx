import React, { useEffect, useRef, useState } from 'react';
import {
  Backpack,
  BatteryCharging,
  DoorOpen,
  Flame,
  Fuel,
  KeyRound,
  Lightbulb,
  Lock,
  Map as MapIcon,
  Monitor,
  Navigation,
  OctagonAlert,
  Plug,
  Power,
  Radio,
  Rocket,
  Sliders,
  Sparkles,
  Thermometer,
  Unlock,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { OwnedCar } from '../game/cars';
import { drawRoundedRect } from './liveSceneCanvas';

export type GearboxPosition = 'P' | 'R' | 'N' | 'D' | 'S';
export type TouchInputDirection = 'left' | 'right' | 'up' | 'down';

export interface KeyFobState {
  isLocked: boolean;
  trunkOpen: boolean;
  hazardFlashUntilMs: number;
  statusToast?: string | null;
}

export interface BrandDriveModeOption {
  id: string;
  label: string;
  style: 'eco' | 'normal' | 'sport';
  accelMult: number;
  steerMult: number;
  shiftRpmFactor: number; // 0.45 (early eco shift) .. 0.92 (redline track shift)
  fuelBurnMult: number;
  autoOpenFlaps: boolean;
  autoOpenExhaustFlaps: boolean;
  autoFlapsOpen: boolean;
  accentHex: string;
  ambientHex: string;
}

export interface BrandDriveModeSystem {
  brandName: string;
  systemTitle: string; // e.g. "Audi Drive Select", "DYNAMIC SELECT", "Manettino", "ANIMA"
  systemName: string;
  isSportTrim: boolean;
  isSportsOrLuxury: boolean;
  hasExhaustFlaps: boolean;
  hasKeylessGo: boolean;
  hasModernInfotainment: boolean;
  hasInfotainmentScreen: boolean;
  hasSportResponseBtn?: boolean; // Porsche 20s boost
  manettinoOnWheel?: boolean; // Ferrari Manettino dial on steering wheel
  maxRpm: number;
  modes: BrandDriveModeOption[];
  defaultModeId: string;
}

interface RawBrandMode {
  id: string;
  label: string;
  accelMult: number;
  steerMult: number;
  shiftRpmFactor: number;
  fuelBurnMult: number;
  autoOpenFlaps: boolean;
  accentHex: string;
}

function hydrateMode(raw: RawBrandMode): BrandDriveModeOption {
  const style: 'eco' | 'normal' | 'sport' =
    raw.accelMult <= 0.88 ? 'eco' : raw.accelMult >= 1.2 ? 'sport' : 'normal';
  return {
    ...raw,
    style,
    autoOpenExhaustFlaps: raw.autoOpenFlaps,
    autoFlapsOpen: raw.autoOpenFlaps,
    ambientHex: raw.accentHex,
  };
}

function finalizeBrandSystem(raw: {
  brandName: string;
  systemTitle: string;
  isSportTrim: boolean;
  hasExhaustFlaps: boolean;
  hasKeylessGo: boolean;
  hasModernInfotainment: boolean;
  hasSportResponseBtn?: boolean;
  manettinoOnWheel?: boolean;
  maxRpm?: number;
  modes: RawBrandMode[];
  defaultModeId: string;
}): BrandDriveModeSystem {
  return {
    brandName: raw.brandName,
    systemTitle: raw.systemTitle,
    systemName: raw.systemTitle,
    isSportTrim: raw.isSportTrim,
    isSportsOrLuxury: raw.isSportTrim,
    hasExhaustFlaps: raw.hasExhaustFlaps,
    hasKeylessGo: raw.hasKeylessGo,
    hasModernInfotainment: raw.hasModernInfotainment,
    hasInfotainmentScreen: raw.hasModernInfotainment,
    hasSportResponseBtn: raw.hasSportResponseBtn,
    manettinoOnWheel: raw.manettinoOnWheel,
    maxRpm: raw.maxRpm ?? (raw.isSportTrim ? 8500 : 7000),
    modes: raw.modes.map(hydrateMode),
    defaultModeId: raw.defaultModeId,
  };
}

export function getBrandDriveModeSystem(car: OwnedCar): BrandDriveModeSystem {
  const b = car.config.brand.toLowerCase();
  const m = car.config.modelName.toLowerCase();
  const t = car.config.trimName.toLowerCase();
  const hp = car.config.hp || 150;
  const trimLvl = car.config.trimLevel || 1;

  const isRs = b.includes('audi') && (m.includes('rs') || t.includes('rs') || trimLvl >= 3 || hp >= 400);
  const isAmg = b.includes('mercedes') && (m.includes('amg') || t.includes('amg') || trimLvl >= 3 || hp >= 380);
  const isBmwM = b.includes('bmw') && (/\bm\d\b/i.test(m) || t.includes('m ') || t.includes('competition') || trimLvl >= 3 || hp >= 380);
  const isGr = b.includes('toyota') && (m.includes('gr') || t.includes('gr') || m.includes('supra') || trimLvl >= 3);
  const isPorsche = b.includes('porsche');
  const isFerrari = b.includes('ferrari');
  const isLambo = b.includes('lamborghini');
  const isMaserati = b.includes('maserati');

  const isSportTrim =
    isRs ||
    isAmg ||
    isBmwM ||
    isGr ||
    isPorsche ||
    isFerrari ||
    isLambo ||
    isMaserati ||
    trimLvl >= 2 ||
    hp >= 240;

  const hasExhaustFlaps = isSportTrim;
  const hasKeylessGo = car.year >= 2015 || car.mileageKm < 500 || trimLvl >= 2;
  const hasModernInfotainment = car.year >= 2016;

  // 1. AUDI (Audi Drive Select)
  if (b.includes('audi')) {
    const modes: RawBrandMode[] = [
      { id: 'efficiency', label: 'Efficiency', accelMult: 0.78, steerMult: 0.88, shiftRpmFactor: 0.46, fuelBurnMult: 0.78, autoOpenFlaps: false, accentHex: '#10b981' },
      { id: 'comfort', label: 'Comfort', accelMult: 0.94, steerMult: 0.92, shiftRpmFactor: 0.54, fuelBurnMult: 0.92, autoOpenFlaps: false, accentHex: '#38bdf8' },
      { id: 'auto', label: 'Auto', accelMult: 1.05, steerMult: 1.0, shiftRpmFactor: 0.62, fuelBurnMult: 1.0, autoOpenFlaps: false, accentHex: '#e2e8f0' },
      { id: 'dynamic', label: 'Dynamic', accelMult: 1.32, steerMult: 1.24, shiftRpmFactor: 0.82, fuelBurnMult: 1.34, autoOpenFlaps: true, accentHex: '#ef4444' },
      { id: 'individual', label: 'Individual', accelMult: 1.2, steerMult: 1.15, shiftRpmFactor: 0.74, fuelBurnMult: 1.15, autoOpenFlaps: true, accentHex: '#a855f7' },
    ];
    if (isRs) {
      modes.push(
        { id: 'rs1', label: 'RS1', accelMult: 1.45, steerMult: 1.32, shiftRpmFactor: 0.88, fuelBurnMult: 1.48, autoOpenFlaps: true, accentHex: '#dc2626' },
        { id: 'rs2', label: 'RS2 (ESC Sport)', accelMult: 1.56, steerMult: 1.4, shiftRpmFactor: 0.94, fuelBurnMult: 1.62, autoOpenFlaps: true, accentHex: '#f43f5e' }
      );
    }
    return finalizeBrandSystem({
      brandName: 'Audi',
      systemTitle: 'Audi Drive Select',
      isSportTrim,
      hasExhaustFlaps,
      hasKeylessGo,
      hasModernInfotainment,
      modes,
      defaultModeId: 'auto',
    });
  }

  // 2. MERCEDES-BENZ (DYNAMIC SELECT)
  if (b.includes('mercedes')) {
    const modes: RawBrandMode[] = [
      { id: 'eco', label: 'Eco', accelMult: 0.78, steerMult: 0.88, shiftRpmFactor: 0.45, fuelBurnMult: 0.78, autoOpenFlaps: false, accentHex: '#10b981' },
      { id: 'comfort', label: 'Comfort', accelMult: 1.0, steerMult: 0.96, shiftRpmFactor: 0.56, fuelBurnMult: 0.96, autoOpenFlaps: false, accentHex: '#38bdf8' },
      { id: 'sport', label: 'Sport', accelMult: 1.26, steerMult: 1.18, shiftRpmFactor: 0.78, fuelBurnMult: 1.25, autoOpenFlaps: true, accentHex: '#f59e0b' },
      { id: 'sport_plus', label: 'Sport+', accelMult: 1.44, steerMult: 1.32, shiftRpmFactor: 0.88, fuelBurnMult: 1.46, autoOpenFlaps: true, accentHex: '#ef4444' },
      { id: 'individual', label: 'Individual', accelMult: 1.2, steerMult: 1.15, shiftRpmFactor: 0.72, fuelBurnMult: 1.14, autoOpenFlaps: true, accentHex: '#a855f7' },
    ];
    if (isAmg) {
      modes.push({
        id: 'race',
        label: 'AMG RACE',
        accelMult: 1.58,
        steerMult: 1.42,
        shiftRpmFactor: 0.95,
        fuelBurnMult: 1.68,
        autoOpenFlaps: true,
        accentHex: '#dc2626',
      });
    }
    return finalizeBrandSystem({
      brandName: 'Mercedes-Benz',
      systemTitle: 'DYNAMIC SELECT',
      isSportTrim,
      hasExhaustFlaps,
      hasKeylessGo,
      hasModernInfotainment,
      modes,
      defaultModeId: 'comfort',
    });
  }

  // 3. BMW (Driving Experience Control)
  if (b.includes('bmw')) {
    const modes: RawBrandMode[] = [
      { id: 'eco_pro', label: 'ECO PRO', accelMult: 0.76, steerMult: 0.88, shiftRpmFactor: 0.45, fuelBurnMult: 0.76, autoOpenFlaps: false, accentHex: '#0ea5e9' },
      { id: 'comfort', label: 'COMFORT', accelMult: 1.0, steerMult: 1.0, shiftRpmFactor: 0.58, fuelBurnMult: 0.98, autoOpenFlaps: false, accentHex: '#e2e8f0' },
      { id: 'sport', label: 'SPORT', accelMult: 1.28, steerMult: 1.2, shiftRpmFactor: 0.78, fuelBurnMult: 1.26, autoOpenFlaps: true, accentHex: '#f97316' },
      { id: 'sport_plus', label: 'SPORT+', accelMult: 1.45, steerMult: 1.34, shiftRpmFactor: 0.88, fuelBurnMult: 1.48, autoOpenFlaps: true, accentHex: '#ef4444' },
    ];
    if (isBmwM) {
      modes.push(
        { id: 'm1', label: 'M1 (Road/Sport)', accelMult: 1.48, steerMult: 1.36, shiftRpmFactor: 0.9, fuelBurnMult: 1.52, autoOpenFlaps: true, accentHex: '#3b82f6' },
        { id: 'm2', label: 'M2 (Track)', accelMult: 1.6, steerMult: 1.45, shiftRpmFactor: 0.95, fuelBurnMult: 1.7, autoOpenFlaps: true, accentHex: '#dc2626' }
      );
    }
    return finalizeBrandSystem({
      brandName: 'BMW',
      systemTitle: 'Driving Experience Control',
      isSportTrim,
      hasExhaustFlaps,
      hasKeylessGo,
      hasModernInfotainment,
      modes,
      defaultModeId: 'comfort',
    });
  }

  // 4. VOLKSWAGEN (Driving Profile)
  if (b.includes('volkswagen') || b.includes('vw')) {
    return finalizeBrandSystem({
      brandName: 'Volkswagen',
      systemTitle: 'Driving Profile Selection',
      isSportTrim,
      hasExhaustFlaps,
      hasKeylessGo,
      hasModernInfotainment,
      modes: [
        { id: 'eco', label: 'Eco', accelMult: 0.78, steerMult: 0.88, shiftRpmFactor: 0.46, fuelBurnMult: 0.78, autoOpenFlaps: false, accentHex: '#10b981' },
        { id: 'comfort', label: 'Comfort', accelMult: 0.95, steerMult: 0.94, shiftRpmFactor: 0.54, fuelBurnMult: 0.94, autoOpenFlaps: false, accentHex: '#38bdf8' },
        { id: 'normal', label: 'Normal', accelMult: 1.04, steerMult: 1.0, shiftRpmFactor: 0.62, fuelBurnMult: 1.0, autoOpenFlaps: false, accentHex: '#e2e8f0' },
        { id: 'sport', label: 'Sport', accelMult: 1.32, steerMult: 1.24, shiftRpmFactor: 0.84, fuelBurnMult: 1.34, autoOpenFlaps: true, accentHex: '#ef4444' },
        { id: 'individual', label: 'Individual', accelMult: 1.18, steerMult: 1.14, shiftRpmFactor: 0.74, fuelBurnMult: 1.14, autoOpenFlaps: true, accentHex: '#a855f7' },
      ],
      defaultModeId: 'normal',
    });
  }

  // 5. RENAULT (MULTI-SENSE)
  if (b.includes('renault')) {
    return finalizeBrandSystem({
      brandName: 'Renault',
      systemTitle: 'Renault MULTI-SENSE',
      isSportTrim,
      hasExhaustFlaps,
      hasKeylessGo,
      hasModernInfotainment,
      modes: [
        { id: 'eco', label: 'Eco', accelMult: 0.78, steerMult: 0.88, shiftRpmFactor: 0.45, fuelBurnMult: 0.77, autoOpenFlaps: false, accentHex: '#10b981' },
        { id: 'comfort', label: 'Comfort', accelMult: 0.96, steerMult: 0.94, shiftRpmFactor: 0.55, fuelBurnMult: 0.94, autoOpenFlaps: false, accentHex: '#38bdf8' },
        { id: 'my_sense', label: 'My Sense', accelMult: 1.05, steerMult: 1.02, shiftRpmFactor: 0.62, fuelBurnMult: 1.0, autoOpenFlaps: false, accentHex: '#facc15' },
        { id: 'sport', label: 'Sport', accelMult: 1.3, steerMult: 1.22, shiftRpmFactor: 0.82, fuelBurnMult: 1.3, autoOpenFlaps: true, accentHex: '#ef4444' },
      ],
      defaultModeId: 'my_sense',
    });
  }

  // 6. PORSCHE (Drive Mode + Sport Response)
  if (isPorsche) {
    return finalizeBrandSystem({
      brandName: 'Porsche',
      systemTitle: 'Porsche Sport Chrono Drive Mode',
      isSportTrim: true,
      hasExhaustFlaps: true,
      hasKeylessGo: true,
      hasModernInfotainment,
      hasSportResponseBtn: true,
      maxRpm: 8800,
      modes: [
        { id: 'normal', label: 'Normal', accelMult: 1.08, steerMult: 1.08, shiftRpmFactor: 0.62, fuelBurnMult: 1.0, autoOpenFlaps: false, accentHex: '#e2e8f0' },
        { id: 'sport', label: 'Sport', accelMult: 1.36, steerMult: 1.26, shiftRpmFactor: 0.82, fuelBurnMult: 1.32, autoOpenFlaps: true, accentHex: '#f59e0b' },
        { id: 'sport_plus', label: 'Sport Plus', accelMult: 1.56, steerMult: 1.4, shiftRpmFactor: 0.93, fuelBurnMult: 1.58, autoOpenFlaps: true, accentHex: '#ef4444' },
        { id: 'individual', label: 'Individual', accelMult: 1.3, steerMult: 1.22, shiftRpmFactor: 0.78, fuelBurnMult: 1.24, autoOpenFlaps: true, accentHex: '#eab308' },
      ],
      defaultModeId: 'normal',
    });
  }

  // 7. FERRARI (Manettino na kierownicy)
  if (isFerrari) {
    return finalizeBrandSystem({
      brandName: 'Ferrari',
      systemTitle: 'Ferrari Manettino',
      isSportTrim: true,
      hasExhaustFlaps: true,
      hasKeylessGo: true,
      hasModernInfotainment,
      manettinoOnWheel: true,
      maxRpm: 9000,
      modes: [
        { id: 'wet', label: 'Wet', accelMult: 0.92, steerMult: 0.96, shiftRpmFactor: 0.58, fuelBurnMult: 0.95, autoOpenFlaps: false, accentHex: '#38bdf8' },
        { id: 'sport', label: 'Sport', accelMult: 1.32, steerMult: 1.24, shiftRpmFactor: 0.8, fuelBurnMult: 1.28, autoOpenFlaps: true, accentHex: '#f59e0b' },
        { id: 'race', label: 'Race', accelMult: 1.54, steerMult: 1.38, shiftRpmFactor: 0.91, fuelBurnMult: 1.54, autoOpenFlaps: true, accentHex: '#ef4444' },
        { id: 'ct_off', label: 'CT Off', accelMult: 1.62, steerMult: 1.45, shiftRpmFactor: 0.95, fuelBurnMult: 1.66, autoOpenFlaps: true, accentHex: '#dc2626' },
        { id: 'esc_off', label: 'ESC Off', accelMult: 1.68, steerMult: 1.5, shiftRpmFactor: 0.97, fuelBurnMult: 1.75, autoOpenFlaps: true, accentHex: '#f43f5e' },
      ],
      defaultModeId: 'sport',
    });
  }

  // 8. LAMBORGHINI (ANIMA)
  if (isLambo) {
    return finalizeBrandSystem({
      brandName: 'Lamborghini',
      systemTitle: 'Lamborghini ANIMA',
      isSportTrim: true,
      hasExhaustFlaps: true,
      hasKeylessGo: true,
      hasModernInfotainment,
      maxRpm: 8800,
      modes: [
        { id: 'strada', label: 'STRADA', accelMult: 1.1, steerMult: 1.08, shiftRpmFactor: 0.64, fuelBurnMult: 1.05, autoOpenFlaps: false, accentHex: '#e2e8f0' },
        { id: 'sport', label: 'SPORT', accelMult: 1.42, steerMult: 1.3, shiftRpmFactor: 0.85, fuelBurnMult: 1.42, autoOpenFlaps: true, accentHex: '#f59e0b' },
        { id: 'corsa', label: 'CORSA', accelMult: 1.66, steerMult: 1.46, shiftRpmFactor: 0.96, fuelBurnMult: 1.72, autoOpenFlaps: true, accentHex: '#ef4444' },
      ],
      defaultModeId: 'strada',
    });
  }

  // 9. MASERATI
  if (isMaserati) {
    return finalizeBrandSystem({
      brandName: 'Maserati',
      systemTitle: 'Maserati Drive Mode',
      isSportTrim: true,
      hasExhaustFlaps: true,
      hasKeylessGo: true,
      hasModernInfotainment,
      maxRpm: 8200,
      modes: [
        { id: 'ice', label: 'I.C.E.', accelMult: 0.82, steerMult: 0.9, shiftRpmFactor: 0.48, fuelBurnMult: 0.82, autoOpenFlaps: false, accentHex: '#38bdf8' },
        { id: 'gt', label: 'GT', accelMult: 1.1, steerMult: 1.06, shiftRpmFactor: 0.64, fuelBurnMult: 1.02, autoOpenFlaps: false, accentHex: '#e2e8f0' },
        { id: 'sport', label: 'Sport', accelMult: 1.38, steerMult: 1.26, shiftRpmFactor: 0.84, fuelBurnMult: 1.36, autoOpenFlaps: true, accentHex: '#f59e0b' },
        { id: 'corsa', label: 'Corsa', accelMult: 1.58, steerMult: 1.4, shiftRpmFactor: 0.94, fuelBurnMult: 1.62, autoOpenFlaps: true, accentHex: '#ef4444' },
      ],
      defaultModeId: 'gt',
    });
  }

  // 10. TOYOTA (ECO / Normal / Sport + GR Track)
  if (b.includes('toyota')) {
    const modes: RawBrandMode[] = isGr
      ? [
          { id: 'normal', label: 'Normal', accelMult: 1.05, steerMult: 1.05, shiftRpmFactor: 0.62, fuelBurnMult: 1.0, autoOpenFlaps: false, accentHex: '#e2e8f0' },
          { id: 'sport', label: 'Sport', accelMult: 1.35, steerMult: 1.25, shiftRpmFactor: 0.84, fuelBurnMult: 1.32, autoOpenFlaps: true, accentHex: '#f97316' },
          { id: 'track', label: 'GR Track', accelMult: 1.54, steerMult: 1.38, shiftRpmFactor: 0.93, fuelBurnMult: 1.56, autoOpenFlaps: true, accentHex: '#ef4444' },
        ]
      : [
          { id: 'eco', label: 'ECO', accelMult: 0.78, steerMult: 0.88, shiftRpmFactor: 0.45, fuelBurnMult: 0.76, autoOpenFlaps: false, accentHex: '#10b981' },
          { id: 'normal', label: 'Normal', accelMult: 1.0, steerMult: 1.0, shiftRpmFactor: 0.58, fuelBurnMult: 0.98, autoOpenFlaps: false, accentHex: '#38bdf8' },
          { id: 'sport', label: 'Sport', accelMult: 1.26, steerMult: 1.18, shiftRpmFactor: 0.78, fuelBurnMult: 1.24, autoOpenFlaps: isSportTrim, accentHex: '#ef4444' },
        ];
    return finalizeBrandSystem({
      brandName: 'Toyota',
      systemTitle: isGr ? 'GR Four Drive Mode' : 'Toyota Drive Mode',
      isSportTrim,
      hasExhaustFlaps,
      hasKeylessGo,
      hasModernInfotainment,
      modes,
      defaultModeId: 'normal',
    });
  }

  // Fallback for other brands
  return finalizeBrandSystem({
    brandName: car.config.brand,
    systemTitle: 'Tryb Jazdy (Drive Mode)',
    isSportTrim,
    hasExhaustFlaps,
    hasKeylessGo,
    hasModernInfotainment,
    modes: [
      { id: 'eco', label: 'Eco', accelMult: 0.8, steerMult: 0.9, shiftRpmFactor: 0.46, fuelBurnMult: 0.8, autoOpenFlaps: false, accentHex: '#10b981' },
      { id: 'normal', label: 'Comfort / Normal', accelMult: 1.0, steerMult: 1.0, shiftRpmFactor: 0.6, fuelBurnMult: 1.0, autoOpenFlaps: false, accentHex: '#38bdf8' },
      { id: 'sport', label: 'Sport', accelMult: 1.3, steerMult: 1.22, shiftRpmFactor: 0.82, fuelBurnMult: 1.3, autoOpenFlaps: isSportTrim, accentHex: '#ef4444' },
    ],
    defaultModeId: 'normal',
  });
}

// ============================================================================
// WEB AUDIO SYNTHESIZERS FOR POPS & BANGS, ENGINE REV, HORN, AND KEY FOB CHIRP
// ============================================================================
let lastPopsAudioMs = 0;
export function playExhaustPopsAndBangsAudio(intensity = 1) {
  const now = performance.now();
  if (now - lastPopsAudioMs < 320) return;
  lastPopsAudioMs = now;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const popCount = intensity > 1.2 ? 4 : 3;
    for (let i = 0; i < popCount; i++) {
      const delay = i * (0.075 + Math.random() * 0.045);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140 + Math.random() * 65, ctx.currentTime + delay);
      osc.frequency.exponentialRampToValueAtTime(38, ctx.currentTime + delay + 0.065);
      gain.gain.setValueAtTime(0.085 * Math.min(1.3, intensity), ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.07);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.075);
    }
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 600);
  } catch {
    // Ignore autoplay restrictions
  }
}

let lastRevAudioMs = 0;
export function playEngineRevAudio(
  rpm: number,
  maxRpmOrFlaps?: number | boolean,
  flapsOpenArg?: boolean
) {
  const now = performance.now();
  if (now - lastRevAudioMs < 180) return;
  lastRevAudioMs = now;
  const flapsOpen =
    typeof maxRpmOrFlaps === 'boolean' ? maxRpmOrFlaps : Boolean(flapsOpenArg);
  const maxRpm =
    typeof maxRpmOrFlaps === 'number' && maxRpmOrFlaps > 1000 ? maxRpmOrFlaps : 8000;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = flapsOpen ? 'sawtooth' : 'triangle';
    const baseFreq = 52 + (rpm / maxRpm) * (flapsOpen ? 210 : 155);
    osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(baseFreq * 1.12, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(flapsOpen ? 0.055 : 0.032, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.002, ctx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 260);
  } catch {
    // Ignore
  }
}

export function playCarHornAudio() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    for (const freq of [410, 512]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    }
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 450);
  } catch {
    // Ignore
  }
}

export function playKeyFobChirpAudio(lock: boolean) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const beeps = lock ? [0, 0.11] : [0];
    for (const d of beeps) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(lock ? 1480 : 1240, ctx.currentTime + d);
      gain.gain.setValueAtTime(0.045, ctx.currentTime + d);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + d + 0.075);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + d);
      osc.stop(ctx.currentTime + d + 0.08);
    }
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 350);
  } catch {
    // Ignore
  }
}

// ============================================================================
// REACTIVE SIDEWALK PEDESTRIANS (NPC) & EXHAUST POPS RENDERING
// ============================================================================
export interface SidewalkPedestrianNpc {
  id: string;
  side: 'left' | 'right';
  relDistM: number; // + ahead of player, - behind
  walkSpeedMps: number;
  walkDir: 1 | -1;
  shirtHex: string;
  hairHex: string;
  reaction: 'none' | 'admire_photo' | 'admire_cheer' | 'jump_angry';
  reactionTimerSec: number;
  jumpOffsetPx: number;
  bubbleText: string | null;
}

const PED_SHIRTS = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6', '#e2e8f0'];
const PED_HAIRS = ['#1e293b', '#451a03', '#27272a', '#78350f', '#0f172a'];
const ADMIRE_BUBBLES = [
  '📸 Ale fura! Robię fotę!',
  '🤩 Słyszysz ten wydech?!',
  '🔥 Strzały z wydechu!',
  '📱 Nagrywam na TikToka!',
  '👏 Sztos maszyna!',
];
const ANGRY_BUBBLES = [
  '🤬 Gdzie pędzisz wariacie?!',
  '😱 Uważaj przy chodniku!',
  '💢 Zwolnij szaleńcze!',
  '📢 Co trąbisz?!',
];

export function createInitialSidewalkPedestrians(count = 6): SidewalkPedestrianNpc[] {
  const list: SidewalkPedestrianNpc[] = [];
  for (let i = 0; i < count; i++) {
    list.push({
      id: `ped_${i + 1}`,
      side: i % 2 === 0 ? 'right' : 'left',
      relDistM: 22 + i * 24,
      walkSpeedMps: 1.15 + (i % 3) * 0.12,
      walkDir: i % 2 === 0 ? -1 : 1,
      shirtHex: PED_SHIRTS[i % PED_SHIRTS.length],
      hairHex: PED_HAIRS[i % PED_HAIRS.length],
      reaction: 'none',
      reactionTimerSec: 0,
      jumpOffsetPx: 0,
      bubbleText: null,
    });
  }
  return list;
}

export interface StepPedestriansParams {
  playerSpeedKmh?: number;
  speedKmh?: number;
  rpm?: number;
  playerLaneX?: number; // -1.25 left .. +1.25 right
  playerLaneOffset?: number;
  isSportOrLuxuryCar?: boolean;
  isSportsOrLuxuryCar?: boolean;
  isSportsOrLuxury?: boolean;
  isLuxuryOrSport?: boolean;
  highRpmOrRevving?: boolean;
  isHighRpmRevving?: boolean;
  revvingLoud?: boolean;
  exhaustFlapsOpen?: boolean;
  popsBangsActive: boolean;
  hornActive?: boolean;
  hornHonked?: boolean;
  allowPedestrians?: boolean;
  inBuiltUpZone?: boolean;
}

export function stepSidewalkPedestrians(
  peds: SidewalkPedestrianNpc[],
  dt: number,
  nowMsOrParams: number | StepPedestriansParams,
  maybeParams?: StepPedestriansParams
): SidewalkPedestrianNpc[] {
  const params: StepPedestriansParams =
    typeof nowMsOrParams === 'number' && maybeParams
      ? maybeParams
      : (nowMsOrParams as StepPedestriansParams);

  if (!params || params.allowPedestrians === false || params.inBuiltUpZone === false) return peds;
  const spdKmh = params.playerSpeedKmh ?? params.speedKmh ?? 0;
  const laneX =
    params.playerLaneX ??
    (typeof params.playerLaneOffset === 'number' ? params.playerLaneOffset * 2 : 0);
  const playerMps = spdKmh / 3.6;
  const isSportLuxury = Boolean(
    params.isSportOrLuxuryCar ??
      params.isSportsOrLuxuryCar ??
      params.isSportsOrLuxury ??
      params.isLuxuryOrSport
  );
  const isHighRpm = Boolean(
    params.highRpmOrRevving ??
      params.isHighRpmRevving ??
      params.revvingLoud ??
      ((params.rpm ?? 0) > 4200 && params.exhaustFlapsOpen)
  );
  const isHorn = Boolean(params.hornActive ?? params.hornHonked);

  for (const p of peds) {
    const isStoppedReacting = p.reaction !== 'none' && p.reactionTimerSec > 0;
    const pedWorldMps = isStoppedReacting ? 0 : p.walkDir * p.walkSpeedMps;
    p.relDistM -= (playerMps - pedWorldMps) * dt;

    if (p.reactionTimerSec > 0) {
      p.reactionTimerSec = Math.max(0, p.reactionTimerSec - dt);
      if (p.reactionTimerSec <= 0) {
        p.reaction = 'none';
        p.bubbleText = null;
      }
    }

    // Smooth recovery of jump offset
    if (p.reaction === 'jump_angry') {
      p.jumpOffsetPx = Math.min(14, p.jumpOffsetPx + 55 * dt);
    } else {
      p.jumpOffsetPx = Math.max(0, p.jumpOffsetPx - 25 * dt);
    }

    // Evaluate reactions when pedestrian is within [-12m .. +48m] of the player's car
    if (p.relDistM > -12 && p.relDistM < 48) {
      const nearRightCurb = p.side === 'right' && laneX > 0.92;
      const nearLeftCurb = p.side === 'left' && laneX < -0.92;
      const fastNearCurb = Math.abs(spdKmh) > 62 && (nearRightCurb || nearLeftCurb);

      if ((fastNearCurb || isHorn) && p.reaction !== 'jump_angry') {
        p.reaction = 'jump_angry';
        p.reactionTimerSec = 2.8;
        p.bubbleText = isHorn
          ? '📢 Co trąbisz?! Odskakuję!'
          : ANGRY_BUBBLES[Math.floor(Math.random() * ANGRY_BUBBLES.length)];
      } else if (
        p.reaction === 'none' &&
        (params.popsBangsActive || isHighRpm || isSportLuxury)
      ) {
        const shouldReact = params.popsBangsActive || isHighRpm ? true : Math.random() < 0.08;
        if (shouldReact) {
          p.reaction = Math.random() < 0.65 ? 'admire_photo' : 'admire_cheer';
          p.reactionTimerSec = 3.4;
          p.bubbleText = params.popsBangsActive
            ? '🔥 Strzały z wydechu! 📸'
            : ADMIRE_BUBBLES[Math.floor(Math.random() * ADMIRE_BUBBLES.length)];
        }
      }
    }

    // Respawn pedestrians so sidewalks stay populated forward and backward
    if (p.relDistM < -38) {
      p.relDistM = 135 + Math.random() * 40;
      p.side = Math.random() < 0.5 ? 'left' : 'right';
      p.shirtHex = PED_SHIRTS[Math.floor(Math.random() * PED_SHIRTS.length)];
      p.reaction = 'none';
      p.reactionTimerSec = 0;
      p.bubbleText = null;
      p.jumpOffsetPx = 0;
    } else if (p.relDistM > 185) {
      p.relDistM = -28 - Math.random() * 10;
      p.reaction = 'none';
      p.reactionTimerSec = 0;
      p.bubbleText = null;
    }
  }
  return peds;
}

export function drawTopDownPedestrians(
  ctx: CanvasRenderingContext2D,
  peds: SidewalkPedestrianNpc[],
  playerScreenY: number,
  roadLeft: number,
  roadW: number,
  pxPerM: number,
  nowMs: number
) {
  const playerScreenX = roadLeft + roadW * 0.72;

  for (const p of peds) {
    const py = playerScreenY - p.relDistM * pxPerM;
    if (py < -40 || py > ctx.canvas.height + 40) continue;

    const baseSideX = p.side === 'left' ? roadLeft - 22 - p.jumpOffsetPx : roadLeft + roadW + 22 + p.jumpOffsetPx;
    const walkWobble = p.reaction === 'none' ? Math.sin(nowMs / 180 + p.relDistM) * 2.5 : 0;
    const px = baseSideX;

    // Angle towards player car when admiring or jumping, otherwise along sidewalk
    const angleToCar = Math.atan2(playerScreenY - py, playerScreenX - px);
    const bodyAngle =
      p.reaction !== 'none'
        ? angleToCar
        : p.walkDir > 0
          ? -Math.PI / 2
          : Math.PI / 2;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(bodyAngle);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(1, 2, 7, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shoulders / Torso
    ctx.fillStyle = p.shirtHex;
    drawRoundedRect(ctx, -4.5, -7.5, 9, 15, 4);
    ctx.fill();

    // Arms (holding phone up if taking photo, or raised if cheering/jumping!)
    ctx.fillStyle = '#f1c27d';
    if (p.reaction === 'admire_photo') {
      ctx.fillRect(3, -5, 6, 2.5);
      ctx.fillRect(3, 2.5, 6, 2.5);
      // Smartphone in hands
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(8, -3, 3, 6);
      // Camera flash!
      if (Math.floor(nowMs / 240) % 2 === 0) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.92)';
        ctx.beginPath();
        ctx.arc(11, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p.reaction === 'admire_cheer' || p.reaction === 'jump_angry') {
      ctx.fillRect(1, -10, 6, 2.5);
      ctx.fillRect(1, 7.5, 6, 2.5);
    } else {
      ctx.fillRect(-1 + walkWobble, -9, 5, 2.2);
      ctx.fillRect(-1 - walkWobble, 6.8, 5, 2.2);
    }

    // Head
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(1, 0, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.hairHex;
    ctx.beginPath();
    ctx.arc(-0.5, 0, 4.6, Math.PI * 0.45, Math.PI * 1.55);
    ctx.fill();

    ctx.restore();

    // Floating reaction bubble in upright screen coordinates
    if (p.bubbleText) {
      ctx.save();
      ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
      const tw = ctx.measureText(p.bubbleText).width;
      const bw = Math.min(170, Math.max(68, tw + 12));
      const bh = 18;
      const bx = Math.max(6, Math.min(ctx.canvas.width - bw - 6, px - bw / 2));
      const by = py - 24;

      ctx.fillStyle =
        p.reaction === 'jump_angry' ? 'rgba(127, 29, 29, 0.94)' : 'rgba(15, 23, 42, 0.92)';
      drawRoundedRect(ctx, bx, by, bw, bh, 6);
      ctx.fill();
      ctx.strokeStyle = p.reaction === 'jump_angry' ? '#f87171' : '#38bdf8';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.bubbleText, bx + bw / 2, by + bh / 2 + 0.5, bw - 8);
      ctx.restore();
    }
  }
}

export function draw25DPedestrians(
  ctx: CanvasRenderingContext2D,
  peds: SidewalkPedestrianNpc[],
  cw: number,
  horizonY: number,
  roadBaseY: number,
  vanishX: number,
  farHalfW: number,
  nearHalfW: number,
  camOffsetX: number,
  nowMs = performance.now(),
  hasNightVision = false
) {
  const nearCenterX = cw * 0.5 - camOffsetX;
  const visible = [...peds]
    .filter((p) => p.relDistM > 3 && p.relDistM < 135)
    .sort((a, b) => b.relDistM - a.relDistM);

  for (const p of visible) {
    const depth = Math.max(0.04, Math.min(1, 1 - p.relDistM / 135));
    const t = Math.pow(depth, 1.85);
    const py = horizonY + t * (roadBaseY - horizonY);
    const centerX = vanishX + (nearCenterX - vanishX) * t;
    const halfRoad = farHalfW + t * (nearHalfW - farHalfW);
    const sc = 0.25 + t * 0.95;

    const sideSign = p.side === 'left' ? -1 : 1;
    const px = centerX + sideSign * (halfRoad + (14 + p.jumpOffsetPx) * sc);

    const personH = 28 * sc;
    const personW = 10 * sc;

    ctx.save();
    if (hasNightVision) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(px - personW * 0.8, py - personH * 1.05, personW * 1.6, personH * 1.1);
    }

    // Legs
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(px - personW * 0.38, py - personH * 0.42, personW * 0.32, personH * 0.42);
    ctx.fillRect(px + personW * 0.06, py - personH * 0.42, personW * 0.32, personH * 0.42);

    // Torso
    ctx.fillStyle = p.shirtHex;
    drawRoundedRect(ctx, px - personW / 2, py - personH * 0.82, personW, personH * 0.44, 3 * sc);
    ctx.fill();

    // Head
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(px, py - personH * 0.92, Math.max(2, 4.2 * sc), 0, Math.PI * 2);
    ctx.fill();

    // Smartphone camera flash when admiring in 2.5D!
    if (p.reaction === 'admire_photo' && Math.floor(nowMs / 240) % 2 === 0) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(px - sideSign * 6 * sc, py - personH * 0.75, Math.max(2.5, 5.5 * sc), 0, Math.PI * 2);
      ctx.fill();
    }

    // Speech bubble in 2.5D when close enough
    if (p.bubbleText && sc > 0.34) {
      ctx.font = `700 ${Math.max(8, Math.round(9.5 * sc))}px "Plus Jakarta Sans", sans-serif`;
      const tw = ctx.measureText(p.bubbleText).width;
      const bw = Math.min(165, Math.max(64, tw + 10));
      const bh = 16 * Math.max(0.8, sc);
      const bx = px - bw / 2;
      const by = py - personH - bh - 4;
      ctx.fillStyle =
        p.reaction === 'jump_angry' ? 'rgba(127, 29, 29, 0.92)' : 'rgba(15, 23, 42, 0.92)';
      drawRoundedRect(ctx, bx, by, bw, bh, 5);
      ctx.fill();
      ctx.strokeStyle = p.reaction === 'jump_angry' ? '#f87171' : '#38bdf8';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.bubbleText, px, by + bh / 2, bw - 6);
    }
    ctx.restore();
  }
}

export function drawExhaustPops2D(
  ctx: CanvasRenderingContext2D,
  carX: number,
  carY: number,
  carAngleRad: number,
  carLength: number,
  carWidth: number,
  popsTimerSec: number,
  trunkOpen = false
) {
  if (popsTimerSec <= 0 && !trunkOpen) return;
  const nowMs = performance.now();

  const hl = carLength / 2;
  const hw = carWidth / 2;

  ctx.save();
  ctx.translate(carX, carY);
  ctx.rotate(carAngleRad);

  // Open trunk lid indicator when toggled via Key Fob
  if (trunkOpen) {
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, -hl - 5, -hw + 5, 7, carWidth - 10, 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Twin exhaust pops & bangs flames behind rear bumper
  if (popsTimerSec > 0) {
    const flicker = 0.7 + Math.abs(Math.sin(nowMs / 35)) * 0.65;
    for (const sideY of [-hw + 7, hw - 7]) {
      const flameLen = (11 + Math.random() * 9) * flicker;
      const grad = ctx.createLinearGradient(-hl - 2, sideY, -hl - 2 - flameLen, sideY);
      grad.addColorStop(0, '#60a5fa');
      grad.addColorStop(0.35, '#f97316');
      grad.addColorStop(0.75, '#ef4444');
      grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-hl - 1, sideY - 3);
      ctx.lineTo(-hl - 2 - flameLen, sideY);
      ctx.lineTo(-hl - 1, sideY + 3);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

// ============================================================================
// BOTTOM INSTRUMENT CLUSTER DIAL WITH PHYSICAL/DIGITAL NEEDLE
// ============================================================================
const ClusterGaugeWithNeedle: React.FC<{
  value: number;
  min?: number;
  max: number;
  title: string;
  unit: string;
  displayText: string;
  subText?: string;
  needleColor?: string;
  accentColor?: string;
  dangerFromRatio?: number;
  size?: number;
  tickLabels?: string[];
}> = ({
  value,
  min = 0,
  max,
  title,
  unit,
  displayText,
  subText,
  needleColor = '#ef4444',
  accentColor = '#38bdf8',
  dangerFromRatio = 0.82,
  size = 86,
  tickLabels,
}) => {
  const ratio = Math.max(0, Math.min(1, (value - min) / Math.max(1, max - min)));
  const angleDeg = -132 + ratio * 264;

  return (
    <div
      className="relative rounded-full border border-slate-700/90 bg-slate-950 shadow-inner flex flex-col items-center justify-center shrink-0"
      style={{
        width: size,
        height: size,
        background: 'radial-gradient(circle at 50% 42%, #172033 0%, #070b13 78%)',
      }}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none">
        {/* Outer arc */}
        <circle
          cx="50"
          cy="50"
          r="43"
          fill="none"
          stroke="rgba(148, 163, 184, 0.16)"
          strokeWidth="3"
        />
        {/* Ticks */}
        {Array.from({ length: 13 }).map((_, idx) => {
          const frac = idx / 12;
          const deg = -132 + frac * 264;
          const isDanger = frac >= dangerFromRatio;
          return (
            <line
              key={idx}
              x1="50"
              y1="7"
              x2="50"
              y2={idx % 2 === 0 ? '15.5' : '11.5'}
              stroke={isDanger ? '#ef4444' : idx % 2 === 0 ? '#e2e8f0' : '#64748b'}
              strokeWidth={idx % 2 === 0 ? '2.2' : '1.3'}
              transform={`rotate(${deg} 50 50)`}
            />
          );
        })}
        {/* Optional micro tick labels */}
        {tickLabels &&
          tickLabels.map((lbl, i) => {
            const frac = i / Math.max(1, tickLabels.length - 1);
            const rad = ((-132 + frac * 264 - 90) * Math.PI) / 180;
            const tx = 50 + Math.cos(rad) * 28.5;
            const ty = 50 + Math.sin(rad) * 28.5 + 2.5;
            return (
              <text
                key={i}
                x={tx}
                y={ty}
                textAnchor="middle"
                fill={frac >= dangerFromRatio ? '#f87171' : '#94a3b8'}
                fontSize="7"
                fontWeight="700"
                fontFamily="monospace"
              >
                {lbl}
              </text>
            );
          })}
        {/* Physical Moving Needle */}
        <g
          style={{
            transform: `rotate(${angleDeg}deg)`,
            transformOrigin: '50px 50px',
            transition: 'transform 55ms linear',
          }}
        >
          <line
            x1="50"
            y1="54"
            x2="50"
            y2="13"
            stroke={needleColor}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="50" cy="50" r="4.8" fill="#1e293b" stroke={accentColor} strokeWidth="1.8" />
        </g>
      </svg>

      <div className="relative z-10 mt-6 text-center leading-none">
        <p className="font-mono text-[11px] sm:text-xs font-extrabold text-white tabular-nums">
          {displayText}
        </p>
        <p className="text-[7px] font-mono text-slate-400 uppercase tracking-wider">{unit}</p>
        {subText && (
          <p className="text-[7px] font-mono font-bold mt-0.5" style={{ color: accentColor }}>
            {subText}
          </p>
        )}
      </div>
      <span className="absolute top-2.5 text-[7px] font-mono font-bold tracking-wider text-slate-400 uppercase">
        {title}
      </span>
    </div>
  );
};

// ============================================================================
// INTERACTIVE SMART KEY FOB WIDGET (IN CORNER OF SCREEN)
// ============================================================================
export interface InteractiveKeyFobWidgetProps {
  car?: OwnedCar;
  brandName?: string;
  fobState?: KeyFobState;
  isLocked?: boolean;
  trunkOpen?: boolean;
  hazardActive?: boolean;
  hazardFlashing?: boolean;
  onToggleLock?: (locked: boolean) => void;
  onLock?: () => void;
  onUnlock?: () => void;
  onToggleTrunk: () => void;
  onTriggerHornAndLocate?: () => void;
  onTriggerHornAndHazards?: () => void;
  onHornAndHazard?: () => void;
}

export const InteractiveKeyFobWidget: React.FC<InteractiveKeyFobWidgetProps> = ({
  car,
  brandName,
  fobState,
  isLocked: isLockedProp,
  trunkOpen: trunkOpenProp,
  hazardActive,
  hazardFlashing,
  onToggleLock,
  onLock,
  onUnlock,
  onToggleTrunk,
  onTriggerHornAndLocate,
  onTriggerHornAndHazards,
  onHornAndHazard,
}) => {
  const [expanded, setExpanded] = useState<boolean>(true);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);

  const brand = brandName || car?.config.brand || 'AUTO';
  const isLocked = fobState ? fobState.isLocked : Boolean(isLockedProp);
  const trunkOpen = fobState ? fobState.trunkOpen : Boolean(trunkOpenProp);
  const isHazardActive = Boolean(
    hazardActive ||
      hazardFlashing ||
      (fobState && fobState.hazardFlashUntilMs > performance.now())
  );

  const showToast = (msg: string) => {
    setLastFeedback(msg);
    window.setTimeout(() => {
      setLastFeedback((cur) => (cur === msg ? null : cur));
    }, 2200);
  };

  return (
    <div className="pointer-events-auto absolute top-[100px] sm:top-[122px] right-2 z-30 flex flex-col items-end gap-1 select-none">
      {!expanded ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-2xl border border-slate-600/90 bg-slate-950/90 hover:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-100 shadow-xl cursor-pointer backdrop-blur-md"
          title="Otwórz interaktywny kluczyk Smart Key (Keyless)"
        >
          <KeyRound className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>🔑 Kluczyk ({brand})</span>
          <span className="text-[10px] font-mono text-emerald-400">{isLocked ? '🔒' : '🔓'}</span>
        </button>
      ) : (
        <div className="w-[158px] sm:w-[172px] rounded-[24px] border-2 border-slate-600/90 bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 p-2.5 shadow-2xl backdrop-blur-md text-slate-100">
          {/* Metallic key ring top loop + brand header */}
          <div className="flex items-center justify-between gap-1 pb-1.5 mb-1.5 border-b border-slate-700/80">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" title="Sygnał Keyless Go aktywny" />
              <span className="font-display text-[10px] font-extrabold tracking-wider text-slate-200 uppercase truncate">
                {brand} KEY
              </span>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="p-0.5 rounded text-slate-400 hover:text-white cursor-pointer"
              aria-label="Zwiń kluczyk"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 4 Physical Fob Buttons: Lock, Unlock, Trunk, Horn/Locate */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (onLock) onLock();
                else onToggleLock?.(true);
                playKeyFobChirpAudio(true);
                showToast('🔒 Auto zamknięte (2x kierunkowskazy)');
              }}
              className={`min-h-[36px] rounded-xl border px-2 py-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-transform active:scale-95 cursor-pointer ${
                isLocked
                  ? 'border-emerald-400/80 bg-emerald-950/90 text-emerald-200'
                  : 'border-slate-700 bg-slate-900/90 hover:bg-slate-800 text-slate-200'
              }`}
            >
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Zamknij</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (onUnlock) onUnlock();
                else onToggleLock?.(false);
                playKeyFobChirpAudio(false);
                showToast('🔓 Auto otwarte (Keyless Welcome)');
              }}
              className={`min-h-[36px] rounded-xl border px-2 py-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-transform active:scale-95 cursor-pointer ${
                !isLocked
                  ? 'border-sky-400/80 bg-sky-950/90 text-sky-200'
                  : 'border-slate-700 bg-slate-900/90 hover:bg-slate-800 text-slate-200'
              }`}
            >
              <Unlock className="w-3.5 h-3.5 text-sky-400" />
              <span>Otwórz</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleTrunk();
                playKeyFobChirpAudio(false);
                showToast(!trunkOpen ? '🧳 Bagażnik otwarty zdalnie' : '🧳 Bagażnik zamknięty');
              }}
              className={`min-h-[36px] rounded-xl border px-2 py-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-transform active:scale-95 cursor-pointer ${
                trunkOpen
                  ? 'border-amber-400 bg-amber-950/90 text-amber-200'
                  : 'border-slate-700 bg-slate-900/90 hover:bg-slate-800 text-slate-200'
              }`}
            >
              <span className="text-xs leading-none">🧳</span>
              <span>{trunkOpen ? 'Zamknij bag.' : 'Bagażnik'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onTriggerHornAndLocate?.();
                onTriggerHornAndHazards?.();
                onHornAndHazard?.();
                playCarHornAudio();
                showToast('📢 Klakson + Światła awaryjne!');
              }}
              className={`min-h-[36px] rounded-xl border px-2 py-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-transform active:scale-95 cursor-pointer ${
                isHazardActive
                  ? 'border-rose-400 bg-rose-600 text-white animate-pulse'
                  : 'border-rose-500/40 bg-rose-950/70 hover:bg-rose-900 text-rose-200'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5 text-rose-300" />
              <span>Klakson/Aw.</span>
            </button>
          </div>

          <div className="mt-1.5 pt-1 border-t border-slate-800 flex items-center justify-between text-[9px] font-mono text-slate-400">
            <span>KEYLESS GO</span>
            <span className={isLocked ? 'text-emerald-400 font-bold' : 'text-sky-400 font-bold'}>
              {isLocked ? '🔒 ZARYGLOWANY' : '🔓 OTWARTY'}
            </span>
          </div>
        </div>
      )}

      {(lastFeedback || fobState?.statusToast) && (
        <div className="rounded-xl border border-amber-400/70 bg-slate-950/95 px-2.5 py-1 text-[10px] font-bold text-amber-200 shadow-xl">
          {lastFeedback || fobState?.statusToast}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// INTERACTIVE INFOTAINMENT / MULTIMEDIA SCREEN MODAL FOR MODERN CARS
// ============================================================================
export const AMBIENT_LIGHT_PRESETS = [
  { id: 'sky', label: 'Lodowy Błękit', hex: '#38bdf8' },
  { id: 'red', label: 'Czerwień RS / Sport', hex: '#ef4444' },
  { id: 'purple', label: 'Fiolet MBUX Lounge', hex: '#a855f7' },
  { id: 'amber', label: 'Złoty Bursztyn BMW', hex: '#f59e0b' },
  { id: 'emerald', label: 'Szmaragd Matrix', hex: '#10b981' },
  { id: 'rose', label: 'Neon Miami Pink', hex: '#ec4899' },
];

export interface InfotainmentScreenModalProps {
  car: OwnedCar;
  driveSystem?: BrandDriveModeSystem;
  modeSystem?: BrandDriveModeSystem;
  brandSystem?: BrandDriveModeSystem;
  activeModeId?: string;
  activeMode?: BrandDriveModeOption;
  onSelectMode: (modeId: string) => void;
  exhaustFlapsOpen: boolean;
  onToggleExhaustFlaps?: () => void;
  onToggleFlaps?: () => void;
  ambientHex?: string;
  ambientColorHex?: string;
  onChangeAmbientHex?: (hex: string) => void;
  onSelectAmbientColor?: (hex: string) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  individualConfig?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onChangeIndividualConfig?: (next: any) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  individualSetup?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onChangeIndividualSetup?: (next: any) => void;
  speedKmh?: number;
  rpm?: number;
  engineTempC?: number;
  fuelPct?: number;
  destinationLabel?: string;
  distanceKm?: number;
  onClose: () => void;
}

export const InfotainmentScreenModal: React.FC<InfotainmentScreenModalProps> = ({
  car,
  driveSystem: driveSystemProp,
  modeSystem,
  brandSystem,
  activeModeId: activeModeIdProp,
  activeMode,
  onSelectMode,
  exhaustFlapsOpen,
  onToggleExhaustFlaps,
  onToggleFlaps,
  ambientHex: ambientHexProp,
  ambientColorHex,
  onChangeAmbientHex,
  onSelectAmbientColor,
  individualConfig,
  onChangeIndividualConfig,
  individualSetup,
  onChangeIndividualSetup,
  speedKmh = 0,
  rpm = 850,
  engineTempC = 90,
  fuelPct = 100,
  destinationLabel = 'Trasa swobodna',
  onClose,
}) => {
  const [tab, setTab] = useState<'drive' | 'ambient' | 'telemetry'>('drive');

  const sys =
    driveSystemProp || modeSystem || brandSystem || getBrandDriveModeSystem(car);
  const currentModeId = activeModeIdProp || activeMode?.id || sys.defaultModeId;
  const currentAmbientHex = ambientHexProp || ambientColorHex || '#38bdf8';
  const handleAmbientChange = (hex: string) => {
    onChangeAmbientHex?.(hex);
    onSelectAmbientColor?.(hex);
  };
  const handleToggleFlaps = () => {
    onToggleExhaustFlaps?.();
    onToggleFlaps?.();
  };

  const curIndiv = individualConfig || individualSetup || {
    engine: 'Sport',
    steering: 'Sport',
    exhaust: exhaustFlapsOpen ? 'Otwarte' : 'Cichy',
  };
  const updateIndiv = (patch: Record<string, string>) => {
    const next = { ...curIndiv, ...patch };
    onChangeIndividualConfig?.(next);
    onChangeIndividualSetup?.(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-6 backdrop-blur-sm select-none">
      <div
        className="w-full max-w-2xl rounded-3xl border-2 bg-slate-950 p-4 sm:p-6 text-slate-100 shadow-2xl space-y-4"
        style={{
          borderColor: currentAmbientHex,
          boxShadow: `0 0 32px ${currentAmbientHex}33`,
        }}
      >
        {/* Top System Header */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center border"
              style={{ borderColor: currentAmbientHex, backgroundColor: `${currentAmbientHex}22` }}
            >
              <Monitor className="w-5 h-5" style={{ color: currentAmbientHex }} />
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                System Multimedialny & Kokpit ({car.year})
              </p>
              <h3 className="font-display text-base sm:text-lg font-bold text-white">
                {car.config.brand} {car.config.modelName} · {sys.systemTitle}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-900/90 p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => setTab('drive')}
            className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'drive' ? 'bg-slate-800 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Tryby & Wydech</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('ambient')}
            className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'ambient' ? 'bg-slate-800 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Oświetlenie Ambient</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('telemetry')}
            className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'telemetry' ? 'bg-slate-800 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Nawigacja & Telemetria</span>
          </button>
        </div>

        {/* TAB 1: DRIVE MODES, INDIVIDUAL CONFIG & EXHAUST FLAPS */}
        {tab === 'drive' && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold text-slate-300 mb-2">
                Wybierz tryb producenta ({sys.systemTitle}):
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {sys.modes.map((m) => {
                  const active = m.id === currentModeId;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSelectMode(m.id)}
                      className={`min-h-[44px] rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white shadow-lg'
                          : 'border-slate-800 bg-slate-900/50 text-slate-300 hover:border-slate-700'
                      }`}
                      style={active ? { borderColor: m.accentHex, boxShadow: `0 0 12px ${m.accentHex}33` } : undefined}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs">{m.label}</span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {Math.round(m.accelMult * 100)}% mocy
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Skręt: {Math.round(m.steerMult * 100)}% · Spalanie: x{m.fuelBurnMult.toFixed(2)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Individual Mode Customizer */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-3 space-y-2.5">
              <p className="text-xs font-bold text-slate-200">
                Konfiguracja profilu INDIVIDUAL / MY SENSE / M SETUP:
              </p>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block mb-1">Silnik & Reakcja:</span>
                  <button
                    type="button"
                    onClick={() => {
                      const isLower = typeof curIndiv.engine === 'string' && curIndiv.engine === curIndiv.engine.toLowerCase();
                      const order = isLower ? ['comfort', 'sport', 'race'] : ['Comfort', 'Sport', 'Race'];
                      const next = order[(order.indexOf(curIndiv.engine) + 1) % order.length];
                      updateIndiv({ engine: next });
                    }}
                    className="w-full min-h-[36px] rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-bold text-sky-300 uppercase cursor-pointer"
                  >
                    {String(curIndiv.engine)}
                  </button>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block mb-1">Układ kierowniczy:</span>
                  <button
                    type="button"
                    onClick={() => {
                      const isLower = typeof curIndiv.steering === 'string' && curIndiv.steering === curIndiv.steering.toLowerCase();
                      const next = isLower
                        ? curIndiv.steering === 'comfort'
                          ? 'sport'
                          : 'comfort'
                        : curIndiv.steering === 'Comfort'
                          ? 'Sport'
                          : 'Comfort';
                      updateIndiv({ steering: next });
                    }}
                    className="w-full min-h-[36px] rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-bold text-emerald-300 uppercase cursor-pointer"
                  >
                    {String(curIndiv.steering)}
                  </button>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block mb-1">Klapy wydechu:</span>
                  <button
                    type="button"
                    onClick={() => {
                      handleToggleFlaps();
                      const isEng = curIndiv.exhaust === 'quiet' || curIndiv.exhaust === 'loud';
                      updateIndiv({
                        exhaust: isEng
                          ? !exhaustFlapsOpen
                            ? 'loud'
                            : 'quiet'
                          : !exhaustFlapsOpen
                            ? 'Otwarte'
                            : 'Cichy',
                      });
                    }}
                    className="w-full min-h-[36px] rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-bold text-rose-300 cursor-pointer"
                  >
                    {exhaustFlapsOpen ? '🔥 Otwarte (Pops)' : '🔇 Zamknięte'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: AMBIENT LIGHTING */}
        {tab === 'ambient' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-300">
              Wybierz kolor oświetlenia ambientowego LED na desce rozdzielczej, drzwiach i zegarach:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {AMBIENT_LIGHT_PRESETS.map((p) => {
                const selected = currentAmbientHex.toLowerCase() === p.hex.toLowerCase();
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleAmbientChange(p.hex)}
                    className={`min-h-[48px] rounded-2xl border p-3 flex items-center gap-2.5 cursor-pointer transition-all ${
                      selected ? 'bg-slate-900 text-white' : 'border-slate-800 bg-slate-900/50 text-slate-300'
                    }`}
                    style={selected ? { borderColor: p.hex, boxShadow: `0 0 14px ${p.hex}44` } : undefined}
                  >
                    <span
                      className="w-5 h-5 rounded-full shrink-0 border border-white/30"
                      style={{ backgroundColor: p.hex, boxShadow: `0 0 10px ${p.hex}` }}
                    />
                    <span className="text-xs font-bold">{p.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: NAVIGATION & TELEMETRY */}
        {tab === 'telemetry' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
              <p className="text-[10px] text-slate-400">Cel Nawigacji GPS</p>
              <p className="text-sm font-bold text-emerald-300 truncate mt-0.5">{destinationLabel}</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
              <p className="text-[10px] text-slate-400">Moc & Obroty</p>
              <p className="font-mono text-sm font-bold text-white mt-0.5">
                {car.config.hp} KM · {Math.round(rpm)} RPM
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
              <p className="text-[10px] text-slate-400">Temp. Oleju / Silnika</p>
              <p className="font-mono text-sm font-bold text-amber-300 mt-0.5">
                {Math.round(engineTempC)}°C (Optymalna)
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
              <p className="text-[10px] text-slate-400">Prędkość & Paliwo</p>
              <p className="font-mono text-sm font-bold text-sky-300 mt-0.5">
                {Math.round(speedKmh)} km/h · {Math.round(fuelPct)}%
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// UNIFIED NON-OVERLAPPING BOTTOM INSTRUMENT CLUSTER, GEARBOX & MULTI-TOUCH DOCK
// ============================================================================
export interface DrivingBottomCockpitDockProps {
  car: OwnedCar;
  driveSystem?: BrandDriveModeSystem;
  modeSystem?: BrandDriveModeSystem;
  brandSystem?: BrandDriveModeSystem;
  activeModeId?: string;
  activeMode?: BrandDriveModeOption;
  onSelectMode: (modeId: string) => void;
  gearbox: GearboxPosition;
  onSelectGearbox: (g: GearboxPosition) => void;
  activeGearLabel?: string; // e.g. 'P', 'R', 'N', 'D3', 'S4'
  displayGearLabel?: string;
  gearNum?: number;
  engineRunning: boolean;
  onToggleEngine: () => void;
  exhaustFlapsOpen: boolean;
  onToggleExhaustFlaps: () => void;
  popsBangsActive: boolean;
  sportResponseSec?: number;
  sportResponseRemainingSec?: number;
  onTriggerSportResponse?: () => void;
  speedKmh: number;
  rpm: number;
  maxRpm?: number;
  fuelPct: number;
  engineTempC: number;
  currentBurnL100?: number;
  activeTouchState?: { left: boolean; right: boolean; up: boolean; down: boolean };
  keysState?: { left: boolean; right: boolean; up: boolean; down: boolean };
  onSetTouchControl?: (dir: TouchInputDirection, active: boolean) => void;
  onTouchInput?: (dir: TouchInputDirection, active: boolean) => void;
  controlsRef?: React.MutableRefObject<{
    left: boolean;
    right: boolean;
    up: boolean;
    down: boolean;
  }>;
  onOpenInfotainment: () => void;
  ambientHex?: string;
  topExtraActions?: React.ReactNode;
  extraUtilityRow?: React.ReactNode;
  onExitCar?: () => void;
  onOpenDestinationModal?: () => void;
  roadBadge?: string;
  speedLimitKmh?: number;
  onOpenSpeedLimit?: () => void;
  headlightsMode?: 'off' | 'drl' | 'low';
  hasAutoLights?: boolean;
  lightsMissingViolation?: boolean;
  onCycleHeadlights?: () => void;
  techPct?: number;
  backpackCount?: number;
  onOpenBackpack?: () => void;
  onOpenGps?: () => void;
  isAutopilotActive?: boolean;
  destLabel?: string | null;
  radioLabel?: string;
  radioActive?: boolean;
  radioMuted?: boolean;
  onCycleRadio?: () => void;
  onToggleRadioMute?: () => void;
  isCarCharging?: boolean;
  phoneBatteryPct?: number;
  phoneMaxChargeCap?: number;
  onToggleCarCharge?: () => void;
  carToolsExtra?: React.ReactNode;
}

export const DrivingBottomCockpitDock: React.FC<DrivingBottomCockpitDockProps> = ({
  car,
  driveSystem: driveSystemProp,
  modeSystem,
  brandSystem,
  activeModeId: activeModeIdProp,
  activeMode: activeModeProp,
  onSelectMode,
  gearbox,
  onSelectGearbox,
  activeGearLabel,
  displayGearLabel,
  gearNum,
  engineRunning,
  onToggleEngine,
  exhaustFlapsOpen,
  onToggleExhaustFlaps,
  popsBangsActive,
  speedKmh,
  rpm,
  maxRpm: maxRpmProp,
  fuelPct,
  engineTempC,
  currentBurnL100: currentBurnL100Prop,
  activeTouchState,
  keysState,
  onSetTouchControl,
  onTouchInput,
  controlsRef,
  onOpenInfotainment,
  topExtraActions,
  extraUtilityRow,
  onExitCar,
  onOpenDestinationModal,
  roadBadge = 'MIASTO',
  speedLimitKmh = 50,
  onOpenSpeedLimit,
  headlightsMode = 'low',
  hasAutoLights = false,
  lightsMissingViolation = false,
  onCycleHeadlights,
  techPct,
  backpackCount = 0,
  onOpenBackpack,
  onOpenGps,
  isAutopilotActive = false,
  destLabel,
  radioLabel = 'Radio',
  radioActive = false,
  radioMuted = false,
  onCycleRadio,
  onToggleRadioMute,
  isCarCharging = false,
  phoneBatteryPct = 100,
  phoneMaxChargeCap = 100,
  onToggleCarCharge,
  carToolsExtra,
}) => {
  const [localTouchUi, setLocalTouchUi] = useState({
    left: false,
    right: false,
    up: false,
    down: false,
  });
  const [toolsDrawerOpen, setToolsDrawerOpen] = useState(false);

  const driveSystem =
    driveSystemProp || modeSystem || brandSystem || getBrandDriveModeSystem(car);
  const currentModeId = activeModeIdProp || activeModeProp?.id || driveSystem.defaultModeId;
  const activeMode =
    activeModeProp ||
    driveSystem.modes.find((m) => m.id === currentModeId) ||
    driveSystem.modes[0];

  const maxRpm = maxRpmProp || driveSystem.maxRpm || 8000;
  const absSpeed = Math.abs(speedKmh);
  const resolvedTechPct = Math.round(techPct ?? car.techPct ?? 100);
  const isSpeedingNow = absSpeed > speedLimitKmh + 2;

  const resolvedGearLabel =
    activeGearLabel ||
    displayGearLabel ||
    (gearbox === 'P' || gearbox === 'R' || gearbox === 'N'
      ? gearbox
      : `${gearbox}${gearNum || 1}`);

  const baseBurn =
    (car.config as { fuelConsumptionL100?: number }).fuelConsumptionL100 || 7.5;
  const currentBurnL100 =
    currentBurnL100Prop ??
    (engineRunning
      ? Number(
          (
            baseBurn *
            activeMode.fuelBurnMult *
            (0.65 + (rpm / maxRpm) * 0.95)
          ).toFixed(1)
        )
      : 0);

  const touchState = activeTouchState || keysState || localTouchUi;

  const setDirectionActive = (dir: TouchInputDirection, active: boolean) => {
    if (controlsRef) {
      controlsRef.current[dir] = active;
    }
    onSetTouchControl?.(dir, active);
    onTouchInput?.(dir, active);
    setLocalTouchUi((prev) => (prev[dir] === active ? prev : { ...prev, [dir]: active }));
  };

  const releaseAllRef = useRef<() => void>(() => {});
  releaseAllRef.current = () => {
    (['left', 'right', 'up', 'down'] as TouchInputDirection[]).forEach((dir) => {
      if (controlsRef) controlsRef.current[dir] = false;
      onSetTouchControl?.(dir, false);
      onTouchInput?.(dir, false);
    });
  };

  useEffect(() => {
    return () => {
      releaseAllRef.current();
    };
  }, []);

  const bindMultiTouchButton = (dir: TouchInputDirection) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
      setDirectionActive(dir, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      setDirectionActive(dir, false);
    },
    onPointerCancel: () => {
      setDirectionActive(dir, false);
    },
    onLostPointerCapture: () => {
      setDirectionActive(dir, false);
    },
    onContextMenu: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
    },
    style: {
      touchAction: 'none' as const,
      userSelect: 'none' as const,
      WebkitUserSelect: 'none' as const,
    },
  });

  const lightsOn = headlightsMode !== 'off';
  const lightsLabel =
    headlightsMode === 'low'
      ? 'Światła ON'
      : headlightsMode === 'drl'
        ? hasAutoLights
          ? 'Auto DRL'
          : 'DRL ON'
        : 'Światła OFF';

  return (
    <div className="relative select-none w-full space-y-1">
      {/* Expandable Secondary Car Systems Drawer (Start/Stop, Ekran, Wydech, ADAS, Schowek, Styl jazdy) */}
      {toolsDrawerOpen && (
        <div className="rounded-xl border border-white/20 bg-slate-950/90 p-2 shadow-2xl space-y-1.5 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-white/10">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[11px] font-bold text-white truncate">
                {car.config.brand} {car.config.modelName}
              </span>
              <span className="font-mono text-[10px] text-slate-400 tabular-nums shrink-0">
                Stan: {resolvedTechPct}%
              </span>
            </div>
            <button
              type="button"
              onClick={() => setToolsDrawerOpen(false)}
              className="rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              aria-label="Zamknij opcje auta"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {driveSystem.hasKeylessGo && (
              <button
                type="button"
                onClick={onToggleEngine}
                className={`h-7 inline-flex items-center gap-1 rounded-lg border px-2 text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                  engineRunning
                    ? 'border-emerald-400/60 bg-emerald-950/70 text-emerald-200'
                    : 'border-rose-500/80 bg-rose-950/75 text-rose-200 animate-pulse'
                }`}
              >
                <Power className="w-3 h-3 shrink-0" />
                <span>{engineRunning ? 'START/STOP' : 'START'}</span>
              </button>
            )}

            {driveSystem.hasExhaustFlaps && (
              <button
                type="button"
                onClick={onToggleExhaustFlaps}
                className={`h-7 inline-flex items-center gap-1 rounded-lg border px-2 text-[10px] font-bold whitespace-nowrap cursor-pointer transition-all ${
                  exhaustFlapsOpen
                    ? 'border-orange-400 bg-orange-600/90 text-white'
                    : 'border-white/15 bg-slate-900/80 text-slate-300 hover:text-white'
                }`}
              >
                <Flame className={`w-3 h-3 shrink-0 ${popsBangsActive ? 'text-yellow-200' : ''}`} />
                <span>{exhaustFlapsOpen ? 'Wydech: Otw.' : 'Wydech: Cichy'}</span>
              </button>
            )}

            {driveSystem.hasModernInfotainment && (
              <button
                type="button"
                onClick={onOpenInfotainment}
                className="h-7 inline-flex items-center gap-1 rounded-lg border border-sky-400/50 bg-slate-900/80 hover:bg-slate-800 px-2 text-[10px] font-bold text-sky-200 whitespace-nowrap cursor-pointer"
              >
                <Monitor className="w-3 h-3 shrink-0" />
                <span>Ekran</span>
              </button>
            )}

            {radioActive && onToggleRadioMute && (
              <button
                type="button"
                onClick={onToggleRadioMute}
                className={`h-7 inline-flex items-center gap-1 rounded-lg border px-2 text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                  radioMuted
                    ? 'border-rose-400/60 bg-rose-950/75 text-rose-200'
                    : 'border-sky-400/50 bg-slate-900/80 text-sky-200'
                }`}
              >
                {radioMuted ? (
                  <VolumeX className="w-3 h-3 shrink-0" />
                ) : (
                  <Volume2 className="w-3 h-3 shrink-0" />
                )}
                <span>{radioMuted ? 'Odcisz radio' : 'Wycisz radio'}</span>
              </button>
            )}

            {topExtraActions}
          </div>

          {carToolsExtra && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/10">
              {carToolsExtra}
            </div>
          )}
        </div>
      )}

      {/* ROW 1: Compact Action Buttons Left (Wysiądź, Cel, Opcje) + Compact Gearbox P R N D S Right */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={() => onExitCar?.()}
            className="h-7 rounded-lg border border-amber-300/75 bg-amber-500/90 hover:bg-amber-400 px-2 inline-flex items-center gap-1 text-[10.5px] font-extrabold text-white shadow backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <DoorOpen className="w-3 h-3 shrink-0" />
            <span>Wysiądź</span>
          </button>

          <button
            type="button"
            onClick={() => (onOpenDestinationModal ? onOpenDestinationModal() : onOpenGps?.())}
            title="Wybierz cel podróży GPS"
            className="h-7 rounded-lg border border-sky-400/75 bg-slate-950/75 hover:bg-slate-900/90 px-2 inline-flex items-center gap-1 text-[10.5px] font-bold text-slate-100 shadow backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Navigation className="w-3 h-3 shrink-0 text-sky-300" />
            <span>Cel</span>
          </button>

          <button
            type="button"
            onClick={() => setToolsDrawerOpen((v) => !v)}
            title="Dodatkowe opcje pojazdu (Start/Stop, Ekran, Wydech, ADAS, Schowek)"
            className={`h-7 rounded-lg border px-2 inline-flex items-center gap-1 text-[10.5px] font-bold shadow backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              toolsDrawerOpen
                ? 'border-sky-400 bg-sky-600/80 text-white'
                : 'border-white/20 bg-slate-900/70 hover:bg-slate-800/85 text-slate-200'
            }`}
          >
            <Sliders className="w-3 h-3 shrink-0" />
            <span className="hidden sm:inline">Opcje</span>
          </button>
        </div>

        {/* Compact Gearbox Selector: P R N D S */}
        <div
          className="inline-flex items-center gap-0.5 rounded-lg border border-white/20 bg-slate-900/68 backdrop-blur-md p-0.5 shadow shrink-0"
          role="group"
          aria-label="Skrzynia biegów"
        >
          {(['P', 'R', 'N', 'D', 'S'] as GearboxPosition[]).map((g) => {
            const isSelected = gearbox === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => onSelectGearbox(g)}
                className={`w-6 sm:w-7 h-6 rounded-md font-mono text-[10.5px] font-black transition-all cursor-pointer ${
                  isSelected
                    ? g === 'P'
                      ? 'bg-[#2563eb] text-white shadow'
                      : g === 'R'
                        ? 'bg-rose-600 text-white shadow'
                        : g === 'N'
                          ? 'bg-slate-600 text-white shadow'
                          : g === 'S'
                            ? 'bg-red-600 text-white shadow'
                            : 'bg-[#059669] text-white shadow'
                    : 'text-slate-200/85 hover:text-white hover:bg-white/10'
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>
      </div>

      {/* ROW 2: Compact Drive Modes Left + Road Zone & Speed Limit Sign Right */}
      <div className="flex items-center justify-between gap-1.5">
        <div
          className="inline-flex items-center gap-0.5 rounded-lg border border-white/20 bg-slate-900/68 backdrop-blur-md p-0.5 shadow overflow-x-auto max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="group"
          aria-label="Tryby jazdy"
        >
          {driveSystem.modes.map((m) => {
            const active = m.id === currentModeId;
            const activeBg =
              m.style === 'normal' ? '#0ea5e9' : m.accentHex;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMode(m.id)}
                className={`h-6 rounded-md px-2 text-[10px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'text-white shadow'
                    : 'text-slate-200/90 hover:text-white hover:bg-white/10'
                }`}
                style={
                  active
                    ? {
                        backgroundColor: activeBg,
                        color:
                          activeBg === '#e2e8f0' || activeBg === '#facc15'
                            ? '#0f172a'
                            : '#ffffff',
                      }
                    : undefined
                }
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Compact Road Zone & Authentic Speed Limit Sign (50) */}
        <button
          type="button"
          onClick={() => onOpenSpeedLimit?.()}
          title="Kliknij, aby ustawić ogranicznik prędkości"
          className={`h-7 rounded-lg border px-2 inline-flex items-center gap-1 shadow backdrop-blur-md transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
            isSpeedingNow
              ? 'border-rose-400/85 bg-rose-950/70 text-rose-100'
              : 'border-white/20 bg-slate-950/68 hover:bg-slate-900/85 text-white'
          }`}
        >
          <span className="text-[9.5px] font-extrabold tracking-wide uppercase">
            {roadBadge}
          </span>
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white border-2 border-[#dc2626] text-[9px] font-black text-slate-950 leading-none shadow-xs">
            {speedLimitKmh}
          </span>
        </button>
      </div>

      {/* ROW 3: Proportional 6-Button Tools Bar (Fits Full Labels Without Ellipses) */}
      <div className="flex items-stretch gap-1 rounded-lg border border-white/15 bg-slate-950/65 backdrop-blur-md p-1 shadow">
        {/* 1. Światła */}
        <button
          type="button"
          onClick={() => onCycleHeadlights?.()}
          title={lightsLabel}
          className={`flex-auto min-w-0 h-7 rounded-md border px-1 sm:px-1.5 inline-flex items-center justify-center gap-0.5 text-[9.5px] sm:text-[10px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
            lightsMissingViolation
              ? 'border-rose-400 bg-rose-900/80 text-rose-100 animate-pulse'
              : lightsOn
                ? 'border-emerald-400/60 bg-emerald-950/75 hover:bg-emerald-900/80 text-emerald-200'
                : 'border-white/15 bg-slate-900/75 hover:bg-slate-800/85 text-slate-300'
          }`}
        >
          <Lightbulb
            className={`w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0 ${
              lightsMissingViolation
                ? 'text-rose-200'
                : lightsOn
                  ? 'text-emerald-300'
                  : 'text-slate-400'
            }`}
          />
          <span>
            {headlightsMode === 'low' ? 'Światła' : headlightsMode === 'drl' ? 'DRL' : 'Św.OFF'}
          </span>
        </button>

        {/* 2. Stan techniczny */}
        <button
          type="button"
          onClick={() => setToolsDrawerOpen((v) => !v)}
          title={`Stan techniczny pojazdu: ${resolvedTechPct}%`}
          className={`flex-auto min-w-0 h-7 rounded-md border px-1 sm:px-1.5 inline-flex items-center justify-center gap-0.5 text-[9.5px] sm:text-[10px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
            toolsDrawerOpen
              ? 'border-sky-400/80 bg-sky-900/70 text-white'
              : resolvedTechPct <= 25
                ? 'border-rose-400/70 bg-rose-950/75 text-rose-200'
                : 'border-white/15 bg-slate-900/75 hover:bg-slate-800/85 text-slate-200'
          }`}
        >
          <Wrench className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0 text-slate-300" />
          <span>Stan {resolvedTechPct}%</span>
        </button>

        {/* 3. Plecak */}
        <button
          type="button"
          onClick={() => onOpenBackpack?.()}
          title={`Otwórz plecak (${backpackCount})`}
          className="flex-auto min-w-0 h-7 rounded-md border border-white/15 bg-slate-900/75 hover:bg-slate-800/85 px-1 sm:px-1.5 inline-flex items-center justify-center gap-0.5 text-[9.5px] sm:text-[10px] font-bold text-slate-100 whitespace-nowrap transition-colors cursor-pointer"
        >
          <Backpack className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0 text-amber-400" />
          <span>Plecak {backpackCount}</span>
        </button>

        {/* 4. Radio */}
        <button
          type="button"
          onClick={() => onCycleRadio?.()}
          title={radioActive ? `Radio: ${radioLabel} (kliknij aby zmienić)` : 'Włącz radio samochodowe'}
          className={`flex-auto min-w-0 h-7 rounded-md border px-1 sm:px-1.5 inline-flex items-center justify-center gap-0.5 text-[9.5px] sm:text-[10px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
            radioActive && !radioMuted
              ? 'border-sky-400/70 bg-sky-900/70 hover:bg-sky-800/75 text-sky-100'
              : 'border-white/15 bg-slate-900/75 hover:bg-slate-800/85 text-slate-200'
          }`}
        >
          <Radio className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0 text-sky-300" />
          <span className="max-w-[54px] sm:max-w-[84px] truncate">
            {radioActive ? (radioMuted ? 'Wycisz.' : radioLabel) : 'Radio'}
          </span>
        </button>

        {/* 5. Ładowanie telefonu w aucie */}
        <button
          type="button"
          disabled={phoneBatteryPct >= phoneMaxChargeCap && !isCarCharging}
          onClick={() => onToggleCarCharge?.()}
          title="Podłącz lub odłącz ładowarkę samochodową 12V/USB"
          className={`flex-auto min-w-0 h-7 rounded-md border px-1 sm:px-1.5 inline-flex items-center justify-center gap-0.5 text-[9.5px] sm:text-[10px] font-bold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-55 ${
            isCarCharging
              ? 'border-emerald-400/80 bg-emerald-800/80 text-white'
              : 'border-white/15 bg-slate-900/75 hover:bg-slate-800/85 text-emerald-200'
          }`}
        >
          {isCarCharging ? (
            <BatteryCharging className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0 text-emerald-200" />
          ) : (
            <Plug className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0 text-emerald-300" />
          )}
          <span>{isCarCharging ? `${phoneBatteryPct}%` : 'Ładuj'}</span>
        </button>

        {/* 6. GPS Autopilot */}
        <button
          type="button"
          onClick={() => onOpenGps?.()}
          title={
            isAutopilotActive
              ? `Autopilot GPS aktywny: ${destLabel || 'Cel'}`
              : 'Włącz autopilota GPS do celu'
          }
          className={`flex-auto min-w-0 h-7 rounded-md border px-1 sm:px-1.5 inline-flex items-center justify-center gap-0.5 text-[9.5px] sm:text-[10px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
            isAutopilotActive
              ? 'border-sky-400/85 bg-sky-700/80 text-white'
              : 'border-white/15 bg-slate-900/75 hover:bg-slate-800/85 text-slate-200'
          }`}
        >
          <MapIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0 text-sky-300" />
          <span>{isAutopilotActive ? 'GPS ON' : 'GPS'}</span>
        </button>
      </div>

      {/* ROW 4: Slim Glass Telemetry Strip (Paliwo, Spalanie, Temp, Bieg) */}
      <div className="flex items-center justify-between gap-2 rounded-lg border border-white/15 bg-slate-950/60 backdrop-blur-md px-2.5 py-1 text-[10.5px] font-mono tabular-nums shadow whitespace-nowrap overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex items-center gap-2.5 shrink-0">
          <span
            className={`inline-flex items-center gap-1 font-bold ${
              fuelPct <= 15
                ? 'text-rose-400'
                : fuelPct <= 35
                  ? 'text-amber-300'
                  : 'text-emerald-400'
            }`}
          >
            <Fuel className="w-3 h-3 shrink-0" />
            <span>{Math.round(fuelPct)}%</span>
          </span>
          <span className="text-slate-200">
            Spalanie:{' '}
            <strong className="font-bold text-white">{currentBurnL100.toFixed(1)}L</strong>
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span
            className={`inline-flex items-center gap-1 font-bold ${
              engineTempC > 106 ? 'text-rose-400' : 'text-amber-300'
            }`}
          >
            <Thermometer className="w-3 h-3 shrink-0" />
            <span>{Math.round(engineTempC)}°C</span>
          </span>
          <span className="font-bold text-sky-400">
            Bieg: <strong className="text-sky-300">{resolvedGearLabel}</strong>
          </span>
        </div>
      </div>

      {/* ROW 5: Full-Size Bottom Driving Controls (LEWO, PRAWO, RPM/kmh Box, HAMULEC, GAZ) */}
      <div className="grid grid-cols-[1fr_1fr_auto_1fr_1fr] items-stretch gap-1 touch-none">
        {/* 1. LEWO */}
        <button
          type="button"
          {...bindMultiTouchButton('left')}
          aria-label="Skręć w lewo"
          className={`min-h-[54px] rounded-xl border flex flex-col items-center justify-center gap-0.5 px-1.5 py-1 text-[11px] font-bold tracking-wide uppercase backdrop-blur-md shadow-lg transition-transform cursor-pointer ${
            touchState.left
              ? 'border-sky-400 bg-sky-600/85 text-white scale-[0.97]'
              : 'border-white/20 bg-slate-900/72 hover:bg-slate-800/80 text-white'
          }`}
        >
          <span className="text-sm leading-none">◀</span>
          <span>LEWO</span>
        </button>

        {/* 2. PRAWO */}
        <button
          type="button"
          {...bindMultiTouchButton('right')}
          aria-label="Skręć w prawo"
          className={`min-h-[54px] rounded-xl border flex flex-col items-center justify-center gap-0.5 px-1.5 py-1 text-[11px] font-bold tracking-wide uppercase backdrop-blur-md shadow-lg transition-transform cursor-pointer ${
            touchState.right
              ? 'border-sky-400 bg-sky-600/85 text-white scale-[0.97]'
              : 'border-white/20 bg-slate-900/72 hover:bg-slate-800/80 text-white'
          }`}
        >
          <span className="text-sm leading-none">▶</span>
          <span>PRAWO</span>
        </button>

        {/* 3. Center RPM & Speed Readout Box */}
        <div className="min-w-[70px] sm:min-w-[92px] min-h-[54px] rounded-xl border border-white/20 bg-slate-950/75 backdrop-blur-md px-2 py-1 flex flex-col items-center justify-center font-mono tabular-nums leading-tight shadow-lg">
          <span className="text-[10px] text-slate-300 font-medium">RPM:</span>
          <span className="text-xs font-extrabold text-white">
            {Math.round(engineRunning ? rpm : 0)}
          </span>
          <span
            className={`text-[11px] font-bold mt-0.5 ${
              isSpeedingNow ? 'text-rose-400' : 'text-slate-100'
            }`}
          >
            {Math.round(absSpeed)} km/h
          </span>
        </div>

        {/* 4. HAMULEC */}
        <button
          type="button"
          {...bindMultiTouchButton('down')}
          aria-label="Hamulec"
          className={`min-h-[54px] rounded-xl border-2 flex flex-col items-center justify-center gap-0.5 px-1.5 py-1 text-[11px] font-bold tracking-wide uppercase backdrop-blur-md shadow-lg transition-transform cursor-pointer ${
            touchState.down
              ? 'border-rose-300 bg-rose-600/90 text-white scale-[0.97]'
              : 'border-rose-500/80 bg-rose-950/65 hover:bg-rose-900/75 text-white'
          }`}
        >
          <OctagonAlert className="w-4 h-4 text-rose-400 shrink-0" />
          <span>HAMULEC</span>
        </button>

        {/* 5. GAZ (100% Unobstructed) */}
        <button
          type="button"
          {...bindMultiTouchButton('up')}
          aria-label="Gaz"
          className={`min-h-[54px] rounded-xl border-2 flex flex-col items-center justify-center gap-0.5 px-1.5 py-1 text-[11px] font-bold tracking-wide uppercase backdrop-blur-md shadow-lg transition-transform cursor-pointer ${
            touchState.up
              ? 'border-emerald-300 bg-emerald-500/90 text-slate-950 scale-[0.97]'
              : 'border-emerald-400/80 bg-emerald-950/65 hover:bg-emerald-900/75 text-white'
          }`}
        >
          <Rocket className="w-4 h-4 text-emerald-300 shrink-0" />
          <span>
            {gearbox === 'P' || gearbox === 'N' ? 'REV' : gearbox === 'R' ? 'COFAJ' : 'GAZ'}
          </span>
        </button>
      </div>

      {extraUtilityRow && (
        <div className="pt-1 border-t border-white/10">{extraUtilityRow}</div>
      )}
    </div>
  );
};
