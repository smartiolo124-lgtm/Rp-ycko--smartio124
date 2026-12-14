import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FastForward,
  FileText,
  FolderOpen,
  Gavel,
  Radio,
  Scale,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { formatPLN, formatShortDatePL } from '../../game/catalog';
import {
  clearJudicialDrivingBanAndCase,
  CourtDefenseOutcome,
  formatLegalRemainingTime,
  formatPrisonDurationDaysPL,
  formatProbationRemainingTime,
  getActiveDrivingBan,
  getCriminalConvictionCount,
  getLegalState,
  getLegalVerdicts,
  getPendingCourtCases,
  getSuspendedSentences,
  hasCriminalConviction,
  hasMultipleSentencesToMerge,
  mergeMultipleLegalSentences,
  removeBuggyCourtCaseK264,
  submitCourtDefensePlea,
} from '../../game/engine';
import {
  CASE_PROCEEDING_STATUS_INFO,
  pickJudgeForCase,
} from '../../game/justiceSystem';
import {
  CourtCaseRecord,
  CourtDefensePlea,
  CourtEmotionalStance,
  JudgeStyle,
  SaveGame,
} from '../../game/types';

interface PhoneMSadAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onAdvanceTime?: (days: number, label: string) => void;
}

const DEFENSE_WITNESS_PRESETS = [
  'Sąsiad z klatki (alibi czasowe)',
  'Współpracownik z firmy',
  'Członek rodziny',
  'Świadek zdarzenia z ulicy',
];

const DEFENSE_EVIDENCE_PRESETS = [
  'Bilingi i lokalizacja telefonu (alibi)',
  'Paragony / potwierdzenia płatności z innej dzielnicy',
  'Opinia z pracy / szkoły o nieposzlakowanej opinii',
  'Dowód naprawienia szkody pokrzywdzonemu',
];

const STANCE_OPTIONS: Array<{
  id: CourtEmotionalStance;
  emoji: string;
  label: string;
  desc: string;
  badge: string;
}> = [
  {
    id: 'remorseful',
    emoji: '🙏',
    label: 'Okazanie skruchy i przeprosiny',
    desc: 'Rzeczowe przeprosiny i deklaracja naprawienia szkody (niewielki czynnik pomocniczy).',
    badge: 'Lekki plus (−6%)',
  },
  {
    id: 'crying',
    emoji: '😢',
    label: 'Poruszony / emocjonalny',
    desc: 'Emocje na sali rozpraw — sąd bierze je pod uwagę tylko pomocniczo, liczą się dowody.',
    badge: 'Minimalny wpływ (−3%)',
  },
  {
    id: 'sad',
    emoji: '😔',
    label: 'Spokojny / przygnębiony',
    desc: 'Wyciszona postawa na rozprawie bez nadmiernych emocji.',
    badge: 'Minimalny wpływ (−3%)',
  },
  {
    id: 'cold',
    emoji: '😐',
    label: 'Chłodny / bezkrytyczny',
    desc: 'Brak krytycznego stosunku do czynu — może lekko obciążyć ocenę sądu.',
    badge: 'Lekki minus (+5%)',
  },
];

function getJudgeStyleBadgeClass(style?: JudgeStyle): string {
  if (style === 'lagodny') return 'bg-emerald-100 text-emerald-800 border-emerald-300';
  if (style === 'surowy') return 'bg-rose-100 text-rose-800 border-rose-300';
  return 'bg-sky-100 text-sky-800 border-sky-300';
}

function getStanceLabel(stance?: CourtEmotionalStance): string {
  if (!stance) return '';
  return STANCE_OPTIONS.find((s) => s.id === stance)?.label || stance;
}

