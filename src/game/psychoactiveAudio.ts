/**
 * Unified psychedelic Web Audio API engine & per-substance live filter bus.
 *
 * - Computes distinct real-time filter & soundscape profiles for every active
 *   psychoactive substance and trip sub-phase (melting scenery, other dimensions,
 *   sunlit soft-pink paradise mountains/forest/sea, crystal aurora, deep nod, tension).
 * - Provides lightweight reusable filter insert chains (`createPsyFilterInsert`) that
 *   wrap existing AudioContext buses (`audio.ts`, `liveWorld.ts`, `carEngineAudio.ts`,
 *   `carRadioAudio.ts`) without duplicating contexts.
 * - Synthesizes continuous, gentle ambient soundscapes routed through the dedicated
 *   `psychedelic` AudioMixer channel, respecting master & channel mute/volume sliders
 *   and the live filter intensity toggle in `audioSettings.ts`.
 */

import {
  getAudioChannelGain,
  getPsychedelicFilterIntensity,
  subscribeAudioVolumeSettings,
} from './audioSettings';
import type { ComputedPsychoactiveSceneFx, TripVisualMode } from './psychoactiveVisuals';
import type { PsychoactiveId, SubstancePhaseId } from './psychoactiveCatalog';
import {
  SUBSTANCE_AUDIO_SIGNATURES,
  type SubstanceAudioSignature,
} from './substanceAudioSignatures';

export type PsychoactiveSoundscapeKind =
  | 'none'
  | 'paradise_mountains'
  | 'paradise_forest'
  | 'paradise_sea'
  | 'melt_liquid'
  | 'dimensions_drone'
  | 'crystal_aurora'
  | 'deep_void'
  | 'tension_hum';

export interface PsychoactiveAudioProfile {
  active: boolean;
  soundscapeKind: PsychoactiveSoundscapeKind;
  soundscapeGain: number; // 0..1 normalized target level
  lowpassHz: number; // 320..20000
  highpassHz: number; // 20..900
  resonanceQ: number; // 0.7..9.5
  phaserRateHz: number; // 0..4.5
  phaserDepthHz: number; // 0..2200
  delayWet: number; // 0..0.62
  delayTimeSec: number; // 0.08..0.65
  delayFeedback: number; // 0..0.62
  detuneCents: number; // 0..45
  activeSubstanceId: PsychoactiveId | null;
  activeSubstanceLabel: string;
  activePhase: SubstancePhaseId | null;
  tripMode: TripVisualMode;
  activeLabelPL: string;
  soundSignatureLabelPL: string;
  activeFilterSummaryPL: string;
  accentHex: string;
  strength: number; // 0..1
}

export interface PsychoactiveAudioStateSnapshot {
  profile: PsychoactiveAudioProfile;
  effectiveFilterIntensity: number; // 0..1 after mixer toggle/slider
  effectiveSoundscapeGain: number; // 0..1 after master * psychedelic channel
  previewActive: boolean;
  updatedAtMs: number;
}

const SOBER_PROFILE: PsychoactiveAudioProfile = {
  active: false,
  soundscapeKind: 'none',
  soundscapeGain: 0,
  lowpassHz: 20000,
  highpassHz: 20,
  resonanceQ: 0.707,
  phaserRateHz: 0,
  phaserDepthHz: 0,
  delayWet: 0,
  delayTimeSec: 0.24,
  delayFeedback: 0,
  detuneCents: 0,
  activeSubstanceId: null,
  activeSubstanceLabel: '',
  activePhase: null,
  tripMode: 'none',
  activeLabelPL: 'Brak aktywnej fazy',
  soundSignatureLabelPL: '',
  activeFilterSummaryPL: 'Czysty sygnał audio',
  accentHex: '#c084fc',
  strength: 0,
};

const SOUNDSCAPE_LABELS_PL: Record<PsychoactiveSoundscapeKind, string> = {
  none: 'Cisza',
  paradise_mountains: 'Powietrzny chór i wiatr górski',
  paradise_forest: 'Słoneczny las i dzwoneczki',
  paradise_sea: 'Różowe fale i ciepła bryza',
  melt_liquid: 'Płynne rezonanse i echo',
  dimensions_drone: 'Dron hiperprzestrzeni',
  crystal_aurora: 'Kryształowa zorza',
  deep_void: 'Głębokie stłumienie i puls',
  tension_hum: 'Napięty metaliczny szum',
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Number.isFinite(v) ? v : min));
}

function formatCutoffLabel(hz: number): string {
  if (hz >= 18000) return 'Pełne pasmo';
  if (hz >= 1000) return `LP ${(hz / 1000).toFixed(1)} kHz`;
  return `LP ${Math.round(hz)} Hz`;
}

/**
 * Pure function mapping the current psychoactive visual/phase snapshot into
 * exact Web Audio filter & soundscape synthesis parameters.
 */
