import React, { useRef, useState } from 'react';
import {
  Backpack,
  Camera,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Hand,
  Lock,
  Plus,
  Shield,
  Sparkles,
  Utensils,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { gameAudio } from '../game/audio';
import {
  getEquippedGear,
  getPlayerBackpack,
  sellStrippedPartsFromInventory,
  useBackpackItem,
} from '../game/engine';
import { MAX_BACKPACK_CAPACITY, getZabkaItemById } from '../game/realEstate';
import { isHoldableScenarioItem } from '../game/heldItem';
import { getBestPlayerCamera } from '../game/mallAndWardrobe';
import { getOwnedSafeSpec, getPlayerSafeState } from '../game/nightMuggingAndSafes';
import { formatPLN } from '../game/catalog';
import { EquippedMilitariaGear, SaveGame } from '../game/types';
import { dispatchInventoryUsedEffect } from './InventoryView';
import { StolenVictimPhoneModal } from './StolenVictimPhoneModal';

interface SceneryQuickInventoryProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onOpenFullInventory: () => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onOpenStolenPhone?: (phoneId?: string) => void;
  onOpenCamera?: () => void;
  onOpenSafe?: () => void;
  inVehicle?: boolean;
  inlineTopBar?: boolean;
}

type QuickCategory = 'all' | 'consumables' | 'militaria' | 'parts' | 'stolen_phones';

