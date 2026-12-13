import { gameAudio } from './audio';
import type { OwnedCar } from './cars';

export type EngineSoundProfileId =
  | 'ev'
  | 'truck_diesel'
  | 'diesel'
  | 'v8_supercar'
  | 'sport_turbo'
  | 'classic_i4';

export interface EngineAudioFrameInput {
  car: OwnedCar;
  engineRunning: boolean;
  speedKmh: number;
  rpm: number;
  maxRpm: number;
  gearbox: 'P' | 'R' | 'N' | 'D' | 'S';
  gearNum: number;
  throttle: number; // 0..1
  braking: boolean;
  driveStyle: 'eco' | 'normal' | 'sport';
  hasDriveModes: boolean;
  exhaustFlapsOpen: boolean;
  inCockpit: boolean;
  radioActive?: boolean;
}

interface EngineProfileTuning {
  id: EngineSoundProfileId;
  cylinders: number;
  baseHzMin: number;
  baseHzMax: number;
  subMix: number;
  harmRatio: number;
  harmMix: number;
  noiseMix: number;
  turboMix: number;
  filterBaseHz: number;
  filterSpanHz: number;
  driveShaperAmount: number;
  masterLevel: number;
}

const PROFILE_TUNINGS: Record<EngineSoundProfileId, EngineProfileTuning> = {
  ev: {
    id: 'ev',
    cylinders: 2,
    baseHzMin: 82,
    baseHzMax: 520,
    subMix: 0.14,
    harmRatio: 2.0,
    harmMix: 0.28,
    noiseMix: 0.16,
    turboMix: 0.0,
    filterBaseHz: 420,
    filterSpanHz: 1850,
    driveShaperAmount: 0.05,
    masterLevel: 0.14,
  },
  truck_diesel: {
    id: 'truck_diesel',
    cylinders: 6,
    baseHzMin: 26,
    baseHzMax: 138,
    subMix: 0.72,
    harmRatio: 1.5,
    harmMix: 0.34,
    noiseMix: 0.42,
    turboMix: 0.32,
    filterBaseHz: 210,
    filterSpanHz: 560,
    driveShaperAmount: 0.42,
    masterLevel: 0.24,
  },
  diesel: {
    id: 'diesel',
    cylinders: 4,
    baseHzMin: 32,
    baseHzMax: 172,
    subMix: 0.62,
    harmRatio: 1.5,
    harmMix: 0.28,
    noiseMix: 0.34,
    turboMix: 0.22,
    filterBaseHz: 240,
    filterSpanHz: 680,
    driveShaperAmount: 0.36,
    masterLevel: 0.21,
  },
  v8_supercar: {
    id: 'v8_supercar',
    cylinders: 8,
    baseHzMin: 44,
    baseHzMax: 350,
    subMix: 0.56,
    harmRatio: 1.5,
    harmMix: 0.54,
    noiseMix: 0.26,
    turboMix: 0.12,
    filterBaseHz: 380,
    filterSpanHz: 1950,
    driveShaperAmount: 0.58,
    masterLevel: 0.24,
  },
  sport_turbo: {
    id: 'sport_turbo',
    cylinders: 4,
    baseHzMin: 38,
    baseHzMax: 270,
    subMix: 0.52,
    harmRatio: 2.0,
    harmMix: 0.44,
    noiseMix: 0.24,
    turboMix: 0.28,
    filterBaseHz: 320,
    filterSpanHz: 1480,
    driveShaperAmount: 0.46,
    masterLevel: 0.22,
  },
  classic_i4: {
    id: 'classic_i4',
    cylinders: 4,
    baseHzMin: 34,
    baseHzMax: 215,
    subMix: 0.48,
    harmRatio: 2.0,
    harmMix: 0.28,
    noiseMix: 0.26,
    turboMix: 0.0,
    filterBaseHz: 260,
    filterSpanHz: 880,
    driveShaperAmount: 0.28,
    masterLevel: 0.19,
  },
};

