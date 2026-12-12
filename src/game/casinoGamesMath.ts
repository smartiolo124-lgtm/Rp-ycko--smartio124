import { randomInt, roundPLN, secureRandom } from './casinoMath';

// ============================================================================
// SUBTLE SYNTHESIZED CASINO SOUND EFFECTS (Web Audio API)
// ============================================================================

let sharedAudioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playCasinoSfx(
  kind: 'dice' | 'card' | 'gem' | 'win' | 'big_win' | 'mega_win' | 'loss' | 'boom' | 'click',
  muted = false
): void {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const tone = (
    freq: number,
    dur: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.06,
    delay = 0,
    endFreq?: number
  ) => {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + delay);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + delay + dur);
      }
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(gainVal, now + delay + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    } catch {
      // Ignore audio errors
    }
  };

  if (kind === 'click') {
    tone(520, 0.04, 'sine', 0.04);
  } else if (kind === 'dice') {
    tone(290, 0.05, 'triangle', 0.06, 0, 180);
    tone(360, 0.05, 'triangle', 0.05, 0.07, 220);
    tone(420, 0.06, 'triangle', 0.05, 0.14, 260);
  } else if (kind === 'card') {
    tone(640, 0.05, 'sine', 0.04, 0, 340);
  } else if (kind === 'gem') {
    tone(740, 0.09, 'sine', 0.06, 0, 980);
  } else if (kind === 'win') {
    tone(523.25, 0.11, 'triangle', 0.07, 0);
    tone(659.25, 0.11, 'triangle', 0.07, 0.08);
    tone(783.99, 0.18, 'triangle', 0.08, 0.16);
  } else if (kind === 'big_win') {
    // Rich celebratory 5-note rising fanfare + harmonic octave shimmer
    tone(523.25, 0.12, 'triangle', 0.08, 0); // C5
    tone(659.25, 0.12, 'triangle', 0.08, 0.08); // E5
    tone(783.99, 0.12, 'triangle', 0.085, 0.16); // G5
    tone(880.0, 0.14, 'triangle', 0.085, 0.24); // A5
    tone(1046.5, 0.34, 'triangle', 0.095, 0.33); // C6
    tone(523.25, 0.34, 'sine', 0.055, 0.33); // warm C5 octave bed
    tone(1318.51, 0.24, 'sine', 0.05, 0.42); // bright E6 sparkle
  } else if (kind === 'mega_win') {
    // Grand jackpot / mega-win coin cascade + triumphal brass chord
    tone(523.25, 0.1, 'triangle', 0.08, 0); // C5
    tone(659.25, 0.1, 'triangle', 0.08, 0.065); // E5
    tone(783.99, 0.1, 'triangle', 0.085, 0.13); // G5
    tone(1046.5, 0.12, 'triangle', 0.09, 0.195); // C6
    tone(1318.51, 0.12, 'sine', 0.075, 0.26); // E6
    tone(1567.98, 0.16, 'sine', 0.08, 0.325); // G6
    // Triumphal sustained fanfare chord
    tone(523.25, 0.55, 'sawtooth', 0.045, 0.42); // C5 warmth
    tone(783.99, 0.55, 'triangle', 0.08, 0.42); // G5
    tone(1046.5, 0.55, 'triangle', 0.095, 0.42); // C6
    tone(1318.51, 0.52, 'sine', 0.07, 0.45); // E6
    tone(2093.0, 0.35, 'sine', 0.04, 0.56); // C7 shimmer
  } else if (kind === 'loss') {
    tone(240, 0.16, 'sawtooth', 0.04, 0, 140);
  } else if (kind === 'boom') {
    tone(140, 0.25, 'sawtooth', 0.08, 0, 42);
  }
}

export function playCasinoOutcomeSfx(
  payout: number,
  cost: number,
  muted = false,
  options?: { isWin?: boolean; isJackpot?: boolean }
): void {
  const isWin = options?.isWin ?? payout >= cost;
  if (payout <= 0 || (!isWin && payout < cost)) {
    playCasinoSfx('loss', muted);
    return;
  }
  const mult = cost > 0 ? payout / cost : 0;
  if (options?.isJackpot || mult >= 15) {
    playCasinoSfx('mega_win', muted);
  } else if (mult >= 4) {
    playCasinoSfx('big_win', muted);
  } else {
    playCasinoSfx('win', muted);
  }
}

