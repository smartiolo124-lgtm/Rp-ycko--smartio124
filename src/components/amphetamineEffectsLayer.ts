/**
 * Dedicated 2D Visual Effects Layer for Amphetamine ("biały proszek").
 *
 * Driven by a SINGLE continuous signed parameter `intensity` in [-1, 1]:
 *   > 0  : active stimulation (0..0.68 standard stimulation, 0.68..1.0 strong overstimulation)
 *   < 0  : comedown ("zjazd") easing smoothly back to 0
 *   = 0  : sober (zero work, layer cleared)
 *
 * Renders onto a separate overlay <canvas> placed directly over the 2D scene canvas
 * and strictly underneath all HUD / controls, keeping original object graphics and proportions intact.
 */

export interface AmphetamineFxFrameParams {
  /** Base 2D scene canvas (background, environment, cars, NPCs, lighting) */
  sourceCanvas: HTMLCanvasElement;
  /** Dedicated overlay canvas sitting above the 2D scene and below the HUD */
  fxCanvas: HTMLCanvasElement;
  /** CSS width of viewport */
  cw: number;
  /** CSS height of viewport */
  chH: number;
  /** Single signed intensity parameter in [-1, 1] */
  intensity: number;
  /** Current timestamp in seconds */
  nowSec: number;
  /** Camera / scene motion velocity in world px/sec */
  camVelX: number;
  camVelY: number;
  /** Baseline multi-month sober grayscale [0..65] if any */
  baseGrayscalePct: number;
  /** Respect prefers-reduced-motion */
  reducedMotion?: boolean;
}

export interface AmphetamineSceneStyles {
  /** CSS filter applied strictly to the 2D world canvas (never HUD) */
  canvasFilter: string;
  /** CSS transform applied strictly to the 2D world canvas (never HUD) */
  canvasTransform: string;
}

// Reusable half-resolution buffer for ultra-fast motion trailing & glow compositing
let prevFrameBuf: HTMLCanvasElement | null = null;
let prevFrameCtx: CanvasRenderingContext2D | null = null;
let hasPrevFrame = false;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Computes deterministic, smooth burst envelopes (0..1) for periodic tremor & perceptual glitches
 * so strong stimulation effects pulse realistically rather than shaking nonstop.
 */
function computeStimulationPulses(stim: number, nowSec: number): {
  focusFlutter: number;
  tremorEnv: number;
  perceptionGlitch: number;
} {
  if (stim <= 0.04) {
    return { focusFlutter: 0, tremorEnv: 0, perceptionGlitch: 0 };
  }

  // Subtle focus flutter every ~7-10s (short 1.2s soft micro-focus shift)
  const rawFocus = Math.max(0, Math.sin(nowSec * 0.78) * Math.sin(nowSec * 0.31 + 0.6));
  const focusFlutter = Math.pow(rawFocus, 3.0) * stim;

  // Periodic micro-tremor bursts when stimulation > 0.42 (every ~6-8s for ~1.5s)
  const strongNorm = clamp((stim - 0.42) / 0.58, 0, 1);
  const rawTremor = Math.max(0, Math.sin(nowSec * 0.85 + 0.4) * Math.sin(nowSec * 0.41 + 1.9));
  const tremorEnv = Math.pow(rawTremor, 2.8) * strongNorm;

  // Momentary perceptual disturbances when stimulation > 0.50 (every ~9-12s for ~1.1s)
  const glitchNorm = clamp((stim - 0.5) / 0.5, 0, 1);
  const rawGlitch = Math.max(0, Math.sin(nowSec * 0.64 + 2.3) * Math.sin(nowSec * 0.27 + 0.8));
  const perceptionGlitch = Math.pow(rawGlitch, 3.8) * glitchNorm;

  return { focusFlutter, tremorEnv, perceptionGlitch };
}

/**
 * Computes GPU-composited filter & micro-motion transform for the 2D scene canvas
 * from the single `intensity` parameter [-1, 1].
 */
