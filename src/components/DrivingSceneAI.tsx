import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BatteryCharging,
  Camera,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Plug,
  Radio,
  Satellite,
  ShieldAlert,
  ShieldCheck,
  Timer,
  X,
} from 'lucide-react';
import { getCarAdasCapabilities, OwnedCar } from '../game/cars';
import {
  createInitialVehicleDriveSimState,
  resolveVehiclePhysicsSpec,
  stepVehicleLongitudinalPhysics,
  type DriveStyleMode,
} from '../game/vehiclePhysics';
import { clampTimeSpeed, formatGameTime, formatPLN } from '../game/catalog';
import { carRadioAudio, RADIO_STATIONS, RadioStationId } from '../game/carRadioAudio';
import { playLiveSfx } from '../game/liveWorld';
import {
  getDrivingImpairedPatrolCheckRisk,
  getUnlicensedTripCheckChance,
} from '../game/engine';
import { SaveGame } from '../game/types';
import { drawTopDownCar } from './liveSceneCanvas';
import {
  DriverCockpitOverlay,
  DriveStyle,
  NightVisionTarget,
  PolishRoadType,
} from './DriverCockpitOverlay';
import { CarKeyFobHud } from './CarKeyFobHud';
import {
  ensureCarKeyProfile,
  normalizeCarKeySettings,
  updateActiveVehicleKeyInSave,
  type CarKeyHudSettings,
  type CarKeyProfile,
} from '../game/carKeys';
import {
  BrandDriveModeOption,
  createInitialSidewalkPedestrians,
  draw25DPedestrians,
  drawExhaustPops2D,
  drawTopDownPedestrians,
  DrivingBottomCockpitDock,
  GearboxPosition,
  getBrandDriveModeSystem,
  InfotainmentScreenModal,
  KeyFobState,
  playCarHornAudio,
  playEngineRevAudio,
  playExhaustPopsAndBangsAudio,
  SidewalkPedestrianNpc,
  stepSidewalkPedestrians,
  TopCarSpeedometerCluster,
  TouchInputDirection,
} from './DrivingCockpitAndTouchHUD';

export type DriveDestinationId =
  | 'shop'
  | 'showroom'
  | 'work'
  | 'bank'
  | 'casino'
  | 'freeroam';

export interface DrivingTripResult {
  distanceKm: number;
  fuelLiters: number;
  fuelCostPln: number;
  arrived: boolean;
  destination: DriveDestinationId;
  roadType: PolishRoadType;
  stressAfter?: number;
  policeStopNoLicense?: boolean;
  policeStopImpairedReason?: 'dui' | 'drug_dui';
  measuredSpeedKmh?: number;
}

interface DrivingSceneAIProps {
  save?: SaveGame;
  car: OwnedCar;
  destination: DriveDestinationId;
  destinationLabel: string;
  roadType: PolishRoadType;
  hasDrivingLicense?: boolean;
  initialStress?: number;
  phoneBatteryPct?: number;
  timeSpeed?: number;
  currentTimeMinutes?: number;
  onSetTimeSpeed?: (speed: number) => void;
  isCarCharging?: boolean;
  onToggleCarCharging?: () => void;
  onUpdateSave?: (next: SaveGame) => void;
  onFinishTrip: (result: DrivingTripResult) => void;
  testDriveRemainingSec?: number | null;
  testDriveTotalSec?: number | null;
}

interface TelemetryState {
  speedKmh: number;
  rpm: number;
  maxRpm: number;
  gear: string;
  steerAngleDeg: number;
  distanceKm: number;
  remainingKm: number | null;
  fuelLiters: number;
  engineTempC: number;
  popsBangsActive: boolean;
  phase: 'driveway' | 'road';
  phaseLabel: string;
  trafficLight: 'green' | 'yellow' | 'red' | null;
  arrived: boolean;
  laneShiftX: number;
  speedLimitKmh: number;
  isNight: boolean;
  bsmLeft: boolean;
  bsmRight: boolean;
  fcwWarning: boolean;
  evasiveActive: boolean;
  fotoradarAheadM: number | null;
  nightVisionTargets: NightVisionTarget[];
}

interface TopDownNpcCar {
  id: string;
  lane: 'same' | 'oncoming';
  laneX: number; // -1 left oncoming, +1 right player lane
  relDistM: number;
  speedKmh: number;
  length: number;
  width: number;
  paintHex: string;
  carClass: 'compact' | 'sedan' | 'suv' | 'sport';
}

const FUEL_PRICE_PLN = 6.49;
const NPC_COLORS = ['#94a3b8', '#475569', '#dc2626', '#0284c7', '#f59e0b', '#10b981', '#e2e8f0'];
const NPC_CLASSES: Array<'compact' | 'sedan' | 'suv' | 'sport'> = ['compact', 'sedan', 'suv', 'sport'];

function getCarClassFromBody(bodyType: string): 'compact' | 'sedan' | 'suv' | 'sport' {
  if (bodyType === 'suv' || bodyType === 'boxy_suv') return 'suv';
  if (bodyType === 'coupe' || bodyType === 'supercar') return 'sport';
  if (bodyType === 'hatchback') return 'compact';
  return 'sedan';
}

