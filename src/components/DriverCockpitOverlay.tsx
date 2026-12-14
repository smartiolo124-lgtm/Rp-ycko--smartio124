import React, { useEffect, useRef } from 'react';
import { carHasFactoryDriveModes, getCarAdasCapabilities, OwnedCar } from '../game/cars';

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
  const b = car.config.brand.toLowerCase();
  const m = car.config.modelName.toLowerCase();
  const t = car.config.trimName.toLowerCase();
  const isPerformance = car.config.trimLevel >= 2;
  const isGti = b.includes('volkswagen') && (m.includes('gti') || t.includes('gti'));
  const isGolfR = b.includes('volkswagen') && (/\br\b/i.test(m) || /\br\b/i.test(t) || car.config.trimLevel === 3);
  const isGClass = b.includes('mercedes') && (car.config.bodyType === 'boxy_suv' || m.includes('klasa g') || m.includes('g63'));
  const isMustang = b.includes('ford') && m.includes('mustang');
  const isDigital = car.year >= 2019;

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
  let accentHex = car.config.interiorAccentHex || '#e2e8f0';
  let clusterLabel = `${car.config.brand} ${car.config.modelName}`;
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
}) => {
  const resolvedHasDriveModes = hasDriveModes ?? carHasFactoryDriveModes(car);
  const baseProfile = resolveCockpitProfile(car, driveMode, resolvedHasDriveModes);
  const profile = ambientHexOverride ? { ...baseProfile, ambientHex: ambientHexOverride } : baseProfile;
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
    if (!isOverSpeedLimit) return;
    const now = performance.now();
    if (now - lastIsaBeepRef.current < 3400) return;
    lastIsaBeepRef.current = now;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(1120, ctx.currentTime + 0.09);
      gain.gain.setValueAtTime(0.045, ctx.currentTime);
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

  // Responsive clamped camera geometry so zooming/moving never clips or stretches cockpit elements
  const zoomClamped = Math.max(0.75, Math.min(1.45, cameraZoom));
  const hOff = Math.max(-3.0, Math.min(4.5, cameraHeightOffset));
  const dOff = Math.max(-5.0, Math.min(6.0, cameraDistOffset));
  const pDeg = Math.max(-8.0, Math.min(10.0, cameraPitchDeg));

  const bodyType = car.config.bodyType || 'sedan';
  const isSuvOrTruck = bodyType === 'suv' || bodyType === 'boxy_suv' || bodyType === 'van' || Boolean(car.isTruckCatC);
  const isLongHood = bodyType === 'sports' || bodyType === 'supercar' || bodyType === 'coupe' || profile.isMustang;

  // In ZEWNĘTRZNY mode, render ONLY minimal windshield safety badges (player 3D vehicle is drawn on canvas)
  if (cameraViewMode === 'exterior') {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 select-none overflow-hidden">
        {(fcwWarning || evasiveActive || popsBangsActive) && (
          <div className="absolute left-1/2 -translate-x-1/2 top-12 z-25 flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-full border border-white/15 bg-slate-950/80 backdrop-blur-xs shadow-md">
            {popsBangsActive && <span className="text-[9px] font-mono font-bold text-amber-300">💥 Pops</span>}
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

  // Dashboard vertical shift + proportional scale (preserves 1:1 element aspect ratio)
  // Positive dOff = move back from dash (shows more lower console & wheel, slightly smaller); negative = closer
  const dashScale = Math.max(0.84, Math.min(1.16, 1.0 - dOff * 0.025 + (zoomClamped - 1) * 0.24));
  // Pitch up (-pDeg) lowers dash out of frame; pitch down (+pDeg) brings more dash & hood up
  const dashShiftY = Math.round(
    Math.max(-18, Math.min(44, 6 - pDeg * 2.1 + hOff * 3.0 + dOff * 1.4))
  );
  // Realistic painted front hood visibility above dashboard cowl (in px)
  const baseHoodVisiblePx = isSuvOrTruck ? 34 : isLongHood ? 40 : 28;
  const hoodHeightPx = Math.round(
    Math.max(
      14,
      Math.min(
        76,
        (baseHoodVisiblePx + hOff * 6.2 + pDeg * 2.4 - dOff * 1.8) * (0.88 + (zoomClamped - 1) * 0.35)
      )
    )
  );

  // MASKA (Hood Cam) dedicated height
  const hoodCamHeightPx = Math.round(
    Math.max(
      76,
      Math.min(196, (118 + hOff * 11 + pDeg * 5.2 - dOff * 4.5) * (0.9 + (zoomClamped - 1) * 0.32))
    )
  );

  const hoodSurfaceGradient = isNight
    ? `linear-gradient(180deg, ${car.config.paintHex}cc 0%, ${car.config.paintHex}99 45%, #090d16 100%)`
    : `linear-gradient(180deg, ${car.config.paintHex} 0%, ${car.config.paintHex}dd 65%, #111827 100%)`;

  // Render MASKA (Hood Camera) mode cleanly with zero dashboard clutter
  if (cameraViewMode === 'hood') {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 select-none overflow-hidden">
        {/* Moisture drops on lower glass */}
        {hasGlassMoisture && (
          <div
            className="absolute inset-x-4 top-8 bottom-36 pointer-events-none transition-opacity duration-300"
            style={{ opacity: glassDropOpacity * 0.7 }}
          >
            {[
              [12, 18], [26, 28], [74, 20], [88, 32], [20, 62], [80, 65],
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
          <div className="absolute left-1/2 -translate-x-1/2 top-11 z-25 flex items-center justify-center gap-1.5 px-2 py-0.5 rounded-full border border-white/10 bg-slate-950/75 backdrop-blur-xs shadow">
            {adas.hasIsaTsr && (isOverSpeedLimit || (fotoradarAheadM !== null && fotoradarAheadM <= 350)) && (
              <span className={`text-[8.5px] font-mono font-bold ${isOverSpeedLimit ? 'text-red-400' : 'text-emerald-300'}`}>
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
          <div className="relative w-full h-14 overflow-hidden">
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
            className="relative w-full flex-1 border-t border-white/25 shadow-[0_-12px_28px_rgba(0,0,0,0.65)]"
            style={{
              background: hoodSurfaceGradient,
              clipPath: isLongHood
                ? 'polygon(2% 100%, 15% 4%, 30% 0%, 70% 0%, 85% 4%, 98% 100%)'
                : 'polygon(3% 100%, 17% 6%, 83% 6%, 97% 100%)',
            }}
          >
            {/* Sky & streetlight reflection sheen */}
            <div
              className="absolute inset-0"
              style={{
                background: isNight
                  ? 'linear-gradient(90deg, rgba(0,0,0,0.42) 0%, rgba(255,255,255,0.16) 24%, rgba(255,255,255,0.03) 50%, rgba(255,255,255,0.14) 76%, rgba(0,0,0,0.42) 100%)'
                  : 'linear-gradient(90deg, rgba(0,0,0,0.28) 0%, rgba(255,255,255,0.34) 26%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.28) 74%, rgba(0,0,0,0.28) 100%)',
              }}
            />
            {/* Sculpted hood crease lines converging toward nose */}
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
            {/* Center hood emblem/crease & G-Class markers */}
            {profile.isGClass && (
              <>
                <div className="absolute left-[18%] top-2.5 w-4 h-2.5 rounded-sm bg-amber-400 border border-slate-900 shadow" />
                <div className="absolute right-[18%] top-2.5 w-4 h-2.5 rounded-sm bg-amber-400 border border-slate-900 shadow" />
              </>
            )}
            {/* Subtle cowl vent shadow near windshield base */}
            <div className="absolute inset-x-0 bottom-0 h-3 bg-gradient-to-t from-black/75 to-transparent" />
          </div>
        </div>
      </div>
    );
  }

  // Standard KOKPIT height (~174px mobile, ~194px desktop) before camera shift/scale
  const dashBaseHeightPx = cockpit3DLayout ? 174 : 158;
  const effectiveDashHeight = Math.max(120, dashBaseHeightPx - dashShiftY);
  const cowlAnchorBottomPx = Math.max(114, effectiveDashHeight - 4);

  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none overflow-hidden">
      {/* Subtle windshield glass sheen (zero central road obstruction) */}
      <div
        className="absolute inset-x-0 top-0 pointer-events-none"
        style={{
          bottom: `${cowlAnchorBottomPx + hoodHeightPx}px`,
          background:
            'linear-gradient(128deg, rgba(224,242,254,0.04) 0%, rgba(255,255,255,0) 24%, rgba(255,255,255,0) 76%, rgba(186,230,253,0.03) 100%)',
        }}
      />

      {/* Windshield Glass Moisture Droplets (Rain / Snow) */}
      {hasGlassMoisture && (
        <div
          className="absolute inset-x-6 top-6 pointer-events-none transition-opacity duration-300"
          style={{
            bottom: `${cowlAnchorBottomPx + hoodHeightPx + 10}px`,
            opacity: glassDropOpacity,
          }}
        >
          {[
            [10, 14], [19, 30], [28, 12], [72, 16], [83, 30], [90, 18],
            [14, 58], [24, 68], [77, 56], [86, 70], [34, 78], [66, 78],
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

      {/* Minimal Windshield Top HUD Alerts (ISA / Radar / FCW / Night Vision) */}
      {(fcwWarning || evasiveActive || popsBangsActive || (adas.hasIsaTsr && isOverSpeedLimit)) && (
        <div className="absolute left-1/2 -translate-x-1/2 top-9 z-25 flex items-center justify-center gap-1.5 px-2 py-0.5 rounded-full border border-white/10 bg-slate-950/78 backdrop-blur-xs shadow-md">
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

      {/* Top Headliner (Podsufitka) & Subtle Angled A-Pillars */}
      <div
        className="absolute inset-x-0 top-0"
        style={{
          height: `${Math.max(10, Math.round(16 - pDeg * 0.7 - hOff * 0.9))}px`,
          background:
            'linear-gradient(180deg, #090c12 0%, rgba(12,16,24,0.78) 65%, rgba(12,16,24,0) 100%)',
        }}
      />
      <div
        className="absolute top-0 left-0 w-7 sm:w-11"
        style={{
          bottom: `${cowlAnchorBottomPx - 8}px`,
          background: 'linear-gradient(108deg, #0b0e16 0%, #151b26 52%, rgba(21,27,38,0) 100%)',
          clipPath: 'polygon(0 0, 100% 0, 46% 100%, 0 100%)',
        }}
      />
      <div
        className="absolute top-0 right-0 w-7 sm:w-11"
        style={{
          bottom: `${cowlAnchorBottomPx - 8}px`,
          background: 'linear-gradient(252deg, #0b0e16 0%, #151b26 52%, rgba(21,27,38,0) 100%)',
          clipPath: 'polygon(0 0, 100% 0, 100% 100%, 54% 100%)',
        }}
      />

      {/* Compact Interior Rear-View Mirror + eCall SOS anchored subtly inside top headliner */}
      <div
        className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center opacity-90"
        style={{ top: `${Math.max(0, Math.round(2 - pDeg * 0.5))}px` }}
      >
        <div
          className="relative w-24 sm:w-32 h-5 sm:h-6 rounded-xl border-2 border-slate-800 bg-slate-950/92 shadow-lg overflow-hidden flex items-center justify-center px-1.5"
        >
          <div
            className="w-full h-3.5 sm:h-4 rounded-md opacity-90"
            style={{
              background: isNight
                ? 'linear-gradient(180deg, #0f172a 0%, #1e293b 48%, #020617 50%, #0b1120 100%)'
                : 'linear-gradient(180deg, #60a5fa 0%, #93c5fd 46%, #334155 48%, #1e293b 100%)',
            }}
          />
          {policeBehind && (
            <div className="absolute inset-0 flex items-center justify-center gap-2 pointer-events-none">
              <span className="w-2.5 h-1.5 rounded-full bg-blue-500/95 animate-ping" />
              <span className="w-2.5 h-1.5 rounded-full bg-red-500/95 animate-pulse" />
            </div>
          )}
          {adas.hasEcall112 && (
            <span className="absolute right-1.5 top-0.5 rounded bg-red-600/90 px-1 text-[5.5px] font-mono font-black text-white">
              SOS
            </span>
          )}
        </div>
      </div>

      {/* Compact Side Wing Mirrors with BSM Warning Indicators */}
      <div
        className="hidden sm:flex absolute left-1.5 w-11 h-7 rounded-l-2xl rounded-r-md border-2 border-slate-700/80 bg-slate-950/88 shadow-xl items-center justify-between px-1"
        style={{ bottom: `${cowlAnchorBottomPx + 6}px` }}
      >
        <div className="flex flex-col items-center">
          <span
            className={`text-[9px] leading-none ${
              adas.hasBsm && bsmLeft ? 'text-amber-400 animate-pulse' : 'text-slate-700'
            }`}
          >
            ▲
          </span>
          <span className="text-[6px] font-mono text-slate-400">BSM</span>
        </div>
        <span className={`text-[7px] font-mono font-bold ${adas.hasBsm && bsmLeft ? 'text-amber-300' : 'text-slate-500'}`}>
          {adas.hasBsm ? (bsmLeft ? 'AUTO!' : 'OK') : '—'}
        </span>
      </div>

      <div
        className="hidden sm:flex absolute right-1.5 w-11 h-7 rounded-r-2xl rounded-l-md border-2 border-slate-700/80 bg-slate-950/88 shadow-xl items-center justify-between px-1"
        style={{ bottom: `${cowlAnchorBottomPx + 6}px` }}
      >
        <span className={`text-[7px] font-mono font-bold ${adas.hasBsm && bsmRight ? 'text-amber-300' : 'text-slate-500'}`}>
          {adas.hasBsm ? (bsmRight ? 'AUTO!' : 'OK') : '—'}
        </span>
        <div className="flex flex-col items-center">
          <span
            className={`text-[9px] leading-none ${
              adas.hasBsm && bsmRight ? 'text-amber-400 animate-pulse' : 'text-slate-700'
            }`}
          >
            ▲
          </span>
          <span className="text-[6px] font-mono text-slate-400">BSM</span>
        </div>
      </div>

      {/* REALISTIC PERSPECTIVE PAINTED FRONT HOOD (MASKA) + WINDSHIELD WIPERS AT COWL */}
      <div
        className="absolute inset-x-0 pointer-events-none"
        style={{
          bottom: `${cowlAnchorBottomPx - 2}px`,
          height: `${hoodHeightPx + 14}px`,
        }}
      >
        {/* Hood Surface extending cleanly forward in perspective */}
        <div
          className="absolute inset-x-0 bottom-0 border-t border-white/25 shadow-[0_-4px_14px_rgba(0,0,0,0.5)]"
          style={{
            height: `${hoodHeightPx}px`,
            background: hoodSurfaceGradient,
            clipPath: isLongHood
              ? 'polygon(3% 100%, 14% 8%, 31% 0%, 69% 0%, 86% 8%, 97% 100%)'
              : 'polygon(4% 100%, 17% 12%, 83% 12%, 96% 100%)',
          }}
        >
          {/* Specular sky / streetlight sheen across hood curvature */}
          <div
            className="w-full h-full"
            style={{
              background: isNight
                ? 'linear-gradient(90deg, rgba(0,0,0,0.45) 0%, rgba(255,255,255,0.22) 26%, rgba(255,255,255,0.05) 50%, rgba(255,255,255,0.19) 74%, rgba(0,0,0,0.45) 100%)'
                : 'linear-gradient(90deg, rgba(0,0,0,0.3) 0%, rgba(255,255,255,0.34) 26%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.3) 74%, rgba(0,0,0,0.3) 100%)',
            }}
          />
          {/* Subtle hood body creases */}
          <div
            className="absolute left-[28%] top-0.5 bottom-0 w-[1.5px] opacity-35"
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,0.8), rgba(0,0,0,0.4))',
              transform: 'rotate(-7deg)',
            }}
          />
          <div
            className="absolute right-[28%] top-0.5 bottom-0 w-[1.5px] opacity-35"
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,0.8), rgba(0,0,0,0.4))',
              transform: 'rotate(7deg)',
            }}
          />
          {profile.isGClass && (
            <>
              <div className="absolute left-[19%] top-1.5 w-3.5 h-2 rounded-sm bg-amber-400 border border-slate-900" />
              <div className="absolute right-[19%] top-1.5 w-3.5 h-2 rounded-sm bg-amber-400 border border-slate-900" />
            </>
          )}
        </div>

        {/* Windshield Cowl + Dual Articulated Wipers resting right above dashboard */}
        <div className="absolute inset-x-0 bottom-0 h-16 overflow-hidden">
          <div
            className="absolute left-[22%] bottom-0.5 w-[31%] max-w-[205px] h-1.5 origin-left"
            style={{ transform: `rotate(${-1.5 - wiperArmDeg}deg)` }}
          >
            <div className="w-full h-[2.5px] rounded-full bg-slate-950/90 border-t border-slate-500/60" />
          </div>
          <div
            className="absolute left-[56%] bottom-0.5 w-[30%] max-w-[195px] h-1.5 origin-left"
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
          style={{ bottom: `${cowlAnchorBottomPx - 6}px` }}
        >
          <div className="w-7 h-7 rounded-full border border-amber-400/70 flex items-center justify-center relative">
            <div className="w-0.5 h-2.5 bg-red-500 origin-bottom -translate-y-1 rotate-45" />
            <span className="absolute bottom-0.5 text-[4.5px] font-mono text-amber-300">CHRONO</span>
          </div>
        </div>
      )}

      {/* MAIN REALISTIC FULL-PROPORTION DASHBOARD (Scaled smoothly without vertical squashing) */}
      <div
        className="absolute inset-x-0 bottom-0 border-t-2 border-slate-700/85 shadow-[0_-18px_42px_rgba(0,0,0,0.82)] transition-transform duration-100"
        style={{
          height: `${dashBaseHeightPx}px`,
          transform: `translateY(${dashShiftY}px) scale(${dashScale})`,
          transformOrigin: 'bottom center',
          background:
            'linear-gradient(180deg, #1b202b 0%, #12161f 28%, #0a0d14 78%, #05070b 100%)',
          borderTopLeftRadius: '44% 18px',
          borderTopRightRadius: '44% 18px',
        }}
      >
        {/* Top Soft-Touch Dash Stitching & Specular Rim */}
        <div
          className="absolute inset-x-10 top-1.5 h-[1px] opacity-35"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.5) 20%, rgba(255,255,255,0.2) 50%, rgba(255,255,255,0.5) 80%, transparent 100%)',
          }}
        />

        {/* Ambient Interior Light Strip */}
        {(profile.isDigital || profile.key === 'mercedes' || profile.isGti || profile.isGolfR || ambientHexOverride) && (
          <div
            className="absolute inset-x-8 top-2.5 h-[2.5px] rounded-full opacity-90 transition-colors duration-300"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${profile.ambientHex} 18%, ${profile.ambientHex} 82%, transparent 100%)`,
              boxShadow: `0 0 10px ${profile.ambientHex}`,
            }}
          />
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
          className="absolute inset-x-0 bottom-0 h-6 opacity-45 border-t border-white/10"
          style={{ backgroundColor: interiorLeather }}
        />

        {/* Interior Grid: Left Driver Gauges & Steering Wheel + Center Console & Climate + Right Passenger Trim */}
        <div className="relative h-full max-w-5xl mx-auto px-2 sm:px-6 pt-2.5 pb-1 grid grid-cols-12 items-end gap-1.5 sm:gap-3">
          {/* LEFT: DRIVER OUTER VENT + INSTRUMENT CLUSTER + STEERING WHEEL (7 cols mobile, 6 cols sm+) */}
          <div className="col-span-7 sm:col-span-6 relative h-full flex flex-col items-center justify-end">
            {/* Driver Left Air Vent + Light Switch (Subtle frame on far left) */}
            <div className="hidden xs:flex sm:flex flex-col items-center gap-1.5 absolute left-0 top-3 z-0 opacity-85">
              <div className="w-7 h-5 rounded border border-slate-700/80 bg-[#090c12] flex flex-col justify-evenly px-1">
                <div className="h-[1px] bg-slate-600" />
                <div className="h-[1px] bg-slate-600" />
                <div className="h-[1px] bg-slate-600" />
              </div>
              {onCycleHeadlights && (
                <button
                  type="button"
                  onClick={onCycleHeadlights}
                  title="Przełącz światła"
                  className={`pointer-events-auto w-5 h-5 rounded-full border flex items-center justify-center text-[6px] font-mono font-bold cursor-pointer ${
                    headlightsMode !== 'off'
                      ? 'border-emerald-400/80 bg-emerald-950 text-emerald-300'
                      : 'border-slate-600 bg-slate-900 text-slate-400'
                  }`}
                >
                  {headlightsMode === 'low' ? '💡' : headlightsMode === 'drl' ? 'DRL' : '0'}
                </button>
              )}
            </div>

            {/* Instrument Cluster Hood & Readable Gauges */}
            <div
              className={`relative w-full max-w-[238px] sm:max-w-[288px] px-2 sm:px-2.5 py-1.5 mb-auto rounded-t-3xl rounded-b-xl border-2 shadow-inner z-10 ${
                profile.key === 'alfa' || profile.key === 'ferrari'
                  ? 'border-red-900/75 bg-[#07090e]'
                  : 'border-slate-700/85 bg-[#060910]'
              }`}
              style={{ boxShadow: 'inset 0 10px 24px rgba(0,0,0,0.9)' }}
            >
              {/* Tell-tales Top Strip */}
              <div className="flex items-center justify-between gap-1 mb-1 pb-0.5 border-b border-slate-800/80">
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
                    <span className="rounded bg-emerald-500/20 border border-emerald-500/40 px-1 text-[6.5px] font-mono font-bold text-emerald-300">
                      LKA
                    </span>
                  )}
                  {exhaustFlapsOpen && (
                    <span className="rounded bg-orange-500/25 border border-orange-400/60 px-1 text-[6.5px] font-mono font-bold text-orange-300">
                      KLAPY
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-[6.5px] font-mono tabular-nums text-slate-400 shrink-0">
                  <span className={fuelPct <= 15 ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                    ⛽ {Math.round(fuelPct)}%
                  </span>
                  <span>{Math.round(engineTempC)}°C</span>
                </div>
              </div>

              {/* Brand Gauge Cluster */}
              {profile.key === 'porsche' || profile.key === 'ferrari' ? (
                <div className="flex items-center justify-center gap-1.5">
                  <AnalogDial
                    value={Math.abs(speedKmh)}
                    max={320}
                    label="KM/H"
                    unit="km/h"
                    needleHex="#f8fafc"
                    size={50}
                    redlineFrom={0.95}
                  />
                  <AnalogDial
                    value={rpm / 100}
                    max={maxRpm / 100}
                    label={profile.key === 'ferrari' ? 'FERRARI' : 'PORSCHE'}
                    unit="x100"
                    needleHex="#ef4444"
                    size={62}
                    redlineFrom={0.84}
                    dialBg={profile.key === 'ferrari' || profile.isPerformance ? '#422006' : '#090d16'}
                  />
                  <div className="flex flex-col items-center justify-center px-1.5 py-1 rounded-lg border border-slate-700 bg-slate-950 text-center">
                    <span className="font-mono text-xs font-black text-amber-400">{gear}</span>
                    <span className="font-mono text-[8px] text-slate-300 tabular-nums">
                      {Math.round(Math.abs(speedKmh))}
                    </span>
                  </div>
                </div>
              ) : profile.isDigital ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[7.5px] font-mono text-slate-400">
                    <span className="truncate font-bold" style={{ color: profile.ambientHex }}>
                      {profile.clusterLabel}
                    </span>
                    <span className="tabular-nums text-slate-500">{totalOdo.toLocaleString('pl-PL')} km</span>
                  </div>

                  {/* RPM Digital Bar */}
                  <div className="h-1.5 w-full rounded-sm bg-slate-900 border border-slate-800 overflow-hidden flex gap-0.5 p-[1.5px]">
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

                  <div className="grid grid-cols-3 items-center gap-1 pt-0.5">
                    <div className="text-left">
                      <p className="text-[6px] text-slate-400 uppercase">Obroty</p>
                      <p className="font-mono text-[10px] font-bold text-slate-200 tabular-nums">
                        {Math.round(engineRunning ? rpm : 0)}
                      </p>
                    </div>
                    <div className="text-center">
                      <p
                        className={`font-mono text-xl sm:text-2xl font-black leading-none tabular-nums ${
                          isOverSpeedLimit ? 'text-rose-400' : 'text-white'
                        }`}
                      >
                        {Math.round(Math.abs(speedKmh))}
                      </p>
                      <p className="text-[6px] text-slate-400 uppercase">
                        km/h {speedKmh < -0.5 ? '(R)' : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[6px] text-slate-400 uppercase">Bieg</p>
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
                    size={54}
                    redlineFrom={0.82}
                  />
                  <div className="flex-1 rounded-md border border-slate-700/80 bg-[#0b1019] px-1 py-1 text-center space-y-0.5 min-w-0">
                    <p className="font-mono text-[13px] font-black leading-none text-white tabular-nums">
                      {Math.round(Math.abs(speedKmh))}{' '}
                      <span className="text-[7px] font-normal text-slate-400">km/h</span>
                    </p>
                    <p className="font-mono text-[9.5px] font-bold leading-none" style={{ color: profile.accentHex }}>
                      {gear}
                    </p>
                    <p className="font-mono text-[6.5px] text-slate-500 tabular-nums truncate">
                      {totalOdo.toLocaleString('pl-PL')} km
                    </p>
                  </div>
                  <AnalogDial
                    value={Math.abs(speedKmh)}
                    max={260}
                    label="KM/H"
                    unit="km/h"
                    needleHex={profile.key === 'bmw' ? '#f97316' : '#ef4444'}
                    size={54}
                    redlineFrom={0.95}
                  />
                </div>
              )}
            </div>

            {/* REALISTIC STEERING WHEEL (Positioned naturally below gauge center so telemetry stays readable) */}
            <div
              className="relative z-20 -mt-10 sm:-mt-11 w-[144px] sm:w-[178px] h-[76px] sm:h-[94px] flex items-center justify-center transition-transform duration-75"
              style={{ transform: `rotate(${clampedSteer}deg)` }}
            >
              <div
                className={`relative flex items-center justify-center w-[138px] sm:w-[170px] h-[138px] sm:h-[170px] translate-y-6 sm:translate-y-7 border-[11px] sm:border-[13px] border-[#161a23] shadow-2xl ${
                  profile.flatBottomWheel ? 'rounded-[45%]' : 'rounded-full'
                }`}
                style={{
                  boxShadow: `inset 0 0 0 2px ${profile.isPerformance ? profile.accentHex : 'rgba(148,163,184,0.26)'}, 0 10px 24px rgba(0,0,0,0.88)`,
                }}
              >
                {profile.isPerformance && (
                  <div
                    className="absolute -top-[13px] left-1/2 -translate-x-1/2 w-3 h-3 rounded-sm"
                    style={{ backgroundColor: profile.accentHex }}
                  />
                )}

                {/* Steering Wheel Multifunction Spokes */}
                <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-4.5 bg-[#1b202c] border-y border-slate-700/75 flex items-center justify-between px-2.5">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                  </div>
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                  </div>
                </div>

                {/* Bottom Vertical Spoke */}
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-7 h-10 bg-[#1c222e] border-x border-slate-700/75 flex items-end justify-center pb-1">
                  {profile.isGti && <span className="text-[6.5px] font-bold text-red-500">GTI</span>}
                  {profile.isGolfR && <span className="text-[7.5px] font-black text-blue-400">R</span>}
                  {profile.key === 'bmw' && profile.isPerformance && (
                    <div className="flex h-1 w-4 overflow-hidden rounded-xs">
                      <span className="flex-1 bg-sky-400" />
                      <span className="flex-1 bg-blue-700" />
                      <span className="flex-1 bg-red-600" />
                    </div>
                  )}
                </div>

                {/* Subtle Driver Hand Grips (9 & 3 o'clock) */}
                <div
                  className="absolute -left-[13px] top-[40%] -translate-y-1/2 w-4.5 h-8 rounded-xl border border-[#9f6c4a] shadow-md flex flex-col items-center justify-between py-0.5"
                  style={{
                    background: 'linear-gradient(90deg, #e5af84 0%, #c8895d 70%, #ab6d45 100%)',
                  }}
                >
                  <div className="w-2.5 h-[1px] bg-[#9b603b]" />
                  <div className="w-3.5 h-2 rounded-b-sm bg-slate-900" />
                </div>
                <div
                  className="absolute -right-[13px] top-[40%] -translate-y-1/2 w-4.5 h-8 rounded-xl border border-[#9f6c4a] shadow-md flex flex-col items-center justify-between py-0.5"
                  style={{
                    background: 'linear-gradient(270deg, #e5af84 0%, #c8895d 70%, #ab6d45 100%)',
                  }}
                >
                  <div className="w-2.5 h-[1px] bg-[#9b603b]" />
                  <div className="w-3.5 h-2 rounded-b-sm bg-slate-900" />
                </div>

                {/* Center Airbag Hub & Brand Emblem */}
                <div className="relative z-10 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#11151d] border-2 border-slate-600/80 flex items-center justify-center shadow-lg">
                  <BrandSteeringEmblem brandKey={profile.key} isMustang={profile.isMustang} />
                </div>
              </div>
            </div>

            {/* Keyless START/STOP ENGINE button */}
            {onToggleEngine && (
              <button
                type="button"
                onClick={onToggleEngine}
                className={`pointer-events-auto absolute right-0 bottom-2 z-30 w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 flex flex-col items-center justify-center shadow-lg transition-transform active:scale-95 cursor-pointer ${
                  engineRunning
                    ? 'border-emerald-400 bg-slate-900 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.45)]'
                    : 'border-red-500 bg-red-950/95 text-red-200'
                }`}
                title="Przycisk Keyless START / STOP ENGINE"
              >
                <span className="text-[5px] font-mono font-black leading-none">START</span>
                <span className="text-[4px] font-mono leading-none mt-0.5">STOP</span>
              </button>
            )}
          </div>

          {/* CENTER CONSOLE: AIR VENTS + INFOTAINMENT SCREEN + GEARBOX COLUMN + CLIMATE PANEL (5 cols mobile, 4 cols sm+) */}
          <div className="col-span-5 sm:col-span-4 h-full flex flex-col justify-between pb-1 pt-0.5">
            {profile.key === 'mini' ? (
              <div className="flex flex-col items-center justify-center my-auto gap-1">
                <div
                  onClick={onOpenInfotainment}
                  className="pointer-events-auto cursor-pointer w-24 h-24 sm:w-28 sm:h-28 p-2 rounded-full border-4 bg-[#070b12] flex flex-col items-center justify-center text-center shadow-xl hover:brightness-110"
                  style={{ borderColor: profile.ambientHex }}
                >
                  <p className="text-[7px] uppercase tracking-wider text-amber-300 font-semibold">MINI NAV</p>
                  <p className="text-[9px] font-semibold text-white truncate max-w-[80px]">{destinationLabel}</p>
                  <p className="font-mono text-[9px] text-emerald-400 tabular-nums mt-0.5">
                    {remainingKm !== null ? `${remainingKm.toFixed(1)} km` : `${distanceKm.toFixed(1)} km`}
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Top Center Air Vents + Hazard Red Triangle */}
                <div className="flex items-center gap-1.5">
                  <div className="flex-1 h-3.5 rounded border border-slate-700/80 bg-[#080b11] flex flex-col justify-evenly px-1.5">
                    <div className="h-[1px] bg-slate-600" />
                    <div className="h-[1px] bg-slate-600" />
                  </div>
                  <div className="w-4 h-3.5 rounded border border-slate-700 bg-slate-900 flex items-center justify-center">
                    <span className="text-[7px] text-red-500 leading-none">△</span>
                  </div>
                  <div className="flex-1 h-3.5 rounded border border-slate-700/80 bg-[#080b11] flex flex-col justify-evenly px-1.5">
                    <div className="h-[1px] bg-slate-600" />
                    <div className="h-[1px] bg-slate-600" />
                  </div>
                </div>

                {/* Clickable Infotainment Display + Side P/R/N/D/S Indicator Column */}
                <div
                  className={`rounded-xl border-2 bg-[#060a12] p-1.5 shadow-lg flex items-stretch gap-1.5 ${
                    profile.key === 'bmw' ? '-skew-x-2 border-slate-600' : 'border-slate-700/90'
                  }`}
                >
                  <div
                    onClick={onOpenInfotainment}
                    className="pointer-events-auto cursor-pointer flex-1 min-w-0 flex flex-col justify-between hover:brightness-110"
                    title="Kliknij, aby otworzyć ekran systemu multimedialnego"
                  >
                    <div className="flex items-center justify-between text-[6.5px] font-mono text-slate-400 mb-0.5">
                      <span className="truncate font-bold" style={{ color: profile.ambientHex }}>
                        {car.config.brand} MMI
                      </span>
                      <span className="text-cyan-300 shrink-0">MENU</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-md bg-slate-900 border border-slate-700 relative overflow-hidden shrink-0">
                        <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-1.5 bg-slate-700" />
                        <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-0.5 border-l border-dashed border-emerald-400" />
                        <div
                          className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: profile.ambientHex }}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[8.5px] sm:text-[10px] font-semibold text-white truncate">
                          {destinationLabel || roadLabel}
                        </p>
                        <p className="font-mono text-[8px] font-semibold text-emerald-400 tabular-nums">
                          {remainingKm !== null ? `${remainingKm.toFixed(1)} km` : `${distanceKm.toFixed(1)} km`}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Sleek P/R/N/D/S Vertical Strip inside Infotainment Frame */}
                  {gearbox && (
                    <div className="pointer-events-auto flex flex-col justify-between border-l border-slate-800 pl-1 py-0.5 shrink-0">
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
                            className={`text-[7.5px] font-mono font-black leading-none px-1 py-[1.5px] rounded cursor-pointer transition ${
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

                {/* Lower Climate Control Strip (22.0° + AC rotary dials) */}
                <div className="flex items-center justify-between gap-1 px-1 py-0.5 rounded-lg border border-slate-800/90 bg-[#080b11]/95">
                  <span className="font-mono text-[8px] font-bold text-sky-300 tabular-nums">22.0°</span>
                  <div className="flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-full border border-slate-600 bg-slate-900 flex items-center justify-center">
                      <span className="w-1.5 h-1.5 rounded-full border border-sky-400/60" />
                    </span>
                    <span className="w-3.5 h-3.5 rounded-full border border-slate-700 bg-slate-950" />
                    <span className="w-4 h-4 rounded-full border border-slate-600 bg-slate-900 flex items-center justify-center">
                      <span className="w-1.5 h-1.5 rounded-full border border-amber-400/60" />
                    </span>
                  </div>
                  <span className="text-[7px] font-mono text-slate-400">AUTO</span>
                </div>
              </>
            )}
          </div>

          {/* RIGHT: PASSENGER DASH TRIM & MODEL BADGE (hidden on narrow portrait phones, 2 cols on sm+) */}
          <div className="hidden sm:flex sm:col-span-2 h-full flex-col justify-between pb-1 pt-1">
            <div className="h-3.5 rounded border border-slate-700/80 bg-[#080b11] flex flex-col justify-evenly px-1.5">
              <div className="h-[1px] bg-slate-600" />
              <div className="h-[1px] bg-slate-600" />
            </div>
            <div className="rounded-lg border border-slate-700/70 bg-[#0d111a] p-2 space-y-1">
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
                <span className={gasPressed ? 'text-emerald-400 font-bold' : 'text-slate-500'}>GAZ</span>
                <span className="text-slate-600">/</span>
                <span className={braking ? 'text-red-400 font-bold' : 'text-slate-500'}>HAM</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

