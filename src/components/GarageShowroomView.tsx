import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpDown,
  Banknote,
  Briefcase,
  Building2,
  Camera,
  Car,
  Check,
  Compass,
  CreditCard,
  Dices,
  Eye,
  Heart,
  KeyRound,
  Landmark,
  Layers,
  Lock,
  Navigation,
  Palette,
  PhoneCall,
  RotateCcw,
  Scale,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Store,
  Tag,
  Timer,
  Trash2,
  Truck,
  Wrench,
  X,
} from 'lucide-react';
import { MotoCenterModal } from './moto/MotoCenterModal';
import { AddInteriorStudio } from './AddInteriorStudio';
import { getBrandAsset } from '../assets/cars/carAssetsRegistry';
import { calculateMonthlyInstallment, formatPLN, formatShortDatePL, getExactAge } from '../game/catalog';
import {
  BrandExtraOption,
  calculateModelConfiguration,
  calculateMonthlyAcPremium,
  CAR_WHEELS,
  CarConfiguration,
  CarModelSpec,
  CarScenery,
  estimateZeroToHundred,
  formatShowroomModelBasePrice,
  getBrandCatalog,
  getCarAdasCapabilities,
  getDefaultDraftForModel,
  getOlxSellerPaymentBadge,
  OlxCarListing,
  OPTIONAL_SAFETY_PACKAGES,
  OwnedCar,
  resolveOlxSellerPaymentMethod,
  SafetyPackageId,
  sanitizeDraftForModel,
  SavedModelDraftConfig,
  SHOWROOM_BRANDS,
  SHOWROOM_MODELS,
  ShowroomBrandName,
  STANDARD_GSR2_SAFETY_SYSTEMS,
} from '../game/cars';
import { resolveVehiclePhysicsSpec } from '../game/vehiclePhysics';
import { LegalDocumentModal } from './LegalDocumentModal';
import {
  buyCarSafetyPackage,
  buyOlxCar,
  buyoutLeasedCar,
  buyShopItem,
  buyShowroomCar,
  completeDrivingTrip,
  getEffectivePhoneChargeSource,
  isPlayerInPrison,
  listOwnedCarOnOlx,
  POLISH_SHOP_ITEMS,
  purchaseOrRenewCarAc,
  recoverImpoundedCar,
  repairOwnedCar,
  saveGalleryPhoto,
  sellOwnedCarInstant,
  setPhoneChargingState,
  startCarLeasingPurchase,
  toggleCarAcAutoRenew,
  triggerDrivingPoliceStop,
  triggerDrugDrivingPoliceStop,
  updateOwnedCarScenery,
} from '../game/engine';
import { hasPlayerCatCLicense } from '../game/truckingEngine';
import {
  AC_INSURANCE_TIERS,
  calculateLeasingQuote,
  formatServiceDuration,
  getBrandWarrantySpec,
  getCarWarrantyStatus,
  hasCarCollisionOrMechanicalDamage,
  isCarInWorkshopQueue,
  quoteRepairForCar,
} from '../game/carService';
import { AutoCentrumModal } from './AutoCentrumModal';
import { CarPerspectiveImportModal } from './CarPerspectiveImportModal';
import { CarPerspectiveGalleryModal } from './CarPerspectiveGalleryModal';
import { ActiveTab, SaveGame } from '../game/types';
import { Car2DThumbnail, Car2DViewer, Wheel2DPreview } from './Car2DViewer';
import { EngineSoundPreviewBar } from './EngineSoundPreviewBar';
import { GarageWorkshopPanel } from './GarageWorkshopPanel';
import { PolishRoadType } from './DriverCockpitOverlay';
import {
  DriveDestinationId,
  DrivingSceneAI,
  DrivingTripResult,
} from './DrivingSceneAI';
import { VehicleSpecsSummaryCard } from './VehicleSpecsSummaryCard';
import { CarRentalHostModal } from './CarRentalHostModal';
import { ensureP2PRentalState } from '../game/p2pCarRentalEngine';
import {
  DEFAULT_OPTIONAL_THEFT_ADDON,
  OptionalPurchaseTheftAddonState,
  OptionalPurchaseTheftInsuranceBox,
  VehicleTheftInsurancePanel,
} from './VehicleTheftInsurancePanel';
import { purchaseVehicleTheftPolicy } from '../game/vehicleInsuranceSystem';
import { UniversalVehicleConfigurator } from './UniversalVehicleConfigurator';
import {
  cancelPendingVehicleOrder,
  formatLeadTimeLabel,
  getActivePendingVehicleOrders,
  getDealershipStockStatus,
  pickupReadyVehicleOrder,
} from '../game/showroomOrdersSystem';
import {
  getAllVehiclePhotoSummaries,
  VEHICLE_PHOTOS_CHANGED_EVENT,
  VehiclePhotoSummary,
} from '../game/vehiclePhotosDb';
import {
  formatInstallTimePL,
  isInsuranceAddonActive,
} from '../game/universalConfiguratorCatalog';

interface GarageShowroomViewProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onSetTimeSpeed?: (speed: number) => void;
  initialShowroomModelId?: string | null;
  initialModeRequest?: {
    mode: 'garage' | 'showroom' | 'favorites' | 'compare';
    nonce: number;
  } | null;
  inspectedOlxListing?: OlxCarListing | null;
  onClearExternalFocus?: () => void;
  onOpenPhoneApp?: (app: 'olx' | 'gallery' | 'bank') => void;
  onNavigate?: (tab: ActiveTab) => void;
  onDrivingModeChange?: (driving: boolean) => void;
}

const ROAD_BIOMES: Array<{
  id: PolishRoadType;
  title: string;
  subtitle: string;
}> = [
  {
    id: 'city',
    title: 'Miasto PL',
    subtitle: 'Ulice, pasy, sygnalizacja świetlna, bloki i ruch miejski',
  },
  {
    id: 'national',
    title: 'Droga krajowa (DK)',
    subtitle: 'Polski asfalt, zielone tablice kierunkowe, barierki i drzewa',
  },
  {
    id: 'village',
    title: 'Polska wieś / trasa lokalna',
    subtitle: 'Węższa droga, pola, brzozy, słupy energetyczne i zabudowa',
  },
  {
    id: 'highway',
    title: 'Ekspresowa / Autostrada (S / A)',
    subtitle: 'Wielopasmówka, bramownice, wyższe prędkości',
  },
];

const CUSTOM_UPHOLSTERY_SWATCHES: Array<{ name: string; hex: string }> = [
  { name: 'Czarna Nappa', hex: '#1a1d24' },
  { name: 'Antracyt', hex: '#2f3540' },
  { name: 'Koniakowy', hex: '#8b4a2b' },
  { name: 'Karmelowy Cuoio', hex: '#a46434' },
  { name: 'Bordowy', hex: '#6f1d28' },
  { name: 'Czerwony Sport', hex: '#991b1b' },
  { name: 'Kremowy', hex: '#d8ccb8' },
  { name: 'Kość słoniowa', hex: '#ebe6dc' },
  { name: 'Granatowy', hex: '#1d2d44' },
  { name: 'Butelkowa zieleń', hex: '#1f3a2e' },
];

const CUSTOM_WHEEL_COLOR_SWATCHES: Array<{ name: string; hex: string }> = [
  { name: 'Srebrne', hex: '#cbd5e1' },
  { name: 'Tytanowe', hex: '#94a3b8' },
  { name: 'Antracyt', hex: '#475569' },
  { name: 'Czarny połysk', hex: '#18181b' },
  { name: 'Czarny mat', hex: '#27272a' },
  { name: 'Złote Motorsport', hex: '#d4af37' },
  { name: 'Brązowe', hex: '#8c6239' },
  { name: 'Białe Rally', hex: '#f8fafc' },
];

const CUSTOM_CALIPER_SWATCHES: Array<{ name: string; hex: string }> = [
  { name: 'Srebrne', hex: '#94a3b8' },
  { name: 'Czerwone Sport', hex: '#dc2626' },
  { name: 'Żółte Ceramic', hex: '#facc15' },
  { name: 'Niebieskie', hex: '#2563eb' },
  { name: 'Złote', hex: '#d97706' },
  { name: 'Zielone Acid', hex: '#65a30d' },
  { name: 'Czarne', hex: '#18181b' },
];

const CUSTOM_INTERIOR_ACCENT_SWATCHES: Array<{ name: string; hex: string }> = [
  { name: 'Czerwony', hex: '#ef4444' },
  { name: 'Złoty', hex: '#eab308' },
  { name: 'Niebieski', hex: '#3b82f6' },
  { name: 'Cyjan', hex: '#06b6d4' },
  { name: 'Fioletowy', hex: '#a855f7' },
  { name: 'Bursztynowy', hex: '#f59e0b' },
  { name: 'Zielony', hex: '#22c55e' },
  { name: 'Biały', hex: '#f8fafc' },
];

