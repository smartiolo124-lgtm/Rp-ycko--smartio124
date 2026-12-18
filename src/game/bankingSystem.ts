import {
  BANK_FINANCING_OFFERS,
  BANK_INSTITUTIONS,
  BankFinancingOffer,
  getBankOfferById,
  MACHINERY_LEASING_CATALOG,
  MachineryLeaseSpec,
} from './bankingCatalog';
import {
  addDaysISO,
  addMonthsISO,
  calculateMonthlyInstallment,
  diffDaysISO,
  formatPLN,
  getExactAge,
  JOBS_CATALOG,
} from './catalog';
import { getBusinessPlotById } from './business';
import { PROPERTIES_CATALOG } from './realEstate';
import {
  BankInstitutionId,
  BankingSystemState,
  BankLoan,
  BankLoanProductId,
  BankTransaction,
  BikEventType,
  BikHistoryEntry,
  CollateralType,
  CollectionDemandNotice,
  CreditApplicationRecord,
  FinancingCategory,
  GuarantorOptionId,
  InstallmentType,
  LeasingContract,
  LifeEventItem,
  LoanRepaymentHistoryEntry,
  MBiznesLedgerItem,
  OverdraftFacility,
  SaveGame,
  TransactionCategory,
} from './types';

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function score850ToBik100(creditScore: number): number {
  const safe = Number.isFinite(creditScore) ? creditScore : 560;
  return clamp(Math.round(((safe - 300) / 550) * 100), 0, 100);
}

export function bik100ToScore850(bik100: number): number {
  const safe = Number.isFinite(bik100) ? bik100 : 50;
  return clamp(Math.round(300 + (safe / 100) * 550), 300, 850);
}

export function getBikTierLabel(bik100: number): {
  label: string;
  tone: 'emerald' | 'sky' | 'amber' | 'red';
  summary: string;
} {
  if (bik100 >= 80) {
    return {
      label: 'Wzorowa wiarygodność (AAA)',
      tone: 'emerald',
      summary: 'Najniższe marże w bankach, wysoka siła negocjacyjna i dostęp do finansowania VIP.',
    };
  }
  if (bik100 >= 62) {
    return {
      label: 'Dobra historia BIK (A)',
      tone: 'emerald',
      summary: 'Wysoka szansa akceptacji większości kredytów gotówkowych, samochodowych i firmowych.',
    };
  }
  if (bik100 >= 44) {
    return {
      label: 'Umiarkowana ocena (BBB)',
      tone: 'sky',
      summary: 'Dostęp do podstawowych kredytów; przy większych kwotach pomocny wkład własny lub poręczyciel.',
    };
  }
  if (bik100 >= 25) {
    return {
      label: 'Podwyższone ryzyko (BB)',
      tone: 'amber',
      summary: 'Ograniczona oferta bankowa. Spłacaj raty terminowo lub skorzystaj z zabezpieczenia/konsolidacji.',
    };
  }
  return {
    label: 'Krytyczna historia BIK (D)',
    tone: 'red',
    summary: 'Banki odrzucają standardowe wnioski. Możliwe finansowanie wyłącznie z zabezpieczeniem lub pozabankowo.',
  };
}

export function createEmptyOverdraft(scope: 'personal' | 'business'): OverdraftFacility {
  return {
    active: false,
    bankId: scope === 'business' ? 'agro_biznes' : 'mbank',
    bankName: scope === 'business' ? 'Agro & Biznes Bank S.A.' : 'mBank S.A.',
    limitPln: 0,
    usedPln: 0,
    apr: scope === 'business' ? 14.5 : 17.9,
    accruedInterestPln: 0,
    grantedDate: null,
    lastInterestBilledMonth: null,
    missedInterestCount: 0,
    status: 'inactive',
  };
}

export function createInitialBankingState(creditScore850 = 580): BankingSystemState {
  const initialBik = score850ToBik100(creditScore850);
  return {
    bikScore: initialBik,
    bikHistory: [],
    creditApplications: [],
    repaymentHistory: [],
    collectionNotices: [],
    personalOverdraft: createEmptyOverdraft('personal'),
    businessOverdraft: createEmptyOverdraft('business'),
    leasingContracts: [],
    insolvency: {
      isInsolvent: false,
      declaredDate: null,
      rehabilitationUntilDate: null,
      writtenOffDebtTotalPln: 0,
      garnishedTotalPln: 0,
      seizedAssetsLog: [],
      insolvencyCount: 0,
    },
    negotiationCache: {},
  };
}

export function getBankingState(state: SaveGame): BankingSystemState {
  if (!state.banking) {
    return createInitialBankingState(state.creditScore);
  }
  return state.banking;
}

export function getBikScore0to100(state: SaveGame): number {
  if (state.banking && typeof state.banking.bikScore === 'number' && Number.isFinite(state.banking.bikScore)) {
    return clamp(Math.round(state.banking.bikScore), 0, 100);
  }
  return score850ToBik100(state.creditScore);
}

function appendTxLocal(
  state: SaveGame,
  params: {
    date?: string;
    title: string;
    counterparty: string;
    category: TransactionCategory;
    amount: number;
  }
): SaveGame {
  const amount = round2(params.amount);
  const currentBank = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
  const nextBankBalance = round2(currentBank + amount);
  const tx: BankTransaction = {
    id: uid('tx'),
    date: params.date ?? state.currentDate,
    title: params.title,
    counterparty: params.counterparty,
    category: params.category,
    amount,
    balanceAfter: nextBankBalance,
  };
  return {
    ...state,
    balance: nextBankBalance,
    bankBalance: nextBankBalance,
    transactions: [tx, ...state.transactions].slice(0, 350),
  };
}

function appendEventLocal(state: SaveGame, ev: Omit<LifeEventItem, 'id'>): SaveGame {
  return {
    ...state,
    events: [{ id: uid('ev'), ...ev }, ...state.events].slice(0, 120),
  };
}

function appendBizLedgerLocal(
  biz: NonNullable<SaveGame['business']>,
  entry: Omit<MBiznesLedgerItem, 'id' | 'balanceAfter'>,
  nextBalance: number
): MBiznesLedgerItem[] {
  const item: MBiznesLedgerItem = {
    id: uid('mbiz_tx'),
    ...entry,
    balanceAfter: round2(nextBalance),
  };
  return [item, ...(biz.ledger || [])].slice(0, 120);
}

function hasConvictionLocal(state: SaveGame): boolean {
  const legal = state.legal;
  if (!legal) return (state.jailMonthsServed || 0) > 0;
  if (legal.verdicts?.some((v) => v.isConviction)) return true;
  if (legal.prisonSentence && legal.prisonSentence.remainingMinutes > 0) return true;
  return false;
}

function isBankBlockedLocal(state: SaveGame): { blocked: boolean; untilDate: string | null; reason: string | null } {
  if (typeof state.bankAccountBlockedUntilDate === 'string' && state.bankAccountBlockedUntilDate > state.currentDate) {
    return {
      blocked: true,
      untilDate: state.bankAccountBlockedUntilDate,
      reason: state.bankAccountBlockReason || 'Tymczasowa blokada rachunku bankowego (AML).',
    };
  }
  return { blocked: false, untilDate: null, reason: null };
}

export function applyBikScoreDelta(
  state: SaveGame,
  delta0to100: number,
  params: {
    date?: string;
    eventType: BikEventType;
    title: string;
    detail: string;
    loanId?: string;
  }
): SaveGame {
  const banking = getBankingState(state);
  const currentBik = getBikScore0to100(state);
  const nextBik = clamp(Math.round(currentBik + delta0to100), 0, 100);
  const next850 = bik100ToScore850(nextBik);
  const entry: BikHistoryEntry = {
    id: uid('bik'),
    date: params.date || state.currentDate,
    eventType: params.eventType,
    title: params.title,
    detail: params.detail,
    delta0to100: nextBik - currentBik,
    scoreAfter0to100: nextBik,
    loanId: params.loanId,
  };
  return {
    ...state,
    creditScore: next850,
    banking: {
      ...banking,
      bikScore: nextBik,
      bikHistory: [entry, ...banking.bikHistory].slice(0, 120),
    },
  };
}

export interface PersonalFinancialProfile {
  ageYears: number;
  monthlyJobIncomeNet: number;
  monthlyBusinessOwnerIncome: number;
  monthlyOtherIncome: number;
  totalMonthlyIncome: number;
  monthlyHousingCost: number;
  monthlyLivingBaseCost: number;
  monthlyVehicleUpkeep: number;
  monthlyExistingLoanInstallments: number;
  monthlyPersonalLeasingCost: number;
  monthlyOverdraftInterest: number;
  totalMonthlyExpenses: number;
  freeMonthlyCashflow: number;
  dtiPct: number;
  liquidBankPln: number;
  savingsPln: number;
  portfolioPln: number;
  totalActivePersonalDebtPln: number;
  activePersonalLoansCount: number;
  activeNonBankLoansCount: number;
  hasFullTimeJob: boolean;
  jobTitle: string | null;
  jobCategory: string | null;
  monthsWorkedCurrentJob: number;
  hasCriminalRecord: boolean;
  isWanted: boolean;
  hasCollection: boolean;
  isInsolvent: boolean;
  bankBlocked: boolean;
}

export function computePersonalFinancialProfile(state: SaveGame): PersonalFinancialProfile {
  const ageYears = getExactAge(state.birthDate, state.currentDate).years;
  const banking = getBankingState(state);
  const activeJob = JOBS_CATALOG.find((j) => j.id === state.currentJobId) || null;
  const convicted = hasConvictionLocal(state);

  // Job net income
  let monthlyJobIncomeNet = 0;
  if (activeJob) {
    const taxRate = activeJob.category === 'etat' ? (ageYears < 26 ? 0.14 : 0.24) : ageYears < 26 ? 0.04 : 0.16;
    const seniorityMult = 1 + Math.min(0.25, (state.monthsWorkedCurrentJob || 0) * 0.01);
    monthlyJobIncomeNet = round2(activeJob.grossMonthly * seniorityMult * (1 - taxRate));
  }

  // Business profit attribution to owner
  const bizProfile = computeBusinessCreditProfile(state);
  const monthlyBusinessOwnerIncome = bizProfile.active
    ? Math.max(0, round2(bizProfile.estimatedMonthlyNetProfit * 0.72))
    : 0;

  // Investment + P2P/freelance baseline
  let portfolioPln = 0;
  for (const [sym, h] of Object.entries(state.holdings || {})) {
    if (!h || h.quantity <= 0) continue;
    const asset = state.market.find((m) => m.symbol === sym);
    if (asset) portfolioPln += h.quantity * asset.currentPrice;
  }
  portfolioPln = round2(portfolioPln);
  const monthlyOtherIncome = round2(portfolioPln * 0.004 + (state.p2pCarRental?.totalEarningsAllTime ? Math.min(1800, state.p2pCarRental.totalEarningsAllTime * 0.05) : 0));

  const totalMonthlyIncome = round2(monthlyJobIncomeNet + monthlyBusinessOwnerIncome + monthlyOtherIncome);

  // Expenses
  let monthlyHousingCost = 0;
  if (state.adulthoodHousing?.livingStatus === 'homeless') {
    monthlyHousingCost = 0;
  } else if (state.realEstate?.mode === 'rent' || state.housing === 'rent') {
    const prop = PROPERTIES_CATALOG.find((p) => p.id === state.realEstate?.propertyId);
    monthlyHousingCost = prop ? prop.rentMonthly + prop.utilitiesMonthly : 1650;
  } else if (state.realEstate?.mode === 'owned') {
    const prop = PROPERTIES_CATALOG.find((p) => p.id === state.realEstate?.propertyId);
    monthlyHousingCost = prop ? prop.utilitiesMonthly : 650;
  } else {
    monthlyHousingCost = 350; // with parents
  }

  const ownedActiveCars = (state.ownedCars || []).filter((c) => !c.confiscatedByPolice && !c.repossessedByLessor && c.vehicleStatus !== 'skradziony');
  const monthlyVehicleUpkeep = round2(
    ownedActiveCars.reduce((sum, c) => sum + (c.acMonthlyPremium || 120) + 180, 0)
  );
  const monthlyLivingBaseCost = state.adulthoodHousing?.livingStatus === 'parents' ? 450 : 1050;

  const activePersonalLoans = (state.bankLoans || []).filter(
    (l) => l.status !== 'paid' && l.scope !== 'business'
  );
  const monthlyExistingLoanInstallments = round2(
    activePersonalLoans.reduce((sum, l) => sum + (l.monthlyInstallment || 0), 0) +
      (state.familyLoans || []).filter((f) => !f.repaid).reduce((sum, f) => sum + Math.min(f.remaining, 350), 0)
  );

  const personalLeases = (banking.leasingContracts || []).filter(
    (lc) => lc.scope === 'personal' && (lc.status === 'active' || lc.status === 'overdue' || lc.status === 'collection')
  );
  const carDealerLeases = ownedActiveCars
    .filter((c) => c.financingType === 'leasing' && (c.leasingMonthsLeft ?? 0) > 0)
    .reduce((sum, c) => sum + (c.leasingMonthly || 0), 0);
  const monthlyPersonalLeasingCost = round2(
    personalLeases.reduce((sum, lc) => sum + lc.monthlyPaymentPln, 0) + carDealerLeases
  );

  const monthlyOverdraftInterest = banking.personalOverdraft.active
    ? round2((banking.personalOverdraft.usedPln * (banking.personalOverdraft.apr / 100)) / 12)
    : 0;

  const totalMonthlyExpenses = round2(
    monthlyHousingCost +
      monthlyLivingBaseCost +
      monthlyVehicleUpkeep +
      monthlyExistingLoanInstallments +
      monthlyPersonalLeasingCost +
      monthlyOverdraftInterest
  );

  const freeMonthlyCashflow = round2(totalMonthlyIncome - totalMonthlyExpenses);
  const totalDebtPayments = round2(monthlyExistingLoanInstallments + monthlyPersonalLeasingCost + monthlyOverdraftInterest);
  const dtiPct =
    totalMonthlyIncome > 0
      ? round2(Math.min(250, (totalDebtPayments / totalMonthlyIncome) * 100))
      : totalDebtPayments > 0
        ? 200
        : 0;

  const totalActivePersonalDebtPln = round2(
    activePersonalLoans.reduce((s, l) => s + l.remainingBalance + l.penaltyAccrued, 0) +
      banking.personalOverdraft.usedPln +
      banking.personalOverdraft.accruedInterestPln +
      personalLeases.reduce((s, lc) => s + lc.remainingDebtPln + lc.penaltyAccrued, 0)
  );

  return {
    ageYears,
    monthlyJobIncomeNet,
    monthlyBusinessOwnerIncome,
    monthlyOtherIncome,
    totalMonthlyIncome,
    monthlyHousingCost,
    monthlyLivingBaseCost,
    monthlyVehicleUpkeep,
    monthlyExistingLoanInstallments,
    monthlyPersonalLeasingCost,
    monthlyOverdraftInterest,
    totalMonthlyExpenses,
    freeMonthlyCashflow,
    dtiPct,
    liquidBankPln: round2(typeof state.bankBalance === 'number' ? state.bankBalance : state.balance),
    savingsPln: round2(state.savingsBalance || 0),
    portfolioPln,
    totalActivePersonalDebtPln,
    activePersonalLoansCount: activePersonalLoans.length,
    activeNonBankLoansCount: activePersonalLoans.filter((l) => l.isNonBank || l.financingCategory === 'non_bank').length,
    hasFullTimeJob: Boolean(activeJob && activeJob.category === 'etat' && !convicted),
    jobTitle: activeJob?.title ?? null,
    jobCategory: activeJob?.category ?? null,
    monthsWorkedCurrentJob: Math.max(0, state.monthsWorkedCurrentJob || 0),
    hasCriminalRecord: convicted,
    isWanted: Boolean(state.legal?.wantedByPolice),
    hasCollection:
      (state.bankLoans || []).some((l) => l.status === 'collection') ||
      banking.leasingContracts.some((lc) => lc.status === 'collection'),
    isInsolvent: Boolean(banking.insolvency?.isInsolvent),
    bankBlocked: isBankBlockedLocal(state).blocked,
  };
}

