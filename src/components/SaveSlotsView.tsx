import React, { useEffect, useRef, useState } from 'react';
import { Briefcase, Building2, Car, Check, Dices, Download, GraduationCap, Heart, Loader2, MapPin, Palette, Play, Plus, RefreshCw, RotateCcw, Save, Settings, Sparkles, Upload, Users } from 'lucide-react';
import {
  computeStartingPreview,
  DRIVING_LICENSE_CATEGORIES,
  DRIVING_LICENSE_CATEGORY_ORDER,
  DrivingLicenseCategoryCode,
  formatDatePL,
  formatPLN,
  generateRandomPolishName,
  getDefaultParentsVehicleForWealth,
  getEducationOption,
  getExactAge,
  getFamilyRelationOption,
  getFriendsRelationOption,
  getParentsWealthOption,
  JOBS_CATALOG,
  randomizeStartProfileSetup,
} from '../game/catalog';
import {
  appearanceFromPreset,
  CHARACTER_PRESETS,
  EYE_COLOR_OPTIONS,
  HAIR_COLOR_OPTIONS,
  HAIR_STYLE_OPTIONS,
  SKIN_TONE_OPTIONS,
} from '../game/characterAppearance';
import {
  FAMILY_RESIDENCE_ZONE_META,
  FAMILY_WEALTH_TIER_META,
  generateRandomFamilyProfile,
  PARENT_EMPLOYMENT_STATUS_LABELS,
} from '../game/familySystem';
import { getNetWorth, getTotalBankDebt, getTotalFamilyDebt } from '../game/engine';
import { getHappinessStageInfo, STARTING_MOOD_OPTIONS } from '../game/happiness';
import { MODULAR_BOTTOMS, MODULAR_SHOES, MODULAR_TOPS } from '../game/mallAndWardrobe';
import { exportSlotToJson, parseImportedSlotJson } from '../game/storage';
import { getDeathReasonLabelPL, loadDeathArchive } from '../game/deathArchive';
import {
  getSecondaryProgramsByTrack,
  getSecondarySchoolProgramById,
  SECONDARY_SCHOOL_TRACKS,
} from '../game/school';
import { THEME_OPTIONS, ThemeId } from '../game/theme';
import {
  CharacterStartPreferences,
  FamilyProfileState,
  FamilyRelationId,
  FriendsRelationId,
  ParentsVehicleSpec,
  ParentsWealthId,
  PlayerAppearance,
  SaveGame,
  SaveSlotsStore,
  SecondarySchoolTrackId,
  SlotId,
  StartingHappinessMood,
  StartSchoolMode,
} from '../game/types';
import { PlayerCharacterSprite, SaveCharacterAvatar } from './PlayerCharacterSprite';

interface SaveSlotsViewProps {
  store: SaveSlotsStore;
  isFullScreen?: boolean;
  theme?: ThemeId;
  onChangeTheme?: (theme: ThemeId) => void;
  onSelectSlot: (slotId: SlotId) => void;
  onCreateSlot: (
    slotId: SlotId,
    name: string,
    startingAge: number,
    startPreferences: CharacterStartPreferences,
    startMonth: number | undefined,
    birthMonth: number,
    birthDay: number,
    startingMood: StartingHappinessMood
  ) => void;
  onImportSlot: (slotId: SlotId, save: SaveGame) => void;
  onResetSlot: (slotId: SlotId) => void;
  onManualSave?: () => void;
  onOpenSettings?: () => void;
}

const MONTHS_PL = [
  'Styczeń',
  'Luty',
  'Marzec',
  'Kwiecień',
  'Maj',
  'Czerwiec',
  'Lipiec',
  'Sierpień',
  'Wrzesień',
  'Październik',
  'Listopad',
  'Grudzień',
];

const DEFAULT_STARTING_AGE = 10;

