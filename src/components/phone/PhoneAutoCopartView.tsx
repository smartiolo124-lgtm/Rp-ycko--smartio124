import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Filter,
  Fuel,
  Gauge,
  Gavel,
  History,
  KeyRound,
  MapPin,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Ship,
  ShoppingCart,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { formatPLN, getExactAge } from '../../game/catalog';
import type { SaveGame } from '../../game/types';
import {
  COPART_CATEGORIES,
  COPART_USD_TO_PLN,
  type CopartBrandCategory,
} from '../../game/autoCopartCatalog';
import {
  buyCopartNow,
  calculateCopartImportCosts,
  completeCopartVehiclePickup,
  COPART_DEST_PORTS,
  COPART_IMPORT_STAGES,
  COPART_TRANSPORT_MODES,
  COPART_USA_LOCATIONS,
  type CopartDestPort,
  type CopartLotItem,
  type CopartSrsControlStatus,
  type CopartSrsPhysicalStatus,
  type CopartTransportMode,
  ensureAutoCopartState,
  getImportStagePaymentAmount,
  payCopartImportMilestone,
  placeCopartBid,
  relistCopartLot,
  tickLiveCopartAuctions,
  toggleCopartWatchlist,
  updateCopartImportOptions,
} from '../../game/autoCopartEngine';

interface PhoneAutoCopartViewProps {
  save: SaveGame;
  onUpdateSave?: (next: SaveGame) => void;
}

type CopartTab =
  | 'all'
  | 'live'
  | 'buy_now'
  | 'watched'
  | 'my_auctions'
  | 'won'
  | 'import'
  | 'history';

type GalleryAngle = 'front' | 'rear' | 'left' | 'right' | 'interior' | 'damage';

const GALLERY_LABELS: Array<{ key: GalleryAngle; label: string }> = [
  { key: 'front', label: 'Przód' },
  { key: 'rear', label: 'Tył' },
  { key: 'left', label: 'Lewy bok' },
  { key: 'right', label: 'Prawy bok' },
  { key: 'interior', label: 'Wnętrze' },
  { key: 'damage', label: 'Uszkodzenia' },
];

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function formatUsd(pln: number): string {
  return `$${Math.round(pln / COPART_USD_TO_PLN).toLocaleString('en-US')}`;
}

function getSeverityBadgeClass(sev: 'brak' | 'lekkie' | 'średnie' | 'ciężkie'): string {
  switch (sev) {
    case 'brak':
      return 'bg-zinc-100 text-zinc-500 border-zinc-200';
    case 'lekkie':
      return 'bg-amber-50 text-amber-800 border-amber-300';
    case 'średnie':
      return 'bg-orange-50 text-orange-800 border-orange-300';
    case 'ciężkie':
      return 'bg-red-50 text-red-800 border-red-400';
  }
}

function getSrsPillClass(status: CopartSrsPhysicalStatus | CopartSrsControlStatus): string {
  switch (status) {
    case 'sprawny':
    case 'niewystrzelony':
      return 'bg-emerald-50 text-emerald-800 border-emerald-300';
    case 'nieaktywny':
    case 'nieznany':
      return 'bg-zinc-100 text-zinc-700 border-zinc-300';
    case 'błąd obwodu':
      return 'bg-amber-50 text-amber-800 border-amber-300';
    case 'uszkodzony':
    case 'wystrzelony':
      return 'bg-red-50 text-red-800 border-red-400';
  }
}

function getStatusBadge(status: CopartLotItem['status']): { label: string; cls: string } {
  switch (status) {
    case 'live':
      return { label: 'NA ŻYWO', cls: 'bg-red-600 text-white' };
    case 'buy_now':
      return { label: 'KUP TERAZ', cls: 'bg-zinc-900 text-white' };
    case 'won':
      return { label: 'WYGRANA', cls: 'bg-emerald-600 text-white' };
    case 'purchased_buy_now':
      return { label: 'KUPIONO', cls: 'bg-emerald-700 text-white' };
    case 'lost':
      return { label: 'PRZEGRANA', cls: 'bg-zinc-600 text-white' };
    case 'ended_no_sale':
      return { label: 'NIE SPRZEDANO', cls: 'bg-zinc-400 text-white' };
  }
}

