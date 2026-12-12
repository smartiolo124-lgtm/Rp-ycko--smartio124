import React, { useEffect, useState } from 'react';
import { formatPLN } from '../game/catalog';
import {
  BUS_KANAR_DEBT_FINE,
  BUS_KANAR_ESCAPE_FAIL_FINE,
  BUS_KANAR_SPOT_FINE,
  BUS_MONTHLY_PASS_PRICE,
  BUS_SINGLE_TICKET_PRICE,
  buyBusSingleTickets,
  buyMonthlyBusPass,
  getBusTransitState,
  getMonthlyBusPassDaysLeft,
  hasActiveMonthlyBusPass,
  resolveKanarInspectionFine,
} from '../game/engine';
import {
  CITY_BUS_STOPS,
  CityBusStop,
  estimateBusEtaToStopSec,
  LiveCityBus,
} from '../game/liveWorld';
import { SaveGame } from '../game/types';

export type BusBoardingMode = 'monthly_pass' | 'single_ticket' | 'no_ticket';

interface BusStopModalProps {
  stop: CityBusStop;
  save: SaveGame;
  getBuses: () => LiveCityBus[];
  onUpdateSave: (next: SaveGame) => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onWaitForBus: (stopId: string) => void;
  onBoardBus: (stop: CityBusStop, mode: BusBoardingMode, destinationStopId: string | null) => void;
  onClose: () => void;
}

