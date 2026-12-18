import React, { useEffect, useRef } from 'react';
import { Flame, ShieldAlert, Sparkles } from 'lucide-react';

export type TensionParticleBurstKind =
  | 'gunshot'
  | 'knife'
  | 'punch'
  | 'stealth'
  | 'cash'
  | 'alarm'
  | 'spark';

export interface ExecutingTensionState {
  label: string;
  progress: number; // 0..100
  kind: TensionParticleBurstKind;
}

interface ModalParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  kind: TensionParticleBurstKind;
}

const WIDTH_STEPS = [
  'w-0',
  'w-[5%]',
  'w-[10%]',
  'w-[15%]',
  'w-[20%]',
  'w-[25%]',
  'w-[30%]',
  'w-[35%]',
  'w-[40%]',
  'w-[45%]',
  'w-[50%]',
  'w-[55%]',
  'w-[60%]',
  'w-[65%]',
  'w-[70%]',
  'w-[75%]',
  'w-[80%]',
  'w-[85%]',
  'w-[90%]',
  'w-[95%]',
  'w-full',
] as const;

function getWidthStepClass(pct: number): string {
  const clamped = Math.max(0, Math.min(100, pct));
  const idx = Math.round(clamped / 5);
  return WIDTH_STEPS[idx] ?? 'w-0';
}

function getPaletteForBurst(kind: TensionParticleBurstKind): string[] {
  switch (kind) {
    case 'gunshot':
      return ['#fef08a', '#fb923c', '#ef4444', '#dc2626', '#ffffff'];
    case 'knife':
      return ['#dc2626', '#f43f5e', '#fb7185', '#fda4af', '#e2e8f0'];
    case 'punch':
      return ['#fbbf24', '#f97316', '#ef4444', '#f8fafc'];
    case 'stealth':
      return ['#38bdf8', '#22d3ee', '#818cf8', '#a7f3d0'];
    case 'cash':
      return ['#22c55e', '#4ade80', '#86efac', '#facc15'];
    case 'alarm':
      return ['#ef4444', '#3b82f6', '#fca5a5', '#93c5fd'];
    case 'spark':
    default:
      return ['#fde047', '#fb923c', '#f59e0b', '#ffffff'];
  }
}

interface RobberyTensionBarProps {
  /** Current tension level 0..100 */
  tensionPct: number;
  /** Optional custom title */
  title?: string;
  /** Optional active violent robbery or stealth takedown execution bar */
  executing?: ExecutingTensionState | null;
  /** Incrementing trigger id + kind to spawn visual particle burst inside the bar */
  burstSignal?: { id: number; kind: TensionParticleBurstKind } | null;
  /** Compact variant for smaller popups like CarjackingPanel */
  compact?: boolean;
}

