import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpDown,
  ArrowUpFromLine,
  Bomb,
  CircleDot,
  Crown,
  Dices,
  Flame,
  Gauge,
  Grid3X3,
  History,
  Lock,
  Play,
  Rocket,
  RotateCw,
  Spade,
  Sparkles,
  Square,
  Triangle,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react';
import { formatGameTime, formatPLN, formatShortDatePL, getExactAge } from '../game/catalog';
import { randomInt, RED_NUMBERS, roundPLN } from '../game/casinoMath';
import {
  dropPlinkoWithRiskMath,
  playCasinoOutcomeSfx,
  playCasinoSfx,
  PLINKO_BUCKET_PROBS_PCT,
  PLINKO_RISK_BUCKETS,
  PlinkoRiskLevel,
} from '../game/casinoGamesMath';
import {
  depositCashToCasino,
  depositToCasino,
  getCasinoCashTurnoverStatus,
  recordCasinoRound,
  withdrawFromCasino,
} from '../game/engine';
import { ActiveTab, SaveGame } from '../game/types';
import {
  CasinoDiceGame,
  CasinoSpeedMode,
  CasinoSubgameProps,
  getCasinoDelay,
} from './casino/CasinoDiceGame';
import {
  CasinoBlackjackGame,
  CasinoCrashGame,
  CasinoMinesGame,
} from './casino/CasinoTableGames';
import {
  CasinoBaccaratGame,
  CasinoHiLoGame,
  CasinoKenoGame,
  CasinoSlotsGame,
  CasinoVideoPokerGame,
  CasinoWheelGame,
} from './casino/CasinoNewGames';

interface CasinoViewProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onNavigate: (tab: ActiveTab) => void;
  inCasinoBuilding?: boolean;
}

type CasinoGameTab =
  | 'dice'
  | 'blackjack'
  | 'roulette'
  | 'baccarat'
  | 'videopoker'
  | 'hilo'
  | 'slots'
  | 'wheel'
  | 'keno'
  | 'mines'
  | 'crash'
  | 'plinko';

const STAKE_CHIPS = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 5000] as const;

// ============================================================================
// RULETKA (EUROPEJSKA 37 · FRANCUSKA LA PARTAGE · AMERYKAŃSKA 38 Z 00)
// ============================================================================

type RouletteTableVariant = 'european' | 'french' | 'american';

type SimpleRouletteBet =
  | 'red'
  | 'black'
  | 'even'
  | 'odd'
  | 'low'
  | 'high'
  | 'dozen1'
  | 'dozen2'
  | 'dozen3'
  | 'col1'
  | 'col2'
  | 'col3'
  | 'number';

const EUROPEAN_WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14,
  31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

const AMERICAN_WHEEL_ORDER = [
  0, 28, 9, 26, 30, 11, 7, 20, 32, 17, 5, 22, 34, 15, 3, 24, 36, 13, 1, -1, 27, 10, 25, 29, 12, 8,
  19, 31, 18, 6, 21, 33, 16, 4, 23, 35, 14, 2,
];

function getPocketColor(n: number): 'green' | 'red' | 'black' {
  if (n <= 0) return 'green';
  return RED_NUMBERS.has(n) ? 'red' : 'black';
}

function formatPocketLabel(n: number): string {
  return n === -1 ? '00' : String(n);
}

