import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Check,
  Image as ImageIcon,
  Landmark,
  Maximize2,
  Moon,
  Scale,
  Settings,
  Shield,
  ShieldCheck,
  Smartphone,
  Sun,
  Upload,
  Wrench,
  Zap,
} from 'lucide-react';
import { formatGameTime, formatShortDatePL } from '../../game/catalog';
import {
  getActivePhoneRecord,
  getEffectivePhoneChargeSource,
  getPlayerLocationZone,
  setPhoneChargingState,
} from '../../game/engine';
import {
  getCarKeyDisplayGraphicUrl,
  normalizeCarKeySettings,
  resolveActivePlayerKeyVehicle,
} from '../../game/carKeys';
import {
  formatPhoneBatteryMinutes,
  formatPhoneChargeGameTime,
  getPhoneById,
  getPhoneColorById,
  PHONE_SCALE_OPTIONS,
  PhoneDisplayScale,
} from '../../game/phones';
import { ThemeId } from '../../game/theme';
import { SaveGame } from '../../game/types';
import { AudioMixerPanel } from '../AudioMixerPanel';
import { PhoneBackPreview } from './PhoneBackPreview';
import {
  compressWallpaperImageFile,
  PHONE_WALLPAPERS,
  resolvePhoneWallpaper,
} from './phoneWallpapers';

interface PhoneSettingsAppProps {
  save: SaveGame;
  theme: ThemeId;
  onChangeTheme: (next: ThemeId) => void;
  onUpdateSave: (next: SaveGame) => void;
  onOpenGsmService?: () => void;
}

