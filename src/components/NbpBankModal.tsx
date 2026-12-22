import React, { useEffect, useState } from 'react';
import { withdrawAtNbp } from '../game/engine';
import {
  BANK_AML_STATUS_LABELS,
  BANK_FUNDS_SOURCES,
  BankFundsSourceId,
  CASH_DEPOSIT_PRESETS,
  executeRealisticCashDeposit,
  getBankAmlState,
  getCurrentBankAmlDisplayStatus,
} from '../game/bankAmlSystem';
import type { NbpPendingDeposit, SaveGame } from '../game/types';
import { AnimatedFinancialModal, AnimatedNoticeBanner } from './ui/AnimatedFinancialModal';

interface Props {
  isOpen?: boolean;
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onClose: () => void;
}

function formatMinutesPL(mins: number): string {
  const m = Math.max(1, Math.ceil(mins));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem > 0 ? `${h} godz. ${rem} min` : `${h} godz.`;
}

export const NbpBankModal: React.FC<Props> = ({
  isOpen = true,
  save,
  onUpdateSave,
  onToast,
  onClose,
}) => {
  const [mode, setMode] = useState<'deposit' | 'withdraw'>('deposit');
  const [rawAmount, setRawAmount] = useState<string>(
    save.cashBalance > 0 ? String(Math.floor(save.cashBalance)) : ''
  );
  const [declaredSourceId, setDeclaredSourceId] = useState<BankFundsSourceId | ''>('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'warning' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setFeedback(null);
      const avail =
        mode === 'deposit'
          ? Math.max(0, Math.floor(save.cashBalance))
          : Math.max(0, Math.floor(save.bankBalance));
      setRawAmount(avail > 0 ? String(avail) : '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const maxAvailable =
    mode === 'deposit'
      ? Math.max(0, Math.floor(save.cashBalance))
      : Math.max(0, Math.floor(save.bankBalance));

  const parsedAmount = Math.max(0, Math.floor(Number(rawAmount.replace(/\s+/g, '')) || 0));
  const amlState = getBankAmlState(save);
  const amlStatus = getCurrentBankAmlDisplayStatus(save);

  const nbpQueue: NbpPendingDeposit[] = Array.isArray(save.nbpPendingDeposits)
    ? save.nbpPendingDeposits
    : [];
  const pendingDeposits = nbpQueue.filter((d) => d.status === 'pending');
  const resolvedDeposits = nbpQueue.filter((d) => d.status !== 'pending').slice(0, 4);

  const handleModeSwitch = (nextMode: 'deposit' | 'withdraw') => {
    setMode(nextMode);
    setFeedback(null);
    const avail =
      nextMode === 'deposit'
        ? Math.max(0, Math.floor(save.cashBalance))
        : Math.max(0, Math.floor(save.bankBalance));
    setRawAmount(avail > 0 ? String(avail) : '');
  };

  const handlePercent = (pct: number) => {
    setFeedback(null);
    const val = Math.floor(maxAvailable * pct);
    setRawAmount(val > 0 ? String(val) : '0');
  };

  const handleSubmit = (customAmount?: number) => {
    const amountToUse = customAmount ?? parsedAmount;
    if (amountToUse <= 0) {
      setFeedback({ type: 'error', text: 'Wpisz kwotę większą niż 0 zł.' });
      return;
    }

    if (mode === 'deposit') {
      const res = executeRealisticCashDeposit(save, {
        amount: amountToUse,
        channel: 'nbp',
        declaredSourceId: declaredSourceId || null,
      });

      if (!res.ok) {
        setFeedback({ type: 'error', text: res.error || res.message });
        return;
      }

      onUpdateSave(res.nextState);
      setFeedback({
        type: res.verificationTriggered ? 'warning' : 'success',
        text: res.message,
      });
      onToast('ok', res.message);

      const remaining = Math.max(0, Math.floor(res.nextState.cashBalance));
      setRawAmount(remaining > 0 ? String(remaining) : '');
      return;
    }

    const res = withdrawAtNbp(save, amountToUse);
    if (res.error) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }

    onUpdateSave(res.nextState);
    const msg =
      res.message || `🏛️ NBP: Wypłacono ${amountToUse.toLocaleString('pl-PL')} zł gotówki (0%).`;
    setFeedback({ type: 'success', text: msg });
    onToast('ok', msg);
    const remaining = Math.max(0, Math.floor(res.nextState.bankBalance));
    setRawAmount(remaining > 0 ? String(remaining) : '');
  };

  return (
    <AnimatedFinancialModal
      isOpen={isOpen}
      onClose={onClose}
      zIndexClass="z-50"
      backdropClassName="bg-black/75 backdrop-blur-sm p-2.5 sm:p-4"
      panelClassName="w-full max-w-md max-h-[88dvh] flex flex-col rounded-2xl border-2 border-amber-500/70 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 shadow-[0_24px_64px_rgba(0,0,0,0.92)] overflow-hidden"
      ariaLabel="Narodowy Bank Polski (NBP)"
    >
        {/* Pinned Header */}
        <div className="shrink-0 px-3.5 py-3 border-b border-amber-500/30 bg-gradient-to-r from-blue-950 via-slate-900 to-amber-950/50 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 shrink-0 rounded-xl bg-amber-500/20 border border-amber-400/60 flex items-center justify-center text-lg">
              🏛️
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-white tracking-tight truncate">
                Narodowy Bank Polski (NBP)
              </h3>
              <p className="text-[11px] font-semibold text-amber-300 truncate">
                Kasa Centralna · Bez limitów kwotowych · 0% prowizji
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij Narodowy Bank Polski"
            className="shrink-0 px-2.5 py-1 rounded-lg bg-red-500/25 hover:bg-red-500/40 border border-red-500/50 text-red-100 text-xs font-black transition-all cursor-pointer"
          >
            ✕ Wyjdź
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          {/* Balances */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-blue-950/50 border border-blue-500/35 px-3 py-2">
              <div className="text-[10px] font-bold uppercase text-blue-300/80">
                💳 Konto Bankowe
              </div>
              <div className="text-sm sm:text-base font-black font-mono text-blue-200 tabular-nums">
                {Math.round(save.bankBalance).toLocaleString('pl-PL')} zł
              </div>
            </div>
            <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/35 px-3 py-2">
              <div className="text-[10px] font-bold uppercase text-emerald-300/80">
                💵 Gotówka w portfelu
              </div>
              <div className="text-sm sm:text-base font-black font-mono text-emerald-300 tabular-nums">
                {Math.round(save.cashBalance).toLocaleString('pl-PL')} zł
              </div>
            </div>
          </div>

          {/* Info Banner */}
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 px-3 py-2 text-[11px] text-amber-100 leading-snug">
            <span className="font-black text-amber-300">Wpłaty bez limitu majątku (0% prowizji).</span>{' '}
            Bank analizuje wpłatę wieloczynnikowo (historia wpływów, praca, sprzedaż majątku, deklaracja) — wiek gracza nigdy nie blokuje legalnych pieniędzy. Ewentualne prośby o dokumenty trafiają do <strong>mBank → Weryfikacja finansowa</strong>.
          </div>

          {/* Live AML Status Card */}
          <div className="rounded-xl border border-slate-700 bg-slate-900/85 px-3 py-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-slate-300">Status weryfikacji finansowej</span>
              <span className="font-bold text-amber-300">{BANK_AML_STATUS_LABELS[amlStatus]}</span>
            </div>
            {amlState.heldFundsPln > 0 && (
              <p className="text-[10px] font-mono text-amber-200">
                Środki czasowo wstrzymane do decyzji AML: {Math.round(amlState.heldFundsPln).toLocaleString('pl-PL')} zł
              </p>
            )}
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => handleModeSwitch('deposit')}
              className={`py-2 px-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
                mode === 'deposit'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              📥 Wpłać bez limitu
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('withdraw')}
              className={`py-2 px-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
                mode === 'withdraw'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              📤 Wypłać w kasie
            </button>
          </div>

          {/* Amount Input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="nbp-amount-input" className="font-bold text-slate-300">
                {mode === 'deposit' ? 'Kwota wpłaty na konto (PLN):' : 'Kwota wypłaty gotówki (PLN):'}
              </label>
              <span className="font-mono text-slate-400">
                Dostępne: <strong className="text-white">{maxAvailable.toLocaleString('pl-PL')} zł</strong>
              </span>
            </div>

            <div className="relative">
              <input
                id="nbp-amount-input"
                type="number"
                inputMode="numeric"
                min={0}
                max={maxAvailable}
                step={1}
                value={rawAmount}
                onChange={(e) => {
                  setFeedback(null);
                  setRawAmount(e.target.value);
                }}
                placeholder="Wpisz dowolną kwotę..."
                className="w-full rounded-xl bg-slate-900 border-2 border-slate-700 focus:border-amber-400 focus:outline-none px-3.5 py-2.5 pr-12 text-base font-mono font-black text-white tabular-nums"
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">
                PLN
              </span>
            </div>

            {/* 8 Exact Quick Cash Deposit Presets */}
            {mode === 'deposit' && (
              <div className="grid grid-cols-4 gap-1.5">
                {CASH_DEPOSIT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setFeedback(null);
                      setRawAmount(String(preset));
                    }}
                    className={`py-1.5 px-1 rounded-lg border text-[10px] font-mono font-bold tabular-nums transition-all cursor-pointer ${
                      parsedAmount === preset
                        ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200'
                        : 'bg-slate-800/90 hover:bg-slate-700 border-slate-700 text-slate-200'
                    }`}
                  >
                    {preset >= 1000000
                      ? `${preset / 1000000} mln`
                      : preset >= 1000
                        ? `${preset / 1000} tys.`
                        : preset}{' '}
                    zł
                  </button>
                ))}
              </div>
            )}

            {/* Quick percentage buttons */}
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { label: '25%', pct: 0.25 },
                { label: '50%', pct: 0.5 },
                { label: '75%', pct: 0.75 },
                { label: '100% MAX', pct: 1 },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  disabled={maxAvailable <= 0}
                  onClick={() => handlePercent(btn.pct)}
                  className="py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-[11px] font-black text-amber-200 transition-all cursor-pointer"
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Source-of-Funds Selector (All 10 Polish Banking Sources) */}
          {mode === 'deposit' && (
            <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <label htmlFor="nbp-source-select" className="block text-[11px] font-bold text-slate-200">
                Deklarowane źródło środków (opcjonalnie):
              </label>
              <select
                id="nbp-source-select"
                value={declaredSourceId}
                onChange={(e) => {
                  setFeedback(null);
                  setDeclaredSourceId(e.target.value as BankFundsSourceId | '');
                }}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs font-medium text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="">Bez deklaracji przy kasie</option>
                {BANK_FUNDS_SOURCES.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-slate-400 leading-snug">
                Zgodność z historią zarobków, sprzedaży lub archiwum dokumentów w mBanku przyspiesza księgowanie nawet bardzo dużych kwot.
              </p>
            </div>
          )}

          <AnimatedNoticeBanner
            show={Boolean(feedback)}
            bannerKey={feedback ? `${feedback.type}-${feedback.text}` : 'none'}
          >
            {feedback && (
              <div
                className={`rounded-xl px-3 py-2 text-xs font-bold border leading-snug ${
                  feedback.type === 'success'
                    ? 'bg-emerald-950/75 border-emerald-500/50 text-emerald-200'
                    : feedback.type === 'warning'
                      ? 'bg-amber-950/75 border-amber-500/50 text-amber-200'
                      : 'bg-red-950/75 border-red-500/50 text-red-200'
                }`}
              >
                {feedback.text}
              </div>
            )}
          </AnimatedNoticeBanner>

          {/* Primary Actions */}
          <div className="space-y-2 pt-0.5">
            <button
              type="button"
              disabled={parsedAmount <= 0 || parsedAmount > maxAvailable}
              onClick={() => handleSubmit()}
              className={`w-full py-2.5 rounded-xl font-black text-xs uppercase tracking-wide shadow transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                mode === 'deposit'
                  ? 'bg-gradient-to-r from-emerald-500 to-amber-400 hover:from-emerald-400 hover:to-amber-300 text-slate-950'
                  : 'bg-gradient-to-r from-blue-500 to-sky-400 hover:from-blue-400 hover:to-sky-300 text-slate-950'
              }`}
            >
              {mode === 'deposit'
                ? `🏛️ Wpłać ${parsedAmount.toLocaleString('pl-PL')} zł w kasie NBP (0%)`
                : `🏛️ Wypłać ${parsedAmount.toLocaleString('pl-PL')} zł gotówki (0%)`}
            </button>

            {mode === 'deposit' && maxAvailable > 0 && (
              <button
                type="button"
                onClick={() => handleSubmit(maxAvailable)}
                className="w-full py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-200 font-black text-xs transition-all cursor-pointer"
              >
                💰 Wpłać całą gotówkę ({maxAvailable.toLocaleString('pl-PL')} zł)
              </button>
            )}
          </div>

          {/* Pending Verifications & Recent Bank Decisions */}
          {(pendingDeposits.length > 0 || resolvedDeposits.length > 0) && (
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-300">
                📋 Weryfikacje i decyzje NBP ({pendingDeposits.length} w toku)
              </h4>

              {pendingDeposits.map((dep) => {
                const progressPct = Math.min(
                  100,
                  Math.max(
                    4,
                    Math.round(((dep.totalMinutes - dep.remainingMinutes) / Math.max(1, dep.totalMinutes)) * 100)
                  )
                );
                return (
                  <div
                    key={dep.id}
                    className={`rounded-xl border p-2.5 space-y-1.5 ${
                      dep.hasDiscrepancies
                        ? 'bg-amber-950/35 border-amber-500/45'
                        : 'bg-sky-950/35 border-sky-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black font-mono text-white">
                        ⏳ {dep.amount.toLocaleString('pl-PL')} zł
                      </span>
                      <span className="text-[10px] font-bold text-amber-300">
                        Decyzja za: {formatMinutesPL(dep.remainingMinutes)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          dep.hasDiscrepancies ? 'bg-amber-400' : 'bg-sky-400'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-slate-300 leading-snug">
                      Podpis: <strong className="text-white">{dep.signatureName}</strong> •{' '}
                      {dep.hasDiscrepancies
                        ? '⚠️ Wykryto potencjalne nieścisłości — pogłębiona analiza działu zgodności NBP.'
                        : '✅ Wstępna zgodność dokumentów — oczekiwanie na zaksięgowanie (30–60 min).'}
                    </div>
                  </div>
                );
              })}

              {resolvedDeposits.map((dep) => (
                <div
                  key={dep.id}
                  className={`rounded-xl border p-2.5 text-[11px] space-y-1 ${
                    dep.status === 'approved' || dep.status === 'approved_by_bank_error'
                      ? 'bg-emerald-950/30 border-emerald-500/35 text-emerald-100'
                      : dep.status === 'tax_office'
                        ? 'bg-amber-950/30 border-amber-500/40 text-amber-100'
                        : 'bg-red-950/35 border-red-500/45 text-red-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black">{dep.decisionTitle || 'Decyzja NBP'}</span>
                    <span className="font-mono font-bold text-white">
                      {dep.amount.toLocaleString('pl-PL')} zł
                    </span>
                  </div>
                  <p className="text-[10px] opacity-90 leading-snug">{dep.decisionSummary}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pinned Footer */}
        <div className="shrink-0 px-3.5 py-2.5 border-t border-slate-800 bg-slate-950 flex items-center justify-between gap-2">
          <span className="text-[10px] font-mono text-slate-400">
            NBP · DEPARTAMENT COMPLIANCE &amp; KASA
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-red-600/80 border border-slate-700 hover:border-red-400 text-slate-100 text-xs font-black transition-all cursor-pointer"
          >
            ⏏ Wyjdź z NBP
          </button>
        </div>
    </AnimatedFinancialModal>
  );
};
