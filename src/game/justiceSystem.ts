import {
  CaseProceedingStatus,
  CourtCaseRecord,
  CourtCaseSeverity,
  CourtDefensePlea,
  CourtEmotionalStance,
  CourtEvidenceStrength,
  CourtFine,
  CriminalCaseRegistryEntry,
  ElectronicMonitoringSdeState,
  HeavyArrestProcedureState,
  HeavyArrestStep,
  HeavyCrimeKind,
  JudgeProfile,
  JudgeStyle,
  LegalState,
  PreventiveMeasureRecord,
  PrisonPassRecord,
  PrisonRegimeType,
  PrisonState,
  SaveGame,
  SdeViolationRecord,
  SmugglingBaronId,
} from './types';

export const CASE_PROCEEDING_STATUS_INFO: Record<
  CaseProceedingStatus,
  { label: string; shortLabel: string; description: string; badgeClass: string }
> = {
  NIEWYKRYTA: {
    label: 'Niewykryta',
    shortLabel: 'NIEWYKRYTA',
    description: 'Brak ustalonego sprawcy czynu — policja nie może automatycznie nikogo zatrzymać.',
    badgeClass: 'bg-slate-800 text-slate-300 border-slate-600',
  },
  W_TRAKCIE_DOCHODZENIA: {
    label: 'W trakcie dochodzenia',
    shortLabel: 'W TRAKCIE DOCHODZENIA',
    description: 'Policja i technicy kryminalistyki zbierają ślady, monitoring oraz zeznania.',
    badgeClass: 'bg-amber-950/70 text-amber-300 border-amber-500/40',
  },
  PODEJRZANY: {
    label: 'Podejrzany',
    shortLabel: 'PODEJRZANY',
    description: 'Istnieją uzasadnione przesłanki dowodowe wskazujące na konkretną osobę.',
    badgeClass: 'bg-orange-950/70 text-orange-300 border-orange-500/40',
  },
  ZATRZYMANY: {
    label: 'Zatrzymany',
    shortLabel: 'ZATRZYMANY',
    description: 'Osoba została ujęta przez policję — trwają czynności procesowe na komisariacie i w prokuraturze.',
    badgeClass: 'bg-rose-950/70 text-rose-300 border-rose-500/40',
  },
  OSKARZONY: {
    label: 'Oskarżony',
    shortLabel: 'OSKARŻONY',
    description: 'Prokuratura skierowała akt oskarżenia — sprawa trafiła na etap sądowy.',
    badgeClass: 'bg-purple-950/70 text-purple-300 border-purple-500/40',
  },
  WINNY: {
    label: 'Winny (Prawomocny wyrok sądu)',
    shortLabel: 'WINNY',
    description: 'Prawomocne skazanie wyrokiem sądu po przeprowadzeniu postępowania dowodowego.',
    badgeClass: 'bg-red-950/80 text-red-200 border-red-500/50',
  },
  NIEWINNY: {
    label: 'Niewinny (Uniewinnienie)',
    shortLabel: 'NIEWINNY',
    description: 'Sąd uniewinnił oskarżonego z zarzucanego czynu.',
    badgeClass: 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40',
  },
  UMORZONA: {
    label: 'Umorzona',
    shortLabel: 'UMORZONA',
    description: 'Postępowanie zakończone bez skazania (brak dowodów lub niewykrycie sprawcy).',
    badgeClass: 'bg-cyan-950/70 text-cyan-300 border-cyan-500/40',
  },
};

export const JUDGE_PROFILES: JudgeProfile[] = [
  {
    id: 'judge_lagodny_1',
    name: 'SSR dr Anna Kowalczyk-Maj',
    title: 'Sędzia Sądu Rejonowego · Wydział II Karny',
    style: 'lagodny',
    styleLabel: 'Łagodny (pro-resocjalizacyjny)',
    description:
      'Kładzie duży nacisk na resocjalizację, dowody obrony, świadków oraz okoliczności łagodzące. Chętniej stosuje wolnościowe środki zapobiegawcze i niższy wymiar kary w granicach ustawy.',
  },
  {
    id: 'judge_umiarkowany_1',
    name: 'SSO Piotr Wiśniewski',
    title: 'Sędzia Sądu Okręgowego · Wydział III Karny',
    style: 'umiarkowany',
    styleLabel: 'Umiarkowany (zrównoważony)',
    description:
      'Chłodno waży materiał dowodowy, szkodliwość czynu, historię skazań oraz argumenty obrony i prokuratury. Orzeka proporcjonalnie do wagi dowodów.',
  },
  {
    id: 'judge_surowy_1',
    name: 'SSO Marek Żelazny',
    title: 'Sędzia Sądu Okręgowego · Wydział Karny',
    style: 'surowy',
    styleLabel: 'Surowy (prewencja ogólna)',
    description:
      'Surowo ocenia ciężkie przestępstwa, przemyt, narkotyki, rozboje oraz recydywę. Rygorystycznie weryfikuje wnioski o tymczasowe aresztowanie i wymierza surowsze kary w granicach prawa.',
  },
];

export function pickJudgeForCase(seedNumber: number): JudgeProfile {
  const idx = Math.abs(Math.floor(seedNumber)) % JUDGE_PROFILES.length;
  return JUDGE_PROFILES[idx];
}

export function getJudgeProfileByStyle(style?: JudgeStyle): JudgeProfile {
  if (!style) return JUDGE_PROFILES[1];
  return JUDGE_PROFILES.find((j) => j.style === style) ?? JUDGE_PROFILES[1];
}

export const HEAVY_ARREST_STEP_TITLES: Record<
  HeavyArrestStep,
  { stepNumber: HeavyArrestStep; title: string; subtitle: string; authority: string }
> = {
  1: {
    stepNumber: 1,
    title: '1. Zatrzymanie na gorącym uczynku / z mocnymi dowodami',
    subtitle: 'Funkcjonariusze Policji zakładają kajdanki i informują o przyczynie zatrzymania (art. 244 KPK).',
    authority: 'Patrol Interwencyjny / Wydział Kryminalny Policji',
  },
  2: {
    stepNumber: 2,
    title: '2. Kontrola osobista i zabezpieczenie dowodów',
    subtitle: 'Przeszukanie zatrzymanego oraz pojazdu, zważenie i zaplombowanie zabezpieczonych dowodów rzeczowych.',
    authority: 'Technik Kryminalistyki Policji',
  },
  3: {
    stepNumber: 3,
    title: '3. Przewiezienie na Komendę Miejską Policji',
    subtitle: 'Konwój zatrzymanego radiowozem do policyjnej izby zatrzymań (PDOZ) na komisariacie.',
    authority: 'Konwój Policyjny KMP',
  },
  4: {
    stepNumber: 4,
    title: '4. Przesłuchanie zatrzymanego',
    subtitle: 'Złożenie wyjaśnień, odmowa zeznań, przedstawienie własnej wersji wydarzeń, wskazanie świadków, dowodów i obrońcy.',
    authority: 'Oficer Śledczy Wydziału Dochodzeniowo-Śledczego',
  },
  5: {
    stepNumber: 5,
    title: '5. Sporządzenie protokołu zatrzymania',
    subtitle: 'Oficjalne zaprotokołowanie godziny zatrzymania, zabezpieczonych dowodów, pouczeń i stanowiska procesowego.',
    authority: 'Komenda Miejska Policji',
  },
  6: {
    stepNumber: 6,
    title: '6. Powiadomienie Prokuratury Rejonowej / Okręgowej',
    subtitle: 'Przekazanie akt prokuratorowi, postawienie zarzutów i decyzja prokuratora o wniosku o tymczasowe aresztowanie.',
    authority: 'Prokurator Dyżurny Prokuratury Rejonowej',
  },
  7: {
    stepNumber: 7,
    title: '7. Posiedzenie sądu aresztowego',
    subtitle: 'Sąd rozpatruje wniosek prokuratora o tymczasowe aresztowanie lub stosuje wolnościowe środki zapobiegawcze.',
    authority: 'Sąd Rejonowy — Wydział Karny (Posiedzenie Aresztowe)',
  },
};

