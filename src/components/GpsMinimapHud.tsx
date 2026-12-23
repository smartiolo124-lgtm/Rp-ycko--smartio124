import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Move } from 'lucide-react';
import {
  CITY_ROAD_RECTS,
  FORMER_ROUNDABOUT_JUNCTIONS,
  WORLD_BRIDGES,
  WORLD_ROUNDABOUTS,
  formatDistanceKm,
  getRoadZoneInfoAtPoint,
  worldPxToKm,
  type Vec2,
} from '../game/liveWorld';
import {
  getMapPreferences,
  getMinimapCategoryDots,
  shortenStreetLabel,
  subscribeMapPreferences,
  updateMapPreferences,
  type MapCategoryMarker,
  type MapPreferencesState,
} from '../game/mapPreferences';
import type { SaveGame } from '../game/types';

export interface GpsMinimapParcelPin {
  id: string;
  x: number;
  y: number;
  label: string;
}

export interface GpsMinimapCompanyTruckPin {
  uid: string;
  x: number;
  y: number;
  plate: string;
  liveStatus: string;
}

export interface GpsMinimapSnapshot {
  x: number;
  y: number;
  angle: number;
  inVehicle: boolean;
  speedKmh: number;
  routeWaypoints: Vec2[];
  destination: { x: number; y: number; label: string } | null;
  inpostParcels?: GpsMinimapParcelPin[];
  companyTrucks?: GpsMinimapCompanyTruckPin[];
}

interface GpsMinimapHudProps {
  getSnapshot: () => GpsMinimapSnapshot;
  onOpenFullMap: () => void;
  className?: string;
  sizeClassName?: string;
  save?: SaveGame;
  isRepositionMode?: boolean;
  onExitRepositionMode?: () => void;
  isDocked?: boolean;
}

