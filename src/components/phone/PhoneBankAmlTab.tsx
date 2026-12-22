import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  History,
  Mail,
  Send,
  ShieldAlert,
  ShieldCheck,
  Stamp,
  Wallet,
} from 'lucide-react';
import { AnimatedNoticeBanner, AnimatedViewTransition } from '../ui/AnimatedFinancialModal';
import {
  BANK_AML_DECISION_LABELS,
  BANK_AML_STATUS_LABELS,
  BANK_DOCUMENT_TYPE_LABELS,
  BANK_FUNDS_SOURCES,
  BankAmlStatus,
  BankFundsSourceId,
  CASH_DEPOSIT_PRESETS,
  claimRefusedDepositCash,
  evaluateAndResolveAmlCase,
  executeRealisticCashDeposit,
  getBankAmlState,
  getBankAmlTimeFormatting,
  getChannelLabel,
  getCurrentBankAmlDisplayStatus,
  issueOfficialArchiveDocument,
  markAllBankAmlNotificationsRead,
  OfficialCertificateRequestId,
  submitAmlVerificationResponse,
  syncElectronicDocumentArchive,
} from '../../game/bankAmlSystem';
import { formatDatePL, formatPLN } from '../../game/catalog';
import { SaveGame } from '../../game/types';

interface PhoneBankAmlTabProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  initialSection?: 'kontrola' | 'wplata' | 'dokumenty' | 'korespondencja';
}

type AmlSubTab = 'kontrola' | 'wplata' | 'dokumenty' | 'korespondencja';

function getStatusAccent(status: BankAmlStatus): {
  bar: string;
  text: string;
  bg: string;
  border: string;
} {
  switch (status) {
    case 'none':
      return {
        bar: 'bg-slate-400',
        text: 'text-slate-700 dark:text-slate-300',
        bg: 'bg-slate-50 dark:bg-slate-800/70',
        border: 'border-slate-200 dark:border-slate-700',
      };
    case 'awaiting_documents':
      return {
        bar: 'bg-amber-500',
        text: 'text-amber-800 dark:text-amber-300',
        bg: 'bg-amber-50/90 dark:bg-amber-950/35',
        border: 'border-amber-200 dark:border-amber-800/70',
      };
    case 'analyzing':
      return {
        bar: 'bg-[#0066b3]',
        text: 'text-[#0066b3] dark:text-sky-300',
        bg: 'bg-sky-50/90 dark:bg-sky-950/35',
        border: 'border-sky-200 dark:border-sky-800/70',
      };
    case 'additional_verification':
      return {
        bar: 'bg-orange-500',
        text: 'text-orange-800 dark:text-orange-300',
        bg: 'bg-orange-50/90 dark:bg-orange-950/35',
        border: 'border-orange-200 dark:border-orange-800/70',
      };
    case 'approved':
      return {
        bar: 'bg-[#008520]',
        text: 'text-[#008520] dark:text-emerald-300',
        bg: 'bg-emerald-50/90 dark:bg-emerald-950/35',
        border: 'border-emerald-200 dark:border-emerald-800/70',
      };
    case 'restricted':
      return {
        bar: 'bg-[#ae0018]',
        text: 'text-[#ae0018] dark:text-rose-300',
        bg: 'bg-rose-50/90 dark:bg-rose-950/35',
        border: 'border-rose-200 dark:border-rose-800/70',
      };
  }
}

