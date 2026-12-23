import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Plus, X } from 'lucide-react';
import { getPlayerAppearance } from '../game/characterAppearance';
import { getExactAge } from '../game/catalog';
import {
  equipWatch,
  getEquippedGear,
  getEquippedWatch,
  getOwnedWatchIds,
  getPlayerBackpack,
  toggleEquipMilitariaItem,
} from '../game/engine';
import { getHappinessStageInfo } from '../game/happiness';
import {
  equipModularClothingItem,
  getEquippedClothingCombo,
  getPlayerModularWardrobe,
  MODULAR_BOTTOMS,
  MODULAR_SHOES,
  MODULAR_TOPS,
} from '../game/mallAndWardrobe';
import { MILITARIA_ITEMS, WATCH_SHOP_CATALOG, ZabkaItemSpec } from '../game/realEstate';
import { SaveGame, WatchId } from '../game/types';
import { PlayerCharacterSprite } from './PlayerCharacterSprite';

type CharacterSlot = 'head' | 'top' | 'bottom' | 'shoes' | 'watch' | 'hands';

interface CharacterBubbleSheetProps {
  isOpen: boolean;
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  onOpenFullProfile?: () => void;
}

export const CharacterBubbleSheet: React.FC<CharacterBubbleSheetProps> = ({
  isOpen,
  save,
  onUpdateSave,
  onClose,
  onOpenFullProfile,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [selectedSlot, setSelectedSlot] = useState<CharacterSlot | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const age = getExactAge(save.birthDate, save.currentDate);
  const appearance = useMemo(() => getPlayerAppearance(save), [save]);
  const combo = useMemo(() => getEquippedClothingCombo(save), [save]);
  const equippedGear = useMemo(() => getEquippedGear(save), [save]);
  const wardrobe = useMemo(() => getPlayerModularWardrobe(save), [save]);
  const backpack = useMemo(() => getPlayerBackpack(save), [save]);
  const ownedWatchIds = useMemo(() => getOwnedWatchIds(save), [save]);
  const equippedWatch = useMemo(() => getEquippedWatch(save), [save]);
  const moodInfo = useMemo(
    () => getHappinessStageInfo(save.happiness, save.substances, save.arousalLevel),
    [save.happiness, save.substances, save.arousalLevel]
  );

  const ownedBalaclavas = useMemo(() => {
    const ids = new Set(backpack.filter((b) => b.quantity > 0).map((b) => b.itemId));
    return MILITARIA_ITEMS.filter((i) => i.militariaSlot === 'balaclava' && ids.has(i.id));
  }, [backpack]);

  const ownedGloves = useMemo(() => {
    const ids = new Set(backpack.filter((b) => b.quantity > 0).map((b) => b.itemId));
    return MILITARIA_ITEMS.filter((i) => i.militariaSlot === 'gloves' && ids.has(i.id));
  }, [backpack]);

  const ownedTops = useMemo(
    () => MODULAR_TOPS.filter((i) => wardrobe.ownedTopIds.includes(i.id)),
    [wardrobe.ownedTopIds]
  );
  const ownedBottoms = useMemo(
    () => MODULAR_BOTTOMS.filter((i) => wardrobe.ownedBottomIds.includes(i.id)),
    [wardrobe.ownedBottomIds]
  );
  const ownedShoes = useMemo(
    () => MODULAR_SHOES.filter((i) => wardrobe.ownedShoeIds.includes(i.id)),
    [wardrobe.ownedShoeIds]
  );
  const ownedWatches = useMemo(
    () => WATCH_SHOP_CATALOG.filter((w) => ownedWatchIds.includes(w.id)),
    [ownedWatchIds]
  );

  if (!isOpen) return null;

  const handleSlotClick = (slot: CharacterSlot) => {
    setFeedback(null);
    setSelectedSlot((prev) => (prev === slot ? null : slot));
  };

  const handleEquipClothing = (itemId: string) => {
    const res = equipModularClothingItem(save, itemId);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) setFeedback({ type: 'ok', text: res.message });
  };

  const handleEquipWatch = (watchId: WatchId | null) => {
    const res = equipWatch(save, watchId);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) setFeedback({ type: 'ok', text: res.message });
  };

  const handleToggleMilitaria = (item: ZabkaItemSpec) => {
    const res = toggleEquipMilitariaItem(save, item.id);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    if (res.message) setFeedback({ type: 'ok', text: res.message });
  };

  const slotTitle: Record<CharacterSlot, string> = {
    head: 'Głowa / Kominiarka',
    top: 'Bluza / Góra',
    bottom: 'Spodnie / Dół',
    shoes: 'Buty / Obuwie',
    watch: 'Zegarek',
    hands: 'Ręce / Rękawiczki',
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center p-2.5 sm:p-4 bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Postać ${save.playerName}`}
    >
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 36, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[440px] max-h-[88dvh] overflow-y-auto rounded-[28px] border border-slate-600/60 bg-[#142029]/97 shadow-[0_24px_60px_rgba(0,0,0,0.65)] text-slate-100"
      >
        {/* Header: IMIĘ NAZWISKO | Xlat | Xmies | Xdni */}
        <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2 border-b border-white/10">
          <p className="text-[12px] sm:text-[13px] font-medium tracking-wide text-slate-100 truncate font-mono tabular-nums">
            <span className="font-semibold uppercase text-white">{save.playerName}</span>
            <span className="text-slate-500 mx-1.5">|</span>
            <span className="text-slate-300">{age.years}lat</span>
            <span className="text-slate-500 mx-1.5">|</span>
            <span className="text-slate-300">{age.months}mies</span>
            <span className="text-slate-500 mx-1.5">|</span>
            <span className="text-slate-300">{age.days}dni</span>
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij panel postaci"
            data-ui-no-scale="true"
            className="shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Character Stage matching the attached reference screenshot */}
        <div className="relative mx-2.5 my-2.5 rounded-[22px] bg-[#223747] overflow-hidden border border-white/8">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 48%, rgba(56,189,248,0.16) 0%, rgba(34,55,71,0) 64%)',
            }}
          />

          {/* Top Mood & Energy Pill — moved above the character's head per red arrow */}
          <div className="relative z-20 flex justify-center pt-3 px-3">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/80 border border-white/15 px-3 py-1 text-[11px] font-semibold text-slate-100 whitespace-nowrap shadow">
              <span>{moodInfo.emoji}</span>
              <span>{equippedGear.balaclavaId ? moodInfo.displayLabel : moodInfo.facialMoodText}</span>
              <span className="text-slate-500">·</span>
              <span className="font-mono tabular-nums text-emerald-300">
                ⚡ {Math.round(save.energy)}%
              </span>
            </div>
          </div>

          {/* Interactive Silhouette + 6 Circular Slots */}
          <div className="relative w-full aspect-[430/395] flex items-center justify-center px-2 pb-2">
            <svg
              viewBox="0 0 430 395"
              className="pointer-events-none absolute inset-0 w-full h-full z-10"
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
            >
              {/* Head (right) */}
              <line
                x1="368"
                y1="62"
                x2="238"
                y2="78"
                stroke={selectedSlot === 'head' ? '#38bdf8' : 'rgba(226,232,240,0.55)'}
                strokeWidth={selectedSlot === 'head' ? '2' : '1.4'}
                strokeDasharray={selectedSlot === 'head' ? undefined : '4 3'}
              />
              <circle cx="238" cy="78" r="4" fill={selectedSlot === 'head' ? '#38bdf8' : '#e2e8f0'} />

              {/* Bluza / Top (left) */}
              <line
                x1="62"
                y1="130"
                x2="196"
                y2="155"
                stroke={selectedSlot === 'top' ? '#fbbf24' : '#f59e0b'}
                strokeWidth={selectedSlot === 'top' ? '2.2' : '1.6'}
              />
              <circle cx="196" cy="155" r="4" fill="#fbbf24" />

              {/* Watch / Zegarek (left) */}
              <line
                x1="62"
                y1="212"
                x2="168"
                y2="215"
                stroke={selectedSlot === 'watch' ? '#eab308' : 'rgba(226,232,240,0.55)'}
                strokeWidth={selectedSlot === 'watch' ? '2' : '1.4'}
                strokeDasharray={selectedSlot === 'watch' ? undefined : '4 3'}
              />
              <circle cx="168" cy="215" r="4" fill={selectedSlot === 'watch' ? '#eab308' : '#e2e8f0'} />

              {/* Hands / Ręce (right) */}
              <line
                x1="368"
                y1="186"
                x2="262"
                y2="215"
                stroke={selectedSlot === 'hands' ? '#10b981' : 'rgba(226,232,240,0.55)'}
                strokeWidth={selectedSlot === 'hands' ? '2' : '1.4'}
                strokeDasharray={selectedSlot === 'hands' ? undefined : '4 3'}
              />
              <circle cx="262" cy="215" r="4" fill={selectedSlot === 'hands' ? '#10b981' : '#e2e8f0'} />

              {/* Spodnie / Bottom (left) */}
              <line
                x1="62"
                y1="300"
                x2="196"
                y2="282"
                stroke={selectedSlot === 'bottom' ? '#a78bfa' : 'rgba(226,232,240,0.55)'}
                strokeWidth={selectedSlot === 'bottom' ? '2' : '1.4'}
                strokeDasharray={selectedSlot === 'bottom' ? undefined : '4 3'}
              />
              <circle cx="196" cy="282" r="4" fill={selectedSlot === 'bottom' ? '#a78bfa' : '#e2e8f0'} />

              {/* Shoes / Buty (right) */}
              <line
                x1="368"
                y1="316"
                x2="238"
                y2="348"
                stroke={selectedSlot === 'shoes' ? '#f97316' : 'rgba(226,232,240,0.55)'}
                strokeWidth={selectedSlot === 'shoes' ? '2' : '1.4'}
                strokeDasharray={selectedSlot === 'shoes' ? undefined : '4 3'}
              />
              <circle cx="238" cy="348" r="4" fill={selectedSlot === 'shoes' ? '#f97316' : '#e2e8f0'} />
            </svg>

            <div className="relative h-[94%] aspect-[9/16] select-none flex items-center justify-center">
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
            </div>

            {/* 1. Głowa (Top-Right) */}
            <div className="absolute right-3 top-[7%] z-20 flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={() => handleSlotClick('head')}
                data-ui-no-scale="true"
                className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer shadow-lg ${
                  selectedSlot === 'head'
                    ? 'border-sky-400 bg-sky-500 text-white scale-105'
                    : equippedGear.balaclavaId
                      ? 'border-sky-400/90 bg-slate-900/90 text-sky-200'
                      : 'border-slate-300/80 bg-slate-900/85 text-white hover:bg-slate-800'
                }`}
              >
                {equippedGear.balaclavaId ? (
                  <span className="text-lg leading-none">🥷</span>
                ) : (
                  <Plus className="w-5 h-5" />
                )}
              </button>
              <span className="text-[11px] font-semibold text-slate-100 bg-slate-950/75 px-2.5 py-0.5 rounded-md">
                Głowa
              </span>
            </div>

            {/* 2. Bluza (Upper-Left) */}
            <div className="absolute left-3 top-[23%] z-20 flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={() => handleSlotClick('top')}
                data-ui-no-scale="true"
                className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer shadow-lg ${
                  selectedSlot === 'top'
                    ? 'border-amber-300 bg-amber-500 text-slate-950 scale-105'
                    : 'border-amber-400 bg-amber-500/90 text-white hover:brightness-110'
                }`}
              >
                <span className="text-lg leading-none">{combo.top.icon}</span>
              </button>
              <span className="text-[11px] font-semibold text-slate-100 bg-slate-950/75 px-2.5 py-0.5 rounded-md">
                Bluza
              </span>
            </div>

            {/* 3. Zegarek (Mid-Left) */}
            <div className="absolute left-3 top-[45%] z-20 flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={() => handleSlotClick('watch')}
                data-ui-no-scale="true"
                className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer shadow-lg ${
                  selectedSlot === 'watch'
                    ? 'border-yellow-400 bg-yellow-500 text-slate-950 scale-105'
                    : equippedWatch
                      ? 'border-yellow-400/90 bg-slate-900/90 text-yellow-200'
                      : 'border-slate-300/80 bg-slate-900/85 text-white hover:bg-slate-800'
                }`}
              >
                {equippedWatch ? (
                  <span className="text-lg leading-none">⌚</span>
                ) : (
                  <Plus className="w-5 h-5" />
                )}
              </button>
              <span className="text-[11px] font-semibold text-slate-100 bg-slate-950/75 px-2.5 py-0.5 rounded-md">
                Zegarek
              </span>
            </div>

            {/* 4. Ręce (Mid-Right) */}
            <div className="absolute right-3 top-[39%] z-20 flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={() => handleSlotClick('hands')}
                data-ui-no-scale="true"
                className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer shadow-lg ${
                  selectedSlot === 'hands'
                    ? 'border-emerald-400 bg-emerald-500 text-slate-950 scale-105'
                    : equippedGear.glovesId
                      ? 'border-emerald-400/90 bg-slate-900/90 text-emerald-200'
                      : 'border-slate-300/80 bg-slate-900/85 text-white hover:bg-slate-800'
                }`}
              >
                {equippedGear.glovesId ? (
                  <span className="text-lg leading-none">🧤</span>
                ) : (
                  <Plus className="w-5 h-5" />
                )}
              </button>
              <span className="text-[11px] font-semibold text-slate-100 bg-slate-950/75 px-2.5 py-0.5 rounded-md">
                Ręce
              </span>
            </div>

            {/* 5. Spodnie (Lower-Left) */}
            <div className="absolute left-3 top-[67%] z-20 flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={() => handleSlotClick('bottom')}
                data-ui-no-scale="true"
                className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer shadow-lg ${
                  selectedSlot === 'bottom'
                    ? 'border-violet-400 bg-violet-500 text-white scale-105'
                    : 'border-violet-400/85 bg-slate-900/90 text-violet-200 hover:bg-slate-800'
                }`}
              >
                <span className="text-lg leading-none">{combo.bottom.icon}</span>
              </button>
              <span className="text-[11px] font-semibold text-slate-100 bg-slate-950/75 px-2.5 py-0.5 rounded-md">
                Spodnie
              </span>
            </div>

            {/* 6. Buty (Lower-Right) */}
            <div className="absolute right-3 top-[71%] z-20 flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={() => handleSlotClick('shoes')}
                data-ui-no-scale="true"
                className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer shadow-lg ${
                  selectedSlot === 'shoes'
                    ? 'border-orange-400 bg-orange-500 text-slate-950 scale-105'
                    : 'border-orange-400/85 bg-slate-900/90 text-orange-200 hover:bg-slate-800'
                }`}
              >
                <span className="text-lg leading-none">{combo.shoes.icon}</span>
              </button>
              <span className="text-[11px] font-semibold text-slate-100 bg-slate-950/75 px-2.5 py-0.5 rounded-md">
                Buty
              </span>
            </div>
          </div>
        </div>

        {/* Feedback */}
        {feedback && (
          <div
            className={`mx-3 mb-2 rounded-xl border px-3 py-1.5 text-[11px] font-medium ${
              feedback.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-200'
                : 'border-rose-500/40 bg-rose-950/50 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Quick Inline Wardrobe Picker when any circular slot is tapped */}
        {selectedSlot && (
          <div className="mx-3 mb-3 rounded-2xl border border-white/10 bg-[#0d151b]/95 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">{slotTitle[selectedSlot]}</span>
              <button
                type="button"
                onClick={() => setSelectedSlot(null)}
                data-ui-no-scale="true"
                className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
              >
                Zwiń
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
              {selectedSlot === 'top' &&
                ownedTops.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleEquipClothing(item.id)}
                    data-ui-no-scale="true"
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                      wardrobe.equippedTopId === item.id
                        ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    <span>{item.icon}</span>
                    <span>{item.name}</span>
                  </button>
                ))}
              {selectedSlot === 'bottom' &&
                ownedBottoms.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleEquipClothing(item.id)}
                    data-ui-no-scale="true"
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                      wardrobe.equippedBottomId === item.id
                        ? 'border-violet-400 bg-violet-500/25 text-violet-200'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    <span>{item.icon}</span>
                    <span>{item.name}</span>
                  </button>
                ))}
              {selectedSlot === 'shoes' &&
                ownedShoes.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleEquipClothing(item.id)}
                    data-ui-no-scale="true"
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                      wardrobe.equippedShoeId === item.id
                        ? 'border-orange-400 bg-orange-500/25 text-orange-200'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    <span>{item.icon}</span>
                    <span>{item.name}</span>
                  </button>
                ))}
              {selectedSlot === 'watch' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleEquipWatch(null)}
                    data-ui-no-scale="true"
                    className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                      !equippedWatch
                        ? 'border-yellow-400 bg-yellow-500/25 text-yellow-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    Zdejmij
                  </button>
                  {ownedWatches.length === 0 ? (
                    <span className="text-[11px] text-slate-400 py-1">Brak zegarków w szafie.</span>
                  ) : (
                    ownedWatches.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => handleEquipWatch(w.id)}
                        data-ui-no-scale="true"
                        className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                          equippedWatch?.id === w.id
                            ? 'border-yellow-400 bg-yellow-500/25 text-yellow-200'
                            : 'border-slate-700 bg-slate-900 text-slate-200'
                        }`}
                      >
                        ⌚ {w.shortName}
                      </button>
                    ))
                  )}
                </>
              )}
              {selectedSlot === 'head' &&
                (ownedBalaclavas.length === 0 ? (
                  <span className="text-[11px] text-slate-400 py-1">Brak kominiarek w ekwipunku.</span>
                ) : (
                  ownedBalaclavas.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleToggleMilitaria(item)}
                      data-ui-no-scale="true"
                      className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                        equippedGear.balaclavaId === item.id
                          ? 'border-sky-400 bg-sky-500/25 text-sky-200'
                          : 'border-slate-700 bg-slate-900 text-slate-200'
                      }`}
                    >
                      🥷 {item.name}
                    </button>
                  ))
                ))}
              {selectedSlot === 'hands' &&
                (ownedGloves.length === 0 ? (
                  <span className="text-[11px] text-slate-400 py-1">Brak rękawiczek w ekwipunku.</span>
                ) : (
                  ownedGloves.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleToggleMilitaria(item)}
                      data-ui-no-scale="true"
                      className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                        equippedGear.glovesId === item.id
                          ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                          : 'border-slate-700 bg-slate-900 text-slate-200'
                      }`}
                    >
                      🧤 {item.name}
                    </button>
                  ))
                ))}
            </div>
          </div>
        )}

        {/* Footer action to open full profile if desired */}
        {onOpenFullProfile && (
          <div className="px-3 pb-3 flex items-center justify-end">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullProfile();
              }}
              data-ui-no-scale="true"
              className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
            >
              Pełny profil i szafa →
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};
