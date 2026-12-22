export type AudioChannelId =
  | 'master'
  | 'ambient'
  | 'engine'
  | 'sfx'
  | 'music'
  | 'radio'
  | 'psychedelic';

export interface AudioVolumeSettings {
  masterPct: number;
  ambientPct: number;
  enginePct: number;
  sfxPct: number;
  musicPct: number;
  radioPct: number;
  psychedelicPct: number;
  masterMuted: boolean;
  ambientMuted: boolean;
  engineMuted: boolean;
  sfxMuted: boolean;
  musicMuted: boolean;
  radioMuted: boolean;
  psychedelicMuted: boolean;
  psychedelicFiltersEnabled: boolean;
  psychedelicFilterIntensityPct: number;
}

const AUDIO_SETTINGS_STORAGE_KEY = 'life_sim_audio_volume_settings_v1';

export const DEFAULT_AUDIO_VOLUME_SETTINGS: AudioVolumeSettings = {
  masterPct: 100,
  ambientPct: 100,
  enginePct: 100,
  sfxPct: 100,
  musicPct: 60,
  radioPct: 55,
  psychedelicPct: 85,
  masterMuted: false,
  ambientMuted: false,
  engineMuted: false,
  sfxMuted: false,
  musicMuted: false,
  radioMuted: false,
  psychedelicMuted: false,
  psychedelicFiltersEnabled: true,
  psychedelicFilterIntensityPct: 100,
};

function clampPct(value: unknown, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function normalizeAudioSettings(raw: Partial<AudioVolumeSettings> | null | undefined): AudioVolumeSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_AUDIO_VOLUME_SETTINGS };
  }
  return {
    masterPct: clampPct(raw.masterPct, DEFAULT_AUDIO_VOLUME_SETTINGS.masterPct),
    ambientPct: clampPct(raw.ambientPct, DEFAULT_AUDIO_VOLUME_SETTINGS.ambientPct),
    enginePct: clampPct(raw.enginePct, DEFAULT_AUDIO_VOLUME_SETTINGS.enginePct),
    sfxPct: clampPct(raw.sfxPct, DEFAULT_AUDIO_VOLUME_SETTINGS.sfxPct),
    musicPct: clampPct(raw.musicPct, DEFAULT_AUDIO_VOLUME_SETTINGS.musicPct),
    radioPct: clampPct(raw.radioPct, DEFAULT_AUDIO_VOLUME_SETTINGS.radioPct),
    psychedelicPct: clampPct(raw.psychedelicPct, DEFAULT_AUDIO_VOLUME_SETTINGS.psychedelicPct),
    masterMuted: Boolean(raw.masterMuted),
    ambientMuted: Boolean(raw.ambientMuted),
    engineMuted: Boolean(raw.engineMuted),
    sfxMuted: Boolean(raw.sfxMuted),
    musicMuted: Boolean(raw.musicMuted),
    radioMuted: Boolean(raw.radioMuted),
    psychedelicMuted: Boolean(raw.psychedelicMuted),
    psychedelicFiltersEnabled:
      typeof raw.psychedelicFiltersEnabled === 'boolean'
        ? raw.psychedelicFiltersEnabled
        : DEFAULT_AUDIO_VOLUME_SETTINGS.psychedelicFiltersEnabled,
    psychedelicFilterIntensityPct: clampPct(
      raw.psychedelicFilterIntensityPct,
      DEFAULT_AUDIO_VOLUME_SETTINGS.psychedelicFilterIntensityPct
    ),
  };
}

function loadInitialSettings(): AudioVolumeSettings {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_AUDIO_VOLUME_SETTINGS };
  }
  try {
    const raw = window.localStorage.getItem(AUDIO_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_VOLUME_SETTINGS };
    return normalizeAudioSettings(JSON.parse(raw) as Partial<AudioVolumeSettings>);
  } catch {
    return { ...DEFAULT_AUDIO_VOLUME_SETTINGS };
  }
}

let currentSettings: AudioVolumeSettings = loadInitialSettings();
const listeners = new Set<(settings: AudioVolumeSettings) => void>();

function persistAndNotify(): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(AUDIO_SETTINGS_STORAGE_KEY, JSON.stringify(currentSettings));
    } catch {
      // ignore storage quota errors
    }
  }
  const snapshot = { ...currentSettings };
  listeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch {
      // ignore listener errors
    }
  });
}

export function getAudioVolumeSettings(): AudioVolumeSettings {
  return { ...currentSettings };
}

export function updateAudioVolumeSettings(
  patch: Partial<AudioVolumeSettings>
): AudioVolumeSettings {
  currentSettings = normalizeAudioSettings({
    ...currentSettings,
    ...patch,
  });
  persistAndNotify();
  return { ...currentSettings };
}

