import React, { useMemo, useState } from 'react';
import {
  AnimatedTransactionList,
  AnimatedTransactionRow,
} from './ui/AnimatedFinancialModal';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Award,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Factory,
  Flame,
  GraduationCap,
  Handshake,
  Layers,
  Package,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  Wrench,
  XCircle,
} from 'lucide-react';
import { formatPLN } from '../game/catalog';
import {
  addProductSku,
  buyCertification,
  buyRawMaterials,
  cancelB2BContract,
  changeDistributionChannel,
  changeSalaryTier,
  changeSupplierTier,
  completeExecutiveCourse,
  computeMonthlyPayroll,
  computeProductionCapacityPerDay,
  computeSkuUnitCost,
  DISTRIBUTION_CHANNEL_META,
  evaluateLaunchAudit,
  EXECUTIVE_COURSES,
  getCertDiscountFactor,
  getCertSpec,
  getFacilityUpgradeCost,
  getLegalFormSpec,
  getRoleMonthlyWage,
  getSectorSpec,
  getSupplierSpec,
  launchManufacturingCompany,
  liquidateCompany,
  MANUFACTURING_CERTS,
  MANUFACTURING_LEGAL_FORMS,
  MANUFACTURING_SECTORS,
  MANUFACTURING_SUPPLIERS,
  performQualityAudit,
  PRODUCT_TIER_META,
  refreshB2BOffers,
  resolveManufacturingCrisis,
  SALARY_TIER_META,
  setMarketingBudget,
  signB2BContract,
  toggleManufacturingService,
  transferCompanyFunds,
  updateProductSku,
  updateStaffCount,
  upgradeFacility,
} from '../game/manufacturingEngine';
import {
  BUSINESS_SERVICE_CATALOG,
  computeMfgServiceMonthlyCost,
  computeTotalMfgServicesMonthlyCost,
  normalizeHiredServices,
} from '../game/businessServices';
import {
  DistributionChannelId,
  ManufacturingCertId,
  ManufacturingLaunchConfig,
  ManufacturingLegalForm,
  ManufacturingSectorId,
  ProductTierId,
  SalaryTierId,
  StaffRoleId,
  SupplierTierId,
} from '../game/manufacturingTypes';
import { getSkillDomainSpec, getSkillScoresMap } from '../game/skillsExperience';
import { SaveGame } from '../game/types';

interface ManufacturingCompanyViewProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onAdvanceTime?: (days: number, label: string) => void;
}

type CompanyTab =
  | 'overview'
  | 'production'
  | 'supply'
  | 'staff'
  | 'contracts'
  | 'quality'
  | 'finance';

function scoreBarClass(val: number): string {
  if (val >= 78) return 'bg-emerald-500';
  if (val >= 55) return 'bg-amber-500';
  return 'bg-rose-500';
}

function scoreTextClass(val: number): string {
  if (val >= 78) return 'text-emerald-600 dark:text-emerald-400';
  if (val >= 55) return 'text-amber-600 dark:text-amber-400';
  return 'text-rose-600 dark:text-rose-400';
}

