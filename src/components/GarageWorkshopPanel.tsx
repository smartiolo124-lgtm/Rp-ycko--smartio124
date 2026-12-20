import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Car,
  CheckCircle2,
  Clock,
  Gauge,
  Hammer,
  KeyRound,
  Lock,
  Package,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Trash2,
  Truck,
  Wrench,
  Zap,
} from 'lucide-react';
import garageHeroImg from '../assets/images/modern_auto_garage_1797808147618.jpg';
import { Car2DThumbnail } from './Car2DViewer';
import { OwnedCar } from '../game/cars';
import { formatPLN, formatShortDatePL } from '../game/catalog';
import { SaveGame } from '../game/types';
import {
  buyGarageProperty,
  buyOrUpgradeWorkshopEquipment,
  checkPartCompatibility,
  driveOutCarFromGarage,
  ensureGarageWorkshopState,
  EquipmentId,
  EquipmentQualityTier,
  expandGarageBays,
  GARAGE_TEMPLATES,
  getCarsParkedInGarage,
  getMissingEquipmentForPart,
  getTotalGarageBays,
  installTuningPartOnCar,
  orderTuningPart,
  OwnedGarageRecord,
  parkCarInGarage,
  rentGarageProperty,
  sellOrReleaseGarage,
  TUNING_PARTS_CATALOG,
  TuningCategory,
  TuningPartId,
  TuningPartSpec,
  WORKSHOP_EQUIPMENT_CATALOG,
} from '../game/garageWorkshopSystem';

interface GarageWorkshopPanelProps {
  save: SaveGame;
  onUpdateSave: (updater: (prev: SaveGame) => SaveGame) => void;
  onManageCar: (carId: string) => void;
}

type WorkshopTab = 'vehicles' | 'properties' | 'equipment' | 'tuning' | 'parts_shop';

const TIRE_TYPE_LABELS: Record<string, string> = {
  summer_sport: 'Letnie sportowe',
  winter: 'Zimowe',
  allseason: 'Całoroczne',
  semi_slick: 'Semi-slick / Tor',
};

const CATEGORY_LABELS: Record<TuningCategory, string> = {
  engine: 'Silnik i osiągi',
  wheels_suspension: 'Koła i zawieszenie',
  visual: 'Wygląd i aero',
};

