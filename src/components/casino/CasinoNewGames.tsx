import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Coins,
  Crown,
  Flame,
  Gauge,
  Grid3X3,
  Play,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  Spade,
  Square,
  Trophy,
  Zap,
} from 'lucide-react';
import { formatPLN } from '../../game/catalog';
import {
  ALL_TOTAL_CASINO_GAMES,
  CasinoCategoryId,
  CasinoGameItem,
  TOTAL_CASINO_CATEGORIES,
} from '../../game/casinoCatalog';
import {
  JackpotPoolState,
  randomInt,
  roundPLN,
  SlotSpinResult,
  spinBonusBuyMath,
  spinSlotMath,
} from '../../game/casinoMath';
import { getSlotVisualTheme, SlotBackdropPattern, SlotCellFinish } from '../../game/slotThemes';
import {
  BaccaratBetSide,
  BaccaratRoundResult,
  createShuffledShoe,
  evaluateVideoPokerHand,
  getCardRankNumber,
  getHiLoChoiceStats,
  getKenoTierProbabilities,
  KENO_PAYTABLE,
  playBaccaratMath,
  playCasinoOutcomeSfx,
  playCasinoSfx,
  playKenoMath,
  PlayingCard,
  spinDreamCatcherMath,
  VIDEO_POKER_PAYTABLE,
  WHEEL_54_SEGMENTS,
  WHEEL_BET_META,
  WheelBetTarget,
  WheelSegmentValue,
} from '../../game/casinoGamesMath';
import { CasinoSpeedMode, CasinoSubgameProps, getCasinoDelay } from './CasinoDiceGame';

function MiniPlayingCard({
  card,
  held = false,
  onClick,
  clickable = false,
  compact = false,
}: {
  card: PlayingCard;
  held?: boolean;
  onClick?: () => void;
  clickable?: boolean;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={!clickable}
      onClick={onClick}
      className={`relative ${
        compact ? 'w-14 h-20 p-1' : 'w-16 h-24 sm:w-20 sm:h-28 p-1.5 sm:p-2'
      } rounded-xl bg-[#FCFBF7] border-2 shadow-[0_8px_16px_rgba(0,0,0,0.4)] flex flex-col justify-between select-none transition-all ${
        held
          ? 'border-amber-400 -translate-y-1.5 ring-2 ring-amber-300/60'
          : 'border-slate-300'
      } ${clickable ? 'cursor-pointer hover:-translate-y-1' : 'cursor-default'} ${
        card.isRed ? 'text-red-600' : 'text-slate-900'
      }`}
    >
      {held && (
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-slate-950 shadow">
          HOLD
        </span>
      )}
      <div className="flex flex-col items-start leading-none">
        <span className={`${compact ? 'text-xs' : 'text-sm sm:text-base'} font-extrabold font-mono`}>
          {card.rank}
        </span>
        <span className={compact ? 'text-[11px]' : 'text-xs sm:text-sm'}>{card.suit}</span>
      </div>
      <div className={`text-center ${compact ? 'text-xl' : 'text-2xl sm:text-3xl'} leading-none`}>
        {card.suit}
      </div>
      <div className="flex flex-col items-end leading-none rotate-180">
        <span className={`${compact ? 'text-xs' : 'text-sm sm:text-base'} font-extrabold font-mono`}>
          {card.rank}
        </span>
        <span className={compact ? 'text-[11px]' : 'text-xs sm:text-sm'}>{card.suit}</span>
      </div>
    </button>
  );
}

// ============================================================================
// 1. BAKARAT (PUNTO BANCO — 8 TALII, PRAWDZIWE ZASADY KASYNA)
// ============================================================================

