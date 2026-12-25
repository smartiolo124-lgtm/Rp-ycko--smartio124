import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, ChevronLeft, Hand, Sparkles, X } from 'lucide-react';
import { gameAudio } from '../game/audio';
import { useBackpackItem } from '../game/engine';
import {
  getHeldScenarioItemInfo,
  getHoldableBackpackItems,
} from '../game/heldItem';
import { SaveGame } from '../game/types';
import { dispatchInventoryUsedEffect } from './InventoryView';

interface HeldItemActionPillProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  inVehicle?: boolean;
  onOpenQuickSwitch?: () => void;
}

const STORAGE_KEY = 'mylifelab_held_icon_pos_v1';
const ICON_SIZE = 56;
const MARGIN = 10;
const DRAG_THRESHOLD_PX = 6;

interface IconPos {
  x: number;
  y: number;
}

function clampPos(pos: IconPos): IconPos {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  return {
    x: Math.max(MARGIN, Math.min(vw - ICON_SIZE - MARGIN, Math.round(pos.x))),
    y: Math.max(MARGIN, Math.min(vh - ICON_SIZE - MARGIN, Math.round(pos.y))),
  };
}

function getDefaultPos(inVehicle: boolean): IconPos {
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const bottomOffset = inVehicle ? 268 : 244;
  return clampPos({ x: 14, y: vh - bottomOffset });
}

function loadSavedPos(inVehicle: boolean): IconPos {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<IconPos>;
      if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
        return clampPos({ x: parsed.x, y: parsed.y });
      }
    }
  } catch {
    // ignore storage errors
  }
  return getDefaultPos(inVehicle);
}

function persistPos(pos: IconPos): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pos));
  } catch {
    // ignore storage errors
  }
}