export function computePsychoactiveAudioProfile(
  fx: ComputedPsychoactiveSceneFx | null | undefined,
  nowSec = 0
): PsychoactiveAudioProfile {
  if (!fx || !fx.hasActive || !fx.dominantSession || !fx.dominantProfile) {
    return SOBER_PROFILE;
  }

  const s = clamp(fx.effectiveStrength, 0, 1);
  const subId = fx.dominantSession.substanceId;
  const phase = fx.dominantSession.currentPhase;
  const mode = fx.tripMode;
  const accentHex = fx.tripAccentHex || fx.dominantProfile.accentHex;
  const substanceName = fx.activeList[0]?.name || subId;

  const sig = SUBSTANCE_AUDIO_SIGNATURES[subId];

  if (phase === 'recovery') {
    return {
      ...SOBER_PROFILE,
      active: s > 0.03,
      lowpassHz: Math.round(14500 + (1 - s) * 5500),
      delayWet: Number((0.06 * s).toFixed(3)),
      activeSubstanceId: subId,
      activeSubstanceLabel: substanceName,
      activePhase: phase,
      tripMode: mode,
      activeLabelPL: 'Powolne wygaszanie filtrów',
      soundSignatureLabelPL: sig.labelPL,
      activeFilterSummaryPL: 'Delikatne echo powrotu',
      accentHex,
      strength: s * 0.2,
    };
  }

  if (phase === 'comedown') {
    const lp = Math.round(1800 + (1 - s) * 4200);
    return {
      active: true,
      soundscapeKind: 'deep_void',
      soundscapeGain: Number((0.18 + 0.16 * s).toFixed(3)),
      lowpassHz: lp,
      highpassHz: 40,
      resonanceQ: 1.0,
      phaserRateHz: 0.12,
      phaserDepthHz: 180,
      delayWet: 0.14,
      delayTimeSec: sig.delayTimeSec,
      delayFeedback: 0.25,
      detuneCents: Math.max(4, Math.round(sig.detuneBiasCents * 0.5)),
      activeSubstanceId: subId,
      activeSubstanceLabel: substanceName,
      activePhase: phase,
      tripMode: mode,
      activeLabelPL: 'Przytłumiony zjazd',
      soundSignatureLabelPL: sig.labelPL,
      activeFilterSummaryPL: `${formatCutoffLabel(lp)} • Lekkie echo`,
      accentHex,
      strength: clamp(0.32 + s * 0.25, 0, 1),
    };
  }

  const wave = Math.sin(nowSec * 0.55);
  const fastWave = Math.sin(nowSec * 1.45);
  const style = fx.dominantProfile.style;

  let soundscapeKind: PsychoactiveSoundscapeKind = 'none';
  let soundscapeGain = 0;
  let lowpassHz = 20000;
  let highpassHz = 20;
  let resonanceQ = 0.85;
  let phaserRateHz = 0;
  let phaserDepthHz = 0;
  let delayWet = 0;
  let delayTimeSec = 0.26;
  let delayFeedback = 0.25;
  let detuneCents = 0;

  if (mode === 'paradise_mountains' && fx.paradiseStrength > 0.2) {
    const p = clamp(fx.paradiseStrength, 0, 1);
    soundscapeKind = 'paradise_mountains';
    soundscapeGain = 0.38 + 0.42 * p;
    lowpassHz = 8800 + wave * 2400 * p;
    highpassHz = 55;
    resonanceQ = 1.6 + 1.1 * p;
    phaserRateHz = 0.22;
    phaserDepthHz = 620 * p;
    delayWet = 0.26 * p;
    delayTimeSec = 0.44;
    delayFeedback = 0.42 * p;
    detuneCents = 10 * p;
  } else if (mode === 'paradise_forest' && fx.paradiseStrength > 0.2) {
    const p = clamp(fx.paradiseStrength, 0, 1);
    soundscapeKind = 'paradise_forest';
    soundscapeGain = 0.36 + 0.42 * p;
    lowpassHz = 7400 + wave * 2000 * p;
    highpassHz = 45;
    resonanceQ = 1.4 + 0.9 * p;
    phaserRateHz = 0.18;
    phaserDepthHz = 480 * p;
    delayWet = 0.24 * p;
    delayTimeSec = 0.36;
    delayFeedback = 0.38 * p;
    detuneCents = 8 * p;
  } else if (mode === 'paradise_sea' && fx.paradiseStrength > 0.2) {
    const p = clamp(fx.paradiseStrength, 0, 1);
    soundscapeKind = 'paradise_sea';
    soundscapeGain = 0.4 + 0.44 * p;
    lowpassHz = 6400 + wave * 2600 * p;
    highpassHz = 35;
    resonanceQ = 1.3 + 0.7 * p;
    phaserRateHz = 0.14;
    phaserDepthHz = 540 * p;
    delayWet = 0.28 * p;
    delayTimeSec = 0.42;
    delayFeedback = 0.4 * p;
    detuneCents = 9 * p;
  } else if (mode === 'other_dimensions' || fx.dimensionStrength > 0.42) {
    const d = clamp(Math.max(fx.dimensionStrength, s * 0.65), 0, 1);
    soundscapeKind =
      style === 'meth_paranoia' || style === 'crack_jitter' ? 'tension_hum' : 'dimensions_drone';
    soundscapeGain = 0.36 + 0.48 * d;
    lowpassHz = 1600 + (0.5 + 0.5 * wave) * 5200;
    highpassHz = style === 'meth_paranoia' ? 180 : 65;
    resonanceQ = 3.2 + 4.2 * d;
    phaserRateHz = 0.52 + 0.95 * d;
    phaserDepthHz = 1400 * d;
    delayWet = 0.34 + 0.24 * d;
    delayTimeSec = 0.31 + 0.08 * fastWave;
    delayFeedback = 0.46 + 0.14 * d;
    detuneCents = 24 * d;
  } else if (mode === 'scenery_melt' || fx.meltStrength > 0.28) {
    const m = clamp(Math.max(fx.meltStrength, s * 0.6), 0, 1);
    soundscapeKind =
      style === 'opioid_nod_fentanyl' || style === 'ghb_spin' ? 'deep_void' : 'melt_liquid';
    soundscapeGain = 0.32 + 0.46 * m;
    lowpassHz = 950 + (0.5 + 0.5 * wave) * 3400;
    highpassHz = 38;
    resonanceQ = 2.6 + 3.8 * m;
    phaserRateHz = 0.34 + 0.45 * m;
    phaserDepthHz = 1150 * m;
    delayWet = 0.26 + 0.24 * m;
    delayTimeSec = 0.38 + 0.09 * wave;
    delayFeedback = 0.42 + 0.12 * m;
    detuneCents = 20 * m;
  } else if (mode === 'crystal_aurora') {
    soundscapeKind = 'crystal_aurora';
    soundscapeGain = 0.26 + 0.34 * s;
    lowpassHz = 9200 + wave * 1800 * s;
    highpassHz = style === 'stim_electric' || style === 'cocaine_flash' ? 140 : 45;
    resonanceQ = 1.5 + 1.2 * s;
    phaserRateHz = 0.42;
    phaserDepthHz = 450 * s;
    delayWet = 0.18 * s;
    delayTimeSec = 0.22;
    delayFeedback = 0.28;
    detuneCents = 6 * s;
  } else if (
    style === 'opioid_nod_fentanyl' ||
    style === 'opioid_nod_heroin' ||
    style === 'opioid_nod_soft' ||
    style === 'benzo_fog' ||
    style === 'ghb_spin'
  ) {
    soundscapeKind = 'deep_void';
    soundscapeGain = 0.28 + 0.36 * s;
    lowpassHz = Math.round(520 + (1 - s) * 1400 + wave * 120);
    highpassHz = 25;
    resonanceQ = 1.25 + 0.8 * s;
    phaserRateHz = 0.11;
    phaserDepthHz = 220 * s;
    delayWet = 0.18 * s;
    delayTimeSec = 0.48;
    delayFeedback = 0.36 * s;
    detuneCents = 14 * s;
  } else {
    soundscapeKind = 'melt_liquid';
    soundscapeGain = 0.18 + 0.24 * s;
    lowpassHz = 2600 + (1 - s) * 4200 + wave * 420;
    highpassHz = 30;
    resonanceQ = 1.4;
    phaserRateHz = 0.2;
    phaserDepthHz = 340 * s;
    delayWet = 0.14 * s;
    delayTimeSec = 0.3;
    delayFeedback = 0.24 * s;
    detuneCents = 8 * s;
  }

  // Apply each substance's unique acoustic signature on top of the active trip world
  delayTimeSec = clamp(sig.delayTimeSec * 0.72 + delayTimeSec * 0.28, 0.08, 0.65);
  detuneCents = clamp(sig.detuneBiasCents * 0.65 + detuneCents * 0.35, 0, 45);
  if (typeof sig.lowpassCapHz === 'number') {
    lowpassHz = Math.min(lowpassHz, sig.lowpassCapHz + (1 - s) * 320);
  }
  if (typeof sig.highpassFloorHz === 'number') {
    highpassHz = Math.max(highpassHz, sig.highpassFloorHz);
  }
  if (typeof sig.resonanceBiasQ === 'number') {
    resonanceQ = clamp(resonanceQ + sig.resonanceBiasQ, 0.707, 9.5);
  }
  if (typeof sig.phaserRateBiasHz === 'number') {
    phaserRateHz = clamp(phaserRateHz + sig.phaserRateBiasHz, 0.05, 4.5);
  }
  if (subId === 'fentanyl') {
    phaserDepthHz = Math.min(phaserDepthHz, 180);
  } else if (subId === 'ketamina') {
    delayWet = Math.min(0.6, delayWet + 0.12);
    delayFeedback = Math.min(0.62, delayFeedback + 0.08);
  } else if (subId === 'dmt') {
    delayFeedback = Math.min(0.62, delayFeedback + 0.08);
  }

  lowpassHz = Math.round(clamp(lowpassHz, 320, 20000));
  highpassHz = Math.round(clamp(highpassHz, 20, 900));
  resonanceQ = Number(clamp(resonanceQ, 0.707, 9.5).toFixed(2));
  delayWet = Number(clamp(delayWet, 0, 0.62).toFixed(3));
  delayTimeSec = Number(clamp(delayTimeSec, 0.08, 0.65).toFixed(3));
  delayFeedback = Number(clamp(delayFeedback, 0, 0.62).toFixed(3));
  soundscapeGain = Number(clamp(soundscapeGain, 0, 1).toFixed(3));

  const parts: string[] = [];
  if (lowpassHz < 17500) parts.push(formatCutoffLabel(lowpassHz));
  if (delayWet >= 0.08) parts.push(`Echo ${Math.round(delayTimeSec * 1000)}ms`);
  if (phaserDepthHz >= 180) parts.push('Phaser');
  if (resonanceQ >= 2.2) parts.push(`Rezonans Q${resonanceQ.toFixed(1)}`);

  return {
    active: true,
    soundscapeKind,
    soundscapeGain,
    lowpassHz,
    highpassHz,
    resonanceQ,
    phaserRateHz: Number(phaserRateHz.toFixed(2)),
    phaserDepthHz: Math.round(phaserDepthHz),
    delayWet,
    delayTimeSec,
    delayFeedback,
    detuneCents: Math.round(detuneCents),
    activeSubstanceId: subId,
    activeSubstanceLabel: substanceName,
    activePhase: phase,
    tripMode: mode,
    activeLabelPL: fx.tripSubPhaseLabel || SOUNDSCAPE_LABELS_PL[soundscapeKind],
    soundSignatureLabelPL: sig.labelPL,
    activeFilterSummaryPL: parts.length > 0 ? parts.join(' • ') : 'Delikatne zabarwienie',
    accentHex,
    strength: clamp(s, 0, 1),
  };
}

