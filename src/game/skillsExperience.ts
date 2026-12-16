import { buildUnifiedCareerHistory } from './careerHistory';
import { BusinessIndustryId, SaveGame, SkillDomainId } from './types';

export interface SkillDomainSpec {
  id: SkillDomainId;
  name: string;
  shortName: string;
  emoji: string;
  description: string;
  helpfulJobsHint: string;
}

export const SKILL_DOMAIN_SPECS: SkillDomainSpec[] = [
  {
    id: 'automotive',
    name: 'Motoryzacja & Mechanika',
    shortName: 'Motoryzacja',
    emoji: '🔧',
    description: 'Diagnostyka pojazdów, serwis, myjnia, detailing i obsługa warsztatu.',
    helpfulJobsHint: 'Praca: Mechanik samochodowy, Myjnia samochodowa',
  },
  {
    id: 'gastronomy',
    name: 'Gastronomia & Piekarstwo',
    shortName: 'Gastronomia',
    emoji: '🍔',
    description: 'Praca na kuchni, wypiek pieczywa, obsługa gości i normy Sanepidu.',
    helpfulJobsHint: 'Praca: Kucharz / Piekarz, Pomoc w kawiarni',
  },
  {
    id: 'retail',
    name: 'Handel & Obsługa Klienta',
    shortName: 'Handel',
    emoji: '🛒',
    description: 'Kasa fiskalna, zatowarowanie sklepu, sprzedaż i relacje z klientami.',
    helpfulJobsHint: 'Praca: Żabka, Sprzedawca w markecie',
  },
  {
    id: 'logistics',
    name: 'Transport & Logistyka',
    shortName: 'Logistyka',
    emoji: '🚛',
    description: 'Spedycja, przewozy ciężarowe, kurierka i zarządzanie magazynem.',
    helpfulJobsHint: 'Praca: Kurier InPost, Kierowca C/C+E, Specjalista Logistyki, Magazyn',
  },
  {
    id: 'agriculture',
    name: 'Rolnictwo & Hodowla',
    shortName: 'Rolnictwo',
    emoji: '🐄',
    description: 'Prowadzenie gospodarstwa, opieka nad stadem, sady i sezonowe zbiory.',
    helpfulJobsHint: 'Praca: Pracownik gospodarstwa rolnego',
  },
  {
    id: 'it_digital',
    name: 'IT, Grafika & E-commerce',
    shortName: 'IT & Digital',
    emoji: '💻',
    description: 'Programowanie, montaż, projekty cyfrowe oraz realizacja zleceń B2B.',
    helpfulJobsHint: 'Praca: Programista Full-Stack, Freelancer grafika/wideo, Zlecenia zdalne',
  },
  {
    id: 'management',
    name: 'Finanse, Biuro & Zarządzanie',
    shortName: 'Zarządzanie',
    emoji: '📊',
    description: 'Kosztorysy, rozliczenia, organizacja zespołu i utrzymanie płynności firmy.',
    helpfulJobsHint: 'Praca: Pracownik biurowy, Analityk Finansowy, Menadżer, Wiedza szkolna',
  },
  {
    id: 'construction',
    name: 'Budownictwo & Remonty',
    shortName: 'Budownictwo',
    emoji: '🧱',
    description: 'Prace budowlane, materiały, gospodarka magazynowa i obsługa sprzętu.',
    helpfulJobsHint: 'Praca: Praca pomocnicza na budowie, Magazyn',
  },
];

export const ALL_SKILL_DOMAINS: SkillDomainId[] = SKILL_DOMAIN_SPECS.map((s) => s.id);

export function getSkillDomainSpec(id: SkillDomainId): SkillDomainSpec {
  return SKILL_DOMAIN_SPECS.find((s) => s.id === id) ?? SKILL_DOMAIN_SPECS[0];
}

