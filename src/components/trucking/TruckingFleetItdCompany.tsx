import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Building2,
  Camera,
  CheckCircle2,
  FileSearch,
  FileText,
  Fuel,
  Globe2,
  MapPin,
  Palette,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Truck,
  UserCheck,
  UserPlus,
  Wrench,
  XCircle,
} from 'lucide-react';
import { formatGameTime, formatPLN } from '../../game/catalog';
import {
  selectActiveVehicle,
  toggleTractorTrailerCoupling,
} from '../../game/engine';
import { getTruckLiveStatusLabel } from '../../game/companyLiveTrucks';
import {
  COMPANY_BASE_TIERS,
  COMPANY_BONUS_POLICIES,
  COMPANY_FOUNDING_COST,
  COMPANY_MIN_KM,
  COMPANY_MIN_ORDERS,
  DIESEL_PRICE_PER_LITER,
  getOnTimeStreakTier,
  getTruckSpecById,
  TRAILER_SPECS,
  TRUCK_DEALERSHIP_CATALOG,
} from '../../game/truckingCatalog';
import {
  acceptCompanyOrderForPlayer,
  assignAiDriverToTruck,
  assignTrailerToTruck,
  buyCompanyTrailer,
  buyOrLeaseTruck,
  buyUsedCatCTruck,
  buyUsedTractor,
  calculateCompanyTruckRentalQuote,
  calculateOwnedTruckRepairCost,
  calculateOwnedTruckResaleValue,
  calculateTrailerRepairCost,
  calculateTruckCreditQuote,
  calculateTruckLeasingQuote,
  calculateTruckTireReplacementCost,
  canFoundTransportCompany,
  dispatchCompanyOrderToDriver,
  fireAiDriver,
  foundTransportCompany,
  getTruckingState,
  hasPlayerCatCLicense,
  hireAiDriver,
  inspectUsedCatCTruck,
  inspectUsedTractor,
  markAllSettlementReportsRead,
  payoffTruckFinancing,
  payUnpaidTruckingFine,
  promoteAiDriver,
  refuelOwnedTruck,
  refreshCompanyFreightBoard,
  refreshUsedCatCTruckMarket,
  refreshUsedTractorMarket,
  rentCompanyTruck,
  replaceTruckTires,
  resolveRoadsideInspection,
  sellCompanyTrailer,
  sellOwnedTruck,
  serviceCompanyTrailer,
  serviceOwnedTruck,
  setActivePlayerTruck,
  setCompanyBonusPolicyTier,
  signCompanyContract,
  triggerManualRoadsideInspection,
  updateAiDriverSalary,
  updateCompanyTruckStyle,
  upgradeCompanyBase,
} from '../../game/truckingEngine';
import { CompanyBonusPolicyTier, TrailerTypeId, TruckBrand, TruckingSubTab } from '../../game/truckingTypes';
import { SaveGame } from '../../game/types';
import { FleetFuelAndOcStatusCard } from '../FleetFuelAndOcStatusCard';

const FLEET_COLOR_SWATCHES = [
  '#2563eb',
  '#0f172a',
  '#dc2626',
  '#059669',
  '#d97706',
  '#7c3aed',
  '#f8fafc',
];

interface FullTabProps {
  save: SaveGame;
  payMethod: 'bank' | 'cash';
  onUpdateSave: (next: SaveGame) => void;
  onNotify: (type: 'ok' | 'err', text: string) => void;
  onSwitchSubTab: (tab: TruckingSubTab) => void;
}

const BRAND_FILTERS: Array<TruckBrand | 'Wszystkie'> = [
  'Wszystkie',
  'Scania',
  'Mercedes-Benz',
  'DAF',
  'Iveco',
  'Volvo',
  'MAN',
  'Renault Trucks',
];

function getBrandLabel(brand: TruckBrand | 'Wszystkie'): string {
  if (brand === 'Iveco') return 'IVECO';
  return brand;
}

const COMPANY_CONTRACTS = [
  {
    id: 'cnt_retail_7',
    title: 'Obsługa sieci marketów (Polska Centralna i Północna)',
    dailyBonus: 1850,
    days: 7,
    minDrivers: 1,
    description: 'Stały codzienny dodatek kontraktowy za terminową dystrybucję dla sieci handlowej.',
  },
  {
    id: 'cnt_eu_14',
    title: 'Korytarz Ekspresowy Polska – Niemcy – Holandia',
    dailyBonus: 3600,
    days: 14,
    minDrivers: 2,
    description: 'Kontrakt międzynarodowy dla flot z co najmniej 2 kierowcami na trasach UE.',
  },
  {
    id: 'cnt_adr_21',
    title: 'Kontrakt Przemysłowy EuroChem & Energetyka',
    dailyBonus: 5400,
    days: 21,
    minDrivers: 3,
    description: 'Prestiżowa umowa długoterminowa generująca wysoki przychód pasywny każdego dnia.',
  },
];

