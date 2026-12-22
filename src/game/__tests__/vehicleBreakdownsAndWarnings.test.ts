import { describe, expect, it } from 'vitest';
import { DEFAULT_START_PREFERENCES } from '../catalog';
import {
  applyCompletedServiceOrderToCar,
  applyVehicleSpontaneousBreakdown,
  evaluateSpontaneousBreakdownRisk,
  hasCarCollisionOrMechanicalDamage,
} from '../carService';
import {
  callRoadsideAssistance,
  createNewSaveGame,
  repairOwnedCar,
  serviceOwnedCarTech,
} from '../engine';
import { OwnedCar } from '../cars';
import { computeVehicleDashboardWarnings } from '../../components/DrivingCockpitAndTouchHUD';
import type { MechanicServiceOrder } from '../types';

function makeTestCar(overrides: Partial<OwnedCar> = {}): OwnedCar {
  return {
    id: 'car_test_1',
    acquiredDate: '2026-06-01',
    source: 'showroom',
    scenery: 'street',
    purchasePrice: 120000,
    currentValue: 115000,
    monthlyUpkeep: 450,
    mileageKm: 42000,
    year: 2022,
    plateNumber: 'WA 12345',
    fuelPct: 80,
    techPct: 100,
    tireHealthPct: 100,
    technicalCondition: 'Bardzo dobry',
    visualCondition: 'Bardzo dobry',
    faults: [],
    config: {
      modelId: 'vw_golf_gti',
      brand: 'Volkswagen',
      modelName: 'Golf GTI',
      bodyType: 'hatchback',
      trimLevel: 2,
      trimName: '2.0 TSI',
      engineId: '2_0_tsi_245',
      engineLabel: '2.0 TSI 245 KM',
      drive: 'FWD',
      hp: 245,
      fuelType: 'Benzyna',
      paintId: 'tornado_red',
      paintHex: '#dc2626',
      paintName: 'Tornado Red',
      paintMetalness: 0.4,
      paintRoughness: 0.25,
      wheelId: 'oem_18',
      wheelName: '18"',
      wheelHex: '#94a3b8',
      wheelStyle: 'multispoke',
      blackPack: false,
      caliperId: 'red',
      caliperHex: '#dc2626',
      interiorId: 'cloth',
      interiorName: 'Clark Plaid',
      interiorHex: '#1e293b',
      interiorAccentHex: '#dc2626',
      extraIds: [],
      extraNames: [],
    },
    ...overrides,
  };
}

describe('Spontaneous Vehicle Breakdowns (Rare Extreme Cases Only)', () => {
  it('never triggers spontaneous breakdowns on healthy vehicles', () => {
    const healthyCar = makeTestCar({ techPct: 85, mileageKm: 120000 });
    const assessment = evaluateSpontaneousBreakdownRisk({
      car: healthyCar,
      engineTempC: 92,
      speedKmh: 140,
      throttle: 1.0,
      dtSec: 2.5,
      driveStyle: 'aggressive',
    });
    expect(assessment.eligible).toBe(false);
    expect(assessment.probability).toBe(0);
    expect(assessment.reason).toBeNull();
  });

  it('never triggers when stationary below critical overheat', () => {
    const wornCar = makeTestCar({ techPct: 22 });
    const assessment = evaluateSpontaneousBreakdownRisk({
      car: wornCar,
      engineTempC: 90,
      speedKmh: 0,
      throttle: 0,
      dtSec: 2.5,
    });
    expect(assessment.eligible).toBe(false);
    expect(assessment.probability).toBe(0);
  });

  it('has very rare probability only during extreme neglect or critical overheating', () => {
    const neglectedCar = makeTestCar({ techPct: 24, mileageKm: 240000 });
    const neglectRisk = evaluateSpontaneousBreakdownRisk({
      car: neglectedCar,
      engineTempC: 95,
      speedKmh: 115,
      throttle: 0.95,
      dtSec: 2.5,
      driveStyle: 'sport',
    });
    expect(neglectRisk.eligible).toBe(true);
    expect(neglectRisk.probability).toBeGreaterThan(0);
    expect(neglectRisk.probability).toBeLessThan(0.03);

    const overheatedCar = makeTestCar({ techPct: 62 });
    const heatRisk = evaluateSpontaneousBreakdownRisk({
      car: overheatedCar,
      engineTempC: 114,
      speedKmh: 95,
      throttle: 0.9,
      dtSec: 2.5,
    });
    expect(heatRisk.eligible).toBe(true);
    expect(heatRisk.reason).toBe('overheat');
    expect(heatRisk.probability).toBeGreaterThan(0);
    expect(heatRisk.probability).toBeLessThan(0.05);
  });

  it('applies spontaneous breakdown faults and disables engine on critical failure', () => {
    const criticalCar = makeTestCar({ techPct: 20 });
    const outcome = applyVehicleSpontaneousBreakdown(criticalCar, 'engine_stall', () => 0.1);
    expect(outcome.nextCar.techPct).toBeLessThan(20);
    expect(outcome.nextCar.faults?.length).toBe(1);
    expect(outcome.stalledEngine).toBe(true);
    expect(outcome.nextCar.damageState?.engineDisabled).toBe(true);
  });
});