export function resolveEngineSoundProfile(car: OwnedCar): EngineSoundProfileId {
  const fuel = (car.fuelType || car.config?.fuelType || '').toLowerCase();
  const brand = (car.config?.brand || '').toLowerCase();
  const model = (car.config?.modelName || '').toLowerCase();
  const engineLbl = (car.config?.engineLabel || '').toLowerCase();
  const hp = car.config?.hp || 110;
  const body = car.config?.bodyType;

  if (fuel === 'elektryczny' || engineLbl.includes('ev') || engineLbl.includes('elektryczn')) {
    return 'ev';
  }
  if (car.isTruckCatC || car.config?.isTruckCatC) {
    return 'truck_diesel';
  }
  if (
    fuel === 'diesel' ||
    engineLbl.includes('tdi') ||
    engineLbl.includes('cdi') ||
    engineLbl.includes('dci') ||
    engineLbl.includes('hdi') ||
    engineLbl.includes('jtd')
  ) {
    return 'diesel';
  }
  if (
    brand.includes('ferrari') ||
    brand.includes('lamborghini') ||
    brand.includes('maserati') ||
    brand.includes('porsche') ||
    body === 'supercar' ||
    engineLbl.includes('v8') ||
    engineLbl.includes('v10') ||
    engineLbl.includes('v12') ||
    hp >= 390
  ) {
    return 'v8_supercar';
  }
  if (
    hp >= 210 ||
    (car.config?.trimLevel ?? 0) >= 2 ||
    (car.config?.chipTuningStage ?? 0) > 0 ||
    (car.config?.exhaustStyle && car.config.exhaustStyle !== 'stock') ||
    model.includes('gti') ||
    model.includes('amg') ||
    model.includes('rs') ||
    model.includes('gr ')
  ) {
    return 'sport_turbo';
  }
  return 'classic_i4';
}

function makeWarmSaturationCurve(amount = 0.4): Float32Array<ArrayBuffer> {
  const n = 512;
  const buffer = new ArrayBuffer(n * 4);
  const curve = new Float32Array(buffer);
  const k = 1 + amount * 8;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    // Slight asymmetry produces even + odd engine harmonics
    curve[i] = Math.tanh((x + 0.08 * amount * x * x) * k);
  }
  return curve;
}

class CarEngineAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private shaper: WaveShaperNode | null = null;

  private mainOsc: OscillatorNode | null = null;
  private mainGain: GainNode | null = null;
  private subOsc: OscillatorNode | null = null;
  private subGain: GainNode | null = null;
  private harmOsc: OscillatorNode | null = null;
  private harmGain: GainNode | null = null;

  private turboOsc: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;

  private noiseSrc: AudioBufferSourceNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;

  private roadNoiseSrc: AudioBufferSourceNode | null = null;
  private roadNoiseFilter: BiquadFilterNode | null = null;
  private roadNoiseGain: GainNode | null = null;

  private isInitialized = false;
  private userMuted = false;
  private activeCarId: string | null = null;
  private activeProfileId: EngineSoundProfileId = 'classic_i4';

  private lastGearNum = 1;
  private lastGearbox: string = 'D';
  private prevThrottle = 0;
  private lastPopTimeMs = 0;
  private lastUpshiftTimeMs = 0;
  private lastEngineRunning = false;
  private activeFadeTimeout: number | null = null;

  public isMuted(): boolean {
    return this.userMuted;
  }

  public setMuted(muted: boolean): void {
    this.userMuted = muted;
    if (muted) {
      this.silenceNow();
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.userMuted);
    return this.userMuted;
  }

  private ensureGraph(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return false;

      if (!this.ctx) {
        this.ctx = new Ctx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.isInitialized) return true;

      const ctx = this.ctx;
      const now = ctx.currentTime;

      this.masterGain = ctx.createGain();
      this.masterGain.gain.setValueAtTime(0, now);

      this.masterFilter = ctx.createBiquadFilter();
      this.masterFilter.type = 'lowpass';
      this.masterFilter.frequency.setValueAtTime(520, now);
      this.masterFilter.Q.setValueAtTime(1.2, now);

      this.shaper = ctx.createWaveShaper();
      this.shaper.curve = makeWarmSaturationCurve(0.35);
      this.shaper.oversample = '2x';

      this.shaper.connect(this.masterFilter);
      this.masterFilter.connect(this.masterGain);
      this.masterGain.connect(ctx.destination);

      // 1. Crankshaft primary oscillator
      this.mainOsc = ctx.createOscillator();
      this.mainOsc.type = 'sawtooth';
      this.mainOsc.frequency.setValueAtTime(60, now);
      this.mainGain = ctx.createGain();
      this.mainGain.gain.setValueAtTime(0.45, now);
      this.mainOsc.connect(this.mainGain);
      this.mainGain.connect(this.shaper);
      this.mainOsc.start(now);

      // 2. Sub-bass exhaust resonance
      this.subOsc = ctx.createOscillator();
      this.subOsc.type = 'triangle';
      this.subOsc.frequency.setValueAtTime(30, now);
      this.subGain = ctx.createGain();
      this.subGain.gain.setValueAtTime(0.5, now);
      this.subOsc.connect(this.subGain);
      this.subGain.connect(this.shaper);
      this.subOsc.start(now);

      // 3. Harmonic cylinder bark
      this.harmOsc = ctx.createOscillator();
      this.harmOsc.type = 'sawtooth';
      this.harmOsc.frequency.setValueAtTime(120, now);
      this.harmGain = ctx.createGain();
      this.harmGain.gain.setValueAtTime(0.25, now);
      this.harmOsc.connect(this.harmGain);
      this.harmGain.connect(this.shaper);
      this.harmOsc.start(now);

      // 4. Turbo / EV whine oscillator (bypasses waveshaper so it stays clean)
      this.turboOsc = ctx.createOscillator();
      this.turboOsc.type = 'sine';
      this.turboOsc.frequency.setValueAtTime(800, now);
      this.turboGain = ctx.createGain();
      this.turboGain.gain.setValueAtTime(0, now);
      this.turboOsc.connect(this.turboGain);
      this.turboGain.connect(this.masterGain);
      this.turboOsc.start(now);

      // 5. Looping pink/brown noise buffer for intake air & road/tire wind
      const noiseLen = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < noiseLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.14) * 0.6));
      }

      this.noiseSrc = ctx.createBufferSource();
      this.noiseSrc.buffer = noiseBuf;
      this.noiseSrc.loop = true;
      this.noiseFilter = ctx.createBiquadFilter();
      this.noiseFilter.type = 'bandpass';
      this.noiseFilter.frequency.setValueAtTime(340, now);
      this.noiseFilter.Q.setValueAtTime(1.4, now);
      this.noiseGain = ctx.createGain();
      this.noiseGain.gain.setValueAtTime(0.15, now);
      this.noiseSrc.connect(this.noiseFilter);
      this.noiseFilter.connect(this.noiseGain);
      this.noiseGain.connect(this.shaper);
      this.noiseSrc.start(now);

      // 6. Subtle road/wind noise at high speed (cockpit immersion)
      this.roadNoiseSrc = ctx.createBufferSource();
      this.roadNoiseSrc.buffer = noiseBuf;
      this.roadNoiseSrc.loop = true;
      this.roadNoiseFilter = ctx.createBiquadFilter();
      this.roadNoiseFilter.type = 'lowpass';
      this.roadNoiseFilter.frequency.setValueAtTime(360, now);
      this.roadNoiseGain = ctx.createGain();
      this.roadNoiseGain.gain.setValueAtTime(0, now);
      this.roadNoiseSrc.connect(this.roadNoiseFilter);
      this.roadNoiseFilter.connect(this.roadNoiseGain);
      this.roadNoiseGain.connect(this.masterGain);
      this.roadNoiseSrc.start(now);

      this.isInitialized = true;
      return true;
    } catch {
      return false;
    }
  }

  public unlockFromGesture(): void {
    this.ensureGraph();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public triggerStarterCrank(car?: OwnedCar): void {
    if (this.userMuted || gameAudio.getIsMuted()) return;
    if (!this.ensureGraph() || !this.ctx || !this.masterGain) return;
    const profileId = car ? resolveEngineSoundProfile(car) : this.activeProfileId;
    if (profileId === 'ev') {
      // Gentle EV power-on chime
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.18);
        g.gain.setValueAtTime(0.05, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.25);
      } catch {
        // ignore
      }
      return;
    }
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const isDiesel = profileId === 'diesel' || profileId === 'truck_diesel';
      const pulses = isDiesel ? 4 : 3;
      for (let i = 0; i < pulses; i++) {
        const t = now + i * 0.085;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(isDiesel ? 58 : 74, t);
        osc.frequency.linearRampToValueAtTime(isDiesel ? 78 : 96, t + 0.06);
        g.gain.setValueAtTime(0.055, t);
        g.gain.exponentialRampToValueAtTime(0.004, t + 0.075);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.08);
      }
    } catch {
      // ignore
    }
  }

  private playUpshiftBrap(sporty: boolean, flapsOpen: boolean): void {
    if (this.userMuted || gameAudio.getIsMuted()) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(sporty || flapsOpen ? 165 : 115, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.075);
      g.gain.setValueAtTime(sporty || flapsOpen ? 0.08 : 0.035, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.085);
    } catch {
      // ignore
    }
  }

  private playOverrunCrackle(intensity = 1): void {
    if (this.userMuted || gameAudio.getIsMuted()) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const count = intensity > 1.15 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        const delay = i * (0.065 + Math.random() * 0.045);
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(155 + Math.random() * 85, now + delay);
        osc.frequency.exponentialRampToValueAtTime(36, now + delay + 0.06);
        g.gain.setValueAtTime(0.075 * Math.min(1.3, intensity), now + delay);
        g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.068);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + 0.075);
      }
    } catch {
      // ignore
    }
  }

  public update(input: EngineAudioFrameInput): void {
    const globalMuted = gameAudio.getIsMuted();
    if (this.userMuted || globalMuted) {
      this.silenceNow();
      return;
    }
    if (!this.ensureGraph() || !this.ctx) return;

    const ctx = this.ctx;
    if (ctx.state !== 'running') {
      ctx.resume().catch(() => {});
      return;
    }

    if (this.activeFadeTimeout !== null) {
      window.clearTimeout(this.activeFadeTimeout);
      this.activeFadeTimeout = null;
    }

    const profileId = resolveEngineSoundProfile(input.car);
    if (this.activeCarId !== input.car.id || this.activeProfileId !== profileId) {
      this.activeCarId = input.car.id;
      this.activeProfileId = profileId;
      this.lastGearNum = input.gearNum;
      this.lastGearbox = input.gearbox;
      if (this.shaper) {
        this.shaper.curve = makeWarmSaturationCurve(PROFILE_TUNINGS[profileId].driveShaperAmount);
      }
    }

    const tuning = PROFILE_TUNINGS[profileId];
    const now = ctx.currentTime;
    const nowMs = performance.now();

    if (!input.engineRunning) {
      this.lastEngineRunning = false;
      this.silenceNow();
      return;
    }

    if (!this.lastEngineRunning) {
      this.lastEngineRunning = true;
      this.triggerStarterCrank(input.car);
    }

    const effectiveMode: 'eco' | 'normal' | 'sport' =
      input.gearbox === 'S'
        ? 'sport'
        : input.hasDriveModes
          ? input.driveStyle
          : 'normal';

    const isSport = effectiveMode === 'sport';
    const isEco = effectiveMode === 'eco';
    const flapsOpen = input.exhaustFlapsOpen && input.hasDriveModes;

    const maxRpm = Math.max(4000, input.maxRpm || 7000);
    const rpmClamped = Math.max(0, Math.min(maxRpm * 1.05, input.rpm));
    const rpmRatio = Math.max(0, Math.min(1, rpmClamped / maxRpm));
    const throttle = Math.max(0, Math.min(1, input.throttle));

    // Detect upshift while accelerating for crisp DSG / exhaust shift brap
    if (
      input.gearbox === this.lastGearbox &&
      (input.gearbox === 'D' || input.gearbox === 'S') &&
      input.gearNum > this.lastGearNum &&
      throttle > 0.2 &&
      nowMs - this.lastUpshiftTimeMs > 280 &&
      profileId !== 'ev'
    ) {
      this.lastUpshiftTimeMs = nowMs;
      this.playUpshiftBrap(isSport, flapsOpen);
    }
    this.lastGearNum = input.gearNum;
    this.lastGearbox = input.gearbox;

    // Detect high-RPM throttle lift-off for overrun pops & bangs
    if (
      profileId !== 'ev' &&
      this.prevThrottle > 0.35 &&
      throttle <= 0.05 &&
      rpmRatio > 0.54 &&
      (isSport || flapsOpen) &&
      nowMs - this.lastPopTimeMs > 440
    ) {
      this.lastPopTimeMs = nowMs;
      this.playOverrunCrackle(flapsOpen ? 1.25 : 0.9);
    }
    this.prevThrottle = throttle;

    // Compute firing fundamental frequency from RPM + EV speed ratio
    const speedRatio = Math.min(1, Math.abs(input.speedKmh) / 240);
    let mainHz: number;
    if (profileId === 'ev') {
      mainHz =
        tuning.baseHzMin +
        (speedRatio * 0.72 + rpmRatio * 0.28) * (tuning.baseHzMax - tuning.baseHzMin);
    } else {
      const modePitchBoost = isSport ? 1.06 : isEco ? 0.94 : 1.0;
      mainHz =
        (tuning.baseHzMin + Math.pow(rpmRatio, 0.92) * (tuning.baseHzMax - tuning.baseHzMin)) *
        modePitchBoost;
    }

    const smoothTc = 0.038;
    if (this.mainOsc && this.subOsc && this.harmOsc) {
      this.mainOsc.type = profileId === 'ev' ? 'sine' : 'sawtooth';
      this.mainOsc.frequency.setTargetAtTime(Math.max(22, mainHz), now, smoothTc);

      this.subOsc.frequency.setTargetAtTime(Math.max(18, mainHz * 0.5), now, smoothTc);
      this.harmOsc.type = profileId === 'ev' ? 'triangle' : 'sawtooth';
      this.harmOsc.frequency.setTargetAtTime(
        Math.max(30, mainHz * tuning.harmRatio),
        now,
        smoothTc
      );
    }

    // Harmonic & load balance
    const loadBoost = 1 + throttle * 0.48;
    const modeGainMult = isSport ? 1.28 : isEco ? 0.72 : 1.0;
    const flapMult = flapsOpen ? 1.25 : 1.0;
    const cockpitMult = input.inCockpit ? 1.16 : 0.86;
    const radioDuck = input.radioActive ? 0.78 : 1.0;

    // Subtle wear roughness on older / damaged engines
    const techCondition = Math.max(20, Math.min(100, input.car.techPct ?? 100));
    const wearNoiseBoost = techCondition < 60 ? 1 + (60 - techCondition) / 100 : 1;

    if (this.mainGain && this.subGain && this.harmGain && this.noiseGain) {
      this.mainGain.gain.setTargetAtTime(0.46 * loadBoost, now, smoothTc);
      this.subGain.gain.setTargetAtTime(
        tuning.subMix * (flapsOpen || isSport ? 1.24 : 1.0) * (1 + throttle * 0.25),
        now,
        smoothTc
      );
      this.harmGain.gain.setTargetAtTime(
        tuning.harmMix * (isSport ? 1.35 : isEco ? 0.65 : 1.0) * (0.75 + throttle * 0.5),
        now,
        smoothTc
      );
      this.noiseGain.gain.setTargetAtTime(
        tuning.noiseMix * wearNoiseBoost * (0.55 + throttle * 0.7 + rpmRatio * 0.35),
        now,
        smoothTc
      );
    }

    if (this.noiseFilter) {
      this.noiseFilter.frequency.setTargetAtTime(
        220 + rpmRatio * 1100 + throttle * 450,
        now,
        smoothTc
      );
    }

    // Turbocharger spool whistle under load
    if (this.turboOsc && this.turboGain) {
      const turboSpool =
        tuning.turboMix > 0 ? Math.max(0, (rpmRatio - 0.22) * (0.35 + throttle * 0.9)) : 0;
      const turboHz = 780 + rpmRatio * 2400 + throttle * 550;
      this.turboOsc.frequency.setTargetAtTime(turboHz, now, 0.06);
      this.turboGain.gain.setTargetAtTime(
        tuning.turboMix * turboSpool * (isSport ? 1.25 : 0.95) * 0.11,
        now,
        0.06
      );
    }

    // Road & aerodynamic wind rush scaled by speedometer km/h
    if (this.roadNoiseFilter && this.roadNoiseGain) {
      const windLevel = Math.max(0, (Math.abs(input.speedKmh) - 25) / 180);
      this.roadNoiseFilter.frequency.setTargetAtTime(240 + windLevel * 920, now, 0.08);
      this.roadNoiseGain.gain.setTargetAtTime(
        Math.min(0.24, windLevel * (input.inCockpit ? 0.22 : 0.1)),
        now,
        0.08
      );
    }

    // Master low-pass cutoff shapes Eco/Comfort vs Sport/Open-Flaps vs Cockpit acoustic warmth
    if (this.masterFilter) {
      const modeFilterMult = isSport ? 1.48 : isEco ? 0.66 : 1.0;
      const flapFilterMult = flapsOpen ? 1.32 : 1.0;
      const cockpitWarmth = input.inCockpit ? 0.94 : 0.85;
      const cutoffHz =
        (tuning.filterBaseHz +
          (rpmRatio * 0.72 + throttle * 0.28) * tuning.filterSpanHz) *
        modeFilterMult *
        flapFilterMult *
        cockpitWarmth;
      this.masterFilter.frequency.setTargetAtTime(
        Math.max(160, Math.min(4800, cutoffHz)),
        now,
        smoothTc
      );
      this.masterFilter.Q.setTargetAtTime(
        isSport || flapsOpen ? 2.1 : input.inCockpit ? 1.4 : 1.0,
        now,
        0.05
      );
    }

    // Master engine output gain
    if (this.masterGain) {
      const idlePresence = profileId === 'ev' && Math.abs(input.speedKmh) < 1.5 ? 0.08 : 1;
      const targetMaster =
        tuning.masterLevel *
        modeGainMult *
        flapMult *
        cockpitMult *
        radioDuck *
        idlePresence *
        (0.45 + rpmRatio * 0.4 + throttle * 0.35);
      this.masterGain.gain.setTargetAtTime(
        Math.max(0, Math.min(0.38, targetMaster)),
        now,
        0.04
      );
    }
  }

  public silenceNow(): void {
    this.lastEngineRunning = false;
    this.prevThrottle = 0;
    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.035);
      } catch {
        // ignore
      }
    }
  }

  public stop(): void {
    this.silenceNow();
    this.activeCarId = null;
  }
}

export const carEngineAudio = new CarEngineAudioEngine();
