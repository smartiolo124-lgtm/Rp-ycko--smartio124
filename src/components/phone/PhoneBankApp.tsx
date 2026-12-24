import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Building2,
  CalendarClock,
  Check,
  Copy,
  CreditCard,
  FileSignature,
  Flame,
  Home,
  LayoutGrid,
  MapPin,
  MessageSquare,
  MoreVertical,
  PieChart,
  PiggyBank,
  RefreshCw,
  Scale,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Shuffle,
  Smartphone,
  Wallet,
} from 'lucide-react';
import {
  AnimatedNoticeBanner,
  AnimatedTransactionList,
  AnimatedTransactionRow,
  AnimatedViewTransition,
} from '../ui/AnimatedFinancialModal';
import {
  BUSINESS_INDUSTRIES,
  BUSINESS_LEGAL_FORMS,
  BUSINESS_PLOTS_CATALOG,
  BUSINESS_TAX_FORMS,
  computePlotDailyFinancials,
  getBusinessIndustryById,
  getBusinessPlotById,
  getLegalFormSpec,
  getTaxFormSpec,
  MBIZNES_BRANCH_DOCUMENTS,
  RANDOM_COMPANY_NAMES,
} from '../../game/business';
import { evaluateBusinessIndustryReadiness } from '../../game/skillsExperience';
import {
  calculateMonthlyBusinessTaxBreakdown,
  getBusinessObligationsSummary,
  getPlotComplianceSnapshot,
} from '../../game/businessCompliance';
import {
  BUSINESS_SERVICE_CATALOG,
  computeMBiznesServiceMonthlyCost,
  computeTotalMBiznesServicesMonthlyCost,
  getMBiznesServiceProtectionSummary,
  normalizeHiredServices,
} from '../../game/businessServices';
import {
  calculateMonthlyInstallment,
  formatPLN,
  formatShortDatePL,
  getExactAge,
  JOBS_CATALOG,
  LOAN_PRODUCTS,
} from '../../game/catalog';
import {
  appealBusinessFine,
  getEffectiveProductMinBik,
  getHousingRentStatus,
  getLoanCreditCapacity,
  getTotalBankDebt,
  getTotalFamilyDebt,
  hasCriminalConviction,
  isBankAccountBlocked,
  maintainBusinessPlotCompliance,
  payAllBusinessObligations,
  payBusinessObligation,
  payHousingRentManual,
  repayBankLoanManual,
  repayFamilyLoan,
  resolveBusinessCrisisAction,
  sendBankTransfer,
  startMBiznesApplication,
  takeBankLoan,
  toggleBusinessAutoPaySalaries,
  toggleBusinessAutoPayTaxes,
  toggleHireMBiznesService,
  toggleHousingRentAutoPay,
  transferMBiznesFunds,
  transferSavings,
} from '../../game/engine';
import {
  BankLoanProductId,
  BusinessIndustryId,
  BusinessLegalForm,
  BusinessTaxForm,
  SaveGame,
  TransactionCategory,
} from '../../game/types';
import {
  BANK_AML_STATUS_LABELS,
  getBankAmlState,
  getCurrentBankAmlDisplayStatus,
  getUnreadBankAmlCount,
} from '../../game/bankAmlSystem';
import { BANK_FINANCING_OFFERS, getBankOfferById } from '../../game/bankingCatalog';
import {
  computeBusinessCreditProfile,
  drawFromOverdraft,
  executeCreditApplication,
  getBankingState,
  getBikScore0to100,
  getBikTierLabel,
  makeEarlyLoanRepayment,
  repayOverdraft,
  simulateCreditApplication,
} from '../../game/bankingSystem';
import { PhoneBankAmlTab } from './PhoneBankAmlTab';
import { FleetFuelAndOcStatusCard } from '../FleetFuelAndOcStatusCard';

interface PhoneBankAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
}

type MBankTab =
  | 'pulpit'
  | 'platnosci'
  | 'weryfikacja'
  | 'produkty'
  | 'finanse'
  | 'uslugi'
  | 'mbiznes';
type PaymentMode = 'transfer' | 'own' | 'blik' | 'repay' | 'rent';

const CAT_LABELS: Record<TransactionCategory, string> = {
  allowance: 'wsparcie rodzinne',
  salary: 'wynagrodzenie',
  family_loan: 'pożyczki rodzinne',
  bank_loan: 'raty i kredyty',
  trading: 'inwestycje i giełda',
  casino: 'rozrywka i kasyno',
  living: 'codzienne wydatki',
  education: 'edukacja',
  car: 'auto i motoryzacja',
  phone: 'elektronika',
  atm: 'bankomat i wpłatomat',
  business: 'firma i mBiznes',
  event: 'inne operacje',
};

function splitPLNParts(amount: number): { whole: string; decimals: string } {
  const abs = Math.abs(amount);
  const fixed = abs.toFixed(2);
  const [intPart, decPart] = fixed.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return {
    whole: (amount < 0 ? '-' : '') + formattedInt,
    decimals: `,${decPart}`,
  };
}

