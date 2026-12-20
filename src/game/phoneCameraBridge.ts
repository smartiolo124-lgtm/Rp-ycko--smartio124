import { GalleryPhoto, InstagramDetailId, InstagramMotifId } from './types';

export type CameraAngleMode = 'auto_bright' | 'front_34' | 'side_profile' | 'cockpit_speed' | 'wide';

export const CAMERA_ANGLE_META: Record<
  CameraAngleMode,
  { label: string; shortLabel: string; hint: string; exposureLift: number }
> = {
  auto_bright: {
    label: 'Jaśniejszy kąt (Auto)',
    shortLabel: 'Auto ✨',
    hint: 'Kamera automatycznie łapie jaśniejszy kąt i doświetla nadwozie',
    exposureLift: 0.2,
  },
  front_34: {
    label: 'Przód 3/4',
    shortLabel: 'Przód 3/4',
    hint: 'Dynamiczne ujęcie reflektorów i zderzaka',
    exposureLift: 0.14,
  },
  side_profile: {
    label: 'Bok / Sylwetka',
    shortLabel: 'Bok',
    hint: 'Wyraźna linia boczna i felgi',
    exposureLift: 0.16,
  },
  cockpit_speed: {
    label: 'Jazda / Prędkość',
    shortLabel: 'Prędkość',
    hint: 'Kadr z aktualną prędkością km/h podczas jazdy',
    exposureLift: 0.12,
  },
  wide: {
    label: 'Szeroki kadr scenerii',
    shortLabel: 'Szeroki',
    hint: 'Cała okolica wraz z samochodem i ruchem',
    exposureLift: 0.1,
  },
};

export interface PhoneCameraLiveContext {
  inLiveScene: boolean;
  isDriving: boolean;
  speedKmh: number;
  carLabel: string | null;
  carPaintHex?: string | null;
  carHp?: number;
  hasNearbyCar: boolean;
  isNight: boolean;
  locationLabel: string;
  canvas: HTMLCanvasElement | null;
  targetScreenX?: number;
  targetScreenY?: number;
}

export interface PhoneCameraCaptureResult {
  dataUrl: string;
  videoDataUrl?: string;
  durationSec?: number;
  mediaType: 'photo' | 'video';
  speedKmh: number;
  isDriving: boolean;
  isNight: boolean;
  carLabel: string | null;
  carHp?: number;
  locationLabel: string;
  angleLabel: string;
  usedBrightAngle: boolean;
}

export interface PhoneCameraProvider {
  getContext: () => PhoneCameraLiveContext;
  captureFrame: (opts: {
    angle: CameraAngleMode;
    flash: boolean;
    includeSpeedHud?: boolean;
  }) => PhoneCameraCaptureResult | null;
  triggerBrightAngleFlash: (opts: { angleLabel: string; hasCar: boolean; durationMs?: number }) => void;
}

export interface PendingInstagramSharePayload {
  photo: GalleryPhoto;
  suggestedCaption: string;
  suggestedMotifs: InstagramMotifId[];
  suggestedDetails: InstagramDetailId[];
  location: string;
}

let activeProvider: PhoneCameraProvider | null = null;
let pendingSharePayload: PendingInstagramSharePayload | null = null;

// Keep recorded video blob URLs in memory so playback works immediately without blowing localStorage quota
const sessionVideoUrls = new Map<string, string>();

export function registerPhoneCameraProvider(provider: PhoneCameraProvider | null): void {
  activeProvider = provider;
}

export function getPhoneCameraLiveContext(): PhoneCameraLiveContext {
  if (activeProvider) {
    return activeProvider.getContext();
  }
  return {
    inLiveScene: false,
    isDriving: false,
    speedKmh: 0,
    carLabel: null,
    hasNearbyCar: false,
    isNight: false,
    locationLabel: 'Centrum',
    canvas: null,
  };
}

export function requestPhoneCameraCapture(opts: {
  angle: CameraAngleMode;
  flash: boolean;
  includeSpeedHud?: boolean;
}): PhoneCameraCaptureResult | null {
  if (!activeProvider) return null;
  return activeProvider.captureFrame(opts);
}

export function triggerPhoneCameraBrightFlash(opts: {
  angleLabel: string;
  hasCar: boolean;
  durationMs?: number;
}): void {
  activeProvider?.triggerBrightAngleFlash(opts);
}

export function storeSessionVideoUrl(photoId: string, blobUrl: string): void {
  sessionVideoUrls.set(photoId, blobUrl);
}

export function getSessionVideoUrl(photoId: string, fallback?: string): string | undefined {
  return sessionVideoUrls.get(photoId) ?? fallback;
}

