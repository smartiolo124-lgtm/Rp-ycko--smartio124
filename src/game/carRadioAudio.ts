export type RadioStationId = 'off' | 'rap' | 'hits' | 'techno' | 'lofi' | 'rock';

export interface RadioStationSpec {
  id: RadioStationId;
  emoji: string;
  label: string;
  freq: string;
  bpm: number;
  tracks: string[];
}

export const RADIO_STATIONS: RadioStationSpec[] = [
  {
    id: 'rap',
    emoji: '🎤',
    label: 'Polski Rap',
    freq: '94.8 FM',
    bpm: 92,
    tracks: ['Nocna Trasa (2026)', 'Bloki i Asfalt', 'Młody Hustler PL'],
  },
  {
    id: 'hits',
    emoji: '📻',
    label: 'Radio Hits',
    freq: '98.4 FM',
    bpm: 118,
    tracks: ['Światła Miasta', 'Złota Autostrada', 'Weekendowy Puls'],
  },
  {
    id: 'techno',
    emoji: '🎧',
    label: 'Klubowe / Techno',
    freq: '101.2 FM',
    bpm: 132,
    tracks: ['Neon Autobahn 132', 'Bassline Warszawa', 'Subwoofer Night'],
  },
  {
    id: 'lofi',
    emoji: '🌙',
    label: 'Chill / Lo-Fi',
    freq: '104.5 FM',
    bpm: 78,
    tracks: ['Deszcz na Szybie', 'Nocny Przystanek', 'Spokojne Światła'],
  },
  {
    id: 'rock',
    emoji: '🎸',
    label: 'Rock',
    freq: '106.9 FM',
    bpm: 124,
    tracks: ['Asfalt i Benzyna', 'Stary Mustang', 'Ostatni Zakręt'],
  },
  {
    id: 'off',
    emoji: '🔇',
    label: 'Wyłączone',
    freq: '---',
    bpm: 0,
    tracks: ['Cisza w kabinie'],
  },
];

import {
  getAudioChannelGain,
  getAudioVolumeSettings,
  subscribeAudioVolumeSettings,
} from './audioSettings';
import { createPsyFilterInsert } from './psychoactiveAudio';

class CarRadioAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private station: RadioStationId = 'off';
  private trackIdx = 0;
  private volume = 0.55; // 0..1
  private playing = false;
  private step = 0;

  constructor() {
    subscribeAudioVolumeSettings(() => {
      if (this.masterGain && this.ctx) {
        const effective = this.playing ? getAudioChannelGain('radio') : 0;
        try {
          this.masterGain.gain.setTargetAtTime(effective * 0.28, this.ctx.currentTime, 0.03);
        } catch {
          // ignore
        }
      }
    });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      if (!this.ctx) {
        this.ctx = new Ctx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume * getAudioChannelGain('master') * 0.28;
        const psyRadioIn = createPsyFilterInsert(this.ctx, this.ctx.destination);
        this.masterGain.connect(psyRadioIn);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public setState(params: {
    station: RadioStationId;
    trackIdx: number;
    volumePct: number;
    playing: boolean;
  }): void {
    const prevStation = this.station;
    const prevPlaying = this.playing;
    const prevTrack = this.trackIdx;
    const settings = getAudioVolumeSettings();

    this.station = params.station;
    this.trackIdx = params.trackIdx;
    this.volume = Math.max(0, Math.min(1, params.volumePct / 100));
    this.playing =
      params.playing &&
      params.station !== 'off' &&
      params.volumePct > 0 &&
      !settings.masterMuted &&
      !settings.radioMuted;

    const effectiveGain = this.playing ? this.volume * getAudioChannelGain('master') : 0;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(effectiveGain * 0.28, this.ctx.currentTime, 0.03);
    }

    if (!this.playing) {
      this.stopLoop();
      return;
    }

    if (!prevPlaying || prevStation !== this.station || prevTrack !== this.trackIdx) {
      this.startLoop();
    }
  }

  public stopAll(): void {
    this.playing = false;
    this.stopLoop();
    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
      } catch {
        // ignore
      }
    }
  }

  private stopLoop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private startLoop(): void {
    this.stopLoop();
    const spec = RADIO_STATIONS.find((s) => s.id === this.station);
    if (!spec || spec.bpm <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.step = 0;
    const stepMs = Math.round((60 / spec.bpm / 2) * 1000); // eighth notes
    this.tick();
    this.timerId = window.setInterval(() => this.tick(), stepMs);
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    level: number,
    endFreq?: number
  ) {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + durationSec);
      }
      g.gain.setValueAtTime(level, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // ignore audio glitches
    }
  }

  private playHiHat(level: number) {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;
    try {
      const bufSize = Math.floor(ctx.sampleRate * 0.035);
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 6500;
      const g = ctx.createGain();
      g.gain.value = level;
      src.connect(filter);
      filter.connect(g);
      g.connect(master);
      src.start();
    } catch {
      // ignore
    }
  }

  private tick(): void {
    if (!this.playing || this.station === 'off') return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const s = this.step % 16;
    const shift = (this.trackIdx % 3) * 2; // pitch shift per track!
    const mult = Math.pow(2, shift / 12);

    if (this.station === 'rap') {
      // Boom-bap / Trap 808 groove
      if (s === 0 || s === 6 || s === 10) {
        this.playTone(95 * mult, 0.24, 'sine', 0.48, 38);
      }
      if (s === 4 || s === 12) {
        this.playHiHat(0.18);
        this.playTone(185, 0.09, 'triangle', 0.25, 95);
      }
      if (s % 2 === 1 || s === 14) {
        this.playHiHat(0.08);
      }
      const rapNotes = [146.83, 0, 174.61, 0, 164.81, 0, 130.81, 0];
      const n = rapNotes[s % rapNotes.length];
      if (n > 0 && s % 2 === 0) {
        this.playTone(n * mult, 0.22, 'triangle', 0.16);
      }
    } else if (this.station === 'hits') {
      // Pop chords + steady kick
      if (s % 4 === 0) this.playTone(115, 0.14, 'sine', 0.42, 46);
      if (s % 4 === 2) this.playHiHat(0.12);
      const popBass = [130.81, 130.81, 164.81, 164.81, 196.0, 196.0, 174.61, 146.83];
      const b = popBass[Math.floor(s / 2)];
      if (s % 2 === 0) {
        this.playTone(b * mult, 0.19, 'sawtooth', 0.11);
        this.playTone(b * 2 * mult, 0.16, 'sine', 0.12);
      }
    } else if (this.station === 'techno') {
      // Four-on-the-floor 132 BPM club bass
      if (s % 2 === 0) this.playTone(125, 0.15, 'sine', 0.52, 42);
      if (s % 2 === 1) this.playHiHat(0.16);
      const acidNotes = [110, 110, 130.81, 146.83, 110, 164.81, 146.83, 98];
      const a = acidNotes[s % acidNotes.length];
      this.playTone(a * mult, 0.11, 'sawtooth', 0.17);
    } else if (this.station === 'lofi') {
      // Warm Rhodes mellow chord tones
      if (s === 0 || s === 8) this.playTone(85, 0.2, 'sine', 0.26, 42);
      if (s === 4 || s === 12) this.playHiHat(0.06);
      const lofiChords = [
        [220, 261.63, 329.63],
        [196, 246.94, 293.66],
        [174.61, 220, 261.63],
        [164.81, 196, 246.94],
      ];
      if (s % 4 === 0) {
        const ch = lofiChords[Math.floor(s / 4) % lofiChords.length];
        ch.forEach((f) => this.playTone(f * mult, 0.55, 'sine', 0.09));
      }
    } else if (this.station === 'rock') {
      // Driving power-chord rock progression
      if (s === 0 || s === 6 || s === 8) this.playTone(110, 0.14, 'sine', 0.4, 44);
      if (s === 4 || s === 12) {
        this.playHiHat(0.2);
        this.playTone(190, 0.1, 'triangle', 0.22, 85);
      }
      const riffs = [110, 110, 130.81, 146.83, 146.83, 130.81, 98, 110];
      const r = riffs[Math.floor(s / 2)];
      this.playTone(r * mult, 0.14, 'sawtooth', 0.16);
      if (s % 2 === 0) this.playTone(r * 1.5 * mult, 0.13, 'square', 0.08);
    }

    this.step++;
  }
}

export const carRadioAudio = new CarRadioAudioEngine();