// ============================================================================
// REUSABLE PER-AUDIOCONTEXT FILTER INSERT CHAINS
// ============================================================================

interface PsyFilterChainInstance {
  ctx: AudioContext;
  input: GainNode;
  hp: BiquadFilterNode;
  lp: BiquadFilterNode;
  phaser: BiquadFilterNode;
  phaserLfo: OscillatorNode;
  phaserLfoGain: GainNode;
  dryGain: GainNode;
  delay: DelayNode;
  feedbackGain: GainNode;
  wetGain: GainNode;
  applyProfile: (profile: PsychoactiveAudioProfile, intensityMult: number) => void;
}

const activeFilterChains = new Set<PsyFilterChainInstance>();

function applyProfileToChain(
  chain: PsyFilterChainInstance,
  profile: PsychoactiveAudioProfile,
  intensityMult: number
): void {
  const ctx = chain.ctx;
  if (ctx.state === 'closed') {
    activeFilterChains.delete(chain);
    return;
  }
  const now = ctx.currentTime;
  const amt = profile.active ? clamp(intensityMult, 0, 1) : 0;

  if (amt <= 0.005) {
    chain.hp.frequency.setTargetAtTime(20, now, 0.08);
    chain.lp.frequency.setTargetAtTime(20000, now, 0.08);
    chain.lp.Q.setTargetAtTime(0.707, now, 0.08);
    chain.phaserLfoGain.gain.setTargetAtTime(0, now, 0.08);
    chain.wetGain.gain.setTargetAtTime(0, now, 0.08);
    chain.feedbackGain.gain.setTargetAtTime(0, now, 0.08);
    chain.dryGain.gain.setTargetAtTime(1, now, 0.08);
    return;
  }

  // Log-interpolated lowpass cutoff for smooth musical sweeps
  const lpTarget = 20000 * Math.pow(clamp(profile.lowpassHz, 280, 20000) / 20000, amt);
  const hpTarget = 20 + (profile.highpassHz - 20) * amt;
  const qTarget = 0.707 + (profile.resonanceQ - 0.707) * amt;
  const wetTarget = profile.delayWet * amt;
  const fbTarget = Math.min(0.62, profile.delayFeedback * amt);

  chain.hp.frequency.setTargetAtTime(clamp(hpTarget, 20, 1200), now, 0.08);
  chain.lp.frequency.setTargetAtTime(clamp(lpTarget, 280, 20000), now, 0.08);
  chain.lp.Q.setTargetAtTime(clamp(qTarget, 0.707, 10), now, 0.08);
  chain.phaserLfo.frequency.setTargetAtTime(clamp(profile.phaserRateHz, 0.05, 5), now, 0.12);
  chain.phaserLfoGain.gain.setTargetAtTime(profile.phaserDepthHz * amt, now, 0.12);
  chain.delay.delayTime.setTargetAtTime(clamp(profile.delayTimeSec, 0.06, 0.8), now, 0.15);
  chain.feedbackGain.gain.setTargetAtTime(fbTarget, now, 0.1);
  chain.wetGain.gain.setTargetAtTime(wetTarget, now, 0.1);
  chain.dryGain.gain.setTargetAtTime(Math.max(0.72, 1 - wetTarget * 0.28), now, 0.1);
}

