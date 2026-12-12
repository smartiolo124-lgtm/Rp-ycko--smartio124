import React, { useEffect, useRef, useState } from 'react';
import { Bomb, Gem, Play, Rocket, ShieldCheck, Spade } from 'lucide-react';
import { formatPLN } from '../../game/catalog';
import { roundPLN } from '../../game/casinoMath';
import {
  createShuffledShoe,
  generateCrashPoint,
  generateMinePositions,
  getMinesMultiplier,
  getMinesNextSafeChancePct,
  MINES_GRID_SIZE,
  playCasinoOutcomeSfx,
  playCasinoSfx,
  PlayingCard,
  scoreBlackjackHand,
} from '../../game/casinoGamesMath';
import { CasinoSubgameProps } from './CasinoDiceGame';

// ============================================================================
// 1. BLACKJACK 21
// ============================================================================

function PlayingCardView({ card, hidden = false }: { card?: PlayingCard; hidden?: boolean }) {
  if (hidden || !card) {
    return (
      <div className="w-16 h-24 sm:w-20 sm:h-28 rounded-xl bg-[#13294B] border-2 border-amber-300/70 shadow-lg flex items-center justify-center select-none relative overflow-hidden">
        <div className="absolute inset-1.5 rounded-lg border border-amber-300/35 bg-[repeating-linear-gradient(45deg,rgba(251,191,36,0.12)_0px,rgba(251,191,36,0.12)_4px,transparent_4px,transparent_8px)]" />
        <span className="relative z-10 text-amber-300 text-lg font-serif font-bold">R</span>
      </div>
    );
  }

  return (
    <div
      className={`w-16 h-24 sm:w-20 sm:h-28 rounded-xl bg-[#FCFBF7] border border-slate-300 shadow-[0_8px_16px_rgba(0,0,0,0.4)] p-1.5 sm:p-2 flex flex-col justify-between select-none ${
        card.isRed ? 'text-red-600' : 'text-slate-900'
      }`}
    >
      <div className="flex flex-col items-start leading-none">
        <span className="text-sm sm:text-base font-extrabold font-mono">{card.rank}</span>
        <span className="text-xs sm:text-sm">{card.suit}</span>
      </div>
      <div className="text-center text-2xl sm:text-3xl leading-none">{card.suit}</div>
      <div className="flex flex-col items-end leading-none rotate-180">
        <span className="text-sm sm:text-base font-extrabold font-mono">{card.rank}</span>
        <span className="text-xs sm:text-sm">{card.suit}</span>
      </div>
    </div>
  );
}

type BlackjackPhase = 'idle' | 'player' | 'dealer' | 'result';

