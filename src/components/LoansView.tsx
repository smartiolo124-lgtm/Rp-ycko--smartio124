import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  FileText,
  Landmark,
  Lock,
  Percent,
  Scale,
  ShieldCheck,
  TrendingUp,
  Truck,
  Wallet,
  XCircle,
} from 'lucide-react';
import { AnimatedNoticeBanner } from './ui/AnimatedFinancialModal';
import {
  BANK_FINANCING_OFFERS,
  BANK_INSTITUTIONS,
  FINANCING_CATEGORY_LABELS,
  getBankOfferById,
  MACHINERY_LEASING_CATALOG,
} from '../game/bankingCatalog';
import {
  applyForMachineryLeasing,
  applyForOverdraftFacility,
  buyoutLeasingContract,
  computeBusinessCreditProfile,
  computePersonalFinancialProfile,
  declarePersonalInsolvency,
  drawFromOverdraft,
  executeCreditApplication,
  getBankingState,
  getBikScore0to100,
  getBikTierLabel,
  getCollateralOptions,
  getGuarantorOptions,
  getNegotiationCacheKey,
  makeEarlyLoanRepayment,
  negotiateOfferApr,
  repayOverdraft,
  simulateCreditApplication,
} from '../game/bankingSystem';
import { formatPLN, formatShortDatePL, getExactAge } from '../game/catalog';
import { getTotalBankDebt } from '../game/engine';
import {
  ActiveTab,
  BankInstitutionId,
  BankLoanProductId,
  GuarantorOptionId,
  InstallmentType,
  SaveGame,
} from '../game/types';

interface LoansViewProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onNavigate: (tab: ActiveTab) => void;
}

type BankingViewTab = 'offers' | 'active' | 'business' | 'bik' | 'collections';
type OfferCategoryFilter =
  | 'all'
  | 'cash'
  | 'car'
  | 'mortgage'
  | 'investment'
  | 'consolidation'
  | 'short_term'
  | 'non_bank'
  | 'business';