// ============================================================================
// CRYPTOGRAPHIC FISHER-YATES SHUFFLE HELPER
// ============================================================================

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(secureRandom() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

// ============================================================================
// 1. DICE / KOŚCI (2-Dice Real 36-Outcome Table & Exact 0–100 Slider)
// ============================================================================

export type TwoDiceBetKind =
  | 'low' // sum 2..6 (15/36 = 41.67% -> 2.30x = 95.83% RTP)
  | 'seven' // sum === 7 (6/36 = 16.67% -> 5.75x = 95.83% RTP)
  | 'high' // sum 8..12 (15/36 = 41.67% -> 2.30x = 95.83% RTP)
  | 'double' // d1 === d2 (6/36 = 16.67% -> 5.75x = 95.83% RTP)
  | 'even' // sum even (18/36 = 50.00% -> 1.92x = 96.00% RTP)
  | 'odd' // sum odd (18/36 = 50.00% -> 1.92x = 96.00% RTP)
  | 'exact'; // exact sum 2..12

export const TWO_DICE_EXACT_MULTIPLIERS: Record<number, number> = {
  2: 34, // 1/36 -> 94.44% RTP
  3: 17, // 2/36 -> 94.44% RTP
  4: 11.4, // 3/36 -> 95.00% RTP
  5: 8.6, // 4/36 -> 95.56% RTP
  6: 6.9, // 5/36 -> 95.83% RTP
  7: 5.75, // 6/36 -> 95.83% RTP
  8: 6.9,
  9: 8.6,
  10: 11.4,
  11: 17,
  12: 34,
};

export const TWO_DICE_EXACT_WAYS: Record<number, number> = {
  2: 1,
  3: 2,
  4: 3,
  5: 4,
  6: 5,
  7: 6,
  8: 5,
  9: 4,
  10: 3,
  11: 2,
  12: 1,
};

export interface TwoDiceRollResult {
  d1: number;
  d2: number;
  sum: number;
  isDouble: boolean;
  won: boolean;
  multiplier: number;
  payout: number;
  net: number;
  detail: string;
}

export function getTwoDiceMultiplier(bet: TwoDiceBetKind, exactSum = 7): number {
  switch (bet) {
    case 'low':
    case 'high':
      return 2.3;
    case 'seven':
    case 'double':
      return 5.75;
    case 'even':
    case 'odd':
      return 1.92;
    case 'exact':
      return TWO_DICE_EXACT_MULTIPLIERS[exactSum] ?? 5.75;
  }
}

export function getTwoDiceWinChancePct(bet: TwoDiceBetKind, exactSum = 7): number {
  switch (bet) {
    case 'low':
    case 'high':
      return (15 / 36) * 100;
    case 'seven':
    case 'double':
      return (6 / 36) * 100;
    case 'even':
    case 'odd':
      return 50;
    case 'exact':
      return ((TWO_DICE_EXACT_WAYS[exactSum] ?? 6) / 36) * 100;
  }
}

export function rollTwoDiceMath(
  bet: TwoDiceBetKind,
  exactSum: number,
  stake: number
): TwoDiceRollResult {
  const d1 = randomInt(1, 6);
  const d2 = randomInt(1, 6);
  const sum = d1 + d2;
  const isDouble = d1 === d2;

  let won = false;
  let betLabel = '';
  if (bet === 'low') {
    won = sum >= 2 && sum <= 6;
    betLabel = 'Małe (2–6)';
  } else if (bet === 'seven') {
    won = sum === 7;
    betLabel = 'Siódemka (7)';
  } else if (bet === 'high') {
    won = sum >= 8 && sum <= 12;
    betLabel = 'Duże (8–12)';
  } else if (bet === 'double') {
    won = isDouble;
    betLabel = 'Dublet';
  } else if (bet === 'even') {
    won = sum % 2 === 0;
    betLabel = 'Parzyste';
  } else if (bet === 'odd') {
    won = sum % 2 === 1;
    betLabel = 'Nieparzyste';
  } else {
    won = sum === exactSum;
    betLabel = `Dokładna suma ${exactSum}`;
  }

  const multiplier = won ? getTwoDiceMultiplier(bet, exactSum) : 0;
  const payout = won ? roundPLN(stake * multiplier) : 0;
  return {
    d1,
    d2,
    sum,
    isDouble,
    won,
    multiplier,
    payout,
    net: roundPLN(payout - stake),
    detail: `Kości [${d1} + ${d2} = ${sum}] · Zakład: ${betLabel}`,
  };
}

export interface SliderDiceRollResult {
  rolled: number; // 0.00 .. 99.99
  target: number;
  direction: 'over' | 'under';
  winChancePct: number;
  won: boolean;
  multiplier: number;
  payout: number;
  net: number;
  detail: string;
}

export function getSliderDiceStats(
  target: number,
  direction: 'over' | 'under'
): { winChancePct: number; multiplier: number } {
  const clamped = Math.max(5, Math.min(95, Math.round(target)));
  const winChancePct = direction === 'over' ? 100 - clamped : clamped;
  // Real crypto/online casino Dice: 98.0% RTP (2.0% house edge)
  const multiplier = Math.max(1.02, Math.floor((98 / winChancePct) * 100) / 100);
  return { winChancePct, multiplier };
}

export function rollSliderDiceMath(
  target: number,
  direction: 'over' | 'under',
  stake: number
): SliderDiceRollResult {
  // Exact 10,000 uniform outcomes: 0.00 .. 99.99
  const rolled = Math.floor(secureRandom() * 10000) / 100;
  const clamped = Math.max(5, Math.min(95, Math.round(target)));
  const { winChancePct, multiplier: potentialMult } = getSliderDiceStats(clamped, direction);
  // Boundary matches exact probability: under -> [0.00, target) = target%; over -> [target, 99.99] = (100-target)%
  const won = direction === 'over' ? rolled >= clamped : rolled < clamped;
  const multiplier = won ? potentialMult : 0;
  const payout = won ? roundPLN(stake * multiplier) : 0;
  return {
    rolled,
    target: clamped,
    direction,
    winChancePct,
    won,
    multiplier,
    payout,
    net: roundPLN(payout - stake),
    detail: `Kości 100: wynik ${rolled.toFixed(2)} (${direction === 'over' ? `≥ ${clamped}` : `< ${clamped}`})`,
  };
}

// ============================================================================
// 2. BLACKJACK 21 (Real 6-Deck Shoe 312 Cards, Soft Aces, Hit / Stand / Double)
// ============================================================================

export type CardSuit = '♠' | '♥' | '♦' | '♣';
export type CardRank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export interface PlayingCard {
  id: string;
  rank: CardRank;
  suit: CardSuit;
  isRed: boolean;
}

export const SUITS: CardSuit[] = ['♠', '♥', '♦', '♣'];
export const RANKS: CardRank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export function createShuffledShoe(decks = 6, seqStart = 1): PlayingCard[] {
  const shoe: PlayingCard[] = [];
  let seq = seqStart;
  for (let d = 0; d < decks; d += 1) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        seq += 1;
        shoe.push({
          id: `c_${d}_${rank}_${suit}_${seq}_${randomInt(100, 999)}`,
          rank,
          suit,
          isRed: suit === '♥' || suit === '♦',
        });
      }
    }
  }
  return shuffleArray(shoe);
}

