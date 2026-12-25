import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  WORLD_X_MIN,
  WORLD_Y_MIN,
  WORLD_W,
  WORLD_H,
  MAIN_REGION_BOUNDS,
  MAIN_REGION_X_MIN,
  MAIN_REGION_X_MAX,
  MAIN_REGION_Y_MIN,
  MAIN_REGION_Y_MAX,
  GERMANY_REGION_BOUNDS,
  SLOVAKIA_REGION_BOUNDS,
  NEW_NORTH_LINK_RECTS,
  S11_CENTER_X,
  S17_CENTER_X,
  COAST_DW214_CENTER_Y,
  WORLD_KM_SPAN,
  worldPxToKm,
  MC_DX,
  MC_DY,
  DE_DX,
  NORTH_DY,
  SK_DX,
  SK_DY,
  SK_D1_Y_TOP,
  SEA_BEACH_Y_TOP,
  SEA_BEACH_Y_BOTTOM,
  SEA_WATER_Y_TOP,
  SEA_WATER_Y_BOTTOM,
  A2_FULL_Y_TOP,
  WORLD_SETTLEMENTS,
  FOREIGN_BORDER_CORRIDORS,
  WORLD_MOUNTAIN_MASSIFS,
  WORLD_RIVERS,
  WORLD_BRIDGES,
  WORLD_TOLL_BOOTHS,
  BORDER_PLAZA_RECT,
  BORDER_DROPOFF_COMPOUND_RECT,
  BORDER_HIGHWAY_RECT,
  WORLD_FIELDS,
  CITY_RESIDENTIAL_BUILDINGS,
  PARENTS_HOME_WORLD_LAYOUT,
  CITY_ROAD_RECTS,
  FORMER_ROUNDABOUT_JUNCTIONS,
  WORLD_ROUNDABOUTS,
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
  INTERCITY_BUS_STOPS,
  INTERCITY_TERMINALS,
  INTERCITY_LAYBYS,
  getAllLiveTrainSnapshots,
  type LiveLocationSpec,
  type LiveLocationId,
} from '../game/liveWorld';
import {
  FOREST_REST_AREAS,
  WALKABLE_HIGHWAY_FORESTS,
} from '../game/countrysideWorld';
import {
  RACE_TRACK_PADDOCK_RECT,
  RACE_TRACK_SAMPLES,
} from '../game/raceTrack';
import {
  normalizeInPostParcelCoords,
  type InPostParcelItem,
} from '../game/interactiveJobs';
import {
  MAP_CATEGORY_OPTIONS,
  addSavedMapPin,
  clearMapCategories,
  getAllCategoryMarkers,
  getMapPreferences,
  removeSavedMapPin,
  resetMinimapAppearance,
  subscribeMapPreferences,
  toggleMapCategory,
  updateMapPreferences,
  type MapCategoryFilterId,
  type MapCategoryMarker,
  type MapPreferencesState,
  type MinimapAnchor,
  type MinimapBgTheme,
} from '../game/mapPreferences';
import {
  Bookmark,
  Hand,
  Maximize2,
  Minimize2,
  RotateCcw,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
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
  onStartMinimapReposition?: () => void;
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
    badge: '🌊 Bałtyk (Północ · ~350 km)',
    x: MAIN_REGION_X_MIN + 1200,
    y: 4400 + NORTH_DY,
    w: MAIN_REGION_BOUNDS.w - 2400,
    h: 3400,
    color: 'rgba(14, 165, 233, 0.18)',
    travelHint: 'DW-544 / S11 / S17 → DW-214 / DW-216 (~350 km z Warszawy)',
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
    travelHint: 'Węzeł centralny PL (Bałtyk ~350 km · DE ~850 km · SK ~200 km)',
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
  if (y <= 8200 + NORTH_DY) return 'coast';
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
  if (x < MAIN_REGION_X_MIN) {
    if (x >= -7350 + DE_DX && x <= -450 + DE_DX && y >= 19250 && y <= 25000) return '🇩🇪 NIEMCY · Berlin (StVO · Umweltzone)';
    if (Math.hypot(x - (-7200 + DE_DX), y - 16200) < 1200) return '🇩🇪 NIEMCY · Lindendorf (StVO)';
    if (Math.hypot(x - (-6800 + DE_DX), y - 28400) < 1200) return '🇩🇪 NIEMCY · Grünwald (StVO)';
    if (x >= -6200 + DE_DX && x <= -2900 + DE_DX && y >= 31700 && y <= 37800) return '🇩🇪 NIEMCY · Tor Wyścigowy „Bursztyn Ring”';
    return '🇩🇪 NIEMCY (StVO · € · 0,5‰)';
  }
  if (y >= MAIN_REGION_Y_MAX) {
    const localSkX = x - SK_DX;
    const localSkY = y - SK_DY;
    if (localSkX >= 76450 && localSkX <= 83350 && localSkY >= 19250 && localSkY <= 25000) return '🇸🇰 SŁOWACJA · Bratysława (ZDP · 0,0‰)';
    if (Math.hypot(localSkX - 83000, localSkY - 15800) < 1200) return '🇸🇰 SŁOWACJA · Horná Dolina (ZDP)';
    if (Math.hypot(localSkX - 82800, localSkY - 28800) < 1200) return '🇸🇰 SŁOWACJA · Tatranská Ves (ZDP)';
    return '🇸🇰 SŁOWACJA (ZDP · € · eZnámka)';
  }
  for (const rz of REGION_ZONES) {
    if (x >= rz.x && x <= rz.x + rz.w && y >= rz.y && y <= rz.y + rz.h) {
      const cleanName = rz.badge.replace(/^[^\s]+\s*/, '');
      return `Punkt na mapie · ${cleanName}`;
    }
  }
  if (y <= 8200 + NORTH_DY) return 'Punkt na mapie · Bałtyk (Północ)';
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
  onStartMinimapReposition,
}) => {
  const [mapPrefs, setMapPrefs] = useState<MapPreferencesState>(() => getMapPreferences());
  useEffect(() => {
    const unsub = subscribeMapPreferences((next) => setMapPrefs(next));
    return unsub;
  }, []);

  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [isFullScreenMap, setIsFullScreenMap] = useState<boolean>(false);
  const [savePinDraftOpen, setSavePinDraftOpen] = useState<boolean>(false);
  const [savePinLabel, setSavePinLabel] = useState<string>('');
  const [showSpeedCams, setShowSpeedCams] = useState(true);
  const [showPoliceRadars] = useState(false);
  const [showRoadEvents] = useState(false);
  const [showRailway, setShowRailway] = useState(true);
  const [showIntercityBuses, setShowIntercityBuses] = useState(true);
  const [showForestRestAreas, setShowForestRestAreas] = useState(true);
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

  const totalWorldW = WORLD_W - WORLD_X_MIN;
  const totalWorldH = WORLD_H - WORLD_Y_MIN;
  const worldCenterX = (WORLD_X_MIN + WORLD_W) / 2;
  const worldCenterY = (WORLD_Y_MIN + WORLD_H) / 2;

  // Interactive zoom & pan state across Baltic Sea (North), Germany (West), Poland & Slovakia (South)
  const [mapZoom, setMapZoom] = useState<number>(3.2);
  const [viewCenter, setViewCenter] = useState<{ x: number; y: number }>({
    x: playerX,
    y: playerY,
  });
  const svgRef = useRef<SVGSVGElement | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{ initialDist: number; initialZoom: number } | null>(null);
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
      setSettingsOpen(false);
      setIsFullScreenMap(false);
      setSavePinDraftOpen(false);
      setSavePinLabel('');
      setViewCenter({ x: playerX, y: playerY });
      setMapZoom((z) => (z < 2.4 ? 3.2 : z));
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

  const allCategoryMarkers = useMemo(() => getAllCategoryMarkers(save), [save]);
  const selectedCategorySet = useMemo(
    () => new Set<MapCategoryFilterId>(mapPrefs.selectedCategories),
    [mapPrefs.selectedCategories]
  );

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const visibleCategoryMarkers = useMemo(() => {
    if (selectedCategorySet.size === 0 && !normalizedSearch) return [] as MapCategoryMarker[];
    return allCategoryMarkers.filter((m) => {
      const catOk = selectedCategorySet.size === 0 || selectedCategorySet.has(m.category);
      if (!catOk) return false;
      if (!normalizedSearch) return true;
      return `${m.label} ${m.subtitle || ''}`.toLowerCase().includes(normalizedSearch);
    });
  }, [allCategoryMarkers, selectedCategorySet, normalizedSearch]);

  const filteredLocations = useMemo(() => {
    if (regionFilter === 'inpost') return [];
    const base =
      selectedCategorySet.size > 0
        ? []
        : regionFilter === 'all'
          ? resolvedLocations
          : regionFilter === 'railways'
            ? resolvedLocations.filter((l) => l.id.startsWith('station_'))
            : resolvedLocations.filter((l) => classifyLocationRegion(l) === regionFilter);

    if (!normalizedSearch) return base;
    return base.filter((l) =>
      `${l.name} ${l.shortName}`.toLowerCase().includes(normalizedSearch)
    );
  }, [regionFilter, resolvedLocations, selectedCategorySet, normalizedSearch]);

  const filteredSavedPins = useMemo(() => {
    if (!normalizedSearch) return mapPrefs.savedPins;
    return mapPrefs.savedPins.filter((p) => p.label.toLowerCase().includes(normalizedSearch));
  }, [mapPrefs.savedPins, normalizedSearch]);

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
    const z = Math.max(1, Math.min(28, mapZoom));
    const baseSquareSpan = Math.max(totalWorldW, totalWorldH);
    const vw = baseSquareSpan / z;
    const vh = baseSquareSpan / z;
    const minCx = WORLD_X_MIN + vw / 2;
    const maxCx = WORLD_W - vw / 2;
    const minCy = WORLD_Y_MIN + vh / 2;
    const maxCy = WORLD_H - vh / 2;
    const cx = vw >= totalWorldW ? worldCenterX : Math.max(minCx, Math.min(maxCx, viewCenter.x));
    const cy = vh >= totalWorldH ? worldCenterY : Math.max(minCy, Math.min(maxCy, viewCenter.y));
    return {
      x: cx - vw / 2,
      y: cy - vh / 2,
      w: vw,
      h: vh,
    };
  }, [mapZoom, viewCenter, totalWorldW, totalWorldH, worldCenterX, worldCenterY]);

  const clientToWorld = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const worldPt = pt.matrixTransform(ctm.inverse());
    const clampedX = Math.max(WORLD_X_MIN + 80, Math.min(WORLD_W - 80, Math.round(worldPt.x)));
    const clampedY = Math.max(SEA_WATER_Y_BOTTOM + 60, Math.min(WORLD_H - 100, Math.round(worldPt.y)));
    return { x: clampedX, y: clampedY };
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values()) as { x: number; y: number }[];
      pinchRef.current = {
        initialDist: Math.max(20, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
        initialZoom: mapZoom,
      };
      dragRef.current = null;
      return;
    }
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
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (activePointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(activePointersRef.current.values()) as { x: number; y: number }[];
      const dist = Math.max(20, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const scale = dist / pinchRef.current.initialDist;
      const nextZoom = Math.max(1, Math.min(28, +(pinchRef.current.initialZoom * scale).toFixed(2)));
      setMapZoom(nextZoom);
      return;
    }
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
        x: Math.max(WORLD_X_MIN, Math.min(WORLD_W, nextX)),
        y: Math.max(WORLD_Y_MIN, Math.min(WORLD_H, nextY)),
      });
    }
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchRef.current = null;
    }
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
    if (!isFullScreenMap) {
      // Allow immediate inline pin save or open fullscreen via badge
    }
  };

  const handleSvgWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.25 : 1 / 1.25;
    setMapZoom((z) => Math.max(1, Math.min(28, +(z * factor).toFixed(2))));
  };

  const handleZoomIn = () => {
    setMapZoom((z) => {
      const next = Math.min(28, +(z * 1.65).toFixed(2));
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
        setViewCenter({ x: worldCenterX, y: worldCenterY });
        return 1;
      }
      return next;
    });
  };

  const handleFocusPlayer = () => {
    setViewCenter({ x: playerX, y: playerY });
    setMapZoom((z) => (z < 6 ? 8 : z));
  };

  const handleFocusCountry = (country: 'pl' | 'de' | 'sk' | 'all') => {
    if (country === 'all') {
      setMapZoom(1);
      setViewCenter({ x: worldCenterX, y: worldCenterY });
      return;
    }
    if (country === 'pl') {
      setViewCenter({ x: (MAIN_REGION_X_MIN + MAIN_REGION_X_MAX) / 2, y: MC_DY + 2000 });
      setMapZoom(3.8);
      return;
    }
    if (country === 'de') {
      setViewCenter({ x: -3800 + DE_DX, y: 22000 });
      setMapZoom(4.2);
      return;
    }
    setViewCenter({ x: 79900 + SK_DX, y: 22100 + SK_DY });
    setMapZoom(4.2);
  };

  const handleResetView = () => {
    setMapZoom(1);
    setViewCenter({ x: worldCenterX, y: worldCenterY });
  };

  const handleSaveCurrentTargetPin = () => {
    const pt = activeTargetPoint ?? { x: playerX, y: playerY, label: 'Moja pozycja' };
    const finalLabel = savePinLabel.trim() || pt.label;
    addSavedMapPin(finalLabel, pt.x, pt.y);
    setSavePinLabel('');
    setSavePinDraftOpen(false);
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
      <div className="relative flex flex-col w-full max-w-[1400px] h-[96vh] rounded-2xl border border-sky-500/40 bg-slate-900/95 shadow-2xl overflow-hidden text-slate-100">
        {/* Top Header (compact on mobile so the map gets maximum screen height) */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 px-2.5 py-2 sm:px-3.5 sm:py-2.5 border-b border-slate-800 bg-slate-950/85 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-base sm:text-lg shrink-0">🗺️</span>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-base font-black tracking-wide text-sky-300 truncate">
                NAWIGACJA GPS & MAPA ({WORLD_KM_SPAN} KM)
              </h2>
              <p className="hidden sm:block text-[11px] text-slate-400 truncate">
                ↑ 🌊 Bałtyk (Północ) · ← 🇩🇪 NIEMCY (Berlin StVO) · Warszawa · Góry · ↓ 🇸🇰 SŁOWACJA (Bratysława ZDP · eZnámka)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('map');
                setSettingsOpen(false);
              }}
              className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                activeTab === 'map' && !settingsOpen
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              🧭 Mapa
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('fines');
                setSettingsOpen(false);
              }}
              className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                activeTab === 'fines' && !settingsOpen
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              📸 Mandaty ({totalFinesCount})
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen((o) => !o)}
              aria-label="Ustawienia mini mapki"
              title="Ustawienia dodatkowe mini mapki"
              className={`inline-flex items-center justify-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                settingsOpen
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ustawienia</span>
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

        {/* Minimap Settings Drawer */}
        {settingsOpen && (
          <div className="shrink-0 border-b border-emerald-500/30 bg-slate-950/95 px-3 py-3 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-black text-emerald-300">
                <Settings className="w-4 h-4" />
                <span>Ustawienia mini mapki w scenerii</span>
              </div>
              <div className="flex items-center gap-2">
                {onStartMinimapReposition && (
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      onStartMinimapReposition();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-3 py-1.5 text-[11px] font-black text-slate-950 cursor-pointer transition"
                  >
                    <Hand className="w-3.5 h-3.5" />
                    Przesuwaj palcem po scenerii
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => resetMinimapAppearance()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Domyślne
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Position anchor */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 space-y-2">
                <div className="text-[11px] font-bold text-slate-300">Pozycja mini mapki</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['top-left', 'Lewy górny'],
                      ['top-right', 'Prawy górny'],
                      ['bottom-left', 'Lewy dolny'],
                      ['bottom-right', 'Prawy dolny'],
                    ] as [MinimapAnchor, string][]
                  ).map(([anchorId, label]) => (
                    <button
                      key={anchorId}
                      type="button"
                      onClick={() => updateMapPreferences({ anchor: anchorId })}
                      className={`rounded-lg px-2 py-1.5 text-[11px] font-bold border transition cursor-pointer ${
                        mapPrefs.anchor === anchorId
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {mapPrefs.anchor === 'custom' && (
                  <div className="text-[10px] text-emerald-300 font-semibold">
                    Własna pozycja ({Math.round(mapPrefs.customXPct)}% × {Math.round(mapPrefs.customYPct)}%)
                  </div>
                )}
              </div>

              {/* Size Width x Height */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                  <span>Rozmiar (Szer. × Wys.)</span>
                  <span className="font-mono tabular-nums text-sky-300">
                    {mapPrefs.widthPx} × {mapPrefs.heightPx} px
                  </span>
                </div>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Szerokość</span>
                    <span className="font-mono tabular-nums">{mapPrefs.widthPx} px</span>
                  </div>
                  <input
                    type="range"
                    min={72}
                    max={240}
                    step={2}
                    value={mapPrefs.widthPx}
                    onChange={(e) => updateMapPreferences({ widthPx: Number(e.target.value) })}
                    className="w-full accent-emerald-400"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Wysokość</span>
                    <span className="font-mono tabular-nums">{mapPrefs.heightPx} px</span>
                  </div>
                  <input
                    type="range"
                    min={72}
                    max={220}
                    step={2}
                    value={mapPrefs.heightPx}
                    onChange={(e) => updateMapPreferences({ heightPx: Number(e.target.value) })}
                    className="w-full accent-sky-400"
                  />
                </label>
              </div>

              {/* Background Theme & Opacity */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 space-y-2">
                <div className="text-[11px] font-bold text-slate-300">Tło i przezroczystość</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['dark', 'Ciemne'],
                      ['gray', 'Szare'],
                      ['light', 'Białe'],
                      ['transparent', 'Bez tła'],
                    ] as [MinimapBgTheme, string][]
                  ).map(([themeId, label]) => (
                    <button
                      key={themeId}
                      type="button"
                      onClick={() => updateMapPreferences({ bgTheme: themeId })}
                      className={`rounded-lg px-2 py-1.5 text-[11px] font-bold border transition cursor-pointer ${
                        mapPrefs.bgTheme === themeId
                          ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                          : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Przezroczystość tła</span>
                    <span className="font-mono tabular-nums">{mapPrefs.bgOpacityPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    disabled={mapPrefs.bgTheme === 'transparent'}
                    value={mapPrefs.bgTheme === 'transparent' ? 0 : mapPrefs.bgOpacityPct}
                    onChange={(e) => updateMapPreferences({ bgOpacityPct: Number(e.target.value) })}
                    className="w-full accent-sky-400 disabled:opacity-40"
                  />
                </label>
              </div>
            </div>

            {/* Street Names Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  updateMapPreferences({
                    showStreetNamesOnMinimap: !mapPrefs.showStreetNamesOnMinimap,
                  })
                }
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[11px] font-bold transition cursor-pointer ${
                  mapPrefs.showStreetNamesOnMinimap
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                <span>🛣️ Nazwy ulic na mini mapce</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-black ${
                    mapPrefs.showStreetNamesOnMinimap
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {mapPrefs.showStreetNamesOnMinimap ? 'WŁ' : 'WYŁ'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  updateMapPreferences({
                    showStreetNamesInScene: !mapPrefs.showStreetNamesInScene,
                  })
                }
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[11px] font-bold transition cursor-pointer ${
                  mapPrefs.showStreetNamesInScene
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                <span>📍 Nazwy ulic w scenerii</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-black ${
                    mapPrefs.showStreetNamesInScene
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {mapPrefs.showStreetNamesInScene ? 'WŁ' : 'WYŁ'}
                </span>
              </button>
            </div>
          </div>
        )}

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
                    onClick={() => setShowRailway((v) => !v)}
                    className={`px-2 py-1 rounded text-[11px] font-bold border transition whitespace-nowrap cursor-pointer ${
                      showRailway
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    🚆 Kolej PKP ({RAILWAY_STATIONS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowIntercityBuses((v) => !v)}
                    className={`px-2 py-1 rounded text-[11px] font-bold border transition whitespace-nowrap cursor-pointer ${
                      showIntercityBuses
                        ? 'bg-lime-500/20 border-lime-400 text-lime-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    🚌 Dworce & Zatoczki ({INTERCITY_BUS_STOPS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowForestRestAreas((v) => !v)}
                    className={`px-2 py-1 rounded text-[11px] font-bold border transition whitespace-nowrap cursor-pointer ${
                      showForestRestAreas
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    🌲 Zajazdy Leśne ({FOREST_REST_AREAS.length})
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
                  <button
                    type="button"
                    onClick={() => setIsFullScreenMap(true)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold border border-emerald-400/60 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 whitespace-nowrap cursor-pointer"
                  >
                    <Maximize2 className="w-3 h-3" />
                    Pełny ekran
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
                    <div className="flex flex-wrap items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setSavePinLabel(activeTargetPoint.label);
                          setSavePinDraftOpen((v) => !v);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/45 text-rose-200 text-[10px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        <Bookmark className="w-3 h-3" />
                        Zapisz pinezkę
                      </button>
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
                          🤖 Autopilot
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
                          setSavePinDraftOpen(false);
                          onClearDestination();
                        }}
                        className="px-2 py-0.5 rounded bg-rose-500/30 hover:bg-rose-500/50 text-rose-200 text-[10px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        Usuń
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-slate-400">
                      Dotknij mapę, aby zaznaczyć cel lub powiększyć na cały ekran
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSavePinLabel('Moja pozycja');
                        setSavePinDraftOpen((v) => !v);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-rose-400/45 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-[10px] font-bold cursor-pointer"
                    >
                      <Bookmark className="w-3 h-3" />
                      Zapisz moją pozycję
                    </button>
                  </div>
                )}
              </div>

              {/* Inline Save Pin form (no window.prompt) */}
              {savePinDraftOpen && (
                <div className="mb-2 flex items-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-950/35 px-2.5 py-1.5">
                  <Bookmark className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                  <input
                    type="text"
                    value={savePinLabel}
                    onChange={(e) => setSavePinLabel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveCurrentTargetPin();
                    }}
                    placeholder="Nazwa pinezki..."
                    className="flex-1 min-w-0 rounded bg-slate-950/90 border border-slate-700 px-2 py-1 text-[11px] text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-400"
                  />
                  <button
                    type="button"
                    onClick={handleSaveCurrentTargetPin}
                    className="rounded bg-emerald-500 hover:bg-emerald-400 px-2.5 py-1 text-[11px] font-black text-slate-950 cursor-pointer shrink-0"
                  >
                    Zapisz
                  </button>
                  <button
                    type="button"
                    onClick={() => setSavePinDraftOpen(false)}
                    className="rounded bg-slate-800 hover:bg-slate-700 p-1 text-slate-300 cursor-pointer shrink-0"
                    aria-label="Anuluj"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Enlarged 1000x1000 SVG Full World Map View (leaves empty space if map is smaller) */}
              <div
                className={
                  isFullScreenMap
                    ? 'fixed inset-0 z-[150] bg-[#080e17] overflow-hidden'
                    : 'relative w-full h-[64vh] min-h-[420px] sm:h-[70vh] sm:min-h-[520px] lg:h-auto lg:min-h-0 lg:flex-1 rounded-xl border border-slate-800 bg-[#080e17] overflow-hidden'
                }
              >
                <div className="w-full h-full overflow-auto flex items-start justify-start xl:items-center xl:justify-center bg-[#080e17]">
                <svg
                  ref={svgRef}
                  width={1000}
                  height={1000}
                  viewBox={`${viewBoxParams.x} ${viewBoxParams.y} ${viewBoxParams.w} ${viewBoxParams.h}`}
                  preserveAspectRatio="xMidYMid meet"
                  onPointerDown={handleSvgPointerDown}
                  onPointerMove={handleSvgPointerMove}
                  onPointerUp={handleSvgPointerUp}
                  onWheel={handleSvgWheel}
                  onPointerCancel={(e) => {
                    activePointersRef.current.delete(e.pointerId);
                    pinchRef.current = null;
                    dragRef.current = null;
                  }}
                  className={`w-[1000px] h-[1000px] min-w-[1000px] min-h-[1000px] shrink-0 block bg-[#080e17] touch-none ${mapZoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'}`}
                >
                  {/* Open backdrop across Baltic Sea (North), Germany (West), Poland & Slovakia (South) */}
                  <rect x={WORLD_X_MIN} y={WORLD_Y_MIN} width={totalWorldW} height={totalWorldH} fill="#080e17" />

                  {/* Expanded Germany Baseplate (x: -12000..8000, y: 0..46000) */}
                  <rect
                    x={GERMANY_REGION_BOUNDS.x}
                    y={GERMANY_REGION_BOUNDS.y}
                    width={GERMANY_REGION_BOUNDS.w}
                    height={GERMANY_REGION_BOUNDS.h}
                    fill="#163327"
                    stroke="#334155"
                    strokeWidth={120}
                  />

                  {/* Expanded Slovakia Baseplate (SOUTH of Poland: x: 8000..68000, y: 46000..66000) */}
                  <rect
                    x={SLOVAKIA_REGION_BOUNDS.x}
                    y={SLOVAKIA_REGION_BOUNDS.y}
                    width={SLOVAKIA_REGION_BOUNDS.w}
                    height={SLOVAKIA_REGION_BOUNDS.h}
                    fill="#1a3324"
                    stroke="#334155"
                    strokeWidth={120}
                  />

                  {/* Expanded Berlin (DE) & Bratysława (SK) Metropolitan Zone Highlights */}
                  <rect
                    x={-7350 + DE_DX}
                    y={19250}
                    width={6900}
                    height={5750}
                    rx={260}
                    fill="rgba(250, 204, 21, 0.14)"
                    stroke="#facc15"
                    strokeWidth={260}
                    strokeDasharray="650 380"
                  />
                  <rect
                    x={76450 + SK_DX}
                    y={19250 + SK_DY}
                    width={6900}
                    height={5750}
                    rx={260}
                    fill="rgba(56, 189, 248, 0.14)"
                    stroke="#38bdf8"
                    strokeWidth={260}
                    strokeDasharray="650 380"
                  />

                  {/* Main Polish Region Baseplate (North Baltic ~350 km to South border) */}
                  <rect
                    x={MAIN_REGION_X_MIN}
                    y={MAIN_REGION_Y_MIN}
                    width={MAIN_REGION_BOUNDS.w}
                    height={MAIN_REGION_Y_MAX - MAIN_REGION_Y_MIN}
                    fill="#16301f"
                    stroke="#334155"
                    strokeWidth={260}
                  />

                  {/* West (NIEMCY) & South (SŁOWACJA) dashed country borders */}
                  <line
                    x1={MAIN_REGION_X_MIN}
                    y1={MAIN_REGION_Y_MIN}
                    x2={MAIN_REGION_X_MIN}
                    y2={MAIN_REGION_Y_MAX}
                    stroke="#facc15"
                    strokeWidth={420}
                    strokeDasharray="2400 1500"
                  />
                  <line
                    x1={MAIN_REGION_X_MIN}
                    y1={MAIN_REGION_Y_MAX}
                    x2={MAIN_REGION_X_MAX}
                    y2={MAIN_REGION_Y_MAX}
                    stroke="#facc15"
                    strokeWidth={420}
                    strokeDasharray="2400 1500"
                  />

                  {/* Open Baltic Sea strictly NORTH above Poland + sandy shoreline */}
                  <rect
                    x={MAIN_REGION_X_MIN}
                    y={SEA_BEACH_Y_TOP}
                    width={MAIN_REGION_BOUNDS.w}
                    height={SEA_BEACH_Y_BOTTOM - SEA_BEACH_Y_TOP}
                    fill="#fde047"
                    fillOpacity={0.5}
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
                    y={(SEA_WATER_Y_TOP + SEA_WATER_Y_BOTTOM) / 2 + 1200}
                    fill="#e0f2fe"
                    fontSize={5200}
                    fontWeight={900}
                    textAnchor="middle"
                  >
                    MORZE BAŁTYCKIE
                  </text>
                  <text
                    x={MAIN_REGION_X_MIN + MAIN_REGION_BOUNDS.w / 2}
                    y={(SEA_WATER_Y_TOP + SEA_WATER_Y_BOTTOM) / 2 + 5200}
                    fill="#bae6fd"
                    fontSize={2600}
                    fontWeight={800}
                    textAnchor="middle"
                  >
                    BAŁTYK ~350 KM · NIEMCY ~850 KM · SŁOWACJA ~200 KM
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
                        x={MAIN_REGION_X_MIN + MAIN_REGION_BOUNDS.w / 2}
                        y={rv.rect.y + rv.rect.h / 2 + 240}
                        fill="#e0f2fe"
                        fontSize={1200}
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

                  {/* Walkable Forests (Lasy Państwowe + Lasy przy autostradach) */}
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
                  {WALKABLE_HIGHWAY_FORESTS.map((wf) => (
                    <rect
                      key={`hw-forest-${wf.id}`}
                      x={wf.rect.x}
                      y={wf.rect.y}
                      width={wf.rect.w}
                      height={wf.rect.h}
                      rx={60}
                      fill="#166534"
                      stroke="#4ade80"
                      strokeWidth={18}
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

                  {/* Active Highway Corridor Ribbons: A2 (DE-PL ~850 km), S11/S17 North (~350 km), D1 (SK ~200 km) & Yellow DW-544 */}
                  <rect x={-11600 + DE_DX} y={A2_FULL_Y_TOP - 750} width={MAIN_REGION_X_MAX - (-11600 + DE_DX)} height={1850} fill="#dc2626" fillOpacity={0.68} />
                  <rect x={BORDER_HIGHWAY_RECT.x} y={SK_D1_Y_TOP - 750} width={BORDER_HIGHWAY_RECT.w} height={1850} fill="#2563eb" fillOpacity={0.72} />
                  <rect x={S11_CENTER_X - 650} y={COAST_DW214_CENTER_Y} width={1300} height={SK_D1_Y_TOP - COAST_DW214_CENTER_Y} fill="#94a3b8" fillOpacity={0.55} />
                  <rect x={S17_CENTER_X - 650} y={COAST_DW214_CENTER_Y} width={1300} height={SK_D1_Y_TOP - COAST_DW214_CENTER_Y} fill="#94a3b8" fillOpacity={0.55} />
                  {NEW_NORTH_LINK_RECTS.map((r, i) => (
                    <rect
                      key={`dw544-ribbon-${i}`}
                      x={r.x - 450}
                      y={r.y - 450}
                      width={r.w + 900}
                      height={r.h + 900}
                      rx={180}
                      fill="#facc15"
                      fillOpacity={0.85}
                    />
                  ))}

                  {/* Route Badges & Distance Markers from Warszawa */}
                  {[
                    { x: -112000, y: A2_FULL_Y_TOP + 160, label: 'A2 · ~850 km', bg: '#dc2626', w: 32000, fs: 4200 },
                    { x: 24500, y: A2_FULL_Y_TOP + 160, label: 'A2', bg: '#dc2626', w: 9200, fs: 4200 },
                    { x: 59000, y: A2_FULL_Y_TOP + 160, label: 'A2', bg: '#dc2626', w: 9200, fs: 4200 },
                    { x: 23200, y: 25060, label: 'S8', bg: '#ca8a04', w: 9200, fs: 4200 },
                    { x: 30560, y: -38000, label: 'DW544 · ~350 km', bg: '#eab308', w: 36000, fs: 4000 },
                    { x: 15800, y: 63000, label: 'S11 · ~200 km', bg: '#1d4ed8', w: 32000, fs: 4000 },
                    { x: 48500, y: SK_D1_Y_TOP + 160, label: 'D1', bg: '#1d4ed8', w: 9200, fs: 4200 },
                  ].map((b, i) => (
                    <g key={`badge-${i}`} pointerEvents="none">
                      <rect
                        x={b.x - b.w / 2}
                        y={b.y - 3100}
                        width={b.w}
                        height={6200}
                        rx={1200}
                        fill={b.bg}
                        stroke="#ffffff"
                        strokeWidth={450}
                      />
                      <text x={b.x} y={b.y + 1450} fill={b.label.startsWith('DW544') ? '#0f172a' : '#ffffff'} fontSize={b.fs} fontWeight={900} textAnchor="middle">
                        {b.label}
                      </text>
                    </g>
                  ))}

                  {/* Foreign Exit & Country Labels */}
                  {FOREIGN_BORDER_CORRIDORS.map((fc) => (
                    <g key={fc.id} pointerEvents="none">
                      <text
                        x={fc.side === 'west' ? -30000 : 38000}
                        y={fc.side === 'west' ? fc.rect.y - 3800 : MAIN_REGION_Y_MAX + 5200}
                        fill="#fde047"
                        fontSize={3800}
                        fontWeight={900}
                        textAnchor="middle"
                      >
                        {fc.side === 'west' ? `← ${fc.roadCode} NIEMCY (~850 km)` : `↓ ${fc.roadCode} SŁOWACJA (~200 km)`}
                      </text>
                    </g>
                  ))}
                  <text x={-110000} y={-22000} fill="#facc15" fontSize={10500} fontWeight={900} textAnchor="middle" pointerEvents="none">
                    ← NIEMCY
                  </text>
                  <text x={21000} y={66000} fill="#facc15" fontSize={7800} fontWeight={900} textAnchor="middle" pointerEvents="none">
                    ↓ SŁOWACJA
                  </text>
                  <text x={57000} y={66000} fill="#facc15" fontSize={7800} fontWeight={900} textAnchor="middle" pointerEvents="none">
                    ↓ SŁOWACJA
                  </text>

                  {/* Unified Settlement Labels (Warszawa + regional cities + DE/SK hubs) */}
                  {WORLD_SETTLEMENTS.map((st) => (
                    <g key={st.id} pointerEvents="none">
                      <circle
                        cx={st.x}
                        cy={st.y}
                        r={st.kind === 'capital' ? 2800 : st.kind === 'city' ? 1900 : 1200}
                        fill={st.kind === 'capital' ? '#0f172a' : st.kind === 'city' ? '#1e293b' : '#14532d'}
                        stroke="#ffffff"
                        strokeWidth={st.kind === 'capital' ? 560 : 380}
                      />
                      <text
                        x={st.x}
                        y={st.y - (st.kind === 'capital' ? 4200 : 3000)}
                        fill="#ffffff"
                        stroke="#020617"
                        strokeWidth={800}
                        paintOrder="stroke"
                        fontSize={st.kind === 'capital' ? 5400 : st.kind === 'city' ? 3800 : 2800}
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
                      🏎️ TOR WYŚCIGOWY „BURSZTYN RING” (NIEMCY)
                    </text>
                  </g>

                  {/* Signalized intersections (flat crossroads converted to traffic lights) */}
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

                  {/* Operational Roundabouts (C-12 + A-7) */}
                  {WORLD_ROUNDABOUTS.map((rbt) => (
                    <g key={rbt.id}>
                      <circle
                        cx={rbt.x}
                        cy={rbt.y}
                        r={rbt.outerRadius * 1.25}
                        fill="#334155"
                        stroke="#38bdf8"
                        strokeWidth={28}
                      />
                      <circle
                        cx={rbt.x}
                        cy={rbt.y}
                        r={rbt.islandRadius * 1.15}
                        fill="#15803d"
                        stroke="#e2e8f0"
                        strokeWidth={18}
                      />
                      <circle cx={rbt.x} cy={rbt.y} r={26} fill="#1d4ed8" />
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

                  {/* City Bus Terminals & Polish 2–15 km Roadside Layby Stops */}
                  {showIntercityBuses && (
                    <g pointerEvents="none">
                      {INTERCITY_LAYBYS.map((layby) => (
                        <g key={layby.id}>
                          <circle
                            cx={layby.shelterPos.x}
                            cy={layby.shelterPos.y}
                            r={230 / Math.sqrt(mapZoom)}
                            fill="#10b981"
                            stroke="#0f172a"
                            strokeWidth={45 / Math.sqrt(mapZoom)}
                          />
                          {mapZoom >= 2.1 && (
                            <text
                              x={layby.shelterPos.x}
                              y={layby.shelterPos.y - 290 / Math.sqrt(mapZoom)}
                              fill="#bef264"
                              stroke="#0f172a"
                              strokeWidth={50 / Math.sqrt(mapZoom)}
                              paintOrder="stroke"
                              fontSize={310 / Math.sqrt(mapZoom)}
                              fontWeight={900}
                              textAnchor="middle"
                            >
                              #{layby.stopNumber}
                            </text>
                          )}
                        </g>
                      ))}
                      {INTERCITY_TERMINALS.map((term) => (
                        <g key={term.id}>
                          <rect
                            x={term.shelterPos.x - 420 / Math.sqrt(mapZoom)}
                            y={term.shelterPos.y - 420 / Math.sqrt(mapZoom)}
                            width={840 / Math.sqrt(mapZoom)}
                            height={840 / Math.sqrt(mapZoom)}
                            rx={150 / Math.sqrt(mapZoom)}
                            fill={term.country === 'PL' ? '#0284c7' : '#65a30d'}
                            stroke="#f8fafc"
                            strokeWidth={65 / Math.sqrt(mapZoom)}
                          />
                          <text
                            x={term.shelterPos.x}
                            y={term.shelterPos.y + 130 / Math.sqrt(mapZoom)}
                            fill="#ffffff"
                            fontSize={310 / Math.sqrt(mapZoom)}
                            fontWeight={900}
                            textAnchor="middle"
                          >
                            #{term.stopNumber}
                          </text>
                        </g>
                      ))}
                    </g>
                  )}

                  {/* Forest Rest Areas & Parking Lots (Zajazdy leśne i parkingi leśne) */}
                  {showForestRestAreas && (
                    <g>
                      {FOREST_REST_AREAS.map((fra) => {
                        const cx = fra.parkSpot.x;
                        const cy = fra.parkSpot.y;
                        const isZajazd = fra.kind === 'zajazd_lesny';
                        return (
                          <g
                            key={fra.id}
                            className="cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPendingCustomDest({
                                x: Math.round(cx),
                                y: Math.round(cy),
                                label: fra.name,
                              });
                            }}
                          >
                            <rect
                              x={cx - 210 / Math.sqrt(mapZoom)}
                              y={cy - 210 / Math.sqrt(mapZoom)}
                              width={420 / Math.sqrt(mapZoom)}
                              height={420 / Math.sqrt(mapZoom)}
                              rx={85 / Math.sqrt(mapZoom)}
                              fill={isZajazd ? '#b45309' : '#15803d'}
                              stroke="#ecfdf5"
                              strokeWidth={45 / Math.sqrt(mapZoom)}
                            />
                            <text
                              x={cx}
                              y={cy + 95 / Math.sqrt(mapZoom)}
                              fill="#ffffff"
                              fontSize={250 / Math.sqrt(mapZoom)}
                              fontWeight={900}
                              textAnchor="middle"
                            >
                              {isZajazd ? 'P' : 'P'}
                            </text>
                            {mapZoom >= 1.8 && (
                              <text
                                x={cx}
                                y={cy - 280 / Math.sqrt(mapZoom)}
                                fill={isZajazd ? '#fde68a' : '#86efac'}
                                stroke="#0f172a"
                                strokeWidth={48 / Math.sqrt(mapZoom)}
                                paintOrder="stroke"
                                fontSize={260 / Math.sqrt(mapZoom)}
                                fontWeight={800}
                                textAnchor="middle"
                              >
                                {isZajazd ? '🪵' : '🌲'} {fra.name}
                              </text>
                            )}
                          </g>
                        );
                      })}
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

                  {/* Multi-select Filtered Category Markers */}
                  {visibleCategoryMarkers.map((m) => {
                    const zScale = Math.sqrt(mapZoom);
                    const rBase = m.category === 'countries' ? 620 : m.category === 'big_cities' ? 480 : 370;
                    return (
                      <g
                        key={m.id}
                        data-poi-pin="true"
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          const customDest: CustomMapDestination = {
                            x: m.x,
                            y: m.y,
                            label: `${m.icon} ${m.label}`,
                          };
                          setPendingCustomDest(customDest);
                          onSelectCustomDestination?.(customDest);
                        }}
                      >
                        <circle
                          cx={m.x}
                          cy={m.y}
                          r={rBase / zScale}
                          fill={m.colorHex}
                          fillOpacity={0.9}
                          stroke="#090d16"
                          strokeWidth={70 / zScale}
                        />
                        <text
                          x={m.x}
                          y={m.y - (rBase + 220) / zScale}
                          fill="#f8fafc"
                          stroke="#090d16"
                          strokeWidth={110 / zScale}
                          paintOrder="stroke"
                          fontSize={290 / zScale}
                          fontWeight={900}
                          textAnchor="middle"
                        >
                          {`${m.icon} ${m.label}`}
                        </text>
                      </g>
                    );
                  })}

                  {/* Saved User Map Pins */}
                  {mapPrefs.savedPins.map((pin) => {
                    const zScale = Math.sqrt(mapZoom);
                    const sz = 420 / zScale;
                    return (
                      <g
                        key={pin.id}
                        data-poi-pin="true"
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          const customDest: CustomMapDestination = {
                            x: pin.x,
                            y: pin.y,
                            label: `📌 ${pin.label}`,
                          };
                          setPendingCustomDest(customDest);
                          onSelectCustomDestination?.(customDest);
                        }}
                      >
                        <rect
                          x={pin.x - sz / 2}
                          y={pin.y - sz / 2}
                          width={sz}
                          height={sz}
                          transform={`rotate(45 ${pin.x} ${pin.y})`}
                          fill="#f43f5e"
                          stroke="#ffffff"
                          strokeWidth={75 / zScale}
                        />
                        <text
                          x={pin.x}
                          y={pin.y - 520 / zScale}
                          fill="#fda4af"
                          stroke="#090d16"
                          strokeWidth={115 / zScale}
                          paintOrder="stroke"
                          fontSize={290 / zScale}
                          fontWeight={900}
                          textAnchor="middle"
                        >
                          {`📌 ${pin.label}`}
                        </text>
                      </g>
                    );
                  })}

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
                </div>

                {/* Top-left Quick Country Focus + Fullscreen Toggle */}
                <div className="absolute top-2 left-2 z-10 flex flex-wrap items-center gap-1 max-w-[72%]">
                  <button
                    type="button"
                    onClick={() => handleFocusCountry('pl')}
                    className="px-2 py-1 rounded-lg border border-slate-700 bg-slate-950/90 hover:bg-slate-800 text-[10px] font-bold text-slate-200 shadow cursor-pointer"
                  >
                    🇵🇱 PL
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFocusCountry('de')}
                    className="px-2 py-1 rounded-lg border border-slate-700 bg-slate-950/90 hover:bg-slate-800 text-[10px] font-bold text-slate-200 shadow cursor-pointer"
                  >
                    🇩🇪 DE
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFocusCountry('sk')}
                    className="px-2 py-1 rounded-lg border border-slate-700 bg-slate-950/90 hover:bg-slate-800 text-[10px] font-bold text-slate-200 shadow cursor-pointer"
                  >
                    🇸🇰 SK
                  </button>
                  {isFullScreenMap ? (
                    <button
                      type="button"
                      onClick={() => setIsFullScreenMap(false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-400/60 bg-rose-600/90 hover:bg-rose-500 text-[11px] font-black text-white shadow cursor-pointer"
                    >
                      <Minimize2 className="w-3.5 h-3.5" />
                      Zwiń
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsFullScreenMap(true)}
                      title="Otwórz mapę w pełnym rozmiarze"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-emerald-400/60 bg-slate-950/90 hover:bg-emerald-950 text-[10px] font-black text-emerald-300 shadow cursor-pointer"
                    >
                      <Maximize2 className="w-3 h-3" />
                      Powiększ
                    </button>
                  )}
                </div>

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

                {/* Fullscreen bottom action bar with live distance in km and pin saving */}
                {isFullScreenMap && (
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-[94%] max-w-xl rounded-2xl border border-sky-500/45 bg-slate-950/92 backdrop-blur-md px-3 py-2.5 shadow-2xl space-y-2">
                    {activeTargetPoint ? (
                      <>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-black text-sky-300 truncate">
                            🧭 {activeTargetPoint.label}
                          </span>
                          <span className="font-mono tabular-nums font-black text-emerald-300 shrink-0">
                            {routeMetrics.distanceKm} km · ~{routeMetrics.etaMinutes} min
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            type="text"
                            value={savePinLabel}
                            onChange={(e) => setSavePinLabel(e.target.value)}
                            placeholder="Nazwa pinezki (np. Ulubiona stacja)"
                            className="flex-1 min-w-[140px] rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-[11px] text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-400"
                          />
                          <button
                            type="button"
                            onClick={handleSaveCurrentTargetPin}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-500 hover:bg-rose-400 px-2.5 py-1.5 text-[11px] font-black text-white cursor-pointer"
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                            Zapisz pinezkę
                          </button>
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
                              className="rounded-lg bg-yellow-400 hover:bg-yellow-300 px-2.5 py-1.5 text-[11px] font-black text-slate-950 cursor-pointer"
                            >
                              🤖 Autopilot
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setIsFullScreenMap(false);
                              onClose();
                            }}
                            className="rounded-lg bg-emerald-500 hover:bg-emerald-400 px-2.5 py-1.5 text-[11px] font-black text-slate-950 cursor-pointer"
                          >
                            Prowadź
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                        <span>Dotknij dowolny punkt na mapie, aby zobaczyć odległość w km i zapisać pinezkę.</span>
                        <button
                          type="button"
                          onClick={() => {
                            addSavedMapPin('Moja pozycja', playerX, playerY);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-500 hover:bg-rose-400 px-2.5 py-1 text-[11px] font-black text-white cursor-pointer shrink-0"
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                          Zapisz tu gdzie jestem
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Removable Legend Overlay on Full Map (cleaned: no Patrole/Zdarzenia rows) */}
                {showLegend && !isFullScreenMap && (
                  <div className="absolute bottom-2 left-2 z-10 max-w-[235px] rounded-xl border border-slate-700/90 bg-slate-950/90 backdrop-blur-sm px-2.5 py-2 shadow-xl">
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
                        <span className="w-2.5 h-2.5 rotate-45 bg-rose-500 border border-white shrink-0" />
                        <span>Pinezka</span>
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

            {/* Right Sidebar (Desktop) / Below Map (Mobile): Search, Multi-select Categories & Saved Pins */}
            <div className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-900/90 flex flex-col shrink-0 lg:min-h-0">
              <div className="p-2.5 border-b border-slate-800 space-y-2">
                {/* Manual search input */}
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Szukaj miasta, kraju, Żabki, stacji, urzędu..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 pl-8 pr-8 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Wyczyść wyszukiwanie"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="text-[11px] font-black text-slate-300">
                    KATEGORIE (WIELOKROTNY WYBÓR):
                  </div>
                  {mapPrefs.selectedCategories.length > 0 && (
                    <button
                      type="button"
                      onClick={() => clearMapCategories()}
                      className="text-[10px] font-bold text-sky-300 hover:text-sky-200 cursor-pointer"
                    >
                      Wyczyść ({mapPrefs.selectedCategories.length})
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1">
                  {inpostParcels.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setRegionFilter((cur) => (cur === 'inpost' ? 'all' : 'inpost'))
                      }
                      className={`px-2 py-1 rounded text-[11px] font-bold transition cursor-pointer ${
                        regionFilter === 'inpost'
                          ? 'bg-yellow-400 text-slate-950'
                          : 'bg-yellow-400/20 border border-yellow-400/50 text-yellow-200 hover:bg-yellow-400/30'
                      }`}
                    >
                      📦 Paczki ({inpostParcels.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      clearMapCategories();
                      setRegionFilter('all');
                    }}
                    className={`px-2 py-1 rounded text-[11px] font-bold transition cursor-pointer ${
                      mapPrefs.selectedCategories.length === 0 && regionFilter === 'all'
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    🌍 Wszystkie
                  </button>
                  {MAP_CATEGORY_OPTIONS.map((cat) => {
                    const active = selectedCategorySet.has(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setRegionFilter('all');
                          toggleMapCategory(cat.id);
                        }}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold border transition cursor-pointer ${
                          active
                            ? 'bg-slate-100 text-slate-950 border-white shadow-sm'
                            : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                        }`}
                      >
                        <span>{cat.icon}</span>
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
                {/* Saved User Pins Section */}
                {filteredSavedPins.length > 0 && (
                  <div className="space-y-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 p-2">
                    <div className="flex items-center justify-between px-0.5">
                      <span className="text-[11px] font-black text-rose-300">
                        📌 ZAPISANE PINEZKI ({filteredSavedPins.length})
                      </span>
                    </div>
                    {filteredSavedPins.map((pin) => {
                      const distPx = Math.hypot(pin.x - playerX, pin.y - playerY);
                      const approxKm = +worldPxToKm(distPx).toFixed(1);
                      const approxMin = Math.max(1, Math.round(distPx / (inVehicle ? 115 : 34) / 60));
                      return (
                        <div
                          key={pin.id}
                          className="rounded-lg border border-rose-400/30 bg-slate-950/75 p-2 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const customDest: CustomMapDestination = {
                                  x: pin.x,
                                  y: pin.y,
                                  label: `📌 ${pin.label}`,
                                };
                                setPendingCustomDest(customDest);
                                onSelectCustomDestination?.(customDest);
                                setViewCenter({ x: pin.x, y: pin.y });
                                setMapZoom((z) => (z < 4 ? 5 : z));
                              }}
                              className="min-w-0 flex-1 text-left cursor-pointer"
                            >
                              <div className="text-xs font-extrabold text-rose-200 truncate">
                                📌 {pin.label}
                              </div>
                            </button>
                            <div className="text-right shrink-0">
                              <div className="text-[11px] font-black font-mono tabular-nums text-sky-300">
                                {approxKm} km
                              </div>
                              <div className="text-[10px] text-emerald-400">~{approxMin} min</div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-1.5">
                            {onStartAutopilotToDestination ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onStartAutopilotToDestination({
                                    id: 'custom',
                                    label: `📌 ${pin.label}`,
                                    x: pin.x,
                                    y: pin.y,
                                    angle: 0,
                                  })
                                }
                                className="rounded-md border border-yellow-400/50 bg-yellow-400/15 hover:bg-yellow-400/30 px-2 py-0.5 text-[10px] font-bold text-yellow-200 cursor-pointer"
                              >
                                🤖 Autopilot
                              </button>
                            ) : (
                              <span />
                            )}
                            <button
                              type="button"
                              onClick={() => removeSavedMapPin(pin.id)}
                              aria-label="Usuń pinezkę"
                              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              Usuń
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {inpostParcels.length > 0 && (regionFilter === 'all' || regionFilter === 'inpost') && selectedCategorySet.size === 0 && !normalizedSearch && (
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
                        const approxKm = +worldPxToKm(distPx).toFixed(1);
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
                                <div className="text-[10px] font-mono tabular-nums text-sky-300">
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
                                  🤖 Autopilot
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Filtered Category Results (when multi-select categories or search active) */}
                {visibleCategoryMarkers.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-black uppercase tracking-wide text-slate-400 px-0.5">
                      Wyniki na mapie i mini mapce ({visibleCategoryMarkers.length})
                    </div>
                    {visibleCategoryMarkers.map((m) => {
                      const distPx = Math.hypot(m.x - playerX, m.y - playerY);
                      const approxKm = +worldPxToKm(distPx).toFixed(1);
                      const approxMin = Math.max(1, Math.round(distPx / (inVehicle ? 115 : 34) / 60));
                      return (
                        <div
                          key={m.id}
                          className="w-full rounded-xl border border-slate-800/80 hover:border-sky-500/60 bg-slate-950/60 p-2 space-y-1.5 transition"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              const customDest: CustomMapDestination = {
                                x: m.x,
                                y: m.y,
                                label: `${m.icon} ${m.label}`,
                              };
                              setPendingCustomDest(customDest);
                              onSelectCustomDestination?.(customDest);
                              setViewCenter({ x: m.x, y: m.y });
                              setMapZoom((z) => (z < 4 ? 5.2 : z));
                            }}
                            className="w-full text-left flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-slate-100 truncate flex items-center gap-1.5">
                                <span
                                  className="inline-block w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: m.colorHex }}
                                />
                                <span className="truncate">
                                  {m.icon} {m.label}
                                </span>
                              </div>
                              {m.subtitle && (
                                <div className="text-[10px] text-slate-400 truncate pl-3.5">
                                  {m.subtitle}
                                </div>
                              )}
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-[11px] font-black font-mono tabular-nums text-sky-300">
                                {approxKm} km
                              </div>
                              <div className="text-[10px] text-emerald-400">~{approxMin} min</div>
                            </div>
                          </button>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => addSavedMapPin(m.label, m.x, m.y)}
                              className="rounded-md border border-rose-400/40 bg-rose-500/15 hover:bg-rose-500/30 px-2 py-0.5 text-[10px] font-bold text-rose-200 cursor-pointer"
                            >
                              📌 Zapisz
                            </button>
                            {onStartAutopilotToDestination && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPendingCustomDest(null);
                                  onStartAutopilotToDestination({
                                    id: m.locationId ?? 'custom',
                                    label: m.label,
                                    x: m.x,
                                    y: m.y,
                                    angle: 0,
                                  });
                                }}
                                className="rounded-md border border-yellow-400/50 bg-yellow-400/15 hover:bg-yellow-400/30 px-2 py-0.5 text-[10px] font-bold text-yellow-200 cursor-pointer"
                              >
                                🤖 Autopilot
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {selectedCategorySet.size === 0 && filteredLocations.map((loc) => {
                  const isActive = !displayedCustomDest && loc.id === activeDestinationId;
                  const distPx = Math.hypot(loc.carParkSpot.x - playerX, loc.carParkSpot.y - playerY);
                  const approxKm = +worldPxToKm(distPx).toFixed(1);
                  const approxMin = Math.max(1, Math.round(distPx / (inVehicle ? 115 : 34) / 60));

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
                          setViewCenter({ x: loc.carParkSpot.x, y: loc.carParkSpot.y });
                          setMapZoom((z) => (z < 4 ? 5 : z));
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
                          <div className="text-[11px] font-black font-mono tabular-nums text-sky-300">{approxKm} km</div>
                          <div className="text-[10px] text-emerald-400">~{approxMin} min</div>
                        </div>
                      </button>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => addSavedMapPin(loc.name, loc.carParkSpot.x, loc.carParkSpot.y)}
                          className="rounded-md border border-rose-400/40 bg-rose-500/15 hover:bg-rose-500/30 px-2 py-0.5 text-[10px] font-bold text-rose-200 cursor-pointer"
                        >
                          📌 Zapisz
                        </button>
                        {onStartAutopilotToDestination && (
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
                        )}
                      </div>
                    </div>
                  );
                })}

                {visibleCategoryMarkers.length === 0 && filteredLocations.length === 0 && filteredSavedPins.length === 0 && (
                  <div className="py-8 text-center text-xs text-slate-400">
                    Brak wyników dla podanych filtrów lub wyszukiwania.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
