import { describe, expect, it } from 'vitest';
import {
  DEFAULT_START_PREFERENCES,
  JOBS_CATALOG,
  addDaysISO,
  addMonthsISO,
  addYearsISO,
  evaluateLicenseAgeEligibility,
  getExactAge,
  getJobShiftEndMinutes,
  getMonthEndISO,
  isJobWorkDay,
  isLastDayOfMonth,
} from '../catalog';
import {
  advanceDays,
  advanceGameMinutes,
  calculateJobPayroll,
  completeSchoolLesson,
  createNewSaveGame,
  getMinRewindDate,
  hireForJob,
  previewSchoolTimeSkip,
  quitCurrentJob,
  rewindDays,
  skipSchoolLesson,
  skipSchoolTime,
} from '../engine';
import {
  computePeselChecksum,
  generateUniquePesel,
  isValidPesel,
} from '../pesel';
import { getDailySchoolSchedule } from '../school';

describe('Date, Age, License & PESEL Simulation Utilities', () => {
  it('computes exact age including leap years and days until 18th birthday', () => {
    const exact14 = getExactAge('2012-09-01', '2026-09-01');
    expect(exact14.years).toBe(14);
    expect(exact14.months).toBe(0);
    expect(exact14.days).toBe(0);
    expect(exact14.daysUntil18).toBeGreaterThan(1400);

    const dayBefore18 = getExactAge('2008-09-15', '2026-09-14');
    expect(dayBefore18.years).toBe(17);
    expect(dayBefore18.months).toBe(11);
    expect(dayBefore18.daysUntil18).toBe(1);

    const on18 = getExactAge('2008-09-15', '2026-09-15');
    expect(on18.years).toBe(18);
    expect(on18.daysUntil18).toBe(0);
  });

  it('handles calendar boundaries and work-day schedules accurately', () => {
    expect(addDaysISO('2026-09-29', 3)).toBe('2026-10-02');
    expect(addMonthsISO('2026-01-31', 1)).toBe('2026-02-28');
    expect(getMonthEndISO('2028-02-10')).toBe('2028-02-29'); // leap year
    expect(isLastDayOfMonth('2026-09-30')).toBe(true);
    expect(isLastDayOfMonth('2026-09-29')).toBe(false);

    const shopClerk = JOBS_CATALOG.find((j) => j.id === 'shop_clerk')!;
    // 2026-09-01 is Tuesday (workday), 2026-09-06 is Sunday (not workday for Pn-Sob)
    expect(isJobWorkDay(shopClerk, '2026-09-01')).toBe(true);
    expect(isJobWorkDay(shopClerk, '2026-09-06')).toBe(false);
    expect(getJobShiftEndMinutes(shopClerk)).toBe(15 * 60);
  });

  it('evaluates driving license early-exam window (3 months prior) and full age pickup', () => {
    // 17y 9m: can enroll & take exam for cat B, cannot pick up document yet
    const earlyWindow = evaluateLicenseAgeEligibility('2008-12-01', '2026-09-01', 18, 3);
    expect(earlyWindow.canEnrollAndTakeExam).toBe(true);
    expect(earlyWindow.canPickupDocument).toBe(false);
    expect(earlyWindow.isInEarlyWindow).toBe(true);
    expect(earlyWindow.daysUntilEnroll).toBe(0);
    expect(earlyWindow.daysUntilFullAge).toBeGreaterThan(85);

    // 17y 8m: too early even for exam
    const tooEarly = evaluateLicenseAgeEligibility('2009-01-01', '2026-09-01', 18, 3);
    expect(tooEarly.canEnrollAndTakeExam).toBe(false);
    expect(tooEarly.canPickupDocument).toBe(false);
  });

  it('generates and validates 11-digit Polish PESEL numbers with century encoding', () => {
    const malePesel = generateUniquePesel({
      birthDate: '2012-09-01',
      playerName: 'Jan Kowalski',
      gender: 'male',
    });
    expect(isValidPesel(malePesel)).toBe(true);
    expect(malePesel).toMatch(/^122901/); // 2000s century offset +20 -> month 29
    expect(Number(malePesel[9]) % 2).toBe(1);

    const femalePesel = generateUniquePesel({
      birthDate: '1998-05-14',
      playerName: 'Anna Nowak',
      gender: 'female',
    });
    expect(isValidPesel(femalePesel)).toBe(true);
    expect(femalePesel).toMatch(/^980514/);
    expect(Number(femalePesel[9]) % 2).toBe(0);

    // Tampering with checksum invalidates PESEL
    const badCheck = (computePeselChecksum(malePesel.slice(0, 10)) + 1) % 10;
    expect(isValidPesel(`${malePesel.slice(0, 10)}${badCheck}`)).toBe(false);
  });
});

