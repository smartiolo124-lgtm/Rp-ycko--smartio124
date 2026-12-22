import { describe, expect, it, vi } from 'vitest';
import {
  applyBikScoreDelta,
  applyForOverdraftFacility,
  bik100ToScore850,
  calculateScheduleMetrics,
  computePersonalFinancialProfile,
  drawFromOverdraft,
  executeCreditApplication,
  getBikScore0to100,
  makeEarlyLoanRepayment,
  repayOverdraft,
  score850ToBik100,
  simulateCreditApplication,
} from '../bankingSystem';
import {
  BUSINESS_INDUSTRIES,
  MBIZNES_BRANCH_DOCUMENTS,
  computePlotDailyFinancials,
  getBusinessPlotById,
  getPlotUpgradeCost,
  isIndustrySynergyMatch,
} from '../business';
import { TOTAL_CASINO_CATEGORIES } from '../casinoCatalog';
import {
  PLINKO_BUCKETS,
  PLINKO_ROWS,
  SLOT_PAYLINES,
  dropPlinkoMath,
  spinBonusBuyMath,
  spinRouletteMath,
  spinSlotMath,
} from '../casinoMath';
import {
  DEFAULT_START_PREFERENCES,
  calculateMonthlyInstallment,
} from '../catalog';
import {
  buyBusinessPlot,
  configureBusinessPlotActivity,
  createNewSaveGame,
  finalizeMBiznesInBranch,
  hireBusinessPlotEmployee,
  hireForJob,
  signMBiznesBranchDocument,
  startMBiznesApplication,
  toggleBusinessPlotOpen,
  upgradeBusinessPlotLevel,
} from '../engine';
import {
  BUILDING_BLUEPRINTS,
  CURATED_LAND_OFFERS,
  buyLandPlot,
  demolishPlotRuin,
  ensureCustomPropertyState,
  evaluateLandPlotPlacement,
  startBuildingConstruction,
} from '../customPropertiesEngine';
import {
  purchaseVehicleTheftPolicy,
  quoteVehicleTheftInsurance,
} from '../vehicleInsuranceSystem';

