import React, { useMemo, useState } from 'react';
import {
  Bus,
  Car,
  Clock,
  CreditCard,
  Globe,
  Hash,
  MapPin,
  Navigation,
  Search,
  Ticket,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import {
  ActiveFlixBusOrder,
  computeIntercityTicketQuote,
  formatBusClockMinutes,
  getAvailableDestinationsForOperator,
  getCountryFlagEmoji,
  getCountryLabelPl,
  getIntercityStopById,
  getIntercityStopByNumber,
  getIntercityTimetableForStop,
  INTERCITY_BUS_STOPS,
  INTERCITY_TERMINALS,
  IntercityBusStopSpec,
  IntercityTicketQuote,
} from '../game/intercityBusSystem';

export type IntercityModalInitialTab = 'timetable' | 'pks_ticket' | 'flixbus';

interface IntercityBusModalProps {
  initialStopId: string;
  initialTab?: IntercityModalInitialTab;
  currentTimeMinutes: number;
  cash: number;
  bankBalance: number;
  activeFlixBusOrder: ActiveFlixBusOrder | null;
  playerAtStopId: string | null;
  onClose: () => void;
  onBuyAndRidePks: (params: {
    quote: IntercityTicketQuote;
    paymentMethod: 'cash' | 'bank';
    purchaseSource: 'station_booth' | 'driver';
  }) => void;
  onOrderFlixBus: (params: {
    pickupStop: IntercityBusStopSpec;
    destinationStop: IntercityBusStopSpec;
    quote: IntercityTicketQuote;
    paymentMethod: 'cash' | 'bank';
    waitAndBoardImmediately: boolean;
  }) => void;
  onBoardActiveFlixBusOrder: () => void;
  onCancelFlixBusOrder: () => void;
}

export const IntercityBusModal: React.FC<IntercityBusModalProps> = ({
  initialStopId,
  initialTab = 'timetable',
  currentTimeMinutes,
  cash,
  bankBalance,
  activeFlixBusOrder,
  playerAtStopId,
  onClose,
  onBuyAndRidePks,
  onOrderFlixBus,
  onBoardActiveFlixBusOrder,
  onCancelFlixBusOrder,
}) => {
  const stop =
    getIntercityStopById(initialStopId) ?? INTERCITY_BUS_STOPS[0];

  const [activeTab, setActiveTab] = useState<IntercityModalInitialTab>(initialTab);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bank'>(
    bankBalance >= cash ? 'bank' : 'cash'
  );

  // PKS (domestic PL only) state
  const pksDestinations = useMemo(
    () => getAvailableDestinationsForOperator(stop.id, 'PKS'),
    [stop.id]
  );
  const [pksFilter, setPksFilter] = useState<'all' | 'terminals' | 'laybys'>('all');
  const [pksSearch, setPksSearch] = useState('');
  const [selectedPksDestId, setSelectedPksDestId] = useState<string>(
    pksDestinations[0]?.id ?? 'bus_term_warszawa'
  );

  // FlixBus (orderable by stop number #nr, PL + abroad) state
  const [pickupStopNumberInput, setPickupStopNumberInput] = useState<string>(
    String(stop.stopNumber)
  );
  const resolvedPickupStop = useMemo(() => {
    const parsed = Number(pickupStopNumberInput.replace(/[^0-9]/g, ''));
    return getIntercityStopByNumber(parsed) ?? null;
  }, [pickupStopNumberInput]);

  const effectivePickupStop = resolvedPickupStop ?? stop;
  const flixDestinations = useMemo(
    () => getAvailableDestinationsForOperator(effectivePickupStop.id, 'FLIXBUS'),
    [effectivePickupStop.id]
  );
  const [flixFilter, setFlixFilter] = useState<
    'all' | 'international' | 'terminals' | 'laybys'
  >('all');
  const [flixSearch, setFlixSearch] = useState('');
  const [selectedFlixDestId, setSelectedFlixDestId] = useState<string>(() => {
    const intl = flixDestinations.find((d) => d.country !== 'PL');
    return intl?.id ?? flixDestinations[0]?.id ?? 'bus_term_berlin_de';
  });

  const timetable = useMemo(
    () => getIntercityTimetableForStop(stop.id, currentTimeMinutes, 12),
    [stop.id, currentTimeMinutes]
  );

  const filteredPksDestinations = useMemo(() => {
    const q = pksSearch.trim().toLowerCase();
    return pksDestinations
      .filter((d) => {
        if (pksFilter === 'terminals' && d.kind !== 'terminal') return false;
        if (pksFilter === 'laybys' && d.kind !== 'layby') return false;
        if (!q) return true;
        return (
          d.name.toLowerCase().includes(q) ||
          d.cityOrRoute.toLowerCase().includes(q) ||
          d.roadCode.toLowerCase().includes(q) ||
          `#${d.stopNumber}`.includes(q) ||
          String(d.stopNumber) === q
        );
      })
      .slice(0, 60);
  }, [pksDestinations, pksFilter, pksSearch]);

  const filteredFlixDestinations = useMemo(() => {
    const q = flixSearch.trim().toLowerCase();
    return flixDestinations
      .filter((d) => {
        if (flixFilter === 'international' && d.country === 'PL') return false;
        if (flixFilter === 'terminals' && d.kind !== 'terminal') return false;
        if (flixFilter === 'laybys' && d.kind !== 'layby') return false;
        if (!q) return true;
        return (
          d.name.toLowerCase().includes(q) ||
          d.cityOrRoute.toLowerCase().includes(q) ||
          d.roadCode.toLowerCase().includes(q) ||
          `#${d.stopNumber}`.includes(q) ||
          String(d.stopNumber) === q
        );
      })
      .slice(0, 70);
  }, [flixDestinations, flixFilter, flixSearch]);

  const pksQuote = useMemo(
    () =>
      stop.domesticBusAvailable
        ? computeIntercityTicketQuote(
            stop.id,
            selectedPksDestId,
            'PKS',
            currentTimeMinutes
          )
        : null,
    [stop.id, stop.domesticBusAvailable, selectedPksDestId, currentTimeMinutes]
  );

  const flixQuote = useMemo(
    () =>
      computeIntercityTicketQuote(
        effectivePickupStop.id,
        selectedFlixDestId,
        'FLIXBUS',
        currentTimeMinutes
      ),
    [effectivePickupStop.id, selectedFlixDestId, currentTimeMinutes]
  );

  const canAffordAmount = (amount: number) =>
    paymentMethod === 'cash' ? cash >= amount : bankBalance >= amount;

  const isForeignStop = stop.country !== 'PL';
  const isAtThisStop = playerAtStopId === stop.id;
  const isFlixPickupAtCurrentPlayerStop =
    playerAtStopId === effectivePickupStop.id;
  const hasMatchingFlixOrderHere =
    activeFlixBusOrder !== null &&
    activeFlixBusOrder.pickupStopId === stop.id &&
    isAtThisStop;

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-emerald-400/30 bg-slate-950 text-slate-100 shadow-2xl">
        {/* Header */}
        <div
          className={`flex items-start justify-between gap-3 border-b px-5 py-4 ${
            stop.kind === 'terminal'
              ? 'border-sky-500/25 bg-gradient-to-r from-[#0b2347] via-[#0f2f5c] to-[#0b2347]'
              : 'border-emerald-500/25 bg-gradient-to-r from-[#0b291f] via-[#0f3829] to-[#0b291f]'
          }`}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 font-mono text-xs font-black text-amber-300">
                <Hash className="h-3 w-3" />
                Nr przystanku {stop.stopNumber}
              </span>
              <span className="inline-flex items-center gap-1 rounded border border-sky-400/35 bg-sky-500/20 px-2 py-0.5 text-[11px] font-black text-sky-200">
                <Bus className="h-3 w-3" />
                {stop.kind === 'terminal' ? 'DWORZEC AUTOBUSOWY' : 'ZATOCZKA NA TRASIE'}
              </span>
              <span className="text-xs font-bold text-slate-200">
                {getCountryFlagEmoji(stop.country)} {getCountryLabelPl(stop.country)} · {stop.roadCode}
              </span>
            </div>
            <h2 className="mt-1 truncate text-lg font-black tracking-tight text-white sm:text-xl">
              {stop.name}
            </h2>
            <p className="text-[11px] text-slate-300">
              {stop.kind === 'terminal'
                ? 'Kasa biletowa na dworcu (gotówka / karta) · Stanowiska PKS (PL) i FlixBus (PL + Zagranica)'
                : 'Przystanek przelotowy (zatoczka) · Zakup biletu bezpośrednio u kierowcy po podjechaniu autobusu (gotówka / karta)'}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <div className="rounded-xl border border-slate-700 bg-slate-950/75 px-3 py-1.5 text-right">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Rozkład live
              </div>
              <div className="flex items-center justify-end gap-1.5 font-mono text-base font-black text-amber-300">
                <Clock className="h-4 w-4 text-amber-400" />
                {formatBusClockMinutes(currentTimeMinutes)}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 bg-slate-900/80 p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white cursor-pointer"
              aria-label="Zamknij"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Active Ordered FlixBus Banner */}
        {activeFlixBusOrder && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-lime-500/35 bg-lime-950/60 px-5 py-2.5 text-xs">
            <div>
              <div className="font-black text-lime-300">
                🟢 Aktywne zamówienie FlixBus · Odbiór na przystanku #{activeFlixBusOrder.pickupStopNumber} ({activeFlixBusOrder.pickupStopName})
              </div>
              <div className="text-lime-100/90">
                Kierunek: <strong>{activeFlixBusOrder.destinationStopName}</strong> · Bilet {activeFlixBusOrder.pricePln} zł ({activeFlixBusOrder.paidOnBooking ? 'opłacono' : 'płatność przy wejściu'}) · Czas oczekiwania: {activeFlixBusOrder.waitMinutes} min
              </div>
            </div>
            <div className="flex items-center gap-2">
              {hasMatchingFlixOrderHere ? (
                <button
                  type="button"
                  onClick={onBoardActiveFlixBusOrder}
                  className="rounded-xl bg-[#73d700] px-3.5 py-1.5 text-xs font-black text-slate-950 shadow hover:bg-[#84e812] cursor-pointer"
                >
                  🟢 Czekaj i wsiądź do FlixBusa
                </button>
              ) : (
                <span className="rounded-lg border border-lime-400/40 bg-lime-900/60 px-2.5 py-1 text-[11px] font-bold text-lime-200">
                  Udaj się na przystanek #{activeFlixBusOrder.pickupStopNumber}
                </span>
              )}
              <button
                type="button"
                onClick={onCancelFlixBusOrder}
                className="rounded-lg border border-rose-500/40 bg-rose-950/60 px-2.5 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-900/70 cursor-pointer"
              >
                Anuluj
              </button>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 bg-slate-900/90 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('timetable')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
              activeTab === 'timetable'
                ? 'bg-sky-600 text-white shadow'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Clock className="h-4 w-4" />
            Rozkład Jazdy
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('pks_ticket')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
              activeTab === 'pks_ticket'
                ? 'bg-amber-600 text-white shadow'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {stop.kind === 'terminal' ? (
              <Ticket className="h-4 w-4" />
            ) : (
              <UserCheck className="h-4 w-4" />
            )}
            {stop.kind === 'terminal'
              ? 'Kasa Biletowa PKS (Krajowe · PL)'
              : 'Bilet u Kierowcy PKS (Krajowe · PL)'}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('flixbus')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
              activeTab === 'flixbus'
                ? 'bg-[#73d700] text-slate-950 shadow'
                : 'bg-lime-950/60 border border-lime-500/40 text-lime-200 hover:bg-lime-900/50'
            }`}
          >
            <Globe className="h-4 w-4" />
            Zamów FlixBus (PL + Zagranica)
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* Payment bar visible across ticket tabs */}
          {activeTab !== 'timetable' && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2.5">
              <div className="text-xs font-bold text-slate-300">
                Wybierz formę płatności:
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cash')}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                    paymentMethod === 'cash'
                      ? 'border-emerald-400 bg-emerald-600/25 text-emerald-200'
                      : 'border-slate-700 bg-slate-950/60 text-slate-300'
                  }`}
                >
                  <Wallet className="h-3.5 w-3.5" />
                  Gotówka ({Math.round(cash).toLocaleString('pl-PL')} zł)
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('bank')}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                    paymentMethod === 'bank'
                      ? 'border-sky-400 bg-sky-600/25 text-sky-200'
                      : 'border-slate-700 bg-slate-950/60 text-slate-300'
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  Karta ({Math.round(bankBalance).toLocaleString('pl-PL')} zł)
                </button>
              </div>
            </div>
          )}

          {/* TAB 1: TIMETABLE */}
          {activeTab === 'timetable' && (
            <div className="space-y-4">
              {isForeignStop && (
                <div className="rounded-xl border border-lime-500/40 bg-lime-950/40 p-3 text-xs text-lime-200">
                  Jesteś na dworcu zagranicznym ({getCountryLabelPl(stop.country)}). Zwykłe polskie autobusy PKS kursują <strong>wyłącznie po Polsce</strong> — powrót do kraju lub podróż dalekobieżną zrealizujesz autobusem <strong>FlixBus</strong>.
                </div>
              )}

              <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#071528]">
                <div className="grid grid-cols-12 border-b border-slate-800 bg-[#0d2240] px-3 py-2 text-[11px] font-black uppercase tracking-wider text-sky-200">
                  <div className="col-span-2">Odjazd</div>
                  <div className="col-span-3">Linia / Przewoźnik</div>
                  <div className="col-span-4">Kierunek (Nr przystanku)</div>
                  <div className="col-span-3 text-right">Bilet / Akcja</div>
                </div>
                <div className="divide-y divide-slate-800/70">
                  {timetable.map((row) => {
                    const isFlix = row.operator === 'FLIXBUS';
                    const affordable = canAffordAmount(row.pricePln);
                    return (
                      <div
                        key={row.id}
                        className={`grid grid-cols-12 items-center gap-2 px-3 py-2.5 text-xs ${
                          isFlix ? 'bg-lime-950/15' : 'hover:bg-slate-900/60'
                        }`}
                      >
                        <div className="col-span-2">
                          <div className="font-mono text-sm font-black text-amber-300">
                            {row.departureTimeStr}
                          </div>
                          <div className="text-[10px] font-semibold text-slate-400">
                            {row.waitMinutes <= 1 ? 'TERAZ' : `za ${row.waitMinutes} min`} · Stan. {row.platformNumber}
                          </div>
                        </div>

                        <div className="col-span-3">
                          <span
                            className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-black ${
                              isFlix
                                ? 'border-lime-400/50 bg-[#73d700]/20 text-lime-300'
                                : 'border-sky-400/40 bg-sky-500/20 text-sky-200'
                            }`}
                          >
                            {row.lineCode} · {row.operator}
                          </span>
                          <div className="mt-0.5 text-[11px] text-slate-300">
                            {row.carrierName}
                          </div>
                        </div>

                        <div className="col-span-4">
                          <div className="font-bold text-white">
                            {getCountryFlagEmoji(row.destinationStop.country)}{' '}
                            {row.destinationStop.shortName}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Przystanek #{row.destinationStop.stopNumber} · {row.distanceKm} km · przyj. {row.arrivalTimeStr}
                          </div>
                        </div>

                        <div className="col-span-3 flex flex-col items-end gap-1">
                          <span className="font-mono text-xs font-black text-emerald-400">
                            {row.pricePln} zł
                          </span>
                          {isFlix ? (
                            <button
                              type="button"
                              onClick={() => {
                                setPickupStopNumberInput(String(stop.stopNumber));
                                setSelectedFlixDestId(row.destinationStop.id);
                                setActiveTab('flixbus');
                              }}
                              className="rounded-lg bg-[#73d700] px-2.5 py-1 text-[10px] font-black text-slate-950 hover:bg-[#84e812] cursor-pointer"
                            >
                              Zamów FlixBus
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!affordable || !isAtThisStop}
                              onClick={() => {
                                const q = computeIntercityTicketQuote(
                                  stop.id,
                                  row.destinationStop.id,
                                  'PKS',
                                  currentTimeMinutes
                                );
                                if (q && q.isAllowed) {
                                  onBuyAndRidePks({
                                    quote: q,
                                    paymentMethod,
                                    purchaseSource:
                                      stop.kind === 'terminal' ? 'station_booth' : 'driver',
                                  });
                                }
                              }}
                              className={`rounded-lg px-2.5 py-1 text-[10px] font-black transition ${
                                affordable && isAtThisStop
                                  ? 'bg-amber-600 text-white hover:bg-amber-500 cursor-pointer'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {!isAtThisStop
                                ? 'Podejdź na przystanek'
                                : stop.kind === 'terminal'
                                  ? 'Kup w kasie i jedź'
                                  : 'Kup u kierowcy'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PKS DOMESTIC ONLY (AT STATION BOOTH OR FROM DRIVER AT ROADSIDE STOP) */}
          {activeTab === 'pks_ticket' && (
            <div className="space-y-4">
              {!stop.domesticBusAvailable ? (
                <div className="rounded-xl border border-amber-500/40 bg-amber-950/40 p-5 text-center space-y-3">
                  <div className="text-base font-black text-amber-200">
                    🇵🇱 Zwykłe autobusy PKS jeżdżą wyłącznie na terenie Polski!
                  </div>
                  <p className="text-xs text-slate-300 max-w-xl mx-auto">
                    Znajdujesz się poza Polską ({getCountryLabelPl(stop.country)}). Aby wrócić do Polski lub podróżować między krajami, przejdź do zakładki <strong>Zamów FlixBus</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('flixbus')}
                    className="rounded-xl bg-[#73d700] px-4 py-2 text-xs font-black text-slate-950 hover:bg-[#84e812] cursor-pointer"
                  >
                    Przejdź do zamówienia FlixBus
                  </button>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-12">
                  <div className="space-y-2.5 md:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-wider text-amber-300">
                        1. Wybierz przystanek docelowy w Polsce (tylko PL)
                      </span>
                      <div className="flex gap-1">
                        {(
                          [
                            ['all', 'Wszystkie'],
                            ['terminals', 'Dworce'],
                            ['laybys', 'Zatoczki'],
                          ] as const
                        ).map(([fId, label]) => (
                          <button
                            key={fId}
                            type="button"
                            onClick={() => setPksFilter(fId)}
                            className={`rounded-lg px-2 py-1 text-[10px] font-bold cursor-pointer ${
                              pksFilter === fId
                                ? 'bg-amber-600 text-white'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={pksSearch}
                        onChange={(e) => setPksSearch(e.target.value)}
                        placeholder="Szukaj miasta, trasy (A2, S7, DK-15...) lub #nr przystanku..."
                        className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                      />
                    </div>

                    <div className="grid max-h-[310px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                      {filteredPksDestinations.map((dest) => {
                        const selected = dest.id === selectedPksDestId;
                        const q = computeIntercityTicketQuote(
                          stop.id,
                          dest.id,
                          'PKS',
                          currentTimeMinutes
                        );
                        return (
                          <button
                            key={dest.id}
                            type="button"
                            onClick={() => setSelectedPksDestId(dest.id)}
                            className={`flex flex-col rounded-xl border p-2.5 text-left transition cursor-pointer ${
                              selected
                                ? 'border-amber-400 bg-amber-950/50 ring-1 ring-amber-400/60'
                                : 'border-slate-800 bg-slate-900/70 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="truncate text-xs font-black text-white">
                                #{dest.stopNumber} {dest.shortName}
                              </span>
                              <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                                {dest.kind === 'terminal' ? 'DWORZEC' : dest.roadCode}
                              </span>
                            </div>
                            {q && (
                              <div className="mt-1.5 flex items-center justify-between text-[11px] font-bold">
                                <span className="text-slate-400">
                                  {q.distanceKm} km · {q.durationMinutes} min
                                </span>
                                <span className="text-emerald-400">{q.pricePln} zł</span>
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* PKS Checkout Card */}
                  <div className="flex flex-col justify-between rounded-xl border border-amber-500/30 bg-[#181207] p-4 md:col-span-5">
                    {pksQuote && (
                      <div className="space-y-2.5 text-xs">
                        <div className="text-xs font-black uppercase tracking-wider text-amber-300">
                          {stop.kind === 'terminal'
                            ? '🎫 Kasa Biletowa na Dworcu'
                            : '👨‍✈️ Zakup biletu u Kierowcy'}
                        </div>
                        <div className="rounded-xl border border-amber-500/20 bg-slate-950/75 p-3 space-y-1.5">
                          <div className="flex justify-between">
                            <span className="text-slate-400">Z przystanku:</span>
                            <span className="font-bold text-white">
                              #{pksQuote.fromStop.stopNumber} {pksQuote.fromStop.shortName}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Do:</span>
                            <span className="font-bold text-amber-200">
                              #{pksQuote.toStop.stopNumber} {pksQuote.toStop.shortName}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Czas oczekiwania:</span>
                            <span className="font-mono font-bold text-amber-300">
                              {pksQuote.waitMinutes} min (odjazd {pksQuote.departureTimeStr})
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Czas przejazdu:</span>
                            <span className="font-bold text-slate-200">
                              {pksQuote.durationMinutes} min ({pksQuote.distanceKm} km)
                            </span>
                          </div>
                          <div className="flex justify-between border-t border-slate-800 pt-2 text-sm">
                            <span className="font-bold text-slate-300">Cena PKS (PL):</span>
                            <span className="font-black text-emerald-400">
                              {pksQuote.pricePln} zł
                            </span>
                          </div>
                        </div>

                        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2 text-[11px] text-slate-300">
                          {stop.kind === 'terminal'
                            ? 'Kupujesz bilet bezpośrednio w kasie dworcowej (gotówką lub kartą) i wsiadasz na stanowisku.'
                            : 'Podczas czekania w zatoczce autobus PKS podjedzie na przystanek — kupisz bilet bezpośrednio u kierowcy (gotówką lub kartą).'}
                        </div>
                      </div>
                    )}

                    <div className="mt-4">
                      <button
                        type="button"
                        disabled={!pksQuote || !pksQuote.isAllowed || !isAtThisStop || !canAffordAmount(pksQuote.pricePln)}
                        onClick={() => {
                          if (pksQuote && pksQuote.isAllowed) {
                            onBuyAndRidePks({
                              quote: pksQuote,
                              paymentMethod,
                              purchaseSource:
                                stop.kind === 'terminal' ? 'station_booth' : 'driver',
                            });
                          }
                        }}
                        className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-black transition ${
                          pksQuote && isAtThisStop && canAffordAmount(pksQuote.pricePln)
                            ? 'bg-amber-600 text-white shadow-lg hover:bg-amber-500 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Bus className="h-4 w-4" />
                        {!isAtThisStop
                          ? `Podejdź na przystanek #${stop.stopNumber}`
                          : !pksQuote || !canAffordAmount(pksQuote.pricePln)
                            ? `Brak środków (${pksQuote?.pricePln ?? 0} zł)`
                            : stop.kind === 'terminal'
                              ? `Kup w kasie (${pksQuote.pricePln} zł) i jedź PKS`
                              : `Czekaj (${pksQuote.waitMinutes} min) i kup u kierowcy (${pksQuote.pricePln} zł)`}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: SPECIAL FLIXBUS ORDERABLE BY STOP NUMBER (PL + ABROAD) */}
          {activeTab === 'flixbus' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-lime-500/35 bg-lime-950/30 p-3 text-xs text-lime-100 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong className="text-lime-300">🟢 Specjalny Autokar FlixBus</strong> — zamów na dowolny numer przystanka (#1–#{INTERCITY_BUS_STOPS.length}) i podróżuj po Polsce lub za granicę (🇩🇪 Berlin, 🇸🇰 Bratysława).
                </div>
                <span className="rounded-lg border border-lime-400/40 bg-lime-900/50 px-2 py-0.5 text-[10px] font-black text-lime-200">
                  2× drożej od PKS · dłuższe czekanie · taniej niż autem!
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-12">
                <div className="space-y-3 md:col-span-7">
                  {/* Pickup Stop Number Picker */}
                  <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-black uppercase tracking-wider text-lime-300">
                        1. Miejsce podstawienia (Nr przystanka)
                      </label>
                      <button
                        type="button"
                        onClick={() => setPickupStopNumberInput(String(stop.stopNumber))}
                        className="rounded-lg border border-lime-500/40 bg-lime-950/60 px-2 py-0.5 text-[10px] font-bold text-lime-200 hover:bg-lime-900/60 cursor-pointer"
                      >
                        Ustaw obecny (#{stop.stopNumber})
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative w-32 shrink-0">
                        <Hash className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-lime-400" />
                        <input
                          type="number"
                          min={1}
                          max={INTERCITY_BUS_STOPS.length}
                          value={pickupStopNumberInput}
                          onChange={(e) => setPickupStopNumberInput(e.target.value)}
                          className="w-full rounded-xl border border-lime-500/40 bg-slate-950 py-1.5 pl-7 pr-2 font-mono text-sm font-black text-lime-300 focus:border-lime-400 focus:outline-none"
                        />
                      </div>
                      <select
                        value={effectivePickupStop.stopNumber}
                        onChange={(e) => setPickupStopNumberInput(e.target.value)}
                        className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs font-semibold text-white focus:border-lime-400 focus:outline-none"
                      >
                        {INTERCITY_TERMINALS.map((t) => (
                          <option key={t.id} value={t.stopNumber}>
                            #{t.stopNumber} · {getCountryFlagEmoji(t.country)} {t.shortName}
                          </option>
                        ))}
                        {INTERCITY_BUS_STOPS.filter((s) => s.kind === 'layby').map((l) => (
                          <option key={l.id} value={l.stopNumber}>
                            #{l.stopNumber} · 🛣️ {l.shortName} ({l.roadCode})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="text-[11px] text-slate-300">
                      {resolvedPickupStop ? (
                        <>
                          Wybrany odbiór:{' '}
                          <strong className="text-white">
                            #{resolvedPickupStop.stopNumber} {resolvedPickupStop.name}
                          </strong>
                        </>
                      ) : (
                        <span className="text-rose-400">
                          Brak przystanka o tym numerze — wpisz 1..{INTERCITY_BUS_STOPS.length}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Destination Picker (PL + DE + SK) */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-wider text-lime-300">
                        2. Wybierz cel (Polska lub Zagranica)
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            ['all', 'Wszystkie'],
                            ['international', '🇩🇪/🇸🇰 Zagranica'],
                            ['terminals', 'Dworce'],
                            ['laybys', 'Zatoczki'],
                          ] as const
                        ).map(([fId, label]) => (
                          <button
                            key={fId}
                            type="button"
                            onClick={() => setFlixFilter(fId)}
                            className={`rounded-lg px-2 py-1 text-[10px] font-bold cursor-pointer ${
                              flixFilter === fId
                                ? 'bg-[#73d700] text-slate-950'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={flixSearch}
                        onChange={(e) => setFlixSearch(e.target.value)}
                        placeholder="Szukaj celu: Berlin, Bratysława, Warszawa, #nr..."
                        className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-lime-400 focus:outline-none"
                      />
                    </div>

                    <div className="grid max-h-[225px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                      {filteredFlixDestinations.map((dest) => {
                        const selected = dest.id === selectedFlixDestId;
                        const q = computeIntercityTicketQuote(
                          effectivePickupStop.id,
                          dest.id,
                          'FLIXBUS',
                          currentTimeMinutes
                        );
                        return (
                          <button
                            key={dest.id}
                            type="button"
                            onClick={() => setSelectedFlixDestId(dest.id)}
                            className={`flex flex-col rounded-xl border p-2.5 text-left transition cursor-pointer ${
                              selected
                                ? 'border-lime-400 bg-lime-950/55 ring-1 ring-lime-400/70'
                                : 'border-slate-800 bg-slate-900/70 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="truncate text-xs font-black text-white">
                                {getCountryFlagEmoji(dest.country)} #{dest.stopNumber} {dest.shortName}
                              </span>
                              <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-lime-300">
                                {dest.country}
                              </span>
                            </div>
                            {q && (
                              <div className="mt-1.5 flex items-center justify-between text-[11px] font-bold">
                                <span className="text-slate-400">
                                  {q.distanceKm} km · {q.durationMinutes} min
                                </span>
                                <span className="text-lime-300">{q.pricePln} zł</span>
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* FlixBus Quote & Cost Comparison vs PKS & Own Car */}
                <div className="flex flex-col justify-between rounded-xl border border-lime-500/35 bg-[#091808] p-4 md:col-span-5">
                  {flixQuote && (
                    <div className="space-y-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-black uppercase tracking-wider text-lime-300">
                          🟢 Podsumowanie FlixBus
                        </span>
                        <span className="rounded bg-lime-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-lime-200">
                          {flixQuote.lineCode}
                        </span>
                      </div>

                      <div className="rounded-xl border border-lime-500/25 bg-slate-950/80 p-3 space-y-1.5">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Podstawienie na nr:</span>
                          <span className="font-bold text-white">
                            #{flixQuote.fromStop.stopNumber} {flixQuote.fromStop.shortName}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Cel podróży:</span>
                          <span className="font-bold text-lime-200">
                            {getCountryFlagEmoji(flixQuote.toStop.country)} #{flixQuote.toStop.stopNumber}{' '}
                            {flixQuote.toStop.shortName}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Czas oczekiwania:</span>
                          <span className="font-mono font-bold text-amber-300">
                            {flixQuote.waitMinutes} min (odjazd {flixQuote.departureTimeStr})
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Przejazd ({flixQuote.distanceKm} km):</span>
                          <span className="font-bold text-slate-200">
                            {flixQuote.durationMinutes} min (przyj. {flixQuote.arrivalTimeStr})
                          </span>
                        </div>
                      </div>

                      {/* Transparent Price Comparison: PKS vs FlixBus (2x) vs Own Car */}
                      <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 space-y-1.5">
                        <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                          Porównanie kosztów trasy ({flixQuote.distanceKm} km)
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-400">Zwykły bus (stawka PL):</span>
                          <span className="font-mono text-slate-300">{flixQuote.pksBasePricePln} zł</span>
                        </div>
                        <div className="flex items-center justify-between text-xs font-black">
                          <span className="text-lime-300">FlixBus (2× drożej):</span>
                          <span className="font-mono text-lime-300">{flixQuote.pricePln} zł</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] border-t border-slate-800 pt-1">
                          <span className="flex items-center gap-1 text-rose-300">
                            <Car className="h-3 w-3" /> Własne auto (paliwo + opłaty):
                          </span>
                          <span className="font-mono font-bold text-rose-300">
                            ~{flixQuote.carCostEstimatePln} zł
                          </span>
                        </div>
                        <div className="text-[11px] font-bold text-emerald-400">
                          ✅ Oszczędzasz ~{flixQuote.savingsVsCarPln} zł względem jazdy autem!
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="mt-4 space-y-2">
                    {flixQuote && isFlixPickupAtCurrentPlayerStop && (
                      <button
                        type="button"
                        disabled={!canAffordAmount(flixQuote.pricePln)}
                        onClick={() =>
                          onOrderFlixBus({
                            pickupStop: effectivePickupStop,
                            destinationStop: flixQuote.toStop,
                            quote: flixQuote,
                            paymentMethod,
                            waitAndBoardImmediately: true,
                          })
                        }
                        className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-black transition ${
                          canAffordAmount(flixQuote.pricePln)
                            ? 'bg-[#73d700] text-slate-950 shadow-lg hover:bg-[#84e812] cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Bus className="h-4 w-4" />
                        {canAffordAmount(flixQuote.pricePln)
                          ? `Zamów na #${effectivePickupStop.stopNumber} i czekaj (${flixQuote.waitMinutes} min · ${flixQuote.pricePln} zł)`
                          : `Brak środków (${flixQuote.pricePln} zł)`}
                      </button>
                    )}

                    {flixQuote && (
                      <button
                        type="button"
                        disabled={!canAffordAmount(flixQuote.pricePln)}
                        onClick={() =>
                          onOrderFlixBus({
                            pickupStop: effectivePickupStop,
                            destinationStop: flixQuote.toStop,
                            quote: flixQuote,
                            paymentMethod,
                            waitAndBoardImmediately: false,
                          })
                        }
                        className={`flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-extrabold transition ${
                          canAffordAmount(flixQuote.pricePln)
                            ? isFlixPickupAtCurrentPlayerStop
                              ? 'border-lime-400/40 bg-lime-950/60 text-lime-200 hover:bg-lime-900/60 cursor-pointer'
                              : 'border-lime-400 bg-[#73d700] text-slate-950 hover:bg-[#84e812] cursor-pointer'
                            : 'border-slate-800 bg-slate-900 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        {isFlixPickupAtCurrentPlayerStop
                          ? `Zarezerwuj na #${effectivePickupStop.stopNumber} (podejdziesz później)`
                          : `Zamów na Przystanek #${effectivePickupStop.stopNumber} i oznacz na GPS (${flixQuote.pricePln} zł)`}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
