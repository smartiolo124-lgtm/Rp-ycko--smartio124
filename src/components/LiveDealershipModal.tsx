import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  Briefcase,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  FileSignature,
  Gauge,
  Landmark,
  Palette,
  RotateCcw,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { getBrandAsset } from '../assets/cars/carAssetsRegistry';
import {
  BrandExtraOption,
  calculateModelConfiguration,
  calculateMonthlyAcPremium,
  CarModelSpec,
  estimateZeroToHundred,
  formatShowroomModelBasePrice,
  getBrandCatalog,
  getDefaultDraftForModel,
  OPTIONAL_SAFETY_PACKAGES,
  SafetyPackageId,
  sanitizeDraftForModel,
  SavedModelDraftConfig,
  SHOWROOM_MODELS,
  ShowroomBrandName,
  STANDARD_GSR2_SAFETY_SYSTEMS,
  DEFAULT_UNDER_DASH_BACKDROP_ID,
  getUnderDashBackdropById,
  getUnderDashBackdropCss,
  UNDER_DASH_BACKDROP_CATALOG,
} from '../game/cars';
import { resolveVehiclePhysicsSpec } from '../game/vehiclePhysics';
import {
  calculateMonthlyInstallment,
  diffDaysISO,
  formatPLN,
  formatShortDatePL,
  getExactAge,
} from '../game/catalog';
import {
  buyDealershipCarInLive,
  buyShowroomCar,
  dismissOrCancelCarLoanApplication,
  evaluateCarLoanCreditworthiness,
  finalizeApprovedCarLoanPickup,
  getGarageCapacity,
  getLoanCreditCapacity,
  isBankAccountBlocked,
  LIVE_CAR_DOWN_PAYMENT_MAX_PCT,
  LIVE_CAR_DOWN_PAYMENT_MIN_PCT,
  LIVE_CAR_LOAN_TERM_OPTIONS,
  LIVE_CAR_MAX_CASH_PCT,
  LiveCarLoanTermMonths,
  LiveDealershipDirectMethod,
  saveGalleryPhoto,
  startCarLeasingPurchase,
  submitLiveCarLoanApplication,
} from '../game/engine';
import { calculateLeasingQuote, getBrandWarrantySpec } from '../game/carService';
import { LiveDealershipSpec } from '../game/liveWorld';
import { CarLoanApplication, SaveGame } from '../game/types';
import { Car2DThumbnail, Car2DViewer, Wheel2DPreview } from './Car2DViewer';
import { EngineSoundPreviewBar } from './EngineSoundPreviewBar';
import { CarPerspectiveImportModal } from './CarPerspectiveImportModal';
import { VehicleSpecsSummaryCard } from './VehicleSpecsSummaryCard';
import {
  DEFAULT_OPTIONAL_THEFT_ADDON,
  OptionalPurchaseTheftAddonState,
  OptionalPurchaseTheftInsuranceBox,
} from './VehicleTheftInsurancePanel';
import { purchaseVehicleTheftPolicy } from '../game/vehicleInsuranceSystem';
import {
  calculateFactoryOrderLeadTimeDays,
  cancelPendingVehicleOrder,
  doesDraftMatchInStockUnit,
  formatLeadTimeLabel,
  getActivePendingVehicleOrders,
  getDealershipStockStatus,
  pickupReadyVehicleOrder,
  placeFactoryVehicleOrder,
} from '../game/showroomOrdersSystem';

interface LiveDealershipModalProps {
  dealership: LiveDealershipSpec;
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onCarPurchased?: (message: string) => void;
}

type DealershipPaymentTab =
  | 'bank_full'
  | 'mixed_card_cash'
  | 'salon_finance'
  | 'installments'
  | 'leasing';

interface ApprovedTermDraft {
  downPaymentPct: number;
  termMonths: LiveCarLoanTermMonths | null;
  downPaymentMethod: LiveDealershipDirectMethod;
  downPaymentCashPct: number;
}

const DOWN_PAYMENT_PRESETS = [5, 10, 20, 35, 60] as const;
const MIXED_CASH_PRESETS = [5, 10, 15, 20, 25] as const;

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