/**
 * Inserts a live psychedelic filter + phaser + echo chain between `sourceNode`
 * and `destinationNode`. Safe to call on any AudioContext; zero overhead when sober.
 */
export function createPsyFilterInsert(
  ctx: AudioContext,
  destination: AudioNode
): GainNode {
  const input = ctx.createGain();
  input.gain.value = 1;

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 20;
  hp.Q.value = 0.707;

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 20000;
  lp.Q.value = 0.707;

  const phaser = ctx.createBiquadFilter();
  phaser.type = 'allpass';
  phaser.frequency.value = 1100;
  phaser.Q.value = 1.6;

  const phaserLfo = ctx.createOscillator();
  phaserLfo.type = 'sine';
  phaserLfo.frequency.value = 0.25;
  const phaserLfoGain = ctx.createGain();
  phaserLfoGain.gain.value = 0;
  phaserLfo.connect(phaserLfoGain);
  phaserLfoGain.connect(phaser.frequency);
  phaserLfo.start();

  const dryGain = ctx.createGain();
  dryGain.gain.value = 1;

  const delay = ctx.createDelay(0.85);
  delay.delayTime.value = 0.28;
  const feedbackGain = ctx.createGain();
  feedbackGain.gain.value = 0;
  const wetGain = ctx.createGain();
  wetGain.gain.value = 0;

  input.connect(hp);
  hp.connect(lp);
  lp.connect(phaser);

  phaser.connect(dryGain);
  dryGain.connect(destination);

  phaser.connect(delay);
  delay.connect(feedbackGain);
  feedbackGain.connect(delay);
  delay.connect(wetGain);
  wetGain.connect(destination);

  const instance: PsyFilterChainInstance = {
    ctx,
    input,
    hp,
    lp,
    phaser,
    phaserLfo,
    phaserLfoGain,
    dryGain,
    delay,
    feedbackGain,
    wetGain,
    applyProfile: (p, amt) => applyProfileToChain(instance, p, amt),
  };
  activeFilterChains.add(instance);
  applyProfileToChain(instance, currentProfile, getPsychedelicFilterIntensity());
  return input;
}

