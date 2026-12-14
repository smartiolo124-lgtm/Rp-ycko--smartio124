import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  Landmark,
  MessageSquare,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Truck,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { calculateMonthlyInstallment, formatPLN } from '../../game/catalog';
import {
  computeMotoConfigSpecs,
  getAvailableEngineSwapsForMoto,
  getMotoModelsByStore,
  MOTO_ACCESSORIES_CATALOG,
  MOTO_CATALOG,
  MOTO_SERVICE_CATALOG,
  MotoCatalogModel,
} from '../../game/motoCatalog';
import {
  addMotoToCart,
  buyMotoUsedVehicle,
  cancelMotoOrder,
  checkoutMotoOrder,
  generateMotoUsedListings,
  getMotoModelStock,
  negotiateMotoUsedPrice,
  removeMotoFromCart,
  startMotoServiceOrder,
  updateMotoCartQty,
} from '../../game/motoEngine';
import {
  DEFAULT_OPTIONAL_THEFT_ADDON,
  OptionalPurchaseTheftAddonState,
  OptionalPurchaseTheftInsuranceBox,
} from '../VehicleTheftInsurancePanel';
import { purchaseVehicleTheftPolicy } from '../../game/vehicleInsuranceSystem';
import type {
  MotoDeliveryMethod,
  MotoPaymentMethod,
  MotoServiceTypeId,
  MotoUsedListing,
  SaveGame,
} from '../../game/types';
import { MotoVehicleVisual } from './MotoVehicleVisual';
import { VehicleConfiguratorModal } from './VehicleConfiguratorModal';

export type MotoCenterTabId =
  | 'Motocykle'
  | 'Quady'
  | 'Cross'
  | 'Enduro'
  | 'Motocross'
  | 'Promocje'
  | 'Pojazdy używane'
  | 'Akcesoria'
  | 'Serwis'
  | 'Zamówienia';

const ALL_TABS: MotoCenterTabId[] = [
  'Motocykle',
  'Quady',
  'Cross',
  'Enduro',
  'Motocross',
  'Promocje',
  'Pojazdy używane',
  'Akcesoria',
  'Serwis',
  'Zamówienia',
];

interface MotoCenterModalProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  embeddedMode?: boolean;
  inPhysicalSalon?: boolean;
  initialTab?: MotoCenterTabId;
  onClose?: () => void;
}