export function drawRandomCard(seq: number): PlayingCard {
  const suit = SUITS[randomInt(0, 3)];
  const rank = RANKS[randomInt(0, 12)];
  return {
    id: `c_${Date.now()}_${seq}_${randomInt(1000, 9999)}`,
    rank,
    suit,
    isRed: suit === '♥' || suit === '♦',
  };
}

export function scoreBlackjackHand(cards: PlayingCard[]): {
  total: number;
  soft: boolean;
  isBlackjack: boolean;
  isBust: boolean;
} {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.rank === 'A') {
      total += 11;
      aces += 1;
    } else if (c.rank === 'K' || c.rank === 'Q' || c.rank === 'J') {
      total += 10;
    } else {
      total += Number(c.rank);
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return {
    total,
    soft: aces > 0,
    isBlackjack: cards.length === 2 && total === 21,
    isBust: total > 21,
  };
}

// ============================================================================
// 3. MINES / SAPER KASYNOWY (5×5 Grid — Exact Combinatorial Odds, 97% RTP)
// ============================================================================

export const MINES_GRID_SIZE = 25;

export function generateMinePositions(mineCount: number): Set<number> {
  const safeCount = Math.max(1, Math.min(20, Math.floor(mineCount)));
  const indices = shuffleArray(Array.from({ length: MINES_GRID_SIZE }, (_, i) => i));
  return new Set(indices.slice(0, safeCount));
}

