import React, { useMemo, useRef, useState } from 'react';
import { AnimatedFinancialModal } from './ui/AnimatedFinancialModal';
import {
  AlertTriangle,
  ArrowUpCircle,
  Briefcase,
  Building2,
  Check,
  Flame,
  MapPin,
  Navigation,
  PauseCircle,
  PlayCircle,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserMinus,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import {
  BUSINESS_INDUSTRIES,
  BusinessPlotSpec,
  computePlotDailyFinancials,
  getBusinessIndustryById,
  getPlotUpgradeCost,
  isIndustrySynergyMatch,
} from '../game/business';
import { evaluateBusinessIndustryReadiness } from '../game/skillsExperience';
import { getPlotComplianceSnapshot } from '../game/businessCompliance';
import {
  BUSINESS_SERVICE_CATALOG,
  computeMBiznesServiceMonthlyCost,
  normalizeHiredServices,
} from '../game/businessServices';
import { calculateMonthlyInstallment, formatPLN } from '../game/catalog';
import {
  appealBusinessFine,
  buyBusinessPlot,
  configureBusinessPlotActivity,
  fireBusinessPlotEmployee,
  hireBusinessPlotEmployee,
  maintainBusinessPlotCompliance,
  payBusinessObligation,
  payBusinessPlotPayrollNow,
  performBusinessOwnerShift,
  resolveBusinessCrisisAction,
  toggleBusinessPlotOpen,
  toggleHireMBiznesService,
  upgradeBusinessPlotLevel,
} from '../game/engine';
import { BusinessIndustryId, SaveGame } from '../game/types';

interface LiveBusinessPlotModalProps {
  isOpen?: boolean;
  plot: BusinessPlotSpec | null;
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onNavigateToMBankBranch?: () => void;
}

export const LiveBusinessPlotModal: React.FC<LiveBusinessPlotModalProps> = ({
  isOpen = true,
  plot: plotProp,
  save,
  onUpdateSave,
  onClose,
  onToast,
  onNavigateToMBankBranch,
}) => {
  const lastPlotRef = useRef<BusinessPlotSpec | null>(plotProp);
  if (plotProp) {
    lastPlotRef.current = plotProp;
  }
  const plot = plotProp ?? lastPlotRef.current;

  const biz = save.business;
  const isCompanyActive = Boolean(biz && biz.status === 'active');
  const ownedPlot = plot ? biz?.ownedPlots.find((p) => p.plotId === plot.id) || null : null;
  const personalBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const businessBank = biz?.businessBalance || 0;

  const [paymentMode, setPaymentMode] = useState<'personal_bank' | 'business_bank' | 'investment_loan'>(
    personalBank >= (plot?.price ?? 0) ? 'personal_bank' : 'investment_loan'
  );
  const [selectedIndustryId, setSelectedIndustryId] = useState<BusinessIndustryId>(
    ownedPlot?.industryId || plot?.recommendedIndustries[0] || biz?.primaryIndustryId || 'cattle_farm'
  );
  const [customUnitName, setCustomUnitName] = useState<string>(ownedPlot?.customUnitName || '');
  const [categoryFilter, setCategoryFilter] = useState<string>('Wszystkie');
  const [showIndustryChanger, setShowIndustryChanger] = useState<boolean>(false);

  const downPayment20 = Math.round((plot?.price ?? 0) * 0.2);
  const loanPrincipal = (plot?.price ?? 0) - downPayment20;
  const loanMonthlyInstallment = calculateMonthlyInstallment(loanPrincipal, 11.5, 48);

  const activeIndustry = ownedPlot?.industryId
    ? getBusinessIndustryById(ownedPlot.industryId)
    : null;
  const dailyFin = useMemo(() => {
    if (!plot || !ownedPlot || !biz) return null;
    return computePlotDailyFinancials(plot, ownedPlot, biz.legalForm, biz.activeCrisis);
  }, [plot, ownedPlot, biz]);

  const complianceSnap = useMemo(() => {
    if (!ownedPlot) return null;
    return getPlotComplianceSnapshot(ownedPlot);
  }, [ownedPlot]);

  const plotUnpaidFines = useMemo(() => {
    if (!biz || !ownedPlot) return [];
    return (biz.obligations || []).filter(
      (o) => o.status === 'unpaid' && o.plotId === ownedPlot.plotId
    );
  }, [biz, ownedPlot]);

  const filteredIndustries = useMemo(() => {
    if (categoryFilter === 'Wszystkie') return BUSINESS_INDUSTRIES;
    return BUSINESS_INDUSTRIES.filter((i) => i.category === categoryFilter);
  }, [categoryFilter]);

  const chosenIndustrySpec = getBusinessIndustryById(selectedIndustryId);
  const chosenSetupCost =
    ownedPlot?.industryId === selectedIndustryId
      ? 0
      : ownedPlot?.industryId
        ? Math.round(chosenIndustrySpec.setupCost * 0.6)
        : chosenIndustrySpec.setupCost;

  const shiftsToday =
    ownedPlot && ownedPlot.lastOwnerShiftDate === save.currentDate
      ? ownedPlot.ownerShiftsToday || 0
      : 0;

  const handleBuyPlot = () => {
    if (!plot) return;
    const res = buyBusinessPlot(save, plot.id, paymentMode);
    onToast(res.ok ? 'ok' : 'err', res.message);
    if (res.ok) onUpdateSave(res.nextState);
  };

  const handleLaunchIndustry = () => {
    if (!plot) return;
    const res = configureBusinessPlotActivity(save, plot.id, selectedIndustryId, customUnitName);
    onToast(res.ok ? 'ok' : 'err', res.message);
    if (res.ok) {
      onUpdateSave(res.nextState);
      setShowIndustryChanger(false);
    }
  };

  const handleAction = (res: { ok: boolean; message: string; nextState: SaveGame }) => {
    onToast(res.ok ? 'ok' : 'err', res.message);
    if (res.ok) onUpdateSave(res.nextState);
  };

  if (!plot) return null;

  return (
    <AnimatedFinancialModal
      isOpen={Boolean(isOpen && plotProp)}
      onClose={onClose}
      zIndexClass="z-50"
      backdropClassName="bg-slate-950/85 backdrop-blur-sm p-2 sm:p-4"
      panelClassName="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-slate-700/80 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden"
      ariaLabel={plot.name}
    >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-800 bg-slate-900/75 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>{plot.district}</span>
              <span aria-hidden="true">·</span>
              <span>{plot.zoneLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{plot.areaSqm.toLocaleString('pl-PL')} m²</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white mt-0.5 truncate">
              {ownedPlot && activeIndustry
                ? `${activeIndustry.emoji} ${ownedPlot.customUnitName || plot.name}`
                : plot.name}
            </h2>
            <p className="text-xs text-slate-300 mt-1">{plot.buildingSummary}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 flex items-center justify-center text-slate-300 hover:text-white shrink-0 cursor-pointer"
            aria-label="Zamknij okno obszaru firmowego"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Balances strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
              <div className="text-slate-400">Konto osobiste mBank</div>
              <div className="font-mono text-sm font-bold text-white tabular-nums mt-0.5">
                {formatPLN(personalBank)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
              <div className="text-slate-400">Konto Firmowe mBiznes</div>
              <div className="font-mono text-sm font-bold text-emerald-400 tabular-nums mt-0.5">
                {isCompanyActive ? formatPLN(businessBank) : 'Nieaktywne'}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
              <div className="text-slate-400">Status nieruchomości</div>
              <div className="text-sm font-bold text-sky-300 mt-0.5">
                {ownedPlot
                  ? ownedPlot.closedByAuthorityReason
                    ? '🚫 Zaplombowany przez kontrolę!'
                    : activeIndustry
                      ? ownedPlot.isOpen
                        ? 'Własność · Aktywna firma'
                        : 'Własność · Wstrzymana'
                      : 'Własność · Wybierz branżę'
                  : `Na sprzedaż · ${formatPLN(plot.price)}`}
              </div>
            </div>
          </div>

          {/* CASE A: NO ACTIVE COMPANY YET */}
          {!isCompanyActive && (
            <div className="rounded-xl border border-amber-600/50 bg-amber-950/25 p-5 space-y-4">
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-amber-200">
                  Do zakupu tego obszaru wymagana jest aktywna firma mBiznes
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {biz?.status === 'pending_branch_signing'
                    ? `Twój wniosek „${biz.companyName}” (${biz.applicationRef}) jest już gotowy! Udaj się teraz osobiście do Oddziału mBank na mapie, aby podpisać 7 dokumentów u Doradcy.`
                    : 'Otwórz aplikację mBank w telefonie i wybierz „Stwórz mBiznes” (lub odwiedź Oddział mBank na mapie), aby założyć firmę i podpisać osobiście komplet 7 dokumentów.'}
                </p>
              </div>
              <div className="text-xs text-slate-300">
                Rekomendowane branże dla tej lokalizacji (+25% premii):{' '}
                <strong className="text-white">
                  {plot.recommendedIndustries
                    .map((id) => {
                      const ind = getBusinessIndustryById(id);
                      return `${ind.emoji} ${ind.shortName}`;
                    })
                    .join(' · ')}
                </strong>
              </div>
              {onNavigateToMBankBranch && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigateToMBankBranch();
                    onClose();
                  }}
                  className="py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Prowadź do Oddziału mBank (podpisz dokumenty)</span>
                </button>
              )}
            </div>
          )}

          {/* CASE B: COMPANY ACTIVE, PLOT NOT YET PURCHASED */}
          {isCompanyActive && !ownedPlot && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white">
                    Obszar z gotowym budynkiem na sprzedaż
                  </span>
                  <span className="font-mono text-lg font-bold text-emerald-400 tabular-nums">
                    {formatPLN(plot.price)}
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  Po zakupie możesz w tym budynku uruchomić <strong>dowolną z 12 branż</strong> (np.
                  hodowlę bydła, Żabkę, warsztat mechanika, piekarnię, bistro, myjnię, IT lub transport).
                  Największą premię (+25% przychodu) dają tu:{' '}
                  <span className="text-emerald-300 font-semibold">
                    {plot.recommendedIndustries
                      .map((id) => {
                        const ind = getBusinessIndustryById(id);
                        return `${ind.emoji} ${ind.shortName}`;
                      })
                      .join(', ')}
                  </span>
                  .
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMode('personal_bank')}
                  className={`text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                    paymentMode === 'personal_bank'
                      ? 'border-sky-400 bg-sky-950/40'
                      : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold text-white">Przelew osobisty mBank</div>
                  <div className="font-mono text-sm font-bold text-sky-300 tabular-nums mt-1">
                    {formatPLN(plot.price)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    Jednorazowy zakup bez rat i odsetek.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMode('business_bank')}
                  className={`text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                    paymentMode === 'business_bank'
                      ? 'border-emerald-400 bg-emerald-950/35'
                      : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold text-white">Konto Firmowe mBiznes</div>
                  <div className="font-mono text-sm font-bold text-emerald-300 tabular-nums mt-1">
                    {formatPLN(plot.price)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    Płatność bezpośrednio z wypracowanych zysków firmy.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMode('investment_loan')}
                  className={`text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                    paymentMode === 'investment_loan'
                      ? 'border-amber-400 bg-amber-950/35'
                      : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold text-white">Kredyt Inwestycyjny mBiznes</div>
                  <div className="font-mono text-sm font-bold text-amber-300 tabular-nums mt-1">
                    Wpłata {formatPLN(downPayment20)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
                    48 rat po {formatPLN(loanMonthlyInstallment)}/mies. (RRSO 11,5%)
                  </div>
                </button>
              </div>

              <button
                type="button"
                onClick={handleBuyPlot}
                className="w-full py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Building2 className="w-4 h-4" />
                <span>
                  {paymentMode === 'investment_loan'
                    ? `Kup teren na kredyt mBiznes (wpłata ${formatPLN(downPayment20)})`
                    : `Kup ten obszar z budynkiem za ${formatPLN(plot.price)}`}
                </span>
              </button>
            </div>
          )}

          {/* CASE C: OWNED PLOT -> ACTIVE OPERATIONS DASHBOARD */}
          {isCompanyActive && ownedPlot && activeIndustry && dailyFin && !showIndustryChanger && (
            <div className="space-y-5">
              {/* Active Severe Crisis Alert Banner */}
              {biz?.activeCrisis && (dailyFin.crisisActiveHere || !biz.activeCrisis.affectedPlotId) && (() => {
                const cr = biz.activeCrisis;
                const ownerDoneToday = cr.lastOwnerInterventionDate === save.currentDate;
                return (
                  <div className="rounded-xl border border-rose-500/70 bg-rose-950/45 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-rose-200">
                        <Flame className="w-4 h-4 text-rose-400 shrink-0" />
                        <span>CIĘŻKI KRYZYS FIRMOWY · {cr.categoryLabel}</span>
                      </div>
                      <span className="font-mono text-xs font-bold text-rose-300 tabular-nums">
                        Pozostało {cr.daysLeft}/{cr.totalDays} dni
                      </span>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">{cr.title}</div>
                      <p className="text-[11px] text-rose-100/85 mt-1 leading-relaxed">
                        {cr.description} (Przychód -{Math.round((1 - cr.revenueMultiplier) * 100)}%,
                        koszty op. +{Math.round((cr.operatingCostMultiplier - 1) * 100)}%, dodatkowa
                        strata -{formatPLN(cr.dailyExtraDrainPln)}/dzień).
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => handleAction(resolveBusinessCrisisAction(save, 'full'))}
                        className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold text-left cursor-pointer"
                      >
                        <div>Pełna restrukturyzacja</div>
                        <div className="font-mono text-[11px] text-emerald-100 tabular-nums">
                          {formatPLN(cr.fullFixCost)} · kończy kryzys
                        </div>
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(cr.partialApplied)}
                        onClick={() => handleAction(resolveBusinessCrisisAction(save, 'partial'))}
                        className={`py-2 px-3 rounded-xl text-xs font-bold text-left ${
                          cr.partialApplied
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            : 'bg-amber-600 hover:bg-amber-500 text-white cursor-pointer'
                        }`}
                      >
                        <div>{cr.partialApplied ? 'Plan doraźny wdrożony' : 'Pakiet doraźny (-50% strat)'}</div>
                        <div className="font-mono text-[11px] opacity-90 tabular-nums">
                          {formatPLN(cr.partialFixCost)}
                        </div>
                      </button>
                      <button
                        type="button"
                        disabled={ownerDoneToday}
                        onClick={() =>
                          handleAction(resolveBusinessCrisisAction(save, 'owner_intervention'))
                        }
                        className={`py-2 px-3 rounded-xl text-xs font-bold text-left ${
                          ownerDoneToday
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            : 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                        }`}
                      >
                        <div>{ownerDoneToday ? 'Interwencja dziś użyta' : 'Interwencja właściciela'}</div>
                        <div className="font-mono text-[11px] opacity-90 tabular-nums">
                          -28% Energii · +3h · skraca czas
                        </div>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Live Financial KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                  <div className="text-[11px] text-slate-400">Przychód dzienny</div>
                  <div className="font-mono text-base font-bold text-emerald-400 tabular-nums mt-0.5">
                    +{formatPLN(dailyFin.dailyRevenue)}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {dailyFin.crisisActiveHere
                      ? 'Kryzys obniża utarg!'
                      : dailyFin.synergyBonusPct > 0
                        ? `Bonus lokalizacji +${dailyFin.synergyBonusPct}%`
                        : 'Standardowa strefa'}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                  <div className="text-[11px] text-slate-400">Koszty operacyjne / d</div>
                  <div className="font-mono text-base font-bold text-rose-300 tabular-nums mt-0.5">
                    -{formatPLN(dailyFin.dailyOperatingCost)}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 font-mono tabular-nums">
                    Towar, media i czynsz ({formatPLN(dailyFin.monthlyFixedCost)}/m)
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                  <div className="text-[11px] text-slate-400">Rezerwa płac / dzień</div>
                  <div className="font-mono text-base font-bold text-indigo-300 tabular-nums mt-0.5">
                    -{formatPLN(dailyFin.dailyPayrollReserve)}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 font-mono tabular-nums">
                    Naliczone w mies.: {formatPLN(Math.round(ownedPlot.monthlyAccruedPayroll || 0))}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                  <div className="text-[11px] text-slate-400">Zysk netto / dzień</div>
                  <div
                    className={`font-mono text-base font-bold tabular-nums mt-0.5 ${
                      dailyFin.dailyNet >= 0 ? 'text-white' : 'text-rose-400'
                    }`}
                  >
                    {formatPLN(dailyFin.dailyNet, true)}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 font-mono tabular-nums">
                    Poz. {ownedPlot.level}/5 · Rep. {Math.round(ownedPlot.reputation)}/100 · Zarob.{' '}
                    {formatPLN(ownedPlot.totalNetProfitEarned)}
                  </div>
                </div>
              </div>

              {/* Unprepared / Lucky Debut Status Banner */}
              {ownedPlot.unpreparedOutcome === 'stumbling' && (
                <div className="rounded-xl border border-amber-500/60 bg-amber-950/35 px-4 py-3 text-xs text-amber-100 space-y-1">
                  <div className="font-bold text-amber-300 flex items-center justify-between gap-2">
                    <span>⚠️ Brak doświadczenia w tej branży (start: {ownedPlot.competenceScoreAtStart ?? 0}%)</span>
                    <span className="font-mono text-[11px]">Potknięcia: {ownedPlot.stumbleCount ?? 0}</span>
                  </div>
                  <p className="text-[11px] text-amber-100/90 leading-relaxed">
                    Klienci i załoga widzą błędy organizacyjne (-32% przychodu, +32% kosztów, częste potknięcia finansowe i spadek reputacji). Pracuj na własnych zmianach w tym lokalu lub na etacie, aż zdobędziesz min. 38% wiedzy.
                  </p>
                </div>
              )}
              {ownedPlot.unpreparedOutcome === 'lucky_success' && (
                <div className="rounded-xl border border-emerald-500/50 bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-100">
                  <strong className="text-emerald-300">🍀 Szczęście debiutanta!</strong> Mimo niskiego doświadczenia przy starcie ({ownedPlot.competenceScoreAtStart ?? 0}%), lokal świetnie wstrzelił się w rynek (+7% utargu).
                </div>
              )}

              {/* Owner Shift + Staff + Upgrades */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="rounded-xl border border-emerald-700/50 bg-emerald-950/20 p-4 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Briefcase className="w-4 h-4 text-emerald-400" />
                      Praca własna właściciela
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                      {activeIndustry.ownerShiftLabel}. Daje dodatkowy utarg na konto firmowe oraz
                      +2 pkt reputacji (min. 22% energii, -20% En, +7 stresu).
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!ownedPlot.isOpen || shiftsToday >= 2}
                    onClick={() => handleAction(performBusinessOwnerShift(save, plot.id))}
                    className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold transition-colors ${
                      ownedPlot.isOpen && shiftsToday < 2
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {shiftsToday >= 2
                      ? 'Limit dzienny wykorzystany (2/2)'
                      : `Poprowadź zmianę (${shiftsToday}/2 dziś)`}
                  </button>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-white">
                      Personel lokalu ({ownedPlot.employees} / 5)
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Każdy pracownik podnosi przychód o{' '}
                      <strong className="text-emerald-400 font-mono">
                        +{formatPLN(activeIndustry.employeeDailyRevenueBoost)}/dzień
                      </strong>{' '}
                      (pensja {formatPLN(activeIndustry.employeeMonthlyWage)}/mies., rekrutacja 2 200 zł,
                      odprawa 35% przy zwolnieniu).
                    </p>
                    {ownedPlot.employees > 0 && (
                      <div className="text-[10.5px] font-mono text-indigo-300 tabular-nums">
                        Naliczone płace w tym mies.:{' '}
                        {formatPLN(Math.round(ownedPlot.monthlyAccruedPayroll || 0))}
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={ownedPlot.employees >= 5}
                        onClick={() => handleAction(hireBusinessPlotEmployee(save, plot.id))}
                        className={`py-2 px-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 ${
                          ownedPlot.employees < 5
                            ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Zatrudnij
                      </button>
                      <button
                        type="button"
                        disabled={ownedPlot.employees <= 0}
                        onClick={() => handleAction(fireBusinessPlotEmployee(save, plot.id))}
                        className={`py-2 px-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 ${
                          ownedPlot.employees > 0
                            ? 'bg-slate-800 hover:bg-rose-700 text-slate-200 cursor-pointer'
                            : 'bg-slate-900 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                        Zwolnij
                      </button>
                    </div>
                    {(ownedPlot.monthlyAccruedPayroll || 0) >= 50 && (
                      <button
                        type="button"
                        onClick={() => handleAction(payBusinessPlotPayrollNow(save, plot.id))}
                        className="w-full py-1.5 px-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Wallet className="w-3.5 h-3.5" />
                        <span>
                          Wypłać zaliczkę pensji ({formatPLN(Math.round(ownedPlot.monthlyAccruedPayroll || 0))})
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-white">
                      Modernizacja obiektu ({ownedPlot.level} / 5)
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                      Nowoczesne maszyny, większa wydajność i obsługa (+15% bazowego przychodu,
                      +18% kosztów operacyjnych i +4 reputacji).
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={ownedPlot.level >= 5}
                    onClick={() => handleAction(upgradeBusinessPlotLevel(save, plot.id))}
                    className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                      ownedPlot.level < 5
                        ? 'bg-amber-600 hover:bg-amber-500 text-white cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <ArrowUpCircle className="w-4 h-4" />
                    <span>
                      {ownedPlot.level >= 5
                        ? 'Maksymalny poziom (5/5)'
                        : `Rozbuduj za ${formatPLN(getPlotUpgradeCost(ownedPlot.level))}`}
                    </span>
                  </button>
                </div>
              </div>

              {/* Authority Closure Banner (Sanepid / PSP / WIOŚ seal) */}
              {ownedPlot.closedByAuthorityReason && (
                <div className="rounded-xl border border-rose-500/70 bg-rose-950/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-rose-200 flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>LOKAL ZAPLOMBOWANY PRZEZ INSPEKCJĘ!</span>
                    </div>
                    <p className="text-[11px] text-rose-100/90 leading-relaxed">
                      Powód: <strong>{ownedPlot.closedByAuthorityReason}</strong>. Obiekt nie zarabia,
                      dopóki nie usuniesz uchybień poprzez sprzątanie/przegląd naprawczy lub pełny audyt poniżej.
                    </p>
                  </div>
                  {complianceSnap && (
                    <button
                      type="button"
                      onClick={() =>
                        handleAction(maintainBusinessPlotCompliance(save, plot.id, 'full_package'))
                      }
                      className="shrink-0 py-2 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Usuń uchybienia i otwórz ({formatPLN(complianceSnap.fullPackageCost)})
                    </button>
                  )}
                </div>
              )}

              {/* Sanepid, BHP/PPOŻ & Tax/BDO Compliance Maintenance Panel */}
              {complianceSnap && (
                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
                      <h3 className="text-xs sm:text-sm font-bold text-white">
                        Kontrole Urzędowe: Sanepid, BHP/PPOŻ, KAS, BDO i UOKiK
                      </h3>
                    </div>
                    <span
                      className={`rounded-lg px-2 py-0.5 text-[11px] font-bold border ${
                        complianceSnap.riskTone === 'emerald'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                          : complianceSnap.riskTone === 'amber'
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                            : complianceSnap.riskTone === 'orange'
                              ? 'bg-orange-500/15 text-orange-300 border-orange-500/35'
                              : 'bg-rose-500/20 text-rose-300 border-rose-500/45 animate-pulse'
                      }`}
                    >
                      Ryzyko mandatu: {complianceSnap.riskLabel} ({complianceSnap.overall}%)
                    </span>
                  </div>

                  {/* 3 Compliance Meters */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
                    {[
                      {
                        label: '🧪 Higiena & Sanepid (HACCP)',
                        val: complianceSnap.hygiene,
                        sub: 'Sanepid / Weterynaria',
                      },
                      {
                        label: '🧯 BHP & PPOŻ (PIP / PSP)',
                        val: complianceSnap.bhpFire,
                        sub: 'PIP / Straż Pożarna / ITD',
                      },
                      {
                        label: '🧾 Kasa, JPK, BDO & Ceny',
                        val: complianceSnap.taxDocs,
                        sub: 'KAS / WIOŚ / UOKiK / ZAiKS',
                      },
                    ].map((m) => (
                      <div key={m.label} className="rounded-lg bg-slate-950/70 border border-slate-800 p-2.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-slate-200 truncate">{m.label}</span>
                          <span
                            className={`font-mono font-bold ${
                              m.val >= 75
                                ? 'text-emerald-400'
                                : m.val >= 50
                                  ? 'text-amber-400'
                                  : 'text-rose-400'
                            }`}
                          >
                            {m.val}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              m.val >= 75
                                ? 'bg-emerald-500'
                                : m.val >= 50
                                  ? 'bg-amber-500'
                                  : 'bg-rose-500'
                            }`}
                            style={{ width: `${m.val}%` }}
                          />
                        </div>
                        <div className="text-[10px] text-slate-400">{m.sub}</div>
                      </div>
                    ))}
                  </div>

                  {/* Preventive Maintenance Buttons */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => handleAction(maintainBusinessPlotCompliance(save, plot.id, 'hygiene'))}
                      className="py-2 px-2.5 rounded-xl border border-emerald-500/40 bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-100 text-[11px] font-bold cursor-pointer text-left"
                    >
                      <div>🧼 Sprzątanie & HACCP</div>
                      <div className="font-mono text-[10px] text-emerald-300 mt-0.5">
                        {formatPLN(complianceSnap.cleaningCost)} → 100%
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(maintainBusinessPlotCompliance(save, plot.id, 'bhp_fire'))}
                      className="py-2 px-2.5 rounded-xl border border-amber-500/40 bg-amber-950/40 hover:bg-amber-900/60 text-amber-100 text-[11px] font-bold cursor-pointer text-left"
                    >
                      <div>🧯 Przegląd BHP & PPOŻ</div>
                      <div className="font-mono text-[10px] text-amber-300 mt-0.5">
                        {formatPLN(complianceSnap.bhpCost)} → 100%
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(maintainBusinessPlotCompliance(save, plot.id, 'tax_docs'))}
                      className="py-2 px-2.5 rounded-xl border border-sky-500/40 bg-sky-950/40 hover:bg-sky-900/60 text-sky-100 text-[11px] font-bold cursor-pointer text-left"
                    >
                      <div>🧾 Kasa, JPK & BDO</div>
                      <div className="font-mono text-[10px] text-sky-300 mt-0.5">
                        {formatPLN(complianceSnap.taxAuditCost)} → 100%
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAction(maintainBusinessPlotCompliance(save, plot.id, 'full_package'))
                      }
                      className="py-2 px-2.5 rounded-xl border border-indigo-400/50 bg-indigo-600/80 hover:bg-indigo-500 text-white text-[11px] font-bold cursor-pointer text-left"
                    >
                      <div>🛡️ Pełny audyt (-15%)</div>
                      <div className="font-mono text-[10px] text-indigo-100 mt-0.5">
                        {formatPLN(complianceSnap.fullPackageCost)} · wszystko 100%
                      </div>
                    </button>
                  </div>

                  {/* Permanent Preventive Company Services (Accountant, Cleaning, BHP, Legal/BDO) */}
                  {biz && (() => {
                    const hiredServices = normalizeHiredServices(biz.hiredServices);
                    const openPlotsCount = (biz.ownedPlots || []).filter((p) => p.industryId && p.isOpen).length;
                    return (
                      <div className="pt-2.5 border-t border-slate-800 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                          <span className="font-bold text-slate-200">
                            🛡️ Stałe usługi dla firmy (księgowa, sprzątanie, BHP, BDO — blokują mandaty)
                          </span>
                          <span className="font-mono text-[10px] text-sky-300">
                            Aktywne: {hiredServices.length}/4
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {BUSINESS_SERVICE_CATALOG.map((svc) => {
                            const active = hiredServices.includes(svc.id);
                            const monthlyCost = computeMBiznesServiceMonthlyCost(svc.id, openPlotsCount);
                            return (
                              <div
                                key={svc.id}
                                className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 text-[11px] ${
                                  active
                                    ? 'border-emerald-500/50 bg-emerald-950/35 text-emerald-100'
                                    : 'border-slate-800 bg-slate-950/65 text-slate-200'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="font-bold truncate">
                                    {svc.emoji} {svc.shortName}
                                  </div>
                                  <div className="text-[10px] text-slate-400 truncate">
                                    {svc.preventsLabels[0]}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleAction(toggleHireMBiznesService(save, svc.id))}
                                  className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[10px] font-bold cursor-pointer ${
                                    active
                                      ? 'bg-emerald-500/20 hover:bg-rose-600/80 text-emerald-200 hover:text-white border border-emerald-500/40'
                                      : 'bg-sky-600 hover:bg-sky-500 text-white'
                                  }`}
                                >
                                  {active ? 'Chroni ✓ (Zakończ)' : `Wynajmij ${formatPLN(monthlyCost)}/m-c`}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Unpaid Inspection Fines for This Plot */}
              {plotUnpaidFines.length > 0 && (
                <div className="rounded-xl border border-rose-500/55 bg-rose-950/30 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-rose-200 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                      <span>Nieopłacone mandaty i kary dla tego lokalu ({plotUnpaidFines.length})</span>
                    </h3>
                  </div>
                  <div className="space-y-2">
                    {plotUnpaidFines.map((fine) => {
                      const totalDue = fine.amount + (fine.interestAccrued || 0);
                      return (
                        <div
                          key={fine.id}
                          className="rounded-xl border border-rose-500/35 bg-slate-950/80 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-xs font-bold text-white">
                              {fine.emoji} {fine.title}
                            </div>
                            <p className="text-[11px] text-slate-300 leading-snug">{fine.description}</p>
                            <div className="text-[10px] text-slate-400 flex flex-wrap gap-2 pt-0.5">
                              <span>Organ: {fine.authorityName}</span>
                              <span>Termin: {fine.dueDate}</span>
                              {fine.interestAccrued > 0 && (
                                <span className="text-rose-400 font-semibold">
                                  Odsetki: +{formatPLN(fine.interestAccrued)}
                                </span>
                              )}
                            </div>
                            {fine.appealNote && (
                              <div className="text-[10px] text-sky-300 italic">{fine.appealNote}</div>
                            )}
                          </div>
                          <div className="flex sm:flex-col items-center sm:items-end gap-1.5 shrink-0">
                            <div className="font-mono text-sm font-black text-rose-400 tabular-nums">
                              {formatPLN(totalDue)}
                            </div>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleAction(payBusinessObligation(save, fine.id, 'auto'))}
                                className="py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Opłać
                              </button>
                              {!fine.appealed && (
                                <button
                                  type="button"
                                  onClick={() => handleAction(appealBusinessFine(save, fine.id))}
                                  className="py-1.5 px-2.5 rounded-lg border border-sky-500/50 bg-sky-950/70 hover:bg-sky-900 text-sky-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Scale className="w-3 h-3" />
                                  <span>Odwołaj się</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Pause / Switch Industry controls */}
              <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleAction(toggleBusinessPlotOpen(save, plot.id))}
                  className="py-2 px-4 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 inline-flex items-center gap-2 cursor-pointer"
                >
                  {ownedPlot.isOpen ? (
                    <>
                      <PauseCircle className="w-4 h-4 text-amber-400" />
                      <span>Wstrzymaj działalność lokalu</span>
                    </>
                  ) : (
                    <>
                      <PlayCircle className="w-4 h-4 text-emerald-400" />
                      <span>Wznów działalność lokalu</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowIndustryChanger(true)}
                  className="py-2 px-4 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-sky-300 cursor-pointer"
                >
                  Przebranżuj ten budynek (zmień działalność)
                </button>
              </div>
            </div>
          )}

          {/* CASE D: OWNED PLOT -> PICK EXACT INDUSTRY TO RUN HERE */}
          {isCompanyActive && ownedPlot && (!activeIndustry || showIndustryChanger) && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Wybierz, czym dokładnie będziesz się zajmować w tym budynku
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Branże oznaczone jako „Idealne tu +25%” generują wyższy przychód dzięki charakterowi
                    tej lokalizacji, ale możesz wybrać dowolną z 12 działalności.
                  </p>
                </div>
                {showIndustryChanger && (
                  <button
                    type="button"
                    onClick={() => setShowIndustryChanger(false)}
                    className="text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Anuluj zmianę
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['Wszystkie', 'Rolnictwo', 'Handel', 'Motoryzacja', 'Gastronomia', 'Usługi', 'Logistyka'].map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                        categoryFilter === cat
                          ? 'bg-white text-slate-950'
                          : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                {filteredIndustries.map((ind) => {
                  const selected = selectedIndustryId === ind.id;
                  const synergy = isIndustrySynergyMatch(plot, ind.id);
                  const readiness = evaluateBusinessIndustryReadiness(save, ind.id);
                  const setupPrice =
                    ownedPlot.industryId === ind.id
                      ? 0
                      : ownedPlot.industryId
                        ? Math.round(ind.setupCost * 0.6)
                        : ind.setupCost;
                  return (
                    <button
                      key={ind.id}
                      type="button"
                      onClick={() => setSelectedIndustryId(ind.id)}
                      className={`text-left rounded-xl border p-3 transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                        selected
                          ? 'border-emerald-400 bg-emerald-950/35'
                          : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-1.5">
                          <span className="text-xs font-bold text-white leading-snug">
                            {ind.emoji} {ind.shortName}
                          </span>
                          {selected && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                        </div>
                        <div className="text-[11px] mt-1">
                          <span className="text-slate-400">{ind.category}</span>
                          {synergy && (
                            <>
                              <span className="text-slate-600 mx-1">·</span>
                              <span className="text-emerald-400 font-semibold">Idealne tu +25%</span>
                            </>
                          )}
                        </div>
                        <div className="text-[10.5px] mt-0.5 font-semibold">
                          <span className={readiness.isPrepared ? 'text-emerald-400' : 'text-amber-400'}>
                            Twoja wiedza: {readiness.scorePct}% ({readiness.isPrepared ? 'Gotowy' : 'Ryzyko potknięć'})
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-1.5 line-clamp-2 leading-relaxed">
                          {ind.description}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono tabular-nums">
                        <span className="text-amber-300">Start: {formatPLN(setupPrice)}</span>
                        <span className="text-emerald-400">
                          +{formatPLN(Math.round(ind.baseDailyRevenue * (synergy ? 1.25 : 1)))}/d
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {(() => {
                const chosenReadiness = evaluateBusinessIndustryReadiness(save, selectedIndustryId);
                return (
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                      chosenReadiness.isPrepared
                        ? 'border-emerald-600/45 bg-emerald-950/25 text-emerald-200'
                        : 'border-amber-600/50 bg-amber-950/25 text-amber-200'
                    }`}
                  >
                    <div className="font-bold">
                      Gotowość do „{chosenIndustrySpec.shortName}”: {chosenReadiness.scorePct}% ({chosenReadiness.levelLabel})
                    </div>
                    <div className="text-[11px] mt-0.5">{chosenReadiness.riskSummary}</div>
                    <div className="text-[11px] opacity-80 mt-0.5">{chosenReadiness.helpfulHint}</div>
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-2 border-t border-slate-800">
                <div className="sm:col-span-6 space-y-1">
                  <label className="text-xs text-slate-400">
                    Nazwa szyldu na budynku (opcjonalnie)
                  </label>
                  <input
                    type="text"
                    value={customUnitName}
                    onChange={(e) => setCustomUnitName(e.target.value)}
                    placeholder={`${biz?.companyName} — ${chosenIndustrySpec.shortName}`}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-6">
                  <button
                    type="button"
                    onClick={handleLaunchIndustry}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      Uruchom {chosenIndustrySpec.shortName} (
                      {chosenSetupCost > 0 ? formatPLN(chosenSetupCost) : '0 zł'})
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
    </AnimatedFinancialModal>
  );
};