const OFFICIAL_CERTIFICATE_CATALOG: Array<{
  id: OfficialCertificateRequestId;
  title: string;
  issuer: string;
  feePln: number;
  needsAmount?: boolean;
  description: string;
}> = [
  {
    id: 'income_certificate',
    title: 'Zaświadczenie o dochodach (US)',
    issuer: 'Urząd Skarbowy',
    feePln: 17,
    description: 'Potwierdza zarejestrowane dochody z umowy o pracę, zleceń i działalności.',
  },
  {
    id: 'transfer_statement',
    title: 'Potwierdzenie historii przelewów',
    issuer: 'mBank S.A.',
    feePln: 0,
    description: 'Zestawienie legalnych wpływów na rachunek bankowy (bezpłatne).',
  },
  {
    id: 'inheritance_deed',
    title: 'Akt poświadczenia dziedziczenia (Spadek)',
    issuer: 'Kancelaria Notarialna',
    feePln: 150,
    needsAmount: true,
    description: 'Oficjalny dokument spadkowy potwierdzający nabycie majątku po rodzinie.',
  },
  {
    id: 'family_gift_sdz2',
    title: 'Umowa darowizny rodzinnej (SD-Z2)',
    issuer: 'Notariusz / Urząd Skarbowy',
    feePln: 50,
    needsAmount: true,
    description: 'Zgłoszenie darowizny od najbliższej rodziny (zwolnionej z podatku po zgłoszeniu).',
  },
  {
    id: 'private_sale_contract',
    title: 'Umowa sprzedaży mienia (PCC-3)',
    issuer: 'Kancelaria / US',
    feePln: 30,
    needsAmount: true,
    description: 'Potwierdzenie sprzedaży samochodu, sprzętu, zegarków lub innych przedmiotów.',
  },
];

