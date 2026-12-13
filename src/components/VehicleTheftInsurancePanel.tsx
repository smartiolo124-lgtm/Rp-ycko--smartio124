import React, { useMemo, useState } from 'react';
import { CheckCircle2, Shield, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { formatPLN, formatShortDatePL, getExactAge } from '../game/catalog';
import {
  SaveGame,
  TheftInsurerId,
  TheftPolicyDurationMonths,
} from '../game/types';
import {
  cancelVehicleTheftPolicy,
  getActiveTheftPolicyForVehicle,
  listInsurableVehicles,
  purchaseVehicleTheftPolicy,
  quoteVehicleTheftInsurance,
  renewVehicleTheftPolicy,
  submitVehicleTheftClaim,
  THEFT_INSURERS,
} from '../game/vehicleInsuranceSystem';

export interface OptionalPurchaseTheftAddonState {
  enabled: boolean;
  insurerId: TheftInsurerId;
  durationMonths: TheftPolicyDurationMonths;
  coversContents: boolean;
  payMethod: 'bank' | 'cash';
}

export const DEFAULT_OPTIONAL_THEFT_ADDON: OptionalPurchaseTheftAddonState = {
  enabled: false,
  insurerId: 'warta_kradziez',
  durationMonths: 12,
  coversContents: false,
  payMethod: 'bank',
};

export const OptionalPurchaseTheftInsuranceBox: React.FC<{
  value: OptionalPurchaseTheftAddonState;
  onChange: (next: OptionalPurchaseTheftAddonState) => void;
  vehicleValuePln: number;
  vehicleKind: 'car' | 'moto' | 'quad' | 'truck';
  hasAlarm?: boolean;
  hasImmobilizer?: boolean;
  isLuxuryOrSport?: boolean;
  ownerAgeYears?: number;
}> = ({
  value,
  onChange,
  vehicleValuePln,
  vehicleKind,
  hasAlarm,
  hasImmobilizer,
  isLuxuryOrSport,
  ownerAgeYears,
}) => {
  const quote = useMemo(
    () =>
      quoteVehicleTheftInsurance({
        insurerId: value.insurerId,
        durationMonths: value.durationMonths,
        coversContents: value.coversContents,
        vehicleValuePln,
        vehicleKind,
        hasAlarm,
        hasImmobilizer,
        isLuxuryOrSport,
        ownerAgeYears,
      }),
    [
      value.insurerId,
      value.durationMonths,
      value.coversContents,
      vehicleValuePln,
      vehicleKind,
      hasAlarm,
      hasImmobilizer,
      isLuxuryOrSport,
      ownerAgeYears,
    ]
  );

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-900/80 p-3 space-y-2.5 text-xs">
      <label className="flex items-start justify-between gap-2 cursor-pointer">
        <div className="flex items-start gap-2">
          <input
            type="checkbox"
            checked={value.enabled}
            onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded accent-sky-600 cursor-pointer"
          />
          <div>
            <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-sky-500" />
              Nieobowiązkowe ubezpieczenie od kradzieży
            </p>
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
              Opcjonalne — nie jest wymagane do zakupu. Możesz je wykupić również później.
            </p>
          </div>
        </div>
        {value.enabled && (
          <span className="font-mono font-black text-sky-600 dark:text-sky-300 shrink-0">
            +{formatPLN(quote.premiumPln)}
          </span>
        )}
      </label>

      {value.enabled && (
        <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {THEFT_INSURERS.map((ins) => {
              const insQuote = quoteVehicleTheftInsurance({
                insurerId: ins.id,
                durationMonths: value.durationMonths,
                coversContents: value.coversContents,
                vehicleValuePln,
                vehicleKind,
                hasAlarm,
                hasImmobilizer,
                isLuxuryOrSport,
                ownerAgeYears,
              });
              const active = value.insurerId === ins.id;
              return (
                <button
                  key={ins.id}
                  type="button"
                  onClick={() => onChange({ ...value, insurerId: ins.id })}
                  className={`rounded-lg border p-2 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-sky-500 bg-sky-500/15 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-bold text-[11px]">
                    <span>{ins.name}</span>
                    <span className="font-mono text-sky-600 dark:text-sky-300">
                      {formatPLN(insQuote.premiumPln)}
                    </span>
                  </div>
                  <p className="text-[9.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Limit {formatPLN(insQuote.coverageLimitPln)} · Udział własny {ins.deductiblePct}%
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1">
              {([1, 6, 12] as TheftPolicyDurationMonths[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChange({ ...value, durationMonths: m })}
                  className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                    value.durationMonths === m
                      ? 'bg-sky-600 text-white'
                      : 'bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {m === 1 ? '1 mies.' : m === 6 ? '6 mies. (-10%)' : '12 mies. (-18%)'}
                </button>
              ))}
            </div>
            <label className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={value.coversContents}
                onChange={(e) => onChange({ ...value, coversContents: e.target.checked })}
                className="rounded accent-sky-600"
              />
              <span>Zawartość bagażnika i schowka (+{formatPLN(quote.contentsCoverageLimitPln || quote.insurer.contentsLimitPln)})</span>
            </label>
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
            Wyłączenie: {quote.exclusions[0]}.
          </p>
        </div>
      )}
    </div>
  );
};

export const VehicleTheftInsurancePanel: React.FC<{
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  focusVehicleId?: string;
  onNotify?: (ok: boolean, text: string) => void;
  compact?: boolean;
}> = ({ save, onUpdateSave, focusVehicleId, onNotify, compact = false }) => {
  const insurable = useMemo(() => listInsurableVehicles(save), [save]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    focusVehicleId || insurable[0]?.vehicleId || ''
  );
  const [selectedInsurerId, setSelectedInsurerId] = useState<TheftInsurerId>('warta_kradziez');
  const [durationMonths, setDurationMonths] = useState<TheftPolicyDurationMonths>(12);
  const [coversContents, setCoversContents] = useState<boolean>(false);
  const [payMethod, setPayMethod] = useState<'bank' | 'cash'>('bank');

  const resolvedVehicleId = focusVehicleId || selectedVehicleId || insurable[0]?.vehicleId || '';
  const targetVehicle = insurable.find((v) => v.vehicleId === resolvedVehicleId) ?? null;
  const activePolicy = resolvedVehicleId
    ? getActiveTheftPolicyForVehicle(save, resolvedVehicleId)
    : null;
  const ageYears = getExactAge(save.birthDate, save.currentDate).years;

  const currentQuote = useMemo(() => {
    if (!targetVehicle) return null;
    return quoteVehicleTheftInsurance({
      insurerId: selectedInsurerId,
      durationMonths,
      coversContents,
      vehicleValuePln: targetVehicle.estimatedValuePln,
      vehicleKind: targetVehicle.vehicleKind,
      hasAlarm: targetVehicle.hasAlarm,
      hasImmobilizer: targetVehicle.hasImmobilizer,
      isLuxuryOrSport: targetVehicle.isLuxuryOrSport,
      ownerAgeYears: ageYears,
    });
  }, [targetVehicle, selectedInsurerId, durationMonths, coversContents, ageYears]);

  const allPolicies = save.vehicleTheftPolicies || [];
  const allClaims = save.vehicleTheftClaims || [];

  const notify = (ok: boolean, text: string) => {
    onNotify?.(ok, text);
  };

  return (
    <div className={`space-y-3 ${compact ? 'text-xs' : 'text-xs'}`}>
      <div className="rounded-xl border border-sky-500/35 bg-sky-50/70 dark:bg-sky-950/25 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              Dobrowolne ubezpieczenie od kradzieży (Auta / Moto / Quady / Ciężarówki)
            </p>
            <p className="text-[10.5px] text-slate-600 dark:text-slate-400">
              Opcjonalna polisa chroniąca przed kradzieżą pojazdu oraz (opcjonalnie) gotówki i rzeczy z bagażnika.
            </p>
          </div>
        </div>

        {!focusVehicleId && insurable.length > 0 && (
          <div>
            <label className="block text-[10.5px] font-bold text-slate-500 dark:text-slate-400 mb-1">
              Wybierz pojazd z Twojej floty ({insurable.length})
            </label>
            <select
              value={resolvedVehicleId}
              onChange={(e) => setSelectedVehicleId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
            >
              {insurable.map((v) => (
                <option key={v.vehicleId} value={v.vehicleId}>
                  [{v.vehicleKind.toUpperCase()}] {v.vehicleLabel} · {v.plateNumber} ({formatPLN(v.estimatedValuePln)})
                  {v.isStolen ? ' [SKRADZIONY]' : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        {targetVehicle && activePolicy ? (
          <div className="rounded-xl border border-emerald-500/45 bg-white dark:bg-slate-900 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                {activePolicy.policyNumber} · {activePolicy.insurerName}
              </span>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                AKTYWNA do {formatShortDatePL(activePolicy.endDate)}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[10.5px] text-slate-600 dark:text-slate-300">
              <div>
                Suma ubezpieczenia: <strong>{formatPLN(activePolicy.coverageLimitPln)}</strong>
              </div>
              <div>
                Udział własny: <strong>{activePolicy.deductiblePct}% ({formatPLN(activePolicy.deductiblePln)})</strong>
              </div>
              <div>
                Zawartość auta:{' '}
                <strong>
                  {activePolicy.coversContents
                    ? `TAK (do ${formatPLN(activePolicy.contentsCoverageLimitPln)})`
                    : 'NIE'}
                </strong>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {([1, 6, 12] as TheftPolicyDurationMonths[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    const res = renewVehicleTheftPolicy(save, activePolicy.id, m, payMethod);
                    if (res.error) notify(false, res.error);
                    else {
                      onUpdateSave(res.nextState);
                      notify(true, res.message || 'Przedłużono polisę.');
                    }
                  }}
                  className="rounded-lg bg-sky-600 hover:bg-sky-500 px-2.5 py-1 text-[10.5px] font-bold text-white cursor-pointer"
                >
                  Przedłuż +{m}m
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  const res = cancelVehicleTheftPolicy(save, activePolicy.id);
                  if (res.error) notify(false, res.error);
                  else {
                    onUpdateSave(res.nextState);
                    notify(true, res.message || 'Wypowiedziano polisę.');
                  }
                }}
                className="rounded-lg border border-rose-500/50 bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-1 text-[10.5px] font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
              >
                Wypowiedz polisę
              </button>
            </div>
          </div>
        ) : targetVehicle && !targetVehicle.isStolen && currentQuote ? (
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {THEFT_INSURERS.map((ins) => {
                const q = quoteVehicleTheftInsurance({
                  insurerId: ins.id,
                  durationMonths,
                  coversContents,
                  vehicleValuePln: targetVehicle.estimatedValuePln,
                  vehicleKind: targetVehicle.vehicleKind,
                  hasAlarm: targetVehicle.hasAlarm,
                  hasImmobilizer: targetVehicle.hasImmobilizer,
                  isLuxuryOrSport: targetVehicle.isLuxuryOrSport,
                  ownerAgeYears: ageYears,
                });
                const selected = selectedInsurerId === ins.id;
                return (
                  <button
                    key={ins.id}
                    type="button"
                    onClick={() => setSelectedInsurerId(ins.id)}
                    className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-sky-500 bg-sky-500/15'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-bold text-slate-900 dark:text-white">
                      <span>{ins.name}</span>
                      <span className="font-mono text-sky-600 dark:text-sky-300">
                        {formatPLN(q.premiumPln)}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {ins.tagline}
                    </p>
                    <p className="text-[10px] font-mono text-slate-600 dark:text-slate-300 mt-1">
                      Limit {formatPLN(q.coverageLimitPln)} · Udział własny {ins.deductiblePct}% · Weryfikacja {ins.claimReviewDays} dni
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1">
                {([1, 6, 12] as TheftPolicyDurationMonths[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDurationMonths(m)}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                      durationMonths === m
                        ? 'bg-sky-600 text-white'
                        : 'bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {m === 1 ? '1 mies.' : m === 6 ? '6 mies. (-10%)' : '12 mies. (-18%)'}
                  </button>
                ))}
              </div>

              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setPayMethod('bank')}
                  className={`px-2 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                    payMethod === 'bank' ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  💳 Bank
                </button>
                <button
                  type="button"
                  onClick={() => setPayMethod('cash')}
                  className={`px-2 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                    payMethod === 'cash' ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  💵 Gotówka
                </button>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={coversContents}
                onChange={(e) => setCoversContents(e.target.checked)}
                className="rounded accent-sky-600"
              />
              <span>
                Rozszerz o ochronę gotówki ze schowka i przedmiotów z bagażnika (limit{' '}
                {formatPLN(currentQuote.insurer.contentsLimitPln)})
              </span>
            </label>

            <div className="rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 px-2.5 py-2 text-[10px] text-slate-600 dark:text-slate-400">
              <strong>Wyłączenia odpowiedzialności (OWU):</strong>{' '}
              {currentQuote.exclusions.join(' · ')}
            </div>

            <button
              type="button"
              onClick={() => {
                const res = purchaseVehicleTheftPolicy(save, {
                  vehicleId: targetVehicle.vehicleId,
                  insurerId: selectedInsurerId,
                  durationMonths,
                  coversContents,
                  payMethod,
                });
                if (res.error) notify(false, res.error);
                else {
                  onUpdateSave(res.nextState);
                  notify(true, res.message || 'Wykupiono polisę od kradzieży.');
                }
              }}
              className="w-full min-h-[38px] rounded-xl bg-sky-600 hover:bg-sky-500 px-3 py-2 text-xs font-black text-white cursor-pointer"
            >
              Wykup dobrowolną polisę ({formatPLN(currentQuote.premiumPln)})
            </button>
          </div>
        ) : (
          <p className="text-[11px] text-slate-500">
            {targetVehicle?.isStolen
              ? 'Pojazd ma status SKRADZIONY — poniżej możesz zgłosić szkodę ubezpieczycielowi, jeśli miałeś aktywną polisę.'
              : 'Brak pojazdów w garażu do ubezpieczenia.'}
          </p>
        )}
      </div>

      {/* Claim submission for stolen vehicles / stolen contents with policies */}
      {allPolicies.some((p) => {
        const car = (save.ownedCars || []).find((o) => o.id === p.vehicleId);
        return (
          (p.status === 'active' || p.status === 'expired') &&
          Boolean(car && (car.vehicleStatus === 'skradziony' || car.lastContentsTheft))
        );
      }) && (
        <div className="rounded-xl border border-amber-500/45 bg-amber-50/70 dark:bg-amber-950/25 p-3 space-y-2">
          <p className="font-black text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-500" />
            Zgłoszenie szkody kradzieżowej do ubezpieczyciela
          </p>
          {allPolicies
            .filter((p) => {
              const car = (save.ownedCars || []).find((o) => o.id === p.vehicleId);
              return (
                (p.status === 'active' || p.status === 'expired') &&
                Boolean(car && (car.vehicleStatus === 'skradziony' || car.lastContentsTheft))
              );
            })
            .map((p) => {
              const policeRep = (save.policeTheftReports || []).find(
                (r) => r.vehicleId === p.vehicleId
              );
              return (
                <div
                  key={p.id}
                  className="rounded-lg bg-white dark:bg-slate-900 border border-amber-400/40 p-2.5 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {p.vehicleLabel} · {p.policyNumber} ({p.insurerName})
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {policeRep
                        ? `Powiązane zgłoszenie Policji: ${policeRep.caseNumber}`
                        : 'Uwaga: kradzież całego pojazdu wymaga uprzedniego zgłoszenia na Policję!'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = submitVehicleTheftClaim(save, {
                        policyId: p.id,
                        policeReportId: policeRep?.id,
                      });
                      if (res.error) notify(false, res.error);
                      else {
                        onUpdateSave(res.nextState);
                        notify(true, res.message || 'Złożono roszczenie.');
                      }
                    }}
                    className="rounded-lg bg-amber-600 hover:bg-amber-500 px-3 py-1.5 text-[11px] font-black text-white cursor-pointer"
                  >
                    Zgłoś szkodę
                  </button>
                </div>
              );
            })}
        </div>
      )}

      {/* Claims status list */}
      {allClaims.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
            Zgłoszone szkody i odszkodowania ({allClaims.length})
          </p>
          {allClaims.map((cl) => (
            <div
              key={cl.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {cl.claimNumber} · {cl.insurerName}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase ${
                    cl.status === 'wyplacone'
                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                      : cl.status === 'odmowa'
                        ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                        : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {cl.status === 'wyplacone' && <CheckCircle2 className="w-3 h-3" />}
                  {cl.status === 'odmowa' && <XCircle className="w-3 h-3" />}
                  {cl.status === 'wyplacone'
                    ? `Wypłacono ${formatPLN(cl.approvedPayoutPln)}`
                    : cl.status === 'odmowa'
                      ? 'Odmowa'
                      : cl.status === 'weryfikacja'
                        ? 'Weryfikacja'
                        : 'Złożone'}
                </span>
              </div>
              <p className="text-[10.5px] text-slate-600 dark:text-slate-300">{cl.decisionReason}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
