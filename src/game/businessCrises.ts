import { getBusinessIndustryById, getBusinessPlotById } from './business';
import { diffDaysIso } from './businessCompliance';
import { formatPLN } from './catalog';
import {
  BusinessCrisisHistoryItem,
  BusinessCrisisId,
  BusinessCrisisState,
  MBiznesState,
  OwnedBusinessPlot,
} from './types';

export interface BusinessCrisisTemplate {
  id: BusinessCrisisId;
  title: string;
  categoryLabel: string;
  severity: 'high' | 'critical';
  description: string;
  minDays: number;
  maxDays: number;
  revenueMultiplier: number;
  operatingCostMultiplier: number;
  baseDailyExtraDrain: number;
  dailyReputationDrop: number;
  baseFullFixCost: number;
  basePartialFixCost: number;
  baseInitialDamage: number;
  requiresEmployees?: boolean;
  targetSinglePlot?: boolean;
  forcesPlotClosureOnStart?: boolean;
  weight: number;
}

export const BUSINESS_CRISIS_CATALOG: BusinessCrisisTemplate[] = [
  {
    id: 'demand_crash',
    title: 'Załamanie Popytu i Agresywna Wojna Cenowa',
    categoryLabel: 'Kryzys Rynkowy',
    severity: 'high',
    description:
      'Wielka sieć konkurencyjna otworzyła punkt z dumpingowymi cenami. Liczba klientów gwałtownie spadła, a koszty marketingu poszybowały w górę.',
    minDays: 18,
    maxDays: 32,
    revenueMultiplier: 0.52,
    operatingCostMultiplier: 1.25,
    baseDailyExtraDrain: 240,
    dailyReputationDrop: 1.1,
    baseFullFixCost: 11500,
    basePartialFixCost: 4800,
    baseInitialDamage: 2400,
    weight: 2.2,
  },
  {
    id: 'equipment_breakdown',
    title: 'Krytyczna Awaria Linii / Sprzętu i Przestój',
    categoryLabel: 'Awaria Techniczna',
    severity: 'critical',
    description:
      'Główne maszyny, chłodnie lub infrastruktura w lokalu uległy poważnej awarii. Produkcja kuleje, towar się marnuje, a serwis liczy podwójnie.',
    minDays: 14,
    maxDays: 24,
    revenueMultiplier: 0.42,
    operatingCostMultiplier: 1.45,
    baseDailyExtraDrain: 420,
    dailyReputationDrop: 1.6,
    baseFullFixCost: 14500,
    basePartialFixCost: 5900,
    baseInitialDamage: 3800,
    targetSinglePlot: true,
    weight: 2.0,
  },
  {
    id: 'supply_shock',
    title: 'Szok Energetyczny i Kryzys Dostaw Surowców',
    categoryLabel: 'Kryzys Kosztowy',
    severity: 'high',
    description:
      'Główny hurtownik zerwał umowę, a ceny energii i towaru skoczyły skokowo. Marże stopniały do zera i każda dostawa generuje dodatkowe straty.',
    minDays: 20,
    maxDays: 35,
    revenueMultiplier: 0.72,
    operatingCostMultiplier: 1.68,
    baseDailyExtraDrain: 310,
    dailyReputationDrop: 0.9,
    baseFullFixCost: 10800,
    basePartialFixCost: 4500,
    baseInitialDamage: 2200,
    weight: 2.1,
  },
  {
    id: 'staff_strike',
    title: 'Strajk Załogi, Masowe L4 i Żądanie Podwyżek',
    categoryLabel: 'Kryzys Kadrowy',
    severity: 'critical',
    description:
      'Pracownicy są przeciążeni lub niezadowoleni z warunków i płac — większość załogi poszła na L4 lub wstrzymała pracę, lecz pensje dalej się naliczają.',
    minDays: 12,
    maxDays: 22,
    revenueMultiplier: 0.34,
    operatingCostMultiplier: 1.28,
    baseDailyExtraDrain: 360,
    dailyReputationDrop: 2.1,
    baseFullFixCost: 13200,
    basePartialFixCost: 5400,
    baseInitialDamage: 2900,
    requiresEmployees: true,
    targetSinglePlot: true,
    weight: 2.6,
  },
  {
    id: 'cashflow_insolvency',
    title: 'Zator Płatniczy i Niewypłacalny Kontrahent',
    categoryLabel: 'Kryzys Płynności',
    severity: 'critical',
    description:
      'Kluczowy odbiorca ogłosił upadłość z niezapłaconymi fakturami, a windykacja oraz blokada limitu kupieckiego paraliżują finanse firmy.',
    minDays: 16,
    maxDays: 28,
    revenueMultiplier: 0.62,
    operatingCostMultiplier: 1.32,
    baseDailyExtraDrain: 520,
    dailyReputationDrop: 1.3,
    baseFullFixCost: 16800,
    basePartialFixCost: 6800,
    baseInitialDamage: 5200,
    weight: 1.9,
  },
  {
    id: 'catastrophic_incident',
    title: 'Pożar Zaplecza / Zalanie i Szkoda Losowa',
    categoryLabel: 'Katastrofa w Lokalu',
    severity: 'critical',
    description:
      'Poważne zdarzenie losowe uszkodziło zaplecze oraz towar w lokalu. Obiekt wymaga pilnego remontu i utylizacji zniszczonego wyposażenia.',
    minDays: 16,
    maxDays: 26,
    revenueMultiplier: 0.25,
    operatingCostMultiplier: 1.5,
    baseDailyExtraDrain: 580,
    dailyReputationDrop: 2.4,
    baseFullFixCost: 21000,
    basePartialFixCost: 8500,
    baseInitialDamage: 6500,
    targetSinglePlot: true,
    forcesPlotClosureOnStart: true,
    weight: 1.2,
  },
  {
    id: 'pr_boycott',
    title: 'Kryzys Wizerunkowy i Bojkot Klientów w Sieci',
    categoryLabel: 'Kryzys PR',
    severity: 'high',
    description:
      'Negatywna afera wokół jakości obsługi obiegła lokalne media. Klienci odwołują zlecenia, a konkurencja przejmuje rynek.',
    minDays: 15,
    maxDays: 25,
    revenueMultiplier: 0.48,
    operatingCostMultiplier: 1.22,
    baseDailyExtraDrain: 280,
    dailyReputationDrop: 2.3,
    baseFullFixCost: 12400,
    basePartialFixCost: 5100,
    baseInitialDamage: 1800,
    weight: 1.8,
  },
  {
    id: 'macro_recession',
    title: 'Głęboka Recesja Gospodarcza i Inflacja w Mieście',
    categoryLabel: 'Kryzys Makroekonomiczny',
    severity: 'critical',
    description:
      'Spowolnienie gospodarcze mocno uderza w całą branżę: konsumenci tną wydatki, rosną stopy procentowe i opłaty lokalne.',
    minDays: 24,
    maxDays: 40,
    revenueMultiplier: 0.58,
    operatingCostMultiplier: 1.42,
    baseDailyExtraDrain: 390,
    dailyReputationDrop: 0.8,
    baseFullFixCost: 18500,
    basePartialFixCost: 7600,
    baseInitialDamage: 3200,
    weight: 1.5,
  },
];

