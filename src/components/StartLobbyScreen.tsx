import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Building2,
  Car,
  ChevronLeft,
  ChevronRight,
  Factory,
  FolderArchive,
  FolderKanban,
  GraduationCap,
  Lock,
  Monitor,
  Music,
  Palette,
  Play,
  RotateCw,
  Settings,
  SlidersHorizontal,
  Smartphone,
  Volume2,
  VolumeX,
  Warehouse,
  X,
} from 'lucide-react';
import garageLandscapeBg from '../assets/images/garage_lobby_landscape_1798228837220.jpg';
import garagePortraitBg from '../assets/images/garage_lobby_portrait_1798228836417.jpg';
import type { CarViewAngle } from '../assets/cars/carAssetsRegistry';
import { gameAudio } from '../game/audio';
import { getExactAge } from '../game/catalog';
import { choosePrimaryOnlyEducation, enrollInSecondarySchool } from '../game/engine';
import { getSecondaryProgramsByTrack, SECONDARY_SCHOOL_TRACKS } from '../game/school';
import { THEME_OPTIONS, type ThemeId } from '../game/theme';
import type { SaveGame } from '../game/types';
import { AudioMixerPanel } from './AudioMixerPanel';
import { Car2DThumbnail } from './Car2DViewer';
import { SaveCharacterAvatar } from './PlayerCharacterSprite';

type LobbyOrientationPref = 'auto' | 'landscape' | 'portrait';

const ORIENTATION_STORAGE_KEY = 'life_sim_lobby_orientation';
const LOBBY_CAR_STORAGE_PREFIX = 'life_sim_lobby_car_slot_';

const CAR_ANGLE_OPTIONS: Array<{ id: CarViewAngle; label: string }> = [
  { id: 'front_34', label: '3/4' },
  { id: 'side', label: 'Bok' },
  { id: 'rear_34', label: 'Tył' },
];

function formatLobbyPLN(amount: number): string {
  const rounded = Math.round(amount);
  return `${rounded.toLocaleString('pl-PL')} PLN`;
}

