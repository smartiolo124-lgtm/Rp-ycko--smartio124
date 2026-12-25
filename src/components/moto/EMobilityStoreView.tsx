import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BatteryCharging,
  CheckCircle2,
  CreditCard,
  Filter,
  Landmark,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Tag,
  Trash2,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import { calculateMonthlyInstallment, formatPLN, getExactAge } from '../../game/catalog';
import { askParentsToBuyItem } from '../../game/engine';
import {
  computeMotoConfigSpecs,
  getMotoModelsByStore,
  MOTO_ACCESSORIES_CATALOG,
  MotoCatalogModel,
} from '../../game/motoCatalog';
import {
  addMotoToCart,
  cancelMotoOrder,
  checkoutMotoOrder,
  getMotoModelStock,
  removeMotoFromCart,
  updateMotoCartQty,
} from '../../game/motoEngine';
import type { MotoDeliveryMethod, MotoPaymentMethod, SaveGame } from '../../game/types';
import { MotoVehicleVisual } from './MotoVehicleVisual';
import { VehicleConfiguratorModal } from './VehicleConfiguratorModal';

interface EMobilityStoreViewProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
}

type ETab = 'catalog' | 'promos' | 'accessories' | 'cart' | 'orders';
type ECategoryFilter = 'all' | 'escooter' | 'electric_cross';
type ESort = 'default' | 'price_asc' | 'price_desc' | 'power_desc' | 'range_desc';