export function getSkillLevelMeta(score: number): {
  label: string;
  shortLabel: string;
  tier: 'novice' | 'beginner' | 'practitioner' | 'specialist' | 'expert';
  toneClass: string;
} {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  if (s >= 85) {
    return {
      label: 'Ekspert branżowy',
      shortLabel: 'Ekspert',
      tier: 'expert',
      toneClass: 'text-emerald-500',
    };
  }
  if (s >= 60) {
    return {
      label: 'Specjalista',
      shortLabel: 'Specjalista',
      tier: 'specialist',
      toneClass: 'text-sky-400',
    };
  }
  if (s >= 35) {
    return {
      label: 'Praktyk (gotowy na firmę)',
      shortLabel: 'Praktyk',
      tier: 'practitioner',
      toneClass: 'text-emerald-400',
    };
  }
  if (s >= 15) {
    return {
      label: 'Początkujący',
      shortLabel: 'Początkujący',
      tier: 'beginner',
      toneClass: 'text-amber-400',
    };
  }
  return {
    label: 'Nowicjusz (brak praktyki)',
    shortLabel: 'Nowicjusz',
    tier: 'novice',
    toneClass: 'text-rose-400',
  };
}

export function getJobSkillDomainWeights(jobId: string): Partial<Record<SkillDomainId, number>> {
  switch (jobId) {
    case 'flyers':
      return { retail: 1.5 };
    case 'car_wash':
      return { automotive: 3.0 };
    case 'mechanic_etat':
      return { automotive: 4.5, management: 0.8 };
    case 'cafe_helper':
      return { gastronomy: 3.0, retail: 1.0 };
    case 'gastro_cook':
      return { gastronomy: 4.5, management: 0.8 };
    case 'farm_worker':
      return { agriculture: 4.5, construction: 1.0 };
    case 'tutor':
      return { management: 2.0, it_digital: 1.2 };
    case 'warehouse_casual':
      return { logistics: 2.8, construction: 1.4 };
    case 'construction_helper':
      return { construction: 4.0, logistics: 0.8 };
    case 'freelance_media':
      return { it_digital: 3.8, management: 0.8 };
    case 'shop_clerk':
      return { retail: 4.0, management: 0.8 };
    case 'company_driver':
      return { logistics: 3.6, automotive: 1.2 };
    case 'logistics':
      return { logistics: 4.2, management: 2.2 };
    case 'customer_ops':
      return { management: 3.6, retail: 1.4 };
    case 'financial_analyst':
      return { management: 4.8, it_digital: 1.2 };
    case 'software_dev':
      return { it_digital: 5.2, management: 1.4 };
    case 'investment_director':
      return { management: 5.5 };
    default:
      return { management: 1.5 };
  }
}

export function mapIndustryToSkillDomains(industryId: BusinessIndustryId): {
  primary: SkillDomainId;
  secondary: SkillDomainId;
} {
  switch (industryId) {
    case 'cattle_farm':
      return { primary: 'agriculture', secondary: 'management' };
    case 'zabka_franchise':
      return { primary: 'retail', secondary: 'management' };
    case 'auto_mechanic':
      return { primary: 'automotive', secondary: 'management' };
    case 'bakery_cafe':
      return { primary: 'gastronomy', secondary: 'retail' };
    case 'restaurant_bistro':
      return { primary: 'gastronomy', secondary: 'management' };
    case 'car_wash_detailing':
      return { primary: 'automotive', secondary: 'retail' };
    case 'it_software_house':
      return { primary: 'it_digital', secondary: 'management' };
    case 'transport_logistics':
      return { primary: 'logistics', secondary: 'management' };
    case 'barber_beauty':
      return { primary: 'retail', secondary: 'management' };
    case 'building_materials':
      return { primary: 'construction', secondary: 'logistics' };
    case 'orchard_agrotourism':
      return { primary: 'agriculture', secondary: 'gastronomy' };
    case 'fitness_studio':
      return { primary: 'management', secondary: 'retail' };
  }
}

