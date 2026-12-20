import React from 'react';
import { ArrowLeftRight, Moon, Plus, Sunrise, Sunset, Sun, Waves, X } from 'lucide-react';
import type { CustomAmbientLedConfig, CustomAmbientLedMode } from '../game/types';
import {
  AMBIENT_GRADIENT_PALETTES,
  AMBIENT_LED_MODES,
  AMBIENT_PHASE_META,
  AMBIENT_SOLID_PRESETS,
  AmbientLightingPhase,
  buildAmbientLedGradientCss,
  getAmbientLedAnimClass,
  getAmbientLedDurationSeconds,
  resolveAmbientColorStops,
  resolveAmbientForTimeOfDay,
} from './AmbientLedEffects';

interface AmbientLedStylePanelProps {
  ledCfg: CustomAmbientLedConfig;
  onPatchLed: (patch: Partial<CustomAmbientLedConfig>) => void;
  variant?: 'phone' | 'modal';
  currentPhase?: AmbientLightingPhase;
  onPreviewPhaseChange?: (phase: AmbientLightingPhase | null) => void;
  previewPhase?: AmbientLightingPhase | null;
}

export const AmbientLedStylePanel: React.FC<AmbientLedStylePanelProps> = ({
  ledCfg,
  onPatchLed,
  variant = 'phone',
  currentPhase = 'night',
  onPreviewPhaseChange,
  previewPhase = null,
}) => {
  const isModal = variant === 'modal';
  const colorMode = ledCfg.colorMode === 'gradient' ? 'gradient' : 'solid';
  const mode: CustomAmbientLedMode = ledCfg.mode || 'static';
  const pulseSpeedPct = ledCfg.pulseSpeedPct ?? 55;
  const secondaryHex = ledCfg.secondaryColorHex || '#a855f7';
  const tertiaryHex = ledCfg.tertiaryColorHex;
  const autoDayNight = ledCfg.autoDayNight !== false;
  const activePhase: AmbientLightingPhase = previewPhase || currentPhase;
  const effective = resolveAmbientForTimeOfDay(ledCfg, activePhase);

  const stops = resolveAmbientColorStops(
    ledCfg.colorHex,
    colorMode,
    secondaryHex,
    tertiaryHex
  );
  const previewBg = buildAmbientLedGradientCss(stops, 90);
  const previewDur = getAmbientLedDurationSeconds(effective.mode, effective.pulseSpeedPct);
  const previewAnimClass = getAmbientLedAnimClass(effective.mode, false);
  const isWave = effective.mode === 'wave';
  const previewGradientImage =
    stops.length <= 1
      ? isWave
        ? `linear-gradient(90deg, ${stops[0]} 0%, #ffffffcc 50%, ${stops[0]} 100%)`
        : `linear-gradient(90deg, ${stops[0]} 0%, ${stops[0]} 100%)`
      : previewBg;
  const hasThirdColor = Boolean(tertiaryHex);

  const handleSwapColors = () => {
    if (hasThirdColor && tertiaryHex) {
      onPatchLed({
        enabled: true,
        colorMode: 'gradient',
        colorHex: tertiaryHex,
        secondaryColorHex: secondaryHex,
        tertiaryColorHex: ledCfg.colorHex,
        gradientPresetId: null,
      });
    } else {
      onPatchLed({
        enabled: true,
        colorMode: 'gradient',
        colorHex: secondaryHex,
        secondaryColorHex: ledCfg.colorHex,
        gradientPresetId: null,
      });
    }
  };

  const phaseButtons: Array<{ id: AmbientLightingPhase; icon: React.ReactNode }> = [
    { id: 'day', icon: <Sun className="w-3 h-3 shrink-0" /> },
    { id: 'dawn', icon: <Sunrise className="w-3 h-3 shrink-0" /> },
    { id: 'dusk', icon: <Sunset className="w-3 h-3 shrink-0" /> },
    { id: 'night', icon: <Moon className="w-3 h-3 shrink-0" /> },
  ];

  return (
    <div className={isModal ? 'space-y-3' : 'space-y-2'}>
      {/* Auto Time-of-Day Adaptation Card */}
      <div
        className={`rounded-lg border px-2 py-1.5 space-y-1.5 ${
          autoDayNight
            ? isModal
              ? 'border-sky-500/50 bg-sky-950/35'
              : 'border-sky-200 dark:border-sky-900/70 bg-sky-50/75 dark:bg-sky-950/35'
            : isModal
              ? 'border-slate-800 bg-slate-900/60'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <label
            className={`inline-flex items-center gap-1.5 font-semibold cursor-pointer min-w-0 ${
              isModal ? 'text-xs text-white' : 'text-[10px] text-slate-900 dark:text-white'
            }`}
          >
            <input
              type="checkbox"
              checked={autoDayNight}
              onChange={(e) => onPatchLed({ autoDayNight: e.target.checked })}
              className="rounded shrink-0"
            />
            <span className="truncate">Auto pora dnia (jasność + puls)</span>
          </label>
          <span
            className={`text-[9px] font-mono shrink-0 px-1.5 py-0.5 rounded ${
              isModal
                ? 'bg-slate-900 text-sky-300 border border-slate-700'
                : 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
            }`}
          >
            {AMBIENT_PHASE_META[activePhase].label} · {effective.brightnessPct}% ·{' '}
            {AMBIENT_LED_MODES.find((m) => m.id === effective.mode)?.label}
          </span>
        </div>

        {autoDayNight && (
          <div className="grid grid-cols-4 gap-1">
            {phaseButtons.map(({ id, icon }) => {
              const info = AMBIENT_PHASE_META[id];
              const isSelected = activePhase === id;
              const isRealNow = currentPhase === id;
              const phaseRes = resolveAmbientForTimeOfDay(ledCfg, id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    onPreviewPhaseChange?.(previewPhase === id ? null : id)
                  }
                  title={`${info.label}: ${phaseRes.brightnessPct}% · ${AMBIENT_LED_MODES.find((m) => m.id === phaseRes.mode)?.label}`}
                  className={`rounded-md border px-1 py-1 text-center transition-colors ${
                    onPreviewPhaseChange ? 'cursor-pointer' : 'cursor-default'
                  } ${
                    isSelected
                      ? isModal
                        ? 'border-sky-400 bg-sky-900/60 text-white'
                        : 'border-sky-500 bg-white dark:bg-slate-900 text-sky-900 dark:text-sky-100 shadow-xs'
                      : isModal
                        ? 'border-slate-800 bg-slate-900/60 text-slate-400'
                        : 'border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <div className="inline-flex items-center justify-center gap-0.5 text-[9px] font-bold">
                    {icon}
                    <span>{info.shortLabel}</span>
                    {isRealNow && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 ml-0.5" title="Teraz w grze" />
                    )}
                  </div>
                  <div className="text-[8px] font-mono opacity-85 truncate">
                    {phaseRes.brightnessPct}% ·{' '}
                    {AMBIENT_LED_MODES.find((m) => m.id === phaseRes.mode)?.label}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Animated Fiber-Optic Preview Bar */}
      <div
        className={`relative rounded-xl overflow-hidden border px-3 flex items-center justify-center ${
          isModal
            ? 'h-11 bg-slate-950 border-slate-800'
            : 'h-8 bg-slate-950 border-slate-700/80'
        }`}
      >
        <div
          className={`absolute inset-x-3 h-4 rounded-full pointer-events-none ${previewAnimClass}`}
          style={
            {
              '--led-dur': `${previewDur}s`,
              backgroundImage: previewGradientImage,
              backgroundSize: isWave ? '220% 100%' : '100% 100%',
              filter: 'blur(9px)',
              opacity: Math.max(0.2, (effective.brightnessPct / 100) * 0.72),
            } as React.CSSProperties
          }
        />
        <div
          className={`relative w-full h-[2.5px] rounded-full ${previewAnimClass}`}
          style={
            {
              '--led-dur': `${previewDur}s`,
              backgroundImage: previewGradientImage,
              backgroundSize: isWave ? '220% 100%' : '100% 100%',
              boxShadow: `0 0 8px ${stops[0]}cc, 0 0 12px ${stops[stops.length - 1]}88`,
              opacity: Math.max(0.24, effective.brightnessPct / 100),
            } as React.CSSProperties
          }
        />
        <span className="absolute right-2 top-1 text-[8px] font-mono uppercase tracking-wider text-slate-400/90">
          {AMBIENT_LED_MODES.find((m) => m.id === effective.mode)?.label} · {effective.brightnessPct}%
        </span>
      </div>

      {/* Color Mode Switch: Solid vs Gradient */}
      <div
        className={`grid grid-cols-2 gap-1 rounded-lg p-0.5 ${
          isModal ? 'bg-slate-900 border border-slate-800' : 'bg-slate-200/80 dark:bg-slate-800'
        }`}
      >
        <button
          type="button"
          onClick={() => onPatchLed({ enabled: true, colorMode: 'solid' })}
          className={`rounded-md font-semibold transition-colors cursor-pointer ${
            isModal ? 'min-h-[34px] text-xs' : 'min-h-[28px] text-[10px]'
          } ${
            colorMode === 'solid'
              ? isModal
                ? 'bg-slate-700 text-white shadow'
                : 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
              : isModal
                ? 'text-slate-400 hover:text-white'
                : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Jednolity kolor
        </button>
        <button
          type="button"
          onClick={() =>
            onPatchLed({
              enabled: true,
              colorMode: 'gradient',
              secondaryColorHex: secondaryHex,
            })
          }
          className={`rounded-md font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1 ${
            isModal ? 'min-h-[34px] text-xs' : 'min-h-[28px] text-[10px]'
          } ${
            colorMode === 'gradient'
              ? isModal
                ? 'bg-slate-700 text-white shadow'
                : 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
              : isModal
                ? 'text-slate-400 hover:text-white'
                : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Waves className="w-3 h-3 shrink-0" />
          Paleta gradientów
        </button>
      </div>

      {/* SOLID PALETTE */}
      {colorMode === 'solid' && (
        <div className="flex flex-wrap items-center gap-1.5">
          {AMBIENT_SOLID_PRESETS.map((hex) => {
            const selected = ledCfg.colorHex.toLowerCase() === hex.toLowerCase();
            return (
              <button
                key={hex}
                type="button"
                onClick={() =>
                  onPatchLed({
                    enabled: true,
                    colorMode: 'solid',
                    colorHex: hex,
                    gradientPresetId: null,
                  })
                }
                aria-label={`Kolor LED ${hex}`}
                className={`${isModal ? 'w-7 h-7' : 'w-5 h-5'} rounded-full border cursor-pointer transition-transform ${
                  selected
                    ? 'scale-110 border-white ring-2 ring-sky-500/70'
                    : 'border-white/35'
                }`}
                style={{ backgroundColor: hex, boxShadow: `0 0 6px ${hex}88` }}
              />
            );
          })}
          <label
            className={`ml-auto inline-flex items-center gap-1 ${
              isModal ? 'text-[11px] text-slate-300' : 'text-[9.5px] text-slate-500'
            }`}
          >
            <span>RGB:</span>
            <input
              type="color"
              value={ledCfg.colorHex}
              onChange={(e) =>
                onPatchLed({
                  enabled: true,
                  colorMode: 'solid',
                  colorHex: e.target.value,
                  gradientPresetId: null,
                })
              }
              className="w-6 h-5 rounded border border-slate-500/60 bg-transparent cursor-pointer p-0"
            />
          </label>
        </div>
      )}

      {/* GRADIENT PALETTES + CUSTOM 2/3-STOP PICKERS */}
      {colorMode === 'gradient' && (
        <div className="space-y-2">
          <div className={`grid ${isModal ? 'grid-cols-2 sm:grid-cols-5 gap-1.5' : 'grid-cols-2 gap-1'}`}>
            {AMBIENT_GRADIENT_PALETTES.map((pal) => {
              const selected = ledCfg.gradientPresetId === pal.id;
              const gradCss = buildAmbientLedGradientCss(pal.colors, 90);
              return (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() =>
                    onPatchLed({
                      enabled: true,
                      colorMode: 'gradient',
                      colorHex: pal.colors[0],
                      secondaryColorHex: pal.colors[1],
                      tertiaryColorHex: pal.colors[2],
                      gradientPresetId: pal.id,
                    })
                  }
                  className={`rounded-lg border p-1.5 text-left transition-all cursor-pointer ${
                    selected
                      ? isModal
                        ? 'border-sky-400 bg-slate-800/95 ring-1 ring-sky-400/60'
                        : 'border-sky-500 bg-sky-50 dark:bg-sky-950/50'
                      : isModal
                        ? 'border-slate-800 bg-slate-900/70 hover:border-slate-600'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60'
                  }`}
                >
                  <div
                    className={`w-full rounded-full mb-1 ${isModal ? 'h-2.5' : 'h-2'}`}
                    style={{
                      background: gradCss,
                      boxShadow: selected ? `0 0 8px ${pal.colors[1]}77` : undefined,
                    }}
                  />
                  <p
                    className={`font-bold truncate ${
                      isModal ? 'text-[10.5px] text-white' : 'text-[9.5px] text-slate-900 dark:text-white'
                    }`}
                  >
                    {pal.label}
                  </p>
                  {isModal && (
                    <p className="text-[8.5px] text-slate-400 truncate">{pal.note}</p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Custom 2 or 3 Color Stops Editor */}
          <div
            className={`flex flex-wrap items-center gap-1.5 rounded-lg border px-2 py-1.5 ${
              isModal
                ? 'border-slate-800 bg-slate-900/70 text-[10.5px] text-slate-300'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 text-[9.5px] text-slate-600 dark:text-slate-300'
            }`}
          >
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <span>Start</span>
              <input
                type="color"
                value={ledCfg.colorHex}
                onChange={(e) =>
                  onPatchLed({
                    enabled: true,
                    colorMode: 'gradient',
                    colorHex: e.target.value,
                    gradientPresetId: null,
                  })
                }
                className="w-5 h-5 rounded border border-slate-500/60 bg-transparent cursor-pointer p-0"
              />
            </label>

            <label className="inline-flex items-center gap-1 cursor-pointer">
              <span>Środek</span>
              <input
                type="color"
                value={secondaryHex}
                onChange={(e) =>
                  onPatchLed({
                    enabled: true,
                    colorMode: 'gradient',
                    secondaryColorHex: e.target.value,
                    gradientPresetId: null,
                  })
                }
                className="w-5 h-5 rounded border border-slate-500/60 bg-transparent cursor-pointer p-0"
              />
            </label>

            {hasThirdColor && tertiaryHex ? (
              <div className="inline-flex items-center gap-1">
                <span>Koniec</span>
                <input
                  type="color"
                  value={tertiaryHex}
                  onChange={(e) =>
                    onPatchLed({
                      enabled: true,
                      colorMode: 'gradient',
                      tertiaryColorHex: e.target.value,
                      gradientPresetId: null,
                    })
                  }
                  className="w-5 h-5 rounded border border-slate-500/60 bg-transparent cursor-pointer p-0"
                />
                <button
                  type="button"
                  onClick={() =>
                    onPatchLed({
                      tertiaryColorHex: undefined,
                      gradientPresetId: null,
                    })
                  }
                  title="Usuń 3. kolor"
                  className="p-0.5 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onPatchLed({
                    enabled: true,
                    colorMode: 'gradient',
                    tertiaryColorHex: '#ec4899',
                    gradientPresetId: null,
                  })
                }
                className="px-1.5 py-0.5 rounded border border-dashed border-slate-400/60 inline-flex items-center gap-0.5 text-[9px] font-semibold hover:border-sky-400 hover:text-sky-400 cursor-pointer"
              >
                <Plus className="w-2.5 h-2.5" />
                3. kolor
              </button>
            )}

            <button
              type="button"
              onClick={handleSwapColors}
              title="Odwróć kierunek gradientu"
              className={`ml-auto px-1.5 py-0.5 rounded border inline-flex items-center gap-1 font-semibold cursor-pointer ${
                isModal
                  ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 text-[10px]'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-[9px]'
              }`}
            >
              <ArrowLeftRight className="w-2.5 h-2.5" />
              Odwróć
            </button>
          </div>
        </div>
      )}

      {/* LIGHTING / PULSING MODES */}
      <div className="space-y-1">
        <p
          className={`font-semibold ${
            isModal ? 'text-xs text-slate-200' : 'text-[10px] text-slate-700 dark:text-slate-300'
          }`}
        >
          Tryb świecenia / pulsowania:
        </p>
        <div className={`grid grid-cols-3 ${isModal ? 'gap-1.5' : 'gap-1'}`}>
          {AMBIENT_LED_MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onPatchLed({ enabled: true, mode: m.id })}
                className={`rounded-lg border text-left transition-all cursor-pointer ${
                  isModal ? 'p-2' : 'px-1.5 py-1'
                } ${
                  active
                    ? isModal
                      ? 'border-sky-400 bg-sky-950/60 text-white shadow-sm'
                      : 'border-sky-500 bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-100'
                    : isModal
                      ? 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-slate-700 dark:text-slate-300'
                }`}
              >
                <p className={`font-bold truncate ${isModal ? 'text-[11px]' : 'text-[9.5px]'}`}>
                  {m.label}
                </p>
                <p
                  className={`truncate ${
                    isModal ? 'text-[9px] text-slate-400' : 'text-[8px] text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {m.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Brightness & Effect Speed Sliders */}
      <div className={`grid ${mode !== 'static' ? 'grid-cols-2' : 'grid-cols-1'} gap-2.5 text-[9.5px] font-mono`}>
        <label className="space-y-0.5">
          <span className={`flex justify-between ${isModal ? 'text-slate-300' : 'text-slate-500'}`}>
            <span>Jasność</span>
            <span>{ledCfg.brightnessPct}%</span>
          </span>
          <input
            type="range"
            min={25}
            max={100}
            value={ledCfg.brightnessPct}
            onChange={(e) => onPatchLed({ brightnessPct: Number(e.target.value) })}
            className="w-full"
          />
        </label>

        {mode !== 'static' && (
          <label className="space-y-0.5">
            <span className={`flex justify-between ${isModal ? 'text-slate-300' : 'text-slate-500'}`}>
              <span>Tempo efektu</span>
              <span>{pulseSpeedPct}%</span>
            </span>
            <input
              type="range"
              min={20}
              max={100}
              value={pulseSpeedPct}
              onChange={(e) => onPatchLed({ pulseSpeedPct: Number(e.target.value) })}
              className="w-full"
            />
          </label>
        )}
      </div>
    </div>
  );
};