export const PhoneBankAmlTab: React.FC<PhoneBankAmlTabProps> = ({
  save,
  onUpdateSave,
  initialSection = 'kontrola',
}) => {
  const [subTab, setSubTab] = useState<AmlSubTab>(initialSection);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err' | 'info'; text: string } | null>(
    null
  );

  // Deposit form state
  const [depositInput, setDepositInput] = useState<string>('1000');
  const [depositSource, setDepositSource] = useState<BankFundsSourceId | ''>('');

  // Active case response state
  const aml = useMemo(() => getBankAmlState(save), [save]);
  const activeCase = aml.activeCase;
  const displayStatus = useMemo(() => getCurrentBankAmlDisplayStatus(save), [save]);
  const archiveDocs = useMemo(() => syncElectronicDocumentArchive(save), [save]);

  const [selectedSourceId, setSelectedSourceId] = useState<BankFundsSourceId>(
    activeCase?.declaredSourceId ?? 'umowa_o_prace'
  );
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>(
    activeCase?.submittedDocIds ?? []
  );
  const [explanationText, setExplanationText] = useState<string>(
    activeCase?.clientExplanation ?? ''
  );

  // Official certificate amount input
  const [certAmountInput, setCertAmountInput] = useState<string>('50000');

  // Sync subTab when parent changes initialSection
  useEffect(() => {
    setSubTab(initialSection);
  }, [initialSection]);

  // Mark AML notifications read when opening Weryfikacja finansowa
  useEffect(() => {
    const hasUnread =
      aml.pushNotifications.some((n) => !n.read) ||
      aml.correspondence.some((m) => m.sender === 'bank' && !m.read);
    if (hasUnread) {
      onUpdateSave(markAllBankAmlNotificationsRead(save));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep selected source synced when a new case appears
  useEffect(() => {
    if (activeCase?.declaredSourceId) {
      setSelectedSourceId(activeCase.declaredSourceId);
    }
    if (activeCase?.submittedDocIds?.length) {
      setSelectedDocIds(activeCase.submittedDocIds);
    }
  }, [activeCase?.id, activeCase?.declaredSourceId]);

  const cashAvailable = Math.max(0, save.cashBalance || 0);
  const bankAvailable = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const statusAccent = getStatusAccent(displayStatus);

  const selectedSourceSpec = useMemo(
    () => BANK_FUNDS_SOURCES.find((s) => s.id === selectedSourceId) ?? BANK_FUNDS_SOURCES[0],
    [selectedSourceId]
  );

  const toggleDocSelection = (docId: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const handleQuickDeposit = () => {
    const parsed = Number(depositInput.replace(/\s+/g, '').replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setFeedback({ type: 'err', text: 'Wpisz poprawną kwotę gotówki większą niż 0 zł.' });
      return;
    }
    const res = executeRealisticCashDeposit(save, {
      amount: parsed,
      channel: 'mbank_app',
      declaredSourceId: depositSource || null,
    });
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || res.message });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({
      type: res.verificationTriggered ? 'info' : 'ok',
      text: res.message,
    });
    if (res.verificationTriggered) {
      setSubTab('kontrola');
    }
  };

  const handleSubmitVerification = () => {
    const res = submitAmlVerificationResponse(save, {
      sourceId: selectedSourceId,
      explanation: explanationText,
      selectedDocIds,
    });
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.message });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ type: 'ok', text: res.message });
  };

  const handleCheckAnalysisNow = () => {
    const res = evaluateAndResolveAmlCase(save, false);
    if (res.changed) {
      onUpdateSave(res.nextState);
      setFeedback({
        type: 'info',
        text: res.pushHeadline || 'Zaktualizowano status kontroli finansowej.',
      });
    } else {
      setFeedback({
        type: 'info',
        text: 'Analityk AML nadal sprawdza przesłane dokumenty. Poczekaj kilkadziesiąt minut w grze lub odwiedź Oddział mBank, aby przyspieszyć decyzję.',
      });
    }
  };

  const handleIssueCertificate = (certId: OfficialCertificateRequestId, needsAmount?: boolean) => {
    const amt = needsAmount
      ? Number(certAmountInput.replace(/\s+/g, '').replace(',', '.')) || undefined
      : undefined;
    const res = issueOfficialArchiveDocument(save, certId, amt);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.message });
      return;
    }
    onUpdateSave(res.nextState);
    if (res.document) {
      setSelectedDocIds((prev) =>
        prev.includes(res.document!.id) ? prev : [...prev, res.document!.id]
      );
    }
    setFeedback({ type: 'ok', text: res.message });
  };

  const handleClaimRefusedCash = () => {
    const res = claimRefusedDepositCash(save);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.message });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ type: 'ok', text: res.message });
  };

  return (
    <div className="space-y-3 pb-4">
      {/* Header Title & Live Status Strip */}
      <div className={`rounded-xl border ${statusAccent.border} ${statusAccent.bg} overflow-hidden`}>
        <div className={`h-1 w-full ${statusAccent.bar}`} />
        <div className="p-3 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Weryfikacja finansowa · AML
              </p>
              <h2 className={`text-sm font-bold leading-snug ${statusAccent.text}`}>
                {BANK_AML_STATUS_LABELS[displayStatus]}
              </h2>
            </div>
            {displayStatus === 'approved' || displayStatus === 'none' ? (
              <ShieldCheck className="w-5 h-5 text-[#008520] dark:text-emerald-400 shrink-0" />
            ) : displayStatus === 'restricted' ? (
              <ShieldAlert className="w-5 h-5 text-[#ae0018] dark:text-rose-400 shrink-0" />
            ) : (
              <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            )}
          </div>

          {/* Unboxed financial telemetry strip */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-600 dark:text-slate-300 font-mono tabular-nums">
            <span>Konto: {formatPLN(bankAvailable)}</span>
            <span className="opacity-40">·</span>
            <span>Gotówka: {formatPLN(cashAvailable)}</span>
            {aml.heldFundsPln > 0 && (
              <>
                <span className="opacity-40">·</span>
                <span className="font-semibold text-amber-700 dark:text-amber-300">
                  Wstrzymane: {formatPLN(aml.heldFundsPln)}
                </span>
              </>
            )}
          </div>

          {aml.cooperationTerminated && (
            <div className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-100/80 dark:bg-rose-950/60 p-2 text-[11px] text-rose-900 dark:text-rose-200 leading-snug">
              Umowa rachunku została wypowiedziana ({aml.cooperationTerminatedDate || save.currentDate}). Odwiedź fizyczny <strong>Oddział mBank</strong> na mapie, aby wypłacić środki lub zawrzeć nową umowę rachunku.
            </div>
          )}

          {aml.refusedCashToClaimPln > 0 && (
            <div className="rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 p-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-slate-900 dark:text-white">
                  Zwrot gotówki z odrzuconej wpłaty
                </p>
                <p className="text-[11px] font-mono tabular-nums text-amber-700 dark:text-amber-300">
                  Do odbioru: {formatPLN(aml.refusedCashToClaimPln)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClaimRefusedCash}
                className="min-h-[38px] px-3 rounded-lg bg-[#008520] hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer shrink-0"
              >
                Odbierz gotówkę
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      <AnimatedNoticeBanner
        show={Boolean(feedback)}
        bannerKey={feedback ? `${feedback.type}-${feedback.text}` : 'none'}
      >
        {feedback && (
          <div
            className={`rounded-xl px-3 py-2.5 text-[11px] border flex items-start justify-between gap-2 leading-snug ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                : feedback.type === 'err'
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                : 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-200'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-[10px] font-bold opacity-70 hover:opacity-100 cursor-pointer shrink-0"
            >
              OK
            </button>
          </div>
        )}
      </AnimatedNoticeBanner>

      {/* 4-Section Switcher */}
      <div className="grid grid-cols-4 gap-1 bg-slate-200/70 dark:bg-slate-800/80 p-1 rounded-xl">
        {[
          { id: 'kontrola' as const, label: 'Kontrola', count: activeCase ? 1 : 0 },
          { id: 'wplata' as const, label: 'Wpłać', count: 0 },
          { id: 'dokumenty' as const, label: 'Dokumenty', count: archiveDocs.length },
          { id: 'korespondencja' as const, label: 'Poczta', count: aml.correspondence.length },
        ].map((item) => {
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`min-h-[36px] rounded-lg px-1.5 text-[10px] font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                active
                  ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <span className="truncate">{item.label}</span>
              {item.count > 0 && (
                <span className="font-mono text-[9px] opacity-70">({item.count})</span>
              )}
            </button>
          );
        })}
      </div>

      <AnimatedViewTransition viewKey={subTab}>
      {/* ==================== SUB-TAB 1: KONTROLA / ACTIVE CASE ==================== */}
      {subTab === 'kontrola' && (
        <div className="space-y-3">
          {activeCase ? (
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-3 shadow-xs">
              {/* Case Header */}
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <div className="space-y-0.5">
                  <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    Sprawa {activeCase.caseNumber} · {getChannelLabel(activeCase.channel)}
                  </p>
                  <p className="text-base font-bold font-mono tabular-nums text-slate-950 dark:text-white">
                    {formatPLN(activeCase.amountPln)}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    {activeCase.heldAmountPln > 0
                      ? `Czasowo wstrzymano: ${formatPLN(activeCase.heldAmountPln)} (reszta dostępna)`
                      : 'Środki są dostępne na koncie podczas trwania weryfikacji'}
                  </p>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wide text-[#ae0018] dark:text-rose-400 shrink-0">
                  {BANK_AML_STATUS_LABELS[activeCase.status]}
                </span>
              </div>

              {/* Dates & Reason */}
              <div className="space-y-1.5 text-[11px] text-slate-700 dark:text-slate-300">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Data rozpoczęcia:</span>
                  <span className="font-mono tabular-nums font-medium">
                    {formatDatePL(activeCase.startedDate)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Termin odpowiedzi:</span>
                  <span className="font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-300">
                    {formatDatePL(activeCase.deadlineDate)}
                  </span>
                </div>
                <div className="pt-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Powód kontaktu banku
                  </p>
                  <p className="text-[11px] text-slate-800 dark:text-slate-200 leading-snug mt-0.5">
                    {activeCase.reasonForContact}
                  </p>
                </div>
                <div className="pt-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Wymagane / pomocne dokumenty
                  </p>
                  <ul className="mt-1 space-y-0.5 text-[11px] text-slate-700 dark:text-slate-300 list-disc list-inside">
                    {activeCase.requiredDocTypes.map((docType) => (
                      <li key={docType}>{BANK_DOCUMENT_TYPE_LABELS[docType]}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Analyzing state OR Document submission form */}
              {activeCase.status === 'analyzing' ? (
                <div className="rounded-xl bg-sky-50 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800 p-3 space-y-2">
                  <div className="flex items-center gap-2 text-sky-900 dark:text-sky-200">
                    <Clock className="w-4 h-4 shrink-0" />
                    <p className="text-xs font-bold">Analiza dokumentów w toku</p>
                  </div>
                  <p className="text-[11px] text-sky-800 dark:text-sky-300 leading-snug">
                    Dział AML weryfikuje Twoje wyjaśnienia z historią rachunku. Decyzja pojawi się automatycznie wraz z upływem czasu gry lub natychmiast w fizycznym <strong>Oddziale mBank</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={handleCheckAnalysisNow}
                    className="w-full min-h-[40px] rounded-lg bg-[#0066b3] hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Sprawdź wynik analizy
                  </button>
                </div>
              ) : (
                <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-3">
                  {/* Source of Funds Dropdown (10 Exact Sources) */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                      1. Wskaż źródło pochodzenia pieniędzy
                    </label>
                    <select
                      value={selectedSourceId}
                      onChange={(e) => setSelectedSourceId(e.target.value as BankFundsSourceId)}
                      className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-900 dark:text-slate-100"
                    >
                      {BANK_FUNDS_SOURCES.map((src) => (
                        <option key={src.id} value={src.id}>
                          {src.label}
                        </option>
                      ))}
                    </select>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                      {selectedSourceSpec.description}
                    </p>
                  </div>

                  {/* Attach Electronic Documents from Archive */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        2. Załącz dokumenty z archiwum ({selectedDocIds.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setSubTab('dokumenty')}
                        className="text-[10px] font-semibold text-[#ae0018] dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        + Zdobądź zaświadczenie
                      </button>
                    </div>

                    {archiveDocs.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                        Brak dokumentów w archiwum. Możesz złożyć samo wyjaśnienie lub pobrać oficjalne zaświadczenie w zakładce „Dokumenty”.
                      </div>
                    ) : (
                      <div className="max-h-44 overflow-y-auto space-y-1.5 pr-0.5">
                        {archiveDocs.map((doc) => {
                          const checked = selectedDocIds.includes(doc.id);
                          const recommended = selectedSourceSpec.matchingDocTypes.includes(
                            doc.docType
                          );
                          return (
                            <button
                              key={doc.id}
                              type="button"
                              onClick={() => toggleDocSelection(doc.id)}
                              className={`w-full text-left rounded-lg border p-2 transition-colors cursor-pointer ${
                                checked
                                  ? 'border-[#008520] bg-emerald-50/70 dark:bg-emerald-950/35'
                                  : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/50 hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-[11px] font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                                    {doc.title}
                                  </p>
                                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                    {BANK_DOCUMENT_TYPE_LABELS[doc.docType]} · {doc.referenceNumber}
                                    {recommended ? ' · pasuje do źródła' : ''}
                                  </p>
                                </div>
                                <div className="text-right shrink-0">
                                  {typeof doc.amountPln === 'number' && doc.amountPln > 0 && (
                                    <p className="text-[10px] font-mono font-bold tabular-nums text-slate-800 dark:text-slate-200">
                                      {formatPLN(doc.amountPln)}
                                    </p>
                                  )}
                                  <span
                                    className={`text-[10px] font-bold ${
                                      checked
                                        ? 'text-[#008520] dark:text-emerald-400'
                                        : 'text-slate-400'
                                    }`}
                                  >
                                    {checked ? 'Załączono' : 'Wybierz'}
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Written Explanation */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                      3. Wyjaśnienie dla analityka (opcjonalnie)
                    </label>
                    <textarea
                      rows={2}
                      value={explanationText}
                      onChange={(e) => setExplanationText(e.target.value)}
                      placeholder="Np. Oszczędności z wypłat oraz sprzedaż auta, potwierdzenie w załączniku..."
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 resize-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleSubmitVerification}
                    className="w-full min-h-[44px] rounded-xl bg-[#ae0018] hover:bg-[#910014] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    Wyślij wyjaśnienie i dokumenty do banku
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 text-center">
              <CheckCircle2 className="w-8 h-8 text-[#008520] dark:text-emerald-400 mx-auto" />
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {displayStatus === 'approved'
                    ? 'Ostatnia weryfikacja zakończona pozytywnie'
                    : 'Brak aktywnej kontroli finansowej'}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                  Możesz swobodnie wpłacać gotówkę na konto bez sztywnego limitu majątku. Bank ocenia wyłącznie zgodność transakcji z historią finansową i nie dyskryminuje ze względu na wiek.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubTab('wplata')}
                className="w-full min-h-[42px] rounded-xl bg-[#ae0018] hover:bg-[#910014] text-white text-xs font-semibold cursor-pointer"
              >
                Przejdź do wpłaty gotówki
              </button>
            </div>
          )}

          {/* History of Past Verifications */}
          {aml.pastCases.length > 0 && (
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                <History className="w-3.5 h-3.5 text-slate-500" />
                Historia poprzednich kontroli ({aml.pastCases.length})
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {aml.pastCases.slice(0, 8).map((past) => (
                  <div key={past.id} className="py-2 space-y-0.5 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                        {past.caseNumber}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                        {formatPLN(past.amountPln)}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-600 dark:text-slate-400">
                      {past.decision
                        ? BANK_AML_DECISION_LABELS[past.decision]
                        : BANK_AML_STATUS_LABELS[past.status]}{' '}
                      · {formatDatePL(past.closedDate || past.startedDate)}
                    </p>
                    {past.decisionNote && (
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                        {past.decisionNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== SUB-TAB 2: WPŁATA GOTÓWKI (8 PRESETÓW + WŁASNA KWOTA) ==================== */}
      {subTab === 'wplata' && (
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Banknote className="w-4 h-4 text-[#008520]" />
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                Wpłata gotówki na rachunek mBank
              </h3>
            </div>
            <span className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
              0% prowizji · brak limitu
            </span>
          </div>

          <div className="rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 px-3 py-2 flex items-center justify-between text-[11px]">
            <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5" /> Gotówka w portfelu:
            </span>
            <span className="font-mono font-bold tabular-nums text-slate-950 dark:text-white">
              {formatPLN(cashAvailable)}
            </span>
          </div>

          {/* 8 Exact Quick Deposit Presets */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Szybki wybór kwoty
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {CASH_DEPOSIT_PRESETS.map((preset) => {
                const canAfford = cashAvailable >= preset;
                const selected = Number(depositInput.replace(/\s+/g, '')) === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDepositInput(String(preset))}
                    className={`min-h-[40px] rounded-lg border px-2 text-xs font-mono font-semibold tabular-nums transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#ae0018] bg-[#ae0018]/10 text-[#ae0018] dark:text-rose-300'
                        : canAfford
                        ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-slate-400'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {preset.toLocaleString('pl-PL')} zł
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Unlimited Amount */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Dowolna własna kwota (PLN)
              </label>
              {cashAvailable > 0 && (
                <button
                  type="button"
                  onClick={() => setDepositInput(String(Math.floor(cashAvailable)))}
                  className="text-[10px] font-semibold text-[#0066b3] dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Wpłać całość
                </button>
              )}
            </div>
            <input
              type="text"
              inputMode="decimal"
              value={depositInput}
              onChange={(e) => setDepositInput(e.target.value.replace(/[^0-9.,\s]/g, ''))}
              placeholder="Wpisz dowolną kwotę, np. 250000"
              className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono font-bold tabular-nums text-slate-950 dark:text-white"
            />
          </div>

          {/* Optional Source Declaration */}
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Deklarowane źródło środków (opcjonalnie)
            </label>
            <select
              value={depositSource}
              onChange={(e) => setDepositSource(e.target.value as BankFundsSourceId | '')}
              className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="">Bez deklaracji przy wpłacie</option>
              {BANK_FUNDS_SOURCES.map((src) => (
                <option key={src.id} value={src.id}>
                  {src.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleQuickDeposit}
            disabled={aml.cooperationTerminated}
            className="w-full min-h-[44px] rounded-xl bg-[#008520] hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Wpłać gotówkę na konto
          </button>

          {/* Recent Cash Deposits Log */}
          {aml.depositHistory.length > 0 && (
            <div className="border-t border-slate-100 dark:border-slate-800 pt-2.5 space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Ostatnie wpłaty gotówkowe
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {aml.depositHistory.slice(0, 6).map((dep) => (
                  <div
                    key={dep.id}
                    className="py-1.5 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <p className="text-slate-800 dark:text-slate-200 truncate font-medium">
                        {getChannelLabel(dep.channel)}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        {getBankAmlTimeFormatting(dep.date, dep.timeMinutes)}
                        {dep.heldTemporarily ? ' · czasowo wstrzymane' : ''}
                      </p>
                    </div>
                    <span className="font-mono font-bold tabular-nums text-[#008520] dark:text-emerald-400 shrink-0">
                      +{formatPLN(dep.amountPln)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== SUB-TAB 3: ELEKTRONICZNE ARCHIWUM DOKUMENTÓW ==================== */}
      {subTab === 'dokumenty' && (
        <div className="space-y-3">
          {/* Official Office / Notary Desk */}
          <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
            <div className="flex items-center gap-2">
              <Stamp className="w-4 h-4 text-[#0066b3]" />
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  Zaświadczenia z urzędu i kancelarii notarialnej
                </h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Dokumenty z gry generują się automatycznie, a oficjalne akty możesz pobrać tutaj.
                </p>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Kwota dla aktu spadkowego / darowizny / umowy sprzedaży (PLN)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={certAmountInput}
                onChange={(e) => setCertAmountInput(e.target.value.replace(/[^0-9.,\s]/g, ''))}
                className="w-full min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="space-y-1.5">
              {OFFICIAL_CERTIFICATE_CATALOG.map((cert) => (
                <div
                  key={cert.id}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-900 dark:text-slate-100 leading-snug">
                      {cert.title}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                      {cert.issuer} · {cert.feePln > 0 ? `Opłata ${formatPLN(cert.feePln)}` : 'Bezpłatne'}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                      {cert.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleIssueCertificate(cert.id, cert.needsAmount)}
                    className="min-h-[38px] px-2.5 rounded-lg bg-[#0066b3] hover:bg-sky-700 text-white text-[10px] font-semibold cursor-pointer shrink-0"
                  >
                    Pobierz
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Electronic Archive List */}
          <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                <FileCheck2 className="w-4 h-4 text-[#008520]" />
                Archiwum dokumentów ({archiveDocs.length})
              </div>
            </div>

            {archiveDocs.length === 0 ? (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 py-3 text-center">
                Brak zapisanych dokumentów. Podejmij pracę, sprzedaj pojazd lub pobierz zaświadczenie z urzędu powyżej.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {archiveDocs.map((doc) => (
                  <div key={doc.id} className="py-2 space-y-0.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-slate-900 dark:text-slate-100 leading-snug">
                          {doc.title}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {BANK_DOCUMENT_TYPE_LABELS[doc.docType]} · {doc.referenceNumber}
                        </p>
                      </div>
                      {typeof doc.amountPln === 'number' && doc.amountPln > 0 && (
                        <span className="font-mono text-[11px] font-bold tabular-nums text-slate-900 dark:text-white shrink-0">
                          {formatPLN(doc.amountPln)}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-snug">
                      {doc.issuer} · {formatDatePL(doc.date)} — {doc.details}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== SUB-TAB 4: KORESPONDENCJA Z BANKIEM ==================== */}
      {subTab === 'korespondencja' && (
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#ae0018]" />
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Korespondencja z Działem AML ({aml.correspondence.length})
            </h3>
          </div>

          {aml.correspondence.length === 0 ? (
            <div className="py-6 text-center space-y-1">
              <FileText className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Brak wiadomości z Działu Bezpieczeństwa Finansowego. Gdy bank poprosi o wyjaśnienie źródła środków, pełna korespondencja pojawi się tutaj.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {aml.correspondence.map((msg) => {
                const isBank = msg.sender === 'bank';
                return (
                  <div
                    key={msg.id}
                    className={`rounded-xl border p-3 space-y-1 ${
                      isBank
                        ? 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70'
                        : 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-700 dark:text-slate-300 truncate">
                        {msg.senderLabel}
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        {getBankAmlTimeFormatting(msg.date, msg.timeMinutes)}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-slate-900 dark:text-white leading-snug">
                      {msg.subject}
                    </p>
                    <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                      {msg.body}
                    </p>
                    {isBank && activeCase && msg.caseId === activeCase.id && (
                      <p className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 pt-0.5 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 shrink-0" />
                        Termin odpowiedzi: {formatDatePL(activeCase.deadlineDate)}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-2.5 flex items-start gap-2 text-[10px] text-slate-600 dark:text-slate-400">
            <Building2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-500" />
            <span>
              Wszystkie sprawy weryfikacyjne możesz również omówić osobiście z doradcą w fizycznym <strong>Oddziale mBank</strong> na mapie.
            </span>
          </div>
        </div>
      )}
      </AnimatedViewTransition>
    </div>
  );
};