export const GarageShowroomView: React.FC<GarageShowroomViewProps> = ({
  save,
  onUpdateSave,
  onSetTimeSpeed,
  initialShowroomModelId,
  initialModeRequest,
  inspectedOlxListing,
  onClearExternalFocus,
  onOpenPhoneApp,
  onNavigate,
  onDrivingModeChange,
}) => {
  const saveRef = useRef(save);
  saveRef.current = save;
  const [mode, setMode] = useState<'garage' | 'showroom' | 'favorites' | 'compare' | 'olx'>(
    inspectedOlxListing
      ? 'olx'
      : initialShowroomModelId
      ? 'showroom'
      : initialModeRequest
      ? initialModeRequest.mode
      : (save.ownedCars || []).length > 0
      ? 'garage'
      : 'showroom'
  );
  const [selectedOwnedCarId, setSelectedOwnedCarId] = useState<string>(
    save.ownedCars?.[0]?.id ?? ''
  );
  const [garageViewMode, setGarageViewMode] = useState<'workshop' | 'classic'>('workshop');
  const [showroomSubMode, setShowroomSubMode] = useState<'interior' | 'catalog'>(
    initialShowroomModelId ? 'catalog' : 'interior'
  );
  const [salonPaymentMethod, setSalonPaymentMethod] = useState<'cash' | 'bank'>('cash');

  // Interactive Garage Modals: Action Menu ("Co chcesz zrobić?"), Destination Picker, Driving Scene, Shop
  const [actionMenuCar, setActionMenuCar] = useState<OwnedCar | null>(null);
  const [sellExpandedInModal, setSellExpandedInModal] = useState(false);
  const [sellAskPrice, setSellAskPrice] = useState<string>('');
  const [destinationCar, setDestinationCar] = useState<OwnedCar | null>(null);
  const [freeRoamExpanded, setFreeRoamExpanded] = useState(false);
  const [activeDrive, setActiveDrive] = useState<{
    car: OwnedCar;
    destination: DriveDestinationId;
    destinationLabel: string;
    roadType: PolishRoadType;
    isTestDrive?: boolean;
    testDriveModelId?: string;
  } | null>(null);
  const TEST_DRIVE_DURATION_SEC = 180;
  const [testDriveRemainingSec, setTestDriveRemainingSec] = useState<number | null>(null);

  const formatCountdown = (sec: number) => {
    const safe = Math.max(0, Math.floor(sec));
    const mm = String(Math.floor(safe / 60)).padStart(2, '0');
    const ss = String(safe % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  useEffect(() => {
    const isDrivingNow = activeDrive !== null;
    onDrivingModeChange?.(isDrivingNow);
    if (isDrivingNow && saveRef.current.timeSpeed > 5) {
      onSetTimeSpeed?.(5);
    }
    return () => {
      onDrivingModeChange?.(false);
    };
  }, [activeDrive, onDrivingModeChange, onSetTimeSpeed]);

  useEffect(() => {
    if (!activeDrive?.isTestDrive) return;
    const timerId = window.setInterval(() => {
      setTestDriveRemainingSec((prev) => {
        if (prev === null) return null;
        return prev <= 1 ? 0 : prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [activeDrive?.isTestDrive]);

  useEffect(() => {
    if (activeDrive?.isTestDrive && testDriveRemainingSec === 0) {
      const carLabel = `${activeDrive.car.config.brand} ${activeDrive.car.config.modelName}`;
      setActiveDrive(null);
      setTestDriveRemainingSec(null);
      setNotice({
        ok: true,
        text: `Czas jazdy próbnej (03:00) dobiegł końca. Auto ${carLabel} wróciło bezpiecznie do salonu.`,
      });
    }
  }, [activeDrive, testDriveRemainingSec]);

  const [shopModalOpen, setShopModalOpen] = useState(false);

  // Showroom Brand Catalog & Universal Configurator State
  const [selectedBrand, setSelectedBrand] = useState<ShowroomBrandName>(
    SHOWROOM_BRANDS[0] ?? 'Audi'
  );
  const [seriesFilter, setSeriesFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchAllBrands, setSearchAllBrands] = useState<boolean>(false);
  const [bodyFilter, setBodyFilter] = useState<string>('ALL');
  const [fuelFilter, setFuelFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc' | 'hp_desc' | 'name_asc'>('default');
  const [activeConfigModelId, setActiveConfigModelId] = useState<string | null>(
    initialShowroomModelId ?? null
  );
  const [retrofitCarId, setRetrofitCarId] = useState<string | null>(null);
  const [photoSummaries, setPhotoSummaries] = useState<Record<string, VehiclePhotoSummary>>({});
  const [olxScenery, setOlxScenery] = useState<CarScenery>('parking');
  const [loanTerm, setLoanTerm] = useState<number>(36);
  const [leasingTerm, setLeasingTerm] = useState<24 | 36 | 48>(36);
  const [leasingInitialPct, setLeasingInitialPct] = useState<number>(10);
  const [autoCentrumModal, setAutoCentrumModal] = useState<{
    tab: 'mechanic' | 'tuning' | 'warranty' | 'insurance';
    carId?: string;
  } | null>(null);
  const [motoCenterServiceOpen, setMotoCenterServiceOpen] = useState(false);
  const [impoundPayMethod, setImpoundPayMethod] = useState<'bank' | 'cash'>('bank');
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [perspectiveGalleryCar, setPerspectiveGalleryCar] = useState<OwnedCar | null>(null);
  const [rentalHostModal, setRentalHostModal] = useState<{
    carId?: string;
    tab?: 'inquiries' | 'offers' | 'active' | 'history';
  } | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [purchaseTheftAddon, setPurchaseTheftAddon] = useState<OptionalPurchaseTheftAddonState>(
    DEFAULT_OPTIONAL_THEFT_ADDON
  );
  const p2pState = useMemo(() => ensureP2PRentalState(save), [save]);

  useEffect(() => {
    if (inspectedOlxListing) {
      setMode('olx');
      setOlxScenery('parking');
    }
  }, [inspectedOlxListing]);

  useEffect(() => {
    if (initialShowroomModelId) {
      const found = SHOWROOM_MODELS.find((m) => m.id === initialShowroomModelId);
      if (found) {
        setSelectedBrand(found.brand);
        setActiveConfigModelId(found.id);
        setRetrofitCarId(null);
        setSeriesFilter('ALL');
        setMode('showroom');
      }
      onClearExternalFocus?.();
    }
  }, [initialShowroomModelId, onClearExternalFocus]);

  useEffect(() => {
    if (!initialModeRequest) return;
    setMode(initialModeRequest.mode);
    setRetrofitCarId(null);
    if (initialModeRequest.mode === 'showroom') {
      setActiveConfigModelId(null);
    }
  }, [initialModeRequest?.nonce]);

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      void getAllVehiclePhotoSummaries().then((map) => {
        if (alive) setPhotoSummaries(map);
      });
    };
    refresh();
    window.addEventListener(VEHICLE_PHOTOS_CHANGED_EVENT, refresh);
    return () => {
      alive = false;
      window.removeEventListener(VEHICLE_PHOTOS_CHANGED_EVENT, refresh);
    };
  }, []);

  const ownedCars = save.ownedCars || [];
  useEffect(() => {
    if (ownedCars.length > 0 && !ownedCars.some((c) => c.id === selectedOwnedCarId)) {
      setSelectedOwnedCarId(ownedCars[0].id);
    }
  }, [ownedCars, selectedOwnedCarId]);

  const activeOwnedCar =
    ownedCars.find((c) => c.id === selectedOwnedCarId) ?? ownedCars[0] ?? null;

  const retrofitCar = useMemo(
    () => (retrofitCarId ? ownedCars.find((c) => c.id === retrofitCarId) ?? null : null),
    [retrofitCarId, ownedCars]
  );

  // Favorites & Comparison (persistent inside SaveGame)
  const favoriteModelIds = save.favoriteCarModelIds || [];
  const comparedModelIds = save.comparedCarModelIds || [];

  const handleToggleFavoriteModel = (modelId: string) => {
    const exists = favoriteModelIds.includes(modelId);
    const nextIds = exists
      ? favoriteModelIds.filter((id) => id !== modelId)
      : [...favoriteModelIds, modelId];
    onUpdateSave({ ...save, favoriteCarModelIds: nextIds });
    setNotice({
      ok: true,
      text: exists ? 'Usunięto model z ulubionych.' : 'Dodano model do ulubionych.',
    });
  };

  const handleToggleCompareModel = (modelId: string) => {
    const exists = comparedModelIds.includes(modelId);
    if (!exists && comparedModelIds.length >= 3) {
      setNotice({
        ok: false,
        text: 'Możesz porównywać maksymalnie 3 modele jednocześnie. Usuń jeden z porównywarki, aby dodać kolejny.',
      });
      return;
    }
    const nextIds = exists
      ? comparedModelIds.filter((id) => id !== modelId)
      : [...comparedModelIds, modelId];
    onUpdateSave({ ...save, comparedCarModelIds: nextIds });
    setNotice({
      ok: true,
      text: exists ? 'Usunięto model z porównywarki.' : 'Dodano model do porównywarki.',
    });
  };

  const favoriteModels = useMemo(
    () =>
      favoriteModelIds
        .map((id) => SHOWROOM_MODELS.find((m) => m.id === id))
        .filter((m): m is CarModelSpec => Boolean(m)),
    [favoriteModelIds]
  );

  const comparedModels = useMemo(
    () =>
      comparedModelIds
        .map((id) => SHOWROOM_MODELS.find((m) => m.id === id))
        .filter((m): m is CarModelSpec => Boolean(m)),
    [comparedModelIds]
  );

  // Brand-scoped & cross-brand model list
  const brandModels = useMemo(
    () => SHOWROOM_MODELS.filter((m) => m.brand === selectedBrand),
    [selectedBrand]
  );

  const brandSeriesOptions = useMemo(() => {
    const unique: string[] = [];
    for (const m of brandModels) {
      if (!unique.includes(m.seriesLabel)) unique.push(m.seriesLabel);
    }
    return unique;
  }, [brandModels]);

  const bodyTypeOptions = useMemo(() => {
    const source = searchAllBrands ? SHOWROOM_MODELS : brandModels;
    const set = new Set<string>();
    for (const m of source) {
      if (m.bodyType) set.add(m.bodyType);
    }
    return Array.from(set).sort();
  }, [searchAllBrands, brandModels]);

  const filteredBrandModels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const baseList = searchAllBrands ? SHOWROOM_MODELS : brandModels;
    const filtered = baseList.filter((m) => {
      if (!searchAllBrands && seriesFilter !== 'ALL' && m.seriesLabel !== seriesFilter) return false;
      if (bodyFilter !== 'ALL' && m.bodyType !== bodyFilter) return false;
      if (fuelFilter !== 'ALL') {
        const txt = `${m.fuelType ?? ''} ${m.powertrain}`.toLowerCase();
        if (fuelFilter === 'ev' && !txt.includes('elektr') && !txt.includes('ev') && !txt.includes('e-tech')) return false;
        if (fuelFilter === 'hybrid' && !txt.includes('hybryd') && !txt.includes('hybrid') && !txt.includes('phev')) return false;
        if (fuelFilter === 'diesel' && !txt.includes('diesel') && !txt.includes('tdi') && !txt.includes('cdi') && !txt.includes('dci')) return false;
        if (fuelFilter === 'petrol' && (txt.includes('elektr') || txt.includes('diesel') || txt.includes('tdi') || txt.includes('cdi') || txt.includes('dci'))) return false;
      }
      if (!q) return true;
      return `${m.brand} ${m.model} ${m.segment} ${m.powertrain} ${m.seriesLabel} ${m.bodyType}`
        .toLowerCase()
        .includes(q);
    });
    if (sortBy === 'price_asc') return [...filtered].sort((a, b) => a.basePrice - b.basePrice);
    if (sortBy === 'price_desc') return [...filtered].sort((a, b) => b.basePrice - a.basePrice);
    if (sortBy === 'hp_desc') return [...filtered].sort((a, b) => b.baseHp - a.baseHp);
    if (sortBy === 'name_asc') {
      return [...filtered].sort((a, b) => `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`, 'pl'));
    }
    return filtered;
  }, [brandModels, searchAllBrands, seriesFilter, bodyFilter, fuelFilter, sortBy, searchQuery]);

  // Active model being configured in Stage B
  const activeModel: CarModelSpec | null = useMemo(
    () =>
      activeConfigModelId
        ? SHOWROOM_MODELS.find((m) => m.id === activeConfigModelId) ?? null
        : null,
    [activeConfigModelId]
  );

  const activeCatalog = useMemo(
    () => (activeModel ? getBrandCatalog(activeModel.brand) : getBrandCatalog(selectedBrand)),
    [activeModel, selectedBrand]
  );

  const activeDraft: SavedModelDraftConfig | null = useMemo(() => {
    if (!activeModel) return null;
    const saved = save.savedModelConfigs?.[activeModel.id];
    return sanitizeDraftForModel(activeModel, saved);
  }, [activeModel, save.savedModelConfigs]);

  const configured = useMemo(() => {
    if (!activeModel) return null;
    return calculateModelConfiguration(activeModel, activeDraft);
  }, [activeModel, activeDraft]);

  const configuredPhysics = useMemo(
    () =>
      activeModel && configured
        ? resolveVehiclePhysicsSpec({ model: activeModel, config: configured.config })
        : null,
    [activeModel, configured]
  );

  const configuredZeroToHundred = configuredPhysics
    ? `${configuredPhysics.computedZeroToHundredSec.toFixed(1)} s`
    : '—';

  // Strict model-filtered options for Stage B configurator
  const allowedWheelSizes = useMemo(() => {
    if (!activeModel) return [];
    return activeCatalog.wheelSizes.filter((s) =>
      activeModel.allowedWheelSizes.includes(s.sizeInch)
    );
  }, [activeModel, activeCatalog]);

  const allowedWheelPatterns = useMemo(() => {
    if (!activeModel) return [];
    return activeCatalog.wheelPatterns.filter((p) =>
      activeModel.allowedWheelPatterns.includes(p.id)
    );
  }, [activeModel, activeCatalog]);

  const allowedWheelFinishes = useMemo(() => {
    if (!activeModel) return [];
    return activeCatalog.wheelFinishes.filter((f) =>
      activeModel.allowedWheelFinishes.includes(f.id)
    );
  }, [activeModel, activeCatalog]);

  const allowedUpholsteries = useMemo(() => {
    if (!activeModel) return [];
    return activeCatalog.upholsteries.filter((u) =>
      activeModel.allowedUpholsteryIds.includes(u.id)
    );
  }, [activeModel, activeCatalog]);

  const categorizedExtras = useMemo(() => {
    if (!activeModel) {
      return { main: [], ev: [], utility: [], service: [] };
    }
    const allowed = activeCatalog.extras.filter((e) =>
      activeModel.allowedExtraIds.includes(e.id)
    );
    return {
      main: allowed.filter(
        (e) => e.category !== 'ev' && e.category !== 'utility' && e.category !== 'service'
      ),
      ev: allowed.filter((e) => e.category === 'ev'),
      utility: allowed.filter((e) => e.category === 'utility'),
      service: allowed.filter((e) => e.category === 'service'),
    };
  }, [activeModel, activeCatalog]);

  const ageYears = getExactAge(save.birthDate, save.currentDate).years;
  const isAdult = ageYears >= 18;

  const downPayment = configured ? Math.round(configured.totalPrice * 0.2) : 0;
  const financedAmount = configured ? Math.round(configured.totalPrice - downPayment) : 0;
  const estInstallment = configured
    ? calculateMonthlyInstallment(financedAmount, 10.9, loanTerm)
    : 0;

  const liveOlxListing = inspectedOlxListing
    ? (save.olxListings || []).find((l) => l.id === inspectedOlxListing.id) ??
      inspectedOlxListing
    : null;

  // Persist changes to a specific model's draft configuration in SaveGame
  const updateModelDraft = (
    model: CarModelSpec,
    patch: Partial<SavedModelDraftConfig>
  ) => {
    const current = sanitizeDraftForModel(model, save.savedModelConfigs?.[model.id]);
    const nextDraft = sanitizeDraftForModel(model, { ...current, ...patch });
    onUpdateSave({
      ...save,
      savedModelConfigs: {
        ...(save.savedModelConfigs || {}),
        [model.id]: nextDraft,
      },
    });
  };

  const handleToggleExtra = (model: CarModelSpec, extra: BrandExtraOption) => {
    const current = sanitizeDraftForModel(model, save.savedModelConfigs?.[model.id]);
    const exists = current.extraIds.includes(extra.id);
    let nextExtraIds: string[];
    if (exists) {
      nextExtraIds = current.extraIds.filter((id) => id !== extra.id);
    } else {
      const catalog = getBrandCatalog(model.brand);
      const filtered = extra.exclusiveGroup
        ? current.extraIds.filter((id) => {
            const existing = catalog.extras.find((e) => e.id === id);
            return existing?.exclusiveGroup !== extra.exclusiveGroup;
          })
        : current.extraIds;
      nextExtraIds = [...filtered, extra.id];
    }
    updateModelDraft(model, { extraIds: nextExtraIds });
  };

  const handleToggleSafetyPackage = (model: CarModelSpec, pkgId: SafetyPackageId) => {
    const current = sanitizeDraftForModel(model, save.savedModelConfigs?.[model.id]);
    const currentSafety = current.safetyPackageIds ?? [];
    const exists = currentSafety.includes(pkgId);
    const nextSafety = exists
      ? currentSafety.filter((id) => id !== pkgId)
      : [...currentSafety, pkgId];
    updateModelDraft(model, { safetyPackageIds: nextSafety });
  };

  const handleResetModelConfig = (model: CarModelSpec) => {
    const defaultDraft = getDefaultDraftForModel(model);
    onUpdateSave({
      ...save,
      savedModelConfigs: {
        ...(save.savedModelConfigs || {}),
        [model.id]: defaultDraft,
      },
    });
    setNotice({
      ok: true,
      text: `Przywrócono fabryczną konfigurację dla ${model.brand} ${model.model}.`,
    });
  };

  const handleSelectBrand = (nextBrand: ShowroomBrandName) => {
    setSelectedBrand(nextBrand);
    setSeriesFilter('ALL');
    setSearchQuery('');
    setActiveConfigModelId(null);
  };

  // Live Garage 2D Tuning updater (persists changes to ownedCar.config in save state)
  const handleUpdateOwnedCarConfig = (carId: string, patch: Partial<CarConfiguration>) => {
    const target = (save.ownedCars || []).find((c) => c.id === carId);
    if (target?.confiscatedByPolice) {
      setNotice({
        ok: false,
        text: '🚔 Ten pojazd został zarekwirowany przez Policję (Przepadek / Dowód) i nie można go modyfikować.',
      });
      return;
    }
    const nextCars = (save.ownedCars || []).map((c) =>
      c.id === carId
        ? {
            ...c,
            config: {
              ...c.config,
              ...patch,
            },
          }
        : c
    );
    onUpdateSave({
      ...save,
      ownedCars: nextCars,
    });
  };

  const openCarActionMenu = (car: OwnedCar) => {
    setSelectedOwnedCarId(car.id);
    if (car.confiscatedByPolice) {
      setActionMenuCar(null);
      setNotice({
        ok: false,
        text: '🚔 ZAREKWIROWANY PRZEZ POLICJĘ (Przepadek / Dowód) — pojazd jest trwale wyłączony z użytku oraz sprzedaży.',
      });
      return;
    }
    setActionMenuCar(car);
    setSellExpandedInModal(false);
    setSellAskPrice(String(car.currentValue));
  };

  const startDrive = (
    car: OwnedCar,
    destination: DriveDestinationId,
    destinationLabel: string,
    roadType: PolishRoadType
  ) => {
    if (car.confiscatedByPolice) {
      setDestinationCar(null);
      setNotice({
        ok: false,
        text: '🚔 Ten pojazd został zarekwirowany przez Policję i nie może wyjechać na drogę.',
      });
      return;
    }
    if ((car.isTruckCatC || car.config?.isTruckCatC) && !hasPlayerCatCLicense(save)) {
      setDestinationCar(null);
      setNotice({
        ok: false,
        text: '⛔ Brak uprawnień! Aby prowadzić samochód ciężarowy kat. C (12 t DMC), zdaj prawo jazdy kategorii C w MORD lub w zakładce Praca → Transport ciężarowy.',
      });
      return;
    }
    setDestinationCar(null);
    setActionMenuCar(null);
    setFreeRoamExpanded(false);
    onUpdateSave({
      ...save,
      phoneCharging: save.phoneChargeSource === 'auto' ? Boolean(save.phoneCharging) : false,
      phoneChargeSource: save.phoneChargeSource === 'auto' ? 'auto' : 'brak',
      playerLocation: {
        zone: 'auto',
        x: save.playerLocation?.x ?? 520,
        y: save.playerLocation?.y ?? 382,
      },
    });
    setTestDriveRemainingSec(null);
    setActiveDrive({ car, destination, destinationLabel, roadType });
  };

  const handleStartShowroomTestDrive = (model: CarModelSpec) => {
    const currentSave = saveRef.current;
    const savedDraft = currentSave.savedModelConfigs?.[model.id];
    const previewRes = calculateModelConfiguration(model, savedDraft);
    const demoYear = new Date(`${currentSave.currentDate}T12:00:00`).getFullYear() || 2026;
    const demoCar: OwnedCar = {
      id: `testdrive_${model.id}_${Date.now()}`,
      config: previewRes.config,
      year: demoYear,
      mileageKm: 12,
      purchasePrice: previewRes.totalPrice,
      currentValue: previewRes.totalPrice,
      monthlyUpkeep: previewRes.monthlyUpkeep,
      acquiredDate: currentSave.currentDate,
      source: 'showroom',
      scenery: 'showroom',
      plateNumber: 'DEMO 01',
      fuelType: model.fuelType,
      fuelPct: 100,
      techPct: 100,
      cleanlinessPct: 100,
      ocPolicyActive: true,
    };
    setTestDriveRemainingSec(TEST_DRIVE_DURATION_SEC);
    setActiveDrive({
      car: demoCar,
      destination: 'freeroam',
      destinationLabel: `Jazda próbna: ${model.brand} ${model.model}`,
      roadType: 'city',
      isTestDrive: true,
      testDriveModelId: model.id,
    });
  };

  const handleFinishTrip = (result: DrivingTripResult) => {
    if (!activeDrive) return;
    if (activeDrive.isTestDrive) {
      const carLabel = `${activeDrive.car.config.brand} ${activeDrive.car.config.modelName}`;
      setActiveDrive(null);
      setTestDriveRemainingSec(null);
      setNotice({
        ok: true,
        text: `Zakończono jazdę próbną modelu ${carLabel} (${result.distanceKm.toFixed(1)} km). Auto wróciło do salonu bez opłat.`,
      });
      return;
    }
    const currentSave = saveRef.current;
    const car =
      (currentSave.ownedCars || []).find((c) => c.id === activeDrive.car.id) ?? activeDrive.car;
    let updated = completeDrivingTrip(
      currentSave,
      car.id,
      result.distanceKm,
      result.fuelCostPln,
      activeDrive.destinationLabel
    );
    updated = {
      ...updated,
      phoneCharging: false,
      phoneChargeSource: 'brak',
      playerLocation: {
        zone: result.arrived && result.destination !== 'freeroam' ? 'zewnatrz' : 'dom',
        x: result.arrived && result.destination !== 'freeroam' ? 520 : 186,
        y: result.arrived && result.destination !== 'freeroam' ? 382 : 120,
      },
    };
    if (typeof result.stressAfter === 'number') {
      updated = {
        ...updated,
        stress: Math.max(0, Math.min(100, Math.round(result.stressAfter))),
      };
    }

    if (result.policeStopImpairedReason) {
      const stopRes =
        result.policeStopImpairedReason === 'drug_dui'
          ? triggerDrugDrivingPoliceStop(updated, car.id, {
              speedKmh: result.measuredSpeedKmh ?? 65,
              locationLabel: activeDrive.destinationLabel,
            })
          : triggerDrivingPoliceStop(updated, car.id, 'dui', {
              speedKmh: result.measuredSpeedKmh ?? 65,
              locationLabel: activeDrive.destinationLabel,
            });
      onUpdateSave(stopRes.nextState);
      setActiveDrive(null);
      setNotice({ ok: false, text: stopRes.message });
      return;
    }

    if (result.policeStopNoLicense) {
      const stopRes = triggerDrivingPoliceStop(updated, car.id, 'no_license', {
        speedKmh: result.measuredSpeedKmh ?? 75,
        locationLabel: activeDrive.destinationLabel,
      });
      onUpdateSave(stopRes.nextState);
      setActiveDrive(null);
      setNotice({ ok: false, text: stopRes.message });
      return;
    }

    onUpdateSave(updated);
    setActiveDrive(null);

    if (result.distanceKm > 0.05) {
      setNotice({
        ok: true,
        text: `Zakończono trasę (${result.distanceKm.toFixed(1)} km). Przebieg auta zaktualizowany, koszt paliwa: ${formatPLN(result.fuelCostPln)}.`,
      });
    }

    if (result.arrived) {
      switch (result.destination) {
        case 'shop':
          setShopModalOpen(true);
          break;
        case 'showroom':
          setMode('showroom');
          break;
        case 'work':
          onNavigate?.('work');
          break;
        case 'bank':
          onOpenPhoneApp?.('bank');
          break;
        case 'casino':
          onNavigate?.('casino');
          break;
        default:
          break;
      }
    }
  };

  const applyOptionalPurchaseTheftPolicy = (nextState: SaveGame, newCarId?: string): { state: SaveGame; extraNote?: string } => {
    if (!purchaseTheftAddon.enabled || !newCarId) return { state: nextState };
    const polRes = purchaseVehicleTheftPolicy(nextState, {
      vehicleId: newCarId,
      insurerId: purchaseTheftAddon.insurerId,
      durationMonths: purchaseTheftAddon.durationMonths,
      coversContents: purchaseTheftAddon.coversContents,
      payMethod: purchaseTheftAddon.payMethod,
    });
    if (polRes.error) {
      return { state: nextState, extraNote: ` (Polisa kradzieżowa nieaktywna: ${polRes.error})` };
    }
    return { state: polRes.nextState, extraNote: ` + ${polRes.message}` };
  };

  const [pendingVehicleDoc, setPendingVehicleDoc] = useState<
    | { kind: 'showroom'; financingMonths: number }
    | { kind: 'leasing' }
    | { kind: 'olx' }
    | null
  >(null);

  const executeBuyShowroomConfirmed = (
    financingMonths: number,
    signerName: string,
    bankAccountIban?: string
  ) => {
    if (!configured) return;
    const res = buyShowroomCar(
      save,
      configured.config,
      configured.totalPrice,
      configured.monthlyUpkeep,
      financingMonths,
      financingMonths === 0 ? salonPaymentMethod : 'bank'
    );
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    const newCarId = res.nextState.ownedCars[0]?.id;
    const withPol = applyOptionalPurchaseTheftPolicy(res.nextState, newCarId);
    const withDoc: SaveGame = {
      ...withPol.state,
      signedLegalDocuments: [
        {
          id: `${financingMonths > 0 ? 'ukr' : 'uks'}_${Date.now()}`,
          kind: (financingMonths > 0 ? 'vehicle_installment' : 'vehicle_private_sale') as 'vehicle_installment' | 'vehicle_private_sale',
          title:
            financingMonths > 0
              ? `Umowa ratalna: ${configured.config.brand} ${configured.config.modelName}`
              : `Umowa kupna-sprzedaży: ${configured.config.brand} ${configured.config.modelName}`,
          counterparty: financingMonths > 0 ? `Salon ${configured.config.brand} / Bank` : `Salon ${configured.config.brand}`,
          summary:
            financingMonths > 0
              ? `${financingMonths} rat · Wkład 20% (${formatPLN(Math.round(configured.totalPrice * 0.2))})`
              : `Zakup gotówką / przelewem · ${formatPLN(configured.totalPrice)}`,
          amountPln: configured.totalPrice,
          signedDate: save.currentDate,
          signerName,
          bankAccountIban,
        },
        ...(withPol.state.signedLegalDocuments ?? []),
      ].slice(0, 40),
    };
    onUpdateSave(withDoc);
    setPurchaseTheftAddon(DEFAULT_OPTIONAL_THEFT_ADDON);
    setNotice({
      ok: true,
      text: (res.message || 'Auto zostało dodane do Mojego Garażu!') + (withPol.extraNote || ''),
    });
    if (withDoc.ownedCars.length > 0) {
      setSelectedOwnedCarId(withDoc.ownedCars[0].id);
      setMode('garage');
    }
  };

  const handleBuyShowroom = (financingMonths: number) => {
    if (!configured) return;
    setPendingVehicleDoc({ kind: 'showroom', financingMonths });
  };

  const executeBuyShowroomLeasingConfirmed = (signerName: string, bankAccountIban?: string) => {
    if (!configured) return;
    const res = startCarLeasingPurchase(
      save,
      configured.config,
      configured.totalPrice,
      configured.monthlyUpkeep,
      {
        initialFeePct: leasingInitialPct,
        termMonths: leasingTerm,
        buyoutPct: 20,
      }
    );
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    const newCarId = res.nextState.ownedCars[0]?.id;
    const withPol = applyOptionalPurchaseTheftPolicy(res.nextState, newCarId);
    const withDoc: SaveGame = {
      ...withPol.state,
      signedLegalDocuments: [
        {
          id: `ul_${Date.now()}`,
          kind: 'vehicle_leasing' as const,
          title: `Umowa leasingu: ${configured.config.brand} ${configured.config.modelName}`,
          counterparty: `Leasing / Salon ${configured.config.brand}`,
          summary: `${leasingTerm} mies. · Opłata wstępna ${leasingInitialPct}% · Wykup 20%`,
          amountPln: configured.totalPrice,
          signedDate: save.currentDate,
          signerName,
          bankAccountIban,
        },
        ...(withPol.state.signedLegalDocuments ?? []),
      ].slice(0, 40),
    };
    onUpdateSave(withDoc);
    setPurchaseTheftAddon(DEFAULT_OPTIONAL_THEFT_ADDON);
    setNotice({
      ok: true,
      text: (res.message || 'Podpisano leasing i dodano auto do Mojego Garażu!') + (withPol.extraNote || ''),
    });
    if (withDoc.ownedCars.length > 0) {
      setSelectedOwnedCarId(withDoc.ownedCars[0].id);
      setMode('garage');
    }
  };

  const handleBuyShowroomLeasing = () => {
    if (!configured) return;
    setPendingVehicleDoc({ kind: 'leasing' });
  };

  const executeBuyOlxConfirmed = (signerName: string) => {
    if (!liveOlxListing) return;
    const res = buyOlxCar(save, liveOlxListing.id);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    const newCarId = res.nextState.ownedCars[0]?.id;
    const withPol = applyOptionalPurchaseTheftPolicy(res.nextState, newCarId);
    const withDoc: SaveGame = {
      ...withPol.state,
      signedLegalDocuments: [
        {
          id: `uks_${Date.now()}`,
          kind: 'vehicle_private_sale' as const,
          title: `Umowa kupna-sprzedaży: ${liveOlxListing.config.brand} ${liveOlxListing.config.modelName}`,
          counterparty: liveOlxListing.sellerName,
          summary: `Rok ${liveOlxListing.year} · ${liveOlxListing.mileageKm.toLocaleString('pl-PL')} km · ${formatPLN(liveOlxListing.currentPrice)}`,
          amountPln: liveOlxListing.currentPrice,
          signedDate: save.currentDate,
          signerName,
        },
        ...(withPol.state.signedLegalDocuments ?? []),
      ].slice(0, 40),
    };
    onUpdateSave(withDoc);
    setPurchaseTheftAddon(DEFAULT_OPTIONAL_THEFT_ADDON);
    setNotice({ ok: true, text: (res.message || 'Kupiono auto z OLX!') + (withPol.extraNote || '') });
    if (withDoc.ownedCars.length > 0) {
      setSelectedOwnedCarId(withDoc.ownedCars[0].id);
      setMode('garage');
    }
  };

  const handleBuyOlx = () => {
    if (!liveOlxListing) return;
    setPendingVehicleDoc({ kind: 'olx' });
  };

  const handleInstantSell = (carId: string) => {
    const res = sellOwnedCarInstant(save, carId);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setActionMenuCar(null);
    setNotice({ ok: true, text: res.message || 'Sprzedano pojazd.' });
  };

  const handleListOnOlx = (car: OwnedCar) => {
    const ask = Number(sellAskPrice) || car.currentValue;
    const res = listOwnedCarOnOlx(save, car.id, ask);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setActionMenuCar(null);
    setNotice({
      ok: true,
      text: res.message || 'Wystawiono ogłoszenie na OLX w smartfonie.',
    });
  };

  const handleCapturePhoto = (
    title: string,
    sceneryName: string,
    dataUrl: string
  ) => {
    const next = saveGalleryPhoto(save, title, sceneryName, dataUrl);
    onUpdateSave(next);
    setNotice({
      ok: true,
      text: `Zapisano zdjęcie „${title}” w Galerii smartfona.`,
    });
  };

  const activeOwnedBrandCatalog = activeOwnedCar
    ? getBrandCatalog(activeOwnedCar.config.brand)
    : null;

  const selectedBrandAsset = getBrandAsset(selectedBrand);

  const renderExtrasSection = (
    title: string,
    items: BrandExtraOption[],
    model: CarModelSpec,
    draft: SavedModelDraftConfig
  ) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-2.5 pt-1">
        <div className="flex items-baseline justify-between gap-2">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
            {title}
          </h4>
          <span className="text-[11px] font-mono text-slate-400 tabular-nums">
            {items.filter((i) => draft.extraIds.includes(i.id)).length}/{items.length}
          </span>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 overflow-hidden">
          {items.map((opt) => {
            const active = draft.extraIds.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleToggleExtra(model, opt)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900/[0.04] dark:bg-white/[0.06]'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-900/80'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center border transition-colors ${
                      opt.exclusiveGroup ? 'rounded-full' : 'rounded'
                    } ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                  </span>
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-200 leading-snug">
                    {opt.name}
                  </span>
                </div>
                <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap shrink-0">
                  {opt.price > 0 ? `+${formatPLN(opt.price)}` : '0 zł'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // When user is actively configuring/retrofitting a vehicle, render the ONE Universal Configurator cleanly
  if (retrofitCar) {
    return (
      <div className="space-y-4">
        <UniversalVehicleConfigurator
          key={`retrofit-${retrofitCar.id}`}
          mode="retrofit"
          ownedCar={retrofitCar}
          save={save}
          onUpdateSave={onUpdateSave}
          onBackToShowroom={() => {
            setRetrofitCarId(null);
            setActiveConfigModelId(null);
            setMode('showroom');
          }}
          onClose={() => {
            setRetrofitCarId(null);
            setMode('garage');
          }}
          isFavorite={
            retrofitCar.config.modelId
              ? favoriteModelIds.includes(retrofitCar.config.modelId)
              : false
          }
          onToggleFavorite={handleToggleFavoriteModel}
        />
      </div>
    );
  }

  return (
    <div className="garage-showroom-view space-y-5 overflow-x-clip">
      {/* Modernized Top Mode Header */}
      <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Salon Samochodowy i Uniwersalny Konfigurator
            </h2>
            {mode === 'showroom' && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-mono font-bold tabular-nums whitespace-nowrap shrink-0 ${
                  activeDrive?.isTestDrive && typeof testDriveRemainingSec === 'number'
                    ? testDriveRemainingSec <= 30
                      ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-200'
                      : 'border-amber-400 bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-200'
                    : 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                }`}
                title="Czas jazdy próbnej aut z salonu"
              >
                <Timer className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {activeDrive?.isTestDrive && typeof testDriveRemainingSec === 'number'
                    ? `Jazda próbna: ${formatCountdown(testDriveRemainingSec)}`
                    : `Jazda próbna: ${formatCountdown(TEST_DRIVE_DURATION_SEC)}`}
                </span>
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            {SHOWROOM_BRANDS.length} marek · {SHOWROOM_MODELS.length} modeli · jeden konfigurator do zakupu i doposażania aut z garażu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMode('garage')}
            className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              mode === 'garage'
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Car className="w-4 h-4 shrink-0" />
            <span>Mój Garaż ({ownedCars.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('showroom');
              setActiveConfigModelId(null);
            }}
            className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              mode === 'showroom'
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span>Add Interior</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('favorites')}
            className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              mode === 'favorites'
                ? 'bg-rose-600 text-white'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Heart className="w-4 h-4 shrink-0" />
            <span>Ulubione ({favoriteModels.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('compare')}
            className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              mode === 'compare'
                ? 'bg-sky-600 text-white'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Scale className="w-4 h-4 shrink-0" />
            <span>Porównywarka ({comparedModels.length}/3)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setRentalHostModal({
                tab: p2pState.inquiries.length > 0 ? 'inquiries' : 'offers',
                carId: activeOwnedCar?.id,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <KeyRound className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Wynajmuj auta (AutoShare)</span>
            {(p2pState.inquiries.length > 0 || p2pState.activeRentals.length > 0) && (
              <span className="rounded-full bg-emerald-600 text-white px-1.5 py-0.2 font-mono text-[10px]">
                {p2pState.inquiries.length > 0
                  ? `${p2pState.inquiries.length} of.`
                  : `${p2pState.activeRentals.length} w tr.`}
              </span>
            )}
          </button>
          {liveOlxListing && (
            <button
              type="button"
              onClick={() => setMode('olx')}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'olx'
                  ? 'bg-emerald-700 text-white'
                  : 'border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300'
              }`}
            >
              Podgląd OLX: {liveOlxListing.config.brand} {liveOlxListing.config.modelName}
            </button>
          )}
          {onOpenPhoneApp && (
            <button
              type="button"
              onClick={() => onOpenPhoneApp('olx')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Smartphone className="w-3.5 h-3.5" />
              Otwórz OLX w telefonie
            </button>
          )}
          {activeOwnedCar && (
            <button
              type="button"
              onClick={() => setPerspectiveGalleryCar(activeOwnedCar)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5 text-sky-500" />
              <span>📸 Galeria 12 perspektyw ({activeOwnedCar.config.modelName})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 px-3 py-2 text-xs font-semibold text-sky-900 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>📥 Importuj planszę zdjęć (AI)</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
            notice.ok
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
              : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {!isAdult && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2.5">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Masz obecnie {ageYears} lat. Możesz swobodnie konfigurować i zapisywać konfiguracje w salonach, a zakup i rejestracja pojazdu (gotówką lub na raty) odblokują się w dniu 18. urodzin.
          </span>
        </div>
      )}

      {/* MODE 1: PLAYER'S GARAGE */}
      {mode === 'garage' && (
        <div className="space-y-5">
          {/* Switcher between new Garage & Workshop System and Classic Vehicle Manager */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setGarageViewMode('workshop')}
              className={`min-h-[46px] rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition cursor-pointer ${
                garageViewMode === 'workshop'
                  ? 'border-sky-600 bg-sky-600 text-white shadow-sm'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Wrench className="w-4 h-4 shrink-0" />
              Garaż, Przechowywanie i Warsztat
            </button>
            <button
              type="button"
              onClick={() => setGarageViewMode('classic')}
              className={`min-h-[46px] rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition cursor-pointer ${
                garageViewMode === 'classic'
                  ? 'border-sky-600 bg-sky-600 text-white shadow-sm'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Car className="w-4 h-4 shrink-0" />
              Szczegóły Pojazdów, OC/AC i Konfigurator
            </button>
          </div>

          {garageViewMode === 'workshop' && (
            <GarageWorkshopPanel
              save={save}
              onUpdateSave={(updater) => onUpdateSave(updater(saveRef.current))}
              onManageCar={(carId) => {
                setSelectedOwnedCarId(carId);
                setGarageViewMode('classic');
              }}
            />
          )}

          {garageViewMode === 'classic' && (
            <div className="space-y-6">
          {/* POLICE IMPOUND LOT (Parking Policyjny) — Recovery after Prison */}
          {(save.impoundedCars || []).length > 0 && (
            <div className="rounded-2xl border border-rose-300 dark:border-rose-500/45 bg-rose-50/80 dark:bg-rose-950/35 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                  <div>
                    <h3 className="font-display text-sm font-bold text-rose-900 dark:text-rose-200">
                      Parking Policyjny ({(save.impoundedCars || []).length}{' '}
                      {(save.impoundedCars || []).length === 1 ? 'pojazd' : 'pojazdy'})
                    </h3>
                    <p className="text-xs text-rose-800/80 dark:text-rose-300/80">
                      Pojazdy odholowane podczas kontroli policyjnej. Możesz je wykupić po wyjściu z więzienia.
                    </p>
                  </div>
                </div>
                <div className="inline-flex rounded-lg border border-rose-300 dark:border-rose-700/60 bg-white dark:bg-slate-900 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setImpoundPayMethod('bank')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                      impoundPayMethod === 'bank'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    mBank
                  </button>
                  <button
                    type="button"
                    onClick={() => setImpoundPayMethod('cash')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                      impoundPayMethod === 'cash'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Banknote className="w-3.5 h-3.5" />
                    Gotówka
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(save.impoundedCars || []).map((rec) => {
                  const lockedByPrison = isPlayerInPrison(save);
                  return (
                    <div
                      key={rec.id}
                      className="rounded-xl border border-rose-200 dark:border-rose-800/60 bg-white dark:bg-slate-900/90 p-3 flex flex-col sm:flex-row items-center gap-3"
                    >
                      <div className="w-28 h-16 rounded-lg bg-white border border-slate-200 dark:border-slate-800 flex items-center justify-center p-1 shrink-0 overflow-hidden">
                        <Car2DThumbnail config={rec.car.config} className="w-full h-full" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1 text-center sm:text-left">
                        <p className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                          {rec.car.config.brand} {rec.car.config.modelName} ({rec.car.plateNumber})
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">
                          Powód: {rec.reason}
                        </p>
                        <p className="text-xs font-mono font-bold text-rose-700 dark:text-rose-300">
                          Opłata wykupu: {formatPLN(rec.releaseFee)}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={lockedByPrison}
                        onClick={() => {
                          const res = recoverImpoundedCar(save, rec.id, impoundPayMethod);
                          if (res.error) {
                            setNotice({ ok: false, text: res.error });
                          } else {
                            onUpdateSave(res.nextState);
                            setNotice({ ok: true, text: res.message || 'Wykupiono pojazd!' });
                          }
                        }}
                        className="rounded-xl bg-rose-600 hover:bg-rose-500 disabled:bg-slate-400 dark:disabled:bg-slate-700 px-3 py-2 text-xs font-bold text-white cursor-pointer disabled:cursor-not-allowed shrink-0 whitespace-nowrap"
                      >
                        {lockedByPrison ? '🔒 Dostępne po więzieniu' : `Wykup (${formatPLN(rec.releaseFee)})`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {(save.trucking?.ownedTrucks?.length ?? 0) > 0 && (
            <div className="mb-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Garaż ciężarówek ({save.trucking!.ownedTrucks.length})
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Twoje ciągniki siodłowe i pojazdy ciężarowe gotowe do pracy w transporcie.
                    </p>
                  </div>
                </div>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('trucking')}
                    className="min-h-[40px] rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer shrink-0"
                  >
                    Otwórz Transport ciężarowy
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {save.trucking!.ownedTrucks.map((tr) => (
                  <div
                    key={tr.uid}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 text-xs space-y-1"
                  >
                    <p className="font-mono text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                      {tr.plate} · {tr.purchaseType === 'leased' ? 'Leasing' : tr.purchaseType === 'credit' ? 'Kredyt' : 'Własność'}
                    </p>
                    <p className="font-bold text-slate-900 dark:text-slate-100">
                      {tr.brand === 'Iveco' ? 'IVECO' : tr.brand} {tr.model}
                    </p>
                    <p className="font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-400">
                      {tr.horsepower ?? '—'} KM · {tr.axleConfig ?? '4x2'} · {tr.dmcLabel ?? 'DMC 18 t'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {ownedCars.length === 0 || !activeOwnedCar ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <Car className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Twój garaż jest jeszcze pusty
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Odwiedź salony {SHOWROOM_BRANDS.join(', ')}, skonfiguruj wymarzony model i zamów go za gotówkę lub na raty.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMode('showroom')}
                  className="rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-sm font-medium text-white dark:text-slate-900 cursor-pointer"
                >
                  Przejdź do Salonów
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Clickable Owned Vehicles Grid */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Posiadane pojazdy — kliknij auto, aby wybrać akcję lub pojechać w trasę
                  </h3>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {ownedCars.length} {ownedCars.length === 1 ? 'pojazd' : 'pojazdy'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {ownedCars.map((c) => {
                    const isFocused = c.id === activeOwnedCar.id;
                    const isConfiscated = Boolean(c.confiscatedByPolice);
                    const listedOnOlx = !isConfiscated && (save.olxListings || []).some(
                      (l) => l.isPlayerListing && l.playerCarId === c.id
                    );
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => openCarActionMenu(c)}
                        className={`text-left rounded-xl border overflow-hidden transition-all cursor-pointer hover:-translate-y-0.5 ${
                          isConfiscated
                            ? isFocused
                              ? 'border-red-600 bg-red-50/70 dark:bg-red-950/30 shadow-sm'
                              : 'border-red-400/70 bg-red-50/40 dark:bg-red-950/20 hover:border-red-500'
                            : isFocused
                              ? 'border-slate-900 dark:border-slate-100 bg-white dark:bg-slate-900 shadow-sm'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 hover:border-slate-400'
                        }`}
                      >
                        <div className="relative h-28 w-full bg-white border-b border-slate-100 dark:border-slate-800 flex items-center justify-center px-3 py-1.5">
                          <div className={`w-full h-full ${isConfiscated ? 'opacity-50 grayscale' : ''}`}>
                            <Car2DThumbnail config={c.config} className="w-full h-full" />
                          </div>
                          {isConfiscated ? (
                            <span className="absolute inset-x-2 bottom-2 rounded-md bg-red-600/95 px-2 py-1 text-center text-[10px] font-black uppercase tracking-wide text-white shadow">
                              🚔 ZAREKWIROWANY PRZEZ POLICJĘ (Przepadek / Dowód)
                            </span>
                          ) : c.copartImport?.status === 'awaiting_import' ? (
                            <span className="absolute inset-x-2 bottom-2 rounded-md bg-zinc-900/95 border border-red-500 px-2 py-1 text-center text-[10px] font-black uppercase tracking-wide text-white shadow">
                              🚢 W trakcie importu z USA (AUTO COPART #{c.copartImport.lotNumber})
                            </span>
                          ) : null}
                        </div>

                        <div className="p-3.5 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-3 h-3 rounded-full border border-slate-300 dark:border-slate-600 shrink-0"
                                style={{ backgroundColor: c.config.paintHex }}
                              />
                              <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                                {c.config.brand} {c.config.modelName}
                              </p>
                            </div>
                            <span
                              className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                                isConfiscated
                                  ? 'text-red-600 dark:text-red-400 line-through'
                                  : 'text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              {formatPLN(c.currentValue)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {c.config.trimName} · {c.config.hp} KM · {c.config.drive}
                          </p>
                          <div className="flex flex-wrap items-center gap-1 pt-0.5">
                            {c.motoSpec && (
                              <span className="rounded bg-orange-500/15 text-orange-700 dark:text-orange-300 px-1.5 py-0.5 text-[9px] font-bold">
                                {c.motoSpec.isElectric
                                  ? `⚡ ${c.motoSpec.evSpecs?.nominalPowerW ?? 0}W`
                                  : `${c.motoSpec.displacementCc} cm³ ${c.motoSpec.strokeType ?? ''}`}
                                {' · '}
                                {c.motoSpec.hasHomologation ? 'Homologacja' : 'OFF-ROAD'}
                              </span>
                            )}
                            {(c.fuelType === 'Elektryczny' || c.config.fuelType === 'Elektryczny') && (
                              <span className="rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 text-[9px] font-bold">
                                ⚡ Elektryczny
                              </span>
                            )}
                            {(c.isPassengerVariant || c.config.isPassengerVariant) && (
                              <span className="rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 text-[9px] font-bold">
                                Wersja osobowa
                              </span>
                            )}
                            {(c.isTruckCatC || c.config.isTruckCatC) ? (
                              <span className="rounded bg-blue-500/15 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 text-[9px] font-bold">
                                Kat. C · Bez naczepy {c.truckBodyTypeLabel ? `(${c.truckBodyTypeLabel})` : ''}
                              </span>
                            ) : (c.isDeliveryVan || c.config.isDeliveryVan) && !(c.isPassengerVariant || c.config.isPassengerVariant) && (
                              <span className="rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 px-1.5 py-0.5 text-[9px] font-bold">
                                Furgon {typeof (c.cargoVolumeM3 ?? c.config.cargoVolumeM3) === 'number' ? `${(c.cargoSpecsApproximate ?? c.config.cargoSpecsApproximate) ? 'ok. ' : ''}${(c.cargoVolumeM3 ?? c.config.cargoVolumeM3)!.toFixed(1).replace('.', ',')} m³` : ''}
                              </span>
                            )}
                            {c.activeP2PRental?.status === 'active' && (
                              <span className="rounded bg-sky-500/20 text-sky-700 dark:text-sky-300 px-1.5 py-0.5 text-[9px] font-bold">
                                🔑 Wynajęte: {c.activeP2PRental.clientName}
                              </span>
                            )}
                            {c.activeP2PRental?.status !== 'active' && p2pState.offers[c.id]?.isListed && (
                              <span className="rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 text-[9px] font-bold">
                                💰 Na wynajem: {p2pState.offers[c.id].dailyRatePln} zł/d
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                            {c.year} · {c.plateNumber} · {c.mileageKm.toLocaleString('pl-PL')} km
                            {(() => {
                              const ps = photoSummaries[c.id];
                              const count = (ps?.hasTopDown ? 1 : 0) + (ps?.hasCockpit ? 1 : 0);
                              return ` · Zdjęcia ${count}/2`;
                            })()}
                            {(c.pendingRetrofits || []).length > 0
                              ? ` · Montaż (${(c.pendingRetrofits || []).length})`
                              : ''}
                            {isConfiscated ? ' · PRZEPADEK' : listedOnOlx ? ' · Na OLX' : ''}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
                <div className="xl:col-span-8 space-y-3">
                  <Car2DViewer
                    config={activeOwnedCar.config}
                    scenery={activeOwnedCar.scenery}
                    year={activeOwnedCar.year}
                    plateNumber={activeOwnedCar.plateNumber}
                    onChangeScenery={(sc) =>
                      onUpdateSave(updateOwnedCarScenery(save, activeOwnedCar.id, sc))
                    }
                    onCapturePhoto={(dataUrl, title) =>
                      handleCapturePhoto(title, activeOwnedCar.scenery, dataUrl)
                    }
                  />
                  <EngineSoundPreviewBar car={activeOwnedCar} venue="garage" />
                </div>

                {/* Owned Car Quick Details, Live 2D Tuning & Actions */}
                <div className="xl:col-span-4 space-y-4">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {activeOwnedCar.motoSpec
                          ? `${activeOwnedCar.motoSpec.storeSource === 'emobility' ? 'Sklep E-MOBILITY' : activeOwnedCar.source === 'olx' ? 'MOTO CENTER Używane' : 'Salon MOTO CENTER'} · ${activeOwnedCar.motoSpec.hasHomologation ? `Rejestracja ${activeOwnedCar.plateNumber}` : 'Bez tablic (OFF-ROAD)'}`
                          : `${activeOwnedCar.source === 'komis' ? 'Zakup w Komisie' : activeOwnedCar.source === 'showroom' ? 'Zakup salonowy' : 'Zakup OLX'} · Rejestracja ${activeOwnedCar.plateNumber}`}
                      </p>
                      <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                        {activeOwnedCar.config.brand} {activeOwnedCar.config.modelName}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {activeOwnedCar.config.trimName} · {activeOwnedCar.config.engineLabel}
                      </p>
                    </div>

                    <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-b border-slate-100 dark:border-slate-800 text-sm">
                      <div className="flex justify-between py-2">
                        <span className="text-slate-500 dark:text-slate-400">Rocznik / Przebieg</span>
                        <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">
                          {activeOwnedCar.year} · {activeOwnedCar.mileageKm.toLocaleString('pl-PL')} km
                        </span>
                      </div>
                      <div className="flex justify-between py-2">
                        <span className="text-slate-500 dark:text-slate-400">
                          {activeOwnedCar.motoSpec ? 'Moc / V-max' : 'Osiągi (Moc / Nm / 0–100 / Vmax)'}
                        </span>
                        <span className="font-mono font-medium tabular-nums text-right text-slate-900 dark:text-slate-100">
                          {activeOwnedCar.motoSpec
                            ? `${activeOwnedCar.motoSpec.hp} KM (${activeOwnedCar.motoSpec.kw} kW) · ${activeOwnedCar.motoSpec.topSpeedKmh} km/h`
                            : (() => {
                                const phys = resolveVehiclePhysicsSpec({ car: activeOwnedCar });
                                return `${phys.hp} KM · ${phys.torqueNm} Nm · ${phys.computedZeroToHundredSec.toFixed(1)} s · ${phys.computedTopSpeedKmh} km/h (${phys.massKg} kg)`;
                              })()}
                        </span>
                      </div>
                      {activeOwnedCar.config.interiorName && (
                        <div className="flex justify-between gap-2 py-2 text-xs">
                          <span className="text-slate-500 dark:text-slate-400 shrink-0">Tapicerka</span>
                          <span className="text-right font-medium text-slate-800 dark:text-slate-200">
                            {activeOwnedCar.config.interiorName}
                          </span>
                        </div>
                      )}
                      {activeOwnedCar.config.underDashBackdropName && (
                        <div className="flex justify-between gap-2 py-2 text-xs">
                          <span className="text-slate-500 dark:text-slate-400 shrink-0">Tło pod deską</span>
                          <span className="inline-flex items-center gap-1.5 text-right font-medium text-slate-800 dark:text-slate-200">
                            <span
                              className="w-3 h-3 rounded-sm border border-black/25 shrink-0"
                              style={{ backgroundColor: activeOwnedCar.config.underDashBackdropHex || '#0c1018' }}
                            />
                            <span className="truncate max-w-[160px]">{activeOwnedCar.config.underDashBackdropName}</span>
                          </span>
                        </div>
                      )}
                      {activeOwnedCar.config.wheelName && (
                        <div className="flex justify-between gap-2 py-2 text-xs">
                          <span className="text-slate-500 dark:text-slate-400 shrink-0">Felgi</span>
                          <span className="text-right font-medium text-slate-800 dark:text-slate-200">
                            {activeOwnedCar.config.wheelName}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between py-2">
                        <span className="text-slate-500 dark:text-slate-400">Aktualna wartość</span>
                        <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                          {formatPLN(activeOwnedCar.currentValue)}
                        </span>
                      </div>
                      <div className="flex justify-between py-2">
                        <span className="text-slate-500 dark:text-slate-400">Miesięczne utrzymanie</span>
                        <span className="font-mono font-medium tabular-nums text-red-600 dark:text-red-400">
                          -{formatPLN(activeOwnedCar.monthlyUpkeep)} / mies.
                        </span>
                      </div>
                      {(activeOwnedCar.technicalCondition || activeOwnedCar.visualCondition) && (
                        <div className="flex justify-between gap-2 py-2 text-xs">
                          <span className="text-slate-500 dark:text-slate-400">Stan (tech. / wiz.)</span>
                          <span className="font-semibold text-right text-slate-800 dark:text-slate-200">
                            {activeOwnedCar.technicalCondition || 'Dobry'} / {activeOwnedCar.visualCondition || 'Dobry'}
                          </span>
                        </div>
                      )}
                      {activeOwnedCar.fuelType && (
                        <div className="flex justify-between gap-2 py-2 text-xs">
                          <span className="text-slate-500 dark:text-slate-400">Paliwo / Skrzynia</span>
                          <span className="font-medium text-right text-slate-800 dark:text-slate-200">
                            {activeOwnedCar.fuelType} · {activeOwnedCar.gearbox || 'Manualna'} · {activeOwnedCar.config.drive}
                          </span>
                        </div>
                      )}
                    </div>

                    {activeOwnedCar.motoSpec ? (
                      <div className="rounded-xl border border-orange-500/35 bg-orange-50/70 dark:bg-orange-950/20 p-3.5 space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-black uppercase tracking-wide text-orange-700 dark:text-orange-300">
                            🏍️ Karta Pojazdu MOTO / E-MOBILITY
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              activeOwnedCar.motoSpec.hasHomologation
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'bg-red-500/15 text-red-700 dark:text-red-300'
                            }`}
                          >
                            {activeOwnedCar.motoSpec.hasHomologation
                              ? `Homologacja · Kat. ${activeOwnedCar.motoSpec.requiredLicense}`
                              : 'Bez homologacji (OFF-ROAD)'}
                          </span>
                        </div>
                        <div className="divide-y divide-orange-500/15">
                          <div className="flex justify-between py-1">
                            <span className="text-slate-500 dark:text-slate-400">Napęd / Pojemność</span>
                            <span className="font-mono font-semibold text-right">
                              {activeOwnedCar.motoSpec.isElectric && activeOwnedCar.motoSpec.evSpecs
                                ? `${activeOwnedCar.motoSpec.evSpecs.nominalPowerW}W (${activeOwnedCar.motoSpec.evSpecs.peakPowerW}W) · ${activeOwnedCar.motoSpec.evSpecs.batteryVoltageV}V ${activeOwnedCar.motoSpec.evSpecs.batteryCapacityWh}Wh`
                                : `${activeOwnedCar.motoSpec.displacementCc} cm³ ${activeOwnedCar.motoSpec.strokeType ?? ''}`}
                            </span>
                          </div>
                          <div className="flex justify-between py-1">
                            <span className="text-slate-500 dark:text-slate-400">Kolor / Masa</span>
                            <span className="font-mono font-semibold text-right">
                              {activeOwnedCar.motoSpec.colorName} · {activeOwnedCar.motoSpec.weightKg} kg
                            </span>
                          </div>
                          <div className="flex justify-between py-1">
                            <span className="text-slate-500 dark:text-slate-400">VIN / Cena zakupu</span>
                            <span className="font-mono font-semibold text-right">
                              {activeOwnedCar.vin ?? '—'} · {formatPLN(activeOwnedCar.purchasePrice)}
                            </span>
                          </div>
                          <div className="flex justify-between py-1">
                            <span className="text-slate-500 dark:text-slate-400">Stan / Motogodziny</span>
                            <span className="font-mono font-semibold text-right">
                              {Math.round(activeOwnedCar.techPct ?? 100)}% · {(activeOwnedCar.motoSpec.motohours ?? 0).toFixed(1)} mth
                              {typeof activeOwnedCar.motoSpec.batteryHealthPct === 'number'
                                ? ` · SOH ${Math.round(activeOwnedCar.motoSpec.batteryHealthPct)}%`
                                : ''}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2 py-1">
                            <span className="text-slate-500 dark:text-slate-400 shrink-0">Dokumenty</span>
                            <span className="font-medium text-right">
                              {activeOwnedCar.motoSpec.documentsIssued.join(', ')}
                            </span>
                          </div>
                        </div>
                        {(activeOwnedCar.motoSpec.engineSwapHistory || []).length > 0 && (
                          <div className="rounded-lg bg-slate-900/5 dark:bg-slate-950/60 p-2 space-y-1">
                            <p className="text-[10px] font-bold uppercase text-orange-700 dark:text-orange-300">
                              Historia swapów silnika ({(activeOwnedCar.motoSpec.engineSwapHistory || []).length}):
                            </p>
                            {(activeOwnedCar.motoSpec.engineSwapHistory || []).map((sw, idx) => (
                              <p key={idx} className="text-[11px] font-mono">
                                {sw.date}: {sw.fromLabel} → <strong>{sw.toLabel}</strong> ({formatPLN(sw.costPaid)})
                              </p>
                            ))}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => setMotoCenterServiceOpen(true)}
                          className="w-full min-h-[38px] rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs cursor-pointer transition-colors"
                        >
                          🔧 Serwis / Swap silnika w MOTO CENTER
                        </button>
                      </div>
                    ) : (
                      <VehicleSpecsSummaryCard
                        brand={activeOwnedCar.config.brand}
                        modelName={activeOwnedCar.config.modelName}
                        year={activeOwnedCar.year}
                        pricePln={activeOwnedCar.currentValue}
                        mileageKm={activeOwnedCar.mileageKm}
                        fuelType={activeOwnedCar.fuelType ?? activeOwnedCar.config.fuelType ?? 'Benzyna'}
                        cargoVariant={activeOwnedCar.cargoVariant ?? activeOwnedCar.config.cargoVariant}
                        isDeliveryVan={activeOwnedCar.isDeliveryVan ?? activeOwnedCar.config.isDeliveryVan}
                        isPassengerVariant={activeOwnedCar.isPassengerVariant ?? activeOwnedCar.config.isPassengerVariant}
                        isTruckCatC={Boolean(activeOwnedCar.isTruckCatC ?? activeOwnedCar.config.isTruckCatC)}
                        truckBodyTypeLabel={activeOwnedCar.truckBodyTypeLabel ?? activeOwnedCar.config.truckBodyTypeLabel}
                        wheelbaseLabel={activeOwnedCar.wheelbaseLabel ?? activeOwnedCar.config.wheelbaseLabel}
                        requiredLicenseCategory={activeOwnedCar.requiredLicenseCategory ?? activeOwnedCar.config.requiredLicenseCategory}
                        hasTrailer={activeOwnedCar.hasTrailer ?? activeOwnedCar.config.hasTrailer}
                        cargoLengthM={activeOwnedCar.cargoLengthM ?? activeOwnedCar.config.cargoLengthM}
                        cargoWidthM={activeOwnedCar.cargoWidthM ?? activeOwnedCar.config.cargoWidthM}
                        cargoHeightM={activeOwnedCar.cargoHeightM ?? activeOwnedCar.config.cargoHeightM}
                        cargoVolumeM3={activeOwnedCar.cargoVolumeM3 ?? activeOwnedCar.config.cargoVolumeM3}
                        cargoSpecsApproximate={activeOwnedCar.cargoSpecsApproximate ?? activeOwnedCar.config.cargoSpecsApproximate}
                        cargoCatalogVolumeNote={activeOwnedCar.cargoCatalogVolumeNote ?? activeOwnedCar.config.cargoCatalogVolumeNote}
                        gvwKg={activeOwnedCar.gvwKg ?? activeOwnedCar.config.gvwKg}
                        payloadKg={activeOwnedCar.payloadKg ?? activeOwnedCar.config.payloadKg}
                        compact
                        title="Parametry pojazdu i paki"
                      />
                    )}

                    {activeOwnedCar.confiscatedByPolice ? (
                      <div className="rounded-xl border-2 border-red-500/70 bg-red-50 dark:bg-red-950/40 p-4 space-y-2">
                        <p className="text-xs font-black uppercase tracking-wide text-red-700 dark:text-red-300">
                          🚔 ZAREKWIROWANY PRZEZ POLICJĘ (Przepadek / Dowód)
                        </p>
                        {activeOwnedCar.confiscatedReason && (
                          <p className="text-xs text-red-900 dark:text-red-200 leading-relaxed">
                            {activeOwnedCar.confiscatedReason}
                          </p>
                        )}
                        <p className="text-[11px] text-red-700/90 dark:text-red-300/90 leading-snug">
                          Pojazd został przejęty na rzecz Skarbu Państwa (data zajęcia:{' '}
                          <strong className="font-mono">{activeOwnedCar.confiscatedDate || save.currentDate}</strong>) i jest trwale wyłączony z jazdy, tuningu, napraw oraz sprzedaży. Nie zajmuje aktywnego miejsca w garażu ani nie generuje miesięcznych opłat.
                        </p>
                      </div>
                    ) : (
                      <>
                    {/* PRIMARY UNIVERSAL CONFIGURATOR / RETROFIT ENTRY */}
                    {(() => {
                      const ps = photoSummaries[activeOwnedCar.id];
                      const photoCount = (ps?.hasTopDown ? 1 : 0) + (ps?.hasCockpit ? 1 : 0);
                      const pendingList = activeOwnedCar.pendingRetrofits || [];
                      const activeInsCodes: string[] = [];
                      if (isInsuranceAddonActive(activeOwnedCar, 'oc', save.currentDate)) activeInsCodes.push('OC');
                      if (isInsuranceAddonActive(activeOwnedCar, 'ac', save.currentDate)) activeInsCodes.push('AC');
                      if (isInsuranceAddonActive(activeOwnedCar, 'assistance', save.currentDate)) activeInsCodes.push('ASS');
                      if (isInsuranceAddonActive(activeOwnedCar, 'nnw', save.currentDate)) activeInsCodes.push('NNW');
                      if (isInsuranceAddonActive(activeOwnedCar, 'extended', save.currentDate)) activeInsCodes.push('VIP');
                      const installedCount = (activeOwnedCar.installedSystemIds || []).length;
                      const factoryCount = (activeOwnedCar.factorySystemIds || []).length;

                      return (
                        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 p-3.5 space-y-2.5">
                          <button
                            type="button"
                            onClick={() => setRetrofitCarId(activeOwnedCar.id)}
                            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-3 text-xs font-bold tracking-wide uppercase hover:opacity-90 transition-opacity cursor-pointer"
                          >
                            <SlidersHorizontal className="w-4 h-4 shrink-0" />
                            <span>KONFIGURUJ / DOPOSAŻ POJAZD</span>
                          </button>

                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                            <span>Napęd: <strong className="text-slate-900 dark:text-slate-100">{activeOwnedCar.driveDisplay || activeOwnedCar.config.drive}</strong></span>
                            <span>·</span>
                            <span>Wydech: <strong className="text-slate-900 dark:text-slate-100">{activeOwnedCar.config.exhaustLabel || activeOwnedCar.config.exhaustStyle || 'Fabryczny'}</strong></span>
                            <span>·</span>
                            <span>Systemy: <strong className="text-slate-900 dark:text-slate-100">{factoryCount + installedCount}</strong></span>
                            <span>·</span>
                            <span className={photoCount < 2 ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'text-emerald-700 dark:text-emerald-400 font-semibold'}>
                              <Camera className="w-3 h-3 inline mr-0.5 -mt-0.5" />
                              Zdjęcia {photoCount}/2
                            </span>
                          </div>

                          {activeInsCodes.length > 0 && (
                            <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                              Aktywne polisy: {activeInsCodes.join(' · ')}
                            </p>
                          )}

                          {pendingList.length > 0 && (
                            <div className="rounded-lg border border-amber-400/50 bg-amber-50 dark:bg-amber-950/30 p-2 space-y-1">
                              <p className="text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                                Realizacja doposażeń ({pendingList.length})
                              </p>
                              {pendingList.map((item) => (
                                <p key={item.id} className="text-[11px] font-mono text-amber-900 dark:text-amber-200 tabular-nums">
                                  {item.label} — pozostało {formatInstallTimePL(item.remainingMinutes)}
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Financing / Leasing + Warranty + Workshop Queue + Tuning Summary */}
                    {(() => {
                      const wStatus = getCarWarrantyStatus(activeOwnedCar, save.currentDate);
                      const activeQ = isCarInWorkshopQueue(save, activeOwnedCar.id);
                      const acSpec = AC_INSURANCE_TIERS[activeOwnedCar.acTier ?? 'standard'];
                      const leasingBuyoutTotal =
                        activeOwnedCar.financingType === 'leasing'
                          ? (activeOwnedCar.leasingBuyoutPrice ?? Math.round(activeOwnedCar.purchasePrice * 0.2)) +
                            Math.round((activeOwnedCar.leasingMonthsLeft ?? 0) * (activeOwnedCar.leasingMonthly ?? 0) * 0.9)
                          : 0;
                      const modChips: string[] = [];
                      if ((activeOwnedCar.config.chipTuningStage ?? 0) > 0) {
                        modChips.push(`Stage ${activeOwnedCar.config.chipTuningStage}`);
                      }
                      if ((activeOwnedCar.config.windowTintPct ?? 0) > 0) {
                        modChips.push(`Szyby ${activeOwnedCar.config.windowTintPct}%`);
                      }
                      if (activeOwnedCar.config.spoilerStyle && activeOwnedCar.config.spoilerStyle !== 'none') {
                        modChips.push(`Spoiler ${activeOwnedCar.config.spoilerStyle.toUpperCase()}`);
                      }
                      if (activeOwnedCar.config.exhaustStyle && activeOwnedCar.config.exhaustStyle !== 'stock') {
                        modChips.push(`Wydech ${activeOwnedCar.config.exhaustStyle}`);
                      }
                      return (
                        <div className="rounded-xl border border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/20 p-3.5 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-slate-900 dark:text-slate-100">
                              Serwis Centrum Auto A2, Gwarancja & Tuning
                            </span>
                            <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                              {activeOwnedCar.financingType === 'leasing'
                                ? `Leasing (${activeOwnedCar.leasingMonthsLeft ?? 0} rat)`
                                : activeOwnedCar.financingType === 'credit'
                                  ? 'Kredyt ratalny'
                                  : 'Własność (Gotówka)'}
                              {' · '}
                              {acSpec.shortName}
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-700 dark:text-slate-300 space-y-1">
                            <div>
                              🛡️ Gwarancja:{' '}
                              <strong className={wStatus.isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500'}>
                                {wStatus.activeProgramLabel}
                              </strong>
                              {wStatus.expiresDate ? ` (do ${wStatus.expiresDate})` : ''}
                            </div>
                            {modChips.length > 0 && (
                              <div>⚡ Tuning aktywny: {modChips.join(' · ')}</div>
                            )}
                            {activeQ && (
                              <div className="font-bold text-amber-700 dark:text-amber-300">
                                ⏳ W kolejce serwisu ({activeQ.facilityName}) — pozostało {formatServiceDuration(activeQ.remainingMinutes)}
                                {activeQ.courtesyCarGranted ? ' (Masz auto zastępcze ASO)' : ''}
                              </div>
                            )}
                          </div>

                          {activeOwnedCar.financingType === 'leasing' && (
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-amber-500/30 text-[11px]">
                              <span className="font-mono">
                                Rata: {formatPLN(activeOwnedCar.leasingMonthly ?? 0)}/m · Wykup całości: {formatPLN(leasingBuyoutTotal)}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = buyoutLeasedCar(save, activeOwnedCar.id);
                                  if (res.error) setNotice({ ok: false, text: res.error });
                                  else {
                                    onUpdateSave(res.nextState);
                                    setNotice({ ok: true, text: res.message || 'Wykupiono auto z leasingu!' });
                                  }
                                }}
                                className="rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-2.5 py-1 font-bold cursor-pointer"
                              >
                                Wykup na własność
                              </button>
                            </div>
                          )}

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => setAutoCentrumModal({ tab: 'mechanic', carId: activeOwnedCar.id })}
                              className="rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 px-2 py-1.5 text-[11px] font-black cursor-pointer"
                            >
                              🔧 Mechanik & Części
                            </button>
                            <button
                              type="button"
                              onClick={() => setAutoCentrumModal({ tab: 'tuning', carId: activeOwnedCar.id })}
                              className="rounded-lg bg-slate-900 dark:bg-slate-800 hover:opacity-90 text-white px-2 py-1.5 text-[11px] font-bold cursor-pointer"
                            >
                              ✨ Studio Tuningu
                            </button>
                            <button
                              type="button"
                              onClick={() => setAutoCentrumModal({ tab: 'warranty', carId: activeOwnedCar.id })}
                              className="rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white px-2 py-1.5 text-[11px] font-bold cursor-pointer"
                            >
                              🛡️ Gwarancje ASO
                            </button>
                            <button
                              type="button"
                              onClick={() => setAutoCentrumModal({ tab: 'insurance', carId: activeOwnedCar.id })}
                              className="rounded-lg bg-sky-700 hover:bg-sky-600 text-white px-2 py-1.5 text-[11px] font-bold cursor-pointer"
                            >
                              💎 Pakiety AC+ VIP
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Mandatory AC Insurance & Real ADAS Equipment Panels */}
                    {(() => {
                      const acMonthly =
                        activeOwnedCar.acMonthlyPremium ??
                        calculateMonthlyAcPremium(
                          activeOwnedCar.currentValue,
                          activeOwnedCar.year,
                          activeOwnedCar.config.bodyType === 'coupe' ||
                            activeOwnedCar.config.bodyType === 'supercar'
                        );
                      const isAcActive = Boolean(activeOwnedCar.acPolicyActive);
                      const adasCaps = getCarAdasCapabilities(activeOwnedCar);
                      return (
                        <div className="space-y-2.5">
                          {!activeOwnedCar.isStolenUnregistered && (
                            <div
                              className={`rounded-xl border p-3.5 space-y-2 ${
                                isAcActive
                                  ? 'border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/25'
                                  : 'border-rose-300 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/35'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                                  <ShieldCheck
                                    className={`w-4 h-4 ${
                                      isAcActive ? 'text-emerald-600' : 'text-rose-600'
                                    }`}
                                  />
                                  Obowiązkowe ubezpieczenie AC
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                    isAcActive
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-rose-600 text-white animate-pulse'
                                  }`}
                                >
                                  {isAcActive
                                    ? `AKTYWNE do ${activeOwnedCar.acPaidUntilDate || '—'}`
                                    : 'BRAK / WYGASŁO'}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                                Składka: <strong className="font-mono">{formatPLN(acMonthly)} / mies.</strong> · Polisa AC chroni przed karą UFG przy kontroli (1 800–4 800 zł) i pokrywa <strong>80% kosztów napraw</strong> w warsztacie.
                              </p>
                              <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = toggleCarAcAutoRenew(save, activeOwnedCar.id);
                                    const nextEnabled = activeOwnedCar.acAutoRenew === false;
                                    onUpdateSave(next);
                                    setNotice({
                                      ok: true,
                                      text: nextEnabled
                                        ? 'Włączono automatyczne odnawianie miesięcznej polisy AC.'
                                        : 'Wyłączono automatyczne odnawianie miesięcznej polisy AC.',
                                    });
                                  }}
                                  className={`rounded-lg border px-2 py-1 text-[10px] font-bold cursor-pointer ${
                                    activeOwnedCar.acAutoRenew !== false
                                      ? 'border-emerald-500/60 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                                      : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                                  }`}
                                >
                                  Auto-odnawianie: {activeOwnedCar.acAutoRenew !== false ? 'WŁ.' : 'WYŁ.'}
                                </button>
                                <div className="flex flex-wrap gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const res = purchaseOrRenewCarAc(save, activeOwnedCar.id, 1, 'bank');
                                      if (res.error) setNotice({ ok: false, text: res.error });
                                      else {
                                        onUpdateSave(res.nextState);
                                        setNotice({ ok: true, text: res.message || 'Opłacono AC na 1 miesiąc.' });
                                      }
                                    }}
                                    className="rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-2.5 py-1 text-[10px] font-bold hover:opacity-90 cursor-pointer"
                                  >
                                    +1 mies. ({formatPLN(acMonthly)})
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const res = purchaseOrRenewCarAc(save, activeOwnedCar.id, 12, 'bank');
                                      if (res.error) setNotice({ ok: false, text: res.error });
                                      else {
                                        onUpdateSave(res.nextState);
                                        setNotice({ ok: true, text: res.message || 'Opłacono roczne AC (-15%).' });
                                      }
                                    }}
                                    className="rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white px-2.5 py-1 text-[10px] font-bold cursor-pointer"
                                  >
                                    +12 mies. -15% ({formatPLN(Math.round(acMonthly * 12 * 0.85))})
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}

                          <VehicleTheftInsurancePanel
                            save={save}
                            onUpdateSave={onUpdateSave}
                            focusVehicleId={activeOwnedCar.id}
                            onNotify={(ok, text) => setNotice({ ok, text })}
                          />

                          <div className="rounded-xl border border-emerald-500/35 bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                Systemy bezpieczeństwa (GSR2 + Pakiety ADAS · rocznik {activeOwnedCar.year})
                              </p>
                              <span className="rounded-full bg-emerald-600/20 border border-emerald-500/40 px-2.5 py-0.5 text-[10px] font-mono font-bold text-emerald-800 dark:text-emerald-300">
                                {adasCaps.hasGsr2Standard
                                  ? `11/11 GSR2 + ${adasCaps.installedSafetyPackages.length}/3 Pakietów`
                                  : `${adasCaps.standardSystems.length} syst. + ${adasCaps.installedSafetyPackages.length} pak.`}
                              </span>
                            </div>

                            {/* 11 systemów standardowych GSR2 */}
                            {adasCaps.standardSystems.length > 0 ? (
                              <div className="space-y-1.5">
                                <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                                  {adasCaps.hasGsr2Standard
                                    ? '11 systemów standardowych (GSR2 w cenie pojazdu — aktywne na drodze):'
                                    : 'Zainstalowane systemy fabryczne:'}
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                                  {adasCaps.standardSystems.map((sys) => (
                                    <div
                                      key={sys.code}
                                      className="flex items-start gap-1.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-emerald-200/80 dark:border-emerald-900/60 px-2 py-1 text-[10px]"
                                    >
                                      <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                      <div className="leading-tight">
                                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                                          {sys.code}:
                                        </span>{' '}
                                        <span className="text-slate-700 dark:text-slate-300">{sys.name}</span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ) : (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                Auto klasyczne / starszej generacji — bez elektronicznego wspomagania pasa (LKA), AEB i ISA/TSR.
                              </p>
                            )}

                            {/* Zainstalowane opcjonalne pakiety bezpieczeństwa */}
                            {adasCaps.installedSafetyPackages.length > 0 && (
                              <div className="space-y-1.5 pt-1.5 border-t border-emerald-500/25">
                                <p className="text-[10px] font-bold uppercase tracking-wide text-sky-700 dark:text-sky-300">
                                  Aktywne opcjonalne pakiety bezpieczeństwa ADAS:
                                </p>
                                <div className="grid grid-cols-1 gap-1.5">
                                  {adasCaps.installedSafetyPackages.map((pkg) => (
                                    <div
                                      key={pkg.id}
                                      className="rounded-lg border border-sky-400/50 bg-sky-500/10 px-2.5 py-2 space-y-1"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] font-bold text-sky-900 dark:text-sky-200">
                                          ✓ {pkg.name}
                                        </span>
                                        <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-mono font-bold text-sky-800 dark:text-sky-300">
                                          AKTYWNY W TRASIE
                                        </span>
                                      </div>
                                      <div className="flex flex-wrap gap-1">
                                        {pkg.systems.map((s) => (
                                          <span
                                            key={s.code}
                                            className="rounded bg-slate-900/80 text-slate-100 px-1.5 py-0.5 text-[9px] font-mono"
                                          >
                                            {s.code}: {s.name}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Możliwość dokupienia brakujących pakietów bezpieczeństwa wyłącznie dla nowych aut z salonu (brak dla używanych) */}
                            {adasCaps.missingSafetyPackages.length > 0 &&
                              !activeOwnedCar.isStolenUnregistered &&
                              activeOwnedCar.source !== 'olx' &&
                              !(activeOwnedCar.config.modelId || '').startsWith('used_') && (
                              <div className="space-y-1.5 pt-1.5 border-t border-emerald-500/25">
                                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                                  Doposażenie ASO — dokup opcjonalne pakiety bezpieczeństwa:
                                </p>
                                <div className="grid grid-cols-1 gap-1.5">
                                  {adasCaps.missingSafetyPackages.map((pkg) => (
                                    <div
                                      key={pkg.id}
                                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-2.5 py-2"
                                    >
                                      <div className="min-w-0 flex-1">
                                        <p className="text-[11px] font-bold text-slate-900 dark:text-slate-100">
                                          {pkg.name}
                                        </p>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                                          {pkg.systems.map((s) => `${s.code} (${s.name})`).join(' · ')}
                                        </p>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const res = buyCarSafetyPackage(save, activeOwnedCar.id, pkg.id);
                                          if (res.error) setNotice({ ok: false, text: res.error });
                                          else {
                                            onUpdateSave(res.nextState);
                                            setNotice({
                                              ok: true,
                                              text: res.message || `Zainstalowano ${pkg.name}!`,
                                            });
                                          }
                                        }}
                                        className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 text-[10px] font-bold font-mono shrink-0 cursor-pointer"
                                      >
                                        Dokup +{formatPLN(pkg.price)}
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Mechanic Repair Panel for Used Cars, Collision DamageState, Faults or Lower Condition */}
                    {hasCarCollisionOrMechanicalDamage(activeOwnedCar) && (() => {
                      const repairQuote = quoteRepairForCar(
                        activeOwnedCar,
                        activeOwnedCar.faults || [],
                        'independent_mechanic',
                        save.currentDate,
                        true
                      );
                      const finalRepairCost = repairQuote.finalCost;
                      return (
                      <div className="rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                            <Wrench className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            Warsztat mechaniczny i blacharnia
                          </span>
                          <span className="font-mono text-xs font-bold text-amber-900 dark:text-amber-200 tabular-nums">
                            {formatPLN(finalRepairCost)}
                            {repairQuote.coveredByAcTier && (
                              <span className="ml-1 text-[10px] text-emerald-700 dark:text-emerald-400">
                                (-AC)
                              </span>
                            )}
                          </span>
                        </div>
                        {activeOwnedCar.hasTrackUninsuredDamage && (
                          <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                            Szkoda z toru wyścigowego — ubezpieczenie AC i gwarancja nie obowiązują (100% koszt własny).
                          </p>
                        )}
                        {activeOwnedCar.faults && activeOwnedCar.faults.length > 0 ? (
                          <div className="space-y-1">
                            {activeOwnedCar.faults.map((f) => (
                              <p key={f.id} className="text-[11px] text-amber-900/90 dark:text-amber-200/90 leading-snug">
                                • <strong>{f.area}:</strong> {f.description} ({formatPLN(f.repairCost)})
                              </p>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-amber-800 dark:text-amber-300">
                            Odśwież mechanikę i lakier auta do stanu „Bardzo dobry”, aby zwiększyć jego wartość rynkową.
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const res = repairOwnedCar(save, activeOwnedCar.id);
                            if (res.error) setNotice({ ok: false, text: res.error });
                            else {
                              onUpdateSave(res.nextState);
                              setNotice({ ok: true, text: res.message || 'Naprawiono samochód w warsztacie!' });
                            }
                          }}
                          className="w-full rounded-lg bg-amber-600 hover:bg-amber-500 text-white py-2 px-3 text-xs font-bold transition-colors cursor-pointer"
                        >
                          Napraw usterki i podnieś wartość auta ({formatPLN(finalRepairCost)})
                        </button>
                      </div>
                      );
                    })()}

                    {activeOwnedCar.config.extraNames && activeOwnedCar.config.extraNames.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          Wyposażenie dodatkowe ({activeOwnedCar.config.extraNames.length}):
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                          {activeOwnedCar.config.extraNames.join(' · ')}
                        </p>
                      </div>
                    )}

                    {/* Live 2D Garage Visual Studio */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <Wrench className="w-3.5 h-3.5 text-amber-500" />
                          Warsztat Wizualny (Na żywo)
                        </span>
                        <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                          Zapis w slocie
                        </span>
                      </div>

                      {activeOwnedBrandCatalog && (
                        <div className="space-y-1">
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            Lakier ({activeOwnedCar.config.brand}):
                          </span>
                          <div className="grid grid-cols-7 gap-1.5">
                            {activeOwnedBrandCatalog.paints.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                title={p.name}
                                onClick={() =>
                                  handleUpdateOwnedCarConfig(activeOwnedCar.id, {
                                    paintId: p.id,
                                    paintName: p.name,
                                    paintHex: p.hex,
                                    isMattePaint: Boolean(p.isMatte),
                                    colorHue: undefined,
                                  })
                                }
                                className={`h-6 rounded-md border cursor-pointer ${
                                  activeOwnedCar.config.paintId === p.id &&
                                  activeOwnedCar.config.colorHue === undefined
                                    ? 'border-emerald-500 ring-2 ring-emerald-500/40'
                                    : 'border-slate-300 dark:border-slate-700'
                                }`}
                                style={{ backgroundColor: p.hex }}
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="space-y-1">
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          Wzór felg:
                        </span>
                        <select
                          value={activeOwnedCar.config.wheelId}
                          onChange={(e) => {
                            const w = CAR_WHEELS.find((x) => x.id === e.target.value);
                            if (!w) return;
                            handleUpdateOwnedCarConfig(activeOwnedCar.id, {
                              wheelId: w.id,
                              wheelName: w.name,
                              wheelHex: w.hex,
                              wheelStyle: w.spokeStyle,
                              wheelType: w.id,
                            });
                          }}
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                        >
                          {CAR_WHEELS.map((w) => (
                            <option key={w.id} value={w.id}>
                              {w.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateOwnedCarConfig(activeOwnedCar.id, {
                              isLowered: !activeOwnedCar.config.isLowered,
                            })
                          }
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            activeOwnedCar.config.isLowered
                              ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300'
                              : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <ArrowDownToLine className="w-3.5 h-3.5" />
                          {activeOwnedCar.config.isLowered ? 'Obniżone (WŁ.)' : 'Obniż zawieszenie'}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateOwnedCarConfig(activeOwnedCar.id, {
                              blackPack: !activeOwnedCar.config.blackPack,
                            })
                          }
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            activeOwnedCar.config.blackPack
                              ? 'border-slate-900 dark:border-white bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                              : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {activeOwnedCar.config.blackPack ? 'Pakiet Czerń (WŁ.)' : 'Pakiet Czerń'}
                        </button>
                      </div>
                    </div>

                    {activeOwnedCar.activeP2PRental?.status === 'active' && (
                      <div className="rounded-xl border border-sky-300 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/40 p-3 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sky-900 dark:text-sky-200 flex items-center gap-1.5">
                            <KeyRound className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                            Auto w trasie u klienta
                          </span>
                          <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                            +{formatPLN(activeOwnedCar.activeP2PRental.totalExpectedEarningsPln)}
                          </span>
                        </div>
                        <p className="text-[11px] text-sky-800 dark:text-sky-300">
                          Najemca: <strong>{activeOwnedCar.activeP2PRental.clientName}</strong> · Zwrot:{' '}
                          <strong className="font-mono">{formatShortDatePL(activeOwnedCar.activeP2PRental.endDate)}</strong>
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={activeOwnedCar.activeP2PRental?.status === 'active'}
                        onClick={() => setDestinationCar(activeOwnedCar)}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-semibold whitespace-nowrap ${
                          activeOwnedCar.activeP2PRental?.status === 'active'
                            ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                            : 'bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer'
                        }`}
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        {activeOwnedCar.activeP2PRental?.status === 'active' ? 'U klienta' : 'JAZDA'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openCarActionMenu(activeOwnedCar)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                      >
                        <Tag className="w-3.5 h-3.5" />
                        Menu / Sprzedaj
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setRentalHostModal({
                          carId: activeOwnedCar.id,
                          tab:
                            activeOwnedCar.activeP2PRental?.status === 'active'
                              ? 'active'
                              : p2pState.inquiries.some((i) => i.carId === activeOwnedCar.id)
                                ? 'inquiries'
                                : 'offers',
                        })
                      }
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      {activeOwnedCar.activeP2PRental?.status === 'active'
                        ? 'Zarządzaj aktywnym wynajmem (P2P)'
                        : p2pState.offers[activeOwnedCar.id]?.isListed
                          ? 'Zarządzaj ofertą wynajmu / Zapytania klientów'
                          : 'Wynajmij ten samochód innym (AutoShare)'}
                    </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
            </div>
          )}
        </div>
      )}

      {/* MODE 2: ADD INTERIOR STUDIO & DEALERSHIP SHOWROOM */}
      {mode === 'showroom' && (
        <div className="space-y-5">
          {!activeModel && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowroomSubMode('interior')}
                className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                  showroomSubMode === 'interior'
                    ? 'bg-sky-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Add Interior (wnętrze & 2D)</span>
              </button>
              <button
                type="button"
                onClick={() => setShowroomSubMode('catalog')}
                className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                  showroomSubMode === 'catalog'
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>Salon i Konfigurator aut</span>
              </button>
            </div>
          )}

          {/* ADD INTERIOR STUDIO */}
          {!activeModel && showroomSubMode === 'interior' ? (
            <AddInteriorStudio
              save={save}
              onUpdateSave={onUpdateSave}
              initialCarId={selectedOwnedCarId || null}
              onOpenShowroom={() => setShowroomSubMode('catalog')}
            />
          ) : activeModel ? (
            <UniversalVehicleConfigurator
              key={`new-${activeModel.id}`}
              mode="new"
              model={activeModel}
              save={save}
              onUpdateSave={onUpdateSave}
              onBackToShowroom={() => setActiveConfigModelId(null)}
              onClose={() => {
                setActiveConfigModelId(null);
                setMode('garage');
              }}
              isFavorite={favoriteModelIds.includes(activeModel.id)}
              onToggleFavorite={handleToggleFavoriteModel}
              onCompletedPurchase={(newCarId, msg) => {
                setActiveConfigModelId(null);
                setNotice({ ok: true, text: msg });
                if (newCarId) {
                  setSelectedOwnedCarId(newCarId);
                  setMode('garage');
                }
              }}
            />
          ) : (
            /* STAGE A: BRAND SELECTOR + FILTERS + MODEL CARDS */
            <div className="space-y-5">
              {/* Active Factory Vehicle Orders Tracking & Pickup */}
              {(() => {
                const activeOrders = getActivePendingVehicleOrders(save);
                if (activeOrders.length === 0) return null;
                return (
                  <div className="rounded-2xl border border-sky-200 dark:border-sky-800 bg-sky-50/60 dark:bg-sky-950/25 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Aktywne zamówienia do produkcji ({activeOrders.length})
                      </h3>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Czas oczekiwania zależny od modelu (1 tydzień – 6 miesięcy)
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {activeOrders.map((ord) => {
                        const isReady = ord.status === 'ready_for_pickup';
                        return (
                          <div
                            key={ord.id}
                            className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 bg-white dark:bg-slate-900 ${
                              isReady
                                ? 'border-emerald-400 dark:border-emerald-600'
                                : 'border-slate-200 dark:border-slate-800'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                                  {ord.brand} {ord.modelName}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                                  {isReady
                                    ? 'Gotowe w salonie do odbioru!'
                                    : `Planowany odbiór: ${formatShortDatePL(ord.deliveryDate)} (${formatLeadTimeLabel(ord.leadTimeDays)})`}
                                </p>
                              </div>
                              <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                                {formatPLN(ord.totalPricePln)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              {isReady && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const res = pickupReadyVehicleOrder(save, ord.id);
                                    if (res.error) {
                                      setNotice({ ok: false, text: res.error });
                                    } else {
                                      onUpdateSave(res.nextState);
                                      setNotice({ ok: true, text: res.message || 'Odebrano zamówione auto!' });
                                      if (res.carId) {
                                        setSelectedOwnedCarId(res.carId);
                                        setMode('garage');
                                      }
                                    }
                                  }}
                                  className="flex-1 min-h-[38px] rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 text-xs font-semibold text-white cursor-pointer"
                                >
                                  Odbierz auto do garażu
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  const res = cancelPendingVehicleOrder(save, ord.id);
                                  if (res.error) setNotice({ ok: false, text: res.error });
                                  else {
                                    onUpdateSave(res.nextState);
                                    setNotice({ ok: true, text: res.message || 'Anulowano zamówienie.' });
                                  }
                                }}
                                className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                Anuluj (zwrot 95%)
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Brand Selector Grid — Responsive, Zero Horizontal Scroll */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {SHOWROOM_BRANDS.map((b) => {
                  const asset = getBrandAsset(b);
                  const count = SHOWROOM_MODELS.filter((m) => m.brand === b).length;
                  const isSelected = !searchAllBrands && selectedBrand === b;
                  return (
                    <button
                      key={b}
                      type="button"
                      onClick={() => {
                        setSearchAllBrands(false);
                        handleSelectBrand(b);
                      }}
                      className={`min-h-[52px] flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className="h-8 w-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-1 shrink-0">
                        <img
                          src={asset.logoUrl}
                          alt={b}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate leading-tight">{b}</p>
                        <p
                          className={`text-[10px] font-mono tabular-nums ${
                            isSelected
                              ? 'text-slate-300 dark:text-slate-600'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {count} modeli
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Showroom Toolbar: Search, Cross-Brand Toggle, Body, Fuel, Sort */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    {!searchAllBrands ? (
                      <div className="h-11 w-14 rounded-xl bg-white border border-slate-200 flex items-center justify-center p-1.5 shrink-0">
                        <img
                          src={selectedBrandAsset.logoUrl}
                          alt={selectedBrand}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="h-11 w-11 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                        <Store className="w-5 h-5 text-slate-700 dark:text-slate-200" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {searchAllBrands ? 'Wszystkie marki' : `Salon ${selectedBrand}`}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {searchAllBrands
                          ? `${filteredBrandModels.length} z ${SHOWROOM_MODELS.length} modeli w bazie`
                          : `${selectedBrandAsset.tagline} · ${filteredBrandModels.length} z ${brandModels.length} modeli`}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
                    <div className="relative flex-1 sm:w-64">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={searchAllBrands ? 'Szukaj modelu lub marki...' : `Szukaj w gamie ${selectedBrand}...`}
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-9 pr-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-slate-400"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchAllBrands((v) => !v);
                        setSeriesFilter('ALL');
                      }}
                      className={`min-h-[44px] rounded-xl border px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        searchAllBrands
                          ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {searchAllBrands ? 'Wszystkie marki' : 'Szukaj wszędzie'}
                    </button>
                  </div>
                </div>

                {/* Filters Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <label className="flex flex-col gap-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Nadwozie
                    </span>
                    <select
                      value={bodyFilter}
                      onChange={(e) => setBodyFilter(e.target.value)}
                      className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value="ALL">Wszystkie nadwozia</option>
                      {bodyTypeOptions.map((bt) => (
                        <option key={bt} value={bt}>{bt.toUpperCase()}</option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Napęd / Paliwo
                    </span>
                    <select
                      value={fuelFilter}
                      onChange={(e) => setFuelFilter(e.target.value)}
                      className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value="ALL">Wszystkie napędy</option>
                      <option value="petrol">Benzyna</option>
                      <option value="diesel">Diesel</option>
                      <option value="hybrid">Hybryda / PHEV</option>
                      <option value="ev">Elektryczny</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <ArrowUpDown className="w-3 h-3" /> Sortowanie
                    </span>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                      className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value="default">Domyślna kolejność</option>
                      <option value="price_asc">Cena: od najniższej</option>
                      <option value="price_desc">Cena: od najwyższej</option>
                      <option value="hp_desc">Moc: od najwyższej</option>
                      <option value="name_asc">Nazwa: A–Z</option>
                    </select>
                  </label>
                </div>

                {/* Series Filter Tabs */}
                {!searchAllBrands && brandSeriesOptions.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 dark:border-slate-800 pt-3">
                    <button
                      type="button"
                      onClick={() => setSeriesFilter('ALL')}
                      className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        seriesFilter === 'ALL'
                          ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      Wszystkie ({brandModels.length})
                    </button>
                    {brandSeriesOptions.map((series) => {
                      const sCount = brandModels.filter((m) => m.seriesLabel === series).length;
                      return (
                        <button
                          key={series}
                          type="button"
                          onClick={() => setSeriesFilter(series)}
                          className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            seriesFilter === series
                              ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {series} ({sCount})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Clean Responsive Automotive Retail Model Cards */}
              {filteredBrandModels.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Brak pasujących modeli
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Wyczyść frazę wyszukiwania lub zmień filtry nadwozia i paliwa.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                  {filteredBrandModels.map((m) => {
                    const savedDraft = save.savedModelConfigs?.[m.id];
                    const previewRes = calculateModelConfiguration(m, savedDraft);
                    const hasCustomSave = Boolean(savedDraft);
                    const cardPhys = resolveVehiclePhysicsSpec({ model: m, config: previewRes.config });
                    const estAccel = estimateZeroToHundred(m.baseHp, m.bodyType, m.drive, {
                      model: m,
                      config: previewRes.config,
                    });
                    const isFav = favoriteModelIds.includes(m.id);
                    const isCmp = comparedModelIds.includes(m.id);
                    const draftPhotos = photoSummaries[`draft_${m.id}`];
                    const hasDraftTopDown = Boolean(draftPhotos?.hasTopDown && draftPhotos?.previewDataUrl);
                    const stockInfo = getDealershipStockStatus(m, save, 'showroom');

                    return (
                      <div
                        key={m.id}
                        className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between transition-all hover:border-slate-400 dark:hover:border-slate-600 hover:shadow-md"
                      >
                        {/* Studio Photo Stage */}
                        <div className="relative bg-white border-b border-slate-100 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => setActiveConfigModelId(m.id)}
                            className="w-full h-44 sm:h-48 flex items-center justify-center p-3 cursor-pointer overflow-hidden"
                          >
                            {hasDraftTopDown ? (
                              <img
                                src={draftPhotos!.previewDataUrl}
                                alt={`${m.brand} ${m.model}`}
                                className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                              />
                            ) : (
                              <Car2DThumbnail
                                config={previewRes.config}
                                className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
                              />
                            )}
                          </button>

                          {/* Top-Left Test Drive Countdown Timer Badge */}
                          <div className="absolute top-2.5 left-2.5 z-10">
                            <span
                              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-mono font-bold tabular-nums shadow-xs ${
                                activeDrive?.isTestDrive &&
                                activeDrive.testDriveModelId === m.id &&
                                typeof testDriveRemainingSec === 'number'
                                  ? testDriveRemainingSec <= 30
                                    ? 'border-rose-400 bg-rose-600 text-white'
                                    : 'border-amber-400 bg-amber-500 text-slate-950'
                                  : 'border-slate-200 bg-white/95 text-slate-700'
                              }`}
                            >
                              <Timer className="w-3 h-3 shrink-0" />
                              {activeDrive?.isTestDrive &&
                              activeDrive.testDriveModelId === m.id &&
                              typeof testDriveRemainingSec === 'number'
                                ? formatCountdown(testDriveRemainingSec)
                                : formatCountdown(TEST_DRIVE_DURATION_SEC)}
                            </span>
                          </div>

                          {/* Top-Right Quick Actions: Favorite & Compare */}
                          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleFavoriteModel(m.id)}
                              title={isFav ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
                              className={`h-9 w-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                                isFav
                                  ? 'border-rose-500 bg-rose-600 text-white'
                                  : 'border-slate-200 bg-white/95 text-slate-600 hover:text-rose-600'
                              }`}
                            >
                              <Heart className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleCompareModel(m.id)}
                              title={isCmp ? 'Usuń z porównywarki' : 'Dodaj do porównywarki'}
                              className={`h-9 w-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                                isCmp
                                  ? 'border-sky-500 bg-sky-600 text-white'
                                  : 'border-slate-200 bg-white/95 text-slate-600 hover:text-sky-600'
                              }`}
                            >
                              <Scale className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Clean Unboxed Specs & Price Footer */}
                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div className="space-y-1">
                            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate tabular-nums">
                              {m.seriesLabel} · {m.segment} · {m.baseHp} KM · {cardPhys.torqueNm} Nm · {m.drive}
                            </p>
                            <h4 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                              {m.brand} {m.model}
                            </h4>
                            <p
                              className={`text-[11px] font-semibold ${
                                stockInfo.hasInStockUnits
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {stockInfo.hasInStockUnits
                                ? `● Dostępny od ręki (${stockInfo.inStockUnits.length} szt. na placu)`
                                : `○ Na zamówienie z fabryki · ${stockInfo.factoryLeadTimeLabel}`}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {m.powertrain} · 0–100: {estAccel} · Vmax {cardPhys.computedTopSpeedKmh} km/h
                            </p>
                            {m.isDeliveryVan && typeof previewRes.config.cargoVolumeM3 === 'number' && (
                              <p className="text-[11px] font-mono text-sky-700 dark:text-sky-300 tabular-nums pt-0.5">
                                Paka{previewRes.config.cargoVariant ? ` (${previewRes.config.cargoVariant})` : ''}:{' '}
                                {previewRes.config.cargoSpecsApproximate ? 'ok. ' : ''}
                                {previewRes.config.cargoVolumeM3.toFixed(2).replace('.', ',')} m³
                              </p>
                            )}
                          </div>

                          <div className="space-y-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                            <div className="flex items-baseline justify-between gap-2">
                              <div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                  Cena bazowa
                                </p>
                                <p className="font-mono text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                                  {formatShowroomModelBasePrice(m, formatPLN, true)}
                                </p>
                              </div>
                              {hasCustomSave && previewRes.totalPrice !== m.basePrice && (
                                <div className="text-right">
                                  <p className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium">
                                    Zapisano
                                  </p>
                                  <p className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                                    {formatPLN(previewRes.totalPrice)}
                                  </p>
                                </div>
                              )}
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => setActiveConfigModelId(m.id)}
                                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-100 px-3 py-2.5 text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90 transition-opacity cursor-pointer"
                              >
                                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">Konfiguruj</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStartShowroomTestDrive(m)}
                                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-400 dark:border-amber-500/70 bg-amber-50 dark:bg-amber-950/60 px-3 py-2.5 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors cursor-pointer"
                              >
                                <Timer className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate tabular-nums">
                                  Próbna{' '}
                                  {activeDrive?.isTestDrive &&
                                  activeDrive.testDriveModelId === m.id &&
                                  typeof testDriveRemainingSec === 'number'
                                    ? formatCountdown(testDriveRemainingSec)
                                    : formatCountdown(TEST_DRIVE_DURATION_SEC)}
                                </span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODE: FAVORITES */}
      {mode === 'favorites' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Ulubione modele ({favoriteModels.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Zapisane pojazdy gotowe do otwarcia w uniwersalnym konfiguratorze lub porównania.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMode('showroom')}
              className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              Wróć do salonu
            </button>
          </div>

          {favoriteModels.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
              <Heart className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Lista ulubionych jest pusta
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kliknij ikonę serca przy dowolnym modelu w salonie, aby zapisać go tutaj.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {favoriteModels.map((m) => {
                const previewRes = calculateModelConfiguration(m, save.savedModelConfigs?.[m.id]);
                const isCmp = comparedModelIds.includes(m.id);
                return (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between"
                  >
                    <div className="h-44 bg-white border-b border-slate-100 dark:border-slate-800 flex items-center justify-center p-3">
                      <Car2DThumbnail config={previewRes.config} className="w-full h-full" />
                    </div>
                    <div className="p-4 space-y-3">
                      <div>
                        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {m.brand} · {m.seriesLabel} · {m.baseHp} KM · {m.drive}
                        </p>
                        <h4 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                          {m.brand} {m.model}
                        </h4>
                        <p className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                          {formatShowroomModelBasePrice(m, formatPLN, true)}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBrand(m.brand);
                            setActiveConfigModelId(m.id);
                            setMode('showroom');
                          }}
                          className="flex-1 min-h-[42px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
                        >
                          Konfiguruj
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleCompareModel(m.id)}
                          className={`min-h-[42px] rounded-xl border px-3 text-xs font-semibold cursor-pointer ${
                            isCmp
                              ? 'border-sky-500 bg-sky-600 text-white'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {isCmp ? 'W porównaniu' : 'Porównaj'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleFavoriteModel(m.id)}
                          className="min-h-[42px] w-[42px] rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 flex items-center justify-center cursor-pointer"
                          title="Usuń z ulubionych"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODE: COMPARISON (up to 3 models) */}
      {mode === 'compare' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Porównywarka modeli ({comparedModels.length}/3)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Zestawienie parametrów technicznych, cen bazowych i kosztów utrzymania.
              </p>
            </div>
            <div className="flex gap-2">
              {comparedModels.length > 0 && (
                <button
                  type="button"
                  onClick={() => onUpdateSave({ ...save, comparedCarModelIds: [] })}
                  className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Wyczyść
                </button>
              )}
              <button
                type="button"
                onClick={() => setMode('showroom')}
                className="min-h-[42px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3.5 text-xs font-semibold cursor-pointer"
              >
                Dodaj modele
              </button>
            </div>
          </div>

          {comparedModels.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
              <Scale className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Brak modeli do porównania
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kliknij ikonę wagi na kartach w salonie, aby dodać maksymalnie 3 pojazdy.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800">
                    <th className="p-4 text-slate-500 dark:text-slate-400 font-semibold w-44">Parametr</th>
                    {comparedModels.map((m) => {
                      const previewRes = calculateModelConfiguration(m, save.savedModelConfigs?.[m.id]);
                      return (
                        <th key={m.id} className="p-4 align-top">
                          <div className="space-y-2">
                            <div className="h-28 rounded-xl bg-white border border-slate-100 dark:border-slate-800 flex items-center justify-center p-2">
                              <Car2DThumbnail config={previewRes.config} className="w-full h-full" />
                            </div>
                            <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {m.brand} {m.model}
                            </p>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedBrand(m.brand);
                                  setActiveConfigModelId(m.id);
                                  setMode('showroom');
                                }}
                                className="flex-1 min-h-[36px] rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-2 text-[11px] font-semibold cursor-pointer"
                              >
                                Konfiguruj
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleCompareModel(m.id)}
                                className="min-h-[36px] w-[36px] rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 flex items-center justify-center cursor-pointer"
                                title="Usuń"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                  {[
                    {
                      label: 'Cena bazowa',
                      render: (m: CarModelSpec) => (
                        <span className="font-bold text-emerald-700 dark:text-emerald-400">
                          {formatShowroomModelBasePrice(m, formatPLN, true)}
                        </span>
                      ),
                    },
                    { label: 'Moc', render: (m: CarModelSpec) => `${m.baseHp} KM` },
                    {
                      label: 'Moment obrotowy',
                      render: (m: CarModelSpec) =>
                        `${resolveVehiclePhysicsSpec({ model: m, config: calculateModelConfiguration(m).config }).torqueNm} Nm`,
                    },
                    {
                      label: '0–100 km/h',
                      render: (m: CarModelSpec) =>
                        estimateZeroToHundred(m.baseHp, m.bodyType, m.drive, { model: m, config: calculateModelConfiguration(m).config }),
                    },
                    {
                      label: 'Prędkość maks.',
                      render: (m: CarModelSpec) =>
                        `${resolveVehiclePhysicsSpec({ model: m, config: calculateModelConfiguration(m).config }).computedTopSpeedKmh} km/h`,
                    },
                    { label: 'Napęd', render: (m: CarModelSpec) => m.drive },
                    { label: 'Paliwo / Silnik', render: (m: CarModelSpec) => m.powertrain },
                    { label: 'Nadwozie / Segment', render: (m: CarModelSpec) => `${m.bodyType.toUpperCase()} · ${m.segment}` },
                    { label: 'Utrzymanie / mies.', render: (m: CarModelSpec) => formatPLN(m.monthlyUpkeep) },
                  ].map((row) => (
                    <tr key={row.label}>
                      <td className="p-3.5 font-sans font-medium text-slate-600 dark:text-slate-400">{row.label}</td>
                      {comparedModels.map((m) => (
                        <td key={m.id} className="p-3.5 text-slate-900 dark:text-slate-100">{row.render(m)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODE 3: 2D CANVAS INSPECTION OF USED OLX CAR */}
      {mode === 'olx' && liveOlxListing && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
          <div className="xl:col-span-8 space-y-3">
            <Car2DViewer
              config={liveOlxListing.config}
              scenery={olxScenery}
              year={liveOlxListing.year}
              plateNumber="OLX PL"
              onChangeScenery={setOlxScenery}
              onCapturePhoto={(dataUrl, title) =>
                handleCapturePhoto(`OLX: ${title}`, olxScenery, dataUrl)
              }
            />
            <EngineSoundPreviewBar
              car={{
                id: `preview_olx_${liveOlxListing.id}`,
                source: 'olx',
                year: liveOlxListing.year,
                mileageKm: liveOlxListing.mileageKm,
                purchasePrice: liveOlxListing.currentPrice,
                currentValue: liveOlxListing.currentPrice,
                monthlyUpkeep: 0,
                acquiredDate: save.currentDate,
                techPct:
                  liveOlxListing.condition === 'Idealny'
                    ? 98
                    : liveOlxListing.condition === 'Bardzo dobry'
                      ? 92
                      : liveOlxListing.condition === 'Dobry'
                        ? 82
                        : 68,
                scenery: olxScenery,
                plateNumber: 'OLX PL',
                config: liveOlxListing.config,
              }}
              venue="garage"
              compact
            />
          </div>

          <div className="xl:col-span-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                  Ogłoszenie OLX · {liveOlxListing.city} · {liveOlxListing.sellerName}
                </p>
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  {liveOlxListing.config.brand} {liveOlxListing.config.modelName}
                </h3>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatPLN(liveOlxListing.currentPrice)}
                  </span>
                  {liveOlxListing.currentPrice < liveOlxListing.originalPrice && (
                    <span className="font-mono text-xs line-through text-slate-400">
                      {formatPLN(liveOlxListing.originalPrice)}
                    </span>
                  )}
                </div>
              </div>

              <VehicleSpecsSummaryCard
                brand={liveOlxListing.config.brand}
                modelName={liveOlxListing.config.modelName}
                year={liveOlxListing.year}
                pricePln={liveOlxListing.currentPrice}
                mileageKm={liveOlxListing.mileageKm}
                fuelType={liveOlxListing.fuelType ?? liveOlxListing.config.fuelType ?? 'Benzyna'}
                cargoVariant={liveOlxListing.cargoVariant ?? liveOlxListing.config.cargoVariant}
                isDeliveryVan={liveOlxListing.isDeliveryVan ?? liveOlxListing.config.isDeliveryVan}
                isPassengerVariant={liveOlxListing.isPassengerVariant ?? liveOlxListing.config.isPassengerVariant}
                cargoLengthM={liveOlxListing.cargoLengthM ?? liveOlxListing.config.cargoLengthM}
                cargoWidthM={liveOlxListing.cargoWidthM ?? liveOlxListing.config.cargoWidthM}
                cargoHeightM={liveOlxListing.cargoHeightM ?? liveOlxListing.config.cargoHeightM}
                cargoVolumeM3={liveOlxListing.cargoVolumeM3 ?? liveOlxListing.config.cargoVolumeM3}
                cargoSpecsApproximate={liveOlxListing.cargoSpecsApproximate ?? liveOlxListing.config.cargoSpecsApproximate}
                cargoCatalogVolumeNote={liveOlxListing.cargoCatalogVolumeNote ?? liveOlxListing.config.cargoCatalogVolumeNote}
                gvwKg={liveOlxListing.gvwKg ?? liveOlxListing.config.gvwKg}
                payloadKg={liveOlxListing.payloadKg ?? liveOlxListing.config.payloadKg}
                compact
                title="Dane techniczne i przestrzeń ładunkowa"
              />

              <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-b border-slate-100 dark:border-slate-800 text-xs">
                <div className="flex justify-between py-2">
                  <span className="text-slate-500">Silnik / Moc</span>
                  <span className="font-mono font-medium">
                    {liveOlxListing.displacementCc ? `${liveOlxListing.displacementCc} cm³ · ` : ''}
                    {liveOlxListing.config.engineLabel} ({liveOlxListing.config.hp} KM)
                  </span>
                </div>
                {(() => {
                  const olxPhys = resolveVehiclePhysicsSpec({ listing: liveOlxListing });
                  return (
                    <div className="flex justify-between py-2">
                      <span className="text-slate-500">Moment / Masa / Osiągi</span>
                      <span className="font-mono font-medium text-right">
                        {olxPhys.torqueNm} Nm · {olxPhys.massKg} kg · 0–100: {olxPhys.computedZeroToHundredSec.toFixed(1)} s · Vmax {olxPhys.computedTopSpeedKmh} km/h
                      </span>
                    </div>
                  );
                })()}
                <div className="flex justify-between py-2">
                  <span className="text-slate-500">Skrzynia / Napęd</span>
                  <span className="font-medium text-right">
                    {liveOlxListing.gearbox || 'Manualna'} · {liveOlxListing.config.drive}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-slate-500">Stan</span>
                  <span className="font-medium">{liveOlxListing.condition}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-slate-500">Historia</span>
                  <span className="text-right">{liveOlxListing.serviceHistory}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-slate-500">Utrzymanie + Obowiązkowe AC</span>
                  <span className="font-mono">
                    ~{formatPLN(liveOlxListing.monthlyUpkeep)} + {formatPLN(calculateMonthlyAcPremium(liveOlxListing.currentPrice, liveOlxListing.year, liveOlxListing.config.bodyType === 'coupe' || liveOlxListing.config.bodyType === 'supercar'))} / mies.
                  </span>
                </div>
                {(() => {
                  const payInfo = getOlxSellerPaymentBadge(
                    resolveOlxSellerPaymentMethod(liveOlxListing)
                  );
                  return (
                    <div className="flex justify-between py-2">
                      <span className="text-slate-500">Forma płatności</span>
                      <span className="font-semibold text-right text-emerald-700 dark:text-emerald-400">
                        {payInfo.isCash ? '💵 Gotówka fizyczna' : payInfo.shortLabel}
                      </span>
                    </div>
                  );
                })()}
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {liveOlxListing.description}
              </p>

              {(() => {
                const payInfo = getOlxSellerPaymentBadge(
                  resolveOlxSellerPaymentMethod(liveOlxListing)
                );
                const cashBal = save.cashBalance ?? 0;
                const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
                const canAfford = payInfo.isCash
                  ? cashBal >= liveOlxListing.currentPrice - 0.001
                  : bankBal >= liveOlxListing.currentPrice - 0.001;
                return (
                  <div className="space-y-2 pt-1">
                    <OptionalPurchaseTheftInsuranceBox
                      value={purchaseTheftAddon}
                      onChange={setPurchaseTheftAddon}
                      vehicleValuePln={liveOlxListing.currentPrice}
                      vehicleKind={liveOlxListing.config.isTruckCatC ? 'truck' : 'car'}
                      hasAlarm={liveOlxListing.year >= 2008}
                      hasImmobilizer={liveOlxListing.year >= 2002}
                      isLuxuryOrSport={
                        liveOlxListing.config.bodyType === 'coupe' ||
                        liveOlxListing.config.bodyType === 'supercar' ||
                        liveOlxListing.currentPrice >= 200000
                      }
                      ownerAgeYears={ageYears}
                    />
                    <button
                      type="button"
                      disabled={!isAdult || !canAfford}
                      onClick={handleBuyOlx}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2.5 text-sm font-semibold text-white dark:text-slate-900 disabled:opacity-40 cursor-pointer"
                    >
                      {payInfo.isCash ? (
                        <Banknote className="w-4 h-4" />
                      ) : (
                        <ShoppingBag className="w-4 h-4" />
                      )}
                      {isAdult
                        ? `Kup teraz (${formatPLN(liveOlxListing.currentPrice)})`
                        : 'Zakup od 18 lat'}
                    </button>
                    {!canAfford && isAdult && (
                      <p className="text-[11px] text-rose-600 dark:text-rose-400 text-center">
                        {payInfo.isCash
                          ? `Sprzedający wymaga gotówki fizycznej (masz w portfelu ${formatPLN(cashBal)} — wypłać z bankomatu).`
                          : `Brak środków w mBank (masz ${formatPLN(bankBal)}).`}
                      </p>
                    )}
                    {onOpenPhoneApp && (
                      <button
                        type="button"
                        onClick={() => onOpenPhoneApp('olx')}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        Negocjuj cenę ze sprzedawcą w telefonie
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: "CO CHCESZ ZROBIĆ Z TYM POJAZDEM?" */}
      {actionMenuCar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {actionMenuCar.year} · {actionMenuCar.plateNumber} · {actionMenuCar.mileageKm.toLocaleString('pl-PL')} km
                </p>
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Co chcesz zrobić z tym pojazdem?
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {actionMenuCar.config.brand} {actionMenuCar.config.modelName} ({actionMenuCar.config.trimName})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActionMenuCar(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="h-32 w-full rounded-xl bg-white border border-slate-200 dark:border-slate-800 flex items-center justify-center px-4 py-2 overflow-hidden">
              <Car2DThumbnail config={actionMenuCar.config} className="w-full h-full" />
            </div>

            {!sellExpandedInModal ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={actionMenuCar.activeP2PRental?.status === 'active'}
                  onClick={() => {
                    const target = actionMenuCar;
                    setActionMenuCar(null);
                    setDestinationCar(target);
                  }}
                  className={`w-full flex items-center justify-between rounded-xl px-4 py-3.5 text-left transition-colors ${
                    actionMenuCar.activeP2PRental?.status === 'active'
                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer'
                  }`}
                >
                  <div>
                    <p className="font-display text-sm font-semibold">
                      {actionMenuCar.activeP2PRental?.status === 'active'
                        ? `W TRASIE U KLIENTA (${actionMenuCar.activeP2PRental.clientName})`
                        : 'JAZDA'}
                    </p>
                    <p className="text-xs opacity-90">
                      {actionMenuCar.activeP2PRental?.status === 'active'
                        ? `Samochód wróci do garażu ${formatShortDatePL(actionMenuCar.activeP2PRental.endDate)}`
                        : 'Wybierz cel podróży i ruszaj na polskie drogi (Kamera 2D lub Kokpit POV)'}
                    </p>
                  </div>
                  <Navigation className="w-5 h-5 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const target = actionMenuCar;
                    setActionMenuCar(null);
                    setRetrofitCarId(target.id);
                  }}
                  className="w-full min-h-[52px] flex items-center justify-between rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-3 text-left hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <div>
                    <p className="font-display text-sm font-semibold">
                      KONFIGURUJ / DOPOSAŻ POJAZD
                    </p>
                    <p className="text-xs opacity-80">
                      Lakier, felgi, silnik, napęd, wydech, systemy, polisy i zdjęcia prywatne
                    </p>
                  </div>
                  <SlidersHorizontal className="w-5 h-5 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const target = actionMenuCar;
                    setActionMenuCar(null);
                    setRentalHostModal({
                      carId: target.id,
                      tab:
                        target.activeP2PRental?.status === 'active'
                          ? 'active'
                          : p2pState.inquiries.some((i) => i.carId === target.id)
                            ? 'inquiries'
                            : 'offers',
                    });
                  }}
                  className="w-full flex items-center justify-between rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 px-4 py-3.5 text-left hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors cursor-pointer"
                >
                  <div>
                    <p className="font-display text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                      Wynajmuj innym (AutoShare P2P)
                    </p>
                    <p className="text-xs text-emerald-700 dark:text-emerald-300">
                      Złóż ofertę wynajmu tego auta lub przyjmij propozycję klienta
                    </p>
                  </div>
                  <KeyRound className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => setSellExpandedInModal(true)}
                  className="w-full flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <div>
                    <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Sprzedaj
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Szybka sprzedaż ({formatPLN(actionMenuCar.currentValue)}) lub ogłoszenie OLX
                    </p>
                  </div>
                  <Tag className="w-5 h-5 text-slate-600 dark:text-slate-300 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedOwnedCarId(actionMenuCar.id);
                    setActionMenuCar(null);
                  }}
                  className="w-full flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <div>
                    <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Podgląd i Warsztat Wizualny
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Zmień lakier, felgi, obniż zawieszenie lub zmień scenerię w garażu
                    </p>
                  </div>
                  <Eye className="w-5 h-5 text-slate-600 dark:text-slate-300 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const target = actionMenuCar;
                    setActionMenuCar(null);
                    setPerspectiveGalleryCar(target);
                  }}
                  className="w-full flex items-center justify-between rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50/60 dark:bg-sky-950/40 px-4 py-3.5 text-left hover:bg-sky-100 dark:hover:bg-sky-900/40 transition-colors cursor-pointer"
                >
                  <div>
                    <p className="font-display text-sm font-semibold text-sky-900 dark:text-sky-200 flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                      <span>Galeria 12 perspektyw pojazdu (PNG HD)</span>
                    </p>
                    <p className="text-xs text-sky-700 dark:text-sky-300">
                      Podgląd rzutów, wybór zdjęcia głównego i pobieranie plików bez tła
                    </p>
                  </div>
                  <Sparkles className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
                </button>
              </div>
            ) : actionMenuCar.isStolenUnregistered ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-rose-500/40 bg-rose-950/35 p-4 space-y-2">
                  <p className="text-xs font-black text-rose-300 uppercase tracking-wider">
                    🚫 Sprzedaż przez OLX i skup zablokowana
                  </p>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    Ten pojazd jest <strong className="text-rose-300">skradziony i niezarejestrowany</strong> — nie możesz wystawić go na OLX ani sprzedać legalnie po cenie rynkowej.
                  </p>
                  <p className="text-xs text-amber-200 leading-relaxed">
                    Aby go sprzedać, musisz posiadać własny garaż (<strong>Dziupla poza miastem</strong>). Paser wypłaci <strong>30%–60%</strong> wartości rynkowej pojazdu (ok. {formatPLN(Math.round(actionMenuCar.currentValue * 0.3))} – {formatPLN(Math.round(actionMenuCar.currentValue * 0.6))}).
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSellExpandedInModal(false)}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Wróć do wyboru akcji
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/40 p-4 space-y-2.5">
                  <div className="flex justify-between items-baseline">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Szybka sprzedaż rynkowa
                    </span>
                    <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {formatPLN(actionMenuCar.currentValue)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Natychmiastowy przelew na Twoje konto bankowe i wpis w historii transakcji.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleInstantSell(actionMenuCar.id)}
                    className="w-full rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                  >
                    Sprzedaj od ręki za {formatPLN(actionMenuCar.currentValue)}
                  </button>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-4 space-y-2.5">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Wystaw ogłoszenie na OLX w telefonie
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1500}
                      step={500}
                      value={sellAskPrice}
                      onChange={(e) => setSellAskPrice(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => handleListOnOlx(actionMenuCar)}
                      className="rounded-lg bg-slate-900 dark:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-900 cursor-pointer whitespace-nowrap"
                    >
                      Wystaw na OLX
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSellExpandedInModal(false)}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Wróć do wyboru akcji
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 2: "GDZIE CHCESZ POJECHAĆ?" NAVIGATION PICKER */}
      {destinationCar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                  Nawigacja · {destinationCar.config.brand} {destinationCar.config.modelName} ({destinationCar.year})
                </p>
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Gdzie chcesz pojechać?
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Jedź swoim skonfigurowanym autem 2D w widoku zewnętrznym lub z wnętrza kokpitu POV.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDestinationCar(null);
                  setFreeRoamExpanded(false);
                }}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(destinationCar.isTruckCatC || destinationCar.config?.isTruckCatC) ? (
              !hasPlayerCatCLicense(save) && (
                <div className="rounded-xl border border-rose-400/60 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-900 dark:text-rose-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span className="font-semibold">
                    ⛔ Brak prawa jazdy Kat. C — wyjazd ciężarówką 12 t DMC jest zablokowany do momentu zdania egzaminu kat. C.
                  </span>
                </div>
              )
            ) : !save.hasDrivingLicense && (
              <div className="rounded-xl border border-amber-400/60 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="font-semibold">
                  ⚠️ Brak prawa jazdy Kat. B — wysokie ryzyko kontroli i stresu
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => startDrive(destinationCar, 'shop', 'Sklep Miejski PL', 'city')}
                className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3.5 text-left hover:border-emerald-500 transition-colors cursor-pointer"
              >
                <Store className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">Sklep</p>
                  <p className="text-[11px] text-slate-500">Przejazd miastem → zakupy</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => startDrive(destinationCar, 'showroom', 'Salon Samochodowy', 'city')}
                className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3.5 text-left hover:border-emerald-500 transition-colors cursor-pointer"
              >
                <Building2 className="w-5 h-5 text-sky-600 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">Salon samochodowy</p>
                  <p className="text-[11px] text-slate-500">Przejazd miastem → salon</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => startDrive(destinationCar, 'work', 'Praca', 'city')}
                className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3.5 text-left hover:border-emerald-500 transition-colors cursor-pointer"
              >
                <Briefcase className="w-5 h-5 text-amber-600 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">Praca</p>
                  <p className="text-[11px] text-slate-500">Przejazd miastem → praca</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => startDrive(destinationCar, 'bank', 'Bank w Mieście', 'city')}
                className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3.5 text-left hover:border-emerald-500 transition-colors cursor-pointer"
              >
                <Landmark className="w-5 h-5 text-indigo-600 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">Bank</p>
                  <p className="text-[11px] text-slate-500">Przejazd miastem → konto</p>
                </div>
              </button>

              <button
                type="button"
                disabled={!isAdult}
                onClick={() => startDrive(destinationCar, 'casino', 'Kasyno Royal 18+', 'city')}
                className="sm:col-span-2 flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3.5 text-left hover:border-emerald-500 disabled:opacity-45 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Dices className="w-5 h-5 text-rose-600 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">Kasyno Royal (18+)</p>
                    <p className="text-[11px] text-slate-500">
                      {isAdult ? 'Przejazd wieczornym miastem do kasyna' : 'Dostępne po ukończeniu 18 lat'}
                    </p>
                  </div>
                </div>
                {!isAdult && <Lock className="w-4 h-4 text-slate-400 shrink-0" />}
              </button>
            </div>

            {/* Free Roam Section */}
            <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => setFreeRoamExpanded((v) => !v)}
                className="w-full flex items-center justify-between rounded-xl bg-slate-900 dark:bg-slate-100 px-4 py-3 text-white dark:text-slate-900 cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Compass className="w-4 h-4" />
                  <div className="text-left">
                    <p className="text-xs font-semibold">Jazda dowolna — wybierz polską trasę</p>
                    <p className="text-[11px] opacity-80">Miasto, droga krajowa, polska wieś lub ekspresówka S / A</p>
                  </div>
                </div>
                <Sparkles className="w-4 h-4 shrink-0" />
              </button>

              {freeRoamExpanded && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {ROAD_BIOMES.map((road) => (
                    <button
                      key={road.id}
                      type="button"
                      onClick={() =>
                        startDrive(destinationCar, 'freeroam', `Jazda dowolna: ${road.title}`, road.id)
                      }
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-left hover:border-emerald-500 transition-colors cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{road.title}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                        {road.subtitle}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: POLISH SHOP UPON ARRIVAL AT "SKLEP" */}
      {shopModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                  Dotarłeś samochodem pod sklep
                </p>
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Sklep Miejski PL — Zakupy
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShopModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-2">
              <span>Saldo bankowe</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPLN(save.balance)}
              </span>
            </div>

            <div className="space-y-2">
              {POLISH_SHOP_ITEMS.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                      {item.effectText}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={save.balance < item.price}
                    onClick={() => {
                      const res = buyShopItem(save, item.id);
                      if (res.error) setNotice({ ok: false, text: res.error });
                      else {
                        onUpdateSave(res.nextState);
                        setNotice({ ok: true, text: res.message || 'Zrobiono zakupy.' });
                      }
                    }}
                    className="rounded-lg bg-slate-900 dark:bg-slate-100 px-3 py-1.5 font-mono text-xs font-semibold text-white dark:text-slate-900 disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {formatPLN(item.price)}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* FULLSCREEN 2D + POV DRIVING SCENE */}
      {activeDrive && (
        <DrivingSceneAI
          save={save}
          car={save.ownedCars.find((c) => c.id === activeDrive.car.id) ?? activeDrive.car}
          destination={activeDrive.destination}
          destinationLabel={activeDrive.destinationLabel}
          roadType={activeDrive.roadType}
          hasDrivingLicense={Boolean(save.hasDrivingLicense)}
          initialStress={save.stress}
          phoneBatteryPct={save.phoneBatteryPct ?? 100}
          timeSpeed={save.timeSpeed}
          currentTimeMinutes={save.currentTimeMinutes}
          onSetTimeSpeed={onSetTimeSpeed}
          isCarCharging={
            getEffectivePhoneChargeSource(save) === 'auto' &&
            (save.phoneBatteryPct ?? 100) < 99.95
          }
          onToggleCarCharging={() => {
            const latest = saveRef.current;
            const activeNow =
              getEffectivePhoneChargeSource(latest) === 'auto' &&
              (latest.phoneBatteryPct ?? 100) < 99.95;
            onUpdateSave(setPhoneChargingState(latest, !activeNow));
          }}
          onFinishTrip={handleFinishTrip}
          onUpdateSave={onUpdateSave}
          testDriveRemainingSec={activeDrive.isTestDrive ? testDriveRemainingSec : null}
          testDriveTotalSec={activeDrive.isTestDrive ? TEST_DRIVE_DURATION_SEC : null}
        />
      )}

      {autoCentrumModal && (
        <AutoCentrumModal
          isOpen={Boolean(autoCentrumModal)}
          save={save}
          onUpdateSave={onUpdateSave}
          initialCarId={autoCentrumModal.carId}
          initialTab={autoCentrumModal.tab}
          onClose={() => setAutoCentrumModal(null)}
        />
      )}

      {motoCenterServiceOpen && (
        <MotoCenterModal
          save={save}
          onUpdateSave={onUpdateSave}
          initialTab="Serwis"
          onClose={() => setMotoCenterServiceOpen(false)}
        />
      )}

      <CarPerspectiveImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        save={save}
        onUpdateSave={onUpdateSave}
        initialCarModelId={activeOwnedCar?.config.modelId}
        onImportSuccess={(res) => {
          setNotice({
            ok: true,
            text: `Sukces! Zaimportowano planszę dla ${res.brand} ${res.modelName} — wycięto ${res.items.length} perspektyw w wysokiej rozdzielczości z przezroczystym tłem PNG. Zdjęcie przednie ustawiono jako główne, a pozostałe dodano do galerii modelu.`,
          });
        }}
      />

      {perspectiveGalleryCar && (
        <CarPerspectiveGalleryModal
          isOpen={Boolean(perspectiveGalleryCar)}
          onClose={() => setPerspectiveGalleryCar(null)}
          car={perspectiveGalleryCar}
          save={save}
          onUpdateSave={onUpdateSave}
          onOpenImporter={() => {
            setImportModalOpen(true);
          }}
        />
      )}

      {rentalHostModal && (
        <CarRentalHostModal
          save={save}
          onUpdateSave={onUpdateSave}
          initialCarId={rentalHostModal.carId}
          initialTab={rentalHostModal.tab}
          onClose={() => setRentalHostModal(null)}
        />
      )}
      {pendingVehicleDoc && pendingVehicleDoc.kind === 'olx' && liveOlxListing && (
        <LegalDocumentModal
          kind="vehicle_private_sale"
          dateISO={save.currentDate}
          playerName={save.playerName}
          playerPesel={save.pesel}
          playerIban={save.iban}
          sellerName={liveOlxListing.sellerName}
          sellerCity={liveOlxListing.city}
          vehicleLabel={`${liveOlxListing.config.brand} ${liveOlxListing.config.modelName}`}
          vehicleYear={liveOlxListing.year}
          vehicleMileageKm={liveOlxListing.mileageKm}
          vehicleEngineLabel={liveOlxListing.config.engineLabel}
          vehicleVin={`WVW${liveOlxListing.id.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 14).padEnd(14, '4')}`}
          pricePln={liveOlxListing.currentPrice}
          paymentMethodLabel="Gotówka / Przelew bankowy"
          onConfirm={(payload) => {
            setPendingVehicleDoc(null);
            executeBuyOlxConfirmed(payload.signerName);
          }}
          onCancel={() => setPendingVehicleDoc(null)}
        />
      )}

      {pendingVehicleDoc && pendingVehicleDoc.kind === 'showroom' && configured && (() => {
        const months = pendingVehicleDoc.financingMonths;
        const vin = `SAL${configured.config.modelId.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 14).padEnd(14, '9')}`;
        const yearNow = Number(save.currentDate.slice(0, 4)) || 2026;
        if (months > 0) {
          const down = Math.round(configured.totalPrice * 0.2);
          const financed = configured.totalPrice - down;
          const apr = 10.9;
          const inst = calculateMonthlyInstallment(financed, apr, months);
          return (
            <LegalDocumentModal
              kind="vehicle_installment"
              dateISO={save.currentDate}
              playerName={save.playerName}
              playerPesel={save.pesel}
              playerIban={save.iban}
              dealerOrBankName={`Salon ${configured.config.brand} / Bank Partnerski`}
              vehicleLabel={`${configured.config.brand} ${configured.config.modelName}`}
              vehicleYear={yearNow}
              vehicleVin={vin}
              totalPricePln={configured.totalPrice}
              downPaymentPln={down}
              financedAmountPln={financed}
              months={months}
              monthlyInstallmentPln={inst}
              aprPct={apr}
              onConfirm={(payload) => {
                setPendingVehicleDoc(null);
                executeBuyShowroomConfirmed(months, payload.signerName, payload.bankAccountIban);
              }}
              onCancel={() => setPendingVehicleDoc(null)}
            />
          );
        }
        return (
          <LegalDocumentModal
            kind="vehicle_private_sale"
            dateISO={save.currentDate}
            playerName={save.playerName}
            playerPesel={save.pesel}
            playerIban={save.iban}
            sellerName={`Autoryzowany Salon ${configured.config.brand}`}
            sellerCity="Warszawa"
            vehicleLabel={`${configured.config.brand} ${configured.config.modelName}`}
            vehicleYear={yearNow}
            vehicleMileageKm={0}
            vehicleEngineLabel={configured.config.engineLabel}
            vehicleVin={vin}
            pricePln={configured.totalPrice}
            paymentMethodLabel={salonPaymentMethod === 'cash' ? 'Gotówka w salonie' : 'Przelew bankowy / karta'}
            onConfirm={(payload) => {
              setPendingVehicleDoc(null);
              executeBuyShowroomConfirmed(0, payload.signerName);
            }}
            onCancel={() => setPendingVehicleDoc(null)}
          />
        );
      })()}

      {pendingVehicleDoc && pendingVehicleDoc.kind === 'leasing' && configured && (() => {
        const yearNow = Number(save.currentDate.slice(0, 4)) || 2026;
        const down = Math.round(configured.totalPrice * (leasingInitialPct / 100));
        const buyout = Math.round(configured.totalPrice * 0.2);
        const financed = Math.max(0, configured.totalPrice - down - buyout);
        const monthly = calculateMonthlyInstallment(financed, 9.2, leasingTerm);
        const vin = `LSE${configured.config.modelId.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 14).padEnd(14, '5')}`;
        return (
          <LegalDocumentModal
            kind="vehicle_leasing"
            dateISO={save.currentDate}
            playerName={save.playerName}
            playerPesel={save.pesel}
            playerIban={save.iban}
            dealerOrBankName={`Leasing Operacyjny · ${configured.config.brand}`}
            vehicleLabel={`${configured.config.brand} ${configured.config.modelName}`}
            vehicleYear={yearNow}
            vehicleVin={vin}
            totalPricePln={configured.totalPrice}
            downPaymentPln={down}
            financedAmountPln={financed}
            months={leasingTerm}
            monthlyInstallmentPln={monthly}
            aprPct={9.2}
            buyoutPln={buyout}
            onConfirm={(payload) => {
              setPendingVehicleDoc(null);
              executeBuyShowroomLeasingConfirmed(payload.signerName, payload.bankAccountIban);
            }}
            onCancel={() => setPendingVehicleDoc(null)}
          />
        );
      })()}
    </div>
  );
};
