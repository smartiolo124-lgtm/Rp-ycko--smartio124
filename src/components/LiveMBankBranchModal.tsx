import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  Check,
  CheckCircle2,
  FileSignature,
  MapPin,
  Navigation,
  Shuffle,
  X,
} from 'lucide-react';
import { AnimatedFinancialModal, AnimatedViewTransition } from './ui/AnimatedFinancialModal';
import {
  BUSINESS_INDUSTRIES,
  BUSINESS_LEGAL_FORMS,
  BUSINESS_PLOTS_CATALOG,
  BUSINESS_TAX_FORMS,
  getBusinessIndustryById,
  getLegalFormSpec,
  getTaxFormSpec,
  MBIZNES_BRANCH_DOCUMENTS,
  RANDOM_COMPANY_NAMES,
} from '../game/business';
import { evaluateBusinessIndustryReadiness } from '../game/skillsExperience';
import { formatPLN } from '../game/catalog';
import {
  finalizeMBiznesInBranch,
  signMBiznesBranchDocument,
  startMBiznesApplication,
  transferMBiznesFunds,
} from '../game/engine';
import {
  BANK_AML_STATUS_LABELS,
  BANK_FUNDS_SOURCES,
  BankFundsSourceId,
  CASH_DEPOSIT_PRESETS,
  claimRefusedDepositCash,
  evaluateAndResolveAmlCase,
  executeRealisticCashDeposit,
  getBankAmlState,
  getCurrentBankAmlDisplayStatus,
  reopenTerminatedBankAccountInBranch,
} from '../game/bankAmlSystem';
import {
  computeBusinessCreditProfile,
  getBankingState,
  getBikScore0to100,
  getBikTierLabel,
} from '../game/bankingSystem';
import {
  BusinessDocumentId,
  BusinessIndustryId,
  BusinessLegalForm,
  BusinessPlotId,
  BusinessTaxForm,
  SaveGame,
} from '../game/types';

interface LiveMBankBranchModalProps {
  isOpen?: boolean;
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onNavigateToPlot?: (plotId: BusinessPlotId) => void;
}

