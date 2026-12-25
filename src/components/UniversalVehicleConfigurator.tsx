import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  CircleSlash,
  Cog,
  CreditCard,
  Eye,
  Heart,
  ImagePlus,
  Layers,
  Lock,
  Palette,
  ShieldCheck,
  Trash2,
  Volume2,
  Wrench,
  X,
} from 'lucide-react';
import {
  calculateModelConfiguration,
  CarConfiguration,
  CarExhaustStyle,
  CarModelSpec,
  CarWheelSizeInch,
  DEFAULT_UNDER_DASH_BACKDROP_ID,
  getBrandCatalog,
  getUnderDashBackdropById,
  getUnderDashBackdropCss,
  OwnedCar,
  SHOWROOM_MODELS,
  UNDER_DASH_BACKDROP_CATALOG,
} from '../game/cars';
import { formatPLN, getExactAge } from '../game/catalog';
import { buyShowroomCar, startCarLeasingPurchase } from '../game/engine';
import {
  applyUniversalRetrofitToOwnedCar,
  computeInsurancePrice,
  EquipmentSystemId,
  evaluateUniversalFinancing,
  formatInstallTimePL,
  getCompatibleDrivesForModel,
  getCompatibleEnginesForModel,
  getCompatibleExhaustOptionsForModel,
  hexToRgb,
  isInsuranceAddonActive,
  isUnderDashBackdropUnlocked,
  OPTIONAL_EQUIPMENT_SYSTEMS,
  PAINT_FINISH_META,
  PaintFinishType,
  playExhaustPreviewSound,
  purchaseInsuranceAddonForCar,
  resolveSystemStatus,
  rgbToHex,
  UNIVERSAL_INSURANCE_OPTIONS,
  UNIVERSAL_PAINT_COLORS,
  UniversalInsuranceVariantId,
} from '../game/universalConfiguratorCatalog';
import {
  deleteVehiclePhoto,
  getVehiclePhotos,
  processVehiclePhotoFile,
  saveVehiclePhoto,
  VehiclePhotoRecord,
} from '../game/vehiclePhotosDb';
import type { SaveGame } from '../game/types';
import { Car2DViewer, Wheel2DPreview } from './Car2DViewer';
import { EngineSoundPreviewBar } from './EngineSoundPreviewBar';
import {
  calculateFactoryOrderLeadTimeDays,
  formatLeadTimeLabel,
  getDealershipStockStatus,
  placeFactoryVehicleOrder,
  type ShowroomInStockUnit,
} from '../game/showroomOrdersSystem';

type ConfigSectionId =
  | 'body'
  | 'engine'
  | 'drive'
  | 'exhaust'
  | 'systems'
  | 'insurance'
  | 'financing'
  | 'photos';

const SECTION_TABS: Array<{
  id: ConfigSectionId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'body', label: 'Nadwozie i lakier', shortLabel: 'Lakier', icon: Palette },
  { id: 'engine', label: 'Silnik', shortLabel: 'Silnik', icon: Cog },
  { id: 'drive', label: 'Napęd', shortLabel: 'Napęd', icon: Layers },
  { id: 'exhaust', label: 'Wydech', shortLabel: 'Wydech', icon: Volume2 },
  { id: 'systems', label: 'Systemy i wyposażenie', shortLabel: 'Systemy', icon: Wrench },
  { id: 'insurance', label: 'Ubezpieczenie', shortLabel: 'Polisa', icon: ShieldCheck },
  { id: 'financing', label: 'Finansowanie', shortLabel: 'Finanse', icon: CreditCard },
  { id: 'photos', label: 'Zdjęcia prywatne', shortLabel: 'Zdjęcia', icon: Camera },
];

export interface UniversalVehicleConfiguratorProps {
  mode: 'new' | 'retrofit';
  model?: CarModelSpec;
  ownedCar?: OwnedCar;
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onBackToShowroom: () => void;
  onClose: () => void;
  onToggleFavorite?: (modelId: string) => void;
  isFavorite?: boolean;
  onCompletedPurchase?: (carId: string, message: string) => void;
}

function resolveBaseModel(model?: CarModelSpec, ownedCar?: OwnedCar): CarModelSpec {
  if (model) return model;
  if (ownedCar) {
    const found = SHOWROOM_MODELS.find((m) => m.id === ownedCar.config.modelId);
    if (found) return found;
    return {
      id: ownedCar.config.modelId,
      brand: (ownedCar.config.brand as CarModelSpec['brand']) || 'Audi',
      series: ownedCar.config.trimLevel === 3 ? 'performance' : ownedCar.config.trimLevel === 2 ? 'sport' : 'standard',
      seriesLabel: ownedCar.config.trimName || 'Standard',
      model: ownedCar.config.modelName,
      segment: 'Osobowy',
      powertrain: ownedCar.config.engineLabel,
      fuelType: ownedCar.fuelType ?? ownedCar.config.fuelType,
      displacementCc: ownedCar.displacementCc ?? ownedCar.config.displacementCc,
      torqueNm: ownedCar.config.torqueNm,
      gearbox: ownedCar.gearbox ?? ownedCar.config.gearbox,
      topSpeedKmh: ownedCar.config.topSpeedKmh,
      drive: ownedCar.config.drive,
      bodyType: ownedCar.config.bodyType,
      basePrice: ownedCar.purchasePrice || ownedCar.currentValue || 100000,
      baseHp: ownedCar.config.baseStockHp ?? ownedCar.config.hp,
      monthlyUpkeep: ownedCar.monthlyUpkeep || 450,
      trimLabels: ['Standard', 'Business', 'Sport', 'Performance'],
      description: 'Pojazd z Twojego garażu.',
      isDeliveryVan: ownedCar.isDeliveryVan ?? ownedCar.config.isDeliveryVan,
      isPassengerVariant: ownedCar.isPassengerVariant ?? ownedCar.config.isPassengerVariant,
      allowedWheelSizes: [17, 18, 19, 20, 21],
      allowedWheelPatterns: getBrandCatalog(ownedCar.config.brand).wheelPatterns.map((w) => w.id),
      allowedWheelFinishes: getBrandCatalog(ownedCar.config.brand).wheelFinishes.map((w) => w.id),
      allowedUpholsteryIds: getBrandCatalog(ownedCar.config.brand).upholsteries.map((u) => u.id),
      allowedExtraIds: [],
    };
  }
  return SHOWROOM_MODELS[0];
}