export const CasinoBaccaratGame: React.FC<CasinoSubgameProps> = ({
  casinoBalance,
  stake,
  muted,
  speedMode = 'normal',
  onRoundComplete,
}) => {
  const [betSide, setBetSide] = useState<BaccaratBetSide>('banker');
  const [dealing, setDealing] = useState(false);
  const [lastRound, setLastRound] = useState<BaccaratRoundResult | null>(null);
  const [roadmap, setRoadmap] = useState<BaccaratBetSide[]>([
    'banker',
    'player',
    'banker',
    'banker',
    'tie',
    'player',
  ]);
  const shoeRef = useRef<PlayingCard[]>(createShuffledShoe(8, 100));
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const canDeal = !dealing && stake > 0 && stake <= casinoBalance;

  const handleDeal = () => {
    if (!canDeal) return;
    setDealing(true);
    playCasinoSfx('card', muted);

    const wager = stake;
    const lockedSide = betSide;

    timerRef.current = window.setTimeout(() => {
      const { result, remainingShoe } = playBaccaratMath(shoeRef.current, lockedSide, wager);
      shoeRef.current = remainingShoe;
      setLastRound(result);
      setRoadmap((prev) => [result.winner, ...prev].slice(0, 14));
      setDealing(false);
      playCasinoOutcomeSfx(result.payout, wager, muted, { isWin: result.outcome !== 'loss' });

      onRoundComplete({
        gameTitle: 'Bakarat (Punto Banco)',
        cost: wager,
        payout: result.payout,
        detail: result.detail,
        isWin: result.outcome !== 'loss',
      });
    }, getCasinoDelay(340, speedMode));
  };

  return (
    <div className="space-y-4">
      <div className="relative rounded-2xl bg-[#0E4430] border-2 border-emerald-900/90 p-4 sm:p-5 space-y-4 overflow-hidden">
        <div className="pointer-events-none absolute inset-2 rounded-xl border border-amber-300/15" />

        {/* Bead Road History */}
        <div className="relative z-10 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[11px] uppercase tracking-wider text-emerald-200/70 mr-1 shrink-0">
              Historia (8 talii · {shoeRef.current.length} kart):
            </span>
            {roadmap.map((w, idx) => (
              <span
                key={idx}
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black border shrink-0 ${
                  w === 'banker'
                    ? 'bg-rose-600 border-rose-300 text-white'
                    : w === 'player'
                    ? 'bg-sky-600 border-sky-300 text-white'
                    : 'bg-emerald-500 border-emerald-200 text-slate-950'
                }`}
              >
                {w === 'banker' ? 'B' : w === 'player' ? 'G' : 'R'}
              </span>
            ))}
          </div>
          <span className="text-[11px] font-mono text-amber-200/80">
            Prawdziwe szanse · 8 talii
          </span>
        </div>

        {/* Hands Grid */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
          <div className="rounded-xl bg-slate-950/35 border border-sky-400/25 p-3 flex flex-col items-center space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                Gracz (Punto)
              </span>
              {lastRound && (
                <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/50 text-xs font-mono font-black text-white">
                  {lastRound.playerScore} pkt
                </span>
              )}
            </div>
            <div className="flex items-center justify-center gap-2 min-h-[88px]">
              {lastRound ? (
                lastRound.playerCards.map((c) => <MiniPlayingCard key={c.id} card={c} compact />)
              ) : (
                <span className="text-xs text-emerald-200/50 italic">2–3 karty</span>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-slate-950/35 border border-rose-400/25 p-3 flex flex-col items-center space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-300">
                Bankier (Banco)
              </span>
              {lastRound && (
                <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-xs font-mono font-black text-white">
                  {lastRound.bankerScore} pkt
                </span>
              )}
            </div>
            <div className="flex items-center justify-center gap-2 min-h-[88px]">
              {lastRound ? (
                lastRound.bankerCards.map((c) => <MiniPlayingCard key={c.id} card={c} compact />)
              ) : (
                <span className="text-xs text-emerald-200/50 italic">2–3 karty</span>
              )}
            </div>
          </div>
        </div>

        {/* Result Banner */}
        <div className="relative z-10 text-center min-h-[24px] text-xs sm:text-sm font-bold">
          {dealing ? (
            <span className="text-emerald-200">Rozdawanie kart (zasady Punto Banco)...</span>
          ) : lastRound ? (
            <span
              className={`font-mono ${
                lastRound.outcome === 'win'
                  ? 'text-amber-300'
                  : lastRound.outcome === 'push'
                  ? 'text-sky-200'
                  : 'text-rose-200'
              }`}
            >
              {lastRound.natural ? 'NATURAL! · ' : ''}
              {lastRound.detail}
              {lastRound.outcome === 'win' ? ` · +${formatPLN(lastRound.payout)}` : ''}
            </span>
          ) : (
            <span className="text-emerald-100/75 font-normal">
              Przy remisie stawki na Gracza i Bankiera są zwracane (Push). Bankier pobiera 5% prowizji kasyna.
            </span>
          )}
        </div>
      </div>

      {/* Bet Side Cards with Real Probabilities */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {(
          [
            {
              id: 'player' as const,
              title: 'GRACZ (Punto)',
              mult: '2.00x (1:1)',
              chance: '44,62% · RTP 98,76%',
              ring: 'border-sky-400 bg-sky-500/15',
            },
            {
              id: 'tie' as const,
              title: 'REMIS (Tie)',
              mult: '9.00x (8:1)',
              chance: '9,52% · RTP 85,64%',
              ring: 'border-emerald-400 bg-emerald-500/15',
            },
            {
              id: 'banker' as const,
              title: 'BANKIER (Banco)',
              mult: '1.95x (0.95:1)',
              chance: '45,86% · RTP 98,94%',
              ring: 'border-rose-400 bg-rose-500/15',
            },
          ] as const
        ).map((opt) => {
          const active = betSide === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={dealing}
              onClick={() => {
                playCasinoSfx('click', muted);
                setBetSide(opt.id);
              }}
              className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                active ? opt.ring : 'bg-[#111928] border-slate-800 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-extrabold text-white">{opt.title}</span>
                <span className="text-xs font-mono font-bold text-amber-300">{opt.mult}</span>
              </div>
              <div className="text-[11px] font-mono text-slate-400 mt-1">Szansa: {opt.chance}</div>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={!canDeal}
        onClick={handleDeal}
        className="w-full min-h-[50px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm sm:text-base transition-colors flex items-center justify-center gap-2 cursor-pointer"
      >
        <Crown className="w-5 h-5" />
        {dealing
          ? 'Rozdawanie kart...'
          : !canDeal
          ? 'Za mało środków w kasynie'
          : `Postaw na ${betSide === 'banker' ? 'Bankiera' : betSide === 'player' ? 'Gracza' : 'Remis'} · ${formatPLN(stake)}`}
      </button>
    </div>
  );
};

// ============================================================================
// 2. VIDEO POKER — JACKS OR BETTER (9/6, PEŁNA TALIA 52 KART, HOLD & DRAW)
// ============================================================================

export const CasinoVideoPokerGame: React.FC<CasinoSubgameProps> = ({
  casinoBalance,
  stake,
  muted,
  onSetLockedStake,
  onRoundComplete,
}) => {
  const [phase, setPhase] = useState<'idle' | 'hold' | 'result'>('idle');
  const [hand, setHand] = useState<PlayingCard[]>([]);
  const [heldIndices, setHeldIndices] = useState<Set<number>>(new Set());
  const [deck, setDeck] = useState<PlayingCard[]>([]);
  const [activeStake, setActiveStake] = useState<number>(0);
  const [resultInfo, setResultInfo] = useState<{
    label: string;
    rank: string;
    mult: number;
    payout: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      onSetLockedStake?.(0);
    };
  }, [onSetLockedStake]);

  const canDeal = (phase === 'idle' || phase === 'result') && stake > 0 && stake <= casinoBalance;

  const handleDeal = () => {
    if (!canDeal) return;
    const freshDeck = createShuffledShoe(1, Date.now() % 1000);
    const dealt = freshDeck.slice(0, 5);
    const rest = freshDeck.slice(5);
    setHand(dealt);
    setDeck(rest);
    setHeldIndices(new Set());
    setActiveStake(stake);
    setResultInfo(null);
    setPhase('hold');
    onSetLockedStake?.(stake);
    playCasinoSfx('card', muted);
  };

  const toggleHold = (idx: number) => {
    if (phase !== 'hold') return;
    playCasinoSfx('click', muted);
    setHeldIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const handleDraw = () => {
    if (phase !== 'hold') return;
    let drawCursor = 0;
    const finalHand = hand.map((card, idx) => {
      if (heldIndices.has(idx)) return card;
      const replacement = deck[drawCursor] ?? card;
      drawCursor += 1;
      return replacement;
    });

    const evalRes = evaluateVideoPokerHand(finalHand);
    const payout = evalRes.multiplier > 0 ? roundPLN(activeStake * evalRes.multiplier) : 0;
    const wager = activeStake;

    setHand(finalHand);
    setPhase('result');
    setActiveStake(0);
    onSetLockedStake?.(0);
    setResultInfo({
      label: evalRes.label,
      rank: evalRes.rank,
      mult: evalRes.multiplier,
      payout,
    });
    playCasinoOutcomeSfx(payout, wager, muted, { isWin: evalRes.multiplier > 0 });

    onRoundComplete({
      gameTitle: 'Video Poker (Jacks or Better)',
      cost: wager,
      payout,
      detail: `Video Poker 9/6 · ${evalRes.label}${
        evalRes.multiplier > 0 ? ` (${evalRes.multiplier}x)` : ''
      }`,
      isWin: evalRes.multiplier >= 1,
    });
  };

  const currentEval = hand.length === 5 ? evaluateVideoPokerHand(hand) : null;

  return (
    <div className="space-y-4">
      {/* Authentic 9/6 Paytable */}
      <div className="rounded-xl bg-[#0D1626] border border-slate-800 p-3">
        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
          <span className="font-bold text-amber-300">Tabela wypłat 9/6 Jacks or Better (52 karty)</span>
          <span className="font-mono">RTP 98,39% · Trafienie ~45,4%</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-[10px] sm:text-[11px]">
          {VIDEO_POKER_PAYTABLE.map((row) => {
            const isActiveHit =
              (phase === 'result' && resultInfo?.rank === row.rank) ||
              (phase === 'hold' && currentEval?.rank === row.rank);
            return (
              <div
                key={row.rank}
                className={`rounded-lg px-2 py-1 border flex items-center justify-between gap-1 ${
                  isActiveHit
                    ? 'bg-amber-500/25 border-amber-400 text-amber-200 font-bold'
                    : 'bg-[#121D32] border-slate-800 text-slate-300'
                }`}
              >
                <span className="truncate">{row.label}</span>
                <span className="font-mono font-bold text-emerald-400 shrink-0">
                  {row.multiplier}x
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cards Stage */}
      <div className="rounded-2xl bg-[#0E4430] border-2 border-emerald-900/90 p-4 sm:p-5 flex flex-col items-center space-y-4">
        <div className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap min-h-[116px]">
          {hand.length === 0 ? (
            <div className="text-xs text-emerald-200/60 italic">
              Rozdaj 5 kart z prawdziwej talii 52 kart, zatrzymaj najlepsze i dobierz resztę
            </div>
          ) : (
            hand.map((card, idx) => (
              <MiniPlayingCard
                key={card.id}
                card={card}
                held={heldIndices.has(idx)}
                clickable={phase === 'hold'}
                onClick={() => toggleHold(idx)}
              />
            ))
          )}
        </div>

        <div className="min-h-[24px] text-center text-xs sm:text-sm font-bold">
          {phase === 'hold' ? (
            <span className="text-amber-200">
              Kliknij karty, które chcesz ZATRZYMAĆ ({heldIndices.size}/5)
              {currentEval && currentEval.multiplier > 0
                ? ` · Obecny układ: ${currentEval.label} (${currentEval.multiplier}x)`
                : ''}
            </span>
          ) : resultInfo ? (
            resultInfo.mult > 0 ? (
              <span className="text-amber-300 font-mono">
                {resultInfo.label} · Wypłata +{formatPLN(resultInfo.payout)} ({resultInfo.mult}x)
              </span>
            ) : (
              <span className="text-rose-300 font-mono">
                Brak układu (min. Para Waletów J–A) · Spróbuj ponownie
              </span>
            )
          ) : (
            <span className="text-emerald-100/70 font-normal">
              Para J, Q, K lub A zwraca stawkę (1x) · Dwie pary 2x · Ful 9x · Poker Królewski 250x
            </span>
          )}
        </div>
      </div>

      {phase === 'hold' ? (
        <button
          type="button"
          onClick={handleDraw}
          className="w-full min-h-[50px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm sm:text-base transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <RefreshCw className="w-5 h-5" />
          Dobierz karty (wymień {5 - heldIndices.size})
        </button>
      ) : (
        <button
          type="button"
          disabled={!canDeal}
          onClick={handleDeal}
          className="w-full min-h-[50px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm sm:text-base transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <Spade className="w-5 h-5" />
          {!canDeal
            ? 'Za mało środków w kasynie'
            : phase === 'result'
            ? `Rozdaj ponownie · ${formatPLN(stake)}`
            : `Rozdaj 5 kart · ${formatPLN(stake)}`}
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 3. HI-LO KARTY (WYŻSZA / NIŻSZA — TALIA 52 KART, DYNAMICZNE SZANSE 97% RTP)
// ============================================================================

export const CasinoHiLoGame: React.FC<CasinoSubgameProps> = ({
  casinoBalance,
  stake,
  muted,
  onSetLockedStake,
  onRoundComplete,
}) => {
  const [phase, setPhase] = useState<'idle' | 'playing' | 'won' | 'lost'>('idle');
  const [deck, setDeck] = useState<PlayingCard[]>([]);
  const [historyCards, setHistoryCards] = useState<PlayingCard[]>([]);
  const [currentMult, setCurrentMult] = useState<number>(1);
  const [activeStake, setActiveStake] = useState<number>(0);
  const [banner, setBanner] = useState<string>('');

  useEffect(() => {
    return () => {
      onSetLockedStake?.(0);
    };
  }, [onSetLockedStake]);

  const currentCard = historyCards[historyCards.length - 1] ?? null;
  const stats = useMemo(
    () => (currentCard ? getHiLoChoiceStats(currentCard, deck) : null),
    [currentCard, deck]
  );

  const canStart = phase !== 'playing' && stake > 0 && stake <= casinoBalance;

  const handleStart = () => {
    if (!canStart) return;
    const fresh = createShuffledShoe(1, Date.now() % 1000);
    const first = fresh[0];
    setDeck(fresh.slice(1));
    setHistoryCards([first]);
    setCurrentMult(1);
    setActiveStake(stake);
    setBanner('');
    setPhase('playing');
    onSetLockedStake?.(stake);
    playCasinoSfx('card', muted);
  };

  const handleGuess = (dir: 'higher' | 'lower') => {
    if (phase !== 'playing' || !currentCard || !stats || deck.length === 0) return;
    const stepMult = dir === 'higher' ? stats.higherOrEqualMult : stats.lowerOrEqualMult;
    const nextCard = deck[0];
    const restDeck = deck.slice(1);
    const curVal = getCardRankNumber(currentCard.rank);
    const nextVal = getCardRankNumber(nextCard.rank);
    const wonStep = dir === 'higher' ? nextVal >= curVal : nextVal <= curVal;

    const updatedHistory = [...historyCards, nextCard];
    setHistoryCards(updatedHistory);
    setDeck(restDeck);

    if (!wonStep) {
      const wager = activeStake;
      setPhase('lost');
      setActiveStake(0);
      onSetLockedStake?.(0);
      setBanner(`Pudło! Wypadła ${nextCard.rank}${nextCard.suit} · Strata ${formatPLN(wager)}`);
      playCasinoSfx('loss', muted);
      onRoundComplete({
        gameTitle: 'Hi-Lo Karty',
        cost: wager,
        payout: 0,
        detail: `Hi-Lo przegrana przy ${nextCard.rank}${nextCard.suit} (seria ${updatedHistory.length - 1})`,
        isWin: false,
      });
      return;
    }

    const nextTotalMult = roundPLN(currentMult * stepMult);
    setCurrentMult(nextTotalMult);
    playCasinoSfx('gem', muted);

    if (restDeck.length === 0) {
      const payout = roundPLN(activeStake * nextTotalMult);
      const wager = activeStake;
      setPhase('won');
      setActiveStake(0);
      onSetLockedStake?.(0);
      setBanner(`Przejrzano całą talię! Wypłata ${formatPLN(payout)} (${nextTotalMult.toFixed(2)}x)`);
      playCasinoOutcomeSfx(payout, wager, muted, { isWin: true });
      onRoundComplete({
        gameTitle: 'Hi-Lo Karty',
        cost: wager,
        payout,
        detail: `Hi-Lo pełna talia · ${nextTotalMult.toFixed(2)}x`,
        isWin: true,
      });
    }
  };

  const handleCashout = () => {
    if (phase !== 'playing' || historyCards.length < 2) return;
    const wager = activeStake;
    const payout = roundPLN(wager * currentMult);
    setPhase('won');
    setActiveStake(0);
    onSetLockedStake?.(0);
    setBanner(`Wypłacono ${formatPLN(payout)} (${currentMult.toFixed(2)}x)!`);
    playCasinoOutcomeSfx(payout, wager, muted, { isWin: true });
    onRoundComplete({
      gameTitle: 'Hi-Lo Karty',
      cost: wager,
      payout,
      detail: `Hi-Lo wypłata po ${historyCards.length - 1} trafieniach (${currentMult.toFixed(2)}x)`,
      isWin: true,
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0E4430] border-2 border-emerald-900/90 p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between text-xs text-emerald-200/80 font-mono">
          <span>Talia 52 karty (A=1 najniższy · K=13 najwyższy)</span>
          <span>Pozostało w talii: {phase === 'playing' ? deck.length : 52}</span>
        </div>

        {/* Trail + Current Card */}
        <div className="flex items-center justify-center gap-3 flex-wrap min-h-[120px]">
          {historyCards.length === 0 ? (
            <span className="text-xs text-emerald-200/60 italic">
              Rozpocznij grę, aby odkryć pierwszą kartę (RTP 97,0% liczone na żywo z kart pozostałych w talii)
            </span>
          ) : (
            historyCards.slice(-6).map((c, idx, arr) => (
              <div key={c.id} className={idx < arr.length - 1 ? 'opacity-65 scale-90' : ''}>
                <MiniPlayingCard card={c} compact={idx < arr.length - 1} />
              </div>
            ))
          )}
        </div>

        <div className="text-center font-mono text-sm font-bold">
          {phase === 'playing' ? (
            <span className="text-amber-300">
              Aktualny mnożnik: {currentMult.toFixed(2)}x · Do wypłaty:{' '}
              {formatPLN(roundPLN(activeStake * currentMult))}
            </span>
          ) : banner ? (
            <span className={phase === 'won' ? 'text-emerald-300' : 'text-rose-300'}>
              {banner}
            </span>
          ) : null}
        </div>
      </div>

      {phase === 'playing' && stats ? (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleGuess('higher')}
              className="min-h-[56px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-2 flex flex-col items-center justify-center transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-1.5 text-sm font-extrabold">
                <ArrowUp className="w-4 h-4" />
                Wyższa / Równa ({stats.higherOrEqualMult.toFixed(2)}x)
              </span>
              <span className="text-[11px] font-mono text-emerald-100">
                Realna szansa: {stats.higherOrEqualPct.toFixed(1)}%
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleGuess('lower')}
              className="min-h-[56px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold px-3 py-2 flex flex-col items-center justify-center transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-1.5 text-sm font-extrabold">
                <ArrowDown className="w-4 h-4" />
                Niższa / Równa ({stats.lowerOrEqualMult.toFixed(2)}x)
              </span>
              <span className="text-[11px] font-mono text-sky-100">
                Realna szansa: {stats.lowerOrEqualPct.toFixed(1)}%
              </span>
            </button>
          </div>

          <button
            type="button"
            disabled={historyCards.length < 2}
            onClick={handleCashout}
            className="w-full min-h-[46px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            {historyCards.length < 2
              ? 'Traf co najmniej 1 kartę, aby wypłacić'
              : `Wypłać serię · ${formatPLN(roundPLN(activeStake * currentMult))} (${currentMult.toFixed(2)}x)`}
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={!canStart}
          onClick={handleStart}
          className="w-full min-h-[50px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm sm:text-base transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <Spade className="w-5 h-5" />
          {!canStart ? 'Za mało środków w kasynie' : `Wyłóż pierwszą kartę · ${formatPLN(stake)}`}
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 4. KOŁO FORTUNY (DREAM CATCHER 54 POLA · MNOŻNIKI 2x I 7x)
// ============================================================================

const WHEEL_TARGETS: WheelBetTarget[] = [1, 2, 5, 10, 20, 40];

function segmentBadgeColor(val: WheelSegmentValue): string {
  if (val === '2x') return 'bg-slate-200 text-slate-950 border-white';
  if (val === '7x') return 'bg-fuchsia-500 text-white border-fuchsia-300';
  return `${WHEEL_BET_META[val].colorClass} border-white/25`;
}

export const CasinoWheelGame: React.FC<CasinoSubgameProps> = ({
  casinoBalance,
  stake,
  muted,
  speedMode = 'normal',
  onChangeSpeedMode,
  onRoundComplete,
}) => {
  const [target, setTarget] = useState<WheelBetTarget>(1);
  const [spinning, setSpinning] = useState(false);
  const [wheelIdx, setWheelIdx] = useState(0);
  const [sequenceBadge, setSequenceBadge] = useState<WheelSegmentValue[]>([]);
  const [lastSummary, setLastSummary] = useState<{ won: boolean; text: string } | null>(null);
  const [autoSpinCount, setAutoSpinCount] = useState<number | 'inf'>(10);
  const [autoSpinActive, setAutoSpinActive] = useState(false);
  const [autoRemaining, setAutoRemaining] = useState(0);
  const [autoSpinsDone, setAutoSpinsDone] = useState(0);
  const [autoNotice, setAutoNotice] = useState<string>('');
  const timersRef = useRef<number[]>([]);
  const handleSpinRef = useRef<() => void>(() => {});
  const autoSpinActiveRef = useRef(false);
  autoSpinActiveRef.current = autoSpinActive;

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) {
        window.clearInterval(id);
        window.clearTimeout(id);
      }
      timersRef.current = [];
    };
  }, []);

  const canSpin = !spinning && stake > 0 && stake <= casinoBalance;

  const handleSpin = () => {
    if (!canSpin) return;
    setSpinning(true);
    setSequenceBadge([]);
    playCasinoSfx('dice', muted);

    const wager = stake;
    const lockedTarget = target;
    const outcome = spinDreamCatcherMath(lockedTarget, wager);

    let cursor = wheelIdx;
    const interval = window.setInterval(() => {
      cursor = (cursor + 1) % WHEEL_54_SEGMENTS.length;
      setWheelIdx(cursor);
    }, speedMode === 'turbo' ? 20 : 45);
    timersRef.current.push(interval);

    const tid = window.setTimeout(() => {
      window.clearInterval(interval);
      setWheelIdx(outcome.finalSegmentIndex);
      setSequenceBadge(outcome.segmentSequence);
      const isVeryBigWin = outcome.won && outcome.totalPayoutMult >= 15;
      if (autoSpinActiveRef.current && isVeryBigWin) {
        setAutoSpinActive(false);
        setAutoRemaining(0);
        setAutoNotice(
          `Zatrzymano auto-obrót po bardzo dużej wygranej: ${formatPLN(outcome.payout)} (${outcome.totalPayoutMult}x)!`
        );
      }
      setSpinning(false);
      setLastSummary({
        won: outcome.won,
        text: outcome.won
          ? `Wypadło [${outcome.finalSegment}]${
              outcome.bonusMultStacked > 1 ? ` × ${outcome.bonusMultStacked}x` : ''
            } · Wygrana +${formatPLN(outcome.payout)} (${outcome.totalPayoutMult}x)`
          : `Wypadło [${outcome.finalSegment}]${
              outcome.bonusMultStacked > 1 ? ` (mnożnik ${outcome.bonusMultStacked}x)` : ''
            } · Brak trafienia`,
      });
      playCasinoOutcomeSfx(outcome.payout, wager, muted, { isWin: outcome.won });

      onRoundComplete({
        gameTitle: 'Koło Fortuny (54 pola)',
        cost: wager,
        payout: outcome.payout,
        detail: outcome.detail,
        isWin: outcome.won,
      });
    }, getCasinoDelay(520, speedMode));
    timersRef.current.push(tid);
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

  const neighbors = [-2, -1, 0, 1, 2].map((off) => {
    const idx = (wheelIdx + off + WHEEL_54_SEGMENTS.length) % WHEEL_54_SEGMENTS.length;
    return { idx, val: WHEEL_54_SEGMENTS[idx], isCenter: off === 0 };
  });

  return (
    <div className="space-y-4">
      {/* Wheel Stage */}
      <div className="rounded-2xl bg-[#0D1829] border border-slate-800 p-4 sm:p-5 space-y-3 text-center">
        <div className="text-[11px] uppercase tracking-wider text-slate-400">
          Koło 54-polowe (Dream Catcher) · Pola 2x i 7x aktywują darmowy re-spin mnożnika!
        </div>

        <div className="flex flex-col items-center py-2">
          <div className="text-amber-300 text-xs font-bold mb-1">▼</div>
          <div className="flex items-center justify-center gap-2">
            {neighbors.map((seg) => (
              <div
                key={`${seg.idx}`}
                className={`rounded-xl border-2 font-mono font-black flex items-center justify-center transition-all ${
                  seg.isCenter
                    ? 'w-20 h-20 text-2xl ring-2 ring-amber-300 scale-105 shadow-lg'
                    : 'w-12 h-14 text-sm opacity-65'
                } ${segmentBadgeColor(seg.val)}`}
              >
                {seg.val}
              </div>
            ))}
          </div>
        </div>

        {sequenceBadge.length > 1 && (
          <div className="flex items-center justify-center gap-1.5 text-xs font-mono">
            <span className="text-amber-300">Trafione mnożniki:</span>
            {sequenceBadge.map((s, i) => (
              <span
                key={i}
                className={`px-2 py-0.5 rounded font-bold border ${segmentBadgeColor(s)}`}
              >
                {s}
              </span>
            ))}
          </div>
        )}

        <div className="min-h-[22px] text-xs sm:text-sm font-bold font-mono">
          {spinning ? (
            <span className="text-amber-200">Koło fortuny w ruchu...</span>
          ) : lastSummary ? (
            <span className={lastSummary.won ? 'text-emerald-400' : 'text-rose-400'}>
              {lastSummary.text}
            </span>
          ) : (
            <span className="text-slate-400 font-sans font-normal">
              Wybierz liczbę pól poniżej (im rzadsze pole, tym większa wypłata)
            </span>
          )}
        </div>
      </div>

      {/* 6 Bet Options with Exact Segment Counts & RTP */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {WHEEL_TARGETS.map((val) => {
          const meta = WHEEL_BET_META[val];
          const active = target === val;
          return (
            <button
              key={val}
              type="button"
              disabled={spinning}
              onClick={() => {
                playCasinoSfx('click', muted);
                setTarget(val);
              }}
              className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                active
                  ? 'bg-[#162538] border-amber-400 text-white'
                  : 'bg-[#111928] border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`px-2 py-0.5 rounded font-mono text-sm font-black ${meta.colorClass}`}>
                  {val} ({val + 1}x)
                </span>
                <span className="text-[11px] font-mono text-emerald-400">{meta.count}/54 pól</span>
              </div>
              <div className="text-[10px] font-mono text-slate-400 mt-1.5">
                Szansa: {meta.hitProbPct.toFixed(1)}% · RTP {meta.rtpPct.toFixed(1)}%
              </div>
            </button>
          );
        })}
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
          <RotateCw className="w-5 h-5" />
          {spinning
            ? 'Kręcenie kołem...'
            : !canSpin
            ? 'Za mało środków w kasynie'
            : `Zakręć Kołem Fortuny na [${target}] · ${formatPLN(stake)}`}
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
            Auto-obrót ({autoSpinCount === 'inf' ? '∞' : autoSpinCount})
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
                {cnt === 'inf' ? '∞' : cnt}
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
// 5. KENO 20/80 (PRAWDZIWA LOTERIA KASYNOWA · HIPERGEOMETRYCZNE SZANSE)
// ============================================================================

export const CasinoKenoGame: React.FC<CasinoSubgameProps> = ({
  casinoBalance,
  stake,
  muted,
  speedMode = 'normal',
  onRoundComplete,
}) => {
  const [picks, setPicks] = useState<number[]>([7, 14, 21, 33, 52]);
  const [drawn, setDrawn] = useState<number[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [lastInfo, setLastInfo] = useState<{ won: boolean; text: string } | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const pickSet = useMemo(() => new Set(picks), [picks]);
  const drawnSet = useMemo(() => new Set(drawn), [drawn]);
  const tierProbs = useMemo(() => getKenoTierProbabilities(picks.length), [picks.length]);

  const toggleNumber = (n: number) => {
    if (drawing) return;
    playCasinoSfx('click', muted);
    setPicks((prev) => {
      if (prev.includes(n)) return prev.filter((x) => x !== n);
      if (prev.length >= 10) return prev;
      return [...prev, n].sort((a, b) => a - b);
    });
  };

  const quickPick = (count: number) => {
    if (drawing) return;
    playCasinoSfx('click', muted);
    const set = new Set<number>();
    while (set.size < count) set.add(randomInt(1, 80));
    setPicks(Array.from(set).sort((a, b) => a - b));
    setDrawn([]);
    setLastInfo(null);
  };

  const canPlay = !drawing && picks.length >= 1 && picks.length <= 10 && stake > 0 && stake <= casinoBalance;

  const handleDraw = () => {
    if (!canPlay) return;
    setDrawing(true);
    playCasinoSfx('dice', muted);
    const wager = stake;
    const lockedPicks = [...picks];

    timerRef.current = window.setTimeout(() => {
      const res = playKenoMath(lockedPicks, wager);
      setDrawn(res.drawnNumbers);
      setDrawing(false);
      setLastInfo({
        won: res.payout > 0,
        text:
          res.payout > 0
            ? `Trafiono ${res.hitCount}/${res.picksCount} · Wygrana +${formatPLN(res.payout)} (${res.multiplier}x)`
            : `Trafiono ${res.hitCount}/${res.picksCount} · Brak wypłaty w tabeli`,
      });
      playCasinoOutcomeSfx(res.payout, wager, muted, { isWin: res.payout > 0 });

      onRoundComplete({
        gameTitle: 'Keno 20/80',
        cost: wager,
        payout: res.payout,
        detail: res.detail,
        isWin: res.payout > 0,
      });
    }, getCasinoDelay(320, speedMode));
  };

  return (
    <div className="space-y-3.5">
      {/* Quick Pick & Picks Counter */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-slate-400">Wybrano: <strong className="text-amber-300 font-mono">{picks.length}/10</strong></span>
          <button
            type="button"
            disabled={drawing}
            onClick={() => quickPick(5)}
            className="px-2.5 py-1 rounded-lg bg-[#152236] hover:bg-[#1E314F] border border-slate-700 text-[11px] font-bold text-slate-200 cursor-pointer"
          >
            Losuj 5
          </button>
          <button
            type="button"
            disabled={drawing}
            onClick={() => quickPick(8)}
            className="px-2.5 py-1 rounded-lg bg-[#152236] hover:bg-[#1E314F] border border-slate-700 text-[11px] font-bold text-slate-200 cursor-pointer"
          >
            Losuj 8
          </button>
          <button
            type="button"
            disabled={drawing}
            onClick={() => {
              setPicks([]);
              setDrawn([]);
              setLastInfo(null);
            }}
            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-400 cursor-pointer"
          >
            Wyczyść
          </button>
        </div>
        <span className="text-[11px] font-mono text-slate-400">Losowanie 20 z 80 kul · RTP ~95%</span>
      </div>

      {/* 80-Number Grid */}
      <div className="rounded-2xl bg-[#0D1626] border border-slate-800 p-3">
        <div className="grid grid-cols-10 gap-1">
          {Array.from({ length: 80 }, (_, idx) => {
            const n = idx + 1;
            const picked = pickSet.has(n);
            const hit = picked && drawnSet.has(n);
            const ballDrawnOnly = !picked && drawnSet.has(n);
            return (
              <button
                key={n}
                type="button"
                disabled={drawing}
                onClick={() => toggleNumber(n)}
                className={`h-8 rounded-md text-[11px] font-mono font-bold border transition-all cursor-pointer ${
                  hit
                    ? 'bg-emerald-500 border-emerald-200 text-slate-950 scale-105 ring-1 ring-emerald-300'
                    : picked
                    ? 'bg-amber-400 border-amber-200 text-slate-950'
                    : ballDrawnOnly
                    ? 'bg-sky-900/60 border-sky-500/50 text-sky-200'
                    : 'bg-[#141E30] border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {n}
              </button>
            );
          })}
        </div>

        {/* Exact Probability Paytable Strip */}
        {picks.length > 0 && KENO_PAYTABLE[picks.length] && (
          <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center gap-1.5 overflow-x-auto pb-1">
            {tierProbs.map((t) => (
              <div
                key={t.hits}
                className="rounded-lg bg-[#121D32] border border-slate-800 px-2 py-1 text-center shrink-0"
              >
                <div className="text-[10px] text-slate-400 font-mono">{t.hits} traf.</div>
                <div className="text-xs font-mono font-extrabold text-amber-300">{t.mult}x</div>
                <div className="text-[9px] font-mono text-slate-500">
                  {t.probPct >= 0.1 ? `${t.probPct.toFixed(2)}%` : `${t.probPct.toFixed(4)}%`}
                </div>
              </div>
            ))}
          </div>
        )}

        {lastInfo && (
          <div
            className={`mt-2.5 text-center text-xs sm:text-sm font-bold font-mono ${
              lastInfo.won ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {lastInfo.text}
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={!canPlay}
        onClick={handleDraw}
        className="w-full min-h-[50px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm sm:text-base transition-colors flex items-center justify-center gap-2 cursor-pointer"
      >
        <Grid3X3 className="w-5 h-5" />
        {drawing
          ? 'Losowanie 20 kul...'
          : picks.length === 0
          ? 'Wybierz od 1 do 10 liczb'
          : !canPlay
          ? 'Za mało środków w kasynie'
          : `Losuj 20 liczb (${picks.length} skreśleń) · ${formatPLN(stake)}`}
      </button>
    </div>
  );
};

// ============================================================================
// 6. AUTOMATY / SLOTY 777 & PROGRESSIVE JACKPOTY (RTP ~94.9% + BONUS BUY)
// ============================================================================

const SLOT_CATEGORIES = TOTAL_CASINO_CATEGORIES.filter((c) => c.id !== 'ruletka');

function getBackdropPatternStyle(pattern: SlotBackdropPattern, accentHex: string): React.CSSProperties {
  const tint = `${accentHex}16`;
  if (pattern === 'grid') {
    return {
      backgroundImage: `linear-gradient(${tint} 1px, transparent 1px), linear-gradient(90deg, ${tint} 1px, transparent 1px)`,
      backgroundSize: '22px 22px',
    };
  }
  if (pattern === 'diagonals') {
    return {
      backgroundImage: `repeating-linear-gradient(45deg, ${tint}, ${tint} 1px, transparent 1px, transparent 14px)`,
    };
  }
  if (pattern === 'dots') {
    return {
      backgroundImage: `radial-gradient(${tint} 1.6px, transparent 1.6px)`,
      backgroundSize: '16px 16px',
    };
  }
  if (pattern === 'diamonds') {
    return {
      backgroundImage: `linear-gradient(135deg, ${tint} 25%, transparent 25%), linear-gradient(225deg, ${tint} 25%, transparent 25%)`,
      backgroundSize: '24px 24px',
    };
  }
  return {
    backgroundImage: `radial-gradient(circle at 50% 50%, ${accentHex}24 0%, transparent 65%)`,
  };
}

function getReelCellClassName(finish: SlotCellFinish, isWin: boolean): string {
  const baseWin = isWin ? 'scale-[1.04] z-10' : '';
  switch (finish) {
    case 'neon_glass':
      return `rounded-2xl border-2 backdrop-blur-md shadow-inner ${baseWin}`;
    case 'gold_vault':
      return `rounded-xl border-[3px] shadow-[inset_0_2px_12px_rgba(251,191,36,0.22)] ${baseWin}`;
    case 'obsidian_stone':
      return `rounded-lg border-2 shadow-[inset_0_4px_10px_rgba(0,0,0,0.85)] ${baseWin}`;
    case 'molten_iron':
      return `rounded-xl border-2 shadow-[inset_0_0_16px_rgba(249,115,22,0.28)] ${baseWin}`;
    case 'arcade_chrome':
      return `rounded-md border-[3px] shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] ${baseWin}`;
    case 'crystal_prism':
      return `rounded-2xl border shadow-[inset_0_0_18px_rgba(125,211,252,0.25)] ${baseWin}`;
    case 'crimson_velvet':
      return `rounded-xl border-2 shadow-[inset_0_4px_14px_rgba(225,29,72,0.24)] ${baseWin}`;
    case 'electric_grid':
      return `rounded-xl border-2 shadow-[inset_0_0_16px_rgba(56,189,248,0.25)] ${baseWin}`;
    default:
      return `rounded-xl border-2 ${baseWin}`;
  }
}

export const CasinoSlotsGame: React.FC<CasinoSubgameProps> = ({
  casinoBalance,
  stake,
  muted,
  speedMode = 'normal',
  onChangeSpeedMode,
  onRoundComplete,
}) => {
  const [categoryId, setCategoryId] = useState<CasinoCategoryId>('zwierzaki_wazdana');
  const categoryGames = useMemo(
    () => ALL_TOTAL_CASINO_GAMES.filter((g) => g.categoryId === categoryId),
    [categoryId]
  );
  const [selectedGame, setSelectedGame] = useState<CasinoGameItem>(
    () => categoryGames[0] ?? ALL_TOTAL_CASINO_GAMES[0]
  );
  const [pools, setPools] = useState<JackpotPoolState>({
    daily: 19465.45,
    grand: 479547.77,
  });
  const [spinning, setSpinning] = useState(false);
  const [grid, setGrid] = useState<string[][]>(() => [
    selectedGame.symbols.slice(0, 3),
    selectedGame.symbols.slice(1, 4),
    selectedGame.symbols.slice(3, 6),
  ]);
  const [winningLines, setWinningLines] = useState<number[]>([]);
  const [lastSpin, setLastSpin] = useState<SlotSpinResult | null>(null);
  const [autoSpinCount, setAutoSpinCount] = useState<number | 'inf'>(10);
  const [autoSpinActive, setAutoSpinActive] = useState(false);
  const [autoRemaining, setAutoRemaining] = useState<number>(0);
  const [autoSpinsDone, setAutoSpinsDone] = useState<number>(0);
  const [stopOnBigWin, setStopOnBigWin] = useState<boolean>(false);
  const [autoNotice, setAutoNotice] = useState<string>('');
  const timersRef = useRef<number[]>([]);
  const executeSpinRef = useRef<(isBonusBuy: boolean) => void>(() => {});
  const autoSpinActiveRef = useRef(false);
  autoSpinActiveRef.current = autoSpinActive;

  useEffect(() => {
    const first = categoryGames[0];
    if (first && selectedGame.categoryId !== categoryId) {
      setAutoSpinActive(false);
      setAutoRemaining(0);
      setSelectedGame(first);
      setGrid([
        first.symbols.slice(0, 3),
        first.symbols.slice(1, 4),
        first.symbols.slice(3, 6),
      ]);
      setWinningLines([]);
      setLastSpin(null);
    }
  }, [categoryId, categoryGames, selectedGame.categoryId]);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) {
        window.clearInterval(id);
        window.clearTimeout(id);
      }
      timersRef.current = [];
    };
  }, []);

  const executeSpin = (isBonusBuy: boolean) => {
    if (spinning) return;
    const buyMult = selectedGame.bonusBuyMultiplier ?? 80;
    const cost = isBonusBuy ? roundPLN(stake * buyMult) : stake;
    if (cost <= 0 || cost > casinoBalance) return;

    setSpinning(true);
    setWinningLines([]);
    playCasinoSfx('dice', muted);

    const lockedGame = selectedGame;
    const lockedPools = pools;
    const spinDurationMs = getCasinoDelay(420, speedMode);
    const animStepMs = speedMode === 'turbo' ? 22 : speedMode === 'fast' ? 38 : 65;

    const anim = window.setInterval(() => {
      const syms = lockedGame.symbols;
      const pick = () => syms[randomInt(0, syms.length - 1)];
      setGrid([
        [pick(), pick(), pick()],
        [pick(), pick(), pick()],
        [pick(), pick(), pick()],
      ]);
    }, animStepMs);
    timersRef.current.push(anim);

    const tid = window.setTimeout(() => {
      window.clearInterval(anim);
      const res = isBonusBuy
        ? spinBonusBuyMath(lockedGame, stake, lockedPools)
        : spinSlotMath(lockedGame, stake, lockedPools);

      setGrid(res.grid);
      setWinningLines(res.winningLines);
      setLastSpin(res);
      setSpinning(false);

      if (res.jackpotContribution > 0 || res.jackpotHit) {
        setPools((prev) => ({
          daily:
            res.jackpotHit?.tier === 'daily'
              ? 12500
              : roundPLN(prev.daily + res.jackpotContribution * 0.4),
          grand:
            res.jackpotHit?.tier === 'grand'
              ? 250000
              : roundPLN(prev.grand + res.jackpotContribution * 0.6),
        }));
      }

      const isVeryBigWin = res.payout >= res.totalCost * 15 || Boolean(res.jackpotHit);
      const isBigWin = res.payout >= res.totalCost * 10 || Boolean(res.jackpotHit);
      if (autoSpinActiveRef.current && (isVeryBigWin || (stopOnBigWin && isBigWin))) {
        setAutoSpinActive(false);
        setAutoRemaining(0);
        setAutoNotice(
          res.jackpotHit
            ? `Zatrzymano auto-obrót — JACKPOT (${res.jackpotHit.tier.toUpperCase()}): ${formatPLN(res.payout)}!`
            : isVeryBigWin
              ? `Zatrzymano auto-obrót po bardzo dużej wygranej: ${formatPLN(res.payout)}!`
              : `Zatrzymano auto-obrót po dużej wygranej: ${formatPLN(res.payout)}!`
        );
      }

      playCasinoOutcomeSfx(res.payout, res.totalCost, muted, {
        isWin: res.payout >= res.totalCost,
        isJackpot: Boolean(res.jackpotHit),
      });
      onRoundComplete({
        gameTitle: lockedGame.title,
        cost: res.totalCost,
        payout: res.payout,
        detail: `${lockedGame.title} · ${res.detail}`,
        isWin: res.payout >= res.totalCost,
      });
    }, spinDurationMs);
    timersRef.current.push(tid);
  };

  executeSpinRef.current = executeSpin;

  useEffect(() => {
    if (!autoSpinActive || spinning) return;
    if (autoRemaining === 0) {
      setAutoSpinActive(false);
      setAutoNotice(`Zakończono auto-obrót (${autoSpinsDone} obrotów).`);
      return;
    }
    if (stake <= 0 || stake > casinoBalance) {
      setAutoSpinActive(false);
      setAutoRemaining(0);
      setAutoNotice('Zatrzymano auto-obrót — brak środków na kolejny obrót.');
      return;
    }
    const pauseMs =
      autoSpinsDone === 0 ? 15 : speedMode === 'turbo' ? 30 : speedMode === 'fast' ? 85 : 170;
    const tid = window.setTimeout(() => {
      setAutoRemaining((prev) => (prev > 0 ? prev - 1 : prev));
      setAutoSpinsDone((prev) => prev + 1);
      executeSpinRef.current(false);
    }, pauseMs);
    return () => window.clearTimeout(tid);
  }, [autoSpinActive, spinning, autoRemaining, autoSpinsDone, stake, casinoBalance, speedMode]);

  const canSpin = !spinning && stake > 0 && stake <= casinoBalance;
  const bonusCost = roundPLN(stake * (selectedGame.bonusBuyMultiplier ?? 80));
  const canBonusBuy =
    selectedGame.mechanic === 'bonus_buy_slot' && !spinning && !autoSpinActive && bonusCost <= casinoBalance;

  const activeTheme = useMemo(() => getSlotVisualTheme(selectedGame), [selectedGame]);
  const hasJackpot =
    selectedGame.mechanic === 'progressive_jackpot' || Boolean(selectedGame.jackpotAmount);
  const supportsGrandPool = selectedGame.jackpotTier === 'grand';

  return (
    <div className="space-y-3.5">
      {/* Category Selector */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {SLOT_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            disabled={spinning || autoSpinActive}
            onClick={() => {
              playCasinoSfx('click', muted);
              setCategoryId(cat.id);
            }}
            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
              categoryId === cat.id
                ? 'bg-[#0F4C35] border-amber-400/70 text-amber-200'
                : 'bg-[#101828] border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {cat.title}
          </button>
        ))}
      </div>

      {/* Bespoke Theme Game Picker inside category */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {categoryGames.map((g) => {
          const active = g.id === selectedGame.id;
          const cardTheme = getSlotVisualTheme(g);
          const gHasJackpot = g.mechanic === 'progressive_jackpot' || Boolean(g.jackpotAmount);
          return (
            <button
              key={g.id}
              type="button"
              disabled={spinning || autoSpinActive}
              onClick={() => {
                playCasinoSfx('click', muted);
                setSelectedGame(g);
                setGrid([g.symbols.slice(0, 3), g.symbols.slice(1, 4), g.symbols.slice(3, 6)]);
                setWinningLines([]);
                setLastSpin(null);
              }}
              style={{
                background: cardTheme.cabinetBgCss,
                borderColor: active ? cardTheme.accentHex : `${cardTheme.accentHex}40`,
                boxShadow: active ? `0 0 18px ${cardTheme.accentHex}38` : undefined,
              }}
              className={`relative rounded-xl border-2 px-2.5 py-2 text-left transition-all overflow-hidden cursor-pointer disabled:opacity-50 ${
                active ? 'scale-[1.02] ring-1 ring-white/30' : 'opacity-85 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-sm leading-none tracking-tight">
                  {cardTheme.emblemLeft}
                  {cardTheme.emblemRight}
                </span>
                <div className="flex items-center gap-1">
                  {gHasJackpot && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[9px] uppercase tracking-wider shadow">
                      {g.jackpotTier === 'grand' ? 'GRAND JP' : 'JACKPOT'}
                    </span>
                  )}
                  {g.mechanic === 'bonus_buy_slot' && (
                    <span className="px-1 py-0.5 rounded bg-violet-500/85 text-white font-bold text-[8px] uppercase">
                      BUY
                    </span>
                  )}
                  {g.isNew && !gHasJackpot && (
                    <span className="px-1 py-0.5 rounded bg-emerald-400 text-slate-950 font-black text-[8px] uppercase">
                      NOWOŚĆ
                    </span>
                  )}
                </div>
              </div>
              <div className="text-[11px] font-extrabold text-white truncate drop-shadow-sm">
                {g.title}
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-200/80 mt-0.5">
                <span className="truncate">{g.provider}</span>
                <span style={{ color: cardTheme.accentHex }} className="font-bold shrink-0">
                  {g.rtp}%
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bespoke Slot Machine Cabinet */}
      <div
        className="relative rounded-2xl border-2 p-4 space-y-3.5 overflow-hidden transition-all duration-300 shadow-2xl"
        style={{
          background: activeTheme.cabinetBgCss,
          borderColor: activeTheme.cabinetBorderHex,
          boxShadow: `0 10px 34px -8px ${activeTheme.accentHex}45, inset 0 1px 0 rgba(255,255,255,0.12)`,
        }}
      >
        {/* Subtle per-slot geometric pattern backdrop */}
        <div
          className="pointer-events-none absolute inset-0 opacity-75"
          style={getBackdropPatternStyle(activeTheme.patternKind, activeTheme.accentHex)}
        />

        {/* Custom Top Marquee Banner */}
        <div
          className="relative z-10 rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 flex-wrap"
          style={{
            background: activeTheme.marqueeBgCss,
            borderColor: `${activeTheme.accentHex}65`,
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-10 h-10 rounded-xl border flex items-center justify-center text-xl shrink-0 bg-slate-950/65 shadow-inner"
              style={{ borderColor: `${activeTheme.accentHex}75` }}
            >
              {activeTheme.emblemLeft}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm sm:text-base font-black text-white tracking-tight truncate">
                  {selectedGame.title}
                </h4>
                {hasJackpot ? (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black text-[9px] uppercase tracking-wider inline-flex items-center gap-1 shadow">
                    <Trophy className="w-3 h-3" />
                    {supportsGrandPool ? 'Progressive Grand Jackpot' : 'Jackpot Aktywny'}
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-slate-950/75 border border-white/15 text-slate-200 font-bold text-[9px] uppercase tracking-wider">
                    {selectedGame.mechanic === 'bonus_buy_slot' ? 'Bonus Buy Slot' : 'Klasyczny Automat'}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-200/85 truncate mt-0.5">
                {activeTheme.tagline} · <span className="font-mono">{selectedGame.provider}</span> · RTP{' '}
                <span style={{ color: activeTheme.accentHex }} className="font-mono font-bold">
                  {selectedGame.rtp}%
                </span>{' '}
                · {selectedGame.volatility}
              </p>
            </div>
          </div>

          <div
            className="hidden sm:flex w-9 h-9 rounded-xl border items-center justify-center text-lg shrink-0 bg-slate-950/60"
            style={{ borderColor: `${activeTheme.accentHex}55` }}
          >
            {activeTheme.emblemRight}
          </div>
        </div>

        {/* Dedicated 4-Tier Jackpot Bar ONLY on Jackpot-enabled Slots */}
        {hasJackpot ? (
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-center">
            <div className="rounded-lg bg-slate-950/75 border border-emerald-400/40 px-2 py-1.5">
              <div className="text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                Mini Jackpot (15x)
              </div>
              <div className="text-xs font-mono font-black text-white tabular-nums">
                {formatPLN(roundPLN(stake * 15))}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/75 border border-sky-400/45 px-2 py-1.5">
              <div className="text-[9px] font-bold uppercase tracking-wider text-sky-300">
                Minor Jackpot (50x)
              </div>
              <div className="text-xs font-mono font-black text-white tabular-nums">
                {formatPLN(roundPLN(stake * 50))}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/80 border border-amber-400/55 px-2 py-1.5">
              <div className="text-[9px] font-bold uppercase tracking-wider text-amber-300">
                Daily Jackpot
              </div>
              <div className="text-xs font-mono font-black text-amber-200 tabular-nums">
                {formatPLN(pools.daily)}
              </div>
            </div>
            <div
              className={`rounded-lg px-2 py-1.5 border ${
                supportsGrandPool
                  ? 'bg-rose-950/75 border-rose-400/70'
                  : 'bg-slate-950/60 border-slate-700/70 opacity-75'
              }`}
            >
              <div
                className={`text-[9px] font-bold uppercase tracking-wider ${
                  supportsGrandPool ? 'text-rose-300' : 'text-slate-400'
                }`}
              >
                {supportsGrandPool ? 'Grand Jackpot' : 'Max Mnożnik'}
              </div>
              <div className="text-xs font-mono font-black text-white tabular-nums">
                {supportsGrandPool ? formatPLN(pools.grand) : `${selectedGame.maxWinMultiplier}x`}
              </div>
            </div>
          </div>
        ) : (
          <div className="relative z-10 rounded-lg bg-slate-950/55 border border-white/10 px-3 py-1.5 flex items-center justify-between gap-2 text-[10px] font-mono text-slate-300">
            <span>🎰 Automat klasyczny (brak puli Jackpot — pełne bazowe RTP {selectedGame.rtp}%)</span>
            <span style={{ color: activeTheme.accentHex }} className="font-bold shrink-0">
              Max: {selectedGame.maxWinMultiplier}x
            </span>
          </div>
        )}

        {/* Jackpot Hit Celebration Banner */}
        {!spinning && lastSpin?.jackpotHit && (
          <div className="relative z-10 rounded-xl border-2 border-amber-300 bg-gradient-to-r from-amber-500/30 via-rose-500/30 to-amber-500/30 px-4 py-2.5 text-center shadow-[0_0_25px_rgba(251,191,36,0.45)] animate-pulse">
            <div className="flex items-center justify-center gap-2 text-amber-200 font-black text-sm sm:text-base uppercase tracking-wider">
              <Trophy className="w-5 h-5 text-amber-300" />
              <span>
                JACKPOT! ({lastSpin.jackpotHit.tier.toUpperCase()}) · +{formatPLN(lastSpin.jackpotHit.amount)}
              </span>
              <Trophy className="w-5 h-5 text-amber-300" />
            </div>
          </div>
        )}

        {/* 3x3 Custom Framed Reel Window */}
        <div
          className="relative z-10 max-w-[330px] mx-auto rounded-2xl border-2 p-2.5 bg-slate-950/65 shadow-inner"
          style={{ borderColor: `${activeTheme.accentHex}70` }}
        >
          <div className="grid grid-cols-3 gap-2">
            {grid.map((row, rIdx) =>
              row.map((sym, cIdx) => {
                const onWinRow =
                  (winningLines.includes(0) && rIdx === 0) ||
                  (winningLines.includes(1) && rIdx === 1) ||
                  (winningLines.includes(2) && rIdx === 2) ||
                  (winningLines.includes(3) && rIdx === cIdx) ||
                  (winningLines.includes(4) && rIdx + cIdx === 2);
                const isActiveWin = onWinRow && !spinning;
                return (
                  <div
                    key={`${rIdx}-${cIdx}`}
                    style={{
                      background: isActiveWin
                        ? `radial-gradient(circle, ${activeTheme.winGlowHex}44 0%, rgba(10,14,24,0.95) 85%)`
                        : activeTheme.cellBgCss,
                      borderColor: isActiveWin ? activeTheme.winGlowHex : activeTheme.cellBorderHex,
                      boxShadow: isActiveWin ? `0 0 18px ${activeTheme.winGlowHex}66` : undefined,
                    }}
                    className={`h-20 flex items-center justify-center text-3xl sm:text-4xl select-none transition-all ${getReelCellClassName(
                      activeTheme.cellFinish,
                      isActiveWin
                    )} ${spinning ? 'opacity-85 scale-[0.98]' : ''}`}
                  >
                    <span className={isActiveWin ? 'drop-shadow-[0_0_8px_rgba(255,255,255,0.65)]' : ''}>
                      {sym}
                    </span>
                  </div>
                );
              })
            )}
          </div>
          {/* Symbol legend */}
          <div className="mt-2 pt-1.5 border-t border-white/10 flex items-center justify-center gap-2 text-xs">
            <span className="text-[9px] font-mono uppercase tracking-wider text-slate-400">
              Symbole:
            </span>
            {selectedGame.symbols.map((s, idx) => (
              <span
                key={idx}
                className={idx === 0 ? 'text-sm drop-shadow' : 'text-xs opacity-85'}
                title={idx === 0 ? 'Symbol Premium / Jackpot' : undefined}
              >
                {s}
              </span>
            ))}
          </div>
        </div>

        <div className="relative z-10 min-h-[22px] text-center text-xs font-mono font-bold">
          {spinning ? (
            <span style={{ color: activeTheme.accentHex }}>Bębny się kręcą...</span>
          ) : lastSpin ? (
            <span className={lastSpin.payout >= lastSpin.totalCost ? 'text-emerald-300' : 'text-rose-200'}>
              {lastSpin.detail} · Wypłata: {formatPLN(lastSpin.payout)}
            </span>
          ) : (
            <span className="text-slate-200/75 font-sans font-normal">
              {hasJackpot
                ? 'Pula Jackpot aktywna — każdy obrót może uruchomić Mini, Minor, Daily lub Grand Jackpot!'
                : 'Realna dystrybucja automatów (~79,5% pustych obrotów, rzadki bonus 1 na ~167 spinów)'}
            </span>
          )}
        </div>
      </div>

      {/* Spin, Auto-Spin & Bonus Buy Buttons */}
      <div className="flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          disabled={!canSpin || autoSpinActive}
          onClick={() => {
            setAutoNotice('');
            executeSpin(false);
          }}
          style={
            !canSpin || autoSpinActive
              ? undefined
              : {
                  background: activeTheme.spinBtnCss,
                  boxShadow: `0 4px 16px ${activeTheme.accentHex}38`,
                }
          }
          className="flex-1 min-h-[50px] rounded-xl disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm sm:text-base transition-all hover:brightness-110 flex items-center justify-center gap-2 cursor-pointer"
        >
          <Flame className="w-5 h-5" />
          {spinning
            ? 'Kręcenie...'
            : !canSpin
            ? 'Za mało środków w kasynie'
            : `Zakręć · ${formatPLN(stake)}`}
        </button>

        {autoSpinActive ? (
          <button
            type="button"
            onClick={() => {
              setAutoSpinActive(false);
              setAutoRemaining(0);
              setAutoNotice(`Zatrzymano auto-obrót po ${autoSpinsDone} obrotach.`);
            }}
            className="sm:w-56 min-h-[50px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 px-3 cursor-pointer animate-pulse"
          >
            <Square className="w-4 h-4 fill-current" />
            STOP Auto ({autoRemaining < 0 ? `∞ · #${autoSpinsDone}` : `zostało ${autoRemaining}`})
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
            className="sm:w-56 min-h-[50px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-extrabold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 px-3 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Auto-obrót ({autoSpinCount === 'inf' ? '∞' : `${autoSpinCount}x`})
          </button>
        )}

        {selectedGame.mechanic === 'bonus_buy_slot' && (
          <button
            type="button"
            disabled={!canBonusBuy}
            onClick={() => executeSpin(true)}
            className="sm:w-56 min-h-[50px] rounded-xl bg-violet-600 hover:bg-violet-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-extrabold text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 px-3 cursor-pointer"
          >
            <Zap className="w-4 h-4" />
            Bonus Buy ({selectedGame.bonusBuyMultiplier ?? 80}x · {formatPLN(bonusCost)})
          </button>
        )}
      </div>

      {/* Auto-Spin Settings & Speed Control Bar */}
      <div className="rounded-xl bg-[#0D1626] border border-slate-800 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              Liczba auto-obrotów:
            </span>
            {([10, 25, 50, 100, 'inf'] as const).map((cnt) => (
              <button
                key={String(cnt)}
                type="button"
                disabled={autoSpinActive}
                onClick={() => {
                  playCasinoSfx('click', muted);
                  setAutoSpinCount(cnt);
                }}
                className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                  autoSpinCount === cnt
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-[#121D32] border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {cnt === 'inf' ? '∞ Bez limitu' : `${cnt}x`}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Gauge className="w-3.5 h-3.5 text-amber-300" />
              Prędkość:
            </span>
            {(['normal', 'fast', 'turbo'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  playCasinoSfx('click', muted);
                  onChangeSpeedMode?.(mode);
                }}
                className={`px-2.5 py-1 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                  speedMode === mode
                    ? 'bg-amber-400 border-amber-300 text-slate-950'
                    : 'bg-[#121D32] border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {mode === 'normal' ? '1x' : mode === 'fast' ? '2x Szybciej' : '⚡ Turbo'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-slate-800/80 text-[11px]">
          <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={stopOnBigWin}
              onChange={(e) => setStopOnBigWin(e.target.checked)}
              className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-400"
            />
            <span>Zatrzymaj auto-obrót już przy ≥10x (≥15x / Jackpot zatrzymuje zawsze)</span>
          </label>
          {(autoSpinActive || autoNotice) && (
            <span className={`font-mono font-bold ${autoSpinActive ? 'text-emerald-300' : 'text-amber-300'}`}>
              {autoSpinActive
                ? `Auto aktywne · wykonano ${autoSpinsDone} obr.${autoRemaining > 0 ? ` (zostało ${autoRemaining})` : ''}`
                : autoNotice}
            </span>
          )}
        </div>
      </div>

      <div className="text-[10px] text-slate-500 flex items-center gap-1.5">
        <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span>
          Kasyno nie zawyża szans na start — każdy obrót losowany jest niezależnym generatorom liczb CSPRNG zgodnie z deklarowanym RTP gry.
        </span>
      </div>
    </div>
  );
};