export function upsertCaseRegistryEntry(
  entries: CriminalCaseRegistryEntry[] | undefined,
  entry: CriminalCaseRegistryEntry
): CriminalCaseRegistryEntry[] {
  const list = [...(entries ?? [])];
  const idx = list.findIndex((e) => e.id === entry.id || e.caseNumber === entry.caseNumber);
  if (idx >= 0) {
    list[idx] = entry;
    return list;
  }
  return [entry, ...list].slice(0, 60);
}

export function updateCaseRegistryStatus(
  entries: CriminalCaseRegistryEntry[] | undefined,
  caseNumber: string,
  newStatus: CaseProceedingStatus,
  date: string,
  stageLabel: string,
  detail: string,
  extra?: Partial<CriminalCaseRegistryEntry>
): CriminalCaseRegistryEntry[] {
  const list = [...(entries ?? [])];
  const idx = list.findIndex((e) => e.caseNumber === caseNumber || e.id === caseNumber);
  if (idx >= 0) {
    const existing = list[idx];
    list[idx] = {
      ...existing,
      ...extra,
      updatedDate: date,
      proceedingStatus: newStatus,
      timeline: [
        ...existing.timeline,
        {
          date,
          stage: stageLabel,
          status: newStatus,
          detail,
        },
      ],
    };
    return list;
  }
  const created: CriminalCaseRegistryEntry = {
    id: `reg_${caseNumber}_${Date.now()}`,
    caseNumber,
    title: extra?.title ?? `Postępowanie karne ${caseNumber}`,
    crimeCategory: extra?.crimeCategory ?? 'Sprawa karna',
    startedDate: date,
    updatedDate: date,
    proceedingStatus: newStatus,
    perpetratorKnown: extra?.perpetratorKnown ?? (newStatus !== 'NIEWYKRYTA' && newStatus !== 'W_TRAKCIE_DOCHODZENIA'),
    evidenceSummary: extra?.evidenceSummary ?? [detail],
    protocolNumber: extra?.protocolNumber,
    prosecutorName: extra?.prosecutorName,
    judgeName: extra?.judgeName,
    judgeStyle: extra?.judgeStyle,
    verdictSummary: extra?.verdictSummary,
    timeline: [
      {
        date,
        stage: stageLabel,
        status: newStatus,
        detail,
      },
    ],
  };
  return [created, ...list].slice(0, 60);
}

/**
 * Computes the realistic court & prosecutor evaluation score.
 * Reduced weight of emotional stance (~4-8% max) and reduced weight of bare confession/denial.
 * Primary weight is on evidence strength, crime severity, prior convictions (recydywa),
 * witnesses, presented evidence, own version, lawyer, and the assigned judge's ruling style.
 */
export function evaluateJudicialDecisionFactors(params: {
  evidenceStrength: CourtEvidenceStrength;
  severity: CourtCaseSeverity;
  priorConvictionsCount: number;
  victimDamagesPln: number;
  plea: CourtDefensePlea;
  ownVersionText?: string;
  indicatedWitnesses?: string[];
  presentedEvidence?: string[];
  lawyerHired?: boolean;
  voluntarySurrender?: boolean;
  emotionalStance?: CourtEmotionalStance;
  judgeStyle?: JudgeStyle;
}): {
  convictionRiskPct: number;
  acquittalChancePct: number;
  nonCustodialChancePct: number;
  sentenceMultiplier: number;
  fineMultiplier: number;
  conversionToSuspendedOrFineProb: number;
  temporaryDetentionProbabilityPct: number;
  mitigatingFactors: string[];
  aggravatingFactors: string[];
  judicialReasoning: string;
} {
  const mitigating: string[] = [];
  const aggravating: string[] = [];
  const witnesses = (params.indicatedWitnesses ?? []).filter((w) => w.trim().length > 0);
  const evidence = (params.presentedEvidence ?? []).filter((e) => e.trim().length > 0);
  const ownVersion = (params.ownVersionText ?? '').trim();
  const judgeStyle: JudgeStyle = params.judgeStyle ?? 'umiarkowany';

  // 1. Base evidence weight (dominant factor)
  let convictionRisk = params.evidenceStrength === 'strong' ? 84 : 46;
  let sentenceMult = 1.0;

  if (params.evidenceStrength === 'strong') {
    aggravating.push('Twardy materiał dowodowy oskarżenia (ujęcie bezpośrednie, zabezpieczone dowody rzeczowe lub nagrania CCTV)');
  } else {
    mitigating.push('Poszlakowy charakter materiału dowodowego (zasada in dubio pro reo — art. 5 § 2 KPK)');
  }

  // 2. Crime severity & victim damages
  const isHeavyCrime =
    params.severity === 'drug_possession_large' ||
    params.severity === 'car_theft' ||
    params.severity === 'bike_robbery' ||
    params.severity === 'financial_crime' ||
    params.severity === 'homicide';

  if (params.severity === 'homicide') {
    convictionRisk += 14;
    sentenceMult += 0.35;
    aggravating.push('Zbrodnia zabójstwa lub śmiertelnego pobicia (Art. 148 / Art. 156 § 3 KK)');
  } else if (isHeavyCrime) {
    convictionRisk += 8;
    sentenceMult += 0.18;
    aggravating.push('Wysoki stopień społecznej szkodliwości zarzucanego czynu');
  } else if (params.severity === 'drug_possession_small' || params.severity === 'no_license' || params.severity === 'unpaid_fines') {
    sentenceMult -= 0.14;
    mitigating.push('Niższa społeczna szkodliwość czynu');
  }

  if (params.victimDamagesPln >= 40_000) {
    sentenceMult += 0.15;
    aggravating.push(`Znaczna wartość szkody / nielegalnego obrotu (${params.victimDamagesPln.toLocaleString('pl-PL')} zł)`);
  }

  // 3. Prior criminal record (Recydywa art. 64 KK)
  if (params.priorConvictionsCount > 0) {
    convictionRisk += Math.min(15, params.priorConvictionsCount * 5);
    sentenceMult += Math.min(0.42, params.priorConvictionsCount * 0.14);
    aggravating.push(`Uprzednia karalność (skazań w KRK: ${params.priorConvictionsCount}) — powrót do przestępstwa`);
  } else {
    sentenceMult -= 0.12;
    mitigating.push('Dotychczasowa niekaralność w Krajowym Rejestrze Karnym');
  }

  // 4. Plea & procedural defense (Confession is ONLY ONE element — does not automatically decide outcome!)
  if (params.plea === 'guilty') {
    convictionRisk += params.evidenceStrength === 'strong' ? 6 : 4;
    sentenceMult -= 0.14; // cooperation reduces sentence moderately, not by 50% on its own
    mitigating.push('Złożenie wyjaśnień i przyznanie się do winy (współpraca procesowa)');
  } else if (params.plea === 'not_guilty') {
    if (params.evidenceStrength === 'weak') {
      convictionRisk -= 8;
    }
  } else if (params.plea === 'refuse_testimony') {
    // Statutory right under art. 175 § 1 KPK — cannot be treated as aggravating!
    mitigating.push('Skorzystanie z ustawowego prawa do odmowy składania wyjaśnień (art. 175 § 1 KPK)');
  } else if (params.plea === 'own_version') {
    if (ownVersion.length >= 12) {
      convictionRisk -= 9;
      sentenceMult -= 0.08;
      mitigating.push('Przedstawienie własnej, spójnej wersji wydarzeń w wyjaśnieniach');
    }
  }

  // 5. Indicated witnesses & presented defense evidence
  if (witnesses.length > 0) {
    convictionRisk -= Math.min(15, witnesses.length * 6);
    sentenceMult -= Math.min(0.14, witnesses.length * 0.05);
    mitigating.push(`Wskazano świadków obrony (${witnesses.join(', ')})`);
  }
  if (evidence.length > 0) {
    convictionRisk -= Math.min(18, evidence.length * 7);
    sentenceMult -= Math.min(0.16, evidence.length * 0.06);
    mitigating.push(`Przedstawiono dowody odciążające (${evidence.join(', ')})`);
  }

  // 6. Professional Defense Counsel (Obrońca / Adwokat) & Voluntary Surrender
  if (params.lawyerHired) {
    convictionRisk -= 12;
    sentenceMult -= 0.16;
    mitigating.push('Udział profesjonalnego obrońcy (adwokata) w postępowaniu');
  }
  if (params.voluntarySurrender) {
    sentenceMult -= 0.15;
    mitigating.push('Dobrowolne zgłoszenie się do organów ścigania przed ujęciem');
  }

  // 7. Player Emotional Stance — REDUCED WEIGHT (~4-7% max modifier instead of dominating verdict!)
  if (params.emotionalStance === 'remorseful') {
    sentenceMult -= 0.06;
    mitigating.push('Wyrażenie skruchy na sali sądowej (niewielki czynnik pomocniczy)');
  } else if (params.emotionalStance === 'crying' || params.emotionalStance === 'sad') {
    sentenceMult -= 0.03;
  } else if (params.emotionalStance === 'cold') {
    sentenceMult += 0.05;
    aggravating.push('Chłodna, bezkrytyczna postawa wobec skutków czynu');
  }

  // 8. Individual Judge Style ('lagodny' | 'umiarkowany' | 'surowy')
  if (judgeStyle === 'lagodny') {
    convictionRisk -= 7;
    sentenceMult -= 0.18;
  } else if (judgeStyle === 'surowy') {
    convictionRisk += 7;
    sentenceMult += 0.22;
  }

  const clampedConvictionRisk = Math.max(8, Math.min(96, Math.round(convictionRisk)));
  const clampedSentenceMult = Math.max(0.48, Math.min(1.55, Number(sentenceMult.toFixed(2))));

  // Probability of converting a first-offender sentence into suspended sentence or fine
  let convertProb = params.priorConvictionsCount === 0 ? 0.58 : 0.14;
  if (isHeavyCrime) convertProb -= 0.24;
  if (params.lawyerHired) convertProb += 0.14;
  if (witnesses.length > 0) convertProb += 0.08;
  if (evidence.length > 0) convertProb += 0.08;
  if (params.voluntarySurrender) convertProb += 0.15;
  if (params.plea === 'guilty') convertProb += 0.10;
  if (params.emotionalStance === 'remorseful') convertProb += 0.05;
  if (params.emotionalStance === 'cold') convertProb -= 0.05;
  if (judgeStyle === 'lagodny') convertProb += 0.16;
  if (judgeStyle === 'surowy') convertProb -= 0.18;
  convertProb = Math.max(0.05, Math.min(0.92, Number(convertProb.toFixed(2))));

  // Temporary detention probability for pretrial court session
  let detentionProb =
    (isHeavyCrime ? 62 : 28) +
    (params.evidenceStrength === 'strong' ? 18 : -16) +
    params.priorConvictionsCount * 10 -
    (params.lawyerHired ? 14 : 0) -
    witnesses.length * 6 -
    evidence.length * 6 +
    (judgeStyle === 'surowy' ? 15 : judgeStyle === 'lagodny' ? -16 : 0);
  detentionProb = Math.max(10, Math.min(92, Math.round(detentionProb)));

  const judicialReasoning =
    judgeStyle === 'lagodny'
      ? 'Sąd w składzie o nastawieniu pro-resocjalizacyjnym (styl łagodny) szeroko uwzględnił argumenty obrony i okoliczności łagodzące.'
      : judgeStyle === 'surowy'
        ? 'Sąd w składzie o surowej linii orzeczniczej (styl surowy) położył nacisk na prewencję ogólną i nieuchronność kary.'
        : 'Sąd w składzie zrównoważonym (styl umiarkowany) dokonał proporcjonalnej oceny dowodów oraz stopnia winy.';

  const acquittalChancePct = Math.max(4, Math.min(72, 100 - clampedConvictionRisk));
  const nonCustodialChancePct = Math.round(convertProb * 100);
  const fineMultiplier = Math.max(
    0.55,
    Math.min(1.5, Number((0.4 + clampedSentenceMult * 0.6).toFixed(2)))
  );

  return {
    convictionRiskPct: clampedConvictionRisk,
    acquittalChancePct,
    nonCustodialChancePct,
    sentenceMultiplier: clampedSentenceMult,
    fineMultiplier,
    conversionToSuspendedOrFineProb: convertProb,
    temporaryDetentionProbabilityPct: detentionProb,
    mitigatingFactors: mitigating,
    aggravatingFactors: aggravating,
    judicialReasoning,
  };
}