// ============================================================================
// DEDICATED CONTINUOUS PSYCHEDELIC SOUNDSCAPE SYNTHESIZER
// ============================================================================

interface SoundscapeNodes {
  ctx: AudioContext;
  masterGain: GainNode;
  padOscA: OscillatorNode;
  padOscB: OscillatorNode;
  padOscC: OscillatorNode;
  padFilter: BiquadFilterNode;
  padGain: GainNode;
  lfo: OscillatorNode;
  lfoGain: GainNode;
  noiseSource: AudioBufferSourceNode;
  noiseFilter: BiquadFilterNode;
  noiseGain: GainNode;
  subOsc: OscillatorNode;
  subGain: GainNode;
  echoDelay: DelayNode;
  echoFb: GainNode;
  echoWet: GainNode;
}

let soundscapeNodes: SoundscapeNodes | null = null;
let lastChimeAtMs = 0;

function createPinkNoiseBuf(ctx: AudioContext): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * 3.0);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + w * 0.029;
    b1 = 0.985 * b1 + w * 0.032;
    b2 = 0.95 * b2 + w * 0.048;
    d[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.1) * 1.4));
  }
  return buf;
}

function ensureSoundscapeNodes(): SoundscapeNodes | null {
  if (typeof window === 'undefined') return null;
  if (soundscapeNodes && soundscapeNodes.ctx.state !== 'closed') {
    if (soundscapeNodes.ctx.state === 'suspended') {
      soundscapeNodes.ctx.resume().catch(() => {});
    }
    return soundscapeNodes;
  }
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(ctx.destination);

    // Stereo-feel echo tail for ambient psychedelic pads & chimes
    const echoDelay = ctx.createDelay(0.9);
    echoDelay.delayTime.value = 0.42;
    const echoFb = ctx.createGain();
    echoFb.gain.value = 0.4;
    const echoWet = ctx.createGain();
    echoWet.gain.value = 0.36;
    echoDelay.connect(echoFb);
    echoFb.connect(echoDelay);
    echoDelay.connect(echoWet);
    echoWet.connect(masterGain);

    // Shimmering harmonic triad/9th pad
    const padOscA = ctx.createOscillator();
    const padOscB = ctx.createOscillator();
    const padOscC = ctx.createOscillator();
    padOscA.type = 'sine';
    padOscB.type = 'triangle';
    padOscC.type = 'sine';
    padOscA.frequency.value = 220;
    padOscB.frequency.value = 330;
    padOscC.frequency.value = 440;

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 1400;
    padFilter.Q.value = 1.8;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.18;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 420;
    lfo.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);

    const padGain = ctx.createGain();
    padGain.gain.value = 0;

    padOscA.connect(padFilter);
    padOscB.connect(padFilter);
    padOscC.connect(padFilter);
    padFilter.connect(padGain);
    padGain.connect(masterGain);
    padGain.connect(echoDelay);

    // Atmospheric wind / sea wave noise layer
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = createPinkNoiseBuf(ctx);
    noiseSource.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 420;
    noiseFilter.Q.value = 0.9;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0;
    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(masterGain);

    // Warm sub-bass pulse layer (deep void / hyperspace / heartbeat nod)
    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.value = 55;
    const subGain = ctx.createGain();
    subGain.gain.value = 0;
    subOsc.connect(subGain);
    subGain.connect(masterGain);

    padOscA.start();
    padOscB.start();
    padOscC.start();
    lfo.start();
    noiseSource.start();
    subOsc.start();

    soundscapeNodes = {
      ctx,
      masterGain,
      padOscA,
      padOscB,
      padOscC,
      padFilter,
      padGain,
      lfo,
      lfoGain,
      noiseSource,
      noiseFilter,
      noiseGain,
      subOsc,
      subGain,
      echoDelay,
      echoFb,
      echoWet,
    };
    return soundscapeNodes;
  } catch {
    return null;
  }
}