function formatDayMonth(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}`;
}

function getPreviousMonthCutoff(isoDate: string): {
  prevMonthPrefix: string;
  prevLabel: string;
  dayNum: number;
} {
  const [yStr, mStr, dStr] = isoDate.split('-');
  let y = Number(yStr) || 2026;
  let m = Number(mStr) || 1;
  const d = Number(dStr) || 1;
  m -= 1;
  if (m < 1) {
    m = 12;
    y -= 1;
  }
  const mm = String(m).padStart(2, '0');
  const dd = String(Math.min(d, 28)).padStart(2, '0');
  return {
    prevMonthPrefix: `${y}-${mm}`,
    prevLabel: `${dd}.${mm}`,
    dayNum: d,
  };
}

function generateSixDigitBlik(): string {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    const num = 100000 + (arr[0] % 900000);
    const s = String(num);
    return `${s.slice(0, 3)} ${s.slice(3)}`;
  }
  const num = 100000 + Math.floor(Math.random() * 900000);
  const s = String(num);
  return `${s.slice(0, 3)} ${s.slice(3)}`;
}

/** Signature colorful mBank silhouette avatar from the mobile app header */
const MBankProfileAvatar: React.FC = () => (
  <svg viewBox="0 0 36 36" className="h-8 w-8 shrink-0" aria-hidden="true">
    <defs>
      <clipPath id="mbank-person-clip">
        <circle cx="18" cy="11.5" r="5.5" />
        <path d="M7.5 31c0-6.2 4.7-10.5 10.5-10.5S28.5 24.8 28.5 31v1H7.5v-1z" />
      </clipPath>
    </defs>
    <g clipPath="url(#mbank-person-clip)">
      <rect x="6" y="4" width="6" height="29" fill="#ae0018" />
      <rect x="12" y="4" width="6" height="29" fill="#e30613" />
      <rect x="18" y="4" width="6" height="29" fill="#f59e0b" />
      <rect x="24" y="4" width="7" height="29" fill="#008520" />
    </g>
  </svg>
);

/** Signature mBank colorful house icon for active 'pulpit' bottom tab */
const MBankHouseIcon: React.FC<{ active: boolean }> = ({ active }) =>
  active ? (
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
      <defs>
        <clipPath id="mbank-house-clip">
          <path d="M12 3L3 10.5V21h6.5v-6h5v6H21V10.5L12 3z" />
        </clipPath>
      </defs>
      <g clipPath="url(#mbank-house-clip)">
        <rect x="2" y="2" width="6.5" height="20" fill="#e30613" />
        <rect x="8.5" y="2" width="5.5" height="20" fill="#f59e0b" />
        <rect x="14" y="2" width="8" height="20" fill="#008520" />
      </g>
    </svg>
  ) : (
    <svg
      viewBox="0 0 24 24"
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5z" />
    </svg>
  );

/** Authentic stylized BLIK circular emblem */
const BlikGlyph: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'md' }) => (
  <svg
    viewBox="0 0 32 32"
    className={size === 'sm' ? 'w-4 h-4' : 'w-6 h-6'}
    aria-hidden="true"
  >
    <path
      d="M11 7v16.5M11 17.5a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0"
      fill="none"
      stroke="#ffffff"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <circle cx="17.2" cy="11.2" r="2.2" fill="#e61e50" />
  </svg>
);

export const PhoneBankApp: React.FC<PhoneBankAppProps> = ({ save, onUpdateSave }) => {
  const [activeTab, setActiveTab] = useState<MBankTab>('pulpit');
  const [amlInitialSection, setAmlInitialSection] = useState<
    'kontrola' | 'wplata' | 'dokumenty' | 'korespondencja'
  >('kontrola');
  const [accountSlide, setAccountSlide] = useState<0 | 1 | 2>(0);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('transfer');
  const [copiedIban, setCopiedIban] = useState(false);
  const [copiedBlik, setCopiedBlik] = useState(false);

  const amlState = useMemo(() => getBankAmlState(save), [save]);
  const amlDisplayStatus = useMemo(() => getCurrentBankAmlDisplayStatus(save), [save]);
  const unreadAmlCount = useMemo(() => getUnreadBankAmlCount(save), [save]);

  const openAmlSection = (
    section: 'kontrola' | 'wplata' | 'dokumenty' | 'korespondencja' = 'kontrola'
  ) => {
    setAmlInitialSection(section);
    setShowMessagesDrawer(false);
    setActiveTab('weryfikacja');
  };

  // Payment & Transfer inputs
  const [recipient, setRecipient] = useState('');
  const [transferTitle, setTransferTitle] = useState('Przelew środków');
  const [transferAmount, setTransferAmount] = useState('100');
  const [savingsAmt, setSavingsAmt] = useState('200');
  const [blikPhone, setBlikPhone] = useState('+48 601 234 510');
  const [blikAmount, setBlikAmount] = useState('50');
  const [blikTitle, setBlikTitle] = useState('Przelew na telefon BLIK');

  // Loan calculator state inside mBank Pożyczki
  const [selectedLoanProdId, setSelectedLoanProdId] = useState<BankLoanProductId>('cash_standard');
  const [bankLoanAmount, setBankLoanAmount] = useState<number>(10000);
  const [bankLoanMonths, setBankLoanMonths] = useState<number>(12);

  // Live 6-digit BLIK generator with 120s timer
  const [blikCode, setBlikCode] = useState<string>(() => generateSixDigitBlik());
  const [blikSecondsLeft, setBlikSecondsLeft] = useState<number>(120);

  // Feedback banner
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Stwórz mBiznes form state inside mBank phone app
  const [bizName, setBizName] = useState<string>(
    save.business?.companyName || `${(save.playerName || 'Moja').split(' ')[0]} Firma`
  );
  const [bizLegalForm, setBizLegalForm] = useState<BusinessLegalForm>(
    save.business?.legalForm || 'jdg'
  );
  const [bizTaxForm, setBizTaxForm] = useState<BusinessTaxForm>(
    save.business?.taxForm || 'skala_12'
  );
  const [bizIndustryId, setBizIndustryId] = useState<BusinessIndustryId>(
    save.business?.primaryIndustryId || 'cattle_farm'
  );
  const [bizDescription, setBizDescription] = useState<string>(
    save.business?.activityDescription || ''
  );
  const [bizTransferAmt, setBizTransferAmt] = useState<string>('2500');

  // History search & filters inside Finanse
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | 'in' | 'out'>('all');
  const [showMessagesDrawer, setShowMessagesDrawer] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setBlikSecondsLeft((prev) => {
        if (prev <= 1) {
          setBlikCode(generateSixDigitBlik());
          return 120;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const bankDebt = getTotalBankDebt(save);
  const famDebt = getTotalFamilyDebt(save);
  const activeBankLoans = save.bankLoans.filter((l) => l.status !== 'paid');
  const activeFamLoans = save.familyLoans.filter((l) => !l.repaid);

  const bankBalance = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const blockInfo = isBankAccountBlocked(save);
  const playerAgeYears = getExactAge(save.birthDate, save.currentDate).years;
  const activeJob = JOBS_CATALOG.find((j) => j.id === save.currentJobId);
  const hasEtatJob = activeJob?.category === 'etat' && !hasCriminalConviction(save);

  const loanCapacity = useMemo(() => getLoanCreditCapacity(save), [save]);
  const bankingState = useMemo(() => getBankingState(save), [save]);
  const bik100 = useMemo(() => getBikScore0to100(save), [save]);
  const bikTier = useMemo(() => getBikTierLabel(bik100), [bik100]);
  const bizCredit = useMemo(() => computeBusinessCreditProfile(save), [save]);

  const selectedLoanProd = useMemo(() => getBankOfferById(selectedLoanProdId), [selectedLoanProdId]);
  const activeBankLoanTerm = selectedLoanProd.termOptions.includes(bankLoanMonths)
    ? bankLoanMonths
    : selectedLoanProd.termOptions[0];
  const clampedBankLoanAmount = Math.max(
    selectedLoanProd.minAmount,
    Math.min(selectedLoanProd.maxAmount, bankLoanAmount)
  );
  const phoneSimulation = useMemo(
    () =>
      simulateCreditApplication(save, {
        offerId: selectedLoanProd.id,
        amount: clampedBankLoanAmount,
        termMonths: activeBankLoanTerm,
      }),
    [save, selectedLoanProd.id, clampedBankLoanAmount, activeBankLoanTerm]
  );

  const handleSelectLoanProd = (id: BankLoanProductId) => {
    const nextProd = getBankOfferById(id);
    setSelectedLoanProdId(id);
    const defaultAmt = Math.min(
      nextProd.maxAmount,
      Math.max(nextProd.minAmount, Math.round((nextProd.minAmount * 2) / 500) * 500)
    );
    setBankLoanAmount(defaultAmt);
    setBankLoanMonths(nextProd.termOptions[0]);
  };

  const handleTakeBankLoan = (
    productId: BankLoanProductId,
    amount: number,
    months: number
  ) => {
    const res = executeCreditApplication(save, {
      offerId: productId,
      amount,
      termMonths: months,
    });
    onUpdateSave(res.nextState);
    setNotice({
      ok: res.approved,
      text: res.message,
    });
  };

  // Upcoming installment reserve to differentiate dostępne vs wolne środki realistically
  const upcomingReserve = useMemo(() => {
    const sum = activeBankLoans.reduce((acc, l) => acc + l.monthlyInstallment, 0);
    return Math.min(bankBalance, Math.round(sum * 100) / 100);
  }, [activeBankLoans, bankBalance]);
  const freeFunds = Math.max(0, Math.round((bankBalance - upcomingReserve) * 100) / 100);

  // Dynamic spending analytics ("Twoje finanse") computed from real SaveGame transactions
  const financeAnalytics = useMemo(() => {
    const curPrefix = save.currentDate.slice(0, 7); // YYYY-MM
    const curDay = Number(save.currentDate.slice(8, 10)) || 1;
    const { prevMonthPrefix, prevLabel, dayNum } = getPreviousMonthCutoff(save.currentDate);

    let currentMonthSpent = 0;
    let prevMonthSpent = 0;
    const categoryTotals: Partial<Record<TransactionCategory, number>> = {};
    let totalCategorized = 0;

    for (const tx of save.transactions) {
      if (tx.amount >= 0) continue;
      const spent = Math.abs(tx.amount);
      const txPrefix = tx.date.slice(0, 7);
      const txDay = Number(tx.date.slice(8, 10)) || 1;

      if (txPrefix === curPrefix && txDay <= curDay) {
        currentMonthSpent += spent;
        categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + spent;
        totalCategorized += spent;
      } else if (txPrefix === prevMonthPrefix && txDay <= dayNum) {
        prevMonthSpent += spent;
      }
    }

    // Fallback to all historical outgoing transactions if current month has 0 expenses yet
    if (totalCategorized === 0) {
      for (const tx of save.transactions) {
        if (tx.amount >= 0) continue;
        const spent = Math.abs(tx.amount);
        categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + spent;
        totalCategorized += spent;
      }
    }

    const sortedCats = (
      Object.entries(categoryTotals) as Array<[TransactionCategory, number]>
    ).sort((a, b) => b[1] - a[1]);

    const topCatEntry = sortedCats[0];
    const topCategoryKey: TransactionCategory = topCatEntry ? topCatEntry[0] : 'living';
    const topCategoryLabel = CAT_LABELS[topCategoryKey] || 'codzienne wydatki';
    const topCategoryPct =
      topCatEntry && totalCategorized > 0
        ? Math.max(1, Math.min(100, Math.round((topCatEntry[1] / totalCategorized) * 100)))
        : 0;

    const isLessOrEqual = currentMonthSpent <= prevMonthSpent;
    const maxBar = Math.max(currentMonthSpent, prevMonthSpent, 1);

    return {
      curLabel: formatDayMonth(save.currentDate),
      prevLabel,
      currentMonthSpent: Math.round(currentMonthSpent * 100) / 100,
      prevMonthSpent: Math.round(prevMonthSpent * 100) / 100,
      isLessOrEqual,
      prevBarPct: Math.max(prevMonthSpent > 0 ? 18 : 6, Math.round((prevMonthSpent / maxBar) * 100)),
      curBarPct: Math.max(currentMonthSpent > 0 ? 18 : 6, Math.round((currentMonthSpent / maxBar) * 100)),
      topCategoryLabel,
      topCategoryPct,
      sortedCats,
      totalCategorized: Math.round(totalCategorized * 100) / 100,
    };
  }, [save.currentDate, save.transactions]);

  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return save.transactions.filter((tx) => {
      if (catFilter === 'in' && tx.amount < 0) return false;
      if (catFilter === 'out' && tx.amount >= 0) return false;
      if (q && !`${tx.title} ${tx.counterparty}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [save.transactions, search, catFilter]);

  const handleCopyIban = () => {
    navigator.clipboard?.writeText(save.iban.replace(/\s+/g, ''));
    setCopiedIban(true);
    window.setTimeout(() => setCopiedIban(false), 1600);
  };

  const handleCopyBlik = () => {
    navigator.clipboard?.writeText(blikCode.replace(/\s+/g, ''));
    setCopiedBlik(true);
    window.setTimeout(() => setCopiedBlik(false), 1600);
  };

  const handleRefreshBlik = () => {
    setBlikCode(generateSixDigitBlik());
    setBlikSecondsLeft(120);
  };

  const handleSavingsMove = (dir: 'to_savings' | 'to_checking') => {
    const num = Number(savingsAmt.replace(',', '.'));
    if (!Number.isFinite(num) || num <= 0) {
      setNotice({ ok: false, text: 'Wpisz poprawną kwotę przelewu własnego.' });
      return;
    }
    const res = transferSavings(save, num, dir);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Przelew własny zrealizowany.' });
  };

  const handleSendTransfer = (method: 'transfer' | 'blik') => {
    const rawAmt = method === 'blik' ? blikAmount : transferAmount;
    const num = Number(rawAmt.replace(',', '.'));
    const targetName = method === 'blik' ? blikPhone : recipient;
    const title = method === 'blik' ? blikTitle : transferTitle;

    const res = sendBankTransfer(save, targetName, title, num, method);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Przelew wysłany.' });
    if (method === 'transfer') {
      setRecipient('');
    }
  };

  const handleRepayFamily = (loanId: string) => {
    const res = repayFamilyLoan(save, loanId);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Spłacono pożyczkę rodzinną.' });
  };

  const handleRepayBank = (loanId: string, full: boolean) => {
    const res = repayBankLoanManual(save, loanId, full);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Spłacono ratę kredytu.' });
  };

  const openPaymentView = (mode: PaymentMode) => {
    setPaymentMode(mode);
    setActiveTab('platnosci');
    setNotice(null);
  };

  const balParts = splitPLNParts(bankBalance);
  const savParts = splitPLNParts(save.savingsBalance || 0);
  const debtParts = splitPLNParts(bankDebt + famDebt);

  // SVG Donut ring geometry
  const donutRadius = 22;
  const donutCirc = 2 * Math.PI * donutRadius;
  const donutOffset = donutCirc * (1 - financeAnalytics.topCategoryPct / 100);

  return (
    <div className="flex flex-col h-full bg-[#f4f5f7] dark:bg-[#0B1120] text-[#111827] dark:text-slate-100 select-none">
      {/* SIGNATURE mBANK MULTI-COLOR TOP STRIPE */}
      <div className="bg-[#e30613] pt-2 shrink-0">
        <div className="h-2.5 flex w-full">
          <div className="w-[24%] bg-[#e30613]" />
          <div className="w-[2%] bg-[#18181b]" />
          <div className="w-[26%] bg-[#f59e0b]" />
          <div className="w-[18%] bg-[#ae0018]" />
          <div className="w-[3%] bg-[#0070ba]" />
          <div className="w-[27%] bg-[#008520]" />
        </div>

        {/* Rounded App Header Sheet */}
        <div className="rounded-t-[16px] bg-white dark:bg-[#111827] px-3.5 pt-2.5 pb-2.5 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <MBankProfileAvatar />
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wide text-slate-900 dark:text-slate-100 uppercase truncate">
                {save.playerName || 'GRACZ'}
              </p>
              <p className="text-[11px] font-medium text-[#0066b3] dark:text-sky-400 leading-tight">
                profil indywidualny
              </p>
            </div>
          </div>

          {/* Working Top-Right Action Icons (Search, Settings, Messages) */}
          <div className="flex items-center gap-1 shrink-0 text-[#0066b3] dark:text-sky-400">
            <button
              type="button"
              onClick={() => {
                setShowMessagesDrawer(false);
                setActiveTab('finanse');
              }}
              className="h-8 w-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              title="Szukaj w historii operacji"
            >
              <Search className="w-4 h-4 stroke-[1.75]" />
            </button>
            <button
              type="button"
              onClick={() => {
                setShowMessagesDrawer(false);
                setActiveTab('uslugi');
              }}
              className="h-8 w-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              title="Ustawienia, IBAN i BIK"
            >
              <Settings className="w-4 h-4 stroke-[1.75]" />
            </button>
            <button
              type="button"
              onClick={() => setShowMessagesDrawer((v) => !v)}
              className={`relative h-8 w-8 rounded-full flex items-center justify-center cursor-pointer ${
                showMessagesDrawer
                  ? 'bg-blue-50 dark:bg-sky-950/60 text-[#ae0018] dark:text-rose-400'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Powiadomienia bankowe i AML"
            >
              <MessageSquare className="w-4 h-4 stroke-[1.75]" />
              {unreadAmlCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#e30613] text-[9px] font-bold text-white flex items-center justify-center">
                  {unreadAmlCount > 9 ? '9+' : unreadAmlCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* SCROLLABLE MAIN CONTENT */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3.5">
        {/* Optional Notifications Banner Drawer */}
        <AnimatedNoticeBanner show={showMessagesDrawer} bannerKey="mbank-messages-drawer">
          <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                Wiadomości mBank
              </span>
              <button
                type="button"
                onClick={() => setShowMessagesDrawer(false)}
                className="text-[11px] font-medium text-[#0066b3] dark:text-sky-400 hover:underline cursor-pointer"
              >
                Zamknij
              </button>
            </div>
            {amlState.correspondence.length > 0 && (
              <div className="rounded-lg bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 p-2 space-y-1">
                <p className="text-[11px] font-bold text-amber-900 dark:text-amber-200">
                  {amlState.correspondence[0].subject}
                </p>
                <p className="text-[10px] text-amber-800 dark:text-amber-300 line-clamp-2">
                  {amlState.correspondence[0].body}
                </p>
                <button
                  type="button"
                  onClick={() => openAmlSection('korespondencja')}
                  className="text-[10px] font-bold text-[#ae0018] dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Otwórz korespondencję i dokumenty →
                </button>
              </div>
            )}
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {save.events.slice(0, 4).map((ev) => (
                <div key={ev.id} className="py-1.5 text-[11px]">
                  <p className="font-medium text-slate-800 dark:text-slate-200">{ev.title}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    {formatShortDatePL(ev.date)}
                  </p>
                </div>
              ))}
              {save.events.length === 0 && amlState.correspondence.length === 0 && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 py-1">
                  Brak nowych wiadomości.
                </p>
              )}
            </div>
          </div>
        </AnimatedNoticeBanner>

        {/* Validation / Action Feedback Banner */}
        <AnimatedNoticeBanner
          show={Boolean(notice)}
          bannerKey={notice ? `${notice.ok}-${notice.text}` : 'none'}
        >
          {notice && (
            <div
              className={`rounded-xl border px-3 py-2 text-xs flex items-center justify-between gap-2 ${
                notice.ok
                  ? 'border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                  : 'border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200'
              }`}
            >
              <span>{notice.text}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-[10px] font-semibold opacity-70 hover:opacity-100 cursor-pointer shrink-0"
              >
                OK
              </button>
            </div>
          )}
        </AnimatedNoticeBanner>

        {/* Bank Account Freeze / Tax Audit Alert Banner */}
        <AnimatedNoticeBanner show={blockInfo.blocked} bannerKey="mbank-block-alert">
          <div className="rounded-xl border border-rose-500/60 bg-rose-950/90 text-rose-100 p-3 space-y-1 shadow-md">
            <p className="text-xs font-extrabold text-rose-300">
              🔒 Konto tymczasowo zablokowane przez Departament Bezpieczeństwa mBanku i Urząd Skarbowy
              {blockInfo.untilDate ? ` (do ${formatShortDatePL(blockInfo.untilDate)})` : ''}
            </p>
            <p className="text-[11px] text-rose-200/90 leading-snug">
              {blockInfo.reason ||
                'Wykryto podejrzane wpłaty gotówkowe we wpłatomacie bez udokumentowanego źródła dochodu. Sprawa przekazana policji.'}
            </p>
          </div>
        </AnimatedNoticeBanner>

        <AnimatedViewTransition viewKey={activeTab} className="space-y-3.5">

        {/* ==================== WERYFIKACJA FINANSOWA (AML & WPŁATA GOTÓWKI) ==================== */}
        {activeTab === 'weryfikacja' && (
          <PhoneBankAmlTab
            save={save}
            onUpdateSave={onUpdateSave}
            initialSection={amlInitialSection}
          />
        )}

        {/* ==================== 1. PULPIT (Exact screenshot layout) ==================== */}
        {activeTab === 'pulpit' && (
          <>
            {/* Active AML Push / Verification Alert Banner */}
            {(amlState.activeCase ||
              amlState.refusedCashToClaimPln > 0 ||
              amlState.cooperationTerminated ||
              unreadAmlCount > 0) && (
              <button
                type="button"
                onClick={() => openAmlSection('kontrola')}
                className="w-full text-left rounded-xl border border-amber-300 dark:border-amber-700/80 bg-amber-50/95 dark:bg-amber-950/40 p-3 space-y-1 shadow-xs hover:border-amber-400 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-[#ae0018] dark:text-rose-400 shrink-0" />
                    Weryfikacja finansowa: {BANK_AML_STATUS_LABELS[amlDisplayStatus]}
                  </span>
                  <span className="text-[10px] font-bold text-[#ae0018] dark:text-rose-400 shrink-0">
                    Otwórz →
                  </span>
                </div>
                <p className="text-[11px] text-amber-900/90 dark:text-amber-300/90 leading-snug">
                  {amlState.cooperationTerminated
                    ? 'Umowa rachunku została wypowiedziana — odwiedź Oddział mBank.'
                    : amlState.refusedCashToClaimPln > 0
                    ? `Masz ${formatPLN(amlState.refusedCashToClaimPln)} gotówki do odbioru z nieprzyjętej wpłaty.`
                    : amlState.activeCase
                    ? `Sprawa ${amlState.activeCase.caseNumber} (${formatPLN(amlState.activeCase.amountPln)}). Kliknij, aby dostarczyć dokumenty lub sprawdzić status.`
                    : 'Nowa wiadomość z Działu Bezpieczeństwa Finansowego i AML.'}
                </p>
              </button>
            )}

            {/* Account Card Carousel with peeking edge */}
            <div className="space-y-2.5">
              <div className="relative flex items-stretch gap-2 overflow-hidden">
                {/* Active Account Card */}
                <div className="flex-1 rounded-xl bg-white dark:bg-[#111827] p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.06)] border border-slate-100 dark:border-slate-800">
                  <AnimatedViewTransition viewKey={`slide-${accountSlide}`} className="space-y-2.5">
                  {accountSlide === 0 && (
                    <>
                      <div className="space-y-0.5">
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">
                          dostępne środki
                        </p>
                        <p className="font-sans text-[22px] font-bold tracking-tight text-slate-950 dark:text-white tabular-nums leading-tight">
                          {balParts.whole}
                          <span className="text-[14px] font-semibold">
                            {balParts.decimals} PLN
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 tabular-nums pt-0.5">
                          wolne środki:{' '}
                          <strong className="font-semibold text-slate-900 dark:text-slate-100">
                            {formatPLN(freeFunds).replace(' zł', '')} PLN
                          </strong>
                          {amlState.heldFundsPln > 0 && (
                            <span className="text-amber-700 dark:text-amber-400">
                              {' '}
                              · wstrzymane: {formatPLN(amlState.heldFundsPln)}
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => openPaymentView('transfer')}
                          className="rounded-full bg-[#ae0018] hover:bg-[#910014] text-white px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          przelej
                        </button>
                        <button
                          type="button"
                          onClick={() => openAmlSection('wplata')}
                          className="rounded-full bg-[#008520] hover:bg-emerald-700 text-white px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          wpłać gotówkę
                        </button>
                        <button
                          type="button"
                          onClick={() => openPaymentView('own')}
                          className="rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-[#ae0018]/40 text-[#ae0018] dark:text-rose-400 px-3.5 py-1.5 text-xs font-semibold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
                        >
                          na własne
                        </button>
                      </div>
                    </>
                  )}

                  {accountSlide === 1 && (
                    <>
                      <div className="space-y-0.5">
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">
                          Konto Oszczędnościowe (4,5%)
                        </p>
                        <p className="font-sans text-[22px] font-bold tracking-tight text-slate-950 dark:text-white tabular-nums leading-tight">
                          {savParts.whole}
                          <span className="text-[14px] font-semibold">
                            {savParts.decimals} PLN
                          </span>
                        </p>
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400 pt-0.5">
                          odsetki naliczane 1. dnia miesiąca
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => openPaymentView('own')}
                          className="rounded-full bg-[#ae0018] hover:bg-[#910014] text-white px-5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          wpłać / wypłać
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('produkty')}
                          className="rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#ae0018] dark:text-rose-400 px-4 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          szczegóły
                        </button>
                      </div>
                    </>
                  )}

                  {accountSlide === 2 && (
                    <>
                      <div className="space-y-0.5">
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">
                          kredyty i zobowiązania
                        </p>
                        <p className="font-sans text-[22px] font-bold tracking-tight text-slate-950 dark:text-white tabular-nums leading-tight">
                          {debtParts.whole}
                          <span className="text-[14px] font-semibold">
                            {debtParts.decimals} PLN
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 pt-0.5 tabular-nums">
                          scoring BIK:{' '}
                          <strong className="font-semibold text-slate-900 dark:text-slate-100">
                            {bik100}/100 pkt
                          </strong>{' '}
                          ({save.creditScore}/850)
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => openPaymentView('repay')}
                          className="rounded-full bg-[#ae0018] hover:bg-[#910014] text-white px-5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          spłać ratę
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('produkty')}
                          className="rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#ae0018] dark:text-rose-400 px-4 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          produkty
                        </button>
                      </div>
                    </>
                  )}
                  </AnimatedViewTransition>
                </div>

                {/* Peeking Next Card Affordance (matches right-edge peek in screenshot) */}
                <button
                  type="button"
                  onClick={() => setAccountSlide(((accountSlide + 1) % 3) as 0 | 1 | 2)}
                  aria-label="Następny rachunek"
                  className="w-5 shrink-0 rounded-l-xl bg-white dark:bg-[#111827] border border-r-0 border-slate-100 dark:border-slate-800 shadow-[0_2px_10px_rgba(15,23,42,0.05)] flex flex-col justify-between py-4 pl-1.5 overflow-hidden hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <span className="text-[10px] font-bold text-slate-400 leading-none">
                    0
                  </span>
                  <span className="h-5 w-4 rounded-l-full bg-[#ae0018]" />
                </button>
              </div>

              {/* Carousel Pagination Indicator (— · ·) */}
              <div className="flex items-center justify-center gap-1.5">
                {([0, 1, 2] as const).map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAccountSlide(idx)}
                    aria-label={`Karta rachunku ${idx + 1}`}
                    className={`h-1 rounded-full transition-all cursor-pointer ${
                      accountSlide === idx
                        ? 'w-5 bg-[#0066b3] dark:bg-sky-400'
                        : 'w-1.5 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400 dark:hover:bg-slate-600'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Wynajem mieszkania — Czynsz i auto-przelewy */}
            {(() => {
              const rentStatus = getHousingRentStatus(save);
              if (!rentStatus.isRenting) return null;
              const isUrgent = !rentStatus.isPaidThisMonth && (rentStatus.evictionWarnings > 0 || rentStatus.daysUntilDue <= 5);
              return (
                <div
                  className={`rounded-xl bg-white dark:bg-[#111827] border p-3 shadow-xs space-y-2 ${
                    isUrgent
                      ? 'border-rose-300 dark:border-rose-700'
                      : rentStatus.isPaidThisMonth
                        ? 'border-emerald-200 dark:border-emerald-800/70'
                        : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                        <Home className="w-4 h-4 text-[#ae0018] shrink-0" />
                        <span className="truncate">Czynsz · {rentStatus.propertyShortName}</span>
                      </div>
                      <p className="text-[11px] font-mono font-bold text-slate-800 dark:text-slate-100 mt-0.5 tabular-nums">
                        {formatPLN(rentStatus.monthlyRentPln)} / mies.{' '}
                        <span className={`font-sans text-[10px] font-semibold ${rentStatus.autoPayEnabled ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                          · {rentStatus.autoPayEnabled ? 'Auto-przelew WŁ' : 'Płatność ręczna'}
                        </span>
                      </p>
                      <p className="text-[10.5px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                        {rentStatus.isPaidThisMonth ? (
                          <>
                            Opłacono za {rentStatus.currentMonthKey}
                            {rentStatus.paidAheadMonths.length > 0
                              ? ` (+${rentStatus.paidAheadMonths.length} mies. z góry)`
                              : ''}
                            {' · '}Następny termin: do <strong className="font-mono text-slate-800 dark:text-slate-200">{formatShortDatePL(rentStatus.dueDateISO)}</strong>
                          </>
                        ) : (
                          <>Termin wpłaty: do <strong className={`font-mono ${isUrgent ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>{formatShortDatePL(rentStatus.dueDateISO)}</strong> ({rentStatus.daysUntilDue === 0 ? 'dziś!' : `za ${rentStatus.daysUntilDue} dni`})</>
                        )}
                      </p>
                      {rentStatus.evictionWarnings > 0 && (
                        <p className="text-[10px] font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                          Ostrzeżenie przed eksmisją: {rentStatus.evictionWarnings}/2
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => openPaymentView('rent')}
                      className="rounded-full bg-[#ae0018] hover:bg-[#910014] px-3 py-1.5 text-[10px] font-bold text-white shrink-0 cursor-pointer"
                    >
                      {rentStatus.isPaidThisMonth ? 'Kolejny mies.' : 'Opłać'}
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* mBank mBiznes — Stwórz firmę / Konto Firmowe */}
            {(() => {
              const oblSum = getBusinessObligationsSummary(save.business);
              return (
                <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3 shadow-xs space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                        <Building2 className="w-4 h-4 text-[#008520] shrink-0" />
                        <span className="truncate">
                          {save.business?.status === 'active'
                            ? `mBiznes · ${save.business.companyName}`
                            : save.business?.status === 'pending_branch_signing'
                              ? `mBiznes · Podpisz w placówce`
                              : 'Stwórz mBiznes — Załóż firmę'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                        {save.business?.status === 'active'
                          ? `Saldo firmy: ${formatPLN(save.business.businessBalance || 0)} · Tereny: ${save.business.ownedPlots.length}/10`
                          : save.business?.status === 'pending_branch_signing'
                            ? `Wniosek ${save.business.applicationRef} — podpisano ${MBIZNES_BRANCH_DOCUMENTS.filter((d) => Boolean(save.business?.signedDocuments?.[d.id])).length}/7 dok. Odwiedź Oddział mBank na mapie.`
                            : 'Załóż JDG lub Sp. z o.o. przez mBank, podpisz 7 dokumentów w placówce i kup jeden z 10 terenów na mapie.'}
                      </p>
                      {save.business?.activeCrisis && (
                        <div className="mt-1 inline-flex items-center gap-1 rounded-md bg-rose-100 dark:bg-rose-950/70 border border-rose-400 dark:border-rose-700 px-1.5 py-0.5 text-[10px] font-bold text-rose-800 dark:text-rose-200 mr-1">
                          <Flame className="w-3 h-3 shrink-0" />
                          <span>
                            KRYZYS: {save.business.activeCrisis.categoryLabel} ({save.business.activeCrisis.daysLeft} d)
                          </span>
                        </div>
                      )}
                      {(oblSum.unpaidCount > 0 || oblSum.closedPlotsCount > 0) && (
                        <div className="mt-1 inline-flex items-center gap-1 rounded-md bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-700 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span>
                            {oblSum.closedPlotsCount > 0
                              ? `Zaplombowane lokale: ${oblSum.closedPlotsCount} · `
                              : ''}
                            {oblSum.unpaidPayrollTotal > 0
                              ? `Płace: ${formatPLN(oblSum.unpaidPayrollTotal)} · `
                              : ''}
                            Podatki/Kary: {formatPLN(oblSum.unpaidTaxesTotal + oblSum.unpaidFinesTotal)} ({oblSum.unpaidCount})
                          </span>
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setNotice(null);
                        setActiveTab('mbiznes');
                      }}
                      className="shrink-0 rounded-full bg-[#008520] hover:bg-emerald-700 text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                    >
                      {save.business?.status === 'active'
                        ? 'Otwórz'
                        : save.business?.status === 'pending_branch_signing'
                          ? 'Status'
                          : 'Stwórz mBiznes'}
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* 3 Circular Quick Actions: Nowy przelew · Blik · Analiza historii */}
            <div className="grid grid-cols-3 gap-2 py-1 text-center">
              <button
                type="button"
                onClick={() => openPaymentView('transfer')}
                className="flex flex-col items-center gap-1.5 group cursor-pointer"
              >
                <div className="h-12 w-12 rounded-full bg-[#ae0018] text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                  <ArrowLeftRight className="w-5 h-5 stroke-[1.9]" />
                </div>
                <span className="text-[11px] font-medium text-slate-800 dark:text-slate-200 leading-tight">
                  Nowy
                  <br />
                  przelew
                </span>
              </button>

              <button
                type="button"
                onClick={() => openPaymentView('blik')}
                className="flex flex-col items-center gap-1.5 group cursor-pointer"
              >
                <div className="h-12 w-12 rounded-full bg-gradient-to-b from-[#343438] to-[#17171a] text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                  <BlikGlyph />
                </div>
                <span className="text-[11px] font-medium text-slate-800 dark:text-slate-200 leading-tight">
                  Blik
                </span>
              </button>

              <button
                type="button"
                onClick={() => openPaymentView('repay')}
                className="flex flex-col items-center gap-1.5 group cursor-pointer"
              >
                <div className="h-12 w-12 rounded-full bg-[#0070ba] text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                  <CreditCard className="w-5 h-5 stroke-[1.9]" />
                </div>
                <span className="text-[11px] font-medium text-slate-800 dark:text-slate-200 leading-tight">
                  Pożyczki
                  <br />i Kredyty
                </span>
              </button>
            </div>

            {/* Dedicated Pożyczki i Kredyty Quick Card on mBank Dashboard */}
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2 shadow-2xs">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  💳 Kredyty, Pożyczki i Debety
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  BIK: <strong className="font-mono text-slate-800 dark:text-slate-200">{bik100}/100 pkt</strong> · Dług: <strong className="font-mono text-[#ae0018] dark:text-rose-400">{formatPLN(bankDebt)}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => openPaymentView('repay')}
                className="rounded-full bg-[#ae0018] hover:bg-[#910014] text-white px-3.5 py-1.5 text-[11px] font-bold shrink-0 cursor-pointer"
              >
                Wnioskuj / Spłać
              </button>
            </div>

            {/* TWOJE FINANSE (2 analytics cards side by side) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <h3 className="text-[13px] font-semibold text-slate-900 dark:text-white">
                  Twoje finanse
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('finanse')}
                  className="p-1 rounded-full text-[#0066b3] dark:text-sky-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                  title="Szczegóły finansów"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {/* Left Card: Monthly Spending Comparison */}
                <div className="rounded-xl bg-white dark:bg-[#111827] p-3 shadow-[0_2px_8px_rgba(15,23,42,0.05)] border border-slate-100 dark:border-slate-800 flex flex-col justify-between gap-2.5">
                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-600 dark:text-slate-400">
                      wydatki do {financeAnalytics.curLabel}:
                    </p>
                    <p className="font-sans text-[13px] font-bold text-slate-950 dark:text-white tabular-nums">
                      {formatPLN(financeAnalytics.currentMonthSpent).replace(' zł', '')} PLN
                    </p>
                    <p className="text-[10px] leading-snug text-slate-600 dark:text-slate-400">
                      <span
                        className={`font-semibold ${
                          financeAnalytics.isLessOrEqual
                            ? 'text-[#008520] dark:text-emerald-400'
                            : 'text-[#ae0018] dark:text-rose-400'
                        }`}
                      >
                        {financeAnalytics.isLessOrEqual ? 'mniejsze' : 'większe'}
                      </span>{' '}
                      niż w ostatnim miesiącu
                    </p>
                  </div>

                  {/* 2-Bar Mini Comparison Chart */}
                  <div className="space-y-1 pt-1">
                    <div className="h-11 flex items-end justify-around border-b border-slate-200 dark:border-slate-700 px-2">
                      <div
                        className="w-2.5 rounded-t-xs bg-slate-300 dark:bg-slate-700 transition-all"
                        style={{ height: `${financeAnalytics.prevBarPct}%` }}
                      />
                      <div
                        className={`w-2.5 rounded-t-xs transition-all ${
                          financeAnalytics.isLessOrEqual
                            ? 'bg-[#008520]'
                            : 'bg-[#ae0018]'
                        }`}
                        style={{ height: `${financeAnalytics.curBarPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-around text-[9px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>do {financeAnalytics.prevLabel}</span>
                      <span>do {financeAnalytics.curLabel}</span>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setActiveTab('finanse')}
                      className="text-[11px] font-semibold text-[#0066b3] dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      analiza
                    </button>
                  </div>
                </div>

                {/* Right Card: Top Spending Category + Donut Ring */}
                <div className="rounded-xl bg-white dark:bg-[#111827] p-3 shadow-[0_2px_8px_rgba(15,23,42,0.05)] border border-slate-100 dark:border-slate-800 flex flex-col justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-start gap-1.5">
                      <ShoppingCart className="w-3.5 h-3.5 text-[#78be20] shrink-0 mt-0.5" />
                      <p className="text-[11px] font-medium text-slate-900 dark:text-slate-100 leading-tight line-clamp-2">
                        {financeAnalytics.topCategoryLabel}
                      </p>
                    </div>
                    <p className="text-[10px] leading-snug text-slate-600 dark:text-slate-400">
                      w tej kategorii wydajesz{' '}
                      <strong className="font-semibold text-slate-900 dark:text-slate-100">
                        najwięcej
                      </strong>
                    </p>
                  </div>

                  {/* SVG Donut Ring */}
                  <div className="flex items-center justify-center py-0.5">
                    <div className="relative h-14 w-14 flex items-center justify-center">
                      <svg viewBox="0 0 56 56" className="h-14 w-14 -rotate-90">
                        <circle
                          cx="28"
                          cy="28"
                          r={donutRadius}
                          fill="none"
                          className="stroke-slate-200 dark:stroke-slate-700"
                          strokeWidth="5.5"
                        />
                        <circle
                          cx="28"
                          cy="28"
                          r={donutRadius}
                          fill="none"
                          stroke="#78be20"
                          strokeWidth="5.5"
                          strokeDasharray={donutCirc}
                          strokeDashoffset={donutOffset}
                          strokeLinecap="butt"
                        />
                      </svg>
                      <span className="absolute text-[11px] font-bold text-slate-900 dark:text-white tabular-nums">
                        {financeAnalytics.topCategoryPct}%
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setActiveTab('finanse')}
                      className="text-[11px] font-semibold text-[#0066b3] dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      szczegóły
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* OSTATNIE OPERACJE */}
            <div className="space-y-2 pb-1">
              <div className="flex items-center justify-between px-0.5">
                <h3 className="text-[13px] font-semibold text-slate-900 dark:text-white">
                  ostatnie operacje
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('finanse')}
                  className="p-1 rounded-full text-[#0066b3] dark:text-sky-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                  title="Pełna historia operacji"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>

              <AnimatedTransactionList className="rounded-xl bg-white dark:bg-[#111827] border border-slate-100 dark:border-slate-800 shadow-[0_2px_8px_rgba(15,23,42,0.04)] divide-y divide-slate-100 dark:divide-slate-800">
                {save.transactions.slice(0, 6).map((tx, idx) => (
                  <AnimatedTransactionRow
                    key={tx.id}
                    amount={tx.amount}
                    index={idx}
                    className="px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {tx.title}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {formatShortDatePL(tx.date)} · {tx.counterparty}
                      </p>
                      {tx.flaggedSuspicious && (
                        <span className="mt-1 inline-block rounded bg-amber-500/15 border border-amber-500/40 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 dark:text-amber-300">
                          ⚠️ Podejrzana transakcja (Brak udokumentowanego źródła dochodu)
                        </span>
                      )}
                    </div>
                    <span
                      className={`font-sans text-xs font-bold tabular-nums shrink-0 ${
                        tx.amount >= 0
                          ? 'text-[#008520] dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {formatPLN(tx.amount, true)}
                    </span>
                  </AnimatedTransactionRow>
                ))}
              </AnimatedTransactionList>
            </div>
          </>
        )}

        {/* ==================== 2. PŁATNOŚCI (Przelew, Na własne, BLIK, Raty) ==================== */}
        {activeTab === 'platnosci' && (
          <div className="space-y-3">
            {/* Segmented Mode Switcher */}
            <div className="grid grid-cols-5 gap-1 rounded-xl bg-white dark:bg-[#111827] p-1 border border-slate-200 dark:border-slate-800 text-[10.5px] font-semibold">
              {[
                { id: 'transfer' as const, label: 'Przelew' },
                { id: 'own' as const, label: 'Własne' },
                { id: 'blik' as const, label: 'BLIK' },
                { id: 'rent' as const, label: 'Czynsz' },
                { id: 'repay' as const, label: 'Pożyczki' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setPaymentMode(m.id);
                    setNotice(null);
                  }}
                  className={`rounded-lg py-1.5 transition-colors cursor-pointer ${
                    paymentMode === m.id
                      ? 'bg-[#ae0018] text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <AnimatedViewTransition viewKey={paymentMode} className="space-y-3">
            {paymentMode === 'transfer' && (
              <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    Nowy przelew krajowy
                  </h4>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    Dostępne: {formatPLN(bankBalance)}
                  </span>
                </div>

                {/* Quick Recipients */}
                <div className="flex flex-wrap gap-1.5">
                  {['Mama', 'Tata', 'Sklep / Rachunki', 'Znajomy'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRecipient(preset)}
                      className="rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-[#ae0018]/50 px-2.5 py-1 text-[10px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                      Odbiorca
                    </label>
                    <input
                      type="text"
                      value={recipient}
                      onChange={(e) => setRecipient(e.target.value)}
                      placeholder="np. Jan Kowalski lub Mama"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-[#0066b3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                      Tytuł przelewu
                    </label>
                    <input
                      type="text"
                      value={transferTitle}
                      onChange={(e) => setTransferTitle(e.target.value)}
                      placeholder="Tytuł operacji"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-[#0066b3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                      Kwota (PLN)
                    </label>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={transferAmount}
                      onChange={(e) => setTransferAmount(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-xs font-semibold text-slate-900 dark:text-white tabular-nums focus:border-[#0066b3] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleSendTransfer('transfer')}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#ae0018] hover:bg-[#910014] py-2.5 text-xs font-semibold text-white cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Wyślij przelew
                </button>
              </div>
            )}

            {paymentMode === 'own' && (
              <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-[#008520] dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <PiggyBank className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      Przelew na własne · Skarbonka 4,5%
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Natychmiastowy transfer między eKontem a oszczędnościami.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-2.5">
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">eKonto osobiste</p>
                    <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                      {formatPLN(bankBalance)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800/60 p-2.5">
                    <p className="text-[10px] text-emerald-700 dark:text-emerald-300">
                      Oszczędności (4,5%)
                    </p>
                    <p className="font-bold text-[#008520] dark:text-emerald-400 mt-0.5">
                      {formatPLN(save.savingsBalance || 0)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[11px] text-slate-600 dark:text-slate-400">
                    Kwota przelewu (min. 10 zł)
                  </label>
                  <input
                    type="number"
                    min={10}
                    value={savingsAmt}
                    onChange={(e) => setSavingsAmt(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-xs font-semibold text-slate-900 dark:text-white tabular-nums"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[50, 200, 500, 1000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setSavingsAmt(String(v))}
                        className="rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-2.5 py-1 text-[10px] font-mono font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        {v} zł
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleSavingsMove('to_savings')}
                      className="inline-flex items-center justify-center gap-1 rounded-full bg-[#ae0018] hover:bg-[#910014] py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      Wpłać
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSavingsMove('to_checking')}
                      className="inline-flex items-center justify-center gap-1 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 py-2 text-xs font-semibold text-[#ae0018] dark:text-rose-400 cursor-pointer"
                    >
                      <ArrowDownLeft className="w-3.5 h-3.5" />
                      Wypłać
                    </button>
                  </div>
                </div>
              </div>
            )}

            {paymentMode === 'blik' && (
              <div className="space-y-3">
                {/* 6-Digit Live BLIK Code Card */}
                <div className="rounded-xl bg-[#18181b] text-white p-4 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <BlikGlyph size="sm" />
                      <span className="text-xs font-bold tracking-wide">Kod BLIK</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                      Ważny: {blikSecondsLeft} s
                    </span>
                  </div>

                  <div className="text-center py-1">
                    <p className="font-mono text-3xl font-bold tracking-[0.22em] text-white tabular-nums">
                      {blikCode}
                    </p>
                  </div>

                  {/* Countdown Progress Bar */}
                  <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-[#e61e50] transition-all duration-500"
                      style={{ width: `${(blikSecondsLeft / 120) * 100}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleCopyBlik}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white text-slate-950 hover:bg-slate-100 py-2 text-xs font-bold cursor-pointer"
                    >
                      {copiedBlik ? <Check className="w-3.5 h-3.5 text-[#008520]" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedBlik ? 'Skopiowano' : 'Kopiuj kod'}
                    </button>
                    <button
                      type="button"
                      onClick={handleRefreshBlik}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white py-2 text-xs font-semibold cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Nowy kod
                    </button>
                  </div>
                </div>

                {/* BLIK Phone Transfer */}
                <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                    <Smartphone className="w-4 h-4 text-[#e61e50]" />
                    <span>Przelew na telefon BLIK</span>
                  </div>
                  <input
                    type="text"
                    value={blikPhone}
                    onChange={(e) => setBlikPhone(e.target.value)}
                    placeholder="Numer telefonu (+48 ...)"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={1}
                      value={blikAmount}
                      onChange={(e) => setBlikAmount(e.target.value)}
                      placeholder="Kwota"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono text-xs font-semibold text-slate-900 dark:text-white tabular-nums"
                    />
                    <input
                      type="text"
                      value={blikTitle}
                      onChange={(e) => setBlikTitle(e.target.value)}
                      placeholder="Tytuł"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSendTransfer('blik')}
                    className="w-full rounded-full bg-[#18181b] dark:bg-[#e61e50] hover:bg-slate-800 dark:hover:bg-[#cf1745] py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    Wyślij BLIK ({formatPLN(Number(blikAmount) || 0)})
                  </button>
                </div>
              </div>
            )}

            {paymentMode === 'repay' && (
              <div className="space-y-2.5">
                {bankingState.personalOverdraft.active && (
                  <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">
                        Debet na koncie osobistym ({bankingState.personalOverdraft.bankName})
                      </span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                        {formatPLN(Math.max(0, bankingState.personalOverdraft.limitPln - bankingState.personalOverdraft.usedPln))} wolne
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      Limit: {formatPLN(bankingState.personalOverdraft.limitPln)} · Wykorzystano: {formatPLN(bankingState.personalOverdraft.usedPln + bankingState.personalOverdraft.accruedInterestPln)}
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const res = drawFromOverdraft(save, 'personal', 500);
                          setNotice({ ok: !res.error, text: res.error || res.message || '' });
                          if (!res.error) onUpdateSave(res.nextState);
                        }}
                        className="rounded-full border border-slate-300 dark:border-slate-700 px-3 py-1 text-[10px] font-semibold cursor-pointer"
                      >
                        Wypłać +500 zł
                      </button>
                      {bankingState.personalOverdraft.usedPln + bankingState.personalOverdraft.accruedInterestPln > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const owed = bankingState.personalOverdraft.usedPln + bankingState.personalOverdraft.accruedInterestPln;
                            const res = repayOverdraft(save, 'personal', owed);
                            setNotice({ ok: !res.error, text: res.error || res.message || '' });
                            if (!res.error) onUpdateSave(res.nextState);
                          }}
                          className="rounded-full bg-[#008520] text-white px-3 py-1 text-[10px] font-semibold cursor-pointer"
                        >
                          Spłać całość
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Aktywne kredyty i pożyczki ({activeBankLoans.length})
                  </p>
                  {activeBankLoans.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Brak aktywnych kredytów.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {activeBankLoans.map((l) => (
                        <div key={l.id} className="py-2 first:pt-0 last:pb-0 space-y-1.5">
                          <div className="flex justify-between text-xs font-medium">
                            <span className="truncate pr-2 text-slate-900 dark:text-slate-100">
                              {l.name}
                            </span>
                            <span className="font-mono font-bold text-[#ae0018] dark:text-rose-400 tabular-nums">
                              {formatPLN(l.remainingBalance + l.penaltyAccrued)}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                            {l.lender} · Rata: {formatPLN(l.monthlyInstallment)} · Do: {formatShortDatePL(l.nextDueDate)}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleRepayBank(l.id, false)}
                              className="rounded-full bg-[#ae0018] text-white px-2.5 py-1 text-[10px] font-semibold cursor-pointer"
                            >
                              Spłać ratę
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = makeEarlyLoanRepayment(save, l.id, {
                                  mode: 'partial',
                                  customAmount: 500,
                                  recalculateMode: 'lower_installment',
                                });
                                setNotice({ ok: !res.error, text: res.error || res.message || '' });
                                if (!res.error) onUpdateSave(res.nextState);
                              }}
                              className="rounded-full border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 px-2.5 py-1 text-[10px] font-semibold cursor-pointer"
                            >
                              Nadpłać 500 zł
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRepayBank(l.id, true)}
                              className="rounded-full border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 px-2.5 py-1 text-[10px] font-semibold cursor-pointer"
                            >
                              Spłać całość
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Pożyczki rodzinne ({activeFamLoans.length})
                  </p>
                  {activeFamLoans.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Brak długów rodzinnych.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {activeFamLoans.map((l) => (
                        <div
                          key={l.id}
                          className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-medium truncate text-slate-900 dark:text-slate-100">
                              {l.lender} ({l.reason})
                            </p>
                            <p className="text-[10px] font-mono text-[#ae0018] dark:text-rose-400 font-semibold">
                              {formatPLN(l.remaining)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRepayFamily(l.id)}
                            className="rounded-full bg-[#ae0018] text-white px-3 py-1 text-[10px] font-semibold shrink-0 cursor-pointer"
                          >
                            Zwróć
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* New Bank & Non-Bank Loan Application Section inside mBank */}
                <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      💳 Oferty kredytowe i pozabankowe ({BANK_FINANCING_OFFERS.length} ofert)
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Wiek {playerAgeYears} lat · BIK {bik100}/100 ({bikTier.label}) ·{' '}
                      {hasEtatJob ? 'Etat aktywny' : bizCredit.active ? `mBiznes (${bizCredit.businessRatingLabel})` : 'Brak etatu'}
                    </p>
                    {activeBankLoans.length > 0 && (
                      <p className="text-[9.5px] text-sky-700 dark:text-sky-300 leading-snug">
                        Masz aktywny kredyt — pożyczki pozabankowe (SzybkaKasa, CapitalFast, ExtraPożyczka 24/7) pozostają dostępne!
                      </p>
                    )}
                  </div>

                  {/* Product Selector List */}
                  <div className="grid grid-cols-1 gap-1.5 max-h-52 overflow-y-auto pr-0.5">
                    {BANK_FINANCING_OFFERS.map((prod) => {
                      const isSelected = prod.id === selectedLoanProd.id;
                      return (
                        <button
                          key={prod.id}
                          type="button"
                          onClick={() => handleSelectLoanProd(prod.id)}
                          className={`text-left rounded-lg border p-2.5 transition-colors cursor-pointer ${
                            isSelected
                              ? 'border-[#ae0018] bg-rose-50/60 dark:bg-rose-950/30'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                              {prod.name}
                            </span>
                            <span className={`font-mono text-[10px] font-bold shrink-0 ${prod.baseApr >= 35 ? 'text-red-600 dark:text-red-400' : 'text-[#008520] dark:text-emerald-400'}`}>
                              RRSO {prod.baseApr.toFixed(1)}%
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                            <span className="truncate">
                              {prod.bankName} · {prod.isNonBank ? 'Pozabankowa' : prod.scope === 'business' ? 'mBiznes' : prod.categoryLabel}
                            </span>
                            <span className="font-mono shrink-0">
                              BIK {prod.minBik100}+
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Offer Custom Amount & Live Creditworthiness Verdict */}
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-900 dark:text-white">
                        Wnioskowana kwota
                      </span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={selectedLoanProd.minAmount}
                          max={selectedLoanProd.maxAmount}
                          step={selectedLoanProd.maxAmount >= 100000 ? 1000 : 500}
                          value={clampedBankLoanAmount}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            if (Number.isFinite(v)) setBankLoanAmount(v);
                          }}
                          className="w-28 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-right font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums"
                        />
                        <span className="text-[10px] font-mono text-slate-500">zł</span>
                      </div>
                    </div>

                    <input
                      type="range"
                      min={selectedLoanProd.minAmount}
                      max={selectedLoanProd.maxAmount}
                      step={selectedLoanProd.maxAmount >= 500000 ? 5000 : selectedLoanProd.maxAmount >= 100000 ? 1000 : 500}
                      value={clampedBankLoanAmount}
                      onChange={(e) => setBankLoanAmount(Number(e.target.value))}
                      className="w-full accent-[#ae0018]"
                    />

                    <div className="flex flex-wrap gap-1">
                      {selectedLoanProd.termOptions.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setBankLoanMonths(m)}
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-mono font-semibold cursor-pointer border ${
                            activeBankLoanTerm === m
                              ? 'bg-[#ae0018] text-white border-[#ae0018]'
                              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {m} mies.
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono bg-white dark:bg-slate-950 rounded-lg p-2 border border-slate-100 dark:border-slate-800">
                      <div>
                        <span className="text-slate-400 block">Rata (RRSO {phoneSimulation.appliedApr.toFixed(1)}%):</span>
                        <strong className="text-slate-900 dark:text-white">{formatPLN(phoneSimulation.firstMonthlyInstallment)}</strong>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-400 block">Na rękę (po prowizji):</span>
                        <strong className="text-emerald-700 dark:text-emerald-400">{formatPLN(phoneSimulation.netDisbursedPln)}</strong>
                      </div>
                    </div>

                    <div
                      className={`rounded-lg border p-2 text-[10px] space-y-1 ${
                        phoneSimulation.approved
                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                          : 'border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
                      }`}
                    >
                      <p className="font-bold">
                        {phoneSimulation.approved
                          ? 'Ocena zdolności: POZYTYWNA'
                          : `Odmowa wstępna: ${phoneSimulation.reasons[0] || 'Brak zdolności'}`}
                      </p>
                      <p className="opacity-85">
                        Pełną negocjację RRSO, wkład własny, zabezpieczenia i współkredytobiorców skonfigurujesz w głównej zakładce „Kredyty i Pożyczki”.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleTakeBankLoan(
                          selectedLoanProd.id,
                          clampedBankLoanAmount,
                          activeBankLoanTerm
                        )
                      }
                      className="w-full rounded-full bg-[#ae0018] hover:bg-[#910014] py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      Złóż wniosek ({formatPLN(clampedBankLoanAmount)})
                    </button>
                  </div>
                </div>
              </div>
            )}

            {paymentMode === 'rent' && (() => {
              const rentStatus = getHousingRentStatus(save);
              if (!rentStatus.isRenting) {
                return (
                  <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 text-center space-y-2">
                    <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                      <Home className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      Brak aktywnego wynajmu mieszkania
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {rentStatus.livingStatus === 'parents'
                        ? 'Mieszkasz z rodzicami (0 zł czynszu).'
                        : rentStatus.livingStatus === 'owned'
                          ? 'Mieszkasz we własnym lokalu — nie płacisz czynszu najmu.'
                          : 'Nie masz obecnie wynajętego mieszkania. Wynajmij lokal w aplikacji Domy.pl.'}
                    </p>
                  </div>
                );
              }

              const isUrgent = !rentStatus.isPaidThisMonth && (rentStatus.evictionWarnings > 0 || rentStatus.daysUntilDue <= 5);
              return (
                <div className="space-y-3">
                  <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                          <Home className="w-4 h-4 text-[#ae0018] shrink-0" />
                          <span className="truncate">{rentStatus.propertyName}</span>
                        </div>
                        <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {rentStatus.propertyAddress} · Wynajem (Domy.pl)
                        </p>
                      </div>
                      <span className="font-mono text-sm font-black text-slate-900 dark:text-white tabular-nums shrink-0">
                        {formatPLN(rentStatus.monthlyRentPln)}
                      </span>
                    </div>

                    {/* Payment Deadline Banner */}
                    <div
                      className={`rounded-xl border p-2.5 flex items-start gap-2 text-[11px] ${
                        rentStatus.isPaidThisMonth
                          ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                          : isUrgent
                            ? 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                            : 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                      }`}
                    >
                      <CalendarClock className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        {rentStatus.isPaidThisMonth ? (
                          <>
                            <p className="font-bold">Czynsz za {rentStatus.currentMonthKey} opłacony</p>
                            <p className="text-[10.5px] opacity-90">
                              Następny termin wpłaty ({rentStatus.nextUnpaidMonthKey}): do{' '}
                              <strong className="font-mono">{formatShortDatePL(rentStatus.dueDateISO)}</strong> (za {rentStatus.daysUntilDue} dni).
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="font-bold">
                              Wpłać wynajem ({rentStatus.currentMonthKey}) do:{' '}
                              <span className="font-mono">{formatShortDatePL(rentStatus.dueDateISO)}</span>
                            </p>
                            <p className="text-[10.5px] opacity-90">
                              {rentStatus.daysUntilDue === 0
                                ? 'Ostatni dzień na opłacenie czynszu za ten miesiąc!'
                                : `Pozostało ${rentStatus.daysUntilDue} dni do końca okresu rozliczeniowego (${rentStatus.currentMonthKey}).`}
                            </p>
                          </>
                        )}
                        {rentStatus.paidAheadMonths.length > 0 && (
                          <p className="text-[10px] font-semibold pt-0.5">
                            Opłacone z góry: <span className="font-mono">{rentStatus.paidAheadMonths.join(', ')}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {rentStatus.evictionWarnings > 0 && (
                      <div className="rounded-lg border border-rose-400 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-[10.5px] font-bold text-rose-700 dark:text-rose-300">
                        Ostrzeżenie przed eksmisją ({rentStatus.evictionWarnings}/2). Brak wpłaty spowoduje rozwiązanie umowy najmu!
                      </div>
                    )}

                    {/* Auto-Pay Toggle */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 p-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          Automatyczne przelewy (Zlecenie stałe)
                        </p>
                        <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                          {rentStatus.autoPayEnabled
                            ? 'mBank pobierze czynsz automatycznie na koniec miesiąca.'
                            : 'Tryb ręczny — musisz samodzielnie opłacić wynajem do terminu.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={rentStatus.autoPayEnabled}
                        onClick={() => {
                          const res = toggleHousingRentAutoPay(save);
                          if (res.message) setNotice({ ok: true, text: res.message });
                          onUpdateSave(res.nextState);
                        }}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                          rentStatus.autoPayEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                            rentStatus.autoPayEnabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Manual Payment Buttons */}
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between text-[10.5px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        <span>eKonto: {formatPLN(bankBalance)}</span>
                        <span>Gotówka: {formatPLN(save.cashBalance || 0)}</span>
                      </div>
                      {!rentStatus.isPaidThisMonth && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              const res = payHousingRentManual(save, 'bank', 'current');
                              setNotice({ ok: !res.error, text: res.error || res.message || '' });
                              if (!res.error) onUpdateSave(res.nextState);
                            }}
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#ae0018] hover:bg-[#910014] py-2.5 text-xs font-semibold text-white cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Opłać bieżący miesiąc ({rentStatus.currentMonthKey}) z mBanku ({formatPLN(rentStatus.monthlyRentPln)})
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = payHousingRentManual(save, 'cash', 'current');
                              setNotice({ ok: !res.error, text: res.error || res.message || '' });
                              if (!res.error) onUpdateSave(res.nextState);
                            }}
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                          >
                            <Wallet className="w-3.5 h-3.5" />
                            Opłać bieżący miesiąc gotówką ({formatPLN(rentStatus.monthlyRentPln)})
                          </button>
                        </>
                      )}

                      {/* Przelew na kolejny miesiąc (z góry) */}
                      <div className="pt-1 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                        <p className="text-[10.5px] font-semibold text-slate-600 dark:text-slate-300">
                          Przelew na kolejny miesiąc (<span className="font-mono">{rentStatus.nextAdvanceMonthKey}</span>)
                        </p>
                        <button
                          type="button"
                          disabled={rentStatus.paidAheadMonths.length >= 12}
                          onClick={() => {
                            const res = payHousingRentManual(save, 'bank', rentStatus.nextAdvanceMonthKey);
                            setNotice({ ok: !res.error, text: res.error || res.message || '' });
                            if (!res.error) onUpdateSave(res.nextState);
                          }}
                          className={`w-full inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            rentStatus.isPaidThisMonth
                              ? 'bg-[#ae0018] hover:bg-[#910014]'
                              : 'bg-sky-700 hover:bg-sky-600'
                          }`}
                        >
                          <Send className="w-3.5 h-3.5" />
                          Przelew z mBanku na kolejny miesiąc · {rentStatus.nextAdvanceMonthKey} ({formatPLN(rentStatus.monthlyRentPln)})
                        </button>
                        <button
                          type="button"
                          disabled={rentStatus.paidAheadMonths.length >= 12}
                          onClick={() => {
                            const res = payHousingRentManual(save, 'cash', rentStatus.nextAdvanceMonthKey);
                            setNotice({ ok: !res.error, text: res.error || res.message || '' });
                            if (!res.error) onUpdateSave(res.nextState);
                          }}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          Opłać kolejny miesiąc gotówką · {rentStatus.nextAdvanceMonthKey} ({formatPLN(rentStatus.monthlyRentPln)})
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
            </AnimatedViewTransition>
          </div>
        )}

        {/* ==================== 3. PRODUKTY (Konta, IBAN, Skarbonka, Kredyty) ==================== */}
        {activeTab === 'produkty' && (
          <div className="space-y-2.5">
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#ae0018] dark:text-rose-400" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    eKonto osobiste
                  </span>
                </div>
                <span className="font-mono text-sm font-bold text-slate-950 dark:text-white tabular-nums">
                  {formatPLN(bankBalance)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-[10px] font-mono text-slate-600 dark:text-slate-300">
                <span className="truncate">{save.iban}</span>
                <button
                  type="button"
                  onClick={handleCopyIban}
                  className="shrink-0 text-[#0066b3] dark:text-sky-400 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  {copiedIban ? <Check className="w-3 h-3 text-[#008520]" /> : <Copy className="w-3 h-3" />}
                  {copiedIban ? 'OK' : 'Kopiuj'}
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Konto Oszczędnościowe 4,5%
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Kapitalizacja miesięczna
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-sm font-bold text-[#008520] dark:text-emerald-400 tabular-nums">
                  {formatPLN(save.savingsBalance || 0)}
                </p>
                <button
                  type="button"
                  onClick={() => openPaymentView('own')}
                  className="text-[10px] font-semibold text-[#0066b3] dark:text-sky-400 hover:underline cursor-pointer"
                >
                  przelew własny
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  Kredyty i pożyczki ({activeBankLoans.length + activeFamLoans.length})
                </span>
                <span className="font-mono text-xs font-bold text-[#ae0018] dark:text-rose-400 tabular-nums">
                  {formatPLN(bankDebt + famDebt)}
                </span>
              </div>
              {activeBankLoans.length + activeFamLoans.length === 0 ? (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Nie masz żadnych aktywnych zobowiązań kredytowych.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => openPaymentView('repay')}
                  className="text-[11px] font-semibold text-[#0066b3] dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Przejdź do spłaty rat i pożyczek
                </button>
              )}
            </div>

            {/* mBiznes Firm Account Card in Produkty */}
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-emerald-500/40 p-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-[#008520]" />
                  <span>
                    {save.business?.status === 'active'
                      ? `mBiznes Konto · ${save.business.companyName}`
                      : 'Stwórz mBiznes (Konto Firmowe)'}
                  </span>
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {save.business?.status === 'active'
                    ? `NIP ${save.business.nip} · ${save.business.ownedPlots.length}/10 obszarów na mapie`
                    : save.business?.status === 'pending_branch_signing'
                      ? 'Wniosek oczekuje na osobiste podpisanie 7 dokumentów w Oddziale mBank'
                      : 'Załóż firmę (bydło, Żabka, mechanik, bistro, IT i inne)'}
                </p>
              </div>
              <div className="text-right shrink-0">
                {save.business?.status === 'active' && (
                  <p className="font-mono text-sm font-bold text-[#008520] dark:text-emerald-400 tabular-nums">
                    {formatPLN(save.business.businessBalance || 0)}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setNotice(null);
                    setActiveTab('mbiznes');
                  }}
                  className="text-[11px] font-bold text-[#008520] dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  {save.business?.status === 'active' ? 'zarządzaj' : 'otwórz'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== 4. FINANSE (Pełna analiza + wyszukiwarka historii) ==================== */}
        {activeTab === 'finanse' && (
          <div className="space-y-3">
            {/* Category Breakdown Card */}
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900 dark:text-white">
                  Struktura wydatków
                </span>
                <span className="font-mono font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                  {formatPLN(financeAnalytics.totalCategorized)}
                </span>
              </div>
              {financeAnalytics.sortedCats.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Brak zarejestrowanych wydatków.
                </p>
              ) : (
                <div className="space-y-2">
                  {financeAnalytics.sortedCats.slice(0, 5).map(([cat, amt]) => {
                    const pct =
                      financeAnalytics.totalCategorized > 0
                        ? Math.round((amt / financeAnalytics.totalCategorized) * 100)
                        : 0;
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-700 dark:text-slate-300 capitalize">
                            {CAT_LABELS[cat] || cat}
                          </span>
                          <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                            {formatPLN(amt)} ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#78be20]"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Searchable Transaction History */}
            <div className="space-y-2">
              <div className="flex gap-1.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Szukaj operacji..."
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 pl-8 pr-2.5 py-1.5 text-xs text-slate-900 dark:text-white focus:border-[#0066b3] focus:outline-none"
                  />
                </div>
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value as 'all' | 'in' | 'out')}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs text-slate-800 dark:text-slate-200"
                >
                  <option value="all">Wszystkie</option>
                  <option value="in">Wpływy</option>
                  <option value="out">Wydatki</option>
                </select>
              </div>

              <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
                {filteredTx.length === 0 ? (
                  <p className="p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                    Brak pasujących operacji.
                  </p>
                ) : (
                  <AnimatedTransactionList className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredTx.slice(0, 60).map((tx, idx) => (
                      <AnimatedTransactionRow
                        key={tx.id}
                        amount={tx.amount}
                        index={idx}
                        className="px-3 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                            {tx.title}
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {formatShortDatePL(tx.date)} · {tx.counterparty}
                          </p>
                          {tx.flaggedSuspicious && (
                            <span className="mt-1 inline-block rounded bg-amber-500/15 border border-amber-500/40 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 dark:text-amber-300">
                              ⚠️ Podejrzana transakcja (Brak udokumentowanego źródła dochodu)
                            </span>
                          )}
                        </div>
                        <div className="text-right shrink-0 tabular-nums">
                          <p
                            className={`text-xs font-bold ${
                              tx.amount >= 0
                                ? 'text-[#008520] dark:text-emerald-400'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {formatPLN(tx.amount, true)}
                          </p>
                          <p className="text-[10px] font-mono text-slate-400">
                            {formatPLN(tx.balanceAfter)}
                          </p>
                        </div>
                      </AnimatedTransactionRow>
                    ))}
                  </AnimatedTransactionList>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== 5. USŁUGI (BIK, BLIK, IBAN, Profil) ==================== */}
        {activeTab === 'uslugi' && (
          <div className="space-y-2.5">
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  Ocena punktowa BIK (0–100)
                </span>
                <span className="font-mono text-sm font-bold text-[#0066b3] dark:text-sky-400 tabular-nums">
                  {bik100} / 100 pkt
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#ae0018] via-[#f59e0b] to-[#008520]"
                  style={{
                    width: `${Math.max(4, Math.min(100, bik100))}%`,
                  }}
                />
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                {bikTier.label} (odp. {save.creditScore}/850) — {bikTier.summary}
              </p>
            </div>

            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Dane rachunku (IBAN)
              </p>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-2.5 py-2 text-[10px] font-mono text-slate-700 dark:text-slate-300">
                <span className="truncate">{save.iban}</span>
                <button
                  type="button"
                  onClick={handleCopyIban}
                  className="shrink-0 text-[#0066b3] dark:text-sky-400 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  {copiedIban ? <Check className="w-3 h-3 text-[#008520]" /> : <Copy className="w-3 h-3" />}
                  {copiedIban ? 'Skopiowano' : 'Kopiuj'}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openPaymentView('blik')}
              className="w-full rounded-xl bg-[#18181b] dark:bg-slate-800 text-white p-3.5 flex items-center justify-between hover:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <BlikGlyph size="sm" />
                <div className="text-left">
                  <p className="text-xs font-bold">Generator kodu BLIK</p>
                  <p className="text-[10px] text-slate-300 font-mono tabular-nums">
                    Aktywny kod: {blikCode} ({blikSecondsLeft} s)
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-rose-300">Otwórz</span>
            </button>
          </div>
        )}

        {/* ==================== 6. mBIZNES (Stwórz mBiznes, Status Placówki, Konto Firmowe) ==================== */}
        {activeTab === 'mbiznes' && (() => {
          const biz = save.business;
          const signedDocsCount = biz
            ? MBIZNES_BRANCH_DOCUMENTS.filter((d) => Boolean(biz.signedDocuments?.[d.id])).length
            : 0;

          return (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-[#008520]" />
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                    {biz?.status === 'active'
                      ? `mBiznes · ${biz.companyName}`
                      : 'Stwórz mBiznes — Własna firma'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('pulpit')}
                  className="text-[11px] font-semibold text-[#0066b3] dark:text-sky-400 hover:underline cursor-pointer"
                >
                  ← Pulpit
                </button>
              </div>

              {/* A. Wizard: Create mBiznes */}
              {(!biz || biz.status === 'none') && (
                <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    Wypełnij wniosek <strong>Stwórz mBiznes</strong> w aplikacji mBank, wybierz czym
                    dokładnie będzie się zajmować Twoja firma, a następnie przyjdź osobiście do{' '}
                    <strong>Oddziału mBank na mapie</strong>, aby podpisać 7 dokumentów u Doradcy.
                  </p>

                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Nazwa firmy
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={bizName}
                        onChange={(e) => setBizName(e.target.value)}
                        placeholder="np. Gospodarstwo Kowalski"
                        className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const list = RANDOM_COMPANY_NAMES[bizIndustryId] || ['Polska Firma'];
                          setBizName(list[Math.floor(Math.random() * list.length)]);
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Shuffle className="w-3 h-3" />
                        Losuj
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Forma prawna
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {BUSINESS_LEGAL_FORMS.map((lf) => (
                        <button
                          key={lf.id}
                          type="button"
                          onClick={() => setBizLegalForm(lf.id)}
                          className={`rounded-lg border p-2 text-left cursor-pointer ${
                            bizLegalForm === lf.id
                              ? 'border-[#008520] bg-emerald-50 dark:bg-emerald-950/40'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                          }`}
                        >
                          <div className="text-[11px] font-bold text-slate-900 dark:text-white">
                            {lf.shortName}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            {lf.setupFee === 0 ? '0 zł start' : formatPLN(lf.setupFee)}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Opodatkowanie
                    </label>
                    <select
                      value={bizTaxForm}
                      onChange={(e) => setBizTaxForm(e.target.value as BusinessTaxForm)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                    >
                      {BUSINESS_TAX_FORMS.map((tf) => (
                        <option key={tf.id} value={tf.id}>
                          {tf.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Czym firma ma się zajmować (Branża PKD)
                    </label>
                    <div className="grid grid-cols-1 gap-1.5 max-h-48 overflow-y-auto pr-0.5">
                      {BUSINESS_INDUSTRIES.map((ind) => {
                        const active = bizIndustryId === ind.id;
                        const readiness = evaluateBusinessIndustryReadiness(save, ind.id);
                        return (
                          <button
                            key={ind.id}
                            type="button"
                            onClick={() => setBizIndustryId(ind.id)}
                            className={`rounded-lg border p-2 text-left cursor-pointer flex items-center justify-between gap-2 ${
                              active
                                ? 'border-[#008520] bg-emerald-50 dark:bg-emerald-950/40'
                                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                                {ind.emoji} {ind.name}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                PKD {ind.pkdCode} · ~{formatPLN(ind.baseDailyRevenue)}/dzień ·{' '}
                                <span
                                  className={
                                    readiness.isPrepared
                                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                      : 'text-amber-600 dark:text-amber-400 font-semibold'
                                  }
                                >
                                  Wiedza {readiness.scorePct}%
                                </span>
                              </div>
                            </div>
                            {active && <Check className="w-3.5 h-3.5 text-[#008520] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                    {(() => {
                      const selReadiness = evaluateBusinessIndustryReadiness(save, bizIndustryId);
                      return (
                        <div
                          className={`rounded-lg border px-2.5 py-2 text-[10px] leading-relaxed ${
                            selReadiness.isPrepared
                              ? 'border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/25 text-emerald-900 dark:text-emerald-200'
                              : 'border-amber-500/45 bg-amber-50/80 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
                          }`}
                        >
                          <div className="font-bold">
                            Twoje przygotowanie: {selReadiness.scorePct}% ({selReadiness.levelLabel})
                          </div>
                          <div>{selReadiness.riskSummary}</div>
                          <div className="opacity-80 mt-0.5">{selReadiness.helpfulHint}</div>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Dodatkowy opis działalności (opcjonalnie)
                    </label>
                    <input
                      type="text"
                      value={bizDescription}
                      onChange={(e) => setBizDescription(e.target.value)}
                      placeholder="np. Hodowla krów mlecznych i sprzedaż mleka"
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const res = startMBiznesApplication(save, {
                        companyName: bizName,
                        legalForm: bizLegalForm,
                        taxForm: bizTaxForm,
                        primaryIndustryId: bizIndustryId,
                        activityDescription: bizDescription,
                      });
                      setNotice({ ok: res.ok, text: res.message });
                      if (res.ok) onUpdateSave(res.nextState);
                    }}
                    className="w-full rounded-full bg-[#008520] hover:bg-emerald-700 text-white py-2.5 text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <FileSignature className="w-3.5 h-3.5" />
                    <span>Wyślij wniosek „Stwórz mBiznes”</span>
                  </button>
                </div>
              )}

              {/* B. Pending Branch Personal Signing */}
              {biz && biz.status === 'pending_branch_signing' && (
                <div className="rounded-xl bg-white dark:bg-[#111827] border border-amber-500/50 p-3.5 space-y-3">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      Wniosek {biz.applicationRef} — Oczekuje na wizytę w placówce
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                      Firma <strong>{biz.companyName}</strong> ({getBusinessIndustryById(biz.primaryIndustryId).emoji}{' '}
                      {getBusinessIndustryById(biz.primaryIndustryId).shortName}) wymaga{' '}
                      <strong>osobistego podpisania 7 dokumentów</strong> u Doradcy w Oddziale mBank na
                      mapie „Na żywo” (Aleja Główna lub Nowe Miasto).
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-mono tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">Podpisane dokumenty</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {signedDocsCount} / {MBIZNES_BRANCH_DOCUMENTS.length}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-[#008520]"
                        style={{
                          width: `${Math.round((signedDocsCount / MBIZNES_BRANCH_DOCUMENTS.length) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-[10px]">
                    {MBIZNES_BRANCH_DOCUMENTS.map((doc, i) => {
                      const done = Boolean(biz.signedDocuments?.[doc.id]);
                      return (
                        <div key={doc.id} className="py-1.5 flex items-center justify-between gap-2">
                          <span className="text-slate-700 dark:text-slate-300 truncate">
                            {i + 1}. {doc.code} — {doc.title}
                          </span>
                          <span
                            className={`shrink-0 font-bold ${
                              done ? 'text-[#008520] dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {done ? 'OK' : 'Do podpisu'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* C. Active mBiznes Company Dashboard */}
              {biz && biz.status === 'active' && (
                <div className="space-y-2.5">
                  <div className="rounded-xl bg-white dark:bg-[#111827] border border-emerald-500/40 p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          Konto Firmowe mBiznes ({getLegalFormSpec(biz.legalForm).shortName})
                        </p>
                        <p className="font-mono text-lg font-bold text-[#008520] dark:text-emerald-400 tabular-nums">
                          {formatPLN(biz.businessBalance || 0)}
                        </p>
                      </div>
                      <div className="text-right text-[10px] font-mono text-slate-500 dark:text-slate-400">
                        <div>NIP {biz.nip}</div>
                        <div>{getTaxFormSpec(biz.taxForm).name}</div>
                      </div>
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate bg-slate-50 dark:bg-slate-900 rounded px-2 py-1 border border-slate-100 dark:border-slate-800">
                      {biz.businessIban}
                    </div>

                    <div className="pt-1 flex gap-1.5 items-center">
                      <input
                        type="number"
                        min={10}
                        step={500}
                        value={bizTransferAmt}
                        onChange={(e) => setBizTransferAmt(e.target.value)}
                        className="w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-xs font-mono text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const res = transferMBiznesFunds(save, 'to_business', Number(bizTransferAmt));
                          setNotice({ ok: res.ok, text: res.message });
                          if (res.ok) onUpdateSave(res.nextState);
                        }}
                        className="flex-1 rounded-lg bg-[#0066b3] hover:bg-sky-700 text-white py-1.5 text-[10px] font-bold cursor-pointer"
                      >
                        Zasil firmę
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = transferMBiznesFunds(save, 'to_personal', Number(bizTransferAmt));
                          setNotice({ ok: res.ok, text: res.message });
                          if (res.ok) onUpdateSave(res.nextState);
                        }}
                        className="flex-1 rounded-lg bg-[#008520] hover:bg-emerald-700 text-white py-1.5 text-[10px] font-bold cursor-pointer"
                      >
                        Wypłać zysk
                      </button>
                    </div>
                    {biz.legalForm === 'sp_zoo' && (
                      <p className="text-[9.5px] text-slate-500 dark:text-slate-400">
                        Sp. z o.o.: wypłata na konto prywatne objęta jest 19% podatkiem od dywidendy (PIT-8AR).
                      </p>
                    )}
                    {(biz.businessBalance || 0) < 0 && (
                      <p className="text-[9.5px] font-semibold text-rose-600 dark:text-rose-400">
                        ⚠️ Debet firmowy — bank nalicza karne odsetki 0,25% dziennie.
                      </p>
                    )}
                    <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px]">
                      <span className="text-slate-500 dark:text-slate-400">
                        Zdolność mBiznes ({bizCredit.businessRatingLabel}):
                      </span>
                      <span className="font-mono font-bold text-sky-700 dark:text-sky-400 tabular-nums">
                        {formatPLN(bizCredit.remainingBusinessCapacity)}
                      </span>
                    </div>
                  </div>

                  {/* Active Severe Business Crisis Alert */}
                  {biz.activeCrisis && (() => {
                    const cr = biz.activeCrisis;
                    const revDropPct = Math.round((1 - cr.revenueMultiplier) * 100);
                    const costUpPct = Math.round((cr.operatingCostMultiplier - 1) * 100);
                    const ownerDoneToday = cr.lastOwnerInterventionDate === save.currentDate;
                    return (
                      <div className="rounded-xl bg-rose-50/90 dark:bg-rose-950/35 border border-rose-400/80 dark:border-rose-700/80 p-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800 dark:text-rose-200">
                            <Flame className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                            <span>KRYZYS FIRMOWY · {cr.categoryLabel}</span>
                          </div>
                          <span className="font-mono text-[10px] font-bold text-rose-700 dark:text-rose-300 tabular-nums shrink-0">
                            {cr.daysLeft}/{cr.totalDays} dni
                          </span>
                        </div>

                        <div>
                          <div className="text-[11px] font-bold text-slate-900 dark:text-white leading-snug">
                            {cr.title}
                          </div>
                          <p className="text-[10px] text-slate-700 dark:text-slate-300 mt-0.5 leading-snug">
                            {cr.description}
                          </p>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 text-[9.5px] font-mono tabular-nums">
                          <div className="rounded-lg bg-white/80 dark:bg-slate-900/80 border border-rose-200 dark:border-rose-800/60 px-2 py-1">
                            <div className="text-slate-500 dark:text-slate-400 font-sans">Przychód</div>
                            <div className="font-bold text-rose-600 dark:text-rose-400">-{revDropPct}%</div>
                          </div>
                          <div className="rounded-lg bg-white/80 dark:bg-slate-900/80 border border-rose-200 dark:border-rose-800/60 px-2 py-1">
                            <div className="text-slate-500 dark:text-slate-400 font-sans">Koszty op.</div>
                            <div className="font-bold text-amber-600 dark:text-amber-400">+{costUpPct}%</div>
                          </div>
                          <div className="rounded-lg bg-white/80 dark:bg-slate-900/80 border border-rose-200 dark:border-rose-800/60 px-2 py-1">
                            <div className="text-slate-500 dark:text-slate-400 font-sans">Strata/d</div>
                            <div className="font-bold text-rose-600 dark:text-rose-400">
                              -{formatPLN(cr.dailyExtraDrainPln)}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-1.5 pt-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              const res = resolveBusinessCrisisAction(save, 'full');
                              setNotice({ ok: res.ok, text: res.message });
                              if (res.ok) onUpdateSave(res.nextState);
                            }}
                            className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-2.5 text-[10px] font-bold flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span>Pełna restrukturyzacja (zakończ kryzys)</span>
                            <span className="font-mono tabular-nums shrink-0">{formatPLN(cr.fullFixCost)}</span>
                          </button>

                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              disabled={Boolean(cr.partialApplied)}
                              onClick={() => {
                                const res = resolveBusinessCrisisAction(save, 'partial');
                                setNotice({ ok: res.ok, text: res.message });
                                if (res.ok) onUpdateSave(res.nextState);
                              }}
                              className={`rounded-lg py-1.5 px-2 text-[9.5px] font-bold border text-left ${
                                cr.partialApplied
                                  ? 'bg-slate-100 dark:bg-slate-900 text-slate-400 border-slate-200 dark:border-slate-800 cursor-not-allowed'
                                  : 'bg-amber-600 hover:bg-amber-700 text-white border-amber-500 cursor-pointer'
                              }`}
                            >
                              <div>{cr.partialApplied ? 'Doraźny wdrożony' : 'Plan doraźny (-50% strat)'}</div>
                              <div className="font-mono tabular-nums opacity-90">{formatPLN(cr.partialFixCost)}</div>
                            </button>

                            <button
                              type="button"
                              disabled={ownerDoneToday}
                              onClick={() => {
                                const res = resolveBusinessCrisisAction(save, 'owner_intervention');
                                setNotice({ ok: res.ok, text: res.message });
                                if (res.ok) onUpdateSave(res.nextState);
                              }}
                              className={`rounded-lg py-1.5 px-2 text-[9.5px] font-bold border text-left ${
                                ownerDoneToday
                                  ? 'bg-slate-100 dark:bg-slate-900 text-slate-400 border-slate-200 dark:border-slate-800 cursor-not-allowed'
                                  : 'bg-sky-600 hover:bg-sky-700 text-white border-sky-500 cursor-pointer'
                              }`}
                            >
                              <div>{ownerDoneToday ? 'Dziś wykonano' : 'Interwencja własna'}</div>
                              <div className="font-mono tabular-nums opacity-90">-28% En · -3h · krócej</div>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Podatki Firmowe, Lista Płac, Sanepid i Kary Urzędowe */}
                  {(() => {
                    const oblSum = getBusinessObligationsSummary(biz);
                    const taxForecast = calculateMonthlyBusinessTaxBreakdown(biz);
                    const unpaidObls = (biz.obligations || []).filter((o) => o.status === 'unpaid');
                    const recentInspections = (biz.inspectionHistory || []).slice(0, 8);
                    const totalAccruedPayroll = (biz.ownedPlots || []).reduce(
                      (s, p) => s + Math.round(p.monthlyAccruedPayroll || 0),
                      0
                    );
                    const totalEmployeesCount = (biz.ownedPlots || []).reduce(
                      (s, p) => s + Math.max(0, p.employees || 0),
                      0
                    );
                    const totalMonthlyEmployeeWages = (biz.ownedPlots || []).reduce(
                      (s, p) =>
                        s +
                        (p.industryId
                          ? getBusinessIndustryById(p.industryId).employeeMonthlyWage *
                            Math.max(0, p.employees || 0)
                          : 0),
                      0
                    );

                    const hiredServices = normalizeHiredServices(biz.hiredServices);
                    const openPlotsCount = (biz.ownedPlots || []).filter((p) => p.industryId && p.isOpen).length;
                    const servicesMonthlyTotal = computeTotalMBiznesServicesMonthlyCost(
                      hiredServices,
                      openPlotsCount
                    );
                    const svcSummary = getMBiznesServiceProtectionSummary(hiredServices);

                    return (
                      <div className="space-y-2.5">
                        {/* Księgowa, Firma Sprzątająca, BHP/PPOŻ i Kancelaria BDO */}
                        <div className="rounded-xl bg-white dark:bg-[#111827] border border-sky-300/70 dark:border-sky-800/70 p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                              <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                              <span>Księgowa i Usługi Bez Kar</span>
                            </div>
                            <span
                              className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded border ${
                                svcSummary.allProtected
                                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-400/60'
                                  : hiredServices.length > 0
                                    ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-400/60'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-300 dark:border-slate-700'
                              }`}
                            >
                              {hiredServices.length}/4 aktywne
                              {servicesMonthlyTotal > 0 ? ` · ${formatPLN(servicesMonthlyTotal)}/m-c` : ''}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-snug">
                            Wynajmij stałą obsługę firmy, aby automatycznie utrzymywać porządek, dokumenty i blokować mandaty z kontroli.
                          </p>
                          <div className="space-y-1.5">
                            {BUSINESS_SERVICE_CATALOG.map((svc) => {
                              const active = hiredServices.includes(svc.id);
                              const monthlyCost = computeMBiznesServiceMonthlyCost(svc.id, openPlotsCount);
                              return (
                                <div
                                  key={svc.id}
                                  className={`rounded-lg border p-2 flex items-start justify-between gap-2 text-[10px] ${
                                    active
                                      ? 'border-emerald-400/70 dark:border-emerald-700/80 bg-emerald-50/70 dark:bg-emerald-950/30'
                                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70'
                                  }`}
                                >
                                  <div className="min-w-0 space-y-0.5">
                                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1 flex-wrap">
                                      <span>{svc.emoji} {svc.shortName}</span>
                                      {active && (
                                        <span className="text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                                          ✓ Chroni firmę
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[9.5px] text-slate-600 dark:text-slate-300 leading-snug">
                                      {svc.preventsLabels.join(' · ')}
                                    </div>
                                    <div className="text-[9px] text-sky-700 dark:text-sky-300 leading-snug">
                                      {svc.perks[0]}
                                    </div>
                                  </div>
                                  <div className="text-right shrink-0 flex flex-col items-end gap-1">
                                    <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                                      {formatPLN(monthlyCost)}/m-c
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const res = toggleHireMBiznesService(save, svc.id);
                                        setNotice({ ok: res.ok, text: res.message });
                                        if (res.ok) onUpdateSave(res.nextState);
                                      }}
                                      className={`rounded-md px-2 py-1 text-[9.5px] font-bold cursor-pointer ${
                                        active
                                          ? 'bg-rose-100 dark:bg-rose-950/60 hover:bg-rose-200 text-rose-700 dark:text-rose-300 border border-rose-300/70 dark:border-rose-700/70'
                                          : 'bg-[#0066b3] hover:bg-sky-700 text-white'
                                      }`}
                                    >
                                      {active ? 'Zakończ' : 'Wynajmij'}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                            {oblSum.unpaidCount > 0 || oblSum.closedPlotsCount > 0 ? (
                              <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0" />
                            ) : (
                              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                            )}
                            <span>Podatki, Płace i Kary</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                const res = toggleBusinessAutoPayTaxes(save);
                                setNotice({ ok: res.ok, text: res.message });
                                if (res.ok) onUpdateSave(res.nextState);
                              }}
                              className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold border cursor-pointer shrink-0 ${
                                biz.autoPayTaxes
                                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-400/60'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                              }`}
                            >
                              Auto-podatki: {biz.autoPayTaxes ? 'WŁ' : 'WYŁ'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = toggleBusinessAutoPaySalaries(save);
                                setNotice({ ok: res.ok, text: res.message });
                                if (res.ok) onUpdateSave(res.nextState);
                              }}
                              className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold border cursor-pointer shrink-0 ${
                                biz.autoPaySalaries
                                  ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-400/60'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                              }`}
                            >
                              Auto-pensje: {biz.autoPaySalaries ? 'WŁ' : 'WYŁ'}
                            </button>
                          </div>
                        </div>

                        {/* Unpaid summary strip */}
                        <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                          <div className="rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2">
                            <div className="text-slate-500 dark:text-slate-400 truncate">Podatki</div>
                            <div
                              className={`font-mono text-[11px] font-bold tabular-nums ${
                                oblSum.unpaidTaxesTotal > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {formatPLN(oblSum.unpaidTaxesTotal)}
                            </div>
                          </div>
                          <div className="rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2">
                            <div className="text-slate-500 dark:text-slate-400 truncate">Pensje załogi</div>
                            <div
                              className={`font-mono text-[11px] font-bold tabular-nums ${
                                oblSum.unpaidPayrollTotal > 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {formatPLN(oblSum.unpaidPayrollTotal)}
                            </div>
                          </div>
                          <div className="rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2">
                            <div className="text-slate-500 dark:text-slate-400 truncate">Mandaty</div>
                            <div
                              className={`font-mono text-[11px] font-bold tabular-nums ${
                                oblSum.unpaidFinesTotal > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {formatPLN(oblSum.unpaidFinesTotal)}
                            </div>
                          </div>
                        </div>

                        {/* Unpaid Bills, Payroll & Inspection Fines List */}
                        {unpaidObls.length > 0 ? (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                                Do zapłaty ({unpaidObls.length} · łącznie {formatPLN(oblSum.unpaidTotal)})
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = payAllBusinessObligations(save);
                                  setNotice({ ok: res.ok, text: res.message });
                                  if (res.ok) onUpdateSave(res.nextState);
                                }}
                                className="rounded-lg bg-[#008520] hover:bg-emerald-700 text-white px-2 py-1 text-[10px] font-bold cursor-pointer"
                              >
                                Opłać wszystko
                              </button>
                            </div>

                            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
                              {unpaidObls.map((obl) => {
                                const dueTotal = obl.amount + (obl.interestAccrued || 0);
                                return (
                                  <div
                                    key={obl.id}
                                    className={`rounded-lg border p-2 space-y-1 text-[10px] ${
                                      obl.category === 'fine' || obl.category === 'crisis'
                                        ? 'border-rose-300/80 dark:border-rose-700/70 bg-rose-50/70 dark:bg-rose-950/30'
                                        : obl.category === 'payroll'
                                          ? 'border-indigo-300/80 dark:border-indigo-700/70 bg-indigo-50/70 dark:bg-indigo-950/30'
                                          : 'border-amber-300/80 dark:border-amber-700/60 bg-amber-50/60 dark:bg-amber-950/20'
                                    }`}
                                  >
                                    <div className="flex items-start justify-between gap-1.5">
                                      <div className="font-bold text-slate-900 dark:text-white leading-tight">
                                        {obl.emoji} {obl.title}
                                      </div>
                                      <span className="font-mono font-black text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                                        {formatPLN(dueTotal)}
                                      </span>
                                    </div>
                                    <p className="text-[9.5px] text-slate-600 dark:text-slate-300 leading-snug">
                                      {obl.description}
                                    </p>
                                    <div className="flex flex-wrap items-center justify-between gap-1 pt-0.5">
                                      <span className="text-[9px] text-slate-500 dark:text-slate-400">
                                        {obl.authorityShort} · termin: {formatShortDatePL(obl.dueDate)}
                                        {obl.interestAccrued > 0
                                          ? ` (+${formatPLN(obl.interestAccrued)} ods.)`
                                          : ''}
                                      </span>
                                      <div className="flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const res = payBusinessObligation(save, obl.id, 'auto');
                                            setNotice({ ok: res.ok, text: res.message });
                                            if (res.ok) onUpdateSave(res.nextState);
                                          }}
                                          className="rounded bg-[#008520] hover:bg-emerald-700 text-white px-2 py-0.5 text-[9.5px] font-bold cursor-pointer"
                                        >
                                          {obl.category === 'payroll' ? 'Wypłać' : 'Opłać'}
                                        </button>
                                        {obl.category === 'fine' && !obl.appealed && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const res = appealBusinessFine(save, obl.id);
                                              setNotice({ ok: res.ok, text: res.message });
                                              onUpdateSave(res.nextState);
                                            }}
                                            className="rounded bg-sky-600 hover:bg-sky-700 text-white px-2 py-0.5 text-[9.5px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                                          >
                                            <Scale className="w-2.5 h-2.5" />
                                            <span>Odwołaj się</span>
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                    {obl.appealNote && (
                                      <div className="text-[9px] text-sky-600 dark:text-sky-300 italic">
                                        {obl.appealNote}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/60 px-2.5 py-1.5 text-[10px] text-emerald-700 dark:text-emerald-300 font-medium">
                            ✅ Brak zaległych podatków, pensji pracowniczych i mandatów.
                          </div>
                        )}

                        {/* Live Itemized Monthly Tax & Payroll Forecast */}
                        <div className="rounded-lg bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-2 space-y-1 text-[10px]">
                          <div className="flex items-center justify-between font-bold text-slate-800 dark:text-slate-100">
                            <span>Prognoza podatków (1. dnia mies.)</span>
                            <span className="font-mono text-amber-600 dark:text-amber-400">
                              ~{formatPLN(taxForecast.totalMonthlyTaxes)}
                            </span>
                          </div>
                          <div className="space-y-0.5 text-[9.5px] text-slate-600 dark:text-slate-300">
                            <div className="flex justify-between text-indigo-700 dark:text-indigo-300 font-medium">
                              <span>👷 Naliczone bieżące pensje ({totalEmployeesCount} os.)</span>
                              <span className="font-mono tabular-nums">
                                {formatPLN(totalAccruedPayroll)} / ~{formatPLN(totalMonthlyEmployeeWages)} m-c
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>🏥 ZUS + zdrowotna + ZUS pracodawcy (20,5%)</span>
                              <span className="font-mono tabular-nums">
                                {formatPLN(
                                  taxForecast.zusOwnerAmount +
                                    taxForecast.zusHealthAmount +
                                    taxForecast.zusEmployeesAmount
                                )}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>🏛️ {taxForecast.pitCitLabel}</span>
                              <span className="font-mono tabular-nums">{formatPLN(taxForecast.pitCitAmount)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>📊 VAT netto (JPK_V7 · {taxForecast.vatRatePct}%)</span>
                              <span className="font-mono tabular-nums">{formatPLN(taxForecast.vatNetAmount)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>🏢 Podatek od nieruchomości komercyjnej</span>
                              <span className="font-mono tabular-nums">{formatPLN(taxForecast.propertyTaxAmount)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>♻️ Opłata BDO i odpady firmowe</span>
                              <span className="font-mono tabular-nums">{formatPLN(taxForecast.bdoWasteAmount)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>📋 Księgowość, ZAiKS, koncesje i kasa</span>
                              <span className="font-mono tabular-nums">{formatPLN(taxForecast.licensesZaiksAmount)}</span>
                            </div>
                            {(taxForecast.accountantSavingsAmount || 0) > 0 && (
                              <div className="flex justify-between text-emerald-700 dark:text-emerald-300 font-semibold">
                                <span>👩‍💼 Oszczędność Księgowej VIP (-12% PIT/VAT)</span>
                                <span className="font-mono tabular-nums">
                                  -{formatPLN(taxForecast.accountantSavingsAmount || 0)}
                                </span>
                              </div>
                            )}
                            {servicesMonthlyTotal > 0 && (
                              <div className="flex justify-between text-sky-700 dark:text-sky-300 font-semibold">
                                <span>🛡️ Abonament usług ({hiredServices.length} aktywne)</span>
                                <span className="font-mono tabular-nums">{formatPLN(servicesMonthlyTotal)}</span>
                              </div>
                            )}
                          </div>
                          <div className="pt-1 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            <span>Podatki: {formatPLN(biz.totalTaxesPaidAllTime || 0)}</span>
                            <span className="text-right">Pensje: {formatPLN(biz.totalPayrollPaidAllTime || 0)}</span>
                            <span>Kary: {formatPLN(biz.totalFinesPaidAllTime || 0)}</span>
                            <span className="text-right">Kryzysy: {formatPLN(biz.totalCrisisLossesAllTime || 0)}</span>
                          </div>
                        </div>

                        {/* Recent Inspections Log */}
                        {recentInspections.length > 0 && (
                          <div className="pt-1 border-t border-slate-100 dark:border-slate-800 space-y-1">
                            <div className="text-[10px] font-bold text-slate-700 dark:text-slate-300">
                              Ostatnie kontrole (Sanepid, PIP, KAS, PSP, WIOŚ, UOKiK, ITD)
                            </div>
                            <div className="space-y-1 max-h-28 overflow-y-auto">
                              {recentInspections.map((log) => (
                                <div
                                  key={log.id}
                                  className="text-[9.5px] leading-snug flex items-start justify-between gap-1.5 text-slate-600 dark:text-slate-300"
                                >
                                  <span className="min-w-0">
                                    {log.emoji} <strong>{log.authorityName}</strong> ({formatShortDatePL(log.date)}):{' '}
                                    {log.summary}
                                  </span>
                                  {log.fineAmount > 0 && (
                                    <span className="font-mono font-bold text-rose-500 shrink-0">
                                      -{formatPLN(log.fineAmount)}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Past Crises Log */}
                        {(biz.crisisHistory || []).length > 0 && (
                          <div className="pt-1 border-t border-slate-100 dark:border-slate-800 space-y-1">
                            <div className="text-[10px] font-bold text-rose-700 dark:text-rose-300">
                              Historia kryzysów firmowych ({biz.crisisHistory!.length})
                            </div>
                            <div className="space-y-1 max-h-24 overflow-y-auto">
                              {biz.crisisHistory!.slice(0, 5).map((ch) => (
                                <div
                                  key={ch.id}
                                  className="text-[9.5px] leading-snug flex items-start justify-between gap-1.5 text-slate-600 dark:text-slate-300"
                                >
                                  <span className="min-w-0">
                                    🔥 <strong>{ch.title}</strong> ({formatShortDatePL(ch.startedDate)}–
                                    {formatShortDatePL(ch.endedDate)}) ·{' '}
                                    {ch.outcome === 'resolved_full' ? 'Restrukturyzacja' : 'Przetrwany'}
                                  </span>
                                  <span className="font-mono font-bold text-rose-500 shrink-0 tabular-nums">
                                    -{formatPLN(ch.totalCostPaid)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      </div>
                    );
                  })()}

                  {/* Owned Plots & Map Directory Summary */}
                  <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
                      <span>Twoje obszary firmowe ({biz.ownedPlots.length}/10)</span>
                      <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                        Łączny zysk: {formatPLN(biz.totalNetProfitAllTime || 0)}
                      </span>
                    </div>
                    {biz.ownedPlots.length === 0 ? (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        Nie kupiłeś jeszcze żadnego obszaru z budynkiem. Wejdź w zakładkę{' '}
                        <strong>Na żywo</strong>, wybierz jeden z 10 terenów firmowych (w mieście,
                        wsiach lub Nowym Mieście) i uruchom własną działalność!
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {biz.ownedPlots.map((op) => {
                          const spec = getBusinessPlotById(op.plotId);
                          const ind = op.industryId ? getBusinessIndustryById(op.industryId) : null;
                          const fin = computePlotDailyFinancials(spec, op, biz.legalForm, biz.activeCrisis);
                          const snap = getPlotComplianceSnapshot(op);
                          return (
                            <div key={op.plotId} className="py-2 space-y-1 text-[11px]">
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="font-bold text-slate-900 dark:text-white truncate">
                                    {ind ? `${ind.emoji} ${op.customUnitName || spec.shortName}` : spec.name}
                                  </div>
                                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                    {spec.district} · Poz. {op.level}/5 · {op.employees} prac.
                                    {(op.monthlyAccruedPayroll || 0) > 0 && op.employees > 0
                                      ? ` · Płace: ${formatPLN(Math.round(op.monthlyAccruedPayroll || 0))}`
                                      : ''}
                                  </div>
                                </div>
                                <div className="text-right font-mono tabular-nums shrink-0">
                                  <div
                                    className={`font-bold ${
                                      op.closedByAuthorityReason
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : fin.dailyNet >= 0
                                          ? 'text-[#008520] dark:text-emerald-400'
                                          : 'text-rose-600 dark:text-rose-400'
                                    }`}
                                  >
                                    {op.closedByAuthorityReason
                                      ? 'ZAPLOMBOWANY'
                                      : ind && op.isOpen
                                        ? `${formatPLN(fin.dailyNet, true)}/d`
                                        : 'Wstrzymany'}
                                  </div>
                                </div>
                              </div>
                              {ind && (
                                <div className="flex items-center justify-between gap-1.5 text-[9.5px]">
                                  <span className="text-slate-500 dark:text-slate-400">
                                    🧪 {snap.hygiene}% · 🧯 {snap.bhpFire}% · 🧾 {snap.taxDocs}%
                                  </span>
                                  {(snap.overall < 85 || op.closedByAuthorityReason) && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const res = maintainBusinessPlotCompliance(
                                          save,
                                          op.plotId,
                                          'full_package'
                                        );
                                        setNotice({ ok: res.ok, text: res.message });
                                        if (res.ok) onUpdateSave(res.nextState);
                                      }}
                                      className="rounded bg-indigo-600 hover:bg-indigo-700 text-white px-2 py-0.5 text-[9px] font-bold cursor-pointer shrink-0"
                                    >
                                      {op.closedByAuthorityReason
                                        ? `Odplombuj (${formatPLN(snap.fullPackageCost)})`
                                        : `Audyt 100% (${formatPLN(snap.fullPackageCost)})`}
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
                      <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        Wszystkie 10 obszarów na mapie (do kupienia na miejscu):
                      </p>
                      <div className="space-y-1 max-h-36 overflow-y-auto text-[10px]">
                        {BUSINESS_PLOTS_CATALOG.map((pl) => {
                          const has = biz.ownedPlots.some((o) => o.plotId === pl.id);
                          return (
                            <div key={pl.id} className="flex items-center justify-between gap-2">
                              <span className="text-slate-700 dark:text-slate-300 truncate">
                                {pl.shortName} ({pl.district.split('·')[0].trim()})
                              </span>
                              <span
                                className={`font-mono shrink-0 ${
                                  has ? 'text-[#008520] font-bold' : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {has ? 'TWÓJ' : formatPLN(pl.price)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* mBiznes Ledger */}
                  {(biz.ledger || []).length > 0 && (
                    <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3 space-y-1.5">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        Historia konta firmowego mBiznes
                      </p>
                      <AnimatedTransactionList className="divide-y divide-slate-100 dark:divide-slate-800 max-h-40 overflow-y-auto">
                        {biz.ledger.slice(0, 15).map((tx, idx) => (
                          <AnimatedTransactionRow
                            key={tx.id}
                            amount={tx.amount}
                            index={idx}
                            className="py-1.5 flex items-center justify-between gap-2 text-[10px]"
                          >
                            <div className="min-w-0">
                              <p className="text-slate-800 dark:text-slate-200 truncate">{tx.title}</p>
                              <p className="text-slate-400">{formatShortDatePL(tx.date)}</p>
                            </div>
                            <span
                              className={`font-mono font-bold tabular-nums shrink-0 ${
                                tx.amount >= 0 ? 'text-[#008520] dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              {formatPLN(tx.amount, true)}
                            </span>
                          </AnimatedTransactionRow>
                        ))}
                      </AnimatedTransactionList>
                    </div>
                  )}
                </div>
              )}

              {/* Fleet Fuel & OC Insurance Status for Company */}
              <FleetFuelAndOcStatusCard
                save={save}
                onUpdateSave={onUpdateSave}
                compact={true}
                title="Pojazdy firmowe — Paliwo i ubezpieczenie OC"
                description="Bieżący podgląd ilości paliwa oraz polis OC floty powiązanej z działalnością."
                onSelectCar={(carId) => {
                  onUpdateSave({
                    ...save,
                    selectedCarId: carId,
                  });
                }}
              />
            </div>
          );
        })()}
        </AnimatedViewTransition>
      </div>

      {/* SIGNATURE mBANK 5-TAB BOTTOM NAVIGATION BAR WITH MULTI-COLOR TOP HAIRLINE */}
      <div className="shrink-0 bg-white dark:bg-[#111827]">
        <div className="h-[2.5px] flex w-full">
          <div className="w-[34%] bg-[#e30613]" />
          <div className="w-[33%] bg-[#ae0018]" />
          <div className="w-[10%] bg-[#0070ba]" />
          <div className="w-[23%] bg-[#008520]" />
        </div>
        <nav className="grid grid-cols-6 py-1.5 px-0.5 text-[9px]">
          {[
            { id: 'pulpit' as const, label: 'pulpit' },
            { id: 'platnosci' as const, label: 'płatności' },
            { id: 'weryfikacja' as const, label: 'weryfikacja' },
            { id: 'produkty' as const, label: 'produkty' },
            { id: 'finanse' as const, label: 'finanse' },
            { id: 'uslugi' as const, label: 'usługi' },
          ].map((tab) => {
            const active = activeTab === tab.id;
            const showAmlDot =
              tab.id === 'weryfikacja' &&
              (unreadAmlCount > 0 || Boolean(amlState.activeCase) || amlState.refusedCashToClaimPln > 0);
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (tab.id === 'weryfikacja') {
                    openAmlSection('kontrola');
                  } else {
                    setActiveTab(tab.id);
                    setShowMessagesDrawer(false);
                  }
                }}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'text-slate-950 dark:text-white font-semibold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {tab.id === 'pulpit' && <MBankHouseIcon active={active} />}
                {tab.id === 'platnosci' && (
                  <ArrowLeftRight
                    className={`w-4 h-4 stroke-[1.7] ${active ? 'text-[#ae0018] dark:text-rose-400' : ''}`}
                  />
                )}
                {tab.id === 'weryfikacja' && (
                  <div className="relative">
                    <ShieldCheck
                      className={`w-4 h-4 stroke-[1.7] ${active ? 'text-[#ae0018] dark:text-rose-400' : ''}`}
                    />
                    {showAmlDot && (
                      <span className="absolute -top-1 -right-1.5 h-2 w-2 rounded-full bg-[#e30613]" />
                    )}
                  </div>
                )}
                {tab.id === 'produkty' && (
                  <Wallet
                    className={`w-4 h-4 stroke-[1.7] ${active ? 'text-[#ae0018] dark:text-rose-400' : ''}`}
                  />
                )}
                {tab.id === 'finanse' && (
                  <PieChart
                    className={`w-4 h-4 stroke-[1.7] ${active ? 'text-[#0066b3] dark:text-sky-400' : ''}`}
                  />
                )}
                {tab.id === 'uslugi' && (
                  <LayoutGrid
                    className={`w-4 h-4 stroke-[1.7] ${active ? 'text-[#008520] dark:text-emerald-400' : ''}`}
                  />
                )}
                <span className="leading-none truncate max-w-full">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
