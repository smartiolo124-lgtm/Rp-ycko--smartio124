import React, { useMemo, useState } from 'react';
import {
  Check,
  Dumbbell,
  Laptop,
  Lock,
  Search,
  Shirt,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { formatPLN } from '../game/catalog';
import {
  buyOrUpgradeSafe,
  getOwnedSafeSpec,
  SAFE_CATALOG,
} from '../game/nightMuggingAndSafes';
import {
  buyItemInStore,
  ELECTRONICS_CATALOG,
  equipModularClothingItem,
  getEquippedClothingCombo,
  getPlayerElectronics,
  getPlayerHomeGym,
  getPlayerModularWardrobe,
  HOME_GYM_CATALOG,
  MODULAR_BOTTOMS,
  MODULAR_CLOTHING_TIER_META,
  MODULAR_SHOES,
  MODULAR_TOPS,
  type ModularClothingItem,
} from '../game/mallAndWardrobe';
import { getPlayerAppearance } from '../game/characterAppearance';
import { getEquippedGear, getEquippedWatch } from '../game/engine';
import { getHappinessStageInfo } from '../game/happiness';
import type { ModularClothingTier, SaveGame } from '../game/types';
import { PlayerCharacterSprite } from './PlayerCharacterSprite';

export type ShoppingModalMode = 'amber_mall' | 'standard_clothing' | 'prestige_clothing';

interface AmberMallModalProps {
  isOpen: boolean;
  mode: ShoppingModalMode;
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
}

type MallTab = 'electronics' | 'home_gym' | 'safes' | 'top' | 'bottom' | 'shoes';

export const AmberMallModal: React.FC<AmberMallModalProps> = ({
  isOpen,
  mode,
  save,
  onUpdateSave,
  onClose,
}) => {
  const defaultTab: MallTab = mode === 'amber_mall' ? 'electronics' : 'top';
  const [activeTab, setActiveTab] = useState<MallTab>(defaultTab);
  const [payMethod, setPayMethod] = useState<'bank' | 'cash'>('bank');
  const [tierFilter, setTierFilter] = useState<'all' | ModularClothingTier>('all');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [searchQuery, setSearchQuery] = useState('');
  const [electronicsCategoryFilter, setElectronicsCategoryFilter] = useState<
    'all' | 'camera' | 'powerbank' | 'laptop' | 'pc' | 'accessory'
  >('all');
  const [hoveredClothingItem, setHoveredClothingItem] = useState<ModularClothingItem | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const wardrobe = useMemo(() => getPlayerModularWardrobe(save), [save]);
  const combo = useMemo(() => getEquippedClothingCombo(save), [save]);
  const appearance = useMemo(() => getPlayerAppearance(save), [save]);
  const equippedGear = useMemo(() => getEquippedGear(save), [save]);
  const equippedWatch = useMemo(() => getEquippedWatch(save), [save]);
  const moodInfo = useMemo(
    () => getHappinessStageInfo(save.happiness, save.substances),
    [save.happiness, save.substances]
  );
  const electronics = useMemo(() => getPlayerElectronics(save), [save]);
  const homeGym = useMemo(() => getPlayerHomeGym(save), [save]);

  // Keep active tab valid if mode switches
  const resolvedTab: MallTab =
    mode !== 'amber_mall' && (activeTab === 'electronics' || activeTab === 'home_gym' || activeTab === 'safes')
      ? 'top'
      : activeTab;

  const storeTitle =
    mode === 'amber_mall'
      ? 'Galeria Handlowa „Amber Mall” — Nowe Miasto'
      : mode === 'prestige_clothing'
        ? 'Atelier Prestige — Moda Luksusowa & Designer'
        : 'Sklep Odzieżowy „ModaLab” — Lumpeks, Sieciówki & Streetwear';

  const storeSubtitle =
    mode === 'amber_mall'
      ? 'Elektronika · Domowa Siłownia · Bluzy, Spodnie i Buty od używanych po luksusowe'
      : mode === 'prestige_clothing'
        ? 'Ekskluzywne bluzy, spodnie i buty klas Premium & Luxury'
        : 'Osobne bluzy, spodnie i buty — łącz dowolnie od najtańszych używanych po markowe';

  const clothingItemsForTab = useMemo(() => {
    const base: ModularClothingItem[] =
      resolvedTab === 'top'
        ? MODULAR_TOPS
        : resolvedTab === 'bottom'
          ? MODULAR_BOTTOMS
          : resolvedTab === 'shoes'
            ? MODULAR_SHOES
            : [];

    const q = searchQuery.trim().toLowerCase();
    return base
      .filter((item) => {
        if (item.price === 0) return false; // starter pieces already owned
        if (mode === 'standard_clothing' && (item.tier === 'luxury')) return false;
        if (mode === 'prestige_clothing' && item.tier !== 'premium' && item.tier !== 'luxury') {
          return false;
        }
        if (tierFilter !== 'all' && item.tier !== tierFilter) return false;
        if (q) {
          return (
            item.name.toLowerCase().includes(q) ||
            item.brand.toLowerCase().includes(q) ||
            item.styleTag.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => (sortOrder === 'asc' ? a.price - b.price : b.price - a.price));
  }, [resolvedTab, mode, tierFilter, searchQuery, sortOrder]);

  const filteredElectronics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ELECTRONICS_CATALOG.filter((e) => {
      if (electronicsCategoryFilter !== 'all' && e.category !== electronicsCategoryFilter) {
        return false;
      }
      return (
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.brand.toLowerCase().includes(q) ||
        e.specsSummary.toLowerCase().includes(q)
      );
    }).sort((a, b) => (sortOrder === 'asc' ? a.price - b.price : b.price - a.price));
  }, [searchQuery, sortOrder, electronicsCategoryFilter]);

  const filteredHomeGym = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HOME_GYM_CATALOG.filter(
      (g) =>
        !q ||
        g.name.toLowerCase().includes(q) ||
        g.brand.toLowerCase().includes(q) ||
        g.specsSummary.toLowerCase().includes(q)
    ).sort((a, b) => (sortOrder === 'asc' ? a.price - b.price : b.price - a.price));
  }, [searchQuery, sortOrder]);

  if (!isOpen) return null;

  const handleBuy = (kind: 'clothing' | 'electronics' | 'home_gym', itemId: string) => {
    const shopLabel =
      mode === 'amber_mall'
        ? 'Galeria Amber Mall'
        : mode === 'prestige_clothing'
          ? 'Atelier Prestige'
          : 'ModaLab';
    const res = buyItemInStore(save, kind, itemId, payMethod, shopLabel);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) setFeedback({ type: 'ok', text: res.message });
  };

  const handleEquip = (itemId: string) => {
    const res = equipModularClothingItem(save, itemId);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) setFeedback({ type: 'ok', text: res.message });
  };

  const allowedTiers: Array<'all' | ModularClothingTier> =
    mode === 'prestige_clothing'
      ? ['all', 'premium', 'luxury']
      : mode === 'standard_clothing'
        ? ['all', 'used', 'budget', 'branded', 'premium']
        : ['all', 'used', 'budget', 'branded', 'premium', 'luxury'];

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-2 sm:p-4 select-none">
      <div className="relative flex flex-col w-full max-w-5xl h-[94vh] rounded-2xl border border-slate-700/80 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-slate-950/85 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300 shrink-0">
              {mode === 'prestige_clothing' ? (
                <Sparkles className="w-5 h-5 text-amber-300" />
              ) : (
                <ShoppingBag className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-white truncate">{storeTitle}</h2>
              <p className="text-[11px] text-slate-400 truncate">{storeSubtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white text-xs font-bold transition cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>Zamknij</span>
          </button>
        </div>

        {/* Balance, Payment Selector & Active Outfit Strip */}
        <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-950/50 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-3 text-slate-300">
            <span>
              mBank: <strong className="font-mono tabular-nums text-sky-300">{formatPLN(save.bankBalance || 0)}</strong>
            </span>
            <span className="text-slate-600">·</span>
            <span>
              Gotówka: <strong className="font-mono tabular-nums text-emerald-300">{formatPLN(save.cashBalance || 0)}</strong>
            </span>
            <span className="hidden md:inline text-slate-600">·</span>
            <span className="hidden md:inline text-slate-400">
              Ubiór: <strong className="text-slate-200">{combo.top.shortName}</strong> ·{' '}
              <strong className="text-slate-200">{combo.bottom.shortName}</strong> ·{' '}
              <strong className="text-slate-200">{combo.shoes.shortName}</strong>
            </span>
          </div>

          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-800/90 border border-slate-700/70">
            <button
              type="button"
              onClick={() => setPayMethod('bank')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                payMethod === 'bank' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              BLIK / mBank
            </button>
            <button
              type="button"
              onClick={() => setPayMethod('cash')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                payMethod === 'cash' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Gotówka
            </button>
          </div>
        </div>

        {/* Department Tabs */}
        <div className="px-4 py-2 border-b border-slate-800 bg-slate-900 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {mode === 'amber_mall' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('electronics');
                    setFeedback(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    resolvedTab === 'electronics'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Laptop className="w-3.5 h-3.5" />
                  <span>Elektronika ({electronics.ownedIds.length}/{ELECTRONICS_CATALOG.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('home_gym');
                    setFeedback(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    resolvedTab === 'home_gym'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Dumbbell className="w-3.5 h-3.5" />
                  <span>Siłownia domowa ({homeGym.ownedIds.length}/{HOME_GYM_CATALOG.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('safes');
                    setFeedback(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    resolvedTab === 'safes'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Sejfy</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                setActiveTab('top');
                setFeedback(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                resolvedTab === 'top'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Shirt className="w-3.5 h-3.5" />
              <span>Bluzy i Góra</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('bottom');
                setFeedback(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                resolvedTab === 'bottom'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Spodnie
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('shoes');
                setFeedback(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                resolvedTab === 'shoes'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Buty
            </button>
          </div>

          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-44">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Szukaj marki lub nazwy..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 pl-8 pr-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setSortOrder((s) => (s === 'asc' ? 'desc' : 'asc'))}
              className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-950 text-[11px] font-bold text-slate-300 hover:text-white whitespace-nowrap cursor-pointer"
            >
              {sortOrder === 'asc' ? 'Cena ↑' : 'Cena ↓'}
            </button>
          </div>
        </div>

        {/* Electronics Category Sub-filters */}
        {resolvedTab === 'electronics' && (
          <div className="px-4 py-2 border-b border-slate-800/80 bg-slate-950/40 flex flex-wrap items-center gap-1.5 shrink-0">
            {(
              [
                { id: 'all', label: 'Wszystkie' },
                { id: 'camera', label: 'Aparaty fotograficzne' },
                { id: 'powerbank', label: 'Powerbanki' },
                { id: 'laptop', label: 'Laptopy' },
                { id: 'pc', label: 'Komputery PC' },
                { id: 'accessory', label: 'Akcesoria' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setElectronicsCategoryFilter(cat.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                  electronicsCategoryFilter === cat.id
                    ? cat.id === 'camera'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-100 text-slate-950'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        )}

        {/* Clothing Tier Sub-filters */}
        {(resolvedTab === 'top' || resolvedTab === 'bottom' || resolvedTab === 'shoes') && (
          <div className="px-4 py-2 border-b border-slate-800/80 bg-slate-950/40 flex flex-wrap items-center gap-1.5 shrink-0">
            {allowedTiers.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTierFilter(t)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                  tierFilter === t
                    ? 'bg-slate-100 text-slate-950'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {t === 'all' ? 'Wszystkie półki' : MODULAR_CLOTHING_TIER_META[t].label}
              </button>
            ))}
          </div>
        )}

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`mx-4 mt-2.5 px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 shrink-0 ${
              feedback.type === 'ok'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Catalog Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {resolvedTab === 'electronics' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredElectronics.map((item) => {
                const owned = electronics.ownedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 transition ${
                      owned
                        ? 'border-emerald-500/40 bg-emerald-950/15'
                        : 'border-slate-800 bg-slate-950/75 hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-2xl leading-none">{item.icon}</span>
                        <span className="font-mono tabular-nums text-sm font-black text-sky-300">
                          {formatPLN(item.price)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {item.brand} ·{' '}
                        {item.category === 'camera'
                          ? 'Aparat fotograficzny'
                          : item.category === 'powerbank'
                            ? 'Powerbank przenośny'
                            : item.category === 'laptop'
                              ? 'Laptop'
                              : item.category === 'pc'
                                ? 'Komputer PC'
                                : 'Akcesorium'}
                      </div>
                      <h3 className="text-sm font-bold text-white leading-snug">{item.name}</h3>
                      <p className="text-[11px] text-sky-300/90 font-medium">{item.specsSummary}</p>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{item.description}</p>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400">+{item.prestigeBonus} prestiżu</span>
                      {owned ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                          <Check className="w-3.5 h-3.5" /> Posiadasz
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleBuy('electronics', item.id)}
                          className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
                        >
                          Kup teraz
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {resolvedTab === 'safes' && (() => {
            const ownedSafe = getOwnedSafeSpec(save);
            return (
              <div className="space-y-3">
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/20 px-4 py-2.5 text-xs text-emerald-100">
                  Gotówka w sejfie jest chroniona przed bardzo rzadkimi nocnymi napadami na ciemnych uliczkach. Zarządzaj wpłatami i wypłatami przez przycisk <strong>Sejf</strong> w szybkim ekwipunku.
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {SAFE_CATALOG.map((s) => {
                    const isOwned = ownedSafe?.id === s.id;
                    const isLower = ownedSafe ? s.maxCashCapacity < ownedSafe.maxCashCapacity : false;
                    return (
                      <div
                        key={s.id}
                        className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                          isOwned
                            ? 'border-emerald-500/50 bg-emerald-950/20'
                            : 'border-slate-800 bg-slate-950/75'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-2xl leading-none">{s.icon}</span>
                            <span className="font-mono tabular-nums text-sm font-black text-emerald-300">
                              {formatPLN(s.price)}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {s.classLabel} · Pojemność do <strong className="text-emerald-300">{formatPLN(s.maxCashCapacity)}</strong>
                          </div>
                          <h3 className="text-sm font-bold text-white leading-snug">{s.name}</h3>
                          <p className="text-[11px] text-slate-400 leading-relaxed">{s.description}</p>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-end">
                          {isOwned ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                              <Check className="w-3.5 h-3.5" /> Posiadasz
                            </span>
                          ) : isLower ? (
                            <span className="text-[11px] font-semibold text-slate-500">Masz większy sejf</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                const res = buyOrUpgradeSafe(save, s.id, payMethod);
                                if (res.error) {
                                  setFeedback({ type: 'err', text: res.error });
                                  return;
                                }
                                onUpdateSave(res.nextState);
                                setFeedback({ type: 'ok', text: res.message || `Kupiono ${s.name}!` });
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
                            >
                              {ownedSafe ? 'Ulepsz sejf' : 'Kup sejf'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {resolvedTab === 'home_gym' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredHomeGym.map((item) => {
                const owned = homeGym.ownedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 transition ${
                      owned
                        ? 'border-emerald-500/40 bg-emerald-950/15'
                        : 'border-slate-800 bg-slate-950/75 hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-2xl leading-none">{item.icon}</span>
                        <span className="font-mono tabular-nums text-sm font-black text-amber-300">
                          {formatPLN(item.price)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {item.brand} · Domowa Siłownia · {item.durationMin} min
                      </div>
                      <h3 className="text-sm font-bold text-white leading-snug">{item.name}</h3>
                      <p className="text-[11px] text-amber-300/90 font-medium">{item.specsSummary}</p>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{item.description}</p>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400">+{item.prestigeBonus} prestiżu</span>
                      {owned ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                          <Check className="w-3.5 h-3.5" /> W Twoim domu
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleBuy('home_gym', item.id)}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
                        >
                          Kup do domu
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {(resolvedTab === 'top' || resolvedTab === 'bottom' || resolvedTab === 'shoes') && (
            <div className="flex flex-col lg:flex-row gap-4 items-start">
              {/* Live Character Outfit Preview Panel */}
              <div className="w-full lg:w-60 shrink-0 rounded-2xl border border-slate-700/80 bg-[#223747] p-3 flex flex-row lg:flex-col items-center gap-3 lg:sticky lg:top-0">
                <div className="w-24 sm:w-28 lg:w-44 aspect-[9/16] shrink-0">
                  <PlayerCharacterSprite
                    appearance={appearance}
                    top={hoveredClothingItem?.slot === 'top' ? hoveredClothingItem : combo.top}
                    bottom={hoveredClothingItem?.slot === 'bottom' ? hoveredClothingItem : combo.bottom}
                    shoes={hoveredClothingItem?.slot === 'shoes' ? hoveredClothingItem : combo.shoes}
                    watch={equippedWatch}
                    balaclavaId={equippedGear.balaclavaId}
                    glovesId={equippedGear.glovesId}
                    energy={save.energy}
                    happiness={moodInfo.value}
                    isSyntheticEuphoria={moodInfo.isSyntheticEuphoria}
                    variant="full"
                    className="w-full h-full"
                  />
                </div>
                <div className="min-w-0 flex-1 lg:w-full space-y-1 text-left lg:text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                    {hoveredClothingItem ? 'Przymierzalnia (Podgląd)' : 'Twój aktualny strój'}
                  </p>
                  <p className="text-xs font-bold text-white truncate">
                    {(hoveredClothingItem?.slot === 'top' ? hoveredClothingItem : combo.top).shortName}
                  </p>
                  <p className="text-[11px] text-slate-300 truncate">
                    {(hoveredClothingItem?.slot === 'bottom' ? hoveredClothingItem : combo.bottom).shortName} ·{' '}
                    {(hoveredClothingItem?.slot === 'shoes' ? hoveredClothingItem : combo.shoes).shortName}
                  </p>
                  <p className="text-[10px] text-slate-300/90">
                    {moodInfo.emoji} {moodInfo.displayLabel} · ⚡ {Math.round(save.energy)}%
                  </p>
                </div>
              </div>

              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3.5 w-full">
                {clothingItemsForTab.map((item) => {
                  const ownedList =
                    item.slot === 'top'
                      ? wardrobe.ownedTopIds
                      : item.slot === 'bottom'
                        ? wardrobe.ownedBottomIds
                        : wardrobe.ownedShoeIds;
                  const equippedId =
                    item.slot === 'top'
                      ? wardrobe.equippedTopId
                      : item.slot === 'bottom'
                        ? wardrobe.equippedBottomId
                        : wardrobe.equippedShoeId;
                  const owned = ownedList.includes(item.id);
                  const equipped = equippedId === item.id;
                  const tierMeta = MODULAR_CLOTHING_TIER_META[item.tier];

                  const statParts: string[] = [];
                  if (item.prestigeBonus > 0) statParts.push(`+${item.prestigeBonus} prestiżu`);
                  if (item.jobInterviewBonus > 0)
                    statParts.push(`+${Math.round(item.jobInterviewBonus * 100)}% etat`);
                  if (item.courtBonus > 0) statParts.push(`+${Math.round(item.courtBonus * 100)}% sąd`);
                  if (item.nightStealthBonus > 0)
                    statParts.push(`-${Math.round(item.nightStealthBonus * 100)}% wykrycie nocą`);

                  return (
                    <div
                      key={item.id}
                      onMouseEnter={() => setHoveredClothingItem(item)}
                      onMouseLeave={() => setHoveredClothingItem((cur) => (cur?.id === item.id ? null : cur))}
                      className={`flex flex-col justify-between rounded-xl border p-3.5 transition ${
                        equipped
                          ? 'border-emerald-400/60 bg-emerald-950/20'
                          : owned
                            ? 'border-sky-500/35 bg-slate-950/80'
                            : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-6 h-6 rounded-lg border border-white/20 flex items-center justify-center text-sm shadow-inner"
                              style={{ backgroundColor: item.primaryHex }}
                            >
                              {item.icon}
                            </span>
                            <span className={`text-[11px] font-bold ${tierMeta.accentClass}`}>
                              {item.conditionLabel} · {tierMeta.shortLabel}
                            </span>
                          </div>
                          <span className="font-mono tabular-nums text-sm font-black text-white">
                            {formatPLN(item.price)}
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-400">
                          {item.brand} · {item.styleTag}
                        </div>
                        <h3 className="text-sm font-bold text-white leading-snug">{item.name}</h3>
                        <p className="text-[11px] text-slate-400 leading-relaxed">{item.description}</p>
                        {statParts.length > 0 && (
                          <p className="text-[11px] font-semibold text-emerald-300">
                            {statParts.join(' · ')}
                          </p>
                        )}
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-500">
                          {item.slot === 'top' ? 'Góra' : item.slot === 'bottom' ? 'Spodnie' : 'Buty'}
                        </span>
                        {equipped ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                            <Check className="w-3.5 h-3.5" /> Założono
                          </span>
                        ) : owned ? (
                          <button
                            type="button"
                            onClick={() => handleEquip(item.id)}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-slate-100 text-xs font-bold cursor-pointer whitespace-nowrap transition"
                          >
                            Załóż
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleBuy('clothing', item.id)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
                          >
                            Kup i załóż
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {clothingItemsForTab.length === 0 && (
                  <div className="col-span-full py-10 text-center text-sm text-slate-400">
                    Brak ubrań spełniających wybrane filtry. Zmień półkę cenową lub wyczyść wyszukiwanie.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
