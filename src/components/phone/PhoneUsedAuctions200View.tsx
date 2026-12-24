import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  FileText,
  Filter,
  Fuel,
  Gauge,
  Gavel,
  Globe,
  KeyRound,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Star,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { formatPLN, getExactAge } from '../../game/catalog';
import type { SaveGame } from '../../game/types';
import {
  AUCTION_CATEGORIES,
  type AuctionCategoryId,
} from '../../game/usedAuction200Catalog';
import {
  ALL_AUCTION_DAMAGE_TYPES,
  ALL_AUCTION_ORIGIN_COUNTRIES,
  type AuctionDamageType,
  type AuctionLotItem,
  type AuctionOriginCountry,
  buyAuctionNow,
  ensureUsedAuctions200State,
  finalizeAuctionLot,
  formatAuctionStatusLabel,
  isLotDamaged,
  placeAuctionBid,
  refreshAuctions200Market,
  toggleAuctionWatchlist,
} from '../../game/usedAuction200Engine';

interface PhoneUsedAuctions200ViewProps {
  save: SaveGame;
  onUpdateSave?: (next: SaveGame) => void;
}

type ViewTab = 'all' | 'active' | 'ending_soon' | 'watched' | 'my_bids' | 'owned';
type DamageMode = 'all' | 'clean' | 'damaged' | AuctionDamageType;
type SortMode = 'num_asc' | 'price_asc' | 'price_desc' | 'mileage_asc' | 'year_desc' | 'hp_desc';

const PAGE_SIZE = 40;

function formatDisplacement(cc: number): string {
  if (!cc || cc <= 0) return 'Elektryczny';
  return `${(cc / 1000).toFixed(1)} L (${cc.toLocaleString('pl-PL')} cm³)`;
}

function getSafetyTone(value: string): string {
  const v = value.toLowerCase();
  if (
    v === 'sprawna' ||
    v === 'sprawne' ||
    v === 'sprawny' ||
    v === 'bez uszkodzeń'
  ) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/70';
  }
  if (v === 'naprawiana' || v === 'brak') {
    return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/70';
  }
  return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/70';
}

