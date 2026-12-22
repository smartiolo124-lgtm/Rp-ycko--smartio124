import React, { useMemo, useState } from 'react';
import { Building2, Check, Sparkles, Store } from 'lucide-react';
import {
  BUSINESS_INDUSTRIES,
  BUSINESS_PLOTS_CATALOG,
  getBusinessIndustryById,
  isIndustrySynergyMatch,
} from '../../../game/business';
import { formatPLN } from '../../../game/catalog';
import {
  buyBusinessPlot,
  configureBusinessPlotActivity,
} from '../../../game/engine';
import { evaluateBusinessIndustryReadiness } from '../../../game/skillsExperience';
import type {
  BusinessIndustryId,
  BusinessPlotId,
  SaveGame,
} from '../../../game/types';

interface CompanyReadyPremisesSectionProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onNotify: (ok: boolean, text: string) => void;
  onGoToDocuments: () => void;
  onManagePlot: (plotId: BusinessPlotId) => void;
}

export const CompanyReadyPremisesSection: React.FC<CompanyReadyPremisesSectionProps> = ({
  save,
  onUpdateSave,
  onNotify,
  onGoToDocuments,
  onManagePlot,
}) => {
  const biz = save.business;
  const isActiveCompany = biz?.status === 'active';
  const [filter, setFilter] = useState<'all' | 'available' | 'owned'>('all');
  const [paymentMode, setPaymentMode] = useState<'business_bank' | 'personal_bank' | 'investment_loan'>(
    'business_bank'
  );
  const [configuringPlotId, setConfiguringPlotId] = useState<BusinessPlotId | null>(null);
  const [pickedIndustryByPlot, setPickedIndustryByPlot] = useState<Record<string, BusinessIndustryId>>({});
  const [customUnitNames, setCustomUnitNames] = useState<Record<string, string>>({});

  const ownedPlotIds = useMemo(
    () => new Set((biz?.ownedPlots || []).map((p) => p.plotId)),
    [biz?.ownedPlots]
  );

  const visiblePlots = useMemo(() => {
    if (filter === 'owned') return BUSINESS_PLOTS_CATALOG.filter((p) => ownedPlotIds.has(p.id));
    if (filter === 'available') return BUSINESS_PLOTS_CATALOG.filter((p) => !ownedPlotIds.has(p.id));
    return BUSINESS_PLOTS_CATALOG;
  }, [filter, ownedPlotIds]);

  const personalBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const bizBal = biz?.businessBalance || 0;

  return (
    <div className="space-y-3">
      {!isActiveCompany && (
        <div className="rounded-xl border border-amber-500/45 bg-amber-50 dark:bg-amber-950/30 p-3 space-y-2">
          <div className="text-xs font-extrabold text-amber-900 dark:text-amber-200">
            Wymagana aktywna rejestracja firmy
          </div>
          <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
            Aby kupować gotowe lokale z budynkami dla swojej firmy, wypełnij wniosek i podpisz 7 dokumentów w zakładce Dokumenty.
          </p>
          <button
            type="button"
            onClick={onGoToDocuments}
            className="min-h-[42px] px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            Przejdź do Dokumentów
          </button>
        </div>
      )}

      {/* Filter & Payment Source Strip */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              ['all', `Wszystkie (${BUSINESS_PLOTS_CATALOG.length})`],
              ['available', `Wolne (${BUSINESS_PLOTS_CATALOG.length - ownedPlotIds.size})`],
              ['owned', `Twoje (${ownedPlotIds.size})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`min-h-[38px] rounded-lg text-[10.5px] font-bold cursor-pointer whitespace-nowrap px-1.5 ${
                filter === id
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="space-y-1">
          <div className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
            Źródło finansowania zakupu
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setPaymentMode('business_bank')}
              className={`min-h-[44px] rounded-xl border px-2 py-1 text-left cursor-pointer ${
                paymentMode === 'business_bank'
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/35'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
              }`}
            >
              <div className="text-[10px] font-bold text-slate-900 dark:text-white truncate">mBiznes</div>
              <div className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 tabular-nums truncate">
                {formatPLN(bizBal)}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMode('personal_bank')}
              className={`min-h-[44px] rounded-xl border px-2 py-1 text-left cursor-pointer ${
                paymentMode === 'personal_bank'
                  ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/35'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
              }`}
            >
              <div className="text-[10px] font-bold text-slate-900 dark:text-white truncate">Osobiste</div>
              <div className="text-[10px] font-mono text-sky-600 dark:text-sky-400 tabular-nums truncate">
                {formatPLN(personalBank)}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMode('investment_loan')}
              className={`min-h-[44px] rounded-xl border px-2 py-1 text-left cursor-pointer ${
                paymentMode === 'investment_loan'
                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/35'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
              }`}
            >
              <div className="text-[10px] font-bold text-slate-900 dark:text-white truncate">Kredyt 20%</div>
              <div className="text-[10px] text-amber-600 dark:text-amber-400 truncate">48 rat</div>
            </button>
          </div>
        </div>
      </div>

      {/* Catalog List */}
      {visiblePlots.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-center text-xs text-slate-500 dark:text-slate-400">
          Brak lokali w wybranym filtrze.
        </div>
      ) : (
        visiblePlots.map((plot) => {
          const owned = biz?.ownedPlots?.find((p) => p.plotId === plot.id);
          const downPayment = Math.round(plot.price * 0.2);
          const currentInd = owned?.industryId ? getBusinessIndustryById(owned.industryId) : null;
          const isConfigOpen = configuringPlotId === plot.id;
          const selectedIndId: BusinessIndustryId =
            pickedIndustryByPlot[plot.id] ||
            owned?.industryId ||
            plot.recommendedIndustries[0] ||
            biz?.primaryIndustryId ||
            'cattle_farm';

          return (
            <div
              key={plot.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                    {plot.district} · {plot.areaSqm.toLocaleString('pl-PL')} m² · {plot.buildingStyle}
                  </div>
                  <h4 className="text-xs font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {plot.name}
                  </h4>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-xs font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatPLN(plot.price)}
                  </div>
                  <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                    Wkład 20%: {formatPLN(downPayment)}
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                {plot.buildingSummary}
              </p>

              <div className="text-[10.5px] text-sky-700 dark:text-sky-300">
                Premia +20% lokalizacji:{' '}
                <span className="font-bold">
                  {plot.recommendedIndustries
                    .map((id) => {
                      const i = getBusinessIndustryById(id);
                      return `${i.emoji} ${i.shortName}`;
                    })
                    .join(', ')}
                </span>
              </div>

              {!owned ? (
                <button
                  type="button"
                  disabled={!isActiveCompany}
                  onClick={() => {
                    const res = buyBusinessPlot(save, plot.id, paymentMode);
                    onNotify(res.ok, res.message);
                    if (res.ok) {
                      onUpdateSave(res.nextState);
                      setConfiguringPlotId(plot.id);
                    }
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Store className="w-4 h-4" />
                  <span>
                    {paymentMode === 'investment_loan'
                      ? `Kup na kredyt (wpłata ${formatPLN(downPayment)})`
                      : `Kup gotowe miejsce (${formatPLN(plot.price)})`}
                  </span>
                </button>
              ) : (
                <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 truncate">
                      {currentInd
                        ? `Aktywna branża: ${currentInd.emoji} ${currentInd.shortName} (Poz. ${owned.level})`
                        : 'Lokal kupiony — wybierz branżę startową'}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfiguringPlotId(isConfigOpen ? null : plot.id)}
                        className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-[10.5px] font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
                      >
                        {isConfigOpen ? 'Ukryj' : currentInd ? 'Zmień branżę' : 'Wybierz branżę'}
                      </button>
                      {currentInd && (
                        <button
                          type="button"
                          onClick={() => onManagePlot(plot.id)}
                          className="min-h-[36px] px-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1"
                        >
                          <Building2 className="w-3 h-3" />
                          Zarządzaj
                        </button>
                      )}
                    </div>
                  </div>

                  {isConfigOpen && (
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2.5 space-y-2">
                      <input
                        type="text"
                        value={customUnitNames[plot.id] ?? owned.customUnitName ?? ''}
                        onChange={(e) =>
                          setCustomUnitNames((prev) => ({ ...prev, [plot.id]: e.target.value }))
                        }
                        placeholder="Nazwa placówki (szyld na budynku)..."
                        className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-900 dark:text-white"
                      />

                      <div className="grid grid-cols-1 gap-1.5 max-h-[160px] overflow-y-auto pr-0.5">
                        {BUSINESS_INDUSTRIES.map((ind) => {
                          const selected = selectedIndId === ind.id;
                          const synergy = isIndustrySynergyMatch(plot, ind.id);
                          const isSameAsCurrent = owned.industryId === ind.id;
                          const cost = isSameAsCurrent
                            ? 0
                            : owned.industryId
                              ? Math.round(ind.setupCost * 0.6)
                              : ind.setupCost;
                          const readiness = evaluateBusinessIndustryReadiness(save, ind.id);
                          return (
                            <button
                              key={ind.id}
                              type="button"
                              onClick={() =>
                                setPickedIndustryByPlot((prev) => ({ ...prev, [plot.id]: ind.id }))
                              }
                              className={`rounded-lg border p-2 text-left flex items-center justify-between gap-2 cursor-pointer ${
                                selected
                                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/35'
                                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                                  {ind.emoji} {ind.shortName}{' '}
                                  {synergy && (
                                    <span className="text-emerald-600 dark:text-emerald-400">
                                      · +20% Synergia
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                                  +{formatPLN(ind.baseDailyRevenue)}/d · Wiedza {readiness.scorePct}%
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0 font-mono text-[10.5px] font-bold text-amber-600 dark:text-amber-300">
                                {cost === 0 ? 'Aktywna' : formatPLN(cost)}
                                {selected && <Check className="w-3.5 h-3.5 text-emerald-500" />}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const res = configureBusinessPlotActivity(
                            save,
                            plot.id,
                            selectedIndId,
                            customUnitNames[plot.id]
                          );
                          onNotify(res.ok, res.message);
                          if (res.ok) {
                            onUpdateSave(res.nextState);
                            setConfiguringPlotId(null);
                          }
                        }}
                        className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Wyposaż i uruchom działalność</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
};
