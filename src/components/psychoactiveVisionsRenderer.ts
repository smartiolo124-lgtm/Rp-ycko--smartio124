import type { HallucinationStyle, SubstanceVisualProfile } from '../game/psychoactiveVisuals';

export interface VisionRenderParams {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  nowSec: number;
  speed: number;
  hs: number; // hallucination strength * phase strength (0..1.25)
  compact: boolean;
  reducedMotion: boolean;
  prof: SubstanceVisualProfile;
}

const pos = (v: number, min = 0.5) => Math.max(min, Number.isFinite(v) ? v : min);
const mod1 = (v: number) => ((v % 1) + 1) % 1;

/** Short Polish label describing what the player literally sees in the scenery */
export const VISION_CAPTION_BY_STYLE: Record<HallucinationStyle, string> = {
  dmt_fractals: 'Wizja: Istoty geometryczne, świetlista brama i wszechwidzące oczy',
  lsd_waves: 'Wizja: Płynące oczy na falach, tęczowe powidoki i kwitnące lotosy',
  shrooms_organic: 'Wizja: Świecące grzyby, świetliki i leśne duchy we mgle',
  mescaline_lattice: 'Wizja: Pustynne słońce, kaktusy-totemy i świetliste motyle',
  salvia_slices: 'Wizja: Szczeliny luster, twarze między wymiarami i wirujące ściany',
  ketamine_khole: 'Wizja: Astralna sylwetka, lewitujące drzwi i tunel K-hole',
  mdma_bokeh: 'Wizja: Złoto-różowe aureole, zorza świetlna i gwiezdny pył',
  meth_paranoia: 'Wizja: Cieniowe postacie w kątach i obserwujące oczy w mroku',
  cocaine_flash: 'Wizja: Złote rozbłyski i pulsujące promienie światła',
  crack_jitter: 'Wizja: Chaotyczne cienie, spękania i gwałtowne błyski',
  stim_electric: 'Wizja: Elektryczne iskry i pulsujące kręgi skupienia',
  opioid_nod_fentanyl: 'Wizja: Zimne widma w półmroku i gasnąca linia pulsu',
  opioid_nod_heroin: 'Wizja: Złote płatki maku, senne sylwetki i bursztynowa mgła',
  opioid_nod_soft: 'Wizja: Płynące mgliste obłoki i rozmyte kręgi snu',
  ghb_spin: 'Wizja: Wirujący lej świadomości i zanikające dłonie cienia',
  benzo_fog: 'Wizja: Rozpuszczające się tarcze zegarów i mgła pamięci',
  cannabis_haze: 'Wizja: Miękkie smugi dymu i ciepłe unoszące się iskierki',
  hash_amber: 'Wizja: Bursztynowe wstęgi dymu i powolny blask żaru',
};

function drawGlowingEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rw: number,
  rh: number,
  openPct: number,
  hue: number,
  alpha: number,
  pupilShiftX = 0,
  pupilShiftY = 0
) {
  const safeOpen = Math.max(0, Math.min(1, openPct));
  if (safeOpen < 0.08 || alpha <= 0.01) return;
  const effH = pos(rh * safeOpen, 0.8);
  const effW = pos(rw, 1.5);

  ctx.save();
  ctx.translate(x, y);

  // Outer soft glow
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, effW * 1.45);
  glow.addColorStop(0, `hsla(${hue}, 100%, 72%, ${alpha * 0.45})`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, effW * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Almond eye contour
  ctx.beginPath();
  ctx.moveTo(-effW, 0);
  ctx.quadraticCurveTo(0, -effH * 1.4, effW, 0);
  ctx.quadraticCurveTo(0, effH * 1.4, -effW, 0);
  ctx.closePath();
  ctx.fillStyle = `rgba(255, 250, 240, ${alpha * 0.82})`;
  ctx.fill();
  ctx.strokeStyle = `hsla(${hue}, 95%, 68%, ${alpha * 0.9})`;
  ctx.lineWidth = Math.max(1, effW * 0.07);
  ctx.stroke();

  // Clip iris & pupil inside eye
  ctx.clip();
  const irisR = pos(effH * 0.72, 1);
  ctx.fillStyle = `hsla(${(hue + 40) % 360}, 95%, 52%, ${alpha * 0.95})`;
  ctx.beginPath();
  ctx.arc(pupilShiftX, pupilShiftY, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Pupil
  ctx.fillStyle = `rgba(10, 8, 22, ${alpha * 0.96})`;
  ctx.beginPath();
  ctx.arc(pupilShiftX, pupilShiftY, pos(irisR * 0.48, 0.6), 0, Math.PI * 2);
  ctx.fill();

  // Specular glint
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.9})`;
  ctx.beginPath();
  ctx.arc(pupilShiftX - irisR * 0.25, pupilShiftY - irisR * 0.25, pos(irisR * 0.18, 0.4), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawShadowSilhouette(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  alpha: number,
  color: string,
  eyeColor?: string,
  tiltRad = 0
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, baseY);
  ctx.rotate(tiltRad);
  ctx.scale(scale, scale);

  // Soft dark aura
  const aura = ctx.createRadialGradient(0, -85, 10, 0, -85, 95);
  aura.addColorStop(0, color);
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha * 0.7;
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -85, 95, 0, Math.PI * 2);
  ctx.fill();

  // Shoulders / hooded torso
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-48, 20);
  ctx.quadraticCurveTo(-50, -78, -22, -108);
  ctx.quadraticCurveTo(0, -162, 22, -108);
  ctx.quadraticCurveTo(50, -78, 48, 20);
  ctx.closePath();
  ctx.fill();

  // Head / hood
  ctx.beginPath();
  ctx.ellipse(0, -124, 22, 27, 0, 0, Math.PI * 2);
  ctx.fill();

  if (eyeColor) {
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.ellipse(-8, -126, 4.2, 2.2, -0.1, 0, Math.PI * 2);
    ctx.ellipse(8, -126, 4.2, 2.2, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawBioluminescentMushroom(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  swayRad: number,
  capHue: number,
  alpha: number
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, baseY);
  ctx.rotate(swayRad);
  ctx.scale(scale, scale);

  // Ambient cap glow
  const capGlow = ctx.createRadialGradient(0, -90, 4, 0, -90, 74);
  capGlow.addColorStop(0, `hsla(${capHue}, 95%, 68%, ${alpha * 0.55})`);
  capGlow.addColorStop(0.55, `hsla(${(capHue + 35) % 360}, 90%, 55%, ${alpha * 0.22})`);
  capGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = capGlow;
  ctx.beginPath();
  ctx.arc(0, -90, 74, 0, Math.PI * 2);
  ctx.fill();

  // Curved glowing stem
  ctx.beginPath();
  ctx.moveTo(-11, 8);
  ctx.quadraticCurveTo(-7, -42, -5, -80);
  ctx.lineTo(5, -80);
  ctx.quadraticCurveTo(8, -42, 12, 8);
  ctx.closePath();
  const stemGrad = ctx.createLinearGradient(0, 8, 0, -80);
  stemGrad.addColorStop(0, `rgba(255, 245, 220, ${alpha * 0.35})`);
  stemGrad.addColorStop(1, `hsla(${capHue}, 75%, 82%, ${alpha * 0.72})`);
  ctx.fillStyle = stemGrad;
  ctx.fill();

  // Glowing gills underneath cap
  ctx.fillStyle = `hsla(${(capHue + 18) % 360}, 100%, 80%, ${alpha * 0.65})`;
  ctx.beginPath();
  ctx.ellipse(0, -80, 38, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Translucent dome cap
  ctx.beginPath();
  ctx.moveTo(-40, -78);
  ctx.bezierCurveTo(-42, -132, 42, -132, 40, -78);
  ctx.quadraticCurveTo(0, -68, -40, -78);
  ctx.closePath();
  const capGrad = ctx.createLinearGradient(0, -132, 0, -74);
  capGrad.addColorStop(0, `hsla(${capHue}, 95%, 64%, ${alpha * 0.76})`);
  capGrad.addColorStop(1, `hsla(${(capHue + 45) % 360}, 90%, 42%, ${alpha * 0.56})`);
  ctx.fillStyle = capGrad;
  ctx.fill();

  // Luminous cap spots
  ctx.fillStyle = `rgba(255, 250, 230, ${alpha * 0.72})`;
  const spots = [
    [-16, -98, 5],
    [10, -108, 6.2],
    [22, -91, 4],
    [-4, -114, 3.6],
    [-22, -87, 3],
  ];
  for (const [sx, sy, sr] of spots) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawDmtEntity(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  nowSec: number,
  speed: number,
  hueBase: number,
  alpha: number
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Sacred feathered wings / aura petals
  const petals = 8;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2 + nowSec * 0.35 * speed;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = `hsla(${(hueBase + i * 38) % 360}, 100%, 66%, ${alpha * 0.32})`;
    ctx.strokeStyle = `hsla(${(hueBase + i * 38 + 20) % 360}, 100%, 78%, ${alpha * 0.55})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.quadraticCurveTo(18, -54, 0, -82);
    ctx.quadraticCurveTo(-18, -54, 0, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Symmetrical diamond face / mask
  const maskGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 44);
  maskGrad.addColorStop(0, `hsla(${hueBase}, 100%, 84%, ${alpha * 0.8})`);
  maskGrad.addColorStop(0.65, `hsla(${(hueBase + 140) % 360}, 95%, 56%, ${alpha * 0.62})`);
  maskGrad.addColorStop(1, `hsla(${(hueBase + 220) % 360}, 95%, 44%, ${alpha * 0.15})`);
  ctx.fillStyle = maskGrad;
  ctx.beginPath();
  ctx.moveTo(0, -48);
  ctx.lineTo(34, 0);
  ctx.lineTo(0, 52);
  ctx.lineTo(-34, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = `hsla(${(hueBase + 60) % 360}, 100%, 82%, ${alpha * 0.82})`;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Third eye + twin glowing eyes
  const blink = 0.65 + 0.35 * Math.sin(nowSec * 2.1 * speed);
  drawGlowingEye(ctx, 0, -19, 10, 5.5, blink, (hueBase + 90) % 360, alpha * 0.95);
  drawGlowingEye(ctx, -14, 3, 9, 4.8, 0.85, (hueBase + 180) % 360, alpha * 0.95);
  drawGlowingEye(ctx, 14, 3, 9, 4.8, 0.85, (hueBase + 180) % 360, alpha * 0.95);

  ctx.restore();
}

