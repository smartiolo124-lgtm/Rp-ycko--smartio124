import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Banknote,
  Briefcase,
  Calculator,
  Car,
  CheckCircle2,
  Clock,
  CreditCard,
  DoorOpen,
  Dumbbell,
  Eye,
  FileSearch,
  Fuel,
  Gauge,
  Gavel,
  Globe,
  Heart,
  Home,
  Info,
  KeyRound,
  Landmark,
  Laptop,
  Lock,
  MapPin,
  MessageCircle,
  MessageSquare,
  Newspaper,
  PhoneCall,
  RefreshCw,
  RotateCw,
  Search,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Tag,
  Truck,
  UserCheck,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { getBrandAsset } from '../../assets/cars/carAssetsRegistry';
import { calculateMonthlyInstallment, formatPLN, getExactAge } from '../../game/catalog';
import {
  calculateModelConfiguration,
  formatShowroomModelBasePrice,
  getOlxSellerPaymentBadge,
  OlxCarListing,
  resolveOlxSellerPaymentMethod,
  SHOWROOM_BRANDS,
  SHOWROOM_MODELS,
} from '../../game/cars';
import { Car2DThumbnail } from '../Car2DViewer';
import { VehicleSpecsSummaryCard } from '../VehicleSpecsSummaryCard';
import { HideoutView } from '../HideoutView';
import { RealEstatePanel } from '../RealEstatePanel';
import { Workplace2DShiftModal } from '../Workplace2DShiftModal';
import {
  executeOlxOneMonthWorkPayout,
  getOlxActiveEmployments,
  getOlxWorkDurationTier,
  getWorkMinigameLoyaltyBonus,
  OLX_WORK_DURATION_TIERS,
  OlxActiveEmploymentOption,
  OlxWorkDurationMinutes,
  WORK_MINIGAME_BONUS_STEP,
} from '../../game/olxWorkShift';
import { LegalDocumentModal } from '../LegalDocumentModal';
import { PhoneOlxJobsTab } from './PhoneOlxJobsTab';
import {
  isNewBrowserSiteKey,
  NEW_BROWSER_SITE_URLS,
  PhoneBrowserWebsites,
} from './PhoneBrowserWebsites';
import { EMobilityStoreView } from '../moto/EMobilityStoreView';
import { MotoCenterModal } from '../moto/MotoCenterModal';
import { PhoneUberDrivePortal } from './PhoneUberDrivePortal';
import { PhoneChauffeurSite } from './PhoneChauffeurSite';
import { PhoneDatingPortalApp } from './PhoneDatingPortalApp';
import {
  AUTOMOTIVE_PORTAL_URLS,
  ensureAutomotivePortalsState,
  isAutomotivePortalKey,
  isOwnedCarRental,
} from '../../game/automotiveWebPortals';
import { PhoneAutomotivePortalsView } from './PhoneAutomotivePortalsView';
import { PhoneUsedAuctions200View } from './PhoneUsedAuctions200View';
import { PhoneAutoCopartView } from './PhoneAutoCopartView';
import { EXTRA_GARAGE_SLOT_PRICE } from '../../game/realEstate';
import {
  acceptPlayerOlxSale,
  buyExtraGarageSlot,
  buyOlxCar,
  cancelPlayerOlxListing,
  getGarageCapacity,
  listOwnedCarOnOlx,
  purchaseOlxMechanicInspection,
  purchaseOlxVinCheck,
  refreshOlxUsedMarket,
  sellOwnedCarOnOlx,
  serviceOwnedCarTech,
} from '../../game/engine';
import {
  computeDamageStateRepairCost,
  hasCarCollisionOrMechanicalDamage,
} from '../../game/carService';
import { getPhoneById, PhoneModel } from '../../game/phones';
import { SaveGame } from '../../game/types';
import {
  USED_CAR_TIERS,
  UsedCarTier,
  VehicleConditionGrade,
} from '../../game/usedCars';
import {
  askOwnerPermissionToSitInside,
  AUTO_LOTS,
  type AutoLotId,
  buyKomisVehicleCash,
  ensureUsedCarMarketState,
  type KomisLotVehicle,
  refreshUsedCarMarket,
  submitKomisOnlineInstallments,
} from '../../game/usedCarMarketSystem';
import {
  cancelPendingVehicleOrder,
  getActivePendingVehicleOrders,
  getDealershipStockStatus,
  pickupReadyVehicleOrder,
} from '../../game/showroomOrdersSystem';
import { hasPlayerCatCLicense } from '../../game/truckingEngine';
import { askPartnerForAssetSaleConsent } from '../../game/datingPortal';
import { ActiveContactTarget } from './PhoneCommsApp';

function getConditionToneClass(grade?: VehicleConditionGrade): string {
  switch (grade) {
    case 'Idealny':
    case 'Bardzo dobry':
      return 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/12 border-emerald-500/25';
    case 'Dobry':
      return 'text-sky-700 dark:text-sky-400 bg-sky-500/12 border-sky-500/25';
    case 'Przeciętny':
    case 'Słaby':
      return 'text-amber-700 dark:text-amber-400 bg-amber-500/12 border-amber-500/25';
    case 'Bardzo zły':
    case 'Złom':
      return 'text-red-700 dark:text-red-400 bg-red-500/12 border-red-500/25';
    default:
      return 'text-slate-600 dark:text-slate-300 bg-slate-500/10 border-slate-500/20';
  }
}

// --- 1. OLX AUTA APP ---
interface PhoneOlxAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onOpenContact: (target: ActiveContactTarget, callMode: boolean) => void;
  onInspectOlxIn3D: (listing: OlxCarListing) => void;
}

