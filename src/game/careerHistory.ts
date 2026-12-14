import { JOBS_CATALOG } from './catalog';
import {
  CareerEmploymentType,
  CareerHistoryEntry,
  CareerTerminationStatus,
  SaveGame,
} from './types';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function makeCareerUid(prefix = 'carhist'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function generateCertificateNumber(
  dateIso: string,
  seedStr: string
): string {
  const year = (dateIso || '2026-09-01').slice(0, 4);
  const month = (dateIso || '2026-09-01').slice(5, 7) || '09';
  let hash = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) % 10000;
  }
  const num = String(Math.max(101, hash)).padStart(4, '0');
  return `ŚP/${year}/${month}/${num}`;
}

export function generateEmployerRegistryIds(employer: string): {
  nip: string;
  regon: string;
} {
  let h = 2166136261;
  for (let i = 0; i < employer.length; i += 1) {
    h ^= employer.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const abs = Math.abs(h);
  const nipA = String(521 + (abs % 450)).padStart(3, '0');
  const nipB = String(100 + ((abs >> 3) % 890)).padStart(3, '0');
  const nipC = String(10 + ((abs >> 6) % 89)).padStart(2, '0');
  const nipD = String(10 + ((abs >> 9) % 89)).padStart(2, '0');
  const regon = String(140000000 + (abs % 850000000)).slice(0, 9);
  return {
    nip: `${nipA}-${nipB}-${nipC}-${nipD}`,
    regon,
  };
}

export function ensureActiveCareerEntry(
  state: SaveGame,
  params: {
    jobId: string;
    title: string;
    employer: string;
    employmentType: CareerEmploymentType;
    contractLabel: string;
    startDate: string;
    monthlyNetPln?: number;
  }
): SaveGame {
  const existing = Array.isArray(state.careerHistory) ? [...state.careerHistory] : [];
  const activeIdx = existing.findIndex(
    (e) =>
      e.status === 'active' &&
      e.jobId === params.jobId &&
      e.employmentType === params.employmentType
  );

  if (activeIdx >= 0) {
    const cur = existing[activeIdx];
    existing[activeIdx] = {
      ...cur,
      title: params.title,
      employer: params.employer,
      contractLabel: params.contractLabel,
      lastMonthlyNetPln: params.monthlyNetPln ?? cur.lastMonthlyNetPln,
    };
    return { ...state, careerHistory: existing };
  }

  const newEntry: CareerHistoryEntry = {
    id: makeCareerUid('job'),
    jobId: params.jobId,
    title: params.title,
    employer: params.employer,
    employmentType: params.employmentType,
    contractLabel: params.contractLabel,
    startDate: params.startDate,
    endDate: null,
    status: 'active',
    terminationModeLabel: 'Zatrudnienie w toku',
    monthsWorked: 0,
    shiftsCompleted: 0,
    totalEarnedNetPln: 0,
    totalEarnedGrossPln: 0,
    lastMonthlyNetPln: params.monthlyNetPln,
  };

  return {
    ...state,
    careerHistory: [newEntry, ...existing].slice(0, 120),
  };
}

export function recordCareerEarnings(
  state: SaveGame,
  params: {
    jobId: string;
    title: string;
    employer: string;
    employmentType: CareerEmploymentType;
    contractLabel: string;
    date: string;
    netPln: number;
    grossPln?: number;
    addMonths?: number;
    addShifts?: number;
    monthlyNetPln?: number;
  }
): SaveGame {
  let working = ensureActiveCareerEntry(state, {
    jobId: params.jobId,
    title: params.title,
    employer: params.employer,
    employmentType: params.employmentType,
    contractLabel: params.contractLabel,
    startDate: params.date,
    monthlyNetPln: params.monthlyNetPln,
  });

  const list = [...(working.careerHistory || [])];
  const idx = list.findIndex(
    (e) =>
      e.status === 'active' &&
      e.jobId === params.jobId &&
      e.employmentType === params.employmentType
  );
  if (idx < 0) return working;

  const cur = list[idx];
  const addNet = Math.max(0, round2(params.netPln));
  const addGross = Math.max(
    0,
    round2(
      typeof params.grossPln === 'number'
        ? params.grossPln
        : params.employmentType === 'dorywcza'
          ? addNet * 1.15
          : addNet / 0.72
    )
  );

  list[idx] = {
    ...cur,
    title: params.title,
    employer: params.employer,
    monthsWorked: cur.monthsWorked + (params.addMonths || 0),
    shiftsCompleted: cur.shiftsCompleted + (params.addShifts || 0),
    totalEarnedNetPln: round2(cur.totalEarnedNetPln + addNet),
    totalEarnedGrossPln: round2(cur.totalEarnedGrossPln + addGross),
    lastMonthlyNetPln: params.monthlyNetPln ?? cur.lastMonthlyNetPln,
  };

  working = { ...working, careerHistory: list };
  return working;
}

export function closeActiveCareerEntry(
  state: SaveGame,
  params: {
    jobId?: string;
    employmentType?: CareerEmploymentType;
    endDate: string;
    status: Exclude<CareerTerminationStatus, 'active'>;
    terminationModeLabel: string;
    certificateNote?: string;
  }
): SaveGame {
  const list = Array.isArray(state.careerHistory) ? [...state.careerHistory] : [];
  const idx = list.findIndex((e) => {
    if (e.status !== 'active') return false;
    if (params.jobId && e.jobId !== params.jobId) return false;
    if (params.employmentType && e.employmentType !== params.employmentType) return false;
    return true;
  });

  if (idx < 0) return state;

  const cur = list[idx];
  const certNo =
    cur.certificateNumber ||
    generateCertificateNumber(params.endDate, `${cur.id}-${cur.employer}-${cur.startDate}`);

  const defaultNote =
    params.status === 'fired_disciplinary'
      ? 'Stosunek pracy rozwiązany w trybie natychmiastowym na skutek prawomocnego orzeczenia sądu.'
      : 'Pracownik wykonywał powierzone obowiązki sumiennie i rzetelnie. Brak uwag i kar porządkowych.';

  list[idx] = {
    ...cur,
    endDate: params.endDate,
    status: params.status,
    terminationModeLabel: params.terminationModeLabel,
    certificateNumber: certNo,
    certificateIssuedDate: params.endDate,
    certificateNote: params.certificateNote || cur.certificateNote || defaultNote,
  };

  return {
    ...state,
    careerHistory: list,
  };
}

export function buildUnifiedCareerHistory(save: SaveGame): CareerHistoryEntry[] {
  const stored = Array.isArray(save.careerHistory) ? [...save.careerHistory] : [];
  const result: CareerHistoryEntry[] = [...stored];

  // 1. Sync active catalog job if missing from careerHistory (legacy saves)
  if (save.currentJobId) {
    const job = JOBS_CATALOG.find((j) => j.id === save.currentJobId);
    if (job) {
      const hasActive = result.some(
        (e) =>
          e.status === 'active' &&
          e.jobId === job.id &&
          (e.employmentType === 'etat' || e.employmentType === 'dorywcza')
      );
      if (!hasActive) {
        const salaryTxs = (save.transactions || []).filter(
          (tx) =>
            tx.category === 'salary' &&
            tx.amount > 0 &&
            (tx.counterparty === job.employer || tx.title.includes(job.title))
        );
        const txTotal = salaryTxs.reduce((s, t) => s + t.amount, 0);
        const earliestTx =
          salaryTxs.length > 0
            ? salaryTxs[salaryTxs.length - 1].date
            : save.currentDate;
        const estNet =
          txTotal > 0
            ? round2(txTotal)
            : round2((save.monthsWorkedCurrentJob || 0) * job.grossMonthly * 0.72);

        result.unshift({
          id: `sync_job_${job.id}`,
          jobId: job.id,
          title: job.title,
          employer: job.employer,
          employmentType: job.category,
          contractLabel:
            job.category === 'etat'
              ? 'Umowa o pracę (Pełny etat)'
              : 'Umowa zlecenie / Dniówka',
          startDate: earliestTx,
          endDate: null,
          status: 'active',
          terminationModeLabel: 'Zatrudnienie w toku',
          monthsWorked: save.monthsWorkedCurrentJob || salaryTxs.length,
          shiftsCompleted: save.accruedWorkShiftsCount || 0,
          totalEarnedNetPln: estNet,
          totalEarnedGrossPln: round2(estNet / 0.72),
          lastMonthlyNetPln: round2(job.grossMonthly * 0.72),
        });
      }
    }
  }

  // 2. Reconstruct historical catalog jobs from salary transactions for legacy saves
  const recordedCatalogJobs = new Set(
    result
      .filter((e) => e.employmentType === 'etat' || e.employmentType === 'dorywcza')
      .map((e) => e.jobId)
  );
  for (const job of JOBS_CATALOG) {
    if (recordedCatalogJobs.has(job.id)) continue;
    const matchingTxs = (save.transactions || []).filter(
      (tx) =>
        tx.category === 'salary' &&
        tx.amount > 0 &&
        (tx.counterparty === job.employer || tx.title.includes(job.title))
    );
    if (matchingTxs.length > 0) {
      const totalNet = round2(matchingTxs.reduce((s, t) => s + t.amount, 0));
      const startD = matchingTxs[matchingTxs.length - 1].date;
      const endD = matchingTxs[0].date;
      result.push({
        id: `legacy_job_${job.id}`,
        jobId: job.id,
        title: job.title,
        employer: job.employer,
        employmentType: job.category,
        contractLabel:
          job.category === 'etat'
            ? 'Umowa o pracę (Pełny etat)'
            : 'Umowa zlecenie / Dniówka',
        startDate: startD,
        endDate: endD,
        status: 'completed',
        terminationModeLabel:
          job.category === 'etat'
            ? 'Rozwiązanie umowy o pracę za porozumieniem stron (Art. 30 § 1 pkt 1 k.p.)'
            : 'Zakończenie zlecenia / współpracy',
        monthsWorked: matchingTxs.length,
        shiftsCompleted: matchingTxs.length,
        totalEarnedNetPln: totalNet,
        totalEarnedGrossPln: round2(totalNet / 0.72),
        certificateNumber: generateCertificateNumber(endD, `${job.id}-${startD}`),
        certificateIssuedDate: endD,
        certificateNote:
          'Dokument wygenerowany na podstawie archiwalnych rozliczeń wynagrodzeń.',
      });
    }
  }

  // 3. Sync Żabka interactive job if employed or worked without an active/stored entry
  const zabka = save.interactiveJobs?.zabka;
  if (zabka && (zabka.employed || (zabka.totalShiftsCompleted || 0) > 0 || (zabka.totalEarnedPln || 0) > 0)) {
    const hasZabkaEntry = result.some((e) => e.employmentType === 'zabka');
    if (!hasZabkaEntry) {
      const endD = zabka.employed ? null : zabka.lastShiftDate || save.currentDate;
      result.push({
        id: 'sync_zabka',
        jobId: zabka.storeId || 'zabka_store',
        title: 'Kasjer-Sprzedawca (Żabka)',
        employer: zabka.storeName || 'Sklep Żabka (Franczyza)',
        employmentType: 'zabka',
        contractLabel: 'Umowa zlecenie / Praca zmianowa',
        startDate: zabka.hiredDate || zabka.lastShiftDate || save.currentDate,
        endDate: endD,
        status: zabka.employed ? 'active' : 'quit',
        terminationModeLabel: zabka.employed
          ? 'Zatrudnienie w toku'
          : 'Rozwiązanie umowy za wypowiedzeniem przez pracownika (Art. 30 § 1 pkt 2 k.p.)',
        monthsWorked: Math.floor((zabka.totalShiftsCompleted || 0) / 20),
        shiftsCompleted: zabka.totalShiftsCompleted || 0,
        totalEarnedNetPln: round2(zabka.totalEarnedPln || 0),
        totalEarnedGrossPln: round2((zabka.totalEarnedPln || 0) * 1.28),
        certificateNumber: zabka.employed
          ? undefined
          : generateCertificateNumber(endD || save.currentDate, 'zabka_sync'),
        certificateIssuedDate: zabka.employed ? undefined : endD || save.currentDate,
        certificateNote:
          'Obsługa kasy fiskalnej, terminala płatniczego oraz przygotowywanie oferty gastronomicznej.',
      });
    }
  }

  // 4. Sync InPost courier if employed or delivered parcels without a stored entry
  const inpost = save.interactiveJobs?.inpost;
  if (inpost && (inpost.employed || (inpost.totalParcelsDelivered || 0) > 0 || (inpost.totalEarnedPln || 0) > 0)) {
    const hasInpostEntry = result.some((e) => e.employmentType === 'inpost');
    if (!hasInpostEntry) {
      const endD = inpost.employed ? null : save.currentDate;
      result.push({
        id: 'sync_inpost',
        jobId: 'inpost_courier',
        title: `Kurier Paczek (${inpost.totalParcelsDelivered || 0} doręczonych)`,
        employer: 'InPost Sp. z o.o. (Oddział Miejski)',
        employmentType: 'inpost',
        contractLabel: 'Umowa kurierska / Rozliczenie paczkowe',
        startDate: inpost.hiredDate || save.currentDate,
        endDate: endD,
        status: inpost.employed ? 'active' : 'quit',
        terminationModeLabel: inpost.employed
          ? 'Zatrudnienie w toku'
          : 'Zakończenie współpracy kurierskiej na wniosek zleceniobiorcy',
        monthsWorked: Math.floor((inpost.completedRoutesCount || 0) / 15),
        shiftsCompleted: inpost.completedRoutesCount || 0,
        totalEarnedNetPln: round2(inpost.totalEarnedPln || 0),
        totalEarnedGrossPln: round2((inpost.totalEarnedPln || 0) * 1.25),
        certificateNumber: inpost.employed
          ? undefined
          : generateCertificateNumber(save.currentDate, 'inpost_sync'),
        certificateIssuedDate: inpost.employed ? undefined : save.currentDate,
        certificateNote: `Doręczono łącznie ${inpost.totalParcelsDelivered || 0} przesyłek na terenie miasta i okolic.`,
      });
    }
  }

  // 5. Sync Trucking employment (active + history)
  if (save.trucking) {
    const trActive = save.trucking.activeEmployment;
    if (trActive) {
      const earnedNet = round2(trActive.totalEarnedInJob || 0);
      result.push({
        id: `truck_active_${trActive.offerId}`,
        jobId: trActive.offerId,
        title: `${trActive.roleTitle} (Kat. C+E)`,
        employer: trActive.companyName,
        employmentType: 'trucking',
        contractLabel: 'Umowa o pracę — Transport Ciężki',
        startDate: trActive.hiredDate,
        endDate: null,
        status: 'active',
        terminationModeLabel: 'Zatrudnienie w toku',
        monthsWorked: Math.max(0, Math.floor((trActive.completedOrdersInJob || 0) / 8)),
        shiftsCompleted: trActive.completedOrdersInJob || 0,
        totalEarnedNetPln: earnedNet,
        totalEarnedGrossPln: round2(earnedNet / 0.72),
        lastMonthlyNetPln: trActive.monthlySalaryNet,
      });
    }
    for (const emp of save.trucking.employmentHistory || []) {
      result.push({
        id: `truck_hist_${emp.id}`,
        jobId: emp.id,
        title: `${emp.roleTitle} (Kat. C+E)`,
        employer: emp.companyName,
        employmentType: 'trucking',
        contractLabel: 'Umowa o pracę — Transport Ciężki',
        startDate: emp.startDate,
        endDate: emp.endDate,
        status: 'quit',
        terminationModeLabel:
          emp.reason ||
          'Rozwiązanie umowy o pracę za porozumieniem stron (Art. 30 § 1 pkt 1 k.p.)',
        monthsWorked: Math.max(1, Math.floor((emp.completedOrders || 0) / 6)),
        shiftsCompleted: emp.completedOrders || 0,
        totalEarnedNetPln: round2(emp.totalEarned || 0),
        totalEarnedGrossPln: round2((emp.totalEarned || 0) / 0.72),
        certificateNumber: generateCertificateNumber(
          emp.endDate,
          `${emp.id}-${emp.companyName}`
        ),
        certificateIssuedDate: emp.endDate,
        certificateNote: `Zrealizowano ${emp.completedOrders} frachtów międzynarodowych i krajowych bez zastrzeżeń spedycji.`,
      });
    }
  }

  // 6. Sync Police career if enrolled and not already stored in careerHistory
  const polCareer = save.policeSystem?.career;
  if (polCareer?.enrolled) {
    const hasPol = result.some((e) => e.employmentType === 'police');
    if (!hasPol) {
      const policeTxSum = (save.transactions || [])
        .filter(
          (tx) =>
            tx.category === 'salary' &&
            tx.amount > 0 &&
            (tx.counterparty.includes('Komenda Miejska Policji') ||
              tx.title.includes('służbę policyjną'))
        )
        .reduce((s, t) => s + t.amount, 0);
      const estNet =
        policeTxSum > 0
          ? round2(policeTxSum)
          : round2((polCareer.shiftsCompleted || 0) * 420);
      result.push({
        id: `police_${polCareer.badgeNumber || 'service'}`,
        jobId: 'police_service',
        title: `${polCareer.rankLabel} (Odznaka: ${polCareer.badgeNumber || 'POL'})`,
        employer: 'Komenda Miejska Policji',
        employmentType: 'police',
        contractLabel: 'Stosunek służbowy — Funkcjonariusz Policji',
        startDate: polCareer.joinedDate || save.currentDate,
        endDate: null,
        status: 'active',
        terminationModeLabel: 'Służba w toku',
        monthsWorked: Math.floor((polCareer.shiftsCompleted || 0) / 15),
        shiftsCompleted: polCareer.shiftsCompleted || 0,
        totalEarnedNetPln: estNet,
        totalEarnedGrossPln: round2(estNet / 0.76),
        certificateNote: `Zdobyte punkty służby: ${polCareer.xp} XP.`,
      });
    }
  }

  // 7. Sync Uber Driver if active or completed rides
  const uber = save.uberDriver;
  if (
    uber &&
    (uber.totalRidesCompleted > 0 || (uber.cooperationMode && uber.cooperationMode !== 'none')) &&
    !result.some((e) => e.employmentType === 'uber')
  ) {
    const firstOrderDate =
      uber.history && uber.history.length > 0
        ? uber.history[uber.history.length - 1].date
        : save.currentDate;
    result.push({
      id: 'sync_uber',
      jobId: 'uber_driver',
      title: `Kierowca Przewozu Osób (${uber.cooperationMode === 'taxi_license' ? 'Własna Licencja TAXI' : 'Partner Flotowy'})`,
      employer: uber.fleetPartnerName || 'Uber / Bolt Partner Mobility',
      employmentType: 'uber',
      contractLabel: 'Współpraca przewozowa / Zlecenie',
      startDate: firstOrderDate,
      endDate: null,
      status: 'active',
      terminationModeLabel: 'Aktywna współpraca kierowcy',
      monthsWorked: Math.floor((uber.totalRidesCompleted || 0) / 40),
      shiftsCompleted: uber.totalRidesCompleted || 0,
      totalEarnedNetPln: round2(uber.totalEarnedPln || 0),
      totalEarnedGrossPln: round2((uber.totalEarnedPln || 0) * 1.18),
      certificateNote: `Zrealizowano ${uber.totalRidesCompleted} kursów ze średnią oceną ★${(uber.driverRating || 5).toFixed(2)}.`,
    });
  }

  // Sort: active first, then by endDate/startDate descending
  return result.sort((a, b) => {
    if (a.status === 'active' && b.status !== 'active') return -1;
    if (a.status !== 'active' && b.status === 'active') return 1;
    const dateA = a.endDate || a.startDate || '';
    const dateB = b.endDate || b.startDate || '';
    return dateB.localeCompare(dateA);
  });
}

export function getCareerSummaryStats(entries: CareerHistoryEntry[]): {
  totalPositions: number;
  activePositions: number;
  certificatesCount: number;
  totalNetEarned: number;
  totalGrossEarned: number;
  totalShifts: number;
} {
  let totalNetEarned = 0;
  let totalGrossEarned = 0;
  let activePositions = 0;
  let certificatesCount = 0;
  let totalShifts = 0;

  for (const e of entries) {
    totalNetEarned += e.totalEarnedNetPln || 0;
    totalGrossEarned += e.totalEarnedGrossPln || 0;
    totalShifts += e.shiftsCompleted || 0;
    if (e.status === 'active') activePositions += 1;
    if (e.status !== 'active' && e.certificateNumber) certificatesCount += 1;
  }

  return {
    totalPositions: entries.length,
    activePositions,
    certificatesCount,
    totalNetEarned: round2(totalNetEarned),
    totalGrossEarned: round2(totalGrossEarned),
    totalShifts,
  };
}