export function getMinesNextSafeChancePct(mineCount: number, revealedSafeCount: number): number {
  const remaining = MINES_GRID_SIZE - revealedSafeCount;
  if (remaining <= 0) return 0;
  const safeRemaining = Math.max(0, remaining - mineCount);
  return (safeRemaining / remaining) * 100;
}

/**
 * Exact combinatorial Mines multiplier with 97% RTP (3% edge):
 * mult(k) = 0.97 / Product_{i=0..k-1} ((25 - mines - i) / (25 - i))
 */
export function getMinesMultiplier(mineCount: number, revealedSafeCount: number): number {
  if (revealedSafeCount <= 0) return 1;
  let survivalProb = 1;
  for (let i = 0; i < revealedSafeCount; i += 1) {
    survivalProb *= (MINES_GRID_SIZE - mineCount - i) / (MINES_GRID_SIZE - i);
  }
  if (survivalProb <= 0) return 1;
  return Math.max(1.01, Math.floor((0.97 / survivalProb) * 100) / 100);
}

// ============================================================================
// 4. CRASH (Rakieta — Authentic 97% RTP Aviator Distribution)
// ============================================================================

export function generateCrashPoint(): number {
  // Real Aviator / Crash standard: 3% instant crash at 1.00x,
  // otherwise heavy-tail 0.97 / (1 - u) -> exact 97.0% RTP at any cashout target
  const u = secureRandom();
  if (u < 0.03) return 1.0;
  const raw = 0.97 / (1 - u);
  return Math.min(500, Math.max(1.01, Math.floor(raw * 100) / 100));
}

// ============================================================================
// 5. PLINKO RISK PROFILES (10 Rows — Exact Binomial 96.0%–97.5% RTP)
// ============================================================================

export type PlinkoRiskLevel = 'low' | 'medium' | 'high';

/**
 * Binom(10, k) / 1024 exact expected values:
 * - low:    (2*8.9 + 20*3 + 90*1.4 + 240*1.1 + 420*0.95 + 252*0.5)/1024  = 96.95% RTP
 * - medium: (2*21 + 20*5 + 90*2.0 + 240*1.4 + 420*0.6 + 252*0.35)/1024  = 97.48% RTP
 * - high:   (2*70 + 20*9.5 + 90*2.9 + 240*0.9 + 420*0.3 + 252*0.2)/1024 = 96.04% RTP
 */
export const PLINKO_RISK_BUCKETS: Record<PlinkoRiskLevel, readonly number[]> = {
  low: [8.9, 3, 1.4, 1.1, 0.95, 0.5, 0.95, 1.1, 1.4, 3, 8.9],
  medium: [21, 5, 2.0, 1.4, 0.6, 0.35, 0.6, 1.4, 2.0, 5, 21],
  high: [70, 9.5, 2.9, 0.9, 0.3, 0.2, 0.3, 0.9, 2.9, 9.5, 70],
};

export const PLINKO_BUCKET_PROBS_PCT: readonly number[] = [
  0.1, 0.98, 4.39, 11.72, 20.51, 24.61, 20.51, 11.72, 4.39, 0.98, 0.1,
];

export function dropPlinkoWithRiskMath(
  stake: number,
  risk: PlinkoRiskLevel
): { path: number[]; bucketIndex: number; multiplier: number; payout: number; net: number } {
  const path: number[] = [];
  let rights = 0;
  for (let i = 0; i < 10; i += 1) {
    const step = secureRandom() < 0.5 ? 0 : 1;
    path.push(step);
    rights += step;
  }
  const buckets = PLINKO_RISK_BUCKETS[risk];
  const multiplier = buckets[rights];
  const payout = roundPLN(stake * multiplier);
  return {
    path,
    bucketIndex: rights,
    multiplier,
    payout,
    net: roundPLN(payout - stake),
  };
}

// ============================================================================
// 6. BAKARAT (Punto Banco — Real 8-Deck Shoe & Official 3rd-Card Tableau)
//    Real Odds: Player 44.62% (2.00x, 98.76% RTP), Banker 45.86% (1.95x, 98.94% RTP),
//               Tie 9.52% (9.00x, 85.64% RTP)
// ============================================================================

export type BaccaratBetSide = 'player' | 'banker' | 'tie';

export function getBaccaratCardPoints(card: PlayingCard): number {
  if (card.rank === 'A') return 1;
  if (card.rank === '10' || card.rank === 'J' || card.rank === 'Q' || card.rank === 'K') return 0;
  return Number(card.rank);
}

