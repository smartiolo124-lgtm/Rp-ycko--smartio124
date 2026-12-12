import React, { useMemo, useState } from 'react';
import {
  Backpack,
  Bike,
  CheckCircle2,
  Clock,
  CreditCard,
  Flame,
  Minus,
  Plus,
  Refrigerator,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { formatPLN } from '../../game/catalog';
import {
  consumeFridgeItem,
  getBackpackCount,
  getFridgeCount,
  getPlayerBackpack,
  getPlayerFridge,
  getRealEstateState,
  orderUberFoodCart,
  UberFoodDeliveryTarget,
  useBackpackItem,
} from '../../game/engine';
import {
  getPropertyById,
  getUberFoodRestaurantById,
  getZabkaItemById,
  MAX_BACKPACK_CAPACITY,
  MAX_FRIDGE_CAPACITY,
  UBER_FOOD_RESTAURANTS,
  UberFoodRestaurantId,
  ZabkaItemSpec,
} from '../../game/realEstate';
import { SaveGame } from '../../game/types';

interface PhoneUberFoodAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
}

export const PhoneUberFoodApp: React.FC<PhoneUberFoodAppProps> = ({
  save,
  onUpdateSave,
}) => {
  const [activeTab, setActiveTab] = useState<'order' | 'pantry'>('order');
  const [selectedRestaurantId, setSelectedRestaurantId] =
    useState<UberFoodRestaurantId>('smash_burger');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [deliveryTarget, setDeliveryTarget] =
    useState<UberFoodDeliveryTarget>('eat_now');
  const [tipPln, setTipPln] = useState<number>(0);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const selectedRestaurant = useMemo(
    () => getUberFoodRestaurantById(selectedRestaurantId),
    [selectedRestaurantId]
  );

  const bankBalance =
    typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const restLevel = Math.round(
    typeof save.restLevel === 'number' ? save.restLevel : 92
  );
  const energyLevel = Math.round(save.energy || 0);
  const stressLevel = Math.round(save.stress || 0);
  const intoxLevel = Math.round(save.intoxicationLevel || 0);
  const backpackCount = getBackpackCount(save);
  const fridgeCount = getFridgeCount(save);
  const homeProp = getPropertyById(getRealEstateState(save).propertyId);

  const handleSelectRestaurant = (id: UberFoodRestaurantId) => {
    if (id !== selectedRestaurantId) {
      setSelectedRestaurantId(id);
      setCart({});
      setFeedback(null);
    }
  };

  const menuItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const rawIds = selectedRestaurant.itemIds;
    const specs = rawIds
      .map((id) => getZabkaItemById(id))
      .filter((s): s is ZabkaItemSpec => Boolean(s));
    if (!q) return specs;
    return specs.filter((s) =>
      `${s.name} ${s.description} ${s.effectSummary}`.toLowerCase().includes(q)
    );
  }, [selectedRestaurant, searchQuery]);

  const cartEntries = useMemo(() => {
    return Object.entries(cart)
      .map(([itemId, quantity]) => ({
        spec: getZabkaItemById(itemId),
        itemId,
        quantity,
      }))
      .filter(
        (e): e is { spec: ZabkaItemSpec; itemId: string; quantity: number } =>
          Boolean(e.spec) && e.quantity > 0
      );
  }, [cart]);

  const cartSummary = useMemo(() => {
    const totalQty = cartEntries.reduce((sum, e) => sum + e.quantity, 0);
    const subtotal =
      Math.round(
        cartEntries.reduce((sum, e) => sum + e.spec.price * e.quantity, 0) * 100
      ) / 100;
    const deliveryFee =
      totalQty === 0
        ? 0
        : subtotal >= selectedRestaurant.freeDeliveryFrom
          ? 0
          : selectedRestaurant.deliveryFee;
    const totalCost =
      Math.round((subtotal + deliveryFee + (totalQty > 0 ? tipPln : 0)) * 100) /
      100;
    const totalRestGain = cartEntries.reduce(
      (sum, e) => sum + Math.max(0, e.spec.restDelta) * e.quantity,
      0
    );
    const totalEnergyGain = cartEntries.reduce(
      (sum, e) => sum + Math.max(0, e.spec.energyDelta) * e.quantity,
      0
    );
    const totalStressDrop = cartEntries.reduce(
      (sum, e) => sum + Math.min(0, e.spec.stressDelta) * e.quantity,
      0
    );
    const totalIntoxDrop = cartEntries.reduce(
      (sum, e) => sum + Math.min(0, e.spec.intoxDelta) * e.quantity,
      0
    );
    return {
      totalQty,
      subtotal,
      deliveryFee,
      totalCost,
      totalRestGain,
      totalEnergyGain,
      totalStressDrop,
      totalIntoxDrop,
    };
  }, [cartEntries, selectedRestaurant, tipPln]);

  const updateCartItem = (itemId: string, delta: number) => {
    setCart((prev) => {
      const cur = prev[itemId] || 0;
      const next = Math.max(0, Math.min(12, cur + delta));
      const copy = { ...prev };
      if (next <= 0) {
        delete copy[itemId];
      } else {
        copy[itemId] = next;
      }
      return copy;
    });
  };

  const handleCheckoutOrder = () => {
    const res = orderUberFoodCart(
      save,
      selectedRestaurant.id,
      cartEntries.map((e) => ({ itemId: e.itemId, quantity: e.quantity })),
      {
        paymentMethod: 'bank',
        deliveryTarget,
        tipPln,
      }
    );
    if (res.error) {
      setFeedback({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setCart({});
    setFeedback({
      ok: true,
      text: res.message || 'Zamówienie UberFood zostało dostarczone!',
    });
  };

  const backpackFoodItems = useMemo(() => {
    return getPlayerBackpack(save)
      .map((s) => ({
        stack: s,
        spec: getZabkaItemById(s.itemId),
      }))
      .filter(
        (
          x
        ): x is {
          stack: { itemId: string; quantity: number };
          spec: ZabkaItemSpec;
        } =>
          Boolean(x.spec) &&
          x.stack.quantity > 0 &&
          (x.spec?.category === 'food' || x.spec?.category === 'drinks')
      );
  }, [save]);

  const fridgeFoodItems = useMemo(() => {
    return getPlayerFridge(save)
      .map((s) => ({
        stack: s,
        spec: getZabkaItemById(s.itemId),
      }))
      .filter(
        (
          x
        ): x is {
          stack: { itemId: string; quantity: number };
          spec: ZabkaItemSpec;
        } =>
          Boolean(x.spec) &&
          x.stack.quantity > 0 &&
          (x.spec?.category === 'food' || x.spec?.category === 'drinks')
      );
  }, [save]);

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-100 select-none">
      {/* Top UberFood Brand Header */}
      <div className="shrink-0 bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-950 border-b border-emerald-500/30 px-3.5 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 shadow-md shrink-0">
              <UtensilsCrossed className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm font-black tracking-tight text-white">
                  Uber<span className="text-emerald-400">Food</span>
                </span>
                <span className="rounded-md bg-emerald-500/20 border border-emerald-400/40 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                  24/7 PL
                </span>
              </div>
              <p className="text-[10px] text-slate-400 truncate">
                📍 Dostawa: {homeProp.shortName}
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <p className="font-mono text-[11px] font-bold text-emerald-400 tabular-nums">
              💳 {formatPLN(bankBalance)}
            </p>
            <p className="text-[9px] text-slate-400">
              Płatność: mBank / BLIK
            </p>
          </div>
        </div>

        {/* Player Live Condition Strip */}
        <div className="grid grid-cols-4 gap-1 rounded-xl border border-slate-800 bg-slate-900/90 p-1.5 text-[10px]">
          <div className="flex flex-col items-center">
            <span className="text-slate-400">Wypocz.</span>
            <span
              className={`font-mono font-bold tabular-nums ${
                restLevel < 40 ? 'text-rose-400' : 'text-emerald-300'
              }`}
            >
              ⚡ {restLevel}%
            </span>
          </div>
          <div className="flex flex-col items-center border-l border-slate-800">
            <span className="text-slate-400">Energia</span>
            <span className="font-mono font-bold text-sky-300 tabular-nums">
              🔋 {energyLevel}%
            </span>
          </div>
          <div className="flex flex-col items-center border-l border-slate-800">
            <span className="text-slate-400">Stres</span>
            <span
              className={`font-mono font-bold tabular-nums ${
                stressLevel >= 70 ? 'text-rose-400' : 'text-amber-300'
              }`}
            >
              😰 {stressLevel}%
            </span>
          </div>
          <div className="flex flex-col items-center border-l border-slate-800">
            <span className="text-slate-400">Alkohol</span>
            <span
              className={`font-mono font-bold tabular-nums ${
                intoxLevel >= 20 ? 'text-rose-300' : 'text-slate-300'
              }`}
            >
              🍺 {intoxLevel}%
            </span>
          </div>
        </div>

        {/* Main Navigation Tabs */}
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-900 p-1 border border-slate-800 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('order')}
            className={`rounded-lg py-1.5 px-2 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'order'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Bike className="w-3.5 h-3.5 shrink-0" />
            <span>Restauracje ({UBER_FOOD_RESTAURANTS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pantry')}
            className={`rounded-lg py-1.5 px-2 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'pantry'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span>
              Moje Jedzenie ({backpackFoodItems.length + fridgeFoodItems.length})
            </span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`mx-3 mt-2 rounded-xl border px-3 py-2 text-[11px] font-medium flex items-start justify-between gap-2 ${
            feedback.ok
              ? 'border-emerald-500/50 bg-emerald-950/90 text-emerald-100'
              : 'border-rose-500/50 bg-rose-950/90 text-rose-100'
          }`}
        >
          <span className="leading-snug">{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[10px] text-slate-300 hover:text-white shrink-0 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Scrollable Content */}
      {activeTab === 'order' ? (
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {/* Restaurant Cards Horizontal / Grid Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-slate-300">
                Wybierz restaurację:
              </span>
              <span className="text-[10px] text-emerald-400 font-medium">
                Darmowa dostawa od {formatPLN(selectedRestaurant.freeDeliveryFrom)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {UBER_FOOD_RESTAURANTS.map((r) => {
                const isSelected = r.id === selectedRestaurant.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleSelectRestaurant(r.id)}
                    className={`text-left rounded-xl border p-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-emerald-400 bg-emerald-950/50 shadow-md ring-1 ring-emerald-400/40'
                        : 'border-slate-800 bg-slate-900/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-base leading-none">{r.emoji}</span>
                      <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                        <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                        {r.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] font-bold text-white truncate">
                      {r.name}
                    </p>
                    <p className="text-[9px] text-slate-400 truncate">
                      {r.cuisine}
                    </p>
                    <div className="mt-1 flex items-center justify-between text-[9px] text-slate-300 font-mono">
                      <span className="inline-flex items-center gap-0.5 text-emerald-300">
                        <Clock className="w-2.5 h-2.5" />
                        {r.etaLabel}
                      </span>
                      <span>🛵 {formatPLN(r.deliveryFee)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Restaurant Hero Banner & Search */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-2.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>{selectedRestaurant.emoji}</span>
                  <span>{selectedRestaurant.name}</span>
                </h3>
                <p className="text-[10px] text-slate-400 leading-relaxed mt-0.5">
                  {selectedRestaurant.description}
                </p>
              </div>
              <span className="shrink-0 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-mono font-bold text-emerald-300">
                {selectedRestaurant.etaLabel}
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Szukaj dania w menu..."
                className="w-full rounded-lg border border-slate-800 bg-slate-950 pl-8 pr-3 py-1.5 text-[11px] text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Menu Items List */}
          <div className="space-y-2">
            {menuItems.map((item) => {
              const qty = cart[item.id] || 0;
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-2.5 transition-colors ${
                    qty > 0
                      ? 'border-emerald-500/60 bg-emerald-950/25'
                      : 'border-slate-800 bg-slate-900/75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 border border-slate-700 text-lg shrink-0">
                        {item.icon}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white leading-snug">
                          {item.name}
                        </p>
                        <p className="text-[10px] text-slate-400 leading-snug mt-0.5">
                          {item.description}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold text-emerald-400 shrink-0 tabular-nums">
                      {formatPLN(item.price)}
                    </span>
                  </div>

                  {/* Stat Badges & Add/Remove Controls */}
                  <div className="mt-2 pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1 text-[9px] font-mono">
                      {item.restDelta > 0 && (
                        <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-emerald-300 font-bold">
                          +{item.restDelta}% Wypocz.
                        </span>
                      )}
                      {item.energyDelta > 0 && (
                        <span className="rounded bg-sky-500/15 border border-sky-500/30 px-1.5 py-0.5 text-sky-300 font-bold">
                          +{item.energyDelta} Energii
                        </span>
                      )}
                      {item.stressDelta < 0 && (
                        <span className="rounded bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 text-amber-300 font-bold">
                          {item.stressDelta} Stres
                        </span>
                      )}
                      {item.intoxDelta < 0 && (
                        <span className="rounded bg-purple-500/15 border border-purple-500/30 px-1.5 py-0.5 text-purple-300 font-bold">
                          {item.intoxDelta}% Alk.
                        </span>
                      )}
                    </div>

                    <div className="inline-flex items-center gap-1.5 shrink-0">
                      {qty > 0 ? (
                        <>
                          <button
                            type="button"
                            onClick={() => updateCartItem(item.id, -1)}
                            className="h-7 w-7 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-5 text-center font-mono text-xs font-bold text-emerald-300 tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartItem(item.id, 1)}
                            className="h-7 w-7 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => updateCartItem(item.id, 1)}
                          className="h-7 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 text-[11px] font-bold text-white inline-flex items-center gap-1 cursor-pointer shadow"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Dodaj</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* TAB 2: MOJE JEDZENIE (PLECAK & LODÓWKA) */
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {/* Backpack Section */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Backpack className="w-3.5 h-3.5 text-amber-400" />
                <span>W Plecaku ({backpackCount}/{MAX_BACKPACK_CAPACITY})</span>
              </span>
              <span className="text-[10px] text-slate-400">
                Gotowe do zjedzenia od ręki
              </span>
            </div>

            {backpackFoodItems.length === 0 ? (
              <p className="text-[11px] text-slate-400 py-2">
                Brak jedzenia i napojów w plecaku. Zamów dostawę z UberFood!
              </p>
            ) : (
              <div className="space-y-1.5">
                {backpackFoodItems.map(({ stack, spec }) => (
                  <div
                    key={spec.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-base">{spec.icon}</span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-white truncate">
                          {spec.name}{' '}
                          <span className="font-mono text-emerald-400">
                            ×{stack.quantity}
                          </span>
                        </p>
                        <p className="text-[9px] text-slate-400 truncate">
                          {spec.effectSummary}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const res = useBackpackItem(save, spec.id);
                        if (res.error) {
                          setFeedback({ ok: false, text: res.error });
                        } else {
                          onUpdateSave(res.nextState);
                          setFeedback({
                            ok: true,
                            text: res.message || `Spożyto: ${spec.name}`,
                          });
                        }
                      }}
                      className="shrink-0 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer"
                    >
                      {spec.actionVerb}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Home Fridge Section */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Refrigerator className="w-3.5 h-3.5 text-cyan-400" />
                <span>
                  Lodówka w domu ({fridgeCount}/{MAX_FRIDGE_CAPACITY})
                </span>
              </span>
              <span className="text-[10px] text-slate-400">
                Zapasy w mieszkaniu
              </span>
            </div>

            {fridgeFoodItems.length === 0 ? (
              <p className="text-[11px] text-slate-400 py-2">
                Twoja lodówka jest pusta. Wybierz opcję „🧊 Do lodówki” przy zamówieniu w UberFood!
              </p>
            ) : (
              <div className="space-y-1.5">
                {fridgeFoodItems.map(({ stack, spec }) => (
                  <div
                    key={spec.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-base">{spec.icon}</span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-white truncate">
                          {spec.name}{' '}
                          <span className="font-mono text-cyan-400">
                            ×{stack.quantity}
                          </span>
                        </p>
                        <p className="text-[9px] text-slate-400 truncate">
                          {spec.effectSummary}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const res = consumeFridgeItem(save, spec.id);
                        if (res.error) {
                          setFeedback({ ok: false, text: res.error });
                        } else {
                          onUpdateSave(res.nextState);
                          setFeedback({
                            ok: true,
                            text: res.message || `Spożyto z lodówki: ${spec.name}`,
                          });
                        }
                      }}
                      className="shrink-0 rounded-lg bg-cyan-600 hover:bg-cyan-500 px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer"
                    >
                      {spec.actionVerb}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sticky Bottom Checkout Bar when Cart has items */}
      {activeTab === 'order' && cartSummary.totalQty > 0 && (
        <div className="shrink-0 border-t border-emerald-500/40 bg-slate-900/98 p-3 space-y-2 shadow-2xl">
          {/* Row 1: Delivery Target Selector (Zjedz od razu | Do plecaka | Do lodówki) */}
          <div className="grid grid-cols-3 gap-1 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setDeliveryTarget('eat_now')}
              className={`rounded-lg border py-1.5 px-1.5 flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                deliveryTarget === 'eat_now'
                  ? 'border-emerald-400 bg-emerald-600 text-white'
                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:text-white'
              }`}
            >
              <Flame className="w-3 h-3 shrink-0" />
              <span>Zjedz teraz</span>
            </button>
            <button
              type="button"
              onClick={() => setDeliveryTarget('backpack')}
              className={`rounded-lg border py-1.5 px-1.5 flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                deliveryTarget === 'backpack'
                  ? 'border-amber-400 bg-amber-600 text-white'
                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:text-white'
              }`}
            >
              <Backpack className="w-3 h-3 shrink-0" />
              <span>Plecak ({backpackCount}/{MAX_BACKPACK_CAPACITY})</span>
            </button>
            <button
              type="button"
              onClick={() => setDeliveryTarget('fridge')}
              className={`rounded-lg border py-1.5 px-1.5 flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                deliveryTarget === 'fridge'
                  ? 'border-cyan-400 bg-cyan-600 text-white'
                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:text-white'
              }`}
            >
              <Refrigerator className="w-3 h-3 shrink-0" />
              <span>Lodówka ({fridgeCount}/{MAX_FRIDGE_CAPACITY})</span>
            </button>
          </div>

          {/* Row 2: Payment Method & Optional Courier Tip */}
          <div className="flex items-center justify-between gap-1.5 text-[10px]">
            <div className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-950/50 px-2.5 py-1 font-bold text-sky-300">
              <CreditCard className="w-3 h-3 shrink-0" />
              <span>mBank / BLIK</span>
            </div>

            <div className="inline-flex items-center gap-1">
              <span className="text-slate-400">Napiwek:</span>
              {[0, 5, 10].map((tip) => (
                <button
                  key={tip}
                  type="button"
                  onClick={() => setTipPln(tip)}
                  className={`rounded-md px-1.5 py-0.5 font-mono font-bold cursor-pointer ${
                    tipPln === tip
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {tip === 0 ? '0 zł' : `+${tip} zł`}
                </button>
              ))}
            </div>
          </div>

          {/* Row 3: Expected Regeneration Preview & Order Button */}
          <div className="flex items-center justify-between gap-2 text-[10px] text-slate-300">
            <div className="flex flex-wrap items-center gap-1.5 font-mono">
              <span className="text-emerald-300 font-bold">
                +{cartSummary.totalRestGain}% Wypocz.
              </span>
              <span className="text-sky-300 font-bold">
                +{cartSummary.totalEnergyGain} Energii
              </span>
              {cartSummary.totalStressDrop < 0 && (
                <span className="text-amber-300 font-bold">
                  {cartSummary.totalStressDrop} Stres
                </span>
              )}
              {cartSummary.deliveryFee === 0 ? (
                <span className="text-emerald-400">· Dostawa 0 zł</span>
              ) : (
                <span className="text-slate-400">
                  · Dostawa {formatPLN(cartSummary.deliveryFee)}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setCart({})}
              title="Wyczyść koszyk"
              className="p-1 rounded-lg text-slate-400 hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleCheckoutOrder}
            className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 py-2.5 px-3 text-xs font-black text-white shadow-lg flex items-center justify-between gap-2 cursor-pointer transition-colors"
          >
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Zamów ({cartSummary.totalQty} szt. ·{' '}
                {deliveryTarget === 'eat_now'
                  ? 'Zjedz od razu'
                  : deliveryTarget === 'backpack'
                    ? 'Do plecaka'
                    : 'Do lodówki'}
                )
              </span>
            </span>
            <span className="font-mono text-sm tabular-nums">
              {formatPLN(cartSummary.totalCost)}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
