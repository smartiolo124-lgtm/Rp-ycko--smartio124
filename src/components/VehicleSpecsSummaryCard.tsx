import React from 'react';
import { formatPLN } from '../game/catalog';
import { Zap, Package, Users, Truck } from 'lucide-react';

export interface VehicleSpecsSummaryProps {
  brand: string;
  modelName: string;
  year: number | string;
  pricePln: number;
  mileageKm?: number;
  isNewShowroom?: boolean;
  fuelType?: string;
  cargoVariant?: string;
  isDeliveryVan?: boolean;
  isPassengerVariant?: boolean;
  isTruckCatC?: boolean;
  truckBodyTypeLabel?: string;
  wheelbaseLabel?: string;
  requiredLicenseCategory?: 'C';
  hasTrailer?: boolean;
  cargoLengthM?: number;
  cargoWidthM?: number;
  cargoHeightM?: number;
  cargoVolumeM3?: number;
  cargoSpecsApproximate?: boolean;
  cargoCatalogVolumeNote?: string;
  gvwKg?: number;
  payloadKg?: number;
  theme?: 'auto' | 'dark';
  compact?: boolean;
  title?: string;
}

function fmtMeters(val?: number, approx?: boolean, isPassenger?: boolean, isCommercial?: boolean): string {
  if (isPassenger) return 'Nie dotyczy (wersja osobowa)';
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
    return `${approx ? 'ok. ' : ''}${val.toFixed(2).replace('.', ',')} m`;
  }
  if (isCommercial) return 'Orientacyjna (brak dokładnych danych)';
  return 'Nie dotyczy (auto osobowe)';
}

function fmtVolume(
  val?: number,
  approx?: boolean,
  isPassenger?: boolean,
  isCommercial?: boolean,
  catalogNote?: string
): string {
  if (isPassenger) return 'Nie dotyczy (wersja osobowa)';
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
    const base = `${approx ? 'ok. ' : ''}${val.toFixed(2).replace('.', ',')} m³`;
    return catalogNote ? `${base} (${catalogNote})` : approx ? `${base} (przybliżona)` : base;
  }
  if (isCommercial) return 'Orientacyjna';
  return 'Nie dotyczy (auto osobowe)';
}