export const BusStopModal: React.FC<BusStopModalProps> = ({
  stop,
  save,
  getBuses,
  onUpdateSave,
  onToast,
  onWaitForBus,
  onBoardBus,
  onClose,
}) => {
  const [payMethod, setPayMethod] = useState<'cash' | 'bank'>('cash');
  const [selectedDestId, setSelectedDestId] = useState<string>('');
  const [tab, setTab] = useState<'board' | 'tickets'>('board');
  const [etaInfo, setEtaInfo] = useState<{ busAtStop: boolean; minEtaSec: number; busId: string | null }>({
    busAtStop: false,
    minEtaSec: 45,
    busId: null,
  });

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  useEffect(() => {
    const syncEta = () => {
      const buses = getBuses();
      const atStop = buses.find((b) => b.atStopId === stop.id);
      if (atStop) {
        setEtaInfo({ busAtStop: true, minEtaSec: 0, busId: atStop.id });
        return;
      }
      let bestSec = 999;
      let bestId: string | null = null;
      for (const b of buses) {
        const sec = estimateBusEtaToStopSec(b, stop.id);
        if (sec < bestSec) {
          bestSec = sec;
          bestId = b.id;
        }
      }
      setEtaInfo({ busAtStop: false, minEtaSec: bestSec, busId: bestId });
    };
    syncEta();
    const timer = window.setInterval(syncEta, 450);
    return () => window.clearInterval(timer);
  }, [getBuses, stop.id]);

  const bt = getBusTransitState(save);
  const passActive = hasActiveMonthlyBusPass(save);
  const passDaysLeft = getMonthlyBusPassDaysLeft(save);
  const otherStops = CITY_BUS_STOPS.filter((s) => s.id !== stop.id);

  const handleBuyTickets = (qty: number) => {
    const res = buyBusSingleTickets(save, qty, payMethod);
    if (res.error) {
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) onToast('ok', res.message);
  };

  const handleBuyMonthly = () => {
    const res = buyMonthlyBusPass(save, payMethod);
    if (res.error) {
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) onToast('ok', res.message);
  };

  const formatEta = (sec: number): string => {
    if (sec <= 0) return 'Na przystanku!';
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    if (mins <= 0) return `za ~${rem} sek.`;
    return `za ~${mins} min ${rem} s`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[86dvh] flex flex-col rounded-2xl border-2 border-sky-500/50 bg-slate-950 text-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned compact header */}
        <div className="shrink-0 px-3.5 py-2.5 border-b border-slate-800 bg-gradient-to-r from-sky-950/90 via-slate-900 to-slate-950 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 shrink-0 rounded-lg bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center shadow">
              105
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-black text-white truncate">
                🚌 Przystanek: {stop.name}
              </h3>
              <div className="text-[10px] text-sky-300 font-semibold truncate">
                MZK Linia 105 · {stop.district}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 px-2.5 py-1 rounded-lg bg-red-500/25 hover:bg-red-500/40 border border-red-500/50 text-red-100 text-xs font-black cursor-pointer"
          >
            ✕ Wyjdź
          </button>
        </div>

        {/* Live Bus Arrival Strip + Ticket Summary */}
        <div className="shrink-0 px-3.5 py-2 bg-slate-900/90 border-b border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <span
                className={`inline-block w-2.5 h-2.5 rounded-full ${
                  etaInfo.busAtStop ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              <span className={etaInfo.busAtStop ? 'text-emerald-300' : 'text-amber-200'}>
                {etaInfo.busAtStop
                  ? 'Autobus Linii 105 stoi na przystanku!'
                  : `Następny autobus 105: ${formatEta(etaInfo.minEtaSec)}`}
              </span>
            </div>
            {!etaInfo.busAtStop && (
              <button
                type="button"
                onClick={() => onWaitForBus(stop.id)}
                className="shrink-0 px-2 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 text-[10px] font-black cursor-pointer"
              >
                ⏳ Poczekaj
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <div className="rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 flex items-center justify-between">
              <span className="text-slate-400">🎫 Bilety (2 zł):</span>
              <span className="font-mono font-black text-sky-300">{bt.singleTickets} szt.</span>
            </div>
            <div className="rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 flex items-center justify-between">
              <span className="text-slate-400">💳 Karta Miejska:</span>
              <span
                className={`font-mono font-black ${
                  passActive ? 'text-emerald-300' : 'text-slate-500'
                }`}
              >
                {passActive ? `${passDaysLeft} dni` : 'Brak'}
              </span>
            </div>
          </div>

          {/* Compact tab switcher */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setTab('board')}
              className={`py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                tab === 'board'
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              🚌 Wsiądź do autobusu
            </button>
            <button
              type="button"
              onClick={() => setTab('tickets')}
              className={`py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                tab === 'tickets'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              🎟️ Biletomat MZK
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          {tab === 'board' ? (
            <>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Cel podróży (opcjonalnie — możesz też wysiąść na dowolnym przystanku):
                </label>
                <select
                  value={selectedDestId}
                  onChange={(e) => setSelectedDestId(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs font-bold text-white"
                >
                  <option value="">Swobodna jazda (wysiądę sam na żądanie)</option>
                  {otherStops.map((s) => (
                    <option key={s.id} value={s.id}>
                      🚌 {s.name} ({s.district})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                {passActive && (
                  <button
                    type="button"
                    onClick={() => onBoardBus(stop, 'monthly_pass', selectedDestId || null)}
                    className="w-full px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow transition-all cursor-pointer flex items-center justify-between"
                  >
                    <span>💳 Wsiądź z Kartą Miejską (ważna do {bt.monthlyPassExpiresDate})</span>
                    <span className="font-mono bg-emerald-950/50 px-2 py-0.5 rounded">0 zł</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={bt.singleTickets <= 0}
                  onClick={() => onBoardBus(stop, 'single_ticket', selectedDestId || null)}
                  className="w-full px-3 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-black shadow transition-all cursor-pointer flex items-center justify-between"
                >
                  <span>
                    🎫 Skasuj 1 bilet jednorazowy{' '}
                    {bt.singleTickets > 0 ? `(masz ${bt.singleTickets} szt.)` : '(brak w zapasie)'}
                  </span>
                  <span className="font-mono bg-sky-950/50 px-2 py-0.5 rounded">-1 bilet</span>
                </button>

                {bt.singleTickets <= 0 && !passActive && (
                  <button
                    type="button"
                    onClick={() => setTab('tickets')}
                    className="w-full py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[11px] font-bold cursor-pointer"
                  >
                    🎟️ Nie masz biletu — przejdź do Biletomatu (2 zł/szt. lub 100 zł/mies.)
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onBoardBus(stop, 'no_ticket', selectedDestId || null)}
                  className="w-full px-3 py-2.5 rounded-xl bg-amber-950/75 hover:bg-amber-900/80 border border-amber-500/60 text-amber-100 text-xs font-black transition-all cursor-pointer flex flex-col items-start gap-0.5"
                >
                  <div className="w-full flex items-center justify-between">
                    <span>🕶️ Wsiądź BEZ BILETU („na gapę”)</span>
                    <span className="text-[10px] font-mono text-amber-300">0 zł · RYZYKO</span>
                  </div>
                  <span className="text-[10px] font-normal text-amber-200/80">
                    Rzadka kontrola kanara — mandat {BUS_KANAR_SPOT_FINE}–{BUS_KANAR_DEBT_FINE} zł w razie wpadki.
                  </span>
                </button>
              </div>

              {!etaInfo.busAtStop && (
                <p className="text-[10px] text-slate-400 text-center">
                  Kliknięcie wsiadania automatycznie poczeka na najbliższy autobus Linii 105 i zabierze Cię w trasę.
                </p>
              )}
            </>
          ) : (
            <>
              {/* Payment Method */}
              <div className="flex items-center justify-between gap-2 bg-slate-900 rounded-xl p-2 border border-slate-800">
                <span className="text-[11px] font-bold text-slate-300">Płatność:</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPayMethod('cash')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                      payMethod === 'cash'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    💵 Gotówka ({formatPLN(save.cashBalance)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayMethod('bank')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                      payMethod === 'bank'
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    💳 Karta ({formatPLN(save.bankBalance)})
                  </button>
                </div>
              </div>

              {/* Single Tickets (2 zł each, buy multiple in stock) */}
              <div className="rounded-xl border border-sky-500/35 bg-sky-950/25 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-black text-white">
                      🎫 Bilety w jedną stronę (na zapas)
                    </div>
                    <div className="text-[10px] text-sky-200/80">
                      {BUS_SINGLE_TICKET_PRICE} zł / szt. · Możesz kupić więcej na kolejne przejazdy
                    </div>
                  </div>
                  <span className="text-xs font-mono font-black text-sky-300">
                    Masz: {bt.singleTickets}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 5, 10, 20].map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      onClick={() => handleBuyTickets(qty)}
                      className="py-2 px-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-center transition-all cursor-pointer"
                    >
                      <div className="text-xs font-black">+{qty} szt.</div>
                      <div className="text-[10px] font-mono text-sky-100">
                        {qty * BUS_SINGLE_TICKET_PRICE} zł
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Monthly City Pass (100 zł / 30 days) */}
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-white">
                      💳 Karta Miejska (Bilet Miesięczny)
                    </div>
                    <div className="text-[10px] text-emerald-200/80">
                      Nielimitowane przejazdy przez 30 dni · Zero stresu przed kanarem
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-mono font-black text-emerald-300">
                    {BUS_MONTHLY_PASS_PRICE} zł
                  </span>
                </div>
                {passActive && bt.monthlyPassExpiresDate && (
                  <div className="text-[10px] font-bold text-emerald-300">
                    ✅ Aktywna do {bt.monthlyPassExpiresDate} (pozostało {passDaysLeft} dni). Zakup przedłuży ważność o kolejne 30 dni.
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleBuyMonthly}
                  className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition-all cursor-pointer"
                >
                  {passActive
                    ? `💳 Przedłuż Kartę Miejską +30 dni (${BUS_MONTHLY_PASS_PRICE} zł)`
                    : `💳 Kup Kartę Miejską na miesiąc (${BUS_MONTHLY_PASS_PRICE} zł)`}
                </button>
              </div>
            </>
          )}
        </div>

        {/* Pinned footer */}
        <div className="shrink-0 px-3.5 py-2 border-t border-slate-800 bg-slate-900/95 flex items-center justify-between text-[11px]">
          <span className="text-slate-400">
            Przejazdy: <strong className="text-white">{bt.totalBusRides}</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold cursor-pointer"
          >
            Zamknij
          </button>
        </div>
      </div>
    </div>
  );
};

interface KanarInspectionModalProps {
  save: SaveGame;
  stopName: string;
  onUpdateSave: (next: SaveGame) => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onResolved: (escapedAndExited: boolean) => void;
}

export const KanarInspectionModal: React.FC<KanarInspectionModalProps> = ({
  save,
  stopName,
  onUpdateSave,
  onToast,
  onResolved,
}) => {
  const handleChoice = (choice: 'pay_cash' | 'pay_bank' | 'ticket_debt' | 'try_escape') => {
    const res = resolveKanarInspectionFine(save, choice, stopName);
    if (res.error) {
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    onToast(res.escaped ? 'ok' : 'err', res.message);
    onResolved(Boolean(res.escaped));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
      <div className="w-full max-w-sm rounded-2xl border-2 border-rose-500/75 bg-slate-950 text-white shadow-2xl overflow-hidden">
        <div className="px-4 py-3 bg-gradient-to-r from-rose-950 via-red-900/80 to-slate-950 border-b border-rose-500/40">
          <div className="text-[10px] font-black uppercase tracking-widest text-rose-300">
            🚨 KONTROLA BILETÓW MZK — LINIA 105
          </div>
          <h3 className="text-base font-black text-white mt-0.5">
            🕵️ Kanar prosi o bilet!
          </h3>
          <p className="text-xs text-rose-100/90 mt-1">
            Jedziesz <strong>bez ważnego biletu („na gapę”)</strong> w okolicy przystanku{' '}
            <strong>{stopName}</strong>. Kontroler zablokował kasownik i żąda dokumentów!
          </p>
        </div>

        <div className="p-3.5 space-y-2">
          <button
            type="button"
            disabled={(save.cashBalance || 0) < BUS_KANAR_SPOT_FINE}
            onClick={() => handleChoice('pay_cash')}
            className="w-full px-3 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-black flex items-center justify-between cursor-pointer"
          >
            <span>💵 Zapłać mandat na miejscu (Gotówka)</span>
            <span className="font-mono">{formatPLN(BUS_KANAR_SPOT_FINE)}</span>
          </button>

          <button
            type="button"
            disabled={(save.bankBalance || 0) < BUS_KANAR_SPOT_FINE}
            onClick={() => handleChoice('pay_bank')}
            className="w-full px-3 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-black flex items-center justify-between cursor-pointer"
          >
            <span>💳 Zapłać kartą u kontrolera</span>
            <span className="font-mono">{formatPLN(BUS_KANAR_SPOT_FINE)}</span>
          </button>

          <button
            type="button"
            onClick={() => handleChoice('ticket_debt')}
            className="w-full px-3 py-2.5 rounded-xl bg-amber-800 hover:bg-amber-700 text-amber-50 text-xs font-black flex items-center justify-between cursor-pointer"
          >
            <span>📄 Weź wezwanie do zapłaty (14 dni)</span>
            <span className="font-mono">{formatPLN(BUS_KANAR_DEBT_FINE)}</span>
          </button>

          <button
            type="button"
            onClick={() => handleChoice('try_escape')}
            className="w-full px-3 py-2.5 rounded-xl bg-rose-950 hover:bg-rose-900 border border-rose-500/60 text-rose-100 text-xs font-black flex flex-col items-start gap-0.5 cursor-pointer"
          >
            <div className="w-full flex items-center justify-between">
              <span>🏃 Spróbuj wyskoczyć i uciec (38% szansy)</span>
              <span className="text-[10px] font-mono text-rose-300">RYZYKO</span>
            </div>
            <span className="text-[10px] font-normal text-rose-200/80">
              Porażka = podwyższony mandat {formatPLN(BUS_KANAR_ESCAPE_FAIL_FINE)} + dużo stresu.
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
