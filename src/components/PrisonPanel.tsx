import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Banknote,
  BedDouble,
  BookOpen,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Cigarette,
  Clock,
  Dumbbell,
  FastForward,
  FileText,
  Lock,
  MessageSquare,
  Scale,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { formatPLN } from '../game/catalog';
import {
  filePrisonAppeal,
  formatLegalRemainingTime,
  formatPrisonDurationDaysPL,
  getFitnessLevel,
  getPrisonAppealInfo,
  getPrisonGoodBehavior,
  getPrisonParoleInfo,
  getPrisonState,
  getTotalElapsedGameMinutes,
  getTreatablePrisonItems,
  hasMultipleSentencesToMerge,
  interactWithPrisonInmate,
  mergeMultipleLegalSentences,
  performPrisonResocialization,
  performPrisonWork,
  reportToPrisonGuard,
  requestPrisonCellTransfer,
  requestPrisonParole,
  setPrisonBehavior,
  sleepInPrisonCell,
} from '../game/engine';
import {
  CICHY_PRISON_TRADES,
  getPrisonBehaviorSpec,
  getPrisonCellAssignment,
  getPrisonInmateSpec,
  getRelationTierInfo,
  PRISON_BEHAVIORS,
  PRISON_CELLS_CATALOG,
  PRISON_EXTRA_INMATES,
  PRISON_GUARDS_CATALOG,
  PRISON_INMATES_CATALOG,
  PrisonCellNumber,
} from '../game/prison';
import {
  requestElectronicMonitoringSde,
  requestPrisonPass,
  requestPrisonRegimeTransfer,
} from '../game/justiceSystem';
import { playLiveSfx } from '../game/liveWorld';
import {
  PrisonAppealMode,
  PrisonBehaviorId,
  PrisonInmateId,
  PrisonRegimeType,
  PrisonSentence,
  SaveGame,
} from '../game/types';

export type PrisonPanelTab = 'sentence' | 'inmates' | 'guards' | 'passes_sde';

interface PrisonPanelProps {
  save: SaveGame;
  prisonSentence: PrisonSentence;
  onUpdateSave: (next: SaveGame) => void;
  onAdvanceTime?: (days: number, label: string) => void;
  onSelectInmate: (id: PrisonInmateId) => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  activeTab: PrisonPanelTab;
  onChangeTab: (tab: PrisonPanelTab) => void;
}

