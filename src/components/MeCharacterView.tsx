import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Check,
  Compass,
  Dumbbell,
  FileText,
  Footprints,
  Laptop,
  Plus,
  Shield,
  Shirt,
  Sparkles,
  User,
  Watch,
  X,
  Zap,
} from 'lucide-react';
import {
  getSkillLevelMeta,
  getSkillScoresMap,
  SKILL_DOMAIN_SPECS,
} from '../game/skillsExperience';
import { getCharacterEnergyVisualState, getPlayerAppearance } from '../game/characterAppearance';
import { formatPLN, getExactAge } from '../game/catalog';
import {
  equipWatch,
  getCharacterMaskingSummary,
  getEquippedGear,
  getEquippedOutfit,
  getEquippedWatch,
  getLegalState,
  getOwnedWatchIds,
  getPlayerBackpack,
  getPlayerTotalPrestige,
  toggleEquipMilitariaItem,
} from '../game/engine';
import { getHappinessStageInfo } from '../game/happiness';
import {
  ELECTRONICS_CATALOG,
  equipModularClothingItem,
  getEquippedClothingCombo,
  getPlayerElectronics,
  getPlayerHomeGym,
  getPlayerModularWardrobe,
  HOME_GYM_CATALOG,
  MODULAR_BOTTOMS,
  MODULAR_CLOTHING_CATALOG,
  MODULAR_CLOTHING_TIER_META,
  MODULAR_SHOES,
  MODULAR_TOPS,
} from '../game/mallAndWardrobe';
import {
  MILITARIA_ITEMS,
  WATCH_SHOP_CATALOG,
  ZabkaItemSpec,
} from '../game/realEstate';
import { getPoliceSystemState, saveMandatToDocuments } from '../game/policeSystem';
import { IssuedMandatDocument, SaveGame, WatchId } from '../game/types';
import { PlayerCharacterSprite, SaveCharacterAvatar } from './PlayerCharacterSprite';
import { MandatDocumentModal } from './police/MandatDocumentModal';

interface MeCharacterViewProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onOpenLive: () => void;
}

type CharacterSlot = 'head' | 'top' | 'bottom' | 'shoes' | 'watch' | 'hands';

