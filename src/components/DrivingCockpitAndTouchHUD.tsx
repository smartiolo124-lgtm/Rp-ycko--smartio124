import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Backpack,
  BatteryCharging,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  DoorOpen,
  Eye,
  Flame,
  Fuel,
  Gauge,
  KeyRound,
  Lightbulb,
  Lock,
  Map as MapIcon,
  Menu,
  Monitor,
  Navigation,
  OctagonAlert,
  Plug,
  Power,
  Radio,
  RotateCcw,
  Sliders,
  Sparkles,
  Star,
  Thermometer,
  Unlock,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { getAudioChannelGain } from '../game/audioSettings';
import type { CarMeetAppealSummary } from '../game/carMeetSystem';
import {
  carHasFactoryDriveModes,
  getCarAmbientLightingCapabilities,
  OwnedCar,
  resolveCustomVehicleSceneryConfig,
} from '../game/cars';
import { CustomAmbientLedConfig } from '../game/types';
import { resolveVehiclePhysicsSpec } from '../game/vehiclePhysics';
import { AmbientLedStylePanel } from './AmbientLedStylePanel';
import { AudioMixerPanel } from './AudioMixerPanel';
import { drawRoundedRect } from './liveSceneCanvas';
import {
  DEFAULT_DRIVING_CONTROLS_SETTINGS,
  THROTTLE_RESPONSE_META,
  THROTTLE_RESPONSE_ORDER,
  type DrivingCameraViewMode,
  type DrivingControlsSettings,
  type ThrottleResponseMode,
  type VehicleCameraSettings,
} from './drivingCameraPrefs';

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
  hasDriveModes: boolean;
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
  hasDriveModes?: boolean;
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
    hasDriveModes: raw.hasDriveModes ?? true,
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
  const cfg = car?.config;
  const brand = typeof cfg?.brand === 'string' ? cfg.brand : '';
  const modelName = typeof cfg?.modelName === 'string' ? cfg.modelName : '';
  const trimName = typeof cfg?.trimName === 'string' ? cfg.trimName : '';
  const b = brand.toLowerCase();
  const m = modelName.toLowerCase();
  const t = trimName.toLowerCase();
  const hp = cfg?.hp || 150;
  const trimLvl = cfg?.trimLevel || 1;
  const carYear = car?.year ?? 2020;
  const carMileageKm = car?.mileageKm ?? 0;
  const hasDriveModes = carHasFactoryDriveModes(car);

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

  const hasExhaustFlaps = hasDriveModes && isSportTrim;
  const hasKeylessGo = carYear >= 2015 || carMileageKm < 500 || (hasDriveModes && trimLvl >= 2);
  const hasModernInfotainment = carYear >= 2016;

  const physRedlineRpm = car && !car.motoSpec
    ? resolveVehiclePhysicsSpec({ car }).redlineRpm
    : undefined;
  const finalizeWithEngineRedline = (sys: BrandDriveModeSystem): BrandDriveModeSystem =>
    physRedlineRpm ? { ...sys, maxRpm: physRedlineRpm } : sys;

  if (!hasDriveModes) {
    return finalizeWithEngineRedline(finalizeBrandSystem({
      brandName: brand || 'Pojazd',
      systemTitle: 'Układ klasyczny',
      hasDriveModes: false,
      isSportTrim: false,
      hasExhaustFlaps: false,
      hasKeylessGo,
      hasModernInfotainment,
      maxRpm: physRedlineRpm ?? (hp >= 260 ? 7500 : 6800),
      modes: [
        {
          id: 'standard',
          label: 'Standard',
          accelMult: 1.0,
          steerMult: 1.0,
          shiftRpmFactor: 0.6,
          fuelBurnMult: 1.0,
          autoOpenFlaps: false,
          accentHex: '#94a3b8',
        },
      ],
      defaultModeId: 'standard',
    }));
  }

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
    return finalizeWithEngineRedline(finalizeBrandSystem({
      brandName: 'Audi',
      systemTitle: 'Audi Drive Select',
      isSportTrim,
      hasExhaustFlaps,
      hasKeylessGo,
      hasModernInfotainment,
      modes,
      defaultModeId: 'auto',
    }));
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
    return finalizeWithEngineRedline(finalizeBrandSystem({
      brandName: 'Mercedes-Benz',
      systemTitle: 'DYNAMIC SELECT',
      isSportTrim,
      hasExhaustFlaps,
      hasKeylessGo,
      hasModernInfotainment,
      modes,
      defaultModeId: 'comfort',
    }));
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
    return finalizeWithEngineRedline(finalizeBrandSystem({
      brandName: 'BMW',
      systemTitle: 'Driving Experience Control',
      isSportTrim,
      hasExhaustFlaps,
      hasKeylessGo,
      hasModernInfotainment,
      modes,
      defaultModeId: 'comfort',
    }));
  }

  // 4. VOLKSWAGEN (Driving Profile)
  if (b.includes('volkswagen') || b.includes('vw')) {
    return finalizeWithEngineRedline(finalizeBrandSystem({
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
    }));
  }

  // 5. RENAULT (MULTI-SENSE)
  if (b.includes('renault')) {
    return finalizeWithEngineRedline(finalizeBrandSystem({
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
    }));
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
    return finalizeWithEngineRedline(finalizeBrandSystem({
      brandName: 'Toyota',
      systemTitle: isGr ? 'GR Four Drive Mode' : 'Toyota Drive Mode',
      isSportTrim,
      hasExhaustFlaps,
      hasKeylessGo,
      hasModernInfotainment,
      modes,
      defaultModeId: 'normal',
    }));
  }

  // Fallback for other brands
  return finalizeWithEngineRedline(finalizeBrandSystem({
    brandName: brand || 'Pojazd',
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
  }));
}

// ============================================================================
// WEB AUDIO SYNTHESIZERS FOR POPS & BANGS, ENGINE REV, HORN, AND KEY FOB CHIRP
// ============================================================================
let lastPopsAudioMs = 0;
export function playExhaustPopsAndBangsAudio(intensity = 1) {
  const engineVol = getAudioChannelGain('engine');
  if (engineVol <= 0) return;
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
      gain.gain.setValueAtTime(
        Math.max(0.0005, 0.085 * Math.min(1.3, intensity) * engineVol),
        ctx.currentTime + delay
      );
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
  const engineVol = getAudioChannelGain('engine');
  if (engineVol <= 0) return;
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
    gain.gain.setValueAtTime(
      Math.max(0.0005, (flapsOpen ? 0.055 : 0.032) * engineVol),
      ctx.currentTime
    );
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
  const sfxVol = getAudioChannelGain('sfx');
  if (sfxVol <= 0) return;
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
      gain.gain.setValueAtTime(Math.max(0.0005, 0.05 * sfxVol), ctx.currentTime);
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
  const sfxVol = getAudioChannelGain('sfx');
  if (sfxVol <= 0) return;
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
      gain.gain.setValueAtTime(Math.max(0.0005, 0.045 * sfxVol), ctx.currentTime + d);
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

export function playTrunkLatchAudio() {
  const sfxVol = getAudioChannelGain('sfx');
  if (sfxVol <= 0) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(75, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(Math.max(0.0005, 0.08 * sfxVol), ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 250);
  } catch {
    // Ignore
  }
}

export function playCarAlarmSirenAudio(cycles = 4) {
  const sfxVol = getAudioChannelGain('sfx');
  if (sfxVol <= 0) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const count = Math.max(2, Math.min(6, cycles));
    for (let i = 0; i < count; i++) {
      const t0 = ctx.currentTime + i * 0.38;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(840, t0);
      osc.frequency.linearRampToValueAtTime(1320, t0 + 0.16);
      osc.frequency.linearRampToValueAtTime(780, t0 + 0.32);
      gain.gain.setValueAtTime(Math.max(0.0005, 0.055 * sfxVol), t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.35);
    }
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, count * 390 + 120);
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
  isChild?: boolean;
  backpackHex?: string;
}

