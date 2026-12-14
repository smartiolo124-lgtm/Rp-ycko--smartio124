import React, { useMemo, useState } from 'react';
import { Briefcase, Check, Copy, FileText, Printer, X } from 'lucide-react';
import { formatDatePL, formatPLN } from '../game/catalog';
import {
  buildUnifiedCareerHistory,
  generateCertificateNumber,
  generateEmployerRegistryIds,
  getCareerSummaryStats,
} from '../game/careerHistory';
import { CareerEmploymentType, CareerHistoryEntry, SaveGame } from '../game/types';

interface CareerHistoryPanelProps {
  save: SaveGame;
}

type CareerFilterKey = 'all' | 'etat' | 'dorywcza' | 'retail_courier' | 'specialized';

const TYPE_LABELS: Record<CareerEmploymentType, string> = {
  etat: 'Etat (Umowa o pracę)',
  dorywcza: 'Praca dorywcza',
  zabka: 'Handel (Żabka)',
  inpost: 'Kurier (InPost)',
  trucking: 'Transport ciężki',
  police: 'Służba publiczna (Policja)',
  uber: 'Przewóz osób (Uber/Bolt)',
};

const STATUS_DISPLAY: Record<
  CareerHistoryEntry['status'],
  { label: string; className: string }
> = {
  active: {
    label: 'Trwa obecnie',
    className: 'text-emerald-700 dark:text-emerald-400',
  },
  quit: {
    label: 'Wypowiedzenie pracownika',
    className: 'text-slate-700 dark:text-slate-300',
  },
  switched: {
    label: 'Zmiana stanowiska',
    className: 'text-sky-700 dark:text-sky-400',
  },
  fired_disciplinary: {
    label: 'Zwolnienie dyscyplinarne',
    className: 'text-rose-700 dark:text-rose-400',
  },
  completed: {
    label: 'Zakończono',
    className: 'text-slate-700 dark:text-slate-300',
  },
};

function formatTenure(entry: CareerHistoryEntry): string {
  const parts: string[] = [];
  if (entry.monthsWorked > 0) {
    parts.push(`${entry.monthsWorked} mies.`);
  }
  if (entry.shiftsCompleted > 0) {
    parts.push(
      entry.employmentType === 'trucking'
        ? `${entry.shiftsCompleted} fracht.`
        : entry.employmentType === 'uber'
          ? `${entry.shiftsCompleted} kurs.`
          : `${entry.shiftsCompleted} zmian`
    );
  }
  return parts.length > 0 ? parts.join(' · ') : 'Rozpoczęto';
}

