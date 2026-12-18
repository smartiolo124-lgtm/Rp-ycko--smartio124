/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  getAudioChannelGain,
  getAudioVolumeSettings,
  setAudioChannelVolume,
  subscribeAudioVolumeSettings,
  toggleAudioChannelMute,
} from './audioSettings';

// Web Audio API Sound Effects & Ambient Background Music Engine

class GameSoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private currentTrack: 'none' | 'calm' | 'aggressive' = 'none';
  private musicIntervalId: number | null = null;

  constructor() {
    // AudioContext will be initialized on first user gesture
    subscribeAudioVolumeSettings(() => {
      this.applyMixerGains();
    });
  }

  private applyMixerGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const musicLevel = getAudioChannelGain('music') * 0.35;
    const sfxLevel = getAudioChannelGain('sfx');
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(musicLevel, now, 0.025);
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(sfxLevel, now, 0.025);
    }
  }

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (this.ctx && !this.musicGain) {
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = getAudioChannelGain('music') * 0.35;
      this.musicGain.connect(this.ctx.destination);
    }
    if (this.ctx && !this.sfxGain) {
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = getAudioChannelGain('sfx');
      this.sfxGain.connect(this.ctx.destination);
    }
  }

  public setVolume(val: number) {
    const clampedPct = Math.round(Math.max(0, Math.min(1, val)) * 100);
    setAudioChannelVolume('master', clampedPct);
    this.applyMixerGains();
  }

  public toggleMute(): boolean {
    const next = toggleAudioChannelMute('master');
    this.applyMixerGains();
    return next.masterMuted;
  }

  public getIsMuted(): boolean {
    return getAudioVolumeSettings().masterMuted;
  }

  private isSfxBlocked(): boolean {
    return getAudioChannelGain('sfx') <= 0;
  }

  public getCurrentTrack(): 'none' | 'calm' | 'aggressive' {
    return this.currentTrack;
  }

  // ==========================================
  // SOUND EFFECTS (SFX)
  // ==========================================

  public playClick() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isSfxBlocked()) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(580, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(320, this.ctx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.06);
  }

  public playCash() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isSfxBlocked()) return;
    const notes = [987.77, 1318.51]; // B5, E6 cash register chime
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime + idx * 0.08);

      gain.gain.setValueAtTime(0.22, this.ctx.currentTime + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + idx * 0.08 + 0.25);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(this.ctx.currentTime + idx * 0.08);
      osc.stop(this.ctx.currentTime + idx * 0.08 + 0.28);
    });
  }

  public playPoliceSiren() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isSfxBlocked()) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    
    const now = this.ctx.currentTime;
    osc.frequency.setValueAtTime(550, now);
    osc.frequency.linearRampToValueAtTime(880, now + 0.35);
    osc.frequency.linearRampToValueAtTime(550, now + 0.7);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.78);
  }

  public playCarEngine() {
    this.initContext();
    const engineGain = getAudioChannelGain('engine');
    if (!this.ctx || engineGain <= 0) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    const now = this.ctx.currentTime;
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.4);

    gain.gain.setValueAtTime(0.2 * engineGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  public playPhoneNotification() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isSfxBlocked()) return;
    const now = this.ctx.currentTime;
    [1046.5, 1318.5, 1567.98].forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, now + i * 0.08);
      g.gain.setValueAtTime(0.15, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.2);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now + i * 0.08);
      o.stop(now + i * 0.08 + 0.22);
    });
  }

  public playSuccess() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isSfxBlocked()) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, now + i * 0.09);
      g.gain.setValueAtTime(0.2, now + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.3);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now + i * 0.09);
      o.stop(now + i * 0.09 + 0.33);
    });
  }

  public playError() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isSfxBlocked()) return;
    const now = this.ctx.currentTime;
    [220, 185].forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, now + i * 0.12);
      g.gain.setValueAtTime(0.22, now + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.25);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now + i * 0.12);
      o.stop(now + i * 0.12 + 0.28);
    });
  }

  public playFootstep(surface: 'wood' | 'tile' | 'concrete' | 'carpet' = 'tile') {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isSfxBlocked()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const freqMap = {
      wood: 165,
      tile: 230,
      concrete: 140,
      carpet: 95,
    };
    const base = freqMap[surface] + (Math.random() * 24 - 12);
    osc.type = surface === 'carpet' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(45, base * 0.45), now + 0.045);

    const amp = surface === 'carpet' ? 0.05 : 0.085;
    gain.gain.setValueAtTime(amp, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playRadarBeep() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isSfxBlocked()) return;
    const now = this.ctx.currentTime;
    [1920, 2450].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.08, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.055);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.065);
    });
  }

  public playCameraShutter() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isSfxBlocked()) return;
    const now = this.ctx.currentTime;
    const bufSize = Math.floor(this.ctx.sampleRate * 0.09);
    const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = i < bufSize * 0.35 ? 1 : 0.45;
      data[i] = (Math.random() * 2 - 1) * env * Math.exp(-i / (bufSize * 0.25));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
  }

  public playBreathBlow(durationMs = 1500) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isSfxBlocked()) return;
    const now = this.ctx.currentTime;
    const sec = Math.max(0.4, Math.min(3.0, durationMs / 1000));
    const bufSize = Math.floor(this.ctx.sampleRate * sec);
    const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const t = i / bufSize;
      const env = Math.sin(Math.PI * t);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680, now);
    filter.Q.setValueAtTime(1.4, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + sec);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);

    // Subtle AlcoSensor steady ready whistle while blowing
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1320, now);
    oscGain.gain.setValueAtTime(0.055, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + sec);
    osc.connect(oscGain);
    oscGain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + sec);
  }

  public playAlcoAnalyzeBeep(positive: boolean) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isSfxBlocked()) return;
    const now = this.ctx.currentTime;
    const pattern = positive ? [880, 440, 880, 440] : [1480, 1760];
    pattern.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = positive ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.11);
      gain.gain.setValueAtTime(positive ? 0.14 : 0.12, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.09);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.1);
    });
  }

  public playWipeAlyserBeep(detected = false) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isSfxBlocked()) return;
    const now = this.ctx.currentTime;
    const notes = detected ? [620, 490, 620] : [1180, 1520];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.1);
      gain.gain.setValueAtTime(0.15, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.09);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.11);
    });
  }

  public playHandcuffs() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isSfxBlocked()) return;
    const now = this.ctx.currentTime;
    [0, 0.09, 0.18].forEach((offset) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(2900, now + offset);
      osc.frequency.exponentialRampToValueAtTime(950, now + offset + 0.04);
      gain.gain.setValueAtTime(0.18, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.045);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.05);
    });
  }

  public playCarDoor(open: boolean) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isSfxBlocked()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(open ? 190 : 120, now);
    osc.frequency.exponentialRampToValueAtTime(open ? 95 : 48, now + 0.14);
    gain.gain.setValueAtTime(open ? 0.16 : 0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playStampPaper() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isSfxBlocked()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.08);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playScanBeep() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isSfxBlocked()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1680, now);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playTaskComplete() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isSfxBlocked()) return;
    const now = this.ctx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.16, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.18);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.2);
    });
  }


  // ==========================================
  // BACKGROUND MUSIC / AMBIENT LOOPS
  // ==========================================

  public setTrack(track: 'none' | 'calm' | 'aggressive') {
    this.initContext();
    this.stopMusic();
    this.currentTrack = track;

    if (track === 'none') return;

    // Start procedural background generator loop
    const chordCalm = [220, 261.63, 329.63, 392.0]; // Am chords (lo-fi / calm)
    const chordAggressive = [130.81, 155.56, 185.0, 233.08]; // Dark synthwave bass / tension

    let step = 0;
    const intervalMs = track === 'calm' ? 3200 : 1600;

    this.musicIntervalId = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || getAudioChannelGain('music') <= 0 || this.currentTrack === 'none') return;
      const now = this.ctx.currentTime;
      const notes = track === 'calm' ? chordCalm : chordAggressive;
      const baseFreq = notes[step % notes.length];
      step++;

      // Pad chord note
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = track === 'calm' ? 'sine' : 'sawtooth';
      osc1.frequency.setValueAtTime(baseFreq, now);

      gain1.gain.setValueAtTime(0.001, now);
      gain1.gain.linearRampToValueAtTime(track === 'calm' ? 0.08 : 0.12, now + 0.8);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + (track === 'calm' ? 3.0 : 1.5));

      osc1.connect(gain1);
      gain1.connect(this.musicGain);
      osc1.start(now);
      osc1.stop(now + (track === 'calm' ? 3.1 : 1.6));

      // Higher harmonic or arpeggio on aggressive
      if (track === 'aggressive' && Math.random() > 0.3) {
        const osc2 = this.ctx.createOscillator();
        const gain2 = this.ctx.createGain();
        osc2.type = 'square';
        osc2.frequency.setValueAtTime(baseFreq * 2, now);
        gain2.gain.setValueAtTime(0.04, now);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc2.connect(gain2);
        gain2.connect(this.musicGain);
        osc2.start(now);
        osc2.stop(now + 0.45);
      }
    }, intervalMs);
  }

  public stopMusic() {
    if (this.musicIntervalId !== null) {
      window.clearInterval(this.musicIntervalId);
      this.musicIntervalId = null;
    }
    this.currentTrack = 'none';
  }
}

export const gameAudio = new GameSoundEngine();
