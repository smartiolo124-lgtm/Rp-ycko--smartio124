import React from 'react';
import {
  getVehicleSeatLayout,
  type VehicleSeatId,
  type VehicleSeatSpec,
} from '../game/hitchhikeAndSeatSystem';
import type { LiveCarClass, LiveTrafficVehicleKind } from '../game/liveWorld';

interface VehicleSeatPickerProps {
  selectedSeat: VehicleSeatId | null;
  onSelectSeat: (seatId: VehicleSeatId) => void;
  seatsCount?: number;
  doorsCount?: number;
  carClass?: LiveCarClass;
  vehicleKind?: LiveTrafficVehicleKind;
  /** If true, driver seat can be clicked (e.g. player's own car or abandoned car). If false, driver seat is occupied by NPC driver. */
  allowDriverSeat: boolean;
  driverLabel?: string;
  compact?: boolean;
  /** Kept for compatibility with callers; icon always renders without a background. */
  accentTone?: 'sky' | 'emerald' | 'amber';
  /** 'white' renders pure white (for top-right map HUD); 'contrast' adapts to light/dark drawer surfaces. */
  tone?: 'white' | 'contrast';
  className?: string;
}

const TopDownSeatSvg: React.FC<{
  selected: boolean;
  occupiedNpc: boolean;
  isDriver: boolean;
  compactRear?: boolean;
}> = ({ selected, occupiedNpc, isDriver, compactRear }) => (
  <svg
    viewBox="0 0 20 22"
    fill="none"
    aria-hidden="true"
    className={compactRear ? 'w-3 h-3.5' : 'w-3.5 h-4'}
  >
    {/* Steering wheel cue directly in front of driver seat */}
    {isDriver && (
      <path
        d="M 4.5 2.8 Q 10 0.6 15.5 2.8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity={occupiedNpc ? 0.45 : 0.95}
      />
    )}
    {/* Seat cushion + side bolsters seen from above */}
    <rect
      x="3"
      y="5.5"
      width="14"
      height="11.5"
      rx="3.2"
      fill={selected ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeDasharray={occupiedNpc ? '2.5 1.8' : undefined}
    />
    {/* Backrest & headrest top contour at bottom of seat (facing upward) */}
    <rect
      x="4.5"
      y="16.2"
      width="11"
      height="3.6"
      rx="1.8"
      fill={selected ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeDasharray={occupiedNpc ? '2 1.5' : undefined}
    />
    {/* Tiny center dot when occupied by NPC driver */}
    {occupiedNpc && (
      <circle cx="10" cy="11.2" r="2.2" fill="currentColor" opacity="0.85" />
    )}
  </svg>
);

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
  tone = 'white',
  className = '',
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
  const isTruck = vehicleKind === 'semi_truck';
  const isSport = carClass === 'sport';

  const colorClass =
    tone === 'contrast'
      ? 'text-slate-900 dark:text-white'
      : 'text-white drop-shadow-[0_1.5px_3px_rgba(0,0,0,0.9)]';

  const renderSeatButton = (seat: VehicleSeatSpec, compactRear = false) => {
    const isSelected = selectedSeat === seat.id;
    const isNpcDriver = seat.isDriver && !allowDriverSeat;

    return (
      <button
        key={seat.id}
        type="button"
        disabled={isNpcDriver}
        onClick={() => onSelectSeat(seat.id)}
        title={isNpcDriver ? `Zajęte: ${driverLabel}` : seat.label}
        aria-label={isNpcDriver ? `Zajęte: ${driverLabel}` : seat.label}
        className={`relative flex items-center justify-center rounded transition-transform duration-150 bg-transparent border-0 p-0 ${
          isNpcDriver
            ? 'opacity-40 cursor-not-allowed'
            : isSelected
              ? 'opacity-100 scale-110 cursor-pointer drop-shadow-[0_0_4px_rgba(255,255,255,0.85)]'
              : 'opacity-80 hover:opacity-100 hover:scale-110 cursor-pointer'
        }`}
      >
        <TopDownSeatSvg
          selected={isSelected}
          occupiedNpc={isNpcDriver}
          isDriver={seat.isDriver}
          compactRear={compactRear}
        />
      </button>
    );
  };

  return (
    <div
      role="group"
      aria-label="Wybierz siedzenie w pojeździe"
      className={`relative inline-block select-none bg-transparent ${colorClass} ${
        compact ? 'w-[48px] h-[72px]' : 'w-[54px] h-[82px]'
      } ${className}`}
    >
      {/* Top-down white vehicle outline SVG (transparent background) */}
      <svg
        viewBox="0 0 64 96"
        fill="none"
        aria-hidden="true"
        className="w-full h-full pointer-events-none"
      >
        {/* Left & Right Side Mirrors */}
        <path
          d="M 8 27 L 3 29 L 3 32 L 8 31 M 56 27 L 61 29 L 61 32 L 56 31"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {isTruck ? (
          /* Top-down truck cab outline */
          <path
            d="M 14 7 Q 32 4 50 7 Q 55 10 55 18 L 55 82 Q 55 90 48 92 L 16 92 Q 9 90 9 82 L 9 18 Q 9 10 14 7 Z"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        ) : (
          /* Top-down sleek passenger / sport car outline */
          <path
            d={
              isSport
                ? 'M 17 6 C 25 2, 39 2, 47 6 C 53 10, 56 18, 56 29 L 55 77 C 55 86, 52 91, 46 93 C 38 95, 26 95, 18 93 C 12 91, 9 86, 9 77 L 8 29 C 8 18, 11 10, 17 6 Z'
                : 'M 16 6 C 24 2, 40 2, 48 6 C 53 10, 56 17, 56 27 L 56 77 C 56 86, 53 91, 47 93 C 39 95, 25 95, 17 93 C 11 91, 8 86, 8 77 L 8 27 C 8 17, 11 10, 16 6 Z'
            }
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        )}

        {/* Front windshield arc (top = front of car) */}
        <path
          d="M 13.5 23 Q 32 16 50.5 23"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Rear window arc */}
        {!isTruck && (
          <path
            d="M 15 79 Q 32 85 49 79"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.6"
          />
        )}
      </svg>

      {/* Clickable top-down seats positioned inside cabin */}
      <div className="pointer-events-auto absolute inset-0">
        {/* Front Row */}
        <div
          className={`absolute inset-x-[15%] flex items-center justify-between ${
            rearSeats.length === 0 ? 'top-[40%]' : 'top-[28%]'
          }`}
        >
          <div className="flex justify-center flex-1">
            {frontLeft && renderSeatButton(frontLeft, false)}
          </div>
          <div className="flex justify-center flex-1">
            {frontRight && renderSeatButton(frontRight, false)}
          </div>
        </div>

        {/* Rear Row (when 3+ seats) */}
        {rearSeats.length > 0 && (
          <div
            className={`absolute top-[56%] inset-x-[14%] flex items-center ${
              rearSeats.length === 1 ? 'justify-center' : 'justify-between'
            }`}
          >
            {rearSeats.map((seat) => (
              <div key={seat.id} className="flex justify-center flex-1">
                {renderSeatButton(seat, rearSeats.length >= 3)}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
