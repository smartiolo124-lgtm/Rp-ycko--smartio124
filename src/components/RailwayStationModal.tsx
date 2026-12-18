import React, { useMemo, useState } from 'react';
import {
  Clock,
  CreditCard,
  MapPin,
  Navigation,
  Radio,
  Ticket,
  TrainFront,
  Wallet,
  X,
} from 'lucide-react';
import {
  computeRailTicketQuote,
  formatClockMinutes,
  getAllLiveTrainSnapshots,
  getRailwayStationById,
  getStationTimetable,
  RAILWAY_STATIONS,
  RailwayStationId,
  RailTicketQuote,
} from '../game/liveWorld';

interface RailwayStationModalProps {
  stationId: RailwayStationId;
  currentTimeMinutes: number;
  cash: number;
  bankBalance: number;
  onClose: () => void;
  onTravelByTrain: (
    quote: RailTicketQuote,
    paymentMethod: 'cash' | 'bank'
  ) => void;
  onBoardTrainLive: (params: {
    stationId: RailwayStationId;
    trainId: string;
    targetStationId: RailwayStationId | null;
    ticketMode: 'ticket' | 'no_ticket';
    paymentMethod: 'cash' | 'bank';
    pricePln: number;
  }) => void;
  onWaitMinutes: (minutes: number, label: string) => void;
}

type ModalTab = 'timetable' | 'tickets' | 'live_trains';

