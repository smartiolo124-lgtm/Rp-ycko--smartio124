import React, { useEffect, useRef, useState } from 'react';
import { getAudioChannelGain } from '../game/audioSettings';
import {
  carHasFactoryDriveModes,
  computeSyncedCockpitDimensions,
  getCarAdasCapabilities,
  getCarAmbientLightingCapabilities,
  getUnderDashBackdropCss,
  OwnedCar,
  resolveCustomVehicleSceneryConfig,
} from '../game/cars';
import { CustomVehicleSceneryConfig } from '../game/types';
import {
  AmbientLightingPhase,
  RealisticAmbientLedStrip,
  resolveAmbientForTimeOfDay,
} from './AmbientLedEffects';
import {
  computeVehicleDashboardWarnings,
  DashboardWarningLightsStrip,
} from './DrivingCockpitAndTouchHUD';

export type PolishRoadType = 'city' | 'national' | 'village' | 'highway';
export type DriveStyle = 'eco' | 'normal' | 'sport';

export interface NightVisionTarget {
  id: string;
  label: string;
  distM: number;
  relX: number; // -1 (left) .. +1 (right)
  kind: 'pedestrian' | 'animal' | 'vehicle';
}

export interface DriverCockpitOverlayProps {
  car: OwnedCar;
  speedKmh: number;
  rpm: number;
  maxRpm: number;
  gear: string;
  steerAngleDeg: number;
  driveMode: DriveStyle;
  roadType: PolishRoadType;
  destinationLabel: string;
  distanceKm: number;
  remainingKm: number | null;
  fuelLitersUsed: number;
  braking: boolean;
  gasPressed: boolean;
  speedLimitKmh?: number;
  isNight?: boolean;
  lightingPhase?: AmbientLightingPhase;
  bsmLeft?: boolean;
  bsmRight?: boolean;
  fcwWarning?: boolean;
  evasiveActive?: boolean;
  fotoradarAheadM?: number | null;
  nightVisionTargets?: NightVisionTarget[];
  hasDriveModes?: boolean;
  brandModeLabel?: string;
  ambientHexOverride?: string | null;
  exhaustFlapsOpen?: boolean;
  popsBangsActive?: boolean;
  engineRunning?: boolean;
  wiperMode?: 'off' | 'auto' | 'slow' | 'fast';
  rainIntensity?: number;
  snowIntensity?: number;
  policeBehind?: boolean;
  onToggleEngine?: () => void;
  onOpenInfotainment?: () => void;
  cockpit3DLayout?: boolean;
  cameraViewMode?: 'cockpit' | 'hood' | 'exterior';
  cameraZoom?: number;
  cameraHeightOffset?: number;
  cameraDistOffset?: number;
  cameraPitchDeg?: number;
  fuelPct?: number;
  engineTempC?: number;
  gearbox?: 'P' | 'R' | 'N' | 'D' | 'S';
  onSelectGearbox?: (g: 'P' | 'R' | 'N' | 'D' | 'S') => void;
  headlightsMode?: 'off' | 'drl' | 'low';
  onCycleHeadlights?: () => void;
  customCockpitPhotoUrl?: string | null;
  customSceneryConfig?: CustomVehicleSceneryConfig | null;
  customMirrorLeftUrl?: string | null;
  customMirrorRightUrl?: string | null;
  customMirrorCenterUrl?: string | null;
  customSteeringWheelUrl?: string | null;
  customGaugeUrl?: string | null;
  customNaviUrl?: string | null;
  leftMirrorCanvasRef?: React.RefObject<HTMLCanvasElement | null>;
  centerMirrorCanvasRef?: React.RefObject<HTMLCanvasElement | null>;
  rightMirrorCanvasRef?: React.RefObject<HTMLCanvasElement | null>;
  isMordExam?: boolean;
  onCallRoadsideFuel?: () => void;
  seatbeltFastened?: boolean;
  seatbeltAction?: {
    kind: 'fastening' | 'unfastening';
    startedMs: number;
    durationMs: number;
  } | null;
  seatbeltProgressPct?: number;
  onToggleSeatbelt?: () => void;
  passengerCompanion?: {
    name: string;
    roleLabel?: string;
    shirtHex: string;
    headHex: string;
    avatarUrl?: string;
    excited?: boolean;
  } | null;
  onToggleCompanionMenu?: () => void;
  crashAlert?: {
    title: string;
    subtitle: string;
    immobilized: boolean;
  } | null;
  currentDate?: string;
  onOpenAddInterior?: () => void;
  layoutEditMode?: boolean;
  onOpenLayoutEditor?: () => void;
}

interface BrandCockpitProfile {
  key:
    | 'audi'
    | 'bmw'
    | 'mercedes'
    | 'vw'
    | 'mini'
    | 'porsche'
    | 'ferrari'
    | 'lamborghini'
    | 'maserati'
    | 'alfa'
    | 'ford'
    | 'honda'
    | 'lexus'
    | 'toyota'
    | 'skoda'
    | 'opel'
    | 'renault'
    | 'generic';
  isDigital: boolean;
  isPerformance: boolean;
  isGti: boolean;
  isGolfR: boolean;
  isGClass: boolean;
  isMustang: boolean;
  ambientHex: string;
  accentHex: string;
  clusterLabel: string;
  ventStyle: 'turbine' | 'honeycomb' | 'trapezoid' | 'round_mini' | 'classic_slat';
  flatBottomWheel: boolean;
}

function resolveCockpitProfile(
  car: OwnedCar,
  driveMode: DriveStyle,
  hasDriveModes: boolean
): BrandCockpitProfile {
  const cfg = car?.config;
  const brand = typeof cfg?.brand === 'string' ? cfg.brand : '';
  const modelName = typeof cfg?.modelName === 'string' ? cfg.modelName : '';
  const trimName = typeof cfg?.trimName === 'string' ? cfg.trimName : '';
  const b = brand.toLowerCase();
  const m = modelName.toLowerCase();
  const t = trimName.toLowerCase();
  const isPerformance = (cfg?.trimLevel ?? 1) >= 2;
  const isGti = b.includes('volkswagen') && (m.includes('gti') || t.includes('gti'));
  const isGolfR = b.includes('volkswagen') && (/\br\b/i.test(m) || /\br\b/i.test(t) || cfg?.trimLevel === 3);
  const isGClass = b.includes('mercedes') && (cfg?.bodyType === 'boxy_suv' || m.includes('klasa g') || m.includes('g63'));
  const isMustang = b.includes('ford') && m.includes('mustang');
  const isDigital = (car?.year ?? 2020) >= 2019;

  let key: BrandCockpitProfile['key'] = 'generic';
  if (b.includes('audi')) key = 'audi';
  else if (b.includes('bmw')) key = 'bmw';
  else if (b.includes('mercedes')) key = 'mercedes';
  else if (b.includes('volkswagen') || b.includes('vw')) key = 'vw';
  else if (b.includes('mini')) key = 'mini';
  else if (b.includes('porsche')) key = 'porsche';
  else if (b.includes('ferrari')) key = 'ferrari';
  else if (b.includes('lamborghini')) key = 'lamborghini';
  else if (b.includes('maserati')) key = 'maserati';
  else if (b.includes('alfa')) key = 'alfa';
  else if (b.includes('ford')) key = 'ford';
  else if (b.includes('honda')) key = 'honda';
  else if (b.includes('lexus')) key = 'lexus';
  else if (b.includes('toyota')) key = 'toyota';
  else if (b.includes('skoda') || b.includes('škoda')) key = 'skoda';
  else if (b.includes('opel')) key = 'opel';
  else if (b.includes('renault')) key = 'renault';

  const sportTint = hasDriveModes && driveMode === 'sport';
  let ambientHex = '#38bdf8';
  let accentHex = cfg?.interiorAccentHex || '#e2e8f0';
  let clusterLabel = `${brand} ${modelName}`.trim() || 'Pojazd';
  let ventStyle: BrandCockpitProfile['ventStyle'] = 'classic_slat';

  switch (key) {
    case 'audi':
      ambientHex = sportTint || isPerformance ? '#ef4444' : '#e2e8f0';
      accentHex = isPerformance ? '#ef4444' : '#94a3b8';
      clusterLabel = isDigital ? 'Audi Virtual Cockpit' : 'Audi MMI';
      ventStyle = 'trapezoid';
      break;
    case 'bmw':
      ambientHex = sportTint ? '#ef4444' : isDigital ? '#38bdf8' : '#f97316';
      accentHex = isPerformance ? '#3b82f6' : '#f97316';
      clusterLabel = isDigital ? 'BMW Live Cockpit' : 'BMW iDrive';
      ventStyle = 'trapezoid';
      break;
    case 'mercedes':
      ambientHex = sportTint ? '#f43f5e' : '#a855f7';
      accentHex = sportTint ? '#fb7185' : '#38bdf8';
      clusterLabel = isDigital ? 'MBUX Cockpit' : 'Mercedes COMAND';
      ventStyle = 'turbine';
      break;
    case 'vw':
      ambientHex = isGti ? '#ef4444' : isGolfR ? '#2563eb' : sportTint ? '#ef4444' : '#38bdf8';
      accentHex = isGti ? '#ef4444' : isGolfR ? '#3b82f6' : '#94a3b8';
      clusterLabel = isDigital ? 'VW Digital Cockpit Pro' : 'VW Composition';
      ventStyle = isGti || isGolfR ? 'honeycomb' : 'classic_slat';
      break;
    case 'mini':
      ambientHex = sportTint || isPerformance ? '#ef4444' : '#f59e0b';
      accentHex = isPerformance ? '#ef4444' : '#fbbf24';
      clusterLabel = isDigital ? 'MINI OLED Experience' : 'MINI Visual Boost';
      ventStyle = 'round_mini';
      break;
    case 'porsche':
      ambientHex = sportTint ? '#eab308' : '#e2e8f0';
      accentHex = isPerformance ? '#eab308' : '#ef4444';
      clusterLabel = 'Porsche PCM';
      ventStyle = 'trapezoid';
      break;
    case 'ferrari':
      ambientHex = '#ef4444';
      accentHex = '#facc15';
      clusterLabel = 'Ferrari Manettino Telemetry';
      ventStyle = 'turbine';
      break;
    case 'lamborghini':
      ambientHex = sportTint ? '#f97316' : '#eab308';
      accentHex = '#eab308';
      clusterLabel = 'Lamborghini ANIMA HMI';
      ventStyle = 'honeycomb';
      break;
    case 'maserati':
      ambientHex = sportTint ? '#ef4444' : '#38bdf8';
      accentHex = '#38bdf8';
      clusterLabel = 'Maserati MIA';
      ventStyle = 'trapezoid';
      break;
    case 'alfa':
      ambientHex = '#ef4444';
      accentHex = '#dc2626';
      clusterLabel = 'Alfa Connect DNA';
      ventStyle = 'turbine';
      break;
    case 'ford':
      ambientHex = isMustang ? '#38bdf8' : '#60a5fa';
      accentHex = isMustang ? '#38bdf8' : '#3b82f6';
      clusterLabel = isMustang ? 'Mustang Track Apps' : 'Ford SYNC';
      ventStyle = isMustang ? 'turbine' : 'classic_slat';
      break;
    case 'honda':
      ambientHex = isPerformance ? '#ef4444' : '#e2e8f0';
      accentHex = isPerformance ? '#ef4444' : '#94a3b8';
      clusterLabel = 'Honda Connect';
      ventStyle = 'honeycomb';
      break;
    case 'lexus':
      ambientHex = '#f59e0b';
      accentHex = '#d97706';
      clusterLabel = 'Lexus Tazuna';
      ventStyle = 'trapezoid';
      break;
    case 'toyota':
      ambientHex = sportTint || isPerformance ? '#ef4444' : '#38bdf8';
      accentHex = isPerformance ? '#ef4444' : '#38bdf8';
      clusterLabel = isPerformance ? 'Toyota GR Track Meter' : 'Toyota Smart Connect';
      ventStyle = 'trapezoid';
      break;
    case 'skoda':
      ambientHex = '#22c55e';
      accentHex = '#22c55e';
      clusterLabel = isDigital ? 'Škoda Virtual Cockpit' : 'Škoda Bolero';
      ventStyle = 'classic_slat';
      break;
    case 'opel':
      ambientHex = '#facc15';
      accentHex = '#eab308';
      clusterLabel = isDigital ? 'Opel Pure Panel' : 'Opel IntelliLink';
      ventStyle = 'classic_slat';
      break;
    case 'renault':
      ambientHex = sportTint ? '#ef4444' : '#facc15';
      accentHex = '#facc15';
      clusterLabel = isDigital ? 'Renault OpenR Link' : 'Renault R-Link';
      ventStyle = 'trapezoid';
      break;
    default:
      ambientHex = sportTint ? '#ef4444' : '#38bdf8';
      accentHex = '#38bdf8';
      clusterLabel = 'System Multimedialny';
      ventStyle = 'classic_slat';
      break;
  }

  return {
    key,
    isDigital,
    isPerformance,
    isGti,
    isGolfR,
    isGClass,
    isMustang,
    ambientHex,
    accentHex,
    clusterLabel,
    ventStyle,
    flatBottomWheel:
      isPerformance ||
      key === 'audi' ||
      key === 'porsche' ||
      key === 'ferrari' ||
      key === 'lamborghini' ||
      key === 'maserati' ||
      (key === 'vw' && (isGti || isGolfR)),
  };
}

const BrandSteeringEmblem: React.FC<{ brandKey: BrandCockpitProfile['key']; isMustang: boolean }> = ({
  brandKey,
  isMustang,
}) => {
  switch (brandKey) {
    case 'audi':
      return (
        <svg viewBox="0 0 80 28" className="w-12 h-5">
          <g fill="none" stroke="#e2e8f0" strokeWidth="2.8">
            <circle cx="17" cy="14" r="9.5" />
            <circle cx="32" cy="14" r="9.5" />
            <circle cx="47" cy="14" r="9.5" />
            <circle cx="62" cy="14" r="9.5" />
          </g>
        </svg>
      );
    case 'bmw':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8">
          <circle cx="20" cy="20" r="18" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2.2" />
          <circle cx="20" cy="20" r="12" fill="#ffffff" />
          <path d="M20,20 L20,8 A12,12 0 0,1 32,20 Z" fill="#1d4ed8" />
          <path d="M20,20 L20,32 A12,12 0 0,1 8,20 Z" fill="#1d4ed8" />
        </svg>
      );
    case 'mercedes':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8">
          <circle cx="20" cy="20" r="17" fill="none" stroke="#e2e8f0" strokeWidth="2.2" />
          <path d="M20,4 L22.5,18.5 L35,28 L20,22 L5,28 L17.5,18.5 Z" fill="#e2e8f0" />
        </svg>
      );
    case 'vw':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8">
          <circle cx="20" cy="20" r="17" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2.4" />
          <path
            d="M11,9 L17.5,24 L20,18 L22.5,24 L29,9 M9,14 L17.5,32 L20,25 L22.5,32 L31,14"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'mini':
      return (
        <svg viewBox="0 0 84 26" className="w-14 h-5">
          <path d="M4,10 L26,10 M7,14 L26,14 M11,18 L26,18" stroke="#e2e8f0" strokeWidth="2" />
          <path d="M80,10 L58,10 M77,14 L58,14 M73,18 L58,18" stroke="#e2e8f0" strokeWidth="2" />
          <circle cx="42" cy="13" r="10.5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2" />
          <text x="42" y="16" textAnchor="middle" fill="#f8fafc" fontSize="6.5" fontWeight="700" fontFamily="sans-serif">
            MINI
          </text>
        </svg>
      );
    case 'porsche':
      return (
        <svg viewBox="0 0 36 42" className="w-7 h-8">
          <path
            d="M4,4 L32,4 L32,22 C32,32 18,39 18,39 C18,39 4,32 4,22 Z"
            fill="#ca8a04"
            stroke="#fef08a"
            strokeWidth="2"
          />
          <rect x="7" y="8" width="11" height="11" fill="#111827" />
          <rect x="18" y="8" width="11" height="11" fill="#dc2626" />
          <rect x="7" y="19" width="11" height="11" fill="#dc2626" />
          <rect x="18" y="19" width="11" height="11" fill="#111827" />
        </svg>
      );
    case 'alfa':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8">
          <circle cx="20" cy="20" r="17" fill="#1e3a8a" stroke="#eab308" strokeWidth="2.2" />
          <path d="M20,6 A14,14 0 0,0 20,34 Z" fill="#f8fafc" />
          <path d="M13,12 L13,28 M8,20 L18,20" stroke="#dc2626" strokeWidth="3" />
          <path d="M24,11 C30,15 22,22 28,28" fill="none" stroke="#22c55e" strokeWidth="3" />
        </svg>
      );
    case 'ford':
      return isMustang ? (
        <span className="text-[9px] font-display font-bold tracking-[0.18em] text-slate-100 uppercase">
          MUSTANG
        </span>
      ) : (
        <div className="rounded-full bg-blue-900 border border-slate-300 px-2.5 py-0.5 text-[9px] font-serif italic font-bold text-white">
          Ford
        </div>
      );
    case 'skoda':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8">
          <circle cx="20" cy="20" r="16" fill="#0f172a" stroke="#22c55e" strokeWidth="2.2" />
          <path d="M10,23 L29,14 L22,25 L10,23 Z" fill="#4ade80" />
        </svg>
      );
    case 'honda':
      return (
        <span className="font-display text-sm font-black text-slate-100 border border-slate-300 rounded px-1.5 py-0.5 leading-none">
          H
        </span>
      );
    case 'lexus':
      return (
        <div className="rounded-full border border-slate-300 px-2 py-0.5 text-xs font-display font-bold italic text-slate-100">
          L
        </div>
      );
    case 'opel':
      return (
        <svg viewBox="0 0 44 26" className="w-10 h-6">
          <circle cx="22" cy="13" r="9.5" fill="none" stroke="#e2e8f0" strokeWidth="2.2" />
          <path d="M5,15 L23,11 L21,15 L39,11" fill="none" stroke="#facc15" strokeWidth="2.4" />
        </svg>
      );
    case 'renault':
      return (
        <svg viewBox="0 0 36 42" className="w-7 h-8">
          <polygon
            points="18,3 31,21 18,39 5,21"
            fill="none"
            stroke="#facc15"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon
            points="18,11 25,21 18,31 11,21"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'ferrari':
      return (
        <div className="w-7 h-9 rounded-sm bg-yellow-400 border border-slate-900 flex flex-col items-center justify-center shadow">
          <span className="text-[11px] leading-none">🐎</span>
          <span className="text-[5px] font-black text-slate-950 tracking-tighter">SF</span>
        </div>
      );
    case 'lamborghini':
      return (
        <div className="w-7 h-8 rounded-b-xl rounded-t-xs bg-slate-950 border-2 border-yellow-500 flex flex-col items-center justify-center shadow">
          <span className="text-[10px] leading-none">🐂</span>
        </div>
      );
    case 'maserati':
      return (
        <div className="w-7 h-8 rounded-full bg-blue-950 border border-slate-300 flex items-center justify-center">
          <span className="text-xs font-serif font-black text-slate-100">Ψ</span>
        </div>
      );
    case 'toyota':
      return (
        <svg viewBox="0 0 44 30" className="w-9 h-6">
          <ellipse cx="22" cy="15" rx="18" ry="11" fill="none" stroke="#e2e8f0" strokeWidth="2.2" />
          <ellipse cx="22" cy="15" rx="5.5" ry="10.5" fill="none" stroke="#e2e8f0" strokeWidth="2" />
          <ellipse cx="22" cy="10.5" rx="12" ry="5.5" fill="none" stroke="#e2e8f0" strokeWidth="2" />
        </svg>
      );
    default:
      return (
        <span className="text-[10px] font-display font-bold tracking-wider text-slate-100 uppercase">
          {brandKey.slice(0, 4)}
        </span>
      );
  }
};

