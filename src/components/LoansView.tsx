import React, { useState } from 'react';
import { AlertTriangle, Lock, ShieldCheck } from 'lucide-react';
import {
  calculateMonthlyInstallment,
  formatPLN,
  formatShortDatePL,
  getExactAge,
  JOBS_CATALOG,
  LOAN_PRODUCTS,
} from '../game/catalog';
import {
  getEffectiveProductMinBik,
  getLoanCreditCapacity,
  getTotalBankDebt,
  repayBankLoanManual,
  takeBankLoan,
} from '../game/engine';
import { ActiveTab, BankLoanProductId, SaveGame } from '../game/types';

interface LoansViewProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onNavigate: (tab: ActiveTab) => void;
}

export const LoansView: React.FC<LoansViewProps> = ({ save, onUpdateSave, onNavigate }) => {
  const [selectedProductId, setSelectedProductId] = useState<BankLoanProductId>('overdraft');
  const [amount, setAmount] = useState<number>(1500);
  const [months, setMonths] = useState<number>(6);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const age = getExactAge(save.birthDate, save.currentDate);
  const isAdult = age.years >= 18;

  if (!isAdult) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 md:p-12 max-w-2xl mx-auto text-center space-y-5">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Ograniczenie wiekowe · Wymagane 18 lat</p>
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Pożyczki bankowe i kredyty są dostępne od 18. roku życia
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Masz obecnie <strong className="text-slate-900 dark:text-slate-100">{age.years} lat i {age.months} mies.</strong> (do 18. urodzin zostało{' '}
            <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">{age.daysUntil18} dni</span>). Zgodnie z prawem nieletni nie mogą zaciągać kredytów bankowych ani chwilówek. Jeśli potrzebujesz niewielkiej kwoty, poproś rodziców o pożyczkę rodzinną.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('parents')}
            className="rounded-lg bg-slate-900 dark:bg-slate-100 px-5 py-2.5 text-sm font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white cursor-pointer whitespace-nowrap"
          >
            Przejdź do pożyczek rodzinnych (Rodzice AI)
          </button>
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            Wróć do Przeglądu czasu
          </button>
        </div>
      </div>
    );
  }

  const capacity = getLoanCreditCapacity(save);
  const product = LOAN_PRODUCTS.find((p) => p.id === selectedProductId) ?? LOAN_PRODUCTS[0];
  const effectiveMaxForProduct = Math.min(product.maxAmount, Math.max(product.minAmount, capacity.remainingCapacity));
  const clampedAmount = Math.max(product.minAmount, Math.min(effectiveMaxForProduct, amount));
  const activeTerm = product.termOptions.includes(months) ? months : product.termOptions[0];
  const monthlyInstallment = calculateMonthlyInstallment(clampedAmount, product.apr, activeTerm);
  const totalRepayment = Number((monthlyInstallment * activeTerm).toFixed(2));
  const totalInterest = Math.max(0, Number((totalRepayment - clampedAmount).toFixed(2)));
  const selectedEffectiveMinBik = getEffectiveProductMinBik(product, capacity);

  const activeLoans = save.bankLoans.filter((l) => l.status !== 'paid');
  const totalBankDebt = getTotalBankDebt(save);
  const totalMonthlyBurden = activeLoans.reduce((sum, l) => sum + l.monthlyInstallment, 0);
  const hasCollection = activeLoans.some((l) => l.status === 'collection');
  const activeJob = JOBS_CATALOG.find((j) => j.id === save.currentJobId);

  const bikLabel =
    save.creditScore >= 720
      ? 'Bardzo dobra zdolność'
      : save.creditScore >= 580
        ? 'Dobra wiarygodność'
        : save.creditScore >= 460
          ? 'Podwyższone ryzyko'
          : 'Krytyczna historia BIK';

  const handleSelectProduct = (id: BankLoanProductId) => {
    const nextProd = LOAN_PRODUCTS.find((p) => p.id === id) ?? LOAN_PRODUCTS[0];
    setSelectedProductId(id);
    const nextMax = Math.min(nextProd.maxAmount, Math.max(nextProd.minAmount, capacity.remainingCapacity));
    setAmount(Math.max(nextProd.minAmount, Math.min(nextMax, Math.round((nextProd.minAmount + nextMax) / 2 / 100) * 100)));
    setMonths(nextProd.termOptions[0]);
    setNotice(null);
  };

  const handleApply = () => {
    const res = takeBankLoan(save, product.id, clampedAmount, activeTerm);
    if (res.error) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ type: 'ok', text: res.message || 'Kredyt został uruchomiony.' });
  };

  const handleManualRepay = (loanId: string, full: boolean) => {
    const res = repayBankLoanManual(save, loanId, full);
    if (res.error) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ type: 'ok', text: res.message || 'Zaksięgowano spłatę.' });
  };

  return (
    <div className="space-y-8">
      {/* Creditworthiness Header */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">Ocena kredytowa (BIK)</p>
            <ShieldCheck className="w-4 h-4 text-slate-400 dark:text-slate-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {save.creditScore} <span className="text-sm font-normal text-slate-400 dark:text-slate-500">/ 850 pkt</span>
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{bikLabel}</p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Zdolność kredytowa ({age.years} lat)</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatPLN(capacity.remainingCapacity)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Limit łączny: {formatPLN(capacity.maxTotalCreditCapacity)} · Umowy: {activeLoans.length}/{capacity.maxActiveLoans}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Zadłużenie i raty miesięczne</p>
          <p className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${totalBankDebt > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-slate-100'}`}>
            {formatPLN(totalBankDebt)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Raty: {formatPLN(totalMonthlyBurden)}/m. · {activeJob?.category === 'etat' ? `Etat: ${activeJob.title}` : 'Brak etatu'}
          </p>
        </div>
      </div>

      {/* Young-age / Full-time Credit Capacity Policy Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
        <div className="space-y-0.5">
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            {capacity.summaryLabel}
            {capacity.youngAgeBikSurcharge > 0 ? ` · Zaostrzony BIK (+${capacity.youngAgeBikSurcharge} pkt)` : ''}
          </p>
          <p className="text-slate-600 dark:text-slate-400">{capacity.growthHint}</p>
        </div>
        {!capacity.hasFullTimeJob && (
          <button
            type="button"
            onClick={() => onNavigate('work')}
            className="rounded-lg bg-slate-900 dark:bg-slate-100 px-3 py-2 text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Szukaj pracy na etat
          </button>
        )}
      </div>

      {hasCollection && (
        <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/50 p-4 flex items-start gap-3 text-sm text-red-900 dark:text-red-200">
          <AlertTriangle className="w-5 h-5 shrink-0 text-red-700 dark:text-red-400 mt-0.5" />
          <div>
            <p className="font-semibold">Aktywna egzekucja windykacyjna!</p>
            <p className="text-xs mt-0.5">
              Masz przeterminowany kredyt (&gt;= 3 nieopłacone raty). Komornik automatycznie zajmuje 25% każdej wypłaty z pracy, a nowe oferty kredytowe są zablokowane do czasu uregulowania zaległości.
            </p>
          </div>
        </div>
      )}

      {notice && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            notice.type === 'ok'
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
              : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Left: Offer Selection & Calculator */}
        <div className="xl:col-span-7 space-y-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">Oferty finansowania (18+)</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Wybierz produkt, dostosuj kwotę oraz okres spłaty i sprawdź pełny koszt kredytu (RRSO).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {LOAN_PRODUCTS.map((p) => {
                const selected = p.id === product.id;
                const highRisk = p.apr >= 35;
                const effBik = getEffectiveProductMinBik(p, capacity);
                const exceedsCapacity = p.minAmount > capacity.remainingCapacity;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectProduct(p.id)}
                    className={`text-left rounded-lg border p-4 transition-colors cursor-pointer space-y-1.5 ${
                      selected
                        ? 'border-slate-900 dark:border-emerald-500 bg-slate-50 dark:bg-slate-800/80'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    } ${exceedsCapacity ? 'opacity-65' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500 dark:text-slate-400">{p.lender}</span>
                      <span className={`font-mono font-semibold ${highRisk ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-slate-100'}`}>
                        RRSO {p.apr.toFixed(1)}%
                      </span>
                    </div>
                    <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">{p.name}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {formatPLN(p.minAmount)} – {formatPLN(Math.min(p.maxAmount, Math.max(p.minAmount, capacity.remainingCapacity)))} · min. BIK {effBik}
                      {exceedsCapacity ? ' · Poza zdolnością' : ''}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Loan Calculator */}
            <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-5">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {product.description} (Wymagany BIK dla Twojego wieku: <strong className="font-mono">{selectedEffectiveMinBik} pkt</strong>, wolna zdolność: <strong className="font-mono">{formatPLN(capacity.remainingCapacity)}</strong>.)
              </p>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <label className="font-medium text-slate-700 dark:text-slate-300" htmlFor="loanAmountSlider">Kwota pożyczki</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={product.minAmount}
                      max={effectiveMaxForProduct}
                      step={effectiveMaxForProduct >= 200000 ? 1000 : 100}
                      value={clampedAmount}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val)) setAmount(val);
                      }}
                      className="w-32 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-right font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100"
                    />
                    <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">zł</span>
                  </div>
                </div>
                <input
                  id="loanAmountSlider"
                  type="range"
                  min={product.minAmount}
                  max={effectiveMaxForProduct}
                  step={effectiveMaxForProduct >= 500000 ? 5000 : effectiveMaxForProduct >= 100000 ? 1000 : 100}
                  value={clampedAmount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full accent-slate-900 dark:accent-emerald-500"
                />
                <div className="flex justify-between text-[11px] font-mono text-slate-400 dark:text-slate-500">
                  <span>{formatPLN(product.minAmount)}</span>
                  <span>Maks. dostępna: {formatPLN(effectiveMaxForProduct)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">Okres spłaty (liczba rat miesięcznych)</p>
                <div className="flex flex-wrap gap-2">
                  {product.termOptions.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMonths(m)}
                      className={`rounded-lg border px-3.5 py-2 text-xs font-mono font-medium cursor-pointer transition-colors ${
                        activeTerm === m
                          ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      {m} mies.
                    </button>
                  ))}
                </div>
              </div>

              {/* Financial Breakdown */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Miesięczna rata (pobierana automatycznie)</span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatPLN(monthlyInstallment)} / mies.
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Całkowity koszt odsetek (RRSO {product.apr.toFixed(1)}%)</span>
                  <span className="font-mono tabular-nums text-red-700 dark:text-red-400">{formatPLN(totalInterest)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 dark:border-slate-800 pt-2 font-semibold">
                  <span className="text-slate-800 dark:text-slate-200">Łączna kwota do spłaty</span>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{formatPLN(totalRepayment)}</span>
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">{product.riskNote}</p>

              <button
                type="button"
                onClick={handleApply}
                className="w-full rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-3 text-sm font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors cursor-pointer"
              >
                Złóż wniosek i odbierz {formatPLN(clampedAmount)} na konto
              </button>
            </div>
          </section>
        </div>

        {/* Right: Active Bank Loans & Repayment */}
        <div className="xl:col-span-5 space-y-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Twoje zobowiązania bankowe ({activeLoans.length})
            </h2>

            {activeLoans.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                Brak aktywnych kredytów bankowych. Czysta karta kredytowa pomaga utrzymać wysoki scoring BIK.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {activeLoans.map((loan) => {
                  const totalClose = loan.remainingBalance + loan.penaltyAccrued;
                  return (
                    <div key={loan.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-medium text-sm text-slate-900 dark:text-slate-100">{loan.name}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {loan.lender} · RRSO {loan.apr.toFixed(1)}% · Status:{' '}
                            <span
                              className={
                                loan.status === 'collection'
                                  ? 'text-red-700 dark:text-red-400 font-semibold'
                                  : loan.status === 'overdue'
                                    ? 'text-amber-700 dark:text-amber-400 font-semibold'
                                    : 'text-emerald-700 dark:text-emerald-400 font-medium'
                              }
                            >
                              {loan.status === 'collection'
                                ? 'Windykacja'
                                : loan.status === 'overdue'
                                  ? 'Opóźnienie'
                                  : 'Terminowy'}
                            </span>
                          </p>
                        </div>
                        <span className="font-mono text-sm font-semibold tabular-nums text-red-600 dark:text-red-400 shrink-0">
                          {formatPLN(totalClose)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                        <span>Rata: <strong className="font-mono text-slate-900 dark:text-slate-100">{formatPLN(loan.monthlyInstallment)}</strong></span>
                        <span>Pozostało: <strong className="font-mono text-slate-900 dark:text-slate-100">{loan.remainingMonths} rat</strong></span>
                        <span>Następna rata: <strong className="font-mono text-slate-900 dark:text-slate-100">{formatShortDatePL(loan.nextDueDate)}</strong></span>
                        {loan.penaltyAccrued > 0 && (
                          <span className="text-red-700 dark:text-red-400 font-medium">
                            Kary/monity: <strong className="font-mono">{formatPLN(loan.penaltyAccrued)}</strong>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleManualRepay(loan.id, false)}
                          className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                        >
                          Spłać ratę
                        </button>
                        <button
                          type="button"
                          onClick={() => handleManualRepay(loan.id, true)}
                          className="flex-1 rounded-lg bg-slate-900 dark:bg-slate-100 px-3 py-2 text-xs font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white cursor-pointer whitespace-nowrap"
                        >
                          Spłać całość ({formatPLN(totalClose)})
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