export const VehicleSpecsSummaryCard: React.FC<VehicleSpecsSummaryProps> = ({
  brand,
  modelName,
  year,
  pricePln,
  mileageKm = 0,
  isNewShowroom = false,
  fuelType,
  cargoVariant,
  isDeliveryVan = false,
  isPassengerVariant = false,
  isTruckCatC = false,
  truckBodyTypeLabel,
  wheelbaseLabel,
  requiredLicenseCategory,
  hasTrailer,
  cargoLengthM,
  cargoWidthM,
  cargoHeightM,
  cargoVolumeM3,
  cargoSpecsApproximate = false,
  cargoCatalogVolumeNote,
  gvwKg,
  payloadKg,
  theme = 'auto',
  compact = false,
  title = 'Specyfikacja pojazdu i przestrzeni ładunkowej',
}) => {
  const isElectric = fuelType === 'Elektryczny';
  const darkOnly = theme === 'dark';
  const isCommercial = isDeliveryVan || isTruckCatC;

  const cardCls = darkOnly
    ? 'rounded-xl border border-slate-800 bg-slate-950/85 text-slate-100'
    : 'rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/75 text-slate-900 dark:text-slate-100';

  const dividerCls = darkOnly
    ? 'divide-y divide-slate-800/80'
    : 'divide-y divide-slate-200/75 dark:divide-slate-800/80';

  const labelCls = darkOnly ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400';
  const valueCls = darkOnly ? 'text-slate-100' : 'text-slate-900 dark:text-slate-100';
  const padCls = compact ? 'p-2.5 text-[11px]' : 'p-3.5 text-xs';

  return (
    <div className={`${cardCls} ${padCls} space-y-2`}>
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className={`font-semibold uppercase tracking-wide ${compact ? 'text-[10px]' : 'text-[11px]'} ${labelCls}`}>
          {title}
        </span>
        <div className="flex flex-wrap items-center gap-1">
          {isElectric && (
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
              <Zap className="w-3 h-3 shrink-0" />
              Elektryczny
            </span>
          )}
          {isTruckCatC && (
            <span className="inline-flex items-center gap-1 rounded-md border border-blue-500/40 bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300">
              <Truck className="w-3 h-3 shrink-0" />
              Kat. {requiredLicenseCategory || 'C'} · Ciężarówka ({hasTrailer === false ? 'bez naczepy' : 'solówka'})
            </span>
          )}
          {isPassengerVariant && (
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
              <Users className="w-3 h-3 shrink-0" />
              Wersja osobowa
            </span>
          )}
          {isDeliveryVan && !isPassengerVariant && !isTruckCatC && (
            <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
              <Package className="w-3 h-3 shrink-0" />
              {cargoVariant ? `Furgon ${cargoVariant}` : 'Furgon dostawczy'}
            </span>
          )}
        </div>
      </div>

      <div className={dividerCls}>
        <div className="flex justify-between gap-2 py-1.5">
          <span className={labelCls}>Marka i model</span>
          <span className={`font-semibold text-right ${valueCls}`}>
            {brand} {modelName}
          </span>
        </div>

        <div className="flex justify-between gap-2 py-1.5">
          <span className={labelCls}>Rocznik</span>
          <span className={`font-mono font-semibold tabular-nums ${valueCls}`}>{year}</span>
        </div>

        <div className="flex justify-between gap-2 py-1.5">
          <span className={labelCls}>Cena</span>
          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {formatPLN(pricePln)}
          </span>
        </div>

        <div className="flex justify-between gap-2 py-1.5">
          <span className={labelCls}>Przebieg</span>
          <span className={`font-mono font-semibold tabular-nums ${valueCls}`}>
            {isNewShowroom && mileageKm === 0
              ? '0 km (nowy z salonu)'
              : `${mileageKm.toLocaleString('pl-PL')} km`}
          </span>
        </div>

        <div className="flex justify-between gap-2 py-1.5">
          <span className={labelCls}>Rodzaj paliwa</span>
          <span
            className={`font-semibold text-right ${
              isElectric ? 'text-emerald-600 dark:text-emerald-300' : valueCls
            }`}
          >
            {isElectric ? '⚡ Elektryczny (EV)' : fuelType || 'Benzyna'}
          </span>
        </div>

        {isTruckCatC && (
          <div className="flex justify-between gap-2 py-1.5">
            <span className={labelCls}>Zabudowa / Zestaw</span>
            <span className={`font-semibold text-right ${valueCls}`}>
              {truckBodyTypeLabel || cargoVariant || 'Kontener'} · bez naczepy (kat. C)
            </span>
          </div>
        )}

        {wheelbaseLabel && (
          <div className="flex justify-between gap-2 py-1.5">
            <span className={labelCls}>Rozstaw osi</span>
            <span className={`font-mono font-semibold text-right tabular-nums ${valueCls}`}>
              {wheelbaseLabel}
            </span>
          </div>
        )}

        <div className="flex justify-between gap-2 py-1.5">
          <span className={labelCls}>Długość paki</span>
          <span className={`font-mono font-semibold text-right tabular-nums ${valueCls}`}>
            {fmtMeters(cargoLengthM, cargoSpecsApproximate, isPassengerVariant, isCommercial)}
          </span>
        </div>

        <div className="flex justify-between gap-2 py-1.5">
          <span className={labelCls}>Szerokość paki</span>
          <span className={`font-mono font-semibold text-right tabular-nums ${valueCls}`}>
            {fmtMeters(cargoWidthM, cargoSpecsApproximate, isPassengerVariant, isCommercial)}
          </span>
        </div>

        <div className="flex justify-between gap-2 py-1.5">
          <span className={labelCls}>Wysokość paki</span>
          <span className={`font-mono font-semibold text-right tabular-nums ${valueCls}`}>
            {fmtMeters(cargoHeightM, cargoSpecsApproximate, isPassengerVariant, isCommercial)}
          </span>
        </div>

        <div className="flex justify-between gap-2 py-1.5">
          <span className={labelCls}>Pojemność (m³)</span>
          <span className={`font-mono font-bold text-right tabular-nums ${valueCls}`}>
            {fmtVolume(
              cargoVolumeM3,
              cargoSpecsApproximate,
              isPassengerVariant,
              isCommercial,
              cargoCatalogVolumeNote
            )}
          </span>
        </div>

        {(typeof gvwKg === 'number' || typeof payloadKg === 'number') && (
          <div className="flex justify-between gap-2 py-1.5">
            <span className={labelCls}>DMC / Ładowność</span>
            <span className={`font-mono font-semibold text-right tabular-nums ${valueCls}`}>
              {typeof gvwKg === 'number' ? `${gvwKg.toLocaleString('pl-PL')} kg` : '—'}
              {' / '}
              {typeof payloadKg === 'number' && !isPassengerVariant
                ? `${payloadKg.toLocaleString('pl-PL')} kg`
                : isPassengerVariant
                  ? 'wersja osobowa'
                  : '—'}
            </span>
          </div>
        )}
      </div>

      {isTruckCatC && (
        <p className="text-[10px] text-blue-700 dark:text-blue-300 leading-snug">
          Samochód ciężarowy powyżej 3,5 t (12 t DMC, bez naczepy) — do jazdy wymagane jest prawo jazdy kategorii C.
        </p>
      )}

      {isPassengerVariant && (
        <p className="text-[10px] text-amber-700 dark:text-amber-300 leading-snug">
          Pojazd osobowy (PBV / minivan) — przeznaczony do przewozu pasażerów, nie realizuje zleceń furgonowych.
        </p>
      )}
    </div>
  );
};