export interface BusinessCreditProfile {
  active: boolean;
  companyName: string;
  companyAgeDays: number;
  companyAgeMonths: number;
  businessBalancePln: number;
  estimatedMonthlyRevenue: number;
  estimatedMonthlyCosts: number;
  estimatedMonthlyNetProfit: number;
  totalRevenueAllTime: number;
  totalNetProfitAllTime: number;
  totalTaxesPaidAllTime: number;
  unpaidTaxZusCount: number;
  unpaidTaxZusAmount: number;
  overdueObligationsCount: number;
  sealedPlotsCount: number;
  hasActiveCrisis: boolean;
  ownedPlotsCount: number;
  activeMachineryLeasesCount: number;
  existingBusinessDebtPln: number;
  existingBusinessMonthlyInstallments: number;
  maxBusinessCreditCapacity: number;
  remainingBusinessCapacity: number;
  businessRatingLabel: string;
  riskNotes: string[];
}

export function computeBusinessCreditProfile(state: SaveGame): BusinessCreditProfile {
  const biz = state.business;
  const banking = getBankingState(state);
  if (!biz || biz.status !== 'active') {
    return {
      active: false,
      companyName: 'Brak zarejestrowanej firmy',
      companyAgeDays: 0,
      companyAgeMonths: 0,
      businessBalancePln: 0,
      estimatedMonthlyRevenue: 0,
      estimatedMonthlyCosts: 0,
      estimatedMonthlyNetProfit: 0,
      totalRevenueAllTime: 0,
      totalNetProfitAllTime: 0,
      totalTaxesPaidAllTime: 0,
      unpaidTaxZusCount: 0,
      unpaidTaxZusAmount: 0,
      overdueObligationsCount: 0,
      sealedPlotsCount: 0,
      hasActiveCrisis: false,
      ownedPlotsCount: 0,
      activeMachineryLeasesCount: 0,
      existingBusinessDebtPln: 0,
      existingBusinessMonthlyInstallments: 0,
      maxBusinessCreditCapacity: 0,
      remainingBusinessCapacity: 0,
      businessRatingLabel: 'Brak firmy mBiznes',
      riskNotes: ['Załóż firmę mBiznes w placówce mBanku, aby uzyskać dostęp do kredytów firmowych i leasingu maszyn.'],
    };
  }

  const companyAgeDays = Math.max(
    1,
    biz.activatedDate ? Math.max(1, diffDaysISO(biz.activatedDate, state.currentDate)) : 1
  );
  const companyAgeMonths = round2(companyAgeDays / 30);

  // Project monthly revenue/costs using active plots + accrued metrics
  const daysElapsedInMonth = Math.max(1, Number(state.currentDate.slice(8, 10)) || 1);
  const projectedMonthRev = round2(((biz.monthlyAccruedRevenue || 0) / daysElapsedInMonth) * 30);
  const projectedMonthCost = round2(((biz.monthlyAccruedCosts || 0) / daysElapsedInMonth) * 30);
  const avgHistDailyRev = companyAgeDays > 0 ? (biz.totalRevenueAllTime || 0) / companyAgeDays : 0;
  const avgHistDailyProfit = companyAgeDays > 0 ? (biz.totalNetProfitAllTime || 0) / companyAgeDays : 0;

  const estimatedMonthlyRevenue = round2(Math.max(projectedMonthRev, avgHistDailyRev * 30));
  const estimatedMonthlyCosts = round2(Math.max(projectedMonthCost, estimatedMonthlyRevenue - avgHistDailyProfit * 30));
  const estimatedMonthlyNetProfit = round2(
    projectedMonthRev > 0 ? projectedMonthRev - projectedMonthCost : avgHistDailyProfit * 30
  );

  const unpaidObligations = (biz.obligations || []).filter((o) => o.status === 'unpaid' || o.status === 'enforced');
  const unpaidTaxZus = unpaidObligations.filter((o) => o.category === 'tax' || o.category === 'fine');
  const unpaidTaxZusAmount = round2(unpaidTaxZus.reduce((s, o) => s + o.amount + (o.interestAccrued || 0), 0));
  const overdueObligationsCount = unpaidObligations.filter(
    (o) => o.status === 'enforced' || (o.status === 'unpaid' && o.dueDate < state.currentDate)
  ).length;
  const sealedPlotsCount = (biz.ownedPlots || []).filter((p) => Boolean(p.closedByAuthorityReason)).length;
  const hasActiveCrisis = Boolean(biz.activeCrisis);

  const activeBizLoans = (state.bankLoans || []).filter(
    (l) => l.status !== 'paid' && l.scope === 'business'
  );
  const activeBizLeases = (banking.leasingContracts || []).filter(
    (lc) => lc.scope === 'business' && (lc.status === 'active' || lc.status === 'overdue' || lc.status === 'collection')
  );
  const existingBusinessDebtPln = round2(
    activeBizLoans.reduce((s, l) => s + l.remainingBalance + l.penaltyAccrued, 0) +
      activeBizLeases.reduce((s, lc) => s + lc.remainingDebtPln + lc.penaltyAccrued, 0) +
      banking.businessOverdraft.usedPln
  );
  const existingBusinessMonthlyInstallments = round2(
    activeBizLoans.reduce((s, l) => s + l.monthlyInstallment, 0) +
      activeBizLeases.reduce((s, lc) => s + lc.monthlyPaymentPln, 0)
  );

  const bik100 = getBikScore0to100(state);
  const tenureMult =
    companyAgeMonths >= 24
      ? 2.2
      : companyAgeMonths >= 12
        ? 1.75
        : companyAgeMonths >= 6
          ? 1.35
          : companyAgeMonths >= 2
            ? 1.05
            : 0.7;
  const profitBase = Math.max(0, estimatedMonthlyNetProfit);
  const revBase = Math.max(0, estimatedMonthlyRevenue);
  const plotsEquity = (biz.ownedPlots || []).length * 45000;
  const bikMult = clamp(0.45 + (bik100 / 100) * 1.15, 0.35, 1.65);

  let rawCapacity =
    (profitBase * 18 + revBase * 4.5 + Math.max(0, biz.totalNetProfitAllTime || 0) * 0.4 + plotsEquity) *
    tenureMult *
    bikMult;

  const riskNotes: string[] = [];
  if (overdueObligationsCount > 0) {
    rawCapacity *= 0.35;
    riskNotes.push(`Zaległe płatności US/ZUS/PIP (${overdueObligationsCount} szt.) obniżają zdolność firmy o 65%.`);
  }
  if (sealedPlotsCount > 0) {
    rawCapacity *= 0.45;
    riskNotes.push(`Zaplombowane lokale przez kontrole (${sealedPlotsCount}) obniżają ocenę wiarygodności.`);
  }
  if (hasActiveCrisis) {
    rawCapacity *= 0.65;
    riskNotes.push('Aktywny kryzys operacyjny w firmie zwiększa marżę ryzyka banku.');
  }
  if (estimatedMonthlyNetProfit <= 0 && companyAgeDays > 7) {
    riskNotes.push('Niska lub ujemna bieżąca rentowność netto ogranicza wysokie kredyty inwestycyjne.');
  }
  if (companyAgeMonths < 1) {
    riskNotes.push('Krótki staż firmy (< 1 mies.) — na start dostępne mniejsze limity obrotowe.');
  } else {
    riskNotes.push(`Staż działalności (${Math.round(companyAgeDays)} dni) i zysk netto (${formatPLN(estimatedMonthlyNetProfit)}/mies.) budują zdolność firmy.`);
  }

  const maxBusinessCreditCapacity = clamp(Math.round(rawCapacity / 500) * 500, 10000, 4000000);
  const remainingBusinessCapacity = Math.max(0, round2(maxBusinessCreditCapacity - existingBusinessDebtPln));

  let businessRatingLabel = 'Rozwijająca się firma';
  if (overdueObligationsCount > 0 || sealedPlotsCount > 0) {
    businessRatingLabel = 'Podwyższone ryzyko US/ZUS';
  } else if (estimatedMonthlyNetProfit >= 25000 && companyAgeMonths >= 3) {
    businessRatingLabel = 'Klasa Premium Corporate (AA)';
  } else if (estimatedMonthlyNetProfit >= 8000) {
    businessRatingLabel = 'Dobra rentowność biznesowa (A)';
  } else if (estimatedMonthlyNetProfit <= 0) {
    businessRatingLabel = 'Okres rozruchowy / strata';
  }

  return {
    active: true,
    companyName: biz.companyName,
    companyAgeDays,
    companyAgeMonths,
    businessBalancePln: round2(biz.businessBalance || 0),
    estimatedMonthlyRevenue,
    estimatedMonthlyCosts,
    estimatedMonthlyNetProfit,
    totalRevenueAllTime: round2(biz.totalRevenueAllTime || 0),
    totalNetProfitAllTime: round2(biz.totalNetProfitAllTime || 0),
    totalTaxesPaidAllTime: round2(biz.totalTaxesPaidAllTime || 0),
    unpaidTaxZusCount: unpaidTaxZus.length,
    unpaidTaxZusAmount,
    overdueObligationsCount,
    sealedPlotsCount,
    hasActiveCrisis,
    ownedPlotsCount: (biz.ownedPlots || []).length,
    activeMachineryLeasesCount: activeBizLeases.filter((l) => l.kind === 'machinery').length,
    existingBusinessDebtPln,
    existingBusinessMonthlyInstallments,
    maxBusinessCreditCapacity,
    remainingBusinessCapacity,
    businessRatingLabel,
    riskNotes,
  };
}

export interface GuarantorOptionInfo {
  id: GuarantorOptionId;
  label: string;
  roleLabel: 'Brak' | 'Poręczyciel' | 'Współkredytobiorca';
  available: boolean;
  reasonIfUnavailable?: string;
  addedMonthlyIncomePln: number;
  bikEffectiveBonus: number;
  aprDiscountPct: number;
  dtiToleranceBonusPct: number;
}