export const LiveMBankBranchModal: React.FC<LiveMBankBranchModalProps> = ({
  isOpen = true,
  save,
  onUpdateSave,
  onClose,
  onToast,
  onNavigateToPlot,
}) => {
  const biz = save.business;
  const personalBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashWallet = Math.max(0, save.cashBalance || 0);
  const amlState = useMemo(() => getBankAmlState(save), [save]);
  const amlDisplayStatus = useMemo(() => getCurrentBankAmlDisplayStatus(save), [save]);
  const bankingState = useMemo(() => getBankingState(save), [save]);
  const bik100 = useMemo(() => getBikScore0to100(save), [save]);
  const bikTier = useMemo(() => getBikTierLabel(bik100), [bik100]);
  const bizCredit = useMemo(() => computeBusinessCreditProfile(save), [save]);

  const [branchDesk, setBranchDesk] = useState<'kasa_aml' | 'mbiznes'>(() =>
    amlState.activeCase || amlState.cooperationTerminated || amlState.refusedCashToClaimPln > 0
      ? 'kasa_aml'
      : 'mbiznes'
  );
  const [branchDepositInput, setBranchDepositInput] = useState<string>('10000');
  const [branchDepositSource, setBranchDepositSource] = useState<BankFundsSourceId | ''>('');

  // Application creation form state (if player walks directly into the mBank branch)
  const [companyName, setCompanyName] = useState<string>(
    biz?.companyName || `${save.playerName.split(' ')[0] || 'Moja'} Agro & Biznes`
  );
  const [legalForm, setLegalForm] = useState<BusinessLegalForm>(biz?.legalForm || 'jdg');
  const [taxForm, setTaxForm] = useState<BusinessTaxForm>(biz?.taxForm || 'skala_12');
  const [industryId, setIndustryId] = useState<BusinessIndustryId>(
    biz?.primaryIndustryId || 'cattle_farm'
  );
  const [activityDesc, setActivityDesc] = useState<string>(biz?.activityDescription || '');
  const [categoryFilter, setCategoryFilter] = useState<string>('Wszystkie');

  // Personal signing desk state (7 official documents)
  const firstUnsignedId = useMemo<BusinessDocumentId>(() => {
    const first = MBIZNES_BRANCH_DOCUMENTS.find((d) => !biz?.signedDocuments?.[d.id]);
    return first ? first.id : MBIZNES_BRANCH_DOCUMENTS[0].id;
  }, [biz?.signedDocuments]);

  const [selectedDocId, setSelectedDocId] = useState<BusinessDocumentId>(firstUnsignedId);
  const [docConfirmed, setDocConfirmed] = useState<boolean>(false);
  const [signatureInput, setSignatureInput] = useState<string>(save.playerName || '');

  // Active firm transfer state
  const [transferAmt, setTransferAmt] = useState<string>('5000');

  const signedCount = useMemo(() => {
    if (!biz) return 0;
    return MBIZNES_BRANCH_DOCUMENTS.filter((d) => Boolean(biz.signedDocuments?.[d.id])).length;
  }, [biz]);

  const activeDoc =
    MBIZNES_BRANCH_DOCUMENTS.find((d) => d.id === selectedDocId) || MBIZNES_BRANCH_DOCUMENTS[0];
  const isCurrentDocSigned = Boolean(biz?.signedDocuments?.[activeDoc.id]);

  const filteredIndustries = useMemo(() => {
    if (categoryFilter === 'Wszystkie') return BUSINESS_INDUSTRIES;
    return BUSINESS_INDUSTRIES.filter((i) => i.category === categoryFilter);
  }, [categoryFilter]);

  const handleRandomName = () => {
    const list = RANDOM_COMPANY_NAMES[industryId] || ['Polska Firma Pro'];
    const picked = list[Math.floor(Math.random() * list.length)];
    setCompanyName(picked);
  };

  const handleStartInBranch = () => {
    const res = startMBiznesApplication(save, {
      companyName,
      legalForm,
      taxForm,
      primaryIndustryId: industryId,
      activityDescription: activityDesc,
    });
    if (!res.ok) {
      onToast('err', res.message);
      return;
    }
    onUpdateSave(res.nextState);
    setSelectedDocId(MBIZNES_BRANCH_DOCUMENTS[0].id);
    setDocConfirmed(false);
    onToast('ok', 'Wniosek mBiznes przygotowany! Teraz podpisz osobiście wszystkie 7 dokumentów.');
  };

  const handleSignDocument = () => {
    if (!docConfirmed) {
      onToast('err', 'Zaznacz wymagane oświadczenie na dokumencie przed złożeniem podpisu.');
      return;
    }
    const res = signMBiznesBranchDocument(save, activeDoc.id, signatureInput);
    if (!res.ok) {
      onToast('err', res.message);
      return;
    }
    onUpdateSave(res.nextState);
    setDocConfirmed(false);
    const nextUnsigned = MBIZNES_BRANCH_DOCUMENTS.find(
      (d) => d.id !== activeDoc.id && !res.nextState.business?.signedDocuments?.[d.id]
    );
    if (nextUnsigned) {
      setSelectedDocId(nextUnsigned.id);
    }
    onToast('ok', res.message);
  };

  const handleFinalizeRegistration = () => {
    const res = finalizeMBiznesInBranch(save);
    if (!res.ok) {
      onToast('err', res.message);
      return;
    }
    onUpdateSave(res.nextState);
    onToast('ok', res.message);
  };

  const handleTransfer = (direction: 'to_personal' | 'to_business') => {
    const amt = Number(transferAmt);
    const res = transferMBiznesFunds(save, direction, amt);
    onToast(res.ok ? 'ok' : 'err', res.message);
    if (res.ok) onUpdateSave(res.nextState);
  };

  const selectedInd = getBusinessIndustryById(biz?.primaryIndustryId || industryId);
  const selectedLegal = getLegalFormSpec(biz?.legalForm || legalForm);
  const selectedTax = getTaxFormSpec(biz?.taxForm || taxForm);

  return (
    <AnimatedFinancialModal
      isOpen={isOpen}
      onClose={onClose}
      zIndexClass="z-50"
      backdropClassName="bg-slate-950/85 backdrop-blur-sm p-2 sm:p-4"
      panelClassName="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl border border-slate-700/80 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden"
      ariaLabel="Placówka mBank S.A."
    >
        {/* mBank signature multi-color top stripe */}
        <div className="h-1 flex w-full shrink-0">
          <div className="w-[34%] bg-[#e30613]" />
          <div className="w-[33%] bg-[#ae0018]" />
          <div className="w-[10%] bg-[#0070ba]" />
          <div className="w-[23%] bg-[#008520]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-800 shrink-0 bg-slate-900/70">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>Placówka mBank S.A.</span>
              <span aria-hidden="true">·</span>
              <span>Stanowisko Doradcy Firmowego mBiznes</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white truncate mt-0.5">
              {!biz || biz.status === 'none'
                ? 'Stwórz mBiznes — Rejestracja własnej firmy'
                : biz.status === 'pending_branch_signing'
                  ? `Osobiste podpisywanie dokumentów (${signedCount}/${MBIZNES_BRANCH_DOCUMENTS.length})`
                  : `Konto Firmowe mBiznes — ${biz.companyName}`}
            </h2>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:block text-right">
              <div className="text-[11px] text-slate-400">Konto osobiste mBank</div>
              <div className="font-mono text-sm font-bold text-white tabular-nums">
                {formatPLN(personalBank)}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-10 h-10 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
              aria-label="Zamknij placówkę mBank"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Branch Desk Switcher */}
        <div className="px-5 py-2.5 border-b border-slate-800 bg-slate-900/40 flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setBranchDesk('kasa_aml')}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              branchDesk === 'kasa_aml'
                ? 'bg-[#ae0018] text-white'
                : 'bg-slate-900 border border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            Kasa Gotówkowa i Weryfikacja AML
            {(amlState.activeCase || amlState.refusedCashToClaimPln > 0 || amlState.cooperationTerminated) && (
              <span className="ml-1.5 text-amber-300">●</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setBranchDesk('mbiznes')}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              branchDesk === 'mbiznes'
                ? 'bg-[#0066b3] text-white'
                : 'bg-slate-900 border border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            Doradca Firmowy mBiznes
          </button>
          <span className="ml-auto text-xs font-mono tabular-nums text-slate-400">
            Gotówka: <strong className="text-emerald-400">{formatPLN(cashWallet)}</strong>
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          <AnimatedViewTransition viewKey={branchDesk} className="space-y-6">
          {/* DESK A: KASA GOTÓWKOWA I WERYFIKACJA AML */}
          {branchDesk === 'kasa_aml' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Cash Deposit at mBank Branch Counter */}
              <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
                <div>
                  <p className="text-xs font-semibold text-emerald-400">
                    Kasa Oddziału mBank · 0% prowizji · Bez limitu kwotowego
                  </p>
                  <h3 className="text-base font-bold text-white mt-0.5">
                    Wpłata gotówki w okienku bankowym
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Wpłać dowolną kwotę z portfela na konto osobiste mBank. Możesz od razu wskazać źródło środków, co przyspiesza ocenę AML.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CASH_DEPOSIT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBranchDepositInput(String(preset))}
                      className={`min-h-[40px] rounded-xl border px-2 text-xs font-mono font-bold tabular-nums transition-colors cursor-pointer ${
                        Number(branchDepositInput.replace(/\s+/g, '')) === preset
                          ? 'border-emerald-400 bg-emerald-950/60 text-emerald-200'
                          : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500'
                      }`}
                    >
                      {preset.toLocaleString('pl-PL')} zł
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-medium text-slate-300">Własna kwota wpłaty (PLN)</label>
                    {cashWallet > 0 && (
                      <button
                        type="button"
                        onClick={() => setBranchDepositInput(String(Math.floor(cashWallet)))}
                        className="text-emerald-400 font-semibold hover:underline cursor-pointer"
                      >
                        Cała gotówka ({formatPLN(cashWallet)})
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={branchDepositInput}
                    onChange={(e) =>
                      setBranchDepositInput(e.target.value.replace(/[^0-9.,\s]/g, ''))
                    }
                    className="w-full min-h-[44px] rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-base font-mono font-bold tabular-nums text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300 block">
                    Deklarowane źródło pochodzenia pieniędzy (opcjonalnie)
                  </label>
                  <select
                    value={branchDepositSource}
                    onChange={(e) =>
                      setBranchDepositSource(e.target.value as BankFundsSourceId | '')
                    }
                    className="w-full min-h-[44px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white"
                  >
                    <option value="">Bez deklaracji przy okienku</option>
                    {BANK_FUNDS_SOURCES.map((src) => (
                      <option key={src.id} value={src.id}>
                        {src.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  disabled={amlState.cooperationTerminated}
                  onClick={() => {
                    const parsed = Number(branchDepositInput.replace(/\s+/g, '').replace(',', '.'));
                    const res = executeRealisticCashDeposit(save, {
                      amount: parsed,
                      channel: 'mbank_branch',
                      declaredSourceId: branchDepositSource || null,
                    });
                    if (!res.ok) {
                      onToast('err', res.error || res.message);
                      return;
                    }
                    onUpdateSave(res.nextState);
                    onToast('ok', res.message);
                  }}
                  className="w-full min-h-[46px] rounded-xl bg-[#008520] hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold cursor-pointer transition-colors"
                >
                  Wpłać gotówkę w kasie mBank
                </button>
              </div>

              {/* Right: AML Desk, Priority Review, Refund Pickup & Reopen */}
              <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-400">
                    Stanowisko Bezpieczeństwa i AML
                  </p>
                  <h3 className="text-base font-bold text-white">
                    Status: {BANK_AML_STATUS_LABELS[amlDisplayStatus]}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono tabular-nums">
                    Konto: {formatPLN(personalBank)} · Wstrzymane: {formatPLN(amlState.heldFundsPln)}
                  </p>
                </div>

                {amlState.cooperationTerminated && (
                  <div className="rounded-xl border border-rose-500/50 bg-rose-950/50 p-3.5 space-y-2.5">
                    <p className="text-xs font-bold text-rose-200">
                      Umowa rachunku została wypowiedziana
                    </p>
                    <p className="text-xs text-rose-200/80 leading-relaxed">
                      Po osobistej weryfikacji tożsamości w oddziale możesz zawrzeć nową umowę rachunku mBank i przywrócić pełny dostęp do operacji.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const res = reopenTerminatedBankAccountInBranch(save);
                        onToast(res.ok ? 'ok' : 'err', res.message);
                        if (res.ok) onUpdateSave(res.nextState);
                      }}
                      className="w-full min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Otwórz ponownie rachunek po weryfikacji
                    </button>
                  </div>
                )}

                {amlState.refusedCashToClaimPln > 0 && (
                  <div className="rounded-xl border border-amber-500/50 bg-amber-950/40 p-3.5 space-y-2">
                    <p className="text-xs font-bold text-amber-200">
                      Gotówka do odbioru w kasie: {formatPLN(amlState.refusedCashToClaimPln)}
                    </p>
                    <p className="text-xs text-amber-200/80">
                      Bank odmówił zaksięgowania transakcji — pieniądze należą do Ciebie i możesz je odebrać w gotówce bez potrąceń.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const res = claimRefusedDepositCash(save);
                        onToast(res.ok ? 'ok' : 'err', res.message);
                        if (res.ok) onUpdateSave(res.nextState);
                      }}
                      className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Odbierz {formatPLN(amlState.refusedCashToClaimPln)} w gotówce
                    </button>
                  </div>
                )}

                {amlState.activeCase ? (
                  <div className="rounded-xl border border-sky-500/40 bg-sky-950/35 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-sky-300">
                        {amlState.activeCase.caseNumber}
                      </span>
                      <span className="font-mono font-bold text-white">
                        {formatPLN(amlState.activeCase.amountPln)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-snug">
                      {amlState.activeCase.reasonForContact}
                    </p>
                    {amlState.activeCase.status === 'analyzing' ? (
                      <button
                        type="button"
                        onClick={() => {
                          const res = evaluateAndResolveAmlCase(save, true);
                          if (res.changed) {
                            onUpdateSave(res.nextState);
                            onToast('ok', res.pushHeadline || 'Doradca wydał decyzję w sprawie AML.');
                          }
                        }}
                        className="w-full min-h-[42px] rounded-xl bg-[#0066b3] hover:bg-sky-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Przyspiesz rozpatrzenie dokumentów u doradcy (natychmiast)
                      </button>
                    ) : (
                      <p className="text-xs text-amber-300 leading-snug">
                        Otwórz aplikację <strong>mBank → Weryfikacja finansowa</strong> w telefonie, aby wybrać źródło środków i załączyć dokumenty z archiwum, a potem wróć tutaj po błyskawiczną decyzję.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs text-slate-400 leading-relaxed">
                    Brak aktywnej kontroli finansowej. Wszystkie dokumenty z pracy, sprzedaży aut i urzędów gromadzą się automatycznie w elektronicznym archiwum mBank.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* DESK B: EXISTING mBIZNES WORKFLOW (100% PRESERVED) */}
          {branchDesk === 'mbiznes' && (
          <>
          {/* STATE 1: NO APPLICATION YET -> CREATE DIRECTLY AT BRANCH */}
          {(!biz || biz.status === 'none') && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-white">01. Podstawowe dane firmy</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Określ nazwę, formę prawną oraz podatek. Następnie przygotujemy komplet 7
                      dokumentów do własnoręcznego podpisania przy okienku Doradcy.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300">Nazwa Twojej firmy</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="np. Gospodarstwo Kowalski"
                        className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleRandomName}
                        className="px-3 py-2.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        Losuj
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium text-slate-300">Forma prawna</label>
                    <div className="grid grid-cols-1 gap-2">
                      {BUSINESS_LEGAL_FORMS.map((lf) => (
                        <button
                          key={lf.id}
                          type="button"
                          onClick={() => setLegalForm(lf.id)}
                          className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                            legalForm === lf.id
                              ? 'border-sky-500 bg-sky-950/40'
                              : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-white">{lf.name}</span>
                            <span className="font-mono text-xs text-emerald-400 tabular-nums whitespace-nowrap shrink-0">
                              {lf.setupFee === 0 ? '0 zł start' : formatPLN(lf.setupFee)}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{lf.summary}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium text-slate-300">Forma opodatkowania</label>
                    <div className="grid grid-cols-1 gap-2">
                      {BUSINESS_TAX_FORMS.map((tf) => (
                        <button
                          key={tf.id}
                          type="button"
                          onClick={() => setTaxForm(tf.id)}
                          className={`text-left rounded-xl border p-2.5 transition-colors cursor-pointer ${
                            taxForm === tf.id
                              ? 'border-emerald-500 bg-emerald-950/35'
                              : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                          }`}
                        >
                          <div className="text-xs font-bold text-white">{tf.name}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{tf.summary}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300">
                      Opis działalności (opcjonalny)
                    </label>
                    <textarea
                      rows={2}
                      value={activityDesc}
                      onChange={(e) => setActivityDesc(e.target.value)}
                      placeholder="Opisz krótko, czym dokładnie będzie się zajmować Twoja firma..."
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none resize-none"
                    />
                  </div>
                </div>

                {/* Right column: Choose main business activity (12 industries) */}
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        02. Czym dokładnie będzie zajmować się firma (Główny profil PKD)
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Po założeniu firmy możesz kupić dowolny z 10 obszarów na mapie i prowadzić tam
                        tę lub dodatkową branżę.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {['Wszystkie', 'Rolnictwo', 'Handel', 'Motoryzacja', 'Gastronomia', 'Usługi', 'Logistyka'].map(
                      (cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategoryFilter(cat)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            categoryFilter === cat
                              ? 'bg-white text-slate-950'
                              : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                          }`}
                        >
                          {cat}
                        </button>
                      )
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[400px] overflow-y-auto pr-1">
                    {filteredIndustries.map((ind) => {
                      const active = industryId === ind.id;
                      const readiness = evaluateBusinessIndustryReadiness(save, ind.id);
                      return (
                        <button
                          key={ind.id}
                          type="button"
                          onClick={() => setIndustryId(ind.id)}
                          className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                            active
                              ? 'border-sky-400 bg-sky-950/40'
                              : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-bold text-white leading-snug">
                              {ind.emoji} {ind.name}
                            </span>
                            {active && <Check className="w-4 h-4 text-sky-400 shrink-0" />}
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 mt-1">
                            <span>PKD {ind.pkdCode} · {ind.category}</span>
                            <span
                              className={`font-mono font-bold ${
                                readiness.isPrepared ? 'text-emerald-400' : 'text-amber-400'
                              }`}
                            >
                              Wiedza: {readiness.scorePct}%
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 mt-1.5 line-clamp-2 leading-relaxed">
                            {ind.description}
                          </p>
                          <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono tabular-nums">
                            <span className="text-slate-400">Start lokalu: {formatPLN(ind.setupCost)}</span>
                            <span className="text-emerald-400">~{formatPLN(ind.baseDailyRevenue)}/dzień</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {(() => {
                    const selReadiness = evaluateBusinessIndustryReadiness(save, industryId);
                    return (
                      <div
                        className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                          selReadiness.isPrepared
                            ? 'border-emerald-600/50 bg-emerald-950/25 text-emerald-200'
                            : 'border-amber-600/50 bg-amber-950/25 text-amber-200'
                        }`}
                      >
                        <div className="font-bold">
                          Przygotowanie do branży „{selectedInd.shortName}”: {selReadiness.scorePct}% ({selReadiness.levelLabel})
                        </div>
                        <div className="text-[11px] mt-0.5">{selReadiness.riskSummary}</div>
                        <div className="text-[11px] opacity-80 mt-0.5">{selReadiness.helpfulHint}</div>
                      </div>
                    );
                  })()}

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleStartInBranch}
                      className="w-full py-3.5 px-5 rounded-xl bg-[#008520] hover:bg-emerald-600 text-white text-sm font-bold transition-colors cursor-pointer flex items-center justify-center gap-2"
                    >
                      <FileSignature className="w-4 h-4" />
                      <span>Przygotuj pakiet 7 dokumentów do podpisania w placówce</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STATE 2: PENDING BRANCH SIGNING -> 7 OFFICIAL DOCUMENTS TO SIGN PERSONALLY */}
          {biz && biz.status === 'pending_branch_signing' && (
            <div className="space-y-5">
              {/* Progress summary bar */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-slate-400">
                    Sprawa {biz.applicationRef} · NIP {biz.nip} · REGON {biz.regon}
                  </div>
                  <div className="text-sm font-bold text-white">
                    {biz.companyName} — {selectedInd.emoji} {selectedInd.name} (PKD {selectedInd.pkdCode})
                  </div>
                </div>
                <div className="w-full sm:w-56 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-slate-400">Postęp podpisów</span>
                    <span className="font-bold text-emerald-400">
                      {signedCount} / {MBIZNES_BRANCH_DOCUMENTS.length}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-300"
                      style={{
                        width: `${Math.round((signedCount / MBIZNES_BRANCH_DOCUMENTS.length) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left: List of all 7 documents */}
                <div className="lg:col-span-5 space-y-2">
                  <div className="text-xs font-semibold text-slate-400 pb-1">
                    Wymagane dokumenty do podpisu osobistego w placówce:
                  </div>
                  {MBIZNES_BRANCH_DOCUMENTS.map((doc, idx) => {
                    const signed = Boolean(biz.signedDocuments?.[doc.id]);
                    const active = selectedDocId === doc.id;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => {
                          setSelectedDocId(doc.id);
                          setDocConfirmed(false);
                        }}
                        className={`w-full text-left rounded-xl border p-3 transition-colors cursor-pointer flex items-start gap-3 ${
                          active
                            ? 'border-sky-400 bg-sky-950/35'
                            : signed
                              ? 'border-emerald-800/70 bg-emerald-950/20 hover:border-emerald-700'
                              : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                        }`}
                      >
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                            signed
                              ? 'bg-emerald-500 text-slate-950'
                              : active
                                ? 'bg-sky-500 text-slate-950'
                                : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {signed ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-white leading-snug">{doc.title}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {doc.code} · {signed ? 'Podpisano własnoręcznie' : 'Oczekuje na podpis'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Right: Active paper document reader + personal signature box */}
                <div className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-slate-700 bg-slate-900/90 p-5 space-y-5">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-800">
                      <div>
                        <div className="text-xs text-sky-400 font-medium">
                          {activeDoc.numberLabel} · {activeDoc.code}
                        </div>
                        <h3 className="text-base font-bold text-white mt-0.5">{activeDoc.title}</h3>
                        <div className="text-xs text-slate-400 mt-0.5">{activeDoc.institution}</div>
                      </div>
                      <div className="text-right text-xs font-mono text-slate-400">
                        Data: {save.currentDate}
                      </div>
                    </div>

                    {/* Pre-filled official paper sheet */}
                    <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3 text-xs text-slate-200 leading-relaxed">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-3 border-b border-slate-800 text-[11px]">
                        <div>
                          <span className="text-slate-400">Wnioskodawca: </span>
                          <strong className="text-white">{save.playerName}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Nazwa firmy: </span>
                          <strong className="text-white">{biz.companyName}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Forma prawna: </span>
                          <strong className="text-white">{selectedLegal.shortName}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Opodatkowanie: </span>
                          <strong className="text-white">{selectedTax.name}</strong>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-slate-400">Przedmiot działalności: </span>
                          <strong className="text-white">
                            PKD {selectedInd.pkdCode} — {selectedInd.name}
                          </strong>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-slate-400">Szczegóły wpisu: </span>
                          <span className="text-slate-300">{biz.activityDescription}</span>
                        </div>
                        <div className="sm:col-span-2 font-mono text-[11px]">
                          <span className="text-slate-400 font-sans">Rachunek mBiznes: </span>
                          <span className="text-sky-300">{biz.businessIban}</span>
                        </div>
                      </div>

                      {activeDoc.paragraphs.map((p, i) => (
                        <p key={i} className="text-slate-300">
                          §{i + 1}. {p}
                        </p>
                      ))}
                    </div>
                  </div>

                  {/* Personal signing controls */}
                  {isCurrentDocSigned ? (
                    <div className="rounded-xl border border-emerald-700/70 bg-emerald-950/35 p-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-emerald-300">
                            Dokument podpisany osobiście w placówce
                          </div>
                          <div className="text-sm italic font-serif text-white mt-0.5">
                            {biz.signedDocuments?.[activeDoc.id]?.signatureText}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-mono text-slate-400">
                        {biz.signedDocuments?.[activeDoc.id]?.signedAtDate}
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-3 pt-2 border-t border-slate-800">
                      <label className="flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={docConfirmed}
                          onChange={(e) => setDocConfirmed(e.target.checked)}
                          className="mt-0.5 w-4 h-4 rounded accent-emerald-500 cursor-pointer shrink-0"
                        />
                        <span>{activeDoc.checkboxLabel}</span>
                      </label>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                        <div className="space-y-1">
                          <label className="text-[11px] text-slate-400">
                            Własnoręczny podpis czytelny (imię i nazwisko)
                          </label>
                          <input
                            type="text"
                            value={signatureInput}
                            onChange={(e) => setSignatureInput(e.target.value)}
                            placeholder={save.playerName}
                            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm italic font-serif text-sky-200 focus:border-emerald-500 focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleSignDocument}
                          className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                        >
                          <FileSignature className="w-4 h-4" />
                          <span>Podpisz dokument ({signedCount + 1}/7)</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Finalize CTA when all 7 documents are signed */}
              <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-400">
                  {signedCount < MBIZNES_BRANCH_DOCUMENTS.length
                    ? `Podpisz pozostałe ${MBIZNES_BRANCH_DOCUMENTS.length - signedCount} dokumenty, aby Doradca mógł aktywować firmę mBiznes.`
                    : selectedLegal.setupFee > 0
                      ? `Wszystkie 7 dokumentów podpisane! Przy aktywacji Sp. z o.o. wpłacisz kapitał zakładowy ${formatPLN(selectedLegal.setupFee)} na swoje konto firmowe.`
                      : 'Wszystkie 7 dokumentów podpisane! Aktywacja JDG w CEIDG i otwarcie mBiznes Konto są bezpłatne (0 zł).'}
                </div>
                <button
                  type="button"
                  disabled={signedCount < MBIZNES_BRANCH_DOCUMENTS.length}
                  onClick={handleFinalizeRegistration}
                  className={`py-3 px-6 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                    signedCount >= MBIZNES_BRANCH_DOCUMENTS.length
                      ? 'bg-[#008520] hover:bg-emerald-600 text-white cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Złóż komplet dokumentów i aktywuj firmę</span>
                </button>
              </div>
            </div>
          )}

          {/* STATE 3: ACTIVE COMPANY -> CERTIFICATE, TRANSFERS & 10 MAP PLOTS DIRECTORY */}
          {biz && biz.status === 'active' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-1">
                  <div className="text-xs text-slate-400">Saldo Konta Firmowego mBiznes</div>
                  <div className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">
                    {formatPLN(biz.businessBalance || 0)}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 truncate">
                    {biz.businessIban}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-1">
                  <div className="text-xs text-slate-400">Dane rejestrowe CEIDG / KRS</div>
                  <div className="text-sm font-bold text-white">
                    {biz.companyName} ({selectedLegal.shortName})
                  </div>
                  <div className="text-xs text-slate-300 font-mono tabular-nums">
                    NIP {biz.nip} · REGON {biz.regon}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {selectedInd.emoji} {selectedInd.shortName} · {selectedTax.name}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-2">
                  <div className="text-xs text-slate-400 flex items-center gap-1.5">
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Szybki przelew między kontami (0 zł)
                  </div>
                  <input
                    type="number"
                    min={10}
                    step={500}
                    value={transferAmt}
                    onChange={(e) => setTransferAmt(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm font-mono text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleTransfer('to_business')}
                      className="py-1.5 px-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      Zasil firmę
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTransfer('to_personal')}
                      className="py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      Wypłać zysk
                    </button>
                  </div>
                </div>
              </div>

              {/* Business Creditworthiness, Overdraft & BIK 0-100 Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-1">
                  <div className="text-xs text-slate-400">Zdolność kredytowa firmy mBiznes</div>
                  <div className="font-mono text-lg font-bold text-sky-400 tabular-nums">
                    {formatPLN(bizCredit.remainingBusinessCapacity)}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {bizCredit.businessRatingLabel} · Staż {Math.round(bizCredit.companyAgeDays)} dni
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-1">
                  <div className="text-xs text-slate-400">Debet w rachunku firmowym</div>
                  <div className="font-mono text-lg font-bold text-white tabular-nums">
                    {bankingState.businessOverdraft.active
                      ? `${formatPLN(Math.max(0, bankingState.businessOverdraft.limitPln - bankingState.businessOverdraft.usedPln))} wolne`
                      : 'Nieaktywny'}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                    {bankingState.businessOverdraft.active
                      ? `Limit ${formatPLN(bankingState.businessOverdraft.limitPln)} · Wykorzystano ${formatPLN(bankingState.businessOverdraft.usedPln)}`
                      : 'Uruchom limit w zakładce Kredyty'}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-1">
                  <div className="text-xs text-slate-400">Scoring BIK właściciela (0–100)</div>
                  <div className="font-mono text-lg font-bold text-emerald-400 tabular-nums">
                    {bik100} / 100 pkt
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {bikTier.label} · Zysk netto: {formatPLN(bizCredit.estimatedMonthlyNetProfit)}/mies.
                  </div>
                </div>
              </div>

              {/* Directory of all 10 commercial plots on the map */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-sky-400" />
                      10 obszarów z gotowymi budynkami do zakupu na mapie ({biz.ownedPlots.length}/10 posiadanych)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Wybierz lokalizację, jedź tam na mapie i uruchom dokładnie taką działalność, jaką
                      chcesz (hodowla bydła, Żabka, mechanik, bistro, IT, transport i inne).
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {BUSINESS_PLOTS_CATALOG.map((plot) => {
                    const owned = biz.ownedPlots.find((p) => p.plotId === plot.id);
                    const activeInd = owned?.industryId ? getBusinessIndustryById(owned.industryId) : null;
                    return (
                      <div
                        key={plot.id}
                        className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                          owned
                            ? 'border-emerald-700/70 bg-emerald-950/20'
                            : 'border-slate-800 bg-slate-900/60'
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="text-xs font-bold text-white truncate">{plot.name}</div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1.5 truncate">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span>
                              {plot.district} · {plot.areaSqm.toLocaleString('pl-PL')} m²
                            </span>
                          </div>
                          <div className="text-[11px] font-mono tabular-nums">
                            {owned ? (
                              <span className="text-emerald-400 font-semibold">
                                {activeInd
                                  ? `${activeInd.emoji} ${activeInd.shortName} · Poz. ${owned.level}/5`
                                  : 'Kupiony teren — wybierz branżę na miejscu'}
                              </span>
                            ) : (
                              <span className="text-amber-300 font-semibold">
                                Cena: {formatPLN(plot.price)} · Kredyt od {formatPLN(Math.round(plot.price * 0.2))} wpłaty
                              </span>
                            )}
                          </div>
                        </div>
                        {onNavigateToPlot && (
                          <button
                            type="button"
                            onClick={() => {
                              onNavigateToPlot(plot.id);
                              onClose();
                            }}
                            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-sky-600 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            <span>Jedź tutaj</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
          </>
          )}
          </AnimatedViewTransition>
        </div>
    </AnimatedFinancialModal>
  );
};
