import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Banknote,
  Building2,
  CheckCircle2,
  Clock,
  Landmark,
  Smartphone,
  Wallet,
  Zap,
} from 'lucide-react';
import {
  AnimatedNoticeBanner,
  AnimatedTransactionList,
  AnimatedTransactionRow,
} from './ui/AnimatedFinancialModal';
import {
  ATM_CATALOG,
  formatGameTime,
  formatPLN,
  formatShortDatePL,
} from '../game/catalog';
import {
  calculateAtmWithdrawal,
  depositToAtm,
  getAtmDailyUsageForToday,
  getMaxAtmWithdrawal,
  withdrawFromAtm,
} from '../game/engine';
import {
  BANK_FUNDS_SOURCES,
  BankFundsSourceId,
  CASH_DEPOSIT_PRESETS,
} from '../game/bankAmlSystem';
import { AtmTypeId, SaveGame } from '../game/types';

interface AtmViewProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onOpenBank: () => void;
}

const QUICK_AMOUNTS = [100, 500, 1000, 5000];

const ATM_ICONS: Record<AtmTypeId, React.ComponentType<{ className?: string }>> = {
  bank: Landmark,
  network: Building2,
  express: Zap,
};

function parseAmountInput(raw: string): number {
  const cleaned = raw.replace(/\s+/g, '').replace(',', '.');
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100) / 100;
}

function formatWholePLN(val: number): string {
  return `${Math.round(val).toLocaleString('pl-PL')} zł`;
}

