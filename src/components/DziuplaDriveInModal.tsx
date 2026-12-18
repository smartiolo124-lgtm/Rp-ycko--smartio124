import React, { useState } from 'react';
import {
  Banknote,
  Car,
  CheckCircle2,
  Infinity as InfinityIcon,
  ShieldAlert,
  Warehouse,
  Wrench,
  X,
} from 'lucide-react';
import { OwnedCar } from '../game/cars';
import { formatPLN } from '../game/catalog';
import {
  DziuplaSaleChannel,
  getDziuplaSaleQuotes,
} from '../game/carjackingSystem';
import { SaveGame } from '../game/types';

interface DziuplaDriveInModalProps {
  save: SaveGame;
  drivenCar: OwnedCar | null;
  onStoreDrivenCar: (carId: string) => void;
  onSellDrivenCar: (carId: string, channel: DziuplaSaleChannel) => void;
  onSellStoredCar: (carId: string, channel: DziuplaSaleChannel) => void;
  onDriveOutStoredCar: (carId: string) => void;
  onClose: () => void;
}

export const DziuplaDriveInModal: React.FC<DziuplaDriveInModalProps> = ({
  save,
  drivenCar,
  onStoreDrivenCar,
  onSellDrivenCar,
  onSellStoredCar,
  onDriveOutStoredCar,
  onClose,
}) => {
  const [expandedCarId, setExpandedCarId] = useState<string | null>(null);
  const storedCars = save.hideout?.storedCars || [];
  const kosaBonus = Boolean(save.prison?.kosaContactUnlocked);
  const drivenQuotes = drivenCar ? getDziuplaSaleQuotes(drivenCar, kosaBonus) : [];

  const totalStoredValue = storedCars.reduce((acc, c) => acc + Math.max(0, c.currentValue || 0), 0);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-amber-500/45 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="shrink-0 px-4 py-3.5 border-b border-slate-800 bg-gradient-to-r from-amber-950/55 via-slate-900 to-slate-950 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/45 text-amber-300 flex items-center justify-center shrink-0">
              <Warehouse className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="font-display text-base sm:text-lg font-extrabold text-white truncate">
                  Dziupla Paserów · Port Przemysłowy
                </h2>
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  <InfinityIcon className="w-3 h-3" /> Bez limitu aut
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                Przechowalnia skradzionych pojazdów bez limitu miejsc · Skup u pasera za 30%–60% wartości rynkowej
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Zamknij Dziuple"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {(!save.hideout?.ownedHideoutIds || save.hideout.ownedHideoutIds.length === 0) && (
            <div className="rounded-xl border border-amber-500/45 bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-100">
              ⚠️ Nie posiadasz jeszcze własnego garażu (<strong>Dziupla poza miastem</strong>). Kup dziuplę w zakładce <strong>Dziupla</strong>, aby móc sprzedawać skradzione pojazdy za 30%–60% ich wartości!
            </div>
          )}
          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Auta w Dziupli
              </p>
              <p className="mt-0.5 font-mono text-base font-extrabold text-amber-300">
                {storedCars.length} / ∞
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Wartość magazynu
              </p>
              <p className="mt-0.5 font-mono text-sm sm:text-base font-extrabold text-white truncate">
                {formatPLN(totalStoredValue)}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/25 p-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                Gotówka przy sobie
              </p>
              <p className="mt-0.5 font-mono text-sm sm:text-base font-extrabold text-emerald-300 truncate">
                {formatPLN(save.cashBalance || 0)}
              </p>
            </div>
          </div>

          {/* SECTION 1: CURRENTLY DRIVEN CAR IN BAY */}
          {drivenCar && (
            <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-b from-amber-950/35 to-slate-900/90 p-3.5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-400/30">
                      🚗 NA STANOWISKU WJAZDOWYM
                    </span>
                    {drivenCar.isStolenUnregistered && (
                      <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-extrabold bg-rose-500/20 text-rose-300 border border-rose-400/35">
                        <ShieldAlert className="w-3 h-3" /> SKRADZIONE Z DROGI
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/40 shrink-0"
                      style={{ backgroundColor: drivenCar.config.paintHex }}
                    />
                    <span className="truncate">
                      {drivenCar.config.brand} {drivenCar.config.modelName} ({drivenCar.year})
                    </span>
                  </h3>
                  <p className="text-[11px] font-mono text-slate-300 mt-0.5">
                    Tablica: <span className="text-amber-200 font-bold">{drivenCar.plateNumber}</span> · Wartość rynkowa:{' '}
                    <span className="text-white font-bold">{formatPLN(drivenCar.currentValue)}</span> · {drivenCar.config.hp} KM
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onStoreDrivenCar(drivenCar.id)}
                  className="shrink-0 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 px-3.5 py-2 text-xs font-extrabold shadow-lg cursor-pointer inline-flex items-center gap-1.5 transition"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Schowaj w Dziupli (∞)</span>
                </button>
              </div>

              <div className="border-t border-slate-800/80 pt-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
                    <Banknote className="w-3.5 h-3.5" />
                    Sprzedaj pojazd od razu u pasera (40%+ wartości dla Ciebie):
                  </p>
                  {kosaBonus && (
                    <span className="text-[10px] font-bold text-amber-300">+5% kontakty Kosy</span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {drivenQuotes.map((q) => (
                    <button
                      key={q.channel}
                      type="button"
                      onClick={() => onSellDrivenCar(drivenCar.id, q.channel)}
                      className="rounded-xl border border-emerald-500/35 bg-slate-950/85 hover:bg-emerald-950/55 hover:border-emerald-400 p-2.5 text-left transition cursor-pointer flex flex-col justify-between gap-1.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-extrabold text-white">
                            {q.icon} {q.percent}%
                          </span>
                          <span className="font-mono text-xs font-extrabold text-emerald-400">
                            +{formatPLN(q.payout)}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] font-bold text-slate-200 leading-tight">
                          {q.label}
                        </p>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-snug">{q.subtitle}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: UNLIMITED STORED VEHICLES IN DZIUPLA */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-extrabold text-white flex items-center gap-2">
                <Car className="w-4 h-4 text-amber-400" />
                Magazyn skradzionych aut w Dziupli ({storedCars.length} szt. · bez limitu)
              </h3>
            </div>

            {storedCars.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/50 p-5 text-center space-y-1.5">
                <p className="text-xs font-bold text-slate-300">
                  Magazyn Dziupli jest na razie pusty.
                </p>
                <p className="text-[11px] text-slate-400">
                  Zatrzymaj samochód na drodze, przejmij go rozbojem, przyjedź nim tutaj po mapie i schowaj bez limitu lub sprzedaj za 40%+ wartości!
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {storedCars.map((car) => {
                  const quotes = getDziuplaSaleQuotes(car, kosaBonus);
                  const quickQuote = quotes[0];
                  const isExpanded = expandedCarId === car.id;

                  return (
                    <div
                      key={car.id}
                      className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 space-y-2.5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="w-3 h-3 rounded-full border border-white/40 shrink-0"
                              style={{ backgroundColor: car.config.paintHex }}
                            />
                            <p className="text-xs sm:text-sm font-extrabold text-white truncate">
                              {car.config.brand} {car.config.modelName} ({car.year})
                            </p>
                            {car.isStolenUnregistered && (
                              <span className="rounded px-1.5 py-0.5 text-[9.5px] font-bold bg-rose-500/20 text-rose-300">
                                SKRADZIONE
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                            Tablica: <span className="text-slate-200">{car.plateNumber}</span> · Wartość:{' '}
                            <span className="text-slate-200">{formatPLN(car.currentValue)}</span> · {car.config.hp} KM
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onDriveOutStoredCar(car.id)}
                            className="rounded-lg border border-sky-500/45 bg-sky-950/60 hover:bg-sky-900 text-sky-100 px-2.5 py-1.5 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                          >
                            <Car className="w-3.5 h-3.5" />
                            <span>Wyjedź autem</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setExpandedCarId(isExpanded ? null : car.id)}
                            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 transition ${
                              isExpanded
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            }`}
                          >
                            <Wrench className="w-3.5 h-3.5" />
                            <span>Sprzedaj ({quickQuote.percent}%+ · od {formatPLN(quickQuote.payout)})</span>
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-800">
                          {quotes.map((q) => (
                            <button
                              key={q.channel}
                              type="button"
                              onClick={() => onSellStoredCar(car.id, q.channel)}
                              className="rounded-lg border border-emerald-500/35 bg-slate-950 hover:bg-emerald-950/50 hover:border-emerald-400 p-2 text-left cursor-pointer transition"
                            >
                              <div className="flex items-center justify-between gap-1 text-xs font-extrabold">
                                <span className="text-white">
                                  {q.icon} {q.percent}%
                                </span>
                                <span className="font-mono text-emerald-400">+{formatPLN(q.payout)}</span>
                              </div>
                              <p className="text-[10.5px] font-bold text-slate-200 mt-0.5">{q.label}</p>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
