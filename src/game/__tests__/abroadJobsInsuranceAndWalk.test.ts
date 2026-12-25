import { describe, expect, it } from 'vitest';
import { JOBS_CATALOG } from '../catalog';
import { calculateJobPayroll, createNewSaveGame, useHospitalService } from '../engine';
import { calculateInsuredMedicalCost, getPlayerHealthInsuranceStatus } from '../healthInsurance';
import { getEmployerWorkScheduleRules, isOlxEmploymentCashUnregistered } from '../olxWorkShift';

describe('OLX abroad jobs, black-market contracts & contract-based health insurance', () => {
  it('provides abroad jobs with much higher pay than Poland, up to 14h/day, weekends, and black-market option', () => {
    const abroadJobs = JOBS_CATALOG.filter((j) => j.isAbroad);
    expect(abroadJobs.length).toBeGreaterThanOrEqual(8);

    const polishEtatJobs = JOBS_CATALOG.filter((j) => !j.isAbroad && j.category === 'etat');
    const avgPolandGross =
      polishEtatJobs.reduce((acc, j) => acc + j.grossMonthly, 0) / Math.max(1, polishEtatJobs.length);
    const avgAbroadGross =
      abroadJobs.reduce((acc, j) => acc + j.grossMonthly, 0) / Math.max(1, abroadJobs.length);

    expect(avgAbroadGross).toBeGreaterThan(avgPolandGross * 1.8);

    for (const job of abroadJobs) {
      expect(job.allowWeekends).toBe(true);
      expect(job.maxDailyHours).toBe(14);
      expect(job.supportsBlackMarketContract).toBe(true);
      const rules = getEmployerWorkScheduleRules(job);
      expect(rules.maxDailyHours).toBe(14);
      expect(rules.allowWeekends).toBe(true);
    }
  });

  it('pays significantly more net cash when working "na czarno" than on "umowa" for the same abroad job', () => {
    const baseSave = {
      ...createNewSaveGame(1, 'Jan Test', 31),
      currentDate: '2026-06-15',
      birthDate: '1995-05-10',
      inSchool: false,
      knowledge: 60,
      balance: 100000,
      bankBalance: 100000,
      cashBalance: 1000,
    };
    const job = JOBS_CATALOG.find((j) => j.id === 'abroad_de_construction')!;

    const umowaSave = {
      ...baseSave,
      currentJobId: job.id,
      olxEmploymentContract: {
        jobId: job.id,
        employer: job.employer,
        jobTitle: job.title,
        category: 'etat' as const,
        payoutMethod: 'bank' as const,
        shiftMode: 'single' as const,
        shiftModeLabel: '1 zmiana',
        workStartHour: 6,
        workEndHour: 18,
        dailyHours: 12,
        employerMinHours: 6,
        employerWindowLabel: '05:00–23:00',
        noticePeriodLabel: '2 tygodnie',
        signedAtDate: '2026-06-15',
        signerName: 'Jan Test',
        contractType: 'umowa' as const,
        isAbroad: true,
        country: 'Niemcy',
        workWeekends: true,
      },
    };
    const blackSave = {
      ...umowaSave,
      olxEmploymentContract: {
        ...umowaSave.olxEmploymentContract,
        payoutMethod: 'cash' as const,
        contractType: 'na_czarno' as const,
      },
    };

    const umowaPayroll = calculateJobPayroll(umowaSave, job);
    const blackPayroll = calculateJobPayroll(blackSave, job);

    expect(blackPayroll.taxAndZus).toBe(0);
    expect(blackPayroll.netPay).toBeGreaterThan(umowaPayroll.netPay * 1.5);
    expect(
      isOlxEmploymentCashUnregistered(
        {
          key: `catalog:${job.id}`,
          kind: 'catalog',
          title: job.title,
          employer: job.employer,
          workplace2dJobId: 'construction_helper',
          baseMonthlyNetPln: blackPayroll.netPay,
          scheduleLabel: '12h',
          catalogJob: job,
        },
        blackSave
      )
    ).toBe(true);
  });

  it('gives 0 zł free medical treatment with signed contract (Poland or abroad), and huge bills when working na_czarno abroad', () => {
    const baseAdult = {
      ...createNewSaveGame(1, 'Anna Test', 32),
      currentDate: '2026-06-15',
      birthDate: '1994-03-01',
      inSchool: false,
      balance: 100000,
      bankBalance: 100000,
      cashBalance: 5000,
    };

    const plJob = JOBS_CATALOG.find((j) => j.id === 'logistics')!;
    const abroadJob = JOBS_CATALOG.find((j) => j.id === 'abroad_ch_cnc')!;

    // 1. Poland signed contract -> 0 zł free treatment
    const plInsured = {
      ...baseAdult,
      currentJobId: plJob.id,
      olxEmploymentContract: {
        jobId: plJob.id,
        employer: plJob.employer,
        jobTitle: plJob.title,
        category: 'etat' as const,
        payoutMethod: 'bank' as const,
        shiftMode: 'single' as const,
        shiftModeLabel: '1 zmiana',
        workStartHour: 8,
        workEndHour: 16,
        dailyHours: 8,
        employerMinHours: 6,
        employerWindowLabel: '06:00–22:00',
        noticePeriodLabel: '1 miesiąc',
        signedAtDate: '2026-06-15',
        signerName: 'Anna Test',
        contractType: 'umowa' as const,
      },
    };
    expect(getPlayerHealthInsuranceStatus(plInsured).insured).toBe(true);
    const plHospital = useHospitalService(plInsured, 'detox', 'bank');
    expect(plHospital.error).toBeUndefined();
    expect(plHospital.nextState.bankBalance).toBe(100000);

    // 2. Abroad signed contract -> 0 zł free treatment
    const abroadInsured = {
      ...plInsured,
      currentJobId: abroadJob.id,
      olxEmploymentContract: {
        ...plInsured.olxEmploymentContract,
        jobId: abroadJob.id,
        employer: abroadJob.employer,
        jobTitle: abroadJob.title,
        isAbroad: true,
        country: 'Szwajcaria',
        contractType: 'umowa' as const,
      },
    };
    expect(getPlayerHealthInsuranceStatus(abroadInsured).insured).toBe(true);
    const abroadFreeRes = useHospitalService(abroadInsured, 'private_iv', 'bank');
    expect(abroadFreeRes.error).toBeUndefined();
    expect(abroadFreeRes.nextState.bankBalance).toBe(100000);

    // 3. Abroad "na czarno" -> NO insurance, HUGE bills!
    const abroadBlack = {
      ...abroadInsured,
      olxEmploymentContract: {
        ...abroadInsured.olxEmploymentContract,
        payoutMethod: 'cash' as const,
        contractType: 'na_czarno' as const,
      },
    };
    const status = getPlayerHealthInsuranceStatus(abroadBlack);
    expect(status.insured).toBe(false);
    expect(status.isAbroadUninsured).toBe(true);

    const sorBill = calculateInsuredMedicalCost(abroadBlack, 0, {
      serviceId: 'nfz_free',
      isHospitalSor: true,
    });
    expect(sorBill.costPln).toBeGreaterThanOrEqual(6500);

    const detoxRes = useHospitalService(abroadBlack, 'detox', 'bank');
    expect(detoxRes.error).toBeUndefined();
    const charged = 100000 - (detoxRes.nextState.bankBalance ?? 0);
    expect(charged).toBeGreaterThanOrEqual(13000);
  });
});
