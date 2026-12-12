import React, { useEffect, useRef, useState } from 'react';
import { Dices, SlidersHorizontal } from 'lucide-react';
import { formatPLN } from '../../game/catalog';
import { roundPLN } from '../../game/casinoMath';
import {
  getSliderDiceStats,
  getTwoDiceMultiplier,
  getTwoDiceWinChancePct,
  playCasinoOutcomeSfx,
  playCasinoSfx,
  rollSliderDiceMath,
  rollTwoDiceMath,
  SliderDiceRollResult,
  TWO_DICE_EXACT_MULTIPLIERS,
  TwoDiceBetKind,
  TwoDiceRollResult,
} from '../../game/casinoGamesMath';

export type CasinoSpeedMode = 'normal' | 'fast' | 'turbo';

export function getCasinoDelay(baseMs: number, speedMode: CasinoSpeedMode = 'normal'): number {
  if (speedMode === 'turbo') return Math.max(24, Math.round(baseMs * 0.12));
  if (speedMode === 'fast') return Math.max(45, Math.round(baseMs * 0.42));
  return baseMs;
}

export interface CasinoSubgameProps {
  casinoBalance: number;
  stake: number;
  muted: boolean;
  speedMode?: CasinoSpeedMode;
  onChangeSpeedMode?: (mode: CasinoSpeedMode) => void;
  onSetLockedStake?: (locked: number) => void;
  onRoundComplete: (params: {
    gameTitle: string;
    cost: number;
    payout: number;
    detail: string;
    isWin: boolean;
  }) => void;
}

const PIP_COORDS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 26],
    [72, 26],
    [28, 50],
    [72, 50],
    [28, 74],
    [72, 74],
  ],
};

function DiceFaceSvg({
  value,
  rolling,
  tilt,
}: {
  value: number;
  rolling: boolean;
  tilt: 'left' | 'right';
}) {
  const pips = PIP_COORDS[value] ?? PIP_COORDS[1];
  const tiltClass = rolling
    ? tilt === 'left'
      ? '-rotate-12 scale-105'
      : 'rotate-12 scale-105'
    : 'rotate-0 scale-100';

  return (
    <div
      className={`transition-transform duration-150 ${tiltClass} select-none`}
      aria-label={`Kostka: ${value}`}
    >
      <svg
        viewBox="0 0 100 100"
        className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-[0_10px_18px_rgba(0,0,0,0.48)]"
      >
        <defs>
          <linearGradient id={`dieIvory-${tilt}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFDF7" />
            <stop offset="65%" stopColor="#F5EFE2" />
            <stop offset="100%" stopColor="#DFD5C3" />
          </linearGradient>
        </defs>
        <rect
          x="5"
          y="5"
          width="90"
          height="90"
          rx="18"
          fill={`url(#dieIvory-${tilt})`}
          stroke="#C7BAA3"
          strokeWidth="2.5"
        />
        <rect
          x="10"
          y="10"
          width="80"
          height="80"
          rx="14"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.65"
          strokeWidth="1.5"
        />
        {pips.map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r={value === 1 ? 10.5 : 8.2}
            fill={value === 1 ? '#C81E1E' : '#181E2A'}
          />
        ))}
      </svg>
    </div>
  );
}

const TWO_DICE_QUICK_BETS: Array<{
  kind: Exclude<TwoDiceBetKind, 'exact'>;
  label: string;
  sublabel: string;
}> = [
  { kind: 'low', label: 'Małe (2–6)', sublabel: '15/36 · 41,7% (RTP 95,8%)' },
  { kind: 'seven', label: 'Siódemka (7)', sublabel: '6/36 · 16,7% (RTP 95,8%)' },
  { kind: 'high', label: 'Duże (8–12)', sublabel: '15/36 · 41,7% (RTP 95,8%)' },
  { kind: 'double', label: 'Dublet', sublabel: '6/36 · 16,7% (RTP 95,8%)' },
  { kind: 'even', label: 'Parzyste', sublabel: '18/36 · 50,0% (RTP 96,0%)' },
  { kind: 'odd', label: 'Nieparzyste', sublabel: '18/36 · 50,0% (RTP 96,0%)' },
];

