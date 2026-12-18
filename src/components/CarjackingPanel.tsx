import React, { useEffect, useRef, useState } from 'react';
import {
  RobberyTensionBar,
  type ExecutingTensionState,
  type TensionParticleBurstKind,
} from './RobberyTensionBar';
import {
  AlertTriangle,
  Banknote,
  Car,
  DoorOpen,
  Eye,
  Flame,
  Hand,
  KeyRound,
  Megaphone,
  PhoneCall,
  ShieldAlert,
  Skull,
  Swords,
  UserMinus,
  X,
} from 'lucide-react';
import {
  ActiveCarjackingScene,
  CarjackingAction,
  DriverMoodExpression,
} from '../game/carjackingSystem';
import { formatPLN } from '../game/catalog';
import { RestraintMode } from '../game/types';

interface CarjackingPanelProps {
  scene: ActiveCarjackingScene;
  hasBalaclava: boolean;
  onAction: (action: CarjackingAction) => void;
  onRestrainAndPlace: (restraint: RestraintMode, placement: 'backseat' | 'trunk') => void;
  onEnterHijackedCar: () => void;
  onClose: () => void;
}

const DriverMimicAvatar: React.FC<{
  expression: DriverMoodExpression;
  gender?: 'male' | 'female';
  skinHex: string;
  hairHex: string;
  shirtHex: string;
}> = ({ expression, gender = 'male', skinHex, hairHex, shirtHex }) => {
  const isTerrified = expression === 'terrified' || expression === 'shocked' || expression === 'fleeing';
  const isAngry = expression === 'angry' || expression === 'defiant';
  const isNegotiating = expression === 'negotiating';

  return (
    <div className="relative w-11 h-11 rounded-xl bg-slate-900/90 border border-slate-700/80 flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
      <svg viewBox="0 0 48 48" className="w-10 h-10">
        {gender === 'female' && (
          <path d="M11 20 C10 10, 38 10, 37 20 L38 35 C34 32, 14 32, 10 35 Z" fill={hairHex} />
        )}
        {/* Shoulders */}
        <path d="M8 48 C10 36, 38 36, 40 48 Z" fill={shirtHex} />
        {/* Neck */}
        <rect x="20" y="31" width="8" height="7" rx="3" fill={skinHex} />
        {/* Head */}
        <ellipse cx="24" cy="22" rx="11.5" ry="12.5" fill={skinHex} />
        {/* Hair */}
        <path
          d="M12.5 19 C12.5 10, 35.5 10, 35.5 19 C33 14.5, 15 14.5, 12.5 19 Z"
          fill={hairHex}
        />
        {/* Eyebrows (Mimics) */}
        {isAngry ? (
          <>
            <line x1="16" y1="17" x2="22" y2="19.5" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
            <line x1="32" y1="17" x2="26" y2="19.5" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : isTerrified ? (
          <>
            <path d="M16 18 Q19 15 22 17" stroke="#1e293b" strokeWidth="1.7" fill="none" strokeLinecap="round" />
            <path d="M26 17 Q29 15 32 18" stroke="#1e293b" strokeWidth="1.7" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <line x1="16.5" y1="17.5" x2="21.5" y2="17.5" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" />
            <line x1="26.5" y1="17.5" x2="31.5" y2="17.5" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}

        {/* Eyes */}
        {isTerrified ? (
          <>
            <circle cx="19" cy="21.5" r="2.3" fill="#ffffff" />
            <circle cx="19" cy="21.5" r="1.0" fill="#0f172a" />
            <circle cx="29" cy="21.5" r="2.3" fill="#ffffff" />
            <circle cx="29" cy="21.5" r="1.0" fill="#0f172a" />
            {/* Sweat drop */}
            <path d="M34 17 Q36 20 34 22 Q32 20 34 17 Z" fill="#38bdf8" />
          </>
        ) : (
          <>
            <circle cx="19" cy="21.5" r="1.6" fill="#0f172a" />
            <circle cx="29" cy="21.5" r="1.6" fill="#0f172a" />
          </>
        )}

        {/* Mouth (Mimics) */}
        {isTerrified ? (
          <ellipse cx="24" cy="28.2" rx="3.2" ry="2.6" fill="#7f1d1d" />
        ) : isAngry ? (
          <path d="M19 29 Q24 25.5 29 29" stroke="#7f1d1d" strokeWidth="2.1" fill="none" strokeLinecap="round" />
        ) : isNegotiating ? (
          <path d="M20 27.8 Q24 29.2 28 27.6" stroke="#7c2d12" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        ) : (
          <line x1="20" y1="28" x2="28" y2="28" stroke="#7c2d12" strokeWidth="1.8" strokeLinecap="round" />
        )}
      </svg>
      <span
        className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border border-slate-950 ${
          isAngry
            ? 'bg-rose-500'
            : isTerrified
              ? 'bg-amber-400 animate-pulse'
              : isNegotiating
                ? 'bg-sky-400'
                : 'bg-slate-400'
        }`}
      />
    </div>
  );
};

export const CarjackingPanel: React.FC<CarjackingPanelProps> = ({
  scene,
  hasBalaclava,
  onAction,
  onRestrainAndPlace,
  onEnterHijackedCar,
  onClose,
}) => {
  const [chosenRestraint, setChosenRestraint] = useState<RestraintMode>('hands_and_legs');
  const [executing, setExecuting] = useState<ExecutingTensionState | null>(null);
  const [burstSignal, setBurstSignal] = useState<{ id: number; kind: TensionParticleBurstKind } | null>(null);
  const execTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (execTimerRef.current !== null) window.clearInterval(execTimerRef.current);
    };
  }, []);

  const triggerBurst = (kind: TensionParticleBurstKind) => {
    setBurstSignal({ id: Date.now() + Math.random(), kind });
  };

  const runWithTension = (
    label: string,
    kind: TensionParticleBurstKind,
    fn: () => void
  ) => {
    if (execTimerRef.current !== null) window.clearInterval(execTimerRef.current);
    const startMs = performance.now();
    const durationMs = 560;
    setExecuting({ label, progress: 8, kind });
    triggerBurst(kind);
    execTimerRef.current = window.setInterval(() => {
      const pct = Math.min(100, Math.round(((performance.now() - startMs) / durationMs) * 100));
      if (pct >= 100) {
        if (execTimerRef.current !== null) {
          window.clearInterval(execTimerRef.current);
          execTimerRef.current = null;
        }
        setExecuting(null);
        triggerBurst(kind);
        fn();
      } else {
        setExecuting({ label, progress: pct, kind });
      }
    }, 35);
  };

  const triggerActionWithFx = (action: CarjackingAction) => {
    if (action === 'kill_firearm') {
      runWithTension('🔫 Oddanie strzału...', 'gunshot', () => onAction(action));
      return;
    }
    if (action === 'kill_knife') {
      runWithTension('🔪 Atak nożem...', 'knife', () => onAction(action));
      return;
    }
    if (action === 'kill_beating' || action === 'pull_out_car') {
      runWithTension(
        action === 'pull_out_car' ? '💥 Wyciąganie kierowcy siłą...' : '🥊 Brutalny atak...',
        'punch',
        () => onAction(action)
      );
      return;
    }
    if (action === 'press_weapon' || action === 'show_weapon' || action === 'threaten_verbally') {
      triggerBurst(isGun ? 'gunshot' : isUnarmed ? 'punch' : 'knife');
    } else if (action === 'demand_money' || action === 'accept_negotiation') {
      triggerBurst('cash');
    }
    onAction(action);
  };

  const { driver, weapon, phase } = scene;
  const isGun = weapon.kind === 'firearm';
  const isUnarmed = weapon.kind === 'unarmed';
  const hasRealGun = Boolean(scene.capabilities ? scene.capabilities.lethalFirearmName : weapon.isLethalFirearm);
  const hasKnife = Boolean(scene.capabilities ? scene.capabilities.knifeName : weapon.kind === 'knife');
  const hasGasPistolOnly = Boolean(scene.capabilities?.hasGasPistolOnly);
  const isBusyAnim =
    Boolean(executing) ||
    phase === 'approaching' ||
    phase === 'handing_money' ||
    phase === 'driver_exiting' ||
    phase === 'driver_fleeing_car' ||
    phase === 'driver_resisting';

  const canEnterCar =
    scene.carSurrendered &&
    (phase === 'car_ready_to_enter' || phase === 'driver_fleeing_foot');

  const hasIntimidated =
    scene.weaponShown || scene.weaponPressed || scene.threatenedVerbally || scene.intimidationStepCount > 0;

  const fearPct = Math.max(0, Math.min(100, Math.round(scene.fearLevel)));
  const liveTensionPct = Math.min(
    100,
    Math.round(
      20 +
        scene.intimidationStepCount * 16 +
        (scene.weaponPressed ? 18 : 0) +
        Math.min(20, scene.witnessCount * 6) +
        (scene.driverCallingPolice || scene.witnessCallingPolice ? 22 : 0) +
        (executing ? 20 : 0)
    )
  );

  return (
    <div className="pointer-events-auto w-full max-w-[390px] rounded-2xl border border-rose-500/50 bg-slate-950/92 backdrop-blur-md text-slate-100 shadow-2xl overflow-hidden">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-800/80 bg-gradient-to-r from-rose-950/70 via-slate-950/85 to-slate-950/95">
        <div className="min-w-0 flex items-center gap-2">
          <span className="text-base leading-none">{weapon.icon}</span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-white truncate">
                {driver.brand} {driver.modelName}
              </span>
              <span className="inline-flex items-center rounded bg-white text-slate-950 px-1 py-0.2 font-mono text-[9px] font-black tracking-wide shrink-0">
                {driver.plateNumber}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              {driver.year} · Wartość ~{formatPLN(driver.marketValue)} · {weapon.name}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Zamknij panel"
          className="w-6 h-6 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Body */}
      <div className="p-2.5 space-y-2">
        {/* Driver Profile + Mimics + Personality & Decision + Polish Dialogue */}
        <div className="flex items-start gap-2.5 rounded-xl border border-slate-800/85 bg-slate-900/75 p-2">
          <DriverMimicAvatar
            expression={driver.expression}
            gender={driver.gender}
            skinHex={driver.skinHex}
            hairHex={driver.hairHex}
            shirtHex={driver.shirtHex}
          />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="text-[11px] font-bold text-white truncate">
                {driver.gender === 'female' ? '👩' : '👨'} {driver.name} ({driver.age} l.)
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                  scene.personalityRevealed
                    ? driver.personality === 'aggressive' || driver.personality === 'brave'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/35'
                      : driver.personality === 'reasonable'
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/35'
                        : 'bg-amber-500/20 text-amber-200 border border-amber-500/35'
                    : 'bg-slate-800 text-slate-300 border border-slate-700'
                }`}
              >
                {scene.personalityRevealed ? driver.personalityLabel : 'Nieznany charakter'}
              </span>
            </div>

            {/* Victim Decision Tag + Fear Bar */}
            <div className="flex items-center justify-between gap-2 text-[9px]">
              <span className="text-amber-300 font-semibold truncate">
                Reakcja: {scene.victimDecisionTag}
              </span>
              <span className="text-slate-400 font-mono shrink-0">Strach: {fearPct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  fearPct >= 70
                    ? 'bg-emerald-400'
                    : fearPct >= 40
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                }`}
                style={{ width: `${fearPct}%` }}
              />
            </div>

            <p className="text-[11px] leading-snug text-slate-200 italic pt-0.5">
              {phase === 'approaching'
                ? 'Podchodzisz energicznie do drzwi kierowcy...'
                : scene.driverDialogue}
            </p>
          </div>
        </div>

        {/* Status / Witnesses / Police 112 Risk Strip */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 px-1 text-[10px]">
          <div className="flex items-center gap-2 text-slate-300">
            <span className="inline-flex items-center gap-1">
              <Eye className="w-3 h-3 text-amber-400" />
              Świadkowie: <strong>{scene.witnessCount}</strong>
            </span>
            <span className={hasBalaclava ? 'text-emerald-400' : 'text-rose-400'}>
              {hasBalaclava ? '🥷 Kominiarka' : '⚠️ Bez maski'}
            </span>
          </div>
          {(scene.driverCallingPolice || scene.witnessCallingPolice) && (
            <span className="inline-flex items-center gap-1 text-rose-400 font-bold animate-pulse">
              <PhoneCall className="w-3 h-3" />
              Zgłoszenie 112!
            </span>
          )}
        </div>

        {scene.statusNote && (
          <div className="rounded-lg bg-slate-900/90 border border-slate-800 px-2 py-1 text-[10px] text-amber-200 flex items-center gap-1.5">
            <AlertTriangle className="w-3 h-3 shrink-0 text-amber-400" />
            <span>{scene.statusNote}</span>
          </div>
        )}

        {/* Live Tension Progress Bar + Particle Burst FX */}
        <RobberyTensionBar
          compact
          tensionPct={liveTensionPct}
          title="Napięcie sytuacji i ryzyko"
          executing={executing}
          burstSignal={burstSignal}
        />

        {/* Primary Action: Board Hijacked Car */}
        {canEnterCar ? (
          <div className="space-y-1.5 pt-0.5">
            <button
              type="button"
              onClick={onEnterHijackedCar}
              className="w-full min-h-[38px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-2 text-xs font-black shadow-lg cursor-pointer inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.99]"
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>Zajmij miejsce kierowcy (Wsiądź i jedź)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[30px] rounded-lg border border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-300 px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
            >
              Zostaw auto na drodze i odejdź
            </button>
          </div>
        ) : (
          <div className="space-y-2 pt-0.5">
            {/* Special negotiation acceptance button for reasonable driver */}
            {scene.negotiationOfferedAmount && !scene.moneyTaken && !isBusyAnim && (
              <button
                type="button"
                onClick={() => onAction('accept_negotiation')}
                className="w-full min-h-[34px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white px-2.5 py-1.5 text-[11px] font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Banknote className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Przyjmij układ: +{formatPLN(scene.negotiationOfferedAmount)} i zostaw auto
                </span>
              </button>
            )}

            {/* STAGE 1: Intimidation Options */}
            <div className="space-y-1">
              <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400 px-0.5">
                1. Zastraszenie ({isGun ? 'Pistolet' : isUnarmed ? 'Pięści' : 'Nóż'})
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {!isUnarmed && (
                  <>
                    <button
                      type="button"
                      disabled={isBusyAnim || scene.weaponShown || scene.resolvedEnded}
                      onClick={() => triggerActionWithFx('show_weapon')}
                      className="min-h-[32px] rounded-xl border border-amber-500/50 bg-amber-950/75 hover:bg-amber-900/90 disabled:opacity-45 disabled:cursor-not-allowed px-2 py-1.5 text-[11px] font-bold text-amber-100 cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Swords className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>{isGun ? 'Pokaż pistolet' : 'Pokaż nóż'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusyAnim || scene.weaponPressed || scene.resolvedEnded}
                      onClick={() => triggerActionWithFx('press_weapon')}
                      className="min-h-[32px] rounded-xl border border-rose-500/60 bg-rose-950/85 hover:bg-rose-900/95 disabled:opacity-45 disabled:cursor-not-allowed px-2 py-1.5 text-[11px] font-bold text-rose-100 cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Flame className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span>{isGun ? 'Wyceluj pistolet' : 'Przyłóż nóż'}</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  disabled={isBusyAnim || scene.threatenedVerbally || scene.resolvedEnded}
                  onClick={() => triggerActionWithFx('threaten_verbally')}
                  className="min-h-[32px] rounded-xl border border-orange-500/50 bg-orange-950/70 hover:bg-orange-900/85 disabled:opacity-45 disabled:cursor-not-allowed px-2 py-1.5 text-[11px] font-bold text-orange-100 cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Megaphone className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                  <span>Zacznij grozić</span>
                </button>

                <button
                  type="button"
                  disabled={phase === 'driver_fleeing_car' || phase === 'driver_resisting'}
                  onClick={() => triggerActionWithFx('cancel')}
                  className="min-h-[32px] rounded-xl border border-slate-700 bg-slate-900/85 hover:bg-slate-800 disabled:opacity-40 px-2 py-1.5 text-[11px] font-semibold text-slate-200 cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Odpuść</span>
                </button>
              </div>
            </div>

            {/* LETHAL MURDER OPTIONS */}
            <div className="space-y-1 pt-0.5 border-t border-red-900/60">
              <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-red-300 px-0.5">
                <span className="inline-flex items-center gap-1">
                  <Skull className="w-3 h-3 text-red-400" />
                  Zabójstwo kierowcy (Przejęcie bez świadka 112)
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  disabled={isBusyAnim || scene.resolvedEnded || !hasRealGun}
                  onClick={() => triggerActionWithFx('kill_firearm')}
                  title={
                    hasRealGun
                      ? 'Zastrzel z ostrej broni palnej'
                      : hasGasPistolOnly
                        ? 'Gazowy nie zabija — kup ostrą broń na .onion'
                        : 'Kup ostrą broń na .onion'
                  }
                  className="min-h-[32px] rounded-xl border border-red-500/70 bg-red-800/90 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed px-1.5 py-1 text-[10px] font-black text-white cursor-pointer text-center leading-tight"
                >
                  🔫 Zastrzel
                  {!hasRealGun && (
                    <span className="block text-[8px] font-normal text-red-200/80">
                      (.onion)
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  disabled={isBusyAnim || scene.resolvedEnded || !hasKnife}
                  onClick={() => triggerActionWithFx('kill_knife')}
                  title={hasKnife ? 'Zadźgaj nożem' : 'Brak noża'}
                  className="min-h-[32px] rounded-xl border border-rose-500/70 bg-rose-800/90 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed px-1.5 py-1 text-[10px] font-black text-white cursor-pointer text-center leading-tight"
                >
                  🔪 Zadźgaj
                </button>
                <button
                  type="button"
                  disabled={isBusyAnim || scene.resolvedEnded}
                  onClick={() => triggerActionWithFx('kill_beating')}
                  className="min-h-[32px] rounded-xl border border-orange-500/70 bg-orange-800/90 hover:bg-orange-700 disabled:opacity-40 px-1.5 py-1 text-[10px] font-black text-white cursor-pointer text-center leading-tight"
                >
                  🥊 Pobij na śmierć
                </button>
              </div>
            </div>

            {/* STAGE 2: Car Takeover & Demands (unlocked/highlighted once player escalates!) */}
            {hasIntimidated && (
              <div className="space-y-1 pt-0.5 border-t border-slate-800/80">
                <div className="text-[9px] font-bold uppercase tracking-wider text-rose-300/90 px-0.5">
                  2. Przejęcie pojazdu i żądania
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={isBusyAnim || scene.driverExited || scene.resolvedEnded}
                    onClick={() => triggerActionWithFx('order_exit')}
                    className="min-h-[34px] rounded-xl border border-amber-400/60 bg-amber-950/80 hover:bg-amber-900/90 disabled:opacity-45 disabled:cursor-not-allowed px-2 py-1.5 text-[11px] font-bold text-amber-100 cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <DoorOpen className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>Każ mu wysiąść</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusyAnim || scene.driverExited || scene.resolvedEnded}
                    onClick={() => triggerActionWithFx('pull_out_car')}
                    className="min-h-[34px] rounded-xl border border-rose-500/70 bg-rose-900/85 hover:bg-rose-800/95 disabled:opacity-45 disabled:cursor-not-allowed px-2 py-1.5 text-[11px] font-extrabold text-white cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <UserMinus className="w-3.5 h-3.5 text-rose-200 shrink-0" />
                    <span>Wyrzuć z auta</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusyAnim || scene.moneyTaken || scene.resolvedEnded}
                    onClick={() => triggerActionWithFx('demand_money')}
                    className="min-h-[32px] rounded-xl border border-emerald-500/45 bg-emerald-950/75 hover:bg-emerald-900/90 disabled:opacity-45 disabled:cursor-not-allowed px-2 py-1.5 text-[11px] font-bold text-emerald-100 cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Banknote className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{scene.moneyTaken ? 'Gotówka zabrana' : 'Zażądaj kasy'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusyAnim || scene.carSurrendered || scene.resolvedEnded}
                    onClick={() => triggerActionWithFx('demand_car')}
                    className="min-h-[32px] rounded-xl border border-sky-500/45 bg-sky-950/75 hover:bg-sky-900/90 disabled:opacity-45 disabled:cursor-not-allowed px-2 py-1.5 text-[11px] font-bold text-sky-100 cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Car className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    <span>Zażądaj auta</span>
                  </button>
                </div>

                {/* Restrain & place in backseat or trunk */}
                <div className="rounded-xl border border-amber-500/45 bg-amber-950/25 p-2 space-y-1.5">
                  <div className="text-[9px] font-black uppercase tracking-wider text-amber-300">
                    🔗 Skrępuj kierowcę i umieść w aucie
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'hands' as const, label: '🤲 Ręce' },
                        { id: 'legs' as const, label: '🦵 Nogi' },
                        { id: 'hands_and_legs' as const, label: '🔒 Oba' },
                      ]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isBusyAnim || scene.driverExited || scene.resolvedEnded}
                        onClick={() => setChosenRestraint(opt.id)}
                        className={`min-h-[26px] rounded-lg border px-1.5 py-0.5 text-[10px] font-bold cursor-pointer ${
                          chosenRestraint === opt.id
                            ? 'border-amber-400 bg-amber-600 text-white'
                            : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={isBusyAnim || scene.driverExited || scene.resolvedEnded}
                      onClick={() =>
                        runWithTension('🔗 Ciche skrępowanie i wsadzenie z tyłu...', 'stealth', () =>
                          onRestrainAndPlace(chosenRestraint, 'backseat')
                        )
                      }
                      className="min-h-[30px] rounded-lg border border-sky-500/65 bg-sky-900/85 hover:bg-sky-800 disabled:opacity-45 px-2 py-1 text-[10px] font-black text-white cursor-pointer"
                    >
                      💺 Z tyłu (Jedź autem)
                    </button>
                    <button
                      type="button"
                      disabled={isBusyAnim || scene.driverExited || scene.resolvedEnded}
                      onClick={() =>
                        runWithTension('🔗 Ciche skrępowanie i wrzucenie do bagażnika...', 'stealth', () =>
                          onRestrainAndPlace(chosenRestraint, 'trunk')
                        )
                      }
                      className="min-h-[30px] rounded-lg border border-amber-500/65 bg-amber-800/85 hover:bg-amber-700 disabled:opacity-45 px-2 py-1 text-[10px] font-black text-white cursor-pointer"
                    >
                      🧳 Do bagażnika (Jedź)
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isBusyAnim || scene.resolvedEnded}
                  onClick={() => triggerActionWithFx('let_drive_away')}
                  className="w-full min-h-[28px] rounded-lg border border-slate-800 bg-slate-900/75 hover:bg-slate-800 disabled:opacity-45 text-slate-300 px-2 py-1 text-[10px] font-semibold cursor-pointer inline-flex items-center justify-center gap-1"
                >
                  <Hand className="w-3 h-3 text-sky-400" />
                  <span>Pozwól kierowcy odjechać</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
