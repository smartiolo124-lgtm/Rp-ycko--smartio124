import React, { useEffect, useRef, useState } from 'react';
import { gameAudio } from '../../game/audio';

interface PoliceTransportOverlayProps {
  officerName: string;
  reasonLabel: string;
  handcuffed: boolean;
  onCompleteArrival: () => void;
}

type TransportStage =
  | 'approach_cuff'
  | 'escort_to_cruiser'
  | 'rear_door_boarding'
  | 'cruiser_interior_drive'
  | 'station_arrival';

export const PoliceTransportOverlay: React.FC<PoliceTransportOverlayProps> = ({
  officerName,
  reasonLabel,
  handcuffed,
  onCompleteArrival,
}) => {
  const [stage, setStage] = useState<TransportStage>('approach_cuff');
  const [driveProgress, setDriveProgress] = useState(0);
  const completedRef = useRef(false);

  const finishNow = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteArrival();
  };

  useEffect(() => {
    if (handcuffed) {
      gameAudio.playHandcuffs();
    }
    const t1 = window.setTimeout(() => {
      setStage('escort_to_cruiser');
    }, 1500);

    const t2 = window.setTimeout(() => {
      setStage('rear_door_boarding');
      gameAudio.playCarDoor(true);
    }, 3000);

    const t3 = window.setTimeout(() => {
      gameAudio.playCarDoor(false);
      setStage('cruiser_interior_drive');
    }, 4500);

    const driveInterval = window.setInterval(() => {
      setDriveProgress((prev) => Math.min(100, prev + 8));
    }, 260);

    const t4 = window.setTimeout(() => {
      window.clearInterval(driveInterval);
      setDriveProgress(100);
      gameAudio.playCarDoor(true);
      setStage('station_arrival');
    }, 7800);

    const t5 = window.setTimeout(() => {
      finishNow();
    }, 9300);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.clearTimeout(t5);
      window.clearInterval(driveInterval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stageTitle: Record<TransportStage, string> = {
    approach_cuff: handcuffed
      ? 'Założenie kajdanek i kontrola osobista przy pojeździe'
      : 'Polecenie opuszczenia pojazdu przez funkcjonariusza',
    escort_to_cruiser: 'Doprowadzenie do radiowozu Wydziału Ruchu Drogowego',
    rear_door_boarding: 'Otwarcie tylnych drzwi i umieszczenie w przedziale dla zatrzymanych',
    cruiser_interior_drive: 'Transport radiowozem do Komendy Miejskiej Policji',
    station_arrival: 'Przyjazd na Komendę Policji — wprowadzenie na dyżurkę',
  };

  return (
    <div className="fixed inset-0 z-[125] flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-blue-500/40 bg-slate-900 shadow-2xl">
        {/* Top Dispatch Bar */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/90 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 animate-ping rounded-full bg-rose-500" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-400">
                Konwój Policyjny · {officerName}
              </p>
              <h3 className="text-sm font-bold text-white">{stageTitle[stage]}</h3>
            </div>
          </div>
          <span className="rounded bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-300">
            {reasonLabel}
          </span>
        </div>

        {/* Visual Scene Viewport */}
        <div className="relative h-64 w-full overflow-hidden bg-slate-950">
          {stage !== 'cruiser_interior_drive' ? (
            <svg viewBox="0 0 600 260" className="h-full w-full">
              <defs>
                <linearGradient id="night-sky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#020617" />
                  <stop offset="100%" stopColor="#0f172a" />
                </linearGradient>
              </defs>
              <rect width="600" height="160" fill="url(#night-sky)" />
              <rect y="160" width="600" height="100" fill="#1e293b" />
              {/* Komenda building silhouette on arrival */}
              {stage === 'station_arrival' && (
                <g transform="translate(360, 42)">
                  <rect width="210" height="118" rx="6" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="2" />
                  <rect x="65" y="14" width="80" height="18" rx="3" fill="#0f172a" />
                  <text x="105" y="26" textAnchor="middle" fill="#facc15" fontSize="9" fontWeight="900">
                    POLICJA KMP
                  </text>
                  <rect x="85" y="72" width="40" height="46" fill="#0f172a" />
                </g>
              )}

              {/* Police Cruiser outside view */}
              <g transform="translate(220, 132)">
                <rect x="0" y="18" width="160" height="36" rx="8" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" />
                <polygon points="28,18 46,2 114,2 134,18" fill="#1e3a8a" />
                <rect x="50" y="25" width="60" height="10" rx="2" fill="#1d4ed8" />
                <text x="80" y="33" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="900">
                  POLICJA
                </text>
                {/* Flashing lightbar */}
                <rect x="68" y="-3" width="12" height="5" fill="#2563eb" />
                <rect x="80" y="-3" width="12" height="5" fill="#dc2626" />
                {/* Rear door open animation */}
                {stage === 'rear_door_boarding' || stage === 'station_arrival' ? (
                  <polygon points="82,18 112,34 112,52 82,52" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.5" />
                ) : null}
                {/* Wheels */}
                <circle cx="34" cy="54" r="12" fill="#020617" />
                <circle cx="126" cy="54" r="12" fill="#020617" />
              </g>

              {/* Animated Officer + Player figures */}
              <g
                transform={`translate(${
                  stage === 'approach_cuff'
                    ? 120
                    : stage === 'escort_to_cruiser'
                      ? 200
                      : stage === 'rear_door_boarding'
                        ? 286
                        : 430
                }, 136)`}
              >
                {/* Officer */}
                <circle cx="0" cy="8" r="7" fill="#f1c27d" />
                <rect x="-8" y="16" width="16" height="26" rx="4" fill="#1d4ed8" />
                <rect x="-6" y="-1" width="12" height="4" fill="#f8fafc" />
                {/* Player */}
                <circle cx="28" cy="10" r="7" fill="#f1c27d" />
                <rect x="20" y="18" width="16" height="24" rx="4" fill="#475569" />
                {handcuffed && <line x1="18" y1="30" x2="36" y2="30" stroke="#94a3b8" strokeWidth="2.5" />}
              </g>
            </svg>
          ) : (
            /* INTERIOR VIEW FROM INSIDE THE SQUAD CAR BACKSEAT */
            <div className="relative h-full w-full overflow-hidden bg-slate-950">
              {/* Moving city lights outside windshield */}
              <svg viewBox="0 0 600 260" className="h-full w-full">
                <rect width="600" height="145" fill="#030712" />
                {/* Horizon & city glow */}
                <rect y="128" width="600" height="40" fill="#0f172a" />
                <polygon points="160,128 440,128 590,260 10,260" fill="#1e293b" />
                {/* Animated streetlamps rushing past */}
                {[0, 1, 2, 3].map((i) => {
                  const offset = ((driveProgress * 3 + i * 95) % 240) / 240;
                  const y = 128 + offset * 45;
                  const leftX = 240 - offset * 210;
                  const rightX = 360 + offset * 210;
                  return (
                    <g key={i} opacity={0.35 + offset * 0.65}>
                      <circle cx={leftX} cy={y - 26} r={2 + offset * 3} fill="#fde047" />
                      <circle cx={rightX} cy={y - 26} r={2 + offset * 3} fill="#fde047" />
                    </g>
                  );
                })}
                {/* Red/Blue reflection pulsing on police hood */}
                <ellipse
                  cx="300"
                  cy="176"
                  rx="130"
                  ry="20"
                  fill={Math.floor(driveProgress / 12) % 2 === 0 ? 'rgba(59,130,246,0.28)' : 'rgba(239,68,68,0.28)'}
                />
                {/* Front driver & passenger officer silhouettes */}
                <rect x="135" y="112" width="64" height="80" rx="16" fill="#0f172a" />
                <rect x="400" y="112" width="64" height="80" rx="16" fill="#0f172a" />
                {/* Security cage steel mesh & vertical bars separating backseat */}
                <rect x="0" y="0" width="600" height="260" fill="none" stroke="#0f172a" strokeWidth="26" />
                <line x1="0" y1="180" x2="600" y2="180" stroke="#1e293b" strokeWidth="14" />
                {[75, 135, 195, 255, 300, 345, 405, 465, 525].map((bx) => (
                  <line key={bx} x1={bx} y1="10" x2={bx} y2="180" stroke="#334155" strokeWidth="4.5" />
                ))}
                {/* Dashboard police radio HUD */}
                <rect x="255" y="152" width="90" height="22" rx="4" fill="#020617" stroke="#38bdf8" strokeWidth="1" />
                <text x="300" y="166" textAnchor="middle" fill="#38bdf8" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                  KMP KONWÓJ · 54 km/h
                </text>
              </svg>
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between rounded-lg bg-slate-950/85 px-3 py-1.5 text-[11px] text-sky-200 border border-sky-500/30">
                <span>Widok z tylnej kanapy radiowozu (przegroda konwojowa)</span>
                <span className="font-mono font-bold tabular-nums">Trasa do KMP: {driveProgress}%</span>
              </div>
            </div>
          )}
        </div>

        {/* Progress & Skip */}
        <div className="space-y-3 p-4">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-blue-500 transition-all duration-300"
              style={{
                width:
                  stage === 'approach_cuff'
                    ? '20%'
                    : stage === 'escort_to_cruiser'
                      ? '40%'
                      : stage === 'rear_door_boarding'
                        ? '55%'
                        : stage === 'cruiser_interior_drive'
                          ? `${55 + Math.round(driveProgress * 0.35)}%`
                          : '100%',
              }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
            <span>
              {handcuffed
                ? 'Kajdanki założone. Przestrzegaj poleceń konwojującego funkcjonariusza.'
                : 'Konwój na komendę w celu sporządzenia dokumentacji i weryfikacji.'}
            </span>
            <button
              type="button"
              onClick={finishNow}
              className="shrink-0 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-[11px] font-semibold text-slate-300 hover:bg-slate-700"
            >
              Przejdź na dyżurkę
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