function maybeTriggerSubstanceAccentSfx(
  nodes: SoundscapeNodes,
  sig: SubstanceAudioSignature | null,
  gainLevel: number
): void {
  if (!sig || sig.accentKind === 'none' || gainLevel <= 0.015) return;
  const nowMs = Date.now();
  if (nowMs - lastChimeAtMs < sig.accentMinGapMs) return;
  lastChimeAtMs = nowMs;

  const ctx = nodes.ctx;
  const t = ctx.currentTime;
  const scale = sig.accentScaleHz.length > 0 ? sig.accentScaleHz : [440];
  const freq = scale[Math.floor(Math.random() * scale.length)];
  const vol = Math.min(0.085, gainLevel * 0.075);

  switch (sig.accentKind) {
    case 'heartbeat': {
      // Double soft sub-thump (lub-dub)
      [0, 0.24].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx === 0 ? freq * 1.4 : freq * 1.18, t + offset);
        osc.frequency.exponentialRampToValueAtTime(30, t + offset + 0.16);
        g.gain.setValueAtTime(0.0001, t + offset);
        g.gain.linearRampToValueAtTime(vol * (idx === 0 ? 1.15 : 0.72), t + offset + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.22);
        osc.connect(g);
        g.connect(nodes.masterGain);
        osc.start(t + offset);
        osc.stop(t + offset + 0.24);
      });
      return;
    }
    case 'dmt_carrier': {
      // Rising hypnotic hyperspace harmonic sweep
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, t + 0.65);
      osc2.frequency.setValueAtTime(freq * 2.01, t);
      osc2.frequency.exponentialRampToValueAtTime(freq * 1.25, t + 0.65);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * 0.72, t + 0.09);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
      osc.connect(g);
      osc2.connect(g);
      g.connect(nodes.masterGain);
      g.connect(nodes.echoDelay);
      osc.start(t);
      osc2.start(t);
      osc.stop(t + 0.9);
      osc2.stop(t + 0.9);
      return;
    }
    case 'wood_marimba': {
      // Warm organic hollow wooden plink
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 1.04, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.08);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * 0.85, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
      osc.connect(g);
      g.connect(nodes.masterGain);
      g.connect(nodes.echoDelay);
      osc.start(t);
      osc.stop(t + 0.66);
      return;
    }
    case 'sea_harp': {
      // Gentle two-note shimmering arpeggio
      [1, 1.25].forEach((ratio, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq * ratio, t + idx * 0.14);
        g.gain.setValueAtTime(0.0001, t + idx * 0.14);
        g.gain.linearRampToValueAtTime(vol * 0.68, t + idx * 0.14 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + idx * 0.14 + 1.35);
        osc.connect(g);
        g.connect(nodes.masterGain);
        g.connect(nodes.echoDelay);
        osc.start(t + idx * 0.14);
        osc.stop(t + idx * 0.14 + 1.4);
      });
      return;
    }
    case 'clock_tick': {
      // Sharp eerie resonant tick echoing into slow motion
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, t + 0.055);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * 0.6, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(g);
      g.connect(nodes.masterGain);
      g.connect(nodes.echoDelay);
      osc.start(t);
      osc.stop(t + 0.12);
      return;
    }
    case 'spark_tick':
    case 'radio_crackle': {
      // Brief metallic/electric snap
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = sig.accentKind === 'radio_crackle' ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.55, t + 0.045);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * 0.36, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      osc.connect(g);
      g.connect(nodes.masterGain);
      if (sig.accentKind === 'radio_crackle') g.connect(nodes.echoDelay);
      osc.start(t);
      osc.stop(t + 0.08);
      return;
    }
    case 'vortex_whoosh': {
      // Swirling low-to-mid dizzy pitch swoop
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.7, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.9, t + 0.42);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.6, t + 0.95);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * 0.78, t + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
      osc.connect(g);
      g.connect(nodes.masterGain);
      g.connect(nodes.echoDelay);
      osc.start(t);
      osc.stop(t + 1.05);
      return;
    }
    case 'glass_ping':
    case 'warm_bloom':
    case 'crystal_bell':
    default: {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = sig.accentKind === 'warm_bloom' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(
        freq * (sig.accentKind === 'crystal_bell' ? 1.008 : 1.003),
        t + 1.25
      );
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * (sig.accentKind === 'glass_ping' ? 0.55 : 0.72), t + 0.045);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.45);
      osc.connect(g);
      g.connect(nodes.masterGain);
      g.connect(nodes.echoDelay);
      osc.start(t);
      osc.stop(t + 1.5);
      return;
    }
  }
}

