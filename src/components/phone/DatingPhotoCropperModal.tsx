import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Crop, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react';

interface DatingPhotoCropperModalProps {
  imageSrc: string;
  targetName: string;
  onConfirm: (croppedDataUrl: string) => void;
  onCancel: () => void;
}

type AspectPresetId = '1:1' | '4:5' | '3:4' | '16:9';

const ASPECT_PRESETS: Array<{ id: AspectPresetId; label: string; ratio: number }> = [
  { id: '1:1', label: '1:1 Kwadrat', ratio: 1 },
  { id: '4:5', label: '4:5 Portret', ratio: 4 / 5 },
  { id: '3:4', label: '3:4 Profil', ratio: 3 / 4 },
  { id: '16:9', label: '16:9 Kadr', ratio: 16 / 9 },
];

export const DatingPhotoCropperModal: React.FC<DatingPhotoCropperModalProps> = ({
  imageSrc,
  targetName,
  onConfirm,
  onCancel,
}) => {
  const [aspectId, setAspectId] = useState<AspectPresetId>('4:5');
  const [zoom, setZoom] = useState(1);
  const [rotationDeg, setRotationDeg] = useState<0 | 90 | 180 | 270>(0);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [imgSize, setImgSize] = useState<{ w: number; h: number } | null>(null);
  const [saving, setSaving] = useState(false);

  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImgSize({ w: img.naturalWidth || 400, h: img.naturalHeight || 400 });
      setOffset({ x: 0, y: 0 });
      setZoom(1);
    };
    img.src = imageSrc;
  }, [imageSrc]);

  const aspect = useMemo(
    () => ASPECT_PRESETS.find((p) => p.id === aspectId)?.ratio ?? 4 / 5,
    [aspectId]
  );

  // Preview frame dimensions inside modal
  const frameBox = useMemo(() => {
    const maxW = 290;
    const maxH = 310;
    let w = maxW;
    let h = w / aspect;
    if (h > maxH) {
      h = maxH;
      w = h * aspect;
    }
    return { w: Math.round(w), h: Math.round(h) };
  }, [aspect]);

  // Compute natural image dimensions after rotation
  const rotatedNatural = useMemo(() => {
    if (!imgSize) return { w: 400, h: 400 };
    return rotationDeg === 90 || rotationDeg === 270
      ? { w: imgSize.h, h: imgSize.w }
      : { w: imgSize.w, h: imgSize.h };
  }, [imgSize, rotationDeg]);

  // Base cover scale so frame is always filled cleanly
  const coverScale = useMemo(() => {
    const sx = frameBox.w / Math.max(1, rotatedNatural.w);
    const sy = frameBox.h / Math.max(1, rotatedNatural.h);
    return Math.max(sx, sy);
  }, [frameBox, rotatedNatural]);

  const clampOffset = (nx: number, ny: number, z = zoom) => {
    const drawnW = rotatedNatural.w * coverScale * z;
    const drawnH = rotatedNatural.h * coverScale * z;
    const maxDx = Math.max(0, (drawnW - frameBox.w) / 2);
    const maxDy = Math.max(0, (drawnH - frameBox.h) / 2);
    return {
      x: Math.max(-maxDx, Math.min(maxDx, nx)),
      y: Math.max(-maxDy, Math.min(maxDy, ny)),
    };
  };

  useEffect(() => {
    setOffset((prev) => clampOffset(prev.x, prev.y, zoom));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, aspectId, rotationDeg, imgSize]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleApplyCrop = () => {
    const img = imgRef.current;
    if (!img || !imgSize) return;
    setSaving(true);
    try {
      const outW = aspect >= 1 ? 620 : Math.round(620 * aspect);
      const outH = Math.round(outW / aspect);
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        onConfirm(imageSrc);
        return;
      }

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, outW, outH);

      const scaleToOutput = outW / frameBox.w;
      const totalScale = coverScale * zoom * scaleToOutput;

      ctx.save();
      ctx.translate(outW / 2 + offset.x * scaleToOutput, outH / 2 + offset.y * scaleToOutput);
      ctx.rotate((rotationDeg * Math.PI) / 180);
      ctx.scale(totalScale, totalScale);
      ctx.drawImage(img, -imgSize.w / 2, -imgSize.h / 2, imgSize.w, imgSize.h);
      ctx.restore();

      const resultDataUrl = canvas.toDataURL('image/jpeg', 0.86);
      onConfirm(resultDataUrl);
    } catch {
      onConfirm(imageSrc);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Crop className="w-4 h-4 text-rose-400 shrink-0" />
            <div className="min-w-0">
              <h4 className="text-sm font-bold truncate">Przytnij zdjęcie: {targetName}</h4>
              <p className="text-[10px] text-slate-400 truncate">
                Przesuń palcem lub myszą, ustaw przybliżenie i proporcje kadru
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="h-8 w-8 rounded-lg border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {/* Interactive Crop Viewport */}
          <div className="flex justify-center">
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{ width: frameBox.w, height: frameBox.h, touchAction: 'none' }}
              className="relative overflow-hidden rounded-xl border-2 border-rose-500/85 bg-slate-950 shadow-inner cursor-grab active:cursor-grabbing select-none flex items-center justify-center"
            >
              {imgSize && (
                <img
                  src={imageSrc}
                  alt="Podgląd przycięcia"
                  draggable={false}
                  style={{
                    width: imgSize.w,
                    height: imgSize.h,
                    maxWidth: 'none',
                    maxHeight: 'none',
                    transform: `translate(${offset.x}px, ${offset.y}px) rotate(${rotationDeg}deg) scale(${coverScale * zoom})`,
                    transformOrigin: 'center center',
                  }}
                  className="pointer-events-none select-none"
                />
              )}
              {/* Subtle rule-of-thirds overlay */}
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-35">
                {Array.from({ length: 9 }).map((_, idx) => (
                  <div key={idx} className="border border-white/25" />
                ))}
              </div>
            </div>
          </div>

          {/* Aspect Ratio Presets */}
          <div className="flex items-center justify-center gap-1.5 flex-wrap">
            {ASPECT_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setAspectId(p.id)}
                className={`rounded-lg px-2.5 py-1 text-[10.5px] font-bold border cursor-pointer transition-colors ${
                  aspectId === p.id
                    ? 'border-rose-400 bg-rose-600 text-white'
                    : 'border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-500'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Zoom + Rotate Controls */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 flex items-center gap-2.5">
            <ZoomOut className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="range"
              min={1}
              max={3.5}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 accent-rose-500 cursor-pointer"
            />
            <ZoomIn className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="font-mono text-[10.5px] w-10 text-right tabular-nums text-slate-300">
              {zoom.toFixed(1)}×
            </span>
            <button
              type="button"
              onClick={() =>
                setRotationDeg((prev) => ((prev + 90) % 360) as 0 | 90 | 180 | 270)
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 px-2 py-1 text-[10.5px] font-semibold cursor-pointer"
              title="Obróć o 90°"
            >
              <RotateCw className="w-3.5 h-3.5" /> 90°
            </button>
          </div>
        </div>

        <div className="px-4 py-3 border-t border-slate-800 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-xl border border-slate-700 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
          >
            Anuluj
          </button>
          <button
            type="button"
            disabled={!imgSize || saving}
            onClick={handleApplyCrop}
            className="flex-[1.5] inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <Check className="w-4 h-4" />
            {saving ? 'Zapisywanie...' : 'Przytnij i zapisz zdjęcie'}
          </button>
        </div>
      </div>
    </div>
  );
};