export const PhoneAutoCopartView: React.FC<PhoneAutoCopartViewProps> = ({
  save,
  onUpdateSave,
}) => {
  const copart = useMemo(() => ensureAutoCopartState(save), [save]);
  const playerAge = useMemo(
    () => getExactAge(save.birthDate, save.currentDate).years,
    [save.birthDate, save.currentDate]
  );
  const bankBalance = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;

  // Refs for clean 1-second live countdown ticking without stale closures
  const saveRef = useRef(save);
  const onUpdateRef = useRef(onUpdateSave);
  saveRef.current = save;
  onUpdateRef.current = onUpdateSave;

  const [tab, setTab] = useState<CopartTab>('all');
  const [category, setCategory] = useState<CopartBrandCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [brandFilter, setBrandFilter] = useState('all');
  const [modelFilter, setModelFilter] = useState('');
  const [minYear, setMinYear] = useState('');
  const [maxYear, setMaxYear] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [maxMileage, setMaxMileage] = useState('');
  const [damageFilter, setDamageFilter] = useState('all');
  const [engineFilter, setEngineFilter] = useState('');
  const [fuelFilter, setFuelFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [selectedLotId, setSelectedLotId] = useState<string | null>(null);
  const [galleryAngle, setGalleryAngle] = useState<GalleryAngle>('front');
  const [customBid, setCustomBid] = useState('');
  const [proxyMax, setProxyMax] = useState('');
  const [calcPort, setCalcPort] = useState<CopartDestPort>('Bremerhaven');
  const [calcMode, setCalcMode] = useState<CopartTransportMode>('shared_container');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [liveAlert, setLiveAlert] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Live 1-second auction tick
  useEffect(() => {
    const id = window.setInterval(() => {
      const fn = onUpdateRef.current;
      if (!fn) return;
      const curSave = saveRef.current;
      const hasLive = (curSave.autoCopart?.lots || []).some((l) => l.status === 'live');
      if (!curSave.autoCopart || !hasLive) return;
      const ticked = tickLiveCopartAuctions(curSave, 1);
      if (ticked.nextState !== curSave) {
        fn(ticked.nextState);
      }
      if (ticked.alerts.length > 0) {
        setLiveAlert(ticked.alerts[0]);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Ensure initial state is persisted once on first open so ticking starts cleanly
  useEffect(() => {
    if (!save.autoCopart && onUpdateSave) {
      onUpdateSave({ ...save, autoCopart: copart });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const brandOptions = useMemo(() => {
    return Array.from(new Set(copart.lots.map((l) => l.brand))).sort((a, b) => a.localeCompare(b, 'pl'));
  }, [copart.lots]);

  const fuelOptions = useMemo(() => {
    return Array.from(new Set(copart.lots.map((l) => l.fuel))).sort((a, b) => a.localeCompare(b, 'pl'));
  }, [copart.lots]);

  const counts = useMemo(() => {
    let live = 0;
    let buyNow = 0;
    let watched = 0;
    let myAuctions = 0;
    let won = 0;
    for (const l of copart.lots) {
      if (l.status === 'live') live += 1;
      if (l.status === 'buy_now' || l.status === 'live') buyNow += 1;
      if (l.watched) watched += 1;
      if (l.playerParticipated) myAuctions += 1;
      if (l.status === 'won' || l.status === 'purchased_buy_now') won += 1;
    }
    return {
      all: copart.lots.length,
      live,
      buyNow,
      watched,
      myAuctions,
      won,
      imports: copart.importOrders.length,
      history: copart.purchaseHistory.length,
    };
  }, [copart]);

  const filteredLots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minY = minYear ? Number(minYear) : null;
    const maxY = maxYear ? Number(maxYear) : null;
    const minP = minPrice ? Number(minPrice) : null;
    const maxP = maxPrice ? Number(maxPrice) : null;
    const maxKm = maxMileage ? Number(maxMileage) : null;
    const modelQ = modelFilter.trim().toLowerCase();
    const engQ = engineFilter.trim().toLowerCase();

    return copart.lots.filter((l) => {
      if (tab === 'live' && l.status !== 'live') return false;
      if (tab === 'buy_now' && l.status !== 'buy_now' && l.status !== 'live') return false;
      if (tab === 'watched' && !l.watched) return false;
      if (tab === 'my_auctions' && !l.playerParticipated) return false;
      if (tab === 'won' && l.status !== 'won' && l.status !== 'purchased_buy_now') return false;

      if (category !== 'all' && l.category !== category) return false;
      if (brandFilter !== 'all' && l.brand !== brandFilter) return false;
      if (modelQ && !`${l.model} ${l.version}`.toLowerCase().includes(modelQ)) return false;
      if (minY !== null && !Number.isNaN(minY) && l.year < minY) return false;
      if (maxY !== null && !Number.isNaN(maxY) && l.year > maxY) return false;
      if (minP !== null && !Number.isNaN(minP) && l.currentBidPln < minP) return false;
      if (maxP !== null && !Number.isNaN(maxP) && l.currentBidPln > maxP) return false;
      if (maxKm !== null && !Number.isNaN(maxKm) && l.mileageKm > maxKm) return false;
      if (fuelFilter !== 'all' && l.fuel !== fuelFilter) return false;
      if (locationFilter !== 'all' && l.location.id !== locationFilter) return false;
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (engQ && !`${l.engineLabel} ${l.displacementCc}`.toLowerCase().includes(engQ)) return false;

      if (damageFilter === 'clean' && l.damages.some((d) => d.severity !== 'brak')) return false;
      if (damageFilter === 'run_drive' && !l.runAndDrive) return false;
      if (
        damageFilter !== 'all' &&
        damageFilter !== 'clean' &&
        damageFilter !== 'run_drive' &&
        !l.damages.some((d) => d.key === damageFilter && d.severity !== 'brak')
      ) {
        return false;
      }

      if (q) {
        const hay = `${l.lotNumber} ${l.brand} ${l.model} ${l.version} ${l.year} ${l.vin} ${l.location.label} ${l.damageSummary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    copart.lots,
    tab,
    category,
    brandFilter,
    modelFilter,
    minYear,
    maxYear,
    minPrice,
    maxPrice,
    maxMileage,
    damageFilter,
    engineFilter,
    fuelFilter,
    locationFilter,
    statusFilter,
    searchQuery,
  ]);

  const selectedLot = useMemo(
    () => copart.lots.find((l) => l.id === selectedLotId) || null,
    [copart.lots, selectedLotId]
  );

  const selectedLotCosts = useMemo(() => {
    if (!selectedLot) return null;
    const basePrice = selectedLot.status === 'buy_now' ? selectedLot.buyNowPricePln : selectedLot.currentBidPln;
    return calculateCopartImportCosts({
      auctionPricePln: basePrice,
      displacementCc: selectedLot.displacementCc,
      fuel: selectedLot.fuel,
      location: selectedLot.location,
      destPort: calcPort,
      transportMode: calcMode,
    });
  }, [selectedLot, calcPort, calcMode]);

  const openLot = (lot: CopartLotItem) => {
    setSelectedLotId(lot.id);
    setGalleryAngle('front');
    const minNext = lot.bids.length === 0 ? lot.startingBidPln : lot.currentBidPln + lot.minBidIncrementPln;
    setCustomBid(String(minNext));
    setProxyMax(lot.maxPlayerBidPln ? String(lot.maxPlayerBidPln) : '');
    setCalcMode(lot.runAndDrive ? 'roro' : 'shared_container');
    setFeedback(null);
  };

  const resetFilters = () => {
    setCategory('all');
    setBrandFilter('all');
    setModelFilter('');
    setMinYear('');
    setMaxYear('');
    setMinPrice('');
    setMaxPrice('');
    setMaxMileage('');
    setDamageFilter('all');
    setEngineFilter('');
    setFuelFilter('all');
    setLocationFilter('all');
    setStatusFilter('all');
    setSearchQuery('');
  };

  const handlePlaceBid = (amount: number) => {
    if (!onUpdateSave || !selectedLot) return;
    const proxy = proxyMax ? Number(proxyMax) : undefined;
    const res = placeCopartBid(save, selectedLot.id, amount, proxy);
    onUpdateSave(res.nextState);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setCustomBid(String(Math.round(amount) + selectedLot.minBidIncrementPln));
    }
  };

  const handleBuyNow = () => {
    if (!onUpdateSave || !selectedLot) return;
    const res = buyCopartNow(save, selectedLot.id);
    onUpdateSave(res.nextState);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setTab('import');
      setSelectedLotId(null);
    }
  };

  const handleRelist = (lotId: string) => {
    if (!onUpdateSave) return;
    const res = relistCopartLot(save, lotId);
    onUpdateSave(res.nextState);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleToggleWatch = (lotId: string) => {
    if (!onUpdateSave) return;
    onUpdateSave(toggleCopartWatchlist(save, lotId));
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-zinc-100 text-zinc-900">
      {/* HEADER (Black / Graphite / Red / White Copart aesthetic) */}
      <div className="bg-zinc-950 text-white px-3 pt-2.5 pb-2 border-b-2 border-red-600 shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {/* Custom AUTO COPART Logo */}
            <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center shrink-0 shadow">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M4 15l2-6h12l2 6" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M3 15h18v3H3z" strokeLinejoin="round" />
                <circle cx="7.5" cy="18" r="1.6" fill="currentColor" />
                <circle cx="16.5" cy="18" r="1.6" fill="currentColor" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black tracking-tight text-white">
                  AUTO <span className="text-red-500">COPART</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-red-600/20 border border-red-500/60 px-1.5 py-0.5 text-[8px] font-black text-red-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                  LIVE USA
                </span>
              </div>
              <p className="text-[9.5px] text-zinc-400 truncate">
                Aukcje pojazdów USA · Import do Polski · mBank: <strong className="text-white">{formatPLN(bankBalance)}</strong>
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[8.5px] uppercase tracking-wider text-zinc-400">Kurs USD</p>
            <p className="text-[10px] font-mono font-bold text-red-400">1$ = {COPART_USD_TO_PLN.toFixed(2)} zł</p>
          </div>
        </div>

        {/* 8 MAIN TABS */}
        <div className="flex gap-1 overflow-x-auto pb-0.5 no-scrollbar">
          {(
            [
              { id: 'all', label: `Wszystkie (${counts.all})` },
              { id: 'live', label: `Aukcje na żywo (${counts.live})` },
              { id: 'buy_now', label: `Kup teraz (${counts.buyNow})` },
              { id: 'watched', label: `Obserwowane (${counts.watched})` },
              { id: 'my_auctions', label: `Moje aukcje (${counts.myAuctions})` },
              { id: 'won', label: `Wygrane (${counts.won})` },
              { id: 'import', label: `Import (${counts.imports})` },
              { id: 'history', label: `Historia zakupów (${counts.history})` },
            ] as Array<{ id: CopartTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setFeedback(null);
              }}
              className={`px-2 py-1 rounded text-[9.5px] font-bold whitespace-nowrap cursor-pointer border transition-colors ${
                tab === t.id
                  ? 'bg-red-600 text-white border-red-600'
                  : 'bg-zinc-900 text-zinc-300 border-zinc-700 hover:border-red-500'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* LIVE ALERT BAR */}
      {liveAlert && (
        <div className="bg-red-600 text-white px-3 py-1.5 text-[10px] font-bold flex items-center justify-between gap-2 shrink-0">
          <span className="truncate">{liveAlert}</span>
          <button type="button" onClick={() => setLiveAlert(null)} className="shrink-0 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* FEEDBACK BAR */}
      {feedback && !selectedLot && (
        <div
          className={`mx-2.5 mt-2 rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold flex items-center justify-between gap-2 shrink-0 ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="shrink-0 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* TAB: IMPORT (9-STAGE PIPELINE) */}
      {tab === 'import' ? (
        <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2.5">
          <div className="bg-white border border-zinc-200 rounded-xl p-2.5">
            <h3 className="text-xs font-black flex items-center gap-1.5 text-zinc-900">
              <Ship className="w-4 h-4 text-red-600" />
              Import pojazdów z USA do Polski (9 etapów)
            </h3>
            <p className="text-[10px] text-zinc-500 mt-0.5">
              Czas transportu płynie wraz z upływem dni w grze. Płatności pobierane są z konta mBank — brak środków zatrzymuje kolejny etap.
            </p>
          </div>

          {copart.importOrders.length === 0 ? (
            <div className="bg-white border border-dashed border-zinc-300 rounded-xl p-6 text-center space-y-1">
              <Ship className="w-7 h-7 text-zinc-400 mx-auto" />
              <p className="text-xs font-bold">Brak pojazdów w imporcie</p>
              <p className="text-[10px] text-zinc-500">
                Wygraj licytację lub użyj „Kup teraz”, aby sprowadzić samochód do swojego garażu.
              </p>
            </div>
          ) : (
            copart.importOrders.map((order) => {
              const stageIdx = COPART_IMPORT_STAGES.findIndex((s) => s.id === order.stage);
              const progressPct = order.delivered ? 100 : Math.round(((stageIdx + 1) / COPART_IMPORT_STAGES.length) * 100);
              const due = getImportStagePaymentAmount(order);

              return (
                <div key={order.id} className="bg-white border border-zinc-200 rounded-xl p-2.5 space-y-2.5 shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-zinc-900 text-white px-1.5 py-0.5 text-[8.5px] font-black">
                          #{order.lotNumber}
                        </span>
                        <p className="text-xs font-black truncate">
                          {order.brand} {order.model} ({order.year})
                        </p>
                      </div>
                      <p className="text-[9.5px] text-zinc-500 truncate mt-0.5">
                        {order.version} · {order.locationLabel} → {order.destPort} → PL
                      </p>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-black shrink-0 ${
                        order.delivered ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
                      }`}
                    >
                      {order.delivered ? 'ODEBRANO' : `${progressPct}%`}
                    </span>
                  </div>

                  {/* PROGRESS BAR */}
                  <div className="space-y-1">
                    <div className="w-full h-2 rounded-full bg-zinc-200 overflow-hidden">
                      <div
                        className={`h-full transition-all ${order.delivered ? 'bg-emerald-600' : 'bg-red-600'}`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[9px] text-zinc-500">
                      <span>
                        Etap {stageIdx + 1}/9: <strong className="text-zinc-900">{COPART_IMPORT_STAGES[stageIdx]?.label}</strong>
                      </span>
                      <span>Szac. dostawa: <strong className="text-zinc-900">{order.estimatedDeliveryDate}</strong></span>
                    </div>
                  </div>

                  {/* 9-STAGE CHIPS */}
                  <div className="grid grid-cols-3 gap-1">
                    {COPART_IMPORT_STAGES.map((st, i) => {
                      const done = order.delivered || i < stageIdx;
                      const current = !order.delivered && i === stageIdx;
                      return (
                        <div
                          key={st.id}
                          className={`rounded border px-1.5 py-1 text-[8.5px] font-bold leading-tight ${
                            done
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                              : current
                                ? 'bg-red-50 border-red-500 text-red-900'
                                : 'bg-zinc-50 border-zinc-200 text-zinc-400'
                          }`}
                        >
                          {st.step}. {st.label}
                        </div>
                      );
                    })}
                  </div>

                  {/* PORT & TRANSPORT SELECTOR (before ocean payment) */}
                  {!order.paidGroups.ocean && !order.delivered && (
                    <div className="grid grid-cols-2 gap-1.5 text-[9.5px] bg-zinc-50 border border-zinc-200 rounded-lg p-2">
                      <label className="space-y-0.5">
                        <span className="font-bold text-zinc-600">Port docelowy</span>
                        <select
                          value={order.destPort}
                          onChange={(e) => {
                            if (!onUpdateSave) return;
                            const res = updateCopartImportOptions(
                              save,
                              order.id,
                              e.target.value as CopartDestPort,
                              order.transportMode
                            );
                            onUpdateSave(res.nextState);
                            setFeedback({ ok: res.ok, text: res.message });
                          }}
                          className="w-full rounded border border-zinc-300 bg-white px-1.5 py-1 text-[9.5px]"
                        >
                          {COPART_DEST_PORTS.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-0.5">
                        <span className="font-bold text-zinc-600">Rodzaj transportu</span>
                        <select
                          value={order.transportMode}
                          onChange={(e) => {
                            if (!onUpdateSave) return;
                            const res = updateCopartImportOptions(
                              save,
                              order.id,
                              order.destPort,
                              e.target.value as CopartTransportMode
                            );
                            onUpdateSave(res.nextState);
                            setFeedback({ ok: res.ok, text: res.message });
                          }}
                          className="w-full rounded border border-zinc-300 bg-white px-1.5 py-1 text-[9.5px]"
                        >
                          {COPART_TRANSPORT_MODES.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  )}

                  {/* COST SUMMARY */}
                  <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-2 text-[9.5px] space-y-0.5">
                    <div className="flex justify-between"><span>Cena wygranej aukcji:</span><strong>{formatPLN(order.costs.auctionPricePln)}</strong></div>
                    <div className="flex justify-between"><span>Prowizja + plac + transport USA:</span><strong>{formatPLN(order.costs.auctionFeePln + order.costs.yardFeePln + order.costs.usaInlandTowPln)}</strong></div>
                    <div className="flex justify-between"><span>Transport morski ({order.destPort}):</span><strong>{formatPLN(order.costs.oceanFreightPln)}</strong></div>
                    <div className="flex justify-between"><span>Agent + cło + VAT + akcyza:</span><strong>{formatPLN(order.costs.customsBrokerPln + order.costs.dutyPln + order.costs.vatPln + order.costs.excisePln)}</strong></div>
                    <div className="flex justify-between"><span>Dokumenty i transport do PL:</span><strong>{formatPLN(order.costs.polandDeliveryPln + order.costs.documentsAndRegPln)}</strong></div>
                    <div className="flex justify-between border-t border-zinc-300 pt-1 text-[10px] font-black text-red-700">
                      <span>Łączny koszt z importem:</span>
                      <span>{formatPLN(order.costs.grandTotalPln)}</span>
                    </div>
                  </div>

                  {/* ACTION BUTTON FOR CURRENT STAGE */}
                  {!order.delivered && due.group && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!onUpdateSave) return;
                        const res = payCopartImportMilestone(save, order.id);
                        onUpdateSave(res.nextState);
                        setFeedback({ ok: res.ok, text: res.message });
                      }}
                      className="w-full rounded-lg bg-red-600 hover:bg-red-700 text-white py-2 text-[10.5px] font-black cursor-pointer"
                    >
                      {due.label} — {formatPLN(due.amountPln)}
                    </button>
                  )}

                  {!order.delivered && order.stage === 'ready_pickup' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!onUpdateSave) return;
                        const res = completeCopartVehiclePickup(save, order.id);
                        onUpdateSave(res.nextState);
                        setFeedback({ ok: res.ok, text: res.message });
                      }}
                      className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white py-2 text-[10.5px] font-black cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Odbierz pojazd do garażu (zachowaj uszkodzenia)
                    </button>
                  )}

                  {!order.delivered && !due.group && order.stage !== 'ready_pickup' && (
                    <div className="rounded-lg bg-zinc-900 text-white px-2.5 py-1.5 text-[9.5px] flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5 text-red-500" />
                        W trakcie realizacji (czas gry)
                      </span>
                      <span className="font-mono font-bold text-zinc-300">
                        Kolejny etap: {order.nextStageDate || '—'}
                      </span>
                    </div>
                  )}

                  {/* HISTORY */}
                  <div className="space-y-1 pt-1 border-t border-zinc-200">
                    <p className="text-[9px] font-black uppercase text-zinc-500 flex items-center gap-1">
                      <History className="w-3 h-3" /> Historia zmian statusu
                    </p>
                    <div className="space-y-1 max-h-24 overflow-y-auto">
                      {order.history.map((h, idx) => (
                        <div key={`${h.date}_${idx}`} className="text-[9px] bg-zinc-50 rounded px-2 py-1 border border-zinc-200">
                          <span className="font-mono font-bold text-zinc-500">{h.date}</span> ·{' '}
                          <strong className="text-zinc-900">{h.label}:</strong> {h.note}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : tab === 'history' ? (
        /* TAB: PURCHASE HISTORY */
        <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2">
          <div className="bg-white border border-zinc-200 rounded-xl p-2.5">
            <h3 className="text-xs font-black flex items-center gap-1.5">
              <History className="w-4 h-4 text-red-600" />
              Historia zakupów AUTO COPART
            </h3>
          </div>
          {copart.purchaseHistory.length === 0 ? (
            <div className="bg-white border border-dashed border-zinc-300 rounded-xl p-6 text-center text-[10.5px] text-zinc-500">
              Brak zrealizowanych zakupów w tym portalu.
            </div>
          ) : (
            copart.purchaseHistory.map((p) => (
              <div key={p.id} className="bg-white border border-zinc-200 rounded-xl p-2.5 flex items-center justify-between gap-2 text-[10px]">
                <div className="min-w-0">
                  <p className="font-black truncate">
                    {p.brand} {p.model} ({p.year})
                  </p>
                  <p className="text-[9px] text-zinc-500 font-mono truncate">
                    Lot #{p.lotNumber} · {p.date} · {p.vin}
                  </p>
                  <p className="text-[9px] font-bold text-red-700 mt-0.5">{p.statusLabel}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-black text-zinc-900">{formatPLN(p.hammerPricePln)}</p>
                  <p className="text-[8.5px] text-zinc-500">Zapłacono: {formatPLN(p.totalPaidPln)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* VEHICLE LIST TABS */
        <>
          {/* SEARCH + CATEGORIES + FILTERS */}
          <div className="bg-white border-b border-zinc-200 px-2.5 py-2 space-y-1.5 shrink-0">
            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Szukaj: marka, model, VIN, nr aukcji, lokalizacja..."
                  className="w-full rounded-lg border border-zinc-300 bg-zinc-50 pl-7 pr-2 py-1.5 text-[11px] outline-none focus:border-red-600"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[10px] font-bold cursor-pointer ${
                  showFilters ? 'border-red-600 bg-red-50 text-red-700' : 'border-zinc-300 bg-zinc-50 text-zinc-700'
                }`}
              >
                <Filter className="w-3 h-3" />
                Filtry
                {showFilters ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            </div>

            {/* BRAND CATEGORIES */}
            <div className="flex gap-1 overflow-x-auto pb-0.5 no-scrollbar">
              <button
                type="button"
                onClick={() => setCategory('all')}
                className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold whitespace-nowrap border cursor-pointer ${
                  category === 'all' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-700 border-zinc-300'
                }`}
              >
                Wszystkie
              </button>
              {COPART_CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold whitespace-nowrap border cursor-pointer ${
                    category === c ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-700 border-zinc-300'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            {/* FULL FILTER DRAWER */}
            {showFilters && (
              <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-2 space-y-1.5 text-[9.5px]">
                <div className="grid grid-cols-2 gap-1.5">
                  <label>
                    <span className="font-bold text-zinc-600">Marka</span>
                    <select value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)} className="w-full rounded border border-zinc-300 bg-white px-1.5 py-1">
                      <option value="all">Wszystkie</option>
                      {brandOptions.map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </label>
                  <label>
                    <span className="font-bold text-zinc-600">Model</span>
                    <input value={modelFilter} onChange={(e) => setModelFilter(e.target.value)} placeholder="np. M3, RS6, 911" className="w-full rounded border border-zinc-300 bg-white px-1.5 py-1" />
                  </label>
                  <label>
                    <span className="font-bold text-zinc-600">Rocznik (od–do)</span>
                    <div className="flex gap-1">
                      <input type="number" placeholder="1995" value={minYear} onChange={(e) => setMinYear(e.target.value)} className="w-1/2 rounded border border-zinc-300 bg-white px-1 py-1" />
                      <input type="number" placeholder="2025" value={maxYear} onChange={(e) => setMaxYear(e.target.value)} className="w-1/2 rounded border border-zinc-300 bg-white px-1 py-1" />
                    </div>
                  </label>
                  <label>
                    <span className="font-bold text-zinc-600">Cena PLN (od–do)</span>
                    <div className="flex gap-1">
                      <input type="number" placeholder="od" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} className="w-1/2 rounded border border-zinc-300 bg-white px-1 py-1" />
                      <input type="number" placeholder="do" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="w-1/2 rounded border border-zinc-300 bg-white px-1 py-1" />
                    </div>
                  </label>
                  <label>
                    <span className="font-bold text-zinc-600">Maks. przebieg (km)</span>
                    <input type="number" placeholder="np. 150000" value={maxMileage} onChange={(e) => setMaxMileage(e.target.value)} className="w-full rounded border border-zinc-300 bg-white px-1.5 py-1" />
                  </label>
                  <label>
                    <span className="font-bold text-zinc-600">Uszkodzenia</span>
                    <select value={damageFilter} onChange={(e) => setDamageFilter(e.target.value)} className="w-full rounded border border-zinc-300 bg-white px-1.5 py-1">
                      <option value="all">Wszystkie</option>
                      <option value="run_drive">Tylko Run & Drive</option>
                      <option value="clean">Bez poważnych uszkodzeń</option>
                      <option value="front">Przód</option>
                      <option value="rear">Tył</option>
                      <option value="leftSide">Lewy bok</option>
                      <option value="rightSide">Prawy bok</option>
                      <option value="roof">Dach</option>
                      <option value="engine">Silnik</option>
                      <option value="transmission">Skrzynia biegów</option>
                      <option value="suspension">Zawieszenie</option>
                      <option value="electrical">Elektryka</option>
                      <option value="flood">Zalanie</option>
                      <option value="fire">Pożar</option>
                      <option value="rollover">Dachowanie</option>
                    </select>
                  </label>
                  <label>
                    <span className="font-bold text-zinc-600">Silnik</span>
                    <input value={engineFilter} onChange={(e) => setEngineFilter(e.target.value)} placeholder="np. V8, 3.0, EV" className="w-full rounded border border-zinc-300 bg-white px-1.5 py-1" />
                  </label>
                  <label>
                    <span className="font-bold text-zinc-600">Paliwo</span>
                    <select value={fuelFilter} onChange={(e) => setFuelFilter(e.target.value)} className="w-full rounded border border-zinc-300 bg-white px-1.5 py-1">
                      <option value="all">Wszystkie</option>
                      {fuelOptions.map((f) => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </label>
                  <label>
                    <span className="font-bold text-zinc-600">Lokalizacja USA</span>
                    <select value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} className="w-full rounded border border-zinc-300 bg-white px-1.5 py-1">
                      <option value="all">Całe USA</option>
                      {COPART_USA_LOCATIONS.map((loc) => <option key={loc.id} value={loc.id}>{loc.label}</option>)}
                    </select>
                  </label>
                  <label>
                    <span className="font-bold text-zinc-600">Status aukcji</span>
                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full rounded border border-zinc-300 bg-white px-1.5 py-1">
                      <option value="all">Wszystkie</option>
                      <option value="live">Na żywo</option>
                      <option value="buy_now">Kup teraz</option>
                      <option value="won">Wygrane</option>
                      <option value="lost">Przegrane</option>
                      <option value="ended_no_sale">Nie sprzedano</option>
                    </select>
                  </label>
                </div>
                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-zinc-500">Wyniki: <strong className="text-zinc-900">{filteredLots.length}</strong> / 50</span>
                  <button type="button" onClick={resetFilters} className="text-red-600 font-bold hover:underline cursor-pointer">
                    Resetuj filtry
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* LOT CARDS */}
          <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2">
            {filteredLots.length === 0 ? (
              <div className="bg-white border border-dashed border-zinc-300 rounded-xl p-6 text-center space-y-1.5">
                <p className="text-xs font-bold">Brak pojazdów spełniających filtry</p>
                <button type="button" onClick={resetFilters} className="rounded bg-zinc-900 text-white px-3 py-1 text-[10px] font-bold cursor-pointer">
                  Pokaż wszystkie 50 aut
                </button>
              </div>
            ) : (
              filteredLots.map((lot) => {
                const badge = getStatusBadge(lot.status);
                const isLeading = lot.bids[0]?.isPlayer;
                const imgBroken = brokenImages[lot.id];

                return (
                  <div
                    key={lot.id}
                    onClick={() => openLot(lot)}
                    className="bg-white border border-zinc-200 hover:border-red-500 rounded-xl p-2 cursor-pointer transition-colors space-y-1.5 shadow-2xs"
                  >
                    <div className="flex gap-2">
                      <div className="relative w-24 h-20 rounded-lg overflow-hidden bg-zinc-900 shrink-0 border border-zinc-300">
                        {!imgBroken ? (
                          <img
                            src={lot.photoUrl}
                            alt={`${lot.brand} ${lot.model}`}
                            className="w-full h-full object-cover"
                            loading="lazy"
                            onError={() => setBrokenImages((prev) => ({ ...prev, [lot.id]: true }))}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[9px] text-zinc-400 font-bold">
                            {lot.brand}
                          </div>
                        )}
                        <span className={`absolute top-1 left-1 rounded px-1 py-0.5 text-[7.5px] font-black ${badge.cls}`}>
                          {badge.label}
                        </span>
                        {lot.status === 'live' && (
                          <span className={`absolute bottom-1 left-1 rounded px-1 py-0.5 text-[8.5px] font-mono font-black ${lot.secondsRemaining <= 10 ? 'bg-red-600 text-white animate-pulse' : 'bg-zinc-950/85 text-white'}`}>
                            {formatTimer(lot.secondsRemaining)}
                          </span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex items-start justify-between gap-1">
                          <div className="min-w-0">
                            <p className="text-[11px] font-black text-zinc-900 truncate">
                              {lot.year} {lot.brand} {lot.model}
                            </p>
                            <p className="text-[9.5px] font-semibold text-zinc-500 truncate">
                              {lot.version} · Lot #{lot.lotNumber}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleWatch(lot.id);
                            }}
                            className="p-0.5 cursor-pointer shrink-0"
                          >
                            <Star className={`w-3.5 h-3.5 ${lot.watched ? 'fill-red-500 text-red-500' : 'text-zinc-400'}`} />
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-x-2 text-[9px] text-zinc-600">
                          <span>{lot.mileageKm.toLocaleString('pl-PL')} km</span>
                          <span>{lot.hp} KM</span>
                          <span>{lot.fuel}</span>
                          <span>{lot.drive}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1 pt-0.5">
                          <span
                            className={`rounded px-1.5 py-[1px] text-[8px] font-black ${
                              lot.runAndDrive ? 'bg-emerald-600 text-white' : 'bg-zinc-200 text-zinc-700'
                            }`}
                          >
                            {lot.runAndDrive ? 'RUN & DRIVE' : 'STATIONARY'}
                          </span>
                          <span className="rounded border border-zinc-300 bg-zinc-50 px-1.5 py-[1px] text-[8px] font-bold text-zinc-700 truncate max-w-[110px]">
                            {lot.titleType}
                          </span>
                          {isLeading && lot.status === 'live' && (
                            <span className="rounded bg-zinc-900 text-white px-1.5 py-[1px] text-[8px] font-black">
                              PROWADZISZ
                            </span>
                          )}
                        </div>

                        <p className="text-[9px] text-red-700 font-semibold truncate flex items-center gap-0.5">
                          <MapPin className="w-2.5 h-2.5 shrink-0" />
                          {lot.location.label} · {lot.damageSummary}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-zinc-100 pt-1 text-[9.5px]">
                      <div>
                        <span className="text-zinc-500">Aktualna: </span>
                        <strong className="font-black text-zinc-900">{formatPLN(lot.currentBidPln)}</strong>
                        <span className="ml-1 text-[8.5px] font-mono text-zinc-500">({formatUsd(lot.currentBidPln)})</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[9px] font-black text-red-600">
                          Kup teraz: {formatPLN(lot.buyNowPricePln)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {/* LOT DETAIL MODAL */}
      {selectedLot && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2">
          <div className="w-full max-w-md max-h-[93vh] bg-white rounded-2xl border border-zinc-300 flex flex-col overflow-hidden shadow-2xl">
            {/* MODAL TOP BAR */}
            <div className="bg-zinc-950 text-white px-3 py-2.5 border-b-2 border-red-600 flex items-start justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-black ${getStatusBadge(selectedLot.status).cls}`}>
                    {getStatusBadge(selectedLot.status).label}
                  </span>
                  <h3 className="text-xs font-black truncate">
                    {selectedLot.year} {selectedLot.brand} {selectedLot.model}
                  </h3>
                </div>
                <p className="text-[9.5px] text-zinc-400 truncate mt-0.5">
                  {selectedLot.version} · Lot #{selectedLot.lotNumber} · {selectedLot.location.label}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleWatch(selectedLot.id)}
                  className="p-1 rounded border border-zinc-700 hover:border-red-500 cursor-pointer"
                >
                  <Star className={`w-3.5 h-3.5 ${selectedLot.watched ? 'fill-red-500 text-red-500' : 'text-zinc-400'}`} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLotId(null);
                    setFeedback(null);
                  }}
                  className="p-1 rounded border border-zinc-700 hover:bg-zinc-800 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3 text-[10px]">
              {feedback && (
                <div
                  className={`rounded-lg border px-2.5 py-1.5 font-semibold ${
                    feedback.ok ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-red-50 border-red-300 text-red-900'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              {/* MULTI-ANGLE GALLERY */}
              <div className="space-y-1.5">
                <div className="relative h-44 rounded-xl overflow-hidden border border-zinc-300 bg-zinc-900">
                  <img
                    src={selectedLot.galleryPhotos[galleryAngle]}
                    alt={`${selectedLot.brand} ${selectedLot.model} - ${galleryAngle}`}
                    className={`w-full h-full object-cover ${galleryAngle === 'rear' ? 'scale-x-[-1]' : ''} ${galleryAngle === 'damage' ? 'contrast-110 saturate-75' : ''}`}
                  />
                  <span className="absolute top-2 left-2 rounded bg-zinc-950/85 text-white px-2 py-0.5 text-[9px] font-black uppercase">
                    {GALLERY_LABELS.find((g) => g.key === galleryAngle)?.label}
                  </span>
                  <span
                    className={`absolute top-2 right-2 rounded px-2 py-0.5 text-[9px] font-black ${
                      selectedLot.runAndDrive ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
                    }`}
                  >
                    {selectedLot.runAndDrive ? 'RUN & DRIVE' : 'STATIONARY'}
                  </span>
                  {galleryAngle === 'damage' && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-2 text-white text-[9px] font-semibold">
                      <AlertTriangle className="w-3 h-3 inline mr-1 text-red-500" />
                      {selectedLot.damageSummary}
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {GALLERY_LABELS.map((g) => (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => setGalleryAngle(g.key)}
                      className={`py-1 rounded border text-[8px] font-bold cursor-pointer truncate ${
                        galleryAngle === g.key
                          ? 'bg-red-600 text-white border-red-600'
                          : 'bg-zinc-100 text-zinc-700 border-zinc-300'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* LIVE BIDDING PANEL */}
              <div className="rounded-xl border-2 border-zinc-900 bg-zinc-50 p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-black uppercase text-[10px] flex items-center gap-1">
                    <Gavel className="w-3.5 h-3.5 text-red-600" />
                    {selectedLot.auctionType === 'no_reserve'
                      ? 'Aukcja bez ceny minimalnej'
                      : selectedLot.auctionType === 'buy_now_only'
                        ? 'Tylko Kup Teraz'
                        : 'Aukcja z ceną minimalną'}
                  </span>
                  {selectedLot.status === 'live' && (
                    <span
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono font-black text-[10px] ${
                        selectedLot.secondsRemaining <= 10 ? 'bg-red-600 text-white animate-pulse' : 'bg-zinc-900 text-white'
                      }`}
                    >
                      <Clock className="w-3 h-3" />
                      {formatTimer(selectedLot.secondsRemaining)}
                    </span>
                  )}
                </div>

                {selectedLot.extendedCount > 0 && (
                  <p className="text-[9px] font-bold text-red-700 bg-red-50 border border-red-200 rounded px-2 py-0.5">
                    Przedłużono Anti-Snipe (+15 s) × {selectedLot.extendedCount}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-white border border-zinc-200 rounded-lg p-2">
                    <p className="text-[8.5px] text-zinc-500">Aktualna oferta</p>
                    <p className="text-sm font-black">{formatPLN(selectedLot.currentBidPln)}</p>
                    <p className="text-[8.5px] text-zinc-500 font-mono">
                      Start: {formatPLN(selectedLot.startingBidPln)} ({formatUsd(selectedLot.currentBidPln)})
                    </p>
                  </div>
                  <div className="bg-white border border-zinc-200 rounded-lg p-2">
                    <p className="text-[8.5px] text-zinc-500">Kup teraz</p>
                    <p className="text-sm font-black text-red-600">{formatPLN(selectedLot.buyNowPricePln)}</p>
                    <p className="text-[8.5px] font-bold text-zinc-600">
                      {selectedLot.auctionType === 'no_reserve'
                        ? 'Sprzedaż gwarantowana'
                        : selectedLot.currentBidPln >= selectedLot.reservePricePln
                          ? 'Min. osiągnięte'
                          : `Min. nieosiągnięte`}
                    </p>
                  </div>
                </div>

                {playerAge < 18 && (
                  <p className="rounded bg-amber-100 border border-amber-300 px-2 py-1 text-[9.5px] font-bold text-amber-900">
                    Udział w licytacjach wymaga ukończenia 18 lat.
                  </p>
                )}

                {selectedLot.status === 'live' && (
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="space-y-0.5">
                        <span className="text-[8.5px] font-bold text-zinc-600">Twoja oferta (min. +{formatPLN(selectedLot.minBidIncrementPln)})</span>
                        <input
                          type="number"
                          value={customBid}
                          onChange={(e) => setCustomBid(e.target.value)}
                          className="w-full rounded border border-zinc-300 bg-white px-2 py-1 font-bold"
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="text-[8.5px] font-bold text-zinc-600">Max auto-oferta (opcj.)</span>
                        <input
                          type="number"
                          placeholder="np. limit proxy"
                          value={proxyMax}
                          onChange={(e) => setProxyMax(e.target.value)}
                          className="w-full rounded border border-zinc-300 bg-white px-2 py-1 font-bold"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={playerAge < 18}
                        onClick={() => handlePlaceBid(Number(customBid))}
                        className="rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white py-2 font-black cursor-pointer"
                      >
                        Licytuj teraz
                      </button>
                      <button
                        type="button"
                        disabled={playerAge < 18}
                        onClick={handleBuyNow}
                        className="rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-white py-2 font-black cursor-pointer flex items-center justify-center gap-1"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        Kup teraz
                      </button>
                    </div>
                  </div>
                )}

                {selectedLot.status === 'buy_now' && (
                  <button
                    type="button"
                    disabled={playerAge < 18}
                    onClick={handleBuyNow}
                    className="w-full rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-white py-2 font-black cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    Kup teraz za {formatPLN(selectedLot.buyNowPricePln)}
                  </button>
                )}

                {(selectedLot.status === 'lost' || selectedLot.status === 'ended_no_sale') && (
                  <button
                    type="button"
                    onClick={() => handleRelist(selectedLot.id)}
                    className="w-full rounded-lg bg-zinc-900 hover:bg-red-600 text-white py-2 font-black cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Wystaw pojazd ponownie (nowa aukcja 2:00)
                  </button>
                )}

                {/* BID HISTORY */}
                <div className="pt-1 border-t border-zinc-200 space-y-1">
                  <p className="text-[9px] font-black text-zinc-600">Historia ofert ({selectedLot.bids.length})</p>
                  <div className="max-h-24 overflow-y-auto space-y-1">
                    {selectedLot.bids.length === 0 ? (
                      <p className="text-[9px] text-zinc-400">Brak ofert — złóż pierwszą ofertę!</p>
                    ) : (
                      selectedLot.bids.map((b) => (
                        <div
                          key={b.id}
                          className={`flex items-center justify-between px-2 py-1 rounded text-[9px] border ${
                            b.isPlayer ? 'bg-red-50 border-red-300 font-bold' : 'bg-white border-zinc-200'
                          }`}
                        >
                          <span className="truncate">{b.bidderName}</span>
                          <span className="font-mono font-black">{formatPLN(b.amountPln)}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* VEHICLE SPECS */}
              <div className="rounded-xl border border-zinc-200 bg-white p-2.5 space-y-1.5">
                <p className="font-black uppercase text-[9.5px] text-zinc-500 flex items-center gap-1">
                  <Gauge className="w-3.5 h-3.5 text-red-600" /> Specyfikacja i dokumenty USA
                </p>
                <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[9.5px]">
                  <div className="col-span-2 flex justify-between bg-zinc-50 border border-zinc-200 rounded px-2 py-1">
                    <span className="text-zinc-500">VIN:</span>
                    <span className="font-mono font-black">{selectedLot.vin}</span>
                  </div>
                  <div><span className="text-zinc-500">Nr aukcji:</span> <strong>#{selectedLot.lotNumber}</strong></div>
                  <div><span className="text-zinc-500">Rocznik:</span> <strong>{selectedLot.year}</strong></div>
                  <div><span className="text-zinc-500">Silnik:</span> <strong>{selectedLot.engineLabel}</strong></div>
                  <div><span className="text-zinc-500">Moc:</span> <strong>{selectedLot.hp} KM</strong></div>
                  <div><span className="text-zinc-500">Skrzynia:</span> <strong>{selectedLot.gearbox}</strong></div>
                  <div><span className="text-zinc-500">Napęd:</span> <strong>{selectedLot.drive}</strong></div>
                  <div><span className="text-zinc-500">Paliwo:</span> <strong className="inline-flex items-center gap-0.5"><Fuel className="w-2.5 h-2.5" />{selectedLot.fuel}</strong></div>
                  <div><span className="text-zinc-500">Przebieg:</span> <strong>{selectedLot.mileageKm.toLocaleString('pl-PL')} km</strong></div>
                  <div><span className="text-zinc-500">Dokumenty:</span> <strong>{selectedLot.titleType}</strong></div>
                  <div><span className="text-zinc-500">Właściciele:</span> <strong>{selectedLot.ownersCount}</strong></div>
                  <div className="col-span-2"><span className="text-zinc-500">Kluczyki:</span> <strong className="inline-flex items-center gap-0.5"><KeyRound className="w-2.5 h-2.5 text-red-600" />{selectedLot.keysNote}</strong></div>
                  <div><span className="text-zinc-500">Stan tech.:</span> <strong>{selectedLot.technicalGrade}</strong></div>
                  <div><span className="text-zinc-500">Lokalizacja:</span> <strong>{selectedLot.location.label}</strong></div>
                </div>
                <p className="text-[9px] text-zinc-600 pt-1 border-t border-zinc-100">{selectedLot.sellerNote}</p>
              </div>

              {/* 15-ZONE DAMAGE SYSTEM */}
              <div className="rounded-xl border border-zinc-200 bg-white p-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="font-black uppercase text-[9.5px] text-zinc-500 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-600" /> System uszkodzeń (15 stref)
                  </p>
                  <span className="text-[9px] font-black text-red-700">
                    Szac. naprawa: {formatPLN(selectedLot.estimatedRepairCostPln)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {selectedLot.damages.map((d) => (
                    <div
                      key={d.key}
                      title={d.note}
                      className={`rounded border px-1.5 py-1 text-[8.5px] ${getSeverityBadgeClass(d.severity)}`}
                    >
                      <p className="font-bold truncate">{d.label}</p>
                      <p className="font-black uppercase text-[7.5px]">{d.severity}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 8-ELEMENT SRS SYSTEM (PHYSICAL VS CONTROL STATUS) */}
              <div className="rounded-xl border border-zinc-200 bg-white p-2.5 space-y-1.5">
                <p className="font-black uppercase text-[9.5px] text-zinc-500 flex items-center gap-1">
                  {selectedLot.srs.some((s) => s.physicalStatus === 'wystrzelony' || s.controlStatus === 'błąd obwodu') ? (
                    <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  )}
                  System SRS (stan fizyczny vs układ sterowania)
                </p>
                <div className="space-y-1">
                  {selectedLot.srs.map((s) => (
                    <div key={s.key} className="rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 text-[9px] space-y-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <strong className="text-zinc-900">{s.label}</strong>
                        <div className="flex gap-1 shrink-0">
                          <span className={`rounded border px-1 py-[1px] text-[7.5px] font-black uppercase ${getSrsPillClass(s.physicalStatus)}`}>
                            Fiz.: {s.physicalStatus}
                          </span>
                          <span className={`rounded border px-1 py-[1px] text-[7.5px] font-black uppercase ${getSrsPillClass(s.controlStatus)}`}>
                            Ster.: {s.controlStatus}
                          </span>
                        </div>
                      </div>
                      <p className="text-[8.5px] text-zinc-500">{s.note}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 11-LINE IMPORT COST CALCULATOR */}
              {selectedLotCosts && (
                <div className="rounded-xl border border-zinc-900 bg-zinc-950 text-white p-2.5 space-y-2">
                  <p className="font-black uppercase text-[9.5px] flex items-center gap-1">
                    <Calculator className="w-3.5 h-3.5 text-red-500" />
                    Kalkulator importu USA → PL (~{selectedLotCosts.estimatedTotalDays} dni gry)
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 text-[9px]">
                    <select
                      value={calcPort}
                      onChange={(e) => setCalcPort(e.target.value as CopartDestPort)}
                      className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-1 text-white"
                    >
                      {COPART_DEST_PORTS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                    </select>
                    <select
                      value={calcMode}
                      onChange={(e) => setCalcMode(e.target.value as CopartTransportMode)}
                      className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-1 text-white"
                    >
                      {COPART_TRANSPORT_MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                    </select>
                  </div>
                  <div className="space-y-0.5 text-[9px] text-zinc-300">
                    <div className="flex justify-between"><span>1. Cena wygranej aukcji</span><strong>{formatPLN(selectedLotCosts.auctionPricePln)}</strong></div>
                    <div className="flex justify-between"><span>2. Prowizja aukcyjna</span><strong>{formatPLN(selectedLotCosts.auctionFeePln)}</strong></div>
                    <div className="flex justify-between"><span>3. Opłata placowa</span><strong>{formatPLN(selectedLotCosts.yardFeePln)}</strong></div>
                    <div className="flex justify-between"><span>4. Transport po USA ({selectedLot.location.state})</span><strong>{formatPLN(selectedLotCosts.usaInlandTowPln)}</strong></div>
                    <div className="flex justify-between"><span>5. Transport morski ({calcPort})</span><strong>{formatPLN(selectedLotCosts.oceanFreightPln)}</strong></div>
                    <div className="flex justify-between"><span>6. Agent celny</span><strong>{formatPLN(selectedLotCosts.customsBrokerPln)}</strong></div>
                    <div className="flex justify-between"><span>7. Cło (10%)</span><strong>{formatPLN(selectedLotCosts.dutyPln)}</strong></div>
                    <div className="flex justify-between"><span>8. VAT ({calcPort === 'Gdynia' ? '23%' : '19%'})</span><strong>{formatPLN(selectedLotCosts.vatPln)}</strong></div>
                    <div className="flex justify-between"><span>9. Akcyza</span><strong>{formatPLN(selectedLotCosts.excisePln)}</strong></div>
                    <div className="flex justify-between"><span>10. Transport pod dom (PL)</span><strong>{formatPLN(selectedLotCosts.polandDeliveryPln)}</strong></div>
                    <div className="flex justify-between"><span>11. Dokumenty i rejestracja</span><strong>{formatPLN(selectedLotCosts.documentsAndRegPln)}</strong></div>
                    <div className="flex justify-between border-t border-zinc-700 pt-1 text-[10.5px] font-black text-red-400">
                      <span>RAZEM GOTOWY W POLSCE</span>
                      <span>{formatPLN(selectedLotCosts.grandTotalPln)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
