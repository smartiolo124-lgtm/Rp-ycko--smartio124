import React, { useMemo, useState } from 'react';
import {
  Coffee,
  CreditCard,
  DoorOpen,
  Map as MapIcon,
  TrainFront,
  UserCheck,
  Utensils,
  Wallet,
} from 'lucide-react';
import { SaveGame } from '../game/types';
import { formatPLN } from '../game/catalog';
import {
  buyTrainWarsRefreshment,
  resolveTrainConductorFine,
  TRAIN_CONDUCTOR_DEBT_FINE,
  TRAIN_CONDUCTOR_ESCAPE_FAIL_FINE,
  TRAIN_CONDUCTOR_SPOT_FINE,
  TRAIN_WARS_MENU,
} from '../game/engine';
import { LiveTrainCarPose, LiveTrainSnapshot } from '../game/railwaySystem';
import { SaveCharacterAvatar } from './PlayerCharacterSprite';

export interface ActiveTrainRideHudState {
  trainId: string;
  trainNumber: string;
  trainName: string;
  operator: string;
  speedKmh: number;
  status: LiveTrainSnapshot['status'];
  doorsOpen: boolean;
  atStationName: string | null;
  atStationPlatform: number | null;
  nextStationName: string;
  etaMinutes: number;
  hasValidTicket: boolean;
  targetStationName: string | null;
  requestExit: boolean;
  carIndex: number;
  seatCarIndex: number | null;
  seatId: string | null;
  cars: LiveTrainCarPose[];
}

interface TrainSeatSpec {
  id: string;
  label: string;
  side: 'left_win' | 'left_aisle' | 'right_aisle' | 'right_win';
  isWindow: boolean;
  npcName: string | null;
  npcShirtHex: string;
}

const NPC_TRAVELER_NAMES = [
  'P. Marek',
  'Studentka Zosia',
  'Inż. Piotr',
  'P. Krystyna',
  'Kuba',
  'P. Anna',
  'Kierownik Jan',
  'Karolina',
];
const NPC_SHIRT_COLORS = [
  '#38bdf8',
  '#f472b6',
  '#34d399',
  '#fbbf24',
  '#a78bfa',
  '#fb7185',
  '#60a5fa',
];

function buildCarriageSeats(
  trainId: string,
  carIndex: number,
  isDining: boolean
): TrainSeatSpec[] {
  const rows = isDining ? 3 : 4;
  const cols: Array<{
    suffix: string;
    side: TrainSeatSpec['side'];
    isWindow: boolean;
  }> = [
    { suffix: 'A', side: 'left_win', isWindow: true },
    { suffix: 'B', side: 'left_aisle', isWindow: false },
    { suffix: 'C', side: 'right_aisle', isWindow: false },
    { suffix: 'D', side: 'right_win', isWindow: true },
  ];
  const seedBase =
    trainId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) + carIndex * 31;
  const seats: TrainSeatSpec[] = [];
  for (let r = 1; r <= rows; r++) {
    for (let cIdx = 0; cIdx < cols.length; cIdx++) {
      const col = cols[cIdx];
      const id = `${r}${col.suffix}`;
      const hash = (seedBase + r * 17 + cIdx * 7) % 10;
      // ~35% of seats occupied by NPC passengers so plenty of window & aisle seats are free!
      const hasNpc = hash < 3;
      seats.push({
        id,
        label: isDining ? `Stolik ${r} · ${col.suffix}` : `Miejsce ${id}`,
        side: col.side,
        isWindow: col.isWindow,
        npcName: hasNpc
          ? NPC_TRAVELER_NAMES[(seedBase + r + cIdx) % NPC_TRAVELER_NAMES.length]
          : null,
        npcShirtHex: NPC_SHIRT_COLORS[(seedBase + r * 3 + cIdx) % NPC_SHIRT_COLORS.length],
      });
    }
  }
  return seats;
}

interface TrainInteriorOverlayProps {
  save: SaveGame;
  ride: ActiveTrainRideHudState;
  isNight: boolean;
  weatherKind: 'clear' | 'rain' | 'snow' | 'fog' | string;
  timeSpeed?: number;
  onSetTimeSpeed?: (speed: number) => void;
  onSelectCar: (carIndex: number) => void;
  onSelectSeat: (carIndex: number, seatId: string | null) => void;
  onSwitchToMapView: () => void;
  onRequestExit: () => void;
  onUpdateSave: (next: SaveGame) => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
}