export const CasinoBlackjackGame: React.FC<CasinoSubgameProps> = ({
  casinoBalance,
  stake,
  muted,
  onSetLockedStake,
  onRoundComplete,
}) => {
  const [phase, setPhase] = useState<BlackjackPhase>('idle');
  const [playerCards, setPlayerCards] = useState<PlayingCard[]>([]);
  const [dealerCards, setDealerCards] = useState<PlayingCard[]>([]);
  const [activeStake, setActiveStake] = useState<number>(0);
  const [banner, setBanner] = useState<{ text: string; tone: 'win' | 'loss' | 'push' } | null>(
    null
  );

  const shoeRef = useRef<PlayingCard[]>(createShuffledShoe(6, 1));
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      onSetLockedStake?.(0);
    };
  }, [onSetLockedStake]);

  const nextCard = () => {
    if (shoeRef.current.length < 24) {
      shoeRef.current = createShuffledShoe(6, Date.now() % 1000);
    }
    return shoeRef.current.pop()!;
  };

  const settleHand = (
    pCards: PlayingCard[],
    dCards: PlayingCard[],
    wager: number,
    outcome: 'blackjack' | 'win' | 'push' | 'loss' | 'bust'
  ) => {
    const pScore = scoreBlackjackHand(pCards).total;
    const dScore = scoreBlackjackHand(dCards).total;

    let payout = 0;
    let text = '';
    let tone: 'win' | 'loss' | 'push' = 'loss';
    let detail = '';

    if (outcome === 'blackjack') {
      payout = roundPLN(wager * 2.5);
      text = `BLACKJACK 21! Wygrana +${formatPLN(payout)}`;
      tone = 'win';
      detail = `Blackjack 21 (3:2) · Ty ${pScore} vs Krupier ${dScore}`;
    } else if (outcome === 'win') {
      payout = roundPLN(wager * 2);
      text = `Wygrana! +${formatPLN(payout)} (${pScore} vs ${dScore})`;
      tone = 'win';
      detail = `Blackjack wygrana · Ty ${pScore} vs Krupier ${dScore}`;
    } else if (outcome === 'push') {
      payout = roundPLN(wager);
      text = `Remis (${pScore} vs ${dScore}) · Zwrot stawki`;
      tone = 'push';
      detail = `Blackjack remis · zwrot ${formatPLN(wager)}`;
    } else if (outcome === 'bust') {
      payout = 0;
      text = `Fura (${pScore} pkt) · Strata ${formatPLN(wager)}`;
      tone = 'loss';
      detail = `Blackjack fura (${pScore} pkt)`;
    } else {
      payout = 0;
      text = `Krupier wygrywa (${dScore} vs ${pScore})`;
      tone = 'loss';
      detail = `Blackjack przegrana · Ty ${pScore} vs Krupier ${dScore}`;
    }

    setPhase('result');
    setBanner({ text, tone });
    setActiveStake(0);
    onSetLockedStake?.(0);
    playCasinoOutcomeSfx(payout, wager, muted, { isWin: tone !== 'loss' });

    onRoundComplete({
      gameTitle: 'Blackjack 21',
      cost: wager,
      payout,
      detail,
      isWin: payout >= wager,
    });
  };

  const runDealerTurn = (pCards: PlayingCard[], initialDealer: PlayingCard[], wager: number) => {
    setPhase('dealer');
    const currentDealer = [...initialDealer];

    const step = () => {
      const dScore = scoreBlackjackHand(currentDealer);
      if (dScore.total < 17) {
        const drawn = nextCard();
        currentDealer.push(drawn);
        setDealerCards([...currentDealer]);
        playCasinoSfx('card', muted);
        const tid = window.setTimeout(step, 380);
        timersRef.current.push(tid);
      } else {
        const pScore = scoreBlackjackHand(pCards);
        const finalDealer = scoreBlackjackHand(currentDealer);
        if (finalDealer.isBlackjack && !pScore.isBlackjack) {
          settleHand(pCards, currentDealer, wager, 'loss');
        } else if (finalDealer.isBust || pScore.total > finalDealer.total) {
          settleHand(pCards, currentDealer, wager, 'win');
        } else if (pScore.total === finalDealer.total) {
          settleHand(pCards, currentDealer, wager, 'push');
        } else {
          settleHand(pCards, currentDealer, wager, 'loss');
        }
      }
    };

    const tid = window.setTimeout(step, 350);
    timersRef.current.push(tid);
  };

  const handleDeal = () => {
    if (phase === 'player' || phase === 'dealer') return;
    if (stake <= 0 || stake > casinoBalance) return;
    clearTimers();
    if (shoeRef.current.length < 60) {
      shoeRef.current = createShuffledShoe(6, Date.now() % 1000);
    }

    const p1 = nextCard();
    const d1 = nextCard();
    const p2 = nextCard();
    const d2 = nextCard();

    const pHand = [p1, p2];
    const dHand = [d1, d2];

    setPlayerCards(pHand);
    setDealerCards(dHand);
    setBanner(null);
    setActiveStake(stake);
    onSetLockedStake?.(stake);
    playCasinoSfx('card', muted);

    const pScore = scoreBlackjackHand(pHand);
    const dScore = scoreBlackjackHand(dHand);

    if (pScore.isBlackjack || dScore.isBlackjack) {
      const tid = window.setTimeout(() => {
        if (pScore.isBlackjack && dScore.isBlackjack) {
          settleHand(pHand, dHand, stake, 'push');
        } else if (pScore.isBlackjack) {
          settleHand(pHand, dHand, stake, 'blackjack');
        } else {
          settleHand(pHand, dHand, stake, 'loss');
        }
      }, 360);
      timersRef.current.push(tid);
      setPhase('dealer');
      return;
    }

    setPhase('player');
  };

  const handleHit = () => {
    if (phase !== 'player') return;
    const drawn = nextCard();
    const nextHand = [...playerCards, drawn];
    setPlayerCards(nextHand);
    playCasinoSfx('card', muted);

    const score = scoreBlackjackHand(nextHand);
    if (score.isBust) {
      settleHand(nextHand, dealerCards, activeStake, 'bust');
    } else if (score.total === 21) {
      runDealerTurn(nextHand, dealerCards, activeStake);
    }
  };

  const handleStand = () => {
    if (phase !== 'player') return;
    playCasinoSfx('click', muted);
    runDealerTurn(playerCards, dealerCards, activeStake);
  };

  const canDouble =
    phase === 'player' && playerCards.length === 2 && casinoBalance >= roundPLN(activeStake * 2);

  const handleDouble = () => {
    if (!canDouble) return;
    const doubledStake = roundPLN(activeStake * 2);
    setActiveStake(doubledStake);
    onSetLockedStake?.(doubledStake);

    const drawn = nextCard();
    const nextHand = [...playerCards, drawn];
    setPlayerCards(nextHand);
    playCasinoSfx('card', muted);

    const score = scoreBlackjackHand(nextHand);
    if (score.isBust) {
      settleHand(nextHand, dealerCards, doubledStake, 'bust');
    } else {
      runDealerTurn(nextHand, dealerCards, doubledStake);
    }
  };

  const playerScore = scoreBlackjackHand(playerCards);
  const dealerVisibleCards = phase === 'player' ? dealerCards.slice(0, 1) : dealerCards;
  const dealerScore = scoreBlackjackHand(dealerVisibleCards);
  const canStart = (phase === 'idle' || phase === 'result') && stake > 0 && stake <= casinoBalance;

  return (
    <div className="space-y-4">
      {/* Felt Blackjack Table */}
      <div className="relative rounded-2xl bg-[#0E4430] border-2 border-emerald-900/90 shadow-inner p-4 sm:p-6 space-y-5 overflow-hidden">
        <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-amber-300/15" />

        {/* Dealer Area */}
        <div className="relative z-10 flex flex-col items-center">
          <div className="flex items-center gap-2 mb-2.5">
            <span className="text-xs uppercase tracking-widest text-emerald-200/80 font-semibold">
              Krupier
            </span>
            {dealerCards.length > 0 && (
              <span className="px-2 py-0.5 rounded bg-slate-950/60 border border-emerald-700/50 text-xs font-mono tabular-nums text-white font-bold">
                {phase === 'player' ? `${dealerScore.total} + ?` : dealerScore.total}
              </span>
            )}
          </div>
          <div className="flex items-center justify-center gap-2 sm:gap-3 min-h-[104px] sm:min-h-[116px] flex-wrap">
            {dealerCards.length === 0 ? (
              <div className="text-xs text-emerald-200/50 italic">
                Rozdaj karty, aby rozpocząć partię
              </div>
            ) : (
              dealerCards.map((c, idx) => (
                <PlayingCardView key={c.id} card={c} hidden={phase === 'player' && idx === 1} />
              ))
            )}
          </div>
        </div>

        {/* Center Felt Banner */}
        <div className="relative z-10 text-center py-1">
          {banner ? (
            <div
              className={`inline-block px-4 py-1.5 rounded-xl border text-xs sm:text-sm font-bold ${
                banner.tone === 'win'
                  ? 'bg-amber-400/20 border-amber-300/60 text-amber-200'
                  : banner.tone === 'push'
                  ? 'bg-slate-900/70 border-slate-400/50 text-slate-100'
                  : 'bg-rose-950/80 border-rose-500/60 text-rose-200'
              }`}
            >
              {banner.text}
            </div>
          ) : (
            <div className="text-[11px] uppercase tracking-[0.18em] text-amber-200/60 font-semibold">
              6 talii ({shoeRef.current.length} kart) · Blackjack 3:2 · Krupier dobiera do 17 · RTP ~99,5%
            </div>
          )}
        </div>

        {/* Player Area */}
        <div className="relative z-10 flex flex-col items-center">
          <div className="flex items-center justify-center gap-2 sm:gap-3 min-h-[104px] sm:min-h-[116px] flex-wrap">
            {playerCards.map((c) => (
              <PlayingCardView key={c.id} card={c} />
            ))}
          </div>
          <div className="flex items-center gap-2 mt-2.5">
            <span className="text-xs uppercase tracking-widest text-emerald-200/80 font-semibold">
              Twoja ręka
            </span>
            {playerCards.length > 0 && (
              <span
                className={`px-2.5 py-0.5 rounded text-xs font-mono tabular-nums font-bold border ${
                  playerScore.isBust
                    ? 'bg-rose-950 border-rose-500 text-rose-200'
                    : playerScore.total === 21
                    ? 'bg-amber-400/25 border-amber-300 text-amber-200'
                    : 'bg-slate-950/60 border-emerald-700/50 text-white'
                }`}
              >
                {playerScore.soft && playerScore.total < 21
                  ? `${playerScore.total - 10} / ${playerScore.total}`
                  : playerScore.total}
              </span>
            )}
            {activeStake > 0 && (
              <span className="text-xs font-mono tabular-nums text-amber-300">
                Stawka: {formatPLN(activeStake)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Controls */}
      {phase === 'player' ? (
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleHit}
            className="min-h-[50px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition-colors"
          >
            Dobierz (Hit)
          </button>
          <button
            type="button"
            onClick={handleStand}
            className="min-h-[50px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm transition-colors"
          >
            Pas (Stand)
          </button>
          <button
            type="button"
            disabled={!canDouble}
            onClick={handleDouble}
            className="min-h-[50px] rounded-xl bg-[#1C2A42] hover:bg-[#253757] disabled:bg-slate-900 disabled:text-slate-600 text-amber-200 border border-amber-400/35 disabled:border-slate-800 font-bold text-sm transition-colors"
          >
            Podwój (2x)
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={!canStart}
          onClick={handleDeal}
          className="w-full min-h-[50px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm sm:text-base transition-colors flex items-center justify-center gap-2"
        >
          <Spade className="w-4 h-4" />
          {phase === 'dealer'
            ? 'Ruch krupiera...'
            : !canStart
            ? 'Za mało środków w kasynie'
            : phase === 'result'
            ? `Rozdaj ponownie · ${formatPLN(stake)}`
            : `Rozdaj karty · ${formatPLN(stake)}`}
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 2. SAPER KASYNOWY (MINES 5×5)
// ============================================================================

const MINE_PRESETS = [1, 3, 5, 10] as const;

export const CasinoMinesGame: React.FC<CasinoSubgameProps> = ({
  casinoBalance,
  stake,
  muted,
  onSetLockedStake,
  onRoundComplete,
}) => {
  const [mineCount, setMineCount] = useState<number>(3);
  const [phase, setPhase] = useState<'idle' | 'playing' | 'won' | 'lost'>('idle');
  const [activeStake, setActiveStake] = useState<number>(0);
  const [mines, setMines] = useState<Set<number>>(new Set());
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [explodedTile, setExplodedTile] = useState<number | null>(null);
  const [lastSummary, setLastSummary] = useState<string>('');

  useEffect(() => {
    return () => {
      onSetLockedStake?.(0);
    };
  }, [onSetLockedStake]);

  const revealedCount = revealed.size;
  const maxSafeTiles = MINES_GRID_SIZE - mineCount;
  const currentMult = revealedCount > 0 ? getMinesMultiplier(mineCount, revealedCount) : 1;
  const nextMult = getMinesMultiplier(mineCount, Math.min(maxSafeTiles, revealedCount + 1));
  const currentPayout = roundPLN((activeStake || stake) * currentMult);

  const handleStart = () => {
    if (phase === 'playing') return;
    if (stake <= 0 || stake > casinoBalance) return;
    playCasinoSfx('click', muted);
    setMines(generateMinePositions(mineCount));
    setRevealed(new Set());
    setExplodedTile(null);
    setActiveStake(stake);
    setLastSummary('');
    setPhase('playing');
    onSetLockedStake?.(stake);
  };

  const finishWin = (safeCount: number, wager: number) => {
    const mult = getMinesMultiplier(mineCount, safeCount);
    const payout = roundPLN(wager * mult);
    setPhase('won');
    setActiveStake(0);
    onSetLockedStake?.(0);
    setLastSummary(`Wypłacono ${formatPLN(payout)} (${mult.toFixed(2)}x · ${safeCount} diamentów)`);
    playCasinoOutcomeSfx(payout, wager, muted, { isWin: true });
    onRoundComplete({
      gameTitle: 'Saper Kasynowy',
      cost: wager,
      payout,
      detail: `Saper (${mineCount} min) · ${safeCount} odkrytych diamentów (${mult.toFixed(2)}x)`,
      isWin: true,
    });
  };

  const handleCashout = () => {
    if (phase !== 'playing' || revealedCount === 0) return;
    finishWin(revealedCount, activeStake);
  };

  const handleTileClick = (index: number) => {
    if (phase !== 'playing' || revealed.has(index)) return;

    if (mines.has(index)) {
      setExplodedTile(index);
      setPhase('lost');
      const wager = activeStake;
      setActiveStake(0);
      onSetLockedStake?.(0);
      setLastSummary(`BUM! Trafiono minę · Strata ${formatPLN(wager)}`);
      playCasinoSfx('boom', muted);
      onRoundComplete({
        gameTitle: 'Saper Kasynowy',
        cost: wager,
        payout: 0,
        detail: `Saper (${mineCount} min) · mina na polu #${index + 1}`,
        isWin: false,
      });
      return;
    }

    const nextRevealed = new Set(revealed);
    nextRevealed.add(index);
    setRevealed(nextRevealed);
    playCasinoSfx('gem', muted);

    if (nextRevealed.size >= maxSafeTiles) {
      finishWin(nextRevealed.size, activeStake);
    }
  };

  const canStart = phase !== 'playing' && stake > 0 && stake <= casinoBalance;

  return (
    <div className="space-y-4">
      {/* Mine Count & Live Multiplier Strip */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-400 mr-1">Liczba min:</span>
          {MINE_PRESETS.map((m) => (
            <button
              key={m}
              type="button"
              disabled={phase === 'playing'}
              onClick={() => {
                playCasinoSfx('click', muted);
                setMineCount(m);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono tabular-nums border transition-colors ${
                mineCount === m
                  ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                  : 'bg-[#111928] border-slate-800 text-slate-300 hover:border-slate-600 disabled:opacity-50'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="text-xs font-mono tabular-nums text-slate-300">
          {phase === 'playing' ? (
            <span>
              Diamenty: <strong className="text-emerald-400">{revealedCount}/{maxSafeTiles}</strong> ·
              Bezpieczne pole: <strong className="text-sky-300">{getMinesNextSafeChancePct(mineCount, revealedCount).toFixed(1)}%</strong> ·
              Następny: <strong className="text-amber-300">{nextMult.toFixed(2)}x</strong>
            </span>
          ) : (
            <span>
              Szansa 1. pola: <strong className="text-sky-300">{getMinesNextSafeChancePct(mineCount, 0).toFixed(1)}%</strong> ·
              1. diament: <strong className="text-emerald-400">{getMinesMultiplier(mineCount, 1).toFixed(2)}x</strong> (RTP 97%)
            </span>
          )}
        </div>
      </div>

      {/* 5x5 Board */}
      <div className="rounded-2xl bg-[#0D1626] border border-slate-800 p-4 sm:p-5">
        <div className="grid grid-cols-5 gap-2 max-w-[340px] mx-auto">
          {Array.from({ length: MINES_GRID_SIZE }, (_, idx) => {
            const isRevealedGem = revealed.has(idx);
            const isMine = mines.has(idx);
            const isExploded = explodedTile === idx;
            const revealEndBoard = phase === 'won' || phase === 'lost';

            let tileClass =
              'bg-[#1B273D] hover:bg-[#243451] border-slate-700/80 text-slate-500 cursor-pointer';
            if (isExploded) {
              tileClass = 'bg-rose-600/35 border-rose-400 text-rose-300';
            } else if (isRevealedGem) {
              tileClass = 'bg-emerald-500/20 border-emerald-400/70 text-emerald-300';
            } else if (revealEndBoard && isMine) {
              tileClass = 'bg-rose-950/60 border-rose-800/70 text-rose-400/80';
            } else if (revealEndBoard) {
              tileClass = 'bg-[#121C2E] border-slate-800/80 text-emerald-400/35';
            } else if (phase !== 'playing') {
              tileClass = 'bg-[#141F33] border-slate-800 text-slate-600 cursor-default';
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={phase !== 'playing' || isRevealedGem}
                onClick={() => handleTileClick(idx)}
                aria-label={`Pole ${idx + 1}`}
                className={`aspect-square rounded-xl border-2 flex items-center justify-center transition-all active:scale-95 ${tileClass}`}
              >
                {isExploded || (revealEndBoard && isMine) ? (
                  <Bomb className="w-5 h-5 sm:w-6 sm:h-6" />
                ) : isRevealedGem || (revealEndBoard && !isMine) ? (
                  <Gem className="w-5 h-5 sm:w-6 sm:h-6" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-slate-600/50" />
                )}
              </button>
            );
          })}
        </div>

        {lastSummary && (
          <div
            className={`mt-4 text-center text-xs sm:text-sm font-bold font-mono tabular-nums ${
              phase === 'won' ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {lastSummary}
          </div>
        )}
      </div>

      {/* Controls */}
      {phase === 'playing' ? (
        <button
          type="button"
          disabled={revealedCount === 0}
          onClick={handleCashout}
          className="w-full min-h-[50px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-400 text-slate-950 font-extrabold text-sm sm:text-base transition-colors flex items-center justify-center gap-2"
        >
          <ShieldCheck className="w-5 h-5" />
          {revealedCount === 0
            ? 'Odkryj min. 1 bezpieczne pole'
            : `Wypłać wygraną · ${formatPLN(currentPayout)} (${currentMult.toFixed(2)}x)`}
        </button>
      ) : (
        <button
          type="button"
          disabled={!canStart}
          onClick={handleStart}
          className="w-full min-h-[50px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm sm:text-base transition-colors flex items-center justify-center gap-2"
        >
          <Play className="w-4 h-4 fill-current" />
          {!canStart
            ? 'Za mało środków w kasynie'
            : `Rozpocznij grę (${mineCount} min) · ${formatPLN(stake)}`}
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 3. CRASH (RAKIETA)
// ============================================================================

export const CasinoCrashGame: React.FC<CasinoSubgameProps> = ({
  casinoBalance,
  stake,
  muted,
  onSetLockedStake,
  onRoundComplete,
}) => {
  const [phase, setPhase] = useState<'idle' | 'flying' | 'cashed_out' | 'crashed'>('idle');
  const [liveMult, setLiveMult] = useState<number>(1.0);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [activeStake, setActiveStake] = useState<number>(0);
  const [autoCashoutStr, setAutoCashoutStr] = useState<string>('2.00');
  const [autoCashoutEnabled, setAutoCashoutEnabled] = useState<boolean>(false);
  const [history, setHistory] = useState<number[]>([2.41, 1.18, 5.62, 1.0, 3.15]);
  const [statusMessage, setStatusMessage] = useState<string>('');

  const rafRef = useRef<number | null>(null);
  const settledRef = useRef<boolean>(false);
  const crashPointRef = useRef<number>(1.0);
  const startTimeRef = useRef<number>(0);
  const activeStakeRef = useRef<number>(0);
  const liveMultRef = useRef<number>(1.0);
  const autoTargetRef = useRef<number | null>(null);

  const stopLoop = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopLoop();
      onSetLockedStake?.(0);
    };
  }, [onSetLockedStake]);

  const settleCashout = (mult: number) => {
    if (settledRef.current) return;
    settledRef.current = true;
    stopLoop();
    const wager = activeStakeRef.current;
    const finalMult = Math.max(1.01, Math.floor(mult * 100) / 100);
    const payout = roundPLN(wager * finalMult);
    const cp = crashPointRef.current;

    setLiveMult(finalMult);
    setPhase('cashed_out');
    setActiveStake(0);
    onSetLockedStake?.(0);
    setHistory((prev) => [cp, ...prev].slice(0, 10));
    setStatusMessage(`Wypłacono przy ${finalMult.toFixed(2)}x · +${formatPLN(payout)} (Crash: ${cp.toFixed(2)}x)`);
    playCasinoOutcomeSfx(payout, wager, muted, { isWin: true });

    onRoundComplete({
      gameTitle: 'Crash (Rakieta)',
      cost: wager,
      payout,
      detail: `Crash wypłata przy ${finalMult.toFixed(2)}x (rakieta spadła przy ${cp.toFixed(2)}x)`,
      isWin: true,
    });
  };

  const settleCrash = (cp: number) => {
    if (settledRef.current) return;
    settledRef.current = true;
    stopLoop();
    const wager = activeStakeRef.current;

    setLiveMult(cp);
    setPhase('crashed');
    setActiveStake(0);
    onSetLockedStake?.(0);
    setHistory((prev) => [cp, ...prev].slice(0, 10));
    setStatusMessage(`CRASH przy ${cp.toFixed(2)}x · Strata ${formatPLN(wager)}`);
    playCasinoSfx('boom', muted);

    onRoundComplete({
      gameTitle: 'Crash (Rakieta)',
      cost: wager,
      payout: 0,
      detail: `Crash przy ${cp.toFixed(2)}x`,
      isWin: false,
    });
  };

  const handleStartFlight = () => {
    if (phase === 'flying') return;
    if (stake <= 0 || stake > casinoBalance) return;
    stopLoop();

    const cp = generateCrashPoint();
    const parsedAuto = parseFloat(autoCashoutStr.replace(',', '.'));
    autoTargetRef.current =
      autoCashoutEnabled && Number.isFinite(parsedAuto) && parsedAuto >= 1.05
        ? parsedAuto
        : null;

    crashPointRef.current = cp;
    activeStakeRef.current = stake;
    liveMultRef.current = 1.0;
    settledRef.current = false;
    startTimeRef.current = performance.now();

    setActiveStake(stake);
    setLiveMult(1.0);
    setElapsedSec(0);
    setStatusMessage('');
    setPhase('flying');
    onSetLockedStake?.(stake);
    playCasinoSfx('click', muted);

    const tick = (now: number) => {
      if (settledRef.current) return;
      const dt = Math.max(0, (now - startTimeRef.current) / 1000);
      setElapsedSec(dt);

      if (cp <= 1.0) {
        if (dt >= 0.22) {
          settleCrash(1.0);
          return;
        }
        rafRef.current = window.requestAnimationFrame(tick);
        return;
      }

      const nextMult = Math.exp(0.155 * dt);
      liveMultRef.current = nextMult;

      if (autoTargetRef.current !== null && nextMult >= autoTargetRef.current && autoTargetRef.current <= cp) {
        settleCashout(autoTargetRef.current);
        return;
      }

      if (nextMult >= cp) {
        settleCrash(cp);
        return;
      }

      setLiveMult(nextMult);
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  };

  const handleManualCashout = () => {
    if (phase !== 'flying') return;
    settleCashout(liveMultRef.current);
  };

  // Compute SVG trajectory coordinates (400 x 180)
  const progressX = Math.min(365, 28 + elapsedSec * 34);
  const progressY = Math.max(24, 158 - Math.log(Math.max(1, liveMult)) * 58);
  const ctrlX = 28 + (progressX - 28) * 0.62;
  const ctrlY = 158;
  const curvePath = `M 28 158 Q ${ctrlX.toFixed(1)} ${ctrlY} ${progressX.toFixed(1)} ${progressY.toFixed(1)}`;
  const areaPath = `${curvePath} L ${progressX.toFixed(1)} 158 Z`;

  const strokeColor =
    phase === 'crashed' ? '#F43F5E' : phase === 'cashed_out' ? '#10B981' : '#FBBF24';

  const canStart = phase !== 'flying' && stake > 0 && stake <= casinoBalance;

  return (
    <div className="space-y-4">
      {/* Recent Crash Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <span className="text-[11px] uppercase tracking-wider text-slate-500 shrink-0 mr-1">
          Historia:
        </span>
        {history.map((h, i) => (
          <span
            key={i}
            className={`px-2 py-0.5 rounded text-xs font-mono tabular-nums font-bold shrink-0 border ${
              h >= 10
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                : h >= 2
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
            }`}
          >
            {h.toFixed(2)}x
          </span>
        ))}
      </div>

      {/* Flight Viewport */}
      <div className="relative rounded-2xl bg-[#09111F] border border-slate-800 overflow-hidden p-3 sm:p-4">
        <svg viewBox="0 0 400 180" className="w-full h-44 sm:h-52 block">
          {/* Subtle grid */}
          {[40, 80, 120, 158].map((y) => (
            <line
              key={y}
              x1="20"
              y1={y}
              x2="385"
              y2={y}
              stroke="#1E293B"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
          ))}
          <line x1="28" y1="16" x2="28" y2="158" stroke="#334155" strokeWidth="1.2" />
          <line x1="28" y1="158" x2="385" y2="158" stroke="#334155" strokeWidth="1.2" />

          {/* Area & curve */}
          {(phase === 'flying' || phase === 'cashed_out' || phase === 'crashed') && (
            <>
              <path d={areaPath} fill={strokeColor} fillOpacity="0.14" />
              <path
                d={curvePath}
                fill="none"
                stroke={strokeColor}
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <circle cx={progressX} cy={progressY} r="5.5" fill={strokeColor} />
            </>
          )}
        </svg>

        {/* Centered Multiplier Readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <div
            className={`text-4xl sm:text-5xl font-black font-mono tabular-nums tracking-tight drop-shadow-[0_4px_14px_rgba(0,0,0,0.8)] ${
              phase === 'crashed'
                ? 'text-rose-400'
                : phase === 'cashed_out'
                ? 'text-emerald-400'
                : 'text-white'
            }`}
          >
            {liveMult.toFixed(2)}x
          </div>
          <div className="mt-1 text-xs font-semibold text-slate-300">
            {phase === 'flying'
              ? `Do wypłaty teraz: ${formatPLN(roundPLN(activeStake * liveMult))}`
              : phase === 'crashed'
              ? 'RAKIETA SPADŁA!'
              : phase === 'cashed_out'
              ? 'WYGRANA ZABEZPIECZONA'
              : 'Wystartuj rakietę i wypłać zanim spadnie (RTP 97,0% · 3% instant crash 1,00x)'}
          </div>
        </div>
      </div>

      {statusMessage && (
        <div
          className={`text-center text-xs sm:text-sm font-bold font-mono tabular-nums ${
            phase === 'cashed_out' ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          {statusMessage}
        </div>
      )}

      {/* Auto-Cashout & CTA */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-stretch">
        <div className="sm:col-span-5 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#111928] border border-slate-800">
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              disabled={phase === 'flying'}
              checked={autoCashoutEnabled}
              onChange={(e) => setAutoCashoutEnabled(e.target.checked)}
              className="accent-amber-400 w-4 h-4 rounded"
            />
            Auto-wypłata
          </label>
          <div className="flex items-center gap-1">
            <input
              type="number"
              min={1.05}
              max={100}
              step={0.1}
              disabled={phase === 'flying' || !autoCashoutEnabled}
              value={autoCashoutStr}
              onChange={(e) => setAutoCashoutStr(e.target.value)}
              className="w-20 px-2 py-1 rounded-lg bg-[#0B1220] border border-slate-700 text-right font-mono tabular-nums text-xs text-white disabled:opacity-45"
            />
            <span className="text-xs font-mono text-slate-400">x</span>
          </div>
        </div>

        <div className="sm:col-span-7">
          {phase === 'flying' ? (
            <button
              type="button"
              onClick={handleManualCashout}
              className="w-full h-full min-h-[50px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm sm:text-base transition-colors flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-5 h-5" />
              WYPŁAĆ TERAZ · {formatPLN(roundPLN(activeStake * liveMult))}
            </button>
          ) : (
            <button
              type="button"
              disabled={!canStart}
              onClick={handleStartFlight}
              className="w-full h-full min-h-[50px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm sm:text-base transition-colors flex items-center justify-center gap-2"
            >
              <Rocket className="w-5 h-5" />
              {!canStart
                ? 'Za mało środków w kasynie'
                : `Start rakiety · ${formatPLN(stake)}`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
