/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Backpack,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CandlestickChart,
  Car,
  Clock,
  Dices,
  Download,
  Factory,
  FastForward,
  FolderArchive,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Lock,
  Menu,
  MessageSquareHeart,
  Music,
  Palette,
  ReceiptText,
  Rewind,
  SlidersHorizontal,
  Smartphone,
  TrendingDown,
  TrendingUp,
  Truck,
  User,
  Video,
  Volume2,
  VolumeX,
  Wallet,
  Warehouse,
  X,
} from 'lucide-react';
import { AudioMixerPanel } from './components/AudioMixerPanel';
import { ExportGameProjectModal } from './components/ExportGameProjectModal';
import { gameAudio } from './game/audio';
import {
  getAudioVolumeSettings,
  subscribeAudioVolumeSettings,
} from './game/audioSettings';
import { AtmView } from './components/AtmView';
import { CasinoView } from './components/CasinoView';
import { GarageShowroomView } from './components/GarageShowroomView';
import { HeavyArrestProcedureModal } from './components/HeavyArrestProcedureModal';
import { HideoutView } from './components/HideoutView';
import { HomeSearchWarrantModal } from './components/HomeSearchWarrantModal';
import { InventoryView } from './components/InventoryView';
import { LegalStatusBadge } from './components/LegalStatusBadge';
import { LiveSceneView } from './components/LiveSceneView';
import { LoansView } from './components/LoansView';
import { MeCharacterView } from './components/MeCharacterView';
import { SaveCharacterAvatar } from './components/PlayerCharacterSprite';
import { OverviewView } from './components/OverviewView';
import { ParentsView } from './components/ParentsView';
import { AdulthoodHousingModals } from './components/AdulthoodHousingModals';
import { RealEstatePanel } from './components/RealEstatePanel';
import { SaveSlotsView } from './components/SaveSlotsView';
import { PhoneAppId, SmartphoneOverlay } from './components/SmartphoneOverlay';
import { MyHealthPanelModal } from './components/MyHealthPanelModal';
import { OverdoseEmergencyModal } from './components/OverdoseEmergencyModal';
import { DeathScreenModal } from './components/DeathScreenModal';
import { SchoolInteriorModal } from './components/SchoolInteriorModal';
import { computeLiveHealthVitals } from './game/psychoactiveEngine';
import { evaluateParentsAutoEviction } from './game/adulthoodHousing';
import {
  autoGrantDrivingLicenseIfEligible,
  syncMordDocumentIssuanceTimer,
} from './game/mordSystem';
import { advanceBankAmlCasesOnClock } from './game/bankAmlSystem';
import { syncIdlingTheftOwnerDiscoveryTimer } from './game/carjackingSystem';
import { SmugglingRouteModal } from './components/SmugglingRouteModal';
import { TradingView } from './components/TradingView';
import {
  PolicePrisonTransportOverlay,
  PoliceTransportEventInfo,
} from './components/PolicePrisonTransportOverlay';
import { WorkShiftBlackoutOverlay } from './components/WorkShiftBlackoutOverlay';
import { Workplace2DShiftModal } from './components/Workplace2DShiftModal';
import { ManufacturingCompanyView } from './components/ManufacturingCompanyView';
import { TruckingCareerView } from './components/TruckingCareerView';
import { WorkView } from './components/WorkView';
import {
  ASSETS_IMAGES,
  clampTimeSpeed,
  formatDatePL,
  formatJobScheduleHours,
  formatPLN,
  formatShortDatePL,
  formatTimeSpeedLabel,
  getExactAge,
  MAX_TIME_SPEED,
  TIME_SPEED_PRESETS,
} from './game/catalog';
import { processExpiredVehicleRentals, VehicleRentalContract } from './game/automotiveWebPortals';
import { OlxCarListing } from './game/cars';
import {
  advanceGameMinutes,
  calculateJobPayroll,
  choosePrimaryOnlyEducation,
  createNewSaveGame,
  dismissLegalNotice,
  dismissParentCarPromiseNotice,
  enrollInSecondarySchool,
  executeScheduledWorkShift,
  formatLegalRemainingTime,
  formatPrisonDurationDaysPL,
  getBackpackCount,
  getMinRewindDate,
  getPlayerLocationZone,
  getUnreadSmugglingOffersCount,
  isPhoneConfiscatedInPrison,
  isPlayerInPrison,
  setPhoneChargingState,
  shouldTriggerScheduledWorkShift,
} from './game/engine';
import {
  clearSlotTimeCheckpoints,
  recordTimeCheckpoint,
  rewindWithSyncedHistory,
} from './game/timeHistory';
import {
  advanceDaysWithSmartPause,
  type TimeSkipInterruptReport,
} from './game/timeSkipAlerts';
import { getSecondaryProgramsByTrack, SECONDARY_SCHOOL_TRACKS } from './game/school';
import type { TruckingSubTab } from './game/truckingTypes';
import { getAddictionBadgeInfo } from './game/addiction';
import { EXCITED_EMOTION_STAGE, getHappinessStageInfo, HAPPINESS_STAGES } from './game/happiness';
import { loadSlotsStore, persistSlotsStore } from './game/storage';
import { applyThemeToDocument, loadSavedTheme, THEME_OPTIONS, ThemeId } from './game/theme';
import {
  ActiveTab,
  CharacterStartPreferences,
  HappinessNotice,
  JobOffer,
  SaveGame,
  SaveSlotsStore,
  SlotId,
  StartingHappinessMood,
  WorkShiftOverlayEvent,
} from './game/types';
import { Workplace2DResult } from './game/workplace2dBlueprints';

const TAB_TITLES: Record<ActiveTab, string> = {
  me: 'JA',
  live: 'Na żywo',
  overview: 'CZAS',
  inventory: 'Ekwipunek',
  garage: 'Garaż i Salony 3D',
  hideout: 'Dziupla poza miastem',
  parents: 'Rodzice (AI)',
  work: 'Praca i Kariera',
  trucking: 'Praca – Transport ciężarowy',
  manufacturing: 'Własna firma (Produkcja)',
  trading: 'Trading i Giełda',
  loans: 'Pożyczki bankowe (18+)',
  casino: 'Kasyno Royal (18+)',
  slots: 'Zapisy / 3 Sloty',
  atm: 'Bankomat',
};

