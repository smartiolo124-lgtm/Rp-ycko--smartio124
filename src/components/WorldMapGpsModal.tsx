import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  WORLD_W,
  WORLD_H,
  MAIN_REGION_BOUNDS,
  MAIN_REGION_X_MIN,
  MAIN_REGION_X_MAX,
  WORLD_KM_SPAN,
  worldPxToKm,
  MC_DX,
  MC_DY,
  SEA_BEACH_Y_TOP,
  SEA_BEACH_Y_BOTTOM,
  SEA_WATER_Y_TOP,
  SEA_WATER_Y_BOTTOM,
  A1_X_LEFT,
  A2_FULL_Y_TOP,
  A4_Y_TOP,
  WORLD_SETTLEMENTS,
  FOREIGN_BORDER_CORRIDORS,
  WORLD_MOUNTAIN_MASSIFS,
  WORLD_RIVERS,
  WORLD_BRIDGES,
  WORLD_TOLL_BOOTHS,
  BORDER_PLAZA_RECT,
  BORDER_DROPOFF_COMPOUND_RECT,
  BORDER_ROAD_END_X,
  WORLD_FIELDS,
  CITY_RESIDENTIAL_BUILDINGS,
  PARENTS_HOME_WORLD_LAYOUT,
  CITY_ROAD_RECTS,
  FORMER_ROUNDABOUT_JUNCTIONS,
  FOREST_OBSTACLE_RECTS,
  WORLD_SPEED_CAMERAS,
  WORLD_POLICE_RADAR_SPOTS,
  WORLD_ROAD_EVENTS,
  buildRoadDrivePath,
  getActiveHomeWorldLayout,
  getParentsHomeWorldLayout,
  getResolvedLiveLocations,
  RAILWAY_LOOP_WAYPOINTS,
  RAILWAY_STATIONS,
  getAllLiveTrainSnapshots,
  type LiveLocationSpec,
  type LiveLocationId,
} from '../game/liveWorld';
import {
  RACE_TRACK_PADDOCK_RECT,
  RACE_TRACK_SAMPLES,
} from '../game/raceTrack';
import {
  normalizeInPostParcelCoords,
  type InPostParcelItem,
} from '../game/interactiveJobs';
import type { SaveGame } from '../game/types';
import type { CompanyLiveTruckDrawable } from './liveSceneCanvas';

export interface SpeedFineRecord {
  id: string;
  timestamp: string;
  source: 'fotoradar' | 'policja_radar';
  locationLabel: string;
  speedKmh: number;
  limitKmh: number;
  finePLN: number;
}

export interface CustomMapDestination {
  x: number;
  y: number;
  label: string;
}

export interface AutopilotMapTarget {
  id: LiveLocationId | 'custom';
  label: string;
  x: number;
  y: number;
  angle?: number;
}

interface WorldMapGpsModalProps {
  isOpen: boolean;
  onClose: () => void;
  playerX: number;
  playerY: number;
  inVehicle: boolean;
  activeDestinationId: LiveLocationId | 'custom' | null;
  activeCustomDestination?: CustomMapDestination | null;
  onSelectDestination: (loc: LiveLocationSpec) => void;
  onSelectCustomDestination?: (dest: CustomMapDestination) => void;
  onStartAutopilotToDestination?: (target: AutopilotMapTarget) => void;
  onClearDestination: () => void;
  fineHistory: SpeedFineRecord[];
  save?: SaveGame;
  onStartAutopilotExtraInPost?: () => void;
  isAutopilotExtraActive?: boolean;
  companyLiveTrucks?: CompanyLiveTruckDrawable[];
}

type RegionFilter =
  | 'all'
  | 'inpost'
  | 'main_city'
  | 'villages'
  | 'east_city'
  | 'coast'
  | 'mountains'
  | 'midlands'
  | 'industrial'
  | 'railways';

const REGION_ZONES: {
  id: RegionFilter;
  name: string;
  badge: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  travelHint: string;
}[] = [
  {
    id: 'coast',
    name: 'Miasto Północne · Wybrzeże Morza Bałtyckiego',
    badge: '🌊 Bałtyk (Północ)',
    x: MAIN_REGION_X_MIN + 1200,
    y: 4400,
    w: MAIN_REGION_BOUNDS.w - 2400,
    h: 3400,
    color: 'rgba(14, 165, 233, 0.18)',
    travelHint: 'A1 / S7 / S11 → DW-214 / DW-216',
  },
  {
    id: 'main_city',
    name: 'Warszawa (Główne Miasto)',
    badge: '🏙️ Warszawa',
    x: MC_DX - 400,
    y: MC_DY - 400,
    w: 7200,
    h: 3200,
    color: 'rgba(56, 189, 248, 0.2)',
    travelHint: 'Centrum regionu 200 km',
  },
  {
    id: 'industrial',
    name: 'Strefa Przemysłowa „Żerań-Logistyk”',
    badge: '🏭 Przemysł & Cargo',
    x: MC_DX + 80,
    y: MC_DY + 2320,
    w: 5200,
    h: 1100,
    color: 'rgba(245, 158, 11, 0.17)',
    travelHint: 'Przy A2 i centrum Warszawy',
  },
  {
    id: 'midlands',
    name: 'Miasto Zachodnie · Miasto Wschodnie',
    badge: '🌆 Miasta Regionalne',
    x: 13200,
    y: 13200,
    w: 46500,
    h: 4800,
    color: 'rgba(168, 85, 247, 0.12)',
    travelHint: 'Trasy DK-15 / S11 / S17',
  },
  {
    id: 'villages',
    name: 'Wieś Zielona · Wieś Leśna · Wieś Dolna',
    badge: '🌾 3 Wsie Regionu',
    x: 20500,
    y: 14000,
    w: 29000,
    h: 19000,
    color: 'rgba(74, 222, 128, 0.08)',
    travelHint: 'Spokojne drogi lokalne i powiatowe',
  },
  {
    id: 'east_city',
    name: 'Nowe Miasto Bursztynowe (Wschód Warszawy)',
    badge: '🛍️ Dzielnica Wschodnia',
    x: MC_DX + 19550,
    y: MC_DY + 80,
    w: 6100,
    h: 2300,
    color: 'rgba(168, 85, 247, 0.14)',
    travelHint: 'A2 / S8 (MORD, Amber Mall)',
  },
  {
    id: 'mountains',
    name: 'Pasmo Górskie · Miasto Górskie · Przełęcze',
    badge: '🏔️ Góry (Południe)',
    x: MAIN_REGION_X_MIN + 800,
    y: 34400,
    w: MAIN_REGION_BOUNDS.w - 1600,
    h: 10800,
    color: 'rgba(251, 146, 60, 0.16)',
    travelHint: 'A4 / S8 / S7 / A1 → DK-28',
  },
];

function classifyLocationRegion(loc: LiveLocationSpec): RegionFilter {
  const { x, y } = loc.carParkSpot;
  if (y <= 8200) return 'coast';
  if (y >= 34000) return 'mountains';
  if (x >= MC_DX - 200 && x < MC_DX + 6200 && y >= MC_DY + 2300) return 'industrial';
  if (x >= MC_DX + 19400 && x <= MC_DX + 26000 && y >= MC_DY - 200 && y <= MC_DY + 2400) return 'east_city';
  if (y >= MC_DY - 400 && y <= MC_DY + 2300 && x >= MC_DX - 400 && x <= MC_DX + 6800) return 'main_city';
  if (
    Math.hypot(x - 22200, y - 19400) < 2200 ||
    Math.hypot(x - 47200, y - 15200) < 2200 ||
    Math.hypot(x - 41000, y - 31800) < 2200
  ) {
    return 'villages';
  }
  return 'midlands';
}

function describeWorldCoordinate(x: number, y: number): string {
  if (x < MAIN_REGION_X_MIN) return 'Wyjazd zagraniczny → NIEMCY';
  if (x > MAIN_REGION_X_MAX) return 'Wyjazd zagraniczny → SŁOWACJA';
  for (const rz of REGION_ZONES) {
    if (x >= rz.x && x <= rz.x + rz.w && y >= rz.y && y <= rz.y + rz.h) {
      const cleanName = rz.badge.replace(/^[^\s]+\s*/, '');
      return `Punkt na mapie · ${cleanName}`;
    }
  }
  if (y <= 8200) return 'Punkt na mapie · Bałtyk (Północ)';
  if (y >= 34000) return 'Punkt na mapie · Góry (Południe)';
  return 'Punkt na mapie';
}

