import React, { useState, useRef, useEffect } from 'react';
import { Lock, Unlock, KeyRound, ShieldAlert, Sparkles } from 'lucide-react';
import type { OwnedCar } from '../game/cars';
import type { CarKeyHudSettings, CarKeyProfile } from '../game/carKeys';
import { getCarKeyProvenanceBadgeText } from '../game/carKeys';
import { playCarHornAudio, playKeyFobChirpAudio } from './DrivingCockpitAndTouchHUD';

export interface CarKeyFobHudProps {
  car: OwnedCar;
  settings: CarKeyHudSettings;
  onUpdateSettings: (newSettings: CarKeyHudSettings) => void;
  onUpdateCarKey: (updatedKey: CarKeyProfile) => void;
  onOpenTrunkModal: () => void;
  onDenyLockBoarding: (reason: string) => void;
  isDriving: boolean;
  nearCar: boolean;
}

export const CarKeyFobHud: React.FC<CarKeyFobHudProps> = ({
  car,
  settings,
  onUpdateSettings,
  onUpdateCarKey,
  onOpenTrunkModal,
  onDenyLockBoarding,
  isDriving,
  nearCar,
}) => {
  const profile = car.keyProfile;
  const [expanded, setExpanded] = useState<boolean>(false);
  const [transitionState, setTransitionState] = useState<'idle' | 'locking' | 'unlocking'>('idle');
  const [toastText, setToastText] = useState<string | null>(null);

  // Dragging state
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number; startPosX: number; startPosY: number }>({
    x: 0,
    y: 0,
    startPosX: 0,
    startPosY: 0,
  });
  const hasMovedRef = useRef<boolean>(false);

  if (!profile) return null;

  const showToast = (txt: string) => {
    setToastText(txt);
    window.setTimeout(() => {
      setToastText((cur) => (cur === txt ? null : cur));
    }, 2400);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    // Only drag from key graphic or header, not buttons
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    hasMovedRef.current = false;
    const clientX = e.clientX;
    const clientY = e.clientY;
    const currentPosX = settings.posX ?? (window.innerWidth - 180);
    const currentPosY = settings.posY ?? 110;
    dragStartRef.current = { x: clientX, y: clientY, startPosX: currentPosX, startPosY: currentPosY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.hypot(dx, dy) > 6) {
      hasMovedRef.current = true;
    }
    const nextX = Math.max(10, Math.min(window.innerWidth - 100, dragStartRef.current.startPosX + dx));
    const nextY = Math.max(70, Math.min(window.innerHeight - 100, dragStartRef.current.startPosY + dy));
    onUpdateSettings({
      ...settings,
      posX: nextX,
      posY: nextY,
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setIsDragging(false);
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  const executeLockToggle = (lock: boolean) => {
    if (lock === profile.isLocked) return;
    if (settings.lockSoundEnabled) {
      playKeyFobChirpAudio(lock);
    }
    setTransitionState(lock ? 'locking' : 'unlocking');
    window.setTimeout(() => {
      setTransitionState('idle');
      const updated: CarKeyProfile = {
        ...profile,
        isLocked: lock,
        hazardLightsOn: false,
      };
      onUpdateCarKey(updated);
      showToast(lock ? '🔒 Zamknięto pojazd (mignięcie 2x)' : '🔓 Odtajniono i otwarto pojazd');
    }, 360);
  };

  const executeTrunkToggle = () => {
    if (!profile.hasTrunkRelease) {
      showToast('⚠️ Ten model nie posiada zdalnego otwierania klapy bagażnika');
      return;
    }
    if (settings.lockSoundEnabled) {
      playKeyFobChirpAudio(false);
    }
    const nextOpen = !profile.trunkOpen;
    const updated: CarKeyProfile = {
      ...profile,
      trunkOpen: nextOpen,
    };
    onUpdateCarKey(updated);
    showToast(nextOpen ? '🧳 Otwarto bagażnik zdalnie' : '🧳 Zamknięto bagażnik');
    if (nextOpen && nearCar) {
      onOpenTrunkModal();
    }
  };

  const executeHazardToggle = () => {
    if (!profile.hasHazardLocate) return;
    playCarHornAudio();
    const nextHazard = !profile.hazardLightsOn;
    const updated: CarKeyProfile = {
      ...profile,
      hazardLightsOn: nextHazard,
    };
    onUpdateCarKey(updated);
    showToast(nextHazard ? '🚨 Włączono światła awaryjne (lokalizacja)' : '🛑 Wyłączono światła awaryjne');
  };

  const scale = settings.sizePct / 100;
  const badgeText = getCarKeyProvenanceBadgeText(profile);
  const isStolenOrIllegal = !profile.hasLegalKey;

  const stylePosition: React.CSSProperties =
    settings.posX !== null && settings.posY !== null
      ? { left: `${settings.posX}px`, top: `${settings.posY}px`, position: 'fixed' }
      : { right: '12px', top: '110px', position: 'fixed' };

  return (
    <div
      style={stylePosition}
      className="pointer-events-auto z-40 select-none flex flex-col items-end"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      {/* Toast popup */}
      {toastText && (
        <div className="mb-1.5 rounded-xl border border-sky-400/80 bg-slate-950/95 px-3 py-1 text-[11px] font-bold text-sky-200 shadow-2xl backdrop-blur-md animate-fade-in pointer-events-none whitespace-nowrap">
          {toastText}
        </div>
      )}

      {!expanded ? (
        <div
          onClick={() => {
            if (!hasMovedRef.current) setExpanded(true);
          }}
          className="group relative cursor-pointer flex flex-col items-center p-1.5 rounded-2xl bg-slate-950/85 hover:bg-slate-900/95 border border-slate-700/80 shadow-2xl backdrop-blur-md transition-all active:scale-95"
          style={{ transform: `scale(${scale})`, transformOrigin: 'top right' }}
          title="Kliknij, aby otworzyć pilot kluczyka"
        >
          {profile.spriteUrl ? (
            <img
              src={profile.spriteUrl}
              alt={profile.brandLabel}
              className="w-14 h-14 object-contain filter drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)]"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-600 flex items-center justify-center text-amber-400 font-bold">
              🔑
            </div>
          )}
          {/* Status Dot */}
          <div className="absolute -top-1 -right-1 flex items-center justify-center w-5 h-5 rounded-full bg-slate-900 border border-slate-600 shadow">
            <span className="text-[10px]">{profile.isLocked ? '🔒' : '🔓'}</span>
          </div>

          <div
            className={`mt-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider font-mono shadow ${
              transitionState === 'locking' || transitionState === 'unlocking'
                ? 'bg-amber-500 text-slate-950 animate-pulse'
                : profile.isLocked
                  ? 'bg-rose-600 text-white'
                  : 'bg-emerald-600 text-white'
            }`}
          >
            {transitionState === 'locking'
              ? 'BLOKOWANIE...'
              : transitionState === 'unlocking'
                ? 'ODBLOKOWYWANIE...'
                : profile.isLocked
                  ? 'ZAMKNIĘTE'
                  : 'OTWARTE'}
          </div>
        </div>
      ) : (
        <div
          className="w-[210px] sm:w-[230px] rounded-[26px] border-2 border-slate-600/90 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 p-3 shadow-2xl backdrop-blur-xl text-slate-100"
          style={{ transform: `scale(${scale})`, transformOrigin: 'top right' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-1 pb-2 mb-2 border-b border-slate-800">
            <div className="flex items-center gap-1.5 min-w-0">
              <KeyRound className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="min-w-0">
                <div className="font-display text-xs font-black tracking-wide text-white truncate">
                  {car.config.brand} {car.config.modelName}
                </div>
                <div className="font-mono text-[9px] text-slate-400 truncate">
                  {profile.label}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* Key Graphic Preview */}
          <div className="flex items-center justify-center py-2 relative bg-slate-900/60 rounded-2xl border border-slate-800 mb-2">
            {profile.spriteUrl ? (
              <img
                src={profile.spriteUrl}
                alt={profile.brandLabel}
                className="max-h-20 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.8)] transition-transform hover:scale-105"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-slate-800 border border-slate-600 flex items-center justify-center text-2xl">
                🔑
              </div>
            )}
            {profile.hasKeyless && (
              <span className="absolute top-1.5 right-2 px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-[9px] font-black text-emerald-300 font-mono flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> KEYLESS
              </span>
            )}
          </div>

          {/* Stolen / Legal Badge */}
          {badgeText && (
            <div
              className={`mb-2 px-2 py-1 rounded-xl text-[10px] font-black font-mono text-center border ${
                isStolenOrIllegal
                  ? 'bg-rose-950/90 border-rose-500/70 text-rose-200 animate-pulse'
                  : 'bg-amber-950/80 border-amber-500/60 text-amber-200'
              }`}
            >
              {badgeText}
            </div>
          )}

          {/* Status Label */}
          <div
            className={`mb-2 py-1 rounded-xl text-center text-xs font-black font-mono tracking-wider shadow ${
              transitionState === 'locking' || transitionState === 'unlocking'
                ? 'bg-amber-500 text-slate-950 animate-pulse'
                : profile.isLocked
                  ? 'bg-rose-600/90 text-white'
                  : 'bg-emerald-600/90 text-white'
            }`}
          >
            {transitionState === 'locking'
              ? 'BLOKOWANIE... (2x MIG)'
              : transitionState === 'unlocking'
                ? 'ODBLOKOWYWANIE... (1x MIG)'
                : profile.isLocked
                  ? 'ZAMKNIĘTE (BLOKADA DRZWI)'
                  : 'OTWARTE (WSIADANIE DOZWOLONE)'}
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={!profile.hasCentralLock || (!profile.hasLegalKey && profile.provenance === 'stolen_hotwired')}
              onClick={() => executeLockToggle(false)}
              className={`min-h-[38px] rounded-xl border px-2 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                !profile.isLocked
                  ? 'border-sky-400 bg-sky-950 text-sky-200 shadow-lg'
                  : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
              }`}
            >
              <Unlock className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>Otwórz</span>
            </button>

            <button
              type="button"
              disabled={!profile.hasCentralLock}
              onClick={() => executeLockToggle(true)}
              className={`min-h-[38px] rounded-xl border px-2 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                profile.isLocked
                  ? 'border-emerald-400 bg-emerald-950 text-emerald-200 shadow-lg'
                  : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
              }`}
            >
              <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Zamknij</span>
            </button>

            <button
              type="button"
              disabled={!profile.hasTrunkRelease}
              onClick={executeTrunkToggle}
              className={`min-h-[36px] rounded-xl border px-2 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                profile.hasTrunkRelease
                  ? 'border-amber-500/70 bg-amber-950/80 hover:bg-amber-900 text-amber-200 cursor-pointer'
                  : 'border-slate-800 bg-slate-900/50 text-slate-600 cursor-not-allowed'
              }`}
            >
              <span>🧳</span>
              <span>{profile.trunkOpen ? 'Zamknij bag.' : 'Bagażnik'}</span>
            </button>

            <button
              type="button"
              disabled={!profile.hasHazardLocate}
              onClick={executeHazardToggle}
              className={`min-h-[36px] rounded-xl border px-2 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                profile.hazardLightsOn
                  ? 'border-rose-500 bg-rose-950 text-rose-200 animate-pulse cursor-pointer'
                  : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer'
              }`}
            >
              <span>🚨</span>
              <span>{profile.hazardLightsOn ? 'Wył. awaryjne' : 'Awaryjne'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
