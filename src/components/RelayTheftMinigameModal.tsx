import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  Gavel,
  KeyRound,
  Lock,
  Radio,
  ShieldAlert,
  Siren,
  Timer,
  Unlock,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import { formatPLN } from '../game/catalog';
import { getTheftSuitcaseSpec, RelaySuitcaseTier, RelayTheftTarget } from '../game/engine';
import { Car2DThumbnail } from './Car2DViewer';

interface RelayTheftMinigameModalProps {
  target: RelayTheftTarget;
  playerBalance: number;
  hasSuitcasePro: boolean;
  suitcaseTier?: RelaySuitcaseTier;
  hideoutCarSlotsFree?: number;
  schoolFriendCrewUnlocked?: boolean;
  onSuccessChooseReward: (
    mode: 'sell_chop_shop' | 'keep_in_garage' | 'store_in_hideout' | 'school_friend_hideout'
  ) => void;
  onBustedChoosePenalty: (choice: 'pay_hefty_fine' | 'serve_prison') => void;
  onAbortBeforeStart: () => void;
}

const PACKET_STAGE_NAMES = [
  'Budzenie kluczyka za ścianą (125 kHz LF)',
  'Przechwyt fali zwrotnej (433 / 868 MHz RF)',
  'Mostkowanie przekaźnika Walizka #1 → Walizka #2',
  'Deszyfrowanie ramki Rolling Code / UWB',
  'Otwarcie zamka centralnego i dezaktywacja alarmu',
  'Wymuszenie zapłonu Immobilizera (START ENGINE)',
];

