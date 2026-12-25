import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  BatteryCharging,
  Check,
  CheckCircle2,
  Crown,
  Gauge,
  Landmark,
  Monitor,
  Palette,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldOff,
  Smartphone,
  Wrench,
  Zap,
} from 'lucide-react';
import { formatPLN, getExactAge } from '../../game/catalog';
import {
  askParentsToBuyItem,
  buyOrEquipSmartphone,
  getActivePhoneRecord,
  getOwnedPhonesList,
  sellOwnedSmartphone,
  submitGsmServiceClaim,
} from '../../game/engine';
import {
  calculatePhoneResaleValue,
  calculatePhoneServiceCosts,
  DEFAULT_PHONE_COLOR_ID,
  formatPhoneBatteryMinutes,
  getPhoneById,
  getPhoneColorById,
  getPhoneInsuranceOption,
  getPhoneInsuranceOptions,
  PHONE_COLORS,
  PhoneColorId,
  PhoneInsuranceTier,
  PHONES_CATALOG,
  PhoneTier,
} from '../../game/phones';
import { SaveGame } from '../../game/types';
import { PhoneBackPreview } from './PhoneBackPreview';

interface GsmShopPanelProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  /** 'phone' renders compact single-column layout inside Smartphone; 'storefront' renders wider desktop modal layout on 2D map */
  variant?: 'phone' | 'storefront';
  initialTab?: 'shop' | 'service';
  onClose?: () => void;
}