export function scoreBaccaratHand(cards: PlayingCard[]): number {
  const sum = cards.reduce((acc, c) => acc + getBaccaratCardPoints(c), 0);
  return sum % 10;
}

export interface BaccaratRoundResult {
  playerCards: PlayingCard[];
  bankerCards: PlayingCard[];
  playerScore: number;
  bankerScore: number;
  winner: BaccaratBetSide;
  natural: boolean;
  betSide: BaccaratBetSide;
  outcome: 'win' | 'loss' | 'push';
  multiplier: number;
  payout: number;
  net: number;
  detail: string;
}

export function playBaccaratMath(
  shoe: PlayingCard[],
  betSide: BaccaratBetSide,
  stake: number
): { result: BaccaratRoundResult; remainingShoe: PlayingCard[] } {
  let workingShoe = shoe.length < 24 ? createShuffledShoe(8, Date.now() % 1000) : [...shoe];
  const draw = () => {
    if (workingShoe.length === 0) workingShoe = createShuffledShoe(8, Date.now() % 1000);
    return workingShoe.pop()!;
  };

  const playerCards: PlayingCard[] = [draw(), draw()];
  const bankerCards: PlayingCard[] = [draw(), draw()];

  let pScore = scoreBaccaratHand(playerCards);
  let bScore = scoreBaccaratHand(bankerCards);
  const natural = pScore >= 8 || bScore >= 8;

  if (!natural) {
    let playerThirdVal: number | null = null;
    if (pScore <= 5) {
      const p3 = draw();
      playerCards.push(p3);
      playerThirdVal = getBaccaratCardPoints(p3);
      pScore = scoreBaccaratHand(playerCards);
    }

    let bankerDraws = false;
    if (playerThirdVal === null) {
      bankerDraws = bScore <= 5;
    } else if (bScore <= 2) {
      bankerDraws = true;
    } else if (bScore === 3) {
      bankerDraws = playerThirdVal !== 8;
    } else if (bScore === 4) {
      bankerDraws = playerThirdVal >= 2 && playerThirdVal <= 7;
    } else if (bScore === 5) {
      bankerDraws = playerThirdVal >= 4 && playerThirdVal <= 7;
    } else if (bScore === 6) {
      bankerDraws = playerThirdVal === 6 || playerThirdVal === 7;
    }

    if (bankerDraws) {
      bankerCards.push(draw());
      bScore = scoreBaccaratHand(bankerCards);
    }
  }

  const winner: BaccaratBetSide =
    pScore > bScore ? 'player' : bScore > pScore ? 'banker' : 'tie';

  let outcome: 'win' | 'loss' | 'push' = 'loss';
  let multiplier = 0;

  if (winner === 'tie') {
    if (betSide === 'tie') {
      outcome = 'win';
      multiplier = 9.0; // 8:1 + stake = 9x
    } else {
      outcome = 'push';
      multiplier = 1.0; // real casino returns Player/Banker bet on Tie
    }
  } else if (winner === betSide) {
    outcome = 'win';
    multiplier = betSide === 'banker' ? 1.95 : 2.0; // 5% real casino Banker commission
  }

  const payout = multiplier > 0 ? roundPLN(stake * multiplier) : 0;
  const winnerPl = winner === 'player' ? 'GRACZ' : winner === 'banker' ? 'BANKIER' : 'REMIS';

  return {
    remainingShoe: workingShoe,
    result: {
      playerCards,
      bankerCards,
      playerScore: pScore,
      bankerScore: bScore,
      winner,
      natural,
      betSide,
      outcome,
      multiplier,
      payout,
      net: roundPLN(payout - stake),
      detail: `Bakarat: Gracz ${pScore} vs Bankier ${bScore} (${winnerPl})${
        outcome === 'push' ? ' · Zwrot (Remis)' : outcome === 'win' ? ` · ${multiplier.toFixed(2)}x` : ''
      }`,
    },
  };
}

// ============================================================================
// 7. VIDEO POKER — JACKS OR BETTER (Real 52-Card Deck, 9/6 Paytable ~98.4% RTP)
// ============================================================================

export type VideoPokerHandRank =
  | 'royal_flush'
  | 'straight_flush'
  | 'four_kind'
  | 'full_house'
  | 'flush'
  | 'straight'
  | 'three_kind'
  | 'two_pair'
  | 'jacks_or_better'
  | 'nothing';

