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
      (cockpit3DLayout ? 0.68 : 1)
    : 0;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none overflow-hidden">
      {/* Realistic subtle windshield glass sheen (edge-only, zero central road obstruction) */}
      {cockpit3DLayout && (
        <div
          className="absolute inset-x-0 top-0 bottom-[158px] pointer-events-none"
          style={{
            background:
              'linear-gradient(128deg, rgba(224,242,254,0.05) 0%, rgba(255,255,255,0) 22%, rgba(255,255,255,0) 78%, rgba(186,230,253,0.035) 100%)',
          }}
        />
      )}

      {/* Windshield Glass Moisture Droplets (Rain / Snow) */}
      {hasGlassMoisture && (
        <div
          className={`absolute inset-x-6 top-6 ${
            cockpit3DLayout ? 'bottom-[168px]' : 'bottom-[174px] sm:bottom-[200px]'
          } pointer-events-none transition-opacity duration-300`}
          style={{ opacity: glassDropOpacity }}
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

      {/* Dual Articulated Windshield Wipers (Wycieraczki — parked cleanly at lower cowl when off) */}
      <div
        className={`absolute inset-x-0 ${
          cockpit3DLayout
            ? 'bottom-[160px] h-24'
            : 'bottom-[134px] sm:bottom-[154px] h-36 sm:h-44'
        } pointer-events-none overflow-hidden`}
      >
        {/* Left Driver-Side Wiper */}
        <div
          className="absolute left-[24%] bottom-0.5 w-[32%] max-w-[220px] h-1.5 origin-left"
          style={{
            transform: `rotate(${(cockpit3DLayout ? -1.5 : -6) - wiperArmDeg}deg)`,
          }}
        >
          <div className="w-full h-[2.5px] rounded-full bg-slate-900/90 border border-slate-700/70 shadow" />
          <div className="absolute right-0 -top-0.5 w-[56%] h-[4px] rounded-full bg-slate-950/90 border-t border-slate-500/60" />
        </div>
        {/* Right Passenger-Side Wiper */}
        <div
          className="absolute left-[58%] bottom-0.5 w-[31%] max-w-[210px] h-1.5 origin-left"
          style={{
            transform: `rotate(${(cockpit3DLayout ? -1.5 : -6) - wiperArmDeg * 0.94}deg)`,
          }}
        >
          <div className="w-full h-[2.5px] rounded-full bg-slate-900/90 border border-slate-700/70 shadow" />
          <div className="absolute right-0 -top-0.5 w-[56%] h-[4px] rounded-full bg-slate-950/90 border-t border-slate-500/60" />
        </div>
      </div>
      {/* Matrix LED Night High-Beam Cone Enhancement on Windshield (kept ultra-light so road remains clear) */}
      {isNight && adas.hasMatrixLed && (
        <div
          className={`absolute inset-x-0 top-10 ${
            cockpit3DLayout ? 'bottom-[164px]' : 'bottom-[190px]'
          } pointer-events-none`}
          style={{
            background: cockpit3DLayout
              ? 'radial-gradient(ellipse 68% 50% at 50% 68%, rgba(186,230,253,0.06) 0%, rgba(56,189,248,0.025) 45%, rgba(0,0,0,0) 78%)'
              : 'radial-gradient(ellipse 68% 58% at 50% 62%, rgba(186,230,253,0.18) 0%, rgba(56,189,248,0.08) 45%, rgba(0,0,0,0) 80%)',
          }}
        />
      )}

      {/* Night Vision Thermal Red Target Boxes on Windshield HUD (when Pakiet Nocny is installed) */}
      {adas.hasNightVision && (isNight || nightVisionTargets.length > 0) && (
        <div className="absolute inset-x-16 top-14 bottom-[205px] pointer-events-none">
          {nightVisionTargets.slice(0, 4).map((t) => {
            const leftPct = Math.max(12, Math.min(88, 50 + t.relX * 34));
            const topPct = Math.max(20, Math.min(70, 66 - Math.min(1, t.distM / 180) * 38));
            return (
              <div
                key={t.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
              >
                <div className="w-10 h-10 rounded border-2 border-red-500 bg-red-500/20 shadow-[0_0_14px_rgba(239,68,68,0.85)] animate-pulse flex items-center justify-center">
                  <span className="text-[10px] font-mono font-black text-red-200">
                    {t.kind === 'animal' ? '🦌' : t.kind === 'pedestrian' ? '🚶' : '🚗'}
                  </span>
                </div>
                <span className="mt-0.5 rounded bg-red-950/90 border border-red-500 px-1.5 py-0.5 text-[9px] font-mono font-bold text-red-200 whitespace-nowrap shadow">
                  TERMO: {t.label} · {Math.round(t.distM)}m
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Windshield Minimal Head-Up Display (HUD) for ISA/TSR, FCW/AEB, Night Vision & Pops & Bangs — Clean top placement */}
      {(adas.hasIsaTsr || fcwWarning || evasiveActive || popsBangsActive || (isNight && adas.hasNightVision)) && (
        <div className="absolute left-1/2 -translate-x-1/2 top-10 sm:top-12 z-25 flex items-center justify-center gap-1.5 px-2 py-0.5 rounded-full border border-white/10 bg-slate-950/75 backdrop-blur-xs shadow-md">
          {adas.hasIsaTsr && (isOverSpeedLimit || (fotoradarAheadM !== null && fotoradarAheadM <= 350)) && (
            <div className="flex items-center gap-1">
              <span
                className={`w-4 h-4 rounded-full bg-white border border-red-600 flex items-center justify-center shrink-0 ${
                  isOverSpeedLimit ? 'ring-1 ring-red-500' : ''
                }`}
              >
                <span className="font-mono text-[7px] font-black text-slate-950 leading-none">
                  {activeLimit}
                </span>
              </span>
              <span
                className={`text-[8.5px] font-mono font-bold whitespace-nowrap ${
                  isOverSpeedLimit ? 'text-red-400' : 'text-emerald-300'
                }`}
              >
                {isOverSpeedLimit
                  ? `+${Math.round(Math.abs(speedKmh) - activeLimit)} km/h`
                  : fotoradarAheadM !== null
                  ? `Radar ${Math.round(fotoradarAheadM)}m`
                  : 'Radar'}
              </span>
            </div>
          )}

          {popsBangsActive && (
            <span className="text-[8px] font-mono font-bold text-amber-300">
              💥 Pops
            </span>
          )}

          {adas.hasNightSafetyPkg && isNight && (
            <span className="text-[8px] font-mono font-bold text-red-300">
              IR
            </span>
          )}

          {(fcwWarning || evasiveActive) && (
            <span className="text-[8.5px] font-mono font-black text-white bg-red-600 rounded px-1.5 py-0.5 animate-pulse">
              {evasiveActive ? '⚠️ Omijanie' : '⚠️ Hamowanie'}
            </span>
          )}
        </div>
      )}

      {/* Windshield A-pillars & Top Headliner */}
      <div
        className={`absolute inset-x-0 top-0 ${cockpit3DLayout ? 'h-3.5' : 'h-6'}`}
        style={{ background: 'linear-gradient(180deg, #0b0f17 0%, rgba(11,15,23,0.68) 70%, rgba(11,15,23,0) 100%)' }}
      />
      <div
        className={`absolute top-0 ${
          cockpit3DLayout ? 'bottom-[158px] left-0 w-5 sm:w-7' : 'bottom-20 left-0 w-9 sm:w-12'
        }`}
        style={{
          background: 'linear-gradient(100deg, #0c1018 0%, #171d29 58%, rgba(23,29,41,0) 100%)',
          clipPath: 'polygon(0 0, 100% 0, 38% 100%, 0 100%)',
        }}
      />
      <div
        className={`absolute top-0 ${
          cockpit3DLayout ? 'bottom-[158px] right-0 w-5 sm:w-7' : 'bottom-20 right-0 w-9 sm:w-12'
        }`}
        style={{
          background: 'linear-gradient(260deg, #0c1018 0%, #171d29 58%, rgba(23,29,41,0) 100%)',
          clipPath: 'polygon(0 0, 100% 0, 100% 100%, 62% 100%)',
        }}
      />

      {/* Side Wing Mirrors with BSM (Blind Spot Monitoring) Warning Indicators */}
      <div
        className={`absolute ${
          cockpit3DLayout
            ? 'left-1 sm:left-2.5 bottom-[170px] md:bottom-[166px] w-12 sm:w-14 h-8'
            : 'left-1 sm:left-3 bottom-[174px] sm:bottom-[198px] w-13 sm:w-15 h-9'
        } rounded-l-2xl rounded-r-md border-2 border-slate-700 bg-slate-950/88 shadow-xl flex items-center justify-between px-1.5`}
      >
        <div className="flex flex-col items-center">
          <span
            className={`text-[10px] leading-none ${
              adas.hasBsm && bsmLeft
                ? 'text-amber-400 animate-pulse drop-shadow-[0_0_8px_rgba(251,191,36,0.95)]'
                : 'text-slate-700'
            }`}
          >
            ▲
          </span>
          <span className="text-[7px] font-mono text-slate-400">BSM L</span>
        </div>
        <span
          className={`text-[8px] font-mono font-bold ${
            adas.hasBsm && bsmLeft ? 'text-amber-300' : 'text-slate-500'
          }`}
        >
          {adas.hasBsm ? (bsmLeft ? 'AUTO!' : 'OK') : '—'}
        </span>
      </div>

      <div
        className={`absolute ${
          cockpit3DLayout
            ? 'right-1 sm:right-2.5 bottom-[170px] md:bottom-[166px] w-12 sm:w-14 h-8'
            : 'right-1 sm:right-3 bottom-[174px] sm:bottom-[198px] w-13 sm:w-15 h-9'
        } rounded-r-2xl rounded-l-md border-2 border-slate-700 bg-slate-950/88 shadow-xl flex items-center justify-between px-1.5`}
      >
        <span
          className={`text-[8px] font-mono font-bold ${
            adas.hasBsm && bsmRight ? 'text-amber-300' : 'text-slate-500'
          }`}
        >
          {adas.hasBsm ? (bsmRight ? 'AUTO!' : 'OK') : '—'}
        </span>
        <div className="flex flex-col items-center">
          <span
            className={`text-[10px] leading-none ${
              adas.hasBsm && bsmRight
                ? 'text-amber-400 animate-pulse drop-shadow-[0_0_8px_rgba(251,191,36,0.95)]'
                : 'text-slate-700'
            }`}
          >
            ▲
          </span>
          <span className="text-[7px] font-mono text-slate-400">BSM P</span>
        </div>
      </div>

      {/* Interior Rear-View Mirror + eCall 112 SOS button */}
      <div className={`absolute ${cockpit3DLayout ? 'top-1' : 'top-2'} left-1/2 -translate-x-1/2 flex flex-col items-center`}>
        <div className="flex items-center gap-1.5 bg-slate-900/95 px-2 py-0.5 rounded-b-md border border-slate-700">
          {adas.hasEcall112 && (
            <span className="rounded bg-red-600 px-1 py-[1px] text-[7px] font-mono font-black text-white">
              SOS 112 eCall
            </span>
          )}
          {adas.hasDriverAttentionAlert && (
            <span className="text-[7px] font-mono text-emerald-400">DDAW EYE✓</span>
          )}
        </div>
        <div
          className={`relative ${
            cockpit3DLayout ? 'w-26 sm:w-32 h-5.5 sm:h-6' : 'w-32 sm:w-40 h-8'
          } rounded-xl border-2 border-slate-800 bg-slate-950/90 shadow-lg overflow-hidden flex items-center justify-between px-3`}
        >
          <div
            className="w-full h-full rounded-lg opacity-90"
            style={{
              background: isNight
                ? 'linear-gradient(180deg, #0f172a 0%, #1e293b 48%, #020617 50%, #0b1120 100%)'
                : 'linear-gradient(180deg, #60a5fa 0%, #93c5fd 46%, #334155 48%, #1e293b 100%)',
            }}
          />
          {policeBehind && (
            <div className="absolute inset-0 flex items-center justify-center gap-2 pointer-events-none">
              <span className="w-3 h-2 rounded-full bg-blue-500/90 animate-ping" />
              <span className="w-3 h-2 rounded-full bg-red-500/90 animate-pulse" />
            </div>
          )}
          {braking && (
            <div className="absolute inset-x-4 bottom-1 h-1 rounded-full bg-red-500/80" />
          )}
        </div>
      </div>

      {/* Painted Hood Peek (minimal low cowl edge at base of glass in 3D cockpit so it never blocks road) */}
      <div
        className={`absolute inset-x-0 ${
          cockpit3DLayout
            ? 'bottom-[164px] md:bottom-[160px] h-2 sm:h-2.5'
            : 'bottom-[132px] sm:bottom-[152px] h-9 sm:h-11'
        }`}
        style={{
          background: `linear-gradient(180deg, ${car.config.paintHex} 0%, #090d16 100%)`,
          clipPath:
            profile.key === 'porsche' || profile.key === 'ferrari'
              ? 'polygon(6% 100%, 13% 14%, 26% 18%, 35% 42%, 65% 42%, 74% 18%, 87% 14%, 94% 100%)'
              : 'polygon(8% 100%, 18% 24%, 82% 24%, 92% 100%)',
          opacity: cockpit3DLayout ? 0.85 : 0.94,
        }}
      >
        <div
          className="w-full h-full"
          style={{
            background:
              'linear-gradient(90deg, rgba(0,0,0,0.38) 0%, rgba(255,255,255,0.22) 28%, rgba(255,255,255,0.06) 50%, rgba(255,255,255,0.2) 72%, rgba(0,0,0,0.38) 100%)',
          }}
        />
        {profile.isGClass && !cockpit3DLayout && (
          <>
            <div className="absolute left-[18%] top-2 w-4 h-2.5 rounded-sm bg-amber-400 border border-slate-900" />
            <div className="absolute right-[18%] top-2 w-4 h-2.5 rounded-sm bg-amber-400 border border-slate-900" />
          </>
        )}
      </div>

      {/* Sport Chrono Stopwatch on top of Porsche Dashboard */}
      {profile.key === 'porsche' && !cockpit3DLayout && (
        <div className="hidden sm:flex absolute left-1/2 -translate-x-1/2 bottom-[198px] w-11 h-11 rounded-full border-2 border-slate-600 bg-slate-950 items-center justify-center shadow-lg">
          <div className="w-8 h-8 rounded-full border border-amber-400/70 flex items-center justify-center relative">
            <div className="w-0.5 h-3 bg-red-500 origin-bottom -translate-y-1.5 rotate-45" />
            <span className="absolute bottom-0.5 text-[5px] font-mono text-amber-300">CHRONO</span>
          </div>
        </div>
      )}

      {/* MAIN DASHBOARD BODY (Occupies strictly lower ~20-25% in 3D Cockpit mode, clipped cleanly above bottom dock) */}
      <div
        className={`absolute inset-x-0 ${
          cockpit3DLayout
            ? 'bottom-[76px] md:bottom-[40px] h-[90px] md:h-[122px] overflow-hidden'
            : 'bottom-0 h-[136px] sm:h-[156px]'
        } border-t-2 border-slate-700/80 shadow-2xl`}
        style={{
          background: `linear-gradient(180deg, #151922 0%, #0d1118 46%, #070a10 100%)`,
          borderTopLeftRadius: '44% 14px',
          borderTopRightRadius: '44% 14px',
        }}
      >
        {/* Ambient Interior Light Strip (newer models or premium brands) */}
        {(profile.isDigital || profile.key === 'mercedes' || profile.isGti || profile.isGolfR || ambientHexOverride) && (
          <div
            className={`absolute inset-x-8 ${cockpit3DLayout ? 'top-1' : 'top-2.5'} h-[2.5px] rounded-full opacity-95 transition-colors duration-300`}
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${profile.ambientHex} 18%, ${profile.ambientHex} 82%, transparent 100%)`,
              boxShadow: `0 0 10px ${profile.ambientHex}`,
            }}
          />
        )}

        {/* GTI Iconic Clark Plaid Dash Accent Strip */}
        {profile.isGti && (
          <div
            className="hidden sm:block absolute right-8 top-3.5 w-40 h-3 rounded-sm border border-red-600/60 opacity-90"
            style={{
              backgroundImage:
                'repeating-linear-gradient(45deg, #111827 0 6px, #374151 6px 10px, #dc2626 10px 12px, #f8fafc 12px 13px)',
            }}
          />
        )}

        {/* Upholstery Leather Lower Trim Strip matching bought car interior */}
        <div
          className={`absolute inset-x-0 bottom-0 ${cockpit3DLayout ? 'h-4' : 'h-8'} opacity-45 border-t border-white/10`}
          style={{ backgroundColor: interiorLeather }}
        />

        {/* Interior Grid: Left Driver Binnacle + Steering Wheel | Center Console & Infotainment | Right Passenger Dash */}
        <div
          className={`relative h-full max-w-6xl mx-auto px-2 sm:px-6 ${
            cockpit3DLayout ? 'pt-1 pb-0' : 'pt-3.5 pb-1.5'
          } grid grid-cols-12 items-end gap-1.5 sm:gap-3`}
        >
          {/* LEFT: DRIVER INSTRUMENT CLUSTER + STEERING WHEEL + DRIVER HANDS (7 cols on mobile, 6 cols on sm+) */}
          <div className="col-span-7 sm:col-span-6 relative h-full flex flex-col items-center justify-end">
            {/* Instrument Cluster Hood */}
            <div
              className={`relative w-full ${
                cockpit3DLayout
                  ? 'max-w-[252px] md:max-w-[276px] px-2 py-0.5 md:py-1 mb-0 z-10'
                  : 'max-w-[320px] px-2.5 py-2 mb-1'
              } rounded-t-3xl rounded-b-xl border-2 shadow-inner ${
                profile.key === 'alfa' || profile.key === 'ferrari'
                  ? 'border-red-900/70 bg-[#080a0f]'
                  : 'border-slate-700/80 bg-[#070a11]'
              }`}
              style={{
                boxShadow: `inset 0 10px 24px rgba(0,0,0,0.85)`,
              }}
            >
              {/* Active GSR2 + Safety Packages Top Tell-Tale Row inside Cockpit Gauges */}
              <div
                className={`flex items-center justify-between gap-1 ${
                  cockpit3DLayout ? 'mb-0.5 pb-0.5' : 'mb-1 pb-1'
                } border-b border-slate-800/90`}
              >
                <div className="flex items-center gap-1 flex-wrap">
                  {adas.hasIsaTsr && (
                    <div
                      className={`inline-flex items-center justify-center w-4 h-4 rounded-full bg-white border-2 border-red-600 shrink-0 ${
                        isOverSpeedLimit ? 'ring-2 ring-red-500 animate-pulse' : ''
                      }`}
                      title={`TSR/ISA: Limit ${activeLimit} km/h`}
                    >
                      <span className="font-mono text-[6.5px] font-black text-slate-950 leading-none">
                        {activeLimit}
                      </span>
                    </div>
                  )}
                  {adas.hasLaneAssist && (
                    <span className="rounded bg-emerald-500/20 border border-emerald-500/50 px-1 py-[1px] text-[7px] font-mono font-bold text-emerald-300">
                      {adas.hasHighwayAssist ? 'HWA+LKA' : 'LKA'}
                    </span>
                  )}
                  {adas.hasAccStopGo && (
                    <span className="rounded bg-sky-500/20 border border-sky-500/50 px-1 py-[1px] text-[7px] font-mono font-bold text-sky-300">
                      ACC S&G
                    </span>
                  )}
                  {adas.hasAebBraking && (
                    <span
                      className={`rounded px-1 py-[1px] text-[7px] font-mono font-bold ${
                        fcwWarning
                          ? 'bg-red-600 text-white animate-ping'
                          : 'bg-emerald-500/15 text-emerald-400'
                      }`}
                    >
                      AEB/FCW
                    </span>
                  )}
                  {exhaustFlapsOpen && (
                    <span className="rounded bg-orange-500/25 border border-orange-400/70 px-1 py-[1px] text-[7px] font-mono font-bold text-orange-300">
                      KLAPY 🔊
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 text-[7px] font-mono text-slate-400 shrink-0">
                  {adas.hasTpms && <span className="text-emerald-400">TPMS</span>}
                  {adas.hasAbsEsc && <span>ESP</span>}
                </div>
              </div>

              {/* Brand / Year Specific Gauge Layout */}
              {profile.key === 'porsche' || profile.key === 'ferrari' ? (
                /* PORSCHE / FERRARI CENTER TACHOMETER */
                <div className="flex items-center justify-center gap-1.5">
                  <AnalogDial
                    value={Math.abs(speedKmh)}
                    max={320}
                    label="KM/H"
                    unit="km/h"
                    needleHex="#f8fafc"
                    size={cockpit3DLayout ? 48 : 56}
                    redlineFrom={0.95}
                  />
                  <AnalogDial
                    value={rpm / 100}
                    max={maxRpm / 100}
                    label={profile.key === 'ferrari' ? 'FERRARI' : 'PORSCHE'}
                    unit="x100"
                    needleHex="#ef4444"
                    size={cockpit3DLayout ? 60 : 74}
                    redlineFrom={0.84}
                    dialBg={profile.key === 'ferrari' || profile.isPerformance ? '#422006' : '#090d16'}
                  />
                  <div className="hidden sm:flex flex-col items-center justify-center w-12 h-12 rounded-full border border-slate-700 bg-slate-950 text-center px-1">
                    <span className="font-mono text-xs font-bold text-amber-400">{gear}</span>
                    {modeDisplayLabel && (
                      <span className="text-[6px] text-slate-300 uppercase truncate max-w-[44px]">
                        {modeDisplayLabel}
                      </span>
                    )}
                  </div>
                </div>
              ) : profile.isDigital ? (
                /* MODERN DIGITAL COCKPIT */
                <div className={cockpit3DLayout ? 'space-y-0.5' : 'space-y-1'}>
                  <div className="flex items-center justify-between text-[8px] font-mono text-slate-400">
                    <span className="truncate" style={{ color: profile.ambientHex }}>
                      {profile.clusterLabel}
                    </span>
                    {modeDisplayLabel && (
                      <span className="uppercase font-bold text-amber-300 truncate max-w-[110px]">
                        {modeDisplayLabel}
                      </span>
                    )}
                  </div>

                  {/* RPM Digital Bar */}
                  <div className="h-1.5 sm:h-2 w-full rounded-sm bg-slate-900 border border-slate-800 overflow-hidden flex gap-0.5 p-0.5">
                    {Array.from({ length: 20 }).map((_, i) => {
                      const active = i / 20 <= rpmRatio;
                      const isRed = i >= 16;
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

                  <div className="grid grid-cols-3 items-center gap-1">
                    <div className="text-left">
                      <p className="text-[6.5px] text-slate-400 uppercase">Obroty</p>
                      <p className="font-mono text-[10px] sm:text-[11px] font-bold text-slate-200 tabular-nums">
                        {Math.round(rpm)} <span className="text-[7px] font-normal text-slate-400">rpm</span>
                      </p>
                    </div>
                    <div className="text-center">
                      <p
                        className={`font-mono ${
                          cockpit3DLayout ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
                        } font-bold leading-none tabular-nums ${
                          isOverSpeedLimit ? 'text-red-400' : 'text-white'
                        }`}
                      >
                        {Math.round(Math.abs(speedKmh))}
                      </p>
                      <p className="text-[6.5px] text-slate-400 uppercase">
                        km/h {speedKmh < -0.5 ? '(COFANIE)' : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[6.5px] text-slate-400 uppercase">Skrzynia</p>
                      <p className="font-mono text-xs sm:text-sm font-bold leading-none tabular-nums" style={{ color: profile.accentHex }}>
                        {gear}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                /* CLASSIC ANALOG CLUSTER */
                <div className="flex items-center justify-between gap-1.5">
                  <AnalogDial
                    value={rpm / 100}
                    max={maxRpm / 100}
                    label="RPM"
                    unit="x100"
                    needleHex={profile.key === 'bmw' ? '#f97316' : '#ef4444'}
                    size={cockpit3DLayout ? 52 : 64}
                    redlineFrom={0.82}
                  />
                  <div className="flex-1 rounded-md border border-slate-700/80 bg-[#0c111b] px-1.5 py-1 text-center space-y-0.5">
                    <p className="font-mono text-xs font-bold leading-none" style={{ color: profile.accentHex }}>
                      {modeDisplayLabel ? `${gear} · ${modeDisplayLabel}` : gear}
                    </p>
                    <p className="font-mono text-[9px] text-slate-300 tabular-nums">
                      {Math.round(Math.abs(speedKmh))} km/h
                    </p>
                    <p className="font-mono text-[7px] text-slate-500 tabular-nums">
                      {totalOdo.toLocaleString('pl-PL')} km
                    </p>
                  </div>
                  <AnalogDial
                    value={Math.abs(speedKmh)}
                    max={260}
                    label="KM/H"
                    unit="km/h"
                    needleHex={profile.key === 'bmw' ? '#f97316' : '#ef4444'}
                    size={cockpit3DLayout ? 52 : 64}
                    redlineFrom={0.95}
                  />
                </div>
              )}
            </div>

            {/* STEERING WHEEL + DRIVER HANDS (Rotates live with steering angle) */}
            <div
              className={`relative flex items-center justify-center transition-transform duration-75 ${
                cockpit3DLayout
                  ? 'z-20 -mt-11 md:-mt-14 w-[132px] md:w-[178px] h-[56px] md:h-[76px]'
                  : '-mt-9 sm:-mt-11 w-[196px] sm:w-[228px] h-[112px] sm:h-[128px]'
              }`}
              style={{ transform: `rotate(${clampedSteer}deg)` }}
            >
              {/* Outer Rim */}
              <div
                className={`relative flex items-center justify-center ${
                  cockpit3DLayout
                    ? 'w-[126px] md:w-[170px] h-[126px] md:h-[170px] translate-y-6 md:translate-y-9 border-[10px] md:border-[13px]'
                    : 'w-[184px] sm:w-[216px] h-[184px] sm:h-[216px] translate-y-9 sm:translate-y-10 border-[14px] sm:border-[16px]'
                } border-[#171b24] shadow-2xl ${
                  profile.flatBottomWheel ? 'rounded-[46%]' : 'rounded-full'
                }`}
                style={{
                  boxShadow: `inset 0 0 0 2px ${profile.isPerformance ? profile.accentHex : 'rgba(148,163,184,0.28)'}, 0 12px 28px rgba(0,0,0,0.85)`,
                }}
              >
                {/* Top 12 o'clock Sport Racing Marker */}
                {profile.isPerformance && (
                  <div
                    className="absolute -top-[15px] left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-sm"
                    style={{ backgroundColor: profile.accentHex }}
                  />
                )}

                {/* Left & Right Spokes */}
                <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-5 bg-[#1b202b] border-y border-slate-700/70 flex items-center justify-between px-3">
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
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-12 bg-[#1c222e] border-x border-slate-700/70 flex items-end justify-center pb-1.5">
                  {profile.isGti && (
                    <span className="text-[7px] font-bold tracking-wider text-red-500">GTI</span>
                  )}
                  {profile.isGolfR && (
                    <span className="text-[8px] font-black text-blue-400">R</span>
                  )}
                  {profile.key === 'bmw' && profile.isPerformance && (
                    <div className="flex h-1.5 w-5 overflow-hidden rounded-xs">
                      <span className="flex-1 bg-sky-400" />
                      <span className="flex-1 bg-blue-700" />
                      <span className="flex-1 bg-red-600" />
                    </div>
                  )}
                </div>

                {/* Ferrari Red MANETTINO Dial & Engine Start on Steering Wheel */}
                {profile.key === 'ferrari' && (
                  <>
                    <div
                      className="absolute right-4 bottom-11 w-5 h-5 rounded-full bg-red-600 border border-yellow-300 flex items-center justify-center shadow"
                      title="Ferrari Manettino"
                    >
                      <span className="text-[5px] font-black text-white">RACE</span>
                    </div>
                    <div className="absolute left-4 bottom-11 w-5 h-5 rounded-full bg-red-700 border border-red-300 flex items-center justify-center">
                      <span className="text-[4.5px] font-bold text-white">START</span>
                    </div>
                  </>
                )}

                {/* Alfa Romeo Signature Red Start Button on Steering Wheel */}
                {profile.key === 'alfa' && (
                  <div className="absolute left-4 bottom-11 w-5 h-5 rounded-full bg-red-600 border border-red-300 flex items-center justify-center">
                    <span className="text-[5px] font-bold text-white">START</span>
                  </div>
                )}

                {/* DRIVER'S HANDS ON STEERING WHEEL (9 o'clock and 3 o'clock, rotate with wheel) */}
                {/* Left Hand (9 o'clock grip) */}
                <div
                  className="absolute -left-[18px] top-[34%] -translate-y-1/2 w-6 h-11 rounded-xl border-2 border-[#b47b56] shadow-lg flex flex-col items-center justify-between py-1"
                  style={{
                    background: 'linear-gradient(90deg, #eab68c 0%, #d49466 65%, #b8784e 100%)',
                  }}
                >
                  <div className="w-4 h-1 rounded-full bg-[#c48358]" />
                  <div className="w-4 h-1 rounded-full bg-[#c48358]" />
                  <div className="w-4 h-1 rounded-full bg-[#c48358]" />
                  {/* Sleeve cuff */}
                  <div className="w-5 h-2.5 rounded-b-md bg-slate-900 border-t border-slate-600" />
                </div>

                {/* Right Hand (3 o'clock grip) */}
                <div
                  className="absolute -right-[18px] top-[34%] -translate-y-1/2 w-6 h-11 rounded-xl border-2 border-[#b47b56] shadow-lg flex flex-col items-center justify-between py-1"
                  style={{
                    background: 'linear-gradient(270deg, #eab68c 0%, #d49466 65%, #b8784e 100%)',
                  }}
                >
                  <div className="w-4 h-1 rounded-full bg-[#c48358]" />
                  <div className="w-4 h-1 rounded-full bg-[#c48358]" />
                  <div className="w-4 h-1 rounded-full bg-[#c48358]" />
                  {/* Sleeve cuff */}
                  <div className="w-5 h-2.5 rounded-b-md bg-slate-900 border-t border-slate-600" />
                </div>

                {/* Center Airbag Hub + Exact Brand Emblem */}
                <div
                  className={`relative z-10 ${
                    cockpit3DLayout ? 'w-11 h-11 md:w-15 md:h-15' : 'w-15 h-15 sm:w-18 sm:h-18'
                  } rounded-full bg-[#11151d] border-2 border-slate-600/80 flex items-center justify-center shadow-lg`}
                >
                  <BrandSteeringEmblem brandKey={profile.key} isMustang={profile.isMustang} />
                </div>
              </div>
            </div>

            {/* Keyless START/STOP ENGINE button on Dashboard right of steering column */}
            {onToggleEngine && (
              <button
                type="button"
                onClick={onToggleEngine}
                className={`pointer-events-auto absolute right-0 bottom-2 z-30 ${
                  cockpit3DLayout ? 'w-8 h-8 md:w-9 md:h-9' : 'w-9 h-9 sm:w-10 sm:h-10'
                } rounded-full border-2 flex flex-col items-center justify-center shadow-lg transition active:scale-95 ${
                  engineRunning
                    ? 'border-emerald-400 bg-slate-900 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                    : 'border-red-500 bg-red-950/90 text-red-200 animate-pulse'
                }`}
                title="Przycisk Keyless START / STOP ENGINE"
              >
                <span className="text-[6px] font-mono font-black leading-none">START</span>
                <span className="text-[5px] font-mono leading-none mt-0.5">ENGINE</span>
              </button>
            )}
          </div>

          {/* CENTER CONSOLE: BRAND-UNIQUE INFOTAINMENT & VENTS (5 cols on mobile, 4 cols on sm+) */}
          <div className="col-span-5 sm:col-span-4 h-full flex flex-col justify-end pb-1">
            {profile.key === 'mini' ? (
              /* MINI ICONIC ROUND CENTER OLED SCREEN + TOGGLE SWITCHES */
              <div className="flex flex-col items-center gap-1">
                <div
                  onClick={onOpenInfotainment}
                  className={`pointer-events-auto cursor-pointer ${
                    cockpit3DLayout
                      ? 'w-[74px] h-[74px] md:w-24 md:h-24 p-1.5'
                      : 'w-24 h-24 sm:w-28 sm:h-28 p-2'
                  } rounded-full border-4 bg-[#070b12] flex flex-col items-center justify-center text-center shadow-xl hover:brightness-110`}
                  style={{ borderColor: profile.ambientHex }}
                >
                  <p className="text-[7px] uppercase tracking-wider text-amber-300 font-semibold">MINI NAV</p>
                  <p className="text-[9px] font-semibold text-white truncate max-w-[84px]">{destinationLabel}</p>
                  <p className="font-mono text-[9px] text-emerald-400 tabular-nums mt-0.5">
                    {remainingKm !== null ? `${remainingKm.toFixed(1)} km` : `${distanceKm.toFixed(1)} km`}
                  </p>
                  <p className="text-[7px] text-cyan-300 underline">Dotknij ekran</p>
                </div>
              </div>
            ) : (
              /* STANDARD / LUXURY CENTER INFOTAINMENT + BRAND VENTS */
              <div className={cockpit3DLayout ? 'space-y-1' : 'space-y-1.5'}>
                {/* Clickable Infotainment Display */}
                <div
                  onClick={onOpenInfotainment}
                  className={`pointer-events-auto cursor-pointer rounded-xl border-2 bg-[#070c14] ${
                    cockpit3DLayout ? 'p-1 md:p-1.5' : 'p-1.5 sm:p-2'
                  } shadow-lg transition hover:border-cyan-400/70 ${
                    profile.key === 'bmw' ? '-skew-x-3 border-slate-600' : 'border-slate-700/90'
                  }`}
                  title="Kliknij, aby otworzyć ekran systemu multimedialnego"
                >
                  <div className="flex items-center justify-between text-[7px] font-mono text-slate-400 mb-0.5">
                    <span className="truncate font-bold" style={{ color: profile.ambientHex }}>
                      {modeDisplayLabel ? `${car.config.brand} MMI · ${modeDisplayLabel}` : `${car.config.brand} Audio`}
                    </span>
                    <span className="text-cyan-300">{onOpenInfotainment ? '🖥️ MENU' : `${fuelLitersUsed.toFixed(1)}L`}</span>
                  </div>

                  {/* Mini Route Visualization + 360° Camera / RCTA Widget */}
                  <div className="flex items-center gap-1.5">
                    <div className="w-8 h-8 sm:w-10 sm:h-9 rounded-md bg-slate-900 border border-slate-700 relative overflow-hidden shrink-0">
                      <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-2 bg-slate-700" />
                      <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-0.5 border-l border-dashed border-emerald-400" />
                      {adas.hasCam360 && (
                        <div
                          className={`absolute inset-1 rounded-full border border-dashed ${
                            bsmLeft || bsmRight ? 'border-amber-400 animate-spin' : 'border-cyan-400/60'
                          }`}
                        />
                      )}
                      <div
                        className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: profile.ambientHex }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[9px] sm:text-[11px] font-semibold text-white truncate">
                        {destinationLabel}
                      </p>
                      <p className="text-[8px] text-slate-400 truncate">
                        {roadLabel} {adas.hasCam360 ? '· 360°' : ''}
                      </p>
                      <p className="font-mono text-[9px] font-semibold text-emerald-400 tabular-nums">
                        {remainingKm !== null ? `Cel: ${remainingKm.toFixed(1)} km` : `Trasa: ${distanceKm.toFixed(1)} km`}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Brand-Specific Center Air Vents */}
                <div className={`${cockpit3DLayout ? 'hidden md:flex' : 'flex'} items-center justify-center gap-1.5`}>
                  {profile.ventStyle === 'turbine' ? (
                    [0, 1, 2].map((v) => (
                      <div
                        key={v}
                        className="w-6 h-6 rounded-full border-2 border-slate-500 bg-slate-950 flex items-center justify-center"
                        style={{ boxShadow: `inset 0 0 6px ${profile.ambientHex}` }}
                      >
                        <div className="w-2 h-2 rounded-full border border-slate-400 bg-slate-800" />
                      </div>
                    ))
                  ) : profile.ventStyle === 'honeycomb' ? (
                    <div
                      className="w-full h-4 rounded border border-slate-700 bg-slate-950"
                      style={{
                        backgroundImage:
                          'radial-gradient(circle, #334155 1.5px, transparent 1.5px)',
                        backgroundSize: '6px 6px',
                      }}
                    />
                  ) : (
                    <div className="flex w-full gap-1.5">
                      <div className="flex-1 h-4 rounded border border-slate-700 bg-slate-950 flex flex-col justify-evenly px-1.5">
                        <div className="h-[1px] bg-slate-600" />
                        <div className="h-[1px] bg-slate-600" />
                      </div>
                      <div className="flex-1 h-4 rounded border border-slate-700 bg-slate-950 flex flex-col justify-evenly px-1.5">
                        <div className="h-[1px] bg-slate-600" />
                        <div className="h-[1px] bg-slate-600" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: PASSENGER DASH TRIM & TRIM BADGE (hidden on smallest phones, 2 cols on sm+) */}
          <div className="hidden sm:flex sm:col-span-2 h-full flex-col justify-end pb-1">
            <div className="rounded-lg border border-slate-700/70 bg-[#10141e] p-2 space-y-1">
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