export const SceneryQuickInventory: React.FC<SceneryQuickInventoryProps> = ({
  save,
  onUpdateSave,
  onOpenFullInventory,
  onToast,
  onOpenStolenPhone,
  onOpenCamera,
  onOpenSafe,
  inVehicle = false,
  inlineTopBar = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<QuickCategory>('all');
  const [dropdownTopPx, setDropdownTopPx] = useState<number>(180);
  const [fallbackPhoneId, setFallbackPhoneId] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const backpack = getPlayerBackpack(save);
  const ownedCamera = getBestPlayerCamera(save);
  const ownedSafe = getOwnedSafeSpec(save);
  const safeState = getPlayerSafeState(save);
  const totalItemsCount = backpack.reduce((sum, s) => sum + Math.max(0, s.quantity), 0);
  const strippedParts = save.strippedPartsInventory || [];
  const activeStolenPhones = (save.stolenVictimPhones || []).filter(
    (p) => p.disposedStatus === 'active'
  );
  const equippedGear: EquippedMilitariaGear = getEquippedGear(save);

  const handleOpenPhone = (phoneId?: string) => {
    setIsOpen(false);
    if (onOpenStolenPhone) {
      onOpenStolenPhone(phoneId);
    } else {
      setFallbackPhoneId(phoneId || activeStolenPhones[0]?.id || 'open');
    }
  };

  const hasEquippedWeapon = Boolean(equippedGear.weaponId);
  const hasEquippedBalaclava = Boolean(equippedGear.balaclavaId);
  const hasEquippedGloves = Boolean(equippedGear.glovesId);

  const handleUseItem = (itemId: string) => {
    gameAudio.playClick();
    const res = useBackpackItem(save, itemId);
    if (res.error) {
      onToast('err', res.error);
      return;
    }
    if (res.usedSpec && res.bubbleText) {
      dispatchInventoryUsedEffect(res.usedSpec, res.bubbleText);
    }
    if (res.message) {
      onToast('ok', res.message);
    }
    const stillHasItem = res.nextState.backpack.some(
      (s) => s.itemId === itemId && s.quantity > 0
    );
    const nextState =
      save.heldItemId === itemId && !stillHasItem
        ? { ...res.nextState, heldItemId: null }
        : res.nextState;
    onUpdateSave(nextState);
  };

  const handleToggleHoldItem = (itemId: string) => {
    gameAudio.playClick();
    if (!isHoldableScenarioItem(itemId)) return;
    const spec = getZabkaItemById(itemId);
    if (save.heldItemId === itemId) {
      onUpdateSave({ ...save, heldItemId: null });
      if (spec) onToast('ok', `Schowano do ekwipunku: ${spec.icon} ${spec.name}.`);
    } else {
      onUpdateSave({ ...save, heldItemId: itemId });
      setIsOpen(false);
      if (spec) onToast('ok', `Wzięto do ręki: ${spec.icon} ${spec.name}.`);
    }
  };

  const handleSellPart = (partId: string) => {
    gameAudio.playClick();
    const res = sellStrippedPartsFromInventory(save, partId);
    if (res.error) {
      onToast('err', res.error);
      return;
    }
    if (res.message) {
      onToast('ok', res.message);
    }
    onUpdateSave(res.nextState);
  };

  const filteredBackpack = backpack.filter((stack) => {
    if (activeCategory === 'parts') return false;
    const spec = getZabkaItemById(stack.itemId);
    if (!spec) return false;
    if (activeCategory === 'consumables') {
      return (
        spec.category === 'food' ||
        spec.category === 'drinks' ||
        spec.category === 'alcohol' ||
        spec.category === 'stimulants' ||
        spec.category === 'medicine'
      );
    }
    if (activeCategory === 'militaria') {
      return spec.category === 'militaria';
    }
    return true;
  });

  const handleToggleInlineOpen = () => {
    if (!isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.52) {
        setDropdownTopPx(Math.max(88, Math.round(rect.top - 300)));
      } else {
        setDropdownTopPx(Math.min(window.innerHeight - 280, Math.max(96, Math.round(rect.bottom + 6))));
      }
    }
    setIsOpen((prev) => !prev);
    gameAudio.playClick();
  };

  return (
    <div
      className={
        inlineTopBar
          ? 'pointer-events-auto relative z-30'
          : `pointer-events-auto fixed z-35 transition-all duration-300 ${
              inVehicle
                ? 'bottom-[260px] left-2.5 sm:left-4'
                : 'bottom-[128px] left-3'
            }`
      }
    >
      {/* Trigger Button */}
      {inlineTopBar ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={handleToggleInlineOpen}
          className={`h-8 inline-flex items-center gap-1.5 rounded-lg border px-2.5 text-[10.5px] font-bold shadow cursor-pointer whitespace-nowrap transition-all active:scale-[0.97] ${
            isOpen
              ? 'border-amber-400/75 bg-amber-600 text-white'
              : 'border-amber-400/40 bg-[#1c1a16] hover:bg-[#27231c] text-amber-200'
          }`}
          title="Otwórz podręczny ekwipunek (Klawisz I / B)"
        >
          <Backpack className="w-3 h-3 text-amber-300 shrink-0" />
          <span>Ekwipunek</span>
          <span className="font-mono text-[9.5px] opacity-90">
            ({totalItemsCount}{activeStolenPhones.length > 0 ? `+${activeStolenPhones.length}📱` : ''})
          </span>
          {isOpen ? (
            <ChevronUp className="w-3 h-3 shrink-0" />
          ) : (
            <ChevronDown className="w-3 h-3 shrink-0" />
          )}
        </button>
      ) : (
        !isOpen && (
          <button
            type="button"
            onClick={() => {
              setIsOpen(true);
              gameAudio.playClick();
            }}
            className="group flex items-center gap-2 rounded-2xl border border-amber-500/50 bg-slate-950/85 hover:bg-slate-900/95 text-slate-100 px-3 py-2 shadow-2xl backdrop-blur-md cursor-pointer transition-all active:scale-95 hover:border-amber-400"
            title="Otwórz podręczny ekwipunek w scenerii (Klawisz I / B)"
          >
            <div className="relative flex items-center justify-center p-1 rounded-xl bg-amber-500/20 text-amber-300 group-hover:scale-105 transition-transform">
              <Backpack className="w-4 h-4" />
              {totalItemsCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-amber-500 text-[9px] font-black text-slate-950 shadow">
                  {totalItemsCount}
                </span>
              )}
            </div>

            <div className="text-left hidden xs:block">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-200">Ekwipunek</span>
                <span className="font-mono text-[10px] text-amber-300 font-semibold">
                  {totalItemsCount}/{MAX_BACKPACK_CAPACITY}
                </span>
              </div>
              <div className="flex items-center gap-1 text-[9px] text-slate-400">
                {hasEquippedWeapon && <span title="Broń w ręku">🗡️</span>}
                {hasEquippedBalaclava && <span title="Założona kominiarka">🥷</span>}
                {hasEquippedGloves && <span title="Rękawiczki">🧤</span>}
                <span>Energia: {save.energy}%</span>
              </div>
            </div>

            <ChevronUp className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-300 transition-colors ml-0.5" />
          </button>
        )
      )}

      {/* Expanded Quick Inventory Scenery Dock */}
      {isOpen && (
        <div
          className={
            inlineTopBar
              ? 'fixed left-2 right-2 sm:left-3 sm:right-auto sm:w-[370px] z-50 flex flex-col rounded-2xl border border-amber-500/45 bg-slate-950/95 backdrop-blur-xl text-slate-100 shadow-2xl overflow-hidden animate-fadeIn'
              : 'w-[min(92vw,360px)] max-h-[65vh] flex flex-col rounded-2xl border border-amber-500/40 bg-slate-950/92 backdrop-blur-xl text-slate-100 shadow-2xl overflow-hidden animate-fadeIn'
          }
          style={
            inlineTopBar
              ? {
                  top: `${dropdownTopPx}px`,
                  maxHeight: `calc(100vh - ${dropdownTopPx}px - 110px)`,
                }
              : undefined
          }
        >
          {/* Header */}
          <div className="px-3.5 py-2.5 border-b border-slate-800/80 bg-gradient-to-r from-amber-950/40 via-slate-900/60 to-slate-950 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-300 shrink-0">
                <Backpack className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-white truncate">Ekwipunek w scenerii</h3>
                  <span className="rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 font-mono text-[9px] font-bold">
                    {totalItemsCount}/{MAX_BACKPACK_CAPACITY}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Zap className="w-2.5 h-2.5 text-amber-400" />
                    {save.energy}%
                  </span>
                  <span>·</span>
                  <span>Stres: {save.stress}%</span>
                  {hasEquippedBalaclava && (
                    <span className="text-emerald-400 font-semibold">· 🥷 Maska</span>
                  )}
                  {hasEquippedWeapon && (
                    <span className="text-rose-400 font-semibold">· 🗡️ Broń</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onOpenFullInventory();
                  setIsOpen(false);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/80 hover:bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-200 cursor-pointer transition-colors"
                title="Otwórz pełny widok ekwipunku ze skrytkami i statystykami"
              >
                <span>Pełny</span>
                <ExternalLink className="w-3 h-3 text-amber-400" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-7 h-7 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                title="Zwiń podręczny pasek ekwipunku"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1 px-3 py-1.5 border-b border-slate-800/80 bg-slate-900/40 overflow-x-auto [scrollbar-width:none]">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`rounded-lg px-2 py-1 text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeCategory === 'all'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              Wszystkie ({totalItemsCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveCategory('consumables')}
              className={`rounded-lg px-2 py-1 text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeCategory === 'consumables'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              🥪 Prowiant
            </button>
            <button
              type="button"
              onClick={() => setActiveCategory('militaria')}
              className={`rounded-lg px-2 py-1 text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeCategory === 'militaria'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              🗡️ Militaria
            </button>
            {strippedParts.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveCategory('parts')}
                className={`rounded-lg px-2 py-1 text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  activeCategory === 'parts'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                🔧 Części ({strippedParts.length})
              </button>
            )}
            {activeStolenPhones.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveCategory('stolen_phones')}
                className={`rounded-lg px-2 py-1 text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  activeCategory === 'stolen_phones'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-amber-300 hover:bg-amber-950/60'
                }`}
              >
                📱 Tel. ofiar ({activeStolenPhones.length})
              </button>
            )}
          </div>

          {/* Items Scrollable List */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5 max-h-[46vh]">
            {ownedCamera && onOpenCamera && activeCategory === 'all' && (
              <div className="rounded-xl border border-sky-500/45 bg-sky-950/35 p-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Camera className="w-4 h-4 text-sky-300 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-black text-sky-100 truncate">
                      {ownedCamera.shortName}
                    </p>
                    <p className="text-[10px] text-sky-200/80 truncate">
                      Fotografuj sportowe auta z opcjonalnym flashem (klawisz P)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenCamera();
                  }}
                  className="shrink-0 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 px-2.5 py-1 text-[10px] font-black cursor-pointer"
                >
                  Aparat
                </button>
              </div>
            )}
            {onOpenSafe && activeCategory === 'all' && (
              <div className="rounded-xl border border-emerald-500/45 bg-emerald-950/35 p-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Lock className="w-4 h-4 text-emerald-300 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-black text-emerald-100 truncate">
                      {ownedSafe ? `${ownedSafe.name} (${ownedSafe.classLabel})` : 'Brak sejfu domowego'}
                    </p>
                    <p className="text-[10px] text-emerald-200/80 truncate">
                      {ownedSafe
                        ? `W sejfie: ${formatPLN(safeState.storedCash)} / ${formatPLN(ownedSafe.maxCashCapacity)}`
                        : 'Chroń gotówkę przed nocnymi napadami'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenSafe();
                  }}
                  className="shrink-0 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 px-2.5 py-1 text-[10px] font-black cursor-pointer"
                >
                  {ownedSafe ? 'Sejf' : 'Kup sejf'}
                </button>
              </div>
            )}
            {activeStolenPhones.length > 0 && activeCategory === 'all' && (
              <div className="rounded-xl border border-amber-500/45 bg-amber-950/35 p-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-black text-amber-200 truncate">
                    📱 Skradzione telefony ofiar ({activeStolenPhones.length})
                  </p>
                  <p className="text-[10px] text-amber-100/80 truncate">
                    Napisz do bliskich o pilny BLIK lub sprzedaj aparat
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenPhone(activeStolenPhones[0]?.id)}
                  className="shrink-0 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 px-2.5 py-1 text-[10px] font-black cursor-pointer"
                >
                  Otwórz
                </button>
              </div>
            )}
            {activeCategory === 'stolen_phones' ? (
              activeStolenPhones.map((ph) => (
                <div
                  key={ph.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-slate-900/70 p-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-amber-200 truncate">📱 {ph.phoneModel}</p>
                    <p className="text-[10px] text-slate-400 truncate">
                      Ofiara: {ph.victimName} · Skup: {ph.phoneValuePln} zł
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenPhone(ph.id)}
                    className="rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 px-2.5 py-1 text-[10px] font-black cursor-pointer shrink-0"
                  >
                    Napisz / Sprzedaj
                  </button>
                </div>
              ))
            ) : activeCategory === 'parts' ? (
              strippedParts.map((pkg) => (
                <div
                  key={pkg.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-slate-200 truncate">{pkg.carLabel}</p>
                    <p className="text-[10px] text-slate-400 truncate">
                      {pkg.partsNames.join(', ')} · Wartość: {pkg.cashValue} zł
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSellPart(pkg.id)}
                    className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 text-[10px] font-bold cursor-pointer shrink-0"
                  >
                    Sprzedaj
                  </button>
                </div>
              ))
            ) : filteredBackpack.length > 0 ? (
              filteredBackpack.map((stack) => {
                const spec = getZabkaItemById(stack.itemId);
                if (!spec) return null;

                const isMilitaria = spec.category === 'militaria';
                const isWeaponSlot =
                  spec.militariaSlot === 'knife' ||
                  spec.militariaSlot === 'gas_pistol' ||
                  spec.militariaSlot === 'lethal_firearm';
                const isEquipped =
                  (isWeaponSlot && equippedGear.weaponId === spec.id) ||
                  (spec.militariaSlot === 'balaclava' && equippedGear.balaclavaId === spec.id) ||
                  (spec.militariaSlot === 'gloves' && equippedGear.glovesId === spec.id);

                const isHeld = save.heldItemId === spec.id;
                const canHold = !isMilitaria && isHoldableScenarioItem(spec.id);

                return (
                  <div
                    key={stack.itemId}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-2 transition-colors ${
                      isEquipped || isHeld
                        ? 'border-emerald-500/50 bg-emerald-950/30'
                        : 'border-slate-800/80 bg-slate-900/50 hover:bg-slate-900/80'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-base leading-none shrink-0">{spec.icon}</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-bold text-white truncate">{spec.name}</p>
                          <span className="font-mono text-[10px] font-black text-amber-300 shrink-0">
                            ×{stack.quantity}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 truncate">
                          {isEquipped ? (
                            <span className="text-emerald-400 font-bold">
                              {spec.militariaSlot === 'balaclava' ? '🥷 Założona na twarz' : '⚔️ W ręku gracza'}
                            </span>
                          ) : isHeld ? (
                            <span className="text-amber-300 font-bold">✋ Trzymasz w ręku</span>
                          ) : (
                            spec.effectSummary || spec.description
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {canHold && (
                        <button
                          type="button"
                          onClick={() => handleToggleHoldItem(stack.itemId)}
                          className={`h-7 px-2 rounded-lg text-[10px] font-bold border cursor-pointer transition-all active:scale-95 whitespace-nowrap inline-flex items-center gap-1 ${
                            isHeld
                              ? 'border-amber-400/70 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                              : 'border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200'
                          }`}
                          title={isHeld ? 'Schowaj z ręki' : 'Weź do ręki w scenerii'}
                        >
                          <Hand className="w-3 h-3 shrink-0" />
                          <span>{isHeld ? 'Schowaj' : 'Do ręki'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleUseItem(stack.itemId)}
                        className={`h-7 px-2.5 rounded-lg text-[10px] font-bold shadow cursor-pointer transition-all active:scale-95 shrink-0 whitespace-nowrap ${
                          isEquipped
                            ? 'border border-rose-500/50 bg-rose-950/70 hover:bg-rose-900 text-rose-200'
                            : isMilitaria
                              ? 'border border-emerald-500/50 bg-emerald-950/70 hover:bg-emerald-900 text-emerald-200'
                              : 'border border-amber-500/50 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black'
                        }`}
                      >
                        {isEquipped
                          ? 'Zdejmij'
                          : isMilitaria
                            ? spec.militariaSlot === 'balaclava'
                              ? 'Załóż'
                              : 'Wyposaż'
                            : spec.category === 'food'
                              ? 'Zjedz'
                              : spec.category === 'drinks'
                                ? 'Wypij'
                                : spec.actionVerb || 'Użyj'}
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-8 px-4 text-center space-y-2">
                <div className="p-3 rounded-full bg-slate-900 w-fit mx-auto text-slate-500">
                  <Backpack className="w-6 h-6" />
                </div>
                <p className="text-xs font-semibold text-slate-300">
                  Brak przedmiotów w tej kategorii
                </p>
                <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                  Kup jedzenie, napoje, leki lub sprzęt w sklepie Żabka i Militaria, aby używać ich w scenerii.
                </p>
              </div>
            )}
          </div>

          {/* Quick Footer */}
          <div className="px-3.5 py-2 border-t border-slate-800/80 bg-slate-900/60 flex items-center justify-between text-[10px] text-slate-400">
            <span>Klawisz I / B: szybki podgląd</span>
            <button
              type="button"
              onClick={onOpenFullInventory}
              className="text-amber-300 hover:underline font-semibold cursor-pointer"
            >
              Zarządzaj całym ekwipunkiem →
            </button>
          </div>
        </div>
      )}
      {fallbackPhoneId && !onOpenStolenPhone && (
        <StolenVictimPhoneModal
          save={save}
          initialPhoneId={fallbackPhoneId === 'open' ? null : fallbackPhoneId}
          onUpdateSave={onUpdateSave}
          onClose={() => setFallbackPhoneId(null)}
          onToast={onToast}
        />
      )}
    </div>
  );
};