export const PhoneOlxApp: React.FC<PhoneOlxAppProps> = ({
  save,
  onUpdateSave,
  onOpenContact,
  onInspectOlxIn3D,
}) => {
  const [mainSection, setMainSection] = useState<'cars' | 'jobs'>('cars');
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<'ALL' | 'VANS' | 'TRUCKS_C' | 'CARS' | UsedCarTier>('ALL');
  const [brandFilter, setBrandFilter] = useState<string>('ALL');
  const [minPriceFilter, setMinPriceFilter] = useState<string>('');
  const [maxPriceFilter, setMaxPriceFilter] = useState<string>('');
  const [minYearFilter, setMinYearFilter] = useState<string>('');
  const [maxYearFilter, setMaxYearFilter] = useState<string>('');
  const [maxMileageFilter, setMaxMileageFilter] = useState<string>('');
  const [fuelFilter, setFuelFilter] = useState<string>('ALL');
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'price_asc' | 'price_desc' | 'mileage' | 'year'>('price_asc');
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [askPrices, setAskPrices] = useState<Record<string, string>>({});
  const [olxWorkDurationMin, setOlxWorkDurationMin] = useState<OlxWorkDurationMinutes>(2);
  const [selectedOlxEmpKey, setSelectedOlxEmpKey] = useState<string>('');
  const [activeOlxWorkLaunch, setActiveOlxWorkLaunch] = useState<{
    emp: OlxActiveEmploymentOption;
    durationMin: OlxWorkDurationMinutes;
  } | null>(null);
  const [pendingPrivateCarBuyId, setPendingPrivateCarBuyId] = useState<string | null>(null);

  const latestSaveRef = useRef(save);
  latestSaveRef.current = save;

  const olxActiveEmployments = useMemo(() => getOlxActiveEmployments(save), [save]);
  const primaryOlxEmp = useMemo(() => {
    if (olxActiveEmployments.length === 0) return null;
    return (
      olxActiveEmployments.find((e) => e.key === selectedOlxEmpKey) ?? olxActiveEmployments[0]
    );
  }, [olxActiveEmployments, selectedOlxEmpKey]);
  const selectedOlxTier = useMemo(
    () => getOlxWorkDurationTier(olxWorkDurationMin),
    [olxWorkDurationMin]
  );

  const ageYears = getExactAge(save.birthDate, save.currentDate).years;
  const isAdult = ageYears >= 18;

  const listings = useMemo(() => {
    return (save.olxListings || []).filter((l) => !l.isPlayerListing);
  }, [save.olxListings]);

  const availableBrands = useMemo(() => {
    const set = new Set<string>();
    listings.forEach((l) => {
      if (l.config.brand) set.add(l.config.brand);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pl'));
  }, [listings]);

  const truckCatCCount = useMemo(
    () => listings.filter((l) => Boolean(l.isTruckCatC || l.config?.isTruckCatC)).length,
    [listings]
  );
  const vanCount = useMemo(
    () =>
      listings.filter(
        (l) => !l.isTruckCatC && !l.config?.isTruckCatC && Boolean(l.isDeliveryVan && !l.isPassengerVariant)
      ).length,
    [listings]
  );
  const passengerCount = Math.max(0, listings.length - vanCount - truckCatCCount);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (brandFilter !== 'ALL') count += 1;
    if (fuelFilter !== 'ALL') count += 1;
    if (minPriceFilter.trim()) count += 1;
    if (maxPriceFilter.trim()) count += 1;
    if (minYearFilter.trim()) count += 1;
    if (maxYearFilter.trim()) count += 1;
    if (maxMileageFilter.trim()) count += 1;
    return count;
  }, [brandFilter, fuelFilter, minPriceFilter, maxPriceFilter, minYearFilter, maxYearFilter, maxMileageFilter]);

  const resetAllFilters = () => {
    setQuery('');
    setTierFilter('ALL');
    setBrandFilter('ALL');
    setFuelFilter('ALL');
    setMinPriceFilter('');
    setMaxPriceFilter('');
    setMinYearFilter('');
    setMaxYearFilter('');
    setMaxMileageFilter('');
  };

  const selectedListing = useMemo(
    () => (selectedListingId ? listings.find((l) => l.id === selectedListingId) ?? null : null),
    [listings, selectedListingId]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const minP = minPriceFilter.trim() ? Number(minPriceFilter) : null;
    const maxP = maxPriceFilter.trim() ? Number(maxPriceFilter) : null;
    const minY = minYearFilter.trim() ? Number(minYearFilter) : null;
    const maxY = maxYearFilter.trim() ? Number(maxYearFilter) : null;
    const maxKm = maxMileageFilter.trim() ? Number(maxMileageFilter) : null;

    const list = listings.filter((l) => {
      const isCatCTruck = Boolean(l.isTruckCatC || l.config?.isTruckCatC);
      if (tierFilter === 'TRUCKS_C' && !isCatCTruck) return false;
      if (tierFilter === 'VANS' && (isCatCTruck || !l.isDeliveryVan || l.isPassengerVariant)) return false;
      if (tierFilter === 'CARS' && (isCatCTruck || (l.isDeliveryVan && !l.isPassengerVariant))) return false;
      if (typeof tierFilter === 'number' && l.tier !== tierFilter) return false;
      if (brandFilter !== 'ALL' && l.config.brand !== brandFilter) return false;
      if (fuelFilter !== 'ALL' && (l.fuelType ?? l.config.fuelType ?? 'Benzyna') !== fuelFilter) return false;
      if (minP !== null && Number.isFinite(minP) && l.currentPrice < minP) return false;
      if (maxP !== null && Number.isFinite(maxP) && l.currentPrice > maxP) return false;
      if (minY !== null && Number.isFinite(minY) && l.year < minY) return false;
      if (maxY !== null && Number.isFinite(maxY) && l.year > maxY) return false;
      if (maxKm !== null && Number.isFinite(maxKm) && l.mileageKm > maxKm) return false;
      if (!q) return true;
      return `${l.config.brand} ${l.config.modelName} ${l.generation ?? ''} ${l.city} ${l.year} ${l.config.engineLabel} ${l.fuelType ?? ''} ${l.gearbox ?? ''} ${l.cargoVariant ?? ''} ${l.truckBodyTypeLabel ?? ''} ${l.wheelbaseLabel ?? ''} ${isCatCTruck ? 'ciężarówka ciezarowka kat c solowka solówka 12t dmc bez naczepy' : l.isDeliveryVan ? 'dostawczy bus furgon' : 'osobowy'} ${l.isPassengerVariant ? 'wersja osobowa' : ''}`
        .toLowerCase()
        .includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_desc') return b.currentPrice - a.currentPrice;
      if (sortBy === 'mileage') return a.mileageKm - b.mileageKm;
      if (sortBy === 'year') return b.year - a.year;
      return a.currentPrice - b.currentPrice;
    });
  }, [
    listings,
    tierFilter,
    brandFilter,
    fuelFilter,
    minPriceFilter,
    maxPriceFilter,
    minYearFilter,
    maxYearFilter,
    maxMileageFilter,
    query,
    sortBy,
  ]);

  const handleRefreshMarket = () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setNotice(null);
    window.setTimeout(() => {
      onUpdateSave(refreshOlxUsedMarket(save, 15));
      setSelectedListingId(null);
      setIsRefreshing(false);
      setNotice({ ok: true, text: 'Odświeżono rynek — zaktualizowano ogłoszenia aut osobowych i dostawczych.' });
    }, 320);
  };

  const handleBuy = (listingId: string) => {
    setPendingPrivateCarBuyId(listingId);
  };

  const handleConfirmPrivateCarBuy = (signerName: string) => {
    if (!pendingPrivateCarBuyId) return;
    const listingId = pendingPrivateCarBuyId;
    const listing = save.olxListings.find((l) => l.id === listingId);
    setPendingPrivateCarBuyId(null);
    const res = buyOlxCar(save, listingId, { phoneOnlyNonCash: true });
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    const nextState: SaveGame = listing
      ? {
          ...res.nextState,
          signedLegalDocuments: [
            {
              id: `uks_${Date.now()}`,
              kind: 'vehicle_private_sale' as const,
              title: `Umowa kupna-sprzedaży: ${listing.config.brand} ${listing.config.modelName}`,
              counterparty: listing.sellerName,
              summary: `Rok ${listing.year} · ${listing.mileageKm.toLocaleString('pl-PL')} km · Cena ${formatPLN(listing.currentPrice)}`,
              amountPln: listing.currentPrice,
              signedDate: save.currentDate,
              signerName,
            },
            ...(res.nextState.signedLegalDocuments ?? []),
          ].slice(0, 40),
        }
      : res.nextState;
    onUpdateSave(nextState);
    setSelectedListingId(null);
    setNotice({
      ok: true,
      text: (res.message || 'Kupiono samochód z OLX!') + ' (Umowa kupna-sprzedaży podpisana)',
    });
  };

  const handleVinCheck = (listingId: string) => {
    const res = purchaseOlxVinCheck(save, listingId);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Odblokowano raport VIN.' });
  };

  const handleMechanicCheck = (listingId: string) => {
    const res = purchaseOlxMechanicInspection(save, listingId);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Przegląd mechanika zakończony.' });
  };

  const handleSellCar = (carId: string, defaultVal: number) => {
    const raw = Number(askPrices[carId] || defaultVal);
    const res = sellOwnedCarOnOlx(save, carId, raw);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Sprzedano auto na OLX!' });
  };

  const buildSellerTarget = (item: OlxCarListing): ActiveContactTarget => ({
    id: `olx_${item.id}`,
    contactName: `${item.sellerName} (${item.config.brand} ${item.config.modelName})`,
    phoneNumber: item.sellerPhone,
    role: 'olx_seller',
    listingId: item.id,
  });

  // =========================================================================
  // DETAILED LISTING VIEW ("SZCZEGÓŁY")
  // =========================================================================
  if (mainSection === 'cars' && selectedListing) {
    const item = selectedListing;
    const discounted = item.currentPrice < item.originalPrice;
    const sellerTarget = buildSellerTarget(item);
    const techCond = item.technicalCondition ?? 'Dobry';
    const visCond = item.visualCondition ?? 'Dobry';
    const vinCost = item.vinCheckPrice ?? 99;
    const mechCost = item.mechanicCheckPrice ?? 299;
    const rawSellerPayMethod = resolveOlxSellerPaymentMethod(item);
    const sellerPayMethod =
      rawSellerPayMethod === 'cash_only' ? 'bank_transfer' : rawSellerPayMethod;
    const payBadge = getOlxSellerPaymentBadge(sellerPayMethod);
    const bankBalance = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
    const canAffordListing = bankBalance >= item.currentPrice - 0.001;

    return (
      <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        {/* Sticky Detail Header */}
        <div className="px-3 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSelectedListingId(null);
              setNotice(null);
            }}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-2 -ml-1 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Wróć
          </button>
          <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tabular-nums">
            <span className="text-sky-700 dark:text-sky-400" title="Środki na koncie mBank">
              🏦 {formatPLN(bankBalance)}
            </span>
          </div>
        </div>

        {/* Scrollable Details Body */}
        <div className="flex-1 overflow-y-auto pb-4 space-y-3">
          {notice && (
            <div className="px-3 pt-2.5">
              <div
                className={`rounded-xl border px-3 py-2 text-[11px] flex items-center justify-between gap-2 ${
                  notice.ok
                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200'
                    : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200'
                }`}
              >
                <span>{notice.text}</span>
                <button type="button" onClick={() => setNotice(null)} className="shrink-0 opacity-70 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Clean Pure White Photo Frame */}
          <div className="bg-white border-b border-slate-200 dark:border-slate-800 relative">
            <div className="h-44 w-full flex items-center justify-center p-3">
              <Car2DThumbnail
                config={item.photoUrl ? { ...item.config, photoUrl: item.photoUrl } : item.config}
                className="w-full h-36"
              />
            </div>
            <button
              type="button"
              onClick={() => onInspectOlxIn3D(item)}
              className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-slate-900/85 text-white px-2.5 py-1 text-[10px] font-semibold backdrop-blur-xs hover:bg-slate-900 cursor-pointer"
            >
              <Eye className="w-3 h-3" />
              Podgląd 2D
            </button>
          </div>

          <div className="px-3 space-y-3">
            {/* Title & Price */}
            <div className="space-y-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {item.generation || `Rocznik ${item.year}`}
                  </p>
                  <h3 className="font-display text-base font-bold leading-tight text-slate-900 dark:text-white">
                    {item.config.brand} {item.config.modelName}
                  </h3>
                </div>
                <div className="text-right shrink-0">
                  {discounted && (
                    <p className="text-[10px] font-mono line-through text-slate-400 tabular-nums">
                      {formatPLN(item.originalPrice)}
                    </p>
                  )}
                  <p className="font-mono text-base font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {formatPLN(item.currentPrice)}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {item.city} · {item.sellerName}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenContact(sellerTarget, true)}
                  className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold cursor-pointer"
                >
                  <PhoneCall className="w-3 h-3" />
                  Zadzwoń
                </button>
              </div>
              {/* Seller Payment Method Requirement */}
              <div
                className={`mt-1.5 rounded-xl border px-2.5 py-2 text-[11px] flex items-center justify-between gap-2 ${
                  sellerPayMethod === 'bank_transfer'
                    ? 'border-sky-300 dark:border-sky-700/70 bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-200'
                    : 'border-indigo-300 dark:border-indigo-700/70 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  {sellerPayMethod === 'bank_transfer' ? (
                    <Landmark className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <CreditCard className="w-3.5 h-3.5 shrink-0" />
                  )}
                  {payBadge.label}
                </span>
              </div>
            </div>

            {!isAdult && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>Zakup auta odblokuje się po ukończeniu 18 lat (obecnie masz {ageYears} lat).</span>
              </div>
            )}

            {(item.isTruckCatC || item.config?.isTruckCatC) && !hasPlayerCatCLicense(save) && (
              <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>
                  Do jazdy tą ciężarówką (12 t DMC, bez naczepy) wymagane jest prawo jazdy <strong>kat. C</strong>. Możesz kupić ją do floty już teraz, a egzamin kat. C zdać w MORD lub w zakładce Transport ciężarowy.
                </span>
              </div>
            )}

            {/* Technical & Visual Condition (Independent 7-grade) */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Stan pojazdu
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div className={`rounded-lg border px-2.5 py-2 ${getConditionToneClass(techCond)}`}>
                  <p className="text-[10px] opacity-80">Stan techniczny</p>
                  <p className="text-xs font-bold mt-0.5">{techCond}</p>
                </div>
                <div className={`rounded-lg border px-2.5 py-2 ${getConditionToneClass(visCond)}`}>
                  <p className="text-[10px] opacity-80">Stan wizualny</p>
                  <p className="text-xs font-bold mt-0.5">{visCond}</p>
                </div>
              </div>
            </div>

            {/* Technical & Cargo Specifications (All 9 Required Fields) */}
            <VehicleSpecsSummaryCard
              brand={item.config.brand}
              modelName={item.config.modelName}
              year={item.year}
              pricePln={item.currentPrice}
              mileageKm={item.mileageKm}
              fuelType={item.fuelType ?? item.config.fuelType ?? 'Benzyna'}
              cargoVariant={item.cargoVariant ?? item.config.cargoVariant}
              isDeliveryVan={item.isDeliveryVan ?? item.config.isDeliveryVan}
              isPassengerVariant={item.isPassengerVariant ?? item.config.isPassengerVariant}
              isTruckCatC={Boolean(item.isTruckCatC ?? item.config.isTruckCatC)}
              truckBodyTypeLabel={item.truckBodyTypeLabel ?? item.config.truckBodyTypeLabel}
              wheelbaseLabel={item.wheelbaseLabel ?? item.config.wheelbaseLabel}
              requiredLicenseCategory={item.requiredLicenseCategory ?? item.config.requiredLicenseCategory}
              hasTrailer={item.hasTrailer ?? item.config.hasTrailer}
              cargoLengthM={item.cargoLengthM ?? item.config.cargoLengthM}
              cargoWidthM={item.cargoWidthM ?? item.config.cargoWidthM}
              cargoHeightM={item.cargoHeightM ?? item.config.cargoHeightM}
              cargoVolumeM3={item.cargoVolumeM3 ?? item.config.cargoVolumeM3}
              cargoSpecsApproximate={item.cargoSpecsApproximate ?? item.config.cargoSpecsApproximate}
              cargoCatalogVolumeNote={item.cargoCatalogVolumeNote ?? item.config.cargoCatalogVolumeNote}
              gvwKg={item.gvwKg ?? item.config.gvwKg}
              payloadKg={item.payloadKg ?? item.config.payloadKg}
              compact
              title="Dane techniczne i przestrzeń ładunkowa"
            />

            {/* Engine, Gearbox, Drive & Maintenance */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Napęd, wyposażenie nadwozia i utrzymanie
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
                <div className="flex justify-between py-1.5 gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Silnik</span>
                  <span className="font-semibold text-right">
                    {item.displacementCc ? `${item.displacementCc} cm³ · ` : ''}
                    {item.config.engineLabel}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500 dark:text-slate-400">Moc</span>
                  <span className="font-mono font-semibold tabular-nums">{item.config.hp} KM</span>
                </div>
                <div className="flex justify-between py-1.5 gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Skrzynia biegów</span>
                  <span className="font-semibold text-right">{item.gearbox || 'Manualna'}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500 dark:text-slate-400">Rodzaj napędu</span>
                  <span className="font-mono font-semibold">{item.config.drive}</span>
                </div>
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-slate-500 dark:text-slate-400">Kolor nadwozia</span>
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-slate-300 dark:border-slate-600"
                      style={{ backgroundColor: item.bodyColorHex || item.config.paintHex }}
                    />
                    {item.bodyColor || item.config.paintName || 'Fabryczny'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500 dark:text-slate-400">Utrzymanie (szac.)</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    ~{formatPLN(item.monthlyUpkeep)} / mies.
                  </span>
                </div>
              </div>
            </div>

            {/* History & Origin */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Historia i pochodzenie
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500 dark:text-slate-400">Pochodzenie</span>
                  <span className="font-semibold">{item.origin || 'Polska'}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500 dark:text-slate-400">Liczba właścicieli</span>
                  <span className="font-mono font-semibold tabular-nums">{item.ownersCount ?? 2}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500 dark:text-slate-400">Historia wypadkowa</span>
                  <span className="font-semibold">
                    {item.accidentHistory || 'Bezwypadkowy'}
                    {!item.vinChecked && <span className="text-slate-400 font-normal"> (wg opisu)</span>}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                {item.description}
              </p>
            </div>

            {/* Equipment */}
            {item.equipment && item.equipment.length > 0 && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Wyposażenie ({item.equipment.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {item.equipment.map((eq) => (
                    <span
                      key={eq}
                      className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:text-slate-200"
                    >
                      {eq}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* PAID VERIFICATION: SPRAWDŹ VIN & ZLEĆ PRZEGLĄD */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Weryfikacja przed zakupem
              </p>

              {/* 1. SPRAWDŹ VIN */}
              {!item.vinChecked ? (
                <button
                  type="button"
                  disabled={save.balance < vinCost}
                  onClick={() => handleVinCheck(item.id)}
                  className="w-full min-h-[44px] rounded-xl border border-indigo-300 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/40 px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-indigo-100/80 dark:hover:bg-indigo-950/70 disabled:opacity-45 cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileSearch className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-indigo-950 dark:text-indigo-100">SPRAWDŹ VIN</p>
                      <p className="text-[10px] text-indigo-700 dark:text-indigo-300">
                        Pełny raport szkód, pochodzenia i przebiegu
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300 shrink-0 tabular-nums">
                    {formatPLN(vinCost)}
                  </span>
                </button>
              ) : (
                item.vinReport && (
                  <div className="rounded-xl border border-indigo-200 dark:border-indigo-800/80 bg-indigo-50/50 dark:bg-indigo-950/30 p-2.5 space-y-2 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-bold text-indigo-800 dark:text-indigo-300">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        RAPORT VIN ZWERYFIKOWANY
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        {item.vinReport.vin}
                      </span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-200 leading-snug">{item.vinReport.summary}</p>
                    {item.vinReport.mileageDiscrepancyKm > 0 && (
                      <div className="rounded-lg bg-red-500/12 border border-red-500/30 px-2 py-1.5 text-[10px] font-semibold text-red-700 dark:text-red-300 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        Wykryto korektę licznika: +{item.vinReport.mileageDiscrepancyKm.toLocaleString('pl-PL')} km!
                      </div>
                    )}
                    {item.vinReport.accidentEvents.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">Odnotowane szkody:</p>
                        {item.vinReport.accidentEvents.map((ev, i) => (
                          <p key={i} className="text-[10px] text-amber-800 dark:text-amber-300">
                            • {ev}
                          </p>
                        ))}
                      </div>
                    )}
                    <div className="space-y-1 pt-1 border-t border-indigo-200/70 dark:border-indigo-800/50">
                      <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">Odczyty przebiegu:</p>
                      {item.vinReport.mileageTimeline.map((rec, i) => (
                        <div key={i} className="flex justify-between text-[10px] text-slate-600 dark:text-slate-400">
                          <span>{rec.year} · {rec.note}</span>
                          <span className="font-mono font-semibold tabular-nums">{rec.mileageKm.toLocaleString('pl-PL')} km</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              )}

              {/* 2. ZLEĆ PRZEGLĄD */}
              {!item.mechanicInspected ? (
                <button
                  type="button"
                  disabled={save.balance < mechCost}
                  onClick={() => handleMechanicCheck(item.id)}
                  className="w-full min-h-[44px] rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/40 px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-amber-100/80 dark:hover:bg-amber-950/70 disabled:opacity-45 cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Wrench className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-amber-950 dark:text-amber-100">ZLEĆ PRZEGLĄD</p>
                      <p className="text-[10px] text-amber-700 dark:text-amber-300">
                        Raport mechanika, lista usterek i koszt naprawy
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-300 shrink-0 tabular-nums">
                    {formatPLN(mechCost)}
                  </span>
                </button>
              ) : (
                item.mechanicReport && (
                  <div className="rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/50 dark:bg-amber-950/30 p-2.5 space-y-2 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        RAPORT MECHANIKA
                      </span>
                      <span className="font-mono text-[10px] font-bold text-amber-900 dark:text-amber-200 tabular-nums">
                        Naprawa: {formatPLN(item.mechanicReport.estimatedRepairCost)}
                      </span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-200 leading-snug">
                      {item.mechanicReport.mechanicVerdict}
                    </p>
                    {item.mechanicReport.faults.length > 0 ? (
                      <div className="space-y-1 pt-1 border-t border-amber-200/70 dark:border-amber-800/50">
                        {item.mechanicReport.faults.map((f) => (
                          <div key={f.id} className="flex items-start justify-between gap-2 text-[10px]">
                            <span className="text-slate-700 dark:text-slate-300">
                              <strong className="text-slate-900 dark:text-white">{f.area}:</strong> {f.description}
                            </span>
                            <span className="font-mono font-semibold text-red-600 dark:text-red-400 shrink-0 tabular-nums">
                              {formatPLN(f.repairCost)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                        ✓ Brak wykrytych usterek wymagających naprawy.
                      </p>
                    )}
                    <div className="flex items-center justify-between pt-1 border-t border-amber-200/70 dark:border-amber-800/50 text-[10px]">
                      <span className="text-slate-600 dark:text-slate-300">Sugerowana oferta do negocjacji:</span>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {formatPLN(item.mechanicReport.recommendedOfferPrice)}
                      </span>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        {/* Sticky Thumb-Zone Bottom CTA Bar */}
        <div className="p-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenContact(sellerTarget, false)}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            NEGOCJUJ
          </button>
          <button
            type="button"
            disabled={!isAdult || !canAffordListing}
            onClick={() => handleBuy(item.id)}
            title={
              !canAffordListing
                ? `Brak środków w mBank (${formatPLN(bankBalance)} / ${formatPLN(item.currentPrice)})`
                : payBadge.label
            }
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white disabled:opacity-40 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            {isAdult ? `Kup teraz (${formatPLN(item.currentPrice)})` : 'OD 18 LAT'}
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN OLX HEADER (MOTORYZACJA + PRACA) & BODY
  // =========================================================================
  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <div className="px-3 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-display text-sm font-bold leading-tight text-teal-700 dark:text-teal-400">
              OLX
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Ogłoszenia lokalne · Motoryzacja i Praca
            </p>
          </div>
          {mainSection === 'cars' && (
            <button
              type="button"
              onClick={handleRefreshMarket}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-emerald-600 px-2.5 py-1.5 text-[10px] font-bold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
              ODŚWIEŻ RYNEK
            </button>
          )}
        </div>

        {/* Top-level OLX Category Switcher: Motoryzacja (Auta) vs Praca */}
        <div className="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => {
              setMainSection('cars');
              setNotice(null);
            }}
            className={`min-h-[36px] rounded-lg px-2 py-1.5 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              mainSection === 'cars'
                ? 'bg-teal-600 text-white shadow-xs font-bold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Car className="w-3.5 h-3.5 shrink-0" />
            <span>Motoryzacja (Auta)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMainSection('jobs');
              setSelectedListingId(null);
              setNotice(null);
            }}
            className={`min-h-[36px] rounded-lg px-2 py-1.5 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              mainSection === 'jobs'
                ? 'bg-teal-600 text-white shadow-xs font-bold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 shrink-0" />
            <span>Praca</span>
          </button>
        </div>

        {mainSection === 'cars' && (
          <>
            <div className="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setTab('buy')}
                className={`rounded-md py-1 cursor-pointer ${
                  tab === 'buy'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Ogłoszenia ({listings.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('sell')}
                className={`rounded-md py-1 cursor-pointer ${
                  tab === 'sell'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Sprzedaj ({(save.ownedCars || []).filter((c) => !c.confiscatedByPolice).length})
              </button>
            </div>

            {tab === 'buy' && (
              <div className="space-y-1.5">
                <div className="flex gap-1.5">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Model, marka, silnik, bus..."
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-8 pr-2 py-1.5 text-[11px] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFilters((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[10px] font-semibold cursor-pointer ${
                      showFilters || activeFilterCount > 0
                        ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    Filtry{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                  </button>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-1.5 py-1.5 text-[10px] font-medium text-slate-700 dark:text-slate-200 focus:outline-none"
                  >
                    <option value="price_asc">Cena ↑</option>
                    <option value="price_desc">Cena ↓</option>
                    <option value="mileage">Przebieg ↑</option>
                    <option value="year">Rocznik ↓</option>
                  </select>
                </div>

                {showFilters && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/90 p-2 space-y-1.5 text-[10px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Filtrowanie ogłoszeń OLX
                      </span>
                      {(activeFilterCount > 0 || query || tierFilter !== 'ALL') && (
                        <button
                          type="button"
                          onClick={resetAllFilters}
                          className="text-teal-700 dark:text-teal-400 font-semibold hover:underline cursor-pointer"
                        >
                          Wyczyść filtry
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="space-y-0.5 col-span-2">
                        <span className="text-[9px] text-slate-500 dark:text-slate-400 font-semibold">Marka pojazdu</span>
                        <select
                          value={brandFilter}
                          onChange={(e) => setBrandFilter(e.target.value)}
                          className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-medium focus:outline-none"
                        >
                          <option value="ALL">Wszystkie marki ({listings.length})</option>
                          {availableBrands.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-0.5">
                        <span className="text-[9px] text-slate-500 dark:text-slate-400 font-semibold">Cena od (PLN)</span>
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          placeholder="np. 30000"
                          value={minPriceFilter}
                          onChange={(e) => setMinPriceFilter(e.target.value)}
                          className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-mono focus:outline-none"
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="text-[9px] text-slate-500 dark:text-slate-400 font-semibold">Cena do (PLN)</span>
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          placeholder="np. 120000"
                          value={maxPriceFilter}
                          onChange={(e) => setMaxPriceFilter(e.target.value)}
                          className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-mono focus:outline-none"
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="text-[9px] text-slate-500 dark:text-slate-400 font-semibold">Rocznik od</span>
                        <input
                          type="number"
                          min={1985}
                          max={2026}
                          placeholder="np. 2012"
                          value={minYearFilter}
                          onChange={(e) => setMinYearFilter(e.target.value)}
                          className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-mono focus:outline-none"
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="text-[9px] text-slate-500 dark:text-slate-400 font-semibold">Rocznik do</span>
                        <input
                          type="number"
                          min={1985}
                          max={2026}
                          placeholder="np. 2023"
                          value={maxYearFilter}
                          onChange={(e) => setMaxYearFilter(e.target.value)}
                          className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-mono focus:outline-none"
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="text-[9px] text-slate-500 dark:text-slate-400 font-semibold">Rodzaj paliwa</span>
                        <select
                          value={fuelFilter}
                          onChange={(e) => setFuelFilter(e.target.value)}
                          className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-medium focus:outline-none"
                        >
                          <option value="ALL">Wszystkie paliwa</option>
                          <option value="Elektryczny">⚡ Elektryczny (EV)</option>
                          <option value="Diesel">Diesel</option>
                          <option value="Benzyna">Benzyna</option>
                          <option value="Hybryda">Hybryda</option>
                          <option value="Benzyna + LPG">Benzyna + LPG</option>
                        </select>
                      </label>
                      <label className="space-y-0.5">
                        <span className="text-[9px] text-slate-500 dark:text-slate-400 font-semibold">Przebieg max (km)</span>
                        <input
                          type="number"
                          min={0}
                          step={10000}
                          placeholder="np. 250000"
                          value={maxMileageFilter}
                          onChange={(e) => setMaxMileageFilter(e.target.value)}
                          className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-mono focus:outline-none"
                        />
                      </label>
                    </div>
                  </div>
                )}

                <div className="flex gap-1 overflow-x-auto pb-0.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setTierFilter('ALL')}
                    className={`rounded-md px-2 py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                      tierFilter === 'ALL'
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Wszystkie ({listings.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTierFilter('VANS')}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                      tierFilter === 'VANS'
                        ? 'bg-teal-700 text-white font-semibold'
                        : 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
                    }`}
                  >
                    <Truck className="w-3 h-3" />
                    Dostawcze ({vanCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTierFilter('TRUCKS_C')}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                      tierFilter === 'TRUCKS_C'
                        ? 'bg-blue-700 text-white font-semibold'
                        : 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                    }`}
                  >
                    <Truck className="w-3 h-3" />
                    Ciężarówki kat. C ({truckCatCCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTierFilter('CARS')}
                    className={`rounded-md px-2 py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                      tierFilter === 'CARS'
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Osobowe ({passengerCount})
                  </button>
                  {USED_CAR_TIERS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTierFilter(t.id)}
                      className={`rounded-md px-2 py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                        tierFilter === t.id
                          ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {t.shortLabel}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {mainSection === 'jobs' ? (
        <div className="flex-1 min-h-0 overflow-hidden">
          <PhoneOlxJobsTab
            save={save}
            onUpdateSave={onUpdateSave}
            selectedDurationMinutes={olxWorkDurationMin}
            onSelectDurationMinutes={setOlxWorkDurationMin}
            onStartOlxWorkMonth={(emp, minutes) =>
              setActiveOlxWorkLaunch({ emp, durationMin: minutes })
            }
          />
        </div>
      ) : (
        /* Body (Motoryzacja) */
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {primaryOlxEmp && (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-gradient-to-br from-emerald-50 to-teal-50/70 dark:from-emerald-950/60 dark:to-teal-950/40 p-2.5 space-y-2 shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 text-white px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide">
                    <Briefcase className="w-2.5 h-2.5" />
                    Praca 1 mies.
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-300 truncate">
                    {primaryOlxEmp.employer}
                  </span>
                </div>
                <div className="mt-1 text-xs font-bold text-slate-900 dark:text-white truncate">
                  {primaryOlxEmp.title}
                </div>
                {(() => {
                  const lb = getWorkMinigameLoyaltyBonus(save.completedWorkMinigames);
                  const totalEstPct = selectedOlxTier.totalExtraPct + lb.bonusPct;
                  return (
                    <>
                      <div className="text-[10px] text-slate-600 dark:text-slate-300">
                        Podstawa: <span className="font-mono font-semibold">{formatPLN(primaryOlxEmp.baseMonthlyNetPln)}</span>
                        {totalEstPct > 0 && (
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                            {' '}
                            → z premią i bonusami:{' '}
                            <span className="font-mono">
                              {formatPLN(
                                Math.round(
                                  primaryOlxEmp.baseMonthlyNetPln * (1 + totalEstPct / 100)
                                )
                              )}
                            </span>
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[9.5px] text-teal-800 dark:text-teal-300 font-semibold">
                        <span>
                          Minigierki: <strong className="font-mono">{lb.completedCount}</strong> · Bonus:{' '}
                          <strong className="font-mono text-emerald-700 dark:text-emerald-400">+{lb.bonusPct}%</strong>{' '}
                          (co {WORK_MINIGAME_BONUS_STEP} gier +5%)
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          · {lb.remainingToNext} do +{lb.nextBonusPct}%
                        </span>
                      </div>
                    </>
                  );
                })()}
              </div>
              <button
                type="button"
                onClick={() =>
                  setActiveOlxWorkLaunch({
                    emp: primaryOlxEmp,
                    durationMin: olxWorkDurationMin,
                  })
                }
                className="shrink-0 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 text-[11px] font-bold shadow-xs cursor-pointer whitespace-nowrap"
              >
                Praca 1 mies.
              </button>
            </div>

            {olxActiveEmployments.length > 1 && (
              <div className="flex gap-1 overflow-x-auto pb-0.5">
                {olxActiveEmployments.map((emp) => (
                  <button
                    key={emp.key}
                    type="button"
                    onClick={() => setSelectedOlxEmpKey(emp.key)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border ${
                      emp.key === primaryOlxEmp.key
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white/80 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 border-emerald-200 dark:border-emerald-800'
                    }`}
                  >
                    {emp.employer}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Clock className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  Czas minigierki w pracy (przelew na konto po ukończeniu):
                </span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  {selectedOlxTier.badgeText}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {OLX_WORK_DURATION_TIERS.map((tier) => {
                  const active = tier.minutes === olxWorkDurationMin;
                  return (
                    <button
                      key={tier.minutes}
                      type="button"
                      onClick={() => setOlxWorkDurationMin(tier.minutes)}
                      className={`rounded-lg border px-1 py-1 text-center transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-600 border-emerald-600 text-white font-bold shadow-xs'
                          : 'bg-white/90 dark:bg-slate-900/80 border-emerald-200 dark:border-emerald-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/60'
                      }`}
                    >
                      <div className="text-[10px] leading-tight">{tier.minutes} min</div>
                      <div
                        className={`text-[8px] leading-tight mt-0.5 ${
                          active ? 'text-emerald-100' : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {tier.minutes === 2 ? 'Podstawa' : `+${tier.totalExtraPct}%`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {notice && (
          <div
            className={`rounded-xl border px-3 py-2 text-[11px] flex items-center justify-between gap-2 ${
              notice.ok
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200'
                : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200'
            }`}
          >
            <span>{notice.text}</span>
            <button type="button" onClick={() => setNotice(null)} className="shrink-0 opacity-70 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {!isAdult && tab === 'buy' && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
            <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              Masz {ageYears} lat — możesz przeglądać auta, sprawdzać VIN i negocjować, a zakup odblokuje się po 18. urodzinach.
            </span>
          </div>
        )}

        {tab === 'buy' ? (
          filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Brak pasujących ogłoszeń
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Zmień filtry lub kliknij „ODŚWIEŻ RYNEK”, aby wylosować nową pulę 15 aut.
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const discounted = item.currentPrice < item.originalPrice;
              const sellerTarget = buildSellerTarget(item);
              const techCond = item.technicalCondition ?? 'Dobry';
              const visCond = item.visualCondition ?? 'Dobry';
              const rawSellerPayMethod = resolveOlxSellerPaymentMethod(item);
              const sellerPayMethod =
                rawSellerPayMethod === 'cash_only' ? 'bank_transfer' : rawSellerPayMethod;
              const payBadge = getOlxSellerPaymentBadge(sellerPayMethod);
              const bankBal =
                typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
              const canAffordItem = bankBal >= item.currentPrice - 0.001;

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs"
                >
                  {/* Pure white studio photo container */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedListingId(item.id);
                      setNotice(null);
                    }}
                    className="relative w-full h-32 bg-white border-b border-slate-100 dark:border-slate-800 flex items-center justify-center p-2.5 cursor-pointer group"
                  >
                    <Car2DThumbnail
                      config={item.photoUrl ? { ...item.config, photoUrl: item.photoUrl } : item.config}
                      className="w-full h-24 transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                    <span
                      className={`absolute top-2 left-2 rounded-md border px-1.5 py-0.5 text-[9px] font-bold shadow-xs ${
                        sellerPayMethod === 'bank_transfer'
                          ? 'border-sky-300 bg-sky-50/95 text-sky-800'
                          : 'border-indigo-300 bg-indigo-50/95 text-indigo-800'
                      }`}
                    >
                      {sellerPayMethod === 'bank_transfer'
                        ? '🏦 Przelew 100%'
                        : '💳 Karta'}
                    </span>
                    {(item.vinChecked || item.mechanicInspected) && (
                      <span className="absolute top-2 right-2 rounded-md bg-indigo-600 text-white px-1.5 py-0.5 text-[9px] font-bold">
                        {item.vinChecked && item.mechanicInspected
                          ? 'VIN + Mechanik'
                          : item.vinChecked
                          ? 'VIN ✓'
                          : 'Przegląd ✓'}
                      </span>
                    )}
                  </button>

                  <div className="p-3 space-y-2">
                    {/* Name + Price */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex items-start gap-2">
                        {getBrandAsset(item.config.brand).logoUrl && (
                          <img
                            src={getBrandAsset(item.config.brand).logoUrl}
                            alt={item.config.brand}
                            className="w-6 h-6 object-contain rounded-sm bg-white p-0.5 border border-slate-200 dark:border-slate-700 shrink-0 mt-0.5"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {item.config.brand} {item.config.modelName}
                            </p>
                            {item.fuelType === 'Elektryczny' && (
                              <span className="rounded bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 px-1 py-0.2 text-[8px] font-bold uppercase shrink-0">
                                ⚡ Elektryczny
                              </span>
                            )}
                            {(item.isTruckCatC || item.config?.isTruckCatC) ? (
                              <>
                                <span className="rounded bg-blue-600/15 text-blue-700 dark:text-blue-300 px-1 py-0.2 text-[8px] font-bold uppercase shrink-0">
                                  Kat. C · Bez naczepy
                                </span>
                                {(item.truckBodyTypeLabel || item.cargoVariant) && (
                                  <span className="rounded bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200 px-1 py-0.2 text-[8px] font-semibold shrink-0">
                                    {item.truckBodyTypeLabel || item.cargoVariant}
                                  </span>
                                )}
                              </>
                            ) : item.isPassengerVariant ? (
                              <span className="rounded bg-amber-600/15 text-amber-700 dark:text-amber-300 px-1 py-0.2 text-[8px] font-bold uppercase shrink-0">
                                Wersja osobowa
                              </span>
                            ) : item.isDeliveryVan ? (
                              <span className="rounded bg-teal-600/15 text-teal-700 dark:text-teal-300 px-1 py-0.2 text-[8px] font-bold uppercase shrink-0">
                                Dostawczy
                              </span>
                            ) : null}
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {item.generation || item.year} · {item.city}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        {discounted && (
                          <p className="text-[9px] font-mono line-through text-slate-400 tabular-nums">
                            {formatPLN(item.originalPrice)}
                          </p>
                        )}
                        <p className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {formatPLN(item.currentPrice)}
                        </p>
                      </div>
                    </div>

                    {/* Key Technical Row */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                      <span>{item.year} r.</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Gauge className="w-2.5 h-2.5 text-slate-400" />
                        {item.mileageKm.toLocaleString('pl-PL')} km
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Fuel className="w-2.5 h-2.5 text-slate-400" />
                        {item.displacementCc ? `${item.displacementCc} cm³ ` : ''}
                        {item.fuelType || 'Benzyna'}
                      </span>
                      <span>·</span>
                      <span>{item.config.hp} KM</span>
                    </div>

                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {item.config.engineLabel} · {item.gearbox || 'Manualna'} · Napęd {item.config.drive}
                    </p>

                    {((item.isDeliveryVan && !item.isPassengerVariant) || item.isTruckCatC || item.config?.isTruckCatC) &&
                      (typeof item.gvwKg === 'number' ||
                        typeof item.payloadKg === 'number' ||
                        typeof item.cargoVolumeM3 === 'number') && (
                        <div className="rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/50 px-2 py-1.5 text-[10px] font-mono text-slate-700 dark:text-slate-200 space-y-0.5 tabular-nums">
                          <div className="flex flex-wrap items-center justify-between gap-x-2">
                            {typeof item.gvwKg === 'number' && (
                              <span>DMC: <strong>{item.gvwKg.toLocaleString('pl-PL')} kg</strong></span>
                            )}
                            {typeof item.payloadKg === 'number' && (
                              <span>Ład.: <strong>{item.payloadKg.toLocaleString('pl-PL')} kg</strong></span>
                            )}
                            {typeof item.cargoVolumeM3 === 'number' && (
                              <span>
                                Paka:{' '}
                                <strong>
                                  {item.cargoSpecsApproximate ? 'ok. ' : ''}
                                  {item.cargoVolumeM3.toFixed(2).replace('.', ',')} m³
                                </strong>
                              </span>
                            )}
                          </div>
                          <div className="text-[9px] text-slate-500 dark:text-slate-400">
                            {typeof item.cargoLengthM === 'number' &&
                            typeof item.cargoWidthM === 'number' &&
                            typeof item.cargoHeightM === 'number'
                              ? `D×S×W: ${item.cargoSpecsApproximate ? 'ok. ' : ''}${item.cargoLengthM.toFixed(2).replace('.', ',')} × ${item.cargoWidthM.toFixed(2).replace('.', ',')} × ${item.cargoHeightM.toFixed(2).replace('.', ',')} m`
                              : 'Wymiary paki orientacyjne (brak dokładnych D×S×W)'}
                            {item.wheelbaseLabel ? ` · Oś: ${item.wheelbaseLabel}` : ''}
                          </div>
                        </div>
                      )}

                    {(item.isTruckCatC || item.config?.isTruckCatC) && !hasPlayerCatCLicense(save) && (
                      <p className="text-[9px] font-semibold text-amber-700 dark:text-amber-300">
                        ⚠️ Do prowadzenia wymagane prawo jazdy kat. C (zakup dostępny).
                      </p>
                    )}

                    {/* Independent Tech / Visual Conditions */}
                    <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                      <div className={`rounded-md border px-2 py-1 truncate ${getConditionToneClass(techCond)}`}>
                        Tech: <span className="font-bold">{techCond}</span>
                      </div>
                      <div className={`rounded-md border px-2 py-1 truncate ${getConditionToneClass(visCond)}`}>
                        Wiz: <span className="font-bold">{visCond}</span>
                      </div>
                    </div>

                    {/* 3 Clean Action Buttons */}
                    <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedListingId(item.id);
                          setNotice(null);
                        }}
                        className="min-h-[36px] inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-[10px] font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Info className="w-3 h-3" />
                        SZCZEGÓŁY
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenContact(sellerTarget, false)}
                        className="min-h-[36px] inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <MessageCircle className="w-3 h-3" />
                        NEGOCJUJ
                      </button>
                      <button
                        type="button"
                        disabled={!isAdult || !canAffordItem}
                        title={
                          !isAdult
                            ? 'Zakup od 18 roku życia'
                            : !canAffordItem
                            ? `Brakuje środków w mBanku (${formatPLN(bankBal)} / ${formatPLN(item.currentPrice)}).`
                            : `Forma płatności w aplikacji: ${payBadge.label}`
                        }
                        onClick={() => handleBuy(item.id)}
                        className="min-h-[36px] inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[10px] font-bold text-white disabled:opacity-40 cursor-pointer"
                      >
                        <ShoppingBag className="w-3 h-3" />
                        {!isAdult ? '18+' : 'Kup teraz'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )
        ) : (
          <div className="space-y-3">
            {/* Active Player Listings on OLX */}
            {(save.olxListings || []).some((l) => l.isPlayerListing) && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  Twoje aktywne ogłoszenia na OLX
                </p>
                {(save.olxListings || [])
                  .filter((l) => l.isPlayerListing)
                  .map((pl) => (
                    <div
                      key={pl.id}
                      className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 p-3 space-y-2"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <p className="text-xs font-semibold">
                            {pl.config.brand} {pl.config.modelName} ({pl.year})
                          </p>
                          <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            {pl.mileageKm.toLocaleString('pl-PL')} km · Zainteresowany kupiec online
                          </p>
                        </div>
                        <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {formatPLN(pl.currentPrice)}
                        </span>
                      </div>

                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const res = acceptPlayerOlxSale(save, pl.id);
                            if (res.error) setNotice({ ok: false, text: res.error });
                            else {
                              onUpdateSave(res.nextState);
                              setNotice({ ok: true, text: res.message || 'Sprzedano auto kupcowi z OLX!' });
                            }
                          }}
                          className="flex-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                        >
                          Sprzedaj kupcowi ({formatPLN(pl.currentPrice)})
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateSave(cancelPlayerOlxListing(save, pl.id))}
                          className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-[11px] text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Wycofaj
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}

            {(save.ownedCars || []).filter((c) => !c.confiscatedByPolice && !isOwnedCarRental(save, c)).length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
                Nie masz obecnie żadnego dostępnego własnego samochodu do sprzedaży (pojazdy wynajęte i zarekwirowane są wyłączone ze sprzedaży).
              </div>
            ) : (
              (save.ownedCars || [])
                .filter((c) => !c.confiscatedByPolice && !isOwnedCarRental(save, c))
                .map((car) => {
                const val = askPrices[car.id] ?? String(car.currentValue);
                const alreadyListed = (save.olxListings || []).some(
                  (l) => l.isPlayerListing && l.playerCarId === car.id
                );
                return (
                  <div
                    key={car.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-16 h-11 rounded-lg bg-white border border-slate-200 dark:border-slate-700 flex items-center justify-center p-1 shrink-0 overflow-hidden">
                        <Car2DThumbnail config={car.config} className="w-full h-full" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">
                          {car.config.brand} {car.config.modelName} ({car.year})
                        </p>
                        <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          {car.plateNumber} · {car.mileageKm.toLocaleString('pl-PL')} km · Wycena: {formatPLN(car.currentValue)}
                        </p>
                      </div>
                    </div>

                    {car.isStolenUnregistered ? (
                      <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-2 text-[10px] font-semibold text-rose-600 dark:text-rose-300">
                        🚫 Pojazd skradziony — sprzedaż przez OLX zablokowana. Aby go sprzedać, musisz posiadać własną Dziuple poza miastem (wypłata 30%–60% wartości).
                      </div>
                    ) : car.sharedPartnerProfileId && !car.partnerSaleApproved ? (
                      <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-2 flex items-center justify-between gap-2">
                        <div className="text-[10px] font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-1.5 min-w-0">
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Współwłasność: {car.sharedPartnerName || 'partner'} — sprzedaż wymaga zgody.
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const res = askPartnerForAssetSaleConsent(
                              save,
                              car.sharedPartnerProfileId!,
                              'car',
                              car.id
                            );
                            onUpdateSave(res.nextState);
                            setNotice({ ok: res.approved, text: res.feedback });
                          }}
                          className="shrink-0 rounded-md bg-amber-600 hover:bg-amber-700 text-white px-2 py-1 text-[10px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          Poproś o zgodę
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1000}
                          step={500}
                          value={val}
                          onChange={(e) => setAskPrices((prev) => ({ ...prev, [car.id]: e.target.value }))}
                          className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1.5 font-mono text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const raw = Number(askPrices[car.id] || car.currentValue);
                            const res = listOwnedCarOnOlx(save, car.id, raw);
                            if (res.error) setNotice({ ok: false, text: res.error });
                            else {
                              onUpdateSave(res.nextState);
                              setNotice({ ok: true, text: res.message || 'Wystawiono ogłoszenie OLX!' });
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                        >
                          {alreadyListed ? 'Zmień cenę' : 'Wystaw'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSellCar(car.id, car.currentValue)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
                        >
                          <Tag className="w-3 h-3" />
                          Sprzedaj
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
      )}

      {activeOlxWorkLaunch && (
        <Workplace2DShiftModal
          jobId={activeOlxWorkLaunch.emp.workplace2dJobId}
          save={save}
          onUpdateSave={onUpdateSave}
          customTitle={`${activeOlxWorkLaunch.emp.title} · Praca 1 mies.`}
          customEmployer={activeOlxWorkLaunch.emp.employer}
          basePayPln={activeOlxWorkLaunch.emp.baseMonthlyNetPln}
          payUnitLabel="za 1 mies."
          scheduleLabel={activeOlxWorkLaunch.emp.scheduleLabel}
          allowCancel={true}
          durationChoiceEnabled={true}
          initialDurationMinutes={activeOlxWorkLaunch.durationMin}
          onAutoBankTransfer={(result, selectedMinutes) => {
            const payoutRes = executeOlxOneMonthWorkPayout(
              latestSaveRef.current,
              activeOlxWorkLaunch.emp,
              { selectedMinutes, result }
            );
            if (!payoutRes.error) {
              latestSaveRef.current = payoutRes.nextState;
              onUpdateSave(payoutRes.nextState);
              setNotice({ ok: true, text: payoutRes.message });
            } else {
              setNotice({ ok: false, text: payoutRes.error });
            }
            return {
              totalPaidPln: payoutRes.totalPaidPln,
              premiaPln: payoutRes.premiaPln,
              dodatkiPln: payoutRes.dodatkiPln,
              loyaltyBonusPct: payoutRes.loyaltyBonusPct,
              loyaltyBonusPln: payoutRes.loyaltyBonusPln,
              completedWorkMinigames: payoutRes.completedWorkMinigames,
              paidInCash: payoutRes.paidInCash,
              error: payoutRes.error,
            };
          }}
          onFinish={() => setActiveOlxWorkLaunch(null)}
          onCancel={() => setActiveOlxWorkLaunch(null)}
        />
      )}

      {pendingPrivateCarBuyId && (() => {
        const listing = save.olxListings.find((l) => l.id === pendingPrivateCarBuyId);
        if (!listing) return null;
        return (
          <LegalDocumentModal
            kind="vehicle_private_sale"
            dateISO={save.currentDate}
            playerName={save.playerName}
            playerPesel={save.pesel}
            playerIban={save.iban}
            sellerName={listing.sellerName}
            sellerCity={listing.city}
            vehicleLabel={`${listing.config.brand} ${listing.config.modelName}`}
            vehicleYear={listing.year}
            vehicleMileageKm={listing.mileageKm}
            vehicleEngineLabel={listing.config.engineLabel}
            vehicleVin={`WBA${listing.id.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 14).padEnd(14, '7')}`}
            pricePln={listing.currentPrice}
            paymentMethodLabel="Przelew / BLIK (transakcja bezgotówkowa)"
            onConfirm={(payload) => handleConfirmPrivateCarBuy(payload.signerName)}
            onCancel={() => setPendingPrivateCarBuyId(null)}
          />
        );
      })()}
    </div>
  );
};

// --- 2. "INTERNET" MOBILE BROWSER APP (Dark Search Engine + Dealerships + Domy.pl + KupGaraż.pl) ---
interface PhoneBrowserShowroomAppProps {
  save: SaveGame;
  phone?: PhoneModel;
  initialSite?: string | null;
  onUpdateSave?: (next: SaveGame) => void;
  onOpenContact?: (target: ActiveContactTarget, callMode: boolean) => void;
  onOpenShowroomConfigurator: (modelId: string) => void;
  onOpenUberApp?: () => void;
}

interface SavedDealershipSuggestion {
  label: string;
  brand: string;
  slug: string;
  keywords: string[];
  kind?:
    | 'dealership'
    | 'domy_buy'
    | 'domy_rent'
    | 'kupgaraz'
    | 'dziupla'
    | 'onion'
    | 'shop'
    | 'portal';
}

const DEALERSHIP_SUGGESTIONS: SavedDealershipSuggestion[] = [
  {
    label: 'Uber Drive — Portal Rejestracji Kierowców (TAXI / Przewozy)',
    brand: '__uberdrive__',
    slug: 'uberdrive',
    keywords: [
      'uber',
      'uber drive',
      'uberdrive',
      'kierowca',
      'rejestracja kierowcy',
      'taxi',
      'przewoz',
      'partner flotowy',
      'jdg',
      'dokumenty kierowcy',
    ],
    kind: 'portal',
  },
  {
    label: 'Royale Chauffeur — Prywatni Szoferzy VIP (5 000 – 30 000 zł/mies.)',
    brand: '__royalechauffeur__',
    slug: 'royalechauffeur',
    keywords: [
      'szofer',
      'kierowca prywatny',
      'royale',
      'chauffeur',
      'limuzyna',
      'vip',
      'maybach',
      'ochrona',
      'wynajem szofera',
    ],
    kind: 'portal',
  },
  {
    label: 'Komisy-Auto.pl — 3 Komisy Samochodowe i Duży Parking (Gotówka i Raty)',
    brand: '__komisy_online__',
    slug: 'komisy-auto',
    keywords: [
      'komis',
      'komisy',
      'autokomis',
      'uzywane',
      'raty przez strone',
      'raty online',
      'duzy parking',
      'aleja motoplac',
      'autocentrum',
      'przemyslowa',
      'amber select',
    ],
    kind: 'portal',
  },
  {
    label: 'Aukcje200.pl — Baza 200 Używanych Pojazdów (Licytacje, VIN, Uszkodzenia)',
    brand: '__aukcje200__',
    slug: 'aukcje200',
    keywords: [
      'aukcje',
      'aukcje200',
      'aukcje200.pl',
      'baza 200',
      '200 aut',
      'licytacja',
      'licytacje',
      'uszkodzone',
      'vin',
      'uzywane',
      'golf',
      'bmw',
      'amg',
      'audi',
      'porsche',
      'jdm',
      'klasyki',
    ],
    kind: 'portal',
  },
  {
    label: 'AUTO COPART — Amerykańskie Aukcje Samochodowe i Import USA (Live)',
    brand: '__autocopart__',
    slug: 'auto-copart',
    keywords: [
      'copart',
      'auto copart',
      'autocopart',
      'iaai',
      'usa',
      'import usa',
      'amerykanskie',
      'aukcje usa',
      'salvage',
      'clean title',
      'run and drive',
      'srs',
      'poduszki',
    ],
    kind: 'portal',
  },
  {
    label: 'autocentrum-komis.pl — AutoCentrum Komis Południe (Raty online)',
    brand: '__komis_centrum__',
    slug: 'autocentrum-komis',
    keywords: ['autocentrum', 'komis poludnie', 'autocentrum-komis.pl', 'komis centrum', 'raty'],
    kind: 'portal',
  },
  {
    label: 'przemyslowa-auto.pl — Komis Przemysłowa & Flota (Raty online)',
    brand: '__komis_przemyslowa__',
    slug: 'przemyslowa-auto',
    keywords: ['przemyslowa', 'przemyslowa-auto.pl', 'komis flota', 'komis przemyslowa'],
    kind: 'portal',
  },
  {
    label: 'amber-select.pl — Amber Select Autokomis (Raty online)',
    brand: '__komis_amber__',
    slug: 'amber-select',
    keywords: ['amber select', 'amber-select.pl', 'komis amber', 'premium uzywane'],
    kind: 'portal',
  },
  {
    label: 'aleja-motoplac.pl — Duży Parking Miejski (Oględziny i Właściciele)',
    brand: '__komis_parking__',
    slug: 'aleja-motoplac',
    keywords: ['duzy parking', 'aleja motoplac', 'parking miejski', 'ogloszenia prywatne'],
    kind: 'portal',
  },
  {
    label: 'AutoLokale.pl — Wynajem samochodów osobowych i dostawczych',
    brand: '__autolokale__',
    slug: 'autolokale',
    keywords: ['autolokale', 'wynajem', 'wypozyczalnia', 'auta na doby', 'kaucja', 'busy 9-osobowe', 'wynajmij auto'],
    kind: 'portal',
  },
  {
    label: 'VanMarket.pl — Ogłoszenia i wynajem samochodów dostawczych',
    brand: '__vanmarket__',
    slug: 'vanmarket',
    keywords: ['vanmarket', 'dostawcze', 'furgony', 'vany', 'kurierskie', 'sprinter', 'ducato', 'transit', 'wynajem dostawczych'],
    kind: 'portal',
  },
  {
    label: 'TruckMarket.pl — Rynek samochodów ciężarowych Kat. C i C+E',
    brand: '__truckmarket__',
    slug: 'truckmarket',
    keywords: ['truckmarket', 'ciezarowki', 'kategoria c', 'c+e', 'ciagniki siodlowe', 'kontener', 'chlodnia', 'wywrotka', 'scania', 'volvo'],
    kind: 'portal',
  },
  {
    label: 'AutoGiełda.pl — Ogłoszenia samochodów osobowych (nowe i używane)',
    brand: '__autogielda__',
    slug: 'autogielda',
    keywords: ['autogielda', 'gielda', 'samochody osobowe', 'kombi', 'sedan', 'hatchback', 'suv', 'ogloszenia motoryzacyjne'],
    kind: 'portal',
  },
  {
    label: 'SportRent18.pl — Wynajem supersamochodów od 18 lat (Duża kaucja)',
    brand: '__sportrent__',
    slug: 'sportrent18',
    keywords: ['sportrent', 'sportrent18', '18 lat', 'od 18', 'sportowe', 'supersamochody', 'gt3', 'ferrari', 'lamborghini', 'm4', 'r8'],
    kind: 'portal',
  },
  {
    label: 'www.emobility.pl — Hulajnogi elektryczne i crossy EV',
    brand: '__emobility__',
    slug: 'emobility',
    keywords: [
      'emobility',
      'emobility.pl',
      'hulajnoga',
      'hulajnogi',
      'xiaomi',
      'segway',
      'kukirin',
      'dualtron',
      'sur-ron',
      'surron',
      'talaria',
      'stark',
      'eride',
      'cross elektryczny',
      'motocykl elektryczny',
      'ev',
    ],
    kind: 'shop',
  },
  {
    label: 'www.motocenter.pl — Salon Motocykli, Quadów, Crossów i Serwis',
    brand: '__motocenter__',
    slug: 'motocenter',
    keywords: [
      'motocenter',
      'motocenter.pl',
      'moto center',
      'motocykl',
      'motocykle',
      'quad',
      'quady',
      'atv',
      'cross',
      'enduro',
      'motocross',
      'yamaha',
      'honda',
      'kawasaki',
      'ktm',
      'ducati',
      'cfmoto',
      'bashan',
      'swap',
      'serwis moto',
    ],
    kind: 'portal',
  },
  {
    label: 'Premium Motors — Ekskluzywne samochody sportowe i luksusowe',
    brand: '__premiummotors__',
    slug: 'premiummotors',
    keywords: ['premium motors', 'superauta', 'luksusowe', 'ferrari', 'lamborghini', 'porsche', 'rolls-royce', 'bentley', 'mclaren', 'aston martin'],
    kind: 'portal',
  },
  {
    label: 'ElectroNet.pl — Elektronika, Powerbanki, Laptopy, PC',
    brand: '__electronet__',
    slug: 'electronet',
    keywords: ['electronet', 'elektronika', 'powerbank', 'power bank', 'laptop', 'komputer', 'pc', 'sluchawki', 'amber mall'],
    kind: 'shop',
  },
  {
    label: 'DomowaSila.pl — Siłownia w domu (drążki, hantle, bieżnia)',
    brand: '__domowasila__',
    slug: 'domowasila',
    keywords: ['domowasila', 'silownia', 'drazek', 'hantle', 'sztanga', 'bieznia', 'trening w domu', 'sauna'],
    kind: 'shop',
  },
  {
    label: 'ModaMix.pl — Bluzy, Spodnie, Buty (Nowe & Markowe)',
    brand: '__modamix__',
    slug: 'modamix',
    keywords: ['modamix', 'moda', 'ubrania', 'bluza', 'bluzy', 'spodnie', 'buty', 'markowe', 'luksusowe', 'sklep'],
    kind: 'shop',
  },
  {
    label: 'LumpexOnline.pl — Używane ubrania od 19 zł',
    brand: '__lumpexonline__',
    slug: 'lumpexonline',
    keywords: ['lumpex', 'uzywane', 'second hand', 'vinted', 'tanie ubrania', 'bluzy', 'spodnie', 'buty'],
    kind: 'shop',
  },
  {
    label: 'Blisko.pl — Portal Randkowy (Szukaj dziewczyn, wiek i wymagania)',
    brand: '__bliskopl__',
    slug: 'blisko',
    keywords: [
      'blisko',
      'blisko.pl',
      'randki',
      'portal randkowy',
      'dziewczyny',
      'dziewczyna',
      'szukaj dziewczyny',
      'tinder',
      'badoo',
      'randka',
      'pary',
      'uczciwa',
      'bez nalogow',
      'bogata',
    ],
    kind: 'portal',
  },
  {
    label: 'KurierMiejski.pl — Wiadomości i wydarzenia w mieście',
    brand: '__kuriermiejski__',
    slug: 'kuriermiejski',
    keywords: ['kurier', 'wiadomosci', 'news', 'gazeta', 'miasto', 'wydarzenia', 'policja', 'amber mall'],
    kind: 'portal',
  },
  {
    label: 'FitForma.pl — Poradniki, trening i zdrowie',
    brand: '__fitforma__',
    slug: 'fitforma',
    keywords: ['fitforma', 'zdrowie', 'trening', 'poradnik', 'forma', 'dieta', 'stres'],
    kind: 'portal',
  },
  {
    label: 'FinansePlus.pl — Kalkulator rat, leasingu i oszczędności',
    brand: '__finanseplus__',
    slug: 'finanseplus',
    keywords: ['finanse', 'kalkulator', 'rata', 'kredyt', 'leasing', 'oszczednosci', 'pieniadze'],
    kind: 'portal',
  },
  {
    label: 'MiastoForum.pl — Forum graczy i mieszkańców',
    brand: '__miastoforum__',
    slug: 'miastoforum',
    keywords: ['forum', 'miastoforum', 'spolecznosc', 'dyskusje', 'porady', 'komentarze'],
    kind: 'portal',
  },
  {
    label: 'TestLab.pl — Recenzje i testy produktów',
    brand: '__testlab__',
    slug: 'testlab',
    keywords: ['testlab', 'recenzje', 'testy', 'opinie', 'ranking', 'oceny'],
    kind: 'portal',
  },
  {
    label: 'dziupla.onion — Dziuple Poza Miastem',
    brand: '__dziupla__',
    slug: 'dziupla',
    keywords: ['dziupla', 'dziuple', 'kryjowka', 'szopa', 'stodola', 'hala', 'hangar', 'paser', 'poza miastem'],
    kind: 'dziupla',
  },
  {
    label: 'arsenal.onion — Broń i Hurt Substancji kg (.onion)',
    brand: '__darkguns__',
    slug: 'arsenal',
    keywords: [
      'arsenal',
      'arsenal.onion',
      'onion',
      'darknet',
      'czarny rynek',
      'bron',
      'broń',
      'bron palna',
      'broń palna',
      'pistolet',
      'glock',
      'rewolwer',
      'makarow',
      'obrzyn',
      'amunicja',
      'anonimowo',
      'anonimowa',
      'hurt',
      'hurtownia',
      'kilogram',
      'kg',
      'substancje',
      'towar',
      'przemyt',
      'granica',
      'przejscie graniczne',
    ],
    kind: 'onion',
  },
  {
    label: 'cichy-rynek.local — Anonimowy Rynek (fikcyjny)',
    brand: '__szaryrynek__',
    slug: 'cichyrynek',
    keywords: [
      'cichy',
      'cichy rynek',
      'cichy-rynek',
      'szary rynek',
      'anonimowy',
      'rynek',
      'substancje',
      'opioidy',
      'fentanyl',
      'heroina',
      'lsd',
      'dmt',
      'xanax',
      'mdma',
      'ketamina',
      'kokaina',
      'amfetamina',
    ],
    kind: 'onion',
  },
  {
    label: 'kupdom — Domy.pl (Kupno)',
    brand: '__domy_buy__',
    slug: 'kupdom',
    keywords: ['kupdom', 'kup dom', 'domy.pl', 'domy', 'nieruchomosci', 'willa', 'apartament', 'mieszkanie'],
    kind: 'domy_buy',
  },
  {
    label: 'wynajem — Domy.pl (Wynajem)',
    brand: '__domy_rent__',
    slug: 'wynajem',
    keywords: ['wynajem', 'wynajmij', 'czynsz', 'kawalerka', 'domy.pl', 'mieszkanie'],
    kind: 'domy_rent',
  },
  {
    label: 'kupgaraz.pl — Garaże i Serwis',
    brand: '__kupgaraz__',
    slug: 'kupgaraz',
    keywords: ['kupgaraz', 'kupgaraz.pl', 'garaz', 'serwis', 'naprawa', 'mechanik'],
    kind: 'kupgaraz',
  },
  {
    label: 'Salon Audi',
    brand: 'Audi',
    slug: 'audi',
    keywords: ['salon audi', 'audi', 'a5', 'rs6', 'q8'],
    kind: 'dealership',
  },
  {
    label: 'Salon Mercedes',
    brand: 'Mercedes-Benz',
    slug: 'mercedes',
    keywords: ['salon mercedes', 'mercedes', 'mercedes-benz', 'merc', 'amg', 'maybach'],
    kind: 'dealership',
  },
  {
    label: 'Salon BMW',
    brand: 'BMW',
    slug: 'bmw',
    keywords: ['salon bmw', 'bmw', 'm3', 'm5', 'x5'],
    kind: 'dealership',
  },
  {
    label: 'Salon Porsche',
    brand: 'Porsche',
    slug: 'porsche',
    keywords: ['salon porsche', 'porsche', '911', 'taycan', 'cayenne'],
    kind: 'dealership',
  },
  {
    label: 'Salon Volkswagen',
    brand: 'Volkswagen',
    slug: 'volkswagen',
    keywords: ['salon volkswagen', 'volkswagen', 'vw', 'golf', 'passat'],
    kind: 'dealership',
  },
  {
    label: 'Salon Renault',
    brand: 'Renault',
    slug: 'renault',
    keywords: ['salon renault', 'renault', 'clio', 'megane', 'rafale'],
    kind: 'dealership',
  },
  {
    label: 'Salon Toyota & Toyota Professional',
    brand: 'Toyota',
    slug: 'toyota',
    keywords: ['salon toyota', 'toyota', 'proace', 'proace city', 'proace max', 'corolla', 'yaris'],
    kind: 'dealership',
  },
  {
    label: 'Salon MAN (TGE & eTGE)',
    brand: 'MAN',
    slug: 'man',
    keywords: ['salon man', 'man', 'tge', 'etge', 'dostawczy', 'furgon'],
    kind: 'dealership',
  },
  {
    label: 'Salon Kia PBV',
    brand: 'Kia',
    slug: 'kia',
    keywords: ['salon kia', 'kia', 'pv5', 'cargo', 'passenger', 'elektryczny'],
    kind: 'dealership',
  },
  {
    label: 'Salon Maxus Dostawcze',
    brand: 'Maxus',
    slug: 'maxus',
    keywords: ['salon maxus', 'maxus', 'deliver 3', 'deliver 5', 'deliver 7', 'deliver 9', 'edeliver 9'],
    kind: 'dealership',
  },
];

const KOMIS_SITE_TO_LOT_ID: Record<string, AutoLotId> = {
  __komis_centrum__: 'komis_centrum',
  __komis_przemyslowa__: 'komis_przemyslowa',
  __komis_amber__: 'komis_amber',
  __komis_parking__: 'big_car_parking',
};

function isKomisSiteKey(key: string | null): boolean {
  return Boolean(key && (key === '__komisy_online__' || key in KOMIS_SITE_TO_LOT_ID));
}

const PhoneKomisyOnlineView: React.FC<{
  save: SaveGame;
  initialLotId?: AutoLotId;
  onUpdateSave?: (next: SaveGame) => void;
}> = ({ save, initialLotId, onUpdateSave }) => {
  const [activeLotId, setActiveLotId] = useState<AutoLotId>(initialLotId ?? 'komis_centrum');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [tab, setTab] = useState<'exterior' | 'interior' | 'installments'>('exterior');
  const [downPct, setDownPct] = useState<number>(20);
  const [termMonths, setTermMonths] = useState<12 | 24 | 36 | 48>(36);
  const [downMethod, setDownMethod] = useState<'cash' | 'bank'>('bank');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (initialLotId) {
      setActiveLotId(initialLotId);
      setSelectedVehicleId(null);
      setTab('exterior');
      setFeedback(null);
    }
  }, [initialLotId]);

  const market = useMemo(() => ensureUsedCarMarketState(save), [save]);
  const lot = useMemo(
    () => AUTO_LOTS.find((l) => l.id === activeLotId) ?? AUTO_LOTS[0],
    [activeLotId]
  );
  const lotVehicles = useMemo(
    () => (market.lots[activeLotId] || []).filter((v) => !v.sold),
    [market, activeLotId]
  );
  const selectedVehicle: KomisLotVehicle | null = useMemo(
    () => lotVehicles.find((v) => v.id === selectedVehicleId) ?? null,
    [lotVehicles, selectedVehicleId]
  );

  const cashBal = Math.round((save.cashBalance || 0) * 100) / 100;
  const bankBal =
    Math.round((typeof save.bankBalance === 'number' ? save.bankBalance : save.balance) * 100) / 100;
  const bikScore = save.creditScore || 0;
  const estApr = bikScore >= 680 ? 9.9 : bikScore >= 540 ? 11.9 : 13.9;

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-3 space-y-3 text-slate-900 dark:text-slate-100">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              {lot.websiteDomain} · {lot.districtLabel}
            </p>
            <h3 className="font-display text-sm font-bold truncate">{lot.name}</h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Wszystkie auta używane pochodzą z modeli salonowych (&gt;1 rok, wyższy przebieg).
            </p>
          </div>
          {onUpdateSave && (
            <button
              type="button"
              onClick={() => {
                const res = refreshUsedCarMarket(save);
                onUpdateSave(res.nextState);
                setFeedback({ ok: true, text: res.message });
              }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[10px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0 inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" />
              Odśwież
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono tabular-nums pt-1 border-t border-slate-100 dark:border-slate-800">
          <div>
            <span className="text-slate-500 block">Gotówka</span>
            <span className="font-bold text-emerald-700 dark:text-emerald-400">{formatPLN(cashBal)}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Konto mBank</span>
            <span className="font-bold">{formatPLN(bankBal)}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Scoring BIK</span>
            <span className="font-bold">{bikScore} pkt</span>
          </div>
        </div>

        {/* 4 Lots Switcher */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {AUTO_LOTS.map((item) => {
            const count = (market.lots[item.id] || []).filter((v) => !v.sold).length;
            const active = item.id === activeLotId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveLotId(item.id);
                  setSelectedVehicleId(null);
                  setTab('exterior');
                  setFeedback(null);
                }}
                className={`rounded-lg px-2 py-1.5 text-[10px] font-semibold whitespace-nowrap border cursor-pointer shrink-0 ${
                  active
                    ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300'
                }`}
              >
                {item.shortName} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-3 py-2 text-[11px] font-medium ${
            feedback.ok
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
              : 'border-red-500/40 bg-red-500/10 text-red-800 dark:text-red-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {selectedVehicle ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedVehicleId(null);
                setTab('exterior');
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Lista aut ({lot.shortName})
            </button>
            <span className="text-[10px] font-mono text-slate-500">
              {selectedVehicle.plateNumber}
            </span>
          </div>

          <div className="h-28 w-full bg-white border-b border-slate-100 dark:border-slate-800 flex items-center justify-center px-3 py-1.5">
            <Car2DThumbnail config={selectedVehicle.config} className="w-full h-full" />
          </div>

          <div className="p-3 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h4 className="text-sm font-bold truncate">
                  {selectedVehicle.brand} {selectedVehicle.modelName}
                </h4>
                <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  Rocznik {selectedVehicle.year} ({selectedVehicle.monthsOld} mies.) ·{' '}
                  {selectedVehicle.mileageKm.toLocaleString('pl-PL')} km
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Opiekun / właściciel: <strong className="text-slate-700 dark:text-slate-200">{selectedVehicle.ownerName}</strong>
                </p>
              </div>
              <div className="text-right shrink-0">
                {selectedVehicle.forSale ? (
                  <>
                    <div className="font-mono text-sm font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {formatPLN(selectedVehicle.cashPricePln)}
                    </div>
                    {lot.hasFinancingWebsite && selectedVehicle.acceptsOnlineInstallments && (
                      <div className="text-[9px] font-mono text-blue-600 dark:text-blue-400 tabular-nums">
                        od {formatPLN(Math.round(selectedVehicle.cashPricePln * 0.022))}/mies.
                      </div>
                    )}
                  </>
                ) : (
                  <span className="inline-block rounded bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold">
                    Nie na sprzedaż
                  </span>
                )}
              </div>
            </div>

            {/* Inspection / Interior / Installments Tabs */}
            <div className="grid grid-cols-3 gap-1 text-[10px] font-semibold">
              <button
                type="button"
                onClick={() => setTab('exterior')}
                className={`rounded-lg py-1.5 border cursor-pointer ${
                  tab === 'exterior'
                    ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                Oględziny
              </button>
              <button
                type="button"
                onClick={() => setTab('interior')}
                className={`rounded-lg py-1.5 border cursor-pointer ${
                  tab === 'interior'
                    ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                Wnętrze
              </button>
              <button
                type="button"
                disabled={!lot.hasFinancingWebsite || !selectedVehicle.acceptsOnlineInstallments}
                onClick={() => setTab('installments')}
                className={`rounded-lg py-1.5 border cursor-pointer disabled:opacity-40 ${
                  tab === 'installments'
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                Raty online
              </button>
            </div>

            {tab === 'exterior' && (
              <div className="space-y-2 text-[11px]">
                <div className="grid grid-cols-2 gap-1.5 text-[10px] bg-slate-50 dark:bg-slate-800/60 rounded-lg p-2">
                  <div>
                    <span className="text-slate-500">Stan tech.:</span>{' '}
                    <span className="font-semibold">{selectedVehicle.technicalCondition}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Lakier:</span>{' '}
                    <span className="font-semibold">{selectedVehicle.visualCondition}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Silnik:</span>{' '}
                    <span className="font-semibold">{selectedVehicle.config.hp} KM · {selectedVehicle.config.fuelType}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Skrzynia:</span>{' '}
                    <span className="font-semibold">{selectedVehicle.gearbox}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Właścicieli:</span>{' '}
                    <span className="font-semibold">{selectedVehicle.ownersCount}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">VIN:</span>{' '}
                    <span className="font-mono text-[9px]">{selectedVehicle.vin}</span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-snug">
                  {selectedVehicle.serviceNote}
                </p>
              </div>
            )}

            {tab === 'interior' && (
              <div className="space-y-2 rounded-lg border border-slate-200 dark:border-slate-700 p-2.5">
                {selectedVehicle.permissionToSitStatus === 'granted' ? (
                  <div className="space-y-2 text-[11px]">
                    <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold">
                      <UserCheck className="w-4 h-4 shrink-0" />
                      Właściciel wyraził zgodę — siedzisz we wnętrzu
                    </div>
                    {selectedVehicle.ownerReplyText && (
                      <p className="text-[10px] italic text-slate-600 dark:text-slate-300">
                        {selectedVehicle.ownerReplyText}
                      </p>
                    )}
                    <div className="grid grid-cols-2 gap-1.5 text-[10px] bg-slate-50 dark:bg-slate-800/60 rounded-lg p-2">
                      <div>
                        <span className="text-slate-500">Tapicerka:</span>{' '}
                        <span className="font-semibold">{selectedVehicle.interiorSummary}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Licznik na żywo:</span>{' '}
                        <span className="font-mono font-semibold tabular-nums">
                          {selectedVehicle.mileageKm.toLocaleString('pl-PL')} km
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Deska i multimedia:</span>{' '}
                        <span className="font-semibold">{selectedVehicle.dashboardCondition}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Stan kabiny:</span>{' '}
                        <span className="font-semibold">{selectedVehicle.scentNote}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 text-center py-1">
                    <DoorOpen className="w-5 h-5 mx-auto text-amber-500" />
                    <p className="text-[11px] font-semibold">
                      {selectedVehicle.permissionToSitStatus === 'denied'
                        ? 'Właściciel odmówił wejścia do wnętrza tego pojazdu.'
                        : 'Pojazd jest zamknięty — zapytaj właściciela o zgodę na wejście do środka.'}
                    </p>
                    {selectedVehicle.ownerReplyText && (
                      <p className="text-[10px] italic text-red-600 dark:text-red-400">
                        {selectedVehicle.ownerReplyText}
                      </p>
                    )}
                    {selectedVehicle.permissionToSitStatus === 'unasked' && onUpdateSave && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = askOwnerPermissionToSitInside(save, activeLotId, selectedVehicle.id);
                          onUpdateSave(res.nextState);
                          setFeedback({ ok: res.allowed, text: res.reply });
                        }}
                        className="w-full rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 py-1.5 text-[11px] font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        Zapytaj właściciela o pozwolenie
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {tab === 'installments' && lot.hasFinancingWebsite && selectedVehicle.acceptsOnlineInstallments && (
              <div className="space-y-2 rounded-lg border border-blue-500/30 bg-blue-500/5 p-2.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-700 dark:text-blue-300">
                    Raty przez stronę {lot.websiteDomain}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">RRSO ~{estApr.toFixed(1)}%</span>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px]">
                    <span>Wpłata własna ({downPct}%)</span>
                    <span className="font-mono font-bold tabular-nums">
                      {formatPLN(Math.round((selectedVehicle.cashPricePln * downPct) / 100))}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={60}
                    step={5}
                    value={downPct}
                    onChange={(e) => setDownPct(Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>

                <div className="grid grid-cols-4 gap-1 text-[10px]">
                  {([12, 24, 36, 48] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTermMonths(m)}
                      className={`rounded py-1 font-semibold border cursor-pointer ${
                        termMonths === m
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {m} m.
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-1 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setDownMethod('cash')}
                    className={`rounded py-1 font-semibold border cursor-pointer ${
                      downMethod === 'cash'
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    Wpłata gotówką
                  </button>
                  <button
                    type="button"
                    onClick={() => setDownMethod('bank')}
                    className={`rounded py-1 font-semibold border cursor-pointer ${
                      downMethod === 'bank'
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    Wpłata mBank
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-blue-500/20 text-[10px] font-mono tabular-nums">
                  <span>Szacowana rata:</span>
                  <span className="text-xs font-black text-blue-700 dark:text-blue-300">
                    {formatPLN(
                      calculateMonthlyInstallment(
                        Math.max(
                          1000,
                          selectedVehicle.cashPricePln -
                            Math.round((selectedVehicle.cashPricePln * downPct) / 100)
                        ),
                        estApr,
                        termMonths
                      )
                    )}
                    /mies.
                  </span>
                </div>

                <button
                  type="button"
                  disabled={!onUpdateSave}
                  onClick={() => {
                    if (!onUpdateSave) return;
                    const res = submitKomisOnlineInstallments(save, activeLotId, selectedVehicle.id, {
                      downPaymentPct: downPct,
                      termMonths,
                      downPaymentMethod: downMethod,
                    });
                    if (res.error) {
                      setFeedback({ ok: false, text: res.error });
                    } else {
                      onUpdateSave(res.nextState);
                      setFeedback({ ok: true, text: res.message || 'Złożono i sfinalizowano raty!' });
                      setSelectedVehicleId(null);
                    }
                  }}
                  className="w-full rounded-lg bg-blue-600 hover:bg-blue-500 text-white py-2 text-xs font-bold cursor-pointer"
                >
                  Zatwierdź zakup na raty przez stronę
                </button>
              </div>
            )}

            {/* Direct purchase CTA */}
            {selectedVehicle.forSale && onUpdateSave && (
              <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    const res = buyKomisVehicleCash(save, activeLotId, selectedVehicle.id, 'cash');
                    if (res.error) {
                      setFeedback({ ok: false, text: res.error });
                    } else {
                      onUpdateSave(res.nextState);
                      setFeedback({ ok: true, text: res.message || 'Kupiono gotówką!' });
                      setSelectedVehicleId(null);
                    }
                  }}
                  className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white py-2 px-2 text-[11px] font-bold cursor-pointer inline-flex items-center justify-center gap-1"
                >
                  <Banknote className="w-3.5 h-3.5" />
                  Kup gotówką
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = buyKomisVehicleCash(save, activeLotId, selectedVehicle.id, 'bank');
                    if (res.error) {
                      setFeedback({ ok: false, text: res.error });
                    } else {
                      onUpdateSave(res.nextState);
                      setFeedback({ ok: true, text: res.message || 'Kupiono przelewem!' });
                      setSelectedVehicleId(null);
                    }
                  }}
                  className="rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 py-2 px-2 text-[11px] font-bold cursor-pointer inline-flex items-center justify-center gap-1 hover:opacity-90"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  Przelew mBank
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {lotVehicles.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => {
                setSelectedVehicleId(v.id);
                setTab('exterior');
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-amber-400 p-2.5 text-left flex items-center gap-2.5 cursor-pointer transition-colors"
            >
              <div className="w-20 h-12 rounded-lg bg-white border border-slate-100 flex items-center justify-center p-1 shrink-0">
                <Car2DThumbnail config={v.config} className="w-full h-full" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold truncate">
                    {v.brand} {v.modelName}
                  </span>
                  <span className="font-mono text-xs font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                    {v.forSale ? formatPLN(v.cashPricePln) : 'Zaparkowane'}
                  </span>
                </div>
                <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums truncate">
                  {v.year} r. · {v.mileageKm.toLocaleString('pl-PL')} km · {v.config.hp} KM
                </p>
                <div className="flex items-center gap-2 text-[9px] text-slate-500 mt-0.5">
                  <span>{v.technicalCondition}</span>
                  {lot.hasFinancingWebsite && v.acceptsOnlineInstallments && (
                    <span className="text-blue-600 dark:text-blue-400 font-semibold">• Raty przez stronę</span>
                  )}
                  {v.permissionToSitStatus === 'granted' && (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">• Wnętrze otwarte</span>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const PhoneBrowserShowroomApp: React.FC<PhoneBrowserShowroomAppProps> = ({
  save,
  phone: phoneProp,
  initialSite,
  onUpdateSave,
  onOpenContact,
  onOpenShowroomConfigurator,
  onOpenUberApp,
}) => {
  const activePhone = phoneProp ?? getPhoneById(save.activePhoneId);
  const [garageFeedback, setGarageFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Navigation state: null = dark mobile search start screen; string = site key or brand
  const [history, setHistory] = useState<Array<string | null>>(() =>
    initialSite ? [null, initialSite] : [null]
  );
  const [historyIdx, setHistoryIdx] = useState<number>(() => (initialSite ? 1 : 0));
  const activeBrand = history[historyIdx] ?? null;

  // Search box & dropdown state
  const [searchText, setSearchText] = useState<string>('');
  const [searchFocused, setSearchFocused] = useState<boolean>(false);
  const [noResultQuery, setNoResultQuery] = useState<string | null>(null);

  // Realistic network & page loading state
  const [loadingPhase, setLoadingPhase] = useState<'connecting' | 'loading' | null>('connecting');
  const timersRef = useRef<number[]>([]);

  const clearLoadTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const runNetworkLoad = (onDone?: () => void) => {
    clearLoadTimers();
    // Base load reflects phone's microlags (budget 1000-3000ms -> flagship 0-100ms + subtle network hop)
    const totalMs = Math.max(380, activePhone.openLagMs + Math.round(activePhone.scrollLagMs * 0.75));
    const connectMs = Math.round(totalMs * 0.45);

    setLoadingPhase('connecting');
    const t1 = window.setTimeout(() => {
      setLoadingPhase('loading');
    }, connectMs);
    const t2 = window.setTimeout(() => {
      setLoadingPhase(null);
      onDone?.();
    }, totalMs);

    timersRef.current = [t1, t2];
  };

  // Trigger initial network connect when opening "Internet"
  useEffect(() => {
    runNetworkLoad();
    return () => clearLoadTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const navigateTo = (brand: string | null) => {
    setSearchFocused(false);
    setNoResultQuery(null);
    runNetworkLoad(() => {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIdx + 1);
        if (sliced[sliced.length - 1] === brand) return sliced;
        return [...sliced, brand];
      });
      setHistoryIdx((prev) => {
        const slicedLen = prev + 1;
        return history[prev] === brand ? prev : slicedLen;
      });
    });
  };

  const handleBack = () => {
    if (historyIdx <= 0 || loadingPhase) return;
    const targetIdx = historyIdx - 1;
    runNetworkLoad(() => {
      setHistoryIdx(targetIdx);
      setNoResultQuery(null);
    });
  };

  const handleHome = () => {
    if (loadingPhase) return;
    setSearchText('');
    setNoResultQuery(null);
    if (activeBrand === null) {
      runNetworkLoad();
    } else {
      navigateTo(null);
    }
  };

  const handleReload = () => {
    if (loadingPhase) return;
    runNetworkLoad();
  };

  const filteredSuggestions = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return DEALERSHIP_SUGGESTIONS;
    return DEALERSHIP_SUGGESTIONS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.keywords.some((kw) => kw.includes(q) || q.includes(kw))
    );
  }, [searchText]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchText.trim();
    if (!q) {
      setSearchFocused(true);
      return;
    }
    if (filteredSuggestions.length > 0) {
      navigateTo(filteredSuggestions[0].brand);
    } else {
      runNetworkLoad(() => {
        setNoResultQuery(q);
      });
    }
  };

  const models = useMemo(
    () =>
      activeBrand
        ? SHOWROOM_MODELS.filter(
            (m) => m.brand.toLowerCase() === activeBrand.toLowerCase()
          )
        : [],
    [activeBrand]
  );

  const currentUrl =
    activeBrand === '__emobility__'
      ? 'https://www.emobility.pl'
      : activeBrand === '__motocenter__'
        ? 'https://www.motocenter.pl'
        : activeBrand === '__uberdrive__'
          ? 'https://uberdrive.pl/rejestracja'
          : activeBrand === '__royalechauffeur__'
            ? 'https://royalechauffeur.pl'
            : activeBrand === '__autolokale_uber__'
            ? 'https://autolokale.pl/wynajem-uber'
            : activeBrand === '__autocopart__'
              ? 'https://autocopart.us/live-auctions'
              : activeBrand === '__aukcje200__'
              ? 'https://aukcje200.pl/baza-200'
              : activeBrand === '__komisy_online__'
              ? 'https://komisy-auto.pl/place-i-komisy'
              : activeBrand && activeBrand in KOMIS_SITE_TO_LOT_ID
                ? `https://${AUTO_LOTS.find((l) => l.id === KOMIS_SITE_TO_LOT_ID[activeBrand])?.websiteDomain ?? 'komisy-auto.pl'}`
                : isAutomotivePortalKey(activeBrand)
                  ? AUTOMOTIVE_PORTAL_URLS[activeBrand]
                  : isNewBrowserSiteKey(activeBrand)
                    ? NEW_BROWSER_SITE_URLS[activeBrand]
                    : activeBrand === '__bliskopl__'
                      ? 'https://blisko.pl/randki'
                      : activeBrand === '__dziupla__'
                        ? 'https://dziupla.onion/kryjowki'
                        : activeBrand === '__domy_buy__'
                          ? 'https://domy.pl/kupno'
                          : activeBrand === '__domy_rent__'
                            ? 'https://domy.pl/wynajem'
                            : activeBrand === '__kupgaraz__'
                              ? 'https://kupgaraz.pl/serwis'
                              : activeBrand
                                ? `https://salon-${activeBrand.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pl/oferta`
                                : 'https://szukaj.net.pl';

  return (
    <div className="flex flex-col h-full bg-[#F1F5F9] dark:bg-[#0d1117] text-[#0F172A] dark:text-slate-100">
      {/* MOBILE BROWSER ADDRESS BAR (←, ↻, URL + Lock, Domek) */}
      <div className="px-2.5 py-2 bg-white dark:bg-[#161b22] border-b border-[#E2E8F0] dark:border-slate-800 flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={handleBack}
          disabled={historyIdx === 0 || Boolean(loadingPhase)}
          className="h-7 w-7 rounded-lg flex items-center justify-center text-[#475569] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer shrink-0"
          title="Wstecz"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={handleReload}
          disabled={Boolean(loadingPhase)}
          className="h-7 w-7 rounded-lg flex items-center justify-center text-[#475569] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer shrink-0"
          title="Odśwież stronę"
        >
          <RotateCw className={`w-3.5 h-3.5 ${loadingPhase ? 'animate-spin text-blue-500 dark:text-blue-400' : ''}`} />
        </button>

        <div className="flex-1 min-w-0 flex items-center gap-1.5 rounded-full bg-[#F1F5F9] dark:bg-[#0d1117] border border-[#E2E8F0] dark:border-slate-700/80 px-2.5 py-1 text-[10px] font-mono text-[#0F172A] dark:text-slate-300">
          <Lock className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="truncate">{currentUrl}</span>
        </div>

        <button
          type="button"
          onClick={handleHome}
          disabled={Boolean(loadingPhase)}
          className="h-7 w-7 rounded-lg flex items-center justify-center text-[#475569] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer shrink-0"
          title="Strona główna wyszukiwarki"
        >
          <Home className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* MAIN VIEWPORT WITH REALISTIC NETWORK LOADING OVERLAY */}
      <div className="relative flex-1 overflow-hidden flex flex-col">
        {loadingPhase && (
          <div className="absolute inset-0 z-20 bg-[#F1F5F9]/95 dark:bg-[#0d1117]/95 backdrop-blur-xs flex flex-col items-center justify-center px-6 text-center gap-3">
            <div className="h-8 w-8 rounded-full border-2 border-slate-300 dark:border-slate-700 border-t-blue-500 animate-spin" />
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#0F172A] dark:text-white">
                {loadingPhase === 'connecting'
                  ? `Łączenie z siecią ${activePhone.networkLabel}...`
                  : 'Wczytywanie strony...'}
              </p>
              <p className="text-[10px] font-mono text-[#475569] dark:text-slate-400">
                {activePhone.name} · {activePhone.openLagMs} ms lag
              </p>
            </div>
          </div>
        )}

        {activeBrand === null ? (
          /* MOBILE SEARCH ENGINE START SCREEN */
          <div className="flex-1 overflow-y-auto px-3.5 py-4 flex flex-col items-center justify-start">
            <div className="w-full max-w-sm space-y-4">
              {/* Minimal Browser Branding */}
              <div className="text-center space-y-1">
                <div className="mx-auto h-10 w-10 rounded-2xl bg-blue-600/15 dark:bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
                  <Globe className="w-5 h-5" />
                </div>
                <h2 className="font-display text-base font-bold tracking-tight text-[#0F172A] dark:text-white">
                  Internet · Szukaj.net.pl
                </h2>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Sklepy online z dostawą do domu, portale miejskie, forum i salony aut
                </p>
              </div>

              {/* Search Input + Focus Dropdown */}
              <div className="relative">
                <form onSubmit={handleSearchSubmit} className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchText}
                    onFocus={() => setSearchFocused(true)}
                    onChange={(e) => {
                      setSearchText(e.target.value);
                      setSearchFocused(true);
                      setNoResultQuery(null);
                    }}
                    placeholder="Szukaj np. powerbank, bluzy, forum, kupdom, bmw..."
                    className="w-full rounded-2xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-[#161b22] pl-10 pr-9 py-2 text-xs text-[#0F172A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:outline-none shadow-sm dark:shadow-lg"
                  />
                  {searchText && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchText('');
                        setNoResultQuery(null);
                        setSearchFocused(true);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
                      aria-label="Wyczyść wyszukiwanie"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </form>

                {/* Focus / Filtered Saved Phrases Dropdown */}
                {(searchFocused || searchText.trim().length > 0) && (
                  <div className="mt-2 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#161b22] shadow-xl overflow-hidden divide-y divide-[#E2E8F0] dark:divide-slate-800/80 max-h-60 overflow-y-auto">
                    <div className="px-3 py-1.5 flex items-center justify-between text-[10px] text-[#475569] dark:text-slate-400">
                      <span>Wyniki i zapisane strony</span>
                      {searchFocused && !searchText && (
                        <button
                          type="button"
                          onClick={() => setSearchFocused(false)}
                          className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          Ukryj
                        </button>
                      )}
                    </div>

                    {filteredSuggestions.length === 0 ? (
                      <div className="px-3.5 py-3 text-[11px] text-[#475569] dark:text-slate-400 text-center">
                        Brak pasujących stron dla „{searchText}”.
                      </div>
                    ) : (
                      filteredSuggestions.map((item) => {
                        const isPortal = item.kind && item.kind !== 'dealership';
                        const asset = isPortal ? null : getBrandAsset(item.brand);
                        return (
                          <button
                            key={item.slug}
                            type="button"
                            onClick={() => navigateTo(item.brand)}
                            className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/90 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {item.kind === 'domy_buy' || item.kind === 'domy_rent' ? (
                                <Home className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              ) : item.kind === 'kupgaraz' ? (
                                <Wrench className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                              ) : item.kind === 'shop' ? (
                                <ShoppingBag className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                              ) : item.kind === 'portal' ? (
                                <Globe className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
                              ) : (
                                <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                              )}
                              <span className="text-[11px] font-medium text-[#0F172A] dark:text-slate-100 truncate">
                                {item.label}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {asset ? (
                                <span className="h-4 w-5 rounded bg-white border border-slate-200 dark:border-0 flex items-center justify-center p-0.5">
                                  <img
                                    src={asset.logoUrl}
                                    alt={item.brand}
                                    className="max-h-full max-w-full object-contain"
                                  />
                                </span>
                              ) : (
                                <span className="rounded bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 text-[9px] font-bold">
                                  {item.kind === 'kupgaraz'
                                    ? 'SERWIS'
                                    : item.kind === 'shop'
                                      ? 'SKLEP'
                                      : item.kind === 'portal'
                                        ? 'PORTAL'
                                        : item.kind === 'dziupla' || item.kind === 'onion'
                                          ? 'ONION'
                                          : 'DOMY'}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {noResultQuery && (
                <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#161b22] p-3 text-center text-[11px] text-[#475569] dark:text-slate-400">
                  Nie znaleziono strony dla „<strong className="text-[#0F172A] dark:text-slate-200">{noResultQuery}</strong>”. Wybierz portal z katalogu poniżej.
                </div>
              )}

              {/* CATEGORIZED QUICK-ACCESS PORTAL DIRECTORY */}
              <div className="space-y-3 pt-1">
                {/* FEATURED: UBER DRIVE DRIVER ONBOARDING PORTAL */}
                <button
                  type="button"
                  onClick={() => navigateTo('__uberdrive__')}
                  className="w-full rounded-2xl border border-lime-400/45 bg-gradient-to-r from-[#090C0B] via-[#111A15] to-[#090C0B] hover:border-lime-400 p-3 text-left flex items-center justify-between gap-2.5 cursor-pointer transition-colors shadow-md"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-lime-400 text-neutral-950 font-black text-xs tracking-tighter flex items-center justify-center shrink-0">
                      UD
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white truncate">
                        Uber Drive — Portal Rejestracji Kierowców
                      </div>
                      <div className="text-[10px] text-lime-300/90 truncate">
                        uberdrive.pl/rejestracja · Dokumenty TAXI · Status weryfikacji
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-lime-400 whitespace-nowrap shrink-0">
                    Otwórz →
                  </span>
                </button>

                {/* FEATURED: ROYALE CHAUFFEUR VIP AGENCY */}
                <button
                  type="button"
                  onClick={() => navigateTo('__royalechauffeur__')}
                  className="w-full rounded-2xl border border-amber-400/55 bg-gradient-to-r from-[#090806] via-[#1C160B] to-[#090806] hover:border-amber-300 p-3 text-left flex items-center justify-between gap-2.5 cursor-pointer transition-colors shadow-md"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 text-neutral-950 font-black text-sm flex items-center justify-center shrink-0">
                      RC
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-amber-100 truncate">
                        Royale Chauffeur — Prywatni Szoferzy VIP
                      </div>
                      <div className="text-[10px] text-amber-300/90 truncate">
                        royalechauffeur.pl · 5 000 – 30 000 zł/mies. · Na wezwanie lub 24/7
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-amber-300 whitespace-nowrap shrink-0">
                    Otwórz →
                  </span>
                </button>

                {/* 0. AUTOMOTIVE PORTALS & VEHICLE RENTAL */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-0.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                      Portale motoryzacyjne i wynajem pojazdów
                    </p>
                    {ensureAutomotivePortalsState(save).activeRentals.length > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-600 dark:text-sky-300 text-[9px] font-extrabold">
                        Wynajęte: {ensureAutomotivePortalsState(save).activeRentals.length}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigateTo('__komisy_online__')}
                      className="col-span-2 rounded-xl border border-amber-400/70 bg-gradient-to-r from-amber-50 via-white to-amber-50 dark:from-amber-950/50 dark:via-[#161b22] dark:to-amber-950/40 hover:border-amber-500 px-3 py-2 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Car className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[11px] font-extrabold text-amber-900 dark:text-amber-200 truncate">
                            Komisy-Auto.pl — 3 Komisy i Duży Parking
                          </div>
                          <div className="text-[9px] text-amber-700/90 dark:text-amber-300/80 truncate">
                            Auta używane (&gt;1 rok) · Wejście do wnętrza · Gotówka &amp; Raty przez stronę
                          </div>
                        </div>
                      </div>
                      <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[9px] font-black text-slate-950 shrink-0">
                        3 KOMISY
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateTo('__aukcje200__')}
                      className="col-span-2 rounded-xl border border-emerald-400/70 bg-gradient-to-r from-emerald-50 via-white to-amber-50 dark:from-emerald-950/50 dark:via-[#161b22] dark:to-amber-950/35 hover:border-emerald-500 px-3 py-2 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Gavel className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[11px] font-extrabold text-emerald-950 dark:text-emerald-200 truncate">
                            Aukcje200.pl — Baza 200 Używanych Pojazdów
                          </div>
                          <div className="text-[9px] text-emerald-800/80 dark:text-emerald-300/80 truncate">
                            10 kategorii · Licytacje i Kup Teraz · VIN · Uszkodzenia i 10-pkt raport
                          </div>
                        </div>
                      </div>
                      <span className="rounded bg-emerald-500 px-1.5 py-0.5 text-[9px] font-black text-slate-950 shrink-0">
                        200 AUT
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateTo('__autocopart__')}
                      className="col-span-2 rounded-xl border border-red-500/80 bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 hover:border-red-400 px-3 py-2 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Gavel className="w-4 h-4 text-red-500 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[11px] font-black text-white truncate">
                            AUTO <span className="text-red-500">COPART</span> — Aukcje USA &amp; Import
                          </div>
                          <div className="text-[9px] text-zinc-300 truncate">
                            50 aut 1995–2025 · Aukcje Live +15s · Uszkodzenia, SRS i 9-etapowy import
                          </div>
                        </div>
                      </div>
                      <span className="rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-black text-white shrink-0">
                        LIVE USA
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateTo('__autolokale__')}
                      className="rounded-xl border border-sky-300 dark:border-sky-800/80 bg-white dark:bg-[#161b22] hover:border-sky-500 p-2.5 text-left space-y-0.5 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400">
                        <Car className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] font-extrabold truncate">AutoLokale.pl</span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        Wynajem aut (w tym kategoria UBER)
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateTo('__vanmarket__')}
                      className="rounded-xl border border-orange-300 dark:border-orange-800/80 bg-white dark:bg-[#161b22] hover:border-orange-500 p-2.5 text-left space-y-0.5 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-1.5 text-orange-600 dark:text-orange-400">
                        <Truck className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] font-extrabold truncate">VanMarket.pl</span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        Dostawcze: zakup i wynajem
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateTo('__truckmarket__')}
                      className="rounded-xl border border-blue-300 dark:border-blue-800/80 bg-white dark:bg-[#161b22] hover:border-blue-500 p-2.5 text-left space-y-0.5 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                        <Truck className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] font-extrabold truncate">TruckMarket.pl</span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        Ciężarówki Kat. C oraz C+E
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateTo('__autogielda__')}
                      className="rounded-xl border border-emerald-300 dark:border-emerald-800/80 bg-white dark:bg-[#161b22] hover:border-emerald-500 p-2.5 text-left space-y-0.5 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                        <Car className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] font-extrabold truncate">AutoGiełda.pl</span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        Giełda aut osobowych
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateTo('__sportrent__')}
                      className="col-span-2 rounded-xl border border-rose-500/70 bg-gradient-to-r from-neutral-950 via-rose-950 to-neutral-950 hover:border-rose-400 px-3 py-2 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2 text-rose-400 min-w-0">
                        <Car className="w-3.5 h-3.5 shrink-0" />
                        <div>
                          <div className="text-[11px] font-black tracking-wide text-rose-300 truncate">
                            SPORTRENT18.PL — Auta Sportowe i Superauta OD 18 LAT
                          </div>
                          <div className="text-[9px] text-rose-200/80 truncate">
                            Bez limitu 21+ · Porsche GT3 RS • Ferrari • Lamborghini • McLaren • M4 • R8 · Duża kaucja
                          </div>
                        </div>
                      </div>
                      <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-black text-white shrink-0">
                        18+
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateTo('__premiummotors__')}
                      className="col-span-2 rounded-xl border border-amber-400/70 dark:border-amber-600/70 bg-gradient-to-r from-neutral-900 via-amber-950 to-neutral-900 hover:border-amber-400 px-3 py-2 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2 text-amber-400 min-w-0">
                        <Star className="w-3.5 h-3.5 shrink-0 fill-current" />
                        <div>
                          <div className="text-[11px] font-black tracking-wide text-amber-300 truncate">
                            PREMIUM MOTORS — Exclusive Showroom & VIP Rental
                          </div>
                          <div className="text-[9px] text-amber-200/80 truncate">
                            Porsche • Ferrari • Lamborghini • McLaren • Rolls-Royce • Bentley • AMG • M • RS
                          </div>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateTo('__emobility__')}
                      className="rounded-xl border border-cyan-500/60 bg-gradient-to-br from-slate-950 via-cyan-950 to-slate-950 hover:border-cyan-400 p-2.5 text-left space-y-0.5 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-1.5 text-cyan-300">
                        <Zap className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] font-black truncate">emobility.pl</span>
                      </div>
                      <p className="text-[10px] text-cyan-100/75 truncate">
                        Hulajnogi i crossy EV
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateTo('__motocenter__')}
                      className="rounded-xl border border-amber-500/60 bg-gradient-to-br from-slate-950 via-amber-950 to-slate-950 hover:border-amber-400 p-2.5 text-left space-y-0.5 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-1.5 text-amber-300">
                        <Wrench className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] font-black truncate">motocenter.pl</span>
                      </div>
                      <p className="text-[10px] text-amber-100/75 truncate">
                        Motocykle, Quady, Cross
                      </p>
                    </button>
                  </div>
                </div>

                {/* 1. ONLINE SHOPS WITH HOME DELIVERY */}
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-0.5">
                    Sklepy online (dostawa do domu)
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigateTo('__electronet__')}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b22] hover:border-sky-400 p-2.5 text-left space-y-0.5 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400">
                        <Laptop className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] font-bold truncate">ElectroNet.pl</span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        Powerbanki, laptopy, PC
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('__domowasila__')}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b22] hover:border-emerald-400 p-2.5 text-left space-y-0.5 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                        <Dumbbell className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] font-bold truncate">DomowaSila.pl</span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        Drążki, hantle, bieżnia
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('__modamix__')}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b22] hover:border-amber-400 p-2.5 text-left space-y-0.5 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                        <Shirt className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] font-bold truncate">ModaMix.pl</span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        Bluzy, spodnie, buty
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('__lumpexonline__')}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b22] hover:border-teal-400 p-2.5 text-left space-y-0.5 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-1.5 text-teal-600 dark:text-teal-400">
                        <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] font-bold truncate">LumpexOnline</span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        Używane od 19 zł
                      </p>
                    </button>
                  </div>
                </div>

                {/* 2. NEWS, GUIDES, CALCULATORS & COMMUNITY */}
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-0.5">
                    Portale, poradniki i społeczność
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigateTo('__kuriermiejski__')}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b22] hover:border-rose-400 p-2 text-left space-y-0.5 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                        <Newspaper className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] font-bold truncate">KurierMiejski</span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        Wiadomości z miasta
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('__miastoforum__')}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b22] hover:border-violet-400 p-2 text-left space-y-0.5 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 text-violet-600 dark:text-violet-400">
                        <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] font-bold truncate">MiastoForum</span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        Dyskusje i porady
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('__fitforma__')}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b22] hover:border-emerald-400 p-2 text-left space-y-0.5 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                        <Activity className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] font-bold truncate">FitForma.pl</span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        Trening i zdrowie
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('__finanseplus__')}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b22] hover:border-indigo-400 p-2 text-left space-y-0.5 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
                        <Calculator className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] font-bold truncate">FinansePlus</span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        Kalkulator rat i celu
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('__bliskopl__')}
                      className="col-span-2 rounded-xl border border-rose-300 dark:border-rose-800/70 bg-white dark:bg-[#161b22] hover:border-rose-500 px-2.5 py-2 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 min-w-0">
                        <Heart className="w-3.5 h-3.5 shrink-0 fill-current" />
                        <span className="text-[11px] font-bold truncate">
                          Blisko.pl — Portal randkowy (wiek, cechy i czat)
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('__testlab__')}
                      className="col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b22] hover:border-amber-400 px-2.5 py-2 text-left flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 min-w-0">
                        <Star className="w-3.5 h-3.5 shrink-0 fill-current" />
                        <span className="text-[11px] font-bold truncate">TestLab.pl — Recenzje i rankingi sprzętu</span>
                      </div>
                    </button>
                  </div>
                </div>

                {/* 3. REAL ESTATE, GARAGE & CAR DEALERSHIPS */}
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-0.5">
                    Nieruchomości, garaż i salony aut
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: '__domy_buy__', label: 'Domy.pl (Kupno)' },
                        { id: '__domy_rent__', label: 'Wynajem' },
                        { id: '__kupgaraz__', label: 'KupGaraż.pl' },
                        { id: 'Audi', label: 'Audi' },
                        { id: 'BMW', label: 'BMW' },
                        { id: 'Mercedes-Benz', label: 'Mercedes' },
                        { id: 'Porsche', label: 'Porsche' },
                        { id: 'Volkswagen', label: 'VW' },
                        { id: 'MAN', label: 'MAN' },
                        { id: 'Toyota', label: 'Toyota' },
                        { id: 'Kia', label: 'Kia' },
                        { id: 'Maxus', label: 'Maxus' },
                      ] as const
                    ).map((shortcut) => (
                      <button
                        key={shortcut.id}
                        type="button"
                        onClick={() => navigateTo(shortcut.id)}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b22] hover:bg-slate-100 dark:hover:bg-slate-800 px-2.5 py-1 text-[10px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        {shortcut.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : activeBrand === '__autocopart__' ? (
          <div className="flex-1 min-h-0 overflow-hidden">
            <PhoneAutoCopartView save={save} onUpdateSave={onUpdateSave} />
          </div>
        ) : activeBrand === '__aukcje200__' ? (
          <div className="flex-1 min-h-0 overflow-hidden">
            <PhoneUsedAuctions200View save={save} onUpdateSave={onUpdateSave} />
          </div>
        ) : isKomisSiteKey(activeBrand) ? (
          <PhoneKomisyOnlineView
            save={save}
            initialLotId={activeBrand ? KOMIS_SITE_TO_LOT_ID[activeBrand] : undefined}
            onUpdateSave={onUpdateSave}
          />
        ) : activeBrand === '__emobility__' ? (
          <div className="flex-1 min-h-0 overflow-hidden">
            <EMobilityStoreView
              save={save}
              onUpdateSave={(next) => onUpdateSave?.(next)}
            />
          </div>
        ) : activeBrand === '__motocenter__' ? (
          <div className="flex-1 min-h-0 overflow-hidden">
            <MotoCenterModal
              save={save}
              onUpdateSave={(next) => onUpdateSave?.(next)}
              embeddedMode={true}
              inPhysicalSalon={false}
            />
          </div>
        ) : activeBrand === '__bliskopl__' ? (
          <div className="flex-1 min-h-0 overflow-hidden">
            {onUpdateSave ? (
              <PhoneDatingPortalApp
                save={save}
                onUpdateSave={onUpdateSave}
                embeddedInBrowser
              />
            ) : (
              <p className="p-3 text-xs text-slate-500">Portal Blisko.pl tymczasowo niedostępny.</p>
            )}
          </div>
        ) : activeBrand === '__uberdrive__' ? (
          <PhoneUberDrivePortal
            save={save}
            onUpdateSave={onUpdateSave}
            onOpenUberApp={onOpenUberApp}
          />
        ) : activeBrand === '__royalechauffeur__' ? (
          <PhoneChauffeurSite save={save} onUpdateSave={onUpdateSave} />
        ) : activeBrand === '__autolokale_uber__' ? (
          <div className="flex-1 overflow-y-auto">
            <PhoneAutomotivePortalsView
              portalKey="__autolokale__"
              initialCategory="UBER"
              save={save}
              onUpdateSave={(next) => onUpdateSave?.(next)}
              onNavigatePortal={(nextKey) => navigateTo(nextKey)}
              onOpenContact={onOpenContact}
            />
          </div>
        ) : isAutomotivePortalKey(activeBrand) ? (
          <div className="flex-1 overflow-y-auto">
            <PhoneAutomotivePortalsView
              portalKey={activeBrand}
              save={save}
              onUpdateSave={(next) => onUpdateSave?.(next)}
              onNavigatePortal={(nextKey) => navigateTo(nextKey)}
              onOpenContact={onOpenContact}
            />
          </div>
        ) : isNewBrowserSiteKey(activeBrand) ? (
          <PhoneBrowserWebsites
            siteKey={activeBrand}
            save={save}
            onUpdateSave={onUpdateSave}
            onNavigate={(nextKey) => navigateTo(nextKey)}
          />
        ) : activeBrand === '__dziupla__' ? (
          /* DZIUPLA.ONION — OUT-OF-TOWN HIDEOUTS INSIDE SMARTPHONE BROWSER */
          <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-3 text-slate-900 dark:text-slate-100">
            {onUpdateSave ? (
              <HideoutView save={save} onUpdateSave={onUpdateSave} compact allowCashPayment={false} />
            ) : (
              <p className="text-xs text-slate-500">Portal Dziuple tymczasowo niedostępny.</p>
            )}
          </div>
        ) : activeBrand === '__domy_buy__' || activeBrand === '__domy_rent__' ? (
          /* DOMY.PL REAL ESTATE PORTAL INSIDE SMARTPHONE BROWSER */
          <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-3 text-slate-900 dark:text-slate-100">
            {onUpdateSave ? (
              <RealEstatePanel
                save={save}
                onUpdateSave={onUpdateSave}
                compact
                allowCashPayment={false}
                initialFilter={activeBrand === '__domy_buy__' ? 'buy' : 'rent'}
              />
            ) : (
              <p className="text-xs text-slate-500">Portal Domy.pl tymczasowo niedostępny.</p>
            )}
          </div>
        ) : activeBrand === '__kupgaraz__' ? (
          /* KUPGARAŻ.PL — EXTRA GARAGE SLOTS & VEHICLE SERVICE */
          <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-3 space-y-3 text-slate-900 dark:text-slate-100">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-500" />
                <h3 className="font-display text-sm font-bold">KupGaraż.pl — Garaże i Serwis</h3>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Pojemność Twojego garażu: <strong className="text-slate-900 dark:text-white">{(save.ownedCars || []).filter((c) => !c.confiscatedByPolice).length} / {getGarageCapacity(save)} aut</strong>.
              </p>
              {garageFeedback && (
                <div
                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${
                    garageFeedback.type === 'ok'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
                  }`}
                >
                  {garageFeedback.text}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  if (!onUpdateSave) return;
                  const res = buyExtraGarageSlot(save);
                  if (res.error) {
                    setGarageFeedback({ type: 'err', text: res.error });
                  } else {
                    onUpdateSave(res.nextState);
                    setGarageFeedback({ type: 'ok', text: res.message || 'Kupiono miejsce garażowe!' });
                  }
                }}
                className="w-full rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 py-2 text-xs font-semibold cursor-pointer hover:opacity-90"
              >
                + Dokup 1 miejsce garażowe ({formatPLN(EXTRA_GARAGE_SLOT_PRICE)})
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                Stan techniczny Twoich aut
              </p>
              {(save.ownedCars || []).length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-xs text-slate-500">
                  Nie posiadasz jeszcze własnych samochodów.
                </div>
              ) : (
                (save.ownedCars || []).map((car) => {
                  const tech = Math.round(typeof car.techPct === 'number' ? car.techPct : 100);
                  const fuel = Math.round(typeof car.fuelPct === 'number' ? car.fuelPct : 100);
                  const needsService = hasCarCollisionOrMechanicalDamage(car) || tech < 100;
                  const missing = Math.max(0, 100 - tech);
                  const dmgCost = computeDamageStateRepairCost(car);
                  const faultsCost = (car.faults || []).reduce((s, f) => s + f.repairCost, 0);
                  const repairCost = !needsService
                    ? 0
                    : Math.max(120, Math.round(missing * 28 + faultsCost * 0.45 + dmgCost * 0.45));
                  return (
                    <div
                      key={car.id}
                      className={`rounded-xl border p-3 flex items-center justify-between gap-2 ${
                        car.confiscatedByPolice
                          ? 'border-red-400/70 bg-red-50/70 dark:bg-red-950/30'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">
                          {car.config.brand} {car.config.modelName}
                        </p>
                        {car.confiscatedByPolice ? (
                          <p className="text-[10px] font-bold text-red-600 dark:text-red-400">
                            🚔 ZAREKWIROWANY PRZEZ POLICJĘ (Przepadek / Dowód)
                          </p>
                        ) : car.copartImport?.status === 'awaiting_import' ? (
                          <p className="text-[10px] font-bold text-red-600 dark:text-red-400">
                            🚢 Oczekuje na import z USA (AUTO COPART #{car.copartImport.lotNumber})
                          </p>
                        ) : (
                          <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                            Stan: {tech}% · Paliwo: {fuel}%
                            {(car.damageState?.immobilized || car.damageState?.engineDisabled) ? ' · AWARIA!' : ''}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={Boolean(car.confiscatedByPolice) || car.copartImport?.status === 'awaiting_import' || !needsService}
                        onClick={() => {
                          if (!onUpdateSave) return;
                          const res = serviceOwnedCarTech(save, car.id);
                          if (res.error) {
                            setGarageFeedback({ type: 'err', text: res.error });
                          } else {
                            onUpdateSave(res.nextState);
                            setGarageFeedback({ type: 'ok', text: res.message || 'Naprawiono!' });
                          }
                        }}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold shrink-0 ${
                          car.copartImport?.status === 'awaiting_import'
                            ? 'bg-zinc-200 text-zinc-500 cursor-not-allowed'
                            : !needsService
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 cursor-default'
                              : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                        }`}
                      >
                        {car.copartImport?.status === 'awaiting_import'
                          ? 'W transporcie'
                          : !needsService
                            ? 'Sprawne'
                            : `Napraw (${formatPLN(repairCost)})`}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          /* SELECTED DEALERSHIP WEBSITE VIEW */
          <div className="flex-1 overflow-y-auto flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
            {/* Quick Brand Switcher inside Dealership Web Page */}
            {SHOWROOM_BRANDS.length > 0 && (
              <div className="px-3 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex gap-1.5 overflow-x-auto text-[10px] shrink-0">
                {SHOWROOM_BRANDS.map((brand) => {
                  const asset = getBrandAsset(brand);
                  const active = activeBrand.toLowerCase() === brand.toLowerCase();
                  return (
                    <button
                      key={brand}
                      type="button"
                      onClick={() => navigateTo(brand)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                        active
                          ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="h-4 w-5 rounded bg-white flex items-center justify-center p-0.5 shrink-0">
                        <img
                          src={asset.logoUrl}
                          alt={brand}
                          className="max-h-full max-w-full object-contain"
                        />
                      </span>
                      {brand}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Dealership Model Cards */}
            <div className="flex-1 p-3 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Salon {activeBrand} ({models.length} modeli)
                </span>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatPLN(save.balance)}
                </span>
              </div>

              {garageFeedback && (
                <div
                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${
                    garageFeedback.type === 'ok'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
                  }`}
                >
                  {garageFeedback.text}
                </div>
              )}

              {getActivePendingVehicleOrders(save).length > 0 && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-2.5 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    Zamówienia w produkcji ({getActivePendingVehicleOrders(save).length})
                  </p>
                  {getActivePendingVehicleOrders(save).map((ord) => (
                    <div
                      key={ord.id}
                      className="flex items-center justify-between gap-2 text-[10px] bg-white/80 dark:bg-slate-900/80 rounded-lg px-2 py-1.5 border border-amber-500/20"
                    >
                      <div className="min-w-0">
                        <p className="font-bold truncate">
                          {ord.brand} {ord.modelName}
                        </p>
                        <p className="font-mono text-slate-500 dark:text-slate-400">
                          {ord.status === 'ready_for_pickup'
                            ? '● Gotowe do odbioru w salonie!'
                            : `Odbiór ok. ${ord.deliveryDate}`}
                        </p>
                      </div>
                      {onUpdateSave && ord.status === 'ready_for_pickup' && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = pickupReadyVehicleOrder(save, ord.id);
                            if (res.error) {
                              setGarageFeedback({ type: 'err', text: res.error });
                            } else {
                              onUpdateSave(res.nextState);
                              setGarageFeedback({ type: 'ok', text: res.message || 'Odebrano pojazd!' });
                            }
                          }}
                          className="rounded bg-emerald-600 text-white px-2 py-1 font-bold shrink-0 cursor-pointer"
                        >
                          Odbierz
                        </button>
                      )}
                      {onUpdateSave && ord.status === 'in_production' && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = cancelPendingVehicleOrder(save, ord.id);
                            if (res.error) {
                              setGarageFeedback({ type: 'err', text: res.error });
                            } else {
                              onUpdateSave(res.nextState);
                              setGarageFeedback({ type: 'ok', text: res.message || 'Anulowano zamówienie.' });
                            }
                          }}
                          className="rounded border border-red-400/60 text-red-700 dark:text-red-300 px-2 py-1 font-semibold shrink-0 cursor-pointer"
                        >
                          Anuluj
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {models.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-center space-y-2">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500">
                    <Car className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Brak modeli dla marki {activeBrand}
                  </p>
                </div>
              ) : (
                models.map((m) => {
                  const savedDraft = save.savedModelConfigs?.[m.id];
                  const previewRes = calculateModelConfiguration(m, savedDraft);
                  const stockInfo = getDealershipStockStatus(m, save);
                  return (
                    <div
                      key={m.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                    >
                      <div className="h-24 w-full bg-white border-b border-slate-100 dark:border-slate-800 flex items-center justify-center px-3 py-1.5">
                        <Car2DThumbnail config={previewRes.config} className="w-full h-full" />
                      </div>
                      <div className="p-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1">
                              <p className="text-xs font-semibold truncate">
                                {m.brand} {m.model}
                              </p>
                              {(m.fuelType === 'Elektryczny' || previewRes.config.fuelType === 'Elektryczny') && (
                                <span className="rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-1 py-0.2 text-[8px] font-bold">
                                  ⚡ EV
                                </span>
                              )}
                              {m.isPassengerVariant && (
                                <span className="rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 px-1 py-0.2 text-[8px] font-bold">
                                  Osobowa
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                              {m.seriesLabel} · {m.baseHp} KM · {m.drive} · {previewRes.config.fuelType || m.powertrain}
                            </p>
                            <p
                              className={`text-[10px] font-semibold mt-0.5 ${
                                stockInfo.hasInStockUnits
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {stockInfo.hasInStockUnits
                                ? `● Od ręki (${stockInfo.inStockUnits.length} szt. na placu)`
                                : `○ Na zamówienie z fabryki · ${stockInfo.factoryLeadTimeLabel}`}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="font-mono text-xs font-bold tabular-nums">
                              {formatShowroomModelBasePrice(m, formatPLN, true)}
                            </span>
                            {savedDraft && previewRes.totalPrice !== m.basePrice && (
                              <p className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                                Twój: {formatPLN(previewRes.totalPrice)}
                              </p>
                            )}
                          </div>
                        </div>
                        {m.isDeliveryVan && typeof previewRes.config.cargoVolumeM3 === 'number' && (
                          <p className="text-[10px] font-mono text-sky-700 dark:text-sky-300 tabular-nums">
                            Paka{previewRes.config.cargoVariant ? ` (${previewRes.config.cargoVariant})` : ''}:{' '}
                            {previewRes.config.cargoSpecsApproximate ? 'ok. ' : ''}
                            {previewRes.config.cargoVolumeM3.toFixed(2).replace('.', ',')} m³
                            {typeof previewRes.config.cargoLengthM === 'number' &&
                            typeof previewRes.config.cargoWidthM === 'number' &&
                            typeof previewRes.config.cargoHeightM === 'number'
                              ? ` · ${previewRes.config.cargoLengthM.toFixed(2).replace('.', ',')}×${previewRes.config.cargoWidthM.toFixed(2).replace('.', ',')}×${previewRes.config.cargoHeightM.toFixed(2).replace('.', ',')} m`
                              : ' · wymiary orientacyjne'}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug line-clamp-2">
                          {m.description}
                        </p>
                        <button
                          type="button"
                          onClick={() => onOpenShowroomConfigurator(m.id)}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 py-1.5 text-xs font-medium text-white dark:text-slate-900 hover:opacity-90 cursor-pointer"
                        >
                          <Car className="w-3.5 h-3.5" />
                          Otwórz konfigurator modelu
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
