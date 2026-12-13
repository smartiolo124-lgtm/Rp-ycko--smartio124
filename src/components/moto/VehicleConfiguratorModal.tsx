import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Check,
  CheckCircle2,
  CreditCard,
  Landmark,
  Package,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import { calculateMonthlyInstallment, formatPLN } from '../../game/catalog';
import {
  computeMotoConfigSpecs,
  getApplicablePacksForModel,
  MotoCatalogModel,
} from '../../game/motoCatalog';
import { addMotoToCart, checkoutMotoOrder, getMotoModelStock } from '../../game/motoEngine';
import type {
  MotoDeliveryMethod,
  MotoPaymentMethod,
  MotoStrokeType,
  SaveGame,
} from '../../game/types';
import { MotoVehicleVisual } from './MotoVehicleVisual';

interface VehicleConfiguratorModalProps {
  model: MotoCatalogModel;
  save: SaveGame;
  inPhysicalSalon?: boolean;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onNotify?: (msg: string, isError?: boolean) => void;
}

export const VehicleConfiguratorModal: React.FC<VehicleConfiguratorModalProps> = ({
  model,
  save,
  inPhysicalSalon = false,
  onUpdateSave,
  onClose,
  onNotify,
}) => {
  const initialEngine = model.defaultEngine || model.engineOptions?.[0];
  const [selectedEngineId, setSelectedEngineId] = useState<string | undefined>(initialEngine?.id);
  const [selectedStroke, setSelectedStroke] = useState<MotoStrokeType | undefined>(
    initialEngine?.strokeType
  );
  const [selectedColorId, setSelectedColorId] = useState<string>(model.defaultColorId);
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [selectedPackIds, setSelectedPackIds] = useState<string[]>([]);

  const [paymentMethod, setPaymentMethod] = useState<MotoPaymentMethod>('bank');
  const [installmentMonths, setInstallmentMonths] = useState<3 | 6 | 12 | 24>(12);
  const [deliveryMethod, setDeliveryMethod] = useState<MotoDeliveryMethod>(
    inPhysicalSalon ? 'pickup' : model.storeSource === 'emobility' ? 'standard' : 'pickup'
  );
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  const stock = getMotoModelStock(save, model.id);
  const applicablePacks = useMemo(() => getApplicablePacksForModel(model), [model]);

  const availableStrokes = useMemo(() => {
    if (model.isElectric || !model.engineOptions) return [];
    const set = new Set<MotoStrokeType>();
    for (const o of model.engineOptions) set.add(o.strokeType);
    return Array.from(set);
  }, [model]);

  const handleStrokeSelect = (stroke: MotoStrokeType) => {
    setSelectedStroke(stroke);
    if (!model.engineOptions) return;
    const match = model.engineOptions.find((e) => e.strokeType === stroke);
    if (match) setSelectedEngineId(match.id);
  };

  const handleEngineSelect = (engId: string) => {
    setSelectedEngineId(engId);
    const eng = model.engineOptions?.find((e) => e.id === engId);
    if (eng) setSelectedStroke(eng.strokeType);
  };

  const togglePack = (packId: string) => {
    setSelectedPackIds((prev) =>
      prev.includes(packId) ? prev.filter((id) => id !== packId) : [...prev, packId]
    );
  };

  const build = useMemo(
    () =>
      computeMotoConfigSpecs(model, {
        engineVariantId: selectedEngineId,
        colorId: selectedColorId,
        year: selectedYear,
        equipmentPackIds: selectedPackIds,
      }),
    [model, selectedEngineId, selectedColorId, selectedYear, selectedPackIds]
  );

  const deliveryFee =
    deliveryMethod === 'pickup' ? 0 : deliveryMethod === 'express' ? 39.99 : 19.99;
  const grandTotal = Math.round((build.totalPrice + deliveryFee) * 100) / 100;
  const estMonthly = calculateMonthlyInstallment(grandTotal, 10.9, installmentMonths);

  const handleAddToCart = () => {
    const next = addMotoToCart(save, {
      storeSource: model.storeSource,
      kind: 'vehicle',
      modelId: model.id,
      title: `${model.modelName} (${build.year})`,
      subtitle: `${build.engineVariantLabel} · ${build.colorName}${
        build.equipmentPackNames.length > 0 ? ` + ${build.equipmentPackNames.length} pak.` : ''
      }`,
      quantity: 1,
      unitPrice: build.totalPrice,
      configSnapshot: build,
    });
    onUpdateSave(next);
    const msg = `Dodano ${model.modelName} (${formatPLN(build.totalPrice)}) do koszyka!`;
    setFeedback({ text: msg });
    onNotify?.(msg, false);
  };

  const handleBuyNow = () => {
    const cartItem = {
      id: `direct_${Date.now()}`,
      storeSource: model.storeSource,
      kind: 'vehicle' as const,
      modelId: model.id,
      title: `${model.modelName} (${build.year})`,
      subtitle: `${build.engineVariantLabel} · ${build.colorName}`,
      quantity: 1,
      unitPrice: build.totalPrice,
      configSnapshot: build,
    };
    const res = checkoutMotoOrder(save, {
      storeSource: model.storeSource,
      items: [cartItem],
      deliveryMethod,
      paymentMethod,
      installmentMonths,
      clearStoreCart: false,
    });
    if (res.error) {
      setFeedback({ text: res.error, isError: true });
      onNotify?.(res.error, true);
      return;
    }
    onUpdateSave(res.nextState);
    const okMsg = res.message || 'Zamówienie zrealizowane!';
    setFeedback({ text: okMsg, isError: false });
    onNotify?.(okMsg, false);
  };

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-4xl max-h-[94dvh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-slate-950 border-b border-slate-800 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                KONFIGURUJ POJAZD
              </span>
              <span className="text-xs text-slate-400 truncate">{model.categoryLabel}</span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-white truncate mt-0.5">
              {model.modelName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
            aria-label="Zamknij konfigurator"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Studio 5-angle gallery + Tech telemetry */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="rounded-xl overflow-hidden border border-slate-700 bg-white shadow-inner h-56 sm:h-64">
              <MotoVehicleVisual
                modelId={model.id}
                colorHex={build.colorHex}
                showAngles={true}
                className="w-full h-full"
              />
            </div>

            {/* Technical spec readout */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <span className="font-bold text-slate-300 flex items-center gap-1.5">
                  {model.isElectric ? (
                    <Zap className="w-3.5 h-3.5 text-cyan-400" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  )}
                  Specyfikacja konfiguracji
                </span>
                <span className="text-[11px] font-semibold text-emerald-400">
                  Stan: {stock} szt.
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 tabular-nums">
                <div className="bg-slate-900 rounded-lg p-2">
                  <div className="text-[10px] text-slate-400">Moc silnika</div>
                  <div className="font-bold text-white">
                    {build.specsApproximate ? 'ok. ' : ''}
                    {build.hp} KM ({build.kw} kW)
                  </div>
                </div>
                <div className="bg-slate-900 rounded-lg p-2">
                  <div className="text-[10px] text-slate-400">Prędkość maks.</div>
                  <div className="font-bold text-white">
                    {build.specsApproximate ? 'ok. ' : ''}
                    {build.topSpeedKmh} km/h
                  </div>
                </div>
                <div className="bg-slate-900 rounded-lg p-2">
                  <div className="text-[10px] text-slate-400">Moment / Masa</div>
                  <div className="font-bold text-white">
                    {build.torqueNm} Nm · {build.weightKg} kg
                  </div>
                </div>
                <div className="bg-slate-900 rounded-lg p-2">
                  <div className="text-[10px] text-slate-400">
                    {model.isElectric ? 'Zużycie energii' : 'Spalanie'}
                  </div>
                  <div className="font-bold text-white">{build.fuelConsumptionLabel}</div>
                </div>
              </div>

              {model.isElectric && model.evSpecs && (
                <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px] text-slate-300">
                  <div>Bateria: {model.evSpecs.batteryVoltageV}V · {model.evSpecs.batteryCapacityWh} Wh</div>
                  <div>Zasięg: ok. {model.evSpecs.rangeKm} km</div>
                  <div>Ładowanie: {model.evSpecs.chargingTimeHours}</div>
                  <div>Moc nom./max: {model.evSpecs.nominalPowerW}/{model.evSpecs.peakPowerW}W</div>
                </div>
              )}

              <div className="pt-1.5 border-t border-slate-800 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Wymagane uprawnienia:</span>
                  <span className="font-bold text-sky-300">{build.requiredLicense}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Homologacja drogowa:</span>
                  <span
                    className={`font-bold flex items-center gap-1 ${
                      build.hasHomologation ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {build.hasHomologation ? (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5" /> TAK
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" /> NIE (Tor / Teren)
                      </>
                    )}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Kategoria: <span className="text-slate-200">{build.homologationCategory}</span> · Rejestracja PL:{' '}
                  <span className="font-semibold text-slate-200">
                    {build.canRegisterInPoland ? 'Tak (tablice + OC)' : 'Nie'}
                  </span>
                </div>
                {build.specsApproximate && (
                  <div className="text-[10px] text-amber-300/90 pt-0.5">
                    * Parametry wybranego wariantu pojemnościowego mają charakter orientacyjny („ok.”).
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Configurator controls + Checkout */}
          <div className="lg:col-span-7 flex flex-col gap-3.5">
            {/* Engine displacement + 2T/4T */}
            {!model.isElectric && model.engineOptions && model.engineOptions.length > 0 && (
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wide text-slate-200">
                    1. Pojemność silnika i jednostka napędowa
                  </span>
                  {availableStrokes.length > 1 && (
                    <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-700">
                      {availableStrokes.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleStrokeSelect(st)}
                          className={`px-2.5 py-1 text-xs font-bold rounded-md transition ${
                            selectedStroke === st
                              ? 'bg-amber-500 text-slate-950'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          Silnik {st}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {model.engineOptions.map((eng) => {
                    const active = build.engineVariantId === eng.id;
                    const priceVal = eng.priceOverridePln ?? model.basePrice + (eng.priceDeltaPln || 0);
                    return (
                      <button
                        key={eng.id}
                        type="button"
                        onClick={() => handleEngineSelect(eng.id)}
                        className={`min-h-[44px] text-left px-3 py-2 rounded-xl border transition flex items-center justify-between gap-2 ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">
                            {eng.displacementCc} cm³ · {eng.strokeType}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {eng.approximate ? 'ok. ' : ''}
                            {eng.hp} KM · {eng.requiredLicense}
                          </div>
                        </div>
                        <div className="text-xs font-extrabold text-amber-300 tabular-nums shrink-0">
                          {formatPLN(priceVal)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Color & Year */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wide text-slate-200 mb-2">
                  Kolor nadwozia
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {model.colors.map((c) => {
                    const active = build.colorId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedColorId(c.id)}
                        className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition ${
                          active
                            ? 'bg-slate-800 border-amber-400 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span className="truncate max-w-[110px]">{c.name.split(' ')[0]}</span>
                        {c.priceDelta > 0 && (
                          <span className="text-[10px] text-amber-300">+{c.priceDelta}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-extrabold uppercase tracking-wide text-slate-200 mb-2">
                  Rocznik produkcji
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[2026, 2025, 2024].map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setSelectedYear(yr)}
                      className={`min-h-[40px] rounded-lg border text-xs font-bold transition ${
                        selectedYear === yr
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {yr}
                      <span className="block text-[9px] font-normal text-slate-400">
                        {yr === 2026 ? 'Nowy' : yr === 2025 ? '-5%' : '-10%'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Equipment Packs */}
            {applicablePacks.length > 0 && (
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wide text-slate-200">
                  Wyposażenie dodatkowe i pakiety
                </div>
                <div className="space-y-1.5">
                  {applicablePacks.map((p) => {
                    const checked = selectedPackIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => togglePack(p.id)}
                        className={`w-full text-left p-2.5 rounded-xl border transition flex items-start justify-between gap-2 ${
                          checked
                            ? 'bg-emerald-500/15 border-emerald-400/70'
                            : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <div
                            className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                              checked
                                ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                                : 'border-slate-600'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" />}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-white">{p.name}</div>
                            <div className="text-[11px] text-slate-400 leading-snug">
                              {p.description}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs font-extrabold text-amber-300 shrink-0 tabular-nums">
                          +{formatPLN(p.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Payment & Delivery */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-300 mb-1.5">Metoda płatności</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('bank')}
                      className={`min-h-[40px] px-2 py-1.5 rounded-lg border text-[11px] font-bold flex flex-col items-center justify-center gap-0.5 ${
                        paymentMethod === 'bank'
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      <Landmark className="w-3.5 h-3.5" />
                      mBank
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('installments')}
                      className={`min-h-[40px] px-2 py-1.5 rounded-lg border text-[11px] font-bold flex flex-col items-center justify-center gap-0.5 ${
                        paymentMethod === 'installments'
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      Raty
                    </button>
                    {inPhysicalSalon && model.storeSource === 'motocenter' && (
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('cash')}
                        className={`min-h-[40px] px-2 py-1.5 rounded-lg border text-[11px] font-bold flex flex-col items-center justify-center gap-0.5 ${
                          paymentMethod === 'cash'
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        <Banknote className="w-3.5 h-3.5" />
                        Gotówka
                      </button>
                    )}
                  </div>
                  {paymentMethod === 'installments' && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {([3, 6, 12, 24] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setInstallmentMonths(m)}
                          className={`px-2 py-1 rounded text-[11px] font-bold border ${
                            installmentMonths === m
                              ? 'bg-amber-500 text-slate-950 border-amber-400'
                              : 'bg-slate-900 border-slate-700 text-slate-300'
                          }`}
                        >
                          {m} mies.
                        </button>
                      ))}
                      <div className="w-full text-[11px] text-amber-300 font-semibold mt-0.5 tabular-nums">
                        Rata: ok. {formatPLN(estMonthly)} / mies.
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <div className="text-xs font-bold text-slate-300 mb-1.5">Dostawa / Odbiór</div>
                  <div className="space-y-1">
                    {(
                      [
                        { id: 'standard', label: 'Kurier Standard (1–3 dni)', fee: '19,99 zł' },
                        { id: 'express', label: 'Kurier Express (24h)', fee: '39,99 zł' },
                        ...(model.storeSource === 'motocenter'
                          ? [{ id: 'pickup', label: 'Odbiór osobisty w salonie', fee: '0 zł' }]
                          : []),
                      ] as const
                    ).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDeliveryMethod(d.id as MotoDeliveryMethod)}
                        className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center justify-between ${
                          deliveryMethod === d.id
                            ? 'bg-emerald-500/15 border-emerald-400 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          {d.id === 'pickup' ? (
                            <Package className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <Truck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                          )}
                          {d.label}
                        </span>
                        <span className="font-bold shrink-0">{d.fee}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {feedback && (
              <div
                className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                  feedback.isError
                    ? 'bg-rose-950/70 border-rose-500/60 text-rose-200'
                    : 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
                }`}
              >
                {feedback.isError ? (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Footer Bar */}
        <div className="px-4 py-3 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <div className="text-[11px] text-slate-400">
              Cena końcowa {deliveryFee > 0 ? `(z dostawą ${formatPLN(deliveryFee)})` : '(odbiór 0 zł)'}
            </div>
            <div className="text-lg sm:text-xl font-black text-amber-300 tabular-nums">
              {formatPLN(grandTotal)}
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={stock <= 0}
              className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 border border-slate-600 transition"
            >
              <ShoppingCart className="w-4 h-4" />
              Do koszyka
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              disabled={stock <= 0}
              className="flex-1 sm:flex-initial min-h-[44px] px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition"
            >
              {paymentMethod === 'installments' ? 'Weź na raty' : 'Kup teraz'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
