import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Building2,
  Car,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Gauge,
  Landmark,
  Palette,
  Shield,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  AcInsuranceTier,
  CarExhaustStyle,
  CarSpoilerStyle,
  CarWindowTintPct,
  OwnedCar,
} from '../game/cars';
import { formatPLN } from '../game/catalog';
import {
  AC_INSURANCE_TIERS,
  ALL_WARRANTY_TABLE_BRANDS,
  BRAND_WARRANTY_SPECS,
  calculateMechanicQueueInfo,
  computeChipTunedHp,
  formatServiceDuration,
  getCarWarrantyStatus,
  getEffectiveMonthlyAcPremium,
  getWarrantyExtensionOffers,
  isCarInWorkshopQueue,
  quoteRepairForCar,
  TUNING_MODS_CATALOG,
  TUNING_PAINT_PRESETS,
  TUNING_WHEEL_PRESETS,
} from '../game/carService';
import {
  extendCarWarranty,
  runCarDiagnosticTestFault,
  submitMechanicServiceOrder,
  upgradeCarAcTier,
} from '../game/engine';
import { MechanicFacilityType, MechanicTuningPatch, SaveGame } from '../game/types';
import { resolveVehiclePhysicsSpec } from '../game/vehiclePhysics';
import { Car2DViewer } from './Car2DViewer';

export interface AutoCentrumModalProps {
  isOpen: boolean;
  onClose: () => void;
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  initialCarId?: string | null;
  initialTab?: 'mechanic' | 'tuning' | 'warranty' | 'insurance';
  initialFacility?: MechanicFacilityType;
  initialToast?: { type: 'ok' | 'err'; text: string } | null;
}

