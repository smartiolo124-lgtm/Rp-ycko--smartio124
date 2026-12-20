import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Car,
  CreditCard,
  Flag,
  Flame,
  Gauge,
  GraduationCap,
  ShieldAlert,
  Trophy,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import type { OwnedCar } from '../game/cars';
import { quoteRepairForCar } from '../game/carService';
import { formatPLN } from '../game/catalog';
import {
  RACE_TRACK_LAP_PACKAGES,
  RACE_TRACK_NAME,
  RACE_TRACK_RENTAL_CARS,
  RaceTrackLapPackageSpec,
  RaceTrackRentalCarSpec,
  TRACK_INSTRUCTOR_FEE_PER_LAP_PLN,
  getOrCreateRaceTrackState,
} from '../game/raceTrack';
import type { SaveGame } from '../game/types';

export interface StartRaceTrackSessionPayload {
  mode: 'solo' | 'race';
  useRentalCar: boolean;
  rentalSpec: RaceTrackRentalCarSpec | null;
  withInstructor: boolean;
  sessionLaps: number;
  payMethod: 'cash' | 'bank';
  totalFeePln: number;
}

interface RaceTrackModalProps {
  save: SaveGame;
  activeOwnedCar: OwnedCar | null;
  activeSessionRunning: boolean;
  pendingRentalDamagePln: number;
  onBuyLapPackage: (pkg: RaceTrackLapPackageSpec, payMethod: 'cash' | 'bank') => void;
  onToggleDisclaimer: (accepted: boolean) => void;
  onStartSession: (payload: StartRaceTrackSessionPayload) => void;
  onRepairUninsuredDamage: (
    target: 'owned' | 'rental',
    payMethod: 'cash' | 'bank'
  ) => void;
  onClose: () => void;
}

