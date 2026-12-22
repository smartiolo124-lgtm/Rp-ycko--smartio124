import { describe, expect, it } from 'vitest';
import { DEFAULT_START_PREFERENCES } from '../catalog';
import { OwnedCar } from '../cars';
import { createNewSaveGame } from '../engine';
import { CAMERA_ANGLE_META } from '../phoneCameraBridge';
import {
  applyPlayerFaultStatement,
  buildRoadAccidentScene,
  finalizeRoadAccidentScene,
} from '../roadAccidentSystem';

function makeTestCar(overrides?: Partial<OwnedCar>): OwnedCar {
  return {
    id: 'car_test_1',
    acquiredDate: '2026-01-01',
    source: 'showroom',
    scenery: 'street',
    purchasePrice: 95000,
    currentValue: 85000,
    monthlyUpkeep: 380,
    year: 2021,
    mileageKm: 42000,
    technicalCondition: 'Bardzo dobry',
    visualCondition: 'Bardzo dobry',
    faults: [],
    techPct: 96,
    tireHealthPct: 95,
    fuelPct: 80,
    plateNumber: 'WA 55443',
    config: {
      modelId: 'bmw_g20_320d',
      brand: 'BMW',
      modelName: '320d',
      bodyType: 'sedan',
      trimLevel: 2,
      trimName: 'Sport Line',
      engineId: '2_0d_190',
      engineLabel: '2.0d 190 KM',
      drive: 'RWD',
      hp: 190,
      fuelType: 'Diesel',
      paintId: 'black_sapphire',
      paintName: 'Czarny',
      paintHex: '#0f172a',
      paintMetalness: 0.4,
      paintRoughness: 0.25,
      wheelId: 'oem_18',
      wheelName: '18"',
      wheelHex: '#94a3b8',
      wheelStyle: 'multispoke',
      blackPack: false,
      caliperId: 'black',
      caliperHex: '#1e293b',
      interiorId: 'leather',
      interiorName: 'Skóra',
      interiorHex: '#0f172a',
      interiorAccentHex: '#334155',
      extraIds: [],
      extraNames: [],
    },
    ocPolicyActive: true,
    ...overrides,
  };
}

