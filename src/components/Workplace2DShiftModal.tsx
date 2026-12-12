import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Briefcase,
  CheckCircle2,
  FastForward,
  Hand,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { gameAudio } from '../game/audio';
import { formatPLN } from '../game/catalog';
import { getSubstancesState, useStreetSubstance } from '../game/engine';
import { loadSlotsStore, persistSlotsStore } from '../game/storage';
import { formatGramsPL, roundGrams } from '../game/substances';
import { SaveGame, StreetSubstanceId } from '../game/types';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  calculateWorkplace2DResult,
  getWorkplaceBlueprint,
  WALL_THICKNESS,
  Workplace2DResult,
  WorkplaceBlueprint,
  WorkplaceProp,
  WorkplaceStation,
} from '../game/workplace2dBlueprints';
import { Workplace2DStationTaskModal } from './Workplace2DStationTaskModal';

export interface Workplace2DShiftModalProps {
  jobId: string;
  save?: SaveGame;
  onUpdateSave?: (next: SaveGame) => void;
  /** Optional overrides (e.g. store name for Żabka or custom job subtitle) */
  customTitle?: string;
  customEmployer?: string;
  /** Base payout shown in briefing & summary (PLN) */
  basePayPln: number;
  /** Label explaining payout unit, e.g. 'za zmianę', 'za miesiąc', 'za sortowanie i trasę' */
  payUnitLabel?: string;
  /** Optional schedule window text, e.g. '08:00 → 16:00 (8 godz.)' */
  scheduleLabel?: string;
  /** Optional warning text (e.g. fatigue/anxiety alert before shift) */
  warningNotice?: string;
  /** Allow closing without completing (for voluntary manual shifts; false for mandatory scheduled shift) */
  allowCancel?: boolean;
  /** Optional summary note shown on final card after completion */
  postCompleteHint?: string;
  onFinish: (result: Workplace2DResult) => void;
  onCancel?: () => void;
}

type ShiftPhase = 'BRIEFING' | 'PLAYING' | 'STATION_TASK' | 'SHIFT_SUMMARY';

interface PlayerSim {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number;
  facingY: number;
  walkPhase: number;
  stepTimer: number;
  targetX: number | null;
  targetY: number | null;
  autoStationId: string | null;
}

const PLAYER_RADIUS = 16;
const PLAYER_SPEED = 235;