const PED_SHIRTS = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6', '#e2e8f0'];
const PED_HAIRS = ['#1e293b', '#451a03', '#27272a', '#78350f', '#0f172a'];
const CHILD_BACKPACKS = ['#f97316', '#38bdf8', '#facc15', '#ec4899', '#22c55e'];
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
    const isChild = i % 4 === 2;
    list.push({
      id: `ped_${i + 1}`,
      side: i % 2 === 0 ? 'right' : 'left',
      relDistM: 22 + i * 24,
      walkSpeedMps: (isChild ? 0.95 : 1.15) + (i % 3) * 0.12,
      walkDir: i % 2 === 0 ? -1 : 1,
      shirtHex: PED_SHIRTS[i % PED_SHIRTS.length],
      hairHex: PED_HAIRS[i % PED_HAIRS.length],
      reaction: 'none',
      reactionTimerSec: 0,
      jumpOffsetPx: 0,
      bubbleText: null,
      isChild,
      backpackHex: isChild ? CHILD_BACKPACKS[i % CHILD_BACKPACKS.length] : undefined,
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
  nowMs: number,
  options?: { isNight?: boolean; maxVisible?: number }
) {
  const playerScreenX = roadLeft + roadW * 0.72;
  const isNight = Boolean(options?.isNight);
  const maxVisible = options?.maxVisible ?? peds.length;
  let rendered = 0;

  for (const p of peds) {
    if (isNight && p.isChild) continue;
    if (rendered >= maxVisible) break;
    const py = playerScreenY - p.relDistM * pxPerM;
    if (py < -40 || py > ctx.canvas.height + 40) continue;
    rendered++;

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
    if (p.isChild) {
      ctx.scale(0.72, 0.72);
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(1, 2, 7, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // School backpack for walking children
    if (p.isChild) {
      ctx.fillStyle = p.backpackHex || '#f97316';
      drawRoundedRect(ctx, -8.5, -5, 4.5, 10, 1.5);
      ctx.fill();
    }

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
  hasNightVision = false,
  options?: { isNight?: boolean; maxVisible?: number }
) {
  const nearCenterX = cw * 0.5 - camOffsetX;
  const isNight = Boolean(options?.isNight);
  const maxVisible = options?.maxVisible ?? peds.length;
  const visible = [...peds]
    .filter((p) => !(isNight && p.isChild) && p.relDistM > 3 && p.relDistM < 135)
    .sort((a, b) => b.relDistM - a.relDistM)
    .slice(0, maxVisible);

  for (const p of visible) {
    const depth = Math.max(0.04, Math.min(1, 1 - p.relDistM / 135));
    const t = Math.pow(depth, 1.85);
    const py = horizonY + t * (roadBaseY - horizonY);
    const centerX = vanishX + (nearCenterX - vanishX) * t;
    const halfRoad = farHalfW + t * (nearHalfW - farHalfW);
    const sc = 0.25 + t * 0.95;

    const sideSign = p.side === 'left' ? -1 : 1;
    const px = centerX + sideSign * (halfRoad + (14 + p.jumpOffsetPx) * sc);

    const personH = (p.isChild ? 19 : 28) * sc;
    const personW = (p.isChild ? 8 : 10) * sc;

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

    // Backpack for walking children
    if (p.isChild) {
      ctx.fillStyle = p.backpackHex || '#f97316';
      drawRoundedRect(ctx, px - sideSign * personW * 0.68, py - personH * 0.8, personW * 0.45, personH * 0.34, 2 * sc);
      ctx.fill();
    }

    // Torso
    ctx.fillStyle = p.shirtHex;
    drawRoundedRect(ctx, px - personW / 2, py - personH * 0.82, personW, personH * 0.44, 3 * sc);
    ctx.fill();

    // Head
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(px, py - personH * 0.92, Math.max(2, (p.isChild ? 3.5 : 4.2) * sc), 0, Math.PI * 2);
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
// INSTRUMENT CLUSTER DIAL WITH PHYSICAL/DIGITAL NEEDLE
// ============================================================================
export const ClusterGaugeWithNeedle: React.FC<{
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
  transparent?: boolean;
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
  transparent = false,
}) => {
  const ratio = Math.max(0, Math.min(1, (value - min) / Math.max(1, max - min)));
  const angleDeg = -132 + ratio * 264;
  const isCompact = size <= 56;

  return (
    <div
      className={`relative rounded-full flex flex-col items-center justify-center shrink-0 ${
        transparent
          ? 'border border-white/25 bg-transparent drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]'
          : 'border border-slate-700/90 bg-slate-950 shadow-inner'
      }`}
      style={{
        width: size,
        height: size,
        background: transparent
          ? 'transparent'
          : 'radial-gradient(circle at 50% 42%, #172033 0%, #070b13 78%)',
      }}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none">
        {/* Outer arc */}
        <circle
          cx="50"
          cy="50"
          r="43"
          fill="none"
          stroke={transparent ? 'rgba(255, 255, 255, 0.22)' : 'rgba(148, 163, 184, 0.16)'}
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
              stroke={isDanger ? '#ef4444' : idx % 2 === 0 ? '#f8fafc' : '#94a3b8'}
              strokeWidth={idx % 2 === 0 ? '2.4' : '1.4'}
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
                fill={frac >= dangerFromRatio ? '#f87171' : '#e2e8f0'}
                fontSize={isCompact ? '8' : '7'}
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
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="50" cy="50" r="4.8" fill="#1e293b" stroke={accentColor} strokeWidth="1.8" />
        </g>
      </svg>

      <div className={`relative z-10 text-center leading-none ${isCompact ? 'mt-4' : 'mt-6'}`}>
        <p
          className={`font-mono font-extrabold text-white tabular-nums ${
            isCompact ? 'text-[9px]' : 'text-[11px] sm:text-xs'
          }`}
        >
          {displayText}
        </p>
        <p
          className={`font-mono text-slate-300 uppercase tracking-wider ${
            isCompact ? 'text-[5.5px]' : 'text-[7px]'
          }`}
        >
          {unit}
        </p>
        {subText && (
          <p className="text-[7px] font-mono font-bold mt-0.5" style={{ color: accentColor }}>
            {subText}
          </p>
        )}
      </div>
      <span
        className={`absolute font-mono font-bold tracking-wider text-slate-300 uppercase ${
          isCompact ? 'top-1.5 text-[5.5px]' : 'top-2.5 text-[7px]'
        }`}
      >
        {title}
      </span>
    </div>
  );
};

export const ClusterFuelGaugeWithNeedle: React.FC<{
  fuelPct: number;
  size?: number;
  transparent?: boolean;
  isElectric?: boolean;
}> = ({ fuelPct, size = 40, transparent = false, isElectric = false }) => {
  const clamped = Math.max(0, Math.min(100, fuelPct));
  const angleDeg = -120 + (clamped / 100) * 240;
  const isEmpty = clamped <= 0.5;
  const isReserve = clamped <= 15;
  const needleColor = isEmpty ? '#fb7185' : isReserve ? '#f59e0b' : '#ef4444';

  const polar = (deg: number, r: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return {
      x: 50 + Math.cos(rad) * r,
      y: 50 + Math.sin(rad) * r,
    };
  };
  const rArc = 39;
  const resStart = polar(-120, rArc);
  const resEnd = polar(-84, rArc);
  const normalEnd = polar(120, rArc);

  return (
    <div
      className={`relative rounded-full flex flex-col items-center justify-center shrink-0 ${
        isEmpty
          ? 'border border-rose-500/90 bg-rose-950/35 shadow-[0_0_10px_rgba(244,63,94,0.45)]'
          : isReserve
            ? 'border border-amber-400/80 bg-amber-950/25 shadow-[0_0_8px_rgba(245,158,11,0.35)]'
            : transparent
              ? 'border border-white/25 bg-transparent drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]'
              : 'border border-slate-700/90 bg-slate-950 shadow-inner'
      }`}
      style={{
        width: size,
        height: size,
        background:
          transparent || isEmpty || isReserve
            ? undefined
            : 'radial-gradient(circle at 50% 42%, #172033 0%, #070b13 78%)',
      }}
      title={`${isElectric ? 'Bateria' : 'Paliwo'}: ${Math.round(clamped)}%${isReserve ? ' — REZERWA!' : ''}`}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none">
        <path
          d={`M ${resEnd.x.toFixed(1)} ${resEnd.y.toFixed(1)} A ${rArc} ${rArc} 0 1 1 ${normalEnd.x.toFixed(1)} ${normalEnd.y.toFixed(1)}`}
          fill="none"
          stroke={transparent ? 'rgba(255, 255, 255, 0.25)' : 'rgba(148, 163, 184, 0.22)'}
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d={`M ${resStart.x.toFixed(1)} ${resStart.y.toFixed(1)} A ${rArc} ${rArc} 0 0 1 ${resEnd.x.toFixed(1)} ${resEnd.y.toFixed(1)}`}
          fill="none"
          stroke="#ef4444"
          strokeWidth="7"
          strokeLinecap="round"
        />
        {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
          const deg = -120 + frac * 240;
          return (
            <line
              key={idx}
              x1="50"
              y1="8"
              x2="50"
              y2={idx % 2 === 0 ? '19' : '14'}
              stroke={frac === 0 ? '#ef4444' : '#f8fafc'}
              strokeWidth={idx % 2 === 0 ? '3.4' : '2'}
              transform={`rotate(${deg} 50 50)`}
            />
          );
        })}
        <text x="23" y="74" textAnchor="middle" fill="#f87171" fontSize="14" fontWeight="900" fontFamily="monospace">
          E
        </text>
        <text x="77" y="74" textAnchor="middle" fill="#e2e8f0" fontSize="14" fontWeight="900" fontFamily="monospace">
          F
        </text>
        <g
          style={{
            transform: `rotate(${angleDeg}deg)`,
            transformOrigin: '50px 50px',
            transition: 'transform 140ms ease-out',
          }}
        >
          <line
            x1="50"
            y1="56"
            x2="50"
            y2="15"
            stroke={needleColor}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <circle cx="50" cy="50" r="6" fill="#1e293b" stroke="#cbd5e1" strokeWidth="2" />
        </g>
      </svg>
      <div className="relative z-10 mt-auto mb-[2px] flex items-center gap-[2px]">
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            isEmpty
              ? 'bg-rose-500 animate-ping'
              : isReserve
                ? 'bg-amber-400 animate-pulse'
                : 'bg-slate-500/50'
          }`}
        />
      </div>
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
  ambientLedConfig?: CustomAmbientLedConfig | null;
  onChangeAmbientLedConfig?: (next: CustomAmbientLedConfig) => void;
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
  lightingPhase?: 'day' | 'dawn' | 'dusk' | 'night';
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
  ambientLedConfig,
  onChangeAmbientLedConfig,
  individualConfig,
  onChangeIndividualConfig,
  individualSetup,
  onChangeIndividualSetup,
  speedKmh = 0,
  rpm = 850,
  engineTempC = 90,
  fuelPct = 100,
  destinationLabel = 'Trasa swobodna',
  lightingPhase = 'night',
  onClose,
}) => {
  const [tab, setTab] = useState<'drive' | 'ambient' | 'telemetry'>('drive');
  const [previewPhase, setPreviewPhase] = useState<'day' | 'dawn' | 'dusk' | 'night' | null>(null);

  const sys =
    driveSystemProp || modeSystem || brandSystem || getBrandDriveModeSystem(car);
  const ambientCaps = getCarAmbientLightingCapabilities(car);
  const resolvedLed =
    ambientLedConfig || resolveCustomVehicleSceneryConfig(undefined, car).ambientLed!;
  const currentModeId = activeModeIdProp || activeMode?.id || sys.defaultModeId;
  const currentAmbientHex =
    (ambientCaps.hasAmbientLighting && ambientLedConfig?.colorHex) ||
    ambientHexProp ||
    ambientColorHex ||
    '#38bdf8';
  const handleAmbientChange = (hex: string) => {
    onChangeAmbientHex?.(hex);
    onSelectAmbientColor?.(hex);
    if (ambientCaps.hasAmbientLighting && onChangeAmbientLedConfig) {
      onChangeAmbientLedConfig({
        ...resolvedLed,
        enabled: true,
        colorHex: hex,
      });
    }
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
            <span>{sys.hasDriveModes ? 'Tryby & Wydech' : 'Układ jazdy'}</span>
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
            {sys.hasDriveModes ? (
              <>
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
              </>
            ) : (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2">
                <p className="text-sm font-bold text-white">
                  Klasyczny układ mechaniczny ({car.year})
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Ten rocznik i model nie był fabrycznie wyposażony w elektroniczny selektor trybów jazdy (Eco / Comfort / Sport). Silnik i układ kierowniczy pracują ze stałą fabryczną charakterystyką.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: AMBIENT LIGHTING */}
        {tab === 'ambient' && (
          <div className="space-y-3">
            {!ambientCaps.hasAmbientLighting ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-1.5">
                <p className="text-sm font-bold text-white">Brak pakietu Ambient LED</p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {ambientCaps.reasonLabel}. Ten pojazd nie jest wyposażony w regulowane paski LED we wnętrzu.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-slate-300">
                    Paleta kolorów, gradienty, tryby pulsowania i strefy oświetlenia LED:
                  </p>
                  <div className="flex items-center gap-2">
                    {onChangeAmbientLedConfig && (
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={resolvedLed.enabled}
                          onChange={(e) =>
                            onChangeAmbientLedConfig({
                              ...resolvedLed,
                              enabled: e.target.checked,
                            })
                          }
                        />
                        LED aktywne
                      </label>
                    )}
                  </div>
                </div>

                <AmbientLedStylePanel
                  ledCfg={{
                    ...resolvedLed,
                    colorHex: currentAmbientHex,
                  }}
                  variant="modal"
                  currentPhase={lightingPhase}
                  previewPhase={previewPhase}
                  onPreviewPhaseChange={setPreviewPhase}
                  onPatchLed={(patch) => {
                    if (onChangeAmbientLedConfig) {
                      onChangeAmbientLedConfig({
                        ...resolvedLed,
                        ...patch,
                      });
                    } else if (patch.colorHex) {
                      onChangeAmbientHex?.(patch.colorHex);
                      onSelectAmbientColor?.(patch.colorHex);
                    }
                  }}
                />

                {onChangeAmbientLedConfig && (
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-200">
                        Gdzie mają świecić paski LED:
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      {resolvedLed.zones.map((z) => (
                        <label
                          key={z.id}
                          className={`rounded-xl border px-2.5 py-2 flex items-center gap-2 text-xs font-medium cursor-pointer transition-colors ${
                            z.enabled
                              ? 'border-sky-500/60 bg-slate-800/80 text-white'
                              : 'border-slate-800 bg-slate-950/60 text-slate-400'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={z.enabled}
                            onChange={(e) =>
                              onChangeAmbientLedConfig({
                                ...resolvedLed,
                                enabled: true,
                                zones: resolvedLed.zones.map((item) =>
                                  item.id === z.id ? { ...item, enabled: e.target.checked } : item
                                ),
                              })
                            }
                          />
                          <span>{z.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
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
  ignitionCranking?: boolean;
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
  turnSignal?: 'left' | 'right' | null;
  hazardActive?: boolean;
  onToggleTurnSignal?: (dir: 'left' | 'right' | 'hazard') => void;
  techPct?: number;
  backpackCount?: number;
  onOpenBackpack?: () => void;
  onOpenGps?: () => void;
  onToggleAutopilot?: () => void;
  isAutopilotActive?: boolean;
  destLabel?: string | null;
  radioLabel?: string;
  radioActive?: boolean;
  radioMuted?: boolean;
  radioVolumePct?: number;
  onCycleRadio?: () => void;
  onToggleRadioMute?: () => void;
  onChangeRadioVolume?: (volPct: number) => void;
  isCarCharging?: boolean;
  phoneBatteryPct?: number;
  phoneMaxChargeCap?: number;
  onToggleCarCharge?: () => void;
  carToolsExtra?: React.ReactNode;
  cameraMode?: 'top_down' | 'cockpit_3d';
  cockpitCompactBar?: boolean;
  onToggleCameraMode?: () => void;
  engineAudioMuted?: boolean;
  onToggleEngineAudio?: () => void;
  cameraSettings?: VehicleCameraSettings;
  onChangeCameraSettings?: (next: VehicleCameraSettings) => void;
  onResetCameraSettings?: () => void;
  controlsSettings?: DrivingControlsSettings;
  onChangeControlsSettings?: (next: DrivingControlsSettings) => void;
  cameraPanelOpen?: boolean;
  onToggleCameraPanel?: () => void;
  onSelectCameraView?: (mode: DrivingCameraViewMode | 'top_down') => void;
  onOpenRoadsideFuel?: () => void;
  seatbeltFastened?: boolean;
  seatbeltAction?: {
    kind: 'fastening' | 'unfastening';
    startedMs: number;
    durationMs: number;
  } | null;
  seatbeltProgressPct?: number;
  onToggleSeatbelt?: () => void;
  carMeetAppeal?: CarMeetAppealSummary | null;
  currentDate?: string;
  onOpenAddInterior?: () => void;
}

export type DashboardWarningId =
  | 'wrench_red'
  | 'check_engine'
  | 'fuel_reserve'
  | 'temp_high'
  | 'oil'
  | 'battery'
  | 'tires'
  | 'inspection';

export interface DashboardWarningLight {
  id: DashboardWarningId;
  severity: 'critical' | 'warning';
  shortLabel: string;
  title: string;
  detail: string;
  blink?: boolean;
}

export function computeVehicleDashboardWarnings(params: {
  car: OwnedCar;
  fuelPct: number;
  techPct?: number;
  engineTempC?: number;
  currentDate?: string;
}): DashboardWarningLight[] {
  const { car, fuelPct, engineTempC = 90, currentDate } = params;
  const resolvedTech = Math.max(0, Math.min(100, Math.round(params.techPct ?? car.techPct ?? 100)));
  const dmg = car.damageState;
  const faults = Array.isArray(car.faults) ? car.faults : [];
  const isElectric = Boolean(car.motoSpec?.isElectric || car.fuelType === 'Elektryczny');
  const warnings: DashboardWarningLight[] = [];

  // 1. RED WRENCH — Vehicle unfit to drive / critical breakdown
  const unroadworthyReasons: string[] = [];
  if (dmg?.immobilized) unroadworthyReasons.push('unieruchomiony po kolizji');
  if (dmg?.engineDisabled) unroadworthyReasons.push('silnik niesprawny');
  if (dmg?.rolledOver) unroadworthyReasons.push('pojazd po dachowaniu');
  if (dmg?.needsFireBrigade) unroadworthyReasons.push('zagrożenie pożarem / dym');
  if (car.immobilizedForNonPayment) unroadworthyReasons.push('blokada za zaległości');
  if (car.drivingProhibited) unroadworthyReasons.push('zakaz dalszej jazdy / awaria');
  if (resolvedTech <= 25) unroadworthyReasons.push(`krytyczny stan techniczny (${resolvedTech}%)`);
  if (fuelPct <= 0.5) unroadworthyReasons.push(isElectric ? 'rozładowana bateria (0%)' : 'brak paliwa (0%)');

  if (unroadworthyReasons.length > 0) {
    warnings.push({
      id: 'wrench_red',
      severity: 'critical',
      shortLabel: 'NIESPRAWNY',
      title: 'Czerwony kluczyk — pojazd niesprawny do jazdy!',
      detail: unroadworthyReasons.join(' · '),
      blink: true,
    });
  }

  // 2. CHECK ENGINE — Any mechanical fault, wear (<90%), structural/window damage, or overheat
  const issueReasons: string[] = [];
  if (faults.length > 0) {
    issueReasons.push(
      faults.length === 1
        ? `usterka (${faults[0].area}): ${faults[0].description}`
        : `${faults.length} usterki mechaniczne`
    );
  }
  if (resolvedTech < 90) {
    issueReasons.push(`stan techniczny ${resolvedTech}%`);
  }
  if (
    (dmg?.frontCrushPct ?? 0) > 0 ||
    (dmg?.rearCrushPct ?? 0) > 0 ||
    (dmg?.sideCrushPct ?? 0) > 0 ||
    dmg?.bodyDeformed ||
    dmg?.windowsBroken ||
    dmg?.engineDisabled ||
    dmg?.immobilized ||
    dmg?.rolledOver
  ) {
    issueReasons.push(dmg?.windowsBroken && !dmg?.bodyDeformed ? 'uszkodzone szyby / nadwozie' : 'uszkodzenia po kolizji');
  }
  if (car.hasTrackUninsuredDamage) {
    issueReasons.push('szkoda torowa do naprawy');
  }
  if (engineTempC > 106) {
    issueReasons.push(`przegrzanie silnika (${Math.round(engineTempC)}°C)`);
  }

  if (issueReasons.length > 0) {
    warnings.push({
      id: 'check_engine',
      severity: resolvedTech <= 35 || dmg?.engineDisabled || dmg?.immobilized ? 'critical' : 'warning',
      shortLabel: 'CHECK',
      title: 'Check Engine — wykryto uszkodzenie / usterkę',
      detail: issueReasons.join(' · '),
      blink: resolvedTech <= 35 || Boolean(dmg?.engineDisabled),
    });
  }

  // 3. FUEL RESERVE — Low fuel / empty tank
  if (fuelPct <= 15) {
    const isEmpty = fuelPct <= 0.5;
    warnings.push({
      id: 'fuel_reserve',
      severity: isEmpty ? 'critical' : 'warning',
      shortLabel: isEmpty ? 'BRAK' : `${Math.round(fuelPct)}%`,
      title: isEmpty
        ? isElectric
          ? 'Rozładowana bateria (0%)'
          : 'Brak paliwa (0%)'
        : isElectric
          ? `Niski poziom baterii (${Math.round(fuelPct)}%)`
          : `Rezerwa paliwa (${Math.round(fuelPct)}%)`,
      detail: isEmpty
        ? 'Pojazd nie pojedzie — wezwij pomoc drogową z paliwem.'
        : 'Zjedź na najbliższą stację paliw lub wezwij pomoc.',
      blink: isEmpty || fuelPct <= 5,
    });
  }

  // 4. COOLANT / ENGINE TEMP
  if (engineTempC >= 102) {
    const isHotCrit = engineTempC >= 108;
    warnings.push({
      id: 'temp_high',
      severity: isHotCrit ? 'critical' : 'warning',
      shortLabel: `${Math.round(engineTempC)}°C`,
      title: isHotCrit ? 'Przegrzanie silnika!' : 'Wysoka temperatura silnika',
      detail: `Temperatura płynu: ${Math.round(engineTempC)}°C. Zwolnij i ostudź silnik.`,
      blink: isHotCrit,
    });
  }

  // 5. OIL PRESSURE (combustion engines only)
  const hasCriticalEngineFault = faults.some((f) => f.area === 'Silnik' && f.severity === 'wysoka');
  if (!isElectric && (resolvedTech < 45 || dmg?.engineDisabled || hasCriticalEngineFault)) {
    warnings.push({
      id: 'oil',
      severity: 'critical',
      shortLabel: 'OLEJ',
      title: 'Kontrolka ciśnienia oleju',
      detail: 'Niskie ciśnienie / stan silnika — udaj się do warsztatu.',
      blink: resolvedTech <= 30 || Boolean(dmg?.engineDisabled),
    });
  }

  // 6. BATTERY / CHARGING
  const hasElectricalFault = faults.some((f) => f.area === 'Elektryka');
  if (dmg?.engineDisabled || resolvedTech < 40 || hasElectricalFault) {
    warnings.push({
      id: 'battery',
      severity: dmg?.engineDisabled || resolvedTech < 35 ? 'critical' : 'warning',
      shortLabel: 'AKU',
      title: 'Kontrolka akumulatora / elektryki',
      detail: 'Problem z układem elektrycznym, ładowaniem lub rozruchem.',
    });
  }

  // 7. TIRES / WHEELS (TPMS)
  const tireHealth = typeof car.tireHealthPct === 'number' ? car.tireHealthPct : 100;
  if (dmg?.wheelsDamaged || tireHealth < 60) {
    const critTires = Boolean(dmg?.wheelsDamaged) || tireHealth < 35;
    warnings.push({
      id: 'tires',
      severity: critTires ? 'critical' : 'warning',
      shortLabel: 'KOŁA',
      title: 'Uszkodzenie kół / ciśnienie opon (TPMS)',
      detail: dmg?.wheelsDamaged
        ? 'Koła uszkodzone po uderzeniu — wymagana wizyta w serwisie.'
        : `Niski stan opon (${Math.round(tireHealth)}%) — wymagana wymiana lub serwis.`,
      blink: critTires,
    });
  }

  // 8. TECHNICAL INSPECTION OVERDUE
  if (currentDate && car.inspectionValidUntilDate && car.inspectionValidUntilDate < currentDate) {
    warnings.push({
      id: 'inspection',
      severity: 'warning',
      shortLabel: 'BT',
      title: 'Brak ważnego przeglądu technicznego',
      detail: `Przegląd wygasł: ${car.inspectionValidUntilDate}. Ryzyko mandatu.`,
    });
  }

  return warnings;
}

const DashboardWarningIcon: React.FC<{ id: DashboardWarningId; className?: string }> = ({
  id,
  className = 'w-3.5 h-3.5',
}) => {
  switch (id) {
    case 'wrench_red':
      return <Wrench className={className} />;
    case 'check_engine':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 6h6" />
          <path d="M11 6v2" />
          <path d="M4 11h2v5H4" />
          <path d="M6 10h2l1.5-2h5l1.5 2h2v2h2v4h-2v2h-9l-1.5-2H6z" />
        </svg>
      );
    case 'fuel_reserve':
      return <Fuel className={className} />;
    case 'temp_high':
      return <Thermometer className={className} />;
    case 'oil':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 15l2-5h8l2 2 5-2-2 5-3 3H6z" />
          <path d="M7 10V7h4" />
          <path d="M20.5 14.5c0 1 .9 2 .9 2s.9-1 .9-2a.9.9 0 0 0-1.8 0z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'battery':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="8" width="18" height="11" rx="1.8" />
          <path d="M7 8V6M17 8V6" />
          <path d="M7 13.5h3M15.5 12v3M14 13.5h3" />
        </svg>
      );
    case 'tires':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 18c-1.8-1.6-2.5-4-2-6.5.5-2.7 2.4-4.9 4.5-6" />
          <path d="M18 18c1.8-1.6 2.5-4 2-6.5-.5-2.7-2.4-4.9-4.5-6" />
          <path d="M6 18h12" />
          <path d="M12 8.5v4.5M12 15.5h.01" />
        </svg>
      );
    case 'inspection':
      return <OctagonAlert className={className} />;
  }
};

export const DashboardWarningLightsStrip: React.FC<{
  warnings: DashboardWarningLight[];
  compact?: boolean;
  onClickFuel?: () => void;
  className?: string;
}> = ({ warnings, compact = false, onClickFuel, className = '' }) => {
  const [selectedId, setSelectedId] = useState<DashboardWarningId | null>(null);
  if (warnings.length === 0) return null;

  const selected = warnings.find((w) => w.id === selectedId) ?? null;

  return (
    <div className={`pointer-events-auto flex flex-col items-center gap-1 ${className}`}>
      <div
        className={`inline-flex flex-wrap items-center justify-center gap-1 rounded-full border border-white/[0.16] bg-[#090d14]/88 backdrop-blur-md shadow-[0_6px_18px_rgba(0,0,0,0.55)] ${
          compact ? 'px-1.5 py-0.5' : 'px-2 py-1'
        }`}
        role="status"
        aria-label="Kontrolki ostrzegawcze pojazdu"
      >
        {warnings.map((w) => {
          const isCrit = w.severity === 'critical';
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => {
                if (w.id === 'fuel_reserve' && onClickFuel) {
                  onClickFuel();
                  return;
                }
                setSelectedId((prev) => (prev === w.id ? null : w.id));
              }}
              title={`${w.title} — ${w.detail}`}
              aria-label={`${w.title}: ${w.detail}`}
              className={`inline-flex items-center gap-1 rounded-full border transition-all cursor-pointer active:scale-95 ${
                compact ? 'px-1.5 py-0.5 text-[8px]' : 'px-2 py-0.5 text-[9.5px]'
              } font-black tracking-wide uppercase whitespace-nowrap ${
                isCrit
                  ? `border-red-500/85 bg-red-600/25 text-red-400 shadow-[0_0_10px_rgba(239,68,68,0.45)] ${
                      w.blink ? 'animate-pulse' : ''
                    }`
                  : `border-amber-400/80 bg-amber-500/20 text-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.35)] ${
                      w.blink ? 'animate-pulse' : ''
                    }`
              }`}
            >
              <DashboardWarningIcon
                id={w.id}
                className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'}
              />
              {!compact && <span>{w.shortLabel}</span>}
            </button>
          );
        })}
      </div>

      {selected && (
        <div
          className={`max-w-[min(320px,calc(100vw-24px))] rounded-xl border px-2.5 py-1.5 text-[10px] leading-snug backdrop-blur-md shadow-xl ${
            selected.severity === 'critical'
              ? 'border-red-500/75 bg-[#1b0b0e]/94 text-red-100'
              : 'border-amber-400/70 bg-[#18130a]/94 text-amber-100'
          }`}
        >
          <div className="font-bold">{selected.title}</div>
          <div className="text-[9.5px] opacity-90">{selected.detail}</div>
        </div>
      )}
    </div>
  );
};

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
  ignitionCranking = false,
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
  turnSignal = null,
  hazardActive = false,
  onToggleTurnSignal,
  techPct,
  backpackCount = 0,
  onOpenBackpack,
  onOpenGps,
  onToggleAutopilot,
  isAutopilotActive = false,
  destLabel,
  radioLabel = 'Radio',
  radioActive = false,
  radioMuted = false,
  radioVolumePct = 55,
  onCycleRadio,
  onToggleRadioMute,
  onChangeRadioVolume,
  isCarCharging = false,
  phoneBatteryPct = 100,
  phoneMaxChargeCap = 100,
  onToggleCarCharge,
  carToolsExtra,
  cameraMode = 'top_down',
  cockpitCompactBar = false,
  onToggleCameraMode,
  engineAudioMuted = false,
  onToggleEngineAudio,
  cameraSettings,
  onChangeCameraSettings,
  onResetCameraSettings,
  controlsSettings,
  onChangeControlsSettings,
  cameraPanelOpen = false,
  onToggleCameraPanel,
  onSelectCameraView,
  onOpenRoadsideFuel,
  seatbeltFastened = false,
  seatbeltAction = null,
  seatbeltProgressPct = 0,
  onToggleSeatbelt,
  carMeetAppeal = null,
  currentDate,
  onOpenAddInterior,
}) => {
  const dashWarnings = computeVehicleDashboardWarnings({
    car,
    fuelPct,
    techPct,
    engineTempC,
    currentDate,
  });
  const [localTouchUi, setLocalTouchUi] = useState({
    left: false,
    right: false,
    up: false,
    down: false,
  });
  const [toolsDrawerOpen, setToolsDrawerOpen] = useState(false);
  const [throttleMenuOpen, setThrottleMenuOpen] = useState(false);
  const [autopilotWidgetCollapsed, setAutopilotWidgetCollapsed] = useState(false);
  const activeThrottleMode: ThrottleResponseMode =
    controlsSettings?.throttleResponse ?? 'high';
  const activeThrottleMeta = THROTTLE_RESPONSE_META[activeThrottleMode];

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
  const lightsStatusText =
    headlightsMode === 'low' ? 'ON' : headlightsMode === 'drl' ? 'DRL' : 'OFF';
  const lightsLabel =
    headlightsMode === 'low'
      ? 'Światła mijania: ON'
      : headlightsMode === 'drl'
        ? hasAutoLights
          ? 'Światła dzienne: Auto DRL'
          : 'Światła dzienne: DRL'
        : 'Światła: OFF';

  const autoBtnBase =
    'rounded-lg border shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_2px_6px_rgba(0,0,0,0.35)] transition-all duration-150 active:scale-[0.96] active:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 cursor-pointer select-none';

  const btnScale = Math.max(0.75, Math.min(1.25, controlsSettings?.buttonSize ?? 1));
  const btnOpacity = Math.max(0.3, Math.min(0.95, controlsSettings?.buttonOpacity ?? 0.68));
  const steerSizePx = Math.round(42 * btnScale);
  const pedalW = Math.round(37 * btnScale);
  const brakeH = Math.round(46 * btnScale);
  const gasH = Math.round(62 * btnScale);

  const curCam: VehicleCameraSettings = cameraSettings ?? {
    viewMode: 'cockpit',
    zoom: 1,
    heightOffset: 0,
    distanceOffset: 0,
    pitchDeg: 0,
  };
  const curCtrl: DrivingControlsSettings = controlsSettings ?? {
    buttonSize: 1,
    buttonOpacity: 0.68,
    throttleResponse: 'high',
  };

  const activeCameraTab: DrivingCameraViewMode | 'top_down' =
    cameraMode === 'top_down' ? 'top_down' : curCam.viewMode;

  const gearboxCapsule = (
    <div
      className="inline-flex items-center gap-[1px] sm:gap-0.5 rounded-full bg-[#090d14]/82 border border-white/[0.14] p-0.5 backdrop-blur-md shadow-[0_4px_14px_rgba(0,0,0,0.45)]"
      role="group"
      aria-label="Skrzynia biegów"
    >
      {(['P', 'R', 'N', 'D', 'S'] as GearboxPosition[]).map((g) => {
        const isSelected = gearbox === g;
        const activeClasses =
          g === 'P'
            ? 'border-sky-400/80 bg-sky-600 text-white shadow-[0_0_8px_rgba(2,132,199,0.5)]'
            : g === 'R'
              ? 'border-rose-400/80 bg-rose-600 text-white shadow-[0_0_8px_rgba(225,29,72,0.5)]'
              : g === 'N'
                ? 'border-slate-300/60 bg-slate-600 text-white'
                : g === 'S'
                  ? 'border-red-400/80 bg-red-600 text-white shadow-[0_0_8px_rgba(220,38,38,0.5)]'
                  : 'border-emerald-400/80 bg-emerald-600 text-white shadow-[0_0_8px_rgba(5,150,105,0.5)]';

        return (
          <button
            key={g}
            type="button"
            onClick={() => onSelectGearbox(g)}
            aria-pressed={isSelected}
            className={`w-[19px] h-[19px] sm:w-[22px] sm:h-[22px] rounded-full border font-mono text-[8.5px] sm:text-[9.5px] font-black leading-none transition-all duration-150 active:scale-[0.92] cursor-pointer flex items-center justify-center ${
              isSelected
                ? activeClasses
                : 'border-transparent text-slate-300 hover:text-white hover:bg-white/10'
            }`}
          >
            {g}
          </button>
        );
      })}
    </div>
  );

  const cameraPanelNode = cameraPanelOpen ? (
    <div className="pointer-events-auto w-[min(340px,calc(100vw-20px))] max-h-[60vh] overflow-y-auto rounded-2xl border border-white/[0.15] bg-[#0b0f17]/92 p-3 shadow-[0_18px_48px_rgba(0,0,0,0.82)] backdrop-blur-xl space-y-2.5 text-slate-100">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
        <div className="flex items-center gap-1.5 min-w-0">
          <Camera className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span className="text-xs font-extrabold tracking-tight truncate">
            Kamera i sterowanie
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onResetCameraSettings && (
            <button
              type="button"
              onClick={onResetCameraSettings}
              title="Przywróć domyślne ustawienia kamery dla tego pojazdu"
              className="h-7 px-2 inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/15 hover:bg-amber-500/25 text-[10px] font-bold text-amber-200 cursor-pointer active:scale-95"
            >
              <RotateCcw className="w-3 h-3" />
              <span>RESET</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleCameraPanel?.()}
            className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-white/[0.12] bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 hover:text-white cursor-pointer"
            aria-label="Zamknij ustawienia kamery"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* View Mode Switcher */}
      <div className="space-y-1">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Tryb kamery
        </div>
        <div className="grid grid-cols-4 gap-1">
          {(
            [
              { id: 'cockpit', label: 'KOKPIT' },
              { id: 'hood', label: 'MASKA' },
              { id: 'exterior', label: 'ZEWNĘTRZNY' },
              { id: 'top_down', label: 'MAPA 2D' },
            ] as const
          ).map((item) => {
            const active = activeCameraTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (onSelectCameraView) {
                    onSelectCameraView(item.id);
                  } else if (item.id === 'top_down') {
                    if (cameraMode !== 'top_down') onToggleCameraMode?.();
                  } else {
                    if (cameraMode === 'top_down') onToggleCameraMode?.();
                    onChangeCameraSettings?.({ ...curCam, viewMode: item.id });
                  }
                }}
                className={`h-8 rounded-lg border text-[9.5px] font-extrabold tracking-tight transition-all cursor-pointer active:scale-95 whitespace-nowrap px-1 ${
                  active
                    ? 'border-sky-400/80 bg-sky-600 text-white shadow-[0_0_12px_rgba(2,132,199,0.45)]'
                    : 'border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.1] text-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live 3D Cockpit & Hood Camera Sliders */}
      {cameraMode === 'cockpit_3d' && onChangeCameraSettings && (
        <div className="space-y-2 pt-1 border-t border-white/[0.08]">
          <div className="space-y-0.5">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-semibold text-slate-200">Zoom (przybliżenie)</span>
              <span className="font-mono font-bold text-sky-300 tabular-nums">
                {Math.round(curCam.zoom * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.75}
              max={1.45}
              step={0.05}
              value={curCam.zoom}
              onChange={(e) =>
                onChangeCameraSettings({ ...curCam, zoom: Number(e.target.value) })
              }
              className="w-full accent-sky-400 cursor-pointer h-1.5"
            />
          </div>

          <div className="space-y-0.5">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-semibold text-slate-200">Pozycja kamery (góra / dół)</span>
              <span className="font-mono font-bold text-sky-300 tabular-nums">
                {curCam.heightOffset >= 0 ? `+${curCam.heightOffset.toFixed(1)}` : curCam.heightOffset.toFixed(1)}
              </span>
            </div>
            <input
              type="range"
              min={-3.0}
              max={4.5}
              step={0.25}
              value={curCam.heightOffset}
              onChange={(e) =>
                onChangeCameraSettings({ ...curCam, heightOffset: Number(e.target.value) })
              }
              className="w-full accent-sky-400 cursor-pointer h-1.5"
            />
          </div>

          <div className="space-y-0.5">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-semibold text-slate-200">Odległość od kierownicy</span>
              <span className="font-mono font-bold text-sky-300 tabular-nums">
                {curCam.distanceOffset >= 0 ? `+${curCam.distanceOffset.toFixed(1)}` : curCam.distanceOffset.toFixed(1)}
              </span>
            </div>
            <input
              type="range"
              min={-5.0}
              max={6.0}
              step={0.25}
              value={curCam.distanceOffset}
              onChange={(e) =>
                onChangeCameraSettings({ ...curCam, distanceOffset: Number(e.target.value) })
              }
              className="w-full accent-sky-400 cursor-pointer h-1.5"
            />
          </div>

          <div className="space-y-0.5">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-semibold text-slate-200">Kąt widzenia (nachylenie)</span>
              <span className="font-mono font-bold text-sky-300 tabular-nums">
                {curCam.pitchDeg >= 0 ? `+${curCam.pitchDeg.toFixed(1)}°` : `${curCam.pitchDeg.toFixed(1)}°`}
              </span>
            </div>
            <input
              type="range"
              min={-8.0}
              max={10.0}
              step={0.5}
              value={curCam.pitchDeg}
              onChange={(e) =>
                onChangeCameraSettings({ ...curCam, pitchDeg: Number(e.target.value) })
              }
              className="w-full accent-sky-400 cursor-pointer h-1.5"
            />
          </div>
        </div>
      )}

      {/* Touch Controls Size & Opacity */}
      {onChangeControlsSettings && (
        <div className="space-y-2 pt-1.5 border-t border-white/[0.08]">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Przyciski sterowania
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-200 font-semibold">Rozmiar</span>
                <span className="font-mono font-bold text-emerald-300 tabular-nums">
                  {Math.round(curCtrl.buttonSize * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.25}
                step={0.05}
                value={curCtrl.buttonSize}
                onChange={(e) =>
                  onChangeControlsSettings({
                    ...curCtrl,
                    buttonSize: Number(e.target.value),
                  })
                }
                className="w-full accent-emerald-400 cursor-pointer h-1.5"
              />
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-200 font-semibold">Przezroczystość</span>
                <span className="font-mono font-bold text-emerald-300 tabular-nums">
                  {Math.round(curCtrl.buttonOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.3}
                max={0.95}
                step={0.05}
                value={curCtrl.buttonOpacity}
                onChange={(e) =>
                  onChangeControlsSettings({
                    ...curCtrl,
                    buttonOpacity: Number(e.target.value),
                  })
                }
                className="w-full accent-emerald-400 cursor-pointer h-1.5"
              />
            </div>
          </div>
        </div>
      )}

      <p className="text-[9.5px] text-slate-400 leading-snug pt-0.5">
        Ustawienia zapisują się osobno dla:{' '}
        <span className="text-slate-200 font-semibold">
          {car.config.brand} {car.config.modelName}
        </span>
      </p>
    </div>
  ) : null;

  const toolsDrawerNode = toolsDrawerOpen ? (
    <div className="pointer-events-auto w-[min(360px,calc(100vw-20px))] max-h-[58vh] overflow-y-auto rounded-2xl border border-white/[0.14] bg-[#0b0f17]/94 p-3 shadow-[0_18px_48px_rgba(0,0,0,0.82)] space-y-2.5 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/[0.08]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[11px] font-bold text-white truncate">
            {car.config.brand} {car.config.modelName}
          </span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span className="font-mono text-[10px] text-slate-300 tabular-nums shrink-0">
            Stan {resolvedTechPct}% · {Math.round(fuelPct)}% ⛽ · {Math.round(engineTempC)}°C
          </span>
        </div>
        <button
          type="button"
          onClick={() => setToolsDrawerOpen(false)}
          className={`h-7 w-7 inline-flex items-center justify-center border-white/[0.1] bg-[#171c26] text-slate-300 hover:bg-[#222938] hover:text-white ${autoBtnBase}`}
          aria-label="Zamknij menu pojazdu"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Inline Telemetry + Road Limit */}
      <div className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums text-slate-300 bg-white/[0.03] rounded-lg px-2 py-1 border border-white/[0.06]">
        <span>
          Spalanie: <strong className="text-white">{currentBurnL100.toFixed(1)} L</strong>
        </span>
        <span>
          Bieg: <strong className="text-sky-300">{resolvedGearLabel}</strong>
        </span>
        {onOpenSpeedLimit ? (
          <button
            type="button"
            onClick={() => onOpenSpeedLimit()}
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9.5px] font-bold cursor-pointer ${
              isSpeedingNow
                ? 'border-rose-400/60 bg-rose-950/60 text-rose-200'
                : 'border-white/[0.12] bg-white/[0.05] text-slate-200'
            }`}
          >
            <span>{roadBadge}</span>
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-white border border-red-600 text-[8px] font-black text-slate-950">
              {speedLimitKmh}
            </span>
          </button>
        ) : (
          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9.5px] font-bold ${
              isSpeedingNow
                ? 'border-rose-400/60 bg-rose-950/60 text-rose-200'
                : 'border-white/[0.12] bg-white/[0.05] text-slate-200'
            }`}
          >
            <span>{roadBadge}</span>
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-white border border-red-600 text-[8px] font-black text-slate-950">
              {speedLimitKmh}
            </span>
          </span>
        )}
      </div>

      {/* Atrakcyjność Zlotowa Indicator */}
      {carMeetAppeal && (
        <div
          className={`rounded-xl border px-2.5 py-2 space-y-1.5 ${
            carMeetAppeal.score >= 70
              ? 'border-amber-400/50 bg-gradient-to-r from-amber-950/55 via-slate-900/75 to-rose-950/35'
              : carMeetAppeal.score >= 45
                ? 'border-sky-400/40 bg-sky-950/30'
                : 'border-white/[0.08] bg-white/[0.03]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-100">
              <Star
                className={`w-3 h-3 shrink-0 ${
                  carMeetAppeal.score >= 70
                    ? 'text-amber-300 fill-amber-300'
                    : carMeetAppeal.score >= 45
                      ? 'text-sky-300'
                      : 'text-slate-400'
                }`}
              />
              <span>Atrakcyjność Zlotowa</span>
            </span>
            <span className="font-mono text-[10.5px] font-black tabular-nums text-white">
              {carMeetAppeal.score}/100
              <span className="ml-1 text-[9px] font-semibold text-slate-300">
                · {carMeetAppeal.levelLabel}
              </span>
            </span>
          </div>

          <div className="h-1.5 w-full rounded-full bg-black/45 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                carMeetAppeal.score >= 85
                  ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-rose-400'
                  : carMeetAppeal.score >= 65
                    ? 'bg-gradient-to-r from-amber-400 to-orange-400'
                    : carMeetAppeal.score >= 40
                      ? 'bg-gradient-to-r from-sky-400 to-emerald-400'
                      : 'bg-slate-500'
              }`}
              style={{ width: `${Math.max(4, carMeetAppeal.score)}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[9.5px] font-mono tabular-nums text-slate-300">
            <span>
              Relacje{' '}
              <strong className="text-emerald-300">+{carMeetAppeal.relationshipBonusPct}%</strong>
              {' · '}Pop.{' '}
              <strong className="text-sky-300">
                +{carMeetAppeal.popularityFollowersBonus} obs.
              </strong>
              {' · '}Rep{' '}
              <strong className="text-amber-300">
                ×{carMeetAppeal.reputationMultiplier.toFixed(2).replace(/\.00$/, '')}
              </strong>
            </span>
            {carMeetAppeal.isSportsEligible ? (
              <span className="text-emerald-300 font-bold">
                ▲ rośnie (+{carMeetAppeal.drivingBonus.toFixed(1)})
              </span>
            ) : (
              <span className="text-slate-400">Sportowe auto zwiększa</span>
            )}
          </div>
        </div>
      )}

      {/* Factory Drive Modes */}
      {driveSystem.hasDriveModes && (
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {driveSystem.modes.map((m) => {
            const active = m.id === currentModeId;
            const activeBg = m.style === 'normal' ? '#2563eb' : m.accentHex;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMode(m.id)}
                className={`h-7 rounded-md px-2.5 text-[10.5px] font-bold whitespace-nowrap transition-all active:scale-[0.96] cursor-pointer ${
                  active
                    ? 'text-white shadow-sm'
                    : 'bg-white/[0.05] text-slate-300 hover:text-white hover:bg-[#19202c]'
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
      )}

      {/* Primary Vehicle Functions Grid */}
      <div className="flex flex-wrap items-center gap-1.5">
        {onCycleHeadlights && (
          <button
            type="button"
            onClick={() => onCycleHeadlights()}
            className={`h-8 inline-flex items-center gap-1.5 px-2.5 text-[10.5px] font-bold whitespace-nowrap ${autoBtnBase} ${
              lightsMissingViolation
                ? 'border-rose-400/75 bg-rose-600 text-white'
                : lightsOn
                  ? 'border-emerald-400/50 bg-[#10251c] text-emerald-200'
                  : 'border-white/[0.11] bg-[#171c26] text-slate-200'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5 shrink-0" />
            <span>Światła: {lightsStatusText}</span>
          </button>
        )}

        {onToggleTurnSignal && (
          <div className="inline-flex items-center gap-1" role="group" aria-label="Kierunkowskazy">
            <button
              type="button"
              onClick={() => onToggleTurnSignal('left')}
              title="Lewy kierunkowskaz [Q]"
              className={`h-8 inline-flex items-center gap-1 px-2 text-[10.5px] font-black whitespace-nowrap ${autoBtnBase} ${
                turnSignal === 'left' || hazardActive
                  ? 'border-amber-400 bg-amber-500/25 text-amber-300 animate-pulse'
                  : 'border-white/[0.11] bg-[#171c26] text-slate-300'
              }`}
            >
              <span>◀</span>
              <span className="text-[9px] font-mono opacity-80">Q</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleTurnSignal('hazard')}
              title="Światła awaryjne [H]"
              className={`h-8 inline-flex items-center gap-1 px-2 text-[10.5px] font-black whitespace-nowrap ${autoBtnBase} ${
                hazardActive
                  ? 'border-rose-400 bg-rose-600/90 text-white animate-pulse'
                  : 'border-white/[0.11] bg-[#171c26] text-slate-300'
              }`}
            >
              <span>⚠</span>
              <span className="text-[9px] font-mono opacity-80">H</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleTurnSignal('right')}
              title="Prawy kierunkowskaz [R]"
              className={`h-8 inline-flex items-center gap-1 px-2 text-[10.5px] font-black whitespace-nowrap ${autoBtnBase} ${
                turnSignal === 'right' || hazardActive
                  ? 'border-amber-400 bg-amber-500/25 text-amber-300 animate-pulse'
                  : 'border-white/[0.11] bg-[#171c26] text-slate-300'
              }`}
            >
              <span className="text-[9px] font-mono opacity-80">R</span>
              <span>▶</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleEngine}
          className={`h-8 inline-flex items-center gap-1.5 px-2.5 text-[10.5px] font-bold whitespace-nowrap ${autoBtnBase} ${
            engineRunning
              ? 'border-emerald-400/50 bg-[#10251c] text-emerald-200'
              : 'border-rose-400/70 bg-[#2a1219] text-rose-100'
          }`}
        >
          <Power className="w-3.5 h-3.5 shrink-0" />
          <span>{engineRunning ? 'Stacyjka: ON' : 'Stacyjka: OFF'}</span>
        </button>

        {(onOpenDestinationModal || onOpenGps) && (
          <button
            type="button"
            onClick={() => {
              setToolsDrawerOpen(false);
              if (onOpenDestinationModal) onOpenDestinationModal();
              else onOpenGps?.();
            }}
            className={`h-8 inline-flex items-center gap-1.5 px-2.5 text-[10.5px] font-bold whitespace-nowrap ${autoBtnBase} ${
              destLabel
                ? 'border-sky-400/55 bg-[#152236] text-sky-100'
                : 'border-white/[0.11] bg-[#171c26] text-slate-200'
            }`}
          >
            <Navigation className="w-3.5 h-3.5 shrink-0 text-sky-400" />
            <span>Cel miasta</span>
          </button>
        )}

        {onOpenGps && (
          <button
            type="button"
            onClick={() => onOpenGps()}
            className={`h-8 inline-flex items-center gap-1.5 px-2.5 text-[10.5px] font-bold whitespace-nowrap ${autoBtnBase} ${
              isAutopilotActive
                ? 'border-blue-400/70 bg-blue-600 text-white'
                : 'border-white/[0.11] bg-[#171c26] text-slate-200'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5 shrink-0 text-sky-300" />
            <span>{isAutopilotActive ? 'Autopilot: ON' : 'Autopilot GPS'}</span>
          </button>
        )}

        {onOpenBackpack && (
          <button
            type="button"
            onClick={() => {
              setToolsDrawerOpen(false);
              onOpenBackpack();
            }}
            className={`h-8 inline-flex items-center gap-1.5 border-white/[0.11] bg-[#171c26] hover:bg-[#202735] px-2.5 text-[10.5px] font-bold text-slate-200 whitespace-nowrap ${autoBtnBase}`}
          >
            <Backpack className="w-3.5 h-3.5 shrink-0 text-amber-400" />
            <span>Plecak ({backpackCount})</span>
          </button>
        )}

        {onToggleCarCharge && (
          <button
            type="button"
            onClick={() => onToggleCarCharge()}
            disabled={phoneBatteryPct >= phoneMaxChargeCap && !isCarCharging}
            className={`h-8 inline-flex items-center gap-1.5 border-white/[0.11] bg-[#171c26] hover:bg-[#202735] px-2.5 text-[10.5px] font-bold text-emerald-200 whitespace-nowrap disabled:opacity-50 ${autoBtnBase}`}
          >
            {isCarCharging ? (
              <BatteryCharging className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
            ) : (
              <Plug className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
            )}
            <span>{isCarCharging ? `Ładuj (${phoneBatteryPct}%)` : `Ładuj (${phoneBatteryPct}%)`}</span>
          </button>
        )}

        {onCycleRadio && (
          <button
            type="button"
            onClick={() => onCycleRadio()}
            className={`h-8 inline-flex items-center gap-1.5 border-white/[0.11] bg-[#171c26] hover:bg-[#202735] px-2.5 text-[10.5px] font-bold text-slate-200 whitespace-nowrap ${autoBtnBase}`}
          >
            <Radio className="w-3.5 h-3.5 shrink-0 text-sky-400" />
            <span>{radioActive ? radioLabel : 'Radio'}</span>
          </button>
        )}

        {radioActive && onToggleRadioMute && (
          <button
            type="button"
            onClick={onToggleRadioMute}
            className={`h-8 inline-flex items-center gap-1.5 px-2.5 text-[10.5px] font-bold whitespace-nowrap ${autoBtnBase} ${
              radioMuted
                ? 'border-rose-400/55 bg-[#2a1219] text-rose-200'
                : 'border-sky-400/45 bg-[#152030] text-sky-200'
            }`}
          >
            {radioMuted ? <VolumeX className="w-3.5 h-3.5 shrink-0" /> : <Volume2 className="w-3.5 h-3.5 shrink-0" />}
            <span>{radioMuted ? 'Odcisz' : 'Wycisz'}</span>
          </button>
        )}

        {radioActive && onChangeRadioVolume && (
          <div className="h-8 inline-flex items-center gap-1 rounded-lg border border-sky-400/35 bg-[#121a28] px-2 text-[10px] font-bold text-sky-200">
            <button
              type="button"
              onClick={() => onChangeRadioVolume(Math.max(0, radioVolumePct - 15))}
              className="w-5 h-5 rounded bg-[#1d2534] hover:bg-[#283347] text-white cursor-pointer"
            >
              −
            </button>
            <span className="font-mono tabular-nums min-w-[32px] text-center">
              {Math.round(radioVolumePct)}%
            </span>
            <button
              type="button"
              onClick={() => onChangeRadioVolume(Math.min(100, radioVolumePct + 15))}
              className="w-5 h-5 rounded bg-[#1d2534] hover:bg-[#283347] text-white cursor-pointer"
            >
              +
            </button>
          </div>
        )}

        {driveSystem.hasExhaustFlaps && (
          <button
            type="button"
            onClick={onToggleExhaustFlaps}
            className={`h-8 inline-flex items-center gap-1.5 px-2.5 text-[10.5px] font-bold whitespace-nowrap ${autoBtnBase} ${
              exhaustFlapsOpen
                ? 'border-orange-400/75 bg-orange-600 text-white'
                : 'border-white/[0.11] bg-[#171c26] text-slate-200'
            }`}
          >
            <Flame className={`w-3.5 h-3.5 shrink-0 ${popsBangsActive ? 'text-yellow-200' : ''}`} />
            <span>{exhaustFlapsOpen ? 'Wydech: Otw.' : 'Wydech: Cichy'}</span>
          </button>
        )}

        {driveSystem.hasModernInfotainment && (
          <button
            type="button"
            onClick={() => {
              setToolsDrawerOpen(false);
              onOpenInfotainment();
            }}
            className={`h-8 inline-flex items-center gap-1.5 border-sky-400/45 bg-[#152030] px-2.5 text-[10.5px] font-bold text-sky-200 whitespace-nowrap ${autoBtnBase}`}
          >
            <Monitor className="w-3.5 h-3.5 shrink-0" />
            <span>Ekran MMI</span>
          </button>
        )}

        {onOpenAddInterior && (
          <button
            type="button"
            onClick={() => {
              setToolsDrawerOpen(false);
              onOpenAddInterior();
            }}
            title="Skonfiguruj własny kokpit, kierownicę, licznik i nawigację (Add Interior)"
            className={`h-8 inline-flex items-center gap-1.5 border-amber-400/55 bg-amber-950/80 hover:bg-amber-900/90 px-2.5 text-[10.5px] font-bold text-amber-200 whitespace-nowrap ${autoBtnBase}`}
          >
            <span>🎨</span>
            <span>Add Interior</span>
          </button>
        )}

        {onToggleEngineAudio && (
          <button
            type="button"
            onClick={onToggleEngineAudio}
            className={`h-8 inline-flex items-center gap-1.5 px-2.5 text-[10.5px] font-bold whitespace-nowrap ${autoBtnBase} ${
              engineAudioMuted
                ? 'border-rose-400/55 bg-[#2a1219] text-rose-200'
                : 'border-emerald-400/45 bg-[#10251c] text-emerald-200'
            }`}
          >
            {engineAudioMuted ? <VolumeX className="w-3.5 h-3.5 shrink-0" /> : <Volume2 className="w-3.5 h-3.5 shrink-0" />}
            <span>{engineAudioMuted ? 'Silnik: Wycisz.' : 'Dźwięk silnika'}</span>
          </button>
        )}

        {topExtraActions}
      </div>

      {/* In-vehicle Live Volume Mixer (Engine, Environment, Radio, SFX, Master) */}
      <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5">
        <AudioMixerPanel
          variant="hud"
          compact
          channels={['engine', 'ambient', 'radio', 'sfx', 'master']}
          title="Głośność w pojeździe"
        />
      </div>

      {(carToolsExtra || extraUtilityRow) && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-white/[0.08]">
          {carToolsExtra}
          {extraUtilityRow}
        </div>
      )}
    </div>
  ) : null;

  return (
    <div className="pointer-events-none relative w-full select-none">
      {/* Floating Popovers (Camera Settings or Vehicle Tools Menu) centered cleanly above pedals & dock */}
      {(cameraPanelNode || toolsDrawerNode) && (
        <div className="pointer-events-none fixed sm:absolute inset-x-0 bottom-[132px] sm:bottom-[104px] z-40 flex flex-col items-center gap-2 px-2">
          {cameraPanelNode}
          {toolsDrawerNode}
        </div>
      )}

      {/* RESPONSIVE DRIVING DOCK:
          - Phone (<sm): 2-tier layout (compact centered ignition/seatbelt/toolbar row above full-width steering left + pedals/gearbox right) so < > and HAM / GAZ are always 100% visible with zero overflow.
          - Tablet/Desktop (sm+): single-row 3-column dock via sm:contents. */}
      <div className="pointer-events-none absolute inset-x-1.5 sm:inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] sm:bottom-2 z-30 flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between sm:gap-2">
        {/* CENTER UTILITIES: Dashboard Warnings + Ignition + Seatbelt + Quick Camera & Icon Toolbar */}
        <div className="order-1 sm:order-2 pointer-events-none w-full sm:w-auto flex flex-col items-center gap-1 min-w-0">
          {dashWarnings.length > 0 && (
            <DashboardWarningLightsStrip
              warnings={dashWarnings}
              onClickFuel={onOpenRoadsideFuel}
            />
          )}
          {fuelPct <= 15 && onOpenRoadsideFuel && (
            <button
              type="button"
              onClick={onOpenRoadsideFuel}
              title="Wezwij pomoc drogową z paliwem za dodatkową opłatą"
              className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-2.5 h-7 text-[9.5px] sm:text-[10px] font-black shadow-lg backdrop-blur-md cursor-pointer transition-transform active:scale-95 ${
                fuelPct <= 0.5
                  ? 'border-rose-300 bg-rose-600/95 hover:bg-rose-500 text-white animate-pulse'
                  : 'border-amber-300/85 bg-amber-500/95 hover:bg-amber-400 text-slate-950'
              }`}
            >
              <Fuel className="w-3 h-3 shrink-0" />
              <span className="whitespace-nowrap">
                {fuelPct <= 0.5
                  ? 'Brak paliwa · Wezwij pomoc'
                  : `Rezerwa (${Math.round(fuelPct)}%) · Pomoc`}
              </span>
            </button>
          )}
          <div className="pointer-events-none flex flex-wrap sm:flex-col items-center justify-center gap-1 max-w-full">
            <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={onToggleEngine}
                title={
                  fuelPct <= 0.5 && !engineRunning
                    ? 'Brak paliwa! Wezwij pomoc drogową z paliwem'
                    : engineRunning
                      ? 'Wyłącz silnik jednym kliknięciem (Stacyjka)'
                      : 'Odpal silnik jednym kliknięciem (Rozruch)'
                }
                aria-label={
                  engineRunning
                    ? 'Wyłącz silnik (Stacyjka)'
                    : 'Odpal silnik (Stacyjka)'
                }
                aria-pressed={engineRunning}
                style={{ backgroundColor: `rgba(10, 14, 21, ${Math.max(0.76, btnOpacity)})` }}
                className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-full border px-2 sm:px-3 h-7 sm:h-9 backdrop-blur-md shadow-[0_6px_18px_rgba(0,0,0,0.55)] transition-all duration-150 active:scale-95 cursor-pointer select-none ${
                  ignitionCranking
                    ? 'border-amber-300 text-amber-100 ring-2 ring-amber-400/60 shadow-[0_0_20px_rgba(251,191,36,0.55)]'
                    : engineRunning
                      ? 'border-emerald-400/65 text-emerald-200 hover:border-emerald-300 shadow-[0_0_14px_rgba(16,185,129,0.22)]'
                      : 'border-rose-400/85 text-rose-100 hover:border-amber-300 ring-1 ring-rose-500/45 animate-pulse'
                }`}
              >
                <span
                  className={`w-4.5 h-4.5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center border transition-colors shrink-0 ${
                    ignitionCranking
                      ? 'border-amber-300 bg-amber-500/35 text-amber-200'
                      : engineRunning
                        ? 'border-emerald-400/70 bg-emerald-500/25 text-emerald-300'
                        : 'border-rose-400/75 bg-rose-500/30 text-rose-200'
                  }`}
                >
                  <Power className={`w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 ${ignitionCranking ? 'animate-spin' : ''}`} />
                </span>
                <span className="text-[9px] sm:text-[11px] font-black tracking-wider uppercase whitespace-nowrap">
                  {ignitionCranking
                    ? 'ROZRUCH...'
                    : engineRunning
                      ? 'SILNIK ON'
                      : fuelPct <= 0.5
                        ? 'BRAK PALIWA'
                        : 'ODPAL SILNIK'}
                </span>
              </button>

              {onToggleSeatbelt && (
                <button
                  type="button"
                  onClick={onToggleSeatbelt}
                  title={
                    seatbeltAction
                      ? 'Operacja z pasami bezpieczeństwa w toku'
                      : seatbeltFastened
                        ? 'Pasy zapięte — kliknij lub [G], aby odpiąć przed wyjściem'
                        : 'Kontrolka niezapiętych pasów! Kliknij lub [G], aby zapiąć pasy'
                  }
                  aria-label={
                    seatbeltFastened
                      ? 'Odepnij pasy bezpieczeństwa [G]'
                      : 'Zapnij pasy bezpieczeństwa [G]'
                  }
                  aria-pressed={seatbeltFastened}
                  style={{ backgroundColor: `rgba(10, 14, 21, ${Math.max(0.76, btnOpacity)})` }}
                  className={`relative overflow-hidden inline-flex items-center gap-1 sm:gap-1.5 rounded-full border px-2 sm:px-2.5 h-7 sm:h-9 backdrop-blur-md shadow-[0_6px_18px_rgba(0,0,0,0.55)] transition-all duration-150 active:scale-95 cursor-pointer select-none ${
                    seatbeltAction
                      ? 'border-amber-400 text-amber-100 ring-1 ring-amber-400/50'
                      : seatbeltFastened
                        ? 'border-emerald-400/65 text-emerald-200 hover:border-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                        : 'border-rose-500/85 text-rose-100 hover:border-rose-300 ring-1 ring-rose-500/55 shadow-[0_0_14px_rgba(244,63,94,0.3)]'
                  }`}
                >
                  {seatbeltAction && (
                    <span
                      className="absolute inset-y-0 left-0 bg-amber-400/30 transition-[width] duration-75"
                      style={{ width: `${seatbeltProgressPct}%` }}
                    />
                  )}
                  <span
                    className={`relative z-10 w-4.5 h-4.5 sm:w-5.5 sm:h-5.5 rounded-full flex items-center justify-center border shrink-0 ${
                      seatbeltAction
                        ? 'border-amber-300 bg-amber-500/30 text-amber-200'
                        : seatbeltFastened
                          ? 'border-emerald-400/75 bg-emerald-500/25 text-emerald-300'
                          : 'border-rose-400/85 bg-rose-600/35 text-rose-200 animate-pulse'
                    }`}
                  >
                    <svg viewBox="0 0 24 24" className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" aria-hidden="true">
                      <circle cx="12" cy="5.2" r="2.2" />
                      <path
                        d="M7.5 10.6c0-1.3 1.1-2.4 2.4-2.4h4.2c1.3 0 2.4 1.1 2.4 2.4V16h-2v4.8h-5V16h-2v-5.4z"
                        opacity="0.35"
                      />
                      <path d="M5.8 17.6 17.2 8l1.4 1.6-11.4 9.6-1.4-1.6z" />
                    </svg>
                  </span>
                  <span className="relative z-10 text-[9px] sm:text-[10.5px] font-black tracking-wide uppercase whitespace-nowrap">
                    {seatbeltAction
                      ? `${seatbeltProgressPct}%`
                      : seatbeltFastened
                        ? 'PASY ON'
                        : 'PASY OFF'}
                  </span>
                </button>
              )}
            </div>

            <div
              className="pointer-events-auto inline-flex items-center gap-[1px] sm:gap-0.5 rounded-2xl border border-white/[0.18] px-1 py-0.5 sm:py-1 backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.55)] shrink-0"
              style={{ backgroundColor: `rgba(11, 15, 22, ${Math.max(0.62, btnOpacity)})` }}
              role="toolbar"
              aria-label="Szybkie funkcje pojazdu"
            >
              {onCycleHeadlights && (
                <button
                  type="button"
                  onClick={() => onCycleHeadlights()}
                  title={lightsLabel}
                  aria-pressed={lightsOn}
                  className={`w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-all active:scale-90 cursor-pointer ${
                    lightsMissingViolation
                      ? 'bg-rose-600/85 text-white animate-pulse'
                      : lightsOn
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              )}

              {/* Direct one-tap camera switchers: Widok z kokpitu & Kamera 2D od góry */}
              <button
                type="button"
                onClick={() => {
                  if (onSelectCameraView) {
                    onSelectCameraView('cockpit');
                  } else {
                    if (cameraMode === 'top_down') onToggleCameraMode?.();
                    onChangeCameraSettings?.({ ...curCam, viewMode: 'cockpit' });
                  }
                }}
                title="Widok z kokpitu (wnętrze pojazdu)"
                aria-pressed={activeCameraTab === 'cockpit'}
                className={`h-6.5 sm:h-8 px-1.5 sm:px-2 rounded-xl inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-black uppercase tracking-tight transition-all active:scale-95 cursor-pointer whitespace-nowrap ${
                  activeCameraTab === 'cockpit'
                    ? 'bg-sky-600 text-white border border-sky-300/70 shadow-[0_0_10px_rgba(2,132,199,0.5)]'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span>Kokpit</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (onSelectCameraView) {
                    onSelectCameraView('top_down');
                  } else if (cameraMode !== 'top_down') {
                    onToggleCameraMode?.();
                  }
                }}
                title="Kamera 2D od góry"
                aria-pressed={activeCameraTab === 'top_down'}
                className={`h-6.5 sm:h-8 px-1.5 sm:px-2 rounded-xl inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-black uppercase tracking-tight transition-all active:scale-95 cursor-pointer whitespace-nowrap ${
                  activeCameraTab === 'top_down'
                    ? 'bg-emerald-600 text-white border border-emerald-300/70 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <MapIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span>2D</span>
              </button>

              {onOpenAddInterior && (
                <button
                  type="button"
                  onClick={() => {
                    setToolsDrawerOpen(false);
                    onOpenAddInterior();
                  }}
                  title="Konfiguruj własne wnętrze i kokpit (Add Interior)"
                  className="h-6.5 sm:h-8 px-1.5 sm:px-2 rounded-xl inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-black tracking-tight border border-amber-400/50 bg-amber-950/75 hover:bg-amber-900/90 text-amber-200 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  <span>🎨</span>
                  <span className="hidden sm:inline">Interior</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setToolsDrawerOpen(false);
                  onToggleCameraPanel?.();
                }}
                title="Kamera, ZOOM, przybliżenie i rozmiar przycisków"
                aria-expanded={cameraPanelOpen}
                className={`w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-all active:scale-90 cursor-pointer ${
                  cameraPanelOpen
                    ? 'bg-sky-600 text-white shadow-[0_0_10px_rgba(2,132,199,0.5)]'
                    : 'text-sky-300 hover:bg-white/10'
                }`}
              >
                <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (cameraPanelOpen) onToggleCameraPanel?.();
                  setToolsDrawerOpen((v) => !v);
                }}
                title="Menu pojazdu (Pielęgnacja, Plecak, Radio, Ładowanie, GPS, Cel miasta)"
                aria-expanded={toolsDrawerOpen}
                className={`w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-all active:scale-90 cursor-pointer ${
                  toolsDrawerOpen
                    ? 'bg-amber-500 text-slate-950 shadow-[0_0_10px_rgba(245,158,11,0.45)]'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <Menu className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              {onExitCar && (
                <button
                  type="button"
                  onClick={() => onExitCar()}
                  title={
                    seatbeltFastened
                      ? 'Najpierw odepnij pasy bezpieczeństwa [G], aby wysiąść!'
                      : 'Wysiądź z pojazdu [E]'
                  }
                  className={`w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-all active:scale-90 cursor-pointer ${
                    seatbeltFastened
                      ? 'text-slate-400 hover:bg-rose-500/20 hover:text-rose-200'
                      : 'text-orange-300 hover:bg-orange-500/25 hover:text-orange-200'
                  }`}
                >
                  <DoorOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              )}
            </div>

            {onToggleTurnSignal && (
              <div
                className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-white/[0.18] px-1.5 py-0.5 sm:px-2 sm:py-1 backdrop-blur-md shadow-[0_8px_22px_rgba(0,0,0,0.6)] ring-1 ring-black/45"
                style={{ backgroundColor: `rgba(10, 14, 21, ${Math.max(0.76, btnOpacity)})` }}
                role="group"
                aria-label="Kierunkowskazy i światła awaryjne"
              >
                <button
                  type="button"
                  onClick={() => onToggleTurnSignal('left')}
                  title="Lewy kierunkowskaz [Q]"
                  aria-label="Lewy kierunkowskaz"
                  aria-pressed={turnSignal === 'left'}
                  className={`h-6.5 sm:h-7.5 px-2 sm:px-2.5 rounded-full border inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-black transition-all active:scale-95 cursor-pointer select-none ${
                    turnSignal === 'left' || hazardActive
                      ? 'border-amber-300 bg-amber-500/30 text-amber-200 animate-pulse shadow-[0_0_12px_rgba(245,158,11,0.55)]'
                      : 'border-white/15 bg-white/[0.04] text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.7]" />
                  <span className="hidden sm:inline text-[9px] font-mono opacity-80">Q</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleTurnSignal('hazard')}
                  title="Światła awaryjne [H]"
                  aria-label="Światła awaryjne"
                  aria-pressed={hazardActive}
                  className={`h-6.5 sm:h-7.5 px-2 sm:px-2.5 rounded-full border inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-black transition-all active:scale-95 cursor-pointer select-none ${
                    hazardActive
                      ? 'border-rose-300 bg-rose-600 text-white animate-pulse shadow-[0_0_14px_rgba(244,63,94,0.65)]'
                      : 'border-rose-400/40 bg-rose-950/50 text-rose-200 hover:bg-rose-900/60'
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-none stroke-current"
                    strokeWidth="2.3"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 4L3.5 19.5h17L12 4z" />
                    <path d="M12 9.5L7.5 17.5h9L12 9.5z" strokeWidth="1.6" />
                  </svg>
                  <span className="hidden sm:inline text-[9px] font-mono opacity-85">H</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleTurnSignal('right')}
                  title="Prawy kierunkowskaz [R]"
                  aria-label="Prawy kierunkowskaz"
                  aria-pressed={turnSignal === 'right'}
                  className={`h-6.5 sm:h-7.5 px-2 sm:px-2.5 rounded-full border inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-black transition-all active:scale-95 cursor-pointer select-none ${
                    turnSignal === 'right' || hazardActive
                      ? 'border-amber-300 bg-amber-500/30 text-amber-200 animate-pulse shadow-[0_0_12px_rgba(245,158,11,0.55)]'
                      : 'border-white/15 bg-white/[0.04] text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <span className="hidden sm:inline text-[9px] font-mono opacity-80">R</span>
                  <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.7]" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* PRIMARY TOUCH CONTROLS ROW (Dedicated full-width bottom row on phones; unwrapped into outer row on sm+) */}
        <div className="order-2 sm:contents pointer-events-none flex w-full items-end justify-between gap-2">
          {/* BOTTOM-LEFT: Collapsible Autopilot Control + Circular Steering Controls (< >) */}
          <div className="sm:order-1 pointer-events-auto flex flex-col items-start gap-1.5 touch-none shrink-0">
            {(onToggleAutopilot || onOpenGps) && (
              <div
                className={`rounded-xl border backdrop-blur-md shadow-[0_6px_18px_rgba(0,0,0,0.55)] ring-1 ring-black/45 overflow-hidden transition-all duration-150 ${
                  isAutopilotActive
                    ? 'border-emerald-400/75 bg-emerald-950/85 text-emerald-50 shadow-[0_0_16px_rgba(16,185,129,0.35)]'
                    : 'border-white/25 bg-slate-950/85 text-slate-100'
                }`}
              >
                {autopilotWidgetCollapsed ? (
                  <button
                    type="button"
                    onClick={() => setAutopilotWidgetCollapsed(false)}
                    title="Rozwiń panel autopilota"
                    aria-label="Rozwiń panel autopilota"
                    aria-expanded={false}
                    className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] sm:text-[11px] font-bold tracking-wide uppercase hover:bg-white/10 transition-colors cursor-pointer select-none"
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        isAutopilotActive
                          ? 'bg-emerald-400 animate-pulse shadow-[0_0_6px_rgba(52,211,153,0.9)]'
                          : 'bg-slate-400'
                      }`}
                    />
                    <span>{isAutopilotActive ? 'Autopilot ON' : 'Autopilot'}</span>
                    <ChevronUp className="w-3.5 h-3.5 opacity-80" />
                  </button>
                ) : (
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => (onToggleAutopilot ?? onOpenGps)?.()}
                      title={
                        isAutopilotActive
                          ? 'Wyłącz autopilota i przejmij sterowanie'
                          : 'Włącz autopilota (auto jedzie samo aż go wyłączysz)'
                      }
                      aria-pressed={isAutopilotActive}
                      className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-extrabold tracking-wide transition-all active:scale-[0.97] cursor-pointer select-none ${
                        isAutopilotActive
                          ? 'bg-emerald-500/25 text-emerald-100 hover:bg-emerald-500/35'
                          : 'hover:bg-white/10 text-slate-100'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isAutopilotActive
                            ? 'bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.95)]'
                            : 'bg-sky-400/80'
                        }`}
                      />
                      <Navigation className="w-3.5 h-3.5 shrink-0" />
                      <span className="whitespace-nowrap">
                        {isAutopilotActive ? 'Wyłącz autopilota' : 'Włącz autopilota'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutopilotWidgetCollapsed(true)}
                      title="Zwiń"
                      aria-label="Zwiń panel autopilota"
                      aria-expanded={true}
                      className="px-1.5 py-1.5 border-l border-white/15 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer select-none"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center gap-1.5 sm:gap-2 touch-none">
              <button
                type="button"
                {...bindMultiTouchButton('left')}
                aria-label="Skręć w lewo"
                style={{
                  width: steerSizePx,
                  height: steerSizePx,
                  backgroundColor: touchState.left
                    ? 'rgba(37, 99, 235, 0.85)'
                    : `rgba(12, 16, 23, ${Math.max(0.55, btnOpacity)})`,
                  touchAction: 'none',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                }}
                className={`rounded-full border flex items-center justify-center backdrop-blur-md transition-transform duration-100 cursor-pointer select-none shadow-[0_6px_18px_rgba(0,0,0,0.6)] ring-1 ring-black/45 ${
                  touchState.left
                    ? 'border-sky-300 text-white scale-95 shadow-[0_0_18px_rgba(56,189,248,0.6)]'
                    : 'border-white/35 text-white hover:border-white/55'
                }`}
              >
                <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.7] drop-shadow" />
              </button>

              <button
                type="button"
                {...bindMultiTouchButton('right')}
                aria-label="Skręć w prawo"
                style={{
                  width: steerSizePx,
                  height: steerSizePx,
                  backgroundColor: touchState.right
                    ? 'rgba(37, 99, 235, 0.85)'
                    : `rgba(12, 16, 23, ${Math.max(0.55, btnOpacity)})`,
                  touchAction: 'none',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                }}
                className={`rounded-full border flex items-center justify-center backdrop-blur-md transition-transform duration-100 cursor-pointer select-none shadow-[0_6px_18px_rgba(0,0,0,0.6)] ring-1 ring-black/45 ${
                  touchState.right
                    ? 'border-sky-300 text-white scale-95 shadow-[0_0_18px_rgba(56,189,248,0.6)]'
                    : 'border-white/35 text-white hover:border-white/55'
                }`}
              >
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.7] drop-shadow" />
              </button>
            </div>
          </div>

          {/* BOTTOM-RIGHT: Compact Gearbox Capsule + Vertical Pedals (Hamulec & Gaz) */}
          <div className="sm:order-3 pointer-events-auto flex flex-col items-end gap-1 sm:gap-1.5 touch-none shrink-0">
            {gearboxCapsule}

            <div className="flex items-end gap-1.5">
              {/* HAMULEC */}
              <button
                type="button"
                {...bindMultiTouchButton('down')}
                aria-label="Hamulec"
                style={{
                  width: pedalW,
                  height: brakeH,
                  backgroundColor: touchState.down
                    ? 'rgba(225, 29, 72, 0.9)'
                    : `rgba(34, 14, 20, ${Math.max(0.6, btnOpacity)})`,
                  touchAction: 'none',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                }}
                className={`relative overflow-hidden rounded-xl border flex flex-col items-center justify-center gap-0.5 backdrop-blur-md transition-transform duration-100 cursor-pointer select-none shadow-[0_6px_18px_rgba(0,0,0,0.6)] ring-1 ring-black/45 ${
                  touchState.down
                    ? 'border-rose-300 text-white scale-95 shadow-[0_0_18px_rgba(244,63,94,0.6)]'
                    : 'border-rose-400/65 text-rose-50 hover:border-rose-300'
                }`}
              >
                <div className="w-5 space-y-0.5 opacity-70 pointer-events-none" aria-hidden="true">
                  <div className="h-[2px] rounded-full bg-current" />
                  <div className="h-[2px] rounded-full bg-current" />
                  <div className="h-[2px] rounded-full bg-current" />
                </div>
                <span className="text-[9px] font-black tracking-tight uppercase drop-shadow">HAM</span>
              </button>

              {/* GAZ / COFAJ + Throttle Responsiveness Dropdown directly above */}
              <div className="relative flex flex-col items-end gap-1">
                {throttleMenuOpen && (
                  <div
                    className="absolute right-0 bottom-full mb-1.5 z-50 w-44 rounded-xl border border-white/[0.18] bg-[#0b1018]/96 p-1.5 shadow-[0_14px_34px_rgba(0,0,0,0.8)] backdrop-blur-xl space-y-1"
                    role="listbox"
                    aria-label="Responsywność gazu"
                  >
                    <div className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      Responsywność gazu
                    </div>
                    {THROTTLE_RESPONSE_ORDER.map((modeId) => {
                      const meta = THROTTLE_RESPONSE_META[modeId];
                      const selected = activeThrottleMode === modeId;
                      return (
                        <button
                          key={modeId}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            const base = controlsSettings ?? DEFAULT_DRIVING_CONTROLS_SETTINGS;
                            onChangeControlsSettings?.({
                              ...base,
                              throttleResponse: modeId,
                            });
                            setThrottleMenuOpen(false);
                          }}
                          className={`w-full text-left rounded-lg border px-2 py-1.5 transition-all cursor-pointer active:scale-95 ${
                            selected
                              ? modeId === 'gentle'
                                ? 'border-sky-400/80 bg-sky-600/30 text-sky-100'
                                : modeId === 'medium'
                                  ? 'border-amber-400/80 bg-amber-500/25 text-amber-100'
                                  : 'border-emerald-400/80 bg-emerald-600/30 text-emerald-100'
                              : 'border-white/[0.06] bg-white/[0.03] text-slate-200 hover:bg-white/[0.08]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[10.5px] font-black">
                            <span>{meta.label}</span>
                            <span className="font-mono text-[9.5px] tabular-nums opacity-85">
                              {meta.pct}%
                            </span>
                          </div>
                          <div className="text-[9px] text-slate-300/85 leading-tight mt-0.5">
                            {meta.hint}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setThrottleMenuOpen((v) => !v)}
                  aria-expanded={throttleMenuOpen}
                  aria-haspopup="listbox"
                  title={`Responsywność gazu: ${activeThrottleMeta.label} (${activeThrottleMeta.pct}%) — kliknij, aby zmienić`}
                  style={{
                    minWidth: pedalW + 2,
                    backgroundColor: `rgba(10, 14, 21, ${Math.max(0.76, btnOpacity)})`,
                  }}
                  className={`h-6 px-1.5 rounded-lg border inline-flex items-center justify-center gap-0.5 text-[8.5px] font-black uppercase tracking-tight backdrop-blur-md transition-all active:scale-95 cursor-pointer whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.45)] ${
                    activeThrottleMode === 'gentle'
                      ? 'border-sky-400/70 text-sky-200'
                      : activeThrottleMode === 'medium'
                        ? 'border-amber-400/75 text-amber-200'
                        : 'border-emerald-400/70 text-emerald-200'
                  }`}
                >
                  <span>{activeThrottleMeta.label}</span>
                  <ChevronUp
                    className={`w-2.5 h-2.5 shrink-0 transition-transform ${
                      throttleMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <button
                  type="button"
                  {...bindMultiTouchButton('up')}
                  aria-label={`Gaz (${activeThrottleMeta.label} ${activeThrottleMeta.pct}%)`}
                  style={{
                    width: pedalW + 2,
                    height: gasH,
                    backgroundColor: touchState.up
                      ? activeThrottleMode === 'gentle'
                        ? 'rgba(14, 165, 233, 0.85)'
                        : activeThrottleMode === 'medium'
                          ? 'rgba(245, 158, 11, 0.88)'
                          : 'rgba(16, 185, 129, 0.9)'
                      : `rgba(12, 28, 22, ${Math.max(0.6, btnOpacity)})`,
                    touchAction: 'none',
                    userSelect: 'none',
                    WebkitUserSelect: 'none',
                  }}
                  className={`relative overflow-hidden rounded-xl border flex flex-col items-center justify-center gap-0.5 backdrop-blur-md transition-transform duration-100 cursor-pointer select-none shadow-[0_6px_18px_rgba(0,0,0,0.6)] ring-1 ring-black/45 ${
                    touchState.up
                      ? activeThrottleMode === 'gentle'
                        ? 'border-sky-300 text-white scale-95 shadow-[0_0_16px_rgba(56,189,248,0.55)]'
                        : activeThrottleMode === 'medium'
                          ? 'border-amber-200 text-slate-950 scale-95 shadow-[0_0_16px_rgba(245,158,11,0.55)]'
                          : 'border-emerald-300 text-slate-950 scale-95 shadow-[0_0_18px_rgba(16,185,129,0.6)]'
                      : 'border-emerald-400/65 text-emerald-50 hover:border-emerald-300'
                  }`}
                >
                  {/* Visual pedal travel indicator */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 bottom-0 transition-all duration-150 ${
                      activeThrottleMode === 'gentle'
                        ? 'bg-sky-400/20'
                        : activeThrottleMode === 'medium'
                          ? 'bg-amber-400/20'
                          : 'bg-emerald-400/20'
                    }`}
                    style={{ height: `${activeThrottleMeta.pct}%` }}
                  />
                  <div className="relative z-10 w-5 space-y-1 opacity-70 pointer-events-none" aria-hidden="true">
                    <div className="h-[2px] rounded-full bg-current" />
                    <div className="h-[2px] rounded-full bg-current" />
                    <div className="h-[2px] rounded-full bg-current" />
                    <div className="h-[2px] rounded-full bg-current" />
                    <div className="h-[2px] rounded-full bg-current" />
                  </div>
                  <span className="relative z-10 text-[9.5px] font-black tracking-tight uppercase drop-shadow leading-none">
                    {gearbox === 'P' || gearbox === 'N' ? 'REV' : gearbox === 'R' ? 'COF' : 'GAZ'}
                  </span>
                  <span className="relative z-10 font-mono text-[8px] font-bold opacity-85 tabular-nums leading-none">
                    {activeThrottleMeta.pct}%
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// TOP CAR SPEEDOMETER & TACHOMETER INSTRUMENT CLUSTER HUD
// ============================================================================
export function estimateRealisticGearAndRpm(params: {
  speedKmh: number;
  gearbox: GearboxPosition;
  engineRunning: boolean;
  maxRpm?: number;
  isSportStyle?: boolean;
  shiftRpmFactor?: number;
  throttle?: number;
  driveStyle?: 'eco' | 'normal' | 'sport';
}): { gearLabel: string; gearNum: number; rpm: number } {
  const {
    speedKmh,
    gearbox,
    engineRunning,
    maxRpm = 7500,
    isSportStyle = false,
    shiftRpmFactor,
    throttle = 0,
    driveStyle,
  } = params;
  if (!engineRunning) {
    return {
      gearLabel: gearbox,
      gearNum: 1,
      rpm: 0,
    };
  }
  const absSpeed = Math.abs(speedKmh);
  const sporty = gearbox === 'S' || isSportStyle || driveStyle === 'sport';
  const eco = !sporty && driveStyle === 'eco';
  const idleRpm = sporty ? 980 : eco ? 760 : 830;

  if (gearbox === 'P' || gearbox === 'N') {
    const revTarget = throttle > 0.05 ? idleRpm + throttle * (maxRpm * 0.9 - idleRpm) : idleRpm;
    return {
      gearLabel: gearbox,
      gearNum: 1,
      rpm: Math.round(revTarget),
    };
  }
  if (gearbox === 'R') {
    return {
      gearLabel: 'R',
      gearNum: 1,
      rpm: Math.round(Math.min(maxRpm * 0.86, idleRpm + 80 + absSpeed * 95 + throttle * 420)),
    };
  }
  if (absSpeed < 1.5) {
    return {
      gearLabel: `${gearbox}1`,
      gearNum: 1,
      rpm: Math.round(idleRpm + throttle * 320),
    };
  }

  const modeShift =
    typeof shiftRpmFactor === 'number'
      ? Math.max(0.42, Math.min(0.95, shiftRpmFactor))
      : sporty
        ? 0.84
        : eco
          ? 0.46
          : 0.62;
  const mult = gearbox === 'S' ? Math.max(1.16, modeShift / 0.62) : modeShift / 0.62;
  const thresholds = [22 * mult, 46 * mult, 76 * mult, 114 * mult, 162 * mult, 340];
  let gearIdx = 0;
  for (let i = 0; i < thresholds.length; i++) {
    if (absSpeed <= thresholds[i]) {
      gearIdx = i;
      break;
    }
  }
  const prevTop = gearIdx === 0 ? 0 : thresholds[gearIdx - 1];
  const curTop = thresholds[gearIdx];
  const span = Math.max(12, curTop - prevTop);
  const progress = Math.max(0, Math.min(1, (absSpeed - prevTop) / span));
  const minGearRpm =
    gearIdx === 0 ? 1150 : Math.round(maxRpm * (sporty ? 0.34 : eco ? 0.22 : 0.27));
  const peakGearRpm = Math.round(maxRpm * (sporty ? 0.9 : eco ? 0.58 : 0.74));
  const throttleBump = throttle * (sporty ? 550 : eco ? 260 : 400);
  const rpm = Math.round(minGearRpm + progress * (peakGearRpm - minGearRpm) + throttleBump);
  const gearNum = gearIdx + 1;
  return {
    gearLabel: `${gearbox}${gearNum}`,
    gearNum,
    rpm: Math.min(maxRpm, Math.max(idleRpm, rpm)),
  };
}

export interface TopCarSpeedometerClusterProps {
  car: OwnedCar;
  speedKmh: number;
  rpm: number;
  maxRpm?: number;
  gearbox: GearboxPosition;
  activeGearLabel?: string;
  engineRunning: boolean;
  fuelPct: number;
  engineTempC?: number;
  speedLimitKmh?: number;
  headlightsMode?: 'off' | 'drl' | 'low';
  lightsMissingViolation?: boolean;
  turnSignal?: 'left' | 'right' | null;
  hazardActive?: boolean;
  activeModeLabel?: string;
  activeModeAccentHex?: string;
  roadBadge?: string;
  onClickSpeedLimit?: () => void;
  speedPresets?: number[];
  selectedSpeedPresetKmh?: number | null;
  onSelectSpeedPreset?: (kmh: number | null) => void;
  showAutoSpeedPreset?: boolean;
  engineAudioMuted?: boolean;
  onToggleEngineAudio?: () => void;
  compactPillOnly?: boolean;
  onOpenRoadsideFuel?: () => void;
  carMeetAppeal?: CarMeetAppealSummary | null;
  currentDate?: string;
  className?: string;
}

const DEFAULT_SPEED_PRESETS = [30, 50, 60, 70, 90, 120, 140];

export const TopCarSpeedometerCluster: React.FC<TopCarSpeedometerClusterProps> = ({
  car,
  speedKmh,
  rpm,
  maxRpm: maxRpmProp,
  gearbox,
  activeGearLabel,
  engineRunning,
  fuelPct,
  engineTempC = 90,
  speedLimitKmh = 50,
  headlightsMode = 'low',
  lightsMissingViolation = false,
  turnSignal = null,
  hazardActive = false,
  activeModeLabel,
  activeModeAccentHex,
  onClickSpeedLimit,
  speedPresets = DEFAULT_SPEED_PRESETS,
  selectedSpeedPresetKmh,
  onSelectSpeedPreset,
  showAutoSpeedPreset = true,
  engineAudioMuted = false,
  onToggleEngineAudio,
  compactPillOnly = false,
  onOpenRoadsideFuel,
  carMeetAppeal = null,
  currentDate,
  className = '',
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const dashWarnings = computeVehicleDashboardWarnings({
    car,
    fuelPct,
    techPct: car.techPct,
    engineTempC,
    currentDate,
  });

  const driveSystem = getBrandDriveModeSystem(car);
  const physSpec = !car.motoSpec ? resolveVehiclePhysicsSpec({ car }) : null;
  const maxRpm = maxRpmProp || physSpec?.redlineRpm || driveSystem.maxRpm || 7500;
  const maxRpmK = Math.max(5, Math.ceil(maxRpm / 1000));
  const effectiveRpm = engineRunning ? Math.max(0, Math.min(maxRpm, rpm)) : 0;
  const absSpeed = Math.abs(speedKmh);
  const roundedSpeed = Math.round(absSpeed);
  const isReversing = gearbox === 'R' || speedKmh < -0.5;
  const isSpeedingNow = absSpeed > speedLimitKmh + 2;

  const isTruck = Boolean(car.isTruckCatC || car.config?.isTruckCatC);
  const isHyperCar = !isTruck && ((physSpec?.computedTopSpeedKmh ?? 0) > 315 || (car.config.hp || 120) >= 750);
  const isFastCar =
    !isTruck &&
    ((physSpec?.computedTopSpeedKmh ?? 0) > 245 || (car.config.hp || 120) >= 340 || driveSystem.isSportsOrLuxury);
  const isCityLowTop = !isTruck && !isFastCar && (physSpec?.computedTopSpeedKmh ?? 220) <= 195;
  const speedDialMax = isTruck ? 140 : isHyperCar ? 380 : isFastCar ? 320 : isCityLowTop ? 200 : 240;
  const speedTicks = isTruck
    ? ['0', '35', '70', '105', '140']
    : isHyperCar
      ? ['0', '95', '190', '285', '380']
      : isFastCar
        ? ['0', '80', '160', '240', '320']
        : isCityLowTop
          ? ['0', '50', '100', '150', '200']
          : ['0', '60', '120', '180', '240'];

  const rpmTicks =
    maxRpmK >= 13
      ? ['0', '3', '7', '10', '14']
      : maxRpmK >= 9
        ? ['0', '2', '4', '6', '9']
        : maxRpmK === 8
          ? ['0', '2', '4', '6', '8']
          : maxRpmK <= 5
            ? ['0', '1', '2', '3', '5']
            : ['0', '2', '4', '6', '7'];

  const accentHex = activeModeAccentHex || '#38bdf8';
  const resolvedGear = activeGearLabel || gearbox;
  const odoKm = Math.round(car.mileageKm || 0);

  const isFuelEmpty = fuelPct <= 0.5;
  const isFuelReserve = fuelPct <= 15;
  const isElectricVeh = Boolean(car.motoSpec?.isElectric || physSpec?.isElectric);

  // Realistic turbo boost calculation (bar): vacuum (-0.6) at idle up to peak boost by power class
  const hpNow = car.config?.hp || 120;
  const engineLbl = (car.config?.engineLabel || '').toLowerCase();
  const isBiturboOrHigh =
    hpNow >= 480 ||
    engineLbl.includes('biturbo') ||
    engineLbl.includes('twinturbo') ||
    engineLbl.includes('amg') ||
    engineLbl.includes('rs') ||
    engineLbl.includes('gt3') ||
    engineLbl.includes('m ');
  const maxBoostBar = isElectricVeh
    ? 0
    : hpNow >= 620
      ? 2.2
      : isBiturboOrHigh || hpNow >= 360
        ? 1.8
        : hpNow >= 210
          ? 1.5
          : 1.2;
  const minBoostBar = -0.6;
  const rpmRatio = engineRunning ? Math.max(0, Math.min(1, effectiveRpm / Math.max(1, maxRpm))) : 0;
  const modeLower = (activeModeLabel || '').toLowerCase();
  const isSportModeBoost =
    gearbox === 'S' ||
    modeLower.includes('sport') ||
    modeLower.includes('track') ||
    modeLower.includes('race') ||
    modeLower.includes('dynamic') ||
    modeLower.includes('cupra') ||
    modeLower.includes('corsa');
  const isEcoModeBoost = modeLower.includes('eco') || modeLower.includes('comfort');
  const boostLoadFactor = !engineRunning
    ? 0
    : gearbox === 'P' || gearbox === 'N'
      ? Math.max(0, (rpmRatio - 0.35) * 0.45)
      : Math.min(
          1,
          (isSportModeBoost ? 1.0 : isEcoModeBoost ? 0.72 : 0.88) *
            Math.max(0.08, Math.min(1, (absSpeed + 4) / 28))
        );
  const rawBoostBar = !engineRunning
    ? 0
    : minBoostBar + Math.max(0, (rpmRatio - 0.16) / 0.78) * (maxBoostBar - minBoostBar) * boostLoadFactor;
  const turboBoostBar = Math.max(minBoostBar, Math.min(maxBoostBar, Math.round(rawBoostBar * 10) / 10));
  const turboDisplayText = !engineRunning
    ? 'OFF'
    : `${turboBoostBar > 0 ? '+' : ''}${turboBoostBar.toFixed(1)}`;
  const turboTicks =
    maxBoostBar >= 2.0
      ? ['-0.6', '0', '0.8', '1.5', '2.2']
      : maxBoostBar >= 1.7
        ? ['-0.6', '0', '0.6', '1.2', '1.8']
        : maxBoostBar >= 1.4
          ? ['-0.6', '0', '0.5', '1.0', '1.5']
          : ['-0.6', '0', '0.3', '0.8', '1.2'];
  const isHighBoost = turboBoostBar >= maxBoostBar * 0.75;
  const turboNeedleColor = !engineRunning
    ? '#64748b'
    : isHighBoost
      ? '#f97316'
      : turboBoostBar > 0.1
        ? '#38bdf8'
        : '#94a3b8';

  if (compactPillOnly) {
    return (
      <div
        className={`pointer-events-auto select-none inline-flex items-center gap-1.5 rounded-full border ${
          isFuelEmpty
            ? 'border-rose-500/80 bg-[#1a090e]/88'
            : isFuelReserve
              ? 'border-amber-400/70 bg-[#141008]/88'
              : 'border-white/[0.14] bg-[#0a0f18]/78'
        } px-2.5 py-1 backdrop-blur-md shadow-[0_6px_18px_rgba(0,0,0,0.45)] font-mono tabular-nums ${className}`}
        aria-label="Kompaktowy licznik jazdy"
      >
        <span
          className={`text-xs font-black leading-none ${
            isSpeedingNow ? 'text-rose-400' : 'text-white'
          }`}
        >
          {roundedSpeed}
          <span className="text-[9px] font-semibold text-slate-300 ml-0.5">km/h</span>
        </span>
        <span className="text-slate-600 text-[10px]">|</span>
        <span
          className={`text-[10.5px] font-black ${
            gearbox === 'P'
              ? 'text-sky-300'
              : gearbox === 'R'
                ? 'text-rose-400'
                : gearbox === 'S'
                  ? 'text-red-400'
                  : 'text-emerald-400'
          }`}
        >
          {resolvedGear}
        </span>
        <span className="text-[9.5px] text-slate-300 hidden xs:inline">
          {engineRunning ? `${Math.round(effectiveRpm)}` : 'OFF'}
        </span>
        {!isElectricVeh && (
          <span
            className={`text-[9.5px] font-bold ${
              !engineRunning
                ? 'text-slate-500'
                : isHighBoost
                  ? 'text-orange-400'
                  : turboBoostBar > 0.1
                    ? 'text-sky-300'
                    : 'text-slate-400'
            }`}
            title={`Doładowanie turbo: ${turboDisplayText} bar (maks. ${maxBoostBar.toFixed(1)} bar)`}
          >
            T {turboDisplayText}b
          </span>
        )}
        <ClusterFuelGaugeWithNeedle fuelPct={fuelPct} size={22} transparent isElectric={isElectricVeh} />
        <span
          className={`inline-flex items-center gap-0.5 text-[9.5px] font-bold ${
            isFuelEmpty
              ? 'text-rose-400 animate-pulse'
              : isFuelReserve
                ? 'text-amber-300 animate-pulse'
                : fuelPct <= 35
                  ? 'text-amber-300'
                  : 'text-emerald-300'
          }`}
          title={`Paliwo: ${Math.round(fuelPct)}%`}
        >
          {Math.round(fuelPct)}%
        </span>
        {isFuelReserve && (
          <span
            className={`px-1 py-0.5 rounded text-[8px] font-black uppercase ${
              isFuelEmpty
                ? 'bg-rose-600 text-white animate-pulse'
                : 'bg-amber-500 text-slate-950 animate-pulse'
            }`}
          >
            {isFuelEmpty ? 'BRAK' : 'REZERWA'}
          </span>
        )}
        {dashWarnings.length > 0 && (
          <DashboardWarningLightsStrip
            warnings={dashWarnings}
            compact
            onClickFuel={onOpenRoadsideFuel}
          />
        )}
        {isFuelReserve && onOpenRoadsideFuel && (
          <button
            type="button"
            onClick={onOpenRoadsideFuel}
            className="rounded-full bg-rose-600 hover:bg-rose-500 px-1.5 py-0.5 text-[8px] font-black text-white cursor-pointer"
          >
            Pomoc
          </button>
        )}
        <span className="text-[9.5px] text-slate-300 hidden sm:inline">
          {Math.round(engineTempC)}°C
        </span>
        <Lightbulb
          className={`w-2.5 h-2.5 shrink-0 ${
            lightsMissingViolation
              ? 'text-rose-400 animate-pulse'
              : headlightsMode === 'low'
                ? 'text-emerald-400'
                : headlightsMode === 'drl'
                  ? 'text-sky-300'
                  : 'text-slate-500'
          }`}
        />
        {(turnSignal === 'left' || hazardActive) && (
          <span className="text-[9px] font-black text-amber-400 animate-pulse leading-none" title="Lewy kierunkowskaz">
            ◀
          </span>
        )}
        {(turnSignal === 'right' || hazardActive) && (
          <span className="text-[9px] font-black text-amber-400 animate-pulse leading-none" title="Prawy kierunkowskaz">
            ▶
          </span>
        )}
        {onClickSpeedLimit && (
          <button
            type="button"
            onClick={onClickSpeedLimit}
            title={`Limit prędkości: ${speedLimitKmh} km/h`}
            className={`inline-flex items-center justify-center w-4 h-4 rounded-full bg-white border-[1.5px] border-[#dc2626] text-[7.5px] font-black text-slate-950 leading-none cursor-pointer shrink-0 ${
              isSpeedingNow ? 'animate-pulse ring-1 ring-rose-500' : ''
            }`}
          >
            {speedLimitKmh}
          </button>
        )}
      </div>
    );
  }

  if (collapsed) {
    return (
      <div className={`pointer-events-auto select-none flex flex-col items-center gap-1 ${className}`}>
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          title="Rozwiń licznik samochodowy"
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-mono font-bold drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] transition-opacity hover:opacity-85 cursor-pointer ${
            isSpeedingNow ? 'text-rose-400' : 'text-white'
          }`}
        >
          <Gauge className="w-3 h-3 text-sky-400 shrink-0" />
          <span className="text-xs font-black tabular-nums">{roundedSpeed} km/h</span>
          <span className="text-slate-400">·</span>
          <span className="text-sky-300">{resolvedGear}</span>
          <span className="text-slate-400">·</span>
          <span className={fuelPct <= 15 ? 'text-rose-400' : 'text-emerald-400'}>
            {Math.round(fuelPct)}%
          </span>
          {!isElectricVeh && (
            <>
              <span className="text-slate-400">·</span>
              <span
                className={
                  isHighBoost ? 'text-orange-400' : turboBoostBar > 0.1 ? 'text-sky-300' : 'text-slate-300'
                }
                title={`Doładowanie turbo: ${turboDisplayText} bar`}
              >
                T {turboDisplayText}b
              </span>
            </>
          )}
          <ChevronDown className="w-3 h-3 text-slate-300 shrink-0" />
        </button>
        {dashWarnings.length > 0 && (
          <DashboardWarningLightsStrip
            warnings={dashWarnings}
            compact
            onClickFuel={onOpenRoadsideFuel}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`pointer-events-auto select-none relative px-1 py-0.5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.92)] ${className}`}
      aria-label="Licznik samochodowy"
    >
      <div className="flex items-center gap-1.5">
        {/* LEFT DIAL: TACHOMETER (RPM) */}
        <ClusterGaugeWithNeedle
          value={effectiveRpm / 1000}
          max={maxRpmK}
          title="RPM"
          unit="x1000"
          displayText={engineRunning ? `${Math.round(effectiveRpm)}` : 'OFF'}
          needleColor="#f97316"
          accentColor={accentHex}
          dangerFromRatio={0.82}
          size={48}
          tickLabels={rpmTicks}
          transparent
        />

        {/* TURBO BOOST DIAL (BAR) */}
        {!isElectricVeh && (
          <div
            title={`Ciśnienie doładowania turbo: ${engineRunning ? `${turboDisplayText} bar` : 'silnik wyłączony'} (maks. +${maxBoostBar.toFixed(1)} bar)`}
            aria-label="Wskaźnik ładowania turbo"
            className="shrink-0"
          >
            <ClusterGaugeWithNeedle
              value={engineRunning ? turboBoostBar : minBoostBar}
              min={minBoostBar}
              max={maxBoostBar}
              title="TURBO"
              unit="bar"
              displayText={turboDisplayText}
              needleColor={turboNeedleColor}
              accentColor={isHighBoost ? '#fb923c' : '#38bdf8'}
              dangerFromRatio={0.78}
              size={36}
              tickLabels={turboTicks}
              transparent
            />
          </div>
        )}

        {/* CENTER DIGITAL INSTRUMENT COMPUTER */}
        <div className="w-[86px] sm:w-[96px] flex flex-col items-center justify-between gap-0.5">
          {/* Brand + Mode + Collapse */}
          <div className="w-full flex items-center justify-between gap-0.5 text-[7.5px] font-mono">
            <span className="font-bold text-slate-200 truncate uppercase">
              {car.config.brand}
            </span>
            <div className="flex items-center gap-0.5 shrink-0">
              {driveSystem.hasDriveModes && activeModeLabel && (
                <span
                  className="font-extrabold uppercase truncate max-w-[42px]"
                  style={{ color: accentHex }}
                >
                  {activeModeLabel}
                </span>
              )}
              {onToggleEngineAudio && (
                <button
                  type="button"
                  onClick={onToggleEngineAudio}
                  title={engineAudioMuted ? 'Włącz dźwięk silnika' : 'Wycisz dźwięk silnika'}
                  aria-label={engineAudioMuted ? 'Włącz dźwięk silnika' : 'Wycisz dźwięk silnika'}
                  className={`rounded p-0.5 cursor-pointer transition-colors ${
                    engineAudioMuted
                      ? 'text-rose-400 hover:text-rose-300'
                      : 'text-emerald-300 hover:text-white'
                  }`}
                >
                  {engineAudioMuted ? (
                    <VolumeX className="w-2.5 h-2.5" />
                  ) : (
                    <Volume2 className="w-2.5 h-2.5" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                title="Zwiń licznik"
                aria-label="Zwiń licznik samochodowy"
                className="rounded p-0.5 text-slate-300 hover:text-white cursor-pointer"
              >
                <ChevronUp className="w-2.5 h-2.5" />
              </button>
            </div>
          </div>

          {/* Primary Digital Speed + Gear + Speed Limit */}
          <div className="w-full flex items-center justify-center gap-1">
            <span
              className={`font-mono text-[10px] font-black ${
                gearbox === 'P'
                  ? 'text-sky-300'
                  : gearbox === 'R'
                    ? 'text-rose-400'
                    : gearbox === 'S'
                      ? 'text-red-400'
                      : 'text-emerald-400'
              }`}
              title={`Bieg: ${resolvedGear}`}
            >
              {resolvedGear}
            </span>

            <div className="text-center leading-none">
              <div
                className={`font-mono text-base sm:text-lg font-black tabular-nums tracking-tight ${
                  isSpeedingNow ? 'text-rose-400' : 'text-white'
                }`}
              >
                {roundedSpeed}
              </div>
              <div className="text-[6.5px] font-mono font-bold uppercase tracking-wider text-slate-200">
                {isReversing ? 'km/h R' : 'km/h'}
              </div>
            </div>

            {onClickSpeedLimit ? (
              <button
                type="button"
                onClick={onClickSpeedLimit}
                title={`Limit prędkości: ${speedLimitKmh} km/h (kliknij aby zmienić)`}
                className={`inline-flex items-center justify-center w-5 h-5 rounded-full bg-white border-2 border-[#dc2626] text-[8px] font-black text-slate-950 leading-none shadow cursor-pointer shrink-0 ${
                  isSpeedingNow ? 'animate-pulse ring-2 ring-rose-500/80' : ''
                }`}
              >
                {speedLimitKmh}
              </button>
            ) : (
              <span
                title={`Limit prędkości: ${speedLimitKmh} km/h`}
                className={`inline-flex items-center justify-center w-5 h-5 rounded-full bg-white border-2 border-[#dc2626] text-[8px] font-black text-slate-950 leading-none shadow shrink-0 ${
                  isSpeedingNow ? 'animate-pulse ring-2 ring-rose-500/80' : ''
                }`}
              >
                {speedLimitKmh}
              </span>
            )}
          </div>

          {/* Bottom Tell-Tales: Fuel, Temp, Lights & Odometer */}
          <div className="w-full flex items-center justify-between gap-1 text-[7.5px] font-mono tabular-nums">
            <span
              className={`inline-flex items-center gap-0.5 font-bold ${
                isFuelEmpty
                  ? 'text-rose-400 animate-pulse'
                  : isFuelReserve
                    ? 'text-amber-300 animate-pulse'
                    : fuelPct <= 35
                      ? 'text-amber-300'
                      : 'text-emerald-400'
              }`}
              title={`Paliwo: ${Math.round(fuelPct)}%`}
            >
              <Fuel className="w-2 h-2 shrink-0" />
              <span>
                {Math.round(fuelPct)}%{isFuelEmpty ? ' BRAK' : isFuelReserve ? ' REZ' : ''}
              </span>
            </span>

            <span
              className={`font-bold ${engineTempC > 106 ? 'text-rose-400' : 'text-slate-200'}`}
              title="Temperatura silnika"
            >
              {Math.round(engineTempC)}°C
            </span>

            <span
              title={
                headlightsMode === 'low'
                  ? 'Światła mijania włączone'
                  : headlightsMode === 'drl'
                    ? 'Światła dzienne DRL'
                    : 'Światła wyłączone!'
              }
              className={`inline-flex items-center ${
                lightsMissingViolation
                  ? 'text-rose-400 animate-pulse'
                  : headlightsMode === 'low'
                    ? 'text-emerald-400'
                    : headlightsMode === 'drl'
                      ? 'text-sky-300'
                      : 'text-slate-400'
              }`}
            >
              <Lightbulb className="w-2 h-2 shrink-0" />
            </span>
            {(turnSignal === 'left' || hazardActive) && (
              <span className="text-[8px] font-black text-amber-400 animate-pulse leading-none" title="Lewy kierunkowskaz">
                ◀
              </span>
            )}
            {(turnSignal === 'right' || hazardActive) && (
              <span className="text-[8px] font-black text-amber-400 animate-pulse leading-none" title="Prawy kierunkowskaz">
                ▶
              </span>
            )}

            <span className="hidden sm:inline text-[7px] text-slate-300 truncate" title="Przebieg całkowity">
              {odoKm.toLocaleString('pl-PL')}km
            </span>
            {carMeetAppeal && (
              <span
                className={`inline-flex items-center gap-0.5 font-bold ${
                  carMeetAppeal.score >= 70
                    ? 'text-amber-300'
                    : carMeetAppeal.score >= 45
                      ? 'text-sky-300'
                      : 'text-slate-400'
                }`}
                title={`Atrakcyjność Zlotowa: ${carMeetAppeal.score}/100 (${carMeetAppeal.levelLabel}) · Relacje +${carMeetAppeal.relationshipBonusPct}% · Popularność +${carMeetAppeal.popularityFollowersBonus} obs.`}
              >
                <Star className="w-2 h-2 shrink-0 fill-current" />
                <span>{carMeetAppeal.score}</span>
              </span>
            )}
          </div>
        </div>

        {/* FUEL NEEDLE DIAL */}
        <ClusterFuelGaugeWithNeedle
          fuelPct={fuelPct}
          size={36}
          transparent
          isElectric={isElectricVeh}
        />

        {/* RIGHT DIAL: SPEEDOMETER (KM/H) */}
        <ClusterGaugeWithNeedle
          value={absSpeed}
          max={speedDialMax}
          title="KM/H"
          unit="km/h"
          displayText={String(roundedSpeed)}
          needleColor={isSpeedingNow ? '#fb7185' : '#ef4444'}
          accentColor={isSpeedingNow ? '#f43f5e' : '#38bdf8'}
          dangerFromRatio={Math.min(0.94, Math.max(0.25, speedLimitKmh / speedDialMax))}
          size={48}
          tickLabels={speedTicks}
          transparent
        />
      </div>

      {dashWarnings.length > 0 && (
        <DashboardWarningLightsStrip
          warnings={dashWarnings}
          onClickFuel={onOpenRoadsideFuel}
          className="mt-1"
        />
      )}

      {onSelectSpeedPreset && (
        <div
          className="mt-1.5 flex justify-center"
          role="group"
          aria-label="Skróty prędkości"
        >
          <div className="grid grid-cols-4 sm:inline-flex sm:items-center gap-1 rounded-lg bg-[#090c11]/92 border border-white/[0.12] p-1 shadow-[inset_0_1px_6px_rgba(0,0,0,0.7),0_6px_18px_rgba(0,0,0,0.5)] backdrop-blur-md max-w-[calc(100vw-16px)]">
            {speedPresets.map((preset) => {
              const isActive = selectedSpeedPresetKmh === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onSelectSpeedPreset(preset)}
                  aria-pressed={isActive}
                  title={`Ustaw prędkość / ogranicznik: ${preset} km/h`}
                  className={`h-7 min-w-[38px] sm:min-w-[34px] px-2 rounded-md border font-mono text-[10.5px] font-bold leading-none tabular-nums transition-all duration-150 active:scale-[0.95] cursor-pointer flex items-center justify-center ${
                    isActive
                      ? 'border-blue-400/80 bg-blue-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_0_10px_rgba(37,99,235,0.5)]'
                      : 'border-white/[0.09] bg-[#161b25] hover:bg-[#1f2634] text-slate-200'
                  }`}
                >
                  {preset}
                </button>
              );
            })}
            {showAutoSpeedPreset && (
              <button
                type="button"
                onClick={() => onSelectSpeedPreset(null)}
                aria-pressed={selectedSpeedPresetKmh === null}
                title="Automatyczna prędkość / bez ogranicznika"
                className={`h-7 min-w-[44px] sm:min-w-[46px] px-2 rounded-md border font-mono text-[10px] font-black uppercase leading-none transition-all duration-150 active:scale-[0.95] cursor-pointer flex items-center justify-center ${
                  selectedSpeedPresetKmh === null
                    ? 'border-amber-300/85 bg-amber-500 text-slate-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_0_10px_rgba(245,158,11,0.45)]'
                    : 'border-amber-400/30 bg-[#1a1e28] hover:bg-[#242a38] text-amber-200'
                }`}
              >
                AUTO
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
