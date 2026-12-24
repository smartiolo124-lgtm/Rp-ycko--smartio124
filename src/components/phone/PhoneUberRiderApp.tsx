import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  Check,
  Clock,
  CreditCard,
  Home,
  MapPin,
  Moon,
  Navigation,
  PawPrint,
  Search,
  Star,
  Sun,
  User,
  VolumeX,
  X,
} from 'lucide-react';
import type { ThemeId } from '../../game/theme';
import type { SaveGame } from '../../game/types';
import type { VehicleSeatId } from '../../game/hitchhikeAndSeatSystem';
import {
  CITY_ROAD_RECTS,
  getResolvedLiveLocations,
  snapPointToNearestRoad,
  type LiveLocationSpec,
} from '../../game/liveWorld';
import {
  UBER_RIDER_TIERS,
  calculateUberTierFare,
  dispatchUberPhoneCancel,
  dispatchUberPhoneOrder,
  generateUberDriverForTier,
  getUberRiderTier,
  subscribeLiveUberRideStatus,
  type LiveUberRideStatusSnapshot,
  type UberRiderTierId,
} from '../../game/uberRiderSystem';
import { formatPLN } from '../../game/catalog';
import { isPlayerInPrison } from '../../game/engine';
import { isPlayerHomeless } from '../../game/adulthoodHousing';

interface PhoneUberRiderAppProps {
  save: SaveGame;
  theme?: ThemeId;
  onMinimizePhone?: () => void;
  onSwitchToDriverMode: () => void;
}

const SEAT_OPTIONS: Array<{ id: VehicleSeatId; label: string }> = [
  { id: 'rear_right', label: 'Tył prawy' },
  { id: 'rear_left', label: 'Tył lewy' },
  { id: 'front_right', label: 'Przód' },
];

const UBER_DARK_MODE_STORAGE_KEY = 'uber_app_dark_mode';

const TierCarSvg: React.FC<{ tierId: UberRiderTierId; selected?: boolean; isDark?: boolean }> = ({
  tierId,
  selected,
  isDark,
}) => {
  const isVan = tierId === 'xl';
  const isBlack = tierId === 'black';
  const isGreen = tierId === 'green';
  const isPet = tierId === 'pet';
  const isComfort = tierId === 'comfort';

  const bodyFill = isBlack
    ? '#18181b'
    : isComfort
      ? '#334155'
      : isGreen
        ? '#0f766e'
        : isVan
          ? '#475569'
          : '#e2e8f0';
  const stroke = isBlack
    ? '#52525b'
    : selected
      ? isDark
        ? '#ffffff'
        : '#000000'
      : isDark
        ? '#64748b'
        : '#94a3b8';
  const glassFill = isBlack ? '#27272a' : '#0f172a';

  return (
    <div className="relative flex h-11 w-14 shrink-0 items-center justify-center">
      <svg viewBox="0 0 64 36" className="h-9 w-14" aria-hidden="true">
        {/* Soft ground shadow */}
        <ellipse cx="32" cy="30" rx="25" ry="3.2" fill="rgba(0,0,0,0.16)" />
        {isVan ? (
          <>
            <path
              d="M8 25 L10 13 Q12 9 18 9 L47 9 Q53 9 55 15 L57 25 Z"
              fill={bodyFill}
              stroke={stroke}
              strokeWidth="1.2"
            />
            <rect x="14" y="12" width="10" height="7" rx="1.5" fill={glassFill} />
            <rect x="26" y="12" width="11" height="7" rx="1.5" fill={glassFill} />
            <rect x="39" y="12" width="11" height="7" rx="1.5" fill={glassFill} />
          </>
        ) : (
          <>
            <path
              d="M7 24 L9 18 L17 11 Q21 9 28 9 L38 9 Q45 9 48 15 L56 18 L57 24 Z"
              fill={bodyFill}
              stroke={stroke}
              strokeWidth="1.2"
            />
            <path
              d="M19 12.5 L29 11.5 L29 17.5 L14 17.5 Z"
              fill={glassFill}
            />
            <path
              d="M31.5 11.5 L42 12 L46 17.5 L31.5 17.5 Z"
              fill={glassFill}
            />
          </>
        )}
        {/* Headlight / Taillight */}
        <rect x="53.5" y="19" width="3" height="2.4" rx="0.8" fill="#fef08a" />
        <rect x="7.5" y="19" width="2.8" height="2.4" rx="0.8" fill="#ef4444" />
        {/* Wheels */}
        <circle cx="18" cy="25" r="5" fill="#09090b" />
        <circle cx="18" cy="25" r="2.2" fill="#cbd5e1" />
        <circle cx="46" cy="25" r="5" fill="#09090b" />
        <circle cx="46" cy="25" r="2.2" fill="#cbd5e1" />
      </svg>
      {isPet && (
        <span className="absolute -right-0.5 top-0 flex h-4 w-4 items-center justify-center rounded-full bg-amber-100 text-amber-800 border border-amber-300">
          <PawPrint className="h-2.5 w-2.5" />
        </span>
      )}
      {isGreen && (
        <span className="absolute -right-0.5 top-0 h-2.5 w-2.5 rounded-full bg-emerald-500 border border-white" />
      )}
    </div>
  );
};