const AnalogDial: React.FC<{
  value: number;
  max: number;
  label: string;
  unit: string;
  needleHex: string;
  size?: number;
  redlineFrom?: number;
  dialBg?: string;
}> = ({ value, max, label, unit, needleHex, size = 78, redlineFrom = 0.82, dialBg = '#090d16' }) => {
  const ratio = Math.max(0, Math.min(1, value / max));
  const angle = -132 + ratio * 264;
  return (
    <div
      className="relative rounded-full border-2 border-slate-600/80 flex flex-col items-center justify-center shrink-0"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 50% 42%, #1e293b 0%, ${dialBg} 75%)`,
      }}
    >
      {/* Ticks */}
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full">
        {Array.from({ length: 13 }).map((_, idx) => {
          const frac = idx / 12;
          const deg = -132 + frac * 264;
          const isRed = frac >= redlineFrom;
          return (
            <line
              key={idx}
              x1="50"
              y1="9"
              x2="50"
              y2={idx % 2 === 0 ? '18' : '14'}
              stroke={isRed ? '#ef4444' : '#cbd5e1'}
              strokeWidth={idx % 2 === 0 ? '2.4' : '1.4'}
              transform={`rotate(${deg} 50 50)`}
            />
          );
        })}
        {/* Needle */}
        <g transform={`rotate(${angle} 50 50)`}>
          <line x1="50" y1="53" x2="50" y2="16" stroke={needleHex} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="50" cy="50" r="5" fill="#cbd5e1" />
        </g>
      </svg>
      <div className="relative z-10 mt-6 text-center leading-none">
        <p className="font-mono text-[11px] font-bold text-slate-100 tabular-nums">{Math.round(value)}</p>
        <p className="text-[7px] uppercase tracking-wider text-slate-400">{unit}</p>
      </div>
      <span className="absolute bottom-1 text-[7px] font-medium text-slate-400">{label}</span>
    </div>
  );
};

