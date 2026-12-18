import { addDaysISO } from './catalog';
import { closeActiveCareerEntry } from './careerHistory';
import { applyHappinessDelta } from './happiness';
import { getInteractiveJobsState } from './interactiveJobs';
import { JobOffer, LifeEventItem, SaveGame } from './types';

export interface JobCareerRecord {
  rankIndex: number; // 0..4 (5-tier ladder per job!)
  xp: number; // cumulative XP toward next promotion
  warnings: number; // 0..3 disciplinary strikes
  firedUntilDate?: string | null; // cooldown ISO date before employer will re-hire
  firedCount: number;
  lastPromotionDate?: string | null;
  lastFiredDate?: string | null;
  lastFiredReason?: string | null;
  lastPerformanceGrade?: string | null;
  totalShifts: number;
}

export const JOB_RANK_PAY_MULTIPLIERS = [1.0, 1.14, 1.3, 1.48, 1.7] as const;
export const JOB_RANK_XP_THRESHOLDS = [0, 80, 180, 320, 500] as const;
export const MAX_JOB_WARNINGS = 3;

const CUSTOM_JOB_LADDERS: Record<string, readonly [string, string, string, string, string]> = {
  kiosk_clerk: [
    'Praktykant w kiosku',
    'Sprzedawca prasowy',
    'Starszy sprzedawca',
    'Zastępca kierownika',
    'Menadżer punktu Ruchu',
  ],
  mcdonalds_crew: [
    'Członek załogi (Crew)',
    'Trener stanowiskowy',
    'Lider zmiany (Shift Lead)',
    'Zastępca kierownika',
    'Kierownik restauracji',
  ],
  cleaner_service: [
    'Pomoc porządkowa',
    'Specjalista ds. czystości',
    'Brygadzista / Brygadzistka',
    'Koordynator obiektu',
    'Kierownik serwisu czystości',
  ],
  security_guard: [
    'Pracownik ochrony',
    'Starszy wartownik',
    'Operator monitoringu CCTV',
    'Dowódca zmiany',
    'Szef ochrony obiektu',
  ],
  zabka_2d: [
    'Kasjer (Nowy / Próbny)',
    'Kasjer-Sprzedawca',
    'Starszy Kasjer',
    'Zastępca Kierownika',
    'Kierownik Sklepu Żabka',
  ],
  inpost_2d: [
    'Nowy Kurier',
    'Kurier Rejonowy',
    'Starszy Kurier',
    'Lider Sortowni',
    'Koordynator Floty InPost',
  ],
};

const DEFAULT_ETAT_LADDER: readonly [string, string, string, string, string] = [
  'Młodszy specjalista (Junior)',
  'Specjalista',
  'Starszy specjalista (Senior)',
  'Lider zespołu (Team Lead)',
  'Kierownik działu',
];

const DEFAULT_CASUAL_LADDER: readonly [string, string, string, string, string] = [
  'Pomocnik',
  'Pracownik zmiany',
  'Starszy pracownik',
  'Brygadzista',
  'Koordynator zmiany',
];

export function getJobLadder(
  jobId: string,
  category: 'dorywcza' | 'etat' = 'dorywcza'
): readonly [string, string, string, string, string] {
  return CUSTOM_JOB_LADDERS[jobId] ?? (category === 'etat' ? DEFAULT_ETAT_LADDER : DEFAULT_CASUAL_LADDER);
}

export function getJobCareerRecord(save: SaveGame, jobId: string): JobCareerRecord {
  const raw = save.jobCareer?.[jobId];
  if (!raw || typeof raw !== 'object') {
    return {
      rankIndex: 0,
      xp: 0,
      warnings: 0,
      firedUntilDate: null,
      firedCount: 0,
      lastPromotionDate: null,
      lastFiredDate: null,
      lastFiredReason: null,
      lastPerformanceGrade: null,
      totalShifts: 0,
    };
  }
  return {
    rankIndex: Math.max(0, Math.min(4, Math.floor(raw.rankIndex || 0))),
    xp: Math.max(0, Math.round(raw.xp || 0)),
    warnings: Math.max(0, Math.min(MAX_JOB_WARNINGS, Math.floor(raw.warnings || 0))),
    firedUntilDate: typeof raw.firedUntilDate === 'string' ? raw.firedUntilDate : null,
    firedCount: Math.max(0, Math.floor(raw.firedCount || 0)),
    lastPromotionDate: typeof raw.lastPromotionDate === 'string' ? raw.lastPromotionDate : null,
    lastFiredDate: typeof raw.lastFiredDate === 'string' ? raw.lastFiredDate : null,
    lastFiredReason: typeof raw.lastFiredReason === 'string' ? raw.lastFiredReason : null,
    lastPerformanceGrade: typeof raw.lastPerformanceGrade === 'string' ? raw.lastPerformanceGrade : null,
    totalShifts: Math.max(0, Math.floor(raw.totalShifts || 0)),
  };
}

