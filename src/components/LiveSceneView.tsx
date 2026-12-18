import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  Backpack,
  Banknote,
  BatteryCharging,
  BedDouble,
  Calendar,
  Camera,
  Car,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  CreditCard,
  DoorOpen,
  Droplets,
  Dumbbell,
  Eye,
  Footprints,
  Gauge,
  Home,
  Laptop,
  Lightbulb,
  Lock,
  Map as MapIcon,
  MapPin,
  MessageSquare,
  Minus,
  Moon,
  Navigation,
  OctagonAlert,
  Package,
  Plug,
  Refrigerator,
  ShieldAlert,
  Siren,
  SlidersHorizontal,
  Sun,
  Sunset,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { AudioMixerPanel } from './AudioMixerPanel';
import {
  getAudioVolumeSettings,
  setAudioChannelVolume,
  subscribeAudioVolumeSettings,
  updateAudioVolumeSettings,
} from '../game/audioSettings';
import { AmberMallModal } from './AmberMallModal';
import {
  HomeComputerDeskModal,
  HomeDeliveryPickupModal,
  HomeGymModal,
} from './HomeLifestyleModals';
import {
  pickupUberPassenger,
  completeUberDriverRide,
  washUberCar,
  UBER_COSTS,
} from '../game/uberDriverSystem';
import {
  getBestPlayerComputer,
  getEquippedClothingCombo,
  getOnlineOrderStatusSummary,
  getPlayerElectronics,
  getPlayerHomeGym,
  getPlayerPowerBankMaxCapacityPct,
} from '../game/mallAndWardrobe';
import { getPlayerAppearance } from '../game/characterAppearance';
import {
  BUSINESS_PLOTS_CATALOG,
  BusinessPlotSpec,
  getBusinessIndustryById,
  getBusinessPlotById,
} from '../game/business';
import { carEngineAudio, resolveVehicleAcousticProfile } from '../game/carEngineAudio';
import { carRadioAudio, RADIO_STATIONS, RadioStationId } from '../game/carRadioAudio';
import { getCarAdasCapabilities, OwnedCar } from '../game/cars';
import {
  resolveLiveWeatherState,
  SEASON_PALETTES,
  SeasonId,
  WEATHER_CONDITION_META,
  WeatherConditionId,
} from '../game/weatherSeasons';
import { isPlayerHomeless } from '../game/adulthoodHousing';
import {
  claimInPostRoutePayout,
  deliverInPostParcel,
  getInteractiveJobsState,
  InPostParcelItem,
  normalizeInPostParcelCoords,
} from '../game/interactiveJobs';
import { AutoWorkSchedulePanel } from './AutoWorkSchedulePanel';
import {
  clampTimeSpeed,
  DRIVING_LICENSE_CATEGORIES,
  evaluateLicenseAgeEligibility,
  formatDatePL,
  formatGameTime,
  formatLicenseCategoryCode,
  formatPLN,
  formatWeekdayPL,
  getExactAge,
} from '../game/catalog';
import {
  advanceGameMinutes,
  boardCityBusWithChoice,
  buyBikeInShop,
  buyGasStationAlcoholItem,
  buyMilitariaItem,
  buySubstanceFromCygan,
  buyWatchFromWatchShop,
  calculateUberFare,
  checkoutZabkaCart,
  completeChopShopEscapeDrive,
  consumeVehicleTripResources,
  DRIVE_STYLE_SPECS,
  equipWatch,
  evaluatePedestrianPoliceSearch,
  executeStreetSubstancePoliceSearch,
  formatLegalRemainingTime,
  getActiveDrivingBan,
  getActivePhoneMaxChargeCap,
  getBackpackCount,
  getCarStashedCash,
  getEffectivePhoneChargeSource,
  getEquippedWatch,
  getFridgeCount,
  getHappinessValue,
  getHideoutState,
  getHideoutTotalCapacity,
  getLegalState,
  getOwnedWatchIds,
  getPlayerRelaySuitcaseTier,
  getPlayerTotalPrestige,
  getPoliceSurveillanceModifiers,
  getPrisonState,
  getRealEstateState,
  getSchoolFriendCarCrewState,
  getSubstancesState,
  getTableCash,
  getDrivingImpairedPatrolCheckRisk,
  isChopShopNightWindow,
  isNightCarSleepWindow,
  isPlayerInPrison,
  FUEL_QUALITY_SPECS,
  type FuelQualityType,
  partyAtNightclub,
  payUberRide,
  refuelOwnedCar,
  resolveChopShopPursuitArrest,
  resolveCyclistRobbery,
  resolveLiveBreakInAbandon,
  resolveLiveBreakInFailure,
  resolveLiveBreakInStripParts,
  resolveLiveSchoolFriendCarDelivery,
  resolveInteractiveTrafficStop,
  resolvePoliceArrest,
  scheduleSpeedCameraTicket,
  startChopShopEscapeDrive,
  resolveStealthBikeTheft,
  selectActiveBike,
  selectActiveVehicle,
  sellStolenBikeToFence,
  setPhoneChargingState,
  sleepInPrisonCell,
  syncPlayerLocationState,
  toggleEquipMilitariaItem,
  toggleRideBikeInLive,
  triggerBikeDuiPoliceStop,
  updateParkedVehiclePos,
  useStreetSubstance,
  markSchoolRecruitmentPromptShown,
} from '../game/engine';
import { hasPlayerCatCLicense } from '../game/truckingEngine';
import { getStressBadge } from '../game/smuggling';
import {
  A2_EB_LANES,
  A2_WB_LANES,
  A2_X_LEFT,
  A2_X_RIGHT,
  A2_Y_BOTTOM,
  A2_Y_TOP,
  advanceCityBus,
  buildPedestrianPath,
  buildRoadDrivePath,
  CITY_BUS_STOPS,
  CITY_RESIDENTIAL_BUILDINGS,
  CityBusStop,
  CityResidentialBuilding,
  clamp,
  createInitialCityBuses,
  CYGAN_NPC_POS,
  DayNightLighting,
  DK50_NB_LANE_X,
  DK50_RECT,
  DK50_SB_LANE_X,
  DK92_NB_LANE_X,
  DK92_RECT,
  DK92_SB_LANE_X,
  EnterableBuildingSpec,
  estimateBusEtaToStopSec,
  FAR_SOUTH_LANE_0_Y,
  FAR_SOUTH_LANE_1_Y,
  FAR_SOUTH_SOUTH_WALK_Y,
  FRIEND_HANGOUT_SPOTS,
  FriendHangoutSpotSpec,
  generateLiveParkedBikes,
  generateLiveParkedCars,
  generateRandomMapAtms,
  getAccessibleHomeBuildingIds,
  getActiveHidingAlley,
  getActiveHomeWorldLayout,
  getAllHomeLayouts,
  getBusStopById,
  getDayNightLighting,
  getDistanceToNearestRoad,
  getEnterableBuildingAtPoint,
  getHomeLayoutAtPoint,
  getHomeLayoutForBuildingId,
  getHomeLayoutForPropertyId,
  getLaneAssistTarget,
  getNearbyEnterableDoorway,
  getNearbyPlatformDoorway,
  getResolvedLiveLocations,
  getRoadZoneInfoAtPoint,
  getTrafficDensityForTime,
  getTrafficRoadBounds,
  createInitialCityPedestriansAndSpotters,
  EAST_CITY_ARTERIAL_1_RECT,
  EAST_CITY_ARTERIAL_2_RECT,
  EAST_CITY_ARTERIAL_3_RECT,
  EAST_CITY_EAST_X,
  EAST_CITY_WEST_RING_RECT,
  EAST_CITY_WEST_X,
  evaluateSecludedLocation,
  formatSpotterPhotoComment,
  getLiveTrafficCarAngle,
  HidingAlleySpec,
  HomeWorldLayout,
  isCasinoNightVipWindow,
  isLuxuryPlayerCarForSpotters,
  isParkedCarEligibleForSpotters,
  isPointFarFromRoad,
  isPointInAnyHidingAlley,
  isPointInCasinoCctvZone,
  isPointInAnyTunnel,
  isPointInCityTunnel,
  isPointInGarageOrServiceBay,
  isPointInsideHomeLayout,
  isPointOnDirtTrack,
  isPointOnPavedSurface,
  isPositionBlocked,
  isVehiclePositionBlocked,
  LANE_0_Y,
  LANE_1_Y,
  LIVE_DEALERSHIPS,
  LiveAtmKiosk,
  LiveCarClass,
  LiveCityBus,
  LiveCyclistNpc,
  LiveDealershipSpec,
  LiveLocationId,
  LiveLocationSpec,
  LiveParkedBike,
  LiveParkedCar,
  LivePedestrianNpc,
  LiveTrafficCar,
  LiveTrafficVehicleKind,
  NORTH_SIDEWALK_Y,
  PARENTS_HOME_ID,
  PARENTS_HOME_WORLD_LAYOUT,
  getLiveAudioMuted,
  playFootstepSfx,
  playLiveSfx,
  playPassingTrafficWhooshSfx,
  rotateLiveParkedCars,
  stopLiveAmbientAudio,
  toggleLiveAudioMuted,
  updateLiveAmbientAudio,
  S5_NB_LANE_X,
  S5_RECT,
  S5_SB_LANE_X,
  S7_X_LEFT,
  S7_X_RIGHT,
  S7_Y_BOTTOM,
  S7_Y_TOP,
  S8_EB_LANE_0,
  S8_EB_LANE_1,
  S8_WB_LANE_0,
  S8_WB_LANE_1,
  S8_X_LEFT,
  S8_X_RIGHT,
  S8_Y_BOTTOM,
  S8_Y_TOP,
  snapPointToNearestRoad,
  SOUTH_BLVD_SOUTH_WALK_Y,
  SOUTH_LANE_0_Y,
  SOUTH_LANE_1_Y,
  SOUTH_SIDEWALK_Y,
  spawnLiveCyclistNpc,
  spawnLivePedestrianNpc,
  spawnTrafficCar,
  STREET_Y_BOTTOM,
  STREET_Y_TOP,
  syncCasinoNightVipCars,
  syncShopStandingCars,
  Vec2,
  VILLAGE_EB_LANE_Y,
  VILLAGE_WB_LANE_Y,
  VILLAGE2_EB_LANE_Y,
  VILLAGE2_STREET_RECT,
  VILLAGE2_WB_LANE_Y,
  VILLAGE3_EB_LANE_Y,
  VILLAGE3_STREET_RECT,
  VILLAGE3_WB_LANE_Y,
  warpBusToStop,
  WEST_RING_RECT,
  WORLD_H,
  WORLD_W,
  WORLD_SPEED_CAMERAS,
  WORLD_POLICE_RADAR_SPOTS,
  hasLineOfSightBetweenPoints,
  isPointOnDrivableRoadOrLot,
  evaluateMordLukCarPosition,
  getClinicInteriorRoomAtPoint,
  getMordInteriorRoomAtPoint,
  getPoliceInteriorRoomAtPoint,
  MORD_LUK_GEOMETRY,
  MORD_YARD_RECT,
  MC_DX,
  MC_DY,
  A1_RECT,
  POLICE_STATION_RECT,
  WORLD_TOLL_BOOTHS,
  RAILWAY_STATIONS,
  getAllLiveTrainSnapshots,
  getNearestRailwayStation,
  getRailwayStationById,
  getStationTimetable,
  computeTrainPlatformArrivalWaitMinutes,
  formatClockMinutes,
  type ClinicInteriorRoomSpec,
  type MordInteriorRoomSpec,
  type PoliceInteriorRoomId,
  type PoliceInteriorRoomSpec,
  type RailwayStationId,
  type RailwayStationSpec,
  type RailTicketQuote,
} from '../game/liveWorld';
import { startStationDetentionSession } from '../game/policeSystem';
import {
  buildMordExamRouteForCategory,
  buildMordExamVehicle,
  drawMordYardTasksForCategory,
  finalizeMordPracticalExam,
  getMordState,
  MORD_YARD_TASK_DEFINITIONS,
  MordExamBooking,
  MordExaminerProfile,
  MordLicenseCategory,
  MordRoomId,
  MordYardTaskId,
  getSaveTotalMinutes,
  syncMordDocumentIssuanceTimer,
  type MordExamRouteWaypoint,
} from '../game/mordSystem';
import { advanceBankAmlCasesOnClock } from '../game/bankAmlSystem';
import { MordFacilityModal } from './MordFacilityModal';
import { MordPracticalVehicleCheckModal } from './MordPracticalVehicleCheckModal';
import {
  WorldMapGpsModal,
  type AutopilotMapTarget,
  type SpeedFineRecord,
} from './WorldMapGpsModal';
import { RailwayStationModal } from './RailwayStationModal';
import { ShopRobberyModal } from './ShopRobberyModal';
import {
  applyShopRobberyAction,
  commitShopRobberyToSave,
  createShopRobberySession,
  isRobbableShopBuilding,
  type ShopRobberyAction,
  type ShopRobberySession,
} from '../game/shopRobberySystem';
import { GpsMinimapHud } from './GpsMinimapHud';
import { CarKeyFobHud } from './CarKeyFobHud';
import {
  resolveActivePlayerKeyVehicle,
  normalizeCarKeySettings,
  updateActiveVehicleKeyInSave,
  ensureCarKeyProfile,
} from '../game/carKeys';
import {
  getPrisonCellAssignment,
  getPrisonInmateSpec,
  isPrisonPositionBlocked,
  PRISON_INMATES_CATALOG,
  PRISON_WORLD_H,
  PRISON_WORLD_W,
} from '../game/prison';
import {
  BIKE_CATALOG,
  GAS_STATION_ALCOHOL_ITEMS,
  getBikeCatalogById,
  getIntoxicationBadge,
  getPropertyById,
  INVENTORY_CATEGORIES,
  MAX_BACKPACK_CAPACITY,
  MILITARIA_ITEMS,
  NIGHTCLUBS_CATALOG,
  WATCH_SHOP_CATALOG,
  ZABKA_ITEMS,
} from '../game/realEstate';
import { getHappinessStageInfo } from '../game/happiness';
import {
  calculateDealerPrice,
  computeAmphetamineDynamicIntensity,
  computeCannabisDynamicIntensity,
  computeSubstanceVisuals,
  formatGramsPL,
  getActiveSubstanceHudBadge,
  getCyganAlleyAvailability,
  getHappinessBadge,
  getTotalCarriedDrugGrams,
  roundGrams,
  STREET_SUBSTANCES,
} from '../game/substances';
import {
  ActiveDrivingSession,
  EditableDriveStyle,
  HappinessNotice,
  InventoryCategory,
  NightclubId,
  PlayerLocationZone,
  PrisonInmateId,
  RestrainedCaptiveLocation,
  RestraintMode,
  SaveGame,
  StreetSubstanceId,
  SubstanceUseHidingPlace,
} from '../game/types';
import { BusBoardingMode, BusStopModal, KanarInspectionModal } from './BusTransitModals';
import {
  ActiveTrainRideHudState,
  TrainConductorModal,
  TrainInteriorOverlay,
} from './TrainInteriorOverlay';
import { ActivePoliceStopContext, PoliceStopModal } from './PoliceStopModal';
import { PoliceTransportOverlay } from './police/PoliceTransportOverlay';
import {
  DrivingBottomCockpitDock,
  estimateRealisticGearAndRpm,
  InfotainmentScreenModal,
  GearboxPosition,
  getBrandDriveModeSystem,
  playCarAlarmSirenAudio,
  playCarHornAudio,
  playKeyFobChirpAudio,
  TopCarSpeedometerCluster,
} from './DrivingCockpitAndTouchHUD';
import {
  FriendHangoutModal,
  HospitalModal,
  MegaGymModal,
  PoliceStationModal,
  RestaurantKind,
  RestaurantModal,
} from './CityServicesModals';
import {
  ClinicModal,
  MopsModal,
  PharmacyModal,
  ShelterModal,
} from './HealthWelfareModals';
import { SchoolInteriorModal } from './SchoolInteriorModal';
import { AutoCentrumModal } from './AutoCentrumModal';
import { MotoCenterModal } from './moto/MotoCenterModal';
import { formatServiceDuration, isCarInWorkshopQueue } from '../game/carService';
import { HideoutView } from './HideoutView';
import {
  CarCashStashModal,
  HomeFridgeModal,
  HomeTableCashModal,
  UnderBedCashModal,
} from './HomeStorageModals';
import { InteractiveAtmTerminalModal } from './InteractiveAtmTerminalModal';
import {
  HomeBedSleepModal,
  InventoryModal,
  NightCarSleepModal,
  PretrialDetentionCard,
} from './CarSleepPoliceModal';
import { InventoryUsedEventDetail } from './InventoryView';
import { SceneryQuickInventory } from './SceneryQuickInventory';
import { LiveBreakInModal } from './LiveBreakInModal';
import { LiveDealershipModal } from './LiveDealershipModal';
import { NbpBankModal } from './NbpBankModal';
import { LiveBusinessPlotModal } from './LiveBusinessPlotModal';
import { LiveMBankBranchModal } from './LiveMBankBranchModal';
import {
  renderLiveWorldCanvas,
  renderPrisonWorldCanvas,
  type RenderLiveWorldArgs,
  type WorldParticle,
} from './liveSceneCanvas';
import { renderLiveWorldCockpit3D } from './liveSceneCockpit3D';
import { renderCockpitMirrors } from './cockpitMirrorsRenderer';
import { DriverCockpitOverlay, type PolishRoadType } from './DriverCockpitOverlay';
import {
  loadDrivingControlsSettings,
  loadVehicleCameraSettings,
  resetVehicleCameraSettings,
  saveDrivingControlsSettings,
  saveVehicleCameraSettings,
  type DrivingCameraViewMode,
  type DrivingControlsSettings,
  type VehicleCameraSettings,
} from './drivingCameraPrefs';
import { ZabkaJobModal } from './ZabkaJobModal';
import { InPostCourierModal } from './InPostCourierModal';
import { renderAmphetamineFxLayer } from './amphetamineEffectsLayer';
import { PrisonInmateModal, PrisonPanel, PrisonPanelTab } from './PrisonPanel';
import { evaluateSdeCurfewCompliance, returnFromPrisonPass } from '../game/justiceSystem';
import { RealEstatePanel } from './RealEstatePanel';
import { VenueStaySceneData, VenueStaySceneOverlay } from './VenueStaySceneOverlay';
import { GsmShopPanel } from './phone/GsmShopPanel';
import { CarjackingPanel } from './CarjackingPanel';
import { ForcedRidePanel } from './ForcedRidePanel';
import { CaptiveManagementModal } from './CaptiveManagementModal';
import {
  RobberyTensionBar,
  type ExecutingTensionState,
  type TensionParticleBurstKind,
} from './RobberyTensionBar';
import {
  commitRestrainedDriverToVehicleOrHome,
  getAllCaptives,
  getCaptivesInHome,
  getCaptivesInVehicle,
  getEscortedCaptives,
  getRestraintLabel,
  mergeRestraintModes,
  restrainPedestrianToLocation,
} from '../game/captiveSystem';
import {
  getCachedVehicleSceneryMedia,
  preloadAllVehicleSceneryMedia,
  VEHICLE_PHOTOS_CHANGED_EVENT,
} from '../game/vehiclePhotosDb';
import { DziuplaDriveInModal } from './DziuplaDriveInModal';
import {
  ActiveCarjackingScene,
  ActiveForcedRideState,
  cancelUnattendedIdlingCarTheft,
  CarjackingAction,
  createDriverProfileForTrafficCar,
  DZIUPLA_DRIVE_IN_POS,
  DZIUPLA_ROAD_EXIT_POS,
  DZIUPLA_WALK_EXIT_POS,
  DziuplaSaleChannel,
  ensureTrafficCarVehicleIdentity,
  evaluateDriverRobberyAction,
  ForcedRideDestinationOption,
  ForcedRideDrivingStyle,
  getForcedRideDestinations,
  getForcedRideStyleMeta,
  getInitialDriverDialogue,
  getPlayerRobberyWeapon,
  getPlayerWeaponCapabilities,
  isCarjackableTrafficCar,
  MurderMethod,
  resolveCarjackingIncidentReport,
  resolveCarjackingMoneyTaken,
  resolveCarjackingVehicleStolen,
  resolveForcedRideAtmWithdrawal,
  resolveForcedRideDriverEjection,
  resolveForcedRideOnlineLoan,
  resolveUnattendedIdlingCarTheft,
  resolveVehicleDriverMurder,
  retrieveCarFromDziuplaToDrive,
  sellCarAtDziuplaFence,
  storeCarInDziuplaUnlimited,
  syncIdlingTheftOwnerDiscoveryTimer,
  TrafficDriverProfile,
  UNARMED_FISTS_WEAPON,
  clampNum,
} from '../game/carjackingSystem';
import { VehicleSeatPicker } from './VehicleSeatPicker';
import {
  getFirstPassengerSeat,
  getOwnedCarSeatMetrics,
  getSeatDisplayName,
  getTrafficCarSeatMetrics,
  getVehicleSeatLayout,
  normalizePassengerSeatForVehicle,
  type VehicleSeatId,
} from '../game/hitchhikeAndSeatSystem';

interface LiveSceneViewProps {
  save: SaveGame;
  mode?: 'fullscreen' | 'pip';
  happinessNotice?: HappinessNotice | null;
  onDismissHappinessNotice?: () => void;
  onUpdateSave: (next: SaveGame) => void;
  onAdvanceTime?: (days: number, label: string) => void;
  onSetTimeSpeed?: (speed: number) => void;
  onExpandToLive?: () => void;
  onOpenMSad?: () => void;
  onOpenCasino?: () => void;
  onOpenMordApp?: () => void;
  onAutoWorkRunningChange?: (running: boolean) => void;
  onDrivingModeChange?: (driving: boolean) => void;
  onOpenPhone?: () => void;
}

type CharacterMode =
  | 'seated'
  | 'auto_to_couch'
  | 'auto_to_outside'
  | 'auto_walk'
  | 'free_roam'
  | 'waiting_uber'
  | 'in_uber'
  | 'in_bus'
  | 'in_train'
  | 'car_passenger'
  | 'auto_to_car'
  | 'auto_drive'
  | 'manual_drive';

interface CharacterState {
  x: number;
  y: number;
  angle: number;
  walkPhase: number;
  isMoving: boolean;
  mode: CharacterMode;
  waypoints: Vec2[];
  doorAngle: number;
}

interface PolicePatrolState {
  active: boolean;
  axis: 'ew' | 'ns';
  x: number;
  y: number;
  lane: 0 | 1;
  speed: number;
  nextSpawnInSec: number;
  cooldownUntilMs: number;
  customAngle?: number;
  sirenActive?: boolean;
  interceptStatusText?: string;
}

interface LivePoliceInterceptState {
  phase: 'slow_mo_decision' | 'pulling_over' | 'chasing';
  positionMode: 'behind' | 'ahead';
  reasonHeadline: string;
  decisionSecondsLeft: number;
  decisionTotalSeconds: number;
  pullOverElapsedSec: number;
  chaseElapsedSec: number;
  chaseDistanceM: number;
  escapeProgressPct: number;
  escapeHoldSec: number;
  pinTimerSec: number;
  stopCtx: ActivePoliceStopContext;
}

interface PoliceInterceptHudState {
  phase: LivePoliceInterceptState['phase'];
  positionMode: 'behind' | 'ahead';
  reasonHeadline: string;
  decisionSecondsLeft: number;
  decisionTotalSeconds: number;
  chaseDistanceM: number;
  escapeProgressPct: number;
  pinDangerPct: number;
  speedKmh: number;
  carLabel: string;
  locationLabel: string;
}

interface UberSessionState {
  active: boolean;
  phase: 'pickup' | 'boarding' | 'driving' | 'dropoff' | 'leaving';
  x: number;
  y: number;
  angle: number;
  waypoints: Vec2[];
  pickupCurb: Vec2;
  dropoffCurb: Vec2;
  finalWalkPos: Vec2;
  timerSec: number;
  destLabel: string;
}

interface ActiveCarDriveState {
  x: number;
  y: number;
  angle: number;
  speed: number; // signed px/sec (>0 forward, <0 reverse)
  speedKmh: number;
  gear: 'P' | 'D' | 'R';
  braking: boolean;
  reversing: boolean;
  steerInput: number; // -1..1
  waypoints: Vec2[];
  parkFinalPos: Vec2 & { angle: number };
  walkExitPos: Vec2;
  carId: string;
  distAccumPx: number;
  destLabel: string;
  autopilotTarget?: {
    x: number;
    y: number;
    label: string;
    parkSpot: Vec2 & { angle: number };
    walkExit: Vec2;
  } | null;
}

const DRIVE_PX_TO_KMH = 0.25; // 200 px/s = 50 km/h lawful city speed

function getCityStreetNameForPoint(x: number, y: number): string {
  return getRoadZoneInfoAtPoint(x, y).roadName;
}

function resolveActiveHomeKey(s: SaveGame): string | null {
  if (isPlayerHomeless(s)) return null;
  if (s.adulthoodHousing?.livingStatus === 'parents') return PARENTS_HOME_ID;
  return getActiveHomeWorldLayout(s).key;
}

function getHomePartitionDoorY(hl: HomeWorldLayout): number {
  const [p0, p1] = hl.partitionSegments;
  return Math.round((p0.y + p0.h + p1.y) / 2);
}

type DirKey = 'up' | 'down' | 'left' | 'right';
type TransportMode = 'walk' | 'uber' | 'car';

interface TravelTarget {
  id: LiveLocationId | 'custom';
  label: string;
  walkPoint: Vec2;
  curbPoint: Vec2;
  carParkSpot: Vec2 & { angle: number };
}

function getCarClassFromBody(bodyType: string): 'compact' | 'sedan' | 'suv' | 'sport' {
  if (bodyType === 'suv' || bodyType === 'boxy_suv') return 'suv';
  if (bodyType === 'coupe' || bodyType === 'supercar') return 'sport';
  if (bodyType === 'hatchback') return 'compact';
  return 'sedan';
}

export const LiveSceneView: React.FC<LiveSceneViewProps> = ({
  save,
  mode = 'fullscreen',
  happinessNotice = null,
  onDismissHappinessNotice,
  onUpdateSave,
  onAdvanceTime,
  onSetTimeSpeed,
  onExpandToLive,
  onOpenMSad,
  onOpenCasino,
  onOpenMordApp,
  onAutoWorkRunningChange,
  onDrivingModeChange,
  onOpenPhone,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Latest save, mode & callback refs for 60fps rAF loop
  const saveRef = useRef<SaveGame>(save);
  saveRef.current = save;
  const onUpdateSaveRef = useRef(onUpdateSave);
  onUpdateSaveRef.current = onUpdateSave;
  const modeRef = useRef<'fullscreen' | 'pip'>(mode);
  const prevRenderModeRef = useRef<'fullscreen' | 'pip'>(mode);
  modeRef.current = mode;

  const usableOwnedCars = useMemo(
    () =>
      (save.ownedCars || []).filter(
        (c) =>
          !c.confiscatedByPolice &&
          c.vehicleStatus !== 'skradziony' &&
          c.activeP2PRental?.status !== 'active'
      ),
    [save.ownedCars]
  );
  const hasOwnedCars = usableOwnedCars.length > 0;
  const activeOwnedCar: OwnedCar | null = useMemo(() => {
    if (usableOwnedCars.length === 0) return null;
    return usableOwnedCars.find((c) => c.id === save.selectedCarId) ?? usableOwnedCars[0];
  }, [usableOwnedCars, save.selectedCarId]);

  const initialPrisonWorld =
    isPlayerInPrison(save) && Boolean(getLegalState(save).prisonSentence);
  const initialOwnedCar =
    (save.ownedCars || []).find(
      (c) =>
        c.id === save.selectedCarId &&
        !c.confiscatedByPolice &&
        c.vehicleStatus !== 'skradziony' &&
        c.activeP2PRental?.status !== 'active'
    ) ??
    (save.ownedCars || []).find(
      (c) =>
        !c.confiscatedByPolice &&
        c.vehicleStatus !== 'skradziony' &&
        c.activeP2PRental?.status !== 'active'
    ) ??
    null;
  const initialHomeLayout = getActiveHomeWorldLayout(save);
  const initialHomeless = isPlayerHomeless(save);
  const initialOwnCarPos = save.parkedVehiclePos ?? initialHomeLayout.drivewaySpot;
  const initialHighwayDrive = Boolean(
    save.activeDrive?.isDriving && save.activeDrive.isChopShopEscape && !initialPrisonWorld
  );
  const initialZone: PlayerLocationZone = initialPrisonWorld
    ? 'wiezienie'
    : initialHighwayDrive
      ? 'auto'
      : save.playerLocation?.zone === 'auto' && initialOwnedCar
        ? 'auto'
        : save.playerLocation?.zone === 'budynek'
          ? 'budynek'
          : save.playerLocation?.zone === 'zewnatrz' || initialHomeless
            ? 'zewnatrz'
            : 'dom';
  const initialPrisonCellSpawn = getPrisonCellAssignment(getPrisonState(save)).cell.playerSpawnPos;
  const initialCharX =
    initialZone === 'wiezienie'
      ? initialPrisonCellSpawn.x
      : initialZone === 'auto'
        ? initialOwnCarPos.x
        : initialZone === 'zewnatrz' || initialZone === 'budynek'
          ? clamp(save.playerLocation?.x ?? initialHomeLayout.doorOutsidePos.x, 16, WORLD_W - 48)
          : initialHomeLayout.couchSeatPos.x;
  const initialCharY =
    initialZone === 'wiezienie'
      ? initialPrisonCellSpawn.y
      : initialZone === 'auto'
        ? initialOwnCarPos.y
        : initialZone === 'budynek' || initialZone === 'zewnatrz'
          ? clamp(save.playerLocation?.y ?? initialHomeLayout.doorOutsidePos.y, 20, WORLD_H - 48)
          : initialHomeLayout.couchSeatPos.y;
  const initialCharMode: CharacterMode =
    initialZone === 'wiezienie'
      ? 'free_roam'
      : initialZone === 'auto' && !initialHighwayDrive && initialOwnedCar
        ? 'manual_drive'
        : initialZone === 'zewnatrz' || initialZone === 'budynek'
          ? 'free_roam'
          : 'seated';

  // Player state ref
  const charRef = useRef<CharacterState>({
    x: initialCharX,
    y: initialCharY,
    angle: Math.PI / 2,
    walkPhase: 0,
    isMoving: false,
    mode: initialCharMode,
    waypoints: [],
    doorAngle: 0,
  });

  const keysRef = useRef<Record<DirKey, boolean>>({
    up: false,
    down: false,
    left: false,
    right: false,
  });

  const parkedCarsRef = useRef<LiveParkedCar[]>(
    generateLiveParkedCars(save.currentDate, save.currentTimeMinutes)
  );
  const lastCasinoVipWindowRef = useRef<boolean>(isCasinoNightVipWindow(save.currentTimeMinutes));
  const activeInteriorBuildingRef = useRef<EnterableBuildingSpec | null>(null);
  const nearbyDoorwayBuildingRef = useRef<EnterableBuildingSpec | null>(null);
  const parkedBikesRef = useRef<LiveParkedBike[]>(generateLiveParkedBikes());
  const cyclistsRef = useRef<LiveCyclistNpc[]>([]);
  const nextCyclistSpawnRef = useRef<number>(2.5);
  const trafficCarsRef = useRef<LiveTrafficCar[]>([]);
  const nextTrafficSpawnRef = useRef<number>(1.6);
  const lastRotationAbsMinRef = useRef<number>(save.currentTimeMinutes);
  const wasInsideRef = useRef<boolean>(initialZone === 'dom');
  const lastSyncedLocTimeRef = useRef<number>(0);
  const cameraRef = useRef<{ x: number; y: number; scale: number }>({
    x: initialCharX,
    y: initialCharY,
    scale: 0.9,
  });
  const cannabisSmoothIntensityRef = useRef<number>(0);
  const cannabisCamVelRef = useRef<{ vx: number; vy: number }>({ vx: 0, vy: 0 });
  const cannabisExprRef = useRef<{
    type: 'relaxed' | 'yawn' | 'chuckle';
    startedAtSec: number;
    durationSec: number;
    nextTriggerSec: number;
  }>({
    type: 'relaxed',
    startedAtSec: 0,
    durationSec: 0,
    nextTriggerSec: 8,
  });
  const lastCanvasCssFilterRef = useRef<string>('');
  const lastCanvasCssTransformRef = useRef<string>('');
  const amphetamineFxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const amphetamineSmoothIntensityRef = useRef<number>(0);
  const sceneCamVelRef = useRef<{ vx: number; vy: number }>({ vx: 0, vy: 0 });
  const reducedMotionRef = useRef<boolean>(
    typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
  const simElapsedMsRef = useRef<number>(0);
  const smoothClockRef = useRef<{
    date: string;
    baseMin: number;
    smoothMin: number;
    tickStepMin: number;
  }>({
    date: save.currentDate,
    baseMin: save.currentTimeMinutes,
    smoothMin: save.currentTimeMinutes,
    tickStepMin: 1,
  });

  const policePatrolRef = useRef<PolicePatrolState>({
    active: false,
    axis: 'ew',
    x: -120,
    y: LANE_1_Y,
    lane: 1,
    speed: 145,
    nextSpawnInSec: 4.5,
    cooldownUntilMs: 0,
  });

  const uberRef = useRef<UberSessionState>({
    active: false,
    phase: 'leaving',
    x: -200,
    y: LANE_1_Y,
    angle: 0,
    waypoints: [],
    pickupCurb: { ...initialHomeLayout.walkPoint },
    dropoffCurb: { ...initialHomeLayout.walkPoint },
    finalWalkPos: { ...initialHomeLayout.walkPoint },
    timerSec: 0,
    destLabel: '',
  });

  const handbrakeRef = useRef<boolean>(false);
  const lastCrashToastMsRef = useRef<number>(0);
  const recentErraticDrivingRef = useRef<{
    lastCrashAtMs: number;
    swerveScore: number;
    offRoadSec: number;
    lastSteerSign: number;
  }>({ lastCrashAtMs: 0, swerveScore: 0, offRoadSec: 0, lastSteerSign: 0 });

  const activeDriveRef = useRef<ActiveCarDriveState | null>(
    initialZone === 'auto' && !initialHighwayDrive && initialOwnedCar
      ? {
          x: initialOwnCarPos.x,
          y: initialOwnCarPos.y,
          angle: initialOwnCarPos.angle,
          speed: 0,
          speedKmh: 0,
          gear: 'P',
          braking: false,
          reversing: false,
          steerInput: 0,
          waypoints: [],
          parkFinalPos: initialOwnCarPos,
          walkExitPos: { x: initialOwnCarPos.x, y: NORTH_SIDEWALK_Y },
          carId: initialOwnedCar.id,
          distAccumPx: 0,
          destLabel: '',
          autopilotTarget: null,
        }
      : null
  );
  const activeDestMarkerRef = useRef<{ x: number; y: number; label: string } | null>(null);
  const walkGpsWaypointsRef = useRef<Vec2[]>([]);

  // React HUD & Modal states
  const [characterLocation, setCharacterLocation] = useState<'inside' | 'outside'>(
    initialZone === 'dom' ? 'inside' : 'outside'
  );
  const [charModeHud, setCharModeHud] = useState<CharacterMode>(initialCharMode);
  const [nearbyCar, setNearbyCar] = useState<LiveParkedCar | null>(null);
  const [nearbyParkedBike, setNearbyParkedBike] = useState<LiveParkedBike | null>(null);
  const [nearbyCyclist, setNearbyCyclist] = useState<LiveCyclistNpc | null>(null);
  const [nearbyTrafficCar, setNearbyTrafficCar] = useState<LiveTrafficCar | null>(null);
  const [nearbyTrafficCarScreenPos, setNearbyTrafficCarScreenPos] = useState<{
    x: number;
    y: number;
    cw: number;
    ch: number;
  } | null>(null);
  const [activeCarjackingScene, setActiveCarjackingScene] = useState<ActiveCarjackingScene | null>(null);
  const [nearbyDealership, setNearbyDealership] = useState<LiveDealershipSpec | null>(null);
  const [nearbyService, setNearbyService] = useState<
    | 'real_estate'
    | 'amber_mall'
    | 'clothing_shop'
    | 'zabka'
    | 'gas_station'
    | 'highway_mop'
    | 'bike_shop'
    | 'militaria'
    | 'gsm_shop'
    | 'watch_shop'
    | 'luxury_clothing_shop'
    | 'nightclub'
    | 'luxury_hotel'
    | 'hospital'
    | 'police_station'
    | 'pharmacy'
    | 'clinic'
    | 'mops'
    | 'shelter'
    | 'restaurant_bistro'
    | 'restaurant_pizzeria'
    | 'restaurant_vip'
    | 'village_inn'
    | 'mega_gym'
    | 'school_campus'
    | 'auto_centrum_a2'
    | 'moto_center'
    | 'inpost_depot'
    | 'atm_bank'
    | 'nbp_bank'
    | null
  >(null);
  const [nearbyInPostParcel, setNearbyInPostParcel] = useState<InPostParcelItem | null>(null);
  const [nearUberTarget, setNearUberTarget] = useState(false);
  const [uberTargetDistM, setUberTargetDistM] = useState(0);
  const lastSyncedUberKeyRef = useRef<string | null>(null);
  const [nearOwnCar, setNearOwnCar] = useState(false);
  const [nearCyganAlley, setNearCyganAlley] = useState(false);
  const [nearHomeBed, setNearHomeBed] = useState(false);
  const [nearHomeFridge, setNearHomeFridge] = useState(false);
  const [nearHomeTable, setNearHomeTable] = useState(false);
  const [nearHomeWc, setNearHomeWc] = useState(false);
  const [nearBuildingWc, setNearBuildingWc] = useState(false);
  const [hideTheftPrompts, setHideTheftPrompts] = useState(false);
  const [pedestrianRestrainOpen, setPedestrianRestrainOpen] = useState(false);
  const topHudWrapperRef = useRef<HTMLDivElement | null>(null);
  const [sceneAnchors, setSceneAnchors] = useState<{
    cw: number;
    ch: number;
    ownCar?: { x: number; y: number };
    trafficCar?: { x: number; y: number };
    breakInCar?: { x: number; y: number };
    parkedBike?: { x: number; y: number };
    cyclist?: { x: number; y: number };
    dealership?: { x: number; y: number };
    service?: { x: number; y: number };
    doorway?: { x: number; y: number };
    residential?: { x: number; y: number };
    businessPlot?: { x: number; y: number };
    dziupla?: { x: number; y: number };
    inpostParcel?: { x: number; y: number };
    uberTarget?: { x: number; y: number };
    cygan?: { x: number; y: number };
    atmKiosk?: { x: number; y: number };
    busStop?: { x: number; y: number };
    railwayStation?: { x: number; y: number };
    platformDoor?: { x: number; y: number };
    boardableTrain?: { x: number; y: number };
    friendSpot?: { x: number; y: number };
    pedestrian?: { x: number; y: number };
    homeBed?: { x: number; y: number };
    homeFridge?: { x: number; y: number };
    homeTable?: { x: number; y: number };
    homeWc?: { x: number; y: number };
    interiorClerk?: { x: number; y: number };
    interiorWc?: { x: number; y: number };
    prisonInmate?: { x: number; y: number };
    prisonBed?: { x: number; y: number };
  } | null>(null);

  // Expanded city systems: Map ATMs, Pedestrians/Car Spotters/Night Weirdos, Hiding Alleys, Residential Buildings, Friends & Map Zoom
  const mapAtmsRef = useRef<LiveAtmKiosk[]>(generateRandomMapAtms(11));
  const pedestriansRef = useRef<LivePedestrianNpc[]>(createInitialCityPedestriansAndSpotters());
  const nextPedSpawnRef = useRef<number>(0.8);
  const lastSpotterPlayerToastMsRef = useRef<number>(0);
  const [mapZoom, setMapZoom] = useState<number>(1);
  const mapZoomRef = useRef<number>(1);
  mapZoomRef.current = mapZoom;
  const [liveSfxMuted, setLiveSfxMuted] = useState<boolean>(() => getLiveAudioMuted());
  const [audioMixerOpen, setAudioMixerOpen] = useState<boolean>(false);
  const lastFootstepPhaseRef = useRef<number>(0);
  const passingTrafficWhooshMapRef = useRef<Record<string, number>>({});
  const lastPassingWhooshGlobalMsRef = useRef<number>(0);

  const [seasonOverride, setSeasonOverride] = useState<SeasonId | 'auto'>('auto');
  const [weatherOverride, setWeatherOverride] = useState<WeatherConditionId | 'auto'>('auto');
  const [weatherMenuOpen, setWeatherMenuOpen] = useState(false);
  const [scheduleMenuOpen, setScheduleMenuOpen] = useState(false);
  const [autoWorkRunning, setAutoWorkRunning] = useState(false);
  const [autoWorkProgress, setAutoWorkProgress] = useState<{
    actionLabel: string;
    pct: number;
  } | null>(null);
  const onAutoWorkRunningChangeRef = useRef(onAutoWorkRunningChange);
  onAutoWorkRunningChangeRef.current = onAutoWorkRunningChange;
  const handleAutoWorkRunningChange = (running: boolean) => {
    setAutoWorkRunning(running);
    onAutoWorkRunningChangeRef.current?.(running);
  };
  useEffect(() => {
    return () => {
      onAutoWorkRunningChangeRef.current?.(false);
    };
  }, []);
  const seasonOverrideRef = useRef<SeasonId | 'auto'>('auto');
  const weatherOverrideRef = useRef<WeatherConditionId | 'auto'>('auto');
  seasonOverrideRef.current = seasonOverride;
  weatherOverrideRef.current = weatherOverride;
  const currentWeather = useMemo(
    () =>
      resolveLiveWeatherState({
        isoDate: save.currentDate,
        timeMinutes: save.currentTimeMinutes,
        seasonOverride,
        weatherOverride,
      }),
    [save.currentDate, save.currentTimeMinutes, seasonOverride, weatherOverride]
  );

  const [activeHidingAlley, setActiveHidingAlley] = useState<HidingAlleySpec | null>(null);
  const [nearbyResidentialBuilding, setNearbyResidentialBuilding] =
    useState<CityResidentialBuilding | null>(null);
  const [selectedResBuildingForModal, setSelectedResBuildingForModal] =
    useState<CityResidentialBuilding | null>(null);
  const [nearbyAtmKiosk, setNearbyAtmKiosk] = useState<LiveAtmKiosk | null>(null);
  const [openAtmKiosk, setOpenAtmKiosk] = useState<LiveAtmKiosk | null>(null);
  const [openGenericAtm, setOpenGenericAtm] = useState(false);
  const [nearbyFriendSpot, setNearbyFriendSpot] = useState<FriendHangoutSpotSpec | null>(null);
  const [openFriendSpot, setOpenFriendSpot] = useState<FriendHangoutSpotSpec | null>(null);
  const [nearbyPedestrian, setNearbyPedestrian] = useState<LivePedestrianNpc | null>(null);
  useEffect(() => {
    setPedestrianRestrainOpen(false);
  }, [nearbyPedestrian?.id]);
  const [openHospitalModal, setOpenHospitalModal] = useState(false);
  const [openPoliceStationModal, setOpenPoliceStationModal] = useState(false);
  const [openPoliceModalRoom, setOpenPoliceModalRoom] = useState<PoliceInteriorRoomId>('reception');
  const [activePoliceTransport, setActivePoliceTransport] = useState<{
    nextState: SaveGame;
    reason: string;
    officerName: string;
    handcuffed: boolean;
    carLabel: string;
    plateNumber: string;
    breathReadingLabel?: string;
    drugSummaryLabel?: string;
  } | null>(null);
  const [openPharmacyModal, setOpenPharmacyModal] = useState(false);
  const [openClinicModalRoom, setOpenClinicModalRoom] = useState<ClinicInteriorRoomSpec['id'] | null>(null);
  const [openMopsModal, setOpenMopsModal] = useState(false);
  const [openShelterModal, setOpenShelterModal] = useState(false);
  const [openNbpModal, setOpenNbpModal] = useState(false);
  const [openMBankBranchModal, setOpenMBankBranchModal] = useState(false);
  const [nearbyBusinessPlot, setNearbyBusinessPlot] = useState<BusinessPlotSpec | null>(null);
  const [openBusinessPlotModal, setOpenBusinessPlotModal] = useState<BusinessPlotSpec | null>(null);
  const [openMegaGymModal, setOpenMegaGymModal] = useState(false);
  const [openSchoolModal, setOpenSchoolModal] = useState(false);

  // Auto-open secondary school recruitment when 14yo graduate of 8th grade first approaches school on map
  useEffect(() => {
    if (
      nearbyService === 'school_campus' &&
      save.schoolEnrollmentPending &&
      !save.schoolRecruitmentFirstPromptDone &&
      !openSchoolModal
    ) {
      const marked = markSchoolRecruitmentPromptShown(save);
      if (marked !== save) {
        onUpdateSave(marked);
      }
      setOpenSchoolModal(true);
    }
  }, [nearbyService, save, openSchoolModal, onUpdateSave]);
  const [openAutoCentrumModal, setOpenAutoCentrumModal] = useState<{
    tab: 'mechanic' | 'tuning' | 'warranty' | 'insurance';
    facility: 'independent_mechanic' | 'aso_centrum';
    carId?: string;
  } | null>(null);
  const [openMotoCenterModal, setOpenMotoCenterModal] = useState(false);
  const [openRestaurantModal, setOpenRestaurantModal] = useState<RestaurantKind | null>(null);
  const [activeVenueOverlay, setActiveVenueOverlay] = useState<VenueStaySceneData | null>(null);
  const [activeInteriorBuilding, setActiveInteriorBuilding] = useState<EnterableBuildingSpec | null>(null);
  const [nearbyDoorwayBuilding, setNearbyDoorwayBuilding] = useState<EnterableBuildingSpec | null>(null);
  const [inCasinoCctvZone, setInCasinoCctvZone] = useState<boolean>(false);
  const [driveHud, setDriveHud] = useState<{
    speedKmh: number;
    rpm: number;
    gear: 'P' | 'D' | 'R';
    gearLabel: string;
    gearNum: number;
    throttle: number;
    isAutopilot: boolean;
    destLabel: string;
    patrolNearby: boolean;
    streetName: string;
    speedLimitKmh: number;
    roadBadge: string;
    inBuiltUpArea: boolean;
    inTunnel: boolean;
    steerDeg: number;
    braking: boolean;
    bsmLeft: boolean;
    bsmRight: boolean;
    policeBehind: boolean;
    fotoradarAheadM: number | null;
    nonHomologatedOnPublicRoad: boolean;
  }>({
    speedKmh: 0,
    rpm: 830,
    gear: 'P',
    gearLabel: 'D1',
    gearNum: 1,
    throttle: 0,
    isAutopilot: false,
    destLabel: '',
    patrolNearby: false,
    streetName: 'Miasto · Aleja Główna',
    speedLimitKmh: 50,
    roadBadge: 'MIASTO',
    inBuiltUpArea: true,
    inTunnel: false,
    steerDeg: 0,
    braking: false,
    bsmLeft: false,
    bsmRight: false,
    policeBehind: false,
    fotoradarAheadM: null,
    nonHomologatedOnPublicRoad: false,
  });
  const initialDrivingActive = initialCharMode === 'manual_drive';
  const [sceneryCameraMode, setSceneryCameraMode] = useState<'top_down' | 'cockpit_3d'>(
    initialDrivingActive ? 'cockpit_3d' : 'top_down'
  );
  const sceneryCameraModeRef = useRef<'top_down' | 'cockpit_3d'>(
    initialDrivingActive ? 'cockpit_3d' : 'top_down'
  );
  sceneryCameraModeRef.current = sceneryCameraMode;
  const [vehicleCamSettings, setVehicleCamSettings] = useState<VehicleCameraSettings>(() =>
    loadVehicleCameraSettings(initialOwnedCar?.id || 'default', initialOwnedCar)
  );
  const vehicleCamRef = useRef<VehicleCameraSettings>(vehicleCamSettings);
  vehicleCamRef.current = vehicleCamSettings;
  const [drivingControlsSettings, setDrivingControlsSettings] = useState<DrivingControlsSettings>(() =>
    loadDrivingControlsSettings()
  );
  const [cameraPanelOpen, setCameraPanelOpen] = useState<boolean>(false);
  const leftMirrorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const centerMirrorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rightMirrorCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeOwnedCarId = activeOwnedCar?.id || 'default';
  const [sceneryPhotosRev, setSceneryPhotosRev] = useState<number>(0);

  useEffect(() => {
    let active = true;
    void preloadAllVehicleSceneryMedia().then(() => {
      if (active) setSceneryPhotosRev((v) => v + 1);
    });
    const onPhotosChanged = () => {
      void preloadAllVehicleSceneryMedia().then(() => {
        if (active) setSceneryPhotosRev((v) => v + 1);
      });
    };
    window.addEventListener(VEHICLE_PHOTOS_CHANGED_EVENT, onPhotosChanged);
    return () => {
      active = false;
      window.removeEventListener(VEHICLE_PHOTOS_CHANGED_EVENT, onPhotosChanged);
    };
  }, []);

  useEffect(() => {
    const loaded = loadVehicleCameraSettings(activeOwnedCarId, activeOwnedCar);
    setVehicleCamSettings(loaded);
    vehicleCamRef.current = loaded;
  }, [activeOwnedCarId]);

  const handleChangeVehicleCamSettings = (next: VehicleCameraSettings) => {
    setVehicleCamSettings(next);
    vehicleCamRef.current = next;
    saveVehicleCameraSettings(activeOwnedCarId, next);
  };

  const handleResetVehicleCamSettings = () => {
    const def = resetVehicleCameraSettings(activeOwnedCarId, activeOwnedCar);
    setVehicleCamSettings(def);
    vehicleCamRef.current = def;
    showToast('ok', 'Przywrócono domyślne ustawienia kamery dla tego pojazdu.');
  };

  const handleChangeDrivingControlsSettings = (next: DrivingControlsSettings) => {
    setDrivingControlsSettings(next);
    saveDrivingControlsSettings(next);
  };

  const handleSelectCameraView = (mode: DrivingCameraViewMode | 'top_down') => {
    if (mordLukSessionRef.current) {
      setSceneryCameraMode('cockpit_3d');
      sceneryCameraModeRef.current = 'cockpit_3d';
      handleChangeVehicleCamSettings({
        ...vehicleCamRef.current,
        viewMode: 'cockpit',
      });
      showToast('err', 'Podczas egzaminu WORD obowiązuje wyłącznie widok z wnętrza pojazdu.');
      return;
    }
    if (mode === 'top_down') {
      setSceneryCameraMode('top_down');
      sceneryCameraModeRef.current = 'top_down';
      return;
    }
    setSceneryCameraMode('cockpit_3d');
    sceneryCameraModeRef.current = 'cockpit_3d';
    handleChangeVehicleCamSettings({
      ...vehicleCamRef.current,
      viewMode: mode,
    });
  };

  const [wiperMode, setWiperMode] = useState<'off' | 'auto' | 'slow' | 'fast'>('auto');
  const [radioStation, setRadioStation] = useState<RadioStationId>('off');
  const [radioMuted, setRadioMuted] = useState<boolean>(() => getAudioVolumeSettings().radioMuted);
  const [radioVolumePct, setRadioVolumePct] = useState<number>(() => getAudioVolumeSettings().radioPct);

  useEffect(() => {
    return subscribeAudioVolumeSettings((s) => {
      setLiveSfxMuted(s.masterMuted || s.ambientMuted);
      setEngineAudioMuted(s.masterMuted || s.engineMuted);
      setRadioMuted(s.radioMuted);
      setRadioVolumePct(s.radioPct);
    });
  }, []);

  // Speed Limiter, Headlights (OFF/DRL/LOW) & Realistic ADAS States
  const [customSpeedLimitKmh, setCustomSpeedLimitKmh] = useState<number | null>(50);
  const customSpeedLimitRef = useRef<number | null>(50);
  customSpeedLimitRef.current = customSpeedLimitKmh;
  const [speedLimitInput, setSpeedLimitInput] = useState<string>('50');
  const [speedLimitMenuOpen, setSpeedLimitMenuOpen] = useState<boolean>(false);

  const [drivingStyle, setDrivingStyle] = useState<EditableDriveStyle>('normal');
  const drivingStyleRef = useRef<EditableDriveStyle>('normal');
  drivingStyleRef.current = drivingStyle;
  const [driveStyleMenuOpen, setDriveStyleMenuOpen] = useState<boolean>(false);

  const initialAutoLights = initialOwnedCar
    ? getCarAdasCapabilities(initialOwnedCar).hasAutoLights
    : false;
  const [headlightsMode, setHeadlightsMode] = useState<'off' | 'drl' | 'low'>(
    initialAutoLights ? 'low' : 'off'
  );
  const headlightsModeRef = useRef<'off' | 'drl' | 'low'>(
    initialAutoLights ? 'low' : 'off'
  );
  headlightsModeRef.current = headlightsMode;

  const [laneAssistEnabled, setLaneAssistEnabled] = useState<boolean>(true);
  const laneAssistEnabledRef = useRef<boolean>(true);
  laneAssistEnabledRef.current = laneAssistEnabled;

  const [gearbox, setGearbox] = useState<GearboxPosition>('D');
  const gearboxRef = useRef<GearboxPosition>('D');
  gearboxRef.current = gearbox;
  const brandSystem = useMemo(
    () =>
      getBrandDriveModeSystem(
        activeOwnedCar ||
          usableOwnedCars[0] ||
          ({
            config: { brand: 'Audi', modelName: 'A4', trimName: 'Standard', hp: 150, trimLevel: 1 },
            year: 2020,
            mileageKm: 10000,
            conditionPct: 100,
          } as unknown as OwnedCar)
      ),
    [activeOwnedCar, usableOwnedCars]
  );
  const brandSystemRef = useRef(brandSystem);
  brandSystemRef.current = brandSystem;
  const [activeModeId, setActiveModeId] = useState<string>(() => brandSystem.defaultModeId);
  const activeModeIdRef = useRef<string>(activeModeId);
  activeModeIdRef.current = activeModeId;
  const [exhaustFlapsOpen, setExhaustFlapsOpen] = useState<boolean>(false);
  const exhaustFlapsOpenRef = useRef<boolean>(false);
  exhaustFlapsOpenRef.current = exhaustFlapsOpen;
  const [engineRunning, setEngineRunning] = useState<boolean>(true);
  const engineRunningRef = useRef<boolean>(true);
  engineRunningRef.current = engineRunning;
  const [ignitionCranking, setIgnitionCranking] = useState<boolean>(false);
  const ignitionCrankTimerRef = useRef<number | null>(null);
  const [engineAudioMuted, setEngineAudioMuted] = useState<boolean>(() => carEngineAudio.isMuted());
  const [windowsOpen, setWindowsOpen] = useState<boolean>(false);
  const windowsOpenRef = useRef<boolean>(false);
  windowsOpenRef.current = windowsOpen;
  const initialColdTemp = Math.max(10, Math.min(34, Math.round(currentWeather.temperatureC + 8)));
  const engineTempRef = useRef<number>(initialColdTemp);
  const [engineTempHud, setEngineTempHud] = useState<number>(initialColdTemp);
  const radioPlayingRef = useRef<boolean>(false);
  radioPlayingRef.current = radioStation !== 'off' && !radioMuted;
  const liveEngineRpmRef = useRef<number>(830);
  const liveEngineGearRef = useRef<{ gearLabel: string; gearNum: number; throttle: number }>({
    gearLabel: 'D1',
    gearNum: 1,
    throttle: 0,
  });
  const [infotainmentOpen, setInfotainmentOpen] = useState<boolean>(false);

  const handleToggleEngineAudio = () => {
    const nextMuted = carEngineAudio.toggleMute();
    setEngineAudioMuted(nextMuted);
    if (!nextMuted) {
      carEngineAudio.unlockFromGesture();
    }
  };

  const handleSelectDriveModeLive = (modeId: string) => {
    carEngineAudio.unlockFromGesture();
    setActiveModeId(modeId);
    activeModeIdRef.current = modeId;
    const found = brandSystem.modes.find((m) => m.id === modeId);
    if (found && brandSystem.hasExhaustFlaps) {
      setExhaustFlapsOpen(found.autoOpenExhaustFlaps);
      exhaustFlapsOpenRef.current = found.autoOpenExhaustFlaps;
    }
  };

  const handleToggleEngineLive = () => {
    const next = !engineRunningRef.current;
    engineRunningRef.current = next;
    setEngineRunning(next);
    carEngineAudio.unlockFromGesture();
    if (ignitionCrankTimerRef.current !== null) {
      window.clearTimeout(ignitionCrankTimerRef.current);
      ignitionCrankTimerRef.current = null;
    }
    if (next) {
      const activeCar = activeOwnedCarRef.current ?? undefined;
      carEngineAudio.triggerStarterCrank(activeCar, engineTempRef.current);
      playLiveSfx('engine');
      liveEngineRpmRef.current = Math.max(liveEngineRpmRef.current, 1480);
      setIgnitionCranking(true);
      ignitionCrankTimerRef.current = window.setTimeout(() => {
        setIgnitionCranking(false);
        ignitionCrankTimerRef.current = null;
      }, 650);
    } else {
      setIgnitionCranking(false);
      carEngineAudio.triggerEngineShutoff(
        activeOwnedCarRef.current ?? undefined,
        engineTempRef.current
      );
      playLiveSfx('turn_tick');
    }
  };

  useEffect(() => {
    return () => {
      if (ignitionCrankTimerRef.current !== null) {
        window.clearTimeout(ignitionCrankTimerRef.current);
        ignitionCrankTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    setActiveModeId(brandSystem.defaultModeId);
    activeModeIdRef.current = brandSystem.defaultModeId;
    if (!brandSystem.hasExhaustFlaps) {
      setExhaustFlapsOpen(false);
      exhaustFlapsOpenRef.current = false;
    }
  }, [activeOwnedCar?.id, brandSystem.defaultModeId, brandSystem.hasExhaustFlaps]);
  const keyFobBlinkerPulseRef = useRef<{
    startedAtMs: number;
    untilMs: number;
    pattern: 'lock' | 'unlock' | 'trunk';
  }>({ startedAtMs: 0, untilMs: 0, pattern: 'lock' });
  const triggerKeyFobBlinkerPulse = (pattern: 'lock' | 'unlock' | 'trunk') => {
    const now = performance.now();
    keyFobBlinkerPulseRef.current = {
      startedAtMs: now,
      untilMs: now + (pattern === 'lock' ? 920 : pattern === 'unlock' ? 760 : 520),
      pattern,
    };
  };
  const keylessProximityRef = useRef<{
    carId: string | null;
    wasInsideRange: boolean;
    manualLockSuppressUntilLeave: boolean;
    lastAutoMs: number;
  }>({
    carId: null,
    wasInsideRange: false,
    manualLockSuppressUntilLeave: false,
    lastAutoMs: 0,
  });
  const [keylessHudTransition, setKeylessHudTransition] = useState<'idle' | 'locking' | 'unlocking'>('idle');
  const keylessTransitionTimerRef = useRef<number | null>(null);

  const [aebEnabled, setAebEnabled] = useState<boolean>(true);
  const aebEnabledRef = useRef<boolean>(true);
  aebEnabledRef.current = aebEnabled;

  const [adasAlertBanner, setAdasAlertBanner] = useState<{
    text: string;
    tone: 'info' | 'warn' | 'crit';
  } | null>(null);
  const lastAdasWarnMsRef = useRef<number>(0);
  const lastAebBrakeMsRef = useRef<number>(0);
  const emergencyPullOverRef = useRef<boolean>(false);
  const [emergencyPullOverActive, setEmergencyPullOverActive] = useState<boolean>(false);
  const inCityTunnelRef = useRef<boolean>(false);

  // Autopilot EXTRA: Automated InPost package delivery & autonomous re-routing
  const [autopilotExtraInPost, setAutopilotExtraInPost] = useState<boolean>(false);
  const autopilotExtraInPostRef = useRef<boolean>(false);
  autopilotExtraInPostRef.current = autopilotExtraInPost;
  const autopilotExtraParcelIdRef = useRef<string | null>(null);

  // World Map GPS Modal, Active Speed Cameras (Fotoradary) & Line-of-Sight Police Radar Warnings
  const [worldMapModalOpen, setWorldMapModalOpen] = useState<boolean>(false);
  const [speedCameraFlashUntilMs, setSpeedCameraFlashUntilMs] = useState<number>(0);
  const speedCameraCooldownsRef = useRef<Record<string, number>>({});
  const policeRadarFineCooldownsRef = useRef<Record<string, number>>({});
  const [fineHistory, setFineHistory] = useState<SpeedFineRecord[]>([]);
  const [visiblePoliceRadarWarning, setVisiblePoliceRadarWarning] = useState<{
    id: string;
    label: string;
    limitKmh: number;
    distMeters: number;
  } | null>(null);

  // Public Transit: City Bus Line 105 & Bus Stops & Rare Kanar Checks
  const cityBusesRef = useRef<LiveCityBus[]>(createInitialCityBuses());
  const busRideRef = useRef<{
    busId: string;
    ticketMode: BusBoardingMode;
    hasValidTicket: boolean;
    targetStopId: string | null;
    requestNextStopExit: boolean;
    kanarCheckedThisRide: boolean;
    rideElapsedSec: number;
    kanarCheckAtSec: number;
  } | null>(null);
  const nearbyBusStopIdRef = useRef<string | null>(null);
  const [nearbyBusStop, setNearbyBusStop] = useState<CityBusStop | null>(null);
  const [openBusStopModal, setOpenBusStopModal] = useState<CityBusStop | null>(null);
  const [nearbyRailwayStation, setNearbyRailwayStation] = useState<RailwayStationSpec | null>(null);
  const [openRailwayStationId, setOpenRailwayStationId] = useState<RailwayStationId | null>(null);
  const [activeShopRobbery, setActiveShopRobbery] = useState<ShopRobberySession | null>(null);
  const robbedShopsCooldownRef = useRef<Record<string, number>>({});
  const [activeBusRideHud, setActiveBusRideHud] = useState<{
    busId: string;
    nextStopName: string;
    atStopName: string | null;
    ticketMode: BusBoardingMode;
    targetStopName: string | null;
    requestExit: boolean;
  } | null>(null);
  const [kanarInspectionModal, setKanarInspectionModal] = useState<{ stopName: string } | null>(null);
  const kanarModalOpenRef = useRef<boolean>(false);
  kanarModalOpenRef.current = Boolean(kanarInspectionModal);

  // Live PKP Train Riding + Inside Carriage Seating + Conductor Check
  const trainRideRef = useRef<{
    trainId: string;
    hasValidTicket: boolean;
    targetStationId: RailwayStationId | null;
    originStationId: RailwayStationId | null;
    leftOriginStation: boolean;
    requestNextStopExit: boolean;
    conductorCheckedThisRide: boolean;
    rideElapsedSec: number;
    conductorCheckAtSec: number;
    carIndex: number;
    seatCarIndex: number | null;
    seatId: string | null;
    seatedRestAccSec: number;
  } | null>(null);
  const [activeTrainRideHud, setActiveTrainRideHud] = useState<ActiveTrainRideHudState | null>(null);
  const [trainViewMode, setTrainViewMode] = useState<'inside' | 'map'>('inside');
  const [trainConductorModal, setTrainConductorModal] = useState<{
    trainLabel: string;
    nearStationName: string;
  } | null>(null);
  const trainConductorModalOpenRef = useRef<boolean>(false);
  trainConductorModalOpenRef.current = Boolean(trainConductorModal);
  const [nearbyPlatformDoorway, setNearbyPlatformDoorway] = useState<EnterableBuildingSpec | null>(null);
  const nearbyPlatformDoorwayRef = useRef<EnterableBuildingSpec | null>(null);
  const [nearbyBoardableTrain, setNearbyBoardableTrain] = useState<{
    trainId: string;
    trainNumber: string;
    trainName: string;
    stationId: RailwayStationId;
    stationCity: string;
  } | null>(null);
  const nearbyBoardableTrainRef = useRef<{
    trainId: string;
    trainNumber: string;
    trainName: string;
    stationId: RailwayStationId;
    stationCity: string;
    x: number;
    y: number;
  } | null>(null);
  const [activePoliceStop, setActivePoliceStop] = useState<ActivePoliceStopContext | null>(null);
  const activePoliceStopRef = useRef<ActivePoliceStopContext | null>(null);
  activePoliceStopRef.current = activePoliceStop;
  const policeInterceptRef = useRef<LivePoliceInterceptState | null>(null);
  const [policeInterceptHud, setPoliceInterceptHud] = useState<PoliceInterceptHudState | null>(null);
  const lastInterceptHudSyncMsRef = useRef<number>(0);

  const [activeBreakInCar, setActiveBreakInCar] = useState<LiveParkedCar | null>(null);
  const [activeBikeTheftTarget, setActiveBikeTheftTarget] = useState<LiveParkedBike | null>(null);
  const [bikeCutProgress, setBikeCutProgress] = useState<number>(0);
  const [bikeCutBurst, setBikeCutBurst] = useState<{
    id: number;
    kind: TensionParticleBurstKind;
  } | null>(null);
  const [activeCyclistRobberyTarget, setActiveCyclistRobberyTarget] = useState<LiveCyclistNpc | null>(null);
  const [cyclistRobberyExec, setCyclistRobberyExec] = useState<ExecutingTensionState | null>(null);
  const [cyclistBurst, setCyclistBurst] = useState<{
    id: number;
    kind: TensionParticleBurstKind;
  } | null>(null);
  const [pedestrianTakedownExec, setPedestrianTakedownExec] = useState<ExecutingTensionState | null>(
    null
  );
  const [pedestrianBurst, setPedestrianBurst] = useState<{
    id: number;
    kind: TensionParticleBurstKind;
  } | null>(null);
  const worldParticlesRef = useRef<WorldParticle[]>([]);
  const hudTensionTimerRef = useRef<number | null>(null);
  const hudBurstCounterRef = useRef<number>(1);

  useEffect(() => {
    return () => {
      if (hudTensionTimerRef.current !== null) {
        window.clearInterval(hudTensionTimerRef.current);
        hudTensionTimerRef.current = null;
      }
    };
  }, []);

  const lastCanardNoticeIdRef = useRef<string | null>(save.legal?.lastLegalNotice?.id ?? null);
  useEffect(() => {
    const notice = save.legal?.lastLegalNotice;
    if (!notice || notice.id === lastCanardNoticeIdRef.current) return;
    lastCanardNoticeIdRef.current = notice.id;
    if (notice.text.includes('FOTORADAR CANARD')) {
      showToast('err', notice.text);
      playLiveSfx('alarm');
    }
  }, [save.legal?.lastLegalNotice?.id, save.legal?.lastLegalNotice?.text]);

  const spawnWorldParticles = (x: number, y: number, kind: WorldParticle['kind']) => {
    const palette =
      kind === 'gunshot'
        ? ['#fef08a', '#fb923c', '#ef4444', '#ffffff']
        : kind === 'knife'
          ? ['#dc2626', '#f43f5e', '#fda4af', '#e2e8f0']
          : kind === 'punch'
            ? ['#fbbf24', '#f97316', '#ef4444', '#ffffff']
            : kind === 'stealth'
              ? ['#38bdf8', '#22d3ee', '#818cf8', '#a7f3d0']
              : kind === 'cash'
                ? ['#22c55e', '#4ade80', '#facc15', '#bbf7d0']
                : ['#fde047', '#fb923c', '#f59e0b', '#ffffff'];
    const count = kind === 'gunshot' || kind === 'knife' ? 24 : 18;
    const list = worldParticlesRef.current;

    if (kind === 'gunshot' || kind === 'punch' || kind === 'stealth' || kind === 'knife') {
      list.push({
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 6,
        color: palette[0],
        life: 0.42,
        maxLife: 0.42,
        kind,
        ring: true,
      });
    }

    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = kind === 'stealth' ? 35 + Math.random() * 80 : 65 + Math.random() * 155;
      const maxLife = kind === 'stealth' ? 0.65 + Math.random() * 0.25 : 0.45 + Math.random() * 0.35;
      list.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: kind === 'gunshot' ? 2.6 + Math.random() * 2.4 : 2 + Math.random() * 2.2,
        color: palette[i % palette.length],
        life: maxLife,
        maxLife,
        kind,
      });
    }
    if (list.length > 160) {
      worldParticlesRef.current = list.slice(-160);
    }
  };

  const runHudTensionExecution = (
    setExec: React.Dispatch<React.SetStateAction<ExecutingTensionState | null>>,
    setBurst: React.Dispatch<
      React.SetStateAction<{ id: number; kind: TensionParticleBurstKind } | null>
    >,
    label: string,
    kind: TensionParticleBurstKind,
    durationMs: number,
    onDone: () => void
  ) => {
    if (hudTensionTimerRef.current !== null) {
      window.clearInterval(hudTensionTimerRef.current);
      hudTensionTimerRef.current = null;
    }
    hudBurstCounterRef.current += 1;
    setBurst({ id: hudBurstCounterRef.current, kind });
    const started = performance.now();
    setExec({ label, progress: 8, kind });
    hudTensionTimerRef.current = window.setInterval(() => {
      const elapsed = performance.now() - started;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      if (pct >= 100) {
        if (hudTensionTimerRef.current !== null) {
          window.clearInterval(hudTensionTimerRef.current);
          hudTensionTimerRef.current = null;
        }
        setExec(null);
        hudBurstCounterRef.current += 1;
        setBurst({ id: hudBurstCounterRef.current, kind });
        onDone();
      } else {
        setExec({ label, progress: pct, kind });
      }
    }, 36);
  };
  const [openDealershipModal, setOpenDealershipModal] = useState<LiveDealershipSpec | null>(null);
  const [openRealEstateModal, setOpenRealEstateModal] = useState(false);
  const [openRealEstateInitialSection, setOpenRealEstateInitialSection] = useState<'properties' | 'hotels'>('properties');
  const [openNightclubModal, setOpenNightclubModal] = useState(false);
  const [selectedNightclubId, setSelectedNightclubId] = useState<NightclubId>('club_puls');
  const [clubPayMethod, setClubPayMethod] = useState<'bank' | 'cash'>('bank');
  const [openHideoutModal, setOpenHideoutModal] = useState(false);
  const [openDziuplaDriveInModal, setOpenDziuplaDriveInModal] = useState(false);
  const [nearDziuplaZone, setNearDziuplaZone] = useState(false);
  const nearDziuplaZoneRef = useRef(false);
  const [dziuplaDistM, setDziuplaDistM] = useState<number>(0);
  const [pendingChopShopSession, setPendingChopShopSession] = useState<ActiveDrivingSession | null>(null);
  const [openAmberMallModal, setOpenAmberMallModal] = useState(false);
  const [openClothingShopModal, setOpenClothingShopModal] = useState(false);
  const [openLuxuryClothingShopModal, setOpenLuxuryClothingShopModal] = useState(false);
  const [openHomeDeliveryModal, setOpenHomeDeliveryModal] = useState(false);
  const [openHomeGymModal, setOpenHomeGymModal] = useState(false);
  const [openHomeComputerModal, setOpenHomeComputerModal] = useState(false);
  const [openWatchShopModal, setOpenWatchShopModal] = useState(false);
  const [openZabkaModal, setOpenZabkaModal] = useState(false);
  const [openZabkaJobModal, setOpenZabkaJobModal] = useState<{ storeId: string; storeName: string } | null>(null);
  const [openInPostModal, setOpenInPostModal] = useState(false);
  const [openMordFacilityRoom, setOpenMordFacilityRoom] = useState<MordRoomId | null>(null);
  const [activeMordRoom, setActiveMordRoom] = useState<MordInteriorRoomSpec | null>(null);
  const activeMordRoomRef = useRef<MordInteriorRoomSpec | null>(null);
  const [activeClinicRoom, setActiveClinicRoom] = useState<ClinicInteriorRoomSpec | null>(null);
  const activeClinicRoomRef = useRef<ClinicInteriorRoomSpec | null>(null);
  const [activePoliceRoom, setActivePoliceRoom] = useState<PoliceInteriorRoomSpec | null>(null);
  const activePoliceRoomRef = useRef<PoliceInteriorRoomSpec | null>(null);
  const [activeMordPracticalBooking, setActiveMordPracticalBooking] = useState<MordExamBooking | null>(null);
  const [mordPracticalResultModal, setMordPracticalResultModal] = useState<{
    passed: boolean;
    examiner: MordExaminerProfile;
    reasonNote: string;
    date: string;
    timeMinutes: number;
    category: MordLicenseCategory;
  } | null>(null);
  const mordLukSessionRef = useRef<{
    booking: MordExamBooking;
    examiner: MordExaminerProfile;
    examVehicle: OwnedCar;
    x: number;
    y: number;
    angle: number;
    speed: number;
    steerInput: number;
    braking: boolean;
    reversing: boolean;
    stage:
      | 'drive_forward'
      | 'reverse_curve'
      | 'luk_passed_ready'
      | 'yard_extra_task'
      | 'city_route'
      | 'stage_passed'
      | 'done';
    attempt: 1 | 2;
    touchedLine: boolean;
    hitConeId: string | null;
    errorCooldownSec: number;
    stageBanner: string | null;
    stageBannerUntilMs: number;
    examinerLine: string;
    stoppedInEndSec: number;
    stoppedInStartSec: number;
    stoppedInExtraBoxSec: number;
    stagePassedAtMs: number;
    lastHudSyncMs: number;
    extraYardTask: MordYardTaskId | null;
    routeWaypoints: MordExamRouteWaypoint[];
    routeIndex: number;
    cityStopHoldSec: number;
    offRoadGraceSec: number;
    speedViolationSec: number;
  } | null>(null);
  const [mordLukHud, setMordLukHud] = useState<{
    stage:
      | 'drive_forward'
      | 'reverse_curve'
      | 'luk_passed_ready'
      | 'yard_extra_task'
      | 'city_route'
      | 'stage_passed';
    attempt: 1 | 2;
    speedKmh: number;
    steerDeg: number;
    braking: boolean;
    gasPressed: boolean;
    reversing: boolean;
    examinerName: string;
    examinerLine: string;
    stageBanner: string | null;
    touchedLine: boolean;
    category: string;
    extraYardTask: MordYardTaskId | null;
    examVehicle: OwnedCar;
    routeIndex: number;
    routeTotal: number;
    routeWaypointLabel: string;
    routeLimitKmh: number;
    distanceToCheckpointM: number;
  } | null>(null);
  const [openCyganModal, setOpenCyganModal] = useState(false);
  const [cyganSelectedId, setCyganSelectedId] = useState<StreetSubstanceId>('cannabis');
  const [cyganGrams, setCyganGrams] = useState<number>(1);
  const [cyganUseCannabisGrams, setCyganUseCannabisGrams] = useState<number>(0.5);
  const [cyganUsePowderGrams, setCyganUsePowderGrams] = useState<number>(0.5);
  const [openGasModal, setOpenGasModal] = useState(false);
  const [gasModalTab, setGasModalTab] = useState<'fuel' | 'alcohol'>('fuel');
  const [selectedFuelQuality, setSelectedFuelQuality] = useState<FuelQualityType>('standard');
  const [openMilitariaModal, setOpenMilitariaModal] = useState(false);
  const [openGsmShopModal, setOpenGsmShopModal] = useState(false);
  const [militariaDept, setMilitariaDept] = useState<'all' | 'defense' | 'disguise' | 'gloves' | 'tools'>('all');
  const [openBikeShopModal, setOpenBikeShopModal] = useState(false);
  const [bikeShopTab, setBikeShopTab] = useState<'salon' | 'my_bikes' | 'fence'>('salon');
  const [openBedSleepModal, setOpenBedSleepModal] = useState(false);
  const [openFridgeModal, setOpenFridgeModal] = useState(false);
  const [openUnderBedModal, setOpenUnderBedModal] = useState(false);
  const [openHomeTableModal, setOpenHomeTableModal] = useState(false);
  const [openWcToiletModal, setOpenWcToiletModal] = useState<{ locationLabel: string } | null>(null);
  const [wcUseCannabisGrams, setWcUseCannabisGrams] = useState<number>(0.5);
  const [wcUsePowderGrams, setWcUsePowderGrams] = useState<number>(0.5);
  const [openCarStashModal, setOpenCarStashModal] = useState(false);
  const [openCaptiveModal, setOpenCaptiveModal] = useState(false);
  const [pedestrianRestraintChoice, setPedestrianRestraintChoice] =
    useState<RestraintMode>('hands_and_legs');
  const [openInventoryModal, setOpenInventoryModal] = useState(false);
  const [openCarSleepModal, setOpenCarSleepModal] = useState(false);
  const [selectedInmateId, setSelectedInmateId] = useState<PrisonInmateId | null>(null);
  const [nearbyInmateId, setNearbyInmateId] = useState<PrisonInmateId | null>(null);
  const [nearPrisonBed, setNearPrisonBed] = useState(false);
  const [prisonTab, setPrisonTab] = useState<PrisonPanelTab>('sentence');
  const [shopPayMethod, setShopPayMethod] = useState<'bank' | 'cash'>('bank');
  const [zabkaCategory, setZabkaCategory] = useState<'all' | InventoryCategory>('all');
  const [zabkaCart, setZabkaCart] = useState<Record<string, number>>({});

  // Overhead action bubble + smoking visual animation refs
  const overheadBubbleRef = useRef<{ text: string; untilMs: number } | null>(null);
  const smokingRef = useRef<{
    activeUntilMs: number;
    isVape: boolean;
    isCannabis: boolean;
    doseGrams: number;
  }>({
    activeUntilMs: 0,
    isVape: false,
    isCannabis: false,
    doseGrams: 0.5,
  });

  // Navigation & 3-Mode Transport Panel State
  const [navOpen, setNavOpen] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<TravelTarget | null>(null);
  const [transportMode, setTransportMode] = useState<TransportMode>('walk');
  const [uberPayMethod, setUberPayMethod] = useState<'bank' | 'cash'>('bank');

  // Passenger Seating & Seat Selection
  const [currentSeatId, setCurrentSeatId] = useState<VehicleSeatId>('driver');
  const currentSeatIdRef = useRef<VehicleSeatId>('driver');
  currentSeatIdRef.current = currentSeatId;
  const [passengerCarContext, setPassengerCarContext] = useState<{
    kind: 'own_car' | 'traffic_car';
    carId: string;
    brand: string;
    modelName: string;
    plateNumber: string;
    seatsCount: number;
    doorsCount: number;
    carClass: LiveCarClass;
    vehicleKind?: LiveTrafficVehicleKind;
    canTakeDriverSeat: boolean;
    x: number;
    y: number;
    angle: number;
  } | null>(null);
  const passengerCarContextRef = useRef(passengerCarContext);
  passengerCarContextRef.current = passengerCarContext;
  const driverProfilesByCarIdRef = useRef<Record<string, TrafficDriverProfile>>({});
  const [forcedRideInitialTab, setForcedRideInitialTab] = useState<'secluded' | 'atm' | 'addresses'>('secluded');
  const [casualBankInquiry, setCasualBankInquiry] = useState<{
    carId: string;
    driverName: string;
    bankBalancePln: number;
    onlineLoanMaxPln: number;
    reply: string;
  } | null>(null);

  const [uberSelectedSeat, setUberSelectedSeat] = useState<VehicleSeatId>('rear_right');

  const [activeAlarmBanner, setActiveAlarmBanner] = useState(false);
  const [policeAlertActive, setPoliceAlertActive] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Floating PiP state
  const [pipMinimized, setPipMinimized] = useState(false);
  const [pipPos, setPipPos] = useState<{ x: number; y: number } | null>(null);
  const [pipDragging, setPipDragging] = useState(false);
  const dragSessionRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origLeft: number;
    origTop: number;
    width: number;
    height: number;
    moved: boolean;
  } | null>(null);

  const insideBuildingModal = Boolean(
    openDealershipModal ||
      openRealEstateModal ||
      openNightclubModal ||
      openHideoutModal ||
      openDziuplaDriveInModal ||
      openAmberMallModal ||
      openClothingShopModal ||
      openLuxuryClothingShopModal ||
      openHomeDeliveryModal ||
      openHomeGymModal ||
      openHomeComputerModal ||
      openWatchShopModal ||
      openZabkaModal ||
      openZabkaJobModal ||
      openInPostModal ||
      openMordFacilityRoom ||
      openGasModal ||
      openMilitariaModal ||
      openGsmShopModal ||
      openBikeShopModal ||
      openHospitalModal ||
      openPoliceStationModal ||
      openPharmacyModal ||
      Boolean(openClinicModalRoom) ||
      openMopsModal ||
      openShelterModal ||
      openNbpModal ||
      openMBankBranchModal ||
      openBusinessPlotModal ||
      openMegaGymModal ||
      openSchoolModal ||
      openAutoCentrumModal ||
      openMotoCenterModal ||
      openRestaurantModal ||
      activeVenueOverlay
  );
  const insideBuildingModalRef = useRef(false);
  insideBuildingModalRef.current = insideBuildingModal;

  const anyModalOpenRef = useRef(false);
  anyModalOpenRef.current = Boolean(
    activeBreakInCar ||
      activeBikeTheftTarget ||
      activeCyclistRobberyTarget ||
      openDealershipModal ||
      openRealEstateModal ||
      openNightclubModal ||
      openHideoutModal ||
      openDziuplaDriveInModal ||
      pendingChopShopSession ||
      openAmberMallModal ||
      openClothingShopModal ||
      openLuxuryClothingShopModal ||
      openHomeDeliveryModal ||
      openHomeGymModal ||
      openHomeComputerModal ||
      openWatchShopModal ||
      openZabkaModal ||
      Boolean(openZabkaJobModal) ||
      openInPostModal ||
      Boolean(openMordFacilityRoom) ||
      Boolean(activeMordPracticalBooking) ||
      Boolean(mordPracticalResultModal) ||
      openCyganModal ||
      openGasModal ||
      openMilitariaModal ||
      openGsmShopModal ||
      openBikeShopModal ||
      openBedSleepModal ||
      openFridgeModal ||
      openUnderBedModal ||
      openHomeTableModal ||
      Boolean(openWcToiletModal) ||
      openCarStashModal ||
      openCaptiveModal ||
      openInventoryModal ||
      openCarSleepModal ||
      openHospitalModal ||
      openPoliceStationModal ||
      openPharmacyModal ||
      Boolean(openClinicModalRoom) ||
      openMopsModal ||
      openShelterModal ||
      openNbpModal ||
      openMBankBranchModal ||
      Boolean(openBusinessPlotModal) ||
      openMegaGymModal ||
      openSchoolModal ||
      Boolean(openAutoCentrumModal) ||
      openMotoCenterModal ||
      Boolean(openRestaurantModal) ||
      Boolean(openAtmKiosk) ||
      openGenericAtm ||
      Boolean(openFriendSpot) ||
      Boolean(activeVenueOverlay) ||
      Boolean(openBusStopModal) ||
      Boolean(openRailwayStationId) ||
      Boolean(activeShopRobbery) ||
      Boolean(kanarInspectionModal) ||
      Boolean(trainConductorModal) ||
      Boolean(activePoliceStop) ||
      Boolean(activePoliceTransport) ||
      Boolean(activeCarjackingScene) ||
      selectedInmateId ||
      Boolean(save.activeDrive?.isDriving && save.activeDrive.isChopShopEscape && !isPlayerInPrison(save))
  );
  const nearbyCarIdRef = useRef<string | null>(null);
  const nearbyParkedBikeIdRef = useRef<string | null>(null);
  const nearbyCyclistIdRef = useRef<string | null>(null);
  const nearbyTrafficCarRef = useRef<LiveTrafficCar | null>(null);
  const nearbyTrafficCarIdRef = useRef<string | null>(null);
  const nearbyTrafficCarScreenPosRef = useRef<{ x: number; y: number; cw: number; ch: number } | null>(null);
  const carjackingSceneRef = useRef<ActiveCarjackingScene | null>(null);
  const carjackingCloseTimerRef = useRef<number | null>(null);
  const [activeForcedRide, setActiveForcedRide] = useState<ActiveForcedRideState | null>(null);
  const forcedRideRef = useRef<ActiveForcedRideState | null>(null);
  forcedRideRef.current = activeForcedRide;
  const shopStandingCooldownsRef = useRef<Record<string, number>>({});
  const lastShopStandingSyncMsRef = useRef<number>(0);
  const preTheftLegalSnapshotRef = useRef<Record<string, SaveGame['legal']>>({});
  const forcedRidePreResolvedCarRef = useRef<{
    carId: string;
    stolenCar: OwnedCar;
    reportedToPolice: boolean;
    message: string;
  } | null>(null);
  const nearbyDealerIdRef = useRef<string | null>(null);
  const nearbyAtmKioskIdRef = useRef<string | null>(null);
  const nearbyPedestrianIdRef = useRef<string | null>(null);
  const nearbyFriendSpotIdRef = useRef<string | null>(null);
  const activeHidingAlleyIdRef = useRef<string | null>(null);
  const nearbyResidentialBuildingIdRef = useRef<string | null>(null);
  const nearbyBusinessPlotIdRef = useRef<BusinessPlotSpec['id'] | null>(null);
  const nearOwnCarRef = useRef<boolean>(false);
  const nearCyganAlleyRef = useRef<boolean>(false);
  const nearbyHomeDoorwayIdRef = useRef<string | null>(null);
  const enteredHomeLayoutRef = useRef<HomeWorldLayout | null>(
    initialZone === 'dom' ? initialHomeLayout : null
  );
  const [enteredHomeLayoutState, setEnteredHomeLayoutState] = useState<HomeWorldLayout | null>(
    initialZone === 'dom' ? initialHomeLayout : null
  );
  const nearHomeBedRef = useRef<boolean>(false);
  const lastHomelessDoorToastRef = useRef<number>(0);
  const nearHomeFridgeRef = useRef<boolean>(false);
  const nearHomeTableRef = useRef<boolean>(false);
  const nearHomeWcRef = useRef<boolean>(false);
  const nearBuildingWcRef = useRef<boolean>(false);
  const wasOutsideCityRef = useRef<boolean>(false);
  const wasInPrisonWorldRef = useRef<boolean>(initialPrisonWorld);
  const lastAssignedPrisonCellRef = useRef<number>(getPrisonState(save).assignedCellNumber ?? 1);
  const nearbyInmateIdRef = useRef<PrisonInmateId | null>(null);
  const selectedInmateIdRef = useRef<PrisonInmateId | null>(null);
  selectedInmateIdRef.current = selectedInmateId;
  const nearPrisonBedRef = useRef<boolean>(false);

  // World positions for on-object screen-space action chips
  const sceneAnchorsRef = useRef<typeof sceneAnchors>(null);
  const nearbyBreakInCarPosRef = useRef<{ x: number; y: number } | null>(null);
  const nearbyParkedBikePosRef = useRef<{ x: number; y: number } | null>(null);
  const nearbyCyclistPosRef = useRef<{ x: number; y: number } | null>(null);
  const nearbyDealerPosRef = useRef<{ x: number; y: number } | null>(null);
  const nearbyServicePosRef = useRef<{ x: number; y: number } | null>(null);
  const nearbyServiceLabelRef = useRef<string | null>(null);
  const nearbyResidentialPosRef = useRef<{ x: number; y: number } | null>(null);
  const nearbyBusinessPlotPosRef = useRef<{ x: number; y: number } | null>(null);
  const nearbyInPostParcelPosRef = useRef<{ x: number; y: number } | null>(null);
  const nearbyAtmKioskPosRef = useRef<{ x: number; y: number } | null>(null);
  const nearbyFriendSpotPosRef = useRef<{ x: number; y: number } | null>(null);
  const nearbyPedestrianPosRef = useRef<{ x: number; y: number } | null>(null);
  const nearbyBusStopPosRef = useRef<{ x: number; y: number } | null>(null);
  const nearbyRailStationPosRef = useRef<{ x: number; y: number } | null>(null);
  const uberTargetPosRef = useRef<{ x: number; y: number } | null>(null);
  const homeHotspotPosRef = useRef<{
    bed: { x: number; y: number };
    fridge: { x: number; y: number };
    table: { x: number; y: number };
    wc: { x: number; y: number };
  } | null>(null);
  const prisonBedPosRef = useRef<{ x: number; y: number } | null>(null);
  const prisonInmatePosRef = useRef<{ x: number; y: number } | null>(null);

  // Selected own vehicle ref
  const activeOwnedCarRef = useRef<OwnedCar | null>(activeOwnedCar);
  activeOwnedCarRef.current = activeOwnedCar;

  const getOwnCarWorldPos = (s: SaveGame): Vec2 & { angle: number } => {
    if (s.parkedVehiclePos) return s.parkedVehiclePos;
    return getActiveHomeWorldLayout(s).drivewaySpot;
  };

  // Sync live player position & camera cleanly whenever residence changes (rent, buy, move out, return, eviction)
  const prevHomeTrackRef = useRef<{ livingStatus: string; propertyId: string }>({
    livingStatus: save.adulthoodHousing?.livingStatus ?? 'parents',
    propertyId: getRealEstateState(save).propertyId,
  });
  useEffect(() => {
    const curLiving = save.adulthoodHousing?.livingStatus ?? 'parents';
    const curProp = getRealEstateState(save).propertyId;
    if (
      prevHomeTrackRef.current.livingStatus === curLiving &&
      prevHomeTrackRef.current.propertyId === curProp
    ) {
      return;
    }
    prevHomeTrackRef.current = { livingStatus: curLiving, propertyId: curProp };

    const ch = charRef.current;
    const isDrivingOrTransit =
      ch.mode === 'manual_drive' ||
      ch.mode === 'auto_drive' ||
      ch.mode === 'in_uber' ||
      ch.mode === 'in_bus' ||
      ch.mode === 'in_train' ||
      isPlayerInPrison(save);

    const nextLayout = getActiveHomeWorldLayout(save);
    if (curLiving === 'homeless') {
      const insideLayoutNow = getHomeLayoutAtPoint(ch.x, ch.y);
      if (insideLayoutNow && !isDrivingOrTransit) {
        const outY =
          insideLayoutNow.doorOutsidePos.y + (insideLayoutNow.doorSide === 'south' ? 8 : -8);
        ch.x = insideLayoutNow.doorOutsidePos.x;
        ch.y = outY;
        ch.mode = 'free_roam';
        ch.waypoints = [];
        ch.isMoving = false;
        cameraRef.current.x = ch.x;
        cameraRef.current.y = ch.y;
        enteredHomeLayoutRef.current = null;
        setEnteredHomeLayoutState(null);
        setCharacterLocation('outside');
        setCharModeHud('free_roam');
      }
      return;
    }

    if (!isDrivingOrTransit) {
      const currentlyInsideHome =
        ch.mode === 'seated' ||
        ch.mode === 'auto_to_couch' ||
        Boolean(getHomeLayoutAtPoint(ch.x, ch.y)) ||
        save.playerLocation?.zone === 'dom';
      if (currentlyInsideHome) {
        ch.x = nextLayout.couchSeatPos.x;
        ch.y = nextLayout.couchSeatPos.y;
        ch.angle = Math.PI / 2;
        ch.mode = 'seated';
        ch.waypoints = [];
        ch.isMoving = false;
        cameraRef.current.x = nextLayout.couchSeatPos.x;
        cameraRef.current.y = nextLayout.couchSeatPos.y;
        enteredHomeLayoutRef.current = nextLayout;
        setEnteredHomeLayoutState(nextLayout);
        setCharacterLocation('inside');
        setCharModeHud('seated');
        const synced = syncPlayerLocationState(save, {
          zone: 'dom',
          x: nextLayout.couchSeatPos.x,
          y: nextLayout.couchSeatPos.y,
        });
        onUpdateSaveRef.current(synced.nextState);
        showToast('ok', `🚚 Przeprowadzono do: ${nextLayout.shortName} (${nextLayout.address}).`);
      } else {
        activeDestMarkerRef.current = {
          x: nextLayout.walkPoint.x,
          y: nextLayout.walkPoint.y,
          label: nextLayout.shortName,
        };
        showToast('ok', `📍 Nowy dom na GPS: ${nextLayout.shortName} (${nextLayout.address}).`);
      }
    }
  }, [save.adulthoodHousing?.livingStatus, save.realEstate?.propertyId]);

  // Keep headlights synced when switching selected car while parked
  useEffect(() => {
    if (activeDriveRef.current || !activeOwnedCar) return;
    const nextLights: 'off' | 'drl' | 'low' = getCarAdasCapabilities(activeOwnedCar).hasAutoLights
      ? 'low'
      : 'off';
    headlightsModeRef.current = nextLights;
    setHeadlightsMode(nextLights);
  }, [activeOwnedCar?.id]);

  // Sync live scene if active vehicle or parked spot was changed externally (e.g. via Moje Pojazdy phone app)
  useEffect(() => {
    if (save.activeDrive?.isDriving) return;
    const drv = activeDriveRef.current;
    const switchedCarExternally = Boolean(
      drv && save.selectedCarId && drv.carId !== save.selectedCarId
    );
    const exitedCarExternally = Boolean(
      (drv ||
        (charRef.current.mode === 'car_passenger' &&
          passengerCarContextRef.current?.kind === 'own_car')) &&
        save.playerLocation?.zone !== 'auto'
    );
    if (!switchedCarExternally && !exitedCarExternally) return;

    activeDriveRef.current = null;
    activeDestMarkerRef.current = null;
    walkGpsWaypointsRef.current = [];
    keysRef.current = { up: false, down: false, left: false, right: false };
    handbrakeRef.current = false;
    emergencyPullOverRef.current = false;
    setEmergencyPullOverActive(false);
    setAdasAlertBanner(null);
    setSpeedLimitMenuOpen(false);
    setDriveStyleMenuOpen(false);
    setInfotainmentOpen(false);
    setOpenCarStashModal(false);
    setOpenCarSleepModal(false);
    setPassengerCarContext(null);
    setCurrentSeatId('driver');
    engineRunningRef.current = false;
    setEngineRunning(false);
    carRadioAudio.stopAll();

    const ch = charRef.current;
    ch.mode = 'free_roam';
    ch.waypoints = [];
    ch.isMoving = false;
    if (save.playerLocation?.zone === 'zewnatrz') {
      ch.x = save.playerLocation.x;
      ch.y = save.playerLocation.y;
    }
    setCharModeHud('free_roam');
  }, [save.selectedCarId, save.parkedVehiclePos?.x, save.parkedVehiclePos?.y, save.playerLocation?.zone]);

  // Clear modals/keys when entering PiP
  useEffect(() => {
    if (mode === 'pip') {
      keysRef.current = { up: false, down: false, left: false, right: false };
      setActiveBreakInCar(null);
      setOpenDealershipModal(null);
      setOpenRealEstateModal(false);
      setOpenClothingShopModal(false);
      setOpenLuxuryClothingShopModal(false);
      setOpenWatchShopModal(false);
      setOpenZabkaModal(false);
      setOpenCyganModal(false);
      setOpenGasModal(false);
      setOpenBedSleepModal(false);
      setOpenFridgeModal(false);
      setOpenUnderBedModal(false);
      setOpenHomeTableModal(false);
      setOpenCarStashModal(false);
      setOpenInventoryModal(false);
      setOpenCarSleepModal(false);
      setOpenMegaGymModal(false);
      setOpenSchoolModal(false);
      setSelectedInmateId(null);
      setNavOpen(false);
    }
  }, [mode]);

  // Listen to global inventory consumption events for live overhead bubbles & cigarette/joint smoke
  useEffect(() => {
    const handleItemUsed = (ev: Event) => {
      const detail = (ev as CustomEvent<InventoryUsedEventDetail>).detail;
      if (!detail) return;
      const now = performance.now();
      const isCannabis = Boolean(detail.isCannabis || detail.itemId === 'cannabis');
      overheadBubbleRef.current = {
        text: detail.text,
        untilMs: now + (isCannabis ? 5200 : 3600),
      };
      if (detail.isTobacco) {
        const durationMs =
          typeof detail.smokeDurationMs === 'number' && detail.smokeDurationMs > 0
            ? detail.smokeDurationMs
            : isCannabis
              ? 22000
              : 7000;
        smokingRef.current = {
          activeUntilMs: now + durationMs,
          isVape: Boolean(detail.isVape),
          isCannabis,
          doseGrams: detail.doseGrams || 0.5,
        };
      }
    };
    window.addEventListener('mylifelab:item-used', handleItemUsed);
    return () => window.removeEventListener('mylifelab:item-used', handleItemUsed);
  }, []);

  // Keep dragged PiP inside viewport on resize
  useEffect(() => {
    if (!pipPos) return;
    const handleResize = () => {
      setPipPos((prev) => {
        if (!prev) return null;
        const approxW = pipMinimized ? 156 : window.innerWidth >= 640 ? 190 : 150;
        const approxH = pipMinimized ? 40 : window.innerWidth >= 640 ? 135 : 110;
        return {
          x: clamp(prev.x, 8, Math.max(8, window.innerWidth - approxW - 8)),
          y: clamp(prev.y, 72, Math.max(72, window.innerHeight - approxH - 8)),
        };
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [pipPos, pipMinimized]);

  const handlePipPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if ((e.target as HTMLElement | null)?.closest('[data-pip-control="true"]')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    dragSessionRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origLeft: rect.left,
      origTop: rect.top,
      width: rect.width,
      height: rect.height,
      moved: false,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handlePipPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragSessionRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      setPipDragging(true);
    }
    if (drag.moved) {
      setPipPos({
        x: clamp(drag.origLeft + dx, 8, Math.max(8, window.innerWidth - drag.width - 8)),
        y: clamp(drag.origTop + dy, 72, Math.max(72, window.innerHeight - drag.height - 8)),
      });
    }
  };

  const handlePipPointerUp = (e: React.PointerEvent<HTMLDivElement>, onCleanClick: () => void) => {
    const drag = dragSessionRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const wasDrag = drag.moved;
    dragSessionRef.current = null;
    setPipDragging(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    if (!wasDrag) onCleanClick();
  };

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
  };

  const handleUseWcToilet = (locationLabel: string) => {
    const sNow = saveRef.current;
    const curRest = typeof sNow.restLevel === 'number' ? sNow.restLevel : 85;
    const curHappy = typeof sNow.happiness === 'number' ? sNow.happiness : 70;
    const curAnxiety = typeof sNow.anxietyLevel === 'number' ? sNow.anxietyLevel : 0;
    const nextRest = Math.min(100, curRest + 4);
    const nextHappy = Math.min(100, curHappy + 3);
    const nextAnxiety = Math.max(0, curAnxiety - 4);
    const nextMin = (sNow.currentTimeMinutes + 3) % 1440;
    playLiveSfx('door');
    overheadBubbleRef.current = {
      text: '🚽 Skorzystano z WC i umyto ręce',
      untilMs: performance.now() + 3400,
    };
    onUpdateSaveRef.current({
      ...sNow,
      currentTimeMinutes: nextMin,
      restLevel: nextRest,
      happiness: nextHappy,
      anxietyLevel: nextAnxiety,
    });
    showToast(
      'ok',
      `🚽 Skorzystano z toalety WC i umyto ręce w: ${locationLabel} (+4% Wypoczęcia, +3% Szczęścia).`
    );
  };

  const handleUseSubstanceInWc = (
    id: StreetSubstanceId,
    requestedGrams: number,
    locationLabel: string
  ) => {
    const sNow = saveRef.current;
    const subNow = getSubstancesState(sNow);
    const carried =
      id === 'cannabis' ? subNow.backpack.cannabisGrams : subNow.backpack.whitePowderGrams;
    const actualDose = roundGrams(Math.min(carried, Math.max(0.2, requestedGrams || 0.5)));
    const res = useStreetSubstance(sNow, id, actualDose, 'wc_toilet', false, 0);
    if (res.error) {
      playLiveSfx('lock_miss');
      showToast('err', res.error);
      return;
    }
    onUpdateSaveRef.current(res.nextState);
    if (typeof window !== 'undefined') {
      const bubbleText =
        id === 'cannabis'
          ? actualDose >= 3.0
            ? `🌿 Potężny buch w WC (${formatGramsPL(actualDose)})...`
            : actualDose >= 1.5
              ? `🌿 Mocne uderzenie w WC (${formatGramsPL(actualDose)})...`
              : '🌿 Błogi spokój w kabinie WC...'
          : res.isOverdose
            ? '⚡ ZA DUŻA DAWKA W WC!'
            : `❄️ Pobudzenie w WC (${formatGramsPL(actualDose)})!`;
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
    playLiveSfx('cash');
    showToast(
      'ok',
      `🚻 [${locationLabel}] ${res.message || 'Bezpiecznie zażyto w toalecie WC (0% ryzyka policji).'}`
    );
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 5500);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Rotate break-in parked cars every ~4 in-game hours & sync Casino VIP night fleet strictly at 00:00–03:00
  useEffect(() => {
    const curMin = save.currentTimeMinutes;
    const vipNow = isCasinoNightVipWindow(curMin);
    if (vipNow !== lastCasinoVipWindowRef.current) {
      lastCasinoVipWindowRef.current = vipNow;
      parkedCarsRef.current = syncCasinoNightVipCars(
        parkedCarsRef.current,
        save.currentDate,
        curMin,
        activeBreakInCar?.id ?? null
      );
      if (vipNow) {
        showToast(
          'ok',
          '💎 00:00 — Na parkingu Kasyna Royal pojawiły się luksusowe hiperauta VIP (do 03:00 · 12 kamer CCTV)!'
        );
      } else {
        showToast('ok', '🕒 03:00 — Luksusowe hiperauta VIP opuściły parking Kasyna Royal.');
      }
    }

    let delta = curMin - lastRotationAbsMinRef.current;
    if (delta < 0) delta += 1440;
    if (delta >= 240) {
      lastRotationAbsMinRef.current = curMin;
      parkedCarsRef.current = rotateLiveParkedCars(
        parkedCarsRef.current,
        save.currentDate,
        performance.now(),
        activeBreakInCar?.id ?? null,
        curMin
      );
    }
  }, [save.currentTimeMinutes, save.currentDate, activeBreakInCar?.id]);

  // Auto-check 30-minute MORD Category B document issuance timer & Bank AML verification decisions
  useEffect(() => {
    let working = save;
    let changed = false;
    const sync = syncMordDocumentIssuanceTimer(working);
    if (sync.changed) {
      working = sync.nextState;
      changed = true;
      if (sync.justBecameReady && sync.readyCategory) {
        const catLabel = formatLicenseCategoryCode(sync.readyCategory);
        const catMinAge = DRIVING_LICENSE_CATEGORIES[sync.readyCategory].minAgeYears;
        playLiveSfx('success');
        if (sync.readyBlockedByAge) {
          showToast(
            'ok',
            `🪪 Blankiet Prawa Jazdy kat. ${catLabel} wydrukowany — odbiór i aktywacja uprawnień po ukończeniu ${catMinAge} lat.`
          );
        } else {
          showToast(
            'ok',
            `🪪 DOKUMENT GOTOWY DO ODBIORU! Prawo Jazdy kat. ${catLabel} jest gotowe w Biurze MORD i aplikacji MORD.`
          );
        }
      }
    }
    const amlSync = advanceBankAmlCasesOnClock(working);
    if (amlSync.changed) {
      working = amlSync.nextState;
      changed = true;
      if (amlSync.pushHeadline) {
        playLiveSfx('success');
        showToast('ok', `🏦 mBank: ${amlSync.pushHeadline}`);
      }
    }
    const idlingNoticeSync = syncIdlingTheftOwnerDiscoveryTimer(working);
    if (idlingNoticeSync.changed) {
      working = idlingNoticeSync.nextState;
      changed = true;
      if (idlingNoticeSync.alerts.length > 0) {
        const px = activeDriveRef.current?.x ?? charRef.current.x;
        const py = activeDriveRef.current?.y ?? charRef.current.y;
        triggerPolicePatrolAlertNear(px, py);
        playLiveSfx('alarm');
        showToast('err', idlingNoticeSync.alerts[0].message);
      }
    }
    if (changed) {
      onUpdateSave(working);
    }
  }, [save.currentTimeMinutes, save.currentDate]);

  // Launch the live first-person 3D cockpit MORD Practical Exam (Yard + Short City Route)
  const startMordLukPracticalDrive = (
    booking: MordExamBooking,
    examiner: MordExaminerProfile
  ) => {
    setActiveMordPracticalBooking(null);
    setOpenMordFacilityRoom(null);
    activeInteriorBuildingRef.current = null;
    setActiveInteriorBuilding(null);
    activeMordRoomRef.current = null;
    setActiveMordRoom(null);

    const sp = MORD_LUK_GEOMETRY.startSpawn;
    charRef.current.x = sp.x;
    charRef.current.y = sp.y;
    charRef.current.angle = sp.angle;
    charRef.current.mode = 'free_roam';
    charRef.current.waypoints = [];
    charRef.current.isMoving = false;
    keysRef.current = { up: false, down: false, left: false, right: false };

    // Lock exclusively to interior 3D cockpit view with live mirrors
    sceneryCameraModeRef.current = 'cockpit_3d';
    setSceneryCameraMode('cockpit_3d');
    if (vehicleCamRef.current.viewMode !== 'cockpit') {
      const nextCam = { ...vehicleCamRef.current, viewMode: 'cockpit' as const };
      vehicleCamRef.current = nextCam;
      setVehicleCamSettings(nextCam);
    }

    const drawnTasks =
      booking.yardTasks && booking.yardTasks.length > 0
        ? booking.yardTasks
        : drawMordYardTasksForCategory(booking.category);
    const extraTask: MordYardTaskId | null =
      booking.category === 'AM' ||
      booking.category === 'A1' ||
      booking.category === 'A2' ||
      booking.category === 'A' ||
      booking.category === 'B'
        ? null
        : booking.category === 'D'
          ? drawnTasks.find((t) => t !== 'luk_curve') ?? 'yard_park_skew'
          : drawnTasks.find((t) => t !== 'luk_curve') ?? 'yard_ramp_reverse';

    const examVehicle = buildMordExamVehicle(booking.category);
    const routeWaypoints = buildMordExamRouteForCategory(booking.category);

    const initialLine =
      'Jedziesz wyłącznie z wnętrza pojazdu — obserwuj lusterka! Rusz płynnie PRZODEM (↑ / W) po łuku do Koperty B i zatrzymaj pojazd w wyznaczonym miejscu.';

    mordLukSessionRef.current = {
      booking,
      examiner,
      examVehicle,
      x: sp.x,
      y: sp.y,
      angle: sp.angle,
      speed: 0,
      steerInput: 0,
      braking: false,
      reversing: false,
      stage: 'drive_forward',
      attempt: 1,
      touchedLine: false,
      hitConeId: null,
      errorCooldownSec: 0.8,
      stageBanner: null,
      stageBannerUntilMs: 0,
      examinerLine: initialLine,
      stoppedInEndSec: 0,
      stoppedInStartSec: 0,
      stoppedInExtraBoxSec: 0,
      stagePassedAtMs: 0,
      lastHudSyncMs: 0,
      extraYardTask: extraTask,
      routeWaypoints,
      routeIndex: 0,
      cityStopHoldSec: 0,
      offRoadGraceSec: 0,
      speedViolationSec: 0,
    };

    setMordLukHud({
      stage: 'drive_forward',
      attempt: 1,
      speedKmh: 0,
      steerDeg: 0,
      braking: false,
      gasPressed: false,
      reversing: false,
      examinerName: examiner.fullName,
      examinerLine: initialLine,
      stageBanner: null,
      touchedLine: false,
      category: booking.category,
      extraYardTask: extraTask,
      examVehicle,
      routeIndex: 0,
      routeTotal: routeWaypoints.length,
      routeWaypointLabel: routeWaypoints[0]?.label ?? 'Trasa miejska',
      routeLimitKmh: routeWaypoints[0]?.speedLimitKmh ?? 50,
      distanceToCheckpointM: 0,
    });
    showToast(
      'ok',
      `🚗 Egzamin WORD (kat. ${booking.category}) — widok z wnętrza pojazdu i lusterek aktywny.`
    );
  };

  // End the MORD Maneuvering Yard session and return player outside MORD doors
  const finishMordLukPracticalDrive = (
    passed: boolean,
    reasonNote: string
  ) => {
    const sess = mordLukSessionRef.current;
    if (!sess) return;
    mordLukSessionRef.current = null;
    setMordLukHud(null);
    keysRef.current = { up: false, down: false, left: false, right: false };

    const sLatest = saveRef.current;
    const res = finalizeMordPracticalExam(sLatest, {
      bookingId: sess.booking.id,
      passed,
      examinerName: sess.examiner.fullName,
      reasonNote,
    });
    onUpdateSaveRef.current(res.nextState);

    // Place player safely at the MORD entrance walkway
    charRef.current.x = 23970;
    charRef.current.y = 1916;
    charRef.current.angle = -Math.PI / 2;
    charRef.current.mode = 'free_roam';
    charRef.current.waypoints = [];
    charRef.current.isMoving = false;

    playLiveSfx(passed ? 'success' : 'alarm');
    setMordPracticalResultModal({
      passed,
      examiner: sess.examiner,
      reasonNote,
      date: sLatest.currentDate,
      timeMinutes: sLatest.currentTimeMinutes,
      category: sess.booking.category,
    });
  };

  // Toggle phone charging inside home ('dom'), any entered building ('budynek'), or car ('auto')
  const handleToggleBuildingPhoneCharging = (targetZone: 'dom' | 'budynek' | 'auto') => {
    if (isPlayerInPrison(save)) {
      showToast('err', 'W Zakładzie Karnym telefon jest skonfiskowany.');
      return;
    }
    const ch = charRef.current;
    const maxCapNow = getActivePhoneMaxChargeCap(save);
    const batteryPctNow = Math.max(
      0,
      Math.min(maxCapNow, Math.round(save.phoneBatteryPct ?? maxCapNow))
    );
    const currentSource = getEffectivePhoneChargeSource(save);
    const isChargingHere =
      (currentSource === 'dom' || currentSource === 'budynek' || currentSource === 'auto') &&
      batteryPctNow < maxCapNow;

    if (!isChargingHere && batteryPctNow >= maxCapNow) {
      showToast(
        'ok',
        maxCapNow < 100
          ? `Bateria naładowana do limitu ${maxCapNow}% (wymiana w Serwisie GSM).`
          : 'Bateria telefonu jest już w pełni naładowana (100%).'
      );
      return;
    }

    const syncedLoc = syncPlayerLocationState(save, {
      zone: targetZone,
      x: ch.x,
      y: ch.y,
    }).nextState;
    const nextCharging = !isChargingHere;
    onUpdateSave(setPhoneChargingState(syncedLoc, nextCharging));
    playLiveSfx('success');
    showToast(
      'ok',
      nextCharging
        ? targetZone === 'auto'
          ? ch.mode === 'in_uber'
            ? 'Podłączono telefon do ładowarki USB w Uberze!'
            : 'Podłączono telefon do ładowarki w aucie.'
          : targetZone === 'dom'
            ? 'Podłączono telefon do gniazdka w domu.'
            : 'Podłączono telefon do gniazdka w budynku!'
        : 'Odłączono ładowarkę telefonu.'
    );
  };

  // Open the service/counter modal corresponding to an enterable building
  const openInteriorBuildingService = (bld: EnterableBuildingSpec) => {
    switch (bld.serviceKey) {
      case 'zabka':
        setOpenZabkaModal(true);
        break;
      case 'real_estate':
        setSelectedResBuildingForModal(null);
        setOpenRealEstateInitialSection('properties');
        setOpenRealEstateModal(true);
        break;
      case 'amber_mall':
        setOpenAmberMallModal(true);
        break;
      case 'clothing_shop':
        setOpenClothingShopModal(true);
        break;
      case 'bike_shop':
        setOpenBikeShopModal(true);
        break;
      case 'gsm_shop':
        setOpenGsmShopModal(true);
        break;
      case 'militaria':
        setOpenMilitariaModal(true);
        break;
      case 'watch_shop':
        setOpenWatchShopModal(true);
        break;
      case 'luxury_clothing_shop':
        setOpenLuxuryClothingShopModal(true);
        break;
      case 'atm_bank':
        setOpenMBankBranchModal(true);
        break;
      case 'nbp_bank':
        setOpenNbpModal(true);
        break;
      case 'hospital':
        setOpenHospitalModal(true);
        break;
      case 'police_station':
        setOpenPoliceModalRoom(activePoliceRoomRef.current?.id ?? 'reception');
        setOpenPoliceStationModal(true);
        break;
      case 'pharmacy':
        setOpenPharmacyModal(true);
        break;
      case 'clinic':
        setOpenClinicModalRoom(activeClinicRoomRef.current?.id ?? 'reception');
        break;
      case 'mops':
        setOpenMopsModal(true);
        break;
      case 'shelter':
        setOpenShelterModal(true);
        break;
      case 'nightclub':
        setOpenNightclubModal(true);
        break;
      case 'luxury_hotel':
        setSelectedResBuildingForModal(null);
        setOpenRealEstateInitialSection('hotels');
        setOpenRealEstateModal(true);
        break;
      case 'casino_royal':
        if (onOpenCasino) {
          onOpenCasino();
        } else {
          showToast('ok', '🎰 Jesteś w Kasynie Royal — otwórz zakładkę „Kasyno Royal”, aby usiąść przy stołach!');
        }
        break;
      case 'restaurant_pizzeria':
        setOpenRestaurantModal('restaurant_pizzeria');
        break;
      case 'restaurant_vip':
        setOpenRestaurantModal('restaurant_vip');
        break;
      case 'restaurant_bistro':
      case 'cafe_bulwar':
        setOpenRestaurantModal('restaurant_bistro');
        break;
      case 'village_inn':
        setOpenRestaurantModal('village_inn');
        break;
      case 'mega_gym':
        setOpenMegaGymModal(true);
        break;
      case 'school_campus':
        setOpenSchoolModal(true);
        break;
      case 'auto_centrum_a2':
        setOpenAutoCentrumModal({ tab: 'mechanic', facility: 'aso_centrum' });
        break;
      case 'moto_center':
        setOpenMotoCenterModal(true);
        break;
      case 'inpost':
        setOpenInPostModal(true);
        break;
      case 'mord':
        setOpenMordFacilityRoom(activeMordRoomRef.current?.id ?? 'reception');
        break;
      case 'railway_station':
        setOpenRailwayStationId(bld.id as RailwayStationId);
        break;
      default:
        break;
    }
  };

  // Physically walk the player character through the doorway into an enterable building
  const stepIntoBuilding = (bld: EnterableBuildingSpec) => {
    const ch = charRef.current;
    if (
      ch.mode === 'in_uber' ||
      ch.mode === 'in_bus' ||
      ch.mode === 'in_train' ||
      ch.mode === 'auto_drive' ||
      ch.mode === 'manual_drive'
    ) {
      return;
    }
    ch.mode = 'auto_walk';
    ch.waypoints = [
      { x: bld.doorX, y: bld.doorY },
      { x: bld.insidePoint.x, y: bld.insidePoint.y },
    ];
    playLiveSfx('door');
  };

  // Physically walk the player character back out onto the sidewalk
  const stepOutOfBuilding = (bld: EnterableBuildingSpec) => {
    const ch = charRef.current;
    ch.mode = 'auto_walk';
    ch.waypoints = [
      { x: bld.doorX, y: bld.doorY },
      { x: bld.outsidePoint.x, y: bld.outsidePoint.y },
    ];
    playLiveSfx('door');
  };

  // Walk between railway station interior hall and open platform through the platform passage
  const stepStationPlatformPassage = (bld: EnterableBuildingSpec) => {
    if (
      bld.platformDoorX === undefined ||
      bld.platformDoorY === undefined ||
      !bld.platformPoint ||
      !bld.platformInsidePoint
    ) {
      return;
    }
    const ch = charRef.current;
    const currentlyInside = Boolean(activeInteriorBuildingRef.current?.id === bld.id);
    ch.mode = 'auto_walk';
    ch.waypoints = currentlyInside
      ? [
          { x: bld.platformDoorX, y: bld.platformDoorY },
          { x: bld.platformPoint.x, y: bld.platformPoint.y },
        ]
      : [
          { x: bld.platformDoorX, y: bld.platformDoorY },
          { x: bld.platformInsidePoint.x, y: bld.platformInsidePoint.y },
        ];
    playLiveSfx('door');
  };

  // Compute a safe non-blocked exit spot right next to the parked car anywhere on the map
  const findSafeExitSpotNearCar = (carX: number, carY: number, carAngle: number): Vec2 => {
    const accessibleHomeIds = getAccessibleHomeBuildingIds(saveRef.current);
    const perpLeftX = Math.cos(carAngle - Math.PI / 2);
    const perpLeftY = Math.sin(carAngle - Math.PI / 2);
    const fwdX = Math.cos(carAngle);
    const fwdY = Math.sin(carAngle);
    const candidates: Vec2[] = [
      { x: carX + perpLeftX * 34, y: carY + perpLeftY * 34 },
      { x: carX - perpLeftX * 34, y: carY - perpLeftY * 34 },
      { x: carX + perpLeftX * 48, y: carY + perpLeftY * 48 },
      { x: carX - perpLeftX * 48, y: carY - perpLeftY * 48 },
      { x: carX - fwdX * 48, y: carY - fwdY * 48 },
      { x: carX + fwdX * 48, y: carY + fwdY * 48 },
    ];
    for (const r of [38, 56, 76, 98, 124]) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        candidates.push({ x: carX + Math.cos(a) * r, y: carY + Math.sin(a) * r });
      }
    }
    for (const pt of candidates) {
      const cx = clamp(pt.x, 12, WORLD_W - 36);
      const cy = clamp(pt.y, 24, WORLD_H - 36);
      if (!isPositionBlocked(cx, cy, 12, parkedCarsRef.current, false, accessibleHomeIds)) {
        return { x: cx, y: cy };
      }
    }
    // Fallback to nearest road sidewalk across the entire map (never teleport across districts)
    const snapped = snapPointToNearestRoad(carX, carY);
    const snapFallbacks: Vec2[] = [
      snapped.walkPoint,
      { x: snapped.walkPoint.x - 28, y: snapped.walkPoint.y },
      { x: snapped.walkPoint.x + 28, y: snapped.walkPoint.y },
      { x: snapped.walkPoint.x, y: snapped.walkPoint.y - 28 },
      { x: snapped.walkPoint.x, y: snapped.walkPoint.y + 28 },
    ];
    for (const pt of snapFallbacks) {
      const cx = clamp(pt.x, 16, WORLD_W - 36);
      const cy = clamp(pt.y, 24, WORLD_H - 36);
      if (!isPositionBlocked(cx, cy, 12, parkedCarsRef.current, false, accessibleHomeIds)) {
        return { x: cx, y: cy };
      }
    }
    return {
      x: clamp(snapped.walkPoint.x, 16, WORLD_W - 36),
      y: clamp(snapped.walkPoint.y, 24, WORLD_H - 36),
    };
  };

  // Park anywhere and exit own vehicle cleanly
  const handleExitOwnCar = () => {
    const drv = activeDriveRef.current;
    const ch = charRef.current;
    const basePos = drv
      ? { x: drv.x, y: drv.y, angle: drv.angle }
      : activeOwnedCarRef.current
        ? getOwnCarWorldPos(saveRef.current)
        : { x: ch.x, y: ch.y, angle: 0 };
    const exitPt = findSafeExitSpotNearCar(basePos.x, basePos.y, basePos.angle);

    ch.x = exitPt.x;
    ch.y = exitPt.y;
    ch.mode = 'free_roam';
    ch.waypoints = [];
    activeDriveRef.current = null;
    activeDestMarkerRef.current = null;
    walkGpsWaypointsRef.current = [];
    keysRef.current = { up: false, down: false, left: false, right: false };
    handbrakeRef.current = false;
    if (policeInterceptRef.current) {
      policeInterceptRef.current = null;
      setPoliceInterceptHud(null);
      policePatrolRef.current.active = false;
      policePatrolRef.current.sirenActive = false;
      policePatrolRef.current.customAngle = undefined;
      policePatrolRef.current.interceptStatusText = undefined;
    }
    emergencyPullOverRef.current = false;
    setEmergencyPullOverActive(false);
    setAdasAlertBanner(null);
    setSpeedLimitMenuOpen(false);
    setDriveStyleMenuOpen(false);
    setInfotainmentOpen(false);
    setOpenCarStashModal(false);
    setOpenCarSleepModal(false);
    carRadioAudio.stopAll();
    carEngineAudio.stop();
    setCharModeHud('free_roam');
    autopilotExtraInPostRef.current = false;
    setAutopilotExtraInPost(false);
    autopilotExtraParcelIdRef.current = null;

    let nextSave = saveRef.current;
    if (nextSave.activeDrive) {
      nextSave = { ...nextSave, activeDrive: null };
    }
    if (drv && drv.distAccumPx > 15) {
      nextSave = consumeVehicleTripResources(nextSave, drv.carId, drv.distAccumPx, drivingStyleRef.current);
    }
    if (drv || activeOwnedCarRef.current) {
      nextSave = updateParkedVehiclePos(nextSave, basePos);
    }
    const synced = syncPlayerLocationState(nextSave, { zone: 'zewnatrz', x: ch.x, y: ch.y });
    saveRef.current = synced.nextState;
    lastSyncedLocTimeRef.current = performance.now();
    onUpdateSaveRef.current(synced.nextState);

    playLiveSfx('car_door');
    showToast(
      'ok',
      synced.interruptedCharging
        ? 'Zaparkowano auto i wysiadłeś (ładowanie telefonu w aucie przerwane).'
        : `Zaparkowano pojazd (${getCityStreetNameForPoint(basePos.x, basePos.y)}) i wysiadłeś.`
    );
  };

  const handleToggleSceneryCamera = () => {
    if (mordLukSessionRef.current) {
      setSceneryCameraMode('cockpit_3d');
      sceneryCameraModeRef.current = 'cockpit_3d';
      showToast('err', 'Podczas egzaminu WORD obowiązuje wyłącznie widok z wnętrza pojazdu.');
      return;
    }
    setSceneryCameraMode((prev) => {
      const next = prev === 'top_down' ? 'cockpit_3d' : 'top_down';
      sceneryCameraModeRef.current = next;
      showToast(
        'ok',
        next === 'cockpit_3d'
          ? '🎥 Widok kokpitu 3D włączony (klawisz C — powrót do mapy).'
          : '🗺️ Widok mapy z góry włączony (klawisz C — powrót do kokpitu 3D).'
      );
      return next;
    });
  };
  const handleToggleSceneryCameraRef = useRef<() => void>(() => {});
  handleToggleSceneryCameraRef.current = handleToggleSceneryCamera;

  const handleCycleWipers = () => {
    const order: Array<'auto' | 'slow' | 'fast' | 'off'> = ['auto', 'slow', 'fast', 'off'];
    setWiperMode((prev) => {
      const next = order[(order.indexOf(prev) + 1) % order.length];
      showToast(
        'ok',
        next === 'auto'
          ? '🌧️ Wycieraczki: AUTO (czujnik deszczu)'
          : next === 'slow'
            ? '🌧️ Wycieraczki: WOLNE'
            : next === 'fast'
              ? '🌧️ Wycieraczki: SZYBKIE'
              : 'Wycieraczki wyłączone'
      );
      return next;
    });
  };

  const handleToggleCityAutopilot = () => {
    const drv = activeDriveRef.current;
    if (!drv) return;
    const ch = charRef.current;
    if (ch.mode === 'auto_drive') {
      (document.activeElement as HTMLElement | null)?.blur?.();
      ch.mode = 'manual_drive';
      setCharModeHud('manual_drive');
      if (autopilotExtraInPostRef.current) {
        autopilotExtraInPostRef.current = false;
        setAutopilotExtraInPost(false);
        autopilotExtraParcelIdRef.current = null;
      }
      showToast('ok', 'Przejąłeś ręczne sterowanie (WASD / strzałki / pedały).');
      return;
    }
    if (drv.autopilotTarget) {
      const route = buildRoadDrivePath({ x: drv.x, y: drv.y }, drv.autopilotTarget.parkSpot);
      drv.waypoints = route;
      activeDestMarkerRef.current = {
        x: drv.autopilotTarget.x,
        y: drv.autopilotTarget.y,
        label: drv.autopilotTarget.label,
      };
      ch.mode = 'auto_drive';
      setCharModeHud('auto_drive');
      showToast('ok', `Autopilot GPS włączony — cel: ${drv.autopilotTarget.label}.`);
      return;
    }
    setTransportMode('car');
    setNavOpen(true);
  };

  const handleToggleAutopilotExtraInPost = (forceEnable?: boolean) => {
    const inpostState = getInteractiveJobsState(saveRef.current).inpost;
    const undelivered = inpostState.employed
      ? (inpostState.activeParcels || []).filter((p) => !p.delivered)
      : [];
    if (undelivered.length === 0) {
      showToast('err', 'Brak aktywnych paczek InPost do rozwiezienia! Weź paczki z sortowni.');
      return;
    }

    if (autopilotExtraInPostRef.current && forceEnable !== true) {
      autopilotExtraInPostRef.current = false;
      setAutopilotExtraInPost(false);
      autopilotExtraParcelIdRef.current = null;
      showToast('ok', 'Autopilot EXTRA został wyłączony.');
      return;
    }

    const curX = activeDriveRef.current ? activeDriveRef.current.x : charRef.current.x;
    const curY = activeDriveRef.current ? activeDriveRef.current.y : charRef.current.y;

    let nearestParcel = undelivered[0];
    let minD = Infinity;
    for (const p of undelivered) {
      const d = Math.hypot(p.x - curX, p.y - curY);
      if (d < minD) {
        minD = d;
        nearestParcel = p;
      }
    }

    const norm = normalizeInPostParcelCoords(nearestParcel);
    const parcelIdx = (inpostState.activeParcels || []).findIndex((p) => p.id === nearestParcel.id);
    const label = `📦 InPost #${parcelIdx + 1} · ${norm.locationLabel}`;
    const snapped = snapPointToNearestRoad(norm.x, norm.y);

    autopilotExtraInPostRef.current = true;
    setAutopilotExtraInPost(true);
    autopilotExtraParcelIdRef.current = nearestParcel.id;

    if (activeDriveRef.current) {
      const drv = activeDriveRef.current;
      const path = buildRoadDrivePath({ x: drv.x, y: drv.y }, snapped.carParkSpot);
      drv.waypoints = path.length > 0 ? path : [{ x: snapped.carParkSpot.x, y: snapped.carParkSpot.y }];
      drv.parkFinalPos = { ...snapped.carParkSpot };
      drv.walkExitPos = { ...snapped.walkPoint };
      walkGpsWaypointsRef.current = [];
      drv.autopilotTarget = {
        x: snapped.walkPoint.x,
        y: snapped.walkPoint.y,
        label,
        parkSpot: { ...snapped.carParkSpot },
        walkExit: { ...snapped.walkPoint },
      };
      drv.destLabel = label;
      activeDestMarkerRef.current = {
        x: snapped.walkPoint.x,
        y: snapped.walkPoint.y,
        label,
      };
      (document.activeElement as HTMLElement | null)?.blur?.();
      charRef.current.mode = 'auto_drive';
      setCharModeHud('auto_drive');
      playLiveSfx('engine');
      showToast(
        'ok',
        `⚡ Autopilot EXTRA WŁĄCZONY! Samochód jedzie do: ${label} (${undelivered.length} paczek). Paczki będą automatycznie dostarczane, a trasy wyznaczane!`
      );
    } else {
      const travelTarget: TravelTarget = {
        id: 'custom',
        label,
        walkPoint: snapped.walkPoint,
        curbPoint: snapped.curbPoint,
        carParkSpot: snapped.carParkSpot,
      };
      startJourney(travelTarget, 'car');
      showToast(
        'ok',
        `⚡ Autopilot EXTRA WŁĄCZONY! Samochód rusza w trasę pod adres: ${label} (${undelivered.length} paczek w trasie).`
      );
    }
  };

  const handleCycleCarRadio = () => {
    const idx = RADIO_STATIONS.findIndex((s) => s.id === radioStation);
    const next = RADIO_STATIONS[(idx + 1) % RADIO_STATIONS.length];
    setRadioStation(next.id);
    if (next.id !== 'off') setRadioMuted(false);
    showToast(
      'ok',
      next.id === 'off'
        ? '🔇 Radio samochodowe wyłączone.'
        : `${next.emoji} Radio: ${next.label} (${next.freq})`
    );
  };

  const handleBoardOwnCarManual = () => {
    const car = activeOwnedCarRef.current;
    if (!car) return;
    if (car.keyProfile?.isLocked) {
      if (car.hasAlarm) {
        playCarAlarmSirenAudio(3);
      }
      showToast('err', '🔒 Pojazd jest zamknięty! Otwórz drzwi pilotem lub kluczykiem.');
      return;
    }
    const age = getExactAge(saveRef.current.birthDate, saveRef.current.currentDate).years;
    if (age < 18) {
      showToast('err', 'Prowadzenie własnego samochodu jest dostępne od 18 roku życia.');
      return;
    }
    const isCatCTruck = Boolean(car.isTruckCatC || car.config?.isTruckCatC);
    if (isCatCTruck && !hasPlayerCatCLicense(saveRef.current)) {
      showToast(
        'err',
        'Brak uprawnień! Aby prowadzić samochód ciężarowy powyżej 3,5 t (12 t DMC), zdaj prawo jazdy kategorii C w Ośrodku Szkolenia (Praca → Transport ciężarowy → Kursy) lub w MORD.'
      );
      return;
    }
    const workshopOrder = isCarInWorkshopQueue(saveRef.current, car.id);
    if (workshopOrder && !car.hasReplacementCar) {
      showToast(
        'err',
        `Auto stoi w serwisie (${workshopOrder.facilityName}) — pozostało ${formatServiceDuration(workshopOrder.remainingMinutes)}.`
      );
      return;
    }
    if ((car.fuelPct ?? 100) <= 1) {
      showToast('err', 'Brak paliwa w baku! Podjedź Uberem lub pieszo i zatankuj na Stacji Paliw.');
      return;
    }
    const carPos = getOwnCarWorldPos(saveRef.current);
    activeDriveRef.current = {
      x: carPos.x,
      y: carPos.y,
      angle: carPos.angle,
      speed: 0,
      speedKmh: 0,
      gear: 'P',
      braking: false,
      reversing: false,
      steerInput: 0,
      waypoints: [],
      parkFinalPos: carPos,
      walkExitPos: findSafeExitSpotNearCar(carPos.x, carPos.y, carPos.angle),
      carId: car.id,
      distAccumPx: 0,
      destLabel: '',
      autopilotTarget: null,
    };
    (document.activeElement as HTMLElement | null)?.blur?.();
    charRef.current.mode = 'manual_drive';
    charRef.current.x = carPos.x;
    charRef.current.y = carPos.y;
    charRef.current.waypoints = [];
    setCharModeHud('manual_drive');
    const synced = syncPlayerLocationState(saveRef.current, {
      zone: 'auto',
      x: carPos.x,
      y: carPos.y,
    });
    onUpdateSaveRef.current(synced.nextState);

    const adas = getCarAdasCapabilities(car);
    emergencyPullOverRef.current = false;
    setEmergencyPullOverActive(false);
    setAdasAlertBanner(null);
    const initialLights: 'off' | 'drl' | 'low' = adas.hasAutoLights ? 'low' : 'off';
    headlightsModeRef.current = initialLights;
    setHeadlightsMode(initialLights);
    gearboxRef.current = 'D';
    setGearbox('D');
    const coldStartTemp = clamp(Math.round(currentWeather.temperatureC + 8), 8, 32);
    engineTempRef.current = coldStartTemp;
    setEngineTempHud(coldStartTemp);
    windowsOpenRef.current = false;
    setWindowsOpen(false);
    engineRunningRef.current = true;
    setEngineRunning(true);
    carEngineAudio.unlockFromGesture();
    carEngineAudio.triggerStarterCrank(car, coldStartTemp);

    playLiveSfx('engine');
    if ((saveRef.current.intoxicationLevel || 0) >= 20) {
      showToast('err', 'UWAGA! Prowadzisz po alkoholu — wysokie ryzyko zatrzymania i utraty auta!');
    } else if (!isCatCTruck && !saveRef.current.hasDrivingLicense) {
      showToast('err', '⚠️ Brak prawa jazdy Kat. B — wysokie ryzyko kontroli i stresu podczas jazdy!');
    } else {
      showToast(
        'ok',
        `Wsiadłeś do ${car.config.brand} ${car.config.modelName}.${
          adas.hasAutoLights
            ? ' Auto włączyło światła automatycznie.'
            : ' Pamiętaj włączyć światła ([L] lub przycisk Światła)!'
        }`
      );
    }
    setCurrentSeatId('driver');
    setPassengerCarContext(null);
  };

  // Switch seamlessly from driver seat to a passenger seat when parked / stopped
  const handleSwitchFromDriverToPassengerSeat = (seatId: VehicleSeatId) => {
    if (seatId === 'driver') return;
    const car = activeOwnedCarRef.current;
    if (!car) return;
    const drv = activeDriveRef.current;
    if (drv && Math.abs(drv.speedKmh) > 10) {
      showToast('err', 'Zatrzymaj pojazd, aby przesiąść się na miejsce pasażera.');
      return;
    }

    const basePos = drv
      ? { x: drv.x, y: drv.y, angle: drv.angle }
      : getOwnCarWorldPos(saveRef.current);

    activeDriveRef.current = null;
    activeDestMarkerRef.current = null;
    walkGpsWaypointsRef.current = [];
    keysRef.current = { up: false, down: false, left: false, right: false };
    handbrakeRef.current = false;
    emergencyPullOverRef.current = false;
    setEmergencyPullOverActive(false);
    setAdasAlertBanner(null);
    setSpeedLimitMenuOpen(false);
    setDriveStyleMenuOpen(false);
    setInfotainmentOpen(false);
    setOpenCarStashModal(false);
    setOpenCarSleepModal(false);
    carRadioAudio.stopAll();
    carEngineAudio.stop();
    autopilotExtraInPostRef.current = false;
    setAutopilotExtraInPost(false);
    autopilotExtraParcelIdRef.current = null;

    let nextSave = saveRef.current;
    if (nextSave.activeDrive) {
      nextSave = { ...nextSave, activeDrive: null };
    }
    if (drv && drv.distAccumPx > 15) {
      nextSave = consumeVehicleTripResources(nextSave, drv.carId, drv.distAccumPx, drivingStyleRef.current);
    }
    nextSave = updateParkedVehiclePos(nextSave, basePos);

    const metrics = getOwnedCarSeatMetrics(car);
    const carClass = getCarClassFromBody(car.config.bodyType);
    const validSeat = normalizePassengerSeatForVehicle(seatId, {
      seatsCount: metrics.seatsCount,
      doorsCount: metrics.doorsCount,
      carClass,
      allowDriver: false,
    });

    (document.activeElement as HTMLElement | null)?.blur?.();
    charRef.current.mode = 'car_passenger';
    charRef.current.x = basePos.x;
    charRef.current.y = basePos.y;
    charRef.current.waypoints = [];
    setCurrentSeatId(validSeat);
    setCharModeHud('car_passenger');
    setPassengerCarContext({
      kind: 'own_car',
      carId: car.id,
      brand: car.config.brand,
      modelName: car.config.modelName,
      plateNumber: car.plateNumber,
      seatsCount: metrics.seatsCount,
      doorsCount: metrics.doorsCount,
      carClass,
      canTakeDriverSeat: true,
      x: basePos.x,
      y: basePos.y,
      angle: basePos.angle,
    });

    const synced = syncPlayerLocationState(nextSave, {
      zone: 'auto',
      x: basePos.x,
      y: basePos.y,
    });
    saveRef.current = synced.nextState;
    lastSyncedLocTimeRef.current = performance.now();
    onUpdateSaveRef.current(synced.nextState);
    playLiveSfx('door');
    showToast('ok', `Przesiadłeś się na miejsce: ${getSeatDisplayName(validSeat)}.`);
  };

  // =========================================================================
  // PASSENGER SEATING & SEAT SELECTION
  // =========================================================================
  const handleBoardOwnCarAsPassenger = (seatId: VehicleSeatId) => {
    const car = activeOwnedCarRef.current;
    if (!car) return;
    if (car.keyProfile?.isLocked) {
      showToast('err', '🔒 Pojazd jest zamknięty! Otwórz drzwi pilotem lub kluczykiem.');
      return;
    }
    if (seatId === 'driver') {
      handleBoardOwnCarManual();
      return;
    }
    const metrics = getOwnedCarSeatMetrics(car);
    const carClass = getCarClassFromBody(car.config.bodyType);
    const validSeat = normalizePassengerSeatForVehicle(seatId, {
      seatsCount: metrics.seatsCount,
      doorsCount: metrics.doorsCount,
      carClass,
      allowDriver: false,
    });
    const carPos = getOwnCarWorldPos(saveRef.current);
    (document.activeElement as HTMLElement | null)?.blur?.();
    charRef.current.mode = 'car_passenger';
    charRef.current.x = carPos.x;
    charRef.current.y = carPos.y;
    charRef.current.waypoints = [];
    setCurrentSeatId(validSeat);
    setCharModeHud('car_passenger');
    setPassengerCarContext({
      kind: 'own_car',
      carId: car.id,
      brand: car.config.brand,
      modelName: car.config.modelName,
      plateNumber: car.plateNumber,
      seatsCount: metrics.seatsCount,
      doorsCount: metrics.doorsCount,
      carClass,
      canTakeDriverSeat: true,
      x: carPos.x,
      y: carPos.y,
      angle: carPos.angle,
    });
    const synced = syncPlayerLocationState(saveRef.current, {
      zone: 'auto',
      x: carPos.x,
      y: carPos.y,
    });
    onUpdateSaveRef.current(synced.nextState);
    playLiveSfx('door');
    showToast(
      'ok',
      `💺 Usiadłeś jako pasażer w ${car.config.brand} ${car.config.modelName}: ${getSeatDisplayName(validSeat)}.`
    );
  };

  const handleBoardTrafficCarAsPassenger = (car: LiveTrafficCar, seatId: VehicleSeatId) => {
    const liveCar = trafficCarsRef.current.find((c) => c.id === car.id) ?? car;
    ensureTrafficCarVehicleIdentity(liveCar);
    if (liveCar.standingKind === 'idling_unattended' && !liveCar.abandonedForPlayer) {
      if (seatId === 'driver') {
        handleStealIdlingShopCar(liveCar);
        return;
      }
    }
    if (seatId === 'driver') {
      if (liveCar.abandonedForPlayer) {
        handleEnterHijackedCar(liveCar);
      } else {
        showToast('err', 'Fotel kierowcy jest zajęty przez właściciela pojazdu.');
      }
      return;
    }
    if (
      seatId === 'front_right' &&
      !liveCar.abandonedForPlayer &&
      liveCar.standingKind !== 'idling_unattended' &&
      isCarjackableTrafficCar(liveCar) &&
      getPlayerRobberyWeapon(saveRef.current)
    ) {
      handleStartForcedRide(liveCar, 'front_right');
      return;
    }
    const metrics = getTrafficCarSeatMetrics(liveCar);
    const validSeat = normalizePassengerSeatForVehicle(seatId, {
      seatsCount: metrics.seatsCount,
      doorsCount: metrics.doorsCount,
      carClass: liveCar.carClass,
      vehicleKind: liveCar.vehicleKind,
      allowDriver: false,
    });
    liveCar.stoppedByPlayerUntilMs = performance.now() + 300000;
    liveCar.speed = 0;
    liveCar.braking = true;
    const carAngle = getTrafficCarAngle(liveCar);
    if (liveCar.standingSpotId) {
      shopStandingCooldownsRef.current[liveCar.standingSpotId] = performance.now() + 120000;
    }

    (document.activeElement as HTMLElement | null)?.blur?.();
    charRef.current.mode = 'car_passenger';
    charRef.current.x = liveCar.x;
    charRef.current.y = liveCar.y;
    charRef.current.waypoints = [];
    setCurrentSeatId(validSeat);
    setCharModeHud('car_passenger');
    nearbyTrafficCarRef.current = null;
    nearbyTrafficCarIdRef.current = null;
    setNearbyTrafficCar(null);
    setPassengerCarContext({
      kind: 'traffic_car',
      carId: liveCar.id,
      brand: liveCar.brand || 'Samochód',
      modelName: liveCar.modelName || 'Osobowy',
      plateNumber: liveCar.plateNumber || 'PO 0000X',
      seatsCount: metrics.seatsCount,
      doorsCount: metrics.doorsCount,
      carClass: liveCar.carClass,
      vehicleKind: liveCar.vehicleKind,
      canTakeDriverSeat: Boolean(liveCar.abandonedForPlayer),
      x: liveCar.x,
      y: liveCar.y,
      angle: carAngle,
    });
    const synced = syncPlayerLocationState(saveRef.current, {
      zone: 'auto',
      x: liveCar.x,
      y: liveCar.y,
    });
    saveRef.current = synced.nextState;
    onUpdateSaveRef.current(synced.nextState);
    playLiveSfx('door');
    const isRearSeat = validSeat.startsWith('rear_');
    showToast(
      'ok',
      isRearSeat && !liveCar.abandonedForPlayer
        ? `🛋️ Wsiadłeś z tyłu do ${liveCar.brand} ${liveCar.modelName} (${getSeatDisplayName(validSeat)}). Kierowca jest w środku.`
        : `💺 Usiadłeś jako pasażer w ${liveCar.brand} ${liveCar.modelName}: ${getSeatDisplayName(validSeat)}.`
    );
  };

  const handleSwitchSeatWhileInVehicle = (nextSeat: VehicleSeatId) => {
    const modeNow = charRef.current.mode;
    if (modeNow === 'in_uber') {
      if (nextSeat === 'driver') {
        showToast('err', 'Fotel kierowcy zajmuje kierowca Ubera.');
        return;
      }
      setUberSelectedSeat(nextSeat);
      playLiveSfx('door');
      showToast('ok', `💺 Przesiadłeś się w Uberze na: ${getSeatDisplayName(nextSeat)}.`);
      return;
    }
    if (modeNow === 'car_passenger' && passengerCarContextRef.current) {
      const ctx = passengerCarContextRef.current;
      if (nextSeat === 'driver') {
        if (ctx.kind === 'own_car') {
          setPassengerCarContext(null);
          handleBoardOwnCarManual();
          return;
        }
        const tCar = trafficCarsRef.current.find((c) => c.id === ctx.carId);
        if (tCar && tCar.abandonedForPlayer) {
          setPassengerCarContext(null);
          handleEnterHijackedCar(tCar);
          return;
        }
        showToast('err', 'Fotel kierowcy jest zajęty.');
        return;
      }
      const validNext = normalizePassengerSeatForVehicle(nextSeat, {
        seatsCount: ctx.seatsCount,
        doorsCount: ctx.doorsCount,
        carClass: ctx.carClass,
        vehicleKind: ctx.vehicleKind,
        allowDriver: false,
      });
      setCurrentSeatId(validNext);
      if (forcedRideRef.current && forcedRideRef.current.carId === ctx.carId) {
        const updatedRide: ActiveForcedRideState = {
          ...forcedRideRef.current,
          seatId: validNext,
        };
        forcedRideRef.current = updatedRide;
        setActiveForcedRide(updatedRide);
      }
      playLiveSfx('door');
      showToast('ok', `💺 Przesiadłeś się na miejsce: ${getSeatDisplayName(validNext)}.`);
    }
  };

  const handleExitPassengerVehicle = () => {
    const ctx = passengerCarContextRef.current;
    const ch = charRef.current;
    const baseX = ctx?.x ?? ch.x;
    const baseY = ctx?.y ?? ch.y;
    const baseAngle = ctx?.angle ?? 0;
    const exitPt = findSafeExitSpotNearCar(baseX, baseY, baseAngle);

    if (ctx?.kind === 'traffic_car') {
      const tCar = trafficCarsRef.current.find((c) => c.id === ctx.carId);
      if (tCar) {
        tCar.forcedRideActive = false;
        if (!tCar.abandonedForPlayer && !tCar.isShopStanding) {
          tCar.stoppedByPlayerUntilMs = performance.now() + 2500;
        }
      }
    }

    forcedRideRef.current = null;
    setActiveForcedRide(null);
    setCasualBankInquiry(null);
    setForcedRideInitialTab('secluded');
    ch.x = exitPt.x;
    ch.y = exitPt.y;
    ch.mode = 'free_roam';
    ch.waypoints = [];
    keysRef.current = { up: false, down: false, left: false, right: false };
    handbrakeRef.current = false;
    setPassengerCarContext(null);
    setCurrentSeatId('driver');
    setCharModeHud('free_roam');

    const synced = syncPlayerLocationState(saveRef.current, {
      zone: 'zewnatrz',
      x: ch.x,
      y: ch.y,
    });
    saveRef.current = synced.nextState;
    lastSyncedLocTimeRef.current = performance.now();
    onUpdateSaveRef.current(synced.nextState);
    playLiveSfx('door');
    showToast(
      'ok',
      synced.interruptedCharging
        ? '🚪 Wysiadłeś z miejsca pasażera (odłączono ładowarkę telefonu).'
        : '🚪 Wysiadłeś z pojazdu.'
    );
  };

  // =========================================================================
  // MOVING TRAFFIC CAR STOPPING & STAGED CARJACKING / ROBBERY SYSTEM
  // =========================================================================
  const getTrafficCarAngle = (car: LiveTrafficCar): number => getLiveTrafficCarAngle(car);

  const getDriverDoorSpotForTrafficCar = (car: LiveTrafficCar): Vec2 => {
    const carAngle = getTrafficCarAngle(car);
    // Left (-y) side of car in car local frame = driver door
    const localX = 2;
    const localY = -(car.width / 2 + 17);
    return {
      x: clamp(car.x + Math.cos(carAngle) * localX - Math.sin(carAngle) * localY, 24, WORLD_W - 24),
      y: clamp(car.y + Math.sin(carAngle) * localX + Math.cos(carAngle) * localY, 24, WORLD_H - 24),
    };
  };

  const triggerPolicePatrolAlertNear = (worldX: number, worldY: number) => {
    const patrol = policePatrolRef.current;
    if (!patrol.active) {
      patrol.active = true;
      patrol.axis = 'ew';
      patrol.lane = 1;
      patrol.x = Math.max(80, worldX - 520);
      patrol.y = LANE_1_Y;
      patrol.speed = 185;
      patrol.nextSpawnInSec = 0;
    } else {
      patrol.speed = Math.max(patrol.speed, 185);
    }
  };

  const handleStopTrafficCar = (car: LiveTrafficCar) => {
    const liveCar = trafficCarsRef.current.find((c) => c.id === car.id);
    if (!liveCar) return;
    ensureTrafficCarVehicleIdentity(liveCar);
    liveCar.stoppedByPlayerUntilMs = performance.now() + 10000;
    liveCar.braking = true;
    liveCar.speed = Math.min(liveCar.speed, 38);
    playLiveSfx('horn');
    showToast(
      'ok',
      `✋ Zatrzymałeś ${liveCar.brand} ${liveCar.modelName} [${liveCar.plateNumber}]. Wybierz działanie obok auta.`
    );
  };

  const handleReleaseTrafficCar = (car: LiveTrafficCar) => {
    const liveCar = trafficCarsRef.current.find((c) => c.id === car.id);
    if (liveCar) {
      liveCar.stoppedByPlayerUntilMs = 0;
      liveCar.braking = false;
    }
    showToast('ok', `Odpuściłeś kierowcy (${car.brand || 'pojazd'}). Samochód rusza dalej.`);
  };

  const clearCarjackingCloseTimer = () => {
    if (carjackingCloseTimerRef.current !== null) {
      window.clearTimeout(carjackingCloseTimerRef.current);
      carjackingCloseTimerRef.current = null;
    }
  };

  const handleCloseCarjackingScene = () => {
    clearCarjackingCloseTimer();
    const cur = carjackingSceneRef.current;
    if (cur) {
      const targetCar = trafficCarsRef.current.find((c) => c.id === cur.carId);
      if (targetCar && !cur.carSurrendered && !targetCar.abandonedForPlayer) {
        targetCar.stoppedByPlayerUntilMs = 0;
        targetCar.braking = false;
      }
    }
    carjackingSceneRef.current = null;
    setActiveCarjackingScene(null);
  };

  const applyCarjackingActionToScene = (
    baseScene: ActiveCarjackingScene,
    action: CarjackingAction
  ) => {
    const sNow = saveRef.current;
    const hasBalaclava = Boolean(sNow.equippedGear?.balaclavaId);
    const ev = evaluateDriverRobberyAction({
      scene: baseScene,
      action,
      hasBalaclava,
    });

    const targetCar = trafficCarsRef.current.find((c) => c.id === baseScene.carId);
    const locationLabel = getRoadZoneInfoAtPoint(baseScene.carX, baseScene.carY).roadName;
    const wasDaylight = sNow.currentTimeMinutes >= 360 && sNow.currentTimeMinutes <= 1260;

    let nextSaveState = sNow;
    let saveMutated = false;

    if (ev.driverKilled && ev.killMethod) {
      playLiveSfx(
        ev.killMethod === 'firearm'
          ? 'gunshot'
          : ev.killMethod === 'knife'
            ? 'knife_slash'
            : 'punch'
      );
      spawnWorldParticles(
        baseScene.carX,
        baseScene.carY,
        ev.killMethod === 'firearm'
          ? 'gunshot'
          : ev.killMethod === 'knife'
            ? 'knife'
            : 'punch'
      );
      const secludedNow = evaluateSecludedLocation({
        x: baseScene.carX,
        y: baseScene.carY,
        currentTimeMinutes: nextSaveState.currentTimeMinutes,
        trafficCars: trafficCarsRef.current,
        pedestrians: pedestriansRef.current,
        excludeCarId: baseScene.carId,
      });
      const killToolName =
        ev.killMethod === 'firearm'
          ? baseScene.capabilities?.lethalFirearmName || baseScene.weapon.name
          : ev.killMethod === 'knife'
            ? baseScene.capabilities?.knifeName || baseScene.weapon.name
            : 'Gołe pięści (Pobicie)';
      const killRes = resolveVehicleDriverMurder(nextSaveState, {
        driver: baseScene.driver,
        killMethod: ev.killMethod,
        weaponName: killToolName,
        secluded: secludedNow,
        witnessesCount: baseScene.witnessCount,
        locationLabel,
        parkX: baseScene.carX,
        parkY: baseScene.carY,
        parkAngle: baseScene.carAngle,
        alreadyLootedCash: Boolean(baseScene.moneyTaken || baseScene.cashTaken),
        alreadyStolePhone: false,
        source: 'carjacking',
      });
      nextSaveState = killRes.nextState;
      saveRef.current = nextSaveState;
      saveMutated = true;

      forcedRidePreResolvedCarRef.current = {
        carId: baseScene.carId,
        stolenCar: killRes.stolenCar,
        reportedToPolice: killRes.reportedToPolice,
        message: killRes.message,
      };
      if (targetCar) {
        targetCar.abandonedForPlayer = true;
        targetCar.hasDriverInside = false;
      }
      if (killRes.reportedToPolice) {
        triggerPolicePatrolAlertNear(baseScene.carX, baseScene.carY);
        playLiveSfx('alarm');
      }
      showToast(killRes.reportedToPolice ? 'err' : 'ok', killRes.message);
    } else if (ev.cashGained > 0) {
      const moneyRes = resolveCarjackingMoneyTaken(nextSaveState, {
        driver: baseScene.driver,
        cashAmount: ev.cashGained,
        weaponName: baseScene.weapon.name,
        witnessesCount: baseScene.witnessCount,
        reportedImmediately: ev.callsPoliceImmediately || baseScene.witnessCallingPolice,
        wasDaylight,
        locationLabel,
        stressDelta: ev.playerStressGain,
      });
      nextSaveState = moneyRes.nextState;
      saveMutated = true;
      playLiveSfx('cash');
      spawnWorldParticles(baseScene.carX, baseScene.carY, 'cash');
      showToast('ok', moneyRes.message);
      if (moneyRes.reported) {
        triggerPolicePatrolAlertNear(baseScene.carX, baseScene.carY);
      }
    }

    if (!ev.driverKilled && (ev.driverResists || (ev.driverFleesInCar && ev.callsPoliceImmediately))) {
      const incRes = resolveCarjackingIncidentReport(nextSaveState, {
        driver: baseScene.driver,
        weaponName: baseScene.weapon.name,
        witnessesCount: baseScene.witnessCount,
        wasDaylight,
        locationLabel,
        driverResisted: ev.driverResists,
        energyLoss: ev.playerEnergyLoss,
        stressDelta: ev.playerStressGain,
        reportedImmediately: ev.callsPoliceImmediately || baseScene.witnessCallingPolice,
      });
      nextSaveState = incRes.nextState;
      saveMutated = true;
      playLiveSfx('alarm');
      if (ev.driverResists) {
        spawnWorldParticles(baseScene.carX, baseScene.carY, 'punch');
      }
      const restitutionNote =
        incRes.restitutionTotalPln > 0
          ? ` Rozpoznano Cię — zadośćuczynienie + grzywna: -${formatPLN(incRes.restitutionTotalPln)}!`
          : '';
      if (ev.driverResists) {
        showToast('err', `💥 ${ev.statusNote} (-${ev.playerEnergyLoss}% Energii)${restitutionNote}`);
      } else {
        showToast('err', `🚨 ${ev.statusNote}${restitutionNote}`);
      }
      if (incRes.reported) {
        triggerPolicePatrolAlertNear(baseScene.carX, baseScene.carY);
      }
    } else if (!ev.driverKilled && (ev.playerEnergyLoss > 0 || ev.playerStressGain > 0)) {
      nextSaveState = {
        ...nextSaveState,
        energy: clamp((nextSaveState.energy || 100) - ev.playerEnergyLoss, 5, 100),
        stress: clamp((nextSaveState.stress || 0) + ev.playerStressGain, 0, 100),
      };
      saveMutated = true;
    }

    if (saveMutated) {
      onUpdateSaveRef.current(nextSaveState);
    }

    if (!ev.driverKilled) {
      if (ev.driverPulledOut) {
        spawnWorldParticles(baseScene.carX, baseScene.carY, 'punch');
      } else if (action === 'press_weapon' || action === 'show_weapon') {
        spawnWorldParticles(baseScene.carX, baseScene.carY, 'spark');
      }
      if (ev.callsPoliceImmediately && !ev.driverResists && ev.cashGained <= 0) {
        playLiveSfx('alarm');
        triggerPolicePatrolAlertNear(baseScene.carX, baseScene.carY);
      } else if (ev.driverExits) {
        playLiveSfx('door');
      } else if (ev.driverFleesInCar) {
        playLiveSfx('engine');
      }
    }

    if (targetCar) {
      if (ev.driverFleesInCar || ev.driverResists) {
        targetCar.fleeingAfterRobbery = true;
        targetCar.stoppedByPlayerUntilMs = 0;
        targetCar.braking = false;
      } else if (ev.carSurrendered || ev.driverExits) {
        targetCar.stoppedByPlayerUntilMs = performance.now() + 180000;
        targetCar.speed = 0;
      } else {
        targetCar.stoppedByPlayerUntilMs = performance.now() + 60000;
      }
    }

    const updatedScene: ActiveCarjackingScene = {
      ...baseScene,
      driver: {
        ...baseScene.driver,
        expression: ev.nextExpression,
      },
      phase: ev.nextPhase,
      phaseTimerSec: 0,
      moneyHandoverProgress: ev.nextPhase === 'handing_money' ? 0 : baseScene.moneyHandoverProgress,
      cashFlyingAmount: ev.cashGained > 0 ? ev.cashGained : baseScene.cashFlyingAmount,
      driverExitProgress: ev.driverExits ? 0 : baseScene.driverExitProgress,
      driverHandsUp: ev.driverExits ? !ev.driverPulledOut : baseScene.driverHandsUp,
      driverCallingPolice: baseScene.driverCallingPolice || ev.callsPoliceImmediately,
      driverDialogue: ev.dialogue,
      statusNote: ev.statusNote,
      victimDecisionTag: ev.victimDecisionTag,
      fearLevel: clamp(baseScene.fearLevel + ev.fearDelta, 0, 100),
      weaponShown: baseScene.weaponShown || Boolean(ev.marksWeaponShown),
      weaponPressed: baseScene.weaponPressed || Boolean(ev.marksWeaponPressed),
      threatenedVerbally: baseScene.threatenedVerbally || Boolean(ev.marksThreatened),
      intimidationStepCount:
        baseScene.intimidationStepCount +
        (ev.marksWeaponShown || ev.marksWeaponPressed || ev.marksThreatened ? 1 : 0),
      driverPulledOut: baseScene.driverPulledOut || Boolean(ev.driverPulledOut),
      driverKilled: baseScene.driverKilled || Boolean(ev.driverKilled),
      killMethod: ev.killMethod ?? baseScene.killMethod ?? null,
      moneyTaken: baseScene.moneyTaken || ev.cashGained > 0 || Boolean(ev.driverKilled),
      driverExited: baseScene.driverExited || ev.driverExits,
      carSurrendered: baseScene.carSurrendered || ev.carSurrendered,
      negotiationOfferedAmount:
        ev.negotiationOffer !== null
          ? ev.negotiationOffer
          : action === 'accept_negotiation'
            ? null
            : baseScene.negotiationOfferedAmount,
      personalityRevealed: baseScene.personalityRevealed || ev.revealPersonality,
      resolvedEnded: Boolean(ev.closeAfterDelaySec !== null),
    };

    carjackingSceneRef.current = updatedScene;
    setActiveCarjackingScene({ ...updatedScene });

    clearCarjackingCloseTimer();
    if (ev.closeAfterDelaySec !== null) {
      carjackingCloseTimerRef.current = window.setTimeout(() => {
        carjackingCloseTimerRef.current = null;
        if (carjackingSceneRef.current?.carId === updatedScene.carId) {
          carjackingSceneRef.current = null;
          setActiveCarjackingScene(null);
        }
      }, Math.max(900, Math.round(ev.closeAfterDelaySec * 1000)));
    }
  };

  const handleStartCarjacking = (car: LiveTrafficCar, initialAction?: CarjackingAction) => {
    const sNow = saveRef.current;
    const caps = getPlayerWeaponCapabilities(sNow);
    const weapon = caps.primary ?? UNARMED_FISTS_WEAPON;
    const capabilities = {
      lethalFirearmName: caps.lethalFirearm?.name ?? null,
      knifeName: caps.knife?.name ?? null,
      hasGasPistolOnly: Boolean(!caps.lethalFirearm && caps.gasPistol),
    };
    const liveCar = trafficCarsRef.current.find((c) => c.id === car.id);
    if (!liveCar) return;
    ensureTrafficCarVehicleIdentity(liveCar);
    liveCar.stoppedByPlayerUntilMs = performance.now() + 65000;
    liveCar.speed = 0;
    liveCar.braking = true;

    const driver = createDriverProfileForTrafficCar(liveCar);
    const intro = getInitialDriverDialogue(driver, weapon);
    const carAngle = getTrafficCarAngle(liveCar);

    // Count nearby witnesses (pedestrians + other passing vehicles)
    let witnessCount = 0;
    let witnessAlertX = liveCar.x + 85;
    let witnessAlertY = liveCar.y - 60;
    for (const ped of pedestriansRef.current) {
      const d = Math.hypot(ped.x - liveCar.x, ped.y - liveCar.y);
      if (d < 280) {
        witnessCount += 1;
        if (witnessCount === 1) {
          witnessAlertX = ped.x;
          witnessAlertY = ped.y;
        }
      }
    }
    for (const otherCar of trafficCarsRef.current) {
      if (otherCar.id === liveCar.id) continue;
      if (Math.hypot(otherCar.x - liveCar.x, otherCar.y - liveCar.y) < 230) {
        witnessCount += 1;
      }
    }
    const witnessCallingPolice = witnessCount >= 2 && Math.random() < 0.45;

    // Position player right next to the driver's door facing the car
    const doorSpot = getDriverDoorSpotForTrafficCar(liveCar);
    const ch = charRef.current;
    ch.waypoints = [];
    ch.mode = 'free_roam';
    ch.isMoving = false;
    ch.x = doorSpot.x;
    ch.y = doorSpot.y;
    ch.angle = Math.atan2(liveCar.y - ch.y, liveCar.x - ch.x);

    const baseScene: ActiveCarjackingScene = {
      carId: liveCar.id,
      driver: {
        ...driver,
        expression: intro.expression,
      },
      weapon,
      capabilities,
      phase: initialAction ? 'confronting' : 'approaching',
      phaseTimerSec: 0,
      approachProgress: initialAction ? 1 : 0,
      driverExitProgress: 0,
      moneyHandoverProgress: 0,
      cashFlyingAmount: 0,
      driverFootX: liveCar.x,
      driverFootY: liveCar.y,
      driverFootAngle: carAngle - Math.PI / 2,
      driverHandsUp: false,
      driverCallingPolice: false,
      driverDialogue: intro.dialogue,
      statusNote: initialAction
        ? ''
        : `Zatrzymałeś ${driver.brand} ${driver.modelName} [${driver.plateNumber}]. Wybierz metodę ataku lub zastraszenia.`,
      witnessCount,
      witnessCallingPolice,
      witnessAlertX,
      witnessAlertY,
      moneyTaken: false,
      driverExited: false,
      carSurrendered: false,
      negotiationOfferedAmount: null,
      personalityRevealed: false,
      resolvedEnded: false,
      fearLevel: intro.initialFear,
      weaponShown: false,
      weaponPressed: false,
      threatenedVerbally: false,
      intimidationStepCount: 0,
      driverPulledOut: false,
      victimDecisionTag: intro.decisionTag,
      carX: liveCar.x,
      carY: liveCar.y,
      carAngle,
      carLength: liveCar.length,
      carWidth: liveCar.width,
    };

    clearCarjackingCloseTimer();
    carjackingSceneRef.current = baseScene;
    setActiveCarjackingScene({ ...baseScene });

    if (initialAction) {
      applyCarjackingActionToScene(baseScene, initialAction);
    } else {
      playLiveSfx('horn');
    }
  };

  const handleCarjackingAction = (action: CarjackingAction) => {
    const cur = carjackingSceneRef.current;
    if (!cur || cur.resolvedEnded) return;
    applyCarjackingActionToScene(cur, action);
  };

  const handleStealIdlingShopCar = (car: LiveTrafficCar) => {
    const targetCar = trafficCarsRef.current.find((c) => c.id === car.id) ?? car;
    ensureTrafficCarVehicleIdentity(targetCar);
    const sNow = saveRef.current;
    const preTheftLegal = sNow.legal;
    const carAngle = getTrafficCarAngle(targetCar);
    const secluded = evaluateSecludedLocation({
      x: targetCar.x,
      y: targetCar.y,
      currentTimeMinutes: sNow.currentTimeMinutes,
      trafficCars: trafficCarsRef.current,
      pedestrians: pedestriansRef.current,
      excludeCarId: targetCar.id,
    });

    if (targetCar.standingSpotId) {
      shopStandingCooldownsRef.current[targetCar.standingSpotId] = performance.now() + 240000;
    }

    const stealRes = resolveUnattendedIdlingCarTheft(sNow, {
      car: targetCar,
      buildingName: targetCar.standingBuildingName || 'Sklep',
      secluded,
      parkX: targetCar.x,
      parkY: targetCar.y,
      parkAngle: carAngle,
    });
    preTheftLegalSnapshotRef.current[stealRes.stolenCar.id] = preTheftLegal;

    trafficCarsRef.current = trafficCarsRef.current.filter((c) => c.id !== targetCar.id);
    nearbyTrafficCarRef.current = null;
    nearbyTrafficCarIdRef.current = null;
    setNearbyTrafficCar(null);

    const stolenCar = stealRes.stolenCar;
    const routeToDziupla = buildRoadDrivePath({ x: targetCar.x, y: targetCar.y }, DZIUPLA_DRIVE_IN_POS);
    activeDriveRef.current = {
      x: targetCar.x,
      y: targetCar.y,
      angle: carAngle,
      speed: 0,
      speedKmh: 0,
      gear: 'D',
      braking: false,
      reversing: false,
      steerInput: 0,
      waypoints: routeToDziupla,
      parkFinalPos: { x: DZIUPLA_DRIVE_IN_POS.x, y: DZIUPLA_DRIVE_IN_POS.y, angle: 0 },
      walkExitPos: { ...DZIUPLA_WALK_EXIT_POS },
      carId: stolenCar.id,
      distAccumPx: 0,
      destLabel: '🏚️ Dziupla Paserów',
      autopilotTarget: null,
    };
    activeDestMarkerRef.current = {
      x: DZIUPLA_DRIVE_IN_POS.x,
      y: DZIUPLA_DRIVE_IN_POS.y,
      label: '🏚️ Dziupla (Schowaj ∞ / Sprzedaj)',
    };

    (document.activeElement as HTMLElement | null)?.blur?.();
    charRef.current.mode = 'manual_drive';
    charRef.current.x = targetCar.x;
    charRef.current.y = targetCar.y;
    charRef.current.waypoints = [];
    setCharModeHud('manual_drive');

    const synced = syncPlayerLocationState(stealRes.nextState, {
      zone: 'auto',
      x: targetCar.x,
      y: targetCar.y,
    });
    saveRef.current = synced.nextState;
    onUpdateSaveRef.current(synced.nextState);

    const adas = getCarAdasCapabilities(stolenCar);
    emergencyPullOverRef.current = false;
    setEmergencyPullOverActive(false);
    setAdasAlertBanner(null);
    const initialLights: 'off' | 'drl' | 'low' = adas.hasAutoLights ? 'low' : 'low';
    headlightsModeRef.current = initialLights;
    setHeadlightsMode(initialLights);

    if (stealRes.reportedToPolice) {
      triggerPolicePatrolAlertNear(targetCar.x, targetCar.y);
      playLiveSfx('alarm');
    } else {
      playLiveSfx('door');
    }
    playLiveSfx('engine');
    showToast(stealRes.reportedToPolice ? 'err' : 'ok', stealRes.message);
  };

  const handleCancelIdlingCarTheftAndReturnKey = (explicitCarId?: string) => {
    const sNow = saveRef.current;
    const drv = activeDriveRef.current;
    const ch = charRef.current;
    const targetCarId =
      explicitCarId || drv?.carId || activeOwnedCarRef.current?.id || sNow.selectedCarId;
    if (!targetCarId) return;

    const targetCar = (sNow.ownedCars || []).find((c) => c.id === targetCarId);
    if (!targetCar?.idlingShopTheftOrigin) {
      showToast('err', 'Brak aktywnego kluczyka z odpalonego auta do zwrotu.');
      return;
    }

    if (drv && Math.abs(drv.speedKmh) > 25) {
      showToast('err', 'Zwolnij lub zatrzymaj auto, aby wysiąść i bezpiecznie zwrócić kluczyk.');
      return;
    }

    const isDrivingThisCar =
      (ch.mode === 'manual_drive' || ch.mode === 'auto_drive') && drv?.carId === targetCarId;
    const currentCarPos = isDrivingThisCar && drv
      ? { x: drv.x, y: drv.y, angle: drv.angle }
      : getOwnCarWorldPos(sNow);

    const cancelRes = cancelUnattendedIdlingCarTheft(sNow, {
      carId: targetCarId,
      previousLegal: !targetCar.idlingShopTheftOrigin.ownerNoticeTriggered
        ? preTheftLegalSnapshotRef.current[targetCarId]
        : undefined,
    });
    delete preTheftLegalSnapshotRef.current[targetCarId];

    const origin = cancelRes.restoredOrigin;
    if (!origin) {
      showToast('err', cancelRes.message);
      return;
    }

    if (isDrivingThisCar) {
      const exitPt = findSafeExitSpotNearCar(currentCarPos.x, currentCarPos.y, currentCarPos.angle);
      ch.x = exitPt.x;
      ch.y = exitPt.y;
      ch.mode = 'free_roam';
      ch.waypoints = [];
      activeDriveRef.current = null;
      activeDestMarkerRef.current = null;
      walkGpsWaypointsRef.current = [];
      keysRef.current = { up: false, down: false, left: false, right: false };
      handbrakeRef.current = false;
      emergencyPullOverRef.current = false;
      setEmergencyPullOverActive(false);
      setAdasAlertBanner(null);
      setSpeedLimitMenuOpen(false);
      setDriveStyleMenuOpen(false);
      setInfotainmentOpen(false);
      setOpenCarStashModal(false);
      setOpenCarSleepModal(false);
      carRadioAudio.stopAll();
      carEngineAudio.stop();
      setCharModeHud('free_roam');
      autopilotExtraInPostRef.current = false;
      setAutopilotExtraInPost(false);
      autopilotExtraParcelIdRef.current = null;
    }

    const nearOriginSpot =
      Math.hypot(currentCarPos.x - origin.originX, currentCarPos.y - origin.originY) <= 240;
    const respawnX = nearOriginSpot ? origin.originX : currentCarPos.x;
    const respawnY = nearOriginSpot ? origin.originY : currentCarPos.y;
    const respawnAngle = nearOriginSpot ? origin.originAngle : currentCarPos.angle;

    if (origin.spotId) {
      shopStandingCooldownsRef.current[origin.spotId] = performance.now() + 3000;
    }

    const restoredTrafficCar: LiveTrafficCar = {
      id: `shop_stand_ret_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      axis: 'ew',
      lane: 1,
      x: respawnX,
      y: respawnY,
      length: origin.length || 56,
      width: origin.width || 27,
      speed: 0,
      maxSpeed: origin.carClass === 'sport' ? 230 : origin.carClass === 'suv' ? 185 : 200,
      paintHex: origin.paintHex,
      carClass: origin.carClass,
      vehicleKind: origin.vehicleKind,
      braking: false,
      modelId: origin.modelId,
      brand: origin.brand,
      modelName: origin.modelName,
      plateNumber: origin.plateNumber,
      year: origin.year,
      marketValue: origin.marketValue,
      customAngle: respawnAngle,
      isShopStanding: true,
      standingKind: 'idling_unattended',
      standingSpotId: origin.spotId,
      standingBuildingName: origin.buildingName,
      ownerInsideShopName: origin.buildingName,
      engineRunning: true,
      hasDriverInside: false,
      abandonedForPlayer: false,
    };
    trafficCarsRef.current = [...trafficCarsRef.current, restoredTrafficCar];

    if ((cancelRes.nextState.legal?.wantedLevel ?? 0) === 0 && policePatrolRef.current.active) {
      policePatrolRef.current.active = false;
    }

    let nextSave = cancelRes.nextState;
    if (nextSave.activeDrive) {
      nextSave = { ...nextSave, activeDrive: null };
    }
    const synced = syncPlayerLocationState(nextSave, {
      zone: 'zewnatrz',
      x: ch.x,
      y: ch.y,
    });
    saveRef.current = synced.nextState;
    lastSyncedLocTimeRef.current = performance.now();
    onUpdateSaveRef.current(synced.nextState);

    playLiveSfx('car_door');
    playLiveSfx('success');
    showToast('ok', cancelRes.message);
  };

  const getOrCreateTrafficDriverProfile = (car: LiveTrafficCar): TrafficDriverProfile => {
    const cached = driverProfilesByCarIdRef.current[car.id];
    if (cached && cached.plateNumber === car.plateNumber) {
      return cached;
    }
    ensureTrafficCarVehicleIdentity(car);
    const created = createDriverProfileForTrafficCar(car);
    driverProfilesByCarIdRef.current[car.id] = created;
    return created;
  };

  const handleStartForcedRide = (
    car: LiveTrafficCar,
    desiredSeat: VehicleSeatId = 'front_right',
    options?: { openTab?: 'secluded' | 'atm' | 'addresses' }
  ) => {
    const sNow = saveRef.current;
    const caps = getPlayerWeaponCapabilities(sNow);
    const weapon = caps.primary ?? UNARMED_FISTS_WEAPON;
    const capabilities = {
      lethalFirearmName: caps.lethalFirearm?.name ?? null,
      knifeName: caps.knife?.name ?? null,
      hasGasPistolOnly: Boolean(!caps.lethalFirearm && caps.gasPistol),
    };
    const liveCar = trafficCarsRef.current.find((c) => c.id === car.id) ?? car;
    if (liveCar.standingKind === 'idling_unattended' && !liveCar.hasDriverInside) {
      handleStealIdlingShopCar(liveCar);
      return;
    }
    ensureTrafficCarVehicleIdentity(liveCar);
    const driver = getOrCreateTrafficDriverProfile(liveCar);
    const metrics = getTrafficCarSeatMetrics(liveCar);
    const validSeat = normalizePassengerSeatForVehicle(desiredSeat, {
      seatsCount: metrics.seatsCount,
      doorsCount: metrics.doorsCount,
      carClass: liveCar.carClass,
      vehicleKind: liveCar.vehicleKind,
      allowDriver: false,
    });
    const isRearSeat = validSeat.startsWith('rear_');
    const carAngle = getTrafficCarAngle(liveCar);

    liveCar.stoppedByPlayerUntilMs = performance.now() + 600000;
    liveCar.forcedRideActive = true;
    liveCar.speed = 0;
    liveCar.braking = false;
    liveCar.customAngle = carAngle;
    if (liveCar.standingSpotId) {
      shopStandingCooldownsRef.current[liveCar.standingSpotId] = performance.now() + 120000;
    }

    (document.activeElement as HTMLElement | null)?.blur?.();
    charRef.current.mode = 'car_passenger';
    charRef.current.x = liveCar.x;
    charRef.current.y = liveCar.y;
    charRef.current.waypoints = [];
    setCurrentSeatId(validSeat);
    setCharModeHud('car_passenger');
    nearbyTrafficCarRef.current = null;
    nearbyTrafficCarIdRef.current = null;
    setNearbyTrafficCar(null);

    setPassengerCarContext({
      kind: 'traffic_car',
      carId: liveCar.id,
      brand: liveCar.brand || driver.brand,
      modelName: liveCar.modelName || driver.modelName,
      plateNumber: liveCar.plateNumber || driver.plateNumber,
      seatsCount: metrics.seatsCount,
      doorsCount: metrics.doorsCount,
      carClass: liveCar.carClass,
      vehicleKind: liveCar.vehicleKind,
      canTakeDriverSeat: false,
      x: liveCar.x,
      y: liveCar.y,
      angle: carAngle,
    });

    const askedBefore = Boolean(casualBankInquiry && casualBankInquiry.carId === liveCar.id);
    setForcedRideInitialTab(options?.openTab ?? 'secluded');
    const newRide: ActiveForcedRideState = {
      carId: liveCar.id,
      seatId: validSeat,
      driver,
      weapon,
      capabilities,
      phase: 'choosing_address',
      destination: null,
      drivingStyle: 'normal',
      waypoints: [],
      driverDialogue:
        weapon.kind === 'unarmed'
          ? '„Hej, czego tu wsiadłeś?! Wyłaź zanim pożałujesz!”'
          : isRearSeat
            ? `„Co jest?! Skąd się wziąłeś z tyłu?! Odłóż to (${weapon.name})! Dokąd mam jechać?!”`
            : `„Co robisz?! Odłóż to (${weapon.name})! Dokąd mam jechać?!”`,
      fearLevel: weapon.kind === 'firearm' ? 78 : weapon.kind === 'unarmed' ? 35 : 64,
      phoneStolen: false,
      stolenPhoneValuePln: driver.phoneValuePln || 850,
      distanceDrivenPx: 0,
      cashTaken: false,
      blikDemanded: false,
      familyBlikTexted: false,
      bankBalanceAsked: askedBefore,
      driverBankBalancePln: driver.bankBalancePln,
      atmWithdrawnTotalPln: 0,
      onlineLoanTaken: false,
      onlineLoanTakenPln: 0,
      ejectionSummary: null,
    };
    forcedRideRef.current = newRide;
    setActiveForcedRide(newRide);

    const synced = syncPlayerLocationState(sNow, {
      zone: 'auto',
      x: liveCar.x,
      y: liveCar.y,
    });
    saveRef.current = synced.nextState;
    onUpdateSaveRef.current(synced.nextState);
    playLiveSfx('door');
    showToast(
      'ok',
      `${weapon.icon} Wsiadłeś ${isRearSeat ? 'z tyłu' : 'z przodu'} do ${driver.brand} ${driver.modelName}! Wskaż kierowcy adres i styl jazdy.`
    );
  };

  const handleStartForcedRideInFrontSeat = (car: LiveTrafficCar) =>
    handleStartForcedRide(car, 'front_right');

  const handleStartForcedRideFromSeatedPassenger = (openTab: 'secluded' | 'atm' | 'addresses' = 'secluded') => {
    const ctx = passengerCarContextRef.current;
    if (!ctx || ctx.kind !== 'traffic_car' || ctx.canTakeDriverSeat) return;
    const liveCar = trafficCarsRef.current.find((c) => c.id === ctx.carId);
    if (!liveCar) return;
    handleStartForcedRide(liveCar, currentSeatIdRef.current, { openTab });
  };

  const handleAskSeatedDriverBankBalance = () => {
    const ctx = passengerCarContextRef.current;
    if (!ctx || ctx.kind !== 'traffic_car' || ctx.canTakeDriverSeat) return;
    const liveCar = trafficCarsRef.current.find((c) => c.id === ctx.carId);
    if (!liveCar) return;
    const driver = getOrCreateTrafficDriverProfile(liveCar);
    const reply = `„Na koncie w banku mam dokładnie ${driver.bankBalancePln.toLocaleString('pl-PL')} zł... A gdyby co, to w telefonie pożyczkę internetową dają mi od ręki do ${driver.onlineLoanMaxPln.toLocaleString('pl-PL')} zł.”`;
    setCasualBankInquiry({
      carId: liveCar.id,
      driverName: driver.name,
      bankBalancePln: driver.bankBalancePln,
      onlineLoanMaxPln: driver.onlineLoanMaxPln,
      reply,
    });
    showToast(
      'ok',
      `🏦 ${driver.name} ma na koncie ${driver.bankBalancePln.toLocaleString('pl-PL')} zł (zdolność na pożyczkę online: +${driver.onlineLoanMaxPln.toLocaleString('pl-PL')} zł).`
    );
  };

  const handleSelectForcedRideDestination = (dest: ForcedRideDestinationOption) => {
    const cur = forcedRideRef.current;
    if (!cur) return;
    const liveCar = trafficCarsRef.current.find((c) => c.id === cur.carId);
    const startPt = liveCar ? { x: liveCar.x, y: liveCar.y } : { x: charRef.current.x, y: charRef.current.y };
    const route = buildRoadDrivePath(startPt, dest.pos);
    const lastPt = route[route.length - 1];
    if (!lastPt || Math.hypot(lastPt.x - dest.pos.x, lastPt.y - dest.pos.y) > 40) {
      route.push({ x: dest.pos.x, y: dest.pos.y });
    }
    const styleMeta = getForcedRideStyleMeta(cur.drivingStyle);
    const nextRide: ActiveForcedRideState = {
      ...cur,
      phase: 'driving',
      destination: dest,
      waypoints: route,
      driverDialogue:
        cur.drivingStyle === 'reckless' || cur.drivingStyle === 'dynamic'
          ? `„Jadę szybko w stronę: ${dest.shortLabel}! Tylko nie naciskaj spustu!”`
          : `„Dobrze, spokojnie jadę pod ${dest.shortLabel} (${styleMeta.displayKmh} km/h)...”`,
    };
    forcedRideRef.current = nextRide;
    setActiveForcedRide(nextRide);
    activeDestMarkerRef.current = {
      x: dest.pos.x,
      y: dest.pos.y,
      label: `${dest.icon} ${dest.shortLabel}`,
    };
    playLiveSfx('engine');
  };

  const handleChangeForcedRideStyle = (style: ForcedRideDrivingStyle) => {
    const cur = forcedRideRef.current;
    if (!cur) return;
    const meta = getForcedRideStyleMeta(style);
    const nextDialogue =
      style === 'calm'
        ? '„Zwalniam, jadę spokojnie i przepisowo, bez gwałtownych ruchów...”'
        : style === 'normal'
          ? '„Dobrze, trzymam normalne tempo...”'
          : style === 'dynamic'
            ? '„Przyspieszam! Trzymaj się fotela!”'
            : '„Daję gaz do dechy, tylko nic mi nie rób!”';
    const nextRide: ActiveForcedRideState = {
      ...cur,
      drivingStyle: style,
      driverDialogue: nextDialogue,
    };
    forcedRideRef.current = nextRide;
    setActiveForcedRide(nextRide);
    showToast('ok', `${meta.icon} Styl jazdy: ${meta.label} (~${meta.displayKmh} km/h).`);
  };

  const handleExecuteForcedRideAction = (action: CarjackingAction) => {
    const cur = forcedRideRef.current;
    if (!cur) return;
    const sNow = saveRef.current;
    const hasBalaclava = Boolean(sNow.equippedGear?.balaclavaId);

    const evalRes = evaluateDriverRobberyAction({
      scene: {
        carId: cur.carId,
        driver: cur.driver,
        weapon: cur.weapon,
        phase: 'confronting',
        phaseTimerSec: 0,
        approachProgress: 1,
        driverExitProgress: 0,
        moneyHandoverProgress: 0,
        cashFlyingAmount: 0,
        driverFootX: 0,
        driverFootY: 0,
        driverFootAngle: 0,
        driverHandsUp: true,
        driverCallingPolice: false,
        driverDialogue: cur.driverDialogue,
        statusNote: '',
        witnessCount: 1,
        witnessCallingPolice: false,
        witnessAlertX: 0,
        witnessAlertY: 0,
        moneyTaken: cur.cashTaken,
        driverExited: false,
        carSurrendered: false,
        negotiationOfferedAmount: null,
        personalityRevealed: true,
        resolvedEnded: false,
        fearLevel: cur.fearLevel,
        weaponShown: true,
        weaponPressed: true,
        threatenedVerbally: true,
        intimidationStepCount: 2,
        driverPulledOut: false,
        victimDecisionTag: '',
        carX: 0,
        carY: 0,
        carAngle: 0,
        carLength: 4.5,
        carWidth: 1.8,
      },
      action,
      hasBalaclava,
    });

    const cashGained = evalRes.cashGained;
    const nextCash = Math.round(((sNow.cashBalance || 0) + cashGained) * 100) / 100;
    const nextStress = clampNum((sNow.stress || 0) + evalRes.playerStressGain, 0, 100);

    const nextRide: ActiveForcedRideState = {
      ...cur,
      driverDialogue: evalRes.dialogue,
      fearLevel: clampNum(cur.fearLevel + evalRes.fearDelta, 0, 100),
      cashTaken: cur.cashTaken || cashGained > 0 || action === 'demand_cash',
      blikDemanded: cur.blikDemanded || action === 'demand_blik',
      familyBlikTexted: cur.familyBlikTexted || action === 'text_family_blik',
      driverBankBalancePln:
        action === 'demand_blik' && cashGained > 0
          ? Math.max(0, cur.driverBankBalancePln - cashGained)
          : cur.driverBankBalancePln,
    };
    forcedRideRef.current = nextRide;
    setActiveForcedRide(nextRide);

    let nextSave = {
      ...sNow,
      cashBalance: nextCash,
      stress: nextStress,
    };
    if (evalRes.callsPoliceImmediately) {
      triggerPolicePatrolAlertNear(charRef.current.x, charRef.current.y);
      playLiveSfx('alarm');
    } else if (cashGained > 0) {
      playLiveSfx('cash');
    }

    saveRef.current = nextSave;
    onUpdateSaveRef.current(nextSave);

    if (evalRes.statusNote) {
      showToast(evalRes.callsPoliceImmediately ? 'err' : 'ok', evalRes.statusNote);
    }
  };

  const handleAskForcedRideBankBalance = () => {
    const cur = forcedRideRef.current;
    if (!cur) return;
    const nextRide: ActiveForcedRideState = {
      ...cur,
      bankBalanceAsked: true,
      fearLevel: clampNum(cur.fearLevel + 6, 0, 100),
      driverDialogue: `„Na koncie w banku mam dokładnie ${cur.driverBankBalancePln.toLocaleString('pl-PL')} zł! ${
        cur.onlineLoanTaken
          ? 'Pożyczkę internetową już wziąłem.'
          : `W aplikacji mogę jeszcze kliknąć pożyczkę internetową na max ${cur.driver.onlineLoanMaxPln.toLocaleString('pl-PL')} zł!`
      } Jedźmy gdzie chcesz, tylko nie strzelaj!”`,
    };
    forcedRideRef.current = nextRide;
    setActiveForcedRide(nextRide);
    showToast(
      'ok',
      `🏦 Konto kierowcy: ${cur.driverBankBalancePln.toLocaleString('pl-PL')} zł · Zdolność pożyczki online: +${cur.driver.onlineLoanMaxPln.toLocaleString('pl-PL')} zł`
    );
  };

  const findNearestAtmForForcedRide = (
    x: number,
    y: number,
    dest: ForcedRideDestinationOption | null
  ): LiveAtmKiosk | null => {
    let closest: LiveAtmKiosk | null = null;
    let bestDist = 230;
    for (const atm of mapAtmsRef.current) {
      const d = Math.hypot(atm.x - x, atm.y - y);
      if (d <= bestDist) {
        bestDist = d;
        closest = atm;
      }
    }
    if (closest) return closest;
    if (dest?.category === 'atm' && dest.atmMeta) {
      return (
        mapAtmsRef.current.find((a) => a.id === dest.atmMeta?.id) ?? {
          id: dest.atmMeta.id,
          machineId: dest.atmMeta.machineId as LiveAtmKiosk['machineId'],
          name: dest.atmMeta.name,
          feeLabel: dest.atmMeta.feeLabel,
          feeRate: dest.atmMeta.feeRate,
          dailyLimit: dest.atmMeta.dailyLimit,
          locationLabel: dest.atmMeta.locationLabel,
          x: dest.pos.x,
          y: dest.pos.y,
          accentHex: '#10b981',
        }
      );
    }
    return null;
  };

  const handleWithdrawForcedRideAtAtm = () => {
    const cur = forcedRideRef.current;
    if (!cur || cur.phase === 'driver_ejected' || cur.driverKilled) return;
    const liveCar = trafficCarsRef.current.find((c) => c.id === cur.carId);
    const carX = liveCar ? liveCar.x : charRef.current.x;
    const carY = liveCar ? liveCar.y : charRef.current.y;
    const nearbyAtm = findNearestAtmForForcedRide(carX, carY, cur.destination);
    if (!nearbyAtm && !(cur.destination?.category === 'atm' && cur.phase === 'arrived')) {
      showToast('err', 'Najpierw wskaż bankomat i podjedź na miejsce!');
      return;
    }

    const sNow = saveRef.current;
    const secluded = evaluateSecludedLocation({
      x: carX,
      y: carY,
      currentTimeMinutes: sNow.currentTimeMinutes,
      trafficCars: trafficCarsRef.current,
      pedestrians: pedestriansRef.current,
      excludeCarId: cur.carId,
    });

    const res = resolveForcedRideAtmWithdrawal(sNow, {
      driver: cur.driver,
      availableBankPln: cur.driverBankBalancePln,
      atmName: nearbyAtm?.name || cur.destination?.atmMeta?.name || 'Bankomat',
      atmLocation: nearbyAtm?.locationLabel || cur.destination?.atmMeta?.locationLabel || 'przy ulicy',
      atmDailyLimit: nearbyAtm?.dailyLimit || cur.destination?.atmMeta?.dailyLimit || 8000,
      secluded,
      weaponName: cur.weapon.name,
    });

    const nextRide: ActiveForcedRideState = {
      ...cur,
      bankBalanceAsked: true,
      driverBankBalancePln: res.remainingBankPln,
      atmWithdrawnTotalPln: cur.atmWithdrawnTotalPln + res.withdrawnAmount,
      driverDialogue: res.driverDialogue,
      fearLevel: clampNum(cur.fearLevel + 10, 0, 100),
    };
    forcedRideRef.current = nextRide;
    setActiveForcedRide(nextRide);

    saveRef.current = res.nextState;
    onUpdateSaveRef.current(res.nextState);
    if (res.reportedToPolice) {
      triggerPolicePatrolAlertNear(carX, carY);
      playLiveSfx('alarm');
    } else if (res.withdrawnAmount > 0) {
      playLiveSfx('cash');
    }
    showToast(res.reportedToPolice ? 'err' : 'ok', res.message);
  };

  const handleTakeForcedRideOnlineLoan = (payoutMode: 'driver_bank' | 'direct_blik') => {
    const cur = forcedRideRef.current;
    if (!cur || cur.phase === 'driver_ejected' || cur.driverKilled || cur.onlineLoanTaken) return;
    const liveCar = trafficCarsRef.current.find((c) => c.id === cur.carId);
    const carX = liveCar ? liveCar.x : charRef.current.x;
    const carY = liveCar ? liveCar.y : charRef.current.y;
    const sNow = saveRef.current;
    const secluded = evaluateSecludedLocation({
      x: carX,
      y: carY,
      currentTimeMinutes: sNow.currentTimeMinutes,
      trafficCars: trafficCarsRef.current,
      pedestrians: pedestriansRef.current,
      excludeCarId: cur.carId,
    });
    const locationLabel = getRoadZoneInfoAtPoint(carX, carY).roadName;

    const res = resolveForcedRideOnlineLoan(sNow, {
      driver: cur.driver,
      loanAmountPln: cur.driver.onlineLoanMaxPln,
      payoutMode,
      phoneStolen: cur.phoneStolen,
      secluded,
      locationLabel,
      weaponName: cur.weapon.name,
    });

    const nextRide: ActiveForcedRideState = {
      ...cur,
      bankBalanceAsked: true,
      onlineLoanTaken: true,
      onlineLoanTakenPln: res.loanAmountPln,
      driverBankBalancePln: cur.driverBankBalancePln + res.addedToDriverBankPln,
      driverDialogue: res.driverDialogue,
      fearLevel: clampNum(cur.fearLevel + 14, 0, 100),
    };
    forcedRideRef.current = nextRide;
    setActiveForcedRide(nextRide);

    saveRef.current = res.nextState;
    onUpdateSaveRef.current(res.nextState);
    if (res.reportedToPolice) {
      triggerPolicePatrolAlertNear(carX, carY);
      playLiveSfx('alarm');
    } else {
      playLiveSfx('cash');
    }
    showToast(res.reportedToPolice ? 'err' : 'ok', res.message);
  };

  const handleStealForcedRidePhone = () => {
    const cur = forcedRideRef.current;
    if (!cur || cur.phoneStolen) return;
    const phoneName = cur.driver.phoneModel || 'telefon';
    const nextRide: ActiveForcedRideState = {
      ...cur,
      phoneStolen: true,
      driverDialogue: `„Masz mój ${phoneName}, zabierz go sobie! Nie zadzwonię po nikogo, przysięgam!”`,
    };
    forcedRideRef.current = nextRide;
    setActiveForcedRide(nextRide);
    playLiveSfx('cash');
    showToast(
      'ok',
      `📱 Zabrałeś kierowcy ${phoneName} — po wyrzuceniu z auta nie wezwie tak szybko policji na 112!`
    );
  };

  const handleOrderForcedRideDriverExit = (stealPhoneToo: boolean) => {
    const cur = forcedRideRef.current;
    if (!cur || cur.phase === 'driver_ejected') return;
    const liveCar = trafficCarsRef.current.find((c) => c.id === cur.carId);
    const carX = liveCar ? liveCar.x : charRef.current.x;
    const carY = liveCar ? liveCar.y : charRef.current.y;
    const carAngle = liveCar ? getTrafficCarAngle(liveCar) : 0;
    const sNow = saveRef.current;

    const secluded = evaluateSecludedLocation({
      x: carX,
      y: carY,
      currentTimeMinutes: sNow.currentTimeMinutes,
      trafficCars: trafficCarsRef.current,
      pedestrians: pedestriansRef.current,
      excludeCarId: cur.carId,
    });
    const locationLabel = getRoadZoneInfoAtPoint(carX, carY).roadName;
    const stealPhoneFinal = cur.phoneStolen || stealPhoneToo;

    const res = resolveForcedRideDriverEjection(sNow, {
      driver: cur.driver,
      weaponName: cur.weapon.name,
      secluded,
      drivingStyle: cur.drivingStyle,
      stealPhoneNow: stealPhoneFinal,
      locationLabel,
      parkX: carX,
      parkY: carY,
      parkAngle: carAngle,
    });

    if (liveCar) {
      liveCar.abandonedForPlayer = true;
      liveCar.forcedRideActive = false;
      liveCar.hasDriverInside = false;
      liveCar.speed = 0;
      liveCar.braking = false;
    }

    forcedRidePreResolvedCarRef.current = {
      carId: cur.carId,
      stolenCar: res.stolenCar,
      reportedToPolice: res.reportedToPolice,
      message: res.message,
    };

    if (passengerCarContextRef.current) {
      setPassengerCarContext({
        ...passengerCarContextRef.current,
        canTakeDriverSeat: true,
        x: carX,
        y: carY,
        angle: carAngle,
      });
    }

    saveRef.current = res.nextState;
    onUpdateSaveRef.current(res.nextState);
    activeDestMarkerRef.current = null;

    if (res.reportedToPolice) {
      triggerPolicePatrolAlertNear(carX, carY);
      playLiveSfx('alarm');
    }
    playLiveSfx('door');

    const nextRide: ActiveForcedRideState = {
      ...cur,
      phase: 'driver_ejected',
      waypoints: [],
      phoneStolen: stealPhoneFinal,
      driverDialogue: stealPhoneFinal
        ? '„Wysiadam! Zostawiam auto i telefon, tylko daj mi uciec!”'
        : '„Wysiadam! Pożałujesz tego, dzwonię na policję!”',
      ejectionSummary: {
        reportedToPolice: res.reportedToPolice,
        cleanEscapeChancePct: res.cleanEscapeChancePct,
        message: res.message,
        carSurrendered: true,
      },
    };
    forcedRideRef.current = nextRide;
    setActiveForcedRide(nextRide);
    showToast(res.reportedToPolice ? 'err' : 'ok', res.message);
  };

  const handleForcedRideMurderDriver = (method: MurderMethod) => {
    const cur = forcedRideRef.current;
    if (!cur || cur.phase === 'driver_ejected' || cur.driverKilled) return;
    const liveCar = trafficCarsRef.current.find((c) => c.id === cur.carId);
    const carX = liveCar ? liveCar.x : charRef.current.x;
    const carY = liveCar ? liveCar.y : charRef.current.y;
    const carAngle = liveCar ? getTrafficCarAngle(liveCar) : 0;
    const sNow = saveRef.current;

    if (method === 'firearm' && !cur.capabilities?.lethalFirearmName && !cur.weapon.isLethalFirearm) {
      showToast('err', 'Pistolet gazowy nie zabija! Potrzebujesz ostrej broni palnej ze strony .onion.');
      return;
    }
    if (method === 'knife' && !cur.capabilities?.knifeName && cur.weapon.kind !== 'knife') {
      showToast('err', 'Nie masz noża w plecaku.');
      return;
    }

    playLiveSfx(method === 'firearm' ? 'gunshot' : method === 'knife' ? 'knife_slash' : 'punch');
    spawnWorldParticles(carX, carY, method === 'firearm' ? 'gunshot' : method === 'knife' ? 'knife' : 'punch');

    const secluded = evaluateSecludedLocation({
      x: carX,
      y: carY,
      currentTimeMinutes: sNow.currentTimeMinutes,
      trafficCars: trafficCarsRef.current,
      pedestrians: pedestriansRef.current,
      excludeCarId: cur.carId,
    });
    const locationLabel = getRoadZoneInfoAtPoint(carX, carY).roadName;
    const weaponName =
      method === 'firearm'
        ? cur.capabilities?.lethalFirearmName || cur.weapon.name
        : method === 'knife'
          ? cur.capabilities?.knifeName || cur.weapon.name
          : 'Gołe pięści (Pobicie)';

    const res = resolveVehicleDriverMurder(sNow, {
      driver: cur.driver,
      killMethod: method,
      weaponName,
      secluded,
      witnessesCount: secluded.nearbyPedCount + Math.min(2, secluded.nearbyTrafficCount),
      locationLabel,
      parkX: carX,
      parkY: carY,
      parkAngle: carAngle,
      alreadyLootedCash: cur.cashTaken,
      alreadyStolePhone: cur.phoneStolen,
      source: 'forced_ride',
    });

    if (liveCar) {
      liveCar.abandonedForPlayer = true;
      liveCar.forcedRideActive = false;
      liveCar.hasDriverInside = false;
      liveCar.speed = 0;
      liveCar.braking = false;
    }

    forcedRidePreResolvedCarRef.current = {
      carId: cur.carId,
      stolenCar: res.stolenCar,
      reportedToPolice: res.reportedToPolice,
      message: res.message,
    };

    if (passengerCarContextRef.current) {
      setPassengerCarContext({
        ...passengerCarContextRef.current,
        canTakeDriverSeat: true,
        x: carX,
        y: carY,
        angle: carAngle,
      });
    }

    saveRef.current = res.nextState;
    onUpdateSaveRef.current(res.nextState);
    activeDestMarkerRef.current = null;

    if (res.reportedToPolice) {
      triggerPolicePatrolAlertNear(carX, carY);
      playLiveSfx('alarm');
    }

    const nextRide: ActiveForcedRideState = {
      ...cur,
      phase: 'driver_ejected',
      waypoints: [],
      phoneStolen: true,
      driverKilled: true,
      killMethod: method,
      driverDialogue:
        method === 'firearm'
          ? '„NIE!!” *huk wystrzału — kierowca osuwa się martwy z fotela*'
          : method === 'knife'
            ? '„AAA!” *cisza w kabinie — kierowca nie żyje*'
            : '„Przestań!” *kierowca nieruchomieje na asfalcie po brutalnym pobiciu*',
      ejectionSummary: {
        reportedToPolice: res.reportedToPolice,
        cleanEscapeChancePct: res.reportedToPolice ? 0 : 100,
        message: res.message,
        carSurrendered: true,
      },
    };
    forcedRideRef.current = nextRide;
    setActiveForcedRide(nextRide);
    showToast(res.reportedToPolice ? 'err' : 'ok', res.message);
  };

  const handleTakeForcedRideWheel = () => {
    const cur = forcedRideRef.current;
    const liveCar = cur ? trafficCarsRef.current.find((c) => c.id === cur.carId) : undefined;
    forcedRideRef.current = null;
    setActiveForcedRide(null);
    setPassengerCarContext(null);
    setCurrentSeatId('driver');
    if (liveCar) {
      handleEnterHijackedCar(liveCar);
    }
  };

  const handleRestrainForcedRideDriver = (mode: RestraintMode) => {
    const cur = forcedRideRef.current;
    if (!cur || cur.phase === 'driver_ejected' || cur.driverKilled) return;
    const merged = mergeRestraintModes(cur.driverRestraint, mode);
    const label = getRestraintLabel(merged);
    const nextRide: ActiveForcedRideState = {
      ...cur,
      driverRestraint: merged,
      fearLevel: clampNum(cur.fearLevel + 18, 0, 100),
      phoneStolen: cur.phoneStolen || merged !== 'legs',
      driverDialogue:
        merged === 'hands_and_legs'
          ? '„Błagam, mam związane ręce i nogi! Nie rób mi krzywdy!”'
          : merged === 'hands'
            ? '„Związałeś mi ręce... nie zadzwonię po nikogo, tylko mnie nie zabijaj!”'
            : '„Związałeś mi nogi... nigdzie nie ucieknę!”',
    };
    forcedRideRef.current = nextRide;
    setActiveForcedRide(nextRide);
    playLiveSfx('lock_hit');
    spawnWorldParticles(charRef.current.x, charRef.current.y, 'stealth');
    showToast('ok', `🔗 Skrępowano kierowcę: ${label}. Wybierz miejsce (tył auta, bagażnik lub dom).`);
  };

  const handlePlaceRestrainedForcedRideDriver = (placement: 'backseat' | 'trunk' | 'home') => {
    const cur = forcedRideRef.current;
    if (!cur || cur.phase === 'driver_ejected' || cur.driverKilled) return;
    const liveCar = trafficCarsRef.current.find((c) => c.id === cur.carId);
    const carX = liveCar ? liveCar.x : charRef.current.x;
    const carY = liveCar ? liveCar.y : charRef.current.y;
    const carAngle = liveCar ? getTrafficCarAngle(liveCar) : 0;
    const sNow = saveRef.current;

    const secluded = evaluateSecludedLocation({
      x: carX,
      y: carY,
      currentTimeMinutes: sNow.currentTimeMinutes,
      trafficCars: trafficCarsRef.current,
      pedestrians: pedestriansRef.current,
      excludeCarId: cur.carId,
    });
    const locationLabel = getRoadZoneInfoAtPoint(carX, carY).roadName;
    const activeHomeLayout = enteredHomeLayoutState ?? getActiveHomeWorldLayout(sNow);
    const homePropertyId = activeHomeLayout.propertyId ?? activeHomeLayout.key;
    const restraint: RestraintMode = cur.driverRestraint ?? 'hands_and_legs';

    const res = commitRestrainedDriverToVehicleOrHome(sNow, {
      driver: cur.driver,
      restraint,
      location: placement,
      cashTaken: cur.cashTaken,
      driverBankBalancePln: cur.driverBankBalancePln,
      onlineLoanTaken: cur.onlineLoanTaken,
      phoneStolen: cur.phoneStolen,
      weaponName: cur.weapon.name,
      secluded,
      locationLabel,
      parkX: carX,
      parkY: carY,
      parkAngle: carAngle,
      homePropertyId,
      homeLabel: activeHomeLayout.shortName,
    });

    if (liveCar) {
      liveCar.abandonedForPlayer = true;
      liveCar.forcedRideActive = false;
      liveCar.hasDriverInside = false;
      liveCar.speed = 0;
      liveCar.braking = false;
    }

    forcedRidePreResolvedCarRef.current = {
      carId: cur.carId,
      stolenCar: res.stolenCar,
      reportedToPolice: res.reportedToPolice,
      message: res.message,
    };

    saveRef.current = res.nextState;
    onUpdateSaveRef.current(res.nextState);
    activeDestMarkerRef.current = null;

    spawnWorldParticles(carX, carY, 'stealth');
    if (res.reportedToPolice) {
      triggerPolicePatrolAlertNear(carX, carY);
      playLiveSfx('alarm');
    } else {
      playLiveSfx('door');
    }

    if (placement === 'home') {
      if (passengerCarContextRef.current) {
        setPassengerCarContext({
          ...passengerCarContextRef.current,
          canTakeDriverSeat: true,
          x: carX,
          y: carY,
          angle: carAngle,
        });
      }
      const nextRide: ActiveForcedRideState = {
        ...cur,
        driverRestraint: restraint,
        driverPlacement: 'home',
        phase: 'driver_ejected',
        waypoints: [],
        phoneStolen: true,
        driverDialogue: `„Zaciągnąłeś mnie do mieszkania (${activeHomeLayout.shortName})... błagam, nie zostawiaj mnie tak!”`,
        ejectionSummary: {
          reportedToPolice: res.reportedToPolice,
          cleanEscapeChancePct: res.reportedToPolice ? 0 : 100,
          message: res.message,
          carSurrendered: true,
        },
      };
      forcedRideRef.current = nextRide;
      setActiveForcedRide(nextRide);
      showToast(res.reportedToPolice ? 'err' : 'ok', res.message);
      return;
    }

    forcedRideRef.current = null;
    setActiveForcedRide(null);
    setPassengerCarContext(null);
    setCurrentSeatId('driver');
    if (liveCar) {
      handleEnterHijackedCar(liveCar);
    } else {
      showToast(res.reportedToPolice ? 'err' : 'ok', res.message);
    }
  };

  const handleCarjackingRestrainAndPlace = (
    restraint: RestraintMode,
    placement: 'backseat' | 'trunk'
  ) => {
    const curScene = carjackingSceneRef.current;
    if (!curScene) return;
    const targetCar = trafficCarsRef.current.find((c) => c.id === curScene.carId);
    const carX = targetCar ? targetCar.x : curScene.carX;
    const carY = targetCar ? targetCar.y : curScene.carY;
    const carAngle = targetCar ? getTrafficCarAngle(targetCar) : curScene.carAngle;
    const sNow = saveRef.current;

    const secluded = evaluateSecludedLocation({
      x: carX,
      y: carY,
      currentTimeMinutes: sNow.currentTimeMinutes,
      trafficCars: trafficCarsRef.current,
      pedestrians: pedestriansRef.current,
      excludeCarId: curScene.carId,
    });
    const locationLabel = getRoadZoneInfoAtPoint(carX, carY).roadName;

    const res = commitRestrainedDriverToVehicleOrHome(sNow, {
      driver: curScene.driver,
      restraint,
      location: placement,
      cashTaken: curScene.moneyTaken,
      driverBankBalancePln: curScene.driver.bankBalancePln,
      onlineLoanTaken: false,
      phoneStolen: restraint !== 'legs',
      weaponName: curScene.weapon.name,
      secluded,
      locationLabel,
      parkX: carX,
      parkY: carY,
      parkAngle: carAngle,
    });

    if (targetCar) {
      forcedRidePreResolvedCarRef.current = {
        carId: targetCar.id,
        stolenCar: res.stolenCar,
        reportedToPolice: res.reportedToPolice,
        message: res.message,
      };
    }

    saveRef.current = res.nextState;
    onUpdateSaveRef.current(res.nextState);
    clearCarjackingCloseTimer();

    spawnWorldParticles(carX, carY, 'stealth');
    if (res.reportedToPolice) {
      triggerPolicePatrolAlertNear(carX, carY);
      playLiveSfx('alarm');
    } else {
      playLiveSfx('door');
    }

    handleEnterHijackedCar(targetCar);
  };

  const handleRestrainNearbyPedestrian = (
    ped: LivePedestrianNpc,
    restraint: RestraintMode,
    targetLoc: RestrainedCaptiveLocation
  ) => {
    const sNow = saveRef.current;
    const ownCar = activeOwnedCarRef.current;
    const activeHomeLayout = enteredHomeLayoutState ?? getActiveHomeWorldLayout(sNow);
    const homePropertyId = activeHomeLayout.propertyId ?? activeHomeLayout.key;
    const secluded = evaluateSecludedLocation({
      x: ped.x,
      y: ped.y,
      currentTimeMinutes: sNow.currentTimeMinutes,
      trafficCars: trafficCarsRef.current,
      pedestrians: pedestriansRef.current,
    });
    const locationLabel = getRoadZoneInfoAtPoint(ped.x, ped.y).roadName;
    const weapon = getPlayerRobberyWeapon(sNow) ?? UNARMED_FISTS_WEAPON;

    const res = restrainPedestrianToLocation(sNow, {
      ped,
      restraint,
      location: targetLoc,
      vehicleCarId:
        targetLoc === 'backseat' || targetLoc === 'trunk' ? ownCar?.id : undefined,
      homePropertyId: targetLoc === 'home' ? homePropertyId : undefined,
      homeLabel: targetLoc === 'home' ? activeHomeLayout.shortName : undefined,
      secluded,
      locationLabel,
      weaponName: weapon.name,
    });

    pedestriansRef.current = pedestriansRef.current.filter((p) => p.id !== ped.id);
    nearbyPedestrianIdRef.current = null;
    setNearbyPedestrian(null);

    saveRef.current = res.nextState;
    onUpdateSaveRef.current(res.nextState);

    spawnWorldParticles(ped.x, ped.y, 'stealth');
    if (res.reportedToPolice) {
      triggerPolicePatrolAlertNear(ped.x, ped.y);
      playLiveSfx('alarm');
    } else {
      playLiveSfx('lock_hit');
    }
    showToast(res.reportedToPolice ? 'err' : 'ok', res.message);
  };

  const handleEnterHijackedCar = (abandonedCarOverride?: LiveTrafficCar) => {
    const curScene = carjackingSceneRef.current;
    const targetCar = abandonedCarOverride
      ? trafficCarsRef.current.find((c) => c.id === abandonedCarOverride.id) ?? abandonedCarOverride
      : curScene
        ? trafficCarsRef.current.find((c) => c.id === curScene.carId)
        : null;

    if (!targetCar && !curScene) return;

    const sNow = saveRef.current;
    const carAngle = targetCar ? getTrafficCarAngle(targetCar) : curScene?.carAngle ?? 0;
    const carX = targetCar ? targetCar.x : curScene?.carX ?? charRef.current.x;
    const carY = targetCar ? targetCar.y : curScene?.carY ?? charRef.current.y;

    const preResolved =
      targetCar && forcedRidePreResolvedCarRef.current?.carId === targetCar.id
        ? forcedRidePreResolvedCarRef.current
        : null;
    if (preResolved) {
      forcedRidePreResolvedCarRef.current = null;
    }

    const driverProfile =
      curScene?.driver ??
      createDriverProfileForTrafficCar(ensureTrafficCarVehicleIdentity(targetCar!));
    const weaponName = curScene?.weapon.name ?? getPlayerRobberyWeapon(sNow)?.name ?? 'Zastraszenie';
    const witnessesCount = curScene?.witnessCount ?? 1;
    const locationLabel = getRoadZoneInfoAtPoint(carX, carY).roadName;
    const wasDaylight = sNow.currentTimeMinutes >= 360 && sNow.currentTimeMinutes <= 1260;

    const stealRes = preResolved
      ? {
          nextState: sNow,
          stolenCar: preResolved.stolenCar,
          reportedToPolice: preResolved.reportedToPolice,
          message: `🚗 Przejąłeś stery ${preResolved.stolenCar.config.brand} ${preResolved.stolenCar.config.modelName} [${preResolved.stolenCar.plateNumber}]!`,
        }
      : (() => {
          const r = resolveCarjackingVehicleStolen(sNow, {
            driver: driverProfile,
            weaponName,
            witnessesCount,
            wasDaylight,
            locationLabel,
            parkX: carX,
            parkY: carY,
            parkAngle: carAngle,
            stressDelta: 12,
          });
          return { ...r, reportedToPolice: true };
        })();

    // Remove hijacked traffic vehicle from road traffic list (it's now the player's driven vehicle!)
    if (targetCar) {
      trafficCarsRef.current = trafficCarsRef.current.filter((c) => c.id !== targetCar.id);
    }

    clearCarjackingCloseTimer();
    carjackingSceneRef.current = null;
    setActiveCarjackingScene(null);
    forcedRideRef.current = null;
    setActiveForcedRide(null);
    nearbyTrafficCarRef.current = null;
    nearbyTrafficCarIdRef.current = null;
    setNearbyTrafficCar(null);

    const stolenCar = stealRes.stolenCar;
    const routeToDziupla = buildRoadDrivePath({ x: carX, y: carY }, DZIUPLA_DRIVE_IN_POS);
    activeDriveRef.current = {
      x: carX,
      y: carY,
      angle: carAngle,
      speed: 0,
      speedKmh: 0,
      gear: 'D',
      braking: false,
      reversing: false,
      steerInput: 0,
      waypoints: routeToDziupla,
      parkFinalPos: { x: DZIUPLA_DRIVE_IN_POS.x, y: DZIUPLA_DRIVE_IN_POS.y, angle: 0 },
      walkExitPos: { ...DZIUPLA_WALK_EXIT_POS },
      carId: stolenCar.id,
      distAccumPx: 0,
      destLabel: '🏚️ Dziupla Paserów',
      autopilotTarget: null,
    };
    activeDestMarkerRef.current = {
      x: DZIUPLA_DRIVE_IN_POS.x,
      y: DZIUPLA_DRIVE_IN_POS.y,
      label: '🏚️ Dziupla (Schowaj ∞ / Sprzedaj 40%+)',
    };

    (document.activeElement as HTMLElement | null)?.blur?.();
    charRef.current.mode = 'manual_drive';
    charRef.current.x = carX;
    charRef.current.y = carY;
    charRef.current.waypoints = [];
    setCharModeHud('manual_drive');

    const synced = syncPlayerLocationState(stealRes.nextState, {
      zone: 'auto',
      x: carX,
      y: carY,
    });
    saveRef.current = synced.nextState;
    onUpdateSaveRef.current(synced.nextState);

    const adas = getCarAdasCapabilities(stolenCar);
    emergencyPullOverRef.current = false;
    setEmergencyPullOverActive(false);
    setAdasAlertBanner(null);
    const initialLights: 'off' | 'drl' | 'low' = adas.hasAutoLights ? 'low' : 'off';
    headlightsModeRef.current = initialLights;
    setHeadlightsMode(initialLights);

    if (stealRes.reportedToPolice) {
      triggerPolicePatrolAlertNear(carX, carY);
    }
    playLiveSfx('engine');
    showToast(
      'ok',
      `${stealRes.message} 🏚️ Trasa do Dziupli zaznaczona na GPS (możesz schować auto lub sprzedać za 40%+).`
    );
  };

  const handleOpenDziuplaModal = () => {
    if (activeDriveRef.current) {
      activeDriveRef.current.speed = 0;
      activeDriveRef.current.speedKmh = 0;
      activeDriveRef.current.braking = true;
    }
    setOpenDziuplaDriveInModal(true);
  };

  const handleStoreDrivenCarInDziupla = (carId: string) => {
    const res = storeCarInDziuplaUnlimited(saveRef.current, carId);
    if (res.error) {
      showToast('err', res.error);
      return;
    }
    activeDriveRef.current = null;
    activeDestMarkerRef.current = null;
    charRef.current.x = DZIUPLA_WALK_EXIT_POS.x;
    charRef.current.y = DZIUPLA_WALK_EXIT_POS.y;
    charRef.current.mode = 'free_roam';
    charRef.current.waypoints = [];
    keysRef.current = { up: false, down: false, left: false, right: false };
    handbrakeRef.current = false;
    emergencyPullOverRef.current = false;
    setEmergencyPullOverActive(false);
    setCharModeHud('free_roam');

    const synced = syncPlayerLocationState(res.nextState, {
      zone: 'zewnatrz',
      x: DZIUPLA_WALK_EXIT_POS.x,
      y: DZIUPLA_WALK_EXIT_POS.y,
    });
    saveRef.current = synced.nextState;
    lastSyncedLocTimeRef.current = performance.now();
    onUpdateSave(synced.nextState);
    playLiveSfx('door');
    showToast('ok', res.message || '🏚️ Schowano auto w Dziupli (bez limitu).');
  };

  const handleSellDrivenCarInDziupla = (carId: string, channel: DziuplaSaleChannel) => {
    const res = sellCarAtDziuplaFence(saveRef.current, carId, channel, 'active_drive');
    if (res.error) {
      showToast('err', res.error);
      return;
    }
    activeDriveRef.current = null;
    activeDestMarkerRef.current = null;
    charRef.current.x = DZIUPLA_WALK_EXIT_POS.x;
    charRef.current.y = DZIUPLA_WALK_EXIT_POS.y;
    charRef.current.mode = 'free_roam';
    charRef.current.waypoints = [];
    keysRef.current = { up: false, down: false, left: false, right: false };
    handbrakeRef.current = false;
    emergencyPullOverRef.current = false;
    setEmergencyPullOverActive(false);
    setCharModeHud('free_roam');

    const synced = syncPlayerLocationState(res.nextState, {
      zone: 'zewnatrz',
      x: DZIUPLA_WALK_EXIT_POS.x,
      y: DZIUPLA_WALK_EXIT_POS.y,
    });
    saveRef.current = synced.nextState;
    lastSyncedLocTimeRef.current = performance.now();
    onUpdateSave(synced.nextState);
    playLiveSfx('cash');
    showToast('ok', res.message || '💵 Sprzedano auto w Dziupli!');
  };

  const handleSellStoredCarInDziupla = (carId: string, channel: DziuplaSaleChannel) => {
    const res = sellCarAtDziuplaFence(saveRef.current, carId, channel, 'stored_dziupla');
    if (res.error) {
      showToast('err', res.error);
      return;
    }
    onUpdateSave(res.nextState);
    playLiveSfx('cash');
    showToast('ok', res.message || '💵 Sprzedano auto z Dziupli!');
  };

  const handleDriveOutStoredCarFromDziupla = (carId: string) => {
    const res = retrieveCarFromDziuplaToDrive(saveRef.current, carId);
    if (res.error || !res.car) {
      showToast('err', res.error || 'Nie udało się wyprowadzić pojazdu.');
      return;
    }
    const car = res.car;
    activeDriveRef.current = {
      x: DZIUPLA_ROAD_EXIT_POS.x,
      y: DZIUPLA_ROAD_EXIT_POS.y,
      angle: DZIUPLA_ROAD_EXIT_POS.angle,
      speed: 0,
      speedKmh: 0,
      gear: 'D',
      braking: false,
      reversing: false,
      steerInput: 0,
      waypoints: [],
      parkFinalPos: { ...DZIUPLA_ROAD_EXIT_POS },
      walkExitPos: { ...DZIUPLA_WALK_EXIT_POS },
      carId: car.id,
      distAccumPx: 0,
      destLabel: '',
      autopilotTarget: null,
    };
    activeDestMarkerRef.current = null;
    charRef.current.x = DZIUPLA_ROAD_EXIT_POS.x;
    charRef.current.y = DZIUPLA_ROAD_EXIT_POS.y;
    charRef.current.mode = 'manual_drive';
    charRef.current.waypoints = [];
    setCharModeHud('manual_drive');

    const adas = getCarAdasCapabilities(car);
    const initialLights: 'off' | 'drl' | 'low' = adas.hasAutoLights ? 'low' : 'off';
    headlightsModeRef.current = initialLights;
    setHeadlightsMode(initialLights);

    const synced = syncPlayerLocationState(res.nextState, {
      zone: 'auto',
      x: DZIUPLA_ROAD_EXIT_POS.x,
      y: DZIUPLA_ROAD_EXIT_POS.y,
    });
    onUpdateSave(synced.nextState);
    setOpenDziuplaDriveInModal(false);
    playLiveSfx('engine');
    showToast('ok', res.message || '🚗 Wyjechałeś skradzionym autem z Dziupli!');
  };

  // Public Transit (Autobus Linii 105): Wait, Board & Exit helpers
  const exitBusAtStop = (stop: CityBusStop, customMessage?: string) => {
    const ch = charRef.current;
    ch.x = stop.walkPoint.x;
    ch.y = stop.walkPoint.y;
    ch.mode = 'free_roam';
    ch.waypoints = [];
    keysRef.current = { up: false, down: false, left: false, right: false };
    handbrakeRef.current = false;
    busRideRef.current = null;
    setActiveBusRideHud(null);
    setCharModeHud('free_roam');
    const synced = syncPlayerLocationState(saveRef.current, {
      zone: 'zewnatrz',
      x: ch.x,
      y: ch.y,
    });
    saveRef.current = synced.nextState;
    lastSyncedLocTimeRef.current = performance.now();
    onUpdateSaveRef.current(synced.nextState);
    playLiveSfx('door');
    showToast('ok', customMessage ?? `🚌 Wysiadłeś z autobusu Linii 105 na przystanku: ${stop.name}.`);
  };

  const handleWaitForBus = (stopId: string) => {
    const buses = cityBusesRef.current;
    let bestBus = buses[0];
    let bestEta = 9999;
    for (const b of buses) {
      const eta = estimateBusEtaToStopSec(b, stopId);
      if (eta < bestEta) {
        bestEta = eta;
        bestBus = b;
      }
    }
    if (bestBus) {
      warpBusToStop(bestBus, stopId);
    }
    // Advance game clock slightly (+4 min) for waiting at the stop
    const curMin = saveRef.current.currentTimeMinutes ?? 480;
    onUpdateSaveRef.current({
      ...saveRef.current,
      currentTimeMinutes: (curMin + 4) % 1440,
    });
    playLiveSfx('horn');
    showToast('ok', '🚌 Autobus Linii 105 właśnie podjechał na przystanek! Drzwi otwarte — wsiadaj!');
  };

  const advanceIsoDateByMinutes = (isoDate: string, curMin: number, addMin: number) => {
    const total = Math.max(0, Math.floor(curMin + addMin));
    const dayRoll = Math.floor(total / 1440);
    const nextMinutes = total % 1440;
    if (dayRoll <= 0) {
      return { nextDate: isoDate, nextMinutes };
    }
    const parts = isoDate.split('-').map((n) => Number(n));
    const baseMs = Date.UTC(parts[0] || 2026, (parts[1] || 1) - 1, parts[2] || 1);
    const d = new Date(baseMs + dayRoll * 86400000);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return { nextDate: `${y}-${m}-${day}`, nextMinutes };
  };

  const handleWaitAtRailwayStation = (minutes: number, message: string) => {
    const sNow = saveRef.current;
    const { nextDate, nextMinutes } = advanceIsoDateByMinutes(
      sNow.currentDate,
      sNow.currentTimeMinutes,
      minutes
    );
    smoothClockRef.current.date = nextDate;
    smoothClockRef.current.baseMin = nextMinutes;
    smoothClockRef.current.smoothMin = nextMinutes;
    onUpdateSaveRef.current({
      ...sNow,
      currentDate: nextDate,
      currentTimeMinutes: nextMinutes,
    });
    playLiveSfx('horn');
    showToast('ok', `🚆 ${message}`);
  };

  const handleTravelByTrain = (
    quote: RailTicketQuote,
    paymentMethod: 'cash' | 'bank'
  ) => {
    const sNow = saveRef.current;
    if (isPlayerInPrison(sNow)) {
      showToast('err', 'Nie możesz podróżować koleją PKP podczas odbywania kary.');
      return;
    }
    const curCash = sNow.cashBalance ?? 0;
    const curBank = typeof sNow.bankBalance === 'number' ? sNow.bankBalance : sNow.balance;
    if (paymentMethod === 'cash' && curCash < quote.pricePln) {
      showToast('err', 'Za mało gotówki na bilet kolejowy.');
      return;
    }
    if (paymentMethod === 'bank' && curBank < quote.pricePln) {
      showToast('err', 'Za mało środków na koncie bankowym na bilet kolejowy.');
      return;
    }

    const totalTripMin = quote.waitMinutes + quote.durationMinutes;
    const { nextDate, nextMinutes } = advanceIsoDateByMinutes(
      sNow.currentDate,
      sNow.currentTimeMinutes,
      totalTripMin
    );

    // Move character smoothly to destination railway station entrance/platform
    const ch = charRef.current;
    ch.x = quote.toStation.walkPoint.x;
    ch.y = quote.toStation.walkPoint.y;
    ch.mode = 'free_roam';
    ch.waypoints = [];
    activeInteriorBuildingRef.current = null;
    setActiveInteriorBuilding(null);
    activeDestMarkerRef.current = null;
    walkGpsWaypointsRef.current = [];
    setCharModeHud('free_roam');
    smoothClockRef.current.date = nextDate;
    smoothClockRef.current.baseMin = nextMinutes;
    smoothClockRef.current.smoothMin = nextMinutes;

    const updatedMoneyState = {
      ...sNow,
      currentDate: nextDate,
      currentTimeMinutes: nextMinutes,
      cashBalance: paymentMethod === 'cash' ? curCash - quote.pricePln : curCash,
      bankBalance: paymentMethod === 'bank' ? curBank - quote.pricePln : curBank,
      balance: paymentMethod === 'bank' ? curBank - quote.pricePln : sNow.balance,
    };

    const synced = syncPlayerLocationState(updatedMoneyState, {
      zone: 'zewnatrz',
      x: ch.x,
      y: ch.y,
    });
    onUpdateSaveRef.current(synced.nextState);
    setOpenRailwayStationId(null);
    playLiveSfx('horn');
    showToast(
      'ok',
      `🚆 Dojechałeś pociągiem ${quote.trainNumber} na dworzec ${quote.toStation.city} (godz. ${formatClockMinutes(
        nextMinutes
      )}, bilet ${quote.pricePln} zł).`
    );
  };

  const exitTrainAtStation = (station: RailwayStationSpec, customMsg?: string) => {
    const ch = charRef.current;
    ch.x = station.platformPoint.x;
    ch.y = station.platformPoint.y;
    ch.mode = 'free_roam';
    ch.waypoints = [];
    ch.isMoving = false;
    keysRef.current = { up: false, down: false, left: false, right: false };
    handbrakeRef.current = false;
    trainRideRef.current = null;
    setActiveTrainRideHud(null);
    setTrainConductorModal(null);
    setTrainViewMode('inside');
    setCharModeHud('free_roam');

    const synced = syncPlayerLocationState(saveRef.current, {
      zone: 'zewnatrz',
      x: ch.x,
      y: ch.y,
    });
    saveRef.current = synced.nextState;
    lastSyncedLocTimeRef.current = performance.now();
    onUpdateSaveRef.current(synced.nextState);
    playLiveSfx('door');
    showToast(
      'ok',
      customMsg ?? `🚆 Wysiadłeś z pociągu na peron ${station.platformNumber} stacji ${station.city}.`
    );
  };

  const handleBoardTrainLive = (params: {
    stationId: RailwayStationId;
    trainId: string;
    targetStationId: RailwayStationId | null;
    ticketMode: 'ticket' | 'no_ticket';
    paymentMethod: 'cash' | 'bank';
    pricePln: number;
  }) => {
    const sNow = saveRef.current;
    if (isPlayerInPrison(sNow)) {
      showToast('err', 'Nie możesz podróżować koleją PKP podczas odbywania kary.');
      return;
    }

    let nextState = sNow;
    if (params.ticketMode === 'ticket' && params.pricePln > 0) {
      const curCash = sNow.cashBalance ?? 0;
      const curBank = typeof sNow.bankBalance === 'number' ? sNow.bankBalance : sNow.balance;
      if (params.paymentMethod === 'cash' && curCash < params.pricePln) {
        showToast('err', 'Za mało gotówki na bilet kolejowy.');
        return;
      }
      if (params.paymentMethod === 'bank' && curBank < params.pricePln) {
        showToast('err', 'Za mało środków na koncie bankowym na bilet kolejowy.');
        return;
      }
      nextState = {
        ...sNow,
        cashBalance: params.paymentMethod === 'cash' ? curCash - params.pricePln : curCash,
        bankBalance: params.paymentMethod === 'bank' ? curBank - params.pricePln : curBank,
        balance: params.paymentMethod === 'bank' ? curBank - params.pricePln : sNow.balance,
      };
    } else if (params.ticketMode === 'no_ticket') {
      nextState = {
        ...sNow,
        stress: Math.min(100, (sNow.stress ?? 0) + 3),
      };
    }

    // Advance clock cleanly if train hasn't pulled into the station yet
    const waitMin = computeTrainPlatformArrivalWaitMinutes(
      params.trainId,
      params.stationId,
      nextState.currentTimeMinutes
    );
    const { nextDate, nextMinutes } =
      waitMin > 0
        ? advanceIsoDateByMinutes(nextState.currentDate, nextState.currentTimeMinutes, waitMin)
        : { nextDate: nextState.currentDate, nextMinutes: nextState.currentTimeMinutes };

    if (waitMin > 0) {
      smoothClockRef.current.date = nextDate;
      smoothClockRef.current.baseMin = nextMinutes;
      smoothClockRef.current.smoothMin = nextMinutes;
      nextState = {
        ...nextState,
        currentDate: nextDate,
        currentTimeMinutes: nextMinutes,
      };
    }

    const smNow = smoothClockRef.current.smoothMin;
    const wholeMNow = Math.floor(smNow);
    const liveTrains = getAllLiveTrainSnapshots(wholeMNow, smNow - wholeMNow);
    const train =
      liveTrains.find((t) => t.spec.id === params.trainId) ??
      liveTrains.find((t) => t.spec.isPassenger);
    if (!train) return;

    const firstPassengerCar = train.cars.find((c) => c.wagonKind !== 'loco') ?? train.cars[0];
    const carIdx = firstPassengerCar?.index ?? 1;
    const hasValidTicket = params.ticketMode === 'ticket';
    // When riding ticketless, ~68% chance a conductor checks tickets mid-journey
    const willCheck = hasValidTicket ? Math.random() < 0.35 : Math.random() < 0.68;

    trainRideRef.current = {
      trainId: train.spec.id,
      hasValidTicket,
      targetStationId: params.targetStationId,
      originStationId: params.stationId,
      leftOriginStation: false,
      requestNextStopExit: false,
      conductorCheckedThisRide: false,
      rideElapsedSec: 0,
      conductorCheckAtSec: willCheck ? 5.5 + Math.random() * 6.5 : -1,
      carIndex: carIdx,
      seatCarIndex: null,
      seatId: null,
      seatedRestAccSec: 0,
    };

    const ch = charRef.current;
    ch.mode = 'in_train';
    ch.x = firstPassengerCar?.x ?? train.x;
    ch.y = firstPassengerCar?.y ?? train.y;
    ch.angle = firstPassengerCar?.angle ?? train.angle;
    ch.waypoints = [];
    activeInteriorBuildingRef.current = null;
    setActiveInteriorBuilding(null);
    activeDestMarkerRef.current = null;
    walkGpsWaypointsRef.current = [];
    setOpenRailwayStationId(null);
    setTrainViewMode('inside');
    setCharModeHud('in_train');

    const targetSpec = params.targetStationId
      ? getRailwayStationById(params.targetStationId)
      : undefined;
    setActiveTrainRideHud({
      trainId: train.spec.id,
      trainNumber: train.spec.number,
      trainName: train.spec.name,
      operator: train.spec.operator,
      speedKmh: train.speedKmh,
      status: train.status,
      doorsOpen: train.doorsOpen,
      atStationName: train.currentStation?.city ?? null,
      atStationPlatform: train.currentStation?.platformNumber ?? null,
      nextStationName: train.nextStation.city,
      etaMinutes: train.etaMinutes,
      hasValidTicket,
      targetStationName: targetSpec?.city ?? null,
      requestExit: false,
      carIndex: carIdx,
      seatCarIndex: null,
      seatId: null,
      cars: train.cars,
    });

    const synced = syncPlayerLocationState(nextState, {
      zone: 'zewnatrz',
      x: ch.x,
      y: ch.y,
    });
    saveRef.current = synced.nextState;
    onUpdateSaveRef.current(synced.nextState);
    playLiveSfx('door');
    playLiveSfx('horn');
    showToast(
      hasValidTicket ? 'ok' : 'err',
      hasValidTicket
        ? `🚆 Wsiadłeś do pociągu ${train.spec.number}! Zajmij wolne miejsce w wagonie.`
        : `🕶️ Wsiadłeś do pociągu ${train.spec.number} BEZ BILETU („na gapę”)! Uważaj na kontrolę konduktora.`
    );
  };

  const handleRequestTrainExit = () => {
    const ride = trainRideRef.current;
    if (!ride) return;
    const smNow = smoothClockRef.current.smoothMin;
    const wholeMNow = Math.floor(smNow);
    const snap = getAllLiveTrainSnapshots(wholeMNow, smNow - wholeMNow).find(
      (t) => t.spec.id === ride.trainId
    );
    if (!snap) {
      exitTrainAtStation(RAILWAY_STATIONS[0]);
      return;
    }
    if (snap.doorsOpen && snap.currentStation) {
      exitTrainAtStation(snap.currentStation);
      return;
    }
    ride.requestNextStopExit = true;
    ride.leftOriginStation = true;
    setActiveTrainRideHud((prev) => (prev ? { ...prev, requestExit: true } : prev));
    showToast(
      'ok',
      `🔔 Wysiądziesz z pociągu na najbliższej stacji: ${snap.nextStation.city}.`
    );
  };

  const handleSelectTrainCar = (carIndex: number) => {
    const ride = trainRideRef.current;
    if (!ride) return;
    ride.carIndex = carIndex;
    setActiveTrainRideHud((prev) => (prev ? { ...prev, carIndex } : prev));
    playLiveSfx('turn_tick');
  };

  const handleSelectTrainSeat = (carIndex: number, seatId: string | null) => {
    const ride = trainRideRef.current;
    if (!ride) return;
    ride.carIndex = carIndex;
    ride.seatCarIndex = seatId ? carIndex : null;
    ride.seatId = seatId;
    setActiveTrainRideHud((prev) =>
      prev
        ? {
            ...prev,
            carIndex,
            seatCarIndex: ride.seatCarIndex,
            seatId,
          }
        : prev
    );
    playLiveSfx('turn_tick');
    showToast(
      'ok',
      seatId
        ? `💺 Zająłeś miejsce ${seatId} w Wagonie ${carIndex}. Przyjemnej podróży!`
        : '🚶 Wstałeś z miejsca i stoisz w korytarzu wagonu.'
    );
  };

  const handleStartShopRobbery = (shop: {
    id: string;
    name: string;
    serviceKey: string;
  }) => {
    const sNow = saveRef.current;
    if (isPlayerInPrison(sNow)) {
      showToast('err', 'Nie możesz napadać na sklepy podczas odbywania wyroku.');
      return;
    }
    const nowAbsMin = Date.now() / 60000;
    const lastRobbedAt = robbedShopsCooldownRef.current[shop.id] ?? -9999;
    if (nowAbsMin - lastRobbedAt < 3) {
      showToast(
        'err',
        `Kasa w ${shop.name} jest jeszcze pusta po poprzednim napadzie! Spróbuj w innym sklepie lub za chwilę.`
      );
      return;
    }

    const res = createShopRobberySession(sNow, {
      shopId: shop.id,
      shopName: shop.name,
      serviceKey: shop.serviceKey,
    });
    if (!res.session || res.error) {
      showToast(
        'err',
        res.error ??
          'Potrzebujesz noża lub pistoletu (Sklep Militaria), aby przeprowadzić napad na sklep!'
      );
      return;
    }

    setOpenZabkaModal(false);
    setOpenGasModal(false);
    setActiveShopRobbery(res.session);
  };

  const handleShopRobberyAction = (action: ShopRobberyAction) => {
    const px = charRef.current.x;
    const py = charRef.current.y;
    if (action === 'kill_firearm') {
      playLiveSfx('gunshot');
      spawnWorldParticles(px, py, 'gunshot');
    } else if (action === 'kill_knife') {
      playLiveSfx('knife_slash');
      spawnWorldParticles(px, py, 'knife');
    } else if (action === 'kill_beating') {
      playLiveSfx('punch');
      spawnWorldParticles(px, py, 'punch');
    } else if (action === 'demand_all_cash') {
      spawnWorldParticles(px, py, 'cash');
    } else {
      spawnWorldParticles(px, py, 'spark');
    }

    setActiveShopRobbery((prev) => {
      if (!prev) return null;
      const next = applyShopRobberyAction(prev, action);
      if (next.stage === 'loot_collected' && next.cashTaken > 0 && !next.clerkKilled) {
        playLiveSfx('cash');
      } else if (next.silentAlarmTriggered && !prev.silentAlarmTriggered) {
        playLiveSfx('alarm');
      }
      return next;
    });
  };

  const handleCompleteShopRobbery = () => {
    const session = activeShopRobbery;
    if (!session) return;
    const sNow = saveRef.current;
    const wasDaylight = sNow.currentTimeMinutes >= 360 && sNow.currentTimeMinutes <= 1260;

    if (session.cashTaken > 0) {
      robbedShopsCooldownRef.current[session.shopId] = Date.now() / 60000;
    }

    const res = commitShopRobberyToSave(sNow, session, wasDaylight);

    // Run outside through the doorway if player is currently inside the robbed shop
    const bldNow = activeInteriorBuildingRef.current;
    const ch = charRef.current;
    if (bldNow && (session.cashTaken > 0 || session.weaponShown || session.silentAlarmTriggered)) {
      ch.x = bldNow.outsidePoint.x;
      ch.y = bldNow.outsidePoint.y;
      ch.mode = 'free_roam';
      ch.waypoints = [];
      activeInteriorBuildingRef.current = null;
      setActiveInteriorBuilding(null);
    }

    const synced = syncPlayerLocationState(res.nextState, {
      zone: 'zewnatrz',
      x: ch.x,
      y: ch.y,
    });
    onUpdateSaveRef.current(synced.nextState);
    setActiveShopRobbery(null);

    if (res.dispatchPoliceNow) {
      triggerPolicePatrolAlertNear(ch.x, ch.y);
      playLiveSfx('alarm');
    } else if (session.cashTaken > 0) {
      playLiveSfx('door');
    }

    showToast(session.cashTaken > 0 ? 'ok' : 'err', res.message);
  };

  const handleBoardBus = (
    stop: CityBusStop,
    ticketMode: BusBoardingMode,
    destinationStopId: string | null
  ) => {
    if (isPlayerInPrison(saveRef.current)) {
      showToast('err', 'Nie możesz korzystać z komunikacji miejskiej podczas wyroku.');
      return;
    }
    const res = boardCityBusWithChoice(saveRef.current, ticketMode, stop.shortName);
    if (res.error) {
      showToast('err', res.error);
      return;
    }
    onUpdateSaveRef.current(res.nextState);

    // Find bus already stopped here, or pull the nearest bus right up to the stop
    let bus = cityBusesRef.current.find((b) => b.atStopId === stop.id);
    if (!bus) {
      let best = cityBusesRef.current[0];
      let bestEta = 9999;
      for (const b of cityBusesRef.current) {
        const eta = estimateBusEtaToStopSec(b, stop.id);
        if (eta < bestEta) {
          bestEta = eta;
          best = b;
        }
      }
      bus = best;
      if (bus) warpBusToStop(bus, stop.id);
    }
    if (!bus) return;

    // Close doors shortly after player boards so the bus gets moving smoothly
    bus.dwellTimerSec = Math.min(bus.dwellTimerSec, 1.3);

    // Rare ticket inspector (kanar) roll: ~12% chance during the ride!
    const willHaveKanar = Math.random() < 0.12;
    const kanarAt = willHaveKanar ? 4.2 + Math.random() * 6.5 : -1;

    busRideRef.current = {
      busId: bus.id,
      ticketMode,
      hasValidTicket: res.hasValidTicket,
      targetStopId: destinationStopId,
      requestNextStopExit: false,
      kanarCheckedThisRide: false,
      rideElapsedSec: 0,
      kanarCheckAtSec: kanarAt,
    };

    const ch = charRef.current;
    ch.mode = 'in_bus';
    ch.x = bus.x;
    ch.y = bus.y;
    ch.waypoints = [];
    activeDestMarkerRef.current = null;
    setCharModeHud('in_bus');
    setOpenBusStopModal(null);

    const targetSpec = getBusStopById(destinationStopId);
    setActiveBusRideHud({
      busId: bus.id,
      nextStopName: bus.nextStopName,
      atStopName: stop.shortName,
      ticketMode,
      targetStopName: targetSpec?.shortName ?? null,
      requestExit: false,
    });
    playLiveSfx('door');
    if (res.message) showToast(res.hasValidTicket ? 'ok' : 'err', res.message);
  };

  const handleRequestBusExit = () => {
    const ride = busRideRef.current;
    const bus = ride ? cityBusesRef.current.find((b) => b.id === ride.busId) : undefined;
    if (!ride || !bus) {
      const ch = charRef.current;
      const snapped = snapPointToNearestRoad(ch.x, ch.y);
      ch.x = snapped.walkPoint.x;
      ch.y = snapped.walkPoint.y;
      ch.mode = 'free_roam';
      ch.waypoints = [];
      keysRef.current = { up: false, down: false, left: false, right: false };
      handbrakeRef.current = false;
      busRideRef.current = null;
      setActiveBusRideHud(null);
      setCharModeHud('free_roam');
      const synced = syncPlayerLocationState(saveRef.current, {
        zone: 'zewnatrz',
        x: ch.x,
        y: ch.y,
      });
      saveRef.current = synced.nextState;
      lastSyncedLocTimeRef.current = performance.now();
      onUpdateSaveRef.current(synced.nextState);
      playLiveSfx('door');
      showToast('ok', `🚌 Wysiadłeś z autobusu na najbliższym poboczu (${getCityStreetNameForPoint(ch.x, ch.y)}).`);
      return;
    }
    if (bus.atStopId) {
      const stop = getBusStopById(bus.atStopId);
      if (stop) {
        exitBusAtStop(stop);
        return;
      }
    }
    ride.requestNextStopExit = true;
    setActiveBusRideHud((prev) => (prev ? { ...prev, requestExit: true } : prev));
    showToast('ok', `🔔 Zasygnalizowano wysiadanie na najbliższym przystanku (${bus.nextStopName}).`);
  };

  // Mode buttons: Sit at Home / Go Outside
  const handleSitAtHome = () => {
    if (isPlayerHomeless(saveRef.current)) {
      showToast(
        'err',
        '⚠️ Masz status BEZDOMNY — nie masz dostępu do domu! Wynajmij lub kup mieszkanie w Domy.pl, albo prześpij się w aucie lub hotelu.'
      );
      return;
    }
    if (
      charRef.current.mode === 'in_uber' ||
      charRef.current.mode === 'waiting_uber' ||
      charRef.current.mode === 'in_bus' ||
      charRef.current.mode === 'in_train'
    ) {
      return;
    }
    if (charRef.current.mode === 'manual_drive' || charRef.current.mode === 'auto_drive') {
      handleExitOwnCar();
    }
    const ch = charRef.current;
    if (ch.mode === 'seated') return;
    const accessibleIds = getAccessibleHomeBuildingIds(saveRef.current);
    const enteredNow = getHomeLayoutAtPoint(ch.x, ch.y);
    const isCurrentlyInside = Boolean(enteredNow && accessibleIds.has(enteredNow.buildingId));
    const targetHl = isCurrentlyInside && enteredNow ? enteredNow : getActiveHomeWorldLayout(saveRef.current);
    const path: Vec2[] = [];
    if (!isCurrentlyInside) {
      const walkBack = buildPedestrianPath(
        { x: ch.x, y: ch.y },
        { ...targetHl.doorOutsidePos },
        false
      );
      path.push(...walkBack, { x: targetHl.doorX, y: targetHl.doorY }, { ...targetHl.doorInsidePos }, { ...targetHl.hallwayPos });
    } else if (ch.x > targetHl.partitionSegments[0].x) {
      path.push(
        { x: targetHl.partitionSegments[0].x + 2, y: getHomePartitionDoorY(targetHl) },
        { ...targetHl.hallwayPos }
      );
    }
    path.push({ ...targetHl.couchApproachPos }, { ...targetHl.couchSeatPos });
    ch.mode = 'auto_to_couch';
    ch.waypoints = path;
    activeDestMarkerRef.current = null;
    setCharModeHud('auto_to_couch');
  };

  const handleGoOutside = () => {
    if (isPlayerInPrison(saveRef.current)) {
      showToast('err', 'Odbywasz karę w więzieniu (SKAZANY) — wyjście z domu jest zablokowane.');
      return;
    }
    if (charRef.current.mode === 'manual_drive' || charRef.current.mode === 'auto_drive') {
      handleExitOwnCar();
      return;
    }
    const ch = charRef.current;
    const accessibleIds = getAccessibleHomeBuildingIds(saveRef.current);
    const enteredNow = getHomeLayoutAtPoint(ch.x, ch.y);
    const isCurrentlyInside = Boolean(enteredNow && accessibleIds.has(enteredNow.buildingId));
    if (!isCurrentlyInside || !enteredNow) {
      handleSitAtHome();
      return;
    }
    const path: Vec2[] = [];
    if (ch.mode === 'seated') path.push({ ...enteredNow.couchApproachPos });
    if (ch.x > enteredNow.partitionSegments[0].x) {
      path.push({ x: enteredNow.partitionSegments[0].x + 2, y: getHomePartitionDoorY(enteredNow) });
    }
    path.push(
      { ...enteredNow.hallwayPos },
      { ...enteredNow.doorInsidePos },
      { x: enteredNow.doorX, y: enteredNow.doorY },
      { ...enteredNow.doorOutsidePos }
    );
    ch.mode = 'auto_to_outside';
    ch.waypoints = path;
    activeDestMarkerRef.current = null;
    setCharModeHud('auto_to_outside');
  };

  // Start a journey using chosen transport mode (Walk / Uber / Own Car)
  const startJourney = (target: TravelTarget, chosenMode: TransportMode) => {
    if (isPlayerInPrison(saveRef.current)) {
      showToast('err', 'W trakcie wyroku więzienia nie możesz opuszczać domu.');
      return;
    }
    if (target.id === 'home' && isPlayerHomeless(saveRef.current)) {
      showToast(
        'err',
        '⚠️ Masz status BEZDOMNY — nie masz dostępu do domu! Wynajmij lub kup mieszkanie w Domy.pl, albo prześpij się w aucie lub hotelu.'
      );
      return;
    }
    if (target.id === 'parents_home' && !getAccessibleHomeBuildingIds(saveRef.current).has(PARENTS_HOME_ID)) {
      showToast('err', '🚫 Dom Rodziców jest obecnie niedostępny.');
      return;
    }

    const ch = charRef.current;
    if (
      ch.mode === 'in_uber' ||
      ch.mode === 'waiting_uber' ||
      ch.mode === 'in_bus' ||
      ch.mode === 'in_train'
    ) {
      showToast('err', 'Poczekaj aż obecny przejazd dobiegnie końca lub wysiądź z pojazdu.');
      return;
    }
    if (ch.mode === 'car_passenger') {
      handleExitPassengerVehicle();
    }

    const enteredNow = getHomeLayoutAtPoint(ch.x, ch.y);
    const isInside = Boolean(
      enteredNow && getAccessibleHomeBuildingIds(saveRef.current).has(enteredNow.buildingId)
    );
    const startPoint: Vec2 = isInside && enteredNow ? { ...enteredNow.doorOutsidePos } : { x: ch.x, y: ch.y };
    const dist = Math.hypot(target.walkPoint.x - startPoint.x, target.walkPoint.y - startPoint.y);

    // 1) WALK MODE
    if (chosenMode === 'walk') {
      if (ch.mode === 'manual_drive' || ch.mode === 'auto_drive') {
        handleExitOwnCar();
      }
      const path = buildPedestrianPath(
        { x: ch.x, y: ch.y },
        target.walkPoint,
        isInside && enteredNow ? enteredNow : false
      );
      ch.mode = 'auto_walk';
      ch.waypoints = path;
      activeDestMarkerRef.current = { x: target.walkPoint.x, y: target.walkPoint.y, label: target.label };
      setCharModeHud('auto_walk');
      setNavOpen(false);
      showToast('ok', `Idziesz pieszo do: ${target.label} (0 zł).`);
      return;
    }

    // 2) UBER MODE
    if (chosenMode === 'uber') {
      if (ch.mode === 'manual_drive' || ch.mode === 'auto_drive') {
        handleExitOwnCar();
      }
      const fare = calculateUberFare(dist);
      const pay = payUberRide(saveRef.current, fare, uberPayMethod, target.label);
      if (pay.error) {
        showToast('err', pay.error);
        return;
      }
      onUpdateSaveRef.current(pay.nextState);

      const snappedPickup = snapPointToNearestRoad(startPoint.x, startPoint.y);
      const pickupCurb: Vec2 = { ...snappedPickup.walkPoint };
      const pickupRoadPos: Vec2 = { ...snappedPickup.curbPoint };

      // Walk player to pickup curb first if indoors or away from curb
      const walkToCurb = buildPedestrianPath(
        { x: ch.x, y: ch.y },
        pickupCurb,
        isInside && enteredNow ? enteredNow : false
      );
      ch.mode = 'waiting_uber';
      ch.waypoints = walkToCurb;

      const spawnFromLeft = pickupCurb.x < WORLD_W / 2;
      const spawnX = clamp(pickupCurb.x + (spawnFromLeft ? -280 : 280), -90, WORLD_W + 90);
      const spawnY = pickupRoadPos.y;
      const dropoffCurb: Vec2 = { ...target.curbPoint };
      uberRef.current = {
        active: true,
        phase: 'pickup',
        x: spawnX,
        y: spawnY,
        angle: spawnFromLeft ? 0 : Math.PI,
        waypoints: buildRoadDrivePath({ x: spawnX, y: spawnY }, pickupRoadPos),
        pickupCurb,
        dropoffCurb,
        finalWalkPos: { ...target.walkPoint },
        timerSec: 0,
        destLabel: target.label,
      };
      activeDestMarkerRef.current = { x: target.walkPoint.x, y: target.walkPoint.y, label: target.label };
      setCharModeHud('waiting_uber');
      setNavOpen(false);
      playLiveSfx('horn');
      showToast('ok', pay.message || `Uber już podjeżdża! Cel: ${target.label}.`);
      return;
    }

    // 3) OWN VEHICLE MODE -> Drives directly inside the 2D city scenery with GPS route & Autopilot (manual takeover anytime!)
    const car = activeOwnedCarRef.current;
    if (!car) {
      showToast('err', 'Brak własnego pojazdu w garażu.');
      return;
    }
    const alreadyInsideOwnCar =
      charRef.current.mode === 'manual_drive' ||
      charRef.current.mode === 'auto_drive' ||
      (charRef.current.mode === 'car_passenger' &&
        passengerCarContextRef.current?.kind === 'own_car');
    if (car.keyProfile?.isLocked && !alreadyInsideOwnCar) {
      showToast('err', '🔒 Pojazd jest zamknięty! Otwórz drzwi pilotem lub kluczykiem.');
      return;
    }
    const age = getExactAge(saveRef.current.birthDate, saveRef.current.currentDate).years;
    if (age < 18) {
      showToast('err', 'Jazda własnym samochodem jest dostępna od 18 roku życia.');
      return;
    }
    const isCatCTruck = Boolean(car.isTruckCatC || car.config?.isTruckCatC);
    if (isCatCTruck && !hasPlayerCatCLicense(saveRef.current)) {
      showToast(
        'err',
        'Brak uprawnień! Aby prowadzić samochód ciężarowy powyżej 3,5 t (12 t DMC), zdaj prawo jazdy kategorii C w Ośrodku Szkolenia (Praca → Transport ciężarowy → Kursy) lub w MORD.'
      );
      return;
    }
    const workshopOrder = isCarInWorkshopQueue(saveRef.current, car.id);
    if (workshopOrder && !car.hasReplacementCar) {
      showToast(
        'err',
        `Auto stoi w serwisie (${workshopOrder.facilityName}) — pozostało ${formatServiceDuration(workshopOrder.remainingMinutes)}.`
      );
      return;
    }
    if ((car.fuelPct ?? 100) <= 0.5) {
      showToast('err', 'Bak jest pusty! Zamów Ubera lub idź pieszo, albo zatankuj na Stacji Paliw.');
      return;
    }

    const destPark =
      target.id === 'home'
        ? getActiveHomeWorldLayout(saveRef.current).drivewaySpot
        : target.id === 'parents_home'
          ? PARENTS_HOME_WORLD_LAYOUT.drivewaySpot
          : target.carParkSpot;
    const currentCarPos = activeDriveRef.current
      ? { x: activeDriveRef.current.x, y: activeDriveRef.current.y, angle: activeDriveRef.current.angle }
      : getOwnCarWorldPos(saveRef.current);
    const roadWaypoints = buildRoadDrivePath(currentCarPos, destPark);

    const intoxNow = saveRef.current.intoxicationLevel || 0;
    const hasLicenseNow = Boolean(saveRef.current.hasDrivingLicense);

    activeDriveRef.current = {
      x: currentCarPos.x,
      y: currentCarPos.y,
      angle: currentCarPos.angle,
      speed: activeDriveRef.current?.speed ?? 0,
      speedKmh: activeDriveRef.current?.speedKmh ?? 0,
      gear: 'D',
      braking: false,
      reversing: false,
      steerInput: 0,
      waypoints: roadWaypoints,
      parkFinalPos: { ...destPark },
      walkExitPos: { ...target.walkPoint },
      carId: car.id,
      distAccumPx: activeDriveRef.current?.distAccumPx ?? 0,
      destLabel: target.label,
      autopilotTarget: {
        x: target.walkPoint.x,
        y: target.walkPoint.y,
        label: target.label,
        parkSpot: { ...destPark },
        walkExit: { ...target.walkPoint },
      },
    };
    ch.x = currentCarPos.x;
    ch.y = currentCarPos.y;
    ch.mode = 'auto_drive';
    ch.waypoints = [];
    setCharModeHud('auto_drive');
    activeDestMarkerRef.current = { x: target.walkPoint.x, y: target.walkPoint.y, label: target.label };
    setNavOpen(false);
    const adasAuto = getCarAdasCapabilities(car);
    emergencyPullOverRef.current = false;
    setEmergencyPullOverActive(false);
    setAdasAlertBanner(null);
    if (adasAuto.hasAutoLights) {
      headlightsModeRef.current = 'low';
      setHeadlightsMode('low');
    }
    const keepAutoCharge = saveRef.current.phoneChargeSource === 'auto' && Boolean(saveRef.current.phoneCharging);
    onUpdateSaveRef.current({
      ...saveRef.current,
      activeDrive: null,
      playerLocation: {
        zone: 'auto',
        x: Math.round(currentCarPos.x),
        y: Math.round(currentCarPos.y),
      },
      phoneChargeSource: keepAutoCharge ? 'auto' : 'brak',
      phoneCharging: keepAutoCharge,
    });
    playLiveSfx('engine');
    if (intoxNow >= 20) {
      showToast(
        'err',
        'UWAGA! Jedziesz po alkoholu przez miasto — bardzo wysokie ryzyko kontroli patrolu policji!'
      );
    } else if (!isCatCTruck && !hasLicenseNow) {
      showToast(
        'err',
        '⚠️ Brak prawa jazdy Kat. B! Jedziesz z autopilotem GPS (50 km/h) — w każdej chwili możesz przejąć kierownicę.'
      );
    } else {
      showToast(
        'ok',
        `🧭 Nawigacja GPS do: ${target.label}. Autopilot jedzie po Twojej scenerii — naciśnij gaz/skręt, aby przejąć ręcznie.`
      );
    }
  };

  const handleStartAutopilotToPoint = (target: AutopilotMapTarget) => {
    const isPoi = target.id !== 'custom';
    const snapped = snapPointToNearestRoad(target.x, target.y);
    const parkSpot = isPoi
      ? { x: target.x, y: target.y, angle: target.angle ?? snapped.carParkSpot.angle }
      : snapped.carParkSpot;
    const walkSpot = isPoi ? { x: target.x, y: target.y } : snapped.walkPoint;

    const travelTarget: TravelTarget = {
      id: target.id,
      label: target.label,
      walkPoint: walkSpot,
      curbPoint: snapped.curbPoint,
      carParkSpot: parkSpot,
    };
    setSelectedTarget(travelTarget);
    autopilotExtraInPostRef.current = false;
    setAutopilotExtraInPost(false);
    autopilotExtraParcelIdRef.current = null;

    if (activeDriveRef.current) {
      const drv = activeDriveRef.current;
      const path = buildRoadDrivePath({ x: drv.x, y: drv.y }, parkSpot);
      drv.waypoints = path;
      drv.parkFinalPos = { ...parkSpot };
      drv.walkExitPos = { ...walkSpot };
      walkGpsWaypointsRef.current = [];
      drv.autopilotTarget = {
        x: walkSpot.x,
        y: walkSpot.y,
        label: target.label,
        parkSpot: { ...parkSpot },
        walkExit: { ...walkSpot },
      };
      drv.destLabel = target.label;
      activeDestMarkerRef.current = {
        x: walkSpot.x,
        y: walkSpot.y,
        label: target.label,
      };
      (document.activeElement as HTMLElement | null)?.blur?.();
      charRef.current.mode = 'auto_drive';
      setCharModeHud('auto_drive');
      setWorldMapModalOpen(false);
      setOpenInPostModal(false);
      playLiveSfx('engine');
      showToast(
        'ok',
        `🤖 Autopilot GPS jedzie pod adres: ${target.label}. Naciśnij gaz lub skręt, aby przejąć kierownicę.`
      );
      return;
    }

    setWorldMapModalOpen(false);
    setOpenInPostModal(false);
    startJourney(travelTarget, 'car');
  };

  // Finish or abort active dual-view highway drive
  const handleFinishHighwayTrip = (finalSession: ActiveDrivingSession) => {
    const ch = charRef.current;
    ch.x = finalSession.walkPoint.x;
    ch.y = finalSession.walkPoint.y;
    ch.mode = 'free_roam';
    ch.waypoints = [];
    keysRef.current = { up: false, down: false, left: false, right: false };
    handbrakeRef.current = false;
    activeDriveRef.current = null;
    activeDestMarkerRef.current = null;
    setCharModeHud('free_roam');

    if (finalSession.isChopShopEscape) {
      const hState = getHideoutState(saveRef.current);
      const hCap = getHideoutTotalCapacity(saveRef.current);
      if (
        finalSession.stolenEscapeCar &&
        hState.ownedHideoutIds.length > 0 &&
        hState.storedCars.length < hCap.carSlots
      ) {
        const nextPendingSave: SaveGame = {
          ...saveRef.current,
          activeDrive: null,
        };
        saveRef.current = nextPendingSave;
        lastSyncedLocTimeRef.current = performance.now();
        onUpdateSaveRef.current(nextPendingSave);
        setPendingChopShopSession(finalSession);
        playLiveSfx('door');
        return;
      }
      const res = completeChopShopEscapeDrive(saveRef.current, finalSession, 'sell_fence');
      saveRef.current = res.nextState;
      lastSyncedLocTimeRef.current = performance.now();
      onUpdateSaveRef.current(res.nextState);
      playLiveSfx('cash');
      showToast('ok', res.message);
      return;
    }

    const wasChargingInCar = saveRef.current.phoneChargeSource === 'auto' && Boolean(saveRef.current.phoneCharging);
    const nextState: SaveGame = {
      ...saveRef.current,
      activeDrive: null,
      phoneCharging: false,
      phoneChargeSource: 'brak',
      playerLocation: {
        zone: 'zewnatrz',
        x: Math.round(finalSession.walkPoint.x),
        y: Math.round(finalSession.walkPoint.y),
      },
      parkedVehiclePos: {
        ...finalSession.carParkSpot,
        locationId: finalSession.destinationId,
      },
    };
    saveRef.current = nextState;
    lastSyncedLocTimeRef.current = performance.now();
    onUpdateSaveRef.current(nextState);
    playLiveSfx('door');
    showToast(
      'ok',
      `Dotarłeś na miejsce: ${finalSession.destinationLabel} (przejechano ${finalSession.drivenKm.toFixed(1)} km)${
        wasChargingInCar ? ' · Odłączono ładowanie w aucie.' : '.'
      }`
    );
  };

  const handleChopShopPursuitCaught = (finalSession: ActiveDrivingSession, measuredSpeedKmh: number) => {
    const ch = charRef.current;
    ch.x = 520;
    ch.y = 382;
    ch.mode = 'free_roam';
    ch.waypoints = [];
    keysRef.current = { up: false, down: false, left: false, right: false };
    handbrakeRef.current = false;
    activeDriveRef.current = null;
    activeDestMarkerRef.current = null;
    setCharModeHud('free_roam');

    const res = resolveChopShopPursuitArrest(saveRef.current, finalSession, measuredSpeedKmh);
    saveRef.current = res.nextState;
    lastSyncedLocTimeRef.current = performance.now();
    onUpdateSaveRef.current(res.nextState);
    playLiveSfx('alarm');
    showToast('err', res.message);
  };

  const handleParkAndExitHighway = (finalSession: ActiveDrivingSession) => {
    const ch = charRef.current;
    const parkSpot = getOwnCarWorldPos(saveRef.current);
    const exitPt = findSafeExitSpotNearCar(parkSpot.x, parkSpot.y, parkSpot.angle);
    ch.x = exitPt.x;
    ch.y = exitPt.y;
    ch.mode = 'free_roam';
    ch.waypoints = [];
    keysRef.current = { up: false, down: false, left: false, right: false };
    handbrakeRef.current = false;
    activeDriveRef.current = null;
    activeDestMarkerRef.current = null;
    setCharModeHud('free_roam');

    const wasChargingInCar = saveRef.current.phoneChargeSource === 'auto' && Boolean(saveRef.current.phoneCharging);
    const nextState: SaveGame = {
      ...saveRef.current,
      activeDrive: null,
      phoneCharging: false,
      phoneChargeSource: 'brak',
      playerLocation: {
        zone: 'zewnatrz',
        x: Math.round(ch.x),
        y: Math.round(ch.y),
      },
    };
    saveRef.current = nextState;
    lastSyncedLocTimeRef.current = performance.now();
    onUpdateSaveRef.current(nextState);
    playLiveSfx('door');
    showToast(
      'ok',
      finalSession.isChopShopEscape
        ? `Porzuciłeś skradziony pojazd po ${finalSession.drivenKm.toFixed(1)} km przed dotarciem do Dziupli (0 zł).`
        : `Zatrzymano podróż po ${finalSession.drivenKm.toFixed(1)} km. Auto zaparkowane bezpiecznie${
            wasChargingInCar ? ' (ładowanie w aucie odłączone).' : '.'
          }`
    );
  };

  const handleRedirectHighwayToGasStation = () => {
    const curDrive = saveRef.current.activeDrive;
    const gasIds = new Set([
      'gas_station',
      'gas_station_south',
      'gas_station_village',
      'gas_station_east_city',
      'highway_mop',
      'highway_mop_east',
    ]);
    const chPos = charRef.current;
    const resolvedGasLocs = getResolvedLiveLocations(saveRef.current);
    const gasLoc =
      resolvedGasLocs.filter((l) => gasIds.has(l.id)).sort(
        (a, b) =>
          Math.hypot(a.carParkSpot.x - chPos.x, a.carParkSpot.y - chPos.y) -
          Math.hypot(b.carParkSpot.x - chPos.x, b.carParkSpot.y - chPos.y)
      )[0] ?? resolvedGasLocs.find((l) => l.id === 'gas_station');
    if (!curDrive || !gasLoc) return;
    onUpdateSaveRef.current({
      ...saveRef.current,
      activeDrive: {
        ...curDrive,
        destinationId: gasLoc.id,
        destinationLabel: gasLoc.name,
        walkPoint: { ...gasLoc.walkPoint },
        curbPoint: { ...gasLoc.curbPoint },
        carParkSpot: { ...gasLoc.carParkSpot },
        progressPct: Math.max(curDrive.progressPct, 74),
      },
    });
    showToast('ok', `Wyznaczono zjazd na najbliższą stację: ${gasLoc.shortName}!`);
  };

  const handleHighwayPoliceStop = (message: string) => {
    playLiveSfx('alarm');
    showToast('err', message);
    if (!saveRef.current.activeDrive) {
      const ch = charRef.current;
      ch.x = clamp(ch.x, 16, WORLD_W - 48);
      ch.y = NORTH_SIDEWALK_Y;
      ch.mode = 'free_roam';
      ch.waypoints = [];
      activeDestMarkerRef.current = null;
      setCharModeHud('free_roam');
    }
  };

  // Click on canvas: in Prison -> open inmate card / sleep in bunk / tap-walk; in City -> interact with nearby interiors, traffic cars, or bus stops
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (mode !== 'fullscreen' || anyModalOpenRef.current) return;
    const sNow = saveRef.current;
    const inPrisonNow = isPlayerInPrison(sNow);
    const legalNow = getLegalState(sNow);
    if (inPrisonNow && !legalNow.prisonSentence) return; // Areszt Śledczy stays locked

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const cam = cameraRef.current;

    if (inPrisonNow && legalNow.prisonSentence) {
      const worldX = clamp((sx - rect.width / 2) / cam.scale + cam.x, 48, PRISON_WORLD_W - 48);
      const worldY = clamp((sy - rect.height / 2) / cam.scale + cam.y, 48, PRISON_WORLD_H - 48);

      // 1. Click directly on one of the 4 inmates -> open Inmate Interaction Card
      for (const spec of PRISON_INMATES_CATALOG) {
        if (Math.hypot(worldX - spec.pos.x, worldY - spec.pos.y) < 38) {
          setSelectedInmateId(spec.id);
          return;
        }
      }

      // 2. Click on player's assigned cell bunk bed
      const assignedCell = getPrisonCellAssignment(getPrisonState(sNow)).cell;
      const bedPos = assignedCell.bedInteractPos;
      if (Math.hypot(worldX - bedPos.x, worldY - bedPos.y) < 58) {
        const ch = charRef.current;
        if (Math.hypot(ch.x - bedPos.x, ch.y - bedPos.y) < 92) {
          const res = sleepInPrisonCell(sNow, 8);
          onUpdateSave(res.nextState);
          playLiveSfx('success');
          showToast('ok', res.message);
        } else {
          ch.mode = 'auto_walk';
          ch.waypoints = [{ x: assignedCell.playerSpawnPos.x, y: assignedCell.playerSpawnPos.y }];
          showToast('ok', `Idziesz do swojej pryczy w ${assignedCell.label}...`);
        }
        return;
      }

      // 3. Tap-to-walk on walkable prison floor
      if (!isPrisonPositionBlocked(worldX, worldY, 12)) {
        const ch = charRef.current;
        ch.mode = 'auto_walk';
        ch.waypoints = [{ x: worldX, y: worldY }];
      }
      return;
    }

    const worldX = clamp((sx - rect.width / 2) / cam.scale + cam.x, 16, WORLD_W - 48);
    const worldY = clamp((sy - rect.height / 2) / cam.scale + cam.y, 48, WORLD_H - 48);

    const ch = charRef.current;
    const accessibleHomeIds = getAccessibleHomeBuildingIds(saveRef.current);
    const enteredHomeNow = getHomeLayoutAtPoint(ch.x, ch.y);
    const isPlayerIndoors = Boolean(enteredHomeNow && accessibleHomeIds.has(enteredHomeNow.buildingId));

    // Indoor furniture & floor direct clicks for ANY entered residential building or Dom Rodziców
    if (isPlayerIndoors && enteredHomeNow) {
      const f = enteredHomeNow.fridgeRect;
      if (worldX >= f.x - 10 && worldX <= f.x + f.w + 10 && worldY >= f.y - 10 && worldY <= f.y + f.h + 10) {
        if (Math.hypot(ch.x - enteredHomeNow.fridgeHotspotPos.x, ch.y - enteredHomeNow.fridgeHotspotPos.y) < 105) {
          setOpenFridgeModal(true);
        } else {
          ch.mode = 'auto_walk';
          ch.waypoints = [{ ...enteredHomeNow.fridgeHotspotPos }];
          showToast('ok', 'Podchodzisz do lodówki w kuchni...');
        }
        return;
      }
      const b = enteredHomeNow.bedRect;
      if (worldX >= b.x - 10 && worldX <= b.x + b.w + 10 && worldY >= b.y - 10 && worldY <= b.y + b.h + 10) {
        if (Math.hypot(ch.x - enteredHomeNow.bedHotspotPos.x, ch.y - enteredHomeNow.bedHotspotPos.y) < 105) {
          setOpenBedSleepModal(true);
        } else {
          ch.mode = 'auto_walk';
          ch.waypoints = [{ ...enteredHomeNow.bedHotspotPos }];
          showToast('ok', 'Idziesz do sypialni przy łóżku...');
        }
        return;
      }
      const tRect = enteredHomeNow.coffeeTableRect;
      if (
        worldX >= tRect.x - 10 &&
        worldX <= tRect.x + tRect.w + 10 &&
        worldY >= tRect.y - 10 &&
        worldY <= tRect.y + tRect.h + 10
      ) {
        if (Math.hypot(ch.x - enteredHomeNow.tableHotspotPos.x, ch.y - enteredHomeNow.tableHotspotPos.y) < 105) {
          setOpenHomeTableModal(true);
        } else {
          ch.mode = 'auto_walk';
          ch.waypoints = [{ ...enteredHomeNow.tableHotspotPos }];
          showToast('ok', 'Podchodzisz do stołu w salonie...');
        }
        return;
      }
      const wRect = enteredHomeNow.wcRect;
      if (
        worldX >= wRect.x - 10 &&
        worldX <= wRect.x + wRect.w + 10 &&
        worldY >= wRect.y - 10 &&
        worldY <= wRect.y + wRect.h + 10
      ) {
        if (Math.hypot(ch.x - enteredHomeNow.wcHotspotPos.x, ch.y - enteredHomeNow.wcHotspotPos.y) < 105) {
          setOpenWcToiletModal({ locationLabel: enteredHomeNow.shortName });
        } else {
          ch.mode = 'auto_walk';
          ch.waypoints = [{ ...enteredHomeNow.wcHotspotPos }];
          showToast('ok', 'Podchodzisz do łazienki / toalety WC...');
        }
        return;
      }
      const hb = enteredHomeNow.bounds;
      if (
        worldX >= hb.x + 12 &&
        worldX <= hb.x + hb.w - 12 &&
        worldY >= hb.y + 12 &&
        worldY <= hb.y + hb.h - 12 &&
        !isPositionBlocked(worldX, worldY, 10, parkedCarsRef.current, false, accessibleHomeIds)
      ) {
        ch.mode = 'auto_walk';
        ch.waypoints = [{ x: worldX, y: worldY }];
        return;
      }
      // Clicked just outside the doorway while indoors -> walk smoothly out onto the sidewalk
      if (Math.hypot(worldX - enteredHomeNow.doorX, worldY - enteredHomeNow.doorY) < 140) {
        handleGoOutside();
        return;
      }
    }

    // Outside near ANY accessible residential building / Dom Rodziców -> clicking inside walks straight through its doorway!
    const curEnteredBld = activeInteriorBuildingRef.current;
    if (
      !isPlayerIndoors &&
      !curEnteredBld &&
      ch.mode !== 'in_uber' &&
      ch.mode !== 'in_bus' &&
      ch.mode !== 'auto_drive' &&
      ch.mode !== 'manual_drive'
    ) {
      const clickedHome = getHomeLayoutAtPoint(worldX, worldY);
      if (clickedHome && Math.hypot(ch.x - clickedHome.doorX, ch.y - clickedHome.doorY) < 185) {
        if (accessibleHomeIds.has(clickedHome.buildingId) && !isPlayerHomeless(saveRef.current)) {
          ch.mode = 'auto_walk';
          ch.waypoints = [
            { x: clickedHome.doorX, y: clickedHome.doorY },
            { ...clickedHome.doorInsidePos },
            { ...clickedHome.hallwayPos },
          ];
          playLiveSfx('door');
          return;
        } else if (!clickedHome.isParentsHome && clickedHome.propertyId) {
          const matchingBld = CITY_RESIDENTIAL_BUILDINGS.find((rb) => rb.id === clickedHome.buildingId) ?? null;
          setSelectedResBuildingForModal(matchingBld);
          setOpenRealEstateInitialSection('properties');
          setOpenRealEstateModal(true);
          return;
        }
      }
    }

    // Inside an enterable city building: tap floor to walk, tap clerk/counter to open service, tap WC to use restroom, tap outside to exit
    if (curEnteredBld) {
      const clickedBld = getEnterableBuildingAtPoint(worldX, worldY);
      if (clickedBld && clickedBld.id === curEnteredBld.id) {
        if (
          curEnteredBld.hasWc &&
          curEnteredBld.wcRect &&
          worldX >= curEnteredBld.wcRect.x - 8 &&
          worldX <= curEnteredBld.wcRect.x + curEnteredBld.wcRect.w + 8 &&
          worldY >= curEnteredBld.wcRect.y - 8 &&
          worldY <= curEnteredBld.wcRect.y + curEnteredBld.wcRect.h + 8
        ) {
          const wcStandPos = curEnteredBld.wcPos ?? {
            x: curEnteredBld.wcRect.x + curEnteredBld.wcRect.w / 2,
            y: curEnteredBld.wcRect.y + curEnteredBld.wcRect.h + 10,
          };
          if (Math.hypot(ch.x - wcStandPos.x, ch.y - wcStandPos.y) < 95) {
            setOpenWcToiletModal({ locationLabel: curEnteredBld.name });
          } else {
            ch.mode = 'auto_walk';
            ch.waypoints = [{ ...wcStandPos }];
            showToast('ok', `Idziesz do toalety WC w: ${curEnteredBld.name}...`);
          }
          return;
        }
        if (Math.hypot(worldX - curEnteredBld.clerkPos.x, worldY - curEnteredBld.clerkPos.y) < 42) {
          openInteriorBuildingService(curEnteredBld);
        } else if (!isPositionBlocked(worldX, worldY, 10, parkedCarsRef.current, false, accessibleHomeIds)) {
          ch.mode = 'auto_walk';
          ch.waypoints = [{ x: worldX, y: worldY }];
        }
        return;
      }
      // Clicked outside while inside a building -> walk out through its doorway first
      if (Math.hypot(worldX - curEnteredBld.doorX, worldY - curEnteredBld.doorY) < 120) {
        stepOutOfBuilding(curEnteredBld);
        return;
      }
    }

    // Outside near an enterable building: clicking directly inside its room walks smoothly through the doorway!
    if (
      ch.mode === 'in_uber' ||
      ch.mode === 'in_bus' ||
      ch.mode === 'in_train' ||
      ch.mode === 'car_passenger'
    ) {
      return;
    }
    const clickedEnterable = getEnterableBuildingAtPoint(worldX, worldY);
    if (
      clickedEnterable &&
      !curEnteredBld &&
      !isPlayerIndoors &&
      ch.mode !== 'auto_drive' &&
      ch.mode !== 'manual_drive' &&
      Math.hypot(ch.x - clickedEnterable.doorX, ch.y - clickedEnterable.doorY) < 165
    ) {
      stepIntoBuilding(clickedEnterable);
      return;
    }

    // Check if player clicked on a passing or stopped traffic car on the road (to stop & rob it)
    if (
      !curEnteredBld &&
      !isPlayerIndoors &&
      ch.mode !== 'auto_drive' &&
      ch.mode !== 'manual_drive'
    ) {
      for (const tCar of trafficCarsRef.current) {
        if (!tCar.abandonedForPlayer && !isCarjackableTrafficCar(tCar)) continue;
        if (Math.hypot(worldX - tCar.x, worldY - tCar.y) < 48) {
          ensureTrafficCarVehicleIdentity(tCar);
          if (tCar.abandonedForPlayer) {
            if (Math.hypot(ch.x - tCar.x, ch.y - tCar.y) < 135) {
              handleEnterHijackedCar(tCar);
            } else {
              const doorSpot = getDriverDoorSpotForTrafficCar(tCar);
              ch.mode = 'auto_walk';
              ch.waypoints = [doorSpot];
              showToast('ok', `Podchodzisz do przejętego ${tCar.brand} ${tCar.modelName}...`);
            }
            return;
          }
          if (tCar.standingKind === 'idling_unattended' && !tCar.abandonedForPlayer) {
            if (Math.hypot(ch.x - tCar.x, ch.y - tCar.y) < 115) {
              handleStealIdlingShopCar(tCar);
            } else {
              const doorSpot = getDriverDoorSpotForTrafficCar(tCar);
              ch.mode = 'auto_walk';
              ch.waypoints = [doorSpot];
              showToast('ok', `🔑 Podchodzisz do odpalonego ${tCar.brand} ${tCar.modelName} pod sklepem...`);
            }
            return;
          }
          if (Math.hypot(ch.x - tCar.x, ch.y - tCar.y) < 260) {
            tCar.stoppedByPlayerUntilMs = performance.now() + 10500;
            tCar.braking = true;
            tCar.speed = Math.min(tCar.speed, 35);
            const doorSpot = getDriverDoorSpotForTrafficCar(tCar);
            ch.mode = 'auto_walk';
            ch.waypoints = [doorSpot];
            if (!tCar.isShopStanding) {
              playLiveSfx('horn');
            }
            showToast(
              'ok',
              tCar.isShopStanding
                ? `👤 Podchodzisz do stojącego auta (${tCar.brand} ${tCar.modelName})...`
                : `✋ Zatrzymałeś ${tCar.brand} ${tCar.modelName} [${tCar.plateNumber}] — podchodzisz do drzwi kierowcy.`
            );
            return;
          }
        }
      }
    }

    // Check if user clicked on a nearby MZK Bus Stop shelter (only opens bus stop modal when standing close)
    for (const bStop of CITY_BUS_STOPS) {
      if (
        Math.hypot(worldX - bStop.shelterPos.x, worldY - bStop.shelterPos.y) < 58 &&
        Math.hypot(ch.x - bStop.walkPoint.x, ch.y - bStop.walkPoint.y) < 130
      ) {
        setOpenBusStopModal(bStop);
        return;
      }
    }
  };

  const getInterceptReasonHeadline = (
    reason: ActivePoliceStopContext['reason'],
    speedKmh: number,
    speedLimitKmh: number,
    lightingContext?: 'day' | 'night' | 'tunnel'
  ): string => {
    switch (reason) {
      case 'speeding':
        return `Przekroczenie prędkości (${speedKmh} / ${speedLimitKmh} km/h)`;
      case 'no_lights':
        return lightingContext === 'tunnel'
          ? 'Brak świateł mijania w tunelu'
          : lightingContext === 'night'
            ? 'Jazda bez świateł w nocy'
            : 'Brak wymaganych świateł';
      case 'dui':
        return 'Podejrzenie jazdy pod wpływem alkoholu';
      case 'drug_dui':
        return 'Podejrzenie jazdy pod wpływem narkotyków';
      case 'stolen':
        return 'Pojazd poszukiwany / bez rejestracji!';
      case 'no_ac':
        return 'Kontrola polisy / homologacji pojazdu';
      case 'no_license':
      default:
        return 'Rutynowa kontrola drogowa';
    }
  };

  const syncInterceptHudNow = (intercept: LivePoliceInterceptState | null, speedKmh = 0) => {
    if (!intercept) {
      setPoliceInterceptHud(null);
      return;
    }
    setPoliceInterceptHud({
      phase: intercept.phase,
      positionMode: intercept.positionMode,
      reasonHeadline: intercept.reasonHeadline,
      decisionSecondsLeft: intercept.decisionSecondsLeft,
      decisionTotalSeconds: intercept.decisionTotalSeconds,
      chaseDistanceM: intercept.chaseDistanceM,
      escapeProgressPct: intercept.escapeProgressPct,
      pinDangerPct: Math.round(clamp((intercept.pinTimerSec / 1.35) * 100, 0, 100)),
      speedKmh,
      carLabel: intercept.stopCtx.carLabel,
      locationLabel: intercept.stopCtx.locationLabel,
    });
  };

  const startLivePoliceInterceptRef = useRef<
    (
      curDrv: ActiveCarDriveState,
      reason: ActivePoliceStopContext['reason'],
      extra: {
        speedKmh?: number;
        speedLimitKmh?: number;
        inBuiltUpArea?: boolean;
        lightingContext?: 'day' | 'night' | 'tunnel';
        locationLabel?: string;
      } | undefined,
      source: 'patrol' | 'radar'
    ) => void
  >(() => {});

  startLivePoliceInterceptRef.current = (curDrv, reason, extra, source) => {
    if (activePoliceStopRef.current || policeInterceptRef.current) return;
    const ownedCarNow = activeOwnedCarRef.current;
    const roadZoneNow = getRoadZoneInfoAtPoint(curDrv.x, curDrv.y);
    const dayPhase = getDayNightLighting(saveRef.current.currentTimeMinutes).phase;
    const speedKmh = Math.round(extra?.speedKmh ?? Math.max(35, curDrv.speedKmh));
    const speedLimitKmh = Math.round(extra?.speedLimitKmh ?? roadZoneNow.speedLimitKmh);
    const inBuiltUpArea = extra?.inBuiltUpArea ?? roadZoneNow.inBuiltUpArea;
    const locationLabel = extra?.locationLabel ?? roadZoneNow.roadName;

    const stopCtx: ActivePoliceStopContext = {
      carId: curDrv.carId,
      carLabel: ownedCarNow
        ? `${ownedCarNow.config.brand} ${ownedCarNow.config.modelName}`
        : 'Samochód osobowy',
      carColor: ownedCarNow?.config.paintHex || '#38bdf8',
      carHp: ownedCarNow?.config.hp ?? 180,
      reason,
      speedKmh,
      speedLimitKmh,
      inBuiltUpArea,
      lightingContext: extra?.lightingContext,
      locationLabel,
      isNight: dayPhase === 'night' || dayPhase === 'dusk',
      isHighway:
        roadZoneNow.zoneId === 'highway_a2' ||
        roadZoneNow.zoneId === 'expressway_s8' ||
        roadZoneNow.zoneId === 'expressway_s7',
      carX: curDrv.x,
      carY: curDrv.y,
      carAngle: curDrv.angle,
      erraticDriving: Boolean(
        performance.now() - recentErraticDrivingRef.current.lastCrashAtMs < 45000 ||
          recentErraticDrivingRef.current.offRoadSec >= 1.8 ||
          recentErraticDrivingRef.current.swerveScore >= 4.2
      ),
    };

    const patrol = policePatrolRef.current;
    const fwdX = Math.cos(curDrv.angle);
    const fwdY = Math.sin(curDrv.angle);
    let positionMode: 'behind' | 'ahead';
    if (source === 'patrol' && patrol.active) {
      const proj = (patrol.x - curDrv.x) * fwdX + (patrol.y - curDrv.y) * fwdY;
      positionMode = proj > 24 ? 'ahead' : proj < -24 ? 'behind' : Math.random() < 0.5 ? 'ahead' : 'behind';
    } else {
      positionMode = Math.random() < 0.45 ? 'ahead' : 'behind';
    }

    const offsetPx = positionMode === 'behind' ? -104 : 114;
    const desiredX = clamp(curDrv.x + fwdX * offsetPx, 36, WORLD_W - 44);
    const desiredY = clamp(curDrv.y + fwdY * offsetPx, 52, WORLD_H - 44);

    if (source === 'radar' || !patrol.active || Math.hypot(patrol.x - curDrv.x, patrol.y - curDrv.y) > 220) {
      patrol.x = !isVehiclePositionBlocked(desiredX, desiredY, 18) ? desiredX : curDrv.x - fwdX * 72;
      patrol.y = !isVehiclePositionBlocked(desiredX, desiredY, 18) ? desiredY : curDrv.y - fwdY * 72;
    }
    patrol.active = true;
    patrol.sirenActive = true;
    patrol.interceptStatusText = '🚨 POLICJA · STOP!';
    patrol.customAngle = curDrv.angle;
    patrol.speed = Math.max(110, Math.abs(curDrv.speed));

    // Switch autopilot to manual control so player can react immediately (pull over or flee)
    if (charRef.current.mode === 'auto_drive') {
      charRef.current.mode = 'manual_drive';
      setCharModeHud('manual_drive');
    }
    curDrv.autopilotTarget = null;
    curDrv.waypoints = [];

    const decisionTotalSeconds = 6.5;
    const interceptState: LivePoliceInterceptState = {
      phase: 'slow_mo_decision',
      positionMode,
      reasonHeadline: getInterceptReasonHeadline(reason, speedKmh, speedLimitKmh, extra?.lightingContext),
      decisionSecondsLeft: decisionTotalSeconds,
      decisionTotalSeconds,
      pullOverElapsedSec: 0,
      chaseElapsedSec: 0,
      chaseDistanceM: Math.max(6, Math.round(Math.hypot(patrol.x - curDrv.x, patrol.y - curDrv.y) * 0.45)),
      escapeProgressPct: 0,
      escapeHoldSec: 0,
      pinTimerSec: 0,
      stopCtx,
    };

    policeInterceptRef.current = interceptState;
    lastInterceptHudSyncMsRef.current = performance.now();
    syncInterceptHudNow(interceptState, curDrv.speedKmh);
    playLiveSfx('alarm');
  };

  const handleInterceptPullOverRef = useRef<() => void>(() => {});
  handleInterceptPullOverRef.current = () => {
    const intercept = policeInterceptRef.current;
    if (!intercept || intercept.phase !== 'slow_mo_decision') return;
    intercept.phase = 'pulling_over';
    intercept.pullOverElapsedSec = 0;
    policePatrolRef.current.sirenActive = true;
    policePatrolRef.current.interceptStatusText = '🚨 ZATRZYMANIE';
    syncInterceptHudNow(intercept, activeDriveRef.current?.speedKmh ?? 0);
    playLiveSfx('brake_soft');
  };

  const handleInterceptEscapeRef = useRef<() => void>(() => {});
  handleInterceptEscapeRef.current = () => {
    const intercept = policeInterceptRef.current;
    const curDrv = activeDriveRef.current;
    if (!intercept || intercept.phase !== 'slow_mo_decision' || !curDrv) return;
    intercept.phase = 'chasing';
    intercept.chaseElapsedSec = 0;
    intercept.escapeHoldSec = 0;
    intercept.pinTimerSec = 0;
    const distPx = Math.hypot(policePatrolRef.current.x - curDrv.x, policePatrolRef.current.y - curDrv.y);
    intercept.chaseDistanceM = Math.max(6, Math.round(distPx * 0.45));
    intercept.escapeProgressPct = 0;
    policePatrolRef.current.active = true;
    policePatrolRef.current.sirenActive = true;
    policePatrolRef.current.interceptStatusText = '🚨 POŚCIG!';
    if (charRef.current.mode === 'auto_drive') {
      charRef.current.mode = 'manual_drive';
      setCharModeHud('manual_drive');
    }
    if (curDrv.gear === 'P') {
      curDrv.gear = 'D';
    }
    if (gearboxRef.current === 'P' || gearboxRef.current === 'N') {
      gearboxRef.current = 'D';
      setGearbox('D');
    }
    syncInterceptHudNow(intercept, curDrv.speedKmh);
    playLiveSfx('alarm');
    showToast('err', '🚨 UCIECZKA! Wciśnij gaz i zgub radiowóz na trasie!');
  };

  const lastManualSteerMsRef = useRef<number>(0);
  const exitActiveVehicleRef = useRef<() => void>(() => {});
  exitActiveVehicleRef.current = () => {
    const interceptNow = policeInterceptRef.current;
    if (interceptNow?.phase === 'slow_mo_decision') {
      showToast('err', 'Najpierw wybierz decyzję: Zatrzymuję się [Z] lub Uciekam [U]!');
      return;
    }
    if (interceptNow?.phase === 'chasing') {
      const drvNow = activeDriveRef.current;
      const distToPatrol = drvNow
        ? Math.hypot(policePatrolRef.current.x - drvNow.x, policePatrolRef.current.y - drvNow.y)
        : 0;
      if (drvNow && distToPatrol < 240) {
        const caughtCtx: ActivePoliceStopContext = {
          ...interceptNow.stopCtx,
          carX: drvNow.x,
          carY: drvNow.y,
          carAngle: drvNow.angle,
          initialEscapeFailed: true,
        };
        policeInterceptRef.current = null;
        setPoliceInterceptHud(null);
        drvNow.speed = 0;
        setActivePoliceStop(caughtCtx);
        return;
      }
    }
    const modeNow = charRef.current.mode;
    if (modeNow === 'manual_drive' || modeNow === 'auto_drive') {
      handleExitOwnCar();
    } else if (modeNow === 'car_passenger') {
      handleExitPassengerVehicle();
    } else if (modeNow === 'in_bus') {
      handleRequestBusExit();
    } else if (modeNow === 'in_train') {
      handleRequestTrainExit();
    }
  };

  // Keyboard arrow & WASD listeners (supports both physical e.code and e.key)
  useEffect(() => {
    const mapKey = (e: KeyboardEvent): DirKey | null => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') return 'up';
      if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') return 'down';
      if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') return 'left';
      if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') return 'right';
      return null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (modeRef.current !== 'fullscreen' || anyModalOpenRef.current) return;
      const targetEl = e.target as HTMLElement | null;
      const tag = targetEl?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || targetEl?.isContentEditable) return;

      if (policeInterceptRef.current?.phase === 'slow_mo_decision') {
        if (e.code === 'KeyZ' || e.key === 'z' || e.key === 'Z') {
          e.preventDefault();
          handleInterceptPullOverRef.current();
          return;
        }
        if (e.code === 'KeyU' || e.key === 'u' || e.key === 'U') {
          e.preventDefault();
          handleInterceptEscapeRef.current();
          return;
        }
      }

      if (e.code === 'KeyI' || e.key === 'i' || e.key === 'I' || e.code === 'KeyB' || e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        setOpenInventoryModal((prev) => !prev);
        return;
      }

      if ((e.code === 'Space' || e.key === ' ') && (charRef.current.mode === 'manual_drive' || charRef.current.mode === 'auto_drive')) {
        e.preventDefault();
        handbrakeRef.current = true;
        return;
      }
      if (
        (e.code === 'KeyE' || e.key === 'e' || e.key === 'E') &&
        (charRef.current.mode === 'manual_drive' ||
          charRef.current.mode === 'auto_drive' ||
          charRef.current.mode === 'car_passenger' ||
          charRef.current.mode === 'in_bus' ||
          charRef.current.mode === 'in_train')
      ) {
        e.preventDefault();
        exitActiveVehicleRef.current();
        return;
      }
      if ((e.code === 'KeyL' || e.key === 'l' || e.key === 'L') && (charRef.current.mode === 'manual_drive' || charRef.current.mode === 'auto_drive')) {
        e.preventDefault();
        const hasAuto = activeOwnedCarRef.current
          ? getCarAdasCapabilities(activeOwnedCarRef.current).hasAutoLights
          : false;
        const order: Array<'off' | 'drl' | 'low'> = hasAuto ? ['drl', 'low'] : ['off', 'drl', 'low'];
        const curIdx = order.indexOf(headlightsModeRef.current);
        const nextMode = order[(curIdx === -1 ? 0 : curIdx + 1) % order.length];
        headlightsModeRef.current = nextMode;
        setHeadlightsMode(nextMode);
        showToast(
          'ok',
          nextMode === 'low'
            ? '💡 Światła mijania włączone.'
            : nextMode === 'drl'
              ? '🔆 Światła dzienne (DRL) włączone.'
              : '🌑 Światła wyłączone!'
        );
        return;
      }
      if ((e.code === 'KeyC' || e.key === 'c' || e.key === 'C') && !mordLukSessionRef.current && (charRef.current.mode === 'manual_drive' || charRef.current.mode === 'auto_drive')) {
        e.preventDefault();
        handleToggleSceneryCameraRef.current();
        return;
      }
      if ((e.code === 'KeyO' || e.key === 'o' || e.key === 'O') && (charRef.current.mode === 'manual_drive' || charRef.current.mode === 'auto_drive')) {
        if (!activeOwnedCarRef.current?.motoSpec) {
          e.preventDefault();
          setWindowsOpen((prev) => {
            const next = !prev;
            windowsOpenRef.current = next;
            showToast(
              'ok',
              next
                ? '🪟 Szyby opuszczone — słyszysz pełne brzmienie wydechu i otoczenia.'
                : '🪟 Szyby zamknięte — wyciszona kabina pojazdu.'
            );
            return next;
          });
          return;
        }
      }

      const dir = mapKey(e);
      if (dir) {
        e.preventDefault();
        keysRef.current[dir] = true;
        if (charRef.current.mode === 'manual_drive' || charRef.current.mode === 'auto_drive') {
          carEngineAudio.unlockFromGesture();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        handbrakeRef.current = false;
      }
      const dir = mapKey(e);
      if (dir) keysRef.current[dir] = false;
    };

    const onBlur = () => {
      keysRef.current = { up: false, down: false, left: false, right: false };
      handbrakeRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Sync in-scenery Car Radio & Engine Audio cleanup (stops cleanly on exit or unmount)
  const isDrivingModeAudio = charModeHud === 'manual_drive' || charModeHud === 'auto_drive';
  useEffect(() => {
    if (isDrivingModeAudio && mode === 'fullscreen' && radioStation !== 'off' && !radioMuted) {
      carRadioAudio.setState({
        station: radioStation,
        trackIdx: 0,
        volumePct: radioVolumePct,
        playing: true,
      });
    } else {
      carRadioAudio.stopAll();
    }
    if (!isDrivingModeAudio || mode !== 'fullscreen') {
      carEngineAudio.stop();
    }
    return () => {
      carRadioAudio.stopAll();
    };
  }, [isDrivingModeAudio, mode, radioStation, radioMuted, radioVolumePct]);

  useEffect(() => {
    return () => {
      carEngineAudio.stop();
    };
  }, []);

  // Main 60 FPS Canvas Simulation & Render Loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudSyncAccum = 0;

    // Seed 3 initial traffic cars along the 2400px avenue
    const seeded: LiveTrafficCar[] = [];
    for (const [lane, startX] of [
      [1, 220],
      [0, 1180],
      [1, 1750],
    ] as const) {
      const c = spawnTrafficCar(lane, seeded);
      if (c) {
        c.x = startX;
        seeded.push(c);
      }
    }
    trafficCarsRef.current = seeded;

    const updateSimulation = (
      dt: number,
      manualDt: number,
      nowMs: number,
      simNowSec: number,
      hudSyncDt: number
    ) => {
      const ch = charRef.current;
      const sNow = saveRef.current;
      const inPrisonNow = isPlayerInPrison(sNow);
      const legalNow = getLegalState(sNow);
      const isPrisonWorldNow = inPrisonNow && Boolean(legalNow.prisonSentence);
      const pausedForModal = anyModalOpenRef.current;

      // ======================================================================
      // MORD PRACTICAL EXAM (INTERIOR COCKPIT + MIRRORS + YARD + CITY ROUTE)
      // ======================================================================
      const lukSess = mordLukSessionRef.current;
      if (lukSess) {
        if (lukSess.stage === 'stage_passed') {
          lukSess.speed = 0;
          lukSess.braking = true;
          if (nowMs - lukSess.stagePassedAtMs >= 2600) {
            finishMordLukPracticalDrive(
              true,
              'Pozytywny wynik egzaminu WORD: bezbłędnie zaliczono plac manewrowy oraz krótką trasę egzaminacyjną po mieście z wnętrza pojazdu i obserwacją lusterek.'
            );
          }
          return;
        }

        if (lukSess.stage === 'luk_passed_ready') {
          // Vehicle is stopped in Koperta A awaiting transition to next stage / short city route
          lukSess.speed = 0;
          lukSess.braking = true;
          return;
        }

        if (!pausedForModal) {
          const kLuk = keysRef.current;
          const throttleIn = (kLuk.up ? 1 : 0) - (kLuk.down ? 1 : 0);
          const steerIn = (kLuk.right ? 1 : 0) - (kLuk.left ? 1 : 0);
          lukSess.steerInput += (steerIn - lukSess.steerInput) * Math.min(1, dt * 10);

          const isCityRouteNow = lukSess.stage === 'city_route';
          const maxFwd = isCityRouteNow
            ? lukSess.booking.category === 'AM'
              ? 192
              : 248
            : 112;
          const maxRev = -76;
          const accelRate = isCityRouteNow ? 158 : 118;
          const brakeDrag = 240;
          const coastDrag = 92;

          if (throttleIn > 0) {
            if (lukSess.speed < 0) {
              lukSess.speed = Math.min(0, lukSess.speed + brakeDrag * dt);
              lukSess.braking = true;
            } else {
              lukSess.speed = Math.min(maxFwd, lukSess.speed + accelRate * dt);
              lukSess.braking = false;
            }
          } else if (throttleIn < 0) {
            if (lukSess.speed > 0) {
              lukSess.speed = Math.max(0, lukSess.speed - brakeDrag * dt);
              lukSess.braking = true;
            } else {
              lukSess.speed = Math.max(maxRev, lukSess.speed - accelRate * 0.82 * dt);
              lukSess.braking = false;
            }
          } else {
            lukSess.braking = false;
            if (Math.abs(lukSess.speed) < 3) {
              lukSess.speed = 0;
            } else {
              lukSess.speed -= Math.sign(lukSess.speed) * coastDrag * dt;
            }
          }

          lukSess.reversing = lukSess.speed < -2;
          if (Math.abs(lukSess.speed) > 2.5 && steerIn !== 0) {
            const speedFactor = Math.min(1, Math.abs(lukSess.speed) / 42);
            const dirSign = lukSess.speed >= 0 ? 1 : -1;
            const steerTurnRate = isCityRouteNow ? 1.85 : 2.02;
            lukSess.angle += steerIn * dirSign * steerTurnRate * speedFactor * dt;
          }

          const rawNextX = lukSess.x + Math.cos(lukSess.angle) * lukSess.speed * dt;
          const rawNextY = lukSess.y + Math.sin(lukSess.angle) * lukSess.speed * dt;
          const nextX = isCityRouteNow
            ? clamp(rawNextX, 60, WORLD_W - 60)
            : clamp(rawNextX, MORD_YARD_RECT.x + 28, MORD_YARD_RECT.x + MORD_YARD_RECT.w - 28);
          const nextY = isCityRouteNow
            ? clamp(rawNextY, 60, WORLD_H - 60)
            : clamp(rawNextY, MORD_YARD_RECT.y + 28, MORD_YARD_RECT.y + MORD_YARD_RECT.h - 28);

          lukSess.x = nextX;
          lukSess.y = nextY;
          ch.x = nextX;
          ch.y = nextY;
          ch.angle = lukSess.angle;
          ch.isMoving = false;

          if (lukSess.errorCooldownSec > 0) {
            lukSess.errorCooldownSec = Math.max(0, lukSess.errorCooldownSec - dt);
          }

          const curWp =
            lukSess.routeWaypoints[lukSess.routeIndex] ??
            lukSess.routeWaypoints[lukSess.routeWaypoints.length - 1];
          const distWpPx = curWp ? Math.hypot(curWp.x - lukSess.x, curWp.y - lukSess.y) : 0;
          const curSpeedKmh = Math.round(Math.abs(lukSess.speed) * DRIVE_PX_TO_KMH);

          if (!isCityRouteNow) {
            const evalRes = evaluateMordLukCarPosition(lukSess.x, lukSess.y, lukSess.angle);
            lukSess.touchedLine = evalRes.touchedLine;
            lukSess.hitConeId = evalRes.hitConeId;

            const triggerRepeatableYardMistake = (
              bannerTextAttempt2: string,
              warningLineAttempt2: string,
              failReasonAttempt2: string
            ): boolean => {
              playLiveSfx('alarm');
              if (lukSess.attempt === 1) {
                lukSess.attempt = 2;
                const spReset = MORD_LUK_GEOMETRY.startSpawn;
                lukSess.x = spReset.x;
                lukSess.y = spReset.y;
                lukSess.angle = spReset.angle;
                lukSess.speed = 0;
                lukSess.stage = 'drive_forward';
                lukSess.stoppedInEndSec = 0;
                lukSess.stoppedInStartSec = 0;
                lukSess.stoppedInExtraBoxSec = 0;
                lukSess.errorCooldownSec = 1.5;
                lukSess.examinerLine = warningLineAttempt2;
                lukSess.stageBanner = bannerTextAttempt2;
                lukSess.stageBannerUntilMs = nowMs + 4800;
                showToast('err', `⚠️ ${lukSess.examiner.fullName}: ${warningLineAttempt2}`);
                return false;
              } else {
                finishMordLukPracticalDrive(false, failReasonAttempt2);
                return true;
              }
            };

            // 1. CRITICAL ERROR: Knocking over a cone or stop-limit pole
            if (evalRes.hitConeId) {
              finishMordLukPracticalDrive(
                false,
                'Potrącenie pachołka lub tyczki na placu manewrowym WORD (błąd skutkujący natychmiastowym przerwaniem egzaminu).'
              );
              return;
            }

            if (lukSess.stage === 'drive_forward' || lukSess.stage === 'reverse_curve') {
              if (evalRes.leftLaneCompletely) {
                finishMordLukPracticalDrive(
                  false,
                  'Całkowity wyjazd pojazdem poza wyznaczony pas ruchu na łuku (błąd krytyczny — przerwanie egzaminu).'
                );
                return;
              }
              if (evalRes.touchedLine && lukSess.errorCooldownSec <= 0) {
                const ended = triggerRepeatableYardMistake(
                  'DRUGA PRÓBA (2/2) — Najechanie na linię pasa ruchu! Ustawiono pojazd na starcie — wykonaj cały łuk od początku.',
                  lukSess.examiner.mistakeWarningLine,
                  'Powtórzone najechanie na linię wyznaczającą pas ruchu podczas drugiej próby na łuku.'
                );
                if (ended) return;
              }
            }

            if (lukSess.stage === 'drive_forward') {
              if (evalRes.inEndBox && Math.abs(lukSess.speed) < 10) {
                lukSess.stoppedInEndSec += dt;
                if (lukSess.stoppedInEndSec >= 0.25) {
                  playLiveSfx('success');
                  lukSess.stage = 'reverse_curve';
                  lukSess.stoppedInEndSec = 0;
                  lukSess.examinerLine =
                    'Koperta B zaliczona. Teraz cofaj płynnie po łuku (↓ / S) obserwując oba lusterka i zatrzymaj pojazd w Kopercie A.';
                  lukSess.stageBanner = 'KOPERTA B ZALICZONA · COFAJ W LUSTERKACH DO KOPERTY A';
                  lukSess.stageBannerUntilMs = nowMs + 4500;
                }
              } else {
                lukSess.stoppedInEndSec = 0;
              }
            } else if (lukSess.stage === 'reverse_curve') {
              if (evalRes.inStartBox && Math.abs(lukSess.speed) < 10) {
                lukSess.stoppedInStartSec += dt;
                if (lukSess.stoppedInStartSec >= 0.25) {
                  playLiveSfx('success');
                  lukSess.stage = 'luk_passed_ready';
                  lukSess.speed = 0;
                  lukSess.braking = true;
                  lukSess.stagePassedAtMs = nowMs;
                  const exactPassMsg =
                    'Łuk wykonany prawidłowo. Zapraszam do dalszej części egzaminu';
                  lukSess.stageBanner = exactPassMsg;
                  lukSess.stageBannerUntilMs = nowMs + 60000;
                  lukSess.examinerLine = exactPassMsg;
                  showToast('ok', `✅ ${lukSess.examiner.fullName}: „${exactPassMsg}”`);
                  setMordLukHud({
                    stage: 'luk_passed_ready',
                    attempt: lukSess.attempt,
                    speedKmh: 0,
                    steerDeg: Math.round(lukSess.steerInput * 36),
                    braking: true,
                    gasPressed: false,
                    reversing: false,
                    examinerName: lukSess.examiner.fullName,
                    examinerLine: exactPassMsg,
                    stageBanner: exactPassMsg,
                    touchedLine: false,
                    category: lukSess.booking.category,
                    extraYardTask: lukSess.extraYardTask,
                    examVehicle: lukSess.examVehicle,
                    routeIndex: lukSess.routeIndex,
                    routeTotal: lukSess.routeWaypoints.length,
                    routeWaypointLabel: curWp?.label ?? 'Trasa miejska',
                    routeLimitKmh: curWp?.speedLimitKmh ?? 50,
                    distanceToCheckpointM: Math.round(distWpPx * 0.16),
                  });
                  return;
                }
              } else {
                lukSess.stoppedInStartSec = 0;
              }
            } else if (lukSess.stage === 'yard_extra_task') {
              const tId = lukSess.extraYardTask;
              const inTarget =
                tId === 'yard_park_skew'
                  ? evalRes.inSkewParkBox
                  : tId === 'yard_hill_start'
                    ? evalRes.inHillStartBox
                    : evalRes.inRampDockBox;

              if (inTarget && Math.abs(lukSess.speed) < 10) {
                lukSess.stoppedInExtraBoxSec += dt;
                if (lukSess.stoppedInExtraBoxSec >= 0.3) {
                  playLiveSfx('success');
                  lukSess.stage = 'city_route';
                  lukSess.routeIndex = 0;
                  lukSess.cityStopHoldSec = 0;
                  lukSess.offRoadGraceSec = 0;
                  lukSess.speedViolationSec = 0;
                  lukSess.speed = 0;
                  lukSess.braking = true;
                  const firstWp = lukSess.routeWaypoints[0];
                  lukSess.examinerLine =
                    firstWp?.examinerInstruction ||
                    'Plac manewrowy zaliczony! Wyjedź przez bramę MORD na krótką trasę egzaminacyjną po mieście.';
                  lukSess.stageBanner = 'PLAC ZALICZONY · WYJEDŹ NA KRÓTKĄ TRASĘ EGZAMINACYJNĄ';
                  lukSess.stageBannerUntilMs = nowMs + 5000;
                  showToast('ok', `✅ Plac manewrowy zaliczony — rozpocznij krótką trasę po mieście!`);
                }
              } else {
                lukSess.stoppedInExtraBoxSec = 0;
              }
            }
          } else {
            // SHORT ON-ROAD EXAM ROUTE FOR ALL CATEGORIES
            lukSess.touchedLine = false;
            lukSess.hitConeId = null;

            const onDrivable = isPointOnDrivableRoadOrLot(lukSess.x, lukSess.y, 28);
            if (!onDrivable) {
              lukSess.offRoadGraceSec += dt;
              lukSess.examinerLine =
                '⚠️ Wróć natychmiast na jezdnię! Zjazd poza drogę na trasie egzaminacyjnej przerywa egzamin.';
              if (lukSess.offRoadGraceSec >= 1.45) {
                finishMordLukPracticalDrive(
                  false,
                  'Wyjazd pojazdem poza jezdnię lub pas ruchu podczas krótkiej trasy egzaminacyjnej po mieście.'
                );
                return;
              }
            } else {
              lukSess.offRoadGraceSec = Math.max(0, lukSess.offRoadGraceSec - dt * 2);
            }

            const routeLimit = curWp?.speedLimitKmh ?? 50;
            if (curSpeedKmh > routeLimit + 15) {
              lukSess.speedViolationSec += dt;
              lukSess.examinerLine = `⚠️ Zbyt duża prędkość (${curSpeedKmh} km/h przy limicie ${routeLimit} km/h)! Zwolnij natychmiast.`;
              if (lukSess.speedViolationSec >= 1.8) {
                finishMordLukPracticalDrive(
                  false,
                  `Rażące przekroczenie dopuszczalnej prędkości (${curSpeedKmh} km/h przy limicie ${routeLimit} km/h) podczas trasy egzaminacyjnej.`
                );
                return;
              }
            } else {
              lukSess.speedViolationSec = Math.max(0, lukSess.speedViolationSec - dt * 2);
            }

            // Traffic & police patrol collision check
            if (curSpeedKmh > 16) {
              const hitTraffic = trafficCarsRef.current.some(
                (tc) => Math.hypot(tc.x - lukSess.x, tc.y - lukSess.y) < 25
              );
              const pat = policePatrolRef.current;
              const hitPatrol = Math.hypot(pat.x - lukSess.x, pat.y - lukSess.y) < 25;
              if (hitTraffic || hitPatrol) {
                finishMordLukPracticalDrive(
                  false,
                  'Kolizja drogowa z innym pojazdem podczas krótkiej trasy egzaminacyjnej.'
                );
                return;
              }
            }

            if (curWp && distWpPx <= curWp.radius) {
              if (curWp.requiresFullStop) {
                if (curSpeedKmh <= 4) {
                  lukSess.cityStopHoldSec += dt;
                } else {
                  lukSess.cityStopHoldSec = 0;
                  lukSess.examinerLine = `${curWp.label}: zatrzymaj pojazd całkowicie w strefie punktu.`;
                }
                if (lukSess.cityStopHoldSec >= 0.35) {
                  playLiveSfx('success');
                  lukSess.cityStopHoldSec = 0;
                  if (
                    curWp.isFinalFinish ||
                    lukSess.routeIndex >= lukSess.routeWaypoints.length - 1
                  ) {
                    lukSess.stage = 'stage_passed';
                    lukSess.speed = 0;
                    lukSess.braking = true;
                    lukSess.stagePassedAtMs = nowMs;
                    const finishMsg =
                      'Zadanie wykonane prawidłowo. Plac manewrowy oraz krótka trasa miejska zaliczone pozytywnie!';
                    lukSess.stageBanner = finishMsg;
                    lukSess.stageBannerUntilMs = nowMs + 5000;
                    lukSess.examinerLine = finishMsg;
                    setMordLukHud({
                      stage: 'stage_passed',
                      attempt: lukSess.attempt,
                      speedKmh: 0,
                      steerDeg: Math.round(lukSess.steerInput * 36),
                      braking: true,
                      gasPressed: false,
                      reversing: false,
                      examinerName: lukSess.examiner.fullName,
                      examinerLine: finishMsg,
                      stageBanner: finishMsg,
                      touchedLine: false,
                      category: lukSess.booking.category,
                      extraYardTask: lukSess.extraYardTask,
                      examVehicle: lukSess.examVehicle,
                      routeIndex: lukSess.routeIndex,
                      routeTotal: lukSess.routeWaypoints.length,
                      routeWaypointLabel: curWp.label,
                      routeLimitKmh: curWp.speedLimitKmh,
                      distanceToCheckpointM: 0,
                    });
                    return;
                  } else {
                    lukSess.routeIndex += 1;
                    const nextWp = lukSess.routeWaypoints[lukSess.routeIndex];
                    lukSess.examinerLine = nextWp.examinerInstruction;
                    lukSess.stageBanner = `ETAP ${lukSess.routeIndex + 1}/${lukSess.routeWaypoints.length}: ${nextWp.label.toUpperCase()}`;
                    lukSess.stageBannerUntilMs = nowMs + 3600;
                    showToast('ok', `📍 Zaliczono punkt — ${nextWp.label}`);
                  }
                }
              } else if (lukSess.routeIndex < lukSess.routeWaypoints.length - 1) {
                playLiveSfx('success');
                lukSess.routeIndex += 1;
                lukSess.cityStopHoldSec = 0;
                const nextWp = lukSess.routeWaypoints[lukSess.routeIndex];
                lukSess.examinerLine = nextWp.examinerInstruction;
                lukSess.stageBanner = `ETAP ${lukSess.routeIndex + 1}/${lukSess.routeWaypoints.length}: ${nextWp.label.toUpperCase()}`;
                lukSess.stageBannerUntilMs = nowMs + 3600;
                showToast('ok', `📍 Zaliczono punkt — ${nextWp.label}`);
              }
            } else {
              lukSess.cityStopHoldSec = 0;
            }
          }

          if (nowMs - lukSess.lastHudSyncMs > 90) {
            lukSess.lastHudSyncMs = nowMs;
            const activeWpHud =
              lukSess.routeWaypoints[lukSess.routeIndex] ??
              lukSess.routeWaypoints[lukSess.routeWaypoints.length - 1];
            const distHudPx = activeWpHud
              ? Math.hypot(activeWpHud.x - lukSess.x, activeWpHud.y - lukSess.y)
              : 0;
            setMordLukHud({
              stage: lukSess.stage === 'done' ? 'stage_passed' : lukSess.stage,
              attempt: lukSess.attempt,
              speedKmh: curSpeedKmh,
              steerDeg: Math.round(lukSess.steerInput * 36),
              braking: lukSess.braking,
              gasPressed: kLuk.up,
              reversing: lukSess.reversing,
              examinerName: lukSess.examiner.fullName,
              examinerLine: lukSess.examinerLine,
              stageBanner:
                lukSess.stageBanner && nowMs < lukSess.stageBannerUntilMs
                  ? lukSess.stageBanner
                  : null,
              touchedLine: lukSess.touchedLine,
              category: lukSess.booking.category,
              extraYardTask: lukSess.extraYardTask,
              examVehicle: lukSess.examVehicle,
              routeIndex: lukSess.routeIndex,
              routeTotal: lukSess.routeWaypoints.length,
              routeWaypointLabel: activeWpHud?.label ?? 'Trasa miejska',
              routeLimitKmh: activeWpHud?.speedLimitKmh ?? 50,
              distanceToCheckpointM: Math.round(distHudPx * 0.16),
            });
          }
        }
        return;
      }

      // Dynamic realistic cannabis intensity smoothing (gradual onset, variable peak, smooth comedown)
      {
        const dynCannabis = computeCannabisDynamicIntensity(sNow.substances);
        const isSmokingCannabisNow =
          smokingRef.current.activeUntilMs > nowMs && smokingRef.current.isCannabis;
        const targetCi = isSmokingCannabisNow
          ? Math.max(dynCannabis.intensity, 0.28)
          : dynCannabis.intensity;
        const curCi = cannabisSmoothIntensityRef.current;
        const rampRate = targetCi > curCi ? 0.24 : 0.36;
        const nextCi = curCi + (targetCi - curCi) * Math.min(1, dt * rampRate);
        cannabisSmoothIntensityRef.current = nextCi < 0.004 && targetCi === 0 ? 0 : nextCi;

        // Periodic organic character yawn & soft chuckle while high
        const nowSecSim = simNowSec;
        const expr = cannabisExprRef.current;
        if (nextCi > 0.2) {
          if (expr.type !== 'relaxed') {
            if (nowSecSim - expr.startedAtSec >= expr.durationSec) {
              expr.type = 'relaxed';
              expr.nextTriggerSec = nowSecSim + 10 + Math.random() * 9;
            }
          } else if (nowSecSim >= expr.nextTriggerSec) {
            const restNow = typeof sNow.restLevel === 'number' ? sNow.restLevel : 85;
            const yawnChance = restNow < 60 ? 0.68 : 0.54;
            const nextType: 'yawn' | 'chuckle' = Math.random() < yawnChance ? 'yawn' : 'chuckle';
            expr.type = nextType;
            expr.startedAtSec = nowSecSim;
            expr.durationSec = nextType === 'yawn' ? 3.2 : 2.5;
          }
        } else {
          expr.type = 'relaxed';
          expr.nextTriggerSec = nowSecSim + 7;
        }
      }

      // Single-parameter smooth amphetamine intensity controller [-1..1]
      // (>0 stimulation, <0 comedown "zjazd", 0 sober — smooth gradual onset & fade)
      {
        const dynAmph = computeAmphetamineDynamicIntensity(sNow.substances);
        const curA = amphetamineSmoothIntensityRef.current;
        const targetA = dynAmph.intensity;
        const rampRate = targetA > curA && targetA > 0 ? 0.34 : 0.28;
        const nextA = curA + (targetA - curA) * Math.min(1, dt * rampRate);
        amphetamineSmoothIntensityRef.current =
          Math.abs(nextA) < 0.004 && targetA === 0 ? 0 : nextA;
      }

      if (!inPrisonNow && sNow.activeDrive?.isDriving && !sNow.activeDrive.isChopShopEscape) {
        onUpdateSaveRef.current({ ...sNow, activeDrive: null });
      }

      // Enforce prison lock / transition between City and Zakład Karny 2D world
      if (isPrisonWorldNow) {
        const prisonAssignmentNow = getPrisonCellAssignment(getPrisonState(sNow));
        const assignedCellNumNow = prisonAssignmentNow.cell.cellNumber;
        if (!wasInPrisonWorldRef.current || lastAssignedPrisonCellRef.current !== assignedCellNumNow) {
          wasInPrisonWorldRef.current = true;
          lastAssignedPrisonCellRef.current = assignedCellNumNow;
          ch.x = prisonAssignmentNow.cell.playerSpawnPos.x;
          ch.y = prisonAssignmentNow.cell.playerSpawnPos.y;
          ch.angle = Math.PI / 2;
          ch.mode = 'free_roam';
          ch.waypoints = [];
          ch.isMoving = false;
          activeDriveRef.current = null;
          uberRef.current.active = false;
          activeDestMarkerRef.current = null;
        }
      } else {
        const releaseHomeLayout = getActiveHomeWorldLayout(sNow);
        if (wasInPrisonWorldRef.current) {
          wasInPrisonWorldRef.current = false;
          ch.x = releaseHomeLayout.couchSeatPos.x;
          ch.y = releaseHomeLayout.couchSeatPos.y;
          ch.angle = Math.PI / 2;
          ch.mode = 'seated';
          ch.waypoints = [];
          ch.isMoving = false;
          selectedInmateIdRef.current = null;
        }
        if (inPrisonNow) {
          // Pretrial detention (Areszt Śledczy) keeps house couch lock
          if (!isPointInsideHomeLayout(ch.x, ch.y, releaseHomeLayout) || ch.mode !== 'seated') {
            ch.x = releaseHomeLayout.couchSeatPos.x;
            ch.y = releaseHomeLayout.couchSeatPos.y;
            ch.angle = Math.PI / 2;
            ch.mode = 'seated';
            ch.waypoints = [];
            ch.isMoving = false;
            activeDriveRef.current = null;
            uberRef.current.active = false;
          }
        }
      }

      const k = keysRef.current;
      let moveX = pausedForModal ? 0 : (k.right ? 1 : 0) - (k.left ? 1 : 0);
      let moveY = pausedForModal ? 0 : (k.down ? 1 : 0) - (k.up ? 1 : 0);

      const accessibleHomeIdsTick = getAccessibleHomeBuildingIds(sNow);
      const activeHomeLayoutTick = getActiveHomeWorldLayout(sNow);
      const insideHomeForBikeCheck = getHomeLayoutAtPoint(ch.x, ch.y);
      const isRidingBikeOutdoors =
        !isPrisonWorldNow &&
        !inPrisonNow &&
        Boolean(sNow.isRidingBikeInLive) &&
        (sNow.ownedBikes || []).length > 0 &&
        !insideHomeForBikeCheck;
      const subWalk = getSubstancesState(sNow);
      const moodWalkInfo = getHappinessStageInfo(sNow.happiness, subWalk);
      const baseSubstanceWalkMult =
        subWalk.powderPhaseMinutesLeft > 0
          ? subWalk.powderOverdoseActive
            ? 1.55
            : 1.48
          : subWalk.cannabisPhaseMinutesLeft > 0
            ? 0.78
            : 1;
      const walkSpeedMult = baseSubstanceWalkMult * moodWalkInfo.walkSpeedMultiplier;
      const WALK_SPEED = isRidingBikeOutdoors ? 395 : Math.round(152 * walkSpeedMult);
      const UBER_SPEED = 310;
      const PLAYER_RADIUS = 12;

      // ========================
      // A0. CIRCULATING CITY BUSES (MZK LINIA 105) & PASSENGER RIDE / RARE KANAR
      // ========================
      if (!isPrisonWorldNow && !kanarModalOpenRef.current) {
        const ride = busRideRef.current;
        for (const bus of cityBusesRef.current) {
          const stepRes = advanceCityBus(bus, dt);

          if (ride && ride.busId === bus.id && ch.mode === 'in_bus') {
            ch.x = bus.x;
            ch.y = bus.y;
            ch.angle = bus.angle;
            ch.isMoving = !bus.doorsOpen;

            // Check if player wants to exit at the stop we just arrived at
            if (stepRes.arrivedStopId) {
              const arrivedSpec = getBusStopById(stepRes.arrivedStopId);
              if (
                arrivedSpec &&
                (ride.requestNextStopExit ||
                  (ride.targetStopId && ride.targetStopId === stepRes.arrivedStopId))
              ) {
                exitBusAtStop(
                  arrivedSpec,
                  ride.targetStopId === stepRes.arrivedStopId
                    ? `🚌 Dotarłeś autobusem Linii 105 na docelowy przystanek: ${arrivedSpec.name}!`
                    : `🚌 Wysiadłeś z autobusu Linii 105 na przystanku: ${arrivedSpec.name}.`
                );
              }
            } else if (!ride.kanarCheckedThisRide && ride.kanarCheckAtSec > 0 && !bus.doorsOpen) {
              ride.rideElapsedSec += dt;
              if (ride.rideElapsedSec >= ride.kanarCheckAtSec) {
                ride.kanarCheckedThisRide = true;
                if (ride.hasValidTicket) {
                  playLiveSfx('success');
                  showToast(
                    'ok',
                    '🎫 Kontrola biletów (Kanar): Twój bilet jest ważny! Kontroler życzy miłej podróży.'
                  );
                } else {
                  playLiveSfx('alarm');
                  setKanarInspectionModal({ stopName: bus.nextStopName });
                }
              }
            }
          }
        }
      }

      // ========================
      // A1. LIVE PKP TRAIN RIDING, SEATED REST RECOVERY & CONDUCTOR INSPECTION
      // ========================
      if (!isPrisonWorldNow && !trainConductorModalOpenRef.current && ch.mode === 'in_train' && trainRideRef.current) {
        const tRide = trainRideRef.current;
        const smTrain = smoothClockRef.current.smoothMin;
        const wholeTrainM = Math.floor(smTrain);
        const snapTrain = getAllLiveTrainSnapshots(wholeTrainM, smTrain - wholeTrainM).find(
          (t) => t.spec.id === tRide.trainId
        );
        if (snapTrain) {
          const ridingCar =
            snapTrain.cars.find((c) => c.index === tRide.carIndex) ??
            snapTrain.cars[1] ??
            snapTrain.cars[0];
          if (ridingCar) {
            ch.x = ridingCar.x;
            ch.y = ridingCar.y;
            ch.angle = ridingCar.angle;
          }
          ch.isMoving = !snapTrain.doorsOpen;

          if (snapTrain.status !== 'at_station' || snapTrain.currentStation?.id !== tRide.originStationId) {
            tRide.leftOriginStation = true;
          }

          if (tRide.seatId !== null && !snapTrain.doorsOpen) {
            tRide.seatedRestAccSec += dt;
            if (tRide.seatedRestAccSec >= 8) {
              tRide.seatedRestAccSec = 0;
              const curS = saveRef.current;
              const restNext: SaveGame = {
                ...curS,
                energy: Math.min(100, (curS.energy ?? 80) + 1.5),
                stress: Math.max(0, (curS.stress ?? 20) - 1.5),
              };
              saveRef.current = restNext;
              onUpdateSaveRef.current(restNext);
            }
          }

          if (
            tRide.leftOriginStation &&
            snapTrain.status === 'at_station' &&
            snapTrain.currentStation &&
            (tRide.requestNextStopExit ||
              (tRide.targetStationId && tRide.targetStationId === snapTrain.currentStation.id))
          ) {
            const st = snapTrain.currentStation;
            exitTrainAtStation(
              st,
              tRide.targetStationId === st.id
                ? `🚆 Dojechałeś pociągiem ${snapTrain.spec.number} na docelowy dworzec: ${st.city}!`
                : `🚆 Wysiadłeś z pociągu ${snapTrain.spec.number} na stacji: ${st.city}.`
            );
          } else if (
            !tRide.conductorCheckedThisRide &&
            tRide.conductorCheckAtSec > 0 &&
            !snapTrain.doorsOpen
          ) {
            tRide.rideElapsedSec += dt;
            if (tRide.rideElapsedSec >= tRide.conductorCheckAtSec) {
              tRide.conductorCheckedThisRide = true;
              if (tRide.hasValidTicket) {
                playLiveSfx('success');
                showToast(
                  'ok',
                  `🎫 Kontrola biletów PKP (${snapTrain.spec.number}): Twój bilet jest ważny! Konduktor życzy miłej podróży.`
                );
              } else {
                playLiveSfx('alarm');
                setTrainConductorModal({
                  trainLabel: `${snapTrain.spec.number} (${snapTrain.spec.name})`,
                  nearStationName: snapTrain.nextStation.city,
                });
              }
            }
          }
        }
      }

      // ========================
      // A. UBER STATE MACHINE
      // ========================
      const ub = uberRef.current;
      if (ub.active) {
        const nextWp = ub.waypoints[0];
        if (ub.phase === 'pickup') {
          if (nextWp) {
            const dx = nextWp.x - ub.x;
            const dy = nextWp.y - ub.y;
            const dist = Math.hypot(dx, dy);
            if (dist <= 8) {
              ub.x = nextWp.x;
              ub.y = nextWp.y;
              ub.waypoints.shift();
            } else {
              const step = Math.min(dist, UBER_SPEED * dt);
              ub.x += (dx / dist) * step;
              ub.y += (dy / dist) * step;
              ub.angle = Math.atan2(dy, dx);
            }
          } else if (ch.waypoints.length === 0) {
            // Arrived at pickup curb & player is ready -> board!
            ub.phase = 'boarding';
            ub.timerSec = 0.55;
            ch.mode = 'in_uber';
            ch.x = ub.x;
            ch.y = ub.y;
            playLiveSfx('door');
          }
        } else if (ub.phase === 'boarding') {
          ub.timerSec -= dt;
          ch.x = ub.x;
          ch.y = ub.y;
          if (ub.timerSec <= 0) {
            ub.phase = 'driving';
            ub.waypoints = buildRoadDrivePath({ x: ub.x, y: ub.y }, ub.dropoffCurb);
            playLiveSfx('engine');
          }
        } else if (ub.phase === 'driving') {
          if (nextWp) {
            const dx = nextWp.x - ub.x;
            const dy = nextWp.y - ub.y;
            const dist = Math.hypot(dx, dy);
            if (dist <= 8) {
              ub.x = nextWp.x;
              ub.y = nextWp.y;
              ub.waypoints.shift();
            } else {
              const step = Math.min(dist, UBER_SPEED * dt);
              ub.x += (dx / dist) * step;
              ub.y += (dy / dist) * step;
              ub.angle = Math.atan2(dy, dx);
            }
            ch.x = ub.x;
            ch.y = ub.y;
          } else {
            // Dropoff!
            ub.phase = 'dropoff';
            ub.timerSec = 0.45;
            ch.x = ub.finalWalkPos.x;
            ch.y = ub.finalWalkPos.y;
            ch.mode = 'free_roam';
            activeDestMarkerRef.current = null;
            playLiveSfx('door');
            showToast('ok', `Uber dowiózł Cię na miejsce: ${ub.destLabel}.`);
          }
        } else if (ub.phase === 'dropoff') {
          ub.timerSec -= dt;
          if (ub.timerSec <= 0) {
            ub.phase = 'leaving';
            const leaveEast = ub.y > (STREET_Y_TOP + STREET_Y_BOTTOM) / 2;
            ub.waypoints = [
              { x: ub.x, y: leaveEast ? LANE_1_Y : LANE_0_Y },
              { x: leaveEast ? WORLD_W + 140 : -140, y: leaveEast ? LANE_1_Y : LANE_0_Y },
            ];
          }
        } else if (ub.phase === 'leaving') {
          if (nextWp) {
            const dx = nextWp.x - ub.x;
            const dy = nextWp.y - ub.y;
            const dist = Math.hypot(dx, dy);
            if (dist <= 10) {
              ub.waypoints.shift();
            } else {
              const step = Math.min(dist, UBER_SPEED * dt);
              ub.x += (dx / dist) * step;
              ub.y += (dy / dist) * step;
              ub.angle = Math.atan2(dy, dx);
            }
          } else {
            ub.active = false;
          }
        }
      }

      // ========================
      // B. OWN VEHICLE DRIVING IN CITY SCENERY (CAR STEERING PHYSICS + GPS AUTOPILOT)
      // ========================
      const drv = activeDriveRef.current;
      if (drv && (ch.mode === 'auto_drive' || ch.mode === 'manual_drive')) {
        const interceptPullOverLock = policeInterceptRef.current?.phase === 'pulling_over';
        const gasPressed = !pausedForModal && !interceptPullOverLock && k.up;
        const brakeRevPressed = !pausedForModal && !interceptPullOverLock && k.down;
        const steerLeft = !pausedForModal && !interceptPullOverLock && k.left;
        const steerRight = !pausedForModal && !interceptPullOverLock && k.right;
        const handbrake = !pausedForModal && (interceptPullOverLock || handbrakeRef.current);
        const anyManualInput = gasPressed || brakeRevPressed || steerLeft || steerRight || handbrake;

        const activeCarNow = activeOwnedCarRef.current;
        const carAdas = activeCarNow ? getCarAdasCapabilities(activeCarNow) : null;
        const carHp = activeCarNow?.config.hp ?? 180;
        const activeStyleSpec = DRIVE_STYLE_SPECS[drivingStyleRef.current];
        const curBrandSysTick = brandSystemRef.current;
        const curBrandModeTick =
          curBrandSysTick.modes.find((m) => m.id === activeModeIdRef.current) ||
          curBrandSysTick.modes[0];
        const gearboxNowTick = gearboxRef.current;
        const engineOnTick = engineRunningRef.current;
        const modeAccelMult =
          (curBrandSysTick.hasDriveModes ? curBrandModeTick.accelMult : 1.0) *
          (gearboxNowTick === 'S' ? 1.16 : 1.0);
        const fuelPowerMult =
          activeCarNow?.fuelQuality === 'premium' ? FUEL_QUALITY_SPECS.premium.powerBoostMult : 1;
        const motoMeta = activeCarNow?.motoSpec;
        const isOffroadMoto =
          motoMeta?.motoCategory === 'cross_budget' ||
          motoMeta?.motoCategory === 'motocross' ||
          motoMeta?.motoCategory === 'enduro' ||
          motoMeta?.motoCategory === 'electric_cross' ||
          motoMeta?.motoCategory === 'quad';
        const baseTopForwardPx = motoMeta?.topSpeedKmh
          ? clamp(motoMeta.topSpeedKmh / DRIVE_PX_TO_KMH, 70, 1050) * fuelPowerMult
          : clamp(440 + (carHp - 100) * 1.15, 420, 960) * fuelPowerMult; // up to ~240 km/h uncapped (+8% on VERVA 98)
        const customLimNow = customSpeedLimitRef.current;
        const limitMaxPx = customLimNow !== null ? clamp(customLimNow, 20, 260) / DRIVE_PX_TO_KMH : baseTopForwardPx;
        const onPavedRoad = isPointOnPavedSurface(drv.x, drv.y);
        const onDirtTrack = !onPavedRoad && isPointOnDirtTrack(drv.x, drv.y);
        const surfaceTopCapPx = onPavedRoad
          ? baseTopForwardPx
          : onDirtTrack
            ? isOffroadMoto
              ? Math.min(baseTopForwardPx, Math.max(240, baseTopForwardPx * 0.92))
              : Math.min(baseTopForwardPx, Math.max(210, baseTopForwardPx * 0.68))
            : isOffroadMoto
              ? Math.min(baseTopForwardPx, Math.max(210, baseTopForwardPx * 0.72))
              : Math.min(baseTopForwardPx, 185); // smooth off-road grass/field cap (~46 km/h) so asphalt roads stay distinctly faster & consistent
        const surfaceDragMult = onPavedRoad ? 1 : onDirtTrack ? (isOffroadMoto ? 1.05 : 1.35) : isOffroadMoto ? 1.3 : 2.15;
        const maxForwardPx = Math.min(surfaceTopCapPx, limitMaxPx);
        const maxReversePx =
          motoMeta && motoMeta.motoCategory !== 'quad'
            ? -38 // walking push-back speed for 2-wheelers
            : -135; // ~34 km/h reverse
        const driveWeatherNow = resolveLiveWeatherState({
          isoDate: sNow.currentDate,
          timeMinutes: sNow.currentTimeMinutes,
          seasonOverride: seasonOverrideRef.current,
          weatherOverride: weatherOverrideRef.current,
        });
        const accelRate =
          clamp(240 + (carHp - 120) * 0.32, 230, 380) *
          activeStyleSpec.accelMult *
          modeAccelMult *
          fuelPowerMult *
          (onPavedRoad ? 1 : onDirtTrack ? (isOffroadMoto ? 0.96 : 0.84) : isOffroadMoto ? 0.84 : 0.65) *
          (0.65 + 0.35 * driveWeatherNow.roadGripMult);
        const restNow = typeof sNow.restLevel === 'number' ? sNow.restLevel : 92;

        // Automatic Headlights Sensor (newer cars automatically turn on low beams in dusk/night/tunnels/rain/fog/snow)
        if (carAdas?.hasAutoLights) {
          const sensorDarkNow =
            getDayNightLighting(sNow.currentTimeMinutes).phase !== 'day' ||
            isPointInCityTunnel(drv.x, drv.y) ||
            driveWeatherNow.requiresHeadlights;
          if (
            headlightsModeRef.current === 'off' ||
            (sensorDarkNow && headlightsModeRef.current !== 'low')
          ) {
            headlightsModeRef.current = 'low';
            setHeadlightsMode('low');
          }
        }

        // ADAS: Driver Fatigue Alert & Automatic Emergency Shoulder Pull-Over (ONLY on newer cars that genuinely have them!)
        if (carAdas?.hasEmergencyPullOver && restNow < 18 && !emergencyPullOverRef.current && Math.abs(drv.speed) > 15) {
          emergencyPullOverRef.current = true;
          setEmergencyPullOverActive(true);
          setAdasAlertBanner({
            text: '🚨 ASYSTENT AWARYJNY: Skrajne zmęczenie! Auto zjeżdża na pobocze i zatrzymuje się.',
            tone: 'crit',
          });
          playLiveSfx('alarm');
          showToast('err', '🚨 Skrajne zmęczenie! Nowoczesny system awaryjny przejął kontrolę i zjeżdża na pobocze.');
        } else if (emergencyPullOverRef.current && restNow >= 25) {
          emergencyPullOverRef.current = false;
          setEmergencyPullOverActive(false);
          setAdasAlertBanner(null);
        } else if (
          !emergencyPullOverRef.current &&
          carAdas?.hasDriverAttentionAlert &&
          restNow < 40 &&
          Math.abs(drv.speed) > 35 &&
          nowMs - lastAdasWarnMsRef.current > 18000
        ) {
          lastAdasWarnMsRef.current = nowMs;
          setAdasAlertBanner({
            text: '☕ ASYSTENT KONCENTRACJI: Wykryto wyraźne zmęczenie — zatrzymaj się na kawę lub sen!',
            tone: 'warn',
          });
          showToast('err', '☕ Alert pojazdu: Wyraźne zmęczenie kierowcy! Zalecany odpoczynek.');
        }

        if (anyManualInput && ch.mode === 'auto_drive' && !emergencyPullOverRef.current) {
          // Seamless manual takeover from GPS Autopilot (keeps destination marker so player can re-enable anytime)
          ch.mode = 'manual_drive';
          setCharModeHud('manual_drive');
          if (autopilotExtraInPostRef.current) {
            autopilotExtraInPostRef.current = false;
            setAutopilotExtraInPost(false);
            autopilotExtraParcelIdRef.current = null;
            showToast('ok', 'Przejąłeś ręczne sterowanie — Autopilot EXTRA wyłączony.');
          }
        }

        if (ch.mode === 'manual_drive') {
          let targetSteer = (steerRight ? 1 : 0) - (steerLeft ? 1 : 0);
          let brakingNow = false;
          let aebTriggeredNow = false;

          if (emergencyPullOverRef.current) {
            // Smooth automatic pull-over toward the nearest safe road curb/shoulder (both horizontal & vertical roads)
            ch.mode = 'manual_drive';
            const snappedShoulder = snapPointToNearestRoad(drv.x, drv.y);
            const isVerticalRoad = Math.abs(Math.sin(snappedShoulder.carParkSpot.angle)) > 0.7;
            let desiredAngle: number;
            if (isVerticalRoad) {
              const pullHeading = Math.sin(drv.angle) >= 0 ? Math.PI / 2 : -Math.PI / 2;
              const shoulderX = snappedShoulder.walkPoint.x;
              const xOffset = clamp(shoulderX - drv.x, -45, 45);
              desiredAngle =
                pullHeading > 0
                  ? Math.PI / 2 - clamp(xOffset * 0.015, -0.35, 0.35)
                  : -Math.PI / 2 + clamp(xOffset * 0.015, -0.35, 0.35);
            } else {
              const pullHeading = Math.cos(drv.angle) >= 0 ? 0 : Math.PI;
              const shoulderY = snappedShoulder.walkPoint.y;
              const yOffset = clamp(shoulderY - drv.y, -45, 45);
              desiredAngle =
                pullHeading === 0
                  ? clamp(yOffset * 0.015, -0.35, 0.35)
                  : Math.PI - clamp(yOffset * 0.015, -0.35, 0.35);
            }
            let angDiff = desiredAngle - drv.angle;
            while (angDiff > Math.PI) angDiff -= Math.PI * 2;
            while (angDiff < -Math.PI) angDiff += Math.PI * 2;
            drv.angle += angDiff * Math.min(1, manualDt * 3.8);
            drv.steerInput = clamp(angDiff * 2, -0.8, 0.8);
            brakingNow = Math.abs(drv.speed) > 4;
            const decel = 155 * manualDt;
            if (Math.abs(drv.speed) <= decel) drv.speed = 0;
            else drv.speed -= Math.sign(drv.speed) * decel;
          } else {
            const steerFluidityRate = 15 - cannabisSmoothIntensityRef.current * 6.8;
            drv.steerInput += (targetSteer - drv.steerInput) * Math.min(1, manualDt * steerFluidityRate);

            // ADAS: Autonomous Emergency Braking (AEB) before traffic car or city bus (ONLY newer cars with AEB)
            if (carAdas?.hasAebBraking && aebEnabledRef.current && drv.speed > 28) {
              const fwdX = Math.cos(drv.angle);
              const fwdY = Math.sin(drv.angle);
              const detectRange = clamp(78 + drv.speed * 0.16, 85, 165);
              let hazardDist = Infinity;
              for (const tc of trafficCarsRef.current) {
                const rx = tc.x - drv.x;
                const ry = tc.y - drv.y;
                const proj = rx * fwdX + ry * fwdY;
                const lat = Math.abs(-rx * fwdY + ry * fwdX);
                if (proj > 22 && proj < detectRange && lat < 28) {
                  hazardDist = Math.min(hazardDist, proj);
                }
              }
              for (const bus of cityBusesRef.current) {
                const rx = bus.x - drv.x;
                const ry = bus.y - drv.y;
                const proj = rx * fwdX + ry * fwdY;
                const lat = Math.abs(-rx * fwdY + ry * fwdX);
                if (proj > 26 && proj < detectRange + 16 && lat < 33) {
                  hazardDist = Math.min(hazardDist, proj);
                }
              }
              if (hazardDist < detectRange) {
                aebTriggeredNow = true;
                brakingNow = true;
                const hardBrake = (hazardDist < 72 ? 980 : 620) * manualDt;
                drv.speed = Math.max(0, drv.speed - hardBrake);
                if (nowMs - lastAebBrakeMsRef.current > 2600) {
                  lastAebBrakeMsRef.current = nowMs;
                  setAdasAlertBanner({
                    text: '🛡️ AEB: Automatyczne hamowanie przed pojazdem!',
                    tone: 'warn',
                  });
                }
              }
            }

            if (!aebTriggeredNow) {
              const wxBrake = driveWeatherNow.brakingMult;
              if (handbrake || gearboxNowTick === 'P') {
                brakingNow = handbrake || Math.abs(drv.speed) > 4;
                const decel = 720 * activeStyleSpec.brakeMult * wxBrake * manualDt;
                if (Math.abs(drv.speed) <= decel) drv.speed = 0;
                else drv.speed -= Math.sign(drv.speed) * decel;
              } else if (!engineOnTick || gearboxNowTick === 'N') {
                if (brakeRevPressed) {
                  brakingNow = Math.abs(drv.speed) > 2;
                  const decel = 540 * activeStyleSpec.brakeMult * wxBrake * manualDt;
                  if (Math.abs(drv.speed) <= decel) drv.speed = 0;
                  else drv.speed -= Math.sign(drv.speed) * decel;
                } else {
                  const coastN = 110 * surfaceDragMult * manualDt;
                  if (Math.abs(drv.speed) <= coastN) drv.speed = 0;
                  else drv.speed -= Math.sign(drv.speed) * coastN;
                }
              } else if (gearboxNowTick === 'R') {
                if (brakeRevPressed) {
                  brakingNow = Math.abs(drv.speed) > 2;
                  const decel = 560 * activeStyleSpec.brakeMult * wxBrake * manualDt;
                  if (Math.abs(drv.speed) <= decel) drv.speed = 0;
                  else drv.speed -= Math.sign(drv.speed) * decel;
                } else if (gasPressed) {
                  if (drv.speed > 10) {
                    brakingNow = true;
                    drv.speed = Math.max(0, drv.speed - 560 * activeStyleSpec.brakeMult * wxBrake * manualDt);
                  } else {
                    drv.speed = Math.max(maxReversePx, drv.speed - 210 * activeStyleSpec.accelMult * modeAccelMult * manualDt);
                  }
                } else {
                  const coastR = 130 * surfaceDragMult * manualDt;
                  if (Math.abs(drv.speed) <= coastR) drv.speed = 0;
                  else drv.speed -= Math.sign(drv.speed) * coastR;
                }
              } else if (gasPressed) {
                if (drv.speed < -6) {
                  brakingNow = true;
                  drv.speed = Math.min(0, drv.speed + 560 * activeStyleSpec.brakeMult * wxBrake * manualDt);
                } else if (drv.speed > maxForwardPx + 4) {
                  brakingNow = true;
                  drv.speed = Math.max(maxForwardPx, drv.speed - 320 * activeStyleSpec.brakeMult * wxBrake * manualDt);
                } else {
                  drv.speed = Math.min(maxForwardPx, drv.speed + accelRate * manualDt);
                }
              } else if (brakeRevPressed) {
                if (drv.speed > 10) {
                  brakingNow = true;
                  drv.speed = Math.max(0, drv.speed - 560 * activeStyleSpec.brakeMult * wxBrake * manualDt);
                } else {
                  drv.speed = Math.max(maxReversePx, drv.speed - 195 * activeStyleSpec.accelMult * manualDt);
                }
              } else {
                // Natural rolling drag (or coasting down smoothly to speed limiter / off-road cap)
                const coastBase =
                  (activeStyleSpec.id === 'calm' ? 92 : activeStyleSpec.id === 'aggressive' ? 175 : 135) *
                  surfaceDragMult;
                const drag = drv.speed > maxForwardPx + 2 ? 260 * activeStyleSpec.brakeMult * manualDt : coastBase * manualDt;
                if (Math.abs(drv.speed) <= drag) drv.speed = 0;
                else drv.speed -= Math.sign(drv.speed) * drag;
              }
            }

            if (Math.abs(targetSteer) > 0.05) {
              lastManualSteerMsRef.current = nowMs;
            }

            // Steering angle changes responsively when rolling forward, reversing, or turning in place
            const absSpeed = Math.abs(drv.speed);
            if (absSpeed > 0.4) {
              const steerDir = drv.speed >= 0 ? 1 : -1;
              const speedTurnFactor = Math.max(0.65, Math.min(1, absSpeed / 32));
              const highSpeedDamp = absSpeed > 320 ? 0.8 : 1;
              const wxSteerGrip = 0.78 + 0.22 * driveWeatherNow.roadGripMult;
              const intox = sNow.intoxicationLevel || 0;
              const simPhaseMs = simNowSec * 1000;
              const duiSway = intox >= 20 ? Math.sin(simPhaseMs / 240) * (intox / 135) : 0;
              const styleJitter =
                activeStyleSpec.id === 'nervous' && absSpeed > 140
                  ? Math.sin(simPhaseMs / 95) * 0.12
                  : activeStyleSpec.id === 'aggressive' && absSpeed > 240
                    ? Math.sin(simPhaseMs / 135) * 0.07
                    : 0;
              drv.angle +=
                (drv.steerInput + duiSway * 0.45 + styleJitter) *
                steerDir *
                3.2 *
                activeStyleSpec.steerMult *
                wxSteerGrip *
                speedTurnFactor *
                highSpeedDamp *
                manualDt;

              // ADAS: Active Lane Keeping Assist (LKA) yields for 1.3s after any manual steer so it never fights the player
              if (
                carAdas?.hasLaneAssist &&
                laneAssistEnabledRef.current &&
                Math.abs(targetSteer) < 0.08 &&
                nowMs - lastManualSteerMsRef.current > 1300 &&
                drv.speed > 55
              ) {
                const lkaTarget = getLaneAssistTarget(drv.x, drv.y, drv.angle);
                if (lkaTarget) {
                  let targetLkaAngle: number;
                  if (lkaTarget.axis === 'ew') {
                    const latErr = lkaTarget.laneCoord - drv.y;
                    targetLkaAngle =
                      lkaTarget.headingSign > 0
                        ? clamp(latErr * 0.018, -0.22, 0.22)
                        : Math.PI - clamp(latErr * 0.018, -0.22, 0.22);
                  } else {
                    const latErr = lkaTarget.laneCoord - drv.x;
                    targetLkaAngle =
                      lkaTarget.headingSign > 0
                        ? Math.PI / 2 - clamp(latErr * 0.018, -0.22, 0.22)
                        : -Math.PI / 2 + clamp(latErr * 0.018, -0.22, 0.22);
                  }
                  let lkaDiff = targetLkaAngle - drv.angle;
                  while (lkaDiff > Math.PI) lkaDiff -= Math.PI * 2;
                  while (lkaDiff < -Math.PI) lkaDiff += Math.PI * 2;
                  drv.angle += lkaDiff * Math.min(1, manualDt * 3.8);
                }
              }
            } else if (Math.abs(drv.steerInput) > 0.03) {
              // Responsive stationary turn so steering keys/buttons orient the car cleanly even from standstill
              drv.angle += drv.steerInput * 1.85 * activeStyleSpec.steerMult * manualDt;
            }
          }

          const prevX = drv.x;
          const prevY = drv.y;
          const vx = Math.cos(drv.angle) * drv.speed * manualDt;
          const vy = Math.sin(drv.angle) * drv.speed * manualDt;

          const wasBlocked = isVehiclePositionBlocked(drv.x, drv.y, 20);
          let blockedX = false;
          let blockedY = false;
          if (!isVehiclePositionBlocked(drv.x + vx, drv.y, 20) || wasBlocked) {
            drv.x = clamp(drv.x + vx, 24, WORLD_W - 44);
          } else {
            blockedX = true;
          }
          if (!isVehiclePositionBlocked(drv.x, drv.y + vy, 20) || wasBlocked) {
            drv.y = clamp(drv.y + vy, 48, WORLD_H - 44);
          } else {
            blockedY = true;
          }
          if (blockedX && blockedY) {
            drv.speed *= 0.35;
          } else if (blockedX || blockedY) {
            drv.speed *= 0.88;
          }

          // Gentle NPC traffic & bus collision bump
          const impactSpeedKmh = Math.abs(drv.speed) * DRIVE_PX_TO_KMH;
          let hitVehicleHard = false;
          for (const tc of trafficCarsRef.current) {
            const d = Math.hypot(drv.x - tc.x, drv.y - tc.y);
            if (d < 46 && d > 0.1) {
              const push = (46 - d) * 0.55;
              const nx = (drv.x - tc.x) / d;
              const ny = (drv.y - tc.y) / d;
              if (!isVehiclePositionBlocked(drv.x + nx * push, drv.y + ny * push, 22)) {
                drv.x += nx * push;
                drv.y += ny * push;
              }
              if (impactSpeedKmh > 55) hitVehicleHard = true;
              drv.speed *= 0.35;
              break;
            }
          }
          for (const bus of cityBusesRef.current) {
            const d = Math.hypot(drv.x - bus.x, drv.y - bus.y);
            if (d < 62 && d > 0.1) {
              const push = (62 - d) * 0.55;
              const nx = (drv.x - bus.x) / d;
              const ny = (drv.y - bus.y) / d;
              if (!isVehiclePositionBlocked(drv.x + nx * push, drv.y + ny * push, 22)) {
                drv.x += nx * push;
                drv.y += ny * push;
              }
              if (impactSpeedKmh > 50) hitVehicleHard = true;
              drv.speed *= 0.25;
              break;
            }
          }

          if (hitVehicleHard && nowMs - lastCrashToastMsRef.current > 3500) {
            lastCrashToastMsRef.current = nowMs;
            recentErraticDrivingRef.current.lastCrashAtMs = nowMs;
            playLiveSfx('alarm');
            const damagedCars = (saveRef.current.ownedCars || []).map((c) =>
              c.id === drv.carId ? { ...c, techPct: Math.max(5, Math.round((c.techPct ?? 100) - 2)) } : c
            );
            const damagedCar = damagedCars.find((c) => c.id === drv.carId);
            const nextParentsVeh =
              damagedCar?.isFamilyLoaner && saveRef.current.parentsVehicle?.hasCar
                ? { ...saveRef.current.parentsVehicle, techPct: damagedCar.techPct }
                : saveRef.current.parentsVehicle;
            onUpdateSaveRef.current({
              ...saveRef.current,
              ownedCars: damagedCars,
              parentsVehicle: nextParentsVeh,
              startPreferences:
                nextParentsVeh && saveRef.current.startPreferences
                  ? { ...saveRef.current.startPreferences, parentsVehicle: nextParentsVeh }
                  : saveRef.current.startPreferences,
            });
            showToast('err', '💥 Stłuczka w ruchu miejskim! Stan techniczny auta: -2%.');
          }

          const moved = Math.hypot(drv.x - prevX, drv.y - prevY);
          drv.distAccumPx += moved;
          drv.braking = brakingNow;
          drv.reversing = drv.speed < -5;
          drv.speedKmh = Math.round(Math.abs(drv.speed) * DRIVE_PX_TO_KMH);
          drv.gear = drv.speed < -5 ? 'R' : drv.speed > 5 ? 'D' : 'P';

          // Track erratic driving (swerving sharply at speed or driving off-road) for police observation
          {
            const errRec = recentErraticDrivingRef.current;
            const steerSign = Math.abs(drv.steerInput) > 0.65 ? Math.sign(drv.steerInput) : 0;
            if (steerSign !== 0 && errRec.lastSteerSign !== 0 && steerSign !== errRec.lastSteerSign && drv.speedKmh > 35) {
              errRec.swerveScore = Math.min(8, errRec.swerveScore + 1.15);
            } else {
              errRec.swerveScore = Math.max(0, errRec.swerveScore - manualDt * 0.75);
            }
            if (steerSign !== 0) errRec.lastSteerSign = steerSign;

            if (!isPointOnDrivableRoadOrLot(drv.x, drv.y, 4) && Math.abs(drv.speed) > 45) {
              errRec.offRoadSec = Math.min(6, errRec.offRoadSec + manualDt);
              drv.speed *= Math.pow(0.92, manualDt * 8);
            } else {
              errRec.offRoadSec = Math.max(0, errRec.offRoadSec - manualDt * 0.4);
            }
          }

          // Active Speed Cameras (Fotoradary) — flash & schedule delayed CANARD fine (1–3 months in-game; rarely never arrives)
          for (const cam of WORLD_SPEED_CAMERAS) {
            const dCam = Math.hypot(drv.x - cam.x, drv.y - cam.y);
            if (dCam <= cam.detectionRadiusPx && drv.speedKmh > cam.limitKmh + 5) {
              const lastShotMs = speedCameraCooldownsRef.current[cam.id] ?? 0;
              if (nowMs - lastShotMs > 45000) {
                speedCameraCooldownsRef.current[cam.id] = nowMs;
                setSpeedCameraFlashUntilMs(Date.now() + 550);
                playLiveSfx('alarm');
                const activeCar = (saveRef.current.ownedCars || []).find((c) => c.id === drv.carId);
                const carLabel = activeCar
                  ? `${activeCar.config.brand} ${activeCar.config.modelName}`
                  : 'Samochód osobowy';
                const plateNumber = activeCar?.plateNumber || '';
                const scheduled = scheduleSpeedCameraTicket(saveRef.current, {
                  cameraId: cam.id,
                  locationLabel: cam.name,
                  speedKmh: drv.speedKmh,
                  limitKmh: cam.limitKmh,
                  carLabel,
                  plateNumber,
                });
                saveRef.current = scheduled.nextState;
                onUpdateSaveRef.current(scheduled.nextState);
                showToast(
                  'err',
                  `📸 Błysk fotoradaru! (${drv.speedKmh}/${cam.limitKmh} km/h) — mandat z punktami może przyjść za 1–3 mies.`
                );
              }
            }
          }

          // Paid Highway Toll Booths (Bramki e-TOLL na A2 i A1)
          for (const tb of WORLD_TOLL_BOOTHS) {
            if (
              drv.x >= tb.rect.x - 24 &&
              drv.x <= tb.rect.x + tb.rect.w + 24 &&
              drv.y >= tb.rect.y - 24 &&
              drv.y <= tb.rect.y + tb.rect.h + 24
            ) {
              const tollKey = `toll-${tb.id}`;
              const lastTollMs = speedCameraCooldownsRef.current[tollKey] ?? 0;
              if (nowMs - lastTollMs > 60000) {
                speedCameraCooldownsRef.current[tollKey] = nowMs;
                const nextBalance = Math.max(0, (saveRef.current.balance || 0) - tb.feePln);
                onUpdateSaveRef.current({
                  ...saveRef.current,
                  balance: nextBalance,
                });
                showToast(
                  'ok',
                  `🛣️ Bramka ${tb.name} (${tb.highway}): pobrano opłatę autostradową -${tb.feePln} PLN (e-TOLL).`
                );
              }
            }
          }

          // Stationary Police Radar Checkpoints — Line-of-Sight warning & laser speed measurement
          {
            let nearestVisibleSpot: {
              id: string;
              label: string;
              limitKmh: number;
              distMeters: number;
            } | null = null;
            let bestDist = Infinity;

            for (const spot of WORLD_POLICE_RADAR_SPOTS) {
              const distToOfficer = Math.hypot(drv.x - spot.officerX, drv.y - spot.officerY);
              if (distToOfficer <= spot.maxSightRangePx) {
                // Check unobstructed line-of-sight (not blocked by buildings, dense forests, or tunnel walls)
                const canSeePlayer = hasLineOfSightBetweenPoints(
                  drv.x,
                  drv.y,
                  spot.officerX,
                  spot.officerY
                );
                if (canSeePlayer) {
                  if (distToOfficer < bestDist) {
                    bestDist = distToOfficer;
                    nearestVisibleSpot = {
                      id: spot.id,
                      label: spot.name,
                      limitKmh: spot.limitKmh,
                      distMeters: Math.max(10, Math.round(distToOfficer * 0.45)),
                    };
                  }

                  // If speeding directly in the officer's laser beam within close measurement range -> Live Squad Car Slow-Motion Intercept
                  if (
                    distToOfficer <= 240 &&
                    drv.speedKmh > spot.limitKmh + 10 &&
                    !activePoliceStopRef.current &&
                    !policeInterceptRef.current
                  ) {
                    const lastFineMs = policeRadarFineCooldownsRef.current[spot.id] ?? 0;
                    if (nowMs - lastFineMs > 55000) {
                      policeRadarFineCooldownsRef.current[spot.id] = nowMs;
                      startLivePoliceInterceptRef.current(
                        drv,
                        'speeding',
                        {
                          speedKmh: Math.round(drv.speedKmh),
                          speedLimitKmh: spot.limitKmh,
                          inBuiltUpArea: spot.limitKmh <= 60,
                          locationLabel: spot.name,
                        },
                        'radar'
                      );
                    }
                  }
                }
              }
            }

            setVisiblePoliceRadarWarning((prev) => {
              if (!nearestVisibleSpot && !prev) return null;
              if (!nearestVisibleSpot || !prev) return nearestVisibleSpot;
              if (
                prev.id === nearestVisibleSpot.id &&
                Math.abs(prev.distMeters - nearestVisibleSpot.distMeters) < 8
              ) {
                return prev;
              }
              return nearestVisibleSpot;
            });
          }

          // Update GPS route progress if player drives near destination manually
          if (drv.autopilotTarget) {
            const distToTarget = Math.hypot(
              drv.x - drv.autopilotTarget.parkSpot.x,
              drv.y - drv.autopilotTarget.parkSpot.y
            );
            if (distToTarget < 64) {
              drv.waypoints = [];
              activeDestMarkerRef.current = null;
              const reachedLabel = drv.autopilotTarget.label;
              drv.autopilotTarget = null;
              drv.destLabel = '';
              showToast('ok', `📍 Dojechałeś do celu: ${reachedLabel}. Zaparkuj i wysiądź!`);
            }
          }

          // Persist fuel/tech every 260px driven manually
          if (drv.distAccumPx >= 260) {
            const updated = consumeVehicleTripResources(
              saveRef.current,
              drv.carId,
              drv.distAccumPx,
              drivingStyleRef.current
            );
            drv.distAccumPx = 0;
            onUpdateSaveRef.current(updated);
            const curCar = (updated.ownedCars || []).find((c) => c.id === drv.carId);
            if (curCar && (curCar.fuelPct ?? 100) <= 0.5) {
              showToast('err', '⛽ Skończyło się paliwo! Auto stanęło na ulicy.');
              handleExitOwnCar();
            }
          }
          ch.x = drv.x;
          ch.y = drv.y;
          ch.angle = drv.angle;
        } else if (ch.mode === 'auto_drive') {
          const nextWp = drv.waypoints[0];
          if (nextWp) {
            const dx = nextWp.x - drv.x;
            const dy = nextWp.y - drv.y;
            const dist = Math.hypot(dx, dy);

            // Yield gently if traffic car or bus is directly in front of autopilot (following distance adapts to style)
            const fwdX = Math.cos(drv.angle);
            const fwdY = Math.sin(drv.angle);
            const aheadGap =
              activeStyleSpec.id === 'calm'
                ? 124
                : activeStyleSpec.id === 'aggressive'
                  ? 68
                  : activeStyleSpec.id === 'nervous'
                    ? 82
                    : 96;
            let blockedAhead = false;
            for (const tc of trafficCarsRef.current) {
              const rx = tc.x - drv.x;
              const ry = tc.y - drv.y;
              const proj = rx * fwdX + ry * fwdY;
              const lat = Math.abs(-rx * fwdY + ry * fwdX);
              if (proj > 12 && proj < aheadGap && lat < 30) {
                blockedAhead = true;
                break;
              }
            }
            if (!blockedAhead) {
              for (const bus of cityBusesRef.current) {
                const rx = bus.x - drv.x;
                const ry = bus.y - drv.y;
                const proj = rx * fwdX + ry * fwdY;
                const lat = Math.abs(-rx * fwdY + ry * fwdX);
                if (proj > 12 && proj < aheadGap + 22 && lat < 36) {
                  blockedAhead = true;
                  break;
                }
              }
            }

            if (dist <= 14) {
              drv.x = nextWp.x;
              drv.y = nextWp.y;
              drv.waypoints.shift();
            } else {
              const zoneAuto = getRoadZoneInfoAtPoint(drv.x, drv.y).speedLimitKmh;
              const styleAutoKmh =
                activeStyleSpec.id === 'calm'
                  ? Math.min(zoneAuto, 50)
                  : activeStyleSpec.id === 'nervous'
                    ? Math.round(zoneAuto * 1.18)
                    : activeStyleSpec.id === 'aggressive'
                      ? Math.max(120, Math.round(zoneAuto * 1.38))
                      : zoneAuto;
              const autoCruiseMax =
                customLimNow !== null
                  ? maxForwardPx
                  : Math.min(baseTopForwardPx, styleAutoKmh / DRIVE_PX_TO_KMH);
              const cornerSlowFactor =
                activeStyleSpec.id === 'calm' ? 95 : activeStyleSpec.id === 'aggressive' ? 175 : 130;
              const targetAutoPx = blockedAhead
                ? 0
                : dist < 75 && drv.waypoints.length === 1
                  ? Math.min(cornerSlowFactor, autoCruiseMax)
                  : autoCruiseMax;
              const speedDiff = targetAutoPx - drv.speed;
              const rate =
                speedDiff < 0
                  ? 460 * activeStyleSpec.brakeMult
                  : 235 * activeStyleSpec.accelMult;
              drv.speed += clamp(speedDiff, -rate * dt, rate * dt);
              drv.braking = blockedAhead || speedDiff < -25;
              drv.reversing = false;

              const targetAng = Math.atan2(dy, dx);
              let diff = targetAng - drv.angle;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              drv.steerInput = clamp(diff * 2.2, -1, 1);
              drv.angle += diff * Math.min(1, dt * (8.5 * activeStyleSpec.steerMult));

              const step = Math.min(dist, Math.max(0, drv.speed) * dt);
              drv.x += (dx / dist) * step;
              drv.y += (dy / dist) * step;
              drv.distAccumPx += step;
            }
            drv.speedKmh = Math.round(Math.abs(drv.speed) * DRIVE_PX_TO_KMH);
            drv.gear = drv.speed > 5 ? 'D' : 'P';
            ch.x = drv.x;
            ch.y = drv.y;
            ch.angle = drv.angle;

            // Autopilot EXTRA: automated InPost parcel delivery & route continuation
            if (autopilotExtraInPostRef.current) {
              const inpostState = getInteractiveJobsState(saveRef.current).inpost;
              const undelivered = inpostState.employed
                ? (inpostState.activeParcels || []).filter((p) => !p.delivered)
                : [];

              let targetParcel: InPostParcelItem | null = null;
              if (autopilotExtraParcelIdRef.current) {
                const matched = undelivered.find((p) => p.id === autopilotExtraParcelIdRef.current);
                if (matched) {
                  const dP = Math.hypot(matched.x - drv.x, matched.y - drv.y);
                  const dPark = Math.hypot(drv.parkFinalPos.x - drv.x, drv.parkFinalPos.y - drv.y);
                  if (dP <= 70 || dPark <= 45 || drv.waypoints.length === 0) {
                    targetParcel = matched;
                  }
                }
              }
              if (!targetParcel && undelivered.length > 0) {
                const closeParcel = undelivered.find((p) => Math.hypot(p.x - drv.x, p.y - drv.y) <= 70);
                if (closeParcel) {
                  targetParcel = closeParcel;
                }
              }

              if (targetParcel) {
                const res = deliverInPostParcel(saveRef.current, targetParcel.id);
                onUpdateSaveRef.current(res.nextState);
                playLiveSfx('cash');

                const remaining = (res.nextState.interactiveJobs?.inpost?.activeParcels || []).filter(
                  (p) => !p.delivered
                );
                if (remaining.length > 0) {
                  let nextParcel = remaining[0];
                  let minD = Infinity;
                  for (const rp of remaining) {
                    const d = Math.hypot(rp.x - drv.x, rp.y - drv.y);
                    if (d < minD) {
                      minD = d;
                      nextParcel = rp;
                    }
                  }
                  const nextNorm = normalizeInPostParcelCoords(nextParcel);
                  const nextIdx = (
                    res.nextState.interactiveJobs?.inpost?.activeParcels || []
                  ).findIndex((p) => p.id === nextParcel.id);
                  const nextLabel = `📦 InPost #${nextIdx + 1} · ${nextNorm.locationLabel}`;
                  const nextSnapped = snapPointToNearestRoad(nextNorm.x, nextNorm.y);
                  const newPath = buildRoadDrivePath(
                    { x: drv.x, y: drv.y },
                    nextSnapped.carParkSpot
                  );

                  drv.waypoints =
                    newPath.length > 0
                      ? newPath
                      : [{ x: nextSnapped.carParkSpot.x, y: nextSnapped.carParkSpot.y }];
                  drv.parkFinalPos = { ...nextSnapped.carParkSpot };
                  drv.walkExitPos = { ...nextSnapped.walkPoint };
                  drv.autopilotTarget = {
                    x: nextSnapped.walkPoint.x,
                    y: nextSnapped.walkPoint.y,
                    label: nextLabel,
                    parkSpot: { ...nextSnapped.carParkSpot },
                    walkExit: { ...nextSnapped.walkPoint },
                  };
                  drv.destLabel = nextLabel;
                  activeDestMarkerRef.current = {
                    x: nextSnapped.walkPoint.x,
                    y: nextSnapped.walkPoint.y,
                    label: nextLabel,
                  };
                  autopilotExtraParcelIdRef.current = nextParcel.id;
                  ch.mode = 'auto_drive';
                  setCharModeHud('auto_drive');

                  showToast(
                    'ok',
                    `⚡ Autopilot EXTRA: Dostarczono paczkę ${targetParcel.code} (+${targetParcel.payoutPln} zł)! Nowa trasa -> ${nextNorm.locationLabel} (pozostało: ${remaining.length} szt.).`
                  );
                } else {
                  autopilotExtraInPostRef.current = false;
                  setAutopilotExtraInPost(false);
                  autopilotExtraParcelIdRef.current = null;
                  showToast(
                    'ok',
                    `🎉 Autopilot EXTRA: Dostarczono WSZYSTKIE paczki InPost! Zarobiono łącznie +${formatPLN(
                      res.totalRoutePayoutPln
                    )}. Odbierz wypłatę na sortowni lub w menu.`
                  );
                }
              }
            }

            if (drv.distAccumPx >= 260) {
              const updated = consumeVehicleTripResources(
                saveRef.current,
                drv.carId,
                drv.distAccumPx,
                drivingStyleRef.current
              );
              drv.distAccumPx = 0;
              onUpdateSaveRef.current(updated);
              const curCar = (updated.ownedCars || []).find((c) => c.id === drv.carId);
              if (curCar && (curCar.fuelPct ?? 100) <= 0.5) {
                showToast('err', '⛽ Skończyło się paliwo w trasie! Auto stanęło.');
                handleExitOwnCar();
              }
            }
          } else {
            // Check if Autopilot EXTRA is active when waypoints finish
            if (autopilotExtraInPostRef.current) {
              const inpostState = getInteractiveJobsState(saveRef.current).inpost;
              const undelivered = inpostState.employed
                ? (inpostState.activeParcels || []).filter((p) => !p.delivered)
                : [];
              if (undelivered.length > 0) {
                let targetParcel = undelivered[0];
                let minD = Infinity;
                for (const p of undelivered) {
                  const d = Math.hypot(p.x - drv.x, p.y - drv.y);
                  if (d < minD) {
                    minD = d;
                    targetParcel = p;
                  }
                }
                const res = deliverInPostParcel(saveRef.current, targetParcel.id);
                onUpdateSaveRef.current(res.nextState);
                playLiveSfx('cash');

                const remaining = (res.nextState.interactiveJobs?.inpost?.activeParcels || []).filter(
                  (p) => !p.delivered
                );
                if (remaining.length > 0) {
                  let nextParcel = remaining[0];
                  let nextMinD = Infinity;
                  for (const rp of remaining) {
                    const d = Math.hypot(rp.x - drv.x, rp.y - drv.y);
                    if (d < nextMinD) {
                      nextMinD = d;
                      nextParcel = rp;
                    }
                  }
                  const nextNorm = normalizeInPostParcelCoords(nextParcel);
                  const nextIdx = (
                    res.nextState.interactiveJobs?.inpost?.activeParcels || []
                  ).findIndex((p) => p.id === nextParcel.id);
                  const nextLabel = `📦 InPost #${nextIdx + 1} · ${nextNorm.locationLabel}`;
                  const nextSnapped = snapPointToNearestRoad(nextNorm.x, nextNorm.y);
                  const newPath = buildRoadDrivePath(
                    { x: drv.x, y: drv.y },
                    nextSnapped.carParkSpot
                  );

                  drv.waypoints =
                    newPath.length > 0
                      ? newPath
                      : [{ x: nextSnapped.carParkSpot.x, y: nextSnapped.carParkSpot.y }];
                  drv.parkFinalPos = { ...nextSnapped.carParkSpot };
                  drv.walkExitPos = { ...nextSnapped.walkPoint };
                  drv.autopilotTarget = {
                    x: nextSnapped.walkPoint.x,
                    y: nextSnapped.walkPoint.y,
                    label: nextLabel,
                    parkSpot: { ...nextSnapped.carParkSpot },
                    walkExit: { ...nextSnapped.walkPoint },
                  };
                  drv.destLabel = nextLabel;
                  activeDestMarkerRef.current = {
                    x: nextSnapped.walkPoint.x,
                    y: nextSnapped.walkPoint.y,
                    label: nextLabel,
                  };
                  autopilotExtraParcelIdRef.current = nextParcel.id;
                  ch.mode = 'auto_drive';
                  setCharModeHud('auto_drive');

                  showToast(
                    'ok',
                    `⚡ Autopilot EXTRA: Dostarczono paczkę ${targetParcel.code} (+${targetParcel.payoutPln} zł)! Nowa trasa -> ${nextNorm.locationLabel} (pozostało: ${remaining.length} szt.).`
                  );
                  return;
                } else {
                  autopilotExtraInPostRef.current = false;
                  setAutopilotExtraInPost(false);
                  autopilotExtraParcelIdRef.current = null;
                  showToast(
                    'ok',
                    `🎉 Autopilot EXTRA: Dostarczono WSZYSTKIE paczki InPost! Zarobiono łącznie +${formatPLN(
                      res.totalRoutePayoutPln
                    )}. Odbierz wypłatę na sortowni lub w menu.`
                  );
                }
              } else {
                autopilotExtraInPostRef.current = false;
                setAutopilotExtraInPost(false);
                autopilotExtraParcelIdRef.current = null;
              }
            }

            // Arrived smoothly at GPS destination — park cleanly and stay ready to step out or keep driving
            const parked = {
              x: drv.parkFinalPos.x,
              y: drv.parkFinalPos.y,
              angle: drv.parkFinalPos.angle,
            };
            drv.x = parked.x;
            drv.y = parked.y;
            drv.angle = parked.angle;
            drv.speed = 0;
            drv.speedKmh = 0;
            drv.gear = 'P';
            drv.braking = false;
            drv.reversing = false;
            drv.steerInput = 0;
            const arrivedLabel = drv.destLabel;
            const uberRideAtArrival = saveRef.current.uberDriver?.activeRide ?? null;
            const arrivedAtUberSpot =
              Boolean(uberRideAtArrival) &&
              Math.hypot(
                parked.x -
                  (uberRideAtArrival!.stage === 'to_pickup'
                    ? uberRideAtArrival!.pickupX
                    : uberRideAtArrival!.dropoffX),
                parked.y -
                  (uberRideAtArrival!.stage === 'to_pickup'
                    ? uberRideAtArrival!.pickupY
                    : uberRideAtArrival!.dropoffY)
              ) < 320;
            if (!arrivedAtUberSpot) {
              drv.destLabel = '';
              drv.autopilotTarget = null;
              activeDestMarkerRef.current = null;
            }
            ch.x = parked.x;
            ch.y = parked.y;
            ch.mode = 'manual_drive';
            setCharModeHud('manual_drive');

            let nextSave = consumeVehicleTripResources(
              saveRef.current,
              drv.carId,
              drv.distAccumPx,
              drivingStyleRef.current
            );
            drv.distAccumPx = 0;
            nextSave = updateParkedVehiclePos(nextSave, parked);
            onUpdateSaveRef.current(nextSave);
            playLiveSfx('door');
            showToast(
              'ok',
              arrivedAtUberSpot
                ? uberRideAtArrival!.stage === 'to_pickup'
                  ? `📍 Dotarłeś po pasażera ${uberRideAtArrival!.passengerName}! Kliknij „Odbierz pasażera” na pasku poniżej.`
                  : `📍 Dotarłeś do celu (${uberRideAtArrival!.dropoffName})! Kliknij „Zakończ kurs” na pasku poniżej.`
                : `📍 Zaparkowano pod celem: ${arrivedLabel}. Kliknij „Wysiądź” lub jedź dalej!`
            );
          }
        }

        // Sync smooth RPM, gear & live Web Audio engine roar with speedometer and active drive mode
        const throttleNow = !engineOnTick || pausedForModal
          ? 0
          : ch.mode === 'manual_drive'
            ? gasPressed
              ? 1
              : brakeRevPressed && drv.speed < -2
                ? 0.65
                : 0
            : drv.braking
              ? 0
              : drv.speedKmh > 6
                ? 0.55
                : 0.12;
        const effectiveDriveStyle: 'eco' | 'normal' | 'sport' =
          curBrandSysTick.hasDriveModes ? curBrandModeTick.style : 'normal';
        const targetTelemetry = estimateRealisticGearAndRpm({
          speedKmh: drv.speedKmh,
          gearbox: gearboxNowTick,
          engineRunning: engineOnTick,
          maxRpm: curBrandSysTick.maxRpm,
          isSportStyle: curBrandModeTick.style === 'sport',
          shiftRpmFactor: curBrandSysTick.hasDriveModes ? curBrandModeTick.shiftRpmFactor : undefined,
          throttle: throttleNow,
          driveStyle: effectiveDriveStyle,
        });
        const rpmRampRate = throttleNow > 0.08 ? 9.5 : 5.4;
        liveEngineRpmRef.current +=
          (targetTelemetry.rpm - liveEngineRpmRef.current) * Math.min(1, manualDt * rpmRampRate);
        liveEngineGearRef.current = {
          gearLabel: targetTelemetry.gearLabel,
          gearNum: targetTelemetry.gearNum,
          throttle: throttleNow,
        };
        if (activeCarNow) {
          const acousticProf = resolveVehicleAcousticProfile(activeCarNow);
          const ambientC = driveWeatherNow.temperatureC;
          const isPureEvThermal =
            acousticProf.category === 'ev' || acousticProf.id === 'moto_ev';
          const isHybridEvGlide =
            acousticProf.category === 'hybrid' && !carEngineAudio.isHybridIceActive();
          const rpmLoadFactor =
            clamp(liveEngineRpmRef.current / Math.max(4000, curBrandSysTick.maxRpm), 0, 1) * 0.55 +
            throttleNow * 0.65;
          if (engineOnTick) {
            const targetOpTemp = isPureEvThermal
              ? clamp(ambientC + 16 + rpmLoadFactor * 14, 24, 46)
              : isHybridEvGlide
                ? clamp(ambientC + 28, 36, 78)
                : acousticProf.category === 'diesel'
                  ? 89
                  : 90;
            const warmRate = isPureEvThermal
              ? 0.65
              : isHybridEvGlide
                ? -0.25
                : (acousticProf.category === 'diesel' ? 1.15 : 1.75) *
                  (0.65 + rpmLoadFactor * 1.45) *
                  (effectiveDriveStyle === 'sport' ? 1.2 : 1.0);
            if (warmRate >= 0 && engineTempRef.current < targetOpTemp) {
              engineTempRef.current = Math.min(targetOpTemp, engineTempRef.current + manualDt * warmRate);
            } else if (engineTempRef.current > targetOpTemp) {
              engineTempRef.current = Math.max(targetOpTemp, engineTempRef.current - manualDt * 0.35);
            }
          } else {
            const coolFloor = clamp(ambientC + 6, 8, 32);
            if (engineTempRef.current > coolFloor) {
              engineTempRef.current = Math.max(coolFloor, engineTempRef.current - manualDt * 0.45);
            }
          }
        }
        if (activeCarNow && modeRef.current === 'fullscreen' && !pausedForModal) {
          const audioViewMode: 'cockpit' | 'hood' | 'exterior' =
            sceneryCameraModeRef.current === 'cockpit_3d'
              ? vehicleCamRef.current.viewMode
              : 'exterior';
          carEngineAudio.update({
            car: activeCarNow,
            engineRunning: engineOnTick,
            speedKmh: drv.speedKmh,
            rpm: liveEngineRpmRef.current,
            maxRpm: curBrandSysTick.maxRpm,
            gearbox: gearboxNowTick,
            gearNum: targetTelemetry.gearNum,
            throttle: throttleNow,
            braking: drv.braking,
            driveStyle: effectiveDriveStyle,
            hasDriveModes: curBrandSysTick.hasDriveModes,
            exhaustFlapsOpen: exhaustFlapsOpenRef.current,
            inCockpit: sceneryCameraModeRef.current === 'cockpit_3d',
            viewMode: audioViewMode,
            windowsOpen: windowsOpenRef.current,
            inTunnel: isPointInAnyTunnel(drv.x, drv.y),
            inGarage: isPointInGarageOrServiceBay(drv.x, drv.y),
            engineTempC: engineTempRef.current,
            rainIntensity: driveWeatherNow.rainIntensity,
            radioActive: radioPlayingRef.current,
          });
        } else {
          carEngineAudio.silenceNow();
        }
      } else if (
        ch.mode !== 'in_uber' &&
        ch.mode !== 'in_bus' &&
        ch.mode !== 'in_train' &&
        ch.mode !== 'car_passenger'
      ) {
        carEngineAudio.silenceNow();
        // ========================
        // C. PEDESTRIAN MOVEMENT
        // ========================
        if (moveX !== 0 || moveY !== 0) {
          if (ch.mode === 'seated') {
            const seatHl = getHomeLayoutAtPoint(ch.x, ch.y) ?? activeHomeLayoutTick;
            ch.x = seatHl.couchApproachPos.x;
            ch.y = seatHl.couchApproachPos.y;
          }
          if (ch.mode !== 'waiting_uber') {
            ch.mode = 'free_roam';
            ch.waypoints = [];
            activeDestMarkerRef.current = null;
          }

          const len = Math.hypot(moveX, moveY);
          const intoxWalk = sNow.intoxicationLevel || 0;
          const walkSway = intoxWalk >= 30 ? Math.sin((simNowSec * 1000) / 210) * Math.min(0.45, intoxWalk / 170) : 0;
          const baseDirX = moveX / len;
          const baseDirY = moveY / len;
          const vx = (baseDirX - baseDirY * walkSway) * WALK_SPEED * manualDt;
          const vy = (baseDirY + baseDirX * walkSway) * WALK_SPEED * manualDt;

          const tryX = ch.x + vx;
          const tryY = ch.y + vy;
          if (isPrisonWorldNow) {
            if (!isPrisonPositionBlocked(tryX, ch.y, PLAYER_RADIUS)) {
              ch.x = tryX;
            }
            if (!isPrisonPositionBlocked(ch.x, tryY, PLAYER_RADIUS)) {
              ch.y = tryY;
            }
          } else {
            const blockedByPrisonDoorX = inPrisonNow && !isPointInsideHomeLayout(tryX, ch.y, activeHomeLayoutTick);
            if (
              !blockedByPrisonDoorX &&
              !isPositionBlocked(tryX, ch.y, PLAYER_RADIUS, parkedCarsRef.current, false, accessibleHomeIdsTick)
            ) {
              ch.x = tryX;
            }
            const blockedByPrisonDoorY = inPrisonNow && !isPointInsideHomeLayout(ch.x, tryY, activeHomeLayoutTick);
            if (
              !blockedByPrisonDoorY &&
              !isPositionBlocked(ch.x, tryY, PLAYER_RADIUS, parkedCarsRef.current, false, accessibleHomeIdsTick)
            ) {
              ch.y = tryY;
            }
          }

          const targetAngle = Math.atan2(vy, vx);
          let diff = targetAngle - ch.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const walkTurnRate = 14 - cannabisSmoothIntensityRef.current * 7.4;
          ch.angle += diff * Math.min(1, manualDt * walkTurnRate);
          ch.walkPhase += manualDt;
          ch.isMoving = true;
        } else if (
          !pausedForModal &&
          (ch.mode === 'auto_to_couch' ||
            ch.mode === 'auto_to_outside' ||
            ch.mode === 'auto_walk' ||
            ch.mode === 'waiting_uber' ||
            ch.mode === 'auto_to_car')
        ) {
          const nextWp = ch.waypoints[0];
          if (!nextWp) {
            if (ch.mode === 'auto_to_couch') {
              const arrivedHl = getHomeLayoutAtPoint(ch.x, ch.y) ?? activeHomeLayoutTick;
              ch.mode = 'seated';
              ch.x = arrivedHl.couchSeatPos.x;
              ch.y = arrivedHl.couchSeatPos.y;
              ch.angle = Math.PI / 2;
            } else if (ch.mode === 'auto_to_car') {
              ch.mode = 'auto_drive';
              const autoCar = activeOwnedCarRef.current;
              const nextAutoLights: 'off' | 'drl' | 'low' =
                autoCar && getCarAdasCapabilities(autoCar).hasAutoLights ? 'low' : 'off';
              headlightsModeRef.current = nextAutoLights;
              setHeadlightsMode(nextAutoLights);
              playLiveSfx('engine');
            } else if (ch.mode !== 'waiting_uber') {
              ch.mode = 'free_roam';
              activeDestMarkerRef.current = null;
            }
            ch.isMoving = false;
          } else {
            const dx = nextWp.x - ch.x;
            const dy = nextWp.y - ch.y;
            const dist = Math.hypot(dx, dy);
            if (dist <= 6) {
              ch.x = nextWp.x;
              ch.y = nextWp.y;
              ch.waypoints.shift();
            } else {
              const stepDist = Math.min(dist, WALK_SPEED * dt);
              const intoxWalk = sNow.intoxicationLevel || 0;
              const walkSway =
                intoxWalk >= 30 && ch.mode === 'auto_walk'
                  ? Math.sin(nowMs / 210) * Math.min(0.4, intoxWalk / 180)
                  : 0;
              const ux = dx / dist;
              const uy = dy / dist;
              const nx = ch.x + (ux - uy * walkSway) * stepDist;
              const ny = ch.y + (uy + ux * walkSway) * stepDist;
              if (isPrisonWorldNow) {
                let movedPrison = false;
                if (!isPrisonPositionBlocked(nx, ch.y, PLAYER_RADIUS)) {
                  ch.x = nx;
                  movedPrison = true;
                }
                if (!isPrisonPositionBlocked(ch.x, ny, PLAYER_RADIUS)) {
                  ch.y = ny;
                  movedPrison = true;
                }
                if (!movedPrison) {
                  ch.waypoints = [];
                  ch.mode = 'free_roam';
                }
              } else {
                const ignoreSofa = ch.mode === 'auto_to_couch' && ch.waypoints.length <= 1;
                if (!isPositionBlocked(nx, ny, PLAYER_RADIUS, parkedCarsRef.current, ignoreSofa, accessibleHomeIdsTick)) {
                  ch.x = nx;
                  ch.y = ny;
                } else {
                  // Step smoothly around parked car without deadlocking long auto-walks
                  ch.x = nx;
                  ch.y = ny;
                }
              }
              const targetAngle = Math.atan2(dy, dx);
              let diff = targetAngle - ch.angle;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              const autoWalkTurnRate = 14 - cannabisSmoothIntensityRef.current * 7.4;
              ch.angle += diff * Math.min(1, dt * autoWalkTurnRate);
              ch.walkPhase += dt;
              ch.isMoving = true;
            }
          }
        } else {
          ch.isMoving = false;
        }
      }

      // Pleasant surface-aware footsteps synchronized with walking cadence
      if (
        ch.isMoving &&
        ch.mode !== 'manual_drive' &&
        ch.mode !== 'auto_drive' &&
        ch.mode !== 'in_uber' &&
        ch.mode !== 'in_bus' &&
        ch.mode !== 'in_train' &&
        ch.mode !== 'car_passenger'
      ) {
        const stepInterval = sNow.isRidingBikeInLive ? 0.52 : 0.33;
        if (ch.walkPhase - lastFootstepPhaseRef.current >= stepInterval) {
          lastFootstepPhaseRef.current = ch.walkPhase;
          const insideNowForStep =
            Boolean(enteredHomeLayoutRef.current) || Boolean(activeInteriorBuildingRef.current);
          playFootstepSfx(ch.x, ch.y, insideNowForStep);
        }
      } else {
        lastFootstepPhaseRef.current = ch.walkPhase;
      }

      // ========================
      // D. DOOR SWING & INSIDE/OUTSIDE (ALL 18 PROPERTIES + DOM RODZICÓW)
      // ========================
      let nearDoorLayoutNow: HomeWorldLayout | null = null;
      if (!isPrisonWorldNow) {
        let bestDoorDist = 58;
        for (const hl of getAllHomeLayouts()) {
          const dDoor = Math.hypot(ch.x - hl.doorX, ch.y - hl.doorY);
          if (dDoor < bestDoorDist) {
            bestDoorDist = dDoor;
            nearDoorLayoutNow = hl;
          }
        }
        nearbyHomeDoorwayIdRef.current = nearDoorLayoutNow?.buildingId ?? null;
        const shouldOpenDoor =
          !inPrisonNow &&
          ch.mode !== 'in_uber' &&
          ch.mode !== 'in_bus' &&
          ch.mode !== 'in_train' &&
          ch.mode !== 'auto_drive' &&
          ch.mode !== 'manual_drive' &&
          Boolean(nearDoorLayoutNow && accessibleHomeIdsTick.has(nearDoorLayoutNow.buildingId));
        const prevDoorOpen = ch.doorAngle > 0.35;
        ch.doorAngle += ((shouldOpenDoor ? 1 : 0) - ch.doorAngle) * Math.min(1, dt * 10);
        if (!prevDoorOpen && ch.doorAngle > 0.35) {
          playLiveSfx('door_open');
        } else if (prevDoorOpen && ch.doorAngle <= 0.35) {
          playLiveSfx('door_close');
        }
      } else {
        nearbyHomeDoorwayIdRef.current = null;
      }

      const rawEnteredHome =
        !isPrisonWorldNow &&
        ch.mode !== 'auto_drive' &&
        ch.mode !== 'manual_drive' &&
        ch.mode !== 'in_bus' &&
        ch.mode !== 'in_train'
          ? getHomeLayoutAtPoint(ch.x, ch.y)
          : null;

      if (
        rawEnteredHome &&
        (isPlayerHomeless(sNow) || !accessibleHomeIdsTick.has(rawEnteredHome.buildingId))
      ) {
        ch.x = rawEnteredHome.doorOutsidePos.x;
        ch.y =
          rawEnteredHome.doorOutsidePos.y +
          (rawEnteredHome.doorSide === 'south' ? 10 : -10);
        ch.waypoints = [];
        ch.mode = 'free_roam';
        setCharModeHud('free_roam');
        setOpenBedSleepModal(false);
        setOpenFridgeModal(false);
        setOpenUnderBedModal(false);
        setOpenHomeTableModal(false);
        if (nowMs - lastHomelessDoorToastRef.current > 3500) {
          lastHomelessDoorToastRef.current = nowMs;
          showToast(
            'err',
            isPlayerHomeless(sNow)
              ? '⚠️ Masz status BEZDOMNY — nie masz dostępu do domu! Wynajmij lub kup mieszkanie w Domy.pl, albo prześpij się w aucie lub hotelu.'
              : rawEnteredHome.isParentsHome
                ? '🚫 Rodzice nie wpuszczają Cię do środka (niskie zaufanie lub zakaz).'
                : `🔒 ${rawEnteredHome.shortName} jest zamknięte — musisz je najpierw kupić lub wynająć.`
          );
        }
      }

      const validEnteredHome =
        rawEnteredHome && !isPlayerHomeless(sNow) && accessibleHomeIdsTick.has(rawEnteredHome.buildingId)
          ? rawEnteredHome
          : null;
      const isNowInside = Boolean(validEnteredHome);
      if ((validEnteredHome?.buildingId ?? null) !== (enteredHomeLayoutRef.current?.buildingId ?? null)) {
        enteredHomeLayoutRef.current = validEnteredHome;
        setEnteredHomeLayoutState(validEnteredHome);
      }
      if (!isPrisonWorldNow && isNowInside !== wasInsideRef.current) {
        wasInsideRef.current = isNowInside;
        parkedCarsRef.current = rotateLiveParkedCars(
          parkedCarsRef.current,
          sNow.currentDate,
          nowMs,
          activeBreakInCar?.id ?? null,
          sNow.currentTimeMinutes
        );
      }

      // Real walkable city building interiors (Żabki, Kasyno, NBP, Sklepy, Szpital, Policja, Restauracje, itp.)
      const enteredBldNow =
        !isPrisonWorldNow &&
        !isNowInside &&
        ch.mode !== 'auto_drive' &&
        ch.mode !== 'manual_drive' &&
        ch.mode !== 'in_uber' &&
        ch.mode !== 'in_bus' &&
        ch.mode !== 'in_train' &&
        ch.mode !== 'car_passenger'
          ? getEnterableBuildingAtPoint(ch.x, ch.y)
          : null;
      if ((enteredBldNow?.id ?? null) !== (activeInteriorBuildingRef.current?.id ?? null)) {
        playLiveSfx(enteredBldNow ? 'shop_bell' : 'door_close');
        activeInteriorBuildingRef.current = enteredBldNow;
        setActiveInteriorBuilding(enteredBldNow);
      }

      const mordRoomNow =
        enteredBldNow?.id === 'mord_center' ? getMordInteriorRoomAtPoint(ch.x, ch.y) : null;
      if ((mordRoomNow?.id ?? null) !== (activeMordRoomRef.current?.id ?? null)) {
        activeMordRoomRef.current = mordRoomNow;
        setActiveMordRoom(mordRoomNow);
      }

      const clinicRoomNow =
        enteredBldNow?.id === 'clinic' ? getClinicInteriorRoomAtPoint(ch.x, ch.y) : null;
      if ((clinicRoomNow?.id ?? null) !== (activeClinicRoomRef.current?.id ?? null)) {
        activeClinicRoomRef.current = clinicRoomNow;
        setActiveClinicRoom(clinicRoomNow);
      }

      const policeRoomNow =
        enteredBldNow?.id === 'police_station' ? getPoliceInteriorRoomAtPoint(ch.x, ch.y) : null;
      if ((policeRoomNow?.id ?? null) !== (activePoliceRoomRef.current?.id ?? null)) {
        activePoliceRoomRef.current = policeRoomNow;
        setActivePoliceRoom(policeRoomNow);
      }

      const nearDoorBldNow =
        !isPrisonWorldNow &&
        !isNowInside &&
        !enteredBldNow &&
        ch.mode !== 'auto_drive' &&
        ch.mode !== 'manual_drive' &&
        ch.mode !== 'in_uber' &&
        ch.mode !== 'in_bus' &&
        ch.mode !== 'in_train' &&
        ch.mode !== 'car_passenger'
          ? getNearbyEnterableDoorway(ch.x, ch.y, 64)
          : null;
      if ((nearDoorBldNow?.id ?? null) !== (nearbyDoorwayBuildingRef.current?.id ?? null)) {
        if (nearDoorBldNow) playLiveSfx('door_open');
        nearbyDoorwayBuildingRef.current = nearDoorBldNow;
        setNearbyDoorwayBuilding(nearDoorBldNow);
      }

      // Station <-> Platform walkable passage detector (works from inside station hall AND outside on platform)
      const nearPlatformDoorNow =
        !isPrisonWorldNow &&
        !isNowInside &&
        ch.mode !== 'auto_drive' &&
        ch.mode !== 'manual_drive' &&
        ch.mode !== 'in_uber' &&
        ch.mode !== 'in_bus' &&
        ch.mode !== 'in_train' &&
        ch.mode !== 'car_passenger'
          ? getNearbyPlatformDoorway(ch.x, ch.y, 72)
          : null;
      if ((nearPlatformDoorNow?.id ?? null) !== (nearbyPlatformDoorwayRef.current?.id ?? null)) {
        nearbyPlatformDoorwayRef.current = nearPlatformDoorNow;
        setNearbyPlatformDoorway(nearPlatformDoorNow);
      }

      const isInsideAnyBuildingNow = isNowInside || Boolean(enteredBldNow);

      // ========================
      // E. POLICE PATROL (WANTED, DUI, DRUG DRIVING, STOLEN CAR, STRICT PEDESTRIAN SEARCH + ALLEY STEALTH!)
      // ========================
      const patrol = policePatrolRef.current;
      const isDrivingNow = ch.mode === 'manual_drive' || ch.mode === 'auto_drive';
      const hiddenAlleyNow =
        !isDrivingNow &&
        !isInsideAnyBuildingNow &&
        !isPrisonWorldNow &&
        ch.mode !== 'in_uber' &&
        ch.mode !== 'in_bus' &&
        ch.mode !== 'in_train' &&
        ch.mode !== 'car_passenger'
          ? getActiveHidingAlley(ch.x, ch.y)
          : null;
      const isHiddenInAlleyNow = Boolean(hiddenAlleyNow);
      const distToRoadNow = getDistanceToNearestRoad(ch.x, ch.y);
      const isFarFromRoadNow =
        !isDrivingNow &&
        !isInsideAnyBuildingNow &&
        !isPrisonWorldNow &&
        ch.mode !== 'in_uber' &&
        ch.mode !== 'in_bus' &&
        ch.mode !== 'in_train' &&
        ch.mode !== 'car_passenger' &&
        isPointFarFromRoad(ch.x, ch.y);
      const subNow = getSubstancesState(sNow);
      const isCannabisFarFromRoadNow = isFarFromRoadNow && subNow.cannabisPhaseMinutesLeft > 0;
      const currentDriveKmh = activeDriveRef.current ? activeDriveRef.current.speedKmh : 0;
      const roadZoneNow = getRoadZoneInfoAtPoint(
        activeDriveRef.current?.x ?? ch.x,
        activeDriveRef.current?.y ?? ch.y
      );
      const currentStreetName = roadZoneNow.roadName;
      const isSpeedingInCity = isDrivingNow && currentDriveKmh >= roadZoneNow.speedLimitKmh + 5;
      const lightingNow = getDayNightLighting(sNow.currentTimeMinutes);
      const inCityTunnelNow =
        isDrivingNow && activeDriveRef.current
          ? isPointInCityTunnel(activeDriveRef.current.x, activeDriveRef.current.y)
          : false;
      inCityTunnelRef.current = inCityTunnelNow;
      const lightsModeNow = headlightsModeRef.current;
      const missingLightsContext: 'tunnel' | 'night' | 'day' | null = !isDrivingNow
        ? null
        : inCityTunnelNow && lightsModeNow !== 'low'
          ? 'tunnel'
          : lightingNow.phase !== 'day' && lightsModeNow !== 'low'
            ? 'night'
            : lightingNow.phase === 'day' && !inCityTunnelNow && lightsModeNow === 'off'
              ? 'day'
              : null;
      const isMissingLights = missingLightsContext !== null && currentDriveKmh > 12;
      const isMissingAc =
        isDrivingNow &&
        Boolean(
          activeOwnedCarRef.current &&
            !activeOwnedCarRef.current.isStolenUnregistered &&
            !activeOwnedCarRef.current.acPolicyActive
        );
      const impairedDriveRisk = isDrivingNow
        ? getDrivingImpairedPatrolCheckRisk(sNow, Math.max(50, currentDriveKmh))
        : null;
      const isDuiDriving =
        Boolean(impairedDriveRisk) &&
        impairedDriveRisk!.activeStopReason === 'dui' &&
        impairedDriveRisk!.alcoholStopChance > 0;
      const isDrugDriving =
        Boolean(impairedDriveRisk) &&
        impairedDriveRisk!.activeStopReason === 'drug_dui' &&
        impairedDriveRisk!.drugStopChance > 0;
      const isDuiCycling =
        !isDrivingNow &&
        !isInsideAnyBuildingNow &&
        !isHiddenInAlleyNow &&
        Boolean(sNow.isRidingBikeInLive) &&
        (sNow.intoxicationLevel || 0) >= 20;
      const osintMods = getPoliceSurveillanceModifiers(sNow);
      const isDrivingStolen =
        isDrivingNow &&
        Boolean(activeOwnedCarRef.current?.isStolenUnregistered) &&
        (!activeOwnedCarRef.current?.idlingShopTheftOrigin ||
          Boolean(activeOwnedCarRef.current.stolenReportedToPolice) ||
          Boolean(activeOwnedCarRef.current.idlingShopTheftOrigin.ownerNoticeTriggered));
      const isNonHomologatedRoadDrive =
        isDrivingNow &&
        Boolean(
          activeOwnedCarRef.current?.motoSpec &&
            !activeOwnedCarRef.current.motoSpec.hasHomologation &&
            activeDriveRef.current &&
            isPointOnPavedSurface(activeDriveRef.current.x, activeDriveRef.current.y)
        );
      const isUnlicensedCityDrive = isDrivingNow && !sNow.hasDrivingLicense;
      const isWantedOutside =
        !inPrisonNow && legalNow.status === 'POSZUKIWANY' && !isInsideAnyBuildingNow && !isHiddenInAlleyNow;
      const pedSearch =
        !isDrivingNow && !isInsideAnyBuildingNow && !isPrisonWorldNow && !isHiddenInAlleyNow && ch.mode !== 'in_uber' && ch.mode !== 'in_bus'
          ? evaluatePedestrianPoliceSearch(sNow)
          : { allowed: false, triggerCode: null, reasonLabel: '' };
      const patrolThreatActive =
        !isPrisonWorldNow &&
        !isHiddenInAlleyNow &&
        (isWantedOutside ||
          isSpeedingInCity ||
          isMissingLights ||
          isMissingAc ||
          isDuiDriving ||
          isDrugDriving ||
          isDuiCycling ||
          isDrivingStolen ||
          isNonHomologatedRoadDrive ||
          isUnlicensedCityDrive ||
          pedSearch.allowed);

      const isOutsideCityNow = roadZoneNow.zoneId !== 'city' && roadZoneNow.zoneId !== 'east_city';
      const cityStopChanceMult = isOutsideCityNow ? 1 : 0.58;
      const getNextPatrolDelaySec = (outsideCity: boolean, threatActive: boolean): number => {
        if (!outsideCity) {
          // Reduced police patrol frequency inside cities (Main City & Nowe Miasto)
          if (isDuiDriving || isDrugDriving || isWantedOutside) {
            return (15 + Math.random() * 12) * osintMods.patrolCooldownMultiplier;
          }
          return (28 + Math.random() * 20) * osintMods.patrolCooldownMultiplier;
        }
        if (!threatActive) {
          // Occasional ambient patrol outside the city (~38-66s)
          return (38 + Math.random() * 28) * osintMods.patrolCooldownMultiplier;
        }
        if (isDuiDriving || isDrugDriving || isWantedOutside) {
          return (18 + Math.random() * 14) * osintMods.patrolCooldownMultiplier;
        }
        return (26 + Math.random() * 22) * osintMods.patrolCooldownMultiplier;
      };

      if (!wasOutsideCityRef.current && isOutsideCityNow && !patrol.active) {
        patrol.nextSpawnInSec = Math.max(
          patrol.nextSpawnInSec,
          (patrolThreatActive ? 20 : 34) + Math.random() * 18
        );
      }
      wasOutsideCityRef.current = isOutsideCityNow;

      const canAmbientOutsidePatrolSpawn =
        isOutsideCityNow &&
        !isPrisonWorldNow &&
        !isInsideAnyBuildingNow &&
        !isHiddenInAlleyNow &&
        !isFarFromRoadNow &&
        !isCannabisFarFromRoadNow &&
        ch.mode !== 'seated' &&
        ch.mode !== 'in_uber' &&
        ch.mode !== 'in_bus';

      const activeIntercept = policeInterceptRef.current;
      if (activeIntercept) {
        const curDrv = activeDriveRef.current;
        if (!curDrv || !isDrivingNow) {
          policeInterceptRef.current = null;
          setPoliceInterceptHud(null);
          patrol.active = false;
          patrol.sirenActive = false;
          patrol.customAngle = undefined;
          patrol.interceptStatusText = undefined;
        } else if (activeIntercept.phase === 'slow_mo_decision') {
          const offsetPx = activeIntercept.positionMode === 'behind' ? -104 : 114;
          const targetX = clamp(curDrv.x + Math.cos(curDrv.angle) * offsetPx, 36, WORLD_W - 44);
          const targetY = clamp(curDrv.y + Math.sin(curDrv.angle) * offsetPx, 52, WORLD_H - 44);
          patrol.active = true;
          patrol.sirenActive = true;
          patrol.interceptStatusText = '🚨 POLICJA · STOP!';
          patrol.customAngle = curDrv.angle;
          if (!isVehiclePositionBlocked(targetX, targetY, 18)) {
            const blend = Math.min(1, dt * 11);
            patrol.x += (targetX - patrol.x) * blend;
            patrol.y += (targetY - patrol.y) * blend;
          }
          if (hudSyncDt > 0) {
            activeIntercept.decisionSecondsLeft = Math.max(
              0,
              activeIntercept.decisionSecondsLeft - hudSyncDt
            );
            if (activeIntercept.decisionSecondsLeft <= 0) {
              handleInterceptPullOverRef.current();
            } else if (nowMs - lastInterceptHudSyncMsRef.current > 70) {
              lastInterceptHudSyncMsRef.current = nowMs;
              syncInterceptHudNow(activeIntercept, curDrv.speedKmh);
            }
          }
        } else if (activeIntercept.phase === 'pulling_over') {
          activeIntercept.pullOverElapsedSec += dt;
          const decel = 380 * dt;
          if (Math.abs(curDrv.speed) <= decel) curDrv.speed = 0;
          else curDrv.speed -= Math.sign(curDrv.speed) * decel;
          curDrv.braking = Math.abs(curDrv.speed) > 4;
          curDrv.speedKmh = Math.round(Math.abs(curDrv.speed) * DRIVE_PX_TO_KMH);

          const parkOffset = activeIntercept.positionMode === 'behind' ? -92 : 106;
          const targetX = clamp(curDrv.x + Math.cos(curDrv.angle) * parkOffset, 36, WORLD_W - 44);
          const targetY = clamp(curDrv.y + Math.sin(curDrv.angle) * parkOffset, 52, WORLD_H - 44);
          patrol.active = true;
          patrol.sirenActive = true;
          patrol.interceptStatusText = '🚨 ZATRZYMANIE';
          patrol.customAngle = curDrv.angle;
          if (!isVehiclePositionBlocked(targetX, targetY, 18)) {
            const blend = Math.min(1, dt * 5.2);
            patrol.x += (targetX - patrol.x) * blend;
            patrol.y += (targetY - patrol.y) * blend;
          }

          if (Math.abs(curDrv.speed) <= 6 || activeIntercept.pullOverElapsedSec >= 1.25) {
            curDrv.speed = 0;
            curDrv.speedKmh = 0;
            curDrv.braking = false;
            const stopCtx: ActivePoliceStopContext = {
              ...activeIntercept.stopCtx,
              carX: curDrv.x,
              carY: curDrv.y,
              carAngle: curDrv.angle,
            };
            policeInterceptRef.current = null;
            setPoliceInterceptHud(null);
            patrol.cooldownUntilMs = nowMs + 35000;
            patrol.nextSpawnInSec = getNextPatrolDelaySec(isOutsideCityNow, patrolThreatActive);
            setActivePoliceStop(stopCtx);
          }
        } else if (activeIntercept.phase === 'chasing') {
          activeIntercept.chaseElapsedSec += dt;
          patrol.active = true;
          patrol.sirenActive = true;
          patrol.interceptStatusText = '🚨 POŚCIG!';

          const dxP = curDrv.x - patrol.x;
          const dyP = curDrv.y - patrol.y;
          const distPx = Math.hypot(dxP, dyP);
          const wantedLv = legalNow.wantedLevel || 0;
          const chaseTopSpeedPx = clamp(470 + wantedLv * 30, 470, 660);
          const desiredTargetSpeed =
            activeIntercept.chaseElapsedSec < 0.9
              ? Math.min(chaseTopSpeedPx, Math.max(200, Math.abs(curDrv.speed) * 0.78))
              : distPx > 120
                ? chaseTopSpeedPx
                : clamp(Math.max(145, Math.abs(curDrv.speed) + 45), 145, chaseTopSpeedPx);
          patrol.speed += (desiredTargetSpeed - patrol.speed) * Math.min(1, dt * 3.1);

          const desiredAng = Math.atan2(dyP, dxP);
          const curAng =
            patrol.customAngle ??
            (patrol.axis === 'ns'
              ? patrol.lane === 0
                ? -Math.PI / 2
                : Math.PI / 2
              : patrol.lane === 0
                ? Math.PI
                : 0);
          let angDiff = desiredAng - curAng;
          while (angDiff > Math.PI) angDiff -= Math.PI * 2;
          while (angDiff < -Math.PI) angDiff += Math.PI * 2;
          const nextAng = curAng + angDiff * Math.min(1, dt * 4.4);
          patrol.customAngle = nextAng;

          const pStep = patrol.speed * dt;
          const stepX = Math.cos(nextAng) * pStep;
          const stepY = Math.sin(nextAng) * pStep;
          const pWasBlocked = isVehiclePositionBlocked(patrol.x, patrol.y, 18);
          if (!isVehiclePositionBlocked(patrol.x + stepX, patrol.y, 18) || pWasBlocked) {
            patrol.x = clamp(patrol.x + stepX, 24, WORLD_W - 44);
          }
          if (!isVehiclePositionBlocked(patrol.x, patrol.y + stepY, 18) || pWasBlocked) {
            patrol.y = clamp(patrol.y + stepY, 48, WORLD_H - 44);
          }

          const newDistPx = Math.hypot(curDrv.x - patrol.x, curDrv.y - patrol.y);
          const ESCAPE_INSTANT_DIST_PX = 940;
          const ESCAPE_PULL_AWAY_DIST_PX = 440;
          if (newDistPx >= ESCAPE_PULL_AWAY_DIST_PX) {
            activeIntercept.escapeHoldSec = Math.min(
              3.2,
              activeIntercept.escapeHoldSec + dt * (newDistPx >= 660 ? 1.55 : 0.85)
            );
          } else {
            activeIntercept.escapeHoldSec = Math.max(0, activeIntercept.escapeHoldSec - dt * 0.9);
          }
          const distRatio = clamp((newDistPx - 140) / (ESCAPE_INSTANT_DIST_PX - 140), 0, 1);
          const holdRatio = clamp(activeIntercept.escapeHoldSec / 3.2, 0, 1);
          activeIntercept.chaseDistanceM = Math.max(3, Math.round(newDistPx * 0.45));
          activeIntercept.escapeProgressPct = Math.round(
            clamp(Math.max(distRatio * 0.88, holdRatio), 0, 1) * 100
          );

          if (newDistPx >= ESCAPE_INSTANT_DIST_PX || activeIntercept.escapeHoldSec >= 3.2) {
            const escRes = resolveInteractiveTrafficStop(saveRef.current, {
              carId: activeIntercept.stopCtx.carId,
              reason: activeIntercept.stopCtx.reason,
              outcome: 'escape_success',
              attitude: 'escape',
              documentAction: 'none',
              meta: {
                speedKmh: activeIntercept.stopCtx.speedKmh,
                speedLimitKmh: activeIntercept.stopCtx.speedLimitKmh,
                inBuiltUpArea: activeIntercept.stopCtx.inBuiltUpArea,
                lightingContext: activeIntercept.stopCtx.lightingContext,
                locationLabel: activeIntercept.stopCtx.locationLabel,
              },
            });
            onUpdateSaveRef.current(escRes.nextState);
            policeInterceptRef.current = null;
            setPoliceInterceptHud(null);
            patrol.active = false;
            patrol.sirenActive = false;
            patrol.customAngle = undefined;
            patrol.interceptStatusText = undefined;
            patrol.cooldownUntilMs = nowMs + 42000;
            patrol.nextSpawnInSec = getNextPatrolDelaySec(isOutsideCityNow, patrolThreatActive);
            playLiveSfx('success');
            showToast('ok', escRes.message);
          } else if (
            activeIntercept.chaseElapsedSec > 2.4 &&
            newDistPx < 76 &&
            curDrv.speedKmh < 42
          ) {
            activeIntercept.pinTimerSec += dt;
            if (activeIntercept.pinTimerSec >= 1.35) {
              curDrv.speed = 0;
              curDrv.speedKmh = 0;
              curDrv.braking = false;
              const caughtCtx: ActivePoliceStopContext = {
                ...activeIntercept.stopCtx,
                carX: curDrv.x,
                carY: curDrv.y,
                carAngle: curDrv.angle,
                initialEscapeFailed: true,
              };
              policeInterceptRef.current = null;
              setPoliceInterceptHud(null);
              patrol.sirenActive = true;
              patrol.interceptStatusText = '🚨 ZABLOKOWANO!';
              patrol.cooldownUntilMs = nowMs + 42000;
              patrol.nextSpawnInSec = getNextPatrolDelaySec(isOutsideCityNow, patrolThreatActive);
              playLiveSfx('alarm');
              setActivePoliceStop(caughtCtx);
            } else if (hudSyncDt > 0 && nowMs - lastInterceptHudSyncMsRef.current > 70) {
              lastInterceptHudSyncMsRef.current = nowMs;
              syncInterceptHudNow(activeIntercept, curDrv.speedKmh);
            }
          } else {
            activeIntercept.pinTimerSec = Math.max(0, activeIntercept.pinTimerSec - dt * 1.4);
            if (hudSyncDt > 0 && nowMs - lastInterceptHudSyncMsRef.current > 70) {
              lastInterceptHudSyncMsRef.current = nowMs;
              syncInterceptHudNow(activeIntercept, curDrv.speedKmh);
            }
          }
        }
      } else if (patrol.active) {
        const dir = patrol.lane === 0 ? -1 : 1;
        const distToPlayerPatrol = Math.hypot(patrol.x - ch.x, patrol.y - ch.y);
        const onFastHighway =
          patrol.y >= A2_Y_TOP - 30 ||
          (patrol.x >= S7_X_LEFT - 20 && patrol.x <= S7_X_RIGHT + 20) ||
          (patrol.x >= S5_RECT.x - 10 && patrol.x <= S5_RECT.x + S5_RECT.w + 10 && patrol.y >= S5_RECT.y) ||
          (patrol.x >= S8_X_LEFT && patrol.x <= S8_X_RIGHT && patrol.y >= S8_Y_TOP - 30 && patrol.y <= S8_Y_BOTTOM + 30);
        const baseCruise = onFastHighway ? 350 : isOutsideCityNow ? 210 : 168;
        const targetSpeed =
          patrolThreatActive && distToPlayerPatrol < 300
            ? Math.max(124, baseCruise * 0.72)
            : baseCruise;
        patrol.speed += (targetSpeed - patrol.speed) * Math.min(1, dt * 4);
        if (patrol.axis === 'ns') {
          patrol.y += dir * patrol.speed * dt;
        } else {
          patrol.x += dir * patrol.speed * dt;
        }

        const triggerInteractiveDrivingStop = (
          curDrv: ActiveCarDriveState,
          reason: ActivePoliceStopContext['reason'],
          extra?: {
            speedKmh?: number;
            speedLimitKmh?: number;
            inBuiltUpArea?: boolean;
            lightingContext?: 'day' | 'night' | 'tunnel';
            locationLabel?: string;
          }
        ) => {
          if (activePoliceStopRef.current || policeInterceptRef.current) return;
          patrol.cooldownUntilMs = nowMs + 35000;
          patrol.nextSpawnInSec = getNextPatrolDelaySec(isOutsideCityNow, patrolThreatActive);
          startLivePoliceInterceptRef.current(curDrv, reason, extra, 'patrol');
        };

        if (patrolThreatActive && nowMs >= patrol.cooldownUntilMs && !activePoliceStopRef.current && !policeInterceptRef.current) {
          const dxP = Math.abs(patrol.x - ch.x);
          const distP = Math.hypot(patrol.x - ch.x, patrol.y - ch.y);
          const nextPassCooldownMs = isOutsideCityNow ? 15000 : 26000;

          if (isDuiDriving && distP < 155 && activeDriveRef.current && impairedDriveRisk) {
            patrol.cooldownUntilMs = nowMs + nextPassCooldownMs;
            if (Math.random() < impairedDriveRisk.alcoholStopChance * (isOutsideCityNow ? 1 : 0.78)) {
              triggerInteractiveDrivingStop(activeDriveRef.current, 'dui', {
                speedKmh: Math.max(45, currentDriveKmh),
                locationLabel: currentStreetName,
              });
            }
          } else if (isDrugDriving && distP < 155 && activeDriveRef.current && impairedDriveRisk) {
            patrol.cooldownUntilMs = nowMs + nextPassCooldownMs;
            if (Math.random() < impairedDriveRisk.drugStopChance * (isOutsideCityNow ? 1 : 0.78)) {
              triggerInteractiveDrivingStop(activeDriveRef.current, 'drug_dui', {
                speedKmh: Math.max(45, currentDriveKmh),
                locationLabel: currentStreetName,
              });
            }
          } else if (isSpeedingInCity && distP < 170 && activeDriveRef.current) {
            patrol.cooldownUntilMs = nowMs + nextPassCooldownMs;
            const overSpeed = Math.max(1, currentDriveKmh - roadZoneNow.speedLimitKmh);
            const speedStopChance = isOutsideCityNow
              ? clamp(0.44 + overSpeed * 0.012, 0.44, 0.95)
              : clamp(0.24 + overSpeed * 0.009, 0.24, 0.78);
            if (Math.random() < speedStopChance) {
              triggerInteractiveDrivingStop(activeDriveRef.current, 'speeding', {
                speedKmh: currentDriveKmh,
                speedLimitKmh: roadZoneNow.speedLimitKmh,
                inBuiltUpArea: roadZoneNow.inBuiltUpArea,
                locationLabel: `${roadZoneNow.roadName} (limit ${roadZoneNow.speedLimitKmh} km/h)`,
              });
            }
          } else if (isMissingLights && missingLightsContext && distP < 165 && activeDriveRef.current) {
            patrol.cooldownUntilMs = nowMs + nextPassCooldownMs;
            const baseLightChance =
              missingLightsContext === 'tunnel' ? 0.75 : missingLightsContext === 'night' ? 0.58 : 0.36;
            if (Math.random() < baseLightChance * cityStopChanceMult) {
              triggerInteractiveDrivingStop(activeDriveRef.current, 'no_lights', {
                speedKmh: Math.max(30, currentDriveKmh),
                lightingContext: missingLightsContext,
                locationLabel:
                  missingLightsContext === 'tunnel'
                    ? 'Tunel Miejski (Bulwar Południowy)'
                    : currentStreetName,
              });
            }
          } else if (isDuiCycling && distP < 125) {
            patrol.active = false;
            patrol.cooldownUntilMs = nowMs + nextPassCooldownMs;
            playLiveSfx('alarm');
            const bikeDuiRes = triggerBikeDuiPoliceStop(saveRef.current, {
              locationLabel: `${currentStreetName} / Ścieżka rowerowa`,
            });
            onUpdateSaveRef.current(bikeDuiRes.nextState);
            showToast('err', bikeDuiRes.message);
          } else if (isDrivingStolen && !isWantedOutside && distP < 140 && activeDriveRef.current) {
            patrol.cooldownUntilMs = nowMs + nextPassCooldownMs;
            if (Math.random() < (isOutsideCityNow ? 0.85 : 0.6)) {
              triggerInteractiveDrivingStop(activeDriveRef.current, 'stolen', {
                speedKmh: Math.max(40, currentDriveKmh),
                locationLabel: currentStreetName,
              });
            }
          } else if (isNonHomologatedRoadDrive && distP < 150 && activeDriveRef.current) {
            patrol.cooldownUntilMs = nowMs + nextPassCooldownMs;
            if (Math.random() < (isOutsideCityNow ? 0.55 : 0.42)) {
              triggerInteractiveDrivingStop(activeDriveRef.current, 'no_ac', {
                speedKmh: Math.max(30, currentDriveKmh),
                locationLabel: `${currentStreetName} (brak homologacji drogowej!)`,
              });
            }
          } else if (isUnlicensedCityDrive && distP < 140 && activeDriveRef.current) {
            patrol.cooldownUntilMs = nowMs + nextPassCooldownMs;
            const unlicensedStopProb = isOutsideCityNow
              ? 0.26 + osintMods.roadCheckBonusProb * 0.5
              : 0.14 + osintMods.roadCheckBonusProb * 0.35;
            if (Math.random() < unlicensedStopProb) {
              triggerInteractiveDrivingStop(activeDriveRef.current, 'no_license', {
                speedKmh: Math.max(40, currentDriveKmh),
                locationLabel: currentStreetName,
              });
            }
          } else if (isMissingAc && distP < 150 && activeDriveRef.current) {
            patrol.cooldownUntilMs = nowMs + nextPassCooldownMs;
            if (Math.random() < (isOutsideCityNow ? 0.3 : 0.15)) {
              triggerInteractiveDrivingStop(activeDriveRef.current, 'no_ac', {
                speedKmh: Math.max(35, currentDriveKmh),
                locationLabel: currentStreetName,
              });
            }
          } else if (
            (isWantedOutside || pedSearch.allowed) &&
            (isFarFromRoadNow
              ? distP < (isCannabisFarFromRoadNow ? 132 : 148)
              : (dxP < 92 && Math.abs(patrol.y - ch.y) < 120 && !isNowInside) || distP < 155)
          ) {
            patrol.cooldownUntilMs = nowMs + 14000;
            const farSpotChance = isCannabisFarFromRoadNow
              ? distToRoadNow >= 180
                ? 0.02
                : 0.04
              : isFarFromRoadNow
                ? 0.08
                : 1.0;
            if (farSpotChance >= 1.0 || Math.random() < farSpotChance) {
              patrol.active = false;
              patrol.nextSpawnInSec = getNextPatrolDelaySec(isOutsideCityNow, patrolThreatActive);
              playLiveSfx('alarm');

            if (
              pedSearch.allowed &&
              !(isWantedOutside && getTotalCarriedDrugGrams(subNow.backpack) <= 0)
            ) {
              const searchRes = executeStreetSubstancePoliceSearch(
                saveRef.current,
                pedSearch.reasonLabel
              );
              onUpdateSaveRef.current(searchRes.nextState);
              setOpenCyganModal(false);
              if (isPlayerInPrison(searchRes.nextState)) {
                const arrestHome = getActiveHomeWorldLayout(searchRes.nextState);
                activeDriveRef.current = null;
                uberRef.current.active = false;
                ch.x = arrestHome.couchSeatPos.x;
                ch.y = arrestHome.couchSeatPos.y;
                ch.angle = Math.PI / 2;
                ch.mode = 'seated';
                ch.waypoints = [];
                ch.isMoving = false;
                setActiveBreakInCar(null);
                setNearbyCar(null);
              }
              showToast('err', searchRes.message);
            } else {
              const arrest = resolvePoliceArrest(saveRef.current, 'patrol');
              onUpdateSaveRef.current(arrest.nextState);
              const arrestHome = getActiveHomeWorldLayout(arrest.nextState);

              activeDriveRef.current = null;
              uberRef.current.active = false;
              ch.x = arrestHome.couchSeatPos.x;
              ch.y = arrestHome.couchSeatPos.y;
              ch.angle = Math.PI / 2;
              ch.mode = 'seated';
              ch.waypoints = [];
              ch.isMoving = false;
              setActiveBreakInCar(null);
              setNearbyCar(null);
              showToast('err', arrest.message);
            }
            }
          }
        }

        if (
          patrol.x < -180 ||
          patrol.x > WORLD_W + 180 ||
          patrol.y < -180 ||
          patrol.y > WORLD_H + 180 ||
          (isOutsideCityNow && distToPlayerPatrol > 1600)
        ) {
          patrol.active = false;
          patrol.nextSpawnInSec = getNextPatrolDelaySec(isOutsideCityNow, patrolThreatActive);
        }
      } else if (patrolThreatActive || canAmbientOutsidePatrolSpawn) {
        patrol.nextSpawnInSec -= dt;
        if (patrol.nextSpawnInSec <= 0) {
          const lane: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
          patrol.active = true;
          patrol.lane = lane;
          patrol.customAngle = undefined;
          patrol.sirenActive = false;
          patrol.interceptStatusText = undefined;
          // Patrol spawns along the exact corridor closest to the player across the whole 45x45 km world
          if (Math.abs(ch.y - (A2_Y_TOP + 160)) <= 420) {
            patrol.axis = 'ew';
            patrol.y = lane === 0 ? A2_WB_LANES[1] : A2_EB_LANES[1];
            patrol.x =
              lane === 0
                ? clamp(ch.x + 860, A2_X_LEFT + 200, A2_X_RIGHT)
                : clamp(ch.x - 860, A2_X_LEFT, A2_X_RIGHT - 200);
          } else if (Math.abs(ch.x - (A1_RECT.x + A1_RECT.w / 2)) <= 320) {
            patrol.axis = 'ns';
            patrol.x = lane === 0 ? A1_RECT.x + 188 : A1_RECT.x + 52;
            patrol.y =
              lane === 0
                ? clamp(ch.y + 820, A1_RECT.y + 200, A1_RECT.y + A1_RECT.h - 200)
                : clamp(ch.y - 820, A1_RECT.y + 200, A1_RECT.y + A1_RECT.h - 200);
          } else if (
            ch.x >= EAST_CITY_WEST_X - 180 &&
            ch.x <= EAST_CITY_EAST_X + 200 &&
            ch.y >= MC_DY &&
            ch.y <= A2_Y_TOP + 400
          ) {
            const nearWestRing =
              Math.abs(ch.x - (EAST_CITY_WEST_RING_RECT.x + 48)) < 140 &&
              ch.y > 540 + MC_DY &&
              ch.y < 1700 + MC_DY;
            const nearArt1 =
              Math.abs(ch.x - (EAST_CITY_ARTERIAL_1_RECT.x + 60)) < 170 && ch.y > 1920 + MC_DY;
            const nearArt2 =
              Math.abs(ch.x - (EAST_CITY_ARTERIAL_2_RECT.x + 60)) < 170 && ch.y > 1920 + MC_DY;
            const nearArt3 =
              Math.abs(ch.x - (EAST_CITY_ARTERIAL_3_RECT.x + 60)) < 170 && ch.y > 1920 + MC_DY;
            if (nearArt1 || nearArt2 || nearArt3 || nearWestRing) {
              const art = nearWestRing
                ? EAST_CITY_WEST_RING_RECT
                : nearArt1
                  ? EAST_CITY_ARTERIAL_1_RECT
                  : nearArt2
                    ? EAST_CITY_ARTERIAL_2_RECT
                    : EAST_CITY_ARTERIAL_3_RECT;
              patrol.axis = 'ns';
              patrol.x = nearWestRing
                ? lane === 0
                  ? art.x + 72
                  : art.x + 24
                : lane === 0
                  ? art.x + 88
                  : art.x + 32;
              patrol.y =
                lane === 0
                  ? clamp(ch.y + 680, art.y + 180, art.y + art.h - 120)
                  : clamp(ch.y - 680, art.y + 120, art.y + art.h - 180);
            } else {
              patrol.axis = 'ew';
              patrol.y =
                ch.y >= 1495 + MC_DY
                  ? lane === 0
                    ? FAR_SOUTH_LANE_0_Y
                    : FAR_SOUTH_LANE_1_Y
                  : ch.y >= 860 + MC_DY
                    ? lane === 0
                      ? SOUTH_LANE_0_Y
                      : SOUTH_LANE_1_Y
                    : lane === 0
                      ? LANE_0_Y
                      : LANE_1_Y;
              patrol.x =
                lane === 0
                  ? clamp(ch.x + 660, EAST_CITY_WEST_X + 120, EAST_CITY_EAST_X)
                  : clamp(ch.x - 660, EAST_CITY_WEST_X, EAST_CITY_EAST_X - 120);
            }
          } else if (
            ch.x >= VILLAGE3_STREET_RECT.x - 100 &&
            ch.x <= VILLAGE3_STREET_RECT.x + VILLAGE3_STREET_RECT.w + 100 &&
            ch.y >= 1950 + MC_DY &&
            ch.y < A2_Y_TOP - 380
          ) {
            patrol.axis = 'ew';
            patrol.y = lane === 0 ? VILLAGE3_WB_LANE_Y : VILLAGE3_EB_LANE_Y;
            patrol.x =
              lane === 0
                ? clamp(ch.x + 680, VILLAGE3_STREET_RECT.x + 120, VILLAGE3_STREET_RECT.x + VILLAGE3_STREET_RECT.w)
                : clamp(ch.x - 680, VILLAGE3_STREET_RECT.x, VILLAGE3_STREET_RECT.x + VILLAGE3_STREET_RECT.w - 120);
          } else if (
            ch.x >= DK50_RECT.x - 180 &&
            ch.x <= DK50_RECT.x + DK50_RECT.w + 180 &&
            ch.y >= 640 + MC_DY &&
            ch.y < A2_Y_TOP - 380
          ) {
            patrol.axis = 'ns';
            patrol.x = lane === 0 ? DK50_NB_LANE_X : DK50_SB_LANE_X;
            patrol.y =
              lane === 0
                ? clamp(ch.y + 720, DK50_RECT.y + 180, DK50_RECT.y + DK50_RECT.h - 120)
                : clamp(ch.y - 720, DK50_RECT.y + 120, DK50_RECT.y + DK50_RECT.h - 180);
          } else if (
            ch.x >= DK92_RECT.x - 180 &&
            ch.x <= DK92_RECT.x + DK92_RECT.w + 180 &&
            ch.y > 820 + MC_DY &&
            ch.y < A2_Y_TOP - 380
          ) {
            patrol.axis = 'ns';
            patrol.x = lane === 0 ? DK92_NB_LANE_X : DK92_SB_LANE_X;
            patrol.y =
              lane === 0
                ? clamp(ch.y + 720, DK92_RECT.y + 180, DK92_RECT.y + DK92_RECT.h - 120)
                : clamp(ch.y - 720, DK92_RECT.y + 120, DK92_RECT.y + DK92_RECT.h - 180);
          } else if (
            ch.x >= S5_RECT.x - 100 &&
            ch.x <= S5_RECT.x + S5_RECT.w + 100 &&
            ch.y >= S5_RECT.y + 40 &&
            ch.y < A2_Y_TOP - 380
          ) {
            patrol.axis = 'ns';
            patrol.x = lane === 0 ? S5_NB_LANE_X : S5_SB_LANE_X;
            patrol.y =
              lane === 0
                ? clamp(ch.y + 680, S5_RECT.y + 160, S5_RECT.y + S5_RECT.h - 120)
                : clamp(ch.y - 680, S5_RECT.y + 120, S5_RECT.y + S5_RECT.h - 160);
          } else if (
            ch.x >= MC_DX - 100 &&
            ch.x <= WEST_RING_RECT.x + WEST_RING_RECT.w + 90 &&
            ch.y >= 1860 + MC_DY &&
            ch.y < A2_Y_TOP - 380
          ) {
            patrol.axis = 'ns';
            patrol.x = lane === 0 ? WEST_RING_RECT.x + 54 : WEST_RING_RECT.x + 20;
            patrol.y =
              lane === 0
                ? clamp(ch.y + 680, WEST_RING_RECT.y + 160, WEST_RING_RECT.y + WEST_RING_RECT.h - 120)
                : clamp(ch.y - 680, WEST_RING_RECT.y + 120, WEST_RING_RECT.y + WEST_RING_RECT.h - 160);
          } else if (
            ch.x >= S7_X_LEFT - 120 &&
            ch.x <= S7_X_RIGHT + 120 &&
            ch.y > S7_Y_TOP &&
            ch.y < A2_Y_TOP - 380
          ) {
            patrol.axis = 'ns';
            patrol.x = lane === 0 ? 6650 + MC_DX : 6550 + MC_DX;
            patrol.y =
              lane === 0
                ? clamp(ch.y + 720, S7_Y_TOP + 200, S7_Y_BOTTOM)
                : clamp(ch.y - 720, S7_Y_TOP, S7_Y_BOTTOM - 200);
          } else if (ch.x >= 11820 + MC_DX && ch.x <= EAST_CITY_WEST_X && ch.y >= MC_DY && ch.y <= 920 + MC_DY) {
            patrol.axis = 'ew';
            patrol.y = lane === 0 ? VILLAGE2_WB_LANE_Y : VILLAGE2_EB_LANE_Y;
            patrol.x =
              lane === 0
                ? clamp(ch.x + 680, 11820 + MC_DX + 120, VILLAGE2_STREET_RECT.x + VILLAGE2_STREET_RECT.w)
                : clamp(ch.x - 680, 11820 + MC_DX, VILLAGE2_STREET_RECT.x + VILLAGE2_STREET_RECT.w - 120);
          } else if (ch.x >= S8_X_LEFT - 120 && ch.x < 11820 + MC_DX && ch.y >= MC_DY && ch.y <= 920 + MC_DY) {
            patrol.axis = 'ew';
            patrol.y = lane === 0 ? VILLAGE_WB_LANE_Y : VILLAGE_EB_LANE_Y;
            patrol.x =
              lane === 0
                ? clamp(ch.x + 680, 9320 + MC_DX, 11780 + MC_DX)
                : clamp(ch.x - 680, 9320 + MC_DX, 11700 + MC_DX);
          } else if (
            ch.x >= S8_X_LEFT - 120 &&
            ch.x <= S8_X_RIGHT + 120 &&
            ch.y >= S8_Y_TOP - 300 &&
            ch.y <= S8_Y_BOTTOM + 300
          ) {
            patrol.axis = 'ew';
            patrol.y = lane === 0 ? S8_WB_LANE_1 : S8_EB_LANE_1;
            patrol.x =
              lane === 0
                ? clamp(ch.x + 760, S8_X_LEFT + 120, S8_X_RIGHT)
                : clamp(ch.x - 760, S8_X_LEFT, S8_X_RIGHT - 120);
          } else if (
            ch.x >= MC_DX - 100 &&
            ch.x <= S7_X_LEFT + 120 &&
            ch.y >= MC_DY &&
            ch.y <= 2100 + MC_DY
          ) {
            patrol.axis = 'ew';
            if (ch.y >= 1495 + MC_DY) {
              patrol.y = lane === 0 ? FAR_SOUTH_LANE_0_Y : FAR_SOUTH_LANE_1_Y;
            } else if (ch.y >= 860 + MC_DY) {
              patrol.y = lane === 0 ? SOUTH_LANE_0_Y : SOUTH_LANE_1_Y;
            } else {
              patrol.y = lane === 0 ? LANE_0_Y : LANE_1_Y;
            }
            patrol.x =
              lane === 0
                ? clamp(ch.x + 620, 400 + MC_DX, S7_X_LEFT + 40)
                : clamp(ch.x - 620, 20 + MC_DX, S7_X_LEFT - 300);
          } else {
            // Regional 45x45 km corridor spawn near player
            const snapped = snapPointToNearestRoad(ch.x, ch.y);
            patrol.axis = 'ew';
            patrol.y = snapped.curbPoint.y + (lane === 0 ? -18 : 18);
            patrol.x = clamp(snapped.curbPoint.x + (lane === 0 ? 640 : -640), 120, WORLD_W - 120);
          }
          const fastSpawn =
            Math.abs(patrol.y - (A2_Y_TOP + 160)) <= 220 ||
            Math.abs(patrol.x - (A1_RECT.x + A1_RECT.w / 2)) <= 220 ||
            (patrol.axis === 'ns' && patrol.x < 10000 + MC_DX) ||
            (patrol.x >= S8_X_LEFT && patrol.x <= S8_X_RIGHT && patrol.y >= S8_Y_TOP - 30 && patrol.y <= S8_Y_BOTTOM + 30);
          patrol.speed = fastSpawn ? 340 : isOutsideCityNow ? 200 : 152;
        }
      } else {
        patrol.nextSpawnInSec = Math.min(
          patrol.nextSpawnInSec,
          (isOutsideCityNow ? 34 : 24) * osintMods.patrolCooldownMultiplier
        );
      }

      // ========================
      // F. STREET & HIGHWAY TRAFFIC (HIGHER OUTSIDE CITY & A2 HIGHWAY, LOWER AT NIGHT)
      // ========================
      const trafficDensity = getTrafficDensityForTime(sNow.currentTimeMinutes, ch.x, ch.y);
      nextTrafficSpawnRef.current -= dt;
      if (nextTrafficSpawnRef.current <= 0) {
        nextTrafficSpawnRef.current =
          trafficDensity.spawnIntervalSec * (0.75 + Math.random() * 0.55);
        if (trafficCarsRef.current.length < trafficDensity.maxCars) {
          const lane: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
          const spawned = spawnTrafficCar(lane, trafficCarsRef.current, undefined, ch.x, ch.y);
          if (spawned) trafficCarsRef.current.push(spawned);
        }
      }

      const ownParkedPos =
        !isDrivingNow && activeOwnedCarRef.current ? getOwnCarWorldPos(sNow) : null;

      if (!isPrisonWorldNow && nowMs - lastShopStandingSyncMsRef.current > 4200) {
        lastShopStandingSyncMsRef.current = nowMs;
        trafficCarsRef.current = syncShopStandingCars({
          existingTraffic: trafficCarsRef.current,
          parkedCars: parkedCarsRef.current,
          ownCarPos: ownParkedPos,
          playerX: ch.x,
          playerY: ch.y,
          currentTimeMinutes: sNow.currentTimeMinutes,
          stolenSpotCooldowns: shopStandingCooldownsRef.current,
          nowMs,
        });
      }

      const nextTraffic: LiveTrafficCar[] = [];
      const activeCj = carjackingSceneRef.current;
      const activeFr = forcedRideRef.current;

      for (const car of trafficCarsRef.current) {
        const isForcedRideCar = Boolean(activeFr && activeFr.carId === car.id && car.forcedRideActive);

        // 0. Active Armed Forced Ride: driver steers along GPS waypoints to chosen address at chosen driving style
        if (isForcedRideCar && activeFr) {
          if (!pausedForModal && activeFr.phase === 'driving') {
            const styleMeta = getForcedRideStyleMeta(activeFr.drivingStyle);
            const targetWp = activeFr.waypoints[0];
            if (!targetWp) {
              car.speed = 0;
              car.braking = false;
              const secludedHere = evaluateSecludedLocation({
                x: car.x,
                y: car.y,
                currentTimeMinutes: sNow.currentTimeMinutes,
                trafficCars: trafficCarsRef.current,
                pedestrians: pedestriansRef.current,
                excludeCarId: car.id,
              });
              const arrivedRide: ActiveForcedRideState = {
                ...activeFr,
                phase: 'arrived',
                driverDialogue:
                  activeFr.destination?.category === 'atm'
                    ? '„Stoimy pod bankomatem... Wkładać kartę do czytnika i wypłacać pieniądze?”'
                    : secludedHere.isSecluded
                      ? '„Dojechaliśmy... Tu nikogo nie ma. Proszę, nie rób mi krzywdy!”'
                      : '„Jesteśmy pod wskazanym adresem... Co teraz?!”',
              };
              forcedRideRef.current = arrivedRide;
              setActiveForcedRide(arrivedRide);
              activeDestMarkerRef.current = null;
              playLiveSfx('brake_soft');
            } else {
              const dx = targetWp.x - car.x;
              const dy = targetWp.y - car.y;
              const dist = Math.hypot(dx, dy);
              const stepDist = Math.min(dist, styleMeta.speedPxPerSec * dt);
              const desiredAngle = Math.atan2(dy, dx);
              const curAngle = typeof car.customAngle === 'number' ? car.customAngle : getTrafficCarAngle(car);
              let aDiff = desiredAngle - curAngle;
              while (aDiff > Math.PI) aDiff -= Math.PI * 2;
              while (aDiff < -Math.PI) aDiff += Math.PI * 2;
              car.customAngle = curAngle + aDiff * Math.min(1, dt * 8.5);
              car.speed = styleMeta.speedPxPerSec;
              car.braking = false;
              if (dist <= 18) {
                car.x = targetWp.x;
                car.y = targetWp.y;
                activeFr.waypoints.shift();
              } else {
                car.x += (dx / dist) * stepDist;
                car.y += (dy / dist) * stepDist;
                activeFr.distanceDrivenPx += stepDist;
              }
              if (
                (activeFr.drivingStyle === 'reckless' || activeFr.drivingStyle === 'dynamic') &&
                Math.random() < dt * (activeFr.drivingStyle === 'reckless' ? 0.08 : 0.03)
              ) {
                const secCheck = evaluateSecludedLocation({
                  x: car.x,
                  y: car.y,
                  currentTimeMinutes: sNow.currentTimeMinutes,
                  trafficCars: trafficCarsRef.current,
                  pedestrians: pedestriansRef.current,
                  excludeCarId: car.id,
                });
                if (!secCheck.isSecluded && !secCheck.isLowTraffic) {
                  triggerPolicePatrolAlertNear(car.x, car.y);
                }
              }
            }
          } else {
            car.speed = 0;
            car.braking = false;
          }
          if (ch.mode === 'car_passenger' && passengerCarContextRef.current?.carId === car.id) {
            ch.x = car.x;
            ch.y = car.y;
            ch.angle = getTrafficCarAngle(car);
            passengerCarContextRef.current = {
              ...passengerCarContextRef.current,
              x: car.x,
              y: car.y,
              angle: ch.angle,
            };
          }
          nextTraffic.push(car);
          continue;
        }

        // Standing cars outside shops stay stationary in their bay unless fleeing after robbery
        if (car.isShopStanding && !car.fleeingAfterRobbery) {
          car.speed = 0;
          car.braking = false;
          if (ch.mode === 'car_passenger' && passengerCarContextRef.current?.carId === car.id) {
            ch.x = car.x;
            ch.y = car.y;
            ch.angle = getTrafficCarAngle(car);
          }
          const distShop = Math.hypot(car.x - ch.x, car.y - ch.y);
          if (distShop < 4300 || car.abandonedForPlayer || (activeCj && activeCj.carId === car.id)) {
            nextTraffic.push(car);
          }
          continue;
        }

        const dir = car.lane === 0 ? -1 : 1;
        const isNs = car.axis === 'ns';
        const roadId = car.roadId ?? 'main';
        const isCarInActiveRobbery = Boolean(activeCj && activeCj.carId === car.id);
        let mustStop = false;

        if (car.abandonedForPlayer) {
          mustStop = true;
          car.speed = 0;
        } else if (car.fleeingAfterRobbery) {
          // Victim floored the gas after robbery attempt — do not yield to player
          mustStop = false;
        } else if (
          isCarInActiveRobbery &&
          activeCj &&
          activeCj.phase !== 'driver_fleeing_car' &&
          activeCj.phase !== 'driver_resisting'
        ) {
          mustStop = true;
        } else {
          // 1. Yield to pedestrian standing in front of car on road -> hold stopped so player can walk beside door!
          if (
            !isDrivingNow &&
            ch.mode !== 'in_uber' &&
            ch.mode !== 'in_bus' &&
            ch.mode !== 'car_passenger'
          ) {
            if (isNs && ch.x > car.x - 42 && ch.x < car.x + 42) {
              const forwardDist = (ch.y - car.y) * dir;
              if (forwardDist > 12 && forwardDist < 125) {
                mustStop = true;
                if (isCarjackableTrafficCar(car)) {
                  car.stoppedByPlayerUntilMs = Math.max(car.stoppedByPlayerUntilMs || 0, nowMs + 8500);
                }
              }
            } else if (!isNs && ch.y > car.y - 42 && ch.y < car.y + 42) {
              const forwardDist = (ch.x - car.x) * dir;
              if (forwardDist > 12 && forwardDist < 125) {
                mustStop = true;
                if (isCarjackableTrafficCar(car)) {
                  car.stoppedByPlayerUntilMs = Math.max(car.stoppedByPlayerUntilMs || 0, nowMs + 8500);
                }
              }
            }
          }

          // 2. Yield to player's own car blocking the lane (roadblock carjacking)
          if (!mustStop && ownParkedPos) {
            const forwardDist = isNs ? (ownParkedPos.y - car.y) * dir : (ownParkedPos.x - car.x) * dir;
            const lateralDist = isNs ? Math.abs(ownParkedPos.x - car.x) : Math.abs(ownParkedPos.y - car.y);
            if (lateralDist < 42 && forwardDist > 18 && forwardDist < 130) {
              mustStop = true;
              if (isCarjackableTrafficCar(car)) {
                car.stoppedByPlayerUntilMs = Math.max(car.stoppedByPlayerUntilMs || 0, nowMs + 8500);
              }
            }
          }

          // 3. Keep stopped if player recently halted this vehicle (and refresh while player stands beside it)
          if (car.stoppedByPlayerUntilMs && car.stoppedByPlayerUntilMs > nowMs) {
            mustStop = true;
            if (
              !isDrivingNow &&
              ch.mode !== 'in_uber' &&
              ch.mode !== 'in_bus' &&
              car.speed < 28 &&
              Math.hypot(car.x - ch.x, car.y - ch.y) < 135
            ) {
              car.stoppedByPlayerUntilMs = Math.max(car.stoppedByPlayerUntilMs, nowMs + 2800);
            }
          }

          // 4. Yield to vehicle ahead in the same lane
          if (!mustStop) {
            for (const other of trafficCarsRef.current) {
              if (
                other.id === car.id ||
                other.lane !== car.lane ||
                (other.roadId ?? 'main') !== roadId
              ) {
                continue;
              }
              const forwardDist = isNs ? (other.y - car.y) * dir : (other.x - car.x) * dir;
              const lateralDist = isNs ? Math.abs(other.x - car.x) : Math.abs(other.y - car.y);
              if (lateralDist < 28 && forwardDist > 0 && forwardDist < 145) {
                mustStop = true;
                break;
              }
            }
          }
        }

        const effectiveMaxSpeed = car.fleeingAfterRobbery ? car.maxSpeed * 1.48 : car.maxSpeed;
        const brakeDecel = isCarInActiveRobbery ? 540 : 360;
        const accelRate = car.fleeingAfterRobbery ? 310 : 185;

        car.braking = mustStop && !car.abandonedForPlayer;
        car.speed = mustStop
          ? Math.max(0, car.speed - brakeDecel * dt)
          : Math.min(effectiveMaxSpeed, car.speed + accelRate * dt);

        const bounds = getTrafficRoadBounds(roadId);
        const distFromPlayer = Math.hypot(car.x - ch.x, car.y - ch.y);
        const cullDistance = trafficDensity.isNightQuiet ? 1750 : 2800;
        const keepProtected =
          isCarInActiveRobbery ||
          Boolean(
            passengerCarContextRef.current?.kind === 'traffic_car' &&
              passengerCarContextRef.current.carId === car.id
          ) ||
          (Boolean(car.abandonedForPlayer) && distFromPlayer < 3600) ||
          (Boolean(car.stoppedByPlayerUntilMs && car.stoppedByPlayerUntilMs > nowMs) && distFromPlayer < 900);
        const withinPlayerWindow =
          keepProtected ||
          distFromPlayer < cullDistance ||
          (nextTraffic.length < trafficDensity.maxCars && distFromPlayer < 3600);
        // Pleasant stereo pass-by Doppler whoosh when street traffic passes close to the player
        if (
          !isInsideAnyBuildingNow &&
          distFromPlayer < 290 &&
          car.speed > 75 &&
          nowMs - lastPassingWhooshGlobalMsRef.current > 420
        ) {
          const lastCarWhoosh = passingTrafficWhooshMapRef.current[car.id] ?? 0;
          if (nowMs - lastCarWhoosh > 4500) {
            passingTrafficWhooshMapRef.current[car.id] = nowMs;
            lastPassingWhooshGlobalMsRef.current = nowMs;
            const stereoPan = clamp((car.x - ch.x) / 260, -0.8, 0.8);
            const isHeavy =
              car.vehicleKind === 'semi_truck' ||
              car.vehicleKind === 'bus' ||
              car.vehicleKind === 'van';
            playPassingTrafficWhooshSfx(stereoPan, clamp(car.speed / 280, 0.25, 1), isHeavy);
          }
        }

        if (isNs) {
          car.y += dir * car.speed * dt;
          if (car.y > bounds.min && car.y < bounds.max && withinPlayerWindow) {
            nextTraffic.push(car);
          }
        } else {
          car.x += dir * car.speed * dt;
          if (car.x > bounds.min && car.x < bounds.max && withinPlayerWindow) {
            nextTraffic.push(car);
          }
        }
        if (ch.mode === 'car_passenger' && passengerCarContextRef.current?.carId === car.id) {
          ch.x = car.x;
          ch.y = car.y;
          ch.angle = getTrafficCarAngle(car);
        }
      }
      trafficCarsRef.current = nextTraffic;

      // Keep ForcedRide React panel synced smoothly every HUD tick while driving
      if (forcedRideRef.current && forcedRideRef.current.phase === 'driving' && hudSyncAccum + hudSyncDt >= 0.16) {
        setActiveForcedRide({ ...forcedRideRef.current, waypoints: [...forcedRideRef.current.waypoints] });
      }

      // Advance active carjacking scene animations (approach, money handover, driver exiting & fleeing)
      if (carjackingSceneRef.current) {
        const cj = carjackingSceneRef.current;
        const tCar = trafficCarsRef.current.find((c) => c.id === cj.carId);
        if (tCar) {
          cj.carX = tCar.x;
          cj.carY = tCar.y;
          cj.carAngle = getTrafficCarAngle(tCar);
        }
        cj.phaseTimerSec += dt;
        let shouldSyncReact = false;

        if (cj.phase === 'approaching') {
          cj.approachProgress = Math.min(1, cj.approachProgress + dt * 2.4);
          if (cj.approachProgress >= 1) {
            cj.phase = 'confronting';
            cj.phaseTimerSec = 0;
            shouldSyncReact = true;
          }
        } else if (cj.phase === 'handing_money') {
          cj.moneyHandoverProgress = Math.min(1, cj.moneyHandoverProgress + dt * 1.15);
          if (cj.moneyHandoverProgress >= 1) {
            cj.phase = cj.resolvedEnded ? 'driver_fleeing_car' : 'confronting';
            cj.phaseTimerSec = 0;
            shouldSyncReact = true;
          }
        } else if (cj.phase === 'driver_exiting') {
          cj.driverExitProgress = Math.min(1, cj.driverExitProgress + dt * 1.05);
          const exitDist = 14 + cj.driverExitProgress * 30;
          const outAngle = cj.carAngle - Math.PI / 2;
          cj.driverFootX = cj.carX + Math.cos(outAngle) * exitDist;
          cj.driverFootY = cj.carY + Math.sin(outAngle) * exitDist;
          cj.driverFootAngle = outAngle;
          if (cj.driverExitProgress >= 1) {
            if (tCar) {
              tCar.abandonedForPlayer = true;
              tCar.speed = 0;
              tCar.braking = false;
            }
            cj.phase = 'driver_fleeing_foot';
            cj.phaseTimerSec = 0;
            shouldSyncReact = true;
          }
        } else if (cj.phase === 'driver_fleeing_foot') {
          const fleeAngle = cj.carAngle - Math.PI / 2 + 0.35;
          const fleeSpeed = cj.driverPulledOut ? 112 : 86;
          cj.driverFootX += Math.cos(fleeAngle) * fleeSpeed * dt;
          cj.driverFootY += Math.sin(fleeAngle) * fleeSpeed * dt;
          cj.driverFootAngle = fleeAngle;
          if (cj.phaseTimerSec >= 1.35) {
            cj.phase = 'car_ready_to_enter';
            cj.phaseTimerSec = 0;
            shouldSyncReact = true;
          }
        }

        if (shouldSyncReact) {
          setActiveCarjackingScene({ ...cj });
        }
      }

      // ========================
      // F2. NPC CYCLISTS & LIVING PEDESTRIANS (HIGHER NIGHT WEIRDOS 18:30–05:30)
      // ========================
      if (!isPrisonWorldNow) {
        nextCyclistSpawnRef.current -= dt;
        if (nextCyclistSpawnRef.current <= 0) {
          nextCyclistSpawnRef.current = 5.5 + Math.random() * 4.5;
          if (cyclistsRef.current.length < 3) {
            const spawnedCyc = spawnLiveCyclistNpc(cyclistsRef.current);
            if (spawnedCyc) cyclistsRef.current.push(spawnedCyc);
          }
        }
        const nextCyclists: LiveCyclistNpc[] = [];
        for (const cyc of cyclistsRef.current) {
          if (cyc.robbed) continue;
          cyc.x += cyc.direction * cyc.speedPxPerSec * dt;
          if (cyc.x > -150 && cyc.x < WORLD_W + 150) {
            nextCyclists.push(cyc);
          }
        }
        cyclistsRef.current = nextCyclists;

        nextPedSpawnRef.current -= dt;
        if (nextPedSpawnRef.current <= 0) {
          nextPedSpawnRef.current = 1.8 + Math.random() * 2.0;
          const spawnedPed = spawnLivePedestrianNpc(
            pedestriansRef.current,
            sNow.currentTimeMinutes,
            ch.x
          );
          if (spawnedPed) pedestriansRef.current.push(spawnedPed);
        }

        const ownedCarForSpotters = activeOwnedCarRef.current;
        const playerHasLuxuryCar =
          ownedCarForSpotters !== null && isLuxuryPlayerCarForSpotters(ownedCarForSpotters);
        const drvNowForSpotters = activeDriveRef.current;
        const playerCarWorldPos = ownedCarForSpotters
          ? drvNowForSpotters
            ? { x: drvNowForSpotters.x, y: drvNowForSpotters.y }
            : getOwnCarWorldPos(sNow)
          : null;
        const playerCarIsMoving = Boolean(
          drvNowForSpotters && Math.abs(drvNowForSpotters.speed) >= 14
        );
        const playerCarShortLabel = ownedCarForSpotters
          ? `${ownedCarForSpotters.config.brand} ${ownedCarForSpotters.config.modelName}`
          : '';

        const nextPeds: LivePedestrianNpc[] = [];
        for (const ped of pedestriansRef.current) {
          ped.erraticPhase += dt;

          if (ped.kind === 'spotter') {
            const prevPose = ped.photoPoseTimerSec ?? 0;
            ped.photoFlashTimerSec = Math.max(0, (ped.photoFlashTimerSec ?? 0) - dt);
            ped.photoPoseTimerSec = Math.max(0, prevPose - dt);
            ped.photoCooldownSec = Math.max(0, (ped.photoCooldownSec ?? 0) - dt);

            if ((ped.photoPoseTimerSec ?? 0) > 0) {
              // Second rapid-shutter flash halfway through the photo burst
              if (prevPose > 1.35 && (ped.photoPoseTimerSec ?? 0) <= 1.35) {
                ped.photoFlashTimerSec = 0.42;
              }
              // Keep tracking the player's luxury car if that's what they are photographing
              if (
                playerHasLuxuryCar &&
                playerCarWorldPos &&
                ped.photoTargetLabel === playerCarShortLabel &&
                Math.hypot(playerCarWorldPos.x - ped.x, playerCarWorldPos.y - ped.y) < 340
              ) {
                ped.photoTargetX = playerCarWorldPos.x;
                ped.photoTargetY = playerCarWorldPos.y;
                ped.photoTargetIsMoving = playerCarIsMoving;
              }
            } else {
              // Walk along the city sidewalk and bounce inside city limits so spotters stay in the cities
              ped.x += ped.direction * ped.speedPxPerSec * dt;
              const inEastCity = ped.x >= EAST_CITY_WEST_X - 300;
              if (inEastCity) {
                if (ped.x < EAST_CITY_WEST_X + 80) {
                  ped.x = EAST_CITY_WEST_X + 80;
                  ped.direction = 1;
                } else if (ped.x > EAST_CITY_EAST_X - 80) {
                  ped.x = EAST_CITY_EAST_X - 80;
                  ped.direction = -1;
                }
              } else {
                if (ped.x < 110 + MC_DX) {
                  ped.x = 110 + MC_DX;
                  ped.direction = 1;
                } else if (ped.x > 5440 + MC_DX) {
                  ped.x = 5440 + MC_DX;
                  ped.direction = -1;
                }
              }

              // Periodically check for nearby standing or moving luxury cars to photograph
              if ((ped.photoCooldownSec ?? 0) <= 0) {
                let triggeredPhoto = false;

                // 1. Check player's own luxury car (standing/parked OR driving by)
                if (playerHasLuxuryCar && playerCarWorldPos) {
                  const distToPlayerCar = Math.hypot(
                    playerCarWorldPos.x - ped.x,
                    playerCarWorldPos.y - ped.y
                  );
                  const maxSpotDist = playerCarIsMoving ? 295 : 255;
                  if (distToPlayerCar <= maxSpotDist) {
                    ped.photoTargetX = playerCarWorldPos.x;
                    ped.photoTargetY = playerCarWorldPos.y;
                    ped.photoTargetLabel = playerCarShortLabel;
                    ped.photoTargetIsMoving = playerCarIsMoving;
                    ped.photoPoseTimerSec = 2.6;
                    ped.photoFlashTimerSec = 0.48;
                    ped.photoCooldownSec = playerCarIsMoving
                      ? 14.0 + Math.random() * 10.0
                      : 18.0 + Math.random() * 14.0;
                    ped.currentSpeech = formatSpotterPhotoComment(
                      playerCarShortLabel,
                      playerCarIsMoving
                    );
                    triggeredPhoto = true;

                    if (Math.hypot(ch.x - ped.x, ch.y - ped.y) < 380) {
                      playLiveSfx('lock_hit');
                      if (nowMs - lastSpotterPlayerToastMsRef.current > 45_000) {
                        lastSpotterPlayerToastMsRef.current = nowMs;
                        showToast(
                          'ok',
                          playerCarIsMoving
                            ? `📸 Spotter (${ped.name}) sfotografował Twoje ${playerCarShortLabel} w trakcie jazdy!`
                            : `📸 Spotter (${ped.name}) robi sesję zdjęciową Twojemu zaparkowanemu ${playerCarShortLabel}!`
                        );
                      }
                    }
                  }
                }

                // 2. Check passing new sport traffic cars (300+ KM, 300k+ PLN) or eligible parked sport cars
                if (!triggeredPhoto) {
                  let bestTarget: {
                    x: number;
                    y: number;
                    label: string;
                    isMoving: boolean;
                    dist: number;
                  } | null = null;

                  // Passing sport traffic cars only (no regular SUVs/sedans)
                  for (const tc of trafficCarsRef.current) {
                    if (tc.carClass !== 'sport') continue;
                    const d = Math.hypot(tc.x - ped.x, tc.y - ped.y);
                    if (d <= 220 && (!bestTarget || d < bestTarget.dist)) {
                      bestTarget = {
                        x: tc.x,
                        y: tc.y,
                        label: 'Nowy Supercar 300+ KM',
                        isMoving: tc.speed > 10,
                        dist: d,
                      };
                    }
                  }

                  // Standing/parked cars: must be new, sporty, >= 300 HP, and >= 300 000 PLN
                  for (const pc of parkedCarsRef.current) {
                    if (!isParkedCarEligibleForSpotters(pc)) continue;
                    const d = Math.hypot(pc.x - ped.x, pc.y - ped.y);
                    if (d <= 220 && (!bestTarget || d < bestTarget.dist || Math.random() < 0.45)) {
                      bestTarget = {
                        x: pc.x,
                        y: pc.y,
                        label: `${pc.brand} ${pc.modelName}`,
                        isMoving: false,
                        dist: d,
                      };
                    }
                  }

                  if (bestTarget) {
                    ped.photoTargetX = bestTarget.x;
                    ped.photoTargetY = bestTarget.y;
                    ped.photoTargetLabel = bestTarget.label;
                    ped.photoTargetIsMoving = bestTarget.isMoving;
                    ped.photoPoseTimerSec = 2.4;
                    ped.photoFlashTimerSec = 0.48;
                    ped.photoCooldownSec = 16.0 + Math.random() * 14.0;
                    ped.currentSpeech = formatSpotterPhotoComment(
                      bestTarget.label,
                      bestTarget.isMoving
                    );
                  } else {
                    ped.photoCooldownSec = 2.5;
                  }
                }
              }
            }
          } else {
            ped.x += ped.direction * ped.speedPxPerSec * dt;
            if (ped.kind === 'weirdo') {
              ped.y = ped.baseY + Math.sin(ped.erraticPhase * 2.4) * 5;
            }
          }

          if (ped.x > -120 && ped.x < WORLD_W + 120) {
            nextPeds.push(ped);
          }
        }
        pedestriansRef.current = nextPeds;
      }

      // ========================
      // G. SYNC LIGHTWEIGHT HUD & AMBIENT AUDIO (~120ms)
      // ========================
      hudSyncAccum += hudSyncDt;
      if (hudSyncAccum >= 0.12) {
        hudSyncAccum = 0;
        setCharacterLocation(isNowInside ? 'inside' : 'outside');
        setCharModeHud(ch.mode);

        // Update continuous ambient street traffic, engine purr, and coastal/mountain nature audio
        let nearbyTrafficCount = 0;
        let closestTrafficDist = 2000;
        for (const tc of trafficCarsRef.current) {
          const d = Math.hypot(tc.x - ch.x, tc.y - ch.y);
          if (d < 1100) nearbyTrafficCount++;
          if (d < closestTrafficDist) closestTrafficDist = d;
        }
        updateLiveAmbientAudio({
          playerX: activeDriveRef.current?.x ?? ch.x,
          playerY: activeDriveRef.current?.y ?? ch.y,
          isInsideBuilding: isInsideAnyBuildingNow,
          isDriving: isDrivingNow,
          driveSpeedKmh: currentDriveKmh,
          nearbyTrafficCount,
          closestTrafficDist,
          isDaytime: !lightingNow.isNight,
        });

        // Sync persisted playerLocation zone & auto-unplug charger when leaving building/home or exiting car/Uber
        const liveZone: PlayerLocationZone = isPrisonWorldNow
          ? 'wiezienie'
          : (sNow.activeDrive?.isDriving && sNow.activeDrive.isChopShopEscape) ||
              ch.mode === 'manual_drive' ||
              ch.mode === 'auto_drive' ||
              ch.mode === 'in_uber' ||
              ch.mode === 'car_passenger'
            ? 'auto'
            : isNowInside
              ? 'dom'
              : activeInteriorBuildingRef.current !== null || insideBuildingModalRef.current
                ? 'budynek'
                : 'zewnatrz';
        const prevLoc = sNow.playerLocation;
        const zoneChanged = prevLoc?.zone !== liveZone;
        const posMovedFar =
          !prevLoc ||
          (Math.hypot((prevLoc.x ?? 0) - ch.x, (prevLoc.y ?? 0) - ch.y) > 45 &&
            nowMs - lastSyncedLocTimeRef.current > 1600);
        if (zoneChanged || posMovedFar) {
          lastSyncedLocTimeRef.current = nowMs;
          const syncedLoc = syncPlayerLocationState(sNow, {
            zone: liveZone,
            x: ch.x,
            y: ch.y,
          });
          onUpdateSaveRef.current(syncedLoc.nextState);
          if (syncedLoc.autoStartedCharging) {
            showToast(
              'ok',
              liveZone === 'dom'
                ? '🔌 Telefon automatycznie podłączono do ładowania w domu.'
                : '🔌 Telefon automatycznie podłączono do ładowania w budynku.'
            );
          } else if (syncedLoc.interruptedCharging) {
            showToast(
              'ok',
              liveZone === 'zewnatrz'
                ? prevLoc?.zone === 'budynek'
                  ? 'Opuszczono budynek — odłączono ładowarkę telefonu.'
                  : prevLoc?.zone === 'auto'
                    ? 'Wysiadłeś z pojazdu — odłączono ładowarkę telefonu.'
                    : 'Opuszczono miejsce ładowania — odłączono ładowarkę telefonu.'
                : 'Przerwano ładowanie telefonu.'
            );
          }
        }

        if (isPrisonWorldNow) {
          let closestInmate: PrisonInmateId | null = null;
          let closestInmateDist = 66;
          for (const spec of PRISON_INMATES_CATALOG) {
            const d = Math.hypot(ch.x - spec.pos.x, ch.y - spec.pos.y);
            if (d < closestInmateDist) {
              closestInmateDist = d;
              closestInmate = spec.id;
            }
          }
          nearbyInmateIdRef.current = closestInmate;
          setNearbyInmateId((prev) => (prev === closestInmate ? prev : closestInmate));
          prisonInmatePosRef.current = closestInmate
            ? (PRISON_INMATES_CATALOG.find((i) => i.id === closestInmate)?.pos ?? null)
            : null;

          const assignedBedPos = getPrisonCellAssignment(getPrisonState(sNow)).cell.bedInteractPos;
          const nearCellBedNow = Math.hypot(ch.x - assignedBedPos.x, ch.y - assignedBedPos.y) < 88;
          nearPrisonBedRef.current = nearCellBedNow;
          setNearPrisonBed((prev) => (prev === nearCellBedNow ? prev : nearCellBedNow));
          prisonBedPosRef.current = nearCellBedNow ? assignedBedPos : null;

          setActiveAlarmBanner(false);
          setPoliceAlertActive(false);
          nearbyCarIdRef.current = null;
          setNearbyCar(null);
          nearbyParkedBikeIdRef.current = null;
          setNearbyParkedBike(null);
          nearbyCyclistIdRef.current = null;
          setNearbyCyclist(null);
          nearbyDealerIdRef.current = null;
          setNearbyDealership(null);
          setNearbyService(null);
          nearOwnCarRef.current = false;
          setNearOwnCar(false);
          setNearHomeBed(false);
          setInCasinoCctvZone(false);
          if (activeInteriorBuildingRef.current) {
            activeInteriorBuildingRef.current = null;
            setActiveInteriorBuilding(null);
          }
          if (nearbyDoorwayBuildingRef.current) {
            nearbyDoorwayBuildingRef.current = null;
            setNearbyDoorwayBuilding(null);
          }
          if (nearbyPlatformDoorwayRef.current) {
            nearbyPlatformDoorwayRef.current = null;
            setNearbyPlatformDoorway(null);
          }
          if (nearbyBoardableTrainRef.current) {
            nearbyBoardableTrainRef.current = null;
            setNearbyBoardableTrain(null);
          }
        } else {
          nearbyInmateIdRef.current = null;
          setNearbyInmateId(null);
          nearPrisonBedRef.current = false;
          setNearPrisonBed(false);

          // 1. Nearby break-in car
          let closest: LiveParkedCar | null = null;
          let closestDist = 66;
          let anyAlarm = false;
          for (const pCar of parkedCarsRef.current) {
            if (pCar.alarmUntilMs > nowMs) anyAlarm = true;
            if (pCar.looted || pCar.alarmUntilMs > nowMs) continue;
            const dist = Math.hypot(ch.x - pCar.x, ch.y - pCar.y);
            if (dist < closestDist) {
              closestDist = dist;
              closest = pCar;
            }
          }
          setActiveAlarmBanner(anyAlarm);
          setPoliceAlertActive(patrolThreatActive && patrol.active);
          nearbyCarIdRef.current = closest?.id ?? null;
          nearbyBreakInCarPosRef.current = closest ? { x: closest.x, y: closest.y } : null;
          setNearbyCar((prev) => (prev?.id === closest?.id ? prev : closest));

          // 1b. Nearby locked parked bike at sidewalk rack
          let closestBike: LiveParkedBike | null = null;
          let closestBikeDist = 64;
          if (!isNowInside && ch.mode !== 'in_uber' && ch.mode !== 'auto_drive' && ch.mode !== 'manual_drive') {
            for (const pBike of parkedBikesRef.current) {
              if (pBike.stolen) continue;
              const d = Math.hypot(ch.x - pBike.x, ch.y - pBike.y);
              if (d < closestBikeDist) {
                closestBikeDist = d;
                closestBike = pBike;
              }
            }
          }
          nearbyParkedBikeIdRef.current = closestBike?.id ?? null;
          nearbyParkedBikePosRef.current = closestBike ? { x: closestBike.x, y: closestBike.y } : null;
          setNearbyParkedBike((prev) => (prev?.id === closestBike?.id ? prev : closestBike));

          // 1c. Nearby passing NPC cyclist
          let closestCyc: LiveCyclistNpc | null = null;
          let closestCycDist = 76;
          if (!isNowInside && ch.mode !== 'in_uber' && ch.mode !== 'auto_drive' && ch.mode !== 'manual_drive') {
            for (const cyc of cyclistsRef.current) {
              if (cyc.robbed) continue;
              const d = Math.hypot(ch.x - cyc.x, ch.y - cyc.y);
              if (d < closestCycDist) {
                closestCycDist = d;
                closestCyc = cyc;
              }
            }
          }
          nearbyCyclistIdRef.current = closestCyc?.id ?? null;
          nearbyCyclistPosRef.current = closestCyc ? { x: closestCyc.x, y: closestCyc.y } : null;
          setNearbyCyclist((prev) => (prev?.id === closestCyc?.id ? prev : closestCyc));

          // 1d. Nearby traffic car on road (moving or stopped by player, or abandoned after robbery)
          let closestTraffic: LiveTrafficCar | null = null;
          let closestTrafficDist = 145;
          if (
            !isNowInside &&
            !isPrisonWorldNow &&
            ch.mode !== 'in_uber' &&
            ch.mode !== 'in_bus' &&
            ch.mode !== 'car_passenger' &&
            ch.mode !== 'auto_drive' &&
            ch.mode !== 'manual_drive'
          ) {
            for (const tCar of trafficCarsRef.current) {
              if (!tCar.abandonedForPlayer && !isCarjackableTrafficCar(tCar)) continue;
              const d = Math.hypot(ch.x - tCar.x, ch.y - tCar.y);
              if (d < closestTrafficDist) {
                closestTrafficDist = d;
                closestTraffic = tCar;
              }
            }
          }
          if (closestTraffic) {
            ensureTrafficCarVehicleIdentity(closestTraffic);
          }
          nearbyTrafficCarRef.current = closestTraffic;
          nearbyTrafficCarIdRef.current = closestTraffic?.id ?? null;
          setNearbyTrafficCar((prev) => {
            if (!closestTraffic) return prev ? null : prev;
            const prevStopped = prev ? prev.speed <= 26 : false;
            const nextStopped = closestTraffic.speed <= 26;
            if (
              prev &&
              prev.id === closestTraffic.id &&
              prevStopped === nextStopped &&
              Boolean(prev.abandonedForPlayer) === Boolean(closestTraffic.abandonedForPlayer) &&
              prev.standingKind === closestTraffic.standingKind &&
              prev.driverGender === closestTraffic.driverGender
            ) {
              return prev;
            }
            return { ...closestTraffic };
          });

          // 2. Nearby dealership entrance (works walking OR driving)
          let foundDealer: LiveDealershipSpec | null = null;
          if (ch.mode !== 'in_uber' && ch.mode !== 'in_bus' && ch.mode !== 'in_train') {
            const dealerThresh = isDrivingNow ? 165 : 88;
            for (const d of LIVE_DEALERSHIPS) {
              if (Math.hypot(ch.x - d.entrance.x, ch.y - d.entrance.y) < dealerThresh) {
                foundDealer = d;
                break;
              }
            }
          }
          nearbyDealerIdRef.current = foundDealer?.id ?? null;
          nearbyDealerPosRef.current = foundDealer
            ? { x: foundDealer.entrance.x, y: foundDealer.entrance.y }
            : null;
          setNearbyDealership((prev) => (prev?.id === foundDealer?.id ? prev : foundDealer));

          // 3. Nearby service building (Biuro Nieruchomości / ModaLab / 5× Żabka / Stacja / Sklepy / Szpital / Policja / Restauracje / Bankomat / NBP)
          const inCctvZoneNow =
            !isInsideAnyBuildingNow && isPointInCasinoCctvZone(ch.x, ch.y);
          setInCasinoCctvZone((prev) => (prev === inCctvZoneNow ? prev : inCctvZoneNow));

          let foundSvc:
            | 'real_estate'
            | 'amber_mall'
            | 'clothing_shop'
            | 'zabka'
            | 'gas_station'
            | 'highway_mop'
            | 'bike_shop'
            | 'militaria'
            | 'gsm_shop'
            | 'watch_shop'
            | 'luxury_clothing_shop'
            | 'nightclub'
            | 'luxury_hotel'
            | 'hospital'
            | 'police_station'
            | 'pharmacy'
            | 'clinic'
            | 'mops'
            | 'shelter'
            | 'restaurant_bistro'
            | 'restaurant_pizzeria'
            | 'restaurant_vip'
            | 'village_inn'
            | 'mega_gym'
            | 'school_campus'
            | 'auto_centrum_a2'
            | 'moto_center'
            | 'inpost_depot'
            | 'atm_bank'
            | 'nbp_bank'
            | null = null;
          let foundSvcLocPos: { x: number; y: number } | null = null;
          let foundSvcLabel: string | null = null;
          if (!enteredBldNow && ch.mode !== 'in_uber' && ch.mode !== 'in_bus' && ch.mode !== 'in_train') {
            const svcLocs = getResolvedLiveLocations(sNow).filter(
              (l) => l.category === 'service' && l.id !== 'cygan_alley'
            );
            for (const loc of svcLocs) {
              const isGasOrMop =
                loc.id === 'gas_station' ||
                loc.id === 'gas_station_south' ||
                loc.id === 'gas_station_village' ||
                loc.id === 'gas_station_east_city' ||
                loc.id === 'highway_mop' ||
                loc.id === 'highway_mop_east';
              const baseThreshold =
                loc.id === 'auto_centrum_a2' || loc.id === 'inpost_depot' || loc.id === 'moto_center'
                  ? 250
                  : isGasOrMop || loc.id === 'mega_gym' || loc.id === 'east_city_gym' || loc.id === 'school_campus'
                    ? 185
                    : loc.id === 'nbp_bank' ||
                        loc.id === 'village_inn' ||
                        loc.id === 'village_brzozowka_inn' ||
                        loc.id === 'village_sloneczna_inn'
                      ? 122
                      : 108;
              const threshold = isDrivingNow ? Math.max(baseThreshold, 150) : baseThreshold;
              const distToLoc = isDrivingNow
                ? Math.min(
                    Math.hypot(ch.x - loc.walkPoint.x, ch.y - loc.walkPoint.y),
                    Math.hypot(ch.x - loc.curbPoint.x, ch.y - loc.curbPoint.y)
                  )
                : Math.hypot(ch.x - loc.walkPoint.x, ch.y - loc.walkPoint.y);
              if (distToLoc < threshold) {
                foundSvcLocPos = { x: loc.walkPoint.x, y: loc.walkPoint.y };
                foundSvcLabel = loc.name;
                if (
                  loc.id === 'zabka' ||
                  loc.id === 'zabka_home' ||
                  loc.id === 'zabka_osiedle' ||
                  loc.id === 'zabka_bulwar' ||
                  loc.id === 'zabka_wschod' ||
                  loc.id === 'village_shop' ||
                  loc.id === 'village_brzozowka_shop' ||
                  loc.id === 'village_sloneczna_shop' ||
                  loc.id === 'east_city_zabka'
                ) {
                  foundSvc = 'zabka';
                  break;
                }
                if (
                  loc.id === 'gas_station' ||
                  loc.id === 'gas_station_south' ||
                  loc.id === 'gas_station_village' ||
                  loc.id === 'gas_station_east_city'
                ) {
                  foundSvc = 'gas_station';
                  break;
                }
                if (loc.id === 'highway_mop' || loc.id === 'highway_mop_east') {
                  foundSvc = 'highway_mop';
                  break;
                }
                if (
                  loc.id === 'village_inn' ||
                  loc.id === 'village_brzozowka_inn' ||
                  loc.id === 'village_sloneczna_inn'
                ) {
                  foundSvc = 'village_inn';
                  break;
                }
                if (loc.id === 'east_city_mall') {
                  foundSvc = 'amber_mall';
                  break;
                }
                if (loc.id === 'east_city_bank') {
                  foundSvc = 'atm_bank';
                  break;
                }
                if (loc.id === 'east_city_restaurant') {
                  foundSvc = 'restaurant_vip';
                  break;
                }
                if (loc.id === 'east_city_gym') {
                  foundSvc = 'mega_gym';
                  break;
                }
                if (loc.id === 'east_city_club') {
                  foundSvc = 'nightclub';
                  break;
                }
                if (
                  loc.id === 'real_estate' ||
                  loc.id === 'clothing_shop' ||
                  loc.id === 'bike_shop' ||
                  loc.id === 'militaria' ||
                  loc.id === 'gsm_shop' ||
                  loc.id === 'watch_shop' ||
                  loc.id === 'luxury_clothing_shop' ||
                  loc.id === 'nightclub' ||
                  loc.id === 'luxury_hotel' ||
                  loc.id === 'hospital' ||
                  loc.id === 'police_station' ||
                  loc.id === 'pharmacy' ||
                  loc.id === 'clinic' ||
                  loc.id === 'mops' ||
                  loc.id === 'shelter' ||
                  loc.id === 'restaurant_bistro' ||
                  loc.id === 'restaurant_pizzeria' ||
                  loc.id === 'restaurant_vip' ||
                  loc.id === 'mega_gym' ||
                  loc.id === 'school_campus' ||
                  loc.id === 'auto_centrum_a2' ||
                  loc.id === 'moto_center' ||
                  loc.id === 'inpost_depot' ||
                  loc.id === 'atm_bank' ||
                  loc.id === 'nbp_bank'
                ) {
                  foundSvc = loc.id;
                  break;
                }
                foundSvcLocPos = null;
                foundSvcLabel = null;
              }
            }
          }
          nearbyServicePosRef.current = foundSvc ? foundSvcLocPos : null;
          nearbyServiceLabelRef.current = foundSvc ? foundSvcLabel : null;
          setNearbyService((prev) => (prev === foundSvc ? prev : foundSvc));

          // 3a2. Nearby undelivered InPost parcel delivery pin (works walking, biking, or driving!)
          let foundParcel: InPostParcelItem | null = null;
          if (!isNowInside && ch.mode !== 'in_uber' && ch.mode !== 'in_bus') {
            const inpostNow = getInteractiveJobsState(saveRef.current).inpost;
            const activeParcelsNow = inpostNow.employed ? inpostNow.activeParcels : [];
            let bestParcelDist = 185;
            for (const parcel of activeParcelsNow) {
              if (parcel.delivered) continue;
              const d = Math.hypot(ch.x - parcel.x, ch.y - parcel.y);
              if (d < bestParcelDist) {
                bestParcelDist = d;
                foundParcel = parcel;
              }
            }
          }
          nearbyInPostParcelPosRef.current = foundParcel ? { x: foundParcel.x, y: foundParcel.y } : null;
          setNearbyInPostParcel((prev) => (prev?.id === foundParcel?.id ? prev : foundParcel));

          // 3a3. Active Uber Driver ride GPS sync & proximity detection (pickup / dropoff)
          const activeUberRideNow = saveRef.current.uberDriver?.activeRide ?? null;
          if (activeUberRideNow) {
            const syncKey = `${activeUberRideNow.id}:${activeUberRideNow.stage}`;
            const drv = activeDriveRef.current;
            const curX = drv ? drv.x : ch.x;
            const curY = drv ? drv.y : ch.y;
            const targetX =
              activeUberRideNow.stage === 'to_pickup'
                ? activeUberRideNow.pickupX
                : activeUberRideNow.dropoffX;
            const targetY =
              activeUberRideNow.stage === 'to_pickup'
                ? activeUberRideNow.pickupY
                : activeUberRideNow.dropoffY;
            const targetLabel =
              activeUberRideNow.stage === 'to_pickup'
                ? `Odbiór Uber: ${activeUberRideNow.passengerName} (${activeUberRideNow.pickupName})`
                : `Cel Uber: ${activeUberRideNow.dropoffName}`;

            const needsSync =
              lastSyncedUberKeyRef.current !== syncKey ||
              !activeDestMarkerRef.current ||
              Boolean(drv && (!drv.autopilotTarget || drv.autopilotTarget.label !== targetLabel));

            if (needsSync) {
              lastSyncedUberKeyRef.current = syncKey;
              const snappedTarget = snapPointToNearestRoad(targetX, targetY);
              const roadWps = buildRoadDrivePath(
                { x: curX, y: curY },
                snappedTarget.carParkSpot
              );
              const resolvedWps =
                roadWps.length > 0
                  ? roadWps
                  : [{ x: snappedTarget.carParkSpot.x, y: snappedTarget.carParkSpot.y }];

              activeDestMarkerRef.current = {
                x: targetX,
                y: targetY,
                label: targetLabel,
              };
              walkGpsWaypointsRef.current = resolvedWps;
              if (drv) {
                drv.waypoints = resolvedWps;
                drv.destLabel = targetLabel;
                drv.parkFinalPos = { ...snappedTarget.carParkSpot };
                drv.walkExitPos = { ...snappedTarget.walkPoint };
                drv.autopilotTarget = {
                  x: targetX,
                  y: targetY,
                  label: targetLabel,
                  parkSpot: { ...snappedTarget.carParkSpot },
                  walkExit: { ...snappedTarget.walkPoint },
                };
              }
            }

            const distToTarget = Math.hypot(curX - targetX, curY - targetY);
            const roundedDist =
              distToTarget < 1000
                ? Math.round(distToTarget / 10) * 10
                : Math.round(distToTarget / 100) * 100;
            setUberTargetDistM((prev) => (prev === roundedDist ? prev : roundedDist));
            const isNearTargetNow = !isNowInside && distToTarget < 260;
            uberTargetPosRef.current = isNearTargetNow ? { x: targetX, y: targetY } : null;
            setNearUberTarget((prev) => (prev === isNearTargetNow ? prev : isNearTargetNow));
          } else {
            if (lastSyncedUberKeyRef.current !== null) {
              lastSyncedUberKeyRef.current = null;
            }
            uberTargetPosRef.current = null;
            setUberTargetDistM((prev) => (prev === 0 ? prev : 0));
            setNearUberTarget((prev) => (prev ? false : prev));
          }

          // 3b. Near Cygan dealer in the dark alley behind Żabka
          const isNearCyganNow =
            !isNowInside &&
            !isDrivingMode &&
            ch.mode !== 'in_uber' &&
            Math.hypot(ch.x - CYGAN_NPC_POS.x, ch.y - CYGAN_NPC_POS.y) < 92;
          nearCyganAlleyRef.current = isNearCyganNow;
          setNearCyganAlley((prev) => (prev === isNearCyganNow ? prev : isNearCyganNow));

          // 3c. Active Hiding Alley stealth detection
          activeHidingAlleyIdRef.current = hiddenAlleyNow?.id ?? null;
          setActiveHidingAlley((prev) => (prev?.id === hiddenAlleyNow?.id ? prev : hiddenAlleyNow));

          // 3d. Nearby Residential Block / Apartment / House / Villa on map (works walking OR driving)
          let foundResB: CityResidentialBuilding | null = null;
          if (!isNowInside && ch.mode !== 'in_uber' && ch.mode !== 'in_bus') {
            const resThresh = isDrivingNow ? 165 : 115;
            for (const b of CITY_RESIDENTIAL_BUILDINGS) {
              const dRes = Math.min(
                Math.hypot(ch.x - b.walkPoint.x, ch.y - b.walkPoint.y),
                Math.hypot(ch.x - b.doorX, ch.y - b.doorY)
              );
              if (dRes < resThresh) {
                foundResB = b;
                break;
              }
            }
          }
          nearbyResidentialBuildingIdRef.current = foundResB?.id ?? null;
          nearbyResidentialPosRef.current = foundResB ? { x: foundResB.doorX, y: foundResB.doorY } : null;
          setNearbyResidentialBuilding((prev) => (prev?.id === foundResB?.id ? prev : foundResB));

          // 3d-2. Nearby Commercial mBiznes Plot (10 purchasable areas on the map; works walking OR driving)
          let foundBizPlot: BusinessPlotSpec | null = null;
          if (!isNowInside && ch.mode !== 'in_uber' && ch.mode !== 'in_bus') {
            for (const bp of BUSINESS_PLOTS_CATALOG) {
              const r = bp.rect;
              const pad = isDrivingNow ? 105 : 65;
              const inExpandedRect =
                ch.x >= r.x - pad && ch.x <= r.x + r.w + pad && ch.y >= r.y - pad && ch.y <= r.y + r.h + pad;
              const nearWalk = Math.hypot(ch.x - bp.walkPoint.x, ch.y - bp.walkPoint.y) < (isDrivingNow ? 170 : 135);
              if (inExpandedRect || nearWalk) {
                foundBizPlot = bp;
                break;
              }
            }
          }
          nearbyBusinessPlotIdRef.current = foundBizPlot?.id ?? null;
          nearbyBusinessPlotPosRef.current = foundBizPlot
            ? { x: foundBizPlot.walkPoint.x, y: foundBizPlot.walkPoint.y }
            : null;
          setNearbyBusinessPlot((prev) => (prev?.id === foundBizPlot?.id ? prev : foundBizPlot));

          // 3d-3. Dziupla Drive-In Drop-Off Zone (works both while driving a car & walking on foot)
          const dziuplaRefX = isDrivingNow && activeDriveRef.current ? activeDriveRef.current.x : ch.x;
          const dziuplaRefY = isDrivingNow && activeDriveRef.current ? activeDriveRef.current.y : ch.y;
          const distToDziuplaPx = Math.hypot(
            dziuplaRefX - DZIUPLA_DRIVE_IN_POS.x,
            dziuplaRefY - DZIUPLA_DRIVE_IN_POS.y
          );
          const isNearDziuplaNow =
            !isNowInside &&
            ch.mode !== 'in_uber' &&
            ch.mode !== 'in_bus' &&
            distToDziuplaPx < 148;
          nearDziuplaZoneRef.current = isNearDziuplaNow;
          setNearDziuplaZone((prev) => (prev === isNearDziuplaNow ? prev : isNearDziuplaNow));
          const roundedDziuplaM = Math.max(0, Math.round(distToDziuplaPx / 4.2 / 5) * 5);
          setDziuplaDistM((prev) => (prev === roundedDziuplaM ? prev : roundedDziuplaM));

          // 3e. Nearby random street ATM kiosk
          let foundAtm: LiveAtmKiosk | null = null;
          if (!isNowInside && !isDrivingNow && ch.mode !== 'in_uber') {
            for (const atm of mapAtmsRef.current) {
              if (Math.hypot(ch.x - atm.x, ch.y - atm.y) < 76) {
                foundAtm = atm;
                break;
              }
            }
          }
          nearbyAtmKioskIdRef.current = foundAtm?.id ?? null;
          nearbyAtmKioskPosRef.current = foundAtm ? { x: foundAtm.x, y: foundAtm.y } : null;
          setNearbyAtmKiosk((prev) => (prev?.id === foundAtm?.id ? prev : foundAtm));

          // 3f. Nearby Friend Hangout Spot
          let foundFriend: FriendHangoutSpotSpec | null = null;
          if (!isNowInside && !isDrivingNow && ch.mode !== 'in_uber') {
            for (const spot of FRIEND_HANGOUT_SPOTS) {
              if (Math.hypot(ch.x - spot.x, ch.y - spot.y) < 88) {
                foundFriend = spot;
                break;
              }
            }
          }
          nearbyFriendSpotIdRef.current = foundFriend?.id ?? null;
          nearbyFriendSpotPosRef.current = foundFriend ? { x: foundFriend.x, y: foundFriend.y } : null;
          setNearbyFriendSpot((prev) => (prev?.id === foundFriend?.id ? prev : foundFriend));

          // 3g. Nearby pedestrian / night weirdo
          let foundPed: LivePedestrianNpc | null = null;
          if (!isNowInside && !isDrivingNow && ch.mode !== 'in_uber' && ch.mode !== 'in_bus') {
            for (const ped of pedestriansRef.current) {
              if (Math.hypot(ch.x - ped.x, ch.y - ped.y) < 70) {
                foundPed = ped;
                break;
              }
            }
          }
          nearbyPedestrianIdRef.current = foundPed?.id ?? null;
          nearbyPedestrianPosRef.current = foundPed ? { x: foundPed.x, y: foundPed.y } : null;
          setNearbyPedestrian((prev) => (prev?.id === foundPed?.id ? prev : foundPed));

          // 3h. Nearby MZK Bus Stop + Live Bus Ride HUD sync
          let foundBusStop: CityBusStop | null = null;
          if (!isNowInside && !isDrivingNow && ch.mode !== 'in_uber' && ch.mode !== 'in_bus' && ch.mode !== 'in_train') {
            for (const bStop of CITY_BUS_STOPS) {
              if (Math.hypot(ch.x - bStop.shelterPos.x, ch.y - bStop.shelterPos.y) < 92) {
                foundBusStop = bStop;
                break;
              }
            }
          }
          nearbyBusStopIdRef.current = foundBusStop?.id ?? null;
          nearbyBusStopPosRef.current = foundBusStop
            ? { x: foundBusStop.shelterPos.x, y: foundBusStop.shelterPos.y }
            : null;
          setNearbyBusStop((prev) => (prev?.id === foundBusStop?.id ? prev : foundBusStop));

          // 3h-rail. Nearby PKP Railway Station (platform or entrance) + Live Boardable Train on Platform
          const foundRailStation =
            !isNowInside && !isDrivingNow && ch.mode !== 'in_uber' && ch.mode !== 'in_bus' && ch.mode !== 'in_train'
              ? getNearestRailwayStation(ch.x, ch.y, 440)
              : null;
          nearbyRailStationPosRef.current = foundRailStation
            ? {
                x: foundRailStation.buildingRect.x + foundRailStation.buildingRect.w / 2,
                y: foundRailStation.buildingRect.y + foundRailStation.buildingRect.h / 2,
              }
            : null;
          setNearbyRailwayStation((prev) =>
            prev?.id === foundRailStation?.id ? prev : foundRailStation
          );

          // Detect passenger train standing at platform right beside the player!
          let foundTrainRef: typeof nearbyBoardableTrainRef.current = null;
          if (
            !isNowInside &&
            !enteredBldNow &&
            !isDrivingNow &&
            ch.mode !== 'in_uber' &&
            ch.mode !== 'in_bus' &&
            ch.mode !== 'in_train'
          ) {
            const smBoard = smoothClockRef.current.smoothMin;
            const wholeBoardM = Math.floor(smBoard);
            const liveTrainsNow = getAllLiveTrainSnapshots(wholeBoardM, smBoard - wholeBoardM);
            let bestDist = 175;
            for (const lt of liveTrainsNow) {
              if (!lt.spec.isPassenger || lt.status !== 'at_station' || !lt.currentStation) continue;
              for (const car of lt.cars) {
                if (car.wagonKind === 'loco') continue;
                const d = Math.hypot(ch.x - car.x, ch.y - car.y);
                if (d < bestDist) {
                  bestDist = d;
                  foundTrainRef = {
                    trainId: lt.spec.id,
                    trainNumber: lt.spec.number,
                    trainName: lt.spec.name,
                    stationId: lt.currentStation.id,
                    stationCity: lt.currentStation.city,
                    x: car.x,
                    y: car.y,
                  };
                }
              }
            }
          }
          nearbyBoardableTrainRef.current = foundTrainRef;
          setNearbyBoardableTrain((prev) => {
            if (!foundTrainRef && !prev) return prev;
            if (
              foundTrainRef &&
              prev &&
              prev.trainId === foundTrainRef.trainId &&
              prev.stationId === foundTrainRef.stationId
            ) {
              return prev;
            }
            return foundTrainRef
              ? {
                  trainId: foundTrainRef.trainId,
                  trainNumber: foundTrainRef.trainNumber,
                  trainName: foundTrainRef.trainName,
                  stationId: foundTrainRef.stationId,
                  stationCity: foundTrainRef.stationCity,
                }
              : null;
          });

          if (ch.mode === 'in_bus' && busRideRef.current) {
            const ride = busRideRef.current;
            const myBus = cityBusesRef.current.find((b) => b.id === ride.busId);
            if (myBus) {
              const atSpec = getBusStopById(myBus.atStopId);
              const targetSpec = getBusStopById(ride.targetStopId);
              const nextHud = {
                busId: myBus.id,
                nextStopName: myBus.nextStopName,
                atStopName: atSpec?.shortName ?? null,
                ticketMode: ride.ticketMode,
                targetStopName: targetSpec?.shortName ?? null,
                requestExit: ride.requestNextStopExit,
              };
              setActiveBusRideHud((prev) =>
                prev &&
                prev.nextStopName === nextHud.nextStopName &&
                prev.atStopName === nextHud.atStopName &&
                prev.requestExit === nextHud.requestExit
                  ? prev
                  : nextHud
              );
            }
          }

          if (ch.mode === 'in_train' && trainRideRef.current) {
            const tRide = trainRideRef.current;
            const smHud = smoothClockRef.current.smoothMin;
            const wholeHudM = Math.floor(smHud);
            const snapHud = getAllLiveTrainSnapshots(wholeHudM, smHud - wholeHudM).find(
              (t) => t.spec.id === tRide.trainId
            );
            if (snapHud) {
              const targetSpec = tRide.targetStationId
                ? getRailwayStationById(tRide.targetStationId)
                : undefined;
              const nextTrainHud: ActiveTrainRideHudState = {
                trainId: snapHud.spec.id,
                trainNumber: snapHud.spec.number,
                trainName: snapHud.spec.name,
                operator: snapHud.spec.operator,
                speedKmh: snapHud.speedKmh,
                status: snapHud.status,
                doorsOpen: snapHud.doorsOpen,
                atStationName: snapHud.currentStation?.city ?? null,
                atStationPlatform: snapHud.currentStation?.platformNumber ?? null,
                nextStationName: snapHud.nextStation.city,
                etaMinutes: snapHud.etaMinutes,
                hasValidTicket: tRide.hasValidTicket,
                targetStationName: targetSpec?.city ?? null,
                requestExit: tRide.requestNextStopExit,
                carIndex: tRide.carIndex,
                seatCarIndex: tRide.seatCarIndex,
                seatId: tRide.seatId,
                cars: snapHud.cars,
              };
              setActiveTrainRideHud((prev) =>
                prev &&
                prev.speedKmh === nextTrainHud.speedKmh &&
                prev.status === nextTrainHud.status &&
                prev.atStationName === nextTrainHud.atStationName &&
                prev.nextStationName === nextTrainHud.nextStationName &&
                prev.etaMinutes === nextTrainHud.etaMinutes &&
                prev.requestExit === nextTrainHud.requestExit &&
                prev.carIndex === nextTrainHud.carIndex &&
                prev.seatCarIndex === nextTrainHud.seatCarIndex &&
                prev.seatId === nextTrainHud.seatId &&
                prev.hasValidTicket === nextTrainHud.hasValidTicket
                  ? prev
                  : nextTrainHud
              );
            }
          }

          // 4. Near player's own parked vehicle + Keyless Go proximity auto-unlock / auto-lock
          let isNearOwn = false;
          if (
            activeOwnedCarRef.current &&
            ch.mode !== 'manual_drive' &&
            ch.mode !== 'auto_drive' &&
            ch.mode !== 'in_uber' &&
            ch.mode !== 'car_passenger'
          ) {
            const ownPos = getOwnCarWorldPos(saveRef.current);
            const distToOwnCar = Math.hypot(ch.x - ownPos.x, ch.y - ownPos.y);
            isNearOwn = distToOwnCar < 92;

            // Real Keyless Go proximity detection (only outdoors on foot and only if car actually has Keyless & legal key)
            if (ch.mode === 'free_roam' && !isNowInside && !isPrisonWorldNow && !isInsideAnyBuildingNow) {
              const curCar = ensureCarKeyProfile(activeOwnedCarRef.current);
              const kp = curCar.keyProfile;
              const prox = keylessProximityRef.current;
              const keyCfg = normalizeCarKeySettings(saveRef.current.carKeySettings);
              if (kp && kp.hasKeyless && kp.hasLegalKey) {
                const unlockRange = keyCfg.keylessRangePx;
                const lockRange = unlockRange + 28;
                if (prox.carId !== curCar.id) {
                  prox.carId = curCar.id;
                  prox.wasInsideRange = distToOwnCar <= unlockRange;
                  prox.manualLockSuppressUntilLeave = false;
                } else {
                  const nowKeyMs = performance.now();
                  if (!prox.wasInsideRange && distToOwnCar <= unlockRange) {
                    prox.wasInsideRange = true;
                    if (
                      keyCfg.keylessAutoUnlock &&
                      kp.isLocked &&
                      !prox.manualLockSuppressUntilLeave &&
                      nowKeyMs - prox.lastAutoMs > 1200
                    ) {
                      prox.lastAutoMs = nowKeyMs;
                      if (keyCfg.lockSoundEnabled) playKeyFobChirpAudio(false);
                      if (keyCfg.blinkerAnimationEnabled) triggerKeyFobBlinkerPulse('unlock');
                      if (keylessTransitionTimerRef.current) {
                        window.clearTimeout(keylessTransitionTimerRef.current);
                      }
                      setKeylessHudTransition('unlocking');
                      keylessTransitionTimerRef.current = window.setTimeout(() => {
                        setKeylessHudTransition('idle');
                      }, 340);
                      const unlockedProfile = { ...kp, isLocked: false, hazardLightsOn: false };
                      const nextSave = updateActiveVehicleKeyInSave(
                        saveRef.current,
                        curCar,
                        unlockedProfile
                      );
                      saveRef.current = nextSave;
                      onUpdateSaveRef.current(nextSave);
                      showToast('ok', '⚡ Keyless Go: Automatycznie odblokowano pojazd');
                    }
                  } else if (prox.wasInsideRange && distToOwnCar > lockRange) {
                    prox.wasInsideRange = false;
                    prox.manualLockSuppressUntilLeave = false;
                    if (
                      keyCfg.keylessAutoLock &&
                      !kp.isLocked &&
                      nowKeyMs - prox.lastAutoMs > 1200
                    ) {
                      prox.lastAutoMs = nowKeyMs;
                      if (keyCfg.lockSoundEnabled) playKeyFobChirpAudio(true);
                      if (keyCfg.blinkerAnimationEnabled) triggerKeyFobBlinkerPulse('lock');
                      if (keylessTransitionTimerRef.current) {
                        window.clearTimeout(keylessTransitionTimerRef.current);
                      }
                      setKeylessHudTransition('locking');
                      keylessTransitionTimerRef.current = window.setTimeout(() => {
                        setKeylessHudTransition('idle');
                      }, 340);
                      const lockedProfile = { ...kp, isLocked: true, hazardLightsOn: false };
                      const nextSave = updateActiveVehicleKeyInSave(
                        saveRef.current,
                        curCar,
                        lockedProfile
                      );
                      saveRef.current = nextSave;
                      onUpdateSaveRef.current(nextSave);
                      showToast('ok', '⚡ Keyless Go: Automatycznie zamknięto pojazd');
                    }
                  }
                }
              }
            }
          }
          nearOwnCarRef.current = isNearOwn;
          setNearOwnCar((prev) => (prev === isNearOwn ? prev : isNearOwn));

          homeHotspotPosRef.current = validEnteredHome
            ? {
                bed: validEnteredHome.bedHotspotPos,
                fridge: validEnteredHome.fridgeHotspotPos,
                table: validEnteredHome.tableHotspotPos,
                wc: validEnteredHome.wcHotspotPos,
              }
            : null;
          const isNearBedNow = Boolean(
            validEnteredHome &&
              Math.hypot(ch.x - validEnteredHome.bedHotspotPos.x, ch.y - validEnteredHome.bedHotspotPos.y) < 96
          );
          nearHomeBedRef.current = isNearBedNow;
          setNearHomeBed((prev) => (prev === isNearBedNow ? prev : isNearBedNow));

          const isNearFridgeNow = Boolean(
            validEnteredHome &&
              Math.hypot(ch.x - validEnteredHome.fridgeHotspotPos.x, ch.y - validEnteredHome.fridgeHotspotPos.y) < 94
          );
          nearHomeFridgeRef.current = isNearFridgeNow;
          setNearHomeFridge((prev) => (prev === isNearFridgeNow ? prev : isNearFridgeNow));

          const isNearTableNow = Boolean(
            validEnteredHome &&
              Math.hypot(ch.x - validEnteredHome.tableHotspotPos.x, ch.y - validEnteredHome.tableHotspotPos.y) < 92
          );
          nearHomeTableRef.current = isNearTableNow;
          setNearHomeTable((prev) => (prev === isNearTableNow ? prev : isNearTableNow));

          const isNearHomeWcNow = Boolean(
            validEnteredHome &&
              Math.hypot(ch.x - validEnteredHome.wcHotspotPos.x, ch.y - validEnteredHome.wcHotspotPos.y) < 95
          );
          nearHomeWcRef.current = isNearHomeWcNow;
          setNearHomeWc((prev) => (prev === isNearHomeWcNow ? prev : isNearHomeWcNow));

          const curBldForWc = activeInteriorBuildingRef.current;
          const isNearBldWcNow = Boolean(
            curBldForWc &&
              curBldForWc.hasWc &&
              curBldForWc.wcPos &&
              Math.hypot(ch.x - curBldForWc.wcPos.x, ch.y - curBldForWc.wcPos.y) < 90
          );
          nearBuildingWcRef.current = isNearBldWcNow;
          setNearBuildingWc((prev) => (prev === isNearBldWcNow ? prev : isNearBldWcNow));

          // 6. Sync live in-scenery car cockpit telemetry (speed, gear, GPS, nearby patrol radar, dynamic speed zone, BSM & fotoradar)
          if (activeDriveRef.current && (ch.mode === 'manual_drive' || ch.mode === 'auto_drive')) {
            const dNow = activeDriveRef.current;
            const dZone = getRoadZoneInfoAtPoint(dNow.x, dNow.y);
            const cosA = Math.cos(dNow.angle);
            const sinA = Math.sin(dNow.angle);
            let bsmLeftNow = false;
            let bsmRightNow = false;
            for (const tc of trafficCarsRef.current) {
              const dx = tc.x - dNow.x;
              const dy = tc.y - dNow.y;
              if (Math.abs(dx) > 150 || Math.abs(dy) > 150) continue;
              const fwd = dx * cosA + dy * sinA;
              const lat = -dx * sinA + dy * cosA;
              if (fwd > -115 && fwd < 38 && Math.abs(lat) > 16 && Math.abs(lat) < 92) {
                if (lat < 0) bsmLeftNow = true;
                else bsmRightNow = true;
              }
            }
            for (const bus of cityBusesRef.current) {
              const dx = bus.x - dNow.x;
              const dy = bus.y - dNow.y;
              if (Math.abs(dx) > 170 || Math.abs(dy) > 170) continue;
              const fwd = dx * cosA + dy * sinA;
              const lat = -dx * sinA + dy * cosA;
              if (fwd > -135 && fwd < 45 && Math.abs(lat) > 18 && Math.abs(lat) < 100) {
                if (lat < 0) bsmLeftNow = true;
                else bsmRightNow = true;
              }
            }
            let policeBehindNow = false;
            const patrolDist = patrol.active ? Math.hypot(patrol.x - dNow.x, patrol.y - dNow.y) : Infinity;
            if (patrol.active && patrolDist < 500) {
              const pDx = patrol.x - dNow.x;
              const pDy = patrol.y - dNow.y;
              const pFwd = pDx * cosA + pDy * sinA;
              const pLat = -pDx * sinA + pDy * cosA;
              if (pFwd > -115 && pFwd < 38 && Math.abs(pLat) > 16 && Math.abs(pLat) < 92) {
                if (pLat < 0) bsmLeftNow = true;
                else bsmRightNow = true;
              }
              if (pFwd < 90) {
                policeBehindNow = true;
              }
            }
            let nearestCamDistM: number | null = null;
            for (const cam of WORLD_SPEED_CAMERAS) {
              const cdx = cam.x - dNow.x;
              const cdy = cam.y - dNow.y;
              if (Math.abs(cdx) > 540 || Math.abs(cdy) > 540) continue;
              const fwd = cdx * cosA + cdy * sinA;
              const lat = -cdx * sinA + cdy * cosA;
              if (fwd > 12 && fwd < 520 && Math.abs(lat) < 120) {
                const distM = Math.max(15, Math.round(fwd * 0.45));
                if (nearestCamDistM === null || distM < nearestCamDistM) {
                  nearestCamDistM = distM;
                }
              }
            }
            const patrolNearNow = patrol.active && patrolDist < 420;
            const steerDegNow = Math.round((dNow.steerInput || 0) * 48);
            const nonHomologatedOnPublicRoadNow = Boolean(
              activeOwnedCarRef.current?.motoSpec &&
                !activeOwnedCarRef.current.motoSpec.hasHomologation &&
                isPointOnPavedSurface(dNow.x, dNow.y)
            );
            const nextDriveHud = {
              speedKmh: dNow.speedKmh,
              rpm: Math.round(liveEngineRpmRef.current),
              gear: dNow.gear,
              gearLabel: liveEngineGearRef.current.gearLabel,
              gearNum: liveEngineGearRef.current.gearNum,
              throttle: liveEngineGearRef.current.throttle,
              isAutopilot: ch.mode === 'auto_drive',
              destLabel: dNow.autopilotTarget?.label || dNow.destLabel || '',
              patrolNearby: patrolNearNow,
              streetName: dZone.roadName,
              speedLimitKmh: dZone.speedLimitKmh,
              roadBadge: dZone.badge,
              inBuiltUpArea: dZone.inBuiltUpArea,
              inTunnel: isPointInCityTunnel(dNow.x, dNow.y),
              steerDeg: steerDegNow,
              braking: dNow.braking,
              bsmLeft: bsmLeftNow,
              bsmRight: bsmRightNow,
              policeBehind: policeBehindNow,
              fotoradarAheadM: nearestCamDistM,
              nonHomologatedOnPublicRoad: nonHomologatedOnPublicRoadNow,
            };
            setEngineTempHud((prev) => {
              const rounded = Math.round(engineTempRef.current);
              return Math.abs(prev - rounded) >= 1 ? rounded : prev;
            });
            setDriveHud((prev) =>
              prev.speedKmh === nextDriveHud.speedKmh &&
              Math.abs(prev.rpm - nextDriveHud.rpm) < 28 &&
              prev.gear === nextDriveHud.gear &&
              prev.gearLabel === nextDriveHud.gearLabel &&
              prev.isAutopilot === nextDriveHud.isAutopilot &&
              prev.destLabel === nextDriveHud.destLabel &&
              prev.patrolNearby === nextDriveHud.patrolNearby &&
              prev.streetName === nextDriveHud.streetName &&
              prev.speedLimitKmh === nextDriveHud.speedLimitKmh &&
              prev.roadBadge === nextDriveHud.roadBadge &&
              prev.inTunnel === nextDriveHud.inTunnel &&
              prev.steerDeg === nextDriveHud.steerDeg &&
              prev.braking === nextDriveHud.braking &&
              prev.bsmLeft === nextDriveHud.bsmLeft &&
              prev.bsmRight === nextDriveHud.bsmRight &&
              prev.policeBehind === nextDriveHud.policeBehind &&
              prev.fotoradarAheadM === nextDriveHud.fotoradarAheadM &&
              prev.nonHomologatedOnPublicRoad === nextDriveHud.nonHomologatedOnPublicRoad
                ? prev
                : nextDriveHud
            );
          }
        }
      }
    };

    const renderScene = (
      realNowMs: number,
      simNowSec: number,
      frameDt: number,
      smoothTimeMinutes: number
    ) => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const cw = container.clientWidth;
      const chH = container.clientHeight;
      if (cw <= 0 || chH <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(cw * dpr);
      const targetH = Math.round(chH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const nowMs = realNowMs;
      const nowSec = simNowSec;
      const sNow = saveRef.current;
      const lighting: DayNightLighting = getDayNightLighting(smoothTimeMinutes);
      const player = charRef.current;
      const isPip = modeRef.current === 'pip';
      const inPrisonWorld = isPlayerInPrison(sNow) && Boolean(getLegalState(sNow).prisonSentence);

      const bubbleObj = overheadBubbleRef.current;
      const bubbleText = bubbleObj && bubbleObj.untilMs > nowMs ? bubbleObj.text : null;
      const isSmokingNow = smokingRef.current.activeUntilMs > nowMs;

      // Compute realistic, smooth cannabis & amphetamine visual parameters (zero abrupt snaps, zero HUD interference)
      const cannabisCi = cannabisSmoothIntensityRef.current;
      const amphIntensity = amphetamineSmoothIntensityRef.current;
      const subVisLive = computeSubstanceVisuals(sNow.substances, sNow.currentDate);
      const rawFocusPulse = Math.max(
        0,
        Math.sin(nowSec * 0.46) * Math.sin(nowSec * 0.19 + 1.05)
      );
      const cannabisFocusDrift = cannabisCi > 0.05 ? Math.pow(rawFocusPulse, 2.2) * cannabisCi : 0;
      const cannabisTiltRad =
        cannabisCi > 0.02
          ? (Math.sin(nowSec * 0.36) * 0.014 + Math.sin(nowSec * 0.21 + 0.7) * 0.0055) * cannabisCi
          : 0;
      const exprState = cannabisExprRef.current;
      const exprProg =
        exprState.type !== 'relaxed' && exprState.durationSec > 0
          ? clamp((nowSec - exprState.startedAtSec) / exprState.durationSec, 0, 1)
          : 0;

      const applyBaseSceneStyles = (nextFilter: string, nextTransform: string) => {
        if (lastCanvasCssFilterRef.current !== nextFilter || canvas.style.filter !== nextFilter) {
          lastCanvasCssFilterRef.current = nextFilter;
          canvas.style.filter = nextFilter;
        }
        if (
          lastCanvasCssTransformRef.current !== nextTransform ||
          canvas.style.transform !== nextTransform
        ) {
          lastCanvasCssTransformRef.current = nextTransform;
          canvas.style.transform = nextTransform;
        }
      };

      const runAmphetaminePostLayer = () => {
        const fxCanvas = amphetamineFxCanvasRef.current;
        const hasActiveAmph = Math.abs(amphIntensity) > 0.008;

        if (fxCanvas) {
          const amphStyles = renderAmphetamineFxLayer({
            sourceCanvas: canvas,
            fxCanvas,
            cw,
            chH,
            intensity: amphIntensity,
            nowSec,
            camVelX: sceneCamVelRef.current.vx,
            camVelY: sceneCamVelRef.current.vy,
            baseGrayscalePct:
              amphIntensity < 0 ? Math.max(0, subVisLive.grayscalePct - Math.round(-amphIntensity * 38)) : subVisLive.grayscalePct,
            reducedMotion: reducedMotionRef.current,
          });
          if (hasActiveAmph) {
            applyBaseSceneStyles(amphStyles.canvasFilter, amphStyles.canvasTransform);
            return;
          }
        }

        // Fallback to cannabis or baseline sober filter when amphetamine intensity is 0
        let nextFilter = '';
        if (cannabisCi > 0.015) {
          const parts: string[] = [];
          if (subVisLive.grayscalePct > 0) {
            parts.push(`grayscale(${subVisLive.grayscalePct}%)`);
          }
          const blurPx = (cannabisCi * 0.92 + cannabisFocusDrift * 0.82).toFixed(2);
          const satPct = Math.max(
            75,
            Math.round(100 + cannabisCi * 20 - subVisLive.grayscalePct * 0.35)
          );
          const conPct = Math.round(100 + cannabisCi * 3.5);
          const briPct = (100 + cannabisCi * 3.2).toFixed(1);
          const sepPct = (cannabisCi * 5.5).toFixed(1);
          parts.push(
            `blur(${blurPx}px)`,
            `saturate(${satPct}%)`,
            `contrast(${conPct}%)`,
            `brightness(${briPct}%)`,
            `sepia(${sepPct}%)`
          );
          nextFilter = parts.join(' ');
        } else if (subVisLive.cssFilter !== 'none') {
          nextFilter = subVisLive.cssFilter;
        }
        applyBaseSceneStyles(nextFilter, '');
      };

      const updateCameraWithCannabisLag = (targetX: number, targetY: number) => {
        const prevX = cameraRef.current.x;
        const prevY = cameraRef.current.y;
        const jumpDist = Math.hypot(targetX - prevX, targetY - prevY);
        if (cannabisCi > 0.025 && jumpDist < 650) {
          // Gentle follow lag + subtle slow ambient sway (no jerky or sudden motion)
          const followRate = 16.5 - cannabisCi * 12.2;
          const swayX = Math.sin(nowSec * 0.51) * 5.2 * cannabisCi;
          const swayY = Math.cos(nowSec * 0.39) * 4.0 * cannabisCi;
          const stepAlpha = Math.min(1, frameDt * followRate);
          cameraRef.current.x = prevX + (targetX + swayX - prevX) * stepAlpha;
          cameraRef.current.y = prevY + (targetY + swayY - prevY) * stepAlpha;
        } else {
          cameraRef.current.x = targetX;
          cameraRef.current.y = targetY;
        }

        if (jumpDist < 650 && (cannabisCi > 0.025 || Math.abs(amphIntensity) > 0.01)) {
          const instVx = (cameraRef.current.x - prevX) / Math.max(0.001, frameDt);
          const instVy = (cameraRef.current.y - prevY) / Math.max(0.001, frameDt);
          const velSmooth = Math.min(1, frameDt * 9);
          sceneCamVelRef.current.vx += (instVx - sceneCamVelRef.current.vx) * velSmooth;
          sceneCamVelRef.current.vy += (instVy - sceneCamVelRef.current.vy) * velSmooth;
          cannabisCamVelRef.current.vx = sceneCamVelRef.current.vx;
          cannabisCamVelRef.current.vy = sceneCamVelRef.current.vy;
        } else {
          sceneCamVelRef.current.vx = 0;
          sceneCamVelRef.current.vy = 0;
          cannabisCamVelRef.current.vx = 0;
          cannabisCamVelRef.current.vy = 0;
        }
      };

      const cannabisCanvasVisual =
        cannabisCi > 0.02
          ? {
              intensity: cannabisCi,
              focusDrift: cannabisFocusDrift,
              cameraTiltRad: cannabisTiltRad,
              camVelX: cannabisCamVelRef.current.vx,
              camVelY: cannabisCamVelRef.current.vy,
              wavePhase: nowSec * 1.15,
            }
          : undefined;

      if (inPrisonWorld) {
        const scale = isPip
          ? Math.max(cw / 310, chH / 220)
          : cw < 720
            ? 0.82
            : cw < 1200
              ? 0.9
              : 0.96;
        prevRenderModeRef.current = modeRef.current;
        updateCameraWithCannabisLag(player.x, player.y);
        cameraRef.current.scale = scale;

        const prisonAppearance = getPlayerAppearance(sNow);
        const prisonCombo = getEquippedClothingCombo(sNow);
        const prisonMoodInfo = getHappinessStageInfo(sNow.happiness, sNow.substances);

        renderPrisonWorldCanvas({
          ctx,
          cw,
          chH,
          dpr,
          scale,
          camX: cameraRef.current.x,
          camY: cameraRef.current.y,
          nowSec,
          lighting,
          player: {
            x: player.x,
            y: player.y,
            angle: player.angle,
            walkPhase: player.walkPhase,
            isMoving: player.isMoving,
            seated: false,
            doorAngle: 0,
            hiddenInVehicle: false,
            gender: prisonAppearance.gender,
            skinHex: prisonAppearance.skinHex,
            hairHex: prisonAppearance.hairHex,
            hairStyle: prisonAppearance.hairStyle,
            outfitShirtHex: '#ea580c',
            outfitShirtAccentHex: '#f97316',
            outfitPantsHex: '#c2410c',
            outfitShoesHex: prisonCombo.shoes.primaryHex,
            energyPct: sNow.energy,
            happinessPct: prisonMoodInfo.value,
            smokingActive: isSmokingNow,
            smokingIsVape: smokingRef.current.isVape,
            smokingIsCannabis: smokingRef.current.isCannabis,
            smokingDoseGrams: smokingRef.current.doseGrams,
            overheadBubbleText: bubbleText,
            cannabisIntensity: cannabisCi,
            cannabisExpr: exprState.type,
            cannabisExprProgress: exprProg,
          },
          prisonState: getPrisonState(sNow),
          nearbyInmateId: nearbyInmateIdRef.current,
          selectedInmateId: selectedInmateIdRef.current,
          nearCellBed: nearPrisonBedRef.current,
          cannabisVisual: cannabisCanvasVisual,
          amphetamineIntensity: amphIntensity,
        });
        // Project prison inmate & cell bed anchors for on-object chips
        if (!isPip && (prisonInmatePosRef.current || prisonBedPosRef.current)) {
          const nextPrisonAnchors: NonNullable<typeof sceneAnchors> = {
            cw: Math.round(cw),
            ch: Math.round(chH),
          };
          if (prisonInmatePosRef.current) {
            nextPrisonAnchors.prisonInmate = {
              x: Math.round((prisonInmatePosRef.current.x - cameraRef.current.x) * scale + cw / 2),
              y: Math.round((prisonInmatePosRef.current.y - cameraRef.current.y) * scale + chH / 2),
            };
          }
          if (prisonBedPosRef.current) {
            nextPrisonAnchors.prisonBed = {
              x: Math.round((prisonBedPosRef.current.x - cameraRef.current.x) * scale + cw / 2),
              y: Math.round((prisonBedPosRef.current.y - cameraRef.current.y) * scale + chH / 2),
            };
          }
          const prevA = sceneAnchorsRef.current;
          const changed =
            !prevA ||
            prevA.cw !== nextPrisonAnchors.cw ||
            prevA.ch !== nextPrisonAnchors.ch ||
            Boolean(prevA.prisonInmate) !== Boolean(nextPrisonAnchors.prisonInmate) ||
            Boolean(prevA.prisonBed) !== Boolean(nextPrisonAnchors.prisonBed) ||
            (prevA.prisonInmate &&
              nextPrisonAnchors.prisonInmate &&
              (Math.abs(prevA.prisonInmate.x - nextPrisonAnchors.prisonInmate.x) >= 3 ||
                Math.abs(prevA.prisonInmate.y - nextPrisonAnchors.prisonInmate.y) >= 3)) ||
            (prevA.prisonBed &&
              nextPrisonAnchors.prisonBed &&
              (Math.abs(prevA.prisonBed.x - nextPrisonAnchors.prisonBed.x) >= 3 ||
                Math.abs(prevA.prisonBed.y - nextPrisonAnchors.prisonBed.y) >= 3));
          if (changed) {
            sceneAnchorsRef.current = nextPrisonAnchors;
            setSceneAnchors(nextPrisonAnchors);
          }
        } else if (sceneAnchorsRef.current !== null) {
          sceneAnchorsRef.current = null;
          setSceneAnchors(null);
        }
        runAmphetaminePostLayer();
        return;
      }

      // Smooth camera tracking with user-controllable Zoom across the 12800×5200 world
      const isPlayerInCarNow =
        player.mode === 'manual_drive' ||
        player.mode === 'auto_drive' ||
        player.mode === 'in_uber' ||
        player.mode === 'in_bus' ||
        player.mode === 'in_train' ||
        player.mode === 'car_passenger';
      const curDriveSpeed = activeDriveRef.current?.speedKmh ?? 0;
      const lukSessCam = mordLukSessionRef.current;
      let scale: number;
      if (isPip) {
        scale = Math.max(cw / 330, chH / 240);
      } else if (lukSessCam) {
        const baseScale = cw < 720 ? 0.78 : cw < 1200 ? 0.92 : 1.04;
        scale = clamp(baseScale * mapZoomRef.current, 0.55, 1.35);
      } else {
        const baseScale = cw < 720 ? 0.78 : cw < 1200 ? 0.88 : 0.96;
        const drivingZoomFactor =
          isPlayerInCarNow && curDriveSpeed > 95 ? 0.68 : isPlayerInCarNow ? 0.82 : 1;
        scale = clamp(baseScale * drivingZoomFactor * mapZoomRef.current, 0.24, 1.45);
      }

      const ridingBusNow =
        player.mode === 'in_bus' && busRideRef.current
          ? cityBusesRef.current.find((b) => b.id === busRideRef.current?.busId) ?? null
          : null;

      const ridingTrainNow = (() => {
        if (player.mode !== 'in_train' || !trainRideRef.current) return null;
        const smCam = smoothClockRef.current.smoothMin;
        const wholeCamM = Math.floor(smCam);
        const snapCam = getAllLiveTrainSnapshots(wholeCamM, smCam - wholeCamM).find(
          (t) => t.spec.id === trainRideRef.current?.trainId
        );
        if (!snapCam) return null;
        return (
          snapCam.cars.find((c) => c.index === trainRideRef.current?.carIndex) ??
          snapCam.cars[1] ??
          snapCam.cars[0] ??
          null
        );
      })();

      const focusX = lukSessCam
        ? lukSessCam.x
        : ridingTrainNow
          ? ridingTrainNow.x
          : ridingBusNow
            ? ridingBusNow.x
            : player.mode === 'in_uber' && uberRef.current.active
              ? uberRef.current.x
              : activeDriveRef.current && (player.mode === 'auto_drive' || player.mode === 'manual_drive')
                ? activeDriveRef.current.x
                : player.x;
      const focusY = lukSessCam
        ? lukSessCam.y
        : ridingTrainNow
          ? ridingTrainNow.y
          : ridingBusNow
            ? ridingBusNow.y
            : player.mode === 'in_uber' && uberRef.current.active
              ? uberRef.current.y
              : activeDriveRef.current && (player.mode === 'auto_drive' || player.mode === 'manual_drive')
                ? activeDriveRef.current.y
                : player.y;

      prevRenderModeRef.current = modeRef.current;
      updateCameraWithCannabisLag(focusX, focusY);
      cameraRef.current.scale = scale;

      const ownedCar = activeOwnedCarRef.current;
      const drv = activeDriveRef.current;
      const ownPos = ownedCar ? (drv ? { x: drv.x, y: drv.y, angle: drv.angle } : getOwnCarWorldPos(sNow)) : null;

      const activeBike =
        (sNow.ownedBikes || []).find((b) => b.id === sNow.selectedBikeId) ??
        (sNow.ownedBikes || [])[0] ??
        null;
      const renderAccessibleHomeIds = getAccessibleHomeBuildingIds(sNow);
      const renderEnteredHomeLayoutRaw =
        !inPrisonWorld &&
        player.mode !== 'auto_drive' &&
        player.mode !== 'manual_drive' &&
        player.mode !== 'in_bus' &&
        player.mode !== 'in_train'
          ? getHomeLayoutAtPoint(player.x, player.y)
          : null;
      const renderEnteredHomeLayout =
        renderEnteredHomeLayoutRaw &&
        !isPlayerHomeless(sNow) &&
        renderAccessibleHomeIds.has(renderEnteredHomeLayoutRaw.buildingId)
          ? renderEnteredHomeLayoutRaw
          : null;
      const activeBikeSpec = activeBike ? getBikeCatalogById(activeBike.modelId) : null;
      const isRidingBikeNow =
        Boolean(sNow.isRidingBikeInLive && activeBike) &&
        !renderEnteredHomeLayout &&
        player.mode !== 'seated';

      const cyganAvailNow = getCyganAlleyAvailability(
        sNow.currentDate,
        sNow.currentTimeMinutes,
        Boolean(sNow.equippedGear?.balaclavaId)
      );

      // Project nearby or active carjacked vehicle to screen coordinates for beside-vehicle UI
      const anchorCar =
        carjackingSceneRef.current
          ? { x: carjackingSceneRef.current.carX, y: carjackingSceneRef.current.carY }
          : nearbyTrafficCarRef.current
            ? { x: nearbyTrafficCarRef.current.x, y: nearbyTrafficCarRef.current.y }
            : null;
      if (anchorCar && !inPrisonWorld) {
        const sx = Math.round((anchorCar.x - cameraRef.current.x) * scale + cw / 2);
        const sy = Math.round((anchorCar.y - cameraRef.current.y) * scale + chH / 2);
        const prevPos = nearbyTrafficCarScreenPosRef.current;
        if (
          !prevPos ||
          Math.abs(prevPos.x - sx) >= 3 ||
          Math.abs(prevPos.y - sy) >= 3 ||
          prevPos.cw !== Math.round(cw) ||
          prevPos.ch !== Math.round(chH)
        ) {
          const nextPos = { x: sx, y: sy, cw: Math.round(cw), ch: Math.round(chH) };
          nearbyTrafficCarScreenPosRef.current = nextPos;
          setNearbyTrafficCarScreenPos(nextPos);
        }
      } else if (nearbyTrafficCarScreenPosRef.current !== null) {
        nearbyTrafficCarScreenPosRef.current = null;
        setNearbyTrafficCarScreenPos(null);
      }

      // Project all nearby interactive objects to screen coordinates for compact on-object action chips
      if (!isPip && !inPrisonWorld) {
        const projPt = (wx: number, wy: number) => ({
          x: Math.round((wx - cameraRef.current.x) * scale + cw / 2),
          y: Math.round((wy - cameraRef.current.y) * scale + chH / 2),
        });
        const nextAnchors: NonNullable<typeof sceneAnchors> = {
          cw: Math.round(cw),
          ch: Math.round(chH),
        };
        if (nearOwnCarRef.current && ownPos && !drv) {
          nextAnchors.ownCar = projPt(ownPos.x, ownPos.y);
        }
        if (nearbyTrafficCarRef.current) {
          nextAnchors.trafficCar = projPt(
            nearbyTrafficCarRef.current.x,
            nearbyTrafficCarRef.current.y
          );
        }
        if (nearbyBreakInCarPosRef.current) {
          nextAnchors.breakInCar = projPt(
            nearbyBreakInCarPosRef.current.x,
            nearbyBreakInCarPosRef.current.y
          );
        }
        if (nearbyParkedBikePosRef.current) {
          nextAnchors.parkedBike = projPt(
            nearbyParkedBikePosRef.current.x,
            nearbyParkedBikePosRef.current.y
          );
        }
        if (nearbyCyclistPosRef.current) {
          nextAnchors.cyclist = projPt(
            nearbyCyclistPosRef.current.x,
            nearbyCyclistPosRef.current.y
          );
        }
        if (nearbyDealerPosRef.current) {
          nextAnchors.dealership = projPt(
            nearbyDealerPosRef.current.x,
            nearbyDealerPosRef.current.y
          );
        }
        if (nearbyServicePosRef.current) {
          nextAnchors.service = projPt(
            nearbyServicePosRef.current.x,
            nearbyServicePosRef.current.y
          );
        }
        if (nearbyDoorwayBuildingRef.current && !activeInteriorBuildingRef.current) {
          nextAnchors.doorway = projPt(
            nearbyDoorwayBuildingRef.current.doorX,
            nearbyDoorwayBuildingRef.current.doorY
          );
        }
        if (nearbyResidentialPosRef.current) {
          nextAnchors.residential = projPt(
            nearbyResidentialPosRef.current.x,
            nearbyResidentialPosRef.current.y
          );
        }
        if (nearbyBusinessPlotPosRef.current) {
          nextAnchors.businessPlot = projPt(
            nearbyBusinessPlotPosRef.current.x,
            nearbyBusinessPlotPosRef.current.y
          );
        }
        if (nearDziuplaZoneRef.current) {
          nextAnchors.dziupla = projPt(DZIUPLA_DRIVE_IN_POS.x, DZIUPLA_DRIVE_IN_POS.y);
        }
        if (nearbyInPostParcelPosRef.current) {
          nextAnchors.inpostParcel = projPt(
            nearbyInPostParcelPosRef.current.x,
            nearbyInPostParcelPosRef.current.y
          );
        }
        if (uberTargetPosRef.current) {
          nextAnchors.uberTarget = projPt(
            uberTargetPosRef.current.x,
            uberTargetPosRef.current.y
          );
        }
        if (nearCyganAlleyRef.current) {
          nextAnchors.cygan = projPt(CYGAN_NPC_POS.x, CYGAN_NPC_POS.y);
        }
        if (nearbyAtmKioskPosRef.current) {
          nextAnchors.atmKiosk = projPt(
            nearbyAtmKioskPosRef.current.x,
            nearbyAtmKioskPosRef.current.y
          );
        }
        if (nearbyBusStopPosRef.current) {
          nextAnchors.busStop = projPt(
            nearbyBusStopPosRef.current.x,
            nearbyBusStopPosRef.current.y
          );
        }
        if (nearbyRailStationPosRef.current) {
          nextAnchors.railwayStation = projPt(
            nearbyRailStationPosRef.current.x,
            nearbyRailStationPosRef.current.y
          );
        }
        if (
          nearbyPlatformDoorwayRef.current &&
          nearbyPlatformDoorwayRef.current.platformDoorX !== undefined &&
          nearbyPlatformDoorwayRef.current.platformDoorY !== undefined
        ) {
          nextAnchors.platformDoor = projPt(
            nearbyPlatformDoorwayRef.current.platformDoorX,
            nearbyPlatformDoorwayRef.current.platformDoorY
          );
        }
        if (nearbyBoardableTrainRef.current) {
          nextAnchors.boardableTrain = projPt(
            nearbyBoardableTrainRef.current.x,
            nearbyBoardableTrainRef.current.y
          );
        }
        if (nearbyFriendSpotPosRef.current) {
          nextAnchors.friendSpot = projPt(
            nearbyFriendSpotPosRef.current.x,
            nearbyFriendSpotPosRef.current.y
          );
        }
        if (nearbyPedestrianPosRef.current) {
          nextAnchors.pedestrian = projPt(
            nearbyPedestrianPosRef.current.x,
            nearbyPedestrianPosRef.current.y
          );
        }
        if (homeHotspotPosRef.current) {
          if (nearHomeBedRef.current) {
            nextAnchors.homeBed = projPt(
              homeHotspotPosRef.current.bed.x,
              homeHotspotPosRef.current.bed.y
            );
          }
          if (nearHomeFridgeRef.current) {
            nextAnchors.homeFridge = projPt(
              homeHotspotPosRef.current.fridge.x,
              homeHotspotPosRef.current.fridge.y
            );
          }
          if (nearHomeTableRef.current) {
            nextAnchors.homeTable = projPt(
              homeHotspotPosRef.current.table.x,
              homeHotspotPosRef.current.table.y
            );
          }
          if (nearHomeWcRef.current) {
            nextAnchors.homeWc = projPt(
              homeHotspotPosRef.current.wc.x,
              homeHotspotPosRef.current.wc.y
            );
          }
        }
        if (activeInteriorBuildingRef.current) {
          nextAnchors.interiorClerk = projPt(
            activeInteriorBuildingRef.current.clerkPos.x,
            activeInteriorBuildingRef.current.clerkPos.y
          );
          if (
            nearBuildingWcRef.current &&
            activeInteriorBuildingRef.current.wcPos
          ) {
            nextAnchors.interiorWc = projPt(
              activeInteriorBuildingRef.current.wcPos.x,
              activeInteriorBuildingRef.current.wcPos.y
            );
          }
        }

        const prevA = sceneAnchorsRef.current;
        const anchorKeys = [
          'ownCar',
          'trafficCar',
          'breakInCar',
          'parkedBike',
          'cyclist',
          'dealership',
          'service',
          'doorway',
          'residential',
          'businessPlot',
          'dziupla',
          'inpostParcel',
          'uberTarget',
          'cygan',
          'atmKiosk',
          'busStop',
          'railwayStation',
          'platformDoor',
          'boardableTrain',
          'friendSpot',
          'pedestrian',
          'homeBed',
          'homeFridge',
          'homeTable',
          'homeWc',
          'interiorClerk',
          'interiorWc',
        ] as const;
        let changed = !prevA || prevA.cw !== nextAnchors.cw || prevA.ch !== nextAnchors.ch;
        if (!changed && prevA) {
          for (const k of anchorKeys) {
            const p0 = prevA[k];
            const p1 = nextAnchors[k];
            if (Boolean(p0) !== Boolean(p1)) {
              changed = true;
              break;
            }
            if (p0 && p1 && (Math.abs(p0.x - p1.x) >= 3 || Math.abs(p0.y - p1.y) >= 3)) {
              changed = true;
              break;
            }
          }
        }
        if (changed) {
          sceneAnchorsRef.current = nextAnchors;
          setSceneAnchors(nextAnchors);
        }
      } else if (isPip && sceneAnchorsRef.current !== null) {
        sceneAnchorsRef.current = null;
        setSceneAnchors(null);
      }

      const renderWeatherNow = resolveLiveWeatherState({
        isoDate: sNow.currentDate,
        timeMinutes: smoothTimeMinutes,
        seasonOverride: seasonOverrideRef.current,
        weatherOverride: weatherOverrideRef.current,
      });

      if (worldParticlesRef.current.length > 0) {
        const pStep = Math.min(0.05, frameDt);
        const aliveParticles: WorldParticle[] = [];
        for (const wp of worldParticlesRef.current) {
          wp.life -= pStep;
          if (wp.life <= 0) continue;
          if (wp.ring) {
            wp.radius += 110 * pStep;
          } else {
            wp.x += wp.vx * pStep;
            wp.y += wp.vy * pStep;
            wp.vx *= 0.94;
            wp.vy *= 0.94;
          }
          aliveParticles.push(wp);
        }
        worldParticlesRef.current = aliveParticles;
      }

      const worldRenderArgs: RenderLiveWorldArgs = {
        ctx,
        cw,
        chH,
        dpr,
        scale,
        camX: cameraRef.current.x,
        camY: cameraRef.current.y,
        nowSec,
        nowMs,
        lighting,
        weather: renderWeatherNow,
        propertyId: getRealEstateState(sNow).propertyId,
        player: (() => {
          const liveAppearance = getPlayerAppearance(sNow);
          const liveCombo = getEquippedClothingCombo(sNow);
          const liveWatch = getEquippedWatch(sNow);
          const liveMoodInfo = getHappinessStageInfo(sNow.happiness, sNow.substances);
          const lowerTopName = liveCombo.top.name.toLowerCase();
          const shortSleeves =
            lowerTopName.includes('t-shirt') ||
            lowerTopName.includes('koszulka') ||
            lowerTopName.includes('polo');

          return {
            x: player.x,
            y: player.y,
            angle: player.angle,
            walkPhase: player.walkPhase,
            isMoving: player.isMoving,
            seated: player.mode === 'seated',
            doorAngle: player.doorAngle,
            hiddenInVehicle:
              player.mode === 'in_uber' ||
              player.mode === 'in_bus' ||
              player.mode === 'in_train' ||
              player.mode === 'car_passenger' ||
              player.mode === 'auto_drive' ||
              player.mode === 'manual_drive',
            ridingBike: isRidingBikeNow,
            bikeColorHex: activeBikeSpec?.frameColor || '#10b981',
            wearingBalaclava: Boolean(sNow.equippedGear?.balaclavaId),
            wearingGloves: Boolean(sNow.equippedGear?.glovesId),
            gender: liveAppearance.gender,
            skinHex: liveAppearance.skinHex,
            hairHex: liveAppearance.hairHex,
            hairStyle: liveAppearance.hairStyle,
            outfitShirtHex: liveCombo.top.primaryHex,
            outfitShirtAccentHex: liveCombo.top.accentHex || '#cbd5e1',
            outfitShortSleeves: shortSleeves,
            outfitPantsHex: liveCombo.bottom.primaryHex,
            outfitShoesHex: liveCombo.shoes.primaryHex,
            watchCaseHex: liveWatch?.caseHex || null,
            energyPct: sNow.energy,
            happinessPct: liveMoodInfo.value,
            smokingActive: isSmokingNow,
            smokingIsVape: smokingRef.current.isVape,
            smokingIsCannabis: smokingRef.current.isCannabis,
            smokingDoseGrams: smokingRef.current.doseGrams,
            overheadBubbleText: bubbleText ?? null,
            cannabisIntensity: cannabisCi,
            cannabisExpr: exprState.type,
            cannabisExprProgress: exprProg,
          };
        })(),
        parkedCars: parkedCarsRef.current,
        nearbyBreakInCarId: nearbyCarIdRef.current,
        nearbyDealershipId: nearbyDealerIdRef.current,
        trafficCars: trafficCarsRef.current,
        nearbyTrafficCarId: nearbyTrafficCarIdRef.current,
        carjackingScene: carjackingSceneRef.current,
        forcedRideCarId: forcedRideRef.current?.carId ?? null,
        forcedRideSeatId: forcedRideRef.current?.seatId ?? null,
        forcedRideStyleLabel: forcedRideRef.current
          ? getForcedRideStyleMeta(forcedRideRef.current.drivingStyle).shortLabel
          : null,
        passengerTrafficCar:
          player.mode === 'car_passenger' && passengerCarContextRef.current?.kind === 'traffic_car'
            ? {
                carId: passengerCarContextRef.current.carId,
                seatId: currentSeatIdRef.current,
                hasDriver: !passengerCarContextRef.current.canTakeDriverSeat,
              }
            : null,
        playerArmedForCarjack: Boolean(getPlayerRobberyWeapon(sNow)),
        dziuplaStoredCount: (sNow.hideout?.storedCars || []).length,
        nearDziuplaZone: nearDziuplaZoneRef.current,
        showDziuplaBeacon: Boolean(
          ownedCar?.isStolenUnregistered &&
            (player.mode === 'manual_drive' || player.mode === 'auto_drive')
        ),
        policePatrol: {
          ...policePatrolRef.current,
          angle:
            policePatrolRef.current.customAngle ??
            (policePatrolRef.current.axis === 'ns'
              ? policePatrolRef.current.lane === 0
                ? -Math.PI / 2
                : Math.PI / 2
              : policePatrolRef.current.lane === 0
                ? Math.PI
                : 0),
        },
        uber: uberRef.current,
        playerVehicle:
          ownedCar && ownPos
            ? (() => {
                const keyCfgNow = normalizeCarKeySettings(sNow.carKeySettings);
                const pulse = keyFobBlinkerPulseRef.current;
                const nowPulseMs = performance.now();
                let keyPulseActive = false;
                if (keyCfgNow.blinkerAnimationEnabled && nowPulseMs < pulse.untilMs) {
                  const dtPulse = nowPulseMs - pulse.startedAtMs;
                  if (pulse.pattern === 'lock') {
                    keyPulseActive =
                      (dtPulse >= 0 && dtPulse <= 170) || (dtPulse >= 330 && dtPulse <= 520);
                  } else if (pulse.pattern === 'unlock') {
                    keyPulseActive =
                      (dtPulse >= 0 && dtPulse <= 280) || (dtPulse >= 420 && dtPulse <= 620);
                  } else {
                    keyPulseActive = dtPulse >= 0 && dtPulse <= 260;
                  }
                }
                const continuousHazard = Boolean(
                  emergencyPullOverRef.current ||
                    (keyCfgNow.blinkerAnimationEnabled && ownedCar.keyProfile?.hazardLightsOn)
                );
                const customSceneryCfg =
                  sNow.customVehicleScenery?.[ownedCar.id] ??
                  (ownedCar.parentsVehicleId
                    ? sNow.customVehicleScenery?.[ownedCar.parentsVehicleId]
                    : undefined);
                const cachedSceneryMedia =
                  getCachedVehicleSceneryMedia(ownedCar.id) ??
                  (ownedCar.parentsVehicleId
                    ? getCachedVehicleSceneryMedia(ownedCar.parentsVehicleId)
                    : undefined);
                return {
                  x: ownPos.x,
                  y: ownPos.y,
                  angle: ownPos.angle,
                  paintHex: ownedCar.config.paintHex || '#2563eb',
                  carClass: getCarClassFromBody(ownedCar.config.bodyType),
                  windowTintPct: ownedCar.config.windowTintPct,
                  spoilerStyle: ownedCar.config.spoilerStyle,
                  motoCategory: ownedCar.motoSpec?.motoCategory,
                  label: `${ownedCar.config.brand} ${ownedCar.config.modelName}`,
                  plateNumber: ownedCar.plateNumber,
                  occupied:
                    player.mode === 'auto_drive' ||
                    player.mode === 'manual_drive' ||
                    (player.mode === 'car_passenger' &&
                      passengerCarContextRef.current?.kind === 'own_car'),
                  highlight: nearOwnCarRef.current,
                  braking: drv?.braking ?? false,
                  reversing: drv?.reversing ?? false,
                  steerInput: drv?.steerInput ?? 0,
                  headlightsMode:
                    player.mode === 'auto_drive' || player.mode === 'manual_drive'
                      ? headlightsModeRef.current
                      : 'off',
                  hazardBlink: continuousHazard || keyPulseActive,
                  hazardBlinkSolid: !continuousHazard && keyPulseActive,
                  trunkOpen: Boolean(ownedCar.keyProfile?.trunkOpen),
                  customTopDownImg:
                    (customSceneryCfg ? customSceneryCfg.topDownApplied : true) &&
                    cachedSceneryMedia?.topDownImg
                      ? cachedSceneryMedia.topDownImg
                      : null,
                  customTopDownRotationDeg: customSceneryCfg?.topDownRotationDeg ?? 0,
                };
              })()
            : null,
        parentsVehicle: sNow.parentsVehicle ?? sNow.startPreferences?.parentsVehicle ?? null,
        ...(() => {
          const pvNow = sNow.parentsVehicle ?? sNow.startPreferences?.parentsVehicle ?? null;
          const pvEntryId = pvNow ? pvNow.vehicleId || `parents_veh_${pvNow.id}` : null;
          const pvCfg = pvEntryId ? sNow.customVehicleScenery?.[pvEntryId] : undefined;
          const pvMedia = pvEntryId ? getCachedVehicleSceneryMedia(pvEntryId) : undefined;
          return {
            parentsVehicleTopDownImg:
              (pvCfg ? pvCfg.topDownApplied : true) && pvMedia?.topDownImg
                ? pvMedia.topDownImg
                : null,
            parentsVehicleTopDownRotationDeg: pvCfg?.topDownRotationDeg ?? 0,
          };
        })(),
        activeDestination: activeDestMarkerRef.current,
        nearHomeFridge: nearHomeFridgeRef.current,
        nearHomeBed: nearHomeBedRef.current,
        tableCash: getTableCash(sNow),
        nearHomeTable: nearHomeTableRef.current,
        nearHomeWc: nearHomeWcRef.current,
        nearBuildingWc: nearBuildingWcRef.current,
        parkedBikes: parkedBikesRef.current,
        nearbyParkedBikeId: nearbyParkedBikeIdRef.current,
        cyclists: cyclistsRef.current,
        nearbyCyclistId: nearbyCyclistIdRef.current,
        homeSearchWarrantActive: Boolean(sNow.legal?.activeHomeSearchWarrant),
        cyganPresent: cyganAvailNow.isPresent,
        nearCyganAlley: nearCyganAlleyRef.current,
        mapAtms: mapAtmsRef.current,
        nearbyAtmKioskId: nearbyAtmKioskIdRef.current,
        pedestrians: pedestriansRef.current,
        nearbyPedestrianId: nearbyPedestrianIdRef.current,
        nearbyFriendSpotId: nearbyFriendSpotIdRef.current,
        activeDriveWaypoints: (() => {
          if (activeDriveRef.current) {
            return activeDriveRef.current.waypoints;
          }
          const dest = activeDestMarkerRef.current;
          if (dest && Math.hypot(dest.x - player.x, dest.y - player.y) < 52) {
            activeDestMarkerRef.current = null;
            walkGpsWaypointsRef.current = [];
            return [];
          }
          const wps = walkGpsWaypointsRef.current;
          while (wps.length > 1 && Math.hypot(wps[0].x - player.x, wps[0].y - player.y) < 55) {
            wps.shift();
          }
          return wps;
        })(),
        showMapDestinationBadges: true,
        activeHidingAlleyId: activeHidingAlleyIdRef.current,
        nearbyResidentialBuildingId: nearbyResidentialBuildingIdRef.current,
        cityBuses: cityBusesRef.current,
        nearbyBusStopId: nearbyBusStopIdRef.current,
        playerBusId: busRideRef.current?.busId ?? null,
        activeInteriorBuilding: activeInteriorBuildingRef.current,
        nearbyDoorwayBuildingId: nearbyDoorwayBuildingRef.current?.id ?? null,
        isInsideHome: Boolean(renderEnteredHomeLayout),
        enteredHomeLayout: renderEnteredHomeLayout,
        activeHomeKey: resolveActiveHomeKey(sNow),
        accessibleHomeBuildingIds: renderAccessibleHomeIds,
        nearbyHomeDoorwayId: nearbyHomeDoorwayIdRef.current,
        isCasinoVipNight: isCasinoNightVipWindow(sNow.currentTimeMinutes),
        businessState: sNow.business,
        nearbyBusinessPlotId: nearbyBusinessPlotIdRef.current,
        cannabisVisual: cannabisCanvasVisual,
        amphetamineIntensity: amphIntensity,
        inpostParcels: (() => {
          const inp = getInteractiveJobsState(sNow).inpost;
          return inp.employed ? inp.activeParcels : [];
        })(),
        uberDriverRide: sNow.uberDriver?.activeRide ?? null,
        mordVisual: (() => {
          const mState = getMordState(sNow);
          const firstBk = mState.activeBookings[0] ?? null;
          const lukNow = mordLukSessionRef.current;
          return {
            queueLabel: firstBk ? firstBk.queueNumber : null,
            activeRoomId: activeMordRoomRef.current?.id ?? null,
            examCar: lukNow
              ? {
                  x: lukNow.x,
                  y: lukNow.y,
                  angle: lukNow.angle,
                  braking: lukNow.braking,
                  reversing: lukNow.reversing,
                  touchedLine: lukNow.touchedLine,
                  hitConeId: lukNow.hitConeId,
                  stage:
                    lukNow.stage === 'drive_forward'
                      ? 'drive_forward'
                      : lukNow.stage === 'reverse_curve'
                      ? 'reverse_curve'
                      : lukNow.stage === 'luk_passed_ready'
                      ? 'luk_passed_ready'
                      : lukNow.stage === 'yard_extra_task'
                      ? 'yard_extra_task'
                      : 'done',
                  activeYardTaskTarget:
                    lukNow.stage === 'yard_extra_task'
                      ? lukNow.extraYardTask === 'yard_park_skew'
                        ? 'skew_park'
                        : lukNow.extraYardTask === 'yard_hill_start'
                        ? 'hill_start'
                        : 'ramp_dock'
                      : lukNow.stage === 'drive_forward'
                      ? 'end'
                      : 'start',
                }
              : null,
          };
        })(),
        liveTrains: (() => {
          const sm = smoothClockRef.current.smoothMin;
          const wholeM = Math.floor(sm);
          return getAllLiveTrainSnapshots(wholeM, sm - wholeM);
        })(),
        currentTimeMinutes: sNow.currentTimeMinutes,
        policeUnits: sNow.policeSystem?.commander?.officers ?? [],
        worldParticles: worldParticlesRef.current,
      };
      const lukRenderSess = mordLukSessionRef.current;
      const isDrivingCockpit3D =
        !isPip &&
        (Boolean(lukRenderSess) ||
          (sceneryCameraModeRef.current === 'cockpit_3d' &&
            (player.mode === 'manual_drive' || player.mode === 'auto_drive') &&
            Boolean(drv)));

      if (isDrivingCockpit3D && (lukRenderSess || drv)) {
        const camPose = lukRenderSess
          ? {
              x: lukRenderSess.x,
              y: lukRenderSess.y,
              angle: lukRenderSess.angle,
              speedKmh: Math.round(Math.abs(lukRenderSess.speed) * DRIVE_PX_TO_KMH),
              steerInput: lukRenderSess.steerInput,
              braking: lukRenderSess.braking,
              gasPressed: keysRef.current.up,
              headlightsMode: 'low' as const,
              inTunnel: isPointInCityTunnel(lukRenderSess.x, lukRenderSess.y),
              isSpeeding: false,
              isMoto: Boolean(lukRenderSess.examVehicle.motoSpec),
              motoCategory: lukRenderSess.examVehicle.motoSpec?.motoCategory,
              cameraViewMode: 'cockpit' as const,
              playerCarPaintHex: lukRenderSess.examVehicle.config.paintHex,
              playerCarIsTruck:
                lukRenderSess.booking.category === 'C' || lukRenderSess.booking.category === 'CE',
              playerCarIsBus: lukRenderSess.booking.category === 'D',
            }
          : {
              x: drv!.x,
              y: drv!.y,
              angle: drv!.angle,
              speedKmh: drv!.speedKmh,
              steerInput: drv!.steerInput,
              braking: drv!.braking,
              gasPressed: keysRef.current.up,
              headlightsMode: headlightsModeRef.current,
              inTunnel: isPointInCityTunnel(drv!.x, drv!.y),
              isSpeeding:
                drv!.speedKmh > getRoadZoneInfoAtPoint(drv!.x, drv!.y).speedLimitKmh + 8,
              isMoto: Boolean(activeOwnedCarRef.current?.motoSpec),
              motoCategory: activeOwnedCarRef.current?.motoSpec?.motoCategory,
              cameraViewMode: vehicleCamRef.current.viewMode,
              playerCarPaintHex: activeOwnedCarRef.current?.config.paintHex,
              playerCarIsTruck: Boolean(
                activeOwnedCarRef.current?.isTruckCatC ||
                  activeOwnedCarRef.current?.config?.isTruckCatC
              ),
              playerCarIsBus: false,
            };

        const mordExamCheckpoint = lukRenderSess
          ? (() => {
              if (lukRenderSess.stage === 'drive_forward') {
                const b = MORD_LUK_GEOMETRY.endBox;
                return {
                  x: b.x + b.w / 2,
                  y: b.y + b.h / 2,
                  label: 'Koperta B',
                  isStopZone: true,
                };
              }
              if (lukRenderSess.stage === 'reverse_curve' || lukRenderSess.stage === 'luk_passed_ready') {
                const b = MORD_LUK_GEOMETRY.startBox;
                return {
                  x: b.x + b.w / 2,
                  y: b.y + b.h / 2,
                  label: 'Koperta A',
                  isStopZone: true,
                };
              }
              if (lukRenderSess.stage === 'yard_extra_task') {
                const b =
                  lukRenderSess.extraYardTask === 'yard_park_skew'
                    ? MORD_LUK_GEOMETRY.skewParkBox
                    : lukRenderSess.extraYardTask === 'yard_hill_start'
                      ? MORD_LUK_GEOMETRY.hillStartBox
                      : MORD_LUK_GEOMETRY.rampDockBox;
                return {
                  x: b.x + b.w / 2,
                  y: b.y + b.h / 2,
                  label:
                    lukRenderSess.extraYardTask === 'yard_park_skew'
                      ? 'Zatoka Skośna'
                      : lukRenderSess.extraYardTask === 'yard_hill_start'
                        ? 'Wzniesienie'
                        : 'Rampa C/CE',
                  isStopZone: true,
                };
              }
              if (lukRenderSess.stage === 'city_route') {
                const wp =
                  lukRenderSess.routeWaypoints[lukRenderSess.routeIndex] ??
                  lukRenderSess.routeWaypoints[lukRenderSess.routeWaypoints.length - 1];
                if (wp) {
                  return {
                    x: wp.x,
                    y: wp.y,
                    label: wp.label,
                    isStopZone: Boolean(wp.requiresFullStop),
                  };
                }
              }
              return null;
            })()
          : null;

        renderLiveWorldCockpit3D(worldRenderArgs, {
          ...camPose,
          cameraZoom: vehicleCamRef.current.zoom,
          cameraHeightOffset: vehicleCamRef.current.heightOffset,
          cameraDistOffset: vehicleCamRef.current.distanceOffset,
          cameraPitchDeg: vehicleCamRef.current.pitchDeg,
          customTopDownImg: lukRenderSess
            ? null
            : worldRenderArgs.playerVehicle?.customTopDownImg ?? null,
          customTopDownRotationDeg: lukRenderSess
            ? 0
            : worldRenderArgs.playerVehicle?.customTopDownRotationDeg ?? 0,
          mordExamCheckpoint,
        });

        if (lukRenderSess || vehicleCamRef.current.viewMode === 'cockpit') {
          const mirrorTraffic = trafficCarsRef.current
            .filter((tc) => Math.hypot(tc.x - camPose.x, tc.y - camPose.y) <= 560)
            .map((tc) => ({
              x: tc.x,
              y: tc.y,
              angle:
                typeof tc.customAngle === 'number'
                  ? tc.customAngle
                  : tc.axis === 'ns'
                    ? tc.lane === 0
                      ? -Math.PI / 2
                      : Math.PI / 2
                    : tc.lane === 0
                      ? Math.PI
                      : 0,
              paintHex: tc.paintHex,
              isPolice: tc.vehicleKind === 'police',
            }));
          const pat = worldRenderArgs.policePatrol;
          if (pat && Math.hypot(pat.x - camPose.x, pat.y - camPose.y) <= 560) {
            mirrorTraffic.push({
              x: pat.x,
              y: pat.y,
              angle: pat.angle ?? 0,
              paintHex: '#1d4ed8',
              isPolice: true,
            });
          }
          const policePatrolBehind = Boolean(
            pat &&
              Math.hypot(pat.x - camPose.x, pat.y - camPose.y) <= 260 &&
              (pat.x - camPose.x) * Math.cos(camPose.angle) +
                (pat.y - camPose.y) * Math.sin(camPose.angle) <
                0
          );
          renderCockpitMirrors(
            {
              left: leftMirrorCanvasRef.current,
              center: centerMirrorCanvasRef.current,
              right: rightMirrorCanvasRef.current,
            },
            {
              x: camPose.x,
              y: camPose.y,
              angle: camPose.angle,
              speedKmh: camPose.speedKmh,
              isNight: lighting.phase !== 'day',
              lightingPhase: lighting.phase,
              rainIntensity: renderWeatherNow.rainIntensity,
              snowIntensity: renderWeatherNow.snowIntensity,
              isMoto: camPose.isMoto,
              isTruckOrBus: camPose.playerCarIsTruck || camPose.playerCarIsBus,
              playerPaintHex: camPose.playerCarPaintHex || '#1d4ed8',
              isMordExam: Boolean(lukRenderSess),
              trafficCars: mirrorTraffic,
              policeBehind: policePatrolBehind,
              nowSec,
            }
          );
        }
      } else {
        renderLiveWorldCanvas(worldRenderArgs);
      }
      runAmphetaminePostLayer();
    };

    const computeLiveSceneTimeScales = (
      rawSpeed: number,
      isMordExam: boolean,
      isTimeSpeedLocked: boolean
    ) => {
      if (isTimeSpeedLocked) {
        return {
          rawClockSpeed: 1,
          worldScale: 1,
          manualScale: 1,
        };
      }
      const safeSpeed = clampTimeSpeed(rawSpeed);
      if (isMordExam) {
        return {
          rawClockSpeed: safeSpeed,
          worldScale: 1,
          manualScale: 1,
        };
      }
      const worldScale =
        safeSpeed <= 15
          ? safeSpeed
          : 15 + Math.pow(safeSpeed - 15, 0.58) * 1.45;
      const manualScale = Math.min(2.5, worldScale);
      return {
        rawClockSpeed: safeSpeed,
        worldScale,
        manualScale,
      };
    };

    const loop = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const sNowLoop = saveRef.current;
      const isMordExamLoop = Boolean(mordLukSessionRef.current);
      const isDrivingOrPrisonLoop =
        isPlayerInPrison(sNowLoop) ||
        Boolean(sNowLoop.activeDrive?.isDriving) ||
        charRef.current.mode === 'manual_drive' ||
        charRef.current.mode === 'auto_drive';
      const { rawClockSpeed, worldScale, manualScale } = computeLiveSceneTimeScales(
        sNowLoop.timeSpeed,
        isMordExamLoop,
        isDrivingOrPrisonLoop
      );

      const isSlowMoDecision = policeInterceptRef.current?.phase === 'slow_mo_decision';
      const slowMoFactor = isSlowMoDecision ? 0.22 : 1;

      // Smoothly interpolate clock minutes at 60fps so day/dusk/night lighting & weather glide seamlessly
      const clk = smoothClockRef.current;
      if (clk.date !== sNowLoop.currentDate) {
        clk.date = sNowLoop.currentDate;
        clk.baseMin = sNowLoop.currentTimeMinutes;
        clk.smoothMin = sNowLoop.currentTimeMinutes;
        clk.tickStepMin = 1;
      } else {
        if (sNowLoop.currentTimeMinutes !== clk.baseMin) {
          const baseDelta = sNowLoop.currentTimeMinutes - clk.baseMin;
          clk.baseMin = sNowLoop.currentTimeMinutes;
          if (baseDelta < 0 || baseDelta > 25 || Math.abs(sNowLoop.currentTimeMinutes - clk.smoothMin) > 25) {
            clk.smoothMin = sNowLoop.currentTimeMinutes;
            clk.tickStepMin = 1;
          } else {
            clk.tickStepMin = Math.max(1, baseDelta);
          }
        }
        if (!anyModalOpenRef.current) {
          clk.smoothMin += rawClockSpeed * rawDt * slowMoFactor;
        }
        if (clk.smoothMin < clk.baseMin) {
          clk.smoothMin += (clk.baseMin - clk.smoothMin) * Math.min(1, rawDt * 12);
        }
        const maxAheadMin = clk.baseMin + Math.max(1, clk.tickStepMin) * 0.98;
        if (clk.smoothMin > maxAheadMin) {
          clk.smoothMin = maxAheadMin;
        }
      }

      const MAX_SUBSTEP_DT = 0.035;
      const totalWorldDt = rawDt * worldScale * slowMoFactor;
      const totalManualDt = rawDt * manualScale * slowMoFactor;
      const subSteps = Math.max(1, Math.min(24, Math.ceil(totalWorldDt / MAX_SUBSTEP_DT)));
      const stepWorldDt = totalWorldDt / subSteps;
      const stepManualDt = totalManualDt / subSteps;
      const stepElapsedMs = (stepWorldDt * 1000);

      for (let stepIdx = 0; stepIdx < subSteps; stepIdx++) {
        simElapsedMsRef.current += stepElapsedMs;
        const stepSimSec = simElapsedMsRef.current / 1000;
        const isLastStep = stepIdx === subSteps - 1;
        updateSimulation(stepWorldDt, stepManualDt, now, stepSimSec, isLastStep ? rawDt : 0);
      }

      renderScene(now, simElapsedMsRef.current / 1000, rawDt, clk.smoothMin);
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      stopLiveAmbientAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Break-in handlers (3 new realistic decisions: Abandon, Chop-Shop Escape Drive, Strip Car Parts)
  const handleAbandonBreakInCar = (
    car: LiveParkedCar,
    meta: { witnessTimerExpired: boolean; witnessActive: boolean; elapsedSec: number }
  ) => {
    const wasDaylight = !getDayNightLighting(saveRef.current.currentTimeMinutes).isNight;
    const res = resolveLiveBreakInAbandon(saveRef.current, car, {
      ...meta,
      wasDaylight,
    });
    onUpdateSave(res.nextState);
    setActiveBreakInCar(null);
    setNearbyCar(null);
    showToast('ok', res.message);
  };

  const handleStartChopShopDrive = (
    car: LiveParkedCar,
    meta: { witnessReportedPlate: boolean; elapsedSec: number }
  ) => {
    const res = startChopShopEscapeDrive(saveRef.current, car, meta);
    onUpdateSave(res.nextState);
    parkedCarsRef.current = parkedCarsRef.current.filter((c) => c.id !== car.id);
    setActiveBreakInCar(null);
    setNearbyCar(null);
    playLiveSfx('engine');
    showToast(meta.witnessReportedPlate ? 'err' : 'ok', res.message);
  };

  const handleSchoolFriendCarDelivery = (
    car: LiveParkedCar,
    meta: { witnessTimerExpired: boolean; elapsedSec: number }
  ) => {
    const wasDaylight = !getDayNightLighting(saveRef.current.currentTimeMinutes).isNight;
    const isFatigued = (saveRef.current.restLevel ?? 92) < 40;
    const res = resolveLiveSchoolFriendCarDelivery(saveRef.current, car, {
      witnessTimerExpired: meta.witnessTimerExpired,
      wasDaylight,
      fatiguePenalized: isFatigued,
    });
    onUpdateSave(res.nextState);
    parkedCarsRef.current = parkedCarsRef.current.filter((c) => c.id !== car.id);
    setActiveBreakInCar(null);
    setNearbyCar(null);
    playLiveSfx('cash');
    showToast('ok', res.message);
  };

  const handleStripCarParts = (
    car: LiveParkedCar,
    meta: {
      partsNames: string[];
      partsCount: number;
      payoutMode: 'cash' | 'inventory';
      witnessTimerExpired: boolean;
    }
  ) => {
    const wasDaylight = !getDayNightLighting(saveRef.current.currentTimeMinutes).isNight;
    const isFatigued = (saveRef.current.restLevel ?? 92) < 40;
    const res = resolveLiveBreakInStripParts(saveRef.current, car, {
      ...meta,
      wasDaylight,
      fatiguePenalized: isFatigued,
    });
    onUpdateSave(res.nextState);
    parkedCarsRef.current = parkedCarsRef.current.map((c) =>
      c.id === car.id ? { ...c, looted: true } : c
    );
    setActiveBreakInCar(null);
    setNearbyCar(null);
    showToast('ok', res.message);
  };

  const handleFailedAlarm = (car: LiveParkedCar, wasDaylight: boolean) => {
    const isFatigued = (saveRef.current.restLevel ?? 92) < 40;
    const res = resolveLiveBreakInFailure(saveRef.current, car, wasDaylight, isFatigued);
    onUpdateSave(res.nextState);
    playCarAlarmSirenAudio(5);
    const alarmUntil = performance.now() + 14000;
    parkedCarsRef.current = parkedCarsRef.current.map((c) =>
      c.id === car.id ? { ...c, alarmUntilMs: alarmUntil } : c
    );
    setNearbyCar(null);
    showToast('err', res.message);
  };

  const setPadDir = (dir: DirKey, active: boolean) => {
    keysRef.current[dir] = active;
    if (active && (charRef.current.mode === 'manual_drive' || charRef.current.mode === 'auto_drive')) {
      carEngineAudio.unlockFromGesture();
    }
  };

  const currentLighting = getDayNightLighting(save.currentTimeMinutes);
  const legalState = getLegalState(save);
  const inPrison = isPlayerInPrison(save);
  const pretrialDetention = legalState.pretrialDetention;
  const prisonSentence = legalState.prisonSentence;
  const activeProperty = getPropertyById(getRealEstateState(save).propertyId);
  const activeHomeLayoutUi = getActiveHomeWorldLayout(save);
  const currentResidenceLabel = enteredHomeLayoutState
    ? enteredHomeLayoutState.shortName
    : activeHomeLayoutUi.isParentsHome
      ? '🏡 Dom Rodziców'
      : activeProperty.shortName;
  const intoxLevel = typeof save.intoxicationLevel === 'number' ? save.intoxicationLevel : 0;
  const intoxBadge = getIntoxicationBadge(intoxLevel);
  const stressBadge = getStressBadge(save.stress);
  const subState = getSubstancesState(save);
  const substanceVisuals = computeSubstanceVisuals(subState, save.currentDate);
  const activeSubstanceBadge = getActiveSubstanceHudBadge(subState);
  const happinessBadge = getHappinessBadge(getHappinessValue(save), subState);
  const cyganAvailability = getCyganAlleyAvailability(
    save.currentDate,
    save.currentTimeMinutes,
    Boolean(save.equippedGear?.balaclavaId)
  );
  const backpackCount = getBackpackCount(save);
  const isDrivingMode = charModeHud === 'manual_drive' || charModeHud === 'auto_drive';
  const isTimeSpeedLockedHud =
    inPrison ||
    Boolean(save.legal?.activeHeavyArrestProcedure);

  useEffect(() => {
    onDrivingModeChange?.(isDrivingMode);
    return () => {
      onDrivingModeChange?.(false);
    };
  }, [isDrivingMode, onDrivingModeChange]);

  const wasDrivingModeRef = useRef<boolean>(initialDrivingActive);
  useEffect(() => {
    if (isDrivingMode && !wasDrivingModeRef.current) {
      setSceneryCameraMode('cockpit_3d');
      sceneryCameraModeRef.current = 'cockpit_3d';
    } else if (!isDrivingMode && wasDrivingModeRef.current) {
      setCameraPanelOpen(false);
    }
    wasDrivingModeRef.current = isDrivingMode;
  }, [isDrivingMode]);

  useEffect(() => {
    const isDriving = isDrivingMode || Boolean(save.activeDrive?.isDriving);
    if (isDriving && clampTimeSpeed(save.timeSpeed) > 5) {
      if (onSetTimeSpeed) {
        onSetTimeSpeed(5);
      } else {
        onUpdateSave({
          ...save,
          timeSpeed: 5,
        });
      }
    } else if (isTimeSpeedLockedHud && clampTimeSpeed(save.timeSpeed) !== 1) {
      if (onSetTimeSpeed) {
        onSetTimeSpeed(1);
      } else {
        onUpdateSave({
          ...save,
          timeSpeed: 1,
        });
      }
    }
  }, [isTimeSpeedLockedHud, isDrivingMode, save.activeDrive?.isDriving, save.timeSpeed, onSetTimeSpeed]);

  // Live Electronic Monitoring (Bransoletka SDE) curfew compliance check
  const activeSde = save.legal?.electronicMonitoringSde?.active
    ? save.legal.electronicMonitoringSde
    : null;
  const activePrisonPass =
    save.prison?.activePass?.status === 'active' ? save.prison.activePass : null;
  const isInsideOwnHomeNow =
    characterLocation === 'inside' || save.playerLocation?.zone === 'dom';

  useEffect(() => {
    if (!activeSde || inPrison || save.legal?.activeHeavyArrestProcedure) return;
    const locLabel = isInsideOwnHomeNow
      ? 'Dom / Mieszkanie'
      : activeInteriorBuilding?.name ||
        (isDrivingMode ? 'W samochodzie na mieście' : 'Poza miejscem zamieszkania (Miasto)');
    const res = evaluateSdeCurfewCompliance(saveRef.current, isInsideOwnHomeNow, locLabel);
    if (res.violationTriggered) {
      onUpdateSaveRef.current(res.nextState);
      playLiveSfx('alarm');
      if (res.alertMessage) {
        showToast('err', res.alertMessage);
      }
    }
  }, [
    activeSde?.active,
    inPrison,
    isInsideOwnHomeNow,
    isDrivingMode,
    activeInteriorBuilding?.name,
    save.currentDate,
    Math.floor(save.currentTimeMinutes / 10),
    save.legal?.activeHeavyArrestProcedure,
  ]);

  const isInUberMode = charModeHud === 'in_uber' || charModeHud === 'waiting_uber';
  const resolveLiveHidingPlace = (): SubstanceUseHidingPlace => {
    if (
      isDrivingMode ||
      charModeHud === 'car_passenger' ||
      activeDriveRef.current !== null ||
      charRef.current.mode === 'manual_drive' ||
      charRef.current.mode === 'auto_drive' ||
      nearOwnCar ||
      save.playerLocation?.zone === 'auto' ||
      Boolean(save.activeDrive?.isDriving)
    ) {
      return 'parked_car';
    }
    if (
      (activeInteriorBuilding && activeInteriorBuilding.hasWc) ||
      nearBuildingWc ||
      nearHomeWc ||
      Boolean(openWcToiletModal)
    ) {
      return 'wc_toilet';
    }
    if (characterLocation === 'inside' || save.playerLocation?.zone === 'dom') return 'apartment';
    if (isPointInAnyHidingAlley(charRef.current.x, charRef.current.y) || nearCyganAlley) {
      return 'zabka_alley';
    }
    if (isPointFarFromRoad(charRef.current.x, charRef.current.y)) {
      return 'far_from_road';
    }
    return 'open_street';
  };
  const ageYears = getExactAge(save.birthDate, save.currentDate).years;
  const activeDrivingBan = getActiveDrivingBan(save);
  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = save.cashBalance ?? 0;
  const restLevel = Math.round(typeof save.restLevel === 'number' ? save.restLevel : 92);
  const anxietyLevel = Math.round(typeof save.anxietyLevel === 'number' ? save.anxietyLevel : 0);
  const nightSleepAllowed = isNightCarSleepWindow(save.currentTimeMinutes);

  const activeSession = save.activeDrive?.isDriving ? save.activeDrive : null;
  const activeSessionCar = activeSession
    ? activeSession.stolenEscapeCar ??
      usableOwnedCars.find((c) => c.id === activeSession.carId) ??
      activeOwnedCar
    : null;
  // Separate highway view is reserved strictly for out-of-town chop-shop escapes; regular city driving runs in Live 2D scenery!
  const isHighwayDriving = Boolean(
    activeSession && activeSession.isChopShopEscape && activeSessionCar && !inPrison
  );

  const PhaseIcon =
    currentLighting.phase === 'night'
      ? Moon
      : currentLighting.phase === 'day'
        ? Sun
        : Sunset;

  // Estimate Uber fare for currently selected navigation target
  const targetDistancePx = useMemo(() => {
    if (!selectedTarget) return 450;
    return Math.hypot(
      selectedTarget.walkPoint.x - charRef.current.x,
      selectedTarget.walkPoint.y - charRef.current.y
    );
  }, [selectedTarget]);
  const estimatedUberFare = calculateUberFare(targetDistancePx);

  // Floating Picture-in-Picture (PiP) mode
  if (mode === 'pip') {
    const pipStyle: React.CSSProperties | undefined = pipPos
      ? { left: `${pipPos.x}px`, top: `${pipPos.y}px` }
      : undefined;
    const pipPosClasses = pipPos ? 'fixed z-40' : 'fixed bottom-4 left-3 z-40';

    if (pipMinimized) {
      return (
        <div
          key="pip-pill"
          style={pipStyle}
          onPointerDown={handlePipPointerDown}
          onPointerMove={handlePipPointerMove}
          onPointerUp={(e) => handlePipPointerUp(e, () => setPipMinimized(false))}
          onPointerCancel={(e) => handlePipPointerUp(e, () => {})}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setPipMinimized(false);
            }
          }}
          title="Rozwiń podgląd na żywo"
          className={`${pipPosClasses} pip-enter touch-none select-none inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur-md transition-transform duration-150 ${
            pipDragging ? 'cursor-grabbing scale-[1.03]' : 'cursor-pointer hover:bg-slate-800/95'
          } ${
            policeAlertActive
              ? 'border-orange-500 bg-orange-950/95 ring-2 ring-red-500/60 shadow-[0_0_20px_rgba(249,115,22,0.5)]'
              : 'border-slate-700/80 bg-slate-900/90'
          }`}
        >
          <Eye className={`w-3.5 h-3.5 shrink-0 ${policeAlertActive ? 'text-orange-400 animate-pulse' : 'text-emerald-400'}`} />
          <span className="whitespace-nowrap">
            {policeAlertActive
              ? 'PATROL! Podgląd'
              : isHighwayDriving && activeSession
                ? `Jazda ${Math.round(activeSession.progressPct)}%`
                : 'Podgląd na żywo'}
          </span>
          <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse shrink-0" />
        </div>
      );
    }

    const shortLocation = inPrison
      ? pretrialDetention
        ? 'Areszt'
        : 'Więzienie'
      : isHighwayDriving && activeSession
        ? `Trasa ${Math.round(activeSession.progressPct)}%`
        : isInUberMode
          ? 'W Uberze'
          : isDrivingMode
            ? 'W aucie'
            : characterLocation === 'inside'
              ? 'W domu'
              : 'Na zewnątrz';

    return (
      <div
        key="pip-window"
        ref={containerRef}
        style={pipStyle}
        onPointerDown={handlePipPointerDown}
        onPointerMove={handlePipPointerMove}
        onPointerUp={(e) =>
          handlePipPointerUp(e, () => {
            if (onExpandToLive) onExpandToLive();
          })
        }
        onPointerCancel={(e) => handlePipPointerUp(e, () => {})}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (onExpandToLive) onExpandToLive();
          }
        }}
        aria-label="Podgląd na żywo — kliknij, aby otworzyć pełny ekran"
        title="Kliknij, aby przejść do pełnego widoku Na żywo · Przeciągnij, aby przesunąć"
        className={`${pipPosClasses} pip-enter group touch-none select-none w-[150px] h-[110px] sm:w-[190px] sm:h-[135px] rounded-2xl overflow-hidden bg-slate-950 shadow-xl transition-[transform,box-shadow] duration-200 ${
          pipDragging
            ? 'cursor-grabbing scale-[1.03] shadow-2xl'
            : 'cursor-pointer hover:scale-[1.015]'
        } ${
          policeAlertActive
            ? 'border-2 border-orange-500 shadow-[0_0_24px_rgba(239,68,68,0.55)]'
            : 'border border-slate-700/80'
        }`}
      >
        <canvas ref={canvasRef} className="block w-full h-full pointer-events-none" />
        <canvas
          ref={amphetamineFxCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 block w-full h-full"
        />

        {policeAlertActive && (
          <div className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-red-500/90 shadow-[inset_0_0_18px_rgba(249,115,22,0.65)] animate-pulse" />
        )}

        <div className="pointer-events-none absolute top-1.5 left-1.5 right-8 flex items-center">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-950/75 backdrop-blur-xs border border-white/10 px-1.5 py-0.5 max-w-full">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse shrink-0" />
            <span className="text-[9px] font-bold tracking-wide text-white whitespace-nowrap shrink-0">
              NA ŻYWO
            </span>
            <span className="text-[9px] text-slate-400 shrink-0" aria-hidden="true">
              ·
            </span>
            <span className="text-[9px] font-medium text-slate-200 truncate">{shortLocation}</span>
          </div>
        </div>

        <button
          type="button"
          data-pip-control="true"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            setPipMinimized(true);
          }}
          aria-label="Zminimalizuj podgląd na żywo"
          title="Zminimalizuj okno"
          className="absolute top-1.5 right-1.5 z-10 flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-lg border border-white/15 bg-slate-950/75 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
        >
          <Minus className="w-3 h-3" />
        </button>

        {policeAlertActive ? (
          <div className="pointer-events-none absolute inset-x-1.5 bottom-1.5 flex items-center justify-center gap-1 rounded-lg bg-orange-600/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white shadow">
            <Siren className="w-3 h-3 shrink-0 animate-pulse" />
            <span className="truncate">PATROL POLICJI!</span>
          </div>
        ) : !isHighwayDriving ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
            <p className="text-[9px] font-medium text-slate-200 text-center truncate">
              Kliknij, aby powiększyć
            </p>
          </div>
        ) : null}
      </div>
    );
  }

  // (Highway driving unified into LiveSceneView)

  const homeOrdersSummary = getOnlineOrderStatusSummary(save);
  const isCompactCockpitDriving =
    !inPrison && (Boolean(mordLukHud) || (isDrivingMode && sceneryCameraMode === 'cockpit_3d'));

  const getMinimapSnapshot = () => {
    const lukSess = mordLukSessionRef.current;
    if (lukSess) {
      const remainingWps =
        lukSess.stage === 'city_route'
          ? lukSess.routeWaypoints.slice(lukSess.routeIndex).map((wp) => ({
              x: wp.x,
              y: wp.y,
            }))
          : [];
      const activeWp =
        lukSess.stage === 'city_route'
          ? lukSess.routeWaypoints[lukSess.routeIndex] ??
            lukSess.routeWaypoints[lukSess.routeWaypoints.length - 1]
          : null;
      return {
        x: lukSess.x,
        y: lukSess.y,
        angle: lukSess.angle,
        inVehicle: true,
        speedKmh: Math.round(Math.abs(lukSess.speed) * DRIVE_PX_TO_KMH),
        routeWaypoints: remainingWps,
        destination: activeWp ? { x: activeWp.x, y: activeWp.y, label: activeWp.label } : null,
        inpostParcels: [],
      };
    }
    const drv = activeDriveRef.current;
    const ch = charRef.current;
    const inVehicleNow = Boolean(drv);
    const inpostJob = getInteractiveJobsState(saveRef.current).inpost;
    const inpostParcels =
      inpostJob.employed && inpostJob.activeParcels.length > 0
        ? inpostJob.activeParcels
            .filter((p) => !p.delivered)
            .map((p) => ({
              id: p.id,
              x: p.x,
              y: p.y,
              label: p.locationLabel,
            }))
        : [];
    return {
      x: drv ? drv.x : ch.x,
      y: drv ? drv.y : ch.y,
      angle: drv ? drv.angle : ch.angle,
      inVehicle: inVehicleNow,
      speedKmh: drv ? drv.speedKmh : 0,
      routeWaypoints: drv ? drv.waypoints : walkGpsWaypointsRef.current,
      destination: activeDestMarkerRef.current,
      inpostParcels,
    };
  };

  const audioMixerPopoverNode =
    audioMixerOpen ? (
      <div className="fixed sm:absolute right-2 sm:right-0 top-12 sm:top-8 z-50 w-[min(310px,calc(100vw-16px))] rounded-xl border border-[#334659] bg-[#141e29]/97 p-3 text-slate-100 shadow-2xl backdrop-blur-md">
        <AudioMixerPanel
          variant="hud"
          title="Głośność i dźwięk"
          onClose={() => setAudioMixerOpen(false)}
          onAfterInteract={() => carEngineAudio.unlockFromGesture()}
        />
      </div>
    ) : null;

  const weatherPopoverNode =
    weatherMenuOpen && !inPrison ? (
      <div className="absolute left-0 top-8 z-50 w-[274px] rounded-xl border border-[#334659] bg-[#16212c]/98 p-2.5 text-slate-100 shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 pb-1.5 mb-2 border-b border-[#273646]">
          <div className="min-w-0">
            <div className="text-[11px] font-extrabold text-white flex items-center gap-1">
              <span>{currentWeather.seasonEmoji}</span>
              <span>{currentWeather.seasonLabel}</span>
              <span className="text-slate-500">·</span>
              <span>
                {currentWeather.conditionEmoji} {currentWeather.conditionLabel}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {currentWeather.temperatureC}°C · Widoczność: {currentWeather.visibilityLabel} · Przyczepność:{' '}
              {Math.round(currentWeather.roadGripMult * 100)}%
            </div>
          </div>
          <button
            type="button"
            onClick={() => setWeatherMenuOpen(false)}
            className="rounded-md p-1 text-slate-400 hover:bg-[#233242] hover:text-white cursor-pointer"
            aria-label="Zamknij panel pogody"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="mb-2">
          <div className="text-[9px] uppercase tracking-wider font-bold text-slate-400 mb-1">
            Pora roku
          </div>
          <div className="grid grid-cols-5 gap-1">
            <button
              type="button"
              onClick={() => setSeasonOverride('auto')}
              className={`rounded-md px-1.5 py-1 text-[10px] font-bold cursor-pointer border transition ${
                seasonOverride === 'auto'
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                  : 'border-[#2b3b4c] bg-[#1d2936] text-slate-300 hover:border-slate-500'
              }`}
            >
              Auto
            </button>
            {(['spring', 'summer', 'autumn', 'winter'] as SeasonId[]).map((sid) => {
              const sp = SEASON_PALETTES[sid];
              return (
                <button
                  key={sid}
                  type="button"
                  onClick={() => setSeasonOverride(sid)}
                  className={`rounded-md px-1 py-1 text-[10px] font-bold cursor-pointer border transition truncate ${
                    seasonOverride === sid
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                      : 'border-[#2b3b4c] bg-[#1d2936] text-slate-300 hover:border-slate-500'
                  }`}
                  title={sp.label}
                >
                  {sp.emoji} {sp.label.slice(0, 3)}.
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-[9px] uppercase tracking-wider font-bold text-slate-400 mb-1">
            Pogoda i widoczność
          </div>
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => setWeatherOverride('auto')}
              className={`rounded-md px-2 py-1 text-[10px] font-bold text-left cursor-pointer border transition ${
                weatherOverride === 'auto'
                  ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                  : 'border-[#2b3b4c] bg-[#1d2936] text-slate-300 hover:border-slate-500'
              }`}
            >
              🗓️ Auto (kalendarz)
            </button>
            {(
              ['clear', 'cloudy', 'rain', 'heavy_rain', 'fog', 'dense_fog', 'snow'] as WeatherConditionId[]
            ).map((wid) => {
              const wm = WEATHER_CONDITION_META[wid];
              return (
                <button
                  key={wid}
                  type="button"
                  onClick={() => setWeatherOverride(wid)}
                  className={`rounded-md px-2 py-1 text-[10px] font-bold text-left cursor-pointer border transition truncate ${
                    weatherOverride === wid
                      ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                      : 'border-[#2b3b4c] bg-[#1d2936] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {wm.emoji} {wm.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    ) : null;

  return (
    <div
      key="fullscreen-scene"
      className="live-scene-container relative flex flex-col w-full h-[100dvh] overflow-hidden bg-[#101821] select-none"
    >
      {/* ZONE 2 BASE: Full-Bleed Map Canvas Stage + On-Object Action Chips (rendered behind translucent top bars) */}
      <div ref={containerRef} className="absolute inset-0 overflow-hidden bg-[#101821]">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className={`block w-full h-full cursor-crosshair ${
            intoxLevel >= 55
              ? 'intox-wave-strong'
              : intoxLevel >= 30
                ? 'intox-wave-mild'
                : ''
          }`}
        />
        <canvas
          ref={amphetamineFxCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 block w-full h-full"
        />

        {/* ON-OBJECT INTERACTIVE ACTION CHIPS (anchored directly onto cars, shops, doors & NPCs) */}
        {sceneAnchors && !anyModalOpenRef.current && !mordLukHud && (() => {
          const topSafePx =
            (topHudWrapperRef.current?.offsetHeight ?? (isCompactCockpitDriving ? 56 : 168)) + 16;
          const bottomSafePx = isDrivingMode ? 180 : 78;
          const chipStyle = (pt: { x: number; y: number }, maxHalfW = 114): React.CSSProperties => ({
            left: Math.max(maxHalfW + 8, Math.min(sceneAnchors.cw - maxHalfW - 8, pt.x)),
            top: Math.max(topSafePx, Math.min(sceneAnchors.ch - bottomSafePx, pt.y)),
          });

          const chipBaseCls =
            'pointer-events-auto inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-bold shadow-[0_6px_18px_rgba(0,0,0,0.6)] backdrop-blur-md transition-transform active:scale-95 cursor-pointer whitespace-nowrap leading-none';
          const chipMiniCls =
            'pointer-events-auto inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-bold shadow-[0_4px_12px_rgba(0,0,0,0.55)] backdrop-blur-md transition-transform active:scale-95 cursor-pointer whitespace-nowrap leading-none';

          const serviceChipMeta: Record<NonNullable<typeof nearbyService>, { label: string; tone: string }> = {
            real_estate: { label: '🏠 Otwórz · Domy.pl', tone: 'border-emerald-400/80 bg-slate-950/88 hover:bg-emerald-950 text-emerald-100' },
            amber_mall: { label: '🛍️ Wejdź · Amber Mall', tone: 'border-sky-400/80 bg-slate-950/88 hover:bg-sky-950 text-sky-100' },
            clothing_shop: { label: '👕 Wejdź · Odzieżowy', tone: 'border-amber-400/80 bg-slate-950/88 hover:bg-amber-950 text-amber-100' },
            zabka: { label: '🛒 Wejdź · Żabka', tone: 'border-emerald-400/85 bg-emerald-950/90 hover:bg-emerald-900 text-emerald-100' },
            gas_station: { label: '⛽ Otwórz · ORLEN', tone: 'border-rose-400/80 bg-slate-950/88 hover:bg-rose-950 text-rose-100' },
            highway_mop: { label: '⛽ Otwórz · MOP A2', tone: 'border-rose-400/80 bg-slate-950/88 hover:bg-rose-950 text-rose-100' },
            bike_shop: { label: '🚲 Wejdź · Rowery', tone: 'border-sky-400/80 bg-slate-950/88 hover:bg-sky-950 text-sky-100' },
            militaria: { label: '🪖 Wejdź · Militaria', tone: 'border-lime-400/80 bg-slate-950/88 hover:bg-lime-950 text-lime-100' },
            gsm_shop: { label: '📱 Otwórz · Serwis GSM', tone: 'border-sky-400/80 bg-slate-950/88 hover:bg-sky-950 text-sky-100' },
            watch_shop: { label: '⌚ Wejdź · Chrono Lux', tone: 'border-yellow-400/80 bg-slate-950/88 hover:bg-yellow-950 text-yellow-100' },
            luxury_clothing_shop: { label: '👑 Wejdź · Butik VIP', tone: 'border-amber-400/85 bg-[#1a0b12]/90 hover:bg-[#2a121d] text-amber-100' },
            nightclub: { label: '💃 Wejdź · Klub', tone: 'border-pink-400/80 bg-[#190826]/90 hover:bg-[#2a0e3f] text-pink-100' },
            luxury_hotel: { label: '🏨 Recepcja · Hotel VIP', tone: 'border-yellow-400/85 bg-[#1c1406]/90 hover:bg-[#2d200a] text-yellow-100' },
            hospital: { label: '🏥 Wejdź · Szpital', tone: 'border-rose-400/85 bg-rose-950/90 hover:bg-rose-900 text-rose-100' },
            police_station: { label: '🚔 Wejdź · Policja', tone: 'border-sky-400/85 bg-slate-950/90 hover:bg-sky-950 text-sky-100' },
            pharmacy: { label: '💊 Otwórz · Apteka', tone: 'border-emerald-400/85 bg-slate-950/90 hover:bg-emerald-950 text-emerald-100' },
            clinic: { label: '🩺 Wejdź · Przychodnia', tone: 'border-teal-400/85 bg-slate-950/90 hover:bg-teal-950 text-teal-100' },
            mops: { label: '🏛️ Otwórz · MOPS', tone: 'border-amber-400/85 bg-slate-950/90 hover:bg-amber-950 text-amber-100' },
            shelter: { label: '🛏️ Otwórz · Schronisko', tone: 'border-orange-400/85 bg-slate-950/90 hover:bg-orange-950 text-orange-100' },
            restaurant_bistro: { label: '🍲 Wejdź · Bistro', tone: 'border-amber-400/85 bg-slate-950/90 hover:bg-amber-950 text-amber-100' },
            restaurant_pizzeria: { label: '🍕 Wejdź · Pizzeria', tone: 'border-amber-400/85 bg-slate-950/90 hover:bg-amber-950 text-amber-100' },
            restaurant_vip: { label: '🍽️ Wejdź · La Perla', tone: 'border-amber-400/85 bg-slate-950/90 hover:bg-amber-950 text-amber-100' },
            village_inn: { label: '🍖 Wejdź · Karczma', tone: 'border-amber-400/85 bg-slate-950/90 hover:bg-amber-950 text-amber-100' },
            mega_gym: { label: '🏋️ Wejdź · Titan Gym', tone: 'border-cyan-400/85 bg-slate-950/90 hover:bg-cyan-950 text-cyan-100' },
            school_campus: { label: save.schoolEnrollmentPending ? '🎓 Rekrutacja · Szkoła' : '🏫 Wejdź · Szkoła', tone: 'border-amber-400/85 bg-slate-950/90 hover:bg-amber-950 text-amber-100' },
            auto_centrum_a2: { label: '🔧 Otwórz · Auto A2', tone: 'border-amber-400/85 bg-slate-950/90 hover:bg-amber-950 text-amber-100' },
            moto_center: { label: '🏍️ Wejdź · Moto Center', tone: 'border-orange-400/85 bg-slate-950/90 hover:bg-orange-950 text-orange-100' },
            inpost_depot: { label: '📦 Otwórz · InPost', tone: 'border-yellow-400/85 bg-slate-950/90 hover:bg-yellow-950 text-yellow-100' },
            atm_bank: { label: '🏢 Otwórz · mBank', tone: 'border-emerald-400/85 bg-slate-950/90 hover:bg-emerald-950 text-emerald-100' },
            nbp_bank: { label: '🏛️ Wejdź · NBP', tone: 'border-amber-400/85 bg-blue-950/90 hover:bg-blue-900 text-amber-100' },
          };

          const openNearbyServiceModal = () => {
            if (!nearbyService) return;
            switch (nearbyService) {
              case 'real_estate':
                setOpenRealEstateInitialSection('properties');
                setOpenRealEstateModal(true);
                break;
              case 'amber_mall':
                setOpenAmberMallModal(true);
                break;
              case 'clothing_shop':
                setOpenClothingShopModal(true);
                break;
              case 'zabka':
                setOpenZabkaModal(true);
                break;
              case 'gas_station':
              case 'highway_mop':
                setOpenGasModal(true);
                break;
              case 'bike_shop':
                setOpenBikeShopModal(true);
                break;
              case 'militaria':
                setOpenMilitariaModal(true);
                break;
              case 'gsm_shop':
                setOpenGsmShopModal(true);
                break;
              case 'watch_shop':
                setOpenWatchShopModal(true);
                break;
              case 'luxury_clothing_shop':
                setOpenLuxuryClothingShopModal(true);
                break;
              case 'nightclub':
                setOpenNightclubModal(true);
                break;
              case 'luxury_hotel':
                setSelectedResBuildingForModal(null);
                setOpenRealEstateInitialSection('hotels');
                setOpenRealEstateModal(true);
                break;
              case 'hospital':
                setOpenHospitalModal(true);
                break;
              case 'police_station':
                setOpenPoliceModalRoom(activePoliceRoomRef.current?.id ?? 'reception');
                setOpenPoliceStationModal(true);
                break;
              case 'pharmacy':
                setOpenPharmacyModal(true);
                break;
              case 'clinic':
                setOpenClinicModalRoom('reception');
                break;
              case 'mops':
                setOpenMopsModal(true);
                break;
              case 'shelter':
                setOpenShelterModal(true);
                break;
              case 'restaurant_bistro':
              case 'restaurant_pizzeria':
              case 'restaurant_vip':
              case 'village_inn':
                setOpenRestaurantModal(nearbyService);
                break;
              case 'mega_gym':
                setOpenMegaGymModal(true);
                break;
              case 'school_campus':
                setOpenSchoolModal(true);
                break;
              case 'auto_centrum_a2':
                setOpenAutoCentrumModal({
                  tab: 'mechanic',
                  facility: 'aso_centrum',
                  carId: activeOwnedCar?.id,
                });
                break;
              case 'moto_center':
                setOpenMotoCenterModal(true);
                break;
              case 'inpost_depot':
                setOpenInPostModal(true);
                break;
              case 'atm_bank':
                setOpenMBankBranchModal(true);
                break;
              case 'nbp_bank':
                setOpenNbpModal(true);
                break;
            }
          };

          return (
            <div className="pointer-events-none absolute inset-0 z-15 overflow-hidden">
              {/* Prison Inmate On-Object Chip */}
              {inPrison && prisonSentence && sceneAnchors.prisonInmate && nearbyInmateId && (() => {
                const spec = getPrisonInmateSpec(nearbyInmateId);
                const rel = getPrisonState(save).inmates[nearbyInmateId]?.relation ?? 0;
                return (
                  <div
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
                    style={chipStyle(sceneAnchors.prisonInmate, 95)}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedInmateId(nearbyInmateId)}
                      className={`${chipBaseCls} border-sky-400/80 bg-slate-950/90 hover:bg-sky-950 text-white`}
                    >
                      <MessageSquare className="w-3 h-3 text-sky-300 shrink-0" />
                      <span>{spec.name} ({rel > 0 ? `+${rel}` : rel})</span>
                    </button>
                  </div>
                );
              })()}

              {/* Prison Cell Bed On-Object Chip */}
              {inPrison && prisonSentence && sceneAnchors.prisonBed && nearPrisonBed && (
                <div
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
                  style={chipStyle(sceneAnchors.prisonBed, 90)}
                >
                  <button
                    type="button"
                    onClick={() => {
                      const res = sleepInPrisonCell(save, 8);
                      onUpdateSave(res.nextState);
                      playLiveSfx('success');
                      showToast('ok', res.message);
                    }}
                    className={`${chipBaseCls} border-indigo-400/80 bg-indigo-950/92 hover:bg-indigo-900 text-indigo-100`}
                  >
                    <span>🛏️ Prześpij noc (8h)</span>
                  </button>
                </div>
              )}

              {/* Own Parked Car On-Object Chip */}
              {!inPrison &&
                sceneAnchors.ownCar &&
                nearOwnCar &&
                activeOwnedCar &&
                !isDrivingMode &&
                charModeHud !== 'car_passenger' && (
                  <div
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
                    style={chipStyle(sceneAnchors.ownCar, 120)}
                  >
                    <button
                      type="button"
                      onClick={handleBoardOwnCarManual}
                      className={`${chipBaseCls} border-sky-400/85 bg-sky-950/92 hover:bg-sky-900 text-white`}
                    >
                      <span>🚗 Wejdź do samochodu</span>
                    </button>
                    <div className="pointer-events-none flex items-center justify-center gap-1 flex-wrap max-w-[230px]">
                      <button
                        type="button"
                        onClick={() => {
                          const resolvedLocs = getResolvedLiveLocations(save);
                          const defaultLoc =
                            resolvedLocs.find((l) => l.id === 'dealer_audi') ?? resolvedLocs[0];
                          setSelectedTarget({
                            id: defaultLoc.id,
                            label: defaultLoc.name,
                            walkPoint: defaultLoc.walkPoint,
                            curbPoint: defaultLoc.curbPoint,
                            carParkSpot: defaultLoc.carParkSpot,
                          });
                          setTransportMode('car');
                          setNavOpen(true);
                        }}
                        className={`${chipMiniCls} border-slate-500/75 bg-slate-950/88 hover:bg-slate-800 text-sky-200`}
                      >
                        <span>📍 GPS</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (activeOwnedCar.keyProfile?.isLocked && !activeOwnedCar.keyProfile?.trunkOpen) {
                            showToast('err', '🔒 Pojazd jest zamknięty! Odblokuj auto lub otwórz bagażnik kluczykiem.');
                            return;
                          }
                          setOpenCarStashModal(true);
                        }}
                        className={`${chipMiniCls} border-emerald-400/75 bg-emerald-950/90 hover:bg-emerald-900 text-emerald-100`}
                      >
                        <span>💵 Schowek</span>
                      </button>
                      {nightSleepAllowed && (
                        <button
                          type="button"
                          onClick={() => {
                            if (activeOwnedCar.keyProfile?.isLocked) {
                              showToast('err', '🔒 Pojazd jest zamknięty! Otwórz drzwi pilotem lub kluczykiem.');
                              return;
                            }
                            setOpenCarSleepModal(true);
                          }}
                          className={`${chipMiniCls} border-indigo-400/75 bg-indigo-950/90 hover:bg-indigo-900 text-indigo-100`}
                        >
                          <span>🌙 Śpij</span>
                        </button>
                      )}
                      {activeOwnedCar.idlingShopTheftOrigin && (
                        <button
                          type="button"
                          onClick={() => handleCancelIdlingCarTheftAndReturnKey(activeOwnedCar.id)}
                          className={`${chipMiniCls} border-emerald-400 bg-emerald-950/92 hover:bg-emerald-900 text-emerald-100`}
                        >
                          <span>🔑 Zwróć kluczyk</span>
                        </button>
                      )}
                      {(getCaptivesInVehicle(save, activeOwnedCar.id).length > 0 ||
                        getEscortedCaptives(save).length > 0) && (
                        <button
                          type="button"
                          onClick={() => setOpenCaptiveModal(true)}
                          className={`${chipMiniCls} border-rose-400/80 bg-rose-950/92 hover:bg-rose-900 text-rose-100`}
                        >
                          <span>
                            🔗 ({getCaptivesInVehicle(save, activeOwnedCar.id).length + getEscortedCaptives(save).length})
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

              {/* Traffic Car On-Object Chips */}
              {!inPrison &&
                sceneAnchors.trafficCar &&
                nearbyTrafficCar &&
                !isDrivingMode &&
                !activeCarjackingScene &&
                !activeForcedRide &&
                (() => {
                  const robberyWeapon = getPlayerRobberyWeapon(save);
                  const isCarStopped = nearbyTrafficCar.speed <= 26;
                  const isAbandoned = Boolean(nearbyTrafficCar.abandonedForPlayer);
                  const isIdlingUnattended =
                    !isAbandoned && nearbyTrafficCar.standingKind === 'idling_unattended';
                  const seatMetrics = getTrafficCarSeatMetrics(nearbyTrafficCar);
                  const seatLayout = getVehicleSeatLayout({
                    seatsCount: seatMetrics.seatsCount,
                    doorsCount: seatMetrics.doorsCount,
                    carClass: nearbyTrafficCar.carClass,
                    vehicleKind: nearbyTrafficCar.vehicleKind,
                  });
                  const rearSeats = seatLayout.filter((s) => s.row === 'rear');
                  const hasRearSeats = rearSeats.length > 0;
                  const defaultRearSeat: VehicleSeatId =
                    rearSeats.find((s) => s.id === 'rear_left')?.id ??
                    rearSeats[0]?.id ??
                    'rear_center';

                  return (
                    <div
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
                      style={chipStyle(sceneAnchors.trafficCar, 128)}
                    >
                      {isAbandoned ? (
                        <button
                          type="button"
                          onClick={() => handleEnterHijackedCar(nearbyTrafficCar)}
                          className={`${chipBaseCls} border-emerald-400/85 bg-emerald-950/92 hover:bg-emerald-900 text-emerald-100`}
                        >
                          <span>🔑 Wsiądź do auta</span>
                        </button>
                      ) : isIdlingUnattended ? (
                        <button
                          type="button"
                          onClick={() => handleStealIdlingShopCar(nearbyTrafficCar)}
                          className={`${chipBaseCls} border-emerald-400/85 bg-emerald-950/92 hover:bg-emerald-900 text-emerald-100`}
                        >
                          <span>🚪 Wsiądź i odjedź</span>
                        </button>
                      ) : !isCarStopped ? (
                        <button
                          type="button"
                          onClick={() => handleStopTrafficCar(nearbyTrafficCar)}
                          className={`${chipBaseCls} border-amber-400/85 bg-amber-950/92 hover:bg-amber-900 text-amber-100`}
                        >
                          <span>✋ Zatrzymaj</span>
                        </button>
                      ) : robberyWeapon ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStartForcedRideInFrontSeat(nearbyTrafficCar)}
                            className={`${chipBaseCls} border-rose-400/85 bg-rose-950/92 hover:bg-rose-900 text-rose-100`}
                          >
                            <span>{robberyWeapon.icon} Wsiądź i groź</span>
                          </button>
                          <div className="pointer-events-none flex items-center justify-center gap-1 flex-wrap max-w-[240px]">
                            <button
                              type="button"
                              onClick={() =>
                                handleBoardTrafficCarAsPassenger(
                                  nearbyTrafficCar,
                                  hasRearSeats ? defaultRearSeat : 'front_right'
                                )
                              }
                              className={`${chipMiniCls} border-sky-400/80 bg-slate-950/90 hover:bg-sky-950 text-sky-100`}
                            >
                              <span>{hasRearSeats ? '🛋️ Tył' : '💺 Wsiądź'}</span>
                            </button>
                            {hasRearSeats && (
                              <button
                                type="button"
                                onClick={() => handleStartForcedRide(nearbyTrafficCar, defaultRearSeat)}
                                className={`${chipMiniCls} border-rose-400/75 bg-rose-950/90 hover:bg-rose-900 text-rose-100`}
                              >
                                <span>{robberyWeapon.icon} Z tyłu</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleStartCarjacking(nearbyTrafficCar, 'press_weapon')}
                              className={`${chipMiniCls} border-amber-400/75 bg-amber-950/90 hover:bg-amber-900 text-amber-100`}
                            >
                              <span>🎯 Napadnij</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReleaseTrafficCar(nearbyTrafficCar)}
                              aria-label="Odpuść"
                              className={`${chipMiniCls} border-slate-600 bg-slate-950/90 hover:bg-slate-800 text-slate-300`}
                            >
                              <span>✕</span>
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="pointer-events-none flex items-center justify-center gap-1 flex-wrap max-w-[240px]">
                          <button
                            type="button"
                            onClick={() =>
                              handleBoardTrafficCarAsPassenger(nearbyTrafficCar, 'front_right')
                            }
                            className={`${chipBaseCls} border-sky-400/85 bg-slate-950/92 hover:bg-sky-950 text-sky-100`}
                          >
                            <span>💺 Wsiądź</span>
                          </button>
                          {hasRearSeats && (
                            <button
                              type="button"
                              onClick={() =>
                                handleBoardTrafficCarAsPassenger(nearbyTrafficCar, defaultRearSeat)
                              }
                              className={`${chipMiniCls} border-sky-400/75 bg-slate-950/90 hover:bg-sky-950 text-sky-100`}
                            >
                              <span>🛋️ Tył</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleStartCarjacking(nearbyTrafficCar)}
                            className={`${chipMiniCls} border-rose-400/80 bg-rose-950/92 hover:bg-rose-900 text-rose-100`}
                          >
                            <span>🥊 Napadnij</span>
                          </button>
                          {!nearbyTrafficCar.isShopStanding && (
                            <button
                              type="button"
                              onClick={() => handleReleaseTrafficCar(nearbyTrafficCar)}
                              aria-label="Odpuść"
                              className={`${chipMiniCls} border-slate-600 bg-slate-950/90 hover:bg-slate-800 text-slate-300`}
                            >
                              <span>✕</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

              {/* Parked Break-In Car On-Object Chip */}
              {!inPrison &&
                !hideTheftPrompts &&
                sceneAnchors.breakInCar &&
                nearbyCar &&
                !isDrivingMode && (
                  <div
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                    style={chipStyle(sceneAnchors.breakInCar, 112)}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveBreakInCar(nearbyCar)}
                      title={`${nearbyCar.carLabel} · ${nearbyCar.difficulty}`}
                      className={`${chipBaseCls} ${
                        nearbyCar.isCasinoVipCar
                          ? 'border-amber-400/90 bg-gradient-to-r from-amber-950/92 to-rose-950/92 hover:from-amber-900 hover:to-rose-900 text-amber-100'
                          : 'border-emerald-400/85 bg-slate-950/90 hover:bg-emerald-950 text-emerald-100'
                      }`}
                    >
                      <span>
                        {nearbyCar.isCasinoVipCar
                          ? '💎 VIP · Włam się'
                          : `🔓 Włam się (${nearbyCar.difficulty})`}
                      </span>
                    </button>
                  </div>
                )}

              {/* Parked Bike On-Object Chip */}
              {!inPrison &&
                !hideTheftPrompts &&
                sceneAnchors.parkedBike &&
                nearbyParkedBike &&
                !isDrivingMode && (
                  <div
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                    style={chipStyle(sceneAnchors.parkedBike, 95)}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setBikeCutProgress(0);
                        setActiveBikeTheftTarget(nearbyParkedBike);
                      }}
                      className={`${chipBaseCls} border-amber-400/85 bg-slate-950/90 hover:bg-amber-950 text-amber-100`}
                    >
                      <span>✂️ Przetnij zapięcie</span>
                    </button>
                  </div>
                )}

              {/* Cyclist On-Object Chip */}
              {!inPrison &&
                !hideTheftPrompts &&
                sceneAnchors.cyclist &&
                nearbyCyclist &&
                !isDrivingMode && (
                  <div
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                    style={chipStyle(sceneAnchors.cyclist, 95)}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveCyclistRobberyTarget(nearbyCyclist)}
                      className={`${chipBaseCls} border-rose-400/85 bg-rose-950/92 hover:bg-rose-900 text-rose-100`}
                    >
                      <span>🚨 Zabierz rower</span>
                    </button>
                  </div>
                )}

              {/* Dealership On-Object Chip */}
              {!inPrison && sceneAnchors.dealership && nearbyDealership && (() => {
                const hasApprovedHere = (save.carLoanApplications || []).some(
                  (a) => a.dealershipId === nearbyDealership.id && a.status === 'approved'
                );
                return (
                  <div
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1"
                    style={chipStyle(sceneAnchors.dealership, 128)}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenDealershipModal(nearbyDealership)}
                      className={`${chipBaseCls} ${
                        hasApprovedHere
                          ? 'border-emerald-400 bg-emerald-950/92 hover:bg-emerald-900 text-emerald-100'
                          : 'border-amber-400/80 bg-slate-950/90 hover:bg-amber-950 text-amber-100'
                      }`}
                    >
                      <span>
                        {hasApprovedHere
                          ? `🚘 Odbierz · ${nearbyDealership.brand}`
                          : `🚘 Otwórz · ${nearbyDealership.brand}`}
                      </span>
                    </button>
                    {!isDrivingMode && (
                      <button
                        type="button"
                        onClick={() =>
                          setOpenWcToiletModal({ locationLabel: `Salon ${nearbyDealership.brand}` })
                        }
                        className={`${chipMiniCls} border-sky-400/80 bg-sky-950/90 hover:bg-sky-900 text-sky-100`}
                      >
                        <span>🚻 WC</span>
                      </button>
                    )}
                  </div>
                );
              })()}

              {/* Shop / Service On-Object Chip */}
              {!inPrison && sceneAnchors.service && nearbyService && (() => {
                const meta = serviceChipMeta[nearbyService];
                return (
                  <div
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1"
                    style={chipStyle(sceneAnchors.service, 125)}
                  >
                    <button
                      type="button"
                      onClick={openNearbyServiceModal}
                      title={nearbyServiceLabelRef.current ?? meta.label}
                      className={`${chipBaseCls} ${meta.tone}`}
                    >
                      <span>{meta.label}</span>
                    </button>
                    {nearbyService === 'atm_bank' && !nearbyAtmKiosk && (
                      <button
                        type="button"
                        onClick={() => setOpenGenericAtm(true)}
                        className={`${chipMiniCls} border-sky-400/80 bg-sky-950/90 hover:bg-sky-900 text-sky-100`}
                      >
                        <span>🏧 Bankomat</span>
                      </button>
                    )}
                  </div>
                );
              })()}

              {/* Walkable Building Doorway On-Object Chip */}
              {!inPrison &&
                sceneAnchors.doorway &&
                !activeInteriorBuilding &&
                nearbyDoorwayBuilding &&
                !isDrivingMode && (
                  <div
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                    style={chipStyle(sceneAnchors.doorway, 118)}
                  >
                    <button
                      type="button"
                      onClick={() => stepIntoBuilding(nearbyDoorwayBuilding)}
                      className={`${chipBaseCls} border-sky-400/85 bg-slate-950/90 hover:bg-sky-950 text-sky-100`}
                    >
                      <span>🚪 Wejdź · {nearbyDoorwayBuilding.name}</span>
                    </button>
                  </div>
                )}

              {/* Station <-> Platform Passage On-Object Chip */}
              {!inPrison &&
                sceneAnchors.platformDoor &&
                nearbyPlatformDoorway &&
                !isDrivingMode &&
                charModeHud !== 'in_train' && (
                  <div
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                    style={chipStyle(sceneAnchors.platformDoor, 116)}
                  >
                    <button
                      type="button"
                      onClick={() => stepStationPlatformPassage(nearbyPlatformDoorway)}
                      className={`${chipBaseCls} border-emerald-400/85 bg-[#0b1f47]/92 hover:bg-emerald-950 text-emerald-100`}
                    >
                      <span>
                        {activeInteriorBuilding?.id === nearbyPlatformDoorway.id
                          ? '🚆 Wyjdź na Peron'
                          : '🏛️ Wejdź do budynku dworca'}
                      </span>
                    </button>
                  </div>
                )}

              {/* Live Train at Platform On-Object Boarding Chips */}
              {!inPrison &&
                sceneAnchors.boardableTrain &&
                nearbyBoardableTrain &&
                !activeInteriorBuilding &&
                !isDrivingMode &&
                charModeHud !== 'in_train' && (
                  <div
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex flex-wrap items-center justify-center gap-1"
                    style={chipStyle(sceneAnchors.boardableTrain, 148)}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenRailwayStationId(nearbyBoardableTrain.stationId)}
                      className={`${chipBaseCls} border-emerald-400/90 bg-emerald-950/92 hover:bg-emerald-900 text-emerald-100`}
                    >
                      <span>🚆 Wsiądź · {nearbyBoardableTrain.trainNumber}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleBoardTrainLive({
                          stationId: nearbyBoardableTrain.stationId,
                          trainId: nearbyBoardableTrain.trainId,
                          targetStationId: null,
                          ticketMode: 'no_ticket',
                          paymentMethod: 'cash',
                          pricePln: 0,
                        })
                      }
                      className={`${chipBaseCls} border-amber-400/85 bg-amber-950/92 hover:bg-amber-900 text-amber-100`}
                    >
                      <span>🕶️ Na gapę</span>
                    </button>
                  </div>
                )}

              {/* Residential Building On-Object Chip */}
              {!inPrison && sceneAnchors.residential && nearbyResidentialBuilding && (() => {
                const accessibleNow = getAccessibleHomeBuildingIds(save);
                const isOwnResBuilding =
                  accessibleNow.has(nearbyResidentialBuilding.id) && !isPlayerHomeless(save);
                const resLayout = getHomeLayoutForBuildingId(nearbyResidentialBuilding.id);
                return (
                  <div
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1"
                    style={chipStyle(sceneAnchors.residential, 126)}
                  >
                    {isOwnResBuilding && resLayout && !isDrivingMode && (
                      <button
                        type="button"
                        onClick={() => {
                          const ch = charRef.current;
                          ch.mode = 'auto_walk';
                          ch.waypoints = [
                            { x: resLayout.doorX, y: resLayout.doorY },
                            { ...resLayout.doorInsidePos },
                            { ...resLayout.hallwayPos },
                          ];
                          playLiveSfx('door');
                        }}
                        className={`${chipBaseCls} border-sky-400/85 bg-slate-950/90 hover:bg-sky-950 text-sky-100`}
                      >
                        <span>🚪 Wejdź</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedResBuildingForModal(nearbyResidentialBuilding);
                        setOpenRealEstateInitialSection('properties');
                        setOpenRealEstateModal(true);
                      }}
                      className={`${chipBaseCls} border-emerald-400/80 bg-slate-950/90 hover:bg-emerald-950 text-emerald-100`}
                    >
                      <span>
                        {isOwnResBuilding
                          ? '🏠 Zarządzaj'
                          : `🏠 Otwórz · ${nearbyResidentialBuilding.shortName}`}
                      </span>
                    </button>
                  </div>
                );
              })()}

              {/* Commercial Business Plot On-Object Chip */}
              {!inPrison && sceneAnchors.businessPlot && nearbyBusinessPlot && (
                <div
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                  style={chipStyle(sceneAnchors.businessPlot, 122)}
                >
                  <button
                    type="button"
                    onClick={() => setOpenBusinessPlotModal(nearbyBusinessPlot)}
                    className={`${chipBaseCls} border-emerald-400/85 bg-emerald-950/92 hover:bg-emerald-900 text-emerald-100`}
                  >
                    <span>🏢 Otwórz · {nearbyBusinessPlot.shortName}</span>
                  </button>
                </div>
              )}

              {/* Dziupla On-Object Chip */}
              {!inPrison && sceneAnchors.dziupla && nearDziuplaZone && (
                <div
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                  style={chipStyle(sceneAnchors.dziupla, 100)}
                >
                  <button
                    type="button"
                    onClick={handleOpenDziuplaModal}
                    className={`${chipBaseCls} border-amber-400/90 bg-amber-950/92 hover:bg-amber-900 text-amber-100`}
                  >
                    <span>🏚️ Otwórz · Dziupla</span>
                  </button>
                </div>
              )}

              {/* InPost Parcel Pin On-Object Chip */}
              {!inPrison && sceneAnchors.inpostParcel && nearbyInPostParcel && (
                <div
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                  style={chipStyle(sceneAnchors.inpostParcel, 110)}
                >
                  <button
                    type="button"
                    onClick={() => {
                      const res = deliverInPostParcel(save, nearbyInPostParcel.id);
                      onUpdateSave(res.nextState);
                      setNearbyInPostParcel(null);
                      if (res.allDelivered) {
                        showToast(
                          'ok',
                          `🎉 Dostarczono ostatnią paczkę (${nearbyInPostParcel.code})! Odbierz wypłatę ${formatPLN(res.totalRoutePayoutPln)} (przelew lub gotówka).`
                        );
                      } else {
                        showToast(
                          'ok',
                          `📦 Dostarczono paczkę ${nearbyInPostParcel.code} (+${nearbyInPostParcel.payoutPln} zł do puli)! Pozostało: ${res.remainingCount} szt.`
                        );
                      }
                    }}
                    className={`${chipBaseCls} border-yellow-400 bg-slate-950/92 hover:bg-yellow-950 text-yellow-200`}
                  >
                    <span>📦 Dostarcz (+{nearbyInPostParcel.payoutPln} zł)</span>
                  </button>
                </div>
              )}

              {/* Uber Driver Pickup/Dropoff On-Object Chip */}
              {!inPrison &&
                sceneAnchors.uberTarget &&
                nearUberTarget &&
                save.uberDriver?.activeRide && (() => {
                  const ride = save.uberDriver.activeRide;
                  const isPickup = ride.stage === 'to_pickup';
                  return (
                    <div
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                      style={chipStyle(sceneAnchors.uberTarget, 115)}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          const curPos = activeDriveRef.current
                            ? { x: activeDriveRef.current.x, y: activeDriveRef.current.y }
                            : { x: charRef.current.x, y: charRef.current.y };
                          if (isPickup) {
                            const res = pickupUberPassenger(save, curPos);
                            onUpdateSave(res.nextSave);
                            showToast('ok', res.message);
                          } else {
                            const res = completeUberDriverRide(save);
                            onUpdateSave(res.nextSave);
                            showToast(
                              res.record?.dirtyCarPenaltyApplied ? 'err' : 'ok',
                              res.message
                            );
                          }
                        }}
                        className={`${chipBaseCls} ${
                          isPickup
                            ? 'border-sky-400 bg-slate-950/92 hover:bg-sky-950 text-sky-100'
                            : 'border-emerald-400 bg-slate-950/92 hover:bg-emerald-950 text-emerald-100'
                        }`}
                      >
                        <span>{isPickup ? '🙋 Odbierz pasażera' : '🏁 Zakończ kurs'}</span>
                      </button>
                    </div>
                  );
                })()}

              {/* Cygan Alley On-Object Chip */}
              {!inPrison && sceneAnchors.cygan && nearCyganAlley && (
                <div
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                  style={chipStyle(sceneAnchors.cygan, 108)}
                >
                  <button
                    type="button"
                    onClick={() => setOpenCyganModal(true)}
                    className={`${chipBaseCls} ${
                      cyganAvailability.isPresent
                        ? 'border-purple-400/85 bg-slate-950/92 hover:bg-purple-950 text-purple-100'
                        : 'border-slate-500/80 bg-slate-950/90 hover:bg-slate-900 text-slate-300'
                    }`}
                  >
                    <span>
                      🕶️ {cyganAvailability.isPresent ? 'Rozmawiaj · Cygan' : 'Zaułek (nieobecny)'}
                    </span>
                  </button>
                </div>
              )}

              {/* ATM Kiosk On-Object Chip */}
              {!inPrison && sceneAnchors.atmKiosk && nearbyAtmKiosk && (
                <div
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                  style={chipStyle(sceneAnchors.atmKiosk, 95)}
                >
                  <button
                    type="button"
                    onClick={() => setOpenAtmKiosk(nearbyAtmKiosk)}
                    className={`${chipBaseCls} border-sky-400/85 bg-sky-950/92 hover:bg-sky-900 text-sky-100`}
                  >
                    <span>🏧 Bankomat</span>
                  </button>
                </div>
              )}

              {/* Bus Stop On-Object Chip */}
              {!inPrison && sceneAnchors.busStop && nearbyBusStop && charModeHud !== 'in_bus' && (
                <div
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                  style={chipStyle(sceneAnchors.busStop, 115)}
                >
                  <button
                    type="button"
                    onClick={() => setOpenBusStopModal(nearbyBusStop)}
                    className={`${chipBaseCls} border-amber-400/85 bg-sky-950/92 hover:bg-sky-900 text-amber-100`}
                  >
                    <span>🚌 Przystanek · {nearbyBusStop.shortName}</span>
                  </button>
                </div>
              )}

              {/* Railway Station On-Object Chip */}
              {!inPrison &&
                sceneAnchors.railwayStation &&
                nearbyRailwayStation &&
                !activeInteriorBuilding &&
                charModeHud !== 'in_bus' &&
                charModeHud !== 'in_train' && (
                  <div
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                    style={chipStyle(sceneAnchors.railwayStation, 115)}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenRailwayStationId(nearbyRailwayStation.id)}
                      className={`${chipBaseCls} border-sky-400/85 bg-[#0b1f47]/92 hover:bg-[#102c63] text-sky-100`}
                    >
                      <span>🚆 PKP · {nearbyRailwayStation.city}</span>
                    </button>
                  </div>
                )}

              {/* Friend Hangout Spot On-Object Chip */}
              {!inPrison && sceneAnchors.friendSpot && nearbyFriendSpot && (
                <div
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                  style={chipStyle(sceneAnchors.friendSpot, 110)}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFriendSpot(nearbyFriendSpot)}
                    className={`${chipBaseCls} border-emerald-400/85 bg-emerald-950/92 hover:bg-emerald-900 text-emerald-100`}
                  >
                    <span>👥 Spotkaj znajomych</span>
                  </button>
                </div>
              )}

              {/* Pedestrian On-Object Chip + Optional Compact Restraint Popover */}
              {!inPrison &&
                sceneAnchors.pedestrian &&
                nearbyPedestrian &&
                !isDrivingMode &&
                characterLocation !== 'inside' &&
                (nearbyPedestrian.kind === 'weirdo' ||
                  nearbyPedestrian.kind === 'spotter' ||
                  !hideTheftPrompts) && (() => {
                  const ownPosNow = activeOwnedCar ? getOwnCarWorldPos(save) : null;
                  const carNearPed = Boolean(
                    activeOwnedCar &&
                      ownPosNow &&
                      (nearOwnCar ||
                        Math.hypot(charRef.current.x - ownPosNow.x, charRef.current.y - ownPosNow.y) <= 280)
                  );
                  const activeHomeLayout = enteredHomeLayoutState ?? getActiveHomeWorldLayout(save);
                  const homeNearPed =
                    Math.hypot(
                      charRef.current.x - activeHomeLayout.doorOutsidePos.x,
                      charRef.current.y - activeHomeLayout.doorOutsidePos.y
                    ) <= 280;
                  const hasBalaclavaPed = Boolean(save.equippedGear?.balaclavaId);
                  const isNightNowPed = currentLighting.isNight;
                  const nearbyWitPed = pedestriansRef.current.filter(
                    (p) =>
                      p.id !== nearbyPedestrian.id &&
                      Math.hypot(p.x - nearbyPedestrian.x, p.y - nearbyPedestrian.y) < 250
                  ).length;
                  const pedTensionPct = Math.min(
                    100,
                    Math.max(
                      22,
                      (hasBalaclavaPed ? 28 : 48) +
                        (isNightNowPed ? 0 : 18) +
                        Math.min(34, nearbyWitPed * 16)
                    )
                  );
                  const startPedRestrain = (targetLoc: RestrainedCaptiveLocation) => {
                    if (pedestrianTakedownExec) return;
                    const pedTarget = nearbyPedestrian;
                    const choice = pedestrianRestraintChoice;
                    runHudTensionExecution(
                      setPedestrianTakedownExec,
                      setPedestrianBurst,
                      targetLoc === 'escorting'
                        ? '🤫 Obezwładnianie po cichu i krępowanie...'
                        : targetLoc === 'home'
                          ? '🏠 Ciche obezwładnienie i wciągnięcie do domu...'
                          : '🤫 Ciche obezwładnienie i pakowanie do auta...',
                      'stealth',
                      460,
                      () => handleRestrainNearbyPedestrian(pedTarget, choice, targetLoc)
                    );
                  };

                  return (
                    <div
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
                      style={chipStyle(sceneAnchors.pedestrian, pedestrianRestrainOpen ? 132 : 108)}
                    >
                      <div className="pointer-events-none flex items-center gap-1">
                        {nearbyPedestrian.kind === 'weirdo' && (
                          <button
                            type="button"
                            onClick={() => {
                              const line =
                                nearbyPedestrian.speechLines[
                                  Math.floor(Math.random() * nearbyPedestrian.speechLines.length)
                                ] ?? nearbyPedestrian.currentSpeech ?? '„Ciemna noc kryje wiele tajemnic...”';
                              showToast('ok', `🌙 ${nearbyPedestrian.name}: ${line}`);
                            }}
                            className={`${chipBaseCls} border-purple-400/80 bg-purple-950/90 hover:bg-purple-900 text-purple-100`}
                          >
                            <span>🌙 Zagadaj</span>
                          </button>
                        )}
                        {nearbyPedestrian.kind === 'spotter' && (
                          <button
                            type="button"
                            onClick={() => {
                              const myCar = activeOwnedCarRef.current;
                              if (myCar && isLuxuryPlayerCarForSpotters(myCar)) {
                                const carName = `${myCar.config.brand} ${myCar.config.modelName}`;
                                nearbyPedestrian.photoPoseTimerSec = 2.8;
                                nearbyPedestrian.photoFlashTimerSec = 0.48;
                                const ownPosNow2 = getOwnCarWorldPos(saveRef.current);
                                nearbyPedestrian.photoTargetX = ownPosNow2.x;
                                nearbyPedestrian.photoTargetY = ownPosNow2.y;
                                nearbyPedestrian.photoTargetLabel = carName;
                                nearbyPedestrian.photoTargetIsMoving = false;
                                nearbyPedestrian.currentSpeech = formatSpotterPhotoComment(carName, false);
                                playLiveSfx('lock_hit');
                                showToast(
                                  'ok',
                                  `📸 ${nearbyPedestrian.name}: „Twoje ${carName} to absolutny sztos! Właśnie zrobiłem mu serię zdjęć na swój profil!”`
                                );
                              } else {
                                showToast(
                                  'ok',
                                  `📸 ${nearbyPedestrian.name}: „Robię zdjęcia tylko nowym autom sportowym o mocy min. 300 KM i wartości od 300 000 PLN!”`
                                );
                              }
                            }}
                            className={`${chipBaseCls} border-amber-400/80 bg-slate-950/90 hover:bg-slate-900 text-amber-200`}
                          >
                            <span>📸 Zagadaj</span>
                          </button>
                        )}
                        {!hideTheftPrompts && (
                          <button
                            type="button"
                            onClick={() => setPedestrianRestrainOpen((v) => !v)}
                            className={`${chipBaseCls} border-rose-400/80 bg-rose-950/92 hover:bg-rose-900 text-rose-100`}
                          >
                            <span>🔗 Obezwładnij</span>
                          </button>
                        )}
                      </div>

                      {!hideTheftPrompts && pedestrianRestrainOpen && (
                        <div className="pointer-events-auto w-[244px] rounded-xl border border-rose-500/70 bg-slate-950/95 backdrop-blur-md p-2 text-white shadow-2xl space-y-1.5">
                          <RobberyTensionBar
                            compact
                            tensionPct={pedTensionPct}
                            title={`Obezwładnienie: ${nearbyPedestrian.name}`}
                            executing={pedestrianTakedownExec}
                            burstSignal={pedestrianBurst}
                          />
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                { id: 'hands' as const, label: '🤲 Ręce' },
                                { id: 'legs' as const, label: '🦵 Nogi' },
                                { id: 'hands_and_legs' as const, label: '🔒 Oba' },
                              ]
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                disabled={Boolean(pedestrianTakedownExec)}
                                onClick={() => setPedestrianRestraintChoice(opt.id)}
                                className={`rounded-md border px-1 py-0.5 text-[9.5px] font-bold cursor-pointer disabled:opacity-50 ${
                                  pedestrianRestraintChoice === opt.id
                                    ? 'border-amber-400 bg-amber-600 text-white'
                                    : 'border-slate-700 bg-slate-900 text-slate-300'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                          <div className="grid grid-cols-2 gap-1">
                            <button
                              type="button"
                              disabled={Boolean(pedestrianTakedownExec)}
                              onClick={() => startPedRestrain('escorting')}
                              className="rounded-lg bg-rose-800 hover:bg-rose-700 px-2 py-1 text-[10px] font-black text-white cursor-pointer disabled:opacity-50"
                            >
                              🤫 Prowadź
                            </button>
                            {carNearPed && (
                              <>
                                <button
                                  type="button"
                                  disabled={Boolean(pedestrianTakedownExec)}
                                  onClick={() => startPedRestrain('backseat')}
                                  className="rounded-lg bg-sky-800 hover:bg-sky-700 px-2 py-1 text-[10px] font-black text-white cursor-pointer disabled:opacity-50"
                                >
                                  💺 Do auta
                                </button>
                                <button
                                  type="button"
                                  disabled={Boolean(pedestrianTakedownExec)}
                                  onClick={() => startPedRestrain('trunk')}
                                  className="rounded-lg bg-amber-800 hover:bg-amber-700 px-2 py-1 text-[10px] font-black text-white cursor-pointer disabled:opacity-50"
                                >
                                  🧳 Bagażnik
                                </button>
                              </>
                            )}
                            {homeNearPed && (
                              <button
                                type="button"
                                disabled={Boolean(pedestrianTakedownExec)}
                                onClick={() => startPedRestrain('home')}
                                className="rounded-lg bg-emerald-800 hover:bg-emerald-700 px-2 py-1 text-[10px] font-black text-white cursor-pointer disabled:opacity-50"
                              >
                                🏠 Do domu
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

              {/* Home Interior Hotspots On-Object Chips */}
              {!inPrison && characterLocation === 'inside' && !isDrivingMode && (
                <>
                  {sceneAnchors.homeBed && nearHomeBed && (
                    <div
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1"
                      style={chipStyle(sceneAnchors.homeBed, 112)}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenBedSleepModal(true)}
                        className={`${chipBaseCls} border-indigo-400/85 bg-indigo-950/92 hover:bg-indigo-900 text-indigo-100`}
                      >
                        <span>🛏️ Śpij</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setOpenUnderBedModal(true)}
                        className={`${chipMiniCls} border-emerald-400/85 bg-emerald-950/92 hover:bg-emerald-900 text-emerald-100`}
                      >
                        <span>💵 Pod łóżkiem</span>
                      </button>
                    </div>
                  )}
                  {sceneAnchors.homeFridge && nearHomeFridge && (
                    <div
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                      style={chipStyle(sceneAnchors.homeFridge, 95)}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFridgeModal(true)}
                        className={`${chipBaseCls} border-cyan-400/85 bg-cyan-950/92 hover:bg-cyan-900 text-cyan-100`}
                      >
                        <span>🧊 Otwórz lodówkę</span>
                      </button>
                    </div>
                  )}
                  {sceneAnchors.homeTable && nearHomeTable && (
                    <div
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                      style={chipStyle(sceneAnchors.homeTable, 95)}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenHomeTableModal(true)}
                        className={`${chipBaseCls} border-amber-400/85 bg-amber-950/92 hover:bg-amber-900 text-amber-100`}
                      >
                        <span>
                          💵 Stół{getTableCash(save) > 0 ? ` (${formatPLN(getTableCash(save))})` : ''}
                        </span>
                      </button>
                    </div>
                  )}
                  {sceneAnchors.homeWc && nearHomeWc && (
                    <div
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
                      style={chipStyle(sceneAnchors.homeWc, 118)}
                    >
                      <div className="pointer-events-none flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            handleUseWcToilet(
                              (enteredHomeLayoutState ?? getActiveHomeWorldLayout(save)).shortName
                            )
                          }
                          className={`${chipBaseCls} border-sky-400/85 bg-sky-950/92 hover:bg-sky-900 text-sky-100`}
                        >
                          <span>🚽 Użyj WC</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenWcToiletModal({
                              locationLabel: (
                                enteredHomeLayoutState ?? getActiveHomeWorldLayout(save)
                              ).shortName,
                            })
                          }
                          className={`${chipMiniCls} border-emerald-400/85 bg-emerald-950/92 hover:bg-emerald-900 text-emerald-100`}
                        >
                          <span>🚻 Kabina</span>
                        </button>
                      </div>
                      {(subState.backpack.cannabisGrams >= 0.2 ||
                        subState.backpack.whitePowderGrams >= 0.2) && (
                        <div className="pointer-events-none flex items-center gap-1">
                          {subState.backpack.cannabisGrams >= 0.2 && (
                            <button
                              type="button"
                              onClick={() =>
                                handleUseSubstanceInWc(
                                  'cannabis',
                                  0.5,
                                  (enteredHomeLayoutState ?? getActiveHomeWorldLayout(save)).shortName
                                )
                              }
                              className={`${chipMiniCls} border-emerald-400/80 bg-emerald-950/92 hover:bg-emerald-900 text-emerald-100`}
                            >
                              <span>🌿 Susz w WC</span>
                            </button>
                          )}
                          {subState.backpack.whitePowderGrams >= 0.2 && (
                            <button
                              type="button"
                              onClick={() =>
                                handleUseSubstanceInWc(
                                  'white_powder',
                                  0.5,
                                  (enteredHomeLayoutState ?? getActiveHomeWorldLayout(save)).shortName
                                )
                              }
                              className={`${chipMiniCls} border-sky-400/80 bg-sky-950/92 hover:bg-sky-900 text-sky-100`}
                            >
                              <span>❄️ Proszek w WC</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* Walkable Building Interior Clerk & WC On-Object Chips */}
              {!inPrison && activeInteriorBuilding && !isDrivingMode && (
                <>
                  {sceneAnchors.interiorClerk && (
                    <div
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
                      style={chipStyle(sceneAnchors.interiorClerk, 125)}
                    >
                      <button
                        type="button"
                        onClick={() => openInteriorBuildingService(activeInteriorBuilding)}
                        className={`${chipBaseCls} border-emerald-400/85 bg-emerald-950/92 hover:bg-emerald-900 text-emerald-100`}
                      >
                        <span>
                          {activeInteriorBuilding.id === 'mord_center' && activeMordRoom
                            ? `Otwórz: ${activeMordRoom.shortLabel}`
                            : activeInteriorBuilding.id === 'clinic' && activeClinicRoom
                              ? `Otwórz: ${activeClinicRoom.shortLabel}`
                              : activeInteriorBuilding.id === 'police_station' && activePoliceRoom
                                ? `Otwórz: ${activePoliceRoom.shortLabel}`
                                : activeInteriorBuilding.actionLabel}
                        </span>
                      </button>
                      {((activeInteriorBuilding.id === 'zabka' ||
                        activeInteriorBuilding.id.includes('zabka')) ||
                        isRobbableShopBuilding(activeInteriorBuilding)) && (
                        <div className="pointer-events-none flex items-center gap-1">
                          {(activeInteriorBuilding.id === 'zabka' ||
                            activeInteriorBuilding.id.includes('zabka')) && (
                            <button
                              type="button"
                              onClick={() =>
                                setOpenZabkaJobModal({
                                  storeId: activeInteriorBuilding.id,
                                  storeName: activeInteriorBuilding.name,
                                })
                              }
                              className={`${chipMiniCls} border-amber-400/80 bg-amber-950/92 hover:bg-amber-900 text-amber-100`}
                            >
                              <span>
                                {getInteractiveJobsState(save).zabka.employed ? '💼 Praca' : '💼 Zatrudnij'}
                              </span>
                            </button>
                          )}
                          {isRobbableShopBuilding(activeInteriorBuilding) && (() => {
                            const robWeapon = getPlayerRobberyWeapon(save);
                            return (
                              <button
                                type="button"
                                onClick={() =>
                                  handleStartShopRobbery({
                                    id: activeInteriorBuilding.id,
                                    name: activeInteriorBuilding.name,
                                    serviceKey: activeInteriorBuilding.serviceKey,
                                  })
                                }
                                className={`${chipMiniCls} border-rose-400/85 bg-rose-950/92 hover:bg-rose-900 text-rose-100`}
                              >
                                <span>{robWeapon ? `${robWeapon.icon} Napad` : '🥊 Napad'}</span>
                              </button>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  )}

                  {sceneAnchors.interiorWc && activeInteriorBuilding.hasWc && (
                    <div
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
                      style={chipStyle(sceneAnchors.interiorWc, 112)}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenWcToiletModal({ locationLabel: activeInteriorBuilding.name })
                        }
                        className={`${chipBaseCls} border-sky-400/85 bg-sky-950/92 hover:bg-sky-900 text-sky-100`}
                      >
                        <span>🚻 Toaleta WC</span>
                      </button>
                      {(subState.backpack.cannabisGrams >= 0.2 ||
                        subState.backpack.whitePowderGrams >= 0.2) && (
                        <div className="pointer-events-none flex items-center gap-1">
                          {subState.backpack.cannabisGrams >= 0.2 && (
                            <button
                              type="button"
                              onClick={() =>
                                handleUseSubstanceInWc(
                                  'cannabis',
                                  0.5,
                                  activeInteriorBuilding.name
                                )
                              }
                              className={`${chipMiniCls} border-emerald-400/80 bg-emerald-950/92 hover:bg-emerald-900 text-emerald-100`}
                            >
                              <span>🌿 Susz w WC</span>
                            </button>
                          )}
                          {subState.backpack.whitePowderGrams >= 0.2 && (
                            <button
                              type="button"
                              onClick={() =>
                                handleUseSubstanceInWc(
                                  'white_powder',
                                  0.5,
                                  activeInteriorBuilding.name
                                )
                              }
                              className={`${chipMiniCls} border-sky-400/80 bg-sky-950/92 hover:bg-sky-900 text-sky-100`}
                            >
                              <span>❄️ Proszek w WC</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })()}
      </div>

      {/* ZONE 1: Translucent Top Sub-Header Bar (over full-bleed scenery, offset below App header) */}
      <div
        ref={topHudWrapperRef}
        className={`shrink-0 relative z-25 pointer-events-none ${
          isDrivingMode ? 'pt-11 sm:pt-12' : 'pt-14'
        }`}
      >
      {!isCompactCockpitDriving && (
      <div className="pointer-events-auto bg-[#18232e]/70 backdrop-blur-sm border-b border-[#273646]/70 px-2 sm:px-4 py-1.5 space-y-1.5">
        <div className="flex items-start justify-between gap-2 min-w-0">
          {/* Left Column: Row 1 (Weather, Zoom/Home, Sound & Clock) + Row 2 (Wrapped Telemetry) */}
          <div className="flex-1 min-w-0 space-y-1">
            {/* Row 1: Unified Day & Weather Chip Left, Contextual Controls, Sound & Live Clock Right */}
            <div className="flex items-center justify-between gap-1.5 min-w-0">
              <div className="flex items-center gap-1 min-w-0 flex-1">
                {/* Combined Weekday + Weather Chip */}
                <div className="relative shrink-0">
                  {!inPrison ? (
                    <button
                      type="button"
                      onClick={() => {
                        setWeatherMenuOpen((prev) => !prev);
                        setScheduleMenuOpen(false);
                      }}
                      title={`Pora roku: ${currentWeather.seasonLabel} · Pogoda: ${currentWeather.conditionLabel} (${currentWeather.temperatureC}°C) · Widoczność: ${currentWeather.visibilityLabel}`}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 h-7 text-[10.5px] sm:text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        weatherMenuOpen
                          ? 'border-sky-400/80 bg-[#223446] text-white'
                          : 'border-[#334659] bg-[#202d3b] hover:bg-[#273646] text-slate-100'
                      }`}
                    >
                      <span>{currentWeather.conditionEmoji}</span>
                      <span className="capitalize">{formatWeekdayPL(save.currentDate)}</span>
                      <span className="text-[#4a6075]" aria-hidden="true">
                        |
                      </span>
                      <span>{currentWeather.seasonEmoji}</span>
                      <span className="font-mono tabular-nums text-sky-200 font-bold">
                        {currentWeather.temperatureC}°C
                      </span>
                    </button>
                  ) : (
                    <div className="inline-flex items-center rounded-lg border border-[#334659] bg-[#202d3b] px-2 h-7 text-[11px] sm:text-xs font-semibold text-slate-100 capitalize whitespace-nowrap">
                      {formatWeekdayPL(save.currentDate)}
                    </div>
                  )}

                  {weatherPopoverNode}
                </div>

                {/* Compact Zoom + Contextual Home Actions */}
                {!inPrison && (
                  <div className="flex items-center gap-1 min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <div className="shrink-0 inline-flex items-center rounded-lg border border-[#304254] bg-[#202d3b] px-0.5 h-7 text-[10px] font-bold text-slate-200">
                      <button
                        type="button"
                        onClick={() => setMapZoom((z) => clamp(Math.round((z - 0.15) * 100) / 100, 0.28, 1.45))}
                        title="Oddal mapę"
                        className="px-1 sm:px-1.5 h-full rounded hover:bg-[#2b3c4e] cursor-pointer"
                      >
                        −
                      </button>
                      <button
                        type="button"
                        onClick={() => setMapZoom(1)}
                        title="Resetuj powiększenie"
                        className="px-0.5 sm:px-1 font-mono text-[10px] text-sky-300 hover:text-white cursor-pointer tabular-nums"
                      >
                        {Math.round(mapZoom * 100)}%
                      </button>
                      <button
                        type="button"
                        onClick={() => setMapZoom((z) => clamp(Math.round((z + 0.15) * 100) / 100, 0.28, 1.45))}
                        title="Przybliż mapę"
                        className="px-1 sm:px-1.5 h-full rounded hover:bg-[#2b3c4e] cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    {characterLocation === 'inside' && !isDrivingMode && (
                      <>
                        <button
                          type="button"
                          onClick={() => setOpenFridgeModal(true)}
                          className={`shrink-0 inline-flex items-center gap-1 rounded-lg border h-7 px-2 text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                            nearHomeFridge
                              ? 'border-cyan-400 bg-cyan-600 hover:bg-cyan-500 text-white'
                              : 'border-cyan-500/40 bg-[#202d3b] hover:bg-[#273646] text-cyan-200'
                          }`}
                        >
                          <Refrigerator className="w-3 h-3 shrink-0" />
                          <span>Lodówka ({getFridgeCount(save)})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenBedSleepModal(true)}
                          className={`shrink-0 inline-flex items-center gap-1 rounded-lg border h-7 px-2 text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                            nearHomeBed || restLevel < 40
                              ? 'border-indigo-400 bg-indigo-600 hover:bg-indigo-500 text-white'
                              : 'border-indigo-500/40 bg-[#202d3b] hover:bg-[#273646] text-indigo-200'
                          }`}
                        >
                          <BedDouble className="w-3 h-3 shrink-0" />
                          <span>Sen</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenHomeTableModal(true)}
                          className={`shrink-0 inline-flex items-center gap-1 rounded-lg border h-7 px-2 text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                            nearHomeTable || getTableCash(save) > 0
                              ? 'border-amber-400 bg-amber-600 hover:bg-amber-500 text-white'
                              : 'border-amber-500/40 bg-[#202d3b] hover:bg-[#273646] text-amber-200'
                          }`}
                        >
                          <Banknote className="w-3 h-3 shrink-0" />
                          <span>Stół{getTableCash(save) > 0 ? ` (${formatPLN(getTableCash(save))})` : ''}</span>
                        </button>
                        {(() => {
                          const maxCapNow = getActivePhoneMaxChargeCap(save);
                          const batteryPctNow = Math.max(
                            0,
                            Math.min(maxCapNow, Math.round(save.phoneBatteryPct ?? maxCapNow))
                          );
                          const isChargingHomeNow =
                            getEffectivePhoneChargeSource(save) === 'dom' && batteryPctNow < maxCapNow;
                          return (
                            <button
                              type="button"
                              disabled={batteryPctNow >= maxCapNow && !isChargingHomeNow}
                              onClick={() => handleToggleBuildingPhoneCharging('dom')}
                              className={`shrink-0 inline-flex items-center gap-1 rounded-lg border h-7 px-2 text-[10px] font-bold cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                                isChargingHomeNow
                                  ? 'border-emerald-400 bg-emerald-600 hover:bg-emerald-500 text-white'
                                  : 'border-emerald-500/40 bg-[#202d3b] hover:bg-[#273646] text-emerald-200'
                              }`}
                            >
                              {isChargingHomeNow ? (
                                <BatteryCharging className="w-3 h-3 shrink-0" />
                              ) : (
                                <Plug className="w-3 h-3 shrink-0" />
                              )}
                              <span>{isChargingHomeNow ? `Ładuje (${batteryPctNow}%)` : 'Ładuj tel.'}</span>
                            </button>
                          );
                        })()}
                        {(homeOrdersSummary.readyAtHome.length > 0 || homeOrdersSummary.inTransit.length > 0) && (
                          <button
                            type="button"
                            onClick={() => setOpenHomeDeliveryModal(true)}
                            className={`shrink-0 inline-flex items-center gap-1 rounded-lg border h-7 px-2 text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                              homeOrdersSummary.readyAtHome.length > 0
                                ? 'border-amber-400 bg-amber-500 hover:bg-amber-400 text-slate-950'
                                : 'border-amber-500/40 bg-[#202d3b] hover:bg-[#273646] text-amber-200'
                            }`}
                          >
                            <Package className="w-3 h-3 shrink-0" />
                            <span>
                              {homeOrdersSummary.readyAtHome.length > 0
                                ? `Paczki (${homeOrdersSummary.readyAtHome.length})`
                                : `W drodze (${homeOrdersSummary.inTransit.length})`}
                            </span>
                          </button>
                        )}
                        {getPlayerHomeGym(save).ownedIds.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setOpenHomeGymModal(true)}
                            className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-amber-500/45 bg-[#202d3b] hover:bg-amber-600 hover:text-white text-amber-200 h-7 px-2 text-[10px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            <Dumbbell className="w-3 h-3 shrink-0" />
                            <span>Siłownia</span>
                          </button>
                        )}
                        {(Boolean(getBestPlayerComputer(save)) ||
                          getPlayerPowerBankMaxCapacityPct(getPlayerElectronics(save).ownedIds) > 0) && (
                          <button
                            type="button"
                            onClick={() => setOpenHomeComputerModal(true)}
                            className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-sky-500/45 bg-[#202d3b] hover:bg-sky-600 hover:text-white text-sky-200 h-7 px-2 text-[10px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            <Laptop className="w-3 h-3 shrink-0" />
                            <span>{getBestPlayerComputer(save) ? 'Komputer' : 'Powerbank'}</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Sound Toggle, Volume Mixer + Bold Tabular Live Clock (Positioned Cleanly Left of Docked Minimap) */}
              <div className="shrink-0 flex items-center gap-1 relative">
                {!inPrison && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextMuted = toggleLiveAudioMuted();
                      setLiveSfxMuted(nextMuted);
                      if (!nextMuted) {
                        playLiveSfx('door_open');
                      }
                    }}
                    title={
                      liveSfxMuted
                        ? 'Włącz odgłosy otoczenia'
                        : 'Wycisz odgłosy otoczenia'
                    }
                    aria-label={liveSfxMuted ? 'Włącz dźwięki otoczenia' : 'Wycisz dźwięki otoczenia'}
                    className="inline-flex items-center justify-center rounded-lg p-1 text-slate-300 hover:bg-[#243343] hover:text-white transition-colors cursor-pointer"
                  >
                    {liveSfxMuted ? (
                      <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setWeatherMenuOpen(false);
                    setScheduleMenuOpen(false);
                    setAudioMixerOpen((prev) => !prev);
                  }}
                  title="Zmień głośność (otoczenie, silnik, efekty, radio, muzyka)"
                  aria-label="Ustawienia głośności"
                  className={`inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[10px] font-bold transition-colors cursor-pointer ${
                    audioMixerOpen
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-300 hover:bg-[#243343] hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Głośność</span>
                </button>
                {audioMixerPopoverNode}
                <span className="inline-flex items-center gap-1 font-mono text-xs sm:text-sm font-bold tabular-nums text-slate-100">
                  <PhaseIcon
                    className={`w-3.5 h-3.5 shrink-0 hidden sm:inline ${
                      currentLighting.isNight
                        ? 'text-sky-400'
                        : currentLighting.phase === 'day'
                          ? 'text-amber-400'
                          : 'text-orange-400'
                    }`}
                  />
                  {formatGameTime(save.currentTimeMinutes)}
                </span>
              </div>
            </div>

            {/* Row 2: Wrapped Status Telemetry Strip (Never Collides With Top-Right Minimap) */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10.5px] sm:text-xs font-medium text-slate-200 leading-tight py-0.5">
          <span className="inline-flex items-center gap-1 shrink-0 font-semibold text-slate-100">
            <span>
              {inPrison
                ? '⛓️'
                : isDrivingMode
                  ? '🚗'
                  : isInUberMode
                    ? '🚕'
                    : characterLocation === 'inside'
                      ? '🏠'
                      : '🏙️'}
            </span>
            <span className="truncate max-w-[130px]">
              {inPrison
                ? pretrialDetention
                  ? 'Areszt'
                  : 'Zakład Karny'
                : isInUberMode
                  ? 'Uber'
                  : isDrivingMode
                    ? 'W aucie'
                    : activeInteriorBuilding
                      ? activeInteriorBuilding.name
                      : characterLocation === 'inside'
                        ? currentResidenceLabel
                        : 'Miasto'}
            </span>
          </span>

          <span
            className="inline-flex items-center gap-1 shrink-0"
            title="Poziom energii i wypoczęcia"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0 fill-amber-400/30" />
            <span className="text-slate-300">Energia</span>
            <span
              className={`font-mono tabular-nums font-bold ${
                restLevel < 35
                  ? 'text-rose-400 animate-pulse'
                  : restLevel < 65
                    ? 'text-amber-400'
                    : 'text-emerald-400'
              }`}
            >
              {restLevel}%
            </span>
          </span>

          <span
            className={`inline-flex items-center gap-1 shrink-0 font-semibold ${
              intoxBadge.status === 'blackout'
                ? 'text-rose-400 animate-pulse'
                : intoxBadge.status === 'drunk'
                  ? 'text-rose-300'
                  : intoxBadge.status === 'tipsy'
                    ? 'text-orange-300'
                    : intoxBadge.status === 'buzz'
                      ? 'text-amber-300'
                      : 'text-slate-200'
            }`}
            title="Stan trzeźwości"
          >
            <span>🍺</span>
            <span>{intoxBadge.label}</span>
          </span>

          <span className="inline-flex items-center gap-1 shrink-0" title="Poziom stresu">
            <span>🧠</span>
            <span className="text-slate-300">Stres</span>
            <span
              className={`font-mono tabular-nums font-bold ${
                stressBadge.status === 'panic'
                  ? 'text-rose-400 animate-pulse'
                  : stressBadge.status === 'stressed'
                    ? 'text-amber-400'
                    : stressBadge.status === 'tense'
                      ? 'text-yellow-300'
                      : 'text-slate-100'
              }`}
            >
              {stressBadge.level}%
            </span>
          </span>

          <span
            className="inline-flex items-center gap-1 shrink-0"
            title={`${happinessBadge.emoji} ${happinessBadge.label} (${happinessBadge.value}%)`}
          >
            <span>{happinessBadge.emoji}</span>
            <span className="text-slate-300">Humor</span>
            <span className="font-mono tabular-nums font-bold text-amber-400">
              {happinessBadge.value}%
            </span>
          </span>

          {anxietyLevel > 0 && (
            <span
              className={`inline-flex items-center gap-1 shrink-0 font-bold ${
                anxietyLevel >= 60 ? 'text-rose-400 animate-pulse' : 'text-violet-300'
              }`}
              title="Poziom lęków"
            >
              Lęki {anxietyLevel}%
            </span>
          )}

          {activeSubstanceBadge && (
            <span
              title={activeSubstanceBadge.detail}
              className={`shrink-0 font-extrabold ${
                activeSubstanceBadge.tone === 'red'
                  ? 'text-rose-400 animate-pulse'
                  : activeSubstanceBadge.tone === 'amber'
                    ? 'text-amber-300'
                    : 'text-slate-200'
              }`}
            >
              {activeSubstanceBadge.label}
            </span>
          )}

          {!activeSubstanceBadge && substanceVisuals.grayscalePct > 0 && (
            <span className="shrink-0 font-bold text-slate-300">
              🌫️ {substanceVisuals.grayscalePct}%
            </span>
          )}

          <button
            type="button"
            onClick={() => setHideTheftPrompts((v) => !v)}
            className="ml-auto shrink-0 inline-flex items-center gap-1 text-[10px] font-semibold cursor-pointer transition-colors"
            title="Ukryj lub pokaż podpowiedzi kradzieży"
          >
            <span className={hideTheftPrompts ? 'text-amber-300 hover:text-amber-200' : 'text-slate-400 hover:text-slate-200'}>
              {hideTheftPrompts ? '👁️‍🗨️ Kradzieże: OFF' : '👁️ Kradzieże: ON'}
            </span>
          </button>
        </div>
          </div>

          {/* Right Column: Docked Tactical Mini-Map GPS */}
          {!inPrison && !mordLukHud && !worldMapModalOpen && !navOpen && (
            <div className="shrink-0 flex flex-col items-end gap-1">
              <GpsMinimapHud
                sizeClassName="w-[80px] h-[80px] sm:w-[96px] sm:h-[96px]"
                onOpenFullMap={() => setWorldMapModalOpen(true)}
                getSnapshot={getMinimapSnapshot}
              />
              {!(isDrivingMode && activeOwnedCar) && (
                <button
                  type="button"
                  onClick={() => {
                    setWeatherMenuOpen(false);
                    setScheduleMenuOpen(false);
                    setNavOpen(true);
                  }}
                  title="Wybierz nowy cel podróży i środek transportu"
                  className="h-6 rounded-lg px-2 inline-flex items-center gap-1 text-[10px] font-bold transition-all active:scale-[0.96] cursor-pointer whitespace-nowrap bg-[#202d3b]/85 hover:bg-[#273646] border border-sky-500/45 hover:border-sky-400 text-slate-100 shadow"
                >
                  <Navigation className="w-3 h-3 text-sky-400 shrink-0" />
                  <span>Nowy cel</span>
                </button>
              )}
            </div>
          )}
        </div>

      </div>
      )}

      {/* MIASTO (prędkość) + Nowy cel buttons in top-down driving mode */}
      {!isCompactCockpitDriving && isDrivingMode && activeOwnedCar && (
        <div className="pointer-events-auto flex flex-col items-end gap-1 pt-1 px-1">
          <button
            type="button"
            onClick={() => {
              setSpeedLimitMenuOpen((o) => !o);
              setDriveStyleMenuOpen(false);
            }}
            title={`Limit prędkości: ${driveHud.speedLimitKmh} km/h (kliknij aby zmienić)`}
            className="h-8 rounded-xl px-3 inline-flex items-center gap-2 text-xs font-bold transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap bg-slate-900/85 border border-sky-500/50 hover:border-sky-400 text-slate-100 shadow-xl backdrop-blur-sm"
          >
            <span className="text-[10px] font-bold tracking-wide uppercase text-sky-300">
              {driveHud.roadBadge || 'MIASTO'}
            </span>
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white border-2 border-red-600 text-[9px] font-black text-slate-950 leading-none shadow tabular-nums">
              {driveHud.speedLimitKmh}
            </span>
          </button>
          {!worldMapModalOpen && !navOpen && (
            <button
              type="button"
              onClick={() => {
                setSpeedLimitMenuOpen(false);
                setDriveStyleMenuOpen(false);
                setWeatherMenuOpen(false);
                setScheduleMenuOpen(false);
                setTransportMode('car');
                setNavOpen(true);
              }}
              title="Wybierz nowy cel podróży GPS"
              className="h-7 rounded-xl px-2.5 inline-flex items-center gap-1.5 text-[11px] font-bold transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap bg-slate-900/85 border border-sky-500/50 hover:border-sky-400 text-slate-100 shadow-xl backdrop-blur-sm"
            >
              <Navigation className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>Nowy cel</span>
            </button>
          )}
        </div>
      )}
      </div>

      {/* ZONE 2 HUD OVERLAYS (positioned cleanly inside the remaining viewport below translucent top bars) */}
      <div className="relative flex-1 min-h-0 pointer-events-none z-20">

        {/* COMPACT FLOATING TOP HUD OVER LIVE 3D SCENERY (Weather/Clock Top-Left + Minimap/Limit Top-Right) */}
        {isCompactCockpitDriving && (
          <div className="pointer-events-none absolute top-1.5 inset-x-1.5 sm:inset-x-2.5 z-30 flex items-start justify-between gap-2">
            {/* Top-Left: Translucent Weather Pill + Audio & Clock */}
            <div className="pointer-events-auto flex items-center gap-1 min-w-0 relative">
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setWeatherMenuOpen((prev) => !prev);
                    setScheduleMenuOpen(false);
                  }}
                  title={`Pora roku: ${currentWeather.seasonLabel} · Pogoda: ${currentWeather.conditionLabel} (${currentWeather.temperatureC}°C)`}
                  className={`inline-flex items-center gap-1 rounded-full border px-2 h-7 text-[10px] sm:text-[11px] font-semibold whitespace-nowrap cursor-pointer backdrop-blur-md transition-colors shadow-[0_4px_14px_rgba(0,0,0,0.45)] ${
                    weatherMenuOpen
                      ? 'border-sky-400/80 bg-[#142233]/92 text-white'
                      : 'border-white/[0.15] bg-[#0a0f18]/72 hover:bg-[#131c2b]/88 text-slate-100'
                  }`}
                >
                  <span>{currentWeather.conditionEmoji}</span>
                  <span className="capitalize">{formatWeekdayPL(save.currentDate)}</span>
                  <span className="text-slate-500" aria-hidden="true">|</span>
                  <span className="font-mono tabular-nums text-sky-200 font-bold">
                    {currentWeather.temperatureC}°C
                  </span>
                </button>
                {weatherPopoverNode}
              </div>

              <div className="relative inline-flex items-center gap-1 rounded-full border border-white/[0.14] bg-[#0a0f18]/72 px-1.5 h-7 backdrop-blur-md shadow-[0_4px_14px_rgba(0,0,0,0.45)]">
                <button
                  type="button"
                  onClick={() => {
                    const nextMuted = toggleLiveAudioMuted();
                    setLiveSfxMuted(nextMuted);
                    if (!nextMuted) {
                      playLiveSfx('door_open');
                    }
                  }}
                  title={liveSfxMuted ? 'Włącz dźwięki otoczenia' : 'Wycisz dźwięki otoczenia'}
                  aria-label={liveSfxMuted ? 'Włącz dźwięki otoczenia' : 'Wycisz dźwięki otoczenia'}
                  className="p-0.5 text-slate-300 hover:text-white cursor-pointer"
                >
                  {liveSfxMuted ? (
                    <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-slate-200" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWeatherMenuOpen(false);
                    setScheduleMenuOpen(false);
                    setAudioMixerOpen((prev) => !prev);
                  }}
                  title="Mikser głośności (otoczenie, silnik, radio, efekty)"
                  aria-label="Otwórz mikser głośności"
                  className={`p-0.5 rounded-full transition-colors cursor-pointer ${
                    audioMixerOpen ? 'text-sky-300 bg-sky-500/25' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="w-3 h-3" />
                </button>
                <span className="font-mono text-[10.5px] sm:text-xs font-bold tabular-nums text-slate-100 pr-0.5">
                  {formatGameTime(save.currentTimeMinutes)}
                </span>
                {audioMixerOpen && (
                  <div className="fixed sm:absolute left-2 sm:left-0 top-10 sm:top-8 z-50 w-[min(300px,calc(100vw-16px))] rounded-xl border border-[#334659] bg-[#141e29]/97 p-3 text-slate-100 shadow-2xl backdrop-blur-md">
                    <AudioMixerPanel
                      variant="hud"
                      title="Głośność i dźwięk"
                      onClose={() => setAudioMixerOpen(false)}
                      onAfterInteract={() => carEngineAudio.unlockFromGesture()}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Top-Right: Compact GPS Minimap + Road Speed Limit Pill + Nowy cel directly below */}
            {!worldMapModalOpen && !navOpen && (
              <div className="pointer-events-auto shrink-0 flex flex-col items-end gap-1">
                <GpsMinimapHud
                  sizeClassName="w-[74px] h-[74px] sm:w-[92px] sm:h-[92px]"
                  onOpenFullMap={() => {
                    if (!mordLukHud) setWorldMapModalOpen(true);
                  }}
                  getSnapshot={getMinimapSnapshot}
                />
                {!mordLukHud && activeOwnedCar && (
                  <button
                    type="button"
                    onClick={() => {
                      setCameraPanelOpen(false);
                      setSpeedLimitMenuOpen((o) => !o);
                      setDriveStyleMenuOpen(false);
                    }}
                    title={`Limit prędkości: ${driveHud.speedLimitKmh} km/h (kliknij aby zmienić)`}
                    className="h-6 rounded-full px-2 inline-flex items-center gap-1.5 text-[10px] font-bold transition-all active:scale-[0.96] cursor-pointer whitespace-nowrap bg-[#0a0f18]/80 border border-sky-400/45 hover:border-sky-300 text-slate-100 backdrop-blur-md shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
                  >
                    <span className="text-[9px] font-extrabold tracking-wide uppercase text-sky-300">
                      {driveHud.roadBadge || 'MIASTO'}
                    </span>
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-white border-[1.5px] border-red-600 text-[8px] font-black text-slate-950 leading-none tabular-nums">
                      {driveHud.speedLimitKmh}
                    </span>
                  </button>
                )}
                {!mordLukHud && (
                  <button
                    type="button"
                    onClick={() => {
                      setCameraPanelOpen(false);
                      setSpeedLimitMenuOpen(false);
                      setDriveStyleMenuOpen(false);
                      setWeatherMenuOpen(false);
                      setScheduleMenuOpen(false);
                      setTransportMode('car');
                      setNavOpen(true);
                    }}
                    title="Wybierz nowy cel podróży GPS"
                    className="h-6 rounded-full px-2.5 inline-flex items-center gap-1 text-[10px] font-bold transition-all active:scale-[0.96] cursor-pointer whitespace-nowrap bg-[#0a0f18]/80 border border-sky-400/45 hover:border-sky-300 hover:bg-[#131c2b]/90 text-slate-100 backdrop-blur-md shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
                  >
                    <Navigation className="w-3 h-3 text-sky-400 shrink-0" />
                    <span>Nowy cel</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Floating Top-Left Pill: HARMONOGRAM DNIA (AUTO) + Interactive Auto-Praca Panel */}
        {!inPrison && !mordLukHud && !isCompactCockpitDriving && (
          <div className="pointer-events-none absolute top-2.5 left-2.5 z-25 flex flex-col items-start">
            <button
              type="button"
              onClick={() => {
                setScheduleMenuOpen((v) => !v);
                setWeatherMenuOpen(false);
              }}
              className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-bold tracking-wide uppercase transition-colors cursor-pointer ${
                autoWorkRunning ? 'text-emerald-300' : 'text-slate-200 hover:text-white'
              }`}
            >
              <Calendar className={`w-3.5 h-3.5 shrink-0 ${autoWorkRunning ? 'text-emerald-400' : 'text-sky-400'}`} />
              <span>
                {autoWorkRunning && autoWorkProgress
                  ? `AUTO-PRACA • ${autoWorkProgress.actionLabel}`
                  : 'HARMONOGRAM DNIA (AUTO)'}
              </span>
            </button>

            <AutoWorkSchedulePanel
              save={save}
              saveRef={saveRef}
              isOpen={scheduleMenuOpen}
              onClose={() => setScheduleMenuOpen(false)}
              onUpdateSave={onUpdateSave}
              onSetTimeSpeed={onSetTimeSpeed}
              autoWorkRunning={autoWorkRunning}
              onAutoWorkRunningChange={handleAutoWorkRunningChange}
              onLiveProgressChange={setAutoWorkProgress}
            />
          </div>
        )}

        {/* First-person Car Interior Cockpit Overlay (Steering wheel, hood, live mirrors, wipers) when Cockpit 3D or MORD Exam is active */}
        {!inPrison && (Boolean(mordLukHud) || (isDrivingMode && activeOwnedCar && sceneryCameraMode === 'cockpit_3d')) && (() => {
          if (mordLukHud) {
            const examSpeed = mordLukHud.speedKmh;
            const examRpm = mordLukHud.reversing
              ? 1450 + Math.min(2600, examSpeed * 95)
              : 850 + Math.min(4800, examSpeed * 82);
            const examGear = mordLukHud.reversing
              ? 'R'
              : examSpeed < 2
                ? 'N'
                : examSpeed < 18
                  ? '1'
                  : examSpeed < 34
                    ? '2'
                    : '3';
            return (
              <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
                <DriverCockpitOverlay
                  car={mordLukHud.examVehicle}
                  cockpit3DLayout
                  cameraViewMode="cockpit"
                  cameraZoom={vehicleCamSettings.zoom}
                  cameraHeightOffset={vehicleCamSettings.heightOffset}
                  cameraDistOffset={vehicleCamSettings.distanceOffset}
                  cameraPitchDeg={vehicleCamSettings.pitchDeg}
                  speedKmh={examSpeed}
                  rpm={examRpm}
                  maxRpm={6500}
                  gear={examGear}
                  steerAngleDeg={mordLukHud.steerDeg}
                  driveMode="normal"
                  roadType="city"
                  destinationLabel={
                    mordLukHud.stage === 'city_route'
                      ? mordLukHud.routeWaypointLabel
                      : 'Plac Manewrowy WORD'
                  }
                  distanceKm={mordLukHud.examVehicle.mileageKm ?? 18420}
                  remainingKm={
                    mordLukHud.stage === 'city_route'
                      ? Math.max(0.05, Math.round((mordLukHud.distanceToCheckpointM / 1000) * 100) / 100)
                      : null
                  }
                  fuelLitersUsed={0}
                  fuelPct={100}
                  engineTempC={90}
                  gearbox={mordLukHud.reversing ? 'R' : 'D'}
                  headlightsMode="low"
                  braking={mordLukHud.braking}
                  gasPressed={mordLukHud.gasPressed}
                  speedLimitKmh={
                    mordLukHud.stage === 'city_route' ? mordLukHud.routeLimitKmh : 30
                  }
                  isNight={currentLighting.phase !== 'day'}
                  wiperMode={wiperMode}
                  rainIntensity={currentWeather.rainIntensity}
                  snowIntensity={currentWeather.snowIntensity}
                  engineRunning={true}
                  leftMirrorCanvasRef={leftMirrorCanvasRef}
                  centerMirrorCanvasRef={centerMirrorCanvasRef}
                  rightMirrorCanvasRef={rightMirrorCanvasRef}
                  isMordExam={true}
                />
              </div>
            );
          }

          if (!activeOwnedCar) return null;
          const curBrandMode =
            brandSystem.modes.find((m) => m.id === activeModeId) || brandSystem.modes[0];
          const adas = getCarAdasCapabilities(activeOwnedCar);
          const badgeUpper = (driveHud.roadBadge || '').toUpperCase();
          const cockpitRoadType: PolishRoadType =
            badgeUpper.startsWith('A') || badgeUpper.startsWith('S')
              ? 'highway'
              : badgeUpper.startsWith('DK') || badgeUpper.startsWith('DW')
                ? 'national'
                : badgeUpper.includes('WIEŚ') || !driveHud.inBuiltUpArea
                  ? 'village'
                  : 'city';
          const mappedDriveStyle: 'eco' | 'normal' | 'sport' =
            curBrandMode?.style === 'eco' || curBrandMode?.style === 'sport'
              ? curBrandMode.style
              : 'normal';
          return (
            <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
              <DriverCockpitOverlay
                car={activeOwnedCar}
                cockpit3DLayout
                cameraViewMode={vehicleCamSettings.viewMode}
                cameraZoom={vehicleCamSettings.zoom}
                cameraHeightOffset={vehicleCamSettings.heightOffset}
                cameraDistOffset={vehicleCamSettings.distanceOffset}
                cameraPitchDeg={vehicleCamSettings.pitchDeg}
                speedKmh={driveHud.speedKmh}
                rpm={driveHud.rpm}
                maxRpm={brandSystem.maxRpm}
                gear={driveHud.gearLabel}
                steerAngleDeg={driveHud.steerDeg}
                driveMode={mappedDriveStyle}
                roadType={cockpitRoadType}
                destinationLabel={driveHud.destLabel || driveHud.streetName}
                distanceKm={activeOwnedCar.mileageKm ?? 0}
                remainingKm={null}
                fuelLitersUsed={0}
                fuelPct={activeOwnedCar.fuelPct ?? 100}
                engineTempC={engineTempHud}
                gearbox={gearbox}
                onSelectGearbox={(g) => {
                  carEngineAudio.unlockFromGesture();
                  gearboxRef.current = g;
                  setGearbox(g);
                }}
                headlightsMode={headlightsMode}
                onCycleHeadlights={() => {
                  const order: Array<'off' | 'drl' | 'low'> = adas.hasAutoLights
                    ? ['drl', 'low']
                    : ['off', 'drl', 'low'];
                  const curIdx = order.indexOf(headlightsMode);
                  const nextMode = order[(curIdx === -1 ? 0 : curIdx + 1) % order.length];
                  headlightsModeRef.current = nextMode;
                  setHeadlightsMode(nextMode);
                }}
                braking={driveHud.braking || driveHud.gear === 'P' || gearbox === 'P'}
                gasPressed={keysRef.current.up}
                speedLimitKmh={driveHud.speedLimitKmh}
                isNight={currentLighting.phase !== 'day'}
                bsmLeft={driveHud.bsmLeft}
                bsmRight={driveHud.bsmRight}
                fotoradarAheadM={driveHud.fotoradarAheadM}
                hasDriveModes={brandSystem.hasDriveModes}
                brandModeLabel={
                  brandSystem.hasDriveModes
                    ? `${brandSystem.systemName}: ${curBrandMode?.label || 'Normal'}`
                    : undefined
                }
                ambientHexOverride={brandSystem.hasDriveModes ? curBrandMode?.accentHex : null}
                exhaustFlapsOpen={exhaustFlapsOpen}
                engineRunning={engineRunning}
                wiperMode={wiperMode}
                rainIntensity={currentWeather.rainIntensity}
                snowIntensity={currentWeather.snowIntensity}
                policeBehind={driveHud.policeBehind || driveHud.patrolNearby}
                onToggleEngine={handleToggleEngineLive}
                onOpenInfotainment={() => setInfotainmentOpen(true)}
                leftMirrorCanvasRef={leftMirrorCanvasRef}
                centerMirrorCanvasRef={centerMirrorCanvasRef}
                rightMirrorCanvasRef={rightMirrorCanvasRef}
                customCockpitPhotoUrl={(() => {
                  void sceneryPhotosRev;
                  const cfg =
                    save.customVehicleScenery?.[activeOwnedCar.id] ??
                    (activeOwnedCar.parentsVehicleId
                      ? save.customVehicleScenery?.[activeOwnedCar.parentsVehicleId]
                      : undefined);
                  if (!cfg?.cockpitApplied) return null;
                  const media =
                    getCachedVehicleSceneryMedia(activeOwnedCar.id) ??
                    (activeOwnedCar.parentsVehicleId
                      ? getCachedVehicleSceneryMedia(activeOwnedCar.parentsVehicleId)
                      : undefined);
                  return media?.cockpitDataUrl ?? null;
                })()}
              />
            </div>
          );
        })()}

        {/* Floating Top Car Speedometer & Tachometer Cluster (Hidden in cockpit view because dashboard gauges are visible; ultra-compact pill in hood/exterior) */}
        {!inPrison && !mordLukHud && isDrivingMode && activeOwnedCar && (sceneryCameraMode !== 'cockpit_3d' || vehicleCamSettings.viewMode !== 'cockpit' || driveHud.nonHomologatedOnPublicRoad) && (() => {
          const isDarkOutside = currentLighting.phase !== 'day';
          const lightsMissingViolation =
            (driveHud.inTunnel && headlightsMode !== 'low') ||
            (isDarkOutside && headlightsMode !== 'low') ||
            (!driveHud.inTunnel && !isDarkOutside && headlightsMode === 'off');
          const curBrandMode =
            brandSystem.modes.find((m) => m.id === activeModeId) || brandSystem.modes[0];
          const showCompactPill = sceneryCameraMode === 'cockpit_3d' && vehicleCamSettings.viewMode !== 'cockpit';
          return (
            <div
              className={`pointer-events-none absolute z-26 flex flex-col items-center ${
                sceneryCameraMode === 'cockpit_3d'
                  ? 'top-1.5 left-1/2 -translate-x-1/2 justify-center'
                  : 'top-10 md:top-2 left-1/2 -translate-x-1/2 justify-center'
              }`}
            >
              {(sceneryCameraMode !== 'cockpit_3d' || showCompactPill) && (
                <TopCarSpeedometerCluster
                  car={activeOwnedCar}
                  compactPillOnly={showCompactPill}
                  speedKmh={driveHud.speedKmh}
                  rpm={driveHud.rpm}
                  maxRpm={brandSystem.maxRpm}
                  gearbox={gearbox}
                  activeGearLabel={driveHud.gearLabel}
                  engineRunning={engineRunning}
                  fuelPct={activeOwnedCar.fuelPct ?? 100}
                  engineTempC={engineTempHud}
                  speedLimitKmh={driveHud.speedLimitKmh}
                  headlightsMode={headlightsMode}
                  lightsMissingViolation={lightsMissingViolation}
                  activeModeLabel={brandSystem.hasDriveModes ? curBrandMode?.label : undefined}
                  activeModeAccentHex={brandSystem.hasDriveModes ? curBrandMode?.accentHex : undefined}
                  roadBadge={driveHud.roadBadge}
                  engineAudioMuted={engineAudioMuted}
                  onToggleEngineAudio={handleToggleEngineAudio}
                  onClickSpeedLimit={() => {
                    setSpeedLimitMenuOpen((o) => !o);
                    setDriveStyleMenuOpen(false);
                  }}
                  selectedSpeedPresetKmh={customSpeedLimitKmh}
                  onSelectSpeedPreset={(v) => {
                    setCustomSpeedLimitKmh(v);
                    if (v !== null) setSpeedLimitInput(String(v));
                  }}
                />
              )}
              {driveHud.nonHomologatedOnPublicRoad && (
                <div className="mt-1 rounded-lg border border-red-400/80 bg-red-950/92 px-2.5 py-0.5 text-[10px] font-bold text-red-100 shadow-lg">
                  ⚠️ Brak homologacji na drodze publicznej — ryzyko mandatu! (Zjedź w teren)
                </div>
              )}
            </div>
          );
        })()}

        {/* Top-Right Backgroundless White Top-Down Vehicle & Selectable Seats Icon (Hidden in 3D cockpit view to keep windshield clear) */}
        {!inPrison && !mordLukHud && !navOpen && !worldMapModalOpen && !anyModalOpenRef.current && !(isDrivingMode && sceneryCameraMode === 'cockpit_3d') && (() => {
          type TopRightSeatHudProps = {
            selectedSeat: VehicleSeatId | null;
            onSelectSeat: (seat: VehicleSeatId) => void;
            seatsCount?: number;
            doorsCount?: number;
            carClass?: LiveCarClass;
            vehicleKind?: LiveTrafficVehicleKind;
            allowDriverSeat: boolean;
            driverLabel?: string;
          };

          let seatHud: TopRightSeatHudProps | null = null;

          if (isDrivingMode && activeOwnedCar) {
            const metrics = getOwnedCarSeatMetrics(activeOwnedCar);
            seatHud = {
              selectedSeat: 'driver',
              onSelectSeat: (seat) => {
                if (seat !== 'driver') handleSwitchFromDriverToPassengerSeat(seat);
              },
              seatsCount: metrics.seatsCount,
              doorsCount: metrics.doorsCount,
              carClass: getCarClassFromBody(activeOwnedCar.config.bodyType),
              vehicleKind:
                activeOwnedCar.isTruckCatC || activeOwnedCar.config?.isTruckCatC
                  ? 'semi_truck'
                  : undefined,
              allowDriverSeat: true,
              driverLabel: 'Kierowca (Ty)',
            };
          } else if (charModeHud === 'car_passenger' && passengerCarContext) {
            seatHud = {
              selectedSeat: currentSeatId,
              onSelectSeat: handleSwitchSeatWhileInVehicle,
              seatsCount: passengerCarContext.seatsCount,
              doorsCount: passengerCarContext.doorsCount,
              carClass: passengerCarContext.carClass,
              vehicleKind: passengerCarContext.vehicleKind,
              allowDriverSeat: passengerCarContext.canTakeDriverSeat,
              driverLabel:
                passengerCarContext.kind === 'own_car' ? 'Kierowca (Ty)' : 'Właściciel auta',
            };
          } else if (charModeHud === 'in_uber') {
            seatHud = {
              selectedSeat: uberSelectedSeat,
              onSelectSeat: handleSwitchSeatWhileInVehicle,
              seatsCount: 5,
              doorsCount: 5,
              carClass: 'sedan',
              allowDriverSeat: false,
              driverLabel: 'Kierowca Ubera',
            };
          } else if (nearOwnCar && activeOwnedCar && !isDrivingMode && charModeHud !== 'car_passenger') {
            const metrics = getOwnedCarSeatMetrics(activeOwnedCar);
            seatHud = {
              selectedSeat: null,
              onSelectSeat: handleBoardOwnCarAsPassenger,
              seatsCount: metrics.seatsCount,
              doorsCount: metrics.doorsCount,
              carClass: getCarClassFromBody(activeOwnedCar.config.bodyType),
              vehicleKind:
                activeOwnedCar.isTruckCatC || activeOwnedCar.config?.isTruckCatC
                  ? 'semi_truck'
                  : undefined,
              allowDriverSeat: true,
              driverLabel: 'Kierowca',
            };
          } else if (
            !isDrivingMode &&
            charModeHud === 'free_roam' &&
            !activeCarjackingScene &&
            !activeForcedRide &&
            nearbyTrafficCar &&
            (nearbyTrafficCar.abandonedForPlayer ||
              nearbyTrafficCar.standingKind === 'idling_unattended' ||
              nearbyTrafficCar.speed <= 26)
          ) {
            const m = getTrafficCarSeatMetrics(nearbyTrafficCar);
            seatHud = {
              selectedSeat: null,
              onSelectSeat: (seat) => handleBoardTrafficCarAsPassenger(nearbyTrafficCar, seat),
              seatsCount: m.seatsCount,
              doorsCount: m.doorsCount,
              carClass: nearbyTrafficCar.carClass,
              vehicleKind: nearbyTrafficCar.vehicleKind,
              allowDriverSeat: Boolean(
                nearbyTrafficCar.abandonedForPlayer ||
                  nearbyTrafficCar.standingKind === 'idling_unattended'
              ),
              driverLabel:
                nearbyTrafficCar.standingKind === 'idling_unattended'
                  ? 'Pociągnij za klamkę'
                  : 'Kierowca',
            };
          }

          if (!seatHud) return null;

          const topOffsetClass =
            isDrivingMode && sceneryCameraMode === 'cockpit_3d'
              ? 'top-[62px] md:top-[52px]'
              : 'top-2.5';

          return (
            <div
              className={`pointer-events-auto absolute ${topOffsetClass} right-2.5 z-30 bg-transparent`}
            >
              <VehicleSeatPicker
                selectedSeat={seatHud.selectedSeat}
                onSelectSeat={seatHud.onSelectSeat}
                seatsCount={seatHud.seatsCount}
                doorsCount={seatHud.doorsCount}
                carClass={seatHud.carClass}
                vehicleKind={seatHud.vehicleKind}
                allowDriverSeat={seatHud.allowDriverSeat}
                driverLabel={seatHud.driverLabel}
              />
            </div>
          );
        })()}

        {/* Top Minimal Speed Check & Radar / Patrol Floating Badges (Positioned cleanly at the top) */}
        {!inPrison && !mordLukHud && isDrivingMode && activeOwnedCar && (visiblePoliceRadarWarning || driveHud.patrolNearby || (driveHud.fotoradarAheadM !== null && driveHud.fotoradarAheadM <= 300)) && (
          <div className="pointer-events-none absolute top-1.5 sm:top-2 left-1/2 -translate-x-1/2 z-35 flex items-center justify-center gap-1.5 max-w-[92vw]">
            {visiblePoliceRadarWarning && (
              <div className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-rose-950/90 border border-rose-500/60 px-2 py-0.5 text-[9.5px] font-bold text-rose-100 shadow backdrop-blur-xs">
                <Siren className="w-3 h-3 text-amber-300 shrink-0" />
                <span>Radar: {visiblePoliceRadarWarning.distMeters}m ({visiblePoliceRadarWarning.limitKmh} km/h)</span>
              </div>
            )}
            {driveHud.patrolNearby && !visiblePoliceRadarWarning && (
              <div className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-rose-950/90 border border-rose-500/50 px-2 py-0.5 text-[9.5px] font-bold text-rose-100 shadow backdrop-blur-xs">
                <Siren className="w-3 h-3 text-rose-400 shrink-0" />
                <span>Patrol (limit {driveHud.speedLimitKmh})</span>
              </div>
            )}
            {driveHud.fotoradarAheadM !== null && driveHud.fotoradarAheadM <= 300 && !visiblePoliceRadarWarning && (
              <div className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-amber-950/90 border border-amber-500/50 px-2 py-0.5 text-[9.5px] font-bold text-amber-100 shadow backdrop-blur-xs">
                <Camera className="w-3 h-3 text-amber-300 shrink-0" />
                <span>Fotoradar {Math.round(driveHud.fotoradarAheadM)}m</span>
              </div>
            )}
          </div>
        )}

        {/* Contextual Floating Alerts, Popovers (Speed Limit / Drive Style) & Toasts — Placed neatly below top pills */}
        <div
          className={`pointer-events-none absolute left-2.5 right-2.5 z-25 flex flex-col items-start gap-1.5 ${
            isCompactCockpitDriving
              ? 'top-10 sm:top-11 max-w-[320px]'
              : !mordLukHud && isDrivingMode && activeOwnedCar
                ? 'top-2 sm:top-2.5 max-w-[320px]'
                : 'top-14 sm:max-w-[380px]'
          }`}
        >
          {/* Speed Limit Picker Popover */}
          {isDrivingMode && activeOwnedCar && speedLimitMenuOpen && (
            <div className="pointer-events-auto w-[min(90vw,320px)] rounded-xl border border-white/[0.12] bg-[#0e121a]/96 p-3 shadow-[0_14px_36px_rgba(0,0,0,0.72)] space-y-2.5 backdrop-blur-xl">
              <div className="flex items-center justify-between text-[11px] font-bold text-white">
                <span>Prędkość jazdy / Ogranicznik (km/h)</span>
                <button
                  type="button"
                  onClick={() => setSpeedLimitMenuOpen(false)}
                  className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-white/[0.11] bg-[#161b25] text-slate-300 hover:bg-[#1e2533] hover:text-white cursor-pointer transition-all active:scale-[0.96]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1 rounded-lg bg-[#090c11] border border-white/[0.11] p-1">
                {[30, 50, 60, 70, 90, 120, 140].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => {
                      setCustomSpeedLimitKmh(v);
                      setSpeedLimitInput(String(v));
                      setSpeedLimitMenuOpen(false);
                    }}
                    className={`h-7 rounded-md border text-[10.5px] font-mono font-bold tabular-nums cursor-pointer transition-all active:scale-[0.96] ${
                      customSpeedLimitKmh === v
                        ? 'border-blue-400/80 bg-blue-600 text-white shadow-[0_0_8px_rgba(37,99,235,0.45)]'
                        : 'border-white/[0.09] bg-[#161b25] text-slate-200 hover:bg-[#1f2634]'
                    }`}
                  >
                    {v}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setCustomSpeedLimitKmh(null);
                    setSpeedLimitMenuOpen(false);
                  }}
                  className={`h-7 rounded-md border text-[10px] font-mono font-black uppercase cursor-pointer transition-all active:scale-[0.96] ${
                    customSpeedLimitKmh === null
                      ? 'border-amber-300/85 bg-amber-500 text-slate-950 shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                      : 'border-amber-400/30 bg-[#1a1e28] text-amber-200 hover:bg-[#242a38]'
                  }`}
                >
                  AUTO
                </button>
              </div>
              <input
                type="range"
                min={20}
                max={260}
                step={5}
                value={customSpeedLimitKmh ?? 140}
                onChange={(e) => {
                  const v = clamp(Number(e.target.value), 20, 260);
                  setCustomSpeedLimitKmh(v);
                  setSpeedLimitInput(String(v));
                }}
                className="w-full accent-blue-500 cursor-pointer"
                aria-label="Suwak prędkości jazdy km/h"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const nextV = clamp((customSpeedLimitKmh ?? 60) - 10, 20, 260);
                    setCustomSpeedLimitKmh(nextV);
                    setSpeedLimitInput(String(nextV));
                  }}
                  className="h-7 rounded-lg border border-white/[0.11] bg-[#161b25] hover:bg-[#1e2533] px-2.5 text-[10.5px] font-mono font-bold text-slate-200 cursor-pointer transition-all active:scale-[0.96]"
                >
                  -10
                </button>
                <input
                  type="number"
                  min={20}
                  max={260}
                  value={speedLimitInput}
                  onChange={(e) => setSpeedLimitInput(e.target.value)}
                  className="w-18 h-7 rounded-lg border border-white/[0.12] bg-[#090c11] px-2 text-xs font-mono text-white text-center tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => {
                    const nextV = clamp((customSpeedLimitKmh ?? 50) + 10, 20, 260);
                    setCustomSpeedLimitKmh(nextV);
                    setSpeedLimitInput(String(nextV));
                  }}
                  className="h-7 rounded-lg border border-white/[0.11] bg-[#161b25] hover:bg-[#1e2533] px-2.5 text-[10.5px] font-mono font-bold text-slate-200 cursor-pointer transition-all active:scale-[0.96]"
                >
                  +10
                </button>
                <span className="text-[10px] text-slate-400">km/h</span>
                <button
                  type="button"
                  onClick={() => {
                    const parsed = Number(speedLimitInput);
                    if (Number.isFinite(parsed)) {
                      const clamped = clamp(Math.round(parsed), 20, 260);
                      setCustomSpeedLimitKmh(clamped);
                      setSpeedLimitInput(String(clamped));
                    }
                    setSpeedLimitMenuOpen(false);
                  }}
                  className="ml-auto h-7 rounded-lg border border-blue-400/60 bg-blue-600 hover:bg-blue-500 px-3 text-[10.5px] font-bold text-white cursor-pointer transition-all active:scale-[0.96]"
                >
                  Ustaw
                </button>
              </div>
            </div>
          )}

          {/* Driving Style Picker Popover */}
          {isDrivingMode && activeOwnedCar && driveStyleMenuOpen && (
            <div className="pointer-events-auto w-[min(90vw,320px)] rounded-xl border border-white/[0.12] bg-[#0e121a]/96 p-3 shadow-[0_14px_36px_rgba(0,0,0,0.72)] space-y-2 backdrop-blur-xl">
              <div className="flex items-center justify-between text-[11px] font-bold text-white">
                <span>Wybierz sposób jazdy</span>
                <button
                  type="button"
                  onClick={() => setDriveStyleMenuOpen(false)}
                  className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-white/[0.11] bg-[#161b25] text-slate-300 hover:bg-[#1e2533] hover:text-white cursor-pointer transition-all active:scale-[0.96]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['calm', 'normal', 'nervous', 'aggressive'] as EditableDriveStyle[]).map((styleId) => {
                  const spec = DRIVE_STYLE_SPECS[styleId];
                  const active = drivingStyle === styleId;
                  return (
                    <button
                      key={styleId}
                      type="button"
                      onClick={() => {
                        setDrivingStyle(styleId);
                        drivingStyleRef.current = styleId;
                        setDriveStyleMenuOpen(false);
                        showToast('ok', `${spec.icon} Styl jazdy: ${spec.label} (${spec.shortDesc})`);
                      }}
                      className={`rounded-lg border p-2 text-left transition-all cursor-pointer active:scale-[0.96] ${
                        active
                          ? styleId === 'calm'
                            ? 'border-emerald-400/70 bg-[#11221b] text-white'
                            : styleId === 'nervous'
                              ? 'border-amber-400/70 bg-[#261d10] text-white'
                              : styleId === 'aggressive'
                                ? 'border-rose-400/70 bg-[#2a1219] text-white'
                                : 'border-blue-400/70 bg-[#142238] text-white'
                          : 'border-white/[0.1] bg-[#161b25] text-slate-200 hover:bg-[#1e2533]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span>
                          {spec.icon} {spec.label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[9px] leading-tight text-slate-300/90">
                        {spec.shortDesc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Driving Safety / Radar / Lights Alerts */}
          {isDrivingMode && activeOwnedCar && (() => {
            const isDarkOutside = currentLighting.phase !== 'day';
            const lightsMissingViolation =
              (driveHud.inTunnel && headlightsMode !== 'low') ||
              (isDarkOutside && headlightsMode !== 'low') ||
              (!driveHud.inTunnel && !isDarkOutside && headlightsMode === 'off');
            return (
              <>
                {driveHud.inTunnel && (
                  <div
                    className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[10px] font-bold shadow-lg border backdrop-blur-sm ${
                      headlightsMode === 'low'
                        ? 'bg-sky-950/90 border-sky-500/60 text-sky-100'
                        : 'bg-rose-950/95 border-rose-500/80 text-rose-100 animate-pulse'
                    }`}
                  >
                    <Lightbulb className="w-3 h-3 shrink-0" />
                    <span>
                      {headlightsMode === 'low'
                        ? '🚇 Tunel Miejski — światła mijania OK'
                        : '🚇 WJECHAŁEŚ DO TUNELU! Włącz światła MIJANIA (200 zł / 6 pkt)!'}
                    </span>
                  </div>
                )}

                {!driveHud.inTunnel && lightsMissingViolation && (
                  <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg bg-amber-950/92 border border-amber-500/70 px-2.5 py-1 text-[10px] font-bold text-amber-100 shadow-lg backdrop-blur-sm">
                    <Lightbulb className="w-3 h-3 text-amber-300 shrink-0" />
                    <span>
                      {isDarkOutside
                        ? '🌙 Zmierzch/Noc bez świateł mijania — mandat 300 zł + 6 pkt!'
                        : '☀️ Dzień bez świateł (DRL/mijania) — mandat 100 zł + 2 pkt!'}
                    </span>
                  </div>
                )}

                {(emergencyPullOverActive || adasAlertBanner) && (
                  <div
                    className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[10px] font-bold shadow-lg border ${
                      emergencyPullOverActive || adasAlertBanner?.tone === 'crit'
                        ? 'bg-rose-950/95 border-rose-500 text-rose-100 animate-pulse'
                        : 'bg-amber-950/92 border-amber-400/70 text-amber-100'
                    }`}
                  >
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                    <span>
                      {adasAlertBanner?.text ??
                        '🚨 Zjazd awaryjny na pobocze — odpocznij lub wypij kawę z Plecaka!'}
                    </span>
                    {!emergencyPullOverActive && (
                      <button
                        type="button"
                        onClick={() => setAdasAlertBanner(null)}
                        className="ml-1 text-slate-300 hover:text-white cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                )}

              </>
            );
          })()}

          {activeAlarmBanner && (
            <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg bg-rose-950/92 border border-rose-500/60 px-2.5 py-1 text-[10px] font-semibold text-rose-200 animate-pulse">
              <ShieldAlert className="w-3 h-3 text-rose-400 shrink-0" />
              <span>ALARM! Odejdź od auta lub wróć do domu!</span>
            </div>
          )}

          {!inPrison && legalState.status === 'POSZUKIWANY' && characterLocation === 'outside' && (
            <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg bg-orange-950/92 border border-orange-500/60 px-2.5 py-1 text-[10px] font-semibold text-orange-200">
              <Siren className="w-3 h-3 text-orange-400 shrink-0 animate-pulse" />
              <span>POSZUKIWANY! Patrol policji może Cię zatrzymać!</span>
            </div>
          )}

          {activeHidingAlley && !inPrison && (
            <div className="pointer-events-auto inline-flex items-center gap-1 rounded-lg border border-emerald-400/70 bg-emerald-950/92 px-2.5 py-1 text-[10px] font-bold text-emerald-200 shadow">
              <span>🛡️ UKRYTY ({activeHidingAlley.name})</span>
            </div>
          )}

          {inCasinoCctvZone && !inPrison && (
            <div className="pointer-events-auto inline-flex items-center gap-1 rounded-lg border border-rose-500/85 bg-rose-950/92 px-2.5 py-1 text-[10px] font-black text-rose-100 shadow">
              <Eye className="w-3 h-3 text-rose-400 shrink-0 animate-pulse" />
              <span>
                {isCasinoNightVipWindow(save.currentTimeMinutes)
                  ? '📹 KASYNO ROYAL · 12 CCTV · NOCNE VIP (00:00–03:00)'
                  : '📹 KASYNO ROYAL · 12 CCTV (VIP: 00:00–03:00)'}
              </span>
            </div>
          )}

          {!navOpen && !inPrison && (toast || happinessNotice) && (
            <div className="flex flex-col items-start gap-1.5 max-w-[min(86vw,310px)]">
              {toast && (
                <div
                  className={`pointer-events-auto flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium shadow-xl backdrop-blur ${
                    toast.type === 'ok'
                      ? 'border-emerald-500/50 bg-[#122e27]/95 text-emerald-100'
                      : 'border-rose-500/50 bg-[#3a161e]/95 text-rose-100'
                  }`}
                >
                  <span className="leading-snug">{toast.text}</span>
                  <button
                    type="button"
                    onClick={() => setToast(null)}
                    aria-label="Zamknij powiadomienie"
                    className="shrink-0 opacity-75 hover:opacity-100 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              {happinessNotice && (
                <button
                  type="button"
                  onClick={() => onDismissHappinessNotice?.()}
                  className={`pointer-events-auto w-full text-left rounded-xl border px-3 py-2 shadow-xl backdrop-blur cursor-pointer ${
                    happinessNotice.tone === 'synthetic'
                      ? 'border-fuchsia-400/70 bg-fuchsia-950/92 text-fuchsia-100'
                      : happinessNotice.tone === 'positive'
                        ? 'border-emerald-400/70 bg-[#122e27]/95 text-emerald-100'
                        : 'border-rose-400/70 bg-[#3a161e]/95 text-rose-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
                    <span>
                      {happinessNotice.stageEmoji}{' '}
                      {happinessNotice.delta >= 0
                        ? `+${happinessNotice.delta}%`
                        : `${happinessNotice.delta}%`}{' '}
                      Szczęścia
                    </span>
                    <span className="font-mono text-[10px] tabular-nums opacity-90">
                      {happinessNotice.newValue}% · {happinessNotice.stageLabel}
                    </span>
                  </div>
                  <p className="text-[10px] opacity-90 mt-0.5 leading-snug">
                    {happinessNotice.reason}
                  </p>
                </button>
              )}
            </div>
          )}
        </div>

      {/* Pre-Trial Detention (Areszt Śledczy) OR Zakład Karny Behavior & Inmates Panel */}
      {inPrison && pretrialDetention ? (
        <PretrialDetentionCard
          save={save}
          pretrial={pretrialDetention}
          onUpdateSave={onUpdateSave}
          onAdvanceTime={onAdvanceTime}
          onOpenMSad={onOpenMSad}
          onToast={showToast}
        />
      ) : inPrison && prisonSentence ? (
        <PrisonPanel
          save={save}
          prisonSentence={prisonSentence}
          onUpdateSave={onUpdateSave}
          onAdvanceTime={onAdvanceTime}
          onSelectInmate={(id) => setSelectedInmateId(id)}
          onToast={showToast}
          activeTab={prisonTab}
          onChangeTab={setPrisonTab}
        />
      ) : null}

      {/* Active Prison Pass HUD Banner (Przepustka więzienna — powrót terminowy) */}
      {!inPrison && activePrisonPass && !save.legal?.activeHeavyArrestProcedure && (
        <div
          className={`pointer-events-auto absolute ${
            !mordLukHud && isDrivingMode && activeOwnedCar
              ? 'top-[132px] md:top-[104px]'
              : 'top-14'
          } left-1/2 -translate-x-1/2 z-25 w-[min(94vw,470px)] rounded-2xl border border-amber-400/70 bg-slate-950/92 backdrop-blur px-3.5 py-2.5 text-white shadow-2xl flex flex-wrap items-center justify-between gap-2`}
        >
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold text-amber-300 flex items-center gap-1.5">
              <span>🪪 PRZEPUSTKA WIĘZIENNA</span>
              <span className="font-mono text-amber-100">
                · Pozostało: {formatLegalRemainingTime(activePrisonPass.returnDeadlineTotalMinutes ?? 0)}
              </span>
            </p>
            <p className="text-[10px] text-slate-300 truncate">
              Termin powrotu: <strong>{activePrisonPass.returnDeadlineDate}</strong> · Niepowrót = +30 dni (art. 242 § 2 KK)
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const res = returnFromPrisonPass(save);
              onUpdateSave(res.nextState);
              playLiveSfx('success');
              showToast('ok', res.message);
            }}
            className="shrink-0 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 px-3 py-1.5 text-[11px] font-black cursor-pointer"
          >
            🏛️ Wróć do Zakładu Karnego
          </button>
        </div>
      )}

      {/* Active Electronic Monitoring (Bransoletka SDE) Live Curfew HUD */}
      {!inPrison && activeSde && !save.legal?.activeHeavyArrestProcedure && (() => {
        const minDay = ((Math.floor(save.currentTimeMinutes) % 1440) + 1440) % 1440;
        const hourNow = minDay / 60;
        const inAllowedHours =
          hourNow >= activeSde.allowedStartHour && hourNow < activeSde.allowedEndHour;
        const breachingCurfew = !inAllowedHours && !isInsideOwnHomeNow;
        const sh = String(activeSde.allowedStartHour).padStart(2, '0');
        const eh = String(activeSde.allowedEndHour).padStart(2, '0');

        return (
          <div
            className={`pointer-events-auto absolute ${
              !mordLukHud && isDrivingMode && activeOwnedCar
                ? activePrisonPass
                  ? 'top-[190px] md:top-[162px]'
                  : 'top-[132px] md:top-[104px]'
                : activePrisonPass
                  ? 'top-28'
                  : 'top-14'
            } left-1/2 -translate-x-1/2 z-25 w-[min(94vw,470px)] rounded-2xl border backdrop-blur px-3.5 py-2 text-white shadow-2xl space-y-1 ${
              breachingCurfew
                ? 'border-rose-500 bg-rose-950/95 animate-pulse'
                : 'border-cyan-400/60 bg-slate-950/90'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className={`font-extrabold ${breachingCurfew ? 'text-rose-200' : 'text-cyan-300'}`}>
                📡 DOZÓR ELEKTRONICZNY (SDE) · Wyjścia {sh}:00–{eh}:00
              </span>
              <span className="font-mono text-[10.5px] font-bold text-slate-200 shrink-0">
                {formatLegalRemainingTime(activeSde.remainingMinutes)} · Naruszenia: {activeSde.violationsCount}/2
              </span>
            </div>
            <p className={`text-[10px] leading-snug ${breachingCurfew ? 'text-rose-100 font-bold' : 'text-slate-300'}`}>
              {breachingCurfew
                ? '🚨 POZA DOMEM W GODZINACH DOZORU! Natychmiast wróć do swojego mieszkania, inaczej Sąd Penitencjarny uchyli bransoletkę i skieruje Cię do więzienia!'
                : isInsideOwnHomeNow
                  ? '✅ Sygnał stacjonarny prawidłowy — przebywasz w miejscu zamieszkania.'
                  : `✅ Przebywasz poza domem w dozwolonych godzinach (${sh}:00–${eh}:00). Pamiętaj wrócić przed ${eh}:00.`}
            </p>
          </div>
        );
      })()}

      {/* Fallback Feedback Stack when Navigation or Prison panel occupies top space */}
      {(navOpen || inPrison) && (toast || happinessNotice) && (
        <div
          className={`pointer-events-none absolute left-3 z-35 flex flex-col items-start gap-1.5 max-w-[min(82vw,310px)] ${
            isDrivingMode ? 'bottom-[194px]' : 'bottom-[128px] sm:bottom-5'
          }`}
        >
          {toast && (
            <div
              className={`pointer-events-auto flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium shadow-xl backdrop-blur ${
                toast.type === 'ok'
                  ? 'border-emerald-500/50 bg-emerald-950/92 text-emerald-100'
                  : 'border-rose-500/50 bg-rose-950/92 text-rose-100'
              }`}
            >
              <span className="leading-snug">{toast.text}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Zamknij powiadomienie"
                className="shrink-0 opacity-75 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {happinessNotice && (
            <button
              type="button"
              onClick={() => onDismissHappinessNotice?.()}
              className={`pointer-events-auto w-full text-left rounded-xl border px-3 py-2 shadow-xl backdrop-blur cursor-pointer ${
                happinessNotice.tone === 'synthetic'
                  ? 'border-fuchsia-400/70 bg-fuchsia-950/92 text-fuchsia-100'
                  : happinessNotice.tone === 'positive'
                    ? 'border-emerald-400/70 bg-emerald-950/92 text-emerald-100'
                    : 'border-rose-400/70 bg-rose-950/92 text-rose-100'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
                <span>
                  {happinessNotice.stageEmoji}{' '}
                  {happinessNotice.delta >= 0
                    ? `+${happinessNotice.delta}%`
                    : `${happinessNotice.delta}%`}{' '}
                  Szczęścia
                </span>
                <span className="font-mono text-[10px] tabular-nums opacity-90">
                  {happinessNotice.newValue}%
                </span>
              </div>
              <p className="text-[10px] opacity-90 mt-0.5 leading-snug">
                {happinessNotice.reason}
              </p>
            </button>
          )}
        </div>
      )}

      {/* NAVIGATION & 3-MODE TRANSPORT PANEL (PIESZO / UBER / WŁASNY POJAZD) */}
      {navOpen && !inPrison && (
        <div className="pointer-events-auto fixed top-[78px] right-3 z-[60] w-[min(94vw,380px)] max-h-[calc(100vh-11rem)] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md p-4 text-slate-900 dark:text-slate-100 shadow-2xl space-y-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-sky-500 dark:text-sky-400" />
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Nawigacja i środek transportu
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setNavOpen(false)}
              className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Destination Picker */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Wybierz cel podróży
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {getResolvedLiveLocations(save).map((loc: LiveLocationSpec) => {
                const active = selectedTarget?.id === loc.id;
                const dealerApps = (save.carLoanApplications || []).filter(
                  (a) => a.dealershipId === loc.id
                );
                const hasApprovedLoan = dealerApps.some((a) => a.status === 'approved');
                const hasPendingLoan = !hasApprovedLoan && dealerApps.some((a) => a.status === 'pending');
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() =>
                      setSelectedTarget({
                        id: loc.id,
                        label: loc.name,
                        walkPoint: loc.walkPoint,
                        curbPoint: loc.curbPoint,
                        carParkSpot: loc.carParkSpot,
                      })
                    }
                    className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-semibold transition-colors truncate cursor-pointer flex items-center justify-between gap-1 ${
                      active
                        ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/20 text-sky-900 dark:text-white'
                        : hasApprovedLoan
                          ? 'border-emerald-500/70 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200 hover:border-emerald-400'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <span className="truncate">
                      {loc.category === 'home'
                        ? '🏠 '
                        : loc.id === 'real_estate'
                          ? '🏢 '
                          : loc.id === 'zabka' ||
                              loc.id === 'zabka_home' ||
                              loc.id === 'zabka_osiedle' ||
                              loc.id === 'zabka_bulwar' ||
                              loc.id === 'zabka_wschod'
                            ? '🛒 '
                            : loc.id === 'gas_station'
                              ? '⛽ '
                              : loc.id === 'casino_royal'
                                ? '🎰 '
                                : loc.id === 'nbp_bank'
                                  ? '🏛️ '
                                  : loc.id === 'hospital'
                                    ? '🏥 '
                                    : loc.id === 'police_station'
                                      ? '🚔 '
                                      : loc.id === 'pharmacy'
                                        ? '💊 '
                                        : loc.id === 'clinic'
                                          ? '🩺 '
                                          : loc.id === 'mops'
                                            ? '🏛️ '
                                            : loc.id === 'shelter'
                                              ? '🛏️ '
                                              : loc.id === 'restaurant_bistro' ||
                                          loc.id === 'restaurant_pizzeria' ||
                                          loc.id === 'restaurant_vip' ||
                                          loc.id === 'cafe_bulwar'
                                        ? '🍽️ '
                                        : loc.category === 'dealership'
                                          ? '🚘 '
                                          : ''}
                      {loc.shortName}
                    </span>
                    {hasApprovedLoan && (
                      <span className="shrink-0 rounded bg-emerald-500 px-1 py-0.5 text-[9px] font-bold text-slate-950">
                        Odbiór
                      </span>
                    )}
                    {hasPendingLoan && (
                      <span className="shrink-0 text-[9px] font-bold text-sky-400">mBank</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 10 Purchasable Commercial Business Plots (mBiznes) Quick GPS Picker */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  🏢 10 Obszarów Firmowych mBiznes (Kup i otwórz biznes)
                </p>
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  {save.business?.ownedPlots.length || 0}/10
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {BUSINESS_PLOTS_CATALOG.map((bp) => {
                  const owned = save.business?.ownedPlots.find((o) => o.plotId === bp.id);
                  const ind = owned?.industryId ? getBusinessIndustryById(owned.industryId) : null;
                  const targetLabel = `🏢 ${bp.name} (${bp.district})`;
                  const active = selectedTarget?.label === targetLabel;
                  return (
                    <button
                      key={bp.id}
                      type="button"
                      onClick={() =>
                        setSelectedTarget({
                          id: 'custom',
                          label: targetLabel,
                          walkPoint: bp.walkPoint,
                          curbPoint: bp.curbPoint,
                          carParkSpot: bp.carParkSpot,
                        })
                      }
                      className={`rounded-lg border px-2 py-1.5 text-left text-[11px] font-semibold transition-colors truncate cursor-pointer flex items-center justify-between gap-1 ${
                        active
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-950 dark:text-white'
                          : owned
                            ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 hover:border-amber-500/60'
                      }`}
                    >
                      <span className="truncate">
                        {ind ? `${ind.emoji} ` : '🏗️ '}
                        {bp.shortName}
                      </span>
                      <span className="shrink-0 font-mono text-[9px] opacity-85">
                        {owned ? 'TWÓJ' : `${Math.round(bp.price / 1000)}k`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Out-of-Town Hideout quick button */}
            <button
              type="button"
              onClick={() => {
                setNavOpen(false);
                setOpenHideoutModal(true);
              }}
              className="w-full rounded-xl border border-amber-500/50 bg-amber-50 dark:bg-amber-950/35 hover:bg-amber-100 dark:hover:bg-amber-950/55 px-3 py-2 text-left text-[11px] font-bold text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <span>🏚️ Wyjazd do Dziupli poza miastem</span>
              <span className="font-mono text-[10px] opacity-85">
                {getHideoutState(save).ownedHideoutIds.length > 0
                  ? `${getHideoutState(save).storedCars.length}/${getHideoutTotalCapacity(save).carSlots} aut · ${formatPLN(getHideoutState(save).storedCash)}`
                  : 'Kup dziuplę'}
              </span>
            </button>
          </div>

          {/* 3-Way Transport Mode Switch */}
          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Środek transportu
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setTransportMode('walk')}
                className={`rounded-xl border p-2 text-center transition-colors cursor-pointer ${
                  transportMode === 'walk'
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-950 dark:text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <Footprints className="w-4 h-4 mx-auto mb-1 text-emerald-500 dark:text-emerald-400" />
                <span className="block text-[11px] font-bold">Pieszo</span>
                <span className="block text-[10px] font-mono text-emerald-700 dark:text-emerald-300">
                  0 zł
                </span>
              </button>

              <button
                type="button"
                onClick={() => setTransportMode('uber')}
                className={`rounded-xl border p-2 text-center transition-colors cursor-pointer ${
                  transportMode === 'uber'
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/20 text-sky-950 dark:text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <Car className="w-4 h-4 mx-auto mb-1 text-sky-500 dark:text-sky-400" />
                <span className="block text-[11px] font-bold">Uber</span>
                <span className="block text-[10px] font-mono text-sky-700 dark:text-sky-300 tabular-nums">
                  {estimatedUberFare} zł
                </span>
              </button>

              <button
                type="button"
                disabled={!hasOwnedCars}
                onClick={() => setTransportMode('car')}
                title={!hasOwnedCars ? 'Brak własnego pojazdu' : 'Jedź własnym autem'}
                className={`rounded-xl border p-2 text-center transition-colors ${
                  !hasOwnedCars
                    ? 'border-slate-200 dark:border-slate-800/60 bg-slate-100 dark:bg-slate-900/40 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-60'
                    : transportMode === 'car'
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-500/20 text-amber-950 dark:text-white cursor-pointer'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer'
                }`}
              >
                <Car className="w-4 h-4 mx-auto mb-1 text-amber-500 dark:text-amber-400" />
                <span className="block text-[11px] font-bold">Własne auto</span>
                <span className="block text-[9px] text-slate-500 dark:text-slate-400 truncate">
                  {hasOwnedCars ? `${usableOwnedCars.length} w garażu` : 'Brak pojazdu'}
                </span>
              </button>
            </div>

            {!hasOwnedCars && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Opcja „Własne auto” jest nieaktywna — <strong>Brak własnego pojazdu</strong>. Kup auto w jednym z 6 salonów na mapie!
              </p>
            )}
          </div>

          {/* Uber Payment Method Picker */}
          {transportMode === 'uber' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 p-2.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">Szacowana cena kursu:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatPLN(estimatedUberFare)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setUberPayMethod('bank')}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 font-semibold cursor-pointer ${
                    uberPayMethod === 'bank'
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/20 text-sky-900 dark:text-white'
                      : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  BLIK (Bank)
                </button>
                <button
                  type="button"
                  onClick={() => setUberPayMethod('cash')}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 font-semibold cursor-pointer ${
                    uberPayMethod === 'cash'
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-900 dark:text-white'
                      : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Banknote className="w-3.5 h-3.5" />
                  Gotówka
                </button>
              </div>
              <div className="flex justify-end pt-1">
                <VehicleSeatPicker
                  selectedSeat={uberSelectedSeat}
                  onSelectSeat={(seat) => {
                    if (seat !== 'driver') setUberSelectedSeat(seat);
                  }}
                  seatsCount={5}
                  doorsCount={5}
                  carClass="sedan"
                  allowDriverSeat={false}
                  driverLabel="Kierowca Ubera"
                  compact
                  tone="contrast"
                />
              </div>
            </div>
          )}

          {/* Own Vehicle Picker (if owning >= 1 car) */}
          {transportMode === 'car' && hasOwnedCars && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 p-2.5 space-y-2">
              {ageYears < 18 && (
                <div className="rounded-lg bg-amber-50 dark:bg-amber-500/15 border border-amber-400 dark:border-amber-500/40 px-2.5 py-1.5 text-[11px] text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Prowadzenie auta wymaga 18 lat (masz {ageYears}).
                </div>
              )}
              {activeDrivingBan && (
                <div className="rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-500 px-2.5 py-1.5 text-[11px] text-red-900 dark:text-red-200 space-y-0.5">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-red-600 dark:text-red-400" />
                    <span>🚫 AKTYWNY SĄDOWY ZAKAZ PROWADZENIA POJAZDÓW ({activeDrivingBan.caseNumber})</span>
                  </div>
                  <p className="text-[10px] text-red-800 dark:text-red-200/90">
                    Złamanie zakazu i jazda po alkoholu skutkuje <strong>OBOWIĄZKOWYM WIĘZIENIEM (6 mies. – 3 lata)</strong> bez możliwości zawieszenia!
                  </p>
                </div>
              )}
              {!save.hasDrivingLicense && !activeDrivingBan && (
                <div className="rounded-lg bg-amber-50 dark:bg-amber-500/15 border border-amber-400 dark:border-amber-500/45 px-2.5 py-1.5 text-[11px] text-amber-900 dark:text-amber-200 space-y-0.5">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span>⚠️ Brak prawa jazdy Kat. B — wysokie ryzyko kontroli i stresu</span>
                  </div>
                  <p className="text-[10px] text-amber-800/90 dark:text-amber-200/80">
                    Możesz wsiąść i jechać, ale rośnie stres za kierownicą. Ustaw w trasie preset{' '}
                    <strong>🐢 Spokojna 50</strong>, aby ograniczyć szansę zatrzymania o ~75%!
                  </p>
                </div>
              )}
              {intoxLevel >= 20 && (
                <div className="rounded-lg bg-rose-50 dark:bg-rose-500/20 border border-rose-400 dark:border-rose-500/50 px-2.5 py-1.5 text-[11px] text-rose-900 dark:text-rose-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-500 dark:text-rose-400" />
                  <span>
                    🚨 <strong>Jazda po alkoholu!</strong> Kontrola alkomatem grozi rekwiracją auta, artykułem w „Newsy”, zakazem sądowym{activeDrivingBan ? ' oraz OBOWIĄZKOWYM WIĘZIENIEM!' : ' i grzywną 5–15 tys. zł!'}
                  </span>
                </div>
              )}
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Wybierz pojazd z garażu
              </p>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {usableOwnedCars.map((c) => {
                  const selected = activeOwnedCar?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onUpdateSave(selectActiveVehicle(save, c.id))}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-left flex items-center justify-between gap-2 text-[11px] cursor-pointer ${
                        selected
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-500/15 text-amber-950 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="font-semibold truncate">
                        {c.config.brand} {c.config.modelName}
                        {c.isStolenUnregistered ? ' ⚠' : ''}
                      </span>
                      <span className="font-mono tabular-nums text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                        ⛽{Math.round(c.fuelPct ?? 100)}% · 🔧{Math.round(c.techPct ?? 100)}%
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-1 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <span>Sposób jazdy i prędkość</span>
                  <span className="font-mono text-sky-600 dark:text-sky-300">
                    {customSpeedLimitKmh === null ? 'Bez limitu' : `${customSpeedLimitKmh} km/h`}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {(['calm', 'normal', 'nervous', 'aggressive'] as EditableDriveStyle[]).map((sid) => {
                    const spec = DRIVE_STYLE_SPECS[sid];
                    const active = drivingStyle === sid;
                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => setDrivingStyle(sid)}
                        className={`rounded-lg border px-1.5 py-1 text-[10px] font-bold cursor-pointer truncate ${
                          active
                            ? 'border-sky-500 bg-sky-500/20 text-sky-900 dark:text-white'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {spec.icon} {spec.label}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-1">
                  {[50, 80, 110, 140].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => {
                        setCustomSpeedLimitKmh(v);
                        setSpeedLimitInput(String(v));
                      }}
                      className={`rounded px-2 py-0.5 text-[10px] font-mono font-bold cursor-pointer ${
                        customSpeedLimitKmh === v
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {v} km/h
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setCustomSpeedLimitKmh(null)}
                    className={`rounded px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                      customSpeedLimitKmh === null
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Auto
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Primary Confirm Journey CTA */}
          <button
            type="button"
            disabled={!selectedTarget || (transportMode === 'car' && (!hasOwnedCars || ageYears < 18))}
            onClick={() => {
              if (selectedTarget) startJourney(selectedTarget, transportMode);
            }}
            className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            {!selectedTarget
              ? 'Wybierz cel podróży'
              : transportMode === 'uber'
                ? `🚕 Zamów Ubera (${estimatedUberFare} zł) → ${selectedTarget.label}`
                : transportMode === 'car'
                  ? `🚗 Jedź własnym autem → ${selectedTarget.label}`
                  : `🚶 Idź pieszo (0 zł) → ${selectedTarget.label}`}
          </button>
        </div>
      )}


      {/* Stolen Car Navigation Strip to Dziupla (while driving a road-hijacked / stolen vehicle) */}
      {!inPrison &&
        !anyModalOpenRef.current &&
        isDrivingMode &&
        activeOwnedCar?.isStolenUnregistered && (() => {
          const idleOrigin = activeOwnedCar.idlingShopTheftOrigin;
          const nowTotalMin = getSaveTotalMinutes(save.currentDate, save.currentTimeMinutes);
          const noticeTriggered =
            Boolean(idleOrigin?.ownerNoticeTriggered) ||
            Boolean(activeOwnedCar.stolenReportedToPolice);
          const minsLeft =
            idleOrigin && typeof idleOrigin.ownerNoticeDueTotalMinutes === 'number'
              ? Math.max(0, Math.ceil(idleOrigin.ownerNoticeDueTotalMinutes - nowTotalMin))
              : null;
          return (
          <div className="pointer-events-auto absolute top-[138px] md:top-[108px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 rounded-xl border border-amber-400/75 bg-slate-950/92 px-2.5 py-1.5 text-[11px] font-bold text-amber-100 shadow-xl backdrop-blur max-w-[94vw]">
            <span className="truncate">
              {nearDziuplaZone
                ? '🏚️ Wjechałeś do Dziupli! Schowaj auto (∞) lub sprzedaj za 40%+'
                : `🏚️ Jedź skradzionym autem do Dziupli · ${dziuplaDistM} m`}
            </span>
            {idleOrigin && (
              noticeTriggered ? (
                <span className="shrink-0 rounded-lg border border-rose-400/75 bg-rose-950/90 px-2 py-0.5 text-[10px] font-extrabold text-rose-200 whitespace-nowrap animate-pulse">
                  🚨 112 · Policja szuka auta!
                </span>
              ) : minsLeft !== null ? (
                <span className="shrink-0 rounded-lg border border-sky-400/60 bg-sky-950/85 px-2 py-0.5 text-[10px] font-extrabold text-sky-200 whitespace-nowrap">
                  ⏳ Właściciel zorientuje się za ~{minsLeft} min
                </span>
              ) : null
            )}
            {nearDziuplaZone ? (
              <button
                type="button"
                onClick={handleOpenDziuplaModal}
                className="shrink-0 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 px-2.5 py-1 text-[10.5px] font-extrabold cursor-pointer"
              >
                Otwórz Dziuple
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const drv = activeDriveRef.current;
                  if (!drv) return;
                  drv.waypoints = buildRoadDrivePath({ x: drv.x, y: drv.y }, DZIUPLA_DRIVE_IN_POS);
                  activeDestMarkerRef.current = {
                    x: DZIUPLA_DRIVE_IN_POS.x,
                    y: DZIUPLA_DRIVE_IN_POS.y,
                    label: '🏚️ Dziupla (Schowaj ∞ / Sprzedaj 40%+)',
                  };
                  showToast('ok', '📍 Wyznaczono trasę GPS na mapie do Dziupli w Porcie Przemysłowym!');
                }}
                className="shrink-0 rounded-lg border border-amber-400/50 bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 px-2 py-0.5 text-[10px] font-bold cursor-pointer"
              >
                📍 Trasa GPS
              </button>
            )}
            {idleOrigin && (
              <button
                type="button"
                onClick={() => handleCancelIdlingCarTheftAndReturnKey(activeOwnedCar.id)}
                className="shrink-0 rounded-lg border border-emerald-400/75 bg-emerald-600/90 hover:bg-emerald-500 text-white px-2.5 py-1 text-[10.5px] font-extrabold cursor-pointer whitespace-nowrap"
              >
                🔑 Anuluj i zwróć kluczyk
              </button>
            )}
          </div>
          );
        })()}

      {/* ACTIVE RIDE / INTERIOR UTILITY / ESCORT STRIPS (proximity prompts moved directly onto scene objects) */}
      {!inPrison && !anyModalOpenRef.current && (
        <div
          className={`pointer-events-auto absolute left-1/2 -translate-x-1/2 z-20 flex flex-col gap-1.5 w-[min(88vw,310px)] ${
            isCompactCockpitDriving
              ? 'bottom-[218px] sm:bottom-[228px]'
              : isDrivingMode
                ? 'bottom-[194px] sm:bottom-[200px]'
                : 'bottom-[128px] sm:bottom-5'
          }`}
        >
          {/* Active Uber Driver Ride Live Course Bar */}
          {save.uberDriver?.activeRide && (() => {
            const ride = save.uberDriver.activeRide;
            const isPickup = ride.stage === 'to_pickup';
            const distLabel =
              uberTargetDistM >= 1000
                ? `${(uberTargetDistM / 1000).toFixed(1)} km`
                : `${uberTargetDistM} m`;
            return (
              <div className="space-y-1.5">
                <div className="w-full rounded-xl border border-white/25 bg-[#09090b]/95 px-3 py-2 text-[11px] font-bold text-white shadow-lg flex items-center justify-between gap-2">
                  <div className="min-w-0 truncate">
                    <span className="px-1.5 py-0.5 rounded bg-white text-black font-black text-[10px] mr-1.5">
                      UBER
                    </span>
                    <span className="text-zinc-200">
                      {isPickup
                        ? `Po pasażera: ${ride.passengerName} (${ride.pickupName})`
                        : `Do celu: ${ride.dropoffName}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {!nearUberTarget && (
                      <span className="font-mono text-sky-300 font-bold text-[10.5px]">
                        {distLabel}
                      </span>
                    )}
                    <span className="font-mono text-emerald-400 font-black">
                      +{ride.estimatedFarePln + ride.expectedTipPln} zł
                    </span>
                    {isDrivingMode && !nearUberTarget && (
                      <button
                        type="button"
                        onClick={handleToggleCityAutopilot}
                        className={`px-2 py-0.5 rounded font-black text-[10px] cursor-pointer transition-colors ${
                          charModeHud === 'auto_drive'
                            ? 'bg-amber-400 hover:bg-amber-300 text-black'
                            : 'bg-sky-400 hover:bg-sky-300 text-black'
                        }`}
                        title={
                          charModeHud === 'auto_drive'
                            ? 'Przełącz na sterowanie ręczne'
                            : 'Włącz Autopilot GPS prosto do punktu Uber'
                        }
                      >
                        {charModeHud === 'auto_drive' ? '🛑 Ręcznie' : '🤖 Autopilot'}
                      </button>
                    )}
                  </div>
                </div>

                {isDrivingMode && (() => {
                  const maxCapNow = getActivePhoneMaxChargeCap(save);
                  const batteryPctNow = Math.max(
                    0,
                    Math.min(maxCapNow, Math.round(save.phoneBatteryPct ?? maxCapNow))
                  );
                  const isChargingNow =
                    getEffectivePhoneChargeSource(save) === 'auto' && batteryPctNow < maxCapNow;
                  const isFullNow = batteryPctNow >= maxCapNow;
                  return (
                    <button
                      type="button"
                      onClick={() => handleToggleBuildingPhoneCharging('auto')}
                      className={`w-full rounded-xl border px-3 py-1.5 text-[11px] font-black shadow-lg cursor-pointer flex items-center justify-between gap-2 transition-all ${
                        isChargingNow
                          ? 'border-emerald-400/90 bg-emerald-950/95 hover:bg-emerald-900/95 text-emerald-200'
                          : isFullNow
                            ? 'border-white/20 bg-zinc-900/90 text-zinc-300'
                            : 'border-amber-400/80 bg-zinc-950/95 hover:bg-amber-950/80 text-amber-200'
                      }`}
                    >
                      <span className="truncate">
                        {isChargingNow
                          ? `⚡ Ładowanie telefonu (USB w aucie) · ${batteryPctNow}%`
                          : isFullNow
                            ? `🔋 Telefon naładowany (${batteryPctNow}%)`
                            : `🔌 Podłącz ładowarkę telefonu w aucie (${batteryPctNow}%)`}
                      </span>
                      <span className="shrink-0 px-1.5 py-0.5 rounded bg-white/10 text-[10px]">
                        {isChargingNow ? 'Odłącz' : isFullNow ? 'OK' : 'Ładuj'}
                      </span>
                    </button>
                  );
                })()}
              </div>
            );
          })()}

          {(() => {
            const inpostState = getInteractiveJobsState(save).inpost;
            const activeParcels = inpostState.employed ? inpostState.activeParcels : [];
            if (activeParcels.length === 0) return null;
            const undeliveredParcels = activeParcels.filter((p) => !p.delivered);
            const remaining = undeliveredParcels.length;
            const totalSum = activeParcels.reduce((s, p) => s + p.payoutPln, 0);
            if (remaining === 0) {
              return (
                <div className="rounded-2xl border-2 border-emerald-400 bg-slate-950/95 p-3 text-white shadow-2xl space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs font-black text-emerald-300">
                    <span>🎉 Wszystkie {activeParcels.length} paczki InPost rozwiezione!</span>
                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-emerald-200">
                      +{formatPLN(totalSum)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const res = claimInPostRoutePayout(save, 'bank');
                        onUpdateSave(res.nextState);
                        showToast('ok', res.message);
                      }}
                      className="rounded-xl bg-emerald-500 hover:bg-emerald-400 px-3 py-2 text-xs font-black text-slate-950 cursor-pointer"
                    >
                      🏦 Przelew na konto
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = claimInPostRoutePayout(save, 'cash');
                        onUpdateSave(res.nextState);
                        showToast('ok', res.message);
                      }}
                      className="rounded-xl bg-yellow-400 hover:bg-yellow-300 px-3 py-2 text-xs font-black text-slate-950 cursor-pointer"
                    >
                      💵 Odbierz gotówką
                    </button>
                  </div>
                </div>
              );
            }
            const curPx = activeDriveRef.current ? activeDriveRef.current.x : charRef.current.x;
            const curPy = activeDriveRef.current ? activeDriveRef.current.y : charRef.current.y;
            let nearestParcel = undeliveredParcels[0];
            let nearestDist = Infinity;
            for (const p of undeliveredParcels) {
              const d = Math.hypot(p.x - curPx, p.y - curPy);
              if (d < nearestDist) {
                nearestDist = d;
                nearestParcel = p;
              }
            }
            const nearestIdx = activeParcels.findIndex((p) => p.id === nearestParcel.id);
            return (
              <div className="w-full rounded-xl border border-yellow-400/60 bg-slate-950/92 px-2.5 py-1.5 text-[11px] font-bold text-yellow-200 shadow-lg flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setOpenInPostModal(true)}
                  className="min-w-0 flex-1 text-left hover:text-yellow-100 cursor-pointer truncate"
                >
                  <span className="font-black">
                    📦 {activeParcels.length - remaining}/{activeParcels.length}
                  </span>
                  <span className="ml-1.5 text-slate-200">· {nearestParcel.locationLabel}</span>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setWorldMapModalOpen(true)}
                    className="rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 px-1.5 py-0.5 text-[10px] font-bold text-sky-200 cursor-pointer"
                  >
                    🗺️ Mapa
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleStartAutopilotToPoint({
                        id: 'custom',
                        label: `📦 InPost #${nearestIdx + 1} · ${nearestParcel.locationLabel}`,
                        x: nearestParcel.x,
                        y: nearestParcel.y,
                        angle: 0,
                      })
                    }
                    className="rounded bg-slate-800 hover:bg-slate-700 border border-yellow-400/50 px-2 py-0.5 text-[10px] font-bold text-yellow-300 cursor-pointer"
                  >
                    🤖 Cel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleAutopilotExtraInPost()}
                    className={`rounded px-2.5 py-0.5 text-[10px] font-black cursor-pointer transition-all flex items-center gap-1 ${
                      autopilotExtraInPost
                        ? 'bg-amber-300 text-slate-950 border border-amber-200 shadow-md shadow-amber-400/40 animate-pulse'
                        : 'bg-yellow-400 hover:bg-yellow-300 text-slate-950 shadow'
                    }`}
                    title="Autopilot EXTRA: Samochód automatycznie wyznacza trasy, jedzie pod adresy i sam dostarcza paczki!"
                  >
                    <span>⚡</span>
                    <span>{autopilotExtraInPost ? 'EXTRA: WŁ' : 'Autopilot EXTRA'}</span>
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Slim Walkable Building Interior Utility Strip */}
          {activeInteriorBuilding && !isDrivingMode && !mordLukHud && (
            <div className="rounded-xl border border-emerald-400/60 bg-slate-950/90 backdrop-blur px-2.5 py-1.5 text-white shadow-xl flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-emerald-300 truncate">
                🏢 {activeInteriorBuilding.name}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                {(() => {
                  const maxCapNow = getActivePhoneMaxChargeCap(save);
                  const batteryPctNow = Math.max(
                    0,
                    Math.min(maxCapNow, Math.round(save.phoneBatteryPct ?? maxCapNow))
                  );
                  const isChargingBldNow =
                    getEffectivePhoneChargeSource(save) === 'budynek' && batteryPctNow < maxCapNow;
                  return (
                    <button
                      type="button"
                      disabled={batteryPctNow >= maxCapNow && !isChargingBldNow}
                      onClick={() => handleToggleBuildingPhoneCharging('budynek')}
                      className={`min-h-[28px] rounded-lg border px-2 py-1 text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1 disabled:opacity-60 ${
                        isChargingBldNow
                          ? 'border-emerald-400 bg-emerald-600 hover:bg-emerald-500 text-white'
                          : 'border-emerald-500/60 bg-slate-900 hover:bg-slate-800 text-emerald-300'
                      }`}
                    >
                      {isChargingBldNow ? (
                        <BatteryCharging className="w-3 h-3 shrink-0 animate-pulse" />
                      ) : (
                        <Plug className="w-3 h-3 shrink-0" />
                      )}
                      <span>{isChargingBldNow ? `${batteryPctNow}%` : 'Ładuj tel.'}</span>
                    </button>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => stepOutOfBuilding(activeInteriorBuilding)}
                  className="min-h-[28px] rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2 py-1 text-[10.5px] font-bold text-slate-200 cursor-pointer inline-flex items-center gap-1"
                  title="Wyjdź na ulicę"
                >
                  <DoorOpen className="w-3 h-3 text-slate-300 shrink-0" />
                  <span>Wyjdź</span>
                </button>
              </div>
            </div>
          )}

          {/* Active City Bus Ride HUD Bar */}
          {activeBusRideHud && charModeHud === 'in_bus' && (
            <div className="w-full rounded-2xl border-2 border-amber-400/85 bg-slate-950/95 backdrop-blur px-3.5 py-2.5 text-white shadow-2xl space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-black text-amber-300 truncate">
                    🚌 Autobus MZK Linia 105{' '}
                    {activeBusRideHud.atStopName
                      ? `· STOI: ${activeBusRideHud.atStopName}`
                      : `→ ${activeBusRideHud.nextStopName}`}
                  </div>
                  <div className="text-[11px] text-slate-300 truncate">
                    {activeBusRideHud.targetStopName
                      ? `Cel: ${activeBusRideHud.targetStopName}`
                      : activeBusRideHud.requestExit
                        ? '🔔 Zasygnalizowano: wysiadasz na najbliższym przystanku!'
                        : 'Jedziesz pętlą po całym mieście'}
                  </div>
                </div>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-black ${
                    activeBusRideHud.ticketMode === 'monthly_pass'
                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                      : activeBusRideHud.ticketMode === 'single_ticket'
                        ? 'bg-sky-500/25 text-sky-300 border border-sky-500/40'
                        : 'bg-rose-500/25 text-rose-300 border border-rose-500/50'
                  }`}
                >
                  {activeBusRideHud.ticketMode === 'monthly_pass'
                    ? '💳 Karta Miejska'
                    : activeBusRideHud.ticketMode === 'single_ticket'
                      ? '🎫 Bilet ważny'
                      : '🕶️ NA GAPĘ'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleRequestBusExit}
                className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer transition-all"
              >
                {activeBusRideHud.atStopName
                  ? `🛑 Wysiądź teraz (${activeBusRideHud.atStopName})`
                  : activeBusRideHud.requestExit
                    ? `🔔 Wysiadasz na przystanku: ${activeBusRideHud.nextStopName}...`
                    : `🛑 Wysiądź na najbliższym przystanku (${activeBusRideHud.nextStopName})`}
              </button>
            </div>
          )}

          {/* Active PKP Train Ride Map-View HUD Bar */}
          {activeTrainRideHud && charModeHud === 'in_train' && trainViewMode === 'map' && (
            <div className="w-full rounded-2xl border-2 border-sky-400/85 bg-[#091734]/95 backdrop-blur px-3.5 py-2.5 text-white shadow-2xl space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-black text-sky-300 truncate">
                    🚆 {activeTrainRideHud.trainNumber} ·{' '}
                    {activeTrainRideHud.atStationName
                      ? `STACJA: ${activeTrainRideHud.atStationName}`
                      : `${Math.round(activeTrainRideHud.speedKmh)} km/h → ${activeTrainRideHud.nextStationName}`}
                  </div>
                  <div className="text-[11px] text-slate-300 truncate">
                    {activeTrainRideHud.seatId
                      ? `💺 Zajęte miejsce: Wagon ${activeTrainRideHud.seatCarIndex} · ${activeTrainRideHud.seatId}`
                      : `🧍 Wagon ${activeTrainRideHud.carIndex} (stoisz)`}
                    {activeTrainRideHud.targetStationName
                      ? ` · Cel: ${activeTrainRideHud.targetStationName}`
                      : ''}
                  </div>
                </div>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-black ${
                    activeTrainRideHud.hasValidTicket
                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                      : 'bg-rose-500/25 text-rose-200 border border-rose-500/50'
                  }`}
                >
                  {activeTrainRideHud.hasValidTicket ? '🎫 Bilet ważny' : '🕶️ NA GAPĘ'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTrainViewMode('inside')}
                  className="py-2 px-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black cursor-pointer transition-all"
                >
                  🚆 Wróć do wnętrza wagonu
                </button>
                <button
                  type="button"
                  onClick={handleRequestTrainExit}
                  className="py-2 px-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer transition-all"
                >
                  {activeTrainRideHud.atStationName
                    ? `🚪 Wysiądź (${activeTrainRideHud.atStationName})`
                    : activeTrainRideHud.requestExit
                      ? `🔔 Wysiadasz: ${activeTrainRideHud.nextStationName}`
                      : '🛑 Wysiądź na nast. stacji'}
                </button>
              </div>
            </div>
          )}

          {/* Active Uber Passenger Ride HUD Bar with USB Phone Charging */}
          {charModeHud === 'in_uber' && (() => {
            const maxCapNow = getActivePhoneMaxChargeCap(save);
            const batteryPctNow = Math.max(
              0,
              Math.min(maxCapNow, Math.round(save.phoneBatteryPct ?? maxCapNow))
            );
            const isChargingNow =
              getEffectivePhoneChargeSource(save) === 'auto' && batteryPctNow < maxCapNow;
            const isFullNow = batteryPctNow >= maxCapNow;
            const destLabel = uberRef.current.destLabel || 'Cel podróży';
            return (
              <div className="w-full rounded-2xl border-2 border-emerald-400/85 bg-zinc-950/95 backdrop-blur px-3.5 py-2.5 text-white shadow-2xl space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-black text-white truncate flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-white text-black font-black text-[10px] shrink-0">
                        UBER
                      </span>
                      <span className="truncate">Przejazd → {destLabel}</span>
                    </div>
                    <div className="text-[11px] text-zinc-300 truncate mt-0.5">
                      💺 {getSeatDisplayName(uberSelectedSeat)} ·{' '}
                      {isChargingNow
                        ? '⚡ Kabel USB podłączony do gniazda w Uberze'
                        : 'Dostępne gniazdo USB do ładowania telefonu'}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-black font-mono ${
                      isChargingNow
                        ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50 animate-pulse'
                        : batteryPctNow <= 20
                          ? 'bg-rose-500/25 text-rose-300 border border-rose-400/50'
                          : 'bg-white/10 text-zinc-200 border border-white/15'
                    }`}
                  >
                    {isChargingNow ? `⚡ ${batteryPctNow}%` : `🔋 ${batteryPctNow}%`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleBuildingPhoneCharging('auto')}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-black cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                    isChargingNow
                      ? 'bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400 text-emerald-200'
                      : isFullNow
                        ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/15'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg'
                  }`}
                >
                  <span>
                    {isChargingNow
                      ? `⚡ Ładowanie w Uberze (${batteryPctNow}/${maxCapNow}%) · Odłącz ładowarkę`
                      : isFullNow
                        ? `✅ Bateria naładowana (${batteryPctNow}%)`
                        : `🔌 Podłącz ładowarkę telefonu w Uberze (${batteryPctNow}%)`}
                  </span>
                </button>
              </div>
            );
          })()}

          {/* Seated Inside Vehicle as Passenger (Own Car or Traffic Car) */}
          {charModeHud === 'car_passenger' && passengerCarContext && !activeForcedRide && (() => {
            const maxCapNow = getActivePhoneMaxChargeCap(save);
            const batteryPctNow = Math.max(
              0,
              Math.min(maxCapNow, Math.round(save.phoneBatteryPct ?? maxCapNow))
            );
            const isChargingNow =
              getEffectivePhoneChargeSource(save) === 'auto' && batteryPctNow < maxCapNow;
            const isOwn = passengerCarContext.kind === 'own_car';
            const hasTrafficDriverInside =
              passengerCarContext.kind === 'traffic_car' && !passengerCarContext.canTakeDriverSeat;
            const robberyWeaponHere = hasTrafficDriverInside ? getPlayerRobberyWeapon(save) : null;
            const isRearHere = currentSeatId.startsWith('rear_');

            return (
              <div className="w-full rounded-2xl border-2 border-sky-400/85 bg-slate-950/95 backdrop-blur px-3.5 py-2.5 text-white shadow-2xl space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-black text-sky-300 truncate flex items-center gap-1.5">
                      <span>💺 Pasażer: {passengerCarContext.brand} {passengerCarContext.modelName}</span>
                    </div>
                    <div className="text-[11px] text-slate-300 truncate mt-0.5">
                      Miejsce: <strong className="text-white">{getSeatDisplayName(currentSeatId)}</strong> ·{' '}
                      <span className="font-mono">{passengerCarContext.plateNumber}</span>
                    </div>
                    {hasTrafficDriverInside && (
                      <div className="text-[10px] text-amber-200/90 truncate mt-0.5">
                        👤 Kierowca w środku · kliknij fotel na ikonie auta w rogu, by zmienić miejsce
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleExitPassengerVehicle}
                    className="shrink-0 rounded-xl bg-rose-600 hover:bg-rose-500 px-3 py-1.5 text-[11px] font-black text-white cursor-pointer"
                  >
                    🚪 Wysiądź
                  </button>
                </div>

                {hasTrafficDriverInside && (
                  <div className="space-y-1.5">
                    {casualBankInquiry && casualBankInquiry.carId === passengerCarContext.carId ? (
                      <div className="rounded-xl border border-teal-500/50 bg-teal-950/50 px-2.5 py-2 text-[10px] space-y-1">
                        <div className="flex items-center justify-between gap-2 text-teal-200 font-black">
                          <span>🏦 Konto kierowcy: {casualBankInquiry.bankBalancePln.toLocaleString('pl-PL')} zł</span>
                          <span className="text-sky-300">
                            📱 Pożyczka online: +{casualBankInquiry.onlineLoanMaxPln.toLocaleString('pl-PL')} zł
                          </span>
                        </div>
                        <div className="text-amber-100 leading-snug">{casualBankInquiry.reply}</div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleAskSeatedDriverBankBalance}
                        className="w-full min-h-[32px] rounded-xl border border-teal-500/65 bg-teal-950/80 hover:bg-teal-900 px-3 py-1.5 text-[11px] font-bold text-teal-100 cursor-pointer"
                      >
                        💬 Zapytaj ile osoba ma pieniędzy w banku
                      </button>
                    )}

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleStartForcedRideFromSeatedPassenger('secluded')}
                        className="min-h-[34px] rounded-xl bg-gradient-to-r from-rose-600 to-orange-600 hover:from-rose-500 hover:to-orange-500 px-2.5 py-1.5 text-[10px] font-black text-white cursor-pointer shadow"
                      >
                        {robberyWeaponHere
                          ? `${robberyWeaponHere.icon} Sterroryzuj (${isRearHere ? 'z tyłu' : 'z przodu'})`
                          : `🥊 Atakuj kierowcę`}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartForcedRideFromSeatedPassenger('atm')}
                        className="min-h-[34px] rounded-xl border border-teal-400/70 bg-teal-700 hover:bg-teal-600 px-2.5 py-1.5 text-[10px] font-black text-white cursor-pointer shadow"
                      >
                        🏧 Jedź do bankomatu / pożyczka
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleBuildingPhoneCharging('auto')}
                    className={`py-1.5 px-2.5 rounded-xl text-[11px] font-bold cursor-pointer ${
                      isChargingNow
                        ? 'bg-emerald-500/25 border border-emerald-400 text-emerald-200'
                        : 'bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-200'
                    }`}
                  >
                    {isChargingNow ? `⚡ USB (${batteryPctNow}%)` : `🔌 Ładuj tel. (${batteryPctNow}%)`}
                  </button>
                  {isOwn && activeOwnedCar ? (
                    <button
                      type="button"
                      disabled={!nightSleepAllowed}
                      onClick={() => setOpenCarSleepModal(true)}
                      className={`py-1.5 px-2.5 rounded-xl text-[11px] font-bold ${
                        nightSleepAllowed
                          ? 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer'
                          : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      🌙 Śpij w aucie
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleExitPassengerVehicle}
                      className="py-1.5 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-[11px] font-bold text-slate-200 cursor-pointer"
                    >
                      🚪 Opuść pojazd
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Active Escorted Captive Quick Bar */}
          {!isDrivingMode && getEscortedCaptives(save).length > 0 && (
            <button
              type="button"
              onClick={() => setOpenCaptiveModal(true)}
              className="w-full min-h-[40px] rounded-2xl border border-rose-400/80 bg-rose-950/92 hover:bg-rose-900 px-3.5 py-2 text-xs font-black text-rose-100 shadow-2xl cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <span>
                🔗 Prowadzisz skrępowaną osobę ({getEscortedCaptives(save).length}) — umieść w aucie / domu lub zarządzaj
              </span>
            </button>
          )}

          {/* Inside Home Captives Management Bar */}
          {characterLocation === 'inside' && !isDrivingMode && (() => {
            const activeHomeLayout = enteredHomeLayoutState ?? getActiveHomeWorldLayout(save);
            const homePropertyId = activeHomeLayout.propertyId ?? activeHomeLayout.key;
            const homeCaptives = getCaptivesInHome(save, homePropertyId);
            const escortedNow = getEscortedCaptives(save);
            const ownCarNow = activeOwnedCar;
            const ownPosNow = ownCarNow ? getOwnCarWorldPos(save) : null;
            const carNearHome = Boolean(
              ownCarNow &&
                ownPosNow &&
                Math.hypot(
                  ownPosNow.x - activeHomeLayout.doorOutsidePos.x,
                  ownPosNow.y - activeHomeLayout.doorOutsidePos.y
                ) <= 560
            );
            const vehicleCaptives = ownCarNow ? getCaptivesInVehicle(save, ownCarNow.id) : [];
            if (homeCaptives.length === 0 && escortedNow.length === 0 && !(carNearHome && vehicleCaptives.length > 0)) {
              return null;
            }
            return (
              <button
                type="button"
                onClick={() => setOpenCaptiveModal(true)}
                className="w-full min-h-[44px] rounded-2xl border border-rose-400/80 bg-rose-950/95 hover:bg-rose-900 px-4 py-2 text-xs font-black text-rose-100 shadow-2xl cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <span>
                  🏠 Skrępowane osoby: {homeCaptives.length} w domu
                  {carNearHome && vehicleCaptives.length > 0 ? ` · ${vehicleCaptives.length} w aucie przed domem` : ''}
                  {escortedNow.length > 0 ? ` · ${escortedNow.length} prowadzone` : ''}
                </span>
              </button>
            );
          })()}
        </div>
      )}

        {/* Key Fob Widget is rendered once via CarKeyFobHud below */}
        {/* TRANSLUCENT FLOATING DRIVING HUD OVER BOTTOM OF LIVE MAP CANVAS */}
        {!mordLukHud && isDrivingMode && activeOwnedCar && (() => {
          const curRadio =
            RADIO_STATIONS.find((r) => r.id === radioStation) ??
            RADIO_STATIONS[RADIO_STATIONS.length - 1];
          const adas = getCarAdasCapabilities(activeOwnedCar);
          const isDarkOutside = currentLighting.phase !== 'day';
          const lightsMissingViolation =
            (driveHud.inTunnel && headlightsMode !== 'low') ||
            (isDarkOutside && headlightsMode !== 'low') ||
            (!driveHud.inTunnel && !isDarkOutside && headlightsMode === 'off');
          const curDriveSpec = DRIVE_STYLE_SPECS[drivingStyle];
          const maxCapNow = getActivePhoneMaxChargeCap(save);
          const batteryPctNow = Math.max(
            0,
            Math.min(maxCapNow, Math.round(save.phoneBatteryPct ?? maxCapNow))
          );
          const isCarChargingNow =
            getEffectivePhoneChargeSource(save) === 'auto' && batteryPctNow < maxCapNow;

          const curBrandMode =
            brandSystem.modes.find((m) => m.id === activeModeId) || brandSystem.modes[0];
          const estGearRpm = estimateRealisticGearAndRpm({
            speedKmh: driveHud.speedKmh,
            gearbox,
            engineRunning,
            maxRpm: brandSystem.maxRpm,
            isSportStyle: curBrandMode?.style === 'sport',
          });

          return (
            <div className="pointer-events-none absolute inset-x-1 sm:inset-x-3 bottom-0 z-30 flex justify-center">
              <div className="pointer-events-auto w-full max-w-[920px]">
                <DrivingBottomCockpitDock
                  car={activeOwnedCar}
                  driveSystem={brandSystem}
                  activeModeId={activeModeId}
                  onSelectMode={handleSelectDriveModeLive}
                  gearbox={gearbox}
                  onSelectGearbox={(g) => {
                    carEngineAudio.unlockFromGesture();
                    gearboxRef.current = g;
                    setGearbox(g);
                  }}
                  activeGearLabel={driveHud.gearLabel}
                  gearNum={driveHud.gearNum}
                  engineRunning={engineRunning}
                  ignitionCranking={ignitionCranking}
                  onToggleEngine={handleToggleEngineLive}
                  exhaustFlapsOpen={exhaustFlapsOpen}
                  onToggleExhaustFlaps={() => {
                    carEngineAudio.unlockFromGesture();
                    setExhaustFlapsOpen((v) => {
                      const next = !v;
                      exhaustFlapsOpenRef.current = next;
                      return next;
                    });
                  }}
                  popsBangsActive={false}
                  speedKmh={driveHud.speedKmh}
                  rpm={driveHud.rpm}
                  maxRpm={brandSystem.maxRpm}
                  fuelPct={activeOwnedCar.fuelPct ?? 100}
                  engineTempC={engineTempHud}
                  techPct={activeOwnedCar.techPct ?? 100}
                  roadBadge={driveHud.roadBadge}
                  speedLimitKmh={driveHud.speedLimitKmh}
                  onOpenSpeedLimit={() => {
                    setSpeedLimitMenuOpen((o) => !o);
                    setDriveStyleMenuOpen(false);
                  }}
                  headlightsMode={headlightsMode}
                  hasAutoLights={adas.hasAutoLights}
                  lightsMissingViolation={lightsMissingViolation}
                  onCycleHeadlights={() => {
                    const order: Array<'off' | 'drl' | 'low'> = adas.hasAutoLights
                      ? ['drl', 'low']
                      : ['off', 'drl', 'low'];
                    const curIdx = order.indexOf(headlightsMode);
                    const nextMode = order[(curIdx === -1 ? 0 : curIdx + 1) % order.length];
                    headlightsModeRef.current = nextMode;
                    setHeadlightsMode(nextMode);
                  }}
                  backpackCount={backpackCount}
                  onOpenBackpack={() => setOpenInventoryModal(true)}
                  onOpenGps={handleToggleCityAutopilot}
                  onOpenDestinationModal={() => {
                    setTransportMode('car');
                    setNavOpen(true);
                  }}
                  isAutopilotActive={driveHud.isAutopilot}
                  destLabel={driveHud.destLabel}
                  radioLabel={radioStation === 'off' ? 'Radio' : curRadio.label}
                  radioActive={radioStation !== 'off'}
                  radioMuted={radioMuted}
                  radioVolumePct={radioVolumePct}
                  onCycleRadio={handleCycleCarRadio}
                  onToggleRadioMute={() => {
                    const next = !radioMuted;
                    setRadioMuted(next);
                    updateAudioVolumeSettings({ radioMuted: next });
                  }}
                  onChangeRadioVolume={(vol) => {
                    const clamped = Math.max(0, Math.min(100, vol));
                    setRadioVolumePct(clamped);
                    setAudioChannelVolume('radio', clamped);
                  }}
                  isCarCharging={isCarChargingNow}
                  phoneBatteryPct={batteryPctNow}
                  phoneMaxChargeCap={maxCapNow}
                  onToggleCarCharge={() => {
                    const nextCharging = !isCarChargingNow;
                    onUpdateSave(setPhoneChargingState(save, nextCharging));
                    showToast(
                      'ok',
                      nextCharging
                        ? 'Podłączono telefon do ładowarki samochodowej 12V/USB.'
                        : 'Odłączono ładowanie telefonu w aucie.'
                    );
                  }}
                  onOpenInfotainment={() => setInfotainmentOpen(true)}
                  onSetTouchControl={(dir, active) => setPadDir(dir, active)}
                  onExitCar={handleExitOwnCar}
                  cameraMode={sceneryCameraMode}
                  cockpitCompactBar={sceneryCameraMode === 'cockpit_3d'}
                  onToggleCameraMode={handleToggleSceneryCamera}
                  cameraSettings={vehicleCamSettings}
                  onChangeCameraSettings={handleChangeVehicleCamSettings}
                  onResetCameraSettings={handleResetVehicleCamSettings}
                  controlsSettings={drivingControlsSettings}
                  onChangeControlsSettings={handleChangeDrivingControlsSettings}
                  cameraPanelOpen={cameraPanelOpen}
                  onToggleCameraPanel={() => {
                    setSpeedLimitMenuOpen(false);
                    setDriveStyleMenuOpen(false);
                    setCameraPanelOpen((v) => !v);
                  }}
                  onSelectCameraView={handleSelectCameraView}
                  engineAudioMuted={engineAudioMuted}
                  onToggleEngineAudio={handleToggleEngineAudio}
                  carToolsExtra={
                    <>
                      {/* Player Status Quick Strip inside Menu */}
                      <div className="w-full flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 py-1 text-[10px] font-mono">
                        <span className={restLevel < 35 ? 'text-rose-400 font-bold' : 'text-amber-300'}>
                          ⚡ Energia {restLevel}%
                        </span>
                        <span className={stressBadge.status === 'panic' ? 'text-rose-400 font-bold' : 'text-slate-200'}>
                          🧠 Stres {stressBadge.level}%
                        </span>
                        <span className="text-amber-200">
                          {happinessBadge.emoji} {happinessBadge.value}%
                        </span>
                        <span className="text-slate-300">
                          🍺 {intoxBadge.label}
                        </span>
                      </div>
                      {getAllCaptives(save).length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (activeDriveRef.current) {
                              activeDriveRef.current.speed = 0;
                              activeDriveRef.current.speedKmh = 0;
                              activeDriveRef.current.braking = true;
                            }
                            setOpenCaptiveModal(true);
                          }}
                          className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-rose-400/65 bg-rose-950/90 hover:bg-rose-900 px-2.5 text-[10.5px] font-black text-rose-100 cursor-pointer whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                        >
                          <span>
                            🔗 Osoby w aucie ({getCaptivesInVehicle(save, activeOwnedCar.id).length}) / Dom ({getCaptivesInHome(save).length})
                          </span>
                        </button>
                      )}
                      {/* Wipers Mode Button */}
                      <button
                        type="button"
                        onClick={handleCycleWipers}
                        title="Przełącz tryb wycieraczek (Auto / Wolne / Szybkie / Off)"
                        className={`h-8 inline-flex items-center gap-1.5 rounded-lg border px-2.5 text-[10.5px] font-bold cursor-pointer whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all active:scale-[0.96] ${
                          wiperMode !== 'off'
                            ? 'border-sky-400/50 bg-[#142235] hover:bg-[#192b43] text-sky-100'
                            : 'border-white/[0.11] bg-[#161b25] hover:bg-[#1e2533] text-slate-200'
                        }`}
                      >
                        <Droplets className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Wycieraczki:{' '}
                          {wiperMode === 'auto'
                            ? 'Auto'
                            : wiperMode === 'slow'
                              ? 'Wolne'
                              : wiperMode === 'fast'
                                ? 'Szybkie'
                                : 'Off'}
                        </span>
                      </button>

                      {/* Cabin Windows Toggle (Closed damping vs Open exterior clarity) */}
                      {!activeOwnedCar.motoSpec && (
                        <button
                          type="button"
                          onClick={() => {
                            carEngineAudio.unlockFromGesture();
                            setWindowsOpen((prev) => {
                              const next = !prev;
                              windowsOpenRef.current = next;
                              return next;
                            });
                          }}
                          title="Otwórz lub zamknij szyby [O] — zmienia tłumienie dźwięku w kabinie"
                          className={`h-8 inline-flex items-center gap-1.5 rounded-lg border px-2.5 text-[10.5px] font-bold cursor-pointer whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all active:scale-[0.96] ${
                            windowsOpen
                              ? 'border-cyan-400/50 bg-[#122634] hover:bg-[#163144] text-cyan-100'
                              : 'border-white/[0.11] bg-[#161b25] hover:bg-[#1e2533] text-slate-200'
                          }`}
                        >
                          <span>🪟</span>
                          <span>Szyby: {windowsOpen ? 'Otwarte' : 'Zamknięte'}</span>
                        </button>
                      )}

                      {/* Driving Style Picker Trigger */}
                      <button
                        type="button"
                        onClick={() => {
                          setDriveStyleMenuOpen((o) => !o);
                          setSpeedLimitMenuOpen(false);
                        }}
                        className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.11] bg-[#161b25] hover:bg-[#1e2533] px-2.5 text-[10.5px] font-bold text-slate-100 cursor-pointer whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all active:scale-[0.96]"
                      >
                        <span>{curDriveSpec.icon}</span>
                        <span>Styl: {curDriveSpec.label}</span>
                      </button>

                      {/* Custom Speed Limit Picker Trigger */}
                      <button
                        type="button"
                        onClick={() => {
                          setSpeedLimitMenuOpen((o) => !o);
                          setDriveStyleMenuOpen(false);
                        }}
                        className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.11] bg-[#161b25] hover:bg-[#1e2533] px-2.5 text-[10.5px] font-mono font-bold text-amber-300 tabular-nums cursor-pointer whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all active:scale-[0.96]"
                      >
                        <Gauge className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {customSpeedLimitKmh === null ? 'Limit: AUTO' : `Limit: ${customSpeedLimitKmh}`}
                        </span>
                      </button>

                      {/* InPost Courier Autopilot EXTRA Toggle Button */}
                      {(() => {
                        const inpost = getInteractiveJobsState(save).inpost;
                        const undeliveredCount = inpost.employed
                          ? (inpost.activeParcels || []).filter((p) => !p.delivered).length
                          : 0;
                        if (undeliveredCount === 0) return null;
                        return (
                          <button
                            type="button"
                            onClick={() => handleToggleAutopilotExtraInPost()}
                            className={`h-8 inline-flex items-center gap-1.5 rounded-lg border px-2.5 text-[10.5px] font-black cursor-pointer whitespace-nowrap transition-all active:scale-[0.96] ${
                              autopilotExtraInPost
                                ? 'border-amber-200 bg-amber-400 text-slate-950 shadow-md shadow-amber-400/35'
                                : 'border-amber-400/50 bg-[#231f13] text-amber-200 hover:bg-amber-400 hover:text-slate-950'
                            }`}
                            title="Autopilot EXTRA: Samochód automatycznie rozwozi paczki InPost od adresu do adresu!"
                          >
                            <span>⚡</span>
                            <span>{autopilotExtraInPost ? 'EXTRA: WŁ' : 'Autopilot EXTRA'}</span>
                            <span className="opacity-75 tabular-nums">({undeliveredCount})</span>
                          </button>
                        );
                      })()}

                      {/* Car Stash (Schowek), Service/Care & Seat Switch when stopped */}
                      {Math.abs(driveHud.speedKmh) <= 10 && (
                        <>
                          <button
                            type="button"
                            onClick={() => setOpenCarStashModal(true)}
                            className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-[#11221b] hover:bg-[#162d24] px-2.5 text-[10.5px] font-bold text-emerald-200 cursor-pointer whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all active:scale-[0.96]"
                          >
                            <Banknote className="w-3.5 h-3.5 shrink-0" />
                            <span>Schowek</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenAutoCentrumModal({
                                tab: 'mechanic',
                                facility: 'aso_centrum',
                                carId: activeOwnedCar.id,
                              })
                            }
                            className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-amber-400/45 bg-[#231b11] hover:bg-[#312516] px-2.5 text-[10.5px] font-bold text-amber-200 cursor-pointer whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all active:scale-[0.96]"
                          >
                            <Wrench className="w-3.5 h-3.5 shrink-0" />
                            <span>Pielęgnacja / Serwis</span>
                          </button>
                          {getOwnedCarSeatMetrics(activeOwnedCar).seatsCount > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const metrics = getOwnedCarSeatMetrics(activeOwnedCar);
                                const seat = getFirstPassengerSeat({
                                  seatsCount: metrics.seatsCount,
                                  doorsCount: metrics.doorsCount,
                                  carClass: getCarClassFromBody(activeOwnedCar.config.bodyType),
                                });
                                handleSwitchFromDriverToPassengerSeat(seat);
                              }}
                              className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#161b25] hover:bg-[#1f2634] px-2.5 text-[10.5px] font-bold text-slate-200 cursor-pointer whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all active:scale-[0.96]"
                            >
                              <Users className="w-3.5 h-3.5 shrink-0 text-sky-300" />
                              <span>Przesiądź się</span>
                            </button>
                          )}
                          {activeOwnedCar.idlingShopTheftOrigin && (
                            <button
                              type="button"
                              onClick={() => handleCancelIdlingCarTheftAndReturnKey(activeOwnedCar.id)}
                              className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/70 bg-[#102920] hover:bg-[#173a2d] px-2.5 text-[10.5px] font-extrabold text-emerald-100 cursor-pointer whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all active:scale-[0.96]"
                            >
                              <span>🔑</span>
                              <span>Anuluj kradzież i zwróć kluczyk</span>
                            </button>
                          )}
                        </>
                      )}

                      {/* ADAS toggles */}
                      {adas.hasLaneAssist && (
                        <button
                          type="button"
                          onClick={() => setLaneAssistEnabled((v) => !v)}
                          className={`h-8 rounded-lg border px-2.5 text-[10.5px] font-bold cursor-pointer whitespace-nowrap transition-all active:scale-[0.96] ${
                            laneAssistEnabled
                              ? 'border-emerald-400/55 bg-[#11221b] text-emerald-100'
                              : 'border-white/[0.11] bg-[#161b25] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          LKA {laneAssistEnabled ? 'ON' : 'OFF'}
                        </button>
                      )}
                      {adas.hasAebBraking && (
                        <button
                          type="button"
                          onClick={() => setAebEnabled((v) => !v)}
                          className={`h-8 rounded-lg border px-2.5 text-[10.5px] font-bold cursor-pointer whitespace-nowrap transition-all active:scale-[0.96] ${
                            aebEnabled
                              ? 'border-sky-400/55 bg-[#142235] text-sky-100'
                              : 'border-white/[0.11] bg-[#161b25] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          AEB {aebEnabled ? 'ON' : 'OFF'}
                        </button>
                      )}

                      {!inPrison && (
                        <SceneryQuickInventory
                          save={save}
                          onUpdateSave={onUpdateSave}
                          onOpenFullInventory={() => setOpenInventoryModal(true)}
                          onToast={showToast}
                          inVehicle
                          inlineTopBar
                        />
                      )}

                      {(activeOwnedCar.isTruckCatC || activeOwnedCar.config?.isTruckCatC)
                        ? !hasPlayerCatCLicense(save) && (
                            <span className="text-[10.5px] font-bold text-rose-400">Brak Kat. C!</span>
                          )
                        : !save.hasDrivingLicense && (
                            <span className="text-[10.5px] font-bold text-amber-300">Brak Kat. B</span>
                          )}
                      {!activeOwnedCar.acPolicyActive && !activeOwnedCar.isStolenUnregistered && (
                        <span className="text-[10.5px] font-bold text-rose-400">Brak AC!</span>
                      )}
                      {activeOwnedCar.isStolenUnregistered && (
                        <span className="text-[10.5px] font-bold text-rose-300">KRADZIONE</span>
                      )}
                    </>
                  }
                />
              </div>
            </div>
          );
        })()}
        {/* FALLBACK VEHICLE EXIT BAR WHEN CONTEXT OR CAR DATA IS MISSING */}
        {!mordLukHud &&
          ((isDrivingMode && !activeOwnedCar) ||
            (charModeHud === 'car_passenger' && !passengerCarContext) ||
            (charModeHud === 'in_bus' && !activeBusRideHud) ||
            (charModeHud === 'in_train' && !activeTrainRideHud)) && (
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-30 flex justify-center">
              <button
                type="button"
                onClick={() => exitActiveVehicleRef.current()}
                className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-orange-300/45 bg-gradient-to-b from-orange-500 to-orange-600 hover:from-orange-400 hover:to-orange-500 backdrop-blur-xl px-5 py-2.5 text-sm font-extrabold text-white shadow-2xl cursor-pointer transition-all active:scale-[0.97]"
              >
                <DoorOpen className="w-4 h-4" />
                <span>Wysiądź z pojazdu [E]</span>
              </button>
            </div>
          )}
        {/* FLOATING INVERTED-T WALKING D-PAD OVER BOTTOM-LEFT OF LIVE MAP */}
        {!mordLukHud && !isDrivingMode && charModeHud !== 'in_train' && (
          <div
            className="pointer-events-auto absolute bottom-3 left-3 z-25 grid grid-cols-3 gap-1.5 select-none touch-none"
            role="group"
            aria-label="Sterowanie postacią"
            onContextMenu={(e) => e.preventDefault()}
          >
            <div aria-hidden="true" />
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                setPadDir('up', true);
              }}
              onPointerUp={() => setPadDir('up', false)}
              onPointerLeave={() => setPadDir('up', false)}
              onPointerCancel={() => setPadDir('up', false)}
              onContextMenu={(e) => e.preventDefault()}
              aria-label="Idź w górę"
              className="h-12 w-12 sm:h-13 sm:w-13 rounded-2xl bg-[#222b38]/92 hover:bg-[#2a3647]/95 active:bg-sky-600/90 border border-white/12 shadow-[0_6px_16px_rgba(0,0,0,0.45)] flex items-center justify-center text-white touch-none select-none cursor-pointer transition-transform active:scale-95"
            >
              <ChevronUp className="w-6 h-6 stroke-[2.5]" />
            </button>
            <div aria-hidden="true" />
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                setPadDir('left', true);
              }}
              onPointerUp={() => setPadDir('left', false)}
              onPointerLeave={() => setPadDir('left', false)}
              onPointerCancel={() => setPadDir('left', false)}
              onContextMenu={(e) => e.preventDefault()}
              aria-label="Idź w lewo"
              className="h-12 w-12 sm:h-13 sm:w-13 rounded-2xl bg-[#222b38]/92 hover:bg-[#2a3647]/95 active:bg-sky-600/90 border border-white/12 shadow-[0_6px_16px_rgba(0,0,0,0.45)] flex items-center justify-center text-white touch-none select-none cursor-pointer transition-transform active:scale-95"
            >
              <ChevronLeft className="w-6 h-6 stroke-[2.5]" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                setPadDir('down', true);
              }}
              onPointerUp={() => setPadDir('down', false)}
              onPointerLeave={() => setPadDir('down', false)}
              onPointerCancel={() => setPadDir('down', false)}
              onContextMenu={(e) => e.preventDefault()}
              aria-label="Idź w dół"
              className="h-12 w-12 sm:h-13 sm:w-13 rounded-2xl bg-[#222b38]/92 hover:bg-[#2a3647]/95 active:bg-sky-600/90 border border-white/12 shadow-[0_6px_16px_rgba(0,0,0,0.45)] flex items-center justify-center text-white touch-none select-none cursor-pointer transition-transform active:scale-95"
            >
              <ChevronDown className="w-6 h-6 stroke-[2.5]" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                setPadDir('right', true);
              }}
              onPointerUp={() => setPadDir('right', false)}
              onPointerLeave={() => setPadDir('right', false)}
              onPointerCancel={() => setPadDir('right', false)}
              onContextMenu={(e) => e.preventDefault()}
              aria-label="Idź w prawo"
              className="h-12 w-12 sm:h-13 sm:w-13 rounded-2xl bg-[#222b38]/92 hover:bg-[#2a3647]/95 active:bg-sky-600/90 border border-white/12 shadow-[0_6px_16px_rgba(0,0,0,0.45)] flex items-center justify-center text-white touch-none select-none cursor-pointer transition-transform active:scale-95"
            >
              <ChevronRight className="w-6 h-6 stroke-[2.5]" />
            </button>
          </div>
        )}
      </div>

      {infotainmentOpen && activeOwnedCar && (
        <InfotainmentScreenModal
          car={activeOwnedCar}
          driveSystem={brandSystem}
          activeModeId={activeModeId}
          onSelectMode={handleSelectDriveModeLive}
          exhaustFlapsOpen={exhaustFlapsOpen}
          onToggleExhaustFlaps={() => setExhaustFlapsOpen((v) => !v)}
          ambientHex={
            brandSystem.modes.find((m) => m.id === activeModeId)?.accentHex || '#38bdf8'
          }
          speedKmh={driveHud.speedKmh}
          rpm={driveHud.rpm}
          engineTempC={engineTempHud}
          fuelPct={activeOwnedCar.fuelPct ?? 100}
          destinationLabel={driveHud.destLabel || 'Miasto'}
          onClose={() => setInfotainmentOpen(false)}
        />
      )}


      {/* MODALS */}
      {selectedInmateId && inPrison && prisonSentence && (
        <PrisonInmateModal
          save={save}
          inmateId={selectedInmateId}
          onUpdateSave={onUpdateSave}
          onClose={() => setSelectedInmateId(null)}
          onToast={showToast}
        />
      )}

      {activeBreakInCar && (
        <LiveBreakInModal
          car={activeBreakInCar}
          lighting={currentLighting}
          restLevel={restLevel}
          hasBalaclava={Boolean(save.equippedGear?.balaclavaId)}
          hasGloves={Boolean(save.equippedGear?.glovesId)}
          isNightChopShopWindow={isChopShopNightWindow(save.currentTimeMinutes)}
          schoolFriendCrewUnlocked={getSchoolFriendCarCrewState(save).unlocked}
          suitcaseTier={getPlayerRelaySuitcaseTier(save)}
          onAbandonCar={handleAbandonBreakInCar}
          onStartChopShopDrive={handleStartChopShopDrive}
          onSchoolFriendDelivery={handleSchoolFriendCarDelivery}
          onStripCarParts={handleStripCarParts}
          onFailedAlarm={handleFailedAlarm}
          onCancel={() => setActiveBreakInCar(null)}
        />
      )}

      {openBedSleepModal && (
        <HomeBedSleepModal
          save={save}
          onUpdateSave={onUpdateSave}
          onClose={() => setOpenBedSleepModal(false)}
          onToast={showToast}
        />
      )}

      {openFridgeModal && (
        <HomeFridgeModal
          save={save}
          onUpdateSave={onUpdateSave}
          onClose={() => setOpenFridgeModal(false)}
          onToast={showToast}
        />
      )}

      {openUnderBedModal && (
        <UnderBedCashModal
          save={save}
          onUpdateSave={onUpdateSave}
          onClose={() => setOpenUnderBedModal(false)}
          onToast={showToast}
        />
      )}

      {openCarStashModal && activeOwnedCar && (
        <CarCashStashModal
          save={save}
          car={activeOwnedCar}
          onUpdateSave={onUpdateSave}
          onClose={() => setOpenCarStashModal(false)}
          onToast={showToast}
        />
      )}

      {openCaptiveModal && (() => {
        const activeHomeLayout = enteredHomeLayoutState ?? getActiveHomeWorldLayout(save);
        const homePropertyId = activeHomeLayout.propertyId ?? activeHomeLayout.key;
        const ownCarNow = activeOwnedCar;
        const ownPosNow = ownCarNow
          ? isDrivingMode && activeDriveRef.current
            ? { x: activeDriveRef.current.x, y: activeDriveRef.current.y }
            : getOwnCarWorldPos(save)
          : null;
        const carIsNearPlayerOrHome = Boolean(
          ownCarNow &&
            ownPosNow &&
            (isDrivingMode ||
              nearOwnCar ||
              (characterLocation === 'inside'
                ? Math.hypot(
                    ownPosNow.x - activeHomeLayout.doorOutsidePos.x,
                    ownPosNow.y - activeHomeLayout.doorOutsidePos.y
                  ) <= 560
                : Math.hypot(charRef.current.x - ownPosNow.x, charRef.current.y - ownPosNow.y) <= 280))
        );
        const isNearHomeEntrance =
          characterLocation === 'inside' ||
          Math.hypot(
            charRef.current.x - activeHomeLayout.doorOutsidePos.x,
            charRef.current.y - activeHomeLayout.doorOutsidePos.y
          ) <= 300;
        const curX = isDrivingMode && activeDriveRef.current ? activeDriveRef.current.x : charRef.current.x;
        const curY = isDrivingMode && activeDriveRef.current ? activeDriveRef.current.y : charRef.current.y;
        const secludedNow = evaluateSecludedLocation({
          x: curX,
          y: curY,
          currentTimeMinutes: save.currentTimeMinutes,
          trafficCars: trafficCarsRef.current,
          pedestrians: pedestriansRef.current,
        });
        const locLabel =
          characterLocation === 'inside'
            ? activeHomeLayout.shortName
            : getRoadZoneInfoAtPoint(curX, curY).roadName;

        return (
          <CaptiveManagementModal
            save={save}
            activeOwnedCar={ownCarNow}
            carIsNearPlayerOrHome={carIsNearPlayerOrHome}
            isInsideHome={characterLocation === 'inside'}
            isNearHomeEntrance={isNearHomeEntrance}
            homePropertyId={homePropertyId}
            homeLabel={activeHomeLayout.shortName}
            secludedInfo={secludedNow}
            locationLabel={locLabel}
            onUpdateSave={(next) => {
              saveRef.current = next;
              onUpdateSaveRef.current(next);
            }}
            onPoliceAlert={() => triggerPolicePatrolAlertNear(curX, curY)}
            onToast={showToast}
            onClose={() => setOpenCaptiveModal(false)}
          />
        );
      })()}

      {/* Active Car Key Fob HUD Widget (cars, vans, trucks, rentals, borrowed, stolen) */}
      {!inPrison && (() => {
        const activeKeyCar = resolveActivePlayerKeyVehicle(save);
        const carKeySettings = normalizeCarKeySettings(save.carKeySettings);
        if (!activeKeyCar) return null;
        return (
          <CarKeyFobHud
            car={activeKeyCar}
            settings={carKeySettings}
            onUpdateSettings={(newSettings) => {
              onUpdateSave({
                ...save,
                carKeySettings: newSettings,
              });
            }}
            onUpdateCarKey={(updatedKeyProfile) => {
              onUpdateSave(
                updateActiveVehicleKeyInSave(saveRef.current, activeKeyCar, updatedKeyProfile)
              );
            }}
            onOpenTrunkModal={() => {
              if (activeOwnedCar && activeKeyCar.id === activeOwnedCar.id) {
                setOpenCarStashModal(true);
              }
            }}
            onDenyLockBoarding={(reason) => {
              showToast('err', reason);
            }}
            onKeyActionVisual={(action, carId, isManual) => {
              if (action === 'lock') {
                if (isManual) {
                  keylessProximityRef.current.manualLockSuppressUntilLeave = true;
                }
                if (carKeySettings.blinkerAnimationEnabled) {
                  triggerKeyFobBlinkerPulse('lock');
                }
              } else if (action === 'unlock') {
                if (isManual) {
                  keylessProximityRef.current.manualLockSuppressUntilLeave = false;
                }
                if (carKeySettings.blinkerAnimationEnabled) {
                  triggerKeyFobBlinkerPulse('unlock');
                }
              } else if (action === 'trunk') {
                if (carKeySettings.blinkerAnimationEnabled) {
                  triggerKeyFobBlinkerPulse('trunk');
                }
              }
              void carId;
            }}
            externalTransition={keylessHudTransition}
            isDriving={Boolean(save.activeDrive?.isDriving) || isDrivingMode}
            nearCar={nearOwnCar}
            canReturnStolenKey={Boolean(activeKeyCar.idlingShopTheftOrigin)}
            onReturnStolenKey={() => handleCancelIdlingCarTheftAndReturnKey(activeKeyCar.id)}
          />
        );
      })()}

      {openHomeTableModal && (
        <HomeTableCashModal
          save={save}
          onUpdateSave={onUpdateSave}
          onClose={() => setOpenHomeTableModal(false)}
          onToast={showToast}
        />
      )}

      {/* Active Armed Front-Seat Forced Ride Cockpit Panel */}
      {!inPrison && activeForcedRide && (() => {
        const liveCar = trafficCarsRef.current.find((c) => c.id === activeForcedRide.carId);
        const curX = liveCar ? liveCar.x : charRef.current.x;
        const curY = liveCar ? liveCar.y : charRef.current.y;
        const secludedNow = evaluateSecludedLocation({
          x: curX,
          y: curY,
          currentTimeMinutes: save.currentTimeMinutes,
          trafficCars: trafficCarsRef.current,
          pedestrians: pedestriansRef.current,
          excludeCarId: activeForcedRide.carId,
        });
        const distToTarget = activeForcedRide.destination
          ? Math.hypot(
              activeForcedRide.destination.pos.x - curX,
              activeForcedRide.destination.pos.y - curY
            )
          : null;
        const nearbyAtmForForcedRide = findNearestAtmForForcedRide(
          curX,
          curY,
          activeForcedRide.destination
        );
        const activeHomeLayout = enteredHomeLayoutState ?? getActiveHomeWorldLayout(save);
        const isNearHomeForForcedRide =
          Math.hypot(
            curX - activeHomeLayout.doorOutsidePos.x,
            curY - activeHomeLayout.doorOutsidePos.y
          ) <= 320;
        return (
          <div className="pointer-events-none fixed inset-x-2 bottom-3 z-40 flex justify-center sm:justify-start sm:left-3 sm:right-auto">
            <ForcedRidePanel
              ride={activeForcedRide}
              destinations={getForcedRideDestinations(save, mapAtmsRef.current)}
              secludedInfo={secludedNow}
              hasBalaclava={Boolean(save.equippedGear?.balaclavaId)}
              distanceToTargetPx={distToTarget}
              carPos={{ x: curX, y: curY }}
              nearbyAtm={nearbyAtmForForcedRide}
              initialDestTab={forcedRideInitialTab}
              isNearPlayerHome={isNearHomeForForcedRide}
              onSelectDestination={handleSelectForcedRideDestination}
              onChangeDrivingStyle={handleChangeForcedRideStyle}
              onStealPhone={handleStealForcedRidePhone}
              onDemandCash={() => handleExecuteForcedRideAction('demand_cash')}
              onDemandBlik={() => handleExecuteForcedRideAction('demand_blik')}
              onTextFamilyBlik={() => handleExecuteForcedRideAction('text_family_blik')}
              onAskBankBalance={handleAskForcedRideBankBalance}
              onWithdrawAtAtm={handleWithdrawForcedRideAtAtm}
              onTakeOnlineLoan={handleTakeForcedRideOnlineLoan}
              onRestrainDriver={handleRestrainForcedRideDriver}
              onPlaceRestrainedDriver={handlePlaceRestrainedForcedRideDriver}
              onOrderDriverExit={handleOrderForcedRideDriverExit}
              onMurderDriver={handleForcedRideMurderDriver}
              onTakeDriverWheel={handleTakeForcedRideWheel}
              onAbortExit={handleExitPassengerVehicle}
            />
          </div>
        );
      })()}

      {/* Active Staged Carjacking / Driver Robbery Panel (positioned right beside the stopped vehicle) */}
      {!inPrison && activeCarjackingScene && (() => {
        const panelW = 372;
        const panelH = 445;
        const hasAnchor =
          nearbyTrafficCarScreenPos && nearbyTrafficCarScreenPos.cw >= 640;
        let stylePos: React.CSSProperties | undefined;
        if (hasAnchor && nearbyTrafficCarScreenPos) {
          const preferRight =
            nearbyTrafficCarScreenPos.x + 54 + panelW < nearbyTrafficCarScreenPos.cw - 12;
          const rawLeft = preferRight
            ? nearbyTrafficCarScreenPos.x + 50
            : nearbyTrafficCarScreenPos.x - panelW - 50;
          const left = Math.max(12, Math.min(nearbyTrafficCarScreenPos.cw - panelW - 12, rawLeft));
          const top = Math.max(
            58,
            Math.min(nearbyTrafficCarScreenPos.ch - panelH - 18, nearbyTrafficCarScreenPos.y - panelH / 2)
          );
          stylePos = { left, top, width: panelW };
        }

        return (
          <div
            className={
              stylePos
                ? 'pointer-events-none absolute z-40'
                : 'pointer-events-none absolute inset-x-2 bottom-3 z-40 flex justify-center'
            }
            style={stylePos}
          >
            <CarjackingPanel
              scene={activeCarjackingScene}
              hasBalaclava={Boolean(save.equippedGear?.balaclavaId)}
              onAction={handleCarjackingAction}
              onRestrainAndPlace={handleCarjackingRestrainAndPlace}
              onEnterHijackedCar={() => handleEnterHijackedCar()}
              onClose={handleCloseCarjackingScene}
            />
          </div>
        );
      })()}

      {!inPrison && !isDrivingMode && (
        <SceneryQuickInventory
          save={save}
          onUpdateSave={onUpdateSave}
          onOpenFullInventory={() => setOpenInventoryModal(true)}
          onToast={showToast}
          inVehicle={false}
        />
      )}

      {openInventoryModal && (
        <InventoryModal
          save={save}
          onUpdateSave={onUpdateSave}
          onClose={() => setOpenInventoryModal(false)}
          onToast={showToast}
          hidingPlace={resolveLiveHidingPlace()}
        />
      )}

      {openCarSleepModal && activeOwnedCar && (
        <NightCarSleepModal
          save={save}
          car={activeOwnedCar}
          onUpdateSave={onUpdateSave}
          onClose={() => setOpenCarSleepModal(false)}
          onToast={showToast}
          onAfterOutcome={() => setOpenCarSleepModal(false)}
        />
      )}

      {openDealershipModal && (
        <LiveDealershipModal
          dealership={openDealershipModal}
          save={save}
          onUpdateSave={onUpdateSave}
          onClose={() => setOpenDealershipModal(null)}
          onCarPurchased={(msg) => showToast('ok', msg)}
        />
      )}

      {openRealEstateModal && (
        <RealEstatePanel
          save={save}
          onUpdateSave={onUpdateSave}
          initialSection={openRealEstateInitialSection}
          highlightPropertyIds={selectedResBuildingForModal?.propertyIds}
          buildingBannerTitle={
            selectedResBuildingForModal
              ? `${selectedResBuildingForModal.shortName} (${selectedResBuildingForModal.district})`
              : undefined
          }
          onHotelBooked={(info) => {
            setOpenRealEstateModal(false);
            setSelectedResBuildingForModal(null);
            setActiveVenueOverlay({
              kind: 'hotel',
              title: info.hotelName,
              subtitle: info.subtitle,
              costPaid: info.costPaid,
              characterName: save.playerName || 'Gracz',
            });
          }}
          onNavigateToLive={() => {
            setOpenRealEstateModal(false);
            setSelectedResBuildingForModal(null);
          }}
          onClose={() => {
            setOpenRealEstateModal(false);
            setSelectedResBuildingForModal(null);
          }}
        />
      )}

      {openHideoutModal && (
        <HideoutView
          save={save}
          onUpdateSave={onUpdateSave}
          onClose={() => setOpenHideoutModal(false)}
        />
      )}

      {openDziuplaDriveInModal && (
        <DziuplaDriveInModal
          save={save}
          drivenCar={isDrivingMode ? activeOwnedCar : null}
          onStoreDrivenCar={handleStoreDrivenCarInDziupla}
          onSellDrivenCar={handleSellDrivenCarInDziupla}
          onSellStoredCar={handleSellStoredCarInDziupla}
          onDriveOutStoredCar={handleDriveOutStoredCarFromDziupla}
          onClose={() => setOpenDziuplaDriveInModal(false)}
        />
      )}

      {/* Post-Escape Chop Shop Choice Modal (Store in Owned Hideout vs Sell to Fence) */}
      {pendingChopShopSession && (() => {
        const car = pendingChopShopSession.stolenEscapeCar;
        const hState = getHideoutState(save);
        const hCap = getHideoutTotalCapacity(save);
        const payout =
          pendingChopShopSession.chopShopPayout ||
          Math.max(400, Math.round((pendingChopShopSession.chopShopMarketValue || car?.currentValue || 16000) * 0.75));
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/75 dark:bg-slate-950/88 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl border border-amber-500/50 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-5 shadow-2xl space-y-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Ucieczka zakończona sukcesem · Poza miastem
                </span>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-1">
                  Co robisz ze skradzionym autem?
                </h3>
                {car && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {car.config.brand} {car.config.modelName} ({car.year}) · Wartość rynkowa: {formatPLN(car.currentValue)}
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const res = completeChopShopEscapeDrive(save, pendingChopShopSession, 'store_in_hideout');
                    onUpdateSave(res.nextState);
                    setPendingChopShopSession(null);
                    playLiveSfx('door');
                    showToast('ok', res.message);
                  }}
                  className="w-full rounded-xl bg-amber-600 hover:bg-amber-500 text-white px-4 py-3 text-left cursor-pointer transition-colors"
                >
                  <span className="block text-xs font-bold">
                    🏚️ Schowaj w swojej Dziupli poza miastem ({hState.storedCars.length}/{hCap.carSlots} aut)
                  </span>
                  <span className="block text-[11px] opacity-90 mt-0.5">
                    Ukryj pojazd w własnym garażu poza miastem — możesz go później sprzedać lub wyprowadzić.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const res = completeChopShopEscapeDrive(save, pendingChopShopSession, 'sell_fence');
                    onUpdateSave(res.nextState);
                    setPendingChopShopSession(null);
                    playLiveSfx('cash');
                    showToast('ok', res.message);
                  }}
                  className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-3 text-left cursor-pointer transition-colors"
                >
                  <span className="block text-xs font-bold">
                    💵 Sprzedaj od razu paserowi (+{formatPLN(payout)})
                  </span>
                  <span className="block text-[11px] opacity-90 mt-0.5">
                    Natychmiastowa wypłata 75% wartości w czystej gotówce do portfela.
                  </span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Interactive Żabka Store Job Modal (All 7 Żabka locations) */}
      {openZabkaJobModal && (
        <ZabkaJobModal
          storeId={openZabkaJobModal.storeId}
          storeName={openZabkaJobModal.storeName}
          save={save}
          onUpdateSave={onUpdateSave}
          onClose={() => setOpenZabkaJobModal(null)}
          onToast={showToast}
        />
      )}

      {/* Interactive InPost Parcel Courier Depot Modal */}
      {openInPostModal && (
        <InPostCourierModal
          save={save}
          onUpdateSave={onUpdateSave}
          onClose={() => setOpenInPostModal(false)}
          onToast={showToast}
          onNavigateToParcel={(parcel, parcelIdx, startAutopilot) => {
            const norm = normalizeInPostParcelCoords(parcel);
            const label = `📦 InPost #${parcelIdx + 1} · ${norm.locationLabel}`;
            if (startAutopilot) {
              handleStartAutopilotToPoint({
                id: 'custom',
                label,
                x: norm.x,
                y: norm.y,
                angle: 0,
              });
              return;
            }
            const snapped = snapPointToNearestRoad(norm.x, norm.y);
            setSelectedTarget({
              id: 'custom',
              label,
              walkPoint: snapped.walkPoint,
              curbPoint: snapped.curbPoint,
              carParkSpot: snapped.carParkSpot,
            });
            if (activeDriveRef.current) {
              const drv = activeDriveRef.current;
              const path = buildRoadDrivePath({ x: drv.x, y: drv.y }, snapped.carParkSpot);
              drv.waypoints = path;
              drv.parkFinalPos = { ...snapped.carParkSpot };
              drv.walkExitPos = { ...snapped.walkPoint };
              walkGpsWaypointsRef.current = [];
              drv.autopilotTarget = {
                x: snapped.walkPoint.x,
                y: snapped.walkPoint.y,
                label,
                parkSpot: { ...snapped.carParkSpot },
                walkExit: { ...snapped.walkPoint },
              };
              drv.destLabel = label;
            } else {
              walkGpsWaypointsRef.current = buildRoadDrivePath(
                { x: charRef.current.x, y: charRef.current.y },
                snapped.walkPoint
              );
            }
            activeDestMarkerRef.current = {
              x: snapped.walkPoint.x,
              y: snapped.walkPoint.y,
              label,
            };
            setOpenInPostModal(false);
            showToast('ok', `🧭 Wyznaczono trasę GPS pod adres: ${norm.locationLabel}.`);
          }}
          onStartAutopilotExtra={() => handleToggleAutopilotExtraInPost(true)}
          isAutopilotExtraActive={autopilotExtraInPost}
        />
      )}

      {/* MORD Live Practical Interior Exam HUD + Touch Steering/Pedals */}
      {mordLukHud && (
        <>
          {/* Compact Top-Center Exam Telemetry Banner positioned cleanly below the rear-view mirror */}
          <div
            className={`pointer-events-auto fixed left-1/2 -translate-x-1/2 z-[65] w-[92vw] max-w-lg space-y-1.5 ${
              mordLukHud.examVehicle.motoSpec ? 'top-12' : 'top-[62px] sm:top-[68px]'
            }`}
          >
            <div className="rounded-xl bg-[#0d3b8e]/92 backdrop-blur-md text-white border border-[#facc15]/90 shadow-2xl px-3 py-2 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="font-black text-[#facc15] tracking-wide uppercase truncate">
                  EGZAMIN WORD · KAT. {mordLukHud.category} ·{' '}
                  {mordLukHud.stage === 'city_route' ? 'TRASA MIEJSKA' : 'PLAC MANEWROWY'}
                </span>
                <div className="flex items-center gap-1.5 font-mono font-bold shrink-0">
                  {mordLukHud.stage !== 'city_route' ? (
                    <span
                      className={`px-1.5 py-0.5 rounded ${
                        mordLukHud.attempt === 2
                          ? 'bg-amber-400 text-slate-950 font-black'
                          : 'bg-blue-900/80 text-blue-100'
                      }`}
                    >
                      Próba {mordLukHud.attempt}/2
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-200 border border-emerald-400/40">
                      Etap {mordLukHud.routeIndex + 1}/{mordLukHud.routeTotal}
                    </span>
                  )}
                  <span>·</span>
                  <span>{mordLukHud.speedKmh} km/h</span>
                </div>
              </div>
              <p className="text-[11px] font-semibold text-blue-50 leading-snug">
                <strong className="text-[#facc15]">{mordLukHud.examinerName}:</strong>{' '}
                „{mordLukHud.examinerLine}”
              </p>

              <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px] text-blue-200">
                <span className="truncate">
                  {mordLukHud.stage === 'city_route' ? (
                    <>
                      Cel:{' '}
                      <strong className="text-white">
                        {mordLukHud.routeWaypointLabel} ({mordLukHud.distanceToCheckpointM} m · limit{' '}
                        {mordLukHud.routeLimitKmh} km/h)
                      </strong>
                    </>
                  ) : (
                    <>
                      Zadanie:{' '}
                      <strong className="text-white">
                        {mordLukHud.stage === 'drive_forward'
                          ? 'Łuk przodem do Koperty B'
                          : mordLukHud.stage === 'reverse_curve'
                            ? 'Cofanie po łuku w lusterkach do Koperty A'
                            : mordLukHud.stage === 'yard_extra_task' && mordLukHud.extraYardTask
                              ? MORD_YARD_TASK_DEFINITIONS[mordLukHud.extraYardTask].shortLabel
                              : 'Łuk zaliczony · gotowy do trasy'}
                      </strong>
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    finishMordLukPracticalDrive(
                      false,
                      'Kandydat przerwał egzamin praktyczny.'
                    )
                  }
                  className="rounded-lg bg-rose-600/90 hover:bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white cursor-pointer shrink-0"
                >
                  Przerwij
                </button>
              </div>
            </div>

            {mordLukHud.stageBanner && (
              <div
                className={`rounded-xl px-3.5 py-2.5 text-center text-xs font-black shadow-xl border-2 space-y-2 ${
                  mordLukHud.stage === 'stage_passed' || mordLukHud.stage === 'luk_passed_ready'
                    ? 'bg-emerald-600/95 text-white border-emerald-200'
                    : 'bg-amber-500/95 text-slate-950 border-white'
                }`}
              >
                <p>„{mordLukHud.stageBanner}”</p>
                {mordLukHud.stage === 'luk_passed_ready' && (
                  <div className="pt-1 flex justify-center">
                    {!mordLukHud.extraYardTask ? (
                      <button
                        type="button"
                        onClick={() => {
                          const sess = mordLukSessionRef.current;
                          if (!sess) return;
                          sess.stage = 'city_route';
                          sess.routeIndex = 0;
                          sess.cityStopHoldSec = 0;
                          sess.offRoadGraceSec = 0;
                          sess.speedViolationSec = 0;
                          const firstWp = sess.routeWaypoints[0];
                          sess.examinerLine =
                            firstWp?.examinerInstruction ||
                            'Wyjedź przez bramę placu MORD na krótką trasę egzaminacyjną po mieście.';
                          sess.stageBanner = 'KRÓTKA TRASA EGZAMINACYJNA · KIERUJ SIĘ DO BRAMY MORD';
                          sess.stageBannerUntilMs = performance.now() + 4500;
                          setMordLukHud((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  stage: 'city_route',
                                  examinerLine: sess.examinerLine,
                                  stageBanner: sess.stageBanner,
                                  routeIndex: 0,
                                  routeWaypointLabel: firstWp?.label ?? 'Trasa miejska',
                                  routeLimitKmh: firstWp?.speedLimitKmh ?? 50,
                                }
                              : prev
                          );
                        }}
                        className="rounded-xl bg-white text-emerald-900 hover:bg-emerald-50 px-4 py-2 text-xs font-black shadow-md cursor-pointer"
                      >
                        Wyjedź na krótką trasę egzaminacyjną po mieście →
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const sess = mordLukSessionRef.current;
                          if (!sess || !sess.extraYardTask) return;
                          const def = MORD_YARD_TASK_DEFINITIONS[sess.extraYardTask];
                          sess.stage = 'yard_extra_task';
                          sess.examinerLine = `Wylosowane zadanie nr 2 na placu (kat. ${sess.booking.category}): ${def.title}. Podjedź pojazdem na wyznaczone stanowisko (${def.targetZoneLabel}) i zatrzymaj się w jego obrysie.`;
                          sess.stageBanner = `ZADANIE 2 NA PLACU: ${def.shortLabel.toUpperCase()}`;
                          sess.stageBannerUntilMs = performance.now() + 5000;
                          setMordLukHud((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  stage: 'yard_extra_task',
                                  examinerLine: sess.examinerLine,
                                  stageBanner: sess.stageBanner,
                                }
                              : prev
                          );
                        }}
                        className="rounded-xl bg-white text-emerald-900 hover:bg-emerald-50 px-4 py-2 text-xs font-black shadow-md cursor-pointer"
                      >
                        Przejdź do kolejnego zadania na placu manewrowym →
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Bottom Real-Physics Steering & Pedal Controls for MORD "L" Exam Car */}
          <div className="pointer-events-auto fixed bottom-3 inset-x-3 z-[65] flex items-end justify-between gap-3">
            {/* Left: Steering Left / Right */}
            <div className="flex items-center gap-1.5 touch-none">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setPadDir('left', true);
                }}
                onPointerUp={() => setPadDir('left', false)}
                onPointerLeave={() => setPadDir('left', false)}
                onPointerCancel={() => setPadDir('left', false)}
                className="min-h-[54px] w-16 rounded-2xl ring-1 ring-white/15 bg-slate-950/82 hover:bg-slate-900/90 active:bg-sky-600/90 active:scale-[0.97] backdrop-blur-xl text-slate-100 font-bold text-[11px] flex flex-col items-center justify-center gap-0.5 cursor-pointer touch-none shadow-xl transition-all"
                aria-label="Skręć w lewo"
              >
                <ChevronLeft className="w-4 h-4 shrink-0" />
                <span>Lewo</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setPadDir('right', true);
                }}
                onPointerUp={() => setPadDir('right', false)}
                onPointerLeave={() => setPadDir('right', false)}
                onPointerCancel={() => setPadDir('right', false)}
                className="min-h-[54px] w-16 rounded-2xl ring-1 ring-white/15 bg-slate-950/82 hover:bg-slate-900/90 active:bg-sky-600/90 active:scale-[0.97] backdrop-blur-xl text-slate-100 font-bold text-[11px] flex flex-col items-center justify-center gap-0.5 cursor-pointer touch-none shadow-xl transition-all"
                aria-label="Skręć w prawo"
              >
                <ChevronRight className="w-4 h-4 shrink-0" />
                <span>Prawo</span>
              </button>
            </div>

            {/* Right: Reverse/Brake & Gas/Forward */}
            <div className="flex items-center gap-1.5 touch-none">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setPadDir('down', true);
                }}
                onPointerUp={() => setPadDir('down', false)}
                onPointerLeave={() => setPadDir('down', false)}
                onPointerCancel={() => setPadDir('down', false)}
                className="min-h-[54px] px-4 rounded-2xl ring-1 ring-rose-500/50 bg-rose-950/80 hover:bg-rose-900/85 active:bg-rose-600 active:scale-[0.97] backdrop-blur-xl text-rose-100 font-bold text-[11px] flex flex-col items-center justify-center gap-0.5 cursor-pointer touch-none shadow-xl transition-all whitespace-nowrap"
              >
                <OctagonAlert className="w-4 h-4 text-rose-300 shrink-0" />
                <span>Hamulec</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setPadDir('up', true);
                }}
                onPointerUp={() => setPadDir('up', false)}
                onPointerLeave={() => setPadDir('up', false)}
                onPointerCancel={() => setPadDir('up', false)}
                className="min-h-[54px] px-5 rounded-2xl ring-1 ring-emerald-500/50 bg-emerald-950/80 hover:bg-emerald-900/85 active:bg-emerald-500 active:text-slate-950 active:scale-[0.97] backdrop-blur-xl text-emerald-50 font-bold text-[11px] flex flex-col items-center justify-center gap-0.5 cursor-pointer touch-none shadow-xl transition-all whitespace-nowrap"
              >
                <ArrowUp className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Gaz</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* MORD 4-Room Facility Modal */}
      {openMordFacilityRoom && (
        <MordFacilityModal
          save={save}
          initialRoom={openMordFacilityRoom}
          onClose={() => setOpenMordFacilityRoom(null)}
          onUpdateSave={onUpdateSave}
          onStartPracticalExam={(bk) => {
            setOpenMordFacilityRoom(null);
            setActiveMordPracticalBooking(bk);
          }}
          onOpenMordPhoneApp={onOpenMordApp}
        />
      )}

      {/* MORD Practical Exam Step 1: Examiner Greeting + Vehicle Inspection */}
      {activeMordPracticalBooking && (
        <MordPracticalVehicleCheckModal
          save={save}
          booking={activeMordPracticalBooking}
          onProceedToManeuveringYard={(examiner) =>
            startMordLukPracticalDrive(activeMordPracticalBooking, examiner)
          }
          onFailVehicleCheck={(examiner, reason) => {
            const bk = activeMordPracticalBooking;
            setActiveMordPracticalBooking(null);
            const res = finalizeMordPracticalExam(save, {
              bookingId: bk.id,
              passed: false,
              examinerName: examiner.fullName,
              reasonNote: reason,
            });
            onUpdateSave(res.nextState);
            playLiveSfx('alarm');
            setMordPracticalResultModal({
              passed: false,
              examiner,
              reasonNote: reason,
              date: save.currentDate,
              timeMinutes: save.currentTimeMinutes,
              category: bk.category,
            });
          }}
          onCancel={() => setActiveMordPracticalBooking(null)}
        />
      )}

      {/* MORD Official Practical Exam Final Result Modal */}
      {mordPracticalResultModal && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/85 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white text-slate-900 shadow-2xl border-2 border-[#0d3b8e] overflow-hidden">
            <div
              className={`px-5 py-4 text-white border-b-4 border-[#facc15] ${
                mordPracticalResultModal.passed ? 'bg-emerald-700' : 'bg-rose-700'
              }`}
            >
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-90">
                Protokół Egzaminu Państwowego MORD · Kategoria {formatLicenseCategoryCode(mordPracticalResultModal.category)}
              </p>
              <h3 className="text-lg font-black mt-1 leading-tight">
                {mordPracticalResultModal.passed
                  ? 'GRATULACJE! EGZAMIN PAŃSTWOWY ZDANY POZYTYWNIE'
                  : 'EGZAMIN PRAKTYCZNY ZAKOŃCZONY WYNIKIEM NEGATYWNYM'}
              </h3>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <div>
                  <span className="text-[10px] text-slate-500 block">Data i godzina</span>
                  <span className="font-mono font-bold text-slate-900">
                    {mordPracticalResultModal.date} · {formatGameTime(mordPracticalResultModal.timeMinutes)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Egzaminator</span>
                  <span className="font-bold text-slate-900">
                    {mordPracticalResultModal.examiner.fullName}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] text-slate-500 block">Komentarz egzaminatora</span>
                  <span className="text-slate-800 italic">
                    „{mordPracticalResultModal.passed
                      ? mordPracticalResultModal.examiner.passLine
                      : mordPracticalResultModal.examiner.failLine}”
                  </span>
                </div>
              </div>

              {mordPracticalResultModal.passed ? (() => {
                const catSpec = DRIVING_LICENSE_CATEGORIES[mordPracticalResultModal.category];
                const ageCheck = evaluateLicenseAgeEligibility(
                  save.birthDate,
                  save.currentDate,
                  catSpec.minAgeYears
                );
                return (
                  <div className="rounded-xl bg-blue-50 border border-blue-200 p-3.5 text-xs text-slate-800 space-y-1">
                    <p className="font-black text-[#0d3b8e]">
                      Wydanie Prawa Jazdy kategorii {catSpec.displayCode} — 30 minut
                    </p>
                    {ageCheck.canPickupDocument ? (
                      <p className="leading-relaxed">
                        Uruchomiono <strong>30-minutowy licznik czasu w grze</strong>. Po jego upływie dokument prawa jazdy kategorii {catSpec.displayCode} wygeneruje się automatycznie ze statusem <strong>„DOKUMENT GOTOWY DO ODBIORU”</strong> — odbierz go w aplikacji MORD lub w Biurze MORD, aby aktywować uprawnienia w <strong>mObywatelu</strong>!
                      </p>
                    ) : (
                      <p className="leading-relaxed">
                        Egzamin zdany w oknie wcześniejszego przystąpienia (-3 mies.). Uruchomiono <strong>30-minutowy wydruk blankietu kat. {catSpec.displayCode}</strong>, a odbiór dokumentu i aktywacja uprawnień nastąpią po ukończeniu <strong>{catSpec.minAgeYears} lat</strong> (od <strong className="font-mono">{formatDatePL(ageCheck.fullMinAgeDate)}</strong>).
                      </p>
                    )}
                  </div>
                );
              })() : (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-900">
                  <strong>Powód:</strong> {mordPracticalResultModal.reasonNote} Możesz zapisać się na kolejny termin egzaminu praktycznego w aplikacji <strong>MORD</strong> (5–50 dni).
                </div>
              )}

              <button
                type="button"
                onClick={() => setMordPracticalResultModal(null)}
                className="w-full min-h-[44px] rounded-xl bg-[#0d3b8e] hover:bg-[#092b69] text-white text-xs font-black cursor-pointer"
              >
                Zamknij protokół egzaminacyjny
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Żabka Cart & Checkout Modal (Zakupy -> Ekwipunek) */}
      {openZabkaModal && (() => {
        const cartEntries = Object.entries(zabkaCart)
          .filter(([, q]) => q > 0)
          .map(([itemId, quantity]) => ({ itemId, quantity }));
        const cartItemsCount = cartEntries.reduce((s, e) => s + e.quantity, 0);
        const cartTotal = cartEntries.reduce((s, e) => {
          const spec = ZABKA_ITEMS.find((i) => i.id === e.itemId);
          return s + (spec ? spec.price * e.quantity : 0);
        }, 0);
        const projectedCap = backpackCount + cartItemsCount;
        const filteredZabka =
          zabkaCategory === 'all'
            ? ZABKA_ITEMS
            : ZABKA_ITEMS.filter((i) => i.category === zabkaCategory);

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl border border-emerald-500/40 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 shadow-2xl space-y-3">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5 shrink-0">
                <div>
                  <h3 className="font-display font-bold text-base text-emerald-700 dark:text-emerald-400">
                    🛒 Sklep Żabka 24h — Koszyk i Kasa
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Bank: <strong className="text-slate-900 dark:text-slate-200">{formatPLN(bankBal)}</strong> · Portfel:{' '}
                    <strong className="text-slate-900 dark:text-slate-200">{formatPLN(cashBal)}</strong> · Plecak:{' '}
                    <strong className={projectedCap > MAX_BACKPACK_CAPACITY ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-300'}>
                      {backpackCount}
                      {cartItemsCount > 0 ? `+${cartItemsCount}` : ''}/{MAX_BACKPACK_CAPACITY} szt.
                    </strong>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      handleStartShopRobbery({
                        id: activeInteriorBuilding?.id ?? 'zabka',
                        name: activeInteriorBuilding?.name ?? 'Żabka 24h',
                        serviceKey: 'zabka',
                      })
                    }
                    className="rounded-lg border border-rose-500/70 bg-rose-700 hover:bg-rose-600 px-2.5 py-1.5 text-[11px] font-black text-white shadow cursor-pointer"
                  >
                    🔫 Napadnij na kasę
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenZabkaModal(false)}
                    className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Category Filter Tabs */}
              <div className="flex flex-wrap gap-1.5 shrink-0">
                {INVENTORY_CATEGORIES.filter((cat) => cat.id !== 'medicine').map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setZabkaCategory(cat.id)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1 ${
                      zabkaCategory === cat.id
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.label}</span>
                  </button>
                ))}
              </div>

              {/* Product List with + / - Cart Steppers */}
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {filteredZabka.map((item) => {
                  const adultLocked = item.requiresAdult && ageYears < 18;
                  const qtyInCart = zabkaCart[item.id] || 0;
                  const canAddMore = !adultLocked && projectedCap < MAX_BACKPACK_CAPACITY;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3 flex items-center justify-between gap-2.5 ${
                        adultLocked
                          ? 'border-slate-200/70 dark:border-slate-800/60 bg-slate-100/70 dark:bg-slate-900/40 opacity-60'
                          : qtyInCart > 0
                            ? 'border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/25'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-base leading-none">{item.icon}</span>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">{item.name}</p>
                          <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                            {formatPLN(item.price)}
                          </span>
                          {item.requiresAdult && (
                            <span
                              className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                                adultLocked
                                  ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/40'
                                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/40'
                              }`}
                            >
                              18+
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300/90 mt-0.5">
                          {item.effectSummary}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">{item.description}</p>
                      </div>

                      {adultLocked ? (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-50 dark:bg-rose-950/60 px-2.5 py-1.5 text-[10px] font-bold text-rose-700 dark:text-rose-300 shrink-0">
                          <Lock className="w-3 h-3" />
                          Od 18 lat
                        </span>
                      ) : (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={qtyInCart <= 0}
                            onClick={() =>
                              setZabkaCart((prev) => ({
                                ...prev,
                                [item.id]: Math.max(0, (prev[item.id] || 0) - 1),
                              }))
                            }
                            aria-label={`Usuń ${item.name} z koszyka`}
                            className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center font-bold text-slate-900 dark:text-white cursor-pointer"
                          >
                            −
                          </button>
                          <span className="min-w-[24px] text-center font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                            {qtyInCart}
                          </span>
                          <button
                            type="button"
                            disabled={!canAddMore}
                            onClick={() =>
                              setZabkaCart((prev) => ({
                                ...prev,
                                [item.id]: (prev[item.id] || 0) + 1,
                              }))
                            }
                            aria-label={`Dodaj ${item.name} do koszyka`}
                            className="w-8 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 disabled:cursor-not-allowed flex items-center justify-center font-bold text-white cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Checkout Footer */}
              <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-2.5 shrink-0">
                <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Płatność:</span>
                    <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 p-0.5">
                      <button
                        type="button"
                        onClick={() => setShopPayMethod('bank')}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                          shopPayMethod === 'bank' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Karta / BLIK
                      </button>
                      <button
                        type="button"
                        onClick={() => setShopPayMethod('cash')}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                          shopPayMethod === 'cash' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Gotówka
                      </button>
                    </div>
                  </div>

                  {cartItemsCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setZabkaCart({})}
                      className="text-[11px] text-slate-500 dark:text-slate-400 hover:text-rose-500 underline cursor-pointer"
                    >
                      Wyczyść koszyk
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={cartItemsCount === 0}
                  onClick={() => {
                    const res = checkoutZabkaCart(save, cartEntries, shopPayMethod);
                    if (res.error) {
                      playLiveSfx('lock_miss');
                      showToast('err', res.error);
                    } else {
                      onUpdateSave(res.nextState);
                      playLiveSfx('cash');
                      setZabkaCart({});
                      showToast('ok', res.message || 'Zakupy trafiły do Ekwipunku!');
                    }
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 disabled:cursor-not-allowed px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
                >
                  {cartItemsCount === 0
                    ? 'Dodaj produkty do koszyka (+)'
                    : `💳 Zatwierdź koszyk przy kasie (${cartItemsCount} szt. · ${formatPLN(cartTotal)})`}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 🕶️ DILER / CYGAN Z TYŁU ŻABKI MODAL (TYLKO GOTÓWKA FIZYCZNA) */}
      {openCyganModal && (() => {
        const selectedSpec = STREET_SUBSTANCES[cyganSelectedId];
        const totalCost = calculateDealerPrice(cyganSelectedId, cyganGrams);
        const canAfford = cashBal >= totalCost;
        const hasBalaclava = Boolean(save.equippedGear?.balaclavaId);
        const carriedCannabis = subState.backpack.cannabisGrams;
        const carriedPowder = subState.backpack.whitePowderGrams;

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/70 dark:bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl border border-purple-500/50 bg-slate-950 text-slate-100 p-4 shadow-2xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 shrink-0">
                <div>
                  <h3 className="font-display font-bold text-base text-purple-300 flex items-center gap-2">
                    <span>🕶️</span>
                    <span>Cygan — Zaułek za Żabką</span>
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Portfel (gotówka): <strong className="text-emerald-400 font-mono">{formatPLN(cashBal)}</strong> · Towar przy sobie:{' '}
                    <strong className="text-purple-300 font-mono">{formatGramsPL(getTotalCarriedDrugGrams(subState.backpack))}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenCyganModal(false)}
                  className="w-8 h-8 rounded-lg hover:bg-slate-800 flex items-center justify-center cursor-pointer text-slate-300"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Risk & Surveillance Meter + Cash-only Policy */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3 space-y-2 shrink-0">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-amber-300">
                    💵 Płatność WYŁĄCZNIE gotówką z portfela
                  </span>
                  <span className="rounded-lg border border-emerald-500/50 bg-emerald-950/70 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    🛡️ Zakup i posiadanie bez kontroli
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  Zero terminali, zero BLIK-a, zero logów w mBanku. {cyganAvailability.witnessNote}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] pt-0.5">
                  <span className={hasBalaclava ? 'text-emerald-400 font-bold' : 'text-slate-300 font-medium'}>
                    {hasBalaclava
                      ? '🥷 Kominiarka założona — pełna dyskrecja w zaułku'
                      : '🕶️ Cichy zaułek — dyskretny odbiór bez patroli na mieście'}
                  </span>
                  <span className="text-slate-400">{cyganAvailability.statusLabel}</span>
                </div>
              </div>

              {/* Body */}
              <div className="overflow-y-auto pr-1 space-y-3">
                {!cyganAvailability.isPresent ? (
                  <div className="rounded-xl border border-amber-500/40 bg-amber-950/40 p-3 text-xs text-amber-100 space-y-1">
                    <p className="font-bold">🕶️ Cygana nie ma teraz w zaułku.</p>
                    <p className="text-[11px] text-amber-200/85">
                      Najczęściej pojawia się po zmroku między <strong>18:00 a 04:00</strong>. W dzień wpada tu tylko sporadycznie.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Product Selector */}
                    <div className="grid grid-cols-2 gap-2">
                      {(['cannabis', 'white_powder'] as StreetSubstanceId[]).map((pid) => {
                        const item = STREET_SUBSTANCES[pid];
                        const active = cyganSelectedId === pid;
                        return (
                          <button
                            key={pid}
                            type="button"
                            onClick={() => {
                              setCyganSelectedId(pid);
                              setCyganGrams(1);
                            }}
                            className={`rounded-xl border p-2.5 text-left transition-colors cursor-pointer space-y-1 ${
                              active
                                ? 'border-purple-400 bg-purple-950/60'
                                : 'border-slate-800 bg-slate-900/75 hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-white">
                                {item.icon} {item.shortName}
                              </span>
                              <span className="font-mono text-[11px] font-black text-emerald-400">
                                {item.unitPricePln} zł/g
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-400 leading-snug">{item.tagline}</p>
                          </button>
                        );
                      })}
                    </div>

                    {/* Quantity Presets + Stepper */}
                    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">
                          {selectedSpec.icon} {selectedSpec.name}
                        </span>
                        <span className="font-mono text-sm font-black text-emerald-400 tabular-nums">
                          {formatPLN(totalCost)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug">
                        {selectedSpec.description}
                      </p>

                      <div className="grid grid-cols-4 gap-1.5">
                        {selectedSpec.presets.map((p) => {
                          const active = cyganGrams === p.grams;
                          return (
                            <button
                              key={p.grams}
                              type="button"
                              onClick={() => setCyganGrams(p.grams)}
                              className={`rounded-lg border px-2 py-1.5 text-center cursor-pointer transition-colors ${
                                active
                                  ? 'border-purple-400 bg-purple-600 text-white'
                                  : 'border-slate-700 bg-slate-950 text-slate-200 hover:border-slate-500'
                              }`}
                            >
                              <div className="font-mono text-xs font-black">{p.grams}g</div>
                              <div className="font-mono text-[10px] opacity-85">{p.pricePln} zł</div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-1">
                        <span className="text-[11px] text-slate-400">Własna ilość (1–25g):</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={cyganGrams <= 1}
                            onClick={() => setCyganGrams((g) => Math.max(1, g - 1))}
                            className="w-9 h-9 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 disabled:opacity-40 font-bold text-white cursor-pointer"
                          >
                            −
                          </button>
                          <span className="min-w-[42px] text-center font-mono text-sm font-black text-white tabular-nums">
                            {cyganGrams}g
                          </span>
                          <button
                            type="button"
                            disabled={cyganGrams >= 25}
                            onClick={() => setCyganGrams((g) => Math.min(25, g + 1))}
                            className="w-9 h-9 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 disabled:opacity-40 font-bold text-white cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          const res = buySubstanceFromCygan(save, cyganSelectedId, cyganGrams);
                          if (res.error) {
                            playLiveSfx('lock_miss');
                            showToast('err', res.error);
                            return;
                          }
                          onUpdateSave(res.nextState);
                          playLiveSfx(res.caughtByPolice ? 'alarm' : 'cash');
                          showToast(res.caughtByPolice ? 'err' : 'ok', res.message || 'Kupiono towar.');
                        }}
                        className="w-full min-h-[44px] rounded-xl bg-purple-600 hover:bg-purple-500 disabled:bg-slate-800 disabled:text-slate-500 text-xs font-extrabold text-white cursor-pointer disabled:cursor-not-allowed"
                      >
                        {canAfford
                          ? `💵 Zapłać gotówką ${formatPLN(totalCost)} i odbierz ${cyganGrams}g`
                          : `Za mało gotówki w portfelu (brakuje ${formatPLN(totalCost - cashBal)})`}
                      </button>
                    </div>
                  </>
                )}

                {/* Quick Hidden Use in Dark Alley */}
                {(carriedCannabis >= 0.2 || carriedPowder >= 0.2) && (() => {
                  const alleyCannabisDose =
                    carriedCannabis >= 0.2
                      ? roundGrams(Math.min(carriedCannabis, Math.max(0.2, cyganUseCannabisGrams || 0.5)))
                      : 0.5;
                  const alleyPowderDose =
                    carriedPowder >= 0.2
                      ? roundGrams(Math.min(carriedPowder, Math.max(0.2, cyganUsePowderGrams || 0.5)))
                      : 0.5;
                  return (
                    <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/35 p-3 space-y-2.5">
                      <p className="text-[11px] font-bold text-emerald-300">
                        🕶️ Jesteś w ukryciu w ciemnym zaułku za Żabką — wybierz dawkę i skorzystaj:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {carriedCannabis >= 0.2 && (
                          <div className="rounded-lg border border-emerald-500/30 bg-slate-950/60 p-2 space-y-1.5">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="font-semibold text-emerald-200">🌿 Susz (masz {formatGramsPL(carriedCannabis)})</span>
                              <span className="font-mono font-bold text-emerald-400">{formatGramsPL(alleyCannabisDose)}</span>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {[0.5, 1, 2, 3].map((p) => (
                                <button
                                  key={p}
                                  type="button"
                                  disabled={carriedCannabis < p}
                                  onClick={() => setCyganUseCannabisGrams(p)}
                                  className={`px-1.5 py-0.5 rounded border text-[10px] font-bold cursor-pointer disabled:opacity-35 ${
                                    Math.abs(alleyCannabisDose - p) < 0.05
                                      ? 'border-emerald-400 bg-emerald-600 text-white'
                                      : 'border-slate-700 bg-slate-900 text-slate-300'
                                  }`}
                                >
                                  {formatGramsPL(p)}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => setCyganUseCannabisGrams(carriedCannabis)}
                                className={`px-1.5 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
                                  Math.abs(alleyCannabisDose - carriedCannabis) < 0.05
                                    ? 'border-emerald-400 bg-emerald-600 text-white'
                                    : 'border-slate-700 bg-slate-900 text-slate-300'
                                }`}
                              >
                                Max
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const res = useStreetSubstance(
                                  save,
                                  'cannabis',
                                  alleyCannabisDose,
                                  'zabka_alley',
                                  false
                                );
                                if (res.error) {
                                  showToast('err', res.error);
                                  return;
                                }
                                onUpdateSave(res.nextState);
                                window.dispatchEvent(
                                  new CustomEvent<InventoryUsedEventDetail>('mylifelab:item-used', {
                                    detail: {
                                      text:
                                        alleyCannabisDose >= 3.0
                                          ? `🌿 Potężny buch (${formatGramsPL(alleyCannabisDose)})...`
                                          : alleyCannabisDose >= 1.5
                                            ? `🌿 Mocne uderzenie (${formatGramsPL(alleyCannabisDose)})...`
                                            : '🌿 Błogi spokój...',
                                      isTobacco: true,
                                      isVape: false,
                                      isAlcohol: false,
                                      isCannabis: true,
                                      smokeDurationMs: Math.min(34000, Math.round(18000 + alleyCannabisDose * 4500)),
                                      doseGrams: alleyCannabisDose,
                                      itemId: 'cannabis',
                                    },
                                  })
                                );
                                playLiveSfx('cash');
                                showToast('ok', res.message || 'Zapalono w zaułku.');
                              }}
                              className="w-full min-h-[36px] rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 text-[11px] font-bold text-white cursor-pointer"
                            >
                              🌿 Zapal w zaułku (−{formatGramsPL(alleyCannabisDose)})
                            </button>
                          </div>
                        )}
                        {carriedPowder >= 0.2 && (
                          <div className="rounded-lg border border-sky-500/30 bg-slate-950/60 p-2 space-y-1.5">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="font-semibold text-sky-200">❄️ Proszek (masz {formatGramsPL(carriedPowder)})</span>
                              <span className="font-mono font-bold text-sky-400">{formatGramsPL(alleyPowderDose)}</span>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {[0.2, 0.5, 1, 2].map((p) => (
                                <button
                                  key={p}
                                  type="button"
                                  disabled={carriedPowder < p}
                                  onClick={() => setCyganUsePowderGrams(p)}
                                  className={`px-1.5 py-0.5 rounded border text-[10px] font-bold cursor-pointer disabled:opacity-35 ${
                                    Math.abs(alleyPowderDose - p) < 0.05
                                      ? 'border-sky-400 bg-sky-600 text-white'
                                      : 'border-slate-700 bg-slate-900 text-slate-300'
                                  }`}
                                >
                                  {formatGramsPL(p)}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => setCyganUsePowderGrams(carriedPowder)}
                                className={`px-1.5 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
                                  Math.abs(alleyPowderDose - carriedPowder) < 0.05
                                    ? 'border-sky-400 bg-sky-600 text-white'
                                    : 'border-slate-700 bg-slate-900 text-slate-300'
                                }`}
                              >
                                Max
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const res = useStreetSubstance(
                                  save,
                                  'white_powder',
                                  alleyPowderDose,
                                  'zabka_alley',
                                  false
                                );
                                if (res.error) {
                                  showToast('err', res.error);
                                  return;
                                }
                                onUpdateSave(res.nextState);
                                window.dispatchEvent(
                                  new CustomEvent<InventoryUsedEventDetail>('mylifelab:item-used', {
                                    detail: {
                                      text: res.isOverdose
                                        ? '⚡ ZA DUŻA DAWKA!'
                                        : `❄️ Pobudzenie (${formatGramsPL(alleyPowderDose)})!`,
                                      isTobacco: false,
                                      isVape: false,
                                      isAlcohol: false,
                                      doseGrams: alleyPowderDose,
                                      itemId: 'white_powder',
                                    },
                                  })
                                );
                                playLiveSfx('cash');
                                showToast('ok', res.message || 'Zażyto w zaułku.');
                              }}
                              className="w-full min-h-[36px] rounded-lg bg-sky-600 hover:bg-sky-500 px-3 text-[11px] font-bold text-white cursor-pointer"
                            >
                              ❄️ Zażyj w zaułku (−{formatGramsPL(alleyPowderDose)})
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Gas Station Refuel & 24/7 Alcohol Shelf Modal */}
      {openGasModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl border border-rose-500/40 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5 shrink-0">
              <div>
                <h3 className="font-display font-bold text-base text-rose-600 dark:text-rose-400">
                  ⛽ Stacja Paliw ORLEN — Dystrybutor i Sklep 24/7
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Bank: {formatPLN(bankBal)} · Portfel: {formatPLN(cashBal)} · Plecak: {backpackCount}/{MAX_BACKPACK_CAPACITY}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleStartShopRobbery({
                      id: 'gas_station_orlen',
                      name: 'Stacja Paliw ORLEN 24/7',
                      serviceKey: 'gas_station',
                    })
                  }
                  className="rounded-lg border border-rose-500/70 bg-rose-700 hover:bg-rose-600 px-2.5 py-1.5 text-[11px] font-black text-white shadow cursor-pointer"
                >
                  🔫 Napadnij na kasę
                </button>
                <button
                  type="button"
                  onClick={() => setOpenGasModal(false)}
                  className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Section Tabs: Tankowanie vs Alkohole 24/7 */}
            <div className="grid grid-cols-2 gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setGasModalTab('fuel')}
                className={`rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                  gasModalTab === 'fuel'
                    ? 'border-rose-500 bg-rose-600 text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                }`}
              >
                ⛽ Tankowanie pojazdu
              </button>
              <button
                type="button"
                onClick={() => setGasModalTab('alcohol')}
                className={`rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                  gasModalTab === 'alcohol'
                    ? 'border-amber-500 bg-amber-600 text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                }`}
              >
                🍺 Alkohole (24/7)
              </button>
            </div>

            <div className="flex items-center justify-between text-xs shrink-0">
              <span className="text-slate-500 dark:text-slate-400">Płatność przy kasie stacji:</span>
              <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 p-0.5">
                <button
                  type="button"
                  onClick={() => setShopPayMethod('bank')}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    shopPayMethod === 'bank' ? 'bg-rose-600 text-white' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Karta / BLIK
                </button>
                <button
                  type="button"
                  onClick={() => setShopPayMethod('cash')}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    shopPayMethod === 'cash' ? 'bg-rose-600 text-white' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Gotówka
                </button>
              </div>
            </div>

            {gasModalTab === 'fuel' ? (
              !hasOwnedCars ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                  Nie posiadasz własnego samochodu do zatankowania. Przełącz na zakładkę „🍺 Alkohole (24/7)”, aby zrobić zakupy w sklepie stacji.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {/* Standard EFECTA 95 vs Premium VERVA 98 selector */}
                  <div className="grid grid-cols-2 gap-2 shrink-0">
                    {(['standard', 'premium'] as const).map((fq) => {
                      const spec = FUEL_QUALITY_SPECS[fq];
                      const active = selectedFuelQuality === fq;
                      return (
                        <button
                          key={fq}
                          type="button"
                          onClick={() => setSelectedFuelQuality(fq)}
                          className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                            active
                              ? fq === 'premium'
                                ? 'border-amber-500 bg-amber-500/15 text-amber-900 dark:text-amber-200 ring-1 ring-amber-500/40'
                                : 'border-rose-500 bg-rose-500/15 text-rose-900 dark:text-rose-200 ring-1 ring-rose-500/40'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold">
                              {fq === 'premium' ? '⚡ VERVA 98 Premium' : '⛽ EFECTA 95 Standard'}
                            </span>
                            <span className="text-[11px] font-mono font-bold">
                              {spec.pricePerLiter.toFixed(2).replace('.', ',')} zł/L
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                            {spec.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {usableOwnedCars.map((c) => {
                      const fuel = Math.round(c.fuelPct ?? 100);
                      const isCarPremium = c.fuelQuality === 'premium';
                      const missing = Math.max(0, 100 - fuel);
                      const chosenSpec = FUEL_QUALITY_SPECS[selectedFuelQuality];
                      const canUpgradeFullToPremium =
                        missing < 1 && selectedFuelQuality === 'premium' && !isCarPremium;
                      const estCost = canUpgradeFullToPremium
                        ? Math.round(5 * chosenSpec.pricePerLiter)
                        : missing < 1
                          ? 0
                          : Math.max(
                              15,
                              Math.round(Math.max(1, Math.round(missing * 0.55)) * chosenSpec.pricePerLiter)
                            );
                      const btnDisabled = fuel >= 100 && !canUpgradeFullToPremium;
                      return (
                        <div
                          key={c.id}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 p-3 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {c.config.brand} {c.config.modelName}
                              </p>
                              {isCarPremium ? (
                                <span className="rounded bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 text-[9px] font-bold text-amber-600 dark:text-amber-300">
                                  ⚡ VERVA 98
                                </span>
                              ) : (
                                <span className="rounded bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600 dark:text-slate-400">
                                  EFECTA 95
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                              Paliwo: {fuel}% · Czystość: {Math.round(c.cleanlinessPct ?? 100)}% {isCarPremium ? '· -28% spalania' : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {(c.cleanlinessPct ?? 100) < 99 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const res = washUberCar(save, c.id, shopPayMethod);
                                  if (!res.ok) {
                                    showToast('err', res.message);
                                  } else {
                                    onUpdateSave(res.nextSave);
                                    playLiveSfx('cash');
                                    showToast('ok', res.message);
                                  }
                                }}
                                className="rounded-lg px-2.5 py-1.5 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer shrink-0"
                                title="Myjnia automatyczna + odkurzanie wnętrza (45 zł)"
                              >
                                🧼 Myjnia ({UBER_COSTS.carWashPln} zł)
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={btnDisabled}
                              onClick={() => {
                                const res = refuelOwnedCar(save, c.id, shopPayMethod, selectedFuelQuality);
                                if (res.error) {
                                  showToast('err', res.error);
                                } else {
                                  onUpdateSave(res.nextState);
                                  playLiveSfx('cash');
                                  showToast('ok', res.message || 'Zatankowano do pełna!');
                                }
                              }}
                              className={`rounded-lg px-3 py-1.5 text-xs font-bold shrink-0 ${
                                btnDisabled
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 cursor-default'
                                  : selectedFuelQuality === 'premium'
                                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                                    : 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer'
                              }`}
                            >
                              {btnDisabled
                                ? isCarPremium
                                  ? 'Pełny bak (VERVA 98)'
                                  : 'Pełny bak'
                                : canUpgradeFullToPremium
                                  ? `Ulepsz do VERVA 98 (~${estCost} zł)`
                                  : `${selectedFuelQuality === 'premium' ? '⚡ VERVA 98' : '⛽ Do pełna'} (~${estCost} zł)`}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )
            ) : (
              <div className="space-y-2 overflow-y-auto pr-1">
                {GAS_STATION_ALCOHOL_ITEMS.map((item) => {
                  const adultLocked = ageYears < 18;
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 p-3 flex items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-base">{item.icon}</span>
                          <span className="text-xs font-bold text-slate-900 dark:text-white">{item.name}</span>
                          <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
                            {formatPLN(item.price)}
                          </span>
                          <span className="rounded bg-amber-500/15 border border-amber-500/40 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 dark:text-amber-300">
                            18+
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 mt-0.5">
                          {item.effectSummary}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">{item.description}</p>
                      </div>

                      {adultLocked ? (
                        <span className="rounded-lg border border-rose-500/40 bg-rose-50 dark:bg-rose-950/60 px-2.5 py-1.5 text-[10px] font-bold text-rose-700 dark:text-rose-300 shrink-0">
                          🔒 Od 18 lat
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const res = buyGasStationAlcoholItem(save, item.id, shopPayMethod);
                            if (res.error) {
                              showToast('err', res.error);
                            } else {
                              onUpdateSave(res.nextState);
                              playLiveSfx('cash');
                              showToast('ok', res.message || `Kupiono ${item.name} do Ekwipunku!`);
                            }
                          }}
                          className="rounded-xl bg-amber-600 hover:bg-amber-500 px-3 py-2 text-xs font-bold text-white shrink-0 cursor-pointer"
                        >
                          Kup do Ekwipunku
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 🪖 SKLEP MILITARIA 24 MODAL */}
      {openMilitariaModal && (() => {
        const filteredMilitaria =
          militariaDept === 'all'
            ? MILITARIA_ITEMS
            : MILITARIA_ITEMS.filter((i) =>
                militariaDept === 'defense'
                  ? i.militariaSlot === 'knife' || i.militariaSlot === 'gas_pistol'
                  : militariaDept === 'disguise'
                    ? i.militariaSlot === 'balaclava'
                    : militariaDept === 'gloves'
                      ? i.militariaSlot === 'gloves'
                      : i.militariaSlot === 'ammo'
              );
        const equipped = save.equippedGear ?? {
          glovesId: null,
          balaclavaId: null,
          weaponId: null,
        };
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/65 dark:bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl border border-lime-500/45 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 shadow-2xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5 shrink-0">
                <div>
                  <h3 className="font-display font-bold text-base text-lime-700 dark:text-lime-400">
                    🪖 Sklep Militaria 24 — Samoobrona, Taktyka i Sprzęt
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Bank: <strong>{formatPLN(bankBal)}</strong> · Gotówka: <strong>{formatPLN(cashBal)}</strong> · Plecak:{' '}
                    <strong>{backpackCount}/{MAX_BACKPACK_CAPACITY}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenMilitariaModal(false)}
                  className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Payment Method + Traceability Advisory */}
              <div className="rounded-xl border border-amber-500/35 bg-amber-50/80 dark:bg-amber-950/30 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
                <div className="space-y-0.5">
                  <p className="font-bold text-amber-900 dark:text-amber-200">
                    {shopPayMethod === 'cash'
                      ? '💵 Płatność gotówką — brak śladu w historii mBanku!'
                      : '⚠️ Płatność Kartą / BLIK zostawia ślad dowodowy w historii mBanku!'}
                  </p>
                  <p className="text-[10px] text-amber-800/90 dark:text-amber-300/80">
                    Policja sprawdza bilingi bankowe po rozbojach i włamaniach. Kupno kominiarki, noża czy pistoletu gazowego gotówką chroni przed namierzeniem.
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShopPayMethod('cash')}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                      shopPayMethod === 'cash' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    💵 Gotówka
                  </button>
                  <button
                    type="button"
                    onClick={() => setShopPayMethod('bank')}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                      shopPayMethod === 'bank' ? 'bg-amber-600 text-white' : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    💳 Karta / BLIK
                  </button>
                </div>
              </div>

              {/* Department Filter */}
              <div className="flex flex-wrap gap-1.5 shrink-0">
                {[
                  { id: 'all' as const, label: 'Wszystkie działy' },
                  { id: 'defense' as const, label: '🔪 Noże i Pistolety gazowe' },
                  { id: 'disguise' as const, label: '🥷 Kominiarki i Maskowanie' },
                  { id: 'gloves' as const, label: '🧤 Rękawiczki' },
                  { id: 'tools' as const, label: '🔫 Wkłady i Amunicja' },
                ].map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setMilitariaDept(d.id)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                      militariaDept === d.id
                        ? 'border-lime-500 bg-lime-50 dark:bg-lime-500/20 text-lime-800 dark:text-lime-200'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              {/* Items List */}
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {filteredMilitaria.map((item) => {
                  const invEntry = (save.backpack || []).find((e) => e.itemId === item.id && e.quantity > 0);
                  const ownedQty = invEntry?.quantity ?? 0;
                  const isEquipped =
                    equipped.glovesId === item.id ||
                    equipped.balaclavaId === item.id ||
                    equipped.weaponId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 p-3 flex items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-base">{item.icon}</span>
                          <span className="text-xs font-bold text-slate-900 dark:text-white">{item.name}</span>
                          <span className="font-mono text-xs font-bold text-lime-700 dark:text-lime-400">
                            {formatPLN(item.price)}
                          </span>
                          {ownedQty > 0 && (
                            <span className="rounded bg-emerald-500/15 border border-emerald-500/40 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                              W plecaku: {ownedQty} szt.
                            </span>
                          )}
                          {isEquipped && (
                            <span className="rounded bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 text-[9px] font-bold text-amber-800 dark:text-amber-200">
                              ⚡ ZAŁOŻONO
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-semibold text-lime-700 dark:text-lime-300 mt-0.5">
                          {item.effectSummary}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">{item.description}</p>
                      </div>

                      <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                        {ownedQty > 0 && item.militariaSlot && item.militariaSlot !== 'ammo' && (
                          <button
                            type="button"
                            onClick={() => {
                              const res = toggleEquipMilitariaItem(save, item.id);
                              if (!res.error) {
                                onUpdateSave(res.nextState);
                                showToast('ok', res.message || '');
                              }
                            }}
                            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                              isEquipped
                                ? 'bg-amber-600 hover:bg-amber-500 text-white'
                                : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {isEquipped ? 'Zdejmij' : 'Załóż'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const res = buyMilitariaItem(save, item.id, shopPayMethod);
                            if (res.error) {
                              showToast('err', res.error);
                            } else {
                              onUpdateSave(res.nextState);
                              playLiveSfx('cash');
                              showToast('ok', res.message || `Kupiono ${item.name}!`);
                            }
                          }}
                          className="rounded-xl bg-lime-600 hover:bg-lime-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          Kup ({formatPLN(item.price)})
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* 📱 SKLEP I SERWIS GSM MODAL */}
      {openGsmShopModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 dark:bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-3xl h-[min(88vh,740px)] rounded-2xl border border-sky-500/45 bg-white dark:bg-slate-950 shadow-2xl overflow-hidden flex flex-col">
            <GsmShopPanel
              save={save}
              onUpdateSave={onUpdateSave}
              variant="storefront"
              onClose={() => setOpenGsmShopModal(false)}
            />
          </div>
        </div>
      )}

      {/* 🛍️ GALERIA AMBER MALL, SKLEP ODZIEŻOWY MODALAB & BUTIK ATELIER PRESTIGE */}
      <AmberMallModal
        isOpen={openAmberMallModal}
        mode="amber_mall"
        save={save}
        onUpdateSave={onUpdateSave}
        onClose={() => setOpenAmberMallModal(false)}
      />
      <AmberMallModal
        isOpen={openClothingShopModal}
        mode="standard_clothing"
        save={save}
        onUpdateSave={onUpdateSave}
        onClose={() => setOpenClothingShopModal(false)}
      />
      <AmberMallModal
        isOpen={openLuxuryClothingShopModal}
        mode="prestige_clothing"
        save={save}
        onUpdateSave={onUpdateSave}
        onClose={() => setOpenLuxuryClothingShopModal(false)}
      />

      {/* 📦 ODBIÓR ZAMÓWIEŃ ONLINE, DOMOWA SIŁOWNIA & STANOWISKO KOMPUTEROWE */}
      <HomeDeliveryPickupModal
        isOpen={openHomeDeliveryModal}
        save={save}
        onUpdateSave={onUpdateSave}
        onClose={() => setOpenHomeDeliveryModal(false)}
      />
      <HomeGymModal
        isOpen={openHomeGymModal}
        save={save}
        onUpdateSave={onUpdateSave}
        onClose={() => setOpenHomeGymModal(false)}
      />
      <HomeComputerDeskModal
        isOpen={openHomeComputerModal}
        save={save}
        onUpdateSave={onUpdateSave}
        onClose={() => setOpenHomeComputerModal(false)}
      />

      {/* ⌚ SALON ZEGARKÓW „CHRONO LUX” MODAL */}
      {openWatchShopModal && (() => {
        const ownedWatches = getOwnedWatchIds(save);
        const equippedWatch = getEquippedWatch(save);
        const totalPrestige = getPlayerTotalPrestige(save);
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/75 dark:bg-slate-950/88 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-yellow-500/50 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 shadow-2xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5 shrink-0">
                <div>
                  <h3 className="font-display font-bold text-base text-amber-600 dark:text-yellow-400">
                    ⌚ Salon Zegarków „Chrono Lux”
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    mBank: <strong>{formatPLN(bankBal)}</strong> · Gotówka:{' '}
                    <strong>{formatPLN(cashBal)}</strong> · Kolekcja:{' '}
                    <strong>{ownedWatches.length}/{WATCH_SHOP_CATALOG.length}</strong> · Twój prestiż:{' '}
                    <strong className="text-amber-600 dark:text-yellow-400">+{totalPrestige}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenWatchShopModal(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                  aria-label="Zamknij Salon Zegarków"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Payment method switch */}
              <div className="grid grid-cols-2 gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShopPayMethod('cash')}
                  className={`min-h-[40px] rounded-xl border px-3 py-2 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    shopPayMethod === 'cash'
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Banknote className="w-4 h-4" />
                  <span>Gotówka (portfel)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShopPayMethod('bank')}
                  className={`min-h-[40px] rounded-xl border px-3 py-2 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    shopPayMethod === 'bank'
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/15 text-sky-800 dark:text-sky-200'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>BLIK / mBank</span>
                </button>
              </div>

              <p className="text-[11px] text-slate-600 dark:text-slate-400 shrink-0">
                Od tanich zegarków codziennych (120 zł) po manufakturowe dzieła ze złota 18k i diamentów VVS1. Zegarek widać na Twojej postaci w zakładce <strong>👤 JA</strong>.
              </p>

              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                {WATCH_SHOP_CATALOG.map((watch) => {
                  const isOwned = ownedWatches.includes(watch.id);
                  const isEquipped = equippedWatch?.id === watch.id;
                  return (
                    <div
                      key={watch.id}
                      className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        isEquipped
                          ? 'border-yellow-500 bg-yellow-50/70 dark:bg-yellow-500/10'
                          : watch.hasDiamonds
                            ? 'border-amber-400/50 bg-amber-50/30 dark:bg-amber-950/20'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className="w-12 h-12 rounded-full border-4 shrink-0 flex items-center justify-center text-base shadow-md relative"
                          style={{ backgroundColor: watch.dialHex, borderColor: watch.caseHex }}
                          title={watch.materialLabel}
                        >
                          <span className="drop-shadow">{watch.icon}</span>
                          {watch.hasDiamonds && (
                            <span className="absolute -top-1 -right-1 text-xs">💎</span>
                          )}
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                              {watch.name}
                            </p>
                            <span className="rounded bg-slate-200/80 dark:bg-slate-800 px-1.5 py-0.5 text-[9px] font-semibold text-slate-700 dark:text-slate-300">
                              {watch.brandTierLabel}
                            </span>
                          </div>
                          <p className="text-[11px] font-medium text-amber-700 dark:text-yellow-300">
                            {watch.materialLabel} · {watch.effectSummary}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {watch.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <span className="font-mono text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                          {formatPLN(watch.price)}
                        </span>
                        {isEquipped ? (
                          <button
                            type="button"
                            onClick={() => {
                              const res = equipWatch(save, null);
                              onUpdateSave(res.nextState);
                              showToast('ok', res.message || 'Zdjęto zegarek.');
                            }}
                            className="min-h-[34px] rounded-xl border border-emerald-500/60 bg-emerald-500/10 hover:bg-rose-500/10 hover:border-rose-500/60 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:text-rose-600 dark:hover:text-rose-300 cursor-pointer"
                          >
                            ✓ Na nadgarstku (Zdejmij)
                          </button>
                        ) : isOwned ? (
                          <button
                            type="button"
                            onClick={() => {
                              const res = equipWatch(save, watch.id);
                              if (res.error) {
                                showToast('err', res.error);
                              } else {
                                onUpdateSave(res.nextState);
                                playLiveSfx('success');
                                showToast('ok', res.message || `Założono: ${watch.shortName}`);
                              }
                            }}
                            className="min-h-[36px] rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                          >
                            Załóż
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              const res = buyWatchFromWatchShop(save, watch.id, shopPayMethod);
                              if (res.error) {
                                showToast('err', res.error);
                              } else {
                                onUpdateSave(res.nextState);
                                playLiveSfx('cash');
                                showToast('ok', res.message || `Kupiono: ${watch.shortName}`);
                              }
                            }}
                            className="min-h-[36px] rounded-xl bg-amber-600 hover:bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                          >
                            Kup ({formatPLN(watch.price)})
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}



      {/* 🚲 SKLEP ROWEROWY & SKUP ROWERÓW (PASER) MODAL */}
      {openBikeShopModal && (() => {
        const ownedBikes = save.ownedBikes || [];
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/65 dark:bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl border border-sky-500/45 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 shadow-2xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5 shrink-0">
                <div>
                  <h3 className="font-display font-bold text-base text-sky-600 dark:text-sky-400">
                    🚲 Sklep Rowerowy, Rowerownia i Skup Rowerów
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Bank: <strong>{formatPLN(bankBal)}</strong> · Gotówka: <strong>{formatPLN(cashBal)}</strong> · Twoje rowery:{' '}
                    <strong>{ownedBikes.length} szt.</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenBikeShopModal(false)}
                  className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Tabs */}
              <div className="grid grid-cols-3 gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setBikeShopTab('salon')}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-bold cursor-pointer ${
                    bikeShopTab === 'salon'
                      ? 'border-sky-500 bg-sky-600 text-white'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  🛒 Salon ({BIKE_CATALOG.length})
                </button>
                <button
                  type="button"
                  onClick={() => setBikeShopTab('my_bikes')}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-bold cursor-pointer ${
                    bikeShopTab === 'my_bikes'
                      ? 'border-emerald-500 bg-emerald-600 text-white'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  🚲 Moje rowery ({ownedBikes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setBikeShopTab('fence')}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-bold cursor-pointer ${
                    bikeShopTab === 'fence'
                      ? 'border-amber-500 bg-amber-600 text-white'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  🕶️ Skup / Paser ({ownedBikes.length})
                </button>
              </div>

              {bikeShopTab === 'salon' && (
                <>
                  <div className="flex items-center justify-between text-xs shrink-0">
                    <span className="text-slate-500 dark:text-slate-400">Płatność w salonie:</span>
                    <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 p-0.5">
                      <button
                        type="button"
                        onClick={() => setShopPayMethod('bank')}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                          shopPayMethod === 'bank' ? 'bg-sky-600 text-white' : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Karta / BLIK
                      </button>
                      <button
                        type="button"
                        onClick={() => setShopPayMethod('cash')}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                          shopPayMethod === 'cash' ? 'bg-sky-600 text-white' : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Gotówka
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                    {BIKE_CATALOG.map((bike) => (
                      <div
                        key={bike.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 p-3 flex items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className="inline-block w-3 h-3 rounded-full border border-white/40"
                              style={{ backgroundColor: bike.frameColor }}
                            />
                            <span className="text-xs font-bold text-slate-900 dark:text-white">{bike.name}</span>
                            <span className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400">
                              {formatPLN(bike.price)}
                            </span>
                            <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                              {bike.categoryLabel}
                            </span>
                          </div>
                          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 mt-0.5">
                            Prędkość: {bike.speedKmh} km/h · Dojazd do pracy: -20% zużycia energii (0 zł)
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">{bike.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const res = buyBikeInShop(save, bike.id, shopPayMethod);
                            if (res.error) {
                              showToast('err', res.error);
                            } else {
                              onUpdateSave(res.nextState);
                              playLiveSfx('cash');
                              showToast('ok', res.message || `Kupiono ${bike.name}!`);
                            }
                          }}
                          className="rounded-xl bg-sky-600 hover:bg-sky-500 px-3 py-2 text-xs font-bold text-white shrink-0 cursor-pointer"
                        >
                          Kup rower
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {bikeShopTab === 'my_bikes' && (
                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {ownedBikes.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
                      Twoja rowerownia jest pusta. Kup rower w zakładce Salon lub zdobądź go na mieście.
                    </p>
                  ) : (
                    ownedBikes.map((b) => {
                      const isSelected = (save.selectedBikeId ?? ownedBikes[0]?.id) === b.id;
                      return (
                        <div
                          key={b.id}
                          className={`rounded-xl border p-3 flex items-center justify-between gap-2.5 ${
                            isSelected
                              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-bold text-slate-900 dark:text-white">{b.name}</span>
                              {b.isStolen && (
                                <span className="rounded bg-rose-500/20 border border-rose-500/40 px-1.5 py-0.5 text-[9px] font-bold text-rose-700 dark:text-rose-300">
                                  ⚠ KRADZIONY
                                </span>
                              )}
                              {isSelected && (
                                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                                  ✓ AKTYWNY ROWER
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              Wartość rynkowa: {formatPLN(b.price)} · Prędkość: {b.speedKmh} km/h
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {!isSelected && (
                              <button
                                type="button"
                                onClick={() => onUpdateSave(selectActiveBike(save, b.id))}
                                className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                              >
                                Wybierz
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                const next = selectActiveBike(save, b.id);
                                const rideRes = toggleRideBikeInLive(next, true);
                                if (!rideRes.error) {
                                  onUpdateSave(rideRes.nextState);
                                  setOpenBikeShopModal(false);
                                  showToast('ok', rideRes.message || 'Wsiadłeś na rower!');
                                }
                              }}
                              className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                            >
                              🚲 Jedź teraz
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {bikeShopTab === 'fence' && (
                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  <div className="rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 p-2.5 text-[11px] text-amber-900 dark:text-amber-200">
                    🕶️ <strong>Skup bez pytań (Paser na zapleczu):</strong> Paser odkupuje Twoje lub kradzione rowery za{' '}
                    <strong>~45% wartości katalogowej</strong> wyłącznie w gotówce do portfela (bez śladu w mBanku).
                  </div>
                  {ownedBikes.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                      Nie posiadasz obecnie żadnych rowerów na sprzedaż.
                    </p>
                  ) : (
                    ownedBikes.map((b) => {
                      const payout = Math.max(150, b.fenceValue || Math.round(b.price * 0.45));
                      return (
                        <div
                          key={b.id}
                          className="rounded-xl border border-amber-500/40 bg-slate-50 dark:bg-slate-900/80 p-3 flex items-center justify-between gap-2.5"
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{b.name}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              Wartość rynkowa: {formatPLN(b.price)} → Wypłata pasera:{' '}
                              <strong className="text-emerald-600 dark:text-emerald-400">{formatPLN(payout)} gotówką</strong>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const res = sellStolenBikeToFence(save, b.id);
                              if (res.error) {
                                showToast('err', res.error);
                              } else {
                                onUpdateSave(res.nextState);
                                playLiveSfx('cash');
                                showToast('ok', res.message || `Sprzedano paserowi za ${formatPLN(payout)}!`);
                              }
                            }}
                            className="rounded-xl bg-amber-600 hover:bg-amber-500 px-3 py-2 text-xs font-bold text-white shrink-0 cursor-pointer"
                          >
                            💵 Sprzedaj ({formatPLN(payout)})
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ✂️ STEALTH PARKED BIKE LOCK-CUTTING MODAL */}
      {activeBikeTheftTarget && (() => {
        const equipped = save.equippedGear ?? {
          glovesId: null,
          balaclavaId: null,
          weaponId: null,
        };
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/70 dark:bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl border border-amber-500/50 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 shadow-2xl space-y-3.5">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                <div>
                  <h3 className="font-display font-bold text-base text-amber-600 dark:text-amber-400">
                    ✂️ Cicha kradzież roweru ze stojaka
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Cel: <strong>{activeBikeTheftTarget.name}</strong> ({formatPLN(activeBikeTheftTarget.price)})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveBikeTheftTarget(null)}
                  className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span>Trudność zapięcia U-Lock:</span>
                  <strong className="text-amber-600 dark:text-amber-400">{activeBikeTheftTarget.lockDifficulty}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Maskowanie twarzy (Kominiarka):</span>
                  <strong className={equipped.balaclavaId ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}>
                    {equipped.balaclavaId ? '🥷 Założona (-80% ryzyka kamer)' : '⚠️ Brak (twarz widoczna!)'}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Ochrona przed odciskami (Rękawiczki):</span>
                  <strong className={equipped.glovesId ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}>
                    {equipped.glovesId ? '🧤 Założone (brak śladów)' : '⚠️ Gołe dłonie'}
                  </strong>
                </div>
              </div>

              {/* Cutting Stealth Tension & Particle FX Bar */}
              <RobberyTensionBar
                compact
                tensionPct={Math.min(
                  100,
                  Math.max(20, (equipped.balaclavaId ? 24 : 52) + Math.round(bikeCutProgress * 0.45))
                )}
                title="Ciche cięcie zapięcia U-Lock"
                executing={
                  bikeCutProgress > 0 && bikeCutProgress < 100
                    ? {
                        label: `✂️ Przecinanie zapięcia (${bikeCutProgress}%)`,
                        progress: bikeCutProgress,
                        kind: 'stealth',
                      }
                    : null
                }
                burstSignal={bikeCutBurst}
              />

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextPct = Math.min(100, bikeCutProgress + 34);
                    setBikeCutProgress(nextPct);
                    playLiveSfx('lock_hit');
                    hudBurstCounterRef.current += 1;
                    setBikeCutBurst({
                      id: hudBurstCounterRef.current,
                      kind: nextPct >= 100 ? 'stealth' : 'spark',
                    });
                    spawnWorldParticles(
                      activeBikeTheftTarget.x,
                      activeBikeTheftTarget.y,
                      nextPct >= 100 ? 'stealth' : 'spark'
                    );
                    if (nextPct >= 100) {
                      const wasDaylight = !currentLighting.isNight;
                      const res = resolveStealthBikeTheft(save, activeBikeTheftTarget, wasDaylight, 'keep');
                      if (res.error) {
                        showToast('err', res.error);
                      } else {
                        onUpdateSave(res.nextState);
                        parkedBikesRef.current = parkedBikesRef.current.map((b) =>
                          b.id === activeBikeTheftTarget.id ? { ...b, stolen: true } : b
                        );
                        setActiveBikeTheftTarget(null);
                        setNearbyParkedBike(null);
                        showToast(res.caughtOrIdentified ? 'err' : 'ok', res.message || '');
                      }
                    }
                  }}
                  className="min-h-[42px] rounded-xl bg-amber-600 hover:bg-amber-500 px-3 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  {bikeCutProgress < 68
                    ? `✂️ Naciskaj nożyce (${bikeCutProgress}%)`
                    : '🚲 Przetnij i zabierz rower'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    hudBurstCounterRef.current += 1;
                    setBikeCutBurst({ id: hudBurstCounterRef.current, kind: 'stealth' });
                    spawnWorldParticles(activeBikeTheftTarget.x, activeBikeTheftTarget.y, 'stealth');
                    const wasDaylight = !currentLighting.isNight;
                    const res = resolveStealthBikeTheft(save, activeBikeTheftTarget, wasDaylight, 'fence');
                    if (res.error) {
                      showToast('err', res.error);
                    } else {
                      onUpdateSave(res.nextState);
                      parkedBikesRef.current = parkedBikesRef.current.map((b) =>
                        b.id === activeBikeTheftTarget.id ? { ...b, stolen: true } : b
                      );
                      setActiveBikeTheftTarget(null);
                      setNearbyParkedBike(null);
                      showToast(res.caughtOrIdentified ? 'err' : 'ok', res.message || '');
                    }
                  }}
                  className="min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  💵 Przetnij i od razu sprzedaj paserowi (45%)
                </button>

                {getHideoutState(save).ownedHideoutIds.length > 0 &&
                  getHideoutState(save).storedBikes.length < getHideoutTotalCapacity(save).bikeSlots && (
                    <button
                      type="button"
                      onClick={() => {
                        hudBurstCounterRef.current += 1;
                        setBikeCutBurst({ id: hudBurstCounterRef.current, kind: 'stealth' });
                        spawnWorldParticles(
                          activeBikeTheftTarget.x,
                          activeBikeTheftTarget.y,
                          'stealth'
                        );
                        const wasDaylight = !currentLighting.isNight;
                        const res = resolveStealthBikeTheft(save, activeBikeTheftTarget, wasDaylight, 'hideout');
                        if (res.error) {
                          showToast('err', res.error);
                        } else {
                          onUpdateSave(res.nextState);
                          parkedBikesRef.current = parkedBikesRef.current.map((b) =>
                            b.id === activeBikeTheftTarget.id ? { ...b, stolen: true } : b
                          );
                          setActiveBikeTheftTarget(null);
                          setNearbyParkedBike(null);
                          showToast(res.caughtOrIdentified ? 'err' : 'ok', res.message || '');
                        }
                      }}
                      className="col-span-2 min-h-[40px] rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      🏚️ Przetnij i schowaj w Dziupli poza miastem ({getHideoutState(save).storedBikes.length}/{getHideoutTotalCapacity(save).bikeSlots})
                    </button>
                  )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* 🚨 CYCLIST ROBBERY MODAL (KRADZIEŻ ROWERU Z ROZBOJEM) */}
      {activeCyclistRobberyTarget && (() => {
        const equipped = save.equippedGear ?? {
          glovesId: null,
          balaclavaId: null,
          weaponId: null,
        };
        const cyclistTension = Math.min(
          100,
          Math.max(
            45,
            (equipped.balaclavaId ? 58 : 82) +
              (equipped.weaponId ? 14 : 0) +
              (cyclistRobberyExec ? 18 : 0)
          )
        );
        const executeCyclistRobberyAction = (mode: 'keep' | 'fence' | 'hideout') => {
          if (cyclistRobberyExec) return;
          const targetCyclist = activeCyclistRobberyTarget;
          const burstKind: TensionParticleBurstKind =
            mode === 'fence' ? 'cash' : equipped.weaponId ? 'gunshot' : 'punch';
          const label =
            mode === 'fence'
              ? '💵 Rozbój i błyskawiczna sprzedaż roweru...'
              : mode === 'hideout'
                ? '🏚️ Zastraszanie i chowanie w dziupli...'
                : '🚨 Wykonanie brutalnego rozboju...';
          runHudTensionExecution(
            setCyclistRobberyExec,
            setCyclistBurst,
            label,
            burstKind,
            520,
            () => {
              const wasDaylight = !currentLighting.isNight;
              const res = resolveCyclistRobbery(saveRef.current, targetCyclist, wasDaylight, mode);
              if (res.error) {
                showToast('err', res.error);
                return;
              }
              spawnWorldParticles(targetCyclist.x, targetCyclist.y, burstKind);
              if (mode === 'fence') playLiveSfx('cash');
              else if (equipped.weaponId) playLiveSfx('gunshot');
              else playLiveSfx('punch');
              onUpdateSave(res.nextState);
              cyclistsRef.current = cyclistsRef.current.filter(
                (c) => c.id !== targetCyclist.id
              );
              setActiveCyclistRobberyTarget(null);
              setNearbyCyclist(null);
              showToast(res.success && !res.wantedTriggered ? 'ok' : 'err', res.message || '');
            }
          );
        };
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/75 dark:bg-slate-950/88 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl border border-rose-500/60 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 shadow-2xl space-y-3.5">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                <div>
                  <h3 className="font-display font-bold text-base text-rose-600 dark:text-rose-400">
                    🚨 Kradzież roweru z rozbojem (Art. 280 KK)
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Przejeżdżający rowerzysta: <strong>{activeCyclistRobberyTarget.bikeName}</strong> (~{formatPLN(activeCyclistRobberyTarget.bikePrice)})
                  </p>
                </div>
                <button
                  type="button"
                  disabled={Boolean(cyclistRobberyExec)}
                  onClick={() => setActiveCyclistRobberyTarget(null)}
                  className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <RobberyTensionBar
                compact
                tensionPct={cyclistTension}
                title="Napięcie rozboju ulicznego"
                executing={cyclistRobberyExec}
                burstSignal={cyclistBurst}
              />

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 p-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span>Założona broń / zastraszenie:</span>
                  <strong className={equipped.weaponId ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}>
                    {equipped.weaponId
                      ? '🔪/🔫 Wyposażona broń z Militariów (85–95% szans)'
                      : '✊ Brak broni (wymagany nóż lub pistolet gazowy!)'}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Maskowanie twarzy (Kominiarka):</span>
                  <strong className={equipped.balaclavaId ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}>
                    {equipped.balaclavaId ? '🥷 Założona (ofiara nie rozpozna twarzy)' : '🚨 BRAK — ~95% ryzyka rozpoznania!'}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Rękawiczki:</span>
                  <strong className={equipped.glovesId ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}>
                    {equipped.glovesId ? '🧤 Założone (brak odcisków)' : '⚠️ Brak rękawiczek'}
                  </strong>
                </div>
              </div>

              {!equipped.balaclavaId && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 p-2.5 text-[11px] text-rose-800 dark:text-rose-200">
                  ⚠️ <strong>Uwaga!</strong> Nie masz założonej kominiarki! Rowerzysta i świadkowie zapamiętają Twój rysopis i niemal natychmiast otrzymasz status <strong>● POSZUKIWANY</strong> z zarzutem rozboju w mSĄD!
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={Boolean(cyclistRobberyExec)}
                  onClick={() => executeCyclistRobberyAction('keep')}
                  className="min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-500 px-3 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                >
                  🚨 Zastrasz i zabierz rower
                </button>
                <button
                  type="button"
                  disabled={Boolean(cyclistRobberyExec)}
                  onClick={() => executeCyclistRobberyAction('fence')}
                  className="min-h-[44px] rounded-xl bg-amber-600 hover:bg-amber-500 px-3 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                >
                  💵 Zabierz i sprzedaj paserowi (45%)
                </button>
                {getHideoutState(save).ownedHideoutIds.length > 0 &&
                  getHideoutState(save).storedBikes.length < getHideoutTotalCapacity(save).bikeSlots && (
                    <button
                      type="button"
                      disabled={Boolean(cyclistRobberyExec)}
                      onClick={() => executeCyclistRobberyAction('hideout')}
                      className="col-span-2 min-h-[40px] rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                    >
                      🏚️ Zastrasz i schowaj rower w Dziupli poza miastem ({getHideoutState(save).storedBikes.length}/{getHideoutTotalCapacity(save).bikeSlots})
                    </button>
                  )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* 💃 KLUBY NOCNE & LOŻE VIP MODAL (OD KLUBU STUDENCKIEGO PO PAKIET KRÓL NOCY ZA 100 000 ZŁ) */}
      {openNightclubModal && (() => {
        const activeClub =
          NIGHTCLUBS_CATALOG.find((c) => c.id === selectedNightclubId) ?? NIGHTCLUBS_CATALOG[0];
        const selectedBal = clubPayMethod === 'cash' ? cashBal : bankBal;

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-pink-500/50 bg-[#0d0718] text-slate-100 p-4 sm:p-5 shadow-2xl space-y-3.5">
              <div className="flex items-center justify-between border-b border-pink-500/25 pb-3 shrink-0">
                <div>
                  <h3 className="font-display font-bold text-base sm:text-lg text-pink-300 flex items-center gap-2">
                    <span>💃 Kluby Nocne & Loże VIP (18+)</span>
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    Bank: <strong className="font-mono text-white">{formatPLN(bankBal)}</strong> · Gotówka:{' '}
                    <strong className="font-mono text-emerald-400">{formatPLN(cashBal)}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenNightclubModal(false)}
                  className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer text-slate-300"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Payment Method Selector */}
              <div className="grid grid-cols-2 gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setClubPayMethod('bank')}
                  className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    clubPayMethod === 'bank'
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-white/10 bg-white/5 text-slate-400'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>BLIK / mBank</span>
                </button>
                <button
                  type="button"
                  onClick={() => setClubPayMethod('cash')}
                  className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    clubPayMethod === 'cash'
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                      : 'border-white/10 bg-white/5 text-slate-400'
                  }`}
                >
                  <Banknote className="w-3.5 h-3.5" />
                  <span>Gotówka</span>
                </button>
              </div>

              {/* 4 Nightclubs Selector Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0">
                {NIGHTCLUBS_CATALOG.map((club) => {
                  const isSelected = club.id === activeClub.id;
                  return (
                    <button
                      key={club.id}
                      type="button"
                      onClick={() => setSelectedNightclubId(club.id)}
                      className={`rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-pink-400 bg-pink-500/20 text-white shadow-md'
                          : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold truncate">
                          {club.icon} {club.shortName}
                        </span>
                      </div>
                      <span className="block text-[10px] text-pink-300 font-mono mt-0.5">
                        Wstęp: {formatPLN(club.entryFee)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Club Banner & Packages */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                <div className="rounded-xl border border-pink-500/30 bg-white/5 p-3.5 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-display font-bold text-sm text-white">
                      {activeClub.icon} {activeClub.name}
                    </h4>
                    <span className="rounded-md bg-pink-500/25 border border-pink-400/40 px-2 py-0.5 text-[10px] font-bold text-pink-200">
                      {activeClub.tierLabel} · Wstęp {formatPLN(activeClub.entryFee)}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-amber-300">{activeClub.vibeLabel}</p>
                  <p className="text-xs text-slate-300">{activeClub.subtitle}</p>
                </div>

                <div className="space-y-2.5">
                  {activeClub.packages.map((pkg) => {
                    const totalCost = activeClub.entryFee + pkg.price;
                    const canAfford = ageYears >= 18 && selectedBal >= totalCost;
                    return (
                      <div
                        key={pkg.id}
                        className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          totalCost >= 50000
                            ? 'border-amber-400/70 bg-amber-500/10'
                            : 'border-white/15 bg-white/5'
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-base">{pkg.icon}</span>
                            <span className="text-xs sm:text-sm font-bold text-white">{pkg.name}</span>
                            {totalCost >= 50000 && (
                              <span className="rounded bg-amber-400 text-slate-950 px-1.5 py-0.5 text-[9px] font-black uppercase">
                                👑 KRÓL NOCY VIP
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-300">{pkg.description}</p>
                          <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-bold">
                            <span className="rounded bg-emerald-500/20 text-emerald-300 px-2 py-0.5">
                              🧘 Stres {pkg.stressDelta}%
                            </span>
                            <span className="rounded bg-amber-500/20 text-amber-300 px-2 py-0.5">
                              ✨ Szczęście +{pkg.happinessDelta}%
                            </span>
                            <span className="rounded bg-purple-500/20 text-purple-300 px-2 py-0.5">
                              🍸 Alkohol +{pkg.intoxDelta}%
                            </span>
                            <span className="rounded bg-slate-800 text-slate-300 px-2 py-0.5">
                              ⏱️ Czas zabawy: {Math.round(pkg.durationMinutes / 60 * 10) / 10}h
                            </span>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                          <div className="text-right">
                            <span className="block font-mono text-sm font-black text-amber-300 tabular-nums">
                              {formatPLN(totalCost)}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              (w tym wstęp {formatPLN(activeClub.entryFee)})
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => {
                              const res = partyAtNightclub(save, activeClub.id, pkg.id, clubPayMethod);
                              if (res.error) {
                                showToast('err', res.error);
                              } else {
                                onUpdateSave(res.nextState);
                                playLiveSfx('cash');
                                showToast('ok', res.message || `Bawiłeś się w ${activeClub.shortName}!`);
                                setOpenNightclubModal(false);
                                setActiveVenueOverlay({
                                  kind: 'nightclub',
                                  title: `${activeClub.shortName} — ${pkg.name}`,
                                  subtitle: `Stres ${pkg.stressDelta}%, Szczęście +${pkg.happinessDelta}%`,
                                  costPaid: totalCost,
                                  characterName: save.playerName || 'Gracz',
                                });
                              }
                            }}
                            className={`min-h-[38px] rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                              canAfford
                                ? 'bg-pink-600 hover:bg-pink-500 text-white cursor-pointer shadow-lg'
                                : 'bg-white/10 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {ageYears < 18 ? 'Wymagane 18 lat' : `🥂 Zamów i baw się (${formatPLN(totalCost)})`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Hospital Modal */}
      {openHospitalModal && (
        <HospitalModal
          save={save}
          onUpdateSave={onUpdateSave}
          onToast={showToast}
          onClose={() => setOpenHospitalModal(false)}
        />
      )}

      {/* Police Station Modal (5 walkable rooms & Commander panel) */}
      {openPoliceStationModal && (
        <PoliceStationModal
          save={save}
          initialRoom={openPoliceModalRoom}
          onUpdateSave={onUpdateSave}
          onToast={showToast}
          onClose={() => setOpenPoliceStationModal(false)}
        />
      )}

      {/* Apteka, Przychodnia, MOPS, Schronisko Modals */}
      {openPharmacyModal && (
        <PharmacyModal
          save={save}
          onUpdateSave={(updater) => {
            const next = updater(saveRef.current);
            saveRef.current = next;
            onUpdateSave(next);
          }}
          onToast={showToast}
          onClose={() => setOpenPharmacyModal(false)}
        />
      )}
      {openClinicModalRoom && (
        <ClinicModal
          save={save}
          onUpdateSave={(updater) => {
            const next = updater(saveRef.current);
            saveRef.current = next;
            onUpdateSave(next);
          }}
          onToast={showToast}
          initialRoom={openClinicModalRoom}
          onClose={() => setOpenClinicModalRoom(null)}
        />
      )}
      {openMopsModal && (
        <MopsModal
          save={save}
          onUpdateSave={(updater) => {
            const next = updater(saveRef.current);
            saveRef.current = next;
            onUpdateSave(next);
          }}
          onToast={showToast}
          onClose={() => setOpenMopsModal(false)}
        />
      )}
      {openShelterModal && (
        <ShelterModal
          save={save}
          onUpdateSave={(updater) => {
            const next = updater(saveRef.current);
            saveRef.current = next;
            onUpdateSave(next);
          }}
          onToast={showToast}
          onClose={() => setOpenShelterModal(false)}
        />
      )}

      {/* Narodowy Bank Polski (NBP) Modal */}
      {openNbpModal && (
        <NbpBankModal
          save={save}
          onUpdateSave={onUpdateSave}
          onToast={showToast}
          onClose={() => setOpenNbpModal(false)}
        />
      )}

      {/* Oddział mBank — Doradca Firmowy mBiznes (7-Document Personal Signing & Directory) */}
      {openMBankBranchModal && (
        <LiveMBankBranchModal
          save={save}
          onUpdateSave={onUpdateSave}
          onToast={showToast}
          onClose={() => setOpenMBankBranchModal(false)}
          onNavigateToPlot={(plotId) => {
            const plot = getBusinessPlotById(plotId);
            setSelectedTarget({
              id: 'custom',
              label: `🏢 ${plot.name} (${plot.district})`,
              walkPoint: plot.walkPoint,
              curbPoint: plot.curbPoint,
              carParkSpot: plot.carParkSpot,
            });
            setNavOpen(true);
          }}
        />
      )}

      {/* Commercial Plot Purchase & Business Management Modal (10 Map Plots) */}
      {openBusinessPlotModal && (
        <LiveBusinessPlotModal
          plot={openBusinessPlotModal}
          save={save}
          onUpdateSave={onUpdateSave}
          onToast={showToast}
          onClose={() => setOpenBusinessPlotModal(null)}
          onNavigateToMBankBranch={() => {
            const bankLoc = getResolvedLiveLocations(save).find((l) => l.id === 'atm_bank');
            if (bankLoc) {
              setSelectedTarget({
                id: bankLoc.id,
                label: bankLoc.name,
                walkPoint: bankLoc.walkPoint,
                curbPoint: bankLoc.curbPoint,
                carParkSpot: bankLoc.carParkSpot,
              });
              setNavOpen(true);
            }
          }}
        />
      )}

      {/* City Restaurants & Karczma Modal */}
      {openRestaurantModal && (
        <RestaurantModal
          kind={openRestaurantModal}
          save={save}
          onUpdateSave={onUpdateSave}
          onToast={showToast}
          onClose={() => setOpenRestaurantModal(null)}
        />
      )}

      {/* Titan Mega Gym 24/7 — Arena Fitness & SPA Modal */}
      {openMegaGymModal && (
        <MegaGymModal
          save={save}
          onUpdateSave={onUpdateSave}
          onToast={showToast}
          onClose={() => setOpenMegaGymModal(false)}
        />
      )}

      {/* Interactive School Campus Modal (Classrooms, 5x45 min Lessons, Friends, 18+ Continuation) */}
      {openSchoolModal && (
        <SchoolInteriorModal
          save={save}
          onUpdateSave={onUpdateSave}
          onClose={() => setOpenSchoolModal(false)}
        />
      )}

      {/* Centrum Auto A2 — Mechanik, Studio Tuningu & Gwarancje ASO */}
      {openAutoCentrumModal && (
        <AutoCentrumModal
          isOpen={Boolean(openAutoCentrumModal)}
          save={save}
          onUpdateSave={onUpdateSave}
          initialCarId={openAutoCentrumModal.carId ?? activeOwnedCar?.id}
          initialTab={openAutoCentrumModal.tab}
          initialFacility={openAutoCentrumModal.facility}
          onClose={() => setOpenAutoCentrumModal(null)}
        />
      )}

      {/* Salon Stacjonarny MOTO CENTER */}
      {openMotoCenterModal && (
        <MotoCenterModal
          save={save}
          onUpdateSave={onUpdateSave}
          inPhysicalSalon={true}
          onClose={() => setOpenMotoCenterModal(false)}
        />
      )}

      {/* Friend Hangout Modal */}
      {openFriendSpot && (
        <FriendHangoutModal
          spot={openFriendSpot}
          save={save}
          onUpdateSave={onUpdateSave}
          onToast={showToast}
          onClose={() => setOpenFriendSpot(null)}
        />
      )}

      {/* Interactive Street ATM Terminal Modal */}
      {(openAtmKiosk || openGenericAtm) && (
        <InteractiveAtmTerminalModal
          save={save}
          onUpdate={onUpdateSave}
          kiosk={openAtmKiosk}
          onClose={() => {
            setOpenAtmKiosk(null);
            setOpenGenericAtm(false);
          }}
        />
      )}

      {/* Immersive Hotel / Nightclub Stay Scene Overlay */}
      {activeVenueOverlay && (
        <VenueStaySceneOverlay
          scene={activeVenueOverlay}
          onClose={() => setActiveVenueOverlay(null)}
        />
      )}

      {/* MZK Bus Stop & Ticket Machine Modal */}
      {openBusStopModal && (
        <BusStopModal
          stop={openBusStopModal}
          save={save}
          getBuses={() => cityBusesRef.current}
          onUpdateSave={onUpdateSave}
          onToast={showToast}
          onWaitForBus={handleWaitForBus}
          onBoardBus={handleBoardBus}
          onClose={() => setOpenBusStopModal(null)}
        />
      )}

      {/* Rare Kanar Ticket Inspection Modal (when riding na gapę) */}
      {kanarInspectionModal && (
        <KanarInspectionModal
          save={save}
          stopName={kanarInspectionModal.stopName}
          onUpdateSave={onUpdateSave}
          onToast={showToast}
          onResolved={(escapedAndExited) => {
            setKanarInspectionModal(null);
            if (escapedAndExited && busRideRef.current) {
              const bus = cityBusesRef.current.find((b) => b.id === busRideRef.current?.busId);
              const nearestStop =
                (bus ? getBusStopById(bus.nextStopId) : null) ?? CITY_BUS_STOPS[0];
              if (nearestStop) {
                exitBusAtStop(
                  nearestStop,
                  `🏃 Uciekłeś kanarowi i wyskoczyłeś na przystanku: ${nearestStop.name}!`
                );
              }
            }
          }}
        />
      )}

      {/* Inside-Train Carriage View (animated live window, wagon switch, clickable seats & WARS bar) */}
      {charModeHud === 'in_train' && activeTrainRideHud && trainViewMode === 'inside' && (
        <TrainInteriorOverlay
          save={save}
          ride={activeTrainRideHud}
          isNight={currentLighting.isNight}
          weatherKind={
            weatherOverride !== 'auto'
              ? weatherOverride
              : currentWeather.snowIntensity > 0.2
                ? 'snow'
                : currentWeather.rainIntensity > 0.2
                  ? 'rain'
                  : 'clear'
          }
          onSelectCar={handleSelectTrainCar}
          onSelectSeat={handleSelectTrainSeat}
          onSwitchToMapView={() => setTrainViewMode('map')}
          onRequestExit={handleRequestTrainExit}
          onUpdateSave={onUpdateSave}
          onToast={showToast}
        />
      )}

      {/* PKP Conductor Ticket Inspection Modal (when riding na gapę) */}
      {trainConductorModal && (
        <TrainConductorModal
          save={save}
          trainLabel={trainConductorModal.trainLabel}
          nearStationName={trainConductorModal.nearStationName}
          onUpdateSave={onUpdateSave}
          onToast={showToast}
          onResolved={({ escapedAndExited, clearedToRide }) => {
            setTrainConductorModal(null);
            if (escapedAndExited && trainRideRef.current) {
              const smRes = smoothClockRef.current.smoothMin;
              const wholeRes = Math.floor(smRes);
              const snapRes = getAllLiveTrainSnapshots(wholeRes, smRes - wholeRes).find(
                (t) => t.spec.id === trainRideRef.current?.trainId
              );
              const nextSt = snapRes?.nextStation ?? RAILWAY_STATIONS[0];
              exitTrainAtStation(
                nextSt,
                `🏃 Uciekłeś przed konduktorem i wyskoczyłeś na stacji ${nextSt.city}!`
              );
            } else if (clearedToRide && trainRideRef.current) {
              trainRideRef.current.hasValidTicket = true;
              setActiveTrainRideHud((prev) =>
                prev ? { ...prev, hasValidTicket: true } : prev
              );
            }
          }}
        />
      )}
      {/* Live Police Intercept Slow-Motion Decision & Active Pursuit HUD */}
      {policeInterceptHud && !activePoliceStop && (
        <div className="pointer-events-none fixed inset-0 z-[45] flex flex-col justify-between p-3 sm:p-5">
          {policeInterceptHud.phase === 'slow_mo_decision' && (
            <div
              className="pointer-events-none fixed inset-0 animate-pulse"
              style={{
                boxShadow:
                  'inset 0 0 90px rgba(37,99,235,0.42), inset 0 0 55px rgba(239,68,68,0.36)',
              }}
            />
          )}

          {/* Top Bar */}
          <div className="relative flex justify-center pt-9 sm:pt-11">
            {policeInterceptHud.phase === 'slow_mo_decision' ? (
              <div className="rounded-2xl border border-blue-400/55 bg-slate-950/90 backdrop-blur-md px-4 py-2 text-center shadow-2xl">
                <div className="flex items-center justify-center gap-2 text-[11px] font-black uppercase tracking-wider text-sky-300">
                  <Siren className="w-4 h-4 text-rose-400 animate-pulse" />
                  <span>SLOW MOTION · ZATRZYMANIE POLICYJNE</span>
                  <span className="rounded bg-blue-500/25 border border-blue-400/40 px-1.5 py-0.5 text-[10px] text-blue-200">
                    {policeInterceptHud.decisionSecondsLeft.toFixed(1)}s
                  </span>
                </div>
                <div className="mt-0.5 text-xs font-semibold text-white">
                  {policeInterceptHud.positionMode === 'behind'
                    ? '🚔 Radiowóz na sygnale jedzie tuż za Tobą!'
                    : '🚔 Radiowóz na sygnale jedzie tuż przed Tobą i nakazuje stop!'}
                </div>
              </div>
            ) : policeInterceptHud.phase === 'pulling_over' ? (
              <div className="rounded-2xl border border-sky-400/60 bg-slate-950/90 backdrop-blur-md px-4 py-2 text-center shadow-2xl">
                <div className="flex items-center justify-center gap-2 text-xs font-black text-sky-300">
                  <Siren className="w-4 h-4 text-blue-400 animate-pulse" />
                  <span>Zjeżdżasz na pobocze · Radiowóz zatrzymuje się przy Tobie...</span>
                </div>
              </div>
            ) : (
              <div className="w-full max-w-md rounded-2xl border border-rose-500/70 bg-slate-950/92 backdrop-blur-md px-4 py-2.5 shadow-2xl">
                <div className="flex items-center justify-between gap-2 text-xs font-black">
                  <span className="inline-flex items-center gap-1.5 text-rose-300">
                    <Siren className="w-4 h-4 text-rose-400 animate-pulse" />
                    POŚCIG POLICYJNY
                  </span>
                  <span className="font-mono text-amber-300">
                    Radiowóz: {policeInterceptHud.chaseDistanceM} m · {policeInterceptHud.speedKmh} km/h
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 via-emerald-400 to-emerald-500 transition-all duration-100"
                    style={{ width: `${policeInterceptHud.escapeProgressPct}%` }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] font-semibold text-slate-300">
                  <span>Zgub radiowóz ({policeInterceptHud.escapeProgressPct}%)</span>
                  {policeInterceptHud.pinDangerPct > 15 ? (
                    <span className="text-rose-400 font-black animate-pulse">
                      ⚠️ ZABLOKOWANIE: {policeInterceptHud.pinDangerPct}%
                    </span>
                  ) : (
                    <span className="text-slate-400">Jedź szybko i utrzymaj dystans!</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Decision Card (Only during slow_mo_decision, positioned clear of center road) */}
          {policeInterceptHud.phase === 'slow_mo_decision' && (
            <div className="relative flex justify-center pb-24 sm:pb-28">
              <div className="pointer-events-auto w-full max-w-lg rounded-2xl border border-slate-700/90 bg-slate-950/94 backdrop-blur-xl p-3.5 sm:p-4 shadow-[0_20px_60px_rgba(0,0,0,0.75)] space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
                      🚨 Sygnały świetlne i dźwiękowe Policji
                    </div>
                    <div className="text-sm font-black text-white mt-0.5">
                      {policeInterceptHud.reasonHeadline}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {policeInterceptHud.carLabel} · {policeInterceptHud.locationLabel}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">Czas decyzji</div>
                    <div className="font-mono text-base font-black text-amber-300">
                      {policeInterceptHud.decisionSecondsLeft.toFixed(1)}s
                    </div>
                  </div>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 via-sky-400 to-rose-500 transition-all duration-75"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(
                          100,
                          (policeInterceptHud.decisionSecondsLeft /
                            Math.max(1, policeInterceptHud.decisionTotalSeconds)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleInterceptPullOverRef.current()}
                    className="min-h-[48px] rounded-xl border border-sky-400/50 bg-gradient-to-b from-sky-600 to-blue-700 hover:from-sky-500 hover:to-blue-600 px-3 py-2 text-left text-white shadow-lg transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <div className="text-xs sm:text-sm font-black flex items-center justify-between gap-1">
                      <span>🛑 Zatrzymuję się</span>
                      <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px]">Z</span>
                    </div>
                    <div className="text-[10px] text-sky-100/90 mt-0.5">
                      Zjedź i przejdź kontrolę drogową
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInterceptEscapeRef.current()}
                    className="min-h-[48px] rounded-xl border border-rose-400/55 bg-gradient-to-b from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 px-3 py-2 text-left text-white shadow-lg transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <div className="text-xs sm:text-sm font-black flex items-center justify-between gap-1">
                      <span>💨 Uciekam!</span>
                      <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px]">U</span>
                    </div>
                    <div className="text-[10px] text-rose-100/90 mt-0.5">
                      Gaz do dechy — pościg na żywo!
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Interactive Animated Police Traffic Stop Modal */}
      {activePoliceStop && (
        <PoliceStopModal
          save={save}
          car={(save.ownedCars || []).find((c) => c.id === activePoliceStop.carId) ?? null}
          stopCtx={activePoliceStop}
          onAdvanceGameMinutes={(mins) => {
            const next = advanceGameMinutes(saveRef.current, mins);
            saveRef.current = next;
            onUpdateSave(next);
          }}
          onTransportToStation={(tp) => {
            setActivePoliceStop(null);
            policePatrolRef.current.active = false;
            policePatrolRef.current.sirenActive = false;
            policePatrolRef.current.customAngle = undefined;
            policePatrolRef.current.interceptStatusText = undefined;
            policePatrolRef.current.cooldownUntilMs = performance.now() + 45000;
            onUpdateSave(tp.nextState);
            setActivePoliceTransport(tp);
          }}
          onComplete={(result) => {
            const ctx = activePoliceStop;
            setActivePoliceStop(null);
            policePatrolRef.current.active = false;
            policePatrolRef.current.sirenActive = false;
            policePatrolRef.current.customAngle = undefined;
            policePatrolRef.current.interceptStatusText = undefined;
            policePatrolRef.current.cooldownUntilMs = performance.now() + 35000;
            const nextWithPark = result.shouldExitCar
              ? result.nextState
              : updateParkedVehiclePos(result.nextState, {
                  x: ctx.carX,
                  y: ctx.carY,
                  angle: ctx.carAngle,
                });
            onUpdateSave(nextWithPark);
            if (result.shouldExitCar) {
              const exitPt = findSafeExitSpotNearCar(ctx.carX, ctx.carY, ctx.carAngle);
              activeDriveRef.current = null;
              activeDestMarkerRef.current = null;
              handbrakeRef.current = false;
              carRadioAudio.stopAll();
              carEngineAudio.stop();
              if (isPlayerInPrison(result.nextState)) {
                const jailReturnHl = getActiveHomeWorldLayout(result.nextState);
                charRef.current.x = jailReturnHl.couchSeatPos.x;
                charRef.current.y = jailReturnHl.couchSeatPos.y;
                charRef.current.angle = Math.PI / 2;
                charRef.current.mode = 'seated';
                charRef.current.waypoints = [];
                charRef.current.isMoving = false;
                setCharModeHud('seated');
              } else {
                charRef.current.x = exitPt.x;
                charRef.current.y = exitPt.y;
                charRef.current.mode = 'free_roam';
                setCharModeHud('free_roam');
              }
            } else if (activeDriveRef.current) {
              activeDriveRef.current.speed = 0;
            }
            showToast(result.severity === 'ok' ? 'ok' : 'err', result.message);
          }}
        />
      )}

      {/* Animated Arrest & Squad Car Interior Transport to Komenda Policji */}
      {activePoliceTransport && (
        <PoliceTransportOverlay
          officerName={activePoliceTransport.officerName}
          reasonLabel={activePoliceTransport.reason}
          handcuffed={activePoliceTransport.handcuffed}
          onCompleteArrival={() => {
            const tp = activePoliceTransport;
            setActivePoliceTransport(null);
            activeDriveRef.current = null;
            activeDestMarkerRef.current = null;
            handbrakeRef.current = false;
            carRadioAudio.stopAll();
            carEngineAudio.stop();
            // Place player smoothly inside Komenda Policji Reception / Interrogation wing
            charRef.current.x = POLICE_STATION_RECT.x + 178;
            charRef.current.y = POLICE_STATION_RECT.y + 115;
            charRef.current.mode = 'free_roam';
            charRef.current.waypoints = [];
            charRef.current.isMoving = false;
            setCharModeHud('free_roam');
            const withSession = startStationDetentionSession(saveRef.current, {
              reason: tp.reason,
              arrestingOfficer: tp.officerName,
              carLabel: tp.carLabel,
              plateNumber: tp.plateNumber,
              breathReadingLabel: tp.breathReadingLabel,
              drugSummaryLabel: tp.drugSummaryLabel,
            });
            saveRef.current = withSession;
            onUpdateSave(withSession);
            setOpenPoliceModalRoom('interrogation');
            setOpenPoliceStationModal(true);
            showToast('err', '🚔 Doprowadzono Cię radiowozem na Komendę Miejską Policji.');
          }}
        />
      )}

      {/* Quick Building-Interior Phone Charging Control when inside any Building Service Modal */}
      {insideBuildingModal &&
        !isPlayerInPrison(save) &&
        !worldMapModalOpen &&
        !activePoliceStop &&
        !kanarInspectionModal &&
        !activeCarjackingScene &&
        !activeBreakInCar &&
        !activeBikeTheftTarget &&
        !activeCyclistRobberyTarget &&
        (() => {
          const maxCapNow = getActivePhoneMaxChargeCap(save);
          const batteryPctNow = Math.max(
            0,
            Math.min(maxCapNow, Math.round(save.phoneBatteryPct ?? maxCapNow))
          );
          const targetZone: 'dom' | 'budynek' | 'auto' = isDrivingMode
            ? 'auto'
            : characterLocation === 'inside'
              ? 'dom'
              : 'budynek';
          const effectiveSourceNow = getEffectivePhoneChargeSource(save);
          const isChargingNow =
            (effectiveSourceNow === 'dom' ||
              effectiveSourceNow === 'budynek' ||
              effectiveSourceNow === 'auto') &&
            batteryPctNow < maxCapNow;
          return (
            <button
              type="button"
              disabled={batteryPctNow >= maxCapNow && !isChargingNow}
              onClick={() => handleToggleBuildingPhoneCharging(targetZone)}
              title={
                isChargingNow
                  ? 'Odłącz ładowarkę telefonu'
                  : batteryPctNow >= maxCapNow
                    ? maxCapNow < 100
                      ? `Bateria zablokowana na ${maxCapNow}% (Serwis GSM)`
                      : 'Bateria telefonu pełna (100%)'
                    : 'Podłącz ładowarkę do gniazdka w budynku'
              }
              className={`fixed bottom-3 left-3 z-[136] inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold shadow-xl backdrop-blur cursor-pointer transition-colors disabled:opacity-65 ${
                isChargingNow
                  ? 'border-emerald-400 bg-emerald-600/95 hover:bg-emerald-500 text-white'
                  : 'border-emerald-500/60 bg-slate-950/92 hover:bg-slate-900 text-emerald-300'
              }`}
            >
              {isChargingNow ? (
                <BatteryCharging className="w-4 h-4 shrink-0 animate-pulse" />
              ) : (
                <Plug className="w-4 h-4 shrink-0" />
              )}
              <span>
                {isChargingNow
                  ? `Ładuje telefon · ${batteryPctNow}%`
                  : `Ładuj telefon (${batteryPctNow}%)`}
              </span>
            </button>
          );
        })()}

      {/* Speed Camera Flash Overlay */}
      {speedCameraFlashUntilMs > Date.now() && (
        <div className="pointer-events-none fixed inset-0 z-[115] bg-white/75 animate-ping" />
      )}

      {/* Interactive Fullscreen World Map & GPS Navigation Modal */}
      <WorldMapGpsModal
        isOpen={worldMapModalOpen}
        onClose={() => setWorldMapModalOpen(false)}
        playerX={activeDriveRef.current ? activeDriveRef.current.x : charRef.current.x}
        playerY={activeDriveRef.current ? activeDriveRef.current.y : charRef.current.y}
        inVehicle={isDrivingMode}
        save={save}
        activeDestinationId={selectedTarget?.id ?? null}
        activeCustomDestination={
          selectedTarget?.id === 'custom'
            ? {
                x: selectedTarget.walkPoint.x,
                y: selectedTarget.walkPoint.y,
                label: selectedTarget.label,
              }
            : null
        }
        onSelectDestination={(loc) => {
          setSelectedTarget({
            id: loc.id,
            label: loc.name,
            walkPoint: loc.walkPoint,
            curbPoint: loc.curbPoint,
            carParkSpot: loc.carParkSpot,
          });
          if (activeDriveRef.current) {
            const drv = activeDriveRef.current;
            const path = buildRoadDrivePath(
              { x: drv.x, y: drv.y },
              { x: loc.carParkSpot.x, y: loc.carParkSpot.y }
            );
            drv.waypoints = path;
            drv.parkFinalPos = { ...loc.carParkSpot };
            drv.walkExitPos = { ...loc.walkPoint };
            walkGpsWaypointsRef.current = [];
            drv.autopilotTarget = {
              x: loc.carParkSpot.x,
              y: loc.carParkSpot.y,
              label: loc.name,
              parkSpot: loc.carParkSpot,
              walkExit: loc.walkPoint,
            };
            drv.destLabel = loc.name;
            activeDestMarkerRef.current = {
              x: loc.carParkSpot.x,
              y: loc.carParkSpot.y,
              label: loc.name,
            };
            showToast('ok', `🧭 Wyznaczono trasę GPS do: ${loc.name}. Jedź wzdłuż niebieskiej linii!`);
          } else {
            const ch = charRef.current;
            walkGpsWaypointsRef.current = buildRoadDrivePath(
              { x: ch.x, y: ch.y },
              { x: loc.walkPoint.x, y: loc.walkPoint.y }
            );
            activeDestMarkerRef.current = {
              x: loc.walkPoint.x,
              y: loc.walkPoint.y,
              label: loc.name,
            };
            showToast('ok', `🧭 Wyznaczono trasę GPS do: ${loc.name}.`);
          }
        }}
        onSelectCustomDestination={(dest) => {
          const snapped = snapPointToNearestRoad(dest.x, dest.y);
          setSelectedTarget({
            id: 'custom',
            label: dest.label,
            walkPoint: { x: dest.x, y: dest.y },
            curbPoint: snapped.curbPoint,
            carParkSpot: snapped.carParkSpot,
          });
          if (activeDriveRef.current) {
            const drv = activeDriveRef.current;
            const path = buildRoadDrivePath(
              { x: drv.x, y: drv.y },
              snapped.carParkSpot
            );
            drv.waypoints = path;
            drv.parkFinalPos = { ...snapped.carParkSpot };
            drv.walkExitPos = { ...snapped.walkPoint };
            walkGpsWaypointsRef.current = [];
            drv.autopilotTarget = {
              x: dest.x,
              y: dest.y,
              label: dest.label,
              parkSpot: { ...snapped.carParkSpot },
              walkExit: { ...snapped.walkPoint },
            };
            drv.destLabel = dest.label;
            activeDestMarkerRef.current = {
              x: dest.x,
              y: dest.y,
              label: dest.label,
            };
            showToast('ok', `🧭 Wyznaczono trasę GPS: ${dest.label}.`);
          } else {
            const ch = charRef.current;
            walkGpsWaypointsRef.current = buildRoadDrivePath(
              { x: ch.x, y: ch.y },
              { x: dest.x, y: dest.y }
            );
            activeDestMarkerRef.current = {
              x: dest.x,
              y: dest.y,
              label: dest.label,
            };
            showToast('ok', `🧭 Ustawiono cel GPS: ${dest.label}.`);
          }
        }}
        onStartAutopilotToDestination={handleStartAutopilotToPoint}
        onClearDestination={() => {
          setSelectedTarget(null);
          activeDestMarkerRef.current = null;
          walkGpsWaypointsRef.current = [];
          if (activeDriveRef.current) {
            activeDriveRef.current.waypoints = [];
            activeDriveRef.current.autopilotTarget = null;
            activeDriveRef.current.destLabel = '';
          }
        }}
        fineHistory={fineHistory}
        onStartAutopilotExtraInPost={() => handleToggleAutopilotExtraInPost(true)}
        isAutopilotExtraActive={autopilotExtraInPost}
      />

      {/* Interactive WC Restroom Cabin Modal (Safe 0% Police Risk Cannabis & White Powder Consumption) */}
      {openWcToiletModal && (() => {
        const carriedCannabisWc = roundGrams(subState.backpack.cannabisGrams);
        const carriedPowderWc = roundGrams(subState.backpack.whitePowderGrams);
        const wcCannabisDose = roundGrams(
          Math.min(Math.max(0.2, carriedCannabisWc), Math.max(0.2, wcUseCannabisGrams))
        );
        const wcPowderDose = roundGrams(
          Math.min(Math.max(0.2, carriedPowderWc), Math.max(0.2, wcUsePowderGrams))
        );

        return (
          <div className="fixed inset-0 z-[120] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
            <div className="w-full max-w-lg rounded-2xl border border-sky-500/60 bg-slate-900 text-white shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/90 px-4 py-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">🚻</span>
                    <h3 className="font-display text-base font-bold text-white truncate">
                      Kabina Toalety WC · {openWcToiletModal.locationLabel}
                    </h3>
                  </div>
                  <p className="text-[11px] text-emerald-400 font-semibold mt-0.5">
                    🔒 Drzwi zamknięte od środka · 100% prywatności · 0% ryzyka problemu z policją
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenWcToiletModal(null)}
                  className="w-8 h-8 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 cursor-pointer shrink-0"
                  aria-label="Zamknij toaletę WC"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-3.5 max-h-[80vh] overflow-y-auto">
                {/* 1. Standard WC & Washbasin Action */}
                <div className="rounded-xl border border-sky-500/40 bg-sky-950/35 p-3 flex flex-wrap items-center justify-between gap-2.5">
                  <div>
                    <p className="text-xs font-bold text-sky-200">
                      🚽 Toaleta WC i Umywalka
                    </p>
                    <p className="text-[11px] text-slate-300">
                      Skorzystaj z toalety i odśwież się przy umywalce (+4% Wypoczęcia, +3% Szczęścia, -4% Lęku).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUseWcToilet(openWcToiletModal.locationLabel)}
                    className="min-h-[38px] rounded-xl bg-sky-600 hover:bg-sky-500 px-3.5 py-2 text-xs font-bold text-white shadow cursor-pointer shrink-0"
                  >
                    🚽 Skorzystaj z WC i umyj ręce
                  </button>
                </div>

                {/* 2. Safe Substance Consumption inside WC Stall (0% Police Risk) */}
                <div className="rounded-xl border border-emerald-500/40 bg-slate-950/75 p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                        🛡️ Bezpieczne zażycie w kabinie WC (0% ryzyka policji)
                      </p>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        W zamkniętej toalecie WC nikt Cię nie widzi i nikt nie wezwie patrolu — pełny brak problemów z policją.
                      </p>
                    </div>
                  </div>

                  {/* Cannabis in WC */}
                  <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-200">
                        🌿 Susz konopny (w plecaku: {formatGramsPL(carriedCannabisWc)})
                      </span>
                      <span className="font-mono font-bold text-emerald-400">
                        Dawka: {formatGramsPL(carriedCannabisWc >= 0.2 ? wcCannabisDose : 0)}
                      </span>
                    </div>
                    {carriedCannabisWc >= 0.2 ? (
                      <>
                        <div className="flex flex-wrap gap-1">
                          {[0.2, 0.5, 1, 1.5, 2, 3].map((p) => (
                            <button
                              key={p}
                              type="button"
                              disabled={carriedCannabisWc < p}
                              onClick={() => setWcUseCannabisGrams(p)}
                              className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer disabled:opacity-35 ${
                                Math.abs(wcCannabisDose - p) < 0.05
                                  ? 'border-emerald-400 bg-emerald-600 text-white'
                                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-emerald-500'
                              }`}
                            >
                              {formatGramsPL(p)}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setWcUseCannabisGrams(carriedCannabisWc)}
                            className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                              Math.abs(wcCannabisDose - carriedCannabisWc) < 0.05
                                ? 'border-emerald-400 bg-emerald-600 text-white'
                                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-emerald-500'
                            }`}
                          >
                            Max ({formatGramsPL(carriedCannabisWc)})
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleUseSubstanceInWc(
                              'cannabis',
                              wcCannabisDose,
                              openWcToiletModal.locationLabel
                            )
                          }
                          className="w-full min-h-[38px] rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-2 text-xs font-bold text-white shadow cursor-pointer"
                        >
                          🌿 Zapal susz konopny w toalecie WC (−{formatGramsPL(wcCannabisDose)} · 0% ryzyka policji)
                        </button>
                      </>
                    ) : (
                      <p className="text-[11px] text-slate-400">
                        Brak suszu konopnego w plecaku (min. 0,2 g — kupisz w zaułku za Żabką lub weźmiesz ze schowka pod łóżkiem).
                      </p>
                    )}
                  </div>

                  {/* White Powder in WC */}
                  <div className="rounded-xl border border-sky-500/35 bg-sky-950/25 p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-sky-200">
                        ❄️ Biały proszek (w plecaku: {formatGramsPL(carriedPowderWc)})
                      </span>
                      <span className="font-mono font-bold text-sky-400">
                        Dawka: {formatGramsPL(carriedPowderWc >= 0.2 ? wcPowderDose : 0)}
                      </span>
                    </div>
                    {carriedPowderWc >= 0.2 ? (
                      <>
                        <div className="flex flex-wrap gap-1">
                          {[0.2, 0.5, 1, 2, 3].map((p) => (
                            <button
                              key={p}
                              type="button"
                              disabled={carriedPowderWc < p}
                              onClick={() => setWcUsePowderGrams(p)}
                              className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer disabled:opacity-35 ${
                                Math.abs(wcPowderDose - p) < 0.05
                                  ? 'border-sky-400 bg-sky-600 text-white'
                                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-sky-500'
                              }`}
                            >
                              {formatGramsPL(p)}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setWcUsePowderGrams(carriedPowderWc)}
                            className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                              Math.abs(wcPowderDose - carriedPowderWc) < 0.05
                                ? 'border-sky-400 bg-sky-600 text-white'
                                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-sky-500'
                            }`}
                          >
                            Max ({formatGramsPL(carriedPowderWc)})
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleUseSubstanceInWc(
                              'white_powder',
                              wcPowderDose,
                              openWcToiletModal.locationLabel
                            )
                          }
                          className="w-full min-h-[38px] rounded-xl bg-sky-600 hover:bg-sky-500 px-3 py-2 text-xs font-bold text-white shadow cursor-pointer"
                        >
                          ❄️ Zażyj biały proszek w toalecie WC (−{formatGramsPL(wcPowderDose)} · 0% ryzyka policji)
                        </button>
                      </>
                    ) : (
                      <p className="text-[11px] text-slate-400">
                        Brak białego proszku w plecaku (min. 0,2 g — kupisz w zaułku za Żabką lub weźmiesz ze schowka pod łóżkiem).
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* PKP Railway Station Timetable, Ticket Office & Live Train Tracker Modal */}
      {openRailwayStationId && (
        <RailwayStationModal
          stationId={openRailwayStationId}
          currentTimeMinutes={save.currentTimeMinutes}
          cash={save.cashBalance ?? 0}
          bankBalance={
            typeof save.bankBalance === 'number' ? save.bankBalance : save.balance
          }
          onClose={() => setOpenRailwayStationId(null)}
          onTravelByTrain={handleTravelByTrain}
          onBoardTrainLive={handleBoardTrainLive}
          onWaitMinutes={handleWaitAtRailwayStation}
        />
      )}

      {/* Interactive Armed Robbery Modal for Żabkas & Small Shops */}
      {activeShopRobbery && (
        <ShopRobberyModal
          session={activeShopRobbery}
          onAction={handleShopRobberyAction}
          onCompleteAndExit={handleCompleteShopRobbery}
        />
      )}
    </div>
  );
};