const CasinoRouletteGame: React.FC<CasinoSubgameProps> = ({
  casinoBalance,
  stake,
  muted,
  speedMode = 'normal',
  onChangeSpeedMode,
  onRoundComplete,
}) => {
  const [variant, setVariant] = useState<RouletteTableVariant>('european');
  const [betType, setBetType] = useState<SimpleRouletteBet>('red');
  const [pickedNumber, setPickedNumber] = useState<number>(7);
  const [spinning, setSpinning] = useState(false);
  const [displayPocket, setDisplayPocket] = useState<number>(0);
  const [history, setHistory] = useState<number[]>([17, 32, 0, 8, 23, 11]);
  const [lastOutcome, setLastOutcome] = useState<{
    num: number;
    won: boolean;
    laPartage: boolean;
    payout: number;
    mult: number;
  } | null>(null);
  const [autoSpinCount, setAutoSpinCount] = useState<number | 'inf'>(10);
  const [autoSpinActive, setAutoSpinActive] = useState(false);
  const [autoRemaining, setAutoRemaining] = useState(0);
  const [autoSpinsDone, setAutoSpinsDone] = useState(0);
  const [autoNotice, setAutoNotice] = useState('');

  const timersRef = useRef<number[]>([]);
  const handleSpinRef = useRef<() => void>(() => {});
  const autoSpinActiveRef = useRef(false);
  autoSpinActiveRef.current = autoSpinActive;

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) {
        window.clearTimeout(id);
        window.clearInterval(id);
      }
      timersRef.current = [];
    };
  }, []);

  const wheelOrder = variant === 'american' ? AMERICAN_WHEEL_ORDER : EUROPEAN_WHEEL_ORDER;
  const totalPockets = wheelOrder.length;
  const evenChancePct = ((18 / totalPockets) * 100).toFixed(2);
  const dozenChancePct = ((12 / totalPockets) * 100).toFixed(2);
  const straightChancePct = ((1 / totalPockets) * 100).toFixed(2);

  const canSpin = !spinning && stake > 0 && stake <= casinoBalance;

  const currentMultiplier =
    betType === 'number'
      ? 36
      : betType.startsWith('dozen') || betType.startsWith('col')
      ? 3
      : 2;

  const handleSpin = () => {
    if (!canSpin) return;
    setSpinning(true);
    playCasinoSfx('dice', muted);

    const wager = stake;
    const lockedBet = betType;
    const lockedNum = pickedNumber;
    const lockedVariant = variant;
    const activeWheel = lockedVariant === 'american' ? AMERICAN_WHEEL_ORDER : EUROPEAN_WHEEL_ORDER;

    let idx = randomInt(0, activeWheel.length - 1);
    const interval = window.setInterval(() => {
      idx = (idx + 1) % activeWheel.length;
      setDisplayPocket(activeWheel[idx]);
    }, speedMode === 'turbo' ? 20 : 48);
    timersRef.current.push(interval);

    const timeout = window.setTimeout(() => {
      window.clearInterval(interval);
      const drawn = activeWheel[randomInt(0, activeWheel.length - 1)];
      const color = getPocketColor(drawn);

      const isEvenMoney =
        lockedBet === 'red' ||
        lockedBet === 'black' ||
        lockedBet === 'even' ||
        lockedBet === 'odd' ||
        lockedBet === 'low' ||
        lockedBet === 'high';

      let mult = 0;
      let laPartage = false;
      if (lockedVariant === 'french' && drawn === 0 && isEvenMoney) {
        mult = 0.5;
        laPartage = true;
      } else if (lockedBet === 'red' && color === 'red') mult = 2;
      else if (lockedBet === 'black' && color === 'black') mult = 2;
      else if (lockedBet === 'even' && drawn > 0 && drawn % 2 === 0) mult = 2;
      else if (lockedBet === 'odd' && drawn > 0 && drawn % 2 === 1) mult = 2;
      else if (lockedBet === 'low' && drawn >= 1 && drawn <= 18) mult = 2;
      else if (lockedBet === 'high' && drawn >= 19 && drawn <= 36) mult = 2;
      else if (lockedBet === 'dozen1' && drawn >= 1 && drawn <= 12) mult = 3;
      else if (lockedBet === 'dozen2' && drawn >= 13 && drawn <= 24) mult = 3;
      else if (lockedBet === 'dozen3' && drawn >= 25 && drawn <= 36) mult = 3;
      else if (lockedBet === 'col1' && drawn > 0 && drawn % 3 === 1) mult = 3;
      else if (lockedBet === 'col2' && drawn > 0 && drawn % 3 === 2) mult = 3;
      else if (lockedBet === 'col3' && drawn > 0 && drawn % 3 === 0) mult = 3;
      else if (lockedBet === 'number' && drawn === lockedNum) mult = 36;

      const payout = mult > 0 ? roundPLN(wager * mult) : 0;
      const won = mult >= 1;
      const colorPl = color === 'green' ? 'zielone' : color === 'red' ? 'czerwone' : 'czarne';
      const pocketLabel = formatPocketLabel(drawn);

      setDisplayPocket(drawn);
      if (autoSpinActiveRef.current && won && mult >= 15) {
        setAutoSpinActive(false);
        setAutoRemaining(0);
        setAutoNotice(
          `Zatrzymano auto-obrót po bardzo dużej wygranej: ${formatPLN(payout)} (${mult}x)!`
        );
      }
      setSpinning(false);
      setLastOutcome({ num: drawn, won, laPartage, payout, mult });
      setHistory((prev) => [drawn, ...prev].slice(0, 12));
      playCasinoOutcomeSfx(payout, wager, muted, { isWin: laPartage || won });

      const title =
        lockedVariant === 'french'
          ? 'Ruletka Francuska (La Partage)'
          : lockedVariant === 'american'
          ? 'Ruletka Amerykańska (00)'
          : 'Ruletka Europejska';

      onRoundComplete({
        gameTitle: title,
        cost: wager,
        payout,
        detail: `${title}: wypadło ${pocketLabel} (${colorPl})${
          laPartage ? ' · La Partage zwrot 50%' : won ? ` · wygrana ${mult}x` : ''
        }`,
        isWin: won,
      });
    }, getCasinoDelay(460, speedMode));
    timersRef.current.push(timeout);
  };

  handleSpinRef.current = handleSpin;

  useEffect(() => {
    if (!autoSpinActive || spinning) return;
    if (autoRemaining === 0 || stake <= 0 || stake > casinoBalance) {
      setAutoSpinActive(false);
      setAutoRemaining(0);
      setAutoNotice(
        autoRemaining === 0
          ? `Zakończono auto-obrót (${autoSpinsDone} obrotów).`
          : 'Zatrzymano auto-obrót — brak środków na kolejny obrót.'
      );
      return;
    }
    const pauseMs =
      autoSpinsDone === 0 ? 15 : speedMode === 'turbo' ? 35 : speedMode === 'fast' ? 95 : 190;
    const tid = window.setTimeout(() => {
      setAutoRemaining((prev) => (prev > 0 ? prev - 1 : prev));
      setAutoSpinsDone((prev) => prev + 1);
      handleSpinRef.current();
    }, pauseMs);
    return () => window.clearTimeout(tid);
  }, [autoSpinActive, spinning, autoRemaining, autoSpinsDone, stake, casinoBalance, speedMode]);

  const pocketColor = getPocketColor(displayPocket);
  const wheelIdxRaw = wheelOrder.indexOf(displayPocket);
  const wheelIdx = wheelIdxRaw >= 0 ? wheelIdxRaw : 0;
  const wheelNeighbors = [-2, -1, 0, 1, 2].map(
    (offset) => wheelOrder[(wheelIdx + offset + wheelOrder.length) % wheelOrder.length]
  );

  return (
    <div className="space-y-4">
      {/* Roulette Variant Selector */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="inline-flex rounded-xl bg-[#0D1524] border border-slate-800 p-1 flex-wrap">
          {(
            [
              { id: 'european', label: 'Europejska (37 · RTP 97,3%)' },
              { id: 'french', label: 'Francuska La Partage (98,65%)' },
              { id: 'american', label: 'Amerykańska 00 (38 · 94,7%)' },
            ] as const
          ).map((v) => (
            <button
              key={v.id}
              type="button"
              disabled={spinning}
              onClick={() => {
                playCasinoSfx('click', muted);
                setVariant(v.id);
                if (v.id !== 'american' && pickedNumber === -1) setPickedNumber(0);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                variant === v.id
                  ? 'bg-[#0F4C35] text-amber-200 border border-emerald-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* Felt Wheel Stage */}
      <div className="relative rounded-2xl bg-[#0E4430] border-2 border-emerald-900/90 p-4 sm:p-5 overflow-hidden">
        <div className="pointer-events-none absolute inset-2 rounded-xl border border-amber-300/15" />

        {/* Recent spins */}
        <div className="relative z-10 flex items-center gap-1.5 overflow-x-auto pb-2 mb-3">
          <span className="text-[11px] uppercase tracking-wider text-emerald-200/60 shrink-0 mr-1">
            Ostatnie:
          </span>
          {history.map((n, i) => {
            const c = getPocketColor(n);
            return (
              <span
                key={i}
                className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold font-mono tabular-nums shrink-0 border ${
                  c === 'green'
                    ? 'bg-emerald-600 border-emerald-300 text-white'
                    : c === 'red'
                    ? 'bg-rose-700 border-rose-400/60 text-white'
                    : 'bg-slate-950 border-slate-600 text-slate-100'
                }`}
              >
                {formatPocketLabel(n)}
              </span>
            );
          })}
        </div>

        {/* Wheel Strip */}
        <div className="relative z-10 flex flex-col items-center py-2">
          <div className="text-amber-300 text-xs font-bold mb-1">▼</div>
          <div className="flex items-center justify-center gap-1.5 sm:gap-2">
            {wheelNeighbors.map((n, idx) => {
              const c = getPocketColor(n);
              const isCenter = idx === 2;
              return (
                <div
                  key={`${n}-${idx}`}
                  className={`flex items-center justify-center font-mono tabular-nums font-black rounded-xl border-2 transition-all ${
                    isCenter
                      ? 'w-16 h-16 sm:w-20 sm:h-20 text-2xl sm:text-3xl border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.3)] scale-105'
                      : 'w-11 h-12 sm:w-12 sm:h-14 text-sm sm:text-base opacity-70 border-slate-700/80'
                  } ${
                    c === 'green'
                      ? 'bg-emerald-600 text-white'
                      : c === 'red'
                      ? 'bg-rose-700 text-white'
                      : 'bg-slate-950 text-white'
                  }`}
                >
                  {formatPocketLabel(n)}
                </div>
              );
            })}
          </div>

          <div className="min-h-[24px] mt-3 text-sm font-semibold">
            {spinning ? (
              <span className="text-emerald-200">Koło się kręci...</span>
            ) : lastOutcome ? (
              lastOutcome.laPartage ? (
                <span className="text-sky-200 font-mono tabular-nums">
                  Wypadło 0 (zielone) · La Partage zwraca 50% ({formatPLN(lastOutcome.payout)})
                </span>
              ) : lastOutcome.won ? (
                <span className="text-amber-300 font-mono tabular-nums">
                  Wypadło {formatPocketLabel(lastOutcome.num)} ({pocketColor === 'green' ? 'zielone' : pocketColor === 'red' ? 'czerwone' : 'czarne'}) · Wygrana +{formatPLN(lastOutcome.payout)} ({lastOutcome.mult}x)
                </span>
              ) : (
                <span className="text-rose-200 font-mono tabular-nums">
                  Wypadło {formatPocketLabel(lastOutcome.num)} ({pocketColor === 'green' ? 'zielone' : pocketColor === 'red' ? 'czerwone' : 'czarne'}) · Brak trafienia
                </span>
              )
            ) : (
              <span className="text-xs text-emerald-100/75">
                Szanse: Proste {evenChancePct}% (2x) · Tuziny/Kolumny {dozenChancePct}% (3x) · Numer {straightChancePct}% (36x)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Outside Bets */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {(
          [
            { id: 'red', label: 'Czerwone', mult: '2x', prob: evenChancePct, accent: 'bg-rose-600' },
            { id: 'black', label: 'Czarne', mult: '2x', prob: evenChancePct, accent: 'bg-slate-950 border border-slate-600' },
            { id: 'even', label: 'Parzyste', mult: '2x', prob: evenChancePct, accent: '' },
            { id: 'odd', label: 'Nieparzyste', mult: '2x', prob: evenChancePct, accent: '' },
            { id: 'low', label: '1 – 18', mult: '2x', prob: evenChancePct, accent: '' },
            { id: 'high', label: '19 – 36', mult: '2x', prob: evenChancePct, accent: '' },
            { id: 'dozen1', label: 'Tuzin 1–12', mult: '3x', prob: dozenChancePct, accent: '' },
            { id: 'dozen2', label: 'Tuzin 13–24', mult: '3x', prob: dozenChancePct, accent: '' },
            { id: 'dozen3', label: 'Tuzin 25–36', mult: '3x', prob: dozenChancePct, accent: '' },
            { id: 'col1', label: 'Kolumna 1 (1,4..34)', mult: '3x', prob: dozenChancePct, accent: '' },
            { id: 'col2', label: 'Kolumna 2 (2,5..35)', mult: '3x', prob: dozenChancePct, accent: '' },
            { id: 'col3', label: 'Kolumna 3 (3,6..36)', mult: '3x', prob: dozenChancePct, accent: '' },
          ] as const
        ).map((b) => {
          const active = betType === b.id;
          return (
            <button
              key={b.id}
              type="button"
              disabled={spinning}
              onClick={() => {
                playCasinoSfx('click', muted);
                setBetType(b.id);
              }}
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-1 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#162538] border-amber-400 text-white'
                  : 'bg-[#111928] border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                {b.accent && <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${b.accent}`} />}
                <span className="truncate">{b.label}</span>
              </span>
              <span className="font-mono tabular-nums text-emerald-400 shrink-0 text-[11px]">
                {b.mult} ({b.prob}%)
              </span>
            </button>
          );
        })}
      </div>

      {/* Straight Number Board (0, 00 in American, 1-36) */}
      <div className="rounded-xl bg-[#111928] border border-slate-800 p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-slate-300">
            Dokładny numer ({variant === 'american' ? '0, 00, 1–36' : '0–36'}) · szansa {straightChancePct}%
          </span>
          <span className="text-xs font-mono text-amber-300 font-bold">36x</span>
        </div>
        <div className="grid grid-cols-7 sm:grid-cols-13 gap-1">
          {[...(variant === 'american' ? [0, -1] : [0]), ...Array.from({ length: 36 }, (_, i) => i + 1)].map((n) => {
            const c = getPocketColor(n);
            const active = betType === 'number' && pickedNumber === n;
            return (
              <button
                key={n}
                type="button"
                disabled={spinning}
                onClick={() => {
                  playCasinoSfx('click', muted);
                  setBetType('number');
                  setPickedNumber(n);
                }}
                className={`h-8 rounded text-xs font-bold font-mono tabular-nums border transition-all cursor-pointer ${
                  active
                    ? 'ring-2 ring-amber-300 border-amber-300 scale-105 z-10'
                    : 'border-slate-800 hover:border-slate-500'
                } ${
                  c === 'green'
                    ? 'bg-emerald-700 text-white'
                    : c === 'red'
                    ? 'bg-rose-800/90 text-white'
                    : 'bg-slate-900 text-slate-200'
                }`}
              >
                {formatPocketLabel(n)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          disabled={!canSpin || autoSpinActive}
          onClick={() => {
            setAutoNotice('');
            handleSpin();
          }}
          className="flex-1 min-h-[50px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm sm:text-base transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <CircleDot className="w-5 h-5" />
          {spinning
            ? 'Losowanie numeru...'
            : !canSpin
            ? 'Za mało środków w kasynie'
            : `Zakręć ruletką · ${formatPLN(stake)} (do wygrania ${formatPLN(roundPLN(stake * currentMultiplier))})`}
        </button>

        {autoSpinActive ? (
          <button
            type="button"
            onClick={() => {
              setAutoSpinActive(false);
              setAutoRemaining(0);
              setAutoNotice(`Zatrzymano auto-obrót po ${autoSpinsDone} obrotach.`);
            }}
            className="sm:w-52 min-h-[50px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 px-3 cursor-pointer animate-pulse"
          >
            <Square className="w-4 h-4 fill-current" />
            STOP ({autoRemaining < 0 ? `∞ · #${autoSpinsDone}` : `zostało ${autoRemaining}`})
          </button>
        ) : (
          <button
            type="button"
            disabled={!canSpin}
            onClick={() => {
              setAutoNotice('');
              setAutoSpinsDone(0);
              setAutoRemaining(autoSpinCount === 'inf' ? -1 : autoSpinCount);
              setAutoSpinActive(true);
            }}
            className="sm:w-52 min-h-[50px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-extrabold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 px-3 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Auto-obrót ({autoSpinCount === 'inf' ? '∞' : `${autoSpinCount}x`})
          </button>
        )}
      </div>

      {/* Auto-spin & speed controls */}
      <div className="rounded-xl bg-[#0D1626] border border-slate-800 px-3 py-2 space-y-1.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-[11px] font-bold text-slate-400 mr-1">Auto:</span>
            {([10, 25, 50, 'inf'] as const).map((cnt) => (
              <button
                key={String(cnt)}
                type="button"
                disabled={autoSpinActive}
                onClick={() => setAutoSpinCount(cnt)}
                className={`px-2 py-1 rounded-md text-[11px] font-mono font-bold border transition-colors cursor-pointer disabled:opacity-50 ${
                  autoSpinCount === cnt
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-[#121D32] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cnt === 'inf' ? '∞' : `${cnt}x`}
              </button>
            ))}
          </div>
          {onChangeSpeedMode && (
            <div className="flex items-center gap-1">
              <Gauge className="w-3.5 h-3.5 text-amber-300 mr-0.5" />
              {(['normal', 'fast', 'turbo'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChangeSpeedMode(m)}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                    speedMode === m
                      ? 'bg-amber-400 border-amber-300 text-slate-950'
                      : 'bg-[#121D32] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m === 'normal' ? '1x' : m === 'fast' ? '2x' : '⚡ Turbo'}
                </button>
              ))}
            </div>
          )}
        </div>
        {(autoSpinActive || autoNotice) && (
          <div className={`text-[11px] font-mono font-bold ${autoSpinActive ? 'text-emerald-300' : 'text-amber-300'}`}>
            {autoSpinActive
              ? `Auto aktywne · wykonano ${autoSpinsDone} obr.${autoRemaining > 0 ? ` (zostało ${autoRemaining})` : ''} · zatrzymuje automatycznie przy ≥15x`
              : autoNotice}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// PLINKO (10 rzędów · 3 poziomy ryzyka)
// ============================================================================

const CasinoPlinkoGame: React.FC<CasinoSubgameProps> = ({
  casinoBalance,
  stake,
  muted,
  speedMode = 'normal',
  onRoundComplete,
}) => {
  const [risk, setRisk] = useState<PlinkoRiskLevel>('medium');
  const [dropping, setDropping] = useState(false);
  const [ballPos, setBallPos] = useState<{ row: number; rights: number } | null>(null);
  const [landedBucket, setLandedBucket] = useState<number | null>(null);
  const [lastDrop, setLastDrop] = useState<{ mult: number; payout: number; net: number } | null>(
    null
  );
  const [history, setHistory] = useState<number[]>([]);

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
      timersRef.current = [];
    };
  }, []);

  const buckets = PLINKO_RISK_BUCKETS[risk];
  const canDrop = !dropping && stake > 0 && stake <= casinoBalance;

  const handleDrop = () => {
    if (!canDrop) return;
    setDropping(true);
    setLandedBucket(null);
    playCasinoSfx('click', muted);

    const wager = stake;
    const lockedRisk = risk;
    const res = dropPlinkoWithRiskMath(wager, lockedRisk);

    let rightsSoFar = 0;
    setBallPos({ row: 0, rights: 0 });

    const stepDelayMs = speedMode === 'turbo' ? 5 : speedMode === 'fast' ? 16 : 36;
    res.path.forEach((step, idx) => {
      const tid = window.setTimeout(() => {
        rightsSoFar += step;
        setBallPos({ row: idx + 1, rights: rightsSoFar });
      }, (idx + 1) * stepDelayMs);
      timersRef.current.push(tid);
    });

    const endTid = window.setTimeout(() => {
      setDropping(false);
      setLandedBucket(res.bucketIndex);
      setLastDrop({ mult: res.multiplier, payout: res.payout, net: res.net });
      setHistory((prev) => [res.multiplier, ...prev].slice(0, 10));
      playCasinoOutcomeSfx(res.payout, wager, muted, { isWin: res.multiplier >= 1 });

      onRoundComplete({
        gameTitle: 'Plinko',
        cost: wager,
        payout: res.payout,
        detail: `Plinko (${lockedRisk === 'low' ? 'niskie' : lockedRisk === 'high' ? 'wysokie' : 'średnie'} ryzyko) · koszyk ${res.multiplier}x`,
        isWin: res.multiplier >= 1,
      });
    }, getCasinoDelay(410, speedMode));
    timersRef.current.push(endTid);
  };

  // Compute SVG peg geometry (360 x 210)
  const rows = 10;
  const colSpacing = 28;
  const rowSpacing = 17.5;
  const topY = 18;
  const centerX = 180;

  const getBallSvgCoords = (row: number, rights: number) => {
    const x = centerX + (rights - row / 2) * colSpacing;
    const y = topY + row * rowSpacing;
    return { x, y };
  };

  const activeCoords = ballPos ? getBallSvgCoords(ballPos.row, ballPos.rights) : null;

  return (
    <div className="space-y-4">
      {/* Risk Selector */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="inline-flex rounded-xl bg-[#0D1524] border border-slate-800 p-1">
          {(
            [
              { id: 'low', label: 'Niskie (8,9x · RTP 97%)' },
              { id: 'medium', label: 'Średnie (21x · RTP 97,5%)' },
              { id: 'high', label: 'Wysokie (70x · RTP 96%)' },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              disabled={dropping}
              onClick={() => {
                playCasinoSfx('click', muted);
                setRisk(r.id);
                setLandedBucket(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                risk === r.id
                  ? 'bg-[#0F4C35] text-amber-200 border border-emerald-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {history.length > 0 && (
          <div className="flex items-center gap-1 overflow-x-auto">
            {history.slice(0, 6).map((m, i) => (
              <span
                key={i}
                className={`px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums font-bold border ${
                  m >= 3
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                    : m >= 1
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                {m}x
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Pyramid Stage */}
      <div className="rounded-2xl bg-[#0B1424] border border-slate-800 p-4">
        <svg viewBox="0 0 360 212" className="w-full max-w-[420px] mx-auto block">
          {Array.from({ length: rows }, (_, r) => {
            const pegCount = r + 3;
            return Array.from({ length: pegCount }, (_, c) => {
              const x = centerX + (c - (pegCount - 1) / 2) * colSpacing;
              const y = topY + (r + 0.5) * rowSpacing;
              return (
                <circle
                  key={`${r}-${c}`}
                  cx={x}
                  cy={y}
                  r="2.6"
                  fill="#94A3B8"
                  fillOpacity="0.8"
                />
              );
            });
          })}

          {activeCoords && (
            <circle
              cx={activeCoords.x}
              cy={activeCoords.y}
              r="6.5"
              fill="#FBBF24"
              stroke="#FEF08A"
              strokeWidth="2"
            />
          )}
        </svg>

        {/* Buckets Row */}
        <div className="grid grid-cols-11 gap-1 max-w-[420px] mx-auto mt-1">
          {buckets.map((m, idx) => {
            const isHit = landedBucket === idx;
            const tone =
              m >= 10
                ? 'bg-amber-500/25 border-amber-400/60 text-amber-200'
                : m >= 2
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
                : m >= 1
                ? 'bg-sky-500/15 border-sky-500/40 text-sky-200'
                : 'bg-slate-900 border-slate-800 text-slate-400';
            return (
              <div
                key={idx}
                title={`Szansa dwumianowa: ${PLINKO_BUCKET_PROBS_PCT[idx]}%`}
                className={`py-1 rounded text-center text-[10px] sm:text-[11px] font-bold font-mono tabular-nums border transition-transform ${tone} ${
                  isHit ? 'scale-110 ring-2 ring-amber-300 z-10' : ''
                }`}
              >
                <div>{m}x</div>
                <div className="text-[8px] opacity-65 font-normal">{PLINKO_BUCKET_PROBS_PCT[idx].toFixed(1)}%</div>
              </div>
            );
          })}
        </div>

        <div className="min-h-[22px] mt-3 text-center text-xs sm:text-sm font-bold font-mono tabular-nums">
          {lastDrop ? (
            lastDrop.mult >= 1 ? (
              <span className="text-emerald-400">
                Trafiono {lastDrop.mult}x · Wygrana {formatPLN(lastDrop.payout)}
              </span>
            ) : (
              <span className="text-rose-400">
                Koszyk {lastDrop.mult}x · Zwrot {formatPLN(lastDrop.payout)}
              </span>
            )
          ) : (
            <span className="text-slate-400 font-sans font-normal">
              Prawdziwy rozkład dwumianowy (skrajny koszyk 1/1024 = 0,10% · środek 24,6%)
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        disabled={!canDrop}
        onClick={handleDrop}
        className="w-full min-h-[50px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm sm:text-base transition-colors flex items-center justify-center gap-2"
      >
        <Triangle className="w-4 h-4 fill-current" />
        {dropping
          ? 'Kulka spada...'
          : !canDrop
          ? 'Za mało środków w kasynie'
          : `Upuść kulkę · ${formatPLN(stake)}`}
      </button>
    </div>
  );
};

// ============================================================================
// MAIN CASINO VIEW (KASYNO ROYAL · 18+ · 12 GIER O PRAWDZIWYCH SZANSACH)
// ============================================================================

const GAME_TABS: Array<{
  id: CasinoGameTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'dice', label: 'Kości', icon: Dices },
  { id: 'blackjack', label: 'Blackjack 21', icon: Spade },
  { id: 'roulette', label: 'Ruletka', icon: CircleDot },
  { id: 'baccarat', label: 'Bakarat', icon: Crown },
  { id: 'videopoker', label: 'Video Poker', icon: Sparkles },
  { id: 'hilo', label: 'Hi-Lo Karty', icon: ArrowUpDown },
  { id: 'slots', label: 'Sloty 777', icon: Flame },
  { id: 'wheel', label: 'Koło Fortuny', icon: RotateCw },
  { id: 'keno', label: 'Keno 20/80', icon: Grid3X3 },
  { id: 'mines', label: 'Saper', icon: Bomb },
  { id: 'crash', label: 'Crash', icon: Rocket },
  { id: 'plinko', label: 'Plinko', icon: Triangle },
];

export const CasinoView: React.FC<CasinoViewProps> = ({
  save,
  onUpdateSave,
  onNavigate,
  inCasinoBuilding = false,
}) => {
  const ageYears = getExactAge(save.birthDate, save.currentDate).years;
  const isAdult = ageYears >= 18;

  const casinoBalance = typeof save.casinoBalance === 'number' ? save.casinoBalance : 0;
  const bankBalance = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBalance = typeof save.cashBalance === 'number' ? save.cashBalance : 0;
  const cashTurnover = getCasinoCashTurnoverStatus(save);

  const [activeGame, setActiveGame] = useState<CasinoGameTab>('dice');
  const [stake, setStake] = useState<number>(25);
  const [stakeInput, setStakeInput] = useState<string>('25');
  const [lockedStake, setLockedStake] = useState<number>(0);
  const [muted, setMuted] = useState<boolean>(false);
  const [speedMode, setSpeedMode] = useState<CasinoSpeedMode>('normal');
  const [cashierOpen, setCashierOpen] = useState<boolean>(() => casinoBalance < 5);
  const [historyOpen, setHistoryOpen] = useState<boolean>(false);
  const [historyOutcomeFilter, setHistoryOutcomeFilter] = useState<'all' | 'wins' | 'losses'>('all');
  const [historyGameFilter, setHistoryGameFilter] = useState<string>('all');
  const [transferInput, setTransferInput] = useState<string>('200');
  const [cashierMsg, setCashierMsg] = useState<{ text: string; isError: boolean } | null>(null);
  const [switchWarning, setSwitchWarning] = useState<string>('');
  const [sessionStats, setSessionStats] = useState({ rounds: 0, wagered: 0, won: 0 });
  const historyPanelRef = useRef<HTMLDivElement | null>(null);

  // Always read latest save inside async round callbacks
  const saveRef = useRef(save);
  saveRef.current = save;

  const displayCasinoBalance = Math.max(0, roundPLN(casinoBalance - lockedStake));

  const handleSetLockedStake = useCallback((val: number) => {
    setLockedStake(val);
    if (val === 0) setSwitchWarning('');
  }, []);

  const handleRoundComplete = useCallback(
    ({
      gameTitle,
      cost,
      payout,
      detail,
    }: {
      gameTitle: string;
      cost: number;
      payout: number;
      detail: string;
      isWin: boolean;
    }) => {
      const next = recordCasinoRound(saveRef.current, gameTitle, cost, payout, detail);
      onUpdateSave(next);
      setSessionStats((prev) => ({
        rounds: prev.rounds + 1,
        wagered: roundPLN(prev.wagered + cost),
        won: roundPLN(prev.won + payout),
      }));
    },
    [onUpdateSave]
  );

  const applyStake = (nextVal: number) => {
    if (lockedStake > 0) return;
    const clamped = Math.max(1, Math.min(50000, roundPLN(nextVal)));
    setStake(clamped);
    setStakeInput(String(clamped));
  };

  const handleDeposit = (amount: number) => {
    const res = depositToCasino(saveRef.current, amount);
    if (res.error) {
      setCashierMsg({ text: res.error, isError: true });
      return;
    }
    onUpdateSave(res.nextState);
    setCashierMsg({
      text: res.message || `Wpłacono ${formatPLN(amount)} do kasyna.`,
      isError: false,
    });
    playCasinoSfx('click', muted);
  };

  const handleDepositCash = (amount: number) => {
    const res = depositCashToCasino(saveRef.current, amount, {
      insideCasinoBuilding: inCasinoBuilding,
    });
    if (res.error) {
      setCashierMsg({ text: res.error, isError: true });
      return;
    }
    onUpdateSave(res.nextState);
    setCashierMsg({
      text: res.message || `Wpłacono ${formatPLN(amount)} gotówki do kasyna.`,
      isError: false,
    });
    playCasinoSfx('click', muted);
  };

  const handleWithdraw = (amount: number) => {
    if (lockedStake > 0) {
      setCashierMsg({
        text: 'Dokończ aktywną rundę przed wypłatą środków.',
        isError: true,
      });
      return;
    }
    const res = withdrawFromCasino(saveRef.current, amount);
    if (res.error) {
      setCashierMsg({ text: res.error, isError: true });
      return;
    }
    onUpdateSave(res.nextState);
    setCashierMsg({
      text: res.message || `Wypłacono ${formatPLN(amount)} na konto mBank.`,
      isError: false,
    });
    playCasinoSfx('click', muted);
  };

  const handleSwitchGame = (tabId: CasinoGameTab) => {
    if (tabId === activeGame) return;
    if (lockedStake > 0) {
      setSwitchWarning('Dokończ bieżącą rundę, zanim zmienisz stół.');
      return;
    }
    setSwitchWarning('');
    playCasinoSfx('click', muted);
    setActiveGame(tabId);
  };

  // 18+ Legal Age Gate
  if (!isAdult) {
    return (
      <div className="max-w-lg mx-auto my-6 rounded-2xl bg-[#0D1524] border border-slate-800 p-6 sm:p-8 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400">
          <Lock className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-xl font-bold text-white">Kasyno Royal — wstęp od 18 lat</h2>
          <p className="text-sm text-slate-400">
            Twoja postać ma obecnie <strong className="text-white">{ageYears} lat</strong>. Gry
            losowe i stołowe są dostępne wyłącznie dla osób pełnoletnich.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors"
        >
          Wróć do panelu głównego
        </button>
      </div>
    );
  }

  const sessionNet = roundPLN(sessionStats.won - sessionStats.wagered);

  return (
    <div className="max-w-5xl mx-auto space-y-4 pb-8">
      {/* Top Luxury Casino Header */}
      <div className="rounded-2xl bg-[#0B1220] border border-slate-800/90 p-4 sm:p-5 space-y-4">
        <div className="flex items-start sm:items-center justify-between gap-3 flex-wrap">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                Kasyno Royal
              </h1>
              <span className="text-xs font-mono font-bold text-amber-300">18+</span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              12 gier o prawdziwych szansach kasynowych · Bakarat, Video Poker, Hi-Lo, Sloty 777, Koło Fortuny, Keno, Ruletka (EU/FR/US), Blackjack, Kości, Saper, Crash i Plinko
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setMuted((prev) => !prev)}
              aria-label={muted ? 'Włącz dźwięk kasyna' : 'Wycisz dźwięk kasyna'}
              className="h-10 w-10 rounded-xl bg-[#131D30] hover:bg-[#1A2740] border border-slate-800 flex items-center justify-center text-slate-300 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4 text-amber-300" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setHistoryOpen((prev) => {
                  const next = !prev;
                  if (next) {
                    window.setTimeout(() => {
                      historyPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }, 40);
                  }
                  return next;
                });
              }}
              className={`h-10 px-3.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                historyOpen
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                  : 'bg-[#131D30] hover:bg-[#1A2740] border-slate-700 text-white'
              }`}
            >
              <History className="w-4 h-4 text-amber-300" />
              Historia ({(save.casinoHistory || []).length})
            </button>

            <button
              type="button"
              onClick={() => setCashierOpen((prev) => !prev)}
              className={`h-10 px-3.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                cashierOpen
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
                  : 'bg-[#131D30] hover:bg-[#1A2740] border-slate-700 text-white'
              }`}
            >
              <Wallet className="w-4 h-4 text-amber-300" />
              Kasa (Wpłać / Wypłać)
            </button>
          </div>
        </div>

        {/* Clean Balance Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#101A2C] border border-slate-800/90 px-3.5 py-2.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Żetony w kasynie
            </div>
            <div className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-amber-300 mt-0.5">
              {formatPLN(displayCasinoBalance)}
            </div>
            {lockedStake > 0 && (
              <div className="text-[11px] font-mono tabular-nums text-emerald-400">
                W grze: {formatPLN(lockedStake)}
              </div>
            )}
          </div>

          <div className="rounded-xl bg-[#101A2C] border border-slate-800/90 px-3.5 py-2.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Konto mBank
            </div>
            <div className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-white mt-0.5">
              {formatPLN(bankBalance)}
            </div>
            <div className="text-[11px] text-slate-500">
              {cashTurnover.hasActiveRequirement
                ? 'Wypłata po obrocie gotówki'
                : 'Natychmiastowy przelew 0%'}
            </div>
          </div>

          <div className="rounded-xl bg-[#101A2C] border border-slate-800/90 px-3.5 py-2.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Gotówka w portfelu
            </div>
            <div className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-emerald-300 mt-0.5">
              {formatPLN(cashBalance)}
            </div>
            <div className="text-[11px] text-slate-500">
              {inCasinoBuilding
                ? 'Możesz wpłacić w budynku'
                : 'Wpłata tylko w budynku kasyna'}
            </div>
          </div>
        </div>

        {/* Collapsible Cashier Drawer */}
        {cashierOpen && (
          <div className="rounded-xl bg-[#10192A] border border-slate-700/80 p-3.5 space-y-3">
            {/* Turnover requirement status */}
            {cashTurnover.hasActiveRequirement && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-amber-200 flex-wrap">
                  <span className="flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                    Wymagany obrót gotówki przed wypłatą na mBank
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatPLN(cashTurnover.progress)} / {formatPLN(cashTurnover.required)} ({cashTurnover.pct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-300"
                    style={{ width: `${cashTurnover.pct}%` }}
                  />
                </div>
                <div className="text-[11px] text-amber-100/80">
                  Pozostało do obrotu: <strong className="font-mono">{formatPLN(cashTurnover.remaining)}</strong>. Po obróceniu całej kwoty z gotówki odblokujesz przelew na konto bankowe.
                </div>
              </div>
            )}

            {cashTurnover.hasCompletedRequirement && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-2 text-[11px] font-semibold text-emerald-200">
                Obrót gotówki ukończony ({formatPLN(cashTurnover.required)}) — wypłata wygranej przelewem na konto mBank jest odblokowana.
              </div>
            )}

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Kasa kasyna (mBank ↔ Żetony)
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {[50, 200, 1000, 5000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleDeposit(amt)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0F4C35] hover:bg-emerald-800 text-emerald-100 text-xs font-bold font-mono tabular-nums border border-emerald-600/40 transition-colors"
                  >
                    +{amt} zł
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="number"
                min={1}
                step={10}
                value={transferInput}
                onChange={(e) => setTransferInput(e.target.value)}
                placeholder="Kwota zł"
                className="w-32 sm:w-40 h-10 px-3 rounded-lg bg-[#09101D] border border-slate-700 text-sm font-mono tabular-nums text-white"
              />
              <button
                type="button"
                onClick={() => {
                  const val = parseFloat(transferInput.replace(',', '.'));
                  if (Number.isFinite(val) && val > 0) handleDeposit(val);
                }}
                className="h-10 px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-colors"
              >
                <ArrowDownToLine className="w-4 h-4" />
                Wpłać z mBanku
              </button>
              <button
                type="button"
                disabled={lockedStake > 0 || casinoBalance <= 0 || !cashTurnover.unlocked}
                onClick={() => {
                  const val = parseFloat(transferInput.replace(',', '.'));
                  if (Number.isFinite(val) && val > 0) handleWithdraw(val);
                }}
                className="h-10 px-3.5 rounded-lg bg-[#1A2740] hover:bg-[#233557] disabled:opacity-45 text-white border border-slate-700 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-colors"
              >
                <ArrowUpFromLine className="w-4 h-4" />
                Wypłać na mBank
              </button>
              <button
                type="button"
                disabled={lockedStake > 0 || casinoBalance <= 0 || !cashTurnover.unlocked}
                onClick={() => handleWithdraw(casinoBalance)}
                className="h-10 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-45 text-amber-300 border border-slate-700 font-semibold text-xs transition-colors"
              >
                Wypłać wszystko
              </button>
            </div>

            {/* Cash Deposit Section (Only directly inside Casino Royal building) */}
            <div className="pt-2.5 border-t border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Wpłata gotówki w budynku kasyna
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  Portfel: <strong className="text-emerald-300">{formatPLN(cashBalance)}</strong>
                </span>
              </div>

              {inCasinoBuilding ? (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[50, 200, 1000, 5000].map((amt) => (
                    <button
                      key={`cash-${amt}`}
                      type="button"
                      disabled={cashBalance < amt}
                      onClick={() => handleDepositCash(amt)}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-40 text-amber-200 text-xs font-bold font-mono tabular-nums border border-amber-500/40 transition-colors cursor-pointer"
                    >
                      +{amt} zł gotówki
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={cashBalance < 10}
                    onClick={() => {
                      const val = parseFloat(transferInput.replace(',', '.'));
                      if (Number.isFinite(val) && val >= 10) handleDepositCash(val);
                      else handleDepositCash(Math.floor(cashBalance));
                    }}
                    className="h-8 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5" />
                    Wpłać gotówkę
                  </button>
                  <button
                    type="button"
                    disabled={cashBalance < 10}
                    onClick={() => handleDepositCash(cashBalance)}
                    className="h-8 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-emerald-300 border border-slate-700 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Cała gotówka
                  </button>
                </div>
              ) : (
                <div className="rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-2 text-[11px] text-slate-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                  <span>
                    Wpłata fizycznej gotówki jest dostępna wyłącznie bezpośrednio w budynku <strong className="text-white">Kasyno Royal</strong> na mapie.
                  </span>
                </div>
              )}
            </div>

            {cashierMsg && (
              <div
                className={`text-xs font-medium ${
                  cashierMsg.isError ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {cashierMsg.text}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Single-Line 6-Game Selector */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {GAME_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeGame === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSwitchGame(tab.id)}
                className={`h-11 px-3.5 sm:px-4 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'bg-[#0F4C35] border-amber-400/70 text-amber-200 shadow-sm'
                    : 'bg-[#0E1626] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {tab.label}
              </button>
            );
          })}
        </div>
        {switchWarning && (
          <div className="text-xs text-amber-300 font-medium px-1">{switchWarning}</div>
        )}
      </div>

      {/* Universal Stake Control Bar */}
      <div className="rounded-2xl bg-[#0D1524] border border-slate-800/90 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Stawka rundy
          </span>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={1}
              max={50000}
              step={5}
              disabled={lockedStake > 0}
              value={stakeInput}
              onChange={(e) => {
                setStakeInput(e.target.value);
                const parsed = parseFloat(e.target.value.replace(',', '.'));
                if (Number.isFinite(parsed) && parsed >= 1) {
                  setStake(Math.min(50000, roundPLN(parsed)));
                }
              }}
              onBlur={() => applyStake(stake)}
              aria-label="Kwota stawki"
              className="w-24 sm:w-28 h-9 px-2.5 rounded-lg bg-[#080F1B] border border-slate-700 text-right font-mono tabular-nums text-sm font-bold text-amber-300 disabled:opacity-50"
            />
            <span className="text-xs font-mono text-slate-400 mr-1">zł</span>
            <button
              type="button"
              disabled={lockedStake > 0}
              onClick={() => applyStake(Math.max(1, Math.floor(stake / 2)))}
              className="h-9 px-2.5 rounded-lg bg-[#152036] hover:bg-[#1E2E4D] disabled:opacity-45 border border-slate-700 text-xs font-bold text-slate-200"
            >
              ½
            </button>
            <button
              type="button"
              disabled={lockedStake > 0}
              onClick={() => applyStake(Math.min(50000, Math.max(1, stake * 2)))}
              className="h-9 px-2.5 rounded-lg bg-[#152036] hover:bg-[#1E2E4D] disabled:opacity-45 border border-slate-700 text-xs font-bold text-slate-200"
            >
              2x
            </button>
            <button
              type="button"
              disabled={lockedStake > 0 || casinoBalance < 1}
              onClick={() => applyStake(Math.min(50000, Math.floor(casinoBalance)))}
              className="h-9 px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-45 border border-amber-400/40 text-xs font-bold text-amber-300"
            >
              MAX
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {STAKE_CHIPS.map((chip) => {
              const active = stake === chip;
              return (
                <button
                  key={chip}
                  type="button"
                  disabled={lockedStake > 0}
                  onClick={() => {
                    playCasinoSfx('click', muted);
                    applyStake(chip);
                  }}
                  className={`h-8 px-2.5 rounded-lg border text-xs font-bold font-mono tabular-nums shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-400 border-amber-300 text-slate-950'
                      : 'bg-[#121C2F] border-slate-800 text-slate-300 hover:border-slate-600 disabled:opacity-45'
                  }`}
                >
                  {chip} zł
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 mr-1">
              <Gauge className="w-3.5 h-3.5 text-amber-300" />
              Tempo:
            </span>
            {(['normal', 'fast', 'turbo'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  playCasinoSfx('click', muted);
                  setSpeedMode(m);
                }}
                className={`h-8 px-2.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                  speedMode === m
                    ? 'bg-amber-400 border-amber-300 text-slate-950'
                    : 'bg-[#121C2F] border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {m === 'normal' ? '1x' : m === 'fast' ? '2x' : '⚡ Turbo'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Active Game Stage */}
      <div className="rounded-2xl bg-[#0B1220] border border-slate-800/90 p-4 sm:p-5">
        {activeGame === 'dice' && (
          <CasinoDiceGame
            casinoBalance={casinoBalance}
            stake={stake}
            muted={muted}
            speedMode={speedMode}
            onChangeSpeedMode={setSpeedMode}
            onRoundComplete={handleRoundComplete}
          />
        )}
        {activeGame === 'blackjack' && (
          <CasinoBlackjackGame
            casinoBalance={casinoBalance}
            stake={stake}
            muted={muted}
            speedMode={speedMode}
            onSetLockedStake={handleSetLockedStake}
            onRoundComplete={handleRoundComplete}
          />
        )}
        {activeGame === 'baccarat' && (
          <CasinoBaccaratGame
            casinoBalance={casinoBalance}
            stake={stake}
            muted={muted}
            speedMode={speedMode}
            onRoundComplete={handleRoundComplete}
          />
        )}
        {activeGame === 'videopoker' && (
          <CasinoVideoPokerGame
            casinoBalance={casinoBalance}
            stake={stake}
            muted={muted}
            speedMode={speedMode}
            onSetLockedStake={handleSetLockedStake}
            onRoundComplete={handleRoundComplete}
          />
        )}
        {activeGame === 'hilo' && (
          <CasinoHiLoGame
            casinoBalance={casinoBalance}
            stake={stake}
            muted={muted}
            speedMode={speedMode}
            onSetLockedStake={handleSetLockedStake}
            onRoundComplete={handleRoundComplete}
          />
        )}
        {activeGame === 'slots' && (
          <CasinoSlotsGame
            casinoBalance={casinoBalance}
            stake={stake}
            muted={muted}
            speedMode={speedMode}
            onChangeSpeedMode={setSpeedMode}
            onRoundComplete={handleRoundComplete}
          />
        )}
        {activeGame === 'wheel' && (
          <CasinoWheelGame
            casinoBalance={casinoBalance}
            stake={stake}
            muted={muted}
            speedMode={speedMode}
            onChangeSpeedMode={setSpeedMode}
            onRoundComplete={handleRoundComplete}
          />
        )}
        {activeGame === 'keno' && (
          <CasinoKenoGame
            casinoBalance={casinoBalance}
            stake={stake}
            muted={muted}
            speedMode={speedMode}
            onRoundComplete={handleRoundComplete}
          />
        )}
        {activeGame === 'mines' && (
          <CasinoMinesGame
            casinoBalance={casinoBalance}
            stake={stake}
            muted={muted}
            speedMode={speedMode}
            onSetLockedStake={handleSetLockedStake}
            onRoundComplete={handleRoundComplete}
          />
        )}
        {activeGame === 'crash' && (
          <CasinoCrashGame
            casinoBalance={casinoBalance}
            stake={stake}
            muted={muted}
            speedMode={speedMode}
            onSetLockedStake={handleSetLockedStake}
            onRoundComplete={handleRoundComplete}
          />
        )}
        {activeGame === 'roulette' && (
          <CasinoRouletteGame
            casinoBalance={casinoBalance}
            stake={stake}
            muted={muted}
            speedMode={speedMode}
            onChangeSpeedMode={setSpeedMode}
            onRoundComplete={handleRoundComplete}
          />
        )}
        {activeGame === 'plinko' && (
          <CasinoPlinkoGame
            casinoBalance={casinoBalance}
            stake={stake}
            muted={muted}
            speedMode={speedMode}
            onRoundComplete={handleRoundComplete}
          />
        )}
      </div>

      {/* Persistent Casino Bet History Panel */}
      <div
        ref={historyPanelRef}
        className="rounded-2xl bg-[#0B1220] border border-slate-800/90 p-4 space-y-3"
      >
        {(() => {
          const allHistory = save.casinoHistory || [];
          const uniqueGames = Array.from(new Set(allHistory.map((h) => h.gameTitle)));
          const filteredHistory = allHistory.filter((item) => {
            if (historyOutcomeFilter === 'wins' && item.net <= 0) return false;
            if (historyOutcomeFilter === 'losses' && item.net >= 0) return false;
            if (historyGameFilter !== 'all' && item.gameTitle !== historyGameFilter) return false;
            return true;
          });
          const visibleItems = historyOpen ? filteredHistory : allHistory.slice(0, 5);
          const totalNetAllTime = roundPLN((save.casinoWon || 0) - (save.casinoWagered || 0));

          return (
            <>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-amber-300" />
                  <h2 className="text-sm font-extrabold text-white">
                    Historia zakładów w kasynie ({allHistory.length})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setHistoryOpen((prev) => !prev)}
                  className="px-3 py-1.5 rounded-lg bg-[#131D30] hover:bg-[#1A2740] border border-slate-700 text-xs font-bold text-amber-200 cursor-pointer"
                >
                  {historyOpen
                    ? 'Zwiń pełną historię'
                    : `Pokaż pełną historię (${filteredHistory.length})`}
                </button>
              </div>

              {/* Overall Casino Lifetime Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="rounded-xl bg-[#10192A] border border-slate-800 px-3 py-2">
                  <div className="text-[10px] uppercase text-slate-400">Łącznie zakładów</div>
                  <div className="font-mono font-bold text-white mt-0.5">{save.casinoRounds || 0}</div>
                </div>
                <div className="rounded-xl bg-[#10192A] border border-slate-800 px-3 py-2">
                  <div className="text-[10px] uppercase text-slate-400">Postawiono łącznie</div>
                  <div className="font-mono font-bold text-slate-200 mt-0.5">
                    {formatPLN(save.casinoWagered || 0)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#10192A] border border-slate-800 px-3 py-2">
                  <div className="text-[10px] uppercase text-slate-400">Wygrano łącznie</div>
                  <div className="font-mono font-bold text-emerald-300 mt-0.5">
                    {formatPLN(save.casinoWon || 0)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#10192A] border border-slate-800 px-3 py-2">
                  <div className="text-[10px] uppercase text-slate-400">Bilans całkowity</div>
                  <div
                    className={`font-mono font-bold mt-0.5 ${
                      totalNetAllTime > 0
                        ? 'text-emerald-400'
                        : totalNetAllTime < 0
                        ? 'text-rose-400'
                        : 'text-slate-300'
                    }`}
                  >
                    {totalNetAllTime >= 0 ? `+${formatPLN(totalNetAllTime)}` : formatPLN(totalNetAllTime)}
                  </div>
                </div>
              </div>

              {historyOpen && allHistory.length > 0 && (
                <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'Wszystkie' },
                        { id: 'wins', label: 'Wygrane' },
                        { id: 'losses', label: 'Przegrane' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setHistoryOutcomeFilter(f.id)}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${
                          historyOutcomeFilter === f.id
                            ? 'bg-amber-400 border-amber-300 text-slate-950'
                            : 'bg-[#121C2F] border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {uniqueGames.length > 1 && (
                    <select
                      value={historyGameFilter}
                      onChange={(e) => setHistoryGameFilter(e.target.value)}
                      className="h-8 px-2.5 rounded-lg bg-[#121C2F] border border-slate-700 text-xs font-semibold text-slate-200"
                    >
                      <option value="all">Wszystkie gry ({allHistory.length})</option>
                      {uniqueGames.map((gName) => (
                        <option key={gName} value={gName}>
                          {gName}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {visibleItems.length === 0 ? (
                <div className="rounded-xl bg-[#0D1524] border border-slate-800/80 px-3.5 py-4 text-center text-xs text-slate-400">
                  {allHistory.length === 0
                    ? 'Brak zapisanych zakładów. Zagraj pierwszą rundę, aby pojawiła się w historii.'
                    : 'Brak zakładów spełniających wybrane filtry.'}
                </div>
              ) : (
                <div className={`space-y-1.5 ${historyOpen ? 'max-h-[360px] overflow-y-auto pr-1' : ''}`}>
                  {visibleItems.map((entry) => {
                    const isWin = entry.net > 0;
                    const isPush = entry.net === 0;
                    return (
                      <div
                        key={entry.id}
                        className="rounded-xl bg-[#10192A] border border-slate-800/90 px-3 py-2 flex items-center justify-between gap-2.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-white truncate">{entry.gameTitle}</span>
                            <span className="text-[10px] font-mono text-slate-400">
                              {formatGameTime(entry.timeMinutes)} · {formatShortDatePL(entry.date)}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">
                            {entry.detail}
                          </div>
                        </div>

                        <div className="text-right shrink-0 font-mono tabular-nums">
                          <div
                            className={`font-extrabold ${
                              isWin ? 'text-emerald-400' : isPush ? 'text-amber-300' : 'text-rose-400'
                            }`}
                          >
                            {entry.net > 0 ? `+${formatPLN(entry.net)}` : formatPLN(entry.net)}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Stawka {formatPLN(entry.stake)} → {formatPLN(entry.payout)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          );
        })()}
      </div>

      {/* Unboxed Session Stats Footer */}
      <div className="px-2 pt-1 flex items-center justify-between gap-2 flex-wrap text-xs text-slate-400 font-mono tabular-nums">
        <div>
          Rundy w sesji: <span className="text-slate-200">{sessionStats.rounds}</span> · Postawiono:{' '}
          <span className="text-slate-200">{formatPLN(sessionStats.wagered)}</span> · Wygrano:{' '}
          <span className="text-slate-200">{formatPLN(sessionStats.won)}</span>
        </div>
        <div>
          Bilans sesji:{' '}
          <span
            className={`font-bold ${
              sessionNet > 0
                ? 'text-emerald-400'
                : sessionNet < 0
                ? 'text-rose-400'
                : 'text-slate-300'
            }`}
          >
            {sessionNet >= 0 ? `+${formatPLN(sessionNet)}` : formatPLN(sessionNet)}
          </span>
        </div>
      </div>
    </div>
  );
};