describe('Road Accident System: Auto Services, Auto Hospital, Fault Statement & Claims', () => {
  it('automatically dispatches police and ambulance upon car accident and asks fault question when risk is high', () => {
    const save = {
      ...createNewSaveGame(1, 'Jan Kierowca', 26, DEFAULT_START_PREFERENCES),
      bankBalance: 30000,
      balance: 30000,
    };
    const car = makeTestCar();
    const res = buildRoadAccidentScene({
      save,
      car,
      carLabel: 'BMW 320d',
      plateNumber: car.plateNumber!,
      locationLabel: 'ul. Marszałkowska',
      speedKmh: 108,
      relativeSpeedKmh: 108,
      impactAngleDeg: 18,
      speedLimitKmh: 50,
      obstacleType: 'building',
      isHeadOn: true,
      isIntoxicated: false,
      seatbeltFastened: true,
      hasPassenger: false,
      passengerSeatbeltFastened: false,
    });

    expect(res.scene).not.toBeNull();
    const scene = res.scene!;
    expect(scene.policeCalled).toBe(true);
    expect(scene.ambulanceCalled).toBe(true);
    expect(scene.servicesAutoDispatched).toBe(true);
    expect(scene.highDriverFaultRisk).toBe(true);
    expect(scene.fault.verdict).toBe('driver_fault');

    const answeredUnsure = applyPlayerFaultStatement(scene, 'unsure');
    expect(answeredUnsure.playerFaultAnswer).toBe('unsure');
    expect(answeredUnsure.fault.verdict).toBe('driver_fault');

    const answeredAdmit = applyPlayerFaultStatement(scene, 'admit');
    expect(answeredAdmit.playerFaultAnswer).toBe('admit');
    expect(answeredAdmit.fault.recommendedFinePln).toBeLessThanOrEqual(scene.fault.recommendedFinePln);
  });

  it('automatically pays hospital costs and credits compensation + vehicle losses when not at fault', () => {
    const initialBank = 25000;
    const save = {
      ...createNewSaveGame(2, 'Ewa Kierowca', 27, DEFAULT_START_PREFERENCES),
      bankBalance: initialBank,
      balance: initialBank,
    };
    const car = makeTestCar();
    const res = buildRoadAccidentScene({
      save,
      car,
      carLabel: 'BMW 320d',
      plateNumber: car.plateNumber!,
      locationLabel: 'Aleje Jerozolimskie',
      speedKmh: 118,
      relativeSpeedKmh: 118,
      impactAngleDeg: 15,
      speedLimitKmh: 50,
      obstacleType: 'vehicle',
      isHeadOn: true,
      isIntoxicated: false,
      seatbeltFastened: true,
      hasPassenger: false,
      passengerSeatbeltFastened: false,
    });

    expect(res.scene).not.toBeNull();
    const cleanSpeedScene = {
      ...res.scene!,
      speedKmh: 50,
      speedLimitKmh: 50,
      isHeadOn: false,
      baseFault: {
        ...res.scene!.baseFault,
        verdict: 'shared_fault' as const,
        evidence: [
          {
            id: 'e1',
            kind: 'cctv' as const,
            title: 'Nagranie',
            detail: 'Drugi pojazd wymusił pierwszeństwo.',
            favors: 'driver' as const,
          },
        ],
      },
    };
    const disputed = applyPlayerFaultStatement(cleanSpeedScene, 'deny');
    expect(disputed.fault.verdict).toBe('no_driver_fault');

    const withClaim = {
      ...disputed,
      driverClaimRequested: true,
    };
    const expectedClaim =
      withClaim.claimBreakdown.playerInjuryCompPln + withClaim.claimBreakdown.playerVehicleLossPln;
    const expectedHospital = Math.max(0, withClaim.playerInjury.treatmentCostPln);
    expect(expectedClaim).toBeGreaterThan(0);

    const finalized = finalizeRoadAccidentScene(res.nextState, withClaim, 'resolve_stay');
    expect(finalized.report.hospitalAutoPaid).toBe(expectedHospital > 0);
    expect(finalized.report.driverClaimPayoutPln).toBe(expectedClaim);
    expect(finalized.nextState.bankBalance).toBe(initialBank - expectedHospital + expectedClaim);
  });

  it('charges opposite party compensation and vehicle losses out of pocket when uninsured or intoxicated at fault', () => {
    const initialBank = 50000;
    const save = {
      ...createNewSaveGame(3, 'Tomasz Ryzyko', 30, DEFAULT_START_PREFERENCES),
      bankBalance: initialBank,
      balance: initialBank,
    };
    const uninsuredCar = makeTestCar({ ocPolicyActive: false });
    const res = buildRoadAccidentScene({
      save,
      car: uninsuredCar,
      carLabel: 'BMW 320d',
      plateNumber: uninsuredCar.plateNumber!,
      locationLabel: 'ul. Puławska',
      speedKmh: 118,
      relativeSpeedKmh: 118,
      impactAngleDeg: 14,
      speedLimitKmh: 50,
      obstacleType: 'vehicle',
      isHeadOn: true,
      isIntoxicated: false,
      seatbeltFastened: true,
      hasPassenger: false,
      passengerSeatbeltFastened: false,
    });

    expect(res.scene).not.toBeNull();
    const scene = res.scene!;
    const expectedHospital = Math.max(0, scene.playerInjury.treatmentCostPln);
    const expectedOtherClaim =
      scene.claimBreakdown.otherInjuryCompPln + scene.claimBreakdown.otherVehicleLossPln;
    expect(scene.claimBreakdown.coveredByOc).toBe(false);
    expect(expectedOtherClaim).toBeGreaterThan(0);

    const finalized = finalizeRoadAccidentScene(res.nextState, scene, 'resolve_stay');
    expect(finalized.report.otherPartyClaimCoveredByOc).toBe(false);
    expect(finalized.report.otherPartyClaimPaidPln).toBe(expectedOtherClaim);
    expect(finalized.nextState.bankBalance).toBe(
      initialBank - expectedHospital - expectedOtherClaim
    );
  });
});

describe('Phone Camera Vehicle Angles', () => {
  it('registers cockpit_shot and top_down_2d camera modes', () => {
    expect(CAMERA_ANGLE_META.cockpit_shot.shortLabel).toBe('Kokpit');
    expect(CAMERA_ANGLE_META.top_down_2d.shortLabel).toBe('2D z góry');
  });
});