export const VIDEO_POKER_PAYTABLE: Array<{
  rank: Exclude<VideoPokerHandRank, 'nothing'>;
  label: string;
  multiplier: number;
  realChancePct: string;
}> = [
  { rank: 'royal_flush', label: 'Poker Królewski', multiplier: 250, realChancePct: '0,0025%' },
  { rank: 'straight_flush', label: 'Poker', multiplier: 50, realChancePct: '0,011%' },
  { rank: 'four_kind', label: 'Kareta', multiplier: 25, realChancePct: '0,24%' },
  { rank: 'full_house', label: 'Ful (9x)', multiplier: 9, realChancePct: '1,15%' },
  { rank: 'flush', label: 'Kolor (6x)', multiplier: 6, realChancePct: '1,10%' },
  { rank: 'straight', label: 'Strit', multiplier: 4, realChancePct: '1,12%' },
  { rank: 'three_kind', label: 'Trójka', multiplier: 3, realChancePct: '7,44%' },
  { rank: 'two_pair', label: 'Dwie Pary', multiplier: 2, realChancePct: '12,93%' },
  { rank: 'jacks_or_better', label: 'Para Waletów+ (J–A)', multiplier: 1, realChancePct: '21,46%' },
];

const RANK_VAL: Record<CardRank, number> = {
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  J: 11,
  Q: 12,
  K: 13,
  A: 14,
};

export function evaluateVideoPokerHand(cards: PlayingCard[]): {
  rank: VideoPokerHandRank;
  label: string;
  multiplier: number;
} {
  if (cards.length !== 5) return { rank: 'nothing', label: 'Brak układu', multiplier: 0 };

  const vals = cards.map((c) => RANK_VAL[c.rank]).sort((a, b) => a - b);
  const isFlush = cards.every((c) => c.suit === cards[0].suit);

  const counts = new Map<number, number>();
  for (const v of vals) counts.set(v, (counts.get(v) || 0) + 1);
  const groups = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0]);

  const uniqueVals = Array.from(counts.keys()).sort((a, b) => a - b);
  const isNormalStraight =
    uniqueVals.length === 5 && uniqueVals[4] - uniqueVals[0] === 4;
  const isWheelStraight =
    uniqueVals.length === 5 &&
    uniqueVals[0] === 2 &&
    uniqueVals[1] === 3 &&
    uniqueVals[2] === 4 &&
    uniqueVals[3] === 5 &&
    uniqueVals[4] === 14;
  const isStraight = isNormalStraight || isWheelStraight;
  const isRoyal = isFlush && isNormalStraight && uniqueVals[0] === 10 && uniqueVals[4] === 14;

  if (isRoyal) return { rank: 'royal_flush', label: 'Poker Królewski!', multiplier: 250 };
  if (isFlush && isStraight) return { rank: 'straight_flush', label: 'Poker!', multiplier: 50 };
  if (groups[0][1] === 4) return { rank: 'four_kind', label: 'Kareta!', multiplier: 25 };
  if (groups[0][1] === 3 && groups[1]?.[1] === 2)
    return { rank: 'full_house', label: 'Ful!', multiplier: 9 };
  if (isFlush) return { rank: 'flush', label: 'Kolor!', multiplier: 6 };
  if (isStraight) return { rank: 'straight', label: 'Strit!', multiplier: 4 };
  if (groups[0][1] === 3) return { rank: 'three_kind', label: 'Trójka!', multiplier: 3 };
  if (groups[0][1] === 2 && groups[1]?.[1] === 2)
    return { rank: 'two_pair', label: 'Dwie Pary!', multiplier: 2 };
  if (groups[0][1] === 2 && groups[0][0] >= 11)
    return { rank: 'jacks_or_better', label: 'Para Waletów+ (Zwrot)', multiplier: 1 };

  return { rank: 'nothing', label: 'Brak układu', multiplier: 0 };
}

// ============================================================================
// 8. HI-LO KARTY (Wyższa / Niższa — Real Single-Deck Probabilities, 97% RTP)
// ============================================================================

export function getCardRankNumber(rank: CardRank): number {
  if (rank === 'A') return 1; // Classic Casino Hi-Lo: Ace = 1 (lowest), King = 13 (highest)
  if (rank === 'J') return 11;
  if (rank === 'Q') return 12;
  if (rank === 'K') return 13;
  return Number(rank);
}