function formatAgeYearsPL(years: number): string {
  const mod10 = years % 10;
  const mod100 = years % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${years} lata`;
  }
  return `${years} lat`;
}

function formatHeaderPLN(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  const hasCents = Math.abs(rounded % 1) > 0.001;
  return `${rounded.toLocaleString('pl-PL', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  })} PLN`;
}

export default function App() {
  const [store, setStore] = useState<SaveSlotsStore>(() => {
    const loaded = loadSlotsStore();
    let changed = false;
    const nextSlots: Record<SlotId, SaveGame | null> = {
      1: loaded.slots[1],
      2: loaded.slots[2],
      3: loaded.slots[3],
    };
    ([1, 2, 3] as SlotId[]).forEach((slotId) => {
      const slot = nextSlots[slotId];
      const noticeText = slot?.legal?.lastLegalNotice?.text || '';
      if (
        slot &&
        slot.legal &&
        noticeText.includes('Sądowy zakaz prowadzenia i sprawa w mSĄD zostały anulowane')
      ) {
        nextSlots[slotId] = {
          ...slot,
          legal: {
            ...slot.legal,
            lastLegalNotice: null,
          },
        };
        changed = true;
      }
    });
    if (changed) {
      const migrated: SaveSlotsStore = {
        ...loaded,
        slots: nextSlots,
      };
      persistSlotsStore(migrated);
      return migrated;
    }
    return loaded;
  });
  const [theme, setTheme] = useState<ThemeId>(() => loadSavedTheme());
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<'none' | 'calm' | 'aggressive'>('none');
  const [isMuted, setIsMuted] = useState(() => getAudioVolumeSettings().masterMuted);
  const [audioMixerOpen, setAudioMixerOpen] = useState(false);

  useEffect(() => {
    return subscribeAudioVolumeSettings((s) => {
      setIsMuted(s.masterMuted);
    });
  }, []);

  // Floating Smartphone OS state
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [phoneMinimized, setPhoneMinimized] = useState(false);
  const [requestedPhoneApp, setRequestedPhoneApp] = useState<PhoneAppId | null>(null);
  const [walletBalanceHidden, setWalletBalanceHidden] = useState(false);
  const [moodPopoverOpen, setMoodPopoverOpen] = useState(false);
  const [addictionPopoverOpen, setAddictionPopoverOpen] = useState(false);
  const [dateSpeedPopoverOpen, setDateSpeedPopoverOpen] = useState(false);
  const [visibleHappinessNotice, setVisibleHappinessNotice] = useState<HappinessNotice | null>(null);
  const [slotImportEpoch, setSlotImportEpoch] = useState(0);

  // Shared 3D Garage/Showroom focus triggered from Smartphone OLX or Browser
  const [inspectedOlxListing, setInspectedOlxListing] = useState<OlxCarListing | null>(null);
  const [showroomFocusModelId, setShowroomFocusModelId] = useState<string | null>(null);
  const [manualMoveOutModalOpen, setManualMoveOutModalOpen] = useState(false);
  const [realEstateOffersModalOpen, setRealEstateOffersModalOpen] = useState(false);
  const [exportProjectModalOpen, setExportProjectModalOpen] = useState(false);
  const [myHealthModalOpen, setMyHealthModalOpen] = useState(false);
  const [timeSkipAlertReport, setTimeSkipAlertReport] = useState<TimeSkipInterruptReport | null>(
    null
  );
  const [schoolPopoverOpen, setSchoolPopoverOpen] = useState(false);
  const [schoolModalState, setSchoolModalState] = useState<{ open: boolean; picker: boolean }>({
    open: false,
    picker: false,
  });
  const [truckingSubTabReq, setTruckingSubTabReq] = useState<{
    tab: TruckingSubTab;
    nonce: number;
  } | null>(null);
  const [garageModeReq, setGarageModeReq] = useState<{
    mode: 'garage' | 'showroom';
    nonce: number;
  } | null>(null);

  const moodPopoverRef = useRef<HTMLDivElement | null>(null);
  const addictionPopoverRef = useRef<HTMLDivElement | null>(null);
  const dateSpeedPopoverRef = useRef<HTMLDivElement | null>(null);
  const schoolPopoverRef = useRef<HTMLDivElement | null>(null);
  const lastToastSlotIdRef = useRef<SlotId | null>(null);
  const lastShownHappinessIdRef = useRef<string | null>(null);
  const happinessToastTimerRef = useRef<number | null>(null);
  const phoneUiStateRef = useRef<{ isOpen: boolean; isMinimized: boolean }>({
    isOpen: false,
    isMinimized: false,
  });
  phoneUiStateRef.current = { isOpen: phoneOpen, isMinimized: phoneMinimized };
  const latestStoreRef = useRef<SaveSlotsStore>(store);
  const lastPersistTimeRef = useRef<number>(0);
  const persistTimerRef = useRef<number | null>(null);
  latestStoreRef.current = store;

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const activeSave: SaveGame | null =
    store.activeSlotId !== null ? store.slots[store.activeSlotId] : null;
  const activeSlotId = store.activeSlotId;
  const [isLiveSceneDriving, setIsLiveSceneDriving] = useState(false);
  const [isInsideCasinoBuilding, setIsInsideCasinoBuilding] = useState(false);
  const [liveSceneVehicleTimeMode, setLiveSceneVehicleTimeMode] = useState<
    'none' | 'manual' | 'autopilot_or_passenger'
  >('none');
  const [isShowroomDriving, setIsShowroomDriving] = useState(false);
  const liveTruckTelemetryRef = useRef<{
    isDrivingTruckInScenery: boolean;
    speedKmh: number;
    truckUid: string | null;
    locationLabel: string;
  }>({
    isDrivingTruckInScenery: false,
    speedKmh: 0,
    truckUid: null,
    locationLabel: '',
  });
  const isTimeSpeedLocked = Boolean(
    activeSave &&
      (isPlayerInPrison(activeSave) ||
        Boolean(activeSave.legal?.activeHeavyArrestProcedure) ||
        liveSceneVehicleTimeMode === 'manual')
  );
  const isVehicleMax5xMode = Boolean(
    activeSave &&
      !isTimeSpeedLocked &&
      (liveSceneVehicleTimeMode === 'autopilot_or_passenger' ||
        isShowroomDriving ||
        Boolean(activeSave.activeDrive?.isDriving))
  );
  const maxAllowedTimeSpeed = isTimeSpeedLocked ? 1 : isVehicleMax5xMode ? 5 : MAX_TIME_SPEED;
  const rawClampedTimeSpeed = activeSave ? clampTimeSpeed(activeSave.timeSpeed) : 1;
  const activeTimeSpeed = isTimeSpeedLocked
    ? 1
    : isVehicleMax5xMode
      ? Math.min(5, Math.max(1, rawClampedTimeSpeed))
      : rawClampedTimeSpeed;
  const isPhoneConfiscated = activeSave ? isPhoneConfiscatedInPrison(activeSave) : false;

  const [policeTransportEvent, setPoliceTransportEvent] = useState<PoliceTransportEventInfo | null>(
    null
  );
  const [activeWorkShiftEvent, setActiveWorkShiftEvent] = useState<WorkShiftOverlayEvent | null>(
    null
  );
  const [pendingScheduledShiftJob, setPendingScheduledShiftJob] = useState<JobOffer | null>(null);
  const [rentalReturnNotice, setRentalReturnNotice] = useState<VehicleRentalContract | null>(null);

  useEffect(() => {
    if (!activeSave) return;
    if (isTimeSpeedLocked && activeSave.timeSpeed !== 1) {
      setStore((prev) => {
        if (prev.activeSlotId === null) return prev;
        const cur = prev.slots[prev.activeSlotId];
        if (!cur || cur.timeSpeed === 1) return prev;
        return {
          ...prev,
          slots: {
            ...prev.slots,
            [prev.activeSlotId]: { ...cur, timeSpeed: 1 },
          },
        };
      });
      return;
    }
    if (isVehicleMax5xMode) {
      const clampedNow = clampTimeSpeed(activeSave.timeSpeed);
      const bounded = Math.min(5, Math.max(1, clampedNow));
      if (clampedNow !== bounded) {
        setStore((prev) => {
          if (prev.activeSlotId === null) return prev;
          const cur = prev.slots[prev.activeSlotId];
          if (!cur || cur.timeSpeed === bounded) return prev;
          return {
            ...prev,
            slots: {
              ...prev.slots,
              [prev.activeSlotId]: { ...cur, timeSpeed: bounded },
            },
          };
        });
      }
    }
  }, [isTimeSpeedLocked, isVehicleMax5xMode, activeSave?.slotId, activeSave?.timeSpeed]);
  const prevWorkClockRef = useRef<{
    slotId: SlotId | null;
    epoch: number;
    date: string;
    minutes: number;
  }>({
    slotId: null,
    epoch: -1,
    date: '',
    minutes: 0,
  });
  const prevIncarcerationRef = useRef<{
    slotId: SlotId | null;
    epoch: number;
    hasPrisonSentence: boolean;
    hasPretrial: boolean;
  }>({
    slotId: null,
    epoch: -1,
    hasPrisonSentence: false,
    hasPretrial: false,
  });

  useEffect(() => {
    if (isPhoneConfiscated) {
      setPhoneOpen(false);
      setPhoneMinimized(false);
      setRequestedPhoneApp(null);
    }
  }, [isPhoneConfiscated]);

  // Immediately evaluate parents auto-eviction when adult living with parents drops below 20% trust or gets a heavy prison sentence
  useEffect(() => {
    if (!activeSave || activeSlotId === null) return;
    const res = evaluateParentsAutoEviction(activeSave);
    if (!res.evicted) return;
    setStore((prev) => {
      if (prev.activeSlotId !== activeSlotId) return prev;
      const cur = prev.slots[activeSlotId];
      if (!cur) return prev;
      const check = evaluateParentsAutoEviction(cur);
      if (!check.evicted) return prev;
      return {
        ...prev,
        slots: {
          ...prev.slots,
          [activeSlotId]: {
            ...check.nextState,
            lastSavedAt: new Date().toISOString(),
          },
        },
      };
    });
  }, [
    activeSlotId,
    activeSave?.trust,
    activeSave?.legal?.prisonSentence?.caseNumber,
    activeSave?.legal?.prisonSentence?.remainingMinutes,
    activeSave?.currentDate,
  ]);

  // Detect whenever the player goes to prison or pretrial detention and play the Police Car Transport animation
  useEffect(() => {
    if (!activeSave) {
      prevIncarcerationRef.current = {
        slotId: null,
        epoch: slotImportEpoch,
        hasPrisonSentence: false,
        hasPretrial: false,
      };
      return;
    }

    const sentence = activeSave.legal?.prisonSentence;
    const pretrial = activeSave.legal?.pretrialDetention;
    const hasPrisonSentence = Boolean(sentence && sentence.remainingMinutes > 0);
    const hasPretrial = Boolean(pretrial && pretrial.remainingMinutes > 0);

    const prev = prevIncarcerationRef.current;
    const isSameSlotSession = prev.slotId === activeSave.slotId && prev.epoch === slotImportEpoch;

    if (isSameSlotSession) {
      if (!prev.hasPrisonSentence && hasPrisonSentence && sentence) {
        const totalDays = Math.max(1, Math.round(sentence.totalMinutes / 1440));
        setPoliceTransportEvent({
          destinationType: 'prison',
          playerName: activeSave.playerName,
          reason: sentence.reason,
          durationLabel: formatPrisonDurationDaysPL(totalDays),
          caseNumber: sentence.caseNumber,
        });
        setActiveTab('live');
      } else if (!prev.hasPretrial && hasPretrial && !hasPrisonSentence && pretrial) {
        setPoliceTransportEvent({
          destinationType: 'pretrial',
          playerName: activeSave.playerName,
          reason: pretrial.reason,
          durationLabel: formatLegalRemainingTime(pretrial.remainingMinutes),
        });
        setActiveTab('live');
      }
    }

    prevIncarcerationRef.current = {
      slotId: activeSave.slotId,
      epoch: slotImportEpoch,
      hasPrisonSentence,
      hasPretrial,
    };
  }, [
    activeSave,
    slotImportEpoch,
    activeSave?.legal?.prisonSentence,
    activeSave?.legal?.pretrialDetention,
  ]);

  // Support manual replay of the police car escort animation from inside the prison panel
  useEffect(() => {
    const handleReplay = () => {
      const current =
        latestStoreRef.current.activeSlotId !== null
          ? latestStoreRef.current.slots[latestStoreRef.current.activeSlotId]
          : null;
      if (!current) return;
      const sentence = current.legal?.prisonSentence;
      const pretrial = current.legal?.pretrialDetention;
      if (sentence && sentence.remainingMinutes > 0) {
        const totalDays = Math.max(1, Math.round(sentence.totalMinutes / 1440));
        setPoliceTransportEvent({
          destinationType: 'prison',
          playerName: current.playerName,
          reason: sentence.reason,
          durationLabel: formatPrisonDurationDaysPL(totalDays),
          caseNumber: sentence.caseNumber,
        });
      } else if (pretrial && pretrial.remainingMinutes > 0) {
        setPoliceTransportEvent({
          destinationType: 'pretrial',
          playerName: current.playerName,
          reason: pretrial.reason,
          durationLabel: formatLegalRemainingTime(pretrial.remainingMinutes),
        });
      }
    };
    window.addEventListener('mll:replay-police-transport', handleReplay);
    return () => window.removeEventListener('mll:replay-police-transport', handleReplay);
  }, []);

  // Persist automatically on store changes (throttled for high-speed minute ticks, immediate on flush/unload)
  useEffect(() => {
    const now = Date.now();
    const elapsed = now - lastPersistTimeRef.current;

    if (elapsed >= 900) {
      lastPersistTimeRef.current = now;
      persistSlotsStore(store);
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }
      return;
    }

    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
    }
    persistTimerRef.current = window.setTimeout(() => {
      lastPersistTimeRef.current = Date.now();
      persistSlotsStore(latestStoreRef.current);
      persistTimerRef.current = null;
    }, 900 - elapsed);
  }, [store]);

  useEffect(() => {
    const flushNow = () => {
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }
      persistSlotsStore(latestStoreRef.current);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') flushNow();
    };
    window.addEventListener('beforeunload', flushNow);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('beforeunload', flushNow);
      document.removeEventListener('visibilitychange', handleVisibility);
      flushNow();
    };
  }, []);

  // Global Single Source of Truth simulation clock (0.1x..150x exact tick cadence)
  const isWorkShiftOverlayOpen =
    activeWorkShiftEvent !== null ||
    pendingScheduledShiftJob !== null ||
    Boolean(activeSave?.legal?.activeHeavyArrestProcedure);
  useEffect(() => {
    if (activeSlotId === null || isWorkShiftOverlayOpen) return;
    let tickMs = 100;
    let minutesPerTick = 1;
    if (activeTimeSpeed <= 10) {
      tickMs = Math.max(100, Math.round(1000 / activeTimeSpeed));
      minutesPerTick = 1;
    } else if (activeTimeSpeed === 15) {
      tickMs = 200;
      minutesPerTick = 3;
    } else {
      tickMs = 100;
      minutesPerTick = Math.max(1, Math.round(activeTimeSpeed / 10));
    }
    const intervalId = window.setInterval(() => {
      setStore((prev) => {
        if (prev.activeSlotId === null) return prev;
        const current = prev.slots[prev.activeSlotId];
        if (!current || current.careerEnded) return prev;
        const wasInPrison = isPlayerInPrison(current);
        let ticked = advanceGameMinutes(current, minutesPerTick, {
          phoneOpen: phoneUiStateRef.current.isOpen,
          phoneMinimized: phoneUiStateRef.current.isMinimized,
          truckingSpeedOverrideKmh: liveTruckTelemetryRef.current.isDrivingTruckInScenery
            ? liveTruckTelemetryRef.current.speedKmh
            : undefined,
          isDrivingTruckInScenery: liveTruckTelemetryRef.current.isDrivingTruckInScenery,
          liveTruckLocationLabel: liveTruckTelemetryRef.current.locationLabel,
        });
        // Automatically return clock to 1x when released from prison at high speed (500x / 1000x)
        if (wasInPrison && !isPlayerInPrison(ticked) && current.timeSpeed > 10) {
          ticked = {
            ...ticked,
            timeSpeed: 1,
          };
        }
        return {
          ...prev,
          slots: {
            ...prev.slots,
            [prev.activeSlotId]: ticked,
          },
        };
      });
    }, tickMs);

    return () => window.clearInterval(intervalId);
  }, [activeSlotId, activeTimeSpeed, isWorkShiftOverlayOpen]);

  // Automatically trigger scheduled work shift blackout screen when the clock reaches the job's start hour
  useEffect(() => {
    if (!activeSave) {
      prevWorkClockRef.current = { slotId: null, epoch: slotImportEpoch, date: '', minutes: 0 };
      return;
    }
    const prev = prevWorkClockRef.current;
    const sameSession = prev.slotId === activeSave.slotId && prev.epoch === slotImportEpoch;
    if (!sameSession) {
      prevWorkClockRef.current = {
        slotId: activeSave.slotId,
        epoch: slotImportEpoch,
        date: activeSave.currentDate,
        minutes: activeSave.currentTimeMinutes,
      };
      return;
    }
    if (
      activeWorkShiftEvent ||
      pendingScheduledShiftJob ||
      policeTransportEvent
    ) {
      prevWorkClockRef.current = {
        slotId: activeSave.slotId,
        epoch: slotImportEpoch,
        date: activeSave.currentDate,
        minutes: activeSave.currentTimeMinutes,
      };
      return;
    }
    const prevSnapshot: SaveGame = {
      ...activeSave,
      currentDate: prev.date,
      currentTimeMinutes: prev.minutes,
    };
    prevWorkClockRef.current = {
      slotId: activeSave.slotId,
      epoch: slotImportEpoch,
      date: activeSave.currentDate,
      minutes: activeSave.currentTimeMinutes,
    };

    const triggeredJob = shouldTriggerScheduledWorkShift(prevSnapshot, activeSave);
    if (!triggeredJob) return;

    if (activeSave.timeSpeed > 10) {
      setStore((curr) => {
        const currentSlot = curr.slots[activeSave.slotId];
        if (!currentSlot) return curr;
        return {
          ...curr,
          slots: {
            ...curr.slots,
            [activeSave.slotId]: { ...currentSlot, timeSpeed: 1 },
          },
        };
      });
    }
    setPendingScheduledShiftJob(triggeredJob);
  }, [
    activeSave?.slotId,
    activeSave?.currentDate,
    activeSave?.currentTimeMinutes,
    activeSave?.currentJobId,
    slotImportEpoch,
    activeWorkShiftEvent,
    pendingScheduledShiftJob,
    policeTransportEvent,
  ]);

  // Global MORD issuance & Bank AML verification timer check across all tabs
  useEffect(() => {
    if (!activeSave) return;
    let working = activeSave;
    let didChange = false;
    const sync = syncMordDocumentIssuanceTimer(working);
    if (sync.changed) {
      working = sync.nextState;
      didChange = true;
    }
    const autoLicenseSync = autoGrantDrivingLicenseIfEligible(working);
    if (autoLicenseSync.changed) {
      working = autoLicenseSync.nextState;
      didChange = true;
    }
    const amlSync = advanceBankAmlCasesOnClock(working);
    if (amlSync.changed) {
      working = amlSync.nextState;
      didChange = true;
    }
    const idlingNoticeSync = syncIdlingTheftOwnerDiscoveryTimer(working);
    if (idlingNoticeSync.changed) {
      working = idlingNoticeSync.nextState;
      didChange = true;
    }
    const rentalSync = processExpiredVehicleRentals(working);
    if (rentalSync.returnedContracts.length > 0) {
      working = rentalSync.nextSave;
      didChange = true;
      setRentalReturnNotice(rentalSync.returnedContracts[0]);
    }
    if (!didChange) return;
    setStore((curr) => ({
      ...curr,
      slots: {
        ...curr.slots,
        [working.slotId]: working,
      },
    }));
  }, [
    activeSave?.slotId,
    activeSave?.currentDate,
    activeSave?.currentTimeMinutes,
    activeSave?.startPreferences?.autoDrivingLicenseEnabled,
    activeSave?.startPreferences?.autoDrivingLicenseCategory,
  ]);

  // Close mood popover on click outside or Escape
  useEffect(() => {
    if (!moodPopoverOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (moodPopoverRef.current && !moodPopoverRef.current.contains(e.target as Node)) {
        setMoodPopoverOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoodPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [moodPopoverOpen]);

  // Close addiction popover on click outside or Escape
  useEffect(() => {
    if (!addictionPopoverOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (addictionPopoverRef.current && !addictionPopoverRef.current.contains(e.target as Node)) {
        setAddictionPopoverOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAddictionPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [addictionPopoverOpen]);

  // Close date time-speed popover on click outside or Escape
  useEffect(() => {
    if (!dateSpeedPopoverOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (dateSpeedPopoverRef.current && !dateSpeedPopoverRef.current.contains(e.target as Node)) {
        setDateSpeedPopoverOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDateSpeedPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [dateSpeedPopoverOpen]);

  // Close school popover on click outside or Escape
  useEffect(() => {
    if (!schoolPopoverOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (schoolPopoverRef.current && !schoolPopoverRef.current.contains(e.target as Node)) {
        setSchoolPopoverOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSchoolPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [schoolPopoverOpen]);

  // Show subtle floating toast whenever a new happiness event occurs in active save
  const activeNoticeId = activeSave?.lastHappinessNotice?.id ?? null;
  useEffect(() => {
    if (!activeSave) {
      lastToastSlotIdRef.current = null;
      lastShownHappinessIdRef.current = null;
      setVisibleHappinessNotice(null);
      return;
    }
    if (lastToastSlotIdRef.current !== activeSave.slotId) {
      lastToastSlotIdRef.current = activeSave.slotId;
      lastShownHappinessIdRef.current = activeNoticeId;
      setVisibleHappinessNotice(null);
      return;
    }
    if (!activeNoticeId || activeNoticeId === lastShownHappinessIdRef.current) return;
    lastShownHappinessIdRef.current = activeNoticeId;
    setVisibleHappinessNotice(activeSave.lastHappinessNotice ?? null);
    if (happinessToastTimerRef.current !== null) {
      window.clearTimeout(happinessToastTimerRef.current);
    }
    happinessToastTimerRef.current = window.setTimeout(() => {
      setVisibleHappinessNotice(null);
      happinessToastTimerRef.current = null;
    }, 4500);
  }, [activeSave, activeNoticeId]);

  useEffect(() => {
    return () => {
      if (happinessToastTimerRef.current !== null) {
        window.clearTimeout(happinessToastTimerRef.current);
      }
    };
  }, []);

  const handleTogglePhoneOpen = (open: boolean) => {
    if (open && isPhoneConfiscated) {
      setPhoneMinimized(false);
      setPhoneOpen(false);
      return;
    }
    if (!open) {
      setPhoneMinimized(false);
      if (activeSlotId !== null) {
        setStore((prev) => {
          if (prev.activeSlotId === null) return prev;
          const current = prev.slots[prev.activeSlotId];
          if (!current) return prev;
          const zone = getPlayerLocationZone(current);
          if ((zone === 'dom' || zone === 'budynek' || zone === 'auto') && (current.phoneBatteryPct ?? 100) < 99.95) {
            const updated = setPhoneChargingState(current, true);
            return {
              ...prev,
              slots: {
                ...prev.slots,
                [prev.activeSlotId]: updated,
              },
            };
          }
          return prev;
        });
      }
    }
    setPhoneOpen(open);
  };

  const openPhoneTo = (app: PhoneAppId) => {
    if (isPhoneConfiscated) return;
    setRequestedPhoneApp(app);
    setPhoneMinimized(false);
    handleTogglePhoneOpen(true);
    setMobileMenuOpen(false);
  };

  const handleSetTimeSpeed = (nextSpeed: number) => {
    const clamped = isTimeSpeedLocked
      ? 1
      : Math.min(maxAllowedTimeSpeed, clampTimeSpeed(nextSpeed));
    setStore((prev) => {
      if (prev.activeSlotId === null) return prev;
      const current = prev.slots[prev.activeSlotId];
      if (!current) return prev;
      const isShowroomOrExpressway = isShowroomDriving || Boolean(current.activeDrive?.isDriving);
      const lockedForCurrent =
        isTimeSpeedLocked ||
        isPlayerInPrison(current) ||
        Boolean(current.legal?.activeHeavyArrestProcedure);
      const capTo5x = isVehicleMax5xMode || isShowroomOrExpressway;
      const effectiveSpeed = lockedForCurrent
        ? 1
        : capTo5x
          ? Math.min(5, Math.max(1, clamped))
          : clamped;
      if (current.timeSpeed === effectiveSpeed) return prev;
      return {
        ...prev,
        slots: {
          ...prev.slots,
          [prev.activeSlotId]: {
            ...current,
            timeSpeed: effectiveSpeed,
            lastSavedAt: new Date().toISOString(),
          },
        },
      };
    });
  };

  const handleUpdateActiveSave = (nextSave: SaveGame | null | undefined) => {
    if (!nextSave || typeof nextSave !== 'object') return;
    setStore((prev) => {
      const targetSlotId = nextSave.slotId ?? prev.activeSlotId;
      if (!targetSlotId) return prev;
      return {
        ...prev,
        slots: {
          ...prev.slots,
          [targetSlotId]: {
            ...nextSave,
            slotId: targetSlotId,
            lastSavedAt: new Date().toISOString(),
          },
        },
      };
    });
  };

  const handleSelectSlot = (slotId: SlotId) => {
    const target = store.slots[slotId];
    if (!target || target.careerEnded) return;
    setStore((prev) => ({ ...prev, activeSlotId: slotId }));
    setActiveTab('overview');
    setMobileMenuOpen(false);
  };

  const prevActiveSaveRef = useRef<SaveGame | null>(null);
  useEffect(() => {
    if (!activeSave) {
      prevActiveSaveRef.current = null;
      return;
    }
    const prev = prevActiveSaveRef.current;
    if (
      prev &&
      prev.slotId === activeSave.slotId &&
      !prev.careerEnded &&
      !activeSave.careerEnded &&
      activeSave.currentDate > prev.currentDate
    ) {
      recordTimeCheckpoint(prev.slotId, prev);
    }
    prevActiveSaveRef.current = activeSave;
  }, [activeSave]);

  const handleCreateSlot = (
    slotId: SlotId,
    name: string,
    startingAge: number,
    startPreferences: CharacterStartPreferences,
    startMonth: number | undefined,
    birthMonth: number,
    birthDay: number,
    startingMood: StartingHappinessMood = 'random'
  ) => {
    clearSlotTimeCheckpoints(slotId);
    const fresh = createNewSaveGame(
      slotId,
      name,
      startingAge,
      startPreferences,
      startMonth,
      birthMonth,
      birthDay,
      startingMood
    );
    setStore((prev) => ({
      activeSlotId: slotId,
      slots: {
        ...prev.slots,
        [slotId]: fresh,
      },
    }));
    setActiveTab('overview');
  };

  const handleImportSlot = (slotId: SlotId, save: SaveGame) => {
    clearSlotTimeCheckpoints(slotId);
    setStore((prev) => ({
      activeSlotId: slotId,
      slots: {
        ...prev.slots,
        [slotId]: save,
      },
    }));
    setSlotImportEpoch((n) => n + 1);
    setActiveTab('overview');
  };

  const handleResetSlot = (slotId: SlotId) => {
    clearSlotTimeCheckpoints(slotId);
    setStore((prev) => ({
      activeSlotId: prev.activeSlotId === slotId ? null : prev.activeSlotId,
      slots: {
        ...prev.slots,
        [slotId]: null,
      },
    }));
  };

  const handleManualSave = () => {
    if (!activeSave) return;
    handleUpdateActiveSave(activeSave);
  };

  const handleAdvanceTime = (days: number, label: string) => {
    if (!activeSave) return;
    recordTimeCheckpoint(activeSave.slotId, activeSave);
    const { nextState, report } = advanceDaysWithSmartPause(activeSave, days, label);
    handleUpdateActiveSave(nextState);
    if (report) {
      setDateSpeedPopoverOpen(false);
      setTimeSkipAlertReport(report);
    }
  };

  const handleRewindTime = (unit: 'day' | 'month', label?: string) => {
    if (!activeSave) return;
    const { nextSave } = rewindWithSyncedHistory(
      activeSave.slotId,
      activeSave,
      unit,
      label
    );
    handleUpdateActiveSave(nextSave);
  };

  // Full-screen 3-Slot Selector when no slot is active
  if (!activeSave) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F1F5F9] dark:bg-[#0B1120]">
        <header className="sticky top-0 z-30 bg-white dark:bg-[#111827] border-b border-[#E2E8F0] dark:border-slate-800 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="font-display text-base font-semibold text-[#0F172A] dark:text-white truncate whitespace-nowrap">
              MY LIFE LAB
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/api/download-project-zip"
              download="Kapital_Zycia_Pelny_Projekt.zip"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-4 py-2 text-xs font-bold shadow-md transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Pobierz w 1 pliku ZIP (62.5 MB)</span>
            </a>
            <button
              type="button"
              onClick={() => setExportProjectModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-3 py-2 text-xs font-semibold border border-slate-700 transition-all cursor-pointer"
            >
              <FolderArchive className="w-4 h-4 text-emerald-400" />
              <span>Instrukcja</span>
            </button>
          </div>
        </header>
        <div className="flex-1">
          <SaveSlotsView
            store={store}
            isFullScreen
            theme={theme}
            onChangeTheme={setTheme}
            onSelectSlot={handleSelectSlot}
            onCreateSlot={handleCreateSlot}
            onImportSlot={handleImportSlot}
            onResetSlot={handleResetSlot}
          />
        </div>
        <ExportGameProjectModal
          isOpen={exportProjectModalOpen}
          onClose={() => setExportProjectModalOpen(false)}
        />
      </div>
    );
  }

  // Permanent ZGON screen (no continue, hospital revive, or backup restore allowed)
  if (activeSave.careerEnded) {
    return (
      <DeathScreenModal
        save={activeSave}
        onStartNewGame={() => handleResetSlot(activeSave.slotId)}
        onOpenSlots={() => {
          setStore((prev) => ({ ...prev, activeSlotId: null }));
        }}
      />
    );
  }

  const age = getExactAge(activeSave.birthDate, activeSave.currentDate);
  const isAdult = age.years >= 18;
  const activeLegalNotice = activeSave.legal?.lastLegalNotice ?? null;
  const backpackCount = getBackpackCount(activeSave);
  const headerMoodInfo = getHappinessStageInfo(
    activeSave.happiness,
    activeSave.substances,
    activeSave.arousalLevel
  );
  const hasStimulantTolerance = (activeSave.substances?.monthsSinceFirstPowderUse || 0) >= 4;
  const headerAddictionInfo = getAddictionBadgeInfo(activeSave);
  const addictionPct = Math.max(0, Math.min(100, headerAddictionInfo.exactLevel));
  const addictionScaleMeta =
    addictionPct < 1
      ? {
          word: 'Brak',
          swatchClass: 'bg-white border-slate-400',
          pointerClass: 'bg-white border-slate-700',
          textClass: 'text-slate-600 dark:text-slate-200',
        }
      : addictionPct < 25
        ? {
            word: 'Nawyki',
            swatchClass: 'bg-yellow-400 border-yellow-600/80',
            pointerClass: 'bg-yellow-400 border-slate-900',
            textClass: 'text-yellow-700 dark:text-yellow-300',
          }
        : addictionPct < 55
          ? {
              word: 'Umiark.',
              swatchClass: 'bg-red-500 border-red-700',
              pointerClass: 'bg-red-500 border-white dark:border-slate-950',
              textClass: 'text-red-600 dark:text-red-400',
            }
          : addictionPct < 80
            ? {
                word: 'Silne',
                swatchClass: 'bg-purple-600 border-purple-800',
                pointerClass: 'bg-purple-600 border-white dark:border-slate-950',
                textClass: 'text-purple-700 dark:text-purple-300',
              }
            : {
                word: 'Krytyczne',
                swatchClass: 'bg-zinc-950 border-slate-400',
                pointerClass: 'bg-zinc-950 border-white',
                textClass: 'text-zinc-950 dark:text-zinc-100',
              };
  const activeAddictionIcons: Array<{ id: string; icon: string; label: string; points: number }> = [];
  for (const src of headerAddictionInfo.topSources) {
    if (src.key === 'substances') {
      const sub = activeSave.substances;
      const usedPowder =
        Boolean(sub?.firstPowderUseDate) ||
        (sub?.powderTotalGramsUsed || 0) > 0 ||
        (sub?.powderPhaseMinutesLeft || 0) > 0;
      const usedCannabis =
        Boolean(sub?.cannabisEuphoriaActive) ||
        (sub?.cannabisPhaseMinutesLeft || 0) > 0 ||
        (sub?.cannabisSessionGrams || 0) > 0;
      if (usedPowder) {
        activeAddictionIcons.push({
          id: 'substances-powder',
          icon: '❄️',
          label: 'Stymulanty / proszek',
          points: src.points,
        });
      }
      if (usedCannabis) {
        activeAddictionIcons.push({
          id: 'substances-cannabis',
          icon: '🌿',
          label: 'Marihuana / zioło',
          points: src.points,
        });
      }
      if (!usedPowder && !usedCannabis) {
        activeAddictionIcons.push({
          id: src.key,
          icon: src.icon,
          label: src.label,
          points: src.points,
        });
      }
    } else {
      activeAddictionIcons.push({
        id: src.key,
        icon: src.icon,
        label: src.label,
        points: src.points,
      });
    }
  }

  const hasTransportCompany = Boolean(activeSave?.trucking?.company?.founded);
  const hasManufacturingCompany = Boolean(activeSave?.manufacturing?.status === 'active');
  const ownsAnyCompany = hasTransportCompany || hasManufacturingCompany;

  const navItems: Array<{
    key: string;
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    adultOnly?: boolean;
    onSelect?: () => void;
    isActive?: boolean;
  }> = [
    { key: 'me', id: 'me', label: 'JA', icon: User },
    { key: 'live', id: 'live', label: 'Na żywo', icon: Video },
    { key: 'overview', id: 'overview', label: 'CZAS', icon: LayoutDashboard },
    {
      key: 'garage',
      id: 'garage',
      label: (activeSave.ownedCars || []).length > 0 ? `Mój Garaż (${(activeSave.ownedCars || []).length})` : 'Mój Garaż',
      icon: Car,
      isActive: activeTab === 'garage' && garageModeReq?.mode !== 'showroom',
      onSelect: () => {
        setGarageModeReq({ mode: 'garage', nonce: Date.now() });
        setActiveTab('garage');
      },
    },
    {
      key: 'showroom',
      id: 'garage',
      label: 'Salon i Konfigurator',
      icon: SlidersHorizontal,
      isActive: activeTab === 'garage' && garageModeReq?.mode === 'showroom',
      onSelect: () => {
        setGarageModeReq({ mode: 'showroom', nonce: Date.now() });
        setActiveTab('garage');
      },
    },
    { key: 'hideout', id: 'hideout', label: 'Dziupla poza miastem', icon: Warehouse },
    ...(ownsAnyCompany
      ? [
          {
            key: 'my_company',
            id: (hasTransportCompany ? 'trucking' : 'manufacturing') as ActiveTab,
            label: 'Moja firma',
            icon: Building2,
            isActive: hasTransportCompany
              ? activeTab === 'trucking' && truckingSubTabReq?.tab === 'company'
              : activeTab === 'manufacturing',
            onSelect: () => {
              if (hasTransportCompany) {
                setTruckingSubTabReq({ tab: 'company', nonce: Date.now() });
                setActiveTab('trucking');
              } else {
                setActiveTab('manufacturing');
              }
            },
          },
        ]
      : []),
    { key: 'manufacturing', id: 'manufacturing', label: 'Własna firma (Produkcja)', icon: Factory },
    { key: 'slots', id: 'slots', label: 'Zapisy / 3 Sloty', icon: FolderKanban },
  ];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="flex-1 min-h-0 overflow-y-auto">
        {/* Brand */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            MY LIFE LAB
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Zamknij menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Character Compact Summary */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
          <SaveCharacterAvatar
            save={activeSave}
            variant="portrait"
            className="h-10 w-10 rounded-lg border border-slate-200 dark:border-slate-700"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {activeSave.playerName}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Slot {activeSave.slotId} · {age.years} lat, {age.months} m.
            </p>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.isActive ?? activeTab === item.id;
            const locked = Boolean(item.adultOnly && !isAdult);
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  if (item.onSelect) {
                    item.onSelect();
                  } else {
                    setActiveTab(item.id);
                  }
                  setMobileMenuOpen(false);
                }}
                className={`w-full min-h-[44px] flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-sm'
                    : item.key === 'showroom'
                      ? 'border border-slate-200 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-800/40 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {locked && <Lock className="w-3.5 h-3.5 shrink-0 text-slate-400" />}
              </button>
            );
          })}

          {/* School Selector inside Side Navigation */}
          <div ref={schoolPopoverRef} className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
            {(() => {
              const trackShort = activeSave.schoolEnrollmentPending
                ? 'Wybierz szkołę'
                : activeSave.inSchool
                  ? activeSave.secondarySchoolTrack === 'liceum'
                    ? 'Liceum'
                    : activeSave.secondarySchoolTrack === 'technikum'
                      ? 'Technikum'
                      : activeSave.secondarySchoolTrack === 'zawodowka'
                        ? 'Zawodówka'
                        : 'Szkoła'
                  : activeSave.graduatedHighSchool
                    ? 'Absolwent'
                    : 'Tylko podstawówka';
              const toneCls = activeSave.schoolEnrollmentPending
                ? 'border-amber-500/70 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                : activeSave.inSchool
                  ? 'border-sky-500/50 bg-sky-500/10 text-sky-800 dark:text-sky-200'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200';
              return (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setSchoolPopoverOpen((o) => !o);
                      gameAudio.playClick();
                    }}
                    title="Wybór szkoły lub zakończenie edukacji na szkole podstawowej"
                    aria-label={`Szkoła: ${trackShort}`}
                    aria-expanded={schoolPopoverOpen}
                    className={`w-full min-h-[44px] flex items-center justify-between rounded-xl border px-3 py-2 text-sm font-semibold transition-all hover:brightness-95 dark:hover:brightness-110 cursor-pointer ${toneCls}`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <GraduationCap className="w-4 h-4 shrink-0" />
                      <span className="truncate">Szkoła: {trackShort}</span>
                    </span>
                    <span className="text-[11px] opacity-75 shrink-0">
                      {schoolPopoverOpen ? '▲' : '▼'}
                    </span>
                  </button>

                  {schoolPopoverOpen && (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 p-2.5 space-y-2 text-left">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Edukacja i wybór szkoły
                        </p>
                        <p className="text-[11px] font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                          {activeSave.schoolEnrollmentPending
                            ? 'Po 8. klasie — wybierz dalszą drogę'
                            : activeSave.inSchool
                              ? `${activeSave.secondarySchoolProgramName || trackShort} (kl. ${activeSave.schoolYear})`
                              : activeSave.graduatedHighSchool
                                ? 'Ukończona szkoła średnia'
                                : 'Ukończona tylko szkoła podstawowa'}
                        </p>
                      </div>

                      <div className="space-y-1">
                        {SECONDARY_SCHOOL_TRACKS.map((track) => {
                          const firstProg = getSecondaryProgramsByTrack(track.id)[0];
                          const isCurrentTrack =
                            activeSave.inSchool && activeSave.secondarySchoolTrack === track.id;
                          return (
                            <button
                              key={track.id}
                              type="button"
                              onClick={() => {
                                if (!firstProg) return;
                                const res = enrollInSecondarySchool(activeSave, firstProg.id);
                                if (!res.error) handleUpdateActiveSave(res.nextState);
                                setSchoolPopoverOpen(false);
                                setMobileMenuOpen(false);
                                gameAudio.playClick();
                              }}
                              className={`w-full rounded-lg border px-2 py-1.5 text-left text-[11px] transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                                isCurrentTrack
                                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-100 font-bold'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              <span className="truncate">{track.shortLabel}</span>
                              <span className="font-mono text-[10px] opacity-75 shrink-0">
                                {track.durationYears} l.
                              </span>
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => {
                            const res = choosePrimaryOnlyEducation(activeSave);
                            if (!res.error) handleUpdateActiveSave(res.nextState);
                            setSchoolPopoverOpen(false);
                            setMobileMenuOpen(false);
                            gameAudio.playClick();
                          }}
                          className={`w-full rounded-lg border px-2 py-1.5 text-left text-[11px] transition-colors cursor-pointer ${
                            !activeSave.inSchool && !activeSave.schoolEnrollmentPending && !activeSave.graduatedHighSchool
                              ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-100 font-bold'
                              : 'border-rose-200 dark:border-rose-900/70 bg-rose-50/70 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-950/60'
                          }`}
                        >
                          Tylko podstawówka
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1 pt-1 border-t border-slate-200 dark:border-slate-700">
                        <button
                          type="button"
                          onClick={() => {
                            setSchoolPopoverOpen(false);
                            setMobileMenuOpen(false);
                            setSchoolModalState({ open: true, picker: true });
                            gameAudio.playClick();
                          }}
                          className="rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 px-2 py-1.5 text-[10px] font-bold cursor-pointer"
                        >
                          Kierunki
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSchoolPopoverOpen(false);
                            setMobileMenuOpen(false);
                            setSchoolModalState({ open: true, picker: false });
                            gameAudio.playClick();
                          }}
                          className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 px-2 py-1.5 text-[10px] font-semibold cursor-pointer"
                        >
                          Wejdź
                        </button>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          {/* Quick Open Smartphone Bank Shortcut */}
          <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              disabled={isPhoneConfiscated}
              onClick={() => openPhoneTo('bank')}
              title={
                isPhoneConfiscated
                  ? 'Smartfon skonfiskowany do depozytu więziennego na czas odbywania kary'
                  : 'Otwórz aplikację Bank w Smartfonie'
              }
              className={`w-full flex items-center justify-between rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isPhoneConfiscated
                  ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/50 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-70'
                  : 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 cursor-pointer'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Smartphone
                  className={`w-4 h-4 shrink-0 ${
                    isPhoneConfiscated ? 'text-slate-400' : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                />
                <span className="truncate">
                  {isPhoneConfiscated ? 'Telefon w depozycie' : 'Bank w Smartfonie'}
                </span>
              </span>
              {isPhoneConfiscated && <Lock className="w-3.5 h-3.5 shrink-0 text-slate-400" />}
            </button>
            <button
              type="button"
              onClick={() => setExportProjectModalOpen(true)}
              className="w-full mt-2 flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-950/20 hover:bg-emerald-950/40 px-3 py-2.5 text-sm font-semibold text-emerald-300 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5 truncate">
                <FolderArchive className="w-4 h-4 shrink-0 text-emerald-400" />
                <span className="truncate">Eksportuj projekt (ZIP)</span>
              </span>
            </button>
          </div>
        </nav>
      </div>

      {/* Bottom Audio, Theme Switcher & Auto-save Info */}
      <div className="p-4 border-t border-slate-100 dark:border-[#243241] space-y-3">
        {/* Background Music & Sound Effects Controls */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-1 rounded-lg bg-slate-100 dark:bg-[#18232e] border border-slate-200 dark:border-[#2a3948] p-1">
            <button
              type="button"
              onClick={() => {
                const nextMute = gameAudio.toggleMute();
                setIsMuted(nextMute);
                gameAudio.playClick();
              }}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#233242] transition-colors cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>{isMuted ? 'Wycisz' : 'Dźwięk'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAudioMixerOpen((prev) => !prev);
                gameAudio.playClick();
              }}
              title="Ustawienia głośności (otoczenie, silnik, efekty, muzyka)"
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                audioMixerOpen
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-200 dark:bg-[#233242] text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-[#2c3f52]'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3 shrink-0" />
              <span>Głośność</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const nextTrack =
                  currentTrack === 'none'
                    ? 'calm'
                    : currentTrack === 'calm'
                      ? 'aggressive'
                      : 'none';
                setCurrentTrack(nextTrack);
                gameAudio.setTrack(nextTrack);
                gameAudio.playClick();
              }}
              title="Przełącz muzykę w tle"
              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                currentTrack === 'calm'
                  ? 'bg-sky-600 text-white'
                  : currentTrack === 'aggressive'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-200 dark:bg-[#233242] text-slate-700 dark:text-slate-300'
              }`}
            >
              <Music className="w-3 h-3 shrink-0" />
              <span>
                {currentTrack === 'none'
                  ? 'Wył'
                  : currentTrack === 'calm'
                    ? 'Spok.'
                    : 'Agres.'}
              </span>
            </button>
          </div>

          {audioMixerOpen && (
            <div className="rounded-xl border border-slate-200 dark:border-[#2a3948] bg-white dark:bg-[#141e28] p-2.5 shadow-sm">
              <AudioMixerPanel
                variant="theme"
                compact
                title="Głośność gry"
                onClose={() => setAudioMixerOpen(false)}
              />
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <Palette className="w-3.5 h-3.5" />
            Motyw wyglądu
          </p>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 dark:bg-[#18232e] p-0.5">
            {THEME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={`rounded-md py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  theme === opt.id
                    ? 'bg-white dark:bg-[#2a3948] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
          <p className="font-medium text-slate-700 dark:text-slate-300">Autozapis aktywny</p>
          <p className="font-mono tabular-nums text-[11px]">
            Ostatni zapis:{' '}
            {new Date(activeSave.lastSavedAt).toLocaleTimeString('pl-PL', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })}
          </p>
        </div>
      </div>
    </div>
  );

  const compactMobileDriveChrome = activeTab === 'live' && isLiveSceneDriving;
  const isLiveTab = activeTab === 'live';

  return (
    <div
      className={`${
        compactMobileDriveChrome || isLiveTab ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'
      } bg-[#F1F5F9] dark:bg-[#101821] text-[#0F172A] dark:text-slate-100 flex`}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-[2px]" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative z-10 w-64 max-w-[80vw] h-full">{renderSidebarContent()}</div>
        </div>
      )}

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        {/* Top Navigation Header — 30% more transparent over live scenery */}
        <header
          className={`${
            isLiveTab
              ? 'absolute top-0 inset-x-0 z-30 bg-white/70 dark:bg-[#141d26]/70 backdrop-blur-sm border-b border-[#E2E8F0]/70 dark:border-[#243241]/70'
              : 'sticky top-0 z-30 bg-white dark:bg-[#141d26] border-b border-[#E2E8F0] dark:border-[#243241]'
          } text-[#0F172A] dark:text-white flex items-center justify-between gap-2 transition-colors ${
            compactMobileDriveChrome
              ? 'px-2.5 sm:px-5 lg:px-7 h-11 sm:h-12'
              : 'px-3 sm:px-5 lg:px-7 h-14'
          }`}
        >
          {/* Left: Clean Hamburger Menu + 2-Line Character Profile */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1f2c3a] hover:text-slate-900 dark:hover:text-white transition-colors shrink-0 cursor-pointer"
              aria-label="Otwórz menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {activeSave ? (
              <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('me');
                    gameAudio.playClick();
                  }}
                  title="Otwórz zakładkę Ja (Twoja postać i szafa)"
                  aria-label={`Postać ${activeSave.playerName} — otwórz zakładkę Ja`}
                  className={`${
                    isLiveTab ? 'inline-flex' : 'inline-flex lg:hidden'
                  } shrink-0 items-center justify-center bg-transparent border-0 shadow-none p-0 hover:scale-105 transition-transform cursor-pointer`}
                >
                  <SaveCharacterAvatar
                    save={activeSave}
                    variant="full"
                    transparent
                    className={
                      compactMobileDriveChrome
                        ? 'h-10 w-6 sm:h-11 sm:w-7'
                        : 'h-12 w-7 sm:h-[52px] sm:w-8'
                    }
                  />
                </button>
                <div className="flex flex-col justify-center leading-tight min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[14px] sm:text-[15px] font-bold tracking-tight text-[#0F172A] dark:text-white truncate">
                      {activeSave.playerName}
                    </span>
                  <div ref={moodPopoverRef} className="relative inline-flex items-center shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setMoodPopoverOpen((o) => !o);
                        setAddictionPopoverOpen(false);
                        setDateSpeedPopoverOpen(false);
                        setSchoolPopoverOpen(false);
                        gameAudio.playClick();
                      }}
                      title={`${headerMoodInfo.emoji} ${headerMoodInfo.displayLabel} (${headerMoodInfo.value}%) — ${headerMoodInfo.gameplayEffect}`}
                      aria-label={`Nastrój: ${headerMoodInfo.displayLabel} (${headerMoodInfo.value}%)`}
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] sm:text-xs font-semibold leading-none whitespace-nowrap transition-all hover:brightness-95 dark:hover:brightness-110 cursor-pointer ${headerMoodInfo.badgeBorderClass} ${headerMoodInfo.badgeBgClass} ${headerMoodInfo.badgeTextClass}`}
                    >
                      <span role="img" aria-hidden="true" className="text-[12px] sm:text-[13px] leading-none">
                        {headerMoodInfo.emoji}
                      </span>
                      <span>{headerMoodInfo.displayLabel}</span>
                      <span className="hidden sm:inline font-mono tabular-nums opacity-80">
                        {headerMoodInfo.value}%
                      </span>
                    </button>

                    {moodPopoverOpen && (
                      <div className="absolute left-0 top-full mt-2 z-50 w-72 sm:w-80 rounded-2xl border border-[#E2E8F0] dark:border-[#2e3e50] bg-white dark:bg-[#18232e]/98 backdrop-blur p-3.5 shadow-2xl space-y-3 text-left">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              Szczęście i samopoczucie
                            </p>
                            <p className="text-sm font-extrabold text-slate-950 dark:text-white flex items-center gap-1.5 mt-0.5">
                              <span>{headerMoodInfo.emoji}</span>
                              <span>{headerMoodInfo.displayLabel}</span>
                              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                ({headerMoodInfo.displaySublabel})
                              </span>
                            </p>
                          </div>
                          <span className="font-mono text-base font-black tabular-nums text-slate-950 dark:text-white">
                            {headerMoodInfo.value}%
                          </span>
                        </div>

                        <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-[#101821] overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${headerMoodInfo.barClass}`}
                            style={{ width: `${Math.max(3, headerMoodInfo.value)}%` }}
                          />
                        </div>

                        <div className="space-y-1 text-[11px]">
                          <p className="text-slate-700 dark:text-slate-300 leading-snug">
                            {headerMoodInfo.description}
                          </p>
                          <p className="font-semibold text-sky-700 dark:text-sky-300">
                            Wpływ: {headerMoodInfo.gameplayEffect}
                          </p>
                          {headerMoodInfo.isSyntheticEuphoria && (
                            <p className="rounded-lg bg-fuchsia-500/15 border border-fuchsia-500/40 px-2 py-1 text-[10px] font-bold text-fuchsia-700 dark:text-fuchsia-200">
                              Sztuczna euforia (efekt używek) — po zakończeniu fazy nastąpi gwałtowny spadek nastroju.
                            </p>
                          )}
                          {hasStimulantTolerance && (
                            <p className="rounded-lg bg-amber-500/15 border border-amber-500/40 px-2 py-1 text-[10px] font-semibold text-amber-800 dark:text-amber-200">
                              Wieloletnia tolerancja (4+ mies. stymulantów) ogranicza naturalną regenerację nastroju na trzeźwo.
                            </p>
                          )}
                        </div>

                        {(activeSave.happinessHistory || []).length > 0 && (
                          <div className="border-t border-slate-200 dark:border-[#2a3948] pt-2 space-y-1.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              Ostatnie zmiany nastroju
                            </p>
                            <div className="space-y-1 max-h-32 overflow-y-auto pr-0.5">
                              {(activeSave.happinessHistory || []).slice(0, 6).map((entry) => (
                                <div
                                  key={entry.id}
                                  className="flex items-center justify-between gap-2 text-[11px]"
                                >
                                  <span className="truncate text-slate-700 dark:text-slate-300">
                                    {entry.stageEmoji} {entry.reason}
                                  </span>
                                  <span
                                    className={`font-mono font-bold tabular-nums shrink-0 ${
                                      entry.delta > 0
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : entry.delta < 0
                                          ? 'text-rose-600 dark:text-rose-400'
                                          : 'text-slate-500'
                                    }`}
                                  >
                                    {entry.delta > 0 ? `+${entry.delta}%` : `${entry.delta}%`}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="border-t border-slate-200 dark:border-[#2a3948] pt-2 space-y-1">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            9-stopniowa skala (0–100%) + Emocje
                          </p>
                          <div className="grid grid-cols-3 gap-1">
                            {HAPPINESS_STAGES.map((st) => {
                              const isCurrent = headerMoodInfo.id === st.id;
                              return (
                                <div
                                  key={st.id}
                                  className={`rounded-md px-1.5 py-1 text-[9px] leading-tight border ${
                                    isCurrent
                                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 font-bold text-sky-900 dark:text-sky-100'
                                      : 'border-slate-200/80 dark:border-[#2a3948] text-slate-500 dark:text-slate-400'
                                  }`}
                                >
                                  <div className="truncate">
                                    {st.emoji} {st.label}
                                  </div>
                                  <div className="font-mono tabular-nums opacity-80">
                                    {st.min}–{st.max}%
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          <div
                            className={`mt-1.5 flex items-center justify-between rounded-md px-2 py-1 text-[9.5px] border ${
                              headerMoodInfo.id === 'excited'
                                ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/60 font-bold text-rose-900 dark:text-rose-100'
                                : (activeSave.arousalLevel || 0) > 0
                                  ? 'border-rose-400/50 bg-rose-50/50 dark:bg-rose-950/25 text-rose-700 dark:text-rose-200'
                                  : 'border-slate-200/80 dark:border-[#2a3948] text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            <span>
                              {EXCITED_EMOTION_STAGE.emoji} {EXCITED_EMOTION_STAGE.label} (bliskość i chemia)
                            </span>
                            <span className="font-mono font-bold tabular-nums">
                              {Math.round(activeSave.arousalLevel || 0)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {(() => {
                    const liveVitals = computeLiveHealthVitals(activeSave);
                    const cls =
                      liveVitals.currentThreatLevel === 'krytyczny'
                        ? 'border-rose-500/70 bg-rose-500/15 text-rose-700 dark:text-rose-200'
                        : liveVitals.currentThreatLevel === 'wysoki'
                          ? 'border-amber-500/70 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                          : 'border-emerald-500/45 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200';
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          setMyHealthModalOpen(true);
                          setMoodPopoverOpen(false);
                          setAddictionPopoverOpen(false);
                          setDateSpeedPopoverOpen(false);
                          setSchoolPopoverOpen(false);
                          gameAudio.playClick();
                        }}
                        title={`MOJE ZDROWIE: ${liveVitals.overallHealthPct}% — ${liveVitals.currentThreatLabel}`}
                        aria-label={`Moje zdrowie: ${liveVitals.overallHealthPct}%`}
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] sm:text-xs font-semibold leading-none whitespace-nowrap transition-all hover:brightness-95 dark:hover:brightness-110 cursor-pointer shrink-0 ${cls}`}
                      >
                        <Activity className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                        <span>MOJE ZDROWIE</span>
                        <span className="hidden sm:inline font-mono tabular-nums opacity-85">
                          {liveVitals.overallHealthPct}%
                        </span>
                      </button>
                    );
                  })()}
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] mt-0.5 min-w-0">
                  <span className="text-[#475569] dark:text-slate-400 font-medium whitespace-nowrap shrink-0">
                    {formatAgeYearsPL(age.years)}
                  </span>

                  <div ref={addictionPopoverRef} className="relative inline-flex items-center shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setAddictionPopoverOpen((o) => !o);
                        setMoodPopoverOpen(false);
                        setDateSpeedPopoverOpen(false);
                        setSchoolPopoverOpen(false);
                        gameAudio.playClick();
                      }}
                      title={`Uzależnienie: ${headerAddictionInfo.label} (${headerAddictionInfo.level}%)${
                        activeAddictionIcons.length > 0
                          ? ` — ${activeAddictionIcons.map((i) => `${i.icon} ${i.label}`).join(', ')}`
                          : ''
                      }`}
                      aria-label={`Uzależnienie: ${headerAddictionInfo.label} (${headerAddictionInfo.level}%)`}
                      className="group flex flex-col items-start justify-center leading-none rounded-md px-1 py-0.5 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                    >
                      <div className="flex items-center gap-1 text-[9px] font-bold leading-none whitespace-nowrap">
                        <span
                          className={`inline-block h-1.5 w-1.5 rounded-full border shrink-0 ${addictionScaleMeta.swatchClass}`}
                        />
                        <span className={addictionScaleMeta.textClass}>
                          {addictionScaleMeta.word} {headerAddictionInfo.level}%
                        </span>
                      </div>
                      <div className="relative mt-[3px] h-[5px] w-[72px] sm:w-[92px] rounded-full border border-slate-400/70 dark:border-slate-500/80 bg-[linear-gradient(to_right,#ffffff_0%,#facc15_26%,#ef4444_54%,#9333ea_79%,#09090b_100%)] overflow-visible">
                        <span
                          className={`absolute -top-[3px] h-[9px] w-[5px] -translate-x-1/2 rounded-[2px] border shadow-sm transition-all duration-300 ${addictionScaleMeta.pointerClass}`}
                          style={{ left: `${addictionPct}%` }}
                        />
                      </div>
                      {activeAddictionIcons.length > 0 && (
                        <div className="mt-[2px] flex items-center gap-0.5 text-[9px] leading-none">
                          {activeAddictionIcons.slice(0, 5).map((item) => (
                            <span
                              key={item.id}
                              role="img"
                              aria-label={item.label}
                              title={`${item.label} (${item.points} pkt)`}
                              className="inline-flex items-center justify-center rounded-[3px] bg-white/80 dark:bg-slate-900/80 px-[1px] leading-none shadow-[0_0_0_0.5px_rgba(100,116,139,0.35)]"
                            >
                              {item.icon}
                            </span>
                          ))}
                        </div>
                      )}
                    </button>

                    {addictionPopoverOpen && (
                      <div className="absolute left-0 top-full mt-2 z-50 w-72 rounded-2xl border border-[#E2E8F0] dark:border-[#2e3e50] bg-white dark:bg-[#18232e]/98 backdrop-blur p-3.5 shadow-2xl space-y-2.5 text-left">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              Stan uzależnienia
                            </p>
                            <p className={`text-sm font-extrabold flex items-center gap-1.5 mt-0.5 ${addictionScaleMeta.textClass}`}>
                              <span
                                className={`inline-block h-2.5 w-2.5 rounded-full border shrink-0 ${addictionScaleMeta.swatchClass}`}
                              />
                              <span className="truncate">{headerAddictionInfo.label}</span>
                            </p>
                          </div>
                          <span className="font-mono text-base font-black tabular-nums text-slate-950 dark:text-white shrink-0">
                            {headerAddictionInfo.level}%
                          </span>
                        </div>

                        <div>
                          <div className="relative h-2.5 w-full rounded-full border border-slate-400/70 dark:border-slate-500/80 bg-[linear-gradient(to_right,#ffffff_0%,#facc15_26%,#ef4444_54%,#9333ea_79%,#09090b_100%)] overflow-visible">
                            <span
                              className={`absolute -top-1 h-4 w-1.5 -translate-x-1/2 rounded-[2px] border shadow-md transition-all duration-300 ${addictionScaleMeta.pointerClass}`}
                              style={{ left: `${addictionPct}%` }}
                            />
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[9px] font-semibold text-slate-500 dark:text-slate-400">
                            <span>Czysty</span>
                            <span>Nawyki</span>
                            <span>Średnie</span>
                            <span>Silne</span>
                            <span>Krytyczne</span>
                          </div>
                        </div>

                        <div className="rounded-lg bg-slate-100/90 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/70 px-2.5 py-2 text-[11px] leading-snug">
                          <p className="font-bold text-slate-800 dark:text-slate-100">
                            {headerAddictionInfo.hintTitle}
                          </p>
                          <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                            {headerAddictionInfo.hintText}
                          </p>
                        </div>

                        <div className="border-t border-slate-200 dark:border-[#2a3948] pt-2 space-y-1.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Aktywne źródła nałogu
                          </p>
                          {activeAddictionIcons.length > 0 ? (
                            <div className="space-y-1">
                              {activeAddictionIcons.map((item) => (
                                <div
                                  key={item.id}
                                  className="flex items-center justify-between gap-2 text-[11px]"
                                >
                                  <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium truncate">
                                    <span className="text-sm leading-none">{item.icon}</span>
                                    <span className="truncate">{item.label}</span>
                                  </span>
                                  <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white shrink-0">
                                    {item.points} pkt
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              Brak aktywnych uzależnień — postać jest czysta.
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <LegalStatusBadge
                    save={activeSave}
                    onUpdateSave={handleUpdateActiveSave}
                    onAdvanceTime={handleAdvanceTime}
                    onOpenMSad={() => openPhoneTo('msad')}
                  />
                </div>
              </div>
              </div>
            ) : (
              <h1 className="font-display text-base font-semibold text-[#0F172A] dark:text-white truncate whitespace-nowrap">
                {TAB_TITLES[activeTab]}
              </h1>
            )}
          </div>

          {/* Right: Clean 2-Line Stacked Date & Emerald Cash Readout + Quick Download */}
          {activeSave && (
            <div className="shrink-0 flex items-center gap-3">
              <a
                href="/api/download-project-zip"
                download="Kapital_Zycia_Pelny_Projekt.zip"
                title="Pobierz całą grę w jednym pliku ZIP (62.5 MB)"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Pobierz ZIP</span>
              </a>
              <div className="flex flex-col items-end justify-center leading-tight gap-0.5">
              <div ref={dateSpeedPopoverRef} className="relative inline-flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setDateSpeedPopoverOpen((o) => !o);
                    setMoodPopoverOpen(false);
                    setAddictionPopoverOpen(false);
                    setSchoolPopoverOpen(false);
                    gameAudio.playClick();
                  }}
                  title={`Aktualna data: ${formatDatePL(activeSave.currentDate)} · Kliknij, aby zmienić przyspieszenie czasu (${formatTimeSpeedLabel(activeTimeSpeed)})`}
                  aria-label={`Aktualna data ${formatDatePL(activeSave.currentDate)}, prędkość czasu ${formatTimeSpeedLabel(activeTimeSpeed)}`}
                  aria-expanded={dateSpeedPopoverOpen}
                  className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-0.5 -mr-1.5 text-[12px] sm:text-[13px] font-semibold text-[#0F172A] dark:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors cursor-pointer tabular-nums whitespace-nowrap"
                >
                  <Calendar className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                  <span>{formatShortDatePL(activeSave.currentDate)}</span>
                  {activeTimeSpeed !== 1 && (
                    <span className="rounded-md bg-sky-500/15 dark:bg-sky-400/20 border border-sky-500/35 px-1 py-px font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300 leading-none">
                      {formatTimeSpeedLabel(activeTimeSpeed)}
                    </span>
                  )}
                </button>

                {dateSpeedPopoverOpen && (
                  <div className="absolute right-0 top-full mt-2 z-50 w-72 sm:w-80 rounded-2xl border border-[#E2E8F0] dark:border-[#2e3e50] bg-white dark:bg-[#18232e]/98 backdrop-blur p-3.5 shadow-2xl space-y-3 text-left">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Aktualna data i tempo czasu
                        </p>
                        <p className="text-sm font-extrabold text-slate-950 dark:text-white mt-0.5 flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-sky-500 shrink-0" />
                          <span className="truncate">{formatDatePL(activeSave.currentDate)}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDateSpeedPopoverOpen(false)}
                        className="rounded-md p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white cursor-pointer shrink-0"
                        aria-label="Zamknij wybór przyspieszenia czasu"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-[11px] rounded-xl border border-slate-200 dark:border-[#2a3948] bg-slate-50 dark:bg-[#101821]/75 px-2.5 py-1.5">
                      <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
                        <Clock className="w-3.5 h-3.5 text-sky-500" />
                        Aktualne tempo:
                      </span>
                      <span className="font-mono font-bold text-slate-950 dark:text-white">
                        {formatTimeSpeedLabel(activeTimeSpeed)}
                      </span>
                    </div>

                    {isTimeSpeedLocked ? (
                      <div className="rounded-xl border border-amber-400/50 bg-amber-50 dark:bg-amber-950/50 px-3 py-2 text-[11px] text-amber-900 dark:text-amber-200 leading-snug">
                        <span className="font-bold">⏱️ Tempo zablokowane (1x): </span>
                        {isPlayerInPrison(activeSave)
                          ? 'przyspieszanie czasu jest wyłączone podczas odbywania kary w więzieniu.'
                          : activeSave.legal?.activeHeavyArrestProcedure
                            ? 'przyspieszanie czasu jest wyłączone podczas procedury zatrzymania.'
                            : 'przyspieszanie czasu jest wyłączone podczas ręcznego prowadzenia auta (włącz Autopilot GPS lub jedź jako pasażer, aby przyspieszyć do 5x).'}
                      </div>
                    ) : isVehicleMax5xMode ? (
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-300">
                          🚗 Pasażer / Autopilot — max 5x
                        </p>
                        <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Prędkość czasu w pojeździe">
                          {[1, 2, 3, 5].map((spd) => {
                            const isActive = activeTimeSpeed === spd;
                            return (
                              <button
                                key={spd}
                                type="button"
                                onClick={() => {
                                  handleSetTimeSpeed(spd);
                                  gameAudio.playClick();
                                }}
                                className={`rounded-xl py-2 font-mono text-xs font-bold tabular-nums text-center transition-all cursor-pointer border ${
                                  isActive
                                    ? 'bg-sky-600 border-sky-400 text-white shadow-sm'
                                    : 'border-slate-200 dark:border-[#2a3948] bg-slate-100/80 dark:bg-[#101821] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1f2c3a]'
                                }`}
                              >
                                {formatTimeSpeedLabel(spd)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Wybierz przyspieszenie czasu
                        </p>
                        <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Prędkość czasu w grze">
                          {TIME_SPEED_PRESETS.map((spd) => {
                            const isActive = activeTimeSpeed === spd;
                            return (
                              <button
                                key={spd}
                                type="button"
                                onClick={() => {
                                  handleSetTimeSpeed(spd);
                                  gameAudio.playClick();
                                }}
                                className={`rounded-xl py-2 font-mono text-xs font-bold tabular-nums text-center transition-all cursor-pointer border ${
                                  isActive
                                    ? 'bg-sky-600 border-sky-400 text-white shadow-sm'
                                    : 'border-slate-200 dark:border-[#2a3948] bg-slate-100/80 dark:bg-[#101821] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1f2c3a]'
                                }`}
                              >
                                {formatTimeSpeedLabel(spd)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-200 dark:border-[#2a3948] space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Cofnij lub przesuń datę
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={
                            Boolean(activeSave.careerEnded) ||
                            activeSave.currentDate <= getMinRewindDate(activeSave)
                          }
                          onClick={() => {
                            handleRewindTime('day', 'Cofnięcie czasu: -1 dzień');
                            gameAudio.playClick();
                          }}
                          className="inline-flex items-center justify-center gap-1 rounded-xl border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/90 dark:bg-amber-950/40 py-2 px-2 text-xs font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/55 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <Rewind className="w-3.5 h-3.5 shrink-0" />
                          <span>-1 dzień</span>
                        </button>
                        <button
                          type="button"
                          disabled={
                            Boolean(activeSave.careerEnded) ||
                            activeSave.currentDate <= getMinRewindDate(activeSave)
                          }
                          onClick={() => {
                            handleRewindTime('month', 'Cofnięcie czasu: -1 miesiąc');
                            gameAudio.playClick();
                          }}
                          className="inline-flex items-center justify-center gap-1 rounded-xl border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/90 dark:bg-amber-950/40 py-2 px-2 text-xs font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/55 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <Rewind className="w-3.5 h-3.5 shrink-0" />
                          <span>-1 miesiąc</span>
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(activeSave.careerEnded)}
                          onClick={() => {
                            handleAdvanceTime(1, 'Przeskok czasu: +1 dzień');
                            gameAudio.playClick();
                          }}
                          className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-[#2a3948] bg-slate-100/80 dark:bg-[#101821] py-2 px-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-[#1f2c3a] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <FastForward className="w-3.5 h-3.5 shrink-0" />
                          <span>+1 dzień</span>
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(activeSave.careerEnded)}
                          onClick={() => {
                            handleAdvanceTime(30, 'Przeskok czasu: +1 miesiąc');
                            gameAudio.playClick();
                          }}
                          className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-[#2a3948] bg-slate-100/80 dark:bg-[#101821] py-2 px-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-[#1f2c3a] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <FastForward className="w-3.5 h-3.5 shrink-0" />
                          <span>+1 miesiąc</span>
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(activeSave.careerEnded)}
                          onClick={() => {
                            handleAdvanceTime(365, 'Przeskok czasu: +1 rok');
                            gameAudio.playClick();
                          }}
                          className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-400/70 dark:border-indigo-500/60 bg-indigo-600 hover:bg-indigo-700 py-2 px-2 text-xs font-bold text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <FastForward className="w-3.5 h-3.5 shrink-0" />
                          <span>+1 rok (365 dni)</span>
                        </button>
                      </div>
                      {activeSave.lastSummary && activeSave.lastSummary.daysAdvanced < 0 && (
                        <p className="text-[10.5px] leading-snug text-amber-800 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-800/60 rounded-lg px-2 py-1.5">
                          {activeSave.lastSummary.highlights[0]}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setWalletBalanceHidden((prev) => !prev);
                  gameAudio.playClick();
                }}
                aria-label={
                  walletBalanceHidden
                    ? 'Pokaż saldo gotówki w portfelu'
                    : 'Ukryj saldo gotówki w portfelu'
                }
                title={
                  walletBalanceHidden
                    ? `Portfel gotówkowy (saldo ukryte: ${formatHeaderPLN(activeSave.cashBalance ?? 0)}) · Kliknij, aby pokazać`
                    : 'Portfel gotówkowy · Kliknij, aby ukryć saldo'
                }
                className="inline-flex items-center gap-1 text-[12px] sm:text-[13px] font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 dark:hover:text-emerald-300 transition-colors cursor-pointer tabular-nums whitespace-nowrap"
              >
                <Wallet className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 shrink-0" />
                <span>
                  {walletBalanceHidden ? '••• PLN' : formatHeaderPLN(activeSave.cashBalance ?? 0)}
                </span>
              </button>
            </div>
            </div>
          )}
        </header>

        <div
          className={
            isLiveTab
              ? `pointer-events-none absolute inset-x-0 z-25 ${
                  compactMobileDriveChrome ? 'top-11 sm:top-12' : 'top-14'
                }`
              : ''
          }
        >
        {/* Discreet Legal Status Notification Bar */}
        {activeLegalNotice && (
          <div
            className={`pointer-events-auto px-3 sm:px-6 lg:px-8 py-2 border-b text-xs flex items-center justify-between gap-3 ${
              activeLegalNotice.tone === 'success'
                ? 'bg-emerald-50/95 dark:bg-emerald-950/90 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-100'
                : activeLegalNotice.tone === 'warning'
                  ? 'bg-amber-50/95 dark:bg-amber-950/90 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-100'
                  : activeLegalNotice.tone === 'danger'
                    ? 'bg-red-50/95 dark:bg-red-950/90 border-red-200 dark:border-red-800/70 text-red-900 dark:text-red-100'
                    : 'bg-white/95 dark:bg-slate-900/90 border-[#E2E8F0] dark:border-slate-800 text-[#0F172A] dark:text-slate-200'
            }`}
          >
            <span className="leading-snug flex-1">{activeLegalNotice.text}</span>
            {activeLegalNotice.text.includes('mSĄD') && (
              <button
                type="button"
                onClick={() => openPhoneTo('msad')}
                className="rounded-lg bg-[#0d1b3e] border border-[#eab308]/50 px-2.5 py-1 text-[11px] font-bold text-[#fde047] hover:bg-[#162957] cursor-pointer shrink-0 whitespace-nowrap"
              >
                ⚖️ Otwórz mSĄD
              </button>
            )}
            <button
              type="button"
              onClick={() => handleUpdateActiveSave(dismissLegalNotice(activeSave))}
              className="rounded p-0.5 opacity-75 hover:opacity-100 cursor-pointer shrink-0"
              aria-label="Zamknij powiadomienie prawne"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Incoming Encrypted Stranger Offer Banner */}
        {!isPhoneConfiscated &&
          activeSave &&
          !activeSave.smuggling?.activeRun &&
          getUnreadSmugglingOffersCount(activeSave) > 0 && (
            <div className="pointer-events-auto px-3 sm:px-6 lg:px-8 py-1.5 border-b border-emerald-500/35 bg-emerald-950/90 text-emerald-100 text-xs flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 truncate">
                <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">
                  <strong className="text-emerald-300">Nowa wiadomość od nieznajomego:</strong> oferta przewozu towaru za granicę za szybką gotówkę!
                </span>
              </span>
              <button
                type="button"
                onClick={() => openPhoneTo('encrypted_chat')}
                className="rounded-lg bg-emerald-500 hover:bg-emerald-400 px-2.5 py-1 text-[11px] font-extrabold text-slate-950 cursor-pointer shrink-0 whitespace-nowrap"
              >
                🔒 Otwórz Szyfrowany Czat
              </button>
            </div>
          )}
        </div>

        {/* Main Scrollable Content (full-bleed for 2D Live Scene; persistent PiP across all other tabs) */}
        <main
          className={
            isLiveTab
              ? 'h-[100dvh] w-full overflow-hidden'
              : 'flex-1 p-4 sm:p-6 lg:p-8 pb-28 max-w-7xl w-full mx-auto'
          }
        >
          <LiveSceneView
            key={`${activeSave.slotId}-${slotImportEpoch}`}
            save={activeSave}
            mode={activeTab === 'live' ? 'fullscreen' : 'pip'}
            happinessNotice={visibleHappinessNotice}
            onDismissHappinessNotice={() => setVisibleHappinessNotice(null)}
            onUpdateSave={handleUpdateActiveSave}
            onAdvanceTime={handleAdvanceTime}
            onSetTimeSpeed={handleSetTimeSpeed}
            onExpandToLive={() => setActiveTab('live')}
            onOpenMSad={() => openPhoneTo('msad')}
            onOpenCasino={() => setActiveTab('casino')}
            onInsideCasinoChange={setIsInsideCasinoBuilding}
            onOpenMordApp={() => openPhoneTo('mord')}
            onOpenPropertiesApp={() => openPhoneTo('properties')}
            onDrivingModeChange={setIsLiveSceneDriving}
            onVehicleTimeModeChange={setLiveSceneVehicleTimeMode}
            onLiveTruckTelemetryChange={(telemetry) => {
              liveTruckTelemetryRef.current = telemetry;
            }}
            onOpenPhone={() => {
              setRequestedPhoneApp(null);
              setPhoneMinimized(false);
              handleTogglePhoneOpen(true);
            }}
          />
          {activeTab === 'me' && (
            <MeCharacterView
              save={activeSave}
              onUpdateSave={handleUpdateActiveSave}
              onOpenLive={() => setActiveTab('live')}
            />
          )}
          {activeTab === 'overview' && (
            <OverviewView
              save={activeSave}
              onUpdateSave={handleUpdateActiveSave}
              onAdvanceTime={handleAdvanceTime}
              onRewindTime={handleRewindTime}
              onNavigate={setActiveTab}
              onOpenBank={() => openPhoneTo('bank')}
              onOpenRealEstate={() => setRealEstateOffersModalOpen(true)}
              onOpenMoveOutModal={() => setManualMoveOutModalOpen(true)}
            />
          )}
          {activeTab === 'inventory' && (
            <InventoryView
              save={activeSave}
              onUpdateSave={handleUpdateActiveSave}
              onOpenLive={() => setActiveTab('live')}
              onClose={() => setActiveTab('overview')}
            />
          )}
          {activeTab === 'garage' && (
            <GarageShowroomView
              save={activeSave}
              onUpdateSave={handleUpdateActiveSave}
              onSetTimeSpeed={handleSetTimeSpeed}
              initialShowroomModelId={showroomFocusModelId}
              initialModeRequest={garageModeReq}
              inspectedOlxListing={inspectedOlxListing}
              onClearExternalFocus={() => setShowroomFocusModelId(null)}
              onOpenPhoneApp={(app) => openPhoneTo(app)}
              onNavigate={setActiveTab}
              onDrivingModeChange={setIsShowroomDriving}
            />
          )}
          {activeTab === 'hideout' && (
            <HideoutView save={activeSave} onUpdateSave={handleUpdateActiveSave} />
          )}
          {activeTab === 'parents' && (
            <ParentsView save={activeSave} onUpdateSave={handleUpdateActiveSave} />
          )}
          {activeTab === 'work' && (
            <WorkView save={activeSave} onUpdateSave={handleUpdateActiveSave} />
          )}
          {activeTab === 'trucking' && (
            <TruckingCareerView
              save={activeSave}
              onUpdateSave={handleUpdateActiveSave}
              requestedSubTab={truckingSubTabReq?.tab ?? null}
              requestedSubTabNonce={truckingSubTabReq?.nonce ?? 0}
            />
          )}
          {activeTab === 'manufacturing' && (
            <ManufacturingCompanyView
              save={activeSave}
              onUpdateSave={handleUpdateActiveSave}
              onAdvanceTime={handleAdvanceTime}
            />
          )}
          {activeTab === 'trading' && (
            <TradingView
              save={activeSave}
              onUpdateSave={handleUpdateActiveSave}
              onAdvanceDay={() => handleAdvanceTime(1, 'Sesja giełdowa: +1 dzień')}
            />
          )}
          {activeTab === 'loans' && (
            <LoansView
              save={activeSave}
              onUpdateSave={handleUpdateActiveSave}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'casino' && (
            <CasinoView
              save={activeSave}
              onUpdateSave={handleUpdateActiveSave}
              onNavigate={setActiveTab}
              inCasinoBuilding={isInsideCasinoBuilding}
            />
          )}
          {activeTab === 'atm' && (
            <AtmView
              save={activeSave}
              onUpdateSave={handleUpdateActiveSave}
              onOpenBank={() => openPhoneTo('bank')}
            />
          )}
          {activeTab === 'slots' && (
            <SaveSlotsView
              store={store}
              theme={theme}
              onChangeTheme={setTheme}
              onSelectSlot={handleSelectSlot}
              onCreateSlot={handleCreateSlot}
              onImportSlot={handleImportSlot}
              onResetSlot={handleResetSlot}
              onManualSave={handleManualSave}
            />
          )}
        </main>
      </div>

      {/* Floating Smartphone OS (Bank, AI Calls & Chats, OLX, Dealership Browser, Phone Store, Settings, Utilities) */}
      <SmartphoneOverlay
        save={activeSave}
        theme={theme}
        onChangeTheme={setTheme}
        isOpen={phoneOpen}
        isMinimized={phoneMinimized}
        isConfiscatedInPrison={isPhoneConfiscated}
        requestedApp={requestedPhoneApp}
        onToggleOpen={handleTogglePhoneOpen}
        onToggleMinimized={setPhoneMinimized}
        onClearRequestedApp={() => setRequestedPhoneApp(null)}
        onUpdateSave={handleUpdateActiveSave}
        onAdvanceTime={handleAdvanceTime}
        onInspectOlxIn3D={(listing) => {
          setInspectedOlxListing(listing);
          setActiveTab('garage');
        }}
        onOpenShowroomConfigurator={(modelId) => {
          setShowroomFocusModelId(modelId);
          setActiveTab('garage');
        }}
        onOpenHealthPanel={() => setMyHealthModalOpen(true)}
      />

      {myHealthModalOpen && (
        <MyHealthPanelModal
          save={activeSave}
          onUpdateSave={handleUpdateActiveSave}
          onClose={() => setMyHealthModalOpen(false)}
          onOpenSubstancesPhone={() => {
            setRequestedPhoneApp('substances');
            setPhoneOpen(true);
            setPhoneMinimized(false);
          }}
        />
      )}

      {(activeSave.psychoactive?.activeOverdose || activeSave.psychoactive?.activeHospitalStay) && (
        <OverdoseEmergencyModal
          save={activeSave}
          onUpdateSave={handleUpdateActiveSave}
        />
      )}

      {/* Court Home Search Warrant Modal (Policja z nakazem sądu) */}
      {activeSave.legal?.activeHomeSearchWarrant && (
        <HomeSearchWarrantModal
          save={activeSave}
          warrant={activeSave.legal.activeHomeSearchWarrant}
          onUpdateSave={handleUpdateActiveSave}
          onOpenMSad={() => openPhoneTo('msad')}
        />
      )}

      {/* Adulthood (18th Birthday), Move-Out, Parents Auto-Eviction & Homeless Warning Modals */}
      <AdulthoodHousingModals
        save={activeSave}
        onUpdateSave={handleUpdateActiveSave}
        onOpenRealEstateOffers={() => setRealEstateOffersModalOpen(true)}
        manualMoveOutOpen={manualMoveOutModalOpen}
        onCloseManualMoveOut={() => setManualMoveOutModalOpen(false)}
      />

      {/* Quick Real Estate Offers Modal (Domy.pl) opened from Overview or Homeless Warning */}
      {realEstateOffersModalOpen && (
        <div className="fixed inset-0 z-[94] flex items-center justify-center bg-slate-950/75 p-3 sm:p-5 backdrop-blur-sm">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 sm:p-5 shadow-2xl">
            <RealEstatePanel
              save={activeSave}
              onUpdateSave={handleUpdateActiveSave}
              onNavigateToLive={() => {
                setRealEstateOffersModalOpen(false);
                setActiveTab('live');
              }}
              onClose={() => setRealEstateOffersModalOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Interactive Cross-Border Drug Smuggling Run Modal */}
      {activeSave.smuggling?.activeRun && (
        <SmugglingRouteModal
          save={activeSave}
          run={activeSave.smuggling.activeRun}
          onUpdateSave={handleUpdateActiveSave}
        />
      )}

      {/* Cinematic Polish Police Squad Car ("Radiowóz") Escort to Prison / Pretrial Detention */}
      {policeTransportEvent && (
        <PolicePrisonTransportOverlay
          event={policeTransportEvent}
          onComplete={() => setPoliceTransportEvent(null)}
        />
      )}

      {/* Interactive 2D Workplace Shift for Scheduled Jobs (Default 2D + Quick Shift inside) */}
      {pendingScheduledShiftJob && activeSave && (() => {
        const payroll = calculateJobPayroll(activeSave, pendingScheduledShiftJob);
        const workdays =
          pendingScheduledShiftJob.workDays.length >= 6
            ? 26
            : pendingScheduledShiftJob.workDays.length <= 2
              ? 8
              : 22;
        const baseDailyNet = Math.round((payroll.netPay / workdays) * 100) / 100;
        const restNow = Math.round(typeof activeSave.restLevel === 'number' ? activeSave.restLevel : 92);
        const isTired = restNow < 45 || activeSave.energy < 35;
        return (
          <Workplace2DShiftModal
            jobId={pendingScheduledShiftJob.id}
            save={activeSave}
            onUpdateSave={(nextSave) =>
              setStore((curr) => ({
                ...curr,
                slots: {
                  ...curr.slots,
                  [nextSave.slotId]: nextSave,
                },
              }))
            }
            customTitle={pendingScheduledShiftJob.title}
            customEmployer={pendingScheduledShiftJob.employer}
            basePayPln={baseDailyNet}
            payUnitLabel="za zmianę"
            scheduleLabel={`${formatJobScheduleHours(pendingScheduledShiftJob)} (${pendingScheduledShiftJob.shiftHours} godz.)`}
            warningNotice={
              isTired
                ? `Uwaga: Wchodzisz na zmianę zmęczony (Wypoczęcie ${restNow}%, Energia ${activeSave.energy}%) — zwiększy to poziom stresu i lęków.`
                : undefined
            }
            allowCancel={false}
            postCompleteHint="Zarobek za zmianę zostanie dopisany do naliczeń wypłaty na koniec miesiąca (lub wypłacony natychmiast, jeśli dziś ostatni dzień miesiąca)."
            onFinish={(result: Workplace2DResult) => {
              const { nextState } = executeScheduledWorkShift(activeSave, pendingScheduledShiftJob, {
                bonusPct: result.bonusPct,
                knowledgeBonus: result.knowledgeBonus,
                stressReliefPct: result.stressReliefPct,
                played2D: result.played2D,
              });
              const finalState: SaveGame =
                nextState.timeSpeed > 10 ? { ...nextState, timeSpeed: 1 } : nextState;
              prevWorkClockRef.current = {
                slotId: finalState.slotId,
                epoch: slotImportEpoch,
                date: finalState.currentDate,
                minutes: finalState.currentTimeMinutes,
              };
              setStore((curr) => ({
                ...curr,
                slots: {
                  ...curr.slots,
                  [finalState.slotId]: finalState,
                },
              }));
              setPendingScheduledShiftJob(null);
            }}
          />
        );
      })()}

      {/* Full-Screen Dimmed Blackout Overlay Fallback */}
      {activeWorkShiftEvent && (
        <WorkShiftBlackoutOverlay
          event={activeWorkShiftEvent}
          onComplete={() => setActiveWorkShiftEvent(null)}
        />
      )}

      {/* Blocking 7-Step Heavy Crime Arrest Procedure (Policja -> KMP -> Przesłuchanie -> Prokuratura -> Sąd Aresztowy) */}
      {activeSave?.legal?.activeHeavyArrestProcedure && (
        <HeavyArrestProcedureModal
          save={activeSave}
          procedure={activeSave.legal.activeHeavyArrestProcedure}
          onUpdateSave={(nextSave) =>
            setStore((curr) => ({
              ...curr,
              slots: {
                ...curr.slots,
                [nextSave.slotId]: nextSave,
              },
            }))
          }
        />
      )}

      {/* Global Hospitalization / Recovery Status Banner after serious road accident */}
      {activeSave.hospitalization?.active && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 w-[94vw] max-w-md rounded-xl border border-rose-500/60 bg-slate-950/94 px-3.5 py-2 text-slate-100 shadow-2xl backdrop-blur">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-extrabold text-rose-300">
              {activeSave.hospitalization.phase === 'hospital'
                ? '🏥 HOSPITALIZACJA'
                : '🩹 REKONWALESCENCJA'}
            </span>
            <span className="font-mono font-bold text-amber-300 tabular-nums">
              {activeSave.hospitalization.hospitalDaysRemaining +
                activeSave.hospitalization.recoveryDaysRemaining}{' '}
              dni
            </span>
          </div>
          <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
            {activeSave.hospitalization.injuryLabel}
            {activeSave.hospitalization.cannotDrive ? ' · Jazda wstrzymana' : ''}
            {activeSave.hospitalization.cannotWork ? ' · Praca wstrzymana' : ''}
            {activeSave.hospitalization.treatmentCostPln > 0
              ? ` · Leczenie: ${activeSave.hospitalization.treatmentCostPln.toLocaleString('pl-PL')} zł`
              : ''}
          </p>
        </div>
      )}

      {/* Global Floating Mood Change Notification Toast (positioned clear of top headers & phone widget outside Live tab) */}
      {visibleHappinessNotice && activeTab !== 'live' && (
        <button
          type="button"
          onClick={() => setVisibleHappinessNotice(null)}
          className={`fixed bottom-20 right-3 sm:bottom-4 sm:right-24 z-40 max-w-xs text-left rounded-2xl border px-3.5 py-2.5 shadow-xl backdrop-blur transition-all cursor-pointer ${
            visibleHappinessNotice.tone === 'synthetic'
              ? 'border-fuchsia-400/70 bg-fuchsia-950/92 text-fuchsia-100'
              : visibleHappinessNotice.tone === 'positive'
                ? 'border-emerald-400/70 bg-emerald-950/92 text-emerald-100'
                : 'border-rose-400/70 bg-rose-950/92 text-rose-100'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
            <span>
              {visibleHappinessNotice.stageEmoji}{' '}
              {visibleHappinessNotice.delta >= 0
                ? `+${visibleHappinessNotice.delta}%`
                : `${visibleHappinessNotice.delta}%`}{' '}
              Szczęścia
            </span>
            <span className="font-mono text-[11px] tabular-nums opacity-90">
              {visibleHappinessNotice.newValue}% · {visibleHappinessNotice.stageLabel}
            </span>
          </div>
          <p className="text-[11px] opacity-90 mt-0.5 leading-snug">
            {visibleHappinessNotice.reason}
          </p>
        </button>
      )}
      {/* Global Rental End / Deposit Settlement Incoming SMS & Call Toast */}
      {rentalReturnNotice && (
        <div className="fixed bottom-20 left-3 sm:bottom-4 sm:left-4 z-40 max-w-sm rounded-2xl border border-amber-400/70 bg-slate-950/95 text-slate-100 px-3.5 py-3 shadow-2xl backdrop-blur space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-amber-400">
                📞 SMS / Połączenie · {rentalReturnNotice.portalName}
              </p>
              <p className="text-xs font-bold mt-0.5">
                Zakończono wynajem: {rentalReturnNotice.brand} {rentalReturnNotice.model}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRentalReturnNotice(null)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[11px] text-slate-300 leading-snug">
            {rentalReturnNotice.depositOutcome === 'full'
              ? `Auto zwrócono automatycznie w idealnym stanie — pełny zwrot kaucji (${formatPLN(rentalReturnNotice.depositRefundedPln ?? 0)}).`
              : rentalReturnNotice.depositOutcome === 'invoice'
                ? `Auto zwrócone w tragicznym stanie! Kaucja przepadła + rachunek do zapłaty ${formatPLN(rentalReturnNotice.damageBillPln ?? 0)}.`
                : `Rozliczono kaucję: zwrócono ${formatPLN(rentalReturnNotice.depositRefundedPln ?? 0)} z ${formatPLN(rentalReturnNotice.blockedDepositPln)}. Możesz podjąć dyskusję.`}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setRentalReturnNotice(null);
                openPhoneTo('messages');
              }}
              className="flex-1 rounded-lg bg-sky-600 hover:bg-sky-500 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
            >
              Otwórz SMS / Dyskusja
            </button>
            <button
              type="button"
              onClick={() => {
                setRentalReturnNotice(null);
                openPhoneTo('phone');
              }}
              className="flex-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
            >
              Odbierz telefon
            </button>
          </div>
        </div>
      )}
      <ExportGameProjectModal
        isOpen={exportProjectModalOpen}
        onClose={() => setExportProjectModalOpen(false)}
        save={activeSave || undefined}
      />

      {/* Parent Motivational Car Promise Speech & Graduation Reward Modal */}
      {activeSave?.parentCarPromise?.offered && activeSave.parentCarPromise.noticePending && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-950 px-5 py-4">
              <div className="flex items-center gap-3">
                <img
                  src={ASSETS_IMAGES.parentsAvatar}
                  alt={activeSave.parentCarPromise.speaker}
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 rounded-xl object-cover border border-slate-700"
                />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                    {activeSave.parentCarPromise.status === 'fulfilled'
                      ? 'Nagroda za efektywne ukończenie szkoły'
                      : activeSave.parentCarPromise.status === 'missed'
                        ? 'Rozliczenie umowy po szkole'
                        : `Rozmowa motywacyjna · ${activeSave.parentCarPromise.speaker}`}
                  </p>
                  <h3 className="font-display text-base sm:text-lg font-bold text-white">
                    {activeSave.parentCarPromise.status === 'fulfilled'
                      ? `Obietnica spełniona! Auto czeka przed domem`
                      : activeSave.parentCarPromise.status === 'missed'
                        ? `${activeSave.parentCarPromise.speaker}: Tym razem zabrakło wyników`
                        : `${activeSave.parentCarPromise.speaker} ma dla Ciebie ważną propozycję`}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = dismissParentCarPromiseNotice(activeSave);
                  setStore((curr) => ({
                    ...curr,
                    slots: { ...curr.slots, [next.slotId]: next },
                  }));
                }}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 text-sm text-slate-200 leading-relaxed">
                {activeSave.parentCarPromise.status === 'fulfilled'
                  ? `Brawo! Ukończyłeś szkołę z bardzo dobrymi wynikami (${activeSave.grades.toFixed(2)} średniej, ${activeSave.knowledge}/100 wiedzy). Dotrzymaliśmy słowa — ${activeSave.parentCarPromise.deliveredCarLabel || activeSave.parentCarPromise.promisedTierLabel} jest już zarejestrowane na Ciebie i zaparkowane pod domem!`
                  : activeSave.parentCarPromise.status === 'missed'
                    ? `Skończyłeś szkołę, ale nie udało się spełnić wymagań naszej umowy (wymagane: śr. ≥ ${activeSave.parentCarPromise.requiredGrades.toFixed(2)}, wiedza ≥ ${activeSave.parentCarPromise.requiredKnowledge}/100). Niestety tym razem nie kupimy obiecanego auta.`
                    : `„${activeSave.parentCarPromise.speechText}”`}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                  <p className="text-slate-400">Wymagana średnia</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-amber-300 tabular-nums">
                    {activeSave.parentCarPromise.requiredGrades.toFixed(2)} / 6.00
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                  <p className="text-slate-400">Wymagana wiedza</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-sky-300 tabular-nums">
                    {activeSave.parentCarPromise.requiredKnowledge} / 100
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/25 px-3.5 py-2.5 text-xs text-emerald-200">
                <span className="font-semibold">Nagroda:</span>{' '}
                {activeSave.parentCarPromise.deliveredCarLabel || activeSave.parentCarPromise.promisedTierLabel}
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = dismissParentCarPromiseNotice(activeSave);
                  setStore((curr) => ({
                    ...curr,
                    slots: { ...curr.slots, [next.slotId]: next },
                  }));
                }}
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white transition-colors cursor-pointer"
              >
                {activeSave.parentCarPromise.status === 'fulfilled'
                  ? 'Super, dziękuję! Odbieram kluczyki'
                  : activeSave.parentCarPromise.status === 'missed'
                    ? 'Rozumiem'
                    : 'Rozumiem — dam z siebie wszystko!'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* School Selector / Campus Modal opened from top toolbar */}
      {schoolModalState.open && activeSave && (
        <SchoolInteriorModal
          save={activeSave}
          onUpdateSave={handleUpdateActiveSave}
          initialOpenPicker={schoolModalState.picker}
          onClose={() => setSchoolModalState({ open: false, picker: false })}
        />
      )}

      {/* Smart Time-Skip Alert Modal */}
      {timeSkipAlertReport && activeSave && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="timeskip-alert-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121b24] shadow-2xl overflow-hidden">
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0e151d]">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    id="timeskip-alert-title"
                    className="text-base font-bold text-slate-900 dark:text-slate-100"
                  >
                    {timeSkipAlertReport.stoppedEarly
                      ? 'Zatrzymano czas — ważne powiadomienie'
                      : 'Ważne powiadomienie dnia'}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    {formatDatePL(timeSkipAlertReport.fromDate)} →{' '}
                    {formatDatePL(timeSkipAlertReport.toDate)} · minęło{' '}
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {timeSkipAlertReport.daysAdvanced} z {timeSkipAlertReport.requestedDays} dni
                    </span>
                    {timeSkipAlertReport.netCashChange !== 0 && (
                      <>
                        {' '}
                        · zmiana salda:{' '}
                        <span
                          className={`font-semibold tabular-nums ${
                            timeSkipAlertReport.netCashChange > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {formatPLN(timeSkipAlertReport.netCashChange, true)}
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTimeSkipAlertReport(null)}
                aria-label="Zamknij powiadomienie"
                className="rounded-lg p-1.5 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[55vh] overflow-y-auto px-5 py-4 space-y-2.5">
              {timeSkipAlertReport.alerts.map((alert) => {
                const toneStyles =
                  alert.tone === 'danger'
                    ? 'border-rose-300/90 dark:border-rose-800/80 bg-rose-50/90 dark:bg-rose-950/35 text-rose-900 dark:text-rose-100'
                    : alert.tone === 'warning'
                      ? 'border-amber-300/90 dark:border-amber-800/80 bg-amber-50/90 dark:bg-amber-950/35 text-amber-950 dark:text-amber-100'
                      : alert.tone === 'positive'
                        ? 'border-emerald-300/90 dark:border-emerald-800/80 bg-emerald-50/90 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-100'
                        : 'border-sky-300/90 dark:border-sky-800/80 bg-sky-50/90 dark:bg-sky-950/35 text-sky-950 dark:text-sky-100';
                const IconComp =
                  alert.tone === 'danger' || alert.tone === 'warning'
                    ? AlertTriangle
                    : alert.tone === 'positive'
                      ? TrendingUp
                      : alert.category === 'Finanse'
                        ? TrendingDown
                        : Bell;
                const iconColor =
                  alert.tone === 'danger'
                    ? 'text-rose-600 dark:text-rose-400'
                    : alert.tone === 'warning'
                      ? 'text-amber-600 dark:text-amber-400'
                      : alert.tone === 'positive'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-sky-600 dark:text-sky-400';

                return (
                  <div
                    key={alert.id}
                    className={`rounded-xl border px-3.5 py-3 flex items-start gap-3 ${toneStyles}`}
                  >
                    <IconComp className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wide opacity-75">
                          {alert.category}
                        </span>
                        <span className="text-[11px] opacity-70 tabular-nums">
                          {formatDatePL(alert.date)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm font-bold leading-snug">{alert.title}</p>
                      <p className="mt-1 text-xs leading-relaxed opacity-90">{alert.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e151d]">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playClick();
                  setTimeSkipAlertReport(null);
                }}
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Zatrzymaj się tutaj
              </button>
              {timeSkipAlertReport.remainingDays > 0 && !activeSave.careerEnded && (
                <button
                  type="button"
                  onClick={() => {
                    const rem = timeSkipAlertReport.remainingDays;
                    const label = timeSkipAlertReport.reasonLabel;
                    gameAudio.playClick();
                    setTimeSkipAlertReport(null);
                    handleAdvanceTime(rem, label);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  Kontynuuj (+{timeSkipAlertReport.remainingDays} dni)
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
