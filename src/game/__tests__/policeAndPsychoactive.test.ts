import { describe, expect, it } from 'vitest';
import { DEFAULT_START_PREFERENCES } from '../catalog';
import { createNewSaveGame } from '../engine';
import {
  deduplicateMandatOffenses,
  issueGraphicalMandat,
  issueMultipleGraphicalMandaty,
  refuseMultipleMandatyToCourt,
} from '../policeSystem';
import {
  computeOverdoseRiskProfile,
  ensurePsychoactiveState,
  getMicroDoseUnits,
  isStronglyAddictiveSubstance,
  takeMoreCravedSubstance,
  takePsychoactiveDose,
  tickPsychoactiveMinutes,
} from '../psychoactiveEngine';
import { computePsychoactiveSceneFx } from '../psychoactiveVisuals';
import { recordRoadTrafficViolation } from '../trafficOffenses';

describe('Police Mandat Deduplication', () => {
  it('deduplicates pending road offenses for the same violation code/reason on the same vehicle', () => {
    let save = createNewSaveGame(1, 'Marek Test', 22, DEFAULT_START_PREFERENCES);
    const first = recordRoadTrafficViolation(save, {
      offenseCode: 'drift_public_road',
      carId: 'car_1',
      carLabel: 'BMW E46',
      plateNumber: 'WA 12345',
      locationLabel: 'ul. Główna',
    });
    expect(first.recorded).not.toBeNull();
    save = first.nextState;

    const second = recordRoadTrafficViolation(save, {
      offenseCode: 'drift_public_road',
      carId: 'car_1',
      carLabel: 'BMW E46',
      plateNumber: 'WA 12345',
      locationLabel: 'ul. Główna',
    });
    expect(second.recorded).toBeNull();
    expect(second.nextState.legal.pendingRoadOffenses?.length).toBe(1);
  });

  it('prevents issuing duplicate mandaty for the same offense reason in a single control or repeat submission', () => {
    const save = createNewSaveGame(2, 'Anna Test', 24, DEFAULT_START_PREFERENCES);

    const unique = deduplicateMandatOffenses([
      {
        offenseKey: 'k1',
        offenseDescription: 'Brak zapiętych pasów bezpieczeństwa',
        amountPln: 100,
        penaltyPoints: 5,
      },
      {
        offenseKey: 'k2',
        offenseDescription: '  brak zapiętych pasów bezpieczeństwa  ',
        amountPln: 100,
        penaltyPoints: 5,
      },
      {
        offenseKey: 'k3',
        offenseDescription: 'Przekroczenie prędkości o 35 km/h',
        amountPln: 800,
        penaltyPoints: 9,
      },
    ]);
    expect(unique).toHaveLength(2);

    const multi = issueMultipleGraphicalMandaty(save, {
      baseOffenseKey: 'ctrl_1',
      carId: 'car_1',
      carBrandModel: 'Audi A4',
      carData: '2018 · Sedan',
      plateNumber: 'WE 98765',
      location: 'Aleja Szpitalna',
      officerName: 'asp. Jan Kowal',
      paymentType: 'kredytowany',
      offenses: [
        {
          offenseKey: 'ctrl_1_speed',
          offenseDescription: 'Przekroczenie prędkości o 35 km/h',
          amountPln: 800,
          penaltyPoints: 9,
        },
        {
          offenseKey: 'ctrl_1_speed_dup',
          offenseDescription: 'Przekroczenie prędkości o 35 km/h',
          amountPln: 800,
          penaltyPoints: 9,
        },
        {
          offenseKey: 'ctrl_1_lights',
          offenseDescription: 'Jazda bez wymaganych świateł mijania',
          amountPln: 100,
          penaltyPoints: 2,
        },
      ],
    });

    expect(multi.mandaty).toHaveLength(2);
    expect(multi.totalAmountPln).toBe(900);
    expect(multi.nextState.policeSystem?.issuedMandaty).toHaveLength(2);

    // Repeating same reason in same minute / plate should not issue another mandat
    const repeat = issueGraphicalMandat(multi.nextState, {
      offenseKey: 'ctrl_1_speed_other_key',
      carId: 'car_1',
      carBrandModel: 'Audi A4',
      carData: '2018 · Sedan',
      plateNumber: 'WE 98765',
      offenseDescription: 'Przekroczenie prędkości o 35 km/h',
      location: 'Aleja Szpitalna',
      amountPln: 800,
      penaltyPoints: 9,
      officerName: 'asp. Jan Kowal',
      paymentType: 'kredytowany',
    });
    expect(repeat.alreadyIssued).toBe(true);
    expect(repeat.nextState.policeSystem?.issuedMandaty).toHaveLength(2);

    // Refusing duplicated offenses combines only unique reasons in court case
    const refused = refuseMultipleMandatyToCourt(save, {
      offenseKey: 'ref_1',
      carId: 'car_1',
      carBrandModel: 'Audi A4',
      plateNumber: 'WE 98765',
      location: 'Aleja Szpitalna',
      officerName: 'asp. Jan Kowal',
      playerStatement: 'Odmawiam.',
      offenses: [
        {
          offenseKey: 'ref_1_a',
          offenseDescription: 'Jazda bez świateł',
          amountPln: 100,
          penaltyPoints: 2,
        },
        {
          offenseKey: 'ref_1_b',
          offenseDescription: 'Jazda bez świateł',
          amountPln: 100,
          penaltyPoints: 2,
        },
      ],
    });
    expect(refused.courtCase.baseFineAmount).toBe(200);
    expect(refused.courtCase.charges[0]).not.toContain('; Jazda bez świateł');
  });
});