export function getHiLoChoiceStats(
  currentCard: PlayingCard,
  remainingDeck: PlayingCard[]
): {
  higherOrEqualPct: number;
  higherOrEqualMult: number;
  lowerOrEqualPct: number;
  lowerOrEqualMult: number;
} {
  const curVal = getCardRankNumber(currentCard.rank);
  const deck = remainingDeck.length > 0 ? remainingDeck : createShuffledShoe(1, 1);
  const total = deck.length;

  let geCount = 0;
  let leCount = 0;
  for (const c of deck) {
    const v = getCardRankNumber(c.rank);
    if (v >= curVal) geCount += 1;
    if (v <= curVal) leCount += 1;
  }

  const geProb = geCount / total;
  const leProb = leCount / total;

  return {
    higherOrEqualPct: geProb * 100,
    higherOrEqualMult:
      geProb > 0 ? Math.max(1.02, Math.floor((0.97 / geProb) * 100) / 100) : 0,
    lowerOrEqualPct: leProb * 100,
    lowerOrEqualMult:
      leProb > 0 ? Math.max(1.02, Math.floor((0.97 / leProb) * 100) / 100) : 0,
  };
}

// ============================================================================
// 9. KENO 20/80 (Real 20-of-80 Hypergeometric Draw · ~94.5%–95.7% RTP)
// ============================================================================

export const KENO_PAYTABLE: Record<number, Record<number, number>> = {
  1: { 1: 3.8 }, // 25.00% -> 95.00% RTP
  2: { 2: 15.8 }, // 6.01% -> 95.00% RTP
  3: { 2: 2.5, 3: 44 }, // 95.74% RTP
  4: { 2: 1.5, 3: 6.5, 4: 115 }, // 95.24% RTP
  5: { 3: 3.5, 4: 25.5, 5: 525 }, // ~94.3% RTP
  6: { 3: 2.0, 4: 10.5, 5: 75, 6: 1200 }, // 94.62% RTP
  7: { 3: 1.25, 4: 4.8, 5: 27, 6: 240, 7: 2800 }, // ~94.5% RTP
  8: { 4: 3.0, 5: 14.0, 6: 100, 7: 1100, 8: 10000 }, // 95.74% RTP
  9: { 4: 2.0, 5: 7.5, 6: 36, 7: 300, 8: 2500, 9: 15000 }, // 94.85% RTP
  10: { 0: 1.8, 5: 4.8, 6: 21, 7: 135, 8: 850, 9: 5500, 10: 28000 }, // ~94.7% RTP
};

function comb(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i += 1) r = (r * (n - i + 1)) / i;
  return r;
}

export function getKenoTierProbabilities(picksCount: number): Array<{
  hits: number;
  mult: number;
  probPct: number;
}> {
  const table = KENO_PAYTABLE[picksCount] || {};
  const denom = comb(80, picksCount);
  return Object.entries(table)
    .map(([hitsStr, mult]) => {
      const hits = Number(hitsStr);
      const p = (comb(20, hits) * comb(60, picksCount - hits)) / denom;
      return { hits, mult, probPct: p * 100 };
    })
    .sort((a, b) => a.hits - b.hits);
}

export interface KenoDrawResult {
  drawnNumbers: number[];
  hits: number[];
  hitCount: number;
  picksCount: number;
  multiplier: number;
  payout: number;
  net: number;
  detail: string;
}

export function playKenoMath(picks: number[], stake: number): KenoDrawResult {
  const pool = shuffleArray(Array.from({ length: 80 }, (_, i) => i + 1));
  const drawnNumbers = pool.slice(0, 20).sort((a, b) => a - b);
  const drawnSet = new Set(drawnNumbers);
  const hits = picks.filter((n) => drawnSet.has(n)).sort((a, b) => a - b);
  const picksCount = picks.length;
  const table = KENO_PAYTABLE[picksCount] || {};
  const multiplier = table[hits.length] ?? 0;
  const payout = multiplier > 0 ? roundPLN(stake * multiplier) : 0;
  return {
    drawnNumbers,
    hits,
    hitCount: hits.length,
    picksCount,
    multiplier,
    payout,
    net: roundPLN(payout - stake),
    detail: `Keno 20/80 (${picksCount} skreśleń) · Trafiono ${hits.length}/${picksCount}${
      multiplier > 0 ? ` · ${multiplier}x` : ''
    }`,
  };
}