export const RaceTrackModal: React.FC<RaceTrackModalProps> = ({
  save,
  activeOwnedCar,
  activeSessionRunning,
  pendingRentalDamagePln,
  onBuyLapPackage,
  onToggleDisclaimer,
  onStartSession,
  onRepairUninsuredDamage,
  onClose,
}) => {
  const trackState = getOrCreateRaceTrackState(save);
  const [tab, setTab] = useState<'booking' | 'pitstop'>('booking');
  const [payMethod, setPayMethod] = useState<'cash' | 'bank'>('bank');
  const [vehicleChoice, setVehicleChoice] = useState<'own' | 'rental'>(
    activeOwnedCar ? 'own' : 'rental'
  );
  const [selectedRentalId, setSelectedRentalId] = useState<string>(
    RACE_TRACK_RENTAL_CARS[0].id
  );
  const [withInstructor, setWithInstructor] = useState<boolean>(true);
  const [sessionMode, setSessionMode] = useState<'solo' | 'race'>('race');
  const [sessionLaps, setSessionLaps] = useState<number>(3);

  const cashAvail = Math.max(0, Math.round((save.cashBalance ?? save.cash ?? 0) * 100) / 100);
  const bankAvail = Math.max(
    0,
    Math.round((typeof save.bankBalance === 'number' ? save.bankBalance : save.balance) * 100) / 100
  );
  const selectedBalance = payMethod === 'cash' ? cashAvail : bankAvail;

  const selectedRentalSpec = useMemo(
    () =>
      RACE_TRACK_RENTAL_CARS.find((c) => c.id === selectedRentalId) ??
      RACE_TRACK_RENTAL_CARS[0],
    [selectedRentalId]
  );

  const effectiveLaps = Math.max(1, Math.min(sessionLaps, Math.max(1, trackState.lapsRemaining)));
  const rentalFeePln =
    vehicleChoice === 'rental' ? selectedRentalSpec.feePerLapPln * effectiveLaps : 0;
  const instructorFeePln = withInstructor
    ? TRACK_INSTRUCTOR_FEE_PER_LAP_PLN * effectiveLaps
    : 0;
  const totalStartFeePln = rentalFeePln + instructorFeePln;

  const ownCarReady = Boolean(
    activeOwnedCar &&
      !activeOwnedCar.confiscatedByPolice &&
      !activeOwnedCar.isTruckCatC &&
      (activeOwnedCar.fuelPct ?? 100) > 2
  );

  const ownedCarRepairQuote = useMemo(() => {
    if (!activeOwnedCar) return null;
    const needsRepair =
      Boolean(activeOwnedCar.hasTrackUninsuredDamage) ||
      (activeOwnedCar.techPct ?? 100) < 95 ||
      (activeOwnedCar.faults?.length ?? 0) > 0;
    if (!needsRepair) return null;
    return quoteRepairForCar(
      activeOwnedCar,
      activeOwnedCar.faults || [],
      'independent_mechanic',
      save.currentDate,
      true
    );
  }, [activeOwnedCar, save.currentDate]);

  const canStartSession =
    !activeSessionRunning &&
    trackState.disclaimerAccepted &&
    trackState.lapsRemaining >= 1 &&
    (vehicleChoice === 'rental' || ownCarReady) &&
    selectedBalance >= totalStartFeePln &&
    pendingRentalDamagePln <= 0;

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/78 backdrop-blur-sm p-3 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-amber-500/35 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 bg-gradient-to-r from-slate-900 via-amber-950/30 to-slate-900 px-4 py-3.5">
          <div>
            <div className="flex items-center gap-2">
              <Flag className="w-5 h-5 text-amber-400 shrink-0" />
              <h2 className="text-base sm:text-lg font-black tracking-tight text-white">
                {RACE_TRACK_NAME}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-300">
              Równina Południowo-Zachodnia · Z dala od zabudowań · Brak policji i fotoradarów · Drifty dozwolone
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij biuro toru"
            className="rounded-lg border border-white/10 bg-white/5 hover:bg-white/15 p-1.5 text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Telemetry & Wallets Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 border-b border-white/10 bg-slate-900/75 px-4 py-2.5 text-xs">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Okrążenia</div>
            <div className="font-black text-amber-300 tabular-nums text-sm">
              {trackState.lapsRemaining} dost. · {trackState.totalLapsCompleted} przej.
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Rekord okrążenia</div>
            <div className="font-bold text-white tabular-nums text-sm">
              {trackState.bestLapSec !== null ? `${trackState.bestLapSec.toFixed(2)} s` : '—'}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Najlepszy Drift</div>
            <div className="font-bold text-sky-300 tabular-nums text-sm">
              {trackState.bestDriftComboPts.toLocaleString('pl-PL')} pkt
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Gotówka</div>
            <div className="font-bold text-emerald-300 tabular-nums text-sm">
              {formatPLN(cashAvail)}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Konto Bankowe</div>
            <div className="font-bold text-indigo-300 tabular-nums text-sm">
              {formatPLN(bankAvail)}
            </div>
          </div>
        </div>

        {/* Tabs & Payment Method Switch */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-900/40 px-4 py-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('booking')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                tab === 'booking'
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Flag className="w-3.5 h-3.5" />
              Bilety, Wynajem i Start
            </button>
            <button
              type="button"
              onClick={() => setTab('pitstop')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                tab === 'pitstop'
                  ? 'bg-rose-500 text-white shadow'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              Pit-Stop & Szkody bez AC
              {(pendingRentalDamagePln > 0 || activeOwnedCar?.hasTrackUninsuredDamage) && (
                <span className="ml-1 rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-black">
                  !
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400">Płatność:</span>
            <button
              type="button"
              onClick={() => setPayMethod('cash')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap cursor-pointer ${
                payMethod === 'cash'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Banknote className="w-3.5 h-3.5" />
              Gotówka
            </button>
            <button
              type="button"
              onClick={() => setPayMethod('bank')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap cursor-pointer ${
                payMethod === 'bank'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              Przelew
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Mandatory Risk & No-Insurance Disclaimer */}
          <div className="rounded-xl border border-rose-500/50 bg-rose-950/35 p-3.5 space-y-2">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-xs font-black uppercase tracking-wide text-rose-200">
                  Jazda na własne ryzyko — brak ubezpieczenia AC i gwarancji na torze
                </div>
                <p className="text-xs text-rose-100/90 leading-relaxed">
                  Polisy AC oraz gwarancja fabryczna nie działają na terenie toru wyścigowego. Każde uderzenie w bandę lub rywala oznacza pokrycie 100% kosztów naprawy (zarówno własnego samochodu, jak i auta z wypożyczalni) z własnych środków.
                </p>
              </div>
            </div>
            <label className="flex items-center gap-2.5 pt-1 text-xs font-semibold text-white cursor-pointer select-none">
              <input
                type="checkbox"
                checked={trackState.disclaimerAccepted}
                onChange={(e) => onToggleDisclaimer(e.target.checked)}
                className="h-4 w-4 rounded border-rose-400 accent-amber-500 cursor-pointer"
              />
              <span>
                Rozumiem i akceptuję regulamin — jadę na własne ryzyko, a ewentualne naprawy opłacę w 100% na własną rękę.
              </span>
            </label>
          </div>

          {tab === 'booking' ? (
            <>
              {/* 1. Buy Laps */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">
                    1. Kup pakiet okrążeń
                  </h3>
                  <span className="text-xs text-slate-400 tabular-nums">
                    Aktualnie na koncie: <strong className="text-white">{trackState.lapsRemaining} okr.</strong>
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {RACE_TRACK_LAP_PACKAGES.map((pkg) => {
                    const affordable = selectedBalance >= pkg.pricePln;
                    return (
                      <div
                        key={pkg.id}
                        className="flex flex-col justify-between rounded-xl border border-white/10 bg-slate-900/80 p-3 gap-2.5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-extrabold text-white">{pkg.label}</span>
                            {pkg.discountBadge && (
                              <span className="text-[11px] font-black text-emerald-400 tabular-nums">
                                {pkg.discountBadge}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-400">{pkg.subtitle}</p>
                        </div>
                        <button
                          type="button"
                          disabled={!affordable}
                          onClick={() => onBuyLapPackage(pkg, payMethod)}
                          className={`w-full rounded-lg px-3 py-1.5 text-xs font-black whitespace-nowrap tabular-nums transition ${
                            affordable
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          Kup za {formatPLN(pkg.pricePln)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 2. Choose Own Car vs Rental + Instructor */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-sky-300">
                  2. Wybierz samochód i instruktora
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setVehicleChoice('own')}
                    className={`flex items-start gap-3 rounded-xl border p-3 text-left cursor-pointer transition ${
                      vehicleChoice === 'own'
                        ? 'border-emerald-400 bg-emerald-950/35'
                        : 'border-white/10 bg-slate-900/60 hover:bg-slate-900'
                    }`}
                  >
                    <Car className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white">Własne auto (0 zł wynajmu)</div>
                      {activeOwnedCar ? (
                        <p className="mt-0.5 text-xs text-slate-300 truncate">
                          {activeOwnedCar.config.brand} {activeOwnedCar.config.modelName} ·{' '}
                          <span className="tabular-nums">{activeOwnedCar.config.hp} KM</span> · Stan{' '}
                          <span className="tabular-nums">{Math.round(activeOwnedCar.techPct ?? 100)}%</span>
                        </p>
                      ) : (
                        <p className="mt-0.5 text-xs text-rose-300">
                          Brak aktywnego auta prywatnego w okolicy.
                        </p>
                      )}
                      {activeOwnedCar && !ownCarReady && (
                        <p className="mt-0.5 text-[11px] text-rose-300">
                          Auto niedostępne na tor (brak paliwa, ciężarówka kat. C lub zajęte).
                        </p>
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setVehicleChoice('rental')}
                    className={`flex items-start gap-3 rounded-xl border p-3 text-left cursor-pointer transition ${
                      vehicleChoice === 'rental'
                        ? 'border-sky-400 bg-sky-950/35'
                        : 'border-white/10 bg-slate-900/60 hover:bg-slate-900'
                    }`}
                  >
                    <Flame className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-white">Wynajem auta na tor</div>
                      <p className="mt-0.5 text-xs text-slate-300">
                        Auta przygotowane pod wyścigi i drifty (opony slick/drift, klatka, szpera).
                      </p>
                    </div>
                  </button>
                </div>

                {vehicleChoice === 'rental' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {RACE_TRACK_RENTAL_CARS.map((rc) => {
                      const active = rc.id === selectedRentalSpec.id;
                      return (
                        <button
                          key={rc.id}
                          type="button"
                          onClick={() => setSelectedRentalId(rc.id)}
                          className={`rounded-xl border p-3 text-left cursor-pointer transition ${
                            active
                              ? 'border-sky-400 bg-sky-950/45 shadow-lg'
                              : 'border-white/10 bg-slate-900/75 hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-extrabold text-white">
                              {rc.brand} {rc.modelName}
                            </span>
                            <span
                              className="h-3 w-3 rounded-full border border-white/40 shrink-0"
                              style={{ backgroundColor: rc.paintHex }}
                            />
                          </div>
                          <p className="mt-1 text-[11px] text-slate-300 line-clamp-2">{rc.subtitle}</p>
                          <div className="mt-2 flex items-center justify-between text-[11px] font-bold tabular-nums">
                            <span className="text-slate-300">
                              {rc.hp} KM · {rc.drive} · {rc.topSpeedKmh} km/h
                            </span>
                            <span className="text-amber-300">{formatPLN(rc.feePerLapPln)}/okr.</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Instructor Toggle */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWithInstructor(true)}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left cursor-pointer transition ${
                      withInstructor
                        ? 'border-amber-400 bg-amber-950/35'
                        : 'border-white/10 bg-slate-900/60 hover:bg-slate-900'
                    }`}
                  >
                    <GraduationCap className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-white tabular-nums">
                        Z instruktorem wyścigowym (+{formatPLN(TRACK_INSTRUCTOR_FEE_PER_LAP_PLN)}/okr.)
                      </div>
                      <p className="mt-0.5 text-xs text-slate-300">
                        Podpowiedzi punktów hamowania i apexu na żywo, lepsza stabilność w zakrętach i 35% mniejsze szkody przy uderzeniu.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setWithInstructor(false)}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left cursor-pointer transition ${
                      !withInstructor
                        ? 'border-slate-300 bg-slate-800/80'
                        : 'border-white/10 bg-slate-900/60 hover:bg-slate-900'
                    }`}
                  >
                    <Gauge className="w-5 h-5 text-slate-300 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-white">Bez instruktora (0 zł)</div>
                      <p className="mt-0.5 text-xs text-slate-300">
                        Pełna swoboda na torze bez asysty i komentarzy instruktora.
                      </p>
                    </div>
                  </button>
                </div>
              </section>

              {/* 3. Session Mode & Start */}
              <section className="rounded-xl border border-white/10 bg-slate-900/80 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-emerald-300">
                    3. Tryb jazdy i wyjazd na tor
                  </h3>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-300">Okrążenia w sesji:</span>
                    <select
                      value={effectiveLaps}
                      onChange={(e) => setSessionLaps(Number(e.target.value))}
                      className="rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1 text-xs font-bold text-white tabular-nums"
                    >
                      {[1, 2, 3, 5, 10]
                        .filter((n) => n <= Math.max(1, trackState.lapsRemaining))
                        .map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? 'okrążenie' : n < 5 ? 'okrążenia' : 'okrążeń'}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSessionMode('solo')}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left cursor-pointer transition ${
                      sessionMode === 'solo'
                        ? 'border-sky-400 bg-sky-950/40'
                        : 'border-white/10 bg-slate-950/70'
                    }`}
                  >
                    <Flame className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-white">Trening / Drift (Solo)</div>
                      <p className="mt-0.5 text-xs text-slate-300">
                        Pusty tor, bicie rekordów czasowych i punktowane poślizgi Drift Combo.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSessionMode('race')}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left cursor-pointer transition ${
                      sessionMode === 'race'
                        ? 'border-amber-400 bg-amber-950/40'
                        : 'border-white/10 bg-slate-950/70'
                    }`}
                  >
                    <Users className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-white">Wyścig z uczestnikami (5 aut)</div>
                      <p className="mt-0.5 text-xs text-slate-300">
                        Start z pól startowych z 4 innymi kierowcami na torze i nagroda za podium!
                      </p>
                    </div>
                  </button>
                </div>

                {pendingRentalDamagePln > 0 && (
                  <div className="rounded-lg border border-rose-500/50 bg-rose-950/50 px-3 py-2 text-xs font-bold text-rose-200 flex items-center justify-between gap-2">
                    <span>
                      Masz nieopłacony rachunek za szkody wynajętego auta ({formatPLN(pendingRentalDamagePln)}). Ureguluj go w zakładce Pit-Stop przed kolejnym wyjazdem.
                    </span>
                    <button
                      type="button"
                      onClick={() => setTab('pitstop')}
                      className="rounded-md bg-rose-600 px-2.5 py-1 text-white whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Idź do Pit-Stopu
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="text-xs text-slate-300 tabular-nums">
                    Opłata wyjazdowa ({effectiveLaps} okr.):{' '}
                    <strong className="text-white text-sm">{formatPLN(totalStartFeePln)}</strong>
                    {totalStartFeePln === 0 ? ' (własne auto bez instruktora)' : ''}
                  </div>

                  <button
                    type="button"
                    disabled={!canStartSession}
                    onClick={() =>
                      onStartSession({
                        mode: sessionMode,
                        useRentalCar: vehicleChoice === 'rental',
                        rentalSpec: vehicleChoice === 'rental' ? selectedRentalSpec : null,
                        withInstructor,
                        sessionLaps: effectiveLaps,
                        payMethod,
                        totalFeePln: totalStartFeePln,
                      })
                    }
                    className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-black whitespace-nowrap transition ${
                      canStartSession
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Trophy className="w-4 h-4" />
                    {activeSessionRunning
                      ? 'Sesja już trwa'
                      : trackState.lapsRemaining < 1
                        ? 'Najpierw kup okrążenia'
                        : !trackState.disclaimerAccepted
                          ? 'Zaakceptuj regulamin bez AC'
                          : 'Wyjedź na linię startu'}
                  </button>
                </div>
              </section>
            </>
          ) : (
            /* TAB 2: PIT-STOP & UNINSURED REPAIRS */
            <div className="space-y-3">
              {pendingRentalDamagePln > 0 && (
                <div className="rounded-xl border border-rose-500/60 bg-rose-950/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-black text-rose-200 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                      Rachunek za uszkodzenia auta z wypożyczalni torowej
                    </div>
                    <p className="mt-1 text-xs text-slate-300">
                      Koszt naprawy na własną rękę (brak polisy AC):{' '}
                      <strong className="text-white tabular-nums">{formatPLN(pendingRentalDamagePln)}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={selectedBalance < pendingRentalDamagePln}
                    onClick={() => onRepairUninsuredDamage('rental', payMethod)}
                    className={`rounded-xl px-4 py-2 text-xs font-black whitespace-nowrap cursor-pointer ${
                      selectedBalance >= pendingRentalDamagePln
                        ? 'bg-rose-500 hover:bg-rose-400 text-white'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Zapłać {formatPLN(pendingRentalDamagePln)} ({payMethod === 'cash' ? 'Gotówka' : 'Bank'})
                  </button>
                </div>
              )}

              {activeOwnedCar ? (
                <div className="rounded-xl border border-white/10 bg-slate-900/80 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-black text-white">
                        Twoje auto: {activeOwnedCar.config.brand} {activeOwnedCar.config.modelName}
                      </div>
                      <p className="text-xs text-slate-300 tabular-nums">
                        Stan techniczny: {Math.round(activeOwnedCar.techPct ?? 100)}% · Stan opon:{' '}
                        {Math.round(activeOwnedCar.tireHealthPct ?? 100)}%
                      </p>
                    </div>
                    {activeOwnedCar.hasTrackUninsuredDamage && (
                      <span className="text-xs font-black text-rose-400">
                        Szkoda torowa · Brak AC
                      </span>
                    )}
                  </div>

                  {ownedCarRepairQuote ? (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-white/10 pt-3">
                      <div className="text-xs text-slate-300">
                        <p>{ownedCarRepairQuote.explanation}</p>
                        <p className="mt-1 font-bold text-amber-300 tabular-nums">
                          Pełny koszt naprawy w Pit-Stopie: {formatPLN(ownedCarRepairQuote.finalCost)}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={selectedBalance < ownedCarRepairQuote.finalCost}
                        onClick={() => onRepairUninsuredDamage('owned', payMethod)}
                        className={`rounded-xl px-4 py-2 text-xs font-black whitespace-nowrap cursor-pointer ${
                          selectedBalance >= ownedCarRepairQuote.finalCost
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        Napraw auto za {formatPLN(ownedCarRepairQuote.finalCost)}
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-emerald-300 border-t border-white/10 pt-3">
                      Twój samochód jest w pełni sprawny i nie wymaga napraw w Pit-Stopie.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400">Nie posiadasz wybranego samochodu osobowego.</p>
              )}

              <div className="rounded-xl border border-white/10 bg-slate-900/50 p-3 text-xs text-slate-300 tabular-nums">
                Łącznie opłaconych napraw torowych bez AC:{' '}
                <strong className="text-white">
                  {formatPLN(trackState.totalUninsuredRepairPaidPln)}
                </strong>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