/**
 * Initiates the mandatory 7-step Heavy Crime Arrest Procedure.
 * Blocks free roam immediately and opens the interactive 7-step procedure modal.
 */
export function initiateHeavyArrestProcedure(
  state: SaveGame,
  params: {
    crimeKind: HeavyCrimeKind;
    crimeTitle: string;
    charges: string[];
    seizedEvidence: string[];
    confiscatedCash: number;
    basePrisonDays: number;
    baseFineAmount: number;
    victimDamagesPln?: number;
    severity: CourtCaseSeverity;
    evidenceStrength?: CourtEvidenceStrength;
    caseNumber?: string;
    smugglingBaronId?: SmugglingBaronId;
    smugglingBaronAlias?: string;
    smugglingCargoKg?: number;
  }
): SaveGame {
  const existingCasesCount =
    (state.legal.pendingCourtCases?.length ?? 0) +
    (state.legal.verdicts?.length ?? 0) +
    (state.legal.caseRegistry?.length ?? 0) +
    1;
  const yearSuffix = (state.currentDate || '2026-09-01').slice(2, 4);
  const caseNumber =
    params.caseNumber || `II K ${100 + ((existingCasesCount * 37) % 880)}/${yearSuffix}`;
  const protocolNumber = `KMP-PDOZ/${existingCasesCount.toString().padStart(3, '0')}/${yearSuffix}`;
  const judgeProfile = pickJudgeForCase(
    existingCasesCount * 19 + state.currentTimeMinutes + params.basePrisonDays
  );

  const prosecutorName =
    params.crimeKind === 'smuggling' || params.crimeKind === 'armed_robbery'
      ? 'prok. Tomasz Krawczyk (Prokuratura Okręgowa — Wydział Śledczy)'
      : 'prok. Magdalena Nowicka (Prokuratura Rejonowa — Dział DS)';

  const prosecutorMotionForDetention =
    params.evidenceStrength !== 'weak' || params.basePrisonDays >= 365;

  const prosecutorMotionGrounds = [
    'Uzasadniona obawa ucieczki lub ukrywania się podejrzanego (art. 258 § 1 pkt 1 KPK)',
    'Obawa bezprawnego utrudniania postępowania karnego / matactwa (art. 258 § 1 pkt 2 KPK)',
    `Grożąca podejrzanemu surowa kara pozbawienia wolności (art. 258 § 2 KPK — ekspozycja ${Math.max(1, Math.round(params.basePrisonDays / 30))} mies.)`,
  ];

  const procedure: HeavyArrestProcedureState = {
    id: `heavy_arrest_${Date.now()}`,
    caseNumber,
    protocolNumber,
    crimeKind: params.crimeKind,
    crimeTitle: params.crimeTitle,
    charges: params.charges,
    seizedEvidence: params.seizedEvidence,
    confiscatedCash: params.confiscatedCash,
    basePrisonDays: params.basePrisonDays,
    baseFineAmount: params.baseFineAmount,
    victimDamagesPln: params.victimDamagesPln ?? params.confiscatedCash,
    severity: params.severity,
    evidenceStrength: params.evidenceStrength ?? 'strong',
    currentStep: 1,
    startedDate: state.currentDate,
    interrogationCompleted: false,
    selectedPlea: 'not_guilty',
    ownVersionText: '',
    indicatedWitnesses: [],
    presentedEvidence: [],
    lawyerRequested: false,
    prosecutorName,
    prosecutorMotionForDetention,
    prosecutorMotionGrounds,
    judgeProfile,
    smugglingBaronId: params.smugglingBaronId,
    smugglingBaronAlias: params.smugglingBaronAlias,
    smugglingCargoKg: params.smugglingCargoKg,
  };

  const nextRegistry = updateCaseRegistryStatus(
    state.legal.caseRegistry,
    caseNumber,
    'ZATRZYMANY',
    state.currentDate,
    'Etap 1–3: Zatrzymanie i konwój na KMP',
    `Zatrzymanie na gorącym uczynku / z mocnymi dowodami (${params.crimeTitle}). Protokół: ${protocolNumber}.`,
    {
      title: params.crimeTitle,
      crimeCategory: params.charges[0] || params.crimeTitle,
      perpetratorKnown: true,
      evidenceSummary: params.seizedEvidence,
      protocolNumber,
      prosecutorName,
      judgeName: judgeProfile.name,
      judgeStyle: judgeProfile.style,
    }
  );

  return {
    ...state,
    activeDrive: null, // Stop any active vehicle drive immediately upon arrest!
    legal: {
      ...state.legal,
      activeHeavyArrestProcedure: procedure,
      caseRegistry: nextRegistry,
    },
  };
}

