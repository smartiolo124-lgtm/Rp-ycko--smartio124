import React, { useMemo, useState } from 'react';
import {
  Check,
  Compass,
  Dumbbell,
  Footprints,
  Laptop,
  Plus,
  Shield,
  Shirt,
  Sparkles,
  User,
  Watch,
  X,
} from 'lucide-react';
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
  DEFAULT_BOTTOM_ID,
  DEFAULT_TOP_ID,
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
  type ModularClothingItem,
} from '../game/mallAndWardrobe';
import {
  MILITARIA_ITEMS,
  WATCH_SHOP_CATALOG,
  ZabkaItemSpec,
} from '../game/realEstate';
import { SaveGame, WatchId, WatchSpec } from '../game/types';

interface MeCharacterViewProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onOpenLive: () => void;
}

type CharacterSlot = 'head' | 'top' | 'bottom' | 'shoes' | 'watch' | 'hands';

const CHARACTER_SILHOUETTE_SRC =
  '/assets/aistudio/IMG_c148a0c3-2972-4ea1-87a0-41a772520b36_9d65f727.jpg';

function CharacterModularClothingOverlay({
  top,
  bottom,
}: {
  top: ModularClothingItem;
  bottom: ModularClothingItem;
}) {
  const isDefaultStart = top.id === DEFAULT_TOP_ID && bottom.id === DEFAULT_BOTTOM_ID;
  if (isDefaultStart) {
    return null;
  }

  const lowerTopName = top.name.toLowerCase();
  const lowerTopTag = top.styleTag.toLowerCase();
  const lowerBotTag = bottom.styleTag.toLowerCase();
  const isLuxuryCoat =
    top.tier === 'luxury' ||
    lowerTopTag.includes('biznes') ||
    lowerTopTag.includes('formal') ||
    lowerTopName.includes('marynarka') ||
    lowerTopName.includes('płaszcz') ||
    lowerTopName.includes('garnitur');
  const isHoodie =
    lowerTopName.includes('bluza') ||
    lowerTopName.includes('hoodie') ||
    lowerTopName.includes('polar') ||
    lowerTopName.includes('dres');
  const isShortSleeve =
    top.id === DEFAULT_TOP_ID ||
    lowerTopName.includes('t-shirt') ||
    lowerTopName.includes('koszulka') ||
    lowerTopName.includes('polo');

  const topFill = top.primaryHex;
  const topAccent = top.accentHex || '#cbd5e1';
  const bottomFill = bottom.primaryHex;
  const bottomAccent = bottom.accentHex || '#475569';
  const isFormalBottom =
    bottom.tier === 'luxury' ||
    bottom.tier === 'premium' ||
    lowerBotTag.includes('biznes') ||
    lowerBotTag.includes('formal');

  return (
    <g>
      {bottom.id !== DEFAULT_BOTTOM_ID && (
        <g>
          <path
            d="M107 564 Q180 572 253 564 L254 640 L186 640 L182 606 L178 606 L174 640 L106 640 Z"
            fill={bottomFill}
          />
          <rect x="108" y="560" width="144" height="10" rx="2" fill={bottomAccent} opacity="0.72" />
          <line x1="115" y1="572" x2="115" y2="640" stroke={bottomAccent} strokeWidth="2" opacity="0.6" />
          <line x1="245" y1="572" x2="245" y2="640" stroke={bottomAccent} strokeWidth="2" opacity="0.6" />
          {isFormalBottom && (
            <rect x="171" y="560" width="18" height="10" rx="2" fill="#facc15" opacity="0.85" />
          )}
        </g>
      )}

      {top.id !== DEFAULT_TOP_ID && (
        <g>
          {isShortSleeve ? (
            <>
              <path
                d="M94 311 C82 325 76 355 78 395 L112 396 L114 318 Z"
                fill={topFill}
              />
              <path
                d="M266 311 C278 325 284 355 282 395 L248 396 L246 318 Z"
                fill={topFill}
              />
            </>
          ) : (
            <>
              <path
                d="M94 311 C80 326 70 375 74 432 L80 572 L109 572 L115 432 L114 318 Z"
                fill={topFill}
              />
              <path
                d="M266 311 C280 326 290 375 286 432 L280 572 L251 572 L245 432 L246 318 Z"
                fill={topFill}
              />
              <rect x="79" y="556" width="31" height="15" rx="4" fill={topAccent} opacity="0.45" />
              <rect x="250" y="556" width="31" height="15" rx="4" fill={topAccent} opacity="0.45" />
            </>
          )}

          <path
            d="M148 289 Q180 308 212 289 L266 311 L252 430 L254 566 Q180 576 106 566 L108 430 L94 311 Z"
            fill={topFill}
          />

          {isLuxuryCoat ? (
            <>
              <path d="M158 292 L202 292 L180 426 Z" fill="#f8fafc" />
              <path
                d="M148 289 L180 428 L134 388 L143 364 L132 348 Z"
                fill={topFill}
                stroke={topAccent}
                strokeWidth="1.8"
              />
              <path
                d="M212 289 L180 428 L226 388 L217 364 L228 348 Z"
                fill={topFill}
                stroke={topAccent}
                strokeWidth="1.8"
              />
              <circle cx="174" cy="446" r="4" fill={topAccent} />
              <circle cx="174" cy="488" r="4" fill={topAccent} />
            </>
          ) : isHoodie ? (
            <>
              <path
                d="M138 292 Q180 322 222 292 Q212 276 180 282 Q148 276 138 292 Z"
                fill={topFill}
                stroke={topAccent}
                strokeWidth="2"
              />
              <path d="M167 308 L164 366" stroke={topAccent} strokeWidth="2.4" strokeLinecap="round" />
              <path d="M193 308 L196 366" stroke={topAccent} strokeWidth="2.4" strokeLinecap="round" />
              <path
                d="M132 480 L228 480 L236 544 Q180 550 124 544 Z"
                fill={topFill}
                stroke={topAccent}
                strokeWidth="1.6"
                opacity="0.82"
              />
            </>
          ) : (
            <>
              <path
                d="M150 291 Q180 315 210 291"
                fill="none"
                stroke={topAccent}
                strokeWidth="3"
                strokeLinecap="round"
              />
              {!isShortSleeve && (
                <line x1="180" y1="304" x2="180" y2="564" stroke={topAccent} strokeWidth="2" opacity="0.65" />
              )}
            </>
          )}

          {(top.tier === 'premium' || top.tier === 'luxury') && (
            <circle cx="218" cy="364" r="5" fill={topAccent} opacity="0.88" />
          )}
        </g>
      )}
    </g>
  );
}