describe('Vehicle Repair & Roadside Assistance State Restoration', () => {
  it('repairOwnedCar clears collision damageState, drivingProhibited, and restores tech/tire health', () => {
    const save = createNewSaveGame(1, 'Test Player', 22, { ...DEFAULT_START_PREFERENCES });
    const damagedCar = makeTestCar({
      techPct: 54,
      tireHealthPct: 48,
      drivingProhibited: true,
      drivingProhibitedReason: 'Pojazd unieruchomiony po wypadku',
      damageState: {
        frontCrushPct: 60,
        rearCrushPct: 0,
        sideCrushPct: 15,
        windowsBroken: true,
        engineDisabled: true,
        wheelsDamaged: true,
        bodyDeformed: true,
        rolledOver: false,
        needsFireBrigade: false,
        immobilized: true,
        offRoad: false,
      },
    });
    const nextSave = {
      ...save,
      balance: 250000,
      bankBalance: 250000,
      ownedCars: [damagedCar],
    };

    expect(hasCarCollisionOrMechanicalDamage(damagedCar)).toBe(true);
    const res = repairOwnedCar(nextSave, damagedCar.id);
    expect(res.error).toBeUndefined();
    const repaired = res.nextState.ownedCars?.find((c) => c.id === damagedCar.id);
    expect(repaired).toBeDefined();
    expect(repaired?.techPct).toBe(100);
    expect(repaired?.tireHealthPct).toBe(100);
    expect(repaired?.damageState).toBeUndefined();
    expect(repaired?.drivingProhibited).toBe(false);
    expect(repaired?.faults).toEqual([]);
  });

  it('serviceOwnedCarTech repairs vehicles with damageState even when techPct is 100', () => {
    const save = createNewSaveGame(1, 'Test Player', 22, { ...DEFAULT_START_PREFERENCES });
    const brokenWindowsCar = makeTestCar({
      techPct: 100,
      damageState: {
        frontCrushPct: 10,
        rearCrushPct: 0,
        sideCrushPct: 0,
        windowsBroken: true,
        engineDisabled: false,
        wheelsDamaged: true,
        bodyDeformed: false,
        rolledOver: false,
        needsFireBrigade: false,
        immobilized: false,
        offRoad: false,
      },
    });
    const nextSave = {
      ...save,
      balance: 50000,
      bankBalance: 50000,
      ownedCars: [brokenWindowsCar],
    };

    const res = serviceOwnedCarTech(nextSave, brokenWindowsCar.id);
    expect(res.error).toBeUndefined();
    const serviced = res.nextState.ownedCars?.find((c) => c.id === brokenWindowsCar.id);
    expect(serviced?.damageState).toBeUndefined();
    expect(serviced?.tireHealthPct).toBe(100);
    expect(serviced?.techPct).toBe(100);
  });

  it('applyCompletedServiceOrderToCar clears damageState and uninsured track flags on full overhaul', () => {
    const damaged = makeTestCar({
      techPct: 40,
      hasTrackUninsuredDamage: true,
      trackUninsuredDamageCostPln: 5500,
      drivingProhibited: true,
      damageState: {
        frontCrushPct: 45,
        rearCrushPct: 10,
        sideCrushPct: 0,
        windowsBroken: true,
        engineDisabled: true,
        wheelsDamaged: true,
        bodyDeformed: true,
        rolledOver: false,
        needsFireBrigade: false,
        immobilized: true,
        offRoad: false,
      },
    });
    const order: MechanicServiceOrder = {
      id: 'ord_1',
      carId: damaged.id,
      carLabel: 'VW Golf GTI',
      facilityType: 'aso_centrum',
      facilityName: 'ASO VW',
      kind: 'repair',
      startedDate: '2026-06-01',
      startedTimeMinutes: 600,
      queueAheadCount: 0,
      queueWaitMinutes: 0,
      workDurationMinutes: 120,
      totalMinutes: 120,
      remainingMinutes: 0,
      isExpressPriority: false,
      status: 'completed',
      repairFaultIds: [],
      repairFullOverhaul: true,
      tuningModIds: [],
      costPaid: 5500,
      originalCost: 5500,
      summaryText: 'Pełna naprawa',
    };

    const restored = applyCompletedServiceOrderToCar(damaged, order);
    expect(restored.techPct).toBe(100);
    expect(restored.damageState).toBeUndefined();
    expect(restored.hasTrackUninsuredDamage).toBe(false);
    expect(restored.drivingProhibited).toBe(false);
  });

  it('callRoadsideAssistance unlocks immobilized/stalled car while leaving workshop warning flags', () => {
    const save = createNewSaveGame(1, 'Test Player', 22, { ...DEFAULT_START_PREFERENCES });
    const stalledCar = makeTestCar({
      fuelPct: 0,
      techPct: 24,
      drivingProhibited: true,
      damageState: {
        frontCrushPct: 28,
        rearCrushPct: 0,
        sideCrushPct: 0,
        windowsBroken: false,
        engineDisabled: true,
        wheelsDamaged: true,
        bodyDeformed: false,
        rolledOver: false,
        needsFireBrigade: false,
        immobilized: true,
        offRoad: false,
      },
    });
    const nextSave = {
      ...save,
      balance: 2000,
      bankBalance: 2000,
      ownedCars: [stalledCar],
    };

    const res = callRoadsideAssistance(nextSave, stalledCar.id, 'bank');
    expect(res.error).toBeUndefined();
    const assisted = res.nextState.ownedCars?.find((c) => c.id === stalledCar.id);
    expect(assisted?.fuelPct).toBeGreaterThanOrEqual(28);
    expect(assisted?.techPct).toBeGreaterThanOrEqual(48);
    expect(assisted?.damageState?.immobilized).toBe(false);
    expect(assisted?.damageState?.engineDisabled).toBe(false);
    expect(assisted?.damageState?.wheelsDamaged).toBe(true);
    expect(assisted?.drivingProhibited).toBe(false);
  });
});

