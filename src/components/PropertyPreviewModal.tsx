import React from 'react';
import {
  BedDouble,
  Car,
  CheckCircle2,
  Compass,
  Home,
  KeyRound,
  MapPin,
  Package,
  ShieldCheck,
  Trees,
  Waves,
  X,
} from 'lucide-react';
import { formatPLN } from '../game/catalog';
import { getAdulthoodHousingState } from '../game/adulthoodHousing';
import {
  CITY_RESIDENTIAL_BUILDINGS,
  PARENTS_HOME_WORLD_LAYOUT,
  Rect,
  getActiveHomeWorldLayout,
  getHomeLayoutForPropertyId,
} from '../game/liveWorld';
import { PropertySpec, calculateMovingFee } from '../game/realEstate';
import { PropertyId, SaveGame } from '../game/types';

interface PropertyPreviewModalProps {
  property: PropertySpec;
  save: SaveGame;
  isCurrent: boolean;
  isOwned: boolean;
  canAffordRent: boolean;
  canAffordBuy: boolean;
  canAffordMove: boolean;
  age: number;
  isRentActiveHere: boolean;
  onRent: (id: PropertyId) => void;
  onBuy: (id: PropertyId) => void;
  onMoveHere: (id: PropertyId) => void;
  onClose: () => void;
}

function mapWorldToMiniMap(wx: number, wy: number): { x: number; y: number } {
  // Unified 45x45 km regional projection (0..45000 -> svg x: 18..486, y: 18..214)
  const tx = Math.max(0, Math.min(1, wx / 45000));
  const ty = Math.max(0, Math.min(1, wy / 45000));
  return {
    x: 18 + tx * 468,
    y: 18 + ty * 196,
  };
}

function formatDistanceMeters(x1: number, y1: number, x2: number, y2: number): string {
  const meters = Math.round(Math.hypot(x2 - x1, y2 - y1));
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
  }
  return `${meters} m`;
}