function clampNum(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function maybeRollNewBusinessCrisis(
  biz: MBiznesState,
  nextDate: string,
  options?: { forceStaffStrikeIfPayrollOverdue?: boolean }
): {
  crisis: BusinessCrisisState | null;
  updatedPlots: OwnedBusinessPlot[];
  initialDamage: number;
  highlight: string | null;
} {
  if (biz.activeCrisis) {
    return { crisis: null, updatedPlots: biz.ownedPlots, initialDamage: 0, highlight: null };
  }
  const activePlots = (biz.ownedPlots || []).filter((p) => p.industryId && p.isOpen);
  if (activePlots.length === 0) {
    return { crisis: null, updatedPlots: biz.ownedPlots, initialDamage: 0, highlight: null };
  }

  // Cooldown between crises: at least 10 days (unless forced by unpaid salaries)
  const daysSinceEnded = biz.lastCrisisEndedDate ? diffDaysIso(biz.lastCrisisEndedDate, nextDate) : 99;
  const daysSinceStart = biz.activatedDate ? diffDaysIso(biz.activatedDate, nextDate) : 99;
  if (!options?.forceStaffStrikeIfPayrollOverdue && (daysSinceStart < 6 || daysSinceEnded < 10)) {
    return { crisis: null, updatedPlots: biz.ownedPlots, initialDamage: 0, highlight: null };
  }

  const totalEmployees = activePlots.reduce((s, p) => s + Math.max(0, p.employees || 0), 0);
  const avgRep = activePlots.reduce((s, p) => s + (p.reputation ?? 55), 0) / activePlots.length;
  const unpaidCount = (biz.obligations || []).filter((o) => o.status === 'unpaid').length;
  const avgCompliance =
    activePlots.reduce(
      (s, p) =>
        s +
        ((p.hygieneScore ?? 85) + (p.bhpFireScore ?? 85) + (p.taxDocsScore ?? 85)) / 3,
      0
    ) / activePlots.length;

  const hired = biz.hiredServices || [];
  let crisisChance = 0.032 + Math.min(0.025, activePlots.length * 0.007);
  if (avgCompliance < 62) crisisChance += 0.022;
  if (avgRep < 50) crisisChance += 0.02;
  if (unpaidCount >= 2) crisisChance += 0.025;
  if ((biz.businessBalance || 0) < 0) crisisChance += 0.018;

  let serviceMitigation = 1;
  if (hired.includes('accountant')) serviceMitigation -= 0.16;
  if (hired.includes('eco_legal_service')) serviceMitigation -= 0.28;
  if (hired.includes('bhp_fire_service')) serviceMitigation -= 0.22;
  if (hired.includes('cleaning_company')) serviceMitigation -= 0.12;
  crisisChance *= Math.max(0.32, serviceMitigation);

  if (!options?.forceStaffStrikeIfPayrollOverdue && Math.random() >= crisisChance) {
    return { crisis: null, updatedPlots: biz.ownedPlots, initialDamage: 0, highlight: null };
  }

  const eligible = BUSINESS_CRISIS_CATALOG.filter((tpl) => {
    if (tpl.requiresEmployees && totalEmployees === 0) return false;
    if (options?.forceStaffStrikeIfPayrollOverdue) {
      return tpl.id === 'staff_strike' || tpl.id === 'cashflow_insolvency';
    }
    return true;
  });
  const pool = eligible.length > 0 ? eligible : BUSINESS_CRISIS_CATALOG;
  const weightedPool = pool.map((tpl) => {
    let w = tpl.weight;
    if (hired.includes('accountant') && tpl.id === 'cashflow_insolvency') w *= 0.35;
    if (hired.includes('eco_legal_service') && tpl.id === 'pr_boycott') w *= 0.45;
    if (hired.includes('bhp_fire_service') && (tpl.id === 'equipment_breakdown' || tpl.id === 'catastrophic_incident' || tpl.id === 'staff_strike')) w *= 0.45;
    return { tpl, weight: w };
  });
  const totalWeight = weightedPool.reduce((s, item) => s + item.weight, 0);
  let r = Math.random() * totalWeight;
  let picked = weightedPool[0].tpl;
  for (const item of weightedPool) {
    r -= item.weight;
    if (r <= 0) {
      picked = item.tpl;
      break;
    }
  }

  // Pick affected plot if single-plot crisis
  let targetPlot: OwnedBusinessPlot | undefined;
  if (picked.targetSinglePlot) {
    const withStaff = picked.requiresEmployees
      ? activePlots.filter((p) => p.employees > 0)
      : activePlots;
    const candidates = withStaff.length > 0 ? withStaff : activePlots;
    targetPlot = candidates[Math.floor(Math.random() * candidates.length)];
  }

  const sizeScale = targetPlot
    ? 1 + (Math.max(1, targetPlot.level) - 1) * 0.25 + Math.max(0, targetPlot.employees) * 0.14
    : 1 + Math.max(0, activePlots.length - 1) * 0.42 + totalEmployees * 0.08;

  const durationDays =
    picked.minDays + Math.floor(Math.random() * (picked.maxDays - picked.minDays + 1));

  const targetSpec = targetPlot ? getBusinessPlotById(targetPlot.plotId) : null;
  const targetInd = targetPlot?.industryId ? getBusinessIndustryById(targetPlot.industryId) : null;
  const targetName = targetPlot
    ? targetPlot.customUnitName || `${targetSpec?.shortName || ''}${targetInd ? ` (${targetInd.shortName})` : ''}`
    : undefined;

  const fullFixCost = Math.round((picked.baseFullFixCost * sizeScale) / 100) * 100;
  const partialFixCost = Math.round((picked.basePartialFixCost * sizeScale) / 100) * 100;
  const dailyExtraDrainPln = Math.round(picked.baseDailyExtraDrain * (0.75 + sizeScale * 0.35));
  const initialDamagePln = Math.round((picked.baseInitialDamage * sizeScale) / 50) * 50;

  const crisis: BusinessCrisisState = {
    id: picked.id,
    title: picked.title,
    categoryLabel: picked.categoryLabel,
    severity: picked.severity,
    description: targetName ? `${picked.description} Dotyczy lokalu: ${targetName}.` : picked.description,
    startedDate: nextDate,
    totalDays: durationDays,
    daysLeft: durationDays,
    affectedPlotId: targetPlot?.plotId,
    affectedPlotName: targetName,
    revenueMultiplier: picked.revenueMultiplier,
    operatingCostMultiplier: picked.operatingCostMultiplier,
    dailyExtraDrainPln,
    dailyReputationDrop: picked.dailyReputationDrop,
    fullFixCost,
    partialFixCost,
    initialDamagePln,
  };

  const updatedPlots = biz.ownedPlots.map((p) => {
    if (picked.forcesPlotClosureOnStart && targetPlot && p.plotId === targetPlot.plotId) {
      return {
        ...p,
        isOpen: false,
        reputation: clampNum((p.reputation ?? 55) - 12, 0, 100),
      };
    }
    if (!targetPlot || p.plotId === targetPlot.plotId) {
      return {
        ...p,
        reputation: clampNum((p.reputation ?? 55) - 6, 0, 100),
      };
    }
    return p;
  });

  return {
    crisis,
    updatedPlots,
    initialDamage: initialDamagePln,
    highlight: `🔥 CIĘŻKI KRYZYS W FIRMIE: ${picked.title} (szac. strata na starcie -${formatPLN(initialDamagePln)}, czas trwania ~${durationDays} dni)!`,
  };
}

export function tickActiveBusinessCrisis(
  crisis: BusinessCrisisState,
  nextDate: string
): {
  nextCrisis: BusinessCrisisState | null;
  dailyDrain: number;
  repDrop: number;
  endedHistoryItem: BusinessCrisisHistoryItem | null;
  highlight: string | null;
} {
  const nextDaysLeft = crisis.daysLeft - 1;
  if (nextDaysLeft <= 0) {
    const historyItem: BusinessCrisisHistoryItem = {
      id: `crisis_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      crisisId: crisis.id,
      title: crisis.title,
      startedDate: crisis.startedDate,
      endedDate: nextDate,
      outcome: 'survived',
      totalCostPaid: crisis.initialDamagePln,
    };
    return {
      nextCrisis: null,
      dailyDrain: 0,
      repDrop: 0,
      endedHistoryItem: historyItem,
      highlight: `🌤️ Kryzys firmowy „${crisis.title}” wygasł po ciężkiej walce o przetrwanie.`,
    };
  }

  return {
    nextCrisis: {
      ...crisis,
      daysLeft: nextDaysLeft,
    },
    dailyDrain: crisis.dailyExtraDrainPln,
    repDrop: crisis.dailyReputationDrop,
    endedHistoryItem: null,
    highlight: null,
  };
}
