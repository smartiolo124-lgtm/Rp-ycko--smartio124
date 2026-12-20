import React from 'react';
import type {
  CustomAmbientLedColorMode,
  CustomAmbientLedMode,
  CustomAmbientLedZoneConfig,
} from '../game/types';

export interface AmbientGradientPalettePreset {
  id: string;
  label: string;
  colors: [string, string] | [string, string, string];
  note: string;
}

export const AMBIENT_GRADIENT_PALETTES: AmbientGradientPalettePreset[] = [
  {
    id: 'mercedes_miami',
    label: 'Miami Vice',
    colors: ['#38bdf8', '#a855f7', '#ec4899'],
    note: 'Turkus · Fiolet · Róż',
  },
  {
    id: 'bmw_msport',
    label: 'M-Sport',
    colors: ['#0284c7', '#1d4ed8', '#dc2626'],
    note: 'Błękit · Granat · Czerwień',
  },
  {
    id: 'audi_cyber',
    label: 'Cyberpunk',
    colors: ['#06b6d4', '#6366f1', '#f43f5e'],
    note: 'Cyjan · Indygo · Neon',
  },
  {
    id: 'red_sunset',
    label: 'Zachód Słońca',
    colors: ['#f97316', '#ef4444', '#db2777'],
    note: 'Pomarańcz · Czerwień · Magenta',
  },
  {
    id: 'aurora',
    label: 'Zorza Borealna',
    colors: ['#10b981', '#06b6d4', '#8b5cf6'],
    note: 'Szmaragd · Aqua · Fiolet',
  },
  {
    id: 'gold_amber',
    label: 'Złota Noc',
    colors: ['#fde047', '#f59e0b', '#ea580c'],
    note: 'Złoto · Bursztyn · Miedź',
  },
  {
    id: 'arctic_ice',
    label: 'Lód Arktyczny',
    colors: ['#e0f2fe', '#38bdf8', '#2563eb'],
    note: 'Biel lodu · Błękit · Kobalt',
  },
  {
    id: 'tokio_drift',
    label: 'Tokio Drift',
    colors: ['#22c55e', '#14b8a6', '#0ea5e9'],
    note: 'Zieleń · Morski · Niebieski',
  },
  {
    id: 'crimson_gt',
    label: 'Karmin GT',
    colors: ['#991b1b', '#ef4444', '#fb923c'],
    note: 'Bordo · Czerwień · Żar',
  },
  {
    id: 'violet_velvet',
    label: 'Aksamit',
    colors: ['#4f46e5', '#a855f7', '#e879f9'],
    note: 'Indygo · Ametyst · Liliowy',
  },
];

export interface AmbientLedModeOption {
  id: CustomAmbientLedMode;
  label: string;
  desc: string;
}

export const AMBIENT_LED_MODES: AmbientLedModeOption[] = [
  { id: 'static', label: 'Stały', desc: 'Równomierna poświata' },
  { id: 'breathe', label: 'Oddech', desc: 'Spokojne wygaszanie' },
  { id: 'pulse', label: 'Puls', desc: 'Rytmiczny puls' },
  { id: 'wave', label: 'Fala', desc: 'Przepływający gradient' },
  { id: 'rainbow', label: 'RGB Flow', desc: 'Płynna zmiana barw' },
  { id: 'rpm_sync', label: 'Obroty RPM', desc: 'Reaguje na gaz' },
];

export const AMBIENT_SOLID_PRESETS = [
  '#38bdf8',
  '#2563eb',
  '#a855f7',
  '#ec4899',
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#14b8a6',
  '#f8fafc',
];

function parseHexRgb(hex: string): [number, number, number] {
  const clean = (hex || '#38bdf8').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  return [
    Number.isFinite(r) ? r : 56,
    Number.isFinite(g) ? g : 189,
    Number.isFinite(b) ? b : 248,
  ];
}