export function getGuarantorOptions(state: SaveGame): GuarantorOptionInfo[] {
  const famRel = state.startPreferences?.familyRelation || 'wspierajace';
  const noContact = famRel === 'brak_kontaktu';
  const trust = state.trust || 0;
  const wealth = state.familyProfile?.wealthTier || 'srednia';
  const parentBaseIncome =
    wealth === 'bardzo_bogata'
      ? 7200
      : wealth === 'zamozna'
        ? 4800
        : wealth === 'srednia'
          ? 2900
          : 1700;

  const mamaName = state.familyProfile?.mama?.firstName || 'Mama';
  const tataName = state.familyProfile?.tata?.firstName || 'Tata';
  const hasActiveOverdue = (state.bankLoans || []).some((l) => l.status === 'overdue' || l.status === 'collection');
  const activePartnerMatch = (state.datingPortal?.matches || []).find(
    (m) => !m.blocked && (m.stage === 'relationship' || m.stage === 'engaged' || m.stage === 'cohabiting')
  );
  const partnerName = activePartnerMatch ? 'Partner / Partnerka ze związku' : null;
  const bizActive = state.business?.status === 'active';

  return [
    {
      id: 'none',
      label: 'Wnioskuję samodzielnie',
      roleLabel: 'Brak',
      available: true,
      addedMonthlyIncomePln: 0,
      bikEffectiveBonus: 0,
      aprDiscountPct: 0,
      dtiToleranceBonusPct: 0,
    },
    {
      id: 'mama_guarantor',
      label: `${mamaName} — Poręczyciel`,
      roleLabel: 'Poręczyciel',
      available: !noContact && trust >= 40 && !hasActiveOverdue,
      reasonIfUnavailable: noContact
        ? 'Brak kontaktu z rodziną'
        : hasActiveOverdue
          ? 'Rodzina nie poręczy przy zaległych ratach'
          : trust < 40
            ? 'Wymagane zaufanie rodziny min. 40/100'
            : undefined,
      addedMonthlyIncomePln: Math.round(parentBaseIncome * 0.45),
      bikEffectiveBonus: 8,
      aprDiscountPct: 0.6,
      dtiToleranceBonusPct: 8,
    },
    {
      id: 'tata_coborrower',
      label: `${tataName} — Współkredytobiorca`,
      roleLabel: 'Współkredytobiorca',
      available: !noContact && trust >= 58 && !hasActiveOverdue,
      reasonIfUnavailable: noContact
        ? 'Brak kontaktu z rodziną'
        : hasActiveOverdue
          ? 'Brak zgody przy aktywnych zaległościach'
          : trust < 58
            ? 'Wymagane zaufanie rodziny min. 58/100'
            : undefined,
      addedMonthlyIncomePln: parentBaseIncome,
      bikEffectiveBonus: 12,
      aprDiscountPct: 1.0,
      dtiToleranceBonusPct: 12,
    },
    {
      id: 'partner_coborrower',
      label: partnerName ? `${partnerName} — Współkredytobiorca` : 'Partner / Partnerka — Współkredytobiorca',
      roleLabel: 'Współkredytobiorca',
      available: Boolean(partnerName) && !hasActiveOverdue,
      reasonIfUnavailable: !partnerName
        ? 'Wymaga stałego partnera (Blisko.pl)'
        : 'Niedostępne przy aktywnych opóźnieniach w spłacie',
      addedMonthlyIncomePln: 3600,
      bikEffectiveBonus: 7,
      aprDiscountPct: 0.7,
      dtiToleranceBonusPct: 10,
    },
    {
      id: 'business_partner',
      label: 'Wspólnik / Kontrahent mBiznes (Poręczenie)',
      roleLabel: 'Poręczyciel',
      available: Boolean(bizActive && (state.business?.ownedPlots?.length || 0) >= 1 && !hasActiveOverdue),
      reasonIfUnavailable: !bizActive
        ? 'Wymaga aktywnej firmy mBiznes'
        : (state.business?.ownedPlots?.length || 0) < 1
          ? 'Wymaga co najmniej 1 posiadanego lokalu/działki firmowej'
          : 'Wymaga czystej historii spłat firmy',
      addedMonthlyIncomePln: 4500,
      bikEffectiveBonus: 9,
      aprDiscountPct: 0.8,
      dtiToleranceBonusPct: 10,
    },
  ];
}

export interface CollateralOptionInfo {
  key: string;
  type: CollateralType;
  assetId?: string;
  label: string;
  estimatedValuePln: number;
  aprDiscountPct: number;
  capacityBoostPln: number;
}

export function getCollateralOptions(state: SaveGame): CollateralOptionInfo[] {
  const list: CollateralOptionInfo[] = [
    {
      key: 'none',
      type: 'none',
      label: 'Brak zabezpieczenia rzeczowego',
      estimatedValuePln: 0,
      aprDiscountPct: 0,
      capacityBoostPln: 0,
    },
  ];

  if ((state.savingsBalance || 0) >= 2000) {
    const val = round2(state.savingsBalance || 0);
    list.push({
      key: 'savings_pledge',
      type: 'savings_pledge',
      label: `Blokada konta oszczędnościowego (${formatPLN(val)})`,
      estimatedValuePln: val,
      aprDiscountPct: 1.2,
      capacityBoostPln: round2(val * 0.9),
    });
  }

  let portfolioVal = 0;
  for (const [sym, h] of Object.entries(state.holdings || {})) {
    if (!h || h.quantity <= 0) continue;
    const asset = state.market.find((m) => m.symbol === sym);
    if (asset) portfolioVal += h.quantity * asset.currentPrice;
  }
  if (portfolioVal >= 5000) {
    const val = round2(portfolioVal);
    list.push({
      key: 'portfolio_pledge',
      type: 'portfolio_pledge',
      label: `Zastaw portfela giełdowego (${formatPLN(val)})`,
      estimatedValuePln: val,
      aprDiscountPct: 0.9,
      capacityBoostPln: round2(val * 0.65),
    });
  }

  for (const car of state.ownedCars || []) {
    if (
      car.confiscatedByPolice ||
      car.repossessedByLessor ||
      car.vehicleStatus === 'skradziony' ||
      car.isFamilyLoaner ||
      car.financingType === 'leasing' ||
      car.linkedLoanId
    ) {
      continue;
    }
    const val = round2(car.currentValue || car.purchasePrice || 12000);
    list.push({
      key: `vehicle:${car.id}`,
      type: 'vehicle',
      assetId: car.id,
      label: `Zastaw pojazdu: ${car.config.brand} ${car.config.modelName} (${formatPLN(val)})`,
      estimatedValuePln: val,
      aprDiscountPct: 1.1,
      capacityBoostPln: round2(val * 0.72),
    });
  }

  for (const pid of state.realEstate?.ownedPropertyIds || []) {
    const prop = PROPERTIES_CATALOG.find((p) => p.id === pid);
    if (!prop) continue;
    list.push({
      key: `real_estate:${pid}`,
      type: 'real_estate',
      assetId: pid,
      label: `Hipoteka na nieruchomości: ${prop.shortName} (${formatPLN(prop.buyPrice)})`,
      estimatedValuePln: prop.buyPrice,
      aprDiscountPct: 2.1,
      capacityBoostPln: round2(prop.buyPrice * 0.8),
    });
  }

  for (const plot of state.business?.ownedPlots || []) {
    if (plot.closedByAuthorityReason) continue;
    const val = round2(plot.purchasePrice || 120000);
    const plotName = plot.customUnitName || getBusinessPlotById(plot.plotId).name;
    list.push({
      key: `business_plot:${plot.plotId}`,
      type: 'business_plot',
      assetId: plot.plotId,
      label: `Zastaw lokalu firmowego: ${plotName} (${formatPLN(val)})`,
      estimatedValuePln: val,
      aprDiscountPct: 1.7,
      capacityBoostPln: round2(val * 0.75),
    });
  }

  return list;
}

export interface CreditSimulationInput {
  offerId: BankLoanProductId;
  amount: number;
  termMonths: number;
  installmentType?: InstallmentType;
  downPaymentPln?: number;
  collateralKey?: string;
  guarantorId?: GuarantorOptionId;
  consolidationLoanIds?: string[];
}

export interface CreditSimulationResult {
  offer: BankFinancingOffer;
  approved: boolean;
  requestedGrossAmount: number;
  downPaymentPln: number;
  financedPrincipal: number;
  commissionFeePln: number;
  netDisbursedPln: number;
  baseApr: number;
  negotiatedDiscountPct: number;
  collateralAprDiscountPct: number;
  guarantorAprDiscountPct: number;
  appliedApr: number;
  installmentType: InstallmentType;
  firstMonthlyInstallment: number;
  avgMonthlyInstallment: number;
  totalInterestPln: number;
  totalRepaymentPln: number;
  maxApprovedPrincipal: number;
  effectiveBik100: number;
  requiredBik100: number;
  projectedDtiPct: number;
  maxAllowedDtiPct: number;
  reasons: string[];
  positiveFactors: string[];
  warnings: string[];
  collateralUsed: CollateralOptionInfo;
  guarantorUsed: GuarantorOptionInfo;
  personalProfile: PersonalFinancialProfile;
  businessProfile: BusinessCreditProfile;
}

export function getNegotiationCacheKey(offerId: string, date: string): string {
  return `${offerId}:${date.slice(0, 7)}`;
}

export function negotiateOfferApr(
  state: SaveGame,
  params: {
    offerId: BankLoanProductId;
    downPaymentPct?: number;
    collateralKey?: string;
    guarantorId?: GuarantorOptionId;
  }
): { nextState: SaveGame; success: boolean; discountPct: number; message: string } {
  const banking = getBankingState(state);
  const offer = getBankOfferById(params.offerId);
  const bankSpec = BANK_INSTITUTIONS[offer.bankId];
  const cacheKey = getNegotiationCacheKey(offer.id, state.currentDate);
  const existing = banking.negotiationCache[cacheKey];

  if (existing?.locked) {
    return {
      nextState: state,
      success: existing.discountPct > 0,
      discountPct: existing.discountPct,
      message: existing.note,
    };
  }

  const bik100 = getBikScore0to100(state);
  const personal = computePersonalFinancialProfile(state);
  const biz = computeBusinessCreditProfile(state);
  const collateral = getCollateralOptions(state).find((c) => c.key === params.collateralKey);
  const guarantor = getGuarantorOptions(state).find((g) => g.id === params.guarantorId);

  let score = 0;
  if (bik100 >= 75) score += 40;
  else if (bik100 >= 58) score += 25;
  else if (bik100 >= 42) score += 10;
  else score -= 15;

  if ((params.downPaymentPct || 0) >= 20) score += 20;
  else if ((params.downPaymentPct || 0) >= 10) score += 10;

  if (collateral && collateral.type !== 'none') score += 20;
  if (guarantor && guarantor.id !== 'none' && guarantor.available) score += 12;
  if (personal.totalMonthlyIncome >= 10000 || (biz.active && biz.estimatedMonthlyNetProfit >= 8000)) score += 22;
  if (personal.hasCollection || personal.isInsolvent) score -= 60;

  const paidLoansCount = (state.bankLoans || []).filter((l) => l.status === 'paid').length;
  score += Math.min(20, paidLoansCount * 6);

  let discountPct = 0;
  let note = '';
  let success = false;

  if (score >= 25) {
    const rawPct = Math.min(
      offer.maxNegotiableDiscountPct,
      bankSpec.negotiationFlexibility,
      round2(0.4 + (score - 25) * 0.032)
    );
    discountPct = Math.max(0.4, round2(rawPct));
    success = true;
    note = `${bankSpec.shortName} zaakceptował negocjację marży: obniżono RRSO o -${discountPct.toFixed(2)} p.p. dzięki Twojemu BIK (${bik100}/100) i parametrom zabezpieczenia.`;
  } else {
    success = false;
    discountPct = 0;
    note = `${bankSpec.shortName} odrzucił wniosek o obniżkę marży — zbyt niski scoring BIK (${bik100}/100) lub brak wystarczającego wkładu/zabezpieczenia w tym miesiącu.`;
  }

  const nextState: SaveGame = {
    ...state,
    banking: {
      ...banking,
      negotiationCache: {
        ...banking.negotiationCache,
        [cacheKey]: {
          discountPct,
          attempts: (existing?.attempts || 0) + 1,
          lastDate: state.currentDate,
          locked: true,
          note,
        },
      },
    },
  };

  return { nextState, success, discountPct, message: note };
}

export function calculateScheduleMetrics(
  principal: number,
  apr: number,
  months: number,
  installmentType: InstallmentType
): { firstMonthlyInstallment: number; avgMonthlyInstallment: number; totalInterestPln: number; totalRepaymentPln: number } {
  if (principal <= 0 || months <= 0) {
    return { firstMonthlyInstallment: 0, avgMonthlyInstallment: 0, totalInterestPln: 0, totalRepaymentPln: 0 };
  }
  const r = apr / 100 / 12;
  if (installmentType === 'decreasing') {
    const capitalPart = principal / months;
    let totalInterest = 0;
    let firstInst = 0;
    for (let m = 0; m < months; m++) {
      const rem = principal - capitalPart * m;
      const interest = rem * r;
      const inst = capitalPart + interest;
      if (m === 0) firstInst = inst;
      totalInterest += interest;
    }
    const totalRepaymentPln = round2(principal + totalInterest);
    return {
      firstMonthlyInstallment: round2(firstInst),
      avgMonthlyInstallment: round2(totalRepaymentPln / months),
      totalInterestPln: round2(totalInterest),
      totalRepaymentPln,
    };
  }
  const equalInst = calculateMonthlyInstallment(principal, apr, months);
  const totalRepaymentPln = round2(equalInst * months);
  return {
    firstMonthlyInstallment: equalInst,
    avgMonthlyInstallment: equalInst,
    totalInterestPln: Math.max(0, round2(totalRepaymentPln - principal)),
    totalRepaymentPln,
  };
}