export const PhoneSettingsApp: React.FC<PhoneSettingsAppProps> = ({
  save,
  theme,
  onChangeTheme,
  onUpdateSave,
  onOpenGsmService,
}) => {
  const savedWallpaper = save.phoneWallpaper || 'preset:blue_violet';
  const [draftWallpaper, setDraftWallpaper] = useState<string>(savedWallpaper);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraftWallpaper(savedWallpaper);
  }, [savedWallpaper]);

  const phone = getPhoneById(save.activePhoneId);
  const activeRecord = getActivePhoneRecord(save);
  const activeColor = getPhoneColorById(activeRecord.colorId);
  const currentScale: PhoneDisplayScale = save.phoneScale || 'normal';
  const resolvedDraft = resolvePhoneWallpaper(draftWallpaper);
  const isChanged = draftWallpaper !== savedWallpaper;

  const handleSelectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setNotice(null);
    try {
      const compressed = await compressWallpaperImageFile(file);
      setDraftWallpaper(compressed);
      setNotice({
        ok: true,
        text: 'Wczytano własne zdjęcie do podglądu. Kliknij „Zastosuj tapetę”, aby zapisać.',
      });
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Nie udało się wczytać zdjęcia.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleApplyWallpaper = () => {
    onUpdateSave({
      ...save,
      phoneWallpaper: draftWallpaper,
    });
    setNotice({
      ok: true,
      text: `Tapeta „${resolvedDraft.label}” została zapisana na pulpicie smartfona.`,
    });
  };

  return (
    <div className="flex flex-col h-full bg-[#F1F5F9] dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-100 select-none">
      {/* Header */}
      <div className="px-3.5 py-3 bg-white dark:bg-[#111827] border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-8 w-8 rounded-xl bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center shrink-0">
            <Settings className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold truncate">
              Ustawienia telefonu
            </h2>
            <p className="text-[10px] text-[#475569] dark:text-slate-400 truncate">
              {phone.name} — {activeColor.name}
            </p>
          </div>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3.5">
        {notice && (
          <div
            className={`rounded-xl border px-3 py-2 text-[11px] font-medium flex items-center justify-between gap-2 ${
              notice.ok
                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200'
                : 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-[10px] font-bold opacity-75 hover:opacity-100 cursor-pointer shrink-0"
            >
              OK
            </button>
          </div>
        )}

        {/* SECTION 0: ACTIVE DEVICE, HOUSING COLOR & INSURANCE */}
        <section className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 shadow-xs">
          <div className="flex items-center gap-3">
            <PhoneBackPreview phone={phone} colorId={activeRecord.colorId} size="sm" />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Twoje urządzenie
              </p>
              <h3 className="text-xs font-bold text-[#0F172A] dark:text-white leading-snug">
                {phone.name} — {activeColor.name}
              </h3>
              <p className="text-[10px] text-[#475569] dark:text-slate-400">
                Wariant plecków: <span className="font-semibold text-[#0F172A] dark:text-slate-200">{activeColor.shortName}</span>
                {activeColor.category === 'individual' ? ' (Indywidualny)' : ' (Standardowy)'}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-bold border ${
                    activeRecord.insuranceTier === 'premium'
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : activeRecord.insuranceTier === 'standard'
                        ? 'border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                        : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Shield className="w-2.5 h-2.5" />
                  {activeRecord.insuranceTier === 'premium'
                    ? 'Polisa Premium (100%)'
                    : activeRecord.insuranceTier === 'standard'
                      ? 'Polisa Standardowa'
                      : 'Brak ubezpieczenia'}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 1: WHOLE-APP LIGHT / DARK THEME SWITCHER */}
        <section className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-[#0F172A] dark:text-white">
                🌓 Wygląd i motyw aplikacji
              </h3>
              <p className="text-[10px] text-[#475569] dark:text-slate-400 mt-0.5">
                Zmienia motyw całej gry i aplikacji telefonu (z wyjątkiem mObywatela).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              className={`min-h-[54px] rounded-xl border p-2.5 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                theme === 'dark'
                  ? 'border-sky-500 bg-[#0B1120] text-white ring-1 ring-sky-500/60 shadow-sm'
                  : 'border-[#E2E8F0] dark:border-slate-700 bg-slate-900/90 text-slate-200 hover:border-slate-500'
              }`}
            >
              <div className="h-8 w-8 rounded-lg bg-slate-800 text-sky-400 flex items-center justify-center shrink-0">
                <Moon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold leading-tight">Motyw Ciemny</p>
                <p className="text-[9px] text-slate-400 leading-tight mt-0.5">
                  Dark Mode (#0B1120)
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              className={`min-h-[54px] rounded-xl border p-2.5 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                theme === 'light'
                  ? 'border-sky-600 bg-[#F1F5F9] text-[#0F172A] ring-1 ring-sky-500/50 shadow-sm'
                  : 'border-[#E2E8F0] dark:border-slate-700 bg-white text-[#0F172A] hover:border-slate-400'
              }`}
            >
              <div className="h-8 w-8 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                <Sun className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold leading-tight">Motyw Biały</p>
                <p className="text-[9px] text-[#475569] leading-tight mt-0.5">
                  Light Mode (#F1F5F9)
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* SECTION 1B: GAME AUDIO & VOLUME MIXER */}
        <section className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 shadow-xs">
          <AudioMixerPanel
            variant="theme"
            title="Głośność dźwięków w grze"
          />
        </section>

        {/* SECTION 1A: PERMANENT SMARTPHONE SIZE SETTING */}
        <section className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 shadow-xs space-y-2.5">
          <div>
            <h3 className="text-xs font-bold text-[#0F172A] dark:text-white flex items-center gap-1.5">
              <Maximize2 className="w-3.5 h-3.5 text-sky-500" />
              Rozmiar smartfona (zapis na stałe)
            </h3>
            <p className="text-[10px] text-[#475569] dark:text-slate-400 mt-0.5">
              Pomniejsz okno telefonu na stałe — ustawienie zapisuje się w autozapisie i pliku JSON.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {PHONE_SCALE_OPTIONS.map((opt) => {
              const selected = currentScale === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onUpdateSave({
                      ...save,
                      phoneScale: opt.id as PhoneDisplayScale,
                    });
                    setNotice({
                      ok: true,
                      text: `Zapisano stały rozmiar smartfona: ${opt.label} (${opt.pctLabel}).`,
                    });
                  }}
                  className={`rounded-xl border p-2 text-center transition-all cursor-pointer ${
                    selected
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/20 text-sky-900 dark:text-white ring-1 ring-sky-500/40'
                      : 'border-[#E2E8F0] dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-[#0F172A] dark:text-slate-300 hover:border-slate-400'
                  }`}
                >
                  <p className="text-[11px] font-bold leading-tight">{opt.label}</p>
                  <p className="font-mono text-[10px] font-semibold text-sky-600 dark:text-sky-400 mt-0.5">
                    {opt.pctLabel}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* SECTION 1B: KLUCZYK SAMOCHODOWY */}
        {(() => {
          const keySettings = normalizeCarKeySettings(save.carKeySettings);
          const activeVehicle = resolveActivePlayerKeyVehicle(save);
          const profile = activeVehicle?.keyProfile;
          const previewScale = Math.max(0.5, Math.min(2, keySettings.sizePct / 100));

          const updateKeySettings = (nextSet: typeof keySettings) => {
            onUpdateSave({
              ...save,
              carKeySettings: nextSet,
            });
          };

          return (
            <section className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-white">
                    KLUCZYK SAMOCHODOWY
                  </h3>
                  <p className="text-[10px] text-[#475569] dark:text-slate-400 mt-0.5">
                    Rozmiar i pozycja kluczyka na ekranie, Keyless Go oraz efekty zamków w scenerii.
                  </p>
                </div>
              </div>

              {profile && activeVehicle ? (
                <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/50 p-3 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Podgląd na żywo ({keySettings.sizePct}%)
                      </p>
                      <p className="text-xs font-black text-[#0F172A] dark:text-white truncate">
                        {activeVehicle.config.brand} {activeVehicle.config.modelName} ({activeVehicle.plateNumber})
                      </p>
                      <p className="text-[10px] text-sky-600 dark:text-sky-400 truncate mt-0.5">
                        {profile.label} {profile.hasKeyless ? '· Keyless Go' : ''}
                      </p>
                    </div>
                  </div>
                  {/* Transparent key preview without box/frame around the key itself; scales live with sizePct */}
                  <div className="flex flex-col items-center justify-center min-h-[112px] py-2 overflow-hidden">
                    <div
                      className="flex flex-col items-center transition-transform duration-100"
                      style={{ transform: `scale(${previewScale})` }}
                    >
                      <img
                        src={getCarKeyDisplayGraphicUrl(profile)}
                        alt={profile.brandLabel}
                        className="w-12 h-12 object-contain"
                        style={{
                          background: 'transparent',
                          filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.45))',
                        }}
                        referrerPolicy="no-referrer"
                      />
                      <span
                        className={`mt-0.5 text-[9px] font-black font-mono uppercase tracking-wider ${
                          profile.isLocked
                            ? 'text-rose-500 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {profile.isLocked ? 'ZAMKNIĘTE' : 'OTWARTE'}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-2.5 text-[11px] text-slate-500 dark:text-slate-400 text-center">
                  Brak aktywnego pojazdu — kluczyk pojawi się automatycznie po zakupie, wynajmie lub przejęciu auta.
                </div>
              )}

              {/* Size Slider (50% - 200%) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-slate-700 dark:text-slate-300">Rozmiar kluczyka (50%–200%)</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sky-600 dark:text-sky-400">{keySettings.sizePct}%</span>
                    {keySettings.sizePct !== 100 && (
                      <button
                        type="button"
                        onClick={() => updateKeySettings({ ...keySettings, sizePct: 100 })}
                        className="text-[10px] font-semibold text-slate-500 hover:text-sky-500 cursor-pointer"
                      >
                        (100%)
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="range"
                  min="50"
                  max="200"
                  step="5"
                  value={keySettings.sizePct}
                  onChange={(e) =>
                    updateKeySettings({
                      ...keySettings,
                      sizePct: Number(e.target.value),
                    })
                  }
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>

              {/* Position Info & Reset Button */}
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  Pozycja: {keySettings.posX !== null ? `X:${keySettings.posX}, Y:${keySettings.posY}` : 'Domyślna (prawy górny róg)'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    updateKeySettings({
                      ...keySettings,
                      posX: null,
                      posY: null,
                    });
                    setNotice({
                      ok: true,
                      text: 'Przywrócono domyślną pozycję kluczyka (prawy górny róg).',
                    });
                  }}
                  className="rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 px-2.5 py-1 text-[10px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Przywróć pozycję
                </button>
              </div>

              {/* Keyless Toggles */}
              <div className="space-y-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  System Keyless (jeśli pojazd obsługuje)
                </p>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Automatyczne otwieranie przy podejściu
                  </span>
                  <input
                    type="checkbox"
                    checked={keySettings.keylessAutoUnlock}
                    onChange={(e) =>
                      updateKeySettings({
                        ...keySettings,
                        keylessAutoUnlock: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-sky-500 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Automatyczne zamykanie przy odejściu
                  </span>
                  <input
                    type="checkbox"
                    checked={keySettings.keylessAutoLock}
                    onChange={(e) =>
                      updateKeySettings({
                        ...keySettings,
                        keylessAutoLock: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-sky-500 cursor-pointer"
                  />
                </div>

                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-slate-700 dark:text-slate-300">Odległość wykrywania gracza</span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400">
                      {(Math.round(keySettings.keylessRangePx * 0.035 * 10) / 10).toFixed(1)} m ({keySettings.keylessRangePx} px)
                    </span>
                  </div>
                  <input
                    type="range"
                    min="85"
                    max="250"
                    step="5"
                    value={keySettings.keylessRangePx}
                    onChange={(e) =>
                      updateKeySettings({
                        ...keySettings,
                        keylessRangePx: Number(e.target.value),
                      })
                    }
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Effects Toggles */}
              <div className="space-y-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Efekty w scenerii
                </p>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Animacja kierunkowskazów w scenerii
                  </span>
                  <input
                    type="checkbox"
                    checked={keySettings.blinkerAnimationEnabled}
                    onChange={(e) =>
                      updateKeySettings({
                        ...keySettings,
                        blinkerAnimationEnabled: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-sky-500 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Dźwięk zamka centralnego
                  </span>
                  <input
                    type="checkbox"
                    checked={keySettings.lockSoundEnabled}
                    onChange={(e) =>
                      updateKeySettings({
                        ...keySettings,
                        lockSoundEnabled: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-sky-500 cursor-pointer"
                  />
                </div>
              </div>
            </section>
          );
        })()}

        {/* SECTION 1C: BATTERY, HEALTH, SCREEN DIAGNOSTICS & CHARGING */}
        {(() => {
          const maxChargeCap = Math.max(70, Math.min(100, Math.round(activeRecord.maxChargeCapPct)));
          const batteryHealthPct = Math.max(50, Math.min(100, Math.round(activeRecord.batteryHealthPct)));
          const batteryPct =
            typeof save.phoneBatteryPct === 'number' && Number.isFinite(save.phoneBatteryPct)
              ? Math.max(0, Math.min(maxChargeCap, Math.round(save.phoneBatteryPct)))
              : maxChargeCap;
          const playerZone = getPlayerLocationZone(save);
          const effectiveSource = getEffectivePhoneChargeSource(save);
          const canChargeHere = playerZone === 'dom' || playerZone === 'auto';
          const isCharging = canChargeHere && effectiveSource !== 'brak' && batteryPct < maxChargeCap;
          const isBatteryWeak = batteryHealthPct < 80;
          const hasScreenBurnIn = Boolean(activeRecord.screenBurnIn);
          const needsService = isBatteryWeak || hasScreenBurnIn || batteryHealthPct < 95;
          return (
            <section className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-[#0F172A] dark:text-white flex items-center gap-1.5">
                    <BatteryCharging className="w-3.5 h-3.5 text-emerald-500" />
                    Bateria i stan techniczny
                  </h3>
                  <p className="text-[10px] text-[#475569] dark:text-slate-400 mt-0.5">
                    Zsynchronizowane z zegarem gry (1x–10x) i diagnostyką GSM
                  </p>
                </div>
                <span
                  className={`font-mono text-sm font-bold tabular-nums ${
                    isCharging
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : batteryPct <= 15
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-[#0F172A] dark:text-white'
                  }`}
                >
                  {isCharging ? `⚡ ${batteryPct}%` : `${batteryPct}%`}
                  {maxChargeCap < 100 && (
                    <span className="text-[10px] text-amber-500 ml-0.5">/{maxChargeCap}%</span>
                  )}
                </span>
              </div>

              <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    isCharging
                      ? 'bg-emerald-500'
                      : batteryPct <= 15
                        ? 'bg-rose-500'
                        : batteryPct <= 35
                          ? 'bg-amber-500'
                          : 'bg-sky-500'
                  }`}
                  style={{ width: `${batteryPct}%` }}
                />
              </div>

              {/* Battery Health & Screen Diagnostics */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[#0F172A] dark:text-slate-200">
                    🔋 Kondycja baterii
                  </span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      isBatteryWeak
                        ? 'text-rose-600 dark:text-rose-400'
                        : batteryHealthPct < 90
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {batteryHealthPct}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      isBatteryWeak
                        ? 'bg-rose-500'
                        : batteryHealthPct < 90
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                    style={{ width: `${batteryHealthPct}%` }}
                  />
                </div>
                {isBatteryWeak && (
                  <p className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 flex items-start gap-1">
                    <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                    <span>
                      Słaba żywotność baterii (maks. ładowanie {maxChargeCap}%) — wymagana wymiana w Serwisie GSM.
                    </span>
                  </p>
                )}

                <div className="pt-1 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#0F172A] dark:text-slate-200">
                    📱 Stan ekranu
                  </span>
                  <span
                    className={`font-semibold text-right ${
                      hasScreenBurnIn
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {hasScreenBurnIn
                      ? 'Wykryto przebarwienia matrycy'
                      : 'Idealny (brak przebarwień)'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px] text-[#475569] dark:text-slate-400">
                <div className="rounded-lg bg-slate-50 dark:bg-slate-900/70 px-2.5 py-1.5 border border-[#E2E8F0] dark:border-slate-800">
                  <p className="text-[9px] uppercase tracking-wider">Czas pracy (aktywny)</p>
                  <p className="font-mono font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5">
                    {formatPhoneBatteryMinutes(phone.batteryLifeMinutes)} (1x)
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-slate-900/70 px-2.5 py-1.5 border border-[#E2E8F0] dark:border-slate-800">
                  <p className="text-[9px] uppercase tracking-wider">Pełne ładowanie</p>
                  <p className="font-mono font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5">
                    {phone.chargeWatts}W · {formatPhoneChargeGameTime(phone.chargeSeconds)}
                  </p>
                </div>
              </div>

              {canChargeHere ? (
                <button
                  type="button"
                  disabled={batteryPct >= maxChargeCap && !isCharging}
                  onClick={() => onUpdateSave(setPhoneChargingState(save, !isCharging))}
                  className={`w-full min-h-[38px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-55 ${
                    isCharging
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white'
                  }`}
                >
                  <Zap className={`w-3.5 h-3.5 ${isCharging ? 'fill-current' : ''}`} />
                  {batteryPct >= maxChargeCap
                    ? maxChargeCap < 100
                      ? `Osiągnięto maks. limit baterii (${maxChargeCap}%)`
                      : 'Bateria w pełni naładowana (100%)'
                    : isCharging
                      ? 'Odłącz ładowarkę (przejdź na baterię)'
                      : playerZone === 'auto'
                        ? 'Ładuj telefon w aucie'
                        : `Podłącz ładowarkę (${phone.chargeWatts}W)`}
                </button>
              ) : (
                <p className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-3 py-2 text-[11px] text-[#475569] dark:text-slate-400 text-center">
                  Poza mieszkaniem i samochodem ładowanie jest niedostępne.
                </p>
              )}

              {onOpenGsmService && (needsService || activeRecord.insuranceTier !== 'brak') && (
                <button
                  type="button"
                  onClick={onOpenGsmService}
                  className={`w-full min-h-[38px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    isBatteryWeak || hasScreenBurnIn
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-xs'
                      : 'border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300'
                  }`}
                >
                  <Wrench className="w-3.5 h-3.5" />
                  {isBatteryWeak || hasScreenBurnIn
                    ? 'Zgłoś usterkę w Serwisie GSM'
                    : 'Otwórz Serwis GSM i Reklamacje'}
                </button>
              )}
            </section>
          );
        })()}

        {/* SECTION 2: WALLPAPER PREVIEW & GALLERY */}
        <section className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-[#0F172A] dark:text-white">
                🖼️ Tapeta telefonu
              </h3>
              <p className="text-[10px] text-[#475569] dark:text-slate-400">
                Podgląd na żywo i wybór tła pulpitu
              </p>
            </div>
            <span className="text-[10px] font-semibold text-sky-600 dark:text-sky-400 truncate max-w-[120px]">
              {resolvedDraft.label}
            </span>
          </div>

          {/* Mini Phone Live Preview */}
          <div className="flex flex-col items-center gap-2.5">
            <div
              className="relative w-36 h-56 rounded-[22px] border-[3px] border-slate-800 shadow-lg overflow-hidden flex flex-col justify-between p-2.5"
              style={{
                backgroundColor: resolvedDraft.isLight ? '#f1f5f9' : '#0f172a',
                backgroundImage: resolvedDraft.imageUrl
                  ? `url(${resolvedDraft.imageUrl})`
                  : resolvedDraft.gradientCss,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            >
              {resolvedDraft.imageUrl && (
                <div
                  className={`pointer-events-none absolute inset-0 ${
                    resolvedDraft.isLight ? 'bg-white/20' : 'bg-slate-950/35'
                  }`}
                />
              )}
              <div className="relative z-10 text-center pt-1.5">
                <p
                  className={`font-display text-lg font-light tabular-nums leading-none ${
                    resolvedDraft.isLight ? 'text-[#0F172A]' : 'text-white drop-shadow'
                  }`}
                >
                  {formatGameTime(save.currentTimeMinutes)}
                </p>
                <p
                  className={`text-[8px] mt-0.5 ${
                    resolvedDraft.isLight ? 'text-[#475569]' : 'text-slate-200 drop-shadow'
                  }`}
                >
                  {formatShortDatePL(save.currentDate)}
                </p>
              </div>

              <div className="relative z-10 grid grid-cols-3 gap-1.5 pb-1">
                <div className="flex flex-col items-center gap-0.5">
                  <div className="h-7 w-7 rounded-lg bg-white shadow flex items-center justify-center text-[#ae0018]">
                    <Landmark className="w-3.5 h-3.5" />
                  </div>
                  <span
                    className={`text-[7px] font-semibold ${
                      resolvedDraft.isLight ? 'text-[#0F172A]' : 'text-white drop-shadow'
                    }`}
                  >
                    mBank
                  </span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <div className="h-7 w-7 rounded-lg bg-white shadow flex items-center justify-center text-[#dc143c]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                  </div>
                  <span
                    className={`text-[7px] font-semibold ${
                      resolvedDraft.isLight ? 'text-[#0F172A]' : 'text-white drop-shadow'
                    }`}
                  >
                    mObywatel
                  </span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <div className="h-7 w-7 rounded-lg bg-[#0d1b3e] shadow flex items-center justify-center text-[#eab308]">
                    <Scale className="w-3.5 h-3.5" />
                  </div>
                  <span
                    className={`text-[7px] font-semibold ${
                      resolvedDraft.isLight ? 'text-[#0F172A]' : 'text-white drop-shadow'
                    }`}
                  >
                    mSĄD
                  </span>
                </div>
              </div>
            </div>

            {/* Apply Wallpaper & Upload Custom File */}
            <div className="w-full space-y-2">
              <button
                type="button"
                disabled={!isChanged}
                onClick={handleApplyWallpaper}
                className={`w-full min-h-[42px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  isChanged
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-default'
                }`}
              >
                <Check className="w-4 h-4" />
                {isChanged ? 'Zastosuj tapetę' : 'Aktualna tapeta jest aktywna'}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleSelectFile}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F1F5F9] dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 px-3 py-2 text-xs font-semibold text-[#0F172A] dark:text-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                {uploading ? 'Przetwarzanie zdjęcia...' : '📁 Wybierz własne zdjęcie z urządzenia'}
              </button>
            </div>
          </div>

          {/* Built-in Wallpaper Gallery */}
          <div className="space-y-1.5 pt-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#475569] dark:text-slate-400 flex items-center gap-1">
              <ImageIcon className="w-3 h-3" />
              Galeria wbudowanych tapet ({PHONE_WALLPAPERS.length})
            </p>
            <div className="grid grid-cols-2 gap-2">
              {PHONE_WALLPAPERS.map((wp) => {
                const selected = draftWallpaper === wp.id;
                const active = savedWallpaper === wp.id;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => {
                      setDraftWallpaper(wp.id);
                      setNotice(null);
                    }}
                    className={`group relative rounded-xl border overflow-hidden text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-sky-500 ring-2 ring-sky-500/40'
                        : 'border-[#E2E8F0] dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                    }`}
                  >
                    <div
                      className="h-20 w-full relative flex items-end p-2"
                      style={{
                        backgroundColor: wp.isLight ? '#f1f5f9' : '#0f172a',
                        backgroundImage: wp.imageUrl
                          ? `url(${wp.imageUrl})`
                          : wp.gradientCss,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                    >
                      <div
                        className={`absolute inset-0 ${
                          wp.isLight
                            ? 'bg-gradient-to-t from-white/90 via-white/30 to-transparent'
                            : 'bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent'
                        }`}
                      />
                      {active && (
                        <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[8px] font-bold text-white shadow">
                          <Check className="w-2.5 h-2.5" />
                          Aktywna
                        </span>
                      )}
                      <div className="relative z-10 min-w-0">
                        <p
                          className={`text-[11px] font-bold leading-tight truncate ${
                            wp.isLight ? 'text-[#0F172A]' : 'text-white'
                          }`}
                        >
                          {wp.label}
                        </p>
                        <p
                          className={`text-[9px] leading-tight truncate ${
                            wp.isLight ? 'text-[#475569]' : 'text-slate-300'
                          }`}
                        >
                          {wp.subtitle}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {resolvedDraft.isCustom && (
            <div className="rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50 dark:bg-sky-950/40 px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-sky-900 dark:text-sky-200 font-medium">
                <Smartphone className="w-3.5 h-3.5" />
                Wybrano własne zdjęcie
              </span>
              <button
                type="button"
                onClick={() => setDraftWallpaper('preset:blue_violet')}
                className="text-[10px] font-bold text-sky-700 dark:text-sky-300 hover:underline cursor-pointer"
              >
                Przywróć domyślną
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