function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = parseHexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function blendTowardWhite(hex: string, whiteRatio: number, alpha: number): string {
  const [r0, g0, b0] = parseHexRgb(hex);
  const t = Math.max(0, Math.min(1, whiteRatio));
  const r = Math.round(r0 + (255 - r0) * t);
  const g = Math.round(g0 + (255 - g0) * t);
  const b = Math.round(b0 + (255 - b0) * t);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function mixHexColors(hexA: string, hexB: string, tRaw: number): string {
  const t = Math.max(0, Math.min(1, tRaw));
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function resolveAmbientColorStops(
  colorHex: string,
  colorMode?: CustomAmbientLedColorMode,
  secondaryColorHex?: string,
  tertiaryColorHex?: string
): string[] {
  if (colorMode === 'gradient') {
    const c1 = colorHex || '#38bdf8';
    const c2 = secondaryColorHex || '#a855f7';
    return tertiaryColorHex ? [c1, c2, tertiaryColorHex] : [c1, c2];
  }
  return [colorHex || '#38bdf8'];
}

export function buildAmbientLedGradientCss(stops: string[], angleDeg = 90): string {
  if (stops.length <= 1) {
    return stops[0] || '#38bdf8';
  }
  return `linear-gradient(${angleDeg}deg, ${stops.join(', ')})`;
}

export function getAmbientLedDurationSeconds(
  mode: CustomAmbientLedMode,
  pulseSpeedPct = 55
): number {
  // Higher speed % => shorter animation duration
  const norm = Math.max(0, Math.min(1, (pulseSpeedPct - 20) / 80));
  switch (mode) {
    case 'breathe':
      return Number((6.2 - norm * 3.8).toFixed(2));
    case 'pulse':
      return Number((2.8 - norm * 1.9).toFixed(2));
    case 'wave':
      return Number((5.8 - norm * 3.6).toFixed(2));
    case 'rainbow':
      return Number((10.5 - norm * 7.2).toFixed(2));
    case 'rpm_sync':
      return Number((3.4 - norm * 1.8).toFixed(2));
    default:
      return 3;
  }
}

export type AmbientLightingPhase = 'day' | 'dawn' | 'dusk' | 'night';

export const AMBIENT_PHASE_META: Record<
  AmbientLightingPhase,
  { label: string; shortLabel: string; brightnessMult: number; note: string }
> = {
  day: { label: 'Dzień', shortLabel: 'Dzień', brightnessMult: 0.4, note: 'Dyskretne · Stały' },
  dawn: { label: 'Świt', shortLabel: 'Świt', brightnessMult: 0.68, note: 'Miękkie · Oddech' },
  dusk: { label: 'Zmierzch', shortLabel: 'Zmierzch', brightnessMult: 0.9, note: 'Wyraźne · Fala/Oddech' },
  night: { label: 'Noc', shortLabel: 'Noc', brightnessMult: 1.0, note: 'Pełna moc · Puls/Wybrany' },
};

export interface ResolvedAmbientTimeOutput {
  brightnessPct: number;
  mode: CustomAmbientLedMode;
  pulseSpeedPct: number;
  phase: AmbientLightingPhase;
  autoApplied: boolean;
}

/**
 * Automatically adapts Ambient LED brightness, animation mode, and tempo
 * to the live game lighting phase (day / dawn / dusk / night).
 */
export function resolveAmbientForTimeOfDay(
  ledCfg: {
    brightnessPct: number;
    colorMode?: CustomAmbientLedColorMode;
    mode?: CustomAmbientLedMode;
    pulseSpeedPct?: number;
    autoDayNight?: boolean;
  },
  phase: AmbientLightingPhase = 'night'
): ResolvedAmbientTimeOutput {
  const baseBrightness = Math.max(20, Math.min(100, ledCfg.brightnessPct ?? 85));
  const baseMode: CustomAmbientLedMode = ledCfg.mode || 'static';
  const baseSpeed = Math.max(20, Math.min(100, ledCfg.pulseSpeedPct ?? 55));

  if (ledCfg.autoDayNight === false) {
    return {
      brightnessPct: baseBrightness,
      mode: baseMode,
      pulseSpeedPct: baseSpeed,
      phase,
      autoApplied: false,
    };
  }

  if (phase === 'day') {
    return {
      brightnessPct: Math.max(20, Math.min(50, Math.round(baseBrightness * 0.4))),
      mode: 'static',
      pulseSpeedPct: baseSpeed,
      phase,
      autoApplied: true,
    };
  }

  if (phase === 'dawn') {
    return {
      brightnessPct: Math.max(38, Math.min(76, Math.round(baseBrightness * 0.68))),
      mode: baseMode === 'rpm_sync' ? 'rpm_sync' : 'breathe',
      pulseSpeedPct: Math.min(baseSpeed, 42),
      phase,
      autoApplied: true,
    };
  }

  if (phase === 'dusk') {
    const duskMode: CustomAmbientLedMode =
      baseMode === 'rpm_sync' || baseMode === 'rainbow'
        ? baseMode
        : ledCfg.colorMode === 'gradient'
          ? 'wave'
          : 'breathe';
    return {
      brightnessPct: Math.max(54, Math.min(92, Math.round(baseBrightness * 0.9))),
      mode: duskMode,
      pulseSpeedPct: Math.round(Math.max(44, Math.min(68, baseSpeed))),
      phase,
      autoApplied: true,
    };
  }

  // Night: full configured brightness (boosted to at least 75%) and dynamic pulsing
  const nightMode: CustomAmbientLedMode = baseMode === 'static' ? 'pulse' : baseMode;
  return {
    brightnessPct: Math.max(75, baseBrightness),
    mode: nightMode,
    pulseSpeedPct: baseMode === 'static' ? Math.max(52, baseSpeed) : baseSpeed,
    phase: 'night',
    autoApplied: true,
  };
}

export function getAmbientLedAnimClass(
  mode: CustomAmbientLedMode,
  isLiveRpmAvailable: boolean
): string {
  switch (mode) {
    case 'breathe':
      return 'ambient-led-breathe';
    case 'pulse':
      return 'ambient-led-pulse';
    case 'wave':
      return 'ambient-led-wave';
    case 'rainbow':
      return 'ambient-led-rainbow';
    case 'rpm_sync':
      return isLiveRpmAvailable ? '' : 'ambient-led-rpm-preview';
    default:
      return '';
  }
}

export interface RealisticAmbientLedStripProps {
  zone: CustomAmbientLedZoneConfig;
  colorHex: string;
  colorMode?: CustomAmbientLedColorMode;
  secondaryColorHex?: string;
  tertiaryColorHex?: string;
  mode?: CustomAmbientLedMode;
  pulseSpeedPct?: number;
  rpmRatio?: number;
  brightnessPct: number;
  isNight?: boolean;
  isPreview?: boolean;
  isSelected?: boolean;
  interactive?: boolean;
  onBodyPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onHandlePointerDown?: (
    e: React.PointerEvent<HTMLDivElement>,
    end: 'start' | 'end'
  ) => void;
}

/**
 * Realistic OEM recessed fiber-optic / light-guide ambient interior LED strip.
 * Supports solid colors, 2- and 3-stop gradients, soft surface bounce wash,
 * recessed housing shadow, and pulsing/breathing/wave/RGB/RPM-sync animation modes.
 */
export const RealisticAmbientLedStrip: React.FC<RealisticAmbientLedStripProps> = ({
  zone,
  colorHex,
  colorMode = 'solid',
  secondaryColorHex,
  tertiaryColorHex,
  mode = 'static',
  pulseSpeedPct = 55,
  rpmRatio,
  brightnessPct,
  isNight = true,
  isPreview = false,
  isSelected = false,
  interactive = false,
  onBodyPointerDown,
  onHandlePointerDown,
}) => {
  const basePct = Math.max(0.15, Math.min(1, brightnessPct / 100));
  const envMult = isNight ? 1.0 : 0.48;
  const hasLiveRpm = typeof rpmRatio === 'number' && Number.isFinite(rpmRatio);
  const clampedRpm = hasLiveRpm ? Math.max(0, Math.min(1, rpmRatio!)) : 0;

  // Dynamic RPM sync brightness + redline shift
  const rpmStrengthMult = mode === 'rpm_sync' && hasLiveRpm ? 0.42 + clampedRpm * 0.72 : 1;
  const strength = Math.min(1.15, basePct * envMult * rpmStrengthMult);

  const rawStops = resolveAmbientColorStops(
    colorHex,
    colorMode,
    secondaryColorHex,
    tertiaryColorHex
  );
  const stops =
    mode === 'rpm_sync' && hasLiveRpm && clampedRpm > 0.52
      ? rawStops.map((hex) =>
          mixHexColors(hex, clampedRpm > 0.8 ? '#ef4444' : '#f97316', (clampedRpm - 0.52) / 0.48)
        )
      : rawStops;

  const isMultiColor = stops.length > 1;
  const cStart = stops[0];
  const cMid = stops.length === 3 ? stops[1] : isMultiColor ? mixHexColors(stops[0], stops[1], 0.5) : stops[0];
  const cEnd = stops[stops.length - 1];

  const durSec = getAmbientLedDurationSeconds(mode, pulseSpeedPct);
  const animClass = getAmbientLedAnimClass(mode, hasLiveRpm);
  const isWave = mode === 'wave';
  const cssVars = { '--led-dur': `${durSec}s` } as React.CSSProperties;

  // Build feathered multi-stop horizontal gradients
  const buildCoreStops = (alphaSide: number, alphaMid: number, whiteBoost: number) => {
    if (stops.length === 3) {
      return `linear-gradient(90deg, ${hexToRgba(cStart, 0)} 0%, ${hexToRgba(cStart, alphaSide)} 10%, ${blendTowardWhite(cStart, whiteBoost * 0.8, alphaMid)} 26%, ${blendTowardWhite(cMid, whiteBoost, alphaMid)} 50%, ${blendTowardWhite(cEnd, whiteBoost * 0.8, alphaMid)} 74%, ${hexToRgba(cEnd, alphaSide)} 90%, ${hexToRgba(cEnd, 0)} 100%)`;
    }
    if (stops.length === 2) {
      return `linear-gradient(90deg, ${hexToRgba(cStart, 0)} 0%, ${hexToRgba(cStart, alphaSide)} 11%, ${blendTowardWhite(cStart, whiteBoost * 0.85, alphaMid)} 30%, ${blendTowardWhite(cMid, whiteBoost, alphaMid)} 50%, ${blendTowardWhite(cEnd, whiteBoost * 0.85, alphaMid)} 70%, ${hexToRgba(cEnd, alphaSide)} 89%, ${hexToRgba(cEnd, 0)} 100%)`;
    }
    return `linear-gradient(90deg, ${hexToRgba(cStart, 0)} 0%, ${hexToRgba(cStart, alphaSide)} 12%, ${blendTowardWhite(cStart, whiteBoost, alphaMid)} 50%, ${hexToRgba(cStart, alphaSide)} 88%, ${hexToRgba(cStart, 0)} 100%)`;
  };

  const buildWaveCore = (alphaMid: number, whiteBoost: number) => {
    const wavePalette = isMultiColor
      ? [...stops, ...stops.slice(0, -1).reverse(), stops[0]]
      : [
          cStart,
          blendTowardWhite(cStart, 0.52, alphaMid),
          mixHexColors(cStart, '#ffffff', 0.15),
          blendTowardWhite(cStart, 0.52, alphaMid),
          cStart,
        ];
    return `linear-gradient(90deg, ${wavePalette
      .map((col, idx) => {
        const pct = Math.round((idx / (wavePalette.length - 1)) * 100);
        return `${blendTowardWhite(col, whiteBoost * 0.65, alphaMid)} ${pct}%`;
      })
      .join(', ')})`;
  };

  const buildHaloGradient = () => {
    if (isWave) {
      return buildWaveCore(Math.min(1, strength * 0.72), 0.15);
    }
    if (stops.length === 3) {
      return `linear-gradient(90deg, transparent 0%, ${hexToRgba(cStart, strength * 0.58)} 14%, ${hexToRgba(cMid, strength * 0.7)} 50%, ${hexToRgba(cEnd, strength * 0.58)} 86%, transparent 100%)`;
    }
    if (stops.length === 2) {
      return `linear-gradient(90deg, transparent 0%, ${hexToRgba(cStart, strength * 0.6)} 16%, ${hexToRgba(cMid, strength * 0.68)} 50%, ${hexToRgba(cEnd, strength * 0.6)} 84%, transparent 100%)`;
    }
    return `linear-gradient(90deg, transparent 0%, ${hexToRgba(cStart, strength * 0.58)} 18%, ${hexToRgba(cStart, strength * 0.72)} 50%, ${hexToRgba(cStart, strength * 0.58)} 82%, transparent 100%)`;
  };

  const buildSurfaceWash = () => {
    if (isMultiColor) {
      return `linear-gradient(90deg, transparent 0%, ${hexToRgba(cStart, strength * 0.36)} 22%, ${hexToRgba(cMid, strength * 0.4)} 50%, ${hexToRgba(cEnd, strength * 0.36)} 78%, transparent 100%)`;
    }
    return `radial-gradient(ellipse 56% 100% at 50% 28%, ${hexToRgba(cStart, strength * 0.42)} 0%, ${hexToRgba(cStart, strength * 0.16)} 48%, transparent 82%)`;
  };

  if (zone.id === 'footwell') {
    const coreWash = hexToRgba(cStart, strength * 0.44);
    const midWash = hexToRgba(cEnd, strength * 0.28);
    const softEdge = hexToRgba(cEnd, 0);
    return (
      <div
        onPointerDown={interactive ? onBodyPointerDown : undefined}
        className={`absolute ${
          interactive
            ? 'pointer-events-auto cursor-grab active:cursor-grabbing touch-none'
            : 'pointer-events-none'
        }`}
        style={{
          left: `${zone.xPct}%`,
          top: `${zone.yPct}%`,
          width: `${zone.widthPct}%`,
          height: isPreview ? '24%' : '28%',
          transform: `translate(-50%, -50%) rotate(${zone.angleDeg}deg)`,
          outline: isSelected ? '1px dashed rgba(255,255,255,0.75)' : undefined,
          borderRadius: '9999px',
        }}
      >
        <div
          className={`absolute inset-0 rounded-full pointer-events-none ${animClass}`}
          style={{
            ...cssVars,
            backgroundImage: isWave
              ? buildWaveCore(Math.min(1, strength * 0.46), 0.12)
              : isMultiColor
                ? `linear-gradient(90deg, transparent 0%, ${coreWash} 28%, ${hexToRgba(cMid, strength * 0.38)} 50%, ${midWash} 74%, transparent 100%)`
                : `radial-gradient(ellipse 68% 72% at 50% 42%, ${coreWash} 0%, ${hexToRgba(cStart, strength * 0.22)} 44%, ${softEdge} 78%)`,
            backgroundSize: isWave ? '220% 100%' : '100% 100%',
            filter: isPreview ? 'blur(7px)' : 'blur(14px)',
            mixBlendMode: 'screen',
          }}
        />
        <div
          className={`absolute left-1/4 right-1/4 top-[28%] h-[2px] rounded-full pointer-events-none ${animClass}`}
          style={{
            ...cssVars,
            backgroundImage: `linear-gradient(90deg, transparent 0%, ${blendTowardWhite(cStart, 0.32, strength * 0.5)} 30%, ${blendTowardWhite(cEnd, 0.32, strength * 0.5)} 70%, transparent 100%)`,
            filter: 'blur(1.5px)',
            mixBlendMode: 'screen',
          }}
        />
        {isSelected && interactive && (
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-slate-950/80 border border-white/60 text-[7px] font-mono text-white whitespace-nowrap pointer-events-none">
            {zone.label}
          </div>
        )}
      </div>
    );
  }

  const washHeightPx = isPreview ? 18 : isNight ? 36 : 22;
  const haloHeightPx = isPreview ? 6 : isNight ? 10 : 7;
  const coreHeightPx = isPreview ? 1.8 : 2;
  const coreGradient = isWave
    ? buildWaveCore(Math.min(1, strength * 0.92), 0.42)
    : buildCoreStops(Math.min(1, strength * 0.72), Math.min(1, strength * 0.94), 0.42);
  const haloGradient = buildHaloGradient();
  const surfaceWashGradient = isWave ? buildWaveCore(Math.min(1, strength * 0.42), 0.1) : buildSurfaceWash();

  const maskFadeEdges = isWave
    ? 'linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%)'
    : undefined;

  return (
    <div
      onPointerDown={interactive ? onBodyPointerDown : undefined}
      className={`absolute ${
        interactive
          ? 'pointer-events-auto cursor-grab active:cursor-grabbing touch-none'
          : 'pointer-events-none'
      }`}
      style={{
        left: `${zone.xPct}%`,
        top: `${zone.yPct}%`,
        width: `${zone.widthPct}%`,
        height: interactive ? '22px' : '4px',
        transform: `translate(-50%, -50%) rotate(${zone.angleDeg}deg)`,
        transformOrigin: 'center center',
      }}
    >
      {/* Layer 1: Wide recessed ambient surface wash cast downward onto leather/trim */}
      <div
        className={`absolute -inset-x-[8%] pointer-events-none ${animClass}`}
        style={{
          ...cssVars,
          top: `calc(50% - ${Math.round(washHeightPx * 0.24)}px)`,
          height: `${washHeightPx}px`,
          backgroundImage: surfaceWashGradient,
          backgroundSize: isWave ? '220% 100%' : '100% 100%',
          WebkitMaskImage: maskFadeEdges,
          maskImage: maskFadeEdges,
          filter: isPreview ? 'blur(5px)' : 'blur(11px)',
          mixBlendMode: 'screen',
        }}
      />

      {/* Layer 2: Soft secondary optical halo */}
      <div
        className={`absolute -inset-x-[2%] top-1/2 -translate-y-1/2 rounded-full pointer-events-none ${animClass}`}
        style={{
          ...cssVars,
          height: `${haloHeightPx}px`,
          backgroundImage: haloGradient,
          backgroundSize: isWave ? '220% 100%' : '100% 100%',
          WebkitMaskImage: maskFadeEdges,
          maskImage: maskFadeEdges,
          filter: isPreview ? 'blur(2px)' : 'blur(3.5px)',
          mixBlendMode: 'screen',
        }}
      />

      {/* Layer 3: Subtle recessed trim seam shadow right above the diffuser */}
      <div
        className="absolute inset-x-[4%] pointer-events-none rounded-full"
        style={{
          top: `calc(50% - ${coreHeightPx}px)`,
          height: '1.5px',
          backgroundImage:
            'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.65) 14%, rgba(0,0,0,0.72) 50%, rgba(0,0,0,0.65) 86%, transparent 100%)',
        }}
      />

      {/* Layer 4: Thin OEM optical fiber-optic filament core */}
      <div
        className={`absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-full pointer-events-none ${animClass}`}
        style={{
          ...cssVars,
          height: `${coreHeightPx}px`,
          backgroundImage: coreGradient,
          backgroundSize: isWave ? '220% 100%' : '100% 100%',
          WebkitMaskImage: maskFadeEdges,
          maskImage: maskFadeEdges,
          boxShadow: `0 0 ${isPreview ? 4 : 7}px ${hexToRgba(cStart, strength * 0.65)}, 0 1px ${isPreview ? 6 : 12}px ${hexToRgba(cEnd, strength * 0.42)}`,
        }}
      />

      {/* Selection guide + drag endpoint handles in editor mode */}
      {isSelected && interactive && (
        <>
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-4 rounded-full border border-dashed border-white/55 bg-white/[0.04] pointer-events-none" />
          <div
            onPointerDown={(e) => {
              e.stopPropagation();
              onHandlePointerDown?.(e, 'start');
            }}
            title="Przeciągnij, aby zmienić długość i kąt paska LED"
            className="absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 border-white bg-slate-950/90 shadow-lg flex items-center justify-center touch-none cursor-ew-resize"
            style={{ boxShadow: `0 0 8px ${cStart}` }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: cStart }} />
          </div>
          <div
            onPointerDown={(e) => {
              e.stopPropagation();
              onHandlePointerDown?.(e, 'end');
            }}
            title="Przeciągnij, aby zmienić długość i kąt paska LED"
            className="absolute right-0 top-1/2 translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 border-white bg-slate-950/90 shadow-lg flex items-center justify-center touch-none cursor-ew-resize"
            style={{ boxShadow: `0 0 8px ${cEnd}` }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: cEnd }} />
          </div>
        </>
      )}
    </div>
  );
};