export function simulateCreditApplication(
  state: SaveGame,
  input: CreditSimulationInput
): CreditSimulationResult {
  const offer = getBankOfferById(input.offerId);
  const bankSpec = BANK_INSTITUTIONS[offer.bankId];
  const banking = getBankingState(state);
  const personal = computePersonalFinancialProfile(state);
  const biz = computeBusinessCreditProfile(state);
  const bik100 = getBikScore0to100(state);

  const collateral =
    getCollateralOptions(state).find((c) => c.key === (input.collateralKey || 'none')) ||
    getCollateralOptions(state)[0];
  const rawGuarantor =
    getGuarantorOptions(state).find((g) => g.id === (input.guarantorId || 'none')) ||
    getGuarantorOptions(state)[0];
  const guarantor: GuarantorOptionInfo = rawGuarantor.available
    ? rawGuarantor
    : {
        id: 'none',
        label: 'Wnioskuję samodzielnie',
        roleLabel: 'Brak',
        available: true,
        addedMonthlyIncomePln: 0,
        bikEffectiveBonus: 0,
        aprDiscountPct: 0,
        dtiToleranceBonusPct: 0,
      };

  const installmentType: InstallmentType = input.installmentType === 'decreasing' ? 'decreasing' : 'equal';
  const requestedGrossAmount = Math.max(0, round2(input.amount));
  const downPaymentPln = Math.max(0, Math.min(requestedGrossAmount * 0.85, round2(input.downPaymentPln || 0)));
  const financedPrincipal = Math.max(0, round2(requestedGrossAmount - downPaymentPln));

  const cacheKey = getNegotiationCacheKey(offer.id, state.currentDate);
  const negotiatedDiscountPct = banking.negotiationCache[cacheKey]?.discountPct || 0;
  const downPaymentPct = requestedGrossAmount > 0 ? (downPaymentPln / requestedGrossAmount) * 100 : 0;
  const downPaymentAprBonus = downPaymentPct >= 25 ? 0.8 : downPaymentPct >= 15 ? 0.45 : downPaymentPct >= 10 ? 0.25 : 0;

  const appliedApr = round2(
    Math.max(
      offer.isNonBank ? 24.0 : 4.9,
      offer.baseApr -
        negotiatedDiscountPct -
        collateral.aprDiscountPct -
        guarantor.aprDiscountPct -
        downPaymentAprBonus
    )
  );

  const commissionFeePln = round2(financedPrincipal * (offer.commissionPct / 100));
  const netDisbursedPln = round2(Math.max(0, financedPrincipal - commissionFeePln));
  const schedule = calculateScheduleMetrics(financedPrincipal, appliedApr, input.termMonths, installmentType);

  const reasons: string[] = [];
  const positiveFactors: string[] = [];
  const warnings: string[] = [];

  // Hard global gates
  if (personal.ageYears < 18) {
    reasons.push('Wnioskodawca nie ukończył 18. roku życia — brak pełnej zdolności do czynności prawnych.');
  }
  if (personal.bankBlocked) {
    reasons.push('Rachunek bankowy jest objęty blokadą AML / organów skarbowych.');
  }
  if (personal.isInsolvent) {
    reasons.push(
      `Trwa okres karencji po ogłoszeniu niewypłacalności (do ${banking.insolvency.rehabilitationUntilDate || 'odwołania'}).`
    );
  }
  if (personal.isWanted && !offer.isNonBank) {
    reasons.push('Status osoby poszukiwanej (POSZUKIWANY) w rejestrze blokuje kredyty bankowe.');
  }

  // Scope: Business vs Personal
  const isBusinessOffer = offer.scope === 'business';
  if (isBusinessOffer && !biz.active) {
    reasons.push('Kredyt firmowy wymaga aktywnej działalności gospodarczej mBiznes.');
  }
  if (isBusinessOffer && biz.active && biz.companyAgeDays < offer.minBusinessAgeDays) {
    reasons.push(
      `Zbyt krótki staż firmy (${biz.companyAgeDays} dni) — ten bank wymaga min. ${offer.minBusinessAgeDays} dni działania.`
    );
  }

  // Age logic: 18-20 has higher hurdle UNLESS high income / profitable company / strong collateral / guarantor
  const hasHighIncomeOrProfitableFirm =
    personal.totalMonthlyIncome >= 9000 ||
    (biz.active && biz.estimatedMonthlyNetProfit >= 7000 && biz.overdueObligationsCount === 0);

  if (personal.ageYears >= 18 && personal.ageYears < offer.minAge) {
    if (hasHighIncomeOrProfitableFirm || (collateral.type !== 'none' && collateral.estimatedValuePln >= financedPrincipal * 0.5) || guarantor.id !== 'none') {
      warnings.push(
        `Wiek ${personal.ageYears} lat poniżej standardu ${offer.minAge}+, ale wysokie zarobki/rentowna firma lub zabezpieczenie otworzyły indywidualną ścieżkę decyzji.`
      );
    } else {
      reasons.push(
        `Oferta ${bankSpec.shortName} standardowo wymaga 21 lat lub bardzo wysokich dochodów / rentownej firmy / zabezpieczenia.`
      );
    }
  }

  // BIK 0-100 evaluation
  const effectiveBik100 = clamp(bik100 + guarantor.bikEffectiveBonus + (collateral.type !== 'none' ? 5 : 0), 0, 100);
  const youthBikAdjustment =
    personal.ageYears < 21 && !hasHighIncomeOrProfitableFirm && !offer.isNonBank ? 6 : 0;
  const requiredBik100 = clamp(offer.minBik100 + bankSpec.minBikOffset + youthBikAdjustment, 5, 95);

  if (effectiveBik100 < requiredBik100) {
    reasons.push(
      `Niewystarczający scoring BIK: ${effectiveBik100}/100 (z uwzględnieniem wsparcia) wobec wymogu ${requiredBik100}/100.`
    );
  } else {
    positiveFactors.push(`Scoring BIK spełnia wymóg banku (${effectiveBik100}/100 ≥ ${requiredBik100}/100).`);
  }

  // Full-time job / KRK
  if (offer.requiresFullTimeJob && !personal.hasFullTimeJob) {
    reasons.push('Ta oferta wymaga aktywnej umowy o pracę na pełny etat oraz czystej kartoteki KRK.');
  }

  // Collection block
  if (personal.hasCollection) {
    if (!offer.isNonBank) {
      reasons.push('Aktywna windykacja lub egzekucja komornicza całkowicie blokuje finansowanie bankowe.');
    } else {
      warnings.push('Posiadasz sprawę windykacyjną — pożyczka pozabankowa dostępna tylko przy niewielkiej kwocie lub zabezpieczeniu.');
      if (financedPrincipal > 15000 && collateral.type === 'none') {
        reasons.push('Nawet firma pozabankowa wymaga zabezpieczenia lub mniejszej kwoty (≤ 15 000 zł) przy aktywnej windykacji.');
      }
    }
  }

  // Down payment check
  if (offer.minDownPaymentPct > 0 && downPaymentPct + 0.01 < offer.minDownPaymentPct) {
    const hasPropertyMortgageBypass = offer.category === 'mortgage' && collateral.type === 'real_estate';
    if (!hasPropertyMortgageBypass) {
      reasons.push(
        `Wymagany wkład własny minimum ${offer.minDownPaymentPct}% (brakuje ${formatPLN(
          round2((requestedGrossAmount * offer.minDownPaymentPct) / 100 - downPaymentPln)
        )}).`
      );
    }
  }

  // Check if player actually has cash/bank funds for downPaymentPln
  const sourceFunds = isBusinessOffer ? biz.businessBalancePln : personal.liquidBankPln;
  if (downPaymentPln > 0 && sourceFunds < downPaymentPln) {
    reasons.push(
      `Brak środków na opłacenie zadeklarowanego wkładu własnego (${formatPLN(downPaymentPln)} na koncie ${
        isBusinessOffer ? 'firmowym' : 'osobistym'
      }).`
    );
  }

  // Capacity & DTI simulation (separate Business vs Personal!)
  let maxApprovedPrincipal = 0;
  let projectedDtiPct = personal.dtiPct;
  const maxAllowedDtiPct = offer.maxDtiPct + guarantor.dtiToleranceBonusPct + (collateral.type !== 'none' ? 8 : 0);

  if (isBusinessOffer) {
    if (biz.overdueObligationsCount > 0) {
      reasons.push(`Zaległe zobowiązania US/ZUS/PIP w firmie (${formatPLN(biz.unpaidTaxZusAmount)}) blokują nowy kredyt firmowy.`);
    }
    if (biz.sealedPlotsCount > 0) {
      reasons.push('Co najmniej jeden lokal firmy jest zaplombowany przez organy kontrolne.');
    }

    const bizMonthlyCapPayment = Math.max(
      0,
      biz.estimatedMonthlyNetProfit * 0.65 +
        (guarantor.addedMonthlyIncomePln * 0.5) -
        biz.existingBusinessMonthlyInstallments
    );
    const bizCapacityCap = biz.remainingBusinessCapacity + collateral.capacityBoostPln + (guarantor.id !== 'none' ? 35000 : 0);
    // Reverse-estimate principal from monthly payment capacity
    const monthlyRate = appliedApr / 100 / 12;
    const annuityDenom =
      monthlyRate > 0
        ? (monthlyRate * Math.pow(1 + monthlyRate, input.termMonths)) / (Math.pow(1 + monthlyRate, input.termMonths) - 1)
        : 1 / input.termMonths;
    const cashflowCapPrincipal = bizMonthlyCapPayment > 0 ? round2(bizMonthlyCapPayment / annuityDenom) : 0;
    maxApprovedPrincipal = clamp(Math.min(offer.maxAmount, bizCapacityCap, Math.max(cashflowCapPrincipal, bizCapacityCap * 0.5)), 0, offer.maxAmount);

    const bizMonthlyRevenueSafe = Math.max(1, biz.estimatedMonthlyRevenue);
    projectedDtiPct = round2(
      ((biz.existingBusinessMonthlyInstallments + schedule.firstMonthlyInstallment) / bizMonthlyRevenueSafe) * 100
    );

    if (biz.estimatedMonthlyRevenue <= 0 && biz.totalRevenueAllTime <= 0 && collateral.type === 'none') {
      reasons.push('Firma nie wygenerowała jeszcze przychodów ani zysku — uruchom działalność na działce lub dodaj zabezpieczenie.');
    } else if (financedPrincipal > maxApprovedPrincipal) {
      reasons.push(
        `Wnioskowana kwota (${formatPLN(financedPrincipal)}) przekracza zdolność firmy (${formatPLN(maxApprovedPrincipal)}). Zysk netto firmy: ${formatPLN(biz.estimatedMonthlyNetProfit)}/mies.`
      );
    } else {
      positiveFactors.push(
        `Zdolność kredytowa firmy mBiznes (${formatPLN(maxApprovedPrincipal)}) pokrywa wnioskowany kredyt.`
      );
    }
  } else {
    // Personal creditworthiness!
    // If consolidation: replace selected existing loans' monthly installments instead of stacking!
    const consolidatedLoans =
      offer.category === 'consolidation' && Array.isArray(input.consolidationLoanIds)
        ? (state.bankLoans || []).filter((l) => l.status !== 'paid' && input.consolidationLoanIds!.includes(l.id))
        : [];
    const consolidatedMonthlySaved = consolidatedLoans.reduce((s, l) => s + l.monthlyInstallment, 0);

    const effectiveMonthlyIncome = round2(personal.totalMonthlyIncome + guarantor.addedMonthlyIncomePln);
    const effectiveExistingDebtPayments = Math.max(
      0,
      round2(
        personal.monthlyExistingLoanInstallments +
          personal.monthlyPersonalLeasingCost +
          personal.monthlyOverdraftInterest -
          consolidatedMonthlySaved
      )
    );
    const newTotalDebtPayments = round2(effectiveExistingDebtPayments + schedule.firstMonthlyInstallment);
    projectedDtiPct =
      effectiveMonthlyIncome > 0
        ? round2((newTotalDebtPayments / effectiveMonthlyIncome) * 100)
        : 200;

    const freeIncomeAfterCosts = round2(
      effectiveMonthlyIncome -
        (personal.monthlyHousingCost + personal.monthlyLivingBaseCost + personal.monthlyVehicleUpkeep + effectiveExistingDebtPayments)
    );

    const bikMult = clamp(0.35 + (effectiveBik100 / 100) * 1.35, 0.3, 1.75);
    const ageMult =
      personal.ageYears >= 25
        ? 1.25
        : personal.ageYears >= 21
          ? 1.1
          : hasHighIncomeOrProfitableFirm
            ? 1.05
            : 0.55;

    const maxInstallmentAllowed = Math.max(
      0,
      Math.min(
        freeIncomeAfterCosts * 0.85,
        (effectiveMonthlyIncome * (maxAllowedDtiPct / 100)) - effectiveExistingDebtPayments
      )
    );

    const monthlyRate = appliedApr / 100 / 12;
    const annuityDenom =
      monthlyRate > 0
        ? (monthlyRate * Math.pow(1 + monthlyRate, input.termMonths)) / (Math.pow(1 + monthlyRate, input.termMonths) - 1)
        : 1 / input.termMonths;

    const incomeBasedPrincipal = maxInstallmentAllowed > 0 ? round2((maxInstallmentAllowed / annuityDenom) * bikMult * ageMult) : 0;

    // Non-bank loans explicitly remain accessible even with active bank loans!
    if (offer.isNonBank) {
      const nonBankCapBase =
        effectiveMonthlyIncome > 0
          ? Math.max(8000, effectiveMonthlyIncome * 6.5)
          : personal.savingsPln > 0 || collateral.estimatedValuePln > 0
            ? 18000
            : 5000;
      maxApprovedPrincipal = clamp(
        round2(Math.min(offer.maxAmount, nonBankCapBase + collateral.capacityBoostPln * 0.6)),
        0,
        offer.maxAmount
      );

      if (personal.activePersonalLoansCount > 0) {
        positiveFactors.push(
          `Pożyczka pozabankowa akceptuje Twoje aktywne kredyty (${personal.activePersonalLoansCount} szt.) bez blokady bankowej.`
        );
      }
      if (personal.activeNonBankLoansCount >= 5) {
        reasons.push('Osiągnięto maksymalny limit 5 aktywnych pożyczek pozabankowych.');
      } else if (projectedDtiPct > maxAllowedDtiPct && collateral.type === 'none' && guarantor.id === 'none') {
        reasons.push(
          `Zbyt wysokie łączne obciążenie ratami (DTI ${projectedDtiPct.toFixed(0)}% > maks. ${maxAllowedDtiPct}% dla pożyczek pozabankowych). Zmniejsz kwotę lub wydłuż okres spłaty.`
        );
      } else if (financedPrincipal > maxApprovedPrincipal) {
        reasons.push(
          `Kwota ${formatPLN(financedPrincipal)} przekracza limit pozabankowy (${formatPLN(maxApprovedPrincipal)}).`
        );
      }
    } else {
      // Standard Bank Evaluation
      const youthCap =
        personal.ageYears < 21 && !hasHighIncomeOrProfitableFirm && guarantor.id === 'none' && collateral.type === 'none'
          ? 25000
          : offer.maxAmount;
      maxApprovedPrincipal = clamp(
        round2(Math.min(offer.maxAmount, youthCap, incomeBasedPrincipal + collateral.capacityBoostPln)),
        0,
        offer.maxAmount
      );

      if (effectiveMonthlyIncome <= 0 && collateral.type === 'none') {
        reasons.push(
          'Brak regularnych dochodów (praca, firma lub współkredytobiorca) — bank odrzuca kredyt bez zabezpieczenia.'
        );
      } else {
        if (projectedDtiPct > maxAllowedDtiPct) {
          reasons.push(
            `Wskaźnik zadłużenia do dochodu (DTI ${projectedDtiPct.toFixed(0)}%) przekracza limit banku (${maxAllowedDtiPct}%).`
          );
        }
        if (schedule.firstMonthlyInstallment > Math.max(0, freeIncomeAfterCosts)) {
          reasons.push(
            `Szacowana rata (${formatPLN(schedule.firstMonthlyInstallment)}) przekracza wolne środki po opłaceniu kosztów życia (${formatPLN(Math.max(0, freeIncomeAfterCosts))}).`
          );
        }
        if (financedPrincipal > maxApprovedPrincipal && reasons.length === 0) {
          reasons.push(
            `Wnioskowana kwota (${formatPLN(financedPrincipal)}) przekracza wyliczoną zdolność (${formatPLN(maxApprovedPrincipal)}).`
          );
        }
      }

      if (personal.activePersonalLoansCount >= (personal.ageYears >= 21 ? 6 : 3) && offer.category !== 'consolidation') {
        reasons.push('Zbyt duża liczba aktywnych kredytów bankowych — rozważ konsolidację zobowiązań.');
      }
    }
  }

  if (financedPrincipal < offer.minAmount || financedPrincipal > offer.maxAmount) {
    reasons.push(
      `Kwota kredytu po odjęciu wkładu musi mieścić się w przedziale ${formatPLN(offer.minAmount)} – ${formatPLN(offer.maxAmount)}.`
    );
  }

  if (guarantor.id !== 'none' && guarantor.available) {
    positiveFactors.push(`${guarantor.label} wzmacnia zdolność (+${formatPLN(guarantor.addedMonthlyIncomePln)}/mies. i -${guarantor.aprDiscountPct.toFixed(1)}% RRSO).`);
  }
  if (collateral.type !== 'none') {
    positiveFactors.push(`Zabezpieczenie (${collateral.label}) podnosi limit o +${formatPLN(collateral.capacityBoostPln)} i obniża RRSO.`);
  }
  if (downPaymentPln > 0) {
    positiveFactors.push(`Wkład własny ${formatPLN(downPaymentPln)} (${downPaymentPct.toFixed(0)}%) zmniejsza ryzyko i odsetki.`);
  }
  if (negotiatedDiscountPct > 0) {
    positiveFactors.push(`Wynegocjowana obniżka marży: -${negotiatedDiscountPct.toFixed(2)} p.p. RRSO.`);
  }

  const approved = reasons.length === 0;

  return {
    offer,
    approved,
    requestedGrossAmount,
    downPaymentPln,
    financedPrincipal,
    commissionFeePln,
    netDisbursedPln,
    baseApr: offer.baseApr,
    negotiatedDiscountPct,
    collateralAprDiscountPct: collateral.aprDiscountPct,
    guarantorAprDiscountPct: guarantor.aprDiscountPct,
    appliedApr,
    installmentType,
    firstMonthlyInstallment: schedule.firstMonthlyInstallment,
    avgMonthlyInstallment: schedule.avgMonthlyInstallment,
    totalInterestPln: schedule.totalInterestPln,
    totalRepaymentPln: schedule.totalRepaymentPln,
    maxApprovedPrincipal,
    effectiveBik100,
    requiredBik100,
    projectedDtiPct,
    maxAllowedDtiPct,
    reasons,
    positiveFactors,
    warnings,
    collateralUsed: collateral,
    guarantorUsed: guarantor,
    personalProfile: personal,
    businessProfile: biz,
  };
}

