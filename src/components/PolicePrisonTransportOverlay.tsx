import React, { useEffect, useRef, useState } from 'react';
import { Lock, ShieldAlert, Siren, Volume2, VolumeX, X } from 'lucide-react';
import { getAudioChannelGain } from '../game/audioSettings';
import { ASSETS_IMAGES } from '../game/catalog';

export interface PoliceTransportEventInfo {
  destinationType: 'prison' | 'pretrial';
  playerName: string;
  reason: string;
  durationLabel: string;
  caseNumber?: string;
}

interface PolicePrisonTransportOverlayProps {
  event: PoliceTransportEventInfo;
  onComplete: () => void;
}

export const PolicePrisonTransportOverlay: React.FC<PolicePrisonTransportOverlayProps> = ({
  event,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const avatarImgRef = useRef<HTMLImageElement | null>(null);
  const [phase, setPhase] = useState<'arrest' | 'drive' | 'gate'>('arrest');
  const [progressPct, setProgressPct] = useState(0);
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  mutedRef.current = muted;

  // Load player avatar image for canvas rendering
  useEffect(() => {
    const img = new Image();
    img.src = ASSETS_IMAGES.playerAvatar;
    img.onload = () => {
      avatarImgRef.current = img;
    };
  }, []);

  // Synthesized Police Siren, Handcuff Click & Prison Gate Slam SFX
  useEffect(() => {
    let audioCtx: AudioContext | null = null;
    let sirenOsc: OscillatorNode | null = null;
    let sirenGain: GainNode | null = null;
    let lfoTimer: number | null = null;
    let slamTimer: number | null = null;
    let closed = false;

    const initAudio = () => {
      try {
        const AudioContextClass =
          window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextClass) return;
        audioCtx = new AudioContextClass();

        // Handcuff metallic double-click at start
        const playClick = (delaySec: number, freq: number) => {
          const sfx = getAudioChannelGain('sfx');
          if (!audioCtx || mutedRef.current || sfx <= 0) return;
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, audioCtx.currentTime + delaySec);
          osc.frequency.exponentialRampToValueAtTime(420, audioCtx.currentTime + delaySec + 0.06);
          g.gain.setValueAtTime(Math.max(0.0005, 0.08 * sfx), audioCtx.currentTime + delaySec);
          g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delaySec + 0.065);
          osc.connect(g);
          g.connect(audioCtx.destination);
          osc.start(audioCtx.currentTime + delaySec);
          osc.stop(audioCtx.currentTime + delaySec + 0.07);
        };

        playClick(0.25, 2200);
        playClick(0.42, 2600);

        // Two-tone Polish Police Siren ("Lelek" / Wail)
        sirenOsc = audioCtx.createOscillator();
        sirenGain = audioCtx.createGain();
        sirenOsc.type = 'sawtooth';
        sirenOsc.frequency.setValueAtTime(620, audioCtx.currentTime);
        const initialSirenVol = mutedRef.current ? 0 : 0.035 * getAudioChannelGain('sfx');
        sirenGain.gain.setValueAtTime(initialSirenVol, audioCtx.currentTime);

        // Low-pass filter to keep siren warm and non-harsh
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1450, audioCtx.currentTime);

        sirenOsc.connect(filter);
        filter.connect(sirenGain);
        sirenGain.connect(audioCtx.destination);
        sirenOsc.start();

        let high = false;
        const startMs = performance.now();
        lfoTimer = window.setInterval(() => {
          if (!audioCtx || !sirenOsc || !sirenGain || closed) return;
          const elapsed = (performance.now() - startMs) / 1000;
          const sfx = getAudioChannelGain('sfx');
          if (mutedRef.current || elapsed > 4.6 || sfx <= 0) {
            sirenGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.08);
            return;
          }
          sirenGain.gain.setTargetAtTime(0.035 * sfx, audioCtx.currentTime, 0.05);
          high = !high;
          const targetFreq = high ? 910 : 630;
          sirenOsc.frequency.setTargetAtTime(targetFreq, audioCtx.currentTime, 0.14);
        }, 380);

        // Heavy prison steel bars slam at 4.6s
        slamTimer = window.setTimeout(() => {
          const sfx = getAudioChannelGain('sfx');
          if (!audioCtx || closed || mutedRef.current || sfx <= 0) return;
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(160, audioCtx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(38, audioCtx.currentTime + 0.38);
          g.gain.setValueAtTime(Math.max(0.0005, 0.14 * sfx), audioCtx.currentTime);
          g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.42);
          osc.connect(g);
          g.connect(audioCtx.destination);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.44);
        }, 4600);
      } catch {
        // Ignore autoplay constraints if blocked
      }
    };

    initAudio();

    return () => {
      closed = true;
      if (lfoTimer !== null) window.clearInterval(lfoTimer);
      if (slamTimer !== null) window.clearTimeout(slamTimer);
      try {
        sirenOsc?.stop();
        audioCtx?.close();
      } catch {
        // ignore
      }
    };
  }, []);

  // Main 60fps Canvas Animation Loop + Auto-complete timer
  useEffect(() => {
    const TOTAL_DURATION_MS = 6800;
    const startTime = performance.now();
    let rafId = 0;

    const render = (now: number) => {
      const elapsed = now - startTime;
      const t = elapsed / 1000;
      const pct = Math.min(100, Math.round((elapsed / TOTAL_DURATION_MS) * 100));
      setProgressPct(pct);

      if (t < 1.7) {
        setPhase('arrest');
      } else if (t < 4.55) {
        setPhase('drive');
      } else {
        setPhase('gate');
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          drawPoliceTransportScene(ctx, canvas.width, canvas.height, t, event, avatarImgRef.current);
        }
      }

      if (elapsed >= TOTAL_DURATION_MS) {
        onComplete();
        return;
      }
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [event, onComplete]);

  const isPrison = event.destinationType === 'prison';

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/95 backdrop-blur-md p-3 sm:p-6 select-none">
      {/* Ambient pulsing red/blue police lightbar glow around the viewport */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-blue-600/25 blur-3xl animate-pulse" />
        <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-red-600/25 blur-3xl animate-pulse" />
      </div>

      <div className="relative w-full max-w-4xl overflow-hidden rounded-3xl border-2 border-slate-700/90 bg-slate-950 shadow-[0_0_80px_rgba(37,99,235,0.35)]">
        {/* Top Police Dispatch Header Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/95 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/40 shrink-0 animate-pulse">
              <Siren className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="rounded bg-blue-600 px-1.5 py-0.5 font-mono text-[10px] font-black tracking-wider text-white uppercase">
                  POLICJA · KONWÓJ K-04
                </span>
                <span className="rounded bg-red-600/20 border border-red-500/40 px-2 py-0.5 font-mono text-[10px] font-bold text-red-300 uppercase">
                  {phase === 'arrest'
                    ? 'ETAP 1/3 · ZATRZYMANIE I KAJDANKI'
                    : phase === 'drive'
                      ? 'ETAP 2/3 · TRANSPORT RADIOWOZEM'
                      : 'ETAP 3/3 · OSADZENIE W CELI'}
                </span>
              </div>
              <p className="text-xs font-bold text-slate-200 truncate mt-0.5">
                {isPrison
                  ? 'Doprowadzenie skazanego radiowozem do Zakładu Karnego'
                  : 'Doprowadzenie zatrzymanego radiowozem do Aresztu Śledczego'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="inline-flex items-center justify-center h-8 w-8 rounded-xl border border-slate-700 bg-slate-800/90 hover:bg-slate-700 text-slate-300 cursor-pointer"
              title={muted ? 'Włącz dźwięk syreny' : 'Wycisz syrenę'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-sky-400" />}
            </button>
            <button
              type="button"
              onClick={onComplete}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer transition-colors"
            >
              <span>Pomiń</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Main Animated 2D Canvas Stage */}
        <div className="relative aspect-[16/9] w-full bg-slate-950 overflow-hidden">
          <canvas
            ref={canvasRef}
            width={960}
            height={540}
            className="h-full w-full object-cover block"
          />

          {/* Top-Left Live Camera Overlay Tag */}
          <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-1.5 backdrop-blur-sm">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500 animate-ping" />
            <span className="font-mono text-[11px] font-bold tracking-wider text-slate-200 uppercase">
              REC · KAMERA NASOBNA / WIDEOREJESTRATOR RADIOWOZU
            </span>
          </div>

          {/* Rear-Seat Prisoner Window PiP (Player in back of squad car behind mesh grill) */}
          <div className="pointer-events-none absolute top-3 right-3 w-32 sm:w-40 overflow-hidden rounded-2xl border-2 border-slate-600/90 bg-[#1a2936] shadow-2xl">
            <div className="bg-slate-900/95 px-2 py-1 text-[9px] font-mono font-bold text-sky-300 uppercase tracking-wider flex items-center justify-between">
              <span>PRZEDZIAŁ KONWOJU</span>
              <Lock className="w-2.5 h-2.5 text-red-400" />
            </div>
            <div className="relative h-28 sm:h-32 w-full overflow-hidden bg-[#223747]">
              <img
                src={ASSETS_IMAGES.playerAvatar}
                alt={event.playerName}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
              {/* Red / Blue Alternating Siren Reflection on Player's Face */}
              <div
                className="absolute inset-0 mix-blend-screen opacity-55 transition-colors duration-150"
                style={{
                  background:
                    progressPct % 8 < 4
                      ? 'linear-gradient(135deg, rgba(37,99,235,0.65) 0%, transparent 70%)'
                      : 'linear-gradient(225deg, rgba(239,68,68,0.65) 0%, transparent 70%)',
                }}
              />
              {/* Police Cage / Window Security Mesh Overlay */}
              <div
                className="absolute inset-0 opacity-65"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(0deg, rgba(15,23,42,0.75) 0px, rgba(15,23,42,0.75) 2px, transparent 2px, transparent 10px), repeating-linear-gradient(90deg, rgba(15,23,42,0.75) 0px, rgba(15,23,42,0.75) 2px, transparent 2px, transparent 10px)',
                }}
              />
              <div className="absolute bottom-1 left-1 right-1 rounded bg-slate-950/85 px-1.5 py-0.5 text-center font-mono text-[9px] font-bold text-red-300 truncate">
                🔒 KAJDANKI · {event.playerName}
              </div>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full bg-slate-900 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-600 via-sky-400 to-red-500 transition-all duration-100"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Bottom Commitment Order & Action Footer */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-900/95 px-4 py-3.5 border-t border-slate-800">
          <div className="flex items-start gap-3 min-w-0">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-500/40 bg-red-950/60 text-red-400">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wide text-white">
                  {isPrison ? 'NAKAZ OSADZENIA W ZAKŁADZIE KARNYM' : 'PROTOKÓŁ ZATRZYMANIA — ARESZT ŚLEDCZY'}
                </span>
                {event.caseNumber && (
                  <span className="rounded bg-slate-800 border border-slate-700 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                    Sygn. {event.caseNumber}
                  </span>
                )}
                <span className="rounded bg-red-600/25 border border-red-500/40 px-2 py-0.5 font-mono text-[10px] font-bold text-red-300">
                  Wymiar: {event.durationLabel}
                </span>
              </div>
              <p className="text-xs text-slate-300 line-clamp-1">
                Podstawa: <strong className="text-white">{event.reason}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onComplete}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-red-600/30 cursor-pointer shrink-0 transition-colors"
          >
            <Lock className="w-4 h-4" />
            <span>{isPrison ? 'Wejdź do celi więziennej' : 'Wejdź do celi aresztu'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Draws the 3-stage cinematic Polish Police squad car ("RADIOWÓZ POLICJA") arrest & prison transport animation.
 */
function drawPoliceTransportScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  event: PoliceTransportEventInfo,
  avatarImg: HTMLImageElement | null
) {
  ctx.save();

  // Siren strobe state (alternates every 140ms)
  const strobeBlue = Math.floor(t * 7.5) % 2 === 0;

  // Screen shake when prison gate slams at t = 4.55..4.95
  if (t >= 4.55 && t <= 4.95) {
    const intensity = (1 - (t - 4.55) / 0.4) * 10;
    ctx.translate((Math.random() - 0.5) * intensity, (Math.random() - 0.5) * intensity);
  }

  // 1. Night Sky Gradient with Siren Ambience
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  skyGrad.addColorStop(0, '#040814');
  skyGrad.addColorStop(0.55, strobeBlue ? '#0b1938' : '#260b17');
  skyGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Ambient Siren Cone in Sky
  const ambientGlow = ctx.createRadialGradient(
    w * 0.48,
    h * 0.52,
    10,
    w * 0.48,
    h * 0.52,
    w * 0.55
  );
  if (strobeBlue) {
    ambientGlow.addColorStop(0, 'rgba(37, 99, 235, 0.32)');
    ambientGlow.addColorStop(1, 'rgba(37, 99, 235, 0)');
  } else {
    ambientGlow.addColorStop(0, 'rgba(239, 68, 68, 0.32)');
    ambientGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
  }
  ctx.fillStyle = ambientGlow;
  ctx.fillRect(0, 0, w, h);

  // Scrolling factor: stationary during phase 1 (0..1.5s), fast acceleration in phase 2 (1.5..4.55s), braking at prison gate
  let scrollPx = 0;
  let carX = w * 0.22;
  let speedFactor = 0;

  if (t < 1.55) {
    scrollPx = 0;
    carX = w * 0.18;
    speedFactor = 0;
  } else if (t < 4.55) {
    const driveT = t - 1.55;
    speedFactor = Math.min(1, driveT * 1.4);
    scrollPx = driveT * 680;
    carX = w * 0.18 + Math.sin(driveT * 3.2) * 8 + Math.min(85, driveT * 35);
  } else {
    const gateT = Math.min(1, (t - 4.55) / 0.8);
    scrollPx = 3.0 * 680 + gateT * 110;
    carX = w * 0.27 + gateT * 45;
    speedFactor = Math.max(0, 1 - gateT * 1.5);
  }

  const horizonY = h * 0.68;

  // 2. Parallax City Skyline Silhouette
  ctx.fillStyle = '#091020';
  for (let i = 0; i < 16; i++) {
    const bw = 75 + ((i * 37) % 60);
    const bh = 95 + ((i * 53) % 130);
    const bx = ((i * 115 - scrollPx * 0.22) % (w + 220)) - 110;
    const by = horizonY - bh;
    ctx.fillRect(bx, by, bw, bh);

    // Lit apartment windows
    ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
    for (let wy = by + 14; wy < horizonY - 18; wy += 20) {
      for (let wx = bx + 10; wx < bx + bw - 14; wx += 16) {
        if ((wx + wy + i) % 3 === 0) {
          ctx.fillRect(wx, wy, 7, 10);
        }
      }
    }
    ctx.fillStyle = '#091020';
  }

  // 3. Prison Complex & Watchtower on the Right (approaches in Phase 2/3)
  const prisonBaseX = t < 2.2 ? w + 300 : w * 0.58 + Math.max(0, (4.35 - t) * 310);
  if (prisonBaseX < w + 250) {
    drawPrisonFortress(ctx, prisonBaseX, horizonY, w, h, t, event.destinationType === 'prison');
  }

  // 4. Streetlamps Scrolling Along the Road
  for (let i = 0; i < 7; i++) {
    const lampX = ((i * 240 - scrollPx * 0.85) % (w + 260)) - 60;
    const lampTopY = horizonY - 145;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(lampX, horizonY);
    ctx.lineTo(lampX, lampTopY);
    ctx.lineTo(lampX + 24, lampTopY - 6);
    ctx.stroke();

    // Warm sodium lamp glow
    const lampGlow = ctx.createRadialGradient(lampX + 24, lampTopY - 4, 2, lampX + 24, lampTopY + 30, 85);
    lampGlow.addColorStop(0, 'rgba(251, 191, 36, 0.75)');
    lampGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = lampGlow;
    ctx.beginPath();
    ctx.arc(lampX + 24, lampTopY - 4, 80, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Wet Asphalt Road & Siren Reflections
  const roadGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  roadGrad.addColorStop(0, '#0f172a');
  roadGrad.addColorStop(0.35, '#1e293b');
  roadGrad.addColorStop(1, '#090d16');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Curb line
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, horizonY - 4, w, 6);

  // Wet asphalt red/blue reflection under the squad car
  const roadReflect = ctx.createRadialGradient(
    carX + 190,
    horizonY + 65,
    10,
    carX + 190,
    horizonY + 65,
    240
  );
  if (strobeBlue) {
    roadReflect.addColorStop(0, 'rgba(59, 130, 246, 0.45)');
    roadReflect.addColorStop(1, 'rgba(59, 130, 246, 0)');
  } else {
    roadReflect.addColorStop(0, 'rgba(239, 68, 68, 0.45)');
    roadReflect.addColorStop(1, 'rgba(239, 68, 68, 0)');
  }
  ctx.fillStyle = roadReflect;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Dashed white road lane markings
  ctx.fillStyle = '#e2e8f0';
  const dashOffset = -(scrollPx * 1.35) % 110;
  for (let x = dashOffset - 110; x < w + 110; x += 110) {
    ctx.fillRect(x, horizonY + 58, 56, 7);
  }

  // 6. Draw Polish Police Squad Car ("POLICJA" Radiowóz)
  const carY = horizonY - 22;
  const wheelAngle = scrollPx * 0.045;
  drawPolishPoliceCar(ctx, carX, carY, wheelAngle, strobeBlue, speedFactor, t, avatarImg);

  // 7. Phase 1: Officer escorting handcuffed player into the squad car (0.0s .. 1.65s)
  if (t < 1.68) {
    drawArrestEscortToCar(ctx, carX, carY, t, avatarImg);
  }

  // 8. Phase 3: Heavy Steel Prison Bars Slamming Shut Across the Screen (t >= 4.5s)
  if (t >= 4.45) {
    const slamProgress = Math.min(1, (t - 4.45) / 0.25);
    drawSlammingPrisonBars(ctx, w, h, slamProgress, event);
  }

  ctx.restore();
}

function drawPrisonFortress(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  horizonY: number,
  w: number,
  _h: number,
  t: number,
  isPrison: boolean
) {
  ctx.save();

  // Concrete perimeter wall
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(baseX, horizonY - 210, w - baseX + 200, 210);

  // Guard Watchtower
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(baseX + 25, horizonY - 295, 68, 90);
  ctx.fillStyle = '#334155';
  ctx.fillRect(baseX + 16, horizonY - 305, 86, 14);

  // Searchlight beam sweeping from watchtower
  const sweepAngle = Math.sin(t * 2.4) * 0.25;
  ctx.save();
  ctx.translate(baseX + 58, horizonY - 275);
  ctx.rotate(sweepAngle);
  const beamGrad = ctx.createLinearGradient(0, 0, -340, 260);
  beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
  beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-360, 220);
  ctx.lineTo(-240, 290);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Barbed wire coils along top of wall
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  for (let x = baseX + 4; x < w + 80; x += 22) {
    ctx.beginPath();
    ctx.arc(x, horizonY - 214, 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Illuminated Prison Gate Archway
  const gateX = baseX + 115;
  const gateW = 175;
  const gateH = 150;
  ctx.fillStyle = '#090d16';
  ctx.fillRect(gateX, horizonY - gateH, gateW, gateH);

  // Steel bars inside the prison gate
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 4;
  for (let gx = gateX + 14; gx < gateX + gateW; gx += 18) {
    ctx.beginPath();
    ctx.moveTo(gx, horizonY - gateH);
    ctx.lineTo(gx, horizonY);
    ctx.stroke();
  }

  // Sign board above gate
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(gateX - 10, horizonY - gateH - 36, gateW + 20, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    isPrison ? 'ZAKŁAD KARNY · BRAMA GŁÓWNA' : 'ARESZT ŚLEDCZY · IZBA ZATRZYMAŃ',
    gateX + gateW / 2,
    horizonY - gateH - 17
  );

  ctx.restore();
}

function drawPolishPoliceCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  wheelAngle: number,
  strobeBlue: boolean,
  speedFactor: number,
  t: number,
  avatarImg: HTMLImageElement | null
) {
  ctx.save();
  // Subtle suspension bounce while driving
  const bounceY = speedFactor > 0 ? Math.sin(t * 28) * 1.8 : 0;
  ctx.translate(x, y + bounceY);

  // Speed motion streaks behind car when moving fast
  if (speedFactor > 0.2) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const sy = -95 + i * 22;
      const len = (45 + ((i * 29) % 60)) * speedFactor;
      ctx.beginPath();
      ctx.moveTo(-20 - (i % 3) * 18, sy);
      ctx.lineTo(-20 - (i % 3) * 18 - len, sy);
      ctx.stroke();
    }
  }

  // Headlight Bright Beam cutting forward into the night
  const headBeam = ctx.createLinearGradient(385, -35, 690, 15);
  headBeam.addColorStop(0, 'rgba(254, 249, 195, 0.72)');
  headBeam.addColorStop(1, 'rgba(254, 249, 195, 0)');
  ctx.fillStyle = headBeam;
  ctx.beginPath();
  ctx.moveTo(380, -44);
  ctx.lineTo(700, -95);
  ctx.lineTo(700, 48);
  ctx.lineTo(380, -18);
  ctx.closePath();
  ctx.fill();

  // Red Taillight Glow at rear
  const tailGlow = ctx.createRadialGradient(8, -42, 2, 8, -42, 48);
  tailGlow.addColorStop(0, 'rgba(239, 68, 68, 0.85)');
  tailGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = tailGlow;
  ctx.beginPath();
  ctx.arc(8, -42, 48, 0, Math.PI * 2);
  ctx.fill();

  // Car Shadow on road
  ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
  ctx.beginPath();
  ctx.ellipse(195, 34, 200, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Car Body Lower Chassis & Upper Cabin (Silver-Metallic Polish Police Livery)
  const bodyGrad = ctx.createLinearGradient(0, -125, 0, 10);
  bodyGrad.addColorStop(0, '#f1f5f9');
  bodyGrad.addColorStop(0.55, '#cbd5e1');
  bodyGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = bodyGrad;

  ctx.beginPath();
  ctx.moveTo(12, -16);
  ctx.lineTo(12, -62);
  ctx.lineTo(58, -74);
  ctx.lineTo(105, -124); // Rear pillar
  ctx.lineTo(255, -124); // Roofline
  ctx.lineTo(318, -72); // Windshield
  ctx.lineTo(386, -56); // Hood
  ctx.lineTo(392, -16); // Front bumper
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Reflective Blue Police Band along the side with white "POLICJA" text
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(16, -58, 370, 26);

  // Reflective White Checkered / Dashed Accent Strip
  ctx.fillStyle = '#eff6ff';
  for (let sx = 20; sx < 375; sx += 18) {
    ctx.fillRect(sx, -35, 10, 3);
  }

  // "POLICJA" Stencil Lettering on the Door
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POLICJA', 198, -38);

  // Tactical Squad Number on Rear Fender
  ctx.font = 'bold 11px monospace';
  ctx.fillText('K-04', 52, -41);

  // Windows (Rear Prisoner Compartment + Front Officer Cabin)
  // 1) Rear Prisoner Window
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(112, -116);
  ctx.lineTo(188, -116);
  ctx.lineTo(188, -74);
  ctx.lineTo(75, -74);
  ctx.closePath();
  ctx.clip();

  ctx.fillStyle = '#172536';
  ctx.fillRect(70, -120, 125, 50);

  // Draw the player inside the rear seat once loaded (t >= 1.25s)
  if (t >= 1.25) {
    if (avatarImg) {
      ctx.drawImage(avatarImg, 114, -122, 54, 96);
    } else {
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(140, -96, 13, 0, Math.PI * 2);
      ctx.fill();
    }
    // Red/Blue siren flash inside prisoner cabin
    ctx.fillStyle = strobeBlue ? 'rgba(59, 130, 246, 0.32)' : 'rgba(239, 68, 68, 0.32)';
    ctx.fillRect(70, -120, 125, 50);
  }

  // Security Mesh Bars on Rear Prisoner Window
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  for (let bx = 82; bx < 190; bx += 10) {
    ctx.beginPath();
    ctx.moveTo(bx, -118);
    ctx.lineTo(bx - 6, -72);
    ctx.stroke();
  }
  ctx.restore();

  // 2) Front Officer Window
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(198, -116);
  ctx.lineTo(250, -116);
  ctx.lineTo(304, -74);
  ctx.lineTo(198, -74);
  ctx.closePath();
  ctx.fill();

  // Police Officer Driver Silhouette in Front Seat
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(242, -96, 11, 0, Math.PI * 2);
  ctx.fill();
  // Police Cap
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(231, -108, 24, 5);

  // Roof LED Lightbar ("Koguty Policyjne")
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(156, -136, 68, 12);
  // Left Blue LED Module
  ctx.fillStyle = strobeBlue ? '#3b82f6' : '#1e3a8a';
  ctx.fillRect(158, -135, 30, 9);
  // Right Red LED Module
  ctx.fillStyle = !strobeBlue ? '#ef4444' : '#7f1d1d';
  ctx.fillRect(192, -135, 30, 9);

  // Intense Strobe Flare on Active Roof Lightbar
  const flareX = strobeBlue ? 173 : 207;
  const flareGrad = ctx.createRadialGradient(flareX, -131, 2, flareX, -131, 75);
  if (strobeBlue) {
    flareGrad.addColorStop(0, 'rgba(147, 197, 253, 0.95)');
    flareGrad.addColorStop(0.35, 'rgba(37, 99, 235, 0.55)');
    flareGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
  } else {
    flareGrad.addColorStop(0, 'rgba(254, 202, 202, 0.95)');
    flareGrad.addColorStop(0.35, 'rgba(239, 68, 68, 0.55)');
    flareGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
  }
  ctx.fillStyle = flareGrad;
  ctx.beginPath();
  ctx.arc(flareX, -131, 75, 0, Math.PI * 2);
  ctx.fill();

  // Headlight & Taillight Lenses
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(380, -50, 10, 14);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(10, -52, 7, 16);

  // Front & Rear Spinning Alloy Wheels
  drawCarWheel(ctx, 86, 4, 30, wheelAngle);
  drawCarWheel(ctx, 316, 4, 30, wheelAngle);

  ctx.restore();
}

