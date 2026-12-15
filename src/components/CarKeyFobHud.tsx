import React, { useEffect, useRef, useState } from 'react';
import { Lock, RotateCcw, Sparkles, Unlock } from 'lucide-react';
import type { OwnedCar } from '../game/cars';
import type { CarKeyHudSettings, CarKeyProfile } from '../game/carKeys';
import {
  getCarKeyDisplayGraphicUrl,
  getCarKeyProvenanceBadgeText,
} from '../game/carKeys';
import {
  playCarAlarmSirenAudio,
  playCarHornAudio,
  playKeyFobChirpAudio,
  playTrunkLatchAudio,
} from './DrivingCockpitAndTouchHUD';

export interface CarKeyFobHudProps {
  car: OwnedCar;
  settings: CarKeyHudSettings;
  onUpdateSettings: (newSettings: CarKeyHudSettings) => void;
  onUpdateCarKey: (updatedKey: CarKeyProfile) => void;
  onOpenTrunkModal: () => void;
  onDenyLockBoarding?: (reason: string) => void;
  onKeyActionVisual?: (
    action: 'lock' | 'unlock' | 'trunk' | 'hazard_on' | 'hazard_off',
    carId: string,
    isManual: boolean
  ) => void;
  externalTransition?: 'idle' | 'locking' | 'unlocking';
  isDriving: boolean;
  nearCar: boolean;
  canReturnStolenKey?: boolean;
  onReturnStolenKey?: () => void;
}