const FuelNeedleDial: React.FC<{
  fuelPct: number;
  size?: number;
  isElectric?: boolean;
  compact?: boolean;
}> = ({ fuelPct, size = 38, isElectric = false, compact = false }) => {
  const clamped = Math.max(0, Math.min(100, fuelPct));
  const ratio = clamped / 100;
  // Sweep from -120deg (E) to +120deg (F)
  const angleDeg = -120 + ratio * 240;
  const isEmpty = clamped <= 0.5;
  const isReserve = clamped <= 15;
  const needleColor = isEmpty ? '#fb7185' : isReserve ? '#f59e0b' : '#ef4444';

  // Red reserve arc from -120deg to -84deg (15% of 240deg = 36deg)
  const polar = (deg: number, r: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return {
      x: 50 + Math.cos(rad) * r,
      y: 50 + Math.sin(rad) * r,
    };
  };
  const rArc = 38;
  const resStart = polar(-120, rArc);
  const resEnd = polar(-84, rArc);
  const normalEnd = polar(120, rArc);

  return (
    <div
      className={`relative rounded-full border flex flex-col items-center justify-center shrink-0 ${
        isEmpty
          ? 'border-rose-500/90 bg-[#19080c] shadow-[0_0_10px_rgba(244,63,94,0.45)]'
          : isReserve
            ? 'border-amber-400/85 bg-[#161006] shadow-[0_0_8px_rgba(245,158,11,0.35)]'
            : 'border-slate-600/85 bg-[#080c14]'
      }`}
      style={{ width: size, height: size }}
      title={`${isElectric ? 'Bateria' : 'Paliwo'}: ${Math.round(clamped)}%${isReserve ? ' (REZERWA!)' : ''}`}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none">
        {/* Normal fuel arc (15% -> 100%) */}
        <path
          d={`M ${resEnd.x.toFixed(1)} ${resEnd.y.toFixed(1)} A ${rArc} ${rArc} 0 1 1 ${normalEnd.x.toFixed(1)} ${normalEnd.y.toFixed(1)}`}
          fill="none"
          stroke="rgba(148, 163, 184, 0.32)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Red reserve zone arc (0% -> 15%) */}
        <path
          d={`M ${resStart.x.toFixed(1)} ${resStart.y.toFixed(1)} A ${rArc} ${rArc} 0 0 1 ${resEnd.x.toFixed(1)} ${resEnd.y.toFixed(1)}`}
          fill="none"
          stroke="#ef4444"
          strokeWidth="7"
          strokeLinecap="round"
        />
        {/* 5 major scale ticks: E, 1/4, 1/2, 3/4, F */}
        {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
          const deg = -120 + frac * 240;
          return (
            <line
              key={idx}
              x1="50"
              y1="9"
              x2="50"
              y2={idx % 2 === 0 ? '20' : '16'}
              stroke={frac === 0 ? '#ef4444' : '#e2e8f0'}
              strokeWidth={idx % 2 === 0 ? '3.4' : '2.2'}
              transform={`rotate(${deg} 50 50)`}
            />
          );
        })}
        {/* E and F labels */}
        <text
          x="23"
          y="74"
          textAnchor="middle"
          fill={isReserve ? '#fb7185' : '#f87171'}
          fontSize="14"
          fontWeight="900"
          fontFamily="monospace"
        >
          E
        </text>
        <text
          x="77"
          y="74"
          textAnchor="middle"
          fill="#e2e8f0"
          fontSize="14"
          fontWeight="900"
          fontFamily="monospace"
        >
          F
        </text>
        {/* Physical Moving Fuel Needle */}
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
            y2="16"
            stroke={needleColor}
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          <circle cx="50" cy="50" r="6.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="2.2" />
        </g>
      </svg>
      {/* Reserve warning indicator LED + label at bottom center */}
      <div className="relative z-10 mt-auto mb-[2px] flex items-center gap-[2px]">
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            isEmpty
              ? 'bg-rose-500 animate-ping'
              : isReserve
                ? 'bg-amber-400 animate-pulse'
                : 'bg-slate-600/60'
          }`}
        />
        {!compact && (
          <span
            className={`font-mono text-[6px] font-black leading-none ${
              isEmpty ? 'text-rose-300' : isReserve ? 'text-amber-300' : 'text-slate-400'
            }`}
          >
            {isElectric ? '⚡' : '⛽'}
          </span>
        )}
      </div>
    </div>
  );
};

export const DriverCockpitOverlay: React.FC<DriverCockpitOverlayProps> = ({
  car,
  speedKmh,
  rpm,
  maxRpm,
  gear,
  steerAngleDeg,
  driveMode,
  roadType,
  destinationLabel,
  distanceKm,
  remainingKm,
  fuelLitersUsed,
  braking,
  gasPressed,
  speedLimitKmh,
  isNight = false,
  lightingPhase,
  bsmLeft = false,
  bsmRight = false,
  fcwWarning = false,
  evasiveActive = false,
  fotoradarAheadM = null,
  nightVisionTargets = [],
  hasDriveModes,
  brandModeLabel,
  ambientHexOverride = null,
  exhaustFlapsOpen = false,
  popsBangsActive = false,
  engineRunning = true,
  wiperMode = 'auto',
  rainIntensity = 0,
  snowIntensity = 0,
  policeBehind = false,
  onToggleEngine,
  onOpenInfotainment,
  cockpit3DLayout = false,
  cameraViewMode = 'cockpit',
  cameraZoom = 1.0,
  cameraHeightOffset = 0,
  cameraDistOffset = 0,
  cameraPitchDeg = 0,
  fuelPct = 100,
  engineTempC = 90,
  gearbox,
  onSelectGearbox,
  headlightsMode = 'off',
  onCycleHeadlights,
  customCockpitPhotoUrl = null,
  customSceneryConfig = null,
  customMirrorLeftUrl = null,
  customMirrorRightUrl = null,
  customMirrorCenterUrl = null,
  customSteeringWheelUrl = null,
  customGaugeUrl = null,
  customNaviUrl = null,
  leftMirrorCanvasRef,
  centerMirrorCanvasRef,
  rightMirrorCanvasRef,
  isMordExam = false,
  onCallRoadsideFuel,
  seatbeltFastened = false,
  seatbeltAction = null,
  seatbeltProgressPct = 0,
  onToggleSeatbelt,
  passengerCompanion = null,
  onToggleCompanionMenu,
  crashAlert = null,
  currentDate,
  onOpenAddInterior,
  layoutEditMode = false,
  onOpenLayoutEditor,
}) => {
  const overlayContainerRef = useRef<HTMLDivElement | null>(null);
  const [overlayHeightPx, setOverlayHeightPx] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerHeight : 720
  );
  const resolvedHasDriveModes = hasDriveModes ?? carHasFactoryDriveModes(car);
  const ambientCaps = getCarAmbientLightingCapabilities(car);
  const resolvedScenery = resolveCustomVehicleSceneryConfig(customSceneryConfig ?? undefined, car);
  const activeAmbientConfig = ambientCaps.hasAmbientLighting ? resolvedScenery.ambientLed : null;
  const resolvedLightingPhase: AmbientLightingPhase =
    lightingPhase ?? (isNight ? 'night' : 'day');
  const effectiveAmbientTime = activeAmbientConfig
    ? resolveAmbientForTimeOfDay(activeAmbientConfig, resolvedLightingPhase)
    : null;
  const effectiveAmbientHex =
    (activeAmbientConfig?.enabled ? activeAmbientConfig.colorHex : null) ||
    ambientHexOverride ||
    null;
  const baseProfile = resolveCockpitProfile(car, driveMode, resolvedHasDriveModes);
  const profile = effectiveAmbientHex ? { ...baseProfile, ambientHex: effectiveAmbientHex } : baseProfile;
  const adas = getCarAdasCapabilities(car);
  const rpmRatio = Math.max(0, Math.min(1, rpm / maxRpm));
  const totalOdo = Math.round(car.mileageKm + distanceKm);
  const clampedSteer = Math.max(-54, Math.min(54, steerAngleDeg));
  const roadLabel =
    roadType === 'city'
      ? 'Miasto PL'
      : roadType === 'national'
      ? 'Droga krajowa DK'
      : roadType === 'village'
      ? 'Trasa lokalna / Wieś'
      : 'Droga ekspresowa S / A';

  const defaultLimit =
    roadType === 'city' || roadType === 'village'
      ? 50
      : roadType === 'national'
      ? 90
      : 120;
  const activeLimit = speedLimitKmh ?? defaultLimit;
  const isOverSpeedLimit = adas.hasIsaTsr && Math.abs(speedKmh) > activeLimit + 2;

  // Acoustic ISA warning chime (throttled every 3.5s when exceeding Polish speed limit)
  const lastIsaBeepRef = useRef<number>(0);
  useEffect(() => {
    const el = overlayContainerRef.current;
    const measure = () => {
      const h = el?.getBoundingClientRect().height;
      if (h && h > 80) {
        setOverlayHeightPx(h);
      } else if (typeof window !== 'undefined' && window.innerHeight > 80) {
        setOverlayHeightPx(window.innerHeight);
      }
    };
    measure();
    window.addEventListener('resize', measure);
    let obs: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      obs = new ResizeObserver(measure);
      obs.observe(el);
    }
    return () => {
      window.removeEventListener('resize', measure);
      obs?.disconnect();
    };
  }, [customCockpitPhotoUrl, cameraViewMode]);

  useEffect(() => {
    if (!isOverSpeedLimit) return;
    const now = performance.now();
    if (now - lastIsaBeepRef.current < 3400) return;
    lastIsaBeepRef.current = now;
    const sfxGain = getAudioChannelGain('sfx');
    if (sfxGain <= 0) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(1120, ctx.currentTime + 0.09);
      gain.gain.setValueAtTime(Math.max(0.0005, 0.045 * sfxGain), ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.23);
      setTimeout(() => {
        ctx.close().catch(() => {});
      }, 350);
    } catch {
      // Ignore WebAudio restrictions if user hasn't interacted yet
    }
  }, [isOverSpeedLimit, Math.floor(Math.abs(speedKmh) / 4)]);

  const interiorLeather = car.config.interiorHex || '#1e293b';
  const underDashBackdropCss = getUnderDashBackdropCss(car.config.underDashBackdropId, {
    isNight: resolvedLightingPhase !== 'day',
  });
  const modeDisplayLabel = resolvedHasDriveModes
    ? brandModeLabel || (driveMode === 'eco' ? 'EKO' : driveMode === 'sport' ? 'SPORT' : 'NORMAL')
    : null;

  const isWiperActive =
    wiperMode === 'slow' ||
    wiperMode === 'fast' ||
    (wiperMode === 'auto' && (rainIntensity > 0.04 || snowIntensity > 0.04));
  const [wiperSweepPhase, setWiperSweepPhase] = React.useState(0);
  useEffect(() => {
    if (!isWiperActive) {
      setWiperSweepPhase(0);
      return;
    }
    let rafId = 0;
    const started = performance.now();
    const speedHz = wiperMode === 'fast' || rainIntensity > 0.65 ? 1.15 : 0.68;
    const tick = (now: number) => {
      const elapsedSec = (now - started) / 1000;
      const wave = 0.5 - 0.5 * Math.cos(elapsedSec * Math.PI * 2 * speedHz);
      setWiperSweepPhase(wave);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isWiperActive, wiperMode, rainIntensity > 0.65]);

  const wiperArmDeg = wiperSweepPhase * 76;
  const hasGlassMoisture = rainIntensity > 0.04 || snowIntensity > 0.04;
  const glassDropOpacity = hasGlassMoisture
    ? Math.max(0.12, Math.min(0.65, Math.max(rainIntensity, snowIntensity * 0.7) * (isWiperActive ? 0.36 : 0.75))) *
      (cockpit3DLayout ? 0.65 : 1)
    : 0;

  const clampedFuelPct = Math.max(0, Math.min(100, fuelPct));
  const isFuelEmpty = clampedFuelPct <= 0.5;
  const isFuelReserve = clampedFuelPct <= 15;
  const isElectricVeh = Boolean(car.motoSpec?.isElectric);
  const dashWarnings = computeVehicleDashboardWarnings({
    car,
    fuelPct: clampedFuelPct,
    techPct: car.techPct,
    engineTempC,
    currentDate,
  });

  const renderTopDigitalCluster = (showAlerts: boolean) => {
    if (!cockpit3DLayout) return null;
    const absSpd = Math.round(Math.abs(speedKmh));
    const tc = resolvedScenery.topCluster ?? { xPct: 50, yPct: 10, scalePct: 100 };
    const isDefaultTopCluster =
      Math.abs((tc.xPct ?? 50) - 50) < 0.5 &&
      Math.abs((tc.yPct ?? 10) - 10) < 0.5 &&
      Math.abs((tc.scalePct ?? 100) - 100) < 0.5;
    return (
      <div
        className={`pointer-events-none absolute z-26 flex flex-col items-center gap-1 max-w-[94vw] transition-all duration-150 ${
          isDefaultTopCluster ? 'left-1/2 -translate-x-1/2 top-[54px] sm:top-[62px]' : ''
        }`}
        style={
          isDefaultTopCluster
            ? undefined
            : {
                left: `${Math.max(10, Math.min(90, tc.xPct))}%`,
                top: `${Math.max(4, Math.min(82, tc.yPct))}%`,
                transform: `translate(-50%, -50%) scale(${Math.max(0.7, Math.min(1.35, (tc.scalePct || 100) / 100))})`,
                transformOrigin: 'center center',
              }
        }
      >
        <div
          className={`pointer-events-auto flex items-center gap-2 sm:gap-3 rounded-2xl border px-2.5 sm:px-3.5 py-1 backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.68)] ${
            isFuelEmpty
              ? 'border-rose-500/80 bg-[#14070b]/88'
              : isFuelReserve
                ? 'border-amber-400/70 bg-[#0b1019]/88'
                : 'border-white/15 bg-[#080d16]/80'
          }`}
          aria-label="Cyfrowy licznik w kokpicie"
        >
          {/* Digital Speed */}
          <div className="flex items-baseline gap-1 shrink-0">
            <span
              className={`font-mono text-lg sm:text-2xl font-black leading-none tabular-nums ${
                isOverSpeedLimit ? 'text-rose-400' : 'text-white'
              }`}
            >
              {absSpd}
            </span>
            <span className="text-[8.5px] font-mono font-bold text-slate-300 uppercase">
              km/h{speedKmh < -0.5 ? ' R' : ''}
            </span>
          </div>

          {passengerCompanion && (
            <>
              <div className="h-5 w-px bg-white/15 shrink-0" />
              <button
                type="button"
                onClick={onToggleCompanionMenu}
                className={`pointer-events-auto flex items-center gap-1 rounded-lg border px-1.5 py-0.5 text-[9px] font-bold shrink-0 cursor-pointer transition-colors ${
                  passengerCompanion.excited
                    ? 'border-rose-400/80 bg-rose-950/90 hover:bg-rose-900 text-rose-100'
                    : 'border-pink-400/60 bg-pink-950/80 hover:bg-pink-900 text-pink-100'
                }`}
                title={`${passengerCompanion.roleLabel ?? 'Partnerka'}: ${passengerCompanion.name} — kliknij, aby otworzyć opcje`}
              >
                <span>{passengerCompanion.excited ? '🔥' : '❤️'}</span>
                <span className="truncate max-w-[115px]">W pojeździe: {passengerCompanion.name}</span>
              </button>
            </>
          )}

          <div className="h-5 w-px bg-white/15 shrink-0" />

          {/* Gear & Digital RPM */}
          <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums">
            <span
              className="px-1.5 py-0.5 rounded bg-white/10 text-[10.5px] font-black leading-none"
              style={{ color: profile.accentHex }}
            >
              {gear}
            </span>
            <div className="hidden xs:flex flex-col leading-none">
              <span className="text-[6.5px] text-slate-400 uppercase">RPM</span>
              <span className="text-[9.5px] font-bold text-slate-200">
                {engineRunning ? Math.round(rpm) : 'OFF'}
              </span>
            </div>
            {!engineRunning && (
              <span className="px-1.5 py-0.5 rounded bg-rose-600/85 text-[8px] font-black text-white uppercase tracking-wide">
                SILNIK OFF
              </span>
            )}
          </div>

          <div className="h-5 w-px bg-white/15 shrink-0" />

          {/* Fuel Needle Gauge + Digital % + Reserve Indicator */}
          <div className="flex items-center gap-1.5 shrink-0">
            <FuelNeedleDial
              fuelPct={clampedFuelPct}
              size={34}
              isElectric={isElectricVeh}
              compact
            />
            <div className="flex flex-col leading-tight font-mono tabular-nums">
              <span
                className={`text-[10px] font-black ${
                  isFuelEmpty
                    ? 'text-rose-400 animate-pulse'
                    : isFuelReserve
                      ? 'text-amber-300 animate-pulse'
                      : 'text-emerald-300'
                }`}
              >
                {isElectricVeh ? '⚡' : '⛽'} {Math.round(clampedFuelPct)}%
              </span>
              {isFuelEmpty ? (
                <span className="text-[7.5px] font-black text-rose-400 uppercase tracking-wider animate-pulse">
                  BRAK PALIWA
                </span>
              ) : isFuelReserve ? (
                <span className="text-[7.5px] font-black text-amber-300 uppercase tracking-wider animate-pulse">
                  REZERWA
                </span>
              ) : (
                <span className="text-[7px] text-slate-400">
                  {Math.round(engineTempC)}°C
                </span>
              )}
            </div>
            {isFuelReserve && !isMordExam && onCallRoadsideFuel && (
              <button
                type="button"
                onClick={onCallRoadsideFuel}
                title="Wezwij pomoc drogową z paliwem za dodatkową opłatą"
                className={`ml-0.5 rounded-lg border px-1.5 py-1 text-[8.5px] font-black cursor-pointer whitespace-nowrap transition-transform active:scale-95 ${
                  isFuelEmpty
                    ? 'border-rose-300 bg-rose-600 hover:bg-rose-500 text-white animate-pulse'
                    : 'border-amber-300/80 bg-amber-500 hover:bg-amber-400 text-slate-950'
                }`}
              >
                🚚 Pomoc
              </button>
            )}
          </div>
        </div>

        {dashWarnings.length > 0 && (
          <DashboardWarningLightsStrip
            warnings={dashWarnings}
            compact
            onClickFuel={onCallRoadsideFuel}
          />
        )}

        {showAlerts &&
          (fcwWarning || evasiveActive || popsBangsActive || (adas.hasIsaTsr && isOverSpeedLimit)) && (
            <div className="flex items-center justify-center gap-1.5 px-2 py-0.5 rounded-full border border-white/10 bg-slate-950/78 backdrop-blur-xs shadow-md">
              {adas.hasIsaTsr && isOverSpeedLimit && (
                <div className="flex items-center gap-1">
                  <span className="w-4 h-4 rounded-full bg-white border border-red-600 flex items-center justify-center shrink-0 ring-1 ring-red-500">
                    <span className="font-mono text-[7px] font-black text-slate-950 leading-none">
                      {activeLimit}
                    </span>
                  </span>
                  <span className="text-[8.5px] font-mono font-bold text-red-400 whitespace-nowrap">
                    +{Math.round(Math.abs(speedKmh) - activeLimit)} km/h
                  </span>
                </div>
              )}
              {popsBangsActive && (
                <span className="text-[8px] font-mono font-bold text-amber-300">💥 Pops</span>
              )}
              {(fcwWarning || evasiveActive) && (
                <span className="text-[8.5px] font-mono font-black text-white bg-red-600 rounded px-1.5 py-0.5 animate-pulse">
                  {evasiveActive ? '⚠️ Omijanie' : '⚠️ Hamowanie'}
                </span>
              )}
            </div>
          )}
      </div>
    );
  };

  // Responsive clamped camera geometry so zooming/moving never clips or stretches cockpit elements
  const zoomClamped = Math.max(0.75, Math.min(1.45, cameraZoom));
  const hOff = Math.max(-3.0, Math.min(4.5, cameraHeightOffset));
  const dOff = Math.max(-5.0, Math.min(6.0, cameraDistOffset));
  const pDeg = Math.max(-8.0, Math.min(10.0, cameraPitchDeg));

  const bodyType: string = car.config.bodyType || 'sedan';
  const isSuvOrTruck =
    bodyType === 'suv' ||
    bodyType === 'boxy_suv' ||
    bodyType === 'van' ||
    Boolean(car.config.isDeliveryVan) ||
    Boolean(car.isTruckCatC);
  const isLongHood =
    bodyType === 'sports' || bodyType === 'supercar' || bodyType === 'coupe' || profile.isMustang;

  // In ZEWNĘTRZNY mode, render ONLY minimal windshield safety badges (player 3D vehicle is drawn on canvas)
  if (cameraViewMode === 'exterior') {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 select-none overflow-hidden">
        {(fcwWarning || evasiveActive || popsBangsActive) && (
          <div className="absolute left-1/2 -translate-x-1/2 top-14 z-25 flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-full border border-white/15 bg-slate-950/80 backdrop-blur-xs shadow-md">
            {popsBangsActive && (
              <span className="text-[9px] font-mono font-bold text-amber-300">💥 Pops</span>
            )}
            {(fcwWarning || evasiveActive) && (
              <span className="text-[9px] font-mono font-black text-white bg-red-600 rounded px-1.5 py-0.5 animate-pulse">
                {evasiveActive ? '⚠️ Omijanie' : '⚠️ Hamowanie'}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  // Dashboard vertical shift + proportional 1:1 scale (never squashes or stretches gauges/wheel)
  const dashBaseHeightPx = cockpit3DLayout ? 194 : 168;
  const dashScale = Math.max(0.84, Math.min(1.16, 1.0 - dOff * 0.024 + (zoomClamped - 1) * 0.22));
  const dashShiftY = Math.round(
    Math.max(-14, Math.min(48, 4 - pDeg * 2.1 + hOff * 3.1 + dOff * 1.5))
  );
  // Exact rendered top Y (from bottom) of the scaled & shifted dashboard so hood & cowl stay flush
  const scaledDashTopFromBottomPx = Math.max(
    102,
    Math.round(dashBaseHeightPx * dashScale - dashShiftY)
  );
  const cowlAnchorBottomPx = scaledDashTopFromBottomPx - 5;

  // Realistic painted front hood visibility above dashboard cowl (in px)
  const baseHoodVisiblePx = isSuvOrTruck ? 34 : isLongHood ? 42 : 29;
  const hoodHeightPx = Math.round(
    Math.max(
      16,
      Math.min(
        84,
        (baseHoodVisiblePx + hOff * 6.4 + pDeg * 2.4 - dOff * 1.9) *
          (0.9 + (zoomClamped - 1) * 0.34)
      )
    )
  );

  // MASKA (Hood Cam) dedicated height
  const hoodCamHeightPx = Math.round(
    Math.max(
      76,
      Math.min(
        196,
        (114 + hOff * 10.5 + pDeg * 5.0 - dOff * 4.2) * (0.9 + (zoomClamped - 1) * 0.3)
      )
    )
  );

  const hoodSurfaceGradient = isNight
    ? `linear-gradient(180deg, ${car.config.paintHex}d9 0%, ${car.config.paintHex}a8 52%, #090d16 100%)`
    : `linear-gradient(180deg, ${car.config.paintHex} 0%, ${car.config.paintHex}e0 68%, #111827 100%)`;

  // Custom Uploaded Cockpit Scenery Photo Mode (real uploaded photo integrated over live 3D road windshield)
  if (customCockpitPhotoUrl && cameraViewMode === 'cockpit') {
    const dashLayoutCfg = resolvedScenery.dashboardLayout ?? {
      widthPct: 100,
      heightPct: 56,
      xPct: 0,
      yPct: 0,
      objectFit: 'cover' as const,
    };
    const wheelCfg = resolvedScenery.steeringWheel;
    const gaugeCfg = resolvedScenery.customGauge;
    const naviCfg = resolvedScenery.customNavi;
    const maxWheelRot = wheelCfg?.maxRotationDeg ?? 270;
    const steeringWheelRotDeg = Math.max(
      -maxWheelRot,
      Math.min(maxWheelRot, clampedSteer * (maxWheelRot / 38))
    );
    const syncedDims = computeSyncedCockpitDimensions(overlayHeightPx, resolvedScenery);
    const cockpitHeightPct = Math.round(
      Math.max(
        28,
        Math.min(
          84,
          (dashLayoutCfg.heightPct ?? 56) + hOff * 1.8 - pDeg * 1.1 + (zoomClamped - 1) * 14
        )
      )
    );
    const customMirrors = resolvedScenery.mirrors!;
    const customMmi = resolvedScenery.mmiScreen!;
    const customLed = activeAmbientConfig;
    const resolvedMmiTheme =
      customMmi.theme && customMmi.theme !== 'auto'
        ? customMmi.theme
        : profile.key === 'audi'
          ? 'audi'
          : profile.key === 'mercedes'
            ? 'mercedes'
            : profile.key === 'bmw'
              ? 'bmw'
              : 'audi';
    const mmiHeaderLabel =
      resolvedMmiTheme === 'mercedes'
        ? 'MBUX'
        : resolvedMmiTheme === 'bmw'
          ? 'iDrive'
          : 'MMI';

    return (
      <div
        ref={overlayContainerRef}
        className="pointer-events-none absolute inset-0 z-20 select-none overflow-hidden"
      >
        {renderTopDigitalCluster(false)}
        {/* Top Windshield Alert Badges (ISA / Speed / Radar / FCW) */}
        {(adas.hasIsaTsr || fcwWarning || evasiveActive || popsBangsActive) && (
          <div
            className={`absolute left-1/2 -translate-x-1/2 ${
              cockpit3DLayout ? 'top-[104px] sm:top-[114px]' : 'top-14'
            } z-25 flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-full border border-white/15 bg-slate-950/80 backdrop-blur-xs shadow-md`}
          >
            {adas.hasIsaTsr &&
              (isOverSpeedLimit || (fotoradarAheadM !== null && fotoradarAheadM <= 350)) && (
                <span
                  className={`text-[9px] font-mono font-bold ${
                    isOverSpeedLimit ? 'text-red-400' : 'text-emerald-300'
                  }`}
                >
                  {isOverSpeedLimit
                    ? `+${Math.round(Math.abs(speedKmh) - activeLimit)} km/h`
                    : fotoradarAheadM !== null
                      ? `Radar ${Math.round(fotoradarAheadM)}m`
                      : ''}
                </span>
              )}
            {popsBangsActive && (
              <span className="text-[9px] font-mono font-bold text-amber-300">💥 Pops</span>
            )}
            {(fcwWarning || evasiveActive) && (
              <span className="text-[9px] font-mono font-black text-white bg-red-600 rounded px-1.5 py-0.5 animate-pulse">
                {evasiveActive ? '⚠️ Omijanie' : '⚠️ Hamowanie'}
              </span>
            )}
          </div>
        )}

        {/* Top Rearview Mirror (Lusterko górne: custom photo housing or live canvas mirror) */}
        {customMirrors.center?.enabled && (
          <div
            className="absolute z-25 flex flex-col items-center pointer-events-none transition-all duration-100"
            style={{
              left: `${customMirrors.center.xPct}%`,
              top: `${customMirrors.center.yPct}%`,
              transform: `translate(-50%, -50%) scale(${(customMirrors.center.scalePct || 100) / 100})`,
            }}
          >
            <div className="relative w-36 sm:w-48 h-10 sm:h-12 rounded-2xl border-2 border-slate-600/90 bg-slate-950 shadow-2xl overflow-hidden flex items-center justify-center p-[2px]">
              {customMirrorCenterUrl && customMirrors.center.useCustomPhoto !== false ? (
                <>
                  <img
                    src={customMirrorCenterUrl}
                    alt="Własne lusterko górne"
                    className="w-full h-full object-cover rounded-[11px]"
                  />
                  <canvas
                    ref={centerMirrorCanvasRef}
                    className="absolute inset-[10%] w-[80%] h-[80%] rounded-[8px] opacity-65 mix-blend-screen pointer-events-none"
                  />
                </>
              ) : (
                <canvas
                  ref={centerMirrorCanvasRef}
                  className="w-full h-full rounded-[11px] block"
                  style={{
                    background: isNight
                      ? 'linear-gradient(180deg, #0f172a 0%, #1e293b 48%, #020617 50%, #0b1120 100%)'
                      : 'linear-gradient(180deg, #60a5fa 0%, #93c5fd 46%, #334155 48%, #1e293b 100%)',
                  }}
                />
              )}
              {policeBehind && (
                <div className="absolute inset-0 flex items-center justify-between px-3 pointer-events-none">
                  <span className="w-2 h-1.5 rounded-full bg-blue-500/95 animate-ping" />
                  <span className="w-2 h-1.5 rounded-full bg-red-500/95 animate-pulse" />
                </div>
              )}
              {adas.hasEcall112 && (
                <span className="absolute right-1.5 top-1 rounded bg-red-600/90 px-1 text-[5px] font-mono font-black text-white">
                  SOS
                </span>
              )}
            </div>
          </div>
        )}

        {/* Left Side Wing Mirror (Lusterko lewe boczne) */}
        {customMirrors.left?.enabled && (
          <div
            className="absolute z-25 flex items-center pointer-events-none transition-all duration-100"
            style={{
              left: `${customMirrors.left.xPct}%`,
              top: `${customMirrors.left.yPct}%`,
              transform: `translate(-50%, -50%) scale(${(customMirrors.left.scalePct || 100) / 100})`,
            }}
          >
            <div
              className={`relative w-[86px] sm:w-[118px] h-[52px] sm:h-[64px] rounded-l-2xl rounded-r-lg border-2 bg-slate-950 shadow-2xl overflow-hidden p-[2px] ${
                adas.hasBsm && bsmLeft ? 'border-amber-400' : 'border-slate-600/90'
              }`}
            >
              {customMirrorLeftUrl && customMirrors.left.useCustomPhoto !== false ? (
                <>
                  <img
                    src={customMirrorLeftUrl}
                    alt="Własne lusterko lewe"
                    className="w-full h-full object-cover rounded-l-xl rounded-r-md"
                  />
                  <canvas
                    ref={leftMirrorCanvasRef}
                    className="absolute inset-[10%] w-[80%] h-[80%] rounded-lg opacity-60 mix-blend-screen pointer-events-none"
                  />
                </>
              ) : (
                <canvas
                  ref={leftMirrorCanvasRef}
                  className="w-full h-full rounded-l-xl rounded-r-md block"
                  style={{
                    background: isNight
                      ? 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)'
                      : 'linear-gradient(180deg, #60a5fa 0%, #334155 100%)',
                  }}
                />
              )}
              <span className="absolute top-0.5 left-1.5 text-[6px] font-mono font-black text-white/85 drop-shadow">
                L
              </span>
              {adas.hasBsm && (
                <span
                  className={`absolute bottom-0.5 left-1.5 text-[8px] leading-none ${
                    bsmLeft ? 'text-amber-400 animate-pulse' : 'text-slate-500/60'
                  }`}
                >
                  ▲
                </span>
              )}
            </div>
          </div>
        )}

        {/* Right Side Wing Mirror (Lusterko prawe boczne) */}
        {customMirrors.right?.enabled && (
          <div
            className="absolute z-25 flex items-center pointer-events-none transition-all duration-100"
            style={{
              left: `${customMirrors.right.xPct}%`,
              top: `${customMirrors.right.yPct}%`,
              transform: `translate(-50%, -50%) scale(${(customMirrors.right.scalePct || 100) / 100})`,
            }}
          >
            <div
              className={`relative w-[86px] sm:w-[118px] h-[52px] sm:h-[64px] rounded-r-2xl rounded-l-lg border-2 bg-slate-950 shadow-2xl overflow-hidden p-[2px] ${
                adas.hasBsm && bsmRight ? 'border-amber-400' : 'border-slate-600/90'
              }`}
            >
              {customMirrorRightUrl && customMirrors.right.useCustomPhoto !== false ? (
                <>
                  <img
                    src={customMirrorRightUrl}
                    alt="Własne lusterko prawe"
                    className="w-full h-full object-cover rounded-r-xl rounded-l-md"
                  />
                  <canvas
                    ref={rightMirrorCanvasRef}
                    className="absolute inset-[10%] w-[80%] h-[80%] rounded-lg opacity-60 mix-blend-screen pointer-events-none"
                  />
                </>
              ) : (
                <canvas
                  ref={rightMirrorCanvasRef}
                  className="w-full h-full rounded-r-xl rounded-l-md block"
                  style={{
                    background: isNight
                      ? 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)'
                      : 'linear-gradient(180deg, #60a5fa 0%, #334155 100%)',
                  }}
                />
              )}
              <span className="absolute top-0.5 right-1.5 text-[6px] font-mono font-black text-white/85 drop-shadow">
                P
              </span>
              {adas.hasBsm && (
                <span
                  className={`absolute bottom-0.5 right-1.5 text-[8px] leading-none ${
                    bsmRight ? 'text-amber-400 animate-pulse' : 'text-slate-500/60'
                  }`}
                >
                  ▲
                </span>
              )}
            </div>
          </div>
        )}

        {/* Opaque Under-Dash & Under-Steering-Wheel Backdrop (strictly BEHIND photo, gauges & wheel) */}
        <div
          data-under-dash-backdrop="custom"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] border-t shadow-[0_-10px_28px_rgba(0,0,0,0.62)] transition-colors duration-200"
          style={{
            height: `${Math.max(22, Math.round(cockpitHeightPct * 0.78))}%`,
            borderTopLeftRadius: '34% 20px',
            borderTopRightRadius: '34% 20px',
            ...underDashBackdropCss,
          }}
        />

        {/* Lower Steering Column Backing directly under separate steering wheel */}
        {customSteeringWheelUrl &&
          (resolvedScenery.dashboardOnlyMode || wheelCfg?.enabled) && (
            <div
              data-under-wheel-backdrop="custom"
              className="pointer-events-none absolute bottom-0 z-[3] -translate-x-1/2 rounded-t-[42%] border-t border-x shadow-[0_-6px_20px_rgba(0,0,0,0.5)]"
              style={{
                left: `${wheelCfg?.xPct ?? 31}%`,
                top: `${Math.max(46, Math.min(92, (wheelCfg?.yPct ?? 81) - 10))}%`,
                width: `${Math.max(150, Math.round(syncedDims.wheelPx * 1.12))}px`,
                ...underDashBackdropCss,
              }}
            />
          )}

        {/* Uploaded Cockpit Photo Anchored at Bottom with Exact Per-Vehicle Layout + Customized Interior Ambient LEDs */}
        <div
          className="absolute bottom-0 z-10 overflow-hidden transition-transform duration-100"
          style={{
            left: `${50 + (dashLayoutCfg.xPct ?? 0)}%`,
            width: `${dashLayoutCfg.widthPct ?? 100}%`,
            height: `${cockpitHeightPct}%`,
            transform: `translate(-50%, calc(${dashLayoutCfg.yPct ?? 0}% + ${Math.round((dashShiftY - 4) * 0.5)}px)) scale(${Math.max(1, dashScale)}) rotate(${(clampedSteer * 0.035).toFixed(2)}deg)`,
            transformOrigin: 'bottom center',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 7%, rgba(0,0,0,0.92) 15%, #000 22%, #000 100%)',
            maskImage:
              'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 7%, rgba(0,0,0,0.92) 15%, #000 22%, #000 100%)',
          }}
        >
          <img
            src={customCockpitPhotoUrl}
            alt={`Kokpit ${car.config.brand} ${car.config.modelName}`}
            className="w-full h-full object-bottom"
            style={{
              objectFit: dashLayoutCfg.objectFit ?? 'cover',
              filter: isNight ? 'brightness(0.76) contrast(1.06)' : 'brightness(0.95)',
            }}
          />

          {/* Interior Ambient LED Strips (realistic OEM recessed fiber-optic glow, gradients & pulse modes synced with vehicle settings) */}
          {customLed?.enabled &&
            customLed.zones
              .filter((z) => z.enabled)
              .map((zone) => (
                <RealisticAmbientLedStrip
                  key={zone.id}
                  zone={zone}
                  colorHex={customLed.colorHex}
                  colorMode={customLed.colorMode}
                  secondaryColorHex={customLed.secondaryColorHex}
                  tertiaryColorHex={customLed.tertiaryColorHex}
                  mode={effectiveAmbientTime?.mode ?? customLed.mode}
                  pulseSpeedPct={effectiveAmbientTime?.pulseSpeedPct ?? customLed.pulseSpeedPct}
                  rpmRatio={rpmRatio}
                  brightnessPct={effectiveAmbientTime?.brightnessPct ?? customLed.brightnessPct}
                  isNight={resolvedLightingPhase !== 'day'}
                />
              ))}

          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/95 via-slate-950/55 to-transparent" />
        </div>

        {/* Custom Uploaded Gauge Cluster (Licznik) */}
        {customGaugeUrl && gaugeCfg?.enabled && (
          <div
            className="pointer-events-none absolute z-25 rounded-xl overflow-hidden border border-white/25 bg-slate-950/90 shadow-2xl"
            style={{
              left: `${gaugeCfg.xPct}%`,
              top: `${gaugeCfg.yPct}%`,
              width: `${syncedDims.gaugeWidthPx}px`,
              opacity: Math.max(0.4, (gaugeCfg.opacityPct ?? 96) / 100),
              transform: 'translate(-50%, -50%)',
            }}
          >
            <img
              src={customGaugeUrl}
              alt="Własny licznik"
              className="w-full object-cover block"
              style={{ height: `${syncedDims.gaugeHeightPx}px` }}
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-2 py-0.5 flex items-baseline justify-between">
              <span className="font-mono text-xs font-black text-white tabular-nums">
                {Math.round(Math.abs(speedKmh))} <span className="text-[8px] font-semibold text-slate-300">km/h</span>
              </span>
              <span className="font-mono text-[9px] font-bold text-emerald-300">
                {gear} · {Math.round(rpm)} RPM
              </span>
            </div>
          </div>
        )}

        {/* Custom Uploaded Navigation Screen (Nawigacja) */}
        {customNaviUrl && naviCfg?.enabled && (
          <div
            onClick={onOpenInfotainment}
            title="Kliknij ekran nawigacji, aby otworzyć multimedia i ustawienia"
            className="pointer-events-auto cursor-pointer absolute z-26 rounded-xl overflow-hidden border border-sky-400/50 bg-slate-950/92 shadow-2xl hover:brightness-110 transition-all"
            style={{
              left: `${naviCfg.xPct}%`,
              top: `${naviCfg.yPct}%`,
              width: `${syncedDims.naviWidthPx}px`,
              opacity: Math.max(0.4, (naviCfg.opacityPct ?? 96) / 100),
              transform: 'translate(-50%, -50%)',
            }}
          >
            <img
              src={customNaviUrl}
              alt="Własna nawigacja"
              className="w-full object-cover block"
              style={{ height: `${syncedDims.naviHeightPx}px` }}
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-2 py-0.5 flex items-center justify-between text-[8px] font-mono">
              <span className="text-sky-200 font-semibold truncate max-w-[115px]">
                {destinationLabel || roadLabel}
              </span>
              <span className="text-emerald-300 font-bold shrink-0">
                {activeLimit} km/h
              </span>
            </div>
          </div>
        )}

        {/* Separate Uploaded Rotating Steering Wheel (Sama deska + osobna kierownica) */}
        {customSteeringWheelUrl &&
          (resolvedScenery.dashboardOnlyMode || wheelCfg?.enabled) && (
            <img
              src={customSteeringWheelUrl}
              alt="Kierownica"
              className="pointer-events-none absolute z-27 object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.88)] transition-transform duration-75"
              style={{
                left: `${wheelCfg?.xPct ?? 31}%`,
                top: `${wheelCfg?.yPct ?? 81}%`,
                width: `${syncedDims.wheelPx}px`,
                height: `${syncedDims.wheelPx}px`,
                transform: `translate(-50%, -50%) rotate(${steeringWheelRotDeg.toFixed(1)}deg)`,
                filter: isNight ? 'brightness(0.84) contrast(1.06)' : 'brightness(0.96)',
              }}
            />
          )}

        {/* Clickable Custom MMI Screen Overlay */}
        {customMmi.enabled && (
          <div
            onClick={onOpenInfotainment}
            title="Kliknij ekran MMI, aby otworzyć multimedia, tryby jazdy i oświetlenie wnętrza"
            className={`pointer-events-auto cursor-pointer absolute z-26 w-[142px] sm:w-[172px] rounded-xl border-2 bg-[#060a12]/94 px-2 py-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.82)] hover:brightness-110 transition-all ${
              resolvedMmiTheme === 'bmw' ? '-skew-x-2' : ''
            }`}
            style={{
              left: `${customMmi.xPct}%`,
              top: `${customMmi.yPct}%`,
              transform: `translate(-50%, -50%) scale(${(customMmi.scalePct || 100) / 100})`,
              borderColor: crashAlert ? '#ef4444' : profile.ambientHex,
              boxShadow: crashAlert
                ? '0 0 24px rgba(239,68,68,0.85), 0 10px 26px rgba(0,0,0,0.88)'
                : `0 0 16px ${profile.ambientHex}40, 0 10px 26px rgba(0,0,0,0.82)`,
            }}
          >
            {crashAlert ? (
              <div className="rounded-lg bg-rose-950/95 border border-rose-500/80 px-1.5 py-1 text-center animate-pulse">
                <p className="text-[10px] font-black tracking-widest text-rose-100 leading-none">
                  {crashAlert.title}
                </p>
                <p className="text-[6.5px] font-semibold text-rose-200 mt-0.5 truncate">
                  {crashAlert.subtitle}
                </p>
                {crashAlert.immobilized && (
                  <p className="text-[6px] font-mono font-bold text-amber-300 mt-0.5 uppercase">
                    Jazda zablokowana
                  </p>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-[6.5px] font-mono text-slate-400 mb-0.5">
                  <span className="truncate font-bold" style={{ color: profile.ambientHex }}>
                    {car.config.brand}
                  </span>
                  <span className="text-cyan-300 font-bold shrink-0">{mmiHeaderLabel}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-6 h-6 rounded-md bg-slate-900 border border-slate-700 relative overflow-hidden shrink-0">
                    <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-1.5 bg-slate-700" />
                    <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-0.5 border-l border-dashed border-emerald-400" />
                    <div
                      className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: profile.ambientHex }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[8px] font-semibold text-white truncate">
                      {destinationLabel || roadLabel}
                    </p>
                    <p className="font-mono text-[7.5px] font-semibold text-emerald-400 tabular-nums">
                      {remainingKm !== null
                        ? `${remainingKm.toFixed(1)} km`
                        : `${distanceKm.toFixed(1)} km`}
                      {modeDisplayLabel ? ` · ${modeDisplayLabel.split(':')[0]}` : ''}
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

      </div>
    );
  }

  const motoSpec = car.motoSpec;
  const isMotoOrQuad = Boolean(motoSpec);
  const motoCategory = motoSpec?.motoCategory;
  const isQuad = motoCategory === 'quad';
  const isEscooter = motoCategory === 'escooter';
  const isOffroadMoto =
    motoCategory === 'motocross' ||
    motoCategory === 'enduro' ||
    motoCategory === 'electric_cross';
  const isRoadMoto = isMotoOrQuad && !isQuad && !isEscooter && !isOffroadMoto;
  const motoAccentHex = motoSpec?.colorHex || car.config.paintHex || '#ef4444';
  const motoHandlebarSteerDeg = Math.max(-24, Math.min(24, clampedSteer * 0.44));
  const motoShiftY = Math.round(
    Math.max(-18, Math.min(44, 2 - pDeg * 1.9 + hOff * 2.8 + dOff * 1.4))
  );

  // Dedicated First-Person Cockpit & Front Fairing/Fender Views for Motorcycles, Quads (ATV), and E-Scooters
  if (isMotoOrQuad) {
    if (cameraViewMode === 'hood') {
      return (
        <div className="pointer-events-none absolute inset-0 z-20 select-none overflow-hidden">
          {(adas.hasIsaTsr || fcwWarning || evasiveActive || popsBangsActive) && (
            <div className="absolute left-1/2 -translate-x-1/2 top-14 z-25 flex items-center justify-center gap-1.5 px-2 py-0.5 rounded-full border border-white/10 bg-slate-950/75 backdrop-blur-xs shadow">
              {adas.hasIsaTsr &&
                (isOverSpeedLimit || (fotoradarAheadM !== null && fotoradarAheadM <= 350)) && (
                  <span
                    className={`text-[8.5px] font-mono font-bold ${
                      isOverSpeedLimit ? 'text-red-400' : 'text-emerald-300'
                    }`}
                  >
                    {isOverSpeedLimit
                      ? `+${Math.round(Math.abs(speedKmh) - activeLimit)} km/h`
                      : fotoradarAheadM !== null
                        ? `Radar ${Math.round(fotoradarAheadM)}m`
                        : ''}
                  </span>
                )}
              {(fcwWarning || evasiveActive) && (
                <span className="text-[8.5px] font-mono font-black text-white bg-red-600 rounded px-1.5 py-0.5 animate-pulse">
                  {evasiveActive ? '⚠️ Omijanie' : '⚠️ Hamowanie'}
                </span>
              )}
            </div>
          )}

          {isQuad ? (
            /* ATV QUAD FRONT FENDERS & TUBULAR BULLBAR / CARGO RACK */
            <div
              className="absolute inset-x-0 bottom-0 pointer-events-none flex flex-col items-center justify-end"
              style={{
                height: `${Math.round(hoodCamHeightPx * 1.04)}px`,
                transform: `translateY(${motoShiftY}px) scale(${dashScale})`,
                transformOrigin: 'bottom center',
              }}
            >
              {/* Tubular Steel Front Rack & Bullbar */}
              <div className="relative w-[78%] max-w-[420px] h-7 -mb-2 rounded-t-2xl border-t-[3.5px] border-x-[3.5px] border-slate-500/85 bg-transparent shadow-[0_-4px_14px_rgba(0,0,0,0.45)] flex items-center justify-around px-6">
                <div className="w-1 h-4 bg-slate-600/85" />
                <div className="w-1 h-4 bg-slate-600/85" />
              </div>
              {/* Flared Left & Right Front ATV Fenders + Center Nose Shroud */}
              <div className="relative w-full max-w-[540px] flex-1 flex items-end justify-center px-2">
                <div
                  className="w-[30%] h-[82%] rounded-tl-[65%] border-t-2 border-l-2 border-white/25 shadow-xl"
                  style={{ background: hoodSurfaceGradient, transform: 'skewX(10deg)' }}
                />
                <div
                  className="relative w-[36%] h-[96%] mx-1 rounded-t-3xl border-t-2 border-x border-white/30 shadow-[0_-10px_26px_rgba(0,0,0,0.6)] overflow-hidden"
                  style={{ background: hoodSurfaceGradient }}
                >
                  <div className="absolute inset-x-4 top-2 h-3 rounded-full bg-slate-950/75 border border-slate-700/70" />
                  <div className="absolute left-3 bottom-5 w-4 h-2.5 rounded-sm bg-amber-100/80 border border-slate-900" />
                  <div className="absolute right-3 bottom-5 w-4 h-2.5 rounded-sm bg-amber-100/80 border border-slate-900" />
                  <div className="absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-black/80 to-transparent" />
                </div>
                <div
                  className="w-[30%] h-[82%] rounded-tr-[65%] border-t-2 border-r-2 border-white/25 shadow-xl"
                  style={{ background: hoodSurfaceGradient, transform: 'skewX(-10deg)' }}
                />
              </div>
            </div>
          ) : isEscooter ? (
            /* E-SCOOTER FRONT STEM & DECK TIP */
            <div
              className="absolute inset-x-0 bottom-0 pointer-events-none flex flex-col items-center justify-end"
              style={{ height: `${Math.round(hoodCamHeightPx * 0.72)}px` }}
            >
              <div className="w-10 h-full rounded-t-full border-t-2 border-x border-slate-500/50 bg-gradient-to-b from-slate-800 to-slate-950 flex flex-col items-center pt-2">
                <div className="w-3.5 h-3.5 rounded-full bg-amber-100/90 border border-slate-700 shadow-[0_0_12px_rgba(254,249,195,0.75)]" />
              </div>
            </div>
          ) : (
            /* MOTORCYCLE FRONT FAIRING / WINDSCREEN / MUDGUARD NOSE */
            <div
              className="absolute inset-x-0 bottom-0 pointer-events-none flex flex-col items-center justify-end"
              style={{
                height: `${Math.round(hoodCamHeightPx * 0.92)}px`,
                transform: `translateY(${motoShiftY}px) scale(${dashScale})`,
                transformOrigin: 'bottom center',
              }}
            >
              {isRoadMoto && (
                <div
                  className="w-[44%] max-w-[230px] h-10 -mb-2 rounded-t-[75%] border-t border-x border-sky-200/30"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(15,23,42,0.18) 0%, rgba(15,23,42,0.52) 100%)',
                  }}
                />
              )}
              <div
                className="relative w-[34%] max-w-[180px] flex-1 border-t-2 border-white/35 shadow-[0_-10px_28px_rgba(0,0,0,0.68)]"
                style={{
                  background: hoodSurfaceGradient,
                  clipPath: isOffroadMoto
                    ? 'polygon(26% 100%, 38% 0%, 62% 0%, 74% 100%)'
                    : 'polygon(6% 100%, 24% 4%, 50% 0%, 76% 4%, 94% 100%)',
                }}
              >
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(0,0,0,0.38) 0%, rgba(255,255,255,0.34) 48%, rgba(0,0,0,0.38) 100%)',
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-black/80 to-transparent" />
              </div>
            </div>
          )}
        </div>
      );
    }

    /* KOKPIT (First-Person Rider View: Motorcycle / Quad ATV / E-Scooter) */
    const motoFuelLabel = motoSpec?.isElectric ? '⚡' : '⛽';
    const motoBrandShort = (car.config.brand || '').toUpperCase();
    const showRoadMirrors = isMordExam || isRoadMoto || (isQuad && Boolean(motoSpec?.hasHomologation));
    const showHandguards = isOffroadMoto || isQuad;

    return (
      <div className="pointer-events-none absolute inset-0 z-20 select-none overflow-hidden">
        {/* Subtle rain/snow droplets only on road motorcycle aero windscreen edges */}
        {hasGlassMoisture && isRoadMoto && (
          <div
            className="absolute inset-x-10 bottom-[168px] h-28 pointer-events-none transition-opacity duration-300"
            style={{ opacity: glassDropOpacity * 0.55 }}
          >
            {[
              [22, 24],
              [34, 48],
              [66, 44],
              [78, 22],
            ].map(([lp, tp], idx) => (
              <span
                key={idx}
                className="absolute rounded-full border border-white/30 bg-sky-200/20"
                style={{ left: `${lp}%`, top: `${tp}%`, width: 3.5, height: 5.5 }}
              />
            ))}
          </div>
        )}

        {renderTopDigitalCluster(true)}
        {/* Top HUD Speed / Radar / FCW Pill (only when non-cockpit3D) */}
        {!cockpit3DLayout && (fcwWarning || evasiveActive || popsBangsActive || (adas.hasIsaTsr && isOverSpeedLimit)) && (
          <div className="absolute left-1/2 -translate-x-1/2 top-14 z-25 flex items-center justify-center gap-1.5 px-2 py-0.5 rounded-full border border-white/10 bg-slate-950/78 backdrop-blur-xs shadow-md">
            {adas.hasIsaTsr && isOverSpeedLimit && (
              <div className="flex items-center gap-1">
                <span className="w-4 h-4 rounded-full bg-white border border-red-600 flex items-center justify-center shrink-0 ring-1 ring-red-500">
                  <span className="font-mono text-[7px] font-black text-slate-950 leading-none">
                    {activeLimit}
                  </span>
                </span>
                <span className="text-[8.5px] font-mono font-bold text-red-400 whitespace-nowrap">
                  +{Math.round(Math.abs(speedKmh) - activeLimit)} km/h
                </span>
              </div>
            )}
            {popsBangsActive && (
              <span className="text-[8px] font-mono font-bold text-amber-300">💥 Pops</span>
            )}
            {(fcwWarning || evasiveActive) && (
              <span className="text-[8.5px] font-mono font-black text-white bg-red-600 rounded px-1.5 py-0.5 animate-pulse">
                {evasiveActive ? '⚠️ Omijanie' : '⚠️ Hamowanie'}
              </span>
            )}
          </div>
        )}

        {/* MOTO / QUAD / E-SCOOTER FIRST-PERSON COCKPIT ASSEMBLY */}
        <div
          className="absolute inset-x-0 bottom-0 flex flex-col items-center justify-end transition-transform duration-100"
          style={{
            height: isQuad ? '238px' : '226px',
            transform: `translateY(${motoShiftY}px) scale(${dashScale})`,
            transformOrigin: 'bottom center',
          }}
        >
          {/* Optional Subtle Translucent Road Motorcycle Aero Windscreen */}
          {isRoadMoto && (
            <div
              className="w-[170px] sm:w-[220px] h-10 -mb-3 rounded-t-[80%] border-t border-x border-sky-200/25 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(15,23,42,0.10) 0%, rgba(15,23,42,0.42) 100%)',
              }}
            />
          )}

          {/* Central Motorcycle / Quad TFT Digital Instrument Meter */}
          <div
            className="relative z-25 w-[214px] sm:w-[254px] rounded-2xl border-2 bg-[#070b12]/96 px-2.5 py-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.82)] mb-1.5"
            style={{
              borderColor: isOffroadMoto || isQuad ? `${motoAccentHex}aa` : 'rgba(100,116,139,0.85)',
            }}
          >
            {/* Top Status & Controls Row */}
            <div className="flex items-center justify-between gap-1 pb-1 mb-1 border-b border-slate-800/90 text-[7px] font-mono">
              <div className="flex items-center gap-1 min-w-0">
                <span
                  className="inline-block w-1.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: motoAccentHex }}
                />
                <span className="font-black text-slate-200 truncate">{motoBrandShort}</span>
                {isQuad && (
                  <span className="rounded bg-amber-500/20 border border-amber-400/50 px-1 text-[6px] font-black text-amber-300">
                    ATV 4×4
                  </span>
                )}
                {isOffroadMoto && (
                  <span className="rounded bg-orange-500/20 border border-orange-400/50 px-1 text-[6px] font-black text-orange-300">
                    MX
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0 tabular-nums">
                {isFuelReserve && (
                  <span className={`px-1 rounded text-[6px] font-black uppercase ${
                    isFuelEmpty ? 'bg-rose-600 text-white animate-pulse' : 'bg-amber-500 text-slate-950 animate-pulse'
                  }`}>
                    {isFuelEmpty ? 'BRAK' : 'REZ'}
                  </span>
                )}
                <span className={isFuelEmpty ? 'text-rose-400 font-bold animate-pulse' : isFuelReserve ? 'text-amber-300 font-bold' : 'text-emerald-400 font-bold'}>
                  {motoFuelLabel} {Math.round(clampedFuelPct)}%
                </span>
                {!motoSpec?.isElectric && (
                  <span className={engineTempC > 106 ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                    {Math.round(engineTempC)}°C
                  </span>
                )}
                {onCycleHeadlights && (
                  <button
                    type="button"
                    onClick={onCycleHeadlights}
                    title="Przełącz światła"
                    className={`pointer-events-auto px-1 py-0.5 rounded border text-[6.5px] font-bold cursor-pointer ${
                      headlightsMode !== 'off'
                        ? 'border-emerald-400/75 bg-emerald-950 text-emerald-300'
                        : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    {headlightsMode === 'low' ? '💡' : headlightsMode === 'drl' ? 'DRL' : '0'}
                  </button>
                )}
                {onToggleEngine && (
                  <button
                    type="button"
                    onClick={onToggleEngine}
                    title="Stacyjka / Zapłon"
                    className={`pointer-events-auto px-1 py-0.5 rounded border text-[6px] font-black cursor-pointer ${
                      engineRunning
                        ? 'border-emerald-400/80 bg-emerald-950 text-emerald-300'
                        : 'border-rose-500 bg-rose-950 text-rose-200'
                    }`}
                  >
                    {engineRunning ? 'ON' : 'OFF'}
                  </button>
                )}
              </div>
            </div>

            {dashWarnings.length > 0 && (
              <DashboardWarningLightsStrip
                warnings={dashWarnings}
                compact
                onClickFuel={onCallRoadsideFuel}
                className="mb-1"
              />
            )}

            {/* RPM LED Strip */}
            <div className="h-1.5 w-full rounded-sm bg-slate-900 border border-slate-800 overflow-hidden flex gap-0.5 p-[1px] mb-1">
              {Array.from({ length: 16 }).map((_, i) => {
                const active = i / 16 <= rpmRatio;
                const isRed = i >= 13;
                return (
                  <div
                    key={i}
                    className="flex-1 rounded-[1px]"
                    style={{
                      backgroundColor: active
                        ? isRed
                          ? '#ef4444'
                          : motoAccentHex
                        : '#1e293b',
                    }}
                  />
                );
              })}
            </div>

            {/* Center Speed + Fuel Needle + Gear Readout */}
            <div className="flex items-center justify-between gap-1.5">
              <div className="text-left min-w-[38px]">
                <p className="text-[5.5px] text-slate-400 uppercase">Obroty</p>
                <p className="font-mono text-[9.5px] font-bold text-slate-200 tabular-nums">
                  {Math.round(engineRunning ? rpm : 0)}
                </p>
              </div>
              <div className="text-center">
                <p
                  className={`font-mono text-lg sm:text-xl font-black leading-none tabular-nums ${
                    isOverSpeedLimit ? 'text-rose-400' : 'text-white'
                  }`}
                >
                  {Math.round(Math.abs(speedKmh))}
                </p>
                <p className="text-[5.5px] text-slate-400 uppercase">
                  km/h {speedKmh < -0.5 ? '(R)' : ''}
                </p>
              </div>
              <FuelNeedleDial
                fuelPct={clampedFuelPct}
                size={30}
                isElectric={Boolean(motoSpec?.isElectric)}
                compact
              />
              <div className="text-right min-w-[26px]">
                <p className="text-[5.5px] text-slate-400 uppercase">Bieg</p>
                <p
                  className="font-mono text-xs sm:text-sm font-black leading-none tabular-nums"
                  style={{ color: motoAccentHex }}
                >
                  {gear}
                </p>
              </div>
            </div>

            {/* Bottom Strip: GPS/Odo + Compact Gearbox Selector */}
            <div className="mt-1 pt-1 border-t border-slate-800/80 flex items-center justify-between gap-1.5">
              <div
                onClick={onOpenInfotainment}
                className="pointer-events-auto cursor-pointer min-w-0 flex-1 flex items-center gap-1 hover:brightness-110"
                title="Kliknij, aby otworzyć komputer / GPS"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                <span className="text-[7px] font-semibold text-slate-200 truncate">
                  {destinationLabel || roadLabel}
                </span>
                <span className="text-[6.5px] font-mono text-slate-400 shrink-0 tabular-nums">
                  {totalOdo.toLocaleString('pl-PL')}km
                </span>
              </div>

              {gearbox && (
                <div className="pointer-events-auto flex items-center gap-0.5 shrink-0">
                  {(['P', 'R', 'N', 'D', 'S'] as const).map((g) => {
                    const active = gearbox === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => onSelectGearbox?.(g)}
                        className={`text-[6.5px] font-mono font-black leading-none px-1 py-0.5 rounded cursor-pointer transition ${
                          active
                            ? g === 'R'
                              ? 'bg-rose-600 text-white'
                              : g === 'S'
                                ? 'bg-orange-500 text-white'
                                : g === 'D'
                                  ? 'bg-sky-500 text-white'
                                  : 'bg-slate-200 text-slate-950'
                            : 'text-slate-500 hover:text-slate-200'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* STEERABLE MOTORCYCLE / QUAD HANDLEBARS ASSEMBLY */}
          <div
            className="relative z-20 w-[300px] sm:w-[376px] h-14 flex items-center justify-center transition-transform duration-75"
            style={{ transform: `rotate(${motoHandlebarSteerDeg}deg)` }}
          >
            {/* Left Mirror (Road Bikes / Homologated Quads / MORD Exam Moto) */}
            {showRoadMirrors && (
              <div className="absolute -left-2 sm:-left-3 -top-12 sm:-top-13 flex flex-col items-start">
                <div
                  className={`relative w-16 sm:w-20 h-9 sm:h-10 rounded-t-2xl rounded-b-lg border-2 bg-slate-950 shadow-xl overflow-hidden ${
                    adas.hasBsm && bsmLeft ? 'border-amber-400' : 'border-slate-500/90'
                  }`}
                >
                  <canvas
                    ref={leftMirrorCanvasRef}
                    className="w-full h-full block"
                    style={{
                      background: isNight
                        ? 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)'
                        : 'linear-gradient(180deg, #60a5fa 0%, #334155 100%)',
                    }}
                  />
                  <span className="absolute top-0.5 left-1 text-[5.5px] font-mono font-bold text-white/75 drop-shadow">
                    L
                  </span>
                </div>
                <div className="w-1.5 h-5 bg-slate-400 ml-7 -rotate-12 border-x border-slate-700" />
              </div>
            )}

            {/* Right Mirror (Road Bikes / Homologated Quads / MORD Exam Moto) */}
            {showRoadMirrors && (
              <div className="absolute -right-2 sm:-right-3 -top-12 sm:-top-13 flex flex-col items-end">
                <div
                  className={`relative w-16 sm:w-20 h-9 sm:h-10 rounded-t-2xl rounded-b-lg border-2 bg-slate-950 shadow-xl overflow-hidden ${
                    adas.hasBsm && bsmRight ? 'border-amber-400' : 'border-slate-500/90'
                  }`}
                >
                  <canvas
                    ref={rightMirrorCanvasRef}
                    className="w-full h-full block"
                    style={{
                      background: isNight
                        ? 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)'
                        : 'linear-gradient(180deg, #60a5fa 0%, #334155 100%)',
                    }}
                  />
                  <span className="absolute top-0.5 right-1 text-[5.5px] font-mono font-bold text-white/75 drop-shadow">
                    P
                  </span>
                </div>
                <div className="w-1.5 h-5 bg-slate-400 mr-7 rotate-12 border-x border-slate-700" />
              </div>
            )}

            {/* Left MX / Quad Handguard */}
            {showHandguards && (
              <div
                className="absolute left-0 top-1 w-12 sm:w-14 h-7 rounded-l-2xl rounded-r-md border-2 border-slate-900 shadow-lg opacity-95"
                style={{ backgroundColor: motoAccentHex }}
              />
            )}

            {/* Right MX / Quad Handguard */}
            {showHandguards && (
              <div
                className="absolute right-0 top-1 w-12 sm:w-14 h-7 rounded-r-2xl rounded-l-md border-2 border-slate-900 shadow-lg opacity-95"
                style={{ backgroundColor: motoAccentHex }}
              />
            )}

            {/* Main Tubular / Clip-On Handlebar Shaft */}
            <div className="relative w-full h-3.5 flex items-center justify-between px-1">
              {/* Left Rubber Grip & Clutch Lever */}
              <div className="relative w-[68px] sm:w-[88px] h-5 rounded-l-lg bg-gradient-to-b from-slate-700 via-slate-900 to-black border border-slate-600 shadow-md flex items-center">
                <div className="w-full h-full opacity-35 bg-[repeating-linear-gradient(90deg,transparent_0_4px,#000_4px_6px)]" />
                <div className="absolute -top-2 left-3 w-12 h-1.5 rounded-full bg-slate-300 border border-slate-700 origin-right -rotate-6" />
              </div>

              {/* Left Steel Tube & Switch Cube */}
              <div className="flex-1 h-2.5 bg-gradient-to-b from-slate-300 via-slate-400 to-slate-600 border-y border-slate-700" />

              {/* Center Triple Clamp / MX & Quad Crossbar Pad */}
              {isOffroadMoto || isQuad ? (
                <div
                  className="w-20 sm:w-24 h-5 rounded-full border-2 border-slate-950 shadow-lg flex items-center justify-center px-2"
                  style={{ backgroundColor: motoAccentHex }}
                >
                  <span className="text-[7px] font-display font-black tracking-wider text-white drop-shadow truncate uppercase">
                    {car.config.brand}
                  </span>
                </div>
              ) : (
                <div className="w-16 sm:w-20 h-6 rounded-lg border border-slate-500 bg-gradient-to-b from-slate-700 to-slate-900 shadow-lg flex items-center justify-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-400 border border-slate-950" />
                  <span className="w-4 h-4 rounded-full bg-slate-300 border-2 border-slate-800 shadow-inner" />
                  <span className="w-2 h-2 rounded-full bg-slate-400 border border-slate-950" />
                </div>
              )}

              {/* Right Steel Tube */}
              <div className="flex-1 h-2.5 bg-gradient-to-b from-slate-300 via-slate-400 to-slate-600 border-y border-slate-700" />

              {/* Right Throttle Grip (or ATV Thumb Throttle) & Brake Lever */}
              <div
                className={`relative w-[68px] sm:w-[88px] h-5 rounded-r-lg border shadow-md flex items-center transition-colors ${
                  gasPressed
                    ? 'bg-gradient-to-b from-emerald-700 via-slate-900 to-black border-emerald-400'
                    : 'bg-gradient-to-b from-slate-700 via-slate-900 to-black border-slate-600'
                }`}
              >
                <div className="w-full h-full opacity-35 bg-[repeating-linear-gradient(90deg,transparent_0_4px,#000_4px_6px)]" />
                {/* Front Brake Lever (pulls in + highlights red when braking) */}
                <div
                  className={`absolute -top-2 right-3 w-12 h-1.5 rounded-full border border-slate-700 origin-left transition-all ${
                    braking ? 'bg-rose-400 rotate-12' : 'bg-slate-300 rotate-6'
                  }`}
                />
                {/* Red Kill-Switch / Start Pod */}
                <div className="absolute -left-3 top-0.5 w-3 h-4 rounded bg-slate-900 border border-slate-700 flex items-center justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                </div>
                {/* ATV Thumb Throttle Lever */}
                {isQuad && (
                  <div
                    className={`absolute -left-2 -bottom-2.5 w-4 h-2.5 rounded-b-md border border-slate-800 transition-transform ${
                      gasPressed ? 'bg-emerald-400 -rotate-12' : 'bg-slate-500 rotate-6'
                    }`}
                  />
                )}
              </div>
            </div>
          </div>

          {/* LOWER BODY ANCHOR: PAINTED FUEL TANK (MOTO) OR FLARED ATV FENDERS + CARGO RACK (QUAD) */}
          {isQuad ? (
            <div className="relative z-10 w-full max-w-[540px] h-[96px] -mt-3 flex items-end justify-center px-1">
              {/* Left Flared ATV Front Fender */}
              <div
                className="w-[30%] h-[78px] rounded-tl-[75%] border-t-2 border-l-2 border-white/25 shadow-xl"
                style={{ background: hoodSurfaceGradient, transform: 'skewX(12deg)' }}
              />
              {/* Center ATV Tank Shroud & Tubular Front Rack Hint */}
              <div
                className="relative w-[34%] h-[92px] mx-1 rounded-t-[40%] border-t-2 border-x border-white/30 shadow-[0_-10px_24px_rgba(0,0,0,0.75)] flex flex-col items-center pt-2"
                style={{ background: hoodSurfaceGradient }}
              >
                <div className="w-8 h-2 rounded-full bg-slate-900/80 border border-slate-600 mb-2" />
                <div className="w-7 h-7 rounded-full bg-slate-900 border-2 border-slate-500 shadow-inner flex items-center justify-center">
                  <div className="w-3.5 h-1 rounded-full bg-slate-400" />
                </div>
                <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/85 to-transparent" />
              </div>
              {/* Right Flared ATV Front Fender */}
              <div
                className="w-[30%] h-[78px] rounded-tr-[75%] border-t-2 border-r-2 border-white/25 shadow-xl"
                style={{ background: hoodSurfaceGradient, transform: 'skewX(-12deg)' }}
              />
            </div>
          ) : isEscooter ? (
            <div className="relative z-10 w-7 h-[88px] -mt-2 rounded-t-xl border-x border-slate-600/70 bg-gradient-to-b from-slate-800 to-slate-950 flex flex-col items-center pt-3">
              <div className="w-1.5 h-10 rounded-full" style={{ backgroundColor: motoAccentHex }} />
            </div>
          ) : (
            <div className="relative z-10 w-full max-w-[340px] h-[92px] -mt-3 flex items-end justify-center">
              <div
                className="relative w-[178px] sm:w-[216px] h-[90px] rounded-t-[48%] border-t-2 border-x border-white/35 shadow-[0_-10px_26px_rgba(0,0,0,0.78)] flex flex-col items-center pt-3 overflow-hidden"
                style={{ background: hoodSurfaceGradient }}
              >
                {/* Specular Tank Sheen */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(0,0,0,0.45) 0%, rgba(255,255,255,0.28) 44%, rgba(0,0,0,0.45) 100%)',
                  }}
                />
                {/* CNC Fuel Filler Cap */}
                <div className="relative z-10 w-7 h-7 rounded-full bg-slate-900 border-2 border-slate-400 shadow-inner flex items-center justify-center">
                  <div className="w-3 h-3 rounded-full border border-slate-500 bg-slate-800" />
                </div>
                {/* Side Knee Grips */}
                <div className="absolute left-1.5 bottom-3 w-4 h-10 rounded-r-xl bg-slate-950/75 border-r border-slate-700/60" />
                <div className="absolute right-1.5 bottom-3 w-4 h-10 rounded-l-xl bg-slate-950/75 border-l border-slate-700/60" />
                <div className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-black/85 to-transparent" />
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Render MASKA (Hood Camera) mode cleanly with zero dashboard clutter
  if (cameraViewMode === 'hood') {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 select-none overflow-hidden">
        {/* Moisture drops on lower glass */}
        {hasGlassMoisture && (
          <div
            className="absolute inset-x-4 top-10 bottom-36 pointer-events-none transition-opacity duration-300"
            style={{ opacity: glassDropOpacity * 0.7 }}
          >
            {[
              [12, 18],
              [26, 28],
              [74, 20],
              [88, 32],
              [20, 62],
              [80, 65],
            ].map(([lp, tp], idx) => (
              <span
                key={idx}
                className="absolute rounded-full border border-white/30 bg-sky-200/20"
                style={{ left: `${lp}%`, top: `${tp}%`, width: 4, height: 6 }}
              />
            ))}
          </div>
        )}

        {/* Night Vision / FCW HUD pill */}
        {(adas.hasIsaTsr || fcwWarning || evasiveActive || popsBangsActive) && (
          <div className="absolute left-1/2 -translate-x-1/2 top-14 z-25 flex items-center justify-center gap-1.5 px-2 py-0.5 rounded-full border border-white/10 bg-slate-950/75 backdrop-blur-xs shadow">
            {adas.hasIsaTsr &&
              (isOverSpeedLimit || (fotoradarAheadM !== null && fotoradarAheadM <= 350)) && (
                <span
                  className={`text-[8.5px] font-mono font-bold ${
                    isOverSpeedLimit ? 'text-red-400' : 'text-emerald-300'
                  }`}
                >
                  {isOverSpeedLimit
                    ? `+${Math.round(Math.abs(speedKmh) - activeLimit)} km/h`
                    : fotoradarAheadM !== null
                      ? `Radar ${Math.round(fotoradarAheadM)}m`
                      : ''}
                </span>
              )}
            {(fcwWarning || evasiveActive) && (
              <span className="text-[8.5px] font-mono font-black text-white bg-red-600 rounded px-1.5 py-0.5 animate-pulse">
                {evasiveActive ? '⚠️ Omijanie' : '⚠️ Hamowanie'}
              </span>
            )}
          </div>
        )}

        {/* Perspective Painted Front Hood (MASKA) */}
        <div
          className="absolute inset-x-0 bottom-0 pointer-events-none flex flex-col justify-end"
          style={{ height: `${hoodCamHeightPx}px` }}
        >
          {/* Wipers at cowl edge */}
          <div className="relative w-full h-12 overflow-hidden">
            <div
              className="absolute left-[22%] bottom-1 w-[34%] max-w-[230px] h-1.5 origin-left"
              style={{ transform: `rotate(${-2 - wiperArmDeg}deg)` }}
            >
              <div className="w-full h-[3px] rounded-full bg-slate-950/90 border-t border-slate-500/60" />
            </div>
            <div
              className="absolute left-[56%] bottom-1 w-[32%] max-w-[220px] h-1.5 origin-left"
              style={{ transform: `rotate(${-2 - wiperArmDeg * 0.94}deg)` }}
            >
              <div className="w-full h-[3px] rounded-full bg-slate-950/90 border-t border-slate-500/60" />
            </div>
          </div>

          {/* Hood body with 3D perspective taper & surface creases */}
          <div
            className="relative w-full flex-1 border-t-2 border-white/30 shadow-[0_-12px_28px_rgba(0,0,0,0.65)]"
            style={{
              background: hoodSurfaceGradient,
              clipPath: isLongHood
                ? 'polygon(1% 100%, 14% 4%, 30% 0%, 70% 0%, 86% 4%, 99% 100%)'
                : 'polygon(2% 100%, 16% 6%, 84% 6%, 98% 100%)',
            }}
          >
            <div
              className="absolute inset-0"
              style={{
                background: isNight
                  ? 'linear-gradient(90deg, rgba(0,0,0,0.44) 0%, rgba(255,255,255,0.18) 24%, rgba(255,255,255,0.03) 50%, rgba(255,255,255,0.15) 76%, rgba(0,0,0,0.44) 100%)'
                  : 'linear-gradient(90deg, rgba(0,0,0,0.28) 0%, rgba(255,255,255,0.34) 26%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.28) 74%, rgba(0,0,0,0.28) 100%)',
              }}
            />
            <div
              className="absolute left-[29%] top-1 bottom-0 w-[1.5px] opacity-40"
              style={{
                background: 'linear-gradient(180deg, rgba(255,255,255,0.7), rgba(0,0,0,0.5))',
                transform: 'rotate(-8deg)',
              }}
            />
            <div
              className="absolute right-[29%] top-1 bottom-0 w-[1.5px] opacity-40"
              style={{
                background: 'linear-gradient(180deg, rgba(255,255,255,0.7), rgba(0,0,0,0.5))',
                transform: 'rotate(8deg)',
              }}
            />
            {profile.isGClass && (
              <>
                <div className="absolute left-[18%] top-2.5 w-4 h-2.5 rounded-sm bg-amber-400 border border-slate-900 shadow" />
                <div className="absolute right-[18%] top-2.5 w-4 h-2.5 rounded-sm bg-amber-400 border border-slate-900 shadow" />
              </>
            )}
            <div className="absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-black/80 to-transparent" />
          </div>
        </div>
      </div>
    );
  }

  const headlinerHeightPx = Math.max(
    8,
    Math.round(18 - pDeg * 0.75 - hOff * 0.95 + Math.max(0, dOff) * 0.9)
  );
  const aPillarWidthFactor = Math.max(0.75, Math.min(1.25, 1 + dOff * 0.035));

  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none overflow-hidden">
      {/* Subtle windshield glass sheen (zero central road obstruction) */}
      <div
        className="absolute inset-x-0 top-0 pointer-events-none"
        style={{
          bottom: `${cowlAnchorBottomPx + hoodHeightPx}px`,
          background:
            'linear-gradient(128deg, rgba(224,242,254,0.035) 0%, rgba(255,255,255,0) 24%, rgba(255,255,255,0) 76%, rgba(186,230,253,0.025) 100%)',
        }}
      />

      {/* Windshield Glass Moisture Droplets (Rain / Snow) */}
      {hasGlassMoisture && (
        <div
          className="absolute inset-x-6 top-8 pointer-events-none transition-opacity duration-300"
          style={{
            bottom: `${cowlAnchorBottomPx + hoodHeightPx + 10}px`,
            opacity: glassDropOpacity,
          }}
        >
          {[
            [10, 14],
            [19, 30],
            [28, 12],
            [72, 16],
            [83, 30],
            [90, 18],
            [14, 58],
            [24, 68],
            [77, 56],
            [86, 70],
            [34, 78],
            [66, 78],
          ].map(([lp, tp], idx) => (
            <span
              key={idx}
              className="absolute rounded-full border border-white/30 bg-sky-200/20"
              style={{
                left: `${lp}%`,
                top: `${tp}%`,
                width: idx % 3 === 0 ? 4.5 : 3,
                height: idx % 3 === 0 ? 7 : 5,
              }}
            />
          ))}
        </div>
      )}

      {/* Matrix LED Night High-Beam Cone Enhancement on Windshield */}
      {isNight && adas.hasMatrixLed && (
        <div
          className="absolute inset-x-0 top-8 pointer-events-none"
          style={{
            bottom: `${cowlAnchorBottomPx + hoodHeightPx}px`,
            background:
              'radial-gradient(ellipse 68% 50% at 50% 68%, rgba(186,230,253,0.055) 0%, rgba(56,189,248,0.02) 45%, rgba(0,0,0,0) 78%)',
          }}
        />
      )}

      {/* Night Vision Thermal Targets */}
      {adas.hasNightVision && (isNight || nightVisionTargets.length > 0) && (
        <div
          className="absolute inset-x-12 top-12 pointer-events-none"
          style={{ bottom: `${cowlAnchorBottomPx + hoodHeightPx + 14}px` }}
        >
          {nightVisionTargets.slice(0, 4).map((t) => {
            const leftPct = Math.max(12, Math.min(88, 50 + t.relX * 34));
            const topPct = Math.max(18, Math.min(72, 66 - Math.min(1, t.distM / 180) * 38));
            return (
              <div
                key={t.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
              >
                <div className="w-9 h-9 rounded border-2 border-red-500 bg-red-500/20 shadow-[0_0_12px_rgba(239,68,68,0.8)] animate-pulse flex items-center justify-center">
                  <span className="text-[10px] font-mono font-black text-red-200">
                    {t.kind === 'animal' ? '🦌' : t.kind === 'pedestrian' ? '🚶' : '🚗'}
                  </span>
                </div>
                <span className="mt-0.5 rounded bg-red-950/90 border border-red-500 px-1.5 py-0.5 text-[8.5px] font-mono font-bold text-red-200 whitespace-nowrap shadow">
                  TERMO: {t.label} · {Math.round(t.distM)}m
                </span>
              </div>
            );
          })}
        </div>
      )}

      {renderTopDigitalCluster(true)}
      {/* Minimal Windshield Top HUD Alerts (ISA / Radar / FCW) when non-cockpit3D */}
      {!cockpit3DLayout && (fcwWarning || evasiveActive || popsBangsActive || (adas.hasIsaTsr && isOverSpeedLimit)) && (
        <div className="absolute left-1/2 -translate-x-1/2 top-14 z-25 flex items-center justify-center gap-1.5 px-2 py-0.5 rounded-full border border-white/10 bg-slate-950/78 backdrop-blur-xs shadow-md">
          {adas.hasIsaTsr && isOverSpeedLimit && (
            <div className="flex items-center gap-1">
              <span className="w-4 h-4 rounded-full bg-white border border-red-600 flex items-center justify-center shrink-0 ring-1 ring-red-500">
                <span className="font-mono text-[7px] font-black text-slate-950 leading-none">
                  {activeLimit}
                </span>
              </span>
              <span className="text-[8.5px] font-mono font-bold text-red-400 whitespace-nowrap">
                +{Math.round(Math.abs(speedKmh) - activeLimit)} km/h
              </span>
            </div>
          )}
          {popsBangsActive && (
            <span className="text-[8px] font-mono font-bold text-amber-300">💥 Pops</span>
          )}
          {(fcwWarning || evasiveActive) && (
            <span className="text-[8.5px] font-mono font-black text-white bg-red-600 rounded px-1.5 py-0.5 animate-pulse">
              {evasiveActive ? '⚠️ Omijanie' : '⚠️ Hamowanie'}
            </span>
          )}
        </div>
      )}

      {/* Top Headliner (Podsufitka) & Realistic Angled A-Pillars */}
      <div
        className="absolute inset-x-0 top-0 transition-all duration-100"
        style={{
          height: `${headlinerHeightPx}px`,
          background:
            'linear-gradient(180deg, #070a0f 0%, rgba(12,16,24,0.72) 68%, rgba(12,16,24,0) 100%)',
        }}
      />
      <div
        className="absolute top-0 left-0 transition-all duration-100"
        style={{
          width: `${Math.round(24 * aPillarWidthFactor)}px`,
          bottom: `${cowlAnchorBottomPx - 8}px`,
          background: 'linear-gradient(108deg, #090c12 0%, #141a25 56%, rgba(20,26,37,0) 100%)',
          clipPath: 'polygon(0 0, 100% 0, 40% 100%, 0 100%)',
        }}
      />
      <div
        className="absolute top-0 right-0 transition-all duration-100"
        style={{
          width: `${Math.round(24 * aPillarWidthFactor)}px`,
          bottom: `${cowlAnchorBottomPx - 8}px`,
          background: 'linear-gradient(252deg, #090c12 0%, #141a25 56%, rgba(20,26,37,0) 100%)',
          clipPath: 'polygon(0 0, 100% 0, 100% 100%, 60% 100%)',
        }}
      />

      {/* Live Interior Rear-View Mirror + eCall SOS anchored inside top headliner */}
      {(() => {
        const mc = resolvedScenery.mirrors?.center;
        const useCustomMirrors = Boolean(resolvedScenery.mirrorsCustomized);
        if (useCustomMirrors && mc?.enabled === false) return null;
        return (
          <div
            className={`absolute flex flex-col items-center transition-all duration-100 z-25 ${
              useCustomMirrors ? '' : 'left-1/2 -translate-x-1/2'
            }`}
            style={
              useCustomMirrors && mc
                ? {
                    left: `${mc.xPct ?? 50}%`,
                    top: `${mc.yPct ?? 10}%`,
                    transform: `translate(-50%, -50%) scale(${Math.max(0.55, Math.min(1.85, (mc.scalePct ?? 100) / 100))})`,
                    transformOrigin: 'center center',
                  }
                : { top: `${Math.max(1, Math.round(headlinerHeightPx - 14))}px` }
            }
          >
            <div className="w-3 h-1.5 bg-slate-900/95 border-x border-slate-700/70" />
            <div className="relative w-36 sm:w-48 h-9 sm:h-11 rounded-2xl border-2 border-slate-600/90 bg-slate-950 shadow-2xl overflow-hidden flex items-center justify-center p-[2px]">
              <canvas
                ref={centerMirrorCanvasRef}
                className="w-full h-full rounded-[11px] block"
                style={{
                  background: isNight
                    ? 'linear-gradient(180deg, #0f172a 0%, #1e293b 48%, #020617 50%, #0b1120 100%)'
                    : 'linear-gradient(180deg, #60a5fa 0%, #93c5fd 46%, #334155 48%, #1e293b 100%)',
                }}
              />
              {policeBehind && (
                <div className="absolute inset-0 flex items-center justify-between px-3 pointer-events-none">
                  <span className="w-2 h-1.5 rounded-full bg-blue-500/95 animate-ping" />
                  <span className="w-2 h-1.5 rounded-full bg-red-500/95 animate-pulse" />
                </div>
              )}
              {adas.hasEcall112 && (
                <span className="absolute right-1.5 top-1 rounded bg-red-600/90 px-1 text-[5px] font-mono font-black text-white">
                  SOS
                </span>
              )}
            </div>
          </div>
        );
      })()}

      {/* Live Left Side Wing Mirror (Always visible on mobile & desktop) */}
      {(() => {
        const ml = resolvedScenery.mirrors?.left;
        const useCustomMirrors = Boolean(resolvedScenery.mirrorsCustomized);
        if (useCustomMirrors && ml?.enabled === false) return null;
        return (
          <div
            className={`flex absolute z-25 items-center ${
              useCustomMirrors ? '' : 'left-1 sm:left-2.5'
            }`}
            style={
              useCustomMirrors && ml
                ? {
                    left: `${ml.xPct ?? 10}%`,
                    top: `${ml.yPct ?? 46}%`,
                    transform: `translate(-50%, -50%) scale(${Math.max(0.55, Math.min(1.85, (ml.scalePct ?? 100) / 100))})`,
                    transformOrigin: 'center center',
                  }
                : { bottom: `${cowlAnchorBottomPx + 6}px` }
            }
          >
            <div
              className={`relative w-[82px] sm:w-[112px] h-[50px] sm:h-[62px] rounded-l-2xl rounded-r-lg border-2 bg-slate-950 shadow-2xl overflow-hidden p-[2px] ${
                adas.hasBsm && bsmLeft ? 'border-amber-400' : 'border-slate-600/90'
              }`}
            >
              <canvas
                ref={leftMirrorCanvasRef}
                className="w-full h-full rounded-l-xl rounded-r-md block"
                style={{
                  background: isNight
                    ? 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)'
                    : 'linear-gradient(180deg, #60a5fa 0%, #334155 100%)',
                }}
              />
              <span className="absolute top-0.5 left-1.5 text-[6px] font-mono font-black text-white/80 drop-shadow">
                L
              </span>
              {adas.hasBsm && (
                <span
                  className={`absolute bottom-0.5 left-1.5 text-[8px] leading-none ${
                    bsmLeft ? 'text-amber-400 animate-pulse' : 'text-slate-500/60'
                  }`}
                  title="Monitorowanie martwego pola (BSM)"
                >
                  ▲
                </span>
              )}
            </div>
            <div className="w-1.5 sm:w-2 h-3 bg-slate-800 border-y border-slate-600/80 -ml-[1px]" />
          </div>
        );
      })()}

      {/* Live Right Side Wing Mirror (Always visible on mobile & desktop) */}
      {(() => {
        const mr = resolvedScenery.mirrors?.right;
        const useCustomMirrors = Boolean(resolvedScenery.mirrorsCustomized);
        if (useCustomMirrors && mr?.enabled === false) return null;
        return (
          <div
            className={`flex absolute z-25 items-center ${
              useCustomMirrors ? '' : 'right-1 sm:right-2.5'
            }`}
            style={
              useCustomMirrors && mr
                ? {
                    left: `${mr.xPct ?? 90}%`,
                    top: `${mr.yPct ?? 46}%`,
                    transform: `translate(-50%, -50%) scale(${Math.max(0.55, Math.min(1.85, (mr.scalePct ?? 100) / 100))})`,
                    transformOrigin: 'center center',
                  }
                : { bottom: `${cowlAnchorBottomPx + 6}px` }
            }
          >
            <div className="w-1.5 sm:w-2 h-3 bg-slate-800 border-y border-slate-600/80 -mr-[1px]" />
            <div
              className={`relative w-[82px] sm:w-[112px] h-[50px] sm:h-[62px] rounded-r-2xl rounded-l-lg border-2 bg-slate-950 shadow-2xl overflow-hidden p-[2px] ${
                adas.hasBsm && bsmRight ? 'border-amber-400' : 'border-slate-600/90'
              }`}
            >
              <canvas
                ref={rightMirrorCanvasRef}
                className="w-full h-full rounded-r-xl rounded-l-md block"
                style={{
                  background: isNight
                    ? 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)'
                    : 'linear-gradient(180deg, #60a5fa 0%, #334155 100%)',
                }}
              />
              <span className="absolute top-0.5 right-1.5 text-[6px] font-mono font-black text-white/80 drop-shadow">
                P
              </span>
              {adas.hasBsm && (
                <span
                  className={`absolute bottom-0.5 right-1.5 text-[8px] leading-none ${
                    bsmRight ? 'text-amber-400 animate-pulse' : 'text-slate-500/60'
                  }`}
                  title="Monitorowanie martwego pola (BSM)"
                >
                  ▲
                </span>
              )}
            </div>
          </div>
        );
      })()}

      {/* Direct quick button to enter live drag-and-resize layout editor in built-in cockpit */}
      {onOpenLayoutEditor && !isMordExam && !layoutEditMode && (
        <button
          type="button"
          onClick={onOpenLayoutEditor}
          title="Konfiguruj rozmiary i pozycje elementów bezpośrednio w kokpicie"
          className="pointer-events-auto absolute top-2 right-2 z-30 h-7 px-2.5 rounded-lg border border-emerald-400/50 bg-slate-950/82 hover:bg-emerald-950/90 text-emerald-200 text-[10px] font-bold backdrop-blur-md shadow-lg cursor-pointer"
        >
          Układ kokpitu
        </button>
      )}

      {/* REALISTIC PERSPECTIVE PAINTED FRONT HOOD (MASKA) + WINDSHIELD WIPERS AT COWL */}
      <div
        className="absolute inset-x-0 pointer-events-none transition-all duration-100"
        style={{
          bottom: `${cowlAnchorBottomPx}px`,
          height: `${hoodHeightPx + 14}px`,
        }}
      >
        {/* Hood Surface extending forward in perspective with curved front nose */}
        <div
          className="absolute inset-x-0 bottom-0 border-t-[1.5px] border-white/35 shadow-[0_-6px_18px_rgba(0,0,0,0.55)]"
          style={{
            height: `${hoodHeightPx}px`,
            background: hoodSurfaceGradient,
            clipPath: isLongHood
              ? 'polygon(1% 100%, 11% 10%, 28% 0%, 72% 0%, 89% 10%, 99% 100%)'
              : 'polygon(2% 100%, 13% 14%, 34% 2%, 66% 2%, 87% 14%, 98% 100%)',
          }}
        >
          {/* Specular sky / streetlight reflection sheen across hood */}
          <div
            className="w-full h-full"
            style={{
              background: isNight
                ? 'linear-gradient(90deg, rgba(0,0,0,0.48) 0%, rgba(255,255,255,0.2) 24%, rgba(255,255,255,0.04) 50%, rgba(255,255,255,0.18) 76%, rgba(0,0,0,0.48) 100%)'
                : 'linear-gradient(90deg, rgba(0,0,0,0.32) 0%, rgba(255,255,255,0.34) 26%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.3) 74%, rgba(0,0,0,0.32) 100%)',
            }}
          />
          {/* Subtle hood body creases */}
          <div
            className="absolute left-[26%] top-0.5 bottom-0 w-[1.5px] opacity-40"
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,0.85), rgba(0,0,0,0.45))',
              transform: 'rotate(-9deg)',
            }}
          />
          <div
            className="absolute right-[26%] top-0.5 bottom-0 w-[1.5px] opacity-40"
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,0.85), rgba(0,0,0,0.45))',
              transform: 'rotate(9deg)',
            }}
          />
          {profile.isGClass && (
            <>
              <div className="absolute left-[18%] top-1.5 w-3.5 h-2 rounded-sm bg-amber-400 border border-slate-900" />
              <div className="absolute right-[18%] top-1.5 w-3.5 h-2 rounded-sm bg-amber-400 border border-slate-900" />
            </>
          )}
          {/* Dark windshield cowl recess right behind dash */}
          <div className="absolute inset-x-0 bottom-0 h-2.5 bg-gradient-to-t from-[#05070c] via-[#070a10]/80 to-transparent" />
        </div>

        {/* Windshield Cowl + Dual Articulated Wipers resting right above dashboard */}
        <div className="absolute inset-x-0 bottom-0 h-14 overflow-hidden">
          <div
            className="absolute left-[20%] bottom-0.5 w-[32%] max-w-[205px] h-1.5 origin-left"
            style={{ transform: `rotate(${-1.5 - wiperArmDeg}deg)` }}
          >
            <div className="w-full h-[2.5px] rounded-full bg-slate-950/90 border-t border-slate-500/60" />
          </div>
          <div
            className="absolute left-[54%] bottom-0.5 w-[31%] max-w-[195px] h-1.5 origin-left"
            style={{ transform: `rotate(${-1.5 - wiperArmDeg * 0.94}deg)` }}
          >
            <div className="w-full h-[2.5px] rounded-full bg-slate-950/90 border-t border-slate-500/60" />
          </div>
        </div>
      </div>

      {/* Sport Chrono Stopwatch on top of Porsche Dashboard */}
      {profile.key === 'porsche' && (
        <div
          className="hidden sm:flex absolute left-1/2 -translate-x-1/2 w-10 h-10 rounded-full border-2 border-slate-600 bg-slate-950 items-center justify-center shadow-lg z-25"
          style={{ bottom: `${cowlAnchorBottomPx - 4}px` }}
        >
          <div className="w-7 h-7 rounded-full border border-amber-400/70 flex items-center justify-center relative">
            <div className="w-0.5 h-2.5 bg-red-500 origin-bottom -translate-y-1 rotate-45" />
            <span className="absolute bottom-0.5 text-[4.5px] font-mono text-amber-300">CHRONO</span>
          </div>
        </div>
      )}

      {/* Opaque Under-Dash & Footwell Backdrop Panel (strictly BEHIND dashboard & wheel — never covers cockpit) */}
      <div
        data-under-dash-backdrop="builtin"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] border-t shadow-[0_-10px_28px_rgba(0,0,0,0.68)] transition-colors duration-200"
        style={{
          height: `${Math.max(96, Math.round(scaledDashTopFromBottomPx - 14))}px`,
          borderTopLeftRadius: '38% 22px',
          borderTopRightRadius: '38% 22px',
          ...underDashBackdropCss,
        }}
      />

      {/* MAIN REALISTIC FULL-PROPORTION DASHBOARD (Scaled smoothly 1:1 without stretching) */}
      <div
        className="absolute inset-x-0 bottom-0 z-10 border-t-2 border-slate-700/85 shadow-[0_-18px_42px_rgba(0,0,0,0.86)] transition-transform duration-100"
        style={{
          height: `${dashBaseHeightPx}px`,
          transform: (() => {
            const bd = resolvedScenery.builtInCockpit?.dash;
            if (bd?.customized) {
              return `translate(${bd.xPct ?? 0}%, ${bd.yPct ?? 0}%) translateY(${dashShiftY}px) scale(${(dashScale * Math.max(0.6, Math.min(1.4, (bd.scalePct ?? 100) / 100))).toFixed(3)})`;
            }
            return `translateY(${dashShiftY}px) scale(${dashScale})`;
          })(),
          transformOrigin: 'bottom center',
          background:
            'linear-gradient(180deg, #1b212d 0%, #121721 24%, #0a0d14 72%, #05070b 100%)',
          borderTopLeftRadius: '42% 18px',
          borderTopRightRadius: '42% 18px',
        }}
      >
        {/* Top Soft-Touch Dash Stitching & Specular Rim */}
        <div
          className="absolute inset-x-8 top-1.5 h-[1px] opacity-35"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.5) 20%, rgba(255,255,255,0.2) 50%, rgba(255,255,255,0.5) 80%, transparent 100%)',
          }}
        />

        {/* Ambient Interior Light Strip(s) (Built-in 3D Cockpit — realistic OEM recessed fiber-optic glow, gradients & pulse modes synced with user zones) */}
        {(ambientCaps.hasAmbientLighting
          ? activeAmbientConfig?.enabled !== false
          : profile.isDigital ||
            profile.key === 'mercedes' ||
            profile.isGti ||
            profile.isGolfR ||
            effectiveAmbientHex) && (
          <>
            {activeAmbientConfig
              ? activeAmbientConfig.zones
                  .filter((z) => z.enabled)
                  .map((zone) => (
                    <RealisticAmbientLedStrip
                      key={zone.id}
                      zone={zone}
                      colorHex={activeAmbientConfig.colorHex || profile.ambientHex}
                      colorMode={activeAmbientConfig.colorMode}
                      secondaryColorHex={activeAmbientConfig.secondaryColorHex}
                      tertiaryColorHex={activeAmbientConfig.tertiaryColorHex}
                      mode={effectiveAmbientTime?.mode ?? activeAmbientConfig.mode}
                      pulseSpeedPct={
                        effectiveAmbientTime?.pulseSpeedPct ?? activeAmbientConfig.pulseSpeedPct
                      }
                      rpmRatio={rpmRatio}
                      brightnessPct={
                        effectiveAmbientTime?.brightnessPct ??
                        activeAmbientConfig.brightnessPct ??
                        85
                      }
                      isNight={resolvedLightingPhase !== 'day'}
                    />
                  ))
              : (
                  <RealisticAmbientLedStrip
                    zone={{
                      id: 'dash_upper',
                      label: 'Deska górna',
                      enabled: true,
                      xPct: 50,
                      yPct: 12,
                      widthPct: 76,
                      angleDeg: 0,
                    }}
                    colorHex={profile.ambientHex}
                    brightnessPct={isNight ? 80 : 55}
                    isNight={isNight}
                  />
                )}
          </>
        )}

        {/* GTI Iconic Clark Plaid Dash Accent */}
        {profile.isGti && (
          <div
            className="hidden sm:block absolute right-10 top-3.5 w-36 h-2.5 rounded-sm border border-red-600/60 opacity-90"
            style={{
              backgroundImage:
                'repeating-linear-gradient(45deg, #111827 0 6px, #374151 6px 10px, #dc2626 10px 12px, #f8fafc 12px 13px)',
            }}
          />
        )}

        {/* Lower Leather Upholstery Trim */}
        <div
          className="absolute inset-x-0 bottom-0 h-7 opacity-45 border-t border-white/10"
          style={{ backgroundColor: interiorLeather }}
        />

        {/* Interior Full-Width Layout: Driver Cluster + Wheel | Center MMI & Climate | Right Passenger Dash */}
        <div className="relative h-full max-w-5xl mx-auto px-1.5 sm:px-6 pt-2 pb-1 flex items-end gap-1 sm:gap-3">
          {/* LEFT ZONE (Driver Outer Vent + Unobstructed Cluster + Steering Wheel): 57% mobile, 50% sm+ */}
          <div className="w-[57%] sm:w-[50%] relative h-full flex flex-col items-center justify-between pt-0.5">
            {/* Under-Steering-Wheel Recessed Backing Panel (fills empty space behind spokes & wheel hub) */}
            <div
              data-under-wheel-backdrop="builtin"
              className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 ml-1.5 sm:ml-2 w-[166px] sm:w-[206px] h-[98px] sm:h-[114px] rounded-t-[44%] border-t border-x z-[1] opacity-95 shadow-inner transition-colors duration-200"
              style={underDashBackdropCss}
            />
            {/* Driver Left Air Vent + Light Switch (Visible even on compact portrait phones) */}
            <div className="flex flex-col items-center gap-1 absolute left-0 top-2.5 z-0 opacity-90">
              <div className="w-5 sm:w-7 h-4 sm:h-5 rounded border border-slate-700/85 bg-[#090c12] flex flex-col justify-evenly px-0.5 sm:px-1">
                <div className="h-[1px] bg-slate-600" />
                <div className="h-[1px] bg-slate-600" />
                <div className="h-[1px] bg-slate-600" />
              </div>
              {onCycleHeadlights && (
                <button
                  type="button"
                  onClick={onCycleHeadlights}
                  title="Przełącz światła"
                  className={`pointer-events-auto w-4.5 h-4.5 sm:w-5 sm:h-5 rounded-full border flex items-center justify-center text-[5.5px] font-mono font-bold cursor-pointer ${
                    headlightsMode !== 'off'
                      ? 'border-emerald-400/80 bg-emerald-950 text-emerald-300'
                      : 'border-slate-600 bg-slate-900 text-slate-400'
                  }`}
                >
                  {headlightsMode === 'low' ? '💡' : headlightsMode === 'drl' ? 'DRL' : '0'}
                </button>
              )}
            </div>

            {/* Instrument Cluster Hood & Readable Gauges (Planted cleanly above steering wheel hub) */}
            <div
              className={`relative ml-3 sm:ml-4 w-[calc(100%-14px)] max-w-[218px] sm:max-w-[276px] px-1.5 sm:px-2.5 py-1 rounded-t-3xl rounded-b-xl border-2 shadow-inner z-10 ${
                profile.key === 'alfa' || profile.key === 'ferrari'
                  ? 'border-red-900/75 bg-[#07090e]'
                  : 'border-slate-700/85 bg-[#060910]'
              }`}
              style={(() => {
                const bc = resolvedScenery.builtInCockpit?.cluster;
                const base = { boxShadow: 'inset 0 10px 24px rgba(0,0,0,0.92)' };
                if (bc?.customized) {
                  return {
                    ...base,
                    transform: `translate(${((bc.xPct ?? 31) - 31).toFixed(1)}vw, ${((bc.yPct ?? 70) - 70).toFixed(1)}vh) scale(${Math.max(0.5, Math.min(1.8, (bc.scalePct ?? 100) / 100)).toFixed(3)})`,
                    transformOrigin: 'center center',
                  };
                }
                return base;
              })()}
            >
              {/* Tell-tales Top Strip */}
              <div className="flex items-center justify-between gap-1 mb-0.5 pb-0.5 border-b border-slate-800/80">
                <div className="flex items-center gap-1 flex-wrap">
                  {adas.hasIsaTsr && (
                    <span
                      className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-white border border-red-600 font-mono text-[6px] font-black text-slate-950 ${
                        isOverSpeedLimit ? 'ring-1 ring-red-500' : ''
                      }`}
                    >
                      {activeLimit}
                    </span>
                  )}
                  {adas.hasLaneAssist && (
                    <span className="rounded bg-emerald-500/20 border border-emerald-500/40 px-1 text-[6px] font-mono font-bold text-emerald-300">
                      LKA
                    </span>
                  )}
                  {exhaustFlapsOpen && (
                    <span className="rounded bg-orange-500/25 border border-orange-400/60 px-1 text-[6px] font-mono font-bold text-orange-300">
                      KLAPY
                    </span>
                  )}
                  {modeDisplayLabel && (
                    <span
                      className="hidden sm:inline rounded px-1 text-[6px] font-mono font-bold"
                      style={{
                        color: profile.ambientHex,
                        backgroundColor: 'rgba(15,23,42,0.85)',
                      }}
                    >
                      {modeDisplayLabel}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 text-[6.5px] font-mono tabular-nums text-slate-300 shrink-0">
                  {isFuelReserve && (
                    <span
                      className={`rounded px-1 text-[5.5px] font-black uppercase tracking-wide ${
                        isFuelEmpty
                          ? 'bg-rose-600 text-white animate-pulse'
                          : 'bg-amber-500 text-slate-950 animate-pulse'
                      }`}
                    >
                      {isFuelEmpty ? 'BRAK PALIWA' : 'REZERWA'}
                    </span>
                  )}
                  <span
                    className={
                      isFuelEmpty
                        ? 'text-rose-400 font-black animate-pulse'
                        : isFuelReserve
                          ? 'text-amber-300 font-black'
                          : 'text-emerald-400'
                    }
                  >
                    ⛽ {Math.round(clampedFuelPct)}%
                  </span>
                  <span className={engineTempC > 106 ? 'text-rose-400 font-bold' : ''}>
                    {Math.round(engineTempC)}°C
                  </span>
                  {onToggleSeatbelt && (
                    <button
                      type="button"
                      onClick={onToggleSeatbelt}
                      title={
                        seatbeltFastened
                          ? 'Pasy zapięte [G]'
                          : 'Kontrolka niezapiętych pasów! Kliknij lub naciśnij [G]'
                      }
                      className={`pointer-events-auto inline-flex items-center gap-0.5 rounded px-1 py-[1px] border text-[6px] font-black cursor-pointer ${
                        seatbeltAction
                          ? 'border-amber-400 bg-amber-950 text-amber-200'
                          : seatbeltFastened
                            ? 'border-emerald-500/60 bg-emerald-950/90 text-emerald-300'
                            : 'border-rose-500 bg-rose-950 text-rose-300 animate-pulse'
                      }`}
                    >
                      <svg viewBox="0 0 24 24" className="w-2.5 h-2.5 fill-current shrink-0" aria-hidden="true">
                        <circle cx="12" cy="5.2" r="2.3" />
                        <path d="M6.2 17.5 17.2 8.2l1.4 1.6-11 9.3-1.4-1.6z" />
                      </svg>
                      <span>{seatbeltAction ? `${seatbeltProgressPct}%` : seatbeltFastened ? 'ON' : 'PAS'}</span>
                    </button>
                  )}
                </div>
              </div>

              {dashWarnings.length > 0 && (
                <DashboardWarningLightsStrip
                  warnings={dashWarnings}
                  compact
                  onClickFuel={onCallRoadsideFuel}
                  className="mb-0.5"
                />
              )}

              {/* Brand Gauge Cluster */}
              {profile.key === 'porsche' || profile.key === 'ferrari' ? (
                <div className="flex items-center justify-center gap-1">
                  <AnalogDial
                    value={Math.abs(speedKmh)}
                    max={320}
                    label="KM/H"
                    unit="km/h"
                    needleHex="#f8fafc"
                    size={42}
                    redlineFrom={0.95}
                  />
                  <AnalogDial
                    value={rpm / 100}
                    max={maxRpm / 100}
                    label={profile.key === 'ferrari' ? 'FERRARI' : 'PORSCHE'}
                    unit="x100"
                    needleHex="#ef4444"
                    size={52}
                    redlineFrom={0.84}
                    dialBg={
                      profile.key === 'ferrari' || profile.isPerformance ? '#422006' : '#090d16'
                    }
                  />
                  <FuelNeedleDial fuelPct={clampedFuelPct} size={36} isElectric={isElectricVeh} />
                  <div className="flex flex-col items-center justify-center px-1 py-1 rounded-lg border border-slate-700 bg-slate-950 text-center">
                    <span className="font-mono text-xs font-black text-amber-400">{gear}</span>
                    <span className="font-mono text-[8px] text-slate-300 tabular-nums">
                      {Math.round(Math.abs(speedKmh))}
                    </span>
                  </div>
                </div>
              ) : profile.isDigital ? (
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between text-[7px] font-mono text-slate-400">
                    <span className="truncate font-bold" style={{ color: profile.ambientHex }}>
                      {profile.clusterLabel}
                    </span>
                    <span className="tabular-nums text-slate-400">
                      {totalOdo.toLocaleString('pl-PL')} km
                    </span>
                  </div>

                  {/* RPM Digital Bar */}
                  <div className="h-1.5 w-full rounded-sm bg-slate-900 border border-slate-800 overflow-hidden flex gap-0.5 p-[1px]">
                    {Array.from({ length: 18 }).map((_, i) => {
                      const active = i / 18 <= rpmRatio;
                      const isRed = i >= 15;
                      return (
                        <div
                          key={i}
                          className="flex-1 rounded-[1px]"
                          style={{
                            backgroundColor: active
                              ? isRed
                                ? '#ef4444'
                                : profile.ambientHex
                              : '#1e293b',
                          }}
                        />
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-1 pt-0.5">
                    <div className="text-left min-w-[36px]">
                      <p className="text-[5.5px] text-slate-400 uppercase">Obroty</p>
                      <p className="font-mono text-[9.5px] font-bold text-slate-200 tabular-nums">
                        {Math.round(engineRunning ? rpm : 0)}
                      </p>
                    </div>
                    <div className="text-center">
                      <p
                        className={`font-mono text-lg sm:text-xl font-black leading-none tabular-nums ${
                          isOverSpeedLimit ? 'text-rose-400' : 'text-white'
                        }`}
                      >
                        {Math.round(Math.abs(speedKmh))}
                      </p>
                      <p className="text-[5.5px] text-slate-400 uppercase">
                        km/h {speedKmh < -0.5 ? '(R)' : ''}
                      </p>
                    </div>
                    <FuelNeedleDial fuelPct={clampedFuelPct} size={34} isElectric={isElectricVeh} />
                    <div className="text-right min-w-[24px]">
                      <p className="text-[5.5px] text-slate-400 uppercase">Bieg</p>
                      <p
                        className="font-mono text-xs sm:text-sm font-black leading-none tabular-nums"
                        style={{ color: profile.accentHex }}
                      >
                        {gear}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-1">
                  <AnalogDial
                    value={rpm / 100}
                    max={maxRpm / 100}
                    label="RPM"
                    unit="x100"
                    needleHex={profile.key === 'bmw' ? '#f97316' : '#ef4444'}
                    size={42}
                    redlineFrom={0.82}
                  />
                  <div className="flex-1 rounded-md border border-slate-700/80 bg-[#0b1019] px-1 py-0.5 text-center space-y-0.5 min-w-0">
                    <p
                      className={`font-mono text-[12px] font-black leading-none tabular-nums ${
                        isOverSpeedLimit ? 'text-rose-400' : 'text-white'
                      }`}
                    >
                      {Math.round(Math.abs(speedKmh))}{' '}
                      <span className="text-[6px] font-normal text-slate-400">km/h</span>
                    </p>
                    <p
                      className="font-mono text-[9px] font-bold leading-none"
                      style={{ color: profile.accentHex }}
                    >
                      {gear}
                    </p>
                    <p className="font-mono text-[5.5px] text-slate-400 tabular-nums truncate">
                      {totalOdo.toLocaleString('pl-PL')} km
                    </p>
                  </div>
                  <FuelNeedleDial fuelPct={clampedFuelPct} size={34} isElectric={isElectricVeh} />
                  <AnalogDial
                    value={Math.abs(speedKmh)}
                    max={260}
                    label="KM/H"
                    unit="km/h"
                    needleHex={profile.key === 'bmw' ? '#f97316' : '#ef4444'}
                    size={42}
                    redlineFrom={0.95}
                  />
                </div>
              )}
            </div>

            {/* REALISTIC LEATHER STEERING WHEEL (Positioned cleanly below gauge readouts) */}
            <div
              className="relative z-20 -mt-5 sm:-mt-6 ml-3 sm:ml-4 w-[142px] sm:w-[172px] h-[88px] sm:h-[104px] flex items-center justify-center transition-transform duration-75"
              style={(() => {
                const bw = resolvedScenery.builtInCockpit?.wheel;
                if (bw?.customized) {
                  return {
                    transform: `translate(${((bw.xPct ?? 29) - 29).toFixed(1)}vw, ${((bw.yPct ?? 86) - 86).toFixed(1)}vh) scale(${Math.max(0.5, Math.min(1.85, (bw.scalePct ?? 100) / 100)).toFixed(3)}) rotate(${clampedSteer}deg)`,
                    transformOrigin: 'center center',
                  };
                }
                return { transform: `rotate(${clampedSteer}deg)` };
              })()}
            >
              <div
                className={`relative flex items-center justify-center w-[134px] sm:w-[164px] h-[134px] sm:h-[164px] translate-y-4 sm:translate-y-5 border-[10px] sm:border-[12px] border-[#141821] shadow-2xl ${
                  profile.flatBottomWheel ? 'rounded-[45%]' : 'rounded-full'
                }`}
                style={{
                  boxShadow: `inset 0 0 0 1.5px ${
                    profile.isPerformance ? profile.accentHex : 'rgba(148,163,184,0.28)'
                  }, 0 8px 22px rgba(0,0,0,0.88)`,
                }}
              >
                {/* 12 o'clock performance stripe */}
                {profile.isPerformance && (
                  <div
                    className="absolute -top-[11px] left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-xs"
                    style={{ backgroundColor: profile.accentHex }}
                  />
                )}

                {/* Sculpted leather thumb bolsters at 10 & 2 */}
                <div className="hidden sm:block absolute -left-[7px] top-[24%] w-2.5 h-6 rounded-full bg-[#1e2432] border border-slate-700/70" />
                <div className="hidden sm:block absolute -right-[7px] top-[24%] w-2.5 h-6 rounded-full bg-[#1e2432] border border-slate-700/70" />

                {/* Steering Wheel Multifunction Horizontal Spokes */}
                <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-4.5 bg-[#1b202c] border-y border-slate-700/80 flex items-center justify-between px-2">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                  </div>
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                  </div>
                </div>

                {/* Bottom Vertical Metallic Spoke */}
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6.5 h-10 bg-gradient-to-b from-[#1e2432] to-[#11151d] border-x border-slate-600/60 flex items-end justify-center pb-1">
                  {profile.isGti && <span className="text-[6px] font-bold text-red-500">GTI</span>}
                  {profile.isGolfR && (
                    <span className="text-[7px] font-black text-blue-400">R</span>
                  )}
                  {profile.key === 'bmw' && profile.isPerformance && (
                    <div className="flex h-1 w-4 overflow-hidden rounded-xs">
                      <span className="flex-1 bg-sky-400" />
                      <span className="flex-1 bg-blue-700" />
                      <span className="flex-1 bg-red-600" />
                    </div>
                  )}
                </div>

                {/* Center Airbag Hub & Brand Emblem */}
                <div className="relative z-10 w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-[#10141c] border-2 border-slate-600/80 flex items-center justify-center shadow-lg">
                  <BrandSteeringEmblem brandKey={profile.key} isMustang={profile.isMustang} />
                </div>
              </div>
            </div>

            {/* Keyless START/STOP ENGINE button */}
            {onToggleEngine && (
              <button
                type="button"
                onClick={onToggleEngine}
                className={`pointer-events-auto absolute right-0.5 bottom-12 sm:bottom-10 z-30 w-6.5 h-6.5 sm:w-7.5 sm:h-7.5 rounded-full border-2 flex flex-col items-center justify-center shadow-lg transition-transform active:scale-95 cursor-pointer ${
                  engineRunning
                    ? 'border-emerald-400 bg-slate-900 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.45)]'
                    : 'border-red-500 bg-red-950/95 text-red-200'
                }`}
                title="Przycisk Keyless START / STOP ENGINE"
              >
                <span className="text-[4.5px] font-mono font-black leading-none">START</span>
                <span className="text-[4px] font-mono leading-none mt-0.5">STOP</span>
              </button>
            )}
          </div>

          {/* CENTER CONSOLE (Air Vents + Brand MMI Display + P/R/N/D/S Strip + Climate): 37% mobile, 33% sm+ */}
          <div className="w-[37%] sm:w-[33%] h-full flex flex-col justify-between pb-8 sm:pb-5 pt-0.5">
            {profile.key === 'mini' ? (
              <div className="flex flex-col items-center justify-center my-auto gap-1">
                <div
                  onClick={onOpenInfotainment}
                  className="pointer-events-auto cursor-pointer w-22 h-22 sm:w-26 sm:h-26 p-2 rounded-full border-4 bg-[#070b12] flex flex-col items-center justify-center text-center shadow-xl hover:brightness-110"
                  style={{ borderColor: profile.ambientHex }}
                >
                  <p className="text-[6.5px] uppercase tracking-wider text-amber-300 font-semibold">
                    MINI NAV
                  </p>
                  <p className="text-[8.5px] font-semibold text-white truncate max-w-[74px]">
                    {destinationLabel}
                  </p>
                  <p className="font-mono text-[8.5px] text-emerald-400 tabular-nums mt-0.5">
                    {remainingKm !== null
                      ? `${remainingKm.toFixed(1)} km`
                      : `${distanceKm.toFixed(1)} km`}
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Top Center Air Vents + Hazard Red Triangle */}
                <div className="flex items-center gap-1">
                  <div className="flex-1 h-3.5 rounded border border-slate-700/80 bg-[#080b11] flex flex-col justify-evenly px-1">
                    <div className="h-[1px] bg-slate-600" />
                    <div className="h-[1px] bg-slate-600" />
                  </div>
                  <div className="w-4 h-3.5 rounded border border-slate-700 bg-slate-900 flex items-center justify-center shrink-0">
                    <span className="text-[7px] text-red-500 leading-none">△</span>
                  </div>
                  <div className="flex-1 h-3.5 rounded border border-slate-700/80 bg-[#080b11] flex flex-col justify-evenly px-1">
                    <div className="h-[1px] bg-slate-600" />
                    <div className="h-[1px] bg-slate-600" />
                  </div>
                </div>

                {/* Clickable Infotainment Display + Side P/R/N/D/S Indicator Column */}
                {resolvedScenery.mmiScreen?.enabled !== false && (
                <div
                  className={`rounded-xl border-2 bg-[#060a12] p-1 sm:p-1.5 shadow-lg flex items-stretch gap-1 ${
                    profile.key === 'bmw' ? '-skew-x-2 border-slate-600' : 'border-slate-700/90'
                  }`}
                  style={(() => {
                    const mmi = resolvedScenery.mmiScreen;
                    const isCustom =
                      mmi &&
                      (Math.abs((mmi.xPct ?? 58) - 58) >= 0.5 ||
                        Math.abs((mmi.yPct ?? 74) - 74) >= 0.5 ||
                        Math.abs((mmi.scalePct ?? 100) - 100) >= 0.5);
                    if (isCustom && mmi) {
                      return {
                        transform: `translate(${((mmi.xPct ?? 58) - 58).toFixed(1)}vw, ${((mmi.yPct ?? 74) - 74).toFixed(1)}vh) scale(${Math.max(0.5, Math.min(1.85, (mmi.scalePct ?? 100) / 100)).toFixed(3)})`,
                        transformOrigin: 'center center',
                      };
                    }
                    return undefined;
                  })()}
                >
                  <div
                    onClick={onOpenInfotainment}
                    className="pointer-events-auto cursor-pointer flex-1 min-w-0 flex flex-col justify-between hover:brightness-110"
                    title="Kliknij, aby otworzyć ekran systemu multimedialnego"
                  >
                    {crashAlert ? (
                      <div className="rounded-lg bg-rose-950/95 border border-rose-500/80 px-1.5 py-1.5 text-center animate-pulse my-auto">
                        <p className="text-[10px] sm:text-xs font-black tracking-widest text-rose-100 leading-none">
                          {crashAlert.title}
                        </p>
                        <p className="text-[6.5px] sm:text-[7.5px] font-semibold text-rose-200 mt-0.5 truncate">
                          {crashAlert.subtitle}
                        </p>
                        {crashAlert.immobilized && (
                          <p className="text-[6px] font-mono font-bold text-amber-300 mt-0.5 uppercase">
                            Jazda zablokowana
                          </p>
                        )}
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-[6px] font-mono text-slate-400 mb-0.5">
                          <span className="truncate font-bold" style={{ color: profile.ambientHex }}>
                            {car.config.brand}
                          </span>
                          <span className="text-cyan-300 shrink-0">MMI</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-slate-900 border border-slate-700 relative overflow-hidden shrink-0">
                            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-1.5 bg-slate-700" />
                            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-0.5 border-l border-dashed border-emerald-400" />
                            <div
                              className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: profile.ambientHex }}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[7.5px] sm:text-[9.5px] font-semibold text-white truncate">
                              {destinationLabel || roadLabel}
                            </p>
                            <p className="font-mono text-[7.5px] font-semibold text-emerald-400 tabular-nums">
                              {remainingKm !== null
                                ? `${remainingKm.toFixed(1)} km`
                                : `${distanceKm.toFixed(1)} km`}
                            </p>
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Sleek P/R/N/D/S Vertical Strip inside Infotainment Frame */}
                  {gearbox && (
                    <div className="pointer-events-auto flex flex-col justify-between border-l border-slate-800 pl-0.5 sm:pl-1 py-0.5 shrink-0">
                      {(['P', 'R', 'N', 'D', 'S'] as const).map((g) => {
                        const active = gearbox === g;
                        return (
                          <button
                            key={g}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectGearbox?.(g);
                            }}
                            className={`text-[7px] font-mono font-black leading-none px-1 py-[1px] rounded cursor-pointer transition ${
                              active
                                ? g === 'R'
                                  ? 'bg-rose-600 text-white'
                                  : g === 'S'
                                    ? 'bg-orange-500 text-white'
                                    : g === 'D'
                                      ? 'bg-sky-500 text-white'
                                      : 'bg-slate-200 text-slate-950'
                                : 'text-slate-500 hover:text-slate-200'
                            }`}
                          >
                            {g}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                )}

                {/* Lower Climate Control Strip (22.0° + AC rotary dials) */}
                <div className="flex items-center justify-between gap-1 px-1 py-0.5 rounded-lg border border-slate-800/90 bg-[#080b11]/95">
                  <span className="font-mono text-[7.5px] font-bold text-sky-300 tabular-nums">
                    22.0°
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="w-3.5 h-3.5 rounded-full border border-slate-600 bg-slate-900 flex items-center justify-center">
                      <span className="w-1.5 h-1.5 rounded-full border border-sky-400/60" />
                    </span>
                    <span className="w-3 h-3 rounded-full border border-slate-700 bg-slate-950" />
                    <span className="w-3.5 h-3.5 rounded-full border border-slate-600 bg-slate-900 flex items-center justify-center">
                      <span className="w-1.5 h-1.5 rounded-full border border-amber-400/60" />
                    </span>
                  </div>
                  <span className="text-[6.5px] font-mono text-slate-400">AUTO</span>
                </div>
              </>
            )}
          </div>

          {/* RIGHT ZONE (Passenger Seat Companion / Air Vent & Dash Trim): 6% subtle edge on portrait mobile, 17% full on sm+ */}
          <div className="relative w-[6%] sm:w-[17%] h-full flex flex-col justify-between pb-10 sm:pb-6 pt-1 overflow-hidden">
            <div className="h-3.5 rounded border border-slate-700/80 bg-[#080b11] flex flex-col justify-evenly px-1">
              <div className="h-[1px] bg-slate-600" />
              <div className="h-[1px] bg-slate-600" />
            </div>
            {passengerCompanion ? (
              <button
                type="button"
                onClick={onToggleCompanionMenu}
                className="pointer-events-auto hidden sm:flex flex-col justify-between rounded-lg border border-rose-400/60 bg-rose-950/75 hover:bg-rose-900/85 p-2 space-y-1 shadow-lg text-left cursor-pointer transition-colors"
                title={`Kliknij, aby otworzyć opcje: ${passengerCompanion.name}`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  {passengerCompanion.avatarUrl ? (
                    <img
                      src={passengerCompanion.avatarUrl}
                      alt={passengerCompanion.name}
                      className="w-6 h-6 rounded-md object-cover border border-rose-300/70 shrink-0"
                    />
                  ) : (
                    <div
                      className="w-6 h-6 rounded-md border border-rose-300/70 flex items-center justify-center text-[10px] shrink-0"
                      style={{ backgroundColor: passengerCompanion.shirtHex }}
                    >
                      ❤️
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-[8.5px] font-extrabold text-rose-100 truncate">
                      {passengerCompanion.name}
                    </p>
                    <p className="text-[7px] font-bold text-rose-300 truncate">
                      {passengerCompanion.excited ? '🔥 Podniecona · W aucie' : '🚗 Opcje · W pojeździe'}
                    </p>
                  </div>
                </div>
              </button>
            ) : (
              <div className="hidden sm:block rounded-lg border border-slate-700/70 bg-[#0d111a] p-2 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-semibold text-slate-200 truncate">
                    {car.config.trimName}
                  </span>
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-white/30 shrink-0"
                    style={{ backgroundColor: car.config.paintHex }}
                  />
                </div>
                <p className="font-mono text-[8px] text-slate-400">
                  {car.year} · {car.config.hp} KM
                </p>
                <div className="flex items-center gap-1.5 text-[8px] font-mono">
                  <span className={gasPressed ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                    GAZ
                  </span>
                  <span className="text-slate-600">/</span>
                  <span className={braking ? 'text-red-400 font-bold' : 'text-slate-500'}>HAM</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