export const PrisonPanel: React.FC<PrisonPanelProps> = ({
  save,
  prisonSentence,
  onUpdateSave,
  onAdvanceTime,
  onSelectInmate,
  onToast,
  activeTab,
  onChangeTab,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [appealModalOpen, setAppealModalOpen] = useState(false);
  const [passDurationDays, setPassDurationDays] = useState<1 | 2 | 3>(1);
  const [passJustification, setPassJustification] = useState(
    'Podtrzymanie więzi rodzinnych, załatwienie spraw urzędowych i przygotowanie do powrotu do społeczeństwa.'
  );
  const [sdeWindowPreset, setSdeWindowPreset] = useState<'07-19' | '08-18' | '06-20'>('07-19');
  const [sdeHouseholdConsent, setSdeHouseholdConsent] = useState(true);
  const [sdeJustification, setSdeJustification] = useState(
    'Posiadam stałe miejsce zamieszkania, zgodę domowników oraz chcę podjąć legalną pracę i spłacać zobowiązania.'
  );

  const prison = getPrisonState(save);
  const activeBehavior = getPrisonBehaviorSpec(prison.behavior);
  const fitness = getFitnessLevel(save);
  const goodBehavior = getPrisonGoodBehavior(save);
  const currentRegime: PrisonRegimeType = prisonSentence.regime ?? prison.regime ?? 'zamkniety';
  const currentYear = Number((save.currentDate || '2026-09-01').slice(0, 4)) || 2026;
  const passDaysUsedYear =
    (prison.passYearTracker ?? currentYear) === currentYear ? prison.passDaysUsedThisYear ?? 0 : 0;
  const infractionsCount = prison.disciplinaryInfractions ?? 0;
  const escapeRiskLabel =
    goodBehavior >= 75 && infractionsCount === 0
      ? 'Niskie'
      : goodBehavior >= 60 && infractionsCount <= 1
        ? 'Umiarkowane'
        : 'Wysokie';
  const isHomeless = save.adulthoodHousing?.livingStatus === 'homeless';
  const appealInfo = getPrisonAppealInfo(save);
  const paroleInfo = getPrisonParoleInfo(save);
  const mergeInfo = hasMultipleSentencesToMerge(save);
  const bankBalance = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const restLevel = Math.round(typeof save.restLevel === 'number' ? save.restLevel : 92);
  const totalElapsedMin = getTotalElapsedGameMinutes(save);
  const workedToday = prison.lastWorkDate === save.currentDate;
  const resocToday = prison.lastResocDate === save.currentDate;
  const progressPct = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        ((prisonSentence.totalMinutes - prisonSentence.remainingMinutes) /
          Math.max(1, prisonSentence.totalMinutes)) *
          100
      )
    )
  );

  const handleBehaviorChange = (behavior: PrisonBehaviorId) => {
    const res = setPrisonBehavior(save, behavior);
    onUpdateSave(res.nextState);
    onToast(restLevel < 25 && behavior !== 'angry' ? 'err' : 'ok', res.message);
  };

  const handleSleepCell = (hours: 3 | 8) => {
    const res = sleepInPrisonCell(save, hours);
    onUpdateSave(res.nextState);
    onToast('ok', res.message);
  };

  const handlePrisonWork = (area: 'kitchen' | 'laundry' | 'cleaning') => {
    const res = performPrisonWork(save, area);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('success');
    if (res.message) onToast('ok', res.message);
  };

  const handleResocialization = () => {
    const res = performPrisonResocialization(save);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('success');
    if (res.message) onToast('ok', res.message);
  };

  const handleFileAppeal = (mode: PrisonAppealMode) => {
    const res = filePrisonAppeal(save, mode);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    setAppealModalOpen(false);
    onUpdateSave(res.nextState);
    playLiveSfx('success');
    if (res.message) onToast('ok', res.message);
  };

  const handleRequestParole = () => {
    const res = requestPrisonParole(save);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx(res.approved ? 'success' : 'lock_miss');
    if (res.message) onToast(res.approved ? 'ok' : 'err', res.message);
  };

  const totalSentenceDays = Math.max(1, Math.round(prisonSentence.totalMinutes / 1440));
  const cellAssignment = getPrisonCellAssignment(prison);
  const guardCheckedToday = prison.lastGuardCheckDate === save.currentDate;

  const handleReportToGuard = () => {
    const res = reportToPrisonGuard(save);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('success');
    onToast('ok', res.message);
  };

  const handleRequestCellTransfer = (cellNum: PrisonCellNumber) => {
    const res = requestPrisonCellTransfer(save, cellNum);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('door');
    onToast('ok', res.message);
  };

  const handleRequestRegimeTransfer = () => {
    const res = requestPrisonRegimeTransfer(save);
    onUpdateSave(res.nextState);
    playLiveSfx(res.approved ? 'success' : 'lock_miss');
    onToast(res.approved ? 'ok' : 'err', res.message);
  };

  const handleRequestPrisonPass = () => {
    const res = requestPrisonPass(save, passDurationDays, passJustification);
    onUpdateSave(res.nextState);
    playLiveSfx(res.approved ? 'success' : 'lock_miss');
    onToast(res.approved ? 'ok' : 'err', res.message);
  };

  const handleRequestSde = () => {
    const [startStr, endStr] = sdeWindowPreset.split('-');
    const res = requestElectronicMonitoringSde(save, {
      allowedStartHour: Number(startStr),
      allowedEndHour: Number(endStr),
      householdConsentConfirmed: sdeHouseholdConsent,
      justification: sdeJustification,
    });
    onUpdateSave(res.nextState);
    playLiveSfx(res.approved ? 'success' : 'lock_miss');
    onToast(res.approved ? 'ok' : 'err', res.message);
  };

  if (collapsed) {
    return (
      <div className="pointer-events-auto absolute top-14 left-1/2 -translate-x-1/2 z-30 w-[min(94vw,540px)] rounded-2xl border border-red-500/50 bg-slate-950/92 backdrop-blur px-3.5 py-2.5 text-white shadow-2xl space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Lock className="w-4 h-4 text-red-400 shrink-0" />
            <span className="text-xs font-bold text-red-300 uppercase tracking-wide truncate">
              Zakład Karny · {cellAssignment.cell.label} · {activeBehavior.emoji} {activeBehavior.label} · 🏅 {goodBehavior}%
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono text-xs font-bold tabular-nums text-red-200">
              {formatLegalRemainingTime(prisonSentence.remainingMinutes)}
            </span>
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5" />
              Panel
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/90 text-[10px] text-slate-400">
          <span className="truncate">
            🛏️ Współwięźniowie: <strong className="text-sky-300">{cellAssignment.allCellmateLabels.join(', ')}</strong>
          </span>
          <span className="font-mono text-amber-300/90 shrink-0">⏱️ Tempo 1x (czas rzeczywisty)</span>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-auto absolute top-14 left-1/2 -translate-x-1/2 z-30 w-[min(94vw,540px)] max-h-[calc(100vh-11.5rem)] overflow-y-auto rounded-2xl border border-red-500/50 bg-slate-950/94 backdrop-blur-md p-3.5 text-white shadow-2xl space-y-3">
      {/* Header Row */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-red-400">
            <Lock className="w-4 h-4 shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wider">
              SKAZANY · Zakład Karny ({formatPrisonDurationDaysPL(totalSentenceDays)})
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-300 truncate">
            Wyrok: <strong className="text-white">{prisonSentence.reason}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="text-right">
            <span className="block font-mono text-xs font-bold tabular-nums text-red-300">
              {formatLegalRemainingTime(prisonSentence.remainingMinutes)}
            </span>
            <span className="block text-[10px] font-mono tabular-nums text-slate-400">
              Ukończono {progressPct}% · Czas 1x
            </span>
          </div>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('mll:replay-police-transport'))}
            title="Odtwórz animację konwoju radiowozem do więzienia"
            className="h-8 px-2.5 rounded-lg border border-blue-500/50 bg-blue-950/80 hover:bg-blue-900 flex items-center justify-center text-[11px] font-bold text-blue-200 cursor-pointer"
          >
            🚔 Konwój
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="Zwiń panel, aby swobodnie chodzić po więzieniu"
            className="w-8 h-8 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Shared Cell Assignment Banner */}
      <div className="rounded-xl border border-sky-500/40 bg-sky-950/35 px-3 py-2 space-y-1">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-bold text-sky-200">
            🛏️ Przydział: {cellAssignment.cell.label} ({cellAssignment.cell.wingLabel})
          </span>
          <button
            type="button"
            onClick={() => onChangeTab('guards')}
            className="text-[10px] font-bold text-sky-300 hover:text-sky-200 underline cursor-pointer shrink-0"
          >
            Zmień celę u strażnika
          </button>
        </div>
        <p className="text-[10.5px] text-slate-300 leading-snug">
          Współwięźniowie w Twojej celi:{' '}
          <strong className="text-white">{cellAssignment.allCellmateLabels.join(' · ')}</strong>
        </p>
      </div>

      {/* Wyrok łączny button if player has extra active cases / sentences */}
      {mergeInfo.canMerge && (
        <div className="rounded-xl border border-amber-400/70 bg-amber-950/45 p-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-black text-amber-300">
              ⚖️ Kilka aktywnych wyroków ({mergeInfo.count})
            </p>
            <p className="text-[10px] text-amber-100/90 truncate">{mergeInfo.summary}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              let working = save;
              let msg = 'Połączono wyroki w jeden Wyrok łączny!';
              for (let i = 0; i < 3; i++) {
                const res = mergeMultipleLegalSentences(working);
                if (!res.merged) break;
                working = res.nextState;
                if (res.message) msg = res.message;
              }
              onUpdateSave(working);
              onToast('ok', msg);
            }}
            className="shrink-0 px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black cursor-pointer"
          >
            Połącz w jeden
          </button>
        </div>
      )}

      {/* Sentence Progress & Key Stats */}
      <div className="space-y-2">
        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-red-500 transition-all duration-300"
            style={{ width: `${Math.max(2, progressPct)}%` }}
          />
        </div>

        {/* 🏅 Good Behavior Meter (0% – 100%) */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/85 px-3 py-2 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-100">
              <Award
                className={`w-3.5 h-3.5 ${
                  goodBehavior >= paroleInfo.requiredGoodBehavior
                    ? 'text-emerald-400'
                    : goodBehavior >= 50
                      ? 'text-amber-400'
                      : 'text-rose-400'
                }`}
              />
              🏅 Dobre sprawowanie:
            </span>
            <div className="flex items-center gap-2 font-mono tabular-nums">
              {paroleInfo.infractions > 0 && (
                <span className="text-[10px] font-bold text-rose-400">
                  Wpisy dyscyplinarne: {paroleInfo.infractions}
                </span>
              )}
              <span
                className={`font-extrabold ${
                  goodBehavior >= paroleInfo.requiredGoodBehavior
                    ? 'text-emerald-300'
                    : goodBehavior >= 50
                      ? 'text-amber-300'
                      : 'text-rose-400'
                }`}
              >
                {goodBehavior}%
              </span>
            </div>
          </div>
          <div className="relative h-2 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-white/70 z-10"
              style={{ left: `${paroleInfo.requiredGoodBehavior}%` }}
              title={`Próg warunkowego zwolnienia: ${paroleInfo.requiredGoodBehavior}%`}
            />
            <div
              className={`h-full transition-all duration-300 ${
                goodBehavior >= paroleInfo.requiredGoodBehavior
                  ? 'bg-emerald-500'
                  : goodBehavior >= 50
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
              }`}
              style={{ width: `${Math.max(2, goodBehavior)}%` }}
            />
          </div>
          <p className="text-[10px] text-slate-400 leading-snug">
            Próg zwolnienia po 50% kary: <strong className="text-slate-200">{paroleInfo.requiredGoodBehavior}%</strong> · Spokojny dzień: <span className="text-emerald-300">+3%</span> · Praca: <span className="text-emerald-300">+8–12%</span> · Książki: <span className="text-emerald-300">+5%</span> · Bójki/kontrabanda: <span className="text-rose-300">-25–40%</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
            <Dumbbell className="w-3.5 h-3.5 text-amber-400" />
            Kondycja / Siła: <strong className="text-white">{fitness}/100</strong>
          </span>
          <span
            className={`inline-flex items-center gap-1.5 font-mono tabular-nums ${
              restLevel < 25 ? 'text-rose-400 font-bold' : 'text-emerald-300'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            Wypoczęcie: <strong>{restLevel}%</strong>
          </span>
          {prison.kosaContactUnlocked && (
            <span className="text-emerald-300 font-semibold">
              Kontakty Kosy odblokowane
            </span>
          )}
        </div>
      </div>

      {/* Sub-navigation Tabs: Odsiadka / Więźniowie / Strażnicy / Przepustki & SDE */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-xl bg-slate-900/90 p-1 border border-slate-800">
        <button
          type="button"
          onClick={() => onChangeTab('sentence')}
          className={`min-h-[36px] rounded-lg px-2 py-1.5 text-[10.5px] font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1 ${
            activeTab === 'sentence'
              ? 'bg-red-600/90 text-white shadow'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
          }`}
        >
          <Lock className="w-3.5 h-3.5 shrink-0" />
          Odsiadka
        </button>
        <button
          type="button"
          onClick={() => onChangeTab('passes_sde')}
          className={`min-h-[36px] rounded-lg px-2 py-1.5 text-[10.5px] font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1 ${
            activeTab === 'passes_sde'
              ? 'bg-cyan-600 text-white shadow'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
          }`}
        >
          <Scale className="w-3.5 h-3.5 shrink-0" />
          Przepustki / SDE
        </button>
        <button
          type="button"
          onClick={() => onChangeTab('inmates')}
          className={`min-h-[36px] rounded-lg px-2 py-1.5 text-[10.5px] font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1 ${
            activeTab === 'inmates'
              ? 'bg-sky-600 text-white shadow'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
          }`}
        >
          <Users className="w-3.5 h-3.5 shrink-0" />
          Więźniowie ({PRISON_INMATES_CATALOG.length + PRISON_EXTRA_INMATES.length})
        </button>
        <button
          type="button"
          onClick={() => onChangeTab('guards')}
          className={`min-h-[36px] rounded-lg px-2 py-1.5 text-[10.5px] font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1 ${
            activeTab === 'guards'
              ? 'bg-blue-700 text-white shadow'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
          }`}
        >
          <Shield className="w-3.5 h-3.5 shrink-0" />
          Strażnicy ({PRISON_GUARDS_CATALOG.length})
        </button>
      </div>

      {activeTab === 'sentence' ? (
        <div className="space-y-3">

          {/* ⚖️ APELACJA OD WYROKU (pierwsze 7 dni odsiadki, raz na wyrok) */}
          {(appealInfo.canFile || appealInfo.activeAppeal) && (
            <div className="rounded-xl border border-sky-500/40 bg-slate-900/90 p-2.5 space-y-2">
              {appealInfo.canFile && !appealModalOpen && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1">
                      <Scale className="w-3.5 h-3.5" />
                      Odwołanie do Sądu II Instancji
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      Termin: zostało {appealInfo.windowDaysLeft} {appealInfo.windowDaysLeft === 1 ? 'dzień' : 'dni'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAppealModalOpen(true)}
                    className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-500 px-3 py-2 text-xs font-extrabold text-white shadow cursor-pointer transition-colors"
                  >
                    <Scale className="w-4 h-4" />
                    ⚖️ Złóż apelację od wyroku
                  </button>
                </div>
              )}

              {appealInfo.canFile && appealModalOpen && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-sky-200 inline-flex items-center gap-1.5">
                      <Scale className="w-4 h-4 text-sky-400" />
                      Wybierz wariant apelacji (Sąd Okręgowy)
                    </span>
                    <button
                      type="button"
                      onClick={() => setAppealModalOpen(false)}
                      className="text-slate-400 hover:text-white p-1 cursor-pointer"
                      aria-label="Zamknij wybór apelacji"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {appealInfo.bonusReasons.length > 0 && (
                    <p className="text-[10px] text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 rounded-lg px-2.5 py-1.5">
                      ✓ Okoliczności łagodzące w aktach: <strong>{appealInfo.bonusReasons.join(', ')}</strong>
                    </p>
                  )}

                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => handleFileAppeal('self')}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950/90 hover:border-sky-400/70 hover:bg-slate-800/80 p-2.5 text-left transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
                          <FileText className="w-3.5 h-3.5 text-slate-300" />
                          📄 Apelacja samodzielna (Darmowa — 0 zł)
                        </span>
                        <span className="font-mono text-[11px] font-bold text-amber-300">
                          Szansa: {appealInfo.selfChancePct}%
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400">
                        Sam piszesz odwołanie z celi. Rozpatrzenie trwa 2–3 dni (szansa 15%–25%).
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleFileAppeal('lawyer')}
                      className="w-full rounded-xl border border-sky-500/50 bg-sky-950/45 hover:bg-sky-900/55 p-2.5 text-left transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
                          <Briefcase className="w-3.5 h-3.5 text-sky-300" />
                          👔 Apelacja z adwokatem ({formatPLN(appealInfo.lawyerCost)} z mBanku)
                        </span>
                        <span className="font-mono text-[11px] font-bold text-emerald-300">
                          Szansa: {appealInfo.lawyerChancePct}%
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-300">
                        Profesjonalna obrona prawna (45%–60% szans). Saldo mBank: <strong className="font-mono text-white">{formatPLN(bankBalance)}</strong>.
                      </p>
                    </button>
                  </div>
                </div>
              )}

              {appealInfo.activeAppeal && (
                <div
                  className={`rounded-lg px-2.5 py-2 text-[11px] space-y-1 ${
                    appealInfo.activeAppeal.status === 'pending'
                      ? 'bg-sky-950/50 border border-sky-500/40 text-sky-100'
                      : appealInfo.activeAppeal.status === 'accepted_reduced'
                        ? 'bg-emerald-950/50 border border-emerald-500/40 text-emerald-100'
                        : 'bg-rose-950/45 border border-rose-500/40 text-rose-100'
                  }`}
                >
                  {appealInfo.activeAppeal.status === 'pending' && (
                    <>
                      <div className="flex items-center justify-between gap-2 font-bold">
                        <span>⚖️ Apelacja w Sądzie Okręgowym (w toku)</span>
                        <span className="font-mono text-sky-300">
                          {formatLegalRemainingTime(appealInfo.activeAppeal.reviewRemainingMinutes)}
                        </span>
                      </div>
                      <p className="text-[10px] opacity-85">
                        Wariant: {appealInfo.activeAppeal.mode === 'lawyer' ? 'Z adwokatem' : 'Samodzielna'} · Szansa powodzenia: {Math.round(appealInfo.activeAppeal.successChance * 100)}%. Orzeczenie zapadnie automatycznie po upływie czasu.
                      </p>
                    </>
                  )}
                  {appealInfo.activeAppeal.status === 'accepted_reduced' && (
                    <p className="font-semibold">
                      ✅ {appealInfo.activeAppeal.outcomeSummary || `Sąd Okręgowy uwzględnił apelację i skrócił wyrok o ${appealInfo.activeAppeal.reductionPct}%!`}
                    </p>
                  )}
                  {appealInfo.activeAppeal.status === 'rejected' && (
                    <p className="font-semibold">
                      ❌ {appealInfo.activeAppeal.outcomeSummary || 'Sąd Okręgowy oddalił apelację — wyrok pozostaje bez zmian.'}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 🏅 PRACA WIĘZIENNA, RESOCJALIZACJA & WARUNKOWE PRZEDTERMINOWE ZWOLNIENIE (POŁOWA KARY) */}
          <div className="rounded-xl border border-emerald-500/35 bg-slate-900/90 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1">
                <Award className="w-3.5 h-3.5" />
                Resocjalizacja i warunkowe wyjście (50% kary)
              </span>
              <span className="text-[10px] font-mono text-slate-300">
                Odbyto: <strong className={paroleInfo.halfServed ? 'text-emerald-300' : 'text-amber-300'}>{paroleInfo.servedPct}%</strong>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={workedToday}
                onClick={() => {
                  const areas: Array<'kitchen' | 'laundry' | 'cleaning'> = ['kitchen', 'laundry', 'cleaning'];
                  const pick = areas[Math.floor(Math.random() * areas.length)];
                  handlePrisonWork(pick);
                }}
                className="min-h-[38px] rounded-xl border border-emerald-500/40 bg-emerald-950/45 hover:bg-emerald-900/55 disabled:opacity-45 disabled:cursor-not-allowed px-2.5 py-1.5 text-[11px] font-bold text-emerald-100 cursor-pointer text-left transition-colors"
              >
                <span className="block">🧹 Praca (Kuchnia / Pralnia)</span>
                <span className="block text-[10px] font-normal text-emerald-300/90">
                  {workedToday ? 'Wykonano dziś (wróć jutro)' : '+8–12% sprawowania · +45 zł'}
                </span>
              </button>

              <button
                type="button"
                disabled={resocToday}
                onClick={handleResocialization}
                className="min-h-[38px] rounded-xl border border-teal-500/40 bg-teal-950/45 hover:bg-teal-900/55 disabled:opacity-45 disabled:cursor-not-allowed px-2.5 py-1.5 text-[11px] font-bold text-teal-100 cursor-pointer text-left transition-colors"
              >
                <span className="flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  📚 Resocjalizacja / Książki
                </span>
                <span className="block text-[10px] font-normal text-teal-300/90">
                  {resocToday ? 'Ukończono dziś (wróć jutro)' : '+5% sprawowania · +1 Wiedzy'}
                </span>
              </button>
            </div>

            {paroleInfo.halfServed ? (
              <button
                type="button"
                onClick={handleRequestParole}
                className={`w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-extrabold shadow cursor-pointer transition-colors ${
                  paroleInfo.likelyApproved
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : 'bg-amber-600/85 hover:bg-amber-500 text-slate-950'
                }`}
              >
                🕊️ Wniosek o wcześniejsze wyjście (Połowa kary — Dobre sprawowanie: {goodBehavior}%)
              </button>
            ) : (
              <div className="rounded-lg border border-slate-800 bg-slate-950/75 px-2.5 py-1.5 text-[10px] text-slate-400 flex items-center justify-between gap-2">
                <span>🕊️ Wniosek o wcześniejsze wyjście odblokuje się po odbyciu połowy (50%) kary.</span>
                <span className="font-mono font-bold text-slate-200 shrink-0">{paroleInfo.servedPct}% / 50%</span>
              </div>
            )}
          </div>

          {/* Skip czasu wyroku (1 dzień / 1 miesiąc / 1 rok) + Sen w celi */}
          <div className="rounded-xl border border-slate-700/80 bg-slate-900/90 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                Czas odbywania kary:
              </span>
              <span className="text-[10px] font-mono font-bold text-amber-300">
                1x + pomijanie kary
              </span>
            </div>
            <p className="text-[10.5px] text-slate-400 leading-snug">
              Możesz odsiadywać wyrok w tempie rzeczywistym, korzystać ze snu na pryczy albo pominąć czas wyroku o dzień, miesiąc lub rok.
            </p>

            {onAdvanceTime && (
              <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                {(
                  [
                    { days: 1, label: '+1 dzień', reason: 'Pobyt w ZK (+1 dzień)' },
                    { days: 30, label: '+1 miesiąc', reason: 'Pobyt w ZK (+1 miesiąc)' },
                    { days: 365, label: '+1 rok', reason: 'Pobyt w ZK (+1 rok)' },
                  ] as const
                ).map((preset) => {
                  const remainingDays = Math.max(
                    1,
                    Math.ceil((prisonSentence.remainingMinutes ?? 0) / 1440)
                  );
                  const daysToSkip = Math.min(preset.days, remainingDays);
                  return (
                    <button
                      key={preset.days}
                      type="button"
                      onClick={() => {
                        playLiveSfx('turn_tick');
                        onAdvanceTime(daysToSkip, preset.reason);
                      }}
                      className="min-h-[34px] inline-flex items-center justify-center gap-1 rounded-xl border border-amber-500/45 bg-amber-950/60 hover:bg-amber-900/70 px-2 py-1.5 text-[11px] font-extrabold text-amber-200 cursor-pointer transition-colors"
                    >
                      <FastForward className="w-3 h-3 shrink-0" />
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => handleSleepCell(3)}
                className="min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-950/60 hover:bg-indigo-900/60 px-3 py-1.5 text-xs font-semibold text-indigo-200 cursor-pointer"
              >
                <BedDouble className="w-3.5 h-3.5" />
                Drzemka w celi (3h)
              </button>
              <button
                type="button"
                onClick={() => handleSleepCell(8)}
                className="min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-400/50 bg-indigo-600/80 hover:bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                <BedDouble className="w-3.5 h-3.5" />
                Sen w celi (8h · 100%)
              </button>
            </div>
          </div>

          {/* Daily Prison Reports */}
          {prison.dailyLogs.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Raport z oddziału ({prison.dailyLogs.length})
              </p>
              <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                {prison.dailyLogs.slice(0, 6).map((log) => (
                  <div
                    key={log.id}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] leading-snug ${
                      log.tone === 'positive'
                        ? 'border-emerald-500/30 bg-emerald-950/35 text-emerald-100'
                        : log.tone === 'negative'
                          ? 'border-rose-500/40 bg-rose-950/45 text-rose-100'
                          : log.tone === 'warning'
                            ? 'border-amber-500/35 bg-amber-950/35 text-amber-100'
                            : 'border-slate-800 bg-slate-900/70 text-slate-300'
                    }`}
                  >
                    <span className="font-mono text-[10px] opacity-70 mr-1.5">{log.date}</span>
                    {log.text}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : activeTab === 'passes_sde' ? (
        /* 🪪 PRZEPUSTKI WIĘZIENNE & DOZÓR ELEKTRONICZNY (BRANSOLETKA SDE) */
        <div className="space-y-3">
          {/* 1. Typ Zakładu Karnego (Zamknięty vs Półotwarty) */}
          <div className="rounded-xl border border-indigo-500/40 bg-indigo-950/30 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-indigo-200">
                🏛️ Typ zakładu karnego
              </span>
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                  currentRegime === 'polotwarty'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                }`}
              >
                {currentRegime === 'polotwarty'
                  ? 'Półotwarty (Pawilon B)'
                  : 'Zamknięty (Pawilon A)'}
              </span>
            </div>
            <p className="text-[10.5px] text-slate-300 leading-snug">
              {currentRegime === 'polotwarty'
                ? 'Przebywasz w zakładzie typu półotwartego — możesz ubiegać się o przepustki okresowe (nie częściej niż raz na 2 miesiące, łącznie maks. 14 dni w roku).'
                : 'W zakładzie typu zamkniętego przepustki systemowe nie przysługują. Przy dobrym sprawowaniu (≥ 62%) możesz złożyć wniosek do Komisji Penitencjarnej o przeniesienie do zakładu półotwartego.'}
            </p>
            {currentRegime === 'zamkniety' && (
              <button
                type="button"
                onClick={handleRequestRegimeTransfer}
                className="w-full min-h-[36px] rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white cursor-pointer"
              >
                📋 Wniosek o przeniesienie do zakładu półotwartego (wymagane ≥ 62%, masz {goodBehavior}%)
              </button>
            )}
          </div>

          {/* 2. Wniosek o przepustkę więzienną (art. 92 pkt 9 KKW) */}
          <div className="rounded-xl border border-amber-500/40 bg-slate-900/90 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-amber-300">
                🪪 Wniosek o przepustkę więzienną
              </span>
              <span className="font-mono text-[10px] text-slate-300">
                Limit roczny: <strong className="text-amber-300">{passDaysUsedYear} / 14 dni</strong>
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2">
                <span className="text-slate-400 block">Zachowanie</span>
                <strong className={goodBehavior >= 60 ? 'text-emerald-300' : 'text-rose-400'}>
                  {goodBehavior}%
                </strong>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2">
                <span className="text-slate-400 block">Ryzyko ucieczki</span>
                <strong
                  className={
                    escapeRiskLabel === 'Niskie'
                      ? 'text-emerald-300'
                      : escapeRiskLabel === 'Umiarkowane'
                        ? 'text-amber-300'
                        : 'text-rose-400'
                  }
                >
                  {escapeRiskLabel}
                </strong>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2">
                <span className="text-slate-400 block">Częstotliwość</span>
                <strong className="text-slate-200">1 / 60 dni</strong>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase text-slate-400">
                Czas trwania przepustki:
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {([1, 2, 3] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setPassDurationDays(d)}
                    className={`min-h-[34px] rounded-lg border text-xs font-bold cursor-pointer ${
                      passDurationDays === d
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
                    }`}
                  >
                    {d} {d === 1 ? 'dzień' : 'dni'}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              value={passJustification}
              onChange={(e) => setPassJustification(e.target.value)}
              rows={2}
              placeholder="Uzasadnienie wniosku o przepustkę..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] text-white placeholder:text-slate-500"
            />

            <button
              type="button"
              onClick={handleRequestPrisonPass}
              className="w-full min-h-[38px] rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-extrabold text-slate-950 cursor-pointer"
            >
              🪪 Złóż wniosek o przepustkę ({passDurationDays} {passDurationDays === 1 ? 'dzień' : 'dni'})
            </button>

            {(prison.passHistory?.length ?? 0) > 0 && (
              <div className="space-y-1 pt-1 border-t border-slate-800">
                <p className="text-[10px] font-bold uppercase text-slate-400">
                  Historia wniosków o przepustki ({prison.passHistory?.length})
                </p>
                <div className="space-y-1 max-h-24 overflow-y-auto pr-0.5">
                  {(prison.passHistory ?? []).slice(0, 5).map((p, idx) => (
                    <div
                      key={`${p.id}_${idx}`}
                      className="rounded-lg border border-slate-800 bg-slate-950/80 px-2 py-1.5 text-[10px] flex items-center justify-between gap-2"
                    >
                      <span className="text-slate-300 truncate">
                        {p.requestedDate} · {p.durationDays}d — {p.decisionReason || p.justification}
                      </span>
                      <span
                        className={`shrink-0 font-bold uppercase ${
                          p.status === 'returned_on_time'
                            ? 'text-emerald-300'
                            : p.status === 'violated_overdue' || p.status === 'rejected'
                              ? 'text-rose-400'
                              : 'text-amber-300'
                        }`}
                      >
                        {p.status === 'returned_on_time'
                          ? 'Powrót OK'
                          : p.status === 'violated_overdue'
                            ? 'Niepowrót!'
                            : p.status === 'rejected'
                              ? 'Odmowa'
                              : 'Aktywna'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 3. Dozór Elektroniczny — Bransoletka SDE (art. 43la KKW) */}
          <div className="rounded-xl border border-cyan-500/45 bg-cyan-950/25 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-cyan-300">
                📡 Dozór Elektroniczny — Bransoletka SDE (art. 43la KKW)
              </span>
              <span className="font-mono text-[10px] text-cyan-200">
                Wyrok: {totalSentenceDays} / 540 dni
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              <div className="rounded-lg border border-slate-800 bg-slate-950/75 px-2 py-1.5">
                {totalSentenceDays <= 540 ? '✅' : '❌'} Kara ≤ 1,5 roku (540 dni)
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/75 px-2 py-1.5">
                {!isHomeless ? '✅' : '❌'} Stałe miejsce pobytu
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/75 px-2 py-1.5">
                {sdeHouseholdConsent ? '✅' : '❌'} Zgoda pełnoletnich domowników
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/75 px-2 py-1.5">
                {goodBehavior >= 45 ? '✅' : '❌'} Zachowanie ≥ 45% ({goodBehavior}%)
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase text-slate-400">
                Wnioskowany harmonogram opuszczania domu:
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: '07-19', label: '07:00–19:00' },
                    { id: '08-18', label: '08:00–18:00' },
                    { id: '06-20', label: '06:00–20:00' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSdeWindowPreset(opt.id)}
                    className={`min-h-[34px] rounded-lg border font-mono text-[11px] font-bold cursor-pointer ${
                      sdeWindowPreset === opt.id
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-[11px] text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={sdeHouseholdConsent}
                onChange={(e) => setSdeHouseholdConsent(e.target.checked)}
                className="accent-cyan-500"
              />
              <span>Dołączam pisemną zgodę pełnoletnich domowników i potwierdzam warunki techniczne (zasięg GSM/zasilanie).</span>
            </label>

            <textarea
              value={sdeJustification}
              onChange={(e) => setSdeJustification(e.target.value)}
              rows={2}
              placeholder="Uzasadnienie wniosku do Sądu Penitencjarnego o bransoletkę SDE..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] text-white placeholder:text-slate-500"
            />

            <button
              type="button"
              onClick={handleRequestSde}
              className="w-full min-h-[40px] rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-extrabold text-white cursor-pointer"
            >
              📡 Złóż wniosek do Sądu Penitencjarnego o Bransoletkę SDE
            </button>
          </div>
        </div>
      ) : activeTab === 'inmates' ? (
        /* 👥 WSPÓŁWIĘŹNIOWIE & OSADZENI LIST */
        <div className="space-y-3">
          <p className="text-[11px] text-slate-400">
            Jesteś zakwaterowany w <strong className="text-sky-300">{cellAssignment.cell.label}</strong> razem z innymi osadzonymi. Kliknij kluczowego więźnia na liście lub na mapie 2D, aby porozmawiać, poczęstować lub ćwiczyć.
          </p>
          <div className="space-y-2">
            {PRISON_INMATES_CATALOG.map((spec) => {
              const entry = prison.inmates[spec.id];
              const rel = entry.relation;
              const tier = getRelationTierInfo(rel);
              const cdMin = Math.max(0, entry.cooldownUntilTotalMin - totalElapsedMin);
              const perkActive = rel >= spec.perkThreshold;
              const fillPct = Math.abs(rel);
              const isCellmate = spec.cellNumber === cellAssignment.cell.cellNumber;

              return (
                <button
                  key={spec.id}
                  type="button"
                  onClick={() => onSelectInmate(spec.id)}
                  className={`w-full rounded-xl border p-3 text-left transition-colors cursor-pointer space-y-2 ${
                    isCellmate
                      ? 'border-sky-500/60 bg-sky-950/35 hover:border-sky-400'
                      : 'border-slate-800 bg-slate-900/85 hover:border-sky-400/60 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white flex flex-wrap items-center gap-1.5">
                        <span>
                          {spec.name} ·{' '}
                          <span className="font-normal text-slate-400">{spec.roleTitle}</span>
                        </span>
                        {isCellmate && (
                          <span className="rounded bg-sky-500/20 border border-sky-400/50 px-1.5 py-0.5 text-[9px] font-extrabold text-sky-200 uppercase">
                            Twoja cela
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">{spec.zoneLabel}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className={`text-xs font-mono font-bold tabular-nums ${tier.textClass}`}>
                        {rel > 0 ? `+${rel}` : rel} · {tier.label}
                      </span>
                      {cdMin > 0 && (
                        <span className="block text-[10px] font-mono text-slate-500">
                          Przerwa {Math.floor(cdMin / 60)}h {cdMin % 60}m
                        </span>
                      )}
                    </div>
                  </div>

                  {/* -100..+100 Center-Zero Bar */}
                  <div className="relative h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-slate-400/70 z-10"
                      style={{ left: '50%' }}
                    />
                    {rel >= 0 ? (
                      <div
                        className="absolute top-0 bottom-0 rounded-r-full transition-all"
                        style={{
                          left: '50%',
                          width: `${fillPct / 2}%`,
                          backgroundColor: tier.barHex,
                        }}
                      />
                    ) : (
                      <div
                        className="absolute top-0 bottom-0 rounded-l-full transition-all"
                        style={{
                          right: '50%',
                          width: `${fillPct / 2}%`,
                          backgroundColor: tier.barHex,
                        }}
                      />
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className={perkActive ? 'text-emerald-300 font-semibold' : 'text-slate-400'}>
                      {perkActive ? `✓ Bonus (+60): ${spec.perkTitle}` : `Cel +60: ${spec.perkTitle}`}
                    </span>
                    <span className="text-sky-400 font-semibold shrink-0">Otwórz kartę →</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Remaining Prison Block Inmates */}
          <div className="space-y-1.5 pt-1 border-t border-slate-800">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Pozostali osadzeni na oddziale ({PRISON_EXTRA_INMATES.length})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {PRISON_EXTRA_INMATES.map((ext) => {
                const isCellmate = ext.cellNumber === cellAssignment.cell.cellNumber;
                return (
                  <div
                    key={ext.id}
                    className={`rounded-lg border px-2.5 py-2 text-[11px] space-y-0.5 ${
                      isCellmate
                        ? 'border-sky-500/50 bg-sky-950/30'
                        : 'border-slate-800 bg-slate-900/75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-bold text-white truncate">
                        „{ext.nickname}” ({ext.name})
                      </span>
                      <span
                        className={`text-[9.5px] font-bold shrink-0 ${
                          isCellmate ? 'text-sky-300' : 'text-slate-400'
                        }`}
                      >
                        {isCellmate ? `Twoja ${ext.zoneLabel}` : ext.zoneLabel}
                      </span>
                    </div>
                    <p className="text-[10px] text-amber-300/85">{ext.sentenceLabel}</p>
                    <p className="text-[10px] text-slate-400 italic leading-snug">{ext.quote}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* 👮 STRAŻNICY SŁUŻBY WIĘZIENNEJ & PRZYDZIAŁ CELI */
        <div className="space-y-3">
          {/* Roll Call & Cell Transfer Actions */}
          <div className="rounded-xl border border-blue-500/40 bg-blue-950/30 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-blue-200 inline-flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-blue-400" />
                Służba Więzienna · Dyżur i przydział celi
              </span>
              <span className="text-[10px] font-mono text-sky-300">
                Twoja: {cellAssignment.cell.label}
              </span>
            </div>

            <button
              type="button"
              disabled={guardCheckedToday}
              onClick={handleReportToGuard}
              className="w-full min-h-[38px] rounded-xl border border-blue-400/50 bg-blue-700/80 hover:bg-blue-600 disabled:opacity-45 disabled:cursor-not-allowed px-3 py-1.5 text-xs font-bold text-white cursor-pointer transition-colors"
            >
              {guardCheckedToday
                ? '✓ Dzisiejszy apel u Sierż. Kowalczyka zaliczony'
                : '👮 Zamelduj się na apelu u Sierż. Kowalczyka (+3% sprawowania)'}
            </button>

            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                Prośba o przydzielenie do innej celi wieloosobowej:
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {PRISON_CELLS_CATALOG.map((cell) => {
                  const isCurrent = cell.cellNumber === cellAssignment.cell.cellNumber;
                  const mates = getPrisonCellAssignment({ assignedCellNumber: cell.cellNumber })
                    .allCellmateLabels;
                  return (
                    <button
                      key={cell.cellNumber}
                      type="button"
                      disabled={isCurrent}
                      onClick={() => handleRequestCellTransfer(cell.cellNumber)}
                      className={`rounded-xl border p-2 text-left transition-colors ${
                        isCurrent
                          ? 'border-sky-400 bg-sky-900/45 text-white cursor-default'
                          : 'border-slate-700 bg-slate-900/85 hover:border-blue-400/70 hover:bg-slate-800 text-slate-200 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                        <span>{cell.label}</span>
                        {isCurrent && (
                          <span className="text-[9px] text-sky-300 uppercase">Przydzielona</span>
                        )}
                      </div>
                      <p className="text-[9.5px] text-slate-400 leading-snug mt-0.5">
                        Więźniowie: {mates.join(', ')}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Active Guards List */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Strażnicy na służbie ({PRISON_GUARDS_CATALOG.length})
            </p>
            <div className="space-y-1.5">
              {PRISON_GUARDS_CATALOG.map((guard) => (
                <div
                  key={guard.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/85 px-3 py-2 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-blue-200">
                      👮 {guard.rank} {guard.name}{' '}
                      <span className="font-normal text-slate-400">· {guard.roleTitle}</span>
                    </p>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold ${
                        guard.strictness === 'Surowy'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          : guard.strictness === 'Sprawiedliwy'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                      }`}
                    >
                      {guard.strictness}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-sky-300/90">Patrol: {guard.zoneLabel}</p>
                  <p className="text-[10px] text-slate-400 leading-snug">{guard.shiftNote}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// INMATE CHARACTER INTERACTION CARD MODAL
// ============================================================================

interface PrisonInmateModalProps {
  save: SaveGame;
  inmateId: PrisonInmateId;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
}

export const PrisonInmateModal: React.FC<PrisonInmateModalProps> = ({
  save,
  inmateId,
  onUpdateSave,
  onClose,
  onToast,
}) => {
  const spec = getPrisonInmateSpec(inmateId);
  const prison = getPrisonState(save);
  const entry = prison.inmates[inmateId];
  const tier = getRelationTierInfo(entry.relation);
  const activeBehavior = getPrisonBehaviorSpec(prison.behavior);
  const treatables = getTreatablePrisonItems(save);
  const [selectedTreatId, setSelectedTreatId] = useState<string>(treatables[0]?.itemId || '');
  const [cichyPayMethod, setCichyPayMethod] = useState<'cigarettes' | 'cash'>('cigarettes');
  const [lastQuote, setLastQuote] = useState<string | null>(null);

  const totalMin = getTotalElapsedGameMinutes(save);
  const cooldownLeftMin = Math.max(0, entry.cooldownUntilTotalMin - totalMin);
  const isAngryMode = prison.behavior === 'angry';
  const talkPreview = spec.talkMatrix[prison.behavior];
  const perkUnlocked = entry.relation >= spec.perkThreshold;

  const effectiveTreatId = treatables.some((t) => t.itemId === selectedTreatId)
    ? selectedTreatId
    : treatables[0]?.itemId || '';

  const runAction = (
    action: 'talk' | 'gift' | 'workout' | 'confront' | 'cichy_trade',
    extra?: { itemId?: string; tradeId?: string; payMethod?: 'cigarettes' | 'cash' }
  ) => {
    const res = interactWithPrisonInmate(save, inmateId, action, extra);
    if (res.error) {
      playLiveSfx('lock_miss');
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    if (res.replyQuote) setLastQuote(res.replyQuote);
    playLiveSfx((res.relationDelta ?? 0) >= 0 ? 'success' : 'lock_miss');
    if (res.message) onToast((res.relationDelta ?? 0) >= 0 ? 'ok' : 'err', res.message);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-950 text-slate-100 p-5 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              {spec.name}{' '}
              <span className="text-sm font-medium text-slate-400">· {spec.roleTitle}</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">{spec.zoneLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-800 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Bio & Traits */}
        <div className="space-y-2 text-xs">
          <p className="text-slate-300 leading-relaxed">{spec.bio}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 px-3 py-2">
              <span className="block text-[10px] font-bold uppercase text-emerald-400">Lubi</span>
              <span className="text-slate-200">{spec.likesLabel}</span>
            </div>
            <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 px-3 py-2">
              <span className="block text-[10px] font-bold uppercase text-rose-400">Nie lubi</span>
              <span className="text-slate-200">{spec.dislikesLabel}</span>
            </div>
          </div>
        </div>

        {/* Relation Meter (-100 .. +100) */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Poziom relacji (-100 do +100)</span>
            <span className={`font-mono font-bold tabular-nums ${tier.textClass}`}>
              {entry.relation > 0 ? `+${entry.relation}` : entry.relation} · {tier.label}
            </span>
          </div>
          <div className="relative h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-slate-300/80 z-10"
              style={{ left: '50%' }}
            />
            {entry.relation >= 0 ? (
              <div
                className="absolute top-0 bottom-0 rounded-r-full transition-all duration-300"
                style={{
                  left: '50%',
                  width: `${Math.abs(entry.relation) / 2}%`,
                  backgroundColor: tier.barHex,
                }}
              />
            ) : (
              <div
                className="absolute top-0 bottom-0 rounded-l-full transition-all duration-300"
                style={{
                  right: '50%',
                  width: `${Math.abs(entry.relation) / 2}%`,
                  backgroundColor: tier.barHex,
                }}
              />
            )}
          </div>
          <div className="flex justify-between text-[10px] font-mono text-slate-500">
            <span>-100 Wróg</span>
            <span>0 Obojętny</span>
            <span>+100 Zaufany ziomek</span>
          </div>
        </div>

        {/* +60 Bonus Status */}
        <div
          className={`rounded-xl border p-3 text-xs space-y-1 ${
            perkUnlocked
              ? 'border-emerald-500/45 bg-emerald-950/35 text-emerald-100'
              : 'border-slate-800 bg-slate-900/60 text-slate-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <Sparkles className={`w-4 h-4 ${perkUnlocked ? 'text-emerald-400' : 'text-amber-400'}`} />
              Bonus od relacji +60: {spec.perkTitle}
            </span>
            <span
              className={`font-mono text-[10px] font-bold uppercase ${
                perkUnlocked ? 'text-emerald-300' : 'text-slate-400'
              }`}
            >
              {perkUnlocked ? 'Odblokowano' : `${Math.max(0, 60 - entry.relation)} pkt do celu`}
            </span>
          </div>
          <p className="text-[11px] opacity-85 leading-relaxed">{spec.perkDescription}</p>
        </div>

        {/* Last Spoken Reply Quote */}
        {lastQuote && (
          <div className="rounded-xl border border-sky-500/35 bg-sky-950/40 px-3 py-2 text-xs italic text-sky-100">
            {spec.name}: {lastQuote}
          </div>
        )}

        {/* Cooldown Indicator */}
        {cooldownLeftMin > 0 && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-950/40 px-3 py-2 text-xs text-amber-200 flex items-center gap-2">
            <Clock className="w-4 h-4 shrink-0" />
            <span>
              Kolejna rozmowa / akcja za{' '}
              <strong className="font-mono tabular-nums">
                {Math.floor(cooldownLeftMin / 60)}h {cooldownLeftMin % 60}m
              </strong>
              .
            </span>
          </div>
        )}

        {/* 4 Core Interactions */}
        <div className="space-y-2">
          {/* 1. 💬 Zagadaj */}
          <button
            type="button"
            disabled={cooldownLeftMin > 0}
            onClick={() => runAction('talk')}
            className="w-full min-h-[46px] rounded-xl border border-sky-500/40 bg-sky-950/50 hover:bg-sky-900/60 disabled:opacity-45 disabled:cursor-not-allowed px-3.5 py-2.5 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                <MessageSquare className="w-4 h-4 text-sky-400 shrink-0" />
                💬 Zagadaj ({activeBehavior.emoji} {activeBehavior.label})
              </span>
              <span
                className={`font-mono text-xs font-bold ${
                  talkPreview.delta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {talkPreview.delta >= 0 ? `+${talkPreview.delta}` : talkPreview.delta} relacji
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-300">{talkPreview.playerLine}</p>
          </button>

          {/* 2. 🚬 Poczęstuj papierosem / przekąską */}
          <div className="rounded-xl border border-emerald-500/35 bg-slate-900/75 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-white">
                <Cigarette className="w-4 h-4 text-emerald-400 shrink-0" />
                🚬 Poczęstuj papierosem / przekąską
              </span>
              <span className="font-mono text-xs font-bold text-emerald-300">+25 relacji</span>
            </div>

            {treatables.length === 0 ? (
              <p className="text-[11px] text-slate-400">
                Brak papierosów, e-papierosa ani przekąsek w Twoim Ekwipunku.
              </p>
            ) : (
              <div className="flex items-center gap-2">
                <select
                  value={effectiveTreatId}
                  onChange={(e) => setSelectedTreatId(e.target.value)}
                  className="flex-1 min-h-[38px] rounded-lg border border-slate-700 bg-slate-950 px-2.5 text-xs text-white"
                >
                  {treatables.map((item) => (
                    <option key={item.itemId} value={item.itemId}>
                      {item.spec.icon} {item.spec.name} (
                      {item.spec.isPack
                        ? `${item.packUnitsLeft ?? item.spec.packSize ?? 20} szt.`
                        : `×${item.quantity}`}
                      )
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={cooldownLeftMin > 0 || !effectiveTreatId}
                  onClick={() => runAction('gift', { itemId: effectiveTreatId })}
                  className="min-h-[38px] rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer shrink-0"
                >
                  Poczęstuj
                </button>
              </div>
            )}
          </div>

          {/* 3. 💪 Ćwicz razem na spacerniaku */}
          <button
            type="button"
            disabled={cooldownLeftMin > 0}
            onClick={() => runAction('workout')}
            className="w-full min-h-[44px] rounded-xl border border-amber-500/40 bg-amber-950/40 hover:bg-amber-900/50 disabled:opacity-45 disabled:cursor-not-allowed px-3.5 py-2 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                <Dumbbell className="w-4 h-4 text-amber-400 shrink-0" />
                💪 Ćwicz razem na spacerniaku
              </span>
              <span className="font-mono text-[11px] font-bold text-amber-300">
                +{inmateId === 'borys' || prison.inmates.borys.relation >= 60 ? 5 : 4} Siły · -14% ⚡
              </span>
            </div>
          </button>

          {/* 4. 👊 Postaw się / Zaczep (active only when behavior === 'angry') */}
          <button
            type="button"
            disabled={!isAngryMode || cooldownLeftMin > 0}
            onClick={() => runAction('confront')}
            className={`w-full min-h-[44px] rounded-xl border px-3.5 py-2 text-left transition-colors ${
              isAngryMode && cooldownLeftMin === 0
                ? 'border-rose-500/60 bg-rose-950/60 hover:bg-rose-900/70 text-white cursor-pointer'
                : 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed opacity-65'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-bold">
                <Swords className="w-4 h-4 text-rose-400 shrink-0" />
                👊 Postaw się / Zaczep
              </span>
              <span className="text-[10px] font-semibold">
                {isAngryMode ? 'Ryzyko kary +1..+3 dni' : 'Wymaga: 😠 Wkurzony'}
              </span>
            </div>
          </button>
        </div>

        {/* Cichy Contraband Exchange Section */}
        {inmateId === 'cichy' && (
          <div className="rounded-xl border border-teal-500/40 bg-teal-950/25 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-300">
                <ShieldAlert className="w-4 h-4" />
                Handel Cichego (od +60 relacji)
              </span>
              <div className="inline-flex rounded-lg border border-slate-700 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setCichyPayMethod('cigarettes')}
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold cursor-pointer ${
                    cichyPayMethod === 'cigarettes' ? 'bg-teal-600 text-white' : 'text-slate-400'
                  }`}
                >
                  <Cigarette className="w-3 h-3" />
                  Papierosy
                </button>
                <button
                  type="button"
                  onClick={() => setCichyPayMethod('cash')}
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold cursor-pointer ${
                    cichyPayMethod === 'cash' ? 'bg-teal-600 text-white' : 'text-slate-400'
                  }`}
                >
                  <Banknote className="w-3 h-3" />
                  Gotówka ({formatPLN(save.cashBalance ?? 0)})
                </button>
              </div>
            </div>

            {!perkUnlocked ? (
              <p className="text-[11px] text-slate-400">
                Zdobądź co najmniej <strong>+60 relacji</strong> z Cichym, aby wymieniać papierosy lub gotówkę na kawę i odpoczynek.
              </p>
            ) : (
              <div className="space-y-1.5">
                {CICHY_PRISON_TRADES.map((tr) => (
                  <div
                    key={tr.id}
                    className="rounded-lg border border-slate-800 bg-slate-950/75 px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white">
                        {tr.icon} {tr.title}
                      </p>
                      <p className="text-[10px] text-slate-400">{tr.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runAction('cichy_trade', { tradeId: tr.id, payMethod: cichyPayMethod })
                      }
                      className="min-h-[34px] rounded-lg bg-teal-600 hover:bg-teal-500 px-2.5 py-1 text-[11px] font-bold text-white shrink-0 cursor-pointer"
                    >
                      {cichyPayMethod === 'cigarettes'
                        ? `${tr.cigCost} szt.`
                        : formatPLN(tr.cashCost)}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