export const UniversalVehicleConfigurator: React.FC<UniversalVehicleConfiguratorProps> = ({
  mode,
  model: modelProp,
  ownedCar,
  save,
  onUpdateSave,
  onBackToShowroom,
  onClose,
  onToggleFavorite,
  isFavorite = false,
  onCompletedPurchase,
}) => {
  const isRetrofit = mode === 'retrofit' && Boolean(ownedCar);
  const model = useMemo(() => resolveBaseModel(modelProp, ownedCar), [modelProp, ownedCar]);
  const brandCatalog = useMemo(() => getBrandCatalog(model.brand), [model.brand]);
  const ageYears = getExactAge(save.birthDate, save.currentDate).years;
  const isAdult = ageYears >= 18;

  // Unique persistent photo key strictly bound to individual vehicle ID
  const photoVehicleId = isRetrofit && ownedCar ? ownedCar.id : `draft_${model.id}`;

  const compatibleEngines = useMemo(() => getCompatibleEnginesForModel(model), [model]);
  const compatibleDrives = useMemo(() => getCompatibleDrivesForModel(model), [model]);
  const compatibleExhausts = useMemo(() => getCompatibleExhaustOptionsForModel(model), [model]);

  const initialCalc = useMemo(
    () => calculateModelConfiguration(model, save.savedModelConfigs?.[model.id]),
    [model, save.savedModelConfigs]
  );

  // Active section tab
  const [section, setSection] = useState<ConfigSectionId>('body');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const stockInfo = useMemo(
    () => (isRetrofit ? null : getDealershipStockStatus(model, save, 'showroom')),
    [isRetrofit, model, save]
  );
  const [selectedFloorUnitId, setSelectedFloorUnitId] = useState<string | null>(null);

  // Paint & Exterior state
  const [paintFinish, setPaintFinish] = useState<PaintFinishType>(() => {
    if (isRetrofit && ownedCar) return ownedCar.config.customPaintFinish ?? (ownedCar.config.isMattePaint ? 'matte' : 'metallic');
    return initialCalc.config.isMattePaint ? 'matte' : 'metallic';
  });
  const [paintHex, setPaintHex] = useState<string>(() =>
    isRetrofit && ownedCar ? ownedCar.config.paintHex : initialCalc.config.paintHex
  );
  const [paintName, setPaintName] = useState<string>(() =>
    isRetrofit && ownedCar ? ownedCar.config.paintName || 'Lakier aktualny' : initialCalc.config.paintName || 'Biały'
  );
  const [customHexInput, setCustomHexInput] = useState<string>(() =>
    isRetrofit && ownedCar ? ownedCar.config.paintHex : initialCalc.config.paintHex
  );

  // Wheels & Interior
  const availableWheelSizes = useMemo(
    () =>
      brandCatalog.wheelSizes.filter((ws) => model.allowedWheelSizes.includes(ws.sizeInch)).length > 0
        ? brandCatalog.wheelSizes.filter((ws) => model.allowedWheelSizes.includes(ws.sizeInch))
        : brandCatalog.wheelSizes,
    [brandCatalog.wheelSizes, model.allowedWheelSizes]
  );
  const availableWheelPatterns = useMemo(
    () =>
      brandCatalog.wheelPatterns.filter((wp) => model.allowedWheelPatterns.includes(wp.id)).length > 0
        ? brandCatalog.wheelPatterns.filter((wp) => model.allowedWheelPatterns.includes(wp.id))
        : brandCatalog.wheelPatterns,
    [brandCatalog.wheelPatterns, model.allowedWheelPatterns]
  );
  const availableWheelFinishes = useMemo(
    () =>
      brandCatalog.wheelFinishes.filter((wf) => model.allowedWheelFinishes.includes(wf.id)).length > 0
        ? brandCatalog.wheelFinishes.filter((wf) => model.allowedWheelFinishes.includes(wf.id))
        : brandCatalog.wheelFinishes,
    [brandCatalog.wheelFinishes, model.allowedWheelFinishes]
  );
  const availableUpholsteries = useMemo(
    () =>
      brandCatalog.upholsteries.filter((u) => model.allowedUpholsteryIds.includes(u.id)).length > 0
        ? brandCatalog.upholsteries.filter((u) => model.allowedUpholsteryIds.includes(u.id))
        : brandCatalog.upholsteries,
    [brandCatalog.upholsteries, model.allowedUpholsteryIds]
  );

  const [wheelSizeInch, setWheelSizeInch] = useState<CarWheelSizeInch>(() =>
    isRetrofit && ownedCar
      ? ((ownedCar.config.wheelSizeInch as CarWheelSizeInch) || availableWheelSizes[0]?.sizeInch || 18)
      : initialCalc.draft.wheelSizeInch
  );
  const [wheelPatternId, setWheelPatternId] = useState<string>(() =>
    isRetrofit && ownedCar
      ? ownedCar.config.wheelPatternId || availableWheelPatterns[0]?.id || ''
      : initialCalc.draft.wheelPatternId
  );
  const [wheelFinishId, setWheelFinishId] = useState<string>(() =>
    isRetrofit && ownedCar
      ? ownedCar.config.wheelFinishId || availableWheelFinishes[0]?.id || ''
      : initialCalc.draft.wheelFinishId
  );
  const [upholsteryId, setUpholsteryId] = useState<string>(() =>
    isRetrofit && ownedCar
      ? ownedCar.config.interiorId || availableUpholsteries[0]?.id || ''
      : initialCalc.draft.upholsteryId
  );
  const [caliperHex, setCaliperHex] = useState<string>(() =>
    isRetrofit && ownedCar ? ownedCar.config.caliperHex || '#94a3b8' : initialCalc.config.caliperHex || '#94a3b8'
  );
  const [underDashBackdropId, setUnderDashBackdropId] = useState<string>(() =>
    isRetrofit && ownedCar
      ? ownedCar.config.underDashBackdropId || DEFAULT_UNDER_DASH_BACKDROP_ID
      : initialCalc.draft.underDashBackdropId || DEFAULT_UNDER_DASH_BACKDROP_ID
  );

  // Engine, Drive, Exhaust
  const [selectedEngineId, setSelectedEngineId] = useState<string>(() =>
    isRetrofit && ownedCar ? ownedCar.config.engineId || 'factory' : 'factory'
  );
  const [selectedDriveId, setSelectedDriveId] = useState<'FWD' | 'RWD' | 'AWD' | '4x4'>(() =>
    isRetrofit && ownedCar ? ownedCar.driveDisplay || ownedCar.config.drive : model.drive
  );
  const [selectedExhaustId, setSelectedExhaustId] = useState<CarExhaustStyle>(() =>
    isRetrofit && ownedCar ? ownedCar.config.exhaustStyle || 'stock' : 'stock'
  );

  // Selected optional equipment systems (only those with status === 'available')
  const [selectedSystemIds, setSelectedSystemIds] = useState<EquipmentSystemId[]>([]);

  // Insurance selection (for new car purchase or separate addon buy in retrofit)
  const [selectedInsurancePeriod, setSelectedInsurancePeriod] = useState<1 | 12>(12);
  const [selectedPurchaseInsurance, setSelectedPurchaseInsurance] = useState<UniversalInsuranceVariantId[]>([
    'oc',
  ]);
  const [paymentMethod, setPaymentMethod] = useState<'bank' | 'cash'>('bank');

  // Financing selection
  const [financingMode, setFinancingMode] = useState<'cash' | 'credit' | 'leasing'>('cash');
  const [creditTermMonths, setCreditTermMonths] = useState<number>(48);
  const [creditDownPct, setCreditDownPct] = useState<number>(20);
  const [leasingTermMonths, setLeasingTermMonths] = useState<24 | 36 | 48>(36);
  const [leasingInitialPct, setLeasingInitialPct] = useState<number>(10);

  // Private Gallery Photos (2 mandatory slots per unique vehicle ID)
  const [topDownPhoto, setTopDownPhoto] = useState<VehiclePhotoRecord | null>(null);
  const [cockpitPhoto, setCockpitPhoto] = useState<VehiclePhotoRecord | null>(null);
  const [photoBusy, setPhotoBusy] = useState<'top_down' | 'cockpit' | null>(null);
  const [previewLightbox, setPreviewLightbox] = useState<{ title: string; url: string } | null>(null);
  const topDownInputRef = useRef<HTMLInputElement | null>(null);
  const cockpitInputRef = useRef<HTMLInputElement | null>(null);

  // Load persisted photos for this unique vehicle ID
  useEffect(() => {
    let active = true;
    void getVehiclePhotos(photoVehicleId).then((list) => {
      if (!active) return;
      setTopDownPhoto(list.find((p) => p.slot === 'top_down') ?? null);
      setCockpitPhoto(list.find((p) => p.slot === 'cockpit') ?? null);
    });
    return () => {
      active = false;
    };
  }, [photoVehicleId]);

  const handlePhotoPicked = async (slot: 'top_down' | 'cockpit', file?: File | null) => {
    if (!file) return;
    setPhotoBusy(slot);
    setFeedback(null);
    try {
      const processed = await processVehiclePhotoFile(file);
      const savedRec = await saveVehiclePhoto({
        vehicleId: photoVehicleId,
        slot,
        dataUrl: processed.dataUrl,
        fileName: processed.fileName,
        width: processed.width,
        height: processed.height,
      });
      if (slot === 'top_down') setTopDownPhoto(savedRec);
      else setCockpitPhoto(savedRec);
      setFeedback({
        ok: true,
        text: `Zapisano zdjęcie „${slot === 'top_down' ? 'Zewnętrzne 2D (lot ptaka)' : 'Wnętrze POV'}” dla tego pojazdu (${processed.fileName}).`,
      });
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Nie udało się zapisać wybranego zdjęcia.',
      });
    } finally {
      setPhotoBusy(null);
    }
  };

  const handleRemovePhoto = async (slot: 'top_down' | 'cockpit') => {
    const rec = slot === 'top_down' ? topDownPhoto : cockpitPhoto;
    if (!rec) return;
    await deleteVehiclePhoto(rec.id);
    if (slot === 'top_down') setTopDownPhoto(null);
    else setCockpitPhoto(null);
    setFeedback({
      ok: true,
      text: `Usunięto zdjęcie „${slot === 'top_down' ? 'Zewnętrzne 2D' : 'Wnętrze POV'}”.`,
    });
  };

  const handleCloneDraftPhotosToOwnedCar = async (newCarId: string) => {
    const tasks: Array<Promise<unknown>> = [];
    if (topDownPhoto) {
      tasks.push(
        saveVehiclePhoto({
          vehicleId: newCarId,
          slot: 'top_down',
          dataUrl: topDownPhoto.dataUrl,
          fileName: topDownPhoto.fileName,
          width: topDownPhoto.width,
          height: topDownPhoto.height,
        })
      );
    }
    if (cockpitPhoto) {
      tasks.push(
        saveVehiclePhoto({
          vehicleId: newCarId,
          slot: 'cockpit',
          dataUrl: cockpitPhoto.dataUrl,
          fileName: cockpitPhoto.fileName,
          width: cockpitPhoto.width,
          height: cockpitPhoto.height,
        })
      );
    }
    if (tasks.length > 0) await Promise.all(tasks);
  };

  const photosComplete = Boolean(topDownPhoto && cockpitPhoto);

  // Derived selected specs
  const selectedEngine =
    compatibleEngines.find((e) => e.id === selectedEngineId) ?? compatibleEngines[0];
  const selectedDrive =
    compatibleDrives.find((d) => d.id === selectedDriveId) ?? compatibleDrives[0];
  const selectedExhaust =
    compatibleExhausts.find((e) => e.id === selectedExhaustId) ?? compatibleExhausts[0];
  const selectedWheelSize =
    availableWheelSizes.find((w) => w.sizeInch === wheelSizeInch) ?? availableWheelSizes[0];
  const selectedWheelPattern =
    availableWheelPatterns.find((w) => w.id === wheelPatternId) ?? availableWheelPatterns[0];
  const selectedWheelFinish =
    availableWheelFinishes.find((w) => w.id === wheelFinishId) ?? availableWheelFinishes[0];
  const selectedUpholstery =
    availableUpholsteries.find((u) => u.id === upholsteryId) ?? availableUpholsteries[0];
  const selectedBackdrop = getUnderDashBackdropById(underDashBackdropId);
  const selectedBackdropOwned =
    isRetrofit && ownedCar ? isUnderDashBackdropUnlocked(ownedCar, selectedBackdrop.id) : false;

  const systemStatuses = useMemo(() => {
    const map: Record<string, 'factory' | 'available' | 'unavailable'> = {};
    for (const sys of OPTIONAL_EQUIPMENT_SYSTEMS) {
      map[sys.id] = resolveSystemStatus(model, isRetrofit ? ownedCar : undefined, sys.id);
    }
    return map;
  }, [model, isRetrofit, ownedCar]);

  const factorySystems = useMemo(
    () => OPTIONAL_EQUIPMENT_SYSTEMS.filter((s) => systemStatuses[s.id] === 'factory'),
    [systemStatuses]
  );

  const chosenSystems = useMemo(
    () =>
      OPTIONAL_EQUIPMENT_SYSTEMS.filter(
        (s) => systemStatuses[s.id] === 'available' && selectedSystemIds.includes(s.id)
      ),
    [selectedSystemIds, systemStatuses]
  );

  // Change detection for retrofit mode
  const paintChanged = !isRetrofit
    ? true
    : ownedCar
      ? paintHex.toLowerCase() !== (ownedCar.config.paintHex || '').toLowerCase() ||
        paintFinish !== (ownedCar.config.customPaintFinish ?? (ownedCar.config.isMattePaint ? 'matte' : 'metallic'))
      : false;
  const wheelChanged = !isRetrofit
    ? true
    : ownedCar
      ? wheelSizeInch !== (ownedCar.config.wheelSizeInch ?? availableWheelSizes[0]?.sizeInch) ||
        wheelPatternId !== (ownedCar.config.wheelPatternId ?? '') ||
        wheelFinishId !== (ownedCar.config.wheelFinishId ?? '')
      : false;
  const interiorChanged = !isRetrofit
    ? true
    : ownedCar
      ? upholsteryId !== (ownedCar.config.interiorId ?? '')
      : false;
  const backdropChanged = !isRetrofit
    ? selectedBackdrop.price > 0
    : ownedCar
      ? selectedBackdrop.id !== (ownedCar.config.underDashBackdropId || DEFAULT_UNDER_DASH_BACKDROP_ID)
      : false;
  const engineChanged = Boolean(
    selectedEngine &&
      (isRetrofit && ownedCar
        ? selectedEngine.id !== (ownedCar.config.engineId || 'factory')
        : !selectedEngine.isStock)
  );
  const driveChanged = Boolean(
    selectedDrive &&
      (isRetrofit && ownedCar
        ? selectedDrive.id !== (ownedCar.driveDisplay || ownedCar.config.drive)
        : !selectedDrive.isStock)
  );
  const exhaustChanged = Boolean(
    selectedExhaust &&
      (isRetrofit && ownedCar
        ? selectedExhaust.id !== (ownedCar.config.exhaustStyle || 'stock')
        : selectedExhaust.id !== 'stock')
  );

  // Cost calculation (NO double charging for factory equipment or unchanged owned parts!)
  const paintCost = paintChanged ? PAINT_FINISH_META[paintFinish].surcharge : 0;
  const wheelCost = wheelChanged
    ? (selectedWheelSize?.price ?? 0) + (selectedWheelPattern?.price ?? 0) + (selectedWheelFinish?.price ?? 0)
    : 0;
  const interiorCost = interiorChanged ? selectedUpholstery?.price ?? 0 : 0;
  const backdropCost = isRetrofit
    ? backdropChanged && !selectedBackdropOwned
      ? selectedBackdrop.price
      : 0
    : selectedBackdrop.price;
  const enginePartsCost = engineChanged ? selectedEngine?.priceDelta ?? 0 : 0;
  const drivePartsCost = driveChanged ? selectedDrive?.priceDelta ?? 0 : 0;
  const exhaustPartsCost = exhaustChanged ? selectedExhaust?.price ?? 0 : 0;
  const systemsPartsCost = chosenSystems.reduce((sum, s) => sum + s.price, 0);

  const laborCost = isRetrofit
    ? (paintChanged ? 1200 : 0) +
      (wheelChanged ? 350 : 0) +
      (interiorChanged ? 650 : 0) +
      (engineChanged ? selectedEngine?.laborCostPln ?? 0 : 0) +
      (driveChanged ? selectedDrive?.laborCostPln ?? 0 : 0) +
      (exhaustChanged ? selectedExhaust?.laborCostPln ?? 0 : 0) +
      chosenSystems.reduce((sum, s) => sum + s.laborCostPln, 0)
    : 0;

  const totalInstallMinutes = isRetrofit
    ? (paintChanged ? 240 : 0) +
      (wheelChanged ? 60 : 0) +
      (interiorChanged ? 120 : 0) +
      (engineChanged ? selectedEngine?.installMinutes ?? 0 : 0) +
      (driveChanged ? selectedDrive?.installMinutes ?? 0 : 0) +
      (exhaustChanged ? selectedExhaust?.installMinutes ?? 0 : 0) +
      chosenSystems.reduce((sum, s) => sum + s.installMinutes, 0)
    : 0;

  const basePrice = isRetrofit ? 0 : model.basePrice;
  const isSportOrPerf =
    model.series === 'sport' || model.series === 'performance' || model.bodyType === 'supercar';
  const vehicleValueForIns = isRetrofit && ownedCar ? ownedCar.currentValue || ownedCar.purchasePrice : basePrice + enginePartsCost + drivePartsCost;

  const insuranceCostForPurchase = isRetrofit
    ? 0
    : selectedPurchaseInsurance.reduce(
        (sum, id) => sum + computeInsurancePrice(id, vehicleValueForIns, selectedInsurancePeriod, isSportOrPerf),
        0
      );

  const configSubtotal =
    basePrice +
    paintCost +
    wheelCost +
    interiorCost +
    backdropCost +
    enginePartsCost +
    drivePartsCost +
    exhaustPartsCost +
    systemsPartsCost +
    laborCost;

  const grandTotal = configSubtotal + insuranceCostForPurchase;

  const financingSummary = useMemo(
    () =>
      evaluateUniversalFinancing(
        save,
        configSubtotal,
        financingMode,
        financingMode === 'leasing' ? leasingTermMonths : creditTermMonths,
        financingMode === 'leasing' ? leasingInitialPct : creditDownPct,
        isRetrofit ? ownedCar : undefined
      ),
    [
      save,
      configSubtotal,
      financingMode,
      leasingTermMonths,
      creditTermMonths,
      leasingInitialPct,
      creditDownPct,
      isRetrofit,
      ownedCar,
    ]
  );

  // Live visual preview config
  const previewConfig: CarConfiguration = useMemo(() => {
    const baseCfg = isRetrofit && ownedCar ? ownedCar.config : initialCalc.config;
    const finishMeta = PAINT_FINISH_META[paintFinish];
    return {
      ...baseCfg,
      brand: model.brand,
      modelId: model.id,
      modelName: model.model,
      paintHex,
      paintName,
      paintMetalness: finishMeta.metalness,
      paintRoughness: finishMeta.roughness,
      isMattePaint: paintFinish === 'matte',
      customPaintFinish: paintFinish,
      wheelSizeInch: selectedWheelSize?.sizeInch ?? baseCfg.wheelSizeInch,
      wheelPatternId: selectedWheelPattern?.id ?? baseCfg.wheelPatternId,
      wheelPatternName: selectedWheelPattern?.name ?? baseCfg.wheelPatternName,
      wheelFinishId: selectedWheelFinish?.id ?? baseCfg.wheelFinishId,
      wheelFinishName: selectedWheelFinish?.name ?? baseCfg.wheelFinishName,
      wheelHex: selectedWheelFinish?.hex ?? baseCfg.wheelHex,
      wheelStyle: selectedWheelPattern?.spokeStyle ?? baseCfg.wheelStyle,
      caliperHex,
      interiorId: selectedUpholstery?.id ?? baseCfg.interiorId,
      interiorName: selectedUpholstery?.name ?? baseCfg.interiorName,
      interiorHex: selectedUpholstery?.hex ?? baseCfg.interiorHex,
      interiorAccentHex: selectedUpholstery?.accentHex ?? baseCfg.interiorAccentHex,
      underDashBackdropId: selectedBackdrop.id,
      underDashBackdropName: selectedBackdrop.name,
      underDashBackdropHex: selectedBackdrop.hex,
      engineId: selectedEngine?.id ?? baseCfg.engineId,
      engineLabel: selectedEngine?.label ?? baseCfg.engineLabel,
      hp: (selectedEngine?.hp ?? model.baseHp) + (selectedExhaust?.hpBonus ?? 0),
      torqueNm: selectedEngine?.torqueNm ?? baseCfg.torqueNm,
      displacementCc: selectedEngine?.displacementCc ?? baseCfg.displacementCc,
      fuelType: selectedEngine?.fuelType ?? baseCfg.fuelType,
      gearbox: selectedEngine?.gearbox ?? baseCfg.gearbox,
      topSpeedKmh: selectedEngine?.topSpeedKmh ?? baseCfg.topSpeedKmh,
      drive: selectedDrive?.physicsDrive ?? baseCfg.drive,
      driveDisplay: selectedDrive?.id ?? baseCfg.driveDisplay,
      exhaustStyle: selectedExhaust?.id ?? baseCfg.exhaustStyle,
      exhaustLabel: selectedExhaust?.label ?? baseCfg.exhaustLabel,
    };
  }, [
    isRetrofit,
    ownedCar,
    initialCalc.config,
    model,
    paintFinish,
    paintHex,
    paintName,
    selectedWheelSize,
    selectedWheelPattern,
    selectedWheelFinish,
    caliperHex,
    selectedUpholstery,
    selectedBackdrop,
    selectedEngine,
    selectedDrive,
    selectedExhaust,
  ]);

  const handleToggleSystem = (sysId: EquipmentSystemId) => {
    if (systemStatuses[sysId] !== 'available') return;
    setSelectedSystemIds((prev) =>
      prev.includes(sysId) ? prev.filter((id) => id !== sysId) : [...prev, sysId]
    );
  };

  const handleApplyCustomHex = (val: string) => {
    setCustomHexInput(val);
    if (/^#[0-9a-fA-F]{6}$/.test(val.trim())) {
      setPaintHex(val.trim());
      setPaintName(`Własny ${val.trim().toUpperCase()}`);
    }
  };

  const rgb = hexToRgb(paintHex);

  const selectedFloorUnit = useMemo(
    () => stockInfo?.inStockUnits.find((u) => u.unitId === selectedFloorUnitId) ?? null,
    [stockInfo, selectedFloorUnitId]
  );

  const floorUnitStillExact = useMemo(() => {
    if (isRetrofit || !selectedFloorUnit) return false;
    if (engineChanged || driveChanged || exhaustChanged || chosenSystems.length > 0) return false;
    const unitCalc = calculateModelConfiguration(model, selectedFloorUnit.draft);
    return (
      paintHex.toLowerCase() === unitCalc.config.paintHex.toLowerCase() &&
      paintFinish === (unitCalc.config.isMattePaint ? 'matte' : 'metallic') &&
      wheelSizeInch === unitCalc.draft.wheelSizeInch &&
      wheelPatternId === unitCalc.draft.wheelPatternId &&
      wheelFinishId === unitCalc.draft.wheelFinishId &&
      upholsteryId === unitCalc.draft.upholsteryId &&
      underDashBackdropId === (unitCalc.draft.underDashBackdropId || DEFAULT_UNDER_DASH_BACKDROP_ID)
    );
  }, [
    isRetrofit,
    selectedFloorUnit,
    engineChanged,
    driveChanged,
    exhaustChanged,
    chosenSystems.length,
    model,
    paintHex,
    paintFinish,
    wheelSizeInch,
    wheelPatternId,
    wheelFinishId,
    upholsteryId,
    underDashBackdropId,
  ]);

  const constructedDraft = useMemo(() => {
    const base = initialCalc.draft;
    const matchedPaint = brandCatalog.paints.find(
      (p) => p.hex.toLowerCase() === paintHex.toLowerCase()
    );
    return {
      ...base,
      paintId: matchedPaint?.id ?? brandCatalog.paints.find((p) => p.allowCustomHue)?.id ?? base.paintId,
      wheelSizeInch: selectedWheelSize?.sizeInch ?? base.wheelSizeInch,
      wheelPatternId: selectedWheelPattern?.id ?? base.wheelPatternId,
      wheelFinishId: selectedWheelFinish?.id ?? base.wheelFinishId,
      upholsteryId: selectedUpholstery?.id ?? base.upholsteryId,
      underDashBackdropId: selectedBackdrop.id,
    };
  }, [
    initialCalc.draft,
    brandCatalog.paints,
    paintHex,
    paintFinish,
    selectedEngine,
    selectedWheelSize,
    selectedWheelPattern,
    selectedWheelFinish,
    selectedUpholstery,
    selectedBackdrop,
  ]);

  const factoryLeadTimeDays = useMemo(
    () => calculateFactoryOrderLeadTimeDays(model, constructedDraft),
    [model, constructedDraft]
  );
  const factoryLeadTimeLabel = useMemo(
    () => formatLeadTimeLabel(factoryLeadTimeDays),
    [factoryLeadTimeDays]
  );

  const handleSelectFloorUnit = (unit: ShowroomInStockUnit) => {
    const calc = calculateModelConfiguration(model, unit.draft);
    setPaintFinish(calc.config.isMattePaint ? 'matte' : 'metallic');
    setPaintHex(calc.config.paintHex);
    setPaintName(calc.config.paintName || 'Lakier salonowy');
    setCustomHexInput(calc.config.paintHex);
    setWheelSizeInch(calc.draft.wheelSizeInch);
    setWheelPatternId(calc.draft.wheelPatternId);
    setWheelFinishId(calc.draft.wheelFinishId);
    setUpholsteryId(calc.draft.upholsteryId);
    setSelectedEngineId('factory');
    setSelectedDriveId(model.drive);
    setSelectedExhaustId('stock');
    setSelectedSystemIds([]);
    setSelectedFloorUnitId(unit.unitId);
    setFeedback({
      ok: true,
      text: `Wybrano egzemplarz od ręki (${unit.label}). Odbiór natychmiast po zakupie!`,
    });
  };

  const handleConfirmAction = async () => {
    setFeedback(null);
    if (isRetrofit && ownedCar) {
      const hasAnyChange =
        paintChanged ||
        wheelChanged ||
        interiorChanged ||
        backdropChanged ||
        engineChanged ||
        driveChanged ||
        exhaustChanged ||
        chosenSystems.length > 0;
      if (!hasAnyChange) {
        setFeedback({
          ok: false,
          text: 'Wprowadź co najmniej jedną zmianę (lakier, felgi, silnik, napęd, wydech lub system wyposażenia), aby zatwierdzić doposażenie.',
        });
        return;
      }
      const res = applyUniversalRetrofitToOwnedCar(save, ownedCar.id, {
        paintChanged,
        paintName,
        paintHex,
        paintFinish,
        paintMetalness: PAINT_FINISH_META[paintFinish].metalness,
        paintRoughness: PAINT_FINISH_META[paintFinish].roughness,
        paintPrice: paintCost,
        wheelChanged,
        wheelName: `${selectedWheelSize?.label ?? ''} · ${selectedWheelPattern?.name ?? ''} (${selectedWheelFinish?.name ?? ''})`.trim(),
        wheelSizeInch: selectedWheelSize?.sizeInch,
        wheelPatternId: selectedWheelPattern?.id,
        wheelPatternName: selectedWheelPattern?.name,
        wheelFinishId: selectedWheelFinish?.id,
        wheelFinishName: selectedWheelFinish?.name,
        wheelHex: selectedWheelFinish?.hex,
        wheelStyle: selectedWheelPattern?.spokeStyle,
        wheelPrice: wheelCost,
        caliperHex,
        interiorName: selectedUpholstery?.name,
        interiorHex: selectedUpholstery?.hex,
        interiorAccentHex: selectedUpholstery?.accentHex,
        interiorPrice: interiorCost,
        underDashBackdropId: selectedBackdrop.id,
        underDashBackdropPrice: backdropCost,
        engineOption: engineChanged ? selectedEngine : undefined,
        driveOption: driveChanged ? selectedDrive : undefined,
        exhaustOption: exhaustChanged ? selectedExhaust : undefined,
        newSystems: chosenSystems,
        partsCostPln: configSubtotal - laborCost,
        laborCostPln: laborCost,
        totalMinutes: totalInstallMinutes,
        paymentMethod,
      });
      if (res.error) {
        setFeedback({ ok: false, text: res.error });
        return;
      }
      onUpdateSave(res.nextState);
      setSelectedSystemIds([]);
      setFeedback({ ok: true, text: res.message || 'Zapisano doposażenie pojazdu!' });
      return;
    }

    // NEW CAR PURCHASE
    if (!isAdult) {
      setFeedback({
        ok: false,
        text: `Zakup samochodu wymaga ukończenia 18 lat (masz obecnie ${ageYears} lat). Możesz swobodnie zapisywać konfigurację i zdjęcia.`,
      });
      return;
    }

    // If NOT buying an exact in-stock floor unit on the spot -> Factory Production Order (7..180 days)
    if (!floorUnitStillExact) {
      const orderRes = placeFactoryVehicleOrder(save, {
        dealershipId: 'showroom',
        model,
        draft: constructedDraft,
        configOverride: {
          ...previewConfig,
          extraNames: Array.from(
            new Set([...(previewConfig.extraNames || []), ...chosenSystems.map((s) => s.name)])
          ),
        },
        priceOverridePln: configSubtotal,
        paymentMode:
          financingMode === 'leasing'
            ? 'leasing'
            : financingMode === 'credit'
              ? 'salon_finance'
              : paymentMethod === 'cash'
                ? 'cash'
                : 'bank',
        loanTermMonths: creditTermMonths,
        leasingInitialPct,
        leasingTermMonths,
      });
      if (orderRes.error) {
        setFeedback({ ok: false, text: orderRes.error });
        return;
      }
      onUpdateSave(orderRes.nextState);
      onCompletedPurchase?.(
        '',
        orderRes.message ||
          `Zamówiono ${model.brand} ${model.model} do produkcji (${factoryLeadTimeLabel}).`
      );
      return;
    }

    if (financingMode === 'leasing') {
      const res = startCarLeasingPurchase(save, previewConfig, configSubtotal, model.monthlyUpkeep, {
        initialFeePct: leasingInitialPct,
        termMonths: leasingTermMonths,
        buyoutPct: 20,
      });
      if (res.error) {
        setFeedback({ ok: false, text: res.error });
        return;
      }
      let nextState = res.nextState;
      const newCarId = res.createdCarId;
      if (newCarId) {
        await handleCloneDraftPhotosToOwnedCar(newCarId);
        // Save factory + chosen systems on the purchased car
        nextState = {
          ...nextState,
          ownedCars: (nextState.ownedCars || []).map((c) =>
            c.id === newCarId
              ? {
                  ...c,
                  factorySystemIds: factorySystems.map((s) => s.id),
                  installedSystemIds: chosenSystems.map((s) => s.id),
                  driveDisplay: selectedDrive?.id,
                  equipment: Array.from(
                    new Set([...(c.equipment || []), ...chosenSystems.map((s) => s.name)])
                  ),
                }
              : c
          ),
        };
      // Persist selected insurance addons (avoid double-charging active AC)
        for (const insId of selectedPurchaseInsurance) {
          if (insId === 'ac') {
            const created = (nextState.ownedCars || []).find((c) => c.id === newCarId);
            if (created?.acPolicyActive) continue;
          }
          const insRes = purchaseInsuranceAddonForCar(
            nextState,
            newCarId,
            insId,
            selectedInsurancePeriod,
            paymentMethod,
            false
          );
          if (!insRes.error) nextState = insRes.nextState;
        }
      }
      onUpdateSave(nextState);
      onCompletedPurchase?.(newCarId || '', res.message || 'Leasing uruchomiony!');
      return;
    }

    const res = buyShowroomCar(
      save,
      previewConfig,
      configSubtotal,
      model.monthlyUpkeep,
      financingMode === 'credit' ? creditTermMonths : 0,
      paymentMethod
    );
    if (res.error) {
      setFeedback({ ok: false, text: res.error });
      return;
    }

    let nextState = res.nextState;
    const newCarId = res.createdCarId;
    if (newCarId) {
      await handleCloneDraftPhotosToOwnedCar(newCarId);
      // Apply chosen systems + selected optional insurance addons
      nextState = {
        ...nextState,
        ownedCars: (nextState.ownedCars || []).map((c) =>
          c.id === newCarId
            ? {
                ...c,
                factorySystemIds: factorySystems.map((s) => s.id),
                installedSystemIds: chosenSystems.map((s) => s.id),
                driveDisplay: selectedDrive?.id,
                equipment: Array.from(
                  new Set([...(c.equipment || []), ...chosenSystems.map((s) => s.name)])
                ),
              }
            : c
        ),
      };
      for (const insId of selectedPurchaseInsurance) {
        if (insId === 'ac') {
          const created = (nextState.ownedCars || []).find((c) => c.id === newCarId);
          if (created?.acPolicyActive) continue;
        }
        const insRes = purchaseInsuranceAddonForCar(
          nextState,
          newCarId,
          insId,
          selectedInsurancePeriod,
          paymentMethod,
          false
        );
        if (!insRes.error) nextState = insRes.nextState;
      }
    }

    onUpdateSave(nextState);
    onCompletedPurchase?.(newCarId || '', res.message || 'Pojazd został dodany do garażu!');
  };

  const handleBuyOrExtendInsuranceForOwned = (variantId: UniversalInsuranceVariantId, extend: boolean) => {
    if (!ownedCar) return;
    const res = purchaseInsuranceAddonForCar(
      save,
      ownedCar.id,
      variantId,
      selectedInsurancePeriod,
      paymentMethod,
      extend
    );
    if (res.error) setFeedback({ ok: false, text: res.error });
    else {
      onUpdateSave(res.nextState);
      setFeedback({ ok: true, text: res.message || 'Zaktualizowano polisę.' });
    }
  };

  const renderSummaryBlock = (compact = false) => (
    <div className={compact ? 'space-y-2.5 text-xs' : 'space-y-3 text-xs'}>
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
        <span className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
          {isRetrofit ? 'Podsumowanie doposażenia' : 'Podsumowanie konfiguracji'}
        </span>
        {!photosComplete && (
          <button
            type="button"
            onClick={() => setSection('photos')}
            className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer whitespace-nowrap"
          >
            Brak zdjęć ({(topDownPhoto ? 1 : 0) + (cockpitPhoto ? 1 : 0)}/2)
          </button>
        )}
      </div>

      <div className="space-y-1.5 tabular-nums">
        {!isRetrofit && (
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">Cena bazowa</span>
            <span className="font-mono font-medium text-slate-900 dark:text-slate-100">{formatPLN(basePrice)}</span>
          </div>
        )}
        <div className="flex justify-between gap-2">
          <span className="text-slate-500 dark:text-slate-400 truncate">Lakier · {paintName}</span>
          <span className="font-mono text-slate-900 dark:text-slate-100 shrink-0">
            {paintCost > 0 ? `+${formatPLN(paintCost)}` : isRetrofit && !paintChanged ? 'Bez zmian' : '0 zł'}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500 dark:text-slate-400 truncate">Silnik · {selectedEngine?.hp ?? model.baseHp} KM</span>
          <span className="font-mono text-slate-900 dark:text-slate-100 shrink-0">
            {enginePartsCost > 0 ? `+${formatPLN(enginePartsCost)}` : 'W cenie'}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500 dark:text-slate-400 truncate">Napęd · {selectedDrive?.id}</span>
          <span className="font-mono text-slate-900 dark:text-slate-100 shrink-0">
            {drivePartsCost > 0 ? `+${formatPLN(drivePartsCost)}` : 'W cenie'}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500 dark:text-slate-400 truncate">Wydech · {selectedExhaust?.shortLabel}</span>
          <span className="font-mono text-slate-900 dark:text-slate-100 shrink-0">
            {exhaustPartsCost > 0 ? `+${formatPLN(exhaustPartsCost)}` : 'W cenie'}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500 dark:text-slate-400 truncate">Felgi {selectedWheelSize?.sizeInch}" & wnętrze</span>
          <span className="font-mono text-slate-900 dark:text-slate-100 shrink-0">
            {wheelCost + interiorCost > 0 ? `+${formatPLN(wheelCost + interiorCost)}` : '0 zł'}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500 dark:text-slate-400 truncate">Wyposażenie fabryczne ({factorySystems.length})</span>
          <span className="font-mono text-emerald-700 dark:text-emerald-400 shrink-0">0 zł</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500 dark:text-slate-400 truncate">Wyposażenie dodatkowe ({chosenSystems.length})</span>
          <span className="font-mono text-slate-900 dark:text-slate-100 shrink-0">
            {systemsPartsCost > 0 ? `+${formatPLN(systemsPartsCost)}` : '0 zł'}
          </span>
        </div>
        {isRetrofit && (
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">Koszt robocizny ({formatInstallTimePL(totalInstallMinutes)})</span>
            <span className="font-mono text-slate-900 dark:text-slate-100 shrink-0">
              {laborCost > 0 ? `+${formatPLN(laborCost)}` : '0 zł'}
            </span>
          </div>
        )}
        {!isRetrofit && (
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">Ubezpieczenie (wybrane)</span>
            <span className="font-mono text-slate-900 dark:text-slate-100 shrink-0">
              {insuranceCostForPurchase > 0 ? `+${formatPLN(insuranceCostForPurchase)}` : '0 zł'}
            </span>
          </div>
        )}
        {!isRetrofit && financingMode !== 'cash' && (
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">
              {financingMode === 'credit' ? 'Kredyt (rata / mies.)' : 'Leasing (rata / mies.)'}
            </span>
            <span className="font-mono font-semibold text-sky-700 dark:text-sky-400 shrink-0">
              {formatPLN(financingSummary.monthlyInstallmentPln)}
            </span>
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-baseline justify-between gap-2">
        <span className="font-semibold text-slate-700 dark:text-slate-300">
          {isRetrofit ? 'Razem do zapłaty' : 'Łączny koszt'}
        </span>
        <span className="font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
          {formatPLN(isRetrofit ? configSubtotal : grandTotal)}
        </span>
      </div>

      {/* Payment method */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setPaymentMethod('bank')}
          className={`min-h-[40px] rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
            paymentMethod === 'bank'
              ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          Przelew (mBank)
        </button>
        <button
          type="button"
          onClick={() => setPaymentMethod('cash')}
          className={`min-h-[40px] rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
            paymentMethod === 'cash'
              ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          Gotówka
        </button>
      </div>

      {!isRetrofit && stockInfo && (
        <div
          className={`rounded-lg border p-2.5 space-y-2 ${
            floorUnitStillExact
              ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30'
              : 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25'
          }`}
        >
          <p
            className={`font-semibold leading-snug ${
              floorUnitStillExact
                ? 'text-emerald-800 dark:text-emerald-300'
                : 'text-amber-800 dark:text-amber-300'
            }`}
          >
            {floorUnitStillExact
              ? '✓ Gotowy egzemplarz od ręki — odbiór natychmiast'
              : `Zamówienie do produkcji · oczekiwanie ${factoryLeadTimeLabel}`}
          </p>
          {stockInfo.inStockUnits.length > 0 && (
            <div className="space-y-1">
              {stockInfo.inStockUnits.map((unit) => {
                const isSelected = floorUnitStillExact && selectedFloorUnitId === unit.unitId;
                return (
                  <button
                    key={unit.unitId}
                    type="button"
                    onClick={() => handleSelectFloorUnit(unit)}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-400'
                    }`}
                  >
                    <span className="text-[11px] font-medium truncate">{unit.label}</span>
                    <span className="font-mono text-[11px] font-bold shrink-0">
                      {isSelected ? 'Od ręki ✓' : 'Od ręki'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => void handleConfirmAction()}
        className={`w-full min-h-[46px] rounded-xl active:scale-[0.99] px-4 py-3 text-sm font-semibold text-white transition-all cursor-pointer ${
          isRetrofit || floorUnitStillExact
            ? 'bg-emerald-600 hover:bg-emerald-700'
            : 'bg-sky-600 hover:bg-sky-700'
        }`}
      >
        {isRetrofit
          ? `Zatwierdź doposażenie (${formatPLN(configSubtotal)})`
          : !floorUnitStillExact
            ? financingMode === 'credit'
              ? `Zamów na raty (${factoryLeadTimeLabel})`
              : financingMode === 'leasing'
                ? `Zamów w leasingu (${factoryLeadTimeLabel})`
                : `Zamów do produkcji (${factoryLeadTimeLabel})`
            : financingMode === 'credit'
              ? `Kup od ręki na raty (${formatPLN(financingSummary.downPaymentPln)})`
              : financingMode === 'leasing'
                ? `Odbierz w leasingu od ręki (${formatPLN(financingSummary.downPaymentPln)})`
                : `Kup od ręki za ${formatPLN(configSubtotal)}`}
      </button>

      {!photosComplete && (
        <p className="text-[11px] text-amber-700 dark:text-amber-400 leading-snug">
          Konfiguracja pojazdu nie jest jeszcze kompletna: dodaj oba prywatne zdjęcia z galerii (widok 2D z góry i wnętrze POV).
        </p>
      )}
    </div>
  );

  return (
    <div className="space-y-4 sm:space-y-5 pb-24 lg:pb-8 overflow-x-hidden">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToShowroom}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Powrót do salonu</span>
          </button>
          <div className="min-w-0">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {isRetrofit ? 'Doposażenie pojazdu z garażu' : 'Uniwersalny konfigurator'} · {model.brand} · {model.segment}
            </p>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100 truncate">
              {model.brand} {model.model}
              {isRetrofit && ownedCar ? ` (${ownedCar.plateNumber})` : ''}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(model.id)}
              className={`min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                isFavorite
                  ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Zamknij konfigurator"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.ok
              ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
              : 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer opacity-70 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Section Navigation (Responsive Grid/Scroll without page horizontal overflow) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5">
        {SECTION_TABS.map((t) => {
          const Icon = t.icon;
          const active = section === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id)}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Main 12-Col Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT 8 COLS: Visual Preview + Active Config Section */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {/* Live Preview Stage */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="p-3 sm:p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-400 tabular-nums">
                <span className="inline-block w-3.5 h-3.5 rounded border border-slate-300 dark:border-slate-600" style={{ backgroundColor: paintHex }} />
                <span className="font-medium text-slate-900 dark:text-slate-100">{paintName}</span>
                <span>·</span>
                <span>{selectedEngine?.hp ?? model.baseHp} KM</span>
                <span>·</span>
                <span>{selectedDrive?.id}</span>
                <span>·</span>
                <span>{selectedExhaust?.shortLabel}</span>
              </div>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                ID: {photoVehicleId}
              </span>
            </div>
            <div className="p-2 sm:p-3 space-y-3">
              <Car2DViewer
                config={previewConfig}
                scenery={isRetrofit && ownedCar ? ownedCar.scenery : 'showroom'}
                year={isRetrofit && ownedCar ? ownedCar.year : 2026}
                plateNumber={isRetrofit && ownedCar ? ownedCar.plateNumber : 'KONFIG PL'}
              />
              <EngineSoundPreviewBar
                car={
                  isRetrofit && ownedCar
                    ? { ...ownedCar, config: previewConfig }
                    : {
                        id: `preview_cfg_${model.id}`,
                        source: 'showroom',
                        year: 2026,
                        mileageKm: 0,
                        purchasePrice: model.basePrice,
                        currentValue: model.basePrice,
                        monthlyUpkeep: 0,
                        acquiredDate: save.currentDate,
                        techPct: 100,
                        scenery: 'showroom',
                        plateNumber: 'KONFIG PL',
                        config: previewConfig,
                      }
                }
                venue={isRetrofit ? 'garage' : 'showroom'}
                compact
              />
            </div>
          </div>

          {/* Active Section Content */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-5">
            {/* A. NADWOZIE I LAKIER */}
            {section === 'body' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Nadwozie, lakier i felgi
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Wybierz wykończenie lakieru, kolor z palety lub ustaw własny kod HEX / RGB.
                  </p>
                </div>

                {/* Finish Selector */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(Object.keys(PAINT_FINISH_META) as PaintFinishType[]).map((fKey) => {
                    const meta = PAINT_FINISH_META[fKey];
                    const active = paintFinish === fKey;
                    return (
                      <button
                        key={fKey}
                        type="button"
                        onClick={() => setPaintFinish(fKey)}
                        className={`min-h-[48px] rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <p className="text-xs font-semibold truncate">{meta.label}</p>
                        <p className={`text-[11px] font-mono tabular-nums ${active ? 'opacity-80' : 'text-slate-500 dark:text-slate-400'}`}>
                          {meta.surcharge > 0 ? `+${formatPLN(meta.surcharge)}` : 'W cenie'}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Swatch Grid */}
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
                  {UNIVERSAL_PAINT_COLORS.map((sw) => {
                    const active = paintHex.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => {
                          setPaintHex(sw.hex);
                          setCustomHexInput(sw.hex);
                          setPaintName(`${sw.name} (${PAINT_FINISH_META[paintFinish].label})`);
                        }}
                        className={`flex flex-col items-center gap-1.5 rounded-lg border p-2 transition-all cursor-pointer ${
                          active
                            ? 'border-slate-900 dark:border-slate-100 bg-slate-100 dark:bg-slate-800'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                        }`}
                      >
                        <span
                          className="w-8 h-8 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span className="text-[11px] text-slate-700 dark:text-slate-300 truncate w-full text-center">
                          {sw.name}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Custom HEX / RGB Picker */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Własny kolor (HEX)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={/^#[0-9a-fA-F]{6}$/.test(paintHex) ? paintHex : '#14171d'}
                        onChange={(e) => handleApplyCustomHex(e.target.value)}
                        className="h-11 w-14 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent p-0.5"
                      />
                      <input
                        type="text"
                        value={customHexInput}
                        onChange={(e) => handleApplyCustomHex(e.target.value)}
                        placeholder="#1D4ED8"
                        className="flex-1 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 font-mono text-sm text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      RGB ({rgb.r}, {rgb.g}, {rgb.b})
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {(['r', 'g', 'b'] as const).map((ch) => (
                        <input
                          key={ch}
                          type="number"
                          min={0}
                          max={255}
                          value={rgb[ch]}
                          onChange={(e) => {
                            const val = Math.max(0, Math.min(255, Number(e.target.value) || 0));
                            const nextHex = rgbToHex(
                              ch === 'r' ? val : rgb.r,
                              ch === 'g' ? val : rgb.g,
                              ch === 'b' ? val : rgb.b
                            );
                            handleApplyCustomHex(nextHex);
                          }}
                          className="min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 font-mono text-xs text-slate-900 dark:text-slate-100 text-center"
                          aria-label={ch.toUpperCase()}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Wheels */}
                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Rozmiar i wzór felg</h4>
                  <div className="flex flex-wrap gap-2">
                    {availableWheelSizes.map((ws) => (
                      <button
                        key={ws.sizeInch}
                        type="button"
                        onClick={() => setWheelSizeInch(ws.sizeInch)}
                        className={`min-h-[44px] rounded-lg border px-3.5 text-xs font-semibold cursor-pointer tabular-nums ${
                          wheelSizeInch === ws.sizeInch
                            ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {ws.label} {ws.price > 0 ? `(+${formatPLN(ws.price)})` : ''}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {availableWheelPatterns.map((wp) => {
                      const active = wheelPatternId === wp.id;
                      return (
                        <button
                          key={wp.id}
                          type="button"
                          onClick={() => setWheelPatternId(wp.id)}
                          className={`min-h-[56px] flex items-center gap-3 rounded-lg border px-3 py-2 text-left cursor-pointer ${
                            active
                              ? 'border-slate-900 dark:border-slate-100 bg-slate-100 dark:bg-slate-800'
                              : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          }`}
                        >
                          <Wheel2DPreview
                            sizeInch={selectedWheelSize?.sizeInch ?? wheelSizeInch}
                            wheelHex={selectedWheelFinish?.hex ?? '#cbd5e1'}
                            wheelStyle={wp.spokeStyle}
                            caliperHex={caliperHex}
                            sizePx={38}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">{wp.name}</p>
                            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              {wp.price > 0 ? `+${formatPLN(wp.price)}` : '0 zł'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {availableWheelFinishes.map((wf) => (
                      <button
                        key={wf.id}
                        type="button"
                        onClick={() => setWheelFinishId(wf.id)}
                        className={`min-h-[40px] inline-flex items-center gap-2 rounded-lg border px-3 text-xs cursor-pointer ${
                          wheelFinishId === wf.id
                            ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full border border-black/20" style={{ backgroundColor: wf.hex }} />
                        <span>{wf.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Interior Upholstery & Calipers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Tapicerka wnętrza</h4>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {availableUpholsteries.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => setUpholsteryId(u.id)}
                          className={`w-full min-h-[42px] flex items-center justify-between gap-2 rounded-lg border px-3 text-xs cursor-pointer ${
                            upholsteryId === u.id
                              ? 'border-slate-900 dark:border-slate-100 bg-slate-100 dark:bg-slate-800 font-semibold'
                              : 'border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span className="w-4 h-4 rounded border border-black/20 shrink-0" style={{ backgroundColor: u.hex }} />
                            <span className="truncate text-slate-900 dark:text-slate-100">{u.name}</span>
                          </span>
                          <span className="font-mono text-slate-500 dark:text-slate-400 shrink-0">
                            {u.price > 0 ? `+${formatPLN(u.price)}` : '0 zł'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Kolor zacisków hamulcowych</h4>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { label: 'Srebrne', hex: '#94a3b8' },
                        { label: 'Czerwone', hex: '#dc2626' },
                        { label: 'Żółte Ceramic', hex: '#facc15' },
                        { label: 'Niebieskie', hex: '#2563eb' },
                        { label: 'Zielone', hex: '#65a30d' },
                        { label: 'Czarne', hex: '#18181b' },
                      ].map((cal) => (
                        <button
                          key={cal.hex}
                          type="button"
                          onClick={() => setCaliperHex(cal.hex)}
                          className={`min-h-[40px] inline-flex items-center gap-2 rounded-lg border px-3 text-xs cursor-pointer ${
                            caliperHex.toLowerCase() === cal.hex.toLowerCase()
                              ? 'border-slate-900 dark:border-slate-100 bg-slate-100 dark:bg-slate-800 font-semibold'
                              : 'border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <span className="w-3.5 h-3.5 rounded-full border border-black/20" style={{ backgroundColor: cal.hex }} />
                          <span className="text-slate-800 dark:text-slate-200">{cal.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Under-Dash & Under-Steering-Wheel Backdrop Color / Material */}
                <div className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Tło pod deską rozdzielczą i kierownicą (kokpit)
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Zakrywa pustą przestrzeń pod deską i kierownicą, nie zasłaniając liczników ani ekranu.
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                      {selectedBackdrop.shortName} ·{' '}
                      {isRetrofit && selectedBackdropOwned
                        ? 'Posiadane (0 zł)'
                        : backdropCost > 0
                          ? `+${formatPLN(backdropCost)}`
                          : '0 zł'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-60 overflow-y-auto pr-1">
                    {UNDER_DASH_BACKDROP_CATALOG.map((opt) => {
                      const active = selectedBackdrop.id === opt.id;
                      const owned = isRetrofit && ownedCar ? isUnderDashBackdropUnlocked(ownedCar, opt.id) : opt.price === 0;
                      const swatchCss = getUnderDashBackdropCss(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setUnderDashBackdropId(opt.id)}
                          title={opt.description}
                          className={`flex items-center gap-2 rounded-lg border p-2 text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-sky-500 bg-sky-500/10 ring-1 ring-sky-400/60'
                              : 'border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'
                          }`}
                        >
                          <span
                            className="w-7 h-7 rounded-md border shrink-0 shadow-inner"
                            style={swatchCss}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {opt.shortName}
                            </p>
                            <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                              {owned ? (opt.price === 0 ? 'Standard' : 'Kupione') : `+${formatPLN(opt.price)}`}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* B. SILNIK */}
            {section === 'engine' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Jednostki napędowe kompatybilne z {model.brand} {model.model}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {isRetrofit
                      ? 'Zmiana silnika w posiadanym pojeździe odbywa się w warsztacie (doliczany koszt robocizny i czas realizacji).'
                      : 'Pokazujemy wyłącznie jednostki technicznie zgodne z tym modelem i generacją.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {compatibleEngines.map((eng) => {
                    const active = selectedEngineId === eng.id;
                    return (
                      <button
                        key={eng.id}
                        type="button"
                        onClick={() => setSelectedEngineId(eng.id)}
                        className={`w-full rounded-xl border p-4 text-left transition-colors cursor-pointer space-y-2 ${
                          active
                            ? 'border-slate-900 dark:border-slate-100 bg-slate-50 dark:bg-slate-800/80'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{eng.label}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {eng.fuelType} · {eng.displacementLabel} · {eng.gearbox}
                            </p>
                          </div>
                          <div className="text-right font-mono tabular-nums">
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                              {eng.priceDelta > 0 ? `+${formatPLN(eng.priceDelta)}` : 'W cenie'}
                            </p>
                            {isRetrofit && eng.laborCostPln > 0 && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                Montaż: +{formatPLN(eng.laborCostPln)} · {formatInstallTimePL(eng.installMinutes)}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300 pt-1 border-t border-slate-100 dark:border-slate-700/60">
                          <span>Moc: {eng.hp} KM</span>
                          <span>Moment: {eng.torqueNm} Nm</span>
                          <span>0–100: {eng.zeroToHundredSec.toFixed(1)} s</span>
                          <span>Vmax: {eng.topSpeedKmh} km/h</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* C. NAPĘD */}
            {section === 'drive' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Układ przeniesienia napędu
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Dostępne wyłącznie kompatybilne warianty napędu (FWD, RWD, AWD, 4x4) dla tego modelu.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {compatibleDrives.map((dr) => {
                    const active = selectedDriveId === dr.id;
                    const blockedRetrofit = isRetrofit && !dr.retrofitAllowed;
                    return (
                      <button
                        key={dr.id}
                        type="button"
                        disabled={blockedRetrofit}
                        onClick={() => setSelectedDriveId(dr.id)}
                        className={`rounded-xl border p-4 text-left transition-colors space-y-2 ${
                          blockedRetrofit
                            ? 'border-slate-200 dark:border-slate-800 opacity-60 cursor-not-allowed'
                            : active
                              ? 'border-slate-900 dark:border-slate-100 bg-slate-50 dark:bg-slate-800/80 cursor-pointer'
                              : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                            {dr.label}
                          </span>
                          <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 shrink-0">
                            {dr.priceDelta > 0 ? `+${formatPLN(dr.priceDelta)}` : 'W cenie'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">{dr.description}</p>
                        {isRetrofit && (
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {blockedRetrofit
                              ? `Niedostępne: ${dr.retrofitNote || 'brak technicznej możliwości konwersji'}`
                              : dr.isStock
                                ? 'Aktualny napęd w pojeździe'
                                : `Konwersja: +${formatPLN(dr.laborCostPln)} · ${formatInstallTimePL(dr.installMinutes)}`}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* D. UKŁAD WYDECHOWY */}
            {section === 'exhaust' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Układ wydechowy i brzmienie
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Wybrany układ zmienia wygląd końcówek w podglądzie oraz charakterystykę dźwięku silnika w grze.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {compatibleExhausts.map((ex) => {
                    const active = selectedExhaustId === ex.id;
                    return (
                      <div
                        key={ex.id}
                        className={`rounded-xl border p-4 transition-colors ${
                          active
                            ? 'border-slate-900 dark:border-slate-100 bg-slate-50 dark:bg-slate-800/80'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedExhaustId(ex.id);
                              playExhaustPreviewSound(ex.id);
                            }}
                            className="flex-1 text-left cursor-pointer space-y-1"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {ex.label}
                              </span>
                              {active && <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-400">{ex.soundProfile}</p>
                            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              Wygląd: {ex.visualTips}
                              {ex.hpBonus > 0 ? ` · +${ex.hpBonus} KM` : ''}
                              {isRetrofit && ex.installMinutes > 0
                                ? ` · Montaż ${formatPLN(ex.laborCostPln)} (${formatInstallTimePL(ex.installMinutes)})`
                                : ''}
                            </p>
                          </button>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => playExhaustPreviewSound(ex.id)}
                              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              Odsłuchaj
                            </button>
                            <span className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100 min-w-[82px] text-right">
                              {ex.price > 0 ? `+${formatPLN(ex.price)}` : '0 zł'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* E. OPCJONALNE SYSTEMY I WYPOSAŻENIE (18 SYSTEMÓW) */}
            {section === 'systems' && (
              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Opcjonalne systemy i wyposażenie (18 pozycji)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Systemy oznaczone jako „FABRYCZNE” / „Zamontowano” nie są ponownie doliczane do ceny.
                  </p>
                </div>

                {(['Bezpieczeństwo i ADAS', 'Światła i widoczność', 'Komfort', 'Multimedia i technologia'] as const).map(
                  (cat) => {
                    const items = OPTIONAL_EQUIPMENT_SYSTEMS.filter((s) => s.category === cat);
                    return (
                      <div key={cat} className="space-y-2.5">
                        <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 pb-1 border-b border-slate-100 dark:border-slate-800">
                          {cat}
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {items.map((sys) => {
                            const status = systemStatuses[sys.id];
                            const checked = selectedSystemIds.includes(sys.id);
                            return (
                              <button
                                key={sys.id}
                                type="button"
                                disabled={status !== 'available'}
                                onClick={() => handleToggleSystem(sys.id)}
                                className={`rounded-xl border p-3.5 text-left transition-colors space-y-1.5 ${
                                  status === 'factory'
                                    ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 cursor-default'
                                    : status === 'unavailable'
                                      ? 'border-slate-200 dark:border-slate-800 opacity-55 cursor-not-allowed'
                                      : checked
                                        ? 'border-slate-900 dark:border-slate-100 bg-slate-100 dark:bg-slate-800 cursor-pointer'
                                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 cursor-pointer'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                                    {sys.name}
                                  </span>
                                  {status === 'factory' ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      {isRetrofit ? 'Zamontowano' : 'FABRYCZNE'}
                                    </span>
                                  ) : status === 'unavailable' ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 shrink-0">
                                      <CircleSlash className="w-3.5 h-3.5" />
                                      NIEDOSTĘPNE
                                    </span>
                                  ) : (
                                    <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-400 shrink-0">
                                      {checked ? 'Wybrano ✓' : 'MOŻLIWE'}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                                  {sys.description}
                                </p>
                                <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                  {status === 'factory'
                                    ? '0 zł (w pojeździe)'
                                    : status === 'unavailable'
                                      ? isRetrofit &&
                                        ownedCar &&
                                        (ownedCar.source === 'olx' ||
                                          (ownedCar.config?.modelId || '').startsWith('used_')) &&
                                        sys.category === 'Bezpieczeństwo i ADAS'
                                        ? 'Niedostępne — brak możliwości dokupienia systemów bezpieczeństwa w pojeździe używanym'
                                        : 'Brak technicznej możliwości montażu w tym modelu'
                                      : `+${formatPLN(sys.price)} · robocizna ${formatPLN(sys.laborCostPln)} · ${formatInstallTimePL(sys.installMinutes)}`}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            )}

            {/* F. UBEZPIECZENIE */}
            {section === 'insurance' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                      Ubezpieczenie pojazdu
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Osobna sekcja ochrony — aktywne polisy nie są nigdy naliczane ponownie.
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5">
                    {([1, 12] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setSelectedInsurancePeriod(m)}
                        className={`min-h-[38px] rounded-md px-3 text-xs font-semibold cursor-pointer ${
                          selectedInsurancePeriod === m
                            ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {m === 12 ? '12 mies.' : '1 mies.'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {UNIVERSAL_INSURANCE_OPTIONS.map((ins) => {
                    const price = computeInsurancePrice(ins.id, vehicleValueForIns, selectedInsurancePeriod, isSportOrPerf);
                    const ownedStatus =
                      isRetrofit && ownedCar
                        ? isInsuranceAddonActive(ownedCar, ins.id, save.currentDate)
                        : { active: false };
                    const selectedForBuy = selectedPurchaseInsurance.includes(ins.id);

                    return (
                      <div
                        key={ins.id}
                        className={`rounded-xl border p-4 space-y-2 ${
                          ownedStatus.active || selectedForBuy
                            ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-0.5">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {ins.name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Ubezpieczyciel: {ins.insurer} · Okres: {selectedInsurancePeriod} mies.
                            </p>
                          </div>
                          <span className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                            {formatPLN(price)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">{ins.coverageSummary}</p>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          {isRetrofit && ownedCar ? (
                            ownedStatus.active ? (
                              <>
                                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                  Aktywna do {ownedStatus.paidUntilDate || '—'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleBuyOrExtendInsuranceForOwned(ins.id, true)}
                                  className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                >
                                  Przedłuż o {selectedInsurancePeriod} mies. ({formatPLN(price)})
                                </button>
                              </>
                            ) : (
                              <>
                                <span className="text-xs text-slate-500">Nieaktywna</span>
                                <button
                                  type="button"
                                  onClick={() => handleBuyOrExtendInsuranceForOwned(ins.id, false)}
                                  className="min-h-[40px] rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3.5 text-xs font-semibold cursor-pointer"
                                >
                                  Wykup polisę ({formatPLN(price)})
                                </button>
                              </>
                            )
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPurchaseInsurance((prev) =>
                                  prev.includes(ins.id)
                                    ? prev.filter((x) => x !== ins.id)
                                    : [...prev, ins.id]
                                );
                              }}
                              className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold cursor-pointer ${
                                selectedForBuy
                                  ? 'bg-emerald-600 text-white'
                                  : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {selectedForBuy ? 'Dodano do pakietu zakupu' : 'Dodaj do zakupu'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* G. FINANSOWANIE */}
            {section === 'financing' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Finansowanie pojazdu
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Gotówka, kredyt samochodowy oraz leasing powiązane z Twoim kontem bankowym i historią BIK ({save.creditScore ?? 0} pkt).
                  </p>
                </div>

                {isRetrofit && ownedCar && ownedCar.financingType && ownedCar.financingType !== 'cash' && (
                  <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                    <p className="font-semibold">
                      Aktywna umowa finansowania: {ownedCar.financingType === 'leasing' ? 'Leasing' : 'Kredyt samochodowy'}
                    </p>
                    <p>
                      {ownedCar.financingType === 'leasing'
                        ? `Rata: ${formatPLN(ownedCar.leasingMonthly ?? 0)} / mies. · Pozostało rat: ${ownedCar.leasingMonthsLeft ?? 0} · Wykup: ${formatPLN(ownedCar.leasingBuyoutPrice ?? 0)}`
                        : 'Pojazd jest już objęty umową kredytową. Nie można otworzyć drugiego finansowania dla tego samego auta.'}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2">
                  {([
                    { id: 'cash' as const, label: 'Gotówka / Przelew' },
                    { id: 'credit' as const, label: 'Kredyt auto' },
                    { id: 'leasing' as const, label: 'Leasing' },
                  ]).map((fm) => (
                    <button
                      key={fm.id}
                      type="button"
                      disabled={isRetrofit && fm.id !== 'cash'}
                      onClick={() => setFinancingMode(fm.id)}
                      className={`min-h-[44px] rounded-lg border px-2 text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        financingMode === fm.id
                          ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {fm.label}
                    </button>
                  ))}
                </div>

                {financingMode === 'credit' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <label className="space-y-1 text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Wkład własny: {creditDownPct}%</span>
                      <input
                        type="range"
                        min={10}
                        max={60}
                        step={5}
                        value={creditDownPct}
                        onChange={(e) => setCreditDownPct(Number(e.target.value))}
                        className="w-full"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Okres spłaty: {creditTermMonths} mies.</span>
                      <input
                        type="range"
                        min={12}
                        max={84}
                        step={12}
                        value={creditTermMonths}
                        onChange={(e) => setCreditTermMonths(Number(e.target.value))}
                        className="w-full"
                      />
                    </label>
                  </div>
                )}

                {financingMode === 'leasing' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <label className="space-y-1 text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Opłata początkowa: {leasingInitialPct}%</span>
                      <input
                        type="range"
                        min={10}
                        max={45}
                        step={5}
                        value={leasingInitialPct}
                        onChange={(e) => setLeasingInitialPct(Number(e.target.value))}
                        className="w-full"
                      />
                    </label>
                    <div className="flex gap-2 items-end">
                      {([24, 36, 48] as const).map((tm) => (
                        <button
                          key={tm}
                          type="button"
                          onClick={() => setLeasingTermMonths(tm)}
                          className={`flex-1 min-h-[42px] rounded-lg border text-xs font-semibold cursor-pointer ${
                            leasingTermMonths === tm
                              ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                              : 'border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {tm} mies.
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Cena pojazdu z konfiguracją</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{formatPLN(configSubtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">
                      {financingMode === 'leasing' ? 'Opłata początkowa' : 'Wkład własny'}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{formatPLN(financingSummary.downPaymentPln)}</span>
                  </div>
                  {financingMode !== 'cash' && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Kwota finansowania</span>
                        <span className="font-mono text-slate-900 dark:text-slate-100">{formatPLN(financingSummary.financedPln)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Oprocentowanie / RRSO</span>
                        <span className="font-mono text-slate-900 dark:text-slate-100">
                          {financingSummary.aprPct}% / {financingSummary.rrsoPct}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Miesięczna rata</span>
                        <span className="font-mono font-bold text-sky-700 dark:text-sky-400">
                          {formatPLN(financingSummary.monthlyInstallmentPln)} / mies.
                        </span>
                      </div>
                      {financingMode === 'leasing' && (
                        <div className="flex justify-between">
                          <span className="text-slate-500">Wykup końcowy</span>
                          <span className="font-mono text-slate-900 dark:text-slate-100">{formatPLN(financingSummary.buyoutPln)}</span>
                        </div>
                      )}
                      <div className="flex justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">Całkowity koszt finansowania</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{formatPLN(financingSummary.totalCostPln)}</span>
                      </div>
                    </>
                  )}
                  {!financingSummary.eligible && financingSummary.blockReason && (
                    <p className="pt-2 flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-medium">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>{financingSummary.blockReason}</span>
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* H. PRYWATNE ZDJĘCIA Z GALERII TELEFONU (2 OBOWIĄZKOWE SLOTY) */}
            {section === 'photos' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Prywatne zdjęcia pojazdu z galerii telefonu
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Zdjęcia są zapisywane lokalnie i przypisane wyłącznie do unikalnego ID tego pojazdu ({photoVehicleId}).
                  </p>
                </div>

                {/* Hidden System Photo Picker Inputs */}
                <input
                  ref={topDownInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/*"
                  className="hidden"
                  onChange={(e) => {
                    void handlePhotoPicked('top_down', e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <input
                  ref={cockpitInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/*"
                  className="hidden"
                  onChange={(e) => {
                    void handlePhotoPicked('cockpit', e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Slot 1: Top-down 2D */}
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Zdjęcie 1 – Zewnętrzne 2D (lot ptaka)
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Dokładnie z góry, grafika 2D bez tła (najlepiej PNG z przezroczystością).
                      </p>
                    </div>
                    <div className="h-44 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-center overflow-hidden p-2">
                      {topDownPhoto ? (
                        <img
                          src={topDownPhoto.dataUrl}
                          alt="Zewnętrzne 2D"
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <div className="text-center text-xs text-slate-400 space-y-1">
                          <ImagePlus className="w-6 h-6 mx-auto opacity-70" />
                          <p>Brak zdjęcia 2D z góry</p>
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={photoBusy === 'top_down'}
                        onClick={() => topDownInputRef.current?.click()}
                        className="min-h-[42px] rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
                      >
                        {topDownPhoto ? 'Zmień zdjęcie' : 'Dodaj z galerii'}
                      </button>
                      <button
                        type="button"
                        disabled={!topDownPhoto}
                        onClick={() =>
                          topDownPhoto &&
                          setPreviewLightbox({ title: 'Zdjęcie 1 – Zewnętrzne 2D', url: topDownPhoto.dataUrl })
                        }
                        className="min-h-[42px] inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Podgląd
                      </button>
                    </div>
                    {topDownPhoto && (
                      <button
                        type="button"
                        onClick={() => void handleRemovePhoto('top_down')}
                        className="w-full min-h-[38px] inline-flex items-center justify-center gap-1 rounded-lg border border-rose-200 dark:border-rose-900/60 text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Usuń zdjęcie
                      </button>
                    )}
                  </div>

                  {/* Slot 2: Interior POV */}
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Zdjęcie 2 – Wnętrze POV
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Perspektywa kierowcy: kierownica, deska, zegary, ekran i konsola środkowa.
                      </p>
                    </div>
                    <div className="h-44 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-center overflow-hidden p-2">
                      {cockpitPhoto ? (
                        <img
                          src={cockpitPhoto.dataUrl}
                          alt="Wnętrze POV"
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <div className="text-center text-xs text-slate-400 space-y-1">
                          <Camera className="w-6 h-6 mx-auto opacity-70" />
                          <p>Brak zdjęcia wnętrza POV</p>
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={photoBusy === 'cockpit'}
                        onClick={() => cockpitInputRef.current?.click()}
                        className="min-h-[42px] rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
                      >
                        {cockpitPhoto ? 'Zmień zdjęcie' : 'Dodaj z galerii'}
                      </button>
                      <button
                        type="button"
                        disabled={!cockpitPhoto}
                        onClick={() =>
                          cockpitPhoto &&
                          setPreviewLightbox({ title: 'Zdjęcie 2 – Wnętrze POV', url: cockpitPhoto.dataUrl })
                        }
                        className="min-h-[42px] inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Podgląd
                      </button>
                    </div>
                    {cockpitPhoto && (
                      <button
                        type="button"
                        onClick={() => void handleRemovePhoto('cockpit')}
                        className="w-full min-h-[38px] inline-flex items-center justify-center gap-1 rounded-lg border border-rose-200 dark:border-rose-900/60 text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Usuń zdjęcie
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT 4 COLS: Sticky Desktop Summary */}
        <div className="hidden lg:block lg:col-span-4 lg:sticky lg:top-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          {renderSummaryBlock()}
        </div>
      </div>

      {/* Android Mobile Sticky Bottom Summary Bar */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 py-2.5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMobileSummaryOpen(true)}
            className="text-left cursor-pointer min-w-0"
          >
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isRetrofit ? 'Doposażenie' : 'Łączny koszt'} · zobacz szczegóły
            </p>
            <p className="font-mono text-base font-bold tabular-nums text-slate-900 dark:text-slate-100 truncate">
              {formatPLN(isRetrofit ? configSubtotal : grandTotal)}
            </p>
          </button>
          <button
            type="button"
            onClick={() => void handleConfirmAction()}
            className="min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 text-xs font-semibold text-white shrink-0 cursor-pointer"
          >
            {isRetrofit
              ? 'Zatwierdź'
              : floorUnitStillExact
                ? 'Kup od ręki'
                : 'Zamów'}
          </button>
        </div>
      </div>

      {/* Mobile Summary Sheet */}
      {mobileSummaryOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/60" onClick={() => setMobileSummaryOpen(false)}>
          <div
            className="w-full max-h-[82vh] overflow-y-auto rounded-t-2xl bg-white dark:bg-slate-900 p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setMobileSummaryOpen(false)}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderSummaryBlock(true)}
          </div>
        </div>
      )}

      {/* Photo Lightbox Preview */}
      {previewLightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewLightbox(null)}
        >
          <div
            className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-950 p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="text-sm font-semibold">{previewLightbox.title}</span>
              <button type="button" onClick={() => setPreviewLightbox(null)} className="cursor-pointer p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={previewLightbox.url}
              alt={previewLightbox.title}
              className="w-full max-h-[70vh] object-contain rounded-lg bg-slate-900"
            />
          </div>
        </div>
      )}
    </div>
  );
};