export const AtmView: React.FC<AtmViewProps> = ({ save, onUpdateSave, onOpenBank }) => {
  const [mode, setMode] = useState<'withdraw' | 'deposit'>('withdraw');
  const [selectedAtmId, setSelectedAtmId] = useState<AtmTypeId>('bank');
  const [withdrawInput, setWithdrawInput] = useState<string>('500');
  const [depositInput, setDepositInput] = useState<string>('1000');
  const [depositSource, setDepositSource] = useState<BankFundsSourceId | ''>('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string; amlTriggered?: boolean } | null>(null);

  const bankBalance = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBalance = typeof save.cashBalance === 'number' ? save.cashBalance : 0;
  const todayUsage = getAtmDailyUsageForToday(save);

  const selectedAtm = useMemo(
    () => ATM_CATALOG.find((a) => a.id === selectedAtmId) ?? ATM_CATALOG[0],
    [selectedAtmId]
  );

  const selectedUsedToday = todayUsage[selectedAtm.id] || 0;
  const remainingLimit = Math.max(0, Math.round((selectedAtm.dailyLimit - selectedUsedToday) * 100) / 100);

  const parsedWithdraw = parseAmountInput(withdrawInput);
  const calc = calculateAtmWithdrawal(parsedWithdraw, selectedAtm.id);
  const maxWithdrawNow = getMaxAtmWithdrawal(bankBalance, remainingLimit, selectedAtm.id);

  const withdrawValidationError = useMemo(() => {
    if (remainingLimit <= 0) {
      return `Dzienny limit tego bankomatu został wyczerpany (odnowi się o 00:00 czasu gry).`;
    }
    if (parsedWithdraw <= 0) {
      return null;
    }
    if (calc.amount > remainingLimit + 0.001) {
      return `Kwota przekracza pozostały limit dzienny tego bankomatu (pozostało ${formatPLN(remainingLimit)}).`;
    }
    if (calc.totalBankDebit > bankBalance + 0.001) {
      return 'Brak wystarczających środków na koncie';
    }
    return null;
  }, [remainingLimit, parsedWithdraw, calc.amount, calc.totalBankDebit, bankBalance]);

  const canWithdraw =
    parsedWithdraw > 0 && remainingLimit > 0 && !withdrawValidationError;

  const parsedDeposit = parseAmountInput(depositInput);
  const depositValidationError = useMemo(() => {
    if (cashBalance <= 0) {
      return 'Brak gotówki w portfelu do wpłaty.';
    }
    if (parsedDeposit <= 0) return null;
    if (parsedDeposit > cashBalance + 0.001) {
      return `Brak wystarczającej gotówki w portfelu (masz ${formatPLN(cashBalance)}).`;
    }
    return null;
  }, [cashBalance, parsedDeposit]);

  const canDeposit = parsedDeposit > 0 && cashBalance > 0 && !depositValidationError;

  const recentAtmTx = useMemo(
    () => save.transactions.filter((tx) => tx.category === 'atm').slice(0, 6),
    [save.transactions]
  );

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWithdraw) return;
    const res = withdrawFromAtm(save, selectedAtm.id, parsedWithdraw);
    if (res.error) {
      setFeedback({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ ok: true, text: res.message || 'Wypłata zakończona sukcesem.' });
  };

  const handleDepositSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canDeposit) return;
    const res = depositToAtm(save, parsedDeposit, selectedAtm.id, depositSource || null);
    if (res.error) {
      setFeedback({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({
      ok: true,
      text: res.message || 'Wpłata zakończona sukcesem.',
      amlTriggered: Boolean(res.verificationTriggered),
    });
  };

  const handleSetMaxWithdraw = () => {
    setWithdrawInput(String(maxWithdrawNow));
    setFeedback(null);
  };

  const handleSetMaxDeposit = () => {
    const rounded = Math.round(cashBalance * 100) / 100;
    setDepositInput(String(rounded));
    setFeedback(null);
  };

  return (
    <div className="space-y-6">
      {/* Top Compact Dual-Balance Summary + Mode Switcher */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
              <Banknote className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              Bankomat i Wpłatomat
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>
                Limity dzienne odnawiają się o <strong className="font-mono text-slate-700 dark:text-slate-300">00:00</strong> czasu gry · Teraz:{' '}
                <strong className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  {formatGameTime(save.currentTimeMinutes)}
                </strong>{' '}
                ({formatShortDatePL(save.currentDate)})
              </span>
            </p>
          </div>

          {/* Mode Toggle: Wypłata / Wpłata (0%) */}
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode('withdraw');
                setFeedback(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'withdraw'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              Wypłata gotówki
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('deposit');
                setFeedback(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'deposit'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <ArrowUpFromLine className="w-3.5 h-3.5" />
              Wpłata (0%)
            </button>
          </div>
        </div>

        {/* Dual Balance KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          <div className="flex flex-col justify-between gap-1 sm:border-r sm:border-slate-100 dark:sm:border-slate-800 sm:pr-6">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5 text-slate-400" />
                Dostępne w Banku
              </span>
              <button
                type="button"
                onClick={onOpenBank}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                <Smartphone className="w-3 h-3" />
                Bank w Smartfonie
              </button>
            </div>
            <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {formatPLN(bankBalance)}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Środki na eKoncie (przelewy, BLIK, wypłaty w bankomacie)
            </p>
          </div>

          <div className="flex flex-col justify-between gap-1 pt-4 border-t border-slate-100 dark:border-slate-800 sm:pt-0 sm:border-t-0">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Gotówka w Portfelu
            </span>
            <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              {formatPLN(cashBalance)}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Fizyczna gotówka wyświetlana stale w prawym górnym rogu
            </p>
          </div>
        </div>
      </section>

      {/* Feedback Notice */}
      <AnimatedNoticeBanner
        show={Boolean(feedback)}
        bannerKey={feedback ? `${feedback.ok}-${feedback.text}` : 'none'}
      >
        {feedback && (
          <div
            className={`rounded-xl border px-4 py-3 text-sm flex items-start gap-2.5 ${
              feedback.ok
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200'
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
            )}
            <div className="flex-1 space-y-1.5">
              <span>{feedback.text}</span>
              {feedback.amlTriggered && (
                <div>
                  <button
                    type="button"
                    onClick={onOpenBank}
                    className="text-xs font-bold text-[#ae0018] dark:text-rose-400 underline cursor-pointer"
                  >
                    Otwórz zakładkę „Weryfikacja finansowa” w mBanku →
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </AnimatedNoticeBanner>

      {/* ==================== MODE 1: WYPŁATA GOTÓWKI ==================== */}
      {mode === 'withdraw' && (
        <>
          {/* 3 ATM Selector Cards */}
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Wybierz bankomat (3 różne prowizje i dzienne limity wypłat)
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {ATM_CATALOG.map((atm) => {
                const Icon = ATM_ICONS[atm.id];
                const isSelected = atm.id === selectedAtmId;
                const used = todayUsage[atm.id] || 0;
                const left = Math.max(0, Math.round((atm.dailyLimit - used) * 100) / 100);
                const pctUsed = Math.min(100, Math.round((used / atm.dailyLimit) * 100));

                const feeTone =
                  atm.feeRate === 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : atm.feeRate <= 0.03
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-rose-700 dark:text-rose-400';

                const barTone =
                  pctUsed >= 100
                    ? 'bg-rose-600'
                    : pctUsed >= 75
                      ? 'bg-amber-500'
                      : 'bg-emerald-600';

                return (
                  <button
                    key={atm.id}
                    type="button"
                    onClick={() => {
                      setSelectedAtmId(atm.id);
                      setFeedback(null);
                    }}
                    className={`text-left rounded-xl border p-5 transition-colors cursor-pointer flex flex-col justify-between gap-4 ${
                      isSelected
                        ? 'border-slate-900 dark:border-slate-100 bg-white dark:bg-slate-900 ring-1 ring-slate-900 dark:ring-slate-100'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-400 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                              {atm.name}
                            </h2>
                          </div>
                        </div>
                        {isSelected && (
                          <span className="text-[11px] font-semibold text-slate-900 dark:text-slate-100 shrink-0">
                            Wybrany
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {atm.description}
                      </p>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                        <div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">Prowizja</p>
                          <p className={`font-mono font-semibold tabular-nums mt-0.5 ${feeTone}`}>
                            {atm.feeLabel}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">Limit dzienny</p>
                          <p className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                            {formatWholePLN(atm.dailyLimit)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Daily Limit Progress Bar */}
                    <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between text-[11px] tabular-nums">
                        <span className="text-slate-500 dark:text-slate-400">
                          Wykorzystano:{' '}
                          <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                            {formatWholePLN(used)} / {formatWholePLN(atm.dailyLimit)}
                          </span>
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${barTone}`}
                          style={{ width: `${pctUsed}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        Pozostało dzisiaj: {formatPLN(left)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Withdrawal Calculator & Form */}
          <form
            onSubmit={handleWithdrawSubmit}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              {/* Left: Amount Input & Quick Presets */}
              <div className="lg:col-span-7 space-y-4">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Aktywny bankomat
                  </p>
                  <h2 className="mt-0.5 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {selectedAtm.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                    Pozostały limit na dziś: {formatPLN(remainingLimit)} · Maksymalnie możesz wypłacić teraz:{' '}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {formatPLN(maxWithdrawNow)}
                    </strong>
                  </p>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="atmWithdrawInput"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Kwota do wypłaty do portfela (PLN)
                  </label>
                  <div className="relative">
                    <input
                      id="atmWithdrawInput"
                      type="number"
                      min={0}
                      step={1}
                      value={withdrawInput}
                      onChange={(e) => {
                        setWithdrawInput(e.target.value);
                        setFeedback(null);
                      }}
                      placeholder="np. 500"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-4 pr-14 py-3 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100 focus:border-slate-900 dark:focus:border-slate-300 focus:outline-none"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-mono font-semibold text-slate-400">
                      PLN
                    </span>
                  </div>
                </div>

                {/* Quick Amount Buttons */}
                <div className="flex flex-wrap gap-2">
                  {QUICK_AMOUNTS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setWithdrawInput(String(preset));
                        setFeedback(null);
                      }}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 px-3 py-1.5 font-mono text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                    >
                      {formatWholePLN(preset)}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleSetMaxWithdraw}
                    disabled={maxWithdrawNow <= 0}
                    className="rounded-lg border border-slate-900 dark:border-slate-200 bg-slate-900 dark:bg-slate-100 px-3.5 py-1.5 font-mono text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity cursor-pointer"
                  >
                    MAX ({formatWholePLN(maxWithdrawNow)})
                  </button>
                </div>
              </div>

              {/* Right: Live 3-Line Breakdown + Submit */}
              <div className="lg:col-span-5 space-y-4 lg:border-l lg:border-slate-100 dark:lg:border-slate-800 lg:pl-8">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Podsumowanie wypłaty (na żywo)
                </p>

                <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-b border-slate-100 dark:border-slate-800 text-sm">
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                      Trafi do portfela (górny pasek):
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                      +{formatPLN(calc.amount)}
                    </span>
                  </div>

                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                      Prowizja bankomatu ({selectedAtm.feeLabel}):
                    </span>
                    <span
                      className={`font-mono font-medium tabular-nums whitespace-nowrap ${
                        calc.fee > 0
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {formatPLN(calc.fee)}
                    </span>
                  </div>

                  <div className="py-3 flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Łącznie pobierze z konta w banku:
                    </span>
                    <span className="font-mono text-base font-bold tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      -{formatPLN(calc.totalBankDebit)}
                    </span>
                  </div>
                </div>

                {withdrawValidationError && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400 flex items-start gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{withdrawValidationError}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!canWithdraw}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-3 text-sm font-semibold text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity cursor-pointer"
                >
                  <Banknote className="w-4 h-4" />
                  Wypłać gotówkę
                </button>
              </div>
            </div>
          </form>
        </>
      )}

      {/* ==================== MODE 2: WPŁATA NA KONTO (WPŁATOMAT 0%) ==================== */}
      {mode === 'deposit' && (
        <form
          onSubmit={handleDepositSubmit}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div>
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Wpłatomat bez prowizji (0%) · Brak limitu dziennego
                </p>
                <h2 className="mt-0.5 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Wpłać gotówkę z portfela na konto bankowe
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Wpłacone pieniądze trafiają natychmiast na Twoje konto w mBanku (widoczne jako „dostępne środki” i zapisane w historii operacji).
                </p>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="atmDepositInput"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Kwota wpłaty z portfela (PLN)
                </label>
                <div className="relative">
                  <input
                    id="atmDepositInput"
                    type="number"
                    min={0}
                    step={1}
                    value={depositInput}
                    onChange={(e) => {
                      setDepositInput(e.target.value);
                      setFeedback(null);
                    }}
                    placeholder="np. 200"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-4 pr-14 py-3 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100 focus:border-slate-900 dark:focus:border-slate-300 focus:outline-none"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-mono font-semibold text-slate-400">
                    PLN
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {CASH_DEPOSIT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setDepositInput(String(preset));
                      setFeedback(null);
                    }}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 px-3 py-1.5 font-mono text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    {formatWholePLN(preset)}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleSetMaxDeposit}
                  disabled={cashBalance <= 0}
                  className="rounded-lg border border-slate-900 dark:border-slate-200 bg-slate-900 dark:bg-slate-100 px-3.5 py-1.5 font-mono text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity cursor-pointer"
                >
                  MAX ({formatPLN(cashBalance)})
                </button>
              </div>

              <div className="space-y-1.5 pt-1">
                <label
                  htmlFor="atmDepositSource"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Deklarowane źródło środków (opcjonalnie — ułatwia weryfikację AML)
                </label>
                <select
                  id="atmDepositSource"
                  value={depositSource}
                  onChange={(e) => setDepositSource(e.target.value as BankFundsSourceId | '')}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="">Bez deklaracji przy wpłacie</option>
                  {BANK_FUNDS_SOURCES.map((src) => (
                    <option key={src.id} value={src.id}>
                      {src.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4 lg:border-l lg:border-slate-100 dark:lg:border-slate-800 lg:pl-8">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Podsumowanie wpłaty (na żywo)
              </p>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-b border-slate-100 dark:border-slate-800 text-sm">
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    Pobierze z portfela (górny pasek):
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    -{formatPLN(parsedDeposit)}
                  </span>
                </div>

                <div className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    Prowizja wpłatomatu (0%):
                  </span>
                  <span className="font-mono font-medium tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    0,00 zł
                  </span>
                </div>

                <div className="py-3 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Trafi na konto w banku:
                  </span>
                  <span className="font-mono text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    +{formatPLN(parsedDeposit)}
                  </span>
                </div>
              </div>

              {depositValidationError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400 flex items-start gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{depositValidationError}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={!canDeposit}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-4 py-3 text-sm font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ArrowUpFromLine className="w-4 h-4" />
                Wpłać na konto
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Recent ATM & Deposit Operations */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Ostatnie operacje w bankomacie
          </h3>
          <button
            type="button"
            onClick={onOpenBank}
            className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
          >
            Pełna historia w Banku
          </button>
        </div>

        {recentAtmTx.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Brak jeszcze wypłat lub wpłat w bankomacie. Każda operacja pojawia się także w „ostatnich operacjach” w Banku w Smartfonie.
          </p>
        ) : (
          <AnimatedTransactionList className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentAtmTx.map((tx, idx) => (
              <AnimatedTransactionRow
                key={tx.id}
                amount={tx.amount}
                index={idx}
                className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                    {tx.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {formatShortDatePL(tx.date)} · {tx.counterparty}
                  </p>
                </div>
                <span
                  className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${
                    tx.amount >= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {formatPLN(tx.amount, true)}
                </span>
              </AnimatedTransactionRow>
            ))}
          </AnimatedTransactionList>
        )}
      </section>
    </div>
  );
};