export const AutoCentrumModal: React.FC<AutoCentrumModalProps> = ({
  isOpen,
  onClose,
  save,
  onUpdateSave,
  initialCarId,
  initialTab = 'mechanic',
  initialFacility = 'aso_centrum',
  initialToast = null,
}) => {
  const [activeTab, setActiveTab] = useState<'mechanic' | 'tuning' | 'warranty' | 'insurance'>(
    initialTab
  );
  const [facilityType, setFacilityType] = useState<MechanicFacilityType>(initialFacility);
  const [payMethod, setPayMethod] = useState<'bank' | 'cash'>('bank');
  const [isExpressPriority, setIsExpressPriority] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(initialToast);

  const availableCars = useMemo(
    () => (save.ownedCars || []).filter((c) => !c.confiscatedByPolice),
    [save.ownedCars]
  );

  const [selectedCarId, setSelectedCarId] = useState<string>(
    initialCarId || save.selectedCarId || availableCars[0]?.id || ''
  );

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setFacilityType(initialFacility);
    setToast(initialToast);
    const targetId = initialCarId || save.selectedCarId || availableCars[0]?.id || '';
    setSelectedCarId(targetId);
  }, [isOpen, initialTab, initialFacility, initialCarId, initialToast, save.selectedCarId, availableCars]);

  const selectedCar: OwnedCar | null = useMemo(
    () => availableCars.find((c) => c.id === selectedCarId) ?? availableCars[0] ?? null,
    [availableCars, selectedCarId]
  );

  // Repair selection state
  const [selectedFaultIds, setSelectedFaultIds] = useState<string[]>([]);
  const [repairFullOverhaul, setRepairFullOverhaul] = useState<boolean>(true);

  useEffect(() => {
    if (!selectedCar) return;
    setSelectedFaultIds((selectedCar.faults || []).map((f) => f.id));
    setRepairFullOverhaul(true);
  }, [selectedCar?.id]);

  // Tuning draft state
  const [draftChipStage, setDraftChipStage] = useState<0 | 1 | 2 | 3>(0);
  const [draftTintPct, setDraftTintPct] = useState<CarWindowTintPct>(0);
  const [draftSpoiler, setDraftSpoiler] = useState<CarSpoilerStyle>('none');
  const [draftExhaust, setDraftExhaust] = useState<CarExhaustStyle>('stock');
  const [draftAeroKit, setDraftAeroKit] = useState<boolean>(false);
  const [draftLowered, setDraftLowered] = useState<boolean>(false);
  const [draftBlackPack, setDraftBlackPack] = useState<boolean>(false);
  const [draftWheelPresetId, setDraftWheelPresetId] = useState<string | null>(null);
  const [draftPaintPresetId, setDraftPaintPresetId] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedCar) return;
    setDraftChipStage(selectedCar.config.chipTuningStage ?? 0);
    setDraftTintPct(selectedCar.config.windowTintPct ?? 0);
    setDraftSpoiler(selectedCar.config.spoilerStyle ?? 'none');
    setDraftExhaust(selectedCar.config.exhaustStyle ?? 'stock');
    setDraftAeroKit(Boolean(selectedCar.config.aeroBodyKit));
    setDraftLowered(Boolean(selectedCar.config.isLowered));
    setDraftBlackPack(Boolean(selectedCar.config.blackPack));
    setDraftWheelPresetId(null);
    setDraftPaintPresetId(null);
  }, [selectedCar?.id]);

  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = save.cashBalance || 0;

  const activeOrder = selectedCar ? isCarInWorkshopQueue(save, selectedCar.id) : undefined;
  const queueInfo = calculateMechanicQueueInfo(save, facilityType);
  const acSpec = selectedCar
    ? AC_INSURANCE_TIERS[selectedCar.acTier ?? 'standard']
    : AC_INSURANCE_TIERS.standard;
  const hasFreeVipExpress = Boolean(selectedCar?.acPolicyActive && acSpec.freeExpressPriorityQueue);

  // Repair quote
  const chosenFaults = selectedCar
    ? (selectedCar.faults || []).filter((f) => selectedFaultIds.includes(f.id))
    : [];
  const repairQuote =
    selectedCar && (repairFullOverhaul || chosenFaults.length > 0)
      ? quoteRepairForCar(
          selectedCar,
          repairFullOverhaul ? selectedCar.faults || [] : chosenFaults,
          facilityType,
          save.currentDate,
          repairFullOverhaul
        )
      : null;

  const repairExpressFee =
    repairQuote && isExpressPriority && !hasFreeVipExpress && queueInfo.queueWaitMinutes > 0
      ? Math.max(150, Math.round(repairQuote.finalCost * 0.35))
      : 0;
  const repairTotalWithExpress = (repairQuote?.finalCost ?? 0) + repairExpressFee;

  // Tuning delta computation
  const tuningSummary = useMemo(() => {
    if (!selectedCar) {
      return { modIds: [] as string[], patch: {} as MechanicTuningPatch, price: 0, minutes: 0 };
    }
    const modIds: string[] = [];
    const patch: MechanicTuningPatch = {};
    let price = 0;
    let minutes = 0;

    if (draftTintPct !== (selectedCar.config.windowTintPct ?? 0)) {
      const m = TUNING_MODS_CATALOG.find((x) => x.patch.windowTintPct === draftTintPct);
      if (m) {
        modIds.push(m.id);
        patch.windowTintPct = draftTintPct;
        price += m.price;
        minutes += m.durationMinutes;
      }
    }
    if (draftChipStage > (selectedCar.config.chipTuningStage ?? 0)) {
      const m = TUNING_MODS_CATALOG.find((x) => x.patch.chipTuningStage === draftChipStage);
      if (m) {
        modIds.push(m.id);
        patch.chipTuningStage = draftChipStage;
        price += m.price;
        minutes += m.durationMinutes;
      }
    }
    if (draftSpoiler !== (selectedCar.config.spoilerStyle ?? 'none')) {
      const m = TUNING_MODS_CATALOG.find((x) => x.patch.spoilerStyle === draftSpoiler);
      if (m) {
        modIds.push(m.id);
        patch.spoilerStyle = draftSpoiler;
        price += m.price;
        minutes += m.durationMinutes;
      }
    }
    if (draftExhaust !== (selectedCar.config.exhaustStyle ?? 'stock') && draftExhaust !== 'stock') {
      const m = TUNING_MODS_CATALOG.find((x) => x.patch.exhaustStyle === draftExhaust);
      if (m) {
        modIds.push(m.id);
        patch.exhaustStyle = draftExhaust;
        price += m.price;
        minutes += m.durationMinutes;
      }
    }
    if (draftAeroKit && !selectedCar.config.aeroBodyKit) {
      const m = TUNING_MODS_CATALOG.find((x) => x.id === 'aero_bodykit');
      if (m) {
        modIds.push(m.id);
        patch.aeroBodyKit = true;
        price += m.price;
        minutes += m.durationMinutes;
      }
    }
    if (draftLowered && !selectedCar.config.isLowered) {
      const m = TUNING_MODS_CATALOG.find((x) => x.id === 'lowered_coilovers');
      if (m) {
        modIds.push(m.id);
        patch.isLowered = true;
        price += m.price;
        minutes += m.durationMinutes;
      }
    }
    if (draftBlackPack && !selectedCar.config.blackPack) {
      const m = TUNING_MODS_CATALOG.find((x) => x.id === 'black_pack_mod');
      if (m) {
        modIds.push(m.id);
        patch.blackPack = true;
        price += m.price;
        minutes += m.durationMinutes;
      }
    }
    if (draftWheelPresetId) {
      const w = TUNING_WHEEL_PRESETS.find((x) => x.id === draftWheelPresetId);
      if (w) {
        modIds.push(w.id);
        patch.wheelStyle = w.spokeStyle;
        patch.wheelHex = w.hex;
        patch.wheelSizeInch = w.sizeInch;
        price += w.price;
        minutes += 95;
      }
    }
    if (draftPaintPresetId) {
      const p = TUNING_PAINT_PRESETS.find((x) => x.id === draftPaintPresetId);
      if (p) {
        modIds.push(p.id);
        patch.paintHex = p.hex;
        patch.paintName = p.name;
        patch.isMattePaint = p.isMatte;
        price += p.price;
        minutes += 320;
      }
    }

    return { modIds, patch, price, minutes };
  }, [
    selectedCar,
    draftTintPct,
    draftChipStage,
    draftSpoiler,
    draftExhaust,
    draftAeroKit,
    draftLowered,
    draftBlackPack,
    draftWheelPresetId,
    draftPaintPresetId,
  ]);

  const tuningExpressFee =
    tuningSummary.price > 0 && isExpressPriority && !hasFreeVipExpress && queueInfo.queueWaitMinutes > 0
      ? Math.max(150, Math.round(tuningSummary.price * 0.35))
      : 0;

  // Live preview car configuration for Studio Tuningu
  const previewConfig = useMemo(() => {
    if (!selectedCar) return null;
    const stockHp = selectedCar.config.baseStockHp ?? selectedCar.config.hp;
    const wheelPreset = draftWheelPresetId
      ? TUNING_WHEEL_PRESETS.find((w) => w.id === draftWheelPresetId)
      : null;
    const paintPreset = draftPaintPresetId
      ? TUNING_PAINT_PRESETS.find((p) => p.id === draftPaintPresetId)
      : null;
    return {
      ...selectedCar.config,
      hp: computeChipTunedHp(stockHp, draftChipStage),
      chipTuningStage: draftChipStage,
      windowTintPct: draftTintPct,
      spoilerStyle: draftSpoiler,
      exhaustStyle: draftExhaust,
      aeroBodyKit: draftAeroKit,
      isLowered: draftLowered,
      blackPack: draftBlackPack,
      wheelStyle: wheelPreset?.spokeStyle ?? selectedCar.config.wheelStyle,
      wheelHex: wheelPreset?.hex ?? selectedCar.config.wheelHex,
      wheelSizeInch: wheelPreset?.sizeInch ?? selectedCar.config.wheelSizeInch,
      paintHex: paintPreset?.hex ?? selectedCar.config.paintHex,
      paintName: paintPreset?.name ?? selectedCar.config.paintName,
      isMattePaint: paintPreset ? paintPreset.isMatte : selectedCar.config.isMattePaint,
    };
  }, [
    selectedCar,
    draftChipStage,
    draftTintPct,
    draftSpoiler,
    draftExhaust,
    draftAeroKit,
    draftLowered,
    draftBlackPack,
    draftWheelPresetId,
    draftPaintPresetId,
  ]);

  const stockPhysPreview = useMemo(
    () => (selectedCar ? resolveVehiclePhysicsSpec({ car: selectedCar }) : null),
    [selectedCar]
  );

  const tunedPhysPreview = useMemo(() => {
    if (!selectedCar || !previewConfig) return null;
    return resolveVehiclePhysicsSpec({
      car: selectedCar,
      config: {
        ...previewConfig,
        torqueNm: undefined,
        topSpeedKmh: undefined,
        massKg: undefined,
      },
      chipTuningStage: draftChipStage,
    });
  }, [selectedCar, previewConfig, draftChipStage]);

  const warrantyStatus = selectedCar ? getCarWarrantyStatus(selectedCar, save.currentDate) : null;
  const warrantyOffers = selectedCar
    ? getWarrantyExtensionOffers(selectedCar, save.currentDate)
    : [];

  if (!isOpen) return null;

  const handleSubmitRepair = () => {
    if (!selectedCar) return;
    const faultIds = repairFullOverhaul
      ? (selectedCar.faults || []).map((f) => f.id)
      : selectedFaultIds;
    const res = submitMechanicServiceOrder(save, {
      carId: selectedCar.id,
      facilityType,
      repairFaultIds: faultIds,
      repairFullOverhaul,
      isExpressPriority,
      payMethod,
      kind: 'repair',
    });
    if (res.error) {
      setToast({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setToast({ type: 'ok', text: res.message || 'Zlecenie naprawy przyjęte!' });
  };

  const handleSubmitTuning = () => {
    if (!selectedCar) return;
    if (tuningSummary.modIds.length === 0) {
      setToast({ type: 'err', text: 'Zmień przynajmniej jeden parametr tuningu lub pakietu.' });
      return;
    }
    const res = submitMechanicServiceOrder(save, {
      carId: selectedCar.id,
      facilityType,
      tuningModIds: tuningSummary.modIds,
      tuningPatch: tuningSummary.patch,
      tuningPrice: tuningSummary.price,
      tuningDurationMinutes: tuningSummary.minutes,
      isExpressPriority,
      payMethod,
      kind: 'custom_build',
      summaryText: `Studio Tuningu (${tuningSummary.modIds.length} modyfikacji)`,
    });
    if (res.error) {
      setToast({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setToast({ type: 'ok', text: res.message || 'Zlecenie tuningu przyjęte do realizacji!' });
  };

  const handleDiagnosticTest = () => {
    if (!selectedCar) return;
    const res = runCarDiagnosticTestFault(save, selectedCar.id);
    if (res.error) {
      setToast({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setRepairFullOverhaul(true);
    setToast({ type: 'ok', text: res.message || 'Zakończono test pod obciążeniem.' });
  };

  const handleExtendWarranty = (offerId: string) => {
    if (!selectedCar) return;
    const res = extendCarWarranty(save, selectedCar.id, offerId, payMethod);
    if (res.error) {
      setToast({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setToast({ type: 'ok', text: res.message || 'Gwarancja przedłużona!' });
  };

  const handleUpgradeAc = (tier: AcInsuranceTier) => {
    if (!selectedCar) return;
    const res = upgradeCarAcTier(save, selectedCar.id, tier, payMethod);
    if (res.error) {
      setToast({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setToast({ type: 'ok', text: res.message || 'Ubezpieczenie zaktualizowane!' });
  };

  return (
    <div className="fixed inset-0 z-[135] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-6xl max-h-[94vh] flex flex-col rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5 text-amber-500" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black tracking-tight truncate">
                Centrum Auto A2 — Mechanik, Studio Tuningu & Gwarancje ASO
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                Autostrada A2 · Kompleks Serwisowy (Brzozówka / Słoneczna) · Kolejki w czasie rzeczywistym
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-3 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-white dark:bg-slate-950">
              <span>mBank: {formatPLN(bankBal)}</span>
              <span className="text-slate-400">·</span>
              <span>Gotówka: {formatPLN(cashBal)}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Zamknij"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Vehicle selector & Tab Bar */}
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Car className="w-4 h-4 text-sky-500 shrink-0" />
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 shrink-0">
              Pojazd:
            </span>
            {availableCars.length === 0 ? (
              <span className="text-xs text-rose-500 font-semibold">
                Brak aut w garażu (możesz przeglądać tabelę gwarancji ASO)
              </span>
            ) : (
              <select
                value={selectedCar?.id || ''}
                onChange={(e) => setSelectedCarId(e.target.value)}
                className="flex-1 sm:w-80 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-xs font-bold outline-none"
              >
                {availableCars.map((c) => {
                  const inQ = isCarInWorkshopQueue(save, c.id);
                  const fCount = c.faults?.length ?? 0;
                  return (
                    <option key={c.id} value={c.id}>
                      {c.config.brand} {c.config.modelName} ({c.plateNumber}) — Stan {c.techPct ?? 100}%
                      {fCount > 0 ? ` · ${fCount} usterek` : ''}
                      {inQ ? ` [W SERWISIE: ${formatServiceDuration(inQ.remainingMinutes)}]` : ''}
                    </option>
                  );
                })}
              </select>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'mechanic', label: 'Mechanik i Naprawy', icon: Wrench },
                { id: 'tuning', label: 'Studio Tuningu / Zbuduj Auto', icon: Sparkles },
                { id: 'warranty', label: 'Gwarancje 10 Marek', icon: ShieldCheck },
                { id: 'insurance', label: 'Pakiety AC+ / VIP GAP', icon: Shield },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Feedback / Toast Banner */}
        {toast && (
          <div
            className={`mx-4 mt-3 px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
              toast.type === 'ok'
                ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-700 dark:text-emerald-200'
                : 'bg-rose-500/12 border-rose-500/40 text-rose-700 dark:text-rose-200'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Active Workshop Queue Banner */}
        {selectedCar && activeOrder && (
          <div className="mx-4 mt-3 px-4 py-3 rounded-xl border border-amber-500/50 bg-amber-500/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Clock className="w-5 h-5 text-amber-500 shrink-0" />
              <div className="text-xs">
                <div className="font-black text-amber-700 dark:text-amber-300">
                  Pojazd aktualnie w realizacji ({activeOrder.facilityName})
                </div>
                <div className="text-slate-700 dark:text-slate-300 mt-0.5">
                  Etap:{' '}
                  <strong className="font-bold">
                    {activeOrder.status === 'queued'
                      ? `Oczekiwanie w kolejce (${activeOrder.queueAheadCount} aut przed Tobą)`
                      : 'Prace na stanowisku / podnośniku'}
                  </strong>{' '}
                  · {activeOrder.summaryText}
                  {activeOrder.courtesyCarGranted ? ' · Wydano darmowe auto zastępcze ASO!' : ''}
                </div>
              </div>
            </div>
            <div className="text-right font-mono tabular-nums">
              <div className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Pozostały czas
              </div>
              <div className="text-sm font-black text-amber-600 dark:text-amber-300">
                {formatServiceDuration(activeOrder.remainingMinutes)}
              </div>
            </div>
          </div>
        )}

        {/* Main Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* TAB 1: MECHANIC & REPAIRS */}
          {activeTab === 'mechanic' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {!selectedCar ? (
                <div className="lg:col-span-12 p-8 text-center text-sm text-slate-500">
                  Kup najpierw samochód w salonie lub na OLX, aby korzystać z usług mechanika.
                </div>
              ) : (
                <>
                  {/* Left: Facility, Queue & Diagnostics */}
                  <div className="lg:col-span-7 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setFacilityType('aso_centrum')}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                          facilityType === 'aso_centrum'
                            ? 'border-amber-500 bg-amber-500/10'
                            : 'border-slate-300 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black">Centrum Auto A2 ASO</span>
                          <Building2 className="w-4 h-4 text-amber-500" />
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                          Honoruje gwarancję fabryczną (0 PLN na wady mechaniczne). Autoryzowane części.
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFacilityType('independent_mechanic')}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                          facilityType === 'independent_mechanic'
                            ? 'border-amber-500 bg-amber-500/10'
                            : 'border-slate-300 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black">Niezależny Warsztat Mechaniczny</span>
                          <Wrench className="w-4 h-4 text-sky-500" />
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                          Niższe stawki roboczogodziny (~15% taniej bez gwarancji) i krótsza kolejka.
                        </div>
                      </button>
                    </div>

                    {/* Queue Status & Condition */}
                    <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold">
                            Aktualna kolejka w obiekcie: {queueInfo.loadLabel}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Szacowany czas oczekiwania przed wjazdem na podnośnik:{' '}
                            <span className="font-mono font-bold">
                              {formatServiceDuration(queueInfo.queueWaitMinutes)}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleDiagnosticTest}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-bold cursor-pointer"
                        >
                          Diagnostyka / Test części
                        </button>
                      </div>

                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                        <span className="text-slate-600 dark:text-slate-400">
                          Kondycja techniczna pojazdu:
                        </span>
                        <span
                          className={`font-mono font-black ${
                            (selectedCar.techPct ?? 100) >= 80
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : (selectedCar.techPct ?? 100) >= 50
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {selectedCar.techPct ?? 100}% · {selectedCar.mileageKm.toLocaleString('pl-PL')} km
                        </span>
                      </div>
                    </div>

                    {/* Faults Checklist */}
                    <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-black uppercase tracking-wide">
                          Wykryte usterki części ({selectedCar.faults?.length ?? 0})
                        </h3>
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={repairFullOverhaul}
                            onChange={(e) => setRepairFullOverhaul(e.target.checked)}
                            className="accent-amber-500"
                          />
                          <span>Pełny przegląd + regeneracja do 100%</span>
                        </label>
                      </div>

                      {(!selectedCar.faults || selectedCar.faults.length === 0) ? (
                        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>
                            Brak aktywnych awarii mechanicznych. Możesz wykonać profilaktyczny przegląd
                            techniczny lub użyć przycisku „Diagnostyka / Test części”.
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {selectedCar.faults.map((f) => {
                            const checked = repairFullOverhaul || selectedFaultIds.includes(f.id);
                            return (
                              <label
                                key={f.id}
                                className={`flex items-start justify-between gap-3 p-2.5 rounded-xl border cursor-pointer ${
                                  checked
                                    ? 'border-amber-500/60 bg-amber-500/8'
                                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60'
                                }`}
                              >
                                <div className="flex items-start gap-2.5">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    disabled={repairFullOverhaul}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setSelectedFaultIds((prev) => [...prev, f.id]);
                                      } else {
                                        setSelectedFaultIds((prev) => prev.filter((id) => id !== f.id));
                                      }
                                    }}
                                    className="mt-0.5 accent-amber-500"
                                  />
                                  <div className="text-xs">
                                    <div className="font-bold">
                                      {f.area} ·{' '}
                                      <span
                                        className={
                                          f.severity === 'wysoka'
                                            ? 'text-rose-500'
                                            : f.severity === 'średnia'
                                              ? 'text-amber-500'
                                              : 'text-sky-500'
                                        }
                                      >
                                        ryzyko: {f.severity}
                                      </span>
                                    </div>
                                    <div className="text-slate-600 dark:text-slate-400">
                                      {f.description}
                                    </div>
                                  </div>
                                </div>
                                <span className="text-xs font-mono font-bold shrink-0">
                                  {formatPLN(f.repairCost)}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Cost Breakdown & Queue Submission */}
                  <div className="lg:col-span-5 space-y-3">
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 space-y-3">
                      <h3 className="text-sm font-black">Kosztorys i Zlecenie Naprawy</h3>

                      {warrantyStatus?.isActive && (
                        <div className="p-2.5 rounded-lg bg-emerald-500/12 border border-emerald-500/40 text-[11px] text-emerald-700 dark:text-emerald-200 font-semibold">
                          🛡️ Aktywna Gwarancja: {warrantyStatus.activeProgramLabel} (ważna do{' '}
                          {warrantyStatus.expiresDate})
                        </div>
                      )}

                      {repairQuote ? (
                        <div className="space-y-1.5 text-xs">
                          <div className="flex justify-between">
                            <span className="text-slate-600 dark:text-slate-400">Wycena bazowa:</span>
                            <span className="font-mono font-semibold">
                              {formatPLN(repairQuote.rawPartsCost)}
                            </span>
                          </div>
                          {repairQuote.warrantySaved > 0 && (
                            <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                              <span>Pokrycie Gwarancji Fabrycznej:</span>
                              <span className="font-mono">-{formatPLN(repairQuote.warrantySaved)}</span>
                            </div>
                          )}
                          {repairQuote.acSaved > 0 && (
                            <div className="flex justify-between text-sky-600 dark:text-sky-400 font-semibold">
                              <span>Pokrycie Polisy {acSpec.shortName}:</span>
                              <span className="font-mono">-{formatPLN(repairQuote.acSaved)}</span>
                            </div>
                          )}
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                            {repairQuote.explanation}
                          </div>

                          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                            <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                              <span className="inline-flex items-center gap-1.5 font-semibold">
                                <input
                                  type="checkbox"
                                  checked={isExpressPriority || hasFreeVipExpress}
                                  disabled={hasFreeVipExpress}
                                  onChange={(e) => setIsExpressPriority(e.target.checked)}
                                  className="accent-amber-500"
                                />
                                <span>Priorytet Express (bez kolejki)</span>
                              </span>
                              <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                                {hasFreeVipExpress
                                  ? '0 PLN (VIP AC)'
                                  : repairExpressFee > 0
                                    ? `+${formatPLN(repairExpressFee)}`
                                    : '+0 PLN'}
                              </span>
                            </label>

                            <div className="flex justify-between text-xs">
                              <span className="text-slate-600 dark:text-slate-400">
                                Czas (kolejka + praca):
                              </span>
                              <span className="font-mono font-bold">
                                {formatServiceDuration(
                                  (isExpressPriority || hasFreeVipExpress ? 0 : queueInfo.queueWaitMinutes) +
                                    repairQuote.workMinutes
                                )}
                              </span>
                            </div>

                            {selectedCar.acPolicyActive && acSpec.courtesyCarDuringService && (
                              <div className="text-[11px] text-sky-600 dark:text-sky-300 font-semibold">
                                🚗 Twój pakiet {acSpec.shortName} gwarantuje darmowe auto zastępcze ASO na
                                czas pobytu w serwisie!
                              </div>
                            )}

                            <div className="flex justify-between items-baseline pt-2 border-t border-slate-200 dark:border-slate-800">
                              <span className="text-sm font-black">Razem do zapłaty:</span>
                              <span className="text-lg font-mono font-black text-amber-600 dark:text-amber-400">
                                {formatPLN(repairTotalWithExpress)}
                              </span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-500">
                          Zaznacz usterki lub pełny przegląd, aby wyliczyć kosztorys.
                        </div>
                      )}

                      {/* Payment method */}
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setPayMethod('bank')}
                          className={`py-2 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                            payMethod === 'bank'
                              ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-200'
                              : 'border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>mBank</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPayMethod('cash')}
                          className={`py-2 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                            payMethod === 'cash'
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
                              : 'border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          <Banknote className="w-3.5 h-3.5" />
                          <span>Gotówka</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={!repairQuote || Boolean(activeOrder)}
                        onClick={handleSubmitRepair}
                        className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-xs sm:text-sm cursor-pointer transition"
                      >
                        {activeOrder
                          ? `Auto jest już w serwisie (${formatServiceDuration(activeOrder.remainingMinutes)})`
                          : `Zleć naprawę w kolejce (${formatPLN(repairTotalWithExpress)})`}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 2: STUDIO TUNINGU / ZBUDUJ WŁASNE AUTO */}
          {activeTab === 'tuning' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {!selectedCar || !previewConfig ? (
                <div className="lg:col-span-12 p-8 text-center text-sm text-slate-500">
                  Wybierz lub kup samochód, aby uruchomić konfigurator tuningu i przebudowy.
                </div>
              ) : (
                <>
                  {/* Left: Live 2D Visual Preview */}
                  <div className="lg:col-span-5 space-y-3">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 p-3">
                      <Car2DViewer
                        config={previewConfig}
                        scenery="showroom"
                        plateNumber={selectedCar.plateNumber}
                        year={selectedCar.year}
                        compact
                      />
                      <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs border-t border-slate-200 dark:border-slate-800 pt-2.5">
                        <div>
                          <div className="text-[10px] uppercase text-slate-500">Moc / Moment</div>
                          <div className="font-mono font-black text-amber-600 dark:text-amber-400">
                            {selectedCar.config.hp} → {previewConfig.hp} KM
                          </div>
                          {stockPhysPreview && tunedPhysPreview && (
                            <div className="text-[10px] font-mono text-slate-500">
                              {stockPhysPreview.torqueNm} → {tunedPhysPreview.torqueNm} Nm
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="text-[10px] uppercase text-slate-500">0–100 / Vmax</div>
                          {stockPhysPreview && tunedPhysPreview ? (
                            <>
                              <div className="font-mono font-bold text-sky-600 dark:text-sky-400">
                                {stockPhysPreview.computedZeroToHundredSec.toFixed(1)} → {tunedPhysPreview.computedZeroToHundredSec.toFixed(1)} s
                              </div>
                              <div className="text-[10px] font-mono text-slate-500">
                                {stockPhysPreview.computedTopSpeedKmh} → {tunedPhysPreview.computedTopSpeedKmh} km/h
                              </div>
                            </>
                          ) : (
                            <div className="font-mono font-bold">—</div>
                          )}
                        </div>
                        <div>
                          <div className="text-[10px] uppercase text-slate-500">Szyby / Stage</div>
                          <div className="font-mono font-bold">
                            {draftTintPct}% · St.{draftChipStage}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase text-slate-500">Wartość po</div>
                          <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {formatPLN(
                              selectedCar.currentValue + Math.round(tuningSummary.price * 0.62)
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Tuning Checkout Card */}
                    <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 space-y-2.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600 dark:text-slate-400">
                          Wybrane modyfikacje ({tuningSummary.modIds.length}):
                        </span>
                        <span className="font-mono font-bold">{formatPLN(tuningSummary.price)}</span>
                      </div>
                      <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <input
                            type="checkbox"
                            checked={isExpressPriority || hasFreeVipExpress}
                            disabled={hasFreeVipExpress}
                            onChange={(e) => setIsExpressPriority(e.target.checked)}
                            className="accent-amber-500"
                          />
                          <span>Priorytet Express Studio (bez kolejki)</span>
                        </span>
                        <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                          {hasFreeVipExpress
                            ? '0 PLN (VIP)'
                            : tuningExpressFee > 0
                              ? `+${formatPLN(tuningExpressFee)}`
                              : '+0 PLN'}
                        </span>
                      </label>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600 dark:text-slate-400">
                          Czas montażu + kolejka:
                        </span>
                        <span className="font-mono font-bold">
                          {tuningSummary.modIds.length === 0
                            ? '0 min'
                            : formatServiceDuration(
                                (isExpressPriority || hasFreeVipExpress
                                  ? 0
                                  : queueInfo.queueWaitMinutes) + tuningSummary.minutes
                              )}
                        </span>
                      </div>
                      <div className="flex justify-between items-baseline pt-2 border-t border-slate-200 dark:border-slate-800">
                        <span className="text-xs font-black">Razem:</span>
                        <span className="text-base font-mono font-black text-amber-600 dark:text-amber-400">
                          {formatPLN(tuningSummary.price + tuningExpressFee)}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={tuningSummary.modIds.length === 0 || Boolean(activeOrder)}
                        onClick={handleSubmitTuning}
                        className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-xs sm:text-sm cursor-pointer"
                      >
                        {activeOrder
                          ? `Auto jest już w serwisie (${formatServiceDuration(activeOrder.remainingMinutes)})`
                          : 'Zleć Tuning / Przebudowę w Studio A2'}
                      </button>
                    </div>
                  </div>

                  {/* Right: Tuning Options */}
                  <div className="lg:col-span-7 space-y-3">
                    {/* Chip Tuning */}
                    <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-black">
                        <Gauge className="w-4 h-4 text-rose-500" />
                        <span>Chip Tuning Silnika & Hamownia ECU</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {([0, 1, 2, 3] as const).map((st) => {
                          const currentSt = selectedCar.config.chipTuningStage ?? 0;
                          const locked = st < currentSt;
                          const mod = TUNING_MODS_CATALOG.find((x) => x.patch.chipTuningStage === st);
                          return (
                            <button
                              key={st}
                              type="button"
                              disabled={locked}
                              onClick={() => setDraftChipStage(st)}
                              className={`p-2 rounded-xl border text-left text-[11px] cursor-pointer disabled:opacity-40 ${
                                draftChipStage === st
                                  ? 'border-amber-500 bg-amber-500/15 font-bold'
                                  : 'border-slate-200 dark:border-slate-800'
                              }`}
                            >
                              <div className="font-black">
                                {st === 0 ? 'Seria (0)' : `Stage ${st}`}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                {st === 0
                                  ? 'Fabryczna mapa'
                                  : st === 1
                                    ? '+15% KM'
                                    : st === 2
                                      ? '+28% KM'
                                      : '+42% KM'}
                              </div>
                              {mod && st > currentSt && (
                                <div className="font-mono text-[10px] text-amber-600 dark:text-amber-400 mt-0.5">
                                  {formatPLN(mod.price)}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Window Tint */}
                    <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-black">
                        <Zap className="w-4 h-4 text-sky-500" />
                        <span>Przyciemnianie Szyb (Folia Ceramiczna)</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {([0, 35, 65, 90] as const).map((pct) => {
                          const mod = TUNING_MODS_CATALOG.find((x) => x.patch.windowTintPct === pct);
                          return (
                            <button
                              key={pct}
                              type="button"
                              onClick={() => setDraftTintPct(pct)}
                              className={`p-2 rounded-xl border text-left text-[11px] cursor-pointer ${
                                draftTintPct === pct
                                  ? 'border-amber-500 bg-amber-500/15 font-bold'
                                  : 'border-slate-200 dark:border-slate-800'
                              }`}
                            >
                              <div className="font-black">
                                {pct === 0 ? '0% Fabryczne' : `${pct}% ${pct === 90 ? 'Limo' : pct === 65 ? 'Sport' : 'Light'}`}
                              </div>
                              {mod && pct !== (selectedCar.config.windowTintPct ?? 0) && (
                                <div className="font-mono text-[10px] text-amber-600 dark:text-amber-400">
                                  {formatPLN(mod.price)}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Spoilers + Exhaust */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-2">
                        <div className="text-xs font-black">Spoilery & Skrzydła Aero</div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              { id: 'none', label: 'Brak / Clean' },
                              { id: 'lip', label: 'Lip Carbon' },
                              { id: 'sport', label: 'Sport Aero' },
                              { id: 'gt_wing', label: 'GT Wing Race' },
                            ] as const
                          ).map((sp) => {
                            const mod = TUNING_MODS_CATALOG.find((x) => x.patch.spoilerStyle === sp.id);
                            return (
                              <button
                                key={sp.id}
                                type="button"
                                onClick={() => setDraftSpoiler(sp.id)}
                                className={`p-2 rounded-lg border text-left text-[11px] cursor-pointer ${
                                  draftSpoiler === sp.id
                                    ? 'border-amber-500 bg-amber-500/15 font-bold'
                                    : 'border-slate-200 dark:border-slate-800'
                                }`}
                              >
                                <div className="font-bold">{sp.label}</div>
                                {mod && sp.id !== (selectedCar.config.spoilerStyle ?? 'none') && (
                                  <div className="font-mono text-[10px] text-amber-600 dark:text-amber-400">
                                    {formatPLN(mod.price)}
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-2">
                        <div className="text-xs font-black">Układ Wydechowy & Stance</div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              { id: 'stock', label: 'Seria' },
                              { id: 'sport', label: 'Sport (Klapy)' },
                              { id: 'titanium_quad', label: 'Quad Tytan' },
                            ] as const
                          ).map((ex) => {
                            const mod = TUNING_MODS_CATALOG.find((x) => x.patch.exhaustStyle === ex.id);
                            return (
                              <button
                                key={ex.id}
                                type="button"
                                onClick={() => setDraftExhaust(ex.id)}
                                className={`p-2 rounded-lg border text-left text-[11px] cursor-pointer ${
                                  draftExhaust === ex.id
                                    ? 'border-amber-500 bg-amber-500/15 font-bold'
                                    : 'border-slate-200 dark:border-slate-800'
                                }`}
                              >
                                <div className="font-bold truncate">{ex.label}</div>
                                {mod && ex.id !== (selectedCar.config.exhaustStyle ?? 'stock') && (
                                  <div className="font-mono text-[10px] text-amber-600 dark:text-amber-400">
                                    {formatPLN(mod.price)}
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draftAeroKit}
                              disabled={Boolean(selectedCar.config.aeroBodyKit)}
                              onChange={(e) => setDraftAeroKit(e.target.checked)}
                              className="accent-amber-500"
                            />
                            <span>Aero Bodykit (+6 200)</span>
                          </label>
                          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draftLowered}
                              disabled={Boolean(selectedCar.config.isLowered)}
                              onChange={(e) => setDraftLowered(e.target.checked)}
                              className="accent-amber-500"
                            />
                            <span>Gwint -30mm (+4 900)</span>
                          </label>
                          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draftBlackPack}
                              disabled={Boolean(selectedCar.config.blackPack)}
                              onChange={(e) => setDraftBlackPack(e.target.checked)}
                              className="accent-amber-500"
                            />
                            <span>Black Pack (+2 200)</span>
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Wheels & Wraps */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-2">
                        <div className="text-xs font-black">Felgi Tuningowe (19"–22")</div>
                        <div className="space-y-1">
                          {TUNING_WHEEL_PRESETS.map((w) => {
                            const active = draftWheelPresetId === w.id;
                            return (
                              <button
                                key={w.id}
                                type="button"
                                onClick={() => setDraftWheelPresetId(active ? null : w.id)}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] cursor-pointer ${
                                  active
                                    ? 'border-amber-500 bg-amber-500/15 font-bold'
                                    : 'border-slate-200 dark:border-slate-800'
                                }`}
                              >
                                <span className="flex items-center gap-2 truncate">
                                  <span
                                    className="w-3.5 h-3.5 rounded-full border border-slate-400 shrink-0"
                                    style={{ backgroundColor: w.hex }}
                                  />
                                  <span className="truncate">{w.name}</span>
                                </span>
                                <span className="font-mono shrink-0">{formatPLN(w.price)}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-black">
                          <Palette className="w-4 h-4 text-violet-500" />
                          <span>Oklejenie / Lakier Custom</span>
                        </div>
                        <div className="space-y-1">
                          {TUNING_PAINT_PRESETS.map((p) => {
                            const active = draftPaintPresetId === p.id;
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => setDraftPaintPresetId(active ? null : p.id)}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] cursor-pointer ${
                                  active
                                    ? 'border-amber-500 bg-amber-500/15 font-bold'
                                    : 'border-slate-200 dark:border-slate-800'
                                }`}
                              >
                                <span className="flex items-center gap-2 truncate">
                                  <span
                                    className="w-3.5 h-3.5 rounded-full border border-slate-400 shrink-0"
                                    style={{ backgroundColor: p.hex }}
                                  />
                                  <span className="truncate">{p.name}</span>
                                </span>
                                <span className="font-mono shrink-0">{formatPLN(p.price)}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 3: WARRANTIES (10 BRANDS TABLE + EXTENSIONS) */}
          {activeTab === 'warranty' && (
            <div className="space-y-4">
              {selectedCar && warrantyStatus && (
                <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs uppercase tracking-wider text-slate-500 font-bold">
                        Status gwarancji wybranego pojazdu
                      </div>
                      <div className="text-base font-black mt-0.5">
                        {selectedCar.config.brand} {selectedCar.config.modelName} ({selectedCar.plateNumber})
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        {warrantyStatus.activeProgramLabel}
                        {warrantyStatus.expiresDate
                          ? ` · Ważna do ${warrantyStatus.expiresDate}`
                          : ''}
                        {warrantyStatus.kmLimit
                          ? ` lub ${warrantyStatus.kmLimit.toLocaleString('pl-PL')} km`
                          : warrantyStatus.hasWarrantyRecord
                            ? ' · Bez limitu km'
                            : ''}
                      </div>
                      {warrantyStatus.hasFreeServiceActive && (
                        <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                          ✨ Aktywny darmowy serwis fabryczny (7 lat serwisu Ferrari w cenie auta!)
                        </div>
                      )}
                      {warrantyStatus.reasonIfInactive && (
                        <div className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                          <AlertTriangle className="w-3.5 h-3.5 inline mr-1" />
                          {warrantyStatus.reasonIfInactive}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`px-3 py-1 rounded-xl text-xs font-black ${
                          warrantyStatus.isActive
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {warrantyStatus.isActive ? 'GWARANCJA AKTYWNA' : 'BRAK / WYGASŁA'}
                      </span>
                    </div>
                  </div>

                  {/* Extension Offers */}
                  {warrantyOffers.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                      {warrantyOffers.map((offer) => (
                        <div
                          key={offer.id}
                          className="p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 flex flex-col justify-between gap-2.5"
                        >
                          <div>
                            <div className="text-xs font-black text-amber-600 dark:text-amber-400">
                              {offer.label}
                            </div>
                            <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                              {offer.description}
                            </div>
                            {offer.vipDiscountAppliedPln > 0 && (
                              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold mt-1">
                                Rabat VIP All-Risk AC (-25%): oszczędzasz{' '}
                                {formatPLN(offer.vipDiscountAppliedPln)}!
                              </div>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                            <div className="text-xs font-mono font-black">
                              {offer.warrantyFeePln === 0 && offer.inspectionFeePln > 0
                                ? `Przedłużenie: 0 PLN · Przegląd ASO: ${formatPLN(offer.inspectionFeePln)}`
                                : formatPLN(offer.totalPricePln)}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleExtendWarranty(offer.id)}
                              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                            >
                              Przedłuż teraz
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 pt-1">
                      {warrantyStatus.hasWarrantyRecord
                        ? 'Osiągnięto maksymalny okres gwarancji fabrycznej dla tego modelu.'
                        : 'Przedłużenia gwarancji ASO dotyczą aut zakupionych w salonie (gotówka, kredyt lub leasing).'}
                    </div>
                  )}
                </div>
              )}

              {/* Full 10-Brand Reference Table */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-black">
                    Zestawienie Gwarancji Fabrycznych & Przedłużeń ASO (10 Marek Salonowych)
                  </h3>
                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    Każde nowe auto z salonu (gotówka / kredyt / leasing) otrzymuje standardową
                    gwarancję za 0 PLN!
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 dark:bg-slate-950 text-[11px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-3 py-2">Marka</th>
                        <th className="px-3 py-2">Standardowa gwarancja (0 PLN)</th>
                        <th className="px-3 py-2">Maksymalne przedłużenie ASO</th>
                        <th className="px-3 py-2">Orientacyjny koszt przedłużenia</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {ALL_WARRANTY_TABLE_BRANDS.map((brand) => {
                        const spec = BRAND_WARRANTY_SPECS[brand];
                        const isSelected = selectedCar?.config.brand === brand;
                        return (
                          <tr
                            key={brand}
                            className={
                              isSelected
                                ? 'bg-amber-500/8 font-semibold'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                            }
                          >
                            <td className="px-3 py-2 font-black whitespace-nowrap">
                              {spec.brand}
                              {isSelected ? ' ★' : ''}
                            </td>
                            <td className="px-3 py-2">{spec.standardNote}</td>
                            <td className="px-3 py-2">{spec.extensionNote}</td>
                            <td className="px-3 py-2 font-mono text-[11px]">
                              {spec.costSummaryLabel}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: AC INSURANCE TIERS */}
          {activeTab === 'insurance' && (
            <div className="space-y-4">
              {!selectedCar ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Wybierz samochód, aby zarządzać pakietem ubezpieczenia AC+ / VIP GAP.
                </div>
              ) : (
                <>
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="text-slate-500">Aktualna polisa dla </span>
                      <strong>
                        {selectedCar.config.brand} {selectedCar.config.modelName}
                      </strong>
                      : <strong>{acSpec.name}</strong> (
                      {selectedCar.acPolicyActive
                        ? `aktywna do ${selectedCar.acPaidUntilDate}`
                        : 'nieaktywna'}
                      )
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPayMethod('bank')}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                          payMethod === 'bank' ? 'border-sky-500 bg-sky-500/15' : 'border-slate-400/40'
                        }`}
                      >
                        mBank
                      </button>
                      <button
                        type="button"
                        onClick={() => setPayMethod('cash')}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                          payMethod === 'cash'
                            ? 'border-emerald-500 bg-emerald-500/15'
                            : 'border-slate-400/40'
                        }`}
                      >
                        Gotówka
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {(['standard', 'comfort_plus', 'vip_all_risk'] as const).map((tierId) => {
                      const tier = AC_INSURANCE_TIERS[tierId];
                      const monthly = getEffectiveMonthlyAcPremium(selectedCar, tierId);
                      const isCurrent =
                        selectedCar.acPolicyActive && (selectedCar.acTier ?? 'standard') === tierId;
                      return (
                        <div
                          key={tierId}
                          className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 ${
                            tierId === 'vip_all_risk'
                              ? 'border-amber-500/70 bg-amber-500/5'
                              : isCurrent
                                ? 'border-emerald-500/70 bg-emerald-500/5'
                                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60'
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="text-sm font-black">{tier.shortName}</h4>
                              {isCurrent && (
                                <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400">
                                  Aktywny
                                </span>
                              )}
                            </div>
                            <div className="text-lg font-mono font-black">
                              {formatPLN(monthly)}
                              <span className="text-xs font-normal text-slate-500">/mies.</span>
                            </div>
                            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                              {tier.perksSummary.map((perk) => (
                                <li key={perk} className="flex items-start gap-1.5">
                                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                                  <span>{perk}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <button
                            type="button"
                            disabled={isCurrent}
                            onClick={() => handleUpgradeAc(tierId)}
                            className={`w-full py-2 px-3 rounded-xl font-black text-xs cursor-pointer transition ${
                              isCurrent
                                ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-default'
                                : tierId === 'vip_all_risk'
                                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                  : 'bg-sky-600 hover:bg-sky-500 text-white'
                            }`}
                          >
                            {isCurrent ? 'Obecny pakiet' : `Aktywuj ${tier.shortName}`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
