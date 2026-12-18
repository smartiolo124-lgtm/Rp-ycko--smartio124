import { formatPLN } from './catalog';
import type { SaveGame } from './types';

export interface WholesaleOfferSpec {
  id: string;
  name: string;
  icon: string;
  category: 'cannabis' | 'powder' | 'mixed_vip';
  kg: number;
  buyPricePln: number;
  sellMinPln: number;
  sellMaxPln: number;
  basePullOverBonusPct: number; // added chance of random full inspection
  baseDetectionPct: number; // chance customs finds cargo during full inspection (without concealment)
  description: string;
  badge: string;
}

export interface WholesaleContrabandLoad {
  id: string;
  offerId: string;
  label: string;
  icon: string;
  kg: number;
  buyPricePln: number;
  concealmentCostPln: number;
  sellMinPln: number;
  sellMaxPln: number;
  basePullOverBonusPct: number;
  baseDetectionPct: number;
  concealed: boolean;
  paymentMethod: 'crypto_card' | 'cash';
  purchasedDate: string;
}

export interface BorderCrossingStats {
  totalCrossings: number;
  successfulRuns: number;
  caughtCount: number;
  escapesCount: number;
  bribesPaidCount: number;
  totalKgDelivered: number;
  totalGrossEarnedPln: number;
  totalNetProfitPln: number;
  bestSingleRunProfitPln: number;
}

export const WHOLESALE_CONCEALMENT_RATE = 0.16; // +16% cost for anti-scent foil & hidden compartments
export const WHOLESALE_CONCEALMENT_DETECTION_REDUCTION = 0.42; // -42% relative detection risk

export const WHOLESALE_CONTRABAND_OFFERS: WholesaleOfferSpec[] = [
  {
    id: 'ws_susz_2kg',
    name: 'Zielony Susz — Paczka Hurt 2 kg',
    icon: '🌿',
    category: 'cannabis',
    kg: 2,
    buyPricePln: 28000,
    sellMinPln: 62000,
    sellMaxPln: 84000,
    basePullOverBonusPct: 6,
    baseDetectionPct: 52,
    badge: 'STARTER 2 KG',
    description:
      'Dwa kilogramy próżniowo pakowanego suszu. Mała objętość — łatwiej ukryć w bagażniku lub kole zapasowym. Przewieź za granicę na wschód (E30 / A2).',
  },
  {
    id: 'ws_susz_5kg',
    name: 'Susz Premium — Karton Hurt 5 kg',
    icon: '📦',
    category: 'cannabis',
    kg: 5,
    buyPricePln: 65000,
    sellMinPln: 148000,
    sellMaxPln: 198000,
    basePullOverBonusPct: 12,
    baseDetectionPct: 64,
    badge: 'HURT 5 KG',
    description:
      'Pięciokilogramowy ładunek z północy. Solidny przebicie na wschodnim punkcie odbioru (+83k do +133k zł czystego zysku z jednego przejazdu).',
  },
  {
    id: 'ws_proszek_3kg',
    name: 'Biały Proszek — Kostki Hurt 3 kg',
    icon: '❄️',
    category: 'powder',
    kg: 3,
    buyPricePln: 135000,
    sellMinPln: 310000,
    sellMaxPln: 420000,
    basePullOverBonusPct: 17,
    baseDetectionPct: 72,
    badge: 'WYSOKI ZYSK 3 KG',
    description:
      'Trzy kilogramy czystych kostek wysokiej próby. Bardzo duże ryzyko przy wyrywkowej kontroli celnej, ale jeden udany kurs zwraca auto klasy premium.',
  },
  {
    id: 'ws_vip_10kg',
    name: 'Partia VIP — Hurtowy Transport 10 kg',
    icon: '💎',
    category: 'mixed_vip',
    kg: 10,
    buyPricePln: 390000,
    sellMinPln: 920000,
    sellMaxPln: 1280000,
    basePullOverBonusPct: 24,
    baseDetectionPct: 82,
    badge: 'MAX ZYSK 10 KG',
    description:
      'Ogromna hurtowa partia 10 kg (mix suszu i białych kostek). W razie wpadki grozi wieloletnie więzienie i konfiskata, ale udany przejazd daje nawet +890 000 zł zysku!',
  },
];

