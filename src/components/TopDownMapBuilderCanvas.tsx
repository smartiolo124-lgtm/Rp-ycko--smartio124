import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, Maximize2, Minimize2, RotateCw } from 'lucide-react';
import { formatPLN } from '../game/catalog';
import { BUSINESS_PLOTS_CATALOG } from '../game/business';
import {
  ensureCustomPropertyState,
  evaluateLandPlotPlacement,
  getRotatedPlotDimensions,
  type LandPlacementCheckResult,
} from '../game/customPropertiesEngine';
import {
  CITY_ROAD_RECTS,
  FOREST_OBSTACLE_RECTS,
  getWorldStaticObstacleRects,
  WORLD_H,
  WORLD_W,
} from '../game/liveWorld';
import type { SaveGame } from '../game/types';

interface TopDownMapBuilderCanvasProps {
  save: SaveGame;
  centerX: number;
  centerY: number;
  widthPx: number;
  heightPx: number;
  rotationDeg: 0 | 90 | 180 | 270;
  hasDemolitionRuin: boolean;
  playerPos?: { x: number; y: number } | null;
  onChangePosition: (x: number, y: number) => void;
  onRotate: () => void;
  onEvaluationChange?: (evalRes: LandPlacementCheckResult) => void;
  compactHeightPx?: number;
}

const QUICK_JUMP_ZONES = [
  { id: 'centrum', label: 'Centrum', x: 11280, y: 11360, scale: 0.14 },
  { id: 'obrzeza', label: 'Obrzeża', x: 16440, y: 10360, scale: 0.11 },
  { id: 'dk15', label: 'DK-15', x: 15120, y: 25520, scale: 0.11 },
  { id: 's8', label: 'S8 / A2', x: 21000, y: 10360, scale: 0.1 },
  { id: 'wies', label: 'Wieś', x: 13900, y: 29000, scale: 0.1 },
] as const;

