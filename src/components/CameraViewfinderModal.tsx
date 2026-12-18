import React, { useEffect, useState } from 'react';
import { Camera, X, Zap, ZapOff } from 'lucide-react';
import type { ElectronicsItemSpec } from '../game/mallAndWardrobe';

export interface CameraTargetCandidate {
  key: string;
  source: 'parked' | 'traffic' | 'owned';
  label: string;
  brand: string;
  modelName: string;
  hp: number;
  marketValue: number;
  x: number;
  y: number;
  distancePx: number;
  isSportsCar: boolean;
  isSupercar: boolean;
  isMoving: boolean;
  alreadyPaidToday: boolean;
  paintHex: string;
  screenX: number;
  screenY: number;
}

export interface LastCapturedShotPreview {
  dataUrl: string;
  carLabel: string;
  rating: number;
  usedFlash: boolean;
  rewardPln: number;
  isSportsCar: boolean;
  isSupercar: boolean;
  summaryText: string;
}

interface CameraViewfinderModalProps {
  camera: ElectronicsItemSpec;
  candidates: CameraTargetCandidate[];
  selectedKey: string | null;
  onSelectKey: (key: string) => void;
  flashEnabled: boolean;
  onToggleFlash: () => void;
  isNight: boolean;
  spottedPhotosCount: number;
  lastShot: LastCapturedShotPreview | null;
  flashBurstActive: boolean;
  shutterBlinkActive: boolean;
  onShoot: (target: CameraTargetCandidate | null) => void;
  onClose: () => void;
}

