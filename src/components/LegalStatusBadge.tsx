import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Camera,
  CheckCircle2,
  Gavel,
  Landmark,
  Lock,
  Scale,
  ShieldCheck,
  Siren,
  X,
} from 'lucide-react';
import { formatPLN, formatShortDatePL } from '../game/catalog';
import {
  formatLegalRemainingTime,
  formatProbationRemainingTime,
  getActiveDrivingBan,
  getCriminalConvictionCount,
  getLegalState,
  getPendingCourtCases,
  getSuspendedSentences,
  getUnpaidCourtFines,
  hireDefenseLawyer,
  payCourtFine,
} from '../game/engine';
import { returnFromPrisonPass } from '../game/justiceSystem';
import { LegalStatus, SaveGame } from '../game/types';

interface LegalStatusBadgeProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onAdvanceTime: (days: number, label: string) => void;
  onOpenMSad?: () => void;
  variant?: 'pill' | 'banner';
}

const STATUS_STYLE: Record<
  LegalStatus,
  {
    pill: string;
    dot: string;
    heading: string;
    accentText: string;
  }
> = {
  NIEPOSZUKIWANY: {
    pill: 'bg-emerald-500/15 dark:bg-[#13352c] text-emerald-700 dark:text-emerald-400 border border-emerald-500/35 dark:border-emerald-500/45 hover:bg-emerald-500/25 dark:hover:bg-[#184337]',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
    heading: 'Status prawny: Nieposzukiwany',
    accentText: 'text-emerald-700 dark:text-emerald-400',
  },
  GRZYWNA_DO_ZAPLATY: {
    pill: 'bg-amber-400/20 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/45 hover:bg-amber-400/30',
    dot: 'bg-amber-500 dark:bg-amber-400',
    heading: 'Status prawny: Grzywna do zapłaty',
    accentText: 'text-amber-700 dark:text-amber-300',
  },
  PODEJRZANY: {
    pill: 'bg-yellow-500/15 text-amber-700 dark:text-yellow-400 border border-amber-500/35 dark:border-yellow-500/30 hover:bg-yellow-500/25',
    dot: 'bg-amber-500 dark:bg-yellow-400',
    heading: 'Status prawny: Podejrzany',
    accentText: 'text-amber-700 dark:text-yellow-400',
  },
  POSZUKIWANY: {
    pill: 'bg-orange-500/15 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400 border border-orange-500/40 hover:bg-orange-500/25',
    dot: 'bg-orange-500 dark:bg-orange-400',
    heading: 'Status prawny: Poszukiwany',
    accentText: 'text-orange-700 dark:text-orange-400',
  },
  SKAZANY: {
    pill: 'bg-red-500/15 dark:bg-red-500/20 text-red-700 dark:text-red-400 border border-red-500/40 hover:bg-red-500/25',
    dot: 'bg-red-500 dark:bg-red-400',
    heading: 'Status prawny: Skazany (Więzienie)',
    accentText: 'text-red-700 dark:text-red-400',
  },
};