export const TopDownMapBuilderCanvas: React.FC<TopDownMapBuilderCanvasProps> = ({
  save,
  centerX,
  centerY,
  widthPx,
  heightPx,
  rotationDeg,
  hasDemolitionRuin,
  playerPos,
  onChangePosition,
  onRotate,
  onEvaluationChange,
  compactHeightPx = 220,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [camX, setCamX] = useState<number>(centerX);
  const [camY, setCamY] = useState<number>(centerY);
  const [zoom, setZoom] = useState<number>(0.13);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    startCamX: number;
    startCamY: number;
  } | null>(null);

  const staticObstacles = useMemo(() => getWorldStaticObstacleRects(), []);
  const propState = useMemo(() => ensureCustomPropertyState(save), [save]);

  const evaluation = useMemo(
    () =>
      evaluateLandPlotPlacement(
        save,
        centerX,
        centerY,
        widthPx,
        heightPx,
        rotationDeg,
        hasDemolitionRuin
      ),
    [save, centerX, centerY, widthPx, heightPx, rotationDeg, hasDemolitionRuin]
  );

  useEffect(() => {
    onEvaluationChange?.(evaluation);
  }, [evaluation, onEvaluationChange]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = canvas.clientWidth || 320;
    const cssH = canvas.clientHeight || compactHeightPx;
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Outer background
    ctx.fillStyle = '#0b1510';
    ctx.fillRect(0, 0, cssW, cssH);

    // World camera transform
    ctx.translate(cssW / 2, cssH / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);

    // Countryside bounds
    ctx.fillStyle = '#2d4c2b';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // Forests
    ctx.fillStyle = '#19351e';
    for (const f of FOREST_OBSTACLE_RECTS) {
      ctx.fillRect(f.x, f.y, f.w, f.h);
    }

    // Roads
    ctx.fillStyle = '#475569';
    for (const r of CITY_ROAD_RECTS) {
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }

    // Static buildings / infrastructure
    ctx.fillStyle = '#64748b';
    for (const obs of staticObstacles) {
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
    }

    // Fixed mBiznes zones
    ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 8 / Math.max(0.05, zoom * 3);
    for (const bp of BUSINESS_PLOTS_CATALOG) {
      ctx.fillRect(bp.rect.x, bp.rect.y, bp.rect.w, bp.rect.h);
      ctx.strokeRect(bp.rect.x, bp.rect.y, bp.rect.w, bp.rect.h);
    }

    // Player's existing plots
    for (const p of propState.plots) {
      ctx.fillStyle = p.building?.status === 'active' ? 'rgba(16, 185, 129, 0.55)' : 'rgba(56, 189, 248, 0.45)';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = Math.max(4, 2 / zoom);
      ctx.fillRect(p.rect.x, p.rect.y, p.rect.w, p.rect.h);
      ctx.strokeRect(p.rect.x, p.rect.y, p.rect.w, p.rect.h);
    }

    // Player marker
    if (playerPos) {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(playerPos.x, playerPos.y, Math.max(30, 5 / zoom), 0, Math.PI * 2);
      ctx.fill();
    }

    // Candidate plot placement preview
    const dims = getRotatedPlotDimensions(widthPx, heightPx, rotationDeg);
    const px = Math.round(centerX - dims.w / 2);
    const py = Math.round(centerY - dims.h / 2);

    ctx.fillStyle = evaluation.valid ? 'rgba(34, 197, 94, 0.38)' : 'rgba(239, 68, 68, 0.42)';
    ctx.fillRect(px, py, dims.w, dims.h);
    ctx.strokeStyle = evaluation.valid ? '#4ade80' : '#f87171';
    ctx.lineWidth = Math.max(6, 2.5 / zoom);
    ctx.strokeRect(px, py, dims.w, dims.h);

    // Gate side indicator arrow (south edge relative to rotation)
    const gateMarkerR = Math.max(16, 3.5 / zoom);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(centerX, py + dims.h, gateMarkerR, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }, [
    camX,
    camY,
    zoom,
    centerX,
    centerY,
    widthPx,
    heightPx,
    rotationDeg,
    evaluation.valid,
    propState.plots,
    staticObstacles,
    playerPos,
    compactHeightPx,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      startCamX: camX,
      startCamY: camY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d?.active) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.hypot(dx, dy) > 4) {
      d.moved = true;
    }
    if (d.moved) {
      setCamX(Math.max(0, Math.min(WORLD_W, d.startCamX - dx / zoom)));
      setCamY(Math.max(0, Math.min(WORLD_H, d.startCamY - dy / zoom)));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || d.moved) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const wx = Math.round(camX + (sx - rect.width / 2) / zoom);
    const wy = Math.round(camY + (sy - rect.height / 2) / zoom);
    onChangePosition(
      Math.max(200, Math.min(WORLD_W - 200, wx)),
      Math.max(200, Math.min(WORLD_H - 200, wy))
    );
  };

  return (
    <div className="space-y-2">
      {/* Quick Zone Jump Bar */}
      <div className="flex flex-wrap items-center gap-1">
        {QUICK_JUMP_ZONES.map((z) => (
          <button
            key={z.id}
            type="button"
            onClick={() => {
              setCamX(z.x);
              setCamY(z.y);
              setZoom(z.scale);
              onChangePosition(z.x, z.y);
            }}
            className="min-h-[34px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer"
          >
            {z.label}
          </button>
        ))}
        {playerPos && (
          <button
            type="button"
            onClick={() => {
              setCamX(playerPos.x);
              setCamY(playerPos.y);
              setZoom(0.16);
              onChangePosition(Math.round(playerPos.x), Math.round(playerPos.y));
            }}
            className="min-h-[34px] px-2.5 rounded-lg bg-sky-900/60 hover:bg-sky-800 border border-sky-500/40 text-[11px] font-semibold text-sky-200 inline-flex items-center gap-1 cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5" />
            Gracz
          </button>
        )}
      </div>

      {/* Interactive Top-Down Map Canvas */}
      <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-slate-950">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          style={{ height: `${compactHeightPx}px` }}
          className="w-full block touch-none cursor-crosshair"
        />

        {/* Overlay Map Controls */}
        <div className="absolute top-2 right-2 flex items-center gap-1">
          <button
            type="button"
            onClick={onRotate}
            title="Obróć obiekt o 90°"
            className="h-9 px-2.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-amber-300 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            {rotationDeg}°
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(0.32, +(z * 1.35).toFixed(3)))}
            aria-label="Przybliż mapę"
            className="w-9 h-9 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.03, +(z * 0.74).toFixed(3)))}
            aria-label="Oddal mapę"
            className="w-9 h-9 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
          >
            <Minimize2 className="w-4 h-4" />
          </button>
        </div>

        {/* Bottom Placement Hint */}
        <div className="absolute bottom-2 left-2 right-2 pointer-events-none flex items-center justify-between gap-2 text-[10.5px] font-semibold">
          <span className="px-2 py-1 rounded-md bg-slate-950/85 text-slate-200 border border-slate-800">
            Kliknij na mapie, aby ustawić · Przeciągnij, aby przesunąć
          </span>
          <span
            className={`px-2 py-1 rounded-md font-mono tabular-nums border ${
              evaluation.valid
                ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/40'
                : 'bg-rose-950/90 text-rose-300 border-rose-500/40'
            }`}
          >
            {evaluation.valid ? 'TEREN WOLNY' : 'KOLIZJA'}
          </span>
        </div>
      </div>

      {/* Placement Status & Valuation Summary */}
      <div
        className={`rounded-xl border px-3 py-2.5 text-xs space-y-1 ${
          evaluation.valid
            ? 'border-emerald-500/35 bg-emerald-950/25 text-emerald-100'
            : 'border-rose-500/40 bg-rose-950/25 text-rose-100'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold truncate">{evaluation.districtLabel}</span>
          <span className="font-mono font-extrabold tabular-nums shrink-0">
            {formatPLN(evaluation.totalPricePln)}
          </span>
        </div>
        <div className="text-[11px] opacity-85">
          {evaluation.valid
            ? `Dostęp do drogi ${evaluation.roadAccessScore}/100 · Atrakcyjność ${evaluation.attractivenessScore}/100 · ${formatPLN(evaluation.pricePerM2Pln)}/m²`
            : evaluation.reason}
        </div>
      </div>
    </div>
  );
};
