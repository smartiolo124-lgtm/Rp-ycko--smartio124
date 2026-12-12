import { addDaysISO, formatDatePL, formatGameTime, formatPLN, JOBS_CATALOG } from './catalog';
import { getSaveTotalMinutes } from './mordSystem';
import { BankTransaction, SaveGame } from './types';

// ============================================================================
// REALISTIC POLISH BANKING & AML SOURCE-OF-FUNDS VERIFICATION SYSTEM
// ============================================================================

export const CASH_DEPOSIT_PRESETS = [
  100,
  1000,
  5000,
  10000,
  50000,
  100000,
  500000,
  1000000,
] as const;

export type BankDepositChannel = 'mbank_app' | 'atm' | 'mbank_branch' | 'nbp';

export type BankFundsSourceId =
  | 'umowa_o_prace'
  | 'umowa_zlecenie'
  | 'dzialalnosc_gospodarcza'
  | 'sprzedaz_samochodu'
  | 'sprzedaz_nieruchomosci'
  | 'darowizna_rodzina'
  | 'spadek'
  | 'oszczednosci'
  | 'sprzedaz_przedmiotow'
  | 'inne_legalne';

export type BankDocumentType =
  | 'umowa_pracy'
  | 'umowa_sprzedazy'
  | 'potwierdzenie_przelewu'
  | 'umowa_darowizny'
  | 'dokument_spadkowy'
  | 'akt_notarialny'
  | 'zaswiadczenie_dochod'
  | 'dokumenty_firmowe';

export type BankAmlStatus =
  | 'none'
  | 'awaiting_documents'
  | 'analyzing'
  | 'additional_verification'
  | 'approved'
  | 'restricted';

export type BankAmlDecisionId =
  | 'accepted_explanations'
  | 'completed_no_objections'
  | 'request_additional_docs'
  | 'extend_verification'
  | 'temporary_restriction'
  | 'refuse_transaction'
  | 'terminate_cooperation'
  | 'notify_authorities';

export interface BankFundsSourceSpec {
  id: BankFundsSourceId;
  label: string;
  shortLabel: string;
  description: string;
  matchingDocTypes: BankDocumentType[];
}

export const BANK_FUNDS_SOURCES: BankFundsSourceSpec[] = [
  {
    id: 'umowa_o_prace',
    label: 'Wynagrodzenie z umowy o pracę',
    shortLabel: 'Umowa o pracę',
    description: 'Pensje, premie i wypłaty z tytułu etatu (np. stała praca, Żabka).',
    matchingDocTypes: ['umowa_pracy', 'zaswiadczenie_dochod', 'potwierdzenie_przelewu'],
  },
  {
    id: 'umowa_zlecenie',
    label: 'Umowa zlecenie',
    shortLabel: 'Umowa zlecenie',
    description: 'Dochody z umów cywilnoprawnych, dorywczych zleceń lub kurierki InPost.',
    matchingDocTypes: ['umowa_pracy', 'zaswiadczenie_dochod', 'potwierdzenie_przelewu'],
  },
  {
    id: 'dzialalnosc_gospodarcza',
    label: 'Działalność gospodarcza',
    shortLabel: 'Działalność gosp.',
    description: 'Przychody z własnej firmy (JDG / spółka w mBiznes) oraz faktur.',
    matchingDocTypes: ['dokumenty_firmowe', 'zaswiadczenie_dochod', 'potwierdzenie_przelewu'],
  },
  {
    id: 'sprzedaz_samochodu',
    label: 'Sprzedaż samochodu',
    shortLabel: 'Sprzedaż auta',
    description: 'Środki uzyskane z legalnej sprzedaży pojazdu na umowę kupna-sprzedaży.',
    matchingDocTypes: ['umowa_sprzedazy', 'potwierdzenie_przelewu'],
  },
  {
    id: 'sprzedaz_nieruchomosci',
    label: 'Sprzedaż nieruchomości',
    shortLabel: 'Sprzedaż nieruch.',
    description: 'Środki ze sprzedaży mieszkania, domu lub działki potwierdzone aktem notarialnym.',
    matchingDocTypes: ['akt_notarialny', 'umowa_sprzedazy', 'potwierdzenie_przelewu'],
  },
  {
    id: 'darowizna_rodzina',
    label: 'Darowizna od rodziny',
    shortLabel: 'Darowizna rodzinna',
    description: 'Przekazane środki od rodziców lub bliskiej rodziny (umowa darowizny / SD-Z2).',
    matchingDocTypes: ['umowa_darowizny', 'akt_notarialny', 'potwierdzenie_przelewu'],
  },
  {
    id: 'spadek',
    label: 'Spadek',
    shortLabel: 'Spadek',
    description: 'Majątek odziedziczony na podstawie aktu poświadczenia dziedziczenia lub postanowienia sądu.',
    matchingDocTypes: ['dokument_spadkowy', 'akt_notarialny'],
  },
  {
    id: 'oszczednosci',
    label: 'Oszczędności z poprzednich lat',
    shortLabel: 'Oszczędności',
    description: 'Wcześniej wypłacona z konta gotówka oraz udokumentowane wieloletnie oszczędności.',
    matchingDocTypes: ['potwierdzenie_przelewu', 'zaswiadczenie_dochod'],
  },
  {
    id: 'sprzedaz_przedmiotow',
    label: 'Sprzedaż innych przedmiotów',
    shortLabel: 'Sprzedaż przedmiotów',
    description: 'Sprzedaż prywatnego mienia, elektroniki, zegarków lub rowerów.',
    matchingDocTypes: ['umowa_sprzedazy', 'potwierdzenie_przelewu'],
  },
  {
    id: 'inne_legalne',
    label: 'Inne legalne źródło',
    shortLabel: 'Inne legalne',
    description: 'Zyski kapitałowe (giełda), wygrane z legalnego kasyna lub inne udokumentowane wpływy.',
    matchingDocTypes: ['potwierdzenie_przelewu', 'zaswiadczenie_dochod', 'akt_notarialny'],
  },
];

export const BANK_DOCUMENT_TYPE_LABELS: Record<BankDocumentType, string> = {
  umowa_pracy: 'Umowa o pracę / zlecenie',
  umowa_sprzedazy: 'Umowa sprzedaży',
  potwierdzenie_przelewu: 'Potwierdzenie przelewu',
  umowa_darowizny: 'Umowa darowizny',
  dokument_spadkowy: 'Dokument spadkowy',
  akt_notarialny: 'Akt notarialny',
  zaswiadczenie_dochod: 'Zaświadczenie o dochodach',
  dokumenty_firmowe: 'Dokumenty działalności gospodarczej',
};

export const BANK_AML_STATUS_LABELS: Record<BankAmlStatus, string> = {
  none: 'Brak kontroli',
  awaiting_documents: 'Oczekiwanie na dokumenty',
  analyzing: 'Analiza dokumentów',
  additional_verification: 'Dodatkowa weryfikacja',
  approved: 'Zakończono pozytywnie',
  restricted: 'Ograniczenie transakcji',
};

export const BANK_AML_DECISION_LABELS: Record<BankAmlDecisionId, string> = {
  accepted_explanations: 'Akceptacja wyjaśnień',
  completed_no_objections: 'Zakończenie weryfikacji bez zastrzeżeń',
  request_additional_docs: 'Prośba o dodatkowe dokumenty',
  extend_verification: 'Przedłużenie weryfikacji',
  temporary_restriction: 'Czasowe ograniczenie dostępu do środków',
  refuse_transaction: 'Odmowa wykonania transakcji (zwrot gotówki)',
  terminate_cooperation: 'Wypowiedzenie umowy rachunku (z prawem odbioru środków)',
  notify_authorities: 'Przekazanie informacji do odpowiednich organów (GIIF)',
};

export interface ElectronicBankDocument {
  id: string;
  docType: BankDocumentType;
  referenceNumber: string;
  title: string;
  issuer: string;
  date: string;
  amountPln: number;
  usedAmountPln: number;
  relatedSourceIds: BankFundsSourceId[];
  /** True if backed by a verified event/record in game history */
  verifiedInGameHistory: boolean;
  /** Origin tag to prevent duplicate auto-sync */
  originKey: string;
  details: string;
}

export interface BankCorrespondenceMessage {
  id: string;
  caseId: string;
  sender: 'bank' | 'client';
  senderLabel: string;
  date: string;
  timeMinutes: number;
  subject: string;
  body: string;
  attachedDocIds?: string[];
  read: boolean;
}

export interface BankPushNotification {
  id: string;
  date: string;
  timeMinutes: number;
  title: string;
  body: string;
  tone: 'info' | 'warning' | 'success' | 'danger';
  caseId?: string;
  read: boolean;
}

export interface BankDepositLogEntry {
  id: string;
  date: string;
  timeMinutes: number;
  amountPln: number;
  channel: BankDepositChannel;
  channelLabel: string;
  declaredSourceId: BankFundsSourceId | null;
  triggeredVerification: boolean;
  caseId: string | null;
  heldTemporarily: boolean;
}

export interface BankAmlVerificationCase {
  id: string;
  caseNumber: string;
  status: BankAmlStatus;
  amountPln: number;
  heldAmountPln: number;
  channel: BankDepositChannel;
  channelLabel: string;
  startedDate: string;
  startedTimeMinutes: number;
  deadlineDate: string;
  reasonForContact: string;
  riskScore: number; // 0..100 internal compliance indicator
  riskFactors: string[];
  requiredDocTypes: BankDocumentType[];
  declaredSourceId: BankFundsSourceId | null;
  clientExplanation: string;
  submittedDocIds: string[];
  submissionRound: number;
  /** Absolute game-clock minute when bank finishes analyzing submitted docs */
  analysisReadyAtTotalMinutes: number | null;
  decision: BankAmlDecisionId | null;
  decisionNote: string | null;
  closedDate: string | null;
  refusedCashReturnedPln?: number;
}

