import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Car,
  Check,
  Compass,
  Eye,
  Gauge,
  ImagePlus,
  Layers,
  Maximize2,
  Minus,
  Move,
  Navigation,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  computeSyncedCockpitDimensions,
  DEFAULT_UNDER_DASH_BACKDROP_ID,
  getCarAmbientLightingCapabilities,
  getUnderDashBackdropById,
  getUnderDashBackdropCss,
  resolveCustomVehicleSceneryConfig,
  UNDER_DASH_BACKDROP_CATALOG,
} from '../game/cars';
import { formatPLN } from '../game/catalog';
import {
  isUnderDashBackdropUnlocked,
  purchaseUnderDashBackdropForCar,
} from '../game/universalConfiguratorCatalog';
import { RealisticAmbientLedStrip } from './AmbientLedEffects';
import {
  CustomAmbientLedMode,
  CustomVehicleSceneryConfig,
  SaveGame,
} from '../game/types';
import {
  deleteVehiclePhoto,
  ensureVehiclePhotosPersisted,
  getVehiclePhotos,
  processVehiclePhotoFile,
  saveVehiclePhoto,
  VehiclePhotoRecord,
  VehiclePhotoSlot,
} from '../game/vehiclePhotosDb';

interface AddInteriorStudioProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  initialCarId?: string | null;
  onOpenShowroom?: () => void;
  onClose?: () => void;
  onApplyAndViewCockpit?: (carId: string) => void;
  inCarContext?: boolean;
}

type StudioPreviewMode = 'cockpit' | 'exterior' | 'topdown_2d';

type PreviewEditableElement =
  | 'dashboard'
  | 'steering_wheel'
  | 'gauge_cluster'
  | 'navi_screen'
  | 'exterior_dash';

function clampPreviewNum(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

const LED_MODES: Array<{ id: CustomAmbientLedMode; label: string }> = [
  { id: 'static', label: 'Stały' },
  { id: 'breathe', label: 'Oddech' },
  { id: 'pulse', label: 'Puls' },
  { id: 'wave', label: 'Fala' },
  { id: 'rainbow', label: 'Tęcza' },
  { id: 'rpm_sync', label: 'RPM' },
];

const LED_PRESET_COLORS = [
  '#38bdf8',
  '#ef4444',
  '#a855f7',
  '#22c55e',
  '#f59e0b',
  '#ec4899',
  '#ffffff',
];

function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-slate-300 font-medium">{label}</span>
        <span className="font-mono font-semibold text-sky-300 tabular-nums">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-lg appearance-none bg-slate-700 accent-sky-400 cursor-pointer"
      />
    </label>
  );
}