export const CarKeyFobHud: React.FC<CarKeyFobHudProps> = ({
  car,
  settings,
  onUpdateSettings,
  onUpdateCarKey,
  onOpenTrunkModal,
  onKeyActionVisual,
  externalTransition = 'idle',
  isDriving,
  nearCar,
  canReturnStolenKey = false,
  onReturnStolenKey,
}) => {
  const profile = car.keyProfile;
  const [expanded, setExpanded] = useState<boolean>(false);
  const [localTransition, setLocalTransition] = useState<'idle' | 'locking' | 'unlocking'>('idle');
  const [toastText, setToastText] = useState<string | null>(null);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number; startPosX: number; startPosY: number }>({
    x: 0,
    y: 0,
    startPosX: 0,
    startPosY: 0,
  });
  const hasMovedRef = useRef<boolean>(false);
  const transitionTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onResize = () => {
      setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  if (!profile) return null;

  const activeTransition = localTransition !== 'idle' ? localTransition : externalTransition;

  const showToast = (txt: string) => {
    setToastText(txt);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastText((cur) => (cur === txt ? null : cur));
    }, 2400);
  };

  const clampPosition = (rawX: number, rawY: number) => {
    const maxW = Math.max(200, viewportSize.w - 86);
    const maxH = Math.max(140, viewportSize.h - 90);
    return {
      x: Math.max(8, Math.min(maxW, Math.round(rawX))),
      y: Math.max(54, Math.min(maxH, Math.round(rawY))),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    hasMovedRef.current = false;
    const defaultX = Math.max(12, viewportSize.w - 110);
    const defaultY = 124;
    const currentPosX = settings.posX ?? defaultX;
    const currentPosY = settings.posY ?? defaultY;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startPosX: currentPosX,
      startPosY: currentPosY,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture unavailable
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.hypot(dx, dy) > 6) {
      hasMovedRef.current = true;
    }
    const clamped = clampPosition(dragStartRef.current.startPosX + dx, dragStartRef.current.startPosY + dy);
    onUpdateSettings({
      ...settings,
      posX: clamped.x,
      posY: clamped.y,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  const canOperateLocksNow = profile.hasRemoteFob || nearCar || isDriving;

  const executeLockToggle = (lock: boolean) => {
    if (!canOperateLocksNow) {
      showToast('⚠️ Brak pilota zdalnego — podejdź do pojazdu, aby użyć zamka');
      return;
    }
    if (lock === profile.isLocked && activeTransition === 'idle') return;

    if (profile.hasRemoteFob && settings.lockSoundEnabled) {
      playKeyFobChirpAudio(lock);
    }

    onKeyActionVisual?.(lock ? 'lock' : 'unlock', car.id, true);

    if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
    setLocalTransition(lock ? 'locking' : 'unlocking');
    transitionTimerRef.current = window.setTimeout(() => {
      setLocalTransition('idle');
      const updated: CarKeyProfile = {
        ...profile,
        isLocked: lock,
        hazardLightsOn: false,
      };
      onUpdateCarKey(updated);
      showToast(
        lock
          ? profile.hasRemoteFob
            ? '🔒 Zamknięto pojazd (2x kierunkowskazy)'
            : '🔒 Zamknięto drzwi kluczykiem'
          : profile.hasRemoteFob
            ? '🔓 Odblokowano i otwarto pojazd'
            : '🔓 Otwarto drzwi kluczykiem'
      );
    }, 340);
  };

  const executeTrunkToggle = () => {
    if (!profile.hasTrunkRelease) return;
    if (!profile.hasRemoteFob && !nearCar && !isDriving) {
      showToast('⚠️ Podejdź do auta, aby otworzyć bagażnik');
      return;
    }
    if (settings.lockSoundEnabled) {
      playKeyFobChirpAudio(false);
      playTrunkLatchAudio();
    }
    const nextOpen = !profile.trunkOpen;
    onKeyActionVisual?.('trunk', car.id, true);
    const updated: CarKeyProfile = {
      ...profile,
      trunkOpen: nextOpen,
    };
    onUpdateCarKey(updated);
    showToast(nextOpen ? '🧳 Bagażnik otwarty' : '🧳 Bagażnik zamknięty');
    if (nextOpen && nearCar && !isDriving) {
      onOpenTrunkModal();
    }
  };

  const executeHazardToggle = () => {
    if (!profile.hasHazardLocate) return;
    const nextHazard = !profile.hazardLightsOn;
    if (nextHazard && settings.lockSoundEnabled) {
      playCarHornAudio();
    }
    onKeyActionVisual?.(nextHazard ? 'hazard_on' : 'hazard_off', car.id, true);
    const updated: CarKeyProfile = {
      ...profile,
      hazardLightsOn: nextHazard,
    };
    onUpdateCarKey(updated);
    showToast(
      nextHazard
        ? '🚨 Włączono światła awaryjne w scenerii'
        : '🛑 Wyłączono światła awaryjne'
    );
  };

  const scale = Math.max(0.5, Math.min(2, settings.sizePct / 100));
  const badgeText = getCarKeyProvenanceBadgeText(profile);
  const isStolenOrIllegal = !profile.hasLegalKey;
  const isCustomPositioned = settings.posX !== null && settings.posY !== null;
  const clampedCustom = isCustomPositioned
    ? clampPosition(settings.posX!, settings.posY!)
    : null;

  const stylePosition: React.CSSProperties = clampedCustom
    ? { left: `${clampedCustom.x}px`, top: `${clampedCustom.y}px`, position: 'fixed' }
    : isDriving
      ? { left: '8px', top: '94px', position: 'fixed' }
      : { right: '12px', top: '124px', position: 'fixed' };

  const keyGraphicUrl = getCarKeyDisplayGraphicUrl(profile);

  const statusText =
    activeTransition === 'locking'
      ? 'BLOKOWANIE...'
      : activeTransition === 'unlocking'
        ? 'ODBLOKOWYWANIE...'
        : profile.isLocked
          ? 'ZAMKNIĘTE'
          : 'OTWARTE';

  const statusTextColorClass =
    activeTransition === 'locking' || activeTransition === 'unlocking'
      ? 'text-amber-300 animate-pulse'
      : profile.isLocked
        ? 'text-rose-400'
        : 'text-emerald-400';

  const transformOrigin = isCustomPositioned || isDriving ? 'top left' : 'top right';

  return (
    <div
      style={stylePosition}
      className={`pointer-events-auto z-40 select-none touch-none flex flex-col ${
        isCustomPositioned || isDriving ? 'items-start' : 'items-end'
      }`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Feedback toast */}
      {toastText && (
        <div className="mb-1.5 rounded-xl border border-sky-400/80 bg-slate-950/95 px-2.5 py-1 text-[10px] font-bold text-sky-100 shadow-xl backdrop-blur-md pointer-events-none whitespace-nowrap">
          {toastText}
        </div>
      )}

      {!expanded ? (
        /* Collapsed view: PURE transparent key PNG + clean status text directly underneath (NO box/frame/background!) */
        <div
          onClick={() => {
            if (!hasMovedRef.current) setExpanded(true);
          }}
          className={`group flex flex-col items-center cursor-grab active:cursor-grabbing transition-transform duration-150 ${
            isDragging ? 'scale-105 opacity-90' : 'hover:scale-105 active:scale-95'
          }`}
          style={{ transform: `scale(${scale})`, transformOrigin }}
          title={`${car.config.brand} ${car.config.modelName} — Kliknij, aby otworzyć panel kluczyka lub przeciągnij`}
        >
          <img
            src={keyGraphicUrl}
            alt={`Kluczyk ${profile.brandLabel}`}
            draggable={false}
            className={`${isDriving ? 'w-8 h-8 sm:w-9 sm:h-9 opacity-85' : 'w-14 h-14 sm:w-16 sm:h-16'} object-contain pointer-events-none select-none`}
            style={{
              background: 'transparent',
              filter: 'drop-shadow(0 5px 10px rgba(0, 0, 0, 0.72))',
            }}
            referrerPolicy="no-referrer"
          />
          {!isDriving && (
            <span
              className={`mt-0.5 text-[10px] font-black uppercase tracking-wider font-mono whitespace-nowrap pointer-events-none ${statusTextColorClass}`}
              style={{
                textShadow: '0 1px 4px rgba(0,0,0,0.96), 0 0 2px rgba(0,0,0,0.96)',
              }}
            >
              {statusText}
            </span>
          )}
          {profile.hasKeyless && !isDriving && (
            <span
              className="text-[8px] font-extrabold uppercase tracking-widest text-sky-300/95 pointer-events-none"
              style={{
                textShadow: '0 1px 3px rgba(0,0,0,0.95)',
              }}
            >
              KEYLESS
            </span>
          )}
        </div>
      ) : (
        /* Expanded Control Panel */
        <div
          className="w-[214px] sm:w-[234px] rounded-2xl border border-slate-600/85 bg-slate-950/92 p-3 shadow-2xl backdrop-blur-xl text-slate-100"
          style={{ transform: `scale(${scale})`, transformOrigin }}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-1.5 pb-2 mb-2 border-b border-slate-800/90 cursor-grab active:cursor-grabbing">
            <div className="min-w-0">
              <div className="text-xs font-black tracking-wide text-white truncate">
                {car.config.brand} {car.config.modelName}
              </div>
              <div className="font-mono text-[9px] text-slate-400 truncate">
                {profile.label}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
              aria-label="Zwiń panel kluczyka"
            >
              ✕
            </button>
          </div>

          {/* Transparent Key Preview (no inner card/box behind the PNG!) */}
          <div className="flex flex-col items-center justify-center py-1.5 mb-1.5 relative">
            <img
              src={keyGraphicUrl}
              alt={`Kluczyk ${profile.brandLabel}`}
              draggable={false}
              className="max-h-20 w-auto object-contain select-none"
              style={{
                background: 'transparent',
                filter: 'drop-shadow(0 8px 14px rgba(0, 0, 0, 0.85))',
              }}
              referrerPolicy="no-referrer"
            />
            {profile.hasKeyless && (
              <span className="mt-1 inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-emerald-300 font-mono">
                <Sparkles className="w-3 h-3" />
                Keyless Go{' '}
                {settings.keylessAutoUnlock || settings.keylessAutoLock ? 'aktywny' : 'wył.'}
              </span>
            )}
          </div>

          {/* Lock Status directly under the key */}
          <div className="mb-2 text-center">
            <div className={`text-xs font-black font-mono tracking-wider ${statusTextColorClass}`}>
              {statusText}
            </div>
          </div>

          {/* Provenance Badge */}
          {badgeText && (
            <div
              className={`mb-2 px-2 py-1 rounded-lg text-[9px] font-black font-mono text-center border ${
                isStolenOrIllegal
                  ? 'bg-rose-950/85 border-rose-500/70 text-rose-200'
                  : 'bg-amber-950/75 border-amber-500/60 text-amber-200'
              }`}
            >
              {badgeText}
            </div>
          )}

          {/* Action Buttons (only render features supported by this vehicle) */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={!canOperateLocksNow}
              onClick={() => executeLockToggle(false)}
              className={`min-h-[38px] rounded-xl border px-2 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                !canOperateLocksNow
                  ? 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                  : !profile.isLocked
                    ? 'border-emerald-400/80 bg-emerald-950/85 text-emerald-200 shadow-lg cursor-pointer'
                    : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100 cursor-pointer'
              }`}
            >
              <Unlock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Otwórz</span>
            </button>

            <button
              type="button"
              disabled={!canOperateLocksNow}
              onClick={() => executeLockToggle(true)}
              className={`min-h-[38px] rounded-xl border px-2 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                !canOperateLocksNow
                  ? 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                  : profile.isLocked
                    ? 'border-rose-400/80 bg-rose-950/85 text-rose-200 shadow-lg cursor-pointer'
                    : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100 cursor-pointer'
              }`}
            >
              <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>Zamknij</span>
            </button>

            {profile.hasTrunkRelease && (
              <button
                type="button"
                onClick={executeTrunkToggle}
                className={`min-h-[36px] rounded-xl border px-2 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  profile.trunkOpen
                    ? 'border-amber-400 bg-amber-950/90 text-amber-200'
                    : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
                }`}
              >
                <span>🧳</span>
                <span>{profile.trunkOpen ? 'Zamknij bag.' : 'Bagażnik'}</span>
              </button>
            )}

            {profile.hasHazardLocate && (
              <button
                type="button"
                onClick={executeHazardToggle}
                className={`min-h-[36px] rounded-xl border px-2 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  !profile.hasTrunkRelease ? 'col-span-2' : ''
                } ${
                  profile.hazardLightsOn
                    ? 'border-amber-400 bg-amber-950/90 text-amber-200 animate-pulse'
                    : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
                }`}
              >
                <span>🚨</span>
                <span>{profile.hazardLightsOn ? 'Wył. awaryjne' : 'Awaryjne'}</span>
              </button>
            )}

            {car.hasAlarm && (
              <button
                type="button"
                onClick={() => {
                  playCarAlarmSirenAudio(4);
                  onKeyActionVisual?.('hazard_on', car.id, true);
                  showToast('📢 Syrena alarmu samochodowego!');
                }}
                className="col-span-2 min-h-[34px] rounded-xl border border-rose-500/50 bg-rose-950/70 hover:bg-rose-900/80 px-2 py-1 text-[11px] font-bold text-rose-200 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <span>📢</span>
                <span>{profile.isLocked ? 'Alarm uzbrojony (Test)' : 'Test syreny alarmu'}</span>
              </button>
            )}

            {canReturnStolenKey && onReturnStolenKey && (
              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  onReturnStolenKey();
                }}
                className="col-span-2 min-h-[38px] rounded-xl border border-emerald-400/70 bg-emerald-950/85 hover:bg-emerald-900 px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-100 flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md"
              >
                <span>🔑</span>
                <span>Zwróć kluczyk i anuluj kradzież</span>
              </button>
            )}
          </div>

          {!profile.hasRemoteFob && (
            <p className="mt-2 text-[9px] text-slate-400 text-center leading-snug">
              {profile.keyType === 'mechanical_key'
                ? 'Brak pilota zdalnego — otwieraj i zamykaj zamek stojąc przy pojeździe.'
                : 'Brak sparowanego pilota — blokowanie działa tylko przy pojeździe.'}
            </p>
          )}

          {isCustomPositioned && (
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  posX: null,
                  posY: null,
                })
              }
              className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-900/80 hover:bg-slate-800 py-1 text-[10px] font-semibold text-slate-300 inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Przywróć domyślną pozycję</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