export const RailwayStationModal: React.FC<RailwayStationModalProps> = ({
  stationId,
  currentTimeMinutes,
  cash,
  bankBalance,
  onClose,
  onTravelByTrain,
  onBoardTrainLive,
  onWaitMinutes,
}) => {
  const station = getRailwayStationById(stationId) ?? RAILWAY_STATIONS[0];
  const otherStations = useMemo(
    () => RAILWAY_STATIONS.filter((s) => s.id !== station.id),
    [station.id]
  );

  const [activeTab, setActiveTab] = useState<ModalTab>('timetable');
  const [targetStationId, setTargetStationId] = useState<RailwayStationId>(
    otherStations[0]?.id ?? 'station_miasto_centrum'
  );
  const [trainClass, setTrainClass] = useState<'IC' | 'REG'>('IC');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bank'>(
    bankBalance >= cash ? 'bank' : 'cash'
  );

  const timetable = useMemo(
    () => getStationTimetable(station.id, currentTimeMinutes, 12),
    [station.id, currentTimeMinutes]
  );

  const liveTrains = useMemo(
    () => getAllLiveTrainSnapshots(currentTimeMinutes, 0),
    [currentTimeMinutes]
  );

  const nextPassengerRow = useMemo(
    () => timetable.find((r) => r.isPassenger),
    [timetable]
  );

  const ticketQuote = useMemo(
    () =>
      computeRailTicketQuote(
        station.id,
        targetStationId,
        currentTimeMinutes,
        trainClass
      ),
    [station.id, targetStationId, currentTimeMinutes, trainClass]
  );

  const canAfford =
    ticketQuote !== null &&
    (paymentMethod === 'cash'
      ? cash >= ticketQuote.pricePln
      : bankBalance >= ticketQuote.pricePln);

  const operatorBadgeStyle = (op: string) => {
    if (op === 'PKP Intercity') {
      return 'bg-blue-600/30 text-sky-200 border-sky-400/40';
    }
    if (op === 'POLREGIO') {
      return 'bg-rose-600/30 text-rose-200 border-rose-400/40';
    }
    return 'bg-slate-600/40 text-lime-200 border-lime-400/40';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-sky-400/30 bg-slate-950 text-slate-100 shadow-2xl">
        {/* PKP Electronic Station Header */}
        <div className="flex items-start justify-between gap-4 border-b border-sky-500/25 bg-gradient-to-r from-[#0b1f47] via-[#102c63] to-[#0b1f47] px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded bg-sky-500/20 px-2 py-0.5 text-xs font-black tracking-wider text-sky-300 border border-sky-400/30">
                <TrainFront className="h-3.5 w-3.5" />
                PKP · {station.code}
              </span>
              <span className="text-xs font-semibold text-sky-200/80">
                {station.region} · Peron {station.platformNumber}
              </span>
              {nextPassengerRow?.status === 'NA PERONIE' && (
                <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 text-xs font-black text-emerald-300 border border-emerald-400/40 animate-pulse">
                  NA PERONIE: {nextPassengerRow.trainNumber}
                </span>
              )}
            </div>
            <h2 className="mt-1 truncate text-lg font-black tracking-tight text-white sm:text-xl">
              {station.name}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="rounded-xl border border-sky-400/30 bg-slate-950/70 px-3 py-1.5 text-right">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300/80">
                Zegar dworcowy
              </div>
              <div className="flex items-center justify-end gap-1.5 font-mono text-lg font-black text-amber-300">
                <Clock className="h-4 w-4 text-amber-400" />
                {formatClockMinutes(currentTimeMinutes)}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 bg-slate-900/80 p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white"
              aria-label="Zamknij dworzec"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 bg-slate-900/90 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('timetable')}
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition sm:text-sm ${
              activeTab === 'timetable'
                ? 'bg-sky-600 text-white shadow'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Clock className="h-4 w-4" />
            Tablica Przyjazdów i Odjazdów
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tickets')}
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition sm:text-sm ${
              activeTab === 'tickets'
                ? 'bg-sky-600 text-white shadow'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Ticket className="h-4 w-4" />
            Kasa Biletowa i Podróż
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('live_trains')}
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition sm:text-sm ${
              activeTab === 'live_trains'
                ? 'bg-sky-600 text-white shadow'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Radio className="h-4 w-4" />
            Pociągi na Żywo (4 składy)
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* TAB 1: ELECTRONIC PKP ARRIVAL & DEPARTURE BOARD */}
          {activeTab === 'timetable' && (
            <div className="space-y-4">
              {/* Quick Next-Train Banner */}
              {nextPassengerRow && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-500/30 bg-[#0a1b3d] p-4">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                      Najbliższy pociąg pasażerski · Peron {nextPassengerRow.platformNumber}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-base font-black text-white">
                      <span className="text-amber-300">
                        {nextPassengerRow.trainNumber}
                      </span>
                      <span>{nextPassengerRow.trainName}</span>
                    </div>
                    <div className="mt-1 text-xs text-slate-300">
                      Przyjazd:{' '}
                      <span className="font-mono font-bold text-amber-300">
                        {nextPassengerRow.arrivalTimeStr}
                      </span>{' '}
                      · Odjazd:{' '}
                      <span className="font-mono font-bold text-emerald-300">
                        {nextPassengerRow.departureTimeStr}
                      </span>{' '}
                      · Kierunek: {nextPassengerRow.routeSummary}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {nextPassengerRow.status === 'NA PERONIE' ? (
                      <button
                        type="button"
                        onClick={() =>
                          onBoardTrainLive({
                            stationId: station.id,
                            trainId: nextPassengerRow.trainId,
                            targetStationId: null,
                            ticketMode: 'no_ticket',
                            paymentMethod,
                            pricePln: 0,
                          })
                        }
                        className="rounded-xl border border-amber-400/60 bg-amber-950/75 px-3 py-2 text-xs font-extrabold text-amber-200 transition hover:bg-amber-900/80 cursor-pointer"
                      >
                        🕶️ Wsiądź na gapę (bez biletu)
                      </button>
                    ) : (
                      nextPassengerRow.etaMinutes > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onWaitMinutes(
                              nextPassengerRow.etaMinutes,
                              `Poczekano na peronie na pociąg ${nextPassengerRow.trainNumber} (${nextPassengerRow.arrivalTimeStr}).`
                            )
                          }
                          className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-extrabold text-amber-200 transition hover:bg-amber-500/25 cursor-pointer"
                        >
                          ⏱️ Poczekaj {nextPassengerRow.etaMinutes} min na przyjazd
                        </button>
                      )
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveTab('tickets')}
                      className="rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-sky-500 cursor-pointer"
                    >
                      🎫 Kup bilet i jedź na żywo
                    </button>
                  </div>
                </div>
              )}

              {/* Classic Blue PKP Timetable Grid */}
              <div className="overflow-hidden rounded-xl border border-sky-500/30 bg-[#071530]">
                <div className="grid grid-cols-12 border-b border-sky-500/30 bg-[#0d2450] px-3 py-2 text-[11px] font-black uppercase tracking-wider text-sky-200">
                  <div className="col-span-2">Przyjazd</div>
                  <div className="col-span-2">Odjazd</div>
                  <div className="col-span-3">Pociąg / Przewoźnik</div>
                  <div className="col-span-3">Kierunek / Trasa</div>
                  <div className="col-span-2 text-right">Status</div>
                </div>
                <div className="divide-y divide-sky-900/60">
                  {timetable.map((row) => (
                    <div
                      key={row.id}
                      className={`grid grid-cols-12 items-center px-3 py-2.5 text-xs ${
                        row.status === 'NA PERONIE'
                          ? 'bg-emerald-950/45'
                          : !row.isPassenger
                            ? 'bg-slate-950/40 opacity-80'
                            : 'hover:bg-sky-950/35'
                      }`}
                    >
                      <div className="col-span-2 font-mono text-sm font-black text-amber-300">
                        {row.arrivalTimeStr}
                        <div className="font-sans text-[10px] font-semibold text-sky-300/80">
                          {row.status === 'NA PERONIE'
                            ? 'TERAZ'
                            : `za ${row.etaMinutes} min`}
                        </div>
                      </div>
                      <div className="col-span-2 font-mono text-sm font-bold text-slate-200">
                        {row.isPassenger ? row.departureTimeStr : 'przejazd'}
                        <div className="font-sans text-[10px] text-slate-400">
                          Peron {row.platformNumber}
                        </div>
                      </div>
                      <div className="col-span-3 pr-2">
                        <div className="font-extrabold text-white">
                          {row.trainNumber}
                        </div>
                        <div className="truncate text-[11px] text-slate-300">
                          {row.trainName}
                        </div>
                        <span
                          className={`mt-0.5 inline-block rounded border px-1.5 py-0.2 text-[10px] font-bold ${operatorBadgeStyle(
                            row.operator
                          )}`}
                        >
                          {row.operator}
                        </span>
                      </div>
                      <div className="col-span-3 pr-2 text-slate-200">
                        <div className="font-bold text-sky-200">
                          → {row.nextStopLabel}
                        </div>
                        <div className="truncate text-[11px] text-slate-400">
                          {row.routeSummary}
                        </div>
                      </div>
                      <div className="col-span-2 text-right">
                        <span
                          className={`inline-block rounded px-2 py-0.5 text-[10px] font-black tracking-wide ${
                            row.status === 'NA PERONIE'
                              ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                              : row.status === 'WJAZD'
                                ? 'bg-amber-500/25 text-amber-300 border border-amber-400/40'
                                : row.status === 'PRZEJAZD'
                                  ? 'bg-slate-700/60 text-slate-300 border border-slate-600'
                                  : 'bg-sky-500/20 text-sky-200 border border-sky-400/30'
                          }`}
                        >
                          {row.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TICKET OFFICE & RAIL TRAVEL */}
          {activeTab === 'tickets' && (
            <div className="grid gap-4 md:grid-cols-12">
              {/* Destination Picker */}
              <div className="space-y-3 md:col-span-7">
                <div className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                  1. Wybierz dworzec docelowy (Magistrala 45×45 km)
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {otherStations.map((dest) => {
                    const selected = dest.id === targetStationId;
                    const q = computeRailTicketQuote(
                      station.id,
                      dest.id,
                      currentTimeMinutes,
                      trainClass
                    );
                    return (
                      <button
                        key={dest.id}
                        type="button"
                        onClick={() => setTargetStationId(dest.id)}
                        className={`flex flex-col rounded-xl border p-3 text-left transition ${
                          selected
                            ? 'border-sky-400 bg-sky-950/60 ring-1 ring-sky-400/60'
                            : 'border-slate-800 bg-slate-900/70 hover:border-slate-600 hover:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-black text-white">
                            {dest.city}
                          </span>
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                            {dest.code}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          {dest.region}
                        </div>
                        {q && (
                          <div className="mt-2 flex items-center justify-between text-xs font-bold">
                            <span className="text-slate-300">
                              {q.distanceKm} km · {q.durationMinutes} min
                            </span>
                            <span className="text-emerald-400">
                              {q.pricePln} zł
                            </span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ticket Summary & Checkout */}
              <div className="flex flex-col justify-between rounded-xl border border-sky-500/30 bg-[#081734] p-4 md:col-span-5">
                <div className="space-y-4">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                      2. Klasa pociągu
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setTrainClass('IC')}
                        className={`rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                          trainClass === 'IC'
                            ? 'border-sky-400 bg-sky-600/30 text-white'
                            : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        🚆 PKP Intercity
                        <div className="text-[10px] font-normal text-sky-200/80">
                          Szybszy · EIP / IC
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTrainClass('REG')}
                        className={`rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                          trainClass === 'REG'
                            ? 'border-rose-400 bg-rose-600/30 text-white'
                            : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        🚆 POLREGIO
                        <div className="text-[10px] font-normal text-rose-200/80">
                          Tańszy · REG
                        </div>
                      </button>
                    </div>
                  </div>

                  {ticketQuote && (
                    <div className="space-y-2 rounded-xl border border-sky-500/20 bg-slate-950/70 p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Trasa:</span>
                        <span className="font-extrabold text-white">
                          {ticketQuote.fromStation.code} →{' '}
                          {ticketQuote.toStation.code}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Skład:</span>
                        <span className="font-bold text-sky-300">
                          {ticketQuote.trainNumber}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Odjazd z peronu:</span>
                        <span className="font-mono font-bold text-amber-300">
                          {ticketQuote.nextDepartureStr}{' '}
                          {ticketQuote.waitMinutes === 0
                            ? '(NA PERONIE)'
                            : `(za ${ticketQuote.waitMinutes} min)`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">
                          Planowy przyjazd:
                        </span>
                        <span className="font-mono font-bold text-emerald-300">
                          {ticketQuote.estimatedArrivalStr}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">
                          Czas przejazdu ({ticketQuote.stopsCount} st.):
                        </span>
                        <span className="font-bold text-slate-200">
                          {ticketQuote.durationMinutes} min ({ticketQuote.distanceKm} km)
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-800 pt-2 text-sm">
                        <span className="font-bold text-slate-300">
                          Cena biletu:
                        </span>
                        <span className="font-black text-emerald-400">
                          {ticketQuote.pricePln} zł
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Payment Source */}
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                      3. Metoda płatności
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('cash')}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          paymentMethod === 'cash'
                            ? 'border-emerald-400 bg-emerald-600/25 text-emerald-200'
                            : 'border-slate-700 bg-slate-900/70 text-slate-300'
                        }`}
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        Gotówka ({Math.round(cash).toLocaleString('pl-PL')} zł)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('bank')}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          paymentMethod === 'bank'
                            ? 'border-sky-400 bg-sky-600/25 text-sky-200'
                            : 'border-slate-700 bg-slate-900/70 text-slate-300'
                        }`}
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        Karta ({Math.round(bankBalance).toLocaleString('pl-PL')} zł)
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <button
                    type="button"
                    disabled={!ticketQuote || !canAfford}
                    onClick={() => {
                      if (ticketQuote && canAfford) {
                        onBoardTrainLive({
                          stationId: station.id,
                          trainId: ticketQuote.trainId,
                          targetStationId: ticketQuote.toStation.id,
                          ticketMode: 'ticket',
                          paymentMethod,
                          pricePln: ticketQuote.pricePln,
                        });
                      }
                    }}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-black transition cursor-pointer ${
                      canAfford
                        ? 'bg-emerald-600 text-white shadow-lg hover:bg-emerald-500'
                        : 'cursor-not-allowed bg-slate-800 text-slate-500'
                    }`}
                  >
                    <TrainFront className="h-4 w-4" />
                    {canAfford && ticketQuote
                      ? `Kup bilet (${ticketQuote.pricePln} zł) i jedź na żywo do ${ticketQuote.toStation.city}`
                      : 'Brak środków na bilet'}
                  </button>

                  <button
                    type="button"
                    disabled={!ticketQuote}
                    onClick={() => {
                      if (ticketQuote) {
                        onBoardTrainLive({
                          stationId: station.id,
                          trainId: ticketQuote.trainId,
                          targetStationId: ticketQuote.toStation.id,
                          ticketMode: 'no_ticket',
                          paymentMethod,
                          pricePln: 0,
                        });
                      }
                    }}
                    className="flex w-full flex-col items-center justify-center gap-0.5 rounded-xl border border-amber-500/60 bg-amber-950/70 px-3 py-2 text-xs font-black text-amber-100 transition hover:bg-amber-900/80 cursor-pointer"
                  >
                    <span>🕶️ Wsiądź BEZ BILETU („na gapę” · 0 zł)</span>
                    <span className="text-[10px] font-normal text-amber-200/80">
                      Ryzyko kontroli konduktora PKP i mandatu (240–560 zł)
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!ticketQuote || !canAfford}
                    onClick={() => {
                      if (ticketQuote && canAfford) {
                        onTravelByTrain(ticketQuote, paymentMethod);
                      }
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-[11px] font-bold text-slate-300 transition hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                  >
                    <Navigation className="h-3 w-3" />
                    <span>⚡ Pomiń przejazd (szybki przyjazd do {ticketQuote?.toStation.city})</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: LIVE TRACKER FOR ALL 4 TRAINS CIRCULATING THE MAP */}
          {activeTab === 'live_trains' && (
            <div className="space-y-3">
              <div className="text-xs text-slate-300">
                Wszystkie 4 składy kursują w czasie rzeczywistym po pełnej pętli
                kolejowej 45×45 km (Góry → Metropolia → Centrum → Bałtyk) i
                zatrzymują się punktualnie na wszystkich 8 dworcach.
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {liveTrains.map((t) => (
                  <div
                    key={t.spec.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/80 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-black text-amber-300">
                            {t.spec.number}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${operatorBadgeStyle(
                              t.spec.operator
                            )}`}
                          >
                            {t.spec.operator}
                          </span>
                        </div>
                        <div className="mt-0.5 text-sm font-extrabold text-white">
                          {t.spec.name}
                        </div>
                      </div>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-black ${
                          t.status === 'at_station'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                            : 'bg-sky-500/20 text-sky-200 border border-sky-400/30'
                        }`}
                      >
                        {t.status === 'at_station'
                          ? 'NA PERONIE'
                          : `${t.speedKmh} km/h`}
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-sky-400" />
                        {t.status === 'at_station' && t.currentStation ? (
                          <span>
                            Postój na stacji:{' '}
                            <strong className="text-emerald-300">
                              {t.currentStation.city}
                            </strong>{' '}
                            (odjazd za {Math.max(1, Math.ceil(t.dwellRemainingMinutes))} min)
                          </span>
                        ) : (
                          <span>
                            Następna stacja:{' '}
                            <strong className="text-white">
                              {t.nextStation.city}
                            </strong>{' '}
                            (przyjazd za {Math.max(1, Math.round(t.etaMinutes))} min)
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Skład: {t.spec.carCount} wagonów · Prędkość maks.{' '}
                        {t.spec.maxSpeedKmh} km/h
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
