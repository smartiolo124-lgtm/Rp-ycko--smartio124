import { describe, expect, it } from 'vitest';
import { DEFAULT_START_PREFERENCES } from '../catalog';
import { OwnedCar } from '../cars';
import { createNewSaveGame } from '../engine';
import { CAMERA_ANGLE_META } from '../phoneCameraBridge';
import {
  applyPlayerFaultStatement,
  buildRoadAccidentScene,
  evaluateVehicleCollisionPhysics,
  finalizeRoadAccidentScene,
  isPlayerHeavilyInjured,
  killAccidentOtherDriver,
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

describe('Proportional Vehicle Crush, Heavy Injury Escape Block & Other Driver Kill', () => {
  it('scales front, side, and rear crush percentages proportionally to collision velocity and impact angle', () => {
    const car = makeTestCar();
    const mildFront = evaluateVehicleCollisionPhysics({
      car,
      speedKmh: 28,
      relativeSpeedKmh: 28,
      impactAngleDeg: 5,
      obstacleType: 'vehicle',
      isHeadOn: false,
    });
    const heavyFront = evaluateVehicleCollisionPhysics({
      car,
      speedKmh: 125,
      relativeSpeedKmh: 125,
      impactAngleDeg: 5,
      obstacleType: 'vehicle',
      isHeadOn: true,
    });
    expect(heavyFront.damageState.frontCrushPct).toBeGreaterThan(
      mildFront.damageState.frontCrushPct
    );
    expect(heavyFront.damageState.frontCrushPct).toBeGreaterThanOrEqual(55);

    const sideImpact = evaluateVehicleCollisionPhysics({
      car,
      speedKmh: 76,
      relativeSpeedKmh: 76,
      impactAngleDeg: 90,
      obstacleType: 'vehicle',
      sideHitSide: 'right',
    });
    expect(sideImpact.damageState.sideCrushPct).toBeGreaterThan(
      sideImpact.damageState.frontCrushPct
    );
    expect(sideImpact.damageState.sideHitSide).toBe('right');

    const rearImpact = evaluateVehicleCollisionPhysics({
      car,
      speedKmh: 82,
      relativeSpeedKmh: 82,
      impactAngleDeg: 175,
      obstacleType: 'vehicle',
    });
    expect(rearImpact.damageState.rearCrushPct).toBeGreaterThan(
      rearImpact.damageState.frontCrushPct
    );
  });

  it('prevents fleeing and blocks driver attack when the player is heavily injured', () => {
    const save = {
      ...createNewSaveGame(1, 'Adam Poszkodowany', 29, DEFAULT_START_PREFERENCES),
      bankBalance: 20000,
      balance: 20000,
    };
    const car = makeTestCar();
    const built = buildRoadAccidentScene({
      save,
      car,
      carLabel: 'BMW 320d',
      plateNumber: car.plateNumber!,
      locationLabel: 'Al. Solidarności',
      speedKmh: 135,
      relativeSpeedKmh: 135,
      impactAngleDeg: 0,
      speedLimitKmh: 50,
      obstacleType: 'vehicle',
      isHeadOn: true,
      isIntoxicated: false,
      seatbeltFastened: false,
      hasPassenger: false,
      passengerSeatbeltFastened: false,
      witnessesCount: 2,
      otherDriverInput: {
        name: 'Marek Nowak',
        brand: 'Skoda',
        modelName: 'Octavia',
        plateNumber: 'WX 12345',
      },
    });
    expect(built.scene).not.toBeNull();
    const scene = built.scene!;
    expect(isPlayerHeavilyInjured(scene.playerInjury)).toBe(true);

    const attemptedFlee = finalizeRoadAccidentScene(built.nextState, scene, 'flee_foot');
    expect(attemptedFlee.report.fledScene).toBe(false);

    const blockedKill = killAccidentOtherDriver(built.nextState, scene, {
      method: 'beating',
      weaponName: 'Gołe pięści',
      policeArrivedOnScene: false,
    });
    expect(blockedKill.nextScene.otherDriver?.status).not.toBe('killed');
  });

  it('tracks other driver + witnesses and triggers homicide charges if killed in front of witnesses', () => {
    const save = {
      ...createNewSaveGame(2, 'Wiktor Brutalny', 31, DEFAULT_START_PREFERENCES),
      bankBalance: 15000,
      balance: 15000,
    };
    const car = makeTestCar();
    const built = buildRoadAccidentScene({
      save,
      car,
      carLabel: 'BMW 320d',
      plateNumber: car.plateNumber!,
      locationLabel: 'ul. Towarowa',
      speedKmh: 98,
      relativeSpeedKmh: 98,
      impactAngleDeg: 10,
      speedLimitKmh: 50,
      obstacleType: 'vehicle',
      isHeadOn: false,
      isIntoxicated: false,
      seatbeltFastened: true,
      hasPassenger: false,
      passengerSeatbeltFastened: false,
      witnessesCount: 3,
      otherDriverInput: {
        name: 'Krzysztof Zieliński',
        brand: 'Volkswagen',
        modelName: 'Passat',
        plateNumber: 'WA 90210',
      },
    });
    expect(built.scene).not.toBeNull();
    const scene = built.scene!;
    expect(scene.witnessesCount).toBe(3);
    expect(scene.witnessNames).toHaveLength(3);
    expect(scene.otherDriver?.name).toBe('Krzysztof Zieliński');
    expect(isPlayerHeavilyInjured(scene.playerInjury)).toBe(false);

    const killRes = killAccidentOtherDriver(built.nextState, scene, {
      method: 'knife',
      weaponName: 'Nóż taktyczny',
      policeArrivedOnScene: false,
    });
    expect(killRes.nextScene.otherDriver?.status).toBe('killed');
    expect(killRes.reportedToPolice).toBe(true);
    expect(killRes.shouldTriggerPoliceChase).toBe(true);
    expect(killRes.nextState.murderCount).toBe(1);
    expect(
      killRes.nextState.legal.pendingCourtCases?.some((c) => c.severity === 'homicide')
    ).toBe(true);
  });
});