export function executeCreditApplication(
  state: SaveGame,
  input: CreditSimulationInput
): { nextState: SaveGame; approved: boolean; simulation: CreditSimulationResult; message: string } {
  const sim = simulateCreditApplication(state, input);
  const banking = getBankingState(state);
  const isBiz = sim.offer.scope === 'business';

  const appRecord: CreditApplicationRecord = {
    id: uid('cap'),
    date: state.currentDate,
    bankId: sim.offer.bankId,
    bankName: sim.offer.bankName,
    productId: sim.offer.id,
    productName: sim.offer.name,
    financingCategory: sim.offer.category,
    scope: sim.offer.scope,
    requestedAmount: sim.financedPrincipal,
    downPaymentPln: sim.downPaymentPln,
    termMonths: input.termMonths,
    offeredApr: sim.appliedApr,
    approved: sim.approved,
    reasons: sim.approved
      ? sim.positiveFactors.slice(0, 4)
      : sim.reasons,
    bikScoreAtDecision: sim.effectiveBik100,
    dtiAtDecisionPct: sim.projectedDtiPct,
    coBorrowerOrGuarantor: sim.guarantorUsed.id !== 'none' ? sim.guarantorUsed.label : undefined,
    collateralLabel: sim.collateralUsed.type !== 'none' ? sim.collateralUsed.label : undefined,
  };

  let next: SaveGame = {
    ...state,
    banking: {
      ...banking,
      creditApplications: [appRecord, ...banking.creditApplications].slice(0, 100),
    },
  };

  if (!sim.approved) {
    // Rejected inquiry slightly reduces BIK (0-100) by -1 if bank inquiry
    next = applyBikScoreDelta(next, sim.offer.isNonBank ? 0 : -1, {
      eventType: 'inquiry_rejected',
      title: `Odmowa kredytowa — ${sim.offer.bankName}`,
      detail: `${sim.offer.name} (${formatPLN(sim.financedPrincipal)}): ${sim.reasons[0] || 'Brak zdolności'}`,
    });
    return {
      nextState: next,
      approved: false,
      simulation: sim,
      message: `Wniosek odrzucony przez ${sim.offer.bankName}: ${sim.reasons[0]}`,
    };
  }

  // Approved! Deduct downPayment if any, disburse net funds (principal - commission)
  if (isBiz && next.business && next.business.status === 'active') {
    const curBizBal = round2(next.business.businessBalance || 0);
    const nextBizBal = round2(curBizBal - sim.downPaymentPln + sim.netDisbursedPln);
    const nextLedger = appendBizLedgerLocal(
      next.business,
      {
        date: next.currentDate,
        title: `Uruchomienie kredytu firmowego (${sim.offer.bankName}: ${sim.offer.name})`,
        amount: round2(sim.netDisbursedPln - sim.downPaymentPln),
        kind: 'investment',
      },
      nextBizBal
    );
    next = {
      ...next,
      business: {
        ...next.business,
        businessBalance: nextBizBal,
        ledger: nextLedger,
      },
    };
  } else {
    if (sim.downPaymentPln > 0) {
      next = appendTxLocal(next, {
        title: `Wkład własny: ${sim.offer.name}`,
        counterparty: sim.offer.bankName,
        category: 'bank_loan',
        amount: -sim.downPaymentPln,
      });
    }
    next = appendTxLocal(next, {
      title: `Wypłata finansowania: ${sim.offer.name}`,
      counterparty: sim.offer.bankName,
      category: 'bank_loan',
      amount: sim.netDisbursedPln,
    });
  }

  // If consolidation, pay off selected loans!
  let consolidatedCount = 0;
  const consolidatedIds: string[] = [];
  let consolidatedRepayLogs: LoanRepaymentHistoryEntry[] = [];
  if (sim.offer.category === 'consolidation' && Array.isArray(input.consolidationLoanIds) && input.consolidationLoanIds.length > 0) {
    const targets = next.bankLoans.filter((l) => l.status !== 'paid' && input.consolidationLoanIds!.includes(l.id));
    let payoffBudget = sim.netDisbursedPln;
    const paidSet = new Set<string>();
    for (const t of targets) {
      const due = round2(t.remainingBalance + t.penaltyAccrued);
      if (due <= payoffBudget + 1) {
        payoffBudget = round2(Math.max(0, payoffBudget - due));
        paidSet.add(t.id);
        consolidatedCount += 1;
        consolidatedIds.push(t.id);
        consolidatedRepayLogs.push({
          id: uid('rep'),
          date: next.currentDate,
          loanId: t.id,
          loanName: t.name,
          lender: t.lender,
          kind: 'consolidated',
          amountPln: due,
          principalPartPln: t.remainingBalance,
          interestPartPln: 0,
          penaltyPartPln: t.penaltyAccrued,
          remainingAfterPln: 0,
        });
      }
    }
    if (paidSet.size > 0) {
      const totalConsolidated = round2(sim.netDisbursedPln - payoffBudget);
      next = appendTxLocal(next, {
        title: `Konsolidacja i spłata ${paidSet.size} zobowiązań`,
        counterparty: sim.offer.bankName,
        category: 'bank_loan',
        amount: -totalConsolidated,
      });
      next = {
        ...next,
        bankLoans: next.bankLoans.map((l) =>
          paidSet.has(l.id)
            ? { ...l, remainingBalance: 0, remainingMonths: 0, penaltyAccrued: 0, status: 'paid' as const, collectionStage: 'none' as const }
            : l
        ),
      };
    }
  }

  const newLoan: BankLoan = {
    id: uid('bl'),
    productId: sim.offer.id,
    name: sim.offer.name,
    lender: sim.offer.bankName,
    principal: sim.financedPrincipal,
    apr: sim.appliedApr,
    monthlyInstallment: sim.firstMonthlyInstallment,
    totalMonths: input.termMonths,
    remainingMonths: input.termMonths,
    remainingBalance: sim.financedPrincipal,
    startDate: next.currentDate,
    nextDueDate: addMonthsISO(next.currentDate, 1),
    missedPayments: 0,
    penaltyAccrued: 0,
    status: 'active',
    bankId: sim.offer.bankId,
    financingCategory: sim.offer.category,
    scope: sim.offer.scope,
    installmentType: sim.installmentType,
    commissionFee: sim.commissionFeePln,
    downPaymentAmount: sim.downPaymentPln,
    collateralType: sim.collateralUsed.type,
    collateralAssetId: sim.collateralUsed.assetId,
    collateralLabel: sim.collateralUsed.type !== 'none' ? sim.collateralUsed.label : undefined,
    collateralValue: sim.collateralUsed.estimatedValuePln,
    coBorrowerName: sim.guarantorUsed.roleLabel === 'Współkredytobiorca' ? sim.guarantorUsed.label : undefined,
    guarantorName: sim.guarantorUsed.roleLabel === 'Poręczyciel' ? sim.guarantorUsed.label : undefined,
    guarantorRole: sim.guarantorUsed.id,
    negotiatedDiscountPct: sim.negotiatedDiscountPct,
    baseApr: sim.baseApr,
    paidInstallmentsCount: 0,
    totalInterestPaid: 0,
    earlyRepaymentCount: 0,
    refinancedFromLoanIds: consolidatedIds.length > 0 ? consolidatedIds : undefined,
    collectionStage: 'none',
    isNonBank: sim.offer.isNonBank,
  };

  const curBankingAfter = getBankingState(next);
  next = {
    ...next,
    bankLoans: [newLoan, ...next.bankLoans],
    banking: {
      ...curBankingAfter,
      repaymentHistory: [...consolidatedRepayLogs, ...curBankingAfter.repaymentHistory].slice(0, 180),
    },
  };

  const bikInquiryDelta = sim.offer.isNonBank ? -4 : -2;
  next = applyBikScoreDelta(next, bikInquiryDelta, {
    eventType: consolidatedCount > 0 ? 'refinance' : 'inquiry_approved',
    title: `Uruchomiono ${sim.offer.name} (${sim.offer.bankName})`,
    detail: `Kwota ${formatPLN(sim.financedPrincipal)}, RRSO ${sim.appliedApr.toFixed(2)}%, okres ${input.termMonths} mies.`,
    loanId: newLoan.id,
  });

  next = appendEventLocal(next, {
    date: next.currentDate,
    title: `Podpisano umowę: ${sim.offer.name}`,
    description: `${sim.offer.bankName} przyznał ${formatPLN(sim.financedPrincipal)} (na rękę ${formatPLN(sim.netDisbursedPln)} po prowizji ${formatPLN(sim.commissionFeePln)}). Rata: ${formatPLN(sim.firstMonthlyInstallment)}/mies.`,
    tone: 'positive',
    amount: sim.netDisbursedPln,
  });

  return {
    nextState: next,
    approved: true,
    simulation: sim,
    message: `Podpisano umowę z ${sim.offer.bankName}: uruchomiono ${formatPLN(sim.financedPrincipal)} (rata ${formatPLN(sim.firstMonthlyInstallment)}/mies., RRSO ${sim.appliedApr.toFixed(2)}%).`,
  };
}