export function buildInstagramShareFromPhoto(photo: GalleryPhoto): PendingInstagramSharePayload {
  const isVideo = photo.mediaType === 'video';
  const speed = photo.speedKmh ?? 0;
  const motifs = new Set<InstagramMotifId>();
  const details = new Set<InstagramDetailId>();

  if (photo.carLabel || photo.isSportsCar || photo.isDrivingCapture) {
    motifs.add('fast_cars');
  }
  if (photo.isSportsCar || (photo.carHp ?? 0) >= 350) {
    motifs.add('luxury');
  }
  if (speed >= 140) {
    details.add('speed_200');
  }
  if (photo.carAngleLabel?.toLowerCase().includes('prędkość') || photo.isDrivingCapture) {
    details.add('luxury_interior');
  }
  if (photo.scenery.toLowerCase().includes('noc')) {
    motifs.add('nightlife');
    if (photo.isDrivingCapture) {
      details.add('night_drift_spot');
    }
  }
  if (motifs.size === 0) {
    motifs.add('fitness_chill');
  }

  let caption = '';
  if (isVideo && photo.isDrivingCapture && speed >= 120) {
    caption = `${speed} km/h na żywo${photo.carLabel ? ` w ${photo.carLabel}` : ''}! ${photo.locationLabel ? `📍 ${photo.locationLabel}` : ''} 🔥🎥`;
  } else if (isVideo && photo.isDrivingCapture) {
    caption = `Nagranie z trasy${photo.carLabel ? ` — ${photo.carLabel}` : ''}${speed > 5 ? ` (${speed} km/h)` : ''}. ${photo.locationLabel ? `📍 ${photo.locationLabel}` : ''} 🚗💨`;
  } else if (isVideo) {
    caption = `Krótki film ze scenerii${photo.carLabel ? ` — ${photo.carLabel}` : ''}${photo.durationSec ? ` (${photo.durationSec}s)` : ''} 🎬`;
  } else if (photo.carLabel && photo.isDrivingCapture) {
    caption = `Zza kierownicy ${photo.carLabel}${speed > 5 ? ` · ${speed} km/h` : ''} ${photo.locationLabel ? `📍 ${photo.locationLabel}` : ''} ⚡`;
  } else if (photo.carLabel) {
    caption = `${photo.carLabel} — ${photo.carAngleLabel || 'jaśniejszy kąt'} 📸🔥`;
  } else {
    caption = `Chwila w mieście${photo.locationLabel ? ` · ${photo.locationLabel}` : ''} 📸`;
  }

  return {
    photo,
    suggestedCaption: caption,
    suggestedMotifs: Array.from(motifs),
    suggestedDetails: Array.from(details),
    location: photo.locationLabel || 'Centrum',
  };
}

export function queueInstagramShare(photo: GalleryPhoto): void {
  pendingSharePayload = buildInstagramShareFromPhoto(photo);
}

export function consumePendingInstagramShare(): PendingInstagramSharePayload | null {
  const payload = pendingSharePayload;
  pendingSharePayload = null;
  return payload;
}

/**
 * Generates a realistic stylized fallback photo when Aparat is opened outside LiveSceneView
 * (e.g. from the Garaż or Przegląd tab), featuring the player's active vehicle.
 */
export function generateStudioFallbackPhoto(opts: {
  carLabel: string;
  paintHex?: string | null;
  angle: CameraAngleMode;
  flash: boolean;
  isNight: boolean;
  locationLabel: string;
  dateLabel: string;
  speedKmh?: number;
  isVideo?: boolean;
}): string {
  const outW = 640;
  const outH = 360;
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Sky gradient with brighter directional glow for auto_bright
  const bg = ctx.createLinearGradient(0, 0, outW, outH);
  if (opts.isNight) {
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.55, '#1e293b');
    bg.addColorStop(1, '#334155');
  } else {
    bg.addColorStop(0, '#38bdf8');
    bg.addColorStop(0.5, '#93c5fd');
    bg.addColorStop(1, '#fef3c7');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, outW, outH);

  // Asphalt
  ctx.fillStyle = opts.isNight ? '#111827' : '#374151';
  ctx.fillRect(0, outH * 0.62, outW, outH * 0.38);

  // Bright angle light beam
  const light = ctx.createRadialGradient(outW * 0.34, outH * 0.42, 20, outW * 0.5, outH * 0.58, 340);
  light.addColorStop(0, opts.flash ? 'rgba(255,255,240,0.52)' : 'rgba(254,249,195,0.34)');
  light.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, outW, outH);

  // Stylized vehicle silhouette
  const bodyColor = opts.paintHex || '#ef4444';
  ctx.save();
  ctx.translate(outW / 2, outH * 0.63);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 26, 155, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.roundRect(-140, -18, 280, 42, 16);
  ctx.fill();

  ctx.beginPath();
  ctx.roundRect(-78, -56, 154, 44, 18);
  ctx.fill();

  // Windows
  ctx.fillStyle = 'rgba(15,23,42,0.78)';
  ctx.beginPath();
  ctx.roundRect(-64, -48, 126, 30, 10);
  ctx.fill();

  // Wheels
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(-84, 22, 24, 0, Math.PI * 2);
  ctx.arc(84, 22, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(-84, 22, 12, 0, Math.PI * 2);
  ctx.arc(84, 22, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Bottom HUD bar
  ctx.fillStyle = 'rgba(9,13,22,0.72)';
  ctx.fillRect(0, outH - 42, outW, 42);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 13px monospace';
  const speedPart = (opts.speedKmh ?? 0) > 0 ? `  |  ${Math.round(opts.speedKmh ?? 0)} km/h` : '';
  ctx.fillText(
    `${opts.isVideo ? 'REC FILM' : 'APARAT'}  |  ${opts.carLabel}${speedPart}  |  ${opts.locationLabel}`,
    16,
    outH - 16
  );

  return canvas.toDataURL('image/jpeg', 0.8);
}