/**
 * Advances the 7-step Heavy Arrest Procedure from step 1 through step 7.
 */
export function advanceHeavyArrestStep(
  state: SaveGame,
  input?: {
    selectedPlea?: CourtDefensePlea;
    ownVersionText?: string;
    indicatedWitnesses?: string[];
    presentedEvidence?: string[];
    lawyerRequested?: boolean;
    hireLawyerWithCashOrBank?: boolean;
  }
): SaveGame {
  const proc = state.legal.activeHeavyArrestProcedure;
  if (!proc) return state;

  let nextCash: number = state.cashBalance ?? 0;
  let nextBank: number = state.bankBalance ?? state.balance ?? 0;
  let lawyerRequested = input?.lawyerRequested ?? proc.lawyerRequested ?? false;

  if (input?.hireLawyerWithCashOrBank && !lawyerRequested) {
    const lawyerCost = 4500;
    if (nextBank >= lawyerCost) {
      nextBank -= lawyerCost;
      lawyerRequested = true;
    } else if (nextCash >= lawyerCost) {
      nextCash -= lawyerCost;
      lawyerRequested = true;
    }
  }

  const updatedProc: HeavyArrestProcedureState = {
    ...proc,
    selectedPlea: input?.selectedPlea ?? proc.selectedPlea,
    ownVersionText: input?.ownVersionText !== undefined ? input.ownVersionText : proc.ownVersionText,
    indicatedWitnesses: input?.indicatedWitnesses ?? proc.indicatedWitnesses,
    presentedEvidence: input?.presentedEvidence ?? proc.presentedEvidence,
    lawyerRequested,
    interrogationCompleted: proc.currentStep >= 4 ? true : proc.interrogationCompleted,
  };

  // Steps 1 -> 5: advance step by step
  if (proc.currentStep < 6) {
    const nextStep = (proc.currentStep + 1) as HeavyArrestStep;
    let nextRegistry = state.legal.caseRegistry;
    if (proc.currentStep === 4) {
      nextRegistry = updateCaseRegistryStatus(
        nextRegistry,
        proc.caseNumber,
        'ZATRZYMANY',
        state.currentDate,
        'Etap 4–5: Przesłuchanie i protokół zatrzymania',
        `Przesłuchano zatrzymanego (stanowisko: ${updatedProc.selectedPlea}). Sporządzono protokół ${proc.protocolNumber}.`
      );
    }
    return {
      ...state,
      cashBalance: nextCash,
      bankBalance: nextBank,
      balance: nextBank,
      currentTimeMinutes: (state.currentTimeMinutes + 25) % 1440,
      legal: {
        ...state.legal,
        caseRegistry: nextRegistry,
        activeHeavyArrestProcedure: {
          ...updatedProc,
          currentStep: nextStep,
          interrogationCompleted: nextStep > 4,
        },
      },
    };
  }

  // Step 6 -> Step 7: Prosecutor refers motion to the Court Detention Session (Posiedzenie sądu aresztowego)
  if (proc.currentStep === 6) {
    const priorConvictions = (state.legal.verdicts ?? []).filter((v) => v.isConviction).length;
    const evalFactors = evaluateJudicialDecisionFactors({
      evidenceStrength: updatedProc.evidenceStrength,
      severity: updatedProc.severity,
      priorConvictionsCount: priorConvictions,
      victimDamagesPln: updatedProc.victimDamagesPln,
      plea: updatedProc.selectedPlea ?? 'not_guilty',
      ownVersionText: updatedProc.ownVersionText,
      indicatedWitnesses: updatedProc.indicatedWitnesses,
      presentedEvidence: updatedProc.presentedEvidence,
      lawyerHired: updatedProc.lawyerRequested,
      judgeStyle: updatedProc.judgeProfile.style,
    });

    const roll =
      (state.currentTimeMinutes * 17 +
        updatedProc.basePrisonDays * 7 +
        (updatedProc.ownVersionText?.length ?? 0) * 13) %
      100;
    const applyDetention =
      updatedProc.prosecutorMotionForDetention &&
      roll < evalFactors.temporaryDetentionProbabilityPct;

    const detentionDays =
      updatedProc.judgeProfile.style === 'surowy'
        ? 7
        : updatedProc.judgeProfile.style === 'lagodny'
          ? 3
          : 5;

    const preventiveMeasuresApplied = applyDetention
      ? [`Tymczasowe aresztowanie na okres ${detentionDays} dni w Areszcie Śledczym „Czarny Bór”`]
      : [
          'Dozór Policji (obowiązek stawiennictwa w KMP)',
          'Zakaz opuszczania kraju',
          `Poręczenie majątkowe (${Math.max(3000, Math.round(updatedProc.baseFineAmount * 0.4)).toLocaleString('pl-PL')} zł)`,
        ];

    return {
      ...state,
      cashBalance: nextCash,
      bankBalance: nextBank,
      balance: nextBank,
      currentTimeMinutes: (state.currentTimeMinutes + 35) % 1440,
      legal: {
        ...state.legal,
        activeHeavyArrestProcedure: {
          ...updatedProc,
          currentStep: 7,
          detentionDecision: applyDetention ? 'applied' : 'refused_preventive_measures',
          detentionDaysApplied: applyDetention ? detentionDays : 0,
          preventiveMeasuresApplied,
        },
      },
    };
  }

  // Step 7 completion: Finalize court detention ruling -> transfer to Areszt Śledczy OR release under preventive measures & register OSKARŻONY court case
  const appliedDetention = updatedProc.detentionDecision === 'applied';
  const detentionDays = updatedProc.detentionDaysApplied || 5;

  const existingCases = (state.legal.pendingCourtCases ?? []).filter(
    (c) => c.caseNumber !== updatedProc.caseNumber
  );

  const newCourtCase: CourtCaseRecord = {
    id: `case_heavy_${Date.now()}`,
    caseNumber: updatedProc.caseNumber,
    charges: updatedProc.charges,
    summary: `Akt oskarżenia Prokuratury (${updatedProc.prosecutorName}) w sprawie: ${updatedProc.crimeTitle}.`,
    evidenceItems: [
      `Protokół zatrzymania ${updatedProc.protocolNumber}`,
      ...updatedProc.seizedEvidence,
    ],
    evidenceStrength: updatedProc.evidenceStrength,
    severity: updatedProc.severity,
    filedDate: state.currentDate,
    basePrisonDays: updatedProc.basePrisonDays,
    baseFineAmount: updatedProc.baseFineAmount,
    lawyerHired: Boolean(updatedProc.lawyerRequested),
    status: 'awaiting_plea',
    selectedPlea: updatedProc.selectedPlea,
    proceedingStatus: 'OSKARZONY',
    ownVersionText: updatedProc.ownVersionText,
    indicatedWitnesses: updatedProc.indicatedWitnesses,
    presentedEvidence: updatedProc.presentedEvidence,
    victimDamagesPln: updatedProc.victimDamagesPln,
    judgeProfile: updatedProc.judgeProfile,
    prosecutorName: updatedProc.prosecutorName,
    detentionProtocolNumber: updatedProc.protocolNumber,
  };

  const nextRegistry = updateCaseRegistryStatus(
    state.legal.caseRegistry,
    updatedProc.caseNumber,
    'OSKARZONY',
    state.currentDate,
    'Etap 6–7: Akt oskarżenia i posiedzenie aresztowe sądu',
    appliedDetention
      ? `Sąd (${updatedProc.judgeProfile.name}) zastosował tymczasowe aresztowanie na ${detentionDays} dni w Areszcie Śledczym „Czarny Bór”.`
      : `Sąd (${updatedProc.judgeProfile.name}) odmówił tymczasowego aresztowania i zastosował wolnościowe środki zapobiegawcze (dozór Policji, zakaz opuszczania kraju, poręczenie).`
  );

  if (appliedDetention) {
    const updatedLegal: LegalState = {
      ...state.legal,
      status: 'SKAZANY',
      wantedByPolice: false,
      wantedReason: null,
      wantedSeverity: null,
      activeInvestigation: null,
      activeHeavyArrestProcedure: null,
      pendingCourtCases: [newCourtCase, ...existingCases],
      caseRegistry: nextRegistry,
      pretrialDetention: {
        reason: `${updatedProc.crimeTitle} (${updatedProc.caseNumber})`,
        startedDate: state.currentDate,
        totalMinutes: detentionDays * 1440,
        remainingMinutes: detentionDays * 1440,
        baseVerdictDays: updatedProc.basePrisonDays,
        baseVerdictFine: updatedProc.baseFineAmount,
        lawyerHired: Boolean(updatedProc.lawyerRequested),
        lawyerFee: 4500,
        caseNumber: updatedProc.caseNumber,
        protocolNumber: updatedProc.protocolNumber,
        prosecutorName: updatedProc.prosecutorName,
        judgeProfile: updatedProc.judgeProfile,
        detentionGrounds: updatedProc.prosecutorMotionGrounds,
        releaseMotionSubmitted: false,
        periodReviewCount: 0,
        smugglingBaronId: updatedProc.smugglingBaronId,
        smugglingBaronAlias: updatedProc.smugglingBaronAlias,
        smugglingCargoKg: updatedProc.smugglingCargoKg,
        cooperatedWithPolice: false,
      },
      lastLegalNotice: {
        id: `ln_det_${Date.now()}`,
        text: `⛓️ Sąd zastosował tymczasowe aresztowanie na ${detentionDays} dni (${updatedProc.caseNumber})! Zostałeś przewieziony do Aresztu Śledczego „Czarny Bór”.`,
        tone: 'danger',
        date: state.currentDate,
      },
    };

    return {
      ...state,
      cashBalance: nextCash,
      bankBalance: nextBank,
      balance: nextBank,
      timeSpeed: 1,
      legal: updatedLegal,
    };
  }

  // Non-custodial preventive measures (Wolnościowe środki zapobiegawcze)
  const newPreventiveRecord: PreventiveMeasureRecord = {
    id: `pm_${Date.now()}`,
    caseNumber: updatedProc.caseNumber,
    measures: ['dozor_policji', 'zakaz_opuszczania_kraju', 'poreczenie_majatkowe'],
    bailAmountPaid: Math.max(3000, Math.round(updatedProc.baseFineAmount * 0.4)),
    appliedDate: state.currentDate,
    active: true,
  };

  const updatedLegalFree: LegalState = {
    ...state.legal,
    status: 'PODEJRZANY',
    wantedByPolice: false,
    wantedReason: null,
    wantedSeverity: null,
    activeInvestigation: null,
    activeHeavyArrestProcedure: null,
    pendingCourtCases: [newCourtCase, ...existingCases],
    caseRegistry: nextRegistry,
    preventiveMeasures: [newPreventiveRecord, ...(state.legal.preventiveMeasures ?? [])].slice(0, 30),
    lastLegalNotice: {
      id: `ln_pm_${Date.now()}`,
      text: `⚖️ Sąd odmówił tymczasowego aresztowania w sprawie ${updatedProc.caseNumber} i zastosował dozór Policji oraz zakaz opuszczania kraju. Odpowiadasz z wolnej stopy w aplikacji mSĄD!`,
      tone: 'warning',
      date: state.currentDate,
    },
  };

  return {
    ...state,
    cashBalance: nextCash,
    bankBalance: nextBank,
    balance: nextBank,
    legal: updatedLegalFree,
  };
}