function applySoundscape(
  profile: PsychoactiveAudioProfile,
  channelGain: number,
  nowSec: number
): void {
  const effectiveMaster = profile.active && channelGain > 0.005 ? channelGain * profile.soundscapeGain : 0;
  if (effectiveMaster <= 0.004) {
    if (soundscapeNodes && soundscapeNodes.ctx.state !== 'closed') {
      soundscapeNodes.masterGain.gain.setTargetAtTime(0, soundscapeNodes.ctx.currentTime, 0.14);
    }
    return;
  }

  const nodes = ensureSoundscapeNodes();
  if (!nodes) return;
  const ctx = nodes.ctx;
  const t = ctx.currentTime;

  nodes.masterGain.gain.setTargetAtTime(effectiveMaster * 0.36, t, 0.18);

  const sig = profile.activeSubstanceId
    ? SUBSTANCE_AUDIO_SIGNATURES[profile.activeSubstanceId]
    : SUBSTANCE_AUDIO_SIGNATURES.lsd;

  const swell = 0.5 + 0.5 * Math.sin(nowSec * 0.32);
  const pulse =
    sig.pulseRateHz > 0
      ? 1 - sig.pulseDepth * 0.35 + sig.pulseDepth * 0.35 * Math.sin(nowSec * sig.pulseRateHz * Math.PI * 2)
      : 1;

  // Apply each substance's distinct oscillator waveforms & harmonic chord voicing
  if (nodes.padOscA.type !== sig.waveforms[0]) nodes.padOscA.type = sig.waveforms[0];
  if (nodes.padOscB.type !== sig.waveforms[1]) nodes.padOscB.type = sig.waveforms[1];
  if (nodes.padOscC.type !== sig.waveforms[2]) nodes.padOscC.type = sig.waveforms[2];
  if (nodes.subOsc.type !== sig.subWaveform) nodes.subOsc.type = sig.subWaveform;

  // Blend subtle brightness lift when visiting sunlit pink paradise worlds
  const paradiseLift =
    profile.soundscapeKind === 'paradise_mountains'
      ? 1.12
      : profile.soundscapeKind === 'paradise_forest'
        ? 1.06
        : profile.soundscapeKind === 'paradise_sea'
          ? 1.0
          : 1.0;

  const padFreqs: [number, number, number] = [
    sig.chordHz[0] * paradiseLift,
    sig.chordHz[1] * paradiseLift,
    sig.chordHz[2] * paradiseLift,
  ];
  const padLevel = sig.padLevel * (profile.activePhase === 'comedown' ? 0.65 : 1.0);
  const noiseBoost =
    profile.soundscapeKind === 'paradise_sea'
      ? 0.12 * Math.pow(swell, 1.35)
      : profile.soundscapeKind === 'paradise_mountains'
        ? 0.06 * swell
        : 0;
  const noiseLevel = Math.min(0.28, sig.noiseLevel + noiseBoost);
  const noiseFreq = Math.max(90, sig.noiseCenterHz + sig.noiseModHz * (swell - 0.35));
  const padFilterHz = Math.max(240, sig.padFilterHz * (0.85 + 0.32 * swell));
  const subLevel = sig.subLevel * pulse;
  const detune = (profile.detuneCents * 0.55 + sig.detuneBiasCents * 0.45) * Math.sin(nowSec * 0.42);

  nodes.padOscA.frequency.setTargetAtTime(padFreqs[0], t, 0.25);
  nodes.padOscB.frequency.setTargetAtTime(padFreqs[1], t, 0.25);
  nodes.padOscC.frequency.setTargetAtTime(padFreqs[2], t, 0.25);
  nodes.padOscB.detune.setTargetAtTime(detune, t, 0.25);
  nodes.padOscC.detune.setTargetAtTime(-detune * 0.85, t, 0.25);
  nodes.padFilter.frequency.setTargetAtTime(padFilterHz, t, 0.2);
  nodes.padFilter.Q.setTargetAtTime(sig.padQ, t, 0.2);
  nodes.padGain.gain.setTargetAtTime(padLevel, t, 0.25);
  nodes.lfo.frequency.setTargetAtTime(sig.lfoRateHz, t, 0.2);
  nodes.lfoGain.gain.setTargetAtTime(sig.lfoDepthHz, t, 0.2);
  nodes.noiseFilter.frequency.setTargetAtTime(noiseFreq, t, 0.2);
  nodes.noiseFilter.Q.setTargetAtTime(sig.noiseQ, t, 0.2);
  nodes.noiseGain.gain.setTargetAtTime(noiseLevel, t, 0.2);
  nodes.subOsc.frequency.setTargetAtTime(sig.subFreqHz, t, 0.2);
  nodes.subGain.gain.setTargetAtTime(subLevel, t, 0.14);
  nodes.echoWet.gain.setTargetAtTime(sig.echoWet, t, 0.25);
  nodes.echoDelay.delayTime.setTargetAtTime(clamp(profile.delayTimeSec, 0.08, 0.65), t, 0.25);

  maybeTriggerSubstanceAccentSfx(nodes, sig, effectiveMaster);
}