function CharacterWatchOverlay({ watch }: { watch: WatchSpec | null }) {
  if (!watch) return null;

  return (
    <g>
      {/* Strap wrapping around character's left wrist (viewer left arm) */}
      <rect
        x="79"
        y="559"
        width="30"
        height="8"
        rx="2.5"
        fill={watch.strapHex}
        stroke="#09090b"
        strokeWidth="0.9"
      />
      {/* Watch bezel & case */}
      <circle
        cx="94"
        cy="563"
        r="8.5"
        fill={watch.caseHex}
        stroke="#0f172a"
        strokeWidth="1.1"
      />
      {/* Watch dial */}
      <circle cx="94" cy="563" r="5.8" fill={watch.dialHex} />
      {/* Crown */}
      <rect x="102" y="561.5" width="2.8" height="3" rx="0.8" fill={watch.caseHex} />
      {/* Watch hands */}
      <line x1="94" y1="563" x2="94" y2="558.8" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="94" y1="563" x2="97.5" y2="564.2" stroke="#fde047" strokeWidth="1.1" strokeLinecap="round" />
      {/* Diamond bezel studs + sparkle glints for luxury diamond watches */}
      {watch.hasDiamonds && (
        <g>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const rad = (i * Math.PI) / 4;
            return (
              <circle
                key={i}
                cx={94 + Math.cos(rad) * 7.2}
                cy={563 + Math.sin(rad) * 7.2}
                r="1.15"
                fill="#e0f2fe"
              />
            );
          })}
          <path d="M84 551 L86 554 L89 554 L86.5 556 L87.5 559 L84 557 L80.5 559 L81.5 556 L79 554 L82 554 Z" fill="#fef08a" opacity="0.92" />
        </g>
      )}
    </g>
  );
}