export const TrainInteriorOverlay: React.FC<TrainInteriorOverlayProps> = ({
  save,
  ride,
  isNight,
  weatherKind,
  timeSpeed = 1,
  onSetTimeSpeed,
  onSelectCar,
  onSelectSeat,
  onSwitchToMapView,
  onRequestExit,
  onUpdateSave,
  onToast,
}) => {
  const [warsPayMethod, setWarsPayMethod] = useState<'cash' | 'bank'>(
    (save.bankBalance ?? save.balance) >= (save.cashBalance ?? 0) ? 'bank' : 'cash'
  );

  const passengerCars = useMemo(
    () => ride.cars.filter((c) => c.wagonKind !== 'loco'),
    [ride.cars]
  );

  const currentCar =
    passengerCars.find((c) => c.index === ride.carIndex) ??
    passengerCars[0] ?? {
      index: 1,
      wagonKind: 'passenger' as const,
      x: 0,
      y: 0,
      angle: 0,
      length: 100,
      width: 34,
      isLead: false,
      isTail: false,
    };

  const isDiningCar = currentCar.wagonKind === 'dining';
  const seats = useMemo(
    () => buildCarriageSeats(ride.trainId, currentCar.index, isDiningCar),
    [ride.trainId, currentCar.index, isDiningCar]
  );

  const playerSeatedInThisCar =
    ride.seatId !== null && ride.seatCarIndex === currentCar.index;

  const isMoving = ride.speedKmh > 4;
  // Faster scroll duration = faster visual motion outside window
  const scrollDurationSec =
    ride.speedKmh >= 150
      ? 1.1
      : ride.speedKmh >= 90
        ? 1.8
        : ride.speedKmh >= 35
          ? 3.2
          : 6.5;

  const handleBuyWars = (itemId: (typeof TRAIN_WARS_MENU)[number]['id']) => {
    const res = buyTrainWarsRefreshment(save, itemId, warsPayMethod);
    if (res.error) {
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    onToast('ok', res.message);
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-slate-950/92 backdrop-blur-md text-white pt-16 sm:pt-18 pb-2 px-2 sm:px-4 overflow-y-auto">
      <style>{`
        @keyframes trainWindowScroll {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
      `}</style>

      <div className="mx-auto w-full max-w-4xl flex flex-col gap-2.5 my-auto">
        {/* Top Train Interior Control Header */}
        <div className="rounded-2xl border border-sky-400/35 bg-gradient-to-r from-[#0a1c42] via-[#102b60] to-[#0a1c42] px-3.5 py-2.5 shadow-xl flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/25 border border-sky-400/50 px-2 py-0.5 text-[11px] font-black text-sky-200">
                <TrainFront className="w-3.5 h-3.5" />
                {ride.trainNumber}
              </span>
              <span className="font-mono text-xs font-black text-amber-300">
                {ride.doorsOpen ? '0 km/h · POSTÓJ' : `${Math.round(ride.speedKmh)} km/h`}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-black border ${
                  ride.hasValidTicket
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                    : 'bg-rose-500/25 text-rose-200 border-rose-400/50 animate-pulse'
                }`}
              >
                {ride.hasValidTicket ? '🎫 Bilet ważny' : '🕶️ NA GAPĘ (bez biletu)'}
              </span>
            </div>
            <div className="text-xs text-slate-200 mt-1 truncate">
              {ride.atStationName ? (
                <span>
                  Postój na stacji:{' '}
                  <strong className="text-emerald-300">{ride.atStationName}</strong> (Peron{' '}
                  {ride.atStationPlatform ?? 1})
                </span>
              ) : (
                <span>
                  Następna stacja:{' '}
                  <strong className="text-white">{ride.nextStationName}</strong> (za ~
                  {Math.max(1, Math.round(ride.etaMinutes))} min)
                  {ride.targetStationName ? ` · Cel: ${ride.targetStationName}` : ''}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onSetTimeSpeed && (
              <div
                className="inline-flex items-center gap-1 rounded-xl border border-sky-400/35 bg-slate-900/90 px-1.5 py-1"
                role="group"
                aria-label="Przyspieszenie czasu w pociągu"
              >
                <span className="text-[10px] font-bold text-sky-200 px-1">⏱️</span>
                {[1, 2, 3, 5].map((spd) => {
                  const active = Math.min(5, Math.max(1, Math.round(timeSpeed))) === spd;
                  return (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => onSetTimeSpeed(spd)}
                      className={`min-w-[28px] h-6 px-1.5 rounded-lg font-mono text-[11px] font-black cursor-pointer transition-all active:scale-95 ${
                        active
                          ? 'bg-sky-500 text-white shadow'
                          : 'text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      {spd}x
                    </button>
                  );
                })}
              </div>
            )}
            <button
              type="button"
              onClick={onSwitchToMapView}
              className="rounded-xl border border-slate-600 bg-slate-900/90 hover:bg-slate-800 px-3 py-1.5 text-xs font-black text-slate-100 inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <MapIcon className="w-3.5 h-3.5 text-sky-400" />
              Widok mapy
            </button>
            <button
              type="button"
              onClick={onRequestExit}
              className={`rounded-xl px-3 py-1.5 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition shadow ${
                ride.doorsOpen
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  : ride.requestExit
                    ? 'bg-amber-500/30 border border-amber-400 text-amber-200'
                    : 'bg-sky-600 hover:bg-sky-500 text-white'
              }`}
            >
              <DoorOpen className="w-3.5 h-3.5" />
              {ride.doorsOpen
                ? `Wysiądź teraz (${ride.atStationName ?? 'Peron'})`
                : ride.requestExit
                  ? `Wysiadasz: ${ride.nextStationName}...`
                  : 'Wysiądź na najbliższej stacji'}
            </button>
          </div>
        </div>

        {/* Panoramic Carriage Windows (Animated Landscape Synced to Live Train Speed & Time/Weather) */}
        <div className="rounded-2xl border-2 border-slate-700/80 bg-slate-900 overflow-hidden shadow-2xl">
          <div className="relative h-28 sm:h-32 w-full overflow-hidden border-b-4 border-slate-800">
            {/* Sky backdrop */}
            <div
              className={`absolute inset-0 ${
                isNight
                  ? 'bg-gradient-to-b from-slate-950 via-[#0b1736] to-slate-900'
                  : 'bg-gradient-to-b from-sky-500 via-sky-300 to-emerald-100'
              }`}
            />

            {/* Scrolling scenery layer */}
            <div
              className="absolute inset-0 flex w-[200%]"
              style={
                isMoving
                  ? {
                      animation: `trainWindowScroll ${scrollDurationSec}s linear infinite`,
                    }
                  : undefined
              }
            >
              {[0, 1].map((dup) => (
                <div key={dup} className="relative w-1/2 h-full shrink-0">
                  {/* Distant hills */}
                  <div
                    className={`absolute bottom-6 left-0 right-0 h-12 rounded-t-[60%] ${
                      isNight ? 'bg-slate-900/90' : 'bg-emerald-700/45'
                    }`}
                  />
                  {/* Meadow / ground */}
                  <div
                    className={`absolute bottom-0 left-0 right-0 h-8 ${
                      weatherKind === 'snow'
                        ? isNight
                          ? 'bg-slate-400/50'
                          : 'bg-slate-100'
                        : isNight
                          ? 'bg-emerald-950'
                          : 'bg-emerald-700'
                    }`}
                  />
                  {/* Passing trees & catenary poles */}
                  {[10, 28, 46, 65, 84].map((pct) => (
                    <div
                      key={pct}
                      className="absolute bottom-7 w-1 bg-slate-500/80 h-16"
                      style={{ left: `${pct}%` }}
                    >
                      <div className="w-4 h-0.5 bg-slate-400/70 -ml-1.5 mt-1" />
                    </div>
                  ))}
                  {[6, 21, 38, 55, 74, 92].map((pct) => (
                    <div
                      key={pct}
                      className={`absolute bottom-5 w-5 h-7 rounded-t-full ${
                        isNight ? 'bg-emerald-950' : 'bg-emerald-800/85'
                      }`}
                      style={{ left: `${pct}%` }}
                    />
                  ))}
                </div>
              ))}
            </div>

            {/* Station Platform View when stopped */}
            {ride.atStationName && (
              <div className="absolute inset-x-0 bottom-0 h-12 bg-slate-800/95 border-t-2 border-amber-400/80 flex items-center justify-around px-6">
                <div className="rounded bg-[#0b1f47] border border-sky-400/70 px-3 py-1 text-[11px] font-black text-white shadow">
                  🚆 PKP · {ride.atStationName.toUpperCase()} · PERON {ride.atStationPlatform ?? 1}
                </div>
                <div className="hidden sm:block rounded bg-emerald-500/20 border border-emerald-400/50 px-2.5 py-0.5 text-[10px] font-black text-emerald-300">
                  DRZWI OTWARTE — MOŻESZ WYSIĄŚĆ
                </div>
              </div>
            )}

            {/* Rain / snow tint overlay */}
            {weatherKind === 'rain' && (
              <div className="absolute inset-0 bg-slate-900/25 pointer-events-none" />
            )}

            {/* Window Pillars Frame */}
            <div className="absolute inset-0 grid grid-cols-4 pointer-events-none">
              {[0, 1, 2, 3].map((w) => (
                <div
                  key={w}
                  className="border-x-4 border-slate-800/95 shadow-[inset_0_0_16px_rgba(0,0,0,0.45)]"
                />
              ))}
            </div>
          </div>

          {/* Carriage Selector Bar (Switch between coupled wagons) */}
          <div className="bg-slate-900/95 border-b border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {passengerCars.map((car) => {
                const isActiveCar = car.index === currentCar.index;
                const hasPlayerSeat = ride.seatCarIndex === car.index && ride.seatId !== null;
                return (
                  <button
                    key={car.index}
                    type="button"
                    onClick={() => onSelectCar(car.index)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition cursor-pointer inline-flex items-center gap-1 ${
                      isActiveCar
                        ? 'bg-sky-600 text-white shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <span>
                      {car.wagonKind === 'dining'
                        ? `🍽️ Wagon ${car.index} · WARS`
                        : `🚆 Wagon ${car.index}`}
                    </span>
                    {hasPlayerSeat && (
                      <span className="rounded bg-emerald-400/25 px-1 text-[9.5px] text-emerald-300">
                        💺 {ride.seatId}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs">
              {ride.seatId ? (
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 text-[11px] font-bold text-emerald-200">
                    💺 Siedzisz: Wagon {ride.seatCarIndex} · {ride.seatId}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectSeat(currentCar.index, null)}
                    className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 px-2.5 py-1 text-[11px] font-black text-slate-200 cursor-pointer"
                  >
                    🚶 Wstań
                  </button>
                </div>
              ) : (
                <span className="text-[11px] text-amber-300 font-bold">
                  🧍 Stoisz w korytarzu — kliknij wolne miejsce, aby usiąść!
                </span>
              )}
            </div>
          </div>

          {/* Interactive Carriage Interior: Selectable Seats + Aisle + Player Avatar */}
          <div className="p-3 sm:p-4 bg-gradient-to-b from-slate-900 to-slate-950 space-y-3">
            {isDiningCar && (
              <div className="rounded-xl border border-amber-400/40 bg-amber-950/25 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Utensils className="w-4 h-4 text-amber-300" />
                    <div>
                      <div className="text-xs font-black text-amber-200">
                        WAGON RESTAURACYJNY WARS · BAR POKŁADOWY
                      </div>
                      <div className="text-[10.5px] text-amber-100/75">
                        Świeża kawa i ciepłe posiłki w trakcie jazdy pociągiem
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setWarsPayMethod('cash')}
                      className={`px-2 py-1 rounded-lg text-[10.5px] font-black cursor-pointer inline-flex items-center gap-1 ${
                        warsPayMethod === 'cash'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      <Wallet className="w-3 h-3" />
                      {formatPLN(save.cashBalance ?? 0)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setWarsPayMethod('bank')}
                      className={`px-2 py-1 rounded-lg text-[10.5px] font-black cursor-pointer inline-flex items-center gap-1 ${
                        warsPayMethod === 'bank'
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      <CreditCard className="w-3 h-3" />
                      {formatPLN(save.bankBalance ?? save.balance)}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {TRAIN_WARS_MENU.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleBuyWars(item.id)}
                      className="rounded-xl border border-amber-500/35 bg-slate-900/90 hover:bg-amber-900/35 p-2 text-left transition cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs font-black text-white">
                        <span>
                          {item.emoji} {item.price} zł
                        </span>
                        <Coffee className="w-3 h-3 text-amber-300" />
                      </div>
                      <div className="text-[11px] font-bold text-slate-200 mt-0.5 truncate">
                        {item.name}
                      </div>
                      <div className="text-[10px] text-emerald-300 mt-0.5">
                        +{item.energyDelta} energii · {item.stressDelta} stresu
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Carriage Seat Rows (2 seats Left + Central Aisle + 2 seats Right) */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3">
              <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  {isDiningCar
                    ? 'Stoliki restauracyjne WARS — wybierz wolne krzesło'
                    : `Wnętrze wagonu ${currentCar.index} (${ride.operator}) — kliknij wolny fotel, aby zająć miejsce`}
                </span>
                {!playerSeatedInThisCar && ride.seatId !== null && (
                  <span className="text-sky-300 font-bold">
                    Twoje zajęte miejsce jest w Wagonie {ride.seatCarIndex}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {Array.from({ length: seats.length / 4 }, (_, rowIdx) => {
                  const rowSeats = seats.slice(rowIdx * 4, rowIdx * 4 + 4);
                  const renderSeatBtn = (seat: TrainSeatSpec) => {
                    const isPlayerHere =
                      ride.seatCarIndex === currentCar.index && ride.seatId === seat.id;
                    const isNpcOccupied = Boolean(seat.npcName);
                    return (
                      <button
                        key={seat.id}
                        type="button"
                        disabled={isNpcOccupied}
                        onClick={() =>
                          onSelectSeat(
                            currentCar.index,
                            isPlayerHere ? null : seat.id
                          )
                        }
                        className={`relative flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                          isPlayerHere
                            ? 'border-emerald-400 bg-emerald-950/65 ring-2 ring-emerald-400/50 cursor-pointer'
                            : isNpcOccupied
                              ? 'border-slate-800 bg-slate-900/55 opacity-70 cursor-not-allowed'
                              : 'border-slate-700 bg-slate-800/80 hover:border-sky-400 hover:bg-sky-950/45 cursor-pointer'
                        }`}
                      >
                        {isPlayerHere ? (
                          <SaveCharacterAvatar
                            save={save}
                            variant="portrait"
                            className="h-8 w-8 shrink-0 rounded-lg border border-emerald-400"
                          />
                        ) : isNpcOccupied ? (
                          <div
                            className="h-8 w-8 shrink-0 rounded-lg flex items-center justify-center text-xs font-black text-slate-950 border border-white/20"
                            style={{ backgroundColor: seat.npcShirtHex }}
                          >
                            👤
                          </div>
                        ) : (
                          <div className="h-8 w-8 shrink-0 rounded-lg border border-dashed border-sky-400/50 bg-slate-900/70 flex items-center justify-center text-sm">
                            💺
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-xs font-black text-white">
                              {seat.id}
                            </span>
                            <span className="text-[9.5px] text-slate-400">
                              {seat.isWindow ? 'Okno' : 'Korytarz'}
                            </span>
                          </div>
                          <div className="truncate text-[10.5px] font-bold">
                            {isPlayerHere ? (
                              <span className="text-emerald-300 flex items-center gap-1">
                                <UserCheck className="w-3 h-3" />
                                Ty (kliknij by wstać)
                              </span>
                            ) : isNpcOccupied ? (
                              <span className="text-slate-400">{seat.npcName}</span>
                            ) : (
                              <span className="text-sky-300">Wolne · Usiądź</span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  };

                  return (
                    <div
                      key={rowIdx}
                      className="grid grid-cols-11 items-center gap-1.5"
                    >
                      <div className="col-span-5 grid grid-cols-2 gap-1.5">
                        {renderSeatBtn(rowSeats[0])}
                        {renderSeatBtn(rowSeats[1])}
                      </div>
                      <div className="col-span-1 flex flex-col items-center justify-center text-[10px] font-mono text-slate-600">
                        <span className="h-6 w-px bg-slate-700/80" />
                        <span>R{rowIdx + 1}</span>
                      </div>
                      <div className="col-span-5 grid grid-cols-2 gap-1.5">
                        {renderSeatBtn(rowSeats[2])}
                        {renderSeatBtn(rowSeats[3])}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface TrainConductorModalProps {
  save: SaveGame;
  trainLabel: string;
  nearStationName: string;
  onUpdateSave: (next: SaveGame) => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onResolved: (result: { escapedAndExited: boolean; clearedToRide: boolean }) => void;
}

export const TrainConductorModal: React.FC<TrainConductorModalProps> = ({
  save,
  trainLabel,
  nearStationName,
  onUpdateSave,
  onToast,
  onResolved,
}) => {
  const handleChoice = (choice: 'pay_cash' | 'pay_bank' | 'ticket_debt' | 'try_escape') => {
    const res = resolveTrainConductorFine(save, choice, trainLabel, nearStationName);
    if (res.error) {
      onToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    onToast(res.escaped ? 'ok' : 'err', res.message);
    onResolved({
      escapedAndExited: Boolean(res.escaped),
      clearedToRide: Boolean(res.paidAndCleared),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
      <div className="w-full max-w-sm rounded-2xl border-2 border-rose-500/75 bg-slate-950 text-white shadow-2xl overflow-hidden">
        <div className="px-4 py-3 bg-gradient-to-r from-rose-950 via-red-900/80 to-slate-950 border-b border-rose-500/40">
          <div className="text-[10px] font-black uppercase tracking-widest text-rose-300">
            🚆 KONTROLA BILETÓW PKP · {trainLabel}
          </div>
          <h3 className="text-base font-black text-white mt-0.5">
            👮 Konduktor prosi o bilet do kontroli!
          </h3>
          <p className="text-xs text-rose-100/90 mt-1">
            Jedziesz <strong>bez ważnego biletu („na gapę”)</strong> w okolicy stacji{' '}
            <strong>{nearStationName}</strong>. Konduktor sprawdza dokumenty!
          </p>
        </div>

        <div className="p-3.5 space-y-2">
          <button
            type="button"
            disabled={(save.cashBalance || 0) < TRAIN_CONDUCTOR_SPOT_FINE}
            onClick={() => handleChoice('pay_cash')}
            className="w-full px-3 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-black flex items-center justify-between cursor-pointer"
          >
            <span>💵 Zapłać opłatę dodatkową (Gotówka)</span>
            <span className="font-mono">{formatPLN(TRAIN_CONDUCTOR_SPOT_FINE)}</span>
          </button>

          <button
            type="button"
            disabled={(save.bankBalance ?? save.balance ?? 0) < TRAIN_CONDUCTOR_SPOT_FINE}
            onClick={() => handleChoice('pay_bank')}
            className="w-full px-3 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-black flex items-center justify-between cursor-pointer"
          >
            <span>💳 Zapłać kartą u konduktora</span>
            <span className="font-mono">{formatPLN(TRAIN_CONDUCTOR_SPOT_FINE)}</span>
          </button>

          <button
            type="button"
            onClick={() => handleChoice('ticket_debt')}
            className="w-full px-3 py-2.5 rounded-xl bg-amber-800 hover:bg-amber-700 text-amber-50 text-xs font-black flex items-center justify-between cursor-pointer"
          >
            <span>📄 Przyjmij wezwanie PKP (14 dni na zapłatę)</span>
            <span className="font-mono">{formatPLN(TRAIN_CONDUCTOR_DEBT_FINE)}</span>
          </button>

          <button
            type="button"
            onClick={() => handleChoice('try_escape')}
            className="w-full px-3 py-2.5 rounded-xl bg-rose-950 hover:bg-rose-900 border border-rose-500/60 text-rose-100 text-xs font-black flex flex-col items-start gap-0.5 cursor-pointer"
          >
            <div className="w-full flex items-center justify-between">
              <span>🏃 Ucieknij przez inny wagon na stacji (36% szansy)</span>
              <span className="text-[10px] font-mono text-rose-300">RYZYKO</span>
            </div>
            <span className="text-[10px] font-normal text-rose-200/80">
              Porażka = mandat SOK {formatPLN(TRAIN_CONDUCTOR_ESCAPE_FAIL_FINE)} + dużo stresu.
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