export function createInitialBorderStats(): BorderCrossingStats {
  return {
    totalCrossings: 0,
    successfulRuns: 0,
    caughtCount: 0,
    escapesCount: 0,
    bribesPaidCount: 0,
    totalKgDelivered: 0,
    totalGrossEarnedPln: 0,
    totalNetProfitPln: 0,
    bestSingleRunProfitPln: 0,
  };
}

export function getWholesaleLoads(state: SaveGame): WholesaleContrabandLoad[] {
  return Array.isArray(state.wholesaleContraband) ? state.wholesaleContraband : [];
}

export function getWholesaleTotals(state: SaveGame): {
  loadCount: number;
  totalKg: number;
  totalCostPln: number;
  totalSellMinPln: number;
  totalSellMaxPln: number;
  maxPullOverBonusPct: number;
  effectiveDetectionPct: number;
  allConcealed: boolean;
} {
  const loads = getWholesaleLoads(state);
  if (loads.length === 0) {
    return {
      loadCount: 0,
      totalKg: 0,
      totalCostPln: 0,
      totalSellMinPln: 0,
      totalSellMaxPln: 0,
      maxPullOverBonusPct: 0,
      effectiveDetectionPct: 0,
      allConcealed: false,
    };
  }
  const totalKg = loads.reduce((s, l) => s + l.kg, 0);
  const totalCostPln = loads.reduce((s, l) => s + l.buyPricePln + (l.concealmentCostPln || 0), 0);
  const totalSellMinPln = loads.reduce((s, l) => s + l.sellMinPln, 0);
  const totalSellMaxPln = loads.reduce((s, l) => s + l.sellMaxPln, 0);
  const maxPullOverBonusPct = Math.min(
    36,
    loads.reduce((m, l) => Math.max(m, l.basePullOverBonusPct), 0) + Math.max(0, (loads.length - 1) * 5)
  );
  const weightedBaseDetect =
    loads.reduce((s, l) => s + l.baseDetectionPct * l.kg, 0) / Math.max(1, totalKg);
  const concealedKg = loads.filter((l) => l.concealed).reduce((s, l) => s + l.kg, 0);
  const concealedShare = concealedKg / Math.max(1, totalKg);
  const extraKgPenalty = Math.min(18, Math.max(0, totalKg - 2) * 2.2);
  const effectiveDetectionPct = Math.round(
    Math.max(
      14,
      Math.min(
        94,
        (weightedBaseDetect + extraKgPenalty) *
          (1 - concealedShare * WHOLESALE_CONCEALMENT_DETECTION_REDUCTION)
      )
    )
  );
  return {
    loadCount: loads.length,
    totalKg: Math.round(totalKg * 10) / 10,
    totalCostPln,
    totalSellMinPln,
    totalSellMaxPln,
    maxPullOverBonusPct,
    effectiveDetectionPct,
    allConcealed: loads.every((l) => l.concealed),
  };
}