/**
 * Submits a formal motion to revoke Temporary Detention (Wniosek o uchylenie tymczasowego aresztowania
 * lub zmianę na wolnościowy środek zapobiegawczy / poręczenie majątkowe).
 */
export function submitTemporaryDetentionReleaseMotion(
  state: SaveGame,
  justificationText: string,
  offerBailPLN: boolean
): { nextState: SaveGame; approved: boolean; message: string } {
  const pd = state.legal.pretrialDetention;
  if (!pd || pd.remainingMinutes <= 0) {
    return {
      nextState: state,
      approved: false,
      message: 'Nie przebywasz obecnie w tymczasowym aresztowaniu.',
    };
  }
  if (pd.releaseMotionSubmitted) {
    return {
      nextState: state,
      approved: false,
      message: 'Wniosek o uchylenie tymczasowego aresztowania w tym okresie był już rozpatrywany przez sąd.',
    };
  }

  const judgeStyle: JudgeStyle = pd.judgeProfile?.style ?? 'umiarkowany';
  const bailCost = offerBailPLN ? Math.max(4000, Math.round(pd.baseVerdictFine * 0.45)) : 0;

  if (offerBailPLN && ((state.bankBalance ?? state.balance ?? 0) + (state.cashBalance ?? 0)) < bailCost) {
    return {
      nextState: state,
      approved: false,
      message: `Brak środków na wpłatę poręczenia majątkowego (${bailCost.toLocaleString('pl-PL')} zł).`,
    };
  }

  let approvalChance = 28;
  if (pd.lawyerHired) approvalChance += 24;
  if (offerBailPLN) approvalChance += 26;
  if (justificationText.trim().length >= 15) approvalChance += 12;
  if (judgeStyle === 'lagodny') approvalChance += 18;
  if (judgeStyle === 'surowy') approvalChance -= 18;

  const roll = (state.currentTimeMinutes * 13 + justificationText.length * 11 + pd.baseVerdictDays) % 100;
  const approved = roll < Math.max(12, Math.min(88, approvalChance));

  if (approved) {
    let nextBank = state.bankBalance ?? state.balance ?? 0;
    let nextCash = state.cashBalance ?? 0;
    if (bailCost > 0) {
      if (nextBank >= bailCost) {
        nextBank -= bailCost;
      } else {
        const rem = bailCost - nextBank;
        nextBank = 0;
        nextCash = Math.max(0, nextCash - rem);
      }
    }

    const measure: PreventiveMeasureRecord = {
      id: `pm_uchylenie_${Date.now()}`,
      caseNumber: pd.caseNumber ?? 'II K / 26',
      measures: offerBailPLN
        ? ['dozor_policji', 'poreczenie_majatkowe', 'zakaz_opuszczania_kraju']
        : ['dozor_policji', 'zakaz_opuszczania_kraju'],
      bailAmountPaid: offerBailPLN ? bailCost : undefined,
      appliedDate: state.currentDate,
      active: true,
    };

    const msg = `⚖️ Sąd Rejonowy (${pd.judgeProfile?.name ?? 'Wydział Karny'}) uwzględnił wniosek o uchylenie tymczasowego aresztowania! Zostajesz zwolniony z Aresztu Śledczego „Czarny Bór” i odpowiadasz z wolnej stopy w aplikacji mSĄD.`;

    const hasPendingCases = (state.legal.pendingCourtCases?.length ?? 0) > 0;

    return {
      approved: true,
      message: msg,
      nextState: {
        ...state,
        cashBalance: nextCash,
        bankBalance: nextBank,
        balance: nextBank,
        legal: {
          ...state.legal,
          status: hasPendingCases ? 'PODEJRZANY' : 'NIEPOSZUKIWANY',
          pretrialDetention: null,
          preventiveMeasures: [measure, ...(state.legal.preventiveMeasures ?? [])].slice(0, 30),
          lastLegalNotice: {
            id: `ln_rel_${Date.now()}`,
            text: msg,
            tone: 'success',
            date: state.currentDate,
          },
        },
      },
    };
  }

  const msg = `⚖️ Sąd Rejonowy (${pd.judgeProfile?.name ?? 'Wydział Karny'}) nie uwzględnił wniosku o uchylenie tymczasowego aresztowania, wskazując na dalsze istnienie przesłanek z art. 258 KPK (obawa matactwa i surowa kara).`;
  return {
    approved: false,
    message: msg,
    nextState: {
      ...state,
      legal: {
        ...state.legal,
        pretrialDetention: {
          ...pd,
          releaseMotionSubmitted: true,
          releaseMotionResult: 'rejected',
          releaseMotionNote: msg,
        },
      },
    },
  };
}