function getStatusBadgeClass(status: AuctionLotItem['status']): string {
  switch (status) {
    case 'active':
      return 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800';
    case 'ending_soon':
      return 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-700';
    case 'won':
    case 'sold_buy_now':
      return 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700';
    case 'ended_reserve_not_met':
      return 'bg-slate-200 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  }
}

export const PhoneUsedAuctions200View: React.FC<PhoneUsedAuctions200ViewProps> = ({
  save,
  onUpdateSave,
}) => {
  const auctionState = useMemo(() => ensureUsedAuctions200State(save), [save]);
  const playerAge = useMemo(
    () => getExactAge(save.birthDate, save.currentDate).years,
    [save.birthDate, save.currentDate]
  );

  const [viewTab, setViewTab] = useState<ViewTab>('all');
  const [selectedCategory, setSelectedCategory] = useState<AuctionCategoryId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [damageFilter, setDamageFilter] = useState<DamageMode>('all');
  const [fuelFilter, setFuelFilter] = useState<string>('all');
  const [driveFilter, setDriveFilter] = useState<'all' | 'FWD' | 'RWD' | 'AWD'>('all');
  const [originFilter, setOriginFilter] = useState<AuctionOriginCountry | 'all'>('all');
  const [gearboxFilter, setGearboxFilter] = useState<'all' | 'Manualna' | 'Automatyczna'>('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [maxMileage, setMaxMileage] = useState('');
  const [sortBy, setSortBy] = useState<SortMode>('num_asc');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [selectedLotId, setSelectedLotId] = useState<string | null>(null);
  const [customBidInput, setCustomBidInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'bank' | 'cash'>('bank');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const counts = useMemo(() => {
    let watched = 0;
    let myBids = 0;
    let owned = 0;
    let endingSoon = 0;
    for (const lot of auctionState.lots) {
      if (lot.watched) watched += 1;
      if (lot.bids.some((b) => b.isPlayer)) myBids += 1;
      if (lot.status === 'won' || lot.status === 'sold_buy_now') owned += 1;
      if (lot.status === 'ending_soon') endingSoon += 1;
    }
    return { total: auctionState.lots.length, watched, myBids, owned, endingSoon };
  }, [auctionState.lots]);

  const fuelOptions = useMemo(() => {
    const set = new Set<string>();
    for (const lot of auctionState.lots) set.add(lot.fuelType);
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pl'));
  }, [auctionState.lots]);

  const filteredLots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minP = minPrice ? Number(minPrice) : null;
    const maxP = maxPrice ? Number(maxPrice) : null;
    const maxKm = maxMileage ? Number(maxMileage) : null;

    const list = auctionState.lots.filter((lot) => {
      if (viewTab === 'active' && lot.status !== 'active' && lot.status !== 'ending_soon') return false;
      if (viewTab === 'ending_soon' && lot.status !== 'ending_soon') return false;
      if (viewTab === 'watched' && !lot.watched) return false;
      if (viewTab === 'my_bids' && !lot.bids.some((b) => b.isPlayer)) return false;
      if (viewTab === 'owned' && lot.status !== 'won' && lot.status !== 'sold_buy_now') return false;

      if (selectedCategory !== 'all' && lot.category !== selectedCategory) return false;

      if (damageFilter === 'clean' && isLotDamaged(lot)) return false;
      if (damageFilter === 'damaged' && !isLotDamaged(lot)) return false;
      if (
        damageFilter !== 'all' &&
        damageFilter !== 'clean' &&
        damageFilter !== 'damaged' &&
        !lot.damages.includes(damageFilter)
      ) {
        return false;
      }

      if (fuelFilter !== 'all' && lot.fuelType !== fuelFilter) return false;
      if (driveFilter !== 'all' && lot.drive !== driveFilter) return false;
      if (originFilter !== 'all' && lot.originCountry !== originFilter) return false;
      if (gearboxFilter === 'Manualna' && !/manual/i.test(lot.gearbox)) return false;
      if (gearboxFilter === 'Automatyczna' && !/auto|dsg|pdk|cvt|dct|tiptronic|steptronic/i.test(lot.gearbox)) return false;

      if (minP !== null && !Number.isNaN(minP) && lot.pricePln < minP) return false;
      if (maxP !== null && !Number.isNaN(maxP) && lot.pricePln > maxP) return false;
      if (maxKm !== null && !Number.isNaN(maxKm) && lot.mileageKm > maxKm) return false;

      if (q) {
        const hay = `${lot.num} ${lot.brand} ${lot.model} ${lot.variantsLabel} ${lot.selectedVariant} ${lot.vin} ${lot.plateNumber} ${lot.originCountry} ${lot.damages.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'num_asc':
          return a.num - b.num;
        case 'price_asc':
          return a.currentBidPln - b.currentBidPln;
        case 'price_desc':
          return b.currentBidPln - a.currentBidPln;
        case 'mileage_asc':
          return a.mileageKm - b.mileageKm;
        case 'year_desc':
          return b.productionYear * 12 + b.productionMonth - (a.productionYear * 12 + a.productionMonth);
        case 'hp_desc':
          return b.hp - a.hp;
      }
    });

    return list;
  }, [
    auctionState.lots,
    viewTab,
    selectedCategory,
    damageFilter,
    fuelFilter,
    driveFilter,
    originFilter,
    gearboxFilter,
    minPrice,
    maxPrice,
    maxMileage,
    searchQuery,
    sortBy,
  ]);

  const visibleLots = filteredLots.slice(0, visibleCount);
  const selectedLot = useMemo(
    () => auctionState.lots.find((l) => l.id === selectedLotId) || null,
    [auctionState.lots, selectedLotId]
  );

  const bankBalance = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBalance = save.cashBalance || 0;

  const handleRefresh = () => {
    if (!onUpdateSave) return;
    const res = refreshAuctions200Market(save);
    onUpdateSave(res.nextState);
    setSelectedLotId(null);
    setFeedback({ ok: true, text: res.message });
  };

  const handleToggleWatch = (lotId: string) => {
    if (!onUpdateSave) return;
    onUpdateSave(toggleAuctionWatchlist(save, lotId));
  };

  const handleOpenLot = (lot: AuctionLotItem) => {
    setSelectedLotId(lot.id);
    const minNext = lot.bids.length === 0 ? lot.startingBidPln : lot.currentBidPln + lot.minBidIncrementPln;
    setCustomBidInput(String(minNext));
    setFeedback(null);
  };

  const handlePlaceBid = (amount: number) => {
    if (!onUpdateSave || !selectedLot) return;
    const res = placeAuctionBid(save, selectedLot.id, amount);
    onUpdateSave(res.nextState);
    setFeedback({ ok: res.ok, text: res.message });
    const updatedLot = res.nextState.usedAuctions200?.lots.find((l) => l.id === selectedLot.id);
    if (updatedLot) {
      setCustomBidInput(String(updatedLot.currentBidPln + updatedLot.minBidIncrementPln));
    }
  };

  const handleBuyNow = () => {
    if (!onUpdateSave || !selectedLot) return;
    const res = buyAuctionNow(save, selectedLot.id, paymentMethod);
    onUpdateSave(res.nextState);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleFinalize = () => {
    if (!onUpdateSave || !selectedLot) return;
    const res = finalizeAuctionLot(save, selectedLot.id, paymentMethod);
    onUpdateSave(res.nextState);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const resetFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setDamageFilter('all');
    setFuelFilter('all');
    setDriveFilter('all');
    setOriginFilter('all');
    setGearboxFilter('all');
    setMinPrice('');
    setMaxPrice('');
    setMaxMileage('');
    setSortBy('num_asc');
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-slate-100 dark:bg-[#0d1117] text-slate-900 dark:text-slate-100">
      {/* HEADER */}
      <div className="px-3 py-2.5 bg-white dark:bg-[#161b22] border-b border-slate-200 dark:border-slate-800 shrink-0 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <div className="w-6 h-6 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                <Gavel className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-xs font-black tracking-tight text-slate-900 dark:text-white truncate">
                  Aukcje200.pl — Baza 200 Pojazdów
                </h2>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  Dane aukcyjne symulatora · PLN · VIN · Uszkodzenia
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-2 py-1 text-[10px] font-bold shrink-0 cursor-pointer"
            title="Wygeneruj nową rotację aukcji (VIN, tablice, uszkodzenia)"
          >
            <RefreshCw className="w-3 h-3" />
            Odśwież
          </button>
        </div>

        {/* QUICK TABS */}
        <div className="flex gap-1 overflow-x-auto pb-0.5 no-scrollbar">
          {(
            [
              { id: 'all', label: `Wszystkie (${counts.total})` },
              { id: 'active', label: 'Aktywne' },
              { id: 'ending_soon', label: `Kończą się (${counts.endingSoon})` },
              { id: 'watched', label: `Obserw. (${counts.watched})` },
              { id: 'my_bids', label: `Moje oferty (${counts.myBids})` },
              { id: 'owned', label: `Kupione (${counts.owned})` },
            ] as Array<{ id: ViewTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setViewTab(t.id);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`px-2 py-1 rounded-md text-[10px] font-bold whitespace-nowrap cursor-pointer border transition-colors ${
                viewTab === t.id
                  ? 'bg-amber-500 text-slate-950 border-amber-500'
                  : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* SEARCH + FILTER TOGGLE */}
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Szukaj: marka, model, wariant, VIN, tablica, kraj..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1117] pl-7 pr-2 py-1.5 text-[11px] outline-none focus:border-amber-500"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[10px] font-bold shrink-0 cursor-pointer ${
              showFilters
                ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Filter className="w-3 h-3" />
            Filtry
            {showFilters ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>

        {/* CATEGORY CHIPS */}
        <div className="flex gap-1 overflow-x-auto pb-0.5 no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setVisibleCount(PAGE_SIZE);
            }}
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap cursor-pointer border ${
              selectedCategory === 'all'
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
            }`}
          >
            Wszystkie (200)
          </button>
          {AUCTION_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.id);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap cursor-pointer border ${
                selectedCategory === cat.id
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
              }`}
            >
              {cat.shortLabel} ({cat.rangeLabel})
            </button>
          ))}
        </div>

        {/* EXPANDABLE FILTERS */}
        {showFilters && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1117] p-2 space-y-2 text-[10px]">
            <div className="grid grid-cols-2 gap-1.5">
              <label className="space-y-0.5">
                <span className="font-bold text-slate-500">Uszkodzenia</span>
                <select
                  value={damageFilter}
                  onChange={(e) => setDamageFilter(e.target.value as DamageMode)}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161b22] px-1.5 py-1 text-[10px]"
                >
                  <option value="all">Wszystkie</option>
                  <option value="clean">Tylko bez uszkodzeń</option>
                  <option value="damaged">Tylko uszkodzone</option>
                  {ALL_AUCTION_DAMAGE_TYPES.filter((d) => d !== 'Brak uszkodzeń').map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-0.5">
                <span className="font-bold text-slate-500">Kraj pochodzenia</span>
                <select
                  value={originFilter}
                  onChange={(e) => setOriginFilter(e.target.value as AuctionOriginCountry | 'all')}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161b22] px-1.5 py-1 text-[10px]"
                >
                  <option value="all">Wszystkie kraje</option>
                  {ALL_AUCTION_ORIGIN_COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-0.5">
                <span className="font-bold text-slate-500">Paliwo</span>
                <select
                  value={fuelFilter}
                  onChange={(e) => setFuelFilter(e.target.value)}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161b22] px-1.5 py-1 text-[10px]"
                >
                  <option value="all">Wszystkie</option>
                  {fuelOptions.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-0.5">
                <span className="font-bold text-slate-500">Napęd</span>
                <select
                  value={driveFilter}
                  onChange={(e) => setDriveFilter(e.target.value as 'all' | 'FWD' | 'RWD' | 'AWD')}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161b22] px-1.5 py-1 text-[10px]"
                >
                  <option value="all">Wszystkie</option>
                  <option value="FWD">FWD (przód)</option>
                  <option value="RWD">RWD (tył)</option>
                  <option value="AWD">AWD (4x4)</option>
                </select>
              </label>

              <label className="space-y-0.5">
                <span className="font-bold text-slate-500">Skrzynia biegów</span>
                <select
                  value={gearboxFilter}
                  onChange={(e) =>
                    setGearboxFilter(e.target.value as 'all' | 'Manualna' | 'Automatyczna')
                  }
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161b22] px-1.5 py-1 text-[10px]"
                >
                  <option value="all">Wszystkie</option>
                  <option value="Manualna">Manualna</option>
                  <option value="Automatyczna">Automatyczna / DSG</option>
                </select>
              </label>

              <label className="space-y-0.5">
                <span className="font-bold text-slate-500">Sortowanie</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortMode)}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161b22] px-1.5 py-1 text-[10px]"
                >
                  <option value="num_asc">Numer katalogowy (#1–200)</option>
                  <option value="price_asc">Cena: od najniższej</option>
                  <option value="price_desc">Cena: od najwyższej</option>
                  <option value="mileage_asc">Przebieg: od najniższego</option>
                  <option value="year_desc">Rocznik: od najnowszego</option>
                  <option value="hp_desc">Moc: od najwyższej</option>
                </select>
              </label>

              <label className="space-y-0.5">
                <span className="font-bold text-slate-500">Cena od / do (PLN)</span>
                <div className="flex gap-1">
                  <input
                    type="number"
                    placeholder="od"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="w-1/2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161b22] px-1.5 py-1 text-[10px]"
                  />
                  <input
                    type="number"
                    placeholder="do"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-1/2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161b22] px-1.5 py-1 text-[10px]"
                  />
                </div>
              </label>

              <label className="space-y-0.5">
                <span className="font-bold text-slate-500">Maks. przebieg (km)</span>
                <input
                  type="number"
                  placeholder="np. 180000"
                  value={maxMileage}
                  onChange={(e) => setMaxMileage(e.target.value)}
                  className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161b22] px-1.5 py-1 text-[10px]"
                />
              </label>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-slate-500">
                Znaleziono: <strong className="text-slate-900 dark:text-white">{filteredLots.length}</strong> / 200
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="text-amber-600 dark:text-amber-400 font-bold hover:underline cursor-pointer"
              >
                Wyczyść filtry
              </button>
            </div>
          </div>
        )}
      </div>

      {/* GLOBAL FEEDBACK */}
      {feedback && !selectedLot && (
        <div
          className={`mx-2.5 mt-2 rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold flex items-center justify-between gap-2 ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* VEHICLE LIST */}
      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2">
        {visibleLots.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161b22] p-6 text-center space-y-1.5">
            <p className="text-xs font-bold">Brak pojazdów spełniających kryteria</p>
            <p className="text-[10px] text-slate-500">
              Zmień frazę wyszukiwania lub wyczyść aktywne filtry.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-1 inline-flex items-center gap-1 rounded-lg bg-amber-500 text-slate-950 px-2.5 py-1 text-[10px] font-bold cursor-pointer"
            >
              Pokaż wszystkie 200 aut
            </button>
          </div>
        ) : (
          <>
            {visibleLots.map((lot) => {
              const damaged = isLotDamaged(lot);
              const reserveMet = lot.currentBidPln >= lot.reservePricePln;
              const imgFailed = brokenImages[lot.id];
              const isLeading = lot.bids[0]?.isPlayer;

              return (
                <div
                  key={lot.id}
                  onClick={() => handleOpenLot(lot)}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b22] hover:border-amber-400 transition-colors p-2 cursor-pointer space-y-1.5"
                >
                  <div className="flex gap-2">
                    {/* THUMBNAIL / SWATCH */}
                    <div className="relative w-20 h-16 rounded-lg overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-800 flex items-center justify-center">
                      {lot.photoUrl && !imgFailed ? (
                        <img
                          src={lot.photoUrl}
                          alt={`${lot.brand} ${lot.model}`}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [lot.id]: true }))
                          }
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-0.5 px-1 text-center">
                          <span
                            className="w-5 h-5 rounded-full border border-white/60 shadow"
                            style={{ backgroundColor: lot.paintHex }}
                          />
                          <span className="text-[8px] font-black text-slate-600 dark:text-slate-300 leading-tight truncate max-w-full">
                            {lot.brand}
                          </span>
                        </div>
                      )}
                      <span className="absolute top-0.5 left-0.5 rounded bg-slate-950/80 text-white px-1 py-[1px] text-[8px] font-black">
                        #{lot.num}
                      </span>
                    </div>

                    {/* TITLE & KEY SPECS */}
                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex items-start justify-between gap-1">
                        <div className="min-w-0">
                          <p className="text-[11px] font-black text-slate-900 dark:text-white truncate">
                            {lot.brand} {lot.model}
                          </p>
                          <p className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 truncate">
                            {lot.selectedVariant} · {lot.productionDate}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleWatch(lot.id);
                          }}
                          className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                          title={lot.watched ? 'Usuń z obserwowanych' : 'Obserwuj aukcję'}
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              lot.watched
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-400'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[9.5px] text-slate-600 dark:text-slate-300">
                        <span>{lot.mileageKm.toLocaleString('pl-PL')} km</span>
                        <span>{lot.displacementCc > 0 ? `${(lot.displacementCc / 1000).toFixed(1)}L` : 'EV'} · {lot.hp} KM</span>
                        <span>{lot.fuelType}</span>
                        <span>{lot.drive}</span>
                        <span className="truncate">{lot.originCountry} ({lot.plateNumber})</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1 pt-0.5">
                        <span
                          className={`inline-flex items-center px-1.5 py-[1px] rounded border text-[8.5px] font-bold ${getStatusBadgeClass(
                            lot.status
                          )}`}
                        >
                          {formatAuctionStatusLabel(lot.status)}
                        </span>
                        {damaged ? (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded border border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300 text-[8.5px] font-bold truncate max-w-[160px]">
                            <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                            {lot.damages[0]}
                            {lot.damages.length > 1 ? ` +${lot.damages.length - 1}` : ''}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded border border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 text-[8.5px] font-bold">
                            <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                            Brak uszkodzeń
                          </span>
                        )}
                        {isLeading && lot.status !== 'won' && lot.status !== 'sold_buy_now' && (
                          <span className="px-1.5 py-[1px] rounded bg-indigo-600 text-white text-[8.5px] font-bold">
                            Prowadzisz
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* PRICE ROW */}
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800 text-[10px]">
                    <div className="min-w-0">
                      <span className="text-slate-500 dark:text-slate-400">Oferta: </span>
                      <strong className="text-slate-900 dark:text-white font-black">
                        {formatPLN(lot.currentBidPln)}
                      </strong>
                      <span
                        className={`ml-1.5 text-[8.5px] font-bold ${
                          reserveMet
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {reserveMet ? 'Min. OK' : 'Poniżej min.'}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      {lot.canBuyNow ? (
                        <span className="text-[9.5px] font-extrabold text-emerald-700 dark:text-emerald-400">
                          Kup teraz: {formatPLN(lot.buyNowPricePln)}
                        </span>
                      ) : (
                        <span className="text-[9.5px] text-slate-400">
                          {lot.status === 'won' || lot.status === 'sold_buy_now'
                            ? `Twój (${formatPLN(lot.wonPricePln || lot.currentBidPln)})`
                            : 'Tylko licytacja'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {visibleCount < filteredLots.length && (
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161b22] hover:border-amber-500 py-2 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Pokaż więcej ({filteredLots.length - visibleCount} pozostało)
              </button>
            )}
          </>
        )}
      </div>

      {/* DETAIL MODAL */}
      {selectedLot && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-2">
          <div className="w-full max-w-md max-h-[92vh] bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-700 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
            {/* MODAL HEADER */}
            <div className="px-3 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2 shrink-0 bg-slate-50 dark:bg-[#0d1117]">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 px-1.5 py-0.5 text-[9px] font-black">
                    #{selectedLot.num}
                  </span>
                  <h3 className="text-xs font-black truncate">
                    {selectedLot.brand} {selectedLot.model}
                  </h3>
                </div>
                <p className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 truncate mt-0.5">
                  {selectedLot.selectedVariant} · Dostępne odmiany: {selectedLot.variantsLabel}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleWatch(selectedLot.id)}
                  className="p-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:border-amber-500 cursor-pointer"
                >
                  <Star
                    className={`w-3.5 h-3.5 ${
                      selectedLot.watched ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLotId(null);
                    setFeedback(null);
                  }}
                  className="p-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* MODAL BODY */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3 text-[10.5px]">
              {feedback && (
                <div
                  className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold ${
                    feedback.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
                      : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              {/* PHOTO & PAINT */}
              <div className="relative h-36 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-800 flex items-center justify-center">
                {selectedLot.photoUrl && !brokenImages[selectedLot.id] ? (
                  <img
                    src={selectedLot.photoUrl}
                    alt={`${selectedLot.brand} ${selectedLot.model}`}
                    className="w-full h-full object-cover"
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [selectedLot.id]: true }))
                    }
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5">
                    <span
                      className="w-10 h-10 rounded-full border-2 border-white shadow-md"
                      style={{ backgroundColor: selectedLot.paintHex }}
                    />
                    <span className="text-xs font-black text-slate-700 dark:text-slate-200">
                      {selectedLot.brand} {selectedLot.model}
                    </span>
                  </div>
                )}
                <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1.5 rounded-full bg-slate-950/75 text-white px-2 py-0.5 text-[9px] font-bold">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-white/70"
                    style={{ backgroundColor: selectedLot.paintHex }}
                  />
                  {selectedLot.paintName}
                </div>
                <span
                  className={`absolute top-1.5 right-1.5 px-2 py-0.5 rounded-full border text-[9px] font-black ${getStatusBadgeClass(
                    selectedLot.status
                  )}`}
                >
                  {formatAuctionStatusLabel(selectedLot.status)}
                </span>
              </div>

              {/* CORE SPECS GRID */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0d1117] p-2.5 space-y-2">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <Gauge className="w-3.5 h-3.5" /> Dane techniczne i wersja
                </p>
                <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[10px]">
                  <div>
                    <span className="text-slate-500">Marka / Model:</span>{' '}
                    <strong>{selectedLot.brand} {selectedLot.model}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Data prod.:</span>{' '}
                    <strong>{selectedLot.productionDate}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Wariant:</span>{' '}
                    <strong>{selectedLot.selectedVariant}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">I rejestracja:</span>{' '}
                    <strong>{selectedLot.firstRegistrationDate}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Przebieg:</span>{' '}
                    <strong>{selectedLot.mileageKm.toLocaleString('pl-PL')} km</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Pojemność:</span>{' '}
                    <strong>{formatDisplacement(selectedLot.displacementCc)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Moc:</span>{' '}
                    <strong>{selectedLot.hp} KM</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Paliwo:</span>{' '}
                    <strong className="inline-flex items-center gap-0.5">
                      <Fuel className="w-2.5 h-2.5 text-slate-400" />
                      {selectedLot.fuelType}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Skrzynia:</span>{' '}
                    <strong>{selectedLot.gearbox}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Napęd:</span>{' '}
                    <strong>{selectedLot.drive}</strong>
                  </div>
                </div>
              </div>

              {/* IDENTIFICATION & HISTORY */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0d1117] p-2.5 space-y-1.5 text-[10px]">
                <p className="font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" /> Identyfikacja, dokumenty i historia
                </p>
                <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                  <div className="col-span-2 flex items-center justify-between bg-white dark:bg-[#161b22] rounded px-2 py-1 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-500">VIN:</span>
                    <span className="font-mono font-black tracking-wide">{selectedLot.vin}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Kraj:</span>{' '}
                    <strong className="inline-flex items-center gap-0.5">
                      <Globe className="w-2.5 h-2.5 text-slate-400" />
                      {selectedLot.originCountry}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Tablica:</span>{' '}
                    <strong className="font-mono">{selectedLot.plateNumber}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Właściciele:</span>{' '}
                    <strong className="inline-flex items-center gap-0.5">
                      <User className="w-2.5 h-2.5 text-slate-400" />
                      {selectedLot.ownersCount}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Stan tech. / wiz.:</span>{' '}
                    <strong>
                      {selectedLot.technicalCondition} / {selectedLot.visualCondition}
                    </strong>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500">Kluczyki:</span>{' '}
                    <strong className="inline-flex items-center gap-0.5">
                      <KeyRound className="w-2.5 h-2.5 text-amber-500" />
                      {selectedLot.keysCount} szt. — {selectedLot.keysNote}
                    </strong>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500">Dokumenty:</span>{' '}
                    <strong>{selectedLot.documentsStatus}</strong>
                  </div>
                  <div className="col-span-2 text-slate-600 dark:text-slate-300">
                    <span className="text-slate-500 font-semibold">Historia serwisowa: </span>
                    {selectedLot.serviceHistory}
                  </div>
                </div>
              </div>

              {/* DAMAGES */}
              <div
                className={`rounded-xl border p-2.5 space-y-1.5 text-[10px] ${
                  isLotDamaged(selectedLot)
                    ? 'border-rose-300 bg-rose-50/70 dark:border-rose-800/80 dark:bg-rose-950/25'
                    : 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800/80 dark:bg-emerald-950/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-black uppercase tracking-wider flex items-center gap-1">
                    {isLotDamaged(selectedLot) ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    )}
                    Uszkodzenia pojazdu
                  </p>
                  {selectedLot.estimatedRepairCostPln > 0 && (
                    <span className="font-bold text-rose-700 dark:text-rose-300">
                      Szac. naprawa: {formatPLN(selectedLot.estimatedRepairCostPln)}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1">
                  {selectedLot.damages.map((dmg) => (
                    <span
                      key={dmg}
                      className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${
                        dmg === 'Brak uszkodzeń'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-700'
                          : 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-700'
                      }`}
                    >
                      {dmg}
                    </span>
                  ))}
                </div>
                <p className="text-slate-700 dark:text-slate-300">{selectedLot.damageDescription}</p>
              </div>

              {/* 10-FIELD SAFETY & MECHANICAL INSPECTION */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0d1117] p-2.5 space-y-2 text-[10px]">
                <p className="font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  {isLotDamaged(selectedLot) ? (
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  )}
                  Raport bezpieczeństwa i mechaniki (10 punktów)
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['Poduszka kierowcy', selectedLot.safety.driverAirbag],
                      ['Poduszka pasażera', selectedLot.safety.passengerAirbag],
                      ['Poduszki boczne', selectedLot.safety.sideAirbags],
                      ['Kurtyny powietrzne', selectedLot.safety.curtainAirbags],
                      ['Pasy bezpieczeństwa', selectedLot.safety.seatbelts],
                      ['Napinacze pasów', selectedLot.safety.beltPretensioners],
                      ['Konstrukcja nadwozia', selectedLot.safety.bodyStructure],
                      ['Silnik', selectedLot.safety.engine],
                      ['Skrzynia biegów', selectedLot.safety.gearbox],
                      ['Zawieszenie', selectedLot.safety.suspension],
                    ] as Array<[string, string]>
                  ).map(([label, val]) => (
                    <div
                      key={label}
                      className={`rounded-lg border px-2 py-1 flex flex-col gap-0.5 ${getSafetyTone(
                        val
                      )}`}
                    >
                      <span className="text-[8.5px] opacity-80">{label}</span>
                      <span className="text-[10px] font-black capitalize">{val}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* LIVE AUCTION BOX */}
              <div className="rounded-xl border-2 border-amber-400/70 bg-amber-50/40 dark:bg-amber-950/15 p-2.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1">
                    <Gavel className="w-3.5 h-3.5" /> Licytacja i zakup
                  </span>
                  <span className="inline-flex items-center gap-1 text-[9.5px] font-bold text-slate-600 dark:text-slate-300">
                    <Clock className="w-3 h-3" /> {selectedLot.endsInLabel}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  <div className="rounded-lg bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-700 p-2">
                    <p className="text-[9px] text-slate-500">Aktualna oferta</p>
                    <p className="text-sm font-black">{formatPLN(selectedLot.currentBidPln)}</p>
                    <p className="text-[9px] text-slate-500">
                      Start: {formatPLN(selectedLot.startingBidPln)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-700 p-2">
                    <p className="text-[9px] text-slate-500">Cena Kup Teraz</p>
                    <p className="text-sm font-black text-emerald-700 dark:text-emerald-400">
                      {selectedLot.canBuyNow
                        ? formatPLN(selectedLot.buyNowPricePln)
                        : 'Brak'}
                    </p>
                    <p
                      className={`text-[9px] font-bold ${
                        selectedLot.currentBidPln >= selectedLot.reservePricePln
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {selectedLot.currentBidPln >= selectedLot.reservePricePln
                        ? 'Cena minimalna osiągnięta'
                        : 'Poniżej ceny minimalnej'}
                    </p>
                  </div>
                </div>

                {playerAge < 18 && (
                  <div className="rounded-lg border border-amber-300 bg-amber-100/80 dark:bg-amber-950/50 dark:border-amber-700 px-2 py-1.5 text-[9.5px] font-semibold text-amber-900 dark:text-amber-200">
                    Musisz mieć ukończone 18 lat, aby licytować lub kupować pojazdy.
                  </div>
                )}

                {(selectedLot.status === 'active' || selectedLot.status === 'ending_soon') && (
                  <>
                    {/* PAYMENT METHOD */}
                    <div className="flex items-center justify-between gap-2 text-[9.5px]">
                      <span className="font-bold text-slate-600 dark:text-slate-300">Płatność:</span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('bank')}
                          className={`inline-flex items-center gap-1 rounded px-2 py-1 font-bold border cursor-pointer ${
                            paymentMethod === 'bank'
                              ? 'bg-sky-600 text-white border-sky-600'
                              : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          <CreditCard className="w-3 h-3" />
                          mBank ({formatPLN(bankBalance)})
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('cash')}
                          className={`inline-flex items-center gap-1 rounded px-2 py-1 font-bold border cursor-pointer ${
                            paymentMethod === 'cash'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          <Banknote className="w-3 h-3" />
                          Gotówka ({formatPLN(cashBalance)})
                        </button>
                      </div>
                    </div>

                    {/* BIDDING */}
                    {selectedLot.canBid && (() => {
                      const base =
                        selectedLot.bids.length === 0
                          ? selectedLot.startingBidPln
                          : selectedLot.currentBidPln + selectedLot.minBidIncrementPln;
                      const inc = selectedLot.minBidIncrementPln;
                      return (
                        <div className="space-y-1.5">
                          <div className="grid grid-cols-3 gap-1">
                            {[0, 1, 4].map((mult) => {
                              const val = base + inc * mult;
                              return (
                                <button
                                  key={mult}
                                  type="button"
                                  disabled={playerAge < 18}
                                  onClick={() => handlePlaceBid(val)}
                                  className="rounded-lg border border-amber-400 bg-white dark:bg-[#161b22] hover:bg-amber-100 dark:hover:bg-amber-950/40 disabled:opacity-50 py-1 text-[9.5px] font-black cursor-pointer"
                                >
                                  {mult === 0 ? `Min ${formatPLN(val)}` : `+${mult + 1}× (${formatPLN(val)})`}
                                </button>
                              );
                            })}
                          </div>
                          <div className="flex gap-1.5">
                            <input
                              type="number"
                              value={customBidInput}
                              onChange={(e) => setCustomBidInput(e.target.value)}
                              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0d1117] px-2 py-1.5 text-[11px] font-bold"
                            />
                            <button
                              type="button"
                              disabled={playerAge < 18}
                              onClick={() => handlePlaceBid(Number(customBidInput))}
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 px-3 py-1.5 text-[11px] font-black cursor-pointer"
                            >
                              <Gavel className="w-3.5 h-3.5" />
                              Licytuj
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    {/* FINALIZE WHEN LEADING & RESERVE MET */}
                    {selectedLot.bids[0]?.isPlayer &&
                      selectedLot.currentBidPln >= selectedLot.reservePricePln && (
                        <button
                          type="button"
                          onClick={handleFinalize}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white py-2 text-[11px] font-black cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Rozstrzygnij licytację i odbierz auto ({formatPLN(selectedLot.currentBidPln)})
                        </button>
                      )}

                    {/* BUY NOW */}
                    {selectedLot.canBuyNow && (
                      <button
                        type="button"
                        disabled={playerAge < 18}
                        onClick={handleBuyNow}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white py-2 text-[11px] font-black cursor-pointer"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        Kup teraz za {formatPLN(selectedLot.buyNowPricePln)}
                      </button>
                    )}
                  </>
                )}

                {/* BID HISTORY */}
                <div className="space-y-1 pt-1 border-t border-amber-200/70 dark:border-amber-900/50">
                  <p className="text-[9.5px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Historia ofert ({selectedLot.bids.length})
                  </p>
                  {selectedLot.bids.length === 0 ? (
                    <p className="text-[9.5px] text-slate-500">Brak ofert — bądź pierwszy!</p>
                  ) : (
                    <div className="max-h-28 overflow-y-auto space-y-1 pr-0.5">
                      {selectedLot.bids.map((b) => (
                        <div
                          key={b.id}
                          className={`flex items-center justify-between rounded px-2 py-1 text-[9.5px] ${
                            b.isPlayer
                              ? 'bg-indigo-50 border border-indigo-200 dark:bg-indigo-950/40 dark:border-indigo-800 font-bold'
                              : 'bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <span className="truncate">{b.bidderName}</span>
                          <span className="shrink-0 font-black ml-2">{formatPLN(b.amountPln)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <p className="text-[9px] text-center text-slate-400 flex items-center justify-center gap-1">
                <Wrench className="w-2.5 h-2.5" />
                Ceny, przebiegi i raporty stanowią przykładowe dane aukcyjne do gry.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