function drawGhostFace(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  alpha: number,
  tint: string,
  eyeGlow: string
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
  g.addColorStop(0, tint);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, 28, 36, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hollow staring eyes
  ctx.fillStyle = eyeGlow;
  ctx.beginPath();
  ctx.ellipse(-9, -6, 5, 6.5, 0, 0, Math.PI * 2);
  ctx.ellipse(9, -6, 5, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Faint open mouth shadow
  ctx.fillStyle = `rgba(0, 0, 0, ${alpha * 0.45})`;
  ctx.beginPath();
  ctx.ellipse(0, 14, 6, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawButterfly(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  flap: number,
  hue: number,
  alpha: number
) {
  if (alpha <= 0.01) return;
  const wingW = pos(16 * Math.abs(Math.cos(flap)), 2.5);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = `hsla(${hue}, 95%, 70%, ${alpha * 0.72})`;
  ctx.strokeStyle = `hsla(${(hue + 50) % 360}, 100%, 84%, ${alpha * 0.75})`;
  ctx.lineWidth = 1;

  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * wingW * 0.65, -4, wingW, 7, dir * -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(dir * wingW * 0.48, 5, wingW * 0.72, 5, dir * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMeltingClock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  nowSec: number,
  alpha: number
) {
  if (alpha <= 0.01) return;
  const safeR = pos(r, 8);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.7)';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.ellipse(
    0,
    0,
    safeR * (1 + Math.sin(nowSec * 0.7) * 0.06),
    safeR * (1.06 + Math.cos(nowSec * 0.6) * 0.08),
    Math.sin(nowSec * 0.35) * 0.14,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.stroke();

  // Melting tick marks
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * safeR * 0.78, Math.sin(a) * safeR * 0.78);
    ctx.lineTo(Math.cos(a) * safeR * 0.94, Math.sin(a) * safeR * 0.94);
    ctx.stroke();
  }

  // Drifting hands running backwards / unevenly
  const handA = -nowSec * 0.9;
  const handB = nowSec * 0.22;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(handA) * safeR * 0.66, Math.sin(handA) * safeR * 0.66);
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(handB) * safeR * 0.45, Math.sin(handB) * safeR * 0.45);
  ctx.stroke();

  ctx.restore();
}