function loadOrientationPref(): LobbyOrientationPref {
  try {
    const raw = window.localStorage.getItem(ORIENTATION_STORAGE_KEY);
    if (raw === 'landscape' || raw === 'portrait' || raw === 'auto') return raw;
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

function loadSavedCarId(slotId: number): string | null {
  try {
    return window.localStorage.getItem(`${LOBBY_CAR_STORAGE_PREFIX}${slotId}`);
  } catch {
    return null;
  }
}

export interface StartLobbyScreenProps {
  save: SaveGame;
  theme: ThemeId;
  isMuted: boolean;
  currentTrack: 'none' | 'calm' | 'aggressive';
  isPhoneConfiscated: boolean;
  onPlay: () => void;
  onOpenGarage: () => void;
  onOpenShowroom: () => void;
  onOpenHideout: () => void;
  onOpenMyCompany: () => void;
  onOpenManufacturing: () => void;
  onOpenSlots: () => void;
  onOpenBank: () => void;
  onOpenExport: () => void;
  onOpenGeneralSettings: () => void;
  onOpenCharacterPanel: () => void;
  onOpenSchoolModal: (picker: boolean) => void;
  onUpdateSave: (next: SaveGame) => void;
  onToggleMute: () => void;
  onCycleTrack: () => void;
  onChangeTheme: (theme: ThemeId) => void;
}

export const StartLobbyScreen: React.FC<StartLobbyScreenProps> = ({
  save,
  theme,
  isMuted,
  currentTrack,
  isPhoneConfiscated,
  onPlay,
  onOpenGarage,
  onOpenShowroom,
  onOpenHideout,
  onOpenMyCompany,
  onOpenManufacturing,
  onOpenSlots,
  onOpenBank,
  onOpenExport,
  onOpenGeneralSettings,
  onOpenCharacterPanel,
  onOpenSchoolModal,
  onUpdateSave,
  onToggleMute,
  onCycleTrack,
  onChangeTheme,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [orientationPref, setOrientationPref] = useState<LobbyOrientationPref>(() =>
    loadOrientationPref()
  );
  const [viewportLandscape, setViewportLandscape] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= window.innerHeight : true
  );
  const [bgFailed, setBgFailed] = useState(false);
  const [audioPopoverOpen, setAudioPopoverOpen] = useState(false);
  const [themePopoverOpen, setThemePopoverOpen] = useState(false);
  const [schoolPanelOpen, setSchoolPanelOpen] = useState(false);
  const [carAngle, setCarAngle] = useState<CarViewAngle>('front_34');
  const [parallax, setParallax] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const stageRef = useRef<HTMLDivElement | null>(null);

  const ownedCars = save.ownedCars || [];
  const [selectedCarId, setSelectedCarId] = useState<string | null>(() =>
    loadSavedCarId(save.slotId)
  );

  useEffect(() => {
    const onResize = () => {
      setViewportLandscape(window.innerWidth >= window.innerHeight);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORIENTATION_STORAGE_KEY, orientationPref);
    } catch {
      // ignore storage errors
    }
  }, [orientationPref]);

  useEffect(() => {
    setSelectedCarId(loadSavedCarId(save.slotId));
  }, [save.slotId]);

  const activeCarIndex = useMemo(() => {
    if (ownedCars.length === 0) return -1;
    const found = selectedCarId ? ownedCars.findIndex((c) => c.id === selectedCarId) : -1;
    return found >= 0 ? found : 0;
  }, [ownedCars, selectedCarId]);

  const activeCar = activeCarIndex >= 0 ? ownedCars[activeCarIndex] : null;

  const selectCarAtOffset = (delta: number) => {
    if (ownedCars.length <= 1) return;
    const nextIdx = (activeCarIndex + delta + ownedCars.length) % ownedCars.length;
    const nextCar = ownedCars[nextIdx];
    if (!nextCar) return;
    setSelectedCarId(nextCar.id);
    try {
      window.localStorage.setItem(`${LOBBY_CAR_STORAGE_PREFIX}${save.slotId}`, nextCar.id);
    } catch {
      // ignore storage errors
    }
    gameAudio.playClick();
  };

  const isLandscape =
    orientationPref === 'auto' ? viewportLandscape : orientationPref === 'landscape';
  const isForcedPortraitOnWide = orientationPref === 'portrait' && viewportLandscape;

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType === 'touch') return;
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setParallax({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    });
  };

  const handleStagePointerLeave = () => {
    setParallax({ x: 0, y: 0 });
  };

  const age = getExactAge(save.birthDate, save.currentDate);
  const hasTransportCompany = Boolean(save.trucking?.company?.founded);
  const hasManufacturingCompany = Boolean(save.manufacturing?.status === 'active');
  const ownsAnyCompany = hasTransportCompany || hasManufacturingCompany;
  const isPrimarySchool = save.inSchool && save.schoolTypeId === 'primary';
  const schoolShortLabel = save.schoolEnrollmentPending
    ? 'Wybierz'
    : isPrimarySchool
      ? `Kl. ${save.schoolYear}`
      : save.inSchool
        ? save.secondarySchoolTrack === 'liceum'
          ? 'Liceum'
          : save.secondarySchoolTrack === 'technikum'
            ? 'Technikum'
            : save.secondarySchoolTrack === 'zawodowka'
              ? 'Zawodówka'
              : 'Szkoła'
        : save.graduatedHighSchool
          ? 'Absolwent'
          : 'Podstawówka';

  const bgSrc = isLandscape ? garageLandscapeBg : garagePortraitBg;

  const lastSavedText = new Date(save.lastSavedAt).toLocaleTimeString('pl-PL', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const orientationSwitcher = (
    <div
      role="group"
      aria-label="Układ strony startowej"
      className="inline-flex items-center rounded-xl bg-black/55 backdrop-blur-md border border-white/12 p-0.5 shrink-0"
    >
      {(
        [
          { id: 'auto', label: 'Auto' },
          { id: 'landscape', label: 'Poziom' },
          { id: 'portrait', label: 'Pion' },
        ] as Array<{ id: LobbyOrientationPref; label: string }>
      ).map((opt) => {
        const active = orientationPref === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => {
              setOrientationPref(opt.id);
              gameAudio.playClick();
            }}
            data-ui-no-scale="true"
            aria-pressed={active}
            className={`px-2.5 py-1.5 rounded-[10px] text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              active
                ? 'bg-amber-400 text-stone-950 shadow-sm'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );

  const audioThemeControls = (
    <div className="relative flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => {
          onToggleMute();
          gameAudio.playClick();
        }}
        data-ui-no-scale="true"
        aria-label={isMuted ? 'Włącz dźwięk' : 'Wycisz dźwięk'}
        className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-black/50 hover:bg-black/70 backdrop-blur-md px-2.5 py-2 text-xs font-medium text-stone-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        {isMuted ? (
          <VolumeX className="w-3.5 h-3.5 text-rose-400" />
        ) : (
          <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
        )}
        <span className="hidden sm:inline">{isMuted ? 'Wycisz' : 'Dźwięk'}</span>
      </button>

      <button
        type="button"
        onClick={() => {
          setAudioPopoverOpen((v) => !v);
          setThemePopoverOpen(false);
          setSchoolPanelOpen(false);
          gameAudio.playClick();
        }}
        data-ui-no-scale="true"
        aria-expanded={audioPopoverOpen}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          audioPopoverOpen
            ? 'border-amber-400/60 bg-amber-400/20 text-amber-100'
            : 'border-white/12 bg-black/50 hover:bg-black/70 text-stone-200 hover:text-white'
        }`}
      >
        <SlidersHorizontal className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Głośność</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onCycleTrack();
          gameAudio.playClick();
        }}
        data-ui-no-scale="true"
        title="Przełącz muzykę w tle"
        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          currentTrack === 'calm'
            ? 'border-sky-400/50 bg-sky-500/20 text-sky-100'
            : currentTrack === 'aggressive'
              ? 'border-rose-400/50 bg-rose-500/20 text-rose-100'
              : 'border-white/12 bg-black/50 hover:bg-black/70 text-stone-300'
        }`}
      >
        <Music className="w-3.5 h-3.5" />
        <span>
          {currentTrack === 'none'
            ? 'Wył.'
            : currentTrack === 'calm'
              ? 'Spok.'
              : 'Agres.'}
        </span>
      </button>

      <button
        type="button"
        onClick={() => {
          setThemePopoverOpen((v) => !v);
          setAudioPopoverOpen(false);
          setSchoolPanelOpen(false);
          gameAudio.playClick();
        }}
        data-ui-no-scale="true"
        aria-expanded={themePopoverOpen}
        title="Motyw wyglądu"
        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          themePopoverOpen
            ? 'border-amber-400/60 bg-amber-400/20 text-amber-100'
            : 'border-white/12 bg-black/50 hover:bg-black/70 text-stone-200 hover:text-white'
        }`}
      >
        <Palette className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Motyw</span>
      </button>

      <button
        type="button"
        onClick={() => {
          gameAudio.playClick();
          onOpenExport();
        }}
        data-ui-no-scale="true"
        title="Eksportuj projekt (ZIP)"
        className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-black/50 hover:bg-black/70 backdrop-blur-md px-2.5 py-2 text-xs font-medium text-stone-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <FolderArchive className="w-3.5 h-3.5 text-emerald-400" />
        <span className="hidden sm:inline">ZIP</span>
      </button>

      {audioPopoverOpen && (
        <div className="fixed sm:absolute left-3 right-3 sm:left-0 sm:right-auto bottom-20 sm:bottom-full sm:mb-2 z-50 sm:w-72 rounded-2xl border border-white/15 bg-stone-950/95 backdrop-blur-xl p-3 shadow-2xl">
          <AudioMixerPanel
            variant="hud"
            compact
            title="Głośność gry"
            onClose={() => setAudioPopoverOpen(false)}
          />
        </div>
      )}

      {themePopoverOpen && (
        <div className="fixed sm:absolute left-3 right-3 sm:left-0 sm:right-auto bottom-20 sm:bottom-full sm:mb-2 z-50 sm:w-64 rounded-2xl border border-white/15 bg-stone-950/95 backdrop-blur-xl p-3 shadow-2xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-stone-200">Motyw wyglądu</span>
            <button
              type="button"
              onClick={() => setThemePopoverOpen(false)}
              data-ui-no-scale="true"
              className="rounded-lg p-1 text-stone-400 hover:text-white cursor-pointer"
              aria-label="Zamknij motywy"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {THEME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onChangeTheme(opt.id);
                  gameAudio.playClick();
                }}
                data-ui-no-scale="true"
                className={`rounded-lg py-1.5 px-2 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  theme === opt.id
                    ? 'bg-amber-400 text-stone-950'
                    : 'bg-white/5 text-stone-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderSchoolPopover = () => {
    if (!schoolPanelOpen) return null;
    return (
      <div className="fixed inset-0 z-[140] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
        <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-stone-950/95 p-4 shadow-2xl space-y-3 text-stone-100">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-stone-400">Edukacja i wybór szkoły</p>
              <h3 className="font-display text-base font-bold text-white mt-0.5 truncate">
                {save.schoolEnrollmentPending
                  ? 'Po 8. klasie — wybierz drogę'
                  : isPrimarySchool
                    ? `Szkoła Podstawowa (kl. ${save.schoolYear}/8)`
                    : save.inSchool
                      ? `${save.secondarySchoolProgramName || schoolShortLabel} (kl. ${save.schoolYear})`
                      : save.graduatedHighSchool
                        ? 'Ukończona szkoła średnia'
                        : 'Tylko szkoła podstawowa'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSchoolPanelOpen(false)}
              data-ui-no-scale="true"
              className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 hover:text-white cursor-pointer shrink-0"
              aria-label="Zamknij panel szkoły"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!isPrimarySchool && (
            <div className="space-y-1.5">
              {SECONDARY_SCHOOL_TRACKS.map((track) => {
                const firstProg = getSecondaryProgramsByTrack(track.id)[0];
                const isCurrentTrack =
                  save.inSchool && save.secondarySchoolTrack === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => {
                      if (!firstProg) return;
                      const res = enrollInSecondarySchool(save, firstProg.id);
                      if (!res.error) onUpdateSave(res.nextState);
                      setSchoolPanelOpen(false);
                      gameAudio.playClick();
                    }}
                    className={`w-full rounded-xl border px-3 py-2.5 text-left text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      isCurrentTrack
                        ? 'border-amber-400 bg-amber-400/15 text-amber-100 font-semibold'
                        : 'border-white/10 bg-white/5 text-stone-200 hover:bg-white/10'
                    }`}
                  >
                    <span className="truncate">{track.shortLabel}</span>
                    <span className="font-mono tabular-nums text-[11px] text-stone-400 shrink-0">
                      {track.durationYears} l.
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  const res = choosePrimaryOnlyEducation(save);
                  if (!res.error) onUpdateSave(res.nextState);
                  setSchoolPanelOpen(false);
                  gameAudio.playClick();
                }}
                className={`w-full rounded-xl border px-3 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                  !save.inSchool && !save.schoolEnrollmentPending && !save.graduatedHighSchool
                    ? 'border-amber-400 bg-amber-400/15 text-amber-100 font-semibold'
                    : 'border-rose-500/35 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20'
                }`}
              >
                Tylko podstawówka
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                setSchoolPanelOpen(false);
                onOpenSchoolModal(true);
                gameAudio.playClick();
              }}
              className="min-h-[42px] rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 px-3 py-2 text-xs font-bold cursor-pointer transition-colors"
            >
              Kierunki
            </button>
            <button
              type="button"
              onClick={() => {
                setSchoolPanelOpen(false);
                onOpenSchoolModal(false);
                gameAudio.playClick();
              }}
              className="min-h-[42px] rounded-xl border border-white/15 bg-white/10 hover:bg-white/15 text-white px-3 py-2 text-xs font-semibold cursor-pointer transition-colors"
            >
              Wejdź
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Action button builder (clean single-line, warm industrial glass aesthetic)
  const renderLobbyTile = ({
    keyId,
    label,
    meta,
    icon: Icon,
    onClick,
    disabled,
    accent = false,
  }: {
    keyId: string;
    label: string;
    meta?: string;
    icon: React.ComponentType<{ className?: string }>;
    onClick: () => void;
    disabled?: boolean;
    accent?: boolean;
  }) => (
    <button
      key={keyId}
      type="button"
      disabled={disabled}
      onClick={() => {
        if (disabled) return;
        gameAudio.playClick();
        onClick();
      }}
      data-ui-no-scale="true"
      className={`group w-full min-h-[48px] flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left backdrop-blur-md transition-all duration-150 ${
        disabled
          ? 'border-white/8 bg-black/35 text-stone-500 cursor-not-allowed opacity-70'
          : accent
            ? 'border-amber-400/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-50 shadow-[0_8px_24px_rgba(0,0,0,0.35)] cursor-pointer active:scale-[0.98]'
            : 'border-white/14 bg-black/48 hover:bg-black/68 hover:border-amber-300/35 text-stone-100 shadow-[0_8px_24px_rgba(0,0,0,0.35)] cursor-pointer active:scale-[0.98]'
      }`}
    >
      <span
        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
          disabled
            ? 'bg-white/5 text-stone-500'
            : accent
              ? 'bg-amber-400/25 text-amber-300'
              : 'bg-white/8 text-stone-200 group-hover:text-amber-300'
        }`}
      >
        <Icon className="w-4.5 h-4.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold leading-tight truncate">{label}</span>
        {meta && (
          <span className="block text-[11px] text-stone-400 leading-tight mt-0.5 truncate tabular-nums">
            {meta}
          </span>
        )}
      </span>
      {disabled && <Lock className="w-3.5 h-3.5 shrink-0 text-stone-500" />}
    </button>
  );

  // Left & Right / Grid actions containing every item moved from the removed sidebar
  const leftTiles = [
    {
      keyId: 'garage',
      label: 'Mój Garaż',
      meta: ownedCars.length > 0 ? `${ownedCars.length} poj.` : 'Pusty garaż',
      icon: Car,
      onClick: onOpenGarage,
    },
    {
      keyId: 'interior',
      label: 'Add Interior',
      meta: 'Salon i kokpit',
      icon: SlidersHorizontal,
      onClick: onOpenShowroom,
      accent: true,
    },
    {
      keyId: 'hideout',
      label: 'Dziupla',
      meta: 'Poza miastem',
      icon: Warehouse,
      onClick: onOpenHideout,
    },
    {
      keyId: 'bank',
      label: isPhoneConfiscated ? 'Telefon w depozycie' : 'Bank',
      meta: isPhoneConfiscated ? 'Zablokowany' : 'W Smartfonie',
      icon: Smartphone,
      onClick: onOpenBank,
      disabled: isPhoneConfiscated,
    },
  ];

  const rightTiles = [
    {
      keyId: 'school',
      label: 'Szkoła',
      meta: schoolShortLabel,
      icon: GraduationCap,
      onClick: () => setSchoolPanelOpen(true),
    },
    ...(ownsAnyCompany
      ? [
          {
            keyId: 'my_company',
            label: 'Moja firma',
            meta: hasTransportCompany ? 'Transport' : 'Produkcja',
            icon: Building2,
            onClick: onOpenMyCompany,
          },
        ]
      : []),
    {
      keyId: 'manufacturing',
      label: 'Produkcja',
      meta: 'Własna firma',
      icon: Factory,
      onClick: onOpenManufacturing,
    },
    {
      keyId: 'slots',
      label: 'Zapisy',
      meta: `Slot ${save.slotId} z 3`,
      icon: FolderKanban,
      onClick: onOpenSlots,
    },
  ];

  // Fake-3D parallax transforms (compositor-only!)
  const bgTransform = prefersReducedMotion
    ? 'scale(1.02)'
    : `translate3d(${(-parallax.x * 10).toFixed(1)}px, ${(-parallax.y * 5).toFixed(1)}px, 0) scale(1.05)`;
  const carTransform = prefersReducedMotion
    ? 'translate3d(0,0,0)'
    : `perspective(1200px) rotateY(${(-parallax.x * 2.2).toFixed(2)}deg) rotateX(${(parallax.y * 1.1).toFixed(2)}deg) translate3d(${(parallax.x * 7).toFixed(1)}px, ${(parallax.y * 3).toFixed(1)}px, 0)`;
  const charTransform = prefersReducedMotion
    ? 'translate3d(0,0,0)'
    : `translate3d(${(parallax.x * 14).toFixed(1)}px, ${(parallax.y * 4).toFixed(1)}px, 0)`;

  const renderGarageShowcase = (portraitMode: boolean) => (
    <div
      ref={stageRef}
      onPointerMove={handleStagePointerMove}
      onPointerLeave={handleStagePointerLeave}
      className={`relative w-full h-full flex items-end justify-center select-none ${
        portraitMode ? 'min-h-[340px] pb-3' : 'pb-6 lg:pb-10'
      }`}
    >
      {/* Warm overhead spotlight cone cast onto the vehicle bay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[75%]"
        style={{
          background:
            'radial-gradient(ellipse 46% 60% at 50% 24%, rgba(251, 191, 36, 0.16) 0%, rgba(245, 158, 11, 0.06) 44%, transparent 74%)',
        }}
      />

      {/* Concrete Floor Warm Specular Pool */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-[100%] ${
          portraitMode ? 'bottom-5 w-[90%] h-24' : 'bottom-4 lg:bottom-8 w-[72%] max-w-[780px] h-28'
        }`}
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(245, 158, 11, 0.22) 0%, rgba(15, 23, 42, 0.15) 55%, transparent 75%)',
          filter: 'blur(8px)',
        }}
      />

      {/* Main Car + Character Staging Container */}
      <div
        className={`relative z-10 w-full flex items-end justify-center ${
          portraitMode
            ? 'max-w-[400px] h-[330px] px-2'
            : 'max-w-[920px] h-[64vh] min-h-[290px] max-h-[540px] px-4'
        }`}
      >
        {/* Active Vehicle Layer */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          style={{ transform: carTransform }}
          className={`relative will-change-transform transition-transform duration-150 ease-out ${
            portraitMode
              ? 'w-[82%] mr-auto mb-10 -ml-1'
              : 'w-[66%] max-w-[600px] -mr-10 lg:-mr-14 mb-4'
          }`}
        >
          {/* Grounded vehicle contact shadow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[6%] -bottom-2 h-9 rounded-[100%] bg-black/75 blur-md"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[10%] bottom-0 h-5 rounded-[100%] bg-black/85 blur-[3px]"
          />

          {activeCar ? (
            <div className="relative">
              <div
                className={`relative drop-shadow-[0_18px_32px_rgba(0,0,0,0.68)] ${
                  portraitMode ? 'h-[195px]' : 'h-[260px] sm:h-[320px] lg:h-[370px]'
                }`}
              >
                <Car2DThumbnail
                  config={activeCar.config}
                  view={carAngle}
                  className="w-full h-full object-contain"
                />
              </div>

              {/* Subtle fake floor reflection */}
              <div
                aria-hidden="true"
                className="pointer-events-none relative -mt-6 h-12 overflow-hidden opacity-[0.18]"
                style={{
                  maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.75), transparent)',
                  WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.75), transparent)',
                  transform: 'scaleY(-0.55) skewX(-6deg)',
                }}
              >
                <Car2DThumbnail
                  config={activeCar.config}
                  view={carAngle}
                  className="w-full h-36 object-contain blur-[1px]"
                />
              </div>

              {/* Vehicle label & angle/carousel controls */}
              <div className="mt-1 flex flex-wrap items-center justify-center gap-2 text-xs text-stone-200">
                {ownedCars.length > 1 && (
                  <button
                    type="button"
                    onClick={() => selectCarAtOffset(-1)}
                    data-ui-no-scale="true"
                    aria-label="Poprzedni pojazd"
                    className="w-7 h-7 rounded-full border border-white/15 bg-black/60 hover:bg-black/85 flex items-center justify-center text-stone-200 hover:text-white cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}
                <span className="font-semibold text-white/95 truncate max-w-[190px] drop-shadow">
                  {activeCar.config.brand} {activeCar.config.modelName}
                </span>
                <span className="text-stone-400 hidden sm:inline">·</span>
                <span className="font-mono tabular-nums text-[11px] text-amber-200/90 hidden sm:inline">
                  {activeCar.plateNumber}
                </span>
                {ownedCars.length > 1 && (
                  <button
                    type="button"
                    onClick={() => selectCarAtOffset(1)}
                    data-ui-no-scale="true"
                    aria-label="Następny pojazd"
                    className="w-7 h-7 rounded-full border border-white/15 bg-black/60 hover:bg-black/85 flex items-center justify-center text-stone-200 hover:text-white cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
                <div className="inline-flex items-center rounded-lg border border-white/12 bg-black/55 p-0.5 ml-1">
                  {CAR_ANGLE_OPTIONS.map((ang) => (
                    <button
                      key={ang.id}
                      type="button"
                      onClick={() => {
                        setCarAngle(ang.id);
                        gameAudio.playClick();
                      }}
                      data-ui-no-scale="true"
                      className={`px-2 py-0.5 rounded-[6px] text-[10px] font-semibold transition-colors cursor-pointer ${
                        carAngle === ang.id
                          ? 'bg-white/20 text-white'
                          : 'text-stone-400 hover:text-white'
                      }`}
                    >
                      {ang.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-amber-300/30 bg-black/45 backdrop-blur-sm px-6 py-8">
              <Car className="w-10 h-10 text-amber-300/80 mb-2" />
              <p className="text-sm font-semibold text-white">Puste stanowisko garażowe</p>
              <p className="text-xs text-stone-400 mt-1 max-w-[220px]">
                Nie masz jeszcze własnego pojazdu. Odwiedź salon, gdy będziesz gotowy.
              </p>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playClick();
                  onOpenShowroom();
                }}
                data-ui-no-scale="true"
                className="mt-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 px-4 py-2 text-xs font-bold cursor-pointer transition-colors"
              >
                Przejdź do salonu
              </button>
            </div>
          )}
        </motion.div>

        {/* Full-Body Player Character Layer */}
        <motion.button
          type="button"
          onClick={() => {
            gameAudio.playClick();
            onOpenCharacterPanel();
          }}
          data-ui-no-scale="true"
          title={`Postać ${save.playerName} — kliknij, aby otworzyć profil`}
          aria-label={`Postać ${save.playerName} — otwórz profil`}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          style={{ transform: charTransform }}
          className={`relative z-20 shrink-0 flex flex-col items-center bg-transparent border-0 p-0 cursor-pointer will-change-transform transition-transform duration-150 ease-out hover:brightness-105 ${
            portraitMode
              ? 'w-[128px] h-[250px] -ml-14 mb-1'
              : 'w-[165px] h-[300px] sm:w-[195px] sm:h-[365px] lg:w-[225px] lg:h-[425px] mb-1'
          }`}
        >
          {/* Grounded feet contact shadow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 w-[62%] h-5 rounded-[100%] bg-black/80 blur-[5px]"
          />
          <motion.div
            animate={prefersReducedMotion ? undefined : { y: [0, -3, 0] }}
            transition={
              prefersReducedMotion
                ? undefined
                : { duration: 4.2, repeat: Infinity, ease: 'easeInOut' }
            }
            className="relative w-full h-full drop-shadow-[0_14px_26px_rgba(0,0,0,0.68)]"
          >
            <SaveCharacterAvatar
              save={save}
              variant="full"
              transparent
              className="w-full h-full"
            />
          </motion.div>
        </motion.button>
      </div>
    </div>
  );

  // Full background layer (shared between landscape & portrait)
  const renderGarageBackdrop = () => (
    <div className="pointer-events-none fixed inset-0 overflow-hidden bg-[#0c0d10]">
      {!bgFailed ? (
        <img
          src={bgSrc}
          alt="Industrialny garaż"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          style={{ transform: bgTransform }}
          className="w-full h-full object-cover object-center transition-transform duration-200 ease-out will-change-transform"
        />
      ) : (
        <div
          className="w-full h-full"
          style={{
            background:
              'radial-gradient(ellipse 70% 50% at 50% 18%, rgba(217, 119, 6, 0.24) 0%, rgba(24, 24, 27, 0.94) 55%, #090a0d 100%)',
          }}
        />
      )}
      {/* Measured scrims ensuring crisp text contrast in all corners without dulling the center vehicle */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(8,9,12,0.72) 0%, rgba(8,9,12,0.14) 24%, rgba(8,9,12,0.10) 68%, rgba(8,9,12,0.82) 100%)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 72% at 50% 54%, transparent 38%, rgba(6,7,10,0.68) 100%)',
        }}
      />
    </div>
  );

  // Top Header Bar (profile · orientation switcher · balance & settings)
  const topBar = (
    <header className="relative z-30 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 pt-3 pb-2">
      {/* Player identity card */}
      <button
        type="button"
        onClick={() => {
          gameAudio.playClick();
          onOpenCharacterPanel();
        }}
        data-ui-no-scale="true"
        className="flex items-center gap-2.5 rounded-2xl border border-white/14 bg-black/52 hover:bg-black/70 backdrop-blur-md pl-1.5 pr-3.5 py-1.5 text-left transition-colors cursor-pointer min-w-0 max-w-[230px] sm:max-w-[280px]"
      >
        <SaveCharacterAvatar
          save={save}
          variant="portrait"
          className="w-10 h-10 rounded-xl border border-white/15 shrink-0"
        />
        <div className="min-w-0">
          <div className="font-display text-sm font-bold text-white leading-tight truncate">
            {save.playerName}
          </div>
          <div className="text-[11px] text-stone-300 leading-tight truncate mt-0.5 tabular-nums">
            Slot {save.slotId} · {age.years} lat, {age.months} m.
          </div>
        </div>
      </button>

      {/* Center brand + orientation switcher */}
      <div className="flex items-center gap-2.5 shrink-0">
        {isLandscape && (
          <span className="hidden xl:inline font-display text-sm font-bold tracking-[0.14em] text-amber-300/90 whitespace-nowrap">
            MY LIFE LAB
          </span>
        )}
        {orientationSwitcher}
      </div>

      {/* Right balance + general settings */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            if (!isPhoneConfiscated) {
              gameAudio.playClick();
              onOpenBank();
            }
          }}
          data-ui-no-scale="true"
          title="Gotówka i bank"
          className="flex flex-col items-end rounded-2xl border border-white/14 bg-black/52 hover:bg-black/70 backdrop-blur-md px-3.5 py-1.5 text-right transition-colors cursor-pointer"
        >
          <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-amber-300 leading-tight whitespace-nowrap">
            {formatLobbyPLN(save.cashBalance ?? 0)}
          </span>
          <span className="text-[10px] text-stone-400 leading-tight mt-0.5 whitespace-nowrap">
            Portfel · Gotówka
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            gameAudio.playClick();
            onOpenGeneralSettings();
          }}
          data-ui-no-scale="true"
          aria-label="Ogólne ustawienia"
          title="Ogólne ustawienia"
          className="w-11 h-11 rounded-2xl border border-white/14 bg-black/52 hover:bg-black/70 hover:border-amber-300/40 backdrop-blur-md flex items-center justify-center text-stone-200 hover:text-white transition-colors cursor-pointer shrink-0"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>
    </header>
  );

  // Primary Play button
  const playButton = (fullWidth: boolean) => (
    <motion.button
      type="button"
      onClick={() => {
        gameAudio.playClick();
        onPlay();
      }}
      data-ui-no-scale="true"
      whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
      className={`group relative overflow-hidden inline-flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-emerald-500 via-emerald-400 to-lime-400 hover:brightness-105 text-stone-950 font-display font-extrabold tracking-wider uppercase shadow-[0_12px_34px_rgba(16,185,129,0.42)] transition-all cursor-pointer ${
        fullWidth ? 'w-full h-14 text-lg' : 'w-full h-16 px-8 text-xl'
      }`}
    >
      <Play className="w-6 h-6 fill-stone-950 shrink-0 transition-transform group-hover:translate-x-0.5" />
      <span className="whitespace-nowrap">GRAJ</span>
    </motion.button>
  );

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden text-stone-100 bg-[#0c0d10]">
      {renderGarageBackdrop()}

      {isLandscape ? (
        /* ========================== LANDSCAPE LOBBY ========================== */
        <div className="relative z-10 flex flex-col min-h-[100dvh] h-[100dvh] w-full">
          {topBar}

          <div className="flex-1 min-h-0 grid grid-cols-[190px_1fr_190px] xl:grid-cols-[224px_1fr_224px] gap-3 px-3 sm:px-5 py-2 items-center">
            {/* Left Action Column */}
            <aside className="relative z-20 flex flex-col gap-2.5 self-center">
              {leftTiles.map((tile) => renderLobbyTile(tile))}
            </aside>

            {/* Center Pseudo-3D Vehicle & Character Garage Stage */}
            <main className="relative h-full min-h-0 flex items-end justify-center">
              {renderGarageShowcase(false)}
            </main>

            {/* Right Action Column */}
            <aside className="relative z-20 flex flex-col gap-2.5 self-center">
              {rightTiles.map((tile) => renderLobbyTile(tile))}
            </aside>
          </div>

          {/* Bottom Utility & Primary Play Row */}
          <footer className="relative z-30 flex flex-wrap items-end justify-between gap-3 px-3 sm:px-5 pb-4 pt-1">
            <div className="flex flex-col gap-1.5">
              {audioThemeControls}
              <div className="flex items-center gap-2 text-[11px] text-stone-400 pl-1">
                <span>Autozapis aktywny</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-stone-300">
                  {lastSavedText}
                </span>
              </div>
            </div>

            <div className="w-60 sm:w-64 shrink-0">
              {playButton(false)}
            </div>
          </footer>
        </div>
      ) : (
        /* ========================== PORTRAIT LOBBY ========================== */
        <div
          className={`relative z-10 flex flex-col min-h-[100dvh] ${
            isForcedPortraitOnWide
              ? 'max-w-[440px] mx-auto shadow-[0_0_80px_rgba(0,0,0,0.85)] border-x border-white/10 bg-black/20'
              : 'w-full'
          }`}
        >
          {/* Compact Portrait Top Bar */}
          <header className="relative z-30 px-3 pt-3 pb-2 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playClick();
                  onOpenCharacterPanel();
                }}
                data-ui-no-scale="true"
                className="flex items-center gap-2 rounded-2xl border border-white/14 bg-black/55 backdrop-blur-md pl-1 pr-3 py-1 text-left min-w-0 flex-1 cursor-pointer"
              >
                <SaveCharacterAvatar
                  save={save}
                  variant="portrait"
                  className="w-9 h-9 rounded-xl border border-white/15 shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-white leading-tight truncate">
                    {save.playerName}
                  </div>
                  <div className="font-mono tabular-nums text-[11px] text-amber-300 leading-tight truncate">
                    {formatLobbyPLN(save.cashBalance ?? 0)}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playClick();
                  onOpenGeneralSettings();
                }}
                data-ui-no-scale="true"
                aria-label="Ogólne ustawienia"
                className="w-11 h-11 rounded-2xl border border-white/14 bg-black/55 backdrop-blur-md flex items-center justify-center text-stone-200 hover:text-white cursor-pointer shrink-0"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-stone-300">
                <Monitor className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  Slot {save.slotId} · {age.years} l.
                </span>
              </span>
              {orientationSwitcher}
            </div>
          </header>

          {/* Scrollable Middle: Stage + Action Grid */}
          <div className="flex-1 overflow-y-auto px-3 pb-28 space-y-3">
            <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-black/15">
              {renderGarageShowcase(true)}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[...leftTiles, ...rightTiles].map((tile) => renderLobbyTile(tile))}
            </div>

            <div className="pt-1 flex flex-col gap-2">
              {audioThemeControls}
              <div className="flex items-center justify-between text-[11px] text-stone-400 px-1">
                <span className="inline-flex items-center gap-1.5">
                  <RotateCw className="w-3 h-3" />
                  <span>Autozapis aktywny</span>
                </span>
                <span className="font-mono tabular-nums text-stone-300">{lastSavedText}</span>
              </div>
            </div>
          </div>

          {/* Sticky Bottom Thumb-Zone GRAJ CTA */}
          <div className="fixed bottom-0 left-0 right-0 z-30 pointer-events-none">
            <div
              className={`pointer-events-auto p-3 pt-4 bg-gradient-to-t from-[#090a0d] via-[#090a0d]/92 to-transparent ${
                isForcedPortraitOnWide ? 'max-w-[440px] mx-auto' : 'w-full'
              }`}
            >
              {playButton(true)}
            </div>
          </div>
        </div>
      )}

      {renderSchoolPopover()}
    </div>
  );
};