export const ManufacturingCompanyView: React.FC<ManufacturingCompanyViewProps> = ({
  save,
  onUpdateSave,
  onAdvanceTime,
}) => {
  const mfg = save.manufacturing;
  const isActive = mfg?.status === 'active';

  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<CompanyTab>('overview');
  const [confirmLiquidate, setConfirmLiquidate] = useState(false);

  // Pre-launch configurator state
  const [selectedSectorId, setSelectedSectorId] = useState<ManufacturingSectorId>('beverages');
  const selectedSector = useMemo(() => getSectorSpec(selectedSectorId), [selectedSectorId]);

  const [companyName, setCompanyName] = useState('NovaDrink Polska Sp. z o.o.');
  const [legalForm, setLegalForm] = useState<ManufacturingLegalForm>('sp_zoo');
  const [initialCapital, setInitialCapital] = useState<number>(480000);
  const [templateId, setTemplateId] = useState<string>(selectedSector.productTemplates[0].id);
  const [firstProductName, setFirstProductName] = useState<string>(selectedSector.productTemplates[0].name);
  const [firstProductTier, setFirstProductTier] = useState<ProductTierId>('standard');
  const [firstProductPrice, setFirstProductPrice] = useState<number>(
    selectedSector.productTemplates[0].suggestedRetailPrice
  );
  const [firstProductDailyTarget, setFirstProductDailyTarget] = useState<number>(
    Math.round(selectedSector.baseLineCapacityPerDay * 0.6)
  );
  const [supplierTier, setSupplierTier] = useState<SupplierTierId>('reliable');
  const [distChannel, setDistChannel] = useState<DistributionChannelId>('wholesale');
  const [initOps, setInitOps] = useState<number>(3);
  const [initQc, setInitQc] = useState<number>(1);
  const [initSales, setInitSales] = useState<number>(1);
  const [initMgr, setInitMgr] = useState<number>(1);
  const [salaryTier, setSalaryTier] = useState<SalaryTierId>('market');
  const [selectedCerts, setSelectedCerts] = useState<ManufacturingCertId[]>(selectedSector.mandatoryCertIds);
  const [initRawMaterials, setInitRawMaterials] = useState<number>(
    Math.max(4000, Math.round(selectedSector.baseLineCapacityPerDay * 10))
  );
  const [initMarketing, setInitMarketing] = useState<number>(12000);
  const [ackRisk, setAckRisk] = useState<boolean>(false);

  // Active-mode form state
  const [rawOrderQty, setRawOrderQty] = useState<number>(3000);
  const [transferAmt, setTransferAmt] = useState<number>(50000);
  const [newSkuName, setNewSkuName] = useState('');
  const [newSkuTemplateId, setNewSkuTemplateId] = useState('');
  const [newSkuTier, setNewSkuTier] = useState<ProductTierId>('standard');
  const [newSkuPrice, setNewSkuPrice] = useState<number>(4.5);
  const [newSkuTarget, setNewSkuTarget] = useState<number>(180);

  const handleSelectSector = (id: ManufacturingSectorId) => {
    const spec = getSectorSpec(id);
    setSelectedSectorId(id);
    const tpl = spec.productTemplates[0];
    setTemplateId(tpl.id);
    setFirstProductName(tpl.name);
    setFirstProductPrice(tpl.suggestedRetailPrice);
    setFirstProductDailyTarget(Math.round(spec.baseLineCapacityPerDay * 0.6));
    setInitialCapital(spec.minTotalCapitalRequired + 40000);
    setSelectedCerts([...spec.mandatoryCertIds]);
    setInitRawMaterials(Math.max(1500, Math.round(spec.baseLineCapacityPerDay * 10)));
    setCompanyName(
      id === 'beverages'
        ? 'NovaDrink Polska'
        : id === 'snacks_food'
          ? 'CrunchCraft Foods'
          : id === 'cosmetics'
            ? 'AuraLab Cosmetics'
            : id === 'supplements'
              ? 'PeakForm Nutrition'
              : id === 'apparel'
                ? 'NordThread Studio'
                : id === 'furniture'
                  ? 'Dąb & Stal Manufaktura'
                  : id === 'pet_food'
                    ? 'PurePaws Nutrition'
                    : 'VoltCore Audio'
    );
    setAckRisk(false);
  };

  const launchConfig: ManufacturingLaunchConfig = {
    companyName,
    sectorId: selectedSectorId,
    legalForm,
    initialCapitalDeposit: initialCapital,
    firstProductName,
    firstProductTemplateId: templateId,
    firstProductTier,
    firstProductPrice,
    firstProductDailyTarget,
    supplierTier,
    distributionChannel: distChannel,
    initialOperators: initOps,
    initialQc: initQc,
    initialSales: initSales,
    initialManagers: initMgr,
    salaryTier,
    certIds: selectedCerts,
    initialRawMaterials: initRawMaterials,
    marketingBudgetMonthly: initMarketing,
    acknowledgeRisks: ackRisk,
  };

  const audit = useMemo(() => evaluateLaunchAudit(save, launchConfig), [save, launchConfig]);
  const skills = useMemo(() => getSkillScoresMap(save), [save]);
  const certDiscount = getCertDiscountFactor(save);

  const notify = (res: { ok: boolean; nextSave: SaveGame; message: string }) => {
    if (res.ok) {
      onUpdateSave(res.nextSave);
    }
    setNotice({ type: res.ok ? 'ok' : 'err', text: res.message });
  };

  const toggleCert = (certId: ManufacturingCertId) => {
    setSelectedCerts((prev) =>
      prev.includes(certId) ? prev.filter((c) => c !== certId) : [...prev, certId]
    );
  };

  // ==================== PRE-LAUNCH CREATOR VIEW ====================
  if (!isActive || !mfg) {
    const completedCourses = mfg?.completedCourses || [];
    const activeTpl =
      selectedSector.productTemplates.find((t) => t.id === templateId) ??
      selectedSector.productTemplates[0];
    const secDomainSpec = getSkillDomainSpec(selectedSector.secondarySkillDomain);

    return (
      <div className="space-y-6 pb-10">
        {/* Header Hero */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                <Factory className="w-4 h-4" />
                <span>Własna Firma Produkcyjna (18+)</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                Zbuduj własny zakład i markę produktów
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl">
                Uruchom fabrykę napojów, przekąsek, kosmetyków, suplementów, odzieży, mebli, karmy lub elektroniki.
                Wymaga dużego kapitału, umiejętności zarządzania, niekaralności oraz perfekcyjnie skonfigurowanego planu —
                każdy błąd operacyjny kończy się karami, utratą kontraktów lub bankructwem.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 shrink-0">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5">
                <div className="text-[10px] font-bold uppercase text-slate-500">Konto bankowe</div>
                <div className="font-mono text-sm font-black text-emerald-600 dark:text-emerald-400">
                  {formatPLN(save.bankBalance)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5">
                <div className="text-[10px] font-bold uppercase text-slate-500">Zarządzanie</div>
                <div className={`font-mono text-sm font-black ${scoreTextClass(skills.management)}`}>
                  {skills.management} / {selectedSector.minManagementSkill} pkt
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 col-span-2 sm:col-span-1">
                <div className="text-[10px] font-bold uppercase text-slate-500">Wiedza ogólna</div>
                <div className={`font-mono text-sm font-black ${scoreTextClass(save.knowledge)}`}>
                  {save.knowledge} / {selectedSector.minKnowledge} pkt
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Previous company closed notice */}
        {mfg && (mfg.status === 'bankrupt' || mfg.status === 'liquidated') && (
          <div
            className={`rounded-2xl border p-4 text-sm flex items-start gap-3 ${
              mfg.status === 'bankrupt'
                ? 'border-rose-500/40 bg-rose-500/10 text-rose-900 dark:text-rose-200'
                : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200'
            }`}
          >
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                Poprzednia firma „{mfg.companyName}” ({mfg.status === 'bankrupt' ? 'UPADŁOŚĆ' : 'Zlikwidowana'}) —{' '}
                {mfg.endedDate}
              </p>
              <p className="text-xs opacity-90 mt-0.5">
                {mfg.endReason} Łączny przychód: {formatPLN(mfg.totalRevenueAllTime)} · Wynik netto:{' '}
                {formatPLN(mfg.totalNetProfitAllTime)} · Liczba błędów: {mfg.mistakeCount}. Możesz spróbować ponownie z lepszym przygotowaniem.
              </p>
            </div>
          </div>
        )}

        {notice && (
          <div
            className={`rounded-xl border px-4 py-3 text-sm font-semibold flex items-center justify-between gap-3 ${
              notice.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs opacity-75 hover:opacity-100 cursor-pointer"
            >
              Zamknij
            </button>
          </div>
        )}

        {/* STEP 1: Sector selection */}
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-sky-600 text-white text-xs font-black">
              1
            </span>
            Wybierz branżę produkcyjną (8 sektorów)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {MANUFACTURING_SECTORS.map((s) => {
              const active = s.id === selectedSectorId;
              const meetsCapital = save.bankBalance >= s.minTotalCapitalRequired;
              const meetsMgmt = skills.management >= s.minManagementSkill;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectSector(s.id)}
                  className={`text-left rounded-2xl border p-4 transition-all cursor-pointer space-y-2 ${
                    active
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/35 ring-2 ring-sky-500/30 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-2xl">{s.emoji}</span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      PKD {s.pkdCode}
                    </span>
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-900 dark:text-white leading-snug">{s.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {s.description}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Min. kapitał:</span>
                      <span className={`font-mono font-bold ${meetsCapital ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                        {formatPLN(s.minTotalCapitalRequired)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Zarządzanie:</span>
                      <span className={`font-mono font-bold ${meetsMgmt ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}`}>
                        {s.minManagementSkill}+ pkt
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Kontrole:</span>
                      <span className="text-slate-700 dark:text-slate-300 font-semibold truncate ml-2">
                        {'★'.repeat(s.strictnessRating)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* STEP 2 & 3 Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Configurator */}
          <div className="xl:col-span-7 space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-sky-600 text-white text-xs font-black">
                2
              </span>
              Konfiguracja zakładu: {selectedSector.emoji} {selectedSector.shortName}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Nazwa firmy / marki</span>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white"
                  placeholder="Np. NovaDrink Polska"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Forma prawna</span>
                <select
                  value={legalForm}
                  onChange={(e) => setLegalForm(e.target.value as ManufacturingLegalForm)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  {MANUFACTURING_LEGAL_FORMS.map((lf) => (
                    <option key={lf.id} value={lf.id}>
                      {lf.shortName} — opłata {formatPLN(lf.setupFee)} (+{lf.revenueBonusPct}% B2B)
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Kapitał wnoszony z konta bankowego (PLN)</span>
                <input
                  type="number"
                  step={10000}
                  value={initialCapital}
                  onChange={(e) => setInitialCapital(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono font-bold text-slate-900 dark:text-white"
                />
                <span className="text-[11px] font-normal text-slate-500">
                  Zalecane: {formatPLN(audit.totalRequiredCash)} (start {formatPLN(audit.estimatedStartupCost)} + rezerwa{' '}
                  {formatPLN(audit.estimatedWorkingReserve)})
                </span>
              </label>
              <label className="space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Główny kanał sprzedaży</span>
                <select
                  value={distChannel}
                  onChange={(e) => setDistChannel(e.target.value as DistributionChannelId)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  {(Object.keys(DISTRIBUTION_CHANNEL_META) as DistributionChannelId[]).map((ch) => (
                    <option key={ch} value={ch}>
                      {DISTRIBUTION_CHANNEL_META[ch].label} (cena ×{DISTRIBUTION_CHANNEL_META[ch].priceMult})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* First Product */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Pierwszy flagowy produkt
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Baza receptury</span>
                  <select
                    value={templateId}
                    onChange={(e) => {
                      const t = selectedSector.productTemplates.find((p) => p.id === e.target.value);
                      if (t) {
                        setTemplateId(t.id);
                        setFirstProductName(t.name);
                        setFirstProductPrice(t.suggestedRetailPrice);
                      }
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    {selectedSector.productTemplates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} (sug. {t.suggestedRetailPrice.toFixed(2)} zł/{t.unitLabel})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Własna nazwa produktu</span>
                  <input
                    type="text"
                    value={firstProductName}
                    onChange={(e) => setFirstProductName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </label>
                <label className="space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Segment jakości</span>
                  <select
                    value={firstProductTier}
                    onChange={(e) => {
                      const nextTier = e.target.value as ProductTierId;
                      setFirstProductTier(nextTier);
                      setFirstProductPrice(
                        Math.round(activeTpl.suggestedRetailPrice * PRODUCT_TIER_META[nextTier].priceRefMult * 100) /
                          100
                      );
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    {(Object.keys(PRODUCT_TIER_META) as ProductTierId[]).map((t) => (
                      <option key={t} value={t}>
                        {PRODUCT_TIER_META[t].label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Cena katalogowa netto ({activeTpl.unitLabel})</span>
                  <input
                    type="number"
                    step={0.1}
                    value={firstProductPrice}
                    onChange={(e) => setFirstProductPrice(Math.max(0.1, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono font-bold text-slate-900 dark:text-white"
                  />
                </label>
                <label className="space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Cel produkcji dziennej (szt./dzień)</span>
                  <input
                    type="number"
                    step={20}
                    value={firstProductDailyTarget}
                    onChange={(e) => setFirstProductDailyTarget(Math.max(10, Number(e.target.value) || 10))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </label>
                <label className="space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Zapas surowca na start ({selectedSector.rawMaterialUnitName})</span>
                  <input
                    type="number"
                    step={250}
                    value={initRawMaterials}
                    onChange={(e) => setInitRawMaterials(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-4 pt-1 text-xs">
                <span>
                  Koszt produkcji 1 szt.: <strong className="font-mono">{audit.unitCostAvg.toFixed(2)} zł</strong>
                </span>
                <span>
                  Marża netto na sztuce:{' '}
                  <strong
                    className={`font-mono ${
                      audit.unitMarginAvg > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                    }`}
                  >
                    {audit.unitMarginAvg >= 0 ? '+' : ''}
                    {audit.unitMarginAvg.toFixed(2)} zł
                  </strong>
                </span>
              </div>
            </div>

            {/* Supply & Staffing */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Dostawca surowców</span>
                <select
                  value={supplierTier}
                  onChange={(e) => setSupplierTier(e.target.value as SupplierTierId)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  {MANUFACTURING_SUPPLIERS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.badge})
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Polityka płacowa</span>
                <select
                  value={salaryTier}
                  onChange={(e) => setSalaryTier(e.target.value as SalaryTierId)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  {(Object.keys(SALARY_TIER_META) as SalaryTierId[]).map((s) => (
                    <option key={s} value={s}>
                      {SALARY_TIER_META[s].label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  { label: 'Operatorzy linii', val: initOps, set: setInitOps, min: 0, role: 'operators' as StaffRoleId },
                  { label: 'Kontrola jakości QC', val: initQc, set: setInitQc, min: 0, role: 'qc_specialists' as StaffRoleId },
                  { label: 'Handlowcy B2B', val: initSales, set: setInitSales, min: 0, role: 'sales_b2b' as StaffRoleId },
                  { label: 'Kierownik produkcji', val: initMgr, set: setInitMgr, min: 0, role: 'plant_managers' as StaffRoleId },
                ] as const
              ).map((r) => (
                <div
                  key={r.role}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2.5 text-center space-y-1.5"
                >
                  <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 leading-tight">
                    {r.label}
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => r.set(Math.max(r.min, r.val - 1))}
                      className="h-6 w-6 rounded-md bg-slate-200 dark:bg-slate-800 font-bold text-sm cursor-pointer"
                    >
                      −
                    </button>
                    <span className="font-mono font-black text-base w-5">{r.val}</span>
                    <button
                      type="button"
                      onClick={() => r.set(Math.min(12, r.val + 1))}
                      className="h-6 w-6 rounded-md bg-sky-600 text-white font-bold text-sm cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    {formatPLN(getRoleMonthlyWage(selectedSector, r.role, salaryTier))}/m.
                  </div>
                </div>
              ))}
            </div>

            {/* Certifications */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Certyfikaty i normy ({selectedSector.regulatoryAuthorityName})
                </span>
                {certDiscount < 1 && (
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    Zniżka -12% po kursie audytora!
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {MANUFACTURING_CERTS.map((cert) => {
                  const checked = selectedCerts.includes(cert.id);
                  const mandatory = selectedSector.mandatoryCertIds.includes(cert.id);
                  const cost = Math.round(cert.cost * certDiscount);
                  return (
                    <button
                      key={cert.id}
                      type="button"
                      onClick={() => toggleCert(cert.id)}
                      className={`text-left rounded-xl border p-2.5 transition-all cursor-pointer ${
                        checked
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/35'
                          : mandatory
                            ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/25'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {checked ? '✅' : mandatory ? '❗' : '⬜'} {cert.code}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          {formatPLN(cost)}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                        {mandatory ? 'OBOWIĄZKOWY · ' : ''}
                        {cert.name}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>Miesięczny budżet marketingowy: {formatPLN(initMarketing)}</span>
              <input
                type="range"
                min={0}
                max={60000}
                step={2000}
                value={initMarketing}
                onChange={(e) => setInitMarketing(Number(e.target.value))}
                className="w-full accent-sky-600"
              />
            </label>
          </div>

          {/* Live Zero-Error Audit Column */}
          <div className="xl:col-span-5 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white text-xs font-black">
                      3
                    </span>
                    Audyt Gotowości (Zero Błędów)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Wymagana branża pomocnicza: {secDomainSpec.emoji} {secDomainSpec.shortName} (
                    {skills[selectedSector.secondarySkillDomain]} / {selectedSector.minSecondarySkill} pkt)
                  </p>
                </div>
                <div className="text-right">
                  <div className={`font-mono text-2xl font-black ${scoreTextClass(audit.readinessScorePct)}`}>
                    {audit.readinessScorePct}%
                  </div>
                  <div className="text-[10px] font-bold uppercase text-slate-500">gotowości</div>
                </div>
              </div>

              <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${scoreBarClass(audit.readinessScorePct)}`}
                  style={{ width: `${audit.readinessScorePct}%` }}
                />
              </div>

              <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
                {audit.allChecks.map((chk) => (
                  <div
                    key={chk.id}
                    className={`rounded-xl border px-3 py-2 flex items-start gap-2.5 text-xs ${
                      chk.status === 'pass'
                        ? 'border-emerald-500/25 bg-emerald-500/5'
                        : chk.status === 'warn'
                          ? 'border-amber-500/35 bg-amber-500/10'
                          : 'border-rose-500/40 bg-rose-500/10'
                    }`}
                  >
                    {chk.status === 'pass' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    ) : chk.status === 'warn' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-white leading-tight">
                        {chk.label}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                        {chk.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {audit.criticalFailures.length === 0 && !audit.canLaunchStrict && (
                <label className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ackRisk}
                    onChange={(e) => setAckRisk(e.target.checked)}
                    className="mt-0.5 accent-amber-600"
                  />
                  <span>
                    Świadomie otwieram firmę z <strong>{audit.warnings.length} ostrzeżeniami ryzyka</strong>. Akceptuję
                    wyższe ryzyko wadliwych partii, kar i szybkiej utraty płynności.
                  </span>
                </label>
              )}

              <button
                type="button"
                disabled={audit.criticalFailures.length > 0 || (!audit.canLaunchStrict && !ackRisk)}
                onClick={() => notify(launchManufacturingCompany(save, launchConfig))}
                className={`w-full rounded-xl py-3 px-4 text-sm font-black transition-all flex items-center justify-center gap-2 ${
                  audit.criticalFailures.length > 0 || (!audit.canLaunchStrict && !ackRisk)
                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                    : audit.canLaunchStrict
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md cursor-pointer'
                      : 'bg-amber-600 hover:bg-amber-500 text-white shadow-md cursor-pointer'
                }`}
              >
                <Factory className="w-4 h-4" />
                <span>
                  {audit.criticalFailures.length > 0
                    ? `Popraw błędy krytyczne (${audit.criticalFailures.length})`
                    : audit.canLaunchStrict
                      ? `Uruchom firmę idealnie (${formatPLN(initialCapital)})`
                      : `Uruchom z ryzykiem (${audit.warnings.length} ostrzeżeń)`}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Executive Courses */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-sky-500" />
              Szkolenia menedżerskie i certyfikacja założyciela
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Brakuje Ci umiejętności zarządzania, wiedzy lub praktyki branżowej? Ukończ płatne kursy przed startem firmy.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {EXECUTIVE_COURSES.map((course) => {
              const done = completedCourses.includes(course.id);
              const canAfford = save.bankBalance >= course.cost;
              return (
                <div
                  key={course.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                    done
                      ? 'border-emerald-500/40 bg-emerald-500/5'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xl">{course.emoji}</span>
                      <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                        {done ? 'UKOŃCZONO' : `${formatPLN(course.cost)} · ${course.durationDays} dni`}
                      </span>
                    </div>
                    <p className="font-bold text-sm text-slate-900 dark:text-white leading-snug">{course.title}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{course.summary}</p>
                    <p className="text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                      +{course.managementBoost} Zarządzanie · +{course.knowledgeBoost} Wiedza
                      {course.secondaryBoost ? ` · +${course.secondaryBoost.amount} ${getSkillDomainSpec(course.secondaryBoost.domain).shortName}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={done || !canAfford}
                    onClick={() => notify(completeExecutiveCourse(save, course.id))}
                    className={`w-full rounded-lg py-2 text-xs font-bold transition ${
                      done
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 cursor-default'
                        : !canAfford
                          ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                          : 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                    }`}
                  >
                    {done ? 'Certyfikat zdobyty ✓' : `Zapisz się (${formatPLN(course.cost)})`}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // ==================== ACTIVE COMPANY COMMAND CENTER ====================
  const sector = getSectorSpec(mfg.sectorId);
  const legal = getLegalFormSpec(mfg.legalForm);
  const monthlyPayroll = computeMonthlyPayroll(sector, mfg.staff, mfg.salaryTier);
  const monthlyCerts = mfg.ownedCerts.reduce((s, id) => s + getCertSpec(id).monthlyMaintenance, 0);
  const hiredServices = normalizeHiredServices(mfg.hiredServices);
  const monthlyServices = computeTotalMfgServicesMonthlyCost(hiredServices, mfg.lineLevel);
  const baseAccountingCost = hiredServices.includes('accountant')
    ? Math.round(sector.monthlyAccountingAndInsurance * 0.5)
    : sector.monthlyAccountingAndInsurance;
  const monthlyTotalFixed =
    sector.monthlyFacilityRent +
    baseAccountingCost +
    sector.monthlyUtilitiesBase +
    monthlyCerts +
    monthlyServices +
    mfg.marketingBudgetMonthly +
    monthlyPayroll;
  const lineCapacity = computeProductionCapacityPerDay(sector, mfg.lineLevel, mfg.staff);
  const activeContracts = mfg.contracts.filter((c) => c.status === 'active');
  const offeredContracts = mfg.contracts.filter((c) => c.status === 'offered');
  const supSpec = getSupplierSpec(mfg.supplierTier);
  const rawOrderCost = Math.round(rawOrderQty * sector.rawMaterialBaseCost * supSpec.priceMultiplier);
  const stockPct = Math.min(100, Math.round((mfg.finishedStockUnits / Math.max(1, mfg.warehouseCapacity)) * 100));

  const tabs: Array<{ id: CompanyTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Przegląd', icon: ClipboardCheck },
    { id: 'production', label: `Produkcja (${mfg.skus.length})`, icon: Factory },
    { id: 'supply', label: 'Surowce & Rynek', icon: Truck },
    { id: 'staff', label: 'Kadry', icon: Users },
    { id: 'contracts', label: `Kontrakty (${activeContracts.length})`, icon: Handshake },
    { id: 'quality', label: 'Jakość & Rozwój', icon: ShieldCheck },
    { id: 'finance', label: 'Finanse', icon: Wallet },
  ];

  return (
    <div className="space-y-5 pb-10">
      {/* Header Banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-2xl">{sector.emoji}</span>
              <h1 className="font-display text-2xl font-black text-slate-900 dark:text-white">
                {mfg.companyName}
              </h1>
              <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                {legal.shortName} · {sector.shortName}
              </span>
              {mfg.mistakeCount === 0 && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  <BadgeCheck className="w-3.5 h-3.5" /> Zero błędów
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono">
              NIP: {mfg.nip} · REGON: {mfg.regon} · Założona: {mfg.foundedDate} · Braki: {mfg.defectRatePct}% · Błędy:{' '}
              {mfg.mistakeCount}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onAdvanceTime && (
              <>
                <button
                  type="button"
                  onClick={() => onAdvanceTime(1, `Produkcja ${mfg.companyName} (+1 dzień)`)}
                  className="rounded-xl bg-sky-600 hover:bg-sky-500 text-white px-3.5 py-2 text-xs font-bold cursor-pointer transition"
                >
                  Symuluj +1 dzień
                </button>
                <button
                  type="button"
                  onClick={() => onAdvanceTime(7, `Produkcja ${mfg.companyName} (+7 dni)`)}
                  className="rounded-xl border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 px-3.5 py-2 text-xs font-bold cursor-pointer transition"
                >
                  +7 dni
                </button>
              </>
            )}
          </div>
        </div>

        {/* Core KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <div className={`rounded-xl border p-3 ${mfg.companyBalance < 0 ? 'border-rose-500 bg-rose-500/10' : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60'}`}>
            <div className="text-[10px] font-bold uppercase text-slate-500">Konto firmowe</div>
            <div className={`font-mono text-sm font-black mt-0.5 ${mfg.companyBalance < 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
              {formatPLN(mfg.companyBalance)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
            <div className="text-[10px] font-bold uppercase text-slate-500">Jakość produktu</div>
            <div className={`font-mono text-sm font-black mt-0.5 ${scoreTextClass(mfg.qualityScore)}`}>
              {Math.round(mfg.qualityScore)}%
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
            <div className="text-[10px] font-bold uppercase text-slate-500">Reputacja marki</div>
            <div className={`font-mono text-sm font-black mt-0.5 ${scoreTextClass(mfg.reputation)}`}>
              {Math.round(mfg.reputation)}%
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
            <div className="text-[10px] font-bold uppercase text-slate-500">Normy / Kontrole</div>
            <div className={`font-mono text-sm font-black mt-0.5 ${scoreTextClass(mfg.complianceScore)}`}>
              {Math.round(mfg.complianceScore)}%
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
            <div className="text-[10px] font-bold uppercase text-slate-500">Morale zespołu</div>
            <div className={`font-mono text-sm font-black mt-0.5 ${scoreTextClass(mfg.teamMorale)}`}>
              {Math.round(mfg.teamMorale)}%
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
            <div className="text-[10px] font-bold uppercase text-slate-500">Moc linii / dzień</div>
            <div className="font-mono text-sm font-black text-slate-900 dark:text-white mt-0.5">
              {lineCapacity.toLocaleString('pl-PL')} szt.
            </div>
          </div>
        </div>
      </div>

      {/* Bankruptcy warning if negative */}
      {mfg.companyBalance < 0 && (
        <div className="rounded-2xl border border-rose-500/60 bg-rose-500/15 p-4 text-sm text-rose-900 dark:text-rose-100 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-black">
              Zagrożenie upadłością! Ujemne saldo przez {mfg.negativeBalanceDays}/20 dni (limit długu:{' '}
              -{formatPLN(mfg.debtLimit)}).
            </p>
            <p className="text-xs opacity-90 mt-0.5">
              Dokapitalizuj spółkę w zakładce „Finanse” lub natychmiast ogranicz koszty stałe.
            </p>
          </div>
        </div>
      )}

      {/* Active Crisis Banner */}
      {mfg.activeCrisis && (
        <div className="rounded-2xl border border-rose-500 bg-rose-950/90 text-white p-5 shadow-lg space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <Flame className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] font-black uppercase tracking-wider text-rose-300">
                  Aktywny kryzys w firmie · zostało {mfg.activeCrisis.daysLeft} dni
                </p>
                <h3 className="text-lg font-black">{mfg.activeCrisis.title}</h3>
                <p className="text-xs text-rose-100/90 mt-0.5">{mfg.activeCrisis.description}</p>
                <p className="text-[11px] font-mono text-rose-200 mt-1">
                  Strata dzienna: -{formatPLN(mfg.activeCrisis.dailyCostDrain)} · Reputacja: -
                  {mfg.activeCrisis.dailyReputationDrop}%/dzień
                  {mfg.activeCrisis.blocksProduction ? ' · LINIA ZATRZYMANA!' : ''}
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => notify(resolveManufacturingCrisis(save, 'full'))}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 text-xs font-black cursor-pointer transition"
            >
              Pełne rozwiązanie kryzysu ({formatPLN(mfg.activeCrisis.fullFixCost)})
            </button>
            {!mfg.activeCrisis.partialApplied && (
              <button
                type="button"
                onClick={() => notify(resolveManufacturingCrisis(save, 'partial'))}
                className="rounded-xl bg-amber-600 hover:bg-amber-500 text-white px-4 py-2 text-xs font-bold cursor-pointer transition"
              >
                Działanie doraźne ({formatPLN(mfg.activeCrisis.partialFixCost)})
              </button>
            )}
          </div>
        </div>
      )}

      {notice && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-sm font-semibold flex items-center justify-between gap-2 ${
            notice.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-xs opacity-75 hover:opacity-100 cursor-pointer">
            OK
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5 shadow-sm">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Podsumowanie łączne działalności
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 p-3 border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500">Przychód łączny</div>
                  <div className="font-mono text-sm font-black text-emerald-600 dark:text-emerald-400">
                    {formatPLN(mfg.totalRevenueAllTime)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 p-3 border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500">Koszty łączne</div>
                  <div className="font-mono text-sm font-black text-slate-900 dark:text-white">
                    {formatPLN(mfg.totalExpensesAllTime)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 p-3 border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500">Wynik netto</div>
                  <div className={`font-mono text-sm font-black ${mfg.totalNetProfitAllTime >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                    {formatPLN(mfg.totalNetProfitAllTime)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 p-3 border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500">Koszty stałe / mies.</div>
                  <div className="font-mono text-sm font-black text-amber-600 dark:text-amber-400">
                    {formatPLN(monthlyTotalFixed)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 p-3 border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500">Wyprodukowano</div>
                  <div className="font-mono text-sm font-black text-slate-900 dark:text-white">
                    {mfg.totalUnitsProducedAllTime.toLocaleString('pl-PL')} szt.
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 p-3 border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500">Kary & Podatki</div>
                  <div className="font-mono text-sm font-black text-rose-500">
                    {formatPLN(mfg.totalPenaltiesPaidAllTime + mfg.totalTaxesPaidAllTime)}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Ostatnie raporty dzienne produkcji
              </h2>
              {(mfg.recentReports || []).length === 0 ? (
                <p className="text-xs text-slate-500">
                  Brak raportów dziennych — kliknij „Symuluj +1 dzień” lub przyspiesz czas w zakładce CZAS.
                </p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {mfg.recentReports.map((r, i) => (
                    <div
                      key={`${r.date}_${i}`}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{r.date}</span>
                        <span className={`font-mono font-black ${r.netResult >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                          {r.netResult >= 0 ? '+' : ''}
                          {formatPLN(r.netResult)}
                        </span>
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        Produkcja: <strong>{r.unitsProduced}</strong> (wadliwe: {r.unitsDefective}) · Sprzedaż:{' '}
                        <strong>{r.unitsSoldContracts + r.unitsSoldDirect}</strong> szt. · Przychód:{' '}
                        {formatPLN(r.revenue)}
                      </div>
                      {r.notes.length > 0 && (
                        <ul className="text-[11px] text-amber-700 dark:text-amber-300 space-y-0.5 pt-1">
                          {r.notes.map((n, idx) => (
                            <li key={idx}>• {n}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Stan magazynów i zapasów
              </h2>
              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between font-semibold mb-1">
                    <span>Surowce ({sector.rawMaterialUnitName})</span>
                    <span className="font-mono">{Math.round(mfg.rawMaterialUnits).toLocaleString('pl-PL')} jedn.</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full ${mfg.rawMaterialUnits < 500 ? 'bg-rose-500' : 'bg-sky-500'}`}
                      style={{ width: `${Math.min(100, Math.round((mfg.rawMaterialUnits / 6000) * 100))}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-semibold mb-1">
                    <span>Wyroby gotowe w magazynie</span>
                    <span className="font-mono">
                      {mfg.finishedStockUnits.toLocaleString('pl-PL')} / {mfg.warehouseCapacity.toLocaleString('pl-PL')} ({stockPct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div className={`h-full ${stockPct > 90 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${stockPct}%` }} />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                <div className="rounded-lg bg-slate-50 dark:bg-slate-950/60 p-2 border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-500 block">Poziom linii / mag. / lab.</span>
                  <strong className="font-mono">
                    {mfg.lineLevel}/5 · {mfg.warehouseLevel}/5 · {mfg.qcLabLevel}/5
                  </strong>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-slate-950/60 p-2 border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-500 block">Certyfikaty</span>
                  <strong className="font-mono">{mfg.ownedCerts.length} aktywne</strong>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-2 text-xs">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-500" />
                Wskaźnik dyscypliny i błędów
              </h2>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span>Odsetek wadliwych partii</span>
                <strong className={`font-mono ${mfg.defectRatePct > 5 ? 'text-rose-500' : 'text-emerald-500'}`}>
                  {mfg.defectRatePct}%
                </strong>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span>Efektywność operacyjna</span>
                <strong className="font-mono">{mfg.efficiencyScore}%</strong>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span>Łącznie odnotowanych błędów</span>
                <strong className={`font-mono ${mfg.mistakeCount > 0 ? 'text-amber-500' : 'text-emerald-500'}`}>
                  {mfg.mistakeCount}
                </strong>
              </div>
              <div className="flex justify-between py-1">
                <span>Dostawca</span>
                <strong>{supSpec.name}</strong>
              </div>
            </div>

            {/* Księgowa i Usługi Prewencyjne (Ochrona przed karami) */}
            <div className="rounded-2xl border border-sky-500/35 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-sky-500" />
                  Księgowa i Usługi Bez Kar
                </h2>
                <span className="font-mono text-[11px] font-bold text-sky-600 dark:text-sky-400">
                  {hiredServices.length}/4 · {formatPLN(monthlyServices)}/m-c
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Stała obsługa chroni przed kontrolami Sanepidu, optymalizuje podatek CIT (-12%) i zmniejsza ryzyko kryzysów w zakładzie.
              </p>
              <div className="space-y-2">
                {BUSINESS_SERVICE_CATALOG.map((svc) => {
                  const active = hiredServices.includes(svc.id);
                  const cost = computeMfgServiceMonthlyCost(svc.id, mfg.lineLevel);
                  return (
                    <div
                      key={svc.id}
                      className={`rounded-xl border p-2.5 flex items-center justify-between gap-2.5 ${
                        active
                          ? 'border-emerald-500/45 bg-emerald-500/5'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {svc.emoji} {svc.shortName}
                        </div>
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                          {svc.preventsLabels.join(' · ')}
                        </div>
                      </div>
                      <div className="text-right shrink-0 flex flex-col items-end gap-1">
                        <span className="font-mono text-[11px] font-bold">{formatPLN(cost)}/m-c</span>
                        <button
                          type="button"
                          onClick={() => notify(toggleManufacturingService(save, svc.id))}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                            active
                              ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 border border-rose-500/35'
                              : 'bg-sky-600 hover:bg-sky-500 text-white'
                          }`}
                        >
                          {active ? 'Rezygnuj' : 'Wynajmij'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: PRODUCTION & SKUS */}
      {activeTab === 'production' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {mfg.skus.map((sku) => {
              const unitCost = computeSkuUnitCost(sku, mfg.supplierTier, mfg.lineLevel);
              const effPrice = sku.unitPrice * DISTRIBUTION_CHANNEL_META[mfg.distributionChannel].priceMult;
              const margin = effPrice - unitCost;
              return (
                <div
                  key={sku.id}
                  className={`rounded-2xl border p-4 bg-white dark:bg-slate-900 space-y-3 shadow-sm ${
                    sku.active ? 'border-slate-200 dark:border-slate-800' : 'border-dashed border-slate-300 dark:border-slate-700 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">{sku.name}</h3>
                      <p className="text-[11px] text-slate-500">
                        {PRODUCT_TIER_META[sku.tier].label} · wyprodukowano {sku.totalProduced.toLocaleString('pl-PL')} · sprzedano{' '}
                        {sku.totalSold.toLocaleString('pl-PL')} · wady {sku.totalDefective.toLocaleString('pl-PL')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => notify(updateProductSku(save, sku.id, { active: !sku.active }))}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                        sku.active
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {sku.active ? 'Aktywna' : 'Wstrzymana'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="text-slate-500 font-semibold">Cena katalogowa (zł)</span>
                      <input
                        type="number"
                        step={0.1}
                        value={sku.unitPrice}
                        onChange={(e) => notify(updateProductSku(save, sku.id, { unitPrice: Number(e.target.value) || 0.5 }))}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 font-mono font-bold"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-500 font-semibold">Cel dzienny (szt.)</span>
                      <input
                        type="number"
                        step={10}
                        value={sku.dailyTargetUnits}
                        onChange={(e) => notify(updateProductSku(save, sku.id, { dailyTargetUnits: Number(e.target.value) || 5 }))}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 font-mono font-bold"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span>
                      Koszt: <strong className="font-mono">{unitCost.toFixed(2)} zł</strong>
                    </span>
                    <span>
                      Sprzedaż netto (kanał): <strong className="font-mono">{effPrice.toFixed(2)} zł</strong>
                    </span>
                    <span>
                      Marża:{' '}
                      <strong className={`font-mono ${margin >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                        {margin >= 0 ? '+' : ''}
                        {margin.toFixed(2)} zł
                      </strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {mfg.skus.length < 6 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-sky-500" />
                Wdróż nowy produkt (koszt R&D i opakowań: 18 000 zł)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                <select
                  value={newSkuTemplateId || sector.productTemplates[0].id}
                  onChange={(e) => {
                    const tpl = sector.productTemplates.find((p) => p.id === e.target.value);
                    setNewSkuTemplateId(e.target.value);
                    if (tpl) {
                      setNewSkuName(`${tpl.name} v2`);
                      setNewSkuPrice(tpl.suggestedRetailPrice);
                    }
                  }}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2"
                >
                  {sector.productTemplates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Nazwa nowego produktu"
                  value={newSkuName}
                  onChange={(e) => setNewSkuName(e.target.value)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2"
                />
                <select
                  value={newSkuTier}
                  onChange={(e) => setNewSkuTier(e.target.value as ProductTierId)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2"
                >
                  {(Object.keys(PRODUCT_TIER_META) as ProductTierId[]).map((t) => (
                    <option key={t} value={t}>
                      {PRODUCT_TIER_META[t].label}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step={0.1}
                  value={newSkuPrice}
                  onChange={(e) => setNewSkuPrice(Number(e.target.value) || 1)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 font-mono"
                  placeholder="Cena"
                />
                <button
                  type="button"
                  onClick={() => {
                    const res = addProductSku(save, {
                      name: newSkuName,
                      templateId: newSkuTemplateId || sector.productTemplates[0].id,
                      tier: newSkuTier,
                      unitPrice: newSkuPrice,
                      dailyTargetUnits: newSkuTarget,
                    });
                    notify(res);
                    if (res.ok) setNewSkuName('');
                  }}
                  className="rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold px-3 py-2 cursor-pointer transition"
                >
                  Uruchom (-18 000 zł)
                </button>
              </div>
              <label className="text-[11px] text-slate-500 flex items-center gap-2">
                Dzienny cel dla nowego produktu:
                <input
                  type="number"
                  value={newSkuTarget}
                  onChange={(e) => setNewSkuTarget(Math.max(10, Number(e.target.value) || 10))}
                  className="w-24 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 font-mono"
                />
                szt./dzień
              </label>
            </div>
          )}
        </div>
      )}

      {/* TAB: SUPPLY & DISTRIBUTION */}
      {activeTab === 'supply' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-sky-500" />
              Zamów dostawę surowców
            </h2>
            <p className="text-xs text-slate-500">
              Obecny zapas: <strong className="font-mono">{Math.round(mfg.rawMaterialUnits).toLocaleString('pl-PL')}</strong>{' '}
              ({sector.rawMaterialUnitName}) · Cena jednostkowa:{' '}
              <strong className="font-mono">{(sector.rawMaterialBaseCost * supSpec.priceMultiplier).toFixed(2)} zł</strong>
            </p>
            <div className="flex flex-wrap gap-2">
              {[1000, 3000, 6000, 12000].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setRawOrderQty(q)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-mono font-bold border cursor-pointer ${
                    rawOrderQty === q
                      ? 'bg-sky-600 border-sky-500 text-white'
                      : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950'
                  }`}
                >
                  +{q.toLocaleString('pl-PL')}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => notify(buyRawMaterials(save, rawOrderQty))}
              className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 text-sm font-black cursor-pointer transition"
            >
              Zamów {rawOrderQty.toLocaleString('pl-PL')} jedn. ({formatPLN(rawOrderCost)})
            </button>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <h3 className="text-xs font-bold uppercase text-slate-500">Dostawca surowców</h3>
              {MANUFACTURING_SUPPLIERS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => notify(changeSupplierTier(save, s.id))}
                  className={`w-full text-left rounded-xl border p-3 text-xs cursor-pointer transition ${
                    mfg.supplierTier === s.id
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/35'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex justify-between font-bold">
                    <span>{s.name}</span>
                    <span>{s.badge}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">{s.summary}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Truck className="w-4 h-4 text-sky-500" />
              Główny kanał sprzedaży
            </h2>
            {(Object.keys(DISTRIBUTION_CHANNEL_META) as DistributionChannelId[]).map((ch) => {
              const meta = DISTRIBUTION_CHANNEL_META[ch];
              const locked = mfg.reputation < meta.minRep;
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => notify(changeDistributionChannel(save, ch))}
                  className={`w-full text-left rounded-xl border p-3.5 text-xs transition ${
                    mfg.distributionChannel === ch
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/35 cursor-pointer'
                      : locked
                        ? 'border-slate-200 dark:border-slate-800 opacity-60 cursor-pointer'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 cursor-pointer'
                  }`}
                >
                  <div className="flex justify-between font-bold">
                    <span>{meta.label}</span>
                    <span className="font-mono">
                      cena ×{meta.priceMult} · popyt ×{meta.demandMult}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {meta.summary} {locked ? `(Wymaga ${meta.minRep}% reputacji)` : ''}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: STAFF */}
      {activeTab === 'staff' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(
              [
                { role: 'operators' as StaffRoleId, title: 'Operatorzy linii', desc: 'Zwiększają dzienną moc produkcyjną zakładu.' },
                { role: 'qc_specialists' as StaffRoleId, title: 'Kontrola jakości (QC)', desc: 'Obniżają liczbę wadliwych sztuk i chronią przed karami.' },
                { role: 'sales_b2b' as StaffRoleId, title: 'Handlowcy B2B', desc: 'Zwiększają popyt i otwierają większe kontrakty sieciowe.' },
                { role: 'plant_managers' as StaffRoleId, title: 'Kierownicy produkcji', desc: 'Stabilizują morale, jakość i ograniczają ryzyko kryzysów.' },
              ] as const
            ).map((r) => (
              <div
                key={r.role}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex flex-col justify-between gap-3"
              >
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">{r.title}</h3>
                  <p className="text-[11px] text-slate-500 mt-1">{r.desc}</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">Liczba etatów</span>
                    <span className="font-mono text-2xl font-black text-slate-900 dark:text-white">
                      {mfg.staff[r.role]}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500">
                    Pensja: {formatPLN(getRoleMonthlyWage(sector, r.role, mfg.salaryTier))}/mies.
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => notify(updateStaffCount(save, r.role, -1))}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 py-1.5 text-xs font-bold cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Zwolnij (−1)
                    </button>
                    <button
                      type="button"
                      onClick={() => notify(updateStaffCount(save, r.role, 1))}
                      className="rounded-lg bg-sky-600 hover:bg-sky-500 text-white py-1.5 text-xs font-bold cursor-pointer"
                    >
                      Zatrudnij (+1)
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-sky-500" />
                Polityka wynagrodzeń
              </h3>
              <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
                Fundusz płac: {formatPLN(monthlyPayroll)} / mies.
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(Object.keys(SALARY_TIER_META) as SalaryTierId[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => notify(changeSalaryTier(save, s))}
                  className={`text-left rounded-xl border p-3 text-xs cursor-pointer transition ${
                    mfg.salaryTier === s
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/35'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <p className="font-bold text-slate-900 dark:text-white">{SALARY_TIER_META[s].label}</p>
                  <p className="text-[11px] text-slate-500 mt-1">{SALARY_TIER_META[s].summary}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: B2B CONTRACTS */}
      {activeTab === 'contracts' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Aktywne kontrakty B2B ({activeContracts.length}/4)
            </h2>
            <button
              type="button"
              onClick={() => notify(refreshB2BOffers(save))}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Szukaj nowych ofert (-3 500 zł)
            </button>
          </div>

          {activeContracts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
              Brak aktywnych kontraktów. Podpisz ofertę poniżej, aby zapewnić stały zbyt.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeContracts.map((c) => (
                <div key={c.id} className="rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                      {c.emoji} {c.clientName}
                    </span>
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                      {c.daysLeft}/{c.daysTotal} dni
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">
                    Wymagane: <strong>{c.dailyRequiredUnits} szt./dzień</strong> · Jakość min. {c.minQualityRequired}% · Mnożnik ceny ×{c.priceMultiplier}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Dostarczono: {c.totalDeliveredUnits.toLocaleString('pl-PL')} szt. · Przychód: {formatPLN(c.totalRevenue)} · Kara za brak: {formatPLN(c.penaltyPerMissedUnit)}/szt.
                  </p>
                  <button
                    type="button"
                    onClick={() => notify(cancelB2BContract(save, c.id))}
                    className="rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 px-3 py-1 text-[11px] font-bold hover:bg-rose-500/10 cursor-pointer"
                  >
                    Zerwij umowę (kara ~{formatPLN(c.breachCancellationFee * 0.6)})
                  </button>
                </div>
              ))}
            </div>
          )}

          <h2 className="text-base font-extrabold text-slate-900 dark:text-white pt-2">
            Dostępne oferty przetargowe
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {offeredContracts.map((c) => {
              const meetsRep = mfg.reputation >= c.minReputationRequired;
              return (
                <div key={c.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2 text-xs shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                      {c.emoji} {c.clientName}
                    </span>
                    <span className="font-mono text-slate-500">{c.daysTotal} dni</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">
                    Wolumen: <strong>{c.dailyRequiredUnits} szt./dzień</strong> · Cena ×{c.priceMultiplier} · Min. jakość {c.minQualityRequired}% · Min. reputacja {c.minReputationRequired}%
                  </p>
                  <p className="text-[11px] text-rose-500/90">
                    Kara za opóźnienie: {formatPLN(c.penaltyPerMissedUnit)}/szt. · Zerwanie: {formatPLN(c.breachCancellationFee)}
                  </p>
                  <button
                    type="button"
                    disabled={!meetsRep}
                    onClick={() => notify(signB2BContract(save, c.id))}
                    className={`w-full rounded-xl py-2 text-xs font-bold transition ${
                      meetsRep
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {meetsRep ? 'Podpisz kontrakt B2B' : `Wymaga min. ${c.minReputationRequired}% reputacji`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: QUALITY & UPGRADES */}
      {activeTab === 'quality' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(
              [
                { kind: 'line' as const, title: 'Linia produkcyjna', lvl: mfg.lineLevel, desc: 'Wyższa moc dzienna i niższy koszt jednostkowy.' },
                { kind: 'warehouse' as const, title: 'Magazyn i chłodnie', lvl: mfg.warehouseLevel, desc: 'Większa pojemność na wyroby gotowe.' },
                { kind: 'qc_lab' as const, title: 'Laboratorium QC', lvl: mfg.qcLabLevel, desc: 'Niższy odsetek braków i wyższa jakość.' },
              ] as const
            ).map((u) => {
              const cost = getFacilityUpgradeCost(u.kind, u.lvl);
              const max = u.lvl >= 5;
              return (
                <div key={u.kind} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-sky-500" />
                      {u.title}
                    </span>
                    <span className="font-mono text-xs font-black text-sky-600 dark:text-sky-400">
                      Poz. {u.lvl}/5
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{u.desc}</p>
                  <button
                    type="button"
                    disabled={max}
                    onClick={() => notify(upgradeFacility(save, u.kind))}
                    className={`w-full rounded-xl py-2 text-xs font-bold transition ${
                      max
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 cursor-default'
                        : 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                    }`}
                  >
                    {max ? 'Maksymalny poziom ✓' : `Rozbuduj (${formatPLN(cost)})`}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 shadow-sm">
              <h3 className="font-extrabold text-sm flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-emerald-500" />
                Certyfikaty jakości i bezpieczeństwa
              </h3>
              <div className="space-y-2">
                {MANUFACTURING_CERTS.map((cert) => {
                  const owned = mfg.ownedCerts.includes(cert.id);
                  const cost = Math.round(cert.cost * certDiscount);
                  return (
                    <div key={cert.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white">{cert.code} — {cert.name}</p>
                        <p className="text-[11px] text-slate-500">{cert.summary}</p>
                      </div>
                      <button
                        type="button"
                        disabled={owned}
                        onClick={() => notify(buyCertification(save, cert.id))}
                        className={`shrink-0 rounded-lg px-3 py-1.5 font-bold text-xs ${
                          owned
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                        }`}
                      >
                        {owned ? 'Posiadany' : formatPLN(cost)}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 shadow-sm">
                <h3 className="font-extrabold text-sm flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-amber-500" />
                  Audyt jakości i higieny
                </h3>
                <p className="text-xs text-slate-500">
                  Zewnętrzny audyt poprawia normy (+16%) oraz jakość produkcji (+7%), chroniąc przed kontrolą{' '}
                  {sector.regulatoryAuthorityName}.
                </p>
                <button
                  type="button"
                  onClick={() => notify(performQualityAudit(save))}
                  className="w-full rounded-xl bg-amber-600 hover:bg-amber-500 text-white py-2.5 text-xs font-black cursor-pointer"
                >
                  Zleć audyt zewnętrzny (-9 500 zł)
                </button>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 shadow-sm">
                <h3 className="font-extrabold text-sm">Budżet marketingowy</h3>
                <p className="text-xs text-slate-500">
                  Obecnie: <strong className="font-mono">{formatPLN(mfg.marketingBudgetMonthly)} / mies.</strong>
                </p>
                <input
                  type="range"
                  min={0}
                  max={120000}
                  step={3000}
                  value={mfg.marketingBudgetMonthly}
                  onChange={(e) => notify(setMarketingBudget(save, Number(e.target.value)))}
                  className="w-full accent-sky-600"
                />
              </div>

              <div className="rounded-2xl border border-sky-500/35 bg-white dark:bg-slate-900 p-5 space-y-2.5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sm flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-sky-500" />
                    Usługi zewnętrzne (Księgowa, Sprzątanie, BHP, BDO)
                  </h3>
                  <span className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400">
                    {hiredServices.length}/4 aktywne
                  </span>
                </div>
                <div className="space-y-1.5">
                  {BUSINESS_SERVICE_CATALOG.map((svc) => {
                    const active = hiredServices.includes(svc.id);
                    const cost = computeMfgServiceMonthlyCost(svc.id, mfg.lineLevel);
                    return (
                      <div
                        key={svc.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {svc.emoji} {svc.shortName}
                          </div>
                          <div className="text-[10.5px] text-slate-500">{svc.perks[0]}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => notify(toggleManufacturingService(save, svc.id))}
                          className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                            active
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                              : 'bg-sky-600 hover:bg-sky-500 text-white'
                          }`}
                        >
                          {active ? 'Aktywna ✓' : formatPLN(cost)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: FINANCE */}
      {activeTab === 'finance' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-sm">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Przelewy kapitałowe & Dywidenda
              </h2>
              <div className="text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Konto prywatne:</span>
                  <strong className="font-mono">{formatPLN(save.bankBalance)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Konto firmy:</span>
                  <strong className="font-mono">{formatPLN(mfg.companyBalance)}</strong>
                </div>
              </div>
              <input
                type="number"
                step={10000}
                value={transferAmt}
                onChange={(e) => setTransferAmt(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 font-mono font-bold text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => notify(transferCompanyFunds(save, 'to_company', transferAmt))}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white py-2.5 text-xs font-bold cursor-pointer"
                >
                  <ArrowDownToLine className="w-3.5 h-3.5" />
                  Dokapitalizuj
                </button>
                <button
                  type="button"
                  onClick={() => notify(transferCompanyFunds(save, 'to_personal_dividend', transferAmt))}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 text-xs font-bold cursor-pointer"
                >
                  <ArrowUpFromLine className="w-3.5 h-3.5" />
                  Dywidenda (-19%)
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                Łącznie wypłacono dywidend netto: {formatPLN(mfg.totalDividendsPaidAllTime)}. Podatek od dywidendy w{' '}
                {legal.shortName}: 19%.
              </p>
            </div>

            <div className="rounded-2xl border border-rose-500/35 bg-rose-500/5 p-4 space-y-2">
              <h3 className="text-xs font-black uppercase text-rose-600 dark:text-rose-400">
                Strefa zamknięcia firmy
              </h3>
              {!confirmLiquidate ? (
                <button
                  type="button"
                  onClick={() => setConfirmLiquidate(true)}
                  className="rounded-lg border border-rose-500/50 text-rose-600 dark:text-rose-400 px-3 py-1.5 text-xs font-bold hover:bg-rose-500/10 cursor-pointer"
                >
                  Zlikwiduj firmę i sprzedaj majątek
                </button>
              ) : (
                <div className="space-y-2 text-xs">
                  <p className="text-rose-700 dark:text-rose-200 font-semibold">
                    Czy na pewno chcesz zamknąć „{mfg.companyName}”? Odzyskasz gotówkę + ~42% wartości linii i 70% kaucji.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        notify(liquidateCompany(save));
                        setConfirmLiquidate(false);
                      }}
                      className="rounded-lg bg-rose-600 hover:bg-rose-500 text-white px-3 py-1.5 font-bold cursor-pointer"
                    >
                      Potwierdzam likwidację
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmLiquidate(false)}
                      className="rounded-lg bg-slate-200 dark:bg-slate-800 px-3 py-1.5 font-bold cursor-pointer"
                    >
                      Anuluj
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              Księga rachunkowa firmy (ostatnie operacje)
            </h2>
            <AnimatedTransactionList className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
              {(mfg.ledger || []).map((entry, idx) => (
                <AnimatedTransactionRow
                  key={entry.id}
                  amount={entry.amount}
                  index={idx}
                  className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 px-3 py-2 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">{entry.title}</p>
                    <p className="text-[10px] font-mono text-slate-500">{entry.date}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className={`font-mono font-black ${entry.amount >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                      {entry.amount >= 0 ? '+' : ''}
                      {formatPLN(entry.amount)}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      saldo: {formatPLN(entry.balanceAfter)}
                    </div>
                  </div>
                </AnimatedTransactionRow>
              ))}
              {(mfg.ledger || []).length === 0 && (
                <div className="text-xs text-slate-500 flex items-center gap-2 py-4">
                  <TrendingDown className="w-4 h-4" /> Brak zapisów w księdze.
                </div>
              )}
            </AnimatedTransactionList>
          </div>
        </div>
      )}
    </div>
  );
};
