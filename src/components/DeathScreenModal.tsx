import React, { useState } from 'react';
import { Archive, RotateCcw, Skull } from 'lucide-react';
import { SaveGame } from '../game/types';
import { getDeathReasonLabelPL, loadDeathArchive } from '../game/deathArchive';

interface DeathScreenModalProps {
  save: SaveGame;
  onStartNewGame: () => void;
  onOpenSlots: () => void;
}

function fmtTime(minutes: number): string {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export const DeathScreenModal: React.FC<DeathScreenModalProps> = ({
  save,
  onStartNewGame,
  onOpenSlots,
}) => {
  const [showArchive, setShowArchive] = useState(false);
  const dead = save.careerEnded;
  if (!dead) return null;

  const archive = loadDeathArchive();
  const causeLabel = dead.causeLabel || getDeathReasonLabelPL(dead.reason);

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-slate-950/95 p-3 sm:p-5 text-slate-100"
      role="dialog"
      aria-modal="true"
      aria-label="Zgon postaci"
    >
      <div className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="border-b border-slate-800 bg-slate-950 px-5 py-5 text-center">
          <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full border border-rose-500/60 bg-rose-500/15 text-rose-400">
            <Skull className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-black tracking-widest text-rose-400">KONIEC KARIERY</h1>
          <p className="mt-0.5 text-xs font-bold uppercase tracking-wider text-rose-300/90">Zgon postaci</p>
          <p className="mt-1 text-sm font-semibold text-slate-200">{save.playerName}</p>
          <p className="text-xs text-slate-400">
            Data zgonu: {dead.date} • godz. {fmtTime(dead.timeMinutes)}
            {typeof dead.ageYears === 'number' ? ` • Wiek: ${dead.ageYears} lat (${dead.ageMonths || 0} mies.)` : ''}
          </p>
        </div>

        {/* Details */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5 text-xs sm:text-sm">
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-rose-300">Przyczyna zgonu</div>
            <div className="mt-1 text-sm font-extrabold text-white">{causeLabel}</div>
            <p className="mt-1 text-xs text-slate-300">{dead.summary}</p>
            {dead.reason === 'fatal_car_crash' && (
              <p className="mt-1.5 font-mono text-[11px] text-rose-200/90 tabular-nums">
                Pojazd: {dead.carLabel} · Prędkość: {dead.speedKmh} km/h · Miejsce: {dead.locationLabel} · Pasy: {dead.hadSeatbelt ? 'Zapięte' : 'Niezapięte'}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Podsumowanie życia</div>
            <p className="mt-1 text-xs text-slate-200">
              {dead.lifeSummary ||
                `Majątek w chwili zgonu: ${(dead.netWorthAtDeath ?? Math.round((save.bankBalance || 0) + (save.cashBalance || 0))).toLocaleString(
                  'pl-PL'
                )} zł. Postać została trwale zamknięta w archiwum.`}
            </p>
          </div>

          {dead.achievements && dead.achievements.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Najważniejsze osiągnięcia
              </div>
              <ul className="space-y-1 text-xs text-slate-200">
                {dead.achievements.map((a, i) => (
                  <li key={i}>• {a}</li>
                ))}
              </ul>
            </div>
          )}

          {dead.lastEvents && dead.lastEvents.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Ostatnie wydarzenia przed śmiercią
              </div>
              <ul className="space-y-1 text-xs text-slate-300">
                {dead.lastEvents.map((ev, i) => (
                  <li key={i}>• {ev}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-xl border border-slate-700 bg-slate-800/50 px-3 py-2 text-[11px] text-slate-300">
            Śmierć postaci jest trwała. Kontynuacja gry, leczenie szpitalne oraz przywrócenie wcześniejszych kopii zapasowych tej postaci są zablokowane.
          </div>

          <button
            type="button"
            onClick={() => setShowArchive((prev) => !prev)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            <Archive className="h-4 w-4" />
            {showArchive ? 'Ukryj archiwum zmarłych postaci' : `Archiwum zmarłych postaci (${archive.length})`}
          </button>

          {showArchive && (
            <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs">
              {archive.length === 0 ? (
                <p className="text-slate-500">Brak zapisów w archiwum.</p>
              ) : (
                archive.map((rec) => (
                  <div key={rec.id} className="rounded-lg border border-slate-800 bg-slate-900 p-2.5">
                    <div className="flex items-center justify-between font-bold text-slate-200">
                      <span>{rec.playerName}</span>
                      <span className="font-mono text-[11px] text-rose-400">{rec.deathDate}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {rec.causeLabel} • Wiek: {rec.ageYears} lat • Majątek: {rec.netWorthAtDeath.toLocaleString('pl-PL')} zł
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer — ONLY starting a new character or going to slots */}
        <div className="flex flex-col gap-2 border-t border-slate-800 bg-slate-950 p-4 sm:flex-row">
          <button
            type="button"
            onClick={onStartNewGame}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            <RotateCcw className="h-4 w-4" />
            Rozpocznij nowe życie
          </button>
          <button
            type="button"
            onClick={onOpenSlots}
            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
          >
            Sloty zapisu
          </button>
        </div>
      </div>
    </div>
  );
};