export const MeCharacterView: React.FC<MeCharacterViewProps> = ({
  save,
  onUpdateSave,
  onOpenLive,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<CharacterSlot>('top');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [previewMandat, setPreviewMandat] = useState<IssuedMandatDocument | null>(null);

  const age = getExactAge(save.birthDate, save.currentDate);
  const legal = getLegalState(save);
  const policeState = useMemo(() => getPoliceSystemState(save), [save]);
  const savedMandaty = useMemo(
    () => policeState.issuedMandaty.filter((m) => m.savedToDocuments),
    [policeState.issuedMandaty]
  );
  const backpack = useMemo(() => getPlayerBackpack(save), [save]);
  const equippedGear = useMemo(() => getEquippedGear(save), [save]);
  const wardrobe = useMemo(() => getPlayerModularWardrobe(save), [save]);
  const combo = useMemo(() => getEquippedClothingCombo(save), [save]);
  const equippedOutfit = useMemo(() => getEquippedOutfit(save), [save]);
  const electronics = useMemo(() => getPlayerElectronics(save), [save]);
  const homeGym = useMemo(() => getPlayerHomeGym(save), [save]);
  const ownedWatchIds = useMemo(() => getOwnedWatchIds(save), [save]);
  const equippedWatch = useMemo(() => getEquippedWatch(save), [save]);
  const totalPrestige = useMemo(() => getPlayerTotalPrestige(save), [save]);
  const masking = useMemo(() => getCharacterMaskingSummary(save), [save]);
  const skillScores = useMemo(() => getSkillScoresMap(save), [save]);
  const readyDomainsCount = useMemo(
    () => SKILL_DOMAIN_SPECS.filter((d) => (skillScores[d.id] ?? 0) >= 35).length,
    [skillScores]
  );

  const ownedBalaclavas = useMemo(() => {
    const ownedIds = new Set(backpack.filter((b) => b.quantity > 0).map((b) => b.itemId));
    return MILITARIA_ITEMS.filter(
      (item) => item.militariaSlot === 'balaclava' && ownedIds.has(item.id)
    );
  }, [backpack]);

  const ownedGloves = useMemo(() => {
    const ownedIds = new Set(backpack.filter((b) => b.quantity > 0).map((b) => b.itemId));
    return MILITARIA_ITEMS.filter(
      (item) => item.militariaSlot === 'gloves' && ownedIds.has(item.id)
    );
  }, [backpack]);

  const ownedTops = useMemo(
    () => MODULAR_TOPS.filter((item) => wardrobe.ownedTopIds.includes(item.id)),
    [wardrobe.ownedTopIds]
  );
  const ownedBottoms = useMemo(
    () => MODULAR_BOTTOMS.filter((item) => wardrobe.ownedBottomIds.includes(item.id)),
    [wardrobe.ownedBottomIds]
  );
  const ownedShoes = useMemo(
    () => MODULAR_SHOES.filter((item) => wardrobe.ownedShoeIds.includes(item.id)),
    [wardrobe.ownedShoeIds]
  );
  const totalOwnedClothingCount =
    wardrobe.ownedTopIds.length + wardrobe.ownedBottomIds.length + wardrobe.ownedShoeIds.length;

  const ownedWatches = useMemo(
    () => WATCH_SHOP_CATALOG.filter((w) => ownedWatchIds.includes(w.id)),
    [ownedWatchIds]
  );

  const showFeedback = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
  };

  const handleToggleMilitaria = (item: ZabkaItemSpec) => {
    const res = toggleEquipMilitariaItem(save, item.id);
    if (res.error) {
      showFeedback('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) showFeedback('ok', res.message);
  };

  const handleUnequipSlot = (slot: 'head' | 'hands') => {
    const activeId = slot === 'head' ? equippedGear.balaclavaId : equippedGear.glovesId;
    if (!activeId) return;
    const res = toggleEquipMilitariaItem(save, activeId);
    if (res.error) {
      showFeedback('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) showFeedback('ok', res.message);
  };

  const handleEquipModularClothing = (itemId: string) => {
    const res = equipModularClothingItem(save, itemId);
    if (res.error) {
      showFeedback('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) showFeedback('ok', res.message);
  };

  const handleEquipWatch = (watchId: WatchId | null) => {
    const res = equipWatch(save, watchId);
    if (res.error) {
      showFeedback('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) showFeedback('ok', res.message);
  };

  const moodInfo = useMemo(
    () => getHappinessStageInfo(save.happiness, save.substances, save.arousalLevel),
    [save.happiness, save.substances, save.arousalLevel]
  );
  const appearance = useMemo(() => getPlayerAppearance(save), [save]);
  const energyVisual = useMemo(
    () => getCharacterEnergyVisualState(save.energy),
    [save.energy]
  );

  const maskingBreakdownParts: string[] = [];
  if (masking.balaclavaSpec) maskingBreakdownParts.push('Kominiarka');
  if (masking.glovesSpec) maskingBreakdownParts.push('Rękawiczki');
  if (masking.hasNightTracksuitBonus) maskingBreakdownParts.push('Ciemny komplet nocny');

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            Sylwetka postaci i szafa modułowa
          </p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white mt-0.5">
            {save.playerName} · {age.years} lat
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
          <span>
            Ubrania:{' '}
            <strong className="font-mono text-slate-900 dark:text-white tabular-nums">
              {totalOwnedClothingCount}/{MODULAR_CLOTHING_CATALOG.length}
            </strong>
          </span>
          <span>
            Zegarki:{' '}
            <strong className="font-mono text-slate-900 dark:text-white tabular-nums">
              {ownedWatches.length}/{WATCH_SHOP_CATALOG.length}
            </strong>
          </span>
          <span>
            Maskowanie:{' '}
            <strong
              className={`font-mono tabular-nums ${
                masking.maskingPct >= 60
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : masking.maskingPct > 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-900 dark:text-white'
              }`}
            >
              {masking.maskingPct}%
            </strong>
          </span>
          <button
            type="button"
            onClick={onOpenLive}
            className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer transition-colors"
          >
            <Compass className="w-3.5 h-3.5 text-amber-500" />
            <span>Amber Mall / Butiki / Militaria (Mapa)</span>
          </button>
        </div>
      </div>

      {/* Live Action Feedback */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-300 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
              : 'border-rose-300 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            aria-label="Zamknij komunikat"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main 2-Column Layout: Interactive Character Stage + Live Slot Wardrobe Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT / CENTER: CHARACTER SILHOUETTE STAGE WITH 3 INTERACTIVE "+" SLOTS */}
        <div className="lg:col-span-7 flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
          {/* Silhouette Canvas Container matching the exact #223747 portrait background */}
          <div className="relative w-full bg-[#223747] px-3 sm:px-6 pt-5 pb-2 flex items-center justify-center overflow-hidden">
            {/* Subtle radial spotlight behind character */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 42%, rgba(56,189,248,0.12) 0%, rgba(34,55,71,0) 64%)',
              }}
            />

            {/* Interactive Stage Frame */}
            <div className="relative w-full max-w-[470px] aspect-[470/480] flex items-center justify-center">
              {/* Connecting Thin SVG Leader Lines from the 6 "+" buttons to anatomical slots */}
              <svg
                viewBox="0 0 470 480"
                className="pointer-events-none absolute inset-0 w-full h-full z-10"
                preserveAspectRatio="xMidYMid meet"
                aria-hidden="true"
              >
                {/* Head leader line (right "+" -> head) */}
                <line
                  x1="410"
                  y1="84"
                  x2="260"
                  y2="105"
                  stroke={selectedSlot === 'head' ? '#38bdf8' : 'rgba(226,232,240,0.55)'}
                  strokeWidth={selectedSlot === 'head' ? '2' : '1.4'}
                  strokeDasharray={selectedSlot === 'head' ? undefined : '4 3'}
                />
                <circle
                  cx="260"
                  cy="105"
                  r="4"
                  fill={selectedSlot === 'head' ? '#38bdf8' : '#e2e8f0'}
                />

                {/* Top / Bluza leader line (left "+" -> chest) */}
                <line
                  x1="60"
                  y1="166"
                  x2="214"
                  y2="195"
                  stroke={selectedSlot === 'top' ? '#fbbf24' : 'rgba(226,232,240,0.55)'}
                  strokeWidth={selectedSlot === 'top' ? '2' : '1.4'}
                  strokeDasharray={selectedSlot === 'top' ? undefined : '4 3'}
                />
                <circle
                  cx="214"
                  cy="195"
                  r="4"
                  fill={selectedSlot === 'top' ? '#fbbf24' : '#e2e8f0'}
                />

                {/* Bottom / Spodnie leader line (left "+" -> trouser leg) */}
                <line
                  x1="60"
                  y1="372"
                  x2="216"
                  y2="345"
                  stroke={selectedSlot === 'bottom' ? '#818cf8' : 'rgba(226,232,240,0.55)'}
                  strokeWidth={selectedSlot === 'bottom' ? '2' : '1.4'}
                  strokeDasharray={selectedSlot === 'bottom' ? undefined : '4 3'}
                />
                <circle
                  cx="216"
                  cy="345"
                  r="4"
                  fill={selectedSlot === 'bottom' ? '#818cf8' : '#e2e8f0'}
                />

                {/* Hands leader line (right "+" -> right hand) */}
                <line
                  x1="410"
                  y1="252"
                  x2="294"
                  y2="280"
                  stroke={selectedSlot === 'hands' ? '#34d399' : 'rgba(226,232,240,0.55)'}
                  strokeWidth={selectedSlot === 'hands' ? '2' : '1.4'}
                  strokeDasharray={selectedSlot === 'hands' ? undefined : '4 3'}
                />
                <circle
                  cx="294"
                  cy="280"
                  r="4"
                  fill={selectedSlot === 'hands' ? '#34d399' : '#e2e8f0'}
                />

                {/* Watch leader line (left "+" -> left wrist) */}
                <line
                  x1="60"
                  y1="267"
                  x2="176"
                  y2="266"
                  stroke={selectedSlot === 'watch' ? '#eab308' : 'rgba(226,232,240,0.55)'}
                  strokeWidth={selectedSlot === 'watch' ? '2' : '1.4'}
                  strokeDasharray={selectedSlot === 'watch' ? undefined : '4 3'}
                />
                <circle
                  cx="176"
                  cy="266"
                  r="4"
                  fill={selectedSlot === 'watch' ? '#eab308' : '#e2e8f0'}
                />

                {/* Shoes leader line (right "+" -> right shoe) */}
                <line
                  x1="410"
                  y1="392"
                  x2="260"
                  y2="424"
                  stroke={selectedSlot === 'shoes' ? '#f97316' : 'rgba(226,232,240,0.55)'}
                  strokeWidth={selectedSlot === 'shoes' ? '2' : '1.4'}
                  strokeDasharray={selectedSlot === 'shoes' ? undefined : '4 3'}
                />
                <circle
                  cx="260"
                  cy="424"
                  r="4"
                  fill={selectedSlot === 'shoes' ? '#f97316' : '#e2e8f0'}
                />
              </svg>

              {/* Customizable Character Portrait + Live Layered Clothes, Shoes, Gear, Mood & Energy */}
              <div className="relative h-[92%] aspect-[9/16] select-none flex items-center justify-center">
                <PlayerCharacterSprite
                  appearance={appearance}
                  top={combo.top}
                  bottom={combo.bottom}
                  shoes={combo.shoes}
                  watch={equippedWatch}
                  balaclavaId={equippedGear.balaclavaId}
                  glovesId={equippedGear.glovesId}
                  energy={save.energy}
                  happiness={moodInfo.value}
                  isSyntheticEuphoria={moodInfo.isSyntheticEuphoria}
                  variant="full"
                  className="w-full h-full"
                />

                {/* Subtle live mood + energy tag */}
                <div className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1.5 rounded-lg bg-slate-950/85 border border-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-slate-100 whitespace-nowrap shadow">
                  <span>{moodInfo.emoji}</span>
                  <span>{equippedGear.balaclavaId ? moodInfo.displayLabel : moodInfo.facialMoodText}</span>
                  <span className="text-slate-500">·</span>
                  <span className="font-mono tabular-nums text-emerald-300">
                    ⚡ {Math.round(save.energy)}%
                  </span>
                </div>
              </div>

              {/* 1. HEAD "+" BUTTON (Top-Right) */}
              <div className="absolute right-1 sm:right-2 top-[13%] z-20 flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedSlot('head')}
                  aria-label="Głowa i kominiarka"
                  className={`relative w-11 h-11 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer shadow-lg ${
                    selectedSlot === 'head'
                      ? 'border-sky-400 bg-sky-500 text-white scale-105'
                      : equippedGear.balaclavaId
                        ? 'border-emerald-400 bg-slate-900/90 text-emerald-300 hover:bg-slate-800'
                        : 'border-white/75 bg-slate-900/80 text-white hover:bg-slate-800 hover:border-sky-300'
                  }`}
                >
                  {equippedGear.balaclavaId ? (
                    <span className="text-base leading-none">🥷</span>
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                </button>
                <span className="text-[10px] font-semibold tracking-wide text-slate-100 bg-slate-950/75 px-2 py-0.5 rounded-md whitespace-nowrap">
                  Głowa
                </span>
              </div>

              {/* 2. TOP / BLUZA "+" BUTTON (Upper-Left) */}
              <div className="absolute left-1 sm:left-2 top-[30%] z-20 flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedSlot('top')}
                  aria-label="Bluza i góra stroju"
                  className={`relative w-11 h-11 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer shadow-lg ${
                    selectedSlot === 'top'
                      ? 'border-amber-400 bg-amber-500 text-slate-950 scale-105'
                      : 'border-amber-400/80 bg-slate-900/90 text-amber-300 hover:bg-slate-800'
                  }`}
                >
                  <span className="text-base leading-none">{combo.top.icon}</span>
                </button>
                <span className="text-[10px] font-semibold tracking-wide text-slate-100 bg-slate-950/75 px-2 py-0.5 rounded-md whitespace-nowrap">
                  Bluza
                </span>
              </div>

              {/* 3. WATCH "+" BUTTON (Mid-Left) */}
              <div className="absolute left-1 sm:left-2 top-[51%] z-20 flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedSlot('watch')}
                  aria-label="Zegarek na nadgarstku"
                  className={`relative w-11 h-11 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer shadow-lg ${
                    selectedSlot === 'watch'
                      ? 'border-yellow-400 bg-yellow-500 text-slate-950 scale-105'
                      : equippedWatch
                        ? 'border-yellow-400 bg-slate-900/90 text-yellow-300 hover:bg-slate-800'
                        : 'border-white/75 bg-slate-900/80 text-white hover:bg-slate-800 hover:border-yellow-300'
                  }`}
                >
                  {equippedWatch ? (
                    <span className="text-base leading-none">{equippedWatch.icon}</span>
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                </button>
                <span className="text-[10px] font-semibold tracking-wide text-slate-100 bg-slate-950/75 px-2 py-0.5 rounded-md whitespace-nowrap">
                  Zegarek
                </span>
              </div>

              {/* 4. HANDS "+" BUTTON (Mid-Right) */}
              <div className="absolute right-1 sm:right-2 top-[48%] z-20 flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedSlot('hands')}
                  aria-label="Ręce i rękawiczki"
                  className={`relative w-11 h-11 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer shadow-lg ${
                    selectedSlot === 'hands'
                      ? 'border-emerald-400 bg-emerald-500 text-slate-950 scale-105'
                      : equippedGear.glovesId
                        ? 'border-emerald-400 bg-slate-900/90 text-emerald-300 hover:bg-slate-800'
                        : 'border-white/75 bg-slate-900/80 text-white hover:bg-slate-800 hover:border-emerald-300'
                  }`}
                >
                  {equippedGear.glovesId ? (
                    <span className="text-base leading-none">🧤</span>
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                </button>
                <span className="text-[10px] font-semibold tracking-wide text-slate-100 bg-slate-950/75 px-2 py-0.5 rounded-md whitespace-nowrap">
                  Ręce
                </span>
              </div>

              {/* 5. BOTTOM / SPODNIE "+" BUTTON (Lower-Left) */}
              <div className="absolute left-1 sm:left-2 top-[73%] z-20 flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedSlot('bottom')}
                  aria-label="Spodnie"
                  className={`relative w-11 h-11 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer shadow-lg ${
                    selectedSlot === 'bottom'
                      ? 'border-indigo-400 bg-indigo-500 text-white scale-105'
                      : 'border-indigo-400/80 bg-slate-900/90 text-indigo-300 hover:bg-slate-800'
                  }`}
                >
                  <span className="text-base leading-none">{combo.bottom.icon}</span>
                </button>
                <span className="text-[10px] font-semibold tracking-wide text-slate-100 bg-slate-950/75 px-2 py-0.5 rounded-md whitespace-nowrap">
                  Spodnie
                </span>
              </div>

              {/* 6. SHOES / BUTY "+" BUTTON (Lower-Right) */}
              <div className="absolute right-1 sm:right-2 top-[77%] z-20 flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedSlot('shoes')}
                  aria-label="Buty i obuwie"
                  className={`relative w-11 h-11 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer shadow-lg ${
                    selectedSlot === 'shoes'
                      ? 'border-orange-400 bg-orange-500 text-slate-950 scale-105'
                      : 'border-orange-400/80 bg-slate-900/90 text-orange-300 hover:bg-slate-800'
                  }`}
                >
                  <span className="text-base leading-none">{combo.shoes.icon}</span>
                </button>
                <span className="text-[10px] font-semibold tracking-wide text-slate-100 bg-slate-950/75 px-2 py-0.5 rounded-md whitespace-nowrap">
                  Buty
                </span>
              </div>
            </div>
          </div>

          {/* Character Active Equipment & Masking Summary Bar */}
          <div className="p-4 sm:p-5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700 dark:text-slate-300">
              <span>
                <strong className="text-slate-900 dark:text-white">Bluza:</strong>{' '}
                {combo.top.brand} {combo.top.name}
              </span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span>
                <strong className="text-slate-900 dark:text-white">Spodnie:</strong>{' '}
                {combo.bottom.brand} {combo.bottom.name}
              </span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span>
                <strong className="text-slate-900 dark:text-white">Buty:</strong>{' '}
                {combo.shoes.brand} {combo.shoes.name}
              </span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span>
                <strong className="text-slate-900 dark:text-white">Zegarek:</strong>{' '}
                {equippedWatch ? equippedWatch.shortName : 'Brak'}
              </span>
            </div>

            {combo.styleSummary && (
              <div className="rounded-xl border border-amber-300/70 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/25 px-3 py-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                ✨ Styl zestawu: {combo.styleSummary}
              </div>
            )}

            {/* Masking Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                  <Shield className="w-3.5 h-3.5 text-emerald-500" />
                  <span>
                    Maskowanie: {masking.maskingPct}%
                    {maskingBreakdownParts.length > 0
                      ? ` — ${maskingBreakdownParts.join(' + ')}`
                      : ' — Brak ochrony przed monitoringiem'}
                  </span>
                </span>
                {totalPrestige > 0 && (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                    <Sparkles className="w-3 h-3" />
                    +{totalPrestige} prestiżu
                  </span>
                )}
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    masking.maskingPct >= 65
                      ? 'bg-emerald-500'
                      : masking.maskingPct > 0
                        ? 'bg-amber-500'
                        : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                  style={{ width: `${Math.max(masking.maskingPct, 2)}%` }}
                />
              </div>
            </div>

            {/* Active Outfit, Electronics & Home Gym Effect Notes */}
            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <p>
                <strong className="text-slate-800 dark:text-slate-200">Łączny efekt stroju:</strong>{' '}
                {equippedOutfit.effectSummary}.
                {legal.activeInvestigation &&
                  save.outfitDisguiseUsedInvestigationId !== legal.activeInvestigation.id && (
                    <span className="text-amber-600 dark:text-amber-400 font-semibold">
                      {' '}
                      Trwa dochodzenie policji — zmiana elementu garderoby obniży szansę rozpoznania o 15%!
                    </span>
                  )}
              </p>
              {equippedWatch && (
                <p>
                  <strong className="text-slate-800 dark:text-slate-200">Zegarek:</strong>{' '}
                  {equippedWatch.name} — {equippedWatch.effectSummary}.
                </p>
              )}
              <div className="pt-1 flex flex-wrap items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300">
                  <Laptop className="w-3.5 h-3.5 text-sky-500" />
                  Elektronika:{' '}
                  <strong className="font-mono tabular-nums">
                    {electronics.ownedIds.length}/{ELECTRONICS_CATALOG.length}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300">
                  <Dumbbell className="w-3.5 h-3.5 text-emerald-500" />
                  Siłownia w domu:{' '}
                  <strong className="font-mono tabular-nums">
                    {homeGym.ownedIds.length}/{HOME_GYM_CATALOG.length}
                  </strong>
                </span>
              </div>
            </div>

            {/* Energy & Posture State Bar */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
                  <Zap
                    className={`w-3.5 h-3.5 ${
                      energyVisual.level === 'high'
                        ? 'text-emerald-500'
                        : energyVisual.level === 'normal'
                          ? 'text-sky-500'
                          : energyVisual.level === 'low'
                            ? 'text-amber-500'
                            : 'text-rose-500'
                    }`}
                  />
                  <span>Energia i postawa: {energyVisual.label}</span>
                </span>
                <span className="font-mono font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {Math.round(save.energy)}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    energyVisual.level === 'high'
                      ? 'bg-emerald-500'
                      : energyVisual.level === 'normal'
                        ? 'bg-sky-500'
                        : energyVisual.level === 'low'
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                  }`}
                  style={{ width: `${Math.max(save.energy, 3)}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                {energyVisual.postureText}
              </p>
            </div>

            {/* Emotional Mood & Happiness Stage Panel */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
                  <span>{moodInfo.emoji}</span>
                  <span>
                    Samopoczucie: {moodInfo.displayLabel} ({moodInfo.displaySublabel})
                  </span>
                </span>
                <span className="font-mono font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {moodInfo.value}%
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${moodInfo.barClass}`}
                  style={{ width: `${Math.max(moodInfo.value, 3)}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                {moodInfo.description} <strong className="text-slate-800 dark:text-slate-200">{moodInfo.gameplayEffect}.</strong>
              </p>
              {moodInfo.isSyntheticEuphoria && (
                <p className="rounded-lg border border-fuchsia-400/50 bg-fuchsia-50 dark:bg-fuchsia-950/40 px-2.5 py-1 text-[11px] font-semibold text-fuchsia-800 dark:text-fuchsia-200">
                  Sztuczna euforia (efekt używek) — po ustaniu działania fazy nastrój gwałtownie spadnie.
                </p>
              )}
              {(save.happinessHistory || []).length > 0 && (
                <div className="pt-1 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Ostatnie impulsy nastroju
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(save.happinessHistory || []).slice(0, 3).map((entry) => (
                      <span
                        key={entry.id}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-950/60 px-2 py-0.5 text-[10px] text-slate-700 dark:text-slate-300"
                      >
                        <span>{entry.stageEmoji}</span>
                        <span className="truncate max-w-[160px]">{entry.reason}</span>
                        <strong
                          className={`font-mono tabular-nums ${
                            entry.delta >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {entry.delta >= 0 ? `+${entry.delta}%` : `${entry.delta}%`}
                        </strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: SLOT SELECTOR / WARDROBE PANEL */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-4">
          {/* 6-Tab Slot Switcher synced with the "+" buttons */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 dark:bg-slate-950 p-1">
            {(
              [
                { id: 'top', label: '👕 Bluzy', count: ownedTops.length },
                { id: 'bottom', label: '👖 Spodnie', count: ownedBottoms.length },
                { id: 'shoes', label: '👟 Buty', count: ownedShoes.length },
                { id: 'watch', label: '⌚ Zegarek', count: ownedWatches.length },
                { id: 'head', label: '🥷 Głowa', count: ownedBalaclavas.length },
                { id: 'hands', label: '🧤 Ręce', count: ownedGloves.length },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedSlot(tab.id)}
                className={`min-h-[38px] rounded-lg px-2 py-1.5 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedSlot === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          {/* SLOT 1: HEAD / BALACLAVAS */}
          {selectedSlot === 'head' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-950 dark:text-white">
                    🥷 Głowa / Kominiarka
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Ukrywa twarz przed kamerami CCTV i świadkami podczas akcji.
                  </p>
                </div>
                {equippedGear.balaclavaId && (
                  <button
                    type="button"
                    onClick={() => handleUnequipSlot('head')}
                    className="min-h-[36px] shrink-0 rounded-xl border border-rose-300 dark:border-rose-800/70 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                  >
                    Zdejmij
                  </button>
                )}
              </div>

              {ownedBalaclavas.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-5 text-center space-y-2.5">
                  <User className="w-7 h-7 mx-auto text-slate-400" />
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Brak kominiarek w Ekwipunku
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Odwiedź <strong>Sklep Militaria 24</strong> na mapie 2D („Na żywo”), aby kupić kominiarkę lub komin taktyczny.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenLive}
                    className="min-h-[38px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 px-4 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    Przejdź na mapę (Na żywo)
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {ownedBalaclavas.map((item) => {
                    const isEquipped = equippedGear.balaclavaId === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`rounded-xl border p-3 flex items-center justify-between gap-3 transition-colors ${
                          isEquipped
                            ? 'border-sky-500 bg-sky-50/60 dark:bg-sky-500/10'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50'
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-xs font-bold text-slate-900 dark:text-white">
                            {item.icon} {item.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {item.effectSummary}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleMilitaria(item)}
                          className={`min-h-[36px] shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                            isEquipped
                              ? 'border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                              : 'bg-sky-600 hover:bg-sky-500 text-white'
                          }`}
                        >
                          {isEquipped ? 'Zdejmij' : 'Załóż'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SLOTS: TOP / BOTTOM / SHOES (MODULAR MIX-AND-MATCH WARDROBE) */}
          {(selectedSlot === 'top' || selectedSlot === 'bottom' || selectedSlot === 'shoes') && (() => {
            const slotItems =
              selectedSlot === 'top'
                ? ownedTops
                : selectedSlot === 'bottom'
                  ? ownedBottoms
                  : ownedShoes;
            const totalCatalogCount =
              selectedSlot === 'top'
                ? MODULAR_TOPS.length
                : selectedSlot === 'bottom'
                  ? MODULAR_BOTTOMS.length
                  : MODULAR_SHOES.length;
            const equippedId =
              selectedSlot === 'top'
                ? combo.top.id
                : selectedSlot === 'bottom'
                  ? combo.bottom.id
                  : combo.shoes.id;
            const slotTitle =
              selectedSlot === 'top'
                ? '👕 Bluzy, Koszulki i Góra'
                : selectedSlot === 'bottom'
                  ? '👖 Spodnie, Dresy i Jeansy'
                  : '👟 Buty i Obuwie';

            return (
              <div className="space-y-3">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-950 dark:text-white">
                    {slotTitle} ({slotItems.length}/{totalCatalogCount})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Łącz dowolnie bluzy, spodnie i buty. Nowe rzeczy (od używanych od 19 zł po marki luksusowe) kupisz w{' '}
                    <strong>Galerii Amber Mall</strong>, w butikach na mapie lub online na{' '}
                    <strong>ModaMix.pl</strong> i <strong>LumpexOnline.pl</strong>.
                  </p>
                </div>

                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-0.5">
                  {slotItems.map((item) => {
                    const isEquipped = equippedId === item.id;
                    const tierMeta = MODULAR_CLOTHING_TIER_META[item.tier];
                    return (
                      <div
                        key={item.id}
                        className={`rounded-xl border p-3 flex items-center justify-between gap-3 transition-colors ${
                          isEquipped
                            ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-500/10'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div
                            className="w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-700 shrink-0 flex items-center justify-center text-base"
                            style={{ backgroundColor: item.primaryHex }}
                          >
                            <span>{item.icon}</span>
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                              {item.brand} · {item.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              <span className={`font-semibold ${tierMeta.accentClass}`}>
                                {tierMeta.label}
                              </span>
                              {' · '}
                              {item.prestigeBonus > 0 ? `+${item.prestigeBonus} prestiżu` : 'Podstawowy'}
                              {item.jobInterviewBonus > 0 ? ` · +${item.jobInterviewBonus}% etat` : ''}
                              {item.nightStealthBonus > 0 ? ` · +${item.nightStealthBonus}% noc` : ''}
                            </p>
                          </div>
                        </div>
                        {isEquipped ? (
                          <span className="inline-flex items-center gap-1 shrink-0 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                            <Check className="w-3.5 h-3.5" />
                            Założone
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleEquipModularClothing(item.id)}
                            className="min-h-[36px] shrink-0 rounded-xl bg-amber-600 hover:bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                          >
                            Załóż
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {slotItems.length < totalCatalogCount && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Do odkrycia jeszcze <strong>{totalCatalogCount - slotItems.length}</strong> modeli w Amber Mall i sklepach internetowych.
                    </p>
                    <button
                      type="button"
                      onClick={onOpenLive}
                      className="min-h-[36px] shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-amber-400 dark:border-amber-600/70 px-3 py-1.5 text-xs font-bold text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/10 cursor-pointer"
                    >
                      {selectedSlot === 'shoes' ? (
                        <Footprints className="w-3.5 h-3.5" />
                      ) : (
                        <Shirt className="w-3.5 h-3.5" />
                      )}
                      <span>Amber Mall</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })()}

          {/* SLOT 3: WATCH / WRIST */}
          {selectedSlot === 'watch' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-950 dark:text-white">
                    ⌚ Zegarek na nadgarstku ({ownedWatches.length}/{WATCH_SHOP_CATALOG.length})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Dodaje prestiżu, poprawia wrażenie w pracy i w mSĄD. Od tanich modeli po złoto 18k i diamenty.
                  </p>
                </div>
                {equippedWatch && (
                  <button
                    type="button"
                    onClick={() => handleEquipWatch(null)}
                    className="min-h-[36px] shrink-0 rounded-xl border border-rose-300 dark:border-rose-800/70 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                  >
                    Zdejmij
                  </button>
                )}
              </div>

              {ownedWatches.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-5 text-center space-y-2.5">
                  <Watch className="w-7 h-7 mx-auto text-amber-500" />
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Nie masz jeszcze żadnego zegarka
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Odwiedź <strong>Salon Zegarków „Chrono Lux”</strong> na mapie 2D („Na żywo”) — ceny zaczynają się już od 120 zł, aż po modele ze złota i diamentów!
                  </p>
                  <button
                    type="button"
                    onClick={onOpenLive}
                    className="min-h-[38px] rounded-xl bg-amber-600 hover:bg-amber-500 text-white px-4 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    Przejdź na mapę (Na żywo)
                  </button>
                </div>
              ) : (
                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-0.5">
                  {ownedWatches.map((w) => {
                    const isEquipped = equippedWatch?.id === w.id;
                    return (
                      <div
                        key={w.id}
                        className={`rounded-xl border p-3 flex items-center justify-between gap-3 transition-colors ${
                          isEquipped
                            ? 'border-yellow-500 bg-yellow-50/70 dark:bg-yellow-500/10'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div
                            className="w-9 h-9 rounded-full border-2 shrink-0 flex items-center justify-center relative"
                            style={{ backgroundColor: w.dialHex, borderColor: w.caseHex }}
                          >
                            <span className="text-xs">{w.icon}</span>
                            {w.hasDiamonds && (
                              <span className="absolute -top-1 -right-1 text-[10px]">💎</span>
                            )}
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                              {w.name}
                            </p>
                            <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                              {w.materialLabel}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {w.effectSummary}
                            </p>
                          </div>
                        </div>
                        {isEquipped ? (
                          <button
                            type="button"
                            onClick={() => handleEquipWatch(null)}
                            className="min-h-[36px] shrink-0 rounded-xl border border-rose-300 dark:border-rose-700 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            Zdejmij
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleEquipWatch(w.id)}
                            className="min-h-[36px] shrink-0 rounded-xl bg-amber-600 hover:bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                          >
                            Załóż
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {ownedWatches.length < WATCH_SHOP_CATALOG.length && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    W Salonie Zegarków czeka jeszcze <strong>{WATCH_SHOP_CATALOG.length - ownedWatches.length}</strong> modeli (od{' '}
                    {formatPLN(
                      WATCH_SHOP_CATALOG.find((w) => !ownedWatchIds.includes(w.id))?.price ?? 120
                    )}
                    ).
                  </p>
                  <button
                    type="button"
                    onClick={onOpenLive}
                    className="min-h-[36px] shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-yellow-400 dark:border-yellow-600/70 px-3 py-1.5 text-xs font-bold text-amber-700 dark:text-yellow-300 hover:bg-yellow-50 dark:hover:bg-yellow-500/10 cursor-pointer"
                  >
                    <Watch className="w-3.5 h-3.5" />
                    <span>Salon</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* SLOT 4: HANDS / GLOVES */}
          {selectedSlot === 'hands' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-950 dark:text-white">
                    🧤 Ręce / Rękawiczki
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Chronią przed zostawieniem odcisków palców i poprawiają precyzję zamków.
                  </p>
                </div>
                {equippedGear.glovesId && (
                  <button
                    type="button"
                    onClick={() => handleUnequipSlot('hands')}
                    className="min-h-[36px] shrink-0 rounded-xl border border-rose-300 dark:border-rose-800/70 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                  >
                    Zdejmij
                  </button>
                )}
              </div>

              {ownedGloves.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-5 text-center space-y-2.5">
                  <Shield className="w-7 h-7 mx-auto text-slate-400" />
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Brak rękawiczek w Ekwipunku
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Kup rękawiczki (nitrylowe, robocze, Mechanix, skórzane lub kevlarowe) w <strong>Sklepie Militaria 24</strong> na mapie 2D.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenLive}
                    className="min-h-[38px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 px-4 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    Przejdź na mapę (Na żywo)
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {ownedGloves.map((item) => {
                    const isEquipped = equippedGear.glovesId === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`rounded-xl border p-3 flex items-center justify-between gap-3 transition-colors ${
                          isEquipped
                            ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-500/10'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50'
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-xs font-bold text-slate-900 dark:text-white">
                            {item.icon} {item.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {item.effectSummary}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleMilitaria(item)}
                          className={`min-h-[36px] shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                            isEquipped
                              ? 'border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          }`}
                        >
                          {isEquipped ? 'Zdejmij' : 'Załóż'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Doświadczenie zawodowe i umiejętności (Podpowiedź do zakładania firmy) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h3 className="font-display text-base font-bold text-slate-950 dark:text-white">
                Doświadczenie i umiejętności branżowe
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Wskazówka przy zakładaniu własnej firmy (próg praktyka: 35%). Bez doświadczenia w branży grożą potknięcia finansowe i niechęć.
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 font-mono tabular-nums">
            Gotowe branże: {readyDomainsCount}/{SKILL_DOMAIN_SPECS.length}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {SKILL_DOMAIN_SPECS.map((spec) => {
            const score = skillScores[spec.id] ?? 0;
            const lvl = getSkillLevelMeta(score);
            const ready = score >= 35;
            return (
              <div
                key={spec.id}
                className={`rounded-xl border p-3 space-y-1.5 ${
                  ready
                    ? 'border-emerald-300/70 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {spec.emoji} {spec.name}
                  </span>
                  <span className="font-mono text-xs font-bold tabular-nums text-slate-900 dark:text-white shrink-0">
                    {score}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      score >= 60
                        ? 'bg-emerald-500'
                        : score >= 35
                          ? 'bg-sky-500'
                          : score >= 15
                            ? 'bg-amber-500'
                            : 'bg-rose-400'
                    }`}
                    style={{ width: `${Math.max(3, score)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-[10.5px]">
                  <span className={`font-semibold ${lvl.toneClass}`}>{lvl.label}</span>
                  <span className={ready ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-amber-600 dark:text-amber-400'}>
                    {ready ? '✓ Pewny start firmy' : '⚠️ Ryzyko potknięć'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                  {spec.helpfulJobsHint}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Dokumenty postaci — Zapisane Mandaty Karne */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h3 className="font-display text-base font-bold text-slate-950 dark:text-white">
              Dokumenty postaci · Mandaty Karne ({savedMandaty.length})
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Wszystkie wydane blankiety: {policeState.issuedMandaty.length}
          </span>
        </div>

        {savedMandaty.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Brak zapisanych mandatów w dokumentach postaci. Przyjęte mandaty możesz zapisać bezpośrednio po kontroli lub w aplikacji mObywatel.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {savedMandaty.map((mandat) => (
              <div
                key={mandat.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                    Seria {mandat.series} nr {mandat.number} · {formatPLN(mandat.amountPln)}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                    {mandat.offenseDescription}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {mandat.issuedDate} {mandat.issuedTime} · {mandat.location}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewMandat(mandat)}
                  className="shrink-0 whitespace-nowrap rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 px-3 py-1.5 text-xs font-bold cursor-pointer hover:opacity-90"
                >
                  Otwórz dokument
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {previewMandat && (
        <MandatDocumentModal
          mandat={
            policeState.issuedMandaty.find((m) => m.id === previewMandat.id) || previewMandat
          }
          onSaveToDocuments={(mId) => {
            const res = saveMandatToDocuments(save, mId);
            onUpdateSave(res.nextState);
            showFeedback('ok', res.message);
          }}
          onClose={() => setPreviewMandat(null)}
        />
      )}
    </div>
  );
};

export const CharacterAvatarThumb: React.FC<{
  save: SaveGame;
  className?: string;
}> = ({ save, className = 'w-16 h-16' }) => {
  return (
    <SaveCharacterAvatar
      save={save}
      variant="portrait"
      className={`rounded-full ${className}`}
    />
  );
};