describe('Save Creation, Time Simulation & Rewind Mechanics', () => {
  it('initializes 14-year-old save with valid PESEL and school enrollment pending', () => {
    const save = createNewSaveGame(1, 'Kacper Zieliński', 14, DEFAULT_START_PREFERENCES);
    expect(save.playerName).toBe('Kacper Zieliński');
    expect(isValidPesel(save.pesel)).toBe(true);
    expect(getExactAge(save.birthDate, save.currentDate).years).toBe(14);
    expect(save.schoolEnrollmentPending).toBe(true);
    expect(save.hasCompletedPrimarySchool).toBe(true);
  });

  it('supports skipping school or starting as a graduated alumnus during character creation', () => {
    const skipped = createNewSaveGame(2, 'Adam Test', 18, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    expect(skipped.inSchool).toBe(false);
    expect(skipped.schoolEnrollmentPending).toBe(false);

    const graduated = createNewSaveGame(1, 'Marek Absolwent', 19, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'graduated',
      startSchoolProgramId: 'zaw_magazynier',
    });
    expect(graduated.graduatedHighSchool).toBe(true);
    expect(graduated.inSchool).toBe(false);
    expect((graduated.schoolDiplomas || []).length).toBeGreaterThanOrEqual(1);
    expect(graduated.secondarySchoolProgramId).toBe('zaw_magazynier');
  });

  it('advances days and minutes cleanly and restricts invalid rewinds', () => {
    const initial = createNewSaveGame(1, 'Jan Test', 20, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    const afterMinutes = advanceGameMinutes(initial, 120);
    expect(afterMinutes.currentTimeMinutes).toBe((initial.currentTimeMinutes + 120) % 1440);

    const afterDays = advanceDays(initial, 5, 'Testowy postęp czasu');
    expect(afterDays.currentDate).toBe(addDaysISO(initial.currentDate, 5));
    expect(afterDays.lastSummary?.daysAdvanced).toBe(5);
    expect(getMinRewindDate(afterDays)).toBe(addYearsISO(afterDays.birthDate, 10));

    // Rewinding back 1 day works; rewinding at minimum age floor returns unchanged state
    const rewound = rewindDays(afterDays, 'day');
    expect(rewound.currentDate).toBe(addDaysISO(afterDays.currentDate, -1));

    const atMinFloor = { ...initial, currentDate: getMinRewindDate(initial) };
    const blockedRewind = rewindDays(atMinFloor, 'day');
    expect(blockedRewind.currentDate).toBe(atMinFloor.currentDate);
  });
});

describe('School Lessons & Time-Skip Mechanics', () => {
  it('completes and skips lessons while enforcing daily limits and energy cost', () => {
    let save = createNewSaveGame(1, 'Uczeń Jan', 15, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'enroll',
      startSchoolProgramId: 'zaw_kucharz',
    });
    save = { ...save, energy: 90, knowledge: 20, grades: 3.5 };
    const schedule = getDailySchoolSchedule(save.currentDate, save.secondarySchoolProgramId);
    expect(schedule.length).toBeGreaterThanOrEqual(2);

    const completed = completeSchoolLesson(save, schedule[0].id, 'active');
    expect(completed.error).toBeUndefined();
    expect(completed.nextState.knowledge).toBe(25);
    expect(completed.nextState.energy).toBe(81);
    expect(completed.nextState.grades).toBeCloseTo(3.68, 2);

    // Duplicate completion on same day blocked
    const duplicate = completeSchoolLesson(completed.nextState, schedule[0].id, 'active');
    expect(duplicate.error).toBeDefined();

    // Skipping 1 lesson allowed, 2nd skip on same day blocked
    const firstSkip = skipSchoolLesson(completed.nextState, schedule[1].id);
    expect(firstSkip.error).toBeUndefined();
    if (schedule[2]) {
      const secondSkip = skipSchoolLesson(firstSkip.nextState, schedule[2].id);
      expect(secondSkip.error).toBeDefined();
    }
  });

  it('previews and executes school time skip across 18th birthday', () => {
    const save = createNewSaveGame(1, 'Piotr Licealista', 16, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'enroll',
      startSchoolProgramId: 'zaw_kucharz',
    });
    const preview = previewSchoolTimeSkip(save, 24);
    expect(preview.crosses18).toBe(true);
    expect(preview.newAge.years).toBeGreaterThanOrEqual(18);

    const skipped = skipSchoolTime(save, 24);
    expect(skipped.error).toBeUndefined();
    expect(skipped.daysSkipped).toBe(preview.daysToSkip);
    expect(getExactAge(skipped.nextState.birthDate, skipped.nextState.currentDate).years).toBeGreaterThanOrEqual(18);
  });
});