export const WorldMapGpsModal: React.FC<WorldMapGpsModalProps> = ({
  isOpen,
  onClose,
  playerX,
  playerY,
  inVehicle,
  activeDestinationId,
  activeCustomDestination = null,
  onSelectDestination,
  onSelectCustomDestination,
  onStartAutopilotToDestination,
  onClearDestination,
  fineHistory,
  save,
  onStartAutopilotExtraInPost,
  isAutopilotExtraActive = false,
  companyLiveTrucks = [],
}) => {
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');
  const [showSpeedCams, setShowSpeedCams] = useState(true);
  const [showPoliceRadars, setShowPoliceRadars] = useState(true);
  const [showRoadEvents, setShowRoadEvents] = useState(true);
  const [showRailway, setShowRailway] = useState(true);
  const [showInPostParcels, setShowInPostParcels] = useState(true);
  const [hoveredInPostId, setHoveredInPostId] = useState<string | null>(null);
  const [trainAnimFrac, setTrainAnimFrac] = useState(0);
  const [showLegend, setShowLegend] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('life_sim_worldmap_legend');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [activeTab, setActiveTab] = useState<'map' | 'fines'>('map');
  const [pendingCustomDest, setPendingCustomDest] = useState<CustomMapDestination | null>(null);

  const toggleLegend = (next?: boolean) => {
    setShowLegend((prev) => {
      const resolved = typeof next === 'boolean' ? next : !prev;
      try {
        window.localStorage.setItem('life_sim_worldmap_legend', resolved ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return resolved;
    });
  };

  // Interactive zoom & pan state on the 45x45 km SVG map
  const [mapZoom, setMapZoom] = useState<number>(1);
  const [viewCenter, setViewCenter] = useState<{ x: number; y: number }>({
    x: WORLD_W / 2,
    y: WORLD_H / 2,
  });
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startCenterX: number;
    startCenterY: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPendingCustomDest(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !showRailway) return;
    const id = window.setInterval(() => {
      setTrainAnimFrac((f) => (f + 0.08) % 1);
    }, 350);
    return () => window.clearInterval(id);
  }, [isOpen, showRailway]);

  const liveMapTrains = useMemo(
    () => getAllLiveTrainSnapshots(save?.currentTimeMinutes ?? 480, trainAnimFrac),
    [save?.currentTimeMinutes, trainAnimFrac]
  );

  const resolvedLocations = useMemo(() => getResolvedLiveLocations(save), [save]);
  const activeHomeLayout = useMemo(() => getActiveHomeWorldLayout(save), [save]);
  const parentsHomeLayout = useMemo(() => getParentsHomeWorldLayout(save), [save]);

  const inpostParcels = useMemo(() => {
    const inpost = save?.interactiveJobs?.inpost;
    if (!inpost?.employed || !inpost.activeParcels?.length) {
      return [] as InPostParcelItem[];
    }
    return inpost.activeParcels
      .filter((p) => !p.delivered)
      .map(normalizeInPostParcelCoords);
  }, [save?.interactiveJobs?.inpost]);

  useEffect(() => {
    if (regionFilter === 'inpost' && inpostParcels.length === 0) {
      setRegionFilter('all');
    }
  }, [regionFilter, inpostParcels.length]);

  const selectedLoc = useMemo(
    () =>
      pendingCustomDest
        ? null
        : (resolvedLocations.find((l) => l.id === activeDestinationId) ?? null),
    [resolvedLocations, activeDestinationId, pendingCustomDest]
  );

  const displayedCustomDest = useMemo(() => {
    if (pendingCustomDest) return pendingCustomDest;
    if (activeDestinationId === 'custom' && activeCustomDestination) {
      return activeCustomDestination;
    }
    return null;
  }, [pendingCustomDest, activeDestinationId, activeCustomDestination]);

  const activeTargetPoint = useMemo(() => {
    if (displayedCustomDest) {
      return {
        x: displayedCustomDest.x,
        y: displayedCustomDest.y,
        label: displayedCustomDest.label,
        isCustom: true,
        isPending: Boolean(pendingCustomDest),
      };
    }
    if (selectedLoc) {
      return {
        x: selectedLoc.carParkSpot.x,
        y: selectedLoc.carParkSpot.y,
        label: selectedLoc.name,
        isCustom: false,
        isPending: false,
      };
    }
    return null;
  }, [displayedCustomDest, selectedLoc, pendingCustomDest]);

  const gpsRoutePoints = useMemo(() => {
    if (!activeTargetPoint) return [];
    return buildRoadDrivePath(
      { x: playerX, y: playerY },
      { x: activeTargetPoint.x, y: activeTargetPoint.y }
    );
  }, [playerX, playerY, activeTargetPoint]);

  const routeMetrics = useMemo(() => {
    if (gpsRoutePoints.length === 0) return { distanceKm: 0, etaMinutes: 0 };
    let totalPx = 0;
    let prevX = playerX;
    let prevY = playerY;
    for (const pt of gpsRoutePoints) {
      totalPx += Math.hypot(pt.x - prevX, pt.y - prevY);
      prevX = pt.x;
      prevY = pt.y;
    }
    // Real 200 km road scale (MAIN_REGION width 60,000 px = 200 km -> 300 px/km)
    const distanceKm = +worldPxToKm(totalPx).toFixed(1);
    const avgPxPerSec = inVehicle ? 115 : 34;
    const etaMinutes = Math.max(1, Math.round(totalPx / avgPxPerSec / 60));
    return { distanceKm, etaMinutes };
  }, [gpsRoutePoints, playerX, playerY, inVehicle]);

  const filteredLocations = useMemo(() => {
    if (regionFilter === 'inpost') return [];
    if (regionFilter === 'all') return resolvedLocations;
    if (regionFilter === 'railways') {
      return resolvedLocations.filter((l) => l.id.startsWith('station_'));
    }
    return resolvedLocations.filter((l) => classifyLocationRegion(l) === regionFilter);
  }, [regionFilter, resolvedLocations]);

  const handleSelectParcelDestination = (parcel: InPostParcelItem, idx: number, focusMap = true) => {
    const dest: CustomMapDestination = {
      x: parcel.x,
      y: parcel.y,
      label: `📦 InPost #${idx + 1} · ${parcel.locationLabel}`,
    };
    setPendingCustomDest(dest);
    onSelectCustomDestination?.(dest);
    if (focusMap) {
      setViewCenter({ x: parcel.x, y: parcel.y });
      setMapZoom((z) => (z < 3.4 ? 3.8 : z));
    }
  };

  const viewBoxParams = useMemo(() => {
    const z = Math.max(1, Math.min(8, mapZoom));
    const vw = WORLD_W / z;
    const vh = WORLD_H / z;
    const minCx = vw / 2;
    const maxCx = WORLD_W - vw / 2;
    const minCy = vh / 2;
    const maxCy = WORLD_H - vh / 2;
    const cx = Math.max(minCx, Math.min(maxCx, viewCenter.x));
    const cy = Math.max(minCy, Math.min(maxCy, viewCenter.y));
    return {
      x: cx - vw / 2,
      y: cy - vh / 2,
      w: vw,
      h: vh,
    };
  }, [mapZoom, viewCenter]);

  const clientToWorld = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const worldPt = pt.matrixTransform(ctm.inverse());
    const clampedX = Math.max(80, Math.min(WORLD_W - 80, Math.round(worldPt.x)));
    const clampedY = Math.max(SEA_WATER_Y_BOTTOM + 60, Math.min(WORLD_H - 100, Math.round(worldPt.y)));
    return { x: clampedX, y: clampedY };
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startCenterX: viewCenter.x,
      startCenterY: viewCenter.y,
      moved: false,
    };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dxPx = e.clientX - d.startClientX;
    const dyPx = e.clientY - d.startClientY;
    if (Math.hypot(dxPx, dyPx) > 7) {
      d.moved = true;
    }
    if (d.moved && mapZoom > 1 && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const worldPerPx = Math.max(viewBoxParams.w / Math.max(1, rect.width), viewBoxParams.h / Math.max(1, rect.height));
      const nextX = d.startCenterX - dxPx * worldPerPx;
      const nextY = d.startCenterY - dyPx * worldPerPx;
      setViewCenter({
        x: Math.max(0, Math.min(WORLD_W, nextX)),
        y: Math.max(0, Math.min(WORLD_H, nextY)),
      });
    }
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || d.pointerId !== e.pointerId || d.moved) return;

    // Ignore clicks that originated directly on a POI pin (handled by its own onClick)
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest?.('[data-poi-pin="true"]')) {
      return;
    }

    const worldPos = clientToWorld(e.clientX, e.clientY);
    if (!worldPos) return;

    const customDest: CustomMapDestination = {
      x: worldPos.x,
      y: worldPos.y,
      label: describeWorldCoordinate(worldPos.x, worldPos.y),
    };
    setPendingCustomDest(customDest);
    onSelectCustomDestination?.(customDest);
  };

  const handleZoomIn = () => {
    setMapZoom((z) => {
      const next = Math.min(8, +(z * 1.65).toFixed(2));
      if (z === 1) {
        setViewCenter({ x: playerX, y: playerY });
      }
      return next;
    });
  };

  const handleZoomOut = () => {
    setMapZoom((z) => {
      const next = Math.max(1, +(z / 1.65).toFixed(2));
      if (next <= 1.05) {
        setViewCenter({ x: WORLD_W / 2, y: WORLD_H / 2 });
        return 1;
      }
      return next;
    });
  };

  const handleFocusPlayer = () => {
    setViewCenter({ x: playerX, y: playerY });
    setMapZoom((z) => (z < 3 ? 3.5 : z));
  };

  const handleResetView = () => {
    setMapZoom(1);
    setViewCenter({ x: WORLD_W / 2, y: WORLD_H / 2 });
  };

  if (!isOpen) return null;

  const canardCourtFines = (save?.legal?.courtFines || []).filter(
    (f) =>
      (f.authority && f.authority.includes('CANARD')) ||
      f.reason.startsWith('Fotoradar CANARD')
  );
  const totalFinesCount = fineHistory.length + canardCourtFines.length;
  const totalFinesAmount =
    fineHistory.reduce((acc, f) => acc + f.finePLN, 0) +
    canardCourtFines.reduce((acc, f) => acc + f.amount, 0);

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-1.5 sm:p-4 select-none">
      <div className="relative flex flex-col w-full max-w-6xl h-[96vh] sm:h-[92vh] rounded-2xl border border-sky-500/40 bg-slate-900/95 shadow-2xl overflow-hidden text-slate-100">
        {/* Top Header (compact on mobile so the map gets maximum screen height) */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 px-2.5 py-2 sm:px-3.5 sm:py-2.5 border-b border-slate-800 bg-slate-950/85 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-base sm:text-lg shrink-0">🗺️</span>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-base font-black tracking-wide text-sky-300 truncate">
                NAWIGACJA GPS & MAPA ({WORLD_KM_SPAN} KM)
              </h2>
              <p className="hidden sm:block text-[11px] text-slate-400 truncate">
                NIEMCY ← · Warszawa · 4 Małe Miasta · 3 Wsie · Bałtyk (N) · Góry (S) · A1/A2/A4 · S7/S8 · → SŁOWACJA
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('map')}
              className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                activeTab === 'map'
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              🧭 Mapa
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('fines')}
              className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                activeTab === 'fines'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              📸 Mandaty ({totalFinesCount})
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 sm:px-3 py-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white text-[11px] sm:text-xs font-black whitespace-nowrap cursor-pointer"
            >
              ✕ Zamknij
            </button>
          </div>
        </div>

        {activeTab === 'fines' ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div>
                  <h3 className="text-sm font-black text-amber-300">
                    📸 REJESTR MANDATÓW Z FOTORADARÓW I PATROLI DROGÓWKI
                  </h3>
                  <p className="text-xs text-slate-400">
                    Doręczone mandaty z CANARD (1–3 mies. po zdjęciu) oraz pomiary drogówki
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400">Suma mandatów ({totalFinesCount}): </span>
                  <span className="text-sm font-black text-rose-400">{totalFinesAmount} PLN</span>
                </div>
              </div>

              {totalFinesCount === 0 ? (
                <div className="py-12 text-center text-slate-400 text-sm">
                  ✅ Czyste konto kierowcy! Brak doręczonych mandatów z fotoradarów i pomiarów policyjnych.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {canardCourtFines.map((cf) => (
                    <div
                      key={cf.id}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-800 bg-slate-950/70"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-black px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                            📸 CANARD FOTORADAR
                          </span>
                          {typeof cf.penaltyPoints === 'number' && cf.penaltyPoints > 0 && (
                            <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                              +{cf.penaltyPoints} pkt
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              cf.paid
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-rose-500/15 text-rose-300'
                            }`}
                          >
                            {cf.paid ? 'Opłacony' : 'Do zapłaty w mObywatelu'}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-200 mt-1 truncate">
                          {cf.location || 'Fotoradar CANARD'}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{cf.reason}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Doręczono: {cf.issuedDate} · {cf.ticketNumber || 'GITD CANARD'}
                        </p>
                      </div>
                      <div className="text-right font-black text-sm text-rose-400 shrink-0">
                        -{cf.amount} PLN
                      </div>
                    </div>
                  ))}
                  {fineHistory.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-800 bg-slate-950/70"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                            {item.source === 'fotoradar' ? '📸 FOTORADAR' : '🚓 PATROL LASER'}
                          </span>
                          <span className="text-xs font-bold text-slate-200">{item.locationLabel}</span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Zmierzono: <strong className="text-rose-300">{item.speedKmh} km/h</strong> przy ograniczeniu{' '}
                          <strong className="text-amber-300">{item.limitKmh} km/h</strong> (+
                          {item.speedKmh - item.limitKmh} km/h) · {item.timestamp}
                        </p>
                      </div>
                      <div className="text-right font-black text-sm text-rose-400">-{item.finePLN} PLN</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
          <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
            {/* Interactive Vector World Map Canvas / SVG */}
            <div className="flex flex-col bg-slate-950 p-2 sm:p-3 shrink-0 lg:shrink lg:flex-1 lg:min-h-0 lg:overflow-hidden">
              {/* Layer toggles & active route bar */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowSpeedCams((v) => !v)}
                    className={`px-2 py-1 rounded text-[11px] font-bold border transition whitespace-nowrap cursor-pointer ${
                      showSpeedCams
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    📸 Fotoradary ({WORLD_SPEED_CAMERAS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPoliceRadars((v) => !v)}
                    className={`px-2 py-1 rounded text-[11px] font-bold border transition whitespace-nowrap cursor-pointer ${
                      showPoliceRadars
                        ? 'bg-blue-500/20 border-blue-400 text-blue-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    🚓 Patrole ({WORLD_POLICE_RADAR_SPOTS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRoadEvents((v) => !v)}
                    className={`px-2 py-1 rounded text-[11px] font-bold border transition whitespace-nowrap cursor-pointer ${
                      showRoadEvents
                        ? 'bg-orange-500/20 border-orange-400 text-orange-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    🚧 Zdarzenia ({WORLD_ROAD_EVENTS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRailway((v) => !v)}
                    className={`px-2 py-1 rounded text-[11px] font-bold border transition whitespace-nowrap cursor-pointer ${
                      showRailway
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    🚆 Kolej PKP ({RAILWAY_STATIONS.length})
                  </button>
                  {inpostParcels.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowInPostParcels((v) => !v)}
                      className={`px-2 py-1 rounded text-[11px] font-bold border transition whitespace-nowrap cursor-pointer ${
                        showInPostParcels
                          ? 'bg-yellow-400/25 border-yellow-400 text-yellow-200'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      📦 Paczki InPost ({inpostParcels.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleLegend()}
                    title={showLegend ? 'Ukryj / usuń legendę z mapy' : 'Pokaż legendę na mapie'}
                    className={`px-2 py-1 rounded text-[11px] font-bold border transition whitespace-nowrap cursor-pointer ${
                      showLegend
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {showLegend ? '✕ Ukryj legendę' : '📋 Legenda'}
                  </button>
                </div>

                {activeTargetPoint ? (
                  <div className="flex flex-wrap items-center gap-1.5 px-2 py-1 rounded-lg bg-sky-500/15 border border-sky-400/40 text-[11px] sm:text-xs w-full sm:w-auto justify-between sm:justify-start">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="truncate">
                        🧭 <strong className="text-sky-300">{activeTargetPoint.label}</strong>
                      </span>
                      <span className="text-emerald-300 font-bold font-mono tabular-nums whitespace-nowrap shrink-0">
                        {routeMetrics.distanceKm} km · ~{routeMetrics.etaMinutes} min
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {onStartAutopilotToDestination && (
                        <button
                          type="button"
                          onClick={() => {
                            onStartAutopilotToDestination({
                              id: pendingCustomDest
                                ? 'custom'
                                : selectedLoc
                                  ? selectedLoc.id
                                  : 'custom',
                              label: activeTargetPoint.label,
                              x: activeTargetPoint.x,
                              y: activeTargetPoint.y,
                              angle: selectedLoc?.carParkSpot.angle ?? 0,
                            });
                          }}
                          className="px-2 py-0.5 rounded bg-yellow-400 hover:bg-yellow-300 text-slate-950 text-[10px] font-black cursor-pointer whitespace-nowrap"
                        >
                          🤖 Jedź autopilotem
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onClose}
                        className="px-2 py-0.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black cursor-pointer whitespace-nowrap"
                      >
                        Prowadź
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingCustomDest(null);
                          onClearDestination();
                        }}
                        className="px-2 py-0.5 rounded bg-rose-500/30 hover:bg-rose-500/50 text-rose-200 text-[10px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        Usuń cel
                      </button>
                    </div>
                  </div>
                ) : (
                  <span className="text-[11px] text-slate-400">
                    Dotknij dowolny punkt na mapie albo POI, aby wyznaczyć trasę GPS
                  </span>
                )}
              </div>

              {/* Enlarged SVG Full World Map View (full-width square/tall on mobile, fills column on desktop) */}
              <div className="relative w-full h-[54vh] min-h-[360px] sm:h-[58vh] sm:min-h-[430px] lg:h-auto lg:min-h-0 lg:flex-1 rounded-xl border border-slate-800 bg-[#0b1520] overflow-hidden">
                <svg
                  ref={svgRef}
                  viewBox={`${viewBoxParams.x} ${viewBoxParams.y} ${viewBoxParams.w} ${viewBoxParams.h}`}
                  preserveAspectRatio={mapZoom > 1 ? 'xMidYMid slice' : 'xMidYMid meet'}
                  onPointerDown={handleSvgPointerDown}
                  onPointerMove={handleSvgPointerMove}
                  onPointerUp={handleSvgPointerUp}
                  onPointerCancel={() => {
                    dragRef.current = null;
                  }}
                  className={`w-full h-full touch-none ${mapZoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'}`}
                >
                  {/* Open void outside main Polish region baseplate (for foreign NIEMCY / SŁOWACJA roads) */}
                  <rect x={0} y={0} width={WORLD_W} height={WORLD_H} fill="#080e17" />

                  {/* Main 200 km Polish Region Baseplate (x: 8000..68000) */}
                  <rect
                    x={MAIN_REGION_BOUNDS.x}
                    y={MAIN_REGION_BOUNDS.y}
                    width={MAIN_REGION_BOUNDS.w}
                    height={MAIN_REGION_BOUNDS.h}
                    fill="#16301f"
                    stroke="#334155"
                    strokeWidth={120}
                  />

                  {/* West (NIEMCY) & East (SŁOWACJA) dashed country borders */}
                  <line
                    x1={MAIN_REGION_X_MIN}
                    y1={0}
                    x2={MAIN_REGION_X_MIN}
                    y2={WORLD_H}
                    stroke="#facc15"
                    strokeWidth={140}
                    strokeDasharray="650 420"
                  />
                  <line
                    x1={MAIN_REGION_X_MAX}
                    y1={0}
                    x2={MAIN_REGION_X_MAX}
                    y2={WORLD_H}
                    stroke="#facc15"
                    strokeWidth={140}
                    strokeDasharray="650 420"
                  />

                  {/* North Coast Beach & Baltic Sea (Top of Polish Region) */}
                  <rect
                    x={MAIN_REGION_X_MIN}
                    y={SEA_BEACH_Y_TOP}
                    width={MAIN_REGION_BOUNDS.w}
                    height={SEA_BEACH_Y_BOTTOM - SEA_BEACH_Y_TOP}
                    fill="#fde047"
                    fillOpacity={0.48}
                  />
                  <rect
                    x={MAIN_REGION_X_MIN}
                    y={SEA_WATER_Y_TOP}
                    width={MAIN_REGION_BOUNDS.w}
                    height={SEA_WATER_Y_BOTTOM - SEA_WATER_Y_TOP}
                    fill="#0284c7"
                  />
                  <text
                    x={MAIN_REGION_X_MIN + MAIN_REGION_BOUNDS.w / 2}
                    y={SEA_WATER_Y_BOTTOM - 1650}
                    fill="#bae6fd"
                    fontSize={1100}
                    fontWeight={900}
                    textAnchor="middle"
                  >
                    MORZE BAŁTYCKIE · SKALA REGIONU 200 KM
                  </text>

                  {/* Southern Alpine Mountain Range forming the natural southern border */}
                  {WORLD_MOUNTAIN_MASSIFS.map((m) => (
                    <g key={m.id}>
                      <rect
                        x={m.rect.x}
                        y={m.rect.y}
                        width={m.rect.w}
                        height={m.rect.h}
                        rx={520}
                        fill="#334155"
                        fillOpacity={0.85}
                        stroke="#94a3b8"
                        strokeWidth={60}
                      />
                      {m.hasSnowCap && (
                        <rect
                          x={m.rect.x + m.rect.w * 0.16}
                          y={m.rect.y + m.rect.h * 0.18}
                          width={m.rect.w * 0.68}
                          height={m.rect.h * 0.56}
                          rx={360}
                          fill="#e2e8f0"
                          fillOpacity={0.45}
                        />
                      )}
                    </g>
                  ))}

                  {/* Farmland / Fields */}
                  {WORLD_FIELDS.map((fl) => (
                    <rect
                      key={fl.id}
                      x={fl.rect.x}
                      y={fl.rect.y}
                      width={fl.rect.w}
                      height={fl.rect.h}
                      rx={90}
                      fill={
                        fl.crop === 'rapeseed'
                          ? '#eab308'
                          : fl.crop === 'wheat'
                            ? '#d97706'
                            : fl.crop === 'plowed'
                              ? '#57534e'
                              : '#15803d'
                      }
                      fillOpacity={0.26}
                    />
                  ))}

                  {/* Rivers (Bóbr/Dunajec & Wisła) */}
                  {WORLD_RIVERS.map((rv) => (
                    <g key={rv.id}>
                      <rect
                        x={rv.rect.x}
                        y={rv.rect.y}
                        width={rv.rect.w}
                        height={rv.rect.h}
                        fill="#0284c7"
                        fillOpacity={0.85}
                      />
                      <text
                        x={WORLD_W / 2}
                        y={rv.rect.y + rv.rect.h / 2 + 120}
                        fill="#e0f2fe"
                        fontSize={420}
                        fontWeight={900}
                        textAnchor="middle"
                      >
                        {rv.name.toUpperCase()}
                      </text>
                    </g>
                  ))}

                  {/* Regional Highlight Boxes */}
                  {REGION_ZONES.map((rz) => (
                    <g key={rz.id}>
                      <rect
                        x={rz.x}
                        y={rz.y}
                        width={rz.w}
                        height={rz.h}
                        rx={220}
                        fill={rz.color}
                        stroke="rgba(148, 163, 184, 0.35)"
                        strokeWidth={55}
                        strokeDasharray="240 140"
                      />
                      <text
                        x={rz.x + rz.w / 2}
                        y={rz.y + 620}
                        fill="#e2e8f0"
                        fontSize={520}
                        fontWeight={900}
                        textAnchor="middle"
                      >
                        {rz.name}
                      </text>
                    </g>
                  ))}

                  {/* Dense Forests (Nieprzejezdne Lasy) */}
                  {FOREST_OBSTACLE_RECTS.map((fr, idx) => (
                    <rect
                      key={`forest-${idx}`}
                      x={fr.x}
                      y={fr.y}
                      width={fr.w}
                      height={fr.h}
                      rx={100}
                      fill="#14532d"
                      stroke="#22c55e"
                      strokeWidth={28}
                    />
                  ))}

                  {/* Connected Drivable Road Network */}
                  {CITY_ROAD_RECTS.map((r, idx) => (
                    <rect
                      key={`road-${idx}`}
                      x={r.x}
                      y={r.y}
                      width={r.w}
                      height={r.h}
                      fill="#64748b"
                    />
                  ))}

                  {/* River Bridges */}
                  {WORLD_BRIDGES.map((br) => (
                    <rect
                      key={br.id}
                      x={br.rect.x - 40}
                      y={br.rect.y - 30}
                      width={br.rect.w + 80}
                      height={br.rect.h + 60}
                      fill="#cbd5e1"
                      stroke="#38bdf8"
                      strokeWidth={30}
                    />
                  ))}

                  {/* Motorways A1, A2, A4 & Foreign Corridor Highlight Ribbons */}
                  <rect x={0} y={A2_FULL_Y_TOP - 120} width={BORDER_ROAD_END_X} height={560} fill="#dc2626" fillOpacity={0.55} />
                  <rect x={0} y={A4_Y_TOP - 120} width={WORLD_W} height={560} fill="#ea580c" fillOpacity={0.55} />
                  <rect x={A1_X_LEFT - 120} y={5400} width={560} height={35360} fill="#dc2626" fillOpacity={0.48} />
                  <rect x={MC_DX + 6400} y={5400} width={400} height={35360} fill="#eab308" fillOpacity={0.42} />

                  {/* Motorway Route Badges */}
                  {[
                    { x: 24500, y: A2_FULL_Y_TOP + 160, label: 'A2', bg: '#dc2626' },
                    { x: 59000, y: A2_FULL_Y_TOP + 160, label: 'A2', bg: '#dc2626' },
                    { x: 14000, y: A4_Y_TOP + 160, label: 'A4', bg: '#ea580c' },
                    { x: 52000, y: A4_Y_TOP + 160, label: 'A4', bg: '#ea580c' },
                    { x: A1_X_LEFT + 160, y: 11200, label: 'A1', bg: '#dc2626' },
                    { x: A1_X_LEFT + 160, y: 28500, label: 'A1', bg: '#dc2626' },
                    { x: MC_DX + 6600, y: 9800, label: 'S7', bg: '#ca8a04' },
                    { x: MC_DX + 6600, y: 31500, label: 'S7', bg: '#ca8a04' },
                    { x: 23200, y: 25060, label: 'S8', bg: '#ca8a04' },
                  ].map((b, i) => (
                    <g key={`badge-${i}`} pointerEvents="none">
                      <rect x={b.x - 950} y={b.y - 540} width={1900} height={1080} rx={220} fill={b.bg} stroke="#ffffff" strokeWidth={80} />
                      <text x={b.x} y={b.y + 240} fill="#ffffff" fontSize={720} fontWeight={900} textAnchor="middle">
                        {b.label}
                      </text>
                    </g>
                  ))}

                  {/* Foreign Exit Labels extending physically outside main region baseplate */}
                  {FOREIGN_BORDER_CORRIDORS.map((fc) => (
                    <g key={fc.id} pointerEvents="none">
                      <text
                        x={fc.side === 'west' ? 3800 : 72000}
                        y={fc.rect.y - 420}
                        fill="#fde047"
                        fontSize={620}
                        fontWeight={900}
                        textAnchor="middle"
                      >
                        {fc.side === 'west' ? `← ${fc.roadCode} NIEMCY` : `${fc.roadCode} SŁOWACJA →`}
                      </text>
                    </g>
                  ))}
                  <text x={3900} y={11500} fill="#facc15" fontSize={1450} fontWeight={900} textAnchor="middle" pointerEvents="none">
                    ← NIEMCY
                  </text>
                  <text x={72000} y={11500} fill="#facc15" fontSize={1400} fontWeight={900} textAnchor="middle" pointerEvents="none">
                    SŁOWACJA →
                  </text>

                  {/* Unified 1+4+3 Settlement Labels (Warszawa + 4 small cities + 3 small villages) */}
                  {WORLD_SETTLEMENTS.map((st) => (
                    <g key={st.id} pointerEvents="none">
                      <circle
                        cx={st.x}
                        cy={st.y}
                        r={st.kind === 'capital' ? 680 : st.kind === 'city' ? 460 : 300}
                        fill={st.kind === 'capital' ? '#0f172a' : st.kind === 'city' ? '#1e293b' : '#14532d'}
                        stroke="#ffffff"
                        strokeWidth={st.kind === 'capital' ? 140 : 90}
                      />
                      <text
                        x={st.x}
                        y={st.y - (st.kind === 'capital' ? 1100 : 760)}
                        fill="#ffffff"
                        stroke="#020617"
                        strokeWidth={180}
                        paintOrder="stroke"
                        fontSize={st.kind === 'capital' ? 1280 : st.kind === 'city' ? 880 : 680}
                        fontWeight={900}
                        textAnchor="middle"
                      >
                        {st.name}
                      </text>
                    </g>
                  ))}

                  {/* Border Crossing Plaza Marker (SŁOWACJA / E30) */}
                  <rect
                    x={BORDER_PLAZA_RECT.x - 160}
                    y={BORDER_PLAZA_RECT.y - 160}
                    width={BORDER_PLAZA_RECT.w + 320}
                    height={BORDER_PLAZA_RECT.h + 320}
                    rx={120}
                    fill="#ef4444"
                    fillOpacity={0.55}
                    stroke="#facc15"
                    strokeWidth={60}
                  />
                  <text x={BORDER_PLAZA_RECT.x + BORDER_PLAZA_RECT.w / 2} y={BORDER_PLAZA_RECT.y + 1500} fill="#fef08a" fontSize={440} fontWeight={900} textAnchor="middle">
                    🛃 GRANICA
                  </text>
                  {/* Foreign Drop-off Hub Marker */}
                  <rect
                    x={BORDER_DROPOFF_COMPOUND_RECT.x - 120}
                    y={BORDER_DROPOFF_COMPOUND_RECT.y - 120}
                    width={BORDER_DROPOFF_COMPOUND_RECT.w + 240}
                    height={BORDER_DROPOFF_COMPOUND_RECT.h + 240}
                    rx={90}
                    fill="#10b981"
                    fillOpacity={0.65}
                    stroke="#ecfdf5"
                    strokeWidth={50}
                  />
                  {WORLD_TOLL_BOOTHS.map((tb) => (
                    <rect
                      key={tb.id}
                      x={tb.rect.x - 120}
                      y={tb.rect.y - 120}
                      width={tb.rect.w + 240}
                      height={tb.rect.h + 240}
                      rx={60}
                      fill="#f59e0b"
                      stroke="#fff"
                      strokeWidth={35}
                    />
                  ))}

                  {/* Off-City Race Track („Bursztyn Ring”) Circuit Silhouette */}
                  <g pointerEvents="none">
                    <polygon
                      points={RACE_TRACK_SAMPLES.map((p) => `${p.x},${p.y}`).join(' ')}
                      fill="none"
                      stroke="#dc2626"
                      strokeWidth={260}
                      strokeLinejoin="round"
                    />
                    <polygon
                      points={RACE_TRACK_SAMPLES.map((p) => `${p.x},${p.y}`).join(' ')}
                      fill="none"
                      stroke="#1e293b"
                      strokeWidth={170}
                      strokeLinejoin="round"
                    />
                    <rect
                      x={RACE_TRACK_PADDOCK_RECT.x}
                      y={RACE_TRACK_PADDOCK_RECT.y}
                      width={RACE_TRACK_PADDOCK_RECT.w}
                      height={RACE_TRACK_PADDOCK_RECT.h}
                      rx={80}
                      fill="#334155"
                      stroke="#f59e0b"
                      strokeWidth={45}
                    />
                    <text
                      x={RACE_TRACK_PADDOCK_RECT.x + RACE_TRACK_PADDOCK_RECT.w / 2}
                      y={RACE_TRACK_PADDOCK_RECT.y - 340}
                      fill="#fde047"
                      fontSize={360}
                      fontWeight={900}
                      textAnchor="middle"
                    >
                      🏎️ TOR WYŚCIGOWY „BURSZTYN RING”
                    </text>
                  </g>

                  {/* Signalized intersections (former roundabouts converted to traffic lights) */}
                  {FORMER_ROUNDABOUT_JUNCTIONS.map((jn) => (
                    <g key={jn.id}>
                      <rect
                        x={jn.x - jn.outerRadius * 0.8}
                        y={jn.y - jn.outerRadius * 0.8}
                        width={jn.outerRadius * 1.6}
                        height={jn.outerRadius * 1.6}
                        rx={28}
                        fill="#334155"
                        stroke="#22c55e"
                        strokeWidth={32}
                      />
                      <circle cx={jn.x} cy={jn.y - 48} r={24} fill="#ef4444" />
                      <circle cx={jn.x} cy={jn.y} r={24} fill="#facc15" />
                      <circle cx={jn.x} cy={jn.y + 48} r={24} fill="#22c55e" />
                    </g>
                  ))}

                  {/* PKP Closed-Loop Railway Track, 8 Stations & 4 Live Moving Trains */}
                  {showRailway && (
                    <g>
                      <polygon
                        points={RAILWAY_LOOP_WAYPOINTS.map((p) => `${p.x},${p.y}`).join(' ')}
                        fill="none"
                        stroke="#0f172a"
                        strokeWidth={220}
                        strokeLinejoin="round"
                      />
                      <polygon
                        points={RAILWAY_LOOP_WAYPOINTS.map((p) => `${p.x},${p.y}`).join(' ')}
                        fill="none"
                        stroke="#e2e8f0"
                        strokeWidth={110}
                        strokeDasharray="320 220"
                        strokeLinejoin="round"
                      />

                      {/* 8 PKP Station Markers */}
                      {RAILWAY_STATIONS.map((st) => (
                        <g key={st.id} pointerEvents="none">
                          <rect
                            x={st.trackStopPoint.x - 420}
                            y={st.trackStopPoint.y - 420}
                            width={840}
                            height={840}
                            rx={160}
                            fill="#1d4ed8"
                            stroke="#f8fafc"
                            strokeWidth={75}
                          />
                          <text
                            x={st.trackStopPoint.x}
                            y={st.trackStopPoint.y + 160}
                            fill="#ffffff"
                            fontSize={360}
                            fontWeight={900}
                            textAnchor="middle"
                          >
                            {st.code}
                          </text>
                        </g>
                      ))}

                      {/* 4 Live Animated Trains */}
                      {liveMapTrains.map((tr) => (
                        <g key={tr.spec.id} pointerEvents="none">
                          <circle
                            cx={tr.x}
                            cy={tr.y}
                            r={620 / Math.sqrt(mapZoom)}
                            fill={tr.status === 'at_station' ? 'rgba(52, 211, 153, 0.35)' : 'rgba(250, 204, 21, 0.32)'}
                          />
                          <circle
                            cx={tr.x}
                            cy={tr.y}
                            r={340 / Math.sqrt(mapZoom)}
                            fill={tr.spec.isPassenger ? '#facc15' : '#84cc16'}
                            stroke="#0f172a"
                            strokeWidth={70 / Math.sqrt(mapZoom)}
                          />
                          <text
                            x={tr.x}
                            y={tr.y - 480 / Math.sqrt(mapZoom)}
                            fill="#fef08a"
                            stroke="#0f172a"
                            strokeWidth={60 / Math.sqrt(mapZoom)}
                            paintOrder="stroke"
                            fontSize={440 / Math.sqrt(mapZoom)}
                            fontWeight={900}
                            textAnchor="middle"
                          >
                            🚆 {tr.spec.number}
                          </text>
                        </g>
                      ))}
                    </g>
                  )}

                  {/* Active GPS Route Polyline */}
                  {gpsRoutePoints.length > 0 && (
                    <polyline
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth={180}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={[
                        `${playerX},${playerY}`,
                        ...gpsRoutePoints.map((pt) => `${pt.x},${pt.y}`),
                      ].join(' ')}
                    />
                  )}

                  {/* Road Events (Roadworks & Breakdowns) */}
                  {showRoadEvents &&
                    WORLD_ROAD_EVENTS.map((ev) => (
                      <g key={ev.id}>
                        <circle
                          cx={ev.x}
                          cy={ev.y}
                          r={310}
                          fill="#f97316"
                          stroke="#fff"
                          strokeWidth={40}
                        />
                      </g>
                    ))}

                  {/* Speed Cameras (Fotoradary) */}
                  {showSpeedCams &&
                    WORLD_SPEED_CAMERAS.map((cam) => (
                      <g key={cam.id}>
                        <circle
                          cx={cam.x}
                          cy={cam.y}
                          r={330}
                          fill="#facc15"
                          stroke="#0f172a"
                          strokeWidth={50}
                        />
                      </g>
                    ))}

                  {/* Police Radar Checkpoints */}
                  {showPoliceRadars &&
                    WORLD_POLICE_RADAR_SPOTS.map((spot) => (
                      <g key={spot.id}>
                        <circle
                          cx={spot.carX}
                          cy={spot.carY}
                          r={350}
                          fill="#3b82f6"
                          stroke="#ef4444"
                          strokeWidth={55}
                        />
                      </g>
                    ))}

                  {/* Residential Buildings Outline Markers */}
                  {CITY_RESIDENTIAL_BUILDINGS.map((rb) => {
                    const isOwnedHere = Boolean(
                      save?.realEstate?.ownedPropertyIds?.some((pid) => rb.propertyIds.includes(pid))
                    );
                    const isCurrentHomeHere = activeHomeLayout.buildingId === rb.id;
                    return (
                      <rect
                        key={`res-map-${rb.id}`}
                        x={rb.rect.x}
                        y={rb.rect.y}
                        width={rb.rect.w}
                        height={rb.rect.h}
                        rx={40}
                        fill={isCurrentHomeHere ? '#10b981' : isOwnedHere ? '#38bdf8' : '#334155'}
                        stroke={isCurrentHomeHere ? '#ecfdf5' : isOwnedHere ? '#bae6fd' : '#64748b'}
                        strokeWidth={isCurrentHomeHere ? 65 : 30}
                      />
                    );
                  })}
                  <rect
                    x={parentsHomeLayout.bounds.x}
                    y={parentsHomeLayout.bounds.y}
                    width={parentsHomeLayout.bounds.w}
                    height={parentsHomeLayout.bounds.h}
                    rx={40}
                    fill="#f59e0b"
                    stroke="#fef3c7"
                    strokeWidth={50}
                  />

                  {/* Location Pins */}
                  {resolvedLocations.map((loc) => {
                    const isSelected = !displayedCustomDest && loc.id === activeDestinationId;
                    const isHomePin = loc.id === 'home';
                    const isParentsPin = loc.id === 'parents_home';
                    return (
                      <g
                        key={loc.id}
                        data-poi-pin="true"
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPendingCustomDest(null);
                          onSelectDestination(loc);
                        }}
                      >
                        <circle
                          cx={loc.carParkSpot.x}
                          cy={loc.carParkSpot.y}
                          r={isSelected ? 520 : isHomePin || isParentsPin ? 400 : 320}
                          fill={
                            isSelected
                              ? '#22c55e'
                              : isHomePin
                                ? '#10b981'
                                : isParentsPin
                                  ? '#f59e0b'
                                  : '#0f172a'
                          }
                          stroke={isSelected ? '#fef08a' : isHomePin ? '#ecfdf5' : '#38bdf8'}
                          strokeWidth={isSelected ? 95 : 55}
                        />
                      </g>
                    );
                  })}

                  {/* Active InPost Parcel Delivery Address Pins (visible only when employed with loaded parcels) */}
                  {showInPostParcels &&
                    inpostParcels.map((parcel, idx) => {
                      const zScale = Math.sqrt(mapZoom);
                      const isSelectedParcel =
                        Boolean(activeTargetPoint) &&
                        Math.hypot(activeTargetPoint!.x - parcel.x, activeTargetPoint!.y - parcel.y) < 35;
                      const showAddrLabel =
                        isSelectedParcel ||
                        hoveredInPostId === parcel.id ||
                        mapZoom >= 2.0 ||
                        inpostParcels.length <= 8;
                      const badgeW = 460 / zScale;
                      const badgeH = 340 / zScale;
                      return (
                        <g
                          key={parcel.id}
                          data-poi-pin="true"
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredInPostId(parcel.id)}
                          onMouseLeave={() => setHoveredInPostId((cur) => (cur === parcel.id ? null : cur))}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectParcelDestination(parcel, idx, false);
                          }}
                        >
                          <circle
                            cx={parcel.x}
                            cy={parcel.y}
                            r={(isSelectedParcel ? 820 : 560) / zScale}
                            fill={isSelectedParcel ? 'rgba(250, 204, 21, 0.34)' : 'rgba(250, 204, 21, 0.16)'}
                            stroke="#facc15"
                            strokeWidth={(isSelectedParcel ? 70 : 36) / zScale}
                          />
                          <rect
                            x={parcel.x - badgeW / 2}
                            y={parcel.y - badgeH / 2}
                            width={badgeW}
                            height={badgeH}
                            rx={85 / zScale}
                            fill="#facc15"
                            stroke={isSelectedParcel ? '#ffffff' : '#090d16'}
                            strokeWidth={(isSelectedParcel ? 85 : 55) / zScale}
                          />
                          <text
                            x={parcel.x}
                            y={parcel.y + 95 / zScale}
                            fill="#090d16"
                            fontSize={240 / zScale}
                            fontWeight={900}
                            textAnchor="middle"
                          >
                            #{idx + 1}
                          </text>
                          {showAddrLabel && (
                            <g pointerEvents="none">
                              <text
                                x={parcel.x}
                                y={parcel.y - 420 / zScale}
                                fill="#fef08a"
                                stroke="#090d16"
                                strokeWidth={110 / zScale}
                                paintOrder="stroke"
                                fontSize={310 / zScale}
                                fontWeight={900}
                                textAnchor="middle"
                              >
                                📦 #{idx + 1} · {parcel.locationLabel}
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    })}

                  {/* Active Uber Driver Ride Pin (pickup or dropoff) */}
                  {save?.uberDriver?.activeRide && (() => {
                    const ride = save.uberDriver.activeRide;
                    const isPickup = ride.stage === 'to_pickup';
                    const ux = isPickup ? ride.pickupX : ride.dropoffX;
                    const uy = isPickup ? ride.pickupY : ride.dropoffY;
                    const zScale = Math.sqrt(mapZoom);
                    const colorHex = isPickup ? '#38bdf8' : '#10b981';
                    const labelText = isPickup
                      ? `🙋 UBER Odbiór: ${ride.passengerName}`
                      : `🏁 UBER Cel: ${ride.dropoffName}`;
                    return (
                      <g
                        data-poi-pin="true"
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onSelectCustomDestination) {
                            onSelectCustomDestination({ x: ux, y: uy, label: labelText });
                          }
                        }}
                      >
                        <circle
                          cx={ux}
                          cy={uy}
                          r={880 / zScale}
                          fill={isPickup ? 'rgba(56, 189, 248, 0.28)' : 'rgba(16, 185, 129, 0.28)'}
                          stroke={colorHex}
                          strokeWidth={75 / zScale}
                        />
                        <circle
                          cx={ux}
                          cy={uy}
                          r={400 / zScale}
                          fill={colorHex}
                          stroke="#ffffff"
                          strokeWidth={85 / zScale}
                        />
                        <text
                          x={ux}
                          y={uy - 540 / zScale}
                          fill={isPickup ? '#bae6fd' : '#a7f3d0'}
                          stroke="#090d16"
                          strokeWidth={120 / zScale}
                          paintOrder="stroke"
                          fontSize={330 / zScale}
                          fontWeight={900}
                          textAnchor="middle"
                        >
                          {labelText}
                        </text>
                      </g>
                    );
                  })()}

                  {/* Custom Arbitrary Map Point Pin */}
                  {displayedCustomDest && (
                    <g pointerEvents="none">
                      <circle
                        cx={displayedCustomDest.x}
                        cy={displayedCustomDest.y}
                        r={860 / Math.sqrt(mapZoom)}
                        fill="rgba(34, 197, 94, 0.25)"
                        stroke="#22c55e"
                        strokeWidth={65 / Math.sqrt(mapZoom)}
                      />
                      <circle
                        cx={displayedCustomDest.x}
                        cy={displayedCustomDest.y}
                        r={420 / Math.sqrt(mapZoom)}
                        fill="#22c55e"
                        stroke="#ffffff"
                        strokeWidth={90 / Math.sqrt(mapZoom)}
                      />
                    </g>
                  )}

                  {/* Live Company Trucks (parked at base or active on routes) */}
                  {(companyLiveTrucks || []).map((trk) => {
                    const zScale = Math.sqrt(mapZoom);
                    const badgeCol =
                      trk.liveStatus === 'awaria'
                        ? '#ef4444'
                        : trk.liveStatus === 'w_trasie'
                          ? '#38bdf8'
                          : trk.liveStatus === 'powrot_do_bazy'
                            ? '#a855f7'
                            : '#f59e0b';
                    return (
                      <g
                        key={trk.truckUid}
                        data-poi-pin="true"
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onSelectCustomDestination) {
                            onSelectCustomDestination({
                              x: trk.x,
                              y: trk.y,
                              label: `🚛 ${trk.brand} (${trk.plateNumber}) — ${trk.statusLabel}`,
                            });
                          }
                        }}
                      >
                        <circle
                          cx={trk.x}
                          cy={trk.y}
                          r={680 / zScale}
                          fill={`${badgeCol}33`}
                          stroke={badgeCol}
                          strokeWidth={60 / zScale}
                        />
                        <circle
                          cx={trk.x}
                          cy={trk.y}
                          r={310 / zScale}
                          fill={badgeCol}
                          stroke="#ffffff"
                          strokeWidth={70 / zScale}
                        />
                        <text
                          x={trk.x}
                          y={trk.y - 440 / zScale}
                          fill="#f8fafc"
                          stroke="#090d16"
                          strokeWidth={110 / zScale}
                          paintOrder="stroke"
                          fontSize={260 / zScale}
                          fontWeight={900}
                          textAnchor="middle"
                        >
                          {`🚛 ${trk.plateNumber} · ${trk.statusLabel}`}
                        </text>
                      </g>
                    );
                  })}

                  {/* Player Position Marker */}
                  <g pointerEvents="none">
                    <circle
                      cx={playerX}
                      cy={playerY}
                      r={680 / Math.sqrt(mapZoom)}
                      fill="rgba(244, 63, 94, 0.28)"
                    />
                    <circle
                      cx={playerX}
                      cy={playerY}
                      r={360 / Math.sqrt(mapZoom)}
                      fill="#f43f5e"
                      stroke="#ffffff"
                      strokeWidth={80 / Math.sqrt(mapZoom)}
                    />
                  </g>
                </svg>

                {/* Map Zoom & Focus Controls (top-right inside map canvas) */}
                <div className="absolute top-2 right-2 z-10 flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={handleZoomIn}
                    title="Przybliż mapę"
                    className="w-9 h-9 rounded-lg border border-slate-700 bg-slate-950/90 hover:bg-slate-800 text-white text-base font-black shadow cursor-pointer"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={handleZoomOut}
                    title="Oddal mapę"
                    className="w-9 h-9 rounded-lg border border-slate-700 bg-slate-950/90 hover:bg-slate-800 text-white text-base font-black shadow cursor-pointer"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={handleFocusPlayer}
                    title="Wyśrodkuj na mojej pozycji"
                    className="w-9 h-9 rounded-lg border border-sky-500/50 bg-slate-950/90 hover:bg-slate-800 text-sky-300 text-sm font-black shadow cursor-pointer"
                  >
                    ◎
                  </button>
                  {mapZoom > 1 && (
                    <button
                      type="button"
                      onClick={handleResetView}
                      title="Pokaż całą mapę"
                      className="w-9 h-9 rounded-lg border border-slate-700 bg-slate-950/90 hover:bg-slate-800 text-slate-300 text-[10px] font-bold shadow cursor-pointer"
                    >
                      100%
                    </button>
                  )}
                </div>

                {/* Removable Legend Overlay on Full Map (can be removed via X or toggled via toolbar) */}
                {showLegend && (
                  <div className="absolute bottom-2 left-2 z-10 max-w-[240px] rounded-xl border border-slate-700/90 bg-slate-950/90 backdrop-blur-sm px-2.5 py-2 shadow-xl">
                    <div className="flex items-center justify-between gap-3 mb-1.5 pb-1 border-b border-slate-800">
                      <span className="text-[11px] font-black text-sky-300">Legenda mapy</span>
                      <button
                        type="button"
                        onClick={() => toggleLegend(false)}
                        aria-label="Usuń legendę z mapy"
                        title="Usuń legendę z mapy"
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-rose-600/80 text-slate-300 hover:text-white text-[10px] font-bold transition cursor-pointer"
                      >
                        ✕ Usuń
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-x-2.5 gap-y-1 text-[10px] text-slate-200">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500 border border-white shrink-0" />
                        <span>Ty</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border border-white shrink-0" />
                        <span>Cel GPS</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-3 h-1 rounded-full bg-sky-400 shrink-0" />
                        <span>Trasa</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 border border-emerald-100 shrink-0" />
                        <span>Dom</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 border border-slate-900 shrink-0" />
                        <span>Fotoradar</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500 border border-red-500 shrink-0" />
                        <span>Policja</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-orange-500 border border-white shrink-0" />
                        <span>Zdarzenie</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 border border-white shrink-0" />
                        <span>Bramki A1/A2</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-blue-700 border border-white shrink-0" />
                        <span>Dworce PKP</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 border border-slate-900 shrink-0" />
                        <span>Pociąg live</span>
                      </div>
                      {inpostParcels.length > 0 && (
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-xs bg-yellow-400 border border-slate-950 shrink-0" />
                          <span className="text-yellow-300 font-bold">Paczka InPost</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

              </div>
            </div>

            {/* Right Sidebar (Desktop) / Below Map (Mobile): Region Filters & Destination List */}
            <div className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-900/90 flex flex-col shrink-0 lg:min-h-0">
              <div className="p-2.5 border-b border-slate-800">
                <div className="text-xs font-black text-slate-300 mb-1.5">FILTRUJ REGION ŚWIATA (45×45 KM):</div>
                <div className="flex flex-wrap gap-1">
                  {[
                    ...(inpostParcels.length > 0
                      ? ([['inpost', `📦 Paczki (${inpostParcels.length})`]] as [RegionFilter, string][])
                      : []),
                    ['all', '🌍 Cały Region'],
                    ['main_city', '🏙️ Centrum'],
                    ['mountains', '🏔️ Góry Płn.'],
                    ['midlands', '🌉 Toruń & Śląsk'],
                    ['coast', '🌊 Bałtyk Płd.'],
                    ['east_city', '🌆 Bursztynowe'],
                    ['villages', '🌾 Wsie'],
                    ['industrial', '🏭 Przemysł'],
                    ['railways', '🚆 Dworce PKP'],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setRegionFilter(id as RegionFilter)}
                      className={`px-2 py-1 rounded text-[11px] font-bold transition cursor-pointer ${
                        regionFilter === id
                          ? id === 'inpost'
                            ? 'bg-yellow-400 text-slate-950'
                            : 'bg-sky-500 text-slate-950'
                          : id === 'inpost'
                            ? 'bg-yellow-400/20 border border-yellow-400/50 text-yellow-200 hover:bg-yellow-400/30'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
                {inpostParcels.length > 0 && (regionFilter === 'all' || regionFilter === 'inpost') && (
                  <div className="space-y-1.5 rounded-xl border border-yellow-400/45 bg-yellow-400/10 p-2">
                    <div className="flex items-center justify-between gap-2 px-0.5">
                      <span className="text-[11px] font-black text-yellow-300">
                        📦 ADRESY INPOST NA SAMOCHODZIE ({inpostParcels.length})
                      </span>
                      <span className="text-[10px] font-bold text-emerald-300">
                        +{inpostParcels.reduce((sum, p) => sum + p.payoutPln, 0)} zł
                      </span>
                    </div>
                    {onStartAutopilotExtraInPost && (
                      <button
                        type="button"
                        onClick={() => {
                          onStartAutopilotExtraInPost();
                          onClose();
                        }}
                        className={`w-full rounded-lg px-3 py-2 text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer shadow ${
                          isAutopilotExtraActive
                            ? 'bg-amber-300 text-slate-950 shadow-amber-400/30 animate-pulse'
                            : 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 hover:brightness-110'
                        }`}
                      >
                        <span>⚡</span>
                        <span>{isAutopilotExtraActive ? 'Autopilot EXTRA WŁĄCZONY' : '⚡ Włącz Autopilot EXTRA (automatyczny dowóz)'}</span>
                      </button>
                    )}
                    <div className="space-y-1.5">
                      {inpostParcels.map((parcel, idx) => {
                        const distPx = Math.hypot(parcel.x - playerX, parcel.y - playerY);
                        const approxKm = +(distPx / 1000).toFixed(1);
                        const approxMin = Math.max(1, Math.round(distPx / 115 / 60));
                        const isSelectedParcel =
                          Boolean(activeTargetPoint) &&
                          Math.hypot(activeTargetPoint!.x - parcel.x, activeTargetPoint!.y - parcel.y) < 35;

                        return (
                          <div
                            key={parcel.id}
                            className={`rounded-xl border p-2 transition space-y-1.5 ${
                              isSelectedParcel
                                ? 'border-yellow-300 bg-slate-950/90 shadow-md'
                                : 'border-yellow-400/30 bg-slate-950/65 hover:border-yellow-400/65'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-xs font-extrabold text-yellow-200 leading-snug">
                                  #{idx + 1} · {parcel.locationLabel}
                                </div>
                                <div className="text-[10px] text-slate-300 truncate">
                                  {parcel.code} · {parcel.recipientName} · {parcel.size}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="text-[11px] font-black text-emerald-300">
                                  +{parcel.payoutPln} zł
                                </div>
                                <div className="text-[10px] text-sky-300">
                                  {approxKm} km · ~{approxMin}m
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleSelectParcelDestination(parcel, idx, true)}
                                className="flex-1 rounded-lg border border-sky-400/50 bg-sky-500/15 hover:bg-sky-500/25 px-2 py-1 text-[10px] font-bold text-sky-200 cursor-pointer"
                              >
                                📍 Pokaż na mapie / GPS
                              </button>
                              {onStartAutopilotToDestination && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onStartAutopilotToDestination({
                                      id: 'custom',
                                      label: `📦 InPost #${idx + 1} · ${parcel.locationLabel}`,
                                      x: parcel.x,
                                      y: parcel.y,
                                      angle: 0,
                                    })
                                  }
                                  className="flex-1 rounded-lg bg-yellow-400 hover:bg-yellow-300 px-2 py-1 text-[10px] font-black text-slate-950 cursor-pointer"
                                >
                                  🤖 Jedź autopilotem
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {filteredLocations.map((loc) => {
                  const isActive = !displayedCustomDest && loc.id === activeDestinationId;
                  const distPx = Math.hypot(loc.carParkSpot.x - playerX, loc.carParkSpot.y - playerY);
                  const approxKm = +(distPx / 1000).toFixed(1);
                  const approxMin = Math.max(1, Math.round(distPx / 115 / 60));

                  return (
                    <div
                      key={loc.id}
                      className={`w-full rounded-xl border transition p-2 space-y-1.5 ${
                        isActive
                          ? 'bg-sky-500/20 border-sky-400 text-white'
                          : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 text-slate-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setPendingCustomDest(null);
                          onSelectDestination(loc);
                          onClose();
                        }}
                        className="w-full text-left flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate">
                            {loc.icon} {loc.name}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">{loc.shortName}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-[11px] font-black text-sky-300">{approxKm} km</div>
                          <div className="text-[10px] text-emerald-400">~{approxMin} min</div>
                        </div>
                      </button>
                      {onStartAutopilotToDestination && (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              setPendingCustomDest(null);
                              onStartAutopilotToDestination({
                                id: loc.id,
                                label: loc.name,
                                x: loc.carParkSpot.x,
                                y: loc.carParkSpot.y,
                                angle: loc.carParkSpot.angle,
                              });
                            }}
                            className="rounded-md border border-yellow-400/50 bg-yellow-400/15 hover:bg-yellow-400/30 px-2 py-0.5 text-[10px] font-bold text-yellow-200 cursor-pointer"
                          >
                            🤖 Autopilot
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
