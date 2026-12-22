import { describe, expect, it } from 'vitest';
import { PSYCHOACTIVE_CATALOG, PsychoactiveId } from '../psychoactiveCatalog';
import {
  SUBSTANCE_VISUAL_PROFILES,
  computePsychoactiveSceneFx,
  resolveActiveTripSubPhase,
} from '../psychoactiveVisuals';
import { ensurePsychoactiveState } from '../psychoactiveEngine';
import { DEFAULT_START_PREFERENCES } from '../catalog';
import { createNewSaveGame } from '../engine';
import type { SaveGame } from '../types';

function makeSessionSave(
  substanceId: PsychoactiveId,
  phase: 'onset' | 'peak' | 'offset' | 'comedown' | 'recovery',
  phaseProgressPct: number,
  intensity = 1.1
): SaveGame {
  const base = createNewSaveGame(1, 'Trip Tester', 24, DEFAULT_START_PREFERENCES);
  const p = ensurePsychoactiveState(base);
  return {
    ...base,
    psychoactive: {
      ...p,
      activeSessions: [
        {
          id: `sess-${substanceId}`,
          substanceId,
          doseUnits: 1,
          startedDate: base.currentDate,
          startedTimeMinutes: base.currentTimeMinutes,
          elapsedMinutes: 30,
          intensity,
          currentPhase: phase,
          phaseProgressPct,
          totalDurationMinutes: 240,
        },
      ],
    },
  };
}

describe('psychoactive multi-stage trip phases', () => {
  const allIds = Object.keys(PSYCHOACTIVE_CATALOG) as PsychoactiveId[];

  it('defines non-empty and unique tripPhases sequences across all 22 substances', () => {
    expect(allIds.length).toBe(22);
    const signatures = new Set<string>();
    for (const id of allIds) {
      const prof = SUBSTANCE_VISUAL_PROFILES[id];
      expect(prof.tripPhases.length).toBeGreaterThanOrEqual(3);
      const sig = prof.tripPhases.map((t) => `${t.phase}:${t.mode}:${t.label}`).join('|');
      expect(signatures.has(sig)).toBe(false);
      signatures.add(sig);
    }
  });

  it('covers melting scenery, other dimensions, and all three sunlit soft-pink paradise worlds across psychedelics', () => {
    const corePsychedelics: PsychoactiveId[] = [
      'dmt',
      'lsd',
      'psylocybina',
      'meskalina',
      'salvia',
    ];
    const coveredModes = new Set(
      corePsychedelics.flatMap((id) =>
        SUBSTANCE_VISUAL_PROFILES[id].tripPhases.map((t) => t.mode)
      )
    );
    expect(coveredModes.has('scenery_melt')).toBe(true);
    expect(coveredModes.has('other_dimensions')).toBe(true);
    expect(coveredModes.has('paradise_mountains')).toBe(true);
    expect(coveredModes.has('paradise_forest')).toBe(true);
    expect(coveredModes.has('paradise_sea')).toBe(true);
  });

  it('activates distinct sub-phases dynamically as peak progress advances', () => {
    // LSD: melting -> pink sunlit sea -> kaleidoscopic other dimensions
    const lsdMelt = computePsychoactiveSceneFx(makeSessionSave('lsd', 'peak', 18), 4);
    expect(lsdMelt.tripMode).toBe('scenery_melt');
    expect(lsdMelt.meltStrength).toBeGreaterThan(0.5);
    expect(lsdMelt.cssTransform).toContain('skew(');

    const lsdSea = computePsychoactiveSceneFx(makeSessionSave('lsd', 'peak', 55), 4);
    expect(lsdSea.tripMode).toBe('paradise_sea');
    expect(lsdSea.paradiseStrength).toBeGreaterThan(0.5);
    expect(lsdSea.pinkSunGlow).toBeGreaterThan(0.5);
    expect(lsdSea.cssFilter).toContain('contrast(');
    expect(lsdSea.cssFilter).toContain('brightness(');

    const lsdDims = computePsychoactiveSceneFx(makeSessionSave('lsd', 'peak', 85), 4);
    expect(lsdDims.tripMode).toBe('other_dimensions');
    expect(lsdDims.dimensionStrength).toBeGreaterThan(0.5);

    // DMT: other dimensions -> sunlit pink mountains
    const dmtDims = computePsychoactiveSceneFx(makeSessionSave('dmt', 'peak', 25), 4);
    expect(dmtDims.tripMode).toBe('other_dimensions');
    expect(dmtDims.dimensionStrength).toBeGreaterThan(0.6);

    const dmtMtns = computePsychoactiveSceneFx(makeSessionSave('dmt', 'peak', 78), 4);
    expect(dmtMtns.tripMode).toBe('paradise_mountains');
    expect(dmtMtns.paradiseStrength).toBeGreaterThan(0.6);
    expect(dmtMtns.pinkSunGlow).toBeGreaterThan(0.6);

    // Psilocybin: sunlit pink blossom forest -> sunlit pink mountain meadows
    const shroomForest = resolveActiveTripSubPhase('psylocybina', 'peak', 30);
    expect(shroomForest.spec?.mode).toBe('paradise_forest');
    const shroomMtns = resolveActiveTripSubPhase('psylocybina', 'peak', 80);
    expect(shroomMtns.spec?.mode).toBe('paradise_mountains');
  });

  it('keeps craving grayscale active when an unfulfilled craving exists alongside inactive sessions', () => {
    const base = createNewSaveGame(1, 'Craving Tester', 24, DEFAULT_START_PREFERENCES);
    const p = ensurePsychoactiveState(base);
    const save: SaveGame = {
      ...base,
      psychoactive: {
        ...p,
        activeSessions: [],
        unfulfilledCraving: {
          substanceId: 'heroina',
          substanceName: 'Heroina',
          icon: '💉',
          severityPct: 80,
          reason: 'Brak środków',
        },
      },
    };
    const fx = computePsychoactiveSceneFx(save, 1);
    expect(fx.cravingGrayscalePct).toBeGreaterThanOrEqual(75);
    expect(fx.cssFilter).toContain('grayscale(');
    expect(fx.tripMode).toBe('none');
  });
});