export const LegalStatusBadge: React.FC<LegalStatusBadgeProps> = ({
  save,
  onUpdateSave,
  onAdvanceTime,
  onOpenMSad,
  variant = 'pill',
}) => {
  const [open, setOpen] = useState(false);
  const [popoverMsg, setPopoverMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [altFineTick, setAltFineTick] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const legal = getLegalState(save);
  const style = STATUS_STYLE[legal.status];
  const unpaidFines = getUnpaidCourtFines(save);
  const pendingCourtCases = getPendingCourtCases(save);
  const suspendedSentences = getSuspendedSentences(save);
  const activeDrivingBan = getActiveDrivingBan(save);
  const activeSde = legal.electronicMonitoringSde?.active ? legal.electronicMonitoringSde : null;
  const activePass = save.prison?.activePass?.status === 'active' ? save.prison.activePass : null;
  const activePreventiveMeasures = (legal.preventiveMeasures ?? []).filter((pm) => pm.active);
  const caseRegistryCount = (legal.caseRegistry ?? []).length;
  const bankBalance = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBalance = typeof save.cashBalance === 'number' ? save.cashBalance : 0;

  // Alternate every 3 seconds when convicted/wanted (orange <-> purple) or suspected (yellow <-> purple) with unpaid fines
  const hasDualFineStatus =
    unpaidFines.length > 0 &&
    (legal.status === 'SKAZANY' ||
      legal.status === 'POSZUKIWANY' ||
      legal.status === 'PODEJRZANY');

  useEffect(() => {
    if (!hasDualFineStatus) {
      setAltFineTick(false);
      return;
    }
    const timer = window.setInterval(() => {
      setAltFineTick((prev) => !prev);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [hasDualFineStatus]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const handlePayFine = (fineId: string, source: 'bank' | 'cash') => {
    const res = payCourtFine(save, fineId, source);
    if (res.error) {
      setPopoverMsg({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setPopoverMsg({ ok: true, text: res.message || 'Opłacono grzywnę.' });
  };

  const inv = legal.activeInvestigation;
  const invProgressPct = inv
    ? Math.max(4, Math.min(100, Math.round(((inv.totalMinutes - inv.remainingMinutes) / inv.totalMinutes) * 100)))
    : 0;

  const prison = legal.prisonSentence;
  const pretrial = legal.pretrialDetention;
  const prisonProgressPct = prison
    ? Math.max(
        3,
        Math.min(100, Math.round(((prison.totalMinutes - prison.remainingMinutes) / prison.totalMinutes) * 100))
      )
    : 0;
  const pretrialProgressPct = pretrial
    ? Math.max(
        3,
        Math.min(100, Math.round(((pretrial.totalMinutes - pretrial.remainingMinutes) / pretrial.totalMinutes) * 100))
      )
    : 0;

  const handleHireLawyer = (source: 'bank' | 'cash') => {
    const res = hireDefenseLawyer(save, source);
    if (res.error) {
      setPopoverMsg({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setPopoverMsg({ ok: true, text: res.message || 'Wynajęto Adwokata.' });
  };

  // Compute active visual pill style & label (supports purple GRZYWNA DO ZAPŁATY & 3s alternating orange/yellow)
  const pillStyle =
    legal.status === 'GRZYWNA_DO_ZAPLATY'
      ? STATUS_STYLE.GRZYWNA_DO_ZAPLATY
      : hasDualFineStatus
        ? altFineTick
          ? STATUS_STYLE.GRZYWNA_DO_ZAPLATY
          : legal.status === 'SKAZANY' || legal.status === 'POSZUKIWANY'
            ? STATUS_STYLE.POSZUKIWANY
            : STATUS_STYLE.PODEJRZANY
        : style;

  const pillLabel =
    legal.status === 'GRZYWNA_DO_ZAPLATY' || (hasDualFineStatus && altFineTick)
      ? 'GRZYWNA DO ZAPŁATY'
      : activePass
        ? 'PRZEPUSTKA WIĘZIENNA'
        : activeSde
          ? 'DOZÓR SDE (BRANSOLETKA)'
          : legal.status === 'PODEJRZANY' && pendingCourtCases.some((c) => c.voluntarySurrender)
            ? 'DOZÓR POLICYJNY / OCZEKUJE NA SĄD'
            : legal.status;

  if (pillLabel === 'NIEPOSZUKIWANY') {
    return null;
  }

  const bannerDisplayLabel =
    pillLabel === 'POSZUKIWANY'
      ? 'Poszukiwany'
      : pillLabel === 'SKAZANY'
        ? 'Skazany'
        : pillLabel === 'PODEJRZANY'
          ? 'Podejrzany'
          : pillLabel === 'GRZYWNA DO ZAPŁATY'
            ? 'Grzywna do zapłaty'
            : pillLabel === 'PRZEPUSTKA WIĘZIENNA'
              ? 'Przepustka więzienna'
              : pillLabel === 'DOZÓR SDE (BRANSOLETKA)'
                ? 'Dozór SDE'
                : pillLabel === 'DOZÓR POLICYJNY / OCZEKUJE NA SĄD'
                  ? 'Dozór policyjny'
                  : pillLabel;

  const bannerBgClass =
    legal.status === 'GRZYWNA_DO_ZAPLATY' || (hasDualFineStatus && altFineTick)
      ? 'bg-purple-950/75 border-purple-500/40 hover:bg-purple-900/80'
      : legal.status === 'SKAZANY'
        ? 'bg-red-950/78 border-red-500/45 hover:bg-red-900/80'
        : legal.status === 'POSZUKIWANY'
          ? 'bg-orange-950/75 border-orange-500/45 hover:bg-orange-900/80'
          : 'bg-amber-950/75 border-amber-500/40 hover:bg-amber-900/80';

  const isBanner = variant === 'banner';

  return (
    <div
      ref={rootRef}
      className={isBanner ? 'relative w-full pointer-events-auto' : 'relative inline-flex items-center'}
    >
      {isBanner ? (
        <button
          type="button"
          onClick={() => {
            setOpen((v) => !v);
            setPopoverMsg(null);
          }}
          title="Kliknij, aby zobaczyć szczegóły sytuacji prawnej"
          className={`w-full flex items-center justify-center py-1 px-4 border-b backdrop-blur-sm text-sm font-medium tracking-wide text-white transition-colors duration-300 cursor-pointer ${bannerBgClass}`}
        >
          <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">{bannerDisplayLabel}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            setOpen((v) => !v);
            setPopoverMsg(null);
          }}
          title="Kliknij, aby zobaczyć szczegóły sytuacji prawnej"
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase whitespace-nowrap transition-colors duration-300 cursor-pointer ${pillStyle.pill}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full shrink-0 transition-colors duration-300 ${pillStyle.dot}`} />
          {pillLabel}
        </button>
      )}

      {open && (
        <div
          className={`absolute top-full mt-2 z-50 w-[min(92vw,356px)] rounded-xl border border-[#E2E8F0] dark:border-slate-700/80 bg-white dark:bg-slate-900/95 backdrop-blur p-4 text-left text-[#0F172A] dark:text-slate-100 shadow-2xl space-y-3.5 ${
            isBanner ? 'left-1/2 -translate-x-1/2' : 'left-0'
          }`}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2 border-b border-[#E2E8F0] dark:border-slate-800 pb-2.5">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-1.5">
                {legal.status === 'NIEPOSZUKIWANY' && (
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                )}
                {legal.status === 'GRZYWNA_DO_ZAPLATY' && (
                  <Gavel className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                )}
                {legal.status === 'PODEJRZANY' && (
                  <Camera className="w-4 h-4 text-amber-600 dark:text-yellow-400 shrink-0" />
                )}
                {legal.status === 'POSZUKIWANY' && (
                  <Siren className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
                )}
                {legal.status === 'SKAZANY' && (
                  <Lock className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                )}
                <p className={`text-xs font-bold ${style.accentText}`}>{style.heading}</p>
              </div>
              <p className="text-[11px] text-[#475569] dark:text-slate-400">
                Kartoteka KRK: <span className="font-mono text-[#0F172A] dark:text-slate-200">{getCriminalConvictionCount(save)}</span> ·
                Odsiadka łącznie: <span className="font-mono text-[#0F172A] dark:text-slate-200">{save.jailMonthsServed || 0} mies.</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md p-1 text-[#475569] dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#0F172A] dark:hover:text-white cursor-pointer shrink-0"
              aria-label="Zamknij szczegóły statusu"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {popoverMsg && (
            <div
              className={`rounded-lg border px-2.5 py-2 text-[11px] leading-snug ${
                popoverMsg.ok
                  ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200'
                  : 'border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200'
              }`}
            >
              {popoverMsg.text}
            </div>
          )}

          {/* 1. NIEPOSZUKIWANY */}
          {legal.status === 'NIEPOSZUKIWANY' && (
            <div className="space-y-1.5 text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
              <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Czysta sytuacja prawna</span>
              </div>
              <p className="text-[11px] text-[#475569] dark:text-slate-400">
                Jesteś na wolności. Policja nie prowadzi przeciwko Tobie żadnego postępowania, nie masz nakazów ani zaległych grzywien sądowych.
              </p>
            </div>
          )}

          {/* 1B. GRZYWNA DO ZAPŁATY (Na wolności, brak listu gończego do terminu spłaty) */}
          {legal.status === 'GRZYWNA_DO_ZAPLATY' && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 p-2.5 space-y-1 text-xs">
              <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-300 font-semibold">
                <Gavel className="w-3.5 h-3.5 shrink-0" />
                <span>Na wolności — grzywna do opłacenia w terminie</span>
              </div>
              <p className="text-[11px] text-amber-900/85 dark:text-amber-200/85 leading-snug">
                Nie jesteś ścigany listem gończym — patrole policji nie aresztują Cię za samo posiadanie grzywny, dopóki nie minie termin jej spłaty (14 dni). Po pełnej spłacie status wróci na zielony NIEPOSZUKIWANY; po przekroczeniu terminu zmieni się na POSZUKIWANY.
              </p>
            </div>
          )}

          {/* Active Judicial Driving Ban Warning */}
          {activeDrivingBan && (
            <div className="rounded-lg border border-red-500/45 bg-red-50 dark:bg-red-950/45 p-2.5 space-y-1 text-xs">
              <p className="font-bold text-red-700 dark:text-red-300 leading-snug">
                🚫 Sądowy zakaz prowadzenia pojazdów ({activeDrivingBan.caseNumber})
              </p>
              <p className="text-[11px] text-red-900/85 dark:text-red-200/90 leading-snug">
                Obowiązuje:{' '}
                <strong>
                  {activeDrivingBan.lifetime
                    ? 'DOŻYWOTNIO'
                    : `do ${formatShortDatePL(activeDrivingBan.untilDate || save.currentDate)} (${activeDrivingBan.months} mies.)`}
                </strong>
                . Złamanie zakazu i jazda po alkoholu skutkuje obowiązkowym więzieniem (6 mies. – 3 lata)!
              </p>
            </div>
          )}

          {/* Active mSĄD Court Cases */}
          {pendingCourtCases.length > 0 && (
            <div className="rounded-lg border border-amber-500/40 bg-slate-950/90 p-2.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-amber-300 inline-flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5" />
                  Sprawy sądowe w mSĄD ({pendingCourtCases.length})
                </span>
                <span className="font-mono text-[10px] text-slate-300">
                  {pendingCourtCases[0].caseNumber}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                {pendingCourtCases[0].charges[0]}
              </p>
              {onOpenMSad && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpenMSad();
                  }}
                  className="w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0d1b3e] hover:bg-[#162957] border border-[#eab308]/50 px-3 py-1.5 text-[11px] font-bold text-[#fde047] cursor-pointer"
                >
                  <Scale className="w-3.5 h-3.5" />
                  Otwórz mSĄD i wybierz linię obrony
                </button>
              )}
            </div>
          )}

          {/* Active Suspended Sentences */}
          {suspendedSentences.length > 0 && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-950/30 p-2.5 space-y-1 text-[11px]">
              <p className="font-bold text-amber-300">
                ⚖️ Wyrok w zawieszeniu ({suspendedSentences[0].caseNumber})
              </p>
              <p className="text-amber-100/90">{suspendedSentences[0].suspendedMonthsLabel}</p>
              <p className="font-mono text-[10px] text-amber-300 tabular-nums">
                Pozostało próby: {formatProbationRemainingTime(suspendedSentences[0].probationRemainingMinutes)}
              </p>
            </div>
          )}

          {/* Active Electronic Monitoring (Bransoletka SDE) */}
          {activeSde && (
            <div className="rounded-lg border border-cyan-500/45 bg-cyan-950/35 p-2.5 space-y-1 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-cyan-300">📡 Bransoletka SDE (Dozór Elektroniczny)</span>
                <span className="font-mono text-[10px] text-cyan-200 tabular-nums">
                  {formatLegalRemainingTime(activeSde.remainingMinutes)}
                </span>
              </div>
              <p className="text-[10.5px] text-slate-200 leading-snug">{activeSde.scheduleLabel}</p>
              <p className="text-[10px] text-cyan-200/80">
                Naruszenia harmonogramu: <strong>{activeSde.violationsCount}/2</strong>
              </p>
            </div>
          )}

          {/* Active Prison Pass */}
          {activePass && (
            <div className="rounded-lg border border-amber-500/45 bg-amber-950/40 p-2.5 space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-amber-300">🪪 Aktywna przepustka więzienna</span>
                <span className="font-mono text-[10px] text-amber-200 tabular-nums">
                  {formatLegalRemainingTime(activePass.returnDeadlineTotalMinutes ?? 0)}
                </span>
              </div>
              <p className="text-[10px] text-amber-100/90">
                Termin powrotu: <strong>{activePass.returnDeadlineDate}</strong>
              </p>
              <button
                type="button"
                onClick={() => {
                  const res = returnFromPrisonPass(save);
                  onUpdateSave(res.nextState);
                  setPopoverMsg({ ok: true, text: res.message });
                }}
                className="w-full rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 py-1.5 text-[10.5px] font-extrabold cursor-pointer"
              >
                🏛️ Zgłoś powrót do Zakładu Karnego
              </button>
            </div>
          )}

          {/* Active Preventive Measures */}
          {activePreventiveMeasures.length > 0 && (
            <div className="rounded-lg border border-indigo-500/35 bg-indigo-950/30 p-2.5 space-y-1 text-[10.5px]">
              <p className="font-bold text-indigo-300">
                🛡️ Środki zapobiegawcze ({activePreventiveMeasures.length})
              </p>
              <p className="text-slate-300 leading-snug">
                {activePreventiveMeasures[0].measures
                  .map((m) =>
                    m === 'dozor_policji'
                      ? 'Dozór Policji'
                      : m === 'zakaz_opuszczania_kraju'
                        ? 'Zakaz opuszczania kraju'
                        : m === 'poreczenie_majatkowe'
                          ? 'Poręczenie majątkowe'
                          : 'Tymczasowe aresztowanie'
                  )
                  .join(' · ')}
              </p>
            </div>
          )}

          {/* Persistent Case Registry Link */}
          {caseRegistryCount > 0 && onOpenMSad && (
            <div className="flex items-center justify-between rounded-lg border border-slate-700/70 bg-slate-950/50 px-2.5 py-1.5 text-[10.5px]">
              <span className="text-slate-300">
                📂 Rejestr spraw (Policja/Sąd): <strong className="text-white">{caseRegistryCount}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenMSad();
                }}
                className="text-sky-400 hover:text-sky-300 font-bold cursor-pointer"
              >
                Otwórz mSĄD →
              </button>
            </div>
          )}

          {/* 2. PODEJRZANY — CCTV Investigation Progress */}
          {inv && legal.status !== 'SKAZANY' && (
            <div className="space-y-2.5 text-xs">
              <div className="space-y-1">
                <p className="font-semibold text-yellow-300">Weryfikacja nagrań i świadków w toku</p>
                <p className="text-[11px] text-slate-300">{inv.crimeLabel}</p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] tabular-nums">
                  <span className="text-slate-400">Postęp analizy monitoringu</span>
                  <span className="font-mono font-semibold text-yellow-300">
                    Pozostało: {formatLegalRemainingTime(inv.remainingMinutes)}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-yellow-400 transition-all duration-300"
                    style={{ width: `${invProgressPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-400">
                <span>
                  Pora akcji:{' '}
                  <strong className={inv.wasDaylight ? 'text-orange-300' : 'text-emerald-300'}>
                    {inv.wasDaylight ? 'Dzień (wysokie ryzyko kamer)' : 'Noc (niskie ryzyko)'}
                  </strong>
                </span>
                {inv.alarmTriggered && (
                  <span className="text-rose-400 font-medium">· Alarm zwiększył ryzyko</span>
                )}
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                Jeśli kamery nie uchwyciły Twojej twarzy, sprawa zostanie umorzona (powrót na NIEPOSZUKIWANY). W przeciwnym razie trafisz na listę POSZUKIWANY.
              </p>
            </div>
          )}

          {/* 3. POSZUKIWANY — Active Police Warrant */}
          {legal.wantedByPolice && legal.status === 'POSZUKIWANY' && (
            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-2 rounded-lg border border-orange-500/35 bg-orange-950/40 p-2.5">
                <AlertTriangle className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
                <div className="space-y-1 min-w-0">
                  <p className="font-semibold text-orange-300">Aktywny nakaz policyjny</p>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    {legal.wantedReason || 'Rozpoznano Cię na nagraniach z monitoringu.'}
                  </p>
                  <p className="text-[11px] text-orange-200/80 leading-snug">
                    Wyjście z domu w trybie <strong>Na żywo</strong> grozi spotkaniem patrolu policji i aresztowaniem.
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-sky-500/35 bg-sky-950/35 px-3 py-2 text-[11px] text-sky-200 leading-snug">
                🏢📞 Aby zgłosić się dobrowolnie (+35% do ugody w mSĄD), udaj się osobiście na <strong>Komendę Miejską Policji</strong> w trybie Na żywo lub zadzwoń pod numer alarmowy <strong>112</strong>.
              </div>
            </div>
          )}

          {/* Unpaid Court Fines List (visible also when SKAZANY or PODEJRZANY with separate fines) */}
          {unpaidFines.length > 0 && (
            <div className="space-y-2 border-t border-slate-800 pt-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                  <Gavel className="w-3.5 h-3.5" />
                  Niezapłacone grzywny ({unpaidFines.length})
                </span>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  Bank: {formatPLN(bankBalance)}
                </span>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-0.5">
                {unpaidFines.map((fine) => {
                  const canPayBank = bankBalance >= fine.amount - 0.001;
                  const canPayCash = cashBalance >= fine.amount - 0.001;
                  return (
                    <div
                      key={fine.id}
                      className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2 text-[11px]">
                        <div className="min-w-0">
                          <p className="font-medium text-slate-100 leading-snug">{fine.reason}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Termin: {formatShortDatePL(fine.dueDate)}
                          </p>
                        </div>
                        <span className="font-mono font-bold text-orange-400 tabular-nums shrink-0">
                          {formatPLN(fine.amount)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={!canPayBank}
                          onClick={() => handlePayFine(fine.id, 'bank')}
                          className="inline-flex items-center justify-center gap-1 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-35 disabled:cursor-not-allowed px-2 py-1.5 text-[10px] font-semibold text-white cursor-pointer"
                        >
                          <Landmark className="w-3 h-3 shrink-0" />
                          Opłać z Banku
                        </button>
                        <button
                          type="button"
                          disabled={!canPayCash}
                          onClick={() => handlePayFine(fine.id, 'cash')}
                          className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 disabled:opacity-35 disabled:cursor-not-allowed px-2 py-1.5 text-[10px] font-semibold text-slate-100 cursor-pointer"
                        >
                          <Banknote className="w-3 h-3 shrink-0" />
                          Z Portfela
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4A. ARESZT ŚLEDCZY (Pre-Trial Detention + Hire Adwokat) */}
          {pretrial && legal.status === 'SKAZANY' && (
            <div className="space-y-3 text-xs">
              <div className="rounded-lg border border-red-500/40 bg-red-950/40 p-2.5 space-y-1">
                <p className="font-semibold text-red-300">Areszt Śledczy — oczekiwanie na proces</p>
                <p className="text-[11px] text-slate-300 leading-snug">{pretrial.reason}</p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] tabular-nums">
                  <span className="text-slate-400">Do rozprawy sądowej</span>
                  <span className="font-mono font-bold text-red-300">
                    {formatLegalRemainingTime(pretrial.remainingMinutes)}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-orange-500 transition-all duration-300"
                    style={{ width: `${pretrialProgressPct}%` }}
                  />
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-200">⚖️ Adwokat (obrona sądowa)</span>
                  {pretrial.lawyerHired ? (
                    <span className="text-emerald-400 font-bold">Wynajęty (−42% wyroku)</span>
                  ) : (
                    <span className="font-mono text-amber-300">{formatPLN(pretrial.lawyerFee)}</span>
                  )}
                </div>
                {!pretrial.lawyerHired && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={bankBalance < pretrial.lawyerFee}
                      onClick={() => handleHireLawyer('bank')}
                      className="rounded-md bg-sky-600 hover:bg-sky-500 disabled:opacity-35 px-2 py-1.5 text-[10px] font-semibold text-white cursor-pointer"
                    >
                      Wynajmij (Bank)
                    </button>
                    <button
                      type="button"
                      disabled={cashBalance < pretrial.lawyerFee}
                      onClick={() => handleHireLawyer('cash')}
                      className="rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 disabled:opacity-35 px-2 py-1.5 text-[10px] font-semibold text-slate-100 cursor-pointer"
                    >
                      Wynajmij (Portfel)
                    </button>
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-2 text-[10px] text-slate-400">
                ⏱️ Czas w areszcie śledczym płynie w tempie <strong className="text-amber-300">1x</strong> (przyspieszanie wyłączone).
              </div>
            </div>
          )}

          {/* 4B. SKAZANY — Prison Countdown */}
          {prison && legal.status === 'SKAZANY' && (
            <div className="space-y-3 text-xs">
              <div className="rounded-lg border border-red-500/40 bg-red-950/40 p-2.5 space-y-1">
                <p className="font-semibold text-red-300">Odbywasz karę w Zakładzie Karnym</p>
                <p className="text-[11px] text-slate-300 leading-snug">{prison.reason}</p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] tabular-nums">
                  <span className="text-slate-400">Pozostało do wyjścia</span>
                  <span className="font-mono font-bold text-red-300">
                    {formatLegalRemainingTime(prison.remainingMinutes)}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-red-500 transition-all duration-300"
                    style={{ width: `${prisonProgressPct}%` }}
                  />
                </div>
              </div>

              {prison.postReleaseFineAmount && prison.postReleaseFineAmount > 0 && (
                <p className="text-[11px] text-amber-300">
                  Po wyjściu do spłaty zostanie grzywna sądowa:{' '}
                  <strong className="font-mono">{formatPLN(prison.postReleaseFineAmount)}</strong>.
                </p>
              )}

              <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-2.5 space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>Czas odsiadki:</span>
                  <span className="font-mono font-bold text-amber-300">
                    Tempo 1x (zablokowane)
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">
                  Podczas odbywania kary w więzieniu przyspieszanie czasu jest wyłączone.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
