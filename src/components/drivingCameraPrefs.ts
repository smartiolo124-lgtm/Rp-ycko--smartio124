import type { OwnedCar } from '../game/cars';

export type DrivingCameraViewMode = 'cockpit' | 'hood' | 'exterior';

export interface VehicleCameraSettings {
  viewMode: DrivingCameraViewMode;
  /** 0.75 (wide FOV, more dash/scenery) .. 1.45 (telephoto zoom onto hood/road) */
  zoom: number;
  /** -3.0 (low sporty seat) .. +4.5 (high upright seat revealing full hood) */
  heightOffset: number;
  /** -5.0 (closer to windshield/hood) .. +6.0 (further back revealing more steering wheel & cabin) */
  distanceOffset: number;
  /** -8.0 (look higher toward sky/signs) .. +10.0 (tilt down to see hood lip & road closely) */
  pitchDeg: number;
}

export type ThrottleResponseMode = 'gentle' | 'medium' | 'high';

export const THROTTLE_RESPONSE_META: Record<
  ThrottleResponseMode,
  { id: ThrottleResponseMode; label: string; pct: number; scale: number; hint: string }
> = {
  gentle: {
    id: 'gentle',
    label: 'Łagodny',
    pct: 30,
    scale: 0.3,
    hint: 'Delikatne dodawanie gazu',
  },
  medium: {
    id: 'medium',
    label: 'Średni',
    pct: 55,
    scale: 0.55,
    hint: 'Ok. połowy gazu',
  },
  high: {
    id: 'high',
    label: 'Wysoki',
    pct: 100,
    scale: 1.0,
    hint: 'Pełny gaz (100%)',
  },
};

export const THROTTLE_RESPONSE_ORDER: ThrottleResponseMode[] = ['gentle', 'medium', 'high'];

export function getThrottleResponseScale(mode?: ThrottleResponseMode): number {
  if (mode === 'gentle') return THROTTLE_RESPONSE_META.gentle.scale;
  if (mode === 'medium') return THROTTLE_RESPONSE_META.medium.scale;
  return THROTTLE_RESPONSE_META.high.scale;
}

export interface DrivingControlsSettings {
  /** 0.75 .. 1.30 scale factor for steering arrows & pedals */
  buttonSize: number;
  /** 0.30 .. 0.95 backdrop opacity for touch buttons */
  buttonOpacity: number;
  /** Throttle pedal responsiveness preset */
  throttleResponse: ThrottleResponseMode;
}

const VEHICLE_CAM_STORAGE_PREFIX = 'polskie_zycie_vehicle_cam_v2_';
const CONTROLS_STORAGE_KEY = 'polskie_zycie_driving_controls_v2';

function clampNum(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

export function getDefaultVehicleCameraSettings(car?: OwnedCar | null): VehicleCameraSettings {
  const motoCat = car?.motoSpec?.motoCategory;
  if (motoCat) {
    const isQuad = motoCat === 'quad';
    return {
      viewMode: 'cockpit',
      zoom: 1.0,
      heightOffset: isQuad ? 0.9 : 0.4,
      distanceOffset: isQuad ? 0.5 : 0.4,
      pitchDeg: isQuad ? 1.8 : 1.4,
    };
  }

  const body: string = car?.config?.bodyType || 'sedan';
  const isTruck = Boolean(car?.isTruckCatC || car?.config?.isTruckCatC);
  const isSuv = body === 'suv' || body === 'boxy_suv' || body === 'van' || Boolean(car?.config?.isDeliveryVan);
  const isSport = body === 'sports' || body === 'supercar' || body === 'coupe';

  return {
    viewMode: 'cockpit',
    zoom: 1.0,
    heightOffset: isTruck ? 2.4 : isSuv ? 1.2 : isSport ? -0.6 : 0.2,
    distanceOffset: isSport ? -0.5 : 0.4,
    pitchDeg: isTruck ? 2.5 : isSuv ? 1.5 : 0.8,
  };
}

export function clampVehicleCameraSettings(raw: Partial<VehicleCameraSettings>, fallback: VehicleCameraSettings): VehicleCameraSettings {
  const validMode: DrivingCameraViewMode =
    raw.viewMode === 'cockpit' || raw.viewMode === 'hood' || raw.viewMode === 'exterior'
      ? raw.viewMode
      : fallback.viewMode;
  return {
    viewMode: validMode,
    zoom: Math.round(clampNum(raw.zoom ?? fallback.zoom, 0.75, 1.45) * 100) / 100,
    heightOffset: Math.round(clampNum(raw.heightOffset ?? fallback.heightOffset, -3.0, 4.5) * 10) / 10,
    distanceOffset: Math.round(clampNum(raw.distanceOffset ?? fallback.distanceOffset, -5.0, 6.0) * 10) / 10,
    pitchDeg: Math.round(clampNum(raw.pitchDeg ?? fallback.pitchDeg, -8.0, 10.0) * 10) / 10,
  };
}

export function loadVehicleCameraSettings(carId: string, car?: OwnedCar | null): VehicleCameraSettings {
  const def = getDefaultVehicleCameraSettings(car);
  try {
    const raw = window.localStorage.getItem(`${VEHICLE_CAM_STORAGE_PREFIX}${carId}`);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<VehicleCameraSettings>;
    return clampVehicleCameraSettings(parsed, def);
  } catch {
    return def;
  }
}

export function saveVehicleCameraSettings(carId: string, settings: VehicleCameraSettings): void {
  try {
    window.localStorage.setItem(`${VEHICLE_CAM_STORAGE_PREFIX}${carId}`, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetVehicleCameraSettings(carId: string, car?: OwnedCar | null): VehicleCameraSettings {
  const def = getDefaultVehicleCameraSettings(car);
  saveVehicleCameraSettings(carId, def);
  return def;
}

export const DEFAULT_DRIVING_CONTROLS_SETTINGS: DrivingControlsSettings = {
  buttonSize: 1.0,
  buttonOpacity: 0.78,
  throttleResponse: 'high',
};

export function clampDrivingControlsSettings(raw: Partial<DrivingControlsSettings>): DrivingControlsSettings {
  const tr: ThrottleResponseMode =
    raw.throttleResponse === 'gentle' || raw.throttleResponse === 'medium' || raw.throttleResponse === 'high'
      ? raw.throttleResponse
      : 'high';
  return {
    buttonSize: Math.round(clampNum(raw.buttonSize ?? 1.0, 0.75, 1.3) * 100) / 100,
    buttonOpacity: Math.round(clampNum(raw.buttonOpacity ?? 0.78, 0.3, 0.95) * 100) / 100,
    throttleResponse: tr,
  };
}

export function loadDrivingControlsSettings(): DrivingControlsSettings {
  try {
    const raw = window.localStorage.getItem(CONTROLS_STORAGE_KEY);
    if (!raw) return DEFAULT_DRIVING_CONTROLS_SETTINGS;
    return clampDrivingControlsSettings(JSON.parse(raw) as Partial<DrivingControlsSettings>);
  } catch {
    return DEFAULT_DRIVING_CONTROLS_SETTINGS;
  }
}

export function saveDrivingControlsSettings(settings: DrivingControlsSettings): void {
  try {
    window.localStorage.setItem(CONTROLS_STORAGE_KEY, JSON.stringify(clampDrivingControlsSettings(settings)));
  } catch {
    // Ignore
  }
}