export const CasinoDiceGame: React.FC<CasinoSubgameProps> = ({
  casinoBalance,
  stake,
  muted,
  speedMode = 'normal',
  onRoundComplete,
}) => {
  const [mode, setMode] = useState<'two_dice' | 'slider'>('two_dice');

  // 2-Dice State
  const [betKind, setBetKind] = useState<TwoDiceBetKind>('low');
  const [exactSum, setExactSum] = useState<number>(7);
  const [displayDice, setDisplayDice] = useState<[number, number]>([4, 3]);
  const [rollingTwoDice, setRollingTwoDice] = useState(false);
  const [lastTwoDice, setLastTwoDice] = useState<TwoDiceRollResult | null>(null);
  const [twoDiceHistory, setTwoDiceHistory] = useState<
    Array<{ d1: number; d2: number; sum: number; won: boolean }>
  >([]);

  // 0-100 Slider State
  const [sliderTarget, setSliderTarget] = useState<number>(50);
  const [sliderDir, setSliderDir] = useState<'over' | 'under'>('over');
  const [rollingSlider, setRollingSlider] = useState(false);
  const [displayRollNum, setDisplayRollNum] = useState<number | null>(null);
  const [lastSlider, setLastSlider] = useState<SliderDiceRollResult | null>(null);
  const [sliderHistory, setSliderHistory] = useState<Array<{ rolled: number; won: boolean }>>([]);

  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
      window.clearInterval(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const canBet = stake > 0 && stake <= casinoBalance;
  const currentTwoDiceMult = getTwoDiceMultiplier(betKind, exactSum);
  const potentialTwoDiceWin = roundPLN(stake * currentTwoDiceMult);

  const sliderStats = getSliderDiceStats(sliderTarget, sliderDir);
  const potentialSliderWin = roundPLN(stake * sliderStats.multiplier);

  const handleRollTwoDice = () => {
    if (rollingTwoDice || !canBet) return;
    clearTimers();
    setRollingTwoDice(true);
    playCasinoSfx('dice', muted);

    const lockedStake = stake;
    const lockedBet = betKind;
    const lockedExact = exactSum;

    const animInterval = window.setInterval(() => {
      setDisplayDice([
        1 + Math.floor(Math.random() * 6),
        1 + Math.floor(Math.random() * 6),
      ]);
    }, speedMode === 'turbo' ? 25 : 55);
    timersRef.current.push(animInterval);

    const finishTimeout = window.setTimeout(() => {
      window.clearInterval(animInterval);
      const res = rollTwoDiceMath(lockedBet, lockedExact, lockedStake);
      setDisplayDice([res.d1, res.d2]);
      setLastTwoDice(res);
      setRollingTwoDice(false);
      setTwoDiceHistory((prev) =>
        [{ d1: res.d1, d2: res.d2, sum: res.sum, won: res.won }, ...prev].slice(0, 10)
      );
      playCasinoOutcomeSfx(res.payout, lockedStake, muted, { isWin: res.won });
      onRoundComplete({
        gameTitle: 'Kości (2 Kostki)',
        cost: lockedStake,
        payout: res.payout,
        detail: res.detail,
        isWin: res.won,
      });
    }, getCasinoDelay(320, speedMode));
    timersRef.current.push(finishTimeout);
  };

  const handleRollSlider = () => {
    if (rollingSlider || !canBet) return;
    clearTimers();
    setRollingSlider(true);
    playCasinoSfx('dice', muted);

    const lockedStake = stake;
    const lockedTarget = sliderTarget;
    const lockedDir = sliderDir;

    const animInterval = window.setInterval(() => {
      setDisplayRollNum(Math.floor(Math.random() * 10000) / 100);
    }, speedMode === 'turbo' ? 22 : 45);
    timersRef.current.push(animInterval);

    const finishTimeout = window.setTimeout(() => {
      window.clearInterval(animInterval);
      const res = rollSliderDiceMath(lockedTarget, lockedDir, lockedStake);
      setDisplayRollNum(res.rolled);
      setLastSlider(res);
      setRollingSlider(false);
      setSliderHistory((prev) =>
        [{ rolled: res.rolled, won: res.won }, ...prev].slice(0, 10)
      );
      playCasinoOutcomeSfx(res.payout, lockedStake, muted, { isWin: res.won });
      onRoundComplete({
        gameTitle: 'Kości 0–100',
        cost: lockedStake,
        payout: res.payout,
        detail: res.detail,
        isWin: res.won,
      });
    }, getCasinoDelay(260, speedMode));
    timersRef.current.push(finishTimeout);
  };

  return (
    <div className="space-y-4">
      {/* Sub-mode switcher */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="inline-flex rounded-xl bg-[#0D1524] border border-slate-800 p-1">
          <button
            type="button"
            disabled={rollingTwoDice || rollingSlider}
            onClick={() => {
              playCasinoSfx('click', muted);
              setMode('two_dice');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              mode === 'two_dice'
                ? 'bg-[#0F4C35] text-amber-200 border border-emerald-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Dices className="w-4 h-4" />
            2 Kości (Klasyczne)
          </button>
          <button
            type="button"
            disabled={rollingTwoDice || rollingSlider}
            onClick={() => {
              playCasinoSfx('click', muted);
              setMode('slider');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              mode === 'slider'
                ? 'bg-[#0F4C35] text-amber-200 border border-emerald-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Kości 0–100 (Suwak)
          </button>
        </div>

        <div className="text-xs text-slate-400 font-mono tabular-nums">
          {mode === 'two_dice'
            ? `Szansa: ${getTwoDiceWinChancePct(betKind, exactSum).toFixed(1)}% · Mnożnik: ${currentTwoDiceMult.toFixed(2)}x · Do wygrania: ${formatPLN(potentialTwoDiceWin)}`
            : `Szansa: ${sliderStats.winChancePct}% · Mnożnik: ${sliderStats.multiplier.toFixed(2)}x (RTP 98%)`}
        </div>
      </div>

      {mode === 'two_dice' ? (
        <div className="space-y-4">
          {/* Felt Dice Table */}
          <div className="relative rounded-2xl bg-[#0E4430] border-2 border-emerald-900/90 shadow-inner p-5 sm:p-6 overflow-hidden">
            <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-amber-300/15" />

            {/* History strip */}
            {twoDiceHistory.length > 0 && (
              <div className="relative z-10 flex items-center gap-1.5 overflow-x-auto pb-2 mb-3">
                <span className="text-[11px] uppercase tracking-wider text-emerald-200/60 shrink-0 mr-1">
                  Ostatnie:
                </span>
                {twoDiceHistory.map((h, i) => (
                  <span
                    key={i}
                    className={`px-2 py-0.5 rounded text-xs font-mono tabular-nums shrink-0 border ${
                      h.won
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 font-semibold'
                        : 'bg-slate-950/45 border-emerald-900/70 text-emerald-100/70'
                    }`}
                  >
                    {h.sum}
                    <span className="opacity-60 text-[10px] ml-1">
                      ({h.d1}+{h.d2})
                    </span>
                  </span>
                ))}
              </div>
            )}

            {/* Dice Stage */}
            <div className="relative z-10 flex flex-col items-center justify-center py-4 sm:py-6">
              <div className="flex items-center justify-center gap-6 sm:gap-10">
                <DiceFaceSvg value={displayDice[0]} rolling={rollingTwoDice} tilt="left" />
                <DiceFaceSvg value={displayDice[1]} rolling={rollingTwoDice} tilt="right" />
              </div>

              <div className="mt-5 text-center">
                <div className="text-xs uppercase tracking-[0.2em] text-amber-200/75 font-semibold">
                  Suma oczek
                </div>
                <div className="mt-1 flex items-center justify-center gap-2">
                  <span className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-white">
                    {displayDice[0] + displayDice[1]}
                  </span>
                  {displayDice[0] === displayDice[1] && !rollingTwoDice && (
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-300 bg-amber-500/20 border border-amber-400/40 px-2 py-0.5 rounded">
                      Dublet
                    </span>
                  )}
                </div>

                <div className="min-h-[24px] mt-2 text-sm font-semibold">
                  {rollingTwoDice ? (
                    <span className="text-emerald-200/80">Kości w ruchu...</span>
                  ) : lastTwoDice ? (
                    lastTwoDice.won ? (
                      <span className="text-amber-300 font-mono tabular-nums">
                        Wygrana +{formatPLN(lastTwoDice.payout)} ({lastTwoDice.multiplier.toFixed(2)}x)
                      </span>
                    ) : (
                      <span className="text-rose-300 font-mono tabular-nums">
                        Przegrana -{formatPLN(stake)} · Spróbuj ponownie
                      </span>
                    )
                  ) : (
                    <span className="text-emerald-100/70 text-xs">
                      Wybierz zakład poniżej i rzuć dwiema kośćmi
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Bet Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {TWO_DICE_QUICK_BETS.map((item) => {
              const mult = getTwoDiceMultiplier(item.kind);
              const active = betKind === item.kind;
              return (
                <button
                  key={item.kind}
                  type="button"
                  disabled={rollingTwoDice}
                  onClick={() => {
                    playCasinoSfx('click', muted);
                    setBetKind(item.kind);
                  }}
                  className={`min-h-[54px] px-3 py-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-[#152538] border-amber-400 text-white shadow-[0_0_0_1px_rgba(251,191,36,0.35)]'
                      : 'bg-[#121B2B] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold truncate">{item.label}</div>
                    <div className="text-[11px] text-slate-400 truncate">{item.sublabel}</div>
                  </div>
                  <div
                    className={`font-mono tabular-nums text-xs sm:text-sm font-bold shrink-0 ${
                      active ? 'text-amber-300' : 'text-emerald-400'
                    }`}
                  >
                    {mult.toFixed(2)}x
                  </div>
                </button>
              );
            })}
          </div>

          {/* Exact Sum Selector (2..12) */}
          <div className="rounded-xl bg-[#111928] border border-slate-800 p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-300">
                Dokładna suma oczek (2–12)
              </span>
              <span className="text-[11px] text-slate-400">
                Najwyższe mnożniki aż do 34x
              </span>
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-11 gap-1.5">
              {Object.entries(TWO_DICE_EXACT_MULTIPLIERS).map(([numStr, mult]) => {
                const n = Number(numStr);
                const active = betKind === 'exact' && exactSum === n;
                return (
                  <button
                    key={n}
                    type="button"
                    disabled={rollingTwoDice}
                    onClick={() => {
                      playCasinoSfx('click', muted);
                      setBetKind('exact');
                      setExactSum(n);
                    }}
                    className={`py-2 px-1 rounded-lg border text-center transition-colors ${
                      active
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-[#182235] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-sm font-bold font-mono tabular-nums">{n}</div>
                    <div className="text-[10px] font-mono tabular-nums text-emerald-400">
                      {mult}x
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Action CTA */}
          <button
            type="button"
            disabled={rollingTwoDice || !canBet}
            onClick={handleRollTwoDice}
            className="w-full min-h-[50px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm sm:text-base tracking-wide transition-colors flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10"
          >
            <Dices className="w-5 h-5" />
            {rollingTwoDice
              ? 'Rzucanie kośćmi...'
              : !canBet
              ? 'Za mało środków w kasynie'
              : `Rzuć kośćmi · ${formatPLN(stake)} (do wygrania ${formatPLN(potentialTwoDiceWin)})`}
          </button>
        </div>
      ) : (
        /* 0-100 PRECISION SLIDER DICE */
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#0D1829] border border-slate-800 p-5 sm:p-6 space-y-5">
            {sliderHistory.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 shrink-0 mr-1">
                  Ostatnie:
                </span>
                {sliderHistory.map((h, i) => (
                  <span
                    key={i}
                    className={`px-2 py-0.5 rounded text-xs font-mono tabular-nums shrink-0 border ${
                      h.won
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-semibold'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    {h.rolled.toFixed(2)}
                  </span>
                ))}
              </div>
            )}

            {/* Big Rolled Readout */}
            <div className="text-center py-2">
              <div className="text-xs uppercase tracking-[0.2em] text-slate-400">
                Wylosowana liczba (0,00 – 99,99)
              </div>
              <div
                className={`mt-1 text-4xl sm:text-5xl font-extrabold font-mono tabular-nums ${
                  rollingSlider
                    ? 'text-slate-200'
                    : lastSlider
                    ? lastSlider.won
                      ? 'text-emerald-400'
                      : 'text-rose-400'
                    : 'text-white'
                }`}
              >
                {displayRollNum === null ? '—' : displayRollNum.toFixed(2)}
              </div>
              <div className="min-h-[22px] mt-1.5 text-sm font-semibold">
                {lastSlider && !rollingSlider ? (
                  lastSlider.won ? (
                    <span className="text-emerald-400 font-mono tabular-nums">
                      Trafione! +{formatPLN(lastSlider.payout)} ({lastSlider.multiplier.toFixed(2)}x)
                    </span>
                  ) : (
                    <span className="text-rose-400 font-mono tabular-nums">
                      Poza zakresem ({lastSlider.direction === 'over' ? `> ${lastSlider.target}` : `< ${lastSlider.target}`})
                    </span>
                  )
                ) : (
                  <span className="text-xs text-slate-400">
                    Ustaw próg na suwaku i wybierz kierunek zakładu
                  </span>
                )}
              </div>
            </div>

            {/* Visual Win/Loss Track + Marker */}
            <div className="pt-5 pb-2">
              <div className="relative h-5 rounded-full bg-slate-900 border border-slate-700/80 overflow-visible">
                {/* Win zone bar */}
                {sliderDir === 'over' ? (
                  <div
                    className="absolute top-0 bottom-0 right-0 rounded-r-full bg-emerald-500/75 transition-all"
                    style={{ left: `${sliderTarget}%` }}
                  />
                ) : (
                  <div
                    className="absolute top-0 bottom-0 left-0 rounded-l-full bg-emerald-500/75 transition-all"
                    style={{ width: `${sliderTarget}%` }}
                  />
                )}

                {/* Target divider */}
                <div
                  className="absolute top-[-4px] bottom-[-4px] w-1 bg-amber-300 rounded-full shadow"
                  style={{ left: `calc(${sliderTarget}% - 2px)` }}
                />

                {/* Rolled result pin */}
                {displayRollNum !== null && (
                  <div
                    className="absolute -top-7 -translate-x-1/2 transition-all duration-150"
                    style={{ left: `${Math.max(1, Math.min(99, displayRollNum))}%` }}
                  >
                    <div
                      className={`px-1.5 py-0.5 rounded text-[11px] font-bold font-mono tabular-nums border shadow ${
                        lastSlider?.won && !rollingSlider
                          ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                          : !rollingSlider && lastSlider
                          ? 'bg-rose-500 text-white border-rose-300'
                          : 'bg-slate-200 text-slate-950 border-white'
                      }`}
                    >
                      {displayRollNum.toFixed(1)}
                    </div>
                  </div>
                )}
              </div>

              <input
                type="range"
                min={5}
                max={95}
                step={1}
                disabled={rollingSlider}
                value={sliderTarget}
                onChange={(e) => setSliderTarget(Number(e.target.value))}
                aria-label="Próg rzutu kości 0-100"
                className="w-full mt-3 accent-amber-400 cursor-pointer"
              />

              <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                <span>0</span>
                <span>25</span>
                <span>50</span>
                <span>75</span>
                <span>100</span>
              </div>
            </div>

            {/* Direction & Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                disabled={rollingSlider}
                onClick={() => {
                  playCasinoSfx('click', muted);
                  setSliderDir((prev) => (prev === 'over' ? 'under' : 'over'));
                }}
                className="min-h-[54px] px-3 py-2 rounded-xl bg-[#152236] hover:bg-[#1C2D47] border border-slate-700 text-left transition-colors"
              >
                <div className="text-[11px] text-slate-400">Warunek (kliknij aby zmienić)</div>
                <div className="text-sm font-bold text-amber-300 font-mono tabular-nums mt-0.5">
                  {sliderDir === 'over' ? `Powyżej ${sliderTarget}` : `Poniżej ${sliderTarget}`}
                </div>
              </button>

              <div className="px-3 py-2 rounded-xl bg-[#111928] border border-slate-800">
                <div className="text-[11px] text-slate-400">Szansa / Mnożnik</div>
                <div className="text-sm font-bold text-white font-mono tabular-nums mt-0.5">
                  {sliderStats.winChancePct}% ·{' '}
                  <span className="text-emerald-400">{sliderStats.multiplier.toFixed(2)}x</span>
                </div>
              </div>

              <div className="px-3 py-2 rounded-xl bg-[#111928] border border-slate-800">
                <div className="text-[11px] text-slate-400">Potencjalna wygrana</div>
                <div className="text-sm font-bold text-amber-300 font-mono tabular-nums mt-0.5">
                  {formatPLN(potentialSliderWin)}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={rollingSlider || !canBet}
            onClick={handleRollSlider}
            className="w-full min-h-[50px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm sm:text-base tracking-wide transition-colors flex items-center justify-center gap-2"
          >
            <Dices className="w-5 h-5" />
            {rollingSlider
              ? 'Losowanie...'
              : !canBet
              ? 'Za mało środków w kasynie'
              : `Rzuć (0–100) · ${formatPLN(stake)}`}
          </button>
        </div>
      )}
    </div>
  );
};