describe('Loan Amortization & Banking Credit System', () => {
  it('computes equal vs decreasing installment schedules accurately', () => {
    // 0% APR divides principal evenly
    expect(calculateMonthlyInstallment(12000, 0, 12)).toBe(1000);

    const equal = calculateScheduleMetrics(24000, 12, 24, 'equal');
    const decreasing = calculateScheduleMetrics(24000, 12, 24, 'decreasing');

    expect(decreasing.firstMonthlyInstallment).toBeGreaterThan(equal.firstMonthlyInstallment);
    expect(decreasing.totalInterestPln).toBeLessThan(equal.totalInterestPln);
    expect(decreasing.totalRepaymentPln).toBeCloseTo(24000 + decreasing.totalInterestPln, 1);
  });

  it('converts between 300-850 score and 0-100 BIK and clamps deltas', () => {
    expect(score850ToBik100(300)).toBe(0);
    expect(score850ToBik100(850)).toBe(100);
    expect(bik100ToScore850(0)).toBe(300);
    expect(bik100ToScore850(100)).toBe(850);

    const save = createNewSaveGame(1, 'Kredytobiorca', 25, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    const boosted = applyBikScoreDelta(save, 500, {
      eventType: 'on_time_payment',
      title: 'Test max',
      detail: 'Test clamp',
    });
    expect(getBikScore0to100(boosted)).toBe(100);

    const dropped = applyBikScoreDelta(boosted, -500, {
      eventType: 'late_payment',
      title: 'Test min',
      detail: 'Test clamp',
    });
    expect(getBikScore0to100(dropped)).toBe(0);
  });

  it('rejects minors and approves employed adults with healthy BIK, then supports early repayment', () => {
    const minor = createNewSaveGame(1, 'Nieletni', 17, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    const minorSim = simulateCreditApplication(minor, {
      offerId: 'cash_standard',
      amount: 5000,
      termMonths: 12,
      installmentType: 'equal',
    });
    expect(minorSim.approved).toBe(false);

    let adult = createNewSaveGame(2, 'Pracownik Etatowy', 26, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    adult = {
      ...adult,
      knowledge: 60,
      balance: 8000,
      bankBalance: 8000,
      creditScore: 700,
      banking: {
        ...adult.banking!,
        bikScore: 75,
      },
    };
    adult = hireForJob(adult, 'mechanic_etat').nextState;
    adult = { ...adult, monthsWorkedCurrentJob: 6 };

    const profile = computePersonalFinancialProfile(adult);
    expect(profile.hasFullTimeJob).toBe(true);
    expect(profile.monthlyJobIncomeNet).toBeGreaterThan(3000);

    const exec = executeCreditApplication(adult, {
      offerId: 'cash_standard',
      amount: 10000,
      termMonths: 12,
      installmentType: 'equal',
    });
    expect(exec.approved).toBe(true);
    expect(exec.nextState.bankLoans.length).toBe(1);
    expect(exec.nextState.balance).toBeGreaterThan(adult.balance);

    const loanId = exec.nextState.bankLoans[0].id;
    const bikBeforePayoff = getBikScore0to100(exec.nextState);

    // Give enough bank balance to settle loan completely in early repayment
    const funded = { ...exec.nextState, balance: 25000, bankBalance: 25000 };
    const payoff = makeEarlyLoanRepayment(funded, loanId, { mode: 'full' });
    expect(payoff.error).toBeUndefined();
    expect(payoff.nextState.bankLoans[0].status).toBe('paid');
    expect(payoff.nextState.bankLoans[0].remainingBalance).toBe(0);
    expect(getBikScore0to100(payoff.nextState)).toBeGreaterThanOrEqual(bikBeforePayoff);
  });

  it('manages personal overdraft facility application, draw, overdraw guard, and repayment', () => {
    let adult = createNewSaveGame(1, 'Klient Debetu', 26, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    adult = {
      ...adult,
      knowledge: 50,
      balance: 3000,
      bankBalance: 3000,
      savingsBalance: 4000,
      creditScore: 680,
      banking: { ...adult.banking!, bikScore: 70 },
    };
    adult = hireForJob(adult, 'mechanic_etat').nextState;

    const granted = applyForOverdraftFacility(adult, 'personal', 'mbank', 4000);
    expect(granted.approved).toBe(true);
    expect(granted.nextState.banking?.personalOverdraft.active).toBe(true);
    expect(granted.nextState.banking?.personalOverdraft.limitPln).toBe(4000);

    const overDraw = drawFromOverdraft(granted.nextState, 'personal', 5000);
    expect(overDraw.error).toBeDefined();

    const draw = drawFromOverdraft(granted.nextState, 'personal', 1200);
    expect(draw.error).toBeUndefined();
    expect(draw.nextState.balance).toBe(4200);
    expect(draw.nextState.banking?.personalOverdraft.usedPln).toBe(1200);

    const repay = repayOverdraft(draw.nextState, 'personal', 1200);
    expect(repay.error).toBeUndefined();
    expect(repay.nextState.balance).toBe(3000);
    expect(repay.nextState.banking?.personalOverdraft.usedPln).toBe(0);
  });
});

describe('Business Plot Synergy & Daily Financials', () => {
  it('computes synergy match, upgrade scaling, and zeroed income when closed', () => {
    const farmPlot = getBusinessPlotById('plot_lipowa_farm');
    expect(isIndustrySynergyMatch(farmPlot, 'cattle_farm')).toBe(true);
    expect(isIndustrySynergyMatch(farmPlot, 'it_software_house')).toBe(false);

    expect(getPlotUpgradeCost(1)).toBe(38000);
    expect(getPlotUpgradeCost(2)).toBeGreaterThan(getPlotUpgradeCost(1));

    const closed = computePlotDailyFinancials(
      farmPlot,
      {
        plotId: farmPlot.id,
        purchasedDate: '2026-09-01',
        purchasePrice: farmPlot.price,
        industryId: 'cattle_farm',
        level: 1,
        employees: 2,
        reputation: 70,
        isOpen: false,
        totalRevenueEarned: 0,
        totalNetProfitEarned: 0,
      },
      'jdg'
    );
    expect(closed.dailyRevenue).toBe(0);
    expect(closed.dailyCost).toBe(0);
    expect(closed.dailyNet).toBe(0);
  });

  it('applies synergy (+20%), legal form (+8% sp. z o.o.), staff wages, and active crisis multipliers', () => {
    const farmPlot = getBusinessPlotById('plot_lipowa_farm');
    const cattleInd = BUSINESS_INDUSTRIES.find((i) => i.id === 'cattle_farm')!;
    const ownedPlot = {
      plotId: farmPlot.id,
      purchasedDate: '2026-09-01',
      purchasePrice: farmPlot.price,
      industryId: 'cattle_farm' as const,
      level: 2,
      employees: 2,
      reputation: 75,
      isOpen: true,
      totalRevenueEarned: 0,
      totalNetProfitEarned: 0,
    };

    const jdg = computePlotDailyFinancials(farmPlot, ownedPlot, 'jdg');
    const spZoo = computePlotDailyFinancials(farmPlot, ownedPlot, 'sp_zoo');

    expect(jdg.synergyBonusPct).toBe(20);
    expect(jdg.monthlyEmployeeWages).toBe(2 * cattleInd.employeeMonthlyWage);
    expect(jdg.dailyPayrollReserve).toBe(Math.round((2 * cattleInd.employeeMonthlyWage) / 30));
    expect(jdg.dailyNet).toBe(jdg.dailyRevenue - jdg.dailyCost);
    expect(spZoo.dailyRevenue).toBeGreaterThan(jdg.dailyRevenue);

    const withCrisis = computePlotDailyFinancials(farmPlot, ownedPlot, 'jdg', {
      id: 'equipment_breakdown',
      title: 'Awaria chłodni',
      categoryLabel: 'Awaria techniczna',
      severity: 'high',
      description: 'Spadek popytu i wyższe koszty energii',
      startedDate: '2026-09-05',
      totalDays: 5,
      daysLeft: 3,
      revenueMultiplier: 0.7,
      operatingCostMultiplier: 1.4,
      dailyExtraDrainPln: 0,
      dailyReputationDrop: 2,
      fullFixCost: 5000,
      partialFixCost: 2000,
      initialDamagePln: 1500,
      affectedPlotId: farmPlot.id,
    });
    expect(withCrisis.crisisActiveHere).toBe(true);
    expect(withCrisis.dailyRevenue).toBeLessThan(jdg.dailyRevenue);
    expect(withCrisis.dailyOperatingCost).toBeGreaterThan(jdg.dailyOperatingCost);
  });
});

describe('Vehicle Theft Insurance & Casino Math Invariants', () => {
  it('quotes lower monthly rate for secured 12-month policies and prevents duplicate active policies', () => {
    const basic1m = quoteVehicleTheftInsurance({
      insurerId: 'pzu_autoprotect',
      durationMonths: 1,
      coversContents: false,
      vehicleValuePln: 100000,
      vehicleKind: 'car',
      hasAlarm: false,
      hasImmobilizer: false,
      ownerAgeYears: 30,
    });
    const secured12m = quoteVehicleTheftInsurance({
      insurerId: 'pzu_autoprotect',
      durationMonths: 12,
      coversContents: false,
      vehicleValuePln: 100000,
      vehicleKind: 'car',
      hasAlarm: true,
      hasImmobilizer: true,
      ownerAgeYears: 30,
    });
    expect(secured12m.monthlyEquivalentPln).toBeLessThan(basic1m.monthlyEquivalentPln);
    expect(basic1m.coverageLimitPln).toBe(100000);
    expect(basic1m.deductiblePln).toBe(5000); // 5% deductible

    let save = createNewSaveGame(1, 'Właściciel Auta', 26, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    save = {
      ...save,
      balance: 20000,
      bankBalance: 20000,
      ownedCars: [
        {
          id: 'car_test_1',
          config: {
            id: 'test_sedan',
            brand: 'Skoda',
            modelName: 'Octavia',
            bodyStyle: 'sedan',
            basePrice: 80000,
            hp: 150,
            topSpeed: 215,
            accelSec: 8.5,
            fuelConsumption: 6.2,
            segment: 'średni',
            emoji: '🚗',
            accentHex: '#2563eb',
          } as any,
          year: 2021,
          mileageKm: 45000,
          purchasePrice: 75000,
          currentValue: 75000,
          purchasedDate: save.currentDate,
          plateNumber: 'WX 1234A',
          paintHex: '#2563eb',
          conditionPct: 95,
          engineHealthPct: 96,
          fuelPct: 80,
          hasAlarm: true,
          hasImmobilizer: true,
        } as any,
      ],
    };

    const bought = purchaseVehicleTheftPolicy(save, {
      vehicleId: 'car_test_1',
      insurerId: 'pzu_autoprotect',
      durationMonths: 6,
      coversContents: true,
      payMethod: 'bank',
    });
    expect(bought.error).toBeUndefined();
    expect(bought.policy).toBeDefined();
    expect(bought.nextState.balance).toBe(20000 - bought.policy!.premiumPaidPln);

    // Second active policy on same vehicle must be rejected
    const duplicate = purchaseVehicleTheftPolicy(bought.nextState, {
      vehicleId: 'car_test_1',
      insurerId: 'warta_kradziez',
      durationMonths: 1,
      coversContents: false,
      payMethod: 'bank',
    });
    expect(duplicate.error).toBeDefined();
  });

  it('produces consistent Plinko, French Roulette La Partage, Slot & Bonus Buy math', () => {
    const plinko = dropPlinkoMath(100);
    expect(plinko.path).toHaveLength(PLINKO_ROWS);
    expect(plinko.bucketIndex).toBe(plinko.path.reduce((a, b) => a + b, 0));
    expect(plinko.multiplier).toBe(PLINKO_BUCKETS[plinko.bucketIndex]);
    expect(plinko.payout).toBeCloseTo(100 * plinko.multiplier, 2);
    expect(plinko.net).toBeCloseTo(plinko.payout - 100, 2);

    const anySlot = TOTAL_CASINO_CATEGORIES[0].games[0];

    // Mock crypto.getRandomValues to force 0 on Roulette and dead-spin on Slot
    const originalCrypto = globalThis.crypto;
    const mockGetRandomValues = vi.fn((arr: Uint32Array) => {
      arr[0] = 0;
      return arr;
    });
    Object.defineProperty(globalThis, 'crypto', {
      value: { getRandomValues: mockGetRandomValues },
      configurable: true,
    });

    try {
      const frenchGame = { ...anySlot, mechanic: 'roulette' as const, rouletteVariant: 'french' as const };
      const laPartage = spinRouletteMath(frenchGame, 'red', 7, 100, { daily: 5000, grand: 100000 });
      expect(laPartage.drawnNumber).toBe(0);
      expect(laPartage.isLaPartageRefund).toBe(true);
      expect(laPartage.payout).toBe(50);
      expect(laPartage.net).toBe(-50);

      const deadSpin = spinSlotMath(anySlot, 10, { daily: 5000, grand: 100000 });
      expect(deadSpin.tier).toBe('dead');
      expect(deadSpin.payout).toBe(0);
      expect(deadSpin.winningLines).toHaveLength(0);
      // Verify no accidental 3-in-a-row line exists on dead spin grid
      const hasAccidentalLine = SLOT_PAYLINES.some((line) => {
        const a = deadSpin.grid[line[0][0]][line[0][1]];
        const b = deadSpin.grid[line[1][0]][line[1][1]];
        const c = deadSpin.grid[line[2][0]][line[2][1]];
        return a === b && b === c;
      });
      expect(hasAccidentalLine).toBe(false);

      const bonusBuy = spinBonusBuyMath({ ...anySlot, bonusBuyMultiplier: 80 }, 10, {
        daily: 5000,
        grand: 100000,
      });
      expect(bonusBuy.isBonusBuy).toBe(true);
      expect(bonusBuy.totalCost).toBe(800);
      expect(bonusBuy.net).toBeCloseTo(bonusBuy.payout - bonusBuy.totalCost, 2);
    } finally {
      Object.defineProperty(globalThis, 'crypto', {
        value: originalCrypto,
        configurable: true,
      });
    }
  });
});

describe('Moja Firma Complete Lifecycle (Docs, Ready Premises & Land/Builder)', () => {
  it('creates company application, signs all 7 documents, activates firm, and manages a ready-made premise', () => {
    let save = createNewSaveGame(1, 'Adam Nowak', 28, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    save = { ...save, balance: 1500000, bankBalance: 1500000 };

    const appRes = startMBiznesApplication(save, {
      companyName: 'Nowak Auto-Moto',
      legalForm: 'jdg',
      taxForm: 'liniowy_19',
      primaryIndustryId: 'auto_mechanic',
      activityDescription: 'Mechanika i serwis pojazdów',
    });
    expect(appRes.ok).toBe(true);
    expect(appRes.nextState.business?.status).toBe('pending_branch_signing');

    // Cannot finalize before signing all 7 documents
    const earlyFinalize = finalizeMBiznesInBranch(appRes.nextState);
    expect(earlyFinalize.ok).toBe(false);

    let signedState = appRes.nextState;
    for (const doc of MBIZNES_BRANCH_DOCUMENTS) {
      const signRes = signMBiznesBranchDocument(signedState, doc.id, 'Adam Nowak');
      expect(signRes.ok).toBe(true);
      signedState = signRes.nextState;
    }

    const activeRes = finalizeMBiznesInBranch(signedState);
    expect(activeRes.ok).toBe(true);
    expect(activeRes.nextState.business?.status).toBe('active');
    expect(activeRes.nextState.business?.nip).toBeTruthy();

    // Buy a ready-made premise and launch industry
    const buyReady = buyBusinessPlot(activeRes.nextState, 'plot_city_west_osiedle', 'personal_bank');
    expect(buyReady.ok).toBe(true);
    expect(buyReady.nextState.business?.ownedPlots).toHaveLength(1);

    const launch = configureBusinessPlotActivity(
      buyReady.nextState,
      'plot_city_west_osiedle',
      'auto_mechanic',
      'Nowak Warsztat Zachód'
    );
    expect(launch.ok).toBe(true);
    expect(launch.nextState.business?.ownedPlots[0].isOpen).toBe(true);

    const hired = hireBusinessPlotEmployee(launch.nextState, 'plot_city_west_osiedle');
    expect(hired.ok).toBe(true);
    expect(hired.nextState.business?.ownedPlots[0].employees).toBe(1);

    const upgraded = upgradeBusinessPlotLevel(hired.nextState, 'plot_city_west_osiedle');
    expect(upgraded.ok).toBe(true);
    expect(upgraded.nextState.business?.ownedPlots[0].level).toBe(2);

    const paused = toggleBusinessPlotOpen(upgraded.nextState, 'plot_city_west_osiedle');
    expect(paused.ok).toBe(true);
    expect(paused.nextState.business?.ownedPlots[0].isOpen).toBe(false);
  });

  it('buys a land plot and starts constructing a new commercial building', () => {
    let save = createNewSaveGame(2, 'Karolina Zielińska', 30, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    save = { ...save, balance: 3000000, bankBalance: 3000000 };

    const offer =
      CURATED_LAND_OFFERS.find(
        (o) => evaluateLandPlotPlacement(save, o.x, o.y, o.w, o.h, 0, o.hasDemolitionRuin).valid
      ) || CURATED_LAND_OFFERS[1];
    const landRes = buyLandPlot(save, {
      name: offer.name,
      centerX: offer.x,
      centerY: offer.y,
      widthPx: offer.w,
      heightPx: offer.h,
      rotationDeg: 0,
      hasDemolitionRuin: offer.hasDemolitionRuin,
      useBankLoan: false,
    });
    expect(landRes.ok).toBe(true);
    expect(landRes.plotId).toBeTruthy();

    let nextState = landRes.nextState;
    const plotId = landRes.plotId!;
    const propBefore = ensureCustomPropertyState(nextState);
    const boughtPlot = propBefore.plots.find((p) => p.id === plotId)!;
    if (boughtPlot.hasDemolitionRuin) {
      const demo = demolishPlotRuin(nextState, plotId);
      expect(demo.ok).toBe(true);
      nextState = demo.nextState;
    }

    const blueprint = BUILDING_BLUEPRINTS.find((b) => b.id === 'moto_autokomis')!;
    const buildRes = startBuildingConstruction(
      nextState,
      plotId,
      blueprint.id,
      'Mój Nowy Autokomis',
      {
        sizeScale: 'standard',
        floors: 1,
        facadeHex: blueprint.defaultFacadeHex,
        roofHex: blueprint.defaultRoofHex,
        gateStyle: 'segmentowa',
        windowStyle: 'panoramic',
        surface: 'kostka',
        hasFence: true,
        hasLighting: true,
        hasCctv: true,
        hasAutoGate: false,
        hasSignage: true,
        hasCustomerOffice: true,
        coveredParking: false,
        hasTicketMachine: false,
        hasBarrier: false,
        contractorMode: 'crew',
      },
      0
    );
    expect(buildRes.ok).toBe(true);
    const propAfter = ensureCustomPropertyState(buildRes.nextState);
    expect(propAfter.plots.find((p) => p.id === plotId)?.building?.name).toBe('Mój Nowy Autokomis');
  });
});