export function buyWholesaleContraband(
  state: SaveGame,
  offerId: string,
  method: 'crypto_card' | 'cash',
  withConcealment: boolean
): { nextState: SaveGame; error?: string; message?: string } {
  const offer = WHOLESALE_CONTRABAND_OFFERS.find((o) => o.id === offerId);
  if (!offer) {
    return { nextState: state, error: 'Nie znaleziono wybranej partii hurtowej.' };
  }
  const concealmentCost = withConcealment ? Math.round(offer.buyPricePln * WHOLESALE_CONCEALMENT_RATE) : 0;
  const totalCost = offer.buyPricePln + concealmentCost;

  let next = state;
  if (method === 'crypto_card') {
    const cryptoBal = state.cryptoCard?.cryptoBalancePln ?? 0;
    if (cryptoBal < totalCost) {
      return {
        nextState: state,
        error: `Za mało środków na Karcie Krypto BTC (potrzeba ${formatPLN(totalCost)}, masz ${formatPLN(cryptoBal)}).`,
      };
    }
    next = {
      ...next,
      cryptoCard: {
        ...(state.cryptoCard as NonNullable<SaveGame['cryptoCard']>),
        cryptoBalancePln: Math.round((cryptoBal - totalCost) * 100) / 100,
      },
    };
  } else {
    const cash = state.cashBalance || 0;
    if (cash < totalCost) {
      return {
        nextState: state,
        error: `Za mało gotówki w portfelu na odbiór hurtowy (potrzeba ${formatPLN(totalCost)}, masz ${formatPLN(cash)}).`,
      };
    }
    next = {
      ...next,
      cashBalance: Math.round((cash - totalCost) * 100) / 100,
    };
  }

  const newLoad: WholesaleContrabandLoad = {
    id: `ws_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    offerId: offer.id,
    label: offer.name,
    icon: offer.icon,
    kg: offer.kg,
    buyPricePln: offer.buyPricePln,
    concealmentCostPln: concealmentCost,
    sellMinPln: offer.sellMinPln,
    sellMaxPln: offer.sellMaxPln,
    basePullOverBonusPct: offer.basePullOverBonusPct,
    baseDetectionPct: offer.baseDetectionPct,
    concealed: withConcealment,
    paymentMethod: method,
    purchasedDate: state.currentDate,
  };

  const prevLoads = getWholesaleLoads(next);
  next = {
    ...next,
    wholesaleContraband: [...prevLoads, newLoad],
    events: [
      {
        id: `evt_ws_${Date.now()}`,
        date: next.currentDate,
        title: `🧅 Zakup hurtowy (.onion): ${offer.kg} kg`,
        description: `${offer.name}${withConcealment ? ' (podwójne dno)' : ''} za ${formatPLN(totalCost)}. Przewieź towar przez Przejście Graniczne Wschód (E30 / A2).`,
        tone: 'warning',
        amount: -totalCost,
      },
      ...(next.events || []).slice(0, 60),
    ],
  };

  return {
    nextState: next,
    message: `Odebrano ${offer.kg} kg w skrytce (${withConcealment ? 'folia antyzapachowa + podwójne dno' : 'standardowe torby'}). Jedź prostą drogą na wschód (A2 / E30) przez Przejście Graniczne do punktu odbioru za granicą!`,
  };
}

export function sellWholesaleContrabandAcrossBorder(state: SaveGame): {
  nextState: SaveGame;
  error?: string;
  soldKg: number;
  grossPln: number;
  netProfitPln: number;
  message?: string;
} {
  const loads = getWholesaleLoads(state);
  if (loads.length === 0) {
    return {
      nextState: state,
      soldKg: 0,
      grossPln: 0,
      netProfitPln: 0,
      error: 'Nie przewozisz obecnie żadnego ładunku hurtowego.',
    };
  }
  const totals = getWholesaleTotals(state);
  let grossPln = 0;
  for (const l of loads) {
    const t = 0.2 + Math.random() * 0.8;
    grossPln += Math.round((l.sellMinPln + (l.sellMaxPln - l.sellMinPln) * t) / 100) * 100;
  }
  const netProfitPln = grossPln - totals.totalCostPln;
  const prevStats = state.borderCrossingStats || createInitialBorderStats();

  const nextState: SaveGame = {
    ...state,
    cashBalance: Math.round(((state.cashBalance || 0) + grossPln) * 100) / 100,
    wholesaleContraband: [],
    borderCrossingStats: {
      ...prevStats,
      successfulRuns: prevStats.successfulRuns + 1,
      totalKgDelivered: Math.round((prevStats.totalKgDelivered + totals.totalKg) * 10) / 10,
      totalGrossEarnedPln: prevStats.totalGrossEarnedPln + grossPln,
      totalNetProfitPln: prevStats.totalNetProfitPln + netProfitPln,
      bestSingleRunProfitPln: Math.max(prevStats.bestSingleRunProfitPln, netProfitPln),
    },
    events: [
      {
        id: `evt_ws_sell_${Date.now()}`,
        date: state.currentDate,
        title: `💰 Udany przerzut za granicę (${totals.totalKg} kg)`,
        description: `Odbiorca za granicą wypłacił ${formatPLN(grossPln)} gotówką (czysty zysk: ${netProfitPln >= 0 ? '+' : ''}${formatPLN(netProfitPln)}).`,
        tone: 'positive',
        amount: grossPln,
      },
      ...(state.events || []).slice(0, 60),
    ],
  };

  return {
    nextState,
    soldKg: totals.totalKg,
    grossPln,
    netProfitPln,
    message: `Transakcja zakończona! Otrzymałeś ${formatPLN(grossPln)} gotówką (zysk netto: ${netProfitPln >= 0 ? '+' : ''}${formatPLN(netProfitPln)}) za ${totals.totalKg} kg.`,
  };
}

/**
 * Deterministic visual vehicle queue & random pull-over simulation at the Border Crossing.
 * Provides dozens of realistic queued vehicles waiting for document checks AND cars
 * actively pulling off into the North Random Full Inspection Bay.
 */
export interface BorderVisualVehicle {
  id: string;
  x: number;
  y: number;
  angle: number;
  len: number;
  w: number;
  color: string;
  kind: 'sedan' | 'suv' | 'van' | 'tir' | 'police';
  plate: string;
  status: 'queue' | 'booth' | 'pulling_over' | 'inspection' | 'leaving';
  brakeLight: boolean;
}

const QUEUE_PALETTE = [
  '#e2e8f0',
  '#334155',
  '#1d4ed8',
  '#b91c1c',
  '#0f766e',
  '#64748b',
  '#d97706',
  '#1e293b',
  '#f8fafc',
  '#4f46e5',
  '#15803d',
  '#475569',
];

export function getBorderQueueVisualVehicles(nowSec: number): BorderVisualVehicle[] {
  const vehicles: BorderVisualVehicle[] = [];
  // 3 eastbound queue lanes (center y: 12626, 12668, 12710) — dense queue stretching ~2,200 px!
  // We keep lane 0 (12626) moving slower with clear gap near the player booth area so players
  // can weave up smoothly to the booth without getting stuck on solid static blocks.
  const laneYs = [12626, 12668, 12710];
  const counts = [7, 10, 12]; // 29 queued vehicles on the eastbound approach!

  for (let li = 0; li < laneYs.length; li++) {
    const ly = laneYs[li];
    const count = counts[li];
    const isOuterLane = li === 2;
    for (let i = 0; i < count; i++) {
      // Leave a natural drive-in opening around x = 52200..52460 on lane 0 for the player
      if (li === 0 && i === 0) continue;
      // Smooth slow creep cycle (stop-and-go queue feel)
      const cycle = ((nowSec * (0.28 + li * 0.04) + i * 1.37 + li * 2.1) % 10);
      const crawlOffset = cycle < 2.2 ? (cycle / 2.2) * 16 : cycle < 7.8 ? 16 : 16 * (1 - (cycle - 7.8) / 2.2);
      const spacing = isOuterLane ? 132 : 108;
      const startX = li === 0 ? 52120 : li === 1 ? 52320 : 52340;
      const x = startX - i * spacing - (i > 0 ? crawlOffset : 0);
      const isTir = isOuterLane && i % 2 === 1;
      const isVan = !isTir && (i + li) % 4 === 2;
      vehicles.push({
        id: `bq_eb_${li}_${i}`,
        x,
        y: ly,
        angle: 0,
        len: isTir ? 96 : isVan ? 58 : 44,
        w: isTir ? 25 : isVan ? 22 : 19,
        color: isTir ? (i % 4 === 1 ? '#f8fafc' : '#334155') : QUEUE_PALETTE[(i * 7 + li * 5) % QUEUE_PALETTE.length],
        kind: isTir ? 'tir' : isVan ? 'van' : i % 3 === 0 ? 'suv' : 'sedan',
        plate: `PL ${String(10 + ((i * 13 + li * 7) % 89))}${String.fromCharCode(65 + ((i + li) % 24))}${String.fromCharCode(65 + ((i * 3) % 24))}`,
        status: i === 0 ? 'booth' : 'queue',
        brakeLight: cycle >= 1.8 && cycle < 8.5,
      });
    }
  }

  // Westbound return queue (smaller queue on WB lanes: 12450, 12492)
  const wbLaneYs = [12450, 12492];
  for (let li = 0; li < wbLaneYs.length; li++) {
    const count = li === 0 ? 6 : 5;
    for (let i = 0; i < count; i++) {
      const cycle = ((nowSec * 0.35 + i * 1.9 + li) % 8);
      const crawl = cycle < 3 ? (cycle / 3) * 14 : 14 * (1 - (cycle - 3) / 5);
      vehicles.push({
        id: `bq_wb_${li}_${i}`,
        x: 52680 + i * 116 + crawl,
        y: wbLaneYs[li],
        angle: Math.PI,
        len: i % 4 === 3 ? 64 : 44,
        w: i % 4 === 3 ? 22 : 19,
        color: QUEUE_PALETTE[(i * 5 + li * 3 + 2) % QUEUE_PALETTE.length],
        kind: i % 4 === 3 ? 'van' : 'sedan',
        plate: `BY ${100 + ((i * 17 + li * 9) % 890)}`,
        status: i === 0 ? 'booth' : 'queue',
        brakeLight: cycle >= 2.5,
      });
    }
  }

  // Parked vehicles inside North Random Full Inspection Bay (y: 12215..12345, x: 51920..52960)
  const bayCars: Array<{ x: number; y: number; color: string; kind: BorderVisualVehicle['kind']; len: number; w: number; angle: number }> = [
    { x: 52040, y: 12252, color: '#0f172a', kind: 'police', len: 46, w: 20, angle: 0 },
    { x: 52280, y: 12262, color: '#dc2626', kind: 'van', len: 58, w: 22, angle: 0 },
    { x: 52520, y: 12262, color: '#f8fafc', kind: 'suv', len: 46, w: 21, angle: 0 },
    { x: 52790, y: 12255, color: '#1d4ed8', kind: 'sedan', len: 44, w: 19, angle: 0 },
    // South customs/seized vehicles lot
    { x: 52120, y: 12865, color: '#475569', kind: 'tir', len: 94, w: 25, angle: 0 },
    { x: 52460, y: 12865, color: '#b45309', kind: 'van', len: 58, w: 22, angle: 0 },
    { x: 52780, y: 12865, color: '#1e293b', kind: 'police', len: 46, w: 20, angle: Math.PI },
  ];
  bayCars.forEach((c, idx) => {
    vehicles.push({
      id: `bq_bay_${idx}`,
      x: c.x,
      y: c.y,
      angle: c.angle,
      len: c.len,
      w: c.w,
      color: c.color,
      kind: c.kind,
      plate: c.kind === 'police' ? 'SG 0421' : `KONTROLA`,
      status: 'inspection',
      brakeLight: c.kind === 'police',
    });
  });

  // 2 animated cars actively pulling off the main lane into the North Inspection Bay (cycle every 18s)
  for (let p = 0; p < 2; p++) {
    const t = ((nowSec / 18) + p * 0.5) % 1;
    let px = 51520;
    let py = 12492;
    let pa = 0;
    let status: BorderVisualVehicle['status'] = 'pulling_over';
    if (t < 0.32) {
      // Approach along right lane and steer sharply into North inspection bay
      const u = t / 0.32;
      px = 51520 + u * 440;
      py = 12492 - Math.sin((u * Math.PI) / 2) * 165;
      pa = -0.35 * (1 - u);
    } else if (t < 0.72) {
      // Stopped inside bay for full search
      px = 51960 + ((t - 0.32) / 0.4) * 760;
      py = 12328;
      pa = 0;
      status = 'inspection';
    } else {
      // Merge back onto highway east of plaza
      const u = (t - 0.72) / 0.28;
      px = 52720 + u * 720;
      py = 12328 + Math.sin((u * Math.PI) / 2) * 164;
      pa = 0.28 * (1 - u);
      status = 'leaving';
    }
    vehicles.push({
      id: `bq_pull_${p}`,
      x: px,
      y: py,
      angle: pa,
      len: p === 0 ? 45 : 56,
      w: p === 0 ? 19 : 22,
      color: p === 0 ? '#eab308' : '#0284c7',
      kind: p === 0 ? 'sedan' : 'van',
      plate: p === 0 ? 'WX 9012A' : 'GD 4481K',
      status,
      brakeLight: status === 'pulling_over',
    });
  }

  return vehicles;
}