describe('Dashboard Warning Lights (Kontrolki) Visibility on Damage', () => {
  it('shows no warning lights on a clean, fueled, undamaged car', () => {
    const cleanCar = makeTestCar({ fuelPct: 85, techPct: 100, tireHealthPct: 100 });
    const warnings = computeVehicleDashboardWarnings({
      car: cleanCar,
      fuelPct: 85,
      engineTempC: 90,
      currentDate: '2026-06-05',
    });
    expect(warnings).toEqual([]);
  });

  it('lights up warning icons immediately when damaged, overheated, or having worn tires', () => {
    const lightCrashCar = makeTestCar({
      techPct: 86,
      tireHealthPct: 52,
      damageState: {
        frontCrushPct: 14,
        rearCrushPct: 0,
        sideCrushPct: 0,
        windowsBroken: true,
        engineDisabled: false,
        wheelsDamaged: true,
        bodyDeformed: false,
        rolledOver: false,
        needsFireBrigade: false,
        immobilized: false,
        offRoad: false,
      },
    });
    const warnings = computeVehicleDashboardWarnings({
      car: lightCrashCar,
      fuelPct: 60,
      engineTempC: 109,
    });
    const ids = warnings.map((w) => w.id);
    expect(ids).toContain('check_engine');
    expect(ids).toContain('tires');
    expect(ids).toContain('temp_high');
  });

  it('lights up red wrench, oil, and battery warnings when engine is disabled', () => {
    const stalled = makeTestCar({
      techPct: 30,
      damageState: {
        frontCrushPct: 50,
        rearCrushPct: 0,
        sideCrushPct: 0,
        windowsBroken: true,
        engineDisabled: true,
        wheelsDamaged: false,
        bodyDeformed: true,
        rolledOver: false,
        needsFireBrigade: false,
        immobilized: true,
        offRoad: false,
      },
    });
    const warnings = computeVehicleDashboardWarnings({
      car: stalled,
      fuelPct: 50,
      engineTempC: 90,
    });
    const ids = warnings.map((w) => w.id);
    expect(ids).toContain('wrench_red');
    expect(ids).toContain('check_engine');
    expect(ids).toContain('oil');
    expect(ids).toContain('battery');
  });
});