describe('Career Hiring, Payroll Taxes (PIT-0 vs Adult) & Bailiff Garnishment', () => {
  it('enforces age, knowledge, and criminal conviction restrictions on hiring', () => {
    const teen = createNewSaveGame(1, 'Młody Jan', 16, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    const etatAttempt = hireForJob(teen, 'shop_clerk');
    expect(etatAttempt.error).toBeDefined();

    const adultLowKnowledge = createNewSaveGame(2, 'Dorosły Jan', 22, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    const mechAttempt = hireForJob({ ...adultLowKnowledge, knowledge: 5 }, 'mechanic_etat');
    expect(mechAttempt.error).toBeDefined();

    const convicted = {
      ...adultLowKnowledge,
      knowledge: 40,
      legal: {
        ...adultLowKnowledge.legal!,
        verdicts: [
          {
            id: 'v1',
            caseNumber: 'II K 123/26',
            reason: 'Kradzież mienia',
            courtName: 'Sąd Rejonowy',
            issuedDate: adultLowKnowledge.currentDate,
            prisonDays: 0,
            fineAmount: 1500,
            status: 'completed' as const,
            isConviction: true,
          },
        ],
      },
    };
    const krkBlocked = hireForJob(convicted, 'shop_clerk');
    expect(krkBlocked.error).toContain('niekaralności');

    const hired = hireForJob({ ...adultLowKnowledge, knowledge: 40 }, 'mechanic_etat');
    expect(hired.error).toBeUndefined();
    expect(hired.nextState.currentJobId).toBe('mechanic_etat');

    const quit = quitCurrentJob(hired.nextState);
    expect(quit.nextState.currentJobId).toBeNull();
  });

  it('applies Polish PIT-0 tax rate under 26, higher tax at 26+, and 25% bailiff garnishment on collection loans', () => {
    const mechanicJob = JOBS_CATALOG.find((j) => j.id === 'mechanic_etat')!;
    const under26 = createNewSaveGame(1, 'Młody Mechanik', 22, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    const over26 = createNewSaveGame(2, 'Starszy Mechanik', 28, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });

    const common = {
      knowledge: mechanicJob.minKnowledge,
      monthsWorkedCurrentJob: 0,
      stress: 20,
      happiness: 60,
      equippedOutfitId: 'basic_tshirt' as const,
      equippedWatchId: null,
      graduatedHighSchool: false,
    };

    const payUnder26 = calculateJobPayroll({ ...under26, ...common }, mechanicJob);
    const payOver26 = calculateJobPayroll({ ...over26, ...common }, mechanicJob);

    expect(payUnder26.garnishment).toBe(0);
    expect(payUnder26.taxAndZus).toBeLessThan(payOver26.taxAndZus);
    expect(payUnder26.netPay).toBeGreaterThan(payOver26.netPay);
    // Etat under 26 has 14% tax/ZUS vs 24% at 26+
    expect(payUnder26.taxAndZus).toBeCloseTo(payUnder26.gross * 0.14, 1);
    expect(payOver26.taxAndZus).toBeCloseTo(payOver26.gross * 0.24, 1);

    // 25% bailiff garnishment when any loan is in 'collection'
    const garnishedState = {
      ...over26,
      ...common,
      bankLoans: [
        {
          id: 'loan_col',
          productId: 'cash_standard' as const,
          name: 'Kredyt windykacyjny',
          lender: 'mBank',
          principal: 10000,
          remainingBalance: 9000,
          apr: 15,
          totalMonths: 12,
          remainingMonths: 10,
          monthlyInstallment: 900,
          startDate: over26.currentDate,
          nextDueDate: over26.currentDate,
          missedPayments: 4,
          penaltyAccrued: 200,
          status: 'collection' as const,
        },
      ],
    };
    const payGarnished = calculateJobPayroll(garnishedState, mechanicJob);
    expect(payGarnished.garnishment).toBeGreaterThan(0);
    expect(payGarnished.garnishment).toBeCloseTo(payOver26.netPay * 0.25, 1);
    expect(payGarnished.netPay).toBeCloseTo(payOver26.netPay - payGarnished.garnishment, 1);
  });
});
