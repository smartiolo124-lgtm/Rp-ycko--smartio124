import React, { useMemo, useState } from 'react';
import { Backpack, Banknote, CheckCircle2, MapPin, Shield, Smartphone, Trash2, Wrench } from 'lucide-react';
import { formatPLN } from '../game/catalog';
import {
  buyOrEquipSmartphone,
  discardBackpackItem,
  getBackpackCount,
  getEnergolUsageToday,
  getOwnedPhonesList,
  getPlayerBackpack,
  getSubstancesState,
  sellOwnedSmartphone,
  sellStrippedPartsFromInventory,
  toggleEquipMilitariaItem,
  useBackpackItem,
  useStreetSubstance,
} from '../game/engine';
import {
  getDistanceToNearestRoad,
  isPointFarFromRoad,
  isPointInAnyHidingAlley,
  playLiveSfx,
} from '../game/liveWorld';
import { getMedicationById, getMedicationDosesUsedToday } from '../game/healthWelfare';
import {
  calculatePhoneResaleValue,
  getPhoneById,
  getPhoneColorById,
} from '../game/phones';
import {
  getIntoxicationBadge,
  getMilitariaItemById,
  getZabkaItemById,
  INVENTORY_CATEGORIES,
  MAX_BACKPACK_CAPACITY,
  ZabkaItemSpec,
} from '../game/realEstate';
import {
  formatGramsPL,
  getPowderDoseThresholds,
  getTotalCarriedDrugGrams,
  roundGrams,
  STREET_SUBSTANCES,
} from '../game/substances';
import {
  BackpackItemStack,
  InventoryCategory,
  SaveGame,
  StreetSubstanceId,
  SubstanceUseHidingPlace,
} from '../game/types';
import {
  resolveStolenVictimPhoneDisposal,
} from '../game/carjackingSystem';
import { PhoneBackPreview } from './phone/PhoneBackPreview';
import { StolenVictimPhoneModal } from './StolenVictimPhoneModal';

export interface InventoryUsedEventDetail {
  text: string;
  isTobacco: boolean;
  isVape: boolean;
  isAlcohol: boolean;
  isCannabis?: boolean;
  smokeDurationMs?: number;
  doseGrams?: number;
  itemId: string;
}

export function dispatchInventoryUsedEffect(spec: ZabkaItemSpec, bubbleText: string): void {
  if (typeof window === 'undefined') return;
  const detail: InventoryUsedEventDetail = {
    text: bubbleText,
    isTobacco: Boolean(spec.isTobacco),
    isVape: Boolean(spec.isVape),
    isAlcohol: Boolean(spec.isAlcohol),
    itemId: spec.id,
  };
  window.dispatchEvent(new CustomEvent<InventoryUsedEventDetail>('mylifelab:item-used', { detail }));
}

interface InventoryPanelProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onToast?: (type: 'ok' | 'err', text: string) => void;
  onOpenLive?: () => void;
  compact?: boolean;
  hidingPlace?: SubstanceUseHidingPlace;
}