function circleRectOverlap(
  cx: number,
  cy: number,
  r: number,
  rect: { x: number; y: number; w: number; h: number }
): boolean {
  const nearestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const nearestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < r * r;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function renderFloor(ctx: CanvasRenderingContext2D, bp: WorkplaceBlueprint) {
  ctx.fillStyle = bp.floorBase;
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  ctx.save();
  switch (bp.floorPattern) {
    case 'warm_wood':
    case 'studio_wood':
    case 'classroom_parquet': {
      const plankH = 26;
      for (let y = WALL_THICKNESS; y < ARENA_HEIGHT - WALL_THICKNESS; y += plankH) {
        ctx.fillStyle = Math.floor(y / plankH) % 2 === 0 ? bp.floorBase : bp.floorSecondary;
        ctx.fillRect(WALL_THICKNESS, y, ARENA_WIDTH - WALL_THICKNESS * 2, plankH);
        ctx.strokeStyle = 'rgba(0,0,0,0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(WALL_THICKNESS, y);
        ctx.lineTo(ARENA_WIDTH - WALL_THICKNESS, y);
        ctx.stroke();
      }
      break;
    }
    case 'supermarket_tile':
    case 'zabka_tile':
    case 'executive_marble': {
      const tile = 44;
      for (let x = WALL_THICKNESS; x < ARENA_WIDTH - WALL_THICKNESS; x += tile) {
        for (let y = WALL_THICKNESS; y < ARENA_HEIGHT - WALL_THICKNESS; y += tile) {
          const even = ((Math.floor(x / tile) + Math.floor(y / tile)) % 2) === 0;
          ctx.fillStyle = even ? bp.floorBase : bp.floorSecondary;
          ctx.fillRect(x, y, tile, tile);
        }
      }
      break;
    }
    case 'warehouse_concrete':
    case 'inpost_hub':
    case 'garage_epoxy':
    case 'wet_concrete': {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.lineWidth = 1;
      for (let x = WALL_THICKNESS; x < ARENA_WIDTH - WALL_THICKNESS; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, WALL_THICKNESS);
        ctx.lineTo(x, ARENA_HEIGHT - WALL_THICKNESS);
        ctx.stroke();
      }
      for (let y = WALL_THICKNESS; y < ARENA_HEIGHT - WALL_THICKNESS; y += 64) {
        ctx.beginPath();
        ctx.moveTo(WALL_THICKNESS, y);
        ctx.lineTo(ARENA_WIDTH - WALL_THICKNESS, y);
        ctx.stroke();
      }
      // Yellow safety walkway lines
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      ctx.strokeRect(WALL_THICKNESS + 18, WALL_THICKNESS + 18, ARENA_WIDTH - (WALL_THICKNESS + 18) * 2, ARENA_HEIGHT - (WALL_THICKNESS + 18) * 2);
      ctx.setLineDash([]);
      break;
    }
    case 'asphalt_plaza':
    case 'construction_site': {
      const block = 52;
      for (let x = WALL_THICKNESS; x < ARENA_WIDTH - WALL_THICKNESS; x += block) {
        for (let y = WALL_THICKNESS; y < ARENA_HEIGHT - WALL_THICKNESS; y += block) {
          if ((x + y) % 104 === 0) {
            ctx.fillStyle = bp.floorSecondary;
            ctx.fillRect(x + 2, y + 2, block - 4, block - 4);
          }
        }
      }
      break;
    }
    case 'office_carpet': {
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 1;
      for (let x = WALL_THICKNESS; x < ARENA_WIDTH - WALL_THICKNESS; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, WALL_THICKNESS);
        ctx.lineTo(x, ARENA_HEIGHT - WALL_THICKNESS);
        ctx.stroke();
      }
      break;
    }
  }

  // Room outer walls
  ctx.fillStyle = bp.wallColor;
  ctx.fillRect(0, 0, ARENA_WIDTH, WALL_THICKNESS);
  ctx.fillRect(0, ARENA_HEIGHT - WALL_THICKNESS, ARENA_WIDTH, WALL_THICKNESS);
  ctx.fillRect(0, 0, WALL_THICKNESS, ARENA_HEIGHT);
  ctx.fillRect(ARENA_WIDTH - WALL_THICKNESS, 0, WALL_THICKNESS, ARENA_HEIGHT);

  // Subtle inner baseboard trim
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(WALL_THICKNESS, WALL_THICKNESS, ARENA_WIDTH - WALL_THICKNESS * 2, ARENA_HEIGHT - WALL_THICKNESS * 2);

  // Entrance door mat on left wall
  ctx.fillStyle = bp.accentColor;
  ctx.fillRect(4, ARENA_HEIGHT / 2 - 44, WALL_THICKNESS - 4, 88);
  ctx.fillStyle = 'rgba(15,23,42,0.7)';
  ctx.fillRect(WALL_THICKNESS + 4, ARENA_HEIGHT / 2 - 36, 36, 72);

  // Employee / customer WC restroom in every indoor workplace building EXCEPT Żabka and retail shops
  if (bp.id !== 'zabka_2d' && bp.id !== 'shop_clerk' && bp.id !== 'flyers') {
    const wcX = WALL_THICKNESS + 8;
    const wcY = WALL_THICKNESS + 8;
    const wcW = 64;
    const wcH = 54;
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(wcX, wcY, wcW, wcH);
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 1;
    for (let tx = wcX + 12; tx < wcX + wcW; tx += 12) {
      ctx.beginPath();
      ctx.moveTo(tx, wcY);
      ctx.lineTo(tx, wcY + wcH);
      ctx.stroke();
    }
    for (let ty = wcY + 12; ty < wcY + wcH; ty += 12) {
      ctx.beginPath();
      ctx.moveTo(wcX, ty);
      ctx.lineTo(wcX + wcW, ty);
      ctx.stroke();
    }
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.strokeRect(wcX, wcY, wcW, wcH);
    // Open doorway on bottom wall
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(wcX + wcW / 2 - 11, wcY + wcH - 2, 22, 4);

    // Toilet cistern + porcelain bowl
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.2;
    ctx.fillRect(wcX + 7, wcY + 5, 16, 7);
    ctx.strokeRect(wcX + 7, wcY + 5, 16, 7);
    ctx.beginPath();
    ctx.ellipse(wcX + 15, wcY + 20, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(wcX + 15, wcY + 21, 3.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Washbasin / sink
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(wcX + wcW - 22, wcY + 6, 15, 13);
    ctx.strokeRect(wcX + wcW - 22, wcY + 6, 15, 13);
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.ellipse(wcX + wcW - 14.5, wcY + 13, 4.5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // WC badge
    ctx.fillStyle = 'rgba(2, 132, 199, 0.94)';
    ctx.fillRect(wcX + 6, wcY + wcH - 16, wcW - 12, 13);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🚻 WC', wcX + wcW / 2, wcY + wcH - 6.5);
  }
  ctx.restore();
}

function renderProp(ctx: CanvasRenderingContext2D, prop: WorkplaceProp, timeSec: number) {
  ctx.save();

  // Floor shadow for solid props
  if (prop.solid) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    drawRoundedRect(ctx, prop.x + 4, prop.y + 5, prop.w, prop.h, 8);
    ctx.fill();
  }

  if (prop.kind === 'plant') {
    const cx = prop.x + prop.w / 2;
    const cy = prop.y + prop.h / 2;
    const r = Math.min(prop.w, prop.h) / 2;
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = prop.color;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r * 0.42, cy + Math.sin(a) * r * 0.42, r * 0.46, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = prop.accent || '#4ade80';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (prop.kind === 'table_round' || prop.kind === 'poster_pillar' || prop.kind === 'mixer') {
    const cx = prop.x + prop.w / 2;
    const cy = prop.y + prop.h / 2;
    const r = Math.min(prop.w, prop.h) / 2;
    ctx.fillStyle = prop.color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = prop.accent || '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.stroke();

    if (prop.kind === 'mixer') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(timeSec * 2.2);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, 0);
      ctx.lineTo(r * 0.55, 0);
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(0, r * 0.55);
      ctx.stroke();
      ctx.restore();
    }
  } else if (prop.kind === 'car' || prop.kind === 'van') {
    // Detailed top-down vehicle
    drawRoundedRect(ctx, prop.x, prop.y, prop.w, prop.h, 16);
    ctx.fillStyle = prop.color;
    ctx.fill();
    ctx.strokeStyle = prop.accent || '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Windshield & rear window
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, prop.x + prop.w * 0.62, prop.y + 10, prop.w * 0.2, prop.h - 20, 6);
    ctx.fill();
    if (prop.kind === 'car') {
      drawRoundedRect(ctx, prop.x + prop.w * 0.16, prop.y + 12, prop.w * 0.14, prop.h - 24, 5);
      ctx.fill();
    } else {
      // Van cargo stripe
      ctx.fillStyle = prop.accent || '#0284c7';
      ctx.fillRect(prop.x + 12, prop.y + prop.h / 2 - 4, prop.w * 0.44, 8);
    }
    // Headlights
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(prop.x + prop.w - 6, prop.y + 12, 5, 14);
    ctx.fillRect(prop.x + prop.w - 6, prop.y + prop.h - 26, 5, 14);
  } else if (prop.kind === 'conveyor') {
    drawRoundedRect(ctx, prop.x, prop.y, prop.w, prop.h, 8);
    ctx.fillStyle = prop.color;
    ctx.fill();
    ctx.strokeStyle = prop.accent || '#facc15';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Animated belt stripes & moving parcels
    ctx.save();
    ctx.beginPath();
    ctx.rect(prop.x + 6, prop.y + 8, prop.w - 12, prop.h - 16);
    ctx.clip();
    const offset = (timeSec * 45) % 28;
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    for (let sx = prop.x - 28 + offset; sx < prop.x + prop.w + 28; sx += 28) {
      ctx.beginPath();
      ctx.moveTo(sx, prop.y + 8);
      ctx.lineTo(sx, prop.y + prop.h - 8);
      ctx.stroke();
    }
    // Parcels moving on conveyor
    for (let i = 0; i < 4; i++) {
      const px = prop.x + ((timeSec * 52 + i * 115) % (prop.w - 30));
      ctx.fillStyle = i % 2 === 0 ? '#d97706' : '#f59e0b';
      ctx.fillRect(px, prop.y + 16, 26, 22);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px, prop.y + 16, 26, 22);
    }
    ctx.restore();
  } else {
    drawRoundedRect(ctx, prop.x, prop.y, prop.w, prop.h, prop.kind === 'carpet_rug' ? 12 : 7);
    ctx.fillStyle = prop.color;
    ctx.fill();
    if (prop.accent) {
      ctx.strokeStyle = prop.accent;
      ctx.lineWidth = prop.kind === 'carpet_rug' ? 1.5 : 2;
      ctx.stroke();
    }

    // Extra visual detail by prop type
    if (prop.kind === 'server_rack') {
      for (let i = 0; i < 4; i++) {
        const blink = Math.sin(timeSec * 5 + i * 1.7) > 0;
        ctx.fillStyle = blink ? '#22c55e' : '#0ea5e9';
        ctx.fillRect(prop.x + 12 + i * 16, prop.y + 12, 6, 6);
      }
    } else if (prop.kind === 'hotdog_grill') {
      ctx.fillStyle = '#f97316';
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(prop.x + 16 + i * 18, prop.y + 12, 12, 6);
      }
    } else if (prop.kind === 'shelf') {
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(prop.x + 8, prop.y + prop.h * 0.45, prop.w - 16, 3);
    }
  }

  // Crisp top-down label
  if (prop.label) {
    ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = prop.kind === 'van' && prop.color === '#f8fafc' ? '#0f172a' : 'rgba(255,255,255,0.92)';
    ctx.fillText(prop.label, prop.x + prop.w / 2, prop.y + prop.h / 2);
  }

  ctx.restore();
}