export const AddInteriorStudio: React.FC<AddInteriorStudioProps> = ({
  save,
  onUpdateSave,
  initialCarId,
  onOpenShowroom,
  onClose,
  onApplyAndViewCockpit,
  inCarContext = false,
}) => {
  const ownedCars = useMemo(() => save.ownedCars ?? [], [save.ownedCars]);
  const [selectedCarId, setSelectedCarId] = useState<string>(() => {
    if (initialCarId && ownedCars.some((c) => c.id === initialCarId)) return initialCarId;
    if (save.activeDrive?.carId && ownedCars.some((c) => c.id === save.activeDrive?.carId)) {
      return save.activeDrive.carId;
    }
    return ownedCars[0]?.id ?? '';
  });

  useEffect(() => {
    if (initialCarId && ownedCars.some((c) => c.id === initialCarId)) {
      setSelectedCarId(initialCarId);
      return;
    }
    if (selectedCarId && ownedCars.some((c) => c.id === selectedCarId)) return;
    if (save.activeDrive?.carId && ownedCars.some((c) => c.id === save.activeDrive?.carId)) {
      setSelectedCarId(save.activeDrive.carId);
    } else {
      setSelectedCarId(ownedCars[0]?.id ?? '');
    }
  }, [initialCarId, ownedCars, save.activeDrive?.carId, selectedCarId]);

  const selectedCar = useMemo(
    () => ownedCars.find((c) => c.id === selectedCarId) ?? null,
    [ownedCars, selectedCarId]
  );

  const [photos, setPhotos] = useState<Record<string, VehiclePhotoRecord>>({});
  const [previewMode, setPreviewMode] = useState<StudioPreviewMode>('cockpit');
  const [activePreviewEl, setActivePreviewEl] = useState<PreviewEditableElement>('steering_wheel');
  const [draftCfg, setDraftCfg] = useState<CustomVehicleSceneryConfig | null>(null);
  const [testSteerDeg, setTestSteerDeg] = useState(0);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busySlot, setBusySlot] = useState<VehiclePhotoSlot | null>(null);
  const [stageHeightPx, setStageHeightPx] = useState<number>(320);
  const [previewBackdropId, setPreviewBackdropId] = useState<string | null>(null);
  const [backdropPayMethod, setBackdropPayMethod] = useState<'bank' | 'cash'>('bank');

  const fileInputRefs = useRef<Partial<Record<VehiclePhotoSlot, HTMLInputElement | null>>>({});
  const previewStageRef = useRef<HTMLDivElement | null>(null);
  const draftCfgRef = useRef<CustomVehicleSceneryConfig | null>(null);

  useEffect(() => {
    const el = previewStageRef.current;
    if (!el) return;
    const measure = () => {
      const h = el.getBoundingClientRect().height;
      if (h > 80) setStageHeightPx(h);
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const obs = new ResizeObserver(measure);
      obs.observe(el);
      return () => obs.disconnect();
    }
  }, [selectedCarId]);

  const loadPhotos = async (carId: string) => {
    if (!carId) {
      setPhotos({});
      return;
    }
    const list = await getVehiclePhotos(carId);
    const map: Record<string, VehiclePhotoRecord> = {};
    for (const rec of list) {
      if (rec.slot !== 'extra' && !map[rec.slot]) {
        map[rec.slot] = rec;
      }
    }
    setPhotos(map);
  };

  useEffect(() => {
    void loadPhotos(selectedCarId);
    setDraftCfg(null);
    draftCfgRef.current = null;
    setPreviewBackdropId(null);
  }, [selectedCarId]);

  const rawCfg = selectedCar ? save.customVehicleScenery?.[selectedCar.id] : undefined;
  const cfg = useMemo(
    () => resolveCustomVehicleSceneryConfig(rawCfg, selectedCar),
    [rawCfg, selectedCar]
  );
  const effectiveCfg = draftCfg ?? cfg;

  const updateCfg = (patch: (prev: CustomVehicleSceneryConfig) => CustomVehicleSceneryConfig) => {
    if (!selectedCar) return;
    const base = resolveCustomVehicleSceneryConfig(
      save.customVehicleScenery?.[selectedCar.id],
      selectedCar
    );
    const nextCfg: CustomVehicleSceneryConfig = {
      ...patch(base),
      savedPermanentlyAt: Date.now(),
    };
    setDraftCfg(null);
    draftCfgRef.current = null;
    onUpdateSave({
      ...save,
      customVehicleScenery: {
        ...(save.customVehicleScenery ?? {}),
        [selectedCar.id]: nextCfg,
      },
    });
  };

  const commitResolvedCfg = (nextCfg: CustomVehicleSceneryConfig) => {
    if (!selectedCar) return;
    const stamped: CustomVehicleSceneryConfig = {
      ...nextCfg,
      savedPermanentlyAt: Date.now(),
    };
    setDraftCfg(null);
    draftCfgRef.current = null;
    onUpdateSave({
      ...save,
      customVehicleScenery: {
        ...(save.customVehicleScenery ?? {}),
        [selectedCar.id]: stamped,
      },
    });
  };

  const ambientCaps = useMemo(
    () => getCarAmbientLightingCapabilities(selectedCar),
    [selectedCar]
  );

  const gestureRef = useRef<{
    pointers: Map<number, { x: number; y: number }>;
    mode: 'idle' | 'drag' | 'resize' | 'pinch';
    el: PreviewEditableElement;
    startCfg: CustomVehicleSceneryConfig;
    startX: number;
    startY: number;
    startCenterX: number;
    startCenterY: number;
    startPinchDist: number;
    startCornerDist: number;
  }>({
    pointers: new Map(),
    mode: 'idle',
    el: 'steering_wheel',
    startCfg: cfg,
    startX: 0,
    startY: 0,
    startCenterX: 0,
    startCenterY: 0,
    startPinchDist: 1,
    startCornerDist: 1,
  });

  const applyMoveToElement = (
    base: CustomVehicleSceneryConfig,
    el: PreviewEditableElement,
    dxPx: number,
    dyPx: number,
    stageRect: DOMRect
  ): CustomVehicleSceneryConfig => {
    const dxPct = (dxPx / Math.max(1, stageRect.width)) * 100;
    const dyPct = (dyPx / Math.max(1, stageRect.height)) * 100;

    if (el === 'dashboard') {
      const dashElH = Math.max(24, stageRect.height * (base.dashboardLayout!.heightPct / 100));
      const dashDyPct = (dyPx / dashElH) * 100;
      return {
        ...base,
        dashboardLayout: {
          ...base.dashboardLayout!,
          xPct: clampPreviewNum(Math.round(base.dashboardLayout!.xPct + dxPct), -25, 25),
          yPct: clampPreviewNum(Math.round(base.dashboardLayout!.yPct + dashDyPct), -20, 20),
        },
      };
    }
    if (el === 'steering_wheel') {
      return {
        ...base,
        steeringWheel: {
          ...base.steeringWheel!,
          xPct: clampPreviewNum(Math.round(base.steeringWheel!.xPct + dxPct), 10, 90),
          yPct: clampPreviewNum(Math.round(base.steeringWheel!.yPct + dyPct), 40, 98),
        },
      };
    }
    if (el === 'gauge_cluster') {
      return {
        ...base,
        customGauge: {
          ...base.customGauge!,
          xPct: clampPreviewNum(Math.round(base.customGauge!.xPct + dxPct), 8, 92),
          yPct: clampPreviewNum(Math.round(base.customGauge!.yPct + dyPct), 30, 94),
        },
      };
    }
    if (el === 'navi_screen') {
      return {
        ...base,
        customNavi: {
          ...base.customNavi!,
          xPct: clampPreviewNum(Math.round(base.customNavi!.xPct + dxPct), 10, 90),
          yPct: clampPreviewNum(Math.round(base.customNavi!.yPct + dyPct), 25, 90),
        },
      };
    }
    const extScale = computeSyncedCockpitDimensions(stageRect.height, base).stageScale;
    return {
      ...base,
      exteriorDashboard: {
        ...base.exteriorDashboard!,
        xPct: clampPreviewNum(Math.round(base.exteriorDashboard!.xPct + dxPct), 15, 85),
        bottomOffsetPx: clampPreviewNum(
          Math.round(base.exteriorDashboard!.bottomOffsetPx - dyPx / Math.max(0.28, extScale)),
          0,
          180
        ),
      },
    };
  };

  const applyScaleToElement = (
    base: CustomVehicleSceneryConfig,
    el: PreviewEditableElement,
    ratio: number
  ): CustomVehicleSceneryConfig => {
    const safeRatio = clampPreviewNum(ratio, 0.25, 3.5);
    if (el === 'dashboard') {
      return {
        ...base,
        dashboardLayout: {
          ...base.dashboardLayout!,
          widthPct: clampPreviewNum(Math.round(base.dashboardLayout!.widthPct * safeRatio), 50, 130),
          heightPct: clampPreviewNum(Math.round(base.dashboardLayout!.heightPct * safeRatio), 28, 82),
        },
      };
    }
    if (el === 'steering_wheel') {
      return {
        ...base,
        steeringWheel: {
          ...base.steeringWheel!,
          sizePx: clampPreviewNum(Math.round(base.steeringWheel!.sizePx * safeRatio), 110, 380),
        },
      };
    }
    if (el === 'gauge_cluster') {
      return {
        ...base,
        customGauge: {
          ...base.customGauge!,
          scalePct: clampPreviewNum(Math.round(base.customGauge!.scalePct * safeRatio), 45, 180),
        },
      };
    }
    if (el === 'navi_screen') {
      return {
        ...base,
        customNavi: {
          ...base.customNavi!,
          scalePct: clampPreviewNum(Math.round(base.customNavi!.scalePct * safeRatio), 50, 175),
        },
      };
    }
    return {
      ...base,
      exteriorDashboard: {
        ...base.exteriorDashboard!,
        widthPct: clampPreviewNum(Math.round(base.exteriorDashboard!.widthPct * safeRatio), 30, 100),
        heightPct: clampPreviewNum(Math.round(base.exteriorDashboard!.heightPct * safeRatio), 14, 48),
      },
    };
  };

  const nudgeActiveElementSize = (dir: -1 | 1) => {
    updateCfg((prev) => {
      if (activePreviewEl === 'dashboard') {
        return {
          ...prev,
          dashboardLayout: {
            ...prev.dashboardLayout!,
            widthPct: clampPreviewNum(prev.dashboardLayout!.widthPct + dir * 4, 50, 130),
            heightPct: clampPreviewNum(prev.dashboardLayout!.heightPct + dir * 2, 28, 82),
          },
        };
      }
      if (activePreviewEl === 'steering_wheel') {
        return {
          ...prev,
          steeringWheel: {
            ...prev.steeringWheel!,
            sizePx: clampPreviewNum(prev.steeringWheel!.sizePx + dir * 10, 110, 380),
          },
        };
      }
      if (activePreviewEl === 'gauge_cluster') {
        return {
          ...prev,
          customGauge: {
            ...prev.customGauge!,
            scalePct: clampPreviewNum(prev.customGauge!.scalePct + dir * 6, 45, 180),
          },
        };
      }
      if (activePreviewEl === 'navi_screen') {
        return {
          ...prev,
          customNavi: {
            ...prev.customNavi!,
            scalePct: clampPreviewNum(prev.customNavi!.scalePct + dir * 6, 50, 175),
          },
        };
      }
      return {
        ...prev,
        exteriorDashboard: {
          ...prev.exteriorDashboard!,
          widthPct: clampPreviewNum(prev.exteriorDashboard!.widthPct + dir * 4, 30, 100),
          heightPct: clampPreviewNum(prev.exteriorDashboard!.heightPct + dir * 2, 14, 48),
        },
      };
    });
  };

  const getElementCenterClient = (
    el: PreviewEditableElement,
    rect: DOMRect,
    base: CustomVehicleSceneryConfig
  ): { x: number; y: number } => {
    if (el === 'dashboard') {
      const dashH = rect.height * (base.dashboardLayout!.heightPct / 100);
      return {
        x: rect.left + rect.width * ((50 + base.dashboardLayout!.xPct) / 100),
        y: rect.bottom - dashH * 0.5 + dashH * (base.dashboardLayout!.yPct / 100),
      };
    }
    if (el === 'steering_wheel') {
      return {
        x: rect.left + rect.width * (base.steeringWheel!.xPct / 100),
        y: rect.top + rect.height * (base.steeringWheel!.yPct / 100),
      };
    }
    if (el === 'gauge_cluster') {
      return {
        x: rect.left + rect.width * (base.customGauge!.xPct / 100),
        y: rect.top + rect.height * (base.customGauge!.yPct / 100),
      };
    }
    if (el === 'navi_screen') {
      return {
        x: rect.left + rect.width * (base.customNavi!.xPct / 100),
        y: rect.top + rect.height * (base.customNavi!.yPct / 100),
      };
    }
    const extH = rect.height * (base.exteriorDashboard!.heightPct / 100);
    const extBottomPx = computeSyncedCockpitDimensions(rect.height, base).extBottomOffsetPx;
    return {
      x: rect.left + rect.width * (base.exteriorDashboard!.xPct / 100),
      y: rect.bottom - extBottomPx - extH * 0.5,
    };
  };

  const beginPreviewGesture = (
    e: React.PointerEvent<HTMLElement>,
    targetEl: PreviewEditableElement,
    mode: 'drag' | 'resize'
  ) => {
    e.stopPropagation();
    const stage = previewStageRef.current;
    if (!stage) return;
    try {
      stage.setPointerCapture(e.pointerId);
    } catch {
      // ignore capture failure on synthetic events
    }

    const currentSnapshot = draftCfgRef.current ?? cfg;
    const g = gestureRef.current;
    const hadPointers = g.pointers.size >= 1;
    g.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (g.pointers.size >= 2) {
      const pts = Array.from(g.pointers.values());
      const dist = Math.max(12, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
      const lockedEl = hadPointers ? g.el : targetEl;
      g.mode = 'pinch';
      g.el = lockedEl;
      g.startCfg = currentSnapshot;
      g.startPinchDist = dist;
    } else {
      setActivePreviewEl(targetEl);
      const rect = stage.getBoundingClientRect();
      const center = getElementCenterClient(targetEl, rect, currentSnapshot);
      g.mode = mode;
      g.el = targetEl;
      g.startCfg = currentSnapshot;
      g.startX = e.clientX;
      g.startY = e.clientY;
      g.startCenterX = center.x;
      g.startCenterY = center.y;
      g.startCornerDist = Math.max(
        16,
        Math.hypot(e.clientX - center.x, e.clientY - center.y)
      );
    }
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const stage = previewStageRef.current;
    if (!stage) return;
    try {
      stage.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const targetEl: PreviewEditableElement =
      previewMode === 'exterior'
        ? 'exterior_dash'
        : previewMode === 'topdown_2d'
          ? 'gauge_cluster'
          : activePreviewEl === 'exterior_dash'
            ? 'steering_wheel'
            : activePreviewEl;
    const currentSnapshot = draftCfgRef.current ?? cfg;
    const g = gestureRef.current;
    const hadPointers = g.pointers.size >= 1;
    g.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (g.pointers.size >= 2) {
      const pts = Array.from(g.pointers.values());
      g.mode = 'pinch';
      g.el = hadPointers ? g.el : targetEl;
      g.startCfg = currentSnapshot;
      g.startPinchDist = Math.max(12, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
    } else {
      g.mode = 'drag';
      g.el = targetEl;
      g.startCfg = currentSnapshot;
      g.startX = e.clientX;
      g.startY = e.clientY;
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g.pointers.has(e.pointerId) || g.mode === 'idle') return;
    g.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const stage = previewStageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();

    let next: CustomVehicleSceneryConfig | null = null;
    if (g.mode === 'pinch' && g.pointers.size >= 2) {
      const pts = Array.from(g.pointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const ratio = dist / Math.max(12, g.startPinchDist);
      next = applyScaleToElement(g.startCfg, g.el, ratio);
    } else if (g.mode === 'resize') {
      const dist = Math.hypot(e.clientX - g.startCenterX, e.clientY - g.startCenterY);
      const ratio = dist / Math.max(16, g.startCornerDist);
      next = applyScaleToElement(g.startCfg, g.el, ratio);
    } else if (g.mode === 'drag' && previewMode !== 'topdown_2d') {
      const dx = e.clientX - g.startX;
      const dy = e.clientY - g.startY;
      next = applyMoveToElement(g.startCfg, g.el, dx, dy, rect);
    }

    if (next) {
      draftCfgRef.current = next;
      setDraftCfg(next);
    }
  };

  const handleStagePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    g.pointers.delete(e.pointerId);

    const stage = previewStageRef.current;
    if (stage) {
      try {
        if (stage.hasPointerCapture(e.pointerId)) {
          stage.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
    }

    if (g.pointers.size === 1) {
      const [remaining] = Array.from(g.pointers.values());
      const snapshot = draftCfgRef.current ?? cfg;
      g.mode = 'drag';
      g.startCfg = snapshot;
      g.startX = remaining.x;
      g.startY = remaining.y;
      return;
    }

    if (g.pointers.size === 0) {
      g.mode = 'idle';
      if (draftCfgRef.current) {
        commitResolvedCfg(draftCfgRef.current);
      }
    }
  };

  const latestWheelNudgeRef = useRef(nudgeActiveElementSize);
  latestWheelNudgeRef.current = nudgeActiveElementSize;

  useEffect(() => {
    const stage = previewStageRef.current;
    if (!stage) return;
    const onWheel = (ev: WheelEvent) => {
      ev.preventDefault();
      if (ev.deltaY === 0) return;
      latestWheelNudgeRef.current(ev.deltaY < 0 ? 1 : -1);
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      stage.removeEventListener('wheel', onWheel);
    };
  }, [selectedCarId]);

  const handleUploadSlot = async (slot: VehiclePhotoSlot, file: File | undefined) => {
    if (!selectedCar || !file) return;
    setBusySlot(slot);
    setStatusMsg(null);
    try {
      const processed = await processVehiclePhotoFile(file);
      await saveVehiclePhoto({
        vehicleId: selectedCar.id,
        slot,
        dataUrl: processed.dataUrl,
        fileName: processed.fileName,
        width: processed.width,
        height: processed.height,
      });
      await ensureVehiclePhotosPersisted(selectedCar.id);
      await loadPhotos(selectedCar.id);

      updateCfg((prev) => {
        if (slot === 'cockpit') {
          return { ...prev, cockpitApplied: true, cockpitPhotoSaved: true };
        }
        if (slot === 'steering_wheel') {
          return {
            ...prev,
            steeringWheel: { ...prev.steeringWheel!, enabled: true },
          };
        }
        if (slot === 'gauge_cluster') {
          return {
            ...prev,
            customGauge: {
              ...prev.customGauge!,
              enabled: true,
              showIn2DTopDown: prev.customGauge?.showIn2DTopDown ?? true,
            },
          };
        }
        if (slot === 'navi_screen') {
          return {
            ...prev,
            customNavi: { ...prev.customNavi!, enabled: true },
          };
        }
        return prev;
      });

      const slotLabel =
        slot === 'cockpit'
          ? 'kokpitu'
          : slot === 'steering_wheel'
            ? 'kierownicy'
            : slot === 'gauge_cluster'
              ? 'licznika'
              : 'nawigacji';
      setStatusMsg({
        ok: true,
        text: `Zdjęcie ${slotLabel} zapisane na stałe dla tego pojazdu.`,
      });
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Nie udało się wgrać zdjęcia.',
      });
    } finally {
      setBusySlot(null);
    }
  };

  const handleDeleteSlot = async (slot: VehiclePhotoSlot) => {
    if (!selectedCar) return;
    const rec = photos[slot];
    if (!rec) return;
    setBusySlot(slot);
    try {
      await deleteVehiclePhoto(rec.id);
      await loadPhotos(selectedCar.id);
      updateCfg((prev) => {
        if (slot === 'cockpit') {
          return { ...prev, cockpitApplied: false, cockpitPhotoSaved: false };
        }
        if (slot === 'steering_wheel') {
          return { ...prev, steeringWheel: { ...prev.steeringWheel!, enabled: false } };
        }
        if (slot === 'gauge_cluster') {
          return { ...prev, customGauge: { ...prev.customGauge!, enabled: false } };
        }
        if (slot === 'navi_screen') {
          return { ...prev, customNavi: { ...prev.customNavi!, enabled: false } };
        }
        return prev;
      });
      setStatusMsg({ ok: true, text: 'Usunięto zdjęcie z pamięci pojazdu.' });
    } finally {
      setBusySlot(null);
    }
  };

  const handleSavePermanently = async () => {
    if (!selectedCar) return;
    await ensureVehiclePhotosPersisted(selectedCar.id);
    updateCfg((prev) => ({
      ...prev,
      cockpitPhotoSaved: Boolean(photos.cockpit),
      savedPermanentlyAt: Date.now(),
    }));
    setStatusMsg({
      ok: true,
      text: 'Konfiguracja wnętrza i zdjęcia zostały trwale zapisane.',
    });
  };

  const handleResetLayout = () => {
    if (!selectedCar) return;
    updateCfg((prev) => ({
      ...prev,
      dashboardLayout: {
        widthPct: 100,
        heightPct: 56,
        xPct: 0,
        yPct: 0,
        objectFit: 'cover',
      },
      steeringWheel: {
        ...prev.steeringWheel!,
        xPct: 31,
        yPct: 81,
        sizePx: 215,
        maxRotationDeg: 270,
      },
      customGauge: {
        ...prev.customGauge!,
        xPct: 31,
        yPct: 66,
        scalePct: 100,
        opacityPct: 96,
      },
      customNavi: {
        ...prev.customNavi!,
        xPct: 58,
        yPct: 63,
        scalePct: 100,
        opacityPct: 96,
      },
      exteriorDashboard: {
        ...prev.exteriorDashboard!,
        bottomOffsetPx: 64,
        widthPct: 62,
        heightPct: 26,
        opacityPct: 92,
        xPct: 50,
      },
    }));
    setStatusMsg({ ok: true, text: 'Przywrócono domyślne rozmiary i pozycje.' });
  };

  if (ownedCars.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-950/90 p-6 text-center text-slate-200 space-y-3">
        <Car className="w-9 h-9 mx-auto text-sky-400" />
        <h3 className="font-display text-base font-semibold">Brak pojazdów w garażu</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Kup najpierw pojazd w salonie lub na aukcji, aby wgrać dla niego własne zdjęcia kokpitu,
          kierownicy, licznika i nawigacji.
        </p>
        {onOpenShowroom && (
          <button
            type="button"
            onClick={onOpenShowroom}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Przejdź do salonu aut
          </button>
        )}
      </div>
    );
  }

  const cockpitUrl = photos.cockpit?.dataUrl ?? null;
  const wheelUrl = photos.steering_wheel?.dataUrl ?? null;
  const gaugeUrl = photos.gauge_cluster?.dataUrl ?? null;
  const naviUrl = photos.navi_screen?.dataUrl ?? null;

  const dashLayout = effectiveCfg.dashboardLayout!;
  const wheelCfg = effectiveCfg.steeringWheel!;
  const gaugeCfg = effectiveCfg.customGauge!;
  const naviCfg = effectiveCfg.customNavi!;
  const extDashCfg = effectiveCfg.exteriorDashboard!;
  const ledCfg = effectiveCfg.ambientLed!;
  const syncedDims = computeSyncedCockpitDimensions(stageHeightPx, effectiveCfg);
  const wheelPreviewRot = Math.max(
    -wheelCfg.maxRotationDeg,
    Math.min(wheelCfg.maxRotationDeg, testSteerDeg * (wheelCfg.maxRotationDeg / 38))
  );

  const previewElementOptions: Array<{
    id: PreviewEditableElement;
    label: string;
    ready: boolean;
    metricText: string;
  }> =
    previewMode === 'cockpit'
      ? [
          {
            id: 'dashboard',
            label: 'Deska',
            ready: Boolean(cockpitUrl),
            metricText: `X ${dashLayout.xPct}% · Y ${dashLayout.yPct}% · ${dashLayout.widthPct}×${dashLayout.heightPct}%`,
          },
          {
            id: 'steering_wheel',
            label: 'Kierownica',
            ready: Boolean(wheelUrl && (effectiveCfg.dashboardOnlyMode || wheelCfg.enabled)),
            metricText: `X ${wheelCfg.xPct}% · Y ${wheelCfg.yPct}% · ${wheelCfg.sizePx} px`,
          },
          {
            id: 'gauge_cluster',
            label: 'Licznik',
            ready: Boolean(gaugeUrl && gaugeCfg.enabled),
            metricText: `X ${gaugeCfg.xPct}% · Y ${gaugeCfg.yPct}% · ${gaugeCfg.scalePct}%`,
          },
          {
            id: 'navi_screen',
            label: 'Nawigacja',
            ready: Boolean(naviUrl && naviCfg.enabled),
            metricText: `X ${naviCfg.xPct}% · Y ${naviCfg.yPct}% · ${naviCfg.scalePct}%`,
          },
        ]
      : previewMode === 'exterior'
        ? [
            {
              id: 'exterior_dash',
              label: 'Dashboard zewnętrzny',
              ready: Boolean(extDashCfg.enabled && cockpitUrl),
              metricText: `X ${extDashCfg.xPct}% · Odstęp ${extDashCfg.bottomOffsetPx} px · ${extDashCfg.widthPct}×${extDashCfg.heightPct}%`,
            },
          ]
        : [
            {
              id: 'gauge_cluster',
              label: 'Licznik 2D',
              ready: Boolean(gaugeUrl && gaugeCfg.showIn2DTopDown && gaugeCfg.enabled),
              metricText: `Skala ${gaugeCfg.scalePct}%`,
            },
          ];

  const activeOptionInfo =
    previewElementOptions.find((opt) => opt.id === activePreviewEl) ?? previewElementOptions[0];

  const renderUploadCard = (
    slot: VehiclePhotoSlot,
    title: string,
    hint: string,
    icon: React.ReactNode
  ) => {
    const rec = photos[slot];
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 flex flex-col gap-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-sky-300 shrink-0">
              {icon}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-100 truncate">{title}</p>
              <p className="text-[10px] text-slate-400 leading-snug">{hint}</p>
            </div>
          </div>
          {rec && (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-950/90 border border-emerald-700/60 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-300 shrink-0">
              <Check className="w-2.5 h-2.5" /> Zapisano
            </span>
          )}
        </div>

        <div className="relative h-20 rounded-lg border border-dashed border-slate-700 bg-slate-950/80 overflow-hidden flex items-center justify-center">
          {rec ? (
            <img
              src={rec.dataUrl}
              alt={title}
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-1 text-slate-500 text-[10px]">
              <ImagePlus className="w-4 h-4" />
              <span>Brak zdjęcia</span>
            </div>
          )}
        </div>

        <input
          ref={(el) => {
            fileInputRefs.current[slot] = el;
          }}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            void handleUploadSlot(slot, file);
          }}
        />

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={busySlot === slot}
            onClick={() => fileInputRefs.current[slot]?.click()}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-60 px-2.5 py-1.5 text-[11px] font-semibold text-white cursor-pointer transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{busySlot === slot ? 'Zapisywanie...' : rec ? 'Zmień zdjęcie' : 'Wgraj zdjęcie'}</span>
          </button>
          {rec && (
            <button
              type="button"
              disabled={busySlot === slot}
              onClick={() => void handleDeleteSlot(slot)}
              title="Usuń zdjęcie"
              className="inline-flex items-center justify-center rounded-lg border border-rose-800/70 bg-rose-950/50 hover:bg-rose-900/70 p-1.5 text-rose-300 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0b1019] text-slate-100 p-4 sm:p-5 space-y-5 shadow-2xl">
      {/* Header & Vehicle Picker */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-sky-600/20 border border-sky-500/40 text-sky-300">
              <Layers className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold tracking-tight text-white">
                Add Interior — Konfigurator wnętrza i widoku 2D
              </h2>
              <p className="text-[11px] text-slate-400">
                Wgraj na stałe własne zdjęcia deski, kierownicy, licznika i nawigacji osobno dla każdego pojazdu.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCarId}
            onChange={(e) => {
              setSelectedCarId(e.target.value);
              setStatusMsg(null);
            }}
            className="min-h-[38px] rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white outline-none focus:border-sky-500"
          >
            {ownedCars.map((car) => (
              <option key={car.id} value={car.id}>
                {car.config.brand} {car.config.modelName} ({car.plateNumber || car.id.slice(0, 6)})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleResetLayout}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset pozycji
          </button>

          <button
            type="button"
            onClick={() => void handleSavePermanently()}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Zapisz na stałe
          </button>

          {onApplyAndViewCockpit && selectedCar && (
            <button
              type="button"
              onClick={() => {
                if (photos.cockpit && !cfg.cockpitApplied) {
                  updateCfg((prev) => ({
                    ...prev,
                    cockpitApplied: true,
                    cockpitPhotoSaved: true,
                  }));
                }
                onApplyAndViewCockpit(selectedCar.id);
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer shadow-lg"
            >
              <Eye className="w-3.5 h-3.5" />
              {inCarContext ? 'Pokaż mój kokpit w aucie' : 'Podgląd w kokpicie'}
            </button>
          )}

          {onOpenShowroom && (
            <button
              type="button"
              onClick={onOpenShowroom}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-sky-700/70 bg-sky-950/60 hover:bg-sky-900/70 px-3 py-1.5 text-xs font-semibold text-sky-200 cursor-pointer"
            >
              Salon aut
            </button>
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Zamknij
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div
          className={`rounded-xl border px-3 py-2 text-xs font-medium ${
            statusMsg.ok
              ? 'border-emerald-700/70 bg-emerald-950/60 text-emerald-200'
              : 'border-rose-700/70 bg-rose-950/60 text-rose-200'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Live Interactive Preview */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'cockpit', label: 'Podgląd wnętrza' },
                { id: 'exterior', label: 'Widok z zewnątrz' },
                { id: 'topdown_2d', label: 'Widok 2D z lotu ptaka' },
              ] as Array<{ id: StudioPreviewMode; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setPreviewMode(tab.id);
                  if (tab.id === 'exterior') {
                    setActivePreviewEl('exterior_dash');
                  } else if (tab.id === 'topdown_2d') {
                    setActivePreviewEl('gauge_cluster');
                  } else if (activePreviewEl === 'exterior_dash') {
                    setActivePreviewEl('steering_wheel');
                  }
                }}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                  previewMode === tab.id
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-300">
            <span>Test skrętu kierownicy:</span>
            <input
              type="range"
              min={-38}
              max={38}
              value={testSteerDeg}
              onChange={(e) => setTestSteerDeg(Number(e.target.value))}
              className="w-28 h-1.5 accent-sky-400 cursor-pointer"
            />
            <span className="font-mono text-sky-300 w-9 text-right">{testSteerDeg}°</span>
          </div>
        </div>

        {/* Interactive Element Picker + Touch Resize Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/75 px-3 py-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-400 mr-1 inline-flex items-center gap-1">
              <Move className="w-3.5 h-3.5 text-sky-400" />
              Wybierz element:
            </span>
            {previewElementOptions.map((opt) => {
              const selected = activePreviewEl === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setActivePreviewEl(opt.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors border ${
                    selected
                      ? 'bg-sky-600/90 border-sky-400 text-white shadow-sm'
                      : 'bg-slate-950/70 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      opt.ready ? 'bg-emerald-400' : 'bg-slate-500'
                    }`}
                  />
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {activeOptionInfo && (
              <span className="font-mono text-[10px] text-sky-300 bg-slate-950/80 border border-slate-800 rounded-md px-2 py-1">
                {activeOptionInfo.metricText}
              </span>
            )}
            <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-950 overflow-hidden">
              <button
                type="button"
                title="Pomniejsz wybrany element"
                onClick={() => nudgeActiveElementSize(-1)}
                className="min-w-[30px] min-h-[28px] inline-flex items-center justify-center text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 text-[10px] font-semibold text-slate-400 border-x border-slate-800">
                Rozmiar
              </span>
              <button
                type="button"
                title="Powiększ wybrany element"
                onClick={() => nudgeActiveElementSize(1)}
                className="min-w-[30px] min-h-[28px] inline-flex items-center justify-center text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div
          ref={previewStageRef}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerEnd}
          onPointerCancel={handleStagePointerEnd}
          className="relative h-64 sm:h-80 w-full rounded-2xl border border-slate-700/80 overflow-hidden bg-gradient-to-b from-sky-900/70 via-slate-800 to-slate-950 shadow-inner touch-none select-none cursor-grab active:cursor-grabbing"
        >
          {/* Simulated Road / Scene Backdrop */}
          <div
            className="absolute inset-0 opacity-60 pointer-events-none"
            style={{
              background:
                previewMode === 'topdown_2d'
                  ? 'linear-gradient(90deg, #1e293b 0%, #1e293b 36%, #334155 36%, #334155 64%, #1e293b 64%, #1e293b 100%)'
                  : 'linear-gradient(180deg, #0f172a 0%, #1e3a5f 38%, #334155 56%, #0f172a 100%)',
            }}
          />
          {previewMode !== 'topdown_2d' && (
            <div
              className="absolute left-1/2 -translate-x-1/2 bottom-0 w-3/4 h-1/2 opacity-40 pointer-events-none"
              style={{
                clipPath: 'polygon(42% 0%, 58% 0%, 100% 100%, 0% 100%)',
                background: 'linear-gradient(180deg, #475569 0%, #0f172a 100%)',
              }}
            />
          )}

          {/* Cockpit 3D Preview */}
          {previewMode === 'cockpit' && (
            <>
              {/* Live Under-Dash & Under-Steering-Wheel Backdrop Preview (strictly BEHIND dashboard & wheel) */}
              <div
                data-under-dash-backdrop="studio"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] border-t shadow-[0_-10px_28px_rgba(0,0,0,0.62)] transition-colors duration-200"
                style={{
                  height: `${Math.max(22, Math.round(dashLayout.heightPct * 0.78))}%`,
                  borderTopLeftRadius: '34% 20px',
                  borderTopRightRadius: '34% 20px',
                  ...getUnderDashBackdropCss(
                    previewBackdropId ||
                      selectedCar?.config.underDashBackdropId ||
                      DEFAULT_UNDER_DASH_BACKDROP_ID
                  ),
                }}
              />
              {(cockpitUrl || activePreviewEl === 'dashboard') && (
                <div
                  onPointerDown={(e) => beginPreviewGesture(e, 'dashboard', 'drag')}
                  className={`absolute bottom-0 z-10 ${
                    activePreviewEl === 'dashboard'
                      ? 'ring-2 ring-sky-400 ring-inset shadow-[0_0_0_1px_rgba(56,189,248,0.4)]'
                      : 'hover:ring-1 hover:ring-white/35'
                  }`}
                  style={{
                    left: `${50 + dashLayout.xPct}%`,
                    width: `${dashLayout.widthPct}%`,
                    height: `${dashLayout.heightPct}%`,
                    transform: `translate(-50%, ${dashLayout.yPct}%)`,
                  }}
                >
                  {cockpitUrl ? (
                    <img
                      src={cockpitUrl}
                      alt="Podgląd kokpitu"
                      draggable={false}
                      className="w-full h-full object-bottom pointer-events-none"
                      style={{ objectFit: dashLayout.objectFit }}
                    />
                  ) : (
                    <div className="w-full h-full border-2 border-dashed border-sky-400/60 bg-slate-900/55 flex items-center justify-center text-[11px] text-sky-200 pointer-events-none">
                      Obszar deski rozdzielczej (wgraj zdjęcie poniżej)
                    </div>
                  )}
                  {cockpitUrl &&
                    ambientCaps.hasAmbientLighting &&
                    ledCfg.enabled &&
                    ledCfg.zones
                      .filter((z) => z.enabled)
                      .map((zone) => (
                        <RealisticAmbientLedStrip
                          key={zone.id}
                          zone={zone}
                          colorHex={ledCfg.colorHex}
                          colorMode={ledCfg.colorMode}
                          secondaryColorHex={ledCfg.secondaryColorHex}
                          tertiaryColorHex={ledCfg.tertiaryColorHex}
                          mode={ledCfg.mode}
                          pulseSpeedPct={ledCfg.pulseSpeedPct}
                          rpmRatio={0.25}
                          brightnessPct={ledCfg.brightnessPct}
                          isNight={true}
                        />
                      ))}
                  {activePreviewEl === 'dashboard' && (
                    <>
                      <span className="absolute top-1.5 left-2 rounded bg-sky-600/90 px-1.5 py-0.5 text-[9px] font-bold text-white shadow pointer-events-none">
                        Deska · {dashLayout.widthPct}×{dashLayout.heightPct}%
                      </span>
                      <button
                        type="button"
                        aria-label="Powiększ lub pomniejsz deskę"
                        onPointerDown={(e) => beginPreviewGesture(e, 'dashboard', 'resize')}
                        className="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-lg bg-sky-500 text-white border border-white/80 shadow-lg flex items-center justify-center cursor-nwse-resize touch-none"
                      >
                        <Maximize2 className="w-3.5 h-3.5 rotate-90" />
                      </button>
                    </>
                  )}
                </div>
              )}

              {!cockpitUrl && activePreviewEl !== 'dashboard' && (
                <div className="absolute inset-x-0 bottom-4 text-center text-xs text-slate-400 pointer-events-none">
                  Wgraj zdjęcie kokpitu poniżej, aby zobaczyć podgląd.
                </div>
              )}

              {((gaugeUrl && gaugeCfg.enabled) || activePreviewEl === 'gauge_cluster') && (
                <div
                  onPointerDown={(e) => beginPreviewGesture(e, 'gauge_cluster', 'drag')}
                  className={`absolute rounded-lg bg-slate-950/90 shadow-lg ${
                    activePreviewEl === 'gauge_cluster'
                      ? 'z-30 ring-2 ring-emerald-400 border border-emerald-300'
                      : 'z-20 border border-white/25 hover:border-emerald-300/70'
                  }`}
                  style={{
                    left: `${gaugeCfg.xPct}%`,
                    top: `${gaugeCfg.yPct}%`,
                    width: `${syncedDims.gaugeWidthPx}px`,
                    opacity: gaugeCfg.opacityPct / 100,
                    transform: 'translate(-50%, -50%)',
                  }}
                >
                  {gaugeUrl ? (
                    <img
                      src={gaugeUrl}
                      alt="Licznik"
                      draggable={false}
                      className="w-full object-cover rounded-lg pointer-events-none block"
                      style={{ height: `${syncedDims.gaugeHeightPx}px` }}
                    />
                  ) : (
                    <div
                      className="w-full rounded-lg border border-dashed border-emerald-400/70 flex items-center justify-center text-[10px] text-emerald-200 px-2 text-center pointer-events-none"
                      style={{ height: `${syncedDims.gaugeHeightPx}px` }}
                    >
                      Pozycja licznika
                    </div>
                  )}
                  <span className="absolute bottom-0.5 right-1 rounded bg-black/75 px-1 text-[9px] font-mono font-bold text-emerald-300 pointer-events-none">
                    118 km/h
                  </span>
                  {activePreviewEl === 'gauge_cluster' && (
                    <>
                      <span className="absolute -top-4 left-0 rounded bg-emerald-600 px-1.5 py-0.5 text-[9px] font-bold text-white shadow whitespace-nowrap pointer-events-none">
                        Licznik · {gaugeCfg.scalePct}%
                      </span>
                      <button
                        type="button"
                        aria-label="Powiększ lub pomniejsz licznik"
                        onPointerDown={(e) => beginPreviewGesture(e, 'gauge_cluster', 'resize')}
                        className="absolute -bottom-2.5 -right-2.5 w-6 h-6 rounded-md bg-emerald-500 text-white border border-white shadow-lg flex items-center justify-center cursor-nwse-resize touch-none"
                      >
                        <Maximize2 className="w-3 h-3 rotate-90" />
                      </button>
                    </>
                  )}
                </div>
              )}

              {((naviUrl && naviCfg.enabled) || activePreviewEl === 'navi_screen') && (
                <div
                  onPointerDown={(e) => beginPreviewGesture(e, 'navi_screen', 'drag')}
                  className={`absolute rounded-lg bg-slate-950/90 shadow-lg ${
                    activePreviewEl === 'navi_screen'
                      ? 'z-30 ring-2 ring-sky-400 border border-sky-300'
                      : 'z-20 border border-sky-400/50 hover:border-sky-300'
                  }`}
                  style={{
                    left: `${naviCfg.xPct}%`,
                    top: `${naviCfg.yPct}%`,
                    width: `${syncedDims.naviWidthPx}px`,
                    opacity: naviCfg.opacityPct / 100,
                    transform: 'translate(-50%, -50%)',
                  }}
                >
                  {naviUrl ? (
                    <img
                      src={naviUrl}
                      alt="Nawigacja"
                      draggable={false}
                      className="w-full object-cover rounded-lg pointer-events-none block"
                      style={{ height: `${syncedDims.naviHeightPx}px` }}
                    />
                  ) : (
                    <div
                      className="w-full rounded-lg border border-dashed border-sky-400/70 flex items-center justify-center text-[10px] text-sky-200 px-2 text-center pointer-events-none"
                      style={{ height: `${syncedDims.naviHeightPx}px` }}
                    >
                      Pozycja nawigacji
                    </div>
                  )}
                  <span className="absolute bottom-0.5 left-1 rounded bg-black/75 px-1 text-[8px] font-mono font-semibold text-sky-200 pointer-events-none">
                    DK-92 · 90 km/h
                  </span>
                  {activePreviewEl === 'navi_screen' && (
                    <>
                      <span className="absolute -top-4 left-0 rounded bg-sky-600 px-1.5 py-0.5 text-[9px] font-bold text-white shadow whitespace-nowrap pointer-events-none">
                        Nawigacja · {naviCfg.scalePct}%
                      </span>
                      <button
                        type="button"
                        aria-label="Powiększ lub pomniejsz nawigację"
                        onPointerDown={(e) => beginPreviewGesture(e, 'navi_screen', 'resize')}
                        className="absolute -bottom-2.5 -right-2.5 w-6 h-6 rounded-md bg-sky-500 text-white border border-white shadow-lg flex items-center justify-center cursor-nwse-resize touch-none"
                      >
                        <Maximize2 className="w-3 h-3 rotate-90" />
                      </button>
                    </>
                  )}
                </div>
              )}

              {((wheelUrl && (effectiveCfg.dashboardOnlyMode || wheelCfg.enabled)) ||
                activePreviewEl === 'steering_wheel') && (
                <div
                  onPointerDown={(e) => beginPreviewGesture(e, 'steering_wheel', 'drag')}
                  className={`absolute ${
                    activePreviewEl === 'steering_wheel'
                      ? 'z-30 rounded-full ring-2 ring-dashed ring-amber-400 bg-amber-400/5'
                      : 'z-20'
                  }`}
                  style={{
                    left: `${wheelCfg.xPct}%`,
                    top: `${wheelCfg.yPct}%`,
                    width: `${syncedDims.wheelPx}px`,
                    height: `${syncedDims.wheelPx}px`,
                    transform: 'translate(-50%, -50%)',
                  }}
                >
                  {wheelUrl ? (
                    <img
                      src={wheelUrl}
                      alt="Kierownica"
                      draggable={false}
                      className="w-full h-full object-contain pointer-events-none drop-shadow-[0_10px_22px_rgba(0,0,0,0.85)] transition-transform duration-75"
                      style={{
                        transform: `rotate(${wheelPreviewRot.toFixed(1)}deg)`,
                      }}
                    />
                  ) : (
                    <div
                      className="w-full h-full rounded-full border-2 border-dashed border-amber-400/80 flex items-center justify-center text-[10px] font-semibold text-amber-200 text-center px-2 pointer-events-none"
                      style={{
                        transform: `rotate(${wheelPreviewRot.toFixed(1)}deg)`,
                      }}
                    >
                      Kierownica
                    </div>
                  )}
                  {activePreviewEl === 'steering_wheel' && (
                    <>
                      <span className="absolute -top-4 left-1/2 -translate-x-1/2 rounded bg-amber-600 px-1.5 py-0.5 text-[9px] font-bold text-white shadow whitespace-nowrap pointer-events-none">
                        Kierownica · {wheelCfg.sizePx} px
                      </span>
                      <button
                        type="button"
                        aria-label="Powiększ lub pomniejsz kierownicę"
                        onPointerDown={(e) => beginPreviewGesture(e, 'steering_wheel', 'resize')}
                        className="absolute bottom-0 right-0 w-7 h-7 rounded-lg bg-amber-500 text-slate-950 border border-white shadow-lg flex items-center justify-center cursor-nwse-resize touch-none"
                      >
                        <Maximize2 className="w-3.5 h-3.5 rotate-90" />
                      </button>
                    </>
                  )}
                </div>
              )}
            </>
          )}

          {/* Exterior Bottom Private Dashboard Preview */}
          {previewMode === 'exterior' && (
            <>
              <div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-24 h-12 rounded-xl bg-slate-700 border border-slate-500 flex items-center justify-center text-[10px] font-semibold text-slate-200 shadow-xl pointer-events-none">
                Pojazd
              </div>
              {(extDashCfg.enabled && cockpitUrl) || activePreviewEl === 'exterior_dash' ? (
                <div
                  onPointerDown={(e) => beginPreviewGesture(e, 'exterior_dash', 'drag')}
                  className={`absolute rounded-t-2xl bg-slate-950/90 shadow-2xl ${
                    activePreviewEl === 'exterior_dash'
                      ? 'ring-2 ring-amber-400 border border-amber-300'
                      : 'border border-white/25'
                  }`}
                  style={{
                    left: `${extDashCfg.xPct}%`,
                    bottom: `${syncedDims.extBottomOffsetPx}px`,
                    width: `${extDashCfg.widthPct}%`,
                    height: `${extDashCfg.heightPct}%`,
                    opacity: extDashCfg.opacityPct / 100,
                    transform: 'translateX(-50%)',
                  }}
                >
                  {cockpitUrl ? (
                    <img
                      src={cockpitUrl}
                      alt="Dashboard zewnętrzny"
                      draggable={false}
                      className="w-full h-full object-bottom rounded-t-2xl pointer-events-none"
                      style={{ objectFit: dashLayout.objectFit }}
                    />
                  ) : (
                    <div className="w-full h-full rounded-t-2xl border border-dashed border-amber-400/70 flex items-center justify-center text-[10px] text-amber-200 pointer-events-none">
                      Dashboard zewnętrzny (wgraj kokpit)
                    </div>
                  )}
                  {wheelUrl && (effectiveCfg.dashboardOnlyMode || wheelCfg.enabled) && (
                    <img
                      src={wheelUrl}
                      alt="Kierownica"
                      draggable={false}
                      className="absolute object-contain pointer-events-none"
                      style={{
                        left: `${wheelCfg.xPct}%`,
                        top: '72%',
                        width: `${syncedDims.extWheelPx}px`,
                        height: `${syncedDims.extWheelPx}px`,
                        transform: `translate(-50%, -50%) rotate(${wheelPreviewRot.toFixed(1)}deg)`,
                      }}
                    />
                  )}
                  <span className="absolute top-1 left-2 rounded bg-amber-600/90 px-1.5 py-0.5 text-[9px] font-bold text-white shadow pointer-events-none">
                    Dashboard · {extDashCfg.widthPct}×{extDashCfg.heightPct}%
                  </span>
                  <button
                    type="button"
                    aria-label="Powiększ lub pomniejsz dashboard zewnętrzny"
                    onPointerDown={(e) => beginPreviewGesture(e, 'exterior_dash', 'resize')}
                    className="absolute bottom-1 right-1 w-7 h-7 rounded-lg bg-amber-500 text-slate-950 border border-white shadow-lg flex items-center justify-center cursor-nwse-resize touch-none"
                  >
                    <Maximize2 className="w-3.5 h-3.5 rotate-90" />
                  </button>
                </div>
              ) : (
                <div className="absolute inset-x-0 bottom-5 text-center text-xs text-slate-300 pointer-events-none">
                  {!extDashCfg.enabled
                    ? 'Włącz opcję "Dashboard w widoku z zewnątrz", aby wyświetlić go na dole ekranu.'
                    : 'Wgraj zdjęcie kokpitu, aby zobaczyć dashboard zewnętrzny.'}
                </div>
              )}
            </>
          )}

          {/* 2D Top-Down Gauge Preview */}
          {previewMode === 'topdown_2d' && (
            <>
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-24 rounded-xl bg-sky-500/80 border-2 border-white shadow-2xl flex items-center justify-center text-[9px] font-bold text-white pointer-events-none">
                AUTO
              </div>
              {gaugeUrl && gaugeCfg.showIn2DTopDown && gaugeCfg.enabled ? (
                <div
                  onPointerDown={(e) => beginPreviewGesture(e, 'gauge_cluster', 'drag')}
                  className="absolute top-3 left-1/2 -translate-x-1/2 rounded-xl border-2 border-emerald-400 bg-slate-950/95 shadow-2xl"
                  style={{
                    width: `${syncedDims.topDownGaugeWidthPx}px`,
                  }}
                >
                  <img
                    src={gaugeUrl}
                    alt="Licznik 2D"
                    draggable={false}
                    className="w-full object-cover rounded-xl pointer-events-none block"
                    style={{ height: `${syncedDims.topDownGaugeHeightPx}px` }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 flex items-end justify-between px-2.5 py-1 rounded-xl pointer-events-none">
                    <span className="font-mono text-xs font-black text-white">118 km/h</span>
                    <span className="font-mono text-[10px] font-bold text-emerald-300">D4 · 3200 RPM</span>
                  </div>
                  <button
                    type="button"
                    aria-label="Powiększ lub pomniejsz licznik 2D"
                    onPointerDown={(e) => beginPreviewGesture(e, 'gauge_cluster', 'resize')}
                    className="absolute -bottom-2.5 -right-2.5 w-6 h-6 rounded-md bg-emerald-500 text-white border border-white shadow-lg flex items-center justify-center cursor-nwse-resize touch-none"
                  >
                    <Maximize2 className="w-3 h-3 rotate-90" />
                  </button>
                </div>
              ) : (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 rounded-lg bg-slate-950/85 border border-slate-700 px-3 py-1.5 text-[11px] text-slate-300 pointer-events-none">
                  Wgraj własny licznik i zaznacz „Pokaż też w widoku 2D z lotu ptaka”.
                </div>
              )}
            </>
          )}
        </div>

        <p className="text-[11px] text-slate-400">
          Dotknij element na podglądzie (lub wybierz przycisk powyżej) i przeciągnij palcem, aby zmienić pozycję. Szczypnij dwoma palcami albo pociągnij róg ↘, aby powiększyć lub pomniejszyć.
        </p>
      </div>

      {/* Upload Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {renderUploadCard(
          'cockpit',
          'Kokpit / Deska rozdzielcza',
          'Główne zdjęcie wnętrza widoczne w kamerze kierowcy.',
          <Car className="w-4 h-4" />
        )}
        {renderUploadCard(
          'steering_wheel',
          'Osobna kierownica (PNG)',
          'Obraca się podczas skrętu (najlepiej przezroczyste tło PNG/WebP).',
          <Compass className="w-4 h-4" />
        )}
        {renderUploadCard(
          'gauge_cluster',
          'Własny licznik / zegary',
          'Wyświetlany na desce i opcjonalnie w widoku 2D z lotu ptaka.',
          <Gauge className="w-4 h-4" />
        )}
        {renderUploadCard(
          'navi_screen',
          'System nawigacyjny',
          'Własne zdjęcie ekranu nawigacji / multimediów na kokpicie.',
          <Navigation className="w-4 h-4" />
        )}
      </div>

      {/* Purchasable Under-Dash & Under-Steering-Wheel Backdrop Picker (20 colors & materials) */}
      {selectedCar && (() => {
        const activeSavedBackdropId =
          selectedCar.config.underDashBackdropId || DEFAULT_UNDER_DASH_BACKDROP_ID;
        const shownBackdropId = previewBackdropId || activeSavedBackdropId;
        const shownOpt = getUnderDashBackdropById(shownBackdropId);
        const shownUnlocked = isUnderDashBackdropUnlocked(selectedCar, shownOpt.id);
        const isCurrentActive = shownOpt.id === activeSavedBackdropId;
        const curBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
        const curCash = typeof save.cashBalance === 'number' ? save.cashBalance : 0;

        const handleApplyBackdrop = () => {
          const res = purchaseUnderDashBackdropForCar(
            save,
            selectedCar.id,
            shownOpt.id,
            backdropPayMethod
          );
          if (res.ok) {
            onUpdateSave(res.nextState);
            setPreviewBackdropId(null);
          }
          setStatusMsg({ ok: res.ok, text: res.message });
        };

        return (
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wide">
                  Tło pod deską rozdzielczą i kierownicą
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Zakrywa puste miejsce pod deską i kierownicą (nie zasłania kokpitu). Kliknij kolor, aby zobaczyć podgląd na żywo.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!shownUnlocked && shownOpt.price > 0 && (
                  <div className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setBackdropPayMethod('bank')}
                      className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                        backdropPayMethod === 'bank'
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Bank ({formatPLN(curBank)})
                    </button>
                    <button
                      type="button"
                      onClick={() => setBackdropPayMethod('cash')}
                      className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                        backdropPayMethod === 'cash'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Gotówka ({formatPLN(curCash)})
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  disabled={isCurrentActive}
                  onClick={handleApplyBackdrop}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                    isCurrentActive
                      ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-default'
                      : shownUnlocked
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                  }`}
                >
                  {isCurrentActive
                    ? `Aktywne: ${shownOpt.shortName}`
                    : shownUnlocked
                      ? `Ustaw: ${shownOpt.shortName} (0 zł)`
                      : `Kup i ustaw: ${shownOpt.shortName} (${formatPLN(shownOpt.price)})`}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2">
              {UNDER_DASH_BACKDROP_CATALOG.map((opt) => {
                const picked = shownOpt.id === opt.id;
                const unlocked = isUnderDashBackdropUnlocked(selectedCar, opt.id);
                const isActive = opt.id === activeSavedBackdropId;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.description}
                    onClick={() => setPreviewBackdropId(opt.id)}
                    className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-colors cursor-pointer ${
                      picked
                        ? 'border-sky-400 bg-sky-500/20 text-white'
                        : isActive
                          ? 'border-emerald-500/60 bg-emerald-950/30 text-slate-100'
                          : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded border shrink-0 shadow-inner"
                      style={getUnderDashBackdropCss(opt.id)}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10.5px] font-semibold truncate">{opt.shortName}</p>
                      <p className="text-[9.5px] font-mono text-slate-400 truncate">
                        {isActive
                          ? 'Aktywne'
                          : unlocked
                            ? 'Kupione'
                            : formatPLN(opt.price)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Dashboard Layout & Dashboard-Only Mode */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-white uppercase tracking-wide">
              Deska rozdzielcza — rozmiar i wyświetlanie
            </h3>
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.cockpitApplied}
                onChange={(e) => updateCfg((prev) => ({ ...prev, cockpitApplied: e.target.checked }))}
                className="accent-sky-500 rounded"
              />
              Aktywny kokpit
            </label>
          </div>

          <label className="flex items-start gap-2 rounded-lg border border-slate-700/80 bg-slate-950/60 p-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(cfg.dashboardOnlyMode)}
              onChange={(e) =>
                updateCfg((prev) => ({
                  ...prev,
                  dashboardOnlyMode: e.target.checked,
                  steeringWheel: {
                    ...prev.steeringWheel!,
                    enabled: e.target.checked ? true : prev.steeringWheel!.enabled,
                  },
                }))
              }
              className="mt-0.5 accent-sky-500 rounded"
            />
            <div>
              <p className="text-xs font-semibold text-white">
                Sama deska rozdzielcza + osobna kierownica
              </p>
              <p className="text-[10px] text-slate-400">
                Użyj zdjęcia deski bez kierownicy oraz osobnego zdjęcia kierownicy, które będzie się obracać.
              </p>
            </div>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SliderRow
              label="Szerokość deski"
              value={dashLayout.widthPct}
              min={50}
              max={130}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  dashboardLayout: { ...prev.dashboardLayout!, widthPct: v },
                }))
              }
            />
            <SliderRow
              label="Wysokość deski"
              value={dashLayout.heightPct}
              min={28}
              max={82}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  dashboardLayout: { ...prev.dashboardLayout!, heightPct: v },
                }))
              }
            />
            <SliderRow
              label="Przesunięcie poziome (X)"
              value={dashLayout.xPct}
              min={-25}
              max={25}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  dashboardLayout: { ...prev.dashboardLayout!, xPct: v },
                }))
              }
            />
            <SliderRow
              label="Przesunięcie pionowe (Y)"
              value={dashLayout.yPct}
              min={-20}
              max={20}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  dashboardLayout: { ...prev.dashboardLayout!, yPct: v },
                }))
              }
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <span className="text-[11px] text-slate-300">Dopasowanie obrazu:</span>
            {(['cover', 'contain', 'fill'] as const).map((fit) => (
              <button
                key={fit}
                type="button"
                onClick={() =>
                  updateCfg((prev) => ({
                    ...prev,
                    dashboardLayout: { ...prev.dashboardLayout!, objectFit: fit },
                  }))
                }
                className={`rounded-md px-2.5 py-1 text-[10px] font-semibold cursor-pointer ${
                  dashLayout.objectFit === fit
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {fit === 'cover' ? 'Wypełnij (cover)' : fit === 'contain' ? 'Cała deska (contain)' : 'Rozciągnij (fill)'}
              </button>
            ))}
          </div>
        </div>

        {/* Steering Wheel Controls */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-sky-400" />
              Osobna obrotowa kierownica
            </h3>
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={wheelCfg.enabled}
                onChange={(e) =>
                  updateCfg((prev) => ({
                    ...prev,
                    steeringWheel: { ...prev.steeringWheel!, enabled: e.target.checked },
                  }))
                }
                className="accent-sky-500 rounded"
              />
              Włączona
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SliderRow
              label="Pozycja pozioma (X)"
              value={wheelCfg.xPct}
              min={10}
              max={90}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  steeringWheel: { ...prev.steeringWheel!, xPct: v },
                }))
              }
            />
            <SliderRow
              label="Pozycja pionowa (Y)"
              value={wheelCfg.yPct}
              min={40}
              max={98}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  steeringWheel: { ...prev.steeringWheel!, yPct: v },
                }))
              }
            />
            <SliderRow
              label="Rozmiar kierownicy"
              value={wheelCfg.sizePx}
              min={110}
              max={380}
              unit=" px"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  steeringWheel: { ...prev.steeringWheel!, sizePx: v },
                }))
              }
            />
            <SliderRow
              label="Maks. kąt obrotu"
              value={wheelCfg.maxRotationDeg}
              min={90}
              max={450}
              step={15}
              unit="°"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  steeringWheel: { ...prev.steeringWheel!, maxRotationDeg: v },
                }))
              }
            />
          </div>
        </div>

        {/* Custom Gauge Cluster */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-emerald-400" />
              Własny licznik / zegary
            </h3>
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={gaugeCfg.enabled}
                onChange={(e) =>
                  updateCfg((prev) => ({
                    ...prev,
                    customGauge: { ...prev.customGauge!, enabled: e.target.checked },
                  }))
                }
                className="accent-emerald-500 rounded"
              />
              Aktywny
            </label>
          </div>
          <label className="flex items-center gap-2 text-[11px] text-emerald-200 bg-emerald-950/35 border border-emerald-800/50 rounded-lg px-2.5 py-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={gaugeCfg.showIn2DTopDown}
              onChange={(e) =>
                updateCfg((prev) => ({
                  ...prev,
                  customGauge: { ...prev.customGauge!, showIn2DTopDown: e.target.checked },
                }))
              }
              className="accent-emerald-500 rounded"
            />
            Pokaż zapisany wygląd licznika także w widoku 2D z lotu ptaka
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SliderRow
              label="Pozycja pozioma (X)"
              value={gaugeCfg.xPct}
              min={8}
              max={92}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  customGauge: { ...prev.customGauge!, xPct: v },
                }))
              }
            />
            <SliderRow
              label="Pozycja pionowa (Y)"
              value={gaugeCfg.yPct}
              min={30}
              max={94}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  customGauge: { ...prev.customGauge!, yPct: v },
                }))
              }
            />
            <SliderRow
              label="Skala licznika"
              value={gaugeCfg.scalePct}
              min={45}
              max={180}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  customGauge: { ...prev.customGauge!, scalePct: v },
                }))
              }
            />
            <SliderRow
              label="Przezroczystość"
              value={gaugeCfg.opacityPct}
              min={40}
              max={100}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  customGauge: { ...prev.customGauge!, opacityPct: v },
                }))
              }
            />
          </div>
        </div>

        {/* Custom Navigation Screen */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5 text-sky-400" />
              Własny system nawigacyjny
            </h3>
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={naviCfg.enabled}
                onChange={(e) =>
                  updateCfg((prev) => ({
                    ...prev,
                    customNavi: { ...prev.customNavi!, enabled: e.target.checked },
                  }))
                }
                className="accent-sky-500 rounded"
              />
              Aktywny
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SliderRow
              label="Pozycja pozioma (X)"
              value={naviCfg.xPct}
              min={10}
              max={90}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  customNavi: { ...prev.customNavi!, xPct: v },
                }))
              }
            />
            <SliderRow
              label="Pozycja pionowa (Y)"
              value={naviCfg.yPct}
              min={25}
              max={90}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  customNavi: { ...prev.customNavi!, yPct: v },
                }))
              }
            />
            <SliderRow
              label="Skala ekranu"
              value={naviCfg.scalePct}
              min={50}
              max={175}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  customNavi: { ...prev.customNavi!, scalePct: v },
                }))
              }
            />
            <SliderRow
              label="Przezroczystość"
              value={naviCfg.opacityPct}
              min={40}
              max={100}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  customNavi: { ...prev.customNavi!, opacityPct: v },
                }))
              }
            />
          </div>
        </div>

        {/* Exterior View Private Dashboard */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-amber-400" />
              Dashboard z prywatnych zdjęć (na zewnątrz)
            </h3>
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={extDashCfg.enabled}
                onChange={(e) =>
                  updateCfg((prev) => ({
                    ...prev,
                    exteriorDashboard: { ...prev.exteriorDashboard!, enabled: e.target.checked },
                  }))
                }
                className="accent-amber-500 rounded"
              />
              Pokaż na dole ekranu
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SliderRow
              label="Pozycja pozioma (X)"
              value={extDashCfg.xPct}
              min={15}
              max={85}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  exteriorDashboard: { ...prev.exteriorDashboard!, xPct: v },
                }))
              }
            />
            <SliderRow
              label="Odstęp od dołu ekranu"
              value={extDashCfg.bottomOffsetPx}
              min={0}
              max={180}
              unit=" px"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  exteriorDashboard: { ...prev.exteriorDashboard!, bottomOffsetPx: v },
                }))
              }
            />
            <SliderRow
              label="Szerokość"
              value={extDashCfg.widthPct}
              min={30}
              max={100}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  exteriorDashboard: { ...prev.exteriorDashboard!, widthPct: v },
                }))
              }
            />
            <SliderRow
              label="Wysokość"
              value={extDashCfg.heightPct}
              min={14}
              max={48}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  exteriorDashboard: { ...prev.exteriorDashboard!, heightPct: v },
                }))
              }
            />
            <SliderRow
              label="Widoczność (krycie)"
              value={extDashCfg.opacityPct}
              min={35}
              max={100}
              unit="%"
              onChange={(v) =>
                updateCfg((prev) => ({
                  ...prev,
                  exteriorDashboard: { ...prev.exteriorDashboard!, opacityPct: v },
                }))
              }
            />
          </div>
        </div>

        {/* Ambient LED Controls */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-white uppercase tracking-wide flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" />
              Oświetlenie Ambient LED
            </h3>
            {ambientCaps.hasAmbientLighting && (
              <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ledCfg.enabled}
                  onChange={(e) =>
                    updateCfg((prev) => ({
                      ...prev,
                      ambientLed: { ...prev.ambientLed!, enabled: e.target.checked },
                    }))
                  }
                  className="accent-fuchsia-500 rounded"
                />
                Włączone
              </label>
            )}
          </div>

          {!ambientCaps.hasAmbientLighting ? (
            <p className="text-xs text-slate-400 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              Ten pojazd nie posiada fabrycznego oświetlenia Ambient LED. Wybierz nowszy model lub
              pojazd z pakietem oświetlenia wnętrza, aby skonfigurować listwy LED.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-slate-300">Kolor:</span>
                {LED_PRESET_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() =>
                      updateCfg((prev) => ({
                        ...prev,
                        ambientLed: { ...prev.ambientLed!, colorHex: hex },
                      }))
                    }
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                      ledCfg.colorHex.toLowerCase() === hex.toLowerCase()
                        ? 'border-white scale-110'
                        : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  type="color"
                  value={ledCfg.colorHex}
                  onChange={(e) =>
                    updateCfg((prev) => ({
                      ...prev,
                      ambientLed: { ...prev.ambientLed!, colorHex: e.target.value },
                    }))
                  }
                  className="w-7 h-6 rounded cursor-pointer bg-transparent border-0"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {LED_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      updateCfg((prev) => ({
                        ...prev,
                        ambientLed: { ...prev.ambientLed!, mode: m.id },
                      }))
                    }
                    className={`rounded-md px-2.5 py-1 text-[10px] font-semibold cursor-pointer ${
                      (ledCfg.mode ?? 'static') === m.id
                        ? 'bg-fuchsia-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <SliderRow
                label="Jasność listew LED"
                value={ledCfg.brightnessPct}
                min={15}
                max={100}
                unit="%"
                onChange={(v) =>
                  updateCfg((prev) => ({
                    ...prev,
                    ambientLed: { ...prev.ambientLed!, brightnessPct: v },
                  }))
                }
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