export interface BankAmlState {
  activeCase: BankAmlVerificationCase | null;
  pastCases: BankAmlVerificationCase[];
  documents: ElectronicBankDocument[];
  correspondence: BankCorrespondenceMessage[];
  pushNotifications: BankPushNotification[];
  depositHistory: BankDepositLogEntry[];
  /** Total PLN currently under temporary technical hold across active verification */
  heldFundsPln: number;
  /** Cash returned to player from a refused transaction (claimable immediately to wallet) */
  refusedCashToClaimPln: number;
  /** Trust score 0..100 — rises with clean verified history, reduces false-positive alerts */
  complianceTrustScore: number;
  /** Temporary restriction end date (limits large outgoing transfers, never steals money) */
  restrictionUntilDate: string | null;
  restrictionReason: string | null;
  /** Extreme case: bank terminated cooperation (player can withdraw all funds & reopen at branch) */
  cooperationTerminated: boolean;
  cooperationTerminatedDate: string | null;
  /** Tracks whether player already registered their family inheritance deed if eligible */
  notaryCertificatesIssuedCount: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

function diffDaysISO(fromIso: string, toIso: string): number {
  const a = Date.parse(`${fromIso}T00:00:00Z`);
  const b = Date.parse(`${toIso}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86400000);
}

export function getChannelLabel(channel: BankDepositChannel): string {
  switch (channel) {
    case 'mbank_app':
      return 'Aplikacja mBank (wpłata gotówki)';
    case 'atm':
      return 'Wpłatomat / Bankomat';
    case 'mbank_branch':
      return 'Oddział mBank';
    case 'nbp':
      return 'Narodowy Bank Polski (NBP)';
  }
}

export function createInitialBankAmlState(): BankAmlState {
  return {
    activeCase: null,
    pastCases: [],
    documents: [],
    correspondence: [],
    pushNotifications: [],
    depositHistory: [],
    heldFundsPln: 0,
    refusedCashToClaimPln: 0,
    complianceTrustScore: 55,
    restrictionUntilDate: null,
    restrictionReason: null,
    cooperationTerminated: false,
    cooperationTerminatedDate: null,
    notaryCertificatesIssuedCount: 0,
  };
}

export function getBankAmlState(save: SaveGame): BankAmlState {
  const base = createInitialBankAmlState();
  const raw = save.bankAml;
  if (!raw) return base;
  return {
    ...base,
    ...raw,
    pastCases: Array.isArray(raw.pastCases) ? raw.pastCases : [],
    documents: Array.isArray(raw.documents) ? raw.documents : [],
    correspondence: Array.isArray(raw.correspondence) ? raw.correspondence : [],
    pushNotifications: Array.isArray(raw.pushNotifications) ? raw.pushNotifications : [],
    depositHistory: Array.isArray(raw.depositHistory) ? raw.depositHistory : [],
    heldFundsPln: Math.max(0, round2(raw.heldFundsPln || 0)),
    refusedCashToClaimPln: Math.max(0, round2(raw.refusedCashToClaimPln || 0)),
    complianceTrustScore: Math.max(0, Math.min(100, Math.round(raw.complianceTrustScore ?? 55))),
  };
}

export function getUnreadBankAmlCount(save: SaveGame): number {
  const aml = getBankAmlState(save);
  const unreadPush = aml.pushNotifications.filter((n) => !n.read).length;
  const unreadMsg = aml.correspondence.filter((m) => m.sender === 'bank' && !m.read).length;
  const awaitingAction =
    aml.activeCase &&
    (aml.activeCase.status === 'awaiting_documents' ||
      aml.activeCase.status === 'additional_verification')
      ? 1
      : 0;
  return Math.max(unreadPush, unreadMsg, awaitingAction);
}

export function getCurrentBankAmlDisplayStatus(save: SaveGame): BankAmlStatus {
  const aml = getBankAmlState(save);
  if (aml.activeCase) return aml.activeCase.status;
  if (aml.restrictionUntilDate && save.currentDate < aml.restrictionUntilDate) {
    return 'restricted';
  }
  if (aml.pastCases.length > 0 && aml.pastCases[0].status === 'approved') {
    return 'approved';
  }
  return 'none';
}

// ============================================================================
// ELECTRONIC DOCUMENT ARCHIVE — AUTO-SYNC FROM REAL GAME HISTORY + CERTIFICATES
// ============================================================================

/**
 * Synchronizes the player's Electronic Document Archive with real events in SaveGame:
 * employment contracts, Żabka/InPost work, business registration, car/property sales,
 * family gifts, ATM withdrawals (savings), and investment transfers.
 */
export function syncElectronicDocumentArchive(save: SaveGame): ElectronicBankDocument[] {
  const aml = getBankAmlState(save);
  const existing = [...aml.documents];
  const byOrigin = new Map<string, ElectronicBankDocument>(
    existing.map((d) => [d.originKey, d])
  );

  const upsert = (doc: Omit<ElectronicBankDocument, 'id' | 'usedAmountPln'>) => {
    const prev = byOrigin.get(doc.originKey);
    if (prev) {
      // Update dynamic amount (e.g. cumulative salary certificate) while preserving usedAmountPln
      prev.amountPln = Math.max(prev.amountPln, doc.amountPln);
      prev.date = doc.date;
      prev.details = doc.details;
      prev.title = doc.title;
      return;
    }
    const created: ElectronicBankDocument = {
      ...doc,
      id: uid('doc'),
      usedAmountPln: 0,
    };
    existing.unshift(created);
    byOrigin.set(doc.originKey, created);
  };

  // 1. Employment contracts (standard jobs, Żabka, InPost)
  const currentJob = save.currentJobId
    ? JOBS_CATALOG.find((j) => j.id === save.currentJobId)
    : null;
  if (currentJob) {
    const estMonthlyNet = Math.round(currentJob.grossMonthly * 0.72);
    const annualEstimate = Math.max(estMonthlyNet * 6, 12000);
    upsert({
      originKey: `job_${currentJob.id}`,
      docType: 'umowa_pracy',
      referenceNumber: `UOP/${save.currentDate.slice(0, 4)}/${currentJob.id.slice(0, 6).toUpperCase()}`,
      title: `Umowa o pracę — ${currentJob.title}`,
      issuer: 'Dział Kadr / Pracodawca',
      date: save.currentDate,
      amountPln: annualEstimate,
      relatedSourceIds: ['umowa_o_prace', 'oszczednosci'],
      verifiedInGameHistory: true,
      details: `Aktywne zatrudnienie na stanowisku ${currentJob.title} (~${formatPLN(estMonthlyNet)} netto / mies.).`,
    });
  }

  const interactive = save.interactiveJobs;
  const zabka = interactive?.zabka;
  if (zabka && (zabka.employed || (zabka.totalEarnedPln || 0) > 0)) {
    const zTotal = Math.max(267 * 10, round2(zabka.totalEarnedPln || 0));
    upsert({
      originKey: 'job_zabka_contract',
      docType: 'umowa_pracy',
      referenceNumber: `UZ/ZBK/${save.currentDate.slice(0, 4)}/01`,
      title: `Umowa zlecenie / o pracę — ${zabka.storeName || 'Sklep Żabka'}`,
      issuer: 'Franczyzobiorca Żabka Polska',
      date: zabka.hiredDate || save.currentDate,
      amountPln: zTotal,
      relatedSourceIds: ['umowa_o_prace', 'umowa_zlecenie', 'oszczednosci'],
      verifiedInGameHistory: true,
      details: `Przepracowane zmiany: ${zabka.totalShiftsCompleted || 0} · Łączne udokumentowane zarobki: ${formatPLN(zabka.totalEarnedPln || 0)}.`,
    });
  }

  const inpost = interactive?.inpost;
  if (inpost && (inpost.employed || (inpost.totalEarnedPln || 0) > 0)) {
    const iTotal = Math.max(3000, round2(inpost.totalEarnedPln || 0));
    upsert({
      originKey: 'job_inpost_contract',
      docType: 'umowa_pracy',
      referenceNumber: `UZ/INP/${save.currentDate.slice(0, 4)}/04`,
      title: 'Umowa zlecenie — Kurier InPost (Siedziba Logistyczna)',
      issuer: 'InPost Paczkomaty Sp. z o.o.',
      date: inpost.hiredDate || save.currentDate,
      amountPln: iTotal,
      relatedSourceIds: ['umowa_zlecenie', 'oszczednosci'],
      verifiedInGameHistory: true,
      details: `Dostarczone paczki: ${inpost.totalParcelsDelivered || 0} · Zarobki łączne: ${formatPLN(inpost.totalEarnedPln || 0)}.`,
    });
  }

  // 2. Cumulative Income Certificate from real salary & legal payouts
  const salaryTxSum = round2(
    (save.transactions || [])
      .filter((t) => t.amount > 0 && t.category === 'salary')
      .reduce((s, t) => s + t.amount, 0)
  );
  const interactiveTotal = round2(
    (zabka?.totalEarnedPln || 0) + (inpost?.totalEarnedPln || 0)
  );
  const combinedLegalIncome = round2(salaryTxSum + interactiveTotal);
  if (combinedLegalIncome > 0) {
    upsert({
      originKey: 'cert_income_summary',
      docType: 'zaswiadczenie_dochod',
      referenceNumber: `ZAD/${save.currentDate.slice(0, 4)}/0091`,
      title: 'Zaświadczenie o osiągniętych dochodach (PIT / ZUS)',
      issuer: 'System Kadrowo-Płacowy / e-Urząd Skarbowy',
      date: save.currentDate,
      amountPln: combinedLegalIncome,
      relatedSourceIds: ['umowa_o_prace', 'umowa_zlecenie', 'oszczednosci'],
      verifiedInGameHistory: true,
      details: `Potwierdzona suma wynagrodzeń w historii zatrudnienia: ${formatPLN(combinedLegalIncome)}.`,
    });
  }

  // 3. Business documents (mBiznes)
  if (save.business && (save.business.status === 'active' || (save.business.totalRevenueAllTime || 0) > 0)) {
    const bizRev = Math.max(
      15000,
      round2(
        (save.business.totalRevenueAllTime || 0) +
          (save.business.businessBalance || 0)
      )
    );
    upsert({
      originKey: `biz_ceidg_${save.business.companyName || 'firma'}`,
      docType: 'dokumenty_firmowe',
      referenceNumber: `CEIDG/${save.business.nip || '525-284-11-09'}`,
      title: `Wpis CEIDG / KPiR — ${save.business.companyName || 'Działalność mBiznes'}`,
      issuer: 'CEIDG · Ministerstwo Rozwoju / mBiznes',
      date: save.business.activatedDate || save.business.appliedDate || save.currentDate,
      amountPln: bizRev,
      relatedSourceIds: ['dzialalnosc_gospodarcza', 'oszczednosci'],
      verifiedInGameHistory: true,
      details: `NIP: ${save.business.nip || 'nadany'} · Udokumentowane przychody i saldo firmowe: ${formatPLN(bizRev)}.`,
    });
  }

  // 4. Car sales, property sales, transfers, ATM withdrawals (savings), gifts from real transactions
  let totalAtmWithdrawn = 0;
  let totalTradingProfits = 0;
  let totalCasinoWins = 0;
  let totalFamilyAllowance = 0;

  for (const tx of save.transactions || []) {
    if (tx.amount > 0 && tx.category === 'car') {
      upsert({
        originKey: `car_sale_${tx.id}`,
        docType: 'umowa_sprzedazy',
        referenceNumber: `UKS/AUTO/${tx.date.replace(/-/g, '')}/${tx.id.slice(-4).toUpperCase()}`,
        title: `Umowa kupna-sprzedaży pojazdu (${tx.title.slice(0, 38)})`,
        issuer: 'Strony umowy · Wydział Komunikacji',
        date: tx.date,
        amountPln: round2(tx.amount),
        relatedSourceIds: ['sprzedaz_samochodu', 'oszczednosci'],
        verifiedInGameHistory: true,
        details: `Kontrahent: ${tx.counterparty} · Kwota sprzedaży: ${formatPLN(tx.amount)}.`,
      });
    } else if (
      tx.amount > 0 &&
      (tx.title.toLowerCase().includes('nieruchom') ||
        tx.title.toLowerCase().includes('mieszkan') ||
        tx.title.toLowerCase().includes('sprzedaż domu') ||
        tx.title.toLowerCase().includes('sprzedaż lokalu'))
    ) {
      upsert({
        originKey: `prop_sale_${tx.id}`,
        docType: 'akt_notarialny',
        referenceNumber: `REP-A/${tx.date.slice(0, 4)}/${tx.id.slice(-4).toUpperCase()}`,
        title: `Akt notarialny sprzedaży nieruchomości`,
        issuer: 'Kancelaria Notarialna — Nowe Miasto Bursztynowe',
        date: tx.date,
        amountPln: round2(tx.amount),
        relatedSourceIds: ['sprzedaz_nieruchomosci', 'oszczednosci'],
        verifiedInGameHistory: true,
        details: `${tx.title} · Kwota z aktu notarialnego: ${formatPLN(tx.amount)}.`,
      });
    } else if (tx.amount > 0 && (tx.category === 'allowance' || tx.category === 'family_loan')) {
      totalFamilyAllowance = round2(totalFamilyAllowance + tx.amount);
    } else if (tx.amount < 0 && tx.category === 'atm') {
      // Cash withdrawn earlier from player's own bank account can legitimately be re-deposited!
      totalAtmWithdrawn = round2(totalAtmWithdrawn + Math.abs(tx.amount));
    } else if (tx.amount > 0 && tx.category === 'trading') {
      totalTradingProfits = round2(totalTradingProfits + tx.amount);
    } else if (tx.amount > 0 && tx.category === 'casino') {
      totalCasinoWins = round2(totalCasinoWins + tx.amount);
    }
  }

  if (totalAtmWithdrawn >= 500) {
    upsert({
      originKey: 'bank_atm_withdrawals_history',
      docType: 'potwierdzenie_przelewu',
      referenceNumber: `WYP/MBANK/${save.currentDate.slice(0, 4)}/HIST`,
      title: 'Zestawienie wcześniejszych wypłat gotówki z rachunku mBank',
      issuer: 'mBank S.A. · Archiwum Operacji',
      date: save.currentDate,
      amountPln: totalAtmWithdrawn,
      relatedSourceIds: ['oszczednosci', 'inne_legalne'],
      verifiedInGameHistory: true,
      details: `Łączna gotówka wcześniej wypłacona z Twojego rachunku bankowego: ${formatPLN(totalAtmWithdrawn)}.`,
    });
  }

  if (totalFamilyAllowance >= 500) {
    upsert({
      originKey: 'family_gifts_cumulative',
      docType: 'umowa_darowizny',
      referenceNumber: `SD-Z2/${save.currentDate.slice(0, 4)}/ROD`,
      title: 'Potwierdzenie darowizn i wsparcia od rodziny (I grupa podatkowa)',
      issuer: 'Urząd Skarbowy / Przelewy Rodzinne',
      date: save.currentDate,
      amountPln: totalFamilyAllowance,
      relatedSourceIds: ['darowizna_rodzina', 'oszczednosci'],
      verifiedInGameHistory: true,
      details: `Zarejestrowane wpływy i wsparcie finansowe od rodziców/rodziny: ${formatPLN(totalFamilyAllowance)}.`,
    });
  }

  if (totalTradingProfits >= 500) {
    upsert({
      originKey: 'trading_realized_transfers',
      docType: 'potwierdzenie_przelewu',
      referenceNumber: `PIT-8C/${save.currentDate.slice(0, 4)}/TRD`,
      title: 'Potwierdzenie realizacji zleceń giełdowych i wypłat kapitałowych',
      issuer: 'Biuro Maklerskie mBank (PIT-8C)',
      date: save.currentDate,
      amountPln: totalTradingProfits,
      relatedSourceIds: ['inne_legalne', 'oszczednosci'],
      verifiedInGameHistory: true,
      details: `Udokumentowane wpływy z inwestycji i sprzedaży papierów wartościowych: ${formatPLN(totalTradingProfits)}.`,
    });
  }

  if (totalCasinoWins >= 1000) {
    upsert({
      originKey: 'casino_legal_winnings',
      docType: 'zaswiadczenie_dochod',
      referenceNumber: `KAS/ROY/${save.currentDate.slice(0, 4)}/WYG`,
      title: 'Zaświadczenie o wygranej z koncesjonowanego Kasyna Royal',
      issuer: 'Kasyno Royal Sp. z o.o. (MF RP)',
      date: save.currentDate,
      amountPln: totalCasinoWins,
      relatedSourceIds: ['inne_legalne'],
      verifiedInGameHistory: true,
      details: `Potwierdzone wygrane kasynowe zaksięgowane na rachunku: ${formatPLN(totalCasinoWins)}.`,
    });
  }

  // 5. Owned real estate deed (proves asset ownership)
  if ((save.realEstate?.ownedPropertyIds || []).length > 0) {
    upsert({
      originKey: `real_estate_deeds_${(save.realEstate?.ownedPropertyIds || []).length}`,
      docType: 'akt_notarialny',
      referenceNumber: `KW/NMB/${save.currentDate.slice(0, 4)}/01`,
      title: `Odpis z Księgi Wieczystej i akty notarialne (${save.realEstate?.ownedPropertyIds.length} nieruch.)`,
      issuer: 'Sąd Rejonowy — Wydział Ksiąg Wieczystych',
      date: save.currentDate,
      amountPln: Math.max(250000, (save.realEstate?.ownedPropertyIds.length || 1) * 350000),
      relatedSourceIds: ['sprzedaz_nieruchomosci', 'oszczednosci'],
      verifiedInGameHistory: true,
      details: 'Potwierdzenie posiadanego majątku nieruchomego w rejestrze ksiąg wieczystych.',
    });
  }

  return existing.slice(0, 60);
}

// ============================================================================
// OFFICE / NOTARY CERTIFICATE ISSUER (REALISTIC FORMAL DOCUMENTS)
// ============================================================================

export type OfficialCertificateRequestId =
  | 'income_certificate'
  | 'transfer_statement'
  | 'inheritance_deed'
  | 'family_gift_sdz2'
  | 'private_sale_contract';

export function issueOfficialArchiveDocument(
  save: SaveGame,
  requestType: OfficialCertificateRequestId,
  declaredAmountPln?: number
): { ok: boolean; nextState: SaveGame; document?: ElectronicBankDocument; message: string } {
  const aml = getBankAmlState(save);
  const syncedDocs = syncElectronicDocumentArchive(save);
  const prefs = save.startPreferences;

  // Estimate real illegal/unexplained cash so players cannot magically launder pure crime cash as a "verified" deed
  const dirtyCashEver = round2(
    Math.max(0, save.illegalEarningsTotal || 0) +
      Math.max(0, save.chopShopEarningsTotal || 0) +
      Math.max(0, save.strippedPartsTotalEarned || 0)
  );
  const bankNow = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const totalWealth = round2(bankNow + (save.cashBalance || 0) + (save.savingsBalance || 0));

  let newDoc: ElectronicBankDocument | null = null;
  let feePln = 0;

  if (requestType === 'income_certificate') {
    const salarySum = round2(
      (save.transactions || [])
        .filter((t) => t.amount > 0 && (t.category === 'salary' || t.category === 'business'))
        .reduce((s, t) => s + t.amount, 0) +
        (save.interactiveJobs?.zabka?.totalEarnedPln || 0) +
        (save.interactiveJobs?.inpost?.totalEarnedPln || 0)
    );
    const job = save.currentJobId ? JOBS_CATALOG.find((j) => j.id === save.currentJobId) : null;
    const certifiedAmt = Math.max(salarySum, job ? Math.round(job.grossMonthly * 0.72) * 3 : 0);
    if (certifiedAmt <= 0) {
      return {
        ok: false,
        nextState: save,
        message: 'Urząd Skarbowy nie wykazuje jeszcze zarejestrowanych dochodów z pracy ani działalności.',
      };
    }
    feePln = 17;
    newDoc = {
      id: uid('doc'),
      docType: 'zaswiadczenie_dochod',
      referenceNumber: `US-ZAS/${save.currentDate.slice(0, 4)}/${Math.floor(1000 + Math.random() * 8999)}`,
      title: 'Oficjalne zaświadczenie o dochodach z Urzędu Skarbowego',
      issuer: 'Naczelnik Urzędu Skarbowego — Nowe Miasto Bursztynowe',
      date: save.currentDate,
      amountPln: certifiedAmt,
      usedAmountPln: 0,
      relatedSourceIds: ['umowa_o_prace', 'umowa_zlecenie', 'dzialalnosc_gospodarcza', 'oszczednosci'],
      verifiedInGameHistory: true,
      originKey: `us_income_cert_${Date.now()}`,
      details: `Urząd Skarbowy poświadcza legalne dochody w kwocie ${formatPLN(certifiedAmt)}.`,
    };
  } else if (requestType === 'transfer_statement') {
    const legalInflows = round2(
      (save.transactions || [])
        .filter((t) => t.amount > 0)
        .reduce((s, t) => s + t.amount, 0) + Math.max(0, save.savingsBalance || 0)
    );
    if (legalInflows <= 0) {
      return {
        ok: false,
        nextState: save,
        message: 'Brak zaksięgowanych wpływów na rachunku do wygenerowania zestawienia.',
      };
    }
    feePln = 0;
    newDoc = {
      id: uid('doc'),
      docType: 'potwierdzenie_przelewu',
      referenceNumber: `MBK-HIST/${save.currentDate.slice(0, 4)}/${Math.floor(1000 + Math.random() * 8999)}`,
      title: 'Potwierdzenie historii przelewów i oszczędności mBank',
      issuer: 'mBank S.A. · System Elektroniczny',
      date: save.currentDate,
      amountPln: legalInflows,
      usedAmountPln: 0,
      relatedSourceIds: ['oszczednosci', 'inne_legalne', 'umowa_o_prace'],
      verifiedInGameHistory: true,
      originKey: `mbank_stmt_${Date.now()}`,
      details: `Elektroniczny wyciąg potwierdzający wpływy i zgromadzone oszczędności (${formatPLN(legalInflows)}).`,
    };
  } else if (requestType === 'inheritance_deed') {
    // Realistic Polish Notarial Inheritance Deed (Akt Poświadczenia Dziedziczenia)
    // Verified cleanly if player has legal/family wealth & NOT trying to cover obvious crime cash
    const wealthBase =
      prefs?.parentsWealth === 'milionerzy'
        ? 1200000
        : prefs?.parentsWealth === 'bardzo_wysoki'
        ? 600000
        : prefs?.parentsWealth === 'wysoki'
        ? 350000
        : 180000;
    const requested = Math.max(10000, round2(declaredAmountPln || Math.min(Math.max(save.cashBalance || 0, 50000), wealthBase)));
    const backedByLegalOrigin =
      dirtyCashEver < requested * 0.45 &&
      (prefs?.familyRelation !== 'brak_kontaktu' || totalWealth >= requested);
    feePln = 150;
    newDoc = {
      id: uid('doc'),
      docType: 'dokument_spadkowy',
      referenceNumber: `APD/NOT/${save.currentDate.slice(0, 4)}/${Math.floor(100 + Math.random() * 899)}`,
      title: 'Akt Poświadczenia Dziedziczenia (Spadek po krewnym)',
      issuer: 'Kancelaria Notarialna · Rejestr Spadkowy PL',
      date: save.currentDate,
      amountPln: requested,
      usedAmountPln: 0,
      relatedSourceIds: ['spadek'],
      verifiedInGameHistory: backedByLegalOrigin,
      originKey: `notary_inheritance_${Date.now()}`,
      details: backedByLegalOrigin
        ? `Wpis w Rejestrze Spadkowym na kwotę ${formatPLN(requested)} (zgłoszenie SD-Z2 — zwolnienie z podatku w grupie 0).`
        : `Oświadczenie spadkowe na ${formatPLN(requested)} — brak pełnego potwierdzenia przepływu masy spadkowej w rejestrze.`,
    };
  } else if (requestType === 'family_gift_sdz2') {
    const requested = Math.max(
      5000,
      round2(declaredAmountPln || Math.max(save.cashBalance || 0, 25000))
    );
    const familySupportsGift =
      prefs?.familyRelation !== 'brak_kontaktu' &&
      prefs?.familyRelation !== 'toksyczne' &&
      dirtyCashEver < requested * 0.5;
    feePln = 50;
    newDoc = {
      id: uid('doc'),
      docType: 'umowa_darowizny',
      referenceNumber: `SD-Z2/US/${save.currentDate.slice(0, 4)}/${Math.floor(1000 + Math.random() * 8999)}`,
      title: 'Umowa darowizny rodzinnej + potwierdzenie SD-Z2',
      issuer: 'Urząd Skarbowy / Rodzina (Grupa podatkowa 0)',
      date: save.currentDate,
      amountPln: requested,
      usedAmountPln: 0,
      relatedSourceIds: ['darowizna_rodzina'],
      verifiedInGameHistory: familySupportsGift,
      originKey: `gift_sdz2_${Date.now()}`,
      details: familySupportsGift
        ? `Zgłoszona w US darowizna od najbliższej rodziny w kwocie ${formatPLN(requested)}.`
        : `Umowa prywatna darowizny na ${formatPLN(requested)} — wymaga potwierdzenia przelewu darczyńcy.`,
    };
  } else if (requestType === 'private_sale_contract') {
    const requested = Math.max(1000, round2(declaredAmountPln || Math.min(save.cashBalance || 5000, 35000)));
    const hasLegalAssetSaleBacking =
      dirtyCashEver < requested * 0.4 &&
      ((save.ownedCars || []).length > 0 ||
        (save.ownedWatchIds || []).length > 0 ||
        (save.ownedBikes || []).length > 0 ||
        requested <= 30000);
    feePln = 20;
    newDoc = {
      id: uid('doc'),
      docType: 'umowa_sprzedazy',
      referenceNumber: `UKS/PRYW/${save.currentDate.slice(0, 4)}/${Math.floor(100 + Math.random() * 899)}`,
      title: 'Umowa sprzedaży ruchomości / mienia prywatnego (PCC-3)',
      issuer: 'Strony umowy · Urząd Skarbowy (PCC)',
      date: save.currentDate,
      amountPln: requested,
      usedAmountPln: 0,
      relatedSourceIds: ['sprzedaz_przedmiotow', 'sprzedaz_samochodu'],
      verifiedInGameHistory: hasLegalAssetSaleBacking,
      originKey: `priv_sale_${Date.now()}`,
      details: `Umowa cywilnoprawna sprzedaży mienia prywatnego na kwotę ${formatPLN(requested)}.`,
    };
  }

  if (!newDoc) {
    return { ok: false, nextState: save, message: 'Nieobsługiwany typ dokumentu.' };
  }

  let nextBank = bankNow;
  let nextCash = save.cashBalance ?? 0;
  if (feePln > 0) {
    if (nextBank >= feePln) {
      nextBank = round2(nextBank - feePln);
    } else if (nextCash >= feePln) {
      nextCash = round2(nextCash - feePln);
    } else {
      return {
        ok: false,
        nextState: save,
        message: `Brak środków na opłatę skarbową/notarialną (${formatPLN(feePln)}).`,
      };
    }
  }

  const nextState: SaveGame = {
    ...save,
    bankBalance: nextBank,
    balance: nextBank,
    cashBalance: nextCash,
    bankAml: {
      ...aml,
      documents: [newDoc, ...syncedDocs].slice(0, 60),
      notaryCertificatesIssuedCount: (aml.notaryCertificatesIssuedCount || 0) + 1,
    },
  };

  return {
    ok: true,
    nextState,
    document: newDoc,
    message: `Dodano dokument do Elektronicznego Archiwum: ${newDoc.title} (${newDoc.referenceNumber})${feePln > 0 ? ` · opłata ${formatPLN(feePln)}` : ''}.`,
  };
}

// ============================================================================
// MULTI-FACTOR POLISH AML RISK ANALYZER (NO AGE BIAS, NO RIGID SINGLE THRESHOLD)
// ============================================================================

interface AmlRiskEvaluation {
  riskScore: number; // 0..100
  needsVerification: boolean;
  holdTemporarily: boolean;
  heldAmountPln: number;
  riskFactors: string[];
  reasonSummary: string;
  requiredDocTypes: BankDocumentType[];
}

export function analyzeCashDepositAmlRisk(
  save: SaveGame,
  amount: number,
  declaredSourceId: BankFundsSourceId | null
): AmlRiskEvaluation {
  const aml = getBankAmlState(save);
  const docs = syncElectronicDocumentArchive(save);

  // 1. Historical legal inflow baseline (last 90 days)
  const inflows90d = (save.transactions || [])
    .filter(
      (t) =>
        t.amount > 0 &&
        diffDaysISO(t.date, save.currentDate) <= 90 &&
        t.category !== 'atm'
    )
    .reduce((s, t) => s + t.amount, 0);

  const regularSalaryTx = (save.transactions || []).filter(
    (t) => t.amount > 0 && t.category === 'salary' && diffDaysISO(t.date, save.currentDate) <= 90
  );
  const hasRegularIncome =
    regularSalaryTx.length >= 2 ||
    Boolean(save.currentJobId) ||
    Boolean(save.interactiveJobs?.zabka?.employed) ||
    Boolean(save.interactiveJobs?.inpost?.employed) ||
    save.business?.status === 'active';

  // 2. Previously withdrawn cash from player's own bank account (re-depositing own savings)
  const recentAtmWithdrawals = (save.transactions || [])
    .filter((t) => t.amount < 0 && t.category === 'atm' && diffDaysISO(t.date, save.currentDate) <= 120)
    .reduce((s, t) => s + Math.abs(t.amount), 0);

  // 3. Recent cash deposit frequency & structuring (last 14 days)
  const recentDeposits14d = aml.depositHistory.filter(
    (d) => diffDaysISO(d.date, save.currentDate) <= 14
  );
  const recentDeposits14dCount = recentDeposits14d.length;
  const recentDeposits14dTotal = recentDeposits14d.reduce((s, d) => s + d.amountPln, 0);

  // 4. Documented legal coverage already present in Electronic Archive
  const verifiedArchiveAvailable = docs
    .filter((d) => d.verifiedInGameHistory)
    .reduce((s, d) => s + Math.max(0, d.amountPln - d.usedAmountPln), 0);

  // 5. Undocumented / illegal cash share in player's career
  const illegalTotal = round2(
    Math.max(0, save.illegalEarningsTotal || 0) +
      Math.max(0, save.chopShopEarningsTotal || 0) +
      Math.max(0, save.strippedPartsTotalEarned || 0)
  );
  const legalCareerBaseline = Math.max(
    1,
    inflows90d +
      recentAtmWithdrawals +
      (save.interactiveJobs?.zabka?.totalEarnedPln || 0) +
      (save.interactiveJobs?.inpost?.totalEarnedPln || 0) +
      (save.business?.totalRevenueAllTime || 0) +
      verifiedArchiveAvailable
  );
  const undocumentedCashRatio = illegalTotal > 0 ? illegalTotal / (illegalTotal + legalCareerBaseline) : 0;

  let score = 0;
  const factors: string[] = [];

  // Factor A: Scale of deposit relative to established financial profile (NOT age!)
  const normalExpectedDeposit = Math.max(
    8000,
    inflows90d * 0.65,
    recentAtmWithdrawals * 0.9,
    save.business?.status === 'active' ? 65000 : 0
  );

  if (amount > normalExpectedDeposit * 4 && amount >= 40000) {
    score += 36;
    factors.push(
      `Kwota wpłaty (${formatPLN(amount)}) znacząco odbiega od dotychczasowej skali regularnych wpływów na rachunku.`
    );
  } else if (amount > normalExpectedDeposit * 1.8 && amount >= 15000) {
    score += 22;
    factors.push(
      `Jednorazowa wpłata gotówkowa (${formatPLN(amount)}) przekracza typowy profil transakcyjny rachunku.`
    );
  } else if (amount >= 65000) {
    // Polish AML Act (15 000 EUR ~ 65 000 zł) statutory attention factor — NOT an auto-block!
    score += 18;
    factors.push(
      `Transakcja gotówkowa przekracza równowartość 15 000 EUR (standardowa analiza należytej staranności wg ustawy AML).`
    );
  }

  // Factor B: Irregular / missing employment or documented inflow history
  if (!hasRegularIncome && amount >= 12000 && recentAtmWithdrawals < amount * 0.7) {
    score += 18;
    factors.push(
      'Brak regularnych wpływów z wynagrodzenia lub działalności gospodarczej w historii rachunku.'
    );
  }

  // Factor C: Structuring / frequent cash deposits in short window
  if (recentDeposits14dCount >= 3 && recentDeposits14dTotal + amount >= 45000) {
    score += 24;
    factors.push(
      `Wykryto serię ${recentDeposits14dCount + 1} wpłat gotówkowych w ciągu 14 dni (łącznie ${formatPLN(
        recentDeposits14dTotal + amount
      )}).`
    );
  } else if (recentDeposits14dCount >= 2 && amount >= 15000) {
    score += 11;
    factors.push('Zwiększona częstotliwość wpłat gotówkowych w ostatnich dniach.');
  }

  // Factor D: High undocumented / illegal earnings ratio vs legal baseline
  if (undocumentedCashRatio >= 0.45 && amount >= 10000) {
    score += 25;
    factors.push(
      'Rozbieżność między wysokością wpłacanej gotówki a udokumentowanymi źródłami przychodów.'
    );
  } else if (undocumentedCashRatio >= 0.2 && amount >= 25000) {
    score += 12;
  }

  // Factor E: Mitigating positive factors (realistic Polish bank trust & profile coherence!)
  if (recentAtmWithdrawals >= amount * 0.9 && amount <= 150000) {
    score -= 24; // Player is simply depositing cash they withdrew from this bank earlier!
  }
  if (verifiedArchiveAvailable >= amount && declaredSourceId) {
    const matchingReady = docs.some(
      (d) =>
        d.verifiedInGameHistory &&
        d.relatedSourceIds.includes(declaredSourceId) &&
        d.amountPln - d.usedAmountPln >= amount * 0.85
    );
    if (matchingReady) {
      score -= 22; // Consistent declared source already backed by real game record
    }
  }
  if (aml.complianceTrustScore >= 75) {
    score -= 10; // Prior positive verifications reduce unnecessary friction
  } else if (aml.complianceTrustScore <= 30) {
    score += 12; // Prior unresolved or inconsistent verifications heighten scrutiny
  }

  // Never trigger AML verification on tiny everyday deposits (< 3 500 zł) unless heavy structuring
  if (amount < 3500 && recentDeposits14dCount < 4) {
    score = Math.min(score, 15);
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const needsVerification = finalScore >= 38;

  // Dynamic liquidity policy (confirmed by user):
  // Moderate risk (38..67) -> funds available immediately while bank asks for explanation.
  // High risk (>= 68) -> funds (or unexplained excess) placed in temporary technical hold until verified!
  const holdTemporarily = needsVerification && finalScore >= 68;
  const heldAmountPln = holdTemporarily ? round2(amount) : 0;

  const sourceSpec = declaredSourceId
    ? BANK_FUNDS_SOURCES.find((s) => s.id === declaredSourceId)
    : null;
  const requiredDocTypes: BankDocumentType[] = sourceSpec
    ? sourceSpec.matchingDocTypes
    : amount >= 100000
    ? ['akt_notarialny', 'dokument_spadkowy', 'umowa_darowizny', 'umowa_sprzedazy', 'dokumenty_firmowe']
    : ['umowa_pracy', 'zaswiadczenie_dochod', 'umowa_sprzedazy', 'potwierdzenie_przelewu'];

  const reasonSummary =
    factors.length > 0
      ? factors.join(' ')
      : `Standardowa weryfikacja źródła pochodzenia wpłaty gotówkowej ${formatPLN(amount)} w ramach przepisów o przeciwdziałaniu praniu pieniędzy (AML).`;

  return {
    riskScore: finalScore,
    needsVerification,
    holdTemporarily,
    heldAmountPln,
    riskFactors: factors,
    reasonSummary,
    requiredDocTypes,
  };
}

// ============================================================================
// UNIFIED CASH DEPOSIT EXECUTOR (mBANK, ATM, BRANCH, NBP — NO WEALTH CAP!)
// ============================================================================

export function executeRealisticCashDeposit(
  save: SaveGame,
  params: {
    amount: number;
    channel: BankDepositChannel;
    declaredSourceId?: BankFundsSourceId | null;
    channelDetailName?: string;
  }
): {
  ok: boolean;
  nextState: SaveGame;
  error?: string;
  message: string;
  verificationTriggered: boolean;
  heldTemporarily: boolean;
  amlCase?: BankAmlVerificationCase;
} {
  const amount = Number.isFinite(params.amount) && params.amount > 0 ? round2(params.amount) : 0;
  if (amount <= 0) {
    return {
      ok: false,
      nextState: save,
      error: 'Wpisz poprawną kwotę wpłaty większą od 0 zł.',
      message: 'Wpisz poprawną kwotę wpłaty większą od 0 zł.',
      verificationTriggered: false,
      heldTemporarily: false,
    };
  }

  const aml = getBankAmlState(save);
  if (aml.cooperationTerminated) {
    return {
      ok: false,
      nextState: save,
      error:
        'Umowa rachunku w mBank została wypowiedziana. Odwiedź Oddział mBank, aby wypłacić środki lub złożyć wniosek o ponowne otwarcie rachunku.',
      message:
        'Umowa rachunku w mBank została wypowiedziana. Odwiedź Oddział mBank.',
      verificationTriggered: false,
      heldTemporarily: false,
    };
  }

  const currentCash = Math.max(0, round2(save.cashBalance || 0));
  if (amount > currentCash + 0.001) {
    const err = `Brak wystarczającej gotówki w portfelu (posiadasz ${formatPLN(currentCash)}).`;
    return {
      ok: false,
      nextState: save,
      error: err,
      message: err,
      verificationTriggered: false,
      heldTemporarily: false,
    };
  }

  const currentBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const syncedDocs = syncElectronicDocumentArchive(save);
  const channelLabel = params.channelDetailName || getChannelLabel(params.channel);
  const declaredSourceId = params.declaredSourceId ?? null;

  const risk = analyzeCashDepositAmlRisk(save, amount, declaredSourceId);

  // If there's already an active unresolved AML case and player makes another sizable deposit,
  // merge it into the active case transparently instead of overwriting!
  const shouldOpenOrUpdateCase = risk.needsVerification || (Boolean(aml.activeCase) && amount >= 10000);
  const holdThisDeposit = risk.holdTemporarily || (Boolean(aml.activeCase?.heldAmountPln) && amount >= 25000);
  const heldAdded = holdThisDeposit ? amount : 0;

  const nextCash = round2(currentCash - amount);
  const immediateBankCredit = holdThisDeposit ? 0 : amount;
  const nextBank = round2(currentBank + immediateBankCredit);
  const nextHeldTotal = round2(aml.heldFundsPln + heldAdded);

  const tx: BankTransaction = {
    id: uid('tx_dep'),
    date: save.currentDate,
    title: holdThisDeposit
      ? `Wpłata gotówki (${channelLabel}) — weryfikacja AML (środki czasowo wstrzymane)`
      : `Wpłata gotówki (${channelLabel} · 0%)`,
    counterparty: channelLabel,
    category: 'atm',
    amount: immediateBankCredit > 0 ? amount : 0,
    balanceAfter: nextBank,
  };

  let nextActiveCase = aml.activeCase;
  const nextCorrespondence = [...aml.correspondence];
  const nextPush = [...aml.pushNotifications];
  let createdOrUpdatedCase: BankAmlVerificationCase | undefined;

  if (shouldOpenOrUpdateCase) {
    const deadlineDate = addDaysISO(save.currentDate, 7);
    if (nextActiveCase) {
      nextActiveCase = {
        ...nextActiveCase,
        amountPln: round2(nextActiveCase.amountPln + amount),
        heldAmountPln: round2(nextActiveCase.heldAmountPln + heldAdded),
        riskScore: Math.max(nextActiveCase.riskScore, risk.riskScore),
        riskFactors: Array.from(new Set([...nextActiveCase.riskFactors, ...risk.riskFactors])).slice(0, 6),
        status:
          nextActiveCase.status === 'analyzing' ? 'additional_verification' : nextActiveCase.status,
        declaredSourceId: declaredSourceId ?? nextActiveCase.declaredSourceId,
      };
      createdOrUpdatedCase = nextActiveCase;
    } else {
      const caseNumber = `AML/${save.currentDate.slice(0, 4)}/${Math.floor(10000 + Math.random() * 89999)}`;
      nextActiveCase = {
        id: uid('aml_case'),
        caseNumber,
        status: 'awaiting_documents',
        amountPln: amount,
        heldAmountPln: heldAdded,
        channel: params.channel,
        channelLabel,
        startedDate: save.currentDate,
        startedTimeMinutes: save.currentTimeMinutes,
        deadlineDate,
        reasonForContact: risk.reasonSummary,
        riskScore: risk.riskScore,
        riskFactors: risk.riskFactors,
        requiredDocTypes: risk.requiredDocTypes,
        declaredSourceId,
        clientExplanation: '',
        submittedDocIds: [],
        submissionRound: 0,
        analysisReadyAtTotalMinutes: null,
        decision: null,
        decisionNote: null,
        closedDate: null,
      };
      createdOrUpdatedCase = nextActiveCase;

      const officialMessageBody = holdThisDeposit
        ? `Szanowny Kliencie, w związku z ostatnią transakcją na rachunku (${formatPLN(
            amount
          )} · ${channelLabel}) prosimy o przedstawienie informacji dotyczących źródła pochodzenia środków. Prosimy o dostarczenie odpowiednich dokumentów w zakładce „Weryfikacja finansowa” do dnia ${formatDatePL(
            deadlineDate
          )}. Ze względu na istotne odchylenie od historii rachunku środki (${formatPLN(
            heldAdded
          )}) zostały czasowo wstrzymane do zakończenia analizy.`
        : `Szanowny Kliencie, w związku z ostatnią transakcją na rachunku (${formatPLN(
            amount
          )} · ${channelLabel}) prosimy o przedstawienie informacji dotyczących źródła pochodzenia środków. Prosimy o dostarczenie odpowiednich dokumentów w zakładce „Weryfikacja finansowa” do dnia ${formatDatePL(
            deadlineDate
          )}. Środki są dostępne na rachunku podczas trwania weryfikacji.`;

      nextCorrespondence.unshift({
        id: uid('msg_bank'),
        caseId: nextActiveCase.id,
        sender: 'bank',
        senderLabel: 'Dział Bezpieczeństwa Finansowego i AML · mBank',
        date: save.currentDate,
        timeMinutes: save.currentTimeMinutes,
        subject: `Prośba o wyjaśnienie źródła środków — sprawa ${caseNumber}`,
        body: officialMessageBody,
        read: false,
      });

      nextPush.unshift({
        id: uid('push_aml'),
        date: save.currentDate,
        timeMinutes: save.currentTimeMinutes,
        title: `mBank: Weryfikacja finansowa (${formatPLN(amount)})`,
        body: holdThisDeposit
          ? `Prosimy o dokumenty potwierdzające źródło środków (sprawa ${caseNumber}). Kwota czasowo wstrzymana do analizy.`
          : `Prosimy o krótkie wyjaśnienie i dokumenty do wpłaty ${formatPLN(amount)} w zakładce „Weryfikacja finansowa”.`,
        tone: holdThisDeposit ? 'warning' : 'info',
        caseId: nextActiveCase.id,
        read: false,
      });
    }
  }

  const depositLogEntry: BankDepositLogEntry = {
    id: uid('dep_log'),
    date: save.currentDate,
    timeMinutes: save.currentTimeMinutes,
    amountPln: amount,
    channel: params.channel,
    channelLabel,
    declaredSourceId,
    triggeredVerification: shouldOpenOrUpdateCase,
    caseId: createdOrUpdatedCase?.id ?? null,
    heldTemporarily: holdThisDeposit,
  };

  const currentMonth = save.currentDate.slice(0, 7);
  const prevMonthlyDeposits =
    save.monthlyCashDepositsMonth === currentMonth ? round2(save.monthlyCashDepositsTotal || 0) : 0;

  const nextState: SaveGame = {
    ...save,
    cashBalance: nextCash,
    bankBalance: nextBank,
    balance: nextBank,
    monthlyCashDepositsMonth: currentMonth,
    monthlyCashDepositsTotal: round2(prevMonthlyDeposits + amount),
    transactions: [tx, ...(save.transactions || [])].slice(0, 220),
    bankAml: {
      ...aml,
      activeCase: nextActiveCase,
      documents: syncedDocs,
      correspondence: nextCorrespondence.slice(0, 80),
      pushNotifications: nextPush.slice(0, 40),
      depositHistory: [depositLogEntry, ...aml.depositHistory].slice(0, 80),
      heldFundsPln: nextHeldTotal,
    },
  };

  const message = shouldOpenOrUpdateCase
    ? holdThisDeposit
      ? `Przyjęto wpłatę ${formatPLN(amount)} (${channelLabel}). Bank rozpoczął weryfikację AML — środki zostały czasowo wstrzymane do przesłania dokumentów w zakładce „Weryfikacja finansowa”.`
      : `Wpłacono ${formatPLN(amount)} na konto (${channelLabel}). Bank przesłał wiadomość z prośbą o wyjaśnienie źródła środków w zakładce „Weryfikacja finansowa”.`
    : `Wpłacono ${formatPLN(amount)} gotówki na konto bankowe (${channelLabel} · 0% prowizji). Transakcja zgodna z profilem rachunku.`;

  return {
    ok: true,
    nextState,
    message,
    verificationTriggered: shouldOpenOrUpdateCase,
    heldTemporarily: holdThisDeposit,
    amlCase: createdOrUpdatedCase,
  };
}

// ============================================================================
// SUBMIT EXPLANATION & DOCUMENTS + CROSS-CHECK ENGINE + 8 BANK DECISIONS
// ============================================================================

export function submitAmlVerificationResponse(
  save: SaveGame,
  params: {
    sourceId: BankFundsSourceId;
    explanation: string;
    selectedDocIds: string[];
  }
): { ok: boolean; nextState: SaveGame; message: string } {
  const aml = getBankAmlState(save);
  const active = aml.activeCase;
  if (!active) {
    return { ok: false, nextState: save, message: 'Brak aktywnej kontroli finansowej.' };
  }
  if (active.status === 'analyzing') {
    return {
      ok: false,
      nextState: save,
      message: 'Bank jest już w trakcie analizy przesłanych dokumentów.',
    };
  }

  const syncedDocs = syncElectronicDocumentArchive(save);
  const sourceSpec =
    BANK_FUNDS_SOURCES.find((s) => s.id === params.sourceId) ?? BANK_FUNDS_SOURCES[0];

  const mergedDocIds = Array.from(new Set([...active.submittedDocIds, ...params.selectedDocIds]));
  const nowTotal = getSaveTotalMinutes(save.currentDate, save.currentTimeMinutes);
  // Bank finishes analysis in ~35 in-game minutes (or instantly at mBank branch!)
  const reviewDurationMinutes = active.submissionRound === 0 ? 35 : 45;

  const updatedCase: BankAmlVerificationCase = {
    ...active,
    status: 'analyzing',
    declaredSourceId: params.sourceId,
    clientExplanation: params.explanation.trim() || `Deklarowane źródło: ${sourceSpec.label}.`,
    submittedDocIds: mergedDocIds,
    submissionRound: active.submissionRound + 1,
    analysisReadyAtTotalMinutes: nowTotal + reviewDurationMinutes,
  };

  const attachedTitles = mergedDocIds
    .map((id) => syncedDocs.find((d) => d.id === id)?.title)
    .filter(Boolean)
    .join(', ');

  const clientMsg: BankCorrespondenceMessage = {
    id: uid('msg_cli'),
    caseId: active.id,
    sender: 'client',
    senderLabel: save.playerName,
    date: save.currentDate,
    timeMinutes: save.currentTimeMinutes,
    subject: `Wyjaśnienie źródła środków (${sourceSpec.shortLabel}) — ${active.caseNumber}`,
    body: `Wskazane źródło: ${sourceSpec.label}. ${
      params.explanation.trim() ? `Komentarz: ${params.explanation.trim()}. ` : ''
    }${
      attachedTitles
        ? `Załączone dokumenty: ${attachedTitles}.`
        : 'Złożono wyjaśnienie pisemne bez załączników (oczekiwanie na ocenę analityka).'
    }`,
    attachedDocIds: mergedDocIds,
    read: true,
  };

  const bankAckMsg: BankCorrespondenceMessage = {
    id: uid('msg_ack'),
    caseId: active.id,
    sender: 'bank',
    senderLabel: 'Dział Bezpieczeństwa Finansowego i AML · mBank',
    date: save.currentDate,
    timeMinutes: save.currentTimeMinutes,
    subject: `Potwierdzenie otrzymania dokumentów — ${active.caseNumber}`,
    body: `Dziękujemy za przesłanie informacji. Analityk AML rozpoczął weryfikację zgodności dokumentów z historią rachunku. Decyzja zostanie przekazana wkrótce (możesz również przyspieszyć rozpatrzenie osobiście w Oddziale mBank).`,
    read: false,
  };

  return {
    ok: true,
    nextState: {
      ...save,
      bankAml: {
        ...aml,
        activeCase: updatedCase,
        documents: syncedDocs,
        correspondence: [bankAckMsg, clientMsg, ...aml.correspondence].slice(0, 80),
      },
    },
    message: `Przesłano wyjaśnienie i dokumenty do sprawy ${active.caseNumber}. Status zmieniony na „Analiza dokumentów”.`,
  };
}

/**
 * Evaluates submitted documents against real game history (never blindly accepting invalid docs
 * and never automatically treating a missing document as guilt or forfeiture).
 */
export function evaluateAndResolveAmlCase(
  save: SaveGame,
  forceResolveNow = false
): { changed: boolean; nextState: SaveGame; pushHeadline?: string } {
  const aml = getBankAmlState(save);
  const active = aml.activeCase;
  if (!active) return { changed: false, nextState: save };

  const nowTotal = getSaveTotalMinutes(save.currentDate, save.currentTimeMinutes);

  // Case A: Deadline missed without submitting documents -> realistic gentle escalation (NEVER automatic confiscation!)
  if (
    (active.status === 'awaiting_documents' || active.status === 'additional_verification') &&
    save.currentDate > active.deadlineDate
  ) {
    const nextBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
    const heldAmt = round2(active.heldAmountPln);
    const hasHighCrimeIndicator =
      (save.illegalEarningsTotal || 0) + (save.chopShopEarningsTotal || 0) > active.amountPln * 0.6;

    const decision: BankAmlDecisionId = hasHighCrimeIndicator
      ? 'refuse_transaction'
      : 'temporary_restriction';
    const restrictUntil = addDaysISO(save.currentDate, 3);

    const closedCase: BankAmlVerificationCase = {
      ...active,
      status: 'restricted',
      decision,
      closedDate: save.currentDate,
      heldAmountPln: 0,
      refusedCashReturnedPln: decision === 'refuse_transaction' ? heldAmt : 0,
      decisionNote:
        decision === 'refuse_transaction'
          ? `Upłynął termin odpowiedzi (${formatDatePL(active.deadlineDate)}). Bank podjął decyzję o odmowie wykonania transakcji — wstrzymana kwota ${formatPLN(heldAmt)} została udostępniona do odbioru w gotówce bez przepadku środków.`
          : `Brak odpowiedzi w terminie do ${formatDatePL(active.deadlineDate)}. Nałożono czasowe ograniczenie wybranych operacji do ${formatDatePL(restrictUntil)} (środki pozostają Twoją własnością).`,
    };

    const releasedBank = decision === 'temporary_restriction' ? round2(nextBank + heldAmt) : nextBank;
    const refundPool =
      decision === 'refuse_transaction'
        ? round2(aml.refusedCashToClaimPln + heldAmt)
        : aml.refusedCashToClaimPln;

    const msg: BankCorrespondenceMessage = {
      id: uid('msg_dl'),
      caseId: active.id,
      sender: 'bank',
      senderLabel: 'Dział Bezpieczeństwa Finansowego i AML · mBank',
      date: save.currentDate,
      timeMinutes: save.currentTimeMinutes,
      subject: `Decyzja banku (${BANK_AML_DECISION_LABELS[decision]}) — ${active.caseNumber}`,
      body: closedCase.decisionNote || '',
      read: false,
    };
    const push: BankPushNotification = {
      id: uid('push_dl'),
      date: save.currentDate,
      timeMinutes: save.currentTimeMinutes,
      title: `mBank: ${BANK_AML_DECISION_LABELS[decision]}`,
      body: closedCase.decisionNote || '',
      tone: 'warning',
      caseId: active.id,
      read: false,
    };

    return {
      changed: true,
      pushHeadline: push.title,
      nextState: {
        ...save,
        bankBalance: releasedBank,
        balance: releasedBank,
        bankAml: {
          ...aml,
          activeCase: null,
          pastCases: [closedCase, ...aml.pastCases].slice(0, 40),
          correspondence: [msg, ...aml.correspondence].slice(0, 80),
          pushNotifications: [push, ...aml.pushNotifications].slice(0, 40),
          heldFundsPln: Math.max(0, round2(aml.heldFundsPln - heldAmt)),
          refusedCashToClaimPln: refundPool,
          complianceTrustScore: Math.max(15, aml.complianceTrustScore - 10),
          restrictionUntilDate: decision === 'temporary_restriction' ? restrictUntil : aml.restrictionUntilDate,
          restrictionReason:
            decision === 'temporary_restriction'
              ? `Czasowe ograniczenie AML po braku dokumentów (${active.caseNumber})`
              : aml.restrictionReason,
        },
      },
    };
  }

  // Case B: Analyzing submitted documents -> check timer or immediate branch review
  if (active.status !== 'analyzing') {
    return { changed: false, nextState: save };
  }
  if (!forceResolveNow && active.analysisReadyAtTotalMinutes !== null && nowTotal < active.analysisReadyAtTotalMinutes) {
    return { changed: false, nextState: save };
  }

  const syncedDocs = syncElectronicDocumentArchive(save);
  const sourceSpec = active.declaredSourceId
    ? BANK_FUNDS_SOURCES.find((s) => s.id === active.declaredSourceId)
    : null;

  const attachedDocs = active.submittedDocIds
    .map((id) => syncedDocs.find((d) => d.id === id))
    .filter((d): d is ElectronicBankDocument => Boolean(d));

  // Cross-check each document against real game history & declared source
  let verifiedMatchedCoverage = 0;
  let unverifiedClaimedCoverage = 0;
  let mismatchedDocCount = 0;

  for (const doc of attachedDocs) {
    const remaining = Math.max(0, round2(doc.amountPln - doc.usedAmountPln));
    const matchesSource =
      !sourceSpec ||
      doc.relatedSourceIds.includes(sourceSpec.id) ||
      sourceSpec.matchingDocTypes.includes(doc.docType);

    if (!matchesSource) {
      mismatchedDocCount += 1;
      continue;
    }

    if (doc.verifiedInGameHistory) {
      verifiedMatchedCoverage = round2(verifiedMatchedCoverage + remaining);
    } else {
      unverifiedClaimedCoverage = round2(unverifiedClaimedCoverage + remaining);
    }
  }

  const coverageRatio = active.amountPln > 0 ? verifiedMatchedCoverage / active.amountPln : 1;
  const illegalCareerTotal = round2(
    Math.max(0, save.illegalEarningsTotal || 0) +
      Math.max(0, save.chopShopEarningsTotal || 0) +
      Math.max(0, save.strippedPartsTotalEarned || 0)
  );
  const strongIllegalEvidence =
    illegalCareerTotal >= active.amountPln * 0.65 && coverageRatio < 0.35;
  const previousNegativeCases = aml.pastCases.filter(
    (c) =>
      c.decision === 'refuse_transaction' ||
      c.decision === 'notify_authorities' ||
      c.decision === 'temporary_restriction'
  ).length;

  let decision: BankAmlDecisionId;
  let nextStatus: BankAmlStatus;
  let decisionNote: string;
  let closeCase = true;
  let releaseHeldToBank = false;
  let returnHeldAsCash = false;
  let notifyGiif = false;
  let terminateCoop = false;
  let setRestrictionDays = 0;

  if (coverageRatio >= 0.85 && attachedDocs.length > 0) {
    // Full match with real game documents -> clean approval!
    decision =
      coverageRatio >= 0.98 && mismatchedDocCount === 0
        ? 'completed_no_objections'
        : 'accepted_explanations';
    nextStatus = 'approved';
    releaseHeldToBank = true;
    decisionNote =
      decision === 'completed_no_objections'
        ? `Przedstawione dokumenty są w pełni spójne z historią finansową i potwierdzają legalne źródło (${sourceSpec?.label || 'udokumentowane'}). Weryfikacja zakończona bez zastrzeżeń${
            active.heldAmountPln > 0
              ? ` — zwolniono wstrzymaną kwotę ${formatPLN(active.heldAmountPln)} na rachunek.`
              : '.'
          }`
        : `Bank zaakceptował złożone wyjaśnienia i dokumentację dla kwoty ${formatPLN(active.amountPln)} (${sourceSpec?.label || 'źródło legalne'}). Środki są w pełni dostępne.`;
  } else if (
    coverageRatio >= 0.55 ||
    (attachedDocs.length === 0 && active.amountPln <= 25000 && !strongIllegalEvidence && active.clientExplanation.length >= 12)
  ) {
    // Reasonable explanation for modest amount or partial docs:
    if (active.submissionRound === 1 && coverageRatio < 0.75 && active.amountPln >= 25000) {
      // Realistic bank step: request additional documents (NOT guilt!)
      decision = 'request_additional_docs';
      nextStatus = 'additional_verification';
      closeCase = false;
      decisionNote = `Przedstawione dokumenty pokrywają część kwoty (${formatPLN(
        verifiedMatchedCoverage
      )} z ${formatPLN(
        active.amountPln
      )}). Prosimy o dosłanie dodatkowego dokumentu (np. zaświadczenia o dochodach, aktu notarialnego lub potwierdzenia przelewu). Termin wydłużono o 7 dni.`;
    } else if (active.submissionRound === 1 && unverifiedClaimedCoverage >= active.amountPln * 0.7) {
      decision = 'extend_verification';
      nextStatus = 'additional_verification';
      closeCase = false;
      decisionNote = `Bank przedłużył weryfikację sprawy ${active.caseNumber} w celu potwierdzenia wpisu w rejestrach zewnętrznych. Możesz uzupełnić dodatkowe dokumenty lub zgłosić się do Oddziału mBank.`;
    } else {
      decision = 'accepted_explanations';
      nextStatus = 'approved';
      releaseHeldToBank = true;
      decisionNote = `Po analizie wyjaśnień i historii rachunku bank przyjął oświadczenie klienta jako wiarygodne. Weryfikacja zakończona pozytywnie.`;
    }
  } else if (active.submissionRound === 1 && !strongIllegalEvidence) {
    // Missing/insufficient documents on 1st submission -> politely request additional documents!
    decision = 'request_additional_docs';
    nextStatus = 'additional_verification';
    closeCase = false;
    decisionNote =
      mismatchedDocCount > 0
        ? `Załączone dokumenty nie odpowiadają zadeklarowanemu źródłu („${sourceSpec?.label}”) lub nie pokrywają weryfikowanej kwoty ${formatPLN(
            active.amountPln
          )}. Brak właściwego dokumentu nie oznacza naruszenia prawa — prosimy o załączenie pasującego dokumentu z Archiwum lub pobranie zaświadczenia.`
        : `Do zakończenia weryfikacji wpłaty ${formatPLN(
            active.amountPln
          )} prosimy o dołączenie dokumentu potwierdzającego źródło („${sourceSpec?.label}”). Możesz pobrać aktualne zaświadczenie lub odpis notarialny w Elektronicznym Archiwum.`;
  } else if (strongIllegalEvidence && previousNegativeCases >= 2) {
    decision = 'terminate_cooperation';
    nextStatus = 'restricted';
    returnHeldAsCash = true;
    terminateCoop = true;
    notifyGiif = true;
    decisionNote = `Wobec powtarzających się, niepotwierdzonych wpłat gotówkowych oraz sprzecznych oświadczeń w sprawie ${active.caseNumber}, bank podjął ustawową decyzję o wypowiedzeniu umowy rachunku oraz przekazaniu zawiadomienia do GIIF. Wstrzymane środki (${formatPLN(
      active.heldAmountPln
    )}) pozostają do zwrotu w gotówce.`;
  } else if (strongIllegalEvidence) {
    decision = 'notify_authorities';
    nextStatus = 'restricted';
    returnHeldAsCash = true;
    notifyGiif = true;
    setRestrictionDays = 4;
    decisionNote = `Wykryto istotne sprzeczności między zadeklarowanym źródłem a historią finansową przy znacznej kwocie bez pokrycia w dokumentach (${formatPLN(
      active.amountPln
    )}). Zgodnie z ustawą AML bank przekazał informację do GIIF oraz nałożył czasowe ograniczenie operacji do 4 dni (bez przepadku gotówki).`;
  } else if (active.heldAmountPln > 0) {
    // No crime proof, just couldn't document the held transaction -> refuse transaction & return cash cleanly!
    decision = 'refuse_transaction';
    nextStatus = 'restricted';
    returnHeldAsCash = true;
    decisionNote = `Nie udało się jednoznacznie potwierdzić pochodzenia wpłaty ${formatPLN(
      active.amountPln
    )}. Bank skorzystał z prawa odmowy wykonania transakcji — Twoje pieniądze (${formatPLN(
      active.heldAmountPln
    )}) nie przepadają i czekają na natychmiastowy odbiór w gotówce w zakładce „Weryfikacja finansowa”.`;
  } else {
    decision = 'temporary_restriction';
    nextStatus = 'restricted';
    setRestrictionDays = 2;
    decisionNote = `Z uwagi na brak pełnej dokumentacji do wpłaty ${formatPLN(
      active.amountPln
    )} nałożono 2-dniowe czasowe ograniczenie dużych operacji gotówkowych. Środki na rachunku pozostają Twoją własnością.`;
  }

  // Mark consumed document coverage on positive verification so the same 50 000 zł receipt can't infinitely cover 10 million zł
  let updatedDocs = syncedDocs;
  if (nextStatus === 'approved' && attachedDocs.length > 0) {
    let remainingToConsume = active.amountPln;
    const consumeMap = new Map<string, number>();
    for (const doc of attachedDocs) {
      if (remainingToConsume <= 0) break;
      const avail = Math.max(0, round2(doc.amountPln - doc.usedAmountPln));
      const take = Math.min(avail, remainingToConsume);
      if (take > 0) {
        consumeMap.set(doc.id, round2(doc.usedAmountPln + take));
        remainingToConsume = round2(remainingToConsume - take);
      }
    }
    updatedDocs = syncedDocs.map((d) =>
      consumeMap.has(d.id) ? { ...d, usedAmountPln: consumeMap.get(d.id)! } : d
    );
  }

  const currentBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  let nextBank = currentBank;
  let nextHeldTotal = aml.heldFundsPln;
  let nextRefusedRefund = aml.refusedCashToClaimPln;
  const nextTransactions = [...(save.transactions || [])];

  if (releaseHeldToBank && active.heldAmountPln > 0) {
    nextBank = round2(nextBank + active.heldAmountPln);
    nextHeldTotal = Math.max(0, round2(nextHeldTotal - active.heldAmountPln));
    nextTransactions.unshift({
      id: uid('tx_rel'),
      date: save.currentDate,
      title: `Zwolnienie środków po pozytywnej weryfikacji AML (${active.caseNumber})`,
      counterparty: 'mBank S.A. · Dział AML',
      category: 'atm',
      amount: active.heldAmountPln,
      balanceAfter: nextBank,
    });
  } else if (returnHeldAsCash && active.heldAmountPln > 0) {
    nextHeldTotal = Math.max(0, round2(nextHeldTotal - active.heldAmountPln));
    nextRefusedRefund = round2(nextRefusedRefund + active.heldAmountPln);
  }

  const msg: BankCorrespondenceMessage = {
    id: uid('msg_dec'),
    caseId: active.id,
    sender: 'bank',
    senderLabel: 'Dział Bezpieczeństwa Finansowego i AML · mBank',
    date: save.currentDate,
    timeMinutes: save.currentTimeMinutes,
    subject: `Decyzja banku: ${BANK_AML_DECISION_LABELS[decision]} (${active.caseNumber})`,
    body: decisionNote,
    read: false,
  };

  const push: BankPushNotification = {
    id: uid('push_dec'),
    date: save.currentDate,
    timeMinutes: save.currentTimeMinutes,
    title: `mBank: ${BANK_AML_DECISION_LABELS[decision]}`,
    body: decisionNote,
    tone:
      nextStatus === 'approved'
        ? 'success'
        : notifyGiif || terminateCoop
        ? 'danger'
        : 'warning',
    caseId: active.id,
    read: false,
  };

  const nextActiveCase: BankAmlVerificationCase | null = closeCase
    ? null
    : {
        ...active,
        status: nextStatus,
        deadlineDate: addDaysISO(save.currentDate, 7),
        analysisReadyAtTotalMinutes: null,
        decision,
        decisionNote,
      };

  const nextPastCases = closeCase
    ? [
        {
          ...active,
          status: nextStatus,
          heldAmountPln: 0,
          analysisReadyAtTotalMinutes: null,
          decision,
          decisionNote,
          closedDate: save.currentDate,
          refusedCashReturnedPln: returnHeldAsCash ? active.heldAmountPln : 0,
        },
        ...aml.pastCases,
      ].slice(0, 40)
    : aml.pastCases;

  const nextTrust =
    nextStatus === 'approved'
      ? Math.min(100, aml.complianceTrustScore + 12)
      : notifyGiif || terminateCoop
      ? Math.max(5, aml.complianceTrustScore - 22)
      : Math.max(20, aml.complianceTrustScore - 6);

  const restrictUntil =
    setRestrictionDays > 0
      ? addDaysISO(save.currentDate, setRestrictionDays)
      : aml.restrictionUntilDate;

  // Optionally register a legal notice when GIIF is formally notified under statutory grounds
  let nextLegal = save.legal;
  if (notifyGiif && nextLegal) {
    nextLegal = {
      ...nextLegal,
      lastLegalNotice: {
        id: uid('ln_giif'),
        text: `🏛️ GIIF / mBank: Przekazano zawiadomienie analityczne ws. nieudokumentowanej wpłaty ${formatPLN(
          active.amountPln
        )} (${active.caseNumber}).`,
        tone: 'warning',
        date: save.currentDate,
      },
    };
  }

  return {
    changed: true,
    pushHeadline: push.title,
    nextState: {
      ...save,
      bankBalance: nextBank,
      balance: nextBank,
      transactions: nextTransactions.slice(0, 220),
      legal: nextLegal,
      bankAml: {
        ...aml,
        activeCase: nextActiveCase,
        pastCases: nextPastCases,
        documents: updatedDocs,
        correspondence: [msg, ...aml.correspondence].slice(0, 80),
        pushNotifications: [push, ...aml.pushNotifications].slice(0, 40),
        heldFundsPln: nextHeldTotal,
        refusedCashToClaimPln: nextRefusedRefund,
        complianceTrustScore: nextTrust,
        restrictionUntilDate: restrictUntil,
        restrictionReason:
          setRestrictionDays > 0
            ? `Czasowe ograniczenie AML (${active.caseNumber})`
            : aml.restrictionReason,
        cooperationTerminated: terminateCoop ? true : aml.cooperationTerminated,
        cooperationTerminatedDate: terminateCoop
          ? save.currentDate
          : aml.cooperationTerminatedDate,
      },
    },
  };
}

export function advanceBankAmlCasesOnClock(save: SaveGame): {
  changed: boolean;
  nextState: SaveGame;
  pushHeadline?: string;
} {
  return evaluateAndResolveAmlCase(save, false);
}

export function claimRefusedDepositCash(save: SaveGame): {
  ok: boolean;
  nextState: SaveGame;
  message: string;
} {
  const aml = getBankAmlState(save);
  const amount = round2(aml.refusedCashToClaimPln);
  if (amount <= 0) {
    return { ok: false, nextState: save, message: 'Brak środków do odbioru w gotówce.' };
  }
  const nextCash = round2((save.cashBalance || 0) + amount);
  return {
    ok: true,
    nextState: {
      ...save,
      cashBalance: nextCash,
      bankAml: {
        ...aml,
        refusedCashToClaimPln: 0,
      },
    },
    message: `Odebrano ${formatPLN(amount)} w gotówce do portfela (zwrot z nieprzyjętej wpłaty).`,
  };
}

export function reopenTerminatedBankAccountInBranch(save: SaveGame): {
  ok: boolean;
  nextState: SaveGame;
  message: string;
} {
  const aml = getBankAmlState(save);
  if (!aml.cooperationTerminated) {
    return { ok: false, nextState: save, message: 'Twój rachunek mBank jest już aktywny.' };
  }
  return {
    ok: true,
    nextState: {
      ...save,
      bankAml: {
        ...aml,
        cooperationTerminated: false,
        cooperationTerminatedDate: null,
        restrictionUntilDate: null,
        restrictionReason: null,
        complianceTrustScore: 40,
      },
    },
    message: 'W Oddziale mBank zawarto nową umowę rachunku po weryfikacji tożsamości. Konto jest ponownie aktywne.',
  };
}

export function markAllBankAmlNotificationsRead(save: SaveGame): SaveGame {
  const aml = getBankAmlState(save);
  const hasUnreadPush = aml.pushNotifications.some((n) => !n.read);
  const hasUnreadMsg = aml.correspondence.some((m) => m.sender === 'bank' && !m.read);
  if (!hasUnreadPush && !hasUnreadMsg) return save;
  return {
    ...save,
    bankAml: {
      ...aml,
      pushNotifications: aml.pushNotifications.map((n) => ({ ...n, read: true })),
      correspondence: aml.correspondence.map((m) => ({ ...m, read: true })),
    },
  };
}

export function getBankAmlTimeFormatting(date: string, timeMinutes: number): string {
  return `${formatDatePL(date)} · ${formatGameTime(timeMinutes)}`;
}
