import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  Gauge,
  MapPin,
  Monitor,
  Palette,
  RotateCcw,
  Sliders,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import {
  COCKPIT_MIRRORS_MODE_OPTIONS,
  GameGeneralSettings,
  getGeneralSettings,
  GRAPHICS_PRESETS,
  PROMPT_DISTANCE_PRESETS,
  resetGeneralSettings,
  SCENERY_QUALITY_OPTIONS,
  subscribeGeneralSettings,
  TARGET_FPS_OPTIONS,
  updateGeneralSettings,
} from '../game/generalSettings';
import { THEME_OPTIONS, ThemeId } from '../game/theme';
import { AudioMixerPanel } from './AudioMixerPanel';
import { AnimatedFinancialModal } from './ui/AnimatedFinancialModal';

type SettingsTabId = 'appearance' | 'layout' | 'graphics';

interface GeneralSettingsModalProps {
  isOpen: boolean;
  theme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  onClose: () => void;
}

export const GeneralSettingsModal: React.FC<GeneralSettingsModalProps> = ({
  isOpen,
  theme,
  onChangeTheme,
  onClose,
}) => {
  const [tab, setTab] = useState<SettingsTabId>('appearance');
  const [settings, setSettings] = useState<GameGeneralSettings>(() => getGeneralSettings());

  useEffect(() => {
    return subscribeGeneralSettings(setSettings);
  }, []);

  const tabs: Array<{ id: SettingsTabId; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'appearance', label: 'Wygląd i dźwięk', icon: Palette },
    { id: 'layout', label: 'Rozmiary UI', icon: Sliders },
    { id: 'graphics', label: 'Grafika i FPS', icon: Gauge },
  ];

  return (
    <AnimatedFinancialModal
      isOpen={isOpen}
      onClose={onClose}
      zIndexClass="z-[1500]"
      backdropClassName="bg-slate-950/85 backdrop-blur-sm p-3 sm:p-5"
      panelClassName="w-full max-w-2xl max-h-[90dvh] flex flex-col overflow-hidden rounded-2xl border border-emerald-500/35 bg-[#0b1210] text-slate-100 shadow-2xl"
      ariaLabel="Ustawienia ogólne MY LIFE LAB"
    >
      {/* Header */}
      <div className="shrink-0 flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-4 bg-slate-950/80">
        <div>
          <p className="text-[11px] font-medium text-emerald-400">MY LIFE LAB</p>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-white leading-tight">
            Ustawienia ogólne
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Zamknij ustawienia"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="shrink-0 grid grid-cols-3 gap-1 border-b border-slate-800 bg-slate-950/50 p-1.5">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6 text-sm">
        {tab === 'appearance' && (
          <div className="space-y-6">
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-slate-200">
                <Monitor className="w-4 h-4 text-emerald-400" />
                <h3 className="font-semibold">Wygląd ekranu (motyw)</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {THEME_OPTIONS.map((opt) => {
                  const active = theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeTheme(opt.id)}
                      className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? 'border-emerald-400 bg-emerald-600/20 text-emerald-200 ring-1 ring-emerald-500/40'
                          : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-3 pt-4 border-t border-slate-800">
              <div className="flex items-center gap-2 text-slate-200">
                <Volume2 className="w-4 h-4 text-emerald-400" />
                <h3 className="font-semibold">Dźwięki i mikser audio</h3>
              </div>
              <AudioMixerPanel variant="theme" />
            </section>
          </div>
        )}

        {tab === 'layout' && (
          <div className="space-y-6">
            {/* Button Dimensions */}
            <section className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-white">Rozmiar wszystkich przycisków</h3>
                <span className="font-mono text-xs text-emerald-400 tabular-nums">
                  {settings.buttonWidthScalePct}% × {settings.buttonHeightScalePct}%
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 block">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Szerokość przycisków</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {settings.buttonWidthScalePct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={75}
                    max={135}
                    step={5}
                    value={settings.buttonWidthScalePct}
                    onChange={(e) =>
                      updateGeneralSettings({ buttonWidthScalePct: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </label>

                <label className="space-y-1.5 block">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Wysokość przycisków</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {settings.buttonHeightScalePct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={75}
                    max={135}
                    step={5}
                    value={settings.buttonHeightScalePct}
                    onChange={(e) =>
                      updateGeneralSettings({ buttonHeightScalePct: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </label>
              </div>
            </section>

            {/* Notification Dimensions */}
            <section className="space-y-3.5 pt-4 border-t border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-emerald-400" />
                  <h3 className="font-semibold text-white">Rozmiar komunikatów i powiadomień</h3>
                </div>
                <span className="font-mono text-xs text-emerald-400 tabular-nums">
                  {settings.toastWidthScalePct}% × {settings.toastHeightScalePct}%
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 block">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Szerokość powiadomień</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {settings.toastWidthScalePct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={75}
                    max={145}
                    step={5}
                    value={settings.toastWidthScalePct}
                    onChange={(e) =>
                      updateGeneralSettings({ toastWidthScalePct: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </label>

                <label className="space-y-1.5 block">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Wysokość powiadomień</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {settings.toastHeightScalePct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={75}
                    max={145}
                    step={5}
                    value={settings.toastHeightScalePct}
                    onChange={(e) =>
                      updateGeneralSettings({ toastHeightScalePct: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </label>
              </div>
            </section>

            {/* Proximity Action Prompts Distance */}
            <section className="space-y-3.5 pt-4 border-t border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-400" />
                  <h3 className="font-semibold text-white">Odległość komunikatów akcji</h3>
                </div>
                <span className="font-mono text-xs text-emerald-400 tabular-nums">
                  {settings.promptDistancePct}% (~{Math.max(4, Math.round((settings.promptDistancePct / 100) * 14))} m)
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-snug">
                Określa, z jakiej odległości pojawiają się podpowiedzi interakcji, np. „Wejdź do sklepu”, „Wsiądź do samochodu”, przystanki i bankomaty.
              </p>
              <label className="space-y-1.5 block">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Zasięg pojawiania się</span>
                  <span className="font-mono tabular-nums text-slate-200">
                    {settings.promptDistancePct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={200}
                  step={5}
                  value={settings.promptDistancePct}
                  onChange={(e) =>
                    updateGeneralSettings({ promptDistancePct: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {PROMPT_DISTANCE_PRESETS.map((preset) => {
                  const active = settings.promptDistancePct === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => updateGeneralSettings({ promptDistancePct: preset.value })}
                      className={`rounded-xl border px-2.5 py-2 text-center transition-all cursor-pointer ${
                        active
                          ? 'border-emerald-400 bg-emerald-600/20 text-emerald-100 ring-1 ring-emerald-500/40'
                          : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="text-xs font-semibold leading-tight">{preset.label}</div>
                      <div className="font-mono text-[10px] text-slate-400 mt-0.5 tabular-nums">
                        {preset.hint}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Live Preview */}
            <section className="rounded-xl border border-slate-800 bg-slate-950/75 p-4 space-y-3">
              <p className="text-[11px] font-medium text-slate-400">Podgląd na żywo</p>
              <div className="flex flex-col items-start gap-3">
                <div
                  data-ui-toast="true"
                  className="relative overflow-hidden rounded-xl border border-emerald-400/35 bg-slate-950/60 px-4 py-2.5 text-xs font-medium text-emerald-50 backdrop-blur-md"
                >
                  <div className="flex items-center justify-between gap-3 w-full">
                    <span>Przykładowe powiadomienie u góry (przyciemnione tło, timer 6s).</span>
                    <span className="font-mono text-[10px] text-emerald-200/80 shrink-0">6s ×</span>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 h-0.5 bg-emerald-400/70" />
                </div>
                <button
                  type="button"
                  onClick={() => {}}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  Przykładowy przycisk
                </button>
              </div>
            </section>
          </div>
        )}

        {tab === 'graphics' && (
          <div className="space-y-6">
            {/* FPS Counter toggle */}
            <section className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Activity className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-white text-sm leading-tight">
                    Pokaż licznik FPS (lewy górny róg)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5 leading-snug">
                    Wyświetla mały, dyskretny licznik klatek na sekundę w lewym górnym rogu ekranu.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.showFpsCounter}
                onClick={() =>
                  updateGeneralSettings({ showFpsCounter: !settings.showFpsCounter })
                }
                className={`relative shrink-0 h-6 w-11 rounded-full border transition-colors cursor-pointer ${
                  settings.showFpsCounter
                    ? 'bg-emerald-500 border-emerald-400'
                    : 'bg-slate-800 border-slate-600'
                }`}
              >
                <span
                  className={`block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    settings.showFpsCounter ? 'translate-x-5.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </section>

            {/* Quick Optimization Presets */}
            <section className="space-y-2.5">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <h3 className="font-semibold text-white">Szybkie profile optymalizacji</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {GRAPHICS_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateGeneralSettings(preset.patch)}
                    className={`text-left rounded-xl border px-3 py-2.5 transition-all cursor-pointer ${
                      preset.id === 'turbo'
                        ? 'border-amber-500/45 bg-amber-500/10 hover:bg-amber-500/20 text-amber-100'
                        : 'border-slate-800 bg-slate-900 hover:border-emerald-500/50 text-slate-200'
                    }`}
                  >
                    <div className="text-xs font-bold leading-tight">{preset.label}</div>
                    <div className="text-[10.5px] text-slate-400 mt-0.5 leading-snug">
                      {preset.hint}
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Quality Preset */}
            <section className="space-y-3 pt-4 border-t border-slate-800">
              <h3 className="font-semibold text-white">Jakość scenerii</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SCENERY_QUALITY_OPTIONS.map((opt) => {
                  const active = settings.sceneryQuality === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateGeneralSettings({ sceneryQuality: opt.id })}
                      className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
                        active
                          ? 'border-emerald-400 bg-emerald-600/15 ring-1 ring-emerald-500/40'
                          : 'border-slate-800 bg-slate-900 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white text-sm">{opt.label}</span>
                        <span className="font-mono text-[11px] text-emerald-400 tabular-nums">
                          {opt.dprMultiplier.toFixed(2).replace(/\.00$/, '')}× DPR
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400 leading-snug">{opt.shortDesc}</p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Internal Resolution Scale */}
            <section className="space-y-2.5 pt-4 border-t border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-white">Skala rozdzielczości renderowania</h3>
                <span className="font-mono text-xs text-emerald-400 tabular-nums">
                  {settings.resolutionScalePct}%
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-snug">
                Obniżenie rozdzielczości samego płótna gry (np. 70%–85%) mocno zwiększa FPS bez zmniejszania ostrości napisów i menu.
              </p>
              <input
                type="range"
                min={50}
                max={100}
                step={5}
                value={settings.resolutionScalePct}
                onChange={(e) =>
                  updateGeneralSettings({ resolutionScalePct: Number(e.target.value) })
                }
                className="w-full accent-emerald-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500">
                <span>50% (maks. FPS)</span>
                <span>75%</span>
                <span>100% (pełna ostrość)</span>
              </div>
            </section>

            {/* Target FPS */}
            <section className="space-y-3 pt-4 border-t border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-white">Docelowa liczba klatek (FPS)</h3>
                <span className="font-mono text-xs text-emerald-400 tabular-nums">
                  {settings.targetFps === 0 ? 'Bez limitu' : `${settings.targetFps} FPS`}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {TARGET_FPS_OPTIONS.map((opt) => {
                  const active = settings.targetFps === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateGeneralSettings({ targetFps: opt.value })}
                      className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2.5 text-center transition-all cursor-pointer ${
                        active
                          ? 'border-emerald-400 bg-emerald-600/20 text-emerald-100 ring-1 ring-emerald-500/40'
                          : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span className="font-mono text-xs font-bold tabular-nums">{opt.label}</span>
                      <span className="text-[10px] text-slate-400 mt-0.5 leading-tight">{opt.hint}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Rendering Optimization Toggles */}
            <section className="space-y-2.5 pt-4 border-t border-slate-800">
              <h3 className="font-semibold text-white">Optymalizacja renderowania (większe FPS)</h3>
              <div className="space-y-2">
                {(
                  [
                    {
                      key: 'disableShadowsGlow',
                      title: 'Wyłącz cienie i poświaty (shadowBlur)',
                      desc: 'Usuwa kosztowne rozmycie świateł, neonów i reflektorów — największy zysk FPS.',
                    },
                    {
                      key: 'disableWeatherEffects',
                      title: 'Wyłącz efekty pogodowe',
                      desc: 'Ukrywa krople deszczu, śnieg, liście i mgłę ekranową (fizyka jazdy bez zmian).',
                    },
                    {
                      key: 'reduceParticlesAndSkids',
                      title: 'Ogranicz cząsteczki i ślady opon',
                      desc: 'Redukuje dym, iskry i wyłącza rysowanie śladów hamowania na asfalcie.',
                    },
                    {
                      key: 'disablePostProcessing',
                      title: 'Wyłącz post-processing',
                      desc: 'Wyłącza filtry pełnoekranowe, winiety i rozmycia nakładane po każdej klatce.',
                    },
                    {
                      key: 'disableImageSmoothing',
                      title: 'Wyłącz wygładzanie obrazu (szybszy blit)',
                      desc: 'Przyspiesza skalowanie grafik i tekstur na starszych telefonach.',
                    },
                  ] as const
                ).map((item) => {
                  const checked = settings[item.key];
                  return (
                    <div
                      key={item.key}
                      className="rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-100 leading-tight">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {item.desc}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={checked}
                        onClick={() => updateGeneralSettings({ [item.key]: !checked })}
                        className={`relative shrink-0 h-6 w-11 rounded-full border transition-colors cursor-pointer ${
                          checked
                            ? 'bg-emerald-500 border-emerald-400'
                            : 'bg-slate-800 border-slate-600'
                        }`}
                      >
                        <span
                          className={`block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                            checked ? 'translate-x-5.5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Cockpit Mirrors Mode */}
            <section className="space-y-2.5 pt-4 border-t border-slate-800">
              <h3 className="font-semibold text-white">Lusterka w kokpicie 3D</h3>
              <p className="text-xs text-slate-400 leading-snug">
                Trzy żywe lusterka renderują osobne widoki podczas jazdy. Tryb oszczędny lub wyłączony znacząco przyspiesza jazdę.
              </p>
              <div className="grid grid-cols-3 gap-2">
                {COCKPIT_MIRRORS_MODE_OPTIONS.map((opt) => {
                  const active = settings.cockpitMirrorsMode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateGeneralSettings({ cockpitMirrorsMode: opt.value })}
                      className={`rounded-xl border px-2.5 py-2 text-center transition-all cursor-pointer ${
                        active
                          ? 'border-emerald-400 bg-emerald-600/20 text-emerald-100 ring-1 ring-emerald-500/40'
                          : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="text-xs font-bold leading-tight">{opt.label}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{opt.hint}</div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-950/90 px-5 py-3.5">
        <button
          type="button"
          onClick={() => resetGeneralSettings()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Przywróć domyślne
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
        >
          Gotowe
        </button>
      </div>
    </AnimatedFinancialModal>
  );
};