// ============================================================================
// 7. CIĘŻARÓWKI (SALON NOWYCH CIĘŻARÓWEK + GARAŻ FLOTY)
// ============================================================================
export const TruckingDealershipTab: React.FC<FullTabProps> = ({
  save,
  payMethod,
  onUpdateSave,
  onNotify,
}) => {
  const t = getTruckingState(save);
  const hasCatC = hasPlayerCatCLicense(save);
  const usedMarket = t.usedTruckMarket || [];
  const usedTractorMarket = t.usedTractorMarket || [];
  const [brandFilter, setBrandFilter] = useState<TruckBrand | 'Wszystkie' | 'CAT_C'>('Wszystkie');
  const [tractorBrandFilter, setTractorBrandFilter] = useState<TruckBrand | 'Wszystkie'>('Wszystkie');
  const [tractorBuyGross, setTractorBuyGross] = useState<boolean>(false);
  const [expandedHistoryByTruck, setExpandedHistoryByTruck] = useState<Record<string, boolean>>({});
  const [viewModeBySpec, setViewModeBySpec] = useState<Record<string, 'exterior' | 'interior'>>({});
  const [selectedVariantBySpec, setSelectedVariantBySpec] = useState<Record<string, string>>({});
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  // Financing & rental configurator state
  const [cashSource, setCashSource] = useState<'cash' | 'bank'>(payMethod);
  const [creditDownPct, setCreditDownPct] = useState<number>(20);
  const [creditMonths, setCreditMonths] = useState<24 | 36 | 48 | 60>(48);
  const [leaseInitPct, setLeaseInitPct] = useState<number>(15);
  const [leaseMonths, setLeaseMonths] = useState<24 | 36 | 48>(48);
  const [rentDays, setRentDays] = useState<number>(7);
  const [rentOtherDriver, setRentOtherDriver] = useState<boolean>(false);
  const [rentPesel, setRentPesel] = useState<string>('');
  const [rentDriverId, setRentDriverId] = useState<string>('');
  const [activeFinanceTab, setActiveFinanceTab] = useState<'buy' | 'credit' | 'lease' | 'rent'>('buy');
  const [liveryDraftByTruck, setLiveryDraftByTruck] = useState<Record<string, string>>({});

  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = save.cashBalance ?? 0;

  const visibleCatalog =
    brandFilter === 'Wszystkie'
      ? TRUCK_DEALERSHIP_CATALOG
      : brandFilter === 'CAT_C'
        ? TRUCK_DEALERSHIP_CATALOG.filter((c) => c.isSoloRigidTruck)
        : TRUCK_DEALERSHIP_CATALOG.filter((c) => c.brand === brandFilter);

  const handlePurchase = (
    specId: string,
    mode: 'buy' | 'credit' | 'lease',
    explicitMethod?: 'bank' | 'cash',
    bodyVariantId?: string
  ) => {
    const usedMethod = explicitMethod ?? (mode === 'buy' ? cashSource : payMethod);
    const options =
      mode === 'credit'
        ? { downPaymentPct: creditDownPct, termMonths: creditMonths, bodyVariantId }
        : mode === 'lease'
          ? { downPaymentPct: leaseInitPct, termMonths: leaseMonths, bodyVariantId }
          : bodyVariantId
            ? { bodyVariantId }
            : undefined;
    const res = buyOrLeaseTruck(save, specId, mode, usedMethod, options);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleRefreshUsedMarket = () => {
    onUpdateSave(refreshUsedCatCTruckMarket(save));
    onNotify('ok', 'Odświeżono oferty ciężarówek używanych kat. C w komisie.');
  };

  const handleInspectUsed = (offerId: string) => {
    const res = inspectUsedCatCTruck(save, offerId, payMethod);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleBuyUsed = (
    offerId: string,
    mode: 'buy' | 'credit' | 'lease',
    explicitMethod?: 'bank' | 'cash'
  ) => {
    const usedMethod = explicitMethod ?? (mode === 'buy' ? cashSource : payMethod);
    const options =
      mode === 'credit'
        ? { downPaymentPct: creditDownPct, termMonths: creditMonths }
        : mode === 'lease'
          ? { downPaymentPct: leaseInitPct, termMonths: leaseMonths }
          : undefined;
    const res = buyUsedCatCTruck(save, offerId, mode, usedMethod, options);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleSetActive = (uid: string) => {
    onUpdateSave(setActivePlayerTruck(save, uid));
    onNotify('ok', 'Ustawiono wybraną ciężarówkę jako główny pojazd do Twoich zleceń.');
  };

  const handleRefuel = (uid: string) => {
    const res = refuelOwnedTruck(save, uid, payMethod);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleService = (uid: string) => {
    const res = serviceOwnedTruck(save, uid, payMethod);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleReplaceTires = (uid: string) => {
    const res = replaceTruckTires(save, uid, payMethod);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleRefreshUsedTractorMarket = () => {
    onUpdateSave(refreshUsedTractorMarket(save));
    onNotify('ok', 'Wylosowano nowe egzemplarze używanych ciągników siodłowych w komisie.');
  };

  const handleInspectUsedTractor = (offerId: string) => {
    const res = inspectUsedTractor(save, offerId, payMethod);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleBuyUsedTractor = (
    offerId: string,
    mode: 'buy' | 'credit' | 'lease',
    explicitMethod?: 'bank' | 'cash'
  ) => {
    const usedMethod = explicitMethod ?? (mode === 'buy' ? cashSource : payMethod);
    const options =
      mode === 'credit'
        ? { downPaymentPct: creditDownPct, termMonths: creditMonths, useGrossPrice: tractorBuyGross }
        : mode === 'lease'
          ? { downPaymentPct: leaseInitPct, termMonths: leaseMonths, useGrossPrice: tractorBuyGross }
          : { useGrossPrice: tractorBuyGross };
    const res = buyUsedTractor(save, offerId, mode, usedMethod, options);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handlePayoff = (uid: string) => {
    const res = payoffTruckFinancing(save, uid, payMethod);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleSell = (uid: string) => {
    const res = sellOwnedTruck(save, uid);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const visibleUsedTractors =
    tractorBrandFilter === 'Wszystkie'
      ? usedTractorMarket
      : usedTractorMarket.filter((o) => o.brand === tractorBrandFilter);

  return (
    <div className="space-y-6">
      {/* Owned Fleet / Truck Garage Section */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Garaż ciężarówek — Moja flota ({t.ownedTrucks.length})
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Każda kupiona, skredytowana lub wyleasingowana ciężarówka trafia bezpośrednio do Twojego garażu. Tankuj ON ({DIESEL_PRICE_PER_LITER.toFixed(2)} zł/L) i dbaj o stan techniczny.
            </p>
          </div>
        </div>

        {t.ownedTrucks.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Nie posiadasz jeszcze żadnej własnej ciężarówki w garażu. Wybierz nowy model w salonie poniżej i kup za gotówkę, na kredyt lub w leasingu.
          </p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {t.ownedTrucks.map((tr) => {
              const isActive = t.activeTruckUid === tr.uid;
              const spec = getTruckSpecById(tr.specId);
              const assignedAi = tr.assignedDriverId
                ? t.company.drivers.find((d) => d.id === tr.assignedDriverId)
                : null;
              const assignedTrailer = tr.assignedTrailerUid
                ? t.company.trailers.find((tl) => tl.uid === tr.assignedTrailerUid)
                : null;
              const liveDispatch = (t.company.activeDispatches || []).find((ad) => ad.truckUid === tr.uid);
              const livePos = t.liveTruckPositions?.[tr.uid];
              const isDrivenInScenery = Boolean(
                t.livePlayerScenery?.truckUid === tr.uid &&
                  (t.livePlayerScenery.mode === 'manual_drive' || t.livePlayerScenery.mode === 'auto_drive')
              );
              const isSelectedInScenery = Boolean(
                save.selectedCarId &&
                  (save.selectedCarId === tr.linkedOwnedCarId || save.selectedCarId === `truck_key_${tr.uid}`)
              );
              const garageImgKey = `garage_${tr.uid}`;
              const repairEstimate = calculateOwnedTruckRepairCost(save, tr);
              const tireReplaceEstimate = calculateTruckTireReplacementCost(tr);
              const resaleEstimate = calculateOwnedTruckResaleValue(tr);
              const historyOpen = Boolean(expandedHistoryByTruck[tr.uid]);
              const liveStatus = liveDispatch
                ? liveDispatch.phase === 'loading'
                  ? 'zaladunek'
                  : liveDispatch.phase === 'unloading'
                    ? 'rozladunek'
                    : liveDispatch.phase === 'breakdown'
                      ? 'awaria'
                      : liveDispatch.phase === 'returning'
                        ? 'powrot_do_bazy'
                        : 'w_trasie'
                : (livePos?.liveStatus ?? tr.liveStatus ?? 'postoj');
              const liveLocationText =
                livePos?.locationLabel || tr.currentLocationLabel || 'Baza Żerań-CARGO (ul. Przemysłowa)';
              const liveSpeedText =
                (livePos?.speedKmh ?? 0) > 1 ? ` · ${Math.round(livePos?.speedKmh ?? 0)} km/h` : '';
              const liveBadgeText = getTruckLiveStatusLabel(liveStatus);
              const statusLabel =
                tr.purchaseType === 'rented'
                  ? `Wynajem do ${tr.rentalMeta?.endDate || '-'}`
                  : tr.purchaseType === 'leased'
                    ? `Leasing (${tr.leaseMonthsRemaining} rat · ${formatPLN(tr.leaseMonthlyPayment)}/m.)`
                    : tr.purchaseType === 'credit'
                      ? `Kredyt (${tr.creditMonthsRemaining ?? 0}/${tr.creditTotalMonths ?? 48} rat · ${formatPLN(tr.creditMonthlyPayment ?? 0)}/m.)`
                      : 'Własność';
              const liveryDraft = liveryDraftByTruck[tr.uid] ?? tr.companyLiveryLabel ?? t.company.name ?? '';

              return (
                <div
                  key={tr.uid}
                  className={`rounded-xl border p-4 space-y-3 ${
                    isActive
                      ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-24 h-16 rounded-lg overflow-hidden bg-white dark:bg-slate-900 shrink-0 border border-slate-200 dark:border-slate-700">
                      {!imgErrors[garageImgKey] ? (
                        <img
                          src={tr.exteriorImage || spec.exteriorImage}
                          alt={`${getBrandLabel(tr.brand)} ${tr.model}`}
                          referrerPolicy="no-referrer"
                          onError={() => setImgErrors((prev) => ({ ...prev, [garageImgKey]: true }))}
                          className={`w-full h-full ${tr.isTractorUnit || tr.isUsedPurchase ? 'object-contain p-0.5' : 'object-cover'}`}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <Truck className="w-6 h-6" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 font-mono">
                            {tr.plate} · {tr.year} · {statusLabel}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                              {getBrandLabel(tr.brand)} {tr.model}
                            </h3>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                tr.isSoloRigidTruck
                                  ? 'bg-blue-600/15 text-blue-700 dark:text-blue-300'
                                  : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {tr.isSoloRigidTruck ? 'Kat. C · Bez naczepy' : 'Kat. C+E · Ciągnik'}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                liveStatus === 'awaria'
                                  ? 'bg-rose-600 text-white'
                                  : liveStatus === 'w_trasie'
                                    ? 'bg-emerald-600 text-white'
                                    : liveStatus === 'zaladunek' || liveStatus === 'rozladunek'
                                      ? 'bg-amber-500 text-slate-950'
                                      : liveStatus === 'powrot_do_bazy'
                                        ? 'bg-sky-600 text-white'
                                        : 'bg-slate-600/20 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {liveBadgeText}{liveSpeedText}
                            </span>
                            {isDrivenInScenery ? (
                              <span className="rounded px-1.5 py-0.5 text-[10px] font-bold bg-indigo-600 text-white">
                                Prowadzisz w scenerii
                              </span>
                            ) : isSelectedInScenery ? (
                              <span className="rounded px-1.5 py-0.5 text-[10px] font-bold bg-blue-600/15 text-blue-700 dark:text-blue-300">
                                Wybrany w scenerii
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <span className="text-xs font-bold font-mono tabular-nums text-slate-700 dark:text-slate-300 shrink-0 text-right">
                          {isDrivenInScenery ? 'Za kierownicą' : isActive ? 'Aktywny' : assignedAi ? `Kierowca: ${assignedAi.fullName}` : 'W bazie'}
                          <span className="block text-[10px] font-sans font-normal text-slate-500 dark:text-slate-400">
                            {liveLocationText}
                          </span>
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                        {tr.horsepower ?? spec.horsepower} KM
                        {tr.torqueNm ? ` · ${tr.torqueNm} Nm` : ''}
                        {' · '}{(tr.displacementL ?? spec.displacementL).toFixed(1)} L
                        {tr.euroNorm ? ` · ${tr.euroNorm}` : ''}
                        {' · '}{tr.gearbox ?? spec.gearbox}
                        {' · '}{tr.axleConfig ?? spec.axleConfig}
                        {tr.fuelConsumptionLPer100Km ? ` · ${tr.fuelConsumptionLPer100Km} L/100 km` : ''}
                        {tr.curbWeightKg ? ` · Masa ${(tr.curbWeightKg / 1000).toFixed(2).replace('.', ',')} t` : ''}
                      </p>
                    </div>
                  </div>

                  {tr.purchaseType === 'rented' && tr.rentalMeta && (
                    <div
                      className={`rounded-lg border px-3 py-2 text-[11px] space-y-1 ${
                        tr.rentalMeta.criminalCaseFiled
                          ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                          : tr.rentalMeta.otherDriverDeclared
                            ? 'border-sky-300 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/30 text-sky-900 dark:text-sky-200'
                            : 'border-amber-400 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                        <span>
                          {tr.rentalMeta.otherDriverDeclared
                            ? `✓ Zgłoszono innego kierowcę (+50% · PESEL: ${tr.rentalMeta.employeePesel || '-'})`
                            : '⚠️ Wynajem bez zgłoszenia innego kierowcy — kolizja pracownika grozi sprawą karną!'}
                        </span>
                        <span className="font-mono">
                          Otarcia: {tr.rentalMeta.scuffIncidents ?? 0} · Awarie: {tr.rentalMeta.breakdownCount ?? 0}
                        </span>
                      </div>
                      {tr.rentalMeta.criminalCaseFiled && (
                        <p className="font-bold text-rose-700 dark:text-rose-300">
                          ⚖️ Wszczęto sprawę karną ({tr.rentalMeta.criminalCaseNumber}) — sprawdź aplikację mSĄD!
                        </p>
                      )}
                    </div>
                  )}

                  {!tr.isSoloRigidTruck && t.company.trailers.length > 0 && (
                    <div className="rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/60 px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2">
                      <span className="text-slate-700 dark:text-slate-300">
                        Naczepa:{' '}
                        <strong>
                          {assignedTrailer ? `${assignedTrailer.name} (${assignedTrailer.plate || ''})` : 'Brak przypisanej'}
                        </strong>
                      </span>
                      <select
                        value={tr.assignedTrailerUid || ''}
                        onChange={(e) => {
                          const newTrailerUid = e.target.value;
                          if (newTrailerUid) {
                            const res = assignTrailerToTruck(save, newTrailerUid, tr.uid);
                            onUpdateSave(res.nextState);
                            onNotify(res.ok ? 'ok' : 'err', res.message);
                          } else if (tr.assignedTrailerUid) {
                            const res = assignTrailerToTruck(save, tr.assignedTrailerUid, null);
                            onUpdateSave(res.nextState);
                            onNotify(res.ok ? 'ok' : 'err', res.message);
                          }
                        }}
                        className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-[11px]"
                      >
                        <option value="">Brak naczepy</option>
                        {t.company.trailers.map((tl) => (
                          <option
                            key={tl.uid}
                            value={tl.uid}
                            disabled={Boolean(tl.assignedTruckUid && tl.assignedTruckUid !== tr.uid)}
                          >
                            {tl.name} ({Math.round(tl.conditionPct)}%)
                            {tl.assignedTruckUid && tl.assignedTruckUid !== tr.uid ? ' [zajęta]' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {tr.isSoloRigidTruck && (
                    <div className="rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/60 px-3 py-2 text-[11px] text-slate-700 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
                      <span>
                        Zabudowa: <strong>{tr.bodyTypeLabel || 'Kontener'}</strong>
                        {tr.wheelbaseLabel ? ` · Oś: ${tr.wheelbaseLabel}` : ''}
                      </span>
                      {tr.cargoLengthM && tr.cargoWidthM && tr.cargoHeightM && tr.cargoVolumeM3 && (
                        <span className="font-mono tabular-nums">
                          {tr.cargoLengthM.toFixed(2).replace('.', ',')}×{tr.cargoWidthM.toFixed(2).replace('.', ',')}×{tr.cargoHeightM.toFixed(2).replace('.', ',')} m ({tr.cargoVolumeM3.toFixed(1).replace('.', ',')} m³)
                          {tr.payloadKg ? ` · Ład. ${tr.payloadKg.toLocaleString('pl-PL')} kg` : ''}
                        </span>
                      )}
                    </div>
                  )}

                  {tr.isSoloRigidTruck && !hasCatC && (
                    <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      ⚠️ Wymagane prawo jazdy kat. C do jazdy (zdobądź w zakładce Kursy lub w MORD).
                    </p>
                  )}

                  <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                    <div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-sans">Przebieg</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {Math.round(tr.mileageKm).toLocaleString('pl-PL')} km
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-sans">Stan techniczny</span>
                      <span className={`font-bold ${tr.conditionPct < 60 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                        {Math.round(tr.conditionPct)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-sans">Paliwo ON</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {Math.round(tr.fuelLiters)} / {tr.fuelTankLiters} L
                      </span>
                    </div>
                  </div>

                  {/* Detailed Wear Metrics & Inline Driver Assignment */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-lg border border-slate-200/70 dark:border-slate-700/70 bg-white/80 dark:bg-slate-900/60 p-2.5 text-[10px]">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">Zużycie silnika</span>
                      <span className={`font-mono font-bold ${(tr.engineWearPct ?? 0) > 45 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-800 dark:text-slate-200'}`}>
                        {Math.round(tr.engineWearPct ?? 0)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">Sprzęgło / skrzynia</span>
                      <span className={`font-mono font-bold ${(tr.clutchGearboxWearPct ?? 0) > 45 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-800 dark:text-slate-200'}`}>
                        {Math.round(tr.clutchGearboxWearPct ?? 0)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">Stan opon</span>
                      <span className={`font-mono font-bold ${(tr.tireConditionPct ?? 100) < 45 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                        {Math.round(tr.tireConditionPct ?? 100)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">Zawieszenie</span>
                      <span className={`font-mono font-bold ${(tr.suspensionConditionPct ?? 100) < 55 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                        {Math.round(tr.suspensionConditionPct ?? 100)}%
                      </span>
                    </div>
                  </div>

                  {t.company.founded && t.company.drivers.length > 0 && (
                    <div className="rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/60 px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                        <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                        Kierowca pojazdu: <strong>{assignedAi ? assignedAi.fullName : 'Brak (pojazd własny / wolny)'}</strong>
                      </span>
                      <select
                        value={tr.assignedDriverId || ''}
                        onChange={(e) => {
                          const driverId = e.target.value;
                          if (driverId) {
                            const res = assignAiDriverToTruck(save, driverId, tr.uid);
                            onUpdateSave(res.nextState);
                            onNotify(res.ok ? 'ok' : 'err', res.message);
                          } else if (tr.assignedDriverId) {
                            const res = assignAiDriverToTruck(save, tr.assignedDriverId, null);
                            onUpdateSave(res.nextState);
                            onNotify(res.ok ? 'ok' : 'err', res.message);
                          }
                        }}
                        className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-[11px]"
                      >
                        <option value="">Brak (Ty / wolny)</option>
                        {t.company.drivers.map((d) => (
                          <option
                            key={d.id}
                            value={d.id}
                            disabled={Boolean(d.assignedTruckUid && d.assignedTruckUid !== tr.uid)}
                          >
                            {d.fullName} {d.hasCatCE ? '(C+E)' : '(C)'}
                            {d.assignedTruckUid && d.assignedTruckUid !== tr.uid ? ' [inne auto]' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {((tr.serviceHistory && tr.serviceHistory.length > 0) || (tr.minorFaults && tr.minorFaults.length > 0)) && (
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedHistoryByTruck((prev) => ({ ...prev, [tr.uid]: !prev[tr.uid] }))
                        }
                        className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        {historyOpen ? 'Ukryj historię serwisową i usterki' : `Pokaż historię serwisową (${tr.serviceHistory?.length ?? 0}) i usterki (${tr.minorFaults?.length ?? 0})`}
                      </button>
                      {historyOpen && (
                        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-[10px] space-y-1.5">
                          {tr.minorFaults && tr.minorFaults.length > 0 && (
                            <div>
                              <p className="font-bold text-rose-600 dark:text-rose-400">Aktywne drobne usterki:</p>
                              <ul className="list-disc pl-4 text-slate-700 dark:text-slate-300 space-y-0.5">
                                {tr.minorFaults.map((f, i) => <li key={i}>{f}</li>)}
                              </ul>
                            </div>
                          )}
                          {tr.serviceHistory && tr.serviceHistory.length > 0 && (
                            <div>
                              <p className="font-bold text-slate-700 dark:text-slate-300">Historia serwisowa:</p>
                              <ul className="list-disc pl-4 text-slate-600 dark:text-slate-400 space-y-0.5">
                                {tr.serviceHistory.map((h, i) => <li key={i}>{h}</li>)}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Truck Paint & Company Livery */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <Palette className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <div className="flex items-center gap-1">
                      {FLEET_COLOR_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          title={`Kolor ${hex}`}
                          onClick={() => {
                            onUpdateSave(updateCompanyTruckStyle(save, tr.uid, hex, liveryDraft));
                            onNotify('ok', `Zmieniono barwy pojazdu ${tr.plate} w bazie i w świecie gry.`);
                          }}
                          className={`w-4 h-4 rounded-full border cursor-pointer ${
                            (tr.paintHex || '').toLowerCase() === hex.toLowerCase()
                              ? 'ring-2 ring-blue-500 border-white'
                              : 'border-slate-400'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <input
                      type="text"
                      maxLength={22}
                      value={liveryDraft}
                      onChange={(e) => setLiveryDraftByTruck((p) => ({ ...p, [tr.uid]: e.target.value }))}
                      placeholder="Napis firmowy na kabinie"
                      className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-0.5 text-[11px] w-36"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateSave(
                          updateCompanyTruckStyle(save, tr.uid, tr.paintHex || '#2563eb', liveryDraft)
                        );
                        onNotify('ok', `Zapisano malowanie firmowe dla ${tr.plate}.`);
                      }}
                      className="rounded border border-slate-300 dark:border-slate-700 px-2 py-0.5 text-[10px] font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Zapisz napis
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    <span>
                      {tr.purchaseType === 'rented' ? 'Pojazd wynajęty' : 'Wartość odkupu:'}{' '}
                      {tr.purchaseType !== 'rented' && (
                        <strong className="text-emerald-700 dark:text-emerald-400">
                          {formatPLN(resaleEstimate.netResale)}
                        </strong>
                      )}
                    </span>
                    <span>
                      Szac. koszt serwisu: <strong>{repairEstimate > 0 ? formatPLN(repairEstimate) : 'Sprawny (0 zł)'}</strong>
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/60">
                    {!isActive && !assignedAi && (
                      <button
                        type="button"
                        onClick={() => handleSetActive(tr.uid)}
                        className="min-h-[40px] rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                      >
                        Ustaw jako aktywny
                      </button>
                    )}
                    {!assignedAi && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = selectActiveVehicle(save, `truck_key_${tr.uid}`);
                          onUpdateSave(next);
                          onNotify(
                            'ok',
                            `🚛 Wybrano ${getBrandLabel(tr.brand)} ${tr.model} do jazdy w scenerii — wyjdź na mapę i kliknij „Wsiądź i jedź”.`
                          );
                        }}
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        Jedź po scenerii
                      </button>
                    )}
                    {!tr.isSoloRigidTruck && !assignedAi && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = toggleTractorTrailerCoupling(save, `truck_key_${tr.uid}`);
                          onUpdateSave(res.nextState);
                          onNotify(res.error ? 'err' : 'ok', res.error || res.message);
                        }}
                        className="min-h-[40px] rounded-lg border border-sky-400/70 dark:border-sky-700 bg-sky-50/70 dark:bg-sky-950/40 px-3 py-1.5 text-xs font-semibold text-sky-800 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-900/50 cursor-pointer"
                      >
                        {tr.hasTrailer ? '🔓 Odepnij naczepę (solo C)' : '🔗 Podepnij naczepę (C+E)'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRefuel(tr.uid)}
                      className="min-h-[40px] inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Fuel className="w-3.5 h-3.5 text-amber-500" />
                      Zatankuj ON
                    </button>
                    <button
                      type="button"
                      onClick={() => handleService(tr.uid)}
                      className="min-h-[40px] inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5 text-sky-500" />
                      Serwis ASO {repairEstimate > 0 ? `(${formatPLN(repairEstimate)})` : ''}
                    </button>
                    {tireReplaceEstimate > 0 && (
                      <button
                        type="button"
                        onClick={() => handleReplaceTires(tr.uid)}
                        className="min-h-[40px] inline-flex items-center gap-1 rounded-lg border border-amber-400/80 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/30 px-3 py-1.5 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 cursor-pointer"
                      >
                        Wymień opony ({formatPLN(tireReplaceEstimate)})
                      </button>
                    )}
                    {(tr.purchaseType === 'credit' || tr.purchaseType === 'leased') && (
                      <button
                        type="button"
                        onClick={() => handlePayoff(tr.uid)}
                        className="min-h-[40px] rounded-lg border border-emerald-400 dark:border-emerald-700 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                      >
                        {tr.purchaseType === 'credit' ? 'Spłać kredyt' : 'Wykup leasing'}
                      </button>
                    )}
                    {tr.purchaseType !== 'rented' && (
                      <button
                        type="button"
                        onClick={() => handleSell(tr.uid)}
                        className="min-h-[40px] rounded-lg border border-rose-300 dark:border-rose-800 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer ml-auto"
                      >
                        {tr.purchaseType === 'leased' ? 'Zdaj leasing' : `Sprzedaj (${formatPLN(resaleEstimate.netResale)})`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Komis Używanych Ciągników Siodłowych (10 modeli · Kat. C+E · 4x2) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Komis używanych ciągników siodłowych ({usedTractorMarket.length})
              </h2>
              <span className="rounded bg-indigo-600/15 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 text-[10px] font-bold">
                Kat. C+E · Napęd 4x2 · Bez naczepy
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              10 modeli europejskich ciągników siodłowych z rynku wtórnego (300 000 – 1 500 000 km). Każde ogłoszenie ma własną cenę netto/brutto, zużycie podzespołów, historię serwisową i możliwość zakupu za gotówkę, na kredyt lub w leasingu.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setTractorBuyGross(false)}
                className={`rounded-md px-2.5 py-1 cursor-pointer transition ${
                  !tractorBuyGross ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Netto (B2B)
              </button>
              <button
                type="button"
                onClick={() => setTractorBuyGross(true)}
                className={`rounded-md px-2.5 py-1 cursor-pointer transition ${
                  tractorBuyGross ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Brutto (+23%)
              </button>
            </div>
            <button
              type="button"
              onClick={handleRefreshUsedTractorMarket}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Losuj nowe egzemplarze
            </button>
          </div>
        </div>

        {/* Tractor Brand Filters + Quick Financing Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {BRAND_FILTERS.map((b) => {
              const count =
                b === 'Wszystkie'
                  ? usedTractorMarket.length
                  : usedTractorMarket.filter((o) => o.brand === b).length;
              return (
                <button
                  key={`tr_filter_${b}`}
                  type="button"
                  onClick={() => setTractorBrandFilter(b)}
                  className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    tractorBrandFilter === b
                      ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {getBrandLabel(b)} ({count})
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
            <label className="inline-flex items-center gap-1">
              <span>Wkład kredyt:</span>
              <select
                value={creditDownPct}
                onChange={(e) => setCreditDownPct(Number(e.target.value))}
                className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 text-[11px]"
              >
                <option value={10}>10%</option>
                <option value={20}>20%</option>
                <option value={30}>30%</option>
              </select>
            </label>
            <label className="inline-flex items-center gap-1">
              <span>Okres kredyt:</span>
              <select
                value={creditMonths}
                onChange={(e) => setCreditMonths(Number(e.target.value) as 24 | 36 | 48 | 60)}
                className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 text-[11px]"
              >
                <option value={24}>24 m.</option>
                <option value={36}>36 m.</option>
                <option value={48}>48 m.</option>
                <option value={60}>60 m.</option>
              </select>
            </label>
            <label className="inline-flex items-center gap-1">
              <span>Leasing:</span>
              <select
                value={leaseMonths}
                onChange={(e) => setLeaseMonths(Number(e.target.value) as 24 | 36 | 48)}
                className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 text-[11px]"
              >
                <option value={24}>24 m.</option>
                <option value={36}>36 m.</option>
                <option value={48}>48 m.</option>
              </select>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleUsedTractors.map((offer) => {
            const baseSpec = getTruckSpecById(offer.baseSpecId);
            const priceNet = offer.priceNet ?? offer.price;
            const priceGross = offer.priceGross ?? Math.round(priceNet * 1.23);
            const txPrice = tractorBuyGross ? priceGross : priceNet;
            const creditQuote = calculateTruckCreditQuote(baseSpec, creditDownPct, creditMonths, txPrice);
            const leaseQuote = calculateTruckLeasingQuote(baseSpec, leaseInitPct, leaseMonths, txPrice);
            const imgKey = `komis_tractor_${offer.id}`;
            const histOpen = Boolean(expandedHistoryByTruck[offer.id]);

            return (
              <div
                key={offer.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-48 w-full bg-white overflow-hidden border-b border-slate-200 dark:border-slate-700">
                    {!imgErrors[imgKey] ? (
                      <img
                        src={offer.exteriorImage}
                        alt={`${getBrandLabel(offer.brand)} ${offer.model}`}
                        onError={() => setImgErrors((prev) => ({ ...prev, [imgKey]: true }))}
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      <div className="h-full w-full flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                        <Truck className="w-10 h-10 mb-1.5 opacity-80" />
                        <p className="text-xs font-bold">{getBrandLabel(offer.brand)} {offer.model}</p>
                      </div>
                    )}
                    <span className="absolute top-2.5 left-2.5 rounded-md bg-slate-900/85 text-white px-2 py-0.5 text-[10px] font-bold backdrop-blur">
                      {offer.euroNorm || 'Euro 6'} · {offer.axleConfig}
                    </span>
                    <span
                      className={`absolute top-2.5 right-2.5 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        offer.trueConditionPct >= 82
                          ? 'bg-emerald-600 text-white'
                          : offer.trueConditionPct >= 66
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-rose-600 text-white'
                      }`}
                    >
                      Stan: {offer.declaredConditionLabel}
                    </span>
                  </div>

                  <div className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                          {getBrandLabel(offer.brand)} · {offer.year} · {offer.city}
                        </p>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {offer.model}
                        </h3>
                        {offer.cabType && (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            Kabina: {offer.cabType}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0 font-mono tabular-nums">
                        <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                          {formatPLN(priceNet)} <span className="text-[9px] font-sans font-semibold text-slate-500">netto</span>
                        </p>
                        <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                          {formatPLN(priceGross)} <span className="font-sans">brutto</span>
                        </p>
                      </div>
                    </div>

                    {/* Full Technical Specification Grid */}
                    <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5 rounded-lg border border-slate-200/70 dark:border-slate-700/70 bg-white dark:bg-slate-900 p-2.5 text-[10px] font-mono tabular-nums">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block font-sans">Przebieg</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100">{offer.mileageKm.toLocaleString('pl-PL')} km</span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block font-sans">Moc / Moment</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100">{offer.horsepower} KM · {offer.torqueNm ?? 2400} Nm</span>
                      </div>
                      <div className="col-span-2">
                        <span className="text-slate-500 dark:text-slate-400 block font-sans">Silnik</span>
                        <span className="font-bold font-sans text-slate-800 dark:text-slate-200">{offer.engineLabel}</span>
                      </div>
                      <div className="col-span-2">
                        <span className="text-slate-500 dark:text-slate-400 block font-sans">Skrzynia / Napęd</span>
                        <span className="font-bold font-sans text-slate-800 dark:text-slate-200">{offer.gearbox} · {offer.axleConfig}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block font-sans">Zbiorniki paliwa</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100">{offer.fuelTankLiters ?? baseSpec.fuelTankLiters} L</span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block font-sans">Spalanie śr.</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100">{offer.fuelConsumptionLPer100Km ?? baseSpec.fuelConsumptionLPer100Km} L/100 km</span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block font-sans">Masa własna</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100">{((offer.curbWeightKg ?? 8000) / 1000).toFixed(2).replace('.', ',')} t ({(offer.curbWeightKg ?? 8000).toLocaleString('pl-PL')} kg)</span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block font-sans">Norma emisji</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100">{offer.euroNorm || 'Euro 6'}</span>
                      </div>
                    </div>

                    {/* Component Wear Overview */}
                    <div className="grid grid-cols-4 gap-1.5 text-center text-[9px]">
                      <div className="rounded border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 py-1 px-1">
                        <span className="block text-slate-500 dark:text-slate-400">Silnik zuż.</span>
                        <span className={`font-mono font-bold ${(offer.engineWearPct ?? 0) > 45 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-800 dark:text-slate-200'}`}>
                          {offer.engineWearPct ?? 0}%
                        </span>
                      </div>
                      <div className="rounded border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 py-1 px-1">
                        <span className="block text-slate-500 dark:text-slate-400">Sprzęgło</span>
                        <span className={`font-mono font-bold ${(offer.clutchGearboxWearPct ?? 0) > 45 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-800 dark:text-slate-200'}`}>
                          {offer.clutchGearboxWearPct ?? 0}%
                        </span>
                      </div>
                      <div className="rounded border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 py-1 px-1">
                        <span className="block text-slate-500 dark:text-slate-400">Opony</span>
                        <span className={`font-mono font-bold ${(offer.tireConditionPct ?? 100) < 45 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                          {offer.tireConditionPct ?? 100}%
                        </span>
                      </div>
                      <div className="rounded border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 py-1 px-1">
                        <span className="block text-slate-500 dark:text-slate-400">Zawiesz.</span>
                        <span className={`font-mono font-bold ${(offer.suspensionConditionPct ?? 100) < 55 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                          {offer.suspensionConditionPct ?? 100}%
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                      {offer.highlights}
                    </p>

                    {offer.serviceHistory && offer.serviceHistory.length > 0 && (
                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedHistoryByTruck((prev) => ({ ...prev, [offer.id]: !prev[offer.id] }))
                          }
                          className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          {histOpen ? 'Ukryj historię serwisową' : `Historia serwisowa (${offer.serviceHistory.length} wpisów)`}
                        </button>
                        {histOpen && (
                          <ul className="mt-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-[10px] text-slate-600 dark:text-slate-400 space-y-0.5 list-disc pl-4">
                            {offer.serviceHistory.map((h, i) => <li key={i}>{h}</li>)}
                          </ul>
                        )}
                      </div>
                    )}

                    {!offer.inspected ? (
                      <button
                        type="button"
                        onClick={() => handleInspectUsedTractor(offer.id)}
                        className="w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/70 bg-amber-50 dark:bg-amber-950/30 px-3 py-1.5 text-[11px] font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/60 cursor-pointer"
                      >
                        <FileSearch className="w-3.5 h-3.5" />
                        Diagnostyka przed zakupem ({formatPLN(offer.inspectionFeePln)})
                      </button>
                    ) : (
                      <div className="rounded-lg border border-amber-300/70 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-2.5 text-[10px] space-y-1">
                        <div className="flex items-center justify-between font-bold text-amber-900 dark:text-amber-200">
                          <span>Raport: {offer.trueConditionPct}% ({offer.trueConditionLabel})</span>
                          <span className="font-mono">Szac. naprawa: {formatPLN(offer.estimatedRepairCost)}</span>
                        </div>
                        {offer.faults.length > 0 ? (
                          <ul className="text-slate-700 dark:text-slate-300 space-y-0.5">
                            {offer.faults.map((f, idx) => (
                              <li key={idx}>• {f}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-emerald-700 dark:text-emerald-400 font-semibold">
                            ✓ Brak wykrytych usterek — gotowy w trasę.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1 space-y-1.5">
                  <button
                    type="button"
                    onClick={() => handleBuyUsedTractor(offer.id, 'buy', cashSource)}
                    className="w-full min-h-[38px] rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3 py-1.5 text-xs font-bold hover:opacity-90 cursor-pointer font-mono tabular-nums"
                  >
                    {cashSource === 'cash' ? 'Kup za gotówkę' : 'Kup przelewem'} ({formatPLN(txPrice)} {tractorBuyGross ? 'brutto' : 'netto'})
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleBuyUsedTractor(offer.id, 'credit')}
                      className="min-h-[36px] rounded-lg border border-emerald-600/70 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-1 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 cursor-pointer font-mono tabular-nums"
                    >
                      Kredyt: {formatPLN(creditQuote.downPaymentPln)} + {formatPLN(creditQuote.monthlyInstallment)}/m.
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBuyUsedTractor(offer.id, 'lease')}
                      className="min-h-[36px] rounded-lg border border-blue-600/70 bg-blue-50 dark:bg-blue-950/30 px-2 py-1 text-[10px] font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 cursor-pointer font-mono tabular-nums"
                    >
                      Leasing: {formatPLN(leaseQuote.initialFeePln)} + {formatPLN(leaseQuote.monthlyLeasePln)}/m.
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Komis Ciężarówek Używanych — Kategoria C (Solówki bez naczepy) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Komis ciężarówek używanych — Kat. C ({usedMarket.length})
              </h2>
              <span className="rounded bg-blue-600/15 text-blue-700 dark:text-blue-300 px-2 py-0.5 text-[10px] font-bold">
                Solówki 12 t DMC · Bez naczepy
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Używane ciężarówki z rynku wtórnego (również dostępne na OLX). Przebieg i stan techniczny wpływają na cenę zakupu, koszty napraw w serwisie oraz wartość późniejszej odsprzedaży.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefreshUsedMarket}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Losuj oferty z komisu
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {usedMarket.map((offer) => {
            const baseSpec = getTruckSpecById(offer.baseSpecId);
            const creditQuote = calculateTruckCreditQuote(baseSpec, creditDownPct, creditMonths, offer.price);
            const leaseQuote = calculateTruckLeasingQuote(baseSpec, leaseInitPct, leaseMonths, offer.price);
            const imgKey = `komis_${offer.id}`;
            const bv = offer.bodyVariant;

            return (
              <div
                key={offer.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 w-full bg-slate-900 overflow-hidden">
                    {!imgErrors[imgKey] ? (
                      <img
                        src={offer.exteriorImage}
                        alt={`${getBrandLabel(offer.brand)} ${offer.model}`}
                        referrerPolicy="no-referrer"
                        onError={() => setImgErrors((prev) => ({ ...prev, [imgKey]: true }))}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex flex-col items-center justify-center text-white/80 p-4 text-center">
                        <Truck className="w-10 h-10 mb-1.5 opacity-80" />
                        <p className="text-xs font-bold">{getBrandLabel(offer.brand)} {offer.model}</p>
                      </div>
                    )}
                    <span className="absolute top-2.5 left-2.5 rounded-md bg-slate-950/80 text-white px-2 py-0.5 text-[10px] font-bold backdrop-blur">
                      Kat. C · Bez naczepy
                    </span>
                    <span className="absolute top-2.5 right-2.5 rounded-md bg-amber-500/90 text-slate-950 px-2 py-0.5 text-[10px] font-bold">
                      Stan: {offer.declaredConditionLabel}
                    </span>
                  </div>

                  <div className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                          {getBrandLabel(offer.brand)} · {offer.year} · {offer.city}
                        </p>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {offer.model}
                        </h3>
                      </div>
                      <p className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                        {formatPLN(offer.price)}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200/70 dark:border-slate-700/70 bg-white dark:bg-slate-900 p-2.5 text-[11px] font-mono tabular-nums">
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-sans">Przebieg</span>
                        <span className="font-bold">{offer.mileageKm.toLocaleString('pl-PL')} km</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-sans">Moc / Silnik</span>
                        <span className="font-bold">{offer.horsepower} KM · {offer.displacementL.toFixed(1)} l</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-sans">DMC / Napęd</span>
                        <span className="font-bold">{offer.dmcLabel} · {offer.axleConfig}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-sans">Zabudowa</span>
                        <span className="font-bold">{bv?.bodyTypeLabel || 'Kontener'}</span>
                      </div>
                      {bv && (
                        <div className="col-span-2">
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-sans">
                            Paka ({bv.wheelbaseLabel}) / Ładowność
                          </span>
                          <span className="font-bold">
                            {bv.cargoLengthM.toFixed(2).replace('.', ',')}×{bv.cargoWidthM.toFixed(2).replace('.', ',')}×{bv.cargoHeightM.toFixed(2).replace('.', ',')} m ({bv.cargoVolumeM3.toFixed(1).replace('.', ',')} m³) · {bv.payloadKg.toLocaleString('pl-PL')} kg
                          </span>
                        </div>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                      {offer.highlights}
                    </p>

                    {!offer.inspected ? (
                      <button
                        type="button"
                        onClick={() => handleInspectUsed(offer.id)}
                        className="w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/70 bg-amber-50 dark:bg-amber-950/30 px-3 py-1.5 text-[11px] font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/60 cursor-pointer"
                      >
                        <FileSearch className="w-3.5 h-3.5" />
                        Sprawdź przed zakupem ({formatPLN(offer.inspectionFeePln)})
                      </button>
                    ) : (
                      <div className="rounded-lg border border-amber-300/70 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-2.5 text-[11px] space-y-1">
                        <div className="flex items-center justify-between font-bold text-amber-900 dark:text-amber-200">
                          <span>Diagnoza: {offer.trueConditionPct}% ({offer.trueConditionLabel})</span>
                          <span className="font-mono">Serwis: {formatPLN(offer.estimatedRepairCost)}</span>
                        </div>
                        {offer.faults.length > 0 ? (
                          <ul className="text-[10px] text-slate-700 dark:text-slate-300 space-y-0.5">
                            {offer.faults.map((f, idx) => (
                              <li key={idx}>• {f}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                            ✓ Brak istotnych usterek mechanicznych.
                          </p>
                        )}
                      </div>
                    )}

                    {!hasCatC && (
                      <p className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                        ⚠️ Do jazdy wymagane prawo jazdy kat. C (zakup do garażu dozwolony).
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1 space-y-1.5">
                  <button
                    type="button"
                    onClick={() => handleBuyUsed(offer.id, 'buy', cashSource)}
                    className="w-full min-h-[38px] rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3 py-1.5 text-xs font-bold hover:opacity-90 cursor-pointer font-mono tabular-nums"
                  >
                    {cashSource === 'cash' ? 'Kup za gotówkę' : 'Kup przelewem'} ({formatPLN(offer.price)})
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleBuyUsed(offer.id, 'credit')}
                      className="min-h-[36px] rounded-lg border border-emerald-600/70 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-1 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 cursor-pointer font-mono tabular-nums"
                    >
                      Kredyt: {formatPLN(creditQuote.downPaymentPln)} + {formatPLN(creditQuote.monthlyInstallment)}/m.
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBuyUsed(offer.id, 'lease')}
                      className="min-h-[36px] rounded-lg border border-blue-600/70 bg-blue-50 dark:bg-blue-950/30 px-2 py-1 text-[10px] font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 cursor-pointer font-mono tabular-nums"
                    >
                      Leasing: {formatPLN(leaseQuote.initialFeePln)} + {formatPLN(leaseQuote.monthlyLeasePln)}/m.
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Dealership Header, Financing Configurator & Brand Filter */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Salon nowych ciężarówek ({TRUCK_DEALERSHIP_CATALOG.length} modeli)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Autoryzowana sprzedaż fabrycznie nowych ciężarówek marek Scania, Mercedes-Benz, DAF, IVECO oraz Volvo, MAN i Renault Trucks.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
            Portfel: <strong className="text-slate-900 dark:text-slate-100">{formatPLN(cashBal)}</strong> · Bank: <strong className="text-slate-900 dark:text-slate-100">{formatPLN(bankBal)}</strong>
          </span>
        </div>

        {/* Brand Filters + Category C Solo Rigid Quick Filter */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setBrandFilter('CAT_C')}
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              brandFilter === 'CAT_C'
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 hover:bg-blue-100'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            Solówki kat. C ({TRUCK_DEALERSHIP_CATALOG.filter((spec) => spec.isSoloRigidTruck).length})
          </button>
          {BRAND_FILTERS.map((b) => {
            const count =
              b === 'Wszystkie'
                ? TRUCK_DEALERSHIP_CATALOG.length
                : TRUCK_DEALERSHIP_CATALOG.filter((spec) => spec.brand === b).length;
            return (
              <button
                key={b}
                type="button"
                onClick={() => setBrandFilter(b)}
                className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  brandFilter === b
                    ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {getBrandLabel(b)} ({count})
              </button>
            );
          })}
        </div>

        {/* Financing Mode Configurator */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Warunki finansowania w salonie:
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveFinanceTab('buy')}
                className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-bold cursor-pointer transition ${
                  activeFinanceTab === 'buy'
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                Za gotówkę / Przelew
              </button>
              <button
                type="button"
                onClick={() => setActiveFinanceTab('credit')}
                className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-bold cursor-pointer transition ${
                  activeFinanceTab === 'credit'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                Na kredyt
              </button>
              <button
                type="button"
                onClick={() => setActiveFinanceTab('lease')}
                className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-bold cursor-pointer transition ${
                  activeFinanceTab === 'lease'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                W leasingu
              </button>
              <button
                type="button"
                onClick={() => setActiveFinanceTab('rent')}
                className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-bold cursor-pointer transition ${
                  activeFinanceTab === 'rent'
                    ? 'bg-amber-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                Wynajem dla firmy / kierowcy
              </button>
            </div>
          </div>

          {activeFinanceTab === 'buy' && (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="text-slate-600 dark:text-slate-400">Źródło płatności jednorazowej:</span>
              <button
                type="button"
                onClick={() => setCashSource('cash')}
                className={`min-h-[36px] rounded-lg border px-3 py-1 font-semibold cursor-pointer ${
                  cashSource === 'cash'
                    ? 'border-slate-900 dark:border-slate-100 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                Gotówka z portfela ({formatPLN(cashBal)})
              </button>
              <button
                type="button"
                onClick={() => setCashSource('bank')}
                className={`min-h-[36px] rounded-lg border px-3 py-1 font-semibold cursor-pointer ${
                  cashSource === 'bank'
                    ? 'border-slate-900 dark:border-slate-100 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                Przelew z konta ({formatPLN(bankBal)})
              </button>
            </div>
          )}

          {activeFinanceTab === 'credit' && (
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-600 dark:text-slate-400">Wkład własny:</span>
                {[10, 15, 20, 30].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setCreditDownPct(pct)}
                    className={`min-h-[34px] rounded-md border px-2.5 font-mono font-bold cursor-pointer ${
                      creditDownPct === pct
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-slate-600 dark:text-slate-400">Okres spłaty:</span>
                {([24, 36, 48, 60] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCreditMonths(m)}
                    className={`min-h-[34px] rounded-md border px-2.5 font-mono font-bold cursor-pointer ${
                      creditMonths === m
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {m} mies.
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Wymagany wiek 18+ i BIK min. 460 pkt (Twój BIK: {save.creditScore} pkt).
              </span>
            </div>
          )}

          {activeFinanceTab === 'lease' && (
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-600 dark:text-slate-400">Opłata wstępna:</span>
                {[10, 15, 20, 30].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setLeaseInitPct(pct)}
                    className={`min-h-[34px] rounded-md border px-2.5 font-mono font-bold cursor-pointer ${
                      leaseInitPct === pct
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-slate-600 dark:text-slate-400">Okres leasingu:</span>
                {([24, 36, 48] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setLeaseMonths(m)}
                    className={`min-h-[34px] rounded-md border px-2.5 font-mono font-bold cursor-pointer ${
                      leaseMonths === m
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {m} mies.
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Wykup końcowy 15% wartości pojazdu po zakończeniu umowy.
              </span>
            </div>
          )}

          {activeFinanceTab === 'rent' && (
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-slate-600 dark:text-slate-400">Okres najmu:</span>
                {[3, 7, 14, 30, 60, 90].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setRentDays(d)}
                    className={`min-h-[34px] rounded-md border px-2.5 font-mono font-bold cursor-pointer ${
                      rentDays === d
                        ? 'border-amber-600 bg-amber-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {d} dni
                  </button>
                ))}
                <input
                  type="range"
                  min={1}
                  max={90}
                  value={rentDays}
                  onChange={(e) => setRentDays(Number(e.target.value))}
                  className="w-36 accent-amber-600"
                />
              </div>

              <div className="rounded-lg border border-amber-400/70 bg-amber-50 dark:bg-amber-950/30 p-3 space-y-2">
                <label className="flex items-start gap-2 cursor-pointer font-bold text-slate-900 dark:text-slate-100">
                  <input
                    type="checkbox"
                    checked={rentOtherDriver}
                    onChange={(e) => setRentOtherDriver(e.target.checked)}
                    className="mt-0.5 accent-amber-600"
                  />
                  <span>
                    Ktoś inny będzie korzystał z ciągnika/pojazdu{' '}
                    <span className="text-amber-700 dark:text-amber-400">(dodatkowa opłata +50%)</span>
                  </span>
                </label>

                {rentOtherDriver ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        PESEL pracownika (11 cyfr)
                      </label>
                      <input
                        type="text"
                        maxLength={11}
                        value={rentPesel}
                        onChange={(e) => setRentPesel(e.target.value.replace(/\D/g, '').slice(0, 11))}
                        placeholder="np. 89031504821"
                        className="w-full min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-mono"
                      />
                    </div>
                    {t.company.drivers.length > 0 && (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Przypisz bezpośrednio do pracownika
                        </label>
                        <select
                          value={rentDriverId}
                          onChange={(e) => {
                            const id = e.target.value;
                            setRentDriverId(id);
                            const found = t.company.drivers.find((d) => d.id === id);
                            if (found?.pesel && !rentPesel) setRentPesel(found.pesel);
                          }}
                          className="w-full min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
                        >
                          <option value="">Przypiszę później w firmie</option>
                          {t.company.drivers.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.fullName} {d.pesel ? `(${d.pesel})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                    ⚠️ Ostrzeżenie: Wynajem pojazdu dla pracownika jest ryzykowny (przy długim najmie dochodzi do otarć, zarysowań i awarii). Brak zaznaczenia opcji innego kierowcy (+50%) i podania numeru PESEL skutkuje możliwą sprawą karną w sądzie w razie kolizji lub wypadku pracownika!
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Truck Dealership Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {visibleCatalog.map((spec) => {
          const viewMode = viewModeBySpec[spec.id] || 'exterior';
          const activeImgSrc = viewMode === 'exterior' ? spec.exteriorImage : spec.interiorImage;
          const imgKey = `${spec.id}_${viewMode}`;
          const activeVariant =
            spec.bodyVariants && spec.bodyVariants.length > 0
              ? spec.bodyVariants.find((v) => v.id === selectedVariantBySpec[spec.id]) ?? spec.bodyVariants[0]
              : undefined;
          const effectivePrice = spec.price + (activeVariant?.priceDeltaPln ?? 0);
          const creditQuote = calculateTruckCreditQuote(spec, creditDownPct, creditMonths, effectivePrice);
          const leaseQuote = calculateTruckLeasingQuote(spec, leaseInitPct, leaseMonths, effectivePrice);
          const brandName = getBrandLabel(spec.brand);

          return (
            <div
              key={spec.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between"
            >
              {/* Photography Viewport (Exterior / Interior Switch) */}
              <div>
                <div className="relative h-60 w-full bg-slate-900 overflow-hidden">
                  {!imgErrors[imgKey] ? (
                    <img
                      src={activeImgSrc}
                      alt={`${brandName} ${spec.model} — ${viewMode === 'exterior' ? 'nadwozie' : 'wnętrze kabiny'}`}
                      referrerPolicy="no-referrer"
                      onError={() => setImgErrors((prev) => ({ ...prev, [imgKey]: true }))}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      className="h-full w-full flex flex-col items-center justify-center text-white/90 p-6 text-center"
                      style={{
                        background: `linear-gradient(135deg, ${spec.accentHex}, #0f172a)`,
                      }}
                    >
                      <Truck className="w-12 h-12 mb-2 opacity-80" />
                      <p className="text-sm font-bold">{brandName} {spec.model}</p>
                      <p className="text-xs opacity-75">{spec.horsepower} KM · {spec.axleConfig} · DMC {spec.dmcLabel}</p>
                    </div>
                  )}

                  <span
                    className={`absolute top-3 left-3 rounded-lg px-2.5 py-1 text-[10px] font-bold backdrop-blur ${
                      spec.isSoloRigidTruck
                        ? 'bg-blue-600/90 text-white'
                        : 'bg-slate-950/80 text-slate-100'
                    }`}
                  >
                    {spec.isSoloRigidTruck ? 'Kat. C · Solówka (bez naczepy)' : 'Kat. C+E · Ciągnik siodłowy'}
                  </span>

                  {/* Camera Switch Buttons */}
                  <div className="absolute bottom-3 right-3 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setViewModeBySpec((p) => ({ ...p, [spec.id]: 'exterior' }))}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold backdrop-blur cursor-pointer ${
                        viewMode === 'exterior'
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-950/75 text-slate-200 hover:bg-slate-900'
                      }`}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Nadwozie
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewModeBySpec((p) => ({ ...p, [spec.id]: 'interior' }))}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold backdrop-blur cursor-pointer ${
                        viewMode === 'interior'
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-950/75 text-slate-200 hover:bg-slate-900'
                      }`}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Wnętrze kabiny
                    </button>
                  </div>
                </div>

                {/* Specs Body */}
                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                        {brandName} · Rocznik {spec.year} · {spec.initialMileageKm === 0 ? '0 km (Fabrycznie nowa)' : `${spec.initialMileageKm.toLocaleString('pl-PL')} km`}
                      </p>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {spec.model}
                      </h3>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {formatPLN(effectivePrice)}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Cena katalogowa netto/brutto
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400">{spec.highlights}</p>

                  {spec.bodyVariants && spec.bodyVariants.length > 0 && activeVariant && (
                    <div className="rounded-lg border border-blue-200/80 dark:border-blue-800/70 bg-blue-50/50 dark:bg-blue-950/20 p-3 space-y-2">
                      <p className="text-[11px] font-bold text-blue-900 dark:text-blue-200">
                        Wybierz zabudowę i rozstaw osi (bez naczepy):
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {spec.bodyVariants.map((variant) => {
                          const selected = variant.id === activeVariant.id;
                          return (
                            <button
                              key={variant.id}
                              type="button"
                              onClick={() =>
                                setSelectedVariantBySpec((prev) => ({ ...prev, [spec.id]: variant.id }))
                              }
                              className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                                selected
                                  ? 'border-blue-600 bg-blue-600 text-white'
                                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              {variant.bodyTypeLabel}
                              {variant.priceDeltaPln !== 0
                                ? ` (${variant.priceDeltaPln > 0 ? '+' : ''}${formatPLN(variant.priceDeltaPln)})`
                                : ''}
                            </button>
                          );
                        })}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 text-[11px] font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        <div>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-sans">Rozstaw osi</span>
                          <strong>{activeVariant.wheelbaseLabel}</strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-sans">Przestrzeń (D×S×W)</span>
                          <strong>
                            {activeVariant.cargoLengthM.toFixed(2).replace('.', ',')}×{activeVariant.cargoWidthM.toFixed(2).replace('.', ',')}×{activeVariant.cargoHeightM.toFixed(2).replace('.', ',')} m
                          </strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-sans">Pojemność / Ładowność</span>
                          <strong>
                            {activeVariant.cargoVolumeM3.toFixed(1).replace('.', ',')} m³ · {activeVariant.payloadKg.toLocaleString('pl-PL')} kg
                          </strong>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 text-xs font-mono tabular-nums">
                    <div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-sans">
                        Moc silnika
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {spec.horsepower} KM ({spec.torqueNm} Nm)
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-sans">
                        Silnik / Pojemność
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {spec.displacementL.toFixed(1)} L Diesel
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-sans">
                        Skrzynia biegów
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {spec.gearbox}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-sans">
                        Rodzaj napędu
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {spec.drivetrainLabel}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-sans">
                        Dopuszczalna masa całkowita (DMC)
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {spec.dmcLabel}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-sans">
                        Spalanie / Zbiornik / OC
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {spec.fuelConsumptionLPer100Km} L/100 · {spec.fuelTankLiters} L · {formatPLN(spec.monthlyInsurance)}/m.
                      </span>
                    </div>
                  </div>

                  {spec.isSoloRigidTruck && !hasCatC && (
                    <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      ⚠️ Do prowadzenia wymagane jest prawo jazdy kat. C (zakup do garażu dozwolony).
                    </p>
                  )}
                </div>
              </div>

              {/* 4 Purchase/Rental Options: Cash/Bank, Credit, Leasing, Rental */}
              <div className="px-5 pb-5 pt-1 space-y-2">
                {activeFinanceTab === 'rent' ? (
                  (() => {
                    const rQuote = calculateCompanyTruckRentalQuote(spec, rentDays, rentOtherDriver);
                    return (
                      <div className="space-y-2">
                        <div className="rounded-lg border border-amber-300/70 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-2.5 text-[11px] font-mono tabular-nums flex flex-wrap justify-between gap-1">
                          <span>
                            Najem ({rQuote.days} dni): {formatPLN(rQuote.baseRentalPln)}
                            {rQuote.surchargePln > 0 ? ` + ${formatPLN(rQuote.surchargePln)} (+50%)` : ''}
                          </span>
                          <span>Kaucja: {formatPLN(rQuote.depositPln)}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const res = rentCompanyTruck(save, spec.id, rentDays, payMethod, {
                              forEmployee: rentOtherDriver || Boolean(rentDriverId),
                              otherDriverDeclared: rentOtherDriver,
                              employeePesel: rentPesel,
                              driverId: rentDriverId || null,
                              bodyVariantId: activeVariant?.id,
                            });
                            onUpdateSave(res.nextState);
                            onNotify(res.ok ? 'ok' : 'err', res.message);
                          }}
                          className="w-full min-h-[44px] rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 text-xs font-bold cursor-pointer transition font-mono tabular-nums"
                        >
                          Wynajmij na {rQuote.days} dni ({formatPLN(rQuote.totalUpfrontPln)})
                        </button>
                      </div>
                    );
                  })()
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handlePurchase(spec.id, 'buy', cashSource, activeVariant?.id)}
                      className={`w-full min-h-[44px] rounded-lg px-4 py-2 text-xs font-bold cursor-pointer transition font-mono tabular-nums ${
                        activeFinanceTab === 'buy'
                          ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90'
                          : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {cashSource === 'cash' ? 'Kup za gotówkę' : 'Kup przelewem'} ({formatPLN(effectivePrice)})
                    </button>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handlePurchase(spec.id, 'credit', undefined, activeVariant?.id)}
                        className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-bold cursor-pointer transition font-mono tabular-nums ${
                          activeFinanceTab === 'credit'
                            ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                            : 'border border-emerald-600/70 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/60'
                        }`}
                      >
                        Na kredyt: {formatPLN(creditQuote.downPaymentPln)} + {formatPLN(creditQuote.monthlyInstallment)}/m. ({creditQuote.termMonths}m)
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePurchase(spec.id, 'lease', undefined, activeVariant?.id)}
                        className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-bold cursor-pointer transition font-mono tabular-nums ${
                          activeFinanceTab === 'lease'
                            ? 'bg-blue-600 text-white hover:bg-blue-700'
                            : 'border border-blue-600/70 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-950/60'
                        }`}
                      >
                        Leasing: {formatPLN(leaseQuote.initialFeePln)} + {formatPLN(leaseQuote.monthlyLeasePln)}/m. ({leaseQuote.termMonths}m)
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 8. KONTROLE ITD & POLICJA DROGOWA
// ============================================================================
export const TruckingItdTab: React.FC<FullTabProps> = ({
  save,
  payMethod,
  onUpdateSave,
  onNotify,
}) => {
  const t = getTruckingState(save);
  const insp = t.pendingInspection;
  const unpaidFines = t.finesHistory.filter((f) => !f.paid);

  const handleResolve = (payNow: boolean) => {
    const res = resolveRoadsideInspection(save, payNow, payMethod);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleManualCheck = (agency: 'ITD' | 'Policja Drogowa') => {
    const next = triggerManualRoadsideInspection(save, agency);
    onUpdateSave(next);
    onNotify('ok', `Rozpoczęto szczegółową kontrolę drogową: ${agency}.`);
  };

  const handlePayFine = (fineId: string) => {
    const res = payUnpaidTruckingFine(save, fineId, payMethod);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  return (
    <div className="space-y-6">
      {/* Active Inspection Panel */}
      {insp ? (
        <div className="rounded-xl border-2 border-amber-500 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="space-y-1">
              <p className="text-xs font-bold text-amber-600 dark:text-amber-400">
                AKTYWNA KONTROLA DROGOWA · {insp.agency}
              </p>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {insp.location}
              </h2>
              <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {insp.date} · {formatGameTime(insp.timeMinutes)}
              </p>
            </div>
            <div className="text-left sm:text-right font-mono tabular-nums">
              <p className="text-xs text-slate-500 dark:text-slate-400">Łączny mandat z kontroli</p>
              <p className={`text-xl font-bold ${insp.totalFinePln > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                {formatPLN(insp.totalFinePln)}
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {insp.checks.map((chk) => (
              <div key={chk.label} className="py-3 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  {chk.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {chk.label}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{chk.detail}</p>
                  </div>
                </div>
                <span className={`font-mono text-xs font-bold tabular-nums shrink-0 ${chk.finePln > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                  {chk.finePln > 0 ? `-${formatPLN(chk.finePln)}` : 'OK'}
                </span>
              </div>
            ))}
          </div>

          {insp.mandatoryRestMinutes > 0 && (
            <div className="rounded-lg border border-rose-300 bg-rose-50 dark:border-rose-800 dark:bg-rose-950/40 p-3 text-xs text-rose-900 dark:text-rose-200 font-semibold">
              Inspektor nakazał obowiązkowy odpoczynek na parkingu ({insp.mandatoryRestMinutes} min) po zakończeniu kontroli — odbierz pauzę w zakładce Tachograf!
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            {insp.totalFinePln > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => handleResolve(true)}
                  className="min-h-[46px] rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  Podpisz protokół i opłać mandat teraz ({formatPLN(insp.totalFinePln)})
                </button>
                <button
                  type="button"
                  onClick={() => handleResolve(false)}
                  className="min-h-[46px] rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Przyjmij mandat kredytowy (opłacę później)
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleResolve(true)}
                className="min-h-[46px] rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                Zakończ kontrolę bez uwag (Szerokiej drogi!)
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Punkt Kontroli Inspekcji Transportu Drogowego (ITD) i Policji
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Podczas tras kontrole drogowe uruchamiają się losowo, ale możesz także wjechać na punkt kontrolny dobrowolnie, aby sprawdzić zgodność dokumentów, tachografu i ładunku.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleManualCheck('ITD')}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2 text-xs font-bold hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4" />
              Kontrola ITD
            </button>
            <button
              type="button"
              onClick={() => handleManualCheck('Policja Drogowa')}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <ShieldAlert className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              Kontrola Policji
            </button>
          </div>
        </div>
      )}

      {/* Unpaid Fines Section */}
      {unpaidFines.length > 0 && (
        <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50/60 dark:bg-rose-950/30 p-5 space-y-3">
          <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200">
            Zaległe mandaty do opłacenia ({unpaidFines.length})
          </h3>
          <div className="space-y-2">
            {unpaidFines.map((fine) => (
              <div
                key={fine.id}
                className="rounded-lg border border-rose-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {fine.agency} · {fine.reason}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{fine.date}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-sm font-bold tabular-nums text-rose-600 dark:text-rose-400">
                    {formatPLN(fine.amountPln)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handlePayFine(fine.id)}
                    className="min-h-[40px] rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                  >
                    Opłać mandat
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Inspection History */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Rejestr przeprowadzonych kontroli drogowych ({t.inspectionHistory.length})
        </h3>
        {t.inspectionHistory.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Brak wpisów w historii kontroli drogowych.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {t.inspectionHistory.map((rec) => (
              <div key={rec.id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                <div>
                  <p className="font-bold text-slate-900 dark:text-slate-100">
                    {rec.agency} · {rec.location}
                  </p>
                  <p className="text-slate-600 dark:text-slate-400">{rec.summary}</p>
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {rec.date} · {formatGameTime(rec.timeMinutes)}
                  </p>
                </div>
                <span className={`font-mono font-bold tabular-nums shrink-0 ${rec.totalFinePln > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                  {rec.totalFinePln > 0 ? `${formatPLN(rec.totalFinePln)} (${rec.finePaid ? 'Opłacony' : 'Zaległy'})` : 'Bez mandatu'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 9. HISTORIA PRACY I EKONOMIA TRANSPORTU
// ============================================================================
export const TruckingHistoryTab: React.FC<{ save: SaveGame }> = ({ save }) => {
  const t = getTruckingState(save);
  const eco = t.economy;
  const totalIn = eco.totalSalaryAndOrdersIncome + eco.totalBonuses;
  const totalOut =
    eco.totalFuelSpent +
    eco.totalTollsSpent +
    eco.totalRepairsSpent +
    eco.totalFinesPaid +
    eco.totalLeasingPaid +
    eco.totalInsurancePaid +
    eco.totalTaxesPaid;
  const netTransport = totalIn - totalOut;

  return (
    <div className="space-y-6">
      {/* Career Totals */}
      {(() => {
        const onTimeTotal = t.totalOnTimeOrders ?? t.completedOrders.filter((c) => c.onTime).length;
        const totalOrders = t.completedOrders.length;
        const pct = totalOrders > 0 ? Math.round((onTimeTotal / totalOrders) * 100) : 100;
        const curStreak = t.onTimeStreak ?? 0;
        const bestStreak = t.bestOnTimeStreak ?? curStreak;
        const streakTier = getOnTimeStreakTier(curStreak);
        return (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 font-mono tabular-nums">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs font-sans text-slate-500 dark:text-slate-400">Przejechany dystans</p>
              <p className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                {Math.round(t.totalDrivenKm).toLocaleString('pl-PL')} km
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs font-sans text-slate-500 dark:text-slate-400">Dostarczone zlecenia</p>
              <p className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                {totalOrders} ({pct}% na czas)
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs font-sans text-slate-500 dark:text-slate-400">Seria terminowości</p>
              <p className="mt-1 text-xl font-bold text-emerald-700 dark:text-emerald-400">
                {curStreak} (rekord {bestStreak})
              </p>
              <p className="text-[10px] font-sans text-slate-500 dark:text-slate-400 mt-0.5">
                {streakTier.label} (+{streakTier.bonusPct}%)
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs font-sans text-slate-500 dark:text-slate-400">Doświadczenie (XP)</p>
              <p className="mt-1 text-xl font-bold text-blue-600 dark:text-blue-400">
                {t.experiencePoints} XP
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs font-sans text-slate-500 dark:text-slate-400">Bilans netto kariery</p>
              <p className={`mt-1 text-xl font-bold ${netTransport >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                {formatPLN(netTransport)}
              </p>
            </div>
          </div>
        );
      })()}

      {/* Detailed Economy Breakdown */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Zestawienie przychodów i kosztów transportowych
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs font-mono tabular-nums">
          <div>
            <span className="text-slate-500 dark:text-slate-400 font-sans block">Pensje i frachty</span>
            <span className="font-bold text-emerald-700 dark:text-emerald-400">+{formatPLN(eco.totalSalaryAndOrdersIncome)}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 font-sans block">Premie terminowe</span>
            <span className="font-bold text-emerald-700 dark:text-emerald-400">+{formatPLN(eco.totalBonuses)}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 font-sans block">Paliwo ON</span>
            <span className="font-bold text-rose-600 dark:text-rose-400">-{formatPLN(eco.totalFuelSpent)}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 font-sans block">Myto i autostrady</span>
            <span className="font-bold text-rose-600 dark:text-rose-400">-{formatPLN(eco.totalTollsSpent)}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 font-sans block">Serwis i naprawy</span>
            <span className="font-bold text-rose-600 dark:text-rose-400">-{formatPLN(eco.totalRepairsSpent)}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 font-sans block">Mandaty i kary</span>
            <span className="font-bold text-rose-600 dark:text-rose-400">-{formatPLN(eco.totalFinesPaid)}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 font-sans block">Leasing ciężarówek</span>
            <span className="font-bold text-rose-600 dark:text-rose-400">-{formatPLN(eco.totalLeasingPaid)}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 font-sans block">Ubezpieczenia OC/AC</span>
            <span className="font-bold text-rose-600 dark:text-rose-400">-{formatPLN(eco.totalInsurancePaid)}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 font-sans block">Podatki i ZUS</span>
            <span className="font-bold text-rose-600 dark:text-rose-400">-{formatPLN(eco.totalTaxesPaid)}</span>
          </div>
        </div>
      </div>

      {/* Completed Orders & Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Zrealizowane dostawy ({t.completedOrders.length})
          </h3>
          {t.completedOrders.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">Brak zrealizowanych zleceń transportowych.</p>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {t.completedOrders.map((c) => (
                <div key={c.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 dark:text-slate-100 truncate">
                      {c.route} · {c.cargoLabel}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
                      {c.date} · {c.distanceKm} km · {c.onTime ? 'Na czas' : 'Opóźniony'} · {c.vehicleName}
                    </p>
                  </div>
                  <div className="text-right shrink-0 font-mono tabular-nums">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 block">
                      +{formatPLN(c.netPayout)}
                    </span>
                    {c.bonusPayout > 0 && (
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block">
                        w tym premia +{formatPLN(c.bonusPayout)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Księga finansowa i historia zatrudnienia ({t.ledger.length})
          </h3>
          {t.ledger.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">Brak operacji w księdze transportowej.</p>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {t.ledger.slice(0, 35).map((l) => (
                <div key={l.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">{l.title}</p>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{l.date}</p>
                  </div>
                  <span className={`font-mono font-bold tabular-nums shrink-0 ${l.type === 'income' ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {l.type === 'income' ? '+' : '-'}{formatPLN(l.amountPln)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 10. MOJA FIRMA TRANSPORTOWA (FOUND, BASE UPGRADES, TRAILERS, AI DRIVERS, CONTRACTS)
// ============================================================================
export const TruckingCompanyTab: React.FC<FullTabProps> = ({
  save,
  payMethod,
  onUpdateSave,
  onNotify,
  onSwitchSubTab,
}) => {
  const t = getTruckingState(save);
  const comp = t.company;
  const [companyNameInput, setCompanyNameInput] = useState('Bursztyn Trans Logistics Sp. z o.o.');
  const [orderScopeFilter, setOrderScopeFilter] = useState<'all' | 'krajowe' | 'miedzynarodowe'>('all');
  const [selectedDriverByOrder, setSelectedDriverByOrder] = useState<Record<string, string>>({});
  const [expandedDriverHistoryId, setExpandedDriverHistoryId] = useState<string | null>(null);
  const checkFound = canFoundTransportCompany(save);
  const curBase = COMPANY_BASE_TIERS.find((b) => b.level === comp.baseLevel) || COMPANY_BASE_TIERS[0];
  const nextBase = COMPANY_BASE_TIERS.find((b) => b.level === comp.baseLevel + 1) || null;

  const handleFound = (e: React.FormEvent) => {
    e.preventDefault();
    const res = foundTransportCompany(save, companyNameInput, payMethod);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  if (!comp.founded) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 max-w-2xl mx-auto space-y-5">
        <div className="flex items-start gap-3">
          <Building2 className="w-7 h-7 text-blue-600 dark:text-blue-400 shrink-0" />
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Załóż własną firmę transportową i spedycję
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Uzyskaj licencję wspólnotową przewoźnika drogowego, kupuj własne naczepy, rozbudowuj bazę logistyczną i zatrudniaj kierowców AI, którzy wykonują zlecenia na żywo na drogach i generują rozliczenia po każdym kursie.
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-2 text-xs">
          <p className="font-bold text-slate-800 dark:text-slate-200">Wymagania do założenia firmy:</p>
          <p className={t.credentials.hasCatC ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400'}>
            · Prawo jazdy kat. C ({t.credentials.hasCatC ? 'Posiadasz' : 'Brak'})
          </p>
          <p className={t.completedOrders.length >= COMPANY_MIN_ORDERS || t.totalDrivenKm >= COMPANY_MIN_KM ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400'}>
            · Min. {COMPANY_MIN_ORDERS} zrealizowane zlecenia lub {COMPANY_MIN_KM} km za kierownicą (obecnie: {t.completedOrders.length} zleceń · {Math.round(t.totalDrivenKm)} km)
          </p>
          <p className="text-slate-700 dark:text-slate-300 font-mono tabular-nums">
            · Opłata rejestracyjna i licencja GITD: <strong>{formatPLN(COMPANY_FOUNDING_COST)}</strong>
          </p>
        </div>

        <form onSubmit={handleFound} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Nazwa Twojej firmy transportowej
            </label>
            <input
              type="text"
              value={companyNameInput}
              onChange={(e) => setCompanyNameInput(e.target.value)}
              maxLength={48}
              className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
              placeholder="np. Amber Trans Logistics Sp. z o.o."
            />
          </div>
          <button
            type="submit"
            disabled={!checkFound.ok}
            className={`w-full min-h-[46px] rounded-lg px-5 py-2.5 text-xs font-bold transition ${
              checkFound.ok
                ? 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {checkFound.ok
              ? `Zarejestruj firmę transportową (${formatPLN(COMPANY_FOUNDING_COST)})`
              : checkFound.reasons[0]}
          </button>
        </form>

        <FleetFuelAndOcStatusCard
          save={save}
          onUpdateSave={onUpdateSave}
          compact={true}
          title="Flota pojazdów — Stan paliwa i ubezpieczenia OC"
          description="Podgląd poziomu paliwa oraz ważności polis OC wszystkich posiadanych pojazdów."
          onSelectCar={(carId) => {
            onUpdateSave({
              ...save,
              selectedCarId: carId,
            });
          }}
        />
      </div>
    );
  }

  const companyProfit = comp.totalRevenue - comp.totalExpenses;
  const activeDispatches = comp.activeDispatches || [];
  const companyOrders = (comp.companyFreightBoard || []).filter((o) =>
    orderScopeFilter === 'all' ? true : o.scope === orderScopeFilter
  );
  const settlementReports = comp.settlementReports || [];
  const unreadIds = new Set(comp.unreadSettlementIds || []);

  return (
    <div className="space-y-6">
      {/* Unread Settlement Reports Notification */}
      {unreadIds.size > 0 && settlementReports.length > 0 && (
        <div className="rounded-xl border-2 border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-600" />
              Nowe rozliczenia zakończonych kursów ({unreadIds.size})
            </p>
            <p className="text-xs text-emerald-800 dark:text-emerald-300">
              Ostatni kurs: <strong>{settlementReports[0].route}</strong> ({settlementReports[0].driverName}) · Czysty zysk firmy:{' '}
              <strong className="font-mono">{formatPLN(settlementReports[0].netProfitPln)}</strong> · +{settlementReports[0].driverXpEarned} XP
            </p>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSave(markAllSettlementReportsRead(save))}
            className="min-h-[38px] rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer shrink-0"
          >
            Oznacz jako przeczytane
          </button>
        </div>
      )}

      {/* Company Executive Dashboard */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              Licencja Przewoźnika Drogowego · Od {comp.foundedDate}
            </p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{comp.name}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {curBase.name} · Flota ciężarówek: {t.ownedTrucks.length}/{curBase.maxTrucks} · Kierowcy: {comp.drivers.length}/{curBase.maxDrivers} · Naczepy: {comp.trailers.length} · Aktywne trasy: {activeDispatches.length}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSwitchSubTab('trucks')}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Truck className="w-4 h-4 text-blue-600" />
              Kup / Wynajmij ciężarówkę
            </button>
            {nextBase && (
              <button
                type="button"
                onClick={() => {
                  const res = upgradeCompanyBase(save, payMethod);
                  onUpdateSave(res.nextState);
                  onNotify(res.ok ? 'ok' : 'err', res.message);
                }}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer whitespace-nowrap"
              >
                <TrendingUp className="w-4 h-4" />
                Rozbuduj bazę do poz. {nextBase.level} ({formatPLN(nextBase.upgradeCost)})
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums">
          <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
            <span className="text-[11px] font-sans text-slate-500 dark:text-slate-400 block">Przychody firmy</span>
            <span className="text-base font-bold text-emerald-700 dark:text-emerald-400">{formatPLN(comp.totalRevenue)}</span>
          </div>
          <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
            <span className="text-[11px] font-sans text-slate-500 dark:text-slate-400 block">Wydatki i koszty</span>
            <span className="text-base font-bold text-rose-600 dark:text-rose-400">{formatPLN(comp.totalExpenses)}</span>
          </div>
          <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
            <span className="text-[11px] font-sans text-slate-500 dark:text-slate-400 block">Czysty bilans firmy</span>
            <span className={`text-base font-bold ${companyProfit >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
              {formatPLN(companyProfit)}
            </span>
          </div>
          <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
            <span className="text-[11px] font-sans text-slate-500 dark:text-slate-400 block">Rabat warsztatu bazy</span>
            <span className="text-base font-bold text-slate-900 dark:text-slate-100">-{curBase.repairDiscountPct}% · +{curBase.contractBonusPct}% fracht</span>
          </div>
        </div>
      </div>

      {/* Live Fleet Dispatches Tracking */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-600" />
            Śledzenie aktywnych transportów na żywo ({activeDispatches.length})
          </h3>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Ciężarówki AI realizujące zlecenia jeżdżą po mapie świata w scenariuszu na żywo i automatycznie wracają do bazy.
          </span>
        </div>

        {activeDispatches.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Żaden kierowca nie jest teraz w trasie. Przydziel zlecenie z firmowej giełdy poniżej, aby wysłać ciężarówkę na drogę!
          </p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {activeDispatches.map((ad) => {
              const livePos = t.liveTruckPositions?.[ad.truckUid];
              const liveLocLabel = livePos?.locationLabel || ad.currentLocationLabel;
              const liveSpeed = livePos?.speedKmh ?? ad.currentSpeedKmh;
              const pct =
                ad.phase === 'returning'
                  ? Math.round(ad.returningProgressPct)
                  : Math.min(100, Math.round((ad.progressKm / Math.max(1, ad.totalDistanceKm)) * 100));
              const phaseLabel =
                ad.phase === 'loading'
                  ? `Załadunek (${Math.ceil(ad.loadingMinutesLeft)} min)`
                  : ad.phase === 'unloading'
                    ? `Rozładunek (${Math.ceil(ad.unloadingMinutesLeft)} min)`
                    : ad.phase === 'breakdown'
                      ? `Awaria / Serwis (${Math.ceil(ad.breakdownMinutesLeft)} min)`
                      : ad.phase === 'returning'
                        ? `Powrót do bazy (${pct}%)`
                        : `W trasie (${liveSpeed} km/h)`;

              return (
                <div
                  key={ad.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-slate-100">
                        {ad.order.originCity} → {ad.order.destinationCity} ({ad.order.cargoLabel})
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        Kierowca: <strong>{ad.driverName}</strong> · {ad.truckName}
                        {ad.trailerName ? ` + ${ad.trailerName}` : ''}
                      </p>
                    </div>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                        ad.phase === 'breakdown'
                          ? 'bg-rose-600 text-white'
                          : ad.phase === 'en_route'
                            ? 'bg-emerald-600 text-white'
                            : ad.phase === 'returning'
                              ? 'bg-sky-600 text-white'
                              : 'bg-amber-500 text-slate-950'
                      }`}
                    >
                      {phaseLabel}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between font-mono text-[11px]">
                      <span>Sceneria: {liveLocLabel}</span>
                      <span>
                        {Math.round(ad.progressKm)} / {ad.totalDistanceKm} km
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full transition-all ${ad.phase === 'breakdown' ? 'bg-rose-500' : ad.phase === 'returning' ? 'bg-sky-500' : 'bg-emerald-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 font-mono text-[10px] text-slate-600 dark:text-slate-300">
                    <span>Paliwo: {formatPLN(ad.fuelCostPln)}</span>
                    <span>Myto: {formatPLN(ad.tollsPaidPln)}</span>
                    <span>Płaca: {formatPLN(ad.accruedDriverWagePln)}</span>
                    <span>Szkody: {ad.cargoDamagePct.toFixed(1)}%</span>
                  </div>

                  {ad.incidents.length > 0 && (
                    <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                      ⚠️ Zdarzenia: {ad.incidents[ad.incidents.length - 1]}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {t.ownedTrucks.length > 0 && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Pozycja całej floty w scenerii na żywo ({t.ownedTrucks.length} pojazdów):
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {t.ownedTrucks.map((tr) => {
                const lp = t.liveTruckPositions?.[tr.uid];
                const drv = tr.assignedDriverId
                  ? comp.drivers.find((d) => d.id === tr.assignedDriverId)
                  : null;
                const trl = tr.assignedTrailerUid
                  ? comp.trailers.find((tl) => tl.uid === tr.assignedTrailerUid)
                  : null;
                const st = lp?.liveStatus ?? tr.liveStatus ?? 'postoj';
                return (
                  <div
                    key={tr.uid}
                    className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 px-3 py-2 text-[11px] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-slate-100 truncate">
                        {getBrandLabel(tr.brand)} {tr.model} ({tr.plate})
                      </p>
                      <p className="text-slate-500 dark:text-slate-400 truncate">
                        {lp?.locationLabel || tr.currentLocationLabel || 'Baza Żerań-CARGO'}
                        {drv ? ` · ${drv.fullName}` : lp?.isPlayerInside ? ' · Gracz' : ''}
                        {trl ? ` · ${trl.name}` : ''}
                      </p>
                    </div>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                        st === 'awaria'
                          ? 'bg-rose-600 text-white'
                          : st === 'w_trasie'
                            ? 'bg-emerald-600 text-white'
                            : st === 'zaladunek' || st === 'rozladunek'
                              ? 'bg-amber-500 text-slate-950'
                              : st === 'powrot_do_bazy'
                                ? 'bg-sky-600 text-white'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {getTruckLiveStatusLabel(st)}
                      {(lp?.speedKmh ?? 0) > 1 ? ` ${Math.round(lp?.speedKmh ?? 0)} km/h` : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Company Dispatch Freight Board (Krajowe & Międzynarodowe) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-blue-600" />
              Giełda Zleceń Firmowych ({companyOrders.length} dostępnych)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Wybieraj zlecenia krajowe i międzynarodowe — zrealizuj kurs samodzielnie lub wyślij wybranego pracownika z odpowiednią naczepą.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'krajowe', 'miedzynarodowe'] as const).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setOrderScopeFilter(sc)}
                className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer ${
                  orderScopeFilter === sc
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {sc === 'all' ? 'Wszystkie' : sc === 'krajowe' ? 'Krajowe (PL)' : 'Międzynarodowe (UE)'}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                onUpdateSave(refreshCompanyFreightBoard(save));
                onNotify('ok', 'Odświeżono firmową tablicę zleceń krajowych i międzynarodowych.');
              }}
              className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Nowe zlecenia
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {companyOrders.map((order) => {
            const pickedDriverId =
              selectedDriverByOrder[order.id] ??
              comp.drivers.find((d) => d.assignedTruckUid && !activeDispatches.some((ad) => ad.driverId === d.id))?.id ??
              comp.drivers[0]?.id ??
              '';

            return (
              <div
                key={order.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          order.scope === 'miedzynarodowe'
                            ? 'bg-indigo-600/15 text-indigo-700 dark:text-indigo-300'
                            : 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {order.countryPairLabel || (order.scope === 'miedzynarodowe' ? 'Międzynarodowe' : 'Krajowe')}
                      </span>
                      <span className="rounded px-1.5 py-0.5 text-[10px] font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {order.requiresCatCE ? `C+E · ${TRAILER_SPECS[order.trailerType].name}` : 'Kat. C · Solówka'}
                      </span>
                      {order.requiresAdr && (
                        <span className="rounded px-1.5 py-0.5 text-[10px] font-bold bg-amber-500/20 text-amber-800 dark:text-amber-300">
                          ADR
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {order.originCity} → {order.destinationCity}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      {order.cargoLabel} ({order.weightTons} t) · {order.distanceKm} km · Limit {order.deadlineHours}h
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      {formatPLN(order.payoutPln)}
                    </p>
                    <p className="text-[10px] text-slate-500">+{formatPLN(order.onTimeBonusPln)} termin</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/60">
                  <button
                    type="button"
                    onClick={() => {
                      const res = acceptCompanyOrderForPlayer(save, order.id);
                      onUpdateSave(res.nextState);
                      onNotify(res.ok ? 'ok' : 'err', res.message);
                      if (res.ok) onSwitchSubTab('orders');
                    }}
                    className="min-h-[38px] rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3 py-1.5 font-bold hover:opacity-90 cursor-pointer"
                  >
                    Wykonaj sam
                  </button>

                  {comp.drivers.length > 0 ? (
                    <div className="flex flex-1 min-w-[220px] items-center gap-1.5">
                      <select
                        value={pickedDriverId}
                        onChange={(e) =>
                          setSelectedDriverByOrder((p) => ({ ...p, [order.id]: e.target.value }))
                        }
                        className="flex-1 min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs"
                      >
                        {comp.drivers.map((d) => {
                          const busy = activeDispatches.some((ad) => ad.driverId === d.id);
                          const trk = d.assignedTruckUid
                            ? t.ownedTrucks.find((x) => x.uid === d.assignedTruckUid)
                            : null;
                          const trl = trk?.assignedTrailerUid
                            ? comp.trailers.find((tl) => tl.uid === trk.assignedTrailerUid)
                            : null;
                          return (
                            <option key={d.id} value={d.id}>
                              {d.fullName}
                              {busy ? ' [w trasie]' : trk ? ` [${trk.plate}${trl ? ` · ${trl.type}` : ''}]` : ' [brak ciężarówki]'}
                            </option>
                          );
                        })}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          if (!pickedDriverId) return;
                          const res = dispatchCompanyOrderToDriver(save, order.id, pickedDriverId);
                          onUpdateSave(res.nextState);
                          onNotify(res.ok ? 'ok' : 'err', res.message);
                        }}
                        className="min-h-[38px] rounded-lg bg-blue-600 px-3 py-1.5 font-bold text-white hover:bg-blue-700 cursor-pointer shrink-0"
                      >
                        Przydziel kierowcy
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-500">Zatrudnij kierowcę poniżej, aby wysyłać AI w trasy</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Detailed Post-Trip Settlement Reports (8 itemized categories) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-600" />
            Raporty rozliczeń po kursach ({settlementReports.length})
          </h3>
          {unreadIds.size > 0 && (
            <button
              type="button"
              onClick={() => onUpdateSave(markAllSettlementReportsRead(save))}
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Oznacz wszystkie jako przeczytane
            </button>
          )}
        </div>

        {settlementReports.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Po każdym ukończonym transporcie tutaj pojawi się pełny raport zysku, paliwa, myta, podatków, płacy kierowcy, napraw oraz zdobytego XP.
          </p>
        ) : (
          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
            {settlementReports.slice(0, 15).map((rep) => {
              const isUnread = unreadIds.has(rep.id);
              return (
                <div
                  key={rep.id}
                  className={`rounded-xl border p-4 space-y-3 text-xs ${
                    isUnread
                      ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/25'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200/70 dark:border-slate-700/60 pb-2">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-slate-100">
                        {rep.route} · {rep.cargoLabel} ({rep.distanceKm} km)
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        {rep.date} {rep.timeLabel} · Kierowca: <strong>{rep.driverName}</strong> · {rep.truckName}
                        {rep.trailerName ? ` + ${rep.trailerName}` : ''}
                      </p>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <span
                        className={`text-sm font-black ${
                          rep.netProfitPln >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        Czysty zysk: {rep.netProfitPln >= 0 ? '+' : ''}
                        {formatPLN(rep.netProfitPln)}
                      </span>
                      <span className="block text-[10px] text-blue-600 dark:text-blue-400 font-bold">
                        +{rep.driverXpEarned} XP (Poz. {rep.driverLevelBefore} → {rep.driverLevelAfter})
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono tabular-nums text-[11px]">
                    <div className="rounded bg-white dark:bg-slate-900 p-2 border border-slate-200/70 dark:border-slate-800">
                      <span className="font-sans text-[10px] text-slate-500 block">Przychód za zlecenie</span>
                      <strong className="text-emerald-700 dark:text-emerald-400">
                        +{formatPLN(rep.grossRevenuePln + rep.punctualityBonusPln)}
                      </strong>
                    </div>
                    <div className="rounded bg-white dark:bg-slate-900 p-2 border border-slate-200/70 dark:border-slate-800">
                      <span className="font-sans text-[10px] text-slate-500 block">Paliwo i opłaty drogowe</span>
                      <strong className="text-rose-600 dark:text-rose-400">
                        -{formatPLN(rep.fuelCostPln + rep.tollCostPln)}
                      </strong>
                    </div>
                    <div className="rounded bg-white dark:bg-slate-900 p-2 border border-slate-200/70 dark:border-slate-800">
                      <span className="font-sans text-[10px] text-slate-500 block">Wynagrodzenie kierowcy</span>
                      <strong className="text-rose-600 dark:text-rose-400">-{formatPLN(rep.driverWagePln)}</strong>
                    </div>
                    <div className="rounded bg-white dark:bg-slate-900 p-2 border border-slate-200/70 dark:border-slate-800">
                      <span className="font-sans text-[10px] text-slate-500 block">Podatki i opłaty firmowe</span>
                      <strong className="text-rose-600 dark:text-rose-400">-{formatPLN(rep.taxAndCompanyFeesPln)}</strong>
                    </div>
                    <div className="rounded bg-white dark:bg-slate-900 p-2 border border-slate-200/70 dark:border-slate-800">
                      <span className="font-sans text-[10px] text-slate-500 block">Naprawy i szkody</span>
                      <strong className={rep.repairAndDamageCostPln > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'}>
                        -{formatPLN(rep.repairAndDamageCostPln)}
                      </strong>
                    </div>
                    <div className="rounded bg-white dark:bg-slate-900 p-2 border border-slate-200/70 dark:border-slate-800">
                      <span className="font-sans text-[10px] text-slate-500 block">Kary (opóźn. / ładunek)</span>
                      <strong className={rep.delayAndCargoPenaltyPln > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'}>
                        -{formatPLN(rep.delayAndCargoPenaltyPln)}
                      </strong>
                    </div>
                    <div className="rounded bg-white dark:bg-slate-900 p-2 border border-slate-200/70 dark:border-slate-800">
                      <span className="font-sans text-[10px] text-slate-500 block">Czysty zysk firmy</span>
                      <strong className={rep.netProfitPln >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600'}>
                        {formatPLN(rep.netProfitPln)}
                      </strong>
                    </div>
                    <div className="rounded bg-white dark:bg-slate-900 p-2 border border-slate-200/70 dark:border-slate-800">
                      <span className="font-sans text-[10px] text-slate-500 block">XP pracownika</span>
                      <strong className="text-blue-600 dark:text-blue-400">+{rep.driverXpEarned} XP</strong>
                    </div>
                  </div>
                  {rep.incidents.length > 0 && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-300">
                      Zdarzenia na trasie: {rep.incidents.join(' · ')}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Company Punctuality & Delivery Bonus System */}
      {(() => {
        const score = Math.round(comp.punctualityScorePct ?? 85);
        const onTimeCnt = comp.onTimeDeliveriesCount ?? 0;
        const lateCnt = comp.lateDeliveriesCount ?? 0;
        const totalBonusesPln = comp.totalPunctualityBonusesPln ?? 0;
        const currentPolicy: CompanyBonusPolicyTier = comp.bonusPolicyTier ?? 'standard';
        const isJitPartner = score >= 90;

        return (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  System Premii i Terminowości Dostaw Firmy
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Wysoka punktualność załogi buduje wskaźnik terminowości firmy. Od 90% otrzymujesz certyfikat <strong>Just-in-Time (+10% bonusu do kursów)</strong>.
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold shrink-0 ${
                  isJitPartner
                    ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {isJitPartner ? '✓ Certyfikat Just-in-Time (Aktywny)' : `Do certyfikatu JIT: brakuje ${Math.max(0, 90 - score)}%`}
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums">
              <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
                <span className="text-[11px] font-sans text-slate-500 dark:text-slate-400 block">Ocena terminowości firmy</span>
                <span className={`text-base font-bold ${score >= 90 ? 'text-emerald-700 dark:text-emerald-400' : score >= 75 ? 'text-blue-600 dark:text-blue-400' : 'text-amber-600'}`}>
                  {score}%
                </span>
              </div>
              <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
                <span className="text-[11px] font-sans text-slate-500 dark:text-slate-400 block">Dostawy terminowe / spóźnione</span>
                <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {onTimeCnt} / {lateCnt}
                </span>
              </div>
              <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
                <span className="text-[11px] font-sans text-slate-500 dark:text-slate-400 block">Suma premii terminowych</span>
                <span className="text-base font-bold text-emerald-700 dark:text-emerald-400">
                  +{formatPLN(totalBonusesPln)}
                </span>
              </div>
              <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
                <span className="text-[11px] font-sans text-slate-500 dark:text-slate-400 block">Aktywny bonus klienta AI</span>
                <span className="text-base font-bold text-blue-600 dark:text-blue-400">
                  +{COMPANY_BONUS_POLICIES[currentPolicy].clientBonusPct + (isJitPartner ? 6 : 0)}%
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(['standard', 'motywacyjny', 'ekspresowy'] as CompanyBonusPolicyTier[]).map((tierId) => {
                const spec = COMPANY_BONUS_POLICIES[tierId];
                const active = currentPolicy === tierId;
                return (
                  <button
                    key={tierId}
                    type="button"
                    onClick={() => {
                      const res = setCompanyBonusPolicyTier(save, tierId);
                      onUpdateSave(res.nextState);
                      onNotify(res.ok ? 'ok' : 'err', res.message);
                    }}
                    className={`text-left rounded-xl border p-3.5 transition cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/35 ring-1 ring-blue-500/30'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{spec.title}</span>
                      {active && <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />}
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                      {spec.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Fleet Fuel & OC Insurance Status Card for Company */}
      <FleetFuelAndOcStatusCard
        save={save}
        onUpdateSave={onUpdateSave}
        title="Flota pojazdów firmy — Stan paliwa i polisy OC"
        description="Bieżący podgląd ilości paliwa oraz terminów ważności polis OC wszystkich pojazdów floty."
        onSelectCar={(carId) => {
          onUpdateSave({
            ...save,
            selectedCarId: carId,
          });
        }}
      />

      {/* AI Drivers Roster & Profiles (Level, XP, PESEL, Rank, Promote, Trip History) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-600" />
            Zatrudnieni kierowcy ({comp.drivers.length} / {curBase.maxDrivers})
          </h3>
          {t.ownedTrucks.length === 0 && (
            <span className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              Brak ciężarówek we flocie — kup lub wynajmij min. 1 ciężarówkę, aby zatrudnić kierowcę!
            </span>
          )}
        </div>

        {comp.drivers.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Nie zatrudniasz jeszcze żadnego kierowcy. Każdy zatrudniony kierowca wymaga wolnej kupionej, wyleasingowanej lub wynajętej ciężarówki.
          </p>
        ) : (
          <div className="space-y-3">
            {comp.drivers.map((drv) => {
              const lvl = drv.level ?? 1;
              const xp = drv.xp ?? 0;
              const xpNext = drv.xpToNextLevel ?? 200;
              const xpPct = Math.min(100, Math.round((xp / Math.max(1, xpNext)) * 100));
              const rankLabel = drv.rank || 'Kierowca';
              const assignedTrk = drv.assignedTruckUid
                ? t.ownedTrucks.find((x) => x.uid === drv.assignedTruckUid)
                : null;
              const historyList = drv.tripHistory || [];
              const showHistory = expandedDriverHistoryId === drv.id;

              return (
                <div
                  key={drv.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {drv.fullName} · {drv.age} lat
                        </p>
                        <span className="rounded bg-blue-600/15 text-blue-700 dark:text-blue-300 px-2 py-0.5 text-[10px] font-bold">
                          Poz. {lvl} · {rankLabel}
                        </span>
                        {drv.pesel && (
                          <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                            PESEL: {drv.pesel}
                          </span>
                        )}
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                            drv.status === 'active_route'
                              ? 'bg-emerald-600 text-white'
                              : drv.status === 'idle_no_truck'
                                ? 'bg-rose-600/15 text-rose-700 dark:text-rose-300'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {drv.status === 'active_route'
                            ? `W trasie (${drv.currentLocationLabel || 'Aktywny'})`
                            : drv.status === 'idle_no_truck'
                              ? 'Brak pojazdu!'
                              : 'Gotowy w bazie'}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-400">{drv.workHistoryNote}</p>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        <span>Skil: {drv.skillRating}/100</span>
                        <span>Eco: {drv.ecoDrivingRating}/100</span>
                        <span>Bezpieczeństwo: {drv.safetyRating ?? 78}/100</span>
                        <span>Ładunek: {drv.cargoCareRating ?? 78}/100</span>
                        <span>{drv.hasAdr ? 'ADR + C+E' : 'C+E'}</span>
                        <span>
                          Kursy: {drv.totalOrdersCompleted} ({drv.onTimeOrders ?? 0} na czas)
                        </span>
                        <span>Przychód: {formatPLN(drv.totalRevenueGenerated)}</span>
                      </div>

                      {/* XP bar */}
                      <div className="max-w-md space-y-1">
                        <div className="flex justify-between text-[10px] font-mono text-slate-500">
                          <span>Doświadczenie kierowcy (XP)</span>
                          <span>
                            {xp} / {xpNext} XP ({xpPct}%)
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div className="h-full bg-blue-600 transition-all" style={{ width: `${xpPct}%` }} />
                        </div>
                      </div>

                      {assignedTrk?.purchaseType === 'rented' &&
                        assignedTrk.rentalMeta &&
                        !assignedTrk.rentalMeta.otherDriverDeclared && (
                          <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                            ⚠️ Uwaga: Przypisana ciężarówka ({assignedTrk.plate}) została wynajęta bez opcji „Ktoś inny będzie korzystał” — kolizja tego kierowcy wywoła sprawę karną!
                          </p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={drv.assignedTruckUid || ''}
                        onChange={(e) => {
                          const val = e.target.value || null;
                          const res = assignAiDriverToTruck(save, drv.id, val);
                          onUpdateSave(res.nextState);
                          onNotify(res.ok ? 'ok' : 'err', res.message);
                        }}
                        className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                      >
                        <option value="">Brak przydzielonej ciężarówki</option>
                        {t.ownedTrucks.map((tr) => (
                          <option
                            key={tr.uid}
                            value={tr.uid}
                            disabled={Boolean(tr.assignedDriverId && tr.assignedDriverId !== drv.id)}
                          >
                            {tr.brand} {tr.plate} {tr.purchaseType === 'rented' ? '[NAJEM]' : ''}{' '}
                            {tr.assignedDriverId && tr.assignedDriverId !== drv.id ? '(zajęty)' : ''}
                          </option>
                        ))}
                      </select>

                      <div className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden text-xs font-mono">
                        <button
                          type="button"
                          onClick={() => onUpdateSave(updateAiDriverSalary(save, drv.id, drv.monthlySalaryPln - 500))}
                          className="px-2.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          -500
                        </button>
                        <span className="px-2.5 py-2 font-bold tabular-nums">{formatPLN(drv.monthlySalaryPln)}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateSave(updateAiDriverSalary(save, drv.id, drv.monthlySalaryPln + 500))}
                          className="px-2.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          +500
                        </button>
                      </div>

                      {lvl < 10 && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = promoteAiDriver(save, drv.id);
                            onUpdateSave(res.nextState);
                            onNotify(res.ok ? 'ok' : 'err', res.message);
                          }}
                          className="min-h-[40px] rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          Awansuj ({formatPLN(1200 + lvl * 450)})
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setExpandedDriverHistoryId(showHistory ? null : drv.id)}
                        className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Historia ({historyList.length})
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onUpdateSave(fireAiDriver(save, drv.id));
                          onNotify('ok', `Zwolniono kierowcę: ${drv.fullName}.`);
                        }}
                        className="min-h-[40px] rounded-lg border border-rose-300 dark:border-rose-800 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        Zwolnij
                      </button>
                    </div>
                  </div>

                  {showHistory && (
                    <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/60 space-y-1.5">
                      <p className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Historia ostatnich kursów pracownika:
                      </p>
                      {historyList.length === 0 ? (
                        <p className="text-[11px] text-slate-500">Kierowca nie ukończył jeszcze przydzielonych kursów.</p>
                      ) : (
                        <div className="space-y-1">
                          {historyList.slice(0, 6).map((h) => (
                            <div
                              key={h.id}
                              className="flex flex-wrap justify-between gap-2 text-[11px] font-mono bg-slate-50 dark:bg-slate-800/40 px-2.5 py-1.5 rounded"
                            >
                              <span>
                                {h.date} · {h.route} ({h.cargoLabel}, {h.distanceKm} km) · {h.onTime ? 'Na czas' : 'Opóźn.'}
                              </span>
                              <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                                Zysk: {formatPLN(h.netProfitPln)} · +{h.xpEarned} XP
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Recruitment Pool */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <UserPlus className="w-4 h-4 text-blue-600" />
            Kandydaci na rynku pracy kierowców ({comp.driverCandidates.length})
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {comp.driverCandidates.map((cand) => (
              <div
                key={cand.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 p-3.5 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {cand.fullName} · {cand.age} lat · {cand.experienceYears} lat doświadczenia
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">{cand.workHistoryNote}</p>
                  <p className="text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    Skil {cand.skillRating}% · Eco {cand.ecoDrivingRating}% · {cand.hasAdr ? 'ADR + C+E' : 'C+E'} · Oczekiwania: {formatPLN(cand.monthlySalaryPln)}/m.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = hireAiDriver(save, cand.id);
                    onUpdateSave(res.nextState);
                    onNotify(res.ok ? 'ok' : 'err', res.message);
                  }}
                  className="min-h-[40px] rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Zatrudnij
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Owned Trailers Management & Trailer Dealership */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Flota naczep i przyczep ({comp.trailers.length})
          </h3>

          {comp.trailers.length > 0 && (
            <div className="space-y-2">
              {comp.trailers.map((trl) => {
                const repCost = calculateTrailerRepairCost(save, trl);
                const tractors = t.ownedTrucks.filter((x) => !x.isSoloRigidTruck);
                return (
                  <div
                    key={trl.uid}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 p-3 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900 dark:text-slate-100">
                          {trl.name} <span className="font-mono text-blue-600 dark:text-blue-400">({trl.plate || 'Naczepa'})</span>
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">
                          Stan: <strong className={trl.conditionPct < 60 ? 'text-rose-600' : 'text-emerald-600'}>{Math.round(trl.conditionPct)}%</strong> · Zakup: {trl.purchaseDate}
                        </p>
                      </div>
                      <select
                        value={trl.assignedTruckUid || ''}
                        onChange={(e) => {
                          const res = assignTrailerToTruck(save, trl.uid, e.target.value || null);
                          onUpdateSave(res.nextState);
                          onNotify(res.ok ? 'ok' : 'err', res.message);
                        }}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-[11px]"
                      >
                        <option value="">Nieprzypisana (plac bazy)</option>
                        {tractors.map((trk) => (
                          <option key={trk.uid} value={trk.uid}>
                            Ciągnik: {trk.brand} {trk.plate}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const res = serviceCompanyTrailer(save, trl.uid, payMethod);
                          onUpdateSave(res.nextState);
                          onNotify(res.ok ? 'ok' : 'err', res.message);
                        }}
                        className="rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Serwis naczepy {repCost > 0 ? `(${formatPLN(repCost)})` : '(OK)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = sellCompanyTrailer(save, trl.uid);
                          onUpdateSave(res.nextState);
                          onNotify(res.ok ? 'ok' : 'err', res.message);
                        }}
                        className="rounded-md border border-rose-300 dark:border-rose-800 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer ml-auto"
                      >
                        Sprzedaj
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Salon naczep (firanki, chłodnie, cysterny, wywrotki, lawety):
            </h4>
            {(Object.keys(TRAILER_SPECS) as TrailerTypeId[]).map((tid) => {
              const spec = TRAILER_SPECS[tid];
              const ownedCount = comp.trailers.filter((tr) => tr.type === tid).length;
              return (
                <div
                  key={tid}
                  className="rounded-lg border border-slate-100 dark:border-slate-800 p-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 dark:text-slate-100 truncate">
                      {spec.name} {ownedCount > 0 ? `(posiadasz: ${ownedCount})` : ''}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 truncate">{spec.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = buyCompanyTrailer(save, tid, payMethod);
                      onUpdateSave(res.nextState);
                      onNotify(res.ok ? 'ok' : 'err', res.message);
                    }}
                    className="min-h-[38px] rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3 py-1.5 font-mono font-bold whitespace-nowrap cursor-pointer shrink-0"
                  >
                    {formatPLN(spec.buyPrice)}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Kontrakty spedycyjne dla floty AI
          </h3>
          {comp.activeContractTitle && (
            <div className="rounded-lg border border-emerald-400/50 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs">
              <p className="font-bold text-emerald-800 dark:text-emerald-300">
                Aktywny kontrakt: {comp.activeContractTitle}
              </p>
              <p className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                +{formatPLN(comp.activeContractDailyBonus)}/dzień · Pozostało dni: {comp.activeContractDaysLeft}
              </p>
            </div>
          )}
          <div className="space-y-2.5">
            {COMPANY_CONTRACTS.map((c) => (
              <div
                key={c.id}
                className="rounded-lg border border-slate-100 dark:border-slate-800 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <p className="font-bold text-slate-900 dark:text-slate-100">{c.title}</p>
                  <p className="text-slate-600 dark:text-slate-400">{c.description}</p>
                  <p className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
                    +{formatPLN(c.dailyBonus)} / dzień przez {c.days} dni (min. {c.minDrivers} aktywnych kierowców)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const activeDrivers = comp.drivers.filter((d) => d.assignedTruckUid).length;
                    if (activeDrivers < c.minDrivers) {
                      onNotify('err', `Ten kontrakt wymaga min. ${c.minDrivers} aktywnych kierowców z przydzielonymi ciężarówkami.`);
                      return;
                    }
                    const res = signCompanyContract(save, c.title, c.dailyBonus, c.days);
                    onUpdateSave(res.nextState);
                    onNotify(res.ok ? 'ok' : 'err', res.message);
                  }}
                  className="min-h-[40px] rounded-lg bg-blue-600 px-3.5 py-2 font-bold text-white hover:bg-blue-700 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Podpisz kontrakt
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