export const RelayTheftMinigameModal: React.FC<RelayTheftMinigameModalProps> = ({
  target,
  playerBalance,
  hasSuitcasePro,
  suitcaseTier,
  hideoutCarSlotsFree = 0,
  schoolFriendCrewUnlocked = false,
  onSuccessChooseReward,
  onBustedChoosePenalty,
  onAbortBeforeStart,
}) => {
  const { difficulty } = target;
  const activeSuitcaseSpec = getTheftSuitcaseSpec(
    suitcaseTier ?? (hasSuitcasePro ? 'mid_range' : 'none')
  );

  const [phase, setPhase] = useState<'briefing' | 'hacking' | 'victory' | 'busted'>('briefing');
  const [capturedPackets, setCapturedPackets] = useState<number>(0);
  const [cursorPct, setCursorPct] = useState<number>(15);
  const [windowStartPct, setWindowStartPct] = useState<number>(36);
  const [detectionPct, setDetectionPct] = useState<number>(0);
  const [timeLeftSec, setTimeLeftSec] = useState<number>(difficulty.timeLimitSec);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: 'ok' | 'err' | 'info';
    text: string;
  }>({
    tone: 'info',
    text: 'Zsynchronizuj impuls w zielonym oknie częstotliwości [SPACJA lub Kliknięcie]',
  });

  // Mutable refs for 60fps animation loop
  const cursorRef = useRef<number>(12);
  const dirRef = useRef<1 | -1>(1);
  const windowStartRef = useRef<number>(36);
  const windowDirRef = useRef<1 | -1>(1);
  const detectionRef = useRef<number>(0);
  const timeLeftRef = useRef<number>(difficulty.timeLimitSec);
  const capturedRef = useRef<number>(0);
  const phaseRef = useRef<'briefing' | 'hacking' | 'victory' | 'busted'>('briefing');

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const randomizeNextWindow = useCallback(
    (packetIdx: number) => {
      const margin = 8;
      const maxStart = Math.max(margin + 5, 92 - difficulty.targetWindowPct);
      // Place next target window away from current window to require real timing skill
      const nextStart =
        margin +
        ((packetIdx * 29 + Math.floor(Math.random() * 45)) %
          Math.max(10, Math.round(maxStart - margin)));
      windowStartRef.current = nextStart;
      setWindowStartPct(nextStart);
    },
    [difficulty.targetWindowPct]
  );

  const startHacking = () => {
    capturedRef.current = 0;
    detectionRef.current = 0;
    timeLeftRef.current = difficulty.timeLimitSec;
    cursorRef.current = 10;
    dirRef.current = 1;
    setCapturedPackets(0);
    setDetectionPct(0);
    setTimeLeftSec(difficulty.timeLimitSec);
    randomizeNextWindow(1);
    setFeedbackBanner({
      tone: 'info',
      text: 'Walizka #1 pod oknem domu aktywna! Złap sygnał w zielonym polu [SPACJA]',
    });
    setPhase('hacking');
  };

  // Attempt to lock the current RF signal packet
  const handleTriggerPulse = useCallback(() => {
    if (phaseRef.current !== 'hacking') return;

    const cur = cursorRef.current;
    const winStart = windowStartRef.current;
    const winEnd = winStart + difficulty.targetWindowPct;

    // Slight forgiveness tolerance of 0.8% on edges
    const isHit = cur >= winStart - 0.8 && cur <= winEnd + 0.8;

    if (isHit) {
      const nextCount = capturedRef.current + 1;
      capturedRef.current = nextCount;
      setCapturedPackets(nextCount);

      // Slight alarm relief on clean packet capture
      detectionRef.current = Math.max(0, detectionRef.current - 5);
      setDetectionPct(Math.round(detectionRef.current));

      if (nextCount >= difficulty.packetsRequired) {
        phaseRef.current = 'victory';
        setPhase('victory');
        setFeedbackBanner({
          tone: 'ok',
          text: 'ZAPŁON ODBLOKOWANY! Silnik pracuje, odjeżdżamy spod posesji!',
        });
        return;
      }

      setFeedbackBanner({
        tone: 'ok',
        text: `PAKIET ${nextCount}/${difficulty.packetsRequired} PRZECHWYCONY! (${PACKET_STAGE_NAMES[nextCount] ?? 'Kolejna ramka RF'})`,
      });
      randomizeNextWindow(nextCount + 1);
    } else {
      // Missed the target window! Alarm spikes according to car's price tier
      const nextDetection = Math.min(100, detectionRef.current + difficulty.missDetectionSpike);
      detectionRef.current = nextDetection;
      setDetectionPct(Math.round(nextDetection));

      if (nextDetection >= 100) {
        phaseRef.current = 'busted';
        setPhase('busted');
        setFeedbackBanner({
          tone: 'err',
          text: 'ALARM UWB WZWYBUDZONY! Patrol Policji zablokował wyjazd z ulicy!',
        });
        return;
      }

      setFeedbackBanner({
        tone: 'err',
        text: `BŁĄD CZĘSTOTLIWOŚCI! Kierunkowskazy mignęły — poziom alarmu +${difficulty.missDetectionSpike}%!`,
      });
    }
  }, [difficulty, randomizeNextWindow]);

  // Keyboard listener for SPACE / ENTER during hacking phase
  useEffect(() => {
    if (phase !== 'hacking') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleTriggerPulse();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleTriggerPulse]);

  // 60fps RF Oscillator + Countdown + Passive Detection Loop
  useEffect(() => {
    if (phase !== 'hacking') return;
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      // 1. Update countdown timer
      timeLeftRef.current = Math.max(0, timeLeftRef.current - dt);
      setTimeLeftSec(Number(timeLeftRef.current.toFixed(1)));

      // 2. Passive alarm creep while standing with antennas near the car
      detectionRef.current = Math.min(
        100,
        detectionRef.current + difficulty.passiveAlarmRate * dt
      );
      setDetectionPct(Math.round(detectionRef.current));

      if (timeLeftRef.current <= 0 || detectionRef.current >= 100) {
        phaseRef.current = 'busted';
        setPhase('busted');
        return;
      }

      // 3. Sweep RF signal cursor with price-scaled speed & frequency jitter
      const packetMultiplier = 1 + capturedRef.current * 0.11;
      const jitterWave =
        Math.sin(now * 0.013) * difficulty.jitterStrength * 35 +
        Math.cos(now * 0.029) * difficulty.jitterStrength * 20;
      const baseVelocity = 78 * difficulty.signalSpeed * packetMultiplier;
      const deltaCursor = (baseVelocity + jitterWave) * dt * dirRef.current;

      let nextCursor = cursorRef.current + deltaCursor;
      if (nextCursor >= 96) {
        nextCursor = 96;
        dirRef.current = -1;
      } else if (nextCursor <= 4) {
        nextCursor = 4;
        dirRef.current = 1;
      }
      cursorRef.current = nextCursor;
      setCursorPct(nextCursor);

      // 4. On Tier 3..5 cars (expensive UWB encrypted models), the target window also drifts!
      if (difficulty.tier >= 3) {
        const driftSpeed = (difficulty.tier - 2) * 11;
        let nextWin = windowStartRef.current + driftSpeed * dt * windowDirRef.current;
        const maxWin = 93 - difficulty.targetWindowPct;
        if (nextWin >= maxWin) {
          nextWin = maxWin;
          windowDirRef.current = -1;
        } else if (nextWin <= 7) {
          nextWin = 7;
          windowDirRef.current = 1;
        }
        windowStartRef.current = nextWin;
        setWindowStartPct(nextWin);
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [phase, difficulty]);

  const tierBadgeColors: Record<1 | 2 | 3 | 4 | 5, string> = {
    1: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    2: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    3: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    4: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
    5: 'bg-rose-500/25 text-rose-300 border-rose-500/50',
  };

  const canAffordVinClone = playerBalance >= difficulty.vinCloneFee;
  const vehicleRestitutionPln = Math.max(0, Math.round(target.marketValuePln));
  const finePenaltyIfPaid =
    playerBalance >= difficulty.bailLawyerCost + vehicleRestitutionPln
      ? difficulty.bailLawyerCost
      : difficulty.courtFineAmount;
  const effectiveFineIfPaid = vehicleRestitutionPln + finePenaltyIfPaid;
  const prisonCourtCosts = Math.round(difficulty.courtFineAmount * 0.35);
  const prisonTotalDue = vehicleRestitutionPln + prisonCourtCosts;

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-3 sm:p-6 overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-2xl border border-slate-800 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden my-auto">
        {/* Top Security / Police Siren Strip */}
        <div
          className={`h-1.5 w-full transition-colors ${
            phase === 'busted'
              ? 'bg-gradient-to-r from-red-600 via-blue-600 to-red-600 animate-pulse'
              : phase === 'victory'
              ? 'bg-emerald-500'
              : detectionPct >= 65
              ? 'bg-gradient-to-r from-red-500 via-amber-500 to-red-500 animate-pulse'
              : 'bg-gradient-to-r from-amber-500 via-sky-500 to-emerald-500'
          }`}
        />

        {/* Header: Target Vehicle & Price-Driven Difficulty */}
        <div className="p-4 sm:p-6 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-950/60">
          <div className="flex items-center gap-4">
            <div className="w-28 h-20 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center p-1.5 shrink-0">
              <Car2DThumbnail config={target.config} className="w-full h-full" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-amber-400 font-bold">
                  {target.district} • NOCNA AKCJA
                </span>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-md border font-bold ${
                    tierBadgeColors[difficulty.tier]
                  }`}
                >
                  Poziom trudności: {difficulty.label}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-black text-white mt-0.5">
                {target.config.brand} {target.config.modelName} ({target.year})
              </h3>
              <p className="text-xs text-slate-400">
                Wartość rynkowa auta:{' '}
                <span className="font-mono font-bold text-white">
                  {formatPLN(target.marketValuePln)}
                </span>{' '}
                · Zabezpieczenie:{' '}
                <span className="text-sky-300 font-medium">{difficulty.securitySystemName}</span>
              </p>
            </div>
          </div>

          {phase === 'briefing' && (
            <button
              type="button"
              onClick={onAbortBeforeStart}
              className="self-end sm:self-center rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              title="Wycofaj się przed akcją"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* PHASE 1: PRE-HEIST BRIEFING */}
        {phase === 'briefing' && (
          <div className="p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  Zysk z dziupli (Paser)
                </p>
                <p className="mt-1 font-mono text-xl font-black text-emerald-400">
                  +{formatPLN(difficulty.chopShopPayout)}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {activeSuitcaseSpec
                    ? `${Math.round(activeSuitcaseSpec.payoutRate * 100)}% wartości (${activeSuitcaseSpec.shortName})`
                    : '28% wartości (Własna walizka)'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  Parametry sygnału (od ceny auta)
                </p>
                <p className="mt-1 font-mono text-base font-bold text-sky-300">
                  {difficulty.packetsRequired} pakiety RF · Okno {difficulty.targetWindowPct}%
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Limit czasu: {difficulty.timeLimitSec} s · Błąd: +{difficulty.missDetectionSpike}% alarmu
                </p>
              </div>

              <div className="rounded-xl border border-rose-900/50 bg-rose-950/20 p-3.5">
                <p className="text-[11px] uppercase tracking-wider text-rose-300">
                  Ryzyko wpadki (Grzywna / Więzienie)
                </p>
                <p className="mt-1 font-mono text-base font-bold text-rose-400">
                  -{formatPLN(difficulty.courtFineAmount)} lub {difficulty.jailSentenceMonths} mies.
                </p>
                <p className="text-[11px] text-rose-300/80 mt-0.5">
                  Art. 279 KK: Duża grzywna sądowa albo Zakład Karny
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-4 space-y-2 text-xs text-slate-300">
              <div className="flex items-center gap-2 font-bold text-amber-400">
                <Radio className="w-4 h-4" />
                <span>Instrukcja przechwycenia sygnału metodą „Na Walizkę” (Relay Attack):</span>
              </div>
              <p className="leading-relaxed text-slate-300">
                {target.ownerSleepNote} Im droższy samochód, tym węższe jest zielone pasmo odbioru
                UWB, szybsza modulacja częstotliwości i więcej ramek kryptograficznych do
                złapania. Naciskaj <span className="font-mono font-bold text-white">[SPACJA]</span>{' '}
                lub przycisk <span className="font-semibold text-emerald-400">Przechwyć Pakiet</span>{' '}
                dokładnie w momencie, gdy wskaźnik fali znajduje się w zielonym oknie!
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onAbortBeforeStart}
                className="rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Odpuść ten cel
              </button>
              <button
                type="button"
                onClick={startHacking}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 px-6 py-3 text-sm font-black text-slate-950 shadow-lg cursor-pointer"
              >
                <Wifi className="w-4 h-4" />
                Rozłóż antenę pod oknem i zacznij przechwyt
              </button>
            </div>
          </div>
        )}

        {/* PHASE 2: ACTIVE KEYLESS RELAY MINIGAME */}
        {phase === 'hacking' && (
          <div className="p-5 sm:p-6 space-y-6">
            {/* Top Telemetry: Timer & Police/Alarm Detection Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Timer className="w-5 h-5 text-sky-400" />
                  <div>
                    <p className="text-[11px] text-slate-400 uppercase font-semibold">
                      Czas do patrolu / wybudzenia
                    </p>
                    <p className="text-xs text-slate-300">
                      Etap: {capturedPackets + 1} z {difficulty.packetsRequired}
                    </p>
                  </div>
                </div>
                <span
                  className={`font-mono text-2xl font-black tabular-nums ${
                    timeLeftSec <= 6 ? 'text-rose-400 animate-pulse' : 'text-white'
                  }`}
                >
                  {timeLeftSec.toFixed(1)}s
                </span>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-bold text-rose-400">
                    <Siren className="w-4 h-4" />
                    Poziom Wykrycia / Alarm UWB
                  </span>
                  <span className="font-mono font-black text-white">{detectionPct}% / 100%</span>
                </div>
                <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      detectionPct >= 75
                        ? 'bg-rose-500'
                        : detectionPct >= 45
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, detectionPct)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Cryptographic Relay Packet Progress Nodes */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-medium">
                  Aktualna operacja:{' '}
                  <strong className="text-white">
                    {PACKET_STAGE_NAMES[capturedPackets] ?? 'Deszyfrowanie Immobilizera'}
                  </strong>
                </span>
                <span className="font-mono text-emerald-400 font-bold">
                  {capturedPackets}/{difficulty.packetsRequired} pakietów RF
                </span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {Array.from({ length: difficulty.packetsRequired }).map((_, idx) => {
                  const done = idx < capturedPackets;
                  const active = idx === capturedPackets;
                  return (
                    <div
                      key={idx}
                      className={`rounded-xl border px-3 py-2 flex items-center justify-between text-xs font-mono font-bold transition-all ${
                        done
                          ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
                          : active
                          ? 'border-amber-400 bg-amber-500/15 text-amber-300 shadow'
                          : 'border-slate-800 bg-slate-950 text-slate-500'
                      }`}
                    >
                      <span>PKT #{idx + 1}</span>
                      {done ? (
                        <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Main RF Spectrum Scanner Bar */}
            <div className="rounded-2xl border border-slate-700 bg-slate-950 p-5 space-y-4 shadow-inner">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-sky-400 flex items-center gap-1.5">
                  <Radio className="w-4 h-4 animate-pulse" />
                  ANALIZATOR WIDMA SDR (868.35 MHz / UWB)
                </span>
                <span className="text-slate-400">
                  Szerokość okna: <strong className="text-emerald-400">{difficulty.targetWindowPct}%</strong>
                </span>
              </div>

              {/* Oscilloscope Track */}
              <div className="relative h-16 w-full rounded-xl bg-slate-900 border border-slate-800 overflow-hidden select-none">
                {/* Grid lines */}
                <div className="absolute inset-0 flex justify-between px-4 pointer-events-none opacity-20">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div key={i} className="h-full w-px bg-slate-500" />
                  ))}
                </div>

                {/* Green Target Reception Window */}
                <div
                  className="absolute top-0 bottom-0 bg-emerald-500/30 border-x-2 border-emerald-400 flex items-center justify-center transition-none"
                  style={{
                    left: `${windowStartPct}%`,
                    width: `${difficulty.targetWindowPct}%`,
                  }}
                >
                  <div className="text-[10px] font-mono font-black text-emerald-200 uppercase tracking-tighter drop-shadow">
                    STREFA RF
                  </div>
                </div>

                {/* Sweeping RF Carrier Wave Cursor */}
                <div
                  className="absolute top-0 bottom-0 w-1.5 -ml-0.5 bg-amber-400 shadow-[0_0_16px_#fbbf24] transition-none flex flex-col items-center justify-between py-0.5"
                  style={{ left: `${cursorPct}%` }}
                >
                  <div className="w-3 h-3 rounded-full bg-white border-2 border-amber-400" />
                  <div className="w-3 h-3 rounded-full bg-white border-2 border-amber-400" />
                </div>
              </div>

              {/* Live Feedback Banner */}
              <div
                className={`rounded-xl px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border ${
                  feedbackBanner.tone === 'ok'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : feedbackBanner.tone === 'err'
                    ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                    : 'bg-slate-900 border-slate-800 text-slate-300'
                }`}
              >
                <Zap className="w-4 h-4 shrink-0" />
                <span>{feedbackBanner.text}</span>
              </div>

              {/* Big Trigger Button */}
              <button
                type="button"
                onClick={handleTriggerPulse}
                className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 active:scale-[0.99] py-4 text-base font-black text-slate-950 shadow-xl transition-transform cursor-pointer flex items-center justify-center gap-2"
              >
                <KeyRound className="w-5 h-5" />
                PRZECHWYĆ PAKIET SYGNAŁU [SPACJA / KLIKNIJ]
              </button>
            </div>
          </div>
        )}

        {/* PHASE 3A: VICTORY — CAR STOLEN SUCCESSFULLY */}
        {phase === 'victory' && (
          <div className="p-5 sm:p-6 space-y-5">
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4 flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-base font-black text-emerald-300">
                  Silnik uruchomiony! Odjechałeś {target.config.brand} {target.config.modelName} spod posesji!
                </h4>
                <p className="text-xs text-slate-300 mt-1">
                  Wszystkie {difficulty.packetsRequired} pakiety systemu{' '}
                  <span className="font-semibold text-white">{difficulty.securitySystemName}</span>{' '}
                  zostały zmostkowane. Wybierz, co robisz ze skradzionym pojazdem:
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Option 1: Sell immediately to Chop Shop / Paser */}
              <div className="rounded-xl border border-emerald-500/40 bg-slate-950 p-4 flex flex-col justify-between space-y-4">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                    Szybka Gotówka Bez Śladu
                  </span>
                  <h5 className="text-base font-bold text-white mt-2">
                    Oddaj auto paserowi („Dziupla pod Wołominem”)
                  </h5>
                  <p className="text-xs text-slate-400 mt-1">
                    Paser rozbiera auto na części lub wywozi za granicę i wypłaca Ci od ręki czystą
                    gotówkę.
                  </p>
                  <p className="mt-3 font-mono text-2xl font-black text-emerald-400">
                    +{formatPLN(difficulty.chopShopPayout)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSuccessChooseReward('sell_chop_shop')}
                  className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 py-3 text-xs sm:text-sm font-black text-slate-950 cursor-pointer"
                >
                  Odbierz +{formatPLN(difficulty.chopShopPayout)} z dziupli
                </button>
              </div>

              {/* Option 2: Clone VIN and keep in player's 2D Garage */}
              <div className="rounded-xl border border-sky-500/40 bg-slate-950 p-4 flex flex-col justify-between space-y-4">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold">
                    Legalizacja do Twojego Garażu 2D
                  </span>
                  <h5 className="text-base font-bold text-white mt-2">
                    Przebij numery VIN i zatrzymaj auto dla siebie
                  </h5>
                  <p className="text-xs text-slate-400 mt-1">
                    Elektronik w dziupli koduje nowy kluczyk, przebija blachy i wstawia{' '}
                    <strong>
                      {target.config.brand} {target.config.modelName}
                    </strong>{' '}
                    do Twojego Garażu 2D.
                  </p>
                  <p className="mt-3 font-mono text-base font-bold text-sky-300">
                    Koszt legalizacji VIN: -{formatPLN(difficulty.vinCloneFee)}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!canAffordVinClone}
                  onClick={() => onSuccessChooseReward('keep_in_garage')}
                  className={`w-full rounded-xl py-3 text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 ${
                    canAffordVinClone
                      ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Car className="w-4 h-4" />
                  {canAffordVinClone
                    ? `Przebij VIN (-${formatPLN(difficulty.vinCloneFee)}) i wstaw do Garażu`
                    : `Brak środków na przebicie VIN (${formatPLN(difficulty.vinCloneFee)})`}
                </button>
              </div>
            </div>

            {schoolFriendCrewUnlocked &&
              (() => {
                const friendCut20 = Math.round((difficulty.chopShopPayout * 0.2) / 10) * 10;
                const playerShare80 = Math.max(500, difficulty.chopShopPayout - friendCut20);
                return (
                  <div className="rounded-xl border-2 border-emerald-400/70 bg-emerald-950/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/25 text-emerald-200 font-bold">
                        Wspólnik ze Szkoły (Kacper „Kapi”) · -50% Ryzyka Wpadki
                      </span>
                      <h5 className="text-sm font-bold text-white mt-1">
                        🤝 Przekaż auto Kapiemu — odstawia do dziupli i wypłaca 80% gotówki od ręki (+{formatPLN(playerShare80)})
                      </h5>
                      <p className="text-xs text-slate-300">
                        Kolega ze szkoły bierze 20% prowizji (-{formatPLN(friendCut20)}), sam odwozi skradziony wóz do dziupli, wypłaca Ci gotówkę do portfela i zmniejsza ryzyko namierzenia przez policję o połowę (-50%).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSuccessChooseReward('school_friend_hideout')}
                      className="rounded-xl bg-emerald-500 hover:bg-emerald-400 px-4 py-3 text-xs font-black text-slate-950 cursor-pointer shrink-0"
                    >
                      Wezwij Kapiego (+{formatPLN(playerShare80)} w gotówce)
                    </button>
                  </div>
                );
              })()}

            {hideoutCarSlotsFree > 0 && (
              <div className="rounded-xl border border-amber-500/50 bg-amber-950/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                    Twoja Dziupla Poza Miastem · 0 zł opłat
                  </span>
                  <h5 className="text-sm font-bold text-white mt-1.5">
                    🏚️ Schowaj auto w swojej Dziupli poza miastem (wolne miejsca: {hideoutCarSlotsFree})
                  </h5>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Odstaw skradziony pojazd prosto do swojego ukrytego garażu za miastem bez płacenia za przebicie VIN.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSuccessChooseReward('store_in_hideout')}
                  className="rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-3 text-xs font-black text-slate-950 cursor-pointer shrink-0"
                >
                  Schowaj w Dziupli (0 zł)
                </button>
              </div>
            )}
          </div>
        )}

        {/* PHASE 3B: BUSTED — POLICE ARREST, HEAVY FINE OR PRISON */}
        {phase === 'busted' && (
          <div className="p-5 sm:p-6 space-y-5">
            <div className="rounded-xl border border-rose-500/60 bg-rose-950/40 p-4 flex items-start gap-3">
              <ShieldAlert className="w-7 h-7 text-rose-400 shrink-0 mt-0.5 animate-bounce" />
              <div>
                <h4 className="text-base sm:text-lg font-black text-rose-300">
                  WPADKA NA GORĄCYM UCZYNKU! Zostałeś zatrzymany przez Policję!
                </h4>
                <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                  System zabezpieczeń{' '}
                  <span className="font-semibold text-white">{difficulty.securitySystemName}</span>{' '}
                  w {target.config.brand} {target.config.modelName} (wartość{' '}
                  {formatPLN(target.marketValuePln)}) uruchomił alarm i namierzył przekaźnik. Radiowóz
                  zajechał Ci drogę na wyjeździe z posesji ({target.district}). Prokurator stawia
                  zarzut z Art. 279 § 1 KK (kradzież z włamaniem).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Penalty Choice 1: Pay Restitution (Vehicle Value) + Hefty Fine & Defense Lawyer */}
              <div className="rounded-xl border border-amber-500/50 bg-slate-950 p-4 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                      Wyrok Wolnościowy + Zadośćuczynienie i Grzywna
                    </span>
                    <Gavel className="w-4 h-4 text-amber-400" />
                  </div>
                  <h5 className="text-base font-bold text-white">
                    Zapłać zadośćuczynienie poszkodowanej i grzywnę
                  </h5>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Po rozpoznaniu sprawcy sąd zasądza pełne zadośćuczynienie poszkodowanej
                    (wartość pojazdu) oraz karę grzywny i koszty obrony zamiast więzienia. Tracisz
                    walizkę, dostajesz wpis do KRK (-35 BIK), ale wychodzisz po 48h.
                  </p>
                  <div className="rounded-lg border border-amber-500/30 bg-amber-950/25 p-2.5 space-y-1 text-xs">
                    <div className="flex items-center justify-between text-slate-300">
                      <span>Zadośćuczynienie (wartość pojazdu):</span>
                      <span className="font-mono font-bold text-white">
                        {formatPLN(vehicleRestitutionPln)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span>+ Kara grzywny i obrona:</span>
                      <span className="font-mono font-bold text-white">
                        {formatPLN(finePenaltyIfPaid)}
                      </span>
                    </div>
                    <div className="border-t border-amber-500/30 pt-1 flex items-center justify-between">
                      <span className="text-[11px] font-bold text-amber-300">Łącznie do zapłaty:</span>
                      <span className="font-mono text-xl font-black text-amber-400">
                        -{formatPLN(effectiveFineIfPaid)}
                      </span>
                    </div>
                  </div>
                  {playerBalance < effectiveFineIfPaid && (
                    <p className="text-[11px] text-rose-400 mt-0.5">
                      Uwaga: Twoje saldo ({formatPLN(playerBalance)}) nie pokrywa całości — kwota
                      trafi do spłaty w mObywatelu jako nieopłacona grzywna!
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onBustedChoosePenalty('pay_hefty_fine')}
                  className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 py-3 text-xs sm:text-sm font-black text-slate-950 cursor-pointer"
                >
                  Zapłać -{formatPLN(effectiveFineIfPaid)} (Uniknij odsiadki)
                </button>
              </div>

              {/* Penalty Choice 2: Serve Prison Sentence in Zakład Karny + Post-Release Restitution */}
              <div className="rounded-xl border border-rose-500/50 bg-slate-950 p-4 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold">
                      Zakład Karny · Bezwzględna Odsiadka
                    </span>
                    <AlertTriangle className="w-4 h-4 text-rose-400" />
                  </div>
                  <h5 className="text-base font-bold text-white">
                    Idź do więzienia ({difficulty.jailSentenceMonths} mies. odsiadki)
                  </h5>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Trafiasz do Zakładu Karnego na{' '}
                    <strong className="text-white">
                      {difficulty.jailSentenceMonths} mies. ({difficulty.jailSentenceMonths * 30} dni)
                    </strong>
                    . Tracisz legalną pracę na etacie, BIK spada o -60 pkt, a po wyjściu sąd
                    nakłada obowiązek spłaty zadośćuczynienia poszkodowanej (wartość pojazdu) i
                    grzywny.
                  </p>
                  <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 p-2.5 space-y-1 text-xs">
                    <div className="flex items-center justify-between text-slate-300">
                      <span>Zadośćuczynienie (wartość pojazdu):</span>
                      <span className="font-mono font-bold text-white">
                        {formatPLN(vehicleRestitutionPln)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span>+ Kara grzywny / koszty sądowe:</span>
                      <span className="font-mono font-bold text-white">
                        {formatPLN(prisonCourtCosts)}
                      </span>
                    </div>
                    <div className="border-t border-rose-500/30 pt-1 flex items-center justify-between">
                      <span className="text-[11px] font-bold text-rose-300">Wyrok i dług po wyjściu:</span>
                      <span className="font-mono text-base font-black text-rose-400">
                        {difficulty.jailSentenceMonths} mies. + -{formatPLN(prisonTotalDue)}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onBustedChoosePenalty('serve_prison')}
                  className="w-full rounded-xl bg-rose-600 hover:bg-rose-500 py-3 text-xs sm:text-sm font-black text-white cursor-pointer"
                >
                  Odsiedź wyrok ({difficulty.jailSentenceMonths} mies. w Zakładzie Karnym)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
