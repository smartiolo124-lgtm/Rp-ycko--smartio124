import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  Fuel,
  MapPin,
  PackageCheck,
  ShieldBan,
  Truck,
  Zap,
} from 'lucide-react';
import { formatPLN } from '../../game/catalog';
import { SaveGame } from '../../game/types';
import {
  calculateVanFreightProfitability,
  executeVanFreightOrder,
  getOwnedCarCargoProfile,
  VAN_FREIGHT_ORDERS,
  validateVanForFreight,
  VanFreightOrder,
} from '../../game/vanFreight';

interface VanFreightTabProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onNotify: (type: 'ok' | 'err', text: string) => void;
}

function fmtDec(val: number): string {
  return val.toFixed(2).replace('.', ',');
}

export const VanFreightTab: React.FC<VanFreightTabProps> = ({
  save,
  onUpdateSave,
  onNotify,
}) => {
  const ownedCars = save.ownedCars || [];

  const defaultCarId = useMemo(() => {
    const firstVanOrBus = ownedCars.find((c) => {
      const p = getOwnedCarCargoProfile(c);
      return p.isDeliveryVan || (p.isPassengerVariant && (c.seatsCount ?? 0) >= 7);
    });
    return firstVanOrBus?.id ?? ownedCars[0]?.id ?? '';
  }, [ownedCars]);

  const [selectedCarId, setSelectedCarId] = useState<string>(defaultCarId);

  useEffect(() => {
    if (save.selectedCarId && ownedCars.some((c) => c.id === save.selectedCarId)) {
      setSelectedCarId(save.selectedCarId);
    }
  }, [save.selectedCarId, ownedCars]);

  const activeCar = useMemo(
    () => ownedCars.find((c) => c.id === selectedCarId) ?? ownedCars[0] ?? null,
    [ownedCars, selectedCarId]
  );

  const activeProfile = useMemo(
    () => (activeCar ? getOwnedCarCargoProfile(activeCar) : null),
    [activeCar]
  );

  const handleDispatch = (order: VanFreightOrder) => {
    if (!activeCar) {
      onNotify('err', 'Najpierw kup lub wynajmij busa / furgon dostawczy (np. w AutoLokale lub VanMarket).');
      return;
    }
    const res = executeVanFreightOrder(save, activeCar.id, order);
    if (res.error) {
      onNotify('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) {
      onNotify('ok', res.message);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-md bg-sky-100 dark:bg-sky-950/60 px-2.5 py-1 text-[11px] font-bold text-sky-700 dark:text-sky-300">
              <Truck className="w-3.5 h-3.5" />
              Giełda Furgonów do 3,5 t (MAN · Toyota · Kia · Maxus & Używane)
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Zlecenia transportowe dla samochodów dostawczych
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              System obsługuje zarówno pojazdy kupione, jak i <strong className="text-slate-900 dark:text-slate-100">wynajęte (np. busy 9-os. oraz furgony z AutoLokale / VanMarket)</strong>. Automatycznie weryfikujemy wymiary paki, ładowność oraz dopuszczenie na trasy krajowe i <strong className="text-sky-600 dark:text-sky-400">paczki za granicę</strong>.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 shrink-0 text-xs">
            <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2">
              <div className="flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-300">
                <Zap className="w-3.5 h-3.5" />
                Koszt EV: ~0,32 zł/km
              </div>
              <div className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                +15% stawki w SCT
              </div>
            </div>
            <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 px-3 py-2">
              <div className="flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300">
                <Fuel className="w-3.5 h-3.5" />
                Koszt Diesel: ~0,74 zł/km
              </div>
              <div className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
                Wyższa ładowność w trasie
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Vehicle Selector */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            1. Wybierz pojazd z garażu do załadunku (własny lub wynajęty)
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Pojazdy w garażu: {ownedCars.length}
          </span>
        </div>

        {ownedCars.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 p-5 text-center space-y-1.5">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Nie posiadasz jeszcze żadnego pojazdu w garażu
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kup furgon w salonie / na OLX albo wynajmij busa lub dostawczaka w aplikacji telefon → AutoLokale / VanMarket, aby wozić paczki w kraju i za granicę.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {ownedCars.map((car) => {
              const p = getOwnedCarCargoProfile(car);
              const isSelected = activeCar?.id === car.id;
              return (
                <button
                  key={car.id}
                  type="button"
                  onClick={() => setSelectedCarId(car.id)}
                  className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 ring-2 ring-blue-500/30'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                        {car.config.brand} {car.config.modelName} ({car.year})
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {p.cargoVariantLabel} · {car.plateNumber}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1 justify-end">
                      {save.selectedCarId === car.id && (
                        <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Wybrany w scenerii
                        </span>
                      )}
                      {car.isRental && (
                        <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                          Wynajęty
                        </span>
                      )}
                      {p.isElectric && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          ⚡ Elektryczny
                        </span>
                      )}
                      {p.isPassengerVariant ? (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                          {(car.seatsCount ?? 0) >= 7 ? 'Bus 9-os.' : 'Wersja osobowa'}
                        </span>
                      ) : p.isDeliveryVan ? (
                        <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                          Furgon
                        </span>
                      ) : (
                        <span className="rounded bg-slate-500/15 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                          Osobowe
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                    <span>
                      Paka:{' '}
                      <strong>
                        {p.isPassengerVariant
                          ? 'Nie dotyczy'
                          : p.isDeliveryVan
                            ? `${p.cargoSpecsApproximate ? 'ok. ' : ''}${p.cargoVolumeM3.toFixed(2).replace('.', ',')} m³`
                            : 'Brak paki cargo'}
                      </strong>
                    </span>
                    {p.isDeliveryVan && typeof p.cargoLengthM === 'number' && typeof p.cargoWidthM === 'number' && typeof p.cargoHeightM === 'number' && (
                      <span>
                        {fmtDec(p.cargoLengthM)} × {fmtDec(p.cargoWidthM)} × {fmtDec(p.cargoHeightM)} m
                      </span>
                    )}
                    {p.isDeliveryVan && (
                      <span>Ładowność: {p.payloadKg} kg</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Vehicle Cargo Summary Bar */}
        {activeCar && activeProfile && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5">
            {activeProfile.isPassengerVariant ? (
              <div className="flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong>
                    {activeCar.config.brand} {activeCar.config.modelName} — {(activeCar.seatsCount ?? 0) >= 7 ? 'Bus osobowy' : 'Wersja osobowa'}.
                  </strong>{' '}
                  {(activeCar.seatsCount ?? 0) >= 7
                    ? 'Po złożeniu tylnych siedzeń może realizować zagraniczne kursy z paczkami (Czechy / Niemcy). Ciężkie zlecenia paletowe wymagają zamkniętego furgonu cargo.'
                    : 'Ten model służy do przewozu pasażerów, nie jest standardowym furgonem dostawczym i nie może realizować zleceń cargo.'}
                </div>
              </div>
            ) : !activeProfile.isDeliveryVan ? (
              <div className="flex items-start gap-2.5 text-xs text-amber-700 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong>
                    {activeCar.config.brand} {activeCar.config.modelName} to auto osobowe.
                  </strong>{' '}
                  Do podjęcia zleceń furgonowych wymagany jest samochód dostawczy (np. MAN TGE / eTGE, Toyota Proace / Proace City / Proace Max, Kia PV5 Cargo lub Maxus Deliver).
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
                <div>
                  <div className="text-[10px] uppercase text-slate-500">Napęd</div>
                  <div className="font-bold text-slate-900 dark:text-slate-100">
                    {activeProfile.isElectric ? '⚡ Elektryczny' : activeProfile.fuelLabel}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-slate-500">Długość paki</div>
                  <div className="font-bold text-slate-900 dark:text-slate-100">
                    {typeof activeProfile.cargoLengthM === 'number'
                      ? `${activeProfile.cargoSpecsApproximate ? 'ok. ' : ''}${fmtDec(activeProfile.cargoLengthM)} m`
                      : 'Orientacyjna'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-slate-500">Szerokość paki</div>
                  <div className="font-bold text-slate-900 dark:text-slate-100">
                    {typeof activeProfile.cargoWidthM === 'number'
                      ? `${activeProfile.cargoSpecsApproximate ? 'ok. ' : ''}${fmtDec(activeProfile.cargoWidthM)} m`
                      : 'Orientacyjna'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-slate-500">Wysokość paki</div>
                  <div className="font-bold text-slate-900 dark:text-slate-100">
                    {typeof activeProfile.cargoHeightM === 'number'
                      ? `${activeProfile.cargoSpecsApproximate ? 'ok. ' : ''}${fmtDec(activeProfile.cargoHeightM)} m`
                      : 'Orientacyjna'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-slate-500">Pojemność (m³)</div>
                  <div className="font-bold text-emerald-700 dark:text-emerald-300">
                    {activeProfile.cargoSpecsApproximate ? 'ok. ' : ''}
                    {activeProfile.cargoVolumeM3.toFixed(2).replace('.', ',')} m³
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-slate-500">Ładowność / DMC</div>
                  <div className="font-bold text-slate-900 dark:text-slate-100">
                    {activeProfile.payloadKg} / {activeProfile.gvwKg} kg
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Freight Orders Grid */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          2. Dostępne ładunki i weryfikacja wymiarów paki
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {VAN_FREIGHT_ORDERS.map((order) => {
            const validation = activeCar ? validateVanForFreight(activeCar, order) : null;
            const profit = activeCar ? calculateVanFreightProfitability(activeCar, order) : null;
            const canAccept = Boolean(activeCar && validation?.eligible);

            return (
              <div
                key={order.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition ${
                  canAccept
                    ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    : 'border-rose-200/80 dark:border-rose-900/50 bg-rose-50/30 dark:bg-slate-900/80'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          {order.clientCompany}
                        </span>
                        {order.isInternational && (
                          <span className="inline-flex items-center gap-1 rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                            🌍 Za granicę · {order.destinationCountry || 'UE'}
                          </span>
                        )}
                        {order.isUrbanZeroEmissionZone && (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            <BatteryCharging className="w-3 h-3" />
                            Strefa SCT (+15% EV)
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
                        {order.title}
                      </h4>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs text-slate-500">Stawka bazowa</div>
                      <div className="text-sm font-black text-slate-900 dark:text-slate-100">
                        {formatPLN(order.basePayoutPln)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-sky-500" />
                      {order.routeFrom} → {order.routeTo} ({order.distanceKm} km)
                    </span>
                  </div>

                  {/* Cargo Requirements Grid */}
                  <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2.5 text-[11px]">
                    <div>
                      <div className="text-slate-500">Wymagane D × S × W</div>
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {fmtDec(order.requiredLengthM)} × {fmtDec(order.requiredWidthM)} × {fmtDec(order.requiredHeightM)} m
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Wymagana objętość</div>
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        min. {order.requiredVolumeM3.toFixed(1).replace('.', ',')} m³
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Masa ładunku</div>
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {order.weightKg} kg
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {order.description}
                  </p>

                  {/* Validation Result & Blocking Reasons */}
                  {validation && (
                    <div
                      className={`rounded-lg border p-2.5 text-xs space-y-1 ${
                        validation.eligible
                          ? 'border-emerald-300 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                          : 'border-rose-300 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold">
                        {validation.eligible ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>Ładunek mieści się w wybranym furgonie</span>
                          </>
                        ) : (
                          <>
                            <ShieldBan className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                            <span>Załadunek zablokowany — niezgodność wymiarów lub nadwozia:</span>
                          </>
                        )}
                      </div>
                      {validation.reasons.map((r, i) => (
                        <div key={i} className="pl-5 text-[11px]">
                          • {r}
                        </div>
                      ))}
                      {validation.notes.map((n, i) => (
                        <div key={i} className="pl-5 text-[11px] opacity-85">
                          ℹ️ {n}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Profitability Breakdown & Dispatch Button */}
                <div className="border-t border-slate-200 dark:border-slate-800 pt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  {profit && activeCar ? (
                    <div className="text-[11px] space-y-0.5">
                      <div className="text-slate-500 dark:text-slate-400">
                        Przychód brutto: <strong className="text-slate-800 dark:text-slate-200">{formatPLN(profit.grossPln)}</strong>
                        {profit.zeroEmissionBonusPln > 0 && (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {' '}
                            (w tym +{formatPLN(profit.zeroEmissionBonusPln)} SCT)
                          </span>
                        )}{' '}
                        · Energia/paliwo: <strong className="text-rose-600 dark:text-rose-400">-{formatPLN(profit.energyCostPln)}</strong>
                      </div>
                      <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                        Prognozowany zysk netto: +{formatPLN(profit.netProfitPln)}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500">Wybierz pojazd powyżej</div>
                  )}

                  <button
                    type="button"
                    disabled={!canAccept}
                    onClick={() => handleDispatch(order)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition shrink-0 ${
                      canAccept
                        ? 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer shadow-sm'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <PackageCheck className="w-4 h-4" />
                    {canAccept ? 'Realizuj fracht' : 'Zablokowane'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