export const GsmShopPanel: React.FC<GsmShopPanelProps> = ({
  save,
  onUpdateSave,
  variant = 'phone',
  initialTab = 'shop',
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'shop' | 'service'>(initialTab);
  const [tierFilter, setTierFilter] = useState<'all' | PhoneTier>('all');
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
  const [selectedColorId, setSelectedColorId] = useState<PhoneColorId>(DEFAULT_PHONE_COLOR_ID);
  const [selectedInsurance, setSelectedInsurance] = useState<PhoneInsuranceTier>('brak');
  const [paymentMethod, setPaymentMethod] = useState<'bank' | 'cash'>('bank');
  const [servicePhoneId, setServicePhoneId] = useState<string>(save.activePhoneId);
  const [servicePayMethod, setServicePayMethod] = useState<'bank' | 'cash'>('bank');
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const isStorefront = variant === 'storefront';
  const isUnderage = getExactAge(save.birthDate, save.currentDate).years < 18;
  const effectivePayMethod: 'bank' | 'cash' = isStorefront ? paymentMethod : 'bank';
  const effectiveServicePayMethod: 'bank' | 'cash' = isStorefront ? servicePayMethod : 'bank';
  const ownedList = getOwnedPhonesList(save);
  const activeRecord = getActivePhoneRecord(save);
  const ownedById = useMemo(() => {
    const m = new Map(ownedList.map((r) => [r.phoneId, r]));
    return m;
  }, [ownedList]);

  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = typeof save.cashBalance === 'number' ? save.cashBalance : 0;

  const standardColors = useMemo(
    () => PHONE_COLORS.filter((c) => c.category === 'standard'),
    []
  );
  const individualColors = useMemo(
    () => PHONE_COLORS.filter((c) => c.category === 'individual'),
    []
  );

  const list = PHONES_CATALOG.filter((p) => (tierFilter === 'all' ? true : p.tier === tierFilter));
  const selectedModel = selectedModelId ? getPhoneById(selectedModelId) : null;
  const selectedColor = getPhoneColorById(selectedColorId);

  const openConfigurator = (modelId: string) => {
    const existing = ownedById.get(modelId);
    setSelectedModelId(modelId);
    setSelectedColorId(existing?.colorId ?? DEFAULT_PHONE_COLOR_ID);
    setSelectedInsurance(existing?.insuranceTier ?? 'brak');
    setNotice(null);
  };

  const handleEquipExisting = (modelId: string) => {
    const res = buyOrEquipSmartphone(save, modelId);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Przełączono telefon.' });
  };

  const handleBuyConfigured = (forceNewVariant = false) => {
    if (!selectedModel) return;
    const res = buyOrEquipSmartphone(save, selectedModel.id, {
      colorId: selectedColorId,
      insuranceTier: selectedInsurance,
      paymentMethod: effectivePayMethod,
      forceBuyNewVariant: forceNewVariant,
    });
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setServicePhoneId(selectedModel.id);
    setNotice({ ok: true, text: res.message || 'Kupiono smartfon!' });
    setSelectedModelId(null);
  };

  const handleAskParentsForPhone = (
    phoneId: string,
    colorId: PhoneColorId = DEFAULT_PHONE_COLOR_ID,
    insuranceTier: PhoneInsuranceTier = 'brak'
  ) => {
    const res = askParentsToBuyItem(save, {
      channel: 'gsm',
      phoneId,
      colorId,
      insuranceTier,
    });
    if (res.nextState !== save) {
      onUpdateSave(res.nextState);
    }
    setNotice({ ok: res.approved, text: res.message });
    if (res.approved) {
      setServicePhoneId(phoneId);
      setSelectedModelId(null);
    }
  };

  const handleSellPhone = (phoneId: string, payout: 'cash' | 'bank') => {
    const res = sellOwnedSmartphone(save, phoneId, payout);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ ok: true, text: res.message || 'Sprzedano telefon.' });
  };

  const handleServiceAction = (
    phoneId: string,
    repairType: 'battery' | 'screen',
    forcePaid = false
  ) => {
    const res = submitGsmServiceClaim(save, phoneId, repairType, effectiveServicePayMethod, forcePaid);
    if (res.error) {
      setNotice({ ok: false, text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({
      ok: res.outcome !== 'rejected_standard',
      text: res.message || 'Zrealizowano zgłoszenie serwisowe.',
    });
  };

  const currentServiceRecord =
    ownedById.get(servicePhoneId) ?? activeRecord;
  const currentServiceModel = getPhoneById(currentServiceRecord.phoneId);
  const currentServiceColor = getPhoneColorById(currentServiceRecord.colorId);
  const serviceCosts = calculatePhoneServiceCosts(currentServiceModel);

  const activeIssuesCount =
    (activeRecord.batteryHealthPct < 80 ? 1 : 0) + (activeRecord.screenBurnIn ? 1 : 0);

  return (
    <div
      className={`flex flex-col h-full bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-100 ${
        isStorefront ? 'rounded-2xl overflow-hidden' : ''
      }`}
    >
      {/* Header */}
      <div className="px-3.5 py-3 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {selectedModel && activeTab === 'shop' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedModelId(null);
                    setNotice(null);
                  }}
                  className="h-7 w-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer shrink-0"
                  title="Wróć do katalogu modeli"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              )}
              <div className="min-w-0">
                <p className="font-display text-sm font-bold truncate">
                  {selectedModel && activeTab === 'shop'
                    ? `Konfigurator · ${selectedModel.name}`
                    : isStorefront
                      ? 'Salon i Serwis GSM — „ElektroLab”'
                      : 'Sklep GSM i Serwis'}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  Kolory obudowy · Ubezpieczenia · Serwis baterii i ekranów
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right font-mono text-[10px] tabular-nums leading-tight">
              {isStorefront && (
                <p className="text-emerald-700 dark:text-emerald-400 font-bold">
                  💵 {formatPLN(cashBal)}
                </p>
              )}
              <p className="text-sky-700 dark:text-sky-400 font-semibold">
                🏦 {formatPLN(bankBal)}
              </p>
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Main 2-tab switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              setActiveTab('shop');
              setNotice(null);
            }}
            className={`min-h-[34px] rounded-lg px-2.5 py-1 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'shop'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Sklep i Konfigurator
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('service');
              setSelectedModelId(null);
              setServicePhoneId(save.activePhoneId);
              setNotice(null);
            }}
            className={`min-h-[34px] rounded-lg px-2.5 py-1 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'service'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            Serwis i Reklamacje
            {activeIssuesCount > 0 && (
              <span className="ml-0.5 rounded bg-rose-600 text-white px-1 py-0.2 text-[9px] font-mono">
                {activeIssuesCount}
              </span>
            )}
          </button>
        </div>

        {/* Tier filter row (only in catalog list) */}
        {activeTab === 'shop' && !selectedModel && (
          <div className="flex gap-1 overflow-x-auto pb-0.5 text-[11px]">
            {[
              { id: 'all' as const, label: 'Wszystkie' },
              { id: 'budget' as const, label: 'Budżetowe' },
              { id: 'midrange' as const, label: 'Średnia' },
              { id: 'flagship' as const, label: 'Wyższa półka' },
              { id: 'ultra' as const, label: 'Ultra / Fold' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTierFilter(t.id)}
                className={`rounded-md px-2.5 py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  tierFilter === t.id
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {notice && (
          <div
            className={`rounded-xl border px-3 py-2 text-xs leading-snug flex items-start justify-between gap-2 ${
              notice.ok
                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200'
                : 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-[10px] font-bold opacity-75 hover:opacity-100 cursor-pointer shrink-0"
            >
              OK
            </button>
          </div>
        )}

        {/* ============================================================
            TAB 1A: PHONE BACK COLOR & INSURANCE CONFIGURATOR
        ============================================================ */}
        {activeTab === 'shop' && selectedModel && (() => {
          const existing = ownedById.get(selectedModel.id);
          const isEquipped = save.activePhoneId === selectedModel.id;
          const insuranceOptions = getPhoneInsuranceOptions(selectedModel, selectedColor.surcharge);
          const chosenInsurance = getPhoneInsuranceOption(
            selectedModel,
            selectedInsurance,
            selectedColor.surcharge
          );
          const totalPrice = selectedModel.price + selectedColor.surcharge + chosenInsurance.price;
          const canAfford =
            effectivePayMethod === 'cash'
              ? cashBal >= totalPrice - 0.001
              : bankBal >= totalPrice - 0.001;

          return (
            <div className={isStorefront ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start' : 'space-y-3.5'}>
              {/* Left / Top: Live Back Housing Preview */}
              <div
                className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 flex flex-col items-center text-center space-y-3 ${
                  isStorefront ? 'lg:col-span-5 lg:sticky lg:top-0' : ''
                }`}
              >
                <div className="w-full flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{selectedModel.tierLabel}</span>
                  <span className="font-mono tabular-nums">
                    {selectedModel.ramGb} GB · {selectedModel.refreshHz} Hz · {selectedModel.chargeWatts}W
                  </span>
                </div>

                <div className="py-2 flex items-center justify-center">
                  <PhoneBackPreview
                    phone={selectedModel}
                    colorId={selectedColorId}
                    size="lg"
                  />
                </div>

                <div className="space-y-0.5">
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {selectedModel.name}
                  </h3>
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                    {selectedColor.name} ({selectedColor.shortName})
                    {selectedColor.surcharge > 0
                      ? ` · +${formatPLN(selectedColor.surcharge)}`
                      : ' · w cenie bazowej'}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    {selectedColor.tagline}
                  </p>
                </div>

                {existing && (
                  <div className="w-full rounded-xl border border-emerald-500/35 bg-emerald-50 dark:bg-emerald-950/40 p-2.5 text-left space-y-1.5 text-[11px]">
                    <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                      Posiadasz już ten model ({getPhoneColorById(existing.colorId).name})
                    </p>
                    <p className="text-[10px] text-emerald-900/80 dark:text-emerald-200/80">
                      Możesz przełączyć na posiadany egzemplarz za darmo albo kupić nowy egzemplarz w wybranym kolorze i pakiecie ubezpieczenia.
                    </p>
                    {!isEquipped && (
                      <button
                        type="button"
                        onClick={() => handleEquipExisting(selectedModel.id)}
                        className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white py-1.5 text-[11px] font-bold cursor-pointer"
                      >
                        Przełącz na posiadany egzemplarz (0 zł)
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Right / Bottom: Color Swatches + Insurance + Checkout */}
              <div className={`space-y-3.5 ${isStorefront ? 'lg:col-span-7' : ''}`}>
                {/* 1. Standard Colors */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 text-slate-500" />
                      Kolory standardowe
                    </span>
                    <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                      Dopłata 0 zł
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {standardColors.map((col) => {
                      const active = selectedColorId === col.id;
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => setSelectedColorId(col.id)}
                          className={`rounded-xl border p-2 text-left transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                            active
                              ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/40 ring-1 ring-sky-500/60'
                              : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                          }`}
                        >
                          <span
                            className="h-7 w-7 rounded-full border border-slate-300 dark:border-slate-600 shadow-sm flex items-center justify-center"
                            style={{ background: col.swatchCss }}
                          >
                            {active && (
                              <Check
                                className={`w-3.5 h-3.5 ${
                                  col.isLightBack ? 'text-slate-900' : 'text-white'
                                }`}
                              />
                            )}
                          </span>
                          <div className="text-center leading-tight">
                            <p className="text-[10px] font-bold">{col.name}</p>
                            <p className="text-[9px] text-slate-500 dark:text-slate-400 font-mono">
                              0 zł
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Individual & Limited Colors */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-amber-500" />
                      Kolory indywidualne i limitowane
                    </span>
                    <span className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">
                      Wyższa wartość przy odsprzedaży
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {individualColors.map((col) => {
                      const active = selectedColorId === col.id;
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => setSelectedColorId(col.id)}
                          className={`rounded-xl border p-2 text-left transition-all cursor-pointer flex items-center gap-2 ${
                            active
                              ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/35 ring-1 ring-amber-500/60'
                              : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                          }`}
                        >
                          <span
                            className="h-7 w-7 rounded-full border border-white/40 shadow-sm flex items-center justify-center shrink-0"
                            style={{ background: col.swatchCss }}
                          >
                            {active && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                          </span>
                          <div className="min-w-0 leading-tight">
                            <p className="text-[10px] font-bold truncate">{col.name}</p>
                            <p className="text-[9px] text-slate-500 dark:text-slate-400 truncate">
                              {col.shortName}
                            </p>
                            <p className="font-mono text-[10px] font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-0.5">
                              +{formatPLN(col.surcharge)}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Optional Device Insurance */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-sky-500" />
                      Opcjonalne ubezpieczenie urządzenia
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      Ekran + Bateria
                    </span>
                  </div>

                  <div className="space-y-2">
                    {insuranceOptions.map((opt) => {
                      const active = selectedInsurance === opt.tier;
                      const isPremium = opt.tier === 'premium';
                      const isStandard = opt.tier === 'standard';
                      return (
                        <button
                          key={opt.tier}
                          type="button"
                          onClick={() => setSelectedInsurance(opt.tier)}
                          className={`w-full rounded-xl border p-2.5 text-left transition-all cursor-pointer space-y-1 ${
                            active
                              ? isPremium
                                ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/35 ring-1 ring-amber-500/60'
                                : isStandard
                                  ? 'border-sky-500 bg-sky-50/80 dark:bg-sky-950/35 ring-1 ring-sky-500/60'
                                  : 'border-slate-500 bg-slate-100/80 dark:bg-slate-800/80'
                              : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold flex items-center gap-1.5">
                              {opt.tier === 'brak' && (
                                <ShieldOff className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              )}
                              {opt.tier === 'standard' && (
                                <ShieldAlert className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                              )}
                              {opt.tier === 'premium' && (
                                <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              )}
                              {opt.name}
                              {opt.ratePct > 0 && (
                                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                                  ({opt.ratePct}%)
                                </span>
                              )}
                            </span>
                            <span className="font-mono text-xs font-bold tabular-nums shrink-0">
                              {opt.price === 0 ? '0 zł' : `+${formatPLN(opt.price)}`}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-snug">
                            {opt.summary}
                          </p>
                          <p
                            className={`text-[10px] leading-snug font-medium ${
                              isPremium
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : isStandard
                                  ? 'text-amber-700 dark:text-amber-300'
                                  : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {opt.riskNote}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Payment Method & Live Price Summary */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 space-y-3">
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>Cena modelu ({selectedModel.name})</span>
                      <span className="font-mono tabular-nums">{formatPLN(selectedModel.price)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>Kolor: {selectedColor.shortName}</span>
                      <span className="font-mono tabular-nums">
                        {selectedColor.surcharge > 0
                          ? `+${formatPLN(selectedColor.surcharge)}`
                          : '0 zł'}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>Ubezpieczenie: {chosenInsurance.shortLabel}</span>
                      <span className="font-mono tabular-nums">
                        {chosenInsurance.price > 0
                          ? `+${formatPLN(chosenInsurance.price)}`
                          : '0 zł'}
                      </span>
                    </div>
                    <div className="pt-1.5 mt-1 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center text-sm font-bold">
                      <span>Razem do zapłaty</span>
                      <span className="font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {formatPLN(totalPrice)}
                      </span>
                    </div>
                  </div>

                  {/* Cash vs mBank Payment Method */}
                  <div className={isStorefront ? 'grid grid-cols-2 gap-2' : 'grid grid-cols-1'}>
                    {isStorefront && (
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('cash')}
                        className={`rounded-xl border p-2 text-left cursor-pointer transition-all ${
                          effectivePayMethod === 'cash'
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/45 ring-1 ring-emerald-500/50'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-[11px] font-bold">
                          <Banknote className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          Gotówka (portfel)
                        </div>
                        <p className="font-mono text-[10px] text-slate-600 dark:text-slate-300 tabular-nums mt-0.5">
                          {formatPLN(cashBal)}
                        </p>
                        <p className="text-[9px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                          Anonimowo · bez śladu w mBanku
                        </p>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setPaymentMethod('bank')}
                      className={`rounded-xl border p-2 text-left cursor-pointer transition-all ${
                        effectivePayMethod === 'bank'
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/45 ring-1 ring-sky-500/50'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-bold">
                        <Landmark className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                        BLIK / mBank
                      </div>
                      <p className="font-mono text-[10px] text-slate-600 dark:text-slate-300 tabular-nums mt-0.5">
                        {formatPLN(bankBal)}
                      </p>
                      <p className="text-[9px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Zapisane w historii konta
                      </p>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => handleBuyConfigured(Boolean(existing))}
                    className="w-full min-h-[42px] rounded-xl bg-slate-900 dark:bg-emerald-600 hover:opacity-95 disabled:opacity-40 text-white text-xs font-bold cursor-pointer transition-opacity"
                  >
                    {canAfford
                      ? `${existing ? 'Kup nową konfigurację' : 'Kup smartfon'} — ${formatPLN(totalPrice)} (${effectivePayMethod === 'cash' ? 'Gotówka' : 'BLIK / mBank'})`
                      : `Za mało środków (${effectivePayMethod === 'cash' ? 'Gotówka' : 'mBank'}) — potrzeba ${formatPLN(totalPrice)}`}
                  </button>

                  {isUnderage && (
                    <button
                      type="button"
                      onClick={() =>
                        handleAskParentsForPhone(
                          selectedModel.id,
                          selectedColorId,
                          selectedInsurance
                        )
                      }
                      className="w-full min-h-[44px] rounded-xl border border-amber-500/60 bg-amber-500/15 hover:bg-amber-500/25 text-amber-900 dark:text-amber-200 text-xs font-bold cursor-pointer transition-colors"
                    >
                      👨‍👩‍👧 Zapytaj rodziców o zakup ({formatPLN(totalPrice)})
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* ============================================================
            TAB 1B: PHONE CATALOG LIST
        ============================================================ */}
        {activeTab === 'shop' && !selectedModel && (
          <div className={isStorefront ? 'grid grid-cols-1 md:grid-cols-2 gap-3' : 'space-y-2.5'}>
            {list.map((phone) => {
              const ownedRec = ownedById.get(phone.id);
              const isOwned = Boolean(ownedRec);
              const isEquipped = save.activePhoneId === phone.id;
              const displayColor = getPhoneColorById(ownedRec?.colorId);
              return (
                <div
                  key={phone.id}
                  className={`rounded-2xl border p-3 bg-white dark:bg-[#111827] space-y-2.5 transition-colors ${
                    isEquipped
                      ? 'border-emerald-600'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <PhoneBackPreview
                      phone={phone}
                      colorId={ownedRec?.colorId ?? DEFAULT_PHONE_COLOR_ID}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{phone.name}</p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {phone.tierLabel} · {phone.ramGb} GB · {phone.refreshHz} Hz · {phone.networkLabel}
                            {phone.foldable ? ' · Fold' : ''}
                          </p>
                        </div>
                        <span className="font-mono text-xs font-bold shrink-0 tabular-nums">
                          {formatPLN(phone.price)}
                        </span>
                      </div>

                      {isOwned && ownedRec && (
                        <p className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                          Posiadasz: {displayColor.name} · Bateria {Math.round(ownedRec.batteryHealthPct)}%
                          {ownedRec.insuranceTier !== 'brak'
                            ? ` · Ubezp. ${ownedRec.insuranceTier === 'premium' ? 'Premium' : 'Standard'}`
                            : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* 3-Column Realistic Hardware Specs */}
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-100 dark:border-slate-800 p-2 text-[10px]">
                    <div className="space-y-0.5">
                      <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                        <Gauge className="w-2.5 h-2.5 shrink-0" />
                        Mikrolagi
                      </span>
                      <p
                        className={`font-mono font-semibold tabular-nums ${
                          phone.openLagMs >= 1000
                            ? 'text-rose-600 dark:text-rose-400'
                            : phone.openLagMs >= 400
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {phone.openLagMs === 0 ? '0 ms' : `${phone.openLagMs} ms`}
                      </p>
                    </div>
                    <div className="space-y-0.5">
                      <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                        <BatteryCharging className="w-2.5 h-2.5 shrink-0" />
                        Bateria
                      </span>
                      <p className="font-mono font-semibold tabular-nums">
                        {formatPhoneBatteryMinutes(phone.batteryLifeMinutes)}
                      </p>
                    </div>
                    <div className="space-y-0.5">
                      <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                        <Zap className="w-2.5 h-2.5 shrink-0" />
                        Ładowanie
                      </span>
                      <p className="font-mono font-semibold tabular-nums">
                        {phone.chargeWatts}W · {phone.chargeSeconds}s
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-0.5">
                    {isEquipped ? (
                      <>
                        <div className="flex-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 py-1.5 text-center text-[11px] font-semibold">
                          Aktywny telefon
                        </div>
                        <button
                          type="button"
                          onClick={() => openConfigurator(phone.id)}
                          className="rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Zmień kolor / Kup nowy
                        </button>
                      </>
                    ) : isOwned ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleEquipExisting(phone.id)}
                          className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 py-1.5 text-[11px] font-semibold cursor-pointer"
                        >
                          Przełącz na ten model
                        </button>
                        <button
                          type="button"
                          onClick={() => openConfigurator(phone.id)}
                          className="rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Konfiguruj
                        </button>
                      </>
                    ) : (
                      <div className="w-full space-y-1.5">
                        <button
                          type="button"
                          onClick={() => openConfigurator(phone.id)}
                          className="w-full min-h-[38px] rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 py-2 text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
                        >
                          <Palette className="w-3.5 h-3.5" />
                          Wybierz kolor i ubezpieczenie (od {formatPLN(phone.price)})
                        </button>
                        {isUnderage && (
                          <button
                            type="button"
                            onClick={() => handleAskParentsForPhone(phone.id)}
                            className="w-full min-h-[40px] rounded-lg border border-amber-500/60 bg-amber-500/15 hover:bg-amber-500/25 text-amber-900 dark:text-amber-200 py-1.5 text-[11px] font-bold cursor-pointer"
                          >
                            👨‍👩‍👧 Zapytaj rodziców o zakup ({formatPLN(phone.price)})
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ============================================================
            TAB 2: SERWIS GSM, REKLAMACJE I SKUP TELEFONÓW
        ============================================================ */}
        {activeTab === 'service' && (
          <div className="space-y-3.5">
            {/* Device selector if player owns >1 phone */}
            {ownedList.length > 1 && (
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {ownedList.map((rec) => {
                  const m = getPhoneById(rec.phoneId);
                  const active = currentServiceRecord.phoneId === rec.phoneId;
                  return (
                    <button
                      key={rec.phoneId}
                      type="button"
                      onClick={() => {
                        setServicePhoneId(rec.phoneId);
                        setNotice(null);
                      }}
                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-200'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {m.name} {rec.phoneId === save.activePhoneId ? '(Aktywny)' : ''}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Diagnostics Header Card */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 space-y-3">
              <div className="flex items-center gap-3">
                <PhoneBackPreview
                  phone={currentServiceModel}
                  colorId={currentServiceRecord.colorId}
                  size="sm"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs font-bold truncate">
                    {currentServiceModel.name} — {currentServiceColor.name}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Pakiet ochrony:{' '}
                    <strong
                      className={
                        currentServiceRecord.insuranceTier === 'premium'
                          ? 'text-amber-600 dark:text-amber-400'
                          : currentServiceRecord.insuranceTier === 'standard'
                            ? 'text-sky-600 dark:text-sky-400'
                            : 'text-slate-500'
                      }
                    >
                      {currentServiceRecord.insuranceTier === 'premium'
                        ? '👑 Ubezpieczenie Premium (100% Gwarancja 0 zł)'
                        : currentServiceRecord.insuranceTier === 'standard'
                          ? '🛡️ Ubezpieczenie Standardowe (rozpatrzenie reklamacji)'
                          : '❌ Brak ubezpieczenia (naprawy odpłatne)'}
                    </strong>
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    Maks. poziom ładowania: {currentServiceRecord.maxChargeCapPct}% · Czas pracy: {Math.round(currentServiceRecord.usageMinutes / 60)} h gry
                  </p>
                </div>
              </div>

              {currentServiceRecord.lastClaimRejectionReason && (
                <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/45 p-2.5 text-[11px] text-rose-800 dark:text-rose-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  <span>{currentServiceRecord.lastClaimRejectionReason}</span>
                </div>
              )}

              {/* Payment method for out-of-pocket repairs */}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                <span className="text-slate-500 dark:text-slate-400 font-medium">
                  Płatność przy naprawie odpłatnej:
                </span>
                <div className="flex gap-1">
                  {isStorefront && (
                    <button
                      type="button"
                      onClick={() => setServicePayMethod('cash')}
                      className={`rounded-md px-2 py-1 text-[10px] font-bold cursor-pointer ${
                        effectiveServicePayMethod === 'cash'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      💵 Gotówka
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setServicePayMethod('bank')}
                    className={`rounded-md px-2 py-1 text-[10px] font-bold cursor-pointer ${
                      effectiveServicePayMethod === 'bank'
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    🏦 mBank
                  </button>
                </div>
              </div>
            </div>

            {/* Repair 1: Battery Replacement */}
            {(() => {
              const health = Math.round(currentServiceRecord.batteryHealthPct);
              const needsBattery = health < 100;
              const criticalBattery = health < 80;
              const isPremium = currentServiceRecord.insuranceTier === 'premium';
              const isStandard = currentServiceRecord.insuranceTier === 'standard';
              const standardRejected = Boolean(currentServiceRecord.standardClaimRejectedBattery);

              return (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BatteryCharging
                        className={`w-4 h-4 ${
                          criticalBattery
                            ? 'text-rose-500'
                            : needsBattery
                              ? 'text-amber-500'
                              : 'text-emerald-500'
                        }`}
                      />
                      <div>
                        <p className="text-xs font-bold">Wymiana ogniwa baterii (100%)</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          Kondycja: <strong className="font-mono">{health}%</strong> · Maks. ładowanie:{' '}
                          <strong className="font-mono">{currentServiceRecord.maxChargeCapPct}%</strong>
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums">
                      {isPremium
                        ? '0 zł (Premium)'
                        : isStandard && !standardRejected
                          ? `0 zł* / ${formatPLN(serviceCosts.batteryCost)}`
                          : formatPLN(serviceCosts.batteryCost)}
                    </span>
                  </div>

                  <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        criticalBattery
                          ? 'bg-rose-500'
                          : health < 90
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                      }`}
                      style={{ width: `${health}%` }}
                    />
                  </div>

                  {criticalBattery && (
                    <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                      Słaba żywotność baterii — ładowanie zablokowane na {currentServiceRecord.maxChargeCapPct}%. Wymagana wymiana w Serwisie GSM.
                    </p>
                  )}

                  {!needsBattery ? (
                    <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      Bateria jest fabrycznie sprawna (100% kondycji).
                    </div>
                  ) : isPremium ? (
                    <button
                      type="button"
                      onClick={() => handleServiceAction(currentServiceRecord.phoneId, 'battery')}
                      className="w-full min-h-[38px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <Crown className="w-3.5 h-3.5" />
                      Wymień baterię za 0 zł (Gwarancja Serwisu Premium)
                    </button>
                  ) : isStandard && !standardRejected ? (
                    <button
                      type="button"
                      onClick={() => handleServiceAction(currentServiceRecord.phoneId, 'battery')}
                      className="w-full min-h-[38px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      Zgłoś reklamację Standardową (0 zł · ryzyko odrzucenia ~45%)
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        handleServiceAction(currentServiceRecord.phoneId, 'battery', true)
                      }
                      className="w-full min-h-[38px] rounded-xl bg-slate-900 dark:bg-emerald-600 hover:opacity-95 text-white text-xs font-bold cursor-pointer"
                    >
                      Wymień baterię odpłatnie — {formatPLN(serviceCosts.batteryCost)} (
                      {effectiveServicePayMethod === 'cash' ? 'Gotówka' : 'mBank'})
                    </button>
                  )}
                </div>
              );
            })()}

            {/* Repair 2: Screen Burn-in Repair */}
            {(() => {
              const hasBurnIn = Boolean(currentServiceRecord.screenBurnIn);
              const isPremium = currentServiceRecord.insuranceTier === 'premium';
              const isStandard = currentServiceRecord.insuranceTier === 'standard';
              const standardRejected = Boolean(currentServiceRecord.standardClaimRejectedScreen);

              return (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Monitor
                        className={`w-4 h-4 ${hasBurnIn ? 'text-amber-500' : 'text-emerald-500'}`}
                      />
                      <div>
                        <p className="text-xs font-bold">Wymiana matrycy / usunięcie przebarwień</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          Stan ekranu:{' '}
                          <strong className={hasBurnIn ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}>
                            {hasBurnIn
                              ? `Wykryto przebarwienia matrycy (${Math.round(currentServiceRecord.screenBurnInSeverity)}%)`
                              : 'Idealny (brak wypaleń)'}
                          </strong>
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums">
                      {isPremium
                        ? '0 zł (Premium)'
                        : isStandard && !standardRejected
                          ? `0 zł* / ${formatPLN(serviceCosts.screenCost)}`
                          : formatPLN(serviceCosts.screenCost)}
                    </span>
                  </div>

                  {!hasBurnIn ? (
                    <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      Wyświetlacz bez przebarwień i wypalonych pikseli.
                    </div>
                  ) : isPremium ? (
                    <button
                      type="button"
                      onClick={() => handleServiceAction(currentServiceRecord.phoneId, 'screen')}
                      className="w-full min-h-[38px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <Crown className="w-3.5 h-3.5" />
                      Wymień ekran za 0 zł (Gwarancja Serwisu Premium)
                    </button>
                  ) : isStandard && !standardRejected ? (
                    <button
                      type="button"
                      onClick={() => handleServiceAction(currentServiceRecord.phoneId, 'screen')}
                      className="w-full min-h-[38px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      Zgłoś reklamację Standardową (0 zł · ryzyko odrzucenia ~45%)
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        handleServiceAction(currentServiceRecord.phoneId, 'screen', true)
                      }
                      className="w-full min-h-[38px] rounded-xl bg-slate-900 dark:bg-emerald-600 hover:opacity-95 text-white text-xs font-bold cursor-pointer"
                    >
                      Napraw ekran odpłatnie — {formatPLN(serviceCosts.screenCost)} (
                      {effectiveServicePayMethod === 'cash' ? 'Gotówka' : 'mBank'})
                    </button>
                  )}
                </div>
              );
            })()}

            {/* Skup GSM / Resale of Owned Phones */}
            {ownedList.length > 1 && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
                    Skup GSM / Odsprzedaż używanych telefonów
                  </p>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    Premia za kolory indywidualne
                  </span>
                </div>
                <div className="space-y-2">
                  {ownedList.map((rec) => {
                    const m = getPhoneById(rec.phoneId);
                    const c = getPhoneColorById(rec.colorId);
                    const val = calculatePhoneResaleValue(m, {
                      colorId: rec.colorId,
                      batteryHealthPct: rec.batteryHealthPct,
                      screenBurnIn: rec.screenBurnIn,
                      insuranceTier: rec.insuranceTier,
                    });
                    return (
                      <div
                        key={rec.phoneId}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PhoneBackPreview phone={m} colorId={rec.colorId} size="xs" />
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold truncate">
                              {m.name} — {c.name}
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                              Wycena: <strong className="text-emerald-600 dark:text-emerald-400">{formatPLN(val.resaleValue)}</strong>
                              {val.colorBonus > 0 ? ` (+${formatPLN(val.colorBonus)} za kolor)` : ''}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSellPhone(rec.phoneId, isStorefront ? 'cash' : 'bank')}
                          className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 text-[10px] font-bold cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          {isStorefront ? 'Sprzedaj (💵)' : 'Sprzedaj (🏦 mBank)'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