// ============================================================================
// 10. KOŁO FORTUNY (Dream Catcher 54 Pola — Prawdziwe Mnożniki 2x i 7x)
// ============================================================================

export type WheelBetTarget = 1 | 2 | 5 | 10 | 20 | 40;
export type WheelSegmentValue = WheelBetTarget | '2x' | '7x';

// Exact 54-segment real casino wheel distribution:
// 1 (23), 2 (15), 5 (7), 10 (4), 20 (2), 40 (1), 2x (1), 7x (1) = 54 segments
export const WHEEL_54_SEGMENTS: WheelSegmentValue[] = [
  1, 2, 1, 5, 1, 2, 10, 1, 2, 1, 20, 1, 2, '2x', 1, 5, 2, 1,
  10, 1, 2, 1, 5, 2, 1, 40, 1, 2, 1, 5, 2, 10, 1, 2, 1, 20,
  1, 2, 5, 1, '7x', 2, 1, 5, 2, 1, 10, 1, 2, 1, 5, 2, 1, 2,
];

export const WHEEL_BET_META: Record<
  WheelBetTarget,
  { count: number; hitProbPct: number; rtpPct: number; colorClass: string }
> = {
  1: { count: 23, hitProbPct: 44.23, rtpPct: 95.34, colorClass: 'bg-amber-400 text-slate-950' },
  2: { count: 15, hitProbPct: 28.85, rtpPct: 95.51, colorClass: 'bg-sky-500 text-white' },
  5: { count: 7, hitProbPct: 13.46, rtpPct: 91.24, colorClass: 'bg-violet-500 text-white' },
  10: { count: 4, hitProbPct: 7.69, rtpPct: 96.58, colorClass: 'bg-emerald-500 text-slate-950' },
  20: { count: 2, hitProbPct: 3.85, rtpPct: 92.74, colorClass: 'bg-orange-500 text-white' },
  40: { count: 1, hitProbPct: 1.92, rtpPct: 90.81, colorClass: 'bg-rose-600 text-white' },
};

export interface WheelSpinOutcome {
  segmentSequence: WheelSegmentValue[];
  finalSegmentIndex: number;
  finalSegment: WheelBetTarget;
  bonusMultStacked: number;
  won: boolean;
  totalPayoutMult: number;
  payout: number;
  net: number;
  detail: string;
}

export function spinDreamCatcherMath(
  betTarget: WheelBetTarget,
  stake: number
): WheelSpinOutcome {
  const segmentSequence: WheelSegmentValue[] = [];
  let bonusMultStacked = 1;
  let finalIdx = 0;
  let finalSeg: WheelBetTarget = 1;

  for (let spin = 0; spin < 8; spin += 1) {
    const idx = randomInt(0, WHEEL_54_SEGMENTS.length - 1);
    const val = WHEEL_54_SEGMENTS[idx];
    segmentSequence.push(val);
    if (val === '2x') {
      bonusMultStacked *= 2;
      continue;
    }
    if (val === '7x') {
      bonusMultStacked *= 7;
      continue;
    }
    finalIdx = idx;
    finalSeg = val;
    break;
  }

  // Fallback if 8 consecutive multiplier segments ever occurred
  if (segmentSequence[segmentSequence.length - 1] === '2x' || segmentSequence[segmentSequence.length - 1] === '7x') {
    const idx = 0;
    segmentSequence.push(WHEEL_54_SEGMENTS[idx]);
    finalIdx = idx;
    finalSeg = 1;
  }

  const won = finalSeg === betTarget;
  // Real Dream Catcher rule: winning bet returns stake + (stake * N * stackedMultiplier)
  const totalPayoutMult = won ? 1 + finalSeg * bonusMultStacked : 0;
  const payout = won ? roundPLN(stake * totalPayoutMult) : 0;

  const multStr = bonusMultStacked > 1 ? ` (z mnożnikiem ${bonusMultStacked}x)` : '';
  return {
    segmentSequence,
    finalSegmentIndex: finalIdx,
    finalSegment: finalSeg,
    bonusMultStacked,
    won,
    totalPayoutMult,
    payout,
    net: roundPLN(payout - stake),
    detail: `Koło Fortuny: wypadło [${finalSeg}]${multStr} · Typ: [${betTarget}]${
      won ? ` · ${totalPayoutMult}x` : ''
    }`,
  };
}
