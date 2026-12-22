import React, { useEffect, useRef, useState } from 'react';
import { ATM_CATALOG } from '../game/catalog';
import { depositToAtm, getAtmRemainingLimits, withdrawFromAtm } from '../game/engine';
import { CASH_DEPOSIT_PRESETS } from '../game/bankAmlSystem';
import type { LiveAtmKiosk } from '../game/liveWorld';
import type { AtmMachineSpec, SaveGame } from '../game/types';
import {
  AnimatedFinancialModal,
  AnimatedNoticeBanner,
  AnimatedViewTransition,
} from './ui/AnimatedFinancialModal';

interface Props {
  isOpen?: boolean;
  save: SaveGame;
  onUpdate: (next: SaveGame) => void;
  onClose: () => void;
  kiosk?: LiveAtmKiosk | null;
}

type TerminalScreen = 'welcome' | 'withdraw' | 'deposit' | 'processing' | 'receipt';

export const InteractiveAtmTerminalModal: React.FC<Props> = ({
  isOpen = true,
  save,
  onUpdate,
  onClose,
  kiosk,
}) => {
  const lastKioskRef = useRef<LiveAtmKiosk | null>(kiosk ?? null);
  if (kiosk) {
    lastKioskRef.current = kiosk;
  }
  const activeKiosk = isOpen ? kiosk ?? null : lastKioskRef.current;

  const defaultMachineId = activeKiosk?.machineId ?? ATM_CATALOG[0]?.id ?? 'bank';
  const [selectedMachineId, setSelectedMachineId] = useState<string>(defaultMachineId);
  const [screen, setScreen] = useState<TerminalScreen>('welcome');
  const [inputDigits, setInputDigits] = useState<string>('500');
  const [lastTransaction, setLastTransaction] = useState<{
    mode: 'withdraw' | 'deposit';
    amount: number;
    fee: number;
    title: string;
    amlNote?: string;
  } | null>(null);
  const [animatingCash, setAnimatingCash] = useState<'dispensing' | 'inserting' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedMachineId(kiosk?.machineId ?? ATM_CATALOG[0]?.id ?? 'bank');
      setScreen('welcome');
      setErrorMessage(null);
      setAnimatingCash(null);
    }
  }, [isOpen, kiosk?.machineId]);

  const machine: AtmMachineSpec =
    ATM_CATALOG.find((m) => m.id === selectedMachineId) ?? ATM_CATALOG[0];

  const limits = getAtmRemainingLimits(save, machine.id);
  const numericAmount = Math.max(0, Number(inputDigits) || 0);
  const feePercent = Math.round(machine.feeRate * 100);
  const estimatedFee =
    screen === 'withdraw'
      ? Math.round(numericAmount * machine.feeRate)
      : 0;

  const pushDigit = (digit: string) => {
    setErrorMessage(null);
    setInputDigits((prev) => {
      const cleaned = prev === '0' ? '' : prev;
      const maxLen = screen === 'deposit' ? 10 : 7;
      if (cleaned.length >= maxLen) return prev;
      return cleaned + digit;
    });
  };

  const clearDigits = () => {
    setErrorMessage(null);
    setInputDigits('0');
  };

  const backspaceDigit = () => {
    setErrorMessage(null);
    setInputDigits((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
  };

  const handleQuickAmount = (amt: number) => {
    setErrorMessage(null);
    setInputDigits(String(Math.max(0, Math.floor(amt))));
  };

  const handleSetMaxAmount = (mode: 'withdraw' | 'deposit') => {
    if (mode === 'deposit') {
      handleQuickAmount(Math.floor(save.cashBalance));
      return;
    }
    const maxWithoutFee = Math.floor(save.bankBalance / (1 + machine.feeRate));
    handleQuickAmount(Math.min(Math.floor(limits.remainingWithdraw), Math.max(0, maxWithoutFee)));
  };

  const handleExecuteTransaction = (mode: 'withdraw' | 'deposit', customAmt?: number) => {
    const amt = customAmt ?? numericAmount;
    if (amt <= 0) return;

    setErrorMessage(null);
    setScreen('processing');
    setAnimatingCash(mode === 'withdraw' ? 'dispensing' : 'inserting');

    window.setTimeout(() => {
      const fee =
        mode === 'withdraw'
          ? Math.round(amt * machine.feeRate)
          : 0;
      const res =
        mode === 'withdraw'
          ? withdrawFromAtm(save, machine.id, amt)
          : depositToAtm(save, amt, machine.id);

      if (res.error) {
        setAnimatingCash(null);
        setErrorMessage(res.error);
        setScreen(mode);
        return;
      }

      onUpdate(res.nextState);
      const amlNote =
        mode === 'deposit' && 'verificationTriggered' in res && res.verificationTriggered
          ? res.message
          : undefined;
      setLastTransaction({
        mode,
        amount: amt,
        fee,
        title: activeKiosk ? `${activeKiosk.name} (${activeKiosk.locationLabel})` : machine.name,
        amlNote,
      });
      setAnimatingCash(null);
      setScreen('receipt');
    }, 600);
  };

  const quickWithdrawAmounts = [100, 500, 1000, 2500, 5000, 10000];
  const activeQuickAmounts: readonly number[] =
    screen === 'deposit' ? CASH_DEPOSIT_PRESETS : quickWithdrawAmounts;

  return (
    <AnimatedFinancialModal
      isOpen={isOpen}
      onClose={onClose}
      zIndexClass="z-50"
      backdropClassName="bg-black/75 backdrop-blur-sm p-2.5 sm:p-4"
      panelClassName="w-full max-w-sm sm:max-w-md max-h-[86dvh] flex flex-col rounded-2xl border-2 border-zinc-700 bg-gradient-to-b from-zinc-800 via-zinc-900 to-zinc-950 shadow-[0_20px_60px_rgba(0,0,0,0.9)] overflow-hidden"
      ariaLabel={activeKiosk ? activeKiosk.name : machine.name}
    >
        {/* Pinned compact header with always-visible exit button */}
        <div
          className="shrink-0 px-3 py-2.5 border-b border-zinc-700 flex items-center justify-between gap-2"
          style={{
            background: `linear-gradient(90deg, ${activeKiosk?.accentHex ?? '#0284c7'}28, rgba(24,24,27,0.96))`,
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="w-8 h-8 shrink-0 rounded-lg flex items-center justify-center text-base font-black border"
              style={{
                borderColor: activeKiosk?.accentHex ?? '#38bdf8',
                backgroundColor: `${activeKiosk?.accentHex ?? '#0284c7'}24`,
              }}
            >
              🏧
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-black text-white tracking-tight truncate">
                {activeKiosk ? activeKiosk.name : machine.name}
              </h3>
              <div className="text-[10px] font-semibold text-zinc-400 truncate">
                {activeKiosk ? `📍 ${activeKiosk.locationLabel}` : 'Terminal bankomatowy 24/7'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij bankomat"
            className="shrink-0 px-2.5 py-1 rounded-lg bg-red-500/25 hover:bg-red-500/40 border border-red-500/50 text-red-100 text-xs font-black transition-all cursor-pointer"
          >
            ✕ Wyjdź
          </button>
        </div>

        {/* Scrollable compact ATM body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {!activeKiosk && (
            <select
              value={selectedMachineId}
              onChange={(e) => setSelectedMachineId(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-bold text-zinc-200"
            >
              {ATM_CATALOG.map((m: AtmMachineSpec) => (
                <option key={m.id} value={m.id}>
                  {m.name} (prowizja {Math.round(m.feeRate * 100)}%)
                </option>
              ))}
            </select>
          )}

          {/* Compact LCD screen */}
          <div className="rounded-xl border-2 border-zinc-700 bg-gradient-to-br from-sky-950 via-slate-950 to-zinc-950 p-2.5 sm:p-3 shadow-[inset_0_0_24px_rgba(14,165,233,0.18)] relative overflow-hidden">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.1),transparent_70%)]" />

            {/* Status line */}
            <div className="relative z-10 flex items-center justify-between gap-2 border-b border-sky-500/20 pb-1.5 mb-2">
              <div className="text-[11px] font-semibold text-zinc-300 leading-tight">
                Prowizja: <span className="text-amber-300 font-black">{feePercent}%</span> • Limit dzienny:{' '}
                <span className="text-sky-300 font-black">
                  {limits.dailyLimit.toLocaleString('pl-PL')} zł
                </span>
                <div className="text-[10px] text-zinc-400 mt-0.5">
                  {screen === 'withdraw' ? (
                    <>
                      Pozostało wypłaty dziś:{' '}
                      <span className="text-sky-300 font-bold">
                        {Math.floor(limits.remainingWithdraw).toLocaleString('pl-PL')} zł
                      </span>
                    </>
                  ) : (
                    <>
                      Wpłata gotówki:{' '}
                      <span className="text-emerald-300 font-bold">
                        bez limitu · 0% prowizji
                      </span>
                    </>
                  )}
                </div>
              </div>
              <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[9px] font-mono font-bold">
                ● ONLINE
              </span>
            </div>

            {/* Compact balances */}
            <div className="relative z-10 grid grid-cols-2 gap-2 mb-2.5">
              <div className="rounded-lg bg-sky-950/60 border border-sky-500/30 px-2.5 py-1.5">
                <div className="text-[9px] font-bold uppercase text-sky-300/80 truncate">
                  💳 Karta (mBank)
                </div>
                <div className="text-sm sm:text-base font-black font-mono text-sky-300">
                  {Math.round(save.bankBalance).toLocaleString('pl-PL')} zł
                </div>
              </div>
              <div className="rounded-lg bg-emerald-950/50 border border-emerald-500/30 px-2.5 py-1.5">
                <div className="text-[9px] font-bold uppercase text-emerald-300/80 truncate">
                  💵 Gotówka
                </div>
                <div className="text-sm sm:text-base font-black font-mono text-emerald-300">
                  {Math.round(save.cashBalance).toLocaleString('pl-PL')} zł
                </div>
              </div>
            </div>

            {screen === 'deposit' && (
              <div className="relative z-10 mb-2 px-2 py-1 rounded-md bg-emerald-500/10 border border-emerald-400/30 text-[10px] text-emerald-200 leading-snug">
                Wpłatomat przyjmuje dowolną kwotę (od 100 zł do ponad 1 000 000 zł). Ewentualne prośby AML pojawią się w zakładce „Weryfikacja finansowa” w mBanku.
              </div>
            )}

            <AnimatedNoticeBanner
              show={Boolean(errorMessage)}
              bannerKey={errorMessage ?? 'none'}
              className="relative z-10"
            >
              {errorMessage && (
                <div className="mb-2 px-2.5 py-1.5 rounded-lg bg-red-950/85 border border-red-500/60 text-red-200 text-[11px] font-bold">
                  ⚠️ {errorMessage}
                </div>
              )}
            </AnimatedNoticeBanner>

            {/* Screen content */}
            <AnimatedViewTransition viewKey={screen} className="relative z-10">
              {screen === 'welcome' && (
                <div className="text-center py-1">
                  <div className="text-xs font-bold text-zinc-300 mb-2">
                    Wybierz operację:
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMessage(null);
                        setScreen('withdraw');
                      }}
                      className="px-3 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-black text-xs shadow border border-sky-400 transition-all cursor-pointer flex flex-col items-center gap-0.5"
                    >
                      <span className="text-base">💵</span>
                      <span>Wypłać Gotówkę</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMessage(null);
                        setScreen('deposit');
                      }}
                      className="px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow border border-emerald-400 transition-all cursor-pointer flex flex-col items-center gap-0.5"
                    >
                      <span className="text-base">💳</span>
                      <span>Wpłać na Konto</span>
                    </button>
                  </div>
                </div>
              )}

              {(screen === 'withdraw' || screen === 'deposit') && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wider text-sky-300">
                      {screen === 'withdraw' ? 'Wypłata z konta' : 'Wpłata do bankomatu'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMessage(null);
                        setScreen('welcome');
                      }}
                      className="text-[11px] text-zinc-400 hover:text-white underline cursor-pointer"
                    >
                      ← Wróć
                    </button>
                  </div>

                  {/* Amount display */}
                  <div className="rounded-lg bg-black/65 border border-sky-500/40 px-2.5 py-2 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[9px] text-zinc-400 uppercase font-bold">
                        Kwota:
                      </div>
                      <div className="text-lg sm:text-xl font-black font-mono text-white leading-tight">
                        {numericAmount.toLocaleString('pl-PL')} zł
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {screen === 'withdraw' && (
                        <div className="text-right">
                          <div className="text-[9px] text-amber-400 uppercase font-bold">
                            Prowizja
                          </div>
                          <div className="text-xs font-black font-mono text-amber-300">
                            +{estimatedFee.toLocaleString('pl-PL')} zł
                          </div>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => handleSetMaxAmount(screen)}
                        className="px-2 py-1 rounded-md bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-sky-200 text-[10px] font-black uppercase cursor-pointer"
                      >
                        Max
                      </button>
                    </div>
                  </div>

                  {/* Quick amounts */}
                  <div className={`grid ${screen === 'deposit' ? 'grid-cols-4' : 'grid-cols-3'} gap-1`}>
                    {activeQuickAmounts.map((qa) => (
                      <button
                        type="button"
                        key={qa}
                        onClick={() => handleQuickAmount(qa)}
                        className="px-1 py-1 rounded-md bg-zinc-800/90 hover:bg-sky-900 border border-zinc-700 hover:border-sky-500 text-[10px] font-mono font-bold text-zinc-200 transition-all cursor-pointer tabular-nums"
                      >
                        {qa >= 1000000
                          ? `${qa / 1000000} mln`
                          : qa >= 1000
                            ? `${qa / 1000}k`
                            : qa}{' '}
                        zł
                      </button>
                    ))}
                  </div>

                  {/* Compact integrated keypad */}
                  <div className="grid grid-cols-3 gap-1 pt-0.5">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '00', '⌫'].map((btn) => (
                      <button
                        type="button"
                        key={btn}
                        onClick={() => {
                          if (btn === '⌫') backspaceDigit();
                          else pushDigit(btn);
                        }}
                        className="py-1.5 rounded-lg bg-gradient-to-b from-zinc-800 to-zinc-900 hover:from-zinc-700 hover:to-zinc-800 border border-zinc-700 text-white font-mono font-black text-xs active:scale-95 transition-all cursor-pointer"
                      >
                        {btn}
                      </button>
                    ))}
                  </div>

                  {/* Confirm & clear */}
                  <div className="flex gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => handleExecuteTransaction(screen)}
                      disabled={numericAmount <= 0}
                      className="flex-1 py-2 rounded-lg bg-gradient-to-r from-sky-500 to-emerald-500 hover:from-sky-400 hover:to-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-950 font-black text-xs uppercase tracking-wider shadow transition-all cursor-pointer"
                    >
                      Potwierdź {screen === 'withdraw' ? 'wypłatę' : 'wpłatę'}
                    </button>
                    <button
                      type="button"
                      onClick={clearDigits}
                      className="px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-black cursor-pointer"
                    >
                      C
                    </button>
                  </div>
                </div>
              )}

              {screen === 'processing' && (
                <div className="text-center py-5">
                  <div className="text-3xl animate-bounce mb-2">
                    {animatingCash === 'dispensing' ? '💵' : '💳'}
                  </div>
                  <h4 className="text-sm font-black text-white">
                    {animatingCash === 'dispensing'
                      ? 'Wydawanie gotówki...'
                      : 'Przeliczanie i wpłata na konto...'}
                  </h4>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    Autoryzacja transakcji...
                  </p>
                </div>
              )}

              {screen === 'receipt' && lastTransaction && (
                <div className="bg-zinc-900/90 border border-emerald-500/40 rounded-xl p-3 text-center">
                  <div className="text-emerald-400 text-xl mb-0.5">✅</div>
                  <h4 className="text-xs font-black text-white">Transakcja zakończona</h4>
                  <div className="text-[11px] text-zinc-300 font-mono mt-1.5 space-y-0.5">
                    <div>
                      {lastTransaction.mode === 'withdraw' ? 'Wypłata' : 'Wpłata'}:{' '}
                      <span className="text-white font-bold">
                        {lastTransaction.amount.toLocaleString('pl-PL')} zł
                      </span>
                    </div>
                    {lastTransaction.fee > 0 && <div>Prowizja: {lastTransaction.fee} zł</div>}
                    {lastTransaction.amlNote && (
                      <div className="mt-2 rounded-lg bg-amber-950/60 border border-amber-500/40 p-2 text-[10px] font-sans text-amber-200 text-left leading-snug">
                        {lastTransaction.amlNote}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => setScreen('welcome')}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-black transition-all cursor-pointer"
                    >
                      Kolejna operacja
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-200 text-xs font-black transition-all cursor-pointer"
                    >
                      Zakończ
                    </button>
                  </div>
                </div>
              )}
            </AnimatedViewTransition>
          </div>
        </div>

        {/* Pinned compact footer with clear exit button */}
        <div className="shrink-0 px-3 py-2 border-t border-zinc-800 bg-zinc-950/95 flex items-center justify-between gap-2">
          <span
            className={`text-[10px] font-mono font-bold truncate ${
              animatingCash ? 'text-emerald-300 animate-pulse' : 'text-zinc-500'
            }`}
          >
            {animatingCash === 'dispensing'
              ? '💵 PODAJNIK AKTYWNY'
              : animatingCash === 'inserting'
                ? '📥 PRZYJMOWANIE GOTÓWKI'
                : 'ATM SECURE • SSL'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-red-600/80 border border-zinc-700 hover:border-red-400 text-zinc-100 text-xs font-black transition-all cursor-pointer"
          >
            ⏏ Wyjdź z bankomatu
          </button>
        </div>
    </AnimatedFinancialModal>
  );
};