export function awardSkillExperience(
  save: SaveGame,
  gains: Partial<Record<SkillDomainId, number>>
): SaveGame {
  const prev = save.industryExperience || {};
  const next: Partial<Record<SkillDomainId, number>> = { ...prev };
  let changed = false;

  for (const domain of ALL_SKILL_DOMAINS) {
    const delta = gains[domain];
    if (typeof delta !== 'number' || !Number.isFinite(delta) || delta === 0) continue;
    const cur = typeof next[domain] === 'number' ? (next[domain] as number) : 0;
    const updated = Math.max(0, Math.min(100, Math.round((cur + delta) * 10) / 10));
    if (updated !== cur) {
      next[domain] = updated;
      changed = true;
    }
  }

  if (!changed) return save;
  return {
    ...save,
    industryExperience: next,
  };
}

export function getSkillScoresMap(save: SaveGame): Record<SkillDomainId, number> {
  const stored = save.industryExperience || {};
  const knowledge = Math.max(0, Math.min(100, save.knowledge ?? 0));
  const fitness = Math.max(0, Math.min(100, save.fitnessLevel ?? 35));

  const scores: Record<SkillDomainId, number> = {
    automotive: stored.automotive ?? 0,
    gastronomy: stored.gastronomy ?? 0,
    retail: stored.retail ?? 0,
    logistics: stored.logistics ?? 0,
    agriculture: stored.agriculture ?? 0,
    it_digital: stored.it_digital ?? 0,
    management: stored.management ?? 0,
    construction: stored.construction ?? 0,
  };

  // Backfill passive competence from unified career history (works seamlessly for existing saves)
  const careerEntries = buildUnifiedCareerHistory(save);
  for (const entry of careerEntries) {
    const shifts = Math.max(entry.shiftsCompleted || 0, (entry.monthsWorked || 0) * 14);
    const titleLow = `${entry.title} ${entry.employer}`.toLowerCase();

    if (entry.employmentType === 'zabka' || titleLow.includes('sprzedaw') || titleLow.includes('żabk')) {
      scores.retail = Math.max(scores.retail, Math.min(82, shifts * 2.4));
    } else if (
      entry.employmentType === 'inpost' ||
      entry.employmentType === 'trucking' ||
      titleLow.includes('kurier') ||
      titleLow.includes('logist') ||
      titleLow.includes('kierowc')
    ) {
      scores.logistics = Math.max(scores.logistics, Math.min(86, shifts * 2.6));
    } else if (entry.employmentType === 'uber') {
      scores.automotive = Math.max(scores.automotive, Math.min(60, shifts * 1.6));
      scores.retail = Math.max(scores.retail, Math.min(50, shifts * 1.2));
    } else if (
      titleLow.includes('mechanik') ||
      titleLow.includes('myjni') ||
      titleLow.includes('warsztat')
    ) {
      scores.automotive = Math.max(scores.automotive, Math.min(88, shifts * 2.8));
    } else if (
      titleLow.includes('kuchar') ||
      titleLow.includes('piekar') ||
      titleLow.includes('kawiarn') ||
      titleLow.includes('gastro')
    ) {
      scores.gastronomy = Math.max(scores.gastronomy, Math.min(88, shifts * 2.8));
    } else if (
      titleLow.includes('gospodar') ||
      titleLow.includes('roln') ||
      titleLow.includes('sad') ||
      titleLow.includes('farm')
    ) {
      scores.agriculture = Math.max(scores.agriculture, Math.min(88, shifts * 2.8));
    } else if (
      titleLow.includes('budow') ||
      titleLow.includes('remont') ||
      titleLow.includes('magazyn')
    ) {
      scores.construction = Math.max(scores.construction, Math.min(80, shifts * 2.4));
    } else if (
      titleLow.includes('programist') ||
      titleLow.includes('grafik') ||
      titleLow.includes('freelancer') ||
      titleLow.includes('it')
    ) {
      scores.it_digital = Math.max(scores.it_digital, Math.min(90, shifts * 3.0));
    } else if (
      titleLow.includes('analityk') ||
      titleLow.includes('biur') ||
      titleLow.includes('dyrektor') ||
      titleLow.includes('menadżer')
    ) {
      scores.management = Math.max(scores.management, Math.min(90, shifts * 2.8));
    }
  }

  // Credentials & general traits contribute realistic baseline aptitude
  if (save.hasDrivingLicense) {
    scores.automotive = Math.max(scores.automotive, Math.min(100, scores.automotive + 5));
  }
  const truckCreds = save.trucking?.credentials;
  if (truckCreds?.hasCatC) {
    scores.logistics = Math.max(scores.logistics, 24);
  }
  if (truckCreds?.hasCatCE) {
    scores.logistics = Math.max(scores.logistics, 38);
  }
  if (truckCreds?.hasKod95) {
    scores.logistics = Math.max(scores.logistics, Math.min(100, scores.logistics + 8));
  }
  if ((save.trucking?.completedOrders?.length || 0) > 0) {
    scores.logistics = Math.max(
      scores.logistics,
      Math.min(88, 12 + (save.trucking?.completedOrders?.length || 0) * 3.5)
    );
  }

  // General school knowledge boosts management & IT modestly
  scores.management = Math.max(scores.management, Math.round(knowledge * 0.28));
  scores.it_digital = Math.max(scores.it_digital, Math.round(knowledge * 0.22));
  if (fitness >= 65) {
    scores.construction = Math.max(scores.construction, Math.round((fitness - 50) * 0.35));
  }

  // Clamp & round
  for (const d of ALL_SKILL_DOMAINS) {
    scores[d] = Math.max(0, Math.min(100, Math.round(scores[d])));
  }
  return scores;
}