export const SaveSlotsView: React.FC<SaveSlotsViewProps> = ({
  store,
  isFullScreen = false,
  theme = 'light',
  onChangeTheme,
  onSelectSlot,
  onCreateSlot,
  onImportSlot,
  onResetSlot,
  onManualSave,
  onOpenSettings,
}) => {
  const [creatingSlot, setCreatingSlot] = useState<SlotId | null>(null);
  const [startSection, setStartSection] = useState<'all' | 'continue' | 'new'>('all');
  const [isLaunching, setIsLaunching] = useState(false);
  const launchTimerRef = useRef<number | null>(null);
  const [startingAge, setStartingAge] = useState<number>(DEFAULT_STARTING_AGE);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [familyRelation, setFamilyRelation] = useState<FamilyRelationId>('normalne');
  const [parentsWealth, setParentsWealth] = useState<ParentsWealthId>('sredni');
  const [familyProfile, setFamilyProfile] = useState<FamilyProfileState>(() =>
    generateRandomFamilyProfile({ playerAge: DEFAULT_STARTING_AGE }).familyProfile
  );
  const [parentsVehicles, setParentsVehicles] = useState<ParentsVehicleSpec[]>([]);
  const [parentsVehicle, setParentsVehicle] = useState<ParentsVehicleSpec>(() =>
    getDefaultParentsVehicleForWealth('sredni')
  );
  const [friendsRelation, setFriendsRelation] = useState<FriendsRelationId>('wspierajacy');
  const [birthMonth, setBirthMonth] = useState(9);
  const [birthDay, setBirthDay] = useState(1);
  const [startingMood, setStartingMood] = useState<Exclude<StartingHappinessMood, 'random'>>('moderate');
  const [appearance, setAppearance] = useState<PlayerAppearance>(() => appearanceFromPreset('kuba_street'));
  const [autoDrivingLicenseEnabled, setAutoDrivingLicenseEnabled] = useState(false);
  const [autoDrivingLicenseCategory, setAutoDrivingLicenseCategory] =
    useState<DrivingLicenseCategoryCode>('B');
  const [startSchoolMode, setStartSchoolMode] = useState<StartSchoolMode>('later');
  const [selectedSchoolTrack, setSelectedSchoolTrack] = useState<SecondarySchoolTrackId>('technikum');
  const [selectedSchoolProgramId, setSelectedSchoolProgramId] = useState<string>(() => {
    const first = getSecondaryProgramsByTrack('technikum')[0];
    return first?.id ?? '';
  });
  const [confirmResetSlot, setConfirmResetSlot] = useState<SlotId | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importTargetSlot, setImportTargetSlot] = useState<SlotId | null>(null);

  const pickPresetMatchingName = (name: string): PlayerAppearance => {
    const first = name.trim().split(/\s+/)[0]?.toLowerCase() ?? '';
    const looksFemale =
      first.endsWith('a') && first !== 'kuba' && first !== 'barnaba' && first !== 'bonawentura';
    const pool = CHARACTER_PRESETS.filter((p) =>
      looksFemale ? p.gender === 'female' : p.gender === 'male'
    );
    const chosen = pool[Math.floor(Math.random() * pool.length)] ?? CHARACTER_PRESETS[0];
    return appearanceFromPreset(chosen.id);
  };

  useEffect(() => {
    return () => {
      if (launchTimerRef.current !== null) {
        window.clearTimeout(launchTimerRef.current);
      }
    };
  }, []);

  const rollStartFate = (alsoRollName = false, preferredGender?: 'male' | 'female') => {
    const rolled = randomizeStartProfileSetup();
    const targetGender = preferredGender ?? appearance.gender;
    const generated = alsoRollName ? generateRandomPolishName(targetGender) : null;
    const targetName = generated
      ? `${generated.firstName} ${generated.lastName}`
      : `${firstName.trim()} ${lastName.trim()}`.trim();

    const famGen = generateRandomFamilyProfile({
      playerAge: startingAge,
      playerName: targetName || undefined,
    });

    setFamilyRelation(rolled.familyRelation);
    setFamilyProfile(famGen.familyProfile);
    setParentsVehicles(famGen.parentsVehicles);
    setParentsWealth(famGen.familyProfile.legacyWealthId);
    setParentsVehicle(famGen.primaryParentsVehicle);
    setFriendsRelation(rolled.friendsRelation);
    setStartingMood(rolled.startingMood);
    if (generated) {
      setFirstName(generated.firstName);
      setLastName(generated.lastName);
      const genderPool = CHARACTER_PRESETS.filter((p) => p.gender === targetGender);
      const chosenPreset =
        genderPool[Math.floor(Math.random() * genderPool.length)] ?? CHARACTER_PRESETS[0];
      setAppearance(appearanceFromPreset(chosenPreset.id));
    }
    setNotice(null);
  };

  const handleSelectGender = (gender: 'male' | 'female') => {
    setAppearance((prev) => {
      if (prev.gender === gender) return prev;
      const pool = CHARACTER_PRESETS.filter((p) => p.gender === gender);
      const fallback = pool[0];
      if (fallback) {
        return {
          ...prev,
          gender,
          presetId: fallback.id,
          hairStyle: fallback.hairStyle,
        };
      }
      return { ...prev, gender };
    });
    const generated = generateRandomPolishName(gender);
    setFirstName(generated.firstName);
    setLastName(generated.lastName);
  };

  const handleStartCreate = (slotId: SlotId) => {
    setCreatingSlot(slotId);
    setStartingAge(DEFAULT_STARTING_AGE);
    setBirthMonth(9);
    setBirthDay(1);
    setAutoDrivingLicenseEnabled(false);
    setAutoDrivingLicenseCategory('B');
    setStartSchoolMode('later');
    setSelectedSchoolTrack('technikum');
    setSelectedSchoolProgramId(getSecondaryProgramsByTrack('technikum')[0]?.id ?? '');
    rollStartFate(true, appearance.gender);
  };

  const handleRandomizeName = () => {
    const generated = generateRandomPolishName(appearance.gender);
    setFirstName(generated.firstName);
    setLastName(generated.lastName);
    const famGen = generateRandomFamilyProfile({
      playerAge: startingAge,
      playerName: `${generated.firstName} ${generated.lastName}`,
    });
    setFamilyProfile(famGen.familyProfile);
    setParentsVehicles(famGen.parentsVehicles);
    setParentsWealth(famGen.familyProfile.legacyWealthId);
    setParentsVehicle(famGen.primaryParentsVehicle);
    setNotice(null);
  };

  const selectedSchoolProgram = getSecondarySchoolProgramById(selectedSchoolProgramId);
  const mappedStartEducation =
    startSchoolMode === 'enroll' || startSchoolMode === 'graduated'
      ? selectedSchoolProgram?.track === 'zawodowka'
        ? 'zawodowa'
        : selectedSchoolProgram?.track === 'technikum'
          ? 'technikum'
          : selectedSchoolProgram?.track === 'liceum'
            ? 'liceum'
            : 'podstawowe'
      : 'podstawowe';

  const currentPreferences: CharacterStartPreferences = {
    education: mappedStartEducation,
    familyRelation,
    parentsWealth,
    friendsRelation,
    appearance,
    parentsVehicle,
    familyProfile,
    parentsVehicles,
    autoDrivingLicenseEnabled,
    autoDrivingLicenseCategory,
    startSchoolMode,
    startSchoolProgramId:
      startSchoolMode === 'enroll' || startSchoolMode === 'graduated'
        ? selectedSchoolProgramId || null
        : null,
  };

  const livePreview = computeStartingPreview(startingAge, currentPreferences);
  const famOpt = getFamilyRelationOption(familyRelation);
  const wealthOpt = getParentsWealthOption(parentsWealth);
  const friendsOpt = getFriendsRelationOption(friendsRelation);
  const moodOpt =
    STARTING_MOOD_OPTIONS.find((m) => m.id === startingMood) ?? STARTING_MOOD_OPTIONS[3];
  const zoneMeta = FAMILY_RESIDENCE_ZONE_META[familyProfile.residenceZone];
  const tierMeta = FAMILY_WEALTH_TIER_META[familyProfile.wealthTier];

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!creatingSlot || isLaunching) return;
    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    if (!trimmedFirst) {
      setNotice({ type: 'err', text: 'Wpisz imię postaci lub kliknij „Wylosuj imię i nazwisko”.' });
      return;
    }
    if (!trimmedLast) {
      setNotice({ type: 'err', text: 'Wpisz nazwisko postaci lub kliknij „Wylosuj imię i nazwisko”.' });
      return;
    }
    const fullName = `${trimmedFirst} ${trimmedLast}`;
    const femaleLast =
      trimmedLast.endsWith('ski') || trimmedLast.endsWith('cki') || trimmedLast.endsWith('dzki')
        ? `${trimmedLast.slice(0, -1)}a`
        : trimmedLast;
    const maleLast =
      trimmedLast.endsWith('ska') || trimmedLast.endsWith('cka') || trimmedLast.endsWith('dzka')
        ? `${trimmedLast.slice(0, -1)}i`
        : trimmedLast;
    const alignedFamily: FamilyProfileState = {
      ...familyProfile,
      surname: trimmedLast,
      mama: {
        ...familyProfile.mama,
        lastName: femaleLast,
      },
      tata: {
        ...familyProfile.tata,
        lastName: maleLast,
      },
      siblings: (familyProfile.siblings ?? []).map((sib) => ({
        ...sib,
        lastName: sib.gender === 'siostra' ? femaleLast : maleLast,
      })),
    };
    const slotToLaunch = creatingSlot;
    const prefsToLaunch: CharacterStartPreferences = {
      ...currentPreferences,
      familyProfile: alignedFamily,
    };
    const birthM = birthMonth;
    const birthD = birthDay;
    const ageToLaunch = startingAge;
    const moodToLaunch = startingMood;

    setNotice(null);
    setIsLaunching(true);
    if (launchTimerRef.current !== null) {
      window.clearTimeout(launchTimerRef.current);
    }
    launchTimerRef.current = window.setTimeout(() => {
      launchTimerRef.current = null;
      setIsLaunching(false);
      onCreateSlot(
        slotToLaunch,
        fullName,
        ageToLaunch,
        prefsToLaunch,
        9,
        birthM,
        birthD,
        moodToLaunch
      );
      setCreatingSlot(null);
    }, 1800);
  };

  const handleExport = (save: SaveGame) => {
    const json = exportSlotToJson(save);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kapital-zycia-slot-${save.slotId}-${save.playerName.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice({ type: 'ok', text: `Wyeksportowano zapis ze Slotu ${save.slotId} jako plik JSON.` });
  };

  const triggerImport = (slotId: SlotId) => {
    setImportTargetSlot(slotId);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !importTargetSlot) return;
    const text = await file.text();
    const res = parseImportedSlotJson(text, importTargetSlot);
    if (res.error || !res.save) {
      setNotice({ type: 'err', text: res.error || 'Błąd importu.' });
      return;
    }
    onImportSlot(importTargetSlot, res.save);
    setNotice({ type: 'ok', text: `Zaimportowano postać "${res.save.playerName}" do Slotu ${importTargetSlot}.` });
  };

  const slotIds: SlotId[] = [1, 2, 3];
  const savedSlotsCount = slotIds.filter((id) => Boolean(store.slots[id])).length;
  const firstEmptySlot = slotIds.find((id) => !store.slots[id]) ?? 1;

  return (
    <div
      className={
        isFullScreen
          ? 'min-h-screen bg-[#070b0a] text-slate-100 px-4 py-7 sm:px-8 lg:px-12'
          : 'space-y-8'
      }
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className={isFullScreen ? 'mx-auto max-w-6xl space-y-8' : 'space-y-8'}>
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-slate-800/90 pb-5">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-medium text-emerald-400">
              {isFullScreen
                ? 'MY LIFE LAB · Symulator Życia'
                : 'Zarządzanie zapisami · Pamięć przeglądarki'}
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-white">
              {isFullScreen
                ? creatingSlot
                  ? `Nowa kariera · Slot ${creatingSlot}`
                  : 'Kontynuuj życie lub rozpocznij nową karierę'
                : 'Zapisy gry i 3 niezależne sloty'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Ustawienia ogólne"
                title="Ustawienia ogólne"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-emerald-500/40 bg-slate-900/90 hover:bg-slate-800 hover:border-emerald-400 px-4 py-2 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-4 h-4 text-emerald-400" />
                <span>Ustawienia</span>
              </button>
            )}

            {onChangeTheme && !onOpenSettings && (
              <div className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 p-1">
                <Palette className="w-3.5 h-3.5 text-slate-400 ml-1.5" />
                {THEME_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeTheme(opt.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      theme === opt.id
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {!isFullScreen && onManualSave && (
              <button
                type="button"
                onClick={() => {
                  onManualSave();
                  setNotice({ type: 'ok', text: 'Zapisano aktualny stan gry ręcznie.' });
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Zapisz teraz
              </button>
            )}
          </div>
        </div>

        {/* Full-screen primary two-choice hub */}
        {isFullScreen && !creatingSlot && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => {
                setStartSection('continue');
                const firstAlive = slotIds.find((id) => {
                  const s = store.slots[id];
                  return s && !s.careerEnded;
                });
                if (firstAlive && savedSlotsCount === 1) {
                  onSelectSlot(firstAlive);
                }
              }}
              className={`group text-left rounded-2xl border p-6 transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                startSection === 'continue'
                  ? 'border-emerald-400 bg-emerald-950/30'
                  : 'border-slate-800 bg-slate-900/80 hover:border-emerald-500/60 hover:bg-slate-900'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-emerald-400 font-semibold text-sm">
                    <Play className="w-4 h-4" />
                    Kontynuuj zapisane życie
                  </span>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {savedSlotsCount} / 3
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Wróć do istniejącej postaci — podgląd wieku, ukończonej szkoły, majątku, aktualnej pracy i stanu emocji poniżej.
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-300 group-hover:translate-x-0.5 transition-transform">
                {savedSlotsCount > 0 ? 'Wybierz zapisaną postać poniżej →' : 'Brak zapisanych postaci'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStartSection('new');
                handleStartCreate(firstEmptySlot);
              }}
              className="group text-left rounded-2xl border border-emerald-500/50 bg-gradient-to-br from-emerald-950/70 via-slate-900/90 to-slate-900 p-6 hover:border-emerald-400 transition-all cursor-pointer flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-2 text-white font-semibold text-sm">
                  <Plus className="w-4 h-4 text-emerald-400" />
                  Rozpocznij nową karierę
                </span>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Wybierz płeć, imię i nazwisko, wygląd postaci, szkołę, prawo jazdy, relacje rodzinne oraz startowe samopoczucie.
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-300 group-hover:translate-x-0.5 transition-transform">
                Otwórz kreator postaci (Slot {firstEmptySlot}) →
              </span>
            </button>
          </div>
        )}

        {notice && (
          <div
            className={`rounded-lg border px-4 py-3 text-sm ${
              notice.type === 'ok'
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* 3 Save Slot Columns */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {slotIds.map((slotId) => {
            const save = store.slots[slotId];
            const isActive = store.activeSlotId === slotId;

            if (!save) {
              return (
                <div
                  key={slotId}
                  className="flex flex-col justify-between rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-medium text-slate-700 dark:text-slate-300">Slot {slotId}</span>
                      <span>Pusty zapis</span>
                    </div>
                    <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                      Nowa postać · Własne preferencje
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      Wpisz lub wylosuj dane, wybierz wiek startowy (17–45 lat), szkołę, relacje z rodziną, status majątkowy rodziców i stosunek znajomych.
                    </p>
                  </div>

                  <div className="mt-8 flex flex-col gap-2.5 pt-6 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => handleStartCreate(slotId)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2.5 text-sm font-medium text-white dark:text-slate-900 hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Utwórz postać w Slocie {slotId}
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerImport(slotId)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      Importuj z pliku JSON
                    </button>
                  </div>
                </div>
              );
            }

            const age = getExactAge(save.birthDate, save.currentDate);
            const totalDebt = getTotalBankDebt(save) + getTotalFamilyDebt(save);
            const netWorth = getNetWorth(save);
            const job = JOBS_CATALOG.find((j) => j.id === save.currentJobId);
            const eduLabel = save.secondarySchoolProgramName
              ? save.secondarySchoolProgramName
              : getEducationOption(save.startPreferences?.education).shortLabel;
            const schoolStatusLabel = save.inSchool
              ? `W trakcie: ${eduLabel} (kl. ${save.schoolYear})`
              : save.graduatedHighSchool
                ? `Ukończona: ${eduLabel}`
                : save.schoolEnrollmentPending
                  ? 'Po 8. klasie (wybór szkoły)'
                  : 'Bez ukończonej szkoły średniej';
            const jobStatusLabel = job
              ? job.title
              : save.inSchool
                ? 'Uczeń (brak pracy)'
                : 'Bezrobotny';
            const moodInfo = getHappinessStageInfo(save.happiness ?? 50);

            return (
              <div
                key={slotId}
                className={`flex flex-col justify-between rounded-2xl border bg-slate-900/90 p-5 sm:p-6 transition-colors ${
                  isActive
                    ? 'border-emerald-500/80'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-mono font-medium text-emerald-400">
                      Slot {slotId} {isActive ? '· Aktywny' : ''}
                    </span>
                    <span className="font-mono tabular-nums">
                      {new Date(save.lastSavedAt).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <SaveCharacterAvatar
                      save={save}
                      variant="portrait"
                      className="h-14 w-14 rounded-xl border border-slate-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <h2 className="font-display text-xl font-semibold text-white truncate">
                        {save.playerName}
                      </h2>
                      <p className="text-xs text-slate-400 truncate font-mono tabular-nums">
                        {age.years} lat, {age.months} mies. · {formatDatePL(save.currentDate)}
                      </p>
                      <p className="text-[11px] font-medium text-emerald-300 mt-0.5 truncate">
                        {moodInfo.emoji} {moodInfo.label} ({Math.round(save.happiness ?? 50)}%)
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-800 border-t border-b border-slate-800 text-xs sm:text-[13px]">
                    <div className="flex items-center justify-between py-2 gap-3">
                      <span className="text-slate-400 inline-flex items-center gap-1.5 shrink-0">
                        <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
                        Szkoła
                      </span>
                      <span className="text-right font-medium text-slate-200 truncate">
                        {schoolStatusLabel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2 gap-3">
                      <span className="text-slate-400 inline-flex items-center gap-1.5 shrink-0">
                        <Briefcase className="w-3.5 h-3.5 text-sky-400" />
                        Praca
                      </span>
                      <span className="text-right font-medium text-slate-200 truncate">
                        {jobStatusLabel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <span className="text-slate-400">Majątek netto</span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          netWorth >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {formatPLN(netWorth)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <span className="text-slate-400">Bank / Gotówka</span>
                      <span className="font-mono text-xs tabular-nums text-slate-300">
                        {formatPLN(typeof save.bankBalance === 'number' ? save.bankBalance : save.balance)} / {formatPLN(save.cashBalance ?? 0)}
                      </span>
                    </div>
                    {totalDebt > 0 && (
                      <div className="flex items-center justify-between py-2">
                        <span className="text-slate-400">Zadłużenie</span>
                        <span className="font-mono tabular-nums text-rose-400 font-medium">
                          {formatPLN(totalDebt)}
                        </span>
                      </div>
                    )}
                    {save.careerEnded && (
                      <div className="flex items-center justify-between py-2 gap-3">
                        <span className="text-slate-400 shrink-0">Status</span>
                        <span className="text-right font-bold text-rose-400 truncate">
                          ZGON — {save.careerEnded.causeLabel || getDeathReasonLabelPL(save.careerEnded.reason)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-6 space-y-2.5">
                  {save.careerEnded ? (
                    <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-center text-xs font-bold text-rose-700 dark:text-rose-300">
                      ZGON ({save.careerEnded.date}) — śmierć jest trwała. Kontynuacja i przywracanie zablokowane. Usuń slot, aby rozpocząć nową postać.
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectSlot(slotId)}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                          : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90'
                      }`}
                    >
                      <Play className="w-4 h-4" />
                      {isActive ? 'Kontynuuj tę grę' : `Wczytaj Slot ${slotId}`}
                    </button>
                  )}

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleExport(save)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Eksport
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerImport(slotId)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Import
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetSlot(confirmResetSlot === slotId ? null : slotId)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900 px-2.5 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset
                    </button>
                  </div>

                  {confirmResetSlot === slotId && (
                    <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 p-3 text-xs text-red-900 dark:text-red-200 space-y-2">
                      <p className="font-medium">Usunąć bezpowrotnie postać „{save.playerName}” ze Slotu {slotId}?</p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onResetSlot(slotId);
                            setConfirmResetSlot(null);
                            setNotice({ type: 'ok', text: `Slot ${slotId} został wyczyszczony.` });
                          }}
                          className="rounded-md bg-red-700 px-3 py-1.5 font-medium text-white hover:bg-red-800 cursor-pointer"
                        >
                          Tak, wyczyść slot
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmResetSlot(null)}
                          className="rounded-md border border-red-200 dark:border-red-800 bg-white dark:bg-slate-900 px-3 py-1.5 font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          Anuluj
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Permanent Death Archive */}
        {(() => {
          const archive = loadDeathArchive();
          if (archive.length === 0) return null;
          return (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Archiwum zmarłych postaci ({archive.length})
              </h3>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {archive.slice(0, 9).map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span className="truncate">{rec.playerName}</span>
                      <span className="font-mono text-[10px] text-rose-600 dark:text-rose-400">ZGON</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">{rec.causeLabel}</p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {rec.deathDate} • {rec.ageYears} lat • {rec.netWorthAtDeath.toLocaleString('pl-PL')} zł
                    </p>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Custom Character Preferences Creator */}
        {creatingSlot && (
          <form
            onSubmit={handleSubmitCreate}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 md:p-8 space-y-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-5">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Kreator nowej postaci · Slot {creatingSlot}</p>
                <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
                  Start 14-latka po 8. klasie
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => rollStartFate(false)}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Przeroluj los startowy
                </button>
                <button
                  type="button"
                  onClick={() => setCreatingSlot(null)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  Zamknij
                </button>
              </div>
            </div>

            {/* 01. Wybór i personalizacja postaci */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    01. Wybierz wygląd swojej postaci
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Wybierz gotową postać lub dopasuj sylwetkę, fryzurę, karnację i kolor oczu. Kupione później ubrania, buty, zegarki oraz Twój nastrój i energia będą na niej widoczne.
                  </p>
                </div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {appearance.gender === 'female' ? 'Sylwetka żeńska' : 'Sylwetka męska'}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Live Character Preview Stage */}
                <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#223747] p-4 flex flex-col items-center justify-between gap-3">
                  <div className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-200">
                    <span>Podgląd na żywo</span>
                    <span className="font-mono text-sky-300 tabular-nums">
                      ⚡ 92% · {moodOpt.emoji} {moodOpt.initialValue ?? 50}%
                    </span>
                  </div>
                  <div className="w-40 sm:w-44 aspect-[9/16]">
                    <PlayerCharacterSprite
                      appearance={appearance}
                      top={MODULAR_TOPS[0]}
                      bottom={MODULAR_BOTTOMS[0]}
                      shoes={MODULAR_SHOES[0]}
                      energy={92}
                      happiness={moodOpt.initialValue ?? 50}
                      variant="full"
                      className="w-full h-full"
                    />
                  </div>
                  <p className="text-[11px] text-slate-300 text-center">
                    Strój startowy: {MODULAR_TOPS[0].shortName} · {MODULAR_BOTTOMS[0].shortName}
                  </p>
                </div>

                {/* Preset Grid & Fine-Tuning */}
                <div className="lg:col-span-8 space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {CHARACTER_PRESETS.map((preset) => {
                      const selected = appearance.presetId === preset.id;
                      const presetAppearance = appearanceFromPreset(preset.id);
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setAppearance(presetAppearance)}
                          className={`group text-left rounded-xl border p-2.5 transition-all cursor-pointer flex flex-col gap-2 ${
                            selected
                              ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/40 ring-1 ring-sky-500'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-slate-400 dark:hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#223747] border border-white/15 shrink-0">
                              <PlayerCharacterSprite
                                appearance={presetAppearance}
                                top={MODULAR_TOPS[0]}
                                bottom={MODULAR_BOTTOMS[0]}
                                shoes={MODULAR_SHOES[0]}
                                energy={92}
                                happiness={75}
                                variant="portrait"
                                className="w-full h-full"
                              />
                            </div>
                            {selected && (
                              <span className="w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center shrink-0">
                                <Check className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {preset.name}
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug mt-0.5">
                              {preset.tagline}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Fine-tune Appearance Controls */}
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                        <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                        Własne detale wyglądu
                      </span>
                      <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
                        {(
                          [
                            { id: 'male', label: 'Mężczyzna' },
                            { id: 'female', label: 'Kobieta' },
                          ] as const
                        ).map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => handleSelectGender(g.id)}
                            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                              appearance.gender === g.id
                                ? 'bg-emerald-600 text-white'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {g.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="space-y-1">
                        <label htmlFor="hairStyleSelect" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          Fryzura
                        </label>
                        <select
                          id="hairStyleSelect"
                          value={appearance.hairStyle}
                          onChange={(e) =>
                            setAppearance((prev) => ({
                              ...prev,
                              hairStyle: e.target.value as PlayerAppearance['hairStyle'],
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
                        >
                          {HAIR_STYLE_OPTIONS.map((hs) => (
                            <option key={hs.id} value={hs.id}>
                              {hs.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          Karnacja skóry
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {SKIN_TONE_OPTIONS.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              title={s.label}
                              aria-label={`Karnacja: ${s.label}`}
                              onClick={() => setAppearance((prev) => ({ ...prev, skinHex: s.hex }))}
                              className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                                appearance.skinHex === s.hex
                                  ? 'border-sky-500 scale-110 ring-2 ring-sky-400/50'
                                  : 'border-slate-300 dark:border-slate-700 hover:scale-105'
                              }`}
                              style={{ backgroundColor: s.hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          Kolor włosów
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {HAIR_COLOR_OPTIONS.map((hc) => (
                            <button
                              key={hc.id}
                              type="button"
                              title={hc.label}
                              aria-label={`Kolor włosów: ${hc.label}`}
                              onClick={() => setAppearance((prev) => ({ ...prev, hairHex: hc.hex }))}
                              className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                                appearance.hairHex === hc.hex
                                  ? 'border-sky-500 scale-110 ring-2 ring-sky-400/50'
                                  : 'border-slate-300 dark:border-slate-700 hover:scale-105'
                              }`}
                              style={{ backgroundColor: hc.hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          Kolor oczu
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {EYE_COLOR_OPTIONS.map((ec) => (
                            <button
                              key={ec.id}
                              type="button"
                              title={ec.label}
                              aria-label={`Kolor oczu: ${ec.label}`}
                              onClick={() => setAppearance((prev) => ({ ...prev, eyeHex: ec.hex }))}
                              className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                                appearance.eyeHex === ec.hex
                                  ? 'border-sky-500 scale-110 ring-2 ring-sky-400/50'
                                  : 'border-slate-300 dark:border-slate-700 hover:scale-105'
                              }`}
                              style={{ backgroundColor: ec.hex }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 02. Start od 10 lat (lub 14 lat) i etap edukacji */}
            <section className="space-y-4 pt-6 border-t border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    02. Wiek startowy i etap edukacji
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {startingAge < 14
                      ? 'Nowy profil startuje w wieku 10 lat w 4. klasie Szkoły Podstawowej. Poznaj znajomych w szkole, dorastaj, proś rodziców o zakupy i podwiezienie autem!'
                      : 'Start w wieku 14 lat z ukończoną 8. klasą szkoły podstawowej — od razu wybierasz szkołę średnią.'}
                  </p>
                </div>
                <span className="font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {startingAge < 14 ? `${startingAge} lat · 4. klasa SP` : '14 lat · po 8. klasie'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 items-end">
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Wiek na start
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { age: 10, label: '10 lat (SP kl. 4)' },
                      { age: 14, label: '14 lat (po 8. kl.)' },
                    ].map((opt) => (
                      <button
                        key={opt.age}
                        type="button"
                        onClick={() => setStartingAge(opt.age)}
                        className={`min-h-[38px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-all ${
                          startingAge === opt.age
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 ring-1 ring-emerald-500'
                            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="birthMonthSelect">
                    Miesiąc urodzin
                  </label>
                  <select
                    id="birthMonthSelect"
                    value={birthMonth}
                    onChange={(e) => setBirthMonth(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
                  >
                    {MONTHS_PL.map((m, idx) => (
                      <option key={m} value={idx + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="birthDayInput">
                    Dzień urodzin (1–28)
                  </label>
                  <input
                    id="birthDayInput"
                    type="number"
                    min={1}
                    max={28}
                    value={birthDay}
                    onChange={(e) => setBirthDay(Math.max(1, Math.min(28, Number(e.target.value) || 1)))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>
              </div>

              {startingAge < 14 ? (
                <div className="rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/30 p-4 space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <GraduationCap className="w-4 h-4 text-sky-500" />
                    4. klasa Szkoły Podstawowej (Start 10 lat)
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Zaczynasz naukę w Szkole Podstawowej (klasy 4–8). W środku szkoły możesz poznawać nowych kolegów i koleżanki oraz wejść w szkolny związek, a po ukończeniu 8. klasy wybierzesz Liceum, Technikum lub Zawodówkę.
                  </p>
                </div>
              ) : (
              /* Szkoła średnia: wybór szkoły lub pominięcie */
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-4">
                <div className="space-y-0.5">
                  <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <GraduationCap className="w-4 h-4 text-amber-500" />
                    Szkoła średnia: pomiń lub wybierz, do jakiej chodziłeś
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Możesz od razu pominąć chodzenie do szkoły (jako absolwent wybranej szkoły albo tylko po podstawówce), zapisać się od razu na 1. rok albo wybrać ją później na mapie.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {(
                    [
                      {
                        id: 'later' as StartSchoolMode,
                        title: 'Wybiorę na mapie',
                        desc: 'Klasyczny start po 8. klasie',
                      },
                      {
                        id: 'graduated' as StartSchoolMode,
                        title: 'Pomiń — ukończona',
                        desc: 'Dyplom od razu, bez lekcji',
                      },
                      {
                        id: 'skip' as StartSchoolMode,
                        title: 'Pomiń — bez szkoły',
                        desc: 'Tylko podstawówka (wolny start)',
                      },
                      {
                        id: 'enroll' as StartSchoolMode,
                        title: 'Zapisz się od razu',
                        desc: 'Start w 1. klasie wybranej szkoły',
                      },
                    ]
                  ).map((opt) => {
                    const active = startSchoolMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setStartSchoolMode(opt.id)}
                        className={`text-left rounded-lg border px-3 py-2.5 transition-all cursor-pointer ${
                          active
                            ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/40 ring-1 ring-amber-500'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-400 dark:hover:border-slate-600'
                        }`}
                      >
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{opt.title}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>

                {(startSchoolMode === 'graduated' || startSchoolMode === 'enroll') && (
                  <div className="space-y-3 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {startSchoolMode === 'graduated'
                          ? 'Do jakiej szkoły i na jaki kierunek gracz chodził?'
                          : 'Do jakiej szkoły i na jaki kierunek zapisujesz postać?'}
                      </p>
                      <div className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
                        {SECONDARY_SCHOOL_TRACKS.map((track) => {
                          const active = selectedSchoolTrack === track.id;
                          return (
                            <button
                              key={track.id}
                              type="button"
                              onClick={() => {
                                setSelectedSchoolTrack(track.id);
                                const first = getSecondaryProgramsByTrack(track.id)[0];
                                if (first) setSelectedSchoolProgramId(first.id);
                              }}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              {track.shortLabel} ({track.durationYears} l.)
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {getSecondaryProgramsByTrack(selectedSchoolTrack).map((prog) => {
                        const isSelected = selectedSchoolProgramId === prog.id;
                        return (
                          <button
                            key={prog.id}
                            type="button"
                            onClick={() => setSelectedSchoolProgramId(prog.id)}
                            className={`text-left rounded-lg border p-3 transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                              isSelected
                                ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 ring-1 ring-emerald-500'
                                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-400 dark:hover:border-slate-600'
                            }`}
                          >
                            <div className="space-y-0.5">
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug">
                                  {prog.shortName}
                                </span>
                                {isSelected && (
                                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                )}
                              </div>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug">
                                {prog.subtitle}
                              </p>
                            </div>
                            <p className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
                              +{prog.knowledgeBonus} wiedza · +{prog.salaryBonusPct}% wypłata
                              {prog.bikBonus > 0 ? ` · +${prog.bikBonus} BIK` : ''}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    {selectedSchoolProgram && (
                      <div className="rounded-xl border border-emerald-500/40 bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 p-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                            <GraduationCap className="w-4 h-4 shrink-0" />
                            Sceneria szkoły: {selectedSchoolProgram.trackLabel} · {selectedSchoolProgram.name}
                          </p>
                          <p className="text-xs text-slate-300">
                            {startSchoolMode === 'graduated'
                              ? 'Ukończona od razu — dyplom trafi do Dokumentów bez konieczności chodzenia na lekcje.'
                              : 'Rozpoczynasz naukę w 1. klasie wybranego kierunku.'}
                          </p>
                        </div>
                        <div className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-right shrink-0">
                          <span className="block text-[10px] text-slate-400">Wiek gracza w scenerii</span>
                          <span className="font-mono text-sm font-bold text-white tabular-nums">
                            {startingAge} lat
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {startSchoolMode === 'skip' && (
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                    Pominięto szkołę średnią — zaczynasz tylko po 8. klasie SP bez obowiązku lekcji. W dowolnej chwili możesz zapisać się później w Sekretariacie szkoły.
                  </p>
                )}
              </div>
              )}

              {/* Opcjonalne automatyczne prawo jazdy */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoDrivingLicenseEnabled}
                    onChange={(e) => setAutoDrivingLicenseEnabled(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                  <div className="space-y-0.5">
                    <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Opcjonalnie: Automatyczne prawo jazdy po osiągnięciu wieku
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">
                      Gdy Twoja postać ukończy wymagany wiek dla wybranej kategorii, egzamin w MORD zaliczy się automatycznie i dokument pojawi się od razu w mObywatelu.
                    </span>
                  </div>
                </label>

                {autoDrivingLicenseEnabled && (
                  <div className="space-y-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Wybierz kategorię prawa jazdy
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {DRIVING_LICENSE_CATEGORY_ORDER.map((catCode) => {
                        const spec = DRIVING_LICENSE_CATEGORIES[catCode];
                        const isSelected = autoDrivingLicenseCategory === catCode;
                        return (
                          <button
                            key={catCode}
                            type="button"
                            onClick={() => setAutoDrivingLicenseCategory(catCode)}
                            className={`text-left rounded-lg border px-3 py-2 transition-all cursor-pointer ${
                              isSelected
                                ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 ring-1 ring-emerald-500'
                                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-400 dark:hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                {spec.shortLabel}
                              </span>
                              <span className="font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                                od {spec.minAgeYears} lat
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {spec.vehicleLabel}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                    {(() => {
                      const chosenSpec = DRIVING_LICENSE_CATEGORIES[autoDrivingLicenseCategory];
                      const prereqNote =
                        autoDrivingLicenseCategory === 'CE'
                          ? ' (wraz z wymaganymi kategoriami B oraz C)'
                          : chosenSpec.prerequisiteCategory
                            ? ` (wraz z wymaganą kategorią ${chosenSpec.prerequisiteCategory})`
                            : '';
                      return (
                        <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                          {chosenSpec.minAgeYears <= startingAge
                            ? `Wybrano ${chosenSpec.shortLabel}${prereqNote} — odblokuje się natychmiast po starcie gry (masz ${startingAge} lat).`
                            : `Wybrano ${chosenSpec.shortLabel}${prereqNote} — zda się i aktywuje automatycznie w dniu ${chosenSpec.minAgeYears}. urodzin.`}
                        </p>
                      );
                    })()}
                  </div>
                )}
              </div>
            </section>

            {/* 02. Imię i nazwisko + losowanie */}
            <section className="space-y-4 pt-6 border-t border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    03. Imię i nazwisko postaci
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Imię zostało wstępnie wylosowane — możesz je zmienić ręcznie lub wylosować nowe.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRandomizeName}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Dices className="w-4 h-4" />
                  Wylosuj imię i nazwisko
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="playerFirstNameInput">
                    Imię
                  </label>
                  <input
                    id="playerFirstNameInput"
                    type="text"
                    maxLength={24}
                    placeholder="np. Jakub, Maja..."
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-900 dark:focus:border-slate-400 focus:outline-none"
                    autoFocus
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="playerLastNameInput">
                    Nazwisko
                  </label>
                  <input
                    id="playerLastNameInput"
                    type="text"
                    maxLength={28}
                    placeholder="np. Kowalski, Nowak..."
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-900 dark:focus:border-slate-400 focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* 04. Automatycznie wylosowany los startowy */}
            <section className="space-y-4 pt-6 border-t border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    04. Wylosowana sytuacja rodzinna, auto rodziców i samopoczucie
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    System automatycznie losuje relacje rodzinne, majątek, samochód rodziców przed domem, znajomych oraz humor (od depresyjnego po uśmiechniętego).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => rollStartFate(false)}
                  className="inline-flex items-center gap-2 rounded-lg border border-amber-400/70 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-4 h-4" />
                  Przeroluj los
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-1.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Relacje rodzinne
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{famOpt.label}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{famOpt.subtitle}</p>
                  <p className="pt-2 border-t border-slate-200/70 dark:border-slate-800 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
                    Zaufanie: {famOpt.trustBase}/100 · Stres: {famOpt.stressDelta >= 0 ? `+${famOpt.stressDelta}` : famOpt.stressDelta}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-1.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Sytuacja finansowa rodziny
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {tierMeta.label} <span className="text-xs font-normal text-slate-500">({wealthOpt.shortLabel})</span>
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{tierMeta.description}</p>
                  <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400 space-y-0.5">
                    <p>Dochód rodziców: {formatPLN(familyProfile.totalMonthlyIncomePln ?? 0)}/mies.</p>
                    <p>Oszczędności: {formatPLN(familyProfile.householdSavingsPln ?? 0)} · Długi: {formatPLN(familyProfile.householdDebtPln ?? 0)}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-1.5">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <MapPin className="w-3.5 h-3.5 text-amber-500" />
                    Dom rodzinny ({zoneMeta.label})
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {familyProfile.residence.propertyTypeLabel}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {familyProfile.residence.address} · {familyProfile.residence.district}
                  </p>
                  <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400 space-y-0.5">
                    <p>{familyProfile.residence.areaSqm} m² · {familyProfile.residence.roomsCount} pok. · Stan: {familyProfile.residence.conditionLabel}</p>
                    <p>
                      Wartość: {formatPLN(familyProfile.residence.marketValuePln ?? familyProfile.residence.valuePln ?? 0)}
                      {familyProfile.residence.hasMortgage
                        ? ` · Hipoteka: ${formatPLN(familyProfile.residence.mortgageRemainingPln)}`
                        : ' · Bez hipoteki'}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2 md:col-span-2">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <Users className="w-3.5 h-3.5 text-indigo-500" />
                    Rodzice ({familyProfile.surname})
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {[familyProfile.mama, familyProfile.tata].map((p) => (
                      <div key={p.role} className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {p.role === 'mama' ? 'Mama' : 'Tata'}: {p.firstName} {p.lastName}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500">{p.age} lat</span>
                        </div>
                        <p className="text-slate-700 dark:text-slate-300">{p.occupation || p.profession}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {PARENT_EMPLOYMENT_STATUS_LABELS[p.employmentStatus]} · {p.employerOrCompanyName || p.employerName}
                        </p>
                        <p className="font-mono text-[11px] tabular-nums text-emerald-700 dark:text-emerald-400">
                          {formatPLN(p.monthlySalaryPln ?? p.monthlySalaryNet ?? 0)}/mies. netto
                        </p>
                      </div>
                    ))}
                  </div>
                  {(familyProfile.siblings ?? []).length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {(familyProfile.siblings ?? []).map((sib) => (
                        <div key={sib.id} className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {sib.gender === 'siostra' ? '👧 Siostra' : '🧑 Brat'}: {sib.firstName}
                            </span>
                            <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {sib.occupation} {sib.hasDrivingLicense ? '· Prawo jazdy' : ''}
                            </span>
                          </div>
                          <span className="font-mono text-[11px] text-slate-500 shrink-0">{sib.age} l.</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Rodzeństwo: brak (jedynak)</p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <Car className="w-3.5 h-3.5 text-sky-500" />
                    Flota rodziców ({parentsVehicles.length} szt.)
                  </p>
                  {parentsVehicles.length === 0 ? (
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Rodzice nie posiadają własnego samochodu — poruszają się komunikacją miejską lub rowerem.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {parentsVehicles.map((pv, idx) => (
                        <div
                          key={pv.vehicleId || `${pv.id}_${idx}`}
                          className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {pv.brand} {pv.modelName} ({pv.year})
                            </span>
                            <span
                              className="inline-block h-3 w-3 shrink-0 rounded-sm border border-slate-400/50"
                              style={{ backgroundColor: pv.paintHex }}
                              title={pv.paintName}
                            />
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {pv.engineSpec} · {pv.powerHp} KM · {pv.transmission} · {pv.drivetrain}
                          </p>
                          <p className="font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
                            {pv.plateNumber} · {(pv.mileageKm ?? 0).toLocaleString('pl-PL')} km · ~{formatPLN(pv.estimatedValuePln)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {familyProfile.businesses.length > 0 && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2 md:col-span-2 lg:col-span-3">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <Building2 className="w-3.5 h-3.5 text-emerald-500" />
                      Firmy rodziców na mapie ({familyProfile.businesses.length})
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      {familyProfile.businesses.map((biz) => (
                        <div
                          key={biz.id}
                          className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1 min-w-0">
                            <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {biz.icon} {biz.name}
                            </p>
                            <p className="text-slate-600 dark:text-slate-400">
                              {biz.industryLabel} · Właściciel: {biz.ownerName}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {biz.address} ({biz.district})
                            </p>
                          </div>
                          <div className="text-right font-mono text-[11px] tabular-nums shrink-0 text-emerald-700 dark:text-emerald-400">
                            +{formatPLN(biz.ownerMonthlyIncomePln ?? biz.ownerIncomeMonthlyPln ?? 0)}/mies.
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-1.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Relacje ze znajomymi
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{friendsOpt.label}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{friendsOpt.subtitle}</p>
                  <p className="pt-2 border-t border-slate-200/70 dark:border-slate-800 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
                    IG start: {friendsOpt.initialFollowers} obs. · BLIK: {friendsOpt.blikAllowed ? 'Tak' : 'Brak'}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2.5 md:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-emerald-500" />
                      Wybierz samopoczucie startowe (od depresji do uśmiechniętego)
                    </p>
                    <span className="font-mono text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {moodOpt.emoji} {moodOpt.title}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
                    {STARTING_MOOD_OPTIONS.filter((m) => m.id !== 'random').map((m) => {
                      const active = startingMood === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            setStartingMood(m.id as Exclude<StartingHappinessMood, 'random'>)
                          }
                          className={`rounded-lg border px-2 py-2 text-center transition-all cursor-pointer ${
                            active
                              ? 'border-emerald-500 bg-emerald-600/20 text-slate-900 dark:text-white ring-1 ring-emerald-500'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-slate-400'
                          }`}
                        >
                          <span className="block text-base leading-none">{m.emoji}</span>
                          <span className="block text-[10px] font-semibold mt-1 truncate">
                            {m.title.split(' (')[0]}
                          </span>
                          <span className="block font-mono text-[10px] text-slate-500 tabular-nums">
                            {m.initialValue}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                    {moodOpt.subtitle}
                  </p>
                </div>
              </div>
            </section>

            {/* Live Computed Starting Summary */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 space-y-3">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Podsumowanie parametrów startowych 14-latka
              </p>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 text-xs">
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Kapitał na start</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatPLN(livePreview.startingCash)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Wiedza po 8. kl.</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {livePreview.startingKnowledge} / 100
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Zaufanie rodziny</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {livePreview.startingTrust} / 100
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Limit u rodziny</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatPLN(livePreview.maxFamilyLoan)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Scoring BIK</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {livePreview.startingCreditScore} pkt
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={isLaunching}
                  onClick={() => rollStartFate(true, appearance.gender)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-4 h-4" />
                  Wylosuj wszystko od nowa
                </button>
                <button
                  type="button"
                  disabled={isLaunching}
                  onClick={() => setCreatingSlot(null)}
                  className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  Anuluj
                </button>
              </div>

              {/* Centered Green Launch Button with small white spinner (1.8s) */}
              <div className="flex justify-center pt-2 pb-1">
                <button
                  type="submit"
                  disabled={isLaunching}
                  className="inline-flex min-w-[240px] min-h-[52px] items-center justify-center gap-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] disabled:bg-emerald-700 disabled:cursor-wait px-8 py-3.5 text-base font-bold text-white shadow-lg shadow-emerald-950/50 transition-all cursor-pointer whitespace-nowrap"
                >
                  {isLaunching ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin text-white" />
                      <span>Rozpoczynanie...</span>
                    </>
                  ) : (
                    <span>Rozpocznij Karierę</span>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Footer Info */}
        <div className="border-t border-slate-200 dark:border-slate-800 pt-6 grid grid-cols-1 gap-4 md:grid-cols-3 text-xs text-slate-600 dark:text-slate-400">
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Start od 10 lat (Szkoła Podstawowa)</p>
            <p>
              Domyślnie rozpoczynasz w wieku 10 lat w 4. klasie podstawówki. Możesz poznawać kolegów i koleżanki w szkole, pytać rodziców o zakupy i prosić rodzinę o podwiezienie.
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Rodzina, dom i firmy na mapie</p>
            <p>
              Każdy profil losuje lokalizację domu na mapie, zawody rodziców, ewentualne własne firmy oraz flotę pojazdów. Możesz prosić rodziców o pożyczkę auta z kluczykami.
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Smartfon & Garaż 3D</p>
            <p>
              Bank, Wiadomości i połączenia, OLX, Policja, Ubezpieczenia, MORD oraz konfigurator pojazdów 3D działają bezpośrednio w grze.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
