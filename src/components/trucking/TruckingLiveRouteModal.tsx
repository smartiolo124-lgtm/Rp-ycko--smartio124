import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Bot,
  CheckCircle2,
  Clock,
  Coffee,
  Fuel,
  Gauge,
  Hand,
  MapPin,
  Pause,
  Play,
  ShieldAlert,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getAudioChannelGain } from '../../game/audioSettings';
import { formatGameTime, formatPLN } from '../../game/catalog';
import { advanceGameMinutes } from '../../game/engine';
import { getTruckSpecById } from '../../game/truckingCatalog';
import {
  calculateDeliveryBonusPreview,
  completeActiveOrderDelivery,
  formatMinutesHHMM,
  getTruckingState,
  simulateTachographRest,
  toggleActiveOrderDriving,
} from '../../game/truckingEngine';
import { CargoTypeId, TruckingSubTab } from '../../game/truckingTypes';
import { SaveGame } from '../../game/types';
import { drawTopDownCar, drawTopDownTruckRig } from '../liveSceneCanvas';

interface TruckingLiveRouteModalProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onNotify: (type: 'ok' | 'err', text: string) => void;
  onSwitchSubTab: (tab: TruckingSubTab) => void;
  onClose: () => void;
}

type ControlMode = 'manual' | 'autopilot';

interface RoadNpcVehicle {
  id: string;
  kind: 'car' | 'suv' | 'truck';
  lane: 'same' | 'oncoming';
  laneX: number; // -1 left, +1 right
  relDistM: number; // meters ahead of player (>0 ahead, <0 behind)
  speedKmh: number;
  paintHex: string;
}

const SIM_SPEED_OPTIONS = [
  { id: 10, label: '10×', title: 'Precyzyjna jazda (1 min gry / 6 s)' },
  { id: 60, label: '60×', title: 'Standard (1 min gry / s)' },
  { id: 180, label: '180×', title: 'Szybka trasa (3 min / s)' },
  { id: 360, label: '360×', title: 'Ekspres (6 min / s)' },
] as const;

const CRUISE_PRESETS = [50, 70, 85, 90] as const;

const NPC_CAR_COLORS = ['#94a3b8', '#475569', '#dc2626', '#0284c7', '#f59e0b', '#10b981', '#e2e8f0'];
const NPC_TRUCK_COLORS = ['#1d4ed8', '#dc2626', '#0f766e', '#334155', '#b45309', '#f8fafc'];

function getCargoTrailerVisual(cargoType: CargoTypeId): { trailerHex: string; cabHex: string } {
  switch (cargoType) {
    case 'refrigerated':
      return { trailerHex: '#f8fafc', cabHex: '#0284c7' };
    case 'fuel':
    case 'hazmat':
      return { trailerHex: '#cbd5e1', cabHex: '#dc2626' };
    case 'containers':
      return { trailerHex: '#0f766e', cabHex: '#1e293b' };
    case 'machinery':
      return { trailerHex: '#d97706', cabHex: '#334155' };
    case 'cars':
      return { trailerHex: '#475569', cabHex: '#1d4ed8' };
    case 'construction':
      return { trailerHex: '#94a3b8', cabHex: '#b45309' };
    case 'food':
    default:
      return { trailerHex: '#e2e8f0', cabHex: '#1e40af' };
  }
}

function playTruckHornAudio() {
  const sfx = getAudioChannelGain('sfx');
  if (sfx <= 0) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.002, 0.16 * sfx), now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    gain.connect(ctx.destination);

    [185, 233].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.44);
    });
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 600);
  } catch {
    // ignore audio blocks
  }
}