function drawCarWheel(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  radius: number,
  angle: number
) {
  ctx.save();
  ctx.translate(wx, wy);

  // Wheel arch cutout shadow
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(0, 0, radius + 5, 0, Math.PI * 2);
  ctx.fill();

  // Rubber Tire
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Alloy Rim
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.62, 0, Math.PI * 2);
  ctx.fill();

  // Rotating Spokes
  ctx.rotate(angle);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * radius * 0.6, Math.sin(a) * radius * 0.6);
    ctx.stroke();
  }

  ctx.restore();
}

function drawArrestEscortToCar(
  ctx: CanvasRenderingContext2D,
  carX: number,
  carY: number,
  t: number,
  avatarImg: HTMLImageElement | null
) {
  ctx.save();
  const walkProgress = Math.min(1, t / 1.35);
  const startX = carX - 110;
  const targetX = carX + 125; // Rear door of the squad car
  const px = startX + (targetX - startX) * walkProgress;
  const py = carY + 12 + Math.sin(t * 18) * 3;
  const fadeAlpha = t > 1.3 ? Math.max(0, 1 - (t - 1.3) / 0.35) : 1;
  ctx.globalAlpha = fadeAlpha;

  // Escorting Police Officer behind the player
  const officerX = px - 36;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(officerX - 14, py - 68, 28, 52);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(officerX - 14, py - 58, 28, 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 7px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POLICJA', officerX, py - 48);
  // Officer head & cap
  ctx.fillStyle = '#fdba74';
  ctx.beginPath();
  ctx.arc(officerX, py - 80, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(officerX - 12, py - 92, 24, 6);

  // Player being escorted in handcuffs
  if (avatarImg) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(px - 22, py - 96, 44, 82, 10);
    ctx.clip();
    ctx.drawImage(avatarImg, px - 22, py - 96, 44, 82);
    ctx.restore();
  } else {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(px - 14, py - 68, 28, 52);
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(px, py - 80, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // Metallic Handcuffs on Player's Wrists
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(px - 5, py - 36, 5, 0, Math.PI * 2);
  ctx.arc(px + 5, py - 36, 5, 0, Math.PI * 2);
  ctx.stroke();

  // Floating "KLIK! ZAKUCIE W KAJDANKI" callout tag
  ctx.fillStyle = 'rgba(220, 38, 38, 0.92)';
  ctx.beginPath();
  ctx.roundRect(px - 75, py - 132, 150, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('🔒 ZAKUTO W KAJDANKI!', px, py - 116);

  ctx.restore();
}

function drawSlammingPrisonBars(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  progress: number,
  event: PoliceTransportEventInfo
) {
  ctx.save();

  // Dark vignette as cell doors close
  ctx.fillStyle = `rgba(2, 6, 23, ${0.55 * progress})`;
  ctx.fillRect(0, 0, w, h);

  const halfW = (w / 2) * progress;

  // Heavy horizontal top & bottom steel crossbars
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 56, halfW, 22);
  ctx.fillRect(w - halfW, 56, halfW, 22);
  ctx.fillRect(0, h - 76, halfW, 22);
  ctx.fillRect(w - halfW, h - 76, halfW, 22);

  // Vertical steel bars closing from left and right
  const barSpacing = 68;
  for (let bx = 28; bx < halfW; bx += barSpacing) {
    // Left door bar
    const barGradL = ctx.createLinearGradient(bx - 7, 0, bx + 7, 0);
    barGradL.addColorStop(0, '#0f172a');
    barGradL.addColorStop(0.45, '#64748b');
    barGradL.addColorStop(1, '#1e293b');
    ctx.fillStyle = barGradL;
    ctx.fillRect(bx - 7, 0, 14, h);

    // Right door bar
    const rx = w - bx;
    const barGradR = ctx.createLinearGradient(rx - 7, 0, rx + 7, 0);
    barGradR.addColorStop(0, '#0f172a');
    barGradR.addColorStop(0.45, '#64748b');
    barGradR.addColorStop(1, '#1e293b');
    ctx.fillStyle = barGradR;
    ctx.fillRect(rx - 7, 0, 14, h);
  }

  // Center Steel Lock Plate & Official Stamp once bars meet
  if (progress >= 0.92) {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(w / 2 - 210, h / 2 - 58, 420, 116, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.font = '900 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      event.destinationType === 'prison'
        ? '🔒 OSADZONY W ZAKŁADZIE KARNYM'
        : '🔒 OSADZONY W ARESZCIE ŚLEDCZYM',
      w / 2,
      h / 2 - 14
    );

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`WYMIAR: ${event.durationLabel.toUpperCase()}`, w / 2, h / 2 + 16);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.fillText(
      event.reason.length > 52 ? `${event.reason.slice(0, 52)}...` : event.reason,
      w / 2,
      h / 2 + 38
    );
  }

  ctx.restore();
}