export function renderPsychoactiveVisions({
  ctx,
  w,
  h,
  nowSec,
  speed,
  hs,
  compact,
  reducedMotion,
  prof,
}: VisionRenderParams): void {
  const cx = w / 2;
  const cy = h / 2;
  const maxR = Math.hypot(cx, cy);
  const s = Math.min(1.2, Math.max(0.05, hs));

  switch (prof.style) {
    case 'dmt_fractals': {
      // 1. Central counter-rotating sacred lotus portal
      const rings = compact ? 3 : 5;
      for (let r = 0; r < rings; r++) {
        const rad = pos(maxR * 0.14 * (r + 1) * (0.9 + 0.12 * Math.sin(nowSec * 1.9 * speed + r)));
        const sides = 6 + (r % 2) * 2;
        const hue = (nowSec * 85 * speed + r * 55) % 360;
        ctx.strokeStyle = `hsla(${hue}, 100%, 66%, ${0.42 * s})`;
        ctx.lineWidth = compact ? 1.5 : 2.2;
        ctx.beginPath();
        for (let i = 0; i <= sides; i++) {
          const ang =
            (i / sides) * Math.PI * 2 + nowSec * 0.55 * (r % 2 === 0 ? 1 : -1) * speed;
          const px = cx + Math.cos(ang) * rad;
          const py = cy + Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // 2. Two/three majestic drifting geometric DMT entities visible in the scenery
      const entityCount = compact ? 2 : 3;
      for (let i = 0; i < entityCount; i++) {
        const angle = nowSec * (0.28 + i * 0.08) * speed + i * ((Math.PI * 2) / entityCount);
        const ex = cx + Math.cos(angle) * w * (compact ? 0.28 : 0.31);
        const ey = cy + Math.sin(angle * 1.15) * h * (compact ? 0.18 : 0.24) - (compact ? 4 : 18);
        const eScale = (compact ? 0.55 : 0.92) + Math.sin(nowSec * 1.6 + i) * 0.1;
        drawDmtEntity(
          ctx,
          ex,
          ey,
          eScale,
          nowSec,
          speed,
          (nowSec * 65 * speed + i * 115) % 360,
          Math.min(0.82, 0.62 * s)
        );
      }

      // 3. All-seeing eyes emerging around the edges of reality
      const eyeCount = compact ? 4 : 8;
      for (let i = 0; i < eyeCount; i++) {
        const ang = (i / eyeCount) * Math.PI * 2 + Math.sin(nowSec * 0.3 + i) * 0.15;
        const dist = maxR * (compact ? 0.42 : 0.52);
        const ox = cx + Math.cos(ang) * dist;
        const oy = cy + Math.sin(ang) * dist * 0.72;
        const open = Math.max(0, Math.sin(nowSec * 1.5 * speed + i * 1.4) * 0.65 + 0.35);
        drawGlowingEye(
          ctx,
          ox,
          oy,
          compact ? 11 : 17,
          compact ? 6 : 9,
          open,
          (nowSec * 90 + i * 44) % 360,
          Math.min(0.76, 0.58 * s),
          Math.sin(nowSec * 2 + i) * 2.5,
          Math.cos(nowSec * 1.7 + i) * 1.5
        );
      }

      // 4. Shimmering prismatic orbs drifting outward
      const orbs = compact ? 8 : 14;
      for (let i = 0; i < orbs; i++) {
        const ang = (i / orbs) * Math.PI * 2 + nowSec * 0.42 * speed;
        const dist = maxR * (0.26 + 0.24 * Math.sin(nowSec * 1.3 * speed + i * 1.3));
        const ox = cx + Math.cos(ang) * dist;
        const oy = cy + Math.sin(ang) * dist;
        const hue = (nowSec * 115 * speed + i * 32) % 360;
        ctx.fillStyle = `hsla(${hue}, 100%, 72%, ${0.32 * s})`;
        ctx.beginPath();
        ctx.arc(ox, oy, pos((compact ? 5 : 8) + 4 * Math.sin(nowSec * 3 * speed + i)), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'lsd_waves': {
      // 1. Blooming kaleidoscopic lotus petals behind the waves
      const petalRings = compact ? 1 : 2;
      for (let r = 0; r < petalRings; r++) {
        const lx = r === 0 ? cx : w * 0.22;
        const ly = r === 0 ? cy * 0.9 : h * 0.36;
        const count = compact ? 8 : 12;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(nowSec * (r === 0 ? 0.24 : -0.3) * speed);
        for (let i = 0; i < count; i++) {
          ctx.rotate((Math.PI * 2) / count);
          const pHue = (nowSec * 55 * speed + i * (360 / count)) % 360;
          const pLen = pos((compact ? 42 : 84) * (0.85 + 0.2 * Math.sin(nowSec * 1.7 + i)));
          ctx.fillStyle = `hsla(${pHue}, 95%, 65%, ${0.14 * s})`;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(pLen * 0.35, -pLen * 0.55, 0, -pLen);
          ctx.quadraticCurveTo(-pLen * 0.35, -pLen * 0.55, 0, 0);
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. Flowing liquid rainbow ribbons with floating eyes along wave crests
      const lines = compact ? 4 : 6;
      for (let i = 0; i < lines; i++) {
        const yBase = (h / (lines + 1)) * (i + 1);
        const hue = (nowSec * 52 * speed + i * 52) % 360;
        ctx.strokeStyle = `hsla(${hue}, 95%, 64%, ${0.26 * s})`;
        ctx.lineWidth = compact ? 5 : 10;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 22) {
          const y =
            yBase +
            Math.sin(x * 0.015 + nowSec * 1.7 * speed + i) * (compact ? 14 : 26) * s;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Floating painted eyes drifting on alternate ribbons
        if (i % 2 === 0 || !compact) {
          const ex = ((i * w * 0.29 + nowSec * (26 + i * 5) * speed) % (w + 80)) - 40;
          const ey =
            yBase +
            Math.sin(ex * 0.015 + nowSec * 1.7 * speed + i) * (compact ? 14 : 26) * s;
          const open = Math.max(0.15, 0.55 + 0.45 * Math.sin(nowSec * 1.4 * speed + i * 2.1));
          drawGlowingEye(
            ctx,
            ex,
            ey,
            compact ? 10 : 16,
            compact ? 5.5 : 8.5,
            open,
            hue,
            Math.min(0.68, 0.48 * s),
            Math.sin(nowSec * 1.9 + i) * 2
          );
        }
      }

      // 3. Ethereal double-vision chromatic silhouettes echoing in the sides
      const ghostX = w * 0.16 + Math.sin(nowSec * 0.55) * 18;
      drawShadowSilhouette(
        ctx,
        ghostX,
        h * 0.96,
        compact ? 0.55 : 0.95,
        0.16 * s,
        `hsla(${(nowSec * 60) % 360}, 95%, 65%, 0.55)`,
        `hsla(${(nowSec * 60 + 160) % 360}, 100%, 80%, 0.7)`,
        Math.sin(nowSec * 0.45) * 0.06
      );
      drawShadowSilhouette(
        ctx,
        w - ghostX,
        h * 0.96,
        compact ? 0.55 : 0.95,
        0.14 * s,
        `hsla(${(nowSec * 60 + 180) % 360}, 95%, 65%, 0.5)`,
        `hsla(${(nowSec * 60 + 30) % 360}, 100%, 82%, 0.65)`,
        -Math.sin(nowSec * 0.45) * 0.06
      );

      // 4. Chromatic aura edge rings
      ctx.strokeStyle = `rgba(168, 85, 247, ${0.28 * s})`;
      ctx.lineWidth = 5;
      ctx.strokeRect(4 + Math.sin(nowSec * 2) * 3, 4, pos(w - 8, 1), pos(h - 8, 1));
      ctx.strokeStyle = `rgba(52, 211, 153, ${0.24 * s})`;
      ctx.strokeRect(8 - Math.sin(nowSec * 2) * 3, 8, pos(w - 16, 1), pos(h - 16, 1));
      break;
    }

    case 'shrooms_organic': {
      // 1. Soft breathing organic mycelium roots / curving vines from corners
      ctx.save();
      ctx.lineWidth = compact ? 1.5 : 2.4;
      const vines = compact ? 4 : 6;
      for (let i = 0; i < vines; i++) {
        const fromLeft = i % 2 === 0;
        const startX = fromLeft ? 0 : w;
        const startY = h * (0.18 + (i / vines) * 0.75);
        const reach = w * (0.24 + 0.06 * Math.sin(nowSec * 0.9 + i));
        const cp1x = fromLeft ? reach * 0.45 : w - reach * 0.45;
        const cp1y = startY + Math.sin(nowSec * 1.1 + i * 2) * 28;
        const endX = fromLeft ? reach : w - reach;
        const endY = startY + Math.cos(nowSec * 0.8 + i) * 34;
        ctx.strokeStyle =
          i % 2 === 0
            ? `rgba(16, 185, 129, ${0.32 * s})`
            : `rgba(245, 158, 11, ${0.28 * s})`;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(cp1x, cp1y, endX, endY);
        ctx.stroke();
      }
      ctx.restore();

      // 2. Giant translucent glowing mushrooms sprouting in the scenery edges
      const mushSpecs = compact
        ? [
            { x: w * 0.14, scale: 0.62, hue: 36 },
            { x: w * 0.86, scale: 0.56, hue: 158 },
          ]
        : [
            { x: w * 0.1, scale: 1.05, hue: 34 },
            { x: w * 0.21, scale: 0.68, hue: 280 },
            { x: w * 0.8, scale: 0.72, hue: 152 },
            { x: w * 0.9, scale: 1.12, hue: 22 },
          ];
      for (let i = 0; i < mushSpecs.length; i++) {
        const m = mushSpecs[i];
        const grow = 0.92 + 0.1 * Math.sin(nowSec * 1.1 * speed + i * 1.7);
        const sway = Math.sin(nowSec * 0.7 * speed + i * 1.4) * 0.08;
        drawBioluminescentMushroom(
          ctx,
          m.x,
          h + 8,
          m.scale * grow,
          sway,
          (m.hue + Math.sin(nowSec * 0.4 + i) * 18 + 360) % 360,
          Math.min(0.84, 0.65 * s)
        );
      }

      // 3. Soft drifting forest-spirit faces peeking through the spore haze
      const spiritCount = compact ? 1 : 2;
      for (let i = 0; i < spiritCount; i++) {
        const sx =
          i === 0
            ? w * 0.32 + Math.sin(nowSec * 0.35 + i) * 26
            : w * 0.68 + Math.cos(nowSec * 0.31 + i) * 26;
        const sy = h * 0.38 + Math.sin(nowSec * 0.6 + i * 2) * 18;
        const pulse = Math.max(0, Math.sin(nowSec * 0.8 * speed + i * 2.4) * 0.5 + 0.5);
        drawGhostFace(
          ctx,
          sx,
          sy,
          compact ? 0.68 : 1.05,
          pulse * 0.36 * s,
          'rgba(167, 243, 208, 0.45)',
          `rgba(253, 224, 71, ${0.72 * pulse * s})`
        );
      }

      // 4. Warm golden & emerald rising spores
      const count = compact ? 16 : 32;
      for (let i = 0; i < count; i++) {
        const sx = (((i * 73.1 + Math.sin(nowSec * 0.7 * speed + i) * 38) % w) + w) % w;
        const sy = (((h - ((nowSec * (16 + (i % 5) * 6) * speed + i * 41) % h)) % h) + h) % h;
        const r = pos((3 + (i % 4) * 2.4) * 2.3, 2);
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
        g.addColorStop(
          0,
          i % 2 === 0
            ? `rgba(251,191,36,${0.52 * s})`
            : `rgba(52,211,153,${0.46 * s})`
        );
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'mescaline_lattice': {
      // 1. Shimmering diamond lattice across the scene
      const step = compact ? 42 : 64;
      ctx.strokeStyle = `rgba(236, 72, 153, ${0.18 * s})`;
      ctx.lineWidth = 1.4;
      const shift = (nowSec * 14 * speed) % step;
      for (let x = -step; x < w + step; x += step) {
        for (let y = -step; y < h + step; y += step) {
          const ox = x + shift;
          const oy = y + Math.sin(nowSec * speed + x * 0.01) * 5;
          ctx.beginPath();
          ctx.moveTo(ox, oy - step * 0.45);
          ctx.lineTo(ox + step * 0.45, oy);
          ctx.lineTo(ox, oy + step * 0.45);
          ctx.lineTo(ox - step * 0.45, oy);
          ctx.closePath();
          ctx.stroke();
        }
      }

      // 2. Radiant geometric desert sun-totem overhead
      const sunY = h * 0.28;
      const sunR = pos(compact ? 26 : 48);
      const sunG = ctx.createRadialGradient(cx, sunY, 4, cx, sunY, sunR * 2.4);
      sunG.addColorStop(0, `rgba(253, 224, 71, ${0.42 * s})`);
      sunG.addColorStop(0.5, `rgba(236, 72, 153, ${0.24 * s})`);
      sunG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sunG;
      ctx.beginPath();
      ctx.arc(cx, sunY, sunR * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, sunY);
      ctx.rotate(nowSec * 0.18 * speed);
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.44 * s})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        ctx.rotate((Math.PI * 2) / 12);
        ctx.beginPath();
        ctx.moveTo(0, -sunR * 0.9);
        ctx.lineTo(0, -sunR * 1.45);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Glowing stylized desert butterflies / light-moths crossing the scene
      const bCount = compact ? 4 : 8;
      for (let i = 0; i < bCount; i++) {
        const bx = ((i * (w / bCount) * 1.4 + nowSec * (32 + (i % 3) * 14) * speed) % (w + 60)) - 30;
        const by = h * (0.2 + (i % 4) * 0.17) + Math.sin(nowSec * 1.8 + i * 2.3) * 26;
        drawButterfly(
          ctx,
          bx,
          by,
          compact ? 0.6 : 0.95,
          nowSec * (7 + (i % 3) * 2) * speed + i,
          (310 + i * 28 + nowSec * 18) % 360,
          Math.min(0.75, 0.56 * s)
        );
      }

      // 4. Translucent desert cactus mirage silhouettes on the sides
      for (const side of [-1, 1]) {
        const mx = side < 0 ? w * 0.1 : w * 0.9;
        const ch = compact ? 64 : 118;
        ctx.save();
        ctx.translate(mx, h + 4);
        ctx.fillStyle = `rgba(20, 184, 166, ${0.24 * s})`;
        ctx.strokeStyle = `rgba(236, 72, 153, ${0.38 * s})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-8, -ch, 16, ch + 8, 8);
        ctx.roundRect(-24, -ch * 0.68, 18, 10, 5);
        ctx.roundRect(-24, -ch * 0.9, 10, ch * 0.3, 5);
        ctx.roundRect(6, -ch * 0.54, 18, 10, 5);
        ctx.roundRect(14, -ch * 0.78, 10, ch * 0.3, 5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'salvia_slices': {
      // Disorienting tearing reality bands with staring faces inside the cracks
      const slices = compact ? 5 : 8;
      const sh = h / slices;
      for (let i = 0; i < slices; i++) {
        const offset = Math.sin(nowSec * 3.1 * speed + i * 1.4) * (compact ? 18 : 34) * s;
        ctx.fillStyle =
          i % 2 === 0
            ? `rgba(192, 132, 252, ${0.18 * s})`
            : `rgba(16, 185, 129, ${0.15 * s})`;
        ctx.fillRect(offset, i * sh, w, 3);
        if (Math.abs(offset) > 8) {
          const tearH = pos(Math.abs(offset) * 0.55, 4);
          const tearY = i * sh + sh * 0.48;
          ctx.fillStyle = `rgba(9, 4, 24, ${0.58 * s})`;
          ctx.fillRect(0, tearY - tearH / 2, w, tearH);

          // Eerie peering eyes inside the dimension crack
          if (i % 2 === 1) {
            const fx = w * (0.24 + ((i * 0.27 + Math.sin(nowSec * 0.5 + i) * 0.08) % 0.58));
            drawGlowingEye(
              ctx,
              fx - 12,
              tearY,
              compact ? 6 : 10,
              compact ? 3.5 : 5.5,
              0.8,
              275,
              0.7 * s
            );
            drawGlowingEye(
              ctx,
              fx + 12,
              tearY,
              compact ? 6 : 10,
              compact ? 3.5 : 5.5,
              0.8,
              165,
              0.7 * s
            );
          }
        }
      }

      // Turning reality-book vertical folding plane
      const foldX = cx + Math.sin(nowSec * 1.25 * speed) * w * 0.32;
      ctx.strokeStyle = `rgba(216, 180, 254, ${0.42 * s})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(foldX, 0);
      ctx.lineTo(cx - (foldX - cx) * 0.2, h);
      ctx.stroke();

      // Ghostly sideways face emerging behind the split
      drawGhostFace(
        ctx,
        foldX + 18,
        cy,
        compact ? 0.72 : 1.15,
        0.34 * s,
        'rgba(192, 132, 252, 0.4)',
        `rgba(255, 255, 255, ${0.72 * s})`
      );
      break;
    }

    case 'ketamine_khole': {
      // 1. Concentric cyan-slate dissociated tunnel rings pulling inward
      const rings = compact ? 4 : 7;
      for (let r = 0; r < rings; r++) {
        const prog = mod1(nowSec * 0.34 * speed + r / rings);
        const rad = pos(maxR * prog);
        ctx.strokeStyle = `rgba(45, 212, 191, ${(1 - prog) * 0.36 * s})`;
        ctx.lineWidth = 2 + (1 - prog) * 5;
        ctx.beginPath();
        ctx.ellipse(
          cx + Math.sin(nowSec * 0.8 + r) * 8,
          cy + Math.cos(nowSec * 0.6 + r) * 6,
          rad,
          pos(rad * 0.72),
          nowSec * 0.18 * speed,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }

      // 2. Floating levitating doorway monolith in the distance
      const doorScale = 0.65 + 0.35 * (0.5 + 0.5 * Math.sin(nowSec * 0.6 * speed));
      const dw = (compact ? 26 : 50) * doorScale;
      const dh = (compact ? 46 : 92) * doorScale;
      ctx.save();
      ctx.translate(cx, cy - (compact ? 6 : 14) + Math.sin(nowSec * 0.9) * 8);
      ctx.rotate(Math.sin(nowSec * 0.4) * 0.08);
      ctx.strokeStyle = `rgba(153, 246, 228, ${0.42 * s})`;
      ctx.fillStyle = `rgba(240, 253, 250, ${0.14 * s})`;
      ctx.lineWidth = 2;
      ctx.fillRect(-dw / 2, -dh / 2, dw, dh);
      ctx.strokeRect(-dw / 2, -dh / 2, dw, dh);
      ctx.restore();

      // 3. Drifting out-of-body astral silhouette with echoing trails
      for (let e = 2; e >= 0; e--) {
        const lag = e * 0.28;
        const ax = cx + Math.sin(nowSec * 0.55 - lag) * (compact ? 38 : 88);
        const ay = h * 0.88 + Math.cos(nowSec * 0.7 - lag) * 14 - e * 14;
        drawShadowSilhouette(
          ctx,
          ax,
          ay,
          (compact ? 0.48 : 0.84) * (1 - e * 0.14),
          (0.32 - e * 0.09) * s,
          `rgba(45, 212, 191, ${0.55 - e * 0.12})`,
          e === 0 ? 'rgba(204, 251, 241, 0.85)' : undefined,
          Math.sin(nowSec * 0.5 - lag) * 0.12
        );
      }
      break;
    }

    case 'mdma_bokeh': {
      // 1. Graceful aurora light ribbons sweeping across the upper scenery
      for (let i = 0; i < 3; i++) {
        const y0 = h * (0.24 + i * 0.18);
        ctx.strokeStyle =
          i === 0
            ? `rgba(244, 114, 182, ${0.22 * s})`
            : i === 1
              ? `rgba(253, 224, 71, ${0.18 * s})`
              : `rgba(192, 132, 252, ${0.2 * s})`;
        ctx.lineWidth = compact ? 10 : 22;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 24) {
          const y = y0 + Math.sin(x * 0.011 + nowSec * 1.1 * speed + i * 2) * (compact ? 14 : 26);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // 2. Warm glowing bokeh orbs & starbursts
      const orbs = compact ? 10 : 20;
      for (let i = 0; i < orbs; i++) {
        const bx = (((i * 97.3 + Math.sin(nowSec * 0.45 * speed + i * 2) * 30) % w) + w) % w;
        const by = (((i * 61.7 + Math.cos(nowSec * 0.38 * speed + i) * 24) % h) + h) % h;
        const br = pos((compact ? 18 : 34) + Math.sin(nowSec * 2.2 * speed + i) * 8, 2);
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
        g.addColorStop(
          0,
          i % 2 === 0
            ? `rgba(244,114,182,${0.34 * s})`
            : `rgba(253,224,71,${0.28 * s})`
        );
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();

        if (i % 4 === 0) {
          ctx.strokeStyle = `rgba(255, 245, 210, ${0.42 * s})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(bx - br * 0.55, by);
          ctx.lineTo(bx + br * 0.55, by);
          ctx.moveTo(bx, by - br * 0.55);
          ctx.lineTo(bx, by + br * 0.55);
          ctx.stroke();
        }
      }
      break;
    }

    case 'meth_paranoia': {
      // 1. Darting shadow people standing briefly at the peripheral edges
      const phaseTick = Math.sin(nowSec * 5.8 * speed);
      const showLeft = phaseTick > 0.25;
      const showRight = Math.cos(nowSec * 4.9 * speed) > 0.32;
      if (!reducedMotion) {
        if (showLeft) {
          drawShadowSilhouette(
            ctx,
            w * (0.09 + 0.04 * Math.sin(nowSec * 9.2)),
            h * 0.98,
            compact ? 0.65 : 1.18,
            Math.min(0.88, 0.72 * s),
            'rgba(2, 6, 23, 0.92)',
            'rgba(248, 113, 113, 0.85)',
            0.07
          );
        }
        if (showRight) {
          drawShadowSilhouette(
            ctx,
            w * (0.91 - 0.04 * Math.cos(nowSec * 8.4)),
            h * 0.96,
            compact ? 0.62 : 1.12,
            Math.min(0.84, 0.68 * s),
            'rgba(2, 6, 23, 0.9)',
            'rgba(34, 211, 238, 0.85)',
            -0.08
          );
        }
      }

      // 2. Watching glowing eyes darting in the dark corners
      const cornerEyes = [
        [w * 0.08, h * 0.16],
        [w * 0.92, h * 0.19],
        [w * 0.11, h * 0.44],
        [w * 0.89, h * 0.42],
      ];
      for (let i = 0; i < cornerEyes.length; i++) {
        const [ex, ey] = cornerEyes[i];
        const stare = Math.sin(nowSec * 3.4 * speed + i * 2.1) > 0.15;
        if (!stare) continue;
        drawGlowingEye(
          ctx,
          ex,
          ey,
          compact ? 7 : 11,
          compact ? 3.5 : 5.5,
          0.9,
          i % 2 === 0 ? 190 : 350,
          Math.min(0.68, 0.52 * s)
        );
      }

      // 3. Harsh electric edge ticks
      ctx.strokeStyle = `rgba(34, 211, 238, ${0.28 * s * (0.5 + 0.5 * Math.sin(nowSec * 14))})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, pos(w - 4, 1), pos(h - 4, 1));
      break;
    }

    case 'cocaine_flash':
    case 'crack_jitter': {
      const isCrack = prof.style === 'crack_jitter';
      const pulse = Math.pow(
        0.5 + 0.5 * Math.sin(nowSec * (isCrack ? 9 : 4.2) * speed),
        3
      );
      ctx.fillStyle = isCrack
        ? `rgba(254, 240, 138, ${0.18 * pulse * s})`
        : `rgba(255, 255, 255, ${0.14 * pulse * s})`;
      ctx.fillRect(0, 0, w, h);

      // Sharp radiating light bursts / cracks
      const rays = isCrack ? 10 : 8;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = isCrack
        ? `rgba(251, 113, 133, ${0.34 * pulse * s})`
        : `rgba(250, 204, 21, ${0.24 * pulse * s})`;
      ctx.lineWidth = isCrack ? 2.2 : 1.5;
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2 + nowSec * (isCrack ? 1.4 : 0.2);
        const inner = maxR * (isCrack ? 0.55 : 0.62);
        const outer = maxR * 1.05;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        if (isCrack) {
          ctx.lineTo(
            Math.cos(a + 0.08) * ((inner + outer) * 0.5),
            Math.sin(a + 0.08) * ((inner + outer) * 0.5)
          );
        }
        ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
        ctx.stroke();
      }
      ctx.restore();

      if (isCrack && !reducedMotion && Math.sin(nowSec * 11) > 0.55) {
        drawShadowSilhouette(
          ctx,
          w * 0.9,
          h * 0.98,
          compact ? 0.58 : 0.95,
          0.42 * s,
          'rgba(15, 23, 42, 0.85)',
          'rgba(254, 240, 138, 0.8)',
          -0.06
        );
      }
      break;
    }

    case 'stim_electric': {
      const pulse = 0.5 + 0.5 * Math.sin(nowSec * 3.5 * speed);
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.28 * pulse * s})`;
      ctx.lineWidth = 3.5;
      ctx.strokeRect(2, 2, pos(w - 4, 1), pos(h - 4, 1));

      // Crisp focus rings & electric sparks
      ctx.strokeStyle = `rgba(125, 211, 252, ${0.26 * s})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, pos(maxR * (0.48 + 0.05 * pulse)), 0, Math.PI * 2);
      ctx.stroke();
      const sparks = compact ? 6 : 12;
      for (let i = 0; i < sparks; i++) {
        const ang = (i / sparks) * Math.PI * 2 + nowSec * 1.4 * speed;
        const dist = maxR * (0.5 + 0.14 * Math.sin(nowSec * 6 + i));
        ctx.fillStyle = `rgba(224, 242, 254, ${0.52 * pulse * s})`;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'opioid_nod_fentanyl':
    case 'opioid_nod_heroin':
    case 'opioid_nod_soft': {
      const isFent = prof.style === 'opioid_nod_fentanyl';
      const isHeroin = prof.style === 'opioid_nod_heroin';

      // Dreamlike floating visions visible between drooping eyelids
      if (isHeroin) {
        // Warm amber drifting poppy petals & phantom silhouette walking slowly
        const petals = compact ? 8 : 16;
        for (let i = 0; i < petals; i++) {
          const px = (((i * 83.2 + Math.sin(nowSec * 0.45 + i) * 38) % w) + w) % w;
          const py = ((nowSec * (14 + (i % 4) * 5) + i * 51) % (h + 24)) - 12;
          ctx.fillStyle = `rgba(217, 119, 6, ${0.36 * s})`;
          ctx.beginPath();
          ctx.ellipse(px, py, compact ? 5 : 8, compact ? 2.5 : 4, nowSec * 0.6 + i, 0, Math.PI * 2);
          ctx.fill();
        }
        drawShadowSilhouette(
          ctx,
          w * (0.28 + Math.sin(nowSec * 0.22) * 0.18),
          h * 0.94,
          compact ? 0.56 : 0.9,
          0.26 * s,
          'rgba(120, 53, 15, 0.55)',
          undefined,
          0.04
        );
      } else if (isFent) {
        // Cold blue-gray fading phantom silhouettes & weak ECG line pulse
        drawShadowSilhouette(
          ctx,
          w * 0.24 + Math.sin(nowSec * 0.25) * 20,
          h * 0.96,
          compact ? 0.6 : 0.98,
          0.34 * s,
          'rgba(30, 41, 59, 0.72)',
          'rgba(148, 163, 184, 0.45)'
        );
        const ecgAlpha = 0.26 * s * (0.5 + 0.5 * Math.sin(nowSec * 1.1));
        ctx.strokeStyle = `rgba(148, 163, 184, ${ecgAlpha})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        const ecgY = h * 0.52;
        for (let x = 0; x <= w; x += 12) {
          const spike =
            Math.abs(((x - nowSec * 55) % 180 + 180) % 180 - 90) < 10
              ? Math.sin(x * 0.35) * 24
              : 0;
          if (x === 0) ctx.moveTo(x, ecgY + spike);
          else ctx.lineTo(x, ecgY + spike);
        }
        ctx.stroke();
      } else {
        // Soft floating sleep cloud orbs
        for (let i = 0; i < 6; i++) {
          const ox = (((i * 110 + nowSec * 10) % (w + 80)) + w + 80) % (w + 80) - 40;
          const oy = h * (0.28 + (i % 3) * 0.22);
          const or = pos(compact ? 26 : 54);
          const g = ctx.createRadialGradient(ox, oy, 2, ox, oy, or);
          g.addColorStop(0, `rgba(148, 163, 184, ${0.2 * s})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(ox, oy, or, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Heavy drooping eyelids / hypoxic nod-off blackout pulses
      const nod = Math.pow(
        0.5 + 0.5 * Math.sin(nowSec * (isFent ? 0.95 : 0.65) * speed),
        1.8
      );
      const lidH = h * prof.eyelidDroop * s * (0.45 + 0.55 * nod);
      ctx.fillStyle = isHeroin
        ? 'rgba(20, 10, 4, 0.9)'
        : 'rgba(2, 6, 23, 0.94)';
      ctx.fillRect(0, 0, w, lidH);
      ctx.fillRect(0, h - lidH, w, lidH);
      if (isFent && nod > 0.72) {
        ctx.fillStyle = `rgba(2, 6, 23, ${0.38 * s * (nod - 0.72) * 3})`;
        ctx.fillRect(0, 0, w, h);
      }
      break;
    }

    case 'ghb_spin': {
      // Swirling blackout vortex & dizzy double arcs
      const dip = Math.pow(0.5 + 0.5 * Math.sin(nowSec * 1.4 * speed), 2.2);
      ctx.fillStyle = `rgba(2, 6, 23, ${0.42 * dip * s})`;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = `rgba(56, 189, 248, ${(0.24 - i * 0.04) * s})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        const rad = pos(maxR * (0.18 + i * 0.13 + 0.06 * Math.sin(nowSec * 2 + i)));
        ctx.arc(cx, cy, rad, nowSec * (1.4 - i * 0.25), nowSec * (1.4 - i * 0.25) + Math.PI * 1.25);
        ctx.stroke();
      }
      break;
    }

    case 'benzo_fog': {
      const fog = ctx.createLinearGradient(0, 0, 0, h);
      fog.addColorStop(0, `rgba(148, 163, 184, ${0.22 * s})`);
      fog.addColorStop(0.5, `rgba(203, 213, 225, ${0.09 * s})`);
      fog.addColorStop(1, `rgba(71, 85, 105, ${0.28 * s})`);
      ctx.fillStyle = fog;
      ctx.fillRect(0, 0, w, h);

      // Slowly dissolving floating clocks symbolizing memory & time lapses
      const clockCount = compact ? 1 : 2;
      for (let i = 0; i < clockCount; i++) {
        const clX = i === 0 ? w * 0.22 : w * 0.78;
        const clY = h * (0.34 + 0.1 * Math.sin(nowSec * 0.4 + i));
        drawMeltingClock(ctx, clX, clY, compact ? 22 : 36, nowSec + i * 2, 0.36 * s);
      }
      break;
    }

    case 'cannabis_haze':
    case 'hash_amber': {
      const isHash = prof.style === 'hash_amber';
      ctx.fillStyle = isHash
        ? `rgba(217, 119, 6, ${0.1 * s})`
        : `rgba(74, 222, 128, ${0.07 * s})`;
      ctx.fillRect(0, 0, w, h);

      // Soft drifting translucent smoke ribbons
      for (let i = 0; i < 3; i++) {
        const sy = h * (0.25 + i * 0.25) + Math.sin(nowSec * 0.5 + i * 2) * 14;
        ctx.strokeStyle = isHash
          ? `rgba(251, 191, 36, ${0.12 * s})`
          : `rgba(187, 247, 208, ${0.14 * s})`;
        ctx.lineWidth = compact ? 18 : 34;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let x = -20; x <= w + 20; x += 36) {
          const y = sy + Math.sin(x * 0.01 + nowSec * 0.6 + i) * 18;
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      break;
    }
  }
}