export interface BusinessReadinessReport {
  industryId: BusinessIndustryId;
  scorePct: number;
  isPrepared: boolean;
  levelLabel: string;
  primaryDomain: SkillDomainId;
  primaryScore: number;
  secondaryDomain: SkillDomainId;
  secondaryScore: number;
  riskSummary: string;
  helpfulHint: string;
}

export function evaluateBusinessIndustryReadiness(
  save: SaveGame,
  industryId: BusinessIndustryId
): BusinessReadinessReport {
  const scores = getSkillScoresMap(save);
  const { primary, secondary } = mapIndustryToSkillDomains(industryId);
  const primarySpec = getSkillDomainSpec(primary);
  const primaryScore = scores[primary];
  const secondaryScore = scores[secondary];

  // Weighted competence: 72% core craft + 28% business/supporting skill
  const scorePct = Math.max(0, Math.min(100, Math.round(primaryScore * 0.72 + secondaryScore * 0.28)));
  const level = getSkillLevelMeta(scorePct);
  const isPrepared = scorePct >= 35;

  let riskSummary: string;
  if (scorePct >= 65) {
    riskSummary =
      'Wysokie przygotowanie — znasz realia tej branży. Stabilny start, mniejsze straty i zaufanie klientów.';
  } else if (isPrepared) {
    riskSummary =
      'Wystarczające doświadczenie — znasz podstawy branży i ograniczasz ryzyko kosztownych błędów.';
  } else {
    riskSummary =
      'Brak doświadczenia w tej branży! Po otwarciu grożą częste potknięcia finansowe, niezadowolenie załogi i odpływ klientów (tylko ok. 14% szans, że uda się mimo braku wiedzy).';
  }

  return {
    industryId,
    scorePct,
    isPrepared,
    levelLabel: level.label,
    primaryDomain: primary,
    primaryScore,
    secondaryDomain: secondary,
    secondaryScore,
    riskSummary,
    helpfulHint: `${primarySpec.emoji} ${primarySpec.name}: ${primaryScore}% · ${primarySpec.helpfulJobsHint}`,
  };
}
