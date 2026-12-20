import React, { useState } from 'react';
import {
  Building2,
  Car,
  DoorOpen,
  Hammer,
  PackageCheck,
  ParkingCircle,
  Smartphone,
  Wrench,
  X,
} from 'lucide-react';
import { formatPLN } from '../game/catalog';
import {
  BUILDING_BLUEPRINTS,
  buyDealerStockCar,
  demolishPlotRuin,
  PlayerLandPlot,
  renovateBuilding,
  respondToAutokomisOffer,
  resumePausedConstruction,
  signWarehouseContract,
  toggleLeaseOutProperty,
  togglePropertyGate,
  updateParkingRates,
  upgradeBuildingLevel,
} from '../game/customPropertiesEngine';
import type { SaveGame } from '../game/types';

interface CustomPropertyQuickModalProps {
  plot: PlayerLandPlot;
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
  onOpenPhoneProperties: () => void;
}

export const CustomPropertyQuickModal: React.FC<CustomPropertyQuickModalProps> = ({
  plot,
  save,
  onUpdateSave,
  onToast,
  onClose,
  onOpenPhoneProperties,
}) => {
  const [counterInput, setCounterInput] = useState<Record<string, string>>({});
  const b = plot.building;
  const bp = b ? BUILDING_BLUEPRINTS.find((x) => x.id === b.blueprintId) : null;

  const handleAction = (res: { nextState: SaveGame; ok?: boolean; message: string }) => {
    onUpdateSave(res.nextState);
    onToast(res.message);
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-sm p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-950/70">
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-white truncate">
              {bp ? `${bp.emoji} ${b?.name}` : `📐 ${plot.name}`}
            </h3>
            <p className="text-[11px] text-slate-400 truncate">
              {plot.districtLabel} · {plot.areaM2} m² · Dostęp do drogi {plot.roadAccessScore}/100
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij okno nieruchomości"
            className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-3">
          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-2.5">
              <div className="text-[10px] text-slate-400">Wartość gruntu</div>
              <div className="text-xs font-bold font-mono tabular-nums text-white mt-0.5">
                {formatPLN(plot.currentValuePln)}
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-2.5">
              <div className="text-[10px] text-slate-400">Stan obiektu</div>
              <div className="text-xs font-bold font-mono tabular-nums text-emerald-400 mt-0.5">
                {b ? `${Math.round(b.conditionPct)}% · Poz.${b.level}/4` : 'Brak budynku'}
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-2.5">
              <div className="text-[10px] text-slate-400">Ostatni przychód</div>
              <div className="text-xs font-bold font-mono tabular-nums text-sky-400 mt-0.5">
                {b ? `+${formatPLN(b.lastRevenueDayPln)}/d` : '0 zł'}
              </div>
            </div>
          </div>

          {/* Empty plot / ruin demolition */}
          {!b && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-950/25 p-3 space-y-2">
              <p className="text-xs text-amber-100">
                {plot.hasDemolitionRuin
                  ? `Na działce stoi stara zabudowa do rozbiórki (koszt ${formatPLN(plot.demolitionCostPln)}).`
                  : 'Działka jest pusta i gotowa do rozpoczęcia budowy wybranego obiektu.'}
              </p>
              <div className="flex flex-wrap gap-2">
                {plot.hasDemolitionRuin && (
                  <button
                    type="button"
                    onClick={() => handleAction(demolishPlotRuin(save, plot.id))}
                    className="min-h-[44px] px-3.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Hammer className="w-4 h-4" />
                    Rozbierz stary budynek ({formatPLN(plot.demolitionCostPln)})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPhoneProperties();
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Building2 className="w-4 h-4" />
                  Wybierz projekt w Trybie Budowania
                </button>
              </div>
            </div>
          )}

          {/* Under construction / paused */}
          {b && b.status !== 'active' && (
            <div className="rounded-xl border border-amber-500/35 bg-slate-950/70 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>
                  {b.status === 'paused_funds' ? 'Budowa wstrzymana (brak środków)' : 'Trwają prace budowlane'}
                </span>
                <span className="font-mono tabular-nums text-amber-400">
                  {b.buildProgressDays}/{b.buildTotalDays} dni
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-amber-400"
                  style={{ width: `${Math.min(100, Math.round((b.buildProgressDays / Math.max(1, b.buildTotalDays)) * 100))}%` }}
                />
              </div>
              {b.status === 'paused_funds' && (
                <button
                  type="button"
                  onClick={() => handleAction(resumePausedConstruction(save, plot.id))}
                  className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  Wznów budowę (transza {formatPLN(b.dailyBuildInstallmentPln)})
                </button>
              )}
            </div>
          )}

          {/* Active Building Controls */}
          {b && b.status === 'active' && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = togglePropertyGate(save, plot.id);
                    onUpdateSave(next);
                    onToast(b.gateOpen ? 'Zamknięto bramę obiektu.' : 'Otwarto bramę wjazdową.');
                  }}
                  className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    b.gateOpen
                      ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-300'
                      : 'border-slate-700 bg-slate-800 text-slate-200'
                  }`}
                >
                  <DoorOpen className="w-4 h-4" />
                  {b.gateOpen ? 'Zamknij bramę' : 'Otwórz bramę'}
                </button>
                <button
                  type="button"
                  onClick={() => handleAction({ ...toggleLeaseOutProperty(save, plot.id), ok: true })}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  {b.leasedOut ? 'Wróć do własnego zarządu' : 'Wynajmij obiekt firmie'}
                </button>
                {b.level < 4 && (
                  <button
                    type="button"
                    onClick={() => handleAction(upgradeBuildingLevel(save, plot.id))}
                    className="min-h-[44px] px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Building2 className="w-4 h-4" />
                    Rozbuduj ({b.level}/4)
                  </button>
                )}
                {b.conditionPct < 98 && (
                  <button
                    type="button"
                    onClick={() => handleAction(renovateBuilding(save, plot.id))}
                    className="min-h-[44px] px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Wrench className="w-4 h-4" />
                    Wykonaj remont
                  </button>
                )}
              </div>

              {/* Autokomis Live Lot Management */}
              {b.autokomis && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white inline-flex items-center gap-1.5">
                      <Car className="w-4 h-4 text-sky-400" />
                      Autokomis ({b.autokomis.listings.length}/{b.autokomis.displaySpots} aut na placu)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAction(buyDealerStockCar(save, plot.id, Math.floor(Math.random() * 8)))}
                      className="min-h-[36px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                    >
                      + Sprowadź auto
                    </button>
                  </div>

                  {b.autokomis.pendingClientOffers.slice(0, 3).map((offer) => (
                    <div
                      key={offer.id}
                      className="rounded-lg border border-slate-800 bg-slate-900 p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-white truncate">
                          {offer.clientName} · {offer.carLabel}
                        </span>
                        <span className="font-mono font-bold text-emerald-400 shrink-0">
                          {formatPLN(offer.offeredPricePln)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleAction(respondToAutokomisOffer(save, plot.id, offer.id, 'accept'))
                          }
                          className="min-h-[38px] flex-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Akceptuj
                        </button>
                        <input
                          type="number"
                          placeholder="Kontra"
                          value={counterInput[offer.id] ?? ''}
                          onChange={(e) =>
                            setCounterInput((prev) => ({ ...prev, [offer.id]: e.target.value }))
                          }
                          className="w-24 min-h-[38px] rounded-lg border border-slate-700 bg-slate-950 px-2 text-xs font-mono text-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleAction(
                              respondToAutokomisOffer(
                                save,
                                plot.id,
                                offer.id,
                                'counter',
                                Number(counterInput[offer.id]) || Math.round((offer.askingPricePln + offer.offeredPricePln) / 2)
                              )
                            )
                          }
                          className="min-h-[38px] px-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Negocjuj
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Warehouse Quick Dispatch */}
              {b.warehouse && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2">
                  <div className="text-xs font-bold text-white inline-flex items-center gap-1.5">
                    <PackageCheck className="w-4 h-4 text-amber-400" />
                    Magazyn {b.warehouse.capacityM2} m² · Wynajęte {b.warehouse.rentedOutM2} m²
                  </div>
                  {b.warehouse.contracts
                    .filter((c) => c.status === 'available')
                    .slice(0, 2)
                    .map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900 p-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold truncate">{c.clientCompany}</div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {c.cargoLabel} · {formatPLN(c.dailyPayoutPln)}/d ({c.daysTotal} dni)
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAction(signWarehouseContract(save, plot.id, c.id))}
                          className="min-h-[38px] px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          Podpisz
                        </button>
                      </div>
                    ))}
                </div>
              )}

              {/* Commercial Parking Quick Summary */}
              {b.parking && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5 text-white">
                      <ParkingCircle className="w-4 h-4 text-sky-400" />
                      Parking komercyjny ({b.parking.occupiedSpots}/{b.parking.totalSpots} zajętych)
                    </span>
                    <span className="font-mono text-emerald-400">
                      {b.parking.hourlyRatePln} zł/h · {b.parking.dailyRatePln} zł/d
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateSave(
                          updateParkingRates(save, plot.id, {
                            hourlyRatePln: Math.max(2, b.parking!.hourlyRatePln + 2),
                          })
                        );
                      }}
                      className="min-h-[38px] flex-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      +2 zł/h stawka
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateSave(
                          updateParkingRates(save, plot.id, {
                            hourlyRatePln: Math.max(2, b.parking!.hourlyRatePln - 2),
                          })
                        );
                      }}
                      className="min-h-[38px] flex-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      -2 zł/h stawka
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-800 bg-slate-950/70 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPhoneProperties();
            }}
            className="min-h-[44px] flex-1 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Smartphone className="w-4 h-4" />
            Pełne zarządzanie w telefonie
          </button>
        </div>
      </div>
    </div>
  );
};