export function computeAmphetamineSceneStyles(
  intensity: number,
  nowSec: number,
  baseGrayscalePct: number,
  reducedMotion = false
): AmphetamineSceneStyles {
  const clamped = clamp(intensity, -1, 1);
  if (Math.abs(clamped) < 0.008) {
    return {
      canvasFilter: baseGrayscalePct > 0 ? `grayscale(${baseGrayscalePct}%)` : '',
      canvasTransform: '',
    };
  }

  // 1. Active Stimulation (intensity > 0)
  if (clamped > 0) {
    const stim = clamped;
    const { focusFlutter, tremorEnv, perceptionGlitch } = computeStimulationPulses(stim, nowSec);

    const contrastPct = Math.round(100 + stim * 22 + perceptionGlitch * 8);
    const saturatePct = Math.round(100 + stim * 24 + perceptionGlitch * 6);
    const brightnessPct = (100 + stim * 6.5 + perceptionGlitch * 3).toFixed(1);
    const microBlurPx = focusFlutter * 0.55 + perceptionGlitch * 0.45;

    const filterParts: string[] = [];
    if (microBlurPx > 0.04) {
      filterParts.push(`blur(${microBlurPx.toFixed(2)}px)`);
    }
    filterParts.push(
      `contrast(${contrastPct}%)`,
      `saturate(${saturatePct}%)`,
      `brightness(${brightnessPct}%)`
    );

    // Subtle motion drift + periodic high-frequency micro-tremor at stronger stimulation
    let canvasTransform = '';
    if (!reducedMotion && stim > 0.14) {
      const subtleBreathScale = 1 + stim * 0.008 + tremorEnv * 0.006 + perceptionGlitch * 0.005;
      const driftX = Math.sin(nowSec * 1.9) * 0.9 * stim;
      const driftY = Math.cos(nowSec * 1.45) * 0.7 * stim;
      const tremorX =
        tremorEnv > 0.02
          ? (Math.sin(nowSec * 46) * 1.85 + Math.cos(nowSec * 71) * 0.95) * tremorEnv
          : 0;
      const tremorY =
        tremorEnv > 0.02
          ? (Math.cos(nowSec * 53) * 1.55 + Math.sin(nowSec * 67) * 0.8) * tremorEnv
          : 0;
      const totalX = (driftX + tremorX).toFixed(2);
      const totalY = (driftY + tremorY).toFixed(2);
      canvasTransform = `translate3d(${totalX}px, ${totalY}px, 0) scale(${subtleBreathScale.toFixed(4)})`;
    }

    return {
      canvasFilter: filterParts.join(' '),
      canvasTransform,
    };
  }

  // 2. Comedown / Zjazd (intensity < 0) — gradual desaturation, darkening & smooth recovery
  const crash = -clamped;
  const totalGray = Math.min(78, Math.round(baseGrayscalePct + crash * 42));
  const saturatePct = Math.max(36, Math.round(100 - crash * 52 - baseGrayscalePct * 0.35));
  const contrastPct = Math.max(85, Math.round(100 - crash * 11));
  const fatigueBreath = Math.sin(nowSec * 0.65) * 1.6 * crash;
  const brightnessPct = Math.max(72, 100 - crash * 22 + fatigueBreath).toFixed(1);
  const wearyBlurPx = crash * 0.42;

  const filterParts: string[] = [];
  if (totalGray > 0) filterParts.push(`grayscale(${totalGray}%)`);
  if (wearyBlurPx > 0.05) filterParts.push(`blur(${wearyBlurPx.toFixed(2)}px)`);
  filterParts.push(
    `saturate(${saturatePct}%)`,
    `contrast(${contrastPct}%)`,
    `brightness(${brightnessPct}%)`
  );

  return {
    canvasFilter: filterParts.join(' '),
    canvasTransform: '',
  };
}

/**
 * Renders the dedicated 2D visual effects overlay canvas directly above the 2D scene.
 * Runs at half resolution for minimal GPU/CPU overhead (60 FPS safe).
 */