export const DrivingSceneAI: React.FC<DrivingSceneAIProps> = ({
  save,
  car,
  destination,
  destinationLabel,
  roadType,
  hasDrivingLicense = true,
  initialStress = 0,
  phoneBatteryPct = 100,
  timeSpeed = 1,
  currentTimeMinutes = 480,
  onSetTimeSpeed,
  isCarCharging = false,
  onToggleCarCharging,
  onUpdateSave,
  onFinishTrip,
  testDriveRemainingSec = null,
  testDriveTotalSec = null,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const brandModeSystem = useMemo(() => getBrandDriveModeSystem(car), [car]);
  const [activeModeId, setActiveModeId] = useState<string>(() => {
    const def =
      brandModeSystem.modes.find((m) => m.style === 'normal') || brandModeSystem.modes[0];
    return def.id;
  });
  const activeMode: BrandDriveModeOption = useMemo(
    () =>
      brandModeSystem.modes.find((m) => m.id === activeModeId) || brandModeSystem.modes[0],
    [brandModeSystem, activeModeId]
  );

  // Default camera: 2D Top-Down ("🛰️ Ptaka" / "Auto 2D")
  const [cameraMode, setCameraMode] = useState<'exterior_2d' | 'cockpit_pov'>('exterior_2d');
  const [gearbox, setGearbox] = useState<GearboxPosition>('D');
  const [engineRunning, setEngineRunning] = useState<boolean>(
    () => !car.damageState?.engineDisabled && !car.damageState?.immobilized
  );
  const [exhaustFlapsOpen, setExhaustFlapsOpen] = useState<boolean>(
    () => activeMode.autoOpenExhaustFlaps && brandModeSystem.hasExhaustFlaps
  );
  const [sportResponseRemainingSec, setSportResponseRemainingSec] = useState<number>(0);
  const [infotainmentOpen, setInfotainmentOpen] = useState<boolean>(false);
  const [ambientHexOverride, setAmbientHexOverride] = useState<string>(activeMode.ambientHex);
  const [individualConfig, setIndividualConfig] = useState<{
    engine: 'comfort' | 'sport' | 'race';
    steering: 'comfort' | 'sport';
    exhaust: 'quiet' | 'loud';
  }>({
    engine: 'sport',
    steering: 'sport',
    exhaust: 'loud',
  });

  useEffect(() => {
    const def =
      brandModeSystem.modes.find((m) => m.style === 'normal') || brandModeSystem.modes[0];
    setActiveModeId(def.id);
    setExhaustFlapsOpen(def.autoOpenExhaustFlaps && brandModeSystem.hasExhaustFlaps);
    setAmbientHexOverride(def.ambientHex);
  }, [car.id, brandModeSystem]);

  const carWithKey = useMemo(() => ensureCarKeyProfile(car), [car]);
  const [localKeyProfile, setLocalKeyProfile] = useState<CarKeyProfile>(
    () => carWithKey.keyProfile!
  );
  const [localKeySettings, setLocalKeySettings] = useState<CarKeyHudSettings>(
    () => normalizeCarKeySettings(save?.carKeySettings)
  );
  useEffect(() => {
    if (carWithKey.keyProfile) setLocalKeyProfile(carWithKey.keyProfile);
  }, [carWithKey.id, carWithKey.keyProfile]);
  useEffect(() => {
    setLocalKeySettings(normalizeCarKeySettings(save?.carKeySettings));
  }, [save?.carKeySettings]);

  const effectiveKeyProfile = car.keyProfile ?? localKeyProfile;
  const effectiveKeySettings = save?.carKeySettings
    ? normalizeCarKeySettings(save.carKeySettings)
    : localKeySettings;

  const [keyFobState, setKeyFobState] = useState<KeyFobState>(() => ({
    isLocked: Boolean(effectiveKeyProfile.isLocked),
    trunkOpen: Boolean(effectiveKeyProfile.trunkOpen),
    hazardFlashUntilMs: 0,
    statusToast: null,
  }));
  useEffect(() => {
    setKeyFobState((prev) => ({
      ...prev,
      isLocked: Boolean(effectiveKeyProfile.isLocked),
      trunkOpen: Boolean(effectiveKeyProfile.trunkOpen),
    }));
  }, [effectiveKeyProfile.isLocked, effectiveKeyProfile.trunkOpen]);

  const [cruiseSpeedKmh, setCruiseSpeedKmh] = useState<number>(() =>
    roadType === 'highway' ? 120 : roadType === 'city' ? 50 : 80
  );
  const driveStyle: DriveStyle = activeMode.style;
  const [driverStress, setDriverStress] = useState<number>(initialStress);
  const [isParkedStop, setIsParkedStop] = useState<boolean>(false);
  const [cityPedestriansEnabled, setCityPedestriansEnabled] = useState<boolean>(true);
  const [radioPlaying, setRadioPlaying] = useState<boolean>(false);
  const [radioStationIdx, setRadioStationIdx] = useState<number>(1);
  const [keysUi, setKeysUi] = useState({ left: false, right: false, up: false, down: false });
  const [autopilotEnabled, setAutopilotEnabled] = useState<boolean>(false);
  const [turnSignal, setTurnSignal] = useState<'left' | 'right' | null>(null);
  const [hazardLightsOn, setHazardLightsOn] = useState<boolean>(false);

  const targetDistanceKm = destination === 'freeroam' ? null : 2.2;

  const [telemetry, setTelemetry] = useState<TelemetryState>({
    speedKmh: 0,
    rpm: 850,
    maxRpm: car.config.hp >= 350 ? 8200 : 6800,
    gear: 'D1',
    steerAngleDeg: 0,
    distanceKm: 0,
    remainingKm: targetDistanceKm,
    fuelLiters: 0,
    engineTempC: 88,
    popsBangsActive: false,
    phase: 'driveway',
    phaseLabel: 'Wyjazd spod domu',
    trafficLight: roadType === 'city' ? 'green' : null,
    arrived: false,
    laneShiftX: 0,
    speedLimitKmh: roadType === 'highway' ? 120 : roadType === 'national' ? 90 : 50,
    isNight: false,
    bsmLeft: false,
    bsmRight: false,
    fcwWarning: false,
    evasiveActive: false,
    fotoradarAheadM: null,
    nightVisionTargets: [],
  });

  const cameraModeRef = useRef<'exterior_2d' | 'cockpit_pov'>('exterior_2d');
  const driveStyleRef = useRef<DriveStyle>(driveStyle);
  const activeModeRef = useRef<BrandDriveModeOption>(activeMode);
  activeModeRef.current = activeMode;
  const gearboxRef = useRef<GearboxPosition>(gearbox);
  gearboxRef.current = gearbox;
  const engineRunningRef = useRef<boolean>(engineRunning);
  engineRunningRef.current = engineRunning;
  const exhaustFlapsOpenRef = useRef<boolean>(exhaustFlapsOpen);
  exhaustFlapsOpenRef.current = exhaustFlapsOpen;
  const sportResponseSecRef = useRef<number>(sportResponseRemainingSec);
  sportResponseSecRef.current = sportResponseRemainingSec;
  const keyFobRef = useRef<KeyFobState>(keyFobState);
  keyFobRef.current = keyFobState;
  const hornHonkTimerRef = useRef<number>(0);

  const cruiseSpeedRef = useRef<number>(cruiseSpeedKmh);
  const isParkedStopRef = useRef<boolean>(isParkedStop);
  const autopilotEnabledRef = useRef<boolean>(autopilotEnabled);
  autopilotEnabledRef.current = autopilotEnabled;
  const turnSignalRef = useRef<'left' | 'right' | null>(turnSignal);
  turnSignalRef.current = turnSignal;
  const hazardLightsRef = useRef<boolean>(hazardLightsOn);
  hazardLightsRef.current = hazardLightsOn;
  const steerAutoTurnSignalRef = useRef<{
    steerHoldDir: 'left' | 'right' | null;
    steerHoldSec: number;
    postSteerTimerDir: 'left' | 'right' | null;
    postSteerRemainingSec: number;
  }>({
    steerHoldDir: null,
    steerHoldSec: 0,
    postSteerTimerDir: null,
    postSteerRemainingSec: 0,
  });
  const cityPedestriansEnabledRef = useRef<boolean>(cityPedestriansEnabled);
  cityPedestriansEnabledRef.current = cityPedestriansEnabled;
  const finishedRef = useRef(false);
  const saveRef = useRef<SaveGame | undefined>(save);
  saveRef.current = save;
  const carRef = useRef<OwnedCar>(car);
  carRef.current = car;
  const hasDrivingLicenseRef = useRef<boolean>(hasDrivingLicense);
  hasDrivingLicenseRef.current = hasDrivingLicense;
  const timeSpeedRef = useRef<number>(timeSpeed);
  timeSpeedRef.current = timeSpeed;
  const currentTimeMinutesRef = useRef<number>(currentTimeMinutes);
  currentTimeMinutesRef.current = currentTimeMinutes;
  const initialStressRef = useRef<number>(initialStress);
  initialStressRef.current = initialStress;
  const onFinishTripRef = useRef(onFinishTrip);
  onFinishTripRef.current = onFinishTrip;

  // useRef physics state stored inside requestAnimationFrame
  const steerKeysRef = useRef({
    left: false,
    right: false,
    up: false,
    down: false,
  });
  const wheelSteerRadRef = useRef<number>(0);
  const carHeadingRadRef = useRef<number>(0);
  const playerLaneXRef = useRef<number>(1);
  const worldDistanceMRef = useRef<number>(0);

  const latestResultRef = useRef<DrivingTripResult>({
    distanceKm: 0,
    fuelLiters: 0,
    fuelCostPln: 0,
    arrived: false,
    destination,
    roadType,
    stressAfter: initialStress,
  });

  useEffect(() => {
    cameraModeRef.current = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    driveStyleRef.current = driveStyle;
  }, [driveStyle]);

  useEffect(() => {
    cruiseSpeedRef.current = cruiseSpeedKmh;
  }, [cruiseSpeedKmh]);

  useEffect(() => {
    isParkedStopRef.current = isParkedStop;
  }, [isParkedStop]);

  // Sync optional car radio audio
  const activeStations = RADIO_STATIONS.filter((s) => s.id !== 'off');
  const currentStation = activeStations[radioStationIdx % activeStations.length] || RADIO_STATIONS[1];

  useEffect(() => {
    carRadioAudio.setState({
      station: (radioPlaying ? currentStation.id : 'off') as RadioStationId,
      trackIdx: 0,
      volumePct: 45,
      playing: radioPlaying,
    });
  }, [radioPlaying, currentStation.id]);

  useEffect(() => {
    return () => {
      carRadioAudio.stopAll();
    };
  }, []);

  const handleSelectDriveMode = (modeId: string) => {
    setActiveModeId(modeId);
    const found = brandModeSystem.modes.find((m) => m.id === modeId);
    if (found) {
      setAmbientHexOverride(found.ambientHex);
      if (brandModeSystem.hasExhaustFlaps) {
        if (found.id === 'individual') {
          setExhaustFlapsOpen(individualConfig.exhaust === 'loud');
        } else {
          setExhaustFlapsOpen(found.autoOpenExhaustFlaps);
        }
      }
      if (found.style === 'sport') {
        setCruiseSpeedKmh(roadType === 'highway' ? 130 : roadType === 'city' ? 60 : 95);
      } else if (found.style === 'eco') {
        setCruiseSpeedKmh(roadType === 'highway' ? 105 : roadType === 'city' ? 48 : 72);
      }
    }
  };

  const handleSelectGearbox = (nextGear: GearboxPosition) => {
    setGearbox(nextGear);
    gearboxRef.current = nextGear;
    if (nextGear === 'P') {
      setIsParkedStop(true);
      isParkedStopRef.current = true;
      setAutopilotEnabled(false);
      autopilotEnabledRef.current = false;
    } else {
      setIsParkedStop(false);
      isParkedStopRef.current = false;
    }
  };

  const handleToggleTurnSignal = (dir: 'left' | 'right' | 'hazard') => {
    playLiveSfx('blinker_switch');
    if (dir === 'hazard') {
      const nextHazard = !hazardLightsRef.current;
      hazardLightsRef.current = nextHazard;
      setHazardLightsOn(nextHazard);
      steerAutoTurnSignalRef.current.postSteerTimerDir = null;
      steerAutoTurnSignalRef.current.postSteerRemainingSec = 0;
      return;
    }
    const nextDir = turnSignalRef.current === dir ? null : dir;
    turnSignalRef.current = nextDir;
    setTurnSignal(nextDir);
    steerAutoTurnSignalRef.current = {
      steerHoldDir: null,
      steerHoldSec: 0,
      postSteerTimerDir: null,
      postSteerRemainingSec: 0,
    };
  };
  const handleToggleTurnSignalRef = useRef(handleToggleTurnSignal);
  handleToggleTurnSignalRef.current = handleToggleTurnSignal;

  const handleToggleAutopilot = () => {
    const curCar = carRef.current;
    if (autopilotEnabledRef.current) {
      autopilotEnabledRef.current = false;
      setAutopilotEnabled(false);
      return;
    }
    if (curCar.damageState?.immobilized || curCar.damageState?.engineDisabled) {
      return;
    }
    if (keyFobRef.current.isLocked) {
      const unlocked = { ...effectiveKeyProfile, isLocked: false };
      setLocalKeyProfile(unlocked);
      setKeyFobState((prev) => ({ ...prev, isLocked: false }));
      if (saveRef.current && onUpdateSave) {
        onUpdateSave(updateActiveVehicleKeyInSave(saveRef.current, carWithKey, unlocked));
      }
    }
    if (!engineRunningRef.current) {
      engineRunningRef.current = true;
      setEngineRunning(true);
    }
    if (gearboxRef.current === 'P' || gearboxRef.current === 'N' || gearboxRef.current === 'R') {
      gearboxRef.current = 'D';
      setGearbox('D');
    }
    isParkedStopRef.current = false;
    setIsParkedStop(false);
    autopilotEnabledRef.current = true;
    setAutopilotEnabled(true);
  };

  useEffect(() => {
    if (turnSignal === null && !hazardLightsOn) return;
    let isTick = false;
    let intervalId: number | null = null;
    const startTimerId = window.setTimeout(() => {
      playLiveSfx('blinker_tick');
      intervalId = window.setInterval(() => {
        playLiveSfx(isTick ? 'blinker_tick' : 'blinker_tock');
        isTick = !isTick;
      }, 450);
    }, 55);
    return () => {
      window.clearTimeout(startTimerId);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [turnSignal, hazardLightsOn]);

  const setSteerKey = (dir: TouchInputDirection, active: boolean) => {
    steerKeysRef.current[dir] = active;
    setKeysUi({ ...steerKeysRef.current });
  };

  // Keyboard steering (WASD / Arrows) + C key for Camera View + P/R/N/D/S gearbox shortcuts
  useEffect(() => {
    const mapDir = (e: KeyboardEvent): TouchInputDirection | null => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        return 'left';
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        return 'right';
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        return 'up';
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        return 'down';
      }
      return null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      const tag = targetEl?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || targetEl?.isContentEditable) return;
      if (e.code === 'KeyC') {
        setCameraMode((m) => (m === 'exterior_2d' ? 'cockpit_pov' : 'exterior_2d'));
        return;
      }
      if (e.code === 'KeyH') {
        playCarHornAudio();
        hornHonkTimerRef.current = 1.2;
        return;
      }
      if (e.code === 'KeyQ') {
        e.preventDefault();
        handleToggleTurnSignalRef.current('left');
        return;
      }
      if (e.code === 'KeyR') {
        e.preventDefault();
        handleToggleTurnSignalRef.current('right');
        return;
      }
      const dir = mapDir(e);
      if (dir) {
        e.preventDefault();
        e.stopPropagation();
        if (tag === 'BUTTON') targetEl?.blur();
        if (!steerKeysRef.current[dir]) {
          steerKeysRef.current[dir] = true;
          setKeysUi({ ...steerKeysRef.current });
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const dir = mapDir(e);
      if (dir && steerKeysRef.current[dir]) {
        steerKeysRef.current[dir] = false;
        setKeysUi({ ...steerKeysRef.current });
      }
    };

    const onBlur = () => {
      steerKeysRef.current = { left: false, right: false, up: false, down: false };
      setKeysUi({ left: false, right: false, up: false, down: false });
    };

    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') onBlur();
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  // 60fps Top-Down 2D & 2.5D Road, Car, Gearbox, Exhaust Pops & Pedestrians Render Loop
  useEffect(() => {
    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    let worldDistanceM = 0;
    let speedMs = 0; // signed: >0 forward, <0 reverse in R
    let currentRpm = 850;
    let engineTempC = 86;
    let popsBangsTimerSec = 0;
    let lastRevAudioMs = 0;
    let lastPopsAudioMs = 0;
    let prevGasPressed = false;
    let fuelLiters = 0;
    let elapsedTotal = 0;
    let uiTimer = 0;
    let arrived = false;
    let liveStress = initialStressRef.current;
    let patrolChecked = false;
    let nextNpcSpawnSec = 1.4;
    let playerLaneX = 1; // +1 right lane, -1 left lane, smoothly steerable across [-1.32 .. +1.32]
    let wheelSteer = 0; // smoothed -1 (left) .. +1 (right)
    let carHeadingRad = 0; // vehicle heading angle relative to road axis (-0.62 .. +0.62 rad)

    const initialCar = carRef.current;
    const carPhysSpec = resolveVehiclePhysicsSpec({ car: initialCar });
    const physSim = createInitialVehicleDriveSimState(carPhysSpec);
    const maxRpm = carPhysSpec.redlineRpm || brandModeSystem.maxRpm || 6800;
    const pedestrians: SidewalkPedestrianNpc[] = createInitialSidewalkPedestrians(12);

    const npcs: TopDownNpcCar[] = [
      {
        id: 'td_npc_1',
        lane: 'same',
        laneX: 1,
        relDistM: 88,
        speedKmh: 58,
        length: 74,
        width: 35,
        paintHex: '#64748b',
        carClass: 'compact',
      },
      {
        id: 'td_npc_2',
        lane: 'oncoming',
        laneX: -1,
        relDistM: 140,
        speedKmh: 66,
        length: 78,
        width: 36,
        paintHex: '#e2e8f0',
        carClass: 'sedan',
      },
    ];

    const clampVal = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

    const roundRect = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      rw: number,
      rh: number,
      r: number
    ) => {
      const rr = Math.min(r, Math.abs(rw) / 2, Math.abs(rh) / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.lineTo(x + rw - rr, y);
      ctx.quadraticCurveTo(x + rw, y, x + rw, y + rr);
      ctx.lineTo(x + rw, y + rh - rr);
      ctx.quadraticCurveTo(x + rw, y + rh, x + rw - rr, y + rh);
      ctx.lineTo(x + rr, y + rh);
      ctx.quadraticCurveTo(x, y + rh, x, y + rh - rr);
      ctx.lineTo(x, y + rr);
      ctx.quadraticCurveTo(x, y, x + rr, y);
      ctx.closePath();
    };

    const getTimeAtmosphere = () => {
      const mins = saveRef.current?.currentTimeMinutes ?? currentTimeMinutesRef.current ?? 720;
      const hr = (((mins % 1440) + 1440) % 1440) / 60;
      const isNight = hr < 5.5 || hr >= 20.5;
      const isDusk = (hr >= 5.5 && hr < 7.5) || (hr >= 18.0 && hr < 20.5);
      return {
        isNight,
        isDusk,
        grassHex: isNight ? '#162d1b' : isDusk ? '#264928' : '#3a6e34',
        vergeHex: isNight ? '#1f3b24' : isDusk ? '#31572e' : '#4a7c3a',
        skyTop: isNight ? '#060b16' : isDusk ? '#1e293b' : '#2563eb',
        skyBottom: isNight ? '#132038' : isDusk ? '#fb923c' : '#93c5fd',
        headlightsOn: true, // Polish law: dipped beams year-round!
      };
    };

    const drawTopDown2DRoad = (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      distM: number,
      kmh: number,
      steerTremor: number,
      curLaneX: number,
      curSteer: number,
      nowMs: number,
      isBraking: boolean,
      accActive: boolean,
      currentLight: 'green' | 'yellow' | 'red' | null
    ) => {
      ctx.clearRect(0, 0, w, h);
      const pxPerM = 11.5;
      const atmo = getTimeAtmosphere();
      const zonePhase = ((distM % 900) + 900) % 900;
      const inRoadworks = roadType !== 'village' && zonePhase >= 520 && zonePhase <= 660;
      const isVillage = roadType === 'village';
      const isHighway = roadType === 'highway';
      const isCity = roadType === 'city';
      const isNational = roadType === 'national';

      // 1. Verge / Rural Fields / City Sidewalks
      ctx.fillStyle = atmo.grassHex;
      ctx.fillRect(0, 0, w, h);

      const roadW = isVillage
        ? Math.max(146, Math.min(204, w * 0.34))
        : isHighway
          ? Math.max(198, Math.min(290, w * 0.48))
          : Math.max(174, Math.min(258, w * 0.43));
      const roadLeft = w / 2 - roadW / 2;
      const laneOffsetPx = roadW * 0.24;

      // Rural agricultural fields (wheat & bright yellow rapeseed) scrolling slowly
      if (isVillage || isNational) {
        const fieldCycle = 320 * pxPerM;
        const fOff = (distM * pxPerM) % fieldCycle;
        for (let fy = -fieldCycle + fOff; fy < h + fieldCycle; fy += 340) {
          const isRzepak = Math.floor((distM * pxPerM - fy) / 340) % 2 === 0;
          ctx.fillStyle = isRzepak
            ? atmo.isNight ? '#584e14' : '#ca8a04'
            : atmo.isNight ? '#4d3e1c' : '#a16207';
          if (roadLeft > 70) ctx.fillRect(8, fy, roadLeft - 68, 220);
          if (w - (roadLeft + roadW) > 70) ctx.fillRect(roadLeft + roadW + 60, fy + 60, w - (roadLeft + roadW + 68), 210);
        }
      }

      // Gravel shoulders / City & Village Paved Sidewalks (Chodniki dla pieszych z krawężnikiem i kostką brukową)
      if (isCity) {
        const swW = 40;
        ctx.fillStyle = atmo.isNight ? '#3f4d63' : '#94a3b8';
        ctx.fillRect(roadLeft - swW, 0, roadW + swW * 2, h);
        // Paving stone horizontal seams scrolling smoothly
        const tileCycle = 32;
        const tileOff = (distM * pxPerM) % tileCycle;
        ctx.strokeStyle = atmo.isNight ? 'rgba(15, 23, 42, 0.45)' : 'rgba(51, 65, 85, 0.32)';
        ctx.lineWidth = 1;
        for (let ty = -tileCycle + tileOff; ty < h + tileCycle; ty += tileCycle) {
          ctx.beginPath();
          ctx.moveTo(roadLeft - swW, ty);
          ctx.lineTo(roadLeft - 4, ty);
          ctx.moveTo(roadLeft + roadW + 4, ty);
          ctx.lineTo(roadLeft + roadW + swW, ty);
          ctx.stroke();
        }
        // Raised concrete curbs
        ctx.fillStyle = atmo.isNight ? '#64748b' : '#cbd5e1';
        ctx.fillRect(roadLeft - 4, 0, 4, h);
        ctx.fillRect(roadLeft + roadW, 0, 4, h);
      } else if (isVillage) {
        // Przydrożne rowy (drainage ditches) + paved village pedestrian sidewalks (chodnik wiejski)
        const swW = 26;
        ctx.fillStyle = atmo.isNight ? '#111d13' : '#263d21';
        ctx.fillRect(roadLeft - swW - 14, 0, 14, h);
        ctx.fillRect(roadLeft + roadW + swW, 0, 14, h);
        ctx.fillStyle = atmo.isNight ? '#3b485c' : '#8b9ab0';
        ctx.fillRect(roadLeft - swW, 0, roadW + swW * 2, h);
        const tileCycle = 28;
        const tileOff = (distM * pxPerM) % tileCycle;
        ctx.strokeStyle = atmo.isNight ? 'rgba(15, 23, 42, 0.42)' : 'rgba(51, 65, 85, 0.28)';
        ctx.lineWidth = 1;
        for (let ty = -tileCycle + tileOff; ty < h + tileCycle; ty += tileCycle) {
          ctx.beginPath();
          ctx.moveTo(roadLeft - swW, ty);
          ctx.lineTo(roadLeft - 3, ty);
          ctx.moveTo(roadLeft + roadW + 3, ty);
          ctx.lineTo(roadLeft + roadW + swW, ty);
          ctx.stroke();
        }
        ctx.fillStyle = atmo.isNight ? '#64748b' : '#cbd5e1';
        ctx.fillRect(roadLeft - 3, 0, 3, h);
        ctx.fillRect(roadLeft + roadW, 0, 3, h);
      } else {
        ctx.fillStyle = isHighway ? '#2b3648' : '#334155';
        ctx.fillRect(roadLeft - (isHighway ? 26 : 16), 0, roadW + (isHighway ? 52 : 32), h);
      }

      // 2. Main 2-lane Polish asphalt
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(roadLeft, 0, roadW, h);

      // Acoustic noise barriers along highway (A2/S8)
      if (isHighway) {
        const barOff = (distM * pxPerM) % 48;
        ctx.fillStyle = '#15803d';
        ctx.fillRect(roadLeft - 31, 0, 5, h);
        ctx.fillRect(roadLeft + roadW + 26, 0, 5, h);
        ctx.fillStyle = '#cbd5e1';
        for (let by = -48 + barOff; by < h + 48; by += 48) {
          ctx.fillRect(roadLeft - 33, by, 8, 5);
          ctx.fillRect(roadLeft + roadW + 25, by, 8, 5);
        }
      }

      // 3. Exclusively WHITE horizontal road markings (yellow ONLY in roadworks zone)
      const nearCrossing = (isVillage || isNational) && zonePhase >= 720 && zonePhase <= 800;
      const edgeColor = inRoadworks ? 'rgba(250, 204, 21, 0.92)' : 'rgba(248, 250, 252, 0.82)';
      ctx.fillStyle = edgeColor;
      ctx.fillRect(roadLeft + 5, 0, 3, h);
      ctx.fillRect(roadLeft + roadW - 8, 0, 3, h);

      const dashCycle = 44;
      const scrollPx = (distM * pxPerM) % dashCycle;
      if (nearCrossing || (isCity && currentLight === 'red')) {
        // Double solid line P-4
        ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
        ctx.fillRect(w / 2 - 4, 0, 2.5, h);
        ctx.fillRect(w / 2 + 1.5, 0, 2.5, h);
      } else {
        ctx.strokeStyle = inRoadworks ? 'rgba(250, 204, 21, 0.95)' : 'rgba(248, 250, 252, 0.88)';
        ctx.lineWidth = 3;
        ctx.setLineDash([22, 22]);
        ctx.lineDashOffset = -scrollPx;
        ctx.beginPath();
        ctx.moveTo(w / 2, -44);
        ctx.lineTo(w / 2, h + 44);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Periodic Polish Railway Level Crossing (Przejazd kolejowy) on village/national roads
      if (isVillage || isNational) {
        const railAnchorM = Math.floor(distM / 900) * 900 + 760;
        const railScreenY = h * 0.7 - (railAnchorM - distM) * pxPerM;
        if (railScreenY > -70 && railScreenY < h + 70) {
          ctx.fillStyle = '#3b2f26';
          ctx.fillRect(0, railScreenY - 22, w, 44);
          ctx.fillStyle = '#5c4636';
          for (let sx = 6; sx < w; sx += 18) {
            ctx.fillRect(sx, railScreenY - 18, 8, 36);
          }
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(0, railScreenY - 9, w, 3);
          ctx.fillRect(0, railScreenY + 6, w, 3);
          // Raised red-white rogatki + St Andrew cross icon on shoulders
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(roadLeft - 24, railScreenY - 26, 16, 4);
          ctx.fillRect(roadLeft + roadW + 8, railScreenY + 22, 16, 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(roadLeft - 16, railScreenY - 26, 8, 4);
          ctx.fillRect(roadLeft + roadW + 16, railScreenY + 22, 8, 4);
        }
      }

      // Polish Horizontal Pavement Markings (BUS lane, P-8 directional arrows, P-21 hatch zones, P-13 yield triangles)
      if (isCity) {
        const busAnchorM = Math.floor(distM / 520) * 520 + 180;
        const busY = h * 0.7 - (busAnchorM - distM) * pxPerM;
        if (busY > -110 && busY < h + 110) {
          const laneW = Math.max(26, roadW * 0.22);
          const bx = roadLeft + roadW - laneW - 5;
          ctx.fillStyle = 'rgba(180, 83, 9, 0.16)';
          ctx.fillRect(bx, busY - 65, laneW, 130);
          // Podwójna żółta linia oddzielająca pas autobusowy
          ctx.fillStyle = 'rgba(250, 204, 21, 0.92)';
          ctx.fillRect(bx - 3, busY - 65, 2, 130);
          ctx.fillRect(bx + 1, busY - 65, 2, 130);
          ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
          ctx.font = '900 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('BUS', bx + laneW * 0.5, busY - 12);
          ctx.fillText('↑', bx + laneW * 0.5, busY + 14);
          ctx.textAlign = 'left';
        }
        const hatchAnchorM = Math.floor(distM / 640) * 640 + 480;
        const hy = h * 0.7 - (hatchAnchorM - distM) * pxPerM;
        if (hy > -60 && hy < h + 60) {
          ctx.save();
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.84)';
          ctx.lineWidth = 2;
          ctx.strokeRect(w / 2 - 14, hy - 34, 28, 68);
          ctx.beginPath();
          ctx.rect(w / 2 - 13, hy - 33, 26, 66);
          ctx.clip();
          for (let dy = hy - 54; dy < hy + 54; dy += 11) {
            ctx.beginPath();
            ctx.moveTo(w / 2 - 16, dy);
            ctx.lineTo(w / 2 + 16, dy + 16);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // Periodic Polish Crosswalks in City (rotating: signalized S-1/S-5, smart LED red anti-slip, school yellow-white P-10, classic D-6)
      if (isCity) {
        const crossIndex = Math.floor(distM / 420);
        const crossAnchorM = crossIndex * 420 + 260;
        const crossScreenY = h * 0.7 - (crossAnchorM - distM) * pxPerM;
        if (crossScreenY > -75 && crossScreenY < h + 75) {
          const variantMod = ((crossIndex % 4) + 4) % 4;
          const cwMode: 'signalized' | 'unsignalized_smart' | 'school' | 'unsignalized_classic' =
            variantMod === 0
              ? 'signalized'
              : variantMod === 1
                ? 'unsignalized_smart'
                : variantMod === 2
                  ? 'school'
                  : 'unsignalized_classic';

          if (cwMode === 'unsignalized_smart') {
            ctx.fillStyle = 'rgba(220, 38, 38, 0.84)';
            ctx.fillRect(roadLeft + 6, crossScreenY - 18, roadW - 12, 36);
          }

          let stripeIdx = 0;
          for (let zx = roadLeft + 12; zx < roadLeft + roadW - 16; zx += 16) {
            ctx.fillStyle =
              cwMode === 'school' && stripeIdx % 2 === 0
                ? 'rgba(250, 204, 21, 0.96)'
                : 'rgba(248, 250, 252, 0.9)';
            ctx.fillRect(zx, crossScreenY - 14, 9, 28);
            stripeIdx++;
          }

          // P-8 directional lane arrows ahead of crossing
          ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
          ctx.font = '900 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('↑↱', w / 2 + roadW * 0.24, crossScreenY + 46);
          ctx.textAlign = 'left';

          if (cwMode === 'unsignalized_smart') {
            const pulse = 0.55 + 0.45 * Math.sin(nowMs / 160);
            for (let lx = roadLeft + 12; lx <= roadLeft + roadW - 12; lx += 18) {
              ctx.fillStyle = `rgba(255, 255, 255, ${pulse})`;
              ctx.beginPath();
              ctx.arc(lx, crossScreenY - 17, 2.2, 0, Math.PI * 2);
              ctx.arc(lx, crossScreenY + 17, 2.2, 0, Math.PI * 2);
              ctx.fill();
            }
            // Central refuge island + yellow bollard + C-9 blue keep-right arrow
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(w / 2 - 6, crossScreenY - 12, 12, 24);
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(w / 2 - 3, crossScreenY - 8, 6, 16);
            ctx.fillStyle = '#1d4ed8';
            ctx.beginPath();
            ctx.arc(w / 2, crossScreenY, 4.5, 0, Math.PI * 2);
            ctx.fill();
            // Red speed cushions ahead of crossing
            ctx.fillStyle = '#b91c1c';
            ctx.fillRect(w / 2 + roadW * 0.14, crossScreenY + 26, 22, 16);
            ctx.fillRect(roadLeft + 16, crossScreenY - 42, 22, 16);
          }

          if (cwMode === 'signalized') {
            // Stop line P-12 + S-1 + S-2 + S-5 countdown & yellow push button
            ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
            ctx.fillRect(w / 2 + 4, crossScreenY + 24, roadW / 2 - 12, 4);
            const sigX = roadLeft + roadW + 10;
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(sigX, crossScreenY - 22, 18, 40);
            ctx.fillStyle = currentLight === 'red' ? '#ef4444' : '#3f1d1d';
            ctx.beginPath();
            ctx.arc(sigX + 9, crossScreenY - 13, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = currentLight === 'yellow' ? '#facc15' : '#423812';
            ctx.beginPath();
            ctx.arc(sigX + 9, crossScreenY - 2, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = currentLight === 'green' ? '#22c55e' : '#14331d';
            ctx.beginPath();
            ctx.arc(sigX + 9, crossScreenY + 9, 4, 0, Math.PI * 2);
            ctx.fill();
            if (currentLight === 'red') {
              ctx.fillStyle = '#0f172a';
              ctx.fillRect(sigX + 18, crossScreenY + 4, 13, 13);
              ctx.fillStyle = '#22c55e';
              ctx.font = 'bold 10px sans-serif';
              ctx.fillText('→', sigX + 19, crossScreenY + 14);
            }
            // S-5 pedestrian light + yellow push-button box
            ctx.fillStyle = '#facc15';
            ctx.fillRect(sigX + 3, crossScreenY + 20, 8, 8);
            ctx.fillStyle = currentLight === 'red' ? '#22c55e' : '#ef4444';
            ctx.font = 'bold 8px monospace';
            ctx.fillText(currentLight === 'red' ? '🚶' : '✋', sigX + 13, crossScreenY + 27);
          } else {
            // Fluorescent yellow-green D-6 sign (+ amber flashers for smart / school)
            const sigX = roadLeft + roadW + 10;
            ctx.fillStyle = '#eaff00';
            ctx.fillRect(sigX, crossScreenY - 11, 20, 20);
            ctx.fillStyle = '#1d4ed8';
            ctx.fillRect(sigX + 2.5, crossScreenY - 8.5, 15, 15);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(sigX + 10, crossScreenY - 7);
            ctx.lineTo(sigX + 16, crossScreenY + 5);
            ctx.lineTo(sigX + 4, crossScreenY + 5);
            ctx.closePath();
            ctx.fill();
            if (cwMode === 'unsignalized_smart' || cwMode === 'school') {
              const blink = Math.floor(nowMs / 280) % 2 === 0;
              ctx.fillStyle = blink ? '#facc15' : '#78350f';
              ctx.beginPath();
              ctx.arc(sigX + 5, crossScreenY - 15, 3, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = !blink ? '#facc15' : '#78350f';
              ctx.beginPath();
              ctx.arc(sigX + 15, crossScreenY - 15, 3, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // 4. Roadside 100m Hectometer Posts (U-1a) + Polish Signage + Trees w/ White Reflective Bands
      const hectoSpacingPx = 100 * pxPerM;
      const hectoOff = (distM * pxPerM) % hectoSpacingPx;
      for (let hy = -hectoSpacingPx + hectoOff; hy < h + hectoSpacingPx; hy += hectoSpacingPx) {
        const kmNum = Math.max(0, (distM - (hy - h * 0.7) / pxPerM) / 1000);
        const postX = roadLeft + roadW + (isHighway ? 16 : 9);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(postX, hy - 8, 7, 16);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(postX, hy - 8, 7, 5);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 7px monospace';
        ctx.fillText(kmNum.toFixed(1), postX + 10, hy + 3);
      }

      const propSpacing = 145;
      const propOffset = (distM * pxPerM) % propSpacing;
      for (let py = -propSpacing + propOffset; py < h + propSpacing; py += propSpacing) {
        const idx = Math.floor((distM * pxPerM - py) / propSpacing);
        const leftTreeX = roadLeft - (isCity ? 58 : 48);
        const rightTreeX = roadLeft + roadW + (isCity ? 58 : 48);

        if (!isHighway) {
          if (leftTreeX > 10) {
            if (isVillage) {
              // Tree with white reflective trunk band visible near crown edge
              ctx.fillStyle = '#78350f';
              ctx.fillRect(leftTreeX - 3, py + 12, 6, 12);
              ctx.fillStyle = '#f8fafc';
              ctx.fillRect(leftTreeX - 3.5, py + 16, 7, 4);
              ctx.fillStyle = '#dc2626';
              ctx.fillRect(leftTreeX - 3.5, py + 17.5, 7, 1.5);
            }
            ctx.fillStyle = atmo.isNight ? '#14532d' : '#15803d';
            ctx.beginPath();
            ctx.arc(leftTreeX, py + (idx % 2) * 14, 19, 0, Math.PI * 2);
            ctx.fill();
          }
          if (rightTreeX < w - 10) {
            if (isVillage) {
              ctx.fillStyle = '#78350f';
              ctx.fillRect(rightTreeX - 3, py + 32, 6, 12);
              ctx.fillStyle = '#f8fafc';
              ctx.fillRect(rightTreeX - 3.5, py + 36, 7, 4);
            }
            ctx.fillStyle = atmo.isNight ? '#166534' : '#16a34a';
            ctx.beginPath();
            ctx.arc(rightTreeX, py + 24, 18, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // City Bloki & Paczkomaty / Village Houses & Fences
        if (isCity && idx % 2 === 0 && roadLeft > 110) {
          ctx.fillStyle = '#334155';
          ctx.fillRect(roadLeft - 98, py - 24, 48, 72);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(roadLeft - 46, py + 10, 8, 22); // Paczkomat 24/7
        } else if (isVillage && idx % 3 === 0 && roadLeft > 105) {
          // Polish cottage with wooden fence
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 2;
          ctx.strokeRect(roadLeft - 92, py - 14, 44, 52);
          ctx.fillStyle = '#991b1b';
          ctx.fillRect(roadLeft - 84, py - 6, 28, 32);
        }

        // Roadworks cones & yellow Fotoradar / Route signs every 3rd prop
        if (inRoadworks) {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.arc(w / 2 - 4, py + 12, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(w / 2 - 4, py + 12, 2, 0, Math.PI * 2);
          ctx.fill();
        }

        if (idx % 3 === 0 && rightTreeX < w - 34) {
          const sx = roadLeft + roadW + 18;
          if (isHighway) {
            ctx.fillStyle = '#1d4ed8';
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 1.8;
            ctx.fillRect(sx, py, 26, 15);
            ctx.strokeRect(sx, py, 26, 15);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 9px sans-serif';
            ctx.fillText('A2', sx + 6, py + 11);
          } else if (isNational) {
            ctx.fillStyle = '#15803d';
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 1.8;
            ctx.fillRect(sx, py, 28, 15);
            ctx.strokeRect(sx, py, 28, 15);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 8px sans-serif';
            ctx.fillText('DK7', sx + 4, py + 11);
          } else if (isVillage) {
            // D-42 white plate + yellow DW square
            ctx.fillStyle = '#facc15';
            ctx.fillRect(sx, py, 24, 14);
            ctx.fillStyle = '#0f172a';
            ctx.font = 'bold 7.5px sans-serif';
            ctx.fillText('721', sx + 4, py + 10);
          }
        }

        // Polish B-33 Speed Limit Sign (50 / 70 / 90 / 120) read by TSR/ISA
        if (idx % 3 === 1 && rightTreeX < w - 34) {
          const sx = roadLeft + roadW + 22;
          const signLimit = inRoadworks ? 70 : isHighway ? 120 : isNational ? 90 : 50;
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(sx + 9, py + 8, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 8px monospace';
          ctx.fillText(String(signLimit), sx + (signLimit >= 100 ? 2 : 4), py + 11);
        }

        // Roadside lamp post in city/highway junctions
        if (isCity || atmo.isNight) {
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.arc(roadLeft - 10, py + 68, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(roadLeft - 10, py + 68, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const playerScreenY = h * 0.7;
      const playerScreenX = w / 2 + curLaneX * laneOffsetPx;
      const activeCar = carRef.current;
      const adas = getCarAdasCapabilities(activeCar);

      // 5. ACC radar line ahead when following a slower vehicle
      if (accActive) {
        const ahead = npcs
          .filter((n) => n.lane === 'same' && n.relDistM > 0)
          .sort((a, b) => a.relDistM - b.relDistM)[0];
        if (ahead) {
          const targetY = playerScreenY - ahead.relDistM * pxPerM + ahead.length / 2;
          const startY = playerScreenY - 40;
          if (targetY < startY) {
            ctx.save();
            ctx.strokeStyle = isBraking ? 'rgba(245, 158, 11, 0.55)' : 'rgba(56, 189, 248, 0.45)';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 6]);
            ctx.beginPath();
            ctx.moveTo(playerScreenX, startY);
            ctx.lineTo(playerScreenX, targetY);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // 6. Top-Down NPC Traffic (Right lane ahead & Left lane oncoming) + Night Vision Red Thermal Highlight
      for (const npc of npcs) {
        const ny = playerScreenY - npc.relDistM * pxPerM;
        if (ny < -90 || ny > h + 90) continue;
        const nx = w / 2 + npc.laneX * laneOffsetPx;

        drawTopDownCar(ctx, {
          x: nx,
          y: ny,
          length: npc.length,
          width: npc.width,
          angle: npc.lane === 'same' ? -Math.PI / 2 : Math.PI / 2,
          paintHex: npc.paintHex,
          carClass: npc.carClass,
          headlightsOn: atmo.headlightsOn,
          braking: false,
        });

        // Night Vision IR thermal red bounding box on distant traffic & roadside hazards at night
        if (atmo.isNight && adas.hasNightVision && npc.relDistM > 8 && npc.relDistM < 190) {
          ctx.save();
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2;
          ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
          ctx.fillRect(nx - npc.width / 2 - 5, ny - npc.length / 2 - 5, npc.width + 10, npc.length + 10);
          ctx.strokeRect(nx - npc.width / 2 - 5, ny - npc.length / 2 - 5, npc.width + 10, npc.length + 10);
          ctx.fillStyle = '#fecaca';
          ctx.font = 'bold 9px monospace';
          ctx.fillText(`IR ${Math.round(npc.relDistM)}m`, nx - 18, ny - npc.length / 2 - 9);
          ctx.restore();
        }

        // NPC headlight cones
        const dirY = npc.lane === 'same' ? -1 : 1;
        const frontY = ny + dirY * (npc.length / 2);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createLinearGradient(nx, frontY, nx, frontY + dirY * 115);
        g.addColorStop(0, atmo.isNight ? 'rgba(254, 249, 195, 0.35)' : 'rgba(254, 249, 195, 0.14)');
        g.addColorStop(1, 'rgba(254, 249, 195, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(nx - 12, frontY);
        ctx.lineTo(nx + 12, frontY);
        ctx.lineTo(nx + 36, frontY + dirY * 115);
        ctx.lineTo(nx - 36, frontY + dirY * 115);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Night Vision IR detection of roadside wildlife (Sarna/Dzik) or pedestrians at night
      if (atmo.isNight && adas.hasNightVision) {
        const hazardAnchorM = Math.floor(distM / 280) * 280 + 190;
        const hazardRelM = hazardAnchorM - distM;
        if (hazardRelM > 5 && hazardRelM < 160) {
          const hy = playerScreenY - hazardRelM * pxPerM;
          const hxSide = roadLeft + roadW + 18;
          ctx.save();
          ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2;
          ctx.fillRect(hxSide - 12, hy - 12, 24, 24);
          ctx.strokeRect(hxSide - 12, hy - 12, 24, 24);
          ctx.fillStyle = '#fecaca';
          ctx.font = 'bold 9px monospace';
          ctx.fillText(
            `${isCity ? 'PIESZY' : 'SARNA'} ${Math.round(hazardRelM)}m`,
            hxSide - 22,
            hy - 16
          );
          ctx.restore();
        }
      }

      // 6b. Sidewalk Pedestrians (NPC) reacting to sports/luxury cars, revving, Pops & Bangs, or fast driving
      if (!isHighway && (!isCity || cityPedestriansEnabledRef.current)) {
        drawTopDownPedestrians(
          ctx,
          pedestrians,
          playerScreenY,
          roadLeft,
          roadW,
          pxPerM,
          nowMs,
          { isNight: atmo.isNight, maxVisible: atmo.isNight ? 3 : 12 }
        );
      }

      // 7. Player Car (Top-Down 2D with proportional speed-based heading rotation + BSM/360° ring)
      if (adas.hasCam360) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.ellipse(playerScreenX, playerScreenY, 32, 54, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const carRenderAngle = -Math.PI / 2 + carHeadingRad + steerTremor * 0.08;
      const keyCfgNow = normalizeCarKeySettings(saveRef.current?.carKeySettings);
      const hazardActive =
        hazardLightsRef.current ||
        (keyCfgNow.blinkerAnimationEnabled &&
          (nowMs < keyFobRef.current.hazardFlashUntilMs ||
            Boolean(carRef.current.keyProfile?.hazardLightsOn)));
      const blinkerBlink = Math.floor(nowMs / 240) % 2 === 0;
      const blinkerDir: 'left' | 'right' | null = hazardActive
        ? blinkerBlink
          ? 'left'
          : 'right'
        : turnSignalRef.current;

      drawTopDownCar(ctx, {
        x: playerScreenX,
        y: playerScreenY,
        length: 80,
        width: 38,
        angle: carRenderAngle,
        paintHex: activeCar.config.paintHex || '#2563eb',
        carClass: getCarClassFromBody(activeCar.config.bodyType),
        headlightsOn: atmo.headlightsOn && engineRunningRef.current,
        braking: isBraking || Math.abs(kmh) < 0.8 || gearboxRef.current === 'P',
        steerInput: curSteer,
        plateNumber: activeCar.plateNumber,
        blinkerDir,
        blinkerOn: hazardActive ? true : blinkerBlink,
        crush: activeCar.damageState ?? null,
      });

      // Twin exhaust Pops & Bangs flames + open trunk lid indicator
      drawExhaustPops2D(
        ctx,
        playerScreenX,
        playerScreenY,
        carRenderAngle,
        80,
        38,
        popsBangsTimerSec,
        keyFobRef.current.trunkOpen
      );

      // Locked padlock badge over car if locked via key fob
      if (keyFobRef.current.isLocked) {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.5;
        roundRect(ctx, playerScreenX - 42, playerScreenY - 12, 84, 22, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🔒 ZAMKNIĘTY', playerScreenX, playerScreenY + 3);
        ctx.textAlign = 'left';
        ctx.restore();
      }

      // Player headlight cone (Matrix LED significantly increases range & width at night!)
      if (engineRunningRef.current) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const frontY = playerScreenY - 38;
        const hasMatrix = adas.hasMatrixLed;
        const beamLen = atmo.isNight && hasMatrix ? 345 : 195;
        const beamHalfW = atmo.isNight && hasMatrix ? 96 : 54;
        const beamShiftX = (carHeadingRad * 1.6 + curSteer * 0.5) * (hasMatrix ? 62 : 44);
        const grad = ctx.createLinearGradient(
          playerScreenX,
          frontY,
          playerScreenX + beamShiftX,
          frontY - beamLen
        );
        if (atmo.isNight && hasMatrix) {
          grad.addColorStop(0, 'rgba(224, 242, 254, 0.68)');
          grad.addColorStop(0.55, 'rgba(186, 230, 253, 0.34)');
          grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
        } else {
          grad.addColorStop(0, atmo.isNight ? 'rgba(254, 252, 232, 0.5)' : 'rgba(254, 252, 232, 0.18)');
          grad.addColorStop(1, 'rgba(254, 252, 232, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(playerScreenX - 15, frontY);
        ctx.lineTo(playerScreenX + 15, frontY);
        ctx.lineTo(playerScreenX + beamHalfW + beamShiftX, frontY - beamLen);
        ctx.lineTo(playerScreenX - beamHalfW + beamShiftX, frontY - beamLen);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    };

    const drawCockpit25DRoad = (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      distM: number,
      curLaneX: number,
      curSteer: number,
      curHeadingRad: number,
      nowMs: number,
      currentLight: 'green' | 'yellow' | 'red' | null
    ) => {
      ctx.clearRect(0, 0, w, h);
      const atmo = getTimeAtmosphere();
      const isVillage = roadType === 'village';
      const isHighway = roadType === 'highway';
      const isCity = roadType === 'city';
      const isNational = roadType === 'national';
      const zonePhase = ((distM % 900) + 900) % 900;
      const inRoadworks = !isVillage && zonePhase >= 520 && zonePhase <= 660;
      const nearCrossing = (isVillage || isNational) && zonePhase >= 720 && zonePhase <= 800;

      // Geometry fitted above DriverCockpitOverlay dashboard & hood (bottom ~190px)
      const hoodTopY = Math.max(190, h - 190);
      const horizonY = clampVal(Math.round(hoodTopY * 0.44), 72, Math.max(92, hoodTopY - 110));
      const roadBaseY = Math.max(horizonY + 110, hoodTopY + 18);

      // 1. Sky
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, atmo.skyTop);
      skyGrad.addColorStop(1, atmo.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, horizonY + 2);

      // 2. Ground & Polish Horizon Backdrop
      ctx.fillStyle = atmo.vergeHex;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      if (isVillage || isNational) {
        // Golden rapeseed & wheat agricultural fields on the horizon
        ctx.fillStyle = atmo.isNight ? '#4f4614' : '#eab308';
        ctx.fillRect(0, horizonY, w, 12);
        ctx.fillStyle = atmo.isNight ? '#5c4316' : '#ca8a04';
        ctx.fillRect(0, horizonY + 12, w * 0.36, 14);
        ctx.fillRect(w * 0.64, horizonY + 12, w * 0.36, 14);
      } else if (isCity) {
        // Distant Polish apartment blocks skyline (wielka płyta)
        const silColor = atmo.isNight ? '#1e293b' : '#475569';
        const winColor = atmo.isNight ? '#fde047' : '#cbd5e1';
        for (let bx = 18; bx < w - 30; bx += 54) {
          const bh = 22 + ((bx * 17) % 26);
          ctx.fillStyle = silColor;
          ctx.fillRect(bx, horizonY - bh, 36, bh);
          ctx.fillStyle = winColor;
          for (let wy = horizonY - bh + 5; wy < horizonY - 4; wy += 7) {
            ctx.fillRect(bx + 6, wy, 5, 4);
            ctx.fillRect(bx + 16, wy, 5, 4);
            ctx.fillRect(bx + 26, wy, 5, 4);
          }
        }
      }

      // 3. Perspective Road Polygon (shifts smoothly with vehicle heading angle & steering)
      const horizonShiftX = -curHeadingRad * 115 - curSteer * 26 - (curLaneX - 1) * 18;
      const hx = w / 2 + horizonShiftX;
      const bx = w / 2 - (curLaneX - 1) * (w * 0.14);
      const topHalfW = isVillage ? w * 0.022 : isHighway ? w * 0.032 : w * 0.028;
      const botHalfW = isVillage ? w * 0.25 : isHighway ? w * 0.34 : w * 0.3;

      // Roadside drainage ditches (rowy) in village
      if (isVillage) {
        ctx.fillStyle = atmo.isNight ? '#0f1f12' : '#1f3a1c';
        ctx.beginPath();
        ctx.moveTo(hx - topHalfW * 2.1, horizonY);
        ctx.lineTo(bx - botHalfW * 1.46, roadBaseY);
        ctx.lineTo(bx - botHalfW * 1.15, roadBaseY);
        ctx.lineTo(hx - topHalfW * 1.35, horizonY);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(hx + topHalfW * 2.1, horizonY);
        ctx.lineTo(bx + botHalfW * 1.46, roadBaseY);
        ctx.lineTo(bx + botHalfW * 1.15, roadBaseY);
        ctx.closePath();
        ctx.lineTo(hx + topHalfW * 1.35, horizonY);
        ctx.fill();
      }

      // Paved Pedestrian Sidewalks & Curbs in City & Village (Chodniki dla pieszych 2.5D)
      if (isCity || isVillage) {
        const swMultTop = isCity ? 1.44 : 1.28;
        const swMultBot = isCity ? 1.32 : 1.22;
        ctx.fillStyle = atmo.isNight ? '#3f4d63' : '#94a3b8';
        ctx.beginPath();
        ctx.moveTo(hx - topHalfW * swMultTop, horizonY);
        ctx.lineTo(hx + topHalfW * swMultTop, horizonY);
        ctx.lineTo(bx + botHalfW * swMultBot, roadBaseY);
        ctx.lineTo(bx - botHalfW * swMultBot, roadBaseY);
        ctx.closePath();
        ctx.fill();

        // Perspective sidewalk paving slab seams
        const slabPhase = (((distM * 0.09) % 1) + 1) % 1;
        ctx.strokeStyle = atmo.isNight ? 'rgba(15, 23, 42, 0.42)' : 'rgba(51, 65, 85, 0.28)';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 9; i++) {
          const t0 = Math.max(0.03, (i + (1 - slabPhase)) / 9);
          const d0 = t0 * t0;
          const sy = horizonY + (roadBaseY - horizonY) * d0;
          const scx = hx + (bx - hx) * d0;
          const roadHw = topHalfW + (botHalfW - topHalfW) * d0;
          const outerHw = topHalfW * swMultTop + (botHalfW * swMultBot - topHalfW * swMultTop) * d0;
          ctx.beginPath();
          ctx.moveTo(scx - outerHw, sy);
          ctx.lineTo(scx - roadHw, sy);
          ctx.moveTo(scx + roadHw, sy);
          ctx.lineTo(scx + outerHw, sy);
          ctx.stroke();
        }

        // Crisp concrete curbs separating sidewalk from asphalt
        ctx.strokeStyle = atmo.isNight ? '#64748b' : '#cbd5e1';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(hx - topHalfW * 1.03, horizonY);
        ctx.lineTo(bx - botHalfW * 1.03, roadBaseY);
        ctx.moveTo(hx + topHalfW * 1.03, horizonY);
        ctx.lineTo(bx + botHalfW * 1.03, roadBaseY);
        ctx.stroke();
      } else {
        // Highway / National shoulders
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(hx - topHalfW * 1.3, horizonY);
        ctx.lineTo(hx + topHalfW * 1.3, horizonY);
        ctx.lineTo(bx + botHalfW * 1.16, roadBaseY);
        ctx.lineTo(bx - botHalfW * 1.16, roadBaseY);
        ctx.closePath();
        ctx.fill();
      }

      // Asphalt surface
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(hx - topHalfW, horizonY);
      ctx.lineTo(hx + topHalfW, horizonY);
      ctx.lineTo(bx + botHalfW, roadBaseY);
      ctx.lineTo(bx - botHalfW, roadBaseY);
      ctx.closePath();
      ctx.fill();

      // Highway 2.5D Acoustic Noise Barriers (Ekrany akustyczne with dark bird silhouettes)
      if (isHighway) {
        for (const side of [-1, 1] as const) {
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.moveTo(hx + side * topHalfW * 1.38, horizonY - 8);
          ctx.lineTo(bx + side * botHalfW * 1.24, roadBaseY - 46);
          ctx.lineTo(bx + side * botHalfW * 1.24, roadBaseY);
          ctx.lineTo(hx + side * topHalfW * 1.38, horizonY);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          for (let b = 0; b < 5; b++) {
            const p = ((distM * 0.04 + b * 0.2) % 1);
            const t = p * p;
            const px = (hx + side * topHalfW * 1.38) + ((bx + side * botHalfW * 1.24) - (hx + side * topHalfW * 1.38)) * t;
            const py = horizonY - 4 + (roadBaseY - 22 - (horizonY - 4)) * t;
            const sc = 0.25 + t * 0.95;
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(px - 1, py - 14 * sc, 2.5, 22 * sc);
            if (sc > 0.48) {
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(px - 7 * sc, py - 3 * sc);
              ctx.lineTo(px, py - 8 * sc);
              ctx.lineTo(px + 7 * sc, py - 3 * sc);
              ctx.stroke();
            }
          }
        }
      }

      // 4. Exclusively WHITE edge lines & dashed centerlines (yellow ONLY in roadworks)
      ctx.strokeStyle = inRoadworks ? 'rgba(250, 204, 21, 0.94)' : 'rgba(248, 250, 252, 0.88)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(hx - topHalfW * 0.94, horizonY);
      ctx.lineTo(bx - botHalfW * 0.94, roadBaseY);
      ctx.moveTo(hx + topHalfW * 0.94, horizonY);
      ctx.lineTo(bx + botHalfW * 0.94, roadBaseY);
      ctx.stroke();

      if (nearCrossing || (isCity && currentLight === 'red')) {
        // Double solid line P-4
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(hx - 1.5, horizonY);
        ctx.lineTo(bx - 5, roadBaseY);
        ctx.moveTo(hx + 1.5, horizonY);
        ctx.lineTo(bx + 5, roadBaseY);
        ctx.stroke();
      } else {
        const dashPhase = (((distM * 0.085) % 1) + 1) % 1;
        for (let i = 0; i < 11; i++) {
          const t0 = Math.max(0.02, ((i + (1 - dashPhase)) / 11));
          const t1 = Math.min(1, t0 + 0.048);
          const d0 = t0 * t0;
          const d1 = t1 * t1;
          const x0 = hx + (bx - hx) * d0;
          const y0 = horizonY + (roadBaseY - horizonY) * d0;
          const x1 = hx + (bx - hx) * d1;
          const y1 = horizonY + (roadBaseY - horizonY) * d1;
          ctx.strokeStyle = inRoadworks ? '#facc15' : '#f8fafc';
          ctx.lineWidth = 1.4 + d0 * 5;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
      }

      // 5. 2.5D Railway Level Crossing
      if (isVillage || isNational) {
        const railAnchorM = Math.floor(distM / 900) * 900 + 760;
        const relM = railAnchorM - distM;
        if (relM > 2 && relM < 130) {
          const p = 1 - relM / 130;
          const t = p * p;
          const ry = horizonY + (roadBaseY - horizonY) * t;
          const rcx = hx + (bx - hx) * t;
          const hw = topHalfW + (botHalfW - topHalfW) * t;
          const sc = 0.25 + t * 0.95;

          ctx.fillStyle = '#453528';
          ctx.fillRect(rcx - hw * 1.25, ry - 4 * sc, hw * 2.5, 9 * sc);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(rcx - hw * 1.3, ry - 2.5 * sc, hw * 2.6, 1.8 * sc);
          ctx.fillRect(rcx - hw * 1.3, ry + 2 * sc, hw * 2.6, 1.8 * sc);

          const gx = rcx + hw * 1.08;
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(gx - 1.5, ry - 44 * sc, 3, 44 * sc);
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = Math.max(2, 4 * sc);
          ctx.beginPath();
          ctx.moveTo(gx - 10 * sc, ry - 42 * sc);
          ctx.lineTo(gx + 10 * sc, ry - 24 * sc);
          ctx.moveTo(gx + 10 * sc, ry - 42 * sc);
          ctx.lineTo(gx - 10 * sc, ry - 24 * sc);
          ctx.stroke();
          ctx.strokeStyle = Math.floor(nowMs / 350) % 2 === 0 ? '#ef4444' : '#f8fafc';
          ctx.lineWidth = Math.max(2, 3.5 * sc);
          ctx.beginPath();
          ctx.moveTo(gx, ry - 18 * sc);
          ctx.lineTo(gx - 28 * sc, ry - 46 * sc);
          ctx.stroke();
        }
      }

      // 6. 2.5D City Polish Crosswalks (alternating signalized S-1/S-2, smart LED red carpet + solar D-6, school yellow-white P-10, classic D-6)
      if (isCity) {
        const crossIndex = Math.floor(distM / 420);
        const crossAnchorM = crossIndex * 420 + 260;
        const relM = crossAnchorM - distM;
        if (relM > 3 && relM < 135) {
          const p = 1 - relM / 135;
          const t = p * p;
          const cy = horizonY + (roadBaseY - horizonY) * t;
          const ccx = hx + (bx - hx) * t;
          const hw = topHalfW + (botHalfW - topHalfW) * t;
          const sc = 0.25 + t * 0.95;
          const variantMod = ((crossIndex % 4) + 4) % 4;
          const cwMode = variantMod === 0 ? 'signalized' : variantMod === 1 ? 'smart' : variantMod === 2 ? 'school' : 'classic';

          if (cwMode === 'smart') {
            ctx.fillStyle = 'rgba(220, 38, 38, 0.84)';
            ctx.fillRect(ccx - hw * 0.92, cy - 4.5 * sc, hw * 1.84, 11 * sc);
          }

          let sIdx = 0;
          for (let s = -4; s <= 4; s++) {
            const sx = ccx + (s / 5) * hw * 0.86;
            ctx.fillStyle = cwMode === 'school' && sIdx % 2 === 0 ? 'rgba(250, 204, 21, 0.95)' : 'rgba(248, 250, 252, 0.9)';
            ctx.fillRect(sx - 3 * sc, cy - 3 * sc, 6 * sc, 8 * sc);
            sIdx++;
          }

          const tx = ccx + hw * 1.12;
          ctx.fillStyle = '#475569';
          ctx.fillRect(tx - 2 * sc, cy - 52 * sc, 4 * sc, 52 * sc);

          if (cwMode === 'signalized') {
            ctx.fillStyle = '#facc15';
            ctx.fillRect(tx - 2.5 * sc, cy - 22 * sc, 5 * sc, 6 * sc);
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(tx - 8 * sc, cy - 54 * sc, 16 * sc, 34 * sc);
            ctx.fillStyle = currentLight === 'red' ? '#ef4444' : '#3f1d1d';
            ctx.beginPath();
            ctx.arc(tx, cy - 46 * sc, 3.5 * sc, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = currentLight === 'yellow' ? '#facc15' : '#423812';
            ctx.beginPath();
            ctx.arc(tx, cy - 37 * sc, 3.5 * sc, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = currentLight === 'green' ? '#22c55e' : '#14331d';
            ctx.beginPath();
            ctx.arc(tx, cy - 28 * sc, 3.5 * sc, 0, Math.PI * 2);
            ctx.fill();
            if (currentLight === 'red') {
              ctx.fillStyle = '#0f172a';
              ctx.fillRect(tx + 9 * sc, cy - 34 * sc, 12 * sc, 12 * sc);
              ctx.fillStyle = '#22c55e';
              ctx.font = `bold ${Math.max(8, Math.round(10 * sc))}px sans-serif`;
              ctx.fillText('→', tx + 11 * sc, cy - 24 * sc);
            }
          } else {
            ctx.fillStyle = '#eaff00';
            ctx.fillRect(tx - 9 * sc, cy - 50 * sc, 18 * sc, 18 * sc);
            ctx.fillStyle = '#1d4ed8';
            ctx.fillRect(tx - 6.5 * sc, cy - 47.5 * sc, 13 * sc, 13 * sc);
            if (cwMode === 'smart' || cwMode === 'school') {
              const blink = Math.floor(nowMs / 280) % 2 === 0;
              ctx.fillStyle = blink ? '#facc15' : '#422006';
              ctx.beginPath();
              ctx.arc(tx - 4 * sc, cy - 54 * sc, 2.6 * sc, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = !blink ? '#facc15' : '#422006';
              ctx.beginPath();
              ctx.arc(tx + 4 * sc, cy - 54 * sc, 2.6 * sc, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // 7. Scrolling 2.5D Polish Props
      const slotSpanM = 140;
      const baseIdx = Math.floor(distM / 35);
      for (let k = 4; k >= 0; k--) {
        const objIdx = baseIdx + k;
        const objDistM = objIdx * 35;
        const relM = objDistM - distM;
        if (relM < 2 || relM > slotSpanM) continue;
        const p = 1 - relM / slotSpanM;
        const t = p * p;
        const oy = horizonY + (roadBaseY - horizonY) * t;
        const ocx = hx + (bx - hx) * t;
        const hw = topHalfW + (botHalfW - topHalfW) * t;
        const sc = 0.24 + t * 0.96;

        if (objIdx % 3 === 0) {
          const px = ocx + hw * 1.12;
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(px - 2 * sc, oy - 16 * sc, 5 * sc, 16 * sc);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(px - 2 * sc, oy - 16 * sc, 5 * sc, 5 * sc);
          if (sc > 0.52) {
            ctx.fillStyle = '#0f172a';
            ctx.font = `bold ${Math.round(7 * sc)}px monospace`;
            ctx.fillText(`${(objDistM / 1000).toFixed(1)}`, px - 1 * sc, oy - 5 * sc);
          }
        }

        if (!isHighway) {
          for (const side of [-1, 1] as const) {
            const tx = ocx + side * hw * (isCity ? 1.48 : 1.38);
            ctx.fillStyle = '#78350f';
            ctx.fillRect(tx - 3 * sc, oy - 24 * sc, 6 * sc, 24 * sc);
            if (isVillage) {
              ctx.fillStyle = '#f8fafc';
              ctx.fillRect(tx - 3.3 * sc, oy - 14 * sc, 6.6 * sc, 5 * sc);
              ctx.fillStyle = '#dc2626';
              ctx.fillRect(tx - 3.3 * sc, oy - 12 * sc, 6.6 * sc, 1.5 * sc);
            }
            ctx.fillStyle = side < 0 ? '#15803d' : '#16a34a';
            ctx.beginPath();
            ctx.arc(tx, oy - 32 * sc, 14 * sc, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (isVillage && objIdx % 2 === 1) {
          const fx = ocx - hw * 1.75;
          ctx.fillStyle = '#92400e';
          ctx.fillRect(fx - 26 * sc, oy - 10 * sc, 52 * sc, 3 * sc);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(fx - 18 * sc, oy - 28 * sc, 34 * sc, 22 * sc);
          ctx.fillStyle = '#991b1b';
          ctx.beginPath();
          ctx.moveTo(fx - 21 * sc, oy - 28 * sc);
          ctx.lineTo(fx - 1 * sc, oy - 42 * sc);
          ctx.lineTo(fx + 19 * sc, oy - 28 * sc);
          ctx.closePath();
          ctx.fill();

          if (objIdx % 4 === 1 && sc > 0.36) {
            const sx = ocx + hw * 1.24;
            ctx.fillStyle = '#64748b';
            ctx.fillRect(sx, oy - 34 * sc, 2 * sc, 34 * sc);
            ctx.fillStyle = '#1d4ed8';
            ctx.fillRect(sx - 6 * sc, oy - 36 * sc, 16 * sc, 11 * sc);
            ctx.fillStyle = '#ffffff';
            ctx.font = `bold ${Math.round(7 * sc)}px sans-serif`;
            ctx.fillText('PKS', sx - 4 * sc, oy - 28 * sc);
          }
        }

        if (isCity && objIdx % 2 === 0) {
          const bxL = ocx - hw * 1.95;
          ctx.fillStyle = '#475569';
          ctx.fillRect(bxL - 28 * sc, oy - 54 * sc, 52 * sc, 54 * sc);
          ctx.fillStyle = atmo.isNight ? '#fde047' : '#bae6fd';
          for (let r = 0; r < 3; r++) {
            ctx.fillRect(bxL - 20 * sc, oy - (44 - r * 14) * sc, 8 * sc, 8 * sc);
            ctx.fillRect(bxL - 4 * sc, oy - (44 - r * 14) * sc, 8 * sc, 8 * sc);
          }
          const pxR = ocx + hw * 1.38;
          ctx.fillStyle = '#facc15';
          ctx.fillRect(pxR, oy - 18 * sc, 22 * sc, 18 * sc);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(pxR + 2 * sc, oy - 16 * sc, 18 * sc, 3 * sc);
        }

        if (objIdx % 4 === 2 && sc > 0.34) {
          const sx = ocx + hw * 1.15;
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(sx - 1 * sc, oy - 38 * sc, 2.2 * sc, 38 * sc);
          if (isHighway) {
            ctx.fillStyle = '#1d4ed8';
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = Math.max(1.2, 2 * sc);
            roundRect(ctx, sx - 13 * sc, oy - 42 * sc, 28 * sc, 16 * sc, 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = `bold ${Math.round(9 * sc)}px sans-serif`;
            ctx.fillText('A2', sx - 5 * sc, oy - 30 * sc);
          } else if (isNational) {
            ctx.fillStyle = '#facc15';
            ctx.fillRect(sx - 12 * sc, oy - 44 * sc, 26 * sc, 22 * sc);
            ctx.fillStyle = '#0f172a';
            ctx.font = `bold ${Math.round(6.5 * sc)}px sans-serif`;
            ctx.fillText('RADAR', sx - 10 * sc, oy - 31 * sc);
          } else if (isVillage) {
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = Math.max(1, 1.5 * sc);
            ctx.fillRect(sx - 15 * sc, oy - 40 * sc, 32 * sc, 16 * sc);
            ctx.strokeRect(sx - 15 * sc, oy - 40 * sc, 32 * sc, 16 * sc);
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(sx - 9 * sc, oy - 33 * sc, 6 * sc, 7 * sc);
            ctx.fillRect(sx - 2 * sc, oy - 36 * sc, 7 * sc, 10 * sc);
          } else {
            ctx.fillStyle = '#15803d';
            ctx.fillRect(sx - 16 * sc, oy - 40 * sc, 34 * sc, 14 * sc);
            ctx.fillStyle = '#ffffff';
            ctx.font = `bold ${Math.round(7.5 * sc)}px sans-serif`;
            ctx.fillText('CENTRUM', sx - 14 * sc, oy - 30 * sc);
          }
        }

        if (objIdx % 4 === 0 && sc > 0.3) {
          const sx = ocx + hw * 1.16;
          const signLimit = inRoadworks ? 70 : isHighway ? 120 : isNational ? 90 : 50;
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(sx - 1 * sc, oy - 36 * sc, 2.2 * sc, 36 * sc);
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = Math.max(1.5, 2.6 * sc);
          ctx.beginPath();
          ctx.arc(sx, oy - 38 * sc, 10 * sc, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.font = `bold ${Math.max(7, Math.round(8.5 * sc))}px monospace`;
          ctx.fillText(String(signLimit), sx - (signLimit >= 100 ? 7 : 5) * sc, oy - 35 * sc);
        }

        if (inRoadworks) {
          const rx = ocx - 4 * sc;
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(rx - 4 * sc, oy);
          ctx.lineTo(rx + 4 * sc, oy);
          ctx.lineTo(rx + 1.5 * sc, oy - 12 * sc);
          ctx.lineTo(rx - 1.5 * sc, oy - 12 * sc);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 7b. 2.5D Pedestrians on sidewalks reacting to the car
      if (!isHighway && (!isCity || cityPedestriansEnabledRef.current)) {
        draw25DPedestrians(
          ctx,
          pedestrians,
          hx,
          bx,
          horizonY,
          roadBaseY,
          topHalfW,
          botHalfW,
          nowMs,
          nowMs,
          false,
          { isNight: atmo.isNight, maxVisible: atmo.isNight ? 3 : 12 }
        );
      }

      // Matrix LED Extended Night Road Illumination in 2.5D Cockpit Camera
      const activeCar25 = carRef.current;
      const adas25 = getCarAdasCapabilities(activeCar25);
      if (atmo.isNight && engineRunningRef.current) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const reachT = adas25.hasMatrixLed ? 0.04 : 0.34;
        const reachY = horizonY + (roadBaseY - horizonY) * reachT;
        const reachW = (topHalfW + (botHalfW - topHalfW) * reachT) * (adas25.hasMatrixLed ? 1.45 : 0.9);
        const beamGrad = ctx.createLinearGradient(bx, roadBaseY, hx, reachY);
        if (adas25.hasMatrixLed) {
          beamGrad.addColorStop(0, 'rgba(224, 242, 254, 0.36)');
          beamGrad.addColorStop(0.6, 'rgba(186, 230, 253, 0.22)');
          beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        } else {
          beamGrad.addColorStop(0, 'rgba(254, 249, 195, 0.2)');
          beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
        }
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(bx - botHalfW * 0.85, roadBaseY);
        ctx.lineTo(bx + botHalfW * 0.85, roadBaseY);
        ctx.lineTo(hx + reachW, reachY);
        ctx.lineTo(hx - reachW, reachY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 8. 2.5D Perspective NPC Cars + Night Vision Red Thermal Outlines
      const sortedNpcs = [...npcs].sort((a, b) => b.relDistM - a.relDistM);
      for (const npc of sortedNpcs) {
        const maxVisM = atmo.isNight && adas25.hasNightVision ? 185 : 145;
        if (npc.relDistM <= 4 || npc.relDistM > maxVisM) continue;
        const p = 1 - npc.relDistM / maxVisM;
        const t = p * p;
        const ny = horizonY + (roadBaseY - horizonY) * t;
        const ncx = hx + (bx - hx) * t;
        const hw = topHalfW + (botHalfW - topHalfW) * t;
        const carX = ncx + npc.laneX * hw * 0.46;
        const sc = 0.22 + t * 1.15;
        const cw = 36 * sc;
        const ch = 22 * sc;

        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.fillRect(carX - cw * 0.52, ny - 2 * sc, cw * 1.04, 4 * sc);
        ctx.fillStyle = npc.paintHex;
        roundRect(ctx, carX - cw / 2, ny - ch, cw, ch, 4 * sc);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        roundRect(ctx, carX - cw * 0.36, ny - ch * 1.22, cw * 0.72, ch * 0.48, 3 * sc);
        ctx.fill();
        ctx.fillStyle = npc.lane === 'same' ? '#ef4444' : '#fef9c3';
        ctx.fillRect(carX - cw * 0.42, ny - ch * 0.45, cw * 0.18, ch * 0.2);
        ctx.fillRect(carX + cw * 0.24, ny - ch * 0.45, cw * 0.18, ch * 0.2);

        if (atmo.isNight && adas25.hasNightVision) {
          ctx.save();
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2;
          ctx.strokeRect(carX - cw * 0.6, ny - ch * 1.32, cw * 1.2, ch * 1.38);
          ctx.restore();
        }
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const simDt = dt;
      elapsedTotal += simDt;

      if (sportResponseSecRef.current > 0) {
        sportResponseSecRef.current = Math.max(0, sportResponseSecRef.current - dt);
      }
      if (hornHonkTimerRef.current > 0) {
        hornHonkTimerRef.current = Math.max(0, hornHonkTimerRef.current - dt);
      }
      if (popsBangsTimerSec > 0) {
        popsBangsTimerSec = Math.max(0, popsBangsTimerSec - dt);
      }

      let currentLight: 'green' | 'yellow' | 'red' | null = null;
      if (roadType === 'city') {
        const cycle = elapsedTotal % 15;
        currentLight = cycle < 9 ? 'green' : cycle < 11 ? 'yellow' : 'red';
      }

      const activeCar = carRef.current;
      const adas = getCarAdasCapabilities(activeCar);
      const atmoNow = getTimeAtmosphere();
      const zonePhase = ((worldDistanceM % 900) + 900) % 900;
      const inRoadworks = roadType !== 'village' && zonePhase >= 520 && zonePhase <= 660;
      const activeSpeedLimit = inRoadworks
        ? 70
        : roadType === 'highway'
        ? 120
        : roadType === 'national'
        ? 90
        : 50;

      const nextRadarAnchorM = Math.ceil(Math.max(10, worldDistanceM) / 560) * 560;
      const fotoradarDistM =
        roadType === 'national' || roadType === 'city'
          ? Math.max(0, nextRadarAnchorM - worldDistanceM)
          : null;

      const mode = activeModeRef.current;
      const gb = gearboxRef.current;
      const engOn = engineRunningRef.current;
      const fob = keyFobRef.current;
      const flapsOpen = exhaustFlapsOpenRef.current;
      const sportBoostMult = sportResponseSecRef.current > 0 ? 1.32 : 1.0;

      const baseCruiseKmh = cruiseSpeedRef.current;
      const inDriveway = worldDistanceM < 75;

      // 1. Multi-touch Steering Input stored in useRef (+ Continuous Autopilot Lane Keeping & Overtaking)
      const apActive = autopilotEnabledRef.current && !arrived && engOn && !fob.isLocked && (gb === 'D' || gb === 'S');
      const steerKeys = steerKeysRef.current;
      if (steerKeys.up && isParkedStopRef.current && !arrived && gb !== 'P' && !fob.isLocked && engOn) {
        isParkedStopRef.current = false;
        setIsParkedStop(false);
      }

      const aheadRight = npcs
        .filter((n) => n.lane === 'same' && n.relDistM > 0 && n.relDistM < 88)
        .sort((a, b) => a.relDistM - b.relDistM)[0];

      let apSteerInput = 0;
      let apTargetLaneX = 1.0;
      if (apActive) {
        const passingSameCar = npcs.some(
          (n) => n.lane === 'same' && n.relDistM > -14 && n.relDistM < 28 && playerLaneX < 0.1
        );
        const oncomingCloseForPass = npcs.some(
          (n) => n.lane === 'oncoming' && n.relDistM > -25 && n.relDistM < 130
        );
        const shouldOvertake =
          Boolean(
            aheadRight &&
              aheadRight.relDistM < 64 &&
              aheadRight.speedKmh + 6 < Math.min(baseCruiseKmh, activeSpeedLimit) &&
              !inRoadworks &&
              !inDriveway &&
              roadType !== 'city' &&
              !oncomingCloseForPass
          ) ||
          (passingSameCar && !oncomingCloseForPass);
        apTargetLaneX = shouldOvertake ? -0.95 : 1.0;
        const apLaneErr = apTargetLaneX - playerLaneX;
        if (Math.abs(apLaneErr) > 0.04) {
          apSteerInput = clampVal(apLaneErr * 1.45, -0.78, 0.78);
        }
      }

      const manualRawSteer = (steerKeys.right ? 1 : 0) - (steerKeys.left ? 1 : 0);
      const rawSteerInput = manualRawSteer !== 0 ? manualRawSteer : apSteerInput;
      const steerSensitivity = mode.steerMult;
      wheelSteer += (rawSteerInput - wheelSteer) * Math.min(1, dt * 13 * steerSensitivity);
      wheelSteerRadRef.current = wheelSteer * 0.58;

      // 2. Gearbox (P, R, N, D, S) + Longitudinal Speed Physics (Real torque/mass/gears/traction)
      const activePhysSpec = resolveVehiclePhysicsSpec({ car: activeCar });
      let desiredKmh = 0;
      if (!engOn || fob.isLocked || arrived || gb === 'P' || gb === 'N' || isParkedStopRef.current) {
        desiredKmh = 0;
      } else if (gb === 'R') {
        if (steerKeys.up && !steerKeys.down) {
          desiredKmh = -32;
        } else {
          desiredKmh = 0;
        }
      } else {
        desiredKmh = inDriveway
          ? Math.min(baseCruiseKmh, 42)
          : Math.min(activePhysSpec.computedTopSpeedKmh, baseCruiseKmh * (gb === 'S' ? 1.08 : 1.0));

        if (apActive) {
          desiredKmh = Math.min(desiredKmh, activeSpeedLimit);
          if (fotoradarDistM !== null && fotoradarDistM <= 240) {
            desiredKmh = Math.min(desiredKmh, activeSpeedLimit);
          }
          if (roadType === 'city' && currentLight === 'red' && !inDriveway) {
            desiredKmh = 0;
          }
        }

        if (steerKeys.up && !arrived) {
          desiredKmh = activePhysSpec.computedTopSpeedKmh;
        } else if (steerKeys.down) {
          desiredKmh = 0;
        }

        if (
          adas.hasIsaTsr &&
          fotoradarDistM !== null &&
          fotoradarDistM <= 220 &&
          !steerKeys.up &&
          desiredKmh > activeSpeedLimit
        ) {
          desiredKmh = activeSpeedLimit;
        }

        if (roadType === 'city' && currentLight === 'red' && !inDriveway && !steerKeys.up) {
          desiredKmh = apActive ? 0 : Math.min(desiredKmh, 10);
        }
      }

      let accActive = apActive;
      let fcwWarning = false;
      let evasiveActive = false;

      if (aheadRight && (gb === 'D' || gb === 'S') && !isParkedStopRef.current && playerLaneX > 0.15) {
        accActive = true;
        if (aheadRight.relDistM < 25) {
          fcwWarning = adas.hasFcw || adas.hasAebBraking || apActive;
          const oncomingClose = npcs.some(
            (n) => n.lane === 'oncoming' && n.relDistM > -20 && n.relDistM < 95
          );
          if ((adas.hasEvasiveSteer || apActive) && !oncomingClose && speedMs * 3.6 > aheadRight.speedKmh + 10) {
            evasiveActive = true;
            playerLaneX = Math.max(-1.0, playerLaneX - 2.4 * dt);
          } else if (adas.hasAebBraking || apActive) {
            desiredKmh = Math.min(desiredKmh, Math.max(12, aheadRight.speedKmh - 12));
          } else {
            desiredKmh = Math.min(desiredKmh, Math.max(18, aheadRight.speedKmh - 6));
          }
        } else if (aheadRight.relDistM < (adas.hasAccStopGo || apActive ? 68 : 54)) {
          desiredKmh = Math.min(desiredKmh, aheadRight.speedKmh);
        }
      }

      if (targetDistanceKm !== null && worldDistanceM / 1000 >= targetDistanceKm) {
        arrived = true;
        desiredKmh = 0;
        if (autopilotEnabledRef.current) {
          autopilotEnabledRef.current = false;
          setAutopilotEnabled(false);
        }
      }

      const curKmh = speedMs * 3.6;
      const targetSpeedMs = desiredKmh / 3.6;
      const isBrake =
        arrived ||
        gb === 'P' ||
        isParkedStopRef.current ||
        steerKeys.down ||
        fcwWarning ||
        (gb !== 'R' && targetSpeedMs < speedMs - 1.2);

      const simDriveStyle: DriveStyleMode =
        gb === 'S'
          ? 'sport'
          : mode.style === 'sport'
            ? 'sport'
            : mode.style === 'eco'
              ? 'eco'
              : 'normal';

      let simThrottle = 0;
      let simBrake = 0;
      if (arrived || gb === 'P' || gb === 'N' || !engOn || fob.isLocked || isParkedStopRef.current) {
        simThrottle = gb === 'P' || gb === 'N' ? (steerKeys.up && !fob.isLocked && engOn ? 1.0 : 0) : 0;
        simBrake = gb === 'P' || steerKeys.down || arrived || isParkedStopRef.current ? 1.0 : 0;
      } else if (gb === 'R') {
        if (steerKeys.up && !steerKeys.down) simThrottle = 0.85;
        if (steerKeys.down) simBrake = 1.0;
      } else if (steerKeys.down) {
        simBrake = 1.0;
      } else if (fcwWarning && (adas.hasAebBraking || apActive)) {
        simBrake = 1.0;
      } else if (steerKeys.up && !arrived) {
        simThrottle = 1.0;
        if (curKmh > desiredKmh + 3) {
          simThrottle = 0;
          simBrake = clampVal((curKmh - desiredKmh) / 35, 0.15, 0.75);
        }
      } else if (curKmh < desiredKmh - 0.5) {
        simThrottle = clampVal((desiredKmh - curKmh) * 0.085, 0.08, 0.72);
      } else if (curKmh > desiredKmh + 3) {
        simBrake = clampVal((curKmh - desiredKmh) / 28, 0.15, 0.85);
      }

      const techNow = activeCar.techPct ?? 100;
      const dmgDisabled = Boolean(activeCar.damageState?.engineDisabled || activeCar.damageState?.immobilized);
      const limpMult = techNow < 45 ? Math.max(0.45, Math.min(0.8, 0.45 + (techNow / 100) * 0.45)) : 1.0;

      const physSteps = Math.max(1, Math.min(4, Math.ceil(simDt / 0.025)));
      const stepDt = simDt / physSteps;
      for (let ps = 0; ps < physSteps; ps++) {
        stepVehicleLongitudinalPhysics(
          physSim,
          activePhysSpec,
          {
            throttle: dmgDisabled ? 0 : simThrottle,
            brake: dmgDisabled ? 1 : simBrake,
            handbrake: dmgDisabled || gb === 'P' || isParkedStopRef.current,
            selector: gb,
            engineRunning: engOn && !fob.isLocked && !dmgDisabled,
            driveStyle: simDriveStyle,
            shiftRpmFactor: mode.shiftRpmFactor,
            fuelPowerMult: (activeCar.fuelQuality === 'premium' ? 1.05 : 1.0) * limpMult,
            externalSpeedCapKmh:
              gb === 'D' || gb === 'S'
                ? Math.max(10, desiredKmh * (techNow < 45 ? 0.68 : 1.0))
                : activePhysSpec.computedTopSpeedKmh * (techNow < 45 ? 0.68 : 1.0),
          },
          stepDt
        );
      }
      speedMs = physSim.speedMs;

      // 3. Proportional Speed-Based Turning Physics (Vehicle Heading Angle & Lateral Position)
      const speedKmh = speedMs * 3.6;
      const absSpeedKmh = Math.abs(speedKmh);

      // The vehicle NEVER rotates in place when stationary (absSpeedKmh < 0.5)!
      // When reversing in R (speedMs < 0), turning naturally steers in the opposite direction.
      if (absSpeedKmh >= 0.5) {
        const speedTurnFactor = Math.min(1.25, absSpeedKmh / 34);
        const highSpeedDamp =
          absSpeedKmh <= 45
            ? 1.0
            : clampVal(1 / (1 + Math.pow((absSpeedKmh - 45) / 95, 1.35)), 0.3, 1.0);
        const reverseSign = speedMs < 0 ? -1 : 1;
        if (Math.abs(wheelSteer) > 0.015) {
          carHeadingRad = clampVal(
            carHeadingRad +
              wheelSteer * reverseSign * 1.45 * speedTurnFactor * highSpeedDamp * steerSensitivity * dt,
            -0.58,
            0.58
          );
        } else {
          // Smoothly align car heading back along the road when steering wheel is centered
          const alignRate = Math.min(1, dt * (2.6 + speedTurnFactor * 1.8));
          carHeadingRad += (0 - carHeadingRad) * alignRate;
        }

        // Lateral motion across the 2-lane road driven by carHeadingRad and speed
        const lateralDelta =
          (Math.sin(carHeadingRad) * Math.abs(speedMs) * 0.24 +
            wheelSteer * reverseSign * 1.35 * speedTurnFactor * highSpeedDamp) *
          dt;
        playerLaneX = clampVal(playerLaneX + lateralDelta, -1.32, 1.32);

        // Gentle LKA / Highway Assist / Autopilot centering when not actively steering
        if (
          Math.abs(wheelSteer) <= 0.015 &&
          (adas.hasLaneAssist || adas.hasHighwayAssist || apActive) &&
          !evasiveActive &&
          speedKmh > 20
        ) {
          const targetCenter = apActive ? apTargetLaneX : playerLaneX < -0.25 ? -1.0 : 1.0;
          const centerStrength = apActive || adas.hasHighwayAssist ? 1.85 : 1.05;
          playerLaneX += (targetCenter - playerLaneX) * Math.min(1, dt * centerStrength);
        }
      }

      // Auto turn-signal: steering left/right for >= 1.5s engages signal, blinks 2.0s after straightening, and returns to 0
      {
        const steerTracker = steerAutoTurnSignalRef.current;
        const steerDirVal = manualRawSteer !== 0 ? manualRawSteer : wheelSteer;
        const curSteerDir: 'left' | 'right' | null =
          steerDirVal <= -0.25 ? 'left' : steerDirVal >= 0.25 ? 'right' : null;
        if (curSteerDir !== null) {
          if (steerTracker.steerHoldDir === curSteerDir) {
            steerTracker.steerHoldSec += dt;
          } else {
            steerTracker.steerHoldDir = curSteerDir;
            steerTracker.steerHoldSec = dt;
          }
          if (steerTracker.steerHoldSec >= 1.5 && !hazardLightsRef.current) {
            if (turnSignalRef.current !== curSteerDir) {
              turnSignalRef.current = curSteerDir;
              setTurnSignal(curSteerDir);
              playLiveSfx('blinker_switch');
            }
            steerTracker.postSteerTimerDir = curSteerDir;
            steerTracker.postSteerRemainingSec = 2.0;
          }
        } else {
          steerTracker.steerHoldDir = null;
          steerTracker.steerHoldSec = 0;
        }
        if (steerTracker.postSteerTimerDir !== null) {
          if (hazardLightsRef.current || turnSignalRef.current !== steerTracker.postSteerTimerDir) {
            steerTracker.postSteerTimerDir = null;
            steerTracker.postSteerRemainingSec = 0;
          } else if (curSteerDir !== steerTracker.postSteerTimerDir) {
            steerTracker.postSteerRemainingSec -= dt;
            if (steerTracker.postSteerRemainingSec <= 0) {
              turnSignalRef.current = null;
              setTurnSignal(null);
              steerTracker.postSteerTimerDir = null;
              steerTracker.postSteerRemainingSec = 0;
              playLiveSfx('blinker_switch');
            }
          }
        }
      }

      carHeadingRadRef.current = carHeadingRad;
      playerLaneXRef.current = playerLaneX;

      const dz = speedMs * simDt;
      worldDistanceM = Math.max(0, worldDistanceM + dz);
      worldDistanceMRef.current = worldDistanceM;

      // 4. Engine RPM, Real Simulated Gear Shifts, Stationary Revving in P/N, and Exhaust Pops & Bangs
      const gearNum = physSim.gearNum;
      currentRpm = Math.round(physSim.rpm);

      if (engOn && (gb === 'P' || gb === 'N')) {
        if (steerKeys.up && !fob.isLocked && now - lastRevAudioMs > 180) {
          lastRevAudioMs = now;
          playEngineRevAudio(currentRpm, maxRpm, flapsOpen);
        } else if (prevGasPressed && !steerKeys.up && currentRpm > 3200 && flapsOpen && now - lastPopsAudioMs > 420) {
          lastPopsAudioMs = now;
          popsBangsTimerSec = 0.85;
          playExhaustPopsAndBangsAudio(1.0);
        }
      } else if (engOn && prevGasPressed && !steerKeys.up && currentRpm > 3900 && flapsOpen && now - lastPopsAudioMs > 500) {
        lastPopsAudioMs = now;
        popsBangsTimerSec = 0.78;
        playExhaustPopsAndBangsAudio(0.9);
      }
      prevGasPressed = steerKeys.up;

      // Engine Temperature (°C): warms up toward 90°C, rises up to 103°C under high RPM / Sport mode
      const targetTempC = !engOn
        ? 45
        : 88 + (currentRpm / maxRpm) * 12 + (mode.style === 'sport' ? 3 : 0);
      engineTempC += (targetTempC - engineTempC) * Math.min(1, dt * 0.45);

      // 5. Update Sidewalk Pedestrians & their reactions to the player's car
      const revvingLoud =
        engOn &&
        ((gb === 'P' || gb === 'N') && steerKeys.up && currentRpm > 3200) ||
        (flapsOpen && currentRpm > 4500);
      stepSidewalkPedestrians(pedestrians, simDt, {
        playerSpeedKmh: speedKmh,
        playerLaneX,
        isSportsOrLuxuryCar: brandModeSystem.isSportsOrLuxury,
        revvingLoud,
        popsBangsActive: popsBangsTimerSec > 0.05,
        hornHonked: hornHonkTimerRef.current > 0.05,
      });

      // BSM (Blind Spot Monitoring) left/right proximity check
      const bsmLeft = npcs.some(
        (n) => n.laneX < playerLaneX - 0.35 && n.relDistM > -22 && n.relDistM < 26
      );
      const bsmRight = npcs.some(
        (n) => n.laneX > playerLaneX + 0.35 && n.relDistM > -22 && n.relDistM < 26
      );

      // Night Vision thermal targets list for cockpit HUD & gauges
      const nightVisionTargets: NightVisionTarget[] = [];
      if (adas.hasNightVision) {
        const hazardAnchorM = Math.floor(worldDistanceM / 280) * 280 + 190;
        const hazardRelM = hazardAnchorM - worldDistanceM;
        if (hazardRelM > 5 && hazardRelM < 165) {
          nightVisionTargets.push({
            id: `nv_hazard_${hazardAnchorM}`,
            label: roadType === 'city' ? 'PIESZY' : 'SARNA (LAS)',
            distM: hazardRelM,
            relX: 0.65,
            kind: roadType === 'city' ? 'pedestrian' : 'animal',
          });
        }
        for (const n of npcs) {
          if (n.relDistM > 6 && n.relDistM < 170) {
            nightVisionTargets.push({
              id: n.id,
              label: n.lane === 'oncoming' ? 'NADJEŻDŻAJĄCY' : 'POJAZD PRZED TOBĄ',
              distM: n.relDistM,
              relX: (n.laneX - playerLaneX) * 0.45,
              kind: 'vehicle',
            });
          }
        }
      }

      // Update NPC cars
      for (let i = npcs.length - 1; i >= 0; i--) {
        const npc = npcs[i];
        const relMps =
          npc.lane === 'same'
            ? (speedKmh - npc.speedKmh) / 3.6
            : (speedKmh + npc.speedKmh) / 3.6;
        npc.relDistM -= relMps * simDt;

        if (npc.lane === 'same' && playerLaneX > 0.15 && npc.relDistM > 0 && npc.relDistM < 19) {
          npc.relDistM = 19;
          npc.speedKmh = Math.max(npc.speedKmh, speedKmh);
        }

        if (npc.relDistM < -45 || npc.relDistM > 290) {
          npcs.splice(i, 1);
        }
      }

      nextNpcSpawnSec -= simDt;
      if (nextNpcSpawnSec <= 0 && npcs.length < 6) {
        nextNpcSpawnSec = 1.8 + Math.random() * 2.0;
        const lane: 'same' | 'oncoming' = Math.random() < 0.54 ? 'oncoming' : 'same';
        const laneX = lane === 'oncoming' ? -1 : 1;
        const tooClose = npcs.some((n) => n.lane === lane && n.relDistM > 150);
        if (!tooClose) {
          const cls = NPC_CLASSES[Math.floor(Math.random() * NPC_CLASSES.length)];
          npcs.push({
            id: `td_npc_${Math.random().toString(36).slice(2, 8)}`,
            lane,
            laneX,
            relDistM: 220 + Math.random() * 35,
            speedKmh: lane === 'same' ? 48 + Math.random() * 24 : 58 + Math.random() * 24,
            length: cls === 'suv' ? 82 : cls === 'compact' ? 68 : 76,
            width: cls === 'suv' ? 38 : 34,
            paintHex: NPC_COLORS[Math.floor(Math.random() * NPC_COLORS.length)],
            carClass: cls,
          });
        }
      }

      // Fuel burn increases with mode.fuelBurnMult, high RPM, and stationary revving
      const baseL100 = 5.8 + (activeCar.config.hp / 100) * 1.45;
      const rpmFuelFactor = 0.75 + (currentRpm / maxRpm) * 0.65;
      const revStationaryBurn =
        engOn && (gb === 'P' || gb === 'N') && steerKeys.up ? 0.00055 * simDt * mode.fuelBurnMult : 0;
      fuelLiters +=
        (Math.abs(dz) / 1000) * ((baseL100 * mode.fuelBurnMult * rpmFuelFactor) / 100) +
        revStationaryBurn;

      const hasLicenseNow = hasDrivingLicenseRef.current;
      if (!hasLicenseNow && dz > 0) {
        const stressPerKm = baseCruiseKmh <= 55 ? 8 : baseCruiseKmh > 90 ? 26 : 17;
        liveStress = Math.min(100, liveStress + (dz / 1000) * stressPerKm);
      }

      if (!patrolChecked && worldDistanceM >= 950) {
        patrolChecked = true;
        if (saveRef.current && !finishedRef.current) {
          const impaired = getDrivingImpairedPatrolCheckRisk(saveRef.current, baseCruiseKmh);
          if (
            impaired.activeStopReason &&
            impaired.effectiveStopChance > 0 &&
            Math.random() < impaired.effectiveStopChance
          ) {
            finishedRef.current = true;
            carRadioAudio.stopAll();
            onFinishTripRef.current({
              distanceKm: Number((worldDistanceM / 1000).toFixed(2)),
              fuelLiters: Number(fuelLiters.toFixed(2)),
              fuelCostPln: Math.round(fuelLiters * FUEL_PRICE_PLN * 100) / 100,
              arrived: false,
              destination,
              roadType,
              stressAfter: Math.round(liveStress),
              policeStopImpairedReason: impaired.activeStopReason,
              measuredSpeedKmh: Math.round(absSpeedKmh),
            });
            return;
          }
        }
        if (!hasLicenseNow) {
          const chance = getUnlicensedTripCheckChance(baseCruiseKmh);
          if (Math.random() < chance && !finishedRef.current) {
            finishedRef.current = true;
            carRadioAudio.stopAll();
            onFinishTripRef.current({
              distanceKm: Number((worldDistanceM / 1000).toFixed(2)),
              fuelLiters: Number(fuelLiters.toFixed(2)),
              fuelCostPln: Math.round(fuelLiters * FUEL_PRICE_PLN * 100) / 100,
              arrived: false,
              destination,
              roadType,
              stressAfter: Math.round(liveStress),
              policeStopNoLicense: true,
              measuredSpeedKmh: Math.round(absSpeedKmh),
            });
            return;
          }
        }
      }

      const tremor = liveStress > 80 && absSpeedKmh > 10 ? Math.sin(now / 48) * 0.16 : 0;

      const canvas = canvasRef.current;
      const viewport = viewportRef.current;
      if (canvas && viewport) {
        const w = viewport.clientWidth || window.innerWidth;
        const h = viewport.clientHeight || window.innerHeight;
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (cameraModeRef.current === 'cockpit_pov') {
            drawCockpit25DRoad(
              ctx,
              w,
              h,
              worldDistanceM,
              playerLaneX,
              wheelSteer,
              carHeadingRad,
              now,
              currentLight
            );
          } else {
            drawTopDown2DRoad(
              ctx,
              w,
              h,
              worldDistanceM,
              speedKmh,
              tremor,
              playerLaneX,
              wheelSteer,
              now,
              isBrake,
              accActive,
              currentLight
            );
          }
        }
      }

      uiTimer += dt;
      if (uiTimer >= 0.06) {
        uiTimer = 0;
        const distKm = worldDistanceM / 1000;
        const remKm = targetDistanceKm !== null ? Math.max(0, targetDistanceKm - distKm) : null;

        let displayGearLabel: string = gb;
        if (gb === 'D' || gb === 'S') {
          displayGearLabel = `${gb}${gearNum}`;
        }

        setSportResponseRemainingSec(sportResponseSecRef.current);
        setDriverStress(Math.round(liveStress));
        latestResultRef.current = {
          distanceKm: Number(distKm.toFixed(2)),
          fuelLiters: Number(fuelLiters.toFixed(2)),
          fuelCostPln: Math.round(fuelLiters * FUEL_PRICE_PLN * 100) / 100,
          arrived,
          destination,
          roadType,
          stressAfter: Math.round(liveStress),
        };

        setTelemetry({
          speedKmh,
          rpm: Math.min(maxRpm, Math.max(0, currentRpm)),
          maxRpm,
          gear: displayGearLabel,
          steerAngleDeg: Math.round(wheelSteer * 52 + tremor * 14),
          distanceKm: distKm,
          remainingKm: remKm,
          fuelLiters,
          engineTempC: Math.round(engineTempC),
          popsBangsActive: popsBangsTimerSec > 0.05,
          phase: inDriveway ? 'driveway' : 'road',
          phaseLabel: arrived
            ? `Dotarłeś: ${destinationLabel}`
            : inDriveway
              ? 'Wyjazd z podjazdu'
              : roadType === 'city'
                ? 'Polskie miasto'
                : roadType === 'national'
                  ? 'Droga krajowa DK'
                  : roadType === 'village'
                    ? 'Polska wieś'
                    : 'Droga ekspresowa / Autostrada',
          trafficLight: currentLight,
          arrived,
          laneShiftX: playerLaneX - 1 + tremor,
          speedLimitKmh: activeSpeedLimit,
          isNight: atmoNow.isNight,
          bsmLeft,
          bsmRight,
          fcwWarning,
          evasiveActive,
          fotoradarAheadM: fotoradarDistM,
          nightVisionTargets,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    tick();
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
    };
  }, [car.id, destination, destinationLabel, roadType, targetDistanceKm, brandModeSystem.isSportsOrLuxury]);

  const handleComplete = (forceArrived = false) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    carRadioAudio.stopAll();
    const base = latestResultRef.current;
    onFinishTripRef.current({
      ...base,
      arrived: forceArrived || base.arrived,
    });
  };

  const progressPct =
    targetDistanceKm !== null
      ? Math.min(100, Math.round((telemetry.distanceKm / targetDistanceKm) * 100))
      : 0;
  const baseFuelPct = typeof car.fuelPct === 'number' ? car.fuelPct : 100;
  const fuelPct = Math.max(1, Math.min(100, Math.round(baseFuelPct - telemetry.fuelLiters * 1.8)));
  const impairedHudRisk = save ? getDrivingImpairedPatrolCheckRisk(save, cruiseSpeedKmh) : null;
  const activeAdas = getCarAdasCapabilities(car);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white select-none overflow-hidden">
      {/* 1. TOP STATUS BAR (Compact, 1-2 rows, zero overlap with road) */}
      <header className="shrink-0 z-30 border-b border-white/[0.08] bg-[#0e121a]/95 backdrop-blur-xl px-3 py-1.5 space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          {/* Camera Switch: Ptaka / Kokpit + Radio + Phone Charging */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex rounded-lg border border-white/[0.12] bg-[#090c11] p-0.5 text-xs font-bold shrink-0 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)]">
              <button
                type="button"
                onClick={() => setCameraMode('exterior_2d')}
                className={`h-7 inline-flex items-center gap-1.5 rounded-md px-2.5 transition-all duration-150 active:scale-[0.96] cursor-pointer whitespace-nowrap ${
                  cameraMode === 'exterior_2d'
                    ? 'bg-blue-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                    : 'text-slate-300 hover:text-white hover:bg-[#161b25]'
                }`}
              >
                <Satellite className="w-3.5 h-3.5 shrink-0" />
                <span>Ptaka</span>
              </button>
              <button
                type="button"
                onClick={() => setCameraMode('cockpit_pov')}
                className={`h-7 inline-flex items-center gap-1.5 rounded-md px-2.5 transition-all duration-150 active:scale-[0.96] cursor-pointer whitespace-nowrap ${
                  cameraMode === 'cockpit_pov'
                    ? 'bg-blue-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                    : 'text-slate-300 hover:text-white hover:bg-[#161b25]'
                }`}
              >
                <Camera className="w-3.5 h-3.5 shrink-0" />
                <span>Kokpit</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!radioPlaying) {
                  setRadioPlaying(true);
                } else {
                  const nextIdx = (radioStationIdx + 1) % (activeStations.length + 1);
                  if (nextIdx === activeStations.length) {
                    setRadioPlaying(false);
                  } else {
                    setRadioStationIdx(nextIdx);
                  }
                }
              }}
              aria-pressed={radioPlaying}
              className={`h-8 inline-flex items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold whitespace-nowrap cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all duration-150 active:scale-[0.96] ${
                radioPlaying
                  ? 'border-sky-400/55 bg-[#142235] text-sky-100'
                  : 'border-white/[0.11] bg-[#161b25] text-slate-200 hover:bg-[#1e2533]'
              }`}
            >
              <Radio className={`w-3.5 h-3.5 shrink-0 ${radioPlaying ? 'text-sky-400' : 'text-slate-400'}`} />
              <span>{radioPlaying ? currentStation.label : 'Radio'}</span>
            </button>

            {onSetTimeSpeed && (
              <div className="inline-flex rounded-lg border border-white/[0.12] bg-[#090c11] p-0.5 text-xs font-bold shrink-0 items-center gap-0.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)]">
                <Clock className="w-3 h-3 text-slate-400 mx-1 shrink-0" />
                {[1, 2, 3, 5].map((spd) => {
                  const currentSpd = clampTimeSpeed(timeSpeed);
                  const isActive = currentSpd === spd;
                  return (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => onSetTimeSpeed(spd)}
                      className={`h-7 rounded-md px-2 font-mono text-[11px] font-bold transition-all duration-150 active:scale-[0.95] cursor-pointer ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                          : 'text-slate-300 hover:text-white hover:bg-[#161b25]'
                      }`}
                    >
                      {spd}x
                    </button>
                  );
                })}
              </div>
            )}

            {onToggleCarCharging && (
              <button
                type="button"
                onClick={onToggleCarCharging}
                aria-pressed={isCarCharging}
                className={`h-8 inline-flex items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold whitespace-nowrap cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all duration-150 active:scale-[0.96] ${
                  isCarCharging
                    ? 'border-emerald-400/55 bg-[#11221b] text-emerald-100'
                    : 'border-white/[0.11] bg-[#161b25] text-emerald-200 hover:bg-[#1e2533]'
                }`}
              >
                {isCarCharging ? (
                  <BatteryCharging className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <Plug className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                )}
                <span className="font-mono tabular-nums">
                  {Math.round(phoneBatteryPct)}%
                </span>
              </button>
            )}
          </div>

          {/* Central Telemetry Badges */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {activeAdas.hasIsaTsr && (
              <div
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-[9.5px] font-bold ${
                  Math.abs(telemetry.speedKmh) > telemetry.speedLimitKmh + 2
                    ? 'border-rose-500/75 bg-[#2a1219] text-rose-200'
                    : 'border-emerald-500/45 bg-[#151a24] text-emerald-300'
                }`}
                title="TSR + ISA: Rozpoznawanie polskich znaków i ochrona przed fotoradarem"
              >
                <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-white border border-red-600 text-[7px] font-black text-slate-950">
                  {telemetry.speedLimitKmh}
                </span>
                <span>
                  {Math.abs(telemetry.speedKmh) > telemetry.speedLimitKmh + 2
                    ? 'LIMIT!'
                    : telemetry.fotoradarAheadM !== null && telemetry.fotoradarAheadM <= 260
                    ? `Radar ${Math.round(telemetry.fotoradarAheadM)}m`
                    : 'ISA'}
                </span>
              </div>
            )}

            {activeAdas.hasBsm && (telemetry.bsmLeft || telemetry.bsmRight) && (
              <div className="inline-flex items-center gap-1 rounded-lg border border-amber-400 bg-amber-950/90 px-2 py-1 text-[11px] font-mono font-bold text-amber-300 animate-pulse">
                <span>▲ BSM ({telemetry.bsmLeft ? 'L' : 'P'})</span>
              </div>
            )}

            {activeAdas.hasNightSafetyPkg && telemetry.isNight && (
              <div className="inline-flex items-center gap-1 rounded-lg border border-red-500/70 bg-red-950/85 px-2 py-1 text-[11px] font-mono font-bold text-red-200">
                <ShieldCheck className="w-3.5 h-3.5 text-red-400 shrink-0" />
                <span>MATRIX LED + NIGHT IR</span>
              </div>
            )}

            <div
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-bold ${
                driverStress >= 80
                  ? 'border-rose-500/80 bg-[#2a1219] text-rose-200 animate-pulse'
                  : 'border-white/[0.1] bg-[#151a24] text-amber-300'
              }`}
            >
              <span>Stres: {driverStress}%</span>
            </div>

            {!hasDrivingLicense && (
              <div className="inline-flex items-center gap-1 rounded-lg border border-amber-500/55 bg-amber-950/90 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Brak Kat. B</span>
              </div>
            )}

            {roadType === 'city' && (
              <button
                type="button"
                onClick={() => setCityPedestriansEnabled((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-bold cursor-pointer transition-colors ${
                  cityPedestriansEnabled
                    ? 'border-sky-400/50 bg-sky-950/75 text-sky-200 hover:bg-sky-900/80'
                    : 'border-slate-600 bg-slate-800/85 text-slate-400 hover:bg-slate-700'
                }`}
                title="Włącz/wyłącz pieszych i dzieci w mieście"
              >
                <span>🚶 Piesi: {cityPedestriansEnabled ? 'WŁ' : 'WYŁ'}</span>
              </button>
            )}

            {typeof testDriveRemainingSec === 'number' && (
              <div
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-[11px] font-mono font-bold tabular-nums ${
                  testDriveRemainingSec <= 30
                    ? 'border-rose-400/70 bg-rose-950/85 text-rose-200'
                    : 'border-amber-400/60 bg-amber-950/80 text-amber-200'
                }`}
                title="Pozostały czas jazdy próbnej autem z salonu"
              >
                <Timer className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Jazda próbna {String(Math.floor(Math.max(0, testDriveRemainingSec) / 60)).padStart(2, '0')}:
                  {String(Math.max(0, testDriveRemainingSec) % 60).padStart(2, '0')}
                </span>
                {typeof testDriveTotalSec === 'number' && testDriveTotalSec > 0 && (
                  <span className="hidden sm:inline-block h-1.5 w-10 rounded-full bg-black/40 overflow-hidden">
                    <span
                      className={`block h-full transition-all duration-300 ${
                        testDriveRemainingSec <= 30 ? 'bg-rose-400' : 'bg-amber-400'
                      }`}
                      style={{
                        width: `${Math.max(0, Math.min(100, (testDriveRemainingSec / testDriveTotalSec) * 100))}%`,
                      }}
                    />
                  </span>
                )}
              </div>
            )}

            <div className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#151a24] px-2.5 py-0.5 text-[11px]">
              <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="font-mono font-bold text-slate-200 tabular-nums">
                {formatGameTime(currentTimeMinutes)}
              </span>
              <span className="font-mono text-[10px] font-bold text-amber-300">· 1x</span>
            </div>
          </div>

          {/* Top-Right Exit Button */}
          <button
            type="button"
            onClick={() => handleComplete(false)}
            className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-orange-300/45 bg-gradient-to-b from-orange-500 to-orange-600 hover:from-orange-400 hover:to-orange-500 px-3 text-xs font-extrabold text-white shadow-sm cursor-pointer whitespace-nowrap shrink-0 transition-all active:scale-[0.97]"
          >
            <X className="w-3.5 h-3.5 shrink-0" />
            <span>Zakończ</span>
          </button>
        </div>

        {/* Route Progress Row */}
        <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-0.5 text-[11px]">
          <Navigation className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="font-semibold text-slate-200 truncate">
            Cel: {destinationLabel}
          </span>
          {targetDistanceKm !== null ? (
            <>
              <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden min-w-[50px]">
                <div
                  className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="font-mono font-bold text-sky-400 tabular-nums shrink-0">
                {progressPct}%
              </span>
            </>
          ) : (
            <span className="ml-auto font-mono text-slate-300 tabular-nums">
              {telemetry.distanceKm.toFixed(2)} km · {telemetry.fuelLiters.toFixed(2)} L
            </span>
          )}
        </div>
      </header>

      {/* 2. CENTER VIEWPORT (100% Dedicated to 2D Top-Down / 2.5D Road, Key Fob & Cockpit Overlay) */}
      <div ref={viewportRef} className="relative flex-1 min-h-0 w-full overflow-hidden bg-slate-950">
        <canvas
          ref={canvasRef}
          className="pointer-events-none block w-full h-full"
        />

        {/* Unified Transparent Brand/Older Key Fob HUD */}
        <CarKeyFobHud
          car={{ ...carWithKey, keyProfile: effectiveKeyProfile }}
          settings={effectiveKeySettings}
          onUpdateSettings={(nextSettings) => {
            setLocalKeySettings(nextSettings);
            if (saveRef.current && onUpdateSave) {
              onUpdateSave({
                ...saveRef.current,
                carKeySettings: nextSettings,
              });
            }
          }}
          onUpdateCarKey={(updatedProfile) => {
            setLocalKeyProfile(updatedProfile);
            setKeyFobState((prev) => ({
              ...prev,
              isLocked: updatedProfile.isLocked,
              trunkOpen: updatedProfile.trunkOpen,
            }));
            if (saveRef.current && onUpdateSave) {
              onUpdateSave(
                updateActiveVehicleKeyInSave(saveRef.current, carWithKey, updatedProfile)
              );
            }
          }}
          onOpenTrunkModal={() => {}}
          onKeyActionVisual={(action) => {
            if (!effectiveKeySettings.blinkerAnimationEnabled) return;
            if (action === 'lock') {
              setKeyFobState((prev) => ({
                ...prev,
                hazardFlashUntilMs: performance.now() + 900,
              }));
            } else if (action === 'unlock' || action === 'trunk') {
              setKeyFobState((prev) => ({
                ...prev,
                hazardFlashUntilMs: performance.now() + 650,
              }));
            } else if (action === 'hazard_on') {
              hornHonkTimerRef.current = 1.1;
              setKeyFobState((prev) => ({
                ...prev,
                hazardFlashUntilMs: performance.now() + 2600,
              }));
            } else if (action === 'hazard_off') {
              setKeyFobState((prev) => ({
                ...prev,
                hazardFlashUntilMs: 0,
              }));
            }
          }}
          isDriving={true}
          nearCar={true}
        />

        {/* Top Car Speedometer & Tachometer Instrument Cluster */}
        <div
          className={`pointer-events-none absolute top-1.5 z-25 flex ${
            cameraMode === 'cockpit_pov'
              ? 'right-1.5 justify-end scale-[0.82] origin-top-right'
              : 'left-1/2 -translate-x-1/2 justify-center'
          }`}
        >
          <TopCarSpeedometerCluster
            car={car}
            speedKmh={telemetry.speedKmh}
            rpm={telemetry.rpm}
            maxRpm={telemetry.maxRpm}
            gearbox={gearbox}
            activeGearLabel={telemetry.gear}
            engineRunning={engineRunning && !car.damageState?.engineDisabled}
            fuelPct={fuelPct}
            engineTempC={telemetry.engineTempC}
            speedLimitKmh={telemetry.speedLimitKmh}
            turnSignal={turnSignal}
            hazardActive={hazardLightsOn}
            activeModeLabel={brandModeSystem.hasDriveModes ? activeMode.label : undefined}
            activeModeAccentHex={
              brandModeSystem.hasDriveModes ? ambientHexOverride || activeMode.accentHex : undefined
            }
            selectedSpeedPresetKmh={cruiseSpeedKmh}
            onSelectSpeedPreset={(v) => {
              const nextKmh =
                v === null
                  ? roadType === 'highway'
                    ? 120
                    : roadType === 'national'
                      ? 90
                      : 50
                  : v;
              setCruiseSpeedKmh(nextKmh);
              cruiseSpeedRef.current = nextKmh;
            }}
            showAutoSpeedPreset
            currentDate={save?.currentDate}
          />
        </div>

        {impairedHudRisk?.hudSummaryLabel && (
          <div
            className={`pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-20 max-w-[92vw] rounded-full border px-2.5 py-0.5 text-[9.5px] font-bold shadow-md text-center ${
              impairedHudRisk.effectiveStopChance === 0
                ? 'border-emerald-500/60 bg-emerald-950/92 text-emerald-200'
                : impairedHudRisk.effectiveStopChance <= 0.2
                  ? 'border-amber-500/60 bg-amber-950/92 text-amber-200'
                  : 'border-rose-500/60 bg-rose-950/92 text-rose-200'
            }`}
          >
            {impairedHudRisk.hudSummaryLabel}
          </div>
        )}

        {cameraMode === 'cockpit_pov' && (
          <DriverCockpitOverlay
            car={car}
            speedKmh={telemetry.speedKmh}
            rpm={telemetry.rpm}
            maxRpm={telemetry.maxRpm}
            gear={telemetry.gear}
            steerAngleDeg={telemetry.steerAngleDeg}
            driveMode={driveStyle}
            roadType={roadType}
            destinationLabel={destinationLabel}
            distanceKm={telemetry.distanceKm}
            remainingKm={telemetry.remainingKm}
            fuelLitersUsed={telemetry.fuelLiters}
            fuelPct={fuelPct}
            engineTempC={telemetry.engineTempC}
            braking={telemetry.arrived || isParkedStop || keysUi.down || telemetry.fcwWarning || gearbox === 'P'}
            gasPressed={keysUi.up}
            speedLimitKmh={telemetry.speedLimitKmh}
            isNight={telemetry.isNight}
            lightingPhase={telemetry.isNight ? 'night' : 'day'}
            bsmLeft={telemetry.bsmLeft}
            bsmRight={telemetry.bsmRight}
            fcwWarning={telemetry.fcwWarning}
            evasiveActive={telemetry.evasiveActive}
            fotoradarAheadM={telemetry.fotoradarAheadM}
            nightVisionTargets={telemetry.nightVisionTargets}
            hasDriveModes={brandModeSystem.hasDriveModes}
            brandModeLabel={
              brandModeSystem.hasDriveModes
                ? `${brandModeSystem.systemName}: ${activeMode.label}`
                : undefined
            }
            ambientHexOverride={brandModeSystem.hasDriveModes ? ambientHexOverride : null}
            exhaustFlapsOpen={exhaustFlapsOpen}
            popsBangsActive={telemetry.popsBangsActive}
            engineRunning={engineRunning && !car.damageState?.engineDisabled}
            onToggleEngine={() => {
              if (car.damageState?.engineDisabled || car.damageState?.immobilized) return;
              setEngineRunning((v) => !v);
            }}
            onOpenInfotainment={() => setInfotainmentOpen(true)}
            crashAlert={
              car.damageState?.immobilized
                ? { title: 'WYPADEK', subtitle: 'Pojazd unieruchomiony', immobilized: true }
                : car.damageState?.engineDisabled
                  ? { title: 'AWARIA SILNIKA', subtitle: 'Wymagana naprawa w serwisie', immobilized: false }
                  : null
            }
            currentDate={save?.currentDate}
          />
        )}
        {/* 3. BOTTOM INSTRUMENT CLUSTER & MULTI-TOUCH COCKPIT DOCK */}
        <div className="pointer-events-none absolute inset-x-0 sm:inset-x-3 bottom-0 z-30 flex justify-center">
          <div className="pointer-events-none w-full max-w-[920px]">
            <DrivingBottomCockpitDock
              car={car}
              speedKmh={telemetry.speedKmh}
              rpm={telemetry.rpm}
              maxRpm={telemetry.maxRpm}
              fuelPct={fuelPct}
              engineTempC={telemetry.engineTempC}
              techPct={car.techPct ?? 100}
              gearbox={gearbox}
              displayGearLabel={telemetry.gear}
              onSelectGearbox={handleSelectGearbox}
              engineRunning={engineRunning && !car.damageState?.engineDisabled}
              onToggleEngine={() => {
                if (car.damageState?.engineDisabled || car.damageState?.immobilized) return;
                setEngineRunning((v) => {
                  const next = !v;
                  if (!next) {
                    autopilotEnabledRef.current = false;
                    setAutopilotEnabled(false);
                  }
                  return next;
                });
              }}
              modeSystem={brandModeSystem}
              activeMode={activeMode}
              onSelectMode={handleSelectDriveMode}
              sportResponseRemainingSec={sportResponseRemainingSec}
              onTriggerSportResponse={() => {
                sportResponseSecRef.current = 20;
                setSportResponseRemainingSec(20);
                if (brandModeSystem.hasExhaustFlaps) {
                  setExhaustFlapsOpen(true);
                }
              }}
              exhaustFlapsOpen={exhaustFlapsOpen}
              onToggleExhaustFlaps={() => setExhaustFlapsOpen((v) => !v)}
              popsBangsActive={telemetry.popsBangsActive}
              turnSignal={turnSignal}
              hazardActive={hazardLightsOn}
              onToggleTurnSignal={handleToggleTurnSignal}
              isAutopilotActive={autopilotEnabled}
              onToggleAutopilot={handleToggleAutopilot}
              onOpenInfotainment={() => setInfotainmentOpen(true)}
              keysState={keysUi}
              onTouchInput={setSteerKey}
              cockpitCompactBar={cameraMode === 'cockpit_pov'}
              cameraMode={cameraMode === 'cockpit_pov' ? 'cockpit_3d' : 'top_down'}
              onToggleCameraMode={() =>
                setCameraMode((m) => (m === 'cockpit_pov' ? 'exterior_2d' : 'cockpit_pov'))
              }
              onExitCar={() => handleComplete(false)}
              currentDate={save?.currentDate}
            />
          </div>
        </div>
      </div>

      {/* Interactive Infotainment Screen Modal */}
      {infotainmentOpen && (
        <InfotainmentScreenModal
          car={car}
          modeSystem={brandModeSystem}
          activeMode={activeMode}
          onSelectMode={handleSelectDriveMode}
          ambientHex={ambientHexOverride}
          onChangeAmbientHex={setAmbientHexOverride}
          exhaustFlapsOpen={exhaustFlapsOpen}
          onToggleExhaustFlaps={() => setExhaustFlapsOpen((v) => !v)}
          individualConfig={individualConfig}
          onChangeIndividualConfig={(next) => {
            setIndividualConfig(next);
            if (activeMode.id === 'individual' && brandModeSystem.hasExhaustFlaps) {
              setExhaustFlapsOpen(next.exhaust === 'loud');
            }
          }}
          destinationLabel={destinationLabel}
          distanceKm={telemetry.distanceKm}
          fuelPct={fuelPct}
          engineTempC={telemetry.engineTempC}
          onClose={() => setInfotainmentOpen(false)}
        />
      )}

      {/* 4. ARRIVAL MODAL */}
      {telemetry.arrived && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-950 border border-emerald-700 text-emerald-400 shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-emerald-400 font-medium">Dotarłeś na miejsce</p>
                <h3 className="font-display text-xl font-semibold text-white">{destinationLabel}</h3>
              </div>
            </div>

            <div className="divide-y divide-slate-800 border-y border-slate-800 text-sm">
              <div className="flex justify-between py-2">
                <span className="text-slate-400">Pojazd</span>
                <span className="font-medium text-white">
                  {car.config.brand} {car.config.modelName} ({car.year})
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-400">Przejechany dystans</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  +{telemetry.distanceKm.toFixed(2)} km
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-400">Zużyte paliwo</span>
                <span className="font-mono font-semibold text-amber-300 tabular-nums">
                  {telemetry.fuelLiters.toFixed(2)} L ({formatPLN(telemetry.fuelLiters * FUEL_PRICE_PLN)})
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleComplete(true)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap"
              >
                <MapPin className="w-4 h-4" />
                Wejdź: {destinationLabel}
              </button>
              <button
                type="button"
                onClick={() => handleComplete(false)}
                className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-700 cursor-pointer whitespace-nowrap"
              >
                Wróć do garażu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