function CharacterBalaclavaOverlay({ balaclavaId }: { balaclavaId: string | null }) {
  if (!balaclavaId) return null;

  if (balaclavaId === 'balaclava_neck_gaiter') {
    // Tactical Neck Gaiter / Half-face mask (covers nose bridge down to neck, eyes/hair stay visible!)
    return (
      <g>
        <path
          d="M119 196 Q180 185 241 196 C243 224 236 254 206 274 L206 303 Q180 315 154 303 L154 274 C124 254 117 224 119 196 Z"
          fill="#18181b"
          stroke="#27272a"
          strokeWidth="2"
        />
        {/* Breathable mesh vent lines */}
        <path d="M150 226 Q180 232 210 226" fill="none" stroke="#3f3f46" strokeWidth="2" strokeLinecap="round" />
        <path d="M156 237 Q180 242 204 237" fill="none" stroke="#3f3f46" strokeWidth="2" strokeLinecap="round" />
        <path d="M162 248 Q180 252 198 248" fill="none" stroke="#3f3f46" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M156 286 Q180 294 204 286" fill="none" stroke="#27272a" strokeWidth="2.5" />
      </g>
    );
  }

  if (balaclavaId === 'balaclava_thermo_3h') {
    // 3-hole Thermoactive Balaclava (two separate eye holes + mouth slit)
    return (
      <g>
        <path
          fillRule="evenodd"
          d="
            M180 76
            C126 76 105 114 106 168
            C102 184 102 206 115 216
            C122 246 138 264 154 272
            L152 304
            Q180 316 208 304
            L206 272
            C222 264 238 246 245 216
            C258 206 258 184 254 168
            C255 114 234 76 180 76 Z
            M152 174 A17 11 0 1 0 152 196 A17 11 0 1 0 152 174 Z
            M208 174 A17 11 0 1 0 208 196 A17 11 0 1 0 208 174 Z
            M180 228 A15 6.5 0 1 0 180 241 A15 6.5 0 1 0 180 228 Z
          "
          fill="#111318"
        />
        {/* Stitched eye/mouth rims & center tactical seam */}
        <ellipse cx="152" cy="185" rx="17" ry="11" fill="none" stroke="#3f3f46" strokeWidth="2.2" />
        <ellipse cx="208" cy="185" rx="17" ry="11" fill="none" stroke="#3f3f46" strokeWidth="2.2" />
        <ellipse cx="180" cy="234.5" rx="15" ry="6.5" fill="none" stroke="#3f3f46" strokeWidth="2" />
        <path d="M180 82 L180 165" stroke="#27272a" strokeWidth="1.6" strokeDasharray="4 3" />
      </g>
    );
  }

  if (balaclavaId === 'balaclava_neoprene_skull') {
    // Neoprene Tactical Balaclava with Skull Jaw Print
    return (
      <g>
        <path
          fillRule="evenodd"
          d="
            M180 76
            C126 76 105 114 106 168
            C102 184 102 206 115 216
            C122 246 138 264 154 272
            L152 304
            Q180 316 208 304
            L206 272
            C222 264 238 246 245 216
            C258 206 258 184 254 168
            C255 114 234 76 180 76 Z
            M132 174 Q180 167 228 174 Q233 185 227 197 Q180 202 133 197 Q127 185 132 174 Z
          "
          fill="#09090b"
        />
        {/* Stylized white tactical skull nose + jaw print */}
        <path d="M174 214 L180 203 L186 214 Z" fill="#e4e4e7" opacity="0.92" />
        <path
          d="M144 226 Q180 232 216 226 L211 254 Q180 264 149 254 Z"
          fill="none"
          stroke="#e4e4e7"
          strokeWidth="2.2"
          opacity="0.9"
        />
        {/* Teeth bars */}
        {[157, 166, 175, 185, 194, 203].map((tx) => (
          <line
            key={tx}
            x1={tx}
            y1="229"
            x2={tx}
            y2="253"
            stroke="#e4e4e7"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.92"
          />
        ))}
        <path d="M146 241 Q180 245 214 241" stroke="#09090b" strokeWidth="2.2" fill="none" />
      </g>
    );
  }

  // Default: balaclava_cotton_1h (1-hole classic cotton balaclava)
  return (
    <g>
      <path
        fillRule="evenodd"
        d="
          M180 76
          C126 76 105 114 106 168
          C102 184 102 206 115 216
          C122 246 138 264 154 272
          L152 304
          Q180 316 208 304
          L206 272
          C222 264 238 246 245 216
          C258 206 258 184 254 168
          C255 114 234 76 180 76 Z
          M132 172 Q180 165 228 172 Q233 185 227 198 Q180 204 133 198 Q127 185 132 172 Z
        "
        fill="#18181b"
      />
      <path
        d="M132 172 Q180 165 228 172 Q233 185 227 198 Q180 204 133 198 Q127 185 132 172 Z"
        fill="none"
        stroke="#3f3f46"
        strokeWidth="2.2"
      />
    </g>
  );
}

