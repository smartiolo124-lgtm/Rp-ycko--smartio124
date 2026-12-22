import { describe, expect, it, beforeEach } from 'vitest';
import {
  DEFAULT_AUDIO_VOLUME_SETTINGS,
  getAudioChannelGain,
  getPsychedelicFilterIntensity,
  resetAudioVolumeSettings,
  setAudioChannelVolume,
  setPsychedelicFilterIntensity,
  setPsychedelicFiltersEnabled,
  toggleAudioChannelMute,
} from '../audioSettings';
import { computePsychoactiveAudioProfile } from '../psychoactiveAudio';
import { SUBSTANCE_AUDIO_SIGNATURES } from '../substanceAudioSignatures';
import { PSYCHOACTIVE_CATALOG } from '../psychoactiveCatalog';
import { computePsychoactiveSceneFx } from '../psychoactiveVisuals';
import { ensurePsychoactiveState } from '../psychoactiveEngine';
import { DEFAULT_START_PREFERENCES } from '../catalog';
import { createNewSaveGame } from '../engine';
import type { PsychoactiveId } from '../psychoactiveCatalog';
import type { SaveGame } from '../types';

function makeSessionSave(
  substanceId: PsychoactiveId,
  phase: 'onset' | 'peak' | 'offset' | 'comedown' | 'recovery',
  phaseProgressPct: number,
  intensity = 1.15
): SaveGame {
  const base = createNewSaveGame(1, 'Audio Tester', 25, DEFAULT_START_PREFERENCES);
  const p = ensurePsychoactiveState(base);
  return {
    ...base,
    psychoactive: {
      ...p,
      activeSessions: [
        {
          id: `aud-${substanceId}`,
          substanceId,
          doseUnits: 1,
          startedDate: base.currentDate,
          startedTimeMinutes: base.currentTimeMinutes,
          elapsedMinutes: 25,
          intensity,
          currentPhase: phase,
          phaseProgressPct,
          totalDurationMinutes: 240,
        },
      ],
    },
  };
}

describe('psychoactive audio mixer & filter profiles', () => {
  beforeEach(() => {
    resetAudioVolumeSettings();
  });

  it('supports dedicated psychedelic volume/mute channel and live filter intensity toggle', () => {
    expect(DEFAULT_AUDIO_VOLUME_SETTINGS.psychedelicPct).toBe(85);
    expect(DEFAULT_AUDIO_VOLUME_SETTINGS.psychedelicFiltersEnabled).toBe(true);
    expect(getAudioChannelGain('psychedelic')).toBeCloseTo(0.85, 2);

    setAudioChannelVolume('psychedelic', 60);
    expect(getAudioChannelGain('psychedelic')).toBeCloseTo(0.6, 2);

    toggleAudioChannelMute('psychedelic');
    expect(getAudioChannelGain('psychedelic')).toBe(0);

    setPsychedelicFiltersEnabled(false);
    expect(getPsychedelicFilterIntensity()).toBe(0);

    setPsychedelicFilterIntensity(75);
    expect(getPsychedelicFilterIntensity()).toBeCloseTo(0.75, 2);

    // Master mute overrides psychedelic channel gain and filter intensity
    toggleAudioChannelMute('master');
    expect(getAudioChannelGain('psychedelic')).toBe(0);
    expect(getPsychedelicFilterIntensity()).toBe(0);
  });

  it('returns clean sober bypass profile when no substance session is active', () => {
    const base = createNewSaveGame(1, 'Sober', 25, DEFAULT_START_PREFERENCES);
    const fx = computePsychoactiveSceneFx(base, 0);
    const prof = computePsychoactiveAudioProfile(fx, 0);
    expect(prof.active).toBe(false);
    expect(prof.soundscapeKind).toBe('none');
    expect(prof.lowpassHz).toBe(20000);
    expect(prof.delayWet).toBe(0);
  });

  it('maps distinct psychedelic trip modes to tailored filters and soundscapes', () => {
    // LSD melting -> liquid resonant sweep + echo
    const lsdMelt = computePsychoactiveAudioProfile(
      computePsychoactiveSceneFx(makeSessionSave('lsd', 'peak', 18), 2),
      2
    );
    expect(lsdMelt.active).toBe(true);
    expect(lsdMelt.soundscapeKind).toBe('melt_liquid');
    expect(lsdMelt.resonanceQ).toBeGreaterThanOrEqual(2.5);
    expect(lsdMelt.delayWet).toBeGreaterThan(0.2);

    // DMT dimensions -> hyperspace drone & elevated resonance
    const dmtDims = computePsychoactiveAudioProfile(
      computePsychoactiveSceneFx(makeSessionSave('dmt', 'peak', 25), 2),
      2
    );
    expect(dmtDims.soundscapeKind).toBe('dimensions_drone');
    expect(dmtDims.phaserRateHz).toBeGreaterThan(0.5);

    // DMT sunlit pink mountains -> airy mountain pad + brighter cutoff
    const dmtMtns = computePsychoactiveAudioProfile(
      computePsychoactiveSceneFx(makeSessionSave('dmt', 'peak', 78), 2),
      2
    );
    expect(dmtMtns.soundscapeKind).toBe('paradise_mountains');
    expect(dmtMtns.lowpassHz).toBeGreaterThan(6000);

    // Psilocybin sunlit pink forest -> woodland pad
    const shroomForest = computePsychoactiveAudioProfile(
      computePsychoactiveSceneFx(makeSessionSave('psylocybina', 'peak', 30), 2),
      2
    );
    expect(shroomForest.soundscapeKind).toBe('paradise_forest');

    // LSD pink sunlit sea -> rolling waves pad
    const lsdSea = computePsychoactiveAudioProfile(
      computePsychoactiveSceneFx(makeSessionSave('lsd', 'peak', 55), 2),
      2
    );
    expect(lsdSea.soundscapeKind).toBe('paradise_sea');

    // Fentanyl opioid -> heavily muffled lowpass & deep void
    const fent = computePsychoactiveAudioProfile(
      computePsychoactiveSceneFx(makeSessionSave('fentanyl', 'peak', 50), 2),
      2
    );
    expect(fent.soundscapeKind).toBe('deep_void');
    expect(fent.lowpassHz).toBeLessThan(1200);
  });

  it('defines a unique audio signature (label and acoustic fingerprint) for every single substance', () => {
    const allIds = Object.keys(PSYCHOACTIVE_CATALOG) as PsychoactiveId[];
    expect(allIds.length).toBe(22);

    const labels = new Set<string>();
    const fingerprints = new Set<string>();
    for (const id of allIds) {
      const sig = SUBSTANCE_AUDIO_SIGNATURES[id];
      expect(sig).toBeDefined();
      expect(sig.labelPL.length).toBeGreaterThan(5);
      expect(labels.has(sig.labelPL)).toBe(false);
      labels.add(sig.labelPL);

      const fp = `${sig.waveforms.join(',')}|${sig.chordHz.join(',')}|${sig.accentKind}|${sig.noiseCenterHz}|${sig.subFreqHz}`;
      expect(fingerprints.has(fp)).toBe(false);
      fingerprints.add(fp);

      const prof = computePsychoactiveAudioProfile(
        computePsychoactiveSceneFx(makeSessionSave(id, 'peak', 50), 1),
        1
      );
      expect(prof.soundSignatureLabelPL).toBe(sig.labelPL);
    }
  });
});