export const CareerHistoryPanel: React.FC<CareerHistoryPanelProps> = ({ save }) => {
  const [filter, setFilter] = useState<CareerFilterKey>('all');
  const [selectedCertEntry, setSelectedCertEntry] = useState<CareerHistoryEntry | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const allEntries = useMemo(() => buildUnifiedCareerHistory(save), [save]);
  const summary = useMemo(() => getCareerSummaryStats(allEntries), [allEntries]);

  const filteredEntries = useMemo(() => {
    if (filter === 'all') return allEntries;
    if (filter === 'etat') return allEntries.filter((e) => e.employmentType === 'etat');
    if (filter === 'dorywcza') return allEntries.filter((e) => e.employmentType === 'dorywcza');
    if (filter === 'retail_courier') {
      return allEntries.filter(
        (e) => e.employmentType === 'zabka' || e.employmentType === 'inpost'
      );
    }
    return allEntries.filter(
      (e) =>
        e.employmentType === 'trucking' ||
        e.employmentType === 'police' ||
        e.employmentType === 'uber'
    );
  }, [allEntries, filter]);

  const handleCopyCertificate = async (entry: CareerHistoryEntry) => {
    const reg = generateEmployerRegistryIds(entry.employer);
    const certNumber =
      entry.certificateNumber ||
      generateCertificateNumber(entry.endDate || save.currentDate, `${entry.id}-${entry.employer}`);
    const isActive = entry.status === 'active';
    const docTitle = isActive
      ? 'ZAŚWIADCZENIE O ZATRUDNIENIU I ZAROBKACH'
      : 'ŚWIADECTWO PRACY';
    const text = [
      `${docTitle} · Nr ${certNumber}`,
      `Pracodawca: ${entry.employer} (NIP: ${reg.nip}, REGON: ${reg.regon})`,
      `Pracownik: ${save.playerName} · PESEL: ${save.pesel || '—'} · Ur. ${formatDatePL(save.birthDate)}`,
      `Stanowisko: ${entry.title} (${entry.contractLabel})`,
      `Okres: ${formatDatePL(entry.startDate)} – ${entry.endDate ? formatDatePL(entry.endDate) : 'trwa nadal'}`,
      `Staż: ${formatTenure(entry)}`,
      `Łączne zarobki: ${formatPLN(entry.totalEarnedNetPln)} netto (${formatPLN(entry.totalEarnedGrossPln)} brutto)`,
      `Tryb / Status: ${entry.terminationModeLabel}`,
      entry.certificateNote ? `Uwagi: ${entry.certificateNote}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopiedId(entry.id);
        setTimeout(() => setCopiedId((cur) => (cur === entry.id ? null : cur)), 2000);
      }
    } catch {
      // Clipboard might be restricted in sandboxed iframes
    }
  };

  return (
    <section
      aria-label="Historia kariery zawodowej i świadectwa pracy"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
    >
      {/* Header & KPI Strip */}
      <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Akta osobowe pracownika · Rejestr zatrudnienia i dokumentacja kadrowa
          </p>
          <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            Historia kariery zawodowej i świadectwa pracy
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
            Kompletny wykaz dotychczasowych i obecnych stanowisk, skumulowanych zarobków oraz
            urzędowych świadectw pracy wystawionych przy zakończeniu umowy.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 border-t border-slate-100 dark:border-slate-800 pt-4 lg:border-t-0 lg:pt-0 shrink-0">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Stanowiska</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {summary.totalPositions}
              {summary.activePositions > 0 && (
                <span className="ml-1.5 text-xs font-normal text-emerald-700 dark:text-emerald-400">
                  ({summary.activePositions} akt.)
                </span>
              )}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Zarobki netto</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              {formatPLN(summary.totalNetEarned)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Zarobki brutto</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-800 dark:text-slate-200">
              {formatPLN(summary.totalGrossEarned)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Świadectwa pracy</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {summary.certificatesCount}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="px-5 sm:px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
          {[
            { key: 'all' as const, label: `Wszystkie (${allEntries.length})` },
            { key: 'etat' as const, label: 'Etaty' },
            { key: 'dorywcza' as const, label: 'Dorywcze' },
            { key: 'retail_courier' as const, label: 'Żabka & InPost' },
            { key: 'specialized' as const, label: 'Transport / Służby / Taxi' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filter === tab.key
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          Łącznie zmian / zleceń: {summary.totalShifts}
        </p>
      </div>

      {/* Career List / Table */}
      {filteredEntries.length === 0 ? (
        <div className="p-8 sm:p-10 text-center space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-400">
            <Briefcase className="w-5 h-5" />
          </div>
          <h4 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Brak zapisanych wpisów w tej kategorii
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            Zatrudnij się na etacie, wykonaj zlecenie dorywcze, pracuj w Żabce, InPost lub w
            transporcie ciężkim, aby zbudować historię kariery i odbierać świadectwa pracy.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {filteredEntries.map((entry) => {
            const statusMeta = STATUS_DISPLAY[entry.status];
            const hasClosedCertificate = entry.status !== 'active';

            return (
              <div
                key={entry.id}
                className="p-5 sm:px-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <span className={`font-semibold ${statusMeta.className}`}>
                      {statusMeta.label}
                    </span>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="text-slate-600 dark:text-slate-400">
                      {TYPE_LABELS[entry.employmentType]}
                    </span>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {formatDatePL(entry.startDate)} –{' '}
                      {entry.endDate ? formatDatePL(entry.endDate) : 'obecnie'}
                    </span>
                    {entry.certificateNumber && (
                      <>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          Nr {entry.certificateNumber}
                        </span>
                      </>
                    )}
                  </div>

                  <h4 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    {entry.title}{' '}
                    <span className="font-sans text-sm font-normal text-slate-500 dark:text-slate-400">
                      — {entry.employer}
                    </span>
                  </h4>

                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {entry.contractLabel} · Staż:{' '}
                    <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {formatTenure(entry)}
                    </span>
                    {entry.status !== 'active' && (
                      <>
                        {' '}
                        · <span>{entry.terminationModeLabel}</span>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-5 shrink-0 border-t border-slate-100 dark:border-slate-800 pt-3 lg:border-t-0 lg:pt-0">
                  <div className="text-left lg:text-right">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Zarobek netto (brutto)
                    </p>
                    <p className="font-mono text-base font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {formatPLN(entry.totalEarnedNetPln)}
                    </p>
                    <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      brutto {formatPLN(entry.totalEarnedGrossPln)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedCertEntry(entry)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      hasClosedCertificate
                        ? 'border-slate-900 dark:border-slate-200 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90'
                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    {hasClosedCertificate ? 'Świadectwo pracy' : 'Zaświadczenie'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Official Polish Świadectwo Pracy / Zaświadczenie o Zatrudnieniu Modal */}
      {selectedCertEntry &&
        (() => {
          const entry = selectedCertEntry;
          const reg = generateEmployerRegistryIds(entry.employer);
          const isActive = entry.status === 'active';
          const issueDate = entry.certificateIssuedDate || entry.endDate || save.currentDate;
          const certNumber =
            entry.certificateNumber ||
            generateCertificateNumber(issueDate, `${entry.id}-${entry.employer}`);

          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
              onClick={() => setSelectedCertEntry(null)}
            >
              <div
                className="w-full max-w-2xl rounded-xl border border-slate-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden my-auto"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Toolbar */}
                <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <Printer className="w-4 h-4 text-slate-500" />
                    <span>
                      {isActive
                        ? 'Zaświadczenie o zatrudnieniu i wynagrodzeniu'
                        : 'Oryginał Świadectwa Pracy'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyCertificate(entry)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {copiedId === entry.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          Skopiowano
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Kopiuj treść
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedCertEntry(null)}
                      aria-label="Zamknij dokument"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                      Zamknij
                    </button>
                  </div>
                </div>

                {/* Official Paper Sheet Content */}
                <div className="p-6 sm:p-8 space-y-5 text-xs sm:text-sm leading-relaxed">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-300 dark:border-slate-800 pb-4">
                    <div className="space-y-0.5">
                      <p className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
                        {entry.employer}
                      </p>
                      <p className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                        NIP: {reg.nip} · REGON: {reg.regon}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Dział Kadr i Płac (Pieczęć pracodawcy)
                      </p>
                    </div>
                    <div className="text-left sm:text-right font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                      <p>Data wystawienia: {formatDatePL(issueDate)}</p>
                      <p className="font-semibold text-slate-900 dark:text-slate-200">
                        Nr dok.: {certNumber}
                      </p>
                    </div>
                  </div>

                  <div className="text-center space-y-1 py-1">
                    <h4 className="font-display text-lg sm:text-xl font-bold tracking-wide uppercase text-slate-950 dark:text-white">
                      {isActive
                        ? 'ZAŚWIADCZENIE O ZATRUDNIENIU I ZAROBKACH'
                        : 'ŚWIADECTWO PRACY'}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isActive
                        ? 'Wystawione na wniosek pracownika do celów bankowych i urzędowych'
                        : 'Sporządzone zgodnie z art. 97 Kodeksu pracy oraz rozporządzeniem MRPiPS'}
                    </p>
                  </div>

                  <div className="space-y-3 border-t border-b border-slate-300 dark:border-slate-800 py-4 text-xs sm:text-sm">
                    <p>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        1. Dane pracownika:
                      </span>{' '}
                      Stwierdza się, że{' '}
                      <strong className="text-slate-950 dark:text-white">{save.playerName}</strong>{' '}
                      (PESEL:{' '}
                      <span className="font-mono tabular-nums">{save.pesel || '—'}</span>, ur.{' '}
                      <span className="font-mono tabular-nums">
                        {formatDatePL(save.birthDate)}
                      </span>
                      ) {isActive ? 'jest zatrudniony(a)' : 'był(a) zatrudniony(a)'} u powyższego
                      pracodawcy.
                    </p>

                    <p>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        2. Okres i rodzaj zatrudnienia:
                      </span>{' '}
                      od dnia{' '}
                      <span className="font-mono font-semibold tabular-nums">
                        {formatDatePL(entry.startDate)}
                      </span>{' '}
                      {entry.endDate ? (
                        <>
                          do dnia{' '}
                          <span className="font-mono font-semibold tabular-nums">
                            {formatDatePL(entry.endDate)}
                          </span>
                        </>
                      ) : (
                        <>do chwili obecnej (zatrudnienie trwa)</>
                      )}{' '}
                      w wymiarze: <strong>{entry.contractLabel}</strong>.
                    </p>

                    <p>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        3. Wykonywane stanowisko / funkcja:
                      </span>{' '}
                      <strong>{entry.title}</strong> (Kategoria: {TYPE_LABELS[entry.employmentType]}).
                    </p>

                    <p>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        4. Tryb i podstawa prawna ustania stosunku pracy:
                      </span>{' '}
                      <span
                        className={
                          entry.status === 'fired_disciplinary'
                            ? 'font-semibold text-rose-700 dark:text-rose-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }
                      >
                        {entry.terminationModeLabel}
                      </span>
                      .
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Przepracowany staż
                        </p>
                        <p className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                          {formatTenure(entry)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Łączne zarobki netto
                        </p>
                        <p className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                          {formatPLN(entry.totalEarnedNetPln)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Łączne zarobki brutto
                        </p>
                        <p className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                          {formatPLN(entry.totalEarnedGrossPln)}
                        </p>
                      </div>
                    </div>

                    {entry.certificateNote && (
                      <p className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          5. Informacje uzupełniające:
                        </span>{' '}
                        {entry.certificateNote}
                      </p>
                    )}
                  </div>

                  {/* Stamp & Signature Row */}
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2 text-xs text-slate-600 dark:text-slate-400">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-500">
                        Potwierdzenie elektroniczne Kadr
                      </p>
                      <p className="mt-1 font-medium text-slate-800 dark:text-slate-200">
                        Dokument zweryfikowany w systemie ZUS / PUE
                      </p>
                    </div>
                    <div className="border-t border-slate-400 dark:border-slate-700 pt-1.5 sm:text-right min-w-[210px]">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        Dział Kadr — {entry.employer}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        (podpis osoby upoważnionej)
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
    </section>
  );
};
