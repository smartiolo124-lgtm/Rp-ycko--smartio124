import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  Grid3x3,
  Link2,
  Move,
  RotateCcw,
  Unlink2,
  X,
} from 'lucide-react';
import { OwnedCar, resolveCustomVehicleSceneryConfig } from '../game/cars';
import {
  CustomAmbientLedZoneConfig,
  CustomSceneWidgetLayout,
  CustomVehicleSceneryConfig,
} from '../game/types';

export type LayoutEditorFilterGroup = 'all' | 'cockpit' | 'mirrors' | 'controls';

export interface SceneryLayoutEditorOverlayProps {
  mode: 'cockpit' | 'top_down';
  car: OwnedCar;
  hasCustomCockpitPhoto: boolean;
  hasCustomWheelPhoto: boolean;
  hasCustomGaugePhoto: boolean;
  hasCustomNaviPhoto: boolean;
  hasAmbientLighting: boolean;
  draftConfig: CustomVehicleSceneryConfig;
  onChangeDraft: (next: CustomVehicleSceneryConfig) => void;
  onSave: () => void;
  onCancel: () => void;
}

type EditableElementGroup = 'cockpit' | 'mirrors' | 'controls';

interface EditableBox {
  id: string;
  label: string;
  shortLabel: string;
  group: EditableElementGroup;
  colorClass: string;
  borderHex: string;
  xPct: number; // box center X (0..100)
  yPct: number; // box center Y (0..100)
  widthPct: number; // visual handle width (% of viewport)
  heightPct: number; // visual handle height (% of viewport)
  scalePct: number; // displayed scale / size metric
  scaleMin: number;
  scaleMax: number;
  scaleUnit: '%' | 'px';
  enabled?: boolean;
  canToggle?: boolean;
  isLedZone?: boolean;
  ledZoneId?: string;
  ledWidthPct?: number;
  ledAngleDeg?: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function snapCenter(v: number, threshold = 1.2): number {
  return Math.abs(v - 50) <= threshold ? 50 : v;
}

function getWidgetLayout(
  cfg: CustomVehicleSceneryConfig,
  key: 'turnSignals' | 'pedals' | 'shifter' | 'ignition' | 'controlsHud'
): CustomSceneWidgetLayout {
  const defaults: Record<typeof key, CustomSceneWidgetLayout> = {
    turnSignals: { xPct: 50, yPct: 95, scalePct: 100, customized: false },
    pedals: { xPct: 90, yPct: 90, scalePct: 100, customized: false },
    shifter: { xPct: 90, yPct: 77, scalePct: 100, customized: false },
    ignition: { xPct: 45, yPct: 84, scalePct: 100, customized: false },
    controlsHud: { xPct: 50, yPct: 90, scalePct: 100, customized: false },
  };
  const cur = cfg[key];
  return {
    xPct: cur?.xPct ?? defaults[key].xPct,
    yPct: cur?.yPct ?? defaults[key].yPct,
    scalePct: cur?.scalePct ?? defaults[key].scalePct,
    customized: cur?.customized ?? false,
  };
}

export const SceneryLayoutEditorOverlay: React.FC<SceneryLayoutEditorOverlayProps> = ({
  mode,
  car,
  hasCustomCockpitPhoto,
  hasCustomWheelPhoto,
  hasCustomGaugePhoto,
  hasCustomNaviPhoto,
  hasAmbientLighting,
  draftConfig,
  onChangeDraft,
  onSave,
  onCancel,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [groupFilter, setGroupFilter] = useState<LayoutEditorFilterGroup>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showGrid, setShowGrid] = useState(true);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const dragStateRef = useRef<{
    id: string;
    kind: 'move' | 'resize';
    startClientX: number;
    startClientY: number;
    startConfig: CustomVehicleSceneryConfig;
    startBox: EditableBox;
    stageW: number;
    stageH: number;
  } | null>(null);

  const resolved = useMemo(
    () => resolveCustomVehicleSceneryConfig(draftConfig, car),
    [draftConfig, car]
  );

  const pairSideMirrors = resolved.pairSideMirrors ?? true;

  // Build list of editable boxes for the active view & vehicle
  const allBoxes = useMemo<EditableBox[]>(() => {
    const list: EditableBox[] = [];

    // Top digital speedometer / cluster (both cockpit & 2D)
    const tc = resolved.topCluster ?? { xPct: 50, yPct: mode === 'cockpit' ? 10 : 8, scalePct: 100 };
    const tcScale = (tc.scalePct ?? 100) / 100;
    list.push({
      id: 'topCluster',
      label: mode === 'cockpit' ? 'Cyfrowy licznik górny' : 'Górny licznik 2D',
      shortLabel: 'Licznik',
      group: 'cockpit',
      colorClass: 'text-sky-200',
      borderHex: '#38bdf8',
      xPct: tc.xPct ?? 50,
      yPct: tc.yPct ?? (mode === 'cockpit' ? 10 : 8),
      widthPct: clamp(30 * tcScale, 14, 58),
      heightPct: clamp(9 * tcScale, 6, 20),
      scalePct: Math.round(tc.scalePct ?? 100),
      scaleMin: 70,
      scaleMax: 150,
      scaleUnit: '%',
    });

    if (mode === 'cockpit') {
      // Mirrors (center, left, right)
      const mCenter = resolved.mirrors?.center;
      const mLeft = resolved.mirrors?.left;
      const mRight = resolved.mirrors?.right;
      const mcScale = (mCenter?.scalePct ?? 100) / 100;
      const mlScale = (mLeft?.scalePct ?? 100) / 100;
      const mrScale = (mRight?.scalePct ?? 100) / 100;

      list.push({
        id: 'mirror.center',
        label: 'Lusterko wsteczne',
        shortLabel: 'Wsteczne',
        group: 'mirrors',
        colorClass: 'text-cyan-200',
        borderHex: '#22d3ee',
        xPct: resolved.mirrorsCustomized || hasCustomCockpitPhoto ? (mCenter?.xPct ?? 50) : 50,
        yPct: resolved.mirrorsCustomized || hasCustomCockpitPhoto ? (mCenter?.yPct ?? 10) : 8,
        widthPct: clamp(22 * mcScale, 10, 42),
        heightPct: clamp(9 * mcScale, 5, 22),
        scalePct: Math.round(mCenter?.scalePct ?? 100),
        scaleMin: 55,
        scaleMax: 185,
        scaleUnit: '%',
        enabled: mCenter?.enabled ?? true,
        canToggle: true,
      });

      list.push({
        id: 'mirror.left',
        label: 'Lusterko lewe',
        shortLabel: 'Lusterko L',
        group: 'mirrors',
        colorClass: 'text-cyan-200',
        borderHex: '#06b6d4',
        xPct: resolved.mirrorsCustomized || hasCustomCockpitPhoto ? (mLeft?.xPct ?? 10) : 10,
        yPct: resolved.mirrorsCustomized || hasCustomCockpitPhoto ? (mLeft?.yPct ?? 46) : 48,
        widthPct: clamp(14 * mlScale, 7, 32),
        heightPct: clamp(11 * mlScale, 6, 26),
        scalePct: Math.round(mLeft?.scalePct ?? 100),
        scaleMin: 55,
        scaleMax: 185,
        scaleUnit: '%',
        enabled: mLeft?.enabled ?? true,
        canToggle: true,
      });

      list.push({
        id: 'mirror.right',
        label: 'Lusterko prawe',
        shortLabel: 'Lusterko P',
        group: 'mirrors',
        colorClass: 'text-cyan-200',
        borderHex: '#06b6d4',
        xPct: resolved.mirrorsCustomized || hasCustomCockpitPhoto ? (mRight?.xPct ?? 90) : 90,
        yPct: resolved.mirrorsCustomized || hasCustomCockpitPhoto ? (mRight?.yPct ?? 46) : 48,
        widthPct: clamp(14 * mrScale, 7, 32),
        heightPct: clamp(11 * mrScale, 6, 26),
        scalePct: Math.round(mRight?.scalePct ?? 100),
        scaleMin: 55,
        scaleMax: 185,
        scaleUnit: '%',
        enabled: mRight?.enabled ?? true,
        canToggle: true,
      });

      // Dashboard (custom uploaded photo vs built-in)
      if (hasCustomCockpitPhoto) {
        const dl = resolved.dashboardLayout ?? {
          widthPct: 100,
          heightPct: 50,
          xPct: 0,
          yPct: 0,
          objectFit: 'cover' as const,
        };
        const hPct = clamp(dl.heightPct ?? 50, 28, 82);
        list.push({
          id: 'dashboardLayout',
          label: 'Deska rozdzielcza (zdjęcie)',
          shortLabel: 'Deska',
          group: 'cockpit',
          colorClass: 'text-amber-200',
          borderHex: '#f59e0b',
          xPct: clamp(50 + (dl.xPct ?? 0), 10, 90),
          yPct: clamp(100 - hPct / 2 + (dl.yPct ?? 0) * 0.5, 25, 92),
          widthPct: clamp((dl.widthPct ?? 100) * 0.92, 36, 98),
          heightPct: clamp(hPct * 0.85, 20, 74),
          scalePct: Math.round(dl.widthPct ?? 100),
          scaleMin: 55,
          scaleMax: 130,
          scaleUnit: '%',
        });
      } else {
        const bd = resolved.builtInCockpit?.dash;
        const dScale = (bd?.scalePct ?? 100) / 100;
        list.push({
          id: 'builtInCockpit.dash',
          label: 'Deska rozdzielcza',
          shortLabel: 'Deska',
          group: 'cockpit',
          colorClass: 'text-amber-200',
          borderHex: '#f59e0b',
          xPct: clamp(50 + (bd?.xPct ?? 0), 15, 85),
          yPct: clamp(78 + (bd?.yPct ?? 0), 40, 94),
          widthPct: clamp(92 * dScale, 44, 98),
          heightPct: clamp(38 * dScale, 20, 62),
          scalePct: Math.round(bd?.scalePct ?? 100),
          scaleMin: 60,
          scaleMax: 140,
          scaleUnit: '%',
        });
      }

      // Steering wheel (custom photo vs built-in)
      if (hasCustomWheelPhoto) {
        const sw = resolved.steeringWheel ?? {
          enabled: true,
          xPct: 31,
          yPct: 81,
          sizePx: 215,
          maxRotationDeg: 270,
        };
        const sizeRatio = clamp((sw.sizePx ?? 215) / 215, 0.5, 1.85);
        list.push({
          id: 'steeringWheel',
          label: 'Kierownica (zdjęcie)',
          shortLabel: 'Kierownica',
          group: 'cockpit',
          colorClass: 'text-emerald-200',
          borderHex: '#10b981',
          xPct: sw.xPct ?? 31,
          yPct: sw.yPct ?? 81,
          widthPct: clamp(22 * sizeRatio, 10, 44),
          heightPct: clamp(28 * sizeRatio, 14, 52),
          scalePct: Math.round(sw.sizePx ?? 215),
          scaleMin: 110,
          scaleMax: 380,
          scaleUnit: 'px',
          enabled: sw.enabled ?? true,
          canToggle: true,
        });
      } else {
        const bw = resolved.builtInCockpit?.wheel;
        const wScale = (bw?.scalePct ?? 100) / 100;
        list.push({
          id: 'builtInCockpit.wheel',
          label: 'Kierownica',
          shortLabel: 'Kierownica',
          group: 'cockpit',
          colorClass: 'text-emerald-200',
          borderHex: '#10b981',
          xPct: bw?.xPct ?? 29,
          yPct: bw?.yPct ?? 86,
          widthPct: clamp(19 * wScale, 9, 40),
          heightPct: clamp(20 * wScale, 10, 42),
          scalePct: Math.round(bw?.scalePct ?? 100),
          scaleMin: 50,
          scaleMax: 185,
          scaleUnit: '%',
        });
      }

      // Gauge cluster (custom photo vs built-in)
      if (hasCustomGaugePhoto) {
        const cg = resolved.customGauge ?? {
          enabled: false,
          xPct: 31,
          yPct: 66,
          scalePct: 100,
          opacityPct: 96,
          showIn2DTopDown: true,
        };
        const cgScale = (cg.scalePct ?? 100) / 100;
        list.push({
          id: 'customGauge',
          label: 'Licznik zegarów (zdjęcie)',
          shortLabel: 'Zegary',
          group: 'cockpit',
          colorClass: 'text-indigo-200',
          borderHex: '#818cf8',
          xPct: cg.xPct ?? 31,
          yPct: cg.yPct ?? 66,
          widthPct: clamp(20 * cgScale, 9, 44),
          heightPct: clamp(14 * cgScale, 7, 32),
          scalePct: Math.round(cg.scalePct ?? 100),
          scaleMin: 45,
          scaleMax: 180,
          scaleUnit: '%',
          enabled: cg.enabled ?? false,
          canToggle: true,
        });
      } else {
        const bc = resolved.builtInCockpit?.cluster;
        const cScale = (bc?.scalePct ?? 100) / 100;
        list.push({
          id: 'builtInCockpit.cluster',
          label: 'Licznik zegarów',
          shortLabel: 'Zegary',
          group: 'cockpit',
          colorClass: 'text-indigo-200',
          borderHex: '#818cf8',
          xPct: bc?.xPct ?? 31,
          yPct: bc?.yPct ?? 70,
          widthPct: clamp(24 * cScale, 12, 48),
          heightPct: clamp(14 * cScale, 7, 32),
          scalePct: Math.round(bc?.scalePct ?? 100),
          scaleMin: 50,
          scaleMax: 180,
          scaleUnit: '%',
        });
      }

      // Custom navigation photo
      if (hasCustomNaviPhoto) {
        const cn = resolved.customNavi ?? {
          enabled: false,
          xPct: 58,
          yPct: 63,
          scalePct: 100,
          opacityPct: 96,
        };
        const cnScale = (cn.scalePct ?? 100) / 100;
        list.push({
          id: 'customNavi',
          label: 'Ekran nawigacji (zdjęcie)',
          shortLabel: 'Nawigacja',
          group: 'cockpit',
          colorClass: 'text-sky-200',
          borderHex: '#38bdf8',
          xPct: cn.xPct ?? 58,
          yPct: cn.yPct ?? 63,
          widthPct: clamp(19 * cnScale, 9, 44),
          heightPct: clamp(14 * cnScale, 7, 30),
          scalePct: Math.round(cn.scalePct ?? 100),
          scaleMin: 50,
          scaleMax: 175,
          scaleUnit: '%',
          enabled: cn.enabled ?? false,
          canToggle: true,
        });
      }

      // MMI infotainment screen
      const mmi = resolved.mmiScreen;
      const mmiScale = (mmi?.scalePct ?? 100) / 100;
      list.push({
        id: 'mmiScreen',
        label: 'Ekran MMI / Multimedia',
        shortLabel: 'MMI',
        group: 'cockpit',
        colorClass: 'text-blue-200',
        borderHex: '#60a5fa',
        xPct: mmi?.xPct ?? (hasCustomCockpitPhoto ? 56 : 58),
        yPct: mmi?.yPct ?? (hasCustomCockpitPhoto ? 66 : 74),
        widthPct: clamp(22 * mmiScale, 10, 46),
        heightPct: clamp(14 * mmiScale, 7, 32),
        scalePct: Math.round(mmi?.scalePct ?? 100),
        scaleMin: 50,
        scaleMax: 185,
        scaleUnit: '%',
        enabled: mmi?.enabled ?? true,
        canToggle: true,
      });

      // Ambient LED zones (only when vehicle supports ambient lighting)
      if (hasAmbientLighting && resolved.ambientLed?.zones?.length) {
        resolved.ambientLed.zones.forEach((zone: CustomAmbientLedZoneConfig, idx: number) => {
          list.push({
            id: `led.${zone.id}`,
            label: `Ambient LED: ${zone.label || `Strefa ${idx + 1}`}`,
            shortLabel: `LED ${idx + 1}`,
            group: 'controls',
            colorClass: 'text-fuchsia-200',
            borderHex: resolved.ambientLed?.colorHex || '#e879f9',
            xPct: clamp(zone.xPct ?? 50, 5, 95),
            yPct: clamp(zone.yPct ?? 64, 30, 96),
            widthPct: clamp(zone.widthPct ?? 36, 10, 92),
            heightPct: 5,
            scalePct: Math.round(zone.widthPct ?? 36),
            scaleMin: 10,
            scaleMax: 92,
            scaleUnit: '%',
            enabled: zone.enabled ?? true,
            canToggle: true,
            isLedZone: true,
            ledZoneId: zone.id,
            ledWidthPct: Math.round(zone.widthPct ?? 36),
            ledAngleDeg: Math.round(zone.angleDeg ?? 0),
          });
        });
      }
    } else {
      // 2D Top-Down extras
      if (hasCustomGaugePhoto && resolved.customGauge?.showIn2DTopDown !== false) {
        const cg = resolved.customGauge!;
        const cgScale = (cg.scalePct ?? 100) / 100;
        list.push({
          id: 'customGauge',
          label: 'Własny licznik 2D',
          shortLabel: 'Licznik 2D',
          group: 'cockpit',
          colorClass: 'text-indigo-200',
          borderHex: '#818cf8',
          xPct: cg.xPct ?? 50,
          yPct: cg.yPct ?? 20,
          widthPct: clamp(24 * cgScale, 11, 50),
          heightPct: clamp(13 * cgScale, 6, 26),
          scalePct: Math.round(cg.scalePct ?? 100),
          scaleMin: 45,
          scaleMax: 180,
          scaleUnit: '%',
          enabled: cg.enabled ?? false,
          canToggle: true,
        });
      }

      if (hasCustomCockpitPhoto) {
        const ext = resolved.exteriorDashboard ?? {
          enabled: false,
          bottomOffsetPx: 64,
          widthPct: 62,
          heightPct: 26,
          opacityPct: 92,
          xPct: 50,
        };
        const extH = clamp(ext.heightPct ?? 26, 14, 48);
        list.push({
          id: 'exteriorDashboard',
          label: 'Deska na dole (widok 2D)',
          shortLabel: 'Deska 2D',
          group: 'cockpit',
          colorClass: 'text-amber-200',
          borderHex: '#f59e0b',
          xPct: ext.xPct ?? 50,
          yPct: clamp(100 - (ext.bottomOffsetPx ?? 64) / 7.2 - extH / 2, 35, 92),
          widthPct: clamp(ext.widthPct ?? 62, 28, 98),
          heightPct: extH,
          scalePct: Math.round(ext.widthPct ?? 62),
          scaleMin: 30,
          scaleMax: 100,
          scaleUnit: '%',
          enabled: ext.enabled ?? false,
          canToggle: true,
        });
      }
    }

    // HUD & Driving Controls (available in BOTH cockpit & 2D top-down)
    const ts = getWidgetLayout(draftConfig, 'turnSignals');
    list.push({
      id: 'turnSignals',
      label: 'Kierunkowskazy i awaryjne',
      shortLabel: 'Kierunki',
      group: 'mirrors',
      colorClass: 'text-amber-200',
      borderHex: '#fbbf24',
      xPct: ts.xPct,
      yPct: ts.yPct,
      widthPct: clamp(18 * (ts.scalePct / 100), 9, 36),
      heightPct: clamp(7 * (ts.scalePct / 100), 5, 16),
      scalePct: Math.round(ts.scalePct),
      scaleMin: 50,
      scaleMax: 190,
      scaleUnit: '%',
    });

    const ign = getWidgetLayout(draftConfig, 'ignition');
    list.push({
      id: 'ignition',
      label: 'Stacyjka i pasy',
      shortLabel: 'Stacyjka',
      group: 'controls',
      colorClass: 'text-emerald-200',
      borderHex: '#34d399',
      xPct: ign.xPct,
      yPct: ign.yPct,
      widthPct: clamp(24 * (ign.scalePct / 100), 12, 46),
      heightPct: clamp(7 * (ign.scalePct / 100), 5, 15),
      scalePct: Math.round(ign.scalePct),
      scaleMin: 50,
      scaleMax: 190,
      scaleUnit: '%',
    });

    const hud = getWidgetLayout(draftConfig, 'controlsHud');
    list.push({
      id: 'controlsHud',
      label: 'Pasek HUD (funkcje)',
      shortLabel: 'Pasek HUD',
      group: 'controls',
      colorClass: 'text-slate-200',
      borderHex: '#94a3b8',
      xPct: hud.xPct,
      yPct: hud.yPct,
      widthPct: clamp(32 * (hud.scalePct / 100), 16, 62),
      heightPct: clamp(7 * (hud.scalePct / 100), 5, 15),
      scalePct: Math.round(hud.scalePct),
      scaleMin: 50,
      scaleMax: 185,
      scaleUnit: '%',
    });

    const sh = getWidgetLayout(draftConfig, 'shifter');
    list.push({
      id: 'shifter',
      label: 'Lewarek skrzyni (P/R/N/D/S)',
      shortLabel: 'Lewarek',
      group: 'controls',
      colorClass: 'text-violet-200',
      borderHex: '#a78bfa',
      xPct: sh.xPct,
      yPct: sh.yPct,
      widthPct: clamp(16 * (sh.scalePct / 100), 8, 34),
      heightPct: clamp(6 * (sh.scalePct / 100), 4.5, 14),
      scalePct: Math.round(sh.scalePct),
      scaleMin: 50,
      scaleMax: 195,
      scaleUnit: '%',
    });

    const pd = getWidgetLayout(draftConfig, 'pedals');
    list.push({
      id: 'pedals',
      label: 'Pedały (Hamulec / Gaz)',
      shortLabel: 'Pedały',
      group: 'controls',
      colorClass: 'text-rose-200',
      borderHex: '#fb7185',
      xPct: pd.xPct,
      yPct: pd.yPct,
      widthPct: clamp(17 * (pd.scalePct / 100), 9, 34),
      heightPct: clamp(16 * (pd.scalePct / 100), 8, 32),
      scalePct: Math.round(pd.scalePct),
      scaleMin: 50,
      scaleMax: 185,
      scaleUnit: '%',
    });

    return list;
  }, [
    draftConfig,
    resolved,
    mode,
    hasCustomCockpitPhoto,
    hasCustomWheelPhoto,
    hasCustomGaugePhoto,
    hasCustomNaviPhoto,
    hasAmbientLighting,
  ]);

  const visibleBoxes = useMemo(() => {
    if (groupFilter === 'all') return allBoxes;
    return allBoxes.filter((b) => b.group === groupFilter);
  }, [allBoxes, groupFilter]);

  const selectedBox = useMemo(
    () => allBoxes.find((b) => b.id === selectedId) ?? null,
    [allBoxes, selectedId]
  );

  // Escape cancels editor without saving
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onCancel]);

  // Apply patch to draftConfig for a given element id
  const applyElementPatch = useCallback(
    (
      base: CustomVehicleSceneryConfig,
      id: string,
      patch: {
        dxPct?: number;
        dyPct?: number;
        xPct?: number;
        yPct?: number;
        scale?: number;
        enabled?: boolean;
        ledAngleDeg?: number;
        ledWidthPct?: number;
      }
    ): CustomVehicleSceneryConfig => {
      const r = resolveCustomVehicleSceneryConfig(base, car);
      const next: CustomVehicleSceneryConfig = { ...base };

      const applyMirror = (side: 'left' | 'right' | 'center') => {
        const cur = r.mirrors?.[side] ?? {
          enabled: true,
          xPct: side === 'left' ? 10 : side === 'right' ? 90 : 50,
          yPct: side === 'center' ? 10 : 46,
          scalePct: 100,
          useCustomPhoto: true,
        };
        const updatedX = clamp(
          snapCenter(patch.xPct ?? cur.xPct + (patch.dxPct ?? 0)),
          4,
          96
        );
        const updatedY = clamp(patch.yPct ?? cur.yPct + (patch.dyPct ?? 0), 4, 92);
        const updatedScale = clamp(patch.scale ?? cur.scalePct ?? 100, 55, 185);
        const updatedEnabled = patch.enabled ?? cur.enabled ?? true;
        const mirrorsCopy = { ...(r.mirrors || {}) };
        mirrorsCopy[side] = {
          ...cur,
          xPct: round1(updatedX),
          yPct: round1(updatedY),
          scalePct: Math.round(updatedScale),
          enabled: updatedEnabled,
        };
        if ((r.pairSideMirrors ?? true) && (side === 'left' || side === 'right')) {
          const other: 'left' | 'right' = side === 'left' ? 'right' : 'left';
          const otherCur = r.mirrors?.[other] ?? {
            enabled: updatedEnabled,
            xPct: round1(100 - updatedX),
            yPct: round1(updatedY),
            scalePct: Math.round(updatedScale),
            useCustomPhoto: true,
          };
          mirrorsCopy[other] = {
            ...otherCur,
            xPct: round1(clamp(100 - updatedX, 4, 96)),
            yPct: round1(updatedY),
            scalePct: Math.round(updatedScale),
            enabled: updatedEnabled,
          };
        }
        next.mirrors = mirrorsCopy;
        next.mirrorsCustomized = true;
      };

      if (id === 'mirror.left') {
        applyMirror('left');
        return next;
      }
      if (id === 'mirror.right') {
        applyMirror('right');
        return next;
      }
      if (id === 'mirror.center') {
        applyMirror('center');
        return next;
      }

      if (id === 'topCluster') {
        const cur = r.topCluster ?? { xPct: 50, yPct: 10, scalePct: 100 };
        next.topCluster = {
          xPct: round1(clamp(snapCenter(patch.xPct ?? cur.xPct + (patch.dxPct ?? 0)), 10, 90)),
          yPct: round1(clamp(patch.yPct ?? cur.yPct + (patch.dyPct ?? 0), 4, 86)),
          scalePct: Math.round(clamp(patch.scale ?? cur.scalePct ?? 100, 70, 150)),
        };
        return next;
      }

      if (id === 'dashboardLayout') {
        const cur = r.dashboardLayout ?? {
          widthPct: 100,
          heightPct: 50,
          xPct: 0,
          yPct: 0,
          objectFit: 'cover' as const,
        };
        next.dashboardLayout = {
          ...cur,
          xPct: round1(clamp(cur.xPct + (patch.dxPct ?? 0), -25, 25)),
          yPct: round1(clamp(cur.yPct + (patch.dyPct ?? 0) * 1.4, -20, 20)),
          widthPct: Math.round(clamp(patch.scale ?? cur.widthPct, 55, 130)),
          heightPct:
            patch.scale !== undefined
              ? Math.round(clamp(cur.heightPct * (patch.scale / Math.max(1, cur.widthPct)), 28, 82))
              : cur.heightPct,
        };
        return next;
      }

      if (id === 'builtInCockpit.dash') {
        const cur = r.builtInCockpit?.dash ?? {
          xPct: 0,
          yPct: 0,
          widthPct: 100,
          heightPct: 50,
          scalePct: 100,
          customized: false,
        };
        next.builtInCockpit = {
          ...(r.builtInCockpit || {}),
          dash: {
            ...cur,
            xPct: round1(clamp(cur.xPct + (patch.dxPct ?? 0), -25, 25)),
            yPct: round1(clamp(cur.yPct + (patch.dyPct ?? 0), -20, 20)),
            scalePct: Math.round(clamp(patch.scale ?? cur.scalePct, 60, 140)),
            customized: true,
          },
        };
        return next;
      }

      if (id === 'builtInCockpit.wheel') {
        const cur = r.builtInCockpit?.wheel ?? {
          xPct: 29,
          yPct: 86,
          scalePct: 100,
          customized: false,
        };
        next.builtInCockpit = {
          ...(r.builtInCockpit || {}),
          wheel: {
            xPct: round1(clamp(snapCenter(patch.xPct ?? cur.xPct + (patch.dxPct ?? 0)), 6, 94)),
            yPct: round1(clamp(patch.yPct ?? cur.yPct + (patch.dyPct ?? 0), 20, 96)),
            scalePct: Math.round(clamp(patch.scale ?? cur.scalePct, 50, 185)),
            customized: true,
          },
        };
        return next;
      }

      if (id === 'builtInCockpit.cluster') {
        const cur = r.builtInCockpit?.cluster ?? {
          xPct: 31,
          yPct: 70,
          scalePct: 100,
          customized: false,
        };
        next.builtInCockpit = {
          ...(r.builtInCockpit || {}),
          cluster: {
            xPct: round1(clamp(snapCenter(patch.xPct ?? cur.xPct + (patch.dxPct ?? 0)), 8, 92)),
            yPct: round1(clamp(patch.yPct ?? cur.yPct + (patch.dyPct ?? 0), 16, 94)),
            scalePct: Math.round(clamp(patch.scale ?? cur.scalePct, 50, 180)),
            customized: true,
          },
        };
        return next;
      }

      if (id === 'steeringWheel') {
        const cur = r.steeringWheel ?? {
          enabled: true,
          xPct: 31,
          yPct: 81,
          sizePx: 215,
          maxRotationDeg: 270,
        };
        next.steeringWheel = {
          ...cur,
          enabled: patch.enabled ?? cur.enabled,
          xPct: round1(clamp(snapCenter(patch.xPct ?? cur.xPct + (patch.dxPct ?? 0)), 8, 92)),
          yPct: round1(clamp(patch.yPct ?? cur.yPct + (patch.dyPct ?? 0), 32, 98)),
          sizePx: Math.round(clamp(patch.scale ?? cur.sizePx, 110, 380)),
        };
        return next;
      }

      if (id === 'customGauge') {
        const cur = r.customGauge ?? {
          enabled: false,
          xPct: 31,
          yPct: 66,
          scalePct: 100,
          opacityPct: 96,
          showIn2DTopDown: true,
        };
        next.customGauge = {
          ...cur,
          enabled: patch.enabled ?? cur.enabled,
          xPct: round1(clamp(snapCenter(patch.xPct ?? cur.xPct + (patch.dxPct ?? 0)), 8, 92)),
          yPct: round1(clamp(patch.yPct ?? cur.yPct + (patch.dyPct ?? 0), 10, 94)),
          scalePct: Math.round(clamp(patch.scale ?? cur.scalePct, 45, 180)),
        };
        return next;
      }

      if (id === 'customNavi') {
        const cur = r.customNavi ?? {
          enabled: false,
          xPct: 58,
          yPct: 63,
          scalePct: 100,
          opacityPct: 96,
        };
        next.customNavi = {
          ...cur,
          enabled: patch.enabled ?? cur.enabled,
          xPct: round1(clamp(snapCenter(patch.xPct ?? cur.xPct + (patch.dxPct ?? 0)), 8, 92)),
          yPct: round1(clamp(patch.yPct ?? cur.yPct + (patch.dyPct ?? 0), 15, 92)),
          scalePct: Math.round(clamp(patch.scale ?? cur.scalePct, 50, 175)),
        };
        return next;
      }

      if (id === 'mmiScreen') {
        const cur = r.mmiScreen ?? {
          enabled: true,
          xPct: 56,
          yPct: 66,
          scalePct: 100,
          theme: 'auto' as const,
        };
        next.mmiScreen = {
          ...cur,
          enabled: patch.enabled ?? cur.enabled,
          xPct: round1(clamp(snapCenter(patch.xPct ?? cur.xPct + (patch.dxPct ?? 0)), 10, 90)),
          yPct: round1(clamp(patch.yPct ?? cur.yPct + (patch.dyPct ?? 0), 20, 92)),
          scalePct: Math.round(clamp(patch.scale ?? cur.scalePct, 50, 185)),
        };
        return next;
      }

      if (id === 'exteriorDashboard') {
        const cur = r.exteriorDashboard ?? {
          enabled: false,
          bottomOffsetPx: 64,
          widthPct: 62,
          heightPct: 26,
          opacityPct: 92,
          xPct: 50,
        };
        next.exteriorDashboard = {
          ...cur,
          enabled: patch.enabled ?? cur.enabled,
          xPct: round1(clamp(snapCenter(patch.xPct ?? cur.xPct + (patch.dxPct ?? 0)), 15, 85)),
          bottomOffsetPx: Math.round(
            clamp(cur.bottomOffsetPx - (patch.dyPct ?? 0) * 6.5, 0, 220)
          ),
          widthPct: Math.round(clamp(patch.scale ?? cur.widthPct, 30, 100)),
        };
        return next;
      }

      if (id.startsWith('led.') && r.ambientLed) {
        const zoneId = id.slice(4);
        next.ambientLed = {
          ...r.ambientLed,
          zones: r.ambientLed.zones.map((z) => {
            if (z.id !== zoneId) return z;
            return {
              ...z,
              enabled: patch.enabled ?? z.enabled,
              xPct: round1(clamp(snapCenter(patch.xPct ?? z.xPct + (patch.dxPct ?? 0)), 5, 95)),
              yPct: round1(clamp(patch.yPct ?? z.yPct + (patch.dyPct ?? 0), 28, 96)),
              widthPct: Math.round(
                clamp(patch.ledWidthPct ?? patch.scale ?? z.widthPct, 10, 92)
              ),
              angleDeg: Math.round(clamp(patch.ledAngleDeg ?? z.angleDeg ?? 0, -45, 45)),
            };
          }),
        };
        return next;
      }

      if (
        id === 'turnSignals' ||
        id === 'pedals' ||
        id === 'shifter' ||
        id === 'ignition' ||
        id === 'controlsHud'
      ) {
        const cur = getWidgetLayout(base, id);
        next[id] = {
          xPct: round1(clamp(snapCenter(patch.xPct ?? cur.xPct + (patch.dxPct ?? 0)), 5, 95)),
          yPct: round1(clamp(patch.yPct ?? cur.yPct + (patch.dyPct ?? 0), 5, 96)),
          scalePct: Math.round(clamp(patch.scale ?? cur.scalePct, 50, 195)),
          customized: true,
        };
        return next;
      }

      return next;
    },
    [car]
  );

  // Reset single element back to default position/size
  const handleResetElement = useCallback(
    (id: string) => {
      const next: CustomVehicleSceneryConfig = { ...draftConfig };
      if (id === 'topCluster') {
        next.topCluster = { xPct: 50, yPct: mode === 'cockpit' ? 10 : 8, scalePct: 100 };
      } else if (id === 'mirror.center' || id === 'mirror.left' || id === 'mirror.right') {
        next.mirrorsCustomized = false;
        const side = id.split('.')[1] as 'left' | 'right' | 'center';
        next.mirrors = {
          ...(next.mirrors || {}),
          [side]: {
            enabled: true,
            xPct: side === 'left' ? 10 : side === 'right' ? 90 : 50,
            yPct: side === 'center' ? 10 : 46,
            scalePct: 100,
            useCustomPhoto: true,
          },
        };
      } else if (id === 'dashboardLayout') {
        next.dashboardLayout = { widthPct: 100, heightPct: 50, xPct: 0, yPct: 0, objectFit: 'cover' };
      } else if (id === 'builtInCockpit.dash') {
        next.builtInCockpit = {
          ...(next.builtInCockpit || {}),
          dash: { xPct: 0, yPct: 0, widthPct: 100, heightPct: 50, scalePct: 100, customized: false },
        };
      } else if (id === 'builtInCockpit.wheel') {
        next.builtInCockpit = {
          ...(next.builtInCockpit || {}),
          wheel: { xPct: 29, yPct: 86, scalePct: 100, customized: false },
        };
      } else if (id === 'builtInCockpit.cluster') {
        next.builtInCockpit = {
          ...(next.builtInCockpit || {}),
          cluster: { xPct: 31, yPct: 70, scalePct: 100, customized: false },
        };
      } else if (id === 'steeringWheel') {
        next.steeringWheel = { enabled: true, xPct: 31, yPct: 81, sizePx: 215, maxRotationDeg: 270 };
      } else if (id === 'customGauge') {
        next.customGauge = {
          enabled: next.customGauge?.enabled ?? false,
          xPct: 31,
          yPct: 66,
          scalePct: 100,
          opacityPct: 96,
          showIn2DTopDown: true,
        };
      } else if (id === 'customNavi') {
        next.customNavi = {
          enabled: next.customNavi?.enabled ?? false,
          xPct: 58,
          yPct: 63,
          scalePct: 100,
          opacityPct: 96,
        };
      } else if (id === 'mmiScreen') {
        next.mmiScreen = { enabled: true, xPct: 56, yPct: 66, scalePct: 100, theme: 'auto' };
      } else if (id === 'exteriorDashboard') {
        next.exteriorDashboard = {
          enabled: next.exteriorDashboard?.enabled ?? false,
          bottomOffsetPx: 64,
          widthPct: 62,
          heightPct: 26,
          opacityPct: 92,
          xPct: 50,
        };
      } else if (
        id === 'turnSignals' ||
        id === 'pedals' ||
        id === 'shifter' ||
        id === 'ignition' ||
        id === 'controlsHud'
      ) {
        const defaults: Record<typeof id, CustomSceneWidgetLayout> = {
          turnSignals: { xPct: 50, yPct: 95, scalePct: 100, customized: false },
          pedals: { xPct: 90, yPct: 90, scalePct: 100, customized: false },
          shifter: { xPct: 90, yPct: 77, scalePct: 100, customized: false },
          ignition: { xPct: 45, yPct: 84, scalePct: 100, customized: false },
          controlsHud: { xPct: 50, yPct: 90, scalePct: 100, customized: false },
        };
        next[id] = defaults[id];
      }
      onChangeDraft(next);
    },
    [draftConfig, mode, onChangeDraft]
  );

  // Reset all layouts for this car (preserving uploaded photos/applied flags)
  const handleResetAll = useCallback(() => {
    const fresh = resolveCustomVehicleSceneryConfig(
      {
        cockpitApplied: draftConfig.cockpitApplied,
        topDownApplied: draftConfig.topDownApplied,
        topDownRotationDeg: draftConfig.topDownRotationDeg,
        cockpitPhotoSaved: draftConfig.cockpitPhotoSaved,
        topDownPhotoSaved: draftConfig.topDownPhotoSaved,
        dashboardOnlyMode: draftConfig.dashboardOnlyMode,
        pairSideMirrors: true,
        customGauge: draftConfig.customGauge
          ? {
              ...draftConfig.customGauge,
              xPct: 31,
              yPct: 66,
              scalePct: 100,
            }
          : undefined,
        customNavi: draftConfig.customNavi
          ? {
              ...draftConfig.customNavi,
              xPct: 58,
              yPct: 63,
              scalePct: 100,
            }
          : undefined,
        exteriorDashboard: draftConfig.exteriorDashboard
          ? {
              ...draftConfig.exteriorDashboard,
              bottomOffsetPx: 64,
              widthPct: 62,
              heightPct: 26,
              xPct: 50,
            }
          : undefined,
      },
      car
    );
    onChangeDraft(fresh);
  }, [car, draftConfig, onChangeDraft]);

  const startDrag = (
    e: React.PointerEvent<HTMLElement>,
    box: EditableBox,
    kind: 'move' | 'resize'
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width < 10 || rect.height < 10) return;
    setSelectedId(box.id);
    setDraggingId(box.id);
    dragStateRef.current = {
      id: box.id,
      kind,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startConfig: draftConfig,
      startBox: box,
      stageW: rect.width,
      stageH: rect.height,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore unsupported capture
    }
  };

  const onDragMove = (e: React.PointerEvent<HTMLElement>) => {
    const st = dragStateRef.current;
    if (!st) return;
    e.preventDefault();
    e.stopPropagation();
    const dxPct = ((e.clientX - st.startClientX) / st.stageW) * 100;
    const dyPct = ((e.clientY - st.startClientY) / st.stageH) * 100;

    if (st.kind === 'move') {
      const updated = applyElementPatch(st.startConfig, st.id, { dxPct, dyPct });
      onChangeDraft(updated);
    } else {
      const delta = (dxPct + dyPct) * 0.8;
      const span = st.startBox.scaleMax - st.startBox.scaleMin;
      const nextScale = clamp(
        st.startBox.scalePct + delta * (span / 65),
        st.startBox.scaleMin,
        st.startBox.scaleMax
      );
      const updated = applyElementPatch(st.startConfig, st.id, { scale: nextScale });
      onChangeDraft(updated);
    }
  };

  const onDragEnd = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragStateRef.current) return;
    e.stopPropagation();
    dragStateRef.current = null;
    setDraggingId(null);
  };

  const onBoxWheel = (e: React.WheelEvent<HTMLDivElement>, box: EditableBox) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedId(box.id);
    const step = box.scaleUnit === 'px' ? 10 : 5;
    const delta = e.deltaY < 0 ? step : -step;
    const nextScale = clamp(box.scalePct + delta, box.scaleMin, box.scaleMax);
    onChangeDraft(applyElementPatch(draftConfig, box.id, { scale: nextScale }));
  };

  const activeCarTitle = `${car.config.brand} ${car.config.modelName}`.trim();

  return (
    <div
      ref={stageRef}
      className="fixed inset-0 z-[70] select-none touch-none overflow-hidden"
      aria-label="Edytor układu scenerii pojazdu"
      onPointerDown={() => setSelectedId(null)}
    >
      {/* Subtle alignment grid & centerlines */}
      {showGrid && (
        <div className="pointer-events-none absolute inset-0">
          <div
            className="w-full h-full opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
              backgroundSize: '10% 10%',
            }}
          />
          <div className="absolute inset-y-0 left-1/2 -translate-x-px w-px bg-emerald-400/50" />
          <div className="absolute inset-x-0 top-1/2 -translate-y-px h-px bg-emerald-400/35" />
        </div>
      )}

      {/* Draggable & resizable handles directly over the live scenery */}
      {visibleBoxes.map((box) => {
        const isSelected = selectedId === box.id;
        const isDragging = draggingId === box.id;
        const isDimmed = box.enabled === false;
        return (
          <div
            key={box.id}
            role="button"
            tabIndex={0}
            aria-label={`${box.label} — przeciągnij aby przenieść`}
            onPointerDown={(e) => startDrag(e, box, 'move')}
            onPointerMove={onDragMove}
            onPointerUp={onDragEnd}
            onPointerCancel={onDragEnd}
            onWheel={(e) => onBoxWheel(e, box)}
            style={{
              left: `${box.xPct}%`,
              top: `${box.yPct}%`,
              width: `${box.widthPct}%`,
              height: `${box.heightPct}%`,
              transform: 'translate(-50%, -50%)',
              borderColor: box.borderHex,
              backgroundColor: isSelected
                ? 'rgba(15, 23, 42, 0.34)'
                : isDimmed
                  ? 'rgba(15, 23, 42, 0.16)'
                  : 'rgba(15, 23, 42, 0.12)',
              boxShadow: isSelected
                ? `0 0 0 2px ${box.borderHex}, 0 8px 24px rgba(0,0,0,0.45)`
                : undefined,
            }}
            className={`absolute rounded-lg border-2 ${
              isSelected ? 'border-solid z-30' : 'border-dashed z-20 hover:bg-slate-950/25'
            } ${isDimmed ? 'opacity-50' : ''} cursor-grab active:cursor-grabbing transition-colors`}
          >
            {/* Quiet label tag anchored top-left */}
            <div
              className="pointer-events-none absolute -top-5 left-0 flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold leading-none whitespace-nowrap bg-slate-950/88 border border-white/15 text-slate-100 shadow"
              style={{ borderColor: isSelected ? box.borderHex : undefined }}
            >
              <Move className="w-2.5 h-2.5 opacity-80 shrink-0" />
              <span>{box.shortLabel}</span>
              {(isSelected || isDragging) && (
                <span className="font-mono text-[9px] text-emerald-300 tabular-nums ml-0.5">
                  {Math.round(box.xPct)}·{Math.round(box.yPct)} · {box.scalePct}
                  {box.scaleUnit}
                </span>
              )}
              {isDimmed && <span className="text-rose-300 font-mono text-[9px]">WYŁ</span>}
            </div>

            {/* Bottom-right corner resize handle */}
            <button
              type="button"
              aria-label={`Zmień rozmiar: ${box.label}`}
              title="Przeciągnij, aby zmienić rozmiar"
              onPointerDown={(e) => startDrag(e, box, 'resize')}
              onPointerMove={onDragMove}
              onPointerUp={onDragEnd}
              onPointerCancel={onDragEnd}
              style={{ backgroundColor: box.borderHex }}
              className="absolute -right-2 -bottom-2 w-5 h-5 rounded-md border-2 border-slate-950 shadow-lg cursor-nwse-resize flex items-center justify-center touch-none"
            >
              <span className="w-2 h-2 border-r-2 border-b-2 border-slate-950/90 translate-x-[-1px] translate-y-[-1px]" />
            </button>
          </div>
        );
      })}

      {/* Compact Top Editor Toolbar */}
      <div
        className="absolute top-2 inset-x-2 z-50 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-slate-950/88 backdrop-blur-md px-2.5 py-2 shadow-2xl"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="min-w-0">
            <p className="text-[11px] font-black uppercase tracking-wide text-white leading-tight truncate">
              Układ {mode === 'cockpit' ? 'kokpitu' : 'widoku 2D'} · {activeCarTitle}
            </p>
            <p className="text-[10px] text-slate-400 leading-tight hidden sm:block">
              Przeciągaj ramki i skaluj narożnikiem. Zapis dotyczy tylko tego egzemplarza.
            </p>
          </div>
        </div>

        {/* Group filter tabs */}
        <div className="flex items-center gap-1 overflow-x-auto max-w-full">
          {(
            [
              { id: 'all', label: 'Wszystkie' },
              { id: 'cockpit', label: 'Kokpit' },
              { id: 'mirrors', label: 'Lusterka' },
              { id: 'controls', label: 'Sterowanie' },
            ] as Array<{ id: LayoutEditorFilterGroup; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setGroupFilter(tab.id)}
              className={`h-8 px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition ${
                groupFilter === tab.id
                  ? 'bg-sky-600 text-white'
                  : 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.12]'
              }`}
            >
              {tab.label}
            </button>
          ))}

          {mode === 'cockpit' && (
            <button
              type="button"
              onClick={() =>
                onChangeDraft({ ...draftConfig, pairSideMirrors: !pairSideMirrors })
              }
              title="Synchronizuj pozycję i rozmiar lewego i prawego lusterka"
              className={`h-8 px-2 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer border transition ${
                pairSideMirrors
                  ? 'border-cyan-400/60 bg-cyan-950/70 text-cyan-200'
                  : 'border-white/10 bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]'
              }`}
            >
              {pairSideMirrors ? (
                <Link2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Unlink2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="hidden md:inline">Paruj lusterka</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            title="Pokaż / ukryj siatkę pomocniczą"
            className={`h-8 w-8 rounded-lg inline-flex items-center justify-center cursor-pointer border transition shrink-0 ${
              showGrid
                ? 'border-emerald-400/55 bg-emerald-950/70 text-emerald-300'
                : 'border-white/10 bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]'
            }`}
          >
            <Grid3x3 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Save / Cancel / Reset All */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleResetAll}
            title="Przywróć domyślny układ wszystkich elementów dla tego auta"
            className="h-8 px-2 rounded-lg border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Resetuj auto</span>
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="h-8 px-2.5 rounded-lg border border-white/15 bg-slate-800/90 hover:bg-slate-700 text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Anuluj</span>
          </button>
          <button
            type="button"
            onClick={onSave}
            className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shadow-lg"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Zapisz na stałe</span>
          </button>
        </div>
      </div>

      {/* Selected Element Compact Inspector Strip */}
      {selectedBox && (
        <div
          className="absolute bottom-2 inset-x-2 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-50 flex flex-wrap items-center gap-2 rounded-xl border border-white/20 bg-slate-950/92 backdrop-blur-md px-3 py-2 shadow-2xl max-w-[96vw]"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-1.5 pr-2 border-r border-white/15 min-w-0">
            <span
              className="w-2.5 h-2.5 rounded-sm shrink-0"
              style={{ backgroundColor: selectedBox.borderHex }}
            />
            <span className="text-[11px] font-black text-white truncate max-w-[160px]">
              {selectedBox.label}
            </span>
          </div>

          {/* Size / Scale Slider */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-semibold text-slate-400">
              {selectedBox.isLedZone ? 'Szer.' : 'Rozmiar'}
            </span>
            <input
              type="range"
              min={selectedBox.scaleMin}
              max={selectedBox.scaleMax}
              step={1}
              value={selectedBox.scalePct}
              onChange={(e) =>
                onChangeDraft(
                  applyElementPatch(draftConfig, selectedBox.id, {
                    scale: Number(e.target.value),
                    ledWidthPct: selectedBox.isLedZone ? Number(e.target.value) : undefined,
                  })
                )
              }
              className="w-24 sm:w-32 accent-emerald-500 cursor-pointer"
            />
            <span className="font-mono text-[11px] font-bold text-emerald-300 tabular-nums w-11 text-right">
              {selectedBox.scalePct}
              {selectedBox.scaleUnit}
            </span>
          </div>

          {/* LED Angle slider */}
          {selectedBox.isLedZone && (
            <div className="flex items-center gap-1.5 pl-1 border-l border-white/15">
              <span className="text-[10px] font-semibold text-slate-400">Kąt</span>
              <input
                type="range"
                min={-45}
                max={45}
                step={1}
                value={selectedBox.ledAngleDeg ?? 0}
                onChange={(e) =>
                  onChangeDraft(
                    applyElementPatch(draftConfig, selectedBox.id, {
                      ledAngleDeg: Number(e.target.value),
                    })
                  )
                }
                className="w-20 accent-fuchsia-400 cursor-pointer"
              />
              <span className="font-mono text-[10px] font-bold text-fuchsia-200 tabular-nums w-8 text-right">
                {selectedBox.ledAngleDeg ?? 0}°
              </span>
            </div>
          )}

          {/* Fine nudge arrows (±1%) */}
          <div className="flex items-center gap-0.5 pl-1 border-l border-white/15">
            <button
              type="button"
              onClick={() => onChangeDraft(applyElementPatch(draftConfig, selectedBox.id, { dxPct: -1 }))}
              className="w-7 h-7 rounded bg-white/[0.07] hover:bg-white/[0.15] text-slate-200 flex items-center justify-center cursor-pointer"
              title="Przesuń w lewo o 1%"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeDraft(applyElementPatch(draftConfig, selectedBox.id, { dyPct: -1 }))}
              className="w-7 h-7 rounded bg-white/[0.07] hover:bg-white/[0.15] text-slate-200 flex items-center justify-center cursor-pointer"
              title="Przesuń w górę o 1%"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeDraft(applyElementPatch(draftConfig, selectedBox.id, { dyPct: 1 }))}
              className="w-7 h-7 rounded bg-white/[0.07] hover:bg-white/[0.15] text-slate-200 flex items-center justify-center cursor-pointer"
              title="Przesuń w dół o 1%"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeDraft(applyElementPatch(draftConfig, selectedBox.id, { dxPct: 1 }))}
              className="w-7 h-7 rounded bg-white/[0.07] hover:bg-white/[0.15] text-slate-200 flex items-center justify-center cursor-pointer"
              title="Przesuń w prawo o 1%"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Toggle visibility / enabled */}
          {selectedBox.canToggle && (
            <button
              type="button"
              onClick={() =>
                onChangeDraft(
                  applyElementPatch(draftConfig, selectedBox.id, {
                    enabled: !(selectedBox.enabled ?? true),
                  })
                )
              }
              className={`h-7 px-2 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer border ${
                selectedBox.enabled === false
                  ? 'border-rose-400/50 bg-rose-950/70 text-rose-200'
                  : 'border-emerald-400/45 bg-emerald-950/60 text-emerald-200'
              }`}
            >
              {selectedBox.enabled === false ? (
                <>
                  <EyeOff className="w-3 h-3" /> Ukryty
                </>
              ) : (
                <>
                  <Eye className="w-3 h-3" /> Widoczny
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => handleResetElement(selectedBox.id)}
            className="h-7 px-2 rounded-lg border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Resetuj element
          </button>
        </div>
      )}
    </div>
  );
};