export const PhoneUberRiderApp: React.FC<PhoneUberRiderAppProps> = ({
  save,
  theme,
  onMinimizePhone,
  onSwitchToDriverMode,
}) => {
  const [darkModeOverride, setDarkModeOverride] = useState<boolean | null>(() => {
    try {
      const saved = window.localStorage.getItem(UBER_DARK_MODE_STORAGE_KEY);
      if (saved === 'true') return true;
      if (saved === 'false') return false;
    } catch {
      // ignore storage failure
    }
    return null;
  });
  const isDark = darkModeOverride ?? theme === 'dark';

  const handleToggleDarkMode = () => {
    const next = !isDark;
    setDarkModeOverride(next);
    try {
      window.localStorage.setItem(UBER_DARK_MODE_STORAGE_KEY, String(next));
    } catch {
      // ignore storage failure
    }
  };

  const [liveStatus, setLiveStatus] = useState<LiveUberRideStatusSnapshot | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [step, setStep] = useState<'home' | 'choose'>('home');
  const [selectedDest, setSelectedDest] = useState<LiveLocationSpec | null>(null);
  const [selectedTierId, setSelectedTierId] = useState<UberRiderTierId>('uberx');
  const [payMethod, setPayMethod] = useState<'bank' | 'cash'>('bank');
  const [seatId, setSeatId] = useState<VehicleSeatId>('rear_right');
  const [quietRide, setQuietRide] = useState(false);
  const [petOnBoard, setPetOnBoard] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [tickSec, setTickSec] = useState(0);

  useEffect(() => {
    const unsub = subscribeLiveUberRideStatus((st) => {
      setLiveStatus(st);
    });
    return unsub;
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setTickSec((v) => v + 1), 650);
    return () => window.clearInterval(timer);
  }, []);

  const inPrison = isPlayerInPrison(save);
  const homeless = isPlayerHomeless(save);
  const bankBalance = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBalance = typeof save.cashBalance === 'number' ? save.cashBalance : 0;

  const playerPos = useMemo(() => {
    if (liveStatus) {
      return { x: liveStatus.playerX, y: liveStatus.playerY };
    }
    const loc = save.playerLocation;
    if (loc && typeof loc.x === 'number' && typeof loc.y === 'number') {
      return { x: loc.x, y: loc.y };
    }
    const fallbackHome = getResolvedLiveLocations(save).find((l) => l.id === 'home');
    return fallbackHome ? { ...fallbackHome.walkPoint } : { x: 1850, y: 1200 };
  }, [liveStatus, save]);

  const allLocations = useMemo(() => {
    const list = getResolvedLiveLocations(save);
    return list
      .filter((loc) => {
        if (loc.id === 'home' && homeless) return false;
        return true;
      })
      .map((loc) => {
        const distPx = Math.hypot(
          loc.walkPoint.x - playerPos.x,
          loc.walkPoint.y - playerPos.y
        );
        return { loc, distPx };
      })
      .filter((item) => item.distPx > 60)
      .sort((a, b) => a.distPx - b.distPx);
  }, [save, playerPos.x, playerPos.y, homeless]);

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allLocations.slice(0, 14);
    return allLocations
      .filter(
        ({ loc }) =>
          loc.name.toLowerCase().includes(q) ||
          loc.shortName.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [allLocations, searchQuery]);

  const homeLocation = useMemo(
    () => allLocations.find((x) => x.loc.id === 'home')?.loc ?? null,
    [allLocations]
  );

  const selectedDistPx = useMemo(() => {
    if (!selectedDest) return 600;
    return Math.hypot(
      selectedDest.walkPoint.x - playerPos.x,
      selectedDest.walkPoint.y - playerPos.y
    );
  }, [selectedDest, playerPos.x, playerPos.y]);

  const selectedTier = getUberRiderTier(selectedTierId);
  const selectedFare = calculateUberTierFare(selectedDistPx, selectedTierId);

  const isRideActive =
    Boolean(liveStatus?.active) &&
    liveStatus?.phase !== 'idle' &&
    liveStatus?.phase !== 'leaving';

  // Compute live map viewport (fits player + dest or player + approaching car)
  const mapBounds = useMemo(() => {
    const focusX = isRideActive && liveStatus
      ? liveStatus.carX
      : selectedDest
        ? selectedDest.walkPoint.x
        : playerPos.x;
    const focusY = isRideActive && liveStatus
      ? liveStatus.carY
      : selectedDest
        ? selectedDest.walkPoint.y
        : playerPos.y;
    const dx = Math.abs(focusX - playerPos.x);
    const dy = Math.abs(focusY - playerPos.y);
    const spanX = Math.max(760, dx * 2.15 + 320);
    const spanY = Math.max(460, dy * 2.15 + 240);
    const cx = (playerPos.x + focusX) * 0.5;
    const cy = (playerPos.y + focusY) * 0.5;
    return {
      minX: cx - spanX * 0.5,
      minY: cy - spanY * 0.5,
      w: spanX,
      h: spanY,
    };
  }, [isRideActive, liveStatus, selectedDest, playerPos.x, playerPos.y]);

  const nearbyRoads = useMemo(() => {
    const { minX, minY, w, h } = mapBounds;
    return CITY_ROAD_RECTS.filter(
      (r) =>
        r.x + r.w >= minX - 100 &&
        r.x <= minX + w + 100 &&
        r.y + r.h >= minY - 100 &&
        r.y <= minY + h + 100
    ).slice(0, 70);
  }, [mapBounds]);

  // Decorative cruising nearby Uber cars around the pickup area for map realism
  const nearbyIdleCars = useMemo(() => {
    return [0, 1, 2, 3].map((i) => {
      const ang = i * 1.55 + tickSec * 0.14;
      const rad = 110 + (i % 2) * 85;
      return {
        id: i,
        x: playerPos.x + Math.cos(ang) * rad,
        y: playerPos.y + Math.sin(ang) * rad * 0.65,
        rot: ((ang + Math.PI * 0.5) * 180) / Math.PI,
      };
    });
  }, [playerPos.x, playerPos.y, tickSec]);

  const handleSelectDestination = (loc: LiveLocationSpec) => {
    setFeedbackError(null);
    setSelectedDest(loc);
    setStep('choose');
  };

  const handleOrderRide = () => {
    setFeedbackError(null);
    if (!selectedDest) return;
    if (inPrison) {
      setFeedbackError('Nie możesz zamówić Ubera w trakcie wyroku więzienia.');
      return;
    }
    const available = payMethod === 'cash' ? cashBalance : bankBalance;
    if (available < selectedFare) {
      setFeedbackError(
        payMethod === 'cash'
          ? `Brak gotówki w portfelu (potrzebujesz ${formatPLN(selectedFare)}).`
          : `Brak środków w banku na BLIK (potrzebujesz ${formatPLN(selectedFare)}).`
      );
      return;
    }
    const snappedDest = snapPointToNearestRoad(
      selectedDest.walkPoint.x,
      selectedDest.walkPoint.y
    );
    const driver = generateUberDriverForTier(
      selectedTierId,
      Date.now() + Math.floor(selectedDistPx)
    );
    const sent = dispatchUberPhoneOrder({
      destId: selectedDest.id,
      destLabel: selectedDest.name,
      walkPoint: { ...selectedDest.walkPoint },
      curbPoint: { ...snappedDest.curbPoint },
      carParkSpot: { ...snappedDest.carParkSpot },
      tierId: selectedTierId,
      payMethod,
      seatId,
      farePln: selectedFare,
      quietRide: selectedTier.supportsQuietMode ? quietRide : false,
      petOnBoard: selectedTier.supportsPetMode ? true : petOnBoard,
      driver,
      minimizePhoneAfterOrder: false,
    });
    if (!sent) {
      setFeedbackError('Przejdź do widoku gry na żywo (Miasto), aby wezwać kierowcę.');
    }
  };

  const handleCancelActiveRide = () => {
    dispatchUberPhoneCancel();
    setStep('home');
    setFeedbackError(null);
  };

  const formatDistKm = (px: number) => `${Math.max(0.1, px / 1000).toFixed(1)} km`;

  const tripProgressPct = useMemo(() => {
    if (!liveStatus || liveStatus.phase !== 'driving' || liveStatus.totalTripDistPx <= 0) {
      return 0;
    }
    return Math.max(
      4,
      Math.min(
        100,
        Math.round(
          (1 - liveStatus.distanceRemainingPx / liveStatus.totalTripDistPx) * 100
        )
      )
    );
  }, [liveStatus]);

  return (
    <div
      className={`flex h-full flex-col select-none overflow-hidden transition-colors ${
        isDark ? 'bg-[#0b0d12] text-zinc-100' : 'bg-white text-neutral-950'
      }`}
    >
      {/* Top Uber Brand & Pasażer / Kierowca Switch + Dark Mode Toggle */}
      <header
        className={`flex shrink-0 items-center justify-between gap-2 border-b px-3.5 py-2.5 ${
          isDark ? 'border-zinc-800 bg-[#0b0d12]' : 'border-neutral-200 bg-white'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {step === 'choose' && !isRideActive ? (
            <button
              type="button"
              onClick={() => {
                setStep('home');
                setFeedbackError(null);
              }}
              aria-label="Wróć"
              className={`flex h-8 w-8 items-center justify-center rounded-full cursor-pointer ${
                isDark
                  ? 'bg-zinc-800 text-zinc-100 hover:bg-zinc-700'
                  : 'bg-neutral-100 text-neutral-900 hover:bg-neutral-200'
              }`}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          ) : null}
          <span
            className={`text-[19px] font-black tracking-tight ${
              isDark ? 'text-white' : 'text-black'
            }`}
          >
            Uber
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleDarkMode}
            title={isDark ? 'Przełącz na tryb jasny' : 'Przełącz na tryb ciemny'}
            aria-label={isDark ? 'Przełącz na tryb jasny' : 'Przełącz na tryb ciemny'}
            className={`flex h-7 w-7 items-center justify-center rounded-full border transition-colors cursor-pointer ${
              isDark
                ? 'border-zinc-700 bg-zinc-900 text-amber-300 hover:bg-zinc-800'
                : 'border-neutral-200 bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          <div
            className={`flex items-center rounded-full p-0.5 text-[11px] font-bold ${
              isDark ? 'bg-zinc-900 border border-zinc-800' : 'bg-neutral-100'
            }`}
          >
            <button
              type="button"
              className={`rounded-full px-2.5 py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                isDark ? 'bg-white text-black' : 'bg-black text-white'
              }`}
            >
              Pasażer
            </button>
            <button
              type="button"
              onClick={onSwitchToDriverMode}
              className={`rounded-full px-2.5 py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                isDark
                  ? 'text-zinc-400 hover:text-white'
                  : 'text-neutral-600 hover:text-black'
              }`}
            >
              Kierowca
            </button>
          </div>
        </div>
      </header>

      {/* Live Map Section */}
      <div
        className={`relative h-[168px] shrink-0 overflow-hidden border-b ${
          isDark
            ? 'bg-[#11151d] border-zinc-800'
            : 'bg-[#eaedf0] border-neutral-200'
        }`}
      >
        <svg
          viewBox={`${mapBounds.minX} ${mapBounds.minY} ${mapBounds.w} ${mapBounds.h}`}
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Subtle city blocks background */}
          <rect
            x={mapBounds.minX - 200}
            y={mapBounds.minY - 200}
            width={mapBounds.w + 400}
            height={mapBounds.h + 400}
            fill={isDark ? '#121620' : '#e8ecef'}
          />
          {/* Parks tint hint */}
          <rect
            x={playerPos.x - 160}
            y={playerPos.y - 260}
            width={240}
            height={140}
            rx={18}
            fill={isDark ? '#173326' : '#d9ead8'}
            opacity={isDark ? 0.8 : 0.7}
          />
          {/* Real road network */}
          {nearbyRoads.map((rd, idx) => (
            <g key={`rd-${idx}`}>
              <rect
                x={rd.x - 6}
                y={rd.y - 6}
                width={rd.w + 12}
                height={rd.h + 12}
                fill={isDark ? '#1f2737' : '#d3d9e0'}
              />
              <rect
                x={rd.x}
                y={rd.y}
                width={rd.w}
                height={rd.h}
                fill={isDark ? '#2d364a' : '#ffffff'}
              />
            </g>
          ))}

          {/* Route polyline between player and destination / active driver */}
          {isRideActive && liveStatus && (
            <line
              x1={liveStatus.carX}
              y1={liveStatus.carY}
              x2={playerPos.x}
              y2={playerPos.y}
              stroke={isDark ? '#ffffff' : '#000000'}
              strokeWidth={Math.max(8, mapBounds.w * 0.011)}
              strokeLinecap="round"
              strokeDasharray={
                liveStatus.phase === 'pickup'
                  ? `${Math.max(14, mapBounds.w * 0.02)} ${Math.max(10, mapBounds.w * 0.015)}`
                  : undefined
              }
            />
          )}
          {!isRideActive && selectedDest && (
            <line
              x1={playerPos.x}
              y1={playerPos.y}
              x2={selectedDest.walkPoint.x}
              y2={selectedDest.walkPoint.y}
              stroke={isDark ? '#60a5fa' : '#276ef1'}
              strokeWidth={Math.max(9, mapBounds.w * 0.012)}
              strokeLinecap="round"
            />
          )}

          {/* Idle nearby cruising cars */}
          {!isRideActive &&
            nearbyIdleCars.map((c) => (
              <g
                key={c.id}
                transform={`translate(${c.x}, ${c.y}) rotate(${c.rot})`}
              >
                <rect
                  x={-16}
                  y={-9}
                  width={32}
                  height={18}
                  rx={5}
                  fill={isDark ? '#e4e4e7' : '#18181b'}
                  stroke={isDark ? '#09090b' : '#ffffff'}
                  strokeWidth={2}
                />
              </g>
            ))}

          {/* Assigned approaching Uber car */}
          {isRideActive && liveStatus && (
            <g
              transform={`translate(${liveStatus.carX}, ${liveStatus.carY}) rotate(${(liveStatus.carAngle * 180) / Math.PI})`}
            >
              <rect
                x={-26}
                y={-14}
                width={52}
                height={28}
                rx={7}
                fill={liveStatus.paintHex || (isDark ? '#e4e4e7' : '#000000')}
                stroke="#ffffff"
                strokeWidth={4}
              />
              <rect x={8} y={-9} width={10} height={18} rx={2} fill="#38bdf8" opacity={0.85} />
            </g>
          )}

          {/* Player Pickup Pin (Uber Blue dot) */}
          <circle
            cx={playerPos.x}
            cy={playerPos.y}
            r={Math.max(22, mapBounds.w * 0.032)}
            fill="rgba(39,110,241,0.24)"
          />
          <circle
            cx={playerPos.x}
            cy={playerPos.y}
            r={Math.max(12, mapBounds.w * 0.018)}
            fill="#276ef1"
            stroke="#ffffff"
            strokeWidth={Math.max(4, mapBounds.w * 0.006)}
          />

          {/* Selected Destination Pin */}
          {!isRideActive && selectedDest && (
            <rect
              x={selectedDest.walkPoint.x - Math.max(12, mapBounds.w * 0.018)}
              y={selectedDest.walkPoint.y - Math.max(12, mapBounds.w * 0.018)}
              width={Math.max(24, mapBounds.w * 0.036)}
              height={Math.max(24, mapBounds.w * 0.036)}
              fill={isDark ? '#ffffff' : '#000000'}
              stroke={isDark ? '#09090b' : '#ffffff'}
              strokeWidth={Math.max(3.5, mapBounds.w * 0.006)}
            />
          )}
        </svg>

        {/* Minimal map overlay readout */}
        <div className="pointer-events-none absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[10px] font-bold">
          <span
            className={`rounded-md px-2 py-1 shadow-sm tabular-nums ${
              isDark
                ? 'bg-zinc-900/95 text-zinc-100 border border-zinc-700/70'
                : 'bg-white/95 text-neutral-900'
            }`}
          >
            {isRideActive && liveStatus
              ? liveStatus.phase === 'pickup'
                ? `Dojazd za ${Math.max(1, Math.ceil(liveStatus.etaSeconds))} s`
                : liveStatus.phase === 'boarding'
                  ? 'Wsiadasz do auta...'
                  : liveStatus.phase === 'driving'
                    ? `W trasie · ${tripProgressPct}%`
                    : 'Na miejscu'
              : 'Kierowcy w pobliżu · 1–3 min'}
          </span>
          <span
            className={`rounded-md px-2 py-1 tabular-nums ${
              isDark ? 'bg-white/95 text-zinc-950' : 'bg-black/88 text-white'
            }`}
          >
            {payMethod === 'bank' ? 'BLIK' : 'Gotówka'}: {formatPLN(payMethod === 'bank' ? bankBalance : cashBalance)}
          </span>
        </div>
      </div>

      {/* Main Sheet Area */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3">
        {feedbackError && (
          <div
            className={`mb-2.5 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[11px] font-semibold ${
              isDark
                ? 'border-red-800/70 bg-red-950/60 text-red-200'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            <span>{feedbackError}</span>
            <button
              type="button"
              onClick={() => setFeedbackError(null)}
              className={`cursor-pointer ${
                isDark ? 'text-red-400 hover:text-red-200' : 'text-red-500 hover:text-red-800'
              }`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* VIEW 1: ACTIVE RIDE TRACKING */}
        {isRideActive && liveStatus ? (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2
                  className={`text-[16px] font-black tracking-tight leading-tight ${
                    isDark ? 'text-white' : 'text-black'
                  }`}
                >
                  {liveStatus.phase === 'pickup'
                    ? `Kierowca podjeżdża (${liveStatus.tierName})`
                    : liveStatus.phase === 'boarding'
                      ? 'Wsiadasz do pojazdu'
                      : liveStatus.phase === 'driving'
                        ? `Jedziesz do: ${liveStatus.destLabel}`
                        : 'Dotarłeś na miejsce'}
                </h2>
                <p
                  className={`mt-0.5 text-[11px] tabular-nums ${
                    isDark ? 'text-zinc-400' : 'text-neutral-500'
                  }`}
                >
                  {liveStatus.phase === 'pickup'
                    ? `Szacowany dojazd pod krawężnik: ok. ${Math.max(1, Math.ceil(liveStatus.etaSeconds))} s`
                    : liveStatus.phase === 'driving'
                      ? `Pozostało ${formatDistKm(liveStatus.distanceRemainingPx)}`
                      : liveStatus.destLabel}
                </p>
              </div>
              <div className="text-right shrink-0">
                <div
                  className={`rounded-lg px-2 py-1 font-mono text-[11px] font-black ${
                    isDark
                      ? 'bg-zinc-800 text-zinc-100 border border-zinc-700'
                      : 'bg-neutral-100 text-black'
                  }`}
                >
                  {liveStatus.plateNumber}
                </div>
              </div>
            </div>

            {liveStatus.phase === 'driving' && (
              <div
                className={`h-1.5 w-full overflow-hidden rounded-full ${
                  isDark ? 'bg-zinc-800' : 'bg-neutral-200'
                }`}
              >
                <div
                  className={`h-full transition-all duration-300 ${
                    isDark ? 'bg-white' : 'bg-black'
                  }`}
                  style={{ width: `${tripProgressPct}%` }}
                />
              </div>
            )}

            {/* Driver & Car Info */}
            <div
              className={`flex items-center justify-between gap-3 border-y py-3 ${
                isDark ? 'border-zinc-800' : 'border-neutral-200'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-black ${
                    isDark
                      ? 'bg-zinc-800 text-white border border-zinc-700'
                      : 'bg-neutral-900 text-white'
                  }`}
                >
                  {liveStatus.driverName
                    .split(' ')
                    .map((p) => p[0])
                    .join('')}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`truncate text-[13px] font-bold ${
                        isDark ? 'text-white' : 'text-black'
                      }`}
                    >
                      {liveStatus.driverName}
                    </span>
                    <span className={isDark ? 'text-zinc-600' : 'text-neutral-300'}>·</span>
                    <span
                      className={`inline-flex items-center gap-0.5 text-[11px] font-bold tabular-nums ${
                        isDark ? 'text-zinc-300' : 'text-neutral-700'
                      }`}
                    >
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {liveStatus.driverRating.toFixed(2)}
                    </span>
                  </div>
                  <div
                    className={`flex items-center gap-1.5 text-[11px] truncate ${
                      isDark ? 'text-zinc-400' : 'text-neutral-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full border ${
                        isDark ? 'border-zinc-600' : 'border-neutral-300'
                      }`}
                      style={{ backgroundColor: liveStatus.paintHex }}
                    />
                    <span className="truncate">{liveStatus.carModel}</span>
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div
                  className={`text-[13px] font-black tabular-nums ${
                    isDark ? 'text-white' : 'text-black'
                  }`}
                >
                  {formatPLN(liveStatus.farePln)}
                </div>
                <div
                  className={`text-[10px] font-semibold ${
                    isDark ? 'text-zinc-400' : 'text-neutral-500'
                  }`}
                >
                  {liveStatus.payMethod === 'bank' ? 'BLIK' : 'Gotówka'}
                </div>
              </div>
            </div>

            <div
              className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] ${
                isDark ? 'text-zinc-400' : 'text-neutral-600'
              }`}
            >
              <span>{liveStatus.tierName}</span>
              <span aria-hidden="true">·</span>
              <span>Cel: {liveStatus.destLabel}</span>
              {liveStatus.quietRide && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Cicha jazda</span>
                </>
              )}
              {liveStatus.petOnBoard && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Ze zwierzęciem</span>
                </>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 pt-1">
              {onMinimizePhone && (
                <button
                  type="button"
                  onClick={onMinimizePhone}
                  className={`min-h-[44px] w-full rounded-xl px-4 py-2.5 text-[13px] font-bold cursor-pointer ${
                    isDark
                      ? 'bg-white text-black hover:bg-zinc-200'
                      : 'bg-black text-white hover:bg-neutral-800'
                  }`}
                >
                  Schowaj telefon i obserwuj na żywo
                </button>
              )}
              {liveStatus.phase === 'pickup' && (
                <button
                  type="button"
                  onClick={handleCancelActiveRide}
                  className={`min-h-[42px] w-full rounded-xl border px-4 py-2 text-[12px] font-bold cursor-pointer ${
                    isDark
                      ? 'border-zinc-700 bg-zinc-900 text-red-400 hover:bg-red-950/50'
                      : 'border-neutral-300 bg-white text-red-600 hover:bg-red-50'
                  }`}
                >
                  Anuluj przejazd (zwrot 100%)
                </button>
              )}
            </div>
          </div>
        ) : step === 'home' ? (
          /* VIEW 2: HOME / DESTINATION PICKER */
          <div className="space-y-3">
            {/* Search Input ("Dokąd jedziesz?") */}
            <div className="relative">
              <Search
                className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
                  isDark ? 'text-zinc-400' : 'text-neutral-500'
                }`}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Dokąd jedziesz?"
                className={`min-h-[44px] w-full rounded-full pl-9 pr-9 text-[13px] font-semibold outline-none focus:ring-2 ${
                  isDark
                    ? 'bg-zinc-900 border border-zinc-800 text-white placeholder:text-zinc-500 focus:ring-white/60'
                    : 'bg-neutral-100 text-black placeholder:text-neutral-500 focus:ring-black'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-1 cursor-pointer ${
                    isDark ? 'text-zinc-400 hover:text-white' : 'text-neutral-500 hover:text-black'
                  }`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Quick Home shortcut */}
            {homeLocation && !searchQuery && (
              <button
                type="button"
                onClick={() => handleSelectDestination(homeLocation)}
                className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-zinc-900 border border-zinc-800 hover:bg-zinc-800'
                    : 'bg-neutral-50 hover:bg-neutral-100'
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    isDark ? 'bg-zinc-800 text-zinc-200' : 'bg-neutral-200 text-neutral-800'
                  }`}
                >
                  <Home className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-[12.5px] font-bold truncate ${
                      isDark ? 'text-white' : 'text-black'
                    }`}
                  >
                    Dom
                  </div>
                  <div
                    className={`text-[10.5px] truncate ${
                      isDark ? 'text-zinc-400' : 'text-neutral-500'
                    }`}
                  >
                    {homeLocation.name}
                  </div>
                </div>
                <span
                  className={`text-[11px] font-bold tabular-nums shrink-0 ${
                    isDark ? 'text-zinc-200' : 'text-neutral-700'
                  }`}
                >
                  od {calculateUberTierFare(Math.hypot(homeLocation.walkPoint.x - playerPos.x, homeLocation.walkPoint.y - playerPos.y), 'uberx')} zł
                </span>
              </button>
            )}

            {/* Locations list */}
            <div>
              <div
                className={`mb-1 text-[11px] font-bold ${
                  isDark ? 'text-zinc-400' : 'text-neutral-500'
                }`}
              >
                {searchQuery ? 'Wyniki wyszukiwania' : 'Popularne cele w okolicy'}
              </div>
              <div className={`divide-y ${isDark ? 'divide-zinc-800/80' : 'divide-neutral-100'}`}>
                {filteredLocations.length === 0 ? (
                  <p
                    className={`py-5 text-center text-[12px] ${
                      isDark ? 'text-zinc-500' : 'text-neutral-500'
                    }`}
                  >
                    Brak pasujących miejsc.
                  </p>
                ) : (
                  filteredLocations.map(({ loc, distPx }) => {
                    const estPrice = calculateUberTierFare(distPx, 'uberx');
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => handleSelectDestination(loc)}
                        className={`flex min-h-[50px] w-full items-center gap-3 py-2 text-left transition-colors cursor-pointer ${
                          isDark ? 'hover:bg-zinc-900/80' : 'hover:bg-neutral-50'
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                            isDark ? 'bg-zinc-800 text-zinc-300' : 'bg-neutral-100 text-neutral-700'
                          }`}
                        >
                          <MapPin className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-[12.5px] font-bold truncate ${
                              isDark ? 'text-zinc-100' : 'text-black'
                            }`}
                          >
                            {loc.name}
                          </div>
                          <div
                            className={`flex items-center gap-1.5 text-[10.5px] tabular-nums ${
                              isDark ? 'text-zinc-400' : 'text-neutral-500'
                            }`}
                          >
                            <span>{formatDistKm(distPx)}</span>
                            <span aria-hidden="true">·</span>
                            <span>1–2 min dojazd</span>
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-bold tabular-nums shrink-0 ${
                            isDark ? 'text-zinc-200' : 'text-neutral-800'
                          }`}
                        >
                          od {estPrice} zł
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : (
          /* VIEW 3: CHOOSE RIDE TIER (UberX / Green / Pet / Comfort / XL / Black) */
          <div className="space-y-2.5 pb-1">
            {/* Compact route summary */}
            <div
              className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[11.5px] ${
                isDark ? 'bg-zinc-900 border border-zinc-800' : 'bg-neutral-100'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Navigation className="h-3.5 w-3.5 shrink-0 text-[#276ef1]" />
                <span
                  className={`truncate font-bold ${
                    isDark ? 'text-white' : 'text-black'
                  }`}
                >
                  {selectedDest?.name}
                </span>
              </div>
              <span
                className={`shrink-0 font-semibold tabular-nums ${
                  isDark ? 'text-zinc-400' : 'text-neutral-500'
                }`}
              >
                {formatDistKm(selectedDistPx)}
              </span>
            </div>

            {/* Tier Cards */}
            <div className="space-y-1.5">
              {UBER_RIDER_TIERS.map((tier) => {
                const isSelected = selectedTierId === tier.id;
                const price = calculateUberTierFare(selectedDistPx, tier.id);
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => {
                      setSelectedTierId(tier.id);
                      if (tier.supportsPetMode) setPetOnBoard(true);
                    }}
                    className={`flex min-h-[60px] w-full items-center gap-2.5 rounded-xl border-2 px-2.5 py-2 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? isDark
                          ? 'border-white bg-zinc-900'
                          : 'border-black bg-neutral-50'
                        : isDark
                          ? 'border-transparent bg-[#131722] hover:bg-zinc-900/90'
                          : 'border-transparent bg-white hover:bg-neutral-50'
                    }`}
                  >
                    <TierCarSvg tierId={tier.id} selected={isSelected} isDark={isDark} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[13px] font-black ${
                            isDark ? 'text-white' : 'text-black'
                          }`}
                        >
                          {tier.name}
                        </span>
                        <span
                          className={`inline-flex items-center gap-0.5 text-[10.5px] font-semibold tabular-nums ${
                            isDark ? 'text-zinc-400' : 'text-neutral-600'
                          }`}
                        >
                          <User className="h-2.5 w-2.5" />
                          {tier.seats}
                        </span>
                      </div>
                      <div
                        className={`flex items-center gap-1 text-[10.5px] tabular-nums ${
                          isDark ? 'text-zinc-400' : 'text-neutral-500'
                        }`}
                      >
                        <Clock className="h-2.5 w-2.5 shrink-0" />
                        <span>{tier.displayEtaMin} min</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{tier.tagline}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`text-[13px] font-black tabular-nums ${
                          isDark ? 'text-white' : 'text-black'
                        }`}
                      >
                        {formatPLN(price)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Ride preferences (only when supported by tier) */}
            {(selectedTier.supportsQuietMode || selectedTier.supportsPetMode) && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {selectedTier.supportsQuietMode && (
                  <button
                    type="button"
                    onClick={() => setQuietRide((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                      quietRide
                        ? isDark
                          ? 'border-white bg-white text-black'
                          : 'border-black bg-black text-white'
                        : isDark
                          ? 'border-zinc-700 bg-zinc-900 text-zinc-300'
                          : 'border-neutral-300 bg-white text-neutral-700'
                    }`}
                  >
                    <VolumeX className="h-3.5 w-3.5" />
                    Cicha jazda
                    {quietRide && <Check className="h-3 w-3" />}
                  </button>
                )}
                {selectedTier.supportsPetMode && (
                  <button
                    type="button"
                    onClick={() => setPetOnBoard((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                      petOnBoard
                        ? isDark
                          ? 'border-amber-500/70 bg-amber-950/60 text-amber-200'
                          : 'border-amber-600 bg-amber-50 text-amber-900'
                        : isDark
                          ? 'border-zinc-700 bg-zinc-900 text-zinc-300'
                          : 'border-neutral-300 bg-white text-neutral-700'
                    }`}
                  >
                    <PawPrint className="h-3.5 w-3.5" />
                    Zwierzę na pokładzie
                    {petOnBoard && <Check className="h-3 w-3" />}
                  </button>
                )}
              </div>
            )}

            {/* Seat selector */}
            <div className="pt-1">
              <div
                className={`mb-1 text-[10.5px] font-bold ${
                  isDark ? 'text-zinc-400' : 'text-neutral-500'
                }`}
              >
                Preferowane miejsce w aucie
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {SEAT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSeatId(opt.id)}
                    className={`min-h-[34px] rounded-lg border text-[11px] font-bold cursor-pointer ${
                      seatId === opt.id
                        ? isDark
                          ? 'border-white bg-white text-black'
                          : 'border-black bg-neutral-900 text-white'
                        : isDark
                          ? 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                          : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Payment selector */}
            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => setPayMethod('bank')}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border text-[11.5px] font-bold cursor-pointer ${
                  payMethod === 'bank'
                    ? isDark
                      ? 'border-white bg-zinc-800 text-white'
                      : 'border-black bg-neutral-100 text-black'
                    : isDark
                      ? 'border-zinc-800 bg-zinc-900 text-zinc-400'
                      : 'border-neutral-200 bg-white text-neutral-600'
                }`}
              >
                <CreditCard className="h-3.5 w-3.5" />
                BLIK / Bank
              </button>
              <button
                type="button"
                onClick={() => setPayMethod('cash')}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border text-[11.5px] font-bold cursor-pointer ${
                  payMethod === 'cash'
                    ? isDark
                      ? 'border-white bg-zinc-800 text-white'
                      : 'border-black bg-neutral-100 text-black'
                    : isDark
                      ? 'border-zinc-800 bg-zinc-900 text-zinc-400'
                      : 'border-neutral-200 bg-white text-neutral-600'
                }`}
              >
                <Banknote className="h-3.5 w-3.5" />
                Gotówka
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Sticky Bottom Confirm Order CTA (only on choose view) */}
      {!isRideActive && step === 'choose' && selectedDest && (
        <div
          className={`shrink-0 border-t p-3 ${
            isDark ? 'border-zinc-800 bg-[#0b0d12]' : 'border-neutral-200 bg-white'
          }`}
        >
          <button
            type="button"
            onClick={handleOrderRide}
            className={`min-h-[46px] w-full rounded-xl px-4 py-2.5 text-[13.5px] font-bold shadow-sm active:scale-[0.99] transition cursor-pointer tabular-nums ${
              isDark
                ? 'bg-white text-black hover:bg-zinc-200'
                : 'bg-black text-white hover:bg-neutral-800'
            }`}
          >
            Zamów {selectedTier.name} · {formatPLN(selectedFare)}
          </button>
        </div>
      )}
    </div>
  );
};