export const GarageWorkshopPanel: React.FC<GarageWorkshopPanelProps> = ({
  save,
  onUpdateSave,
  onManageCar,
}) => {
  const [activeTab, setActiveTab] = useState<WorkshopTab>('vehicles');
  const [selectedCarId, setSelectedCarId] = useState<string>(
    save.selectedCarId || save.ownedCars?.[0]?.id || ''
  );
  const [categoryFilter, setCategoryFilter] = useState<'all' | TuningCategory>('all');
  const [shopSearch, setShopSearch] = useState('');
  const [shopSort, setShopSort] = useState<'price_asc' | 'price_desc' | 'hp_desc'>('price_asc');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const wsState = useMemo(() => ensureGarageWorkshopState(save), [save]);
  const [activeGarageIdState, setActiveGarageIdState] = useState<string>(
    wsState.activeGarageId || wsState.garages[0]?.id || ''
  );

  const activeGarage: OwnedGarageRecord | null = useMemo(() => {
    return (
      wsState.garages.find((g) => g.id === activeGarageIdState) ??
      wsState.garages.find((g) => g.id === wsState.activeGarageId) ??
      wsState.garages[0] ??
      null
    );
  }, [wsState, activeGarageIdState]);

  const usableCars = useMemo(
    () =>
      (save.ownedCars || []).filter(
        (c) => !c.confiscatedByPolice && c.vehicleStatus !== 'skradziony'
      ),
    [save.ownedCars]
  );

  const selectedCar: OwnedCar | null = useMemo(() => {
    return usableCars.find((c) => c.id === selectedCarId) ?? usableCars[0] ?? null;
  }, [usableCars, selectedCarId]);

  const bankBalance = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const totalBays = getTotalGarageBays(save);
  const parkedInActive = activeGarage ? getCarsParkedInGarage(save, activeGarage.id) : [];
  const totalParked = usableCars.filter((c) => Boolean(c.parkedInGarageId)).length;
  const ownedEquipmentCount = activeGarage ? Object.keys(activeGarage.equipment || {}).length : 0;

  const showResult = (ok: boolean, message: string) => {
    setFeedback({ ok, text: message });
  };

  const applyAction = (
    fn: (prev: SaveGame) => { nextState: SaveGame; ok: boolean; message: string },
    onSuccessGarageId?: (next: SaveGame) => string | undefined
  ) => {
    let outcome: { ok: boolean; message: string } | null = null;
    onUpdateSave((prev) => {
      const res = fn(prev);
      outcome = { ok: res.ok, message: res.message };
      if (res.ok && onSuccessGarageId) {
        const gid = onSuccessGarageId(res.nextState);
        if (gid) setActiveGarageIdState(gid);
      }
      return res.ok ? res.nextState : prev;
    });
    if (outcome) {
      showResult((outcome as { ok: boolean; message: string }).ok, (outcome as { ok: boolean; message: string }).message);
    }
  };

  const selectGarage = (garageId: string) => {
    setActiveGarageIdState(garageId);
    onUpdateSave((prev) => {
      const cur = ensureGarageWorkshopState(prev);
      return { ...prev, garageWorkshop: { ...cur, activeGarageId: garageId } };
    });
  };

  const inventoryCounts = useMemo(() => {
    const map = new Map<TuningPartId, number>();
    for (const pid of wsState.ownedPartsInventory || []) {
      map.set(pid, (map.get(pid) ?? 0) + 1);
    }
    return map;
  }, [wsState.ownedPartsInventory]);

  const filteredTuningParts = useMemo(() => {
    const q = shopSearch.trim().toLowerCase();
    const list = TUNING_PARTS_CATALOG.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.manufacturer.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (shopSort === 'price_desc') return b.pricePln - a.pricePln;
      if (shopSort === 'hp_desc') return (b.hpPct ?? 0) * 100 + (b.hpAdd ?? 0) - ((a.hpPct ?? 0) * 100 + (a.hpAdd ?? 0));
      return a.pricePln - b.pricePln;
    });
  }, [categoryFilter, shopSearch, shopSort]);

  const getEqShortName = (eqId: EquipmentId) =>
    WORKSHOP_EQUIPMENT_CATALOG.find((e) => e.id === eqId)?.shortName ?? eqId;

  const renderPartStatChips = (part: TuningPartSpec) => {
    const chips: Array<{ label: string; cls: string }> = [];
    if (part.hpPct) chips.push({ label: `+${Math.round(part.hpPct * 100)}% KM`, cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' });
    if (part.hpAdd) chips.push({ label: `+${part.hpAdd} KM`, cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' });
    if (part.torquePct) chips.push({ label: `+${Math.round(part.torquePct * 100)}% Nm`, cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30' });
    if (part.gripDelta) {
      const sign = part.gripDelta > 0 ? '+' : '';
      chips.push({
        label: `Przyczepność ${sign}${Math.round(part.gripDelta * 100)}%`,
        cls: part.gripDelta >= 0 ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
      });
    }
    if (part.suspensionBonus) chips.push({ label: `Prowadzenie +${Math.round(part.suspensionBonus * 100)}%`, cls: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30' });
    if (part.vmaxUnlock) chips.push({ label: 'V-max bez blokady', cls: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30' });
    if (part.topSpeedBonusKmh) chips.push({ label: `+${part.topSpeedBonusKmh} km/h`, cls: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30' });
    if (part.rideHeightMm) chips.push({ label: `${part.rideHeightMm > 0 ? '+' : ''}${part.rideHeightMm} mm`, cls: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30' });
    if (part.wheelSizeInch) chips.push({ label: `${part.wheelSizeInch}" felga`, cls: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30' });
    if (part.fuelMultDelta) {
      const pct = Math.round(part.fuelMultDelta * 100);
      chips.push({
        label: `Spalanie ${pct > 0 ? '+' : ''}${pct}%`,
        cls: pct > 0 ? 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
      });
    }
    if (part.reliabilityRiskDelta) {
      chips.push({
        label: `Ryzyko awarii +${part.reliabilityRiskDelta}%`,
        cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
      });
    }
    return chips;
  };

  return (
    <div className="space-y-4 w-full max-w-full overflow-x-hidden">
      {/* HERO GARAGE BACKDROP CARD */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700/80 shadow-lg bg-slate-950">
        <img
          src={garageHeroImg}
          alt="Nowoczesny garaż i warsztat samochodowy"
          className="w-full h-44 sm:h-52 object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/65 to-slate-950/25" />

        <div className="absolute inset-0 p-4 sm:p-5 flex flex-col justify-between text-white">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/90 px-2.5 py-1 text-[11px] font-bold tracking-wide shadow">
                <ShieldCheck className="w-3.5 h-3.5" />
                0% RYZYKA KRADZIEŻY W GARAŻU
              </span>
              {activeGarage && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900/80 border border-white/15 px-2.5 py-1 text-[11px] font-semibold">
                  {activeGarage.ownership === 'parents'
                    ? 'Dom rodziców'
                    : activeGarage.ownership === 'rented'
                    ? `Wynajem • ${formatPLN(activeGarage.monthlyRentPln)}/mies.`
                    : 'Własność'}
                </span>
              )}
            </div>
            <div className="rounded-xl bg-slate-950/85 border border-white/15 px-3 py-1.5 text-right backdrop-blur-sm">
              <div className="text-[10px] uppercase tracking-wider text-slate-300">Konto bankowe</div>
              <div className="font-mono text-sm sm:text-base font-bold text-emerald-400">
                {formatPLN(bankBalance)}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="font-display text-lg sm:text-2xl font-extrabold leading-tight drop-shadow">
              {activeGarage ? activeGarage.name : 'Brak przypisanego garażu'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>{activeGarage ? activeGarage.location : 'Kup lub wynajmij pierwszy garaż'}</span>
              <span className="opacity-60">•</span>
              <span>
                Stanowiska: <strong className="text-white">{parkedInActive.length}/{activeGarage?.bays ?? 0}</strong>{' '}
                (łącznie {totalParked}/{totalBays})
              </span>
              <span className="opacity-60">•</span>
              <span>
                Sprzęt: <strong className="text-white">{ownedEquipmentCount}/14</strong>
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* GARAGE SWITCHER (when owning multiple) */}
      {wsState.garages.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {wsState.garages.map((g) => {
            const count = getCarsParkedInGarage(save, g.id).length;
            const isSel = activeGarage?.id === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => selectGarage(g.id)}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs transition cursor-pointer flex items-center gap-2 ${
                  isSel
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-100 font-bold shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Building2 className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <div className="truncate max-w-[180px]">{g.name}</div>
                  <div className="text-[10px] opacity-75">
                    {count}/{g.bays} stanowisk • {Object.keys(g.equipment).length}/14 narzędzi
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* FEEDBACK TOAST */}
      {feedback && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm flex items-start justify-between gap-2 ${
            feedback.ok
              ? 'border-emerald-300 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
              : 'border-rose-300 dark:border-rose-700/60 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
          }`}
        >
          <div className="flex items-start gap-2">
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs opacity-70 hover:opacity-100 px-1.5 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* MAIN SUB-TABS (Android touch-friendly >=44px) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {(
          [
            { id: 'vehicles', label: 'Pojazdy w garażu', icon: Car, badge: `${totalParked}/${totalBays}` },
            { id: 'properties', label: 'Nieruchomości', icon: Building2, badge: `${wsState.garages.length}` },
            { id: 'equipment', label: 'Wyposażenie', icon: Hammer, badge: `${ownedEquipmentCount}/14` },
            { id: 'tuning', label: 'Tuning i montaż', icon: Wrench, badge: `${wsState.ownedPartsInventory.length}` },
            { id: 'parts_shop', label: 'Sklep z częściami', icon: ShoppingCart, badge: wsState.pendingPartOrders.length ? `🚚${wsState.pendingPartOrders.length}` : undefined },
          ] as Array<{ id: WorkshopTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[46px] px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                active
                  ? 'border-sky-600 bg-sky-600 text-white shadow-sm'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
              {tab.badge && (
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: VEHICLES & SAFE STORAGE */}
      {activeTab === 'vehicles' && (
        <div className="space-y-4">
          {/* Quick Actions Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Pojazdy zaparkowane w garażu mają <strong>0% ryzyka kradzieży</strong>, zapisują się na stałe i{' '}
              <strong>nie pojawiają się na ulicy ani w ruchu drogowym</strong>.
            </div>
            <div className="flex flex-wrap gap-2">
              {activeGarage && activeGarage.bays < activeGarage.maxBays && (
                <button
                  type="button"
                  onClick={() => applyAction((prev) => expandGarageBays(prev, activeGarage.id))}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs px-3 py-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Rozbuduj +1 stanowisko ({formatPLN(activeGarage.bayExpansionCostPln)})
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('tuning')}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs px-3 py-2 cursor-pointer"
              >
                <Wrench className="w-4 h-4" />
                Tuninguj
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('parts_shop')}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3 py-2 cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                Sklep z częściami
              </button>
            </div>
          </div>

          {usableCars.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Nie posiadasz jeszcze żadnego pojazdu. Kup auto w salonie lub na OLX, aby zaparkować je w garażu.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {usableCars.map((car) => {
                const parkedGarage = car.parkedInGarageId
                  ? wsState.garages.find((g) => g.id === car.parkedInGarageId) ?? null
                  : null;
                const tuning = car.garageTuning;
                const installedCount = tuning?.installedPartIds?.length ?? 0;

                return (
                  <div
                    key={car.id}
                    className={`rounded-2xl border overflow-hidden bg-white dark:bg-slate-900 shadow-sm flex flex-col ${
                      parkedGarage
                        ? 'border-emerald-300 dark:border-emerald-700/70'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {/* Preview */}
                    <div className="relative h-36 bg-slate-100 dark:bg-slate-950">
                      <Car2DThumbnail config={car.config} className="w-full h-full" />
                      <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                        {parkedGarage ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white px-2 py-1 text-[10px] font-bold shadow">
                            <ShieldCheck className="w-3 h-3" />
                            W GARAŻU • 0% RYZYKA
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500 text-slate-950 px-2 py-1 text-[10px] font-bold shadow">
                            <KeyRound className="w-3 h-3" />
                            NA ZEWNĄTRZ / GOTOWY DO JAZDY
                          </span>
                        )}
                      </div>
                      <div className="absolute bottom-2 right-2 rounded-md bg-slate-950/80 text-white px-2 py-0.5 font-mono text-[10px] font-bold">
                        {car.plateNumber}
                      </div>
                    </div>

                    {/* Details */}
                    <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                              {car.config.brand} {car.config.modelName}
                            </h3>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {car.year} • {car.config.fuelType || 'Benzyna'} •{' '}
                              {parkedGarage ? `Lokalizacja: ${parkedGarage.name}` : 'Na ulicy / podjazd'}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-bold font-mono text-slate-900 dark:text-white">
                              {car.config.hp} KM
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {car.config.torqueNm ?? '—'} Nm
                            </div>
                          </div>
                        </div>

                        {/* Installed Tuning Summary */}
                        <div className="flex flex-wrap gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-300">
                            <Settings className="w-3 h-3" />
                            Tuning: {installedCount} cz.
                          </span>
                          {tuning && tuning.totalHpBonus > 0 && (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                              +{tuning.totalHpBonus} KM
                            </span>
                          )}
                          {tuning && tuning.gripBonus > 0 && (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                              Przyczepność +{Math.round(tuning.gripBonus * 100)}%
                            </span>
                          )}
                          {tuning?.tireType && (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-sky-500/15 border border-sky-500/30 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                              {TIRE_TYPE_LABELS[tuning.tireType] ?? tuning.tireType}
                            </span>
                          )}
                          {tuning?.vmaxUnlocked && (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-violet-500/15 border border-violet-500/30 px-2 py-0.5 text-[10px] font-bold text-violet-700 dark:text-violet-300">
                              V-max odblok.
                            </span>
                          )}
                          {tuning && tuning.reliabilityRiskPct > 0 && (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                              Awaryjność +{tuning.reliabilityRiskPct}%
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Required Primary Action Buttons */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {parkedGarage ? (
                          <button
                            type="button"
                            onClick={() => applyAction((prev) => driveOutCarFromGarage(prev, car.id))}
                            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs px-3 py-2 cursor-pointer"
                          >
                            <ArrowRight className="w-4 h-4" />
                            WYPROWADŹ
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!activeGarage}
                            onClick={() =>
                              activeGarage &&
                              applyAction((prev) => parkCarInGarage(prev, car.id, activeGarage.id))
                            }
                            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs px-3 py-2 cursor-pointer"
                          >
                            <ShieldCheck className="w-4 h-4" />
                            ZAPARKUJ
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onManageCar(car.id)}
                          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-extrabold text-xs px-3 py-2 cursor-pointer"
                        >
                          <Settings className="w-4 h-4" />
                          ZARZĄDZAJ POJAZDEM
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: GARAGE PROPERTIES (OWN, RENT, SELL, EXPAND) */}
      {activeTab === 'properties' && (
        <div className="space-y-5">
          {/* Active / Owned Garages */}
          <div className="space-y-2.5">
            <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
              Twoje garaże ({wsState.garages.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {wsState.garages.map((g) => {
                const parked = getCarsParkedInGarage(save, g.id);
                return (
                  <div
                    key={g.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                          {g.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {g.location} •{' '}
                          {g.ownership === 'parents'
                            ? 'Garaż rodziców (bezpłatny)'
                            : g.ownership === 'rented'
                            ? `Najem: ${formatPLN(g.monthlyRentPln)}/mies.`
                            : `Własność (zakup: ${formatPLN(g.purchasePricePln)})`}
                        </div>
                      </div>
                      <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-1 text-xs font-bold text-slate-800 dark:text-slate-200 shrink-0">
                        {parked.length}/{g.bays} stanowisk
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-600 dark:text-slate-300">
                      Wyposażenie: <strong>{Object.keys(g.equipment).length}/14</strong> • Max pojemność:{' '}
                      <strong>{g.maxBays}</strong> stanowisk
                      {g.ownership === 'rented' && g.nextRentDueDate && (
                        <> • Następny czynsz: {formatShortDatePL(g.nextRentDueDate)}</>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {g.bays < g.maxBays && (
                        <button
                          type="button"
                          onClick={() => applyAction((prev) => expandGarageBays(prev, g.id))}
                          className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs px-3 py-2 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          +1 stanowisko ({formatPLN(g.bayExpansionCostPln)})
                        </button>
                      )}
                      {g.ownership !== 'parents' && (
                        <button
                          type="button"
                          onClick={() => applyAction((prev) => sellOrReleaseGarage(prev, g.id))}
                          className="min-h-[44px] inline-flex items-center justify-center gap-1 rounded-xl border border-rose-300 dark:border-rose-700/70 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-bold text-xs px-3 py-2 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                          {g.ownership === 'owned' ? 'Sprzedaj (85%)' : 'Zakończ najem'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Buy / Rent Marketplace */}
          <div className="space-y-2.5">
            <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
              Rynek garaży — Kup lub wynajmij
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {GARAGE_TEMPLATES.map((tpl) => {
                const starterEq = Object.keys(tpl.starterEquipment || {});
                return (
                  <div
                    key={tpl.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                            {tpl.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {tpl.location} • {tpl.standardLabel}
                          </div>
                        </div>
                        <span className="rounded-lg bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30 px-2 py-1 text-[11px] font-bold shrink-0">
                          {tpl.baseBays}–{tpl.maxBays} aut
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{tpl.description}</p>
                      {starterEq.length > 0 && (
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">
                          W cenie: {starterEq.map((e) => getEqShortName(e as EquipmentId)).join(', ')}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          applyAction(
                            (prev) => buyGarageProperty(prev, tpl.id),
                            (next) => ensureGarageWorkshopState(next).activeGarageId ?? undefined
                          )
                        }
                        className="min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-2.5 py-2 cursor-pointer"
                      >
                        Kup • {formatPLN(tpl.buyPricePln)}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          applyAction(
                            (prev) => rentGarageProperty(prev, tpl.id),
                            (next) => ensureGarageWorkshopState(next).activeGarageId ?? undefined
                          )
                        }
                        className="min-h-[44px] rounded-xl border border-sky-500 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40 font-bold text-xs px-2.5 py-2 cursor-pointer"
                      >
                        Wynajmij • {formatPLN(tpl.monthlyRentPln)}/m
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: 14 WORKSHOP EQUIPMENT ITEMS */}
      {activeTab === 'equipment' && (
        <div className="space-y-3">
          {!activeGarage ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 p-4 text-xs text-amber-900 dark:text-amber-200">
              Najpierw wybierz, kup lub wynajmij garaż, aby dokupywać wyposażenie warsztatowe.
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 text-xs text-slate-600 dark:text-slate-300">
                Wyposażasz: <strong className="text-slate-900 dark:text-white">{activeGarage.name}</strong> (
                {activeGarage.bays} stanowisk). Niektóre sprzęty wymagają większego garażu. Posiadanie narzędzi
                pozwala wykonywać <strong>samodzielny tuning za 0 zł robocizny</strong>!
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {WORKSHOP_EQUIPMENT_CATALOG.map((eq) => {
                  const curTier = activeGarage.equipment[eq.id] ?? 0;
                  const tooSmall = activeGarage.bays < eq.minBaysRequired;
                  return (
                    <div
                      key={eq.id}
                      className={`rounded-2xl border p-4 space-y-2.5 bg-white dark:bg-slate-900 ${
                        curTier > 0
                          ? 'border-emerald-300 dark:border-emerald-700/60'
                          : tooSmall
                          ? 'border-amber-200 dark:border-amber-800/60 opacity-90'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                            {eq.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {eq.benefitSummary}
                          </div>
                        </div>
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                            curTier > 0
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : tooSmall
                              ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {curTier > 0
                            ? `Poziom ${curTier}/3`
                            : tooSmall
                            ? `Min. ${eq.minBaysRequired} stan.`
                            : 'Brak'}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300">{eq.description}</p>

                      <div className="grid grid-cols-3 gap-1.5">
                        {([1, 2, 3] as EquipmentQualityTier[]).map((tier) => {
                          const owned = curTier >= tier;
                          const upgradeCost =
                            eq.tierPrices[tier] -
                            (curTier > 0 && curTier < tier
                              ? Math.round(eq.tierPrices[curTier as EquipmentQualityTier] * 0.45)
                              : 0);
                          return (
                            <button
                              key={tier}
                              type="button"
                              disabled={owned || tooSmall}
                              onClick={() =>
                                applyAction((prev) =>
                                  buyOrUpgradeWorkshopEquipment(prev, activeGarage.id, eq.id, tier)
                                )
                              }
                              className={`min-h-[44px] rounded-xl border px-1.5 py-1.5 text-center transition ${
                                owned
                                  ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold'
                                  : tooSmall
                                  ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/50 text-slate-400 text-[10px] cursor-not-allowed'
                                  : 'border-sky-300 dark:border-sky-700 bg-sky-50/70 dark:bg-sky-950/30 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-sky-900 dark:text-sky-100 text-[10px] font-bold cursor-pointer'
                              }`}
                            >
                              <div className="truncate">{eq.tierLabels[tier]}</div>
                              <div className="font-mono mt-0.5">
                                {owned ? '✓ Posiadasz' : formatPLN(upgradeCost)}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 4: TUNING & DIY vs WORKSHOP INSTALL */}
      {activeTab === 'tuning' && (
        <div className="space-y-4">
          {usableCars.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500">
              Brak pojazdów do tuningu.
            </div>
          ) : (
            <>
              {/* Vehicle Picker */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Wybierz pojazd do tuningu i sprawdzenia kompatybilności:
                </div>
                <div className="flex flex-wrap gap-2">
                  {usableCars.map((c) => {
                    const active = selectedCar?.id === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedCarId(c.id)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer flex items-center gap-2 ${
                          active
                            ? 'border-sky-600 bg-sky-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <Car className="w-4 h-4" />
                        <span>
                          {c.config.brand} {c.config.modelName} ({c.config.hp} KM)
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Owned Parts Inventory */}
              <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/25 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                    <Package className="w-4 h-4" />
                    Magazyn posiadanych części ({wsState.ownedPartsInventory.length})
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('parts_shop')}
                    className="text-xs font-bold text-emerald-700 dark:text-emerald-300 underline cursor-pointer"
                  >
                    + Kup części w sklepie
                  </button>
                </div>
                {wsState.ownedPartsInventory.length === 0 ? (
                  <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80">
                    Brak wolnych części w magazynie. Przejdź do zakładki „Sklep z częściami”, aby kupić chip, opony, wydech, zawieszenie lub body kit.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from(inventoryCounts.entries()).map(([pid, count]) => {
                      const p = TUNING_PARTS_CATALOG.find((x) => x.id === pid);
                      return (
                        <span
                          key={pid}
                          className="rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 px-2.5 py-1 text-[11px] font-bold text-slate-800 dark:text-slate-100"
                        >
                          {p?.name ?? pid} ×{count}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Category Filter */}
              <div className="flex flex-wrap gap-2">
                {(['all', 'engine', 'wheels_suspension', 'visual'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`min-h-[42px] px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                      categoryFilter === cat
                        ? 'border-sky-600 bg-sky-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {cat === 'all' ? 'Wszystkie kategorie' : CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>

              {/* Parts Install List */}
              {selectedCar && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredTuningParts.map((part) => {
                    const ownedCount = inventoryCounts.get(part.id) ?? 0;
                    const installed = Boolean(selectedCar.garageTuning?.installedPartIds?.includes(part.id));
                    const compat = checkPartCompatibility(part, selectedCar);
                    const missingEq = getMissingEquipmentForPart(part, activeGarage);
                    const canDiy = ownedCount > 0 && compat.compatible && missingEq.length === 0;
                    const canWorkshop = ownedCount > 0 && compat.compatible;

                    return (
                      <div
                        key={part.id}
                        className={`rounded-2xl border p-4 space-y-2.5 bg-white dark:bg-slate-900 ${
                          installed
                            ? 'border-emerald-400 dark:border-emerald-600'
                            : ownedCount > 0
                            ? 'border-sky-300 dark:border-sky-700'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                                {part.name}
                              </span>
                              <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                                {part.qualityClass}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {part.manufacturer} • {CATEGORY_LABELS[part.category]}
                            </div>
                          </div>
                          {installed ? (
                            <span className="rounded-lg bg-emerald-600 text-white px-2 py-0.5 text-[10px] font-bold shrink-0">
                              ✓ Zamontowane
                            </span>
                          ) : ownedCount > 0 ? (
                            <span className="rounded-lg bg-sky-600 text-white px-2 py-0.5 text-[10px] font-bold shrink-0">
                              W magazynie ×{ownedCount}
                            </span>
                          ) : (
                            <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300 shrink-0">
                              {formatPLN(part.pricePln)}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300">{part.description}</p>

                        <div className="flex flex-wrap gap-1.5">
                          {renderPartStatChips(part).map((c, idx) => (
                            <span
                              key={idx}
                              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${c.cls}`}
                            >
                              {c.label}
                            </span>
                          ))}
                        </div>

                        {!installed && !compat.compatible && (
                          <div className="rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-2.5 py-1.5 text-[11px] text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            <span>{compat.reason}</span>
                          </div>
                        )}

                        {!installed && compat.compatible && missingEq.length > 0 && (
                          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-2.5 py-1.5 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                            <span>
                              Brak narzędzi do DIY: <strong>{missingEq.map(getEqShortName).join(', ')}</strong>. Kup je w zakładce Wyposażenie lub wybierz montaż w warsztacie.
                            </span>
                          </div>
                        )}

                        {!installed && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                            {ownedCount > 0 ? (
                              <>
                                <button
                                  type="button"
                                  disabled={!canDiy}
                                  onClick={() =>
                                    applyAction((prev) =>
                                      installTuningPartOnCar(
                                        prev,
                                        activeGarage?.id ?? null,
                                        selectedCar.id,
                                        part.id,
                                        'diy'
                                      )
                                    )
                                  }
                                  className="min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold text-xs px-2.5 py-2 cursor-pointer disabled:cursor-not-allowed"
                                >
                                  Zamontuj sam (0 zł)
                                </button>
                                <button
                                  type="button"
                                  disabled={!canWorkshop}
                                  onClick={() =>
                                    applyAction((prev) =>
                                      installTuningPartOnCar(
                                        prev,
                                        activeGarage?.id ?? null,
                                        selectedCar.id,
                                        part.id,
                                        'workshop'
                                      )
                                    )
                                  }
                                  className="min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white font-bold text-xs px-2.5 py-2 cursor-pointer"
                                >
                                  Warsztat (+{formatPLN(part.workshopLaborPln)})
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => applyAction((prev) => orderTuningPart(prev, part.id, true))}
                                className="sm:col-span-2 min-h-[44px] rounded-xl border border-sky-500 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40 font-bold text-xs px-3 py-2 cursor-pointer flex items-center justify-center gap-1.5"
                              >
                                <Zap className="w-4 h-4" />
                                Kup od ręki ({formatPLN(part.pricePln + (part.deliveryDays > 0 ? 450 : 0))})
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 5: DEDICATED PARTS STORE */}
      {activeTab === 'parts_shop' && (
        <div className="space-y-4">
          {/* Pending Orders / Deliveries */}
          {wsState.pendingPartOrders.length > 0 && (
            <div className="rounded-2xl border border-sky-300 dark:border-sky-700/70 bg-sky-50 dark:bg-sky-950/35 p-3.5 space-y-2">
              <div className="text-xs font-extrabold text-sky-900 dark:text-sky-200 flex items-center gap-1.5">
                <Truck className="w-4 h-4" />
                Zamówienia w drodze ({wsState.pendingPartOrders.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {wsState.pendingPartOrders.map((ord) => {
                  const p = TUNING_PARTS_CATALOG.find((x) => x.id === ord.partId);
                  return (
                    <div
                      key={ord.id}
                      className="rounded-xl bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate">
                          {p?.name ?? ord.partId}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {p?.manufacturer} • {formatPLN(ord.paidPln)}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/15 text-sky-700 dark:text-sky-300 px-2 py-0.5 text-[10px] font-bold shrink-0">
                        <Clock className="w-3 h-3" />
                        {formatShortDatePL(ord.deliverOnDate)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Filters & Search */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="relative sm:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={shopSearch}
                  onChange={(e) => setShopSearch(e.target.value)}
                  placeholder="Szukaj części, producenta (np. Brembo, Michelin, Akrapovic)..."
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-9 pr-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <select
                value={shopSort}
                onChange={(e) => setShopSort(e.target.value as 'price_asc' | 'price_desc' | 'hp_desc')}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs font-semibold text-slate-900 dark:text-white"
              >
                <option value="price_asc">Cena: rosnąco</option>
                <option value="price_desc">Cena: malejąco</option>
                <option value="hp_desc">Największy przyrost mocy</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              {(['all', 'engine', 'wheels_suspension', 'visual'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    categoryFilter === cat
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {cat === 'all' ? `Wszystkie (${TUNING_PARTS_CATALOG.length})` : CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
          </div>

          {/* Store Product Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredTuningParts.map((part) => {
              const ownedQty = inventoryCounts.get(part.id) ?? 0;
              return (
                <div
                  key={part.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                            {part.name}
                          </span>
                          <span className="rounded-md bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 px-1.5 py-0.5 text-[10px] font-bold">
                            {part.qualityClass}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Producent: <strong>{part.manufacturer}</strong> • {CATEGORY_LABELS[part.category]}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
                          {formatPLN(part.pricePln)}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {part.deliveryDays === 0 ? 'Od ręki' : `Dostawa: ${part.deliveryDays} dn.`}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300">{part.description}</p>

                    <div className="flex flex-wrap gap-1.5">
                      {renderPartStatChips(part).map((c, idx) => (
                        <span
                          key={idx}
                          className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${c.cls}`}
                        >
                          {c.label}
                        </span>
                      ))}
                    </div>

                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-3 gap-y-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Gauge className="w-3 h-3" />
                        Narzędzia DIY: {part.requiredEquipment.map(getEqShortName).join(', ')}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        Robocizna w warsztacie: {formatPLN(part.workshopLaborPln)}
                      </span>
                      {ownedQty > 0 && (
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                          Masz w magazynie: ×{ownedQty}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className={`grid gap-2 ${part.deliveryDays > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    <button
                      type="button"
                      onClick={() => applyAction((prev) => orderTuningPart(prev, part.id, false))}
                      className="min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3 py-2 cursor-pointer"
                    >
                      {part.deliveryDays === 0 ? 'Kup od ręki' : `Zamów (${part.deliveryDays} dn.)`}
                    </button>
                    {part.deliveryDays > 0 && (
                      <button
                        type="button"
                        onClick={() => applyAction((prev) => orderTuningPart(prev, part.id, true))}
                        className="min-h-[44px] rounded-xl border border-amber-500 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 font-bold text-xs px-2.5 py-2 cursor-pointer flex items-center justify-center gap-1"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        Express (+450 zł)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