function diffDaysBetweenISO(dateA: string, dateB: string): number {
  const a = Date.parse(`${dateA}T00:00:00Z`);
  const b = Date.parse(`${dateB}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 999;
  return Math.max(0, Math.round((b - a) / 86_400_000));
}

function addDaysToISO(dateISO: string, days: number): string {
  const ms = Date.parse(`${dateISO}T00:00:00Z`);
  if (Number.isNaN(ms)) return dateISO;
  return new Date(ms + days * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Switches or requests transfer between Closed Prison ('zamkniety') and Semi-Open Prison ('polotwarty')
 * based on good behavior (goodBehavior >= 62).
 */
export function requestPrisonRegimeTransfer(state: SaveGame): {
  nextState: SaveGame;
  approved: boolean;
  message: string;
} {
  const sent = state.legal.prisonSentence;
  if (!sent || sent.remainingMinutes <= 0) {
    return { nextState: state, approved: false, message: 'Nie odbywasz obecnie kary pozbawienia wolności.' };
  }
  const currentRegime: PrisonRegimeType = sent.regime ?? state.prison?.regime ?? 'zamkniety';
  if (currentRegime === 'polotwarty') {
    return {
      nextState: state,
      approved: false,
      message: 'Przebywasz już w zakładzie karnym typu półotwartego (Pawilon B).',
    };
  }

  const goodBehavior = state.prison?.goodBehavior ?? 50;
  if (goodBehavior < 62) {
    return {
      nextState: state,
      approved: false,
      message: `Komisja Penitencjarna odmówiła przeniesienia do zakładu półotwartego: wymagane dobre zachowanie min. 62% (obecnie ${Math.round(goodBehavior)}%). Pracuj w warsztacie lub uczęszczaj na zajęcia resocjalizacyjne.`,
    };
  }

  const msg =
    '✅ Komisja Penitencjarna Zakładu Karnego „Czarny Bór” przeniosła Cię z zakładu typu zamkniętego (Pawilon A) do zakładu typu półotwartego (Pawilon B)! Masz teraz prawo ubiegać się o przepustki okresowe.';
  return {
    approved: true,
    message: msg,
    nextState: {
      ...state,
      legal: {
        ...state.legal,
        prisonSentence: {
          ...sent,
          regime: 'polotwarty',
        },
      },
      prison: state.prison
        ? {
            ...state.prison,
            regime: 'polotwarty',
            dailyLogs: [
              {
                id: `plog_reg_${Date.now()}`,
                date: state.currentDate,
                text: msg,
                tone: 'positive' as const,
              },
              ...(state.prison.dailyLogs ?? []),
            ].slice(0, 30),
          }
        : undefined,
    },
  };
}

/**
 * Applies for a Temporary Prison Pass (Przepustka więzienna — art. 91 pkt 7 / art. 92 pkt 9 KKW).
 * Evaluates:
 * - Prison regime type (zamknięty vs półotwarty)
 * - Inmate behavior (goodBehavior)
 * - Escape risk (ryzyko ucieczki)
 * - Statutory limits in semi-open prison: at most once every 2 months (60 days), max 14 days total per year.
 */
export function requestPrisonPass(
  state: SaveGame,
  durationDays: 1 | 2 | 3,
  justification: string
): { nextState: SaveGame; approved: boolean; message: string } {
  const sent = state.legal.prisonSentence;
  if (!sent || sent.remainingMinutes <= 0) {
    return { nextState: state, approved: false, message: 'Nie przebywasz obecnie w zakładzie karnym.' };
  }
  if (state.prison?.activePass && state.prison.activePass.status === 'active') {
    return { nextState: state, approved: false, message: 'Korzystasz już z aktywnej przepustki więziennej.' };
  }

  const regime: PrisonRegimeType = sent.regime ?? state.prison?.regime ?? 'zamkniety';
  const goodBehavior = state.prison?.goodBehavior ?? 50;
  const currentYear = Number((state.currentDate || '2026-09-01').slice(0, 4)) || 2026;
  const trackedYear = state.prison?.passYearTracker ?? currentYear;
  const daysUsedYear = trackedYear === currentYear ? state.prison?.passDaysUsedThisYear ?? 0 : 0;
  const lastPassDate = state.prison?.lastPassGrantedDate ?? null;

  // 1. Check prison regime type
  if (regime === 'zamkniety') {
    return {
      nextState: state,
      approved: false,
      message:
        'Dyrektor Zakładu Karnego odrzucił wniosek: w zakładzie karnym typu zamkniętego (Pawilon A) przepustki systemowe nie przysługują. Złóż najpierw wniosek do Komisji Penitencjarnej o przeniesienie do zakładu typu półotwartego (Pawilon B).',
    };
  }

  // 2. Statutory semi-open prison frequency limit: no more often than once every 2 months (60 days)
  if (lastPassDate) {
    const daysSinceLast = diffDaysBetweenISO(lastPassDate, state.currentDate);
    if (daysSinceLast < 60) {
      const waitDays = 60 - daysSinceLast;
      return {
        nextState: state,
        approved: false,
        message: `Odmowa ustawowa (art. 92 pkt 9 KKW): W zakładzie karnym typu półotwartego przepustki udziela się nie częściej niż raz na 2 miesiące (60 dni). Kolejny wniosek możliwy za ${waitDays} dni.`,
      };
    }
  }

  // 3. Statutory semi-open prison annual total limit: max 14 days per year
  if (daysUsedYear + durationDays > 14) {
    return {
      nextState: state,
      approved: false,
      message: `Odmowa ustawowa (art. 92 pkt 9 KKW): Łączny okres przepustek w zakładzie typu półotwartego nie może przekroczyć 14 dni w roku (wykorzystano: ${daysUsedYear}/14 dni).`,
    };
  }

  // 4. Evaluate behavior & escape risk
  const infractions = state.prison?.disciplinaryInfractions ?? 0;
  const escapeRisk: 'niskie' | 'umiarkowane' | 'wysokie' =
    goodBehavior >= 75 && infractions === 0
      ? 'niskie'
      : goodBehavior >= 60 && infractions <= 1
        ? 'umiarkowane'
        : 'wysokie';

  if (goodBehavior < 60 || escapeRisk === 'wysokie') {
    const rejectedPass: PrisonPassRecord = {
      id: `pass_rej_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      requestedDate: state.currentDate,
      durationDays,
      justification: justification.trim() || 'Wniosek o przepustkę okresową',
      regimeAtRequest: regime,
      behaviorAtRequest: Math.round(goodBehavior),
      escapeRisk,
      status: 'rejected',
      decisionReason: `Negatywna prognoza kryminologiczno-społeczna (zachowanie: ${Math.round(goodBehavior)}%, ryzyko ucieczki: ${escapeRisk}).`,
    };
    return {
      approved: false,
      message: `❌ Dyrektor Zakładu Karnego „Czarny Bór” odmówił udzielenia przepustki: negatywna ocena zachowania (${Math.round(goodBehavior)}%) lub zbyt wysokie ryzyko niepowrotu (${escapeRisk}).`,
      nextState: {
        ...state,
        prison: state.prison
          ? {
              ...state.prison,
              passHistory: [
                rejectedPass,
                ...(state.prison.passHistory ?? []).filter((p) => p.id !== rejectedPass.id),
              ].slice(0, 30),
            }
          : undefined,
      },
    };
  }

  // Approved! Pause active prisonSentence onto activePass.pausedPrisonSentence so the player can roam the city map during the pass!
  const returnDeadlineDate = addDaysToISO(state.currentDate, durationDays);
  const returnDeadlineTotalMinutes = durationDays * 1440;

  const activePass: PrisonPassRecord = {
    id: `pass_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    requestedDate: state.currentDate,
    durationDays,
    justification: justification.trim() || 'Podtrzymanie więzi rodzinnych i przygotowanie do readaptacji',
    regimeAtRequest: regime,
    behaviorAtRequest: Math.round(goodBehavior),
    escapeRisk,
    status: 'active',
    decisionReason:
      'Pozytywna opinia wychowawcy i Komisji Penitencjarnej w zakładzie typu półotwartego (art. 92 pkt 9 KKW).',
    returnDeadlineDate,
    returnDeadlineTotalMinutes,
    pausedPrisonRemainingMinutes: sent.remainingMinutes,
    pausedPrisonSentence: sent,
  };

  return {
    approved: true,
    message: `🪪 Dyrektor Zakładu Karnego „Czarny Bór” udzielił Ci przepustki na ${durationDays} dni (do ${returnDeadlineDate})! Opuszczasz bramę zakładu — pamiętaj, aby wrócić do Zakładu Karnego „Czarny Bór” na mapie (lub zgłosić powrót) przed upływem terminu!`,
    nextState: {
      ...state,
      legal: {
        ...state.legal,
        status: 'NIEPOSZUKIWANY',
        prisonSentence: null,
        lastLegalNotice: {
          id: `ln_pass_${Date.now()}`,
          text: `🪪 Przebywasz na przepustce więziennej z Zakładu Karnego „Czarny Bór” (termin powrotu: ${returnDeadlineDate}). Staw się w bramie głównej więzienia na czas!`,
          tone: 'info',
          date: state.currentDate,
        },
      },
      prison: state.prison
        ? {
            ...state.prison,
            activePass,
            lastPassGrantedDate: state.currentDate,
            passDaysUsedThisYear: daysUsedYear + durationDays,
            passYearTracker: currentYear,
            passHistory: [
              activePass,
              ...(state.prison.passHistory ?? []).filter((p) => p.id !== activePass.id),
            ].slice(0, 30),
          }
        : undefined,
    },
  };
}

/**
 * Voluntary on-time return from an active Prison Pass at the Prison Gatehouse or panel.
 */
export function returnFromPrisonPass(state: SaveGame): { nextState: SaveGame; message: string } {
  const pass = state.prison?.activePass;
  if (!pass || pass.status !== 'active' || !pass.pausedPrisonSentence) {
    return { nextState: state, message: 'Nie przebywasz obecnie na aktywnej przepustce więziennej.' };
  }

  const completedPass: PrisonPassRecord = {
    ...pass,
    status: 'returned_on_time',
  };

  const restoredSentence = {
    ...pass.pausedPrisonSentence,
    remainingMinutes: Math.max(60, pass.pausedPrisonRemainingMinutes ?? pass.pausedPrisonSentence.remainingMinutes),
    regime: 'polotwarty' as const,
  };

  return {
    message:
      '✅ Stawiłeś się terminowo w Bramie Głównej Zakładu Karnego „Czarny Bór” po zakończeniu przepustki! Wychowawca odnotował wzorowe wywiązanie się z obowiązków (+10% dobrego zachowania).',
    nextState: {
      ...state,
      activeDrive: null,
      legal: {
        ...state.legal,
        status: 'SKAZANY',
        prisonSentence: restoredSentence,
      },
      prison: state.prison
        ? {
            ...state.prison,
            goodBehavior: Math.min(100, (state.prison.goodBehavior ?? 50) + 10),
            activePass: null,
            passHistory: [
              completedPass,
              ...(state.prison.passHistory ?? []).filter((p) => p.id !== pass.id),
            ].slice(0, 30),
          }
        : undefined,
    },
  };
}

/**
 * Applies to the Penitentiary Court (Sąd Penitencjarny) for Electronic Monitoring (Dozór Elektroniczny — bransoletka SDE).
 * Legal conditions (art. 43la KKW):
 * 1. Sentence does not exceed 1 year and 6 months (<= 540 days in game).
 * 2. Convict has a permanent place of residence (not homeless).
 * 3. Consent of adult household members (zgoda pełnoletnich domowników).
 * 4. Technical conditions allow 24/7 radio/cellular monitoring.
 * 5. Court's individual assessment of behavior & security concerns.
 */
export function requestElectronicMonitoringSde(
  state: SaveGame,
  params: {
    allowedStartHour: number; // e.g. 7
    allowedEndHour: number; // e.g. 19
    householdConsentConfirmed: boolean;
    justification: string;
  }
): { nextState: SaveGame; approved: boolean; message: string } {
  const sent = state.legal.prisonSentence;
  if (!sent || sent.remainingMinutes <= 0) {
    return {
      nextState: state,
      approved: false,
      message: 'Brak aktywnego wyroku pozbawienia wolności kwalifikującego się do Systemu Dozoru Elektronicznego (SDE).',
    };
  }
  if (state.legal.electronicMonitoringSde?.active) {
    return {
      nextState: state,
      approved: false,
      message: 'Odbywasz już karę w Systemie Dozoru Elektronicznego (bransoletka SDE na nodze).',
    };
  }

  const totalSentenceDays = Math.round(sent.totalMinutes / 1440);
  const remainingDays = Math.max(1, Math.ceil(sent.remainingMinutes / 1440));

  // Condition 1: Sentence <= 1.5 years (540 days)
  if (totalSentenceDays > 540) {
    return {
      nextState: state,
      approved: false,
      message: `Odmowa ustawowa (art. 43la § 1 pkt 1 KKW): Dozór elektroniczny (SDE) można zastosować wyłącznie wtedy, gdy orzeczona kara pozbawienia wolności nie przekracza 1 roku i 6 miesięcy (540 dni). Twój wyrok wynosi ${totalSentenceDays} dni.`,
    };
  }

  // Condition 2: Permanent residence (not homeless)
  const isHomeless = state.adulthoodHousing?.livingStatus === 'homeless';
  if (isHomeless) {
    return {
      nextState: state,
      approved: false,
      message:
        'Odmowa ustawowa (art. 43la § 1 pkt 3 KKW): Brak stałego miejsca pobytu (status osoby bezdomnej). Do montażu nadajnika stacjonarnego SDE wymagany jest dom lub mieszkanie.',
    };
  }

  // Condition 3: Adult household members' consent
  if (!params.householdConsentConfirmed) {
    return {
      nextState: state,
      approved: false,
      message:
        'Odmowa formalna (art. 43h § 3 KKW): Brak pisemnej zgody pełnoletnich osób wspólnie zamieszkujących na instalację urządzeń monitorujących SDE.',
    };
  }

  // Condition 5: Court assessment (behavior)
  const goodBehavior = state.prison?.goodBehavior ?? 50;
  if (goodBehavior < 45) {
    return {
      nextState: state,
      approved: false,
      message: `Sąd Penitencjarny odmówił udzielenia zgody na SDE: względy bezpieczeństwa oraz zachowanie w zakładzie karnym (${Math.round(goodBehavior)}%) przemawiają przeciwko odbywaniu kary poza zakładem.`,
    };
  }

  const residenceLabel =
    state.adulthoodHousing?.livingStatus === 'parents'
      ? 'Dom Rodziców (ul. Słoneczna 12)'
      : `Stałe miejsce zamieszkania (${state.realEstate?.propertyId ?? 'Mieszkanie / Dom'})`;

  const sh = String(params.allowedStartHour).padStart(2, '0');
  const eh = String(params.allowedEndHour).padStart(2, '0');
  const scheduleLabel = `${sh}:00–${eh}:00 (praca, nauka i zakupy); ${eh}:00–${sh}:00 (obowiązkowy pobyt w domu)`;

  const sdeState: ElectronicMonitoringSdeState = {
    active: true,
    caseNumber: sent.caseNumber ?? 'II K / SDE',
    reason: sent.reason,
    grantedDate: state.currentDate,
    totalMinutes: sent.remainingMinutes,
    remainingMinutes: sent.remainingMinutes,
    allowedStartHour: params.allowedStartHour,
    allowedEndHour: params.allowedEndHour,
    scheduleLabel,
    residenceLabel,
    householdConsentConfirmed: true,
    technicalConditionsMet: true,
    violationsCount: 0,
    violations: [],
  };

  return {
    approved: true,
    message: `📡 Sąd Penitencjarny udzielił zezwolenia na odbywanie pozostałych ${remainingDays} dni kary pozbawienia wolności w Systemie Dozoru Elektronicznego (bransoletka SDE na nodze)! Możesz przebywać poza domem wyłącznie w godzinach ${sh}:00–${eh}:00. Poza tymi godzinami musisz przebywać w swoim miejscu zamieszkania!`,
    nextState: {
      ...state,
      legal: {
        ...state.legal,
        status: 'NIEPOSZUKIWANY',
        prisonSentence: null, // Sentence transferred to electronicMonitoringSde
        electronicMonitoringSde: sdeState,
        lastLegalNotice: {
          id: `ln_sde_${Date.now()}`,
          text: `📡 Aktywny System Dozoru Elektronicznego (bransoletka SDE na nodze). Harmonogram wyjść: ${sh}:00–${eh}:00. Przestrzegaj godzin pobytu w domu!`,
          tone: 'info',
          date: state.currentDate,
        },
      },
    },
  };
}

/**
 * Checks if a player under Electronic Monitoring (bransoletka SDE) is violating their court-approved
 * schedule by being outside their home during curfew hours.
 * If violated: records the violation, notifies authorities, and on repeated breach (2nd violation) revokes SDE and returns the player to prison.
 */
export function evaluateSdeCurfewCompliance(
  state: SaveGame,
  isPlayerInsideOwnHome: boolean,
  currentLocationLabel: string
): {
  nextState: SaveGame;
  violationTriggered: boolean;
  revokedToPrison: boolean;
  alertMessage: string | null;
} {
  const sde = state.legal.electronicMonitoringSde;
  if (!sde || !sde.active || sde.remainingMinutes <= 0) {
    return { nextState: state, violationTriggered: false, revokedToPrison: false, alertMessage: null };
  }

  const minOfDay = ((Math.floor(state.currentTimeMinutes) % 1440) + 1440) % 1440;
  const hourOfDay = minOfDay / 60;
  const inAllowedWindow =
    hourOfDay >= sde.allowedStartHour && hourOfDay < sde.allowedEndHour;

  if (inAllowedWindow || isPlayerInsideOwnHome) {
    return { nextState: state, violationTriggered: false, revokedToPrison: false, alertMessage: null };
  }

  // Throttle violation checks to at most once every 90 in-game minutes
  const totalElapsedGuess =
    (Date.parse(`${state.currentDate}T00:00:00Z`) / 60000 || 0) + minOfDay;
  if (sde.lastViolationTotalMin && totalElapsedGuess - sde.lastViolationTotalMin < 90) {
    return { nextState: state, violationTriggered: false, revokedToPrison: false, alertMessage: null };
  }

  const newViolationsCount = sde.violationsCount + 1;
  const hh = String(Math.floor(minOfDay / 60)).padStart(2, '0');
  const mm = String(minOfDay % 60).padStart(2, '0');
  const timeLabel = `${hh}:${mm}`;

  // Second violation -> Penitentiary Court revokes SDE (art. 43zaa KKW) and returns player to prison!
  if (newViolationsCount >= 2) {
    const violationRecord: SdeViolationRecord = {
      id: `sde_viol_${Date.now()}`,
      date: state.currentDate,
      timeLabel,
      locationLabel: currentLocationLabel,
      description: `Rażące naruszenie harmonogramu SDE o godz. ${timeLabel} poza miejscem pobytu (${currentLocationLabel}).`,
      reportedToCourt: true,
      consequence: 'revoked_to_prison',
    };

    const alertMessage = `🚨 CENTRALA MONITOROWANIA SDE & SĄD PENITENCJARNY: Wykryto ponowne złamanie harmonogramu bransoletki SDE o godz. ${timeLabel} (${currentLocationLabel})! Sąd Penitencjarny uchylił zezwolenie na dozór elektroniczny (art. 43zaa KKW) — patrol Policji doprowadził Cię z powrotem do Zakładu Karnego „Czarny Bór” (Pawilon A Zamknięty)!`;

    return {
      violationTriggered: true,
      revokedToPrison: true,
      alertMessage,
      nextState: {
        ...state,
        activeDrive: null,
        legal: {
          ...state.legal,
          status: 'SKAZANY',
          prisonSentence: {
            reason: `${sde.reason} (Uchylony Dozór Elektroniczny SDE — naruszenie harmonogramu)`,
            startedDate: state.currentDate,
            totalMinutes: sde.totalMinutes,
            remainingMinutes: Math.max(1440, sde.remainingMinutes),
            caseNumber: sde.caseNumber,
            regime: 'zamkniety',
          },
          electronicMonitoringSde: {
            ...sde,
            active: false,
            violationsCount: newViolationsCount,
            lastViolationTotalMin: totalElapsedGuess,
            violations: [violationRecord, ...sde.violations].slice(0, 20),
          },
          lastLegalNotice: {
            id: `ln_sde_rev_${Date.now()}`,
            text: alertMessage,
            tone: 'danger',
            date: state.currentDate,
          },
        },
        prison: state.prison
          ? {
              ...state.prison,
              regime: 'zamkniety',
              goodBehavior: Math.max(15, (state.prison.goodBehavior ?? 50) - 25),
            }
          : undefined,
      },
    };
  }

  // First violation -> Warning + formal report to probation officer & Penitentiary Court
  const violationRecord: SdeViolationRecord = {
    id: `sde_viol_${Date.now()}`,
    date: state.currentDate,
    timeLabel,
    locationLabel: currentLocationLabel,
    description: `Przebywanie poza domem o godz. ${timeLabel} w czasie objętym obowiązkiem pobytu stacjonarnego (${currentLocationLabel}).`,
    reportedToCourt: true,
    consequence: 'warning',
  };

  const alertMessage = `⚠️ ALARM BRANSOLETKI SDE (1/2): Centrala Dozoru Elektronicznego zarejestrowała Twoją nieobecność w domu o godz. ${timeLabel}! Powiadomiono kuratora sądowego i Sąd Penitencjarny — natychmiast wróć do domu, bo kolejne naruszenie spowoduje uchylenie SDE i osadzenie w więzieniu!`;

  return {
    violationTriggered: true,
    revokedToPrison: false,
    alertMessage,
    nextState: {
      ...state,
      legal: {
        ...state.legal,
        electronicMonitoringSde: {
          ...sde,
          violationsCount: newViolationsCount,
          lastViolationTotalMin: totalElapsedGuess,
          violations: [violationRecord, ...sde.violations].slice(0, 20),
        },
        lastLegalNotice: {
          id: `ln_sde_warn_${Date.now()}`,
          text: alertMessage,
          tone: 'warning',
          date: state.currentDate,
        },
      },
    },
  };
}

/**
 * Builds a unified CourtFine representing victim restitution (full vehicle value)
 * plus the criminal fine penalty upon failed vehicle theft & perpetrator identification.
 */
export function buildVehicleTheftRestitutionFine(params: {
  id: string;
  vehicleLabel: string;
  vehicleValuePln: number;
  finePenaltyPln: number;
  issuedDate: string;
  dueDate: string;
  ticketNumber: string;
  authority?: string;
  location?: string;
}): CourtFine {
  const cleanVehicleValue = Math.max(0, Math.round(params.vehicleValuePln));
  const cleanFinePenalty = Math.max(100, Math.round(params.finePenaltyPln));
  const totalAmount = cleanVehicleValue + cleanFinePenalty;
  return {
    id: params.id,
    reason: `Zadośćuczynienie poszkodowanej (${params.vehicleLabel}): wartość pojazdu ${cleanVehicleValue.toLocaleString('pl-PL')} zł + kara grzywny ${cleanFinePenalty.toLocaleString('pl-PL')} zł`,
    amount: totalAmount,
    issuedDate: params.issuedDate,
    dueDate: params.dueDate,
    paid: false,
    authority: params.authority ?? 'Sąd Rejonowy / Policja (Art. 46 § 1 KK + grzywna)',
    ticketNumber: params.ticketNumber,
    penaltyPoints: 0,
    location: params.location ?? 'Miasto / Jurysdykcja PL',
    vehicleRestitutionPln: cleanVehicleValue,
    finePenaltyPln: cleanFinePenalty,
  };
}
