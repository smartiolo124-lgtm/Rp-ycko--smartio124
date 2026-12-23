import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, Search, ShieldAlert, X } from 'lucide-react';
import {
  CRIME_REGULATIONS,
  filterCrimeRegulations,
  type CrimeRegulationItem,
  type CrimeSeverityColor,
} from '../game/crimeActivation';

interface CrimeActivationModalProps {
  isOpen: boolean;
  playerAgeYears: number;
  onAccept: () => void;
  onDecline: () => void;
}

function getSeverityDotElements(severity: CrimeSeverityColor): React.ReactNode {
  if (severity === 'yellow') {
    return (
      <span
        aria-label="Żółty"
        className="inline-block w-3 h-3 rounded-full bg-yellow-400 ring-2 ring-yellow-400/30 shrink-0"
      />
    );
  }
  if (severity === 'orange') {
    return (
      <span
        aria-label="Pomarańczowy"
        className="inline-block w-3 h-3 rounded-full bg-orange-500 ring-2 ring-orange-500/30 shrink-0"
      />
    );
  }
  if (severity === 'red') {
    return (
      <span
        aria-label="Czerwony"
        className="inline-block w-3 h-3 rounded-full bg-red-500 ring-2 ring-red-500/35 shrink-0"
      />
    );
  }
  if (severity === 'yellow_orange') {
    return (
      <span className="inline-flex items-center gap-1 shrink-0" aria-label="Żółty / Pomarańczowy">
        <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 ring-1 ring-yellow-300/40" />
        <span className="w-2.5 h-2.5 rounded-full bg-orange-500 ring-1 ring-orange-400/40" />
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 shrink-0" aria-label="Pomarańczowy / Czerwony">
      <span className="w-2.5 h-2.5 rounded-full bg-orange-500 ring-1 ring-orange-400/40" />
      <span className="w-2.5 h-2.5 rounded-full bg-red-500 ring-1 ring-red-400/40" />
    </span>
  );
}

function getCardToneClass(severity: CrimeSeverityColor): string {
  switch (severity) {
    case 'yellow':
      return 'border-yellow-400/35 bg-yellow-500/[0.06]';
    case 'yellow_orange':
      return 'border-amber-400/35 bg-amber-500/[0.06]';
    case 'orange':
      return 'border-orange-500/40 bg-orange-500/[0.07]';
    case 'orange_red':
      return 'border-orange-500/45 bg-gradient-to-r from-orange-500/[0.07] to-red-500/[0.08]';
    case 'red':
      return 'border-red-500/45 bg-red-500/[0.08]';
  }
}

function getBadgeTextClass(severity: CrimeSeverityColor): string {
  switch (severity) {
    case 'yellow':
      return 'text-yellow-300 border-yellow-400/40 bg-yellow-500/15';
    case 'yellow_orange':
      return 'text-amber-300 border-amber-400/40 bg-amber-500/15';
    case 'orange':
      return 'text-orange-300 border-orange-500/40 bg-orange-500/15';
    case 'orange_red':
      return 'text-rose-200 border-orange-400/45 bg-orange-500/15';
    case 'red':
      return 'text-red-300 border-red-500/45 bg-red-500/15';
  }
}

export const CrimeActivationModal: React.FC<CrimeActivationModalProps> = ({
  isOpen,
  playerAgeYears,
  onAccept,
  onDecline,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [isChecked, setIsChecked] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSearchQuery('');
    setHasScrolledToBottom(false);
    setIsChecked(false);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [isOpen]);

  // Prevent accidental Escape key closing; player must choose Accept or Decline
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen]);

  const filteredItems: CrimeRegulationItem[] = useMemo(
    () => filterCrimeRegulations(searchQuery),
    [searchQuery]
  );

  const isSearchActive = searchQuery.trim().length > 0;

  const checkScrollCompletion = () => {
    const el = scrollRef.current;
    if (!el) return;
    // Searching paragraphs NEVER satisfies reading the full regulations
    if (searchQuery.trim().length > 0) return;
    if (el.scrollHeight <= el.clientHeight + 8) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 16) {
      setHasScrolledToBottom(true);
    }
  };

  if (!isOpen) return null;

  const canAccept = hasScrolledToBottom && isChecked;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="crime-activation-title"
      className="fixed inset-0 z-[220] flex flex-col bg-slate-950/95 backdrop-blur-md text-slate-100 select-none"
      // Intentionally do NOT close on backdrop click
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mx-auto flex h-full w-full max-w-4xl flex-col overflow-hidden bg-slate-950 sm:my-4 sm:h-[calc(100%-2rem)] sm:rounded-2xl sm:border sm:border-red-500/40 sm:shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
        {/* Top Warning Header */}
        <div className="shrink-0 border-b border-red-500/35 bg-gradient-to-b from-red-950/85 via-slate-950 to-slate-950 px-4 pt-4 pb-3 sm:px-6">
          <div className="flex flex-col items-center text-center gap-1.5">
            <div className="inline-flex items-center gap-2 text-red-400">
              <AlertTriangle className="w-6 h-6 sm:w-7 sm:h-7 animate-pulse shrink-0" />
              <span className="text-xl sm:text-2xl font-black tracking-[0.14em] uppercase text-red-400">
                !!! UWAGA !!!
              </span>
              <AlertTriangle className="w-6 h-6 sm:w-7 sm:h-7 animate-pulse shrink-0" />
            </div>
            <h1
              id="crime-activation-title"
              className="text-lg sm:text-2xl font-black tracking-wide uppercase text-white"
            >
              AKTYWACJA PRZESTĘPSTW
            </h1>
            <p className="max-w-2xl text-xs sm:text-sm leading-relaxed text-slate-300 mt-0.5">
              Aktywacja tego trybu umożliwia korzystanie z mechanik przestępczości. Każde wykroczenie może wiązać się z konsekwencjami ze strony policji, sądu oraz systemu karnego.
            </p>
          </div>

          {/* Severity Color Legend */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 rounded-xl border border-slate-800 bg-slate-900/75 px-3 py-2 text-[11px] sm:text-xs">
            <div className="flex items-center gap-1.5 font-bold text-yellow-300">
              <span>🟡</span>
              <span>ŻÓŁTY – lekkie przewinienia</span>
            </div>
            <div className="flex items-center gap-1.5 font-bold text-orange-300">
              <span>🟠</span>
              <span>POMARAŃCZOWY – poważne przewinienia</span>
            </div>
            <div className="flex items-center gap-1.5 font-bold text-red-300">
              <span>🔴</span>
              <span>CZERWONY – bardzo poważne przestępstwa</span>
            </div>
          </div>

          {/* Live Search Bar */}
          <div className="mt-3 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Wyszukaj paragraf lub przestępstwo..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900/95 pl-9 pr-9 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Wyczyść wyszukiwanie"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {isSearchActive && (
            <p className="mt-1.5 text-[11px] font-semibold text-amber-300 text-center">
              Tryb wyszukiwania ({filteredItems.length}/{CRIME_REGULATIONS.length}). Aby zaliczyć przeczytanie regulaminu, wyczyść wyszukiwarkę i przewiń pełną listę do samego końca.
            </p>
          )}
        </div>

        {/* Scrollable Regulations List */}
        <div
          ref={scrollRef}
          onScroll={checkScrollCompletion}
          className="flex-1 min-h-0 overflow-y-auto px-4 py-3 sm:px-6 sm:py-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-800">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-black uppercase tracking-wider text-slate-200">
              <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
              <span>REGULAMIN PRZESTĘPSTW ({CRIME_REGULATIONS.length} paragrafów)</span>
            </div>
            {playerAgeYears < 18 && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/45 bg-amber-500/15 px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-amber-200 whitespace-nowrap">
                <Lock className="w-3 h-3" />
                Wiek: {playerAgeYears} lat (§4 kradzieże aut od 18 lat)
              </span>
            )}
          </div>

          {filteredItems.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 py-10 px-4 text-center text-sm text-slate-400">
              Nie znaleziono paragrafu ani przestępstwa pasującego do „{searchQuery}”.
            </div>
          ) : (
            filteredItems.map((item) => (
              <article
                key={item.id}
                className={`rounded-xl border p-3 sm:p-3.5 transition ${getCardToneClass(item.severity)}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {getSeverityDotElements(item.severity)}
                    <h2 className="text-sm sm:text-base font-black text-white leading-snug">
                      <span className="text-slate-300 font-mono mr-1.5">{item.paragraph}.</span>
                      {item.title}
                    </h2>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] sm:text-[11px] font-extrabold tracking-wide whitespace-nowrap ${getBadgeTextClass(
                      item.severity
                    )}`}
                  >
                    {item.severityBadge}
                  </span>
                </div>

                <p className="mt-1.5 text-xs text-slate-300">
                  <span className="font-bold text-slate-400">Kategoria: </span>
                  <span className="font-semibold text-slate-200">{item.severityLabel}</span>
                </p>
                <p className="mt-1 text-xs sm:text-[13px] leading-relaxed text-slate-200">
                  <span className="font-bold text-slate-400">Konsekwencje: </span>
                  {item.consequences}
                </p>

                {item.ageRestricted18Plus && (
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-200">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {playerAgeYears < 18
                        ? 'Ograniczenie wiekowe: kradzieże samochodów odblokują się automatycznie po ukończeniu 18 lat.'
                        : 'Wiek zweryfikowany (18+): §4 będzie dostępny po aktywacji trybu.'}
                    </span>
                  </div>
                )}
              </article>
            ))
          )}

          {/* End-of-regulations marker */}
          {!isSearchActive && (
            <div className="mt-4 rounded-xl border border-slate-700/80 bg-slate-900/90 px-4 py-3 text-center">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-slate-300">
                <CheckCircle2
                  className={`w-4 h-4 ${
                    hasScrolledToBottom ? 'text-emerald-400' : 'text-slate-500'
                  }`}
                />
                <span>
                  {hasScrolledToBottom
                    ? 'Dotarłeś do końca regulaminu. Możesz teraz zaznaczyć oświadczenie poniżej.'
                    : 'Koniec Regulaminu Przestępstw (§1–§15).'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Confirmation & Action Bar */}
        <div className="shrink-0 border-t border-slate-800 bg-slate-950/95 px-4 py-3 sm:px-6 sm:py-4 space-y-3">
          {/* Mandatory Read Checkbox */}
          <label
            className={`flex items-start sm:items-center gap-3 rounded-xl border px-3 py-2.5 transition ${
              hasScrolledToBottom
                ? isChecked
                  ? 'border-emerald-500/60 bg-emerald-500/10 cursor-pointer'
                  : 'border-slate-600 bg-slate-900 hover:border-emerald-400/60 cursor-pointer'
                : 'border-slate-800 bg-slate-900/50 opacity-60 cursor-not-allowed'
            }`}
          >
            <input
              type="checkbox"
              disabled={!hasScrolledToBottom}
              checked={isChecked}
              onChange={(e) => {
                if (!hasScrolledToBottom) return;
                setIsChecked(e.target.checked);
              }}
              className="mt-0.5 sm:mt-0 h-5 w-5 rounded border-slate-600 accent-emerald-500 cursor-pointer disabled:cursor-not-allowed shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold text-white">
                Zapoznałem/am się z całym regulaminem
              </div>
              {!hasScrolledToBottom && (
                <div className="text-[11px] font-semibold text-amber-300 mt-0.5">
                  Najpierw przewiń cały regulamin (§1–§15) do samego końca.
                </div>
              )}
            </div>
          </label>

          {/* Bottom-Right Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={!canAccept}
              onClick={() => {
                if (!canAccept) return;
                onAccept();
              }}
              className={`min-h-[44px] rounded-xl px-5 py-2.5 text-xs sm:text-sm font-black tracking-wide uppercase transition whitespace-nowrap ${
                canAccept
                  ? 'bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white shadow-lg shadow-emerald-900/40 cursor-pointer'
                  : 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-70'
              }`}
            >
              AKCEPTUJĘ I AKTYWUJĘ
            </button>
            <button
              type="button"
              onClick={onDecline}
              className="min-h-[44px] rounded-xl bg-red-600 hover:bg-red-500 active:scale-[0.98] px-5 py-2.5 text-xs sm:text-sm font-black tracking-wide uppercase text-white shadow-lg shadow-red-900/40 transition whitespace-nowrap cursor-pointer"
            >
              REZYGNUJĘ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