export function getJobRankInfo(
  save: SaveGame,
  jobId: string,
  category: 'dorywcza' | 'etat' = 'dorywcza'
) {
  const rec = getJobCareerRecord(save, jobId);
  const ladder = getJobLadder(jobId, category);
  const rankTitle = ladder[rec.rankIndex] ?? ladder[0];
  const nextRankTitle = rec.rankIndex < 4 ? ladder[rec.rankIndex + 1] : null;
  const payMultiplier = JOB_RANK_PAY_MULTIPLIERS[rec.rankIndex] ?? 1.0;
  const nextXpTarget = rec.rankIndex < 4 ? JOB_RANK_XP_THRESHOLDS[rec.rankIndex + 1] : null;
  const currentThreshold = JOB_RANK_XP_THRESHOLDS[rec.rankIndex] ?? 0;
  const progressPct =
    nextXpTarget !== null
      ? Math.max(0, Math.min(100, Math.round(((rec.xp - currentThreshold) / Math.max(1, nextXpTarget - currentThreshold)) * 100)))
      : 100;
  const isBlockedFired = Boolean(rec.firedUntilDate && rec.firedUntilDate > save.currentDate);
  const canRequestPromotion = nextXpTarget !== null && rec.xp >= nextXpTarget && rec.warnings === 0;

  return {
    record: rec,
    rankTitle,
    nextRankTitle,
    payMultiplier,
    nextXpTarget,
    progressPct,
    isBlockedFired,
    canRequestPromotion,
  };
}

export function isJobBlockedByFiring(save: SaveGame, jobId: string): {
  blocked: boolean;
  untilDate: string | null;
  reason: string | null;
} {
  const rec = getJobCareerRecord(save, jobId);
  if (rec.firedUntilDate && rec.firedUntilDate > save.currentDate) {
    return {
      blocked: true,
      untilDate: rec.firedUntilDate,
      reason: rec.lastFiredReason || 'Zwolnienie dyscyplinarne',
    };
  }
  return { blocked: false, untilDate: null, reason: null };
}