export const PropertyPreviewModal: React.FC<PropertyPreviewModalProps> = ({
  property,
  save,
  isCurrent,
  isOwned,
  canAffordRent,
  canAffordBuy,
  canAffordMove,
  age,
  isRentActiveHere,
  onRent,
  onBuy,
  onMoveHere,
  onClose,
}) => {
  const layout = getHomeLayoutForPropertyId(property.id);
  const moving = calculateMovingFee(save, property.id);
  const ah = getAdulthoodHousingState(save);
  const activeHome = getActiveHomeWorldLayout(save);

  // Floorplan coordinate transformation
  const b = layout.bounds;
  const padTop = 58; // room for street/driveway/entrance north of building
  const padBottom =
    property.hasGarden || property.hasPool
      ? 66
      : layout.doorSide === 'south'
        ? 58
        : 26;
  const padX = 28;
  const svgW = b.w + padX * 2;
  const svgH = b.h + padTop + padBottom;
  const ox = b.x - padX;
  const oy = b.y - padTop;

  const toLocalRect = (r: Rect) => ({
    x: r.x - ox,
    y: r.y - oy,
    w: r.w,
    h: r.h,
  });

  const buildingRect = toLocalRect(b);
  const doorLocalX = layout.doorX - ox;
  const doorLocalY = layout.doorY - oy;
  const sofa = toLocalRect(layout.sofaRect);
  const table = toLocalRect(layout.coffeeTableRect);
  const tv = toLocalRect(layout.tvStandRect);
  const lamp = toLocalRect(layout.lampRect);
  const bed = toLocalRect(layout.bedRect);
  const night = toLocalRect(layout.nightstandRect);
  const kRight = toLocalRect(layout.kitchenRightRect);
  const kBottom = toLocalRect(layout.kitchenBottomRect);
  const fridge = toLocalRect(layout.fridgeRect);
  const wc = toLocalRect(layout.wcRect);
  const localParkSpots = (layout.carParkSpots?.length ? layout.carParkSpots : [layout.drivewaySpot]).map(
    (s) => ({
      x: s.x - ox,
      y: Math.max(24, Math.min(svgH - 18, s.y - oy)),
    })
  );

  // Mini-map markers
  const parentsPin = mapWorldToMiniMap(
    PARENTS_HOME_WORLD_LAYOUT.bounds.x + PARENTS_HOME_WORLD_LAYOUT.bounds.w / 2,
    PARENTS_HOME_WORLD_LAYOUT.bounds.y + PARENTS_HOME_WORLD_LAYOUT.bounds.h / 2
  );
  const targetPin = mapWorldToMiniMap(b.x + b.w / 2, b.y + b.h / 2);
  const currentPin = mapWorldToMiniMap(
    activeHome.bounds.x + activeHome.bounds.w / 2,
    activeHome.bounds.y + activeHome.bounds.h / 2
  );
  const distFromParents = formatDistanceMeters(
    PARENTS_HOME_WORLD_LAYOUT.bounds.x + PARENTS_HOME_WORLD_LAYOUT.bounds.w / 2,
    PARENTS_HOME_WORLD_LAYOUT.bounds.y + PARENTS_HOME_WORLD_LAYOUT.bounds.h / 2,
    b.x + b.w / 2,
    b.y + b.h / 2
  );
  const distFromCurrent = formatDistanceMeters(
    activeHome.bounds.x + activeHome.bounds.w / 2,
    activeHome.bounds.y + activeHome.bounds.h / 2,
    b.x + b.w / 2,
    b.y + b.h / 2
  );

  const rentUpfrontTotal = property.rentMonthly + moving.totalFee;
  const buyUpfrontTotal = property.buyPrice + moving.totalFee;

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                {property.name}
              </h3>
              {isCurrent && (
                <span className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                  <CheckCircle2 className="w-3 h-3" /> Aktualny dom
                </span>
              )}
              {!isCurrent && isOwned && (
                <span className="inline-flex items-center gap-1 rounded bg-sky-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                  <ShieldCheck className="w-3 h-3" /> Twoja własność
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {property.address} · {property.district} ·{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                {property.areaSqm} m²
              </span>{' '}
              · {property.roomsCount} pok. · Garaż: {property.garageSlots} aut
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            aria-label="Zamknij podgląd"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {property.subtitle}
          </p>

          {/* 2-Column Visual Inspection: Interior Floorplan + World Map Location */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* 1. Architectural 2D Floorplan */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3.5 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                  <Home className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Rzut wnętrza i otoczenie budynku
                </div>
                <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                  Skala 1:1 z mapy
                </span>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-hidden flex-1 flex items-center justify-center p-2">
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="w-full h-56 sm:h-60 select-none"
                  role="img"
                  aria-label={`Rzut wnętrza nieruchomości ${property.name}`}
                >
                  {/* Plot / sidewalk north strip */}
                  <rect x={0} y={0} width={svgW} height={padTop - 8} fill="#1e293b" />
                  <line
                    x1={0}
                    y1={padTop - 8}
                    x2={svgW}
                    y2={padTop - 8}
                    stroke="#475569"
                    strokeDasharray="6 4"
                    strokeWidth={1.5}
                  />
                  <text
                    x={14}
                    y={16}
                    fill="#94a3b8"
                    fontSize={10}
                    fontFamily="monospace"
                  >
                    CHODNIK / PODJAZD ({property.address.toUpperCase()})
                  </text>

                  {/* Parked car / driveway pads (min. 3 places) */}
                  {localParkSpots.map((spot, idx) => (
                    <g key={idx}>
                      <rect
                        x={spot.x - 24}
                        y={spot.y - 13}
                        width={48}
                        height={26}
                        rx={4}
                        fill="#334155"
                        stroke="#64748b"
                        strokeDasharray="3 2"
                        strokeWidth={1}
                      />
                      <text
                        x={spot.x}
                        y={spot.y + 3}
                        textAnchor="middle"
                        fill="#cbd5e1"
                        fontSize={8}
                        fontWeight="bold"
                      >
                        P{idx + 1}
                      </text>
                    </g>
                  ))}

                  {/* Optional Garden & Pool behind the house */}
                  {(property.hasGarden || property.hasPool) && (
                    <g>
                      <rect
                        x={buildingRect.x - 10}
                        y={buildingRect.y + buildingRect.h}
                        width={buildingRect.w + 20}
                        height={padBottom - 8}
                        rx={6}
                        fill="#14532d"
                        stroke="#166534"
                        strokeWidth={1}
                      />
                      {property.hasPool && (
                        <rect
                          x={buildingRect.x + buildingRect.w * 0.45}
                          y={buildingRect.y + buildingRect.h + 12}
                          width={buildingRect.w * 0.42}
                          height={34}
                          rx={6}
                          fill="#0284c7"
                          stroke="#38bdf8"
                          strokeWidth={1.5}
                        />
                      )}
                      <text
                        x={buildingRect.x + 12}
                        y={buildingRect.y + buildingRect.h + 28}
                        fill="#86efac"
                        fontSize={10}
                        fontWeight="bold"
                      >
                        {property.hasPool ? 'OGRÓD + BASEN' : 'PRYWATNY OGRÓD'}
                      </text>
                    </g>
                  )}

                  {/* Interior floor */}
                  <rect
                    x={buildingRect.x}
                    y={buildingRect.y}
                    width={buildingRect.w}
                    height={buildingRect.h}
                    fill={property.tier >= 5 ? '#f5efe6' : '#e2e8f0'}
                  />

                  {/* Right bedroom/kitchen zone slight tint */}
                  <rect
                    x={layout.partitionSegments[0].x - ox + 10}
                    y={buildingRect.y + 10}
                    width={
                      buildingRect.x +
                      buildingRect.w -
                      (layout.partitionSegments[0].x - ox + 20)
                    }
                    height={buildingRect.h - 20}
                    fill="#f8fafc"
                    opacity={0.55}
                  />

                  {/* Room labels */}
                  <text
                    x={buildingRect.x + 20}
                    y={buildingRect.y + 28}
                    fill="#64748b"
                    fontSize={10}
                    fontWeight="bold"
                  >
                    SALON
                  </text>
                  <text
                    x={layout.partitionSegments[0].x - ox + 20}
                    y={buildingRect.y + 28}
                    fill="#64748b"
                    fontSize={9}
                    fontWeight="bold"
                  >
                    KUCHNIA
                  </text>
                  <text
                    x={layout.partitionSegments[0].x - ox + 20}
                    y={buildingRect.y + buildingRect.h - 18}
                    fill="#64748b"
                    fontSize={9}
                    fontWeight="bold"
                  >
                    SYPIALNIA
                  </text>

                  {/* Furniture */}
                  {/* Sofa */}
                  <rect
                    x={sofa.x}
                    y={sofa.y}
                    width={sofa.w}
                    height={sofa.h}
                    rx={6}
                    fill={property.accentHex}
                    stroke="#0f172a"
                    strokeWidth={1.2}
                  />
                  <text
                    x={sofa.x + sofa.w / 2}
                    y={sofa.y + sofa.h / 2 + 3}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize={8}
                    fontWeight="bold"
                  >
                    KANAPA
                  </text>

                  {/* Coffee table */}
                  <rect
                    x={table.x}
                    y={table.y}
                    width={table.w}
                    height={table.h}
                    rx={4}
                    fill="#92400e"
                    stroke="#451a03"
                    strokeWidth={1}
                  />

                  {/* TV Stand */}
                  <rect
                    x={tv.x}
                    y={tv.y}
                    width={tv.w}
                    height={tv.h}
                    rx={3}
                    fill="#0f172a"
                  />
                  <text
                    x={tv.x + tv.w / 2}
                    y={tv.y + tv.h / 2 + 3}
                    textAnchor="middle"
                    fill="#38bdf8"
                    fontSize={8}
                    fontWeight="bold"
                  >
                    TV
                  </text>

                  {/* Floor lamp */}
                  <circle
                    cx={lamp.x + lamp.w / 2}
                    cy={lamp.y + lamp.h / 2}
                    r={lamp.w / 2}
                    fill="#facc15"
                    stroke="#ca8a04"
                    strokeWidth={1.2}
                  />

                  {/* Kitchen counters & Fridge */}
                  <rect
                    x={kRight.x}
                    y={kRight.y}
                    width={kRight.w}
                    height={kRight.h}
                    rx={2}
                    fill="#64748b"
                  />
                  <rect
                    x={kBottom.x}
                    y={kBottom.y}
                    width={kBottom.w}
                    height={kBottom.h}
                    rx={2}
                    fill="#64748b"
                  />
                  <rect
                    x={fridge.x}
                    y={fridge.y}
                    width={fridge.w}
                    height={fridge.h}
                    rx={3}
                    fill="#cbd5e1"
                    stroke="#334155"
                    strokeWidth={1.2}
                  />
                  <text
                    x={fridge.x + fridge.w / 2}
                    y={fridge.y + fridge.h / 2 + 3}
                    textAnchor="middle"
                    fill="#0f172a"
                    fontSize={7.5}
                    fontWeight="bold"
                  >
                    LOD.
                  </text>

                  {/* Bed + Nightstand */}
                  <rect
                    x={night.x}
                    y={night.y}
                    width={night.w}
                    height={night.h}
                    rx={3}
                    fill="#78350f"
                  />
                  <rect
                    x={bed.x}
                    y={bed.y}
                    width={bed.w}
                    height={bed.h}
                    rx={5}
                    fill="#3b82f6"
                    stroke="#1e3a8a"
                    strokeWidth={1.2}
                  />
                  <rect
                    x={bed.x + 8}
                    y={bed.y + bed.h - 22}
                    width={bed.w - 16}
                    height={14}
                    rx={3}
                    fill="#eff6ff"
                  />
                  <text
                    x={bed.x + bed.w / 2}
                    y={bed.y + bed.h / 2 - 2}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize={9}
                    fontWeight="bold"
                  >
                    ŁÓŻKO
                  </text>

                  {/* WC / Bathroom stall */}
                  <rect
                    x={wc.x}
                    y={wc.y}
                    width={wc.w}
                    height={wc.h}
                    rx={3}
                    fill="#e0f2fe"
                    stroke="#0284c7"
                    strokeWidth={1.6}
                  />
                  {/* Porcelain toilet bowl & cistern */}
                  <rect
                    x={wc.x + 5}
                    y={wc.y + 4}
                    width={12}
                    height={6}
                    rx={1.5}
                    fill="#ffffff"
                    stroke="#64748b"
                    strokeWidth={0.8}
                  />
                  <ellipse
                    cx={wc.x + 11}
                    cy={wc.y + 16}
                    rx={5.5}
                    ry={6.5}
                    fill="#ffffff"
                    stroke="#64748b"
                    strokeWidth={0.9}
                  />
                  {/* Washbasin / sink */}
                  <rect
                    x={wc.x + wc.w - 17}
                    y={wc.y + 5}
                    width={12}
                    height={10}
                    rx={2}
                    fill="#ffffff"
                    stroke="#0284c7"
                    strokeWidth={0.9}
                  />
                  <text
                    x={wc.x + wc.w / 2}
                    y={wc.y + wc.h - 6}
                    textAnchor="middle"
                    fill="#0369a1"
                    fontSize={8.5}
                    fontWeight="bold"
                  >
                    🚻 WC
                  </text>

                  {/* Partition walls */}
                  {layout.partitionSegments.map((seg, idx) => {
                    const r = toLocalRect(seg);
                    return (
                      <rect
                        key={`part-${idx}`}
                        x={r.x}
                        y={r.y}
                        width={r.w}
                        height={r.h}
                        fill="#334155"
                      />
                    );
                  })}

                  {/* Exterior walls */}
                  {layout.wallSegments.map((seg, idx) => {
                    const r = toLocalRect(seg);
                    return (
                      <rect
                        key={`wall-${idx}`}
                        x={r.x}
                        y={r.y}
                        width={r.w}
                        height={r.h}
                        fill="#0f172a"
                      />
                    );
                  })}

                  {/* Entrance Doorway + Swing Arc */}
                  <rect
                    x={doorLocalX - layout.doorWidth / 2}
                    y={doorLocalY - 3}
                    width={layout.doorWidth}
                    height={8}
                    fill="#22c55e"
                  />
                  <path
                    d={`M ${doorLocalX - layout.doorWidth / 2} ${doorLocalY + 5} A ${layout.doorWidth} ${layout.doorWidth} 0 0 0 ${doorLocalX + layout.doorWidth / 2} ${doorLocalY + 5}`}
                    fill="none"
                    stroke="#22c55e"
                    strokeDasharray="3 2"
                    strokeWidth={1.2}
                  />
                  <text
                    x={doorLocalX}
                    y={doorLocalY - 9}
                    textAnchor="middle"
                    fill="#4ade80"
                    fontSize={9}
                    fontWeight="bold"
                  >
                    WEJŚCIE ↓
                  </text>
                </svg>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <BedDouble className="w-3.5 h-3.5 text-blue-500" /> Sypialnia ze skrytką
                </span>
                <span className="inline-flex items-center gap-1">
                  <Car className="w-3.5 h-3.5 text-slate-500" /> Podjazd ({property.garageSlots} aut)
                </span>
                {property.hasGarden && (
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <Trees className="w-3.5 h-3.5" /> Ogród
                  </span>
                )}
                {property.hasPool && (
                  <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400">
                    <Waves className="w-3.5 h-3.5" /> Basen
                  </span>
                )}
              </div>
            </div>

            {/* 2. World Mini-Map Location */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3.5 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                  <Compass className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  Lokalizacja na mapie regionu 45×45 km
                </div>
                <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  Od rodziców: {distFromParents}
                </span>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-hidden flex-1 flex items-center justify-center p-2">
                <svg
                  viewBox="0 0 504 232"
                  className="w-full h-56 sm:h-60 select-none"
                  role="img"
                  aria-label={`Lokalizacja ${property.address} na mapie`}
                >
                  {/* Unified 45x45 km map frame */}
                  <rect x={10} y={10} width={484} height={212} rx={8} fill="#0f172a" stroke="#1e293b" />
                  {/* North Mountain Belt */}
                  <rect x={12} y={12} width={175} height={24} rx={4} fill="#334155" opacity={0.65} />
                  <rect x={317} y={12} width={175} height={24} rx={4} fill="#334155" opacity={0.65} />
                  <text x={24} y={26} fill="#cbd5e1" fontSize={7.5} fontWeight="bold">
                    KARKONOSZE · GRYFÓW
                  </text>
                  <text x={480} y={26} textAnchor="end" fill="#cbd5e1" fontSize={7.5} fontWeight="bold">
                    TATRY · ZAKOPANE
                  </text>

                  {/* South Baltic Sea */}
                  <rect x={12} y={188} width={480} height={8} fill="#fde047" opacity={0.35} />
                  <rect x={12} y={195} width={480} height={25} rx={4} fill="#0284c7" opacity={0.65} />
                  <text x={252} y={211} textAnchor="middle" fill="#e0f2fe" fontSize={8} fontWeight="bold">
                    MORZE BAŁTYCKIE · USTKA · GDAŃSK-PORT · HEL
                  </text>

                  {/* Rivers (Bóbr/Dunajec & Wisła) */}
                  <line x1={14} y1={37} x2={490} y2={37} stroke="#0ea5e9" strokeWidth={2.5} opacity={0.7} />
                  <line x1={14} y1={108} x2={490} y2={108} stroke="#0284c7" strokeWidth={3.5} opacity={0.75} />

                  {/* Major Motorways A2 (horizontal) & A1 (vertical) + Regional Arterials */}
                  <line x1={16} y1={41} x2={488} y2={41} stroke="#475569" strokeWidth={2} />
                  <line x1={116} y1={63} x2={382} y2={63} stroke="#64748b" strokeWidth={3.5} />
                  <line x1={16} y1={73} x2={488} y2={73} stroke="#f59e0b" strokeWidth={3} />
                  <line x1={16} y1={130} x2={488} y2={130} stroke="#475569" strokeWidth={2.5} />
                  <line x1={16} y1={186} x2={488} y2={186} stroke="#475569" strokeWidth={2.5} />
                  <line x1={252} y1={26} x2={252} y2={189} stroke="#f59e0b" strokeWidth={3} />
                  <line x1={89} y1={26} x2={89} y2={189} stroke="#475569" strokeWidth={2} />
                  <line x1={398} y1={26} x2={398} y2={189} stroke="#475569" strokeWidth={2} />

                  <text x={125} y={56} fill="#94a3b8" fontSize={7.5} fontWeight="bold">
                    MIASTO CENTRUM
                  </text>
                  <text x={320} y={56} fill="#fbbf24" fontSize={7.5} fontWeight="bold">
                    NOWE MIASTO VIP
                  </text>
                  <text x={115} y={124} fill="#94a3b8" fontSize={7} fontWeight="bold">
                    STARY TORUŃ
                  </text>
                  <text x={356} y={124} fill="#94a3b8" fontSize={7} fontWeight="bold">
                    KATOWICE-PŁD.
                  </text>

                  {/* All 26 residential buildings silhouettes */}
                  {CITY_RESIDENTIAL_BUILDINGS.map((rb) => {
                    const p = mapWorldToMiniMap(rb.rect.x + rb.rect.w / 2, rb.rect.y + rb.rect.h / 2);
                    const isThisTarget = rb.propertyIds.includes(property.id);
                    return (
                      <rect
                        key={rb.id}
                        x={p.x - 5}
                        y={p.y - 4}
                        width={10}
                        height={8}
                        rx={2}
                        fill={isThisTarget ? '#10b981' : '#334155'}
                        stroke={isThisTarget ? '#ecfdf5' : '#475569'}
                        strokeWidth={isThisTarget ? 1.5 : 0.8}
                      />
                    );
                  })}

                  {/* Dashed connection from current residence / parents to target */}
                  <line
                    x1={currentPin.x}
                    y1={currentPin.y}
                    x2={targetPin.x}
                    y2={targetPin.y}
                    stroke="#38bdf8"
                    strokeDasharray="4 3"
                    strokeWidth={1.4}
                    opacity={0.75}
                  />

                  {/* Parents Home Marker */}
                  <g>
                    <circle
                      cx={parentsPin.x}
                      cy={parentsPin.y}
                      r={6}
                      fill="#f59e0b"
                      stroke="#ffffff"
                      strokeWidth={1.5}
                    />
                    <text
                      x={parentsPin.x + 9}
                      y={parentsPin.y + 3}
                      fill="#fde68a"
                      fontSize={8.5}
                      fontWeight="bold"
                    >
                      Dom Rodziców
                    </text>
                  </g>

                  {/* Current home marker if different from parents & target */}
                  {!activeHome.isParentsHome && activeHome.propertyId !== property.id && ah.livingStatus !== 'homeless' && (
                    <g>
                      <circle
                        cx={currentPin.x}
                        cy={currentPin.y}
                        r={5.5}
                        fill="#38bdf8"
                        stroke="#ffffff"
                        strokeWidth={1.4}
                      />
                      <text
                        x={currentPin.x}
                        y={currentPin.y - 9}
                        textAnchor="middle"
                        fill="#bae6fd"
                        fontSize={8}
                        fontWeight="bold"
                      >
                        Obecnie
                      </text>
                    </g>
                  )}

                  {/* Target property marker */}
                  <g>
                    <circle cx={targetPin.x} cy={targetPin.y} r={12} fill="#10b981" opacity={0.28} />
                    <circle
                      cx={targetPin.x}
                      cy={targetPin.y}
                      r={6.5}
                      fill="#10b981"
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                    <rect
                      x={Math.min(358, Math.max(16, targetPin.x - 56))}
                      y={targetPin.y > 165 ? targetPin.y - 26 : targetPin.y + 11}
                      width={126}
                      height={16}
                      rx={4}
                      fill="#065f46"
                      stroke="#34d399"
                      strokeWidth={1}
                    />
                    <text
                      x={Math.min(358, Math.max(16, targetPin.x - 56)) + 63}
                      y={(targetPin.y > 165 ? targetPin.y - 26 : targetPin.y + 11) + 11}
                      textAnchor="middle"
                      fill="#ecfdf5"
                      fontSize={8}
                      fontWeight="bold"
                    >
                      {property.address}
                    </text>
                  </g>
                </svg>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                  <strong>{property.address}</strong> ({property.district})
                </span>
                {activeHome.propertyId !== property.id && (
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    Dystans od Ciebie: {distFromCurrent}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Moving Logistics & Financial Breakdown */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                <Package className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                Przeprowadzka i przeniesienie majątku
              </div>
              <span className="font-mono text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {moving.totalFee > 0 ? `+${formatPLN(moving.totalFee)}` : '0 zł (gratis)'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2.5 py-2">
                <span className="text-slate-500 dark:text-slate-400 block">Ekipa przeprowadzkowa</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatPLN(moving.baseFee)}
                </span>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2.5 py-2">
                <span className="text-slate-500 dark:text-slate-400 block">
                  Lodówka ({moving.fridgeCount}) & skrytka ({moving.stashCount})
                </span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatPLN(moving.cargoFee)}
                </span>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2.5 py-2">
                <span className="text-slate-500 dark:text-slate-400 block">
                  Auta ({moving.carsCount}) & rowery ({moving.bikesCount})
                </span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatPLN(moving.vehiclesFee)}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Po przeprowadzce cała zawartość lodówki, skrytka pod łóżkiem/stołem oraz zaparkowane pojazdy zostaną automatycznie przeniesione pod nowy adres, a Dom Rodziców pozostanie przy ul. Słonecznej 12 (do odwiedzin).
            </p>
          </div>

          {/* Pricing + Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs space-y-0.5">
              <div className="text-slate-600 dark:text-slate-300">
                Wynajem: <strong className="font-mono tabular-nums text-slate-900 dark:text-white">{formatPLN(property.rentMonthly)}/mies.</strong>{' '}
                (start z przeprowadzką: <strong className="font-mono tabular-nums">{formatPLN(rentUpfrontTotal)}</strong>)
              </div>
              <div className="text-slate-600 dark:text-slate-300">
                Zakup: <strong className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">{formatPLN(property.buyPrice)}</strong>{' '}
                (z przeprowadzką: <strong className="font-mono tabular-nums">{formatPLN(buyUpfrontTotal)}</strong> · media {formatPLN(property.utilitiesMonthly)}/mies.)
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Zamknij
              </button>

              {isOwned ? (
                !isCurrent && (
                  <button
                    type="button"
                    disabled={!canAffordMove}
                    onClick={() => {
                      onMoveHere(property.id);
                      onClose();
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                      canAffordMove
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Home className="w-3.5 h-3.5" />
                    Przeprowadź się ({formatPLN(moving.totalFee)})
                  </button>
                )
              ) : (
                <>
                  <button
                    type="button"
                    disabled={isRentActiveHere || !canAffordRent}
                    onClick={() => {
                      onRent(property.id);
                      onClose();
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                      isRentActiveHere || !canAffordRent
                        ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                    }`}
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    {isRentActiveHere
                      ? 'Aktualny wynajem'
                      : `Wynajmij (${formatPLN(rentUpfrontTotal)})`}
                  </button>
                  <button
                    type="button"
                    disabled={!canAffordBuy}
                    onClick={() => {
                      onBuy(property.id);
                      onClose();
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                      canAffordBuy
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                    title={age < 18 ? 'Wymagane 18 lat' : undefined}
                  >
                    <Home className="w-3.5 h-3.5" />
                    {age < 18 ? 'Kup (od 18 lat)' : `Kup (${formatPLN(buyUpfrontTotal)})`}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
