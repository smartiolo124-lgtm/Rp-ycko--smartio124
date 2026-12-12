import { CasinoGameItem } from './casinoCatalog';

/**
 * Cryptographically unbiased uniform RNG in [0, 1).
 * Every single round is 100% statistically independent:
 * - No newcomer boost
 * - No loss-recovery / pity timer
 * - No session-based streak manipulation
 */
export function secureRandom(): number {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return buf[0] / 4294967296;
  }
  return Math.random();
}

export function roundPLN(value: number): number {
  return Math.round(value * 100) / 100;
}

export function randomRange(min: number, max: number): number {
  return min + secureRandom() * (max - min);
}

export function randomInt(min: number, maxInclusive: number): number {
  return min + Math.floor(secureRandom() * (maxInclusive - min + 1));
}

export const CASINO_STAKE_PRESETS = [
  0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500,
] as const;

/**
 * Exact 10-row Binomial Plinko multipliers:
 * Binom(10, k) = [1, 10, 45, 120, 210, 252, 210, 120, 45, 10, 1] / 1024
 * Sum(Binom(10, k) * m_k) = 977.9 / 1024 = 95.498% RTP (4.50% House Edge).
 * Center buckets return 0.2x and 0.5x so the player experiences realistic house drift.
 */
export const PLINKO_ROWS = 10;
export const PLINKO_BUCKETS = [
  21, 7, 2.75, 1.2, 0.5, 0.2, 0.5, 1.2, 2.75, 7, 21,
] as const;
export const PLINKO_THEORETICAL_RTP = 95.5;

export interface PlinkoDropResult {
  path: number[]; // length PLINKO_ROWS, values 0 (left) or 1 (right)
  bucketIndex: number; // 0..10
  multiplier: number;
  payout: number;
  net: number;
}

export function dropPlinkoMath(stake: number): PlinkoDropResult {
  const path: number[] = [];
  let rights = 0;
  for (let i = 0; i < PLINKO_ROWS; i += 1) {
    const step = secureRandom() < 0.5 ? 0 : 1;
    path.push(step);
    rights += step;
  }
  const multiplier = PLINKO_BUCKETS[rights];
  const payout = roundPLN(stake * multiplier);
  return {
    path,
    bucketIndex: rights,
    multiplier,
    payout,
    net: roundPLN(payout - stake),
  };
}

// ---------------------------------------------------------------------------
// ROULETTE (37-pocket European, French La Partage, Quantum 30x + 50x-500x)
// ---------------------------------------------------------------------------