// ============================================================================
// SHARED LIVE STATE & SUBSCRIPTIONS
// ============================================================================

let currentProfile: PsychoactiveAudioProfile = SOBER_PROFILE;
let lastStateNotifyMs = 0;
let previewTimerId: ReturnType<typeof setTimeout> | null = null;
let previewActive = false;
const stateListeners = new Set<(state: PsychoactiveAudioStateSnapshot) => void>();

function buildSnapshot(): PsychoactiveAudioStateSnapshot {
  const effectiveFilterIntensity = getPsychedelicFilterIntensity();
  const chGain = getAudioChannelGain('psychedelic');
  return {
    profile: currentProfile,
    effectiveFilterIntensity,
    effectiveSoundscapeGain: currentProfile.active ? chGain * currentProfile.soundscapeGain : 0,
    previewActive,
    updatedAtMs: Date.now(),
  };
}

function notifyListeners(force = false): void {
  const now = Date.now();
  if (!force && now - lastStateNotifyMs < 180) return;
  lastStateNotifyMs = now;
  const snap = buildSnapshot();
  stateListeners.forEach((cb) => {
    try {
      cb(snap);
    } catch {
      // ignore listener errors
    }
  });
}

function applyAllActiveAudio(nowSec: number): void {
  const filterIntensity = getPsychedelicFilterIntensity();
  const psyGain = getAudioChannelGain('psychedelic');
  activeFilterChains.forEach((chain) => {
    applyProfileToChain(chain, currentProfile, filterIntensity);
  });
  applySoundscape(currentProfile, psyGain, nowSec);
}

subscribeAudioVolumeSettings(() => {
  applyAllActiveAudio(performance.now() / 1000);
  notifyListeners(true);
});

export function getPsychoactiveAudioState(): PsychoactiveAudioStateSnapshot {
  return buildSnapshot();
}

export function subscribePsychoactiveAudioState(
  listener: (state: PsychoactiveAudioStateSnapshot) => void
): () => void {
  stateListeners.add(listener);
  return () => {
    stateListeners.delete(listener);
  };
}

export function updatePsychedelicAudioState(
  fx: ComputedPsychoactiveSceneFx,
  nowSec: number
): void {
  if (previewActive) return;
  const prevId = `${currentProfile.active}:${currentProfile.soundscapeKind}:${currentProfile.activeSubstanceId}:${currentProfile.activeLabelPL}`;
  currentProfile = computePsychoactiveAudioProfile(fx, nowSec);
  const nextId = `${currentProfile.active}:${currentProfile.soundscapeKind}:${currentProfile.activeSubstanceId}:${currentProfile.activeLabelPL}`;
  applyAllActiveAudio(nowSec);
  notifyListeners(prevId !== nextId);
}

export function clearPsychedelicAudioState(): void {
  if (previewActive) return;
  const wasActive = currentProfile.active;
  currentProfile = SOBER_PROFILE;
  applyAllActiveAudio(0);
  if (wasActive) notifyListeners(true);
}

let prePreviewProfile: PsychoactiveAudioProfile = SOBER_PROFILE;

/**
 * Plays a short 3.2s preview of the psychedelic soundscape & filter sweep
 * directly from the Audio Mixer panel (useful while sober to tune volume).
 */
export function triggerPsychedelicAudioPreview(): void {
  if (previewTimerId) {
    clearTimeout(previewTimerId);
    previewTimerId = null;
  }
  if (!previewActive) {
    prePreviewProfile = currentProfile;
  }
  const baseProfile = prePreviewProfile.active
    ? prePreviewProfile
    : {
        ...SOBER_PROFILE,
        active: true,
        soundscapeKind: 'paradise_mountains' as PsychoactiveSoundscapeKind,
        soundscapeGain: 0.72,
        lowpassHz: 7600,
        highpassHz: 50,
        resonanceQ: 2.2,
        phaserRateHz: 0.32,
        phaserDepthHz: 720,
        delayWet: 0.3,
        delayTimeSec: 0.38,
        delayFeedback: 0.42,
        detuneCents: 12,
        activeSubstanceId: 'lsd' as PsychoactiveId,
        activeLabelPL: 'Podgląd: różowe góry',
        soundSignatureLabelPL: SUBSTANCE_AUDIO_SIGNATURES.lsd.labelPL,
        activeFilterSummaryPL: 'LP 7.6 kHz • Echo 380ms • Phaser',
        accentHex: '#f472b6',
        strength: 0.85,
      };
  previewActive = true;
  currentProfile = baseProfile;
  applyAllActiveAudio(performance.now() / 1000);
  notifyListeners(true);

  previewTimerId = setTimeout(() => {
    previewActive = false;
    previewTimerId = null;
    currentProfile = prePreviewProfile.active ? prePreviewProfile : SOBER_PROFILE;
    applyAllActiveAudio(performance.now() / 1000);
    notifyListeners(true);
  }, 3200);
}