export function setAudioChannelVolume(channel: AudioChannelId, pct: number): AudioVolumeSettings {
  const clamped = clampPct(pct, 100);
  const patch: Partial<AudioVolumeSettings> = {};
  switch (channel) {
    case 'master':
      patch.masterPct = clamped;
      if (clamped > 0 && currentSettings.masterMuted) patch.masterMuted = false;
      break;
    case 'ambient':
      patch.ambientPct = clamped;
      if (clamped > 0 && currentSettings.ambientMuted) patch.ambientMuted = false;
      break;
    case 'engine':
      patch.enginePct = clamped;
      if (clamped > 0 && currentSettings.engineMuted) patch.engineMuted = false;
      break;
    case 'sfx':
      patch.sfxPct = clamped;
      if (clamped > 0 && currentSettings.sfxMuted) patch.sfxMuted = false;
      break;
    case 'music':
      patch.musicPct = clamped;
      if (clamped > 0 && currentSettings.musicMuted) patch.musicMuted = false;
      break;
    case 'radio':
      patch.radioPct = clamped;
      if (clamped > 0 && currentSettings.radioMuted) patch.radioMuted = false;
      break;
    case 'psychedelic':
      patch.psychedelicPct = clamped;
      if (clamped > 0 && currentSettings.psychedelicMuted) patch.psychedelicMuted = false;
      break;
  }
  return updateAudioVolumeSettings(patch);
}

export function toggleAudioChannelMute(channel: AudioChannelId): AudioVolumeSettings {
  const patch: Partial<AudioVolumeSettings> = {};
  switch (channel) {
    case 'master':
      patch.masterMuted = !currentSettings.masterMuted;
      break;
    case 'ambient':
      patch.ambientMuted = !currentSettings.ambientMuted;
      break;
    case 'engine':
      patch.engineMuted = !currentSettings.engineMuted;
      break;
    case 'sfx':
      patch.sfxMuted = !currentSettings.sfxMuted;
      break;
    case 'music':
      patch.musicMuted = !currentSettings.musicMuted;
      break;
    case 'radio':
      patch.radioMuted = !currentSettings.radioMuted;
      break;
    case 'psychedelic':
      patch.psychedelicMuted = !currentSettings.psychedelicMuted;
      break;
  }
  return updateAudioVolumeSettings(patch);
}

export function setPsychedelicFiltersEnabled(enabled: boolean): AudioVolumeSettings {
  return updateAudioVolumeSettings({ psychedelicFiltersEnabled: Boolean(enabled) });
}

export function setPsychedelicFilterIntensity(pct: number): AudioVolumeSettings {
  const clamped = clampPct(pct, 100);
  return updateAudioVolumeSettings({
    psychedelicFilterIntensityPct: clamped,
    ...(clamped > 0 && !currentSettings.psychedelicFiltersEnabled
      ? { psychedelicFiltersEnabled: true }
      : {}),
  });
}

export function resetAudioVolumeSettings(): AudioVolumeSettings {
  currentSettings = { ...DEFAULT_AUDIO_VOLUME_SETTINGS };
  persistAndNotify();
  return { ...currentSettings };
}

export function subscribeAudioVolumeSettings(
  listener: (settings: AudioVolumeSettings) => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Returns effective linear gain (0..1) for a given channel, respecting both
 * the master volume/mute and the specific channel volume/mute.
 */
export function getAudioChannelGain(channel: AudioChannelId): number {
  if (currentSettings.masterMuted || currentSettings.masterPct <= 0) return 0;
  const master = currentSettings.masterPct / 100;
  switch (channel) {
    case 'master':
      return master;
    case 'ambient':
      return currentSettings.ambientMuted ? 0 : master * (currentSettings.ambientPct / 100);
    case 'engine':
      return currentSettings.engineMuted ? 0 : master * (currentSettings.enginePct / 100);
    case 'sfx':
      return currentSettings.sfxMuted ? 0 : master * (currentSettings.sfxPct / 100);
    case 'music':
      return currentSettings.musicMuted ? 0 : master * (currentSettings.musicPct / 100);
    case 'radio':
      return currentSettings.radioMuted ? 0 : master * (currentSettings.radioPct / 100);
    case 'psychedelic':
      return currentSettings.psychedelicMuted
        ? 0
        : master * (currentSettings.psychedelicPct / 100);
  }
}

/**
 * Returns channel-only gain (0..1) WITHOUT multiplying by master (useful when
 * routing through a node whose output already scales by master).
 */
export function getAudioSubchannelGain(channel: Exclude<AudioChannelId, 'master'>): number {
  switch (channel) {
    case 'ambient':
      return currentSettings.ambientMuted ? 0 : currentSettings.ambientPct / 100;
    case 'engine':
      return currentSettings.engineMuted ? 0 : currentSettings.enginePct / 100;
    case 'sfx':
      return currentSettings.sfxMuted ? 0 : currentSettings.sfxPct / 100;
    case 'music':
      return currentSettings.musicMuted ? 0 : currentSettings.musicPct / 100;
    case 'radio':
      return currentSettings.radioMuted ? 0 : currentSettings.radioPct / 100;
    case 'psychedelic':
      return currentSettings.psychedelicMuted ? 0 : currentSettings.psychedelicPct / 100;
  }
}

/**
 * Returns normalized intensity (0..1) for live psychoactive audio filters.
 */
export function getPsychedelicFilterIntensity(): number {
  if (!currentSettings.psychedelicFiltersEnabled) return 0;
  if (currentSettings.masterMuted || currentSettings.masterPct <= 0) return 0;
  return currentSettings.psychedelicFilterIntensityPct / 100;
}