function formatDistanceCompact(distPx: number): string {
  return formatDistanceKm(distPx);
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

export const GpsMinimapHud: React.FC<GpsMinimapHudProps> = ({
  getSnapshot,
  onOpenFullMap,
  className = '',
  save,
  isRepositionMode = false,
  isDocked = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const distBadgeRef = useRef<HTMLSpanElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const getSnapshotRef = useRef(getSnapshot);
  getSnapshotRef.current = getSnapshot;

  const [prefs, setPrefs] = useState<MapPreferencesState>(() => getMapPreferences());
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 400,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));
  const prefsRef = useRef<MapPreferencesState>(prefs);
  prefsRef.current = prefs;

  useEffect(() => {
    const onResize = () =>
      setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const categoryDotsRef = useRef<MapCategoryMarker[]>([]);
  useEffect(() => {
    categoryDotsRef.current = getMinimapCategoryDots(prefs.selectedCategories, save);
  }, [prefs.selectedCategories, save]);

  useEffect(() => {
    const unsub = subscribeMapPreferences((next) => setPrefs(next));
    return unsub;
  }, []);

  const dragStateRef = useRef<{
    pointerId: number;
    offsetX: number;
    offsetY: number;
    moved: boolean;
  } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isRepositionMode) return;
    const el = btnRef.current;
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    el.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();
    dragStateRef.current = {
      pointerId: e.pointerId,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isRepositionMode) return;
    const d = dragStateRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    e.preventDefault();
    d.moved = true;
    const vw = Math.max(320, window.innerWidth);
    const vh = Math.max(400, window.innerHeight);
    const curPrefs = prefsRef.current;
    const maxLeft = Math.max(8, vw - curPrefs.widthPx - 8);
    const maxTop = Math.max(58, vh - curPrefs.heightPx - 8);
    const clampedLeft = Math.max(8, Math.min(maxLeft, e.clientX - d.offsetX));
    const clampedTop = Math.max(58, Math.min(maxTop, e.clientY - d.offsetY));
    updateMapPreferences({
      anchor: 'custom',
      customXPct: +((clampedLeft / vw) * 100).toFixed(2),
      customYPct: +((clampedTop / vh) * 100).toFixed(2),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragStateRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragStateRef.current = null;
    try {
      btnRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  };

  useEffect(() => {
    let rafId = 0;
    let smoothHalfSpan = 1100;
    let lastDistText = '';

    const drawFrame = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const cssW = Math.max(64, Math.round(rect.width));
        const cssH = Math.max(64, Math.round(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.round(cssW * dpr);
        const targetH = Math.round(cssH * dpr);

        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          const snap = getSnapshotRef.current();
          const curPrefs = prefsRef.current;
          const theme = curPrefs.bgTheme;
          const alpha = theme === 'transparent' ? 0 : Math.max(0, Math.min(1, curPrefs.bgOpacityPct / 100));

          const targetHalfSpan = snap.inVehicle
            ? 1550 + Math.min(1050, Math.max(0, snap.speedKmh) * 6.5)
            : 820;
          smoothHalfSpan += (targetHalfSpan - smoothHalfSpan) * 0.12;

          const halfW = smoothHalfSpan;
          const halfH = smoothHalfSpan * (cssH / cssW);
          const scaleX = cssW / (halfW * 2);
          const scaleY = cssH / (halfH * 2);
          const minX = snap.x - halfW;
          const maxX = snap.x + halfW;
          const minY = snap.y - halfH;
          const maxY = snap.y + halfH;

          const toScreenX = (wx: number) => (wx - minX) * scaleX;
          const toScreenY = (wy: number) => (wy - minY) * scaleY;

          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, cssW, cssH);

          // 1. Configurable background theme + opacity
          if (theme !== 'transparent' && alpha > 0.01) {
            const bgHex =
              theme === 'light'
                ? '#f1f5f9'
                : theme === 'gray'
                  ? '#475569'
                  : '#1b2633';
            ctx.fillStyle = hexToRgba(bgHex, alpha);
            ctx.fillRect(0, 0, cssW, cssH);
          }

          // Subtle tactical block grid (adapted to theme)
          if (theme !== 'transparent') {
            const gridWorldStep = 420;
            const startGridX = Math.floor(minX / gridWorldStep) * gridWorldStep;
            const startGridY = Math.floor(minY / gridWorldStep) * gridWorldStep;
            for (let gx = startGridX; gx < maxX; gx += gridWorldStep) {
              for (let gy = startGridY; gy < maxY; gy += gridWorldStep) {
                const hash = Math.abs(Math.round(gx * 0.013 + gy * 0.029)) % 5;
                const bx = toScreenX(gx + 34);
                const by = toScreenY(gy + 34);
                const bw = Math.max(4, (gridWorldStep - 68) * scaleX);
                const bh = Math.max(4, (gridWorldStep - 68) * scaleY);
                if (theme === 'light') {
                  ctx.fillStyle =
                    hash === 0
                      ? `rgba(16, 185, 129, ${0.18 * alpha})`
                      : `rgba(148, 163, 184, ${0.28 * alpha})`;
                } else if (theme === 'gray') {
                  ctx.fillStyle =
                    hash === 0
                      ? `rgba(34, 197, 94, ${0.2 * alpha})`
                      : `rgba(30, 41, 59, ${0.32 * alpha})`;
                } else {
                  ctx.fillStyle =
                    hash === 0
                      ? `rgba(34, 72, 62, ${0.42 * alpha})`
                      : `rgba(35, 50, 66, ${0.55 * alpha})`;
                }
                ctx.fillRect(bx, by, bw, bh);
              }
            }
          }

          // 2. Drivable road network
          const roadCasingColor =
            theme === 'light'
              ? 'rgba(51, 65, 85, 0.55)'
              : theme === 'transparent'
                ? 'rgba(15, 23, 42, 0.45)'
                : 'rgba(13, 20, 28, 0.82)';
          const roadFillColor =
            theme === 'light'
              ? '#64748b'
              : theme === 'gray'
                ? '#cbd5e1'
                : theme === 'transparent'
                  ? 'rgba(203, 213, 225, 0.55)'
                  : '#47596d';

          ctx.fillStyle = roadCasingColor;
          for (let i = 0; i < CITY_ROAD_RECTS.length; i++) {
            const r = CITY_ROAD_RECTS[i];
            if (r.x + r.w < minX || r.x > maxX || r.y + r.h < minY || r.y > maxY) {
              continue;
            }
            const sx = toScreenX(r.x);
            const sy = toScreenY(r.y);
            const sw = Math.max(2.8, r.w * scaleX);
            const sh = Math.max(2.8, r.h * scaleY);
            ctx.fillRect(sx - 1, sy - 1, sw + 2, sh + 2);
          }

          ctx.fillStyle = roadFillColor;
          for (let i = 0; i < CITY_ROAD_RECTS.length; i++) {
            const r = CITY_ROAD_RECTS[i];
            if (r.x + r.w < minX || r.x > maxX || r.y + r.h < minY || r.y > maxY) {
              continue;
            }
            const sx = toScreenX(r.x);
            const sy = toScreenY(r.y);
            const sw = Math.max(2.4, r.w * scaleX);
            const sh = Math.max(2.4, r.h * scaleY);
            ctx.fillRect(sx, sy, sw, sh);
          }

          // Bridges highlight
          ctx.fillStyle = theme === 'light' ? '#334155' : '#647991';
          for (let i = 0; i < WORLD_BRIDGES.length; i++) {
            const b = WORLD_BRIDGES[i].rect;
            if (b.x + b.w < minX || b.x > maxX || b.y + b.h < minY || b.y > maxY) {
              continue;
            }
            ctx.fillRect(
              toScreenX(b.x),
              toScreenY(b.y),
              Math.max(2.6, b.w * scaleX),
              Math.max(2.6, b.h * scaleY)
            );
          }

          // Signalized intersections
          for (let i = 0; i < FORMER_ROUNDABOUT_JUNCTIONS.length; i++) {
            const jn = FORMER_ROUNDABOUT_JUNCTIONS[i];
            if (
              jn.x + jn.outerRadius < minX ||
              jn.x - jn.outerRadius > maxX ||
              jn.y + jn.outerRadius < minY ||
              jn.y - jn.outerRadius > maxY
            ) {
              continue;
            }
            const rx = toScreenX(jn.x);
            const ry = toScreenY(jn.y);
            const sz = Math.max(4, jn.outerRadius * scaleX * 1.4);
            ctx.fillStyle = theme === 'light' ? '#475569' : '#556980';
            ctx.fillRect(rx - sz / 2, ry - sz / 2, sz, sz);
            ctx.fillStyle = '#22c55e';
            ctx.beginPath();
            ctx.arc(rx, ry, Math.max(1.6, sz * 0.25), 0, Math.PI * 2);
            ctx.fill();
          }

          // Active operational roundabouts (C-12 ring + central island)
          for (let i = 0; i < WORLD_ROUNDABOUTS.length; i++) {
            const rbt = WORLD_ROUNDABOUTS[i];
            if (
              rbt.x + rbt.outerRadius < minX ||
              rbt.x - rbt.outerRadius > maxX ||
              rbt.y + rbt.outerRadius < minY ||
              rbt.y - rbt.outerRadius > maxY
            ) {
              continue;
            }
            const rx = toScreenX(rbt.x);
            const ry = toScreenY(rbt.y);
            const outerR = Math.max(4.5, rbt.outerRadius * scaleX);
            const innerR = Math.max(2.0, rbt.islandRadius * scaleX);
            ctx.fillStyle = theme === 'light' ? '#475569' : '#556980';
            ctx.beginPath();
            ctx.arc(rx, ry, outerR, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = theme === 'light' ? '#16a34a' : '#15803d';
            ctx.beginPath();
            ctx.arc(rx, ry, innerR, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(rx, ry, (outerR + innerR) * 0.5, 0, Math.PI * 2);
            ctx.stroke();
          }

          // 2a. Optional Street Names on Minimap
          if (curPrefs.showStreetNamesOnMinimap) {
            const seenLabels = new Set<string>();
            const drawnCoords: { x: number; y: number }[] = [];
            ctx.save();
            ctx.font = '700 8px ui-sans-serif, system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            const samplePoints: { wx: number; wy: number }[] = [
              { wx: snap.x, wy: snap.y - halfH * 0.36 },
              { wx: snap.x, wy: snap.y + halfH * 0.34 },
              { wx: snap.x - halfW * 0.42, wy: snap.y },
              { wx: snap.x + halfW * 0.42, wy: snap.y },
              { wx: snap.x, wy: snap.y },
            ];
            for (let i = 0; i < samplePoints.length; i++) {
              const sp = samplePoints[i];
              const info = getRoadZoneInfoAtPoint(sp.wx, sp.wy);
              const shortLabel = shortenStreetLabel(info.roadName);
              if (!shortLabel || seenLabels.has(shortLabel)) continue;
              const sx = Math.max(26, Math.min(cssW - 26, toScreenX(sp.wx)));
              const sy = Math.max(12, Math.min(cssH - 18, toScreenY(sp.wy)));
              if (drawnCoords.some((c) => Math.hypot(c.x - sx, c.y - sy) < 26)) continue;
              seenLabels.add(shortLabel);
              drawnCoords.push({ x: sx, y: sy });

              ctx.lineWidth = 2.6;
              ctx.strokeStyle =
                theme === 'light'
                  ? 'rgba(255,255,255,0.92)'
                  : 'rgba(9,13,22,0.9)';
              ctx.fillStyle = theme === 'light' ? '#0f172a' : '#e2e8f0';
              ctx.strokeText(shortLabel, sx, sy);
              ctx.fillText(shortLabel, sx, sy);
              if (drawnCoords.length >= 3) break;
            }
            ctx.restore();
          }

          // 2b. Filtered Category Markers (multi-select from map panel)
          const catDots = categoryDotsRef.current;
          if (catDots.length > 0) {
            for (let i = 0; i < catDots.length; i++) {
              const m = catDots[i];
              const mx = toScreenX(m.x);
              const my = toScreenY(m.y);
              if (mx < 3 || mx > cssW - 3 || my < 3 || my > cssH - 3) continue;
              ctx.save();
              ctx.beginPath();
              ctx.arc(mx, my, m.category === 'big_cities' || m.category === 'countries' ? 4.2 : 3.2, 0, Math.PI * 2);
              ctx.fillStyle = m.colorHex;
              ctx.fill();
              ctx.lineWidth = 1.2;
              ctx.strokeStyle = theme === 'light' ? '#0f172a' : '#090d16';
              ctx.stroke();
              ctx.restore();
            }
          }

          // 2c. Saved Custom Pins
          const savedPins = curPrefs.savedPins;
          for (let i = 0; i < savedPins.length; i++) {
            const sp = savedPins[i];
            const px = toScreenX(sp.x);
            const py = toScreenY(sp.y);
            const pad = 6;
            const inView = px >= pad && px <= cssW - pad && py >= pad && py <= cssH - pad;
            if (inView) {
              ctx.save();
              ctx.translate(px, py);
              ctx.rotate(Math.PI / 4);
              ctx.fillStyle = '#f43f5e';
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 1.2;
              ctx.fillRect(-3.4, -3.4, 6.8, 6.8);
              ctx.strokeRect(-3.4, -3.4, 6.8, 6.8);
              ctx.restore();
            }
          }

          // 3. Active GPS Route Polyline
          const route = snap.routeWaypoints;
          const dest = snap.destination;
          if (route.length > 0 || dest) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(cssW / 2, cssH / 2);
            if (route.length > 0) {
              for (let i = 0; i < route.length; i++) {
                ctx.lineTo(toScreenX(route[i].x), toScreenY(route[i].y));
              }
            } else if (dest) {
              ctx.lineTo(toScreenX(dest.x), toScreenY(dest.y));
            }
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = 'rgba(2, 6, 23, 0.8)';
            ctx.lineWidth = 4.6;
            ctx.stroke();

            ctx.strokeStyle = '#0ea5e9';
            ctx.lineWidth = 2.6;
            ctx.stroke();
            ctx.restore();
          }

          // 3b. Active InPost parcel delivery address icons
          const parcels = snap.inpostParcels ?? [];
          let nearestParcelDistPx = Infinity;
          let nearestParcelIdx = -1;
          for (let i = 0; i < parcels.length; i++) {
            const d = Math.hypot(parcels[i].x - snap.x, parcels[i].y - snap.y);
            if (d < nearestParcelDistPx) {
              nearestParcelDistPx = d;
              nearestParcelIdx = i;
            }
          }

          if (parcels.length > 0) {
            const pad = 8;
            const pulse = (performance.now() * 0.003) % 1;

            for (let i = 0; i < parcels.length; i++) {
              const p = parcels[i];
              const isNearest = i === nearestParcelIdx;
              const px = toScreenX(p.x);
              const py = toScreenY(p.y);
              const isInView =
                px >= pad && px <= cssW - pad && py >= pad && py <= cssH - pad;

              if (isInView) {
                if (isNearest) {
                  ctx.beginPath();
                  ctx.arc(px, py, 6 + pulse * 5, 0, Math.PI * 2);
                  ctx.strokeStyle = `rgba(250, 204, 21, ${(1 - pulse) * 0.85})`;
                  ctx.lineWidth = 1.4;
                  ctx.stroke();
                }

                const bw = isNearest ? 10 : 8.5;
                const bh = isNearest ? 8.5 : 7.5;
                const bx = px - bw / 2;
                const by = py - bh / 2;

                ctx.save();
                ctx.fillStyle = '#090d16';
                ctx.fillRect(bx - 1.2, by - 1.2, bw + 2.4, bh + 2.4);

                ctx.fillStyle = '#facc15';
                ctx.fillRect(bx, by, bw, bh);

                ctx.fillStyle = '#090d16';
                ctx.fillRect(bx, by + Math.round(bh * 0.34), bw, 1.3);
                ctx.fillRect(px - 0.8, by, 1.6, Math.round(bh * 0.45));
                ctx.restore();
              } else {
                const dx = p.x - snap.x;
                const dy = p.y - snap.y;
                const ang = Math.atan2(dy, dx);
                const edgeRadius = Math.min(cssW, cssH) / 2 - 7;
                const cosA = Math.cos(ang);
                const sinA = Math.sin(ang);
                const maxAxis = Math.max(Math.abs(cosA), Math.abs(sinA)) || 1;
                const ex = cssW / 2 + (cosA / maxAxis) * edgeRadius;
                const ey = cssH / 2 + (sinA / maxAxis) * edgeRadius;

                ctx.save();
                ctx.translate(ex, ey);
                ctx.rotate(ang);
                ctx.beginPath();
                if (isNearest) {
                  ctx.moveTo(5.8, 0);
                  ctx.lineTo(-3.6, -4.1);
                  ctx.lineTo(-2.0, 0);
                  ctx.lineTo(-3.6, 4.1);
                } else {
                  ctx.moveTo(4.4, 0);
                  ctx.lineTo(-2.8, -3.1);
                  ctx.lineTo(-1.5, 0);
                  ctx.lineTo(-2.8, 3.1);
                }
                ctx.closePath();
                ctx.fillStyle = '#facc15';
                ctx.fill();
                ctx.lineWidth = 1.3;
                ctx.strokeStyle = '#090d16';
                ctx.stroke();
                ctx.restore();
              }
            }
          }

          // 3c. Live Company Trucks on tactical minimap
          const cTrucks = snap.companyTrucks ?? [];
          for (let i = 0; i < cTrucks.length; i++) {
            const trk = cTrucks[i];
            const tx = toScreenX(trk.x);
            const ty = toScreenY(trk.y);
            if (tx < 4 || tx > cssW - 4 || ty < 4 || ty > cssH - 4) continue;
            ctx.save();
            ctx.fillStyle = '#090d16';
            ctx.fillRect(tx - 4, ty - 3, 8, 6);
            ctx.fillStyle =
              trk.liveStatus === 'awaria'
                ? '#ef4444'
                : trk.liveStatus === 'w_trasie'
                  ? '#38bdf8'
                  : trk.liveStatus === 'powrot_do_bazy'
                    ? '#a855f7'
                    : '#f59e0b';
            ctx.fillRect(tx - 3, ty - 2, 6, 4);
            ctx.restore();
          }

          // Destination pin or dynamic scale readout
          const mapSpanKm = Math.max(1, Math.round(worldPxToKm(halfW * 2)));
          let nextDistText = `${mapSpanKm} km`;
          let badgeTone: 'scale' | 'gps' | 'parcel' = 'scale';

          if (dest) {
            const dx = dest.x - snap.x;
            const dy = dest.y - snap.y;
            const distPx = Math.hypot(dx, dy);
            nextDistText = formatDistanceCompact(distPx);
            badgeTone = 'gps';

            const destSx = toScreenX(dest.x);
            const destSy = toScreenY(dest.y);
            const pad = 8;
            const isInView =
              destSx >= pad && destSx <= cssW - pad && destSy >= pad && destSy <= cssH - pad;

            if (isInView) {
              ctx.beginPath();
              ctx.arc(destSx, destSy, 4.5, 0, Math.PI * 2);
              ctx.fillStyle = '#22c55e';
              ctx.fill();
              ctx.lineWidth = 1.6;
              ctx.strokeStyle = '#ffffff';
              ctx.stroke();
            } else {
              const ang = Math.atan2(dy, dx);
              const edgeRadius = Math.min(cssW, cssH) / 2 - 7;
              const cosA = Math.cos(ang);
              const sinA = Math.sin(ang);
              const maxAxis = Math.max(Math.abs(cosA), Math.abs(sinA)) || 1;
              const ex = cssW / 2 + (cosA / maxAxis) * edgeRadius;
              const ey = cssH / 2 + (sinA / maxAxis) * edgeRadius;

              ctx.save();
              ctx.translate(ex, ey);
              ctx.rotate(ang);
              ctx.beginPath();
              ctx.moveTo(5.5, 0);
              ctx.lineTo(-3.5, -3.8);
              ctx.lineTo(-2, 0);
              ctx.lineTo(-3.5, 3.8);
              ctx.closePath();
              ctx.fillStyle = '#22c55e';
              ctx.fill();
              ctx.lineWidth = 1.2;
              ctx.strokeStyle = '#ffffff';
              ctx.stroke();
              ctx.restore();
            }
          } else if (parcels.length > 0 && Number.isFinite(nearestParcelDistPx)) {
            nextDistText = `📦 ${formatDistanceCompact(nearestParcelDistPx)}`;
            badgeTone = 'parcel';
          }

          if (distBadgeRef.current) {
            if (nextDistText !== lastDistText) {
              lastDistText = nextDistText;
              distBadgeRef.current.textContent = nextDistText;
            }
            distBadgeRef.current.style.color =
              badgeTone === 'parcel'
                ? '#fde047'
                : badgeTone === 'gps'
                  ? '#7dd3fc'
                  : theme === 'light'
                    ? '#0f172a'
                    : '#e2e8f0';
          }

          // 4. Player Position & Heading Marker
          const cx = cssW / 2;
          const cy = cssH / 2;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(snap.angle);

          ctx.beginPath();
          ctx.moveTo(9, 0);
          ctx.lineTo(-6, -5.6);
          ctx.lineTo(-2.8, 0);
          ctx.lineTo(-6, 5.6);
          ctx.closePath();
          ctx.fillStyle = '#ef4444';
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = theme === 'light' ? '#ffffff' : '#0f172a';
          ctx.stroke();
          ctx.restore();

          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const isTransparent = prefs.bgTheme === 'transparent';
  const isLight = prefs.bgTheme === 'light';
  const borderClass = isRepositionMode
    ? 'border-2 border-emerald-400 ring-4 ring-emerald-400/35 shadow-[0_0_24px_rgba(52,211,153,0.45)]'
    : isTransparent
      ? 'border border-white/30 shadow-none'
      : isLight
        ? 'border-[1.5px] border-slate-500/85 shadow-[0_6px_18px_rgba(0,0,0,0.28)]'
        : 'border-[1.5px] border-[#5b6f84]/85 shadow-[0_6px_18px_rgba(0,0,0,0.45)]';

  // Clamp dimensions safely on narrow viewports so minimap never crushes HUD text or overflows screen
  const maxAllowedW = isDocked
    ? Math.max(76, Math.min(240, viewportSize.w - 156))
    : Math.max(76, viewportSize.w - 20);
  const maxAllowedH = isDocked
    ? Math.max(72, Math.min(220, Math.floor(viewportSize.h * 0.28)))
    : Math.max(72, viewportSize.h - 140);
  const safeWidthPx = Math.min(prefs.widthPx, maxAllowedW);
  const safeHeightPx = Math.min(prefs.heightPx, maxAllowedH);

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={() => {
        if (isRepositionMode) return;
        onOpenFullMap();
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{
        width: `${safeWidthPx}px`,
        height: `${safeHeightPx}px`,
      }}
      aria-label={
        isRepositionMode
          ? 'Przeciągnij mini mapkę w wybrane miejsce na scenerii'
          : 'Otwórz pełną mapę GPS i wybierz cel'
      }
      title={
        isRepositionMode
          ? 'Przesuń palcem w dowolne miejsce'
          : 'Dotknij, aby otworzyć całą mapę i wybrać cel GPS'
      }
      className={`group pointer-events-auto relative block rounded-xl overflow-hidden bg-transparent ${borderClass} ${
        isRepositionMode
          ? 'cursor-grab active:cursor-grabbing touch-none'
          : 'active:scale-95 transition-transform duration-150 cursor-pointer'
      } select-none focus-visible:outline-2 focus-visible:outline-sky-400 ${className}`}
    >
      <canvas ref={canvasRef} className="block w-full h-full pointer-events-none" />

      {/* Top-right icon affordance */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-1 right-1 inline-flex items-center justify-center w-4 h-4 rounded transition-colors ${
          isRepositionMode
            ? 'bg-emerald-500 text-slate-950'
            : isLight
              ? 'bg-white/80 text-slate-700'
              : 'bg-[#101821]/65 text-slate-300 group-hover:text-sky-300'
        }`}
      >
        {isRepositionMode ? <Move className="w-2.5 h-2.5" /> : <Maximize2 className="w-2.5 h-2.5" />}
      </span>

      {/* Active filter count indicator when categories are filtered */}
      {prefs.selectedCategories.length > 0 && !isRepositionMode && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1 left-1 rounded bg-sky-500/90 px-1 py-[1px] text-[8px] font-black leading-none text-slate-950"
        >
          {prefs.selectedCategories.length}
        </span>
      )}

      {/* Bottom centered distance / scale pill */}
      <span
        ref={distBadgeRef}
        className={`pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 rounded-md border px-1.5 py-0.5 font-mono tabular-nums text-[9px] font-bold leading-none whitespace-nowrap ${
          isLight
            ? 'bg-white/85 border-slate-400/70 text-slate-900'
            : isTransparent
              ? 'bg-slate-950/60 border-white/20 text-slate-100'
              : 'bg-[#111922]/85 border-[#324354]/80 text-slate-200'
        }`}
      >
        {Math.max(1, Math.round(worldPxToKm(1640)))} km
      </span>
    </button>
  );
};
