import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Backpack,
  Banknote,
  Car,
  CheckCircle2,
  Eye,
  Footprints,
  KeyRound,
  Lock,
  Moon,
  ShieldAlert,
  Sun,
  Unlock,
  Volume2,
  Wrench,
  X,
} from 'lucide-react';
import { formatPLN } from '../game/catalog';
import {
  calculateStrippedPartsValuation,
  canSuitcaseStealCar,
  getRequiredSuitcaseTierForCarValue,
  getTheftSuitcaseSpec,
  RelaySuitcaseTier,
} from '../game/engine';
import { DayNightLighting, LiveParkedCar, playLiveSfx } from '../game/liveWorld';

const STRIPPABLE_CAR_PARTS = [
  'Katalizator / Filtr DPF',
  'Alufelgi i opony',
  'Reflektory Matrix / LED',
  'Sterownik silnika (ECU)',
  'Stacja multimedialna / Nawigacja',
] as const;

interface LiveBreakInModalProps {
  car: LiveParkedCar;
  lighting: DayNightLighting;
  restLevel?: number;
  hasBalaclava?: boolean;
  hasGloves?: boolean;
  isNightChopShopWindow?: boolean;
  schoolFriendCrewUnlocked?: boolean;
  suitcaseTier?: RelaySuitcaseTier;
  onAbandonCar: (
    car: LiveParkedCar,
    meta: { witnessTimerExpired: boolean; witnessActive: boolean; elapsedSec: number }
  ) => void;
  onStartChopShopDrive: (
    car: LiveParkedCar,
    meta: { witnessReportedPlate: boolean; elapsedSec: number }
  ) => void;
  onSchoolFriendDelivery?: (
    car: LiveParkedCar,
    meta: { witnessTimerExpired: boolean; elapsedSec: number }
  ) => void;
  onStripCarParts: (
    car: LiveParkedCar,
    meta: {
      partsNames: string[];
      partsCount: number;
      payoutMode: 'cash' | 'inventory';
      witnessTimerExpired: boolean;
    }
  ) => void;
  onFailedAlarm: (car: LiveParkedCar, wasDaylight: boolean) => void;
  onCancel: () => void;
}

type ModalStage = 'playing' | 'success' | 'failed';