describe('Strongly Addictive Substances, Tolerance & Gray Craving Mechanics', () => {
  it('hooks player practically after the first use of a strongly addictive substance', () => {
    expect(isStronglyAddictiveSubstance('heroina')).toBe(true);
    expect(isStronglyAddictiveSubstance('marihuana')).toBe(false);

    let save = createNewSaveGame(3, 'Kamil Test', 25, DEFAULT_START_PREFERENCES);
    const p0 = ensurePsychoactiveState(save);
    save = {
      ...save,
      psychoactive: {
        ...p0,
        inventory: { ...p0.inventory, heroina: 2 },
      },
    };

    const res = takePsychoactiveDose(save, 'heroina', 1);
    const st = res.nextState.psychoactive?.stats.heroina;
    expect(st?.hookedAfterFirstUse).toBe(true);
    expect(st?.totalUses).toBe(1);
    expect(st?.physicalAddiction).toBeGreaterThanOrEqual(50);
    expect(st?.tolerance).toBeGreaterThan(0);
  });

  it('auto-buys & micro-doses when hooked with funds, shows notice + supports taking more, and grays scenery when unable', () => {
    let save = createNewSaveGame(1, 'Piotr Test', 25, DEFAULT_START_PREFERENCES);
    const p0 = ensurePsychoactiveState(save);
    save = {
      ...save,
      cashBalance: 1000,
      bankBalance: 1000,
      balance: 1000,
      psychoactive: {
        ...p0,
        inventory: { ...p0.inventory, kokaina: 0.5 },
      },
    };

    // First use hooks player and drains inventory
    const first = takePsychoactiveDose(save, 'kokaina', 0.5);
    save = first.nextState;
    expect(ensurePsychoactiveState(save).inventory.kokaina).toBe(0);

    // Clear active high session so craving triggers on next minute tick
    save = {
      ...save,
      currentTimeMinutes: save.currentTimeMinutes + 90,
      psychoactive: {
        ...ensurePsychoactiveState(save),
        activeSessions: [],
      },
    };

    const afterTick = tickPsychoactiveMinutes(save, 15);
    const pTick = ensurePsychoactiveState(afterTick);
    const expectedMicro = getMicroDoseUnits('kokaina');

    expect(pTick.autoDoseNotice).not.toBeNull();
    expect(pTick.autoDoseNotice?.substanceId).toBe('kokaina');
    expect(pTick.autoDoseNotice?.doseUnits).toBe(expectedMicro);
    expect(pTick.autoDoseNotice?.purchasedUnits).toBeGreaterThan(0);
    expect(pTick.unfulfilledCraving).toBeNull();
    expect(afterTick.cashBalance).toBeLessThan(1000);

    // Clicking "Zażyj więcej" consumes/takes an extra dose and clears notice
    const moreRes = takeMoreCravedSubstance(afterTick, 'kokaina');
    expect(ensurePsychoactiveState(moreRes.nextState).stats.kokaina?.totalUses).toBe(3);
    expect(ensurePsychoactiveState(moreRes.nextState).autoDoseNotice).toBeNull();

    // Now strip money & stash and let high finish -> scenery turns gray due to unfulfilled craving
    const brokeSave = {
      ...moreRes.nextState,
      cashBalance: 0,
      bankBalance: 0,
      balance: 0,
      currentTimeMinutes: moreRes.nextState.currentTimeMinutes + 180,
      psychoactive: {
        ...ensurePsychoactiveState(moreRes.nextState),
        inventory: { kokaina: 0 },
        activeSessions: [],
        anonMarket: {
          ...ensurePsychoactiveState(moreRes.nextState).anonMarket,
          walletBalancePln: 0,
        },
      },
    };

    const cravingState = tickPsychoactiveMinutes(brokeSave, 15);
    const pCraving = ensurePsychoactiveState(cravingState);
    expect(pCraving.unfulfilledCraving).not.toBeNull();
    expect(pCraving.unfulfilledCraving?.substanceId).toBe('kokaina');

    const fx = computePsychoactiveSceneFx(cravingState, 10);
    expect(fx.cravingGrayscalePct).toBeGreaterThanOrEqual(75);
    expect(fx.cssFilter).toContain('grayscale(');
  });

  it('increases overdose threshold and lowers poisoning/overdose risk as tolerance builds up', () => {
    const baseSave = createNewSaveGame(2, 'Ola Test', 25, DEFAULT_START_PREFERENCES);
    const lowTolRisk = computeOverdoseRiskProfile(baseSave, 'amfetamina', 1.2);

    const pBase = ensurePsychoactiveState(baseSave);
    const highTolSave = {
      ...baseSave,
      psychoactive: {
        ...pBase,
        stats: {
          ...pBase.stats,
          amfetamina: {
            tolerance: 80,
            physicalAddiction: 65,
            psychAddiction: 75,
            totalUses: 15,
            lastUsedDate: baseSave.currentDate,
            lastUsedTimeMinutes: baseSave.currentTimeMinutes,
            cleanDaysStreak: 0,
            withdrawalActive: false,
            withdrawalSeverity: 0,
            overdoseCount: 0,
            hookedAfterFirstUse: true,
          },
        },
      },
    };
    const highTolRisk = computeOverdoseRiskProfile(highTolSave, 'amfetamina', 1.2);

    expect(highTolRisk.effectiveThreshold).toBeGreaterThan(lowTolRisk.effectiveThreshold);
    expect(highTolRisk.overdoseScore).toBeLessThan(lowTolRisk.overdoseScore);
    expect(highTolRisk.toleranceReductionPct).toBeGreaterThan(50);
  });
});