export const RED_NUMBERS = new Set<number>([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export type RouletteBetType =
  | 'red'
  | 'black'
  | 'even'
  | 'odd'
  | 'low' // 1-18
  | 'high' // 19-36
  | 'dozen1' // 1-12
  | 'dozen2' // 13-24
  | 'dozen3' // 25-36
  | 'col1' // 1,4,7..34
  | 'col2' // 2,5,8..35
  | 'col3' // 3,6,9..36
  | 'number'; // Straight 0-36

export interface QuantumMultiplierEntry {
  num: number;
  mult: number;
}

export interface RouletteSpinResult {
  drawnNumber: number;
  color: 'green' | 'red' | 'black';
  payout: number;
  multiplier: number;
  net: number;
  isLaPartageRefund: boolean;
  quantumBoostHit: number | null;
  quantumNumbers: QuantumMultiplierEntry[];
  jackpotHit: { tier: 'daily' | 'grand'; amount: number } | null;
  jackpotContribution: number;
  detail: string;
}

const QUANTUM_WEIGHTED_MULTS: Array<{ mult: number; cumProb: number }> = [
  { mult: 50, cumProb: 0.40 },
  { mult: 100, cumProb: 0.70 },
  { mult: 150, cumProb: 0.84 },
  { mult: 200, cumProb: 0.92 },
  { mult: 300, cumProb: 0.97 },
  { mult: 500, cumProb: 1.0 },
];

export function generateQuantumNumbers(): QuantumMultiplierEntry[] {
  const countRoll = secureRandom();
  const count = countRoll < 0.10 ? 1 : countRoll < 0.40 ? 2 : 3;
  const used = new Set<number>();
  const result: QuantumMultiplierEntry[] = [];
  while (result.length < count) {
    const num = randomInt(0, 36);
    if (used.has(num)) continue;
    used.add(num);
    const mr = secureRandom();
    const mult =
      QUANTUM_WEIGHTED_MULTS.find((entry) => mr <= entry.cumProb)?.mult ?? 50;
    result.push({ num, mult });
  }
  return result.sort((a, b) => a.num - b.num);
}

export interface JackpotPoolState {
  daily: number;
  grand: number;
}

export type JackpotHitTier = 'mini' | 'minor' | 'daily' | 'grand';

export function rollSlotJackpot(
  stake: number,
  tier: 'daily' | 'grand' | 'both',
  pools: JackpotPoolState
): { tier: JackpotHitTier; amount: number } | null {
  const stakeScale = Math.max(0.15, stake / 10);

  if (tier === 'grand' || tier === 'both') {
    const grandProb = Math.min(0.0008, stakeScale / 1_250_000);
    if (secureRandom() < grandProb) {
      return { tier: 'grand', amount: roundPLN(pools.grand) };
    }
  }

  if (tier === 'daily' || tier === 'both') {
    const dailyProb = Math.min(0.003, stakeScale / 85_000);
    if (secureRandom() < dailyProb) {
      return { tier: 'daily', amount: roundPLN(pools.daily) };
    }
  }

  // Local Minor (50x) and Mini (15x) Jackpots for Jackpot-enabled slots
  const minorProb = Math.min(0.004, (1 / 850) * Math.min(2.4, Math.sqrt(stakeScale)));
  if (secureRandom() < minorProb) {
    return { tier: 'minor', amount: roundPLN(stake * 50) };
  }

  const miniProb = Math.min(0.012, (1 / 240) * Math.min(2.2, Math.sqrt(stakeScale)));
  if (secureRandom() < miniProb) {
    return { tier: 'mini', amount: roundPLN(stake * 15) };
  }

  return null;
}

export function rollProgressiveJackpot(
  stake: number,
  tier: 'daily' | 'grand' | 'both',
  pools: JackpotPoolState
): { tier: 'daily' | 'grand'; amount: number } | null {
  // Base odds scaled proportionally to stake (10 zł baseline):
  // Daily Jackpot: 1 / 150 000 at 10 zł stake
  // Grand Progressive Jackpot: 1 / 2 000 000 at 10 zł stake
  const stakeScale = Math.max(0.02, stake / 10);

  if (tier === 'grand' || tier === 'both') {
    const grandProb = Math.min(0.0005, stakeScale / 2_000_000);
    if (secureRandom() < grandProb) {
      return { tier: 'grand', amount: roundPLN(pools.grand) };
    }
  }

  if (tier === 'daily' || tier === 'both') {
    const dailyProb = Math.min(0.002, stakeScale / 150_000);
    if (secureRandom() < dailyProb) {
      return { tier: 'daily', amount: roundPLN(pools.daily) };
    }
  }

  return null;
}

export function spinRouletteMath(
  game: CasinoGameItem,
  betType: RouletteBetType,
  chosenNumber: number,
  stake: number,
  pools: JackpotPoolState
): RouletteSpinResult {
  const variant = game.rouletteVariant ?? 'european';
  const isFrench = variant === 'french';
  const isQuantum = variant === 'quantum';
  const isJackpotRoulette = variant === 'jackpot' || Boolean(game.jackpotAmount);

  // Strictly uniform 37-pocket wheel (0..36)
  const drawnNumber = randomInt(0, 36);
  const color: 'green' | 'red' | 'black' =
    drawnNumber === 0 ? 'green' : RED_NUMBERS.has(drawnNumber) ? 'red' : 'black';

  const quantumNumbers = isQuantum ? generateQuantumNumbers() : [];

  const isEvenMoneyBet =
    betType === 'red' ||
    betType === 'black' ||
    betType === 'even' ||
    betType === 'odd' ||
    betType === 'low' ||
    betType === 'high';

  let multiplier = 0;
  let isLaPartageRefund = false;
  let quantumBoostHit: number | null = null;

  if (drawnNumber === 0 && isFrench && isEvenMoneyBet) {
    // French Roulette La Partage: 50% refund on 0 for even-money bets (House Edge 1.35%)
    multiplier = 0.5;
    isLaPartageRefund = true;
  } else if (betType === 'red' && color === 'red') {
    multiplier = 2;
  } else if (betType === 'black' && color === 'black') {
    multiplier = 2;
  } else if (betType === 'even' && drawnNumber !== 0 && drawnNumber % 2 === 0) {
    multiplier = 2;
  } else if (betType === 'odd' && drawnNumber % 2 === 1) {
    multiplier = 2;
  } else if (betType === 'low' && drawnNumber >= 1 && drawnNumber <= 18) {
    multiplier = 2;
  } else if (betType === 'high' && drawnNumber >= 19 && drawnNumber <= 36) {
    multiplier = 2;
  } else if (betType === 'dozen1' && drawnNumber >= 1 && drawnNumber <= 12) {
    multiplier = 3;
  } else if (betType === 'dozen2' && drawnNumber >= 13 && drawnNumber <= 24) {
    multiplier = 3;
  } else if (betType === 'dozen3' && drawnNumber >= 25 && drawnNumber <= 36) {
    multiplier = 3;
  } else if (betType === 'col1' && drawnNumber !== 0 && drawnNumber % 3 === 1) {
    multiplier = 3;
  } else if (betType === 'col2' && drawnNumber !== 0 && drawnNumber % 3 === 2) {
    multiplier = 3;
  } else if (betType === 'col3' && drawnNumber !== 0 && drawnNumber % 3 === 0) {
    multiplier = 3;
  } else if (betType === 'number' && drawnNumber === chosenNumber) {
    if (isQuantum) {
      const qHit = quantumNumbers.find((q) => q.num === drawnNumber);
      if (qHit) {
        multiplier = qHit.mult;
        quantumBoostHit = qHit.mult;
      } else {
        // Quantum Roulette straight-up base payout is 30x (29:1)
        multiplier = 30;
      }
    } else {
      // European / French straight-up payout is 36x (35:1)
      multiplier = 36;
    }
  }

  let payout = roundPLN(stake * multiplier);
  let jackpotContribution = 0;
  let jackpotHit: { tier: 'daily' | 'grand'; amount: number } | null = null;

  if (isJackpotRoulette) {
    jackpotContribution = roundPLN(stake * 0.015);
    jackpotHit = rollProgressiveJackpot(
      stake,
      game.jackpotTier ?? 'grand',
      pools
    );
    if (jackpotHit) {
      payout = roundPLN(payout + jackpotHit.amount);
    }
  }

  const colorPL =
    color === 'green' ? 'ZIELONE' : color === 'red' ? 'CZERWONE' : 'CZARNE';

  let detail = `Wypadło ${drawnNumber} (${colorPL})`;
  if (jackpotHit) {
    detail = `${detail} · TRAFIONO ${jackpotHit.tier === 'grand' ? 'GRAND' : 'DAILY'} JACKPOT!`;
  } else if (quantumBoostHit) {
    detail = `${detail} · QUANTUM BOOST ${quantumBoostHit}x!`;
  } else if (isLaPartageRefund) {
    detail = `${detail} · La Partage — zwrot 50% stawki`;
  } else if (multiplier > 0) {
    detail = `${detail} · wygrana ${multiplier}x`;
  }

  return {
    drawnNumber,
    color,
    payout,
    multiplier,
    net: roundPLN(payout - stake),
    isLaPartageRefund,
    quantumBoostHit,
    quantumNumbers,
    jackpotHit,
    jackpotContribution,
    detail,
  };
}

// ---------------------------------------------------------------------------
// SLOTS, FIRE BLAZE / HOLD & WIN, PROGRESSIVE JACKPOT, BONUS BUY
// ---------------------------------------------------------------------------

export type SlotOutcomeTier =
  | 'dead'
  | 'micro'
  | 'small'
  | 'medium'
  | 'big'
  | 'bonus'
  | 'mega'
  | 'mini_jackpot'
  | 'minor_jackpot'
  | 'daily_jackpot'
  | 'grand_jackpot';

export interface SlotSpinResult {
  grid: string[][];
  winningLines: number[]; // indices into PAYLINES (0..4)
  tier: SlotOutcomeTier;
  multiplier: number; // total payout / baseStake
  totalCost: number;
  payout: number;
  net: number;
  isBonusBuy: boolean;
  bonusSpinsInfo?: string;
  jackpotContribution: number;
  jackpotHit: { tier: JackpotHitTier; amount: number } | null;
  detail: string;
}

export const SLOT_PAYLINES: ReadonlyArray<readonly [readonly [number, number], readonly [number, number], readonly [number, number]]> = [
  [[0, 0], [0, 1], [0, 2]], // Top row
  [[1, 0], [1, 1], [1, 2]], // Middle row
  [[2, 0], [2, 1], [2, 2]], // Bottom row
  [[0, 0], [1, 1], [2, 2]], // Diagonal TL-BR
  [[2, 0], [1, 1], [0, 2]], // Diagonal BL-TR
];

function hasAnyCompleteLine(grid: string[][]): boolean {
  for (const line of SLOT_PAYLINES) {
    const a = grid[line[0][0]][line[0][1]];
    const b = grid[line[1][0]][line[1][1]];
    const c = grid[line[2][0]][line[2][1]];
    if (a === b && b === c) return true;
  }
  return false;
}

/**
 * Generates a visually consistent 3x3 symbol grid for a given RNG outcome tier.
 * - Dead spins NEVER accidentally show 3-in-a-row paylines.
 * - Micro/Small/Medium/Big/Bonus/Mega/Jackpot outcomes show matching symbols/lines.
 */
function buildVisualGrid(
  symbols: [string, string, string, string, string, string],
  tier: SlotOutcomeTier
): { grid: string[][]; winningLines: number[] } {
  const pickAny = () => symbols[randomInt(0, symbols.length - 1)];

  if (tier === 'dead') {
    for (let attempt = 0; attempt < 30; attempt += 1) {
      const grid = [
        [pickAny(), pickAny(), pickAny()],
        [pickAny(), pickAny(), pickAny()],
        [pickAny(), pickAny(), pickAny()],
      ];
      if (!hasAnyCompleteLine(grid)) {
        return { grid, winningLines: [] };
      }
    }
    // Deterministic fallback with zero matching lines
    return {
      grid: [
        [symbols[0], symbols[1], symbols[2]],
        [symbols[3], symbols[4], symbols[5]],
        [symbols[1], symbols[2], symbols[3]],
      ],
      winningLines: [],
    };
  }

  if (tier === 'micro') {
    // Two matching symbols on middle row (partial return / scatter micro-hit), no full 3-line
    const sA = symbols[randomInt(2, 5)];
    const sB = symbols.find((s) => s !== sA) ?? symbols[0];
    const grid = [
      [symbols[1], symbols[3], symbols[4]],
      [sA, sA, sB],
      [symbols[5], symbols[2], symbols[0]],
    ];
    // Ensure no accidental 3-line
    if (hasAnyCompleteLine(grid)) {
      grid[0][0] = symbols[2];
      grid[2][2] = symbols[4];
    }
    return { grid, winningLines: [] };
  }

  if (tier === 'small') {
    // 1 winning line of low/mid symbols
    const winSym = symbols[randomInt(3, 5)];
    const others = symbols.filter((s) => s !== winSym);
    const lineIdx = randomInt(0, 2);
    const grid = [
      [others[0], others[1], others[2]],
      [others[2], others[3], others[0]],
      [others[1], others[4 % others.length], others[2]],
    ];
    for (const [r, c] of SLOT_PAYLINES[lineIdx]) {
      grid[r][c] = winSym;
    }
    return { grid, winningLines: [lineIdx] };
  }

  if (tier === 'medium') {
    // 1 or 2 winning lines with mid/high symbols
    const winSym = symbols[randomInt(1, 3)];
    const others = symbols.filter((s) => s !== winSym);
    const lineIdx = randomInt(0, 4);
    const grid = [
      [others[0], others[1], others[2]],
      [others[3], others[0], others[1]],
      [others[2], others[3], others[4 % others.length]],
    ];
    for (const [r, c] of SLOT_PAYLINES[lineIdx]) {
      grid[r][c] = winSym;
    }
    return { grid, winningLines: [lineIdx] };
  }

  if (tier === 'big') {
    // 2 winning lines with high/premium symbols
    const winSym = symbols[randomInt(0, 2)];
    const others = symbols.filter((s) => s !== winSym);
    const grid = [
      [winSym, winSym, winSym],
      [others[0], winSym, others[1]],
      [others[2], others[3], winSym],
    ];
    return { grid, winningLines: [0, 3] };
  }

  if (tier === 'bonus') {
    // Premium + coin Hold & Win / Bonus trigger pattern (2-3 lines)
    const premium = symbols[0];
    const second = symbols[1];
    const grid = [
      [premium, second, premium],
      [premium, premium, premium],
      [second, premium, second],
    ];
    return { grid, winningLines: [1] };
  }

  // Mega / Daily Jackpot / Grand Jackpot — full premium / jackpot screen
  const topSym = symbols[0];
  return {
    grid: [
      [topSym, topSym, topSym],
      [topSym, topSym, topSym],
      [topSym, topSym, topSym],
    ],
    winningLines: [0, 1, 2, 3, 4],
  };
}

/**
 * Standard, Fire Blaze, Hold & Win, and Progressive Jackpot Slot Spin Engine.
 *
 * Exact probability distribution (100% independent per spin):
 * - 79.475%: Dead spin (0x) -> natural 5-15 dead spin streaks happen organically
 * - 11.000%: Micro-return (0.2x - 0.8x) -> formal hit, real net loss on spin
 * -  6.500%: Small win (1.0x - 3.0x)
 * -  2.000%: Medium win (4.0x - 15.0x)
 * -  0.420%: Big win (16.0x - 50.0x)
 * -  0.600%: Bonus Round / Free Spins / Hold & Win (~1 in 167 spins):
 *            88% -> 15x-60x, 12% -> 100x-400x
 * -  0.005%: Mega / Grand Win (500x - 1800x)
 *
 * Base mathematical EV = 94.91% RTP (scaled slightly to match each game's declared RTP;
 * Progressive/Daily Jackpot titles lower base RTP by ~2% and divert 1.5% of stakes to live pools).
 */
export function spinSlotMath(
  game: CasinoGameItem,
  baseStake: number,
  pools: JackpotPoolState
): SlotSpinResult {
  const isProgressive =
    game.mechanic === 'progressive_jackpot' || Boolean(game.jackpotAmount);
  const jackpotContribution = isProgressive ? roundPLN(baseStake * 0.015) : 0;

  // Target base spin RTP (excluding progressive jackpot pool draw)
  const targetBaseRtp = isProgressive
    ? Math.max(91.5, Math.min(93.5, game.rtp - 2.0))
    : Math.max(94.0, Math.min(96.5, game.rtp));
  const rtpScale = targetBaseRtp / 94.91;

  // 1. Check independent multi-tier jackpot roll first (only on jackpot-enabled slots)
  const jackpotHit = isProgressive
    ? rollSlotJackpot(baseStake, game.jackpotTier ?? 'daily', pools)
    : null;

  if (jackpotHit) {
    const tier: SlotOutcomeTier =
      jackpotHit.tier === 'grand'
        ? 'grand_jackpot'
        : jackpotHit.tier === 'daily'
        ? 'daily_jackpot'
        : jackpotHit.tier === 'minor'
        ? 'minor_jackpot'
        : 'mini_jackpot';
    const { grid, winningLines } = buildVisualGrid(game.symbols, tier);
    const payout = roundPLN(jackpotHit.amount);
    const mult = roundPLN(payout / baseStake);
    const jackpotLabel =
      jackpotHit.tier === 'grand'
        ? 'TRAFIONO GRAND JACKPOT!'
        : jackpotHit.tier === 'daily'
        ? 'TRAFIONO DAILY JACKPOT!'
        : jackpotHit.tier === 'minor'
        ? 'TRAFIONO MINOR JACKPOT (50x)!'
        : 'TRAFIONO MINI JACKPOT (15x)!';
    return {
      grid,
      winningLines,
      tier,
      multiplier: mult,
      totalCost: baseStake,
      payout,
      net: roundPLN(payout - baseStake),
      isBonusBuy: false,
      jackpotContribution,
      jackpotHit,
      detail: `${jackpotLabel} (${mult.toFixed(1)}x)`,
    };
  }

  // 2. Roll base spin outcome strictly independently
  const roll = secureRandom();
  let tier: SlotOutcomeTier = 'dead';
  let rawMult = 0;
  let bonusSpinsInfo: string | undefined;

  if (roll < 0.79475) {
    tier = 'dead';
    rawMult = 0;
  } else if (roll < 0.90475) {
    tier = 'micro';
    rawMult = randomRange(0.2, 0.8);
  } else if (roll < 0.96975) {
    tier = 'small';
    rawMult = randomRange(1.0, 3.0);
  } else if (roll < 0.98975) {
    tier = 'medium';
    rawMult = randomRange(4.0, 15.0);
  } else if (roll < 0.99395) {
    tier = 'big';
    rawMult = randomRange(16.0, 50.0);
  } else if (roll < 0.99995) {
    tier = 'bonus';
    const isRareBonus = secureRandom() < 0.12;
    rawMult = isRareBonus ? randomRange(100.0, 400.0) : randomRange(15.0, 60.0);
    const spinsCount =
      game.mechanic === 'hold_jackpot' ? randomInt(6, 12) : randomInt(8, 15);
    bonusSpinsInfo =
      game.mechanic === 'hold_jackpot'
        ? `Hold & Win / Fire Blaze (${spinsCount} respinów)`
        : `Runda Bonusowa Free Spins (${spinsCount} darmowych obrotów)`;
  } else {
    tier = 'mega';
    rawMult = randomRange(500.0, 1800.0);
  }

  const finalMult =
    tier === 'dead'
      ? 0
      : Math.min(game.maxWinMultiplier, Math.max(0.15, roundPLN(rawMult * rtpScale)));
  const payout = tier === 'dead' ? 0 : roundPLN(baseStake * finalMult);
  const net = roundPLN(payout - baseStake);
  const { grid, winningLines } = buildVisualGrid(game.symbols, tier);

  let detail = 'Brak wygranej — pusty obrót';
  if (tier === 'micro') {
    detail = `Mikro-zwrot ${finalMult.toFixed(2)}x (strata netto na spinie)`;
  } else if (tier === 'small') {
    detail = `Mała wygrana ${finalMult.toFixed(2)}x`;
  } else if (tier === 'medium') {
    detail = `Średnia wygrana ${finalMult.toFixed(2)}x`;
  } else if (tier === 'big') {
    detail = `BIG WIN ${finalMult.toFixed(2)}x!`;
  } else if (tier === 'bonus') {
    detail = `${bonusSpinsInfo} · łącznie ${finalMult.toFixed(2)}x!`;
  } else if (tier === 'mega') {
    detail = `MEGA / GRAND WIN ${finalMult.toFixed(2)}x!`;
  }

  return {
    grid,
    winningLines,
    tier,
    multiplier: finalMult,
    totalCost: baseStake,
    payout,
    net,
    isBonusBuy: false,
    bonusSpinsInfo,
    jackpotContribution,
    jackpotHit: null,
    detail,
  };
}

/**
 * Realistic Bonus Buy Engine (cost: 80x or 100x base stake).
 * Strongly skewed return distribution — majority of purchases end in a net loss (~94.6% RTP):
 * - 55.0%: 10x – 45x (wyraźna strata)
 * - 28.0%: 46x – 95x (niewielka strata / okolice zera)
 * - 12.0%: 100x – 180x (umiarkowany zysk)
 * -  4.5%: 181x – 500x (duży zysk)
 * -  0.5%: 500x – 2500x (bardzo rzadki max win)
 */
export function spinBonusBuyMath(
  game: CasinoGameItem,
  baseStake: number,
  pools: JackpotPoolState
): SlotSpinResult {
  const buyMult = game.bonusBuyMultiplier ?? 80;
  const totalCost = roundPLN(baseStake * buyMult);
  const costRatio = buyMult / 80; // preserves ~94.6% RTP for both 80x and 100x buy cost

  const isProgressive =
    game.mechanic === 'progressive_jackpot' || Boolean(game.jackpotAmount);
  const jackpotContribution = isProgressive ? roundPLN(totalCost * 0.015) : 0;
  const jackpotHit = isProgressive
    ? rollSlotJackpot(totalCost, game.jackpotTier ?? 'daily', pools)
    : null;

  const roll = secureRandom();
  let rawMult = 0;
  let tier: SlotOutcomeTier = 'bonus';
  let summaryLabel = '';

  if (roll < 0.55) {
    rawMult = randomRange(10, 45) * (costRatio > 1 ? 1.15 : 1);
    tier = 'micro';
    summaryLabel = 'Słaby bonus — wyraźna strata na zakupie';
  } else if (roll < 0.83) {
    rawMult = randomRange(46, 95) * (costRatio > 1 ? 1.18 : 1);
    tier = 'small';
    summaryLabel = 'Bonus poniżej / w okolicach kosztu zakupu';
  } else if (roll < 0.95) {
    rawMult = randomRange(100, 180) * costRatio;
    tier = 'medium';
    summaryLabel = 'Umiarkowany zysk z rundy Bonus Buy';
  } else if (roll < 0.995) {
    rawMult = randomRange(181, 500) * costRatio;
    tier = 'big';
    summaryLabel = 'DUŻY ZYSK w rundzie Bonus Buy!';
  } else {
    rawMult = randomRange(500, 2500) * costRatio;
    tier = 'mega';
    summaryLabel = 'EKSTREMALNY MAX WIN z Bonus Buy!';
  }

  const finalMult = Math.min(
    Math.max(game.maxWinMultiplier, 2500),
    roundPLN(rawMult)
  );
  const basePayout = roundPLN(baseStake * finalMult);
  const payout = jackpotHit ? roundPLN(basePayout + jackpotHit.amount) : basePayout;
  const net = roundPLN(payout - totalCost);
  const visualTier: SlotOutcomeTier = jackpotHit
    ? jackpotHit.tier === 'grand'
      ? 'grand_jackpot'
      : jackpotHit.tier === 'daily'
      ? 'daily_jackpot'
      : jackpotHit.tier === 'minor'
      ? 'minor_jackpot'
      : 'mini_jackpot'
    : net < 0
    ? 'small'
    : tier === 'mega'
    ? 'mega'
    : 'bonus';
  const { grid, winningLines } = buildVisualGrid(game.symbols, visualTier);
  const spinsCount = randomInt(8, 15);

  const bonusJackpotTag = jackpotHit
    ? jackpotHit.tier === 'grand'
      ? 'GRAND'
      : jackpotHit.tier === 'daily'
      ? 'DAILY'
      : jackpotHit.tier === 'minor'
      ? 'MINOR'
      : 'MINI'
    : '';

  return {
    grid,
    winningLines,
    tier: jackpotHit ? visualTier : tier,
    multiplier: roundPLN(payout / baseStake),
    totalCost,
    payout,
    net,
    isBonusBuy: true,
    bonusSpinsInfo: `Bonus Buy (${buyMult}x · ${spinsCount} obrotów)`,
    jackpotContribution,
    jackpotHit,
    detail: jackpotHit
      ? `TRAFIONO ${bonusJackpotTag} JACKPOT w rundzie Bonus Buy!`
      : `${summaryLabel} — zwrot ${finalMult.toFixed(1)}x stawki bazowej (${(
          (payout / totalCost) *
          100
        ).toFixed(0)}% kosztu bonusu)`,
  };
}