export const LiveBreakInModal: React.FC<LiveBreakInModalProps> = ({
  car,
  lighting,
  restLevel = 92,
  hasBalaclava = false,
  hasGloves = false,
  isNightChopShopWindow = false,
  schoolFriendCrewUnlocked = false,
  suitcaseTier = 'none',
  onAbandonCar,
  onStartChopShopDrive,
  onSchoolFriendDelivery,
  onStripCarParts,
  onFailedAlarm,
  onCancel,
}) => {
  const [stage, setStage] = useState<ModalStage>('playing');
  const [failReason, setFailReason] = useState<string>('');
  const resolvedRef = useRef(false);
  const isFatigued = restLevel < 40;

  // Witness countdown state (active during stage === 'success')
  const [witnessActive, setWitnessActive] = useState(false);
  const [witnessInitialSec, setWitnessInitialSec] = useState(12);
  const [witnessSecondsLeft, setWitnessSecondsLeft] = useState(12);
  const [decisionElapsedSec, setDecisionElapsedSec] = useState(0);

  // Option 3: Stripped car parts count (1..5 parts)
  const [strippedPartsCount, setStrippedPartsCount] = useState(3);

  const isCasinoVip = Boolean(car.isCasinoVipCar);
  const matchingSuitcase = canSuitcaseStealCar(suitcaseTier, car.marketValue)
    ? getTheftSuitcaseSpec(suitcaseTier)
    : null;
  const recommendedSuitcase = getTheftSuitcaseSpec(
    getRequiredSuitcaseTierForCarValue(car.marketValue)
  );

  // Difficulty & Time-of-Day & Fatigue & Casino CCTV & Theft Suitcase modifiers
  const requiredPins = isCasinoVip ? 5 : car.difficulty === 'Łatwy' ? 2 : car.difficulty === 'Średni' ? 3 : 4;
  // Night (stealthBonus = 1) gives wider zone / slower noise buildup; fatigue (<40%) shrinks zone by 38%; Casino VIP shrinks zone further
  const baseZoneWidth = car.difficulty === 'Łatwy' ? 24 : car.difficulty === 'Średni' ? 18 : 13;
  const rawZoneWidth = baseZoneWidth + lighting.stealthBonus * 10;
  const zoneWidth = Math.max(
    6,
    Math.min(
      46,
      Math.round(
        rawZoneWidth *
          (isFatigued ? 0.62 : 1) *
          (isCasinoVip ? 0.78 : 1) *
          (matchingSuitcase ? matchingSuitcase.liveZoneBonusMult : 1)
      )
    )
  );
  const needleSpeedBase = car.difficulty === 'Łatwy' ? 76 : car.difficulty === 'Średni' ? 104 : 132;
  const needleSpeed = Math.round(
    needleSpeedBase *
      (1.12 - lighting.stealthBonus * 0.24) *
      (isCasinoVip ? 1.18 : 1) *
      (matchingSuitcase ? matchingSuitcase.signalSpeedMultiplier : 1)
  );

  // Lockpick minigame state
  const [pinsUnlocked, setPinsUnlocked] = useState(0);
  const [strikes, setStrikes] = useState(0);
  const [zoneStart, setZoneStart] = useState(() => 24 + Math.floor(Math.random() * 44));
  const [needlePos, setNeedlePos] = useState(12);
  const [hitFlash, setHitFlash] = useState<'hit' | 'miss' | null>(null);
  const needlePosRef = useRef(12);
  const needleDirRef = useRef(1);

  // Pry + Noise minigame state
  const [pryProgress, setPryProgress] = useState(0);
  const [noiseLevel, setNoiseLevel] = useState(0);
  const [isHoldingPry, setIsHoldingPry] = useState(false);
  const holdingPryRef = useRef(false);
  const pryProgressRef = useRef(0);
  const noiseLevelRef = useRef(0);

  const triggerFailure = (reason: string) => {
    if (resolvedRef.current) return;
    resolvedRef.current = true;
    holdingPryRef.current = false;
    setIsHoldingPry(false);
    setFailReason(reason);
    setStage('failed');
    playLiveSfx('alarm');
    onFailedAlarm(car, lighting.phase === 'day');
  };

  const triggerSuccess = () => {
    if (resolvedRef.current) return;
    resolvedRef.current = true;
    holdingPryRef.current = false;
    setIsHoldingPry(false);

    // Roll witness/CCTV security presence based on time of day, balaclava & Casino 12-camera CCTV
    const witnessChance = isCasinoVip ? 0.94 : isNightChopShopWindow ? 0.34 : 0.76;
    const spotted = Math.random() < witnessChance;
    const baseSec = isCasinoVip
      ? 6 + Math.floor(Math.random() * 3)
      : 8 + Math.floor(Math.random() * 4) + (hasBalaclava ? 3 : 0) + (isNightChopShopWindow ? 2 : 0);
    const clampedSec = isCasinoVip ? Math.max(5, Math.min(8, baseSec)) : Math.max(8, Math.min(15, baseSec));

    setWitnessActive(spotted);
    setWitnessInitialSec(clampedSec);
    setWitnessSecondsLeft(clampedSec);
    setDecisionElapsedSec(0);
    setStrippedPartsCount(3);
    setStage('success');
    playLiveSfx('success');
  };

  // Live 1-second countdown timer once lock is opened (stage === 'success')
  useEffect(() => {
    if (stage !== 'success') return;
    const timer = window.setInterval(() => {
      setDecisionElapsedSec((prev) => prev + 1);
      setWitnessActive((currentlyActive) => {
        if (currentlyActive) {
          setWitnessSecondsLeft((sec) => Math.max(0, sec - 1));
          return true;
        }
        // Longer hesitation near the unlocked car increases chance a witness/camera spots you
        const lateSpotChance = isCasinoVip ? 0.48 : isNightChopShopWindow ? 0.08 : 0.18;
        if (Math.random() < lateSpotChance) {
          const newSec = isCasinoVip ? 6 : hasBalaclava ? 11 : 9;
          setWitnessInitialSec(newSec);
          setWitnessSecondsLeft(newSec);
          return true;
        }
        return false;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, isNightChopShopWindow, hasBalaclava, isCasinoVip]);

  // Animation loop for whichever minigame is active
  useEffect(() => {
    if (stage !== 'playing') return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (car.minigameType === 'lockpick') {
        let next = needlePosRef.current + needleDirRef.current * needleSpeed * dt;
        if (next >= 98) {
          next = 98;
          needleDirRef.current = -1;
        } else if (next <= 2) {
          next = 2;
          needleDirRef.current = 1;
        }
        needlePosRef.current = next;
        setNeedlePos(next);
      } else {
        // Pry & Noise physics
        const progressRate = car.difficulty === 'Łatwy' ? 32 : car.difficulty === 'Średni' ? 25 : 20;
        const baseNoiseGain = car.difficulty === 'Łatwy' ? 36 : car.difficulty === 'Średni' ? 46 : 56;
        // Daytime, fatigue, Casino VIP security & Theft Suitcase modifiers
        const daylightMultiplier =
          (1.28 - lighting.stealthBonus * 0.42) *
          (isFatigued ? 1.42 : 1) *
          (isCasinoVip ? 1.32 : 1) *
          (matchingSuitcase ? matchingSuitcase.liveNoiseMult : 1);
        const noiseCoolRate = 30 + lighting.stealthBonus * 14;

        if (holdingPryRef.current) {
          const burst = Math.sin(now * 0.017) > 0.72 ? 1.35 : 1;
          pryProgressRef.current = Math.min(100, pryProgressRef.current + progressRate * dt);
          noiseLevelRef.current = Math.min(
            100,
            noiseLevelRef.current + baseNoiseGain * daylightMultiplier * burst * dt
          );
        } else {
          noiseLevelRef.current = Math.max(0, noiseLevelRef.current - noiseCoolRate * dt);
        }

        setPryProgress(pryProgressRef.current);
        setNoiseLevel(noiseLevelRef.current);

        if (noiseLevelRef.current >= 100) {
          triggerFailure(
            lighting.phase === 'day'
              ? 'Za duży hałas w biały dzień — przechodzień usłyszał wyważanie i włączył się alarm!'
              : 'Wyważanie zamka było zbyt głośne — czujnik wstrząsowy uruchomił alarm!'
          );
          return;
        }
        if (pryProgressRef.current >= 100) {
          triggerSuccess();
          return;
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, car.minigameType, car.difficulty, needleSpeed, lighting.stealthBonus]);

  const handleLockpickAttempt = () => {
    if (stage !== 'playing' || car.minigameType !== 'lockpick') return;
    const pos = needlePosRef.current;
    const hit = pos >= zoneStart && pos <= zoneStart + zoneWidth;

    if (hit) {
      playLiveSfx('lock_hit');
      setHitFlash('hit');
      window.setTimeout(() => setHitFlash(null), 220);

      const nextPins = pinsUnlocked + 1;
      setPinsUnlocked(nextPins);
      if (nextPins >= requiredPins) {
        // Small daylight witness risk if player barely grazed the edge in broad daylight
        const edgeDist = Math.min(pos - zoneStart, zoneStart + zoneWidth - pos);
        if (lighting.phase === 'day' && edgeDist < 1.8 && Math.random() < 0.25) {
          triggerFailure('Przechodzień zauważył Cię przy zamku w biały dzień i wezwał patrol!');
          return;
        }
        triggerSuccess();
      } else {
        const maxStart = Math.max(12, 88 - zoneWidth);
        setZoneStart(10 + Math.floor(Math.random() * (maxStart - 10)));
      }
    } else {
      playLiveSfx('lock_miss');
      setHitFlash('miss');
      window.setTimeout(() => setHitFlash(null), 260);

      const nextStrikes = strikes + 1;
      setStrikes(nextStrikes);
      const maxStrikes = lighting.phase === 'day' ? 1 : 2;
      if (nextStrikes >= maxStrikes) {
        triggerFailure(
          lighting.phase === 'day'
            ? 'Wytrych ześlizgnął się w biały dzień — alarm zawył, a świadkowie zaalarmowali policję!'
            : 'Zbyt wiele nieudanych prób — immobilizer uruchomił głośny alarm!'
        );
      }
    }
  };

  // Keyboard support (Space / Enter for both minigames, Escape to back out while playing)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stage === 'playing') {
        e.preventDefault();
        onCancel();
        return;
      }
      if (stage !== 'playing') return;
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        if (car.minigameType === 'lockpick') {
          if (!e.repeat) handleLockpickAttempt();
        } else {
          holdingPryRef.current = true;
          setIsHoldingPry(true);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (car.minigameType === 'pry_noise' && (e.code === 'Space' || e.key === 'Enter')) {
        holdingPryRef.current = false;
        setIsHoldingPry(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, car.minigameType, pinsUnlocked, strikes, zoneStart, zoneWidth]);

  const maxAllowedStrikes = isCasinoVip || lighting.phase === 'day' ? 1 : 2;
  const difficultyColor =
    car.difficulty === 'Łatwy'
      ? 'text-emerald-400'
      : car.difficulty === 'Średni'
        ? 'text-amber-400'
        : 'text-rose-400';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-slate-900 text-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs text-slate-400">
              {car.classLabel} · <span className={`font-semibold ${difficultyColor}`}>{car.difficulty}</span> ·{' '}
              <span className="font-mono tabular-nums">{car.year}</span>
            </p>
            <h3 className="mt-0.5 font-display text-lg font-semibold text-white truncate">
              {car.carLabel}
            </h3>
          </div>
          {stage === 'playing' && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Przerwij włamanie"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* STAGE 1: ACTIVE MINIGAME */}
        {stage === 'playing' && (
          <div className="p-5 space-y-5">
            {/* Day/Night Stealth Info */}
            <div className="flex items-center justify-between gap-2 text-xs text-slate-300 border-b border-slate-800 pb-3">
              <span className="inline-flex items-center gap-1.5">
                {lighting.isNight ? (
                  <Moon className="w-3.5 h-3.5 text-sky-400" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                )}
                <span>{lighting.stealthLabel}</span>
              </span>
              <span className="font-mono text-slate-400 tabular-nums shrink-0">
                Wartość ~{formatPLN(car.marketValue)}
              </span>
            </div>

            {matchingSuitcase ? (
              <div className="rounded-xl border border-emerald-500/50 bg-emerald-950/45 px-3 py-2 text-[11px] text-emerald-200 flex items-start gap-2">
                <KeyRound className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>🧳 Aktywna {matchingSuitcase.shortName}:</strong> wspomaganie RF aktywne — szersza strefa otwarcia i znacznie mniej hałasu.
                </span>
              </div>
            ) : recommendedSuitcase ? (
              <div className="rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-[11px] text-slate-300 flex items-start gap-2">
                <KeyRound className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Brak walizki dla tej klasy auta — otwierasz ręcznie. Aby ułatwić włamania do takich aut, kup{' '}
                  <strong className="text-amber-300">
                    {recommendedSuitcase.shortName} ({formatPLN(recommendedSuitcase.price)})
                  </strong>{' '}
                  w zakładce Praca → Kradzież na walizkę.
                </span>
              </div>
            ) : null}

            {isCasinoVip && (
              <div className="rounded-xl border border-rose-500/70 bg-rose-950/75 px-3 py-2.5 text-[11px] text-rose-100 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  <strong>📹 STREFA VIP KASYNA ROYAL ({car.cameraCount ?? 12} KAMER CCTV 4K):</strong>{' '}
                  Bardzo duże wykrycie! Zaostrzony alarm satelitarny, ekspresowa reakcja ochrony (6–8 s) i natychmiastowy pościg przy odjeździe.
                </span>
              </div>
            )}

            {isFatigued && (
              <div className="rounded-xl border border-amber-500/45 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong>⚡ Przemęczenie ({Math.round(restLevel)}%):</strong> trzęsą Ci się ręce (węższa strefa, szybszy hałas i 2× wyższe ryzyko rozpoznania na kamerach!).
                </span>
              </div>
            )}

            {car.minigameType === 'lockpick' ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-200 inline-flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                    Wytrych — zatrzymaj wskaźnik w zielonej strefie
                  </span>
                  <span className="font-mono tabular-nums text-slate-300">
                    Zapadki: {pinsUnlocked}/{requiredPins}
                  </span>
                </div>

                {/* Pin indicators */}
                <div className="flex items-center gap-2">
                  {Array.from({ length: requiredPins }).map((_, idx) => (
                    <div
                      key={idx}
                      className={`h-2 flex-1 rounded-full transition-colors ${
                        idx < pinsUnlocked ? 'bg-emerald-500' : 'bg-slate-800'
                      }`}
                    />
                  ))}
                </div>

                {/* Timing Track */}
                <div
                  className={`relative h-12 rounded-xl border bg-slate-950 overflow-hidden transition-colors ${
                    hitFlash === 'hit'
                      ? 'border-emerald-400'
                      : hitFlash === 'miss'
                        ? 'border-rose-500'
                        : 'border-slate-700'
                  }`}
                >
                  {/* Green Sweet Spot */}
                  <div
                    className="absolute top-0 bottom-0 bg-emerald-500/35 border-x-2 border-emerald-400"
                    style={{
                      left: `${zoneStart}%`,
                      width: `${zoneWidth}%`,
                    }}
                  />
                  {/* Moving Needle */}
                  <div
                    className="absolute top-1 bottom-1 w-1.5 -ml-[3px] rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)]"
                    style={{ left: `${needlePos}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>
                    Błędy przed alarmem:{' '}
                    <strong className="font-mono tabular-nums text-slate-200">
                      {strikes}/{maxAllowedStrikes}
                    </strong>
                  </span>
                  <span>Spacja lub kliknięcie</span>
                </div>

                <button
                  type="button"
                  onClick={handleLockpickAttempt}
                  className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] px-4 py-3 text-sm font-semibold text-white transition-all cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  Zatrzymaj zamek
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-slate-200 inline-flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                    Wyważanie zamka — przytrzymuj i pilnuj hałasu
                  </p>
                  <p className="text-xs text-slate-400">
                    Puść przycisk, gdy hałas zbliża się do czerwonej strefy, aby uciszyć zamek.
                  </p>
                </div>

                {/* Unlock Progress */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">Postęp wyważania</span>
                    <span className="font-mono font-semibold tabular-nums text-emerald-400">
                      {Math.round(pryProgress)}%
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-[width] duration-75"
                      style={{ width: `${pryProgress}%` }}
                    />
                  </div>
                </div>

                {/* Noise Meter */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">Poziom hałasu</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        noiseLevel >= 75
                          ? 'text-rose-400'
                          : noiseLevel >= 45
                            ? 'text-amber-400'
                            : 'text-sky-400'
                      }`}
                    >
                      {Math.round(noiseLevel)}%
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-[width] duration-75 ${
                        noiseLevel >= 75
                          ? 'bg-rose-500'
                          : noiseLevel >= 45
                            ? 'bg-amber-500'
                            : 'bg-sky-500'
                      }`}
                      style={{ width: `${noiseLevel}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    holdingPryRef.current = true;
                    setIsHoldingPry(true);
                  }}
                  onPointerUp={() => {
                    holdingPryRef.current = false;
                    setIsHoldingPry(false);
                  }}
                  onPointerLeave={() => {
                    holdingPryRef.current = false;
                    setIsHoldingPry(false);
                  }}
                  onPointerCancel={() => {
                    holdingPryRef.current = false;
                    setIsHoldingPry(false);
                  }}
                  className={`w-full min-h-[48px] rounded-xl px-4 py-3 text-sm font-semibold text-white transition-all select-none touch-none cursor-pointer inline-flex items-center justify-center gap-2 ${
                    isHoldingPry
                      ? 'bg-amber-600 ring-2 ring-amber-400/60 scale-[0.99]'
                      : 'bg-slate-800 hover:bg-slate-700 border border-slate-600'
                  }`}
                >
                  <Unlock className="w-4 h-4" />
                  {isHoldingPry ? 'Wyważanie zamka... (puść, aby uciszyć)' : 'Przytrzymaj — Wyważaj (lub Spacja)'}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onCancel}
              className="w-full py-2 text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              Odejdź bez ryzyka
            </button>
          </div>
        )}

        {/* STAGE 2: SUCCESS — DYNAMIC WITNESS TIMER + 3 REALISTIC DECISIONS */}
        {stage === 'success' &&
          (() => {
            const witnessTimerExpired = witnessActive && witnessSecondsLeft <= 0;
            const chopShopPayout75 = Math.max(400, Math.round(car.marketValue * 0.75));
            const friendCut20 = Math.round((chopShopPayout75 * 0.2) / 10) * 10;
            const friendPayout80 = Math.max(400, chopShopPayout75 - friendCut20);
            const strippedVal = calculateStrippedPartsValuation(
              car.marketValue,
              car.year,
              strippedPartsCount
            );
            const selectedPartsNames = STRIPPABLE_CAR_PARTS.slice(0, strippedPartsCount);
            const witnessPct =
              witnessInitialSec > 0
                ? Math.max(0, Math.min(100, (witnessSecondsLeft / witnessInitialSec) * 100))
                : 0;

            const adjustStrippedPartsCount = (nextCount: number) => {
              const clamped = Math.max(1, Math.min(5, nextCount));
              const added = clamped - strippedPartsCount;
              setStrippedPartsCount(clamped);
              if (added > 0) {
                setDecisionElapsedSec((prev) => prev + added * 2);
                if (witnessActive) {
                  setWitnessSecondsLeft((sec) => Math.max(0, sec - added * 2));
                } else if (Math.random() < (isNightChopShopWindow ? 0.25 : 0.45)) {
                  const newSec = hasBalaclava ? 10 : 8;
                  setWitnessActive(true);
                  setWitnessInitialSec(newSec);
                  setWitnessSecondsLeft(newSec);
                }
              }
            };

            return (
              <div className="p-4 sm:p-5 space-y-3.5 max-h-[80vh] overflow-y-auto">
                {/* 1. DYNAMIC WITNESS COUNTDOWN BANNER AT VERY TOP */}
                {witnessActive ? (
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 space-y-2 ${
                      witnessTimerExpired
                        ? 'border-rose-500 bg-rose-950/90 animate-pulse'
                        : 'border-rose-500/70 bg-rose-950/75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-rose-200">
                        <Eye className="w-4 h-4 text-rose-400 shrink-0 animate-pulse" />
                        {witnessTimerExpired
                          ? '🚨 ŚWIADEK WEZWAŁ 112! Zgłoszono auto i tablice!'
                          : '👁️ ŚWIADEK ZAUWAŻYŁ WŁAMANIE! Dzwoni na 112 za:'}
                      </span>
                      <span className="font-mono text-sm sm:text-base font-extrabold text-rose-300 tabular-nums shrink-0">
                        {witnessTimerExpired ? '0s (ALARM 112)' : `${witnessSecondsLeft}s`}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-rose-950 overflow-hidden border border-rose-500/30">
                      <div
                        className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-300"
                        style={{ width: `${witnessPct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-rose-200/90 leading-snug">
                      {witnessTimerExpired
                        ? 'Radiowóz zna już opis auta i jedzie na miejsce — jeśli odjedziesz do Dziupli, natychmiast ruszy POŚCIG POLICYJNY!'
                        : `Masz ${witnessSecondsLeft}s zanim świadek przekaże dyspozytorowi 112 markę i tablice rejestracyjne pojazdu.${
                            hasBalaclava ? ' (🎭 Kominiarka z „👤 JA” dała Ci +3s czasu)' : ''
                          }`}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <p className="text-xs sm:text-sm font-semibold text-emerald-300">
                        🕶️ Brak świadków w pobliżu — masz chwilę na decyzję
                      </p>
                      <p className="text-[11px] text-emerald-200/80">
                        Im dłużej zwlekasz lub wykręcasz części przy aucie ({decisionElapsedSec}s), tym większa szansa, że ktoś Cię zauważy.
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-emerald-300 tabular-nums shrink-0">
                      {decisionElapsedSec}s
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 text-emerald-400">
                  <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Zamek otwarty bez alarmu! Wybierz działanie:
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                    Rocznik {car.year} · Wycena {formatPLN(car.marketValue)}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {/* OPCJA SPECJALNA (KOLEGA ZE SZKOŁY KAPI): ODBIÓR DO DZIUPLI + 80% W GOTÓWCE + -50% RYZYKA */}
                  {schoolFriendCrewUnlocked && onSchoolFriendDelivery && (
                    <button
                      type="button"
                      onClick={() => {
                        playLiveSfx('cash');
                        onSchoolFriendDelivery(car, {
                          witnessTimerExpired,
                          elapsedSec: decisionElapsedSec,
                        });
                      }}
                      className="w-full text-left rounded-xl border-2 border-emerald-400/80 bg-emerald-500/15 hover:bg-emerald-500/25 p-3.5 transition-colors cursor-pointer space-y-1.5 shadow-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-sm font-extrabold text-emerald-200">
                          🤝 Wezwij kolegę ze szkoły (Kapi jedzie do Dziupli)
                        </span>
                        <span className="font-mono text-sm font-black text-emerald-300 tabular-nums shrink-0">
                          +{formatPLN(friendPayout80)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-100 leading-relaxed">
                        Kacper „Kapi” natychmiast przejmuje otwarty samochód, odstawia go do dziupli (pobiera <strong>20% prowizji: -{formatPLN(friendCut20)}</strong>) i od ręki wypłaca Ci <strong>80% działki ({formatPLN(friendPayout80)}) w gotówce</strong> do portfela!
                      </p>
                      <div className="rounded-lg border border-emerald-400/40 bg-emerald-950/70 px-2.5 py-1.5 text-[11px] font-bold text-emerald-200 flex items-center justify-between gap-2">
                        <span>🛡️ Kapi bierze przewóz na siebie — brak pościgu drogowego</span>
                        <span className="font-mono text-emerald-300 shrink-0">-50% RYZYKA WPADKI</span>
                      </div>
                    </button>
                  )}

                  {/* OPCJA 1: PORZUĆ POJAZD I UCIEKAJ */}
                  <button
                    type="button"
                    onClick={() => {
                      onAbandonCar(car, {
                        witnessTimerExpired,
                        witnessActive,
                        elapsedSec: decisionElapsedSec,
                      });
                    }}
                    className="w-full text-left rounded-xl border border-slate-600/70 bg-slate-800/70 hover:bg-slate-800 p-3.5 transition-colors cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                        <Footprints className="w-4 h-4 text-slate-300 shrink-0" />
                        🏃 Porzuć pojazd i uciekaj
                      </span>
                      <span className="font-mono text-xs font-semibold text-slate-300 tabular-nums">
                        0 zł · +3 stresu
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Zostaw otwarty samochód i szybko oddal się pieszo zanim świadek dokończy rozmowę z 112 lub przyjedzie patrol.
                    </p>
                    <p
                      className={`text-[11px] font-medium ${
                        hasBalaclava && hasGloves ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {hasBalaclava && hasGloves
                        ? '🎭🧤 Kominiarka i rękawiczki („👤 JA”) założone — 0% śladów, policja nie powiąże Cię z autem!'
                        : `⚠️ Ochrona z „👤 JA”: Kominiarka (${hasBalaclava ? 'TAK' : 'BRAK'}) · Rękawiczki (${
                            hasGloves ? 'TAK' : 'BRAK'
                          })`}
                    </p>
                  </button>

                  {/* OPCJA 2: ODJEDŹ I POJEDŹ DO DZIUPLI (75% WARTOŚCI W GOTÓWCE) */}
                  <button
                    type="button"
                    onClick={() => {
                      playLiveSfx('success');
                      onStartChopShopDrive(car, {
                        witnessReportedPlate: witnessTimerExpired,
                        elapsedSec: decisionElapsedSec,
                      });
                    }}
                    className="w-full text-left rounded-xl border border-sky-500/50 bg-sky-500/10 hover:bg-sky-500/20 p-3.5 transition-colors cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                        <Car className="w-4 h-4 text-sky-400 shrink-0" />
                        🚗💨 Odjedź i pojedź do Dziupli (75% wartości w gotówce)
                      </span>
                      <span className="font-mono text-sm font-bold text-emerald-400 tabular-nums shrink-0">
                        +{formatPLN(chopShopPayout75)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      Wsiądź za kierownicę i ruszaj w trasę 2D (<strong>Cel: Dziupla Pasera 0% → 100%</strong>). Po dojechaniu paser wypłaca <strong>75% wartości auta ({formatPLN(chopShopPayout75)})</strong> w czystej gotówce do portfela.
                    </p>
                    <div
                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium flex items-center justify-between gap-2 ${
                        isNightChopShopWindow
                          ? 'border-indigo-400/40 bg-indigo-950/60 text-indigo-200'
                          : 'border-amber-400/40 bg-amber-950/60 text-amber-200'
                      }`}
                    >
                      <span>
                        {isNightChopShopWindow
                          ? '🌙 NOC (22:00–05:00): +35% bonusu do bezpiecznego dojazdu do Dziupli'
                          : '☀️ DZIEŃ (06:00–21:59): -35% kary — duży ruch i wysokie ryzyko pościgu!'}
                      </span>
                      <span className="font-mono font-bold shrink-0">
                        {isNightChopShopWindow ? '+35% SZANSY' : '-35% SZANSY'}
                      </span>
                    </div>
                    {witnessTimerExpired && (
                      <p className="text-[11px] font-semibold text-rose-300">
                        🚨 Uwaga: Świadek zgłosił już tablice na 112 — od razu po ruszeniu rozpocznie się POŚCIG POLICYJNY!
                      </p>
                    )}
                  </button>

                  {/* OPCJA 3: WYKRĘĆ CZĘŚCI NA MIEJSCU */}
                  <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                        <Wrench className="w-4 h-4 text-amber-400 shrink-0" />
                        🔧 Wykręć części na miejscu
                      </span>
                      <span className="font-mono text-sm font-bold text-amber-300 tabular-nums">
                        +{formatPLN(strippedVal.cashValue)} ({strippedVal.exactPct}%)
                      </span>
                    </div>

                    <p className="text-xs text-slate-200 leading-relaxed">
                      Zostaw karoserię i zdemontuj najcenniejsze podzespoły. Wycena zależy od rocznika ({car.year}):{' '}
                      <strong className="text-amber-300">{strippedVal.tierLabel}</strong>.
                    </p>

                    {/* Stripped parts count selector (1..5 parts) */}
                    <div className="rounded-lg border border-slate-700/80 bg-slate-950/75 p-2.5 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-300 font-medium">
                          Liczba wykręcanych części ({strippedPartsCount}/5):
                        </span>
                        <span className="font-mono text-amber-300">
                          Zakres rocznika {car.year}: {strippedVal.pctMin}% – {strippedVal.pctMax}%
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {[1, 2, 3, 4, 5].map((cnt) => {
                          const v = calculateStrippedPartsValuation(car.marketValue, car.year, cnt);
                          const active = strippedPartsCount === cnt;
                          return (
                            <button
                              key={cnt}
                              type="button"
                              onClick={() => adjustStrippedPartsCount(cnt)}
                              className={`rounded-lg py-1.5 px-1 text-center font-mono text-[11px] transition-colors cursor-pointer border ${
                                active
                                  ? 'border-amber-400 bg-amber-500/25 text-white font-bold'
                                  : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:bg-slate-800'
                              }`}
                            >
                              <div>{cnt} cz.</div>
                              <div className="text-[10px] text-amber-300">{v.exactPct}%</div>
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-slate-300">
                        Demontowane: <span className="text-amber-200 font-medium">{selectedPartsNames.join(' · ')}</span>
                      </p>
                      <p
                        className={`text-[11px] font-medium ${
                          hasGloves ? 'text-emerald-400' : 'text-rose-300'
                        }`}
                      >
                        {hasGloves
                          ? '🧤 Rękawiczki („👤 JA”) założone — brak odcisków palców na rozebranej karoserii.'
                          : '⚠️ Brak rękawiczek w „👤 JA” — zostawisz odciski palców na wykręcanych elementach!'}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          playLiveSfx('cash');
                          onStripCarParts(car, {
                            partsNames: [...selectedPartsNames],
                            partsCount: strippedPartsCount,
                            payoutMode: 'cash',
                            witnessTimerExpired,
                          });
                        }}
                        className="w-full rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs py-2.5 px-3 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                      >
                        <Banknote className="w-4 h-4 shrink-0" />
                        Spienięż od razu (+{formatPLN(strippedVal.cashValue)})
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          playLiveSfx('success');
                          onStripCarParts(car, {
                            partsNames: [...selectedPartsNames],
                            partsCount: strippedPartsCount,
                            payoutMode: 'inventory',
                            witnessTimerExpired,
                          });
                        }}
                        className="w-full rounded-lg border border-amber-400/60 bg-amber-950/60 hover:bg-amber-900/70 text-amber-100 font-semibold text-xs py-2.5 px-3 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                      >
                        <Backpack className="w-4 h-4 shrink-0 text-amber-300" />
                        Zabierz części do Ekwipunku
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

        {/* STAGE 3: FAILURE — ALARM + FINE */}
        {stage === 'failed' && (
          <div className="p-5 space-y-4">
            <div className="rounded-xl border border-rose-500/50 bg-rose-500/15 p-4 flex items-start gap-3">
              <ShieldAlert className="w-6 h-6 text-rose-400 shrink-0 animate-pulse mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-rose-300">ALARM SAMOCHODOWY!</p>
                <p className="text-xs text-slate-200 leading-relaxed">{failReason}</p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm">
              <span className="inline-flex items-center gap-2 text-slate-300">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Nałożony mandat
              </span>
              <span className="font-mono font-semibold text-rose-400 tabular-nums">
                -{formatPLN(car.fineAmount)}
              </span>
            </div>

            <button
              type="button"
              onClick={onCancel}
              className="w-full min-h-[46px] rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-3 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              Uciekaj z miejsca zdarzenia
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