export const TruckingLiveRouteModal: React.FC<TruckingLiveRouteModalProps> = ({
  save,
  onUpdateSave,
  onNotify,
  onSwitchSubTab,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const saveRef = useRef(save);
  saveRef.current = save;
  const onUpdateSaveRef = useRef(onUpdateSave);
  onUpdateSaveRef.current = onUpdateSave;
  const onNotifyRef = useRef(onNotify);
  onNotifyRef.current = onNotify;

  const [controlMode, setControlMode] = useState<ControlMode>('manual');
  const controlModeRef = useRef<ControlMode>('manual');
  controlModeRef.current = controlMode;

  const [simSpeed, setSimSpeed] = useState<number>(60);
  const simSpeedRef = useRef<number>(60);
  simSpeedRef.current = simSpeed;

  const [cruiseControlOn, setCruiseControlOn] = useState<boolean>(true);
  const cruiseControlOnRef = useRef<boolean>(true);
  cruiseControlOnRef.current = cruiseControlOn;

  const [cruiseSpeedKmh, setCruiseSpeedKmh] = useState<number>(85);
  const cruiseSpeedRef = useRef<number>(85);
  cruiseSpeedRef.current = cruiseSpeedKmh;

  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const soundEnabledRef = useRef<boolean>(true);
  soundEnabledRef.current = soundEnabled;

  const [blinkerOverride, setBlinkerOverride] = useState<'left' | 'right' | 'hazard' | null>(null);
  const blinkerOverrideRef = useRef<'left' | 'right' | 'hazard' | null>(null);
  blinkerOverrideRef.current = blinkerOverride;

  const [hudToast, setHudToast] = useState<string | null>(null);
  const showHudToast = (msg: string) => {
    setHudToast(msg);
  };
  useEffect(() => {
    if (!hudToast) return;
    const id = window.setTimeout(() => setHudToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [hudToast]);

  const inputRef = useRef({
    left: false,
    right: false,
    up: false,
    down: false,
  });
  const [inputUi, setInputUi] = useState({ left: false, right: false, up: false, down: false });

  const [telemetry, setTelemetry] = useState({
    speedKmh: 0,
    gearLabel: 'N',
    rpm: 700,
    steerDeg: 0,
    laneStatus: 'Prawy pas',
    inRoadworks: false,
    speedLimitKmh: 85,
    autoOvertaking: false,
    accBraking: false,
    collisionFlash: false,
    pendingKmDisplay: 0,
  });

  const t = getTruckingState(save);
  const ord = t.activeOrder;
  const activeTruck = ord?.truckUid
    ? t.ownedTrucks.find((tr) => tr.uid === ord.truckUid) ?? null
    : null;
  const truckSpec = activeTruck ? getTruckSpecById(activeTruck.specId) : null;
  const isHighway = (ord?.distanceKm ?? 0) >= 220;
  const isSoloRigid = activeTruck ? Boolean(activeTruck.isSoloRigidTruck) : !(ord?.requiresCatCE ?? true);
  const hasTrailer = !isSoloRigid;
  const cargoVisual = getCargoTrailerVisual(ord?.cargoType ?? 'food');
  const cabPaintHex = truckSpec?.accentHex ?? cargoVisual.cabHex;
  const trailerHex = cargoVisual.trailerHex;
  const plateNumber = activeTruck?.plate ?? (t.activeEmployment ? 'PL SŁUŻBOWY' : 'PL CARGO');

  // Keyboard listener (WASD / Arrows / Space / P / Q / E / H)
  useEffect(() => {
    const mapDir = (e: KeyboardEvent): 'left' | 'right' | 'up' | 'down' | null => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') return 'left';
      if (k === 'arrowright' || k === 'd') return 'right';
      if (k === 'arrowup' || k === 'w') return 'up';
      if (k === 'arrowdown' || k === 's' || e.code === 'Space') return 'down';
      return null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const k = e.key.toLowerCase();
      if (k === 'p') {
        e.preventDefault();
        setControlMode((prev) => {
          const next = prev === 'autopilot' ? 'manual' : 'autopilot';
          showHudToast(next === 'autopilot' ? 'Włączono Autopilot (ACC + Asystent pasa)' : 'Przełączono na kierowanie ręczne');
          return next;
        });
        return;
      }
      if (k === 'q') {
        setBlinkerOverride((p) => (p === 'left' ? null : 'left'));
        return;
      }
      if (k === 'e') {
        setBlinkerOverride((p) => (p === 'right' ? null : 'right'));
        return;
      }
      if (k === 'x') {
        setBlinkerOverride((p) => (p === 'hazard' ? null : 'hazard'));
        return;
      }
      if (k === 'h') {
        if (soundEnabledRef.current) playTruckHornAudio();
        return;
      }

      const dir = mapDir(e);
      if (dir) {
        e.preventDefault();
        if ((dir === 'left' || dir === 'right') && controlModeRef.current === 'autopilot') {
          setControlMode('manual');
          showHudToast('Przejęto kierowanie ręczne');
        }
        if (!inputRef.current[dir]) {
          inputRef.current[dir] = true;
          setInputUi({ ...inputRef.current });
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const dir = mapDir(e);
      if (dir && inputRef.current[dir]) {
        inputRef.current[dir] = false;
        setInputUi({ ...inputRef.current });
      }
    };

    const onBlur = () => {
      inputRef.current = { left: false, right: false, up: false, down: false };
      setInputUi({ left: false, right: false, up: false, down: false });
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Main 60 FPS Live Truck Simulation & Canvas Render Loop
  useEffect(() => {
    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    let worldDistM = 0;
    let speedMs = 14; // start rolling smoothly (~50 km/h)
    let playerLaneX = 1.0; // +1 right lane, -1 left lane
    let wheelSteer = 0;
    let truckAngleRad = 0;
    let trailerAngleRad = 0;
    let pendingSimMinutes = 0;
    let speedWeightedSum = 0;
    let speedSampleSec = 0;
    let pendingExtraDmg = 0;
    let collisionFlashSec = 0;
    let collisionCooldownSec = 0;
    let nextNpcSpawnSec = 1.2;
    let uiSyncTimer = 0;
    let autoOvertakeState: 'idle' | 'overtaking' | 'returning' = 'idle';

    const npcs: RoadNpcVehicle[] = [
      {
        id: 'npc_init_1',
        kind: 'truck',
        lane: 'same',
        laneX: 1.0,
        relDistM: 76,
        speedKmh: 72,
        paintHex: '#0f766e',
      },
      {
        id: 'npc_init_2',
        kind: 'car',
        lane: isHighway ? 'same' : 'oncoming',
        laneX: -1.0,
        relDistM: isHighway ? 115 : 155,
        speedKmh: isHighway ? 118 : 78,
        paintHex: '#e2e8f0',
      },
    ];

    const clampVal = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

    const drawRoadScene = (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      distM: number,
      kmh: number,
      isBraking: boolean,
      blinkerDir: 'left' | 'right' | null,
      hazardBlink: boolean,
      nowMs: number,
      inRoadworks: boolean
    ) => {
      ctx.clearRect(0, 0, w, h);
      const pxPerM = 9.8;
      const mins = saveRef.current.currentTimeMinutes ?? 720;
      const hr = (((mins % 1440) + 1440) % 1440) / 60;
      const isNight = hr < 5.5 || hr >= 20.5;
      const isDusk = (hr >= 5.5 && hr < 7.5) || (hr >= 18.0 && hr < 20.5);

      const grassHex = isNight ? '#132717' : isDusk ? '#244626' : '#356830';
      ctx.fillStyle = grassHex;
      ctx.fillRect(0, 0, w, h);

      const roadW = isHighway
        ? Math.max(216, Math.min(310, w * 0.46))
        : Math.max(182, Math.min(266, w * 0.40));
      const roadLeft = w / 2 - roadW / 2;
      const laneOffsetPx = roadW * 0.25;

      // Fields / Countryside strips
      if (!isHighway) {
        const fieldCycle = 320 * pxPerM;
        const fOff = (distM * pxPerM) % fieldCycle;
        for (let fy = -fieldCycle + fOff; fy < h + fieldCycle; fy += 340) {
          const isRapeseed = Math.floor((distM * pxPerM - fy) / 340) % 2 === 0;
          ctx.fillStyle = isRapeseed
            ? isNight ? '#4c4311' : '#ca8a04'
            : isNight ? '#443719' : '#a16207';
          if (roadLeft > 75) ctx.fillRect(8, fy, roadLeft - 68, 210);
          if (w - (roadLeft + roadW) > 75) ctx.fillRect(roadLeft + roadW + 60, fy + 65, w - (roadLeft + roadW + 68), 205);
        }
      } else {
        // Opposite carriageway on far left for divided highway realism
        const oppW = Math.min(110, Math.max(54, roadLeft - 38));
        if (roadLeft > 84) {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(roadLeft - 32 - oppW, 0, oppW, h);
          ctx.fillStyle = '#334155';
          ctx.fillRect(roadLeft - 32, 0, 32, h); // median barrier strip
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(roadLeft - 6, 0, 3, h); // steel barrier
          ctx.fillRect(roadLeft - 32, 0, 3, h);
        }
      }

      // Emergency shoulder / gravel verge
      ctx.fillStyle = isHighway ? '#293548' : '#3d4a5c';
      ctx.fillRect(roadLeft - (isHighway ? 10 : 18), 0, roadW + (isHighway ? 42 : 36), h);

      // Main asphalt
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(roadLeft, 0, roadW, h);

      // Highway acoustic noise barriers on right edge
      if (isHighway) {
        const barOff = (distM * pxPerM) % 48;
        ctx.fillStyle = '#15803d';
        ctx.fillRect(roadLeft + roadW + 28, 0, 5, h);
        ctx.fillStyle = '#cbd5e1';
        for (let by = -48 + barOff; by < h + 48; by += 48) {
          ctx.fillRect(roadLeft + roadW + 27, by, 8, 5);
        }
      }

      // Road edge markings
      const edgeColor = inRoadworks ? 'rgba(250, 204, 21, 0.92)' : 'rgba(248, 250, 252, 0.85)';
      ctx.fillStyle = edgeColor;
      ctx.fillRect(roadLeft + 5, 0, 3, h);
      ctx.fillRect(roadLeft + roadW - 8, 0, 3, h);

      // Center lane divider (dashed, or yellow / double-solid in roadworks)
      const dashCycle = 48;
      const scrollPx = (distM * pxPerM) % dashCycle;
      if (!isHighway && inRoadworks) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.92)';
        ctx.fillRect(w / 2 - 4, 0, 2.5, h);
        ctx.fillRect(w / 2 + 1.5, 0, 2.5, h);
      } else {
        ctx.strokeStyle = inRoadworks ? 'rgba(250, 204, 21, 0.95)' : 'rgba(248, 250, 252, 0.88)';
        ctx.lineWidth = 3;
        ctx.setLineDash([24, 24]);
        ctx.lineDashOffset = -scrollPx;
        ctx.beginPath();
        ctx.moveTo(w / 2, -48);
        ctx.lineTo(w / 2, h + 48);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Hectometer posts (U-1a)
      const hectoSpacingPx = 100 * pxPerM;
      const hectoOff = (distM * pxPerM) % hectoSpacingPx;
      const curOrderKm = saveRef.current.trucking?.activeOrder?.distanceCompletedKm ?? 0;
      for (let hy = -hectoSpacingPx + hectoOff; hy < h + hectoSpacingPx; hy += hectoSpacingPx) {
        const kmNum = Math.max(0, curOrderKm + (h * 0.64 - hy) / (pxPerM * 1000));
        const postX = roadLeft + roadW + (isHighway ? 16 : 9);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(postX, hy - 8, 7, 16);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(postX, hy - 8, 7, 5);
        ctx.fillStyle = isNight ? '#cbd5e1' : '#0f172a';
        ctx.font = 'bold 7.5px monospace';
        ctx.fillText(kmNum.toFixed(1), postX + 10, hy + 3);
      }

      // Trees, signs & roadworks cones
      const propSpacing = 150;
      const propOffset = (distM * pxPerM) % propSpacing;
      for (let py = -propSpacing + propOffset; py < h + propSpacing; py += propSpacing) {
        const idx = Math.floor((distM * pxPerM - py) / propSpacing);
        const leftTreeX = roadLeft - 48;
        const rightTreeX = roadLeft + roadW + 52;

        if (!isHighway) {
          if (leftTreeX > 12) {
            ctx.fillStyle = isNight ? '#14532d' : '#15803d';
            ctx.beginPath();
            ctx.arc(leftTreeX, py + (idx % 2) * 14, 18, 0, Math.PI * 2);
            ctx.fill();
          }
          if (rightTreeX < w - 12) {
            ctx.fillStyle = isNight ? '#166534' : '#16a34a';
            ctx.beginPath();
            ctx.arc(rightTreeX, py + 24, 17, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (inRoadworks) {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.arc(w / 2 - 4, py + 12, 4.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(w / 2 - 4, py + 12, 2, 0, Math.PI * 2);
          ctx.fill();
        }

        if (idx % 4 === 0 && roadLeft + roadW + 38 < w) {
          const sx = roadLeft + roadW + 14;
          ctx.fillStyle = isHighway ? '#1d4ed8' : '#15803d';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.4;
          ctx.fillRect(sx, py, 28, 15);
          ctx.strokeRect(sx, py, 28, 15);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 8.5px sans-serif';
          ctx.fillText(isHighway ? 'A2' : 'DK7', sx + (isHighway ? 7 : 4), py + 11);
        }

        if (idx % 4 === 2 && roadLeft + roadW + 38 < w) {
          const sx = roadLeft + roadW + 18;
          const limit = inRoadworks ? 70 : isHighway ? 90 : 80;
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(sx + 9, py + 8, 9.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 8px monospace';
          ctx.fillText(String(limit), sx + 4, py + 11);
        }

        if (isNight || isHighway) {
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.arc(roadLeft + roadW + 6, py + 64, 4, 0, Math.PI * 2);
          ctx.fill();
          if (isNight) {
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(roadLeft + roadW + 6, py + 64, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      const playerScreenY = h * 0.64;
      const playerScreenX = w / 2 + playerLaneX * laneOffsetPx;

      // Draw NPC vehicles
      for (const npc of npcs) {
        if (npc.relDistM < -65 || npc.relDistM > 210) continue;
        const ny = playerScreenY - npc.relDistM * pxPerM;
        const nx = w / 2 + npc.laneX * laneOffsetPx;
        const angle = npc.lane === 'same' ? -Math.PI / 2 : Math.PI / 2;
        if (npc.kind === 'truck') {
          drawTopDownTruckRig(ctx, {
            x: nx,
            y: ny,
            angle,
            scale: 1.08,
            paintHex: npc.paintHex,
            isSoloRigid: false,
            hasTrailer: true,
            trailerAngle: angle,
            trailerHex: '#e2e8f0',
            headlightsOn: true,
            drlOn: true,
            braking: npc.speedKmh < 65,
          });
        } else {
          drawTopDownCar(ctx, {
            x: nx,
            y: ny,
            length: npc.kind === 'suv' ? 48 : 44,
            width: npc.kind === 'suv' ? 22 : 20,
            angle,
            paintHex: npc.paintHex,
            carClass: npc.kind === 'suv' ? 'suv' : 'sedan',
            headlightsOn: true,
            drlOn: true,
            braking: false,
          });
        }
      }

      // Draw Autopilot / ACC radar beam ahead when active
      if (controlModeRef.current === 'autopilot') {
        const ahead = npcs
          .filter((n) => n.lane === 'same' && Math.abs(n.laneX - playerLaneX) < 0.7 && n.relDistM > 0)
          .sort((a, b) => a.relDistM - b.relDistM)[0];
        if (ahead) {
          const targetY = playerScreenY - ahead.relDistM * pxPerM + 25;
          const startY = playerScreenY - 30;
          if (targetY < startY) {
            ctx.save();
            ctx.strokeStyle = isBraking ? 'rgba(245, 158, 11, 0.6)' : 'rgba(56, 189, 248, 0.45)';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 6]);
            ctx.beginPath();
            ctx.moveTo(playerScreenX, startY);
            ctx.lineTo(w / 2 + ahead.laneX * laneOffsetPx, targetY);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // Night/dusk headlight glow cones from truck cab
      if ((isNight || isDusk) && kmh >= 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const cabFwdX = playerScreenX + Math.sin(truckAngleRad) * 26;
        const cabFwdY = playerScreenY - Math.cos(truckAngleRad) * 26;
        const beamLen = isNight ? 210 : 120;
        const grad = ctx.createLinearGradient(cabFwdX, cabFwdY, cabFwdX + Math.sin(truckAngleRad) * beamLen, cabFwdY - Math.cos(truckAngleRad) * beamLen);
        grad.addColorStop(0, isNight ? 'rgba(254, 249, 195, 0.34)' : 'rgba(254, 249, 195, 0.16)');
        grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(cabFwdX - 14, cabFwdY);
        ctx.lineTo(cabFwdX + 14, cabFwdY);
        ctx.lineTo(cabFwdX + Math.sin(truckAngleRad) * beamLen + 62, cabFwdY - Math.cos(truckAngleRad) * beamLen);
        ctx.lineTo(cabFwdX + Math.sin(truckAngleRad) * beamLen - 62, cabFwdY - Math.cos(truckAngleRad) * beamLen);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Blinker pulse
      const blinkerOn = Math.floor(nowMs / 360) % 2 === 0;

      // Draw Player's Heavy Truck (Solo Cat. C or Articulated Tractor + Semi-Trailer Cat. C+E)
      // Canvas orientation: -Math.PI/2 points UP along the road!
      const baseUpAngle = -Math.PI / 2;
      drawTopDownTruckRig(ctx, {
        x: playerScreenX,
        y: playerScreenY,
        angle: baseUpAngle + truckAngleRad,
        scale: 1.24,
        paintHex: cabPaintHex,
        isSoloRigid,
        hasTrailer,
        trailerAngle: baseUpAngle + trailerAngleRad,
        trailerHex,
        headlightsOn: true,
        drlOn: true,
        braking: isBraking,
        steerInput: wheelSteer,
        highlight: controlModeRef.current === 'autopilot' || collisionFlashSec > 0,
        highlightColor:
          collisionFlashSec > 0
            ? 'rgba(239, 68, 68, 0.92)'
            : 'rgba(56, 189, 248, 0.72)',
        plateNumber,
        blinkerDir,
        blinkerOn,
        hazardBlink,
        bodyTypeLabel: activeTruck?.bodyTypeLabel ?? ord?.trailerLabel,
      });
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const curSave = saveRef.current;
      const curT = getTruckingState(curSave);
      const curOrd = curT.activeOrder;
      const arrivedNow = !curOrd || curOrd.distanceCompletedKm >= curOrd.distanceKm;
      const blocked = Boolean(curT.pendingInspection) || !curOrd?.isDrivingNow || arrivedNow;

      if (collisionFlashSec > 0) collisionFlashSec = Math.max(0, collisionFlashSec - dt);
      if (collisionCooldownSec > 0) collisionCooldownSec = Math.max(0, collisionCooldownSec - dt);

      const zonePhase = ((worldDistM % 950) + 950) % 950;
      const inRoadworks = zonePhase >= 560 && zonePhase <= 700;
      const activeLimitKmh = inRoadworks ? 70 : isHighway ? 90 : 80;

      const keys = inputRef.current;
      const isAutopilot = controlModeRef.current === 'autopilot';

      let targetLaneX = playerLaneX;
      let autoBlinker: 'left' | 'right' | null = null;
      let desiredKmh = 0;
      let accBraking = false;

      if (!blocked) {
        if (isAutopilot) {
          // Autopilot: cruise at min(cruiseSpeed, activeLimit), ACC + Smart Overtaking
          desiredKmh = Math.min(cruiseSpeedRef.current, activeLimitKmh);

          const aheadRight = npcs
            .filter((n) => n.lane === 'same' && n.laneX > 0.1 && n.relDistM > 0 && n.relDistM < 92)
            .sort((a, b) => a.relDistM - b.relDistM)[0];

          const leftClear = isHighway
            ? !npcs.some((n) => n.laneX < 0.2 && n.relDistM > -36 && n.relDistM < 62)
            : !npcs.some((n) => n.laneX < 0.2 && n.relDistM > -25 && n.relDistM < 185);

          const rightClear = !npcs.some((n) => n.laneX > 0.1 && n.relDistM > -34 && n.relDistM < 32);

          if (autoOvertakeState === 'idle') {
            targetLaneX = 1.0;
            if (aheadRight && aheadRight.relDistM < 68) {
              if (leftClear && !inRoadworks && aheadRight.speedKmh < desiredKmh - 4) {
                autoOvertakeState = 'overtaking';
                autoBlinker = 'left';
                targetLaneX = -1.0;
              } else {
                // ACC match speed safely
                desiredKmh = Math.min(desiredKmh, Math.max(25, aheadRight.speedKmh - 4));
                if (aheadRight.relDistM < 34) accBraking = true;
              }
            }
          } else if (autoOvertakeState === 'overtaking') {
            targetLaneX = -1.0;
            if (playerLaneX > -0.65) autoBlinker = 'left';
            const stillPassing = npcs.some(
              (n) => n.lane === 'same' && n.laneX > 0.1 && n.relDistM > -32 && n.relDistM < 30
            );
            if (!stillPassing && rightClear && playerLaneX < -0.5) {
              autoOvertakeState = 'returning';
              autoBlinker = 'right';
            }
            if (!isHighway && !leftClear) {
              // Abort overtake safely if oncoming appears
              autoOvertakeState = 'returning';
              desiredKmh = Math.min(desiredKmh, 55);
              accBraking = true;
            }
          } else if (autoOvertakeState === 'returning') {
            targetLaneX = 1.0;
            autoBlinker = 'right';
            if (playerLaneX > 0.72) {
              autoOvertakeState = 'idle';
            }
          }

          // Smooth Autopilot Steering
          const laneDiff = targetLaneX - playerLaneX;
          const autoSteerTarget = clampVal(laneDiff * 1.9, -0.75, 0.75);
          wheelSteer += (autoSteerTarget - wheelSteer) * Math.min(1, dt * 8);
        } else {
          // Manual Control
          autoOvertakeState = 'idle';
          const rawSteer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
          wheelSteer += (rawSteer - wheelSteer) * Math.min(1, dt * 9.5);

          if (keys.down) {
            desiredKmh = 0;
          } else if (keys.up) {
            desiredKmh = 90; // EU truck speed limiter
          } else if (cruiseControlOnRef.current) {
            desiredKmh = cruiseSpeedRef.current;
          } else {
            // Coast down gradually when no pedal & no cruise
            desiredKmh = Math.max(0, speedMs * 3.6 - 7 * dt);
          }
        }
      } else {
        wheelSteer += (0 - wheelSteer) * Math.min(1, dt * 8);
        desiredKmh = 0;
      }

      // Truck acceleration & braking physics (heavy truck inertia)
      const targetMs = desiredKmh / 3.6;
      const isBraking = blocked || keys.down || accBraking || targetMs < speedMs - 1.4;
      if (targetMs > speedMs) {
        const accelRate = isAutopilot || keys.up ? 2.8 : 2.1; // realistic heavy truck accel
        speedMs = Math.min(targetMs, speedMs + accelRate * dt);
      } else if (targetMs < speedMs) {
        const decelRate = blocked || keys.down ? 8.2 : accBraking ? 6.4 : 2.9;
        speedMs = Math.max(targetMs, speedMs - decelRate * dt);
      }

      const speedKmh = speedMs * 3.6;

      // Articulated Steering & Lateral Motion
      if (speedKmh > 0.8) {
        const turnFactor = Math.min(1.1, speedKmh / 38);
        if (Math.abs(wheelSteer) > 0.02) {
          truckAngleRad = clampVal(
            truckAngleRad + wheelSteer * 1.15 * turnFactor * dt,
            -0.44,
            0.44
          );
        } else {
          truckAngleRad += (0 - truckAngleRad) * Math.min(1, dt * 3.6);
        }

        const latDelta =
          (Math.sin(truckAngleRad) * speedMs * 0.25 + wheelSteer * 0.85 * turnFactor) * dt;
        playerLaneX = clampVal(playerLaneX + latDelta, -1.36, 1.36);

        // Articulated fifth-wheel semi-trailer follow angle
        const hitchFollowRate = Math.min(1, dt * Math.max(1.8, speedMs / 5.2));
        trailerAngleRad += (truckAngleRad - trailerAngleRad) * hitchFollowRate;
      } else {
        truckAngleRad += (0 - truckAngleRad) * Math.min(1, dt * 3);
        trailerAngleRad += (truckAngleRad - trailerAngleRad) * Math.min(1, dt * 3);
      }

      // Visual road scroll
      worldDistM += speedMs * dt;

      // Shoulder excursion warning (manual driving)
      if (!blocked && Math.abs(playerLaneX) > 1.24 && speedKmh > 25) {
        speedMs = Math.max(12 / 3.6, speedMs - 2.6 * dt);
        if (collisionCooldownSec <= 0) {
          collisionCooldownSec = 1.6;
          collisionFlashSec = 0.45;
          pendingExtraDmg += curOrd && !curOrd.cargoSecured ? 0.5 : 0.15;
          showHudToast('Uwaga! Zjechałeś na pobocze — wyprostuj tor jazdy!');
        }
      }

      // Update & spawn NPC vehicles
      nextNpcSpawnSec -= dt;
      if (nextNpcSpawnSec <= 0 && npcs.length < 5) {
        nextNpcSpawnSec = 1.6 + Math.random() * 1.8;
        const spawnSame = isHighway ? Math.random() < 0.85 : Math.random() < 0.55;
        const kindRoll = Math.random();
        const kind: RoadNpcVehicle['kind'] =
          kindRoll < 0.4 ? 'truck' : kindRoll < 0.7 ? 'suv' : 'car';
        if (spawnSame) {
          const laneX = isHighway && Math.random() < 0.3 ? -1.0 : 1.0;
          npcs.push({
            id: `npc_${Math.round(now)}_${Math.random().toString(36).slice(2, 5)}`,
            kind,
            lane: 'same',
            laneX,
            relDistM: laneX < 0 ? 155 : 175,
            speedKmh: kind === 'truck' ? 70 + Math.random() * 10 : laneX < 0 ? 112 : 82,
            paintHex:
              kind === 'truck'
                ? NPC_TRUCK_COLORS[Math.floor(Math.random() * NPC_TRUCK_COLORS.length)]
                : NPC_CAR_COLORS[Math.floor(Math.random() * NPC_CAR_COLORS.length)],
          });
        } else {
          npcs.push({
            id: `npc_${Math.round(now)}_${Math.random().toString(36).slice(2, 5)}`,
            kind,
            lane: 'oncoming',
            laneX: -1.0,
            relDistM: 195,
            speedKmh: kind === 'truck' ? 76 : 86,
            paintHex:
              kind === 'truck'
                ? NPC_TRUCK_COLORS[Math.floor(Math.random() * NPC_TRUCK_COLORS.length)]
                : NPC_CAR_COLORS[Math.floor(Math.random() * NPC_CAR_COLORS.length)],
          });
        }
      }

      for (let i = npcs.length - 1; i >= 0; i--) {
        const npc = npcs[i];
        const npcMs = npc.speedKmh / 3.6;
        if (npc.lane === 'same') {
          npc.relDistM += (npcMs - speedMs) * dt;
        } else {
          npc.relDistM -= (npcMs + speedMs) * dt;
        }

        // Collision check against player's truck
        const lateralGap = Math.abs(npc.laneX - playerLaneX);
        const longitudinalHit = npc.relDistM > -9.5 && npc.relDistM < 8.5;
        if (!blocked && lateralGap < 0.56 && longitudinalHit && collisionCooldownSec <= 0) {
          collisionCooldownSec = 2.0;
          collisionFlashSec = 0.65;
          speedMs = Math.max(8, speedMs * 0.48);
          pendingExtraDmg += curOrd && !curOrd.cargoSecured ? 1.6 : 0.7;
          if (soundEnabledRef.current) playTruckHornAudio();
          showHudToast('Kolizja drogowa! Uszkodzono część ładunku — zachowaj bezpieczny odstęp!');
          if (npc.lane === 'same') npc.relDistM += 14;
          else npcs.splice(i, 1);
          continue;
        }

        if (npc.relDistM < -85 || npc.relDistM > 240) {
          npcs.splice(i, 1);
        }
      }

      // Accumulate Simulation Time & Sync to Game Engine
      if (!blocked) {
        const addedSimMinutes = (dt * simSpeedRef.current) / 60;
        pendingSimMinutes += addedSimMinutes;
        speedWeightedSum += speedKmh * dt;
        speedSampleSec += dt;

        if (pendingSimMinutes >= 1) {
          const wholeMins = Math.floor(pendingSimMinutes);
          pendingSimMinutes -= wholeMins;
          const avgKmh = speedSampleSec > 0 ? speedWeightedSum / speedSampleSec : speedKmh;
          speedWeightedSum = 0;
          speedSampleSec = 0;
          const dmgToSend = pendingExtraDmg;
          pendingExtraDmg = 0;

          const updated = advanceGameMinutes(saveRef.current, wholeMins, {
            truckingSpeedOverrideKmh: avgKmh,
            truckingExtraCargoDamagePct: dmgToSend,
          });
          saveRef.current = updated;
          onUpdateSaveRef.current(updated);

          const nextT = getTruckingState(updated);
          if (nextT.pendingInspection) {
            onNotifyRef.current('err', 'Uwaga! Zostałeś zatrzymany do kontroli drogowej ITD / Policji na trasie!');
          } else if (nextT.activeOrder && nextT.activeOrder.distanceCompletedKm >= nextT.activeOrder.distanceKm) {
            onNotifyRef.current('ok', 'Dotarłeś na miejsce rozładunku! Możesz odebrać wypłatę.');
          }
        }
      }

      // Blinker resolution (manual override OR Autopilot turn signal)
      const ov = blinkerOverrideRef.current;
      const hazardBlink = ov === 'hazard';
      const blinkerDir: 'left' | 'right' | null =
        ov === 'left' || ov === 'right' ? ov : isAutopilot ? autoBlinker : null;

      // Render Canvas
      const canvas = canvasRef.current;
      const viewport = viewportRef.current;
      if (canvas && viewport) {
        const cw = viewport.clientWidth || window.innerWidth;
        const ch = viewport.clientHeight || 420;
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw;
          canvas.height = ch;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          drawRoadScene(ctx, cw, ch, worldDistM, speedKmh, isBraking, blinkerDir, hazardBlink, now, inRoadworks);
        }
      }

      // Throttled UI Telemetry update
      uiSyncTimer += dt;
      if (uiSyncTimer >= 0.08) {
        uiSyncTimer = 0;
        const gearIdx = Math.max(1, Math.min(12, Math.ceil((speedKmh / 90) * 12)));
        const rpm = speedKmh < 1 ? 680 : Math.round(1050 + ((speedKmh % 11) / 11) * 750);
        const avgKmhNow = speedSampleSec > 0 ? speedWeightedSum / speedSampleSec : speedKmh;
        const pendingKmDisplay = (avgKmhNow / 60) * pendingSimMinutes;

        setTelemetry({
          speedKmh: Math.round(speedKmh),
          gearLabel: speedKmh < 1 ? 'N' : `D${gearIdx}`,
          rpm,
          steerDeg: Math.round(wheelSteer * 35),
          laneStatus:
            Math.abs(playerLaneX) > 1.18
              ? 'Pobocze!'
              : playerLaneX < -0.25
                ? isHighway
                  ? 'Lewy pas (wyprzedzanie)'
                  : 'Pas przeciwny'
                : 'Prawy pas',
          inRoadworks,
          speedLimitKmh: activeLimitKmh,
          autoOvertaking: isAutopilot && autoOvertakeState !== 'idle',
          accBraking,
          collisionFlash: collisionFlashSec > 0,
          pendingKmDisplay,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
    };
  }, [isHighway, isSoloRigid, hasTrailer, cabPaintHex, trailerHex, plateNumber]);

  const bonusPreview = useMemo(() => {
    if (!ord) return null;
    return calculateDeliveryBonusPreview(save, ord);
  }, [save, ord]);

  if (!ord) {
    return null;
  }

  const arrived = ord.distanceCompletedKm >= ord.distanceKm;
  const displayDoneKm = Math.min(ord.distanceKm, ord.distanceCompletedKm + (arrived ? 0 : telemetry.pendingKmDisplay));
  const progressPct = Math.min(100, Math.round((displayDoneKm / ord.distanceKm) * 100));
  const timeLeftMin = ord.deadlineHours * 60 - ord.elapsedMinutes;
  const isLate = timeLeftMin < 0;
  const tachoWarn = t.tachograph.continuousDrivingMin >= 240;

  const setHoldKey = (dir: 'left' | 'right' | 'up' | 'down', pressed: boolean) => {
    if (pressed && (dir === 'left' || dir === 'right') && controlMode === 'autopilot') {
      setControlMode('manual');
      showHudToast('Przejęto kierowanie ręczne');
    }
    inputRef.current[dir] = pressed;
    setInputUi({ ...inputRef.current });
  };

  const handleTogglePauseDriving = () => {
    const res = toggleActiveOrderDriving(save);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
  };

  const handleTake45MinRest = () => {
    const restRes = simulateTachographRest(save, 45, 'Przerwa 45 min na MOP');
    let nextState = restRes.nextState;
    const resumeRes = toggleActiveOrderDriving(nextState);
    if (resumeRes.ok) {
      nextState = resumeRes.nextState;
    }
    onUpdateSave(nextState);
    showHudToast('Odebrano przerwę 45 min na MOP — tachograf wyzerowany!');
  };

  const handleCompleteDelivery = () => {
    const res = completeActiveOrderDelivery(save);
    onUpdateSave(res.nextState);
    onNotify(res.ok ? 'ok' : 'err', res.message);
    if (res.ok) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white select-none overflow-hidden">
      {/* 1. COMPACT TOP TELEMETRY & MODE HEADER */}
      <header className="shrink-0 z-30 border-b border-white/10 bg-[#0d121b]/95 px-3 py-2 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Route + Mode Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-white/15 bg-[#070a10] p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setControlMode('manual');
                  showHudToast('Tryb kierowania ręcznego (A/D lub Strzałki)');
                }}
                className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-md px-3 transition cursor-pointer whitespace-nowrap ${
                  controlMode === 'manual'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Hand className="w-3.5 h-3.5 shrink-0" />
                <span>Kierowanie</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setControlMode('autopilot');
                  showHudToast('Włączono Autopilot (ACC + Asystent pasa)');
                }}
                className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-md px-3 transition cursor-pointer whitespace-nowrap ${
                  controlMode === 'autopilot'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Bot className="w-3.5 h-3.5 shrink-0" />
                <span>Autopilot</span>
              </button>
            </div>

            {/* Sim Time Speed Multiplier */}
            <div className="inline-flex items-center rounded-lg border border-white/15 bg-[#070a10] p-0.5 text-[11px] font-bold">
              <Clock className="w-3.5 h-3.5 text-slate-400 mx-1.5 shrink-0" />
              {SIM_SPEED_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.title}
                  onClick={() => setSimSpeed(opt.id)}
                  className={`min-h-[30px] rounded-md px-2 font-mono transition cursor-pointer whitespace-nowrap ${
                    simSpeed === opt.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              title={soundEnabled ? 'Wycisz dźwięk' : 'Włącz dźwięk'}
              className="min-h-[34px] inline-flex items-center justify-center rounded-lg border border-white/15 bg-[#131924] px-2.5 text-slate-300 hover:text-white cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>

          {/* Live Route Metrics */}
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-300">
            <span>
              Prędkość: <strong className="text-white">{telemetry.speedKmh} km/h</strong> / {telemetry.speedLimitKmh}
            </span>
            <span aria-hidden="true">·</span>
            <span className={tachoWarn ? 'text-amber-300 font-bold' : ''}>
              Tacho: {formatMinutesHHMM(t.tachograph.continuousDrivingMin)} / 04h 30m
            </span>
            <span aria-hidden="true">·</span>
            <span className={isLate ? 'text-rose-400 font-bold' : 'text-emerald-300 font-bold'}>
              {isLate ? `Spóźnienie ${formatMinutesHHMM(Math.abs(timeLeftMin))}` : `Zapas: ${formatMinutesHHMM(timeLeftMin)}`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Fuel className="w-3.5 h-3.5 text-sky-400" />
              {activeTruck
                ? `${Math.round(activeTruck.fuelLiters)}/${activeTruck.fuelTankLiters} L`
                : `${ord.fuelUsedLiters.toFixed(1)} L`}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatGameTime(save.currentTimeMinutes)}</span>
          </div>

          {/* Close / Pause Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {!arrived && !t.pendingInspection && (
              <button
                type="button"
                onClick={handleTogglePauseDriving}
                className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap ${
                  ord.isDrivingNow
                    ? 'border-amber-400/50 bg-amber-600/20 text-amber-200 hover:bg-amber-600/35'
                    : 'border-emerald-400/50 bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {ord.isDrivingNow ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{ord.isDrivingNow ? 'Pauza' : 'Wznów jazdę'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              <span>Zwiń widok</span>
            </button>
          </div>
        </div>

        {/* Route Progress Bar */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="font-semibold text-slate-100 truncate">
            {ord.originCity} → {ord.destinationCity} · {ord.truckName} · {ord.cargoLabel} ({ord.weightTons} t)
          </span>
          <div className="flex-1 min-w-[100px] h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${arrived ? 'bg-emerald-500' : 'bg-sky-500'}`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="font-mono font-bold tabular-nums text-sky-300 shrink-0">
            {displayDoneKm.toFixed(1)} / {ord.distanceKm} km ({progressPct}%)
          </span>
        </div>
      </header>

      {/* 2. LIVE TRUCK DRIVING CANVAS VIEWPORT */}
      <div ref={viewportRef} className="relative flex-1 min-h-0 w-full overflow-hidden bg-slate-950">
        <canvas ref={canvasRef} className="block w-full h-full pointer-events-none" />

        {/* Top-Center Live Dashboard Instrument Readout */}
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-4 rounded-xl border border-white/15 bg-slate-950/85 backdrop-blur-md px-4 py-2 font-mono tabular-nums shadow-lg">
          <div className="text-center">
            <div className="text-2xl font-black leading-none text-white">{telemetry.speedKmh}</div>
            <div className="text-[10px] text-slate-400">km/h</div>
          </div>
          <div className="h-7 w-px bg-white/15" />
          <div className="text-center">
            <div className="text-base font-extrabold text-sky-300">{telemetry.gearLabel}</div>
            <div className="text-[10px] text-slate-400">{telemetry.rpm} obr.</div>
          </div>
          <div className="h-7 w-px bg-white/15" />
          <div className="text-xs">
            <div className="font-bold text-slate-100">
              {controlMode === 'autopilot'
                ? telemetry.autoOvertaking
                  ? 'Autopilot: Wyprzedzanie'
                  : telemetry.accBraking
                    ? 'Autopilot: Hamowanie ACC'
                    : 'Autopilot aktywny'
                : telemetry.laneStatus}
            </div>
            <div className="text-[10px] text-slate-400">
              {telemetry.inRoadworks ? 'Roboty drogowe (limit 70 km/h)' : isHighway ? 'Autostrada (2 pasy w tym samym kier.)' : 'Droga krajowa DK'}
            </div>
          </div>
        </div>

        {/* Live Toast / Status Alert */}
        {hudToast && (
          <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-25 rounded-lg border border-sky-400/50 bg-slate-900/95 px-4 py-2 text-xs font-bold text-sky-100 shadow-lg">
            {hudToast}
          </div>
        )}

        {/* Tachograph 4.5h Warning + Quick 45m Rest Button */}
        {tachoWarn && !arrived && !t.pendingInspection && (
          <div className="absolute top-3 right-3 z-25 max-w-xs rounded-xl border border-amber-400/70 bg-amber-950/90 p-3 text-xs space-y-2 shadow-lg">
            <div className="flex items-center gap-1.5 font-bold text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Zbliża się limit 04h 30m jazdy ciągłej!</span>
            </div>
            <button
              type="button"
              onClick={handleTake45MinRest}
              className="w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
            >
              <Coffee className="w-3.5 h-3.5" />
              Zjedź na MOP (Pauza 45 min)
            </button>
          </div>
        )}

        {/* ITD Inspection Overlay inside Live Scene */}
        {t.pendingInspection && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4">
            <div className="max-w-md w-full rounded-xl border border-rose-500 bg-slate-900 p-6 space-y-4 text-center shadow-2xl">
              <ShieldAlert className="w-10 h-10 text-rose-400 mx-auto" />
              <h3 className="text-lg font-bold text-white">
                Kontrola drogowa ({t.pendingInspection.agency})
              </h3>
              <p className="text-xs text-slate-300">
                Lokalizacja: {t.pendingInspection.location}. Zatrzymano ciężarówkę do kontroli dokumentów, tachografu i ładunku.
              </p>
              <div className="flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSwitchSubTab('itd');
                  }}
                  className="min-h-[44px] rounded-lg bg-rose-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                >
                  Otwórz protokół kontroli ITD
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Arrival / Unloading Ready Overlay inside Live Scene */}
        {arrived && !t.pendingInspection && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-4">
            <div className="max-w-lg w-full rounded-xl border border-emerald-500/80 bg-slate-900 p-6 space-y-4 text-center shadow-2xl">
              <CheckCircle2 className="w-11 h-11 text-emerald-400 mx-auto" />
              <div className="space-y-1">
                <h3 className="text-xl font-bold text-white">
                  Dotarłeś do celu: {ord.destinationCity}!
                </h3>
                <p className="text-xs text-slate-300">
                  Zestaw podjechał pod rampę rozładunkową klienta {ord.clientCompany}.
                </p>
              </div>
              {bonusPreview && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 p-3.5 text-xs font-mono tabular-nums space-y-1">
                  <div className="flex items-center justify-center gap-1.5 font-sans font-bold text-emerald-300">
                    <Award className="w-4 h-4" />
                    {bonusPreview.onTime
                      ? bonusPreview.isExpress
                        ? 'Dostawa EKSPRESOWA na czas!'
                        : 'Dostawa terminowa!'
                      : 'Przekroczono termin dostawy'}
                  </div>
                  <div className="text-slate-200">
                    Premie i bonusy: <strong className="text-emerald-300">+{formatPLN(bonusPreview.totalBonus)}</strong> · Szkody: {ord.cargoDamagePct.toFixed(1)}%
                  </div>
                  <div className="text-base font-black text-emerald-300">
                    Wypłata netto: {formatPLN(bonusPreview.netPayout)}
                  </div>
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={handleCompleteDelivery}
                  className="min-h-[46px] rounded-lg bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  Potwierdź rozładunek i odbierz wypłatę
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[46px] rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  Wróć do zlecenia
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. BOTTOM DRIVING CONTROLS & AUTOPILOT DOCK */}
      <footer className="shrink-0 z-30 border-t border-white/10 bg-[#0d121b]/95 px-3 py-2.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Left: Steering & Signals */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={() => setHoldKey('left', true)}
              onPointerUp={() => setHoldKey('left', false)}
              onPointerLeave={() => setHoldKey('left', false)}
              onPointerCancel={() => setHoldKey('left', false)}
              className={`min-h-[48px] min-w-[66px] inline-flex flex-col items-center justify-center rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                inputUi.left
                  ? 'border-sky-400 bg-sky-600 text-white'
                  : 'border-white/15 bg-slate-900 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Lewo (A)</span>
            </button>

            <button
              type="button"
              onPointerDown={() => setHoldKey('right', true)}
              onPointerUp={() => setHoldKey('right', false)}
              onPointerLeave={() => setHoldKey('right', false)}
              onPointerCancel={() => setHoldKey('right', false)}
              className={`min-h-[48px] min-w-[66px] inline-flex flex-col items-center justify-center rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                inputUi.right
                  ? 'border-sky-400 bg-sky-600 text-white'
                  : 'border-white/15 bg-slate-900 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <ArrowRight className="w-4 h-4" />
              <span>Prawo (D)</span>
            </button>

            <div className="hidden sm:flex items-center gap-1 ml-1">
              <button
                type="button"
                onClick={() => setBlinkerOverride((p) => (p === 'left' ? null : 'left'))}
                className={`min-h-[40px] rounded-lg border px-2.5 text-[11px] font-bold cursor-pointer ${
                  blinkerOverride === 'left'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                    : 'border-white/10 bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                ◀ Q
              </button>
              <button
                type="button"
                onClick={() => setBlinkerOverride((p) => (p === 'right' ? null : 'right'))}
                className={`min-h-[40px] rounded-lg border px-2.5 text-[11px] font-bold cursor-pointer ${
                  blinkerOverride === 'right'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                    : 'border-white/10 bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                E ▶
              </button>
              <button
                type="button"
                onClick={() => {
                  if (soundEnabled) playTruckHornAudio();
                }}
                className="min-h-[40px] rounded-lg border border-white/10 bg-slate-900 px-2.5 text-[11px] font-bold text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                Klakson (H)
              </button>
            </div>
          </div>

          {/* Center: Cruise Control Speed & Autopilot Status */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCruiseControlOn((c) => !c)}
              className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border px-3 text-xs font-bold cursor-pointer ${
                cruiseControlOn || controlMode === 'autopilot'
                  ? 'border-sky-500/60 bg-sky-950/60 text-sky-200'
                  : 'border-white/15 bg-slate-900 text-slate-400'
              }`}
            >
              <Gauge className="w-4 h-4" />
              <span>
                {controlMode === 'autopilot'
                  ? 'Tempomat Autopilot'
                  : cruiseControlOn
                    ? 'Tempomat: WŁ.'
                    : 'Tempomat: WYŁ.'}
              </span>
            </button>

            <div className="inline-flex rounded-lg border border-white/15 bg-[#070a10] p-0.5 font-mono text-xs font-bold">
              {CRUISE_PRESETS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => {
                    setCruiseSpeedKmh(spd);
                    setCruiseControlOn(true);
                  }}
                  className={`min-h-[36px] rounded-md px-2.5 transition cursor-pointer ${
                    cruiseSpeedKmh === spd
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {spd}
                </button>
              ))}
            </div>

            {bonusPreview && (
              <div className="hidden xl:block text-[11px] font-mono tabular-nums text-slate-300 pl-2">
                Uszkodzenia: <strong className={ord.cargoDamagePct > 1 ? 'text-rose-400' : 'text-emerald-400'}>{ord.cargoDamagePct.toFixed(1)}%</strong> · Prognoza: <strong className="text-emerald-400">{formatPLN(bonusPreview.netPayout)}</strong>
              </div>
            )}
          </div>

          {/* Right: Brake & Gas Pedals */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={() => setHoldKey('down', true)}
              onPointerUp={() => setHoldKey('down', false)}
              onPointerLeave={() => setHoldKey('down', false)}
              onPointerCancel={() => setHoldKey('down', false)}
              className={`min-h-[48px] min-w-[82px] inline-flex flex-col items-center justify-center rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                inputUi.down
                  ? 'border-rose-400 bg-rose-600 text-white'
                  : 'border-rose-500/40 bg-rose-950/50 text-rose-200 hover:bg-rose-900/60'
              }`}
            >
              <span>Hamulec</span>
              <span className="text-[10px] opacity-80">(S / Spacja)</span>
            </button>

            <button
              type="button"
              onPointerDown={() => setHoldKey('up', true)}
              onPointerUp={() => setHoldKey('up', false)}
              onPointerLeave={() => setHoldKey('up', false)}
              onPointerCancel={() => setHoldKey('up', false)}
              className={`min-h-[48px] min-w-[82px] inline-flex flex-col items-center justify-center rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                inputUi.up
                  ? 'border-emerald-400 bg-emerald-600 text-white'
                  : 'border-emerald-500/40 bg-emerald-950/50 text-emerald-200 hover:bg-emerald-900/60'
              }`}
            >
              <span>Gaz 90</span>
              <span className="text-[10px] opacity-80">(W / ↑)</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