export const Workplace2DShiftModal: React.FC<Workplace2DShiftModalProps> = ({
  jobId,
  save: propSave,
  onUpdateSave,
  customTitle,
  customEmployer,
  basePayPln,
  payUnitLabel = 'za zmianę',
  scheduleLabel,
  warningNotice,
  allowCancel = true,
  postCompleteHint,
  onFinish,
  onCancel,
}) => {
  const blueprint = useMemo(() => getWorkplaceBlueprint(jobId), [jobId]);
  const displayTitle = customTitle || blueprint.title;
  const displayEmployer = customEmployer || blueprint.employer;
  const hasWorkplaceWc =
    blueprint.id !== 'zabka_2d' && blueprint.id !== 'shop_clerk' && blueprint.id !== 'flyers';

  const [phase, setPhase] = useState<ShiftPhase>('BRIEFING');
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [activeStation, setActiveStation] = useState<WorkplaceStation | null>(null);
  const [nearbyStationId, setNearbyStationId] = useState<string | null>(null);
  const [nearbyNpcLine, setNearbyNpcLine] = useState<{ name: string; line: string } | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [timeLeftSec, setTimeLeftSec] = useState(blueprint.shiftDurationSec);
  const [muted, setMuted] = useState(() => gameAudio.getIsMuted());
  const [finalResult, setFinalResult] = useState<Workplace2DResult | null>(null);
  const [openWcModal, setOpenWcModal] = useState(false);
  const [wcCannabisDose, setWcCannabisDose] = useState<number>(0.5);
  const [wcPowderDose, setWcPowderDose] = useState<number>(0.5);
  const [wcFeedback, setWcFeedback] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [localSaveSnapshot, setLocalSaveSnapshot] = useState<SaveGame | null>(() => {
    if (propSave) return propSave;
    const store = loadSlotsStore();
    return store.activeSlotId ? store.slots[store.activeSlotId] ?? null : null;
  });

  useEffect(() => {
    if (propSave) {
      setLocalSaveSnapshot(propSave);
    }
  }, [propSave]);

  const activeSaveForWc = propSave ?? localSaveSnapshot;

  const commitWcSaveUpdate = (nextState: SaveGame) => {
    setLocalSaveSnapshot(nextState);
    if (onUpdateSave) {
      onUpdateSave(nextState);
    } else {
      const store = loadSlotsStore();
      const targetSlot = nextState.slotId || store.activeSlotId || 1;
      const nextStore = {
        ...store,
        slots: {
          ...store.slots,
          [targetSlot]: nextState,
        },
      };
      persistSlotsStore(nextStore);
    }
  };

  const handleUseWorkplaceWcToilet = () => {
    if (!activeSaveForWc) return;
    const curRest = typeof activeSaveForWc.restLevel === 'number' ? activeSaveForWc.restLevel : 85;
    const curHappy = typeof activeSaveForWc.happiness === 'number' ? activeSaveForWc.happiness : 70;
    const curAnxiety =
      typeof activeSaveForWc.anxietyLevel === 'number' ? activeSaveForWc.anxietyLevel : 0;
    const nextState: SaveGame = {
      ...activeSaveForWc,
      restLevel: Math.min(100, curRest + 4),
      happiness: Math.min(100, curHappy + 3),
      anxietyLevel: Math.max(0, curAnxiety - 4),
    };
    commitWcSaveUpdate(nextState);
    gameAudio.playClick();
    setWcFeedback({
      tone: 'ok',
      text: `🚽 Skorzystano z toalety WC i umyto ręce w: ${displayEmployer} (+4% Wypoczęcia, +3% Szczęścia).`,
    });
  };

  const handleUseWorkplaceWcSubstance = (id: StreetSubstanceId, gramsInput: number) => {
    if (!activeSaveForWc) return;
    const subNow = getSubstancesState(activeSaveForWc);
    const carried =
      id === 'cannabis' ? subNow.backpack.cannabisGrams : subNow.backpack.whitePowderGrams;
    const dose = roundGrams(Math.min(carried, Math.max(0.2, gramsInput || 0.5)));
    const res = useStreetSubstance(activeSaveForWc, id, dose, 'wc_toilet', false, 0);
    if (res.error) {
      setWcFeedback({ tone: 'err', text: res.error });
      return;
    }
    commitWcSaveUpdate(res.nextState);
    gameAudio.playSuccess();
    setWcFeedback({
      tone: 'ok',
      text: `🚻 [${displayEmployer}] ${res.message || 'Bezpiecznie zażyto w toalecie WC (0% ryzyka policji).'}`,
    });
  };

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraRef = useRef<{ zoom: number; camX: number; camY: number }>({
    zoom: 1,
    camX: 0,
    camY: 0,
  });
  const keysRef = useRef<Set<string>>(new Set());
  const dpadRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const simRef = useRef<PlayerSim>({
    x: blueprint.spawn.x,
    y: blueprint.spawn.y,
    vx: 0,
    vy: 0,
    facingX: 1,
    facingY: 0,
    walkPhase: 0,
    stepTimer: 0,
    targetX: null,
    targetY: null,
    autoStationId: null,
  });

  // Keep refs of latest state for the RAF game loop
  const phaseRef = useRef<ShiftPhase>(phase);
  const completedRef = useRef<string[]>(completedIds);
  const timeLeftRef = useRef<number>(timeLeftSec);
  const mistakesRef = useRef<number>(mistakes);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    completedRef.current = completedIds;
  }, [completedIds]);
  useEffect(() => {
    timeLeftRef.current = timeLeftSec;
  }, [timeLeftSec]);
  useEffect(() => {
    mistakesRef.current = mistakes;
  }, [mistakes]);

  const finishShift = useCallback(
    (quickSkipped: boolean, overrideTasksDone?: number, overrideMistakes?: number) => {
      const doneCount = overrideTasksDone ?? completedRef.current.length;
      const total = blueprint.stations.length;
      const errCount = overrideMistakes ?? mistakesRef.current;
      const ratio = Math.max(0, timeLeftRef.current / Math.max(1, blueprint.shiftDurationSec));

      const res = calculateWorkplace2DResult({
        played2D: !quickSkipped,
        quickSkipped,
        tasksCompleted: doneCount,
        totalTasks: total,
        mistakes: errCount,
        timeRemainingRatio: ratio,
      });

      setFinalResult(res);
      setActiveStation(null);
      setPhase('SHIFT_SUMMARY');
      if (quickSkipped) {
        gameAudio.playClick();
      } else {
        gameAudio.playSuccess();
      }
    },
    [blueprint]
  );

  const openStation = useCallback((station: WorkplaceStation) => {
    if (completedRef.current.includes(station.id)) return;
    gameAudio.playClick();
    simRef.current.targetX = null;
    simRef.current.targetY = null;
    simRef.current.autoStationId = null;
    setActiveStation(station);
    setPhase('STATION_TASK');
  }, []);

  // Keyboard bindings (WASD, Arrows, E/Space)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'PLAYING') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
        keysRef.current.add(k);
        simRef.current.targetX = null;
        simRef.current.targetY = null;
        simRef.current.autoStationId = null;
      } else if (k === 'e' || e.code === 'Space') {
        e.preventDefault();
        const st = blueprint.stations.find(
          (s) =>
            !completedRef.current.includes(s.id) &&
            Math.hypot(simRef.current.x - s.x, simRef.current.y - s.y) <= s.radius + 26
        );
        if (st) openStation(st);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [blueprint.stations, openStation]);

  // Countdown shift timer
  useEffect(() => {
    if (phase !== 'PLAYING' && phase !== 'STATION_TASK') return;
    const id = window.setInterval(() => {
      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          finishShift(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, finishShift]);

  // 60 FPS Canvas Simulation + Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let lastTs = performance.now();
    let elapsed = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      elapsed += dt;

      const sim = simRef.current;

      // Update movement only when PLAYING
      if (phaseRef.current === 'PLAYING') {
        let ix = dpadRef.current.dx;
        let iy = dpadRef.current.dy;
        const keys = keysRef.current;
        if (keys.has('w') || keys.has('arrowup')) iy -= 1;
        if (keys.has('s') || keys.has('arrowdown')) iy += 1;
        if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
        if (keys.has('d') || keys.has('arrowright')) ix += 1;

        if (ix !== 0 || iy !== 0) {
          const len = Math.hypot(ix, iy);
          ix /= len;
          iy /= len;
          sim.vx = ix * PLAYER_SPEED;
          sim.vy = iy * PLAYER_SPEED;
        } else if (sim.targetX !== null && sim.targetY !== null) {
          const dx = sim.targetX - sim.x;
          const dy = sim.targetY - sim.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 10) {
            sim.vx = 0;
            sim.vy = 0;
            const autoId = sim.autoStationId;
            sim.targetX = null;
            sim.targetY = null;
            sim.autoStationId = null;
            if (autoId) {
              const targetSt = blueprint.stations.find((s) => s.id === autoId);
              if (targetSt && !completedRef.current.includes(targetSt.id)) {
                openStation(targetSt);
              }
            }
          } else {
            sim.vx = (dx / dist) * PLAYER_SPEED;
            sim.vy = (dy / dist) * PLAYER_SPEED;
          }
        } else {
          sim.vx = 0;
          sim.vy = 0;
        }

        const speedMag = Math.hypot(sim.vx, sim.vy);
        if (speedMag > 5) {
          sim.facingX = sim.vx / speedMag;
          sim.facingY = sim.vy / speedMag;
          sim.walkPhase += dt * 11;
          sim.stepTimer += dt;
          if (sim.stepTimer >= 0.34) {
            sim.stepTimer = 0;
            gameAudio.playFootstep(blueprint.footstepSurface);
          }

          // Axis-separated collision sliding
          const minX = WALL_THICKNESS + PLAYER_RADIUS + 2;
          const maxX = ARENA_WIDTH - WALL_THICKNESS - PLAYER_RADIUS - 2;
          const minY = WALL_THICKNESS + PLAYER_RADIUS + 2;
          const maxY = ARENA_HEIGHT - WALL_THICKNESS - PLAYER_RADIUS - 2;

          const tryX = Math.max(minX, Math.min(maxX, sim.x + sim.vx * dt));
          const blockedX = blueprint.props.some(
            (p) => p.solid && circleRectOverlap(tryX, sim.y, PLAYER_RADIUS, p)
          );
          if (!blockedX) sim.x = tryX;

          const tryY = Math.max(minY, Math.min(maxY, sim.y + sim.vy * dt));
          const blockedY = blueprint.props.some(
            (p) => p.solid && circleRectOverlap(sim.x, tryY, PLAYER_RADIUS, p)
          );
          if (!blockedY) sim.y = tryY;
        }

        // Check nearby station & NPC
        let foundStation: string | null = null;
        for (const st of blueprint.stations) {
          if (completedRef.current.includes(st.id)) continue;
          const d = Math.hypot(sim.x - st.x, sim.y - st.y);
          if (d <= st.radius + 24) {
            foundStation = st.id;
            if (sim.autoStationId === st.id) {
              openStation(st);
            }
            break;
          }
        }
        setNearbyStationId((prev) => (prev === foundStation ? prev : foundStation));

        let foundNpc: { name: string; line: string } | null = null;
        for (const npc of blueprint.npcs) {
          if (Math.hypot(sim.x - npc.x, sim.y - npc.y) <= 95) {
            foundNpc = { name: `${npc.name} (${npc.role})`, line: npc.line };
            break;
          }
        }
        setNearbyNpcLine((prev) => {
          if (!prev && !foundNpc) return prev;
          if (prev && foundNpc && prev.name === foundNpc.name) return prev;
          return foundNpc;
        });
      }

      // ================= RENDER =================
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cssW = Math.max(240, canvas.clientWidth || ARENA_WIDTH);
      const cssH = Math.max(220, canvas.clientHeight || ARENA_HEIGHT);
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const fitZoom = Math.min(cssW / ARENA_WIDTH, cssH / ARENA_HEIGHT);
      const zoom =
        cssW < 640
          ? Math.min(1.05, Math.max(fitZoom, cssH / ARENA_HEIGHT))
          : fitZoom;
      const visibleW = cssW / zoom;
      const visibleH = cssH / zoom;
      const camX =
        visibleW >= ARENA_WIDTH
          ? -(visibleW - ARENA_WIDTH) / 2
          : Math.max(0, Math.min(ARENA_WIDTH - visibleW, sim.x - visibleW / 2));
      const camY =
        visibleH >= ARENA_HEIGHT
          ? -(visibleH - ARENA_HEIGHT) / 2
          : Math.max(0, Math.min(ARENA_HEIGHT - visibleH, sim.y - visibleH / 2));
      cameraRef.current = { zoom, camX, camY };

      ctx.save();
      ctx.fillStyle = '#060911';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(dpr * zoom, dpr * zoom);
      ctx.translate(-camX, -camY);

      renderFloor(ctx, blueprint);

      // Floor rugs first (non-solid), then solid props
      for (const prop of blueprint.props) {
        if (!prop.solid) renderProp(ctx, prop, elapsed);
      }
      for (const prop of blueprint.props) {
        if (prop.solid) renderProp(ctx, prop, elapsed);
      }

      // Click-to-walk target ring
      if (sim.targetX !== null && sim.targetY !== null && phaseRef.current === 'PLAYING') {
        ctx.save();
        ctx.strokeStyle = blueprint.accentColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sim.targetX, sim.targetY, 10 + Math.sin(elapsed * 8) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Interactive Workstations
      let nextIncomplete: WorkplaceStation | null = null;
      for (const st of blueprint.stations) {
        const isDone = completedRef.current.includes(st.id);
        if (!isDone && !nextIncomplete) nextIncomplete = st;
        const dist = Math.hypot(sim.x - st.x, sim.y - st.y);
        const isNear = !isDone && dist <= st.radius + 24;

        ctx.save();
        // Station glow ring
        const pulse = isDone ? 0 : Math.sin(elapsed * 4.2) * 4;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.radius * 0.65 + pulse, 0, Math.PI * 2);
        ctx.fillStyle = isDone
          ? 'rgba(16, 185, 129, 0.16)'
          : isNear
            ? 'rgba(16, 185, 129, 0.32)'
            : `${blueprint.accentColor}2e`;
        ctx.fill();
        ctx.lineWidth = isNear ? 3 : 2;
        ctx.strokeStyle = isDone ? '#10b981' : isNear ? '#34d399' : blueprint.accentColor;
        ctx.stroke();

        // Station icon badge
        ctx.beginPath();
        ctx.arc(st.x, st.y, 17, 0, Math.PI * 2);
        ctx.fillStyle = isDone ? '#065f46' : '#0f172a';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = isDone ? '#34d399' : '#f8fafc';
        ctx.stroke();

        ctx.font = '15px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isDone ? '✓' : st.emoji, st.x, st.y + 1);

        // Station caption plate
        ctx.font = '700 10px ui-sans-serif, system-ui, sans-serif';
        const caption = isNear ? `${st.shortLabel} [E]` : st.shortLabel;
        const tw = ctx.measureText(caption).width + 14;
        drawRoundedRect(ctx, st.x - tw / 2, st.y + 22, tw, 18, 6);
        ctx.fillStyle = isDone ? 'rgba(6, 78, 59, 0.9)' : isNear ? '#10b981' : 'rgba(15, 23, 42, 0.88)';
        ctx.fill();
        ctx.fillStyle = isNear ? '#020617' : '#f8fafc';
        ctx.fillText(caption, st.x, st.y + 31);
        ctx.restore();
      }

      // NPCs
      for (const npc of blueprint.npcs) {
        const bob = Math.sin(elapsed * 2.5 + npc.x) * 1.4;
        ctx.save();
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(npc.x, npc.y + 12, 13, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        // Shoulders
        ctx.fillStyle = npc.shirtColor;
        ctx.beginPath();
        ctx.ellipse(npc.x, npc.y + bob, 14, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        // Head
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(npc.x, npc.y - 4 + bob, 8.5, 0, Math.PI * 2);
        ctx.fill();
        // Hair cap
        ctx.fillStyle = npc.hairColor;
        ctx.beginPath();
        ctx.arc(npc.x, npc.y - 6 + bob, 8.2, Math.PI, Math.PI * 2);
        ctx.fill();
        // Name tag
        ctx.font = '600 10px ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(15,23,42,0.82)';
        const nw = ctx.measureText(npc.name).width + 10;
        drawRoundedRect(ctx, npc.x - nw / 2, npc.y - 28, nw, 15, 4);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(npc.name, npc.x, npc.y - 20);
        ctx.restore();
      }

      // Player Character
      ctx.save();
      const moving = Math.hypot(sim.vx, sim.vy) > 5;
      const swing = moving ? Math.sin(sim.walkPhase) * 4.5 : 0;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(sim.x, sim.y + 14, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Feet animation
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(sim.x - 6, sim.y + 9 + swing * 0.6, 4.2, 0, Math.PI * 2);
      ctx.arc(sim.x + 6, sim.y + 9 - swing * 0.6, 4.2, 0, Math.PI * 2);
      ctx.fill();

      // Torso / Work Vest
      ctx.fillStyle = blueprint.playerVestColor;
      ctx.beginPath();
      ctx.ellipse(sim.x, sim.y, 15, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Head
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(sim.x + sim.facingX * 2, sim.y - 5 + sim.facingY * 1.5, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(sim.x + sim.facingX * 2, sim.y - 7 + sim.facingY * 1.5, 8.6, Math.PI, Math.PI * 2);
      ctx.fill();

      // Directional waypoint arrow around player pointing to next incomplete task
      if (nextIncomplete && phaseRef.current === 'PLAYING') {
        const ang = Math.atan2(nextIncomplete.y - sim.y, nextIncomplete.x - sim.x);
        const ax = sim.x + Math.cos(ang) * 30;
        const ay = sim.y + Math.sin(ang) * 30;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-4, -5);
        ctx.lineTo(-4, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      ctx.restore();
      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [blueprint, openStation]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'PLAYING') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const { zoom, camX, camY } = cameraRef.current;
    const cx = camX + sx / zoom;
    const cy = camY + sy / zoom;

    // Check if player tapped/clicked on the WC restroom stall in top-left corner
    if (
      hasWorkplaceWc &&
      cx >= WALL_THICKNESS &&
      cx <= WALL_THICKNESS + 82 &&
      cy >= WALL_THICKNESS &&
      cy <= WALL_THICKNESS + 72
    ) {
      simRef.current.targetX = WALL_THICKNESS + 40;
      simRef.current.targetY = WALL_THICKNESS + 76;
      simRef.current.autoStationId = null;
      setOpenWcModal(true);
      return;
    }

    // Check if player tapped/clicked directly on an incomplete station
    const clickedSt = blueprint.stations.find(
      (s) => !completedIds.includes(s.id) && Math.hypot(cx - s.x, cy - s.y) <= s.radius + 14
    );
    if (clickedSt) {
      const curDist = Math.hypot(simRef.current.x - clickedSt.x, simRef.current.y - clickedSt.y);
      if (curDist <= clickedSt.radius + 26) {
        openStation(clickedSt);
        return;
      }
      simRef.current.targetX = clickedSt.x;
      simRef.current.targetY = clickedSt.y;
      simRef.current.autoStationId = clickedSt.id;
      return;
    }

    simRef.current.targetX = Math.max(WALL_THICKNESS + 20, Math.min(ARENA_WIDTH - WALL_THICKNESS - 20, cx));
    simRef.current.targetY = Math.max(WALL_THICKNESS + 20, Math.min(ARENA_HEIGHT - WALL_THICKNESS - 20, cy));
    simRef.current.autoStationId = null;
  };

  const handleStationComplete = (taskMistakes: number) => {
    if (!activeStation) return;
    const nextMistakes = mistakes + taskMistakes;
    const nextDone = completedIds.includes(activeStation.id)
      ? completedIds
      : [...completedIds, activeStation.id];
    setMistakes(nextMistakes);
    setCompletedIds(nextDone);
    setActiveStation(null);

    if (nextDone.length >= blueprint.stations.length) {
      finishShift(false, nextDone.length, nextMistakes);
    } else {
      setPhase('PLAYING');
    }
  };

  const toggleSound = () => {
    const nextMuted = gameAudio.toggleMute();
    setMuted(nextMuted);
  };

  const nearbyStation = useMemo(
    () => blueprint.stations.find((s) => s.id === nearbyStationId) || null,
    [blueprint.stations, nearbyStationId]
  );

  const liveBonusPreview = Math.max(
    8,
    Math.min(25, 25 - mistakes * 5)
  );

  const formattedTimer = `${Math.floor(timeLeftSec / 60)}:${String(timeLeftSec % 60).padStart(2, '0')}`;

  return (
    <div
      className="fixed inset-0 z-[150] flex flex-col bg-slate-950 text-slate-100 select-none overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`Tryb 2D pracy: ${displayTitle}`}
    >
      {/* Top Minimal HUD Bar (Zero-Pill, Tabular Telemetry) */}
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95 px-3 sm:px-5 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-950"
            style={{ color: blueprint.accentColor }}
          >
            <Briefcase className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-bold text-white truncate">
              {displayTitle}
            </h2>
            <p className="text-[11px] text-slate-400 truncate">
              {displayEmployer} · {blueprint.ambientLabel}
              {scheduleLabel ? ` · ${scheduleLabel}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 text-xs font-mono tabular-nums">
          <span className="text-slate-300">
            Zadania <strong className="text-emerald-400">{completedIds.length}/{blueprint.stations.length}</strong>
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-300">
            Premia <strong className="text-amber-300">+{liveBonusPreview}%</strong>
          </span>
          <span className="text-slate-600">·</span>
          <span className={timeLeftSec <= 20 ? 'text-rose-400 font-bold' : 'text-slate-200'}>
            {formattedTimer}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            aria-label={muted ? 'Włącz dźwięk' : 'Wycisz dźwięk'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {phase === 'PLAYING' && hasWorkplaceWc && (
            <button
              type="button"
              onClick={() => setOpenWcModal(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-sky-500/70 bg-sky-950/90 hover:bg-sky-900 px-3 text-xs font-bold text-sky-200 cursor-pointer whitespace-nowrap"
              title="Wejdź do kabiny toalety WC (bezpieczne zażycie · 0% ryzyka policji)"
            >
              <span>🚻 Toaleta WC (0% ryzyka)</span>
            </button>
          )}

          {phase === 'PLAYING' && (
            <button
              type="button"
              onClick={() => finishShift(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
            >
              <FastForward className="w-3.5 h-3.5 text-amber-400" />
              Szybka zmiana
            </button>
          )}

          {allowCancel && phase !== 'SHIFT_SUMMARY' && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Anuluj zmianę"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-rose-950 hover:border-rose-700 hover:text-rose-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main Viewport: Full-Height Responsive 2D Canvas Workplace Stage */}
      <main className="relative flex-1 min-h-0 flex items-center justify-center bg-[#060911] p-1.5 sm:p-4 overflow-hidden">
        <div className="relative w-full h-full max-w-[1060px] max-h-[680px] rounded-xl border border-slate-800 bg-slate-950 shadow-2xl overflow-hidden">
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            className="h-full w-full block cursor-crosshair touch-none"
          />

          {/* NPC Speech Banner (bottom-left inside stage when near an NPC) */}
          {phase === 'PLAYING' && nearbyNpcLine && (
            <div className="pointer-events-none absolute bottom-3 left-3 max-w-sm rounded-xl border border-slate-700/90 bg-slate-950/92 px-3.5 py-2.5 shadow-xl">
              <p className="text-[11px] font-bold text-amber-300">{nearbyNpcLine.name}</p>
              <p className="text-xs text-slate-200 leading-snug mt-0.5">„{nearbyNpcLine.line}”</p>
            </div>
          )}

          {/* Contextual Interact CTA when near a station */}
          {phase === 'PLAYING' && nearbyStation && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10">
              <button
                type="button"
                onClick={() => openStation(nearbyStation)}
                className="min-h-[46px] inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-5 py-2.5 text-sm font-black text-slate-950 shadow-xl cursor-pointer transition-transform active:scale-95 whitespace-nowrap"
              >
                <Hand className="w-4 h-4" />
                {nearbyStation.emoji} {nearbyStation.shortLabel} [E]
              </button>
            </div>
          )}

          {/* Subtle Control Hint on Desktop */}
          {phase === 'PLAYING' && !nearbyStation && (
            <div className="pointer-events-none hidden sm:flex absolute bottom-3 right-3 rounded-lg bg-slate-950/80 border border-slate-800 px-3 py-1.5 text-[11px] text-slate-400">
              WASD / Strzałki lub kliknij planszę · E — interakcja ze stanowiskiem
            </div>
          )}
        </div>

        {/* BRIEFING OVERLAY (rendered over full main viewport so mobile cards never clip) */}
        {phase === 'BRIEFING' && (
          <div className="absolute inset-0 z-20 flex items-start sm:items-center justify-center bg-slate-950/84 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto">
            <div className="my-auto w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-4 sm:p-6 shadow-2xl space-y-3.5 sm:space-y-4">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                    Interaktywna zmiana 2D · {blueprint.stations.length} stanowiska
                  </p>
                  <h3 className="font-display text-xl font-bold text-white leading-tight">
                    {displayTitle}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {displayEmployer} · {blueprint.subtitle}
                  </p>
                </div>

                {warningNotice && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-200">
                    {warningNotice}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                    <span className="text-slate-400 block">Stawka bazowa ({payUnitLabel})</span>
                    <span className="mt-1 block font-mono text-base font-bold tabular-nums text-white">
                      {formatPLN(basePayPln)}
                    </span>
                  </div>
                  <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/30 p-3">
                    <span className="text-emerald-300/80 block">Premia za tryb 2D</span>
                    <span className="mt-1 block font-mono text-base font-bold tabular-nums text-emerald-400">
                      do +25% · +2 Wiedzy
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Stanowiska do zaliczenia na planszy
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {blueprint.stations.map((st) => (
                      <div
                        key={st.id}
                        className="flex items-center gap-2.5 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs text-slate-200"
                      >
                        <span className="text-base">{st.emoji}</span>
                        <span className="truncate">{st.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playClick();
                      setPhase('PLAYING');
                    }}
                    className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-5 py-3 text-sm font-black text-slate-950 transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Rozpocznij zmianę 2D (do +25% premii)
                  </button>
                  <button
                    type="button"
                    onClick={() => finishShift(true)}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
                  >
                    <FastForward className="w-3.5 h-3.5 text-amber-400" />
                    Szybka zmiana (pomiń 2D · bez premii)
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* SHIFT SUMMARY OVERLAY (rendered over full main viewport so mobile cards never clip) */}
        {phase === 'SHIFT_SUMMARY' && finalResult && (
          <div className="absolute inset-0 z-20 flex items-start sm:items-center justify-center bg-slate-950/86 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto">
            <div className="my-auto w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-4 sm:p-6 shadow-2xl space-y-4 sm:space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                      {finalResult.quickSkipped ? 'Szybka zmiana rozliczona' : 'Zmiana 2D zakończona'}
                    </p>
                    <h3 className="font-display text-xl font-bold text-white mt-0.5">
                      {displayTitle}
                    </h3>
                    <p className="text-xs text-slate-400">{displayEmployer}</p>
                  </div>
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border font-mono text-xl font-black ${
                      finalResult.grade === 'S'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                        : finalResult.grade === 'A'
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                          : finalResult.grade === 'SKIP'
                            ? 'border-slate-700 bg-slate-800 text-slate-400 text-xs'
                            : 'border-sky-400 bg-sky-500/20 text-sky-300'
                    }`}
                  >
                    {finalResult.grade === 'SKIP' ? 'STD' : finalResult.grade}
                  </div>
                </div>

                {(() => {
                  const bonusPln = Math.round((basePayPln * finalResult.bonusPct) / 100);
                  const totalPln = Math.round((basePayPln + bonusPln) * 100) / 100;
                  return (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-2 text-xs font-mono tabular-nums">
                      <div className="flex justify-between text-slate-300">
                        <span className="font-sans">Podstawa ({payUnitLabel})</span>
                        <span>{formatPLN(basePayPln)}</span>
                      </div>
                      <div className="flex justify-between text-emerald-400">
                        <span className="font-sans">
                          Premia 2D ({finalResult.bonusPct > 0 ? `+${finalResult.bonusPct}%` : 'brak'})
                        </span>
                        <span>+{formatPLN(bonusPln)}</span>
                      </div>
                      <div className="flex justify-between border-t border-slate-800 pt-2 text-sm font-bold text-white">
                        <span className="font-sans">Łącznie naliczono</span>
                        <span className="text-emerald-400">+{formatPLN(totalPln)}</span>
                      </div>
                    </div>
                  );
                })()}

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                    <span className="block text-[10px] text-slate-400">Stanowiska</span>
                    <span className="font-mono font-bold text-white">
                      {finalResult.tasksCompleted}/{finalResult.totalTasks}
                    </span>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                    <span className="block text-[10px] text-slate-400">Bonus Wiedzy</span>
                    <span className="font-mono font-bold text-sky-300">
                      +{finalResult.knowledgeBonus} pkt
                    </span>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                    <span className="block text-[10px] text-slate-400">Mniejszy stres</span>
                    <span className="font-mono font-bold text-emerald-300">
                      -{finalResult.stressReliefPct}%
                    </span>
                  </div>
                </div>

                {postCompleteHint && (
                  <p className="text-xs text-slate-400 text-center leading-relaxed">
                    {postCompleteHint}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => onFinish(finalResult)}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-5 py-3 text-sm font-black text-slate-950 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Odbierz wynik i wróć do gry
                </button>
              </div>
            </div>
          )}
      </main>

      {/* Bottom Task Strip & Touch D-Pad Controls (Mobile Friendly) */}
      <footer className="shrink-0 border-t border-slate-800 bg-slate-900/95 px-3 sm:px-5 py-2.5">
        <div className="mx-auto max-w-[1060px] flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          {/* Task Waypoint Quick-Walk Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            {blueprint.stations.map((st) => {
              const isDone = completedIds.includes(st.id);
              return (
                <button
                  key={st.id}
                  type="button"
                  disabled={phase !== 'PLAYING' || isDone}
                  onClick={() => {
                    simRef.current.targetX = st.x;
                    simRef.current.targetY = st.y;
                    simRef.current.autoStationId = st.id;
                  }}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    isDone
                      ? 'border-emerald-500/35 bg-emerald-950/35 text-emerald-300 line-through opacity-80'
                      : 'border-slate-700 bg-slate-800/80 text-slate-100 hover:border-emerald-400 cursor-pointer'
                  }`}
                >
                  <span>{isDone ? '✓' : st.emoji}</span>
                  <span>{st.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Compact Touch D-Pad for Mobile / Tablet */}
          <div className="flex sm:hidden items-center gap-1.5 ml-auto">
            {(
              [
                { icon: ArrowLeft, dx: -1, dy: 0, label: 'Lewo' },
                { icon: ArrowUp, dx: 0, dy: -1, label: 'Góra' },
                { icon: ArrowDown, dx: 0, dy: 1, label: 'Dół' },
                { icon: ArrowRight, dx: 1, dy: 0, label: 'Prawo' },
              ] as const
            ).map(({ icon: Icon, dx, dy, label }) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                onPointerDown={() => {
                  dpadRef.current = { dx, dy };
                  simRef.current.targetX = null;
                  simRef.current.targetY = null;
                }}
                onPointerUp={() => {
                  dpadRef.current = { dx: 0, dy: 0 };
                }}
                onPointerLeave={() => {
                  dpadRef.current = { dx: 0, dy: 0 };
                }}
                onPointerCancel={() => {
                  dpadRef.current = { dx: 0, dy: 0 };
                }}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 active:bg-emerald-500 active:text-slate-950 text-slate-200 touch-none"
              >
                <Icon className="w-5 h-5" />
              </button>
            ))}
          </div>
        </div>
      </footer>

      {/* Active Station Micro-Task Modal */}
      {phase === 'STATION_TASK' && activeStation && (
        <Workplace2DStationTaskModal
          station={activeStation}
          accentColor={blueprint.accentColor}
          onComplete={handleStationComplete}
          onCancel={() => {
            setActiveStation(null);
            setPhase('PLAYING');
          }}
        />
      )}

      {/* Interactive Workplace WC Restroom Cabin Modal (Safe 0% Police Risk Substance Use) */}
      {openWcModal && hasWorkplaceWc && (() => {
        const subWc = activeSaveForWc ? getSubstancesState(activeSaveForWc) : null;
        const carriedCannabis = roundGrams(subWc?.backpack.cannabisGrams ?? 0);
        const carriedPowder = roundGrams(subWc?.backpack.whitePowderGrams ?? 0);
        const effCannabisDose = roundGrams(
          Math.min(Math.max(0.2, carriedCannabis), Math.max(0.2, wcCannabisDose))
        );
        const effPowderDose = roundGrams(
          Math.min(Math.max(0.2, carriedPowder), Math.max(0.2, wcPowderDose))
        );

        return (
          <div className="fixed inset-0 z-[170] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
            <div className="w-full max-w-lg rounded-2xl border border-sky-500/60 bg-slate-900 text-white shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/90 px-4 py-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">🚻</span>
                    <h3 className="font-display text-base font-bold text-white truncate">
                      Kabina Toalety WC · {displayEmployer}
                    </h3>
                  </div>
                  <p className="text-[11px] text-emerald-400 font-semibold mt-0.5">
                    🔒 Zamknięta kabina pracownicza · 100% prywatności · 0% ryzyka problemu z policją
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenWcModal(false)}
                  className="w-8 h-8 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 cursor-pointer shrink-0"
                  aria-label="Zamknij toaletę WC"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-3.5 max-h-[80vh] overflow-y-auto">
                {wcFeedback && (
                  <div
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                      wcFeedback.tone === 'err'
                        ? 'border-rose-500/50 bg-rose-950/60 text-rose-200'
                        : 'border-emerald-500/50 bg-emerald-950/60 text-emerald-200'
                    }`}
                  >
                    {wcFeedback.text}
                  </div>
                )}

                <div className="rounded-xl border border-sky-500/40 bg-sky-950/35 p-3 flex flex-wrap items-center justify-between gap-2.5">
                  <div>
                    <p className="text-xs font-bold text-sky-200">🚽 Toaleta WC i Umywalka</p>
                    <p className="text-[11px] text-slate-300">
                      Skorzystaj z toalety i umyj ręce (+4% Wypoczęcia, +3% Szczęścia, -4% Lęku).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleUseWorkplaceWcToilet}
                    className="min-h-[38px] rounded-xl bg-sky-600 hover:bg-sky-500 px-3.5 py-2 text-xs font-bold text-white shadow cursor-pointer shrink-0"
                  >
                    🚽 Skorzystaj z WC i umyj ręce
                  </button>
                </div>

                <div className="rounded-xl border border-emerald-500/40 bg-slate-950/75 p-3.5 space-y-3">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                      🛡️ Bezpieczne zażycie w kabinie WC (0% ryzyka policji)
                    </p>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      W zamkniętej toalecie WC możesz bezpiecznie zażyć susz konopny lub biały proszek bez żadnego problemu z policją.
                    </p>
                  </div>

                  {/* Cannabis */}
                  <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-200">
                        🌿 Susz konopny (w plecaku: {formatGramsPL(carriedCannabis)})
                      </span>
                      <span className="font-mono font-bold text-emerald-400">
                        Dawka: {formatGramsPL(carriedCannabis >= 0.2 ? effCannabisDose : 0)}
                      </span>
                    </div>
                    {carriedCannabis >= 0.2 ? (
                      <>
                        <div className="flex flex-wrap gap-1">
                          {[0.2, 0.5, 1, 1.5, 2, 3].map((p) => (
                            <button
                              key={p}
                              type="button"
                              disabled={carriedCannabis < p}
                              onClick={() => setWcCannabisDose(p)}
                              className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer disabled:opacity-35 ${
                                Math.abs(effCannabisDose - p) < 0.05
                                  ? 'border-emerald-400 bg-emerald-600 text-white'
                                  : 'border-slate-700 bg-slate-900 text-slate-300'
                              }`}
                            >
                              {formatGramsPL(p)}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setWcCannabisDose(carriedCannabis)}
                            className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                              Math.abs(effCannabisDose - carriedCannabis) < 0.05
                                ? 'border-emerald-400 bg-emerald-600 text-white'
                                : 'border-slate-700 bg-slate-900 text-slate-300'
                            }`}
                          >
                            Max ({formatGramsPL(carriedCannabis)})
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleUseWorkplaceWcSubstance('cannabis', effCannabisDose)}
                          className="w-full min-h-[38px] rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-2 text-xs font-bold text-white shadow cursor-pointer"
                        >
                          🌿 Zapal susz konopny w toalecie WC (−{formatGramsPL(effCannabisDose)} · 0% ryzyka policji)
                        </button>
                      </>
                    ) : (
                      <p className="text-[11px] text-slate-400">
                        Brak suszu konopnego w plecaku (min. 0,2 g).
                      </p>
                    )}
                  </div>

                  {/* White Powder */}
                  <div className="rounded-xl border border-sky-500/35 bg-sky-950/25 p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-sky-200">
                        ❄️ Biały proszek (w plecaku: {formatGramsPL(carriedPowder)})
                      </span>
                      <span className="font-mono font-bold text-sky-400">
                        Dawka: {formatGramsPL(carriedPowder >= 0.2 ? effPowderDose : 0)}
                      </span>
                    </div>
                    {carriedPowder >= 0.2 ? (
                      <>
                        <div className="flex flex-wrap gap-1">
                          {[0.2, 0.5, 1, 2, 3].map((p) => (
                            <button
                              key={p}
                              type="button"
                              disabled={carriedPowder < p}
                              onClick={() => setWcPowderDose(p)}
                              className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer disabled:opacity-35 ${
                                Math.abs(effPowderDose - p) < 0.05
                                  ? 'border-sky-400 bg-sky-600 text-white'
                                  : 'border-slate-700 bg-slate-900 text-slate-300'
                              }`}
                            >
                              {formatGramsPL(p)}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setWcPowderDose(carriedPowder)}
                            className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                              Math.abs(effPowderDose - carriedPowder) < 0.05
                                ? 'border-sky-400 bg-sky-600 text-white'
                                : 'border-slate-700 bg-slate-900 text-slate-300'
                            }`}
                          >
                            Max ({formatGramsPL(carriedPowder)})
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleUseWorkplaceWcSubstance('white_powder', effPowderDose)
                          }
                          className="w-full min-h-[38px] rounded-xl bg-sky-600 hover:bg-sky-500 px-3 py-2 text-xs font-bold text-white shadow cursor-pointer"
                        >
                          ❄️ Zażyj biały proszek w toalecie WC (−{formatGramsPL(effPowderDose)} · 0% ryzyka policji)
                        </button>
                      </>
                    ) : (
                      <p className="text-[11px] text-slate-400">
                        Brak białego proszku w plecaku (min. 0,2 g).
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
