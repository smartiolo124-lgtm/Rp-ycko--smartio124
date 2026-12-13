import React, { useState } from 'react';
import {
  AlertTriangle,
  Car,
  Clock,
  Fuel,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { formatShortDatePL } from '../game/catalog';
import { OwnedCar } from '../game/cars';
import { ensureP2PRentalState } from '../game/p2pCarRentalEngine';
import { SaveGame } from '../game/types';
import { CarRentalHostModal } from './CarRentalHostModal';

export interface FleetFuelAndOcStatusCardProps {
  save: SaveGame;
  onUpdateSave?: (next: SaveGame) => void;
  title?: string;
  description?: string;
  compact?: boolean;
  onSelectCar?: (carId: string) => void;
  className?: string;
}

export interface CarOcStatusInfo {
  isActive: boolean;
  status: 'valid' | 'expiring' | 'expired' | 'unregistered';
  label: string;
  badgeText: string;
  badgeClass: string;
  daysRemaining?: number;
  expiryDateStr?: string;
}

export function getCarOcStatus(car: OwnedCar, currentDate: string): CarOcStatusInfo {
  if (car.isStolenUnregistered) {
    return {
      isActive: false,
      status: 'unregistered',
      label: 'Pojazd nieprzerejestrowany (brak legalnego OC)',
      badgeText: 'Brak OC',
      badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
    };
  }

  if (car.ocPolicyActive === false) {
    return {
      isActive: false,
      status: 'expired',
      label: 'Brak aktywnej polisy OC (wygasła)',
      badgeText: 'OC Wygasło',
      badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
    };
  }

  if (car.ocPaidUntilDate && car.ocPaidUntilDate.length >= 10) {
    const curTime = new Date(currentDate).getTime();
    const expTime = new Date(car.ocPaidUntilDate).getTime();
    const diffDays = Math.ceil((expTime - curTime) / (1000 * 60 * 60 * 24));
    const formattedDate = formatShortDatePL(car.ocPaidUntilDate);

    if (diffDays < 0) {
      return {
        isActive: false,
        status: 'expired',
        label: `Wygasło ${Math.abs(diffDays)} dni temu (${formattedDate})`,
        badgeText: 'Wygasło',
        badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
        daysRemaining: diffDays,
        expiryDateStr: formattedDate,
      };
    }

    if (diffDays <= 7) {
      return {
        isActive: true,
        status: 'expiring',
        label: diffDays === 0 ? `Wygasa dzisiaj! (${formattedDate})` : `Wygasa za ${diffDays} dni (${formattedDate})`,
        badgeText: diffDays === 0 ? 'Wygasa dziś!' : `Za ${diffDays} dni`,
        badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
        daysRemaining: diffDays,
        expiryDateStr: formattedDate,
      };
    }

    return {
      isActive: true,
      status: 'valid',
      label: `Ważne do ${formattedDate} (${diffDays} dni)`,
      badgeText: `Ważne do ${formattedDate}`,
      badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
      daysRemaining: diffDays,
      expiryDateStr: formattedDate,
    };
  }

  return {
    isActive: Boolean(car.ocPolicyActive),
    status: car.ocPolicyActive ? 'valid' : 'expired',
    label: car.ocPolicyActive ? 'Polisa OC aktywna' : 'Brak polisy OC',
    badgeText: car.ocPolicyActive ? 'OC Aktywne' : 'Brak OC',
    badgeClass: car.ocPolicyActive
      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
      : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
  };
}

export function getCarFuelStatus(car: OwnedCar) {
  const fuelPct =
    typeof car.fuelPct === 'number' && Number.isFinite(car.fuelPct)
      ? Math.max(0, Math.min(100, Math.round(car.fuelPct * 10) / 10))
      : 100;

  let barClass = 'bg-emerald-500';
  let badgeClass = 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
  let statusText = 'Zbiornik pełny / optymalny';
  const isElectric =
    (car.fuelType && car.fuelType.toLowerCase().includes('elektrycz')) ||
    (car.config?.fuelType && String(car.config.fuelType).toLowerCase().includes('elektrycz'));

  if (fuelPct < 15) {
    barClass = 'bg-rose-500';
    badgeClass = 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20 font-bold';
    statusText = isElectric ? 'Krytyczny stan baterii!' : 'Rezerwa paliwa! Wymaga stacji';
  } else if (fuelPct < 35) {
    barClass = 'bg-amber-500';
    badgeClass = 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20';
    statusText = isElectric ? 'Niski stan akumulatora' : 'Niski stan paliwa (< 35%)';
  }

  const fuelType = car.fuelType || car.config?.fuelType || (isElectric ? 'Elektryczny' : 'Benzyna');
  const fuelQualityLabel =
    car.fuelQuality === 'premium'
      ? 'Paliwo Premium (Verva / Ultimate)'
      : 'Paliwo Standard (Efecta / ON)';

  return {
    fuelPct,
    barClass,
    badgeClass,
    statusText,
    fuelType,
    fuelQualityLabel,
    isElectric,
  };
}

export const FleetFuelAndOcStatusCard: React.FC<FleetFuelAndOcStatusCardProps> = ({
  save,
  onUpdateSave,
  title = 'Flota pojazdów — Stan paliwa i ubezpieczenia OC',
  description = 'Podgląd poziomu paliwa w zbiornikach oraz aktualności obowiązkowych polis OC dla wszystkich posiadanych aut.',
  compact = false,
  onSelectCar,
  className = '',
}) => {
  const [rentalModalCarId, setRentalModalCarId] = useState<string | null | undefined>(undefined);
  const p2p = ensureP2PRentalState(save);
  const cars = save.ownedCars || [];

  // Summary statistics
  const totalCars = cars.length;
  let totalFuel = 0;
  let carsLowFuel = 0;
  let carsValidOc = 0;
  let carsExpiredOc = 0;

  cars.forEach((car) => {
    const fuel = typeof car.fuelPct === 'number' && Number.isFinite(car.fuelPct) ? car.fuelPct : 100;
    totalFuel += fuel;
    if (fuel < 25) carsLowFuel++;
    const oc = getCarOcStatus(car, save.currentDate);
    if (oc.isActive && oc.status !== 'expired' && oc.status !== 'unregistered') {
      carsValidOc++;
    } else {
      carsExpiredOc++;
    }
  });

  const avgFuel = totalCars > 0 ? Math.round(totalFuel / totalCars) : 0;

  return (
    <section
      className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm ${className}`}
    >
      {/* Header */}
      <div className={`${compact ? 'p-3.5 sm:p-4' : 'p-5 sm:p-6'} border-b border-slate-100 dark:border-slate-800`}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                <Car className="w-4 h-4" />
              </span>
              <h3 className={`font-semibold text-slate-900 dark:text-slate-100 ${compact ? 'text-sm' : 'text-base'}`}>
                {title}
              </h3>
              <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                {totalCars} {totalCars === 1 ? 'pojazd' : totalCars >= 2 && totalCars <= 4 ? 'pojazdy' : 'pojazdów'}
              </span>
            </div>
            {description && !compact && (
              <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
            )}
          </div>

          {/* Quick Stats Chips */}
          {totalCars > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 px-2.5 py-1">
                <Fuel className="w-3.5 h-3.5 text-sky-500" />
                <span className="text-slate-500 dark:text-slate-400 text-[11px]">Śr. paliwo:</span>
                <span
                  className={`font-bold tabular-nums ${
                    avgFuel < 25
                      ? 'text-rose-500'
                      : avgFuel < 40
                      ? 'text-amber-500'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {avgFuel}%
                </span>
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 px-2.5 py-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-slate-500 dark:text-slate-400 text-[11px]">Ważne OC:</span>
                <span
                  className={`font-bold tabular-nums ${
                    carsExpiredOc > 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {carsValidOc}/{totalCars}
                </span>
              </div>

              {carsLowFuel > 0 && (
                <div className="inline-flex items-center gap-1 rounded-lg border border-amber-300 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/50 px-2.5 py-1 text-amber-700 dark:text-amber-300 text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  <span>{carsLowFuel} rezerwa</span>
                </div>
              )}

              {onUpdateSave && (
                <button
                  type="button"
                  onClick={() => setRentalModalCarId(null)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold cursor-pointer transition-colors"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Wynajem P2P</span>
                  {p2p.inquiries.length > 0 && (
                    <span className="rounded-full bg-amber-500 text-white px-1.5 py-0.2 text-[9.5px]">
                      {p2p.inquiries.length}
                    </span>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Content: Vehicle List or Empty state */}
      <div className={compact ? 'p-3 sm:p-4' : 'p-5 sm:p-6'}>
        {totalCars === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 p-8 text-center space-y-2">
            <Car className="mx-auto w-8 h-8 text-slate-400 opacity-60" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Brak zakupionych pojazdów
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Nie posiadasz aktualnie żadnych aut w garażu. Zakup pojazdy w salonie dealerskim, u handlarza lub na giełdzie, aby monitorować ich stan paliwa i polisy ubezpieczeniowe.
            </p>
          </div>
        ) : (
          <div
            className={`grid gap-3.5 ${
              compact
                ? 'grid-cols-1'
                : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {cars.map((car) => {
              const oc = getCarOcStatus(car, save.currentDate);
              const fuel = getCarFuelStatus(car);
              const isSelected = car.id === save.selectedCarId;

              return (
                <div
                  key={car.id}
                  className={`rounded-xl border p-4 transition-all space-y-3.5 ${
                    isSelected
                      ? 'border-sky-500/50 bg-sky-500/[0.04] dark:bg-sky-500/[0.06] ring-1 ring-sky-500/30'
                      : 'border-slate-200 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {/* Vehicle Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                          {car.config?.brand} {car.config?.modelName}
                        </span>
                        {isSelected && (
                          <span className="inline-flex items-center rounded bg-sky-500/20 text-sky-700 dark:text-sky-300 text-[10px] font-bold px-1.5 py-0.2 shrink-0">
                            W trasie
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono">
                        <span className="inline-flex items-center rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 font-bold tracking-wider text-[10px] text-slate-800 dark:text-slate-200">
                          {car.plateNumber || 'BEZ TABLIC'}
                        </span>
                        <span>{car.year} r.</span>
                        <span>·</span>
                        <span className="tabular-nums">{(car.mileageKm || 0).toLocaleString('pl-PL')} km</span>
                      </div>
                    </div>

                    {onSelectCar && !isSelected && (
                      <button
                        type="button"
                        onClick={() => onSelectCar(car.id)}
                        className="rounded-md border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                      >
                        Wybierz
                      </button>
                    )}
                  </div>

                  {/* Fuel Status Bar */}
                  <div className="space-y-1.5 rounded-lg border border-slate-150 dark:border-slate-800/80 bg-white dark:bg-slate-900/90 p-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium">
                        {fuel.isElectric ? (
                          <Zap className="w-3.5 h-3.5 text-amber-500" />
                        ) : (
                          <Fuel className="w-3.5 h-3.5 text-sky-500" />
                        )}
                        <span>{fuel.isElectric ? 'Bateria / Akumulator' : 'Zbiornik paliwa'}</span>
                        <span className="text-[10px] font-normal text-slate-400">({fuel.fuelType})</span>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono tabular-nums">
                        <span
                          className={`inline-flex items-center rounded border px-1.5 py-0.2 text-[10px] ${fuel.badgeClass}`}
                        >
                          {fuel.fuelPct}%
                        </span>
                      </div>
                    </div>

                    {/* Progress Track */}
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full transition-all duration-300 ${fuel.barClass}`}
                        style={{ width: `${fuel.fuelPct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[10.5px] text-slate-500 dark:text-slate-400 font-mono">
                      <span>{fuel.statusText}</span>
                      <span>{fuel.fuelQualityLabel.split('(')[0].trim()}</span>
                    </div>
                  </div>

                  {/* OC Insurance Card */}
                  <div className="space-y-1 rounded-lg border border-slate-150 dark:border-slate-800/80 bg-white dark:bg-slate-900/90 p-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium">
                        {oc.status === 'valid' ? (
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                        ) : oc.status === 'expiring' ? (
                          <Clock className="w-3.5 h-3.5 text-amber-500" />
                        ) : (
                          <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                        )}
                        <span>Ubezpieczenie OC</span>
                      </div>
                      <span
                        className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10.5px] font-medium ${oc.badgeClass}`}
                      >
                        {oc.badgeText}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[10.5px] text-slate-500 dark:text-slate-400 pt-0.5">
                      <span className="truncate">{oc.label}</span>
                      {car.ocPaidUntilDate && (
                        <span className="font-mono text-[10px] text-slate-400 shrink-0 ml-1">
                          Termin: {formatShortDatePL(car.ocPaidUntilDate)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Additional Micro Badges (AC + Przegląd + Wynajem P2P) */}
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono text-slate-400 pt-0.5 border-t border-slate-100 dark:border-slate-800/60">
                    <span>
                      Przegląd:{' '}
                      <strong className="text-slate-600 dark:text-slate-300 font-medium">
                        {car.inspectionValidUntilDate
                          ? formatShortDatePL(car.inspectionValidUntilDate)
                          : 'Bezterminowy'}
                      </strong>
                    </span>
                    <span>
                      Autocasco (AC):{' '}
                      <strong
                        className={`font-medium ${
                          car.acPolicyActive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {car.acPolicyActive ? 'Aktywne' : 'Brak'}
                      </strong>
                    </span>
                  </div>

                  {/* P2P Rental Badge / Quick Action */}
                  {(car.activeP2PRental?.status === 'active' || p2p.offers[car.id]?.isListed || onUpdateSave) && (
                    <div className="flex items-center justify-between gap-2 pt-1 text-[10.5px]">
                      {car.activeP2PRental?.status === 'active' ? (
                        <span className="inline-flex items-center gap-1 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 px-2 py-0.5 font-semibold">
                          <KeyRound className="w-3 h-3" />
                          Wynajęte: {car.activeP2PRental.clientName} (do {formatShortDatePL(car.activeP2PRental.endDate)})
                        </span>
                      ) : p2p.offers[car.id]?.isListed ? (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 font-semibold">
                          <KeyRound className="w-3 h-3" />
                          Oferta wynajmu: {p2p.offers[car.id].dailyRatePln} zł/d
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[10px]">Dostępne do wynajmu</span>
                      )}

                      {onUpdateSave && (
                        <button
                          type="button"
                          onClick={() => setRentalModalCarId(car.id)}
                          className="text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer shrink-0"
                        >
                          {car.activeP2PRental?.status === 'active'
                            ? 'Szczegóły'
                            : p2p.offers[car.id]?.isListed
                              ? 'Oferty'
                              : 'Wynajmij'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {onUpdateSave && rentalModalCarId !== undefined && (
        <CarRentalHostModal
          save={save}
          onUpdateSave={onUpdateSave}
          initialCarId={rentalModalCarId || undefined}
          initialTab={
            rentalModalCarId
              ? (cars.find((c) => c.id === rentalModalCarId)?.activeP2PRental?.status === 'active'
                  ? 'active'
                  : 'offers')
              : p2p.inquiries.length > 0
                ? 'inquiries'
                : 'offers'
          }
          onClose={() => setRentalModalCarId(undefined)}
        />
      )}
    </section>
  );
};