export const MotoCenterModal: React.FC<MotoCenterModalProps> = ({
  save,
  onUpdateSave,
  embeddedMode = false,
  inPhysicalSalon = false,
  initialTab = 'Motocykle',
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<MotoCenterTabId>(initialTab);
  const [showCartDrawer, setShowCartDrawer] = useState(false);
  const [search, setSearch] = useState('');
  const [roadSubFilter, setRoadSubFilter] = useState<'all' | 'budget' | 'brand'>('all');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc' | 'hp_desc'>('default');

  const [inspectedModel, setInspectedModel] = useState<MotoCatalogModel | null>(null);
  const [configModel, setConfigModel] = useState<MotoCatalogModel | null>(null);

  // Used vehicles state
  const [inspectedUsed, setInspectedUsed] = useState<MotoUsedListing | null>(null);
  const [offerInput, setOfferInput] = useState('');
  const [negoReply, setNegoReply] = useState<string | null>(null);
  const [usedPayMethod, setUsedPayMethod] = useState<'bank' | 'cash'>(
    inPhysicalSalon ? 'cash' : 'bank'
  );
  const [motoTheftAddon, setMotoTheftAddon] = useState<OptionalPurchaseTheftAddonState>(
    DEFAULT_OPTIONAL_THEFT_ADDON
  );

  // Service & Swap state
  const ownedMotoVehicles = useMemo(
    () => (save.ownedCars || []).filter((c) => !c.confiscatedByPolice && Boolean(c.motoSpec)),
    [save.ownedCars]
  );
  const [selectedServiceCarId, setSelectedServiceCarId] = useState<string>(
    ownedMotoVehicles[0]?.id || ''
  );
  const [selectedServiceId, setSelectedServiceId] = useState<MotoServiceTypeId>('oil_filter');
  const [swapTargetId, setSwapTargetId] = useState<string>('');
  const [servicePayMethod, setServicePayMethod] = useState<'bank' | 'cash'>(
    inPhysicalSalon ? 'cash' : 'bank'
  );

  // Checkout state
  const [deliveryMethod, setDeliveryMethod] = useState<MotoDeliveryMethod>(
    inPhysicalSalon ? 'pickup' : 'standard'
  );
  const [paymentMethod, setPaymentMethod] = useState<MotoPaymentMethod>(
    inPhysicalSalon ? 'cash' : 'bank'
  );
  const [installmentMonths, setInstallmentMonths] = useState<3 | 6 | 12 | 24>(12);
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);
  const [salespersonTip, setSalespersonTip] = useState<string>(
    '„Cześć! Witamy w salonie MOTO CENTER. Chcesz obejrzeć nowe motocykle, quady ATV, wyczynowe crossy, a może skonfigurować silnik lub wstawić maszynę na serwis?”'
  );

  const notify = (text: string, isError?: boolean) => {
    setToast({ text, isError });
  };

  const motoCenterModels = useMemo(() => getMotoModelsByStore('motocenter'), []);
  const cartItems = useMemo(
    () => (save.motoCart || []).filter((c) => c.storeSource === 'motocenter'),
    [save.motoCart]
  );
  const cartQty = useMemo(() => cartItems.reduce((s, i) => s + i.quantity, 0), [cartItems]);
  const orders = useMemo(
    () => (save.motoOrders || []).filter((o) => o.storeSource === 'motocenter'),
    [save.motoOrders]
  );

  const tabModels = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = motoCenterModels.filter((m) => {
      if (activeTab === 'Motocykle') {
        if (m.category !== 'motorcycle_budget' && m.category !== 'motorcycle_brand') return false;
        if (roadSubFilter === 'budget' && m.category !== 'motorcycle_budget') return false;
        if (roadSubFilter === 'brand' && m.category !== 'motorcycle_brand') return false;
      } else if (activeTab === 'Quady') {
        if (m.category !== 'quad') return false;
      } else if (activeTab === 'Cross') {
        if (m.category !== 'cross_budget') return false;
      } else if (activeTab === 'Enduro') {
        if (m.category !== 'enduro') return false;
      } else if (activeTab === 'Motocross') {
        if (m.category !== 'motocross') return false;
      } else if (activeTab === 'Promocje') {
        if (!m.promoPrice) return false;
      } else {
        return false;
      }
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
    } else if (sortBy === 'hp_desc') {
      list = [...list].sort((a, b) => (b.defaultEngine?.hp || 0) - (a.defaultEngine?.hp || 0));
    }
    return list;
  }, [motoCenterModels, activeTab, roadSubFilter, search, sortBy]);

  const accessories = useMemo(
    () => MOTO_ACCESSORIES_CATALOG.filter((a) => a.storeScope === 'both' || a.storeScope === 'motocenter'),
    []
  );
  const promoAccessories = useMemo(() => accessories.filter((a) => Boolean(a.promoPrice)), [accessories]);

  const selectedServiceCar = useMemo(
    () =>
      ownedMotoVehicles.find((c) => c.id === selectedServiceCarId) ||
      ownedMotoVehicles[0] ||
      null,
    [ownedMotoVehicles, selectedServiceCarId]
  );

  const availableSwaps = useMemo(() => {
    if (!selectedServiceCar?.motoSpec) return [];
    return getAvailableEngineSwapsForMoto(
      selectedServiceCar.motoSpec.modelId,
      selectedServiceCar.motoSpec.displacementCc,
      selectedServiceCar.motoSpec.strokeType
    );
  }, [selectedServiceCar]);

  const handleQuickAddCart = (model: MotoCatalogModel) => {
    const build = computeMotoConfigSpecs(model);
    const next = addMotoToCart(save, {
      storeSource: 'motocenter',
      kind: 'vehicle',
      modelId: model.id,
      title: `${model.modelName} (${build.year})`,
      subtitle: `${build.engineVariantLabel} · ${build.colorName}`,
      quantity: 1,
      unitPrice: build.totalPrice,
      configSnapshot: build,
    });
    onUpdateSave(next);
    notify(`Dodano ${model.modelName} do koszyka MOTO CENTER.`);
  };

  const handleAddAccessory = (accId: string) => {
    const acc = accessories.find((a) => a.id === accId);
    if (!acc) return;
    const next = addMotoToCart(save, {
      storeSource: 'motocenter',
      kind: 'accessory',
      accessoryId: acc.id,
      title: acc.name,
      subtitle: acc.category,
      quantity: 1,
      unitPrice: acc.promoPrice ?? acc.price,
    });
    onUpdateSave(next);
    notify(`Dodano akcesorium: ${acc.name}.`);
  };

  const cartSubtotal = cartItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const deliveryFee = deliveryMethod === 'pickup' ? 0 : deliveryMethod === 'express' ? 39.99 : 19.99;
  const cartTotal = Math.round((cartSubtotal + (cartItems.length > 0 ? deliveryFee : 0)) * 100) / 100;

  const handleCheckout = () => {
    const res = checkoutMotoOrder(save, {
      storeSource: 'motocenter',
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
    setShowCartDrawer(false);
    setActiveTab('Zamówienia');
    notify(res.message || 'Zamówienie przyjęte!');
  };

  const handleRefreshUsed = () => {
    const nextListings = generateMotoUsedListings(save.currentDate, 14);
    onUpdateSave({ ...save, motoUsedListings: nextListings });
    setInspectedUsed(null);
    notify('Odświeżono ogłoszenia używanych motocykli, quadów i crossów.');
  };

  const handleStartService = () => {
    if (!selectedServiceCar) return;
    const res = startMotoServiceOrder(save, {
      carId: selectedServiceCar.id,
      serviceType: selectedServiceId,
      paymentMethod: servicePayMethod,
      swapTargetEngineId: selectedServiceId === 'engine_swap' ? swapTargetId || availableSwaps[0]?.option.id : undefined,
    });
    if (res.error) {
      notify(res.error, true);
      return;
    }
    onUpdateSave(res.nextState);
    notify(res.message || 'Zlecenie serwisowe przyjęte!');
  };

  const innerContent = (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 select-none overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-950 via-amber-950/50 to-slate-950 border-b border-amber-500/25 px-3 py-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[11px] font-black tracking-wide">
                MOTO CENTER
              </span>
              <span className="text-[11px] font-semibold text-amber-200/80 truncate">
                {inPhysicalSalon ? 'Salon Stacjonarny · Strefa Przemysłowa' : 'www.motocenter.pl'}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 truncate mt-0.5">
              Motocykle · Quady ATV · Cross · Enduro · Motocross · Serwis & Swap
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowCartDrawer((v) => !v)}
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center gap-1.5"
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="hidden sm:inline">Koszyk</span>
              <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black tabular-nums">
                {cartQty}
              </span>
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Interactive Salesperson Banner in Physical Salon */}
        {inPhysicalSalon && (
          <div className="mt-2 p-2 rounded-xl bg-slate-900/90 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
                <UserCheck className="w-4 h-4" />
              </div>
              <div className="text-[11px] text-slate-200 leading-snug">
                <span className="font-bold text-amber-300">Doradca Salonowy Marek: </span>
                {salespersonTip}
              </div>
            </div>
            <div className="flex gap-1 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setSalespersonTip(
                    '„Wszystkie motocykle 125 cm³ poprowadzisz już na kategorię A1 lub B (po 3 latach). Na placu mamy też quady 4x4 z homologacją T3b i torowe crossy!”'
                  )
                }
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-amber-200"
              >
                Zapytaj o uprawnienia
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('Serwis');
                  setSalespersonTip('„Nasz serwis obsługuje też swapy silników na większą lub mniejszą pojemność wraz z wpisem w dokumenty!”');
                }}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-emerald-300"
              >
                Zapytaj o serwis / swap
              </button>
            </div>
          </div>
        )}

        {/* 10 Required Tabs */}
        <div className="flex gap-1 mt-2 overflow-x-auto pb-0.5">
          {ALL_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setShowCartDrawer(false);
                setInspectedModel(null);
                setInspectedUsed(null);
                setActiveTab(tab);
              }}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition ${
                activeTab === tab && !showCartDrawer
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback */}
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
          <button type="button" onClick={() => setToast(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {showCartDrawer ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white">Koszyk MOTO CENTER</h3>
              <button
                type="button"
                onClick={() => setShowCartDrawer(false)}
                className="text-xs font-bold text-amber-300"
              >
                Wróć do sklepu
              </button>
            </div>
            {cartItems.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 bg-slate-900/60 border border-slate-800 rounded-xl">
                Koszyk jest pusty.
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  {cartItems.map((it) => (
                    <div
                      key={it.id}
                      className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-white truncate">{it.title}</div>
                        <div className="text-[10px] text-slate-400 truncate">{it.subtitle}</div>
                        <div className="text-xs font-black text-amber-300 tabular-nums">
                          {formatPLN(it.unitPrice)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateSave(updateMotoCartQty(save, it.id, -1))}
                          className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-bold w-5 text-center tabular-nums">{it.quantity}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateSave(updateMotoCartQty(save, it.id, 1))}
                          className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateSave(removeMotoFromCart(save, it.id))}
                          className="w-7 h-7 rounded-lg bg-rose-950 text-rose-300 flex items-center justify-center ml-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                  <div>
                    <div className="text-[11px] font-bold text-slate-300 mb-1">Dostawa / Odbiór</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'pickup', label: 'Odbiór w salonie', fee: '0 zł' },
                          { id: 'standard', label: 'Kurier Standard (1–3d)', fee: '19,99 zł' },
                          { id: 'express', label: 'Kurier Express (24h)', fee: '39,99 zł' },
                        ] as const
                      ).map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setDeliveryMethod(d.id)}
                          className={`p-2 rounded-lg border text-left text-[11px] ${
                            deliveryMethod === d.id
                              ? 'bg-amber-500/15 border-amber-400 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}
                        >
                          <div className="font-bold">{d.label}</div>
                          <div className="text-[10px] text-amber-300 font-bold">{d.fee}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-slate-300 mb-1">Płatność</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('bank')}
                        className={`min-h-[38px] px-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-1 ${
                          paymentMethod === 'bank'
                            ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <Landmark className="w-3.5 h-3.5" /> mBank
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('installments')}
                        className={`min-h-[38px] px-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-1 ${
                          paymentMethod === 'installments'
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5" /> Raty
                      </button>
                      {inPhysicalSalon ? (
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('cash')}
                          className={`min-h-[38px] px-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-1 ${
                            paymentMethod === 'cash'
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}
                        >
                          <Banknote className="w-3.5 h-3.5" /> Gotówka
                        </button>
                      ) : (
                        <div className="text-[10px] text-slate-500 flex items-center justify-center text-center leading-tight px-1">
                          Gotówka dostępna w salonie na mapie
                        </div>
                      )}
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
                      <div className="text-[10px] text-slate-400">Suma z dostawą</div>
                      <div className="text-base font-black text-amber-300">{formatPLN(cartTotal)}</div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCheckout}
                      className="min-h-[40px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black"
                    >
                      Finalizuj zakup
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : inspectedModel ? (
          /* Single Model Details */
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setInspectedModel(null)}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Wróć do oferty
            </button>
            <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-900">
              <div className="h-56 bg-white">
                <MotoVehicleVisual modelId={inspectedModel.id} showAngles={true} className="w-full h-full" />
              </div>
              <div className="p-3.5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-amber-400">
                      {inspectedModel.categoryLabel}
                    </div>
                    <h3 className="text-base font-black text-white">{inspectedModel.modelName}</h3>
                  </div>
                  <div className="text-right tabular-nums">
                    {inspectedModel.promoPrice && (
                      <div className="text-[11px] line-through text-slate-500">
                        {formatPLN(inspectedModel.basePrice)}
                      </div>
                    )}
                    <div className="text-base font-black text-amber-300">
                      {formatPLN(inspectedModel.promoPrice ?? inspectedModel.basePrice)}
                    </div>
                    <div className="text-[10px] text-emerald-400">
                      W salonie: {getMotoModelStock(save, inspectedModel.id)} szt.
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-300">{inspectedModel.description}</p>
                {inspectedModel.defaultEngine && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs bg-slate-950 p-2.5 rounded-xl border border-slate-800 tabular-nums">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Pojemność</span>
                      <span className="font-bold">
                        {inspectedModel.defaultEngine.displacementCc} cm³ ({inspectedModel.defaultEngine.strokeType})
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Moc / Moment</span>
                      <span className="font-bold">
                        {inspectedModel.defaultEngine.hp} KM / {inspectedModel.defaultEngine.torqueNm} Nm
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Prędkość maks.</span>
                      <span className="font-bold">{inspectedModel.defaultEngine.topSpeedKmh} km/h</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Prawo jazdy</span>
                      <span className="font-bold text-sky-300">
                        {inspectedModel.defaultEngine.requiredLicense}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Homologacja PL</span>
                      <span
                        className={`font-bold ${
                          inspectedModel.defaultEngine.hasHomologation ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {inspectedModel.defaultEngine.hasHomologation ? 'TAK' : 'NIE (Tor)'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Warianty konfiguracji</span>
                      <span className="font-bold text-amber-300">
                        {inspectedModel.engineOptions?.length || 1} opcji
                      </span>
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickAddCart(inspectedModel)}
                    disabled={getMotoModelStock(save, inspectedModel.id) <= 0}
                    className="min-h-[42px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-700"
                  >
                    <ShoppingCart className="w-4 h-4" /> Do koszyka
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfigModel(inspectedModel)}
                    className="min-h-[42px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5"
                  >
                    <SlidersHorizontal className="w-4 h-4" /> KONFIGURUJ POJAZD
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : activeTab === 'Pojazdy używane' ? (
          /* Used vehicles market */
          inspectedUsed ? (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setInspectedUsed(null);
                  setNegoReply(null);
                }}
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Wróć do giełdy używanych
              </button>

              <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-900">
                <div className="h-52 bg-white">
                  <MotoVehicleVisual
                    modelId={inspectedUsed.modelId}
                    colorHex={inspectedUsed.colorHex}
                    showAngles={true}
                    className="w-full h-full"
                  />
                </div>
                <div className="p-3.5 space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h3 className="text-base font-black text-white">{inspectedUsed.title}</h3>
                      <div className="text-[11px] text-slate-400">
                        {inspectedUsed.sellerName} · {inspectedUsed.city} · Dodano {inspectedUsed.postedDate}
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-base font-black text-amber-300">
                        {formatPLN(inspectedUsed.currentPrice)}
                      </div>
                      {inspectedUsed.currentPrice < inspectedUsed.originalPrice && (
                        <div className="text-[10px] line-through text-slate-500">
                          {formatPLN(inspectedUsed.originalPrice)}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] bg-slate-950 p-2.5 rounded-xl border border-slate-800 tabular-nums">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Przebieg</span>
                      <span className="font-bold">{inspectedUsed.mileageKm.toLocaleString('pl-PL')} km</span>
                    </div>
                    {inspectedUsed.motohours !== undefined && (
                      <div>
                        <span className="text-slate-400 block text-[10px]">Motogodziny</span>
                        <span className="font-bold">{inspectedUsed.motohours} mth</span>
                      </div>
                    )}
                    {inspectedUsed.batteryHealthPct !== undefined && (
                      <div>
                        <span className="text-slate-400 block text-[10px]">Kondycja baterii</span>
                        <span className="font-bold text-cyan-300">{inspectedUsed.batteryHealthPct}% SOH</span>
                      </div>
                    )}
                    <div>
                      <span className="text-slate-400 block text-[10px]">Stan techniczny</span>
                      <span className="font-bold text-emerald-300">
                        {inspectedUsed.conditionLabel} ({inspectedUsed.technicalScorePct}%)
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Właściciele</span>
                      <span className="font-bold">{inspectedUsed.ownersCount}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Wypadkowość</span>
                      <span className="font-bold">{inspectedUsed.accidentHistory}</span>
                    </div>
                  </div>

                  <div className="text-[11px] bg-slate-950/70 p-2.5 rounded-xl border border-slate-800 space-y-1">
                    <div>
                      <span className="text-slate-400">Dokumenty: </span>
                      <span className="text-slate-100 font-semibold">{inspectedUsed.documentsStatus}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Homologacja / Uprawnienia: </span>
                      <span className={inspectedUsed.hasHomologation ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                        {inspectedUsed.homologationCategory} ({inspectedUsed.requiredLicense})
                      </span>
                    </div>
                  </div>

                  {/* Negotiation */}
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 space-y-2">
                    <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                      Negocjuj cenę ze sprzedawcą (rundy: {inspectedUsed.negotiatedRounds}/3)
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={offerInput}
                        onChange={(e) => setOfferInput(e.target.value)}
                        placeholder={`Twoja propozycja (np. ${Math.round(inspectedUsed.currentPrice * 0.9)})`}
                        className="flex-1 min-h-[38px] px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const val = Number(offerInput);
                          if (!val || val <= 0) return;
                          const res = negotiateMotoUsedPrice(save, inspectedUsed.id, val);
                          onUpdateSave(res.nextState);
                          setNegoReply(res.reply);
                          const updated = (res.nextState.motoUsedListings || []).find((x) => x.id === inspectedUsed.id);
                          if (updated) setInspectedUsed(updated);
                        }}
                        className="min-h-[38px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-300 border border-slate-600"
                      >
                        Zaproponuj
                      </button>
                    </div>
                    {negoReply && <p className="text-[11px] text-amber-200 italic">{negoReply}</p>}
                  </div>

                  <OptionalPurchaseTheftInsuranceBox
                    value={motoTheftAddon}
                    onChange={setMotoTheftAddon}
                    vehicleValuePln={inspectedUsed.currentPrice}
                    vehicleKind={inspectedUsed.motoCategory?.toLowerCase().includes('quad') ? 'quad' : 'moto'}
                    hasAlarm={false}
                    hasImmobilizer={inspectedUsed.year >= 2012}
                    isLuxuryOrSport={inspectedUsed.currentPrice >= 45000}
                  />

                  {/* Buy Used */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setUsedPayMethod('bank')}
                        className={`min-h-[36px] px-3 rounded-lg border text-xs font-bold ${
                          usedPayMethod === 'bank'
                            ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        mBank
                      </button>
                      <button
                        type="button"
                        onClick={() => setUsedPayMethod('cash')}
                        className={`min-h-[36px] px-3 rounded-lg border text-xs font-bold ${
                          usedPayMethod === 'cash'
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        Gotówka
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const res = buyMotoUsedVehicle(save, inspectedUsed.id, usedPayMethod);
                        if (res.error) {
                          notify(res.error, true);
                          return;
                        }
                        let finalState = res.nextState;
                        let extraNote = '';
                        const newMotoId = res.nextState.ownedCars[0]?.id;
                        if (motoTheftAddon.enabled && newMotoId) {
                          const polRes = purchaseVehicleTheftPolicy(finalState, {
                            vehicleId: newMotoId,
                            insurerId: motoTheftAddon.insurerId,
                            durationMonths: motoTheftAddon.durationMonths,
                            coversContents: motoTheftAddon.coversContents,
                            payMethod: usedPayMethod,
                          });
                          if (!polRes.error) {
                            finalState = polRes.nextState;
                            extraNote = ` + ${polRes.message}`;
                          }
                        }
                        onUpdateSave(finalState);
                        setMotoTheftAddon(DEFAULT_OPTIONAL_THEFT_ADDON);
                        setInspectedUsed(null);
                        notify((res.message || 'Kupiono pojazd!') + extraNote);
                      }}
                      className="min-h-[40px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black"
                    >
                      Kup teraz ({formatPLN(inspectedUsed.currentPrice)})
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-slate-300">
                  Giełda używanych motocykli, quadów, crossów i EV ({(save.motoUsedListings || []).length})
                </div>
                <button
                  type="button"
                  onClick={handleRefreshUsed}
                  className="min-h-[34px] px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-amber-300 flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Odśwież oferty
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(save.motoUsedListings || []).map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setInspectedUsed(u);
                      setOfferInput('');
                      setNegoReply(null);
                    }}
                    className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden text-left hover:border-amber-500/50 transition flex flex-col"
                  >
                    <div className="h-32 bg-white w-full relative">
                      <MotoVehicleVisual modelId={u.modelId} colorHex={u.colorHex} className="w-full h-full" />
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-900/85 text-[10px] font-bold text-amber-300">
                        {u.conditionLabel}
                      </span>
                    </div>
                    <div className="p-2.5 space-y-1">
                      <div className="text-xs font-black text-white truncate">{u.title}</div>
                      <div className="text-[10px] text-slate-400 tabular-nums">
                        {u.mileageKm.toLocaleString('pl-PL')} km
                        {u.motohours !== undefined ? ` · ${u.motohours} mth` : ''}
                        {u.batteryHealthPct !== undefined ? ` · SOH ${u.batteryHealthPct}%` : ''}
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-sm font-black text-amber-300 tabular-nums">
                          {formatPLN(u.currentPrice)}
                        </span>
                        <span className="text-[10px] text-slate-400">{u.city}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )
        ) : activeTab === 'Akcesoria' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {accessories.map((acc) => {
              const owned = (save.ownedMotoAccessories || []).includes(acc.id);
              return (
                <div
                  key={acc.id}
                  className="rounded-xl border border-slate-800 bg-slate-900 p-3 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-amber-400 uppercase">{acc.category}</span>
                      {owned && <span className="text-[10px] font-bold text-emerald-400">W posiadaniu</span>}
                    </div>
                    <h4 className="text-xs font-extrabold text-white mt-0.5">{acc.name}</h4>
                    <p className="text-[11px] text-slate-400 mt-1">{acc.shortDesc}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <div className="tabular-nums">
                      {acc.promoPrice && (
                        <span className="text-[10px] line-through text-slate-500 mr-1.5">
                          {formatPLN(acc.price)}
                        </span>
                      )}
                      <span className="text-sm font-black text-amber-300">
                        {formatPLN(acc.promoPrice ?? acc.price)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddAccessory(acc.id)}
                      className="min-h-[34px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black"
                    >
                      + Do koszyka
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : activeTab === 'Serwis' ? (
          /* Service Center & Engine Swap */
          <div className="space-y-3">
            {ownedMotoVehicles.length === 0 ? (
              <div className="p-6 text-center bg-slate-900/60 border border-slate-800 rounded-xl space-y-2">
                <Wrench className="w-8 h-8 text-slate-500 mx-auto" />
                <div className="text-xs font-bold text-slate-300">
                  Nie masz jeszcze w Garażu żadnego motocykla, quada, crossa ani hulajnogi EV.
                </div>
              </div>
            ) : (
              <>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="text-xs font-extrabold text-amber-300">1. Wybierz swój pojazd do serwisu</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {ownedMotoVehicles.map((car) => {
                      const active = selectedServiceCar?.id === car.id;
                      const ms = car.motoSpec!;
                      return (
                        <button
                          key={car.id}
                          type="button"
                          onClick={() => {
                            setSelectedServiceCarId(car.id);
                            setSwapTargetId('');
                          }}
                          className={`p-2 rounded-xl border text-left transition flex items-center gap-2 ${
                            active
                              ? 'bg-amber-500/15 border-amber-400 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-300'
                          }`}
                        >
                          <div className="w-14 h-10 rounded bg-white overflow-hidden shrink-0">
                            <MotoVehicleVisual modelId={ms.modelId} colorHex={ms.colorHex} className="w-full h-full" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold truncate">
                              {car.config.brand} {car.config.modelName}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {ms.isElectric ? `${ms.hp} KM EV` : `${ms.displacementCc} cm³ · ${ms.hp} KM`} · Stan {car.techPct ?? 100}%
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedServiceCar?.motoSpec && (
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-extrabold text-amber-300">
                        2. Zakres prac i Swap silnika
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Opony: {selectedServiceCar.motoSpec.tireConditionPct ?? 100}% · Hamulce:{' '}
                        {selectedServiceCar.motoSpec.brakeConditionPct ?? 100}%
                        {selectedServiceCar.motoSpec.isElectric
                          ? ` · Bateria: ${selectedServiceCar.motoSpec.batteryHealthPct ?? 100}%`
                          : ` · Olej: ${selectedServiceCar.motoSpec.oilConditionPct ?? 100}%`}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {MOTO_SERVICE_CATALOG.filter(
                        (s) =>
                          s.appliesTo === 'all' ||
                          (s.appliesTo === 'ev' && selectedServiceCar.motoSpec?.isElectric) ||
                          (s.appliesTo === 'ice' && !selectedServiceCar.motoSpec?.isElectric)
                      ).map((svc) => {
                        const active = selectedServiceId === svc.id;
                        const disabledSwap = svc.id === 'engine_swap' && availableSwaps.length === 0;
                        return (
                          <button
                            key={svc.id}
                            type="button"
                            disabled={disabledSwap}
                            onClick={() => setSelectedServiceId(svc.id)}
                            className={`p-2.5 rounded-xl border text-left transition disabled:opacity-40 ${
                              active
                                ? 'bg-amber-500/15 border-amber-400 text-white'
                                : 'bg-slate-950 border-slate-800 text-slate-300'
                            }`}
                          >
                            <div className="flex justify-between gap-2">
                              <span className="text-xs font-bold">{svc.name}</span>
                              <span className="text-xs font-black text-amber-300 tabular-nums shrink-0">
                                {svc.id === 'engine_swap' ? 'od 1 100 zł' : formatPLN(svc.basePricePln)}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              {svc.description} ({svc.durationMinutes} min)
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {selectedServiceId === 'engine_swap' && availableSwaps.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-slate-950 border border-amber-500/40 space-y-2">
                        <div className="text-xs font-bold text-amber-300">
                          Wybierz nową jednostkę napędową kompatybilną z ramą:
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {availableSwaps.map(({ option, swapPricePln }) => {
                            const active = (swapTargetId || availableSwaps[0].option.id) === option.id;
                            return (
                              <button
                                key={option.id}
                                type="button"
                                onClick={() => setSwapTargetId(option.id)}
                                className={`p-2 rounded-lg border text-left text-xs flex justify-between items-center ${
                                  active
                                    ? 'bg-amber-500/20 border-amber-400 text-white'
                                    : 'bg-slate-900 border-slate-800 text-slate-300'
                                }`}
                              >
                                <div>
                                  <div className="font-bold">
                                    {option.displacementCc} cm³ ({option.strokeType})
                                  </div>
                                  <div className="text-[10px] text-slate-400">
                                    {option.hp} KM · Kat. {option.requiredLicense}
                                  </div>
                                </div>
                                <span className="font-black text-amber-300 tabular-nums">
                                  {formatPLN(swapPricePln)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setServicePayMethod('bank')}
                          className={`min-h-[36px] px-3 rounded-lg border text-xs font-bold ${
                            servicePayMethod === 'bank'
                              ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}
                        >
                          mBank
                        </button>
                        <button
                          type="button"
                          onClick={() => setServicePayMethod('cash')}
                          className={`min-h-[36px] px-3 rounded-lg border text-xs font-bold ${
                            servicePayMethod === 'cash'
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}
                        >
                          Gotówka
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={handleStartService}
                        className="min-h-[40px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5"
                      >
                        <Wrench className="w-4 h-4" /> Zleć serwis
                      </button>
                    </div>
                  </div>
                )}

                {/* Active & past service orders */}
                {(save.motoServiceOrders || []).length > 0 && (
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                    <div className="text-xs font-extrabold text-slate-200">Historia i kolejka serwisu</div>
                    {(save.motoServiceOrders || []).slice(0, 8).map((so) => (
                      <div
                        key={so.id}
                        className="p-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">
                            {so.vehicleLabel} · {so.serviceLabel}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {so.status === 'in_progress'
                              ? `Pozostało ok. ${so.remainingMinutes} min`
                              : `Zakończono ${so.completedDate}`}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-black shrink-0 ${
                            so.status === 'completed'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {so.status === 'completed' ? 'Gotowe' : 'W trakcie'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        ) : activeTab === 'Zamówienia' ? (
          <div className="space-y-2.5">
            {orders.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 bg-slate-900/60 border border-slate-800 rounded-xl">
                Brak zamówień w MOTO CENTER.
              </div>
            ) : (
              orders.map((ord) => (
                <div key={ord.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-black text-white">Zamówienie #{ord.orderNumber}</div>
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
                            : 'bg-amber-500/20 text-amber-200'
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
                        <span className="font-bold tabular-nums ml-2">
                          {formatPLN(it.unitPrice * it.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t border-slate-800 text-xs">
                    <span className="font-black text-amber-300 tabular-nums">
                      Razem: {formatPLN(ord.totalPln)}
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
                        className="px-2.5 py-1 rounded-lg bg-rose-950 text-rose-200 text-[10px] font-bold"
                      >
                        Anuluj zamówienie
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          /* Vehicle Tabs: Motocykle, Quady, Cross, Enduro, Motocross, Promocje */
          <>
            <div className="space-y-2 bg-slate-900/70 border border-slate-800 rounded-xl p-2.5">
              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={`Szukaj w zakładce ${activeTab}...`}
                    className="w-full min-h-[36px] pl-8 pr-3 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="min-h-[36px] bg-slate-950 border border-slate-800 rounded-lg px-2 text-[11px] text-slate-200"
                >
                  <option value="default">Polecane</option>
                  <option value="price_asc">Cena rosnąco</option>
                  <option value="price_desc">Cena malejąco</option>
                  <option value="hp_desc">Najmocniejsze KM</option>
                </select>
              </div>

              {activeTab === 'Motocykle' && (
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'Wszystkie drogowe (20)' },
                      { id: 'budget', label: 'Budżetowe i chińskie (8)' },
                      { id: 'brand', label: 'Markowe (12)' },
                    ] as const
                  ).map((sf) => (
                    <button
                      key={sf.id}
                      type="button"
                      onClick={() => setRoadSubFilter(sf.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                        roadSubFilter === sf.id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {sf.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {activeTab === 'Promocje' && promoAccessories.length > 0 && (
              <div className="p-2.5 rounded-xl bg-amber-950/25 border border-amber-500/30 space-y-2">
                <div className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Promocje na akcesoria
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {promoAccessories.map((acc) => (
                    <div
                      key={acc.id}
                      className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{acc.name}</div>
                        <div className="text-[11px] text-amber-300 font-black tabular-nums">
                          {formatPLN(acc.promoPrice!)}
                          <span className="text-[10px] line-through text-slate-500 ml-1.5">
                            {formatPLN(acc.price)}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddAccessory(acc.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-[10px] font-black shrink-0"
                      >
                        +Koszyk
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {tabModels.map((m) => {
                const stock = getMotoModelStock(save, m.id);
                const effPrice = m.promoPrice ?? m.basePrice;
                return (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => setInspectedModel(m)}
                      className="relative h-36 bg-white w-full text-left"
                    >
                      <MotoVehicleVisual modelId={m.id} className="w-full h-full" />
                      {m.promoTag && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black shadow">
                          {m.promoTag}
                        </span>
                      )}
                      <span className="absolute bottom-1.5 right-2 px-1.5 py-0.5 rounded bg-slate-900/85 text-white text-[9px] font-bold">
                        Stan: {stock} szt.
                      </span>
                    </button>

                    <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-bold text-amber-400 uppercase tracking-wide">
                          {m.categoryLabel}
                        </div>
                        <button
                          type="button"
                          onClick={() => setInspectedModel(m)}
                          className="text-xs font-extrabold text-white text-left hover:text-amber-300 transition"
                        >
                          {m.modelName}
                        </button>
                        {m.defaultEngine && (
                          <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums flex flex-wrap gap-x-2">
                            <span>{m.defaultEngine.displacementCc} cm³ ({m.defaultEngine.strokeType})</span>
                            <span>· {m.defaultEngine.hp} KM</span>
                            <span>· {m.defaultEngine.hasHomologation ? 'Homologacja' : 'Tor/Teren'}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-end justify-between gap-2 pt-1.5 border-t border-slate-800">
                        <div className="tabular-nums">
                          {m.promoPrice && (
                            <div className="text-[10px] line-through text-slate-500">
                              {formatPLN(m.basePrice)}
                            </div>
                          )}
                          <div className="text-sm font-black text-amber-300">{formatPLN(effPrice)}</div>
                        </div>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => handleQuickAddCart(m)}
                            disabled={stock <= 0}
                            className="min-h-[34px] px-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-[11px] font-bold"
                          >
                            +Koszyk
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfigModel(m)}
                            disabled={stock <= 0}
                            className="min-h-[34px] px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-[11px] font-black"
                          >
                            Konfiguruj
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {configModel && (
        <VehicleConfiguratorModal
          model={configModel}
          save={save}
          inPhysicalSalon={inPhysicalSalon}
          onUpdateSave={onUpdateSave}
          onClose={() => setConfigModel(null)}
          onNotify={notify}
        />
      )}
    </div>
  );

  if (embeddedMode) {
    return innerContent;
  }

  return (
    <div className="fixed inset-0 z-[110] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-5xl h-[92dvh] rounded-2xl border border-amber-500/35 shadow-2xl overflow-hidden flex flex-col">
        {innerContent}
      </div>
    </div>
  );
};
