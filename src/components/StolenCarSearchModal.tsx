import React from 'react';
import { Banknote, Briefcase, CheckCircle2, FileText, Package, Radar, Search, X } from 'lucide-react';
import { OwnedCar } from '../game/cars';
import { StolenCarSearchResult } from '../game/carjackingSystem';
import { formatPLN } from '../game/catalog';

interface StolenCarSearchModalProps {
  car: OwnedCar;
  searchResult: StolenCarSearchResult | null;
  onPerformSearch: () => void;
  onClose: () => void;
}

export const StolenCarSearchModal: React.FC<StolenCarSearchModalProps> = ({
  car,
  searchResult,
  onPerformSearch,
  onClose,
}) => {
  const alreadySearched = Boolean(car.stolenCarSearched);
  const showResults = Boolean(searchResult || alreadySearched);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-amber-500/50 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-gradient-to-r from-amber-950/70 via-slate-900 to-slate-950">
          <div className="min-w-0 flex items-center gap-2">
            <Search className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-black text-white truncate">
                Przeszukanie skradzionego pojazdu
              </div>
              <div className="text-[10px] text-slate-300 truncate">
                {car.config.brand} {car.config.modelName}{' '}
                <span className="ml-1 rounded bg-white px-1 font-mono text-[9px] font-black text-slate-950">
                  {car.plateNumber}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij"
            className="w-7 h-7 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3">
          {!showResults ? (
            <>
              <p className="text-xs text-slate-300 leading-relaxed">
                Możesz szybko przeszukać wnętrze i bagażnik przejętego{' '}
                <strong className="text-white">
                  {car.config.brand} {car.config.modelName}
                </strong>{' '}
                w poszukiwaniu gotówki, przedmiotów oraz dokumentów pojazdu.
              </p>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5">
                  <div className="text-base">🧤</div>
                  <div className="text-[10px] font-bold text-slate-200 mt-1">Schowek i konsola</div>
                  <div className="text-[9px] text-slate-400">Gotówka, dokumenty, GPS</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5">
                  <div className="text-base">💺</div>
                  <div className="text-[10px] font-bold text-slate-200 mt-1">Kabina i fotele</div>
                  <div className="text-[9px] text-slate-400">Przedmioty do plecaka</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5">
                  <div className="text-base">🧳</div>
                  <div className="text-[10px] font-bold text-slate-200 mt-1">Bagażnik</div>
                  <div className="text-[9px] text-slate-400">Torby, elektronika, łup</div>
                </div>
              </div>

              <button
                type="button"
                onClick={onPerformSearch}
                className="w-full min-h-[42px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs px-4 py-2.5 cursor-pointer inline-flex items-center justify-center gap-2 shadow-lg"
              >
                <Search className="w-4 h-4 shrink-0" />
                <span>Przeszukaj cały pojazd teraz</span>
              </button>
            </>
          ) : (
            <>
              {searchResult ? (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {searchResult.totalCashGained > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/60 bg-emerald-950/80 px-2.5 py-1 text-xs font-black text-emerald-300">
                        <Banknote className="w-3.5 h-3.5" />
                        +{formatPLN(searchResult.totalCashGained)} w gotówce
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-300">
                        Brak ukrytej gotówki
                      </span>
                    )}
                    {searchResult.foundDocuments && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-sky-500/60 bg-sky-950/80 px-2 py-1 text-[10px] font-bold text-sky-200">
                        <FileText className="w-3 h-3" />
                        Dokumenty (+2% w Dziupli)
                      </span>
                    )}
                    {searchResult.foundGpsTracker && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-rose-500/70 bg-rose-950/85 px-2 py-1 text-[10px] font-bold text-rose-200">
                        <Radar className="w-3 h-3" />
                        Nadajnik GPS!
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5 text-[11px]">
                    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-0.5">
                        🧤 Schowek pasażera i konsola
                      </div>
                      <div className="text-slate-200">{searchResult.compartments.glovebox}</div>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-0.5 flex items-center gap-1">
                        <Package className="w-3 h-3" />
                        <span>Kabina i przestrzeń pod fotelami</span>
                      </div>
                      <div className="text-slate-200">{searchResult.compartments.cabin}</div>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-0.5 flex items-center gap-1">
                        <Briefcase className="w-3 h-3" />
                        <span>Bagażnik pojazdu</span>
                      </div>
                      <div className="text-slate-200">{searchResult.compartments.trunk}</div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/35 p-3 text-xs text-emerald-100 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Pojazd został już przeszukany</span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">
                    {car.stolenSearchSummary || 'Wszystkie skrytki i bagażnik zostały sprawdzone.'}
                  </p>
                  {car.stolenSearchHasDocs && (
                    <p className="text-[11px] text-sky-300 font-semibold">
                      📄 Posiadasz dokumenty pojazdu ze schowka (+2% przy sprzedaży w Dziupli).
                    </p>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[38px] rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-4 py-2 cursor-pointer"
              >
                Wróć za kierownicę
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