export function renderAmphetamineFxLayer(params: AmphetamineFxFrameParams): AmphetamineSceneStyles {
  const {
    sourceCanvas,
    fxCanvas,
    cw,
    chH,
    intensity,
    nowSec,
    camVelX,
    camVelY,
    baseGrayscalePct,
    reducedMotion = false,
  } = params;

  const clamped = clamp(intensity, -1, 1);
  const styles = computeAmphetamineSceneStyles(clamped, nowSec, baseGrayscalePct, reducedMotion);

  const fxCtx = fxCanvas.getContext('2d');
  if (!fxCtx || cw < 32 || chH < 32) {
    hasPrevFrame = false;
    return styles;
  }

  // Half-resolution overlay canvas (4x fewer pixels, crisp enough for atmospheric glow/smear/vignette)
  const targetW = Math.max(64, Math.round(cw * 0.5));
  const targetH = Math.max(64, Math.round(chH * 0.5));
  if (fxCanvas.width !== targetW || fxCanvas.height !== targetH) {
    fxCanvas.width = targetW;
    fxCanvas.height = targetH;
    hasPrevFrame = false;
  }

  fxCtx.clearRect(0, 0, targetW, targetH);

  if (Math.abs(clamped) < 0.008) {
    hasPrevFrame = false;
    return styles;
  }

  // Ensure reusable previous-frame buffer exists when stimulation smear/glitch is active
  if (clamped > 0.04) {
    if (!prevFrameBuf && typeof document !== 'undefined') {
      prevFrameBuf = document.createElement('canvas');
      prevFrameCtx = prevFrameBuf.getContext('2d');
    }
    if (prevFrameBuf && prevFrameCtx) {
      if (prevFrameBuf.width !== targetW || prevFrameBuf.height !== targetH) {
        prevFrameBuf.width = targetW;
        prevFrameBuf.height = targetH;
        hasPrevFrame = false;
      }
    }
  } else {
    hasPrevFrame = false;
  }

  // ========================
  // A. STIMULATION PHASE (intensity > 0)
  // ========================
  if (clamped > 0) {
    const stim = clamped;
    const { focusFlutter, tremorEnv, perceptionGlitch } = computeStimulationPulses(stim, nowSec);

    fxCtx.save();

    // 1. Subtle crisp electric glow / halation across lights, cars, NPCs & bright surfaces
    const glowAlpha = Math.min(0.16, 0.04 + stim * 0.1 + perceptionGlitch * 0.03);
    fxCtx.globalCompositeOperation = 'lighter';
    fxCtx.globalAlpha = glowAlpha;
    const glowExpand = 2 + stim * 3;
    fxCtx.drawImage(
      sourceCanvas,
      0,
      0,
      sourceCanvas.width,
      sourceCanvas.height,
      -glowExpand,
      -glowExpand,
      targetW + glowExpand * 2,
      targetH + glowExpand * 2
    );
    fxCtx.globalCompositeOperation = 'source-over';
    fxCtx.globalAlpha = 1;

    // 2. Subtle motion smear / trailing during movement or strong stimulation
    if (!reducedMotion && prevFrameBuf && hasPrevFrame) {
      const camSpeed = Math.hypot(camVelX, camVelY);
      const smearFactor = Math.max(
        camSpeed > 12 ? Math.min(1, camSpeed / 240) * stim : 0,
        stim > 0.45 ? ((stim - 0.45) / 0.55) * 0.45 : 0
      );
      if (smearFactor > 0.04) {
        const nx = camSpeed > 12 ? camVelX / camSpeed : Math.cos(nowSec * 4.2);
        const ny = camSpeed > 12 ? camVelY / camSpeed : Math.sin(nowSec * 3.7);
        const shiftX = -nx * (1.5 + smearFactor * 4.2);
        const shiftY = -ny * (1.5 + smearFactor * 4.2);
        fxCtx.globalAlpha = Math.min(0.17, 0.05 + smearFactor * 0.12);
        fxCtx.drawImage(prevFrameBuf, 0, 0, targetW, targetH, shiftX, shiftY, targetW, targetH);
        fxCtx.globalAlpha = 1;
      }

      // 3. Momentary perceptual disturbance at strong stimulation (brief double-vision edge echo & shimmer)
      if (perceptionGlitch > 0.06) {
        const splitPx = (1.6 + perceptionGlitch * 4.5) * (Math.sin(nowSec * 29) >= 0 ? 1 : -1);
        fxCtx.globalCompositeOperation = 'screen';
        fxCtx.globalAlpha = 0.07 + perceptionGlitch * 0.11;
        fxCtx.drawImage(prevFrameBuf, 0, 0, targetW, targetH, splitPx, 0, targetW, targetH);
        fxCtx.globalAlpha = 0.05 + perceptionGlitch * 0.08;
        fxCtx.drawImage(
          prevFrameBuf,
          0,
          0,
          targetW,
          targetH,
          -splitPx * 0.7,
          (Math.cos(nowSec * 23) * 1.2) * perceptionGlitch,
          targetW,
          targetH
        );
        fxCtx.globalCompositeOperation = 'source-over';
        fxCtx.globalAlpha = 1;
      }
    }

    // 4. Crisp cool hyper-focus tunnel vignette (keeps center super sharp & clear, heightens peripheral tension)
    const maxDim = Math.max(targetW, targetH);
    const pulseShift = Math.sin(nowSec * 2.8) * 0.018 * stim + tremorEnv * 0.025;
    const innerR = maxDim * (0.36 - stim * 0.08 - perceptionGlitch * 0.04 - pulseShift);
    const outerR = maxDim * 0.74;
    const vig = fxCtx.createRadialGradient(
      targetW / 2,
      targetH / 2,
      Math.max(10, innerR),
      targetW / 2,
      targetH / 2,
      outerR
    );
    vig.addColorStop(0, `rgba(224, 242, 254, ${0.02 + stim * 0.025 + focusFlutter * 0.02})`);
    vig.addColorStop(0.68, `rgba(186, 230, 253, ${0.03 + stim * 0.035 + perceptionGlitch * 0.04})`);
    vig.addColorStop(1, `rgba(15, 23, 42, ${0.08 + stim * 0.16 + perceptionGlitch * 0.1})`);
    fxCtx.fillStyle = vig;
    fxCtx.fillRect(0, 0, targetW, targetH);

    // Subtle fleeting peripheral flash during momentary perceptual spikes
    if (!reducedMotion && perceptionGlitch > 0.35) {
      const edgeFlicker = Math.max(0, Math.sin(nowSec * 37)) * (perceptionGlitch - 0.35) * 0.12;
      if (edgeFlicker > 0.005) {
        fxCtx.fillStyle = `rgba(224, 242, 254, ${edgeFlicker})`;
        fxCtx.fillRect(0, 0, targetW, targetH);
      }
    }

    fxCtx.restore();

    // Snapshot current 2D scene frame into half-res buffer for next frame's smear/glitch pass
    if (prevFrameBuf && prevFrameCtx) {
      prevFrameCtx.clearRect(0, 0, targetW, targetH);
      prevFrameCtx.drawImage(
        sourceCanvas,
        0,
        0,
        sourceCanvas.width,
        sourceCanvas.height,
        0,
        0,
        targetW,
        targetH
      );
      hasPrevFrame = true;
    }

    return styles;
  }

  // ========================
  // B. COMEDOWN / ZJAZD PHASE (intensity < 0)
  // ========================
  const crash = -clamped;
  fxCtx.save();

  // Gradual cool-slate scene darkening & muted haze covering the entire 2D scenario
  const breath = Math.sin(nowSec * 0.55) * 0.02 * crash;
  fxCtx.fillStyle = `rgba(15, 23, 42, ${clamp(crash * 0.22 + breath, 0, 0.32)})`;
  fxCtx.fillRect(0, 0, targetW, targetH);

  // Heavy fatigued peripheral shadow vignette easing smoothly back to clear as comedown ends
  const maxDim = Math.max(targetW, targetH);
  const crashVig = fxCtx.createRadialGradient(
    targetW / 2,
    targetH / 2,
    maxDim * (0.26 - crash * 0.06),
    targetW / 2,
    targetH / 2,
    maxDim * 0.72
  );
  crashVig.addColorStop(0, 'rgba(15, 23, 42, 0)');
  crashVig.addColorStop(0.62, `rgba(15, 23, 42, ${crash * 0.16})`);
  crashVig.addColorStop(1, `rgba(2, 6, 23, ${crash * 0.44})`);
  fxCtx.fillStyle = crashVig;
  fxCtx.fillRect(0, 0, targetW, targetH);

  fxCtx.restore();
  return styles;
}