export const LoansView: React.FC<LoansViewProps> = ({ save, onUpdateSave, onNavigate }) => {
  const age = getExactAge(save.birthDate, save.currentDate);
  const isAdult = age.years >= 18;

  const [viewTab, setViewTab] = useState<BankingViewTab>('offers');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Offers & Simulator state
  const [categoryFilter, setCategoryFilter] = useState<OfferCategoryFilter>('all');
  const [bankFilter, setBankFilter] = useState<BankInstitutionId | 'all'>('all');
  const [selectedOfferId, setSelectedOfferId] = useState<BankLoanProductId>('cash_standard');
  const [requestedAmount, setRequestedAmount] = useState<number>(15000);
  const [termMonths, setTermMonths] = useState<number>(24);
  const [installmentType, setInstallmentType] = useState<InstallmentType>('equal');
  const [downPaymentPln, setDownPaymentPln] = useState<number>(0);
  const [collateralKey, setCollateralKey] = useState<string>('none');
  const [guarantorId, setGuarantorId] = useState<GuarantorOptionId>('none');
  const [consolidationIds, setConsolidationIds] = useState<string[]>([]);

  // Early repayment inline editor state
  const [repayExpandId, setRepayExpandId] = useState<string | null>(null);
  const [partialRepayInput, setPartialRepayInput] = useState<string>('1000');
  const [partialRepayMode, setPartialRepayMode] = useState<'lower_installment' | 'shorter_term'>(
    'lower_installment'
  );

  // Overdraft state
  const [personalOdBank, setPersonalOdBank] = useState<BankInstitutionId>('mbank');
  const [personalOdLimitInput, setPersonalOdLimitInput] = useState<string>('5000');
  const [personalOdAmtInput, setPersonalOdAmtInput] = useState<string>('1000');
  const [bizOdBank, setBizOdBank] = useState<BankInstitutionId>('agro_biznes');
  const [bizOdLimitInput, setBizOdLimitInput] = useState<string>('15000');
  const [bizOdAmtInput, setBizOdAmtInput] = useState<string>('3000');

  // Machinery leasing state
  const [selectedMachineId, setSelectedMachineId] = useState<string>(MACHINERY_LEASING_CATALOG[0].id);
  const [machineBankId, setMachineBankId] = useState<BankInstitutionId>('euroleasing');
  const [machineTerm, setMachineTerm] = useState<number>(24);
  const [machineDownPct, setMachineDownPct] = useState<number>(10);

  // BIK history subfilter
  const [bikSubTab, setBikSubTab] = useState<'bik' | 'apps' | 'repayments'>('bik');

  const banking = useMemo(() => getBankingState(save), [save]);
  const bik100 = useMemo(() => getBikScore0to100(save), [save]);
  const bikTier = useMemo(() => getBikTierLabel(bik100), [bik100]);
  const personal = useMemo(() => computePersonalFinancialProfile(save), [save]);
  const biz = useMemo(() => computeBusinessCreditProfile(save), [save]);
  const collateralOptions = useMemo(() => getCollateralOptions(save), [save]);
  const guarantorOptions = useMemo(() => getGuarantorOptions(save), [save]);

  const activeLoans = useMemo(
    () => (save.bankLoans || []).filter((l) => l.status !== 'paid'),
    [save.bankLoans]
  );
  const activeLeases = useMemo(
    () =>
      (banking.leasingContracts || []).filter(
        (c) => c.status === 'active' || c.status === 'overdue' || c.status === 'collection'
      ),
    [banking.leasingContracts]
  );
  const carDealerLeases = useMemo(
    () =>
      (save.ownedCars || []).filter(
        (c) => c.financingType === 'leasing' && (c.leasingMonthsLeft ?? 0) > 0 && !c.repossessedByLessor
      ),
    [save.ownedCars]
  );

  const selectedOffer = useMemo(() => getBankOfferById(selectedOfferId), [selectedOfferId]);

  const filteredOffers = useMemo(() => {
    return BANK_FINANCING_OFFERS.filter((o) => {
      if (bankFilter !== 'all' && o.bankId !== bankFilter) return false;
      if (categoryFilter === 'all') return true;
      if (categoryFilter === 'business') {
        return o.category === 'business_working' || o.category === 'business_investment';
      }
      return o.category === categoryFilter;
    });
  }, [categoryFilter, bankFilter]);

  const activeTerm = selectedOffer.termOptions.includes(termMonths)
    ? termMonths
    : selectedOffer.termOptions[0];

  const simulation = useMemo(
    () =>
      simulateCreditApplication(save, {
        offerId: selectedOffer.id,
        amount: requestedAmount,
        termMonths: activeTerm,
        installmentType,
        downPaymentPln,
        collateralKey,
        guarantorId,
        consolidationLoanIds: consolidationIds,
      }),
    [
      save,
      selectedOffer.id,
      requestedAmount,
      activeTerm,
      installmentType,
      downPaymentPln,
      collateralKey,
      guarantorId,
      consolidationIds,
    ]
  );

  const totalDebtAll = useMemo(() => {
    const loansDebt = getTotalBankDebt(save);
    const odDebt =
      banking.personalOverdraft.usedPln +
      banking.personalOverdraft.accruedInterestPln +
      banking.businessOverdraft.usedPln +
      banking.businessOverdraft.accruedInterestPln;
    const leaseDebt = activeLeases.reduce((s, l) => s + l.remainingDebtPln + l.penaltyAccrued, 0);
    return Math.round((loansDebt + odDebt + leaseDebt) * 100) / 100;
  }, [save, banking, activeLeases]);

  const totalMonthlyInstallmentsAll = useMemo(() => {
    const loansInst = activeLoans.reduce((s, l) => s + l.monthlyInstallment, 0);
    const leasesInst =
      activeLeases.reduce((s, l) => s + l.monthlyPaymentPln, 0) +
      carDealerLeases.reduce((s, c) => s + (c.leasingMonthly || 0), 0);
    return Math.round((loansInst + leasesInst) * 100) / 100;
  }, [activeLoans, activeLeases, carDealerLeases]);

  const personalEstimatedCapacity = useMemo(() => {
    const free = Math.max(0, personal.freeMonthlyCashflow);
    const bikMult = Math.max(0.35, Math.min(1.65, 0.35 + (bik100 / 100) * 1.3));
    return Math.round((free * 32 * bikMult) / 500) * 500;
  }, [personal.freeMonthlyCashflow, bik100]);

  if (!isAdult) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 md:p-12 max-w-2xl mx-auto text-center space-y-5">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Ograniczenie wiekowe · Wymagane 18 lat
          </p>
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            System bankowy i kredyty są dostępne od 18. roku życia
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Masz obecnie <strong className="text-slate-900 dark:text-slate-100">{age.years} lat i {age.months} mies.</strong> (do 18. urodzin zostało{' '}
            <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">{age.daysUntil18} dni</span>). Zgodnie z prawem bankowym osoby niepełnoletnie nie mogą zawierać umów kredytowych, leasingowych ani otwierać debetów.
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

  const handleSelectOffer = (offerId: BankLoanProductId) => {
    const o = getBankOfferById(offerId);
    setSelectedOfferId(offerId);
    const midAmount = Math.round(((o.minAmount + Math.min(o.maxAmount, Math.max(o.minAmount * 2, 30000))) / 2) / 500) * 500;
    const initAmt = Math.max(o.minAmount, Math.min(o.maxAmount, midAmount));
    setRequestedAmount(initAmt);
    setTermMonths(o.termOptions[Math.min(1, o.termOptions.length - 1)] || o.termOptions[0]);
    setDownPaymentPln(o.minDownPaymentPct > 0 ? Math.round((initAmt * o.minDownPaymentPct) / 100 / 100) * 100 : 0);
    setNotice(null);
  };

  const handleNegotiateApr = () => {
    const downPct = requestedAmount > 0 ? (downPaymentPln / requestedAmount) * 100 : 0;
    const res = negotiateOfferApr(save, {
      offerId: selectedOffer.id,
      downPaymentPct: downPct,
      collateralKey,
      guarantorId,
    });
    onUpdateSave(res.nextState);
    setNotice({ type: res.success ? 'ok' : 'err', text: res.message });
  };

  const handleSubmitCreditApplication = () => {
    const res = executeCreditApplication(save, {
      offerId: selectedOffer.id,
      amount: requestedAmount,
      termMonths: activeTerm,
      installmentType,
      downPaymentPln,
      collateralKey,
      guarantorId,
      consolidationLoanIds: selectedOffer.category === 'consolidation' ? consolidationIds : undefined,
    });
    onUpdateSave(res.nextState);
    setNotice({
      type: res.approved ? 'ok' : 'err',
      text: res.message,
    });
    if (res.approved && selectedOffer.category === 'consolidation') {
      setConsolidationIds([]);
    }
  };

  const handleLoanRepayment = (
    loanId: string,
    mode: 'installment' | 'partial' | 'full'
  ) => {
    const customAmt = mode === 'partial' ? Number(partialRepayInput.replace(',', '.')) : undefined;
    const res = makeEarlyLoanRepayment(save, loanId, {
      mode,
      customAmount: customAmt,
      recalculateMode: partialRepayMode,
    });
    if (res.error) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ type: 'ok', text: res.message || 'Zaksięgowano wpłatę.' });
    if (mode !== 'installment') setRepayExpandId(null);
  };

  const handleOverdraftApply = (scope: 'personal' | 'business') => {
    const bankId = scope === 'business' ? bizOdBank : personalOdBank;
    const limitVal = Number((scope === 'business' ? bizOdLimitInput : personalOdLimitInput).replace(/\s+/g, ''));
    const res = applyForOverdraftFacility(save, scope, bankId, limitVal);
    onUpdateSave(res.nextState);
    setNotice({ type: res.approved ? 'ok' : 'err', text: res.message });
  };

  const handleOverdraftMove = (scope: 'personal' | 'business', action: 'draw' | 'repay') => {
    const raw = scope === 'business' ? bizOdAmtInput : personalOdAmtInput;
    const amt = Number(raw.replace(/\s+/g, '').replace(',', '.'));
    const res = action === 'draw' ? drawFromOverdraft(save, scope, amt) : repayOverdraft(save, scope, amt);
    if (res.error) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ type: 'ok', text: res.message || 'Zrealizowano operację na limicie.' });
  };

  const handleStartMachineryLease = () => {
    const res = applyForMachineryLeasing(save, {
      machineryId: selectedMachineId,
      bankId: machineBankId,
      termMonths: machineTerm,
      downPaymentPct: machineDownPct,
    });
    onUpdateSave(res.nextState);
    setNotice({ type: res.approved ? 'ok' : 'err', text: res.message });
  };

  const handleBuyoutLease = (contractId: string) => {
    const res = buyoutLeasingContract(save, contractId);
    if (res.error) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ type: 'ok', text: res.message || 'Wykupiono przedmiot leasingu.' });
  };

  const handleInsolvency = () => {
    const res = declarePersonalInsolvency(save);
    if (res.ok) onUpdateSave(res.nextState);
    setNotice({ type: res.ok ? 'ok' : 'err', text: res.message });
  };

  const negCacheEntry = banking.negotiationCache[getNegotiationCacheKey(selectedOffer.id, save.currentDate)];
  const selectedMachine =
    MACHINERY_LEASING_CATALOG.find((m) => m.id === selectedMachineId) || MACHINERY_LEASING_CATALOG[0];
  const unresolvedNoticesCount = banking.collectionNotices.filter((n) => !n.resolved).length;

  return (
    <div className="space-y-6">
      {/* Page Title & Policy Context */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Wielobankowy rynek finansowy · Wiek: {age.years} lat ({age.years >= 21 ? 'pełna oferta 21+' : 'oferta 18+ / indywidualna ocena'})
          </p>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
            Centrum Bankowości, Kredytów i BIK
          </h1>
        </div>
        <div className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
          Konto osobiste: <strong className="text-slate-900 dark:text-slate-100">{formatPLN(personal.liquidBankPln)}</strong>
          {biz.active && (
            <>
              {' · '}mBiznes: <strong className="text-emerald-700 dark:text-emerald-400">{formatPLN(biz.businessBalancePln)}</strong>
            </>
          )}
        </div>
      </div>

      {/* 4 Top KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Scoring BIK (0–100)</span>
            <ShieldCheck className="w-4 h-4 text-slate-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {bik100} <span className="text-sm font-normal text-slate-400">/ 100 pkt</span>
          </p>
          <p
            className={`mt-1 text-xs font-medium ${
              bikTier.tone === 'emerald'
                ? 'text-emerald-700 dark:text-emerald-400'
                : bikTier.tone === 'sky'
                  ? 'text-sky-700 dark:text-sky-400'
                  : bikTier.tone === 'amber'
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-red-700 dark:text-red-400'
            }`}
          >
            {bikTier.label} · odp. {save.creditScore}/850
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Zdolność Osobista</span>
            <Wallet className="w-4 h-4 text-slate-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatPLN(personalEstimatedCapacity)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Wolne/mies.: {formatPLN(personal.freeMonthlyCashflow)} · DTI {personal.dtiPct.toFixed(0)}%
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Zdolność Firmy (mBiznes)</span>
            <Building2 className="w-4 h-4 text-slate-400" />
          </div>
          {biz.active ? (
            <>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatPLN(biz.remainingBusinessCapacity)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                Zysk netto: {formatPLN(biz.estimatedMonthlyNetProfit)}/m. · Staż {Math.round(biz.companyAgeDays)} d.
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 font-mono text-xl font-semibold text-slate-400 dark:text-slate-500">
                Brak firmy
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Otwórz mBiznes w oddziale mBanku po odrębne limity firmowe.
              </p>
            </>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Łączne zadłużenie i raty</span>
            <Landmark className="w-4 h-4 text-slate-400" />
          </div>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              totalDebtAll > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {formatPLN(totalDebtAll)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Raty: {formatPLN(totalMonthlyInstallmentsAll)}/m. · Umowy: {activeLoans.length + activeLeases.length}
          </p>
        </div>
      </div>

      {/* Critical Status Alerts: Insolvency / Collection / Bailiff */}
      {banking.insolvency.isInsolvent && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 flex items-start gap-3 text-sm text-amber-950 dark:text-amber-200">
          <Scale className="w-5 h-5 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
          <div>
            <p className="font-semibold">Aktywny okres karencji po ogłoszeniu niewypłacalności</p>
            <p className="text-xs mt-0.5">
              Nowe wnioski o kredyty, pożyczki i debety są zablokowane do {banking.insolvency.rehabilitationUntilDate}. Po upływie karencji BIK wzrośnie i odzyskasz dostęp do rynku finansowego.
            </p>
          </div>
        </div>
      )}

      {personal.hasCollection && !banking.insolvency.isInsolvent && (
        <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-red-900 dark:text-red-200">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 text-red-700 dark:text-red-400 mt-0.5" />
            <div>
              <p className="font-semibold">Aktywna windykacja i egzekucja komornicza!</p>
              <p className="text-xs mt-0.5">
                Komornik zajmuje 25% wypłaty z etatu oraz nadwyżki na koncie powyżej 3 200 zł (15. dnia miesiąca). Banki odrzucają nowe wnioski do czasu spłaty zaległości lub ogłoszenia niewypłacalności.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setViewTab('collections')}
            className="rounded-lg bg-red-700 hover:bg-red-800 text-white px-3.5 py-2 text-xs font-medium shrink-0 cursor-pointer"
          >
            Otwórz windykację
          </button>
        </div>
      )}

      <AnimatedNoticeBanner
        show={Boolean(notice)}
        bannerKey={notice ? `${notice.type}-${notice.text}` : 'none'}
      >
        {notice && (
          <div
            className={`rounded-xl border px-4 py-3 text-sm flex items-start justify-between gap-3 ${
              notice.type === 'ok'
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200'
                : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-950 dark:text-red-200'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs font-semibold opacity-70 hover:opacity-100 cursor-pointer shrink-0"
            >
              Zamknij
            </button>
          </div>
        )}
      </AnimatedNoticeBanner>

      {/* Segmented Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-3">
        {(
          [
            { id: 'offers', label: 'Porównywarka i Wnioski', icon: Landmark },
            { id: 'active', label: `Umowy, Debety i Spłaty (${activeLoans.length + activeLeases.length})`, icon: FileText },
            { id: 'business', label: 'Firma mBiznes i Leasing Maszyn', icon: Truck },
            { id: 'bik', label: `BIK (${bik100}/100) i Historia`, icon: TrendingUp },
            {
              id: 'collections',
              label: `Windykacja i Niewypłacalność${unresolvedNoticesCount > 0 ? ` (${unresolvedNoticesCount})` : ''}`,
              icon: Scale,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = viewTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                  : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: MULTI-BANK OFFERS & SIMULATOR ==================== */}
      {viewTab === 'offers' && (
        <div className="space-y-6">
          {/* Category & Institution Filters */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Wszystkie oferty' },
                    { id: 'cash', label: 'Gotówkowe' },
                    { id: 'car', label: 'Samochodowe' },
                    { id: 'mortgage', label: 'Hipoteczne' },
                    { id: 'investment', label: 'Inwestycyjne' },
                    { id: 'consolidation', label: 'Konsolidacyjne' },
                    { id: 'short_term', label: 'Krótkoterminowe' },
                    { id: 'non_bank', label: 'Pozabankowe (przy aktywnym kredycie)' },
                    { id: 'business', label: 'Firmowe mBiznes' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      categoryFilter === cat.id
                        ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                        : 'border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <select
                value={bankFilter}
                onChange={(e) => setBankFilter(e.target.value as BankInstitutionId | 'all')}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="all">Wszystkie instytucje ({Object.keys(BANK_INSTITUTIONS).length})</option>
                {Object.values(BANK_INSTITUTIONS).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            {activeLoans.length > 0 && (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Posiadasz aktywne zobowiązania ({activeLoans.length}). Banki oceniają wolną zdolność i wskaźnik DTI, a{' '}
                <button
                  type="button"
                  onClick={() => setCategoryFilter('non_bank')}
                  className="font-semibold text-slate-900 dark:text-emerald-400 underline cursor-pointer"
                >
                  pożyczki pozabankowe
                </button>{' '}
                oraz{' '}
                <button
                  type="button"
                  onClick={() => setCategoryFilter('consolidation')}
                  className="font-semibold text-slate-900 dark:text-sky-400 underline cursor-pointer"
                >
                  kredyty konsolidacyjne
                </button>{' '}
                pozostają dostępne nawet przy obecnych ratach.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left: Multi-Bank Offers Comparison List */}
            <div className="xl:col-span-6 space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Porównanie ofert banków i pożyczkodawców ({filteredOffers.length})
                </h2>
              </div>

              <div className="space-y-2.5 max-h-[820px] overflow-y-auto pr-1">
                {filteredOffers.map((offer) => {
                  const selected = offer.id === selectedOffer.id;
                  const bankSpec = BANK_INSTITUTIONS[offer.bankId];
                  const effMinBik = Math.max(
                    5,
                    Math.min(95, offer.minBik100 + bankSpec.minBikOffset)
                  );
                  return (
                    <button
                      key={offer.id}
                      type="button"
                      onClick={() => handleSelectOffer(offer.id)}
                      className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer space-y-2 ${
                        selected
                          ? 'border-slate-900 dark:border-emerald-500 bg-slate-50 dark:bg-slate-800/70'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {offer.bankName} · {offer.categoryLabel}
                            {offer.isNonBank ? ' · Pożyczka pozabankowa' : ''}
                            {offer.scope === 'business' ? ' · Firma mBiznes' : ''}
                          </p>
                          <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                            {offer.name}
                          </p>
                        </div>
                        <div className="text-right shrink-0 font-mono tabular-nums">
                          <p
                            className={`text-sm font-semibold ${
                              offer.baseApr >= 35
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            RRSO {offer.baseApr.toFixed(1)}%
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Prowizja {offer.commissionPct.toFixed(1)}%
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {offer.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                        <span>
                          Kwota: {formatPLN(offer.minAmount)} – {formatPLN(offer.maxAmount)}
                        </span>
                        <span>·</span>
                        <span>Min. BIK: {effMinBik}/100</span>
                        <span>·</span>
                        <span>Wiek: {offer.minAge}+ (indywidualna ocena)</span>
                        {offer.minDownPaymentPct > 0 && (
                          <>
                            <span>·</span>
                            <span>Wkład min. {offer.minDownPaymentPct}%</span>
                          </>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Creditworthiness Simulator & Application Form */}
            <div className="xl:col-span-6">
              <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedOffer.bankName} · {selectedOffer.categoryLabel}
                  </p>
                  <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {selectedOffer.name}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    {selectedOffer.riskNote}
                  </p>
                </div>

                {/* Amount Input & Slider */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <label htmlFor="simAmountInput" className="font-medium text-slate-700 dark:text-slate-300">
                      Wnioskowana kwota brutto
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="simAmountInput"
                        type="number"
                        min={selectedOffer.minAmount}
                        max={selectedOffer.maxAmount}
                        step={selectedOffer.maxAmount >= 200000 ? 1000 : 500}
                        value={requestedAmount}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (Number.isFinite(val)) setRequestedAmount(Math.max(0, val));
                        }}
                        className="w-36 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-right font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100"
                      />
                      <span className="font-mono text-xs text-slate-500">zł</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={selectedOffer.minAmount}
                    max={selectedOffer.maxAmount}
                    step={selectedOffer.maxAmount >= 500000 ? 5000 : selectedOffer.maxAmount >= 100000 ? 1000 : 500}
                    value={Math.min(selectedOffer.maxAmount, Math.max(selectedOffer.minAmount, requestedAmount))}
                    onChange={(e) => setRequestedAmount(Number(e.target.value))}
                    className="w-full accent-slate-900 dark:accent-emerald-500"
                  />
                  <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-400">
                    <span>Min. {formatPLN(selectedOffer.minAmount)}</span>
                    <span>
                      Szac. limit w ofercie: {formatPLN(simulation.maxApprovedPrincipal)} / Maks. {formatPLN(selectedOffer.maxAmount)}
                    </span>
                  </div>
                </div>

                {/* Term & Installment Type */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300">Okres spłaty</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedOffer.termOptions.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setTermMonths(m)}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-mono cursor-pointer ${
                            activeTerm === m
                              ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {m}m
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300">Rodzaj rat</p>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'equal', label: 'Raty równe' },
                          { id: 'decreasing', label: 'Raty malejące' },
                        ] as const
                      ).map((it) => (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() => setInstallmentType(it.id)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                            installmentType === it.id
                              ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {it.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Down Payment + Collateral + Co-borrower */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-300">Wkład własny</span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {requestedAmount > 0 ? ((downPaymentPln / requestedAmount) * 100).toFixed(0) : 0}%
                      </span>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={Math.round(requestedAmount * 0.85)}
                      step={500}
                      value={downPaymentPln}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v)) setDownPaymentPln(Math.max(0, v));
                      }}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100"
                    />
                    <div className="flex gap-1.5">
                      {[0, 10, 20, 30].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setDownPaymentPln(Math.round((requestedAmount * pct) / 100 / 100) * 100)}
                          className="rounded border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[11px] font-mono text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Zabezpieczenie rzeczowe
                    </label>
                    <select
                      value={collateralKey}
                      onChange={(e) => setCollateralKey(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                    >
                      {collateralOptions.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Co-borrower / Guarantor + APR Negotiation */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Współkredytobiorca lub poręczyciel
                    </label>
                    <select
                      value={guarantorId}
                      onChange={(e) => setGuarantorId(e.target.value as GuarantorOptionId)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                    >
                      {guarantorOptions.map((g) => (
                        <option key={g.id} value={g.id} disabled={!g.available}>
                          {g.label}
                          {!g.available && g.reasonIfUnavailable ? ` (${g.reasonIfUnavailable})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleNegotiateApr}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Percent className="w-3.5 h-3.5" />
                    <span>
                      {negCacheEntry?.locked
                        ? negCacheEntry.discountPct > 0
                          ? `Wynegocjowano -${negCacheEntry.discountPct.toFixed(2)} p.p.`
                          : 'Negocjacja wykorzystana w tym mies.'
                        : 'Negocjuj oprocentowanie'}
                    </span>
                  </button>
                </div>

                {/* Consolidation Target Selector */}
                {selectedOffer.category === 'consolidation' && (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5 space-y-2">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Wybierz kredyty do spłaty i konsolidacji ({activeLoans.length} aktywnych):
                    </p>
                    {activeLoans.length === 0 ? (
                      <p className="text-xs text-slate-500">Brak aktywnych kredytów do skonsolidowania.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {activeLoans.map((l) => {
                          const checked = consolidationIds.includes(l.id);
                          const due = l.remainingBalance + l.penaltyAccrued;
                          return (
                            <label
                              key={l.id}
                              className="flex items-center justify-between gap-2 text-xs cursor-pointer"
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) => {
                                    const nextIds = e.target.checked
                                      ? [...consolidationIds, l.id]
                                      : consolidationIds.filter((id) => id !== l.id);
                                    setConsolidationIds(nextIds);
                                    const sumToPay = (save.bankLoans || [])
                                      .filter((x) => nextIds.includes(x.id))
                                      .reduce((s, x) => s + x.remainingBalance + x.penaltyAccrued, 0);
                                    if (sumToPay > 0) {
                                      setRequestedAmount(Math.max(selectedOffer.minAmount, Math.ceil(sumToPay * 1.03)));
                                    }
                                  }}
                                  className="rounded accent-slate-900 dark:accent-emerald-500"
                                />
                                <span className="truncate text-slate-800 dark:text-slate-200">
                                  {l.name} ({l.apr.toFixed(1)}%)
                                </span>
                              </span>
                              <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300 shrink-0">
                                {formatPLN(due)}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Creditworthiness Simulation Box */}
                <div
                  className={`rounded-xl border p-4 space-y-3 text-xs ${
                    simulation.approved
                      ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/20'
                      : 'border-red-200 dark:border-red-800/70 bg-red-50/50 dark:bg-red-950/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-semibold">
                      {simulation.approved ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
                      )}
                      <span
                        className={
                          simulation.approved
                            ? 'text-emerald-900 dark:text-emerald-200'
                            : 'text-red-900 dark:text-red-200'
                        }
                      >
                        Symulacja decyzji: {simulation.approved ? 'POZYTYWNA ZDOLNOŚĆ' : 'ODMOWA FINANSOWANIA'}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      BIK {simulation.effectiveBik100}/{simulation.requiredBik100} · DTI {simulation.projectedDtiPct.toFixed(0)}%/{simulation.maxAllowedDtiPct}%
                    </span>
                  </div>

                  {/* Cost Breakdown */}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-y border-slate-200/80 dark:border-slate-800 py-2.5 font-mono tabular-nums">
                    <div className="flex justify-between">
                      <span className="font-sans text-slate-500 dark:text-slate-400">Kwota kredytu:</span>
                      <span className="text-slate-900 dark:text-slate-100">{formatPLN(simulation.financedPrincipal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-slate-500 dark:text-slate-400">RRSO po zniżkach:</span>
                      <span className="text-slate-900 dark:text-slate-100">{simulation.appliedApr.toFixed(2)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-slate-500 dark:text-slate-400">Prowizja:</span>
                      <span className="text-slate-900 dark:text-slate-100">{formatPLN(simulation.commissionFeePln)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-slate-500 dark:text-slate-400">Wypłata netto:</span>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">{formatPLN(simulation.netDisbursedPln)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-slate-500 dark:text-slate-400">
                        {installmentType === 'decreasing' ? 'Pierwsza rata:' : 'Rata miesięczna:'}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatPLN(simulation.firstMonthlyInstallment)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-slate-500 dark:text-slate-400">Łączna spłata:</span>
                      <span className="text-slate-900 dark:text-slate-100">{formatPLN(simulation.totalRepaymentPln)}</span>
                    </div>
                  </div>

                  {/* Rejection Reasons or Positive Factors */}
                  {simulation.reasons.length > 0 && (
                    <div className="space-y-1 text-red-800 dark:text-red-300">
                      <p className="font-semibold">Uzasadnienie odmowy banku:</p>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {simulation.reasons.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {simulation.positiveFactors.length > 0 && (
                    <div className="space-y-1 text-emerald-800 dark:text-emerald-300">
                      <p className="font-semibold">Czynniki wzmacniające wniosek:</p>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {simulation.positiveFactors.map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {simulation.warnings.length > 0 && (
                    <div className="space-y-1 text-amber-800 dark:text-amber-300">
                      {simulation.warnings.map((w, i) => (
                        <p key={i}>Uwaga: {w}</p>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSubmitCreditApplication}
                  className={`w-full rounded-lg px-4 py-3 text-sm font-medium transition-colors cursor-pointer ${
                    simulation.approved
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white'
                      : 'border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200 hover:bg-red-100 dark:hover:bg-red-950'
                  }`}
                >
                  {simulation.approved
                    ? `Złóż wniosek i podpisz umowę (+${formatPLN(simulation.netDisbursedPln)} netto)`
                    : 'Złóż wniosek mimo ryzyka odmowy (zapis w BIK)'}
                </button>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: ACTIVE LOANS, OVERDRAFTS & LEASING ==================== */}
      {viewTab === 'active' && (
        <div className="space-y-6">
          {/* Overdrafts Section: Personal & Business */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {(
              [
                {
                  scope: 'personal' as const,
                  title: 'Debet i limit na koncie osobistym',
                  fac: banking.personalOverdraft,
                  bankId: personalOdBank,
                  setBankId: setPersonalOdBank,
                  limitInput: personalOdLimitInput,
                  setLimitInput: setPersonalOdLimitInput,
                  amtInput: personalOdAmtInput,
                  setAmtInput: setPersonalOdAmtInput,
                  disabled: false,
                },
                {
                  scope: 'business' as const,
                  title: 'Debet i limit w rachunku firmowym mBiznes',
                  fac: banking.businessOverdraft,
                  bankId: bizOdBank,
                  setBankId: setBizOdBank,
                  limitInput: bizOdLimitInput,
                  setLimitInput: setBizOdLimitInput,
                  amtInput: bizOdAmtInput,
                  setAmtInput: setBizOdAmtInput,
                  disabled: !biz.active,
                },
              ]
            ).map((od) => {
              const avail = Math.max(0, od.fac.limitPln - od.fac.usedPln);
              const totalOwed = od.fac.usedPln + od.fac.accruedInterestPln;
              return (
                <section
                  key={od.scope}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                        {od.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {od.fac.active
                          ? `${od.fac.bankName} · RRSO ${od.fac.apr.toFixed(1)}% · Status: ${od.fac.status === 'frozen' ? 'Zamrożony' : 'Aktywny'}`
                          : 'Limit nieaktywny — złóż wniosek o linię debetową w rachunku'}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      Limit: {formatPLN(od.fac.limitPln)}
                    </span>
                  </div>

                  {od.disabled ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                      Limit firmowy wymaga aktywnej działalności mBiznes (załóż firmę w oddziale mBanku).
                    </p>
                  ) : (
                    <>
                      <div className="grid grid-cols-3 gap-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 text-xs font-mono tabular-nums">
                        <div>
                          <span className="font-sans text-slate-500 block">Dostępne</span>
                          <strong className="text-emerald-700 dark:text-emerald-400">{formatPLN(avail)}</strong>
                        </div>
                        <div>
                          <span className="font-sans text-slate-500 block">Wykorzystano</span>
                          <strong className={totalOwed > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-slate-100'}>
                            {formatPLN(totalOwed)}
                          </strong>
                        </div>
                        <div>
                          <span className="font-sans text-slate-500 block">Odsetki zaległe</span>
                          <strong className="text-slate-900 dark:text-slate-100">{formatPLN(od.fac.accruedInterestPln)}</strong>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <select
                          value={od.bankId}
                          onChange={(e) => od.setBankId(e.target.value as BankInstitutionId)}
                          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                        >
                          <option value="mbank">mBank S.A.</option>
                          <option value="pkobp">Bank Polski PKO</option>
                          <option value="vistula">Vistula Bank</option>
                          {od.scope === 'business' && <option value="agro_biznes">Agro & Biznes Bank</option>}
                        </select>
                        <input
                          type="number"
                          min={500}
                          step={500}
                          value={od.limitInput}
                          onChange={(e) => od.setLimitInput(e.target.value)}
                          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:text-slate-100"
                          placeholder="Wnioskowany limit"
                        />
                        <button
                          type="button"
                          onClick={() => handleOverdraftApply(od.scope)}
                          className="rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3 py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer"
                        >
                          {od.fac.active ? 'Zmień limit' : 'Wnioskuj o limit'}
                        </button>
                      </div>

                      {od.fac.active && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <input
                            type="number"
                            min={100}
                            step={100}
                            value={od.amtInput}
                            onChange={(e) => od.setAmtInput(e.target.value)}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:text-slate-100"
                            placeholder="Kwota operacji"
                          />
                          <button
                            type="button"
                            onClick={() => handleOverdraftMove(od.scope, 'draw')}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            Wypłać z debetu
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOverdraftMove(od.scope, 'repay')}
                            className="rounded-lg border border-emerald-600/50 text-emerald-700 dark:text-emerald-400 px-3 py-1.5 text-xs font-medium hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer"
                          >
                            Spłać debet
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </section>
              );
            })}
          </div>

          {/* Active Loans & Early Repayment / Refinancing */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Aktywne kredyty i pożyczki ({activeLoans.length})
              </h2>
              {activeLoans.length >= 2 && (
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('consolidation');
                    setSelectedOfferId('consolidation');
                    setConsolidationIds(activeLoans.map((l) => l.id));
                    const sumDue = activeLoans.reduce((s, l) => s + l.remainingBalance + l.penaltyAccrued, 0);
                    setRequestedAmount(Math.max(5000, Math.ceil(sumDue * 1.03)));
                    setViewTab('offers');
                  }}
                  className="text-xs font-medium text-slate-900 dark:text-emerald-400 underline cursor-pointer"
                >
                  Konsoliduj wszystkie ({activeLoans.length}) w jedną ratę →
                </button>
              )}
            </div>

            {activeLoans.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                Nie masz aktualnie aktywnych kredytów ani pożyczek.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {activeLoans.map((loan) => {
                  const totalClose = loan.remainingBalance + loan.penaltyAccrued;
                  const isExpanded = repayExpandId === loan.id;
                  return (
                    <div key={loan.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                        <div>
                          <p className="font-medium text-sm text-slate-900 dark:text-slate-100">
                            {loan.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {loan.lender} · {loan.scope === 'business' ? 'Kredyt firmowy mBiznes' : 'Kredyt osobisty'}
                            {loan.isNonBank ? ' · Pozabankowa' : ''} · RRSO {loan.apr.toFixed(2)}% ·{' '}
                            {loan.installmentType === 'decreasing' ? 'Raty malejące' : 'Raty równe'} · Status:{' '}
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
                                ? 'Windykacja / Komornik'
                                : loan.status === 'overdue'
                                  ? `Opóźnienie (${loan.missedPayments} rat)`
                                  : 'Terminowy'}
                            </span>
                          </p>
                          {(loan.collateralLabel || loan.coBorrowerName || loan.guarantorName) && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {loan.collateralLabel ? `Zabezpieczenie: ${loan.collateralLabel}` : ''}
                              {loan.collateralLabel && (loan.coBorrowerName || loan.guarantorName) ? ' · ' : ''}
                              {loan.coBorrowerName || loan.guarantorName || ''}
                            </p>
                          )}
                        </div>
                        <div className="text-left sm:text-right font-mono tabular-nums shrink-0">
                          <p className="text-base font-semibold text-red-600 dark:text-red-400">
                            {formatPLN(totalClose)}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Rata: {formatPLN(loan.monthlyInstallment)} · Pozostało: {loan.remainingMonths} rat · Do {formatShortDatePL(loan.nextDueDate)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleLoanRepayment(loan.id, 'installment')}
                          className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Spłać ratę ({formatPLN(Math.min(totalClose, loan.monthlyInstallment + loan.penaltyAccrued))})
                        </button>
                        <button
                          type="button"
                          onClick={() => setRepayExpandId(isExpanded ? null : loan.id)}
                          className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Nadpłać kapitał
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLoanRepayment(loan.id, 'full')}
                          className="rounded-lg bg-slate-900 dark:bg-slate-100 px-3 py-1.5 text-xs font-medium text-white dark:text-slate-900 hover:opacity-90 cursor-pointer"
                        >
                          Spłać całość ({formatPLN(totalClose)})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCategoryFilter('consolidation');
                            setSelectedOfferId('consolidation');
                            setConsolidationIds([loan.id]);
                            setRequestedAmount(Math.max(5000, Math.ceil(totalClose * 1.03)));
                            setViewTab('offers');
                          }}
                          className="rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Refinansuj
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 flex flex-col sm:flex-row sm:items-center gap-3 text-xs">
                          <input
                            type="number"
                            min={50}
                            max={totalClose}
                            step={100}
                            value={partialRepayInput}
                            onChange={(e) => setPartialRepayInput(e.target.value)}
                            className="w-36 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-mono font-semibold text-slate-900 dark:text-slate-100"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setPartialRepayMode('lower_installment')}
                              className={`rounded-lg border px-2.5 py-1.5 cursor-pointer ${
                                partialRepayMode === 'lower_installment'
                                  ? 'border-slate-900 dark:border-emerald-500 bg-white dark:bg-slate-900 font-semibold'
                                  : 'border-slate-200 dark:border-slate-800 text-slate-500'
                              }`}
                            >
                              Obniż miesięczną ratę
                            </button>
                            <button
                              type="button"
                              onClick={() => setPartialRepayMode('shorter_term')}
                              className={`rounded-lg border px-2.5 py-1.5 cursor-pointer ${
                                partialRepayMode === 'shorter_term'
                                  ? 'border-slate-900 dark:border-emerald-500 bg-white dark:bg-slate-900 font-semibold'
                                  : 'border-slate-200 dark:border-slate-800 text-slate-500'
                              }`}
                            >
                              Skróć okres spłaty
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleLoanRepayment(loan.id, 'partial')}
                            className="rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-1.5 font-medium cursor-pointer sm:ml-auto"
                          >
                            Zatwierdź nadpłatę
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Active Leasing Contracts (Machinery + Dealership Cars) */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Umowy leasingowe maszyn i samochodów ({activeLeases.length + carDealerLeases.length})
            </h2>
            {activeLeases.length + carDealerLeases.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Brak aktywnych umów leasingowych. Leasing maszyn firmowych uruchomisz w zakładce „Firma mBiznes i Leasing Maszyn”, a leasing aut w Salonie Samochodowym.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {activeLeases.map((lc) => {
                  const buyoutTotal = lc.remainingDebtPln + lc.buyoutPricePln + lc.penaltyAccrued;
                  return (
                    <div key={lc.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {lc.assetName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {lc.lessorName} · Rata {formatPLN(lc.monthlyPaymentPln)}/m. · Pozostało {lc.remainingMonths} rat · Wykup końcowy {formatPLN(lc.buyoutPricePln)}
                          {lc.dailyRevenueBoostPln ? ` · Bonus mBiznes: +${formatPLN(lc.dailyRevenueBoostPln)}/dzień` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleBuyoutLease(lc.id)}
                        className="rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3.5 py-2 text-xs font-medium shrink-0 cursor-pointer"
                      >
                        Wykup na własność ({formatPLN(buyoutTotal)})
                      </button>
                    </div>
                  );
                })}
                {carDealerLeases.map((car) => (
                  <div key={car.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {car.config.brand} {car.config.modelName} (Leasing salonowy)
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        Rata: {formatPLN(car.leasingMonthly || 0)}/mies. · Pozostało: {car.leasingMonthsLeft || 0} mies. · Wykup: {formatPLN(car.leasingBuyoutPrice || 0)}
                      </p>
                    </div>
                    <span className="font-mono text-slate-500">Obsługa w Salonie / Garażu</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 3: BUSINESS CREDITWORTHINESS & MACHINERY LEASING ==================== */}
      {viewTab === 'business' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Odrębna ocena zdolności przedsiębiorcy mBiznes
                </p>
                <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {biz.companyName} · {biz.businessRatingLabel}
                </h2>
              </div>
              {biz.active && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('business');
                      setSelectedOfferId('biz_working_agro');
                      setViewTab('offers');
                    }}
                    className="rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3.5 py-2 text-xs font-medium cursor-pointer"
                  >
                    Wnioskuj o kredyt obrotowy
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('business');
                      setSelectedOfferId('biz_investment_agro');
                      setViewTab('offers');
                    }}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    Wnioskuj o kredyt inwestycyjny
                  </button>
                </div>
              )}
            </div>

            {!biz.active ? (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-5 text-sm text-slate-600 dark:text-slate-400 space-y-2">
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  Nie prowadzisz jeszcze działalności gospodarczej mBiznes.
                </p>
                <p>
                  Odwiedź placówkę mBanku na mapie lub otwórz aplikację mBank w telefonie, aby założyć JDG lub Sp. z o.o. Po uruchomieniu firmy uzyskasz dostęp do kredytów obrotowych, inwestycyjnych, limitów firmowych i leasingu maszyn.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono tabular-nums text-xs">
                  <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5">
                    <span className="font-sans text-slate-500 block">Staż działalności</span>
                    <strong className="text-base text-slate-900 dark:text-slate-100 mt-1 block">
                      {Math.round(biz.companyAgeDays)} dni ({biz.companyAgeMonths.toFixed(1)} mies.)
                    </strong>
                  </div>
                  <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5">
                    <span className="font-sans text-slate-500 block">Szac. przychód / koszty (mies.)</span>
                    <strong className="text-base text-slate-900 dark:text-slate-100 mt-1 block">
                      {formatPLN(biz.estimatedMonthlyRevenue)} / {formatPLN(biz.estimatedMonthlyCosts)}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5">
                    <span className="font-sans text-slate-500 block">Rzeczywisty zysk netto (mies.)</span>
                    <strong
                      className={`text-base mt-1 block ${
                        biz.estimatedMonthlyNetProfit >= 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {formatPLN(biz.estimatedMonthlyNetProfit)}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5">
                    <span className="font-sans text-slate-500 block">ZUS / US i kontrole</span>
                    <strong
                      className={`text-base mt-1 block ${
                        biz.overdueObligationsCount > 0 || biz.sealedPlotsCount > 0
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {biz.overdueObligationsCount > 0
                        ? `Zaległe: ${formatPLN(biz.unpaidTaxZusAmount)}`
                        : 'Czyste konto US/ZUS'}
                    </strong>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                  {biz.riskNotes.map((rn, idx) => (
                    <p key={idx}>· {rn}</p>
                  ))}
                </div>
              </>
            )}
          </section>

          {/* Machinery Leasing Catalog */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Leasing maszyn i urządzeń przemysłowych dla mBiznes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Wyleasingowane maszyny pracują na Twoich obiektach mBiznes, bezpośrednio podnosząc dzienny przychód i redukując koszty operacyjne.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {MACHINERY_LEASING_CATALOG.map((m) => {
                  const sel = m.id === selectedMachine.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setSelectedMachineId(m.id);
                        setMachineDownPct(m.minDownPaymentPct);
                        setMachineTerm(m.termOptions[0]);
                      }}
                      className={`text-left rounded-xl border p-4 cursor-pointer space-y-1.5 transition-colors ${
                        sel
                          ? 'border-slate-900 dark:border-emerald-500 bg-slate-50 dark:bg-slate-800/70'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{m.categoryLabel}</p>
                      <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {m.name}
                      </p>
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                        +{formatPLN(m.dailyRevenueBoostPln)}/dzień · -{m.dailyCostReductionPct}% kosztów
                      </p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        Wartość: {formatPLN(m.assetValuePln)} · RRSO {m.apr.toFixed(1)}%
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-5 space-y-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    {selectedMachine.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    {selectedMachine.description}
                  </p>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Instytucja finansująca
                    </label>
                    <select
                      value={machineBankId}
                      onChange={(e) => setMachineBankId(e.target.value as BankInstitutionId)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value="euroleasing">EuroLeasing & Maszyny S.A.</option>
                      <option value="agro_biznes">Agro & Biznes Bank S.A.</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Okres leasingu
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedMachine.termOptions.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMachineTerm(m)}
                          className={`rounded-lg border px-3 py-1.5 font-mono cursor-pointer ${
                            machineTerm === m
                              ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {m} mies.
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="font-medium text-slate-700 dark:text-slate-300">Opłata wstępna (%)</span>
                      <span className="font-mono">{machineDownPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={selectedMachine.minDownPaymentPct}
                      max={40}
                      step={5}
                      value={machineDownPct}
                      onChange={(e) => setMachineDownPct(Number(e.target.value))}
                      className="w-full accent-slate-900 dark:accent-emerald-500"
                    />
                  </div>
                </div>

                <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-1.5 text-xs font-mono tabular-nums">
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-500">Opłata wstępna (z konta mBiznes):</span>
                    <span>{formatPLN(selectedMachine.assetValuePln * (machineDownPct / 100))}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-500">Wykup końcowy ({selectedMachine.buyoutPct}%):</span>
                    <span>{formatPLN(selectedMachine.assetValuePln * (selectedMachine.buyoutPct / 100))}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-500">Zysk operacyjny maszyny:</span>
                    <span className="text-emerald-700 dark:text-emerald-400">+{formatPLN(selectedMachine.dailyRevenueBoostPln)} / dzień</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!biz.active}
                  onClick={handleStartMachineryLease}
                  className="w-full rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 py-2.5 text-xs font-semibold hover:opacity-90 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  Podpisz umowę leasingu maszyny
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 4: BIK (0-100) & CREDIT HISTORY ==================== */}
      {viewTab === 'bik' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Raport BIK: {bik100} / 100 pkt · {bikTier.label}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{bikTier.summary}</p>
              </div>
              <div className="font-mono text-xs text-slate-500 tabular-nums">
                Ekwiwalent punktowy: {save.creditScore} / 850
              </div>
            </div>

            <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  bik100 >= 62
                    ? 'bg-emerald-600'
                    : bik100 >= 40
                      ? 'bg-sky-600'
                      : bik100 >= 25
                        ? 'bg-amber-500'
                        : 'bg-red-600'
                }`}
                style={{ width: `${bik100}%` }}
              />
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Historia BIK jest trwale przypisana do Twojej postaci: terminowa spłata rat i wcześniejsza spłata kapitału budują punktację, natomiast opóźnienia, wezwania do zapłaty, zbyt liczne odmowy oraz windykacja trwale ją obniżają.
            </p>
          </section>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'bik', label: `Historia zmian BIK (${banking.bikHistory.length})` },
                { id: 'apps', label: `Decyzje kredytowe (${banking.creditApplications.length})` },
                { id: 'repayments', label: `Historia spłat rat (${banking.repaymentHistory.length})` },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setBikSubTab(s.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer ${
                  bikSubTab === s.id
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            {bikSubTab === 'bik' && (
              banking.bikHistory.length === 0 ? (
                <p className="text-sm text-slate-500">Brak zarejestrowanych zdarzeń w historii BIK.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {banking.bikHistory.map((item) => (
                    <div key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-xs">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">{item.title}</p>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                          {formatShortDatePL(item.date)} · {item.detail}
                        </p>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <span
                          className={`font-semibold ${
                            item.delta0to100 > 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : item.delta0to100 < 0
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-slate-500'
                          }`}
                        >
                          {item.delta0to100 > 0 ? `+${item.delta0to100}` : item.delta0to100} pkt
                        </span>
                        <span className="block text-[11px] text-slate-400">BIK: {item.scoreAfter0to100}/100</span>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {bikSubTab === 'apps' && (
              banking.creditApplications.length === 0 ? (
                <p className="text-sm text-slate-500">Nie złożono jeszcze żadnego wniosku kredytowego w nowym systemie.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {banking.creditApplications.map((app) => (
                    <div key={app.id} className="py-3 first:pt-0 last:pb-0 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {app.bankName} — {app.productName} ({FINANCING_CATEGORY_LABELS[app.financingCategory]})
                        </p>
                        <span
                          className={`font-semibold ${
                            app.approved ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {app.approved ? 'PRZYZNANO' : 'ODMOWA'}
                        </span>
                      </div>
                      <p className="text-slate-500 font-mono tabular-nums">
                        {formatShortDatePL(app.date)} · Kwota: {formatPLN(app.requestedAmount)} · {app.termMonths} mies. · RRSO {app.offeredApr.toFixed(2)}% · BIK {app.bikScoreAtDecision}/100
                      </p>
                      {app.reasons.length > 0 && (
                        <p className="text-slate-600 dark:text-slate-400">
                          Uzasadnienie: {app.reasons.join(' ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )
            )}

            {bikSubTab === 'repayments' && (
              banking.repaymentHistory.length === 0 ? (
                <p className="text-sm text-slate-500">Brak zarejestrowanych spłat kredytowych.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {banking.repaymentHistory.map((rep) => (
                    <div key={rep.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">{rep.loanName}</p>
                        <p className="text-slate-500 dark:text-slate-400">
                          {formatShortDatePL(rep.date)} · {rep.lender} ·{' '}
                          {rep.kind === 'scheduled'
                            ? 'Spłata automatyczna'
                            : rep.kind === 'early_full'
                              ? 'Wcześniejsza spłata całości'
                              : rep.kind === 'early_partial'
                                ? 'Nadpłata kapitału'
                                : rep.kind === 'consolidated'
                                  ? 'Spłata konsolidacyjna'
                                  : rep.kind === 'garnished'
                                    ? 'Zajęcie komornicze'
                                    : rep.kind === 'missed'
                                      ? 'Zaległa / nieopłacona rata'
                                      : 'Spłata ręczna'}
                        </p>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {formatPLN(rep.amountPln)}
                        </span>
                        <span className="block text-[11px] text-slate-400">
                          Pozostało: {formatPLN(rep.remainingAfterPln)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 5: COLLECTIONS, BAILIFF & INSOLVENCY ==================== */}
      {viewTab === 'collections' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Wezwania do zapłaty, windykacja i egzekucja komornicza
              </h2>
              {banking.collectionNotices.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Brak wezwań do zapłaty i postępowań windykacyjnych. Wszystkie raty obsługujesz bez egzekucji.
                </p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {banking.collectionNotices.map((n) => (
                    <div key={n.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {n.loanName} · {n.lender}
                        </span>
                        <span
                          className={`font-medium ${
                            n.resolved ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {n.resolved
                            ? 'Uregulowano / Zamknięto'
                            : n.stage === 'bailiff'
                              ? 'Komornik Sądowy'
                              : n.stage === 'windykacja'
                                ? 'Windykacja'
                                : 'Wezwanie do zapłaty'}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-400">{n.message}</p>
                      <p className="font-mono text-slate-500 tabular-nums">
                        Data: {formatShortDatePL(n.date)} · Kwota żądana: {formatPLN(n.amountDemandedPln)}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {banking.insolvency.seizedAssetsLog.length > 0 && (
                <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-1.5 text-xs">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">Zajęcia majątkowe i egzekucje:</p>
                  {banking.insolvency.seizedAssetsLog.map((line, i) => (
                    <p key={i} className="text-red-700 dark:text-red-400">
                      · {line}
                    </p>
                  ))}
                </div>
              )}
            </section>

            <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Niewypłacalność (Upadłość konsumencka)
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Jeśli długi przekraczają Twoje możliwości spłaty i trafiły do windykacji, możesz złożyć wniosek o ogłoszenie niewypłacalności.
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                <p className="font-semibold">Skutki ogłoszenia upadłości:</p>
                <p>1. Syndyk przejmuje oszczędności ponad 500 zł i nadwyżkę na koncie ponad 2 000 zł.</p>
                <p>2. Wszystkie zaległe kredyty i debet osobisty zostają umorzone.</p>
                <p>3. Scoring BIK spada do 5/100 i obowiązuje 12-miesięczny zakaz nowych kredytów.</p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums">
                <div>
                  <span className="font-sans text-slate-500 block">Zajęcia komornicze łącznie</span>
                  <strong className="text-slate-900 dark:text-slate-100">{formatPLN(banking.insolvency.garnishedTotalPln)}</strong>
                </div>
                <div>
                  <span className="font-sans text-slate-500 block">Umorzone długi</span>
                  <strong className="text-slate-900 dark:text-slate-100">{formatPLN(banking.insolvency.writtenOffDebtTotalPln)}</strong>
                </div>
              </div>

              <button
                type="button"
                disabled={banking.insolvency.isInsolvent}
                onClick={handleInsolvency}
                className="w-full rounded-lg border border-red-300 dark:border-red-800 bg-red-600 hover:bg-red-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white py-2.5 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
              >
                {banking.insolvency.isInsolvent
                  ? `Upadłość aktywna do ${banking.insolvency.rehabilitationUntilDate}`
                  : 'Ogłoś niewypłacalność (Upadłość konsumencka)'}
              </button>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