function getOutcomeBadge(outcomeType?: string, revoked?: boolean) {
  if (revoked) {
    return { label: 'Odwieszona kara', cls: 'bg-rose-100 text-rose-800 border-rose-200' };
  }
  switch (outcomeType) {
    case 'parole':
      return { label: 'Odbyty warunkowo', cls: 'bg-teal-100 text-teal-800 border-teal-200' };
    case 'suspended':
      return { label: 'W zawieszeniu', cls: 'bg-amber-100 text-amber-800 border-amber-200' };
    case 'fine_only':
      return { label: 'Grzywna sądowa', cls: 'bg-sky-100 text-sky-800 border-sky-200' };
    case 'acquitted':
      return { label: 'Uniewinnienie', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
    case 'dismissed':
      return { label: 'Umorzone', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
    default:
      return { label: 'Skazanie', cls: 'bg-rose-100 text-rose-800 border-rose-200' };
  }
}

export const PhoneMSadApp: React.FC<PhoneMSadAppProps> = ({
  save,
  onUpdateSave,
  onAdvanceTime,
}) => {
  const [activeTab, setActiveTab] = useState<'pending' | 'rulings' | 'registry'>('pending');
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [selectedPlea, setSelectedPlea] = useState<CourtDefensePlea | null>(null);
  const [selectedStance, setSelectedStance] = useState<CourtEmotionalStance>('remorseful');
  const [ownVersionText, setOwnVersionText] = useState('');
  const [indicatedWitnesses, setIndicatedWitnesses] = useState<string[]>([]);
  const [customWitness, setCustomWitness] = useState('');
  const [presentedEvidence, setPresentedEvidence] = useState<string[]>([]);
  const [customEvidence, setCustomEvidence] = useState('');
  const [hireLawyerInCourt, setHireLawyerInCourt] = useState(false);
  const [lastOutcome, setLastOutcome] = useState<CourtDefenseOutcome | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const legal = getLegalState(save);
  const pendingCases = getPendingCourtCases(save);
  const suspendedSentences = getSuspendedSentences(save);
  const allVerdicts = getLegalVerdicts(save);
  const caseRegistry = legal.caseRegistry ?? [];
  const preventiveMeasures = (legal.preventiveMeasures ?? []).filter((pm) => pm.active);
  const activeSde = legal.electronicMonitoringSde;
  const activeDrivingBan = getActiveDrivingBan(save);
  const hasConviction = hasCriminalConviction(save);
  const convictionCount = getCriminalConvictionCount(save);
  const mergeInfo = hasMultipleSentencesToMerge(save);
  const totalFunds = (save.bankBalance ?? save.balance ?? 0) + (save.cashBalance ?? 0);

  const activeCase: CourtCaseRecord | null = useMemo(() => {
    if (pendingCases.length === 0) return null;
    if (selectedCaseId) {
      const found = pendingCases.find((c) => c.id === selectedCaseId);
      if (found) return found;
    }
    return pendingCases[0];
  }, [pendingCases, selectedCaseId]);

  const activeJudge = useMemo(() => {
    if (!activeCase) return null;
    return (
      activeCase.judgeProfile ??
      pickJudgeForCase(activeCase.basePrisonDays + activeCase.caseNumber.length * 13)
    );
  }, [activeCase]);

  const awaitingCount = pendingCases.filter((c) => c.status === 'awaiting_plea').length;

  const toggleWitness = (label: string) => {
    setIndicatedWitnesses((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const toggleEvidence = (label: string) => {
    setPresentedEvidence((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const handleSubmitPlea = () => {
    if (!activeCase || !selectedPlea) return;
    setErrorMsg(null);
    const mergedWitnesses = [
      ...indicatedWitnesses,
      ...(customWitness.trim() ? [customWitness.trim()] : []),
    ];
    const mergedEvidence = [
      ...presentedEvidence,
      ...(customEvidence.trim() ? [customEvidence.trim()] : []),
    ];
    const res = submitCourtDefensePlea(
      save,
      activeCase.id,
      selectedPlea,
      selectedPlea === 'guilty' || selectedPlea === 'own_version' ? selectedStance : undefined,
      {
        ownVersionText: ownVersionText.trim() || undefined,
        indicatedWitnesses: mergedWitnesses.length > 0 ? mergedWitnesses : undefined,
        presentedEvidence: mergedEvidence.length > 0 ? mergedEvidence : undefined,
        hireLawyer: !activeCase.lawyerHired && hireLawyerInCourt,
      }
    );
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    onUpdateSave(res.nextState);
    if (res.outcome) {
      setLastOutcome(res.outcome);
    }
    setSelectedPlea(null);
    setOwnVersionText('');
    setIndicatedWitnesses([]);
    setCustomWitness('');
    setPresentedEvidence([]);
    setCustomEvidence('');
    setHireLawyerInCourt(false);
  };

  const hasBuggyCase = useMemo(() => {
    const legal = getLegalState(save);
    const allC = [...(pendingCases || []), ...(allVerdicts || []), ...(suspendedSentences || [])];
    return allC.some((c) => {
      const num = String(c.caseNumber || '').toLowerCase().replace(/\s+/g, '');
      return num.includes('k264/26') || num.includes('264/26') || num.includes('k264');
    }) || (legal.prisonSentence && String(legal.prisonSentence.caseNumber || '').toLowerCase().replace(/\s+/g, '').includes('k264'));
  }, [pendingCases, allVerdicts, suspendedSentences, save]);

  const handleRemoveBuggyCase = () => {
    const next = removeBuggyCourtCaseK264(save);
    onUpdateSave(next);
  };

  const handleClearJudicialBanAndCase = (caseNumber?: string) => {
    const next = clearJudicialDrivingBanAndCase(save, caseNumber);
    onUpdateSave(next);
    setLastOutcome(null);
    setSelectedPlea(null);
    setErrorMsg(null);
  };

  return (
    <div className="h-full flex flex-col bg-[#f3f5f9] text-slate-900 overflow-hidden">
      {/* Official Navy & Gold Courtroom Header */}
      <div className="bg-[#0d1b3e] text-white px-3.5 py-2.5 shrink-0 border-b border-[#b8922a]/40">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#162957] border border-[#eab308]/50 text-[#eab308] shrink-0">
              <Scale className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm font-black tracking-tight text-white">
                  mSĄD
                </span>
                <span className="rounded bg-[#eab308]/20 border border-[#eab308]/40 px-1.5 py-0.5 text-[9px] font-bold text-[#fde047] uppercase">
                  e-Sąd
                </span>
              </div>
              <p className="text-[10px] text-slate-300 truncate">
                Sąd Rejonowy — Wydział Karny
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span
              className={`inline-block rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                awaitingCount > 0
                  ? 'bg-[#dc143c] text-white'
                  : suspendedSentences.length > 0
                    ? 'bg-amber-400/20 text-amber-200 border border-amber-300/40'
                    : 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
              }`}
            >
              {awaitingCount > 0
                ? `${awaitingCount} do decyzji`
                : suspendedSentences.length > 0
                  ? 'Okres próby'
                  : 'Akta czyste'}
            </span>
          </div>
        </div>
        {/* Gold Justice Ribbon */}
        <div className="mt-2 h-0.5 w-full bg-gradient-to-r from-[#b8922a] via-[#fde047] to-[#b8922a] rounded-full" />
      </div>

      {/* Segmented Navigation Tabs */}
      <div className="bg-white border-b border-slate-200 px-3 py-2 shrink-0">
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('pending')}
            className={`min-h-[38px] rounded-lg px-1.5 py-1.5 text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
              activeTab === 'pending'
                ? 'bg-[#0d1b3e] text-[#fde047] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ⚖️ Procesy ({pendingCases.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('registry')}
            className={`min-h-[38px] rounded-lg px-1.5 py-1.5 text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
              activeTab === 'registry'
                ? 'bg-[#0d1b3e] text-[#fde047] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            📂 Rejestr ({caseRegistry.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rulings')}
            className={`min-h-[38px] rounded-lg px-1.5 py-1.5 text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
              activeTab === 'rulings'
                ? 'bg-[#0d1b3e] text-[#fde047] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            📜 Wyroki ({suspendedSentences.length + allVerdicts.length})
          </button>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {mergeInfo.canMerge && (
          <div className="rounded-2xl border-2 border-[#eab308] bg-[#0d1b3e] p-3 text-white shadow-sm space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-black text-[#fde047]">
                  ⚖️ Masz kilka aktywnych wyroków / spraw ({mergeInfo.count})
                </p>
                <p className="text-[11px] text-slate-200 leading-snug mt-0.5">
                  {mergeInfo.summary}. Połącz je w jeden <strong>Wyrok łączny (Art. 85 k.k.)</strong> na zasadzie asperacji.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                let working = save;
                for (let i = 0; i < 3; i++) {
                  const res = mergeMultipleLegalSentences(working);
                  if (!res.merged) break;
                  working = res.nextState;
                }
                onUpdateSave(working);
              }}
              className="w-full py-2 px-3 rounded-xl bg-[#eab308] hover:bg-[#facc15] text-[#0d1b3e] text-xs font-black transition-all cursor-pointer"
            >
              ⚖️ Połącz wszystkie wyroki w jeden (Wyrok łączny)
            </button>
          </div>
        )}

        {hasBuggyCase && (
          <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-3 flex items-center justify-between gap-3 shadow-xs">
            <div>
              <p className="text-xs font-extrabold text-amber-900">
                ⚠️ Wykryto błędny wyrok / sygnaturę k264/26
              </p>
              <p className="text-[11px] text-amber-800">
                Możesz go natychmiast usunąć z systemu mSĄD jednym kliknięciem.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRemoveBuggyCase}
              className="shrink-0 rounded-xl bg-amber-600 hover:bg-amber-500 px-3.5 py-2 text-xs font-bold text-white cursor-pointer shadow-sm"
            >
              🗑️ Usuń błąd gry
            </button>
          </div>
        )}

        {activeDrivingBan && (
          <div className="rounded-2xl border-2 border-red-400 bg-gradient-to-br from-rose-50 to-red-50 p-3.5 space-y-2 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase text-red-700">
                🚫 Sądowy zakaz prowadzenia pojazdów
              </span>
              <span className="font-mono text-[10px] font-bold text-red-800 bg-red-100 border border-red-300 rounded px-1.5 py-0.5">
                {activeDrivingBan.caseNumber}
              </span>
            </div>
            <p className="text-[11px] text-red-900 leading-snug">{activeDrivingBan.reason}</p>
            <p className="text-[10px] font-bold text-red-800">
              Obowiązuje:{' '}
              {activeDrivingBan.lifetime
                ? 'DOŻYWOTNIO'
                : `do ${formatShortDatePL(activeDrivingBan.untilDate || save.currentDate)} (${activeDrivingBan.months} mies.)`}
              {' · '}Złamanie zakazu po alkoholu = obowiązkowe więzienie (6 mies. – 3 lata)!
            </p>
            <button
              type="button"
              onClick={() => handleClearJudicialBanAndCase(activeDrivingBan.caseNumber)}
              className="w-full min-h-[38px] rounded-xl bg-red-700 hover:bg-red-600 text-white px-3 py-2 text-[11px] font-extrabold cursor-pointer shadow-xs transition-colors"
            >
              🗑️ Anuluj sądowy zakaz i sprawę (Przywróć Kat. B i auto)
            </button>
          </div>
        )}

        {(save.instagram?.osintNotes?.length ?? 0) > 0 && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 space-y-1.5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase text-amber-900">
                👁️ Notatka OSINT · Wydział Cyberprzestępczości (Instagram)
              </span>
              <span className="font-mono text-[10px] font-bold text-amber-900 tabular-nums">
                {save.instagram?.policeSurveillanceLevel || 0}%
              </span>
            </div>
            <ul className="space-y-0.5 text-[10px] text-amber-900 leading-snug list-disc pl-4">
              {(save.instagram?.osintNotes || []).slice(0, 3).map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-800">
            {errorMsg}
          </div>
        )}

        {/* Verdict / Ruling Confirmation Card */}
        {lastOutcome && (
          <div
            className={`rounded-2xl border p-3.5 shadow-xs space-y-2 ${
              lastOutcome.kind === 'acquitted'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                : lastOutcome.kind === 'fine_only'
                  ? 'border-sky-300 bg-sky-50 text-sky-950'
                  : lastOutcome.kind === 'suspended'
                    ? 'border-amber-300 bg-amber-50 text-amber-950'
                    : lastOutcome.kind === 'under_review'
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-950'
                      : 'border-rose-300 bg-rose-50 text-rose-950'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider opacity-80">
                  Sentencja · Sygn. akt: {lastOutcome.caseNumber}
                </p>
                <p className="text-xs font-extrabold leading-snug">{lastOutcome.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setLastOutcome(null)}
                className="rounded-lg border border-current/20 px-2 py-1 text-[10px] font-bold cursor-pointer hover:bg-black/5 shrink-0"
              >
                OK
              </button>
            </div>
            <p className="text-[11px] leading-relaxed">{lastOutcome.summary}</p>
            {lastOutcome.judgeName && (
              <div className="rounded-lg bg-white/70 border border-current/15 px-2.5 py-1.5 text-[10px]">
                <span className="font-bold">Skład orzekający:</span> {lastOutcome.judgeName}
                {lastOutcome.judgeStyleLabel && (
                  <span className="ml-1 opacity-85">({lastOutcome.judgeStyleLabel})</span>
                )}
              </div>
            )}
            {lastOutcome.mitigatingFactors && lastOutcome.mitigatingFactors.length > 0 && (
              <div className="text-[10px] space-y-0.5">
                <p className="font-bold opacity-85">Okoliczności łagodzące wzięte pod uwagę:</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  {lastOutcome.mitigatingFactors.slice(0, 4).map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
            {lastOutcome.aggravatingFactors && lastOutcome.aggravatingFactors.length > 0 && (
              <div className="text-[10px] space-y-0.5">
                <p className="font-bold opacity-85">Okoliczności obciążające:</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  {lastOutcome.aggravatingFactors.slice(0, 4).map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            )}
            {lastOutcome.suspendedLabel && (
              <p className="text-[10px] font-bold bg-white/70 border border-amber-200 rounded-lg px-2.5 py-1.5">
                Okres próby: {lastOutcome.suspendedLabel}
              </p>
            )}
            <div className="flex items-center justify-between pt-1 border-t border-current/15 text-[10px] font-semibold">
              <span>Wpis zsynchronizowany z Rejestrem i mObywatelem</span>
              <button
                type="button"
                onClick={() => {
                  setLastOutcome(null);
                  setActiveTab('rulings');
                }}
                className="underline font-bold cursor-pointer"
              >
                Zobacz orzeczenia →
              </button>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 1: SPRAWY W TOKU */}
        {/* ============================================================ */}
        {activeTab === 'pending' && (
          <>
            {pendingCases.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center space-y-2.5 shadow-xs">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 mx-auto border border-emerald-200">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-extrabold text-slate-900">
                    Brak aktywnych procesów w toku
                  </p>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Sąd Rejonowy nie prowadzi obecnie żadnego postępowania wymagającego Twojego stanowiska.
                  </p>
                </div>
                {suspendedSentences.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('rulings')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-[11px] font-bold text-amber-900 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    Masz aktywny wyrok w zawieszeniu ({suspendedSentences.length})
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {/* Multiple Case Selector Pills (only if > 1 case) */}
                {pendingCases.length > 1 && (
                  <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                    {pendingCases.map((c) => {
                      const isSel = activeCase?.id === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setSelectedCaseId(c.id);
                            setSelectedPlea(null);
                            setErrorMsg(null);
                          }}
                          className={`rounded-xl border px-2.5 py-1.5 text-[10px] font-mono font-bold whitespace-nowrap cursor-pointer ${
                            isSel
                              ? 'border-[#0d1b3e] bg-[#0d1b3e] text-[#fde047]'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          {c.caseNumber}
                        </button>
                      );
                    })}
                  </div>
                )}

                {activeCase && (
                  <>
                    {/* Case Dossier Header & Indictment */}
                    <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-3.5 space-y-3">
                      <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                        <div className="space-y-0.5 min-w-0">
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-extrabold text-[#0d1b3e] bg-[#eab308]/20 border border-[#eab308]/50 px-2 py-0.5 rounded tabular-nums">
                            <FileText className="w-3 h-3 text-[#b8922a]" />
                            Sygn. akt: {activeCase.caseNumber}
                          </span>
                          <p className="text-[10px] text-slate-500 pt-1">
                            Wpłynęło: {formatShortDatePL(activeCase.filedDate)} · Wydział Karny
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                              activeCase.status === 'under_review'
                                ? 'bg-indigo-100 text-indigo-800'
                                : 'bg-rose-100 text-[#dc143c]'
                            }`}
                          >
                            {activeCase.status === 'under_review'
                              ? 'Analiza dowodów'
                              : 'Oczekuje na decyzję'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleClearJudicialBanAndCase(activeCase.caseNumber)}
                            className="rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 px-2 py-1 text-[10px] font-extrabold text-rose-700 cursor-pointer transition-colors"
                          >
                            🗑️ Usuń sprawę i zakaz
                          </button>
                        </div>
                      </div>

                      {/* Assigned Judge & Ruling Style */}
                      {activeJudge && (
                        <div className="rounded-xl bg-[#0d1b3e]/5 border border-[#0d1b3e]/15 p-2.5 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-extrabold text-[#0d1b3e] flex items-center gap-1">
                              <Gavel className="w-3 h-3 text-[#b8922a]" />
                              {activeJudge.name}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase ${getJudgeStyleBadgeClass(activeJudge.style)}`}
                            >
                              Styl: {activeJudge.styleLabel.split(' ')[0]}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-600 leading-snug">
                            {activeJudge.description}
                          </p>
                          {activeCase.prosecutorName && (
                            <p className="text-[9.5px] text-slate-500">
                              Oskarżyciel: <strong className="text-slate-700">{activeCase.prosecutorName}</strong>
                            </p>
                          )}
                        </div>
                      )}

                      {/* Charges List */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            Akt oskarżenia i zarzuty
                          </p>
                          {activeCase.proceedingStatus && (
                            <span className="rounded bg-purple-100 border border-purple-300 px-1.5 py-0.5 text-[9px] font-extrabold text-purple-900">
                              {CASE_PROCEEDING_STATUS_INFO[activeCase.proceedingStatus]?.shortLabel ?? activeCase.proceedingStatus}
                            </span>
                          )}
                        </div>
                        <ul className="space-y-1">
                          {activeCase.charges.map((ch, idx) => (
                            <li
                              key={idx}
                              className="rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-2 text-xs font-bold text-slate-900 leading-snug"
                            >
                              {ch}
                            </li>
                          ))}
                        </ul>
                        <p className="text-[11px] text-slate-600 leading-snug">
                          {activeCase.summary}
                        </p>
                      </div>

                      {/* Evidence & KRK Status */}
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-2 text-[11px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-700">Dowody w aktach policji</span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
                              activeCase.evidenceStrength === 'strong'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {activeCase.evidenceStrength === 'strong'
                              ? 'Dowody twarde'
                              : 'Dowody poszlakowe'}
                          </span>
                        </div>
                        <ul className="space-y-0.5 text-[10px] text-slate-600 list-disc pl-4">
                          {activeCase.evidenceItems.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>

                        {(activeCase.policeEvidencePhotos?.length ||
                          activeCase.policeBreathReadings?.length ||
                          activeCase.policeDrugSummary) && (
                          <div className="rounded-lg border border-sky-200 bg-sky-50/80 p-2 space-y-1.5 text-[10px]">
                            <p className="font-extrabold text-sky-950 uppercase tracking-wide">
                              📸 Materiał dowodowy Policji
                            </p>
                            {activeCase.policeEvidencePhotos && activeCase.policeEvidencePhotos.length > 0 && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {activeCase.policeEvidencePhotos.map((ph, idx) => (
                                  <div
                                    key={ph.id}
                                    className="rounded border border-sky-200 bg-white px-2 py-1 font-mono text-[9.5px] text-slate-800"
                                  >
                                    <div className="flex items-center justify-between font-bold">
                                      <span>FOTORADAR #{idx + 1}</span>
                                      <span className={ph.unreadable ? 'text-amber-700' : 'text-rose-700'}>
                                        {ph.measuredSpeedKmh}/{ph.limitKmh} km/h
                                      </span>
                                    </div>
                                    <div className="text-slate-600">
                                      Tablica: {ph.unreadable ? 'NIECZYTELNA' : ph.plateNumber}
                                    </div>
                                    <div className="text-slate-500">
                                      {ph.dateStr} {ph.timeStr} · {ph.locationLabel}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                            {activeCase.policeBreathReadings && activeCase.policeBreathReadings.length > 0 && (
                              <div className="rounded border border-amber-200 bg-amber-50 px-2 py-1 font-mono text-[9.5px] text-amber-950">
                                AlcoSensor: {activeCase.policeBreathReadings.join(' · ')}
                              </div>
                            )}
                            {activeCase.policeDrugSummary && (
                              <div className="rounded border border-indigo-200 bg-indigo-50 px-2 py-1 font-mono text-[9.5px] text-indigo-950">
                                WipeAlyser: {activeCase.policeDrugSummary}
                              </div>
                            )}
                          </div>
                        )}

                        <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between gap-2 text-[10px]">
                          <span className="text-slate-500">Grożący wymiar kary z akt:</span>
                          <span className="font-mono font-extrabold text-rose-700">
                            {formatPrisonDurationDaysPL(activeCase.basePrisonDays)}
                          </span>
                        </div>

                        <div className="pt-1 border-t border-slate-200 flex items-center justify-between gap-2 text-[10px]">
                          <span className="text-slate-500">Status KRK (mObywatel):</span>
                          <span
                            className={`font-bold ${
                              hasConviction ? 'text-rose-700' : 'text-emerald-700'
                            }`}
                          >
                            {hasConviction
                              ? `Karany (${convictionCount} wyrok${convictionCount === 1 ? '' : 'i'})`
                              : 'Niekarany (pierwszy raz)'}
                          </span>
                        </div>

                        {activeCase.voluntarySurrender && (
                          <div className="rounded-lg bg-emerald-50 border border-emerald-300 px-2.5 py-1.5 text-[10px] font-bold text-emerald-800">
                            ✅ Okoliczność łagodząca: Podejrzany stawił się dobrowolnie na komendzie w celu złożenia wyjaśnień (+35% do ugody)
                          </div>
                        )}

                        {activeCase.lawyerHired && (
                          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-1 text-[10px] font-bold text-emerald-800">
                            ⚖️ Adwokat uczestniczy w sprawie — dodatkowa redukcja kary
                          </div>
                        )}

                        {activeCase.severity === 'drug_possession_small' && (
                          <div className="rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-1.5 text-[10px] font-semibold text-sky-900">
                            ℹ️ Niewielka ilość (≤ 2g) — przy czystej kartotece i przyznaniu się ze skruchą wysoka szansa na zamianę więzienia na grzywnę lub wyrok w zawieszeniu.
                          </div>
                        )}

                        {activeCase.severity === 'drug_possession_large' && (
                          <div className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-[10px] font-bold text-rose-800">
                            🚨 Znaczna ilość (&gt; 2g) — twarde dowody z przeszukania i wysokie ryzyko kary bezwzględnego więzienia!
                          </div>
                        )}
                      </div>

                      {suspendedSentences.length > 0 && (
                        <div className="rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-[10px] font-semibold text-amber-900 flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <span>
                            Uwaga: masz aktywny wyrok w zawieszeniu. Nowe skazanie na więzienie automatycznie odwiesi karę!
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Case Status: UNDER REVIEW (2–5 days from Option 2) */}
                    {activeCase.status === 'under_review' ? (
                      <div className="rounded-2xl bg-white border border-indigo-200 shadow-xs p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-indigo-950 flex items-center gap-1.5">
                            <Gavel className="w-4 h-4 text-indigo-600" />
                            Postępowanie dowodowe w toku
                          </span>
                          <span className="font-mono text-xs font-bold text-indigo-700 tabular-nums">
                            {formatLegalRemainingTime(activeCase.reviewRemainingMinutes || 0)}
                          </span>
                        </div>

                        <div className="h-2 w-full rounded-full bg-indigo-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                            style={{
                              width: `${Math.max(
                                6,
                                Math.min(
                                  100,
                                  Math.round(
                                    (((activeCase.reviewTotalMinutes || 1) -
                                      (activeCase.reviewRemainingMinutes || 0)) /
                                      Math.max(1, activeCase.reviewTotalMinutes || 1)) *
                                      100
                                  )
                                )
                              )}%`,
                            }}
                          />
                        </div>

                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          Wybrałeś stanowisko <strong>„Nie przyznaję się do winy”</strong>. Sąd weryfikuje zapisy z monitoringu, wyniki alkomatu oraz zeznania patrolu.
                        </p>

                        {onAdvanceTime && (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => onAdvanceTime(1, 'Rozprawa w mSĄD (+1 dzień)')}
                              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0d1b3e] hover:bg-[#162957] px-3 py-2 text-xs font-bold text-[#fde047] cursor-pointer"
                            >
                              <FastForward className="w-3.5 h-3.5" />
                              Odczekaj +1 dzień
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdvanceTime(3, 'Rozprawa w mSĄD (+3 dni)')}
                              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 px-3 py-2 text-xs font-bold text-indigo-900 cursor-pointer"
                            >
                              <FastForward className="w-3.5 h-3.5" />
                              Odczekaj +3 dni
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Case Status: AWAITING PLEA (Full RP Procedural Defense) */
                      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-3.5 space-y-3">
                        <div>
                          <p className="text-xs font-extrabold text-slate-900">
                            Stanowisko procesowe i obrona przed sądem
                          </p>
                          <p className="text-[10px] text-slate-500 leading-snug">
                            Samo przyznanie się lub zaprzeczenie nie przesądza o wyroku — sąd waży dowody, świadków, kartotekę, szkodę oraz styl orzekania sędziego.
                          </p>
                        </div>

                        <div className="space-y-2">
                          {/* Option 1: Przyznaję się */}
                          <button
                            type="button"
                            onClick={() => setSelectedPlea('guilty')}
                            className={`w-full min-h-[48px] rounded-xl border p-3 text-left transition-colors cursor-pointer space-y-1 ${
                              selectedPlea === 'guilty'
                                ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-500/40'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-slate-900">
                                ✅ Przyznaję się do winy
                              </span>
                              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800">
                                Okoliczność łagodząca
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-600 leading-snug">
                              Współpraca procesowa może umiarkowanie obniżyć wymiar kary, ale o wyroku decydują też dowody, szkoda, KRK i skład sądu.
                            </p>
                          </button>

                          {/* Option 2: Własna wersja wydarzeń */}
                          <button
                            type="button"
                            onClick={() => setSelectedPlea('own_version')}
                            className={`w-full min-h-[48px] rounded-xl border p-3 text-left transition-colors cursor-pointer space-y-1 ${
                              selectedPlea === 'own_version'
                                ? 'border-amber-600 bg-amber-50 ring-1 ring-amber-500/40'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-slate-900">
                                🗣️ Przedstawiam własną wersję wydarzeń
                              </span>
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                                Postępowanie dowodowe
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-600 leading-snug">
                              Złóż szczegółowe wyjaśnienia, wskaż świadków i dowody odciążające — sąd zbada Twoją linię obrony na rozprawie.
                            </p>
                          </button>

                          {/* Option 3: Nie przyznaję się */}
                          <button
                            type="button"
                            onClick={() => setSelectedPlea('not_guilty')}
                            className={`w-full min-h-[48px] rounded-xl border p-3 text-left transition-colors cursor-pointer space-y-1 ${
                              selectedPlea === 'not_guilty'
                                ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-500/40'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-slate-900">
                                ❌ Nie przyznaję się do winy
                              </span>
                              <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[9px] font-bold text-indigo-800">
                                Proces +2–5 dni
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-600 leading-snug">
                              Sąd przeprowadzi pełne postępowanie dowodowe. Samo zaprzeczenie nie wystarcza przy twardych dowodach — dodaj świadków lub dowody obrony.
                            </p>
                          </button>

                          {/* Option 4: Nie składam wyjaśnień */}
                          <button
                            type="button"
                            onClick={() => setSelectedPlea('refuse_testimony')}
                            className={`w-full min-h-[48px] rounded-xl border p-3 text-left transition-colors cursor-pointer space-y-1 ${
                              selectedPlea === 'refuse_testimony'
                                ? 'border-slate-800 bg-slate-100 ring-1 ring-slate-600/30'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-slate-900">
                                🤐 Odmowa składania wyjaśnień (art. 175 § 1 KPK)
                              </span>
                              <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[9px] font-bold text-slate-700">
                                Prawo do milczenia
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-600 leading-snug">
                              Skorzystanie z prawa do milczenia nie może być okolicznością obciążającą — sąd orzeknie na podstawie zgromadzonych dowodów.
                            </p>
                          </button>
                        </div>

                        {/* Own version text input */}
                        {selectedPlea === 'own_version' && (
                          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-1.5">
                            <label className="block text-[11px] font-extrabold text-amber-950">
                              Treść Twoich wyjaśnień do protokołu rozprawy:
                            </label>
                            <textarea
                              value={ownVersionText}
                              onChange={(e) => setOwnVersionText(e.target.value)}
                              rows={3}
                              placeholder="Opisz przebieg zdarzeń ze swojej perspektywy, wskaż okoliczności wyłączające winę lub zmniejszające jej stopień..."
                              className="w-full rounded-lg border border-amber-300 bg-white px-2.5 py-2 text-[11px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                            />
                          </div>
                        )}

                        {/* Witnesses & Defense Evidence & Defense Counsel */}
                        {selectedPlea && (
                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-3">
                            {/* Witnesses */}
                            <div className="space-y-1.5">
                              <p className="text-[10.5px] font-extrabold text-slate-800">
                                👥 Wskazanie świadków obrony (opcjonalnie):
                              </p>
                              <div className="flex flex-wrap gap-1">
                                {DEFENSE_WITNESS_PRESETS.map((w) => {
                                  const active = indicatedWitnesses.includes(w);
                                  return (
                                    <button
                                      key={w}
                                      type="button"
                                      onClick={() => toggleWitness(w)}
                                      className={`rounded-lg border px-2 py-1 text-[10px] font-semibold cursor-pointer transition-colors ${
                                        active
                                          ? 'border-[#0d1b3e] bg-[#0d1b3e] text-[#fde047]'
                                          : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                                      }`}
                                    >
                                      {active ? '✓ ' : '+ '}
                                      {w}
                                    </button>
                                  );
                                })}
                              </div>
                              <input
                                type="text"
                                value={customWitness}
                                onChange={(e) => setCustomWitness(e.target.value)}
                                placeholder="Lub wpisz własnego świadka (np. imię, rola)..."
                                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[10.5px] text-slate-900 placeholder:text-slate-400"
                              />
                            </div>

                            {/* Defense Evidence */}
                            <div className="space-y-1.5">
                              <p className="text-[10.5px] font-extrabold text-slate-800">
                                📎 Przedstawienie dowodów odciążających (opcjonalnie):
                              </p>
                              <div className="flex flex-wrap gap-1">
                                {DEFENSE_EVIDENCE_PRESETS.map((ev) => {
                                  const active = presentedEvidence.includes(ev);
                                  return (
                                    <button
                                      key={ev}
                                      type="button"
                                      onClick={() => toggleEvidence(ev)}
                                      className={`rounded-lg border px-2 py-1 text-[10px] font-semibold cursor-pointer transition-colors ${
                                        active
                                          ? 'border-[#0d1b3e] bg-[#0d1b3e] text-[#fde047]'
                                          : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                                      }`}
                                    >
                                      {active ? '✓ ' : '+ '}
                                      {ev}
                                    </button>
                                  );
                                })}
                              </div>
                              <input
                                type="text"
                                value={customEvidence}
                                onChange={(e) => setCustomEvidence(e.target.value)}
                                placeholder="Lub opisz własny dowód (np. nagranie z kamerki, przelew)..."
                                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[10.5px] text-slate-900 placeholder:text-slate-400"
                              />
                            </div>

                            {/* Hire Defense Counsel */}
                            {!activeCase.lawyerHired && (
                              <label className="flex items-start gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 p-2.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={hireLawyerInCourt}
                                  disabled={totalFunds < 4500}
                                  onChange={(e) => setHireLawyerInCourt(e.target.checked)}
                                  className="mt-0.5 accent-[#0d1b3e]"
                                />
                                <div className="text-[10.5px] leading-snug">
                                  <span className="font-extrabold text-indigo-950 flex items-center gap-1">
                                    <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                                    Ustanów profesjonalnego obrońcę (Adwokat — 4 500 zł)
                                  </span>
                                  <span className="text-indigo-800 block mt-0.5">
                                    {totalFunds >= 4500
                                      ? 'Obrońca składa wnioski dowodowe i realnie obniża ryzyko skazania oraz wymiar kary.'
                                      : `Za mało środków (masz ${formatPLN(totalFunds)}).`}
                                  </span>
                                </div>
                              </label>
                            )}
                          </div>
                        )}

                        {/* Secondary Picker: Emotional Stance (Reduced Auxiliary Weight) */}
                        {(selectedPlea === 'guilty' || selectedPlea === 'own_version') && (
                          <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-[11px] font-extrabold text-slate-800">
                                Postawa na sali rozpraw (czynnik pomocniczy):
                              </p>
                              <span className="text-[9px] font-bold text-slate-500">
                                Niewielka waga
                              </span>
                            </div>

                            <div className="space-y-1.5">
                              {STANCE_OPTIONS.map((st) => {
                                const isPicked = selectedStance === st.id;
                                return (
                                  <button
                                    key={st.id}
                                    type="button"
                                    onClick={() => setSelectedStance(st.id)}
                                    className={`w-full min-h-[42px] rounded-xl border p-2 text-left transition-colors cursor-pointer ${
                                      isPicked
                                        ? 'border-[#0d1b3e] bg-white ring-1 ring-[#0d1b3e]'
                                        : 'border-slate-200 bg-white/80 hover:bg-white'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[11px] font-bold text-slate-900">
                                        {st.emoji} {st.label}
                                      </span>
                                      <span className="text-[9px] font-bold text-slate-600 whitespace-nowrap">
                                        {st.badge}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                                      {st.desc}
                                    </p>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Final Submit Action */}
                        {selectedPlea && (
                          <button
                            type="button"
                            onClick={handleSubmitPlea}
                            className="w-full min-h-[46px] rounded-xl bg-[#0d1b3e] hover:bg-[#162957] text-[#fde047] font-display text-xs font-extrabold tracking-wide shadow-sm cursor-pointer flex items-center justify-center gap-2 transition-colors"
                          >
                            <Gavel className="w-4 h-4" />
                            {selectedPlea === 'not_guilty' || selectedPlea === 'own_version'
                              ? 'Złóż stanowisko i przekaż do postępowania dowodowego'
                              : 'Złóż oświadczenie i wysłuchaj wyroku'}
                          </button>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </>
        )}

        {/* ============================================================ */}
        {/* TAB 2: REJESTR SPRAW, ŚRODKI ZAPOBIEGAWCZE I DOZÓR SDE */}
        {/* ============================================================ */}
        {activeTab === 'registry' && (
          <div className="space-y-3">
            {/* Active Electronic Monitoring (Bransoletka SDE) */}
            {activeSde && (
              <div
                className={`rounded-2xl border p-3.5 space-y-2 shadow-xs ${
                  activeSde.active
                    ? 'border-cyan-400 bg-cyan-50 text-cyan-950'
                    : 'border-slate-300 bg-slate-100 text-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold flex items-center gap-1.5">
                    <Radio className="w-4 h-4 text-cyan-600" />
                    Dozór Elektroniczny (Bransoletka SDE)
                  </span>
                  <span className="font-mono text-[10px] font-bold rounded px-2 py-0.5 bg-white border border-cyan-300">
                    {activeSde.active ? formatLegalRemainingTime(activeSde.remainingMinutes) : 'Zakończony / Uchylony'}
                  </span>
                </div>
                <p className="text-[11px] leading-snug">
                  Harmonogram: <strong>{activeSde.scheduleLabel}</strong>
                </p>
                <p className="text-[10px] text-slate-600">
                  Miejsce pobytu: {activeSde.residenceLabel} · Naruszenia: <strong>{activeSde.violationsCount}/2</strong>
                </p>
                {activeSde.violations.length > 0 && (
                  <div className="space-y-1 pt-1 border-t border-cyan-200">
                    <p className="text-[10px] font-bold text-rose-700">Rejestr naruszeń dozoru SDE:</p>
                    {activeSde.violations.slice(0, 4).map((viol) => (
                      <p key={viol.id} className="text-[10px] text-rose-800 bg-rose-50 border border-rose-200 rounded px-2 py-1">
                        {viol.date} {viol.timeLabel} — {viol.description} ({viol.consequence === 'revoked_to_prison' ? 'Uchylono SDE' : 'Powiadomiono sąd'})
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Active Preventive Measures (Środki zapobiegawcze) */}
            {preventiveMeasures.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-800 px-0.5">
                  Aktywne środki zapobiegawcze ({preventiveMeasures.length})
                </p>
                {preventiveMeasures.map((pm) => (
                  <div
                    key={pm.id}
                    className="rounded-xl bg-indigo-50 border border-indigo-200 p-3 space-y-1 text-[11px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold text-indigo-900">
                        {pm.caseNumber}
                      </span>
                      <span className="text-[10px] text-indigo-700">Od: {formatShortDatePL(pm.appliedDate)}</span>
                    </div>
                    <p className="text-[10.5px] font-bold text-indigo-950">
                      {pm.measures
                        .map((m) =>
                          m === 'dozor_policji'
                            ? 'Dozór Policji'
                            : m === 'zakaz_opuszczania_kraju'
                              ? 'Zakaz opuszczania kraju'
                              : m === 'poreczenie_majatkowe'
                                ? `Poręczenie majątkowe${pm.bailAmountPaid ? ` (${formatPLN(pm.bailAmountPaid)})` : ''}`
                                : 'Tymczasowe aresztowanie'
                        )
                        .join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Full Persistent Case Registry (All 8 Statuses) */}
            <div className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-0.5">
                Rejestr postępowań: Policja → Prokuratura → Sąd ({caseRegistry.length})
              </p>

              {caseRegistry.length === 0 ? (
                <div className="rounded-2xl bg-white border border-slate-200 p-5 text-center space-y-1.5">
                  <FolderOpen className="w-7 h-7 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-800">Rejestr spraw jest pusty</p>
                  <p className="text-[11px] text-slate-500">
                    Tutaj zapisywana jest pełna historia postępowań (Niewykryta, W trakcie dochodzenia, Podejrzany, Zatrzymany, Oskarżony, Winny, Niewinny, Umorzona).
                  </p>
                </div>
              ) : (
                caseRegistry.map((entry) => {
                  const stInfo = CASE_PROCEEDING_STATUS_INFO[entry.proceedingStatus];
                  return (
                    <div
                      key={entry.id}
                      className="rounded-2xl bg-white border border-slate-200 p-3 space-y-2 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] font-bold text-[#0d1b3e] bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                            {entry.caseNumber}
                          </span>
                          <p className="text-xs font-extrabold text-slate-900 mt-1 leading-snug">
                            {entry.title}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full border border-slate-300 bg-slate-900 text-white px-2 py-0.5 text-[9px] font-extrabold uppercase">
                          {stInfo?.shortLabel ?? entry.proceedingStatus}
                        </span>
                      </div>

                      <p className="text-[10px] text-slate-500 leading-snug">
                        {stInfo?.description}
                      </p>

                      <div className="flex flex-wrap gap-1.5 text-[9.5px] font-semibold">
                        <span
                          className={`rounded px-1.5 py-0.5 border ${
                            entry.perpetratorKnown
                              ? 'bg-amber-50 border-amber-200 text-amber-800'
                              : 'bg-slate-100 border-slate-200 text-slate-600'
                          }`}
                        >
                          {entry.perpetratorKnown ? 'Sprawca ustalony' : 'Sprawca nieznany (NN)'}
                        </span>
                        {entry.protocolNumber && (
                          <span className="rounded px-1.5 py-0.5 bg-slate-100 border border-slate-200 text-slate-700 font-mono">
                            Protokół: {entry.protocolNumber}
                          </span>
                        )}
                        {entry.judgeName && (
                          <span className="rounded px-1.5 py-0.5 bg-sky-50 border border-sky-200 text-sky-800">
                            Sędzia: {entry.judgeName}
                          </span>
                        )}
                      </div>

                      {entry.timeline.length > 0 && (
                        <div className="pt-1.5 border-t border-slate-100 space-y-1">
                          {entry.timeline.slice(-3).map((step, i) => (
                            <div key={i} className="text-[10px] text-slate-600 leading-snug">
                              <span className="font-mono text-[9.5px] text-slate-400 mr-1">
                                {formatShortDatePL(step.date)}
                              </span>
                              <strong className="text-slate-800">{step.stage}:</strong> {step.detail}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: WYDANE ORZECZENIA I ZAWIESZENIA */}
        {/* ============================================================ */}
        {activeTab === 'rulings' && (
          <div className="space-y-3">
            {/* Active Suspended Sentences (Wyroki w zawieszeniu) */}
            {suspendedSentences.length > 0 && (
              <div className="space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800 px-0.5">
                  Aktywne wyroki w zawieszeniu (Okres próby)
                </p>
                {suspendedSentences.map((s) => {
                  const pct = Math.max(
                    4,
                    Math.min(
                      100,
                      Math.round(
                        ((s.probationTotalMinutes - s.probationRemainingMinutes) /
                          Math.max(1, s.probationTotalMinutes)) *
                          100
                      )
                    )
                  );
                  return (
                    <div
                      key={s.id}
                      className="rounded-2xl bg-amber-50 border border-amber-300 p-3.5 space-y-2 shadow-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-extrabold text-amber-900 bg-white border border-amber-200 px-2 py-0.5 rounded tabular-nums">
                          {s.caseNumber}
                        </span>
                        <span className="font-mono text-[10px] font-bold text-amber-900 tabular-nums">
                          Pozostało: {formatProbationRemainingTime(s.probationRemainingMinutes)}
                        </span>
                      </div>
                      <p className="text-xs font-extrabold text-slate-900 leading-snug">
                        Wyrok w zawieszeniu: {s.suspendedMonthsLabel}
                      </p>
                      <p className="text-[11px] text-slate-700">{s.reason}</p>
                      <div className="h-1.5 w-full rounded-full bg-amber-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-amber-600 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-[10px] font-semibold text-amber-900 flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        Nowe skazanie w okresie próby odwiesi +{formatPrisonDurationDaysPL(s.prisonDaysToServe)} odsiadki!
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Full Court Rulings History (Synced with mObywatel) */}
            <div className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-0.5">
                Historia orzeczeń sądowych (synchronizacja z mObywatelem)
              </p>

              {allVerdicts.length === 0 ? (
                <div className="rounded-2xl bg-white border border-slate-200 p-5 text-center space-y-1.5">
                  <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
                  <p className="text-xs font-bold text-slate-800">Brak wydanych orzeczeń</p>
                  <p className="text-[11px] text-slate-500">
                    Wszystkie wyroki, zawieszenia, grzywny i uniewinnienia z mSĄD pojawią się tutaj oraz w mObywatelu.
                  </p>
                </div>
              ) : (
                allVerdicts.map((v) => {
                  const badge = getOutcomeBadge(v.outcomeType, v.revoked);
                  return (
                    <div
                      key={v.id}
                      className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-1.5 shadow-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold text-[#0d1b3e] bg-slate-100 border border-slate-200 px-2 py-0.5 rounded tabular-nums">
                          {v.caseNumber}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-900 leading-snug">{v.reason}</p>
                      <p className="text-[10px] text-slate-500">
                        {v.courtName} · {formatShortDatePL(v.issuedDate)}
                      </p>
                      {v.appealNote && (
                        <p className="text-[10px] font-semibold text-sky-700 bg-sky-50 border border-sky-200 rounded-lg px-2 py-1">
                          {v.appealNote}
                        </p>
                      )}
                      {v.probationLabel && (
                        <p className="text-[10px] font-semibold text-amber-800">
                          {v.probationLabel}
                        </p>
                      )}
                      {v.defensePlea && (
                        <p className="text-[10px] text-slate-500">
                          Stanowisko:{' '}
                          <strong className="text-slate-700">
                            {v.defensePlea === 'guilty'
                              ? `Przyznanie do winy${v.emotionalStance ? ` (${getStanceLabel(v.emotionalStance)})` : ''}`
                              : v.defensePlea === 'own_version'
                                ? 'Własna wersja wydarzeń'
                                : v.defensePlea === 'not_guilty'
                                  ? 'Nie przyznaję się do winy'
                                  : 'Odmowa składania wyjaśnień'}
                          </strong>
                        </p>
                      )}
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px]">
                        <span
                          className={
                            v.outcomeType === 'parole'
                              ? 'font-bold text-teal-700'
                              : v.isConviction
                                ? 'font-bold text-rose-700'
                                : 'font-bold text-emerald-700'
                          }
                        >
                          {v.isConviction
                            ? v.outcomeType === 'parole'
                              ? 'Warunkowe zwolnienie (odbyty warunkowo) · Wpis w KRK'
                              : v.outcomeType === 'suspended'
                                ? v.revoked
                                  ? `Kara odwieszona (${formatPrisonDurationDaysPL(v.prisonDays)})`
                                  : `Kara w zawieszeniu (${formatPrisonDurationDaysPL(v.prisonDays)}) · Wpis w KRK`
                                : `Wyrok: ${formatPrisonDurationDaysPL(v.prisonDays)} więzienia · Wpis w KRK`
                            : v.fineAmount
                              ? `Grzywna ${formatPLN(v.fineAmount)} · Brak wpisu KRK`
                              : 'Czysta kartoteka KRK'}
                        </span>
                        {v.fineAmount && v.isConviction && (
                          <span className="font-mono font-bold text-amber-700">
                            +{formatPLN(v.fineAmount)}
                          </span>
                        )}
                      </div>
                      <div className="pt-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleClearJudicialBanAndCase(v.caseNumber)}
                          className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 px-2.5 py-1 text-[10px] font-bold text-slate-600 cursor-pointer transition-colors"
                        >
                          🗑️ Anuluj wyrok i zakaz ({v.caseNumber})
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
