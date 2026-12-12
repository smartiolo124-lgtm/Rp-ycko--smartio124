import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  DoorOpen,
  FileText,
  Gavel,
  Home,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { formatPLN, formatShortDatePL } from '../game/catalog';
import {
  dismissCompletedHomeSearchWarrant,
  executeHomeSearchWarrant,
} from '../game/engine';
import { HomeSearchWarrantRecord, SaveGame } from '../game/types';

interface HomeSearchWarrantModalProps {
  save: SaveGame;
  warrant: HomeSearchWarrantRecord;
  onUpdateSave: (next: SaveGame) => void;
  onOpenMSad?: () => void;
}

export const HomeSearchWarrantModal: React.FC<HomeSearchWarrantModalProps> = ({
  save,
  warrant,
  onUpdateSave,
  onOpenMSad,
}) => {
  const isPresented = warrant.phase === 'warrant_presented';
  const foundEvidence = Boolean(warrant.foundEvidence);
  const seizedItems = warrant.seizedItems || [];
  const roomsChecked = warrant.roomsChecked || [];

  const basisBadgeLabel =
    warrant.triggerBasis === 'both'
      ? 'Wysokie podejrzenie + niedawna karalność za podobne czyny'
      : warrant.triggerBasis === 'recent_similar_conviction'
        ? 'Niedawna karalność za podobne przestępstwa'
        : 'Skrajnie wysokie podejrzenie sprawstwa';

  const handleStartSearch = () => {
    const res = executeHomeSearchWarrant(save);
    onUpdateSave(res.nextState);
  };

  const handleCloseProtocol = () => {
    onUpdateSave(dismissCompletedHomeSearchWarrant(save));
  };

  const handleOpenCourt = () => {
    onUpdateSave(dismissCompletedHomeSearchWarrant(save));
    onOpenMSad?.();
  };

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-700/90 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden">
        {/* Official Court & Police Header */}
        <div
          className={`px-5 py-4 border-b flex items-start justify-between gap-3 shrink-0 ${
            isPresented
              ? 'bg-gradient-to-r from-[#0d1b3e] via-[#1a223f] to-[#3b0f1b] border-rose-500/40'
              : foundEvidence
                ? 'bg-gradient-to-r from-rose-950 via-slate-950 to-rose-950 border-rose-500/40'
                : 'bg-gradient-to-r from-emerald-950 via-slate-950 to-slate-900 border-emerald-500/40'
          }`}
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
              <span
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 ${
                  isPresented
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                    : foundEvidence
                      ? 'bg-rose-500/25 text-rose-200 border border-rose-500/50'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                }`}
              >
                {isPresented ? (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5" />
                    POLICJA · NAKAZ SĄDU
                  </>
                ) : foundEvidence ? (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5" />
                    ZABEZPIECZONO DOWODY
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    BRAK DOWODÓW · UMORZENIE
                  </>
                )}
              </span>
              <span className="font-mono text-slate-300">{warrant.warrantNumber}</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-tight">
              {isPresented
                ? 'Policja wchodzi do mieszkania z nakazem przeszukania'
                : foundEvidence
                  ? 'Protokół przeszukania: znaleziono dowody przestępstwa'
                  : 'Protokół przeszukania: mieszkanie czyste'}
            </h2>
            <p className="text-xs text-slate-300">
              {warrant.courtName} · Data wydania: {formatShortDatePL(warrant.issuedDate)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
            {isPresented ? (
              <Gavel className="w-5 h-5 text-amber-300" />
            ) : foundEvidence ? (
              <Scale className="w-5 h-5 text-rose-400" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            )}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs sm:text-sm">
          {isPresented ? (
            <>
              {/* Insufficient Direct Evidence Notice */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>Sprawa: {warrant.crimeLabel}</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Policja nie zebrała wystarczających dowodów bezpośrednich na miejscu zdarzenia, jednak ze względu na <strong className="text-white">przypadek skrajny</strong> Sąd Rejonowy podpisał nakaz przeszukania Twojego mieszkania w poszukiwaniu przedmiotów mogących mieć związek z kradzieżą.
                </p>
              </div>

              {/* Exact Court Basis */}
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                    <Scale className="w-4 h-4 shrink-0 text-amber-400" />
                    Podstawa wydania nakazu przez Sąd
                  </span>
                  <span className="text-[10px] font-semibold text-amber-300 uppercase">
                    {basisBadgeLabel}
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs text-amber-100/90 list-disc pl-4">
                  {warrant.triggerReasons.map((reason, i) => (
                    <li key={i} className="leading-snug">
                      {reason}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Scope of Search */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                  <Search className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>Zakres czynności funkcjonariuszy</span>
                </div>
                <ul className="space-y-1 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <Home className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Szafa, przedpokój i plecak (narzędzia włamaniowe, sprzęt z Militaria, walizka do kradzieży aut)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Home className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Sypialnia (schowek pod łóżkiem) oraz schowek gospodarczy (części samochodowe)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Home className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Garaż przypisany do mieszkania (niezarejestrowane / skradzione pojazdy)</span>
                  </li>
                </ul>
                <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-800">
                  Nakaz obejmuje wyłącznie Twoje mieszkanie i garaż domowy. Nieruchomości nieujawnione w aktach (np. dziupla poza miastem) nie podlegają temu przeszukaniu.
                </p>
              </div>
            </>
          ) : (
            <>
              {/* Outcome Banner */}
              <div
                className={`rounded-xl border p-3.5 text-xs leading-relaxed ${
                  foundEvidence
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-100'
                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
                }`}
              >
                {warrant.outcomeSummary}
              </div>

              {/* Rooms Inspected */}
              {roomsChecked.length > 0 && (
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 space-y-2">
                  <div className="text-xs font-bold text-slate-200">
                    Sprawdzone pomieszczenia i schowki
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-300">
                    {roomsChecked.map((room, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-1.5 flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        <span>{room}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Seized Evidence Items */}
              {foundEvidence && seizedItems.length > 0 && (
                <div className="rounded-xl border border-rose-500/40 bg-slate-900/90 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-rose-300">
                      Zabezpieczone i skonfiskowane przedmioty ({seizedItems.length})
                    </span>
                    {warrant.resultingCaseNumber && (
                      <span className="font-mono text-[11px] text-amber-300 font-bold">
                        mSĄD: {warrant.resultingCaseNumber}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {seizedItems.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-slate-800 bg-slate-950/90 px-3 py-2 flex items-start justify-between gap-2 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="font-semibold text-white">{item.label}</div>
                          <div className="text-[11px] text-slate-400">
                            Znaleziono: {item.locationFound}
                          </div>
                        </div>
                        <div className="text-right shrink-0 space-y-0.5">
                          <span
                            className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                              item.evidenceWeight === 'high'
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            }`}
                          >
                            {item.evidenceWeight === 'high' ? 'Kluczowy dowód' : 'Poszlaka'}
                          </span>
                          {typeof item.estimatedValue === 'number' && item.estimatedValue > 0 && (
                            <div className="font-mono tabular-nums text-[11px] text-slate-400">
                              {formatPLN(item.estimatedValue)}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {warrant.hideoutRemainedSafe && (
                <div className="rounded-xl border border-sky-500/30 bg-sky-950/30 px-3.5 py-2.5 text-[11px] text-sky-200">
                  Twoja dziupla poza miastem nie figurowała w nakazie sądowym — ukryte tam pojazdy i gotówka pozostały bezpieczne.
                </div>
              )}
            </>
          )}
        </div>

        {/* Action Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-900/90 flex flex-wrap items-center justify-end gap-2 shrink-0">
          {isPresented ? (
            <button
              type="button"
              onClick={handleStartSearch}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg cursor-pointer transition-colors"
            >
              <DoorOpen className="w-4 h-4" />
              <span>Wpuść policję i rozpocznij przeszukanie (Nakaz Sądu)</span>
            </button>
          ) : (
            <>
              {foundEvidence && onOpenMSad && (
                <button
                  type="button"
                  onClick={handleOpenCourt}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0d1b3e] border border-[#eab308]/60 hover:bg-[#162957] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#fde047] cursor-pointer transition-colors"
                >
                  <Scale className="w-4 h-4" />
                  <span>Otwórz mSĄD ({warrant.resultingCaseNumber || 'Sprawa'})</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCloseProtocol}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-4 py-2.5 text-xs sm:text-sm font-bold text-white cursor-pointer transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Podpisz protokół i zamknij</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
