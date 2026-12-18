import React, { useEffect, useRef } from 'react';
import { Maximize2 } from 'lucide-react';
import {
  CITY_ROAD_RECTS,
  WORLD_BRIDGES,
  WORLD_ROUNDABOUTS,
  type Vec2,
} from '../game/liveWorld';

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
}

function formatDistanceCompact(distPx: number): string {
  // 1000 world units = 1.0 km
  if (distPx < 950) {
    const meters = Math.max(10, Math.round(distPx / 10) * 10);
    return `${meters} m`;
  }
  const km = distPx / 1000;
  return km >= 10 ? `${km.toFixed(0)} km` : `${km.toFixed(1)} km`;
}

export const GpsMinimapHud: React.FC<GpsMinimapHudProps> = ({
  getSnapshot,
  onOpenFullMap,
  className = '',
  sizeClassName = 'w-[84px] h-[84px] sm:w-[98px] sm:h-[98px]',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const distBadgeRef = useRef<HTMLSpanElement | null>(null);
  const getSnapshotRef = useRef(getSnapshot);
  getSnapshotRef.current = getSnapshot;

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

          // 1. Crisp dark slate tactical radar canvas with subtle urban grid
          ctx.fillStyle = '#1b2633';
          ctx.fillRect(0, 0, cssW, cssH);

          // Subtle tactical block grid
          const gridWorldStep = 420;
          const startGridX = Math.floor(minX / gridWorldStep) * gridWorldStep;
          const startGridY = Math.floor(minY / gridWorldStep) * gridWorldStep;
          ctx.fillStyle = 'rgba(35, 51, 68, 0.55)';
          for (let gx = startGridX; gx < maxX; gx += gridWorldStep) {
            for (let gy = startGridY; gy < maxY; gy += gridWorldStep) {
              const hash = Math.abs(Math.round(gx * 0.013 + gy * 0.029)) % 5;
              const bx = toScreenX(gx + 34);
              const by = toScreenY(gy + 34);
              const bw = Math.max(4, (gridWorldStep - 68) * scaleX);
              const bh = Math.max(4, (gridWorldStep - 68) * scaleY);
              ctx.fillStyle =
                hash === 0 ? 'rgba(34, 72, 62, 0.42)' : 'rgba(35, 50, 66, 0.55)';
              ctx.fillRect(bx, by, bw, bh);
            }
          }

          // 2. Drivable road network (dark outer casing + clean slate-gray fill)
          ctx.fillStyle = 'rgba(13, 20, 28, 0.85)';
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

          ctx.fillStyle = '#47596d';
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
          ctx.fillStyle = '#647991';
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

          // Roundabouts
          for (let i = 0; i < WORLD_ROUNDABOUTS.length; i++) {
            const rb = WORLD_ROUNDABOUTS[i];
            if (
              rb.x + rb.outerRadius < minX ||
              rb.x - rb.outerRadius > maxX ||
              rb.y + rb.outerRadius < minY ||
              rb.y - rb.outerRadius > maxY
            ) {
              continue;
            }
            const rx = toScreenX(rb.x);
            const ry = toScreenY(rb.y);
            const outerR = Math.max(3.5, rb.outerRadius * scaleX);
            const innerR = Math.max(1.2, rb.islandRadius * scaleX);
            const midR = (outerR + innerR) / 2;
            const ringWidth = Math.max(2.2, outerR - innerR);

            ctx.beginPath();
            ctx.arc(rx, ry, midR, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(13, 20, 28, 0.85)';
            ctx.lineWidth = ringWidth + 2;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(rx, ry, midR, 0, Math.PI * 2);
            ctx.strokeStyle = '#556980';
            ctx.lineWidth = ringWidth;
            ctx.stroke();
          }

          // 3. Active GPS Route Polyline (crisp sky-blue line with dark casing)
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

            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.6;
            ctx.stroke();
            ctx.restore();
          }

          // 3b. Active InPost parcel delivery address icons (yellow parcel boxes + edge direction indicators)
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
          const mapSpanKm = Math.max(1, Math.round((halfW * 2) / 1000));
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
                  : '#e2e8f0';
          }

          // 4. Player Position & Heading Marker (always centered — sharp red tactical pointer)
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
          ctx.strokeStyle = '#0f172a';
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

  return (
    <button
      type="button"
      onClick={onOpenFullMap}
      aria-label="Otwórz pełną mapę GPS i wybierz cel"
      title="Dotknij, aby otworzyć całą mapę i wybrać cel GPS"
      className={`group pointer-events-auto relative block ${sizeClassName} rounded-xl overflow-hidden bg-[#18232f] border-[1.5px] border-[#5b6f84]/85 shadow-[0_6px_18px_rgba(0,0,0,0.45)] active:scale-95 transition-transform duration-150 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-sky-400 ${className}`}
    >
      <canvas ref={canvasRef} className="block w-full h-full pointer-events-none" />

      {/* Quiet Expand Affordance (hover / top-right) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 right-1 inline-flex items-center justify-center w-4 h-4 rounded bg-[#101821]/65 text-slate-300 group-hover:text-sky-300 transition-colors"
      >
        <Maximize2 className="w-2.5 h-2.5" />
      </span>

      {/* Bottom centered distance / scale pill */}
      <span
        ref={distBadgeRef}
        className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 rounded-md bg-[#111922]/85 border border-[#324354]/80 px-1.5 py-0.5 font-mono tabular-nums text-[9px] font-bold leading-none text-slate-200 whitespace-nowrap"
      >
        3 km
      </span>
    </button>
  );
};
