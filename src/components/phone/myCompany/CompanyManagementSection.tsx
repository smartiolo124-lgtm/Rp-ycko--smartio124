import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Building2,
  Car,
  Coins,
  DoorOpen,
  Package,
  ParkingCircle,
  ShieldAlert,
  Trash2,
  Users,
  Warehouse,
  Wrench,
} from 'lucide-react';
import { computeBusinessCreditProfile } from '../../../game/bankingSystem';
import {
  computePlotDailyFinancials,
  getBusinessIndustryById,
  getBusinessPlotById,
  getLegalFormSpec,
  getPlotUpgradeCost,
} from '../../../game/business';
import {
  getBusinessObligationsSummary,
  getPlotComplianceSnapshot,
} from '../../../game/businessCompliance';
import {
  BUSINESS_SERVICE_CATALOG,
  computeMBiznesServiceMonthlyCost,
  computeTotalMBiznesServicesMonthlyCost,
  normalizeHiredServices,
} from '../../../game/businessServices';
import { formatPLN, formatShortDatePL } from '../../../game/catalog';
import {
  acceptConsignmentInAutokomis,
  BUILDING_BLUEPRINTS,
  buyDealerStockCar,
  buyWalkInSellerCar,
  buyWarehouseEquipmentOrUpgrade,
  demolishPlotRuin,
  EMPLOYEE_ROLE_SPECS,
  enableAutokomisFinancing,
  ensureCustomPropertyState,
  firePropertyEmployee,
  hirePropertyEmployee,
  listPlayerCarInAutokomis,
  PropertyEmployeeRole,
  renovateBuilding,
  repayPropertyInvestmentLoan,
  respondToAutokomisOffer,
  resumePausedConstruction,
  sellCustomProperty,
  setAutokomisListingPrice,
  signWarehouseContract,
  storeWarehouseGoods,
  takePropertyInvestmentLoan,
  toggleLeaseOutProperty,
  togglePropertyGate,
  updateParkingRates,
  upgradeBuildingLevel,
} from '../../../game/customPropertiesEngine';
import {
  appealBusinessFine,
  fireBusinessPlotEmployee,
  hireBusinessPlotEmployee,
  maintainBusinessPlotCompliance,
  payAllBusinessObligations,
  payBusinessObligation,
  payBusinessPlotPayrollNow,
  performBusinessOwnerShift,
  resolveBusinessCrisisAction,
  toggleBusinessAutoPaySalaries,
  toggleBusinessAutoPayTaxes,
  toggleBusinessPlotOpen,
  toggleHireMBiznesService,
  transferMBiznesFunds,
  upgradeBusinessPlotLevel,
} from '../../../game/engine';
import type { BusinessPlotId, SaveGame } from '../../../game/types';

type ManageSubTab = 'pulpit' | 'lokale' | 'budynki' | 'operacje' | 'finanse_b2b';
type OpsSubTab = 'autokomis' | 'warehouse' | 'parking' | 'staff' | 'loans';

const DEALER_BUY_CATALOG = [
  { idx: 0, label: 'Volkswagen Golf VII 1.6 TDI', wholesale: 42000, market: 54000 },
  { idx: 1, label: 'Audi A4 B9 2.0 TDI', wholesale: 78000, market: 96000 },
  { idx: 2, label: 'BMW Seria 3 G20 320d', wholesale: 112000, market: 138000 },
  { idx: 3, label: 'Toyota Corolla 1.8 Hybrid', wholesale: 68000, market: 84000 },
  { idx: 4, label: 'Mercedes-Benz E 220d W213', wholesale: 129000, market: 158000 },
  { idx: 5, label: 'Renault Clio V 1.0 TCe', wholesale: 36000, market: 47000 },
  { idx: 6, label: 'Porsche Cayenne E-Hybrid', wholesale: 285000, market: 349000 },
  { idx: 7, label: 'Skoda Octavia RS 2.0 TSI', wholesale: 98000, market: 126000 },
];

interface CompanyManagementSectionProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onNotify: (ok: boolean, text: string) => void;
  focusedPlotId?: BusinessPlotId | null;
  initialSubTab?: ManageSubTab;
  onGoToDocuments: () => void;
  onGoToReadyPremises: () => void;
  onGoToLandBuilder: () => void;
}