function makeLifeEvent(
  date: string,
  title: string,
  description: string,
  tone: 'positive' | 'neutral' | 'warning' | 'negative'
): LifeEventItem {
  return {
    id: `career_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    date,
    title,
    description,
    tone,
  };
}

export interface JobOutcomeEvaluation {
  nextState: SaveGame;
  promoted: boolean;
  newRankTitle?: string;
  warningAdded: boolean;
  warningsCount: number;
  fired: boolean;
  alertText: string | null;
}

/**
 * Evaluates performance after ANY completed work shift/month (catalog jobs, Kiosk, McDonald's, Cleaner, Guard, Żabka, InPost).
 * Awards XP, triggers automatic promotions when thresholds are met with 0 warnings, and adds disciplinary strikes or fires the player on poor performance / intoxication / extreme fatigue.
 */
export function evaluateJobShiftOutcome(
  save: SaveGame,
  params: {
    jobId: string;
    jobTitle: string;
    employer: string;
    category: 'dorywcza' | 'etat';
    grade?: string;
    bonusPct?: number;
    isMonth?: boolean;
  }
): JobOutcomeEvaluation {
  const prev = getJobCareerRecord(save, params.jobId);
  const ladder = getJobLadder(params.jobId, params.category);

  // XP earned based on 2D performance grade
  const grade = (params.grade || 'B').toUpperCase();
  const baseXp =
    grade === 'S'
      ? 36
      : grade === 'A'
        ? 26
        : grade === 'B'
          ? 18
          : grade === 'C'
            ? 10
            : grade === 'SKIP'
              ? 12
              : 4;
  const xpGain = params.isMonth ? Math.round(baseXp * 1.45) : baseXp;

  let nextRank = prev.rankIndex;
  let nextXp = prev.xp + xpGain;
  let nextWarnings = prev.warnings;
  let fired = false;
  let warningAdded = false;
  let firedReason: string | null = null;
  let promoted = false;
  let alertText: string | null = null;

  const isIntoxicated = Boolean(
    (save.intoxicationLevel || 0) >= 20 ||
      (save.substances?.cannabisPhaseMinutesLeft || 0) > 0 ||
      (save.substances?.powderPhaseMinutesLeft || 0) > 0
  );
  const isSeverelyExhausted = save.energy <= 8 || save.stress >= 96;

  // Check disciplinary triggers
  if (isIntoxicated) {
    if (Math.random() < 0.65 || prev.warnings >= 1) {
      nextWarnings = MAX_JOB_WARNINGS;
      firedReason = 'Stawienie się do pracy pod wpływem alkoholu lub używek!';
    } else {
      nextWarnings = Math.min(MAX_JOB_WARNINGS, prev.warnings + 2);
      warningAdded = true;
      alertText = `⚠️ Nagana dyscyplinarna (${nextWarnings}/${MAX_JOB_WARNINGS}) w „${params.jobTitle}”: kierownik wyczuł używki! Kolejna wpadka = natychmiastowe zwolnienie.`;
    }
  } else if (grade === 'D' || grade === 'F' || (params.bonusPct !== undefined && params.bonusPct < -5)) {
    nextWarnings = Math.min(MAX_JOB_WARNINGS, prev.warnings + 1);
    warningAdded = true;
    firedReason = 'Powtarzające się błędy i bardzo słabe wyniki podczas zmian.';
    alertText = `⚠️ Upomnienie (${nextWarnings}/${MAX_JOB_WARNINGS}) w „${params.jobTitle}”: słaby wynik zmiany.`;
  } else if (isSeverelyExhausted && Math.random() < 0.35) {
    nextWarnings = Math.min(MAX_JOB_WARNINGS, prev.warnings + 1);
    warningAdded = true;
    firedReason = 'Poważne zaniedbania i pomyłki wynikające ze skrajnego przemęczenia.';
    alertText = `⚠️ Upomnienie (${nextWarnings}/${MAX_JOB_WARNINGS}) w „${params.jobTitle}”: błędy przez przemęczenie (zadbaj o energię i stres!).`;
  } else if (grade === 'S' || grade === 'A') {
    // Great work clears 1 old warning occasionally
    if (nextWarnings > 0 && Math.random() < 0.45) {
      nextWarnings = Math.max(0, nextWarnings - 1);
    }
  }

  let nextState = save;

  // Handle FIRING if warnings reached 3/3
  if (nextWarnings >= MAX_JOB_WARNINGS) {
    fired = true;
    const reasonText =
      firedReason || 'Zebranie 3/3 nagan dyscyplinarnych i utrata zaufania pracodawcy.';
    const cooldownDays = params.category === 'etat' ? 14 : 7;
    const nextRec: JobCareerRecord = {
      ...prev,
      rankIndex: Math.max(0, prev.rankIndex - 1),
      xp: Math.max(0, Math.round(prev.xp * 0.5)),
      warnings: 0,
      firedUntilDate: addDaysISO(save.currentDate, cooldownDays),
      firedCount: prev.firedCount + 1,
      lastFiredDate: save.currentDate,
      lastFiredReason: reasonText,
      lastPerformanceGrade: grade,
      totalShifts: prev.totalShifts + 1,
    };

    nextState = {
      ...nextState,
      jobCareer: { ...(nextState.jobCareer || {}), [params.jobId]: nextRec },
      currentJobId: nextState.currentJobId === params.jobId ? null : nextState.currentJobId,
      monthsWorkedCurrentJob:
        nextState.currentJobId === params.jobId ? 0 : nextState.monthsWorkedCurrentJob,
      stress: Math.min(100, (nextState.stress || 0) + 16),
      events: [
        makeLifeEvent(
          save.currentDate,
          `ZWOLNIENIE Z PRACY: ${params.jobTitle}`,
          `${params.employer} — ${reasonText} Ponowne zatrudnienie możliwe po ${nextRec.firedUntilDate}.`,
          'negative'
        ),
        ...(nextState.events || []),
      ].slice(0, 80),
    };

    // Also unlink interactive Żabka/InPost employment if fired from there
    if (params.jobId === 'zabka_2d' || params.jobId === 'inpost_2d') {
      const iJobs = getInteractiveJobsState(nextState);
      if (params.jobId === 'zabka_2d') {
        nextState = {
          ...nextState,
          interactiveJobs: {
            ...iJobs,
            zabka: { ...iJobs.zabka, employed: false, storeId: null, storeName: null },
          },
        };
      } else {
        nextState = {
          ...nextState,
          interactiveJobs: {
            ...iJobs,
            inpost: { ...iJobs.inpost, employed: false, activeParcels: [] },
          },
        };
      }
    }

    nextState = closeActiveCareerEntry(nextState, {
      jobId: params.jobId,
      endDate: save.currentDate,
      status: 'fired_disciplinary',
      terminationModeLabel: 'Zwolnienie dyscyplinarne',
      certificateNote: reasonText,
    });
    nextState = applyHappinessDelta(nextState, -11, `Wyrzucenie z pracy (${params.jobTitle})`);

    alertText = `🚪 WYRZUCONO CIĘ Z PRACY („${params.jobTitle}”)! Powód: ${reasonText} Powrót możliwy najwcześniej ${nextRec.firedUntilDate}.`;
    return {
      nextState,
      promoted: false,
      warningAdded: true,
      warningsCount: MAX_JOB_WARNINGS,
      fired: true,
      alertText,
    };
  }

  // Handle AUTOMATIC PROMOTION when XP threshold reached & 0 warnings
  if (nextRank < 4 && nextWarnings === 0 && nextXp >= JOB_RANK_XP_THRESHOLDS[nextRank + 1]) {
    nextRank += 1;
    promoted = true;
    const newTitle = ladder[nextRank];
    const raisePct = Math.round((JOB_RANK_PAY_MULTIPLIERS[nextRank] - 1) * 100);
    alertText = `🎉 AWANS W PRACY! W „${params.jobTitle}” awansowałeś(aś) na stanowisko: ${newTitle} (+${raisePct}% wyższa stawka!).`;
    nextState = {
      ...nextState,
      events: [
        makeLifeEvent(
          save.currentDate,
          `Awans w pracy: ${newTitle}`,
          `${params.employer} (${params.jobTitle}) docenił Twoje wyniki! Stała podwyżka +${raisePct}%.`,
          'positive'
        ),
        ...(nextState.events || []),
      ].slice(0, 80),
    };
    nextState = applyHappinessDelta(nextState, 6, `Awans w pracy: ${newTitle}`);
  }

  const nextRec: JobCareerRecord = {
    ...prev,
    rankIndex: nextRank,
    xp: nextXp,
    warnings: nextWarnings,
    lastPromotionDate: promoted ? save.currentDate : prev.lastPromotionDate,
    lastPerformanceGrade: grade,
    totalShifts: prev.totalShifts + 1,
  };

  nextState = {
    ...nextState,
    jobCareer: { ...(nextState.jobCareer || {}), [params.jobId]: nextRec },
  };

  return {
    nextState,
    promoted,
    newRankTitle: promoted ? ladder[nextRank] : undefined,
    warningAdded,
    warningsCount: nextWarnings,
    fired: false,
    alertText,
  };
}

/**
 * Manual "Poproś o awans" action for any active job.
 */
export function requestJobPromotion(
  save: SaveGame,
  job: Pick<JobOffer, 'id' | 'title' | 'employer' | 'category'>
): { ok: boolean; nextSave: SaveGame; message: string } {
  const info = getJobRankInfo(save, job.id, job.category);
  if (info.record.rankIndex >= 4) {
    return {
      ok: false,
      nextSave: save,
      message: `Osiągnąłeś(aś) już najwyższe stanowisko w „${job.title}” (${info.rankTitle}).`,
    };
  }
  if (info.record.warnings > 0) {
    return {
      ok: false,
      nextSave: save,
      message: `Szef odrzuca prośbę o awans: masz aktywne upomnienia (${info.record.warnings}/${MAX_JOB_WARNINGS}). Najpierw popraw wyniki na zmianach!`,
    };
  }
  const threshold = info.nextXpTarget ?? 999;
  const nearReady = info.record.xp >= threshold * 0.72;
  if (info.record.xp >= threshold) {
    const nextRank = info.record.rankIndex + 1;
    const newTitle = getJobLadder(job.id, job.category)[nextRank];
    const raisePct = Math.round((JOB_RANK_PAY_MULTIPLIERS[nextRank] - 1) * 100);
    let next = applyHappinessDelta(
      {
        ...save,
        jobCareer: {
          ...(save.jobCareer || {}),
          [job.id]: {
            ...info.record,
            rankIndex: nextRank,
            lastPromotionDate: save.currentDate,
          },
        },
        events: [
          makeLifeEvent(
            save.currentDate,
            `Awans w pracy: ${newTitle}`,
            `Po rozmowie z przełożonym w ${job.employer} otrzymałeś(aś) awans (+${raisePct}% wyższa stawka!).`,
            'positive'
          ),
          ...(save.events || []),
        ].slice(0, 80),
      },
      7,
      `Awans w pracy: ${newTitle}`
    );
    return {
      ok: true,
      nextSave: next,
      message: `Gratulacje! Awans na stanowisko „${newTitle}” (+${raisePct}% do wynagrodzenia!).`,
    };
  }

  // Risky early promotion ask: ~35% chance of irritation/warning if way too early
  if (!nearReady && Math.random() < 0.35) {
    const nextWarnings = Math.min(MAX_JOB_WARNINGS, info.record.warnings + 1);
    return {
      ok: false,
      nextSave: {
        ...save,
        jobCareer: {
          ...(save.jobCareer || {}),
          [job.id]: { ...info.record, warnings: nextWarnings },
        },
      },
      message: `Szef zirytował się przedwczesną prośbą (${info.record.xp}/${threshold} XP) i wpisał Ci upomnienie (${nextWarnings}/${MAX_JOB_WARNINGS})!`,
    };
  }

  return {
    ok: false,
    nextSave: save,
    message: `Za wcześnie na awans: masz ${info.record.xp}/${threshold} XP. Pracuj dalej i zdobywaj oceny A/S!`,
  };
}