function CharacterGlovesOverlay({ glovesId }: { glovesId: string | null }) {
  if (!glovesId) return null;

  const palette: Record<
    string,
    { fill: string; cuff: string; accent: string; stroke: string }
  > = {
    gloves_nitrile: {
      fill: '#1e293b',
      cuff: '#0f172a',
      accent: '#38bdf8',
      stroke: '#334155',
    },
    gloves_work: {
      fill: '#475569',
      cuff: '#eab308',
      accent: '#facc15',
      stroke: '#1e293b',
    },
    gloves_mechanix: {
      fill: '#18181b',
      cuff: '#09090b',
      accent: '#e4e4e7',
      stroke: '#3f3f46',
    },
    gloves_leather: {
      fill: '#1c1917',
      cuff: '#0c0a09',
      accent: '#78716c',
      stroke: '#44403c',
    },
    gloves_kevlar: {
      fill: '#27272a',
      cuff: '#365314',
      accent: '#a3e635',
      stroke: '#52525b',
    },
  };

  const c = palette[glovesId] || palette.gloves_mechanix;

  return (
    <g>
      {/* Left Hand Glove */}
      <path
        d="M80 572 L108 572 L113 594 C118 604 121 618 117 627 C113 632 107 624 103 614 L102 640 L76 640 C75 620 75 596 80 572 Z"
        fill={c.fill}
        stroke={c.stroke}
        strokeWidth="1.5"
      />
      <rect x="78" y="569" width="31" height="10" rx="3" fill={c.cuff} />
      <rect x="81" y="592" width="23" height="5" rx="2.5" fill={c.accent} opacity="0.82" />

      {/* Right Hand Glove */}
      <path
        d="M280 572 L252 572 L247 594 C242 604 239 618 243 627 C247 632 253 624 257 614 L258 640 L284 640 C285 620 285 596 280 572 Z"
        fill={c.fill}
        stroke={c.stroke}
        strokeWidth="1.5"
      />
      <rect x="251" y="569" width="31" height="10" rx="3" fill={c.cuff} />
      <rect x="256" y="592" width="23" height="5" rx="2.5" fill={c.accent} opacity="0.82" />
    </g>
  );
}

