import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  FileCheck2,
  FileSignature,
  ShieldCheck,
  Shuffle,
} from 'lucide-react';
import {
  BUSINESS_INDUSTRIES,
  BUSINESS_LEGAL_FORMS,
  BUSINESS_TAX_FORMS,
  getBusinessIndustryById,
  getLegalFormSpec,
  getTaxFormSpec,
  MBIZNES_BRANCH_DOCUMENTS,
  RANDOM_COMPANY_NAMES,
} from '../../../game/business';
import { formatPLN, formatShortDatePL } from '../../../game/catalog';
import {
  finalizeMBiznesInBranch,
  signMBiznesBranchDocument,
  startMBiznesApplication,
} from '../../../game/engine';
import { evaluateBusinessIndustryReadiness } from '../../../game/skillsExperience';
import type {
  BusinessDocumentId,
  BusinessIndustryId,
  BusinessLegalForm,
  BusinessTaxForm,
  SaveGame,
} from '../../../game/types';

interface CompanyDocumentsSectionProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onNotify: (ok: boolean, text: string) => void;
  onGoToReadyPremises: () => void;
  onGoToLandBuilder: () => void;
}

export const CompanyDocumentsSection: React.FC<CompanyDocumentsSectionProps> = ({
  save,
  onUpdateSave,
  onNotify,
  onGoToReadyPremises,
  onGoToLandBuilder,
}) => {
  const biz = save.business;

  // Step 1: Registration application state
  const [companyName, setCompanyName] = useState<string>(
    biz?.companyName || `${save.playerName.split(' ')[0] || 'Moja'} Group`
  );
  const [legalForm, setLegalForm] = useState<BusinessLegalForm>(biz?.legalForm || 'jdg');
  const [taxForm, setTaxForm] = useState<BusinessTaxForm>(biz?.taxForm || 'skala_12');
  const [industryId, setIndustryId] = useState<BusinessIndustryId>(
    biz?.primaryIndustryId || 'auto_mechanic'
  );
  const [activityDesc, setActivityDesc] = useState<string>(biz?.activityDescription || '');
  const [industryFilter, setIndustryFilter] = useState<string>('Wszystkie');

  // Step 2: E-signing state (7 official documents)
  const firstUnsignedId = useMemo<BusinessDocumentId>(() => {
    const first = MBIZNES_BRANCH_DOCUMENTS.find((d) => !biz?.signedDocuments?.[d.id]);
    return first ? first.id : MBIZNES_BRANCH_DOCUMENTS[0].id;
  }, [biz?.signedDocuments]);

  const [selectedDocId, setSelectedDocId] = useState<BusinessDocumentId>(firstUnsignedId);
  const [docConfirmed, setDocConfirmed] = useState<boolean>(false);
  const [signatureInput, setSignatureInput] = useState<string>(save.playerName || '');
  const [expandedArchiveDocId, setExpandedArchiveDocId] = useState<BusinessDocumentId | null>(null);

  const categories = useMemo(
    () => ['Wszystkie', ...Array.from(new Set(BUSINESS_INDUSTRIES.map((i) => i.category)))],
    []
  );

  const filteredIndustries = useMemo(() => {
    if (industryFilter === 'Wszystkie') return BUSINESS_INDUSTRIES;
    return BUSINESS_INDUSTRIES.filter((i) => i.category === industryFilter);
  }, [industryFilter]);

  const signedCount = useMemo(() => {
    if (!biz) return 0;
    return MBIZNES_BRANCH_DOCUMENTS.filter((d) => Boolean(biz.signedDocuments?.[d.id])).length;
  }, [biz]);

  const activeDoc =
    MBIZNES_BRANCH_DOCUMENTS.find((d) => d.id === selectedDocId) || MBIZNES_BRANCH_DOCUMENTS[0];
  const isCurrentDocSigned = Boolean(biz?.signedDocuments?.[activeDoc.id]);
  const allDocsSigned = signedCount === MBIZNES_BRANCH_DOCUMENTS.length;

  const handleRandomName = () => {
    const pool = RANDOM_COMPANY_NAMES[industryId] || ['Polska Firma Pro'];
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setCompanyName(picked);
  };

  const handlePrepareApplication = () => {
    const res = startMBiznesApplication(save, {
      companyName,
      legalForm,
      taxForm,
      primaryIndustryId: industryId,
      activityDescription: activityDesc,
    });
    if (!res.ok) {
      onNotify(false, res.message);
      return;
    }
    onUpdateSave(res.nextState);
    setSelectedDocId(MBIZNES_BRANCH_DOCUMENTS[0].id);
    setDocConfirmed(false);
    onNotify(
      true,
      `Dokumenty dla „${companyName.trim()}” gotowe! Podpisz teraz komplet 7 dokumentów poniżej.`
    );
  };

  const handleSignCurrent = () => {
    if (!docConfirmed) {
      onNotify(false, 'Zaznacz wymagane oświadczenie pod treścią dokumentu przed złożeniem podpisu.');
      return;
    }
    const res = signMBiznesBranchDocument(save, activeDoc.id, signatureInput);
    if (!res.ok) {
      onNotify(false, res.message);
      return;
    }
    onUpdateSave(res.nextState);
    setDocConfirmed(false);
    const nextUnsigned = MBIZNES_BRANCH_DOCUMENTS.find(
      (d) => d.id !== activeDoc.id && !res.nextState.business?.signedDocuments?.[d.id]
    );
    if (nextUnsigned) setSelectedDocId(nextUnsigned.id);
    onNotify(true, res.message);
  };

  const handleSignAllRemaining = () => {
    const cleanSig = signatureInput.trim();
    if (cleanSig.length < 2) {
      onNotify(false, 'Wpisz czytelny podpis elektroniczny (imię i nazwisko), aby podpisać komplet dokumentów.');
      return;
    }
    let cur = save;
    let newlySigned = 0;
    for (const doc of MBIZNES_BRANCH_DOCUMENTS) {
      if (!cur.business?.signedDocuments?.[doc.id]) {
        const res = signMBiznesBranchDocument(cur, doc.id, cleanSig);
        if (!res.ok) {
          onNotify(false, res.message);
          return;
        }
        cur = res.nextState;
        newlySigned += 1;
      }
    }
    onUpdateSave(cur);
    setDocConfirmed(false);
    onNotify(
      true,
      newlySigned > 0
        ? `Podpisano elektronicznie wszystkie ${newlySigned} pozostałe dokumenty! Możesz teraz aktywować firmę.`
        : 'Wszystkie 7 dokumentów zostało już podpisanych.'
    );
  };

  const handleFinalizeCompany = () => {
    const res = finalizeMBiznesInBranch(save);
    onNotify(res.ok, res.message);
    if (res.ok) onUpdateSave(res.nextState);
  };

  // ================= CASE 1: NO APPLICATION YET =================
  if (!biz || biz.status === 'none') {
    const selReadiness = evaluateBusinessIndustryReadiness(save, industryId);
    const selLegal = getLegalFormSpec(legalForm);

    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Rejestracja nowej firmy i dokumenty
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
              Wypełnij dane przedsiębiorstwa, wygeneruj komplet 7 dokumentów CEIDG/KRS/US/ZUS/mBiznes i podpisz je bezpośrednio w aplikacji.
            </p>
          </div>

          {/* Nazwa firmy */}
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Nazwa firmy
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="np. Auto-Serwis Kowalski"
                className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={handleRandomName}
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Losuj
              </button>
            </div>
          </div>

          {/* Forma prawna */}
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Forma prawna
            </label>
            <div className="grid grid-cols-2 gap-2">
              {BUSINESS_LEGAL_FORMS.map((lf) => {
                const selected = legalForm === lf.id;
                return (
                  <button
                    key={lf.id}
                    type="button"
                    onClick={() => setLegalForm(lf.id)}
                    className={`min-h-[54px] rounded-xl border p-2.5 text-left cursor-pointer transition-colors ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/35'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
                    }`}
                  >
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {lf.shortName}
                    </div>
                    <div className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {lf.setupFee === 0 ? '0 zł kapitał' : `${formatPLN(lf.setupFee)} kapitał`}
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
              {selLegal.summary}
            </p>
          </div>

          {/* Forma opodatkowania */}
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Opodatkowanie (Urząd Skarbowy)
            </label>
            <select
              value={taxForm}
              onChange={(e) => setTaxForm(e.target.value as BusinessTaxForm)}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-white"
            >
              {BUSINESS_TAX_FORMS.map((tf) => (
                <option key={tf.id} value={tf.id}>
                  {tf.name}
                </option>
              ))}
            </select>
          </div>

          {/* Główny profil PKD */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Główna branża PKD
            </label>
            <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setIndustryFilter(cat)}
                  className={`min-h-[34px] px-2.5 rounded-lg text-[10.5px] font-bold whitespace-nowrap cursor-pointer shrink-0 ${
                    industryFilter === cat
                      ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-1.5 max-h-[190px] overflow-y-auto pr-0.5">
              {filteredIndustries.map((ind) => {
                const active = industryId === ind.id;
                const readiness = evaluateBusinessIndustryReadiness(save, ind.id);
                return (
                  <button
                    key={ind.id}
                    type="button"
                    onClick={() => setIndustryId(ind.id)}
                    className={`rounded-xl border p-2.5 text-left cursor-pointer flex items-center justify-between gap-2 ${
                      active
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/35'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {ind.emoji} {ind.name}
                      </div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate font-mono tabular-nums">
                        PKD {ind.pkdCode} · ~{formatPLN(ind.baseDailyRevenue)}/d · Wiedza{' '}
                        <span
                          className={
                            readiness.isPrepared
                              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                              : 'text-amber-600 dark:text-amber-400 font-bold'
                          }
                        >
                          {readiness.scorePct}%
                        </span>
                      </div>
                    </div>
                    {active && <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div
              className={`rounded-xl border px-3 py-2 text-[10.5px] leading-relaxed ${
                selReadiness.isPrepared
                  ? 'border-emerald-500/35 bg-emerald-50/70 dark:bg-emerald-950/25 text-emerald-900 dark:text-emerald-200'
                  : 'border-amber-500/40 bg-amber-50/80 dark:bg-amber-950/25 text-amber-900 dark:text-amber-200'
              }`}
            >
              <div className="font-bold">
                Przygotowanie w branży: {selReadiness.scorePct}% · {selReadiness.levelLabel}
              </div>
              <div>{selReadiness.riskSummary}</div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Opis przedmiotu działalności (opcjonalnie)
            </label>
            <input
              type="text"
              value={activityDesc}
              onChange={(e) => setActivityDesc(e.target.value)}
              placeholder="np. Sprzedaż, usługi i obsługa klientów indywidualnych"
              className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="button"
            onClick={handlePrepareApplication}
            className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          >
            <FileSignature className="w-4 h-4" />
            <span>Wygeneruj dokumenty rejestracyjne</span>
          </button>
        </div>
      </div>
    );
  }

  // ================= CASE 2: SIGNING 7 DOCUMENTS =================
  if (biz.status === 'pending_branch_signing') {
    const ind = getBusinessIndustryById(biz.primaryIndustryId);
    const legal = getLegalFormSpec(biz.legalForm);
    return (
      <div className="space-y-3">
        {/* Progress Header Card */}
        <div className="rounded-xl border border-amber-500/40 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400">
                Wniosek {biz.applicationRef} · {legal.shortName} · {ind.emoji} {ind.shortName}
              </div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate mt-0.5">
                {biz.companyName}
              </h3>
            </div>
            <span className="font-mono text-xs font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
              {signedCount}/{MBIZNES_BRANCH_DOCUMENTS.length}
            </span>
          </div>

          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${Math.round((signedCount / MBIZNES_BRANCH_DOCUMENTS.length) * 100)}%` }}
            />
          </div>

          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Przejrzyj i podpisz elektronicznie komplet 7 dokumentów rejestrowych, aby aktywować firmę, uzyskać NIP/REGON oraz kupować lokale i działki.
          </p>
        </div>

        {/* Document Selector List */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
          {MBIZNES_BRANCH_DOCUMENTS.map((doc, idx) => {
            const signed = biz.signedDocuments?.[doc.id];
            const isSelected = doc.id === activeDoc.id;
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => {
                  setSelectedDocId(doc.id);
                  setDocConfirmed(false);
                }}
                className={`w-full min-h-[46px] px-3 py-2 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-sky-50 dark:bg-sky-950/35'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11.5px] font-bold text-slate-900 dark:text-white truncate">
                    {idx + 1}. {doc.title}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                    {doc.code} · {doc.institution}
                  </div>
                </div>
                <span
                  className={`text-[10.5px] font-bold shrink-0 ${
                    signed
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {signed ? 'Podpisano' : 'Do podpisu'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Document Viewer + Signature Pad */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[10px] font-mono text-sky-600 dark:text-sky-400 uppercase tracking-wide">
                {activeDoc.numberLabel} · {activeDoc.code}
              </div>
              <h4 className="text-xs font-extrabold text-slate-900 dark:text-white mt-0.5">
                {activeDoc.title}
              </h4>
            </div>
            {isCurrentDocSigned && (
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            )}
          </div>

          <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
            {activeDoc.summary}
          </p>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2.5 space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            {activeDoc.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          {!isCurrentDocSigned ? (
            <div className="space-y-2.5 pt-1">
              <label className="flex items-start gap-2 cursor-pointer text-[11px] text-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={docConfirmed}
                  onChange={(e) => setDocConfirmed(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-emerald-600 shrink-0"
                />
                <span>{activeDoc.checkboxLabel}</span>
              </label>

              <div className="space-y-1">
                <label className="block text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
                  Podpis elektroniczny przedsiębiorcy (Imię i nazwisko)
                </label>
                <input
                  type="text"
                  value={signatureInput}
                  onChange={(e) => setSignatureInput(e.target.value)}
                  placeholder="Wpisz imię i nazwisko..."
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 font-serif italic text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={handleSignCurrent}
                  className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FileSignature className="w-4 h-4" />
                  <span>Podpisz ten dokument</span>
                </button>
                <button
                  type="button"
                  onClick={handleSignAllRemaining}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  <span>Podpisz komplet pozostałych dokumentów</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-50/70 dark:bg-emerald-950/30 p-2.5 text-[11px] text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
              <span>
                Podpis: <strong className="font-serif italic">{biz.signedDocuments[activeDoc.id]?.signatureText}</strong>
              </span>
              <span className="font-mono text-[10px]">
                {formatShortDatePL(biz.signedDocuments[activeDoc.id]?.signedAtDate || save.currentDate)}
              </span>
            </div>
          )}
        </div>

        {/* Final Activation Button */}
        {allDocsSigned && (
          <button
            type="button"
            onClick={handleFinalizeCompany}
            className="w-full min-h-[48px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              Aktywuj firmę i nadaj NIP / REGON
              {legal.setupFee > 0 ? ` (kapitał ${formatPLN(legal.setupFee)})` : ''}
            </span>
          </button>
        )}
      </div>
    );
  }

  // ================= CASE 3: ACTIVE COMPANY CERTIFICATE & SIGNED ARCHIVE =================
  const ind = getBusinessIndustryById(biz.primaryIndustryId);
  const legal = getLegalFormSpec(biz.legalForm);
  const tax = getTaxFormSpec(biz.taxForm);

  return (
    <div className="space-y-3">
      {/* Official Certificate Card */}
      <div className="rounded-xl border border-emerald-500/40 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400">
              Wpis Aktywny · {legal.shortName}
            </div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
              {biz.companyName}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {ind.emoji} {ind.name} (PKD {ind.pkdCode})
            </p>
          </div>
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2.5">
          <div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">NIP</div>
            <div className="font-mono font-bold text-slate-900 dark:text-white">{biz.nip}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">REGON</div>
            <div className="font-mono font-bold text-slate-900 dark:text-white">{biz.regon}</div>
          </div>
          <div className="col-span-2">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Rachunek firmowy mBiznes IBAN</div>
            <div className="font-mono text-[10.5px] font-bold text-slate-900 dark:text-white truncate">
              {biz.businessIban}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Podatek</div>
            <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">{tax.name}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Data aktywacji</div>
            <div className="font-mono font-semibold text-slate-800 dark:text-slate-200">
              {biz.activatedDate ? formatShortDatePL(biz.activatedDate) : formatShortDatePL(biz.appliedDate)}
            </div>
          </div>
        </div>

        {/* Next Step Shortcuts */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onGoToReadyPremises}
            className="min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold cursor-pointer px-2"
          >
            Kup gotowy lokal
          </button>
          <button
            type="button"
            onClick={onGoToLandBuilder}
            className="min-h-[42px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-extrabold cursor-pointer px-2"
          >
            Kup działkę i buduj
          </button>
        </div>
      </div>

      {/* Signed Documents Archive */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
        <div className="px-3.5 py-2.5">
          <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
            Archiwum podpisanych dokumentów ({signedCount}/{MBIZNES_BRANCH_DOCUMENTS.length})
          </h4>
        </div>
        {MBIZNES_BRANCH_DOCUMENTS.map((doc, idx) => {
          const sig = biz.signedDocuments?.[doc.id];
          const expanded = expandedArchiveDocId === doc.id;
          return (
            <div key={doc.id} className="px-3.5 py-2">
              <button
                type="button"
                onClick={() => setExpandedArchiveDocId(expanded ? null : doc.id)}
                className="w-full min-h-[38px] text-left flex items-center justify-between gap-2 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                    {idx + 1}. {doc.title}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    {doc.code} · {sig ? `Podpisano ${formatShortDatePL(sig.signedAtDate)}` : 'Brak wpisu'}
                  </div>
                </div>
                <span className="text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                  {expanded ? 'Zwiń' : 'Podgląd'}
                </span>
              </button>
              {expanded && (
                <div className="mt-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2.5 space-y-1 text-[10.5px] text-slate-600 dark:text-slate-300">
                  <p className="font-semibold">{doc.summary}</p>
                  {doc.paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                  {sig && (
                    <div className="pt-1 border-t border-slate-200 dark:border-slate-800 text-emerald-700 dark:text-emerald-300">
                      Podpis: <span className="font-serif italic font-bold">{sig.signatureText}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
