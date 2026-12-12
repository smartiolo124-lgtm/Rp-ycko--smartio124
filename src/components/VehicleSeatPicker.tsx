import React from 'react';
import {
  getVehicleSeatLayout,
  type VehicleSeatId,
  type VehicleSeatSpec,
} from '../game/hitchhikeAndSeatSystem';
import type { LiveCarClass, LiveTrafficVehicleKind } from '../game/liveWorld';

interface VehicleSeatPickerProps {
  selectedSeat: VehicleSeatId;
  onSelectSeat: (seatId: VehicleSeatId) => void;
  seatsCount?: number;
  doorsCount?: number;
  carClass?: LiveCarClass;
  vehicleKind?: LiveTrafficVehicleKind;
  /** If true, driver seat can be clicked (e.g. player's own car or abandoned car). If false, driver seat is occupied by NPC driver. */
  allowDriverSeat: boolean;
  driverLabel?: string;
  compact?: boolean;
  accentTone?: 'sky' | 'emerald' | 'amber';
}

export const VehicleSeatPicker: React.FC<VehicleSeatPickerProps> = ({
  selectedSeat,
  onSelectSeat,
  seatsCount,
  doorsCount,
  carClass,
  vehicleKind,
  allowDriverSeat,
  driverLabel = 'Kierowca',
  compact = false,
  accentTone = 'sky',
}) => {
  const layout = getVehicleSeatLayout({
    seatsCount,
    doorsCount,
    carClass,
    vehicleKind,
  });

  const frontLeft = layout.find((s) => s.id === 'driver');
  const frontRight = layout.find((s) => s.id === 'front_right');
  const rearSeats = layout.filter((s) => s.row === 'rear');

  const activeBorder =
    accentTone === 'emerald'
      ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
      : accentTone === 'amber'
        ? 'border-amber-400 bg-amber-500/25 text-amber-100 shadow-[0_0_12px_rgba(245,158,11,0.35)]'
        : 'border-sky-400 bg-sky-500/25 text-sky-100 shadow-[0_0_12px_rgba(56,189,248,0.35)]';

  const renderSeatButton = (seat: VehicleSeatSpec) => {
    const isSelected = selectedSeat === seat.id;
    const isNpcDriver = seat.isDriver && !allowDriverSeat;

    return (
      <button
        key={seat.id}
        type="button"
        disabled={isNpcDriver}
        onClick={() => onSelectSeat(seat.id)}
        title={isNpcDriver ? `Zajęte: ${driverLabel}` : seat.label}
        className={`relative rounded-xl border transition-all text-left flex flex-col justify-between ${
          compact ? 'px-2 py-1.5 min-h-[42px]' : 'px-2.5 py-2 min-h-[54px]'
        } ${
          isNpcDriver
            ? 'border-slate-700/80 bg-slate-900/75 text-slate-400 cursor-not-allowed opacity-85'
            : isSelected
              ? `${activeBorder} cursor-pointer ring-1 ring-white/30`
              : 'border-white/15 bg-slate-900/85 hover:bg-slate-800 hover:border-white/30 text-slate-200 cursor-pointer'
        }`}
      >
        <div className="flex items-center justify-between gap-1 w-full">
          <span className={compact ? 'text-xs' : 'text-sm'}>{seat.icon}</span>
          {isNpcDriver ? (
            <span className="text-[9px] font-bold uppercase tracking-wider px-1 py-0.5 rounded bg-slate-800 text-slate-300">
              Zajęte
            </span>
          ) : isSelected ? (
            <span className="text-[9px] font-black uppercase tracking-wider px-1 py-0.5 rounded bg-white text-slate-950">
              Ty
            </span>
          ) : (
            <span className="text-[9px] font-semibold text-slate-400">Wolne</span>
          )}
        </div>
        <div className="mt-1">
          <div className={`${compact ? 'text-[10px]' : 'text-[11px]'} font-bold leading-tight truncate`}>
            {isNpcDriver ? driverLabel : seat.shortLabel}
          </div>
          {!compact && (
            <div className="text-[9px] text-slate-400 truncate">
              {seat.isDriver ? 'Kierowanie' : 'Pasażer'}
            </div>
          )}
        </div>
      </button>
    );
  };

  return (
    <div className="rounded-2xl border border-white/15 bg-slate-950/90 p-2.5 space-y-2">
      {/* Windshield top visual bar */}
      <div className="flex items-center justify-between px-1">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-300">
          💺 Wybór siedzenia w pojeździe
        </span>
        <span className="text-[10px] text-slate-400">
          {layout.length} {layout.length === 2 ? 'miejsca' : 'miejsc'}
        </span>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-2 space-y-2">
        <div className="h-1.5 w-3/4 mx-auto rounded-full bg-gradient-to-r from-sky-500/20 via-sky-300/60 to-sky-500/20" />
        <div className="text-[9px] text-center uppercase tracking-widest text-slate-500 font-bold -mt-1">
          Przód / Szyba czołowa
        </div>

        {/* Front Row */}
        <div className="grid grid-cols-2 gap-1.5">
          {frontLeft && renderSeatButton(frontLeft)}
          {frontRight && renderSeatButton(frontRight)}
        </div>

        {/* Rear Row (if 3+ seats) */}
        {rearSeats.length > 0 && (
          <div
            className={`grid gap-1.5 ${
              rearSeats.length === 1
                ? 'grid-cols-1'
                : rearSeats.length === 2
                  ? 'grid-cols-2'
                  : 'grid-cols-3'
            }`}
          >
            {rearSeats.map((seat) => renderSeatButton(seat))}
          </div>
        )}
      </div>
    </div>
  );
};