export const MeCharacterView: React.FC<MeCharacterViewProps> = ({
  save,
  onUpdateSave,
  onOpenLive,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<CharacterSlot>('top');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const age = getExactAge(save.birthDate, save.currentDate);
  const legal = getLegalState(save);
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
    () => getHappinessStageInfo(save.happiness, save.substances),
    [save.happiness, save.substances]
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
            <div className="relative w-full max-w-[470px] flex items-center justify-center">
              {/* Connecting Thin SVG Leader Lines from the 3 "+" buttons to Head / Torso / Hands */}
              <svg
                viewBox="0 0 470 540"
                className="pointer-events-none absolute inset-0 w-full h-full z-10"
                preserveAspectRatio="xMidYMid meet"
                aria-hidden="true"
              >
                {/* Head leader line (right "+" -> head) */}
                <line
                  x1="382"
                  y1="142"
                  x2="285"
                  y2="162"
                  stroke={selectedSlot === 'head' ? '#38bdf8' : 'rgba(226,232,240,0.55)'}
                  strokeWidth={selectedSlot === 'head' ? '2' : '1.4'}
                  strokeDasharray={selectedSlot === 'head' ? undefined : '4 3'}
                />
                <circle
                  cx="285"
                  cy="162"
                  r="4"
                  fill={selectedSlot === 'head' ? '#38bdf8' : '#e2e8f0'}
                />

                {/* Top / Bluza leader line (left "+" -> chest) */}
                <line
                  x1="88"
                  y1="260"
                  x2="188"
                  y2="305"
                  stroke={selectedSlot === 'top' ? '#fbbf24' : 'rgba(226,232,240,0.55)'}
                  strokeWidth={selectedSlot === 'top' ? '2' : '1.4'}
                  strokeDasharray={selectedSlot === 'top' ? undefined : '4 3'}
                />
                <circle
                  cx="188"
                  cy="305"
                  r="4"
                  fill={selectedSlot === 'top' ? '#fbbf24' : '#e2e8f0'}
                />

                {/* Bottom / Spodnie leader line (left "+" -> waist/legs) */}
                <line
                  x1="88"
                  y1="382"
                  x2="196"
                  y2="465"
                  stroke={selectedSlot === 'bottom' ? '#818cf8' : 'rgba(226,232,240,0.55)'}
                  strokeWidth={selectedSlot === 'bottom' ? '2' : '1.4'}
                  strokeDasharray={selectedSlot === 'bottom' ? undefined : '4 3'}
                />
                <circle
                  cx="196"
                  cy="465"
                  r="4"
                  fill={selectedSlot === 'bottom' ? '#818cf8' : '#e2e8f0'}
                />

                {/* Hands leader line (right "+" -> right hand) */}
                <line
                  x1="382"
                  y1="330"
                  x2="301"
                  y2="445"
                  stroke={selectedSlot === 'hands' ? '#34d399' : 'rgba(226,232,240,0.55)'}
                  strokeWidth={selectedSlot === 'hands' ? '2' : '1.4'}
                  strokeDasharray={selectedSlot === 'hands' ? undefined : '4 3'}
                />
                <circle
                  cx="301"
                  cy="445"
                  r="4"
                  fill={selectedSlot === 'hands' ? '#34d399' : '#e2e8f0'}
                />

                {/* Watch leader line (left "+" -> left wrist) */}
                <line
                  x1="88"
                  y1="485"
                  x2="174"
                  y2="478"
                  stroke={selectedSlot === 'watch' ? '#eab308' : 'rgba(226,232,240,0.55)'}
                  strokeWidth={selectedSlot === 'watch' ? '2' : '1.4'}
                  strokeDasharray={selectedSlot === 'watch' ? undefined : '4 3'}
                />
                <circle
                  cx="174"
                  cy="478"
                  r="4"
                  fill={selectedSlot === 'watch' ? '#eab308' : '#e2e8f0'}
                />

                {/* Shoes leader line (right "+" -> bottom) */}
                <line
                  x1="382"
                  y1="485"
                  x2="265"
                  y2="518"
                  stroke={selectedSlot === 'shoes' ? '#f97316' : 'rgba(226,232,240,0.55)'}
                  strokeWidth={selectedSlot === 'shoes' ? '2' : '1.4'}
                  strokeDasharray={selectedSlot === 'shoes' ? undefined : '4 3'}
                />
                <circle
                  cx="265"
                  cy="518"
                  r="4"
                  fill={selectedSlot === 'shoes' ? '#f97316' : '#e2e8f0'}
                />
              </svg>

              {/* Character Portrait + Live Layered SVG Gear (exact 9:16 coordinate lock) */}
              <div className="relative w-[200px] sm:w-[216px] aspect-[9/16] select-none">
                <img
                  src={CHARACTER_SILHOUETTE_SRC}
                  alt="Sylwetka postaci"
                  className="w-full h-full object-contain block"
                  draggable={false}
                />

                <svg
                  viewBox="0 0 360 640"
                  className="pointer-events-none absolute inset-0 w-full h-full"
                  preserveAspectRatio="xMidYMid meet"
                  aria-label="Podgląd założonego wyposażenia"
                >
                  {/* Subtle facial expression mood overlay when face is visible */}
                  {!equippedGear.balaclavaId && moodInfo.value <= 25 && (
                    <g opacity="0.82">
                      <path d="M161 134 L173 139" stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" />
                      <path d="M199 134 L187 139" stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" />
                      <path d="M169 170 Q180 162 191 170" fill="none" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" />
                    </g>
                  )}
                  {!equippedGear.balaclavaId && moodInfo.value >= 67 && (
                    <g opacity="0.82">
                      <path d="M169 165 Q180 174 191 165" fill="none" stroke="#9f1239" strokeWidth="2.3" strokeLinecap="round" />
                    </g>
                  )}
                  <CharacterModularClothingOverlay top={combo.top} bottom={combo.bottom} />
                  <CharacterWatchOverlay watch={equippedWatch} />
                  <CharacterBalaclavaOverlay balaclavaId={equippedGear.balaclavaId} />
                  <CharacterGlovesOverlay glovesId={equippedGear.glovesId} />
                </svg>

                {/* Subtle portrait facial mood tag */}
                <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1 rounded-lg bg-slate-950/80 border border-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-slate-100 whitespace-nowrap shadow">
                  <span>{moodInfo.emoji}</span>
                  <span>{equippedGear.balaclavaId ? moodInfo.displayLabel : moodInfo.facialMoodText}</span>
                </div>
              </div>

              {/* 1. HEAD "+" BUTTON (Top-Right) */}
              <div className="absolute right-1 sm:right-2 top-[18%] z-20 flex flex-col items-center gap-1">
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
              <div className="absolute left-1 sm:left-2 top-[40%] z-20 flex flex-col items-center gap-1">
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

              {/* 3. BOTTOM / SPODNIE "+" BUTTON (Mid-Left) */}
              <div className="absolute left-1 sm:left-2 top-[62%] z-20 flex flex-col items-center gap-1">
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

              {/* 4. HANDS "+" BUTTON (Mid-Right) */}
              <div className="absolute right-1 sm:right-2 top-[53%] z-20 flex flex-col items-center gap-1">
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

              {/* 5. WATCH "+" BUTTON (Lower-Left) */}
              <div className="absolute left-1 sm:left-2 bottom-[6%] z-20 flex flex-col items-center gap-1">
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

              {/* 6. SHOES / BUTY "+" BUTTON (Lower-Right) */}
              <div className="absolute right-1 sm:right-2 bottom-[6%] z-20 flex flex-col items-center gap-1">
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
    </div>
  );
};

export const CharacterAvatarThumb: React.FC<{
  save: SaveGame;
  className?: string;
}> = ({ save, className = 'w-16 h-16' }) => {
  const combo = getEquippedClothingCombo(save);
  const equippedGear = getEquippedGear(save);

  return (
    <div
      className={`relative overflow-hidden rounded-full bg-[#223747] select-none shrink-0 ${className}`}
      aria-label={`Awatar postaci ${save.playerName}`}
    >
      <div className="absolute left-1/2 -translate-x-1/2 -top-[14%] w-[162%] aspect-[9/16]">
        <img
          src={CHARACTER_SILHOUETTE_SRC}
          alt={save.playerName}
          className="w-full h-full object-contain block"
          draggable={false}
        />
        <svg
          viewBox="0 0 360 640"
          className="pointer-events-none absolute inset-0 w-full h-full"
          preserveAspectRatio="xMidYMid meet"
          aria-hidden="true"
        >
          <CharacterModularClothingOverlay top={combo.top} bottom={combo.bottom} />
          <CharacterBalaclavaOverlay balaclavaId={equippedGear.balaclavaId} />
        </svg>
      </div>
    </div>
  );
};