export const CompanyManagementSection: React.FC<CompanyManagementSectionProps> = ({
  save,
  onUpdateSave,
  onNotify,
  focusedPlotId,
  initialSubTab,
  onGoToDocuments,
  onGoToReadyPremises,
  onGoToLandBuilder,
}) => {
  const biz = save.business;
  const propState = useMemo(() => ensureCustomPropertyState(save), [save]);
  const [subTab, setSubTab] = useState<ManageSubTab>(initialSubTab || 'pulpit');
  const [opsTab, setOpsTab] = useState<OpsSubTab>('autokomis');
  const [transferAmt, setTransferAmt] = useState<string>('5000');
  const [confirmSellId, setConfirmSellId] = useState<string | null>(null);

  // Operations state
  const [selectedAkPlotId, setSelectedAkPlotId] = useState<string>('');
  const [priceEdits, setPriceEdits] = useState<Record<string, string>>({});
  const [counterEdits, setCounterEdits] = useState<Record<string, string>>({});
  const [playerCarAsk, setPlayerCarAsk] = useState<Record<string, string>>({});
  const [selectedWhPlotId, setSelectedWhPlotId] = useState<string>('');
  const [cargoName, setCargoName] = useState<string>('Części i palety handlowe');
  const [cargoPallets, setCargoPallets] = useState<string>('12');
  const [selectedPkPlotId, setSelectedPkPlotId] = useState<string>('');
  const [staffPlotId, setStaffPlotId] = useState<string>(propState.plots[0]?.id ?? '');
  const [staffRole, setStaffRole] = useState<PropertyEmployeeRole>('seller');
  const [loanAmount, setLoanAmount] = useState<number>(250000);
  const [loanPurpose, setLoanPurpose] = useState<string>('Rozbudowa działek i hal firmy');

  const isActiveBiz = biz?.status === 'active';
  const bizBal = biz?.businessBalance || 0;
  const personalBank = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const bizCredit = useMemo(() => computeBusinessCreditProfile(save), [save]);
  const obligationsSummary = useMemo(() => getBusinessObligationsSummary(biz), [biz]);
  const hiredServices = useMemo(() => normalizeHiredServices(biz?.hiredServices), [biz?.hiredServices]);

  const autokomisPlots = useMemo(
    () => propState.plots.filter((p) => p.building?.status === 'active' && Boolean(p.building.autokomis)),
    [propState.plots]
  );
  const activeAkPlot = autokomisPlots.find((p) => p.id === selectedAkPlotId) ?? autokomisPlots[0] ?? null;

  const warehousePlots = useMemo(
    () => propState.plots.filter((p) => p.building?.status === 'active' && Boolean(p.building.warehouse)),
    [propState.plots]
  );
  const activeWhPlot = warehousePlots.find((p) => p.id === selectedWhPlotId) ?? warehousePlots[0] ?? null;

  const parkingPlots = useMemo(
    () => propState.plots.filter((p) => p.building?.status === 'active' && Boolean(p.building.parking)),
    [propState.plots]
  );
  const activePkPlot = parkingPlots.find((p) => p.id === selectedPkPlotId) ?? parkingPlots[0] ?? null;

  // Portfolio totals
  const readyPlotsDailyNet = useMemo(() => {
    if (!biz) return 0;
    return biz.ownedPlots.reduce((sum, op) => {
      const spec = getBusinessPlotById(op.plotId);
      const fin = computePlotDailyFinancials(spec, op, biz.legalForm, biz.activeCrisis);
      return sum + fin.dailyNet;
    }, 0);
  }, [biz]);

  const customDailyRev = propState.plots.reduce(
    (sum, p) => sum + (p.building?.lastRevenueDayPln ?? 0),
    0
  );
  const customDailyExp = propState.plots.reduce(
    (sum, p) => sum + (p.building?.lastExpensesDayPln ?? 0),
    0
  );
  const totalCustomPortfolioValue = propState.plots.reduce((acc, p) => {
    const bVal = p.building ? Math.round(p.building.totalInvestedPln * 0.9) : 0;
    return acc + p.currentValuePln + bVal;
  }, 0);
  const totalReadyPortfolioValue = (biz?.ownedPlots || []).reduce(
    (sum, op) => sum + op.purchasePrice,
    0
  );

  const runBizRes = (res: { ok: boolean; message: string; nextState: SaveGame }) => {
    onNotify(res.ok, res.message);
    if (res.ok || res.nextState !== save) {
      onUpdateSave(res.nextState);
    }
  };

  const runPropRes = (res: { ok?: boolean; message: string; nextState?: SaveGame }) => {
    onNotify(res.ok ?? true, res.message);
    if (res.nextState) onUpdateSave(res.nextState);
  };

  return (
    <div className="space-y-3">
      {/* Sub-navigation Strip */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
        {(
          [
            ['pulpit', 'Pulpit'],
            ['lokale', `Lokale (${biz?.ownedPlots?.length || 0})`],
            ['budynki', `Budynki (${propState.plots.length})`],
            ['operacje', 'Operacje'],
            [
              'finanse_b2b',
              obligationsSummary.unpaidCount > 0
                ? `Podatki (${obligationsSummary.unpaidCount})`
                : 'Podatki i B2B',
            ],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`min-h-[38px] px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer shrink-0 transition-colors ${
              subTab === id
                ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ================= 1. PULPIT FIRMY ================= */}
      {subTab === 'pulpit' && (
        <div className="space-y-3">
          {!isActiveBiz && (
            <div className="rounded-xl border border-amber-500/45 bg-amber-50 dark:bg-amber-950/30 p-3 space-y-2">
              <div className="text-xs font-extrabold text-amber-900 dark:text-amber-200">
                {biz?.status === 'pending_branch_signing'
                  ? 'Dokumenty oczekują na podpis'
                  : 'Firma nie została jeszcze zarejestrowana'}
              </div>
              <p className="text-[11px] text-amber-800 dark:text-amber-300">
                Podpisz 7 dokumentów w zakładce Dokumenty, aby otworzyć Konto Firmowe mBiznes i odblokować wszystkie funkcje spółki.
              </p>
              <button
                type="button"
                onClick={onGoToDocuments}
                className="min-h-[40px] px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Otwórz Dokumenty
              </button>
            </div>
          )}

          {/* KPI Summary Grid */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">Konto Firmowe</div>
              <div className="font-mono text-sm font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                {formatPLN(bizBal)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">Majątek firmy</div>
              <div className="font-mono text-sm font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {formatPLN(totalReadyPortfolioValue + totalCustomPortfolioValue)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">Prognoza dobowa</div>
              <div className="font-mono text-sm font-extrabold text-sky-600 dark:text-sky-400 tabular-nums mt-0.5">
                {formatPLN(readyPlotsDailyNet + (customDailyRev - customDailyExp))}/d
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">Zdolność mBiznes</div>
              <div className="font-mono text-sm font-extrabold text-amber-600 dark:text-amber-300 tabular-nums mt-0.5">
                {isActiveBiz ? formatPLN(bizCredit.remainingBusinessCapacity) : '0 zł'}
              </div>
            </div>
          </div>

          {/* Active Crisis Banner */}
          {isActiveBiz && biz?.activeCrisis && (() => {
            const cr = biz.activeCrisis;
            return (
              <div className="rounded-xl border border-rose-500/45 bg-rose-50 dark:bg-rose-950/35 p-3 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-rose-900 dark:text-rose-200">
                      Kryzys w firmie: {cr.title} ({cr.daysLeft} dni)
                    </div>
                    <p className="text-[11px] text-rose-800 dark:text-rose-300 mt-0.5">
                      {cr.description} · Strata dodatkowa: {formatPLN(cr.dailyExtraDrainPln)}/d
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    onClick={() => runBizRes(resolveBusinessCrisisAction(save, 'full'))}
                    className="min-h-[40px] rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Zażegnaj kryzys natychmiast ({formatPLN(cr.fullFixCost)})
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={Boolean(cr.partialApplied)}
                      onClick={() => runBizRes(resolveBusinessCrisisAction(save, 'partial'))}
                      className="min-h-[38px] rounded-lg border border-rose-400/50 bg-white dark:bg-slate-900 disabled:opacity-45 text-rose-700 dark:text-rose-300 text-[10.5px] font-bold cursor-pointer"
                    >
                      Ogranicz ({formatPLN(cr.partialFixCost)})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runBizRes(resolveBusinessCrisisAction(save, 'owner_intervention'))
                      }
                      className="min-h-[38px] rounded-lg border border-amber-500/50 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-[10.5px] font-bold cursor-pointer"
                    >
                      Interwencja (-28% En, 3h)
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Transfers Between Personal & Business Accounts */}
          {isActiveBiz && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                  <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Przelewy firmowe
                </span>
                <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                  Osobiste: {formatPLN(personalBank)}
                </span>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={10}
                  step={500}
                  value={transferAmt}
                  onChange={(e) => setTransferAmt(e.target.value)}
                  className="w-28 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 font-mono text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => runBizRes(transferMBiznesFunds(save, 'to_business', Number(transferAmt)))}
                  className="flex-1 min-h-[40px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold cursor-pointer"
                >
                  Zasil firmę
                </button>
                <button
                  type="button"
                  onClick={() => runBizRes(transferMBiznesFunds(save, 'to_personal', Number(transferAmt)))}
                  className="flex-1 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                >
                  Wypłać zysk
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => runBizRes(toggleBusinessAutoPayTaxes(save))}
                  className={`min-h-[38px] rounded-lg border px-2 text-[10.5px] font-bold cursor-pointer ${
                    biz?.autoPayTaxes
                      ? 'border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Auto-podatki: {biz?.autoPayTaxes ? 'WŁ' : 'WYŁ'}
                </button>
                <button
                  type="button"
                  onClick={() => runBizRes(toggleBusinessAutoPaySalaries(save))}
                  className={`min-h-[38px] rounded-lg border px-2 text-[10.5px] font-bold cursor-pointer ${
                    biz?.autoPaySalaries
                      ? 'border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Auto-pensje: {biz?.autoPaySalaries ? 'WŁ' : 'WYŁ'}
                </button>
              </div>
            </div>
          )}

          {/* Quick Shortcuts */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onGoToReadyPremises}
              className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              + Kup gotowy lokal
            </button>
            <button
              type="button"
              onClick={onGoToLandBuilder}
              className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              + Działka i budowa
            </button>
          </div>
        </div>
      )}

      {/* ================= 2. GOTOWE LOKALE FIRMOWE ================= */}
      {subTab === 'lokale' && (
        <div className="space-y-2.5">
          {!biz?.ownedPlots?.length ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-center space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Twoja firma nie posiada jeszcze żadnego gotowego lokalu komercyjnego.
              </p>
              <button
                type="button"
                onClick={onGoToReadyPremises}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer"
              >
                Przeglądaj gotowe miejsca
              </button>
            </div>
          ) : (
            biz.ownedPlots.map((op) => {
              const spec = getBusinessPlotById(op.plotId);
              const ind = op.industryId ? getBusinessIndustryById(op.industryId) : null;
              const fin = computePlotDailyFinancials(spec, op, biz.legalForm, biz.activeCrisis);
              const snap = getPlotComplianceSnapshot(op);
              const upgCost = getPlotUpgradeCost(op.level);
              const isFocused = focusedPlotId === op.plotId;

              return (
                <div
                  key={op.plotId}
                  className={`rounded-xl border bg-white dark:bg-slate-900 p-3.5 space-y-2.5 ${
                    isFocused
                      ? 'border-sky-500 ring-1 ring-sky-500/40'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {ind ? `${ind.emoji} ${op.customUnitName || spec.shortName}` : spec.name}
                      </div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                        {spec.district} · Poz. {op.level}/5 · Załoga {op.employees}/5 · Rep. {Math.round(op.reputation)}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`font-mono text-xs font-extrabold tabular-nums ${
                          fin.dailyNet >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {fin.dailyNet >= 0 ? '+' : ''}
                        {formatPLN(fin.dailyNet)}/d
                      </div>
                      <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        {op.closedByAuthorityReason
                          ? 'Zaplombowany'
                          : op.isOpen
                            ? 'Otwarty'
                            : 'Wstrzymany'}
                      </div>
                    </div>
                  </div>

                  {op.closedByAuthorityReason && (
                    <div className="rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-500/40 px-2.5 py-1.5 text-[10.5px] font-semibold text-rose-800 dark:text-rose-200">
                      Decyzja urzędowa: {op.closedByAuthorityReason}
                    </div>
                  )}

                  {!ind ? (
                    <button
                      type="button"
                      onClick={onGoToReadyPremises}
                      className="w-full min-h-[40px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      Wybierz branżę w Gotowych Miejscach
                    </button>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => runBizRes(toggleBusinessPlotOpen(save, op.plotId))}
                          className={`min-h-[38px] rounded-lg text-[11px] font-bold cursor-pointer ${
                            op.isOpen
                              ? 'border border-amber-500/50 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200'
                              : 'bg-emerald-600 text-white'
                          }`}
                        >
                          {op.isOpen ? 'Wstrzymaj lokal' : 'Otwórz lokal'}
                        </button>
                        <button
                          type="button"
                          onClick={() => runBizRes(performBusinessOwnerShift(save, op.plotId))}
                          className="min-h-[38px] rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Zmiana (2h · +{formatPLN(ind.ownerShiftRevenueBonus)})
                        </button>
                        <button
                          type="button"
                          disabled={op.employees >= 5}
                          onClick={() => runBizRes(hireBusinessPlotEmployee(save, op.plotId))}
                          className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 disabled:opacity-45 text-slate-800 dark:text-slate-100 text-[11px] font-bold cursor-pointer"
                        >
                          + Pracownik (2,2k zł)
                        </button>
                        <button
                          type="button"
                          disabled={op.employees <= 0}
                          onClick={() => runBizRes(fireBusinessPlotEmployee(save, op.plotId))}
                          className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 disabled:opacity-45 text-rose-600 dark:text-rose-400 text-[11px] font-bold cursor-pointer"
                        >
                          - Zwolnij ({op.employees}/5)
                        </button>
                        <button
                          type="button"
                          disabled={op.level >= 5}
                          onClick={() => runBizRes(upgradeBusinessPlotLevel(save, op.plotId))}
                          className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 disabled:opacity-45 text-slate-800 dark:text-slate-100 text-[11px] font-bold cursor-pointer col-span-2"
                        >
                          {op.level >= 5
                            ? 'Maksymalny poziom obiektu (5/5)'
                            : `Modernizuj obiekt do poz. ${op.level + 1}/5 (${formatPLN(upgCost)})`}
                        </button>
                      </div>

                      {(op.monthlyAccruedPayroll || 0) >= 50 && (
                        <button
                          type="button"
                          onClick={() => runBizRes(payBusinessPlotPayrollNow(save, op.plotId))}
                          className="w-full min-h-[38px] rounded-lg border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 text-[11px] font-bold cursor-pointer"
                        >
                          Wypłać zaległą listę płac teraz ({formatPLN(Math.round(op.monthlyAccruedPayroll || 0))})
                        </button>
                      )}

                      {/* Compliance Strip */}
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                        <div className="flex items-center justify-between text-[10.5px] text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                          <span>Sanepid: {Math.round(op.hygieneScore ?? 90)}%</span>
                          <span>BHP: {Math.round(op.bhpFireScore ?? 90)}%</span>
                          <span>KAS: {Math.round(op.taxDocsScore ?? 90)}%</span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              runBizRes(maintainBusinessPlotCompliance(save, op.plotId, 'hygiene'))
                            }
                            className="min-h-[34px] rounded-lg bg-slate-100 dark:bg-slate-800 text-[10.5px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                          >
                            Sanepid ({formatPLN(snap.cleaningCost)})
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              runBizRes(maintainBusinessPlotCompliance(save, op.plotId, 'full_package'))
                            }
                            className="min-h-[34px] rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-bold cursor-pointer"
                          >
                            Pełny audyt ({formatPLN(snap.fullPackageCost)})
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ================= 3. DZIAŁKI I WŁASNE BUDYNKI ================= */}
      {subTab === 'budynki' && (
        <div className="space-y-2.5">
          {propState.plots.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-center space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Nie masz jeszcze własnych działek ani wybudowanych obiektów.
              </p>
              <button
                type="button"
                onClick={onGoToLandBuilder}
                className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold cursor-pointer"
              >
                Kup działkę i zbuduj budynek
              </button>
            </div>
          ) : (
            propState.plots.map((plot) => {
              const b = plot.building;
              const bp = b ? BUILDING_BLUEPRINTS.find((x) => x.id === b.blueprintId) : null;
              return (
                <div
                  key={plot.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {bp ? `${bp.emoji} ${b?.name}` : `📐 ${plot.name}`}
                      </div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                        {plot.districtLabel} · {plot.areaM2} m² · Dojazd {plot.roadAccessScore}/100
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                      {b ? `+${formatPLN(b.lastRevenueDayPln)}/d` : 'Wolna działka'}
                    </span>
                  </div>

                  {!b && (
                    <div className="flex gap-2">
                      {plot.hasDemolitionRuin && (
                        <button
                          type="button"
                          onClick={() => runPropRes(demolishPlotRuin(save, plot.id))}
                          className="min-h-[38px] flex-1 rounded-lg bg-amber-500 text-slate-950 text-[11px] font-bold cursor-pointer"
                        >
                          Rozbiórka ({formatPLN(plot.demolitionCostPln)})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onGoToLandBuilder}
                        className="min-h-[38px] flex-1 rounded-lg bg-sky-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Zbuduj nowy obiekt
                      </button>
                    </div>
                  )}

                  {b && b.status !== 'active' && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-semibold">
                        <span
                          className={
                            b.status === 'paused_funds'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-amber-600 dark:text-amber-300'
                          }
                        >
                          {b.status === 'paused_funds' ? 'Wstrzymana (brak środków)' : 'W budowie'}
                        </span>
                        <span className="font-mono tabular-nums">
                          {b.buildProgressDays}/{b.buildTotalDays} dni
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-amber-400"
                          style={{
                            width: `${Math.round((b.buildProgressDays / Math.max(1, b.buildTotalDays)) * 100)}%`,
                          }}
                        />
                      </div>
                      {b.status === 'paused_funds' && (
                        <button
                          type="button"
                          onClick={() => runPropRes(resumePausedConstruction(save, plot.id))}
                          className="w-full min-h-[38px] rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Wznów budowę
                        </button>
                      )}
                    </div>
                  )}

                  {b && b.status === 'active' && (
                    <div className="space-y-2">
                      <div className="text-[11px] text-slate-600 dark:text-slate-300">
                        Poz. {b.level}/4 · Stan {Math.round(b.conditionPct)}% ·{' '}
                        {b.leasedOut ? 'Wynajęty najemcy' : 'Zarząd własny'}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateSave(togglePropertyGate(save, plot.id));
                            onNotify(true, b.gateOpen ? 'Brama zamknięta.' : 'Brama otwarta.');
                          }}
                          className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[11px] font-bold text-slate-800 dark:text-slate-200 inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <DoorOpen className="w-3.5 h-3.5" />
                          {b.gateOpen ? 'Zamknij bramę' : 'Otwórz bramę'}
                        </button>
                        <button
                          type="button"
                          disabled={b.level >= 4}
                          onClick={() => runPropRes(upgradeBuildingLevel(save, plot.id))}
                          className="min-h-[38px] rounded-lg bg-sky-600 disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Rozbuduj ({b.level}/4)
                        </button>
                        <button
                          type="button"
                          onClick={() => runPropRes(renovateBuilding(save, plot.id))}
                          className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[11px] font-bold text-amber-600 dark:text-amber-300 inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          Remont ({Math.round(b.conditionPct)}%)
                        </button>
                        <button
                          type="button"
                          onClick={() => runPropRes(toggleLeaseOutProperty(save, plot.id))}
                          className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[11px] font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
                        >
                          {b.leasedOut ? 'Zarządzaj sam' : 'Wynajmij obiekt'}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="pt-1 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                    {confirmSellId === plot.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmSellId(null)}
                          className="min-h-[34px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          Anuluj
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            runPropRes(sellCustomProperty(save, plot.id));
                            setConfirmSellId(null);
                          }}
                          className="min-h-[34px] px-2.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Potwierdź sprzedaż
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmSellId(plot.id)}
                        className="min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Sprzedaj nieruchomość
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ================= 4. OPERACJE BRANŻOWE (AUTOKOMIS / MAGAZYN / PARKING / PERSONEL / KREDYT) ================= */}
      {subTab === 'operacje' && (
        <div className="space-y-3">
          <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
            {(
              [
                ['autokomis', 'Autokomis', Car],
                ['warehouse', 'Magazyny', Warehouse],
                ['parking', 'Parkingi', ParkingCircle],
                ['staff', 'Personel', Users],
                ['loans', 'Kredyty', Coins],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setOpsTab(id)}
                className={`min-h-[36px] px-2.5 rounded-lg text-[10.5px] font-bold whitespace-nowrap inline-flex items-center gap-1 cursor-pointer shrink-0 ${
                  opsTab === id
                    ? 'bg-sky-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* AUTOKOMIS */}
          {opsTab === 'autokomis' && (
            !activeAkPlot || !activeAkPlot.building?.autokomis ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-center space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Wybuduj Autokomis lub Salon na własnej działce, aby zarządzać placem aut.
                </p>
                <button
                  type="button"
                  onClick={onGoToLandBuilder}
                  className="min-h-[40px] px-4 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
                >
                  Zbuduj Autokomis
                </button>
              </div>
            ) : (
              (() => {
                const ak = activeAkPlot.building!.autokomis!;
                return (
                  <div className="space-y-2.5">
                    <select
                      value={activeAkPlot.id}
                      onChange={(e) => setSelectedAkPlotId(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white"
                    >
                      {autokomisPlots.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.building?.name} ({p.building?.autokomis?.listings.length}/
                          {p.building?.autokomis?.displaySpots})
                        </option>
                      ))}
                    </select>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2 text-xs">
                      <div className="flex justify-between font-bold">
                        <span>Sprzedane: {ak.carsSoldCount} · Obrót: {formatPLN(ak.totalSalesVolumePln)}</span>
                        <span className="font-mono text-sky-600 dark:text-sky-400">
                          {ak.listings.length}/{ak.displaySpots}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => runPropRes(acceptConsignmentInAutokomis(save, activeAkPlot.id))}
                          className="min-h-[38px] rounded-lg bg-amber-500 text-slate-950 text-[11px] font-extrabold cursor-pointer"
                        >
                          + Przyjmij w komis (12%)
                        </button>
                        {!ak.financingEnabled ? (
                          <button
                            type="button"
                            onClick={() => runPropRes(enableAutokomisFinancing(save, activeAkPlot.id))}
                            className="min-h-[38px] rounded-lg bg-emerald-600 text-white text-[11px] font-extrabold cursor-pointer"
                          >
                            Włącz raty (45k zł)
                          </button>
                        ) : (
                          <div className="min-h-[38px] rounded-lg border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold flex items-center justify-center">
                            Raty aktywne
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
                      <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
                        Giełda hurtowa na plac
                      </h4>
                      <div className="space-y-1.5 max-h-[150px] overflow-y-auto">
                        {DEALER_BUY_CATALOG.map((car) => (
                          <div
                            key={car.idx}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-bold truncate">{car.label}</div>
                              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                                Hurt: {formatPLN(car.wholesale)} → Rynek: {formatPLN(car.market)}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => runPropRes(buyDealerStockCar(save, activeAkPlot.id, car.idx))}
                              className="min-h-[34px] px-2.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer shrink-0"
                            >
                              Kup
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {(save.ownedCars || []).length > 0 && (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
                        <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
                          Wystaw własne auto na placu
                        </h4>
                        {(save.ownedCars || []).map((c) => (
                          <div
                            key={c.id}
                            className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2 text-xs"
                          >
                            <span className="flex-1 font-semibold truncate">
                              {c.config.brand} {c.config.modelName} ({c.year})
                            </span>
                            <input
                              type="number"
                              value={playerCarAsk[c.id] ?? String(c.currentValue || c.purchasePrice)}
                              onChange={(e) =>
                                setPlayerCarAsk((prev) => ({ ...prev, [c.id]: e.target.value }))
                              }
                              className="w-24 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 font-mono text-xs"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                runPropRes(
                                  listPlayerCarInAutokomis(
                                    save,
                                    activeAkPlot.id,
                                    c.id,
                                    Number(playerCarAsk[c.id]) || c.currentValue || 35000
                                  )
                                )
                              }
                              className="min-h-[36px] px-2.5 rounded-lg bg-sky-600 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Wystaw
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {ak.listings.length > 0 && (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2 text-xs">
                        <h4 className="font-extrabold text-slate-900 dark:text-white">
                          Auta na placu ({ak.listings.length})
                        </h4>
                        {ak.listings.map((l) => (
                          <div
                            key={l.id}
                            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2 space-y-1.5"
                          >
                            <div className="flex justify-between gap-2 font-bold">
                              <span className="truncate">{l.brand} {l.modelName} ({l.year})</span>
                              <span className="text-[10.5px] text-slate-500 dark:text-slate-400 shrink-0">
                                {l.mileageKm.toLocaleString('pl-PL')} km
                              </span>
                            </div>
                            <div className="flex gap-1.5">
                              <input
                                type="number"
                                value={priceEdits[l.id] ?? String(l.askingPricePln)}
                                onChange={(e) =>
                                  setPriceEdits((prev) => ({ ...prev, [l.id]: e.target.value }))
                                }
                                className="flex-1 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 font-mono text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateSave(
                                    setAutokomisListingPrice(
                                      save,
                                      activeAkPlot.id,
                                      l.id,
                                      Number(priceEdits[l.id]) || l.askingPricePln
                                    )
                                  );
                                  onNotify(true, 'Zmieniono cenę auta na placu.');
                                }}
                                className="min-h-[36px] px-3 rounded-lg bg-slate-200 dark:bg-slate-800 font-bold text-[11px] cursor-pointer"
                              >
                                Zmień cenę
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {ak.pendingClientOffers.length > 0 && (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2 text-xs">
                        <h4 className="font-extrabold text-emerald-600 dark:text-emerald-400">
                          Oferty klientów ({ak.pendingClientOffers.length})
                        </h4>
                        {ak.pendingClientOffers.map((offer) => (
                          <div
                            key={offer.id}
                            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2 space-y-1.5"
                          >
                            <div className="flex justify-between gap-2 font-bold">
                              <span className="truncate">{offer.clientName} · {offer.carLabel}</span>
                              <span className="font-mono text-emerald-600 dark:text-emerald-400 shrink-0">
                                {formatPLN(offer.offeredPricePln)}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {offer.questionText}
                            </p>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  runPropRes(
                                    respondToAutokomisOffer(save, activeAkPlot.id, offer.id, 'accept')
                                  )
                                }
                                className="min-h-[36px] px-3 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Sprzedaj
                              </button>
                              <input
                                type="number"
                                placeholder="Kontroferta"
                                value={counterEdits[offer.id] ?? ''}
                                onChange={(e) =>
                                  setCounterEdits((prev) => ({ ...prev, [offer.id]: e.target.value }))
                                }
                                className="flex-1 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 font-mono text-xs"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  runPropRes(
                                    respondToAutokomisOffer(
                                      save,
                                      activeAkPlot.id,
                                      offer.id,
                                      'counter',
                                      Number(counterEdits[offer.id]) ||
                                        Math.round((offer.askingPricePln + offer.offeredPricePln) / 2)
                                    )
                                  )
                                }
                                className="min-h-[36px] px-2.5 rounded-lg bg-sky-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Negocjuj
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {ak.walkInSellers.length > 0 && (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2 text-xs">
                        <h4 className="font-extrabold text-amber-600 dark:text-amber-300">
                          Odkup aut od klientów
                        </h4>
                        {ak.walkInSellers.map((s) => (
                          <div
                            key={s.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2"
                          >
                            <div className="min-w-0">
                              <div className="font-bold truncate">{s.brand} {s.modelName} ({s.year})</div>
                              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                                {s.sellerName}: {formatPLN(s.sellerAskPln)} · Rynek {formatPLN(s.estimatedMarketPln)}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => runPropRes(buyWalkInSellerCar(save, activeAkPlot.id, s.id))}
                              className="min-h-[34px] px-3 rounded-lg bg-amber-500 text-slate-950 text-[11px] font-bold cursor-pointer shrink-0"
                            >
                              Odkup
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()
            )
          )}

          {/* MAGAZYNY */}
          {opsTab === 'warehouse' && (
            !activeWhPlot || !activeWhPlot.building?.warehouse ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-center space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Brak ukończonych hal magazynowych. Wybuduj magazyn na działce.
                </p>
                <button
                  type="button"
                  onClick={onGoToLandBuilder}
                  className="min-h-[40px] px-4 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
                >
                  Zbuduj magazyn
                </button>
              </div>
            ) : (
              (() => {
                const wh = activeWhPlot.building!.warehouse!;
                return (
                  <div className="space-y-2.5 text-xs">
                    <select
                      value={activeWhPlot.id}
                      onChange={(e) => setSelectedWhPlotId(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3"
                    >
                      {warehousePlots.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.building?.name} ({p.building?.warehouse?.capacityM2} m²)
                        </option>
                      ))}
                    </select>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
                      <div className="flex justify-between font-bold">
                        <span>Powierzchnia: {wh.capacityM2} m²</span>
                        <span className="text-amber-600 dark:text-amber-300">
                          Wózki: {wh.forklifts} · Regały: {wh.racks}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            runPropRes(buyWarehouseEquipmentOrUpgrade(save, activeWhPlot.id, 'forklift'))
                          }
                          className="min-h-[38px] rounded-lg bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
                        >
                          + Wózek (42k zł)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            runPropRes(buyWarehouseEquipmentOrUpgrade(save, activeWhPlot.id, 'rack'))
                          }
                          className="min-h-[38px] rounded-lg bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
                        >
                          + Regały +80m² (18.5k)
                        </button>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Wynajem powierzchni: {wh.rentedOutM2}/{wh.capacityM2} m² (
                        {formatPLN(wh.rentedOutM2 * wh.rentRatePerM2Daily)}/d)
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {[0, 0.25, 0.5, 1].map((ratio) => (
                          <button
                            key={ratio}
                            type="button"
                            onClick={() =>
                              runPropRes(
                                buyWarehouseEquipmentOrUpgrade(
                                  save,
                                  activeWhPlot.id,
                                  'rent_m2',
                                  Math.round(wh.capacityM2 * ratio)
                                )
                              )
                            }
                            className="min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-bold cursor-pointer"
                          >
                            {Math.round(ratio * 100)}%
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
                      <div className="font-extrabold inline-flex items-center gap-1.5">
                        <Package className="w-4 h-4 text-sky-500" />
                        Składuj własny towar ({wh.storedItems.length} partii)
                      </div>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={cargoName}
                          onChange={(e) => setCargoName(e.target.value)}
                          className="flex-1 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2"
                        />
                        <input
                          type="number"
                          value={cargoPallets}
                          onChange={(e) => setCargoPallets(e.target.value)}
                          className="w-16 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 font-mono"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            runPropRes(
                              storeWarehouseGoods(
                                save,
                                activeWhPlot.id,
                                cargoName,
                                Math.max(1, Number(cargoPallets) || 1)
                              )
                            )
                          }
                          className="min-h-[38px] px-3 rounded-lg bg-sky-600 text-white font-bold cursor-pointer"
                        >
                          Złóż
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1.5">
                      <h4 className="font-extrabold">Kontrakty logistyczne</h4>
                      {wh.contracts.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-bold truncate">{c.clientCompany}</div>
                            <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                              {c.cargoLabel} · {formatPLN(c.dailyPayoutPln)}/d ·{' '}
                              {c.status === 'active'
                                ? `${c.daysCompleted}/${c.daysTotal} dni`
                                : `${c.daysTotal} dni`}
                            </div>
                          </div>
                          {c.status === 'available' ? (
                            <button
                              type="button"
                              onClick={() => runPropRes(signWarehouseContract(save, activeWhPlot.id, c.id))}
                              className="min-h-[34px] px-3 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer shrink-0"
                            >
                              Podpisz
                            </button>
                          ) : (
                            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                              Aktywny
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()
            )
          )}

          {/* PARKINGI */}
          {opsTab === 'parking' && (
            !activePkPlot || !activePkPlot.building?.parking ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-center space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Brak ukończonych parkingów komercyjnych.
                </p>
                <button
                  type="button"
                  onClick={onGoToLandBuilder}
                  className="min-h-[40px] px-4 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
                >
                  Zbuduj parking
                </button>
              </div>
            ) : (
              (() => {
                const pk = activePkPlot.building!.parking!;
                return (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-3 text-xs">
                    <select
                      value={activePkPlot.id}
                      onChange={(e) => setSelectedPkPlotId(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3"
                    >
                      {parkingPlots.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.building?.name} ({p.building?.parking?.occupiedSpots}/{p.building?.parking?.totalSpots})
                        </option>
                      ))}
                    </select>
                    <div className="space-y-2">
                      {(
                        [
                          ['hourlyRatePln', 'Godzinowa (zł/h)', 2],
                          ['dailyRatePln', 'Dobowa (zł/doba)', 10],
                          ['monthlyRatePln', 'Abonament (zł/mies.)', 50],
                        ] as const
                      ).map(([field, label, step]) => (
                        <div key={field} className="flex items-center justify-between gap-2">
                          <span>{label}</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateSave(
                                  updateParkingRates(save, activePkPlot.id, {
                                    [field]: Math.max(step, pk[field] - step),
                                  })
                                )
                              }
                              className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-16 text-center font-mono font-bold tabular-nums">
                              {pk[field]} zł
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateSave(
                                  updateParkingRates(save, activePkPlot.id, {
                                    [field]: pk[field] + step,
                                  })
                                )
                              }
                              className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          ['allowPassenger', 'Osobowe'],
                          ['allowVans', 'Dostawcze'],
                          ['allowTrucks', 'Ciężarowe TIR'],
                          ['is24h', 'Otwarty 24/7'],
                        ] as const
                      ).map(([k, lbl]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() =>
                            onUpdateSave(updateParkingRates(save, activePkPlot.id, { [k]: !pk[k] }))
                          }
                          className={`min-h-[38px] rounded-lg border font-bold cursor-pointer ${
                            pk[k]
                              ? 'border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-200'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {pk[k] ? '✓ ' : '✕ '}
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()
            )
          )}

          {/* PERSONEL DZIAŁEK */}
          {opsTab === 'staff' && (
            propState.plots.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-4">
                Kup działkę lub zbuduj budynek, aby zatrudnić specjalistów obiektowych.
              </p>
            ) : (
              <div className="space-y-2.5 text-xs">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
                  <select
                    value={staffPlotId || propState.plots[0].id}
                    onChange={(e) => setStaffPlotId(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3"
                  >
                    {propState.plots.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.building?.name ?? p.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={staffRole}
                    onChange={(e) => setStaffRole(e.target.value as PropertyEmployeeRole)}
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3"
                  >
                    {(Object.keys(EMPLOYEE_ROLE_SPECS) as PropertyEmployeeRole[]).map((role) => {
                      const sp = EMPLOYEE_ROLE_SPECS[role];
                      return (
                        <option key={role} value={role}>
                          {sp.label} ({formatPLN(sp.monthlySalaryPln)}/m · +{sp.efficiencyPct}%)
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      runPropRes(
                        hirePropertyEmployee(save, staffPlotId || propState.plots[0].id, staffRole)
                      )
                    }
                    className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold cursor-pointer"
                  >
                    Zatrudnij pracownika na obiekt
                  </button>
                </div>
                {propState.employees.map((emp) => {
                  const sp = EMPLOYEE_ROLE_SPECS[emp.role];
                  const pl = propState.plots.find((x) => x.id === emp.propertyId);
                  return (
                    <div
                      key={emp.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold truncate">{emp.name} · {sp.label}</div>
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                          {pl?.building?.name ?? pl?.name} · {formatPLN(emp.monthlySalaryPln)}/mies.
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateSave(firePropertyEmployee(save, emp.id));
                          onNotify(true, `Zwolniono: ${emp.name}`);
                        }}
                        className="min-h-[34px] px-2.5 rounded-lg bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-200 text-[11px] font-bold cursor-pointer shrink-0"
                      >
                        Zwolnij
                      </button>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {/* KREDYTY INWESTYCYJNE DZIAŁEK */}
          {opsTab === 'loans' && (
            <div className="space-y-3 text-xs">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
                <h4 className="font-extrabold">Kredyt inwestycyjny na obiekty (14% / 180 dni)</h4>
                <div className="grid grid-cols-4 gap-1">
                  {[100000, 250000, 500000, 1000000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setLoanAmount(amt)}
                      className={`min-h-[36px] rounded-lg border font-mono text-[11px] font-bold cursor-pointer ${
                        loanAmount === amt
                          ? 'border-sky-500 bg-sky-600 text-white'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
                      }`}
                    >
                      {amt >= 1000000 ? '1M' : `${amt / 1000}k`}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={loanPurpose}
                  onChange={(e) => setLoanPurpose(e.target.value)}
                  className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    runPropRes(takePropertyInvestmentLoan(save, loanAmount, loanPurpose))
                  }
                  className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold cursor-pointer"
                >
                  Weź kredyt inwestycyjny (+{formatPLN(loanAmount)})
                </button>
              </div>
              {propState.investmentLoans.map((loan) => (
                <div
                  key={loan.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate">{loan.purpose}</div>
                    <div className="text-[10.5px] text-slate-500 dark:text-slate-400 font-mono">
                      Pozostało {formatPLN(loan.remainingPln)} · {formatPLN(loan.dailyInstallmentPln)}/d
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => runPropRes(repayPropertyInvestmentLoan(save, loan.id))}
                    className="min-h-[34px] px-2.5 rounded-lg bg-sky-600 text-white text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    Spłać
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= 5. PODATKI, KARY, USŁUGI B2B I KSIĘGA ================= */}
      {subTab === 'finanse_b2b' && (
        <div className="space-y-3">
          {!isActiveBiz ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-center text-xs text-slate-500 dark:text-slate-400">
              Aktywuj firmę w zakładce Dokumenty, aby zarządzać podatkami, kontrolami, obsługą B2B i księgą mBiznes.
            </div>
          ) : (
            <>
              {/* Unpaid Obligations */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                      Podatki, ZUS i mandaty ({obligationsSummary.unpaidCount})
                    </h4>
                    <p className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      Do zapłaty: {formatPLN(obligationsSummary.unpaidTotal)}
                    </p>
                  </div>
                  {obligationsSummary.unpaidCount > 0 && (
                    <button
                      type="button"
                      onClick={() => runBizRes(payAllBusinessObligations(save))}
                      className="min-h-[36px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer shrink-0"
                    >
                      Opłać wszystko
                    </button>
                  )}
                </div>

                {(biz?.obligations || []).filter((o) => o.status === 'unpaid').length === 0 ? (
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                    Brak zaległych zobowiązań wobec US, ZUS i organów kontrolnych.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {(biz?.obligations || [])
                      .filter((o) => o.status === 'unpaid')
                      .map((obl) => {
                        const due = Math.round(obl.amount + (obl.interestAccrued || 0));
                        return (
                          <div
                            key={obl.id}
                            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5 space-y-1.5 text-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 dark:text-white truncate">
                                  {obl.emoji} {obl.title}
                                </div>
                                <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                                  {obl.authorityShort} · Termin: {formatShortDatePL(obl.dueDate)}
                                </div>
                              </div>
                              <span className="font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                                {formatPLN(due)}
                              </span>
                            </div>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => runBizRes(payBusinessObligation(save, obl.id, 'auto'))}
                                className="flex-1 min-h-[36px] rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Opłać ({formatPLN(due)})
                              </button>
                              {obl.category === 'fine' && !obl.appealed && (
                                <button
                                  type="button"
                                  onClick={() => runBizRes(appealBusinessFine(save, obl.id))}
                                  className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-bold cursor-pointer"
                                >
                                  Odwołaj się
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>

              {/* Hired B2B Services */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
                    Obsługa B2B firmy
                  </h4>
                  <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatPLN(
                      computeTotalMBiznesServicesMonthlyCost(
                        hiredServices,
                        (biz?.ownedPlots || []).filter((p) => p.industryId && p.isOpen).length
                      )
                    )}
                    /mies.
                  </span>
                </div>
                <div className="space-y-1.5">
                  {BUSINESS_SERVICE_CATALOG.map((svc) => {
                    const hired = hiredServices.includes(svc.id);
                    const monthlyCost = computeMBiznesServiceMonthlyCost(
                      svc.id,
                      (biz?.ownedPlots || []).filter((p) => p.industryId && p.isOpen).length
                    );
                    return (
                      <div
                        key={svc.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white truncate">
                            {svc.emoji} {svc.shortName}
                          </div>
                          <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                            {formatPLN(monthlyCost)}/mies. · Chroni: {svc.preventsLabels.join(', ')}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => runBizRes(toggleHireMBiznesService(save, svc.id))}
                          className={`min-h-[36px] px-3 rounded-lg text-[11px] font-bold cursor-pointer shrink-0 ${
                            hired
                              ? 'bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-200'
                              : 'bg-emerald-600 text-white'
                          }`}
                        >
                          {hired ? 'Zakończ' : 'Wynajmij'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Financial Ledger */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2">
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-emerald-500" />
                  Księga rachunkowa mBiznes ({getLegalFormSpec(biz.legalForm).shortName})
                </h4>
                {(biz?.ledger || []).length === 0 ? (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Brak zaksięgowanych operacji na rachunku firmowym.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[210px] overflow-y-auto">
                    {(biz?.ledger || []).slice(0, 15).map((entry) => (
                      <div key={entry.id} className="py-1.5 flex items-center justify-between gap-2 text-[11px]">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {entry.title}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            {formatShortDatePL(entry.date)}
                          </div>
                        </div>
                        <span
                          className={`font-mono font-bold tabular-nums shrink-0 ${
                            entry.amount >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {entry.amount >= 0 ? '+' : ''}
                          {formatPLN(entry.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
