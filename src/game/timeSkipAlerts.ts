import { diffDaysISO, formatPLN, getExactAge } from './catalog';
import { advanceDays, isPlayerInPrison } from './engine';
import type { SaveGame } from './types';

export type TimeSkipAlertTone = 'danger' | 'warning' | 'positive' | 'info';

export interface TimeSkipAlertItem {
  id: string;
  date: string;
  tone: TimeSkipAlertTone;
  category: string;
  title: string;
  description: string;
}

export interface TimeSkipInterruptReport {
  requestedDays: number;
  daysAdvanced: number;
  remainingDays: number;
  stoppedEarly: boolean;
  fromDate: string;
  toDate: string;
  reasonLabel: string;
  netCashChange: number;
  alerts: TimeSkipAlertItem[];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

const CRITICAL_EVENT_KEYWORD_RE =
  /(strata|straty|bankructw|likwidac|komornik|ubezpieczeni|\boc\b|\bac\b|przegląd|przeterminow|windykac|zajęci|blokad|areszt|więzien|wyrok|sąd|rozpraw|list gończ|kradzież|odholow|wypadek|wypowiedzeni|zysk|wygran|premia|dywidend|ciąż|dzieck|narodzin|18 lat|szkoł|zgon|kryzys)/i;

function isSameDayOrTomorrow(targetDate: string | undefined, currentDate: string): boolean {
  if (!targetDate) return false;
  const d = diffDaysISO(currentDate, targetDate);
  return d >= 0 && d <= 1;
}

export function detectCriticalSkipAlerts(before: SaveGame, after: SaveGame): TimeSkipAlertItem[] {
  const alerts: TimeSkipAlertItem[] = [];
  const date = after.currentDate;
  const push = (
    key: string,
    tone: TimeSkipAlertTone,
    category: string,
    title: string,
    description: string
  ) => {
    alerts.push({
      id: `tsa_${date}_${key}`,
      date,
      tone,
      category,
      title,
      description,
    });
  };

  // 1. Career ended / death
  if (!before.careerEnded && after.careerEnded) {
    push(
      'career_ended',
      'danger',
      'Życie',
      'Koniec gry (ZGON)',
      'Stan postaci osiągnął poziom krytyczny. Symulacja czasu została zatrzymana.'
    );
  }

  // 2. Personal balance sudden drop / huge gain / hit zero
  const cashDelta = round2((after.balance || 0) - (before.balance || 0));
  if (before.balance > 0 && after.balance <= 0) {
    push(
      'balance_zero',
      'danger',
      'Finanse',
      'Brak środków na koncie!',
      `Twoje saldo spadło do ${formatPLN(after.balance)} (zmiana ${formatPLN(cashDelta, true)}).`
    );
  } else if (
    cashDelta <= -5000 ||
    (before.balance >= 2000 && cashDelta <= -1000 && Math.abs(cashDelta) / before.balance >= 0.25)
  ) {
    push(
      'cash_big_loss',
      'warning',
      'Finanse',
      'Duży spadek salda',
      `W ciągu jednego dnia saldo zmniejszyło się o ${formatPLN(cashDelta)} (obecnie ${formatPLN(after.balance)}).`
    );
  } else if (cashDelta >= 20000) {
    push(
      'cash_big_gain',
      'positive',
      'Finanse',
      'Ogromny zysk / wpływ!',
      `W ciągu jednego dnia na Twoje saldo wpłynęło ${formatPLN(cashDelta, true)} (obecnie ${formatPLN(after.balance)}).`
    );
  }

  // 3. mBiznes company alerts
  const bBefore = before.business;
  const bAfter = after.business;
  if (bAfter && bAfter.status === 'active') {
    const bizDelta = round2((bAfter.businessBalance || 0) - (bBefore?.businessBalance || 0));
    if (!bBefore?.activeCrisis && bAfter.activeCrisis) {
      push(
        'mbiznes_crisis',
        'danger',
        'Firma mBiznes',
        `Kryzys w firmie „${bAfter.companyName}”`,
        bAfter.activeCrisis.title || 'Wykryto poważny problem operacyjny lub finansowy w firmie.'
      );
    }
    if ((bBefore?.businessBalance ?? 0) >= 0 && bAfter.businessBalance < 0) {
      push(
        'mbiznes_neg_bal',
        'danger',
        'Firma mBiznes',
        `Konto firmowe „${bAfter.companyName}” na minusie!`,
        `Saldo firmowe spadło do ${formatPLN(bAfter.businessBalance)}.`
      );
    } else if (bizDelta <= -3000) {
      push(
        'mbiznes_loss',
        'warning',
        'Firma mBiznes',
        `Duża strata w firmie „${bAfter.companyName}”`,
        `Saldo firmowe zmniejszyło się o ${formatPLN(bizDelta)} (stan: ${formatPLN(bAfter.businessBalance)}).`
      );
    } else if (bizDelta >= 15000) {
      push(
        'mbiznes_profit',
        'positive',
        'Firma mBiznes',
        `Ogromny zysk w firmie „${bAfter.companyName}”!`,
        `Saldo firmowe wzrosło o ${formatPLN(bizDelta, true)} (stan: ${formatPLN(bAfter.businessBalance)}).`
      );
    }
  }

  // 4. Manufacturing company alerts
  const mBefore = before.manufacturing;
  const mAfter = after.manufacturing;
  if (mAfter) {
    if (mBefore?.status === 'active' && (mAfter.status === 'bankrupt' || mAfter.status === 'liquidated')) {
      push(
        'mfg_ended',
        'danger',
        'Produkcja',
        mAfter.status === 'bankrupt'
          ? `Bankructwo firmy „${mAfter.companyName}”!`
          : `Likwidacja firmy „${mAfter.companyName}”`,
        mAfter.endReason || 'Działalność produkcyjna została zakończona.'
      );
    } else if (mAfter.status === 'active') {
      const mDelta = round2((mAfter.companyBalance || 0) - (mBefore?.companyBalance || 0));
      if ((mBefore?.companyBalance ?? 0) >= 0 && mAfter.companyBalance < 0) {
        push(
          'mfg_neg_bal',
          'danger',
          'Produkcja',
          `Deficyt w firmie „${mAfter.companyName}”!`,
          `Saldo spadło poniżej zera (${formatPLN(mAfter.companyBalance)}). Grozi bankructwo!`
        );
      } else if (mDelta <= -3000) {
        push(
          'mfg_loss',
          'warning',
          'Produkcja',
          `Strata w firmie „${mAfter.companyName}”`,
          `W ciągu dnia firma straciła ${formatPLN(mDelta)} (saldo: ${formatPLN(mAfter.companyBalance)}).`
        );
      } else if (mDelta >= 15000) {
        push(
          'mfg_profit',
          'positive',
          'Produkcja',
          `Ogromny zysk w firmie „${mAfter.companyName}”!`,
          `W ciągu dnia firma zarobiła ${formatPLN(mDelta, true)} (saldo: ${formatPLN(mAfter.companyBalance)}).`
        );
      }
    }
  }

  // 5. Vehicle insurance (AC) & technical inspection expiry
  const beforeCarsById = new Map((before.ownedCars || []).map((c) => [c.id, c]));
  for (const car of after.ownedCars || []) {
    const prevCar = beforeCarsById.get(car.id);
    const carLabel = `${car.config?.brand || 'Pojazd'} ${car.config?.modelName || ''}`.trim();
    if (prevCar?.acPolicyActive && !car.acPolicyActive) {
      push(
        `ac_off_${car.id}`,
        'warning',
        'Ubezpieczenie',
        `Koniec ubezpieczenia AC: ${carLabel}`,
        'Polisa AC wygasła lub została wyłączona — odnów ją, aby uniknąć ryzyka finansowego.'
      );
    } else if (
      car.acPolicyActive &&
      car.acPaidUntilDate &&
      prevCar?.acPaidUntilDate !== undefined &&
      isSameDayOrTomorrow(car.acPaidUntilDate, date) &&
      !isSameDayOrTomorrow(prevCar.acPaidUntilDate, before.currentDate)
    ) {
      push(
        `ac_exp_${car.id}`,
        'warning',
        'Ubezpieczenie',
        `Wygasa polisa AC: ${carLabel}`,
        `Termin ważności ubezpieczenia AC kończy się ${car.acPaidUntilDate}.`
      );
    }
    if (
      car.inspectionValidUntilDate &&
      isSameDayOrTomorrow(car.inspectionValidUntilDate, date) &&
      !isSameDayOrTomorrow(prevCar?.inspectionValidUntilDate, before.currentDate)
    ) {
      push(
        `insp_exp_${car.id}`,
        'warning',
        'Pojazd',
        `Koniec przeglądu technicznego: ${carLabel}`,
        `Przegląd ważny do ${car.inspectionValidUntilDate} — udaj się na stację diagnostyczną.`
      );
    }
  }

  const prevTheftActive = new Set(
    (before.vehicleTheftPolicies || []).filter((p) => p.status === 'active').map((p) => p.id)
  );
  for (const pol of after.vehicleTheftPolicies || []) {
    if (prevTheftActive.has(pol.id) && pol.status === 'expired') {
      push(
        `theft_pol_${pol.id}`,
        'warning',
        'Ubezpieczenie',
        'Wygasła polisa od kradzieży',
        `Ubezpieczenie kradzieżowe (${pol.vehicleLabel || pol.id}) właśnie wygasło.`
      );
    }
  }

  // 6. Bank account block & overdue loans
  if (!before.bankAccountBlockedUntilDate && after.bankAccountBlockedUntilDate) {
    push(
      'bank_block',
      'danger',
      'mBank',
      'Blokada konta mBank!',
      `Twoje konto zostało zablokowane do ${after.bankAccountBlockedUntilDate}.`
    );
  }
  const prevFamOverdue = (before.familyLoans || []).filter((l) => !l.repaid && l.overdue).length;
  const nextFamOverdue = (after.familyLoans || []).filter((l) => !l.repaid && l.overdue).length;
  if (nextFamOverdue > prevFamOverdue) {
    push(
      'fam_loan_overdue',
      'warning',
      'Pożyczki',
      'Przeterminowana pożyczka rodzinna',
      'Minął termin spłaty pożyczki u rodziców — spłać ją, aby nie stracić zaufania.'
    );
  }
  const prevBankBad = (before.bankLoans || []).filter(
    (l) => l.status === 'overdue' || l.status === 'collection'
  ).length;
  const nextBankBad = (after.bankLoans || []).filter(
    (l) => l.status === 'overdue' || l.status === 'collection'
  ).length;
  if (nextBankBad > prevBankBad) {
    push(
      'bank_loan_overdue',
      'danger',
      'mBank',
      'Zaległość lub windykacja w mBanku!',
      'Kredyt bankowy przeszedł w stan zaległości — sprawdź mBank i spłać ratę.'
    );
  }

  // 7. Legal / prison
  const wasInPrison = isPlayerInPrison(before);
  const nowInPrison = isPlayerInPrison(after);
  if (!wasInPrison && nowInPrison) {
    push('prison_in', 'danger', 'Prawo', 'Osadzenie w zakładzie karnym', 'Trafiłeś do więzienia lub aresztu.');
  } else if (wasInPrison && !nowInPrison) {
    push('prison_out', 'positive', 'Prawo', 'Wyjście na wolność!', 'Zakończyłeś odbywanie kary w zakładzie karnym.');
  }

  // 8. Milestones: turning 18, school enrollment, pregnancy
  const prevAge = getExactAge(before.birthDate, before.currentDate).years;
  const nextAge = getExactAge(after.birthDate, after.currentDate).years;
  if (prevAge < 18 && nextAge >= 18) {
    push(
      'turned_18',
      'positive',
      'Życie',
      'Wszystkiego najlepszego! Masz już 18 lat!',
      'Odblokowano pełnoletność: własne kredyty, prawo jazdy kat. B/A2, pełna niezależność.'
    );
  }
  if (!before.schoolEnrollmentPending && after.schoolEnrollmentPending) {
    push(
      'school_pending',
      'info',
      'Szkoła',
      'Czas wybrać kolejną szkołę!',
      'Ukończyłeś 8. klasę — wybierz Liceum, Technikum, Zawodówkę lub zakończ edukację.'
    );
  }
  const prevPreg = Boolean(before.datingPortal?.pregnancy?.active);
  const nextPreg = Boolean(after.datingPortal?.pregnancy?.active);
  if (!prevPreg && nextPreg) {
    push('pregnancy', 'positive', 'Rodzina', 'Ważna wiadomość rodzinna: ciąża!', 'Sprawdź zakładkę Rodzina w aplikacji Blisko.pl.');
  }
  const prevKids = before.datingPortal?.children?.length ?? 0;
  const nextKids = after.datingPortal?.children?.length ?? 0;
  if (nextKids > prevKids) {
    push('new_child', 'positive', 'Rodzina', 'Narodziny dziecka!', 'Twoja rodzina właśnie się powiększyła!');
  }

  // 9. Newly added important or negative events in save.events
  const prevEventIds = new Set((before.events || []).map((e) => e.id));
  for (const ev of after.events || []) {
    if (prevEventIds.has(ev.id)) continue;
    const isCritical = ev.tone === 'negative' || CRITICAL_EVENT_KEYWORD_RE.test(`${ev.title} ${ev.description}`);
    if (!isCritical) continue;
    // Avoid duplicating identical title if already pushed above
    if (alerts.some((a) => a.title.toLowerCase() === ev.title.toLowerCase())) continue;
    push(
      `ev_${ev.id}`,
      ev.tone === 'negative' ? 'warning' : ev.tone === 'positive' ? 'positive' : 'info',
      'Wydarzenie',
      ev.title,
      ev.description
    );
    if (alerts.length >= 6) break;
  }

  return alerts;
}

export function advanceDaysWithSmartPause(
  initialState: SaveGame,
  days: number,
  reasonLabel: string
): { nextState: SaveGame; report: TimeSkipInterruptReport | null } {
  if (initialState.careerEnded) {
    return { nextState: initialState, report: null };
  }
  const safeDays = Math.max(1, Math.min(5500, Math.round(days)));
  const fromDate = initialState.currentDate;
  const startBalance = initialState.balance;

  let current = initialState;
  let stepped = 0;
  let stoppedAlerts: TimeSkipAlertItem[] = [];
  const mergedHighlights: string[] = [];

  for (let i = 0; i < safeDays; i++) {
    const beforeDay = current;
    const afterDay = advanceDays(beforeDay, 1, reasonLabel);
    stepped += 1;
    current = afterDay;

    if (afterDay.lastSummary?.highlights) {
      for (const h of afterDay.lastSummary.highlights) {
        if (mergedHighlights.length < 10 && !mergedHighlights.includes(h)) {
          mergedHighlights.push(h);
        }
      }
    }

    const dayAlerts = detectCriticalSkipAlerts(beforeDay, afterDay);
    if (dayAlerts.length > 0) {
      stoppedAlerts = dayAlerts;
      break;
    }
    if (afterDay.careerEnded) {
      break;
    }
  }

  const remainingDays = Math.max(0, safeDays - stepped);
  const netCashChange = round2((current.balance || 0) - (startBalance || 0));

  const finalHighlights = [
    ...stoppedAlerts.slice(0, 3).map((a) => `⚠️ ${a.title}`),
    ...mergedHighlights,
  ].slice(0, 12);

  if (remainingDays > 0) {
    finalHighlights.unshift(
      `Zatrzymano po ${stepped} z ${safeDays} dni (pozostało ${remainingDays} dni).`
    );
  }

  const nextState: SaveGame = {
    ...current,
    lastSummary: {
      fromDate,
      toDate: current.currentDate,
      daysAdvanced: stepped,
      reasonLabel:
        remainingDays > 0
          ? `${reasonLabel} (zatrzymano: ważny komunikat)`
          : reasonLabel,
      netCashChange,
      highlights:
        finalHighlights.length > 0
          ? finalHighlights
          : [`Przesunięto czas o ${stepped} dni.`],
    },
  };

  if (stoppedAlerts.length === 0) {
    return { nextState, report: null };
  }

  return {
    nextState,
    report: {
      requestedDays: safeDays,
      daysAdvanced: stepped,
      remainingDays,
      stoppedEarly: remainingDays > 0,
      fromDate,
      toDate: current.currentDate,
      reasonLabel,
      netCashChange,
      alerts: stoppedAlerts,
    },
  };
}