export const EMobilityStoreView: React.FC<EMobilityStoreViewProps> = ({ save, onUpdateSave }) => {
  const [activeTab, setActiveTab] = useState<ETab>('catalog');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<ECategoryFilter>('all');
  const [homologationOnly, setHomologationOnly] = useState(false);
  const [sortBy, setSortBy] = useState<ESort>('default');

  const [inspectedModel, setInspectedModel] = useState<MotoCatalogModel | null>(null);
  const [configModel, setConfigModel] = useState<MotoCatalogModel | null>(null);

  const [deliveryMethod, setDeliveryMethod] = useState<MotoDeliveryMethod>('standard');
  const [paymentMethod, setPaymentMethod] = useState<MotoPaymentMethod>('bank');
  const [installmentMonths, setInstallmentMonths] = useState<3 | 6 | 12 | 24>(12);
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);

  const isUnderage = useMemo(
    () => getExactAge(save.birthDate, save.currentDate).years < 18,
    [save.birthDate, save.currentDate]
  );

  const notify = (text: string, isError?: boolean) => {
    setToast({ text, isError });
  };

  const allModels = useMemo(() => getMotoModelsByStore('emobility'), []);
  const cartItems = useMemo(
    () => (save.motoCart || []).filter((c) => c.storeSource === 'emobility'),
    [save.motoCart]
  );
  const cartQtyCount = useMemo(
    () => cartItems.reduce((s, i) => s + i.quantity, 0),
    [cartItems]
  );
  const orders = useMemo(
    () => (save.motoOrders || []).filter((o) => o.storeSource === 'emobility'),
    [save.motoOrders]
  );
  const accessories = useMemo(
    () => MOTO_ACCESSORIES_CATALOG.filter((a) => a.storeScope === 'both' || a.storeScope === 'emobility'),
    []
  );

  const filteredModels = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = allModels.filter((m) => {
      if (activeTab === 'promos' && !m.promoPrice) return false;
      if (catFilter !== 'all' && m.category !== catFilter) return false;
      if (homologationOnly && !m.evSpecs?.hasHomologation) return false;
      if (q) {
        const hay = `${m.modelName} ${m.brand} ${m.categoryLabel} ${m.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      list = [...list].sort((a, b) => (a.promoPrice ?? a.basePrice) - (b.promoPrice ?? b.basePrice));
    } else if (sortBy === 'price_desc') {
      list = [...list].sort((a, b) => (b.promoPrice ?? b.basePrice) - (a.promoPrice ?? a.basePrice));
    } else if (sortBy === 'power_desc') {
      list = [...list].sort((a, b) => (b.evSpecs?.peakPowerW || 0) - (a.evSpecs?.peakPowerW || 0));
    } else if (sortBy === 'range_desc') {
      list = [...list].sort((a, b) => (b.evSpecs?.rangeKm || 0) - (a.evSpecs?.rangeKm || 0));
    }
    return list;
  }, [allModels, activeTab, catFilter, homologationOnly, search, sortBy]);

  const handleQuickAddToCart = (model: MotoCatalogModel) => {
    const build = computeMotoConfigSpecs(model);
    const next = addMotoToCart(save, {
      storeSource: 'emobility',
      kind: 'vehicle',
      modelId: model.id,
      title: `${model.modelName} (${build.year})`,
      subtitle: `${build.engineVariantLabel} · ${build.colorName}`,
      quantity: 1,
      unitPrice: build.totalPrice,
      configSnapshot: build,
    });
    onUpdateSave(next);
    notify(`Dodano ${model.modelName} do koszyka.`);
  };

  const handleAddAccessory = (accId: string) => {
    const acc = accessories.find((a) => a.id === accId);
    if (!acc) return;
    const price = acc.promoPrice ?? acc.price;
    const next = addMotoToCart(save, {
      storeSource: 'emobility',
      kind: 'accessory',
      accessoryId: acc.id,
      title: acc.name,
      subtitle: acc.category,
      quantity: 1,
      unitPrice: price,
    });
    onUpdateSave(next);
    notify(`Dodano akcesorium: ${acc.name}.`);
  };

  const handleAskParentsForVehicle = (model: MotoCatalogModel) => {
    const res = askParentsToBuyItem(save, {
      channel: 'emobility_vehicle',
      modelId: model.id,
    });
    if (res.nextState !== save) {
      onUpdateSave(res.nextState);
    }
    notify(res.message, !res.approved);
  };

  const handleAskParentsForAccessory = (accId: string) => {
    const res = askParentsToBuyItem(save, {
      channel: 'emobility_accessory',
      accessoryId: accId,
    });
    if (res.nextState !== save) {
      onUpdateSave(res.nextState);
    }
    notify(res.message, !res.approved);
  };

  const cartSubtotal = cartItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const deliveryFee = deliveryMethod === 'express' ? 39.99 : 19.99;
  const cartTotal = Math.round((cartSubtotal + (cartItems.length > 0 ? deliveryFee : 0)) * 100) / 100;

  const handleCheckout = () => {
    const res = checkoutMotoOrder(save, {
      storeSource: 'emobility',
      items: cartItems,
      deliveryMethod,
      paymentMethod,
      installmentMonths,
      clearStoreCart: true,
    });
    if (res.error) {
      notify(res.error, true);
      return;
    }
    onUpdateSave(res.nextState);
    notify(res.message || 'Zamówienie złożone!', false);
    setActiveTab('orders');
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 select-none">
      {/* Store Top Header */}
      <div className="bg-gradient-to-r from-slate-950 via-cyan-950/70 to-slate-950 border-b border-cyan-500/20 px-3 py-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <div className="w-6 h-6 rounded-lg bg-cyan-500 text-slate-950 flex items-center justify-center font-black shrink-0">
                <Zap className="w-4 h-4" />
              </div>
              <span className="text-sm font-black tracking-tight text-white">E-MOBILITY</span>
              <span className="text-[10px] font-semibold text-cyan-300 hidden sm:inline">
                emobility.pl
              </span>
            </div>
            <p className="text-[10px] text-slate-400 truncate mt-0.5">
              Hulajnogi elektryczne · Elektryczne motocykle i crossy EV
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('cart')}
            className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Koszyk</span>
            <span className="px-1.5 py-0.5 rounded-md bg-cyan-400 text-slate-950 text-[10px] font-black tabular-nums">
              {cartQtyCount}
            </span>
          </button>
        </div>

        {/* Nav Tabs */}
        <div className="flex gap-1 mt-2 overflow-x-auto pb-0.5">
          {(
            [
              { id: 'catalog', label: 'Katalog EV' },
              { id: 'promos', label: 'Promocje' },
              { id: 'accessories', label: 'Akcesoria' },
              { id: 'cart', label: `Koszyk (${cartQtyCount})` },
              { id: 'orders', label: `Zamówienia (${orders.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setInspectedModel(null);
                setActiveTab(t.id);
              }}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition ${
                activeTab === t.id
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback Toast */}
      {toast && (
        <div
          className={`mx-3 mt-2 px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 shrink-0 ${
            toast.isError
              ? 'bg-rose-950/80 border-rose-500/60 text-rose-200'
              : 'bg-emerald-950/80 border-emerald-500/60 text-emerald-200'
          }`}
        >
          <span className="flex items-center gap-1.5">
            {toast.isError ? <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> : <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
            {toast.text}
          </span>
          <button type="button" onClick={() => setToast(null)} className="text-slate-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {inspectedModel ? (
          /* Detailed Product Sheet with 9 EV tech specs */
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setInspectedModel(null)}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Wróć do sklepu
            </button>

            <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-900/90">
              <div className="h-52 bg-white">
                <MotoVehicleVisual
                  modelId={inspectedModel.id}
                  showAngles={true}
                  className="w-full h-full"
                />
              </div>
              <div className="p-3.5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                      {inspectedModel.categoryLabel}
                    </span>
                    <h3 className="text-base font-black text-white">{inspectedModel.modelName}</h3>
                  </div>
                  <div className="text-right tabular-nums">
                    {inspectedModel.promoPrice && (
                      <div className="text-[11px] line-through text-slate-500">
                        {formatPLN(inspectedModel.basePrice)}
                      </div>
                    )}
                    <div className="text-base font-black text-cyan-300">
                      {formatPLN(inspectedModel.promoPrice ?? inspectedModel.basePrice)}
                    </div>
                    <div className="text-[10px] text-emerald-400 font-semibold">
                      Dostępne: {getMotoModelStock(save, inspectedModel.id)} szt.
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{inspectedModel.description}</p>

                {inspectedModel.evSpecs && (
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 space-y-1.5 text-[11px]">
                    <div className="text-xs font-extrabold text-cyan-300 mb-1 flex items-center gap-1.5">
                      <BatteryCharging className="w-4 h-4" />
                      Karta techniczna pojazdu elektrycznego
                    </div>
                    {[
                      ['Moc silnika (nom. / max)', `${inspectedModel.evSpecs.nominalPowerW} W / ${inspectedModel.evSpecs.peakPowerW} W`],
                      ['Napięcie baterii', `${inspectedModel.evSpecs.batteryVoltageV} V`],
                      ['Pojemność baterii', `${inspectedModel.evSpecs.batteryCapacityWh} Wh`],
                      ['Zasięg katalogowy', `ok. ${inspectedModel.evSpecs.rangeKm} km`],
                      ['Prędkość maksymalna', `${inspectedModel.evSpecs.topSpeedKmh} km/h`],
                      ['Czas ładowania', inspectedModel.evSpecs.chargingTimeHours],
                      ['Masa własna', `${inspectedModel.evSpecs.weightKg} kg`],
                      ['Rodzaj napędu', inspectedModel.evSpecs.driveType],
                      [
                        'Homologacja i rejestracja PL',
                        `${inspectedModel.evSpecs.homologationCategory} (${
                          inspectedModel.evSpecs.canRegisterInPoland ? 'Rejestracja możliwa' : 'Bez rejestracji CEPiK'
                        })`,
                      ],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-2 border-b border-slate-800/70 pb-1 last:border-0 last:pb-0">
                        <span className="text-slate-400">{k}</span>
                        <span className="font-bold text-slate-100 text-right">{v}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickAddToCart(inspectedModel)}
                      disabled={getMotoModelStock(save, inspectedModel.id) <= 0}
                      className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-700"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      Do koszyka
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfigModel(inspectedModel)}
                      className="min-h-[42px] px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5"
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                      Konfiguruj / Kup
                    </button>
                  </div>
                  {isUnderage && (
                    <button
                      type="button"
                      disabled={getMotoModelStock(save, inspectedModel.id) <= 0}
                      onClick={() => handleAskParentsForVehicle(inspectedModel)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-amber-500/60 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-40 text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      👨‍👩‍👧 Zapytaj rodziców o zakup ({formatPLN(inspectedModel.promoPrice ?? inspectedModel.basePrice)})
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : activeTab === 'catalog' || activeTab === 'promos' ? (
          <>
            {/* Search & Filters */}
            <div className="space-y-2 bg-slate-900/70 border border-slate-800 rounded-xl p-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Szukaj hulajnogi lub crossa EV (np. Sur-Ron, Kukirin, Stark)..."
                  className="w-full min-h-[38px] pl-8 pr-3 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Wszystkie (17)' },
                    { id: 'escooter', label: 'Hulajnogi (11)' },
                    { id: 'electric_cross', label: 'Crossy & Moto EV (6)' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCatFilter(c.id)}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                      catFilter === c.id
                        ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-200'
                        : 'bg-slate-950 border border-slate-800 text-slate-400'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setHomologationOnly((v) => !v)}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 border ${
                    homologationOnly
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Tylko z homologacją / UTO
                </button>

                <div className="flex items-center gap-1">
                  <Filter className="w-3 h-3 text-slate-400" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as ESort)}
                    className="min-h-[32px] bg-slate-950 border border-slate-800 rounded-lg px-2 text-[11px] text-slate-200 focus:outline-none"
                  >
                    <option value="default">Polecane</option>
                    <option value="price_asc">Cena: od najniższej</option>
                    <option value="price_desc">Cena: od najwyższej</option>
                    <option value="power_desc">Moc: od najwyższej</option>
                    <option value="range_desc">Zasięg: od największego</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Product Grid */}
            {filteredModels.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 bg-slate-900/50 border border-slate-800 rounded-xl">
                Brak pojazdów spełniających wybrane kryteria.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredModels.map((m) => {
                  const stock = getMotoModelStock(save, m.id);
                  const effPrice = m.promoPrice ?? m.basePrice;
                  return (
                    <div
                      key={m.id}
                      className="rounded-xl border border-slate-800 bg-slate-900/90 overflow-hidden flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() => setInspectedModel(m)}
                        className="relative h-36 bg-white w-full text-left group"
                      >
                        <MotoVehicleVisual modelId={m.id} className="w-full h-full" />
                        {m.promoTag && (
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black shadow">
                            {m.promoTag}
                          </span>
                        )}
                        <span className="absolute bottom-1.5 right-2 px-1.5 py-0.5 rounded bg-slate-900/80 text-white text-[9px] font-bold">
                          Stan: {stock}
                        </span>
                      </button>

                      <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-bold text-cyan-400 uppercase tracking-wide">
                            {m.category === 'escooter' ? 'Hulajnoga EV' : 'Cross / Moto EV'}
                          </div>
                          <button
                            type="button"
                            onClick={() => setInspectedModel(m)}
                            className="text-xs font-extrabold text-white text-left hover:text-cyan-300 transition"
                          >
                            {m.modelName}
                          </button>
                          {m.evSpecs && (
                            <div className="text-[10px] text-slate-400 mt-1 flex flex-wrap gap-x-2 gap-y-0.5 tabular-nums">
                              <span>{m.evSpecs.peakPowerW}W max</span>
                              <span>· {m.evSpecs.batteryVoltageV}V / {m.evSpecs.batteryCapacityWh}Wh</span>
                              <span>· {m.evSpecs.rangeKm} km</span>
                              <span>· {m.evSpecs.topSpeedKmh} km/h</span>
                            </div>
                          )}
                        </div>

                          <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
                            <div className="flex items-end justify-between gap-2">
                              <div className="tabular-nums">
                                {m.promoPrice && (
                                  <div className="text-[10px] line-through text-slate-500">
                                    {formatPLN(m.basePrice)}
                                  </div>
                                )}
                                <div className="text-sm font-black text-cyan-300">
                                  {formatPLN(effPrice)}
                                </div>
                              </div>
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleQuickAddToCart(m)}
                                  disabled={stock <= 0}
                                  title="Dodaj do koszyka"
                                  className="min-h-[34px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-[11px] font-bold"
                                >
                                  +Koszyk
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfigModel(m)}
                                  disabled={stock <= 0}
                                  className="min-h-[34px] px-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 text-[11px] font-black"
                                >
                                  Szczegóły
                                </button>
                              </div>
                            </div>
                            {isUnderage && (
                              <button
                                type="button"
                                disabled={stock <= 0}
                                onClick={() => handleAskParentsForVehicle(m)}
                                className="w-full min-h-[36px] px-2.5 rounded-lg border border-amber-500/55 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-40 text-amber-200 text-[11px] font-bold cursor-pointer"
                              >
                                👨‍👩‍👧 Zapytaj rodziców o zakup
                              </button>
                            )}
                          </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : activeTab === 'accessories' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {accessories.map((acc) => {
              const eff = acc.promoPrice ?? acc.price;
              const owned = (save.ownedMotoAccessories || []).includes(acc.id);
              return (
                <div
                  key={acc.id}
                  className="rounded-xl border border-slate-800 bg-slate-900 p-3 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-cyan-400 uppercase">
                        {acc.category}
                      </span>
                      {owned && (
                        <span className="text-[10px] font-bold text-emerald-400">Posiadasz</span>
                      )}
                    </div>
                    <h4 className="text-xs font-extrabold text-white mt-0.5">{acc.name}</h4>
                    <p className="text-[11px] text-slate-400 mt-1">{acc.shortDesc}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="tabular-nums">
                        {acc.promoPrice && (
                          <span className="text-[10px] line-through text-slate-500 mr-1.5">
                            {formatPLN(acc.price)}
                          </span>
                        )}
                        <span className="text-sm font-black text-cyan-300">{formatPLN(eff)}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddAccessory(acc.id)}
                        className="min-h-[34px] px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[11px] font-black"
                      >
                        Dodaj do koszyka
                      </button>
                    </div>
                    {isUnderage && !owned && (
                      <button
                        type="button"
                        onClick={() => handleAskParentsForAccessory(acc.id)}
                        className="w-full min-h-[36px] px-2.5 rounded-lg border border-amber-500/55 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-[11px] font-bold cursor-pointer"
                      >
                        👨‍👩‍👧 Zapytaj rodziców o zakup
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : activeTab === 'cart' ? (
          <div className="space-y-3">
            {cartItems.length === 0 ? (
              <div className="p-6 text-center bg-slate-900/60 border border-slate-800 rounded-xl space-y-2">
                <ShoppingCart className="w-8 h-8 text-slate-500 mx-auto" />
                <div className="text-xs font-bold text-slate-300">Twój koszyk E-MOBILITY jest pusty</div>
                <button
                  type="button"
                  onClick={() => setActiveTab('catalog')}
                  className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 text-xs font-black"
                >
                  Przeglądaj pojazdy EV
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  {cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold text-white truncate">{item.title}</div>
                        <div className="text-[10px] text-slate-400 truncate">{item.subtitle}</div>
                        <div className="text-xs font-bold text-cyan-300 mt-0.5 tabular-nums">
                          {formatPLN(item.unitPrice)} / szt.
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateSave(updateMotoCartQty(save, item.id, -1))}
                          className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center text-slate-200"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-bold w-5 text-center tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateSave(updateMotoCartQty(save, item.id, 1))}
                          className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center text-slate-200"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateSave(removeMotoFromCart(save, item.id))}
                          className="w-7 h-7 rounded-lg bg-rose-950/70 text-rose-300 flex items-center justify-center ml-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Delivery & Payment */}
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                  <div>
                    <div className="text-[11px] font-bold text-slate-300 mb-1">Dostawa kurierska</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDeliveryMethod('standard')}
                        className={`p-2 rounded-lg border text-left text-[11px] ${
                          deliveryMethod === 'standard'
                            ? 'bg-cyan-500/15 border-cyan-400 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <div className="font-bold flex items-center gap-1">
                          <Truck className="w-3.5 h-3.5" /> Standard (1–3 dni)
                        </div>
                        <div className="text-[10px] text-cyan-300 font-bold">19,99 zł</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeliveryMethod('express')}
                        className={`p-2 rounded-lg border text-left text-[11px] ${
                          deliveryMethod === 'express'
                            ? 'bg-cyan-500/15 border-cyan-400 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <div className="font-bold flex items-center gap-1">
                          <Zap className="w-3.5 h-3.5 text-amber-400" /> Express (24h)
                        </div>
                        <div className="text-[10px] text-cyan-300 font-bold">39,99 zł</div>
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-slate-300 mb-1">Płatność online</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('bank')}
                        className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 ${
                          paymentMethod === 'bank'
                            ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <Landmark className="w-3.5 h-3.5" /> Przelew mBank
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('installments')}
                        className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 ${
                          paymentMethod === 'installments'
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5" /> Raty online
                      </button>
                    </div>
                    {paymentMethod === 'installments' && (
                      <div className="mt-2 flex flex-wrap items-center gap-1">
                        {([3, 6, 12, 24] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setInstallmentMonths(m)}
                            className={`px-2 py-1 rounded text-[11px] font-bold border ${
                              installmentMonths === m
                                ? 'bg-amber-500 text-slate-950 border-amber-400'
                                : 'bg-slate-950 border-slate-700 text-slate-300'
                            }`}
                          >
                            {m} mies.
                          </button>
                        ))}
                        <span className="text-[11px] text-amber-300 font-bold ml-1 tabular-nums">
                          ok. {formatPLN(calculateMonthlyInstallment(cartTotal, 10.9, installmentMonths))} / mies.
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                    <div className="tabular-nums">
                      <div className="text-[10px] text-slate-400">
                        Produkty {formatPLN(cartSubtotal)} + dostawa {formatPLN(deliveryFee)}
                      </div>
                      <div className="text-base font-black text-cyan-300">
                        Razem: {formatPLN(cartTotal)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCheckout}
                      className="min-h-[40px] px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black"
                    >
                      Zamawiam i płacę
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          /* Order History */
          <div className="space-y-2.5">
            {orders.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 bg-slate-900/50 border border-slate-800 rounded-xl">
                Brak dotychczasowych zamówień w E-MOBILITY.
              </div>
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-black text-white">
                        Zamówienie #{ord.orderNumber}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {ord.orderedDate} · {ord.deliveryLabel}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-black ${
                        ord.status === 'Dostarczone'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : ord.status === 'Anulowane'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-cyan-500/20 text-cyan-200'
                      }`}
                    >
                      {ord.status}
                    </span>
                  </div>

                  <div className="space-y-1 text-[11px] text-slate-300">
                    {ord.items.map((it) => (
                      <div key={it.id} className="flex justify-between">
                        <span className="truncate">
                          {it.quantity}× {it.title}
                        </span>
                        <span className="font-bold tabular-nums shrink-0 ml-2">
                          {formatPLN(it.unitPrice * it.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-1.5 border-t border-slate-800 text-xs">
                    <span className="font-black text-cyan-300 tabular-nums">
                      Suma: {formatPLN(ord.totalPln)}
                      {ord.installmentMonths ? ` (Raty ${ord.installmentMonths}m)` : ''}
                    </span>
                    {(ord.status === 'Opłacone' || ord.status === 'Przygotowywane') && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = cancelMotoOrder(save, ord.id);
                          onUpdateSave(res.nextState);
                          notify(res.error || res.message || '', Boolean(res.error));
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-900 text-rose-200 text-[10px] font-bold"
                      >
                        Anuluj zamówienie
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {configModel && (
        <VehicleConfiguratorModal
          model={configModel}
          save={save}
          inPhysicalSalon={false}
          onUpdateSave={onUpdateSave}
          onClose={() => setConfigModel(null)}
          onNotify={notify}
        />
      )}
    </div>
  );
};