export function makeEarlyLoanRepayment(
  state: SaveGame,
  loanId: string,
  params: {
    mode: 'installment' | 'partial' | 'full';
    customAmount?: number;
    recalculateMode?: 'lower_installment' | 'shorter_term';
  }
): { nextState: SaveGame; error?: string; message?: string } {
  const loan = state.bankLoans.find((l) => l.id === loanId && l.status !== 'paid');
  if (!loan) return { nextState: state, error: 'Nie znaleziono aktywnej umowy kredytowej.' };

  const totalClose = round2(loan.remainingBalance + loan.penaltyAccrued);
  let payAmount = 0;
  if (params.mode === 'full') {
    payAmount = totalClose;
  } else if (params.mode === 'installment') {
    payAmount = round2(Math.min(totalClose, loan.monthlyInstallment + loan.penaltyAccrued));
  } else {
    const req = round2(params.customAmount || 0);
    if (!Number.isFinite(req) || req < 50) {
      return { nextState: state, error: 'Minimalna nadpłata częściowa wynosi 50 zł.' };
    }
    payAmount = round2(Math.min(totalClose, req));
  }

  const isBiz = loan.scope === 'business';
  const availFunds = isBiz
    ? round2(state.business?.businessBalance || 0)
    : round2(typeof state.bankBalance === 'number' ? state.bankBalance : state.balance);

  if (availFunds < payAmount) {
    return {
      nextState: state,
      error: `Brak środków na koncie ${isBiz ? 'firmowym mBiznes' : 'osobistym'} (potrzeba ${formatPLN(payAmount)}).`,
    };
  }

  let next = state;
  if (isBiz && next.business) {
    const nextBizBal = round2((next.business.businessBalance || 0) - payAmount);
    const nextLedger = appendBizLedgerLocal(
      next.business,
      {
        date: next.currentDate,
        title: `${params.mode === 'full' ? 'Wcześniejsza spłata całości' : 'Spłata/Nadpłata kredytu'}: ${loan.name}`,
        amount: -payAmount,
        kind: 'investment',
      },
      nextBizBal
    );
    next = {
      ...next,
      business: {
        ...next.business,
        businessBalance: nextBizBal,
        ledger: nextLedger,
      },
    };
  } else {
    next = appendTxLocal(next, {
      title:
        params.mode === 'full'
          ? `Wcześniejsza spłata całości: ${loan.name}`
          : params.mode === 'partial'
            ? `Nadpłata kapitału: ${loan.name}`
            : `Spłata raty: ${loan.name}`,
      counterparty: loan.lender,
      category: 'bank_loan',
      amount: -payAmount,
    });
  }

  const penaltyPaid = round2(Math.min(payAmount, loan.penaltyAccrued));
  const principalPaid = round2(Math.max(0, payAmount - penaltyPaid));
  const newRemaining = round2(Math.max(0, loan.remainingBalance - principalPaid));
  const isPaid = params.mode === 'full' || newRemaining <= 1;

  let nextRemainingMonths = isPaid ? 0 : loan.remainingMonths;
  let nextMonthlyInstallment = loan.monthlyInstallment;

  if (!isPaid) {
    if (params.mode === 'installment') {
      nextRemainingMonths = Math.max(1, loan.remainingMonths - 1);
    } else if (params.mode === 'partial') {
      if (params.recalculateMode === 'shorter_term' && loan.monthlyInstallment > 0) {
        nextRemainingMonths = Math.max(1, Math.ceil(newRemaining / loan.monthlyInstallment));
      } else {
        const recalc = calculateScheduleMetrics(
          newRemaining,
          loan.apr,
          Math.max(1, loan.remainingMonths),
          loan.installmentType || 'equal'
        );
        nextMonthlyInstallment = recalc.firstMonthlyInstallment;
      }
    }
  }

  const nextLoans = next.bankLoans.map((l) =>
    l.id === loanId
      ? {
          ...l,
          remainingBalance: isPaid ? 0 : newRemaining,
          remainingMonths: nextRemainingMonths,
          monthlyInstallment: isPaid ? l.monthlyInstallment : nextMonthlyInstallment,
          penaltyAccrued: isPaid ? 0 : round2(Math.max(0, l.penaltyAccrued - penaltyPaid)),
          nextDueDate: isPaid || params.mode === 'partial' ? l.nextDueDate : addMonthsISO(l.nextDueDate, 1),
          status: (isPaid ? 'paid' : 'active') as BankLoan['status'],
          collectionStage: (isPaid ? 'none' : 'none') as BankLoan['collectionStage'],
          paidInstallmentsCount: (l.paidInstallmentsCount || 0) + (params.mode === 'installment' ? 1 : 0),
          earlyRepaymentCount: (l.earlyRepaymentCount || 0) + (params.mode === 'partial' || params.mode === 'full' ? 1 : 0),
        }
      : l
  );

  const banking = getBankingState(next);
  const repEntry: LoanRepaymentHistoryEntry = {
    id: uid('rep'),
    date: next.currentDate,
    loanId: loan.id,
    loanName: loan.name,
    lender: loan.lender,
    kind: params.mode === 'full' ? 'early_full' : params.mode === 'partial' ? 'early_partial' : 'manual',
    amountPln: payAmount,
    principalPartPln: principalPaid,
    interestPartPln: 0,
    penaltyPartPln: penaltyPaid,
    remainingAfterPln: isPaid ? 0 : newRemaining,
  };

  next = {
    ...next,
    bankLoans: nextLoans,
    banking: {
      ...banking,
      repaymentHistory: [repEntry, ...banking.repaymentHistory].slice(0, 180),
      collectionNotices: banking.collectionNotices.map((n) =>
        n.loanId === loanId && isPaid ? { ...n, resolved: true } : n
      ),
    },
  };

  const bikGain = isPaid ? 5 : params.mode === 'partial' ? 2 : 1;
  next = applyBikScoreDelta(next, bikGain, {
    eventType: isPaid ? 'early_payoff' : 'on_time_payment',
    title: isPaid ? `Całkowita spłata: ${loan.name}` : `Spłata/nadpłata: ${loan.name}`,
    detail: `Wpłacono ${formatPLN(payAmount)}. Pozostały kapitał: ${formatPLN(isPaid ? 0 : newRemaining)}.`,
    loanId: loan.id,
  });

  return {
    nextState: next,
    message: isPaid
      ? `Spłacono w całości: ${loan.name} (-${formatPLN(payAmount)}). Scoring BIK wzrósł do ${getBikScore0to100(next)}/100!`
      : params.mode === 'partial'
        ? `Nadpłacono ${formatPLN(payAmount)} na ${loan.name}. Nowa rata: ${formatPLN(nextMonthlyInstallment)}/mies. (${nextRemainingMonths} rat).`
        : `Spłacono ratę ${loan.name} (-${formatPLN(payAmount)}).`,
  };
}

// ============================================================================
// OVERDRAFT / DEBET I LIMIT W KONCIE (OSOBISTY I FIRMOWY)
// ============================================================================

export function applyForOverdraftFacility(
  state: SaveGame,
  scope: 'personal' | 'business',
  bankId: BankInstitutionId,
  requestedLimitPln: number
): { nextState: SaveGame; approved: boolean; message: string } {
  const banking = getBankingState(state);
  const bik100 = getBikScore0to100(state);
  const personal = computePersonalFinancialProfile(state);
  const biz = computeBusinessCreditProfile(state);
  const bankSpec = BANK_INSTITUTIONS[bankId];

  if (personal.ageYears < 18) {
    return { nextState: state, approved: false, message: 'Limit debetowy w koncie jest dostępny od 18 roku życia.' };
  }
  if (personal.isInsolvent || personal.hasCollection || personal.bankBlocked) {
    return { nextState: state, approved: false, message: 'Odmowa uruchomienia limitu w koncie: aktywna windykacja, blokada lub niewypłacalność.' };
  }
  if (scope === 'business' && !biz.active) {
    return { nextState: state, approved: false, message: 'Limit firmowy wymaga aktywnej firmy mBiznes.' };
  }
  if (bik100 < 30) {
    return { nextState: state, approved: false, message: `Odmowa: scoring BIK (${bik100}/100) jest poniżej minimum 30/100 dla limitu w rachunku.` };
  }

  const maxAllowedLimit =
    scope === 'business'
      ? clamp(Math.round((biz.remainingBusinessCapacity * 0.35 + Math.max(0, biz.estimatedMonthlyRevenue) * 1.2) / 500) * 500, 3000, 250000)
      : clamp(Math.round((personal.totalMonthlyIncome * 2.5 + personal.savingsPln * 0.4 + (personal.ageYears >= 21 ? 3000 : 1000)) / 500) * 500, 1000, 50000);

  const cleanReq = round2(requestedLimitPln);
  if (cleanReq < 500) {
    return { nextState: state, approved: false, message: 'Minimalny limit w koncie wynosi 500 zł.' };
  }
  if (cleanReq > maxAllowedLimit) {
    return {
      nextState: state,
      approved: false,
      message: `${bankSpec.shortName} odrzucił limit ${formatPLN(cleanReq)} — maksymalny dostępny limit na rachunku to ${formatPLN(maxAllowedLimit)} na podstawie dochodów i BIK (${bik100}/100).`,
    };
  }

  const curFac = scope === 'business' ? banking.businessOverdraft : banking.personalOverdraft;
  if (curFac.usedPln > cleanReq) {
    return {
      nextState: state,
      approved: false,
      message: `Nie możesz obniżyć limitu poniżej obecnego zadłużenia na debecie (${formatPLN(curFac.usedPln)}).`,
    };
  }

  const apr = scope === 'business' ? (bankId === 'pkobp' ? 12.9 : 13.8) : bankId === 'pkobp' ? 15.9 : 17.4;
  const updatedFac: OverdraftFacility = {
    ...curFac,
    active: true,
    bankId,
    bankName: bankSpec.name,
    limitPln: cleanReq,
    apr,
    grantedDate: curFac.grantedDate || state.currentDate,
    status: 'active',
  };

  let next: SaveGame = {
    ...state,
    banking: {
      ...banking,
      ...(scope === 'business' ? { businessOverdraft: updatedFac } : { personalOverdraft: updatedFac }),
    },
  };

  next = applyBikScoreDelta(next, 1, {
    eventType: 'overdraft',
    title: `Przyznano limit debetowy (${scope === 'business' ? 'mBiznes' : 'Osobisty'})`,
    detail: `${bankSpec.name} przyznał limit ${formatPLN(cleanReq)} (RRSO ${apr.toFixed(1)}%).`,
  });

  return {
    nextState: next,
    approved: true,
    message: `Uruchomiono limit odnawialny w koncie (${bankSpec.shortName}) na kwotę ${formatPLN(cleanReq)}!`,
  };
}

export function drawFromOverdraft(
  state: SaveGame,
  scope: 'personal' | 'business',
  amount: number
): { nextState: SaveGame; error?: string; message?: string } {
  const banking = getBankingState(state);
  const fac = scope === 'business' ? banking.businessOverdraft : banking.personalOverdraft;
  if (!fac.active || fac.status !== 'active') {
    return { nextState: state, error: 'Brak aktywnego limitu debetowego dla tego rachunku.' };
  }
  const available = round2(Math.max(0, fac.limitPln - fac.usedPln));
  const cleanAmt = round2(amount);
  if (cleanAmt <= 0 || cleanAmt > available) {
    return { nextState: state, error: `Dostępny limit do wypłaty to ${formatPLN(available)}.` };
  }

  let next = state;
  if (scope === 'business' && next.business) {
    const nextBizBal = round2((next.business.businessBalance || 0) + cleanAmt);
    next = {
      ...next,
      business: {
        ...next.business,
        businessBalance: nextBizBal,
        ledger: appendBizLedgerLocal(
          next.business,
          { date: next.currentDate, title: `Wypłata z limitu debetowego (${fac.bankName})`, amount: cleanAmt, kind: 'transfer' },
          nextBizBal
        ),
      },
    };
  } else {
    next = appendTxLocal(next, {
      title: `Wykorzystanie limitu debetowego (${fac.bankName})`,
      counterparty: fac.bankName,
      category: 'bank_loan',
      amount: cleanAmt,
    });
  }

  const nextFac: OverdraftFacility = {
    ...fac,
    usedPln: round2(fac.usedPln + cleanAmt),
  };

  next = {
    ...next,
    banking: {
      ...getBankingState(next),
      ...(scope === 'business' ? { businessOverdraft: nextFac } : { personalOverdraft: nextFac }),
    },
  };

  return {
    nextState: next,
    message: `Wypłacono ${formatPLN(cleanAmt)} z limitu debetowego na rachunek ${scope === 'business' ? 'firmowy' : 'osobisty'}.`,
  };
}