export const LiveDealershipModal: React.FC<LiveDealershipModalProps> = ({
  dealership,
  save,
  onUpdateSave,
  onClose,
  onCarPurchased,
}) => {
  const [paymentTab, setPaymentTab] = useState<DealershipPaymentTab>('bank_full');
  const [mixedCashPct, setMixedCashPct] = useState<number>(15);
  const [salonLoanTerm, setSalonLoanTerm] = useState<number>(36);
  const [leasingTerm, setLeasingTerm] = useState<24 | 36 | 48>(36);
  const [leasingInitialPct, setLeasingInitialPct] = useState<number>(10);
  const [seriesFilter, setSeriesFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeConfigModelId, setActiveConfigModelId] = useState<string | null>(null);
  const [termDrafts, setTermDrafts] = useState<Record<string, ApprovedTermDraft>>({});
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [importModalOpen, setImportModalOpen] = useState<boolean>(false);

  const brandAsset = useMemo(() => getBrandAsset(dealership.brand), [dealership.brand]);
  const brandWarranty = useMemo(() => getBrandWarrantySpec(dealership.brand), [dealership.brand]);

  const brandModels = useMemo(
    () =>
      SHOWROOM_MODELS.filter((m) => m.brand === dealership.brand).sort(
        (a, b) => a.basePrice - b.basePrice
      ),
    [dealership.brand]
  );

  const brandSeriesOptions = useMemo(() => {
    const unique: string[] = [];
    for (const m of brandModels) {
      if (!unique.includes(m.seriesLabel)) unique.push(m.seriesLabel);
    }
    return unique;
  }, [brandModels]);

  const filteredBrandModels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return brandModels.filter((m) => {
      if (seriesFilter !== 'ALL' && m.seriesLabel !== seriesFilter) return false;
      if (!q) return true;
      return `${m.brand} ${m.model} ${m.segment} ${m.powertrain} ${m.seriesLabel}`
        .toLowerCase()
        .includes(q);
    });
  }, [brandModels, seriesFilter, searchQuery]);

  // Active model being inspected / configured (Stage B)
  const activeModel: CarModelSpec | null = useMemo(
    () =>
      activeConfigModelId
        ? brandModels.find((m) => m.id === activeConfigModelId) ?? null
        : null,
    [activeConfigModelId, brandModels]
  );

  const activeCatalog = useMemo(
    () => getBrandCatalog(activeModel ? activeModel.brand : dealership.brand),
    [activeModel, dealership.brand]
  );

  const activeDraft: SavedModelDraftConfig | null = useMemo(() => {
    if (!activeModel) return null;
    return sanitizeDraftForModel(activeModel, save.savedModelConfigs?.[activeModel.id]);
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

  const dealershipApps = useMemo(
    () =>
      (save.carLoanApplications || []).filter(
        (a) =>
          a.dealershipId === dealership.id &&
          (a.status === 'approved' || a.status === 'pending' || a.status === 'rejected')
      ),
    [save.carLoanApplications, dealership.id]
  );

  const approvedApps = useMemo(
    () => dealershipApps.filter((a) => a.status === 'approved'),
    [dealershipApps]
  );
  const pendingApps = useMemo(
    () => dealershipApps.filter((a) => a.status === 'pending'),
    [dealershipApps]
  );
  const rejectedApps = useMemo(
    () => dealershipApps.filter((a) => a.status === 'rejected'),
    [dealershipApps]
  );

  const [purchaseTheftAddon, setPurchaseTheftAddon] = useState<OptionalPurchaseTheftAddonState>(
    DEFAULT_OPTIONAL_THEFT_ADDON
  );
  const age = getExactAge(save.birthDate, save.currentDate).years;
  const isAdult = age >= 18;
  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = save.cashBalance ?? 0;
  const ownedCount = (save.ownedCars || []).length;
  const garageCapacity = getGarageCapacity(save);
  const hasGarageSpace = ownedCount < garageCapacity;
  const bankBlock = isBankAccountBlocked(save);
  const loanCapacity = useMemo(() => getLoanCreditCapacity(save), [save]);
  const minSalonBik = Math.min(820, 540 + loanCapacity.youngAgeBikSurcharge);

  const sampleCarPrice = configured?.totalPrice ?? brandModels[0]?.basePrice ?? 120000;
  const creditPreview = useMemo(
    () => evaluateCarLoanCreditworthiness(save, sampleCarPrice),
    [save, sampleCarPrice]
  );

  const updateModelDraft = (model: CarModelSpec, patch: Partial<SavedModelDraftConfig>) => {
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

  const toggleModelExtra = (model: CarModelSpec, extraId: string) => {
    const current = sanitizeDraftForModel(model, save.savedModelConfigs?.[model.id]);
    const exists = current.extraIds.includes(extraId);
    const nextExtraIds = exists
      ? current.extraIds.filter((id) => id !== extraId)
      : [...current.extraIds, extraId];
    updateModelDraft(model, { extraIds: nextExtraIds });
  };

  const toggleModelSafetyPackage = (model: CarModelSpec, pkgId: SafetyPackageId) => {
    const current = sanitizeDraftForModel(model, save.savedModelConfigs?.[model.id]);
    const currentSafety = current.safetyPackageIds ?? [];
    const exists = currentSafety.includes(pkgId);
    const nextSafety = exists
      ? currentSafety.filter((id) => id !== pkgId)
      : [...currentSafety, pkgId];
    updateModelDraft(model, { safetyPackageIds: nextSafety });
  };

  const handleResetModelConfig = (model: CarModelSpec) => {
    const def = getDefaultDraftForModel(model);
    onUpdateSave({
      ...save,
      savedModelConfigs: {
        ...(save.savedModelConfigs || {}),
        [model.id]: def,
      },
    });
    setFeedback({ type: 'ok', text: `Przywrócono konfigurację fabryczną dla ${model.brand} ${model.model}.` });
  };

  const handleCapturePhoto = (title: string, dataUrl: string) => {
    const next = saveGalleryPhoto(save, title, 'showroom', dataUrl);
    onUpdateSave(next);
    setFeedback({ type: 'ok', text: `Zapisano zdjęcie „${title}” w Galerii telefonu.` });
  };

  const getDraftForApp = (appId: string): ApprovedTermDraft =>
    termDrafts[appId] ?? {
      downPaymentPct: 20,
      termMonths: null,
      downPaymentMethod: 'bank_full',
      downPaymentCashPct: 15,
    };

  const updateDraftForApp = (appId: string, patch: Partial<ApprovedTermDraft>) => {
    setTermDrafts((prev) => {
      const current = prev[appId] ?? {
        downPaymentPct: 20,
        termMonths: null,
        downPaymentMethod: 'bank_full',
        downPaymentCashPct: 15,
      };
      return { ...prev, [appId]: { ...current, ...patch } };
    });
  };

  const parkSpot = {
    x: dealership.customerParkSpot.x,
    y: dealership.customerParkSpot.y,
    angle: dealership.customerParkSpot.angle,
  };

  const enrollOptionalDealershipTheft = (nextState: SaveGame, carId?: string): { state: SaveGame; note?: string } => {
    if (!purchaseTheftAddon.enabled || !carId) return { state: nextState };
    const polRes = purchaseVehicleTheftPolicy(nextState, {
      vehicleId: carId,
      insurerId: purchaseTheftAddon.insurerId,
      durationMonths: purchaseTheftAddon.durationMonths,
      coversContents: purchaseTheftAddon.coversContents,
      payMethod: purchaseTheftAddon.payMethod,
    });
    if (polRes.error) return { state: nextState, note: ` (Polisa kradzieżowa nieaktywna: ${polRes.error})` };
    return { state: polRes.nextState, note: ` + ${polRes.message}` };
  };

  const handleDirectBuy = (
    model: CarModelSpec,
    customDraft?: SavedModelDraftConfig,
    isImmediateStock = true
  ) => {
    const method: LiveDealershipDirectMethod =
      paymentTab === 'mixed_card_cash' ? 'mixed_card_cash' : 'bank_full';
    if (!isImmediateStock) {
      const orderRes = placeFactoryVehicleOrder(save, {
        dealershipId: dealership.id,
        model,
        draft: customDraft ?? save.savedModelConfigs?.[model.id] ?? getDefaultDraftForModel(model),
        paymentMode: method === 'mixed_card_cash' ? 'mixed_card_cash' : 'bank',
        cashSharePct: mixedCashPct,
        parkSpot,
      });
      if (orderRes.error) {
        setFeedback({ type: 'err', text: orderRes.error });
        return;
      }
      onUpdateSave(orderRes.nextState);
      const msg = orderRes.message || `Zamówiono ${model.brand} ${model.model} do produkcji!`;
      setFeedback({ type: 'ok', text: msg });
      onCarPurchased?.(msg);
      return;
    }

    const res = buyDealershipCarInLive(save, model, method, {
      cashSharePct: mixedCashPct,
      parkPos: parkSpot,
      draft: customDraft,
    });
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    const newCarId = res.nextState.ownedCars[0]?.id;
    const withPol = enrollOptionalDealershipTheft(res.nextState, newCarId);
    onUpdateSave(withPol.state);
    setPurchaseTheftAddon(DEFAULT_OPTIONAL_THEFT_ADDON);
    const msg = (res.message || `Kupiono od ręki ${model.brand} ${model.model}!`) + (withPol.note || '');
    setFeedback({ type: 'ok', text: msg });
    onCarPurchased?.(msg);
  };

  const handleInstantSalonFinance = (
    model: CarModelSpec,
    customDraft?: SavedModelDraftConfig,
    isImmediateStock = true
  ) => {
    if (bankBlock.blocked) {
      setFeedback({
        type: 'err',
        text: `Konto mBank jest zablokowane do ${formatShortDatePL(bankBlock.untilDate || '')}. Finansowanie wymaga aktywnego konta.`,
      });
      return;
    }
    const resolvedDraft = customDraft ?? save.savedModelConfigs?.[model.id] ?? getDefaultDraftForModel(model);
    if (!isImmediateStock) {
      const orderRes = placeFactoryVehicleOrder(save, {
        dealershipId: dealership.id,
        model,
        draft: resolvedDraft,
        paymentMode: 'salon_finance',
        loanTermMonths: salonLoanTerm,
        parkSpot,
      });
      if (orderRes.error) {
        setFeedback({ type: 'err', text: orderRes.error });
        return;
      }
      onUpdateSave(orderRes.nextState);
      const msg = orderRes.message || `Zamówiono ${model.brand} ${model.model} na raty do produkcji!`;
      setFeedback({ type: 'ok', text: msg });
      onCarPurchased?.(msg);
      return;
    }
    if (!hasGarageSpace) {
      setFeedback({
        type: 'err',
        text: `Twój garaż jest pełny (${ownedCount}/${garageCapacity}). Zwolnij miejsce przed odbiorem auta.`,
      });
      return;
    }
    const calc = calculateModelConfiguration(model, resolvedDraft);
    const res = buyShowroomCar(save, calc.config, calc.totalPrice, calc.monthlyUpkeep, salonLoanTerm);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    const newCarId = res.nextState.ownedCars[0]?.id;
    const withPol = enrollOptionalDealershipTheft(
      { ...res.nextState, parkedVehiclePos: parkSpot },
      newCarId
    );
    onUpdateSave(withPol.state);
    setPurchaseTheftAddon(DEFAULT_OPTIONAL_THEFT_ADDON);
    const msg =
      (res.message ||
        `Odebrano od ręki ${model.brand} ${model.model} w finansowaniu salonowym (${salonLoanTerm} mies.)! Auto czeka przed salonem.`) +
      (withPol.note || '');
    setFeedback({ type: 'ok', text: msg });
    onCarPurchased?.(msg);
  };

  const handleStartLeasing = (
    model: CarModelSpec,
    customDraft?: SavedModelDraftConfig,
    isImmediateStock = true
  ) => {
    if (!isAdult) {
      setFeedback({ type: 'err', text: 'Leasing samochodu dostępny jest od 18 roku życia.' });
      return;
    }
    const resolvedDraft = customDraft ?? save.savedModelConfigs?.[model.id] ?? getDefaultDraftForModel(model);
    if (!isImmediateStock) {
      const orderRes = placeFactoryVehicleOrder(save, {
        dealershipId: dealership.id,
        model,
        draft: resolvedDraft,
        paymentMode: 'leasing',
        leasingInitialPct,
        leasingTermMonths: leasingTerm,
        parkSpot,
      });
      if (orderRes.error) {
        setFeedback({ type: 'err', text: orderRes.error });
        return;
      }
      onUpdateSave(orderRes.nextState);
      const msg = orderRes.message || `Zamówiono ${model.brand} ${model.model} w leasingu do produkcji!`;
      setFeedback({ type: 'ok', text: msg });
      onCarPurchased?.(msg);
      return;
    }
    if (!hasGarageSpace) {
      setFeedback({
        type: 'err',
        text: `Twój garaż jest pełny (${ownedCount}/${garageCapacity}). Zwolnij miejsce przed odbiorem auta.`,
      });
      return;
    }
    const calc = calculateModelConfiguration(model, resolvedDraft);
    const res = startCarLeasingPurchase(save, calc.config, calc.totalPrice, calc.monthlyUpkeep, {
      initialFeePct: leasingInitialPct,
      termMonths: leasingTerm,
      buyoutPct: 20,
      parkPos: parkSpot,
    });
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    const msg =
      res.message ||
      `Podpisano leasing ${model.brand} ${model.model} (${leasingTerm} mies.)! Auto czeka przed salonem.`;
    setFeedback({ type: 'ok', text: msg });
    onCarPurchased?.(msg);
  };

  const handlePickupFactoryOrder = (orderId: string) => {
    const res = pickupReadyVehicleOrder(save, orderId, parkSpot);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    const withPol = enrollOptionalDealershipTheft(res.nextState, res.carId);
    onUpdateSave(withPol.state);
    setPurchaseTheftAddon(DEFAULT_OPTIONAL_THEFT_ADDON);
    const msg = (res.message || 'Odebrano zamówione auto!') + (withPol.note || '');
    setFeedback({ type: 'ok', text: msg });
    onCarPurchased?.(msg);
  };

  const handleCancelFactoryOrder = (orderId: string) => {
    const res = cancelPendingVehicleOrder(save, orderId);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ type: 'ok', text: res.message || 'Anulowano zamówienie.' });
  };

  const handleSubmitLoanApp = (model: CarModelSpec, customDraft?: SavedModelDraftConfig) => {
    const res = submitLiveCarLoanApplication(save, dealership.id, model, parkSpot, customDraft);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    const msg = res.message || `Wysłano wniosek o raty mBank na ${model.brand} ${model.model}.`;
    setFeedback({ type: 'ok', text: msg });
    onCarPurchased?.(msg);
  };

  const handleFinalizeApprovedLoan = (app: CarLoanApplication) => {
    const draft = getDraftForApp(app.id);
    if (!draft.termMonths) {
      setFeedback({
        type: 'err',
        text: 'Przed podpisaniem umowy musisz wybrać okres spłaty rat (6, 12, 24, 36 lub 48 miesięcy).',
      });
      return;
    }
    const res = finalizeApprovedCarLoanPickup(save, app.id, {
      downPaymentPct: draft.downPaymentPct,
      termMonths: draft.termMonths,
      downPaymentMethod: draft.downPaymentMethod,
      downPaymentCashPct: draft.downPaymentCashPct,
      parkPos: parkSpot,
    });
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    const msg = res.message || `Odebrano ${app.brand} ${app.modelName} na raty mBank!`;
    setFeedback({ type: 'ok', text: msg });
    onCarPurchased?.(msg);
  };

  const handleDismissOrCancelApp = (appId: string) => {
    const res = dismissOrCancelCarLoanApplication(save, appId);
    onUpdateSave(res.nextState);
    setFeedback({ type: 'ok', text: res.message });
  };

  const brandTagline: Record<ShowroomBrandName, string> = {
    Audi: 'Vorsprung durch Technik · Autoryzowany Salon',
    'Mercedes-Benz': 'The best or nothing · Salon Flagowy',
    BMW: 'Radość z jazdy · Salon M & i',
    Volkswagen: 'Samochody miejskie i rodzinne · Salon VW',
    Renault: 'Nowoczesna mobilność · Salon Renault',
    Porsche: 'Exclusive Sportscars · Porsche Centrum',
    Ferrari: 'Scuderia Ferrari · Official Maranello Showroom',
    Lamborghini: 'Automobili Lamborghini · Sant’Agata Bolognese',
    Maserati: 'Officine Alfieri Maserati · Modena Flagship',
    Toyota: 'Let’s Go Places · Autoryzowany Salon Toyota & GR',
    'Rolls-Royce': 'Rolls-Royce Motor Cars · Goodwood Bespoke Atelier',
    MAN: 'MAN Truck & Bus · Samochody Dostawcze TGE & eTGE',
    Kia: 'Kia PBV & Mobility · Nowa Generacja EV',
    Maxus: 'Maxus Commercial · Elektryczne i Spalinowe Furgony',
  };

  const renderExtrasSection = (
    title: string,
    items: BrandExtraOption[],
    model: CarModelSpec,
    draft: SavedModelDraftConfig
  ) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-2">
        <h5 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          {title}
        </h5>
        <div className="grid grid-cols-1 gap-1.5">
          {items.map((ex) => {
            const active = draft.extraIds.includes(ex.id);
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => toggleModelExtra(model, ex.id)}
                className={`flex items-start justify-between gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-sky-400/80 bg-sky-500/15 text-white'
                    : 'border-slate-800 bg-slate-900/70 text-slate-200 hover:border-slate-700'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                        active
                          ? 'border-sky-400 bg-sky-500 text-slate-950'
                          : 'border-slate-600 bg-slate-950'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                    </span>
                    <span className="text-xs font-semibold truncate">{ex.name}</span>
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold text-emerald-300 tabular-nums whitespace-nowrap shrink-0">
                  {ex.price > 0 ? `+${formatPLN(ex.price)}` : '0 zł'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-6xl max-h-[94vh] flex flex-col rounded-2xl border border-slate-700/80 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden">
        {/* Brand Header */}
        <div
          className="px-4 sm:px-5 py-3 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0"
          style={{
            background: `linear-gradient(135deg, ${dealership.roofHex} 0%, ${dealership.facadeHex} 100%)`,
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-13 rounded-xl bg-white border border-white/25 flex items-center justify-center p-1.5 shrink-0 shadow">
              <img
                src={brandAsset.logoUrl}
                alt={dealership.brand}
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: dealership.accentHex }}
                />
                <h2
                  className="font-display text-base sm:text-xl font-bold tracking-tight truncate"
                  style={{ color: dealership.textHex }}
                >
                  {dealership.title}
                </h2>
              </div>
              <p className="text-[11px] sm:text-xs opacity-85 truncate" style={{ color: dealership.textHex }}>
                {brandTagline[dealership.brand]} · {brandModels.length} modeli z pełną galerią zdjęć i konfiguracją
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-black/35 hover:bg-black/55 text-white flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Zamknij salon"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Financial Readout & 4-Mode Payment Selector */}
        <div className="px-4 sm:px-5 py-2.5 bg-slate-900/95 border-b border-slate-800 space-y-2 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 font-mono tabular-nums">
              <span>
                mBank: <strong className="text-sky-300">{formatPLN(bankBal)}</strong>
              </span>
              <span>
                Portfel: <strong className="text-amber-300">{formatPLN(cashBal)}</strong>
              </span>
              <span>
                BIK:{' '}
                <strong
                  className={
                    save.creditScore >= 620
                      ? 'text-emerald-400'
                      : save.creditScore >= 520
                        ? 'text-amber-300'
                        : 'text-rose-400'
                  }
                >
                  {save.creditScore} pkt
                </strong>
              </span>
              <span>
                Zdolność:{' '}
                <strong className="text-emerald-300">
                  {formatPLN(loanCapacity.remainingCapacity)}
                </strong>
              </span>
              <span className={hasGarageSpace ? 'text-slate-300' : 'text-amber-400 font-semibold'}>
                Garaż: {ownedCount}/{garageCapacity}
              </span>
            </div>

            <span className="text-[11px] text-slate-400">
              Przelew, Karta+Gotówka lub Raty (od ręki / mBank)
            </span>
          </div>

          {/* 5-segment payment switch */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1">
            <button
              type="button"
              onClick={() => {
                setPaymentTab('bank_full');
                setFeedback(null);
              }}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                paymentTab === 'bank_full'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Landmark className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">100% Przelew mBank</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPaymentTab('mixed_card_cash');
                setFeedback(null);
              }}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                paymentTab === 'mixed_card_cash'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Karta + Gotówka (≤{LIVE_CAR_MAX_CASH_PCT}%)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPaymentTab('salon_finance');
                setFeedback(null);
              }}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                paymentTab === 'salon_finance'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Raty salonowe (20% · od ręki)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPaymentTab('leasing');
                setFeedback(null);
              }}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                paymentTab === 'leasing'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Leasing ({leasingInitialPct}% · {leasingTerm}m)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPaymentTab('installments');
                setFeedback(null);
              }}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                paymentTab === 'installments'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Wniosek mBank (5–60%)</span>
              {approvedApps.length > 0 && (
                <span className="ml-0.5 inline-flex items-center justify-center rounded bg-emerald-400 text-slate-950 px-1.5 py-0.5 text-[10px] font-bold">
                  {approvedApps.length}
                </span>
              )}
            </button>
          </div>

          {/* Standard Factory Warranty Free Banner */}
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/25 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="text-emerald-200 font-semibold">
              🛡️ Gwarancja fabryczna {brandWarranty.brand}: <strong>{brandWarranty.standardNote}</strong> — w cenie auta (0 PLN) przy gotówce, kredycie i leasingu!
            </span>
            <span className="text-slate-300 text-[10px]">
              Rozszerzenie ASO: {brandWarranty.extendedProgramName} ({brandWarranty.costSummaryLabel})
            </span>
          </div>

          {/* Mixed Payment Split Control */}
          {paymentTab === 'mixed_card_cash' && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 text-amber-200 font-semibold">
                  <Banknote className="w-4 h-4 shrink-0" />
                  <span>
                    Gotówka: <strong className="font-mono tabular-nums">{mixedCashPct}%</strong> (maks.{' '}
                    {LIVE_CAR_MAX_CASH_PCT}%) · Karta/Przelew mBank:{' '}
                    <strong className="font-mono tabular-nums">{100 - mixedCashPct}%</strong>
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {MIXED_CASH_PRESETS.map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setMixedCashPct(pct)}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold cursor-pointer transition-colors ${
                        mixedCashPct === pct
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={LIVE_CAR_MAX_CASH_PCT}
                step={1}
                value={mixedCashPct}
                onChange={(e) => setMixedCashPct(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                aria-label="Procent płatności gotówką"
              />
            </div>
          )}

          {/* Instant Salon Financing Terms Bar (matches Garaż i Salony) */}
          {paymentTab === 'salon_finance' && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="space-y-0.5">
                <p className="font-semibold text-emerald-200">
                  Finansowanie salonowe od ręki: wpłata własna 20% · RRSO 10,9% · wymagany BIK min. {minSalonBik} pkt
                </p>
                <p className="text-[11px] text-slate-300">
                  Twoja wolna zdolność kredytowa:{' '}
                  <strong className="font-mono text-white tabular-nums">
                    {formatPLN(loanCapacity.remainingCapacity)}
                  </strong>{' '}
                  ({loanCapacity.summaryLabel})
                </p>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[11px] text-slate-300 mr-1">Okres:</span>
                {[24, 36, 48].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSalonLoanTerm(m)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-mono font-bold cursor-pointer transition-colors ${
                      salonLoanTerm === m
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {m} mies.
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Leasing Terms Config Strip */}
          {paymentTab === 'leasing' && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="space-y-0.5">
                <p className="font-semibold text-amber-200">
                  Leasing samochodowy (wykup końcowy 20% · pełna gwarancja fabryczna 0 PLN)
                </p>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-300">
                  <span>Wpłata inicjalna:</span>
                  {([10, 15, 20, 30] as const).map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setLeasingInitialPct(pct)}
                      className={`px-2 py-0.5 rounded font-mono font-bold cursor-pointer ${
                        leasingInitialPct === pct
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-900 text-slate-300 border border-slate-700'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[11px] text-slate-300 mr-1">Okres:</span>
                {([24, 36, 48] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setLeasingTerm(m)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-mono font-bold cursor-pointer ${
                      leasingTerm === m
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-900 border border-slate-700 text-slate-300'
                    }`}
                  >
                    {m} mies.
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Installments Credit Readiness Preview */}
          {paymentTab === 'installments' && (
            <div className="rounded-xl border border-indigo-500/35 bg-indigo-500/10 px-3.5 py-2 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-indigo-200 flex items-center gap-1.5">
                  <Landmark className="w-4 h-4 shrink-0 text-indigo-400" />
                  Wniosek o raty mBank (decyzja 2–7 dni · wpłata 5–60% · okres 6–48 mies.)
                </span>
                <span className="text-[11px] text-slate-300">
                  Po decyzji wróć do tego salonu, aby ustalić warunki i odebrać auto
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
                <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 flex items-center gap-1.5">
                  <ShieldCheck
                    className={`w-3.5 h-3.5 shrink-0 ${
                      save.creditScore >= 520 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  />
                  <span className="truncate">
                    BIK: <strong className="font-mono tabular-nums">{save.creditScore}</strong>
                  </span>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 flex items-center gap-1.5">
                  <Briefcase
                    className={`w-3.5 h-3.5 shrink-0 ${
                      creditPreview.snapshot.hasLegalJob ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  />
                  <span className="truncate">
                    {creditPreview.snapshot.hasLegalJob ? 'Praca: Legalna' : 'Brak pracy'}
                  </span>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 flex items-center gap-1.5">
                  <CreditCard
                    className={`w-3.5 h-3.5 shrink-0 ${
                      !creditPreview.snapshot.hasOverdueOrCollection
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }`}
                  />
                  <span className="truncate">
                    {creditPreview.snapshot.hasOverdueOrCollection
                      ? 'Zaległości / długi'
                      : `Kredyty: ${creditPreview.snapshot.activeBankLoansCount}`}
                  </span>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 flex items-center gap-1.5">
                  <Scale
                    className={`w-3.5 h-3.5 shrink-0 ${
                      creditPreview.snapshot.legalStatus !== 'POSZUKIWANY' &&
                      creditPreview.snapshot.legalStatus !== 'SKAZANY' &&
                      !creditPreview.snapshot.bankAccountBlocked
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }`}
                  />
                  <span className="truncate">
                    {creditPreview.snapshot.bankAccountBlocked
                      ? 'Konto zablokowane'
                      : creditPreview.snapshot.legalStatus}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Global Warnings / Feedback */}
          {!isAdult && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              Masz {age} lat — możesz oglądać wszystkie zdjęcia i konfigurować auta, ale zakup i raty są dostępne od 18 roku życia.
            </div>
          )}
          {bankBlock.blocked && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Konto mBank jest zablokowane do {formatShortDatePL(bankBlock.untilDate || '')} ({bankBlock.reason}). Zakup w salonie wymaga aktywnego konta.
            </div>
          )}
          {!hasGarageSpace && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
              Twój garaż jest pełny ({ownedCount}/{garageCapacity}). Zwolnij miejsce, zmień nieruchomość na Domy.pl lub dokup slot na KupGaraż.pl przed odbiorem auta.
            </div>
          )}
          {feedback && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 ${
                feedback.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
              }`}
            >
              {feedback.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* ACTIVE FACTORY VEHICLE ORDERS FOR THIS BRAND */}
          {(() => {
            const brandOrders = getActivePendingVehicleOrders(save).filter(
              (o) => o.brand === dealership.brand || o.dealershipId === dealership.id
            );
            if (brandOrders.length === 0) return null;
            return (
              <div className="rounded-2xl border border-sky-500/40 bg-slate-900/95 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>Zamówienia fabryczne {dealership.brand} ({brandOrders.length})</span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Czas produkcji nowych aut: 1 tydzień – 6 miesięcy
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {brandOrders.map((ord) => {
                    const isReady = ord.status === 'ready_for_pickup';
                    const daysLeft = Math.max(0, diffDaysISO(save.currentDate, ord.deliveryDate));
                    const elapsed = Math.max(0, ord.leadTimeDays - daysLeft);
                    const pct = Math.min(100, Math.round((elapsed / Math.max(1, ord.leadTimeDays)) * 100));
                    return (
                      <div
                        key={ord.id}
                        className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 ${
                          isReady
                            ? 'border-emerald-400/60 bg-emerald-950/35'
                            : 'border-slate-800 bg-slate-950/80'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">
                              {ord.brand} {ord.modelName}
                            </p>
                            <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                              {isReady
                                ? 'Gotowy na placu salonu do odbioru!'
                                : `W produkcji · pozostało ${daysLeft} dni (odbiór: ${formatShortDatePL(ord.deliveryDate)})`}
                            </p>
                          </div>
                          <span className="font-mono text-xs font-bold text-emerald-300 tabular-nums shrink-0">
                            {formatPLN(ord.totalPricePln)}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full transition-all ${isReady ? 'bg-emerald-400' : 'bg-sky-500'}`}
                            style={{ width: `${isReady ? 100 : pct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          {isReady ? (
                            <button
                              type="button"
                              disabled={!hasGarageSpace}
                              onClick={() => handlePickupFactoryOrder(ord.id)}
                              className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                                hasGarageSpace
                                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {hasGarageSpace ? 'Odbierz auto teraz' : 'Brak miejsca w garażu'}
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">
                              Czas realizacji: {formatLeadTimeLabel(ord.leadTimeDays)}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCancelFactoryOrder(ord.id)}
                            className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 cursor-pointer shrink-0"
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

          {/* APPROVED / PENDING / REJECTED mBANK APPLICATIONS */}
          {!activeModel &&
            approvedApps.map((app) => {
              const draft = getDraftForApp(app.id);
              const apr = app.approvedApr ?? 10.4;
              const downPaymentTotal = Math.round((app.carPrice * draft.downPaymentPct) / 100);
              const financedPrincipal = Math.max(0, app.carPrice - downPaymentTotal);
              const dpCash =
                draft.downPaymentMethod === 'mixed_card_cash'
                  ? Math.round((downPaymentTotal * draft.downPaymentCashPct) / 100)
                  : 0;
              const dpBank = downPaymentTotal - dpCash;
              const hasEnoughDpBank = bankBal >= dpBank;
              const hasEnoughDpCash = cashBal >= dpCash;
              const monthlyRate = draft.termMonths
                ? calculateMonthlyInstallment(financedPrincipal, apr, draft.termMonths)
                : null;
              const totalRepayment =
                monthlyRate && draft.termMonths
                  ? Math.round(monthlyRate * draft.termMonths * 100) / 100
                  : null;
              const totalInterest =
                totalRepayment !== null
                  ? Math.max(0, Math.round((totalRepayment - financedPrincipal) * 100) / 100)
                  : null;

              const canFinalize =
                isAdult &&
                hasGarageSpace &&
                !bankBlock.blocked &&
                draft.termMonths !== null &&
                hasEnoughDpBank &&
                hasEnoughDpCash;

              return (
                <div
                  key={app.id}
                  className="rounded-2xl border-2 border-emerald-500/60 bg-gradient-to-b from-emerald-950/50 to-slate-900/95 p-4 space-y-4 shadow-lg"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Decyzja mBank: ZATWIERDZONO · RRSO {apr}%</span>
                      </div>
                      <h3 className="font-display text-base sm:text-lg font-bold text-white mt-0.5">
                        Ustal warunki rat i odbierz: {app.brand} {app.modelName}
                      </h3>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Cena pojazdu:{' '}
                        <strong className="font-mono tabular-nums text-white">
                          {formatPLN(app.carPrice)}
                        </strong>{' '}
                        · Złożono: {formatShortDatePL(app.submittedDate)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDismissOrCancelApp(app.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/80 hover:bg-slate-800 px-2.5 py-1.5 text-[11px] text-slate-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Rezygnuj
                    </button>
                  </div>

                  {/* Step A: Mandatory First Down Payment (5% - 60%) */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">
                        1. Obowiązkowa pierwsza wpłata ({LIVE_CAR_DOWN_PAYMENT_MIN_PCT}% – {LIVE_CAR_DOWN_PAYMENT_MAX_PCT}%)
                      </span>
                      <span className="font-mono tabular-nums text-sm font-bold text-emerald-400">
                        {draft.downPaymentPct}% ({formatPLN(downPaymentTotal)})
                      </span>
                    </div>

                    <input
                      type="range"
                      min={LIVE_CAR_DOWN_PAYMENT_MIN_PCT}
                      max={LIVE_CAR_DOWN_PAYMENT_MAX_PCT}
                      step={1}
                      value={draft.downPaymentPct}
                      onChange={(e) =>
                        updateDraftForApp(app.id, { downPaymentPct: Number(e.target.value) })
                      }
                      className="w-full accent-emerald-500 cursor-pointer h-2 bg-slate-800 rounded-lg"
                      aria-label="Pierwsza wpłata w procentach"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        {DOWN_PAYMENT_PRESETS.map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => updateDraftForApp(app.id, { downPaymentPct: pct })}
                            className={`px-2 py-1 rounded text-[11px] font-mono font-semibold cursor-pointer transition-colors ${
                              draft.downPaymentPct === pct
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>

                      <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() =>
                            updateDraftForApp(app.id, { downPaymentMethod: 'bank_full' })
                          }
                          className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                            draft.downPaymentMethod === 'bank_full'
                              ? 'bg-sky-600 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Przelew 100%
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraftForApp(app.id, { downPaymentMethod: 'mixed_card_cash' })
                          }
                          className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                            draft.downPaymentMethod === 'mixed_card_cash'
                              ? 'bg-amber-600 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Karta + Gotówka ≤25%
                        </button>
                      </div>
                    </div>

                    {draft.downPaymentMethod === 'mixed_card_cash' && (
                      <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-amber-200 font-mono tabular-nums">
                          <span>Gotówka w 1. wpłacie: {draft.downPaymentCashPct}% ({formatPLN(dpCash)})</span>
                          <span>Karta mBank: {formatPLN(dpBank)}</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={LIVE_CAR_MAX_CASH_PCT}
                          step={1}
                          value={draft.downPaymentCashPct}
                          onChange={(e) =>
                            updateDraftForApp(app.id, {
                              downPaymentCashPct: Number(e.target.value),
                            })
                          }
                          className="w-full accent-amber-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                        />
                      </div>
                    )}

                    {(!hasEnoughDpBank || !hasEnoughDpCash) && (
                      <div className="text-[11px] text-rose-300 font-medium">
                        {!hasEnoughDpBank && (
                          <div>
                            Brakuje na koncie mBank: potrzeba {formatPLN(dpBank)} (masz {formatPLN(bankBal)}).
                          </div>
                        )}
                        {!hasEnoughDpCash && (
                          <div>
                            Brakuje gotówki w portfelu: potrzeba {formatPLN(dpCash)} (masz {formatPLN(cashBal)}).
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Step B: Mandatory Repayment Period */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">
                        2. Obowiązkowy wybór okresu spłaty rat
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {draft.termMonths ? `Wybrano: ${draft.termMonths} mies.` : 'Wymagany wybór przed podpisaniem'}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {LIVE_CAR_LOAN_TERM_OPTIONS.map((months) => {
                        const previewRate = calculateMonthlyInstallment(
                          financedPrincipal,
                          apr,
                          months
                        );
                        const isSelected = draft.termMonths === months;
                        return (
                          <button
                            key={months}
                            type="button"
                            onClick={() => updateDraftForApp(app.id, { termMonths: months })}
                            className={`rounded-lg border px-2 py-2 text-center transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-emerald-400 bg-emerald-500/20 text-white'
                                : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <div className="font-mono tabular-nums text-xs font-bold">
                              {months} mies.
                            </div>
                            <div className="font-mono tabular-nums text-[10px] text-slate-400 mt-0.5 truncate">
                              {formatPLN(previewRate)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
                    <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-2.5">
                      <span className="text-[10px] text-slate-400 block font-sans">Pierwsza wpłata</span>
                      <strong className="text-white">{formatPLN(downPaymentTotal)}</strong>
                    </div>
                    <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-2.5">
                      <span className="text-[10px] text-slate-400 block font-sans">Kwota kredytu</span>
                      <strong className="text-sky-300">{formatPLN(financedPrincipal)}</strong>
                    </div>
                    <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-2.5">
                      <span className="text-[10px] text-slate-400 block font-sans">Miesięczna rata</span>
                      <strong className="text-emerald-400">
                        {monthlyRate ? formatPLN(monthlyRate) : 'Wybierz okres'}
                      </strong>
                    </div>
                    <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-2.5">
                      <span className="text-[10px] text-slate-400 block font-sans">
                        {totalInterest !== null ? `Odsetki (RRSO ${apr}%)` : `RRSO mBank`}
                      </span>
                      <strong className="text-slate-200">
                        {totalInterest !== null ? formatPLN(totalInterest) : `${apr}%`}
                      </strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canFinalize}
                    onClick={() => handleFinalizeApprovedLoan(app)}
                    className={`w-full rounded-xl py-3 px-4 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                      canFinalize
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer shadow-md'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <FileSignature className="w-4 h-4" />
                    <span>
                      {draft.termMonths === null
                        ? 'Wybierz okres spłaty (6–48 mies.), aby podpisać umowę'
                        : !hasGarageSpace
                          ? 'Brak wolnego miejsca w garażu'
                          : !hasEnoughDpBank || !hasEnoughDpCash
                            ? 'Niewystarczające środki na pierwszą wpłatę'
                            : `Podpisz umowę (${draft.downPaymentPct}% wpłaty · ${draft.termMonths} rat) i odbierz auto`}
                    </span>
                  </button>
                </div>
              );
            })}

          {!activeModel &&
            pendingApps.map((app) => {
              const daysLeft = Math.max(1, diffDaysISO(save.currentDate, app.decisionDate));
              return (
                <div
                  key={app.id}
                  className="rounded-xl border border-sky-500/40 bg-sky-950/30 p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                      <Clock className="w-4 h-4 shrink-0" />
                      <span>
                        Wniosek w mBanku: {app.brand} {app.modelName} ({formatPLN(app.carPrice)})
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      Trwa analiza zdolności kredytowej.{' '}
                      <strong className="text-white font-mono tabular-nums">
                        Pozostało: {daysLeft} {daysLeft === 1 ? 'dzień' : 'dni'}
                      </strong>{' '}
                      (decyzja: {formatShortDatePL(app.decisionDate)}).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDismissOrCancelApp(app.id)}
                    className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs text-slate-300 cursor-pointer shrink-0"
                  >
                    Anuluj wniosek
                  </button>
                </div>
              );
            })}

          {!activeModel &&
            rejectedApps.map((app) => (
              <div
                key={app.id}
                className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>
                        Odmowa mBank: {app.brand} {app.modelName} ({formatPLN(app.carPrice)})
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Decyzja z dnia {formatShortDatePL(app.decisionDateActual || app.decisionDate)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDismissOrCancelApp(app.id)}
                    className="rounded-lg border border-rose-500/40 bg-rose-500/15 hover:bg-rose-500/25 px-2.5 py-1 text-[11px] font-semibold text-rose-200 cursor-pointer shrink-0"
                  >
                    Zamknij decyzję
                  </button>
                </div>
                {app.decisionReasons && app.decisionReasons.length > 0 && (
                  <ul className="space-y-1 text-xs text-rose-200/90 list-disc pl-4">
                    {app.decisionReasons.map((reason, idx) => (
                      <li key={idx}>{reason}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}

          {/* STAGE A: MODEL CATALOG WITH LIVE STUDIO PHOTOS */}
          {!activeModel || !configured || !activeDraft ? (
            <div className="space-y-4">
              {/* Filter & Search Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                {brandSeriesOptions.length > 1 ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSeriesFilter('ALL')}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        seriesFilter === 'ALL'
                          ? 'bg-slate-100 text-slate-950'
                          : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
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
                          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            seriesFilter === series
                              ? 'bg-slate-100 text-slate-950'
                              : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {series} ({sCount})
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">
                    Kliknij dowolny pojazd, aby obejrzeć wszystkie zdjęcia (przód, bok, tył, wnętrze) i pełne warunki płatności.
                  </span>
                )}

                <div className="relative w-full sm:w-60 shrink-0">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Szukaj w gamie ${dealership.brand}...`}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-slate-600"
                  />
                </div>
              </div>

              {/* Showroom Models Grid with Car2DThumbnail Studio Photos */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredBrandModels.map((model) => {
                  const savedDraft = save.savedModelConfigs?.[model.id];
                  const stockInfo = getDealershipStockStatus(model, save, dealership.id);
                  const previewDraft =
                    savedDraft ??
                    (stockInfo.inStockUnits[0]?.draft ?? getDefaultDraftForModel(model));
                  const previewRes = calculateModelConfiguration(model, previewDraft);
                  const price = previewRes.totalPrice;
                  const matchingFloorUnit =
                    stockInfo.inStockUnits.find((u) =>
                      doesDraftMatchInStockUnit(model, previewDraft, u)
                    ) ?? null;
                  const effectiveImmediateUnit =
                    matchingFloorUnit ?? (stockInfo.inStockUnits[0] ?? null);
                  const isAvailableOnSpot = Boolean(effectiveImmediateUnit);
                  const cardLeadDays = calculateFactoryOrderLeadTimeDays(model, previewDraft);
                  const cardLeadLabel = formatLeadTimeLabel(cardLeadDays);
                  const cardPhys = resolveVehiclePhysicsSpec({ model, config: previewRes.config });
                  const estAccel = estimateZeroToHundred(
                    previewRes.totalHp,
                    model.bodyType,
                    model.drive,
                    { model, config: previewRes.config }
                  );
                  const estAc = calculateMonthlyAcPremium(
                    price,
                    Number(save.currentDate.slice(0, 4)) || 2026,
                    model.segment === 'Supersamochód' || model.segment === 'Coupé'
                  );

                  const cashPart =
                    paymentTab === 'mixed_card_cash' ? Math.round((price * mixedCashPct) / 100) : 0;
                  const bankPart = price - cashPart;
                  const hasBankForDirect = bankBal >= bankPart;
                  const hasCashForDirect = cashBal >= cashPart;
                  const canBuyDirect =
                    isAdult &&
                    (!isAvailableOnSpot || hasGarageSpace) &&
                    !bankBlock.blocked &&
                    hasBankForDirect &&
                    hasCashForDirect;

                  const salonDownPayment = Math.round(price * 0.2);
                  const salonFinanced = Math.max(0, price - salonDownPayment);
                  const salonEstRate = calculateMonthlyInstallment(
                    salonFinanced,
                    10.9,
                    salonLoanTerm
                  );
                  const canSalonFinance =
                    isAdult &&
                    (!isAvailableOnSpot || hasGarageSpace) &&
                    !bankBlock.blocked &&
                    bankBal >= salonDownPayment &&
                    save.creditScore >= minSalonBik &&
                    salonFinanced <= loanCapacity.remainingCapacity;

                  const existingModelApp = dealershipApps.find(
                    (a) =>
                      a.modelId === model.id &&
                      (a.status === 'pending' || a.status === 'approved')
                  );
                  const sampleEstRate = calculateMonthlyInstallment(
                    Math.round(price * 0.8),
                    creditPreview.apr,
                    48
                  );
                  const canApplyLoan = isAdult && !existingModelApp;

                  return (
                    <div
                      key={model.id}
                      className="group rounded-2xl border border-slate-800 bg-slate-900/90 overflow-hidden flex flex-col justify-between hover:border-slate-600 transition-colors"
                    >
                      {/* Pure White Studio Photo Stage (click opens full photo gallery & configurator) */}
                      <button
                        type="button"
                        onClick={() => {
                          setActiveConfigModelId(model.id);
                          setFeedback(null);
                        }}
                        className="relative w-full h-44 bg-white border-b border-slate-800 flex items-center justify-center p-2.5 cursor-pointer overflow-hidden"
                      >
                        <Car2DThumbnail
                          config={previewRes.config}
                          className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-slate-950/85 px-2 py-0.5 text-[10px] font-semibold text-white">
                          <Camera className="w-3 h-3 text-sky-400" />
                          Wszystkie zdjęcia
                        </span>
                      </button>

                      <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                              {model.segment} · {model.seriesLabel}
                            </span>
                            <div className="flex items-center gap-1">
                              {(model.fuelType === 'Elektryczny' || previewRes.config.fuelType === 'Elektryczny') && (
                                <span className="rounded bg-emerald-500/20 border border-emerald-500/40 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                                  ⚡ Elektryczny
                                </span>
                              )}
                              {model.isPassengerVariant && (
                                <span className="rounded bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                                  Wersja osobowa
                                </span>
                              )}
                            </div>
                          </div>
                          <h3 className="font-display font-bold text-base text-white mt-0.5">
                            {model.brand} {model.model}
                          </h3>

                          {/* Availability status: In Stock vs Factory Lead Time */}
                          <p
                            className={`mt-1 text-[11px] font-semibold flex items-center gap-1.5 ${
                              isAvailableOnSpot ? 'text-emerald-400' : 'text-amber-300'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                isAvailableOnSpot ? 'bg-emerald-400' : 'bg-amber-400'
                              }`}
                            />
                            {isAvailableOnSpot
                              ? `Dostępny od ręki na placu (${stockInfo.inStockUnits.length} szt.)`
                              : `Na zamówienie z fabryki · ${cardLeadLabel}`}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center gap-1 text-[10px] text-slate-300 font-mono tabular-nums">
                            <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5">
                              <Gauge className="w-3 h-3 text-sky-400" />
                              {previewRes.totalHp} KM · {cardPhys.torqueNm} Nm
                            </span>
                            <span className="rounded bg-slate-800 px-1.5 py-0.5">0–100: {estAccel}</span>
                            <span className="rounded bg-slate-800 px-1.5 py-0.5">Vmax {cardPhys.computedTopSpeedKmh}</span>
                            <span className="rounded bg-slate-800 px-1.5 py-0.5">{model.drive}</span>
                            <span className="rounded bg-slate-800 px-1.5 py-0.5">{model.powertrain}</span>
                          </div>

                          {model.isDeliveryVan && typeof previewRes.config.cargoVolumeM3 === 'number' && (
                            <p className="mt-1.5 text-[10px] font-mono text-sky-300 tabular-nums">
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

                          <p className="mt-2 text-[10px] text-slate-400 font-mono tabular-nums">
                            Utrzymanie ~{formatPLN(previewRes.monthlyUpkeep)} + AC {formatPLN(estAc)} / mies.
                          </p>

                          {/* Payment Terms Breakdown by active tab */}
                          {paymentTab === 'mixed_card_cash' && (
                            <div className="mt-2 rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-1.5 text-[11px] font-mono tabular-nums space-y-0.5">
                              <div className="flex justify-between">
                                <span className="text-slate-400">Karta/Przelew ({100 - mixedCashPct}%):</span>
                                <span className={hasBankForDirect ? 'text-sky-300' : 'text-rose-400'}>
                                  {formatPLN(bankPart)}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-400">Gotówka ({mixedCashPct}%):</span>
                                <span className={hasCashForDirect ? 'text-amber-300' : 'text-rose-400'}>
                                  {formatPLN(cashPart)}
                                </span>
                              </div>
                            </div>
                          )}

                          {paymentTab === 'salon_finance' && (
                            <div className="mt-2 rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-1.5 text-[11px] space-y-0.5">
                              <div className="flex justify-between font-mono tabular-nums">
                                <span className="text-slate-400 font-sans">Wpłata 20%:</span>
                                <span className={bankBal >= salonDownPayment ? 'text-emerald-300' : 'text-rose-400'}>
                                  {formatPLN(salonDownPayment)}
                                </span>
                              </div>
                              <div className="flex justify-between font-mono tabular-nums">
                                <span className="text-slate-400 font-sans">Rata ({salonLoanTerm}m, RRSO 10,9%):</span>
                                <span className="text-white font-semibold">{formatPLN(salonEstRate)}/m</span>
                              </div>
                            </div>
                          )}

                          {paymentTab === 'leasing' && (() => {
                            const lQuote = calculateLeasingQuote(price, leasingInitialPct, leasingTerm, 20);
                            return (
                              <div className="mt-2 rounded-lg bg-slate-950/80 border border-amber-500/30 px-2.5 py-1.5 text-[11px] space-y-0.5">
                                <div className="flex justify-between font-mono tabular-nums">
                                  <span className="text-slate-400 font-sans">Czynsz inicjalny ({leasingInitialPct}%):</span>
                                  <span className={bankBal >= lQuote.initialFeePln ? 'text-amber-300' : 'text-rose-400'}>
                                    {formatPLN(lQuote.initialFeePln)}
                                  </span>
                                </div>
                                <div className="flex justify-between font-mono tabular-nums">
                                  <span className="text-slate-400 font-sans">Rata ({leasingTerm}m · wykup {formatPLN(lQuote.buyoutPln)}):</span>
                                  <span className="text-white font-semibold">{formatPLN(lQuote.monthlyLeasePln)}/m</span>
                                </div>
                              </div>
                            );
                          })()}

                          {paymentTab === 'installments' && (
                            <div className="mt-2 rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-1.5 text-[11px] space-y-0.5">
                              <div className="flex justify-between font-mono tabular-nums">
                                <span className="text-slate-400 font-sans">Rata od (48m, 20% wpłaty):</span>
                                <span className="text-indigo-300 font-semibold">
                                  ~{formatPLN(sampleEstRate)}/m
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400">
                                Wpłata własna 5–60% · okres 6–48 mies. po decyzji mBank.
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="pt-2.5 border-t border-slate-800 space-y-2">
                          <div className="flex items-baseline justify-between gap-2">
                            <div>
                              <span className="text-[10px] text-slate-400 block">
                                {isAvailableOnSpot
                                  ? 'Cena egzemplarza od ręki'
                                  : savedDraft && price !== model.basePrice
                                    ? 'Cena skonfigurowana'
                                    : 'Cena bazowa do produkcji'}
                              </span>
                              <span className="font-mono text-sm font-bold tabular-nums text-white">
                                {isAvailableOnSpot || (savedDraft && price !== model.basePrice)
                                  ? formatPLN(price)
                                  : formatShowroomModelBasePrice(model, formatPLN, false)}
                              </span>
                            </div>

                            {paymentTab === 'installments' ? (
                              <button
                                type="button"
                                disabled={!canApplyLoan}
                                onClick={() => handleSubmitLoanApp(model, previewDraft)}
                                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                  canApplyLoan
                                    ? 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer'
                                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                {!isAdult
                                  ? 'Od 18 lat'
                                  : existingModelApp?.status === 'approved'
                                    ? 'Gotowe ↑'
                                    : existingModelApp?.status === 'pending'
                                      ? 'W mBanku...'
                                      : 'Złóż wniosek'}
                              </button>
                            ) : paymentTab === 'leasing' ? (() => {
                              const lQuote = calculateLeasingQuote(price, leasingInitialPct, leasingTerm, 20);
                              const canLease =
                                isAdult &&
                                (!isAvailableOnSpot || hasGarageSpace) &&
                                !bankBlock.blocked &&
                                bankBal >= lQuote.initialFeePln;
                              return (
                                <button
                                  type="button"
                                  disabled={!canLease}
                                  onClick={() =>
                                    handleStartLeasing(
                                      model,
                                      effectiveImmediateUnit ? effectiveImmediateUnit.draft : previewDraft,
                                      isAvailableOnSpot
                                    )
                                  }
                                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                    canLease
                                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                  }`}
                                >
                                  {!isAdult
                                    ? 'Od 18 lat'
                                    : isAvailableOnSpot && !hasGarageSpace
                                      ? 'Brak miejsc'
                                      : isAvailableOnSpot
                                        ? 'Leasing od ręki'
                                        : 'Zamów w leasingu'}
                                </button>
                              );
                            })() : paymentTab === 'salon_finance' ? (
                              <button
                                type="button"
                                disabled={!canSalonFinance}
                                onClick={() =>
                                  handleInstantSalonFinance(
                                    model,
                                    effectiveImmediateUnit ? effectiveImmediateUnit.draft : previewDraft,
                                    isAvailableOnSpot
                                  )
                                }
                                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                  canSalonFinance
                                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                {!isAdult
                                  ? 'Od 18 lat'
                                  : save.creditScore < minSalonBik
                                    ? `BIK ${minSalonBik}+`
                                    : salonFinanced > loanCapacity.remainingCapacity
                                      ? 'Brak zdoln.'
                                      : isAvailableOnSpot
                                        ? 'Raty od ręki'
                                        : 'Zamów na raty'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={!canBuyDirect}
                                onClick={() =>
                                  handleDirectBuy(
                                    model,
                                    effectiveImmediateUnit ? effectiveImmediateUnit.draft : previewDraft,
                                    isAvailableOnSpot
                                  )
                                }
                                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                  canBuyDirect
                                    ? isAvailableOnSpot
                                      ? paymentTab === 'mixed_card_cash'
                                        ? 'bg-amber-600 hover:bg-amber-500 text-white cursor-pointer'
                                        : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                                      : 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                {!isAdult
                                  ? 'Od 18 lat'
                                  : bankBlock.blocked
                                    ? 'Zablok.'
                                    : isAvailableOnSpot && !hasGarageSpace
                                      ? 'Brak miejsc'
                                      : isAvailableOnSpot
                                        ? 'Kup od ręki'
                                        : 'Zamów z fabryki'}
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setActiveConfigModelId(model.id);
                              setFeedback(null);
                            }}
                            className="w-full rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors cursor-pointer"
                          >
                            {isAvailableOnSpot
                              ? 'Plac salonu / Konfigurator'
                              : 'Konfigurator i czas produkcji'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* STAGE B: FULL PHOTO GALLERY, CONFIGURATOR & COMPLETE PAYMENT TERMS (PARITY WITH GARAŻ I SALONY) */
            (() => {
              const activeStockInfo = getDealershipStockStatus(activeModel, save, dealership.id);
              const activeMatchingUnit =
                activeStockInfo.inStockUnits.find((u) =>
                  doesDraftMatchInStockUnit(activeModel, activeDraft, u)
                ) ?? null;
              const isImmediateMatch = Boolean(activeMatchingUnit);
              const activeLeadDays = calculateFactoryOrderLeadTimeDays(activeModel, activeDraft);
              const activeLeadLabel = formatLeadTimeLabel(activeLeadDays);

              const price = configured.totalPrice;
              const estAc = calculateMonthlyAcPremium(
                price,
                Number(save.currentDate.slice(0, 4)) || 2026,
                activeModel.segment === 'Supersamochód' || activeModel.segment === 'Coupé'
              );
              const cashPart =
                paymentTab === 'mixed_card_cash' ? Math.round((price * mixedCashPct) / 100) : 0;
              const bankPart = price - cashPart;
              const hasBankForDirect = bankBal >= bankPart;
              const hasCashForDirect = cashBal >= cashPart;
              const canBuyDirect =
                isAdult &&
                (!isImmediateMatch || hasGarageSpace) &&
                !bankBlock.blocked &&
                hasBankForDirect &&
                hasCashForDirect;

              const salonDownPayment = Math.round(price * 0.2);
              const salonFinanced = Math.max(0, price - salonDownPayment);
              const salonInstallment = calculateMonthlyInstallment(
                salonFinanced,
                10.9,
                salonLoanTerm
              );
              const canSalonFinance =
                isAdult &&
                (!isImmediateMatch || hasGarageSpace) &&
                !bankBlock.blocked &&
                bankBal >= salonDownPayment &&
                save.creditScore >= minSalonBik &&
                salonFinanced <= loanCapacity.remainingCapacity;

              const existingModelApp = dealershipApps.find(
                (a) =>
                  a.modelId === activeModel.id &&
                  (a.status === 'pending' || a.status === 'approved')
              );
              const mbankEstRate = calculateMonthlyInstallment(
                Math.round(price * 0.8),
                creditPreview.apr,
                48
              );
              const canApplyLoan = isAdult && !existingModelApp;

              return (
                <div className="space-y-4">
                  {/* Top Bar */}
                  <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => setActiveConfigModelId(null)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 cursor-pointer shrink-0"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Katalog {activeModel.brand}
                      </button>
                      <div className="min-w-0">
                        <h3 className="font-display text-base sm:text-lg font-bold text-white truncate">
                          {activeModel.brand} {activeModel.model}
                        </h3>
                        <p className="text-[11px] font-mono text-slate-400 truncate tabular-nums">
                          {activeModel.seriesLabel} · {activeModel.powertrain} · {configured.totalHp} KM{configuredPhysics ? ` · ${configuredPhysics.torqueNm} Nm · ${configuredPhysics.massKg} kg · Vmax ${configuredPhysics.computedTopSpeedKmh} km/h` : ''} · 0–100: {configuredZeroToHundred} · {activeModel.drive}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="text-[10px] uppercase tracking-wide text-slate-400">
                          Cena skonfigurowana
                        </p>
                        <p className="font-mono text-base sm:text-lg font-bold text-emerald-400 tabular-nums">
                          {formatPLN(price)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleResetModelConfig(activeModel)}
                        title="Przywróć ustawienia fabryczne"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-300 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setImportModalOpen(true)}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 hover:bg-sky-500/25 px-2.5 py-1.5 text-xs font-semibold text-sky-300 cursor-pointer"
                        title="Importuj planszę perspektyw z AI"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Importuj planszę (AI)
                      </button>
                    </div>
                  </div>

                  {/* 2-Column Photo Viewer + Configurator & Payment Terms */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                    {/* Left Column: Full Car2DViewer (ALL photos: internet gallery + front/side/rear/interior) */}
                    <div className="xl:col-span-7 space-y-4">
                      <Car2DViewer
                        config={configured.config}
                        scenery="showroom"
                        year={Number(save.currentDate.slice(0, 4)) || 2026}
                        plateNumber="SALON PL"
                        onCapturePhoto={(dataUrl, title) => handleCapturePhoto(title, dataUrl)}
                      />

                      <EngineSoundPreviewBar
                        car={{
                          id: `preview_salon_${activeModel.id}`,
                          source: 'showroom',
                          year: Number(save.currentDate.slice(0, 4)) || 2026,
                          mileageKm: 0,
                          purchasePrice: configured.totalPrice,
                          currentValue: configured.totalPrice,
                          monthlyUpkeep: configured.monthlyUpkeep,
                          acquiredDate: save.currentDate,
                          techPct: 100,
                          scenery: 'showroom',
                          plateNumber: 'SALON PL',
                          config: configured.config,
                        }}
                        venue="showroom"
                      />

                      <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {activeModel.description}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2.5 border-t border-slate-800">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="h-9 w-9 rounded-lg border border-slate-700 shrink-0"
                              style={{
                                backgroundColor:
                                  typeof configured.config.colorHue === 'number'
                                    ? `hsl(${configured.config.colorHue}, 70%, 42%)`
                                    : configured.config.paintHex,
                              }}
                            />
                            <div className="min-w-0">
                              <p className="text-[10px] uppercase tracking-wide text-slate-400">Lakier</p>
                              <p className="text-xs font-semibold text-slate-100 truncate">
                                {configured.config.paintName}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 min-w-0">
                            <Wheel2DPreview
                              sizeInch={configured.config.wheelSizeInch ?? 19}
                              wheelStyle={configured.config.wheelStyle}
                              wheelHex={configured.config.wheelHex}
                              caliperHex={configured.config.caliperHex}
                              sizePx={38}
                            />
                            <div className="min-w-0">
                              <p className="text-[10px] uppercase tracking-wide text-slate-400">Felgi</p>
                              <p className="text-xs font-semibold text-slate-100 truncate">
                                {configured.config.wheelSizeInch}" · {configured.config.wheelFinishName}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="h-9 w-9 rounded-lg border border-slate-700 shrink-0"
                              style={{ backgroundColor: configured.config.interiorHex }}
                            />
                            <div className="min-w-0">
                              <p className="text-[10px] uppercase tracking-wide text-slate-400">Tapicerka</p>
                              <p className="text-xs font-semibold text-slate-100 truncate">
                                {configured.config.interiorName}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2.5 min-w-0 sm:col-span-3 pt-2 border-t border-slate-800/80">
                            <span
                              className="h-7 w-7 rounded-md border shrink-0 shadow-inner"
                              style={getUnderDashBackdropCss(configured.config.underDashBackdropId)}
                            />
                            <div className="min-w-0">
                              <p className="text-[10px] uppercase tracking-wide text-slate-400">
                                Tło pod deską i kierownicą (kokpit)
                              </p>
                              <p className="text-xs font-semibold text-slate-100 truncate">
                                {getUnderDashBackdropById(configured.config.underDashBackdropId).name}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <VehicleSpecsSummaryCard
                        brand={activeModel.brand}
                        modelName={activeModel.model}
                        year={Number(save.currentDate.slice(0, 4)) || 2026}
                        pricePln={price}
                        mileageKm={0}
                        isNewShowroom
                        fuelType={configured.config.fuelType ?? activeModel.fuelType ?? activeModel.powertrain}
                        cargoVariant={configured.config.cargoVariant}
                        isDeliveryVan={configured.config.isDeliveryVan}
                        isPassengerVariant={configured.config.isPassengerVariant}
                        cargoLengthM={configured.config.cargoLengthM}
                        cargoWidthM={configured.config.cargoWidthM}
                        cargoHeightM={configured.config.cargoHeightM}
                        cargoVolumeM3={configured.config.cargoVolumeM3}
                        cargoSpecsApproximate={configured.config.cargoSpecsApproximate}
                        cargoCatalogVolumeNote={configured.config.cargoCatalogVolumeNote}
                        gvwKg={configured.config.gvwKg}
                        payloadKg={configured.config.payloadKg}
                        theme="dark"
                      />
                    </div>

                    {/* Right Column: Configurator + Full Checkout & Payment Terms */}
                    <div className="xl:col-span-5 space-y-5 rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5">
                      {/* In-Stock Floor Units vs Factory Lead Time Box */}
                      <div
                        className={`rounded-xl border p-3 space-y-2 ${
                          isImmediateMatch
                            ? 'border-emerald-500/45 bg-emerald-950/30'
                            : 'border-amber-500/45 bg-amber-950/25'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p
                              className={`text-xs font-bold ${
                                isImmediateMatch ? 'text-emerald-300' : 'text-amber-300'
                              }`}
                            >
                              {isImmediateMatch
                                ? '✓ Egzemplarz gotowy na placu — odbiór OD RĘKI'
                                : activeStockInfo.hasInStockUnits
                                  ? `Konfiguracja własna · Zamówienie z fabryki (${activeLeadLabel})`
                                  : `Brak egzemplarza od ręki · Zamówienie (${activeLeadLabel})`}
                            </p>
                            <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                              {isImmediateMatch
                                ? 'Wybrana specyfikacja stoi już na placu salonu — po zakupie wyjeżdżasz natychmiast.'
                                : activeStockInfo.hasInStockUnits
                                  ? 'Możesz też wybrać poniżej gotowe auto z placu salonu, aby odebrać je bez czekania.'
                                  : 'Ten model produkowany jest na indywidualne zamówienie (czas oczekiwania: 1 tydzień – 6 miesięcy).'}
                            </p>
                          </div>
                        </div>
                        {activeStockInfo.inStockUnits.length > 0 && (
                          <div className="space-y-1.5 pt-1">
                            {activeStockInfo.inStockUnits.map((unit) => {
                              const selected = activeMatchingUnit?.unitId === unit.unitId;
                              return (
                                <button
                                  key={unit.unitId}
                                  type="button"
                                  onClick={() => updateModelDraft(activeModel, unit.draft)}
                                  className={`w-full rounded-lg border px-2.5 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                    selected
                                      ? 'border-emerald-400 bg-emerald-500/20 text-white'
                                      : 'border-slate-700 bg-slate-950/75 hover:border-emerald-500/50 text-slate-200'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <p className="text-[11px] font-semibold truncate">{unit.label}</p>
                                    <p className="text-[10px] text-emerald-300">
                                      {selected ? 'Wybrano — odbiór od ręki' : 'Kliknij, aby wybrać auto od ręki'}
                                    </p>
                                  </div>
                                  <span className="font-mono text-xs font-bold text-emerald-300 tabular-nums shrink-0">
                                    {formatPLN(unit.totalPricePln)}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {activeModel.cargoBodyVariants && activeModel.cargoBodyVariants.length > 0 && (
                        <div className="space-y-2.5 border-b border-slate-800 pb-4">
                          <div className="flex items-baseline justify-between gap-2">
                            <h4 className="text-xs font-semibold uppercase tracking-wide text-sky-300">
                              0. Wersja nadwozia i przestrzeni ładunkowej
                            </h4>
                            <span className="font-mono text-xs font-semibold text-slate-300 tabular-nums">
                              {configured.config.cargoVariant || 'Standard'}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 gap-1.5">
                            {activeModel.cargoBodyVariants.map((variant, vIdx) => {
                              const active = (activeDraft.cargoVariantIndex ?? 0) === vIdx;
                              return (
                                <button
                                  key={variant.id}
                                  type="button"
                                  onClick={() => updateModelDraft(activeModel, { cargoVariantIndex: vIdx })}
                                  className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                                    active
                                      ? 'border-sky-400 bg-sky-500/15 text-white'
                                      : 'border-slate-800 bg-slate-950/70 text-slate-200 hover:border-slate-700'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <p className="text-xs font-semibold truncate">{variant.label}</p>
                                    <p className="text-[10px] font-mono text-slate-400 tabular-nums">
                                      {typeof variant.cargoLengthM === 'number' &&
                                      typeof variant.cargoWidthM === 'number' &&
                                      typeof variant.cargoHeightM === 'number'
                                        ? `${variant.approximate ? 'ok. ' : ''}${variant.cargoLengthM.toFixed(2).replace('.', ',')} × ${variant.cargoWidthM.toFixed(2).replace('.', ',')} × ${variant.cargoHeightM.toFixed(2).replace('.', ',')} m`
                                        : 'Wymiary orientacyjne (brak dokładnych D × S × W)'}
                                    </p>
                                  </div>
                                  <span className="font-mono text-xs font-semibold text-emerald-300 tabular-nums shrink-0">
                                    {variant.priceDelta > 0 ? `+${formatPLN(variant.priceDelta)}` : 'w cenie'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* 1. LAKIER NADWOZIA */}
                      <div className="space-y-2.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-300">
                            1. Lakier nadwozia
                          </h4>
                          <span className="font-mono text-xs font-semibold text-slate-300 tabular-nums">
                            {configured.breakdown.paintPrice > 0
                              ? `+${formatPLN(configured.breakdown.paintPrice)}`
                              : '0 zł'}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 gap-1.5">
                          {activeCatalog.paints.map((p) => {
                            const active = activeDraft.paintId === p.id;
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() =>
                                  updateModelDraft(activeModel, {
                                    paintId: p.id,
                                    customPaintHue: p.allowCustomHue
                                      ? activeDraft.customPaintHue ?? 210
                                      : undefined,
                                  })
                                }
                                className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                                  active
                                    ? 'border-sky-400 bg-sky-500/15 text-white'
                                    : 'border-slate-800 bg-slate-950/70 text-slate-200 hover:border-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className="h-5 w-5 rounded-full border border-slate-600 shrink-0 flex items-center justify-center"
                                    style={{ backgroundColor: p.hex }}
                                  >
                                    {active && (
                                      <Check
                                        className={`w-3 h-3 ${
                                          ['#f4f5f7', '#f5f6f8', '#f8fafc', '#eef0f3'].includes(
                                            p.hex.toLowerCase()
                                          )
                                            ? 'text-slate-900'
                                            : 'text-white'
                                        }`}
                                      />
                                    )}
                                  </span>
                                  <span className="text-xs font-medium truncate">{p.name}</span>
                                </div>
                                <span className="font-mono text-xs font-semibold text-slate-300 tabular-nums shrink-0">
                                  {p.price > 0 ? `+${formatPLN(p.price)}` : '0 zł'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        {activeCatalog.paints.find((p) => p.id === activeDraft.paintId)
                          ?.allowCustomHue && (
                          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-slate-300 flex items-center gap-1.5">
                                <Palette className="w-3.5 h-3.5 text-amber-400" />
                                Indywidualny odcień ({activeDraft.customPaintHue ?? 210}°)
                              </span>
                              <span
                                className="h-4 w-8 rounded border border-slate-700"
                                style={{
                                  backgroundColor: `hsl(${activeDraft.customPaintHue ?? 210}, 70%, 42%)`,
                                }}
                              />
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={360}
                              value={activeDraft.customPaintHue ?? 210}
                              onChange={(e) =>
                                updateModelDraft(activeModel, {
                                  customPaintHue: Number(e.target.value),
                                })
                              }
                              className="w-full accent-sky-400 cursor-pointer h-2"
                            />
                          </div>
                        )}
                      </div>

                      {/* 2. FELGI ALUMINIOWE */}
                      <div className="space-y-3 border-t border-slate-800 pt-4">
                        <div className="flex items-baseline justify-between gap-2">
                          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-300">
                            2. Felgi i zaciski
                          </h4>
                          <span className="font-mono text-xs font-semibold text-slate-300 tabular-nums">
                            {configured.breakdown.wheelSizePrice +
                              configured.breakdown.wheelPatternPrice +
                              configured.breakdown.wheelFinishPrice >
                            0
                              ? `+${formatPLN(
                                  configured.breakdown.wheelSizePrice +
                                    configured.breakdown.wheelPatternPrice +
                                    configured.breakdown.wheelFinishPrice
                                )}`
                              : '0 zł'}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {allowedWheelSizes.map((ws) => {
                            const active = activeDraft.wheelSizeInch === ws.sizeInch;
                            return (
                              <button
                                key={ws.sizeInch}
                                type="button"
                                onClick={() =>
                                  updateModelDraft(activeModel, { wheelSizeInch: ws.sizeInch })
                                }
                                className={`rounded-lg border px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                                  active
                                    ? 'border-sky-400 bg-sky-500/20 text-white'
                                    : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700'
                                }`}
                              >
                                <p className="text-xs font-semibold">{ws.label}</p>
                                <p className="font-mono text-[10px] text-slate-400 tabular-nums">
                                  {ws.price > 0 ? `+${formatPLN(ws.price)}` : '0 zł'}
                                </p>
                              </button>
                            );
                          })}
                        </div>

                        {allowedWheelPatterns.length > 0 && (
                          <div className="grid grid-cols-1 gap-1.5">
                            {allowedWheelPatterns.map((wp) => {
                              const active = activeDraft.wheelPatternId === wp.id;
                              return (
                                <button
                                  key={wp.id}
                                  type="button"
                                  onClick={() =>
                                    updateModelDraft(activeModel, { wheelPatternId: wp.id })
                                  }
                                  className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-1.5 text-left transition-colors cursor-pointer ${
                                    active
                                      ? 'border-sky-400 bg-sky-500/15 text-white'
                                      : 'border-slate-800 bg-slate-950/70 text-slate-200 hover:border-slate-700'
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <Wheel2DPreview
                                      sizeInch={activeDraft.wheelSizeInch}
                                      wheelStyle={wp.spokeStyle}
                                      wheelHex={configured.config.wheelHex}
                                      caliperHex={configured.config.caliperHex}
                                      sizePx={30}
                                    />
                                    <span className="text-xs font-medium truncate">{wp.name}</span>
                                  </div>
                                  <span className="font-mono text-xs text-slate-300 tabular-nums shrink-0">
                                    {wp.price > 0 ? `+${formatPLN(wp.price)}` : 'w cenie'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {allowedWheelFinishes.length > 0 && (
                          <div className="grid grid-cols-1 gap-1.5">
                            {allowedWheelFinishes.map((wf) => {
                              const active = activeDraft.wheelFinishId === wf.id;
                              return (
                                <button
                                  key={wf.id}
                                  type="button"
                                  onClick={() =>
                                    updateModelDraft(activeModel, {
                                      wheelFinishId: wf.id,
                                      customWheelHex: undefined,
                                    })
                                  }
                                  className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-1.5 text-left transition-colors cursor-pointer ${
                                    active
                                      ? 'border-sky-400 bg-sky-500/15 text-white'
                                      : 'border-slate-800 bg-slate-950/70 text-slate-200 hover:border-slate-700'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span
                                      className="h-4 w-4 rounded-full border border-slate-600 shrink-0"
                                      style={{ backgroundColor: wf.hex }}
                                    />
                                    <span className="text-xs font-medium truncate">{wf.name}</span>
                                  </div>
                                  <span className="font-mono text-xs text-slate-300 tabular-nums shrink-0">
                                    {wf.price > 0 ? `+${formatPLN(wf.price)}` : '0 zł'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-2.5">
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-medium text-slate-300">Kolor felg:</p>
                            <div className="flex flex-wrap gap-1.5">
                              {CUSTOM_WHEEL_COLOR_SWATCHES.map((sw) => {
                                const picked =
                                  (activeDraft.customWheelHex || configured.config.wheelHex).toLowerCase() ===
                                  sw.hex.toLowerCase();
                                return (
                                  <button
                                    key={sw.hex}
                                    type="button"
                                    title={sw.name}
                                    onClick={() =>
                                      updateModelDraft(activeModel, { customWheelHex: sw.hex })
                                    }
                                    className={`h-6 w-6 rounded-full border-2 cursor-pointer transition-transform ${
                                      picked ? 'border-white scale-110' : 'border-slate-700'
                                    }`}
                                    style={{ backgroundColor: sw.hex }}
                                  />
                                );
                              })}
                            </div>
                          </div>
                          <div className="space-y-1.5 pt-2 border-t border-slate-800">
                            <p className="text-[11px] font-medium text-slate-300">Kolor zacisków:</p>
                            <div className="flex flex-wrap gap-1.5">
                              {CUSTOM_CALIPER_SWATCHES.map((sw) => {
                                const picked =
                                  (activeDraft.customCaliperHex || configured.config.caliperHex).toLowerCase() ===
                                  sw.hex.toLowerCase();
                                return (
                                  <button
                                    key={sw.hex}
                                    type="button"
                                    title={sw.name}
                                    onClick={() =>
                                      updateModelDraft(activeModel, { customCaliperHex: sw.hex })
                                    }
                                    className={`h-6 w-6 rounded-full border-2 cursor-pointer transition-transform ${
                                      picked ? 'border-white scale-110' : 'border-slate-700'
                                    }`}
                                    style={{ backgroundColor: sw.hex }}
                                  />
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 3. WNĘTRZE I TAPICERKA */}
                      <div className="space-y-2.5 border-t border-slate-800 pt-4">
                        <div className="flex items-baseline justify-between gap-2">
                          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-300">
                            3. Wnętrze i tapicerka
                          </h4>
                          <span className="font-mono text-xs font-semibold text-slate-300 tabular-nums">
                            {configured.breakdown.upholsteryPrice > 0
                              ? `+${formatPLN(configured.breakdown.upholsteryPrice)}`
                              : '0 zł'}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 gap-1.5">
                          {allowedUpholsteries.map((u) => {
                            const active = activeDraft.upholsteryId === u.id;
                            return (
                              <button
                                key={u.id}
                                type="button"
                                onClick={() =>
                                  updateModelDraft(activeModel, {
                                    upholsteryId: u.id,
                                    customUpholsteryHex: u.allowCustomColor
                                      ? activeDraft.customUpholsteryHex ?? u.hex
                                      : undefined,
                                  })
                                }
                                className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-1.5 text-left transition-colors cursor-pointer ${
                                  active
                                    ? 'border-sky-400 bg-sky-500/15 text-white'
                                    : 'border-slate-800 bg-slate-950/70 text-slate-200 hover:border-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className="h-5 w-5 rounded-md border border-slate-600 shrink-0"
                                    style={{ backgroundColor: u.hex }}
                                  />
                                  <span className="text-xs font-medium truncate">{u.name}</span>
                                </div>
                                <span className="font-mono text-xs text-slate-300 tabular-nums shrink-0">
                                  {u.price > 0 ? `+${formatPLN(u.price)}` : '0 zł'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-2.5">
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-medium text-slate-300">Kolor tapicerki:</p>
                            <div className="flex flex-wrap gap-1.5">
                              {CUSTOM_UPHOLSTERY_SWATCHES.map((sw) => {
                                const picked =
                                  (activeDraft.customUpholsteryHex || configured.config.interiorHex).toLowerCase() ===
                                  sw.hex.toLowerCase();
                                return (
                                  <button
                                    key={sw.hex}
                                    type="button"
                                    title={sw.name}
                                    onClick={() =>
                                      updateModelDraft(activeModel, { customUpholsteryHex: sw.hex })
                                    }
                                    className={`h-6 w-6 rounded-md border-2 cursor-pointer transition-transform ${
                                      picked ? 'border-white scale-110' : 'border-slate-700'
                                    }`}
                                    style={{ backgroundColor: sw.hex }}
                                  />
                                );
                              })}
                            </div>
                          </div>
                          <div className="space-y-1.5 pt-2 border-t border-slate-800">
                            <p className="text-[11px] font-medium text-slate-300">Przeszycia / Ambient:</p>
                            <div className="flex flex-wrap gap-1.5">
                              {CUSTOM_INTERIOR_ACCENT_SWATCHES.map((sw) => {
                                const picked =
                                  (
                                    activeDraft.customInteriorAccentHex ||
                                    configured.config.interiorAccentHex
                                  ).toLowerCase() === sw.hex.toLowerCase();
                                return (
                                  <button
                                    key={sw.hex}
                                    type="button"
                                    title={sw.name}
                                    onClick={() =>
                                      updateModelDraft(activeModel, {
                                        customInteriorAccentHex: sw.hex,
                                      })
                                    }
                                    className={`h-6 w-6 rounded-full border-2 cursor-pointer transition-transform ${
                                      picked ? 'border-white scale-110' : 'border-slate-700'
                                    }`}
                                    style={{ backgroundColor: sw.hex }}
                                  />
                                );
                              })}
                            </div>
                          </div>
                          <div className="space-y-1.5 pt-2 border-t border-slate-800">
                            <div className="flex items-baseline justify-between gap-2">
                              <p className="text-[11px] font-medium text-slate-300">
                                Tło pod deską i kierownicą (kokpit):
                              </p>
                              <span className="font-mono text-[11px] text-sky-300 tabular-nums shrink-0">
                                {(configured.breakdown.underDashBackdropPrice ?? 0) > 0
                                  ? `+${formatPLN(configured.breakdown.underDashBackdropPrice ?? 0)}`
                                  : '0 zł (Standard)'}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-400 leading-snug">
                              Ciemne tło w cenie — opcjonalnie wybierz białe, kremowe, koniak, bordo, karbon 3D lub inne.
                            </p>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-52 overflow-y-auto pr-1 pt-0.5">
                              {UNDER_DASH_BACKDROP_CATALOG.map((opt) => {
                                const curId =
                                  activeDraft.underDashBackdropId ||
                                  DEFAULT_UNDER_DASH_BACKDROP_ID;
                                const picked = curId === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    title={opt.description}
                                    onClick={() =>
                                      updateModelDraft(activeModel, {
                                        underDashBackdropId: opt.id,
                                      })
                                    }
                                    className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-colors cursor-pointer ${
                                      picked
                                        ? 'border-sky-400 bg-sky-500/20 text-white'
                                        : 'border-slate-800 bg-slate-900/80 text-slate-200 hover:border-slate-600'
                                    }`}
                                  >
                                    <span
                                      className="h-5 w-5 rounded border shrink-0 shadow-inner"
                                      style={getUnderDashBackdropCss(opt.id)}
                                    />
                                    <div className="min-w-0 flex-1">
                                      <p className="text-[10.5px] font-semibold truncate">
                                        {opt.shortName}
                                      </p>
                                      <p className="text-[9.5px] font-mono text-slate-400 truncate">
                                        {opt.price > 0 ? `+${formatPLN(opt.price)}` : '0 zł'}
                                      </p>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 4. WYPOSAŻENIE DODATKOWE */}
                      {(categorizedExtras.main.length > 0 ||
                        categorizedExtras.ev.length > 0 ||
                        categorizedExtras.utility.length > 0 ||
                        categorizedExtras.service.length > 0) && (
                        <div className="space-y-3 border-t border-slate-800 pt-4">
                          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-300">
                            4. Wyposażenie i pakiety
                          </h4>
                          {renderExtrasSection(
                            activeCatalog.extrasSectionTitle,
                            categorizedExtras.main,
                            activeModel,
                            activeDraft
                          )}
                          {renderExtrasSection(
                            activeCatalog.evSectionTitle || 'Wyposażenie elektryczne',
                            categorizedExtras.ev,
                            activeModel,
                            activeDraft
                          )}
                          {renderExtrasSection(
                            activeCatalog.utilitySectionTitle || 'Opcje praktyczne',
                            categorizedExtras.utility,
                            activeModel,
                            activeDraft
                          )}
                          {renderExtrasSection(
                            activeCatalog.serviceSectionTitle || 'Usługi salonu',
                            categorizedExtras.service,
                            activeModel,
                            activeDraft
                          )}
                        </div>
                      )}

                      {/* 5. SYSTEMY BEZPIECZEŃSTWA (STANDARD GSR2 + PAKIETY ADAS) */}
                      <div className="space-y-3 border-t border-slate-800 pt-4">
                        <div className="flex items-baseline justify-between gap-2">
                          <h4 className="text-xs font-semibold uppercase tracking-wide text-emerald-300 flex items-center gap-1.5">
                            <ShieldCheck className="w-4 h-4 text-emerald-400" />
                            5. Systemy bezpieczeństwa
                          </h4>
                          <span className="font-mono text-xs font-semibold text-emerald-300 tabular-nums">
                            {configured.breakdown.safetyPackagesPrice > 0
                              ? `+${formatPLN(configured.breakdown.safetyPackagesPrice)}`
                              : 'GSR2 w cenie (0 zł)'}
                          </span>
                        </div>

                        {/* 11 systemów standardowych GSR2 */}
                        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-300">
                              Wyposażenie standardowe (11 systemów UE GSR2)
                            </span>
                            <span className="rounded bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-mono font-bold text-emerald-300">
                              W cenie pojazdu · 0 zł
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                            {STANDARD_GSR2_SAFETY_SYSTEMS.map((sys) => (
                              <div
                                key={sys.code}
                                className="flex items-start gap-1.5 rounded-lg bg-slate-950/75 border border-slate-800/90 px-2 py-1.5 text-[11px]"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                                <div className="min-w-0 leading-tight">
                                  <span className="font-mono font-bold text-emerald-300">{sys.code}</span>{' '}
                                  <span className="text-slate-300">{sys.name}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* 3 opcjonalne pakiety bezpieczeństwa */}
                        <div className="space-y-2">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-300">
                            Opcjonalne pakiety bezpieczeństwa ADAS (aktywne na drodze i w kokpicie 2.5D):
                          </p>
                          <div className="grid grid-cols-1 gap-2">
                            {OPTIONAL_SAFETY_PACKAGES.map((pkg) => {
                              const isSelected = (activeDraft.safetyPackageIds ?? []).includes(pkg.id);
                              return (
                                <button
                                  key={pkg.id}
                                  type="button"
                                  onClick={() => toggleModelSafetyPackage(activeModel, pkg.id)}
                                  className={`w-full rounded-xl border p-3 text-left transition-all cursor-pointer ${
                                    isSelected
                                      ? 'border-emerald-400 bg-emerald-500/15 text-white shadow-sm'
                                      : 'border-slate-800 bg-slate-950/80 text-slate-200 hover:border-slate-700'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span
                                        className={`h-4 w-4 rounded flex items-center justify-center border shrink-0 ${
                                          isSelected
                                            ? 'border-emerald-300 bg-emerald-500 text-slate-950'
                                            : 'border-slate-600 bg-slate-900'
                                        }`}
                                      >
                                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                      </span>
                                      <span className="text-xs font-bold truncate">{pkg.name}</span>
                                    </div>
                                    <span className="font-mono text-xs font-bold text-emerald-300 tabular-nums shrink-0">
                                      +{formatPLN(pkg.price)}
                                    </span>
                                  </div>
                                  <div className="mt-2 grid grid-cols-1 gap-1 pl-6">
                                    {pkg.systems.map((sys) => (
                                      <div key={sys.code} className="text-[11px] text-slate-300 leading-snug">
                                        <span className="font-mono font-semibold text-sky-300">{sys.code}:</span>{' '}
                                        {sys.name}
                                      </div>
                                    ))}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* 6. PEŁNE PODSUMOWANIE I WARUNKI PŁATNOŚCI */}
                      <div className="border-t border-slate-700 pt-4 space-y-3.5">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-300">
                          6. Podsumowanie ceny i warunki płatności
                        </h4>

                        <div className="divide-y divide-slate-800 text-xs">
                          <div className="flex justify-between py-1.5">
                            <span className="text-slate-400">Cena bazowa ({activeModel.model})</span>
                            <span className="font-mono text-white tabular-nums">
                              {formatShowroomModelBasePrice(activeModel, formatPLN, false)}
                            </span>
                          </div>
                          <div className="flex justify-between py-1.5">
                            <span className="text-slate-400 truncate pr-2">Lakier: {configured.config.paintName}</span>
                            <span className="font-mono text-white tabular-nums shrink-0">
                              {configured.breakdown.paintPrice > 0
                                ? `+${formatPLN(configured.breakdown.paintPrice)}`
                                : '0 zł'}
                            </span>
                          </div>
                          <div className="flex justify-between py-1.5">
                            <span className="text-slate-400 truncate pr-2">
                              Felgi ({configured.config.wheelSizeInch}" · {configured.config.wheelFinishName})
                            </span>
                            <span className="font-mono text-white tabular-nums shrink-0">
                              {configured.breakdown.wheelSizePrice +
                                configured.breakdown.wheelPatternPrice +
                                configured.breakdown.wheelFinishPrice >
                              0
                                ? `+${formatPLN(
                                    configured.breakdown.wheelSizePrice +
                                      configured.breakdown.wheelPatternPrice +
                                      configured.breakdown.wheelFinishPrice
                                  )}`
                                : '0 zł'}
                            </span>
                          </div>
                          <div className="flex justify-between py-1.5">
                            <span className="text-slate-400 truncate pr-2">
                              Tapicerka: {configured.config.interiorName}
                            </span>
                            <span className="font-mono text-white tabular-nums shrink-0">
                              {configured.breakdown.upholsteryPrice > 0
                                ? `+${formatPLN(configured.breakdown.upholsteryPrice)}`
                                : '0 zł'}
                            </span>
                          </div>
                          <div className="flex justify-between py-1.5">
                            <span className="text-slate-400 truncate pr-2">
                              Tło pod deską: {getUnderDashBackdropById(configured.config.underDashBackdropId).shortName}
                            </span>
                            <span className="font-mono text-white tabular-nums shrink-0">
                              {(configured.breakdown.underDashBackdropPrice ?? 0) > 0
                                ? `+${formatPLN(configured.breakdown.underDashBackdropPrice ?? 0)}`
                                : '0 zł'}
                            </span>
                          </div>
                          <div className="flex justify-between py-1.5">
                            <span className="text-slate-400">
                              Pakiety i dodatki ({activeDraft.extraIds.length} poz.)
                            </span>
                            <span className="font-mono text-white tabular-nums shrink-0">
                              {configured.breakdown.extrasPrice > 0
                                ? `+${formatPLN(configured.breakdown.extrasPrice)}`
                                : '0 zł'}
                            </span>
                          </div>
                          <div className="flex justify-between py-1.5">
                            <span className="text-slate-400">
                              Systemy bezpieczeństwa (GSR2 + {(activeDraft.safetyPackageIds ?? []).length} pak.)
                            </span>
                            <span className="font-mono text-emerald-300 tabular-nums shrink-0">
                              {configured.breakdown.safetyPackagesPrice > 0
                                ? `+${formatPLN(configured.breakdown.safetyPackagesPrice)}`
                                : '0 zł (GSR2)'}
                            </span>
                          </div>
                          <div className="flex justify-between items-baseline pt-2.5">
                            <span className="text-sm font-semibold text-white">Cena końcowa brutto</span>
                            <span className="font-mono text-lg font-bold text-emerald-400 tabular-nums">
                              {formatPLN(price)}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-400 font-mono tabular-nums">
                          <span>
                            Utrzymanie ~{formatPLN(configured.monthlyUpkeep)} + AC {formatPLN(estAc)}/mies.
                          </span>
                          <span className="text-sky-300 font-semibold">mBank: {formatPLN(bankBal)}</span>
                        </div>

                        <OptionalPurchaseTheftInsuranceBox
                          value={purchaseTheftAddon}
                          onChange={setPurchaseTheftAddon}
                          vehicleValuePln={price}
                          vehicleKind="car"
                          hasAlarm
                          hasImmobilizer
                          isLuxuryOrSport={
                            activeModel.segment === 'Supersamochód' ||
                            activeModel.segment === 'Coupé' ||
                            price >= 220000
                          }
                          ownerAgeYears={age}
                        />

                        {/* Direct Buy / Factory Order CTA (Przelew / Karta+Gotówka) */}
                        <button
                          type="button"
                          disabled={!canBuyDirect}
                          onClick={() => handleDirectBuy(activeModel, activeDraft, isImmediateMatch)}
                          className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-colors ${
                            canBuyDirect
                              ? isImmediateMatch
                                ? paymentTab === 'mixed_card_cash'
                                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                                  : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                                : 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <ShoppingBag className="w-4 h-4 shrink-0" />
                          <span>
                            {!isAdult
                              ? 'Zakup dostępny od 18 lat'
                              : isImmediateMatch
                                ? paymentTab === 'mixed_card_cash'
                                  ? `Kup od ręki (Karta ${formatPLN(bankPart)} + Gotówka ${formatPLN(cashPart)})`
                                  : `Kup od ręki przelewem mBank (${formatPLN(price)})`
                                : `Zamów z fabryki (${activeLeadLabel} · ${formatPLN(price)})`}
                          </span>
                        </button>

                        {/* Instant Salon Financing Box */}
                        <div className="rounded-xl border border-emerald-500/35 bg-slate-950 p-3.5 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-emerald-300">
                              Finansowanie salonowe (wpłata 20%)
                            </span>
                            <div className="flex gap-1">
                              {[24, 36, 48].map((m) => (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => setSalonLoanTerm(m)}
                                  className={`rounded px-2 py-0.5 text-[11px] font-mono font-bold cursor-pointer ${
                                    salonLoanTerm === m
                                      ? 'bg-emerald-500 text-slate-950'
                                      : 'bg-slate-900 border border-slate-700 text-slate-300'
                                  }`}
                                >
                                  {m}m
                                </button>
                              ))}
                            </div>
                          </div>
                          <p className="text-[11px] font-mono text-slate-300 tabular-nums">
                            Wpłata własna: <strong>{formatPLN(salonDownPayment)}</strong> · Kredyt:{' '}
                            <strong>{formatPLN(salonFinanced)}</strong> · Rata:{' '}
                            <strong className="text-emerald-400">{formatPLN(salonInstallment)}/mies.</strong> (RRSO 10,9%)
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Wymagany BIK min. {minSalonBik} pkt (masz {save.creditScore}) · Dostępna zdolność:{' '}
                            {formatPLN(loanCapacity.remainingCapacity)}
                          </p>
                          <button
                            type="button"
                            disabled={!canSalonFinance}
                            onClick={() => handleInstantSalonFinance(activeModel, activeDraft, isImmediateMatch)}
                            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                              canSalonFinance
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            <CreditCard className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {isImmediateMatch
                                ? `Kup na raty od ręki (wpłata ${formatPLN(salonDownPayment)})`
                                : `Zamów na raty (${activeLeadLabel} · wpłata ${formatPLN(salonDownPayment)})`}
                            </span>
                          </button>
                        </div>

                        {/* mBank Flexible Loan Application Box (5-60% down payment, 6-48 months) */}
                        <div className="rounded-xl border border-indigo-500/35 bg-indigo-950/20 p-3.5 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-indigo-200">
                              Wniosek ratalny mBank (wpłata 5–60% · 6–48 mies.)
                            </span>
                            <span className="font-mono text-[11px] text-indigo-300 tabular-nums">
                              od ~{formatPLN(mbankEstRate)}/m
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 leading-snug">
                            Rozpatrzenie wniosku w 2–7 dni. Po decyzji sam ustalasz pierwszą wpłatę (5–60%, gotówką lub przelewem) oraz okres spłaty.
                          </p>
                          <button
                            type="button"
                            disabled={!canApplyLoan}
                            onClick={() => handleSubmitLoanApp(activeModel, activeDraft)}
                            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                              canApplyLoan
                                ? 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {!isAdult
                                ? 'Wnioski dostępne od 18 lat'
                                : existingModelApp?.status === 'approved'
                                  ? 'Wniosek zatwierdzony — wróć do katalogu, by podpisać'
                                  : existingModelApp?.status === 'pending'
                                    ? 'Wniosek już w trakcie rozpatrywania przez mBank'
                                    : `Złóż wniosek o raty mBank (${formatPLN(price)})`}
                            </span>
                          </button>
                        </div>

                        {/* Leasing Box */}
                        {(() => {
                          const lQuote = calculateLeasingQuote(price, leasingInitialPct, leasingTerm, 20);
                          const canLease =
                            isAdult &&
                            (!isImmediateMatch || hasGarageSpace) &&
                            !bankBlock.blocked &&
                            bankBal >= lQuote.initialFeePln;
                          return (
                            <div className="rounded-xl border border-amber-500/35 bg-amber-950/15 p-3.5 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="font-semibold text-amber-200">
                                  Leasing samochodowy (wpłata {leasingInitialPct}% · wykup 20%)
                                </span>
                                <div className="flex gap-1">
                                  {([24, 36, 48] as const).map((m) => (
                                    <button
                                      key={m}
                                      type="button"
                                      onClick={() => setLeasingTerm(m)}
                                      className={`rounded px-2 py-0.5 text-[11px] font-mono font-bold cursor-pointer ${
                                        leasingTerm === m
                                          ? 'bg-amber-500 text-slate-950'
                                          : 'bg-slate-900 border border-slate-700 text-slate-300'
                                      }`}
                                    >
                                      {m}m
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <p className="text-[11px] font-mono text-slate-300 tabular-nums">
                                Czynsz inicjalny: <strong>{formatPLN(lQuote.initialFeePln)}</strong> · Rata:{' '}
                                <strong className="text-amber-300">{formatPLN(lQuote.monthlyLeasePln)}/mies.</strong> · Wykup: {formatPLN(lQuote.buyoutPln)}
                              </p>
                              <p className="text-[10px] text-emerald-300">
                                🛡️ Standardowa gwarancja fabryczna {brandWarranty.standardNote} w cenie (0 PLN)!
                              </p>
                              <button
                                type="button"
                                disabled={!canLease}
                                onClick={() => handleStartLeasing(activeModel, activeDraft, isImmediateMatch)}
                                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                                  canLease
                                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                <Briefcase className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {!isAdult
                                    ? 'Leasing od 18 lat'
                                    : isImmediateMatch
                                      ? `Odbierz w leasingu od ręki (${formatPLN(lQuote.initialFeePln)})`
                                      : `Zamów w leasingu (${activeLeadLabel} · ${formatPLN(lQuote.initialFeePln)})`}
                                </span>
                              </button>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()
          )}
        </div>
      </div>

      <CarPerspectiveImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        save={save}
        onUpdateSave={onUpdateSave}
        initialCarModelId={activeConfigModelId ?? undefined}
        onImportSuccess={(res) => {
          setFeedback({
            type: 'ok',
            text: `Zaimportowano planszę dla ${res.brand} ${res.modelName} — wycięto ${res.items.length} perspektyw w wysokiej rozdzielczości z przezroczystym tłem PNG!`,
          });
        }}
      />
    </div>
  );
};