export const CameraViewfinderModal: React.FC<CameraViewfinderModalProps> = ({
  camera,
  candidates,
  selectedKey,
  onSelectKey,
  flashEnabled,
  onToggleFlash,
  isNight,
  spottedPhotosCount,
  lastShot,
  flashBurstActive,
  shutterBlinkActive,
  onShoot,
  onClose,
}) => {
  const [pulseTick, setPulseTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setPulseTick((t) => t + 1), 650);
    return () => window.clearInterval(id);
  }, []);

  const selectedTarget =
    candidates.find((c) => c.key === selectedKey) ?? candidates[0] ?? null;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.code === 'KeyF' || e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        e.stopPropagation();
        onToggleFlash();
        return;
      }
      if (e.code === 'Space' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        onShoot(selectedTarget);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'Tab') {
        if (candidates.length > 1) {
          e.preventDefault();
          e.stopPropagation();
          const curIdx = selectedTarget
            ? candidates.findIndex((c) => c.key === selectedTarget.key)
            : 0;
          const next = candidates[(curIdx + 1) % candidates.length];
          if (next) onSelectKey(next.key);
        }
      }
      if (e.key === 'ArrowLeft') {
        if (candidates.length > 1) {
          e.preventDefault();
          e.stopPropagation();
          const curIdx = selectedTarget
            ? candidates.findIndex((c) => c.key === selectedTarget.key)
            : 0;
          const prev = candidates[(curIdx - 1 + candidates.length) % candidates.length];
          if (prev) onSelectKey(prev.key);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [candidates, onClose, onSelectKey, onShoot, onToggleFlash, selectedTarget]);

  const isoVal = flashEnabled
    ? isNight
      ? '800'
      : '100'
    : isNight
      ? '6400'
      : '200';
  const shutterVal = selectedTarget?.isMoving
    ? isNight && !flashEnabled
      ? '1/250'
      : '1/1600'
    : '1/640';
  const apertureVal =
    (camera.cameraTier ?? 1) >= 3
      ? 'f/1.4'
      : (camera.cameraTier ?? 1) === 2
        ? 'f/1.8'
        : 'f/3.5';

  const isLockedSport = Boolean(selectedTarget?.isSportsCar || selectedTarget?.isSupercar);
  const bracketColor = selectedTarget
    ? selectedTarget.isSupercar
      ? 'border-amber-400'
      : selectedTarget.isSportsCar
        ? 'border-emerald-400'
        : 'border-white/75'
    : 'border-white/45';

  const clampedX = selectedTarget
    ? Math.max(96, Math.min(window.innerWidth - 96, selectedTarget.screenX))
    : null;
  const clampedY = selectedTarget
    ? Math.max(108, Math.min(window.innerHeight - 168, selectedTarget.screenY))
    : null;

  return (
    <div className="fixed inset-0 z-[115] pointer-events-none select-none overflow-hidden">
      {/* Subtle viewfinder vignette frame */}
      <div
        className="absolute inset-0 transition-opacity duration-150"
        style={{
          boxShadow: 'inset 0 0 110px 28px rgba(0, 0, 0, 0.58)',
        }}
      />

      {/* Rule-of-thirds grid */}
      <div className="absolute inset-x-10 inset-y-16 sm:inset-x-20 sm:inset-y-20 pointer-events-none">
        <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/15" />
        <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/15" />
        <div className="absolute top-1/3 left-0 right-0 h-px bg-white/15" />
        <div className="absolute top-2/3 left-0 right-0 h-px bg-white/15" />

        {/* Outer viewfinder corner marks */}
        <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-white/70" />
        <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-white/70" />
        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-white/70" />
        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-white/70" />
      </div>

      {/* Live AF lock reticle directly over the targeted car */}
      {selectedTarget && clampedX !== null && clampedY !== null && (
        <div
          className="absolute pointer-events-none transition-[left,top] duration-75"
          style={{
            left: `${clampedX}px`,
            top: `${clampedY}px`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div
            className={`relative w-28 h-20 transition-transform duration-200 ${
              pulseTick % 2 === 0 ? 'scale-100' : 'scale-[1.04]'
            }`}
          >
            <div className={`absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 ${bracketColor}`} />
            <div className={`absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 ${bracketColor}`} />
            <div className={`absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 ${bracketColor}`} />
            <div className={`absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 ${bracketColor}`} />
            <div
              className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full ${
                selectedTarget.isSupercar
                  ? 'bg-amber-400'
                  : selectedTarget.isSportsCar
                    ? 'bg-emerald-400'
                    : 'bg-white'
              }`}
            />
          </div>
          <div className="mt-1 flex flex-col items-center">
            <div className="px-2 py-0.5 rounded bg-slate-950/85 border border-white/15 backdrop-blur-sm flex items-center gap-1.5 whitespace-nowrap shadow-lg">
              {selectedTarget.isSupercar && (
                <span className="text-[9px] font-black uppercase text-amber-400">SUPERCAR</span>
              )}
              {!selectedTarget.isSupercar && selectedTarget.isSportsCar && (
                <span className="text-[9px] font-black uppercase text-emerald-400">SPORT</span>
              )}
              <span className="text-[11px] font-bold text-white">{selectedTarget.label}</span>
              {selectedTarget.hp > 0 && (
                <span className="text-[10px] font-mono text-slate-300">{selectedTarget.hp} KM</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Xenon flash burst overlay */}
      {flashBurstActive && (
        <div
          className="fixed inset-0 bg-white pointer-events-none transition-opacity duration-200"
          style={{ opacity: 0.92 }}
        />
      )}

      {/* Subtle mechanical shutter blink (when flash is OFF) */}
      {shutterBlinkActive && !flashBurstActive && (
        <div
          className="fixed inset-0 bg-black pointer-events-none"
          style={{ opacity: 0.48 }}
        />
      )}

      {/* Top Viewfinder Status Bar */}
      <div className="pointer-events-auto absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-slate-950/82 backdrop-blur-md px-3 py-1.5 text-white shadow-xl">
          <Camera className="w-4 h-4 text-amber-300 shrink-0" />
          <div className="leading-tight">
            <div className="text-xs font-black tracking-wide">{camera.shortName}</div>
            <div className="text-[10px] text-slate-400 font-mono">
              {shutterVal} · {apertureVal} · ISO {isoVal} · {isNight ? 'NOC' : 'DZIEŃ'}
            </div>
          </div>
          <span className="hidden sm:inline-flex ml-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-mono text-slate-200">
            Ujęć: {spottedPhotosCount}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleFlash}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black shadow-xl backdrop-blur-md cursor-pointer transition active:scale-95 ${
              flashEnabled
                ? 'border-amber-300 bg-amber-400 text-slate-950 hover:bg-amber-300'
                : 'border-white/20 bg-slate-950/82 text-slate-200 hover:bg-slate-900'
            }`}
            title="Przełącz lampę błyskową (klawisz F)"
          >
            {flashEnabled ? (
              <Zap className="w-3.5 h-3.5 fill-current" />
            ) : (
              <ZapOff className="w-3.5 h-3.5" />
            )}
            <span>Flash: {flashEnabled ? 'WŁ' : 'WYŁ'}</span>
            {flashEnabled && isNight && (
              <span className="hidden sm:inline text-[9px] font-black uppercase bg-slate-950/20 px-1 py-0.5 rounded">
                +25% noc
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-slate-950/82 hover:bg-rose-600 text-white px-3 py-1.5 text-xs font-bold shadow-xl backdrop-blur-md cursor-pointer transition"
            title="Zamknij aparat (ESC)"
          >
            <X className="w-3.5 h-3.5" />
            <span>Schowaj</span>
          </button>
        </div>
      </div>

      {/* Last Captured Photo Polaroid Preview */}
      {lastShot && (
        <div className="pointer-events-auto absolute bottom-28 right-3 w-56 rounded-xl border border-white/20 bg-slate-950/92 p-2 shadow-2xl backdrop-blur-md animate-fadeIn">
          <div className="relative rounded-lg overflow-hidden border border-white/10">
            <img
              src={lastShot.dataUrl}
              alt={lastShot.carLabel}
              className="w-full h-28 object-cover"
            />
            <div className="absolute top-1 left-1 flex items-center gap-1">
              {lastShot.isSupercar && (
                <span className="rounded bg-amber-400 px-1 py-0.5 text-[8.5px] font-black text-slate-950">
                  SUPERCAR
                </span>
              )}
              {!lastShot.isSupercar && lastShot.isSportsCar && (
                <span className="rounded bg-emerald-500 px-1 py-0.5 text-[8.5px] font-black text-slate-950">
                  SPORT
                </span>
              )}
              {lastShot.usedFlash && (
                <span className="rounded bg-white px-1 py-0.5 text-[8.5px] font-black text-slate-950">
                  ⚡ FLASH
                </span>
              )}
            </div>
          </div>
          <div className="mt-1.5 px-0.5 space-y-0.5">
            <div className="flex items-center justify-between gap-1 text-[10.5px]">
              <span className="font-bold text-white truncate">{lastShot.carLabel}</span>
              <span className="text-amber-300 font-bold shrink-0">
                {'★'.repeat(lastShot.rating)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-slate-400">Zapisano w Galerii</span>
              {lastShot.rewardPln > 0 && (
                <span className="font-mono font-black text-emerald-400">
                  +{lastShot.rewardPln} zł
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Camera Controls & Nearby Car Selector */}
      <div className="pointer-events-auto absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(96vw,720px)] rounded-2xl border border-white/15 bg-slate-950/88 backdrop-blur-xl p-2.5 shadow-2xl flex flex-col gap-2">
        {/* Nearby cars strip */}
        {candidates.length > 0 ? (
          <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] pb-0.5">
            {candidates.slice(0, 7).map((c) => {
              const active = selectedTarget?.key === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => onSelectKey(c.key)}
                  className={`shrink-0 px-2.5 py-1 rounded-lg border text-[10.5px] font-bold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap ${
                    active
                      ? c.isSupercar
                        ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                        : c.isSportsCar
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : 'border-white/60 bg-white/15 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full border border-white/30 shrink-0"
                    style={{ backgroundColor: c.paintHex }}
                  />
                  <span className="max-w-[140px] truncate">{c.label}</span>
                  {c.isSupercar && (
                    <span className="text-[9px] font-black text-amber-300">VIP</span>
                  )}
                  {!c.isSupercar && c.isSportsCar && (
                    <span className="text-[9px] font-black text-emerald-300">SPORT</span>
                  )}
                  {c.isMoving && <span className="text-[9px] text-sky-300">RUCH</span>}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="text-center text-[11px] text-slate-300 py-0.5">
            Podejdź bliżej samochodu (najlepiej sportowego lub pod Kasyno Royal / Zlot) — możesz też pstryknąć zwykły kadr ulicy.
          </div>
        )}

        {/* Shutter Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 text-[11px] leading-tight">
            {selectedTarget ? (
              <>
                <div className="font-bold text-white truncate">
                  Cel: {selectedTarget.label}
                  {selectedTarget.isMoving ? ' (w ruchu)' : ' (zaparkowany)'}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {isLockedSport
                    ? selectedTarget.alreadyPaidToday
                      ? 'Już opłacone dzisiaj — zapiszesz pamiątkowe ujęcie'
                      : `Kadr sportowy!${flashEnabled && isNight ? ' Flash nocny: premia +25%' : isNight && !flashEnabled ? ' Włącz Flash (F) dla lepszej jakości!' : ' Gotowy do strzału'}`
                    : 'Auto zwykłe — zapis w Galerii (najwyższe premie za sportowe i supercary)'}
                </div>
              </>
            ) : (
              <>
                <div className="font-bold text-slate-200">Brak auta w zasięgu {camera.photoZoomRangePx ?? 380} px</div>
                <div className="text-[10px] text-slate-400">
                  Spacja / Enter — zrób zdjęcie · F — przełącz Flash
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => onShoot(selectedTarget)}
            className={`shrink-0 inline-flex items-center gap-2 rounded-full border-2 px-5 py-2.5 text-xs font-black shadow-lg cursor-pointer transition active:scale-95 ${
              isLockedSport
                ? 'border-amber-300 bg-white text-slate-950 hover:bg-amber-100'
                : 'border-white/70 bg-slate-100 text-slate-950 hover:bg-white'
            }`}
          >
            <span className="w-3.5 h-3.5 rounded-full bg-rose-600 ring-2 ring-rose-300/60" />
            <span>Zrób zdjęcie{flashEnabled ? ' ⚡' : ''}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