export const RobberyTensionBar: React.FC<RobberyTensionBarProps> = ({
  tensionPct,
  title = 'Napięcie akcji',
  executing = null,
  burstSignal = null,
  compact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<ModalParticle[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastBurstIdRef = useRef<number>(0);

  const clampedTension = Math.max(0, Math.min(100, Math.round(tensionPct)));
  const execPct = executing ? Math.max(0, Math.min(100, Math.round(executing.progress))) : 0;

  const spawnModalBurst = (kind: TensionParticleBurstKind) => {
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth || 320 : 320;
    const h = canvas ? canvas.clientHeight || 56 : 56;
    const cx = w * (0.25 + Math.random() * 0.5);
    const cy = h * 0.52;
    const colors = getPaletteForBurst(kind);
    const count = kind === 'gunshot' || kind === 'knife' ? 28 : 20;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed =
        kind === 'stealth'
          ? 28 + Math.random() * 68
          : 52 + Math.random() * 145;
      const maxLife = kind === 'stealth' ? 0.58 + Math.random() * 0.25 : 0.42 + Math.random() * 0.34;
      particlesRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (kind === 'cash' ? 24 : 8),
        radius: kind === 'gunshot' ? 2 + Math.random() * 2.8 : 1.6 + Math.random() * 2.4,
        color: colors[i % colors.length],
        life: maxLife,
        maxLife,
        kind,
      });
    }
    if (particlesRef.current.length > 90) {
      particlesRef.current = particlesRef.current.slice(-90);
    }
  };

  useEffect(() => {
    if (!burstSignal || burstSignal.id === lastBurstIdRef.current) return;
    lastBurstIdRef.current = burstSignal.id;
    spawnModalBurst(burstSignal.kind);
  }, [burstSignal]);

  useEffect(() => {
    if (!executing) return;
    const interval = window.setInterval(() => {
      const canvas = canvasRef.current;
      const w = canvas ? canvas.clientWidth || 320 : 320;
      const h = canvas ? canvas.clientHeight || 56 : 56;
      const colors = getPaletteForBurst(executing.kind);
      const px = (Math.max(4, executing.progress) / 100) * w;
      const py = h * 0.66;
      for (let i = 0; i < 4; i++) {
        const angle = (Math.random() - 0.5) * Math.PI * 1.4;
        const speed = 35 + Math.random() * 85;
        particlesRef.current.push({
          x: Math.min(w - 8, px),
          y: py,
          vx: -Math.abs(Math.cos(angle) * speed) * 0.6 + (Math.random() - 0.5) * 35,
          vy: Math.sin(angle) * speed - 12,
          radius: 1.5 + Math.random() * 2,
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 0.36,
          maxLife: 0.36,
          kind: executing.kind,
        });
      }
    }, 85);
    return () => window.clearInterval(interval);
  }, [executing?.kind, Boolean(executing)]);

  useEffect(() => {
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const canvas = canvasRef.current;
      if (canvas) {
        const cw = canvas.clientWidth;
        const ch = canvas.clientHeight;
        if (cw > 0 && ch > 0) {
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
            canvas.width = Math.round(cw * dpr);
            canvas.height = Math.round(ch * dpr);
          }
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, cw, ch);

            const alive: ModalParticle[] = [];
            for (const p of particlesRef.current) {
              p.life -= dt;
              if (p.life <= 0) continue;
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.vy += (p.kind === 'stealth' ? 10 : 75) * dt;
              p.vx *= 0.96;
              const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));

              ctx.save();
              ctx.globalAlpha = alpha;
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.radius * (0.65 + alpha * 0.5), 0, Math.PI * 2);
              ctx.fill();
              if (p.kind === 'gunshot' || p.kind === 'knife' || p.kind === 'spark') {
                ctx.strokeStyle = p.color;
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
                ctx.stroke();
              }
              ctx.restore();
              alive.push(p);
            }
            particlesRef.current = alive;
          }
        }
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const isCritical = clampedTension >= 75 || Boolean(executing);
  const tensionTag =
    clampedTension >= 85
      ? 'KRYTYCZNE!'
      : clampedTension >= 60
        ? 'Wysokie'
        : clampedTension >= 30
          ? 'Rośnie'
          : 'Kontrolowane';

  const barGradient =
    clampedTension >= 75
      ? 'bg-gradient-to-r from-amber-500 via-rose-500 to-red-500'
      : clampedTension >= 45
        ? 'bg-gradient-to-r from-emerald-400 via-amber-400 to-orange-500'
        : 'bg-gradient-to-r from-sky-400 to-emerald-400';

  const execGradient =
    executing?.kind === 'stealth'
      ? 'bg-gradient-to-r from-cyan-400 via-sky-500 to-indigo-500'
      : 'bg-gradient-to-r from-amber-400 via-orange-500 to-red-600';

  return (
    <div
      className={`relative overflow-hidden rounded-xl border ${
        isCritical
          ? 'border-rose-500/75 bg-rose-950/35 shadow-[0_0_16px_rgba(244,63,94,0.22)]'
          : 'border-slate-800 bg-slate-900/75'
      } ${compact ? 'px-2.5 py-1.5 space-y-1' : 'px-3 py-2 space-y-1.5'}`}
    >
      {/* 60fps Particle FX Overlay Canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
      />

      {/* Base Live Tension Meter */}
      <div className="relative z-0 flex items-center justify-between gap-2 text-[10px]">
        <span
          className={`inline-flex items-center gap-1 font-extrabold uppercase tracking-wide ${
            isCritical ? 'text-rose-200 animate-pulse' : 'text-slate-300'
          }`}
        >
          {isCritical ? (
            <Flame className="w-3 h-3 text-rose-400 shrink-0" />
          ) : (
            <ShieldAlert className="w-3 h-3 text-amber-400 shrink-0" />
          )}
          <span>{title}</span>
        </span>
        <span className="font-mono font-black text-white shrink-0">
          {clampedTension}% · {tensionTag}
        </span>
      </div>

      <div className="relative z-0 h-2 w-full rounded-full bg-slate-800/95 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barGradient} ${getWidthStepClass(clampedTension)}`}
        />
      </div>

      {/* Executing Strike / Stealth Takedown Tension Progress Bar */}
      {executing && (
        <div className="relative z-0 pt-1 space-y-1 border-t border-rose-500/35">
          <div className="flex items-center justify-between gap-2 text-[10px] font-black text-amber-200">
            <span className="inline-flex items-center gap-1 truncate">
              <Sparkles className="w-3 h-3 text-amber-300 animate-spin shrink-0" />
              <span className="truncate">{executing.label}</span>
            </span>
            <span className="font-mono shrink-0">{execPct}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-950 border border-amber-400/50 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-75 ${execGradient} ${getWidthStepClass(execPct)}`}
            />
          </div>
        </div>
      )}
    </div>
  );
};
