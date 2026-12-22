import React from 'react';
import { Eye, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import type { VehicleSeatId } from '../game/hitchhikeAndSeatSystem';
import { getSeatDisplayName } from '../game/hitchhikeAndSeatSystem';

export interface PassengerCabinOverlayProps {
  carLabel: string;
  seatId: VehicleSeatId;
  driverName?: string | null;
  hasDriver: boolean;
  isChauffeur: boolean;
  isPartner: boolean;
  speedKmh: number;
  destLabel?: string | null;
  isNight: boolean;
  paintHex?: string;
  seatbeltFastened?: boolean;
  customCockpitPhotoUrl?: string | null;
  onSwitchToTopDown: () => void;
}

export const PassengerCabinOverlay: React.FC<PassengerCabinOverlayProps> = ({
  carLabel,
  seatId,
  driverName,
  hasDriver,
  isChauffeur,
  isPartner,
  speedKmh,
  destLabel,
  isNight,
  paintHex = '#0f172a',
  seatbeltFastened = false,
  customCockpitPhotoUrl = null,
  onSwitchToTopDown,
}) => {
  const isRearSeat =
    seatId === 'rear_left' || seatId === 'rear_center' || seatId === 'rear_right';
  const isFrontRight = seatId === 'front_right';

  const accentColor = isChauffeur
    ? '#fbbf24'
    : isPartner
      ? '#fb7185'
      : '#38bdf8';

  const trimBg = isChauffeur ? '#09090b' : '#0b0f17';

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden select-none">
      {/* Subtle windshield / window tint vignette & sun visor */}
      <div
        className="absolute inset-x-0 top-0 h-14 sm:h-16"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,9,15,0.94) 0%, rgba(10,14,22,0.58) 58%, rgba(10,14,22,0) 100%)',
        }}
      />

      {/* Side A/B interior pillars */}
      <div
        className="absolute left-0 top-0 bottom-0 w-4 sm:w-9"
        style={{
          background:
            'linear-gradient(90deg, rgba(7,10,16,0.96) 0%, rgba(15,23,42,0.58) 65%, rgba(0,0,0,0) 100%)',
        }}
      />
      <div
        className="absolute right-0 top-0 bottom-0 w-4 sm:w-9"
        style={{
          background:
            'linear-gradient(270deg, rgba(7,10,16,0.96) 0%, rgba(15,23,42,0.58) 65%, rgba(0,0,0,0) 100%)',
        }}
      />

      {/* Top Rearview Mirror + Cabin Header Pill */}
      <div className="absolute top-2.5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5">
        <div className="rounded-xl border border-slate-700/80 bg-slate-950/90 px-3 py-1 shadow-xl backdrop-blur-md flex items-center gap-2 text-[10px] font-bold text-slate-100">
          {isChauffeur ? (
            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          ) : (
            <Eye className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          )}
          <span className="truncate max-w-[190px] sm:max-w-[280px]">
            Wnętrze · {carLabel} ({getSeatDisplayName(seatId)})
          </span>
          <span className="font-mono text-emerald-300 tabular-nums shrink-0">
            {Math.round(Math.abs(speedKmh))} km/h
          </span>
          <button
            type="button"
            onClick={onSwitchToTopDown}
            className="pointer-events-auto rounded-lg border border-slate-600 bg-slate-800 hover:bg-slate-700 px-2 py-0.5 text-[9.5px] font-extrabold text-white cursor-pointer transition-colors shrink-0"
          >
            🛰️ 2D z góry
          </button>
        </div>
      </div>

      {/* Custom cockpit photo underlay if own car has cockpit photo */}
      {customCockpitPhotoUrl && isFrontRight && (
        <div className="absolute inset-x-0 bottom-0 h-[185px] sm:h-[210px] overflow-hidden opacity-90">
          <img
            src={customCockpitPhotoUrl}
            alt="Wnętrze kokpitu"
            className="w-full h-full object-cover object-bottom"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
        </div>
      )}

      {/* Lower Interior Geometry (Rear Seat View vs Front Passenger View) */}
      {(!customCockpitPhotoUrl || isRearSeat) && (
        <div className="absolute inset-x-0 bottom-0 h-[175px] sm:h-[205px] flex flex-col justify-end">
          {/* Subtle paint hood tip visible beyond windshield if sitting in front */}
          {isFrontRight && (
            <div
              className="mx-auto w-[62%] max-w-[560px] h-5 rounded-t-[44px] opacity-85 border-t border-white/20"
              style={{
                background: `linear-gradient(180deg, ${paintHex} 0%, rgba(15,23,42,0.95) 100%)`,
              }}
            />
          )}

          {isRearSeat ? (
            /* REAR SEAT / VIP EXECUTIVE CABIN PERSPECTIVE */
            <div
              className="relative w-full h-[142px] sm:h-[164px] border-t border-slate-700/80 shadow-[0_-12px_36px_rgba(0,0,0,0.9)] overflow-hidden"
              style={{
                background: `linear-gradient(180deg, #161b26 0%, ${trimBg} 100%)`,
              }}
            >
              {/* Ambient VIP strip across rear door cards & center console */}
              <div
                className="absolute top-0 inset-x-0 h-[2px]"
                style={{
                  backgroundColor: accentColor,
                  boxShadow: `0 0 12px ${accentColor}`,
                  opacity: isNight ? 0.92 : 0.52,
                }}
              />

              <div className="h-full max-w-[900px] mx-auto px-3 sm:px-8 flex items-end justify-between gap-2 pb-16 sm:pb-12">
                {/* Front Left Seat Backrest + Chauffeur/Driver Silhouette */}
                <div className="w-[34%] sm:w-[30%] flex flex-col items-center">
                  {/* Headrest */}
                  <div className="relative w-12 sm:w-14 h-7 sm:h-8 rounded-t-xl border border-slate-700 bg-[#181e2a] shadow-inner flex items-center justify-center">
                    {hasDriver && (
                      <div
                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-full -mt-4 border border-slate-700 shadow-lg"
                        style={{
                          background: isChauffeur ? '#1c1917' : '#334155',
                        }}
                        title={driverName || 'Kierowca'}
                      />
                    )}
                  </div>
                  {/* Seat back */}
                  <div className="w-full h-14 sm:h-16 rounded-t-2xl border-t border-x border-slate-700/90 bg-gradient-to-b from-[#1a2130] to-[#0d111a] flex flex-col items-center justify-start pt-2 px-2">
                    <span className="text-[8.5px] font-bold text-slate-300 truncate max-w-full">
                      {hasDriver ? driverName || 'Kierowca' : 'Fotel kierowcy'}
                    </span>
                    {isChauffeur && (
                      <span className="text-[7.5px] font-semibold text-amber-300/90">
                        🎩 Twój szofer
                      </span>
                    )}
                  </div>
                </div>

                {/* Center Executive Armrest / Tablet Console */}
                <div className="w-[28%] sm:w-[32%] flex flex-col items-center justify-end pb-1">
                  <div
                    className="w-full rounded-xl border bg-[#070b12] px-2.5 py-2 shadow-lg space-y-1 text-center"
                    style={{ borderColor: `${accentColor}55` }}
                  >
                    <div className="flex items-center justify-between text-[7.5px] font-mono text-slate-400">
                      <span className="font-bold" style={{ color: accentColor }}>
                        {isChauffeur ? 'VIP LOUNGE' : 'TYŁ KABINY'}
                      </span>
                      <span className={seatbeltFastened ? 'text-emerald-400' : 'text-rose-400'}>
                        {seatbeltFastened ? 'PAS OK' : 'BEZ PASA'}
                      </span>
                    </div>
                    {destLabel ? (
                      <div className="flex items-center justify-center gap-1 text-[9px] font-bold text-white truncate">
                        <MapPin className="w-3 h-3 shrink-0" style={{ color: accentColor }} />
                        <span className="truncate">{destLabel}</span>
                      </div>
                    ) : (
                      <div className="text-[8.5px] font-semibold text-slate-300 truncate">
                        {isChauffeur ? 'Szofer czeka na cel' : 'Widok ze środka'}
                      </div>
                    )}
                  </div>
                </div>

                {/* Front Right Passenger Seat Backrest */}
                <div className="w-[34%] sm:w-[30%] flex flex-col items-center">
                  <div className="w-12 sm:w-14 h-7 sm:h-8 rounded-t-xl border border-slate-700 bg-[#181e2a] shadow-inner" />
                  <div className="w-full h-14 sm:h-16 rounded-t-2xl border-t border-x border-slate-700/90 bg-gradient-to-b from-[#1a2130] to-[#0d111a] flex items-start justify-center pt-2">
                    <span className="text-[8px] font-semibold text-slate-500">
                      Fotel pasażera
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* FRONT PASSENGER DASHBOARD PERSPECTIVE (NO STEERING WHEEL IN FRONT OF PLAYER) */
            <div
              className="relative w-full h-[132px] sm:h-[154px] border-t border-slate-700/80 shadow-[0_-12px_36px_rgba(0,0,0,0.9)] overflow-hidden"
              style={{
                background: `linear-gradient(180deg, #161b26 0%, ${trimBg} 100%)`,
              }}
            >
              <div
                className="absolute top-0 inset-x-0 h-[2px]"
                style={{
                  backgroundColor: accentColor,
                  boxShadow: `0 0 12px ${accentColor}`,
                  opacity: isNight ? 0.92 : 0.52,
                }}
              />

              <div className="h-full max-w-[920px] mx-auto px-3 sm:px-8 flex items-start justify-between gap-3 pt-3">
                {/* Left Side: Driver's side & steering wheel silhouette (left edge) */}
                <div className="w-[28%] flex flex-col gap-1.5 opacity-85">
                  <div className="rounded-lg border border-slate-700/80 bg-slate-900/90 px-2 py-1.5">
                    <p className="text-[8px] font-mono text-slate-400">KIEROWCA</p>
                    <p className="text-[9.5px] font-bold text-slate-100 truncate">
                      {hasDriver ? driverName || 'Kierowca' : 'Brak kierowcy'}
                    </p>
                  </div>
                </div>

                {/* Center Multimedia Screen */}
                <div
                  className="w-[36%] rounded-xl border bg-[#060a12] px-2.5 py-2 shadow-lg space-y-1"
                  style={{ borderColor: `${accentColor}66` }}
                >
                  <div className="flex items-center justify-between text-[7.5px] font-mono text-slate-400">
                    <span className="font-bold" style={{ color: accentColor }}>
                      {carLabel}
                    </span>
                    <span className="text-emerald-400 font-bold">
                      {Math.round(Math.abs(speedKmh))} km/h
                    </span>
                  </div>
                  <p className="text-[9px] font-bold text-white truncate">
                    {destLabel ? `📍 ${destLabel}` : 'Miejsce pasażera z przodu'}
                  </p>
                </div>

                {/* Right Passenger Glovebox & Ambient Trim */}
                <div className="w-[30%] rounded-xl border border-slate-800 bg-[#0d121c] px-2.5 py-2 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[8px] font-bold text-slate-300">Pasażer przód</span>
                    <ShieldCheck
                      className={`w-3.5 h-3.5 ${
                        seatbeltFastened ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    />
                  </div>
                  <p className="text-[7.5px] font-mono text-slate-400">
                    {seatbeltFastened ? 'Pasy zapięte' : 'Zapnij pasy [G]'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