export function repayOverdraft(
  state: SaveGame,
  scope: 'personal' | 'business',
  amount: number
): { nextState: SaveGame; error?: string; message?: string } {
  const banking = getBankingState(state);
  const fac = scope === 'business' ? banking.businessOverdraft : banking.personalOverdraft;
  const totalOwed = round2(fac.usedPln + fac.accruedInterestPln);
  if (totalOwed <= 0) {
    return { nextState: state, error: 'Debet jest już spłacony do zera.' };
  }

  const payAmt = round2(Math.min(totalOwed, Math.max(0, amount)));
  if (payAmt <= 0) return { nextState: state, error: 'Podaj prawidłową kwotę spłaty.' };

  const avail =
    scope === 'business'
      ? round2(state.business?.businessBalance || 0)
      : round2(typeof state.bankBalance === 'number' ? state.bankBalance : state.balance);
  if (avail < payAmt) {
    return { nextState: state, error: `Brak środków na koncie (potrzeba ${formatPLN(payAmt)}).` };
  }

  let next = state;
  if (scope === 'business' && next.business) {
    const nextBizBal = round2((next.business.businessBalance || 0) - payAmt);
    next = {
      ...next,
      business: {
        ...next.business,
        businessBalance: nextBizBal,
        ledger: appendBizLedgerLocal(
          next.business,
          { date: next.currentDate, title: `Spłata debetu w rachunku firmowym`, amount: -payAmt, kind: 'transfer' },
          nextBizBal
        ),
      },
    };
  } else {
    next = appendTxLocal(next, {
      title: `Spłata debetu w koncie (${fac.bankName})`,
      counterparty: fac.bankName,
      category: 'bank_loan',
      amount: -payAmt,
    });
  }

  const intPaid = round2(Math.min(payAmt, fac.accruedInterestPln));
  const capPaid = round2(payAmt - intPaid);
  const nextUsed = round2(Math.max(0, fac.usedPln - capPaid));
  const nextInt = round2(Math.max(0, fac.accruedInterestPln - intPaid));

  const nextFac: OverdraftFacility = {
    ...fac,
    usedPln: nextUsed,
    accruedInterestPln: nextInt,
    missedInterestCount: nextUsed + nextInt <= 0 ? 0 : fac.missedInterestCount,
    status: fac.active ? 'active' : 'inactive',
  };

  next = {
    ...next,
    banking: {
      ...getBankingState(next),
      ...(scope === 'business' ? { businessOverdraft: nextFac } : { personalOverdraft: nextFac }),
    },
  };

  return {
    nextState: next,
    message: `Spłacono ${formatPLN(payAmt)} limitu debetowego. Pozostałe wykorzystanie: ${formatPLN(nextUsed)}.`,
  };
}

// ============================================================================
// LEASING MASZYN I SAMOCHODÓW (BANKOWY / FIRMOWY)
// ============================================================================

export function applyForMachineryLeasing(
  state: SaveGame,
  params: {
    machineryId: string;
    bankId: BankInstitutionId;
    termMonths: number;
    downPaymentPct: number;
  }
): { nextState: SaveGame; approved: boolean; message: string } {
  const spec: MachineryLeaseSpec | undefined = MACHINERY_LEASING_CATALOG.find((m) => m.id === params.machineryId);
  if (!spec) return { nextState: state, approved: false, message: 'Nieznana maszyna w katalogu leasingowym.' };

  const biz = computeBusinessCreditProfile(state);
  const bik100 = getBikScore0to100(state);
  const bankSpec = BANK_INSTITUTIONS[params.bankId];

  if (!biz.active) {
    return { nextState: state, approved: false, message: 'Leasing maszyn przemysłowych jest dostępny wyłącznie dla aktywnej firmy mBiznes.' };
  }
  if (biz.overdueObligationsCount > 0 || biz.sealedPlotsCount > 0) {
    return { nextState: state, approved: false, message: 'Odmowa leasingu: ureguluj zaległości US/ZUS lub odblokuj lokale firmy.' };
  }
  if (bik100 < 32) {
    return { nextState: state, approved: false, message: `Odmowa leasingu: scoring BIK (${bik100}/100) poniżej progu 32/100.` };
  }

  const downPct = clamp(params.downPaymentPct, spec.minDownPaymentPct, 50);
  const downPaymentPln = round2(spec.assetValuePln * (downPct / 100));
  if (biz.businessBalancePln < downPaymentPln) {
    return {
      nextState: state,
      approved: false,
      message: `Brak środków na koncie firmowym mBiznes na opłatę wstępną (${formatPLN(downPaymentPln)}).`,
    };
  }

  const buyoutPricePln = round2(spec.assetValuePln * (spec.buyoutPct / 100));
  const financedAmountPln = round2(Math.max(1000, spec.assetValuePln - downPaymentPln - buyoutPricePln));

  if (financedAmountPln > biz.remainingBusinessCapacity + 50000) {
    return {
      nextState: state,
      approved: false,
      message: `Odmowa leasingu przez ${bankSpec.shortName}: wartość finansowania (${formatPLN(financedAmountPln)}) przekracza zdolność firmy (${formatPLN(biz.remainingBusinessCapacity)}).`,
    };
  }

  const monthlyPaymentPln = calculateMonthlyInstallment(financedAmountPln, spec.apr, params.termMonths);
  const contract: LeasingContract = {
    id: uid('lease'),
    kind: 'machinery',
    bankId: params.bankId,
    lessorName: bankSpec.name,
    assetName: spec.name,
    machineryId: spec.id,
    scope: 'business',
    assetValuePln: spec.assetValuePln,
    downPaymentPln,
    financedAmountPln,
    monthlyPaymentPln,
    buyoutPricePln,
    apr: spec.apr,
    totalMonths: params.termMonths,
    remainingMonths: params.termMonths,
    remainingDebtPln: financedAmountPln,
    startDate: state.currentDate,
    nextDueDate: addMonthsISO(state.currentDate, 1),
    missedPayments: 0,
    penaltyAccrued: 0,
    status: 'active',
    dailyRevenueBoostPln: spec.dailyRevenueBoostPln,
    dailyCostReductionPct: spec.dailyCostReductionPct,
  };

  let next = state;
  if (next.business) {
    const nextBizBal = round2((next.business.businessBalance || 0) - downPaymentPln);
    next = {
      ...next,
      business: {
        ...next.business,
        businessBalance: nextBizBal,
        ledger: appendBizLedgerLocal(
          next.business,
          {
            date: next.currentDate,
            title: `Opłata wstępna leasingu: ${spec.name}`,
            amount: -downPaymentPln,
            kind: 'investment',
          },
          nextBizBal
        ),
      },
    };
  }

  const banking = getBankingState(next);
  next = {
    ...next,
    banking: {
      ...banking,
      leasingContracts: [contract, ...banking.leasingContracts],
    },
  };

  next = applyBikScoreDelta(next, -1, {
    eventType: 'inquiry_approved',
    title: `Podpisano leasing maszyny: ${spec.name}`,
    detail: `${bankSpec.name} · rata ${formatPLN(monthlyPaymentPln)}/mies. · wykup ${formatPLN(buyoutPricePln)}.`,
  });

  return {
    nextState: next,
    approved: true,
    message: `Uruchomiono leasing maszyny „${spec.name}” (+${formatPLN(spec.dailyRevenueBoostPln)}/dzień w mBiznes, rata ${formatPLN(monthlyPaymentPln)}/mies.)!`,
  };
}

export function buyoutLeasingContract(
  state: SaveGame,
  contractId: string
): { nextState: SaveGame; error?: string; message?: string } {
  const banking = getBankingState(state);
  const lc = banking.leasingContracts.find(
    (c) => c.id === contractId && (c.status === 'active' || c.status === 'overdue')
  );
  if (!lc) return { nextState: state, error: 'Nie znaleziono aktywnej umowy leasingowej.' };

  const totalToBuyout = round2(lc.remainingDebtPln + lc.buyoutPricePln + lc.penaltyAccrued);
  const isBiz = lc.scope === 'business';
  const avail = isBiz
    ? round2(state.business?.businessBalance || 0)
    : round2(typeof state.bankBalance === 'number' ? state.bankBalance : state.balance);
  if (avail < totalToBuyout) {
    return {
      nextState: state,
      error: `Brak środków na wykup leasingu (potrzeba ${formatPLN(totalToBuyout)}).`,
    };
  }

  let next = state;
  if (isBiz && next.business) {
    const nextBal = round2((next.business.businessBalance || 0) - totalToBuyout);
    next = {
      ...next,
      business: {
        ...next.business,
        businessBalance: nextBal,
        ledger: appendBizLedgerLocal(
          next.business,
          { date: next.currentDate, title: `Wykup końcowy leasingu: ${lc.assetName}`, amount: -totalToBuyout, kind: 'investment' },
          nextBal
        ),
      },
    };
  } else {
    next = appendTxLocal(next, {
      title: `Wykup leasingu: ${lc.assetName}`,
      counterparty: lc.lessorName,
      category: 'bank_loan',
      amount: -totalToBuyout,
    });
  }

  next = {
    ...next,
    banking: {
      ...getBankingState(next),
      leasingContracts: banking.leasingContracts.map((item) =>
        item.id === contractId
          ? { ...item, remainingDebtPln: 0, remainingMonths: 0, penaltyAccrued: 0, status: 'bought_out' as const }
          : item
      ),
    },
  };

  next = applyBikScoreDelta(next, 3, {
    eventType: 'early_payoff',
    title: `Wykupiono leasing: ${lc.assetName}`,
    detail: `Kwota wykupu i zamknięcia umowy: ${formatPLN(totalToBuyout)}.`,
  });

  return {
    nextState: next,
    message: `Wykupiono przedmiot leasingu (${lc.assetName}) na pełną własność za ${formatPLN(totalToBuyout)}!`,
  };
}

export function getActiveBusinessMachineryBonuses(state: SaveGame): {
  dailyRevenueBoostPln: number;
  costReductionFactor: number;
  activeCount: number;
} {
  const banking = getBankingState(state);
  const activeMachines = (banking.leasingContracts || []).filter(
    (c) => c.scope === 'business' && c.kind === 'machinery' && (c.status === 'active' || c.status === 'overdue' || c.status === 'bought_out')
  );
  const dailyRevenueBoostPln = round2(activeMachines.reduce((s, m) => s + (m.dailyRevenueBoostPln || 0), 0));
  const totalReductionPct = Math.min(35, activeMachines.reduce((s, m) => s + (m.dailyCostReductionPct || 0), 0));
  return {
    dailyRevenueBoostPln,
    costReductionFactor: 1 - totalReductionPct / 100,
    activeCount: activeMachines.length,
  };
}

// ============================================================================
// WINDYKACJA, KOMORNIK I NIEWYPŁACALNOŚĆ (UPADŁOŚĆ KONSUMENCKA)
// ============================================================================