export const HeldItemActionPill: React.FC<HeldItemActionPillProps> = ({
  save,
  onUpdateSave,
  onToast,
  inVehicle = false,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [view, setView] = useState<'actions' | 'switch'>('actions');
  const [pos, setPos] = useState<IconPos>(() => loadSavedPos(inVehicle));
  const [isDragging, setIsDragging] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  const held = getHeldScenarioItemInfo(save);
  const holdableList = getHoldableBackpackItems(save);

  useEffect(() => {
    const onResize = () => {
      setPos((prev) => clampPos(prev));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setView('actions');
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [menuOpen]);

  useEffect(() => {
    if (!held) {
      setMenuOpen(false);
      setView('actions');
    }
  }, [held?.itemId]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore capture errors on older browsers
      }
      dragRef.current = {
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startX: pos.x,
        startY: pos.y,
        moved: false,
      };
    },
    [pos.x, pos.y]
  );

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
      drag.moved = true;
      setIsDragging(true);
      setMenuOpen(false);
    }
    if (drag.moved) {
      const next = clampPos({ x: drag.startX + dx, y: drag.startY + dy });
      setPos(next);
    }
  }, []);

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      e.stopPropagation();
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      dragRef.current = null;
      if (drag.moved) {
        setIsDragging(false);
        setPos((latest) => {
          persistPos(latest);
          return latest;
        });
      } else {
        gameAudio.playClick();
        setMenuOpen((prev) => {
          const next = !prev;
          if (next) setView('actions');
          return next;
        });
      }
    },
    []
  );

  const handlePointerCancel = useCallback(() => {
    dragRef.current = null;
    setIsDragging(false);
  }, []);

  if (!held) return null;

  const handleUseHeld = () => {
    gameAudio.playClick();
    setMenuOpen(false);
    setView('actions');
    const res = useBackpackItem(save, held.itemId);
    if (res.error) {
      onToast('err', res.error);
      return;
    }
    const stillHasItem = res.nextState.backpack.some(
      (s) => s.itemId === held.itemId && s.quantity > 0
    );
    const nextState: SaveGame = stillHasItem
      ? res.nextState
      : { ...res.nextState, heldItemId: null };
    if (res.usedSpec && res.bubbleText) {
      dispatchInventoryUsedEffect(res.usedSpec, res.bubbleText);
    }
    if (res.message) {
      onToast('ok', res.message);
    }
    onUpdateSave(nextState);
  };

  const handlePutAway = () => {
    gameAudio.playClick();
    setMenuOpen(false);
    setView('actions');
    onUpdateSave({ ...save, heldItemId: null });
    onToast('ok', `Schowano do ekwipunku: ${held.spec.icon} ${held.spec.name}.`);
  };

  const handleSelectItem = (itemId: string) => {
    gameAudio.playClick();
    setMenuOpen(false);
    setView('actions');
    if (itemId === held.itemId) return;
    const target = holdableList.find((i) => i.itemId === itemId);
    onUpdateSave({ ...save, heldItemId: itemId });
    if (target) {
      onToast('ok', `Wzięto do ręki: ${target.spec.icon} ${target.spec.name}.`);
    }
  };

  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const openUpward = pos.y > vh * 0.45;
  const alignRight = pos.x > vw * 0.55;

  return (
    <div
      ref={containerRef}
      data-ui-no-scale="true"
      className="pointer-events-auto fixed z-40"
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        width: `${ICON_SIZE}px`,
        height: `${ICON_SIZE}px`,
      }}
    >
      {/* Floating action popover on tap */}
      {menuOpen && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={`absolute ${openUpward ? 'bottom-[calc(100%+10px)]' : 'top-[calc(100%+10px)]'} ${
            alignRight ? 'right-0' : 'left-0'
          } w-[min(86vw,228px)] rounded-2xl border border-amber-400/45 bg-slate-950/88 backdrop-blur-md p-2 text-slate-100 shadow-2xl space-y-1.5`}
        >
          {view === 'actions' ? (
            <>
              <div className="flex items-center justify-between gap-2 px-1.5 pb-1 border-b border-slate-800/80">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-base leading-none shrink-0">{held.spec.icon}</span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-white truncate leading-tight">
                      {held.spec.name}
                    </p>
                    <p className="font-mono text-[9.5px] text-amber-300/95 leading-tight tabular-nums">
                      {held.unitsLabel}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:text-white hover:bg-slate-800/80 cursor-pointer shrink-0"
                  aria-label="Zamknij menu"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleUseHeld}
                className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] px-3 text-xs font-black text-slate-950 shadow cursor-pointer transition-all"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Użyj
                {held.actionLabel && held.actionLabel.toLowerCase() !== 'użyj' && (
                  <span className="font-bold opacity-80">({held.actionLabel})</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playClick();
                  setView('switch');
                }}
                className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700/90 bg-slate-900/90 hover:bg-slate-800 active:scale-[0.98] px-3 text-xs font-bold text-slate-100 cursor-pointer transition-all"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-amber-300" />
                Zmień
              </button>
            </>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-1 px-1 pb-1 border-b border-slate-800/80">
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playClick();
                    setView('actions');
                  }}
                  className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-slate-300 hover:text-white cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Wróć
                </button>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300/90">
                  <Hand className="w-3 h-3" />
                  Zmień rzecz
                </span>
              </div>

              <div className="max-h-[185px] overflow-y-auto space-y-1 pr-0.5">
                {holdableList.map((item) => {
                  const active = item.itemId === held.itemId;
                  return (
                    <button
                      key={item.itemId}
                      type="button"
                      onClick={() => handleSelectItem(item.itemId)}
                      className={`w-full flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left text-[11px] transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-500/20 border border-amber-400/50 text-amber-100'
                          : 'hover:bg-slate-800/80 border border-transparent text-slate-200'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm shrink-0">{item.spec.icon}</span>
                        <span className="truncate font-semibold">{item.spec.name}</span>
                      </span>
                      <span className="font-mono text-[10px] text-amber-300 shrink-0 tabular-nums">
                        {item.unitsLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handlePutAway}
                className="w-full h-8 inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-950/40 hover:bg-rose-950/75 px-2.5 text-[11px] font-bold text-rose-200 cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                Schowaj do plecaka
              </button>
            </div>
          )}
        </div>
      )}

      {/* Draggable icon-only floating button */}
      <button
        type="button"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        aria-label={`W ręku: ${held.spec.name}. Przeciągnij, aby przesunąć, lub stuknij, aby użyć albo zmienić.`}
        title={`${held.spec.name} (${held.unitsLabel}) — przesuń lub stuknij`}
        className={`w-14 h-14 touch-none select-none rounded-full border bg-slate-950/70 backdrop-blur-md flex items-center justify-center shadow-2xl transition-transform cursor-grab active:cursor-grabbing ${
          isDragging
            ? 'scale-110 border-amber-300 ring-2 ring-amber-400/60'
            : menuOpen
              ? 'scale-105 border-amber-400 ring-2 ring-amber-400/40'
              : 'border-amber-400/55 hover:border-amber-300 active:scale-95'
        }`}
      >
        <span className="text-[28px] leading-none pointer-events-none select-none drop-shadow">
          {held.spec.icon}
        </span>
      </button>
    </div>
  );
};