export const InventoryPanel: React.FC<InventoryPanelProps> = ({
  save,
  onUpdateSave,
  onToast,
  onOpenLive,
  compact = false,
  hidingPlace,
}) => {
  const [category, setCategory] = useState<'all' | InventoryCategory>('all');
  const [localToast, setLocalToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [pendingPublicConfirm, setPendingPublicConfirm] = useState<{
    id: StreetSubstanceId;
    grams: number;
  } | null>(null);

  const emitToast = (type: 'ok' | 'err', text: string) => {
    if (onToast) {
      onToast(type, text);
    } else {
      setLocalToast({ type, text });
    }
  };

  const backpack = getPlayerBackpack(save);
  const ownedPhones = getOwnedPhonesList(save);
  const activeStolenPhones = (save.stolenVictimPhones || []).filter(
    (p) => p.disposedStatus === 'active'
  );
  const [openVictimPhoneId, setOpenVictimPhoneId] = useState<string | null>(null);
  const totalCount = getBackpackCount(save);
  const energolUsedToday = getEnergolUsageToday(save);
  const restLevel = Math.round(typeof save.restLevel === 'number' ? save.restLevel : 92);
  const intoxLevel = typeof save.intoxicationLevel === 'number' ? save.intoxicationLevel : 0;
  const intoxBadge = getIntoxicationBadge(intoxLevel);

  const subState = getSubstancesState(save);
  const carriedCannabis = subState.backpack.cannabisGrams;
  const carriedPowder = subState.backpack.whitePowderGrams;
  const carriedDrugsTotal = getTotalCarriedDrugGrams(subState.backpack);
  const powderThresholds = getPowderDoseThresholds(subState.powderTolerance);

  const [cannabisDoseGrams, setCannabisDoseGrams] = useState<number>(0.5);
  const [powderDoseGrams, setPowderDoseGrams] = useState<number>(powderThresholds.standardDoseGrams);

  const effectiveCannabisDose = useMemo(() => {
    if (carriedCannabis < 0.2) return 0.5;
    return roundGrams(Math.min(carriedCannabis, Math.max(0.2, cannabisDoseGrams || 0.5)));
  }, [carriedCannabis, cannabisDoseGrams]);

  const effectivePowderDose = useMemo(() => {
    if (carriedPowder < 0.2) return powderThresholds.standardDoseGrams;
    return roundGrams(
      Math.min(carriedPowder, Math.max(0.2, powderDoseGrams || powderThresholds.standardDoseGrams))
    );
  }, [carriedPowder, powderDoseGrams, powderThresholds.standardDoseGrams]);

  const distanceFromRoadPx = useMemo(() => {
    if (
      typeof save.playerLocation?.x === 'number' &&
      typeof save.playerLocation?.y === 'number'
    ) {
      return getDistanceToNearestRoad(save.playerLocation.x, save.playerLocation.y);
    }
    return 0;
  }, [save.playerLocation]);

  const effectiveHidingPlace: SubstanceUseHidingPlace = useMemo(() => {
    const zone = save.playerLocation?.zone;
    if (hidingPlace === 'parked_car' || zone === 'auto' || save.activeDrive?.isDriving) {
      return 'parked_car';
    }
    if (hidingPlace) return hidingPlace;
    if (zone === 'dom') return 'apartment';
    if (zone === 'budynek') return 'wc_toilet';
    if (
      typeof save.playerLocation?.x === 'number' &&
      typeof save.playerLocation?.y === 'number'
    ) {
      if (isPointInAnyHidingAlley(save.playerLocation.x, save.playerLocation.y)) {
        return 'zabka_alley';
      }
      if (isPointFarFromRoad(save.playerLocation.x, save.playerLocation.y)) {
        return 'far_from_road';
      }
    }
    return 'open_street';
  }, [hidingPlace, save.playerLocation, save.activeDrive]);

  const resolvedItems = useMemo(() => {
    return backpack
      .map((stack) => {
        const spec = getZabkaItemById(stack.itemId);
        if (!spec) return null;
        return { stack, spec };
      })
      .filter((entry): entry is { stack: BackpackItemStack; spec: ZabkaItemSpec } => Boolean(entry));
  }, [backpack]);

  const filteredItems = useMemo(() => {
    if (category === 'all') return resolvedItems;
    return resolvedItems.filter((entry) => entry.spec.category === category);
  }, [resolvedItems, category]);

  const categoryCounts = useMemo(() => {
    const map: Record<'all' | InventoryCategory, number> = {
      all: totalCount,
      alcohol: 0,
      drinks: 0,
      food: 0,
      stimulants: 0,
      militaria: 0,
      medicine: 0,
    };
    for (const { stack, spec } of resolvedItems) {
      map[spec.category] += stack.quantity;
    }
    return map;
  }, [resolvedItems, totalCount]);

  const equippedGloves = save.equippedGear?.glovesId
    ? getMilitariaItemById(save.equippedGear.glovesId)
    : null;
  const equippedBalaclava = save.equippedGear?.balaclavaId
    ? getMilitariaItemById(save.equippedGear.balaclavaId)
    : null;
  const equippedWeapon = save.equippedGear?.weaponId
    ? getMilitariaItemById(save.equippedGear.weaponId)
    : null;

  const handleToggleEquip = (itemId: string) => {
    const res = toggleEquipMilitariaItem(save, itemId);
    if (res.error) {
      emitToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('cash');
    emitToast('ok', res.message || 'Zaktualizowano wyposażenie taktyczne.');
  };

  const handleUse = (itemId: string) => {
    const res = useBackpackItem(save, itemId);
    if (res.error) {
      playLiveSfx('lock_miss');
      emitToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    if (res.usedSpec && res.bubbleText) {
      dispatchInventoryUsedEffect(res.usedSpec, res.bubbleText);
    }
    playLiveSfx('cash');
    emitToast('ok', res.message || 'Użyto przedmiotu.');
  };

  const handleDiscard = (itemId: string, mode: 'one' | 'all') => {
    const res = discardBackpackItem(save, itemId, mode);
    if (res.error) {
      emitToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    emitToast('ok', res.message || 'Wyrzucono przedmiot.');
  };

  const handleUseStreetSubstance = (
    id: StreetSubstanceId,
    grams: number,
    forcePublic = false
  ) => {
    if (effectiveHidingPlace === 'open_street' && !forcePublic) {
      setPendingPublicConfirm({ id, grams });
      playLiveSfx('lock_miss');
      emitToast(
        'err',
        'Jesteś przy samej drodze! Odejdź dalej od ulicy, schowaj się w zaułku, mieszkaniu lub aucie — albo potwierdź poniżej użycie na widoku.'
      );
      return;
    }

    const res = useStreetSubstance(
      save,
      id,
      grams,
      effectiveHidingPlace,
      forcePublic,
      distanceFromRoadPx
    );
    if (res.error) {
      playLiveSfx('lock_miss');
      emitToast('err', res.error);
      return;
    }
    setPendingPublicConfirm(null);
    onUpdateSave(res.nextState);
    if (typeof window !== 'undefined') {
      const actualDose = roundGrams(grams);
      const bubbleText =
        id === 'cannabis'
          ? actualDose >= 3.0
            ? `🌿 Potężny buch (${formatGramsPL(actualDose)})...`
            : actualDose >= 1.5
              ? `🌿 Mocne uderzenie (${formatGramsPL(actualDose)})...`
              : '🌿 Błogi spokój...'
          : res.isOverdose
            ? '⚡ ZA DUŻA DAWKA!'
            : `❄️ Pobudzenie (${formatGramsPL(actualDose)})!`;
      const smokeDurationMs =
        id === 'cannabis' ? Math.min(34000, Math.round(18000 + actualDose * 4500)) : undefined;
      window.dispatchEvent(
        new CustomEvent<InventoryUsedEventDetail>('mylifelab:item-used', {
          detail: {
            text: bubbleText,
            isTobacco: id === 'cannabis',
            isVape: false,
            isAlcohol: false,
            isCannabis: id === 'cannabis',
            smokeDurationMs,
            doseGrams: actualDose,
            itemId: id,
          },
        })
      );
    }
    playLiveSfx(res.witnessAlert ? 'alarm' : 'cash');
    emitToast(res.witnessAlert ? 'err' : 'ok', res.message || 'Zażyto substancję.');
  };

  const showStreetSubstancesBlock =
    (category === 'all' || category === 'stimulants') &&
    (carriedDrugsTotal > 0 ||
      subState.cannabisPhaseMinutesLeft > 0 ||
      subState.powderPhaseMinutesLeft > 0 ||
      subState.powderComedownMinutesLeft > 0 ||
      subState.powderTolerance > 0 ||
      subState.wokeUpGroggyAndSad);

  const hidingPlaceLabel =
    effectiveHidingPlace === 'wc_toilet'
      ? '🚻 W toalecie WC (0% ryzyka policji)'
      : effectiveHidingPlace === 'apartment'
        ? 'W ukryciu: Mieszkanie'
        : effectiveHidingPlace === 'zabka_alley'
          ? 'W ukryciu: Zaułek za Żabką'
          : effectiveHidingPlace === 'parked_car'
            ? '🚘 W samochodzie (0% ryzyka)'
            : effectiveHidingPlace === 'far_from_road'
              ? 'Z dala od drogi (min. ryzyko patrolu)'
              : '⚠️ Widok publiczny — ukryj się!';

  return (
    <div className={compact ? 'space-y-3' : 'space-y-5'}>
      {localToast && !onToast && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-center justify-between gap-2 ${
            localToast.type === 'err'
              ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
              : 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
          }`}
        >
          <span>{localToast.text}</span>
          <button
            type="button"
            onClick={() => setLocalToast(null)}
            className="text-[11px] font-bold opacity-70 hover:opacity-100 cursor-pointer"
          >
            Zamknij
          </button>
        </div>
      )}

      {/* ULTRA-COMPACT MINIMALIST STATUS BAR */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 p-2 space-y-1.5 text-xs">
        <div className="grid grid-cols-3 gap-1.5 text-[11px] font-semibold">
          <div className="flex items-center justify-between bg-white dark:bg-slate-950 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800">
            <span className="text-amber-500 truncate">🎒 Plecak</span>
            <span className="font-mono font-bold">{totalCount}/{MAX_BACKPACK_CAPACITY}</span>
          </div>
          <div className="flex items-center justify-between bg-white dark:bg-slate-950 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800">
            <span className="text-sky-400 truncate">⚡ Wypocz.</span>
            <span className="font-mono font-bold">{restLevel}%</span>
          </div>
          <div className="flex items-center justify-between bg-white dark:bg-slate-950 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800">
            <span className="text-amber-400 truncate">🍺 Upojenie</span>
            <span className="font-bold truncate">{intoxBadge.label}</span>
          </div>
        </div>

        {/* Minimal Tactical Gear Row */}
        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] bg-white dark:bg-slate-950 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800">
          <span className="font-bold text-emerald-500 shrink-0">🪖 Sprzęt:</span>
          <div className="flex flex-wrap items-center gap-1 text-[10px] truncate">
            <span className={equippedGloves ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>
              🧤 {equippedGloves ? equippedGloves.name : 'Brak'}
            </span>
            <span className="text-slate-600">·</span>
            <span className={equippedBalaclava ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>
              🥷 {equippedBalaclava ? equippedBalaclava.name : 'Zdjęta'}
            </span>
            <span className="text-slate-600">·</span>
            <span className={equippedWeapon ? 'text-amber-400 font-semibold' : 'text-slate-500'}>
              🔪 {equippedWeapon ? equippedWeapon.name : 'Brak'}
            </span>
          </div>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {INVENTORY_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          const count = categoryCounts[cat.id];
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                active
                  ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-400'
                  : compact
                    ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span>{cat.icon}</span>
              <span>{cat.label}</span>
              <span className="font-mono text-[10px] opacity-80">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Street Substances (Cygan / Zaułek za Żabką) */}
      {showStreetSubstancesBlock && (
        <div className="rounded-2xl border border-purple-500/40 bg-purple-950/15 dark:bg-purple-950/35 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-sm">🕶️</span>
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-purple-800 dark:text-purple-200">
                Substancje z ulicy ({formatGramsPL(carriedDrugsTotal)})
              </h4>
            </div>
            <span
              className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold ${
                effectiveHidingPlace === 'open_street'
                  ? 'border-rose-500/60 bg-rose-500/15 text-rose-700 dark:text-rose-200'
                  : 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
              }`}
            >
              {hidingPlaceLabel}
            </span>
          </div>

          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
            Zażycie suszu oraz proszków <strong>w samochodzie ma 0% ryzyka</strong> (pełne bezpieczeństwo przed patrolem). Poza autem zażywaj w mieszkaniu, w zaułku lub z dala od drogi. Nadmiar towaru możesz też schować{' '}
            <strong>pod łóżkiem w sypialni</strong>.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {/* Cannabis Card */}
            <div className="rounded-xl border border-emerald-500/35 bg-white/90 dark:bg-slate-900/90 p-2.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {STREET_SUBSTANCES.cannabis.icon} {STREET_SUBSTANCES.cannabis.shortName}
                  </p>
                  <p className="text-[10px] text-emerald-700 dark:text-emerald-300 font-semibold">
                    {STREET_SUBSTANCES.cannabis.tagline}
                  </p>
                </div>
                <span className="font-mono text-xs font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatGramsPL(carriedCannabis)}
                </span>
              </div>

              {subState.cannabisPhaseMinutesLeft > 0 && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  🌿 Aktywna faza ({Math.ceil(subState.cannabisPhaseMinutesLeft)} min
                  {(subState.cannabisSessionGrams ?? 0) >= 1.5
                    ? ` · mocne uderzenie ${formatGramsPL(subState.cannabisSessionGrams || 0)}`
                    : ''}
                  ) — pełen relaks bez obaw o patrol.
                </div>
              )}

              {carriedCannabis >= 0.2 && (
                <div className="rounded-lg border border-emerald-500/25 bg-emerald-950/5 dark:bg-emerald-950/30 p-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      Wybierz dawkę (ile g):
                    </span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {formatGramsPL(effectiveCannabisDose)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[0.5, 1, 1.5, 2, 3, 5].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        disabled={carriedCannabis < preset}
                        onClick={() => setCannabisDoseGrams(preset)}
                        className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                          Math.abs(effectiveCannabisDose - preset) < 0.05
                            ? 'border-emerald-500 bg-emerald-600 text-white'
                            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                        }`}
                      >
                        {formatGramsPL(preset)}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setCannabisDoseGrams(carriedCannabis)}
                      className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
                        Math.abs(effectiveCannabisDose - carriedCannabis) < 0.05
                          ? 'border-emerald-500 bg-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                      }`}
                    >
                      Max
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={effectiveCannabisDose <= 0.2}
                      onClick={() =>
                        setCannabisDoseGrams(
                          roundGrams(Math.max(0.2, effectiveCannabisDose - (effectiveCannabisDose > 2 ? 0.5 : 0.1)))
                        )
                      }
                      className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold text-xs cursor-pointer disabled:opacity-40"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={0.2}
                      max={Math.max(0.2, carriedCannabis)}
                      step={0.1}
                      value={effectiveCannabisDose}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (Number.isFinite(val)) {
                          setCannabisDoseGrams(roundGrams(Math.min(carriedCannabis, Math.max(0.2, val))));
                        }
                      }}
                      className="flex-1 min-w-0 h-7 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-center font-mono text-xs font-bold text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      disabled={effectiveCannabisDose >= carriedCannabis}
                      onClick={() =>
                        setCannabisDoseGrams(
                          roundGrams(
                            Math.min(carriedCannabis, effectiveCannabisDose + (effectiveCannabisDose >= 2 ? 0.5 : 0.1))
                          )
                        )
                      }
                      className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold text-xs cursor-pointer disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                  {effectiveCannabisDose >= 1.5 && (
                    <p className="text-[10px] font-semibold text-amber-600 dark:text-amber-300 leading-tight">
                      💨 Duża dawka — dłuższe palenie, mocne uderzenie i lekkie rozlanie obrazu.
                    </p>
                  )}
                </div>
              )}

              <button
                type="button"
                disabled={carriedCannabis < 0.2}
                onClick={() => handleUseStreetSubstance('cannabis', effectiveCannabisDose, false)}
                className="w-full min-h-[36px] rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed"
              >
                {carriedCannabis < 0.2
                  ? 'Brak suszu (min. 0,2g)'
                  : effectiveHidingPlace === 'wc_toilet'
                    ? `🌿 Zapal w toalecie WC (−${formatGramsPL(effectiveCannabisDose)} · 0% ryzyka policji)`
                    : effectiveHidingPlace === 'parked_car'
                      ? `🌿 Zapal w samochodzie (−${formatGramsPL(effectiveCannabisDose)} · 0% ryzyka)`
                      : effectiveHidingPlace === 'far_from_road'
                        ? `🌿 Zapal z dala od drogi (−${formatGramsPL(effectiveCannabisDose)})`
                        : `🌿 Zapal w ukryciu (−${formatGramsPL(effectiveCannabisDose)})`}
              </button>
            </div>

            {/* White Powder Card */}
            <div className="rounded-xl border border-sky-500/35 bg-white/90 dark:bg-slate-900/90 p-2.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {STREET_SUBSTANCES.white_powder.icon} {STREET_SUBSTANCES.white_powder.shortName}
                  </p>
                  <p className="text-[10px] text-sky-700 dark:text-sky-300 font-semibold">
                    Tolerancja: {Math.round(subState.powderTolerance)}% · {powderThresholds.toleranceStageLabel}
                  </p>
                </div>
                <span className="font-mono text-xs font-black text-sky-600 dark:text-sky-400 tabular-nums">
                  {formatGramsPL(carriedPowder)}
                </span>
              </div>

              {subState.powderPhaseMinutesLeft > 0 && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-[10px] font-bold text-rose-700 dark:text-rose-200">
                  🔴 {subState.powderOverdoseActive ? 'PRZEDAWKOWANIE (+55% biegu)' : 'Pobudzenie (+48% biegu)'} (
                  {Math.ceil(subState.powderPhaseMinutesLeft)} min)
                </div>
              )}
              {subState.powderComedownMinutesLeft > 0 && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[10px] font-bold text-amber-700 dark:text-amber-200">
                  🌫️ Zjazd po proszku ({Math.ceil(subState.powderComedownMinutesLeft)} min) — sen teraz da niewyspanie
                </div>
              )}

              {carriedPowder >= 0.2 && (
                <div className="rounded-lg border border-sky-500/25 bg-sky-950/5 dark:bg-sky-950/30 p-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      Wybierz dawkę (ile g):
                    </span>
                    <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
                      {formatGramsPL(effectivePowderDose)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[0.2, 0.5, 1, 2, 3, 5].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        disabled={carriedPowder < preset}
                        onClick={() => setPowderDoseGrams(preset)}
                        className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                          Math.abs(effectivePowderDose - preset) < 0.05
                            ? 'border-sky-500 bg-sky-600 text-white'
                            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-sky-400'
                        }`}
                      >
                        {formatGramsPL(preset)}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPowderDoseGrams(carriedPowder)}
                      className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
                        Math.abs(effectivePowderDose - carriedPowder) < 0.05
                          ? 'border-sky-500 bg-sky-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-sky-400'
                      }`}
                    >
                      Max
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={effectivePowderDose <= 0.2}
                      onClick={() =>
                        setPowderDoseGrams(
                          roundGrams(Math.max(0.2, effectivePowderDose - (effectivePowderDose > 2 ? 0.5 : 0.1)))
                        )
                      }
                      className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold text-xs cursor-pointer disabled:opacity-40"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={0.2}
                      max={Math.max(0.2, carriedPowder)}
                      step={0.1}
                      value={effectivePowderDose}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (Number.isFinite(val)) {
                          setPowderDoseGrams(roundGrams(Math.min(carriedPowder, Math.max(0.2, val))));
                        }
                      }}
                      className="flex-1 min-w-0 h-7 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-center font-mono text-xs font-bold text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      disabled={effectivePowderDose >= carriedPowder}
                      onClick={() =>
                        setPowderDoseGrams(
                          roundGrams(
                            Math.min(carriedPowder, effectivePowderDose + (effectivePowderDose >= 2 ? 0.5 : 0.1))
                          )
                        )
                      }
                      className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold text-xs cursor-pointer disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUseStreetSubstance('white_powder', effectivePowderDose, false)}
                    className={`w-full min-h-[34px] rounded-lg text-white text-[11px] font-bold cursor-pointer px-2 ${
                      effectivePowderDose >= powderThresholds.overdoseThresholdGrams
                        ? 'bg-rose-600 hover:bg-rose-500'
                        : 'bg-sky-600 hover:bg-sky-500'
                    }`}
                  >
                    ❄️ Zażyj wybraną dawkę (−{formatGramsPL(effectivePowderDose)})
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={carriedPowder < powderThresholds.standardDoseGrams}
                  onClick={() =>
                    handleUseStreetSubstance('white_powder', powderThresholds.standardDoseGrams, false)
                  }
                  className="min-h-[34px] rounded-lg border border-sky-500/40 bg-sky-600/15 hover:bg-sky-600/25 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-sky-700 dark:text-sky-200 text-[10px] font-bold cursor-pointer disabled:cursor-not-allowed px-2"
                >
                  Standard ({formatGramsPL(powderThresholds.standardDoseGrams)})
                </button>
                <button
                  type="button"
                  disabled={carriedPowder < powderThresholds.overdoseThresholdGrams}
                  onClick={() =>
                    handleUseStreetSubstance(
                      'white_powder',
                      powderThresholds.overdoseThresholdGrams,
                      false
                    )
                  }
                  className="min-h-[34px] rounded-lg border border-rose-500/50 bg-rose-600/20 hover:bg-rose-600/30 disabled:border-slate-300 dark:disabled:border-slate-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-rose-700 dark:text-rose-200 text-[10px] font-bold cursor-pointer disabled:cursor-not-allowed px-2"
                >
                  ⚡ Duża ({formatGramsPL(powderThresholds.overdoseThresholdGrams)})
                </button>
              </div>
            </div>
          </div>

          {(subState.sceneryGrayscalePct > 0 || subState.wokeUpGroggyAndSad) && (
            <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-900/80 px-2.5 py-1.5 text-[11px] text-slate-700 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
              {subState.sceneryGrayscalePct > 0 && (
                <span>
                  🌫️ Długofalowa szarość scenerii: <strong>{Math.round(subState.sceneryGrayscalePct)}%</strong> (odstawienie lub kolejna dawka zmienia obraz)
                </span>
              )}
              {subState.wokeUpGroggyAndSad && (
                <span>😞 Skutek snu w fazie proszku: Niewyspany i przygnębiony</span>
              )}
            </div>
          )}

          {pendingPublicConfirm && effectiveHidingPlace === 'open_street' && (
            <div className="rounded-xl border-2 border-rose-500 bg-rose-950/90 p-2.5 text-rose-100 space-y-2">
              <p className="text-[11px] font-bold">
                ⚠️ Jesteś na otwartej ulicy! Jeśli użyjesz tego teraz na widoku przechodniów, świadek może natychmiast zadzwonić pod 112 (status POSZUKIWANY).
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleUseStreetSubstance(
                      pendingPublicConfirm.id,
                      pendingPublicConfirm.grams,
                      true
                    )
                  }
                  className="rounded-lg bg-rose-600 hover:bg-rose-500 px-3 py-1.5 text-[11px] font-extrabold text-white cursor-pointer"
                >
                  Ryzykuj i użyj na ulicy ({formatGramsPL(pendingPublicConfirm.grams)})
                </button>
                <button
                  type="button"
                  onClick={() => setPendingPublicConfirm(null)}
                  className="rounded-lg border border-slate-600 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-[11px] font-semibold text-slate-200 cursor-pointer"
                >
                  Anuluj — idę się schować
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Inventory Items List */}
      {filteredItems.length === 0 && !showStreetSubstancesBlock ? (
        <div
          className={`rounded-2xl border border-dashed p-6 text-center space-y-2.5 ${
            compact
              ? 'border-slate-300 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300'
              : 'border-slate-300 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50'
          }`}
        >
          <p className="text-sm font-semibold">
            {totalCount === 0
              ? 'Twój Ekwipunek jest pusty.'
              : 'Brak przedmiotów w wybranej kategorii.'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Odwiedź sklep <strong className="text-emerald-600 dark:text-emerald-400">Żabka 24h</strong> w trybie Na żywo, aby kupić napoje, jedzenie, używki lub alkohol.
          </p>
          {onOpenLive && (
            <button
              type="button"
              onClick={onOpenLive}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              Przejdź do mapy Na żywo
            </button>
          )}
        </div>
      ) : (
        <div
          className={`grid gap-2.5 ${
            compact ? 'grid-cols-1 max-h-[46vh] overflow-y-auto pr-1' : 'grid-cols-1 md:grid-cols-2'
          }`}
        >
          {filteredItems.map(({ stack, spec }) => {
            const packSize = spec.packSize || 20;
            const packUnits =
              typeof stack.packUnitsLeft === 'number' ? stack.packUnitsLeft : packSize;
            const energolBlocked = spec.id === 'energol' && energolUsedToday >= 3;
            const medSpec = spec.category === 'medicine' ? getMedicationById(spec.id) : undefined;
            const medDosesToday = medSpec ? getMedicationDosesUsedToday(save, medSpec.id) : 0;
            const medBlocked = Boolean(medSpec && medDosesToday >= medSpec.dailyDoseLimit);
            const useDisabled = energolBlocked || medBlocked;

            const qtyLabel = spec.isPack
              ? stack.quantity > 1
                ? `×${stack.quantity} · aktywna ${packUnits}/${packSize} szt.`
                : `${packUnits}/${packSize} szt.`
              : `×${stack.quantity}`;

            return (
              <div
                key={spec.id}
                className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                  compact
                    ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/85 text-slate-900 dark:text-slate-100'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-lg leading-none">{spec.icon}</span>
                    <p
                      className={`text-sm font-bold truncate ${
                        compact ? 'text-slate-900 dark:text-white' : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {spec.name}
                    </p>
                    <span className="rounded-md bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-700 dark:text-amber-500 shrink-0">
                      {qtyLabel}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-500">
                    {spec.effectSummary}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {spec.description}
                  </p>

                   {spec.id === 'energol' && (
                    <p
                      className={`text-[10px] font-semibold ${
                        energolBlocked ? 'text-rose-500 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      Spożycie dzisiaj: {energolUsedToday}/3 puszki
                    </p>
                  )}

                  {medSpec && (
                    <p
                      className={`text-[10px] font-semibold tabular-nums ${
                        medBlocked ? 'text-rose-500 dark:text-rose-400' : 'text-teal-700 dark:text-teal-300'
                      }`}
                    >
                      Dawki dzisiaj: {medDosesToday}/{medSpec.dailyDoseLimit} ·{' '}
                      {medSpec.requiresPrescription ? 'Na e-Receptę' : 'Bez recepty'}
                    </p>
                  )}

                  {spec.category === 'militaria' && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {stack.purchasedPaymentMethod === 'bank' ? (
                        <span className="rounded bg-rose-500/15 border border-rose-500/35 px-1.5 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-300">
                          💳 Zakupiono kartą / BLIK (Ślad w mBanku)
                        </span>
                      ) : stack.purchasedPaymentMethod === 'cash' ? (
                        <span className="rounded bg-emerald-500/15 border border-emerald-500/35 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          💵 Zakupiono gotówką (Brak śladu w banku)
                        </span>
                      ) : null}
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  {spec.category === 'militaria' ? (
                    (() => {
                      const isEquipped =
                        save.equippedGear?.glovesId === spec.id ||
                        save.equippedGear?.balaclavaId === spec.id ||
                        save.equippedGear?.weaponId === spec.id;
                      const isPassiveTool = spec.id === 'militaria_nozyce';
                      return isPassiveTool ? (
                        <span className="rounded-xl bg-slate-800 border border-slate-700 px-3 py-1.5 text-[11px] font-bold text-amber-300">
                          ✂️ Narzędzie w plecaku
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleEquip(spec.id)}
                          className={`min-w-[92px] rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                            isEquipped
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-emerald-700 hover:bg-emerald-600 text-white'
                          }`}
                        >
                          {isEquipped ? 'Zdejmij / Schowaj' : spec.actionVerb}
                        </button>
                      );
                    })()
                  ) : (
                    <button
                      type="button"
                      disabled={useDisabled}
                      onClick={() => handleUse(spec.id)}
                      className={`min-w-[82px] rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                        useDisabled
                          ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                          : spec.isAlcohol
                            ? 'bg-amber-600 hover:bg-amber-500 text-white cursor-pointer'
                            : spec.isTobacco
                              ? 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer'
                              : spec.category === 'medicine'
                                ? 'bg-teal-600 hover:bg-teal-500 text-white cursor-pointer'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                      }`}
                    >
                      {energolBlocked
                        ? 'Limit 3/3'
                        : medBlocked && medSpec
                          ? `Limit ${medDosesToday}/${medSpec.dailyDoseLimit}`
                          : spec.actionVerb}
                    </button>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleDiscard(spec.id, 'one')}
                      title={stack.quantity > 1 ? 'Wyrzuć 1 sztukę' : 'Wyrzuć przedmiot'}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                        compact
                          ? 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-rose-500/50 hover:text-rose-500'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-rose-500/50 hover:text-rose-500'
                      }`}
                    >
                      <Trash2 className="w-3 h-3" />
                      {stack.quantity > 1 ? 'Wyrzuć 1' : 'Wyrzuć'}
                    </button>

                    {stack.quantity > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDiscard(spec.id, 'all')}
                        title="Wyrzuć cały stos"
                        className={`rounded-lg border px-1.5 py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                          compact
                            ? 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-rose-500/50 hover:text-rose-500'
                            : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-rose-500/50 hover:text-rose-500'
                        }`}
                      >
                        Wszystko
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* STRIPPED CAR PARTS STORED IN EKWIPUNEK (OPCJA 3: Wykręć części na miejscu) */}
      {Array.isArray(save.strippedPartsInventory) && save.strippedPartsInventory.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-950/20 dark:bg-amber-950/35 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-700 dark:text-amber-300">
              <Wrench className="w-4 h-4 text-amber-500 shrink-0" />
              🔧 Wykręcone części samochodowe ({save.strippedPartsInventory.length})
            </span>
            <span className="text-[11px] font-mono text-amber-700/80 dark:text-amber-300/80">
              Gotowe do spieniężenia u pasera
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {save.strippedPartsInventory.map((pkg) => (
              <div
                key={pkg.id}
                className="rounded-xl border border-amber-500/30 bg-white dark:bg-slate-900 p-3 flex flex-col justify-between gap-2.5 shadow-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      🔧 Części z {pkg.carLabel}
                    </p>
                    <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                      +{formatPLN(pkg.cashValue)} ({pkg.marketValuePct}%)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Zdemontowano ({pkg.partsCount}/5): <span className="font-medium">{pkg.partsNames.join(', ')}</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const res = sellStrippedPartsFromInventory(save, pkg.id);
                    if (res.error) {
                      emitToast('err', res.error);
                      return;
                    }
                    onUpdateSave(res.nextState);
                    playLiveSfx('cash');
                    emitToast('ok', res.message || `Spieniężono części za +${formatPLN(pkg.cashValue)}!`);
                  }}
                  className="w-full rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs py-2 px-3 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <Banknote className="w-3.5 h-3.5 shrink-0" />
                  Spienięż u pasera (+{formatPLN(pkg.cashValue)} do portfela)
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* OWNED SMARTPHONES WITH BACK COVER PREVIEW & COLOR */}
      {ownedPhones.length > 0 && (
        <div className="rounded-xl border border-sky-500/35 bg-sky-950/10 dark:bg-slate-900/80 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-sky-700 dark:text-sky-300">
              <Smartphone className="w-4 h-4 text-sky-500 shrink-0" />
              📱 Posiadane Smartfony ({ownedPhones.length})
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              Kolory indywidualne podnoszą wycenę skupu
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {ownedPhones.map((rec) => {
              const model = getPhoneById(rec.phoneId);
              const colorSpec = getPhoneColorById(rec.colorId);
              const isActive = save.activePhoneId === rec.phoneId;
              const resale = calculatePhoneResaleValue(model, {
                colorId: rec.colorId,
                batteryHealthPct: rec.batteryHealthPct,
                screenBurnIn: rec.screenBurnIn,
                insuranceTier: rec.insuranceTier,
              });
              return (
                <div
                  key={rec.phoneId}
                  className={`rounded-xl border p-2.5 flex items-center gap-3 ${
                    isActive
                      ? 'border-sky-500/60 bg-white dark:bg-slate-900 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/60'
                  }`}
                >
                  <PhoneBackPreview phone={model} colorId={rec.colorId} size="xs" />

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {model.name} — {colorSpec.name}
                      </p>
                      {isActive && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          Aktywny
                        </span>
                      )}
                    </div>

                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      🔋 Kondycja:{' '}
                      <strong
                        className={
                          rec.batteryHealthPct < 80
                            ? 'text-rose-500'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }
                      >
                        {Math.round(rec.batteryHealthPct)}%
                      </strong>
                      {' · '}
                      {rec.screenBurnIn ? (
                        <span className="text-amber-500 font-semibold">Ekran: przebarwienia</span>
                      ) : (
                        <span>Ekran: OK</span>
                      )}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10px]">
                      <span className="inline-flex items-center gap-0.5 text-slate-600 dark:text-slate-300 font-mono">
                        Wycena skupu:{' '}
                        <strong className="text-emerald-600 dark:text-emerald-400">
                          {formatPLN(resale.resaleValue)}
                        </strong>
                        {resale.colorBonus > 0 && (
                          <span className="text-amber-600 dark:text-amber-400">
                            {' '}
                            (+{formatPLN(resale.colorBonus)} kolor)
                          </span>
                        )}
                      </span>
                      {rec.insuranceTier !== 'brak' && (
                        <span className="inline-flex items-center gap-0.5 text-sky-600 dark:text-sky-400 font-semibold">
                          <Shield className="w-2.5 h-2.5" />
                          {rec.insuranceTier === 'premium' ? 'Premium' : 'Standard'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1 shrink-0">
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = buyOrEquipSmartphone(save, rec.phoneId);
                          if (res.error) {
                            emitToast('err', res.error);
                            return;
                          }
                          onUpdateSave(res.nextState);
                          emitToast('ok', res.message || `Aktywowano ${model.name}.`);
                        }}
                        className="rounded-lg bg-sky-600 hover:bg-sky-500 px-2.5 py-1.5 text-[10px] font-bold text-white cursor-pointer"
                      >
                        Używaj
                      </button>
                    )}
                    {ownedPhones.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = sellOwnedSmartphone(save, rec.phoneId, 'cash');
                          if (res.error) {
                            emitToast('err', res.error);
                            return;
                          }
                          onUpdateSave(res.nextState);
                          playLiveSfx('cash');
                          emitToast('ok', res.message || `Sprzedano ${model.name} w Skupie GSM.`);
                        }}
                        className="rounded-lg border border-amber-500/50 bg-amber-500/15 hover:bg-amber-500/25 px-2.5 py-1.5 text-[10px] font-bold text-amber-700 dark:text-amber-300 cursor-pointer"
                      >
                        Sprzedaj
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* STOLEN VICTIM PHONES (SMS RELATIVES FOR URGENT BLIK / SELL / DISCARD) */}
      {activeStolenPhones.length > 0 && (
        <div className="rounded-xl border border-amber-500/45 bg-amber-950/15 dark:bg-slate-900/85 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-600 dark:text-amber-300">
              <Smartphone className="w-4 h-4 text-amber-500 shrink-0" />
              📱 Skradzione telefony ofiar ({activeStolenPhones.length})
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              Napisz do bliskich o pilny BLIK lub sprzedaj paserowi GSM
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {activeStolenPhones.map((ph) => {
              const contactedCount = ph.relatives.filter((r) => r.contacted).length;
              return (
                <div
                  key={ph.id}
                  className="rounded-xl border border-amber-500/40 bg-white/85 dark:bg-slate-950/80 p-2.5 flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {ph.phoneModel} · {ph.victimName}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {ph.vehicleLabel} [{ph.plateNumber}] · Kontakty: {contactedCount}/{ph.relatives.length} użyte
                    </p>
                    <p className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                      Wycena pasera GSM: {formatPLN(ph.phoneValuePln)}
                      {ph.policeTraceTriggered && (
                        <span className="ml-2 text-rose-500">· ⚠️ Ślad SIM</span>
                      )}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setOpenVictimPhoneId(ph.id)}
                      className="rounded-lg bg-amber-500 hover:bg-amber-400 px-2.5 py-1 text-[10px] font-black text-slate-950 cursor-pointer"
                    >
                      📲 SMS do bliskich
                    </button>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          const res = resolveStolenVictimPhoneDisposal(save, ph.id, 'sell');
                          if (res.error) {
                            emitToast('err', res.error);
                            return;
                          }
                          onUpdateSave(res.nextState);
                          playLiveSfx('cash');
                          emitToast('ok', res.message);
                        }}
                        className="flex-1 rounded-lg border border-emerald-500/50 bg-emerald-500/15 hover:bg-emerald-500/25 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer"
                      >
                        Sprzedaj
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = resolveStolenVictimPhoneDisposal(save, ph.id, 'discard');
                          if (res.error) {
                            emitToast('err', res.error);
                            return;
                          }
                          onUpdateSave(res.nextState);
                          emitToast('ok', res.message);
                        }}
                        className="rounded-lg border border-rose-500/45 bg-rose-500/10 hover:bg-rose-500/20 px-2 py-1 text-[10px] font-bold text-rose-600 dark:text-rose-300 cursor-pointer"
                        title="Wyrzuć telefon (usuń ślad)"
                      >
                        Wyrzuć
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {openVictimPhoneId && (
        <StolenVictimPhoneModal
          save={save}
          initialPhoneId={openVictimPhoneId}
          onUpdateSave={onUpdateSave}
          onClose={() => setOpenVictimPhoneId(null)}
          onToast={emitToast}
        />
      )}
    </div>
  );
};

interface InventoryViewProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onOpenLive: () => void;
  onClose?: () => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  save,
  onUpdateSave,
  onOpenLive,
  onClose,
}) => {
  return (
    <div className="space-y-4 max-w-4xl mx-auto pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Backpack className="w-5 h-5 text-amber-500" />
            Ekwipunek gracza
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Wszystkie zakupy ze sklepu Żabka trafiają tutaj. Możesz z nich skorzystać w dowolnej chwili.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <span>✕</span>
              <span>Zamknij</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenLive}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer shrink-0"
          >
            <MapPin className="w-4 h-4" />
            Idź do Żabki (Na żywo)
          </button>
        </div>
      </div>

      <InventoryPanel
        save={save}
        onUpdateSave={onUpdateSave}
        onOpenLive={onOpenLive}
        compact
      />

      {/* Prominent Centered Close Button */}
      {onClose && (
        <div className="flex justify-center pt-4 pb-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm py-3 px-8 shadow-lg transition-all cursor-pointer inline-flex items-center gap-2"
          >
            <span className="text-base font-black">✕</span>
            <span>Zamknij okno ekwipunku</span>
          </button>
        </div>
      )}
    </div>
  );
};