export function declarePersonalInsolvency(state: SaveGame): {
  nextState: SaveGame;
  ok: boolean;
  message: string;
} {
  const banking = getBankingState(state);
  if (banking.insolvency.isInsolvent) {
    return { nextState: state, ok: false, message: 'Postępowanie o niewypłacalność jest już w toku.' };
  }

  const activeLoans = (state.bankLoans || []).filter((l) => l.status !== 'paid');
  const delinquentLoans = activeLoans.filter((l) => l.status === 'overdue' || l.status === 'collection');
  const totalDebt = round2(
    activeLoans.reduce((s, l) => s + l.remainingBalance + l.penaltyAccrued, 0) +
      banking.personalOverdraft.usedPln +
      banking.personalOverdraft.accruedInterestPln
  );

  if (activeLoans.length === 0 && banking.personalOverdraft.usedPln <= 0) {
    return { nextState: state, ok: false, message: 'Nie masz niespłaconych długów — nie ma podstaw do ogłoszenia niewypłacalności.' };
  }
  const liquid = round2((typeof state.bankBalance === 'number' ? state.bankBalance : state.balance) + (state.savingsBalance || 0));
  if (delinquentLoans.length === 0 && totalDebt <= liquid * 1.5) {
    return {
      nextState: state,
      ok: false,
      message: 'Sąd oddalił wniosek o upadłość: posiadasz środki lub obsługujesz raty terminowo bez stanu trwałej niewypłacalności.',
    };
  }

  let next = state;
  const seizedLog: string[] = [];

  // Liquidate savings above 500 zł towards creditors
  const sav = round2(next.savingsBalance || 0);
  if (sav > 500) {
    const takenSav = round2(sav - 500);
    next = { ...next, savingsBalance: 500 };
    seizedLog.push(`Masa upadłościowa: przejęto oszczędności ${formatPLN(takenSav)}`);
  }

  // Liquidate excess bank balance above protected subsistence floor (2 000 zł)
  const bankBal = round2(typeof next.bankBalance === 'number' ? next.bankBalance : next.balance);
  if (bankBal > 2000) {
    const takenBank = round2(bankBal - 2000);
    next = appendTxLocal(next, {
      title: 'Zajęcie masy upadłościowej (Syndyk)',
      counterparty: 'Sąd Rejonowy — Wydział Upadłościowy',
      category: 'bank_loan',
      amount: -takenBank,
    });
    seizedLog.push(`Syndyk przejął nadwyżkę konta: ${formatPLN(takenBank)}`);
  }

  const rehabUntil = addMonthsISO(next.currentDate, 12);
  const notice: CollectionDemandNotice = {
    id: uid('notice'),
    date: next.currentDate,
    loanId: 'insolvency_plan',
    loanName: 'Postanowienie o upadłości / niewypłacalności',
    lender: 'Sąd Gospodarczy / Syndyk',
    stage: 'insolvency',
    amountDemandedPln: 0,
    dueByDate: rehabUntil,
    message: `Ogłoszono niewypłacalność i umorzono długi (${formatPLN(totalDebt)}). Okres karencji kredytowej i odbudowy BIK potrwa 12 mies. (do ${rehabUntil}).`,
    resolved: true,
  };

  // Clear unpaid personal loans & personal overdraft, clear loan-only mSĄD wanted flag if no non-loan crimes
  const clearedLoans = (next.bankLoans || []).map((l) =>
    l.status !== 'paid'
      ? {
          ...l,
          remainingBalance: 0,
          remainingMonths: 0,
          penaltyAccrued: 0,
          status: 'paid' as const,
          collectionStage: 'insolvent' as const,
        }
      : l
  );

  const curBanking = getBankingState(next);
  next = {
    ...next,
    bankLoans: clearedLoans,
    creditScore: bik100ToScore850(5),
    banking: {
      ...curBanking,
      bikScore: 5,
      bikHistory: [
        {
          id: uid('bik'),
          date: next.currentDate,
          eventType: 'insolvency' as const,
          title: 'Ogłoszenie niewypłacalności / upadłości',
          detail: `Umorzono zobowiązania o łącznej wartości ${formatPLN(totalDebt)}. Karencja do ${rehabUntil}.`,
          delta0to100: 5 - getBikScore0to100(next),
          scoreAfter0to100: 5,
        },
        ...curBanking.bikHistory,
      ].slice(0, 120),
      personalOverdraft: createEmptyOverdraft('personal'),
      collectionNotices: [
        notice,
        ...curBanking.collectionNotices.map((n) => ({ ...n, resolved: true })),
      ].slice(0, 80),
      insolvency: {
        isInsolvent: true,
        declaredDate: next.currentDate,
        rehabilitationUntilDate: rehabUntil,
        writtenOffDebtTotalPln: round2((curBanking.insolvency?.writtenOffDebtTotalPln || 0) + totalDebt),
        garnishedTotalPln: curBanking.insolvency?.garnishedTotalPln || 0,
        seizedAssetsLog: [...seizedLog, ...(curBanking.insolvency?.seizedAssetsLog || [])].slice(0, 30),
        insolvencyCount: (curBanking.insolvency?.insolvencyCount || 0) + 1,
      },
    },
  };

  next = appendEventLocal(next, {
    date: next.currentDate,
    title: '⚖️ Ogłoszono niewypłacalność (upadłość konsumencka)',
    description: `Umorzono ${formatPLN(totalDebt)} długów. Przez 12 miesięcy (do ${rehabUntil}) Twój BIK wynosi 5/100 i obowiązuje zakaz zaciągania nowych kredytów.`,
    tone: 'warning',
  });

  return {
    nextState: next,
    ok: true,
    message: `Ogłoszono niewypłacalność: umorzono ${formatPLN(totalDebt)} zobowiązań. Zakaz kredytowania obowiązuje do ${rehabUntil}.`,
  };
}

// ============================================================================
// DAILY & MONTHLY TICK FOR OVERDRAFTS, LEASING & BAILIFF COLLECTIONS
// ============================================================================

export function processDailyBankingTick(
  state: SaveGame,
  nextDate: string,
  isFirstOfMonth: boolean
): { nextState: SaveGame; highlights: string[] } {
  let next = state;
  const highlights: string[] = [];
  let banking = getBankingState(next);

  // 1. Check insolvency rehabilitation completion
  if (
    banking.insolvency.isInsolvent &&
    banking.insolvency.rehabilitationUntilDate &&
    nextDate >= banking.insolvency.rehabilitationUntilDate
  ) {
    banking = {
      ...banking,
      insolvency: {
        ...banking.insolvency,
        isInsolvent: false,
      },
    };
    next = { ...next, banking };
    next = applyBikScoreDelta(next, 20, {
      date: nextDate,
      eventType: 'other',
      title: 'Zakończono okres karencji po niewypłacalności',
      detail: 'Odzyskałeś prawo do ubiegania się o podstawowe finansowanie. Scoring BIK wzrósł do 25/100.',
    });
    highlights.push('⚖️ Zakończono okres upadłości/karencji — odzyskałeś zdolność prawną do odbudowy BIK.');
    banking = getBankingState(next);
  }

  // 2. Monthly overdraft interest billing (1st of month)
  if (isFirstOfMonth) {
    for (const scope of ['personal', 'business'] as const) {
      const fac = scope === 'business' ? banking.businessOverdraft : banking.personalOverdraft;
      if (fac.active && fac.usedPln > 0) {
        const monthlyInt = round2((fac.usedPln * (fac.apr / 100)) / 12);
        const availBal =
          scope === 'business'
            ? round2(next.business?.businessBalance || 0)
            : round2(typeof next.bankBalance === 'number' ? next.bankBalance : next.balance);

        if (availBal >= monthlyInt) {
          if (scope === 'business' && next.business) {
            const nextBal = round2((next.business.businessBalance || 0) - monthlyInt);
            next = {
              ...next,
              business: {
                ...next.business,
                businessBalance: nextBal,
                ledger: appendBizLedgerLocal(
                  next.business,
                  { date: nextDate, title: `Odsetki od limitu debetowego (${fac.bankName})`, amount: -monthlyInt, kind: 'cost' },
                  nextBal
                ),
              },
            };
          } else {
            next = appendTxLocal(next, {
              date: nextDate,
              title: `Odsetki od limitu w koncie (${fac.bankName})`,
              counterparty: fac.bankName,
              category: 'bank_loan',
              amount: -monthlyInt,
            });
          }
          highlights.push(`Odsetki od debetu (${scope === 'business' ? 'mBiznes' : 'mBank'}): -${formatPLN(monthlyInt)}.`);
        } else {
          const updatedFac: OverdraftFacility = {
            ...fac,
            accruedInterestPln: round2(fac.accruedInterestPln + monthlyInt),
            missedInterestCount: fac.missedInterestCount + 1,
            status: fac.missedInterestCount + 1 >= 2 ? 'frozen' : fac.status,
          };
          banking = {
            ...getBankingState(next),
            ...(scope === 'business' ? { businessOverdraft: updatedFac } : { personalOverdraft: updatedFac }),
          };
          next = { ...next, banking };
          next = applyBikScoreDelta(next, -4, {
            date: nextDate,
            eventType: 'late_payment',
            title: `Brak środków na odsetki od debetu (${scope === 'business' ? 'mBiznes' : 'Osobisty'})`,
            detail: `Doliczono ${formatPLN(monthlyInt)} odsetek do zadłużenia limitu.`,
          });
          banking = getBankingState(next);
        }
      }
    }
  }

  // 3. Process Machinery / Bank Leasing Contracts
  let leaseChanged = false;
  const updatedLeases: LeasingContract[] = [];
  for (const lc of banking.leasingContracts || []) {
    if (lc.status === 'bought_out' || lc.status === 'repossessed' || nextDate < lc.nextDueDate) {
      updatedLeases.push(lc);
      continue;
    }

    leaseChanged = true;
    const due = round2(Math.min(lc.remainingDebtPln + lc.penaltyAccrued, lc.monthlyPaymentPln + lc.penaltyAccrued));
    const isBiz = lc.scope === 'business';
    const avail = isBiz
      ? round2(next.business?.businessBalance || 0)
      : round2(typeof next.bankBalance === 'number' ? next.bankBalance : next.balance);
    const nextDue = addMonthsISO(lc.nextDueDate, 1);

    if (avail >= due) {
      if (isBiz && next.business) {
        const nextBal = round2((next.business.businessBalance || 0) - due);
        next = {
          ...next,
          business: {
            ...next.business,
            businessBalance: nextBal,
            ledger: appendBizLedgerLocal(
              next.business,
              { date: nextDate, title: `Rata leasingu: ${lc.assetName}`, amount: -due, kind: 'cost' },
              nextBal
            ),
          },
        };
      } else {
        next = appendTxLocal(next, {
          date: nextDate,
          title: `Rata leasingu: ${lc.assetName}`,
          counterparty: lc.lessorName,
          category: 'bank_loan',
          amount: -due,
        });
      }
      const monthlyInt = round2(lc.remainingDebtPln * (lc.apr / 100 / 12));
      const capPaid = Math.max(0, due - monthlyInt - lc.penaltyAccrued);
      const nextDebt = round2(Math.max(0, lc.remainingDebtPln - capPaid));
      const nextMonths = Math.max(0, lc.remainingMonths - 1);
      const done = nextDebt <= 1 || nextMonths === 0;
      updatedLeases.push({
        ...lc,
        remainingDebtPln: done ? 0 : nextDebt,
        remainingMonths: done ? 0 : nextMonths,
        penaltyAccrued: 0,
        nextDueDate: nextDue,
        status: done ? 'bought_out' : 'active',
      });
      next = applyBikScoreDelta(next, done ? 3 : 1, {
        date: nextDate,
        eventType: 'on_time_payment',
        title: `Rata leasingu: ${lc.assetName}`,
        detail: `Spłacono terminowo ${formatPLN(due)}.`,
      });
      highlights.push(`Rata leasingu (${lc.assetName}): -${formatPLN(due)}.`);
    } else {
      const missed = lc.missedPayments + 1;
      const pen = round2(lc.penaltyAccrued + 65 + lc.remainingDebtPln * 0.015);
      const repossessed = missed >= 3;
      updatedLeases.push({
        ...lc,
        missedPayments: missed,
        penaltyAccrued: pen,
        nextDueDate: nextDue,
        status: repossessed ? 'repossessed' : missed >= 2 ? 'collection' : 'overdue',
      });
      next = applyBikScoreDelta(next, repossessed ? -14 : -6, {
        date: nextDate,
        eventType: repossessed ? 'bailiff' : 'late_payment',
        title: repossessed ? `Odbiór przedmiotu leasingu: ${lc.assetName}` : `Zaległa rata leasingu: ${lc.assetName}`,
        detail: repossessed
          ? `${lc.lessorName} wypowiedział umowę i odebrał sprzęt po ${missed} nieopłaconych ratach.`
          : `Brak środków na ratę leasingu (${formatPLN(due)}).`,
      });
      highlights.push(
        repossessed
          ? `⚠️ ${lc.lessorName} odebrał leasingowany sprzęt (${lc.assetName}) za brak spłat!`
          : `⚠️ Zaległa rata leasingu (${lc.assetName}): doliczono opłatę windykacyjną.`
      );
    }
  }

  if (leaseChanged) {
    next = {
      ...next,
      banking: {
        ...getBankingState(next),
        leasingContracts: updatedLeases,
      },
    };
  }

  // 4. Bailiff auto-seizure on existing 'collection' loans if funds accumulate above protected threshold (3 200 zł)
  const collectionLoans = (next.bankLoans || []).filter((l) => l.status === 'collection');
  if (collectionLoans.length > 0 && nextDate.endsWith('15')) {
    const protectedFloor = 3200;
    const curBal = round2(typeof next.bankBalance === 'number' ? next.bankBalance : next.balance);
    if (curBal > protectedFloor + 100) {
      let seizable = round2(curBal - protectedFloor);
      let seizedTotal = 0;
      const updatedLoans = next.bankLoans.map((l) => {
        if (l.status !== 'collection' || seizable <= 0) return l;
        const owed = round2(l.remainingBalance + l.penaltyAccrued);
        const take = round2(Math.min(seizable, owed));
        seizable = round2(seizable - take);
        seizedTotal = round2(seizedTotal + take);
        const newRem = round2(Math.max(0, owed - take));
        const closed = newRem <= 1;
        return {
          ...l,
          remainingBalance: closed ? 0 : newRem,
          penaltyAccrued: 0,
          remainingMonths: closed ? 0 : l.remainingMonths,
          status: (closed ? 'paid' : 'collection') as BankLoan['status'],
          collectionStage: (closed ? 'none' : 'bailiff') as BankLoan['collectionStage'],
        };
      });
      if (seizedTotal > 0) {
        next = appendTxLocal(next, {
          date: nextDate,
          title: 'Zajęcie komornicze z rachunku bankowego',
          counterparty: 'Komornik Sądowy przy Sądzie Rejonowym',
          category: 'bank_loan',
          amount: -seizedTotal,
        });
        const curB = getBankingState(next);
        next = {
          ...next,
          bankLoans: updatedLoans,
          banking: {
            ...curB,
            insolvency: {
              ...curB.insolvency,
              garnishedTotalPln: round2((curB.insolvency.garnishedTotalPln || 0) + seizedTotal),
            },
          },
        };
        highlights.push(`⚖️ Komornik zajął z konta ${formatPLN(seizedTotal)} na poczet egzekwowanych kredytów!`);
      }
    }
  }

  return { nextState: next, highlights };
}
